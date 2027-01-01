import type {
  AdhkarDailyLog,
  AdhkarFavorite,
  BackupPayload,
  BalanceSnapshot,
  CustomDhikrItem,
  CustomDhikrLog,
  DailyAdhkarRoutineItem,
  EarnedAchievement,
  ExemptionPeriod,
  HistoricalAdjustment,
  PrayerMonthRecord,
  QazaTransaction,
  QuranAyahProgress,
  QuranBookmark,
  QuranFavoriteSurah,
  QuranListeningLog,
  QuranSession,
  SlotCode,
  XpTransaction,
} from '../domain/types';
import { recountMonth } from './monthSlots';

export interface SyncTombstones {
  exemptions: string[];
  customDhikr: string[];
  quranSessions: string[];
  adhkarFavorites: string[];
  adhkarRoutine?: string[];
  quranBookmarks?: string[];
  quranFavoriteSurahs?: string[];
}

export interface SyncConflictRecord {
  id: string;
  entityType: 'prayerMonth' | 'profile';
  entityKey: string;
  localUpdatedAt: string;
  remoteUpdatedAt: string;
  summary: string;
  resolvedBy: 'latest-timestamp';
  createdAt: string;
}

export interface SyncEnvelope {
  format: 'salah-journal-sync-v1';
  schemaVersion: number;
  revision: number;
  deviceId: string;
  accountSub: string;
  accountEmail: string;
  updatedAt: string;
  deletedIds: SyncTombstones;
  data: BackupPayload['data'];
}

export function createEmptyTombstones(): SyncTombstones {
  return {
    exemptions: [],
    customDhikr: [],
    quranSessions: [],
    adhkarFavorites: [],
    adhkarRoutine: [],
    quranBookmarks: [],
    quranFavoriteSurahs: [],
  };
}

function mergeTombstones(a: SyncTombstones, b: SyncTombstones): SyncTombstones {
  return {
    exemptions: Array.from(new Set([...a.exemptions, ...b.exemptions])),
    customDhikr: Array.from(new Set([...a.customDhikr, ...b.customDhikr])),
    quranSessions: Array.from(new Set([...a.quranSessions, ...b.quranSessions])),
    adhkarFavorites: Array.from(new Set([...a.adhkarFavorites, ...b.adhkarFavorites])),
    adhkarRoutine: Array.from(
      new Set([...(a.adhkarRoutine ?? []), ...(b.adhkarRoutine ?? [])])
    ),
    quranBookmarks: Array.from(
      new Set([...(a.quranBookmarks ?? []), ...(b.quranBookmarks ?? [])])
    ),
    quranFavoriteSurahs: Array.from(
      new Set([...(a.quranFavoriteSurahs ?? []), ...(b.quranFavoriteSurahs ?? [])])
    ),
  };
}

function mergeByKeyTimestamp<T extends { updatedAt?: string; createdAt?: string }>(
  local: T[],
  remote: T[],
  getKey: (item: T) => string,
  deletedSet?: Set<string>
): T[] {
  const map = new Map<string, T>();
  const consider = (item: T) => {
    const key = getKey(item);
    if (deletedSet?.has(key)) return;
    const prev = map.get(key);
    if (!prev) {
      map.set(key, item);
      return;
    }
    const prevTs = prev.updatedAt ?? prev.createdAt ?? '';
    const nextTs = item.updatedAt ?? item.createdAt ?? '';
    if (nextTs >= prevTs) {
      map.set(key, item);
    }
  };
  for (const l of local) consider(l);
  for (const r of remote) consider(r);
  return Array.from(map.values());
}

/**
 * Slot-level merge for PrayerMonthRecord across two devices.
 * - If one device resolved a 'p'/'u' slot to 'd'/'q'/'m'/'x', preserves the active action!
 * - If one device recovered an 'm' slot to 'q', preserves 'q' (so Qaza completions on Device A
 *   aren't wiped by stale 'm' on Device B!).
 * - If both devices changed the exact same slot to conflicting non-trivial states, chooses the
 *   newer month timestamp AND records a non-destructive SyncConflictRecord!
 */
function mergePrayerMonths(
  localMonths: PrayerMonthRecord[],
  remoteMonths: PrayerMonthRecord[],
  conflicts: SyncConflictRecord[]
): PrayerMonthRecord[] {
  const localMap = new Map(localMonths.map((m) => [m.monthKey, m]));
  const remoteMap = new Map(remoteMonths.map((m) => [m.monthKey, m]));
  const allKeys = Array.from(new Set([...localMap.keys(), ...remoteMap.keys()])).sort();

  const merged: PrayerMonthRecord[] = [];
  for (const key of allKeys) {
    const l = localMap.get(key);
    const r = remoteMap.get(key);
    if (l && !r) {
      merged.push(l);
      continue;
    }
    if (!l && r) {
      merged.push(r);
      continue;
    }
    if (!l || !r) continue;
    if (l.slots === r.slots) {
      merged.push(l.updatedAt >= r.updatedAt ? l : r);
      continue;
    }

    const len = Math.min(l.slots.length, r.slots.length);
    const outChars = new Array<string>(len);
    const localNewer = l.updatedAt >= r.updatedAt;
    let slotConflictCount = 0;

    for (let i = 0; i < len; i++) {
      const lc = l.slots[i] as SlotCode;
      const rc = r.slots[i] as SlotCode;
      if (lc === rc) {
        outChars[i] = lc;
      } else if (lc === 'u' || lc === 'p') {
        // Local was untouched/pending -> take remote action
        outChars[i] = rc;
      } else if (rc === 'u' || rc === 'p') {
        // Remote was untouched/pending -> take local action
        outChars[i] = lc;
      } else if ((lc === 'm' && rc === 'q') || (rc === 'm' && lc === 'q')) {
        // One device recovered an outstanding Qaza slot -> preserve recovery unless explicitly undone later
        outChars[i] = localNewer ? lc : rc;
      } else {
        // Genuine concurrent edit conflict -> preserve newer timestamp & log conflict
        outChars[i] = localNewer ? lc : rc;
        slotConflictCount += 1;
      }
    }

    if (slotConflictCount > 0) {
      conflicts.push({
        id: `conf_${key}_${Date.now()}`,
        entityType: 'prayerMonth',
        entityKey: key,
        localUpdatedAt: l.updatedAt,
        remoteUpdatedAt: r.updatedAt,
        summary: `Concurrent edits detected in ${key} (${slotConflictCount} prayer slot${slotConflictCount === 1 ? '' : 's'}); kept latest device update.`,
        resolvedBy: 'latest-timestamp',
        createdAt: new Date().toISOString(),
      });
    }

    const base = localNewer ? l : r;
    merged.push(
      recountMonth({
        ...base,
        slots: outChars.join(''),
      })
    );
  }

  return merged;
}

/**
 * Deterministic, duplicate-free merge of two device sync envelopes.
 */
export function mergeSyncEnvelopes(
  local: SyncEnvelope,
  remote: SyncEnvelope
): {
  merged: SyncEnvelope;
  conflicts: SyncConflictRecord[];
} {
  const conflicts: SyncConflictRecord[] = [];
  const deletedIds = mergeTombstones(local.deletedIds, remote.deletedIds);

  const lData = local.data;
  const rData = remote.data;

  // Profile: keep most recently updated non-null profile
  let profile = lData.profile;
  if (!profile) {
    profile = rData.profile;
  } else if (rData.profile && rData.profile.updatedAt > profile.updatedAt) {
    profile = rData.profile;
  }

  // GoalSettings: latest timestamp
  let goalSettings = lData.goalSettings;
  if (!goalSettings) {
    goalSettings = rData.goalSettings;
  } else if (rData.goalSettings && rData.goalSettings.updatedAt > goalSettings.updatedAt) {
    goalSettings = rData.goalSettings;
  }

  // PrayerMonths: slot-level merge
  const prayerMonths = mergePrayerMonths(
    lData.prayerMonths,
    rData.prayerMonths,
    conflicts
  );

  // QazaTransactions: deduplicate by unique ID, preserving revertedAt if reverted on either device!
  const qtxMap = new Map<string, QazaTransaction>();
  for (const tx of [...lData.qazaTransactions, ...rData.qazaTransactions]) {
    const prev = qtxMap.get(tx.id);
    if (!prev) {
      qtxMap.set(tx.id, tx);
    } else {
      qtxMap.set(tx.id, {
        ...prev,
        ...tx,
        revertedAt: prev.revertedAt || tx.revertedAt || null,
        totalCount: Math.min(prev.totalCount, tx.totalCount),
      });
    }
  }
  const qazaTransactions = Array.from(qtxMap.values());

  // Exemptions (honor tombstones!)
  const exemptions = mergeByKeyTimestamp<ExemptionPeriod>(
    lData.exemptions,
    rData.exemptions,
    (e) => e.id,
    new Set(deletedIds.exemptions)
  );

  // Historical adjustments (dedupe by id)
  const historicalAdjustments = mergeByKeyTimestamp<HistoricalAdjustment>(
    lData.historicalAdjustments,
    rData.historicalAdjustments,
    (a) => a.id
  );

  // Achievements: union keeping earliest unlock date (never revoke!)
  const achMap = new Map<string, EarnedAchievement>();
  for (const a of [...lData.earnedAchievements, ...rData.earnedAchievements]) {
    const prev = achMap.get(a.id);
    if (!prev || a.unlockedAt < prev.unlockedAt) {
      achMap.set(a.id, { ...a, seen: Boolean(prev?.seen || a.seen) });
    }
  }
  const earnedAchievements = Array.from(achMap.values());

  // Balance snapshots: merge by dateKey keeping latest counts
  const snapMap = new Map<string, BalanceSnapshot>();
  for (const s of [...lData.balanceSnapshots, ...rData.balanceSnapshots]) {
    const prev = snapMap.get(s.dateKey);
    if (!prev) {
      snapMap.set(s.dateKey, s);
    } else {
      snapMap.set(s.dateKey, {
        ...prev,
        ...s,
        recoveredTotal: Math.max(prev.recoveredTotal, s.recoveredTotal),
        recoveredToday: Math.max(prev.recoveredToday, s.recoveredToday),
      });
    }
  }
  const balanceSnapshots = Array.from(snapMap.values()).sort((a, b) =>
    a.dateKey.localeCompare(b.dateKey)
  );

  // Adhkar logs: keep max count / latest update per (dateKey__adhkarId)
  const adhkarMap = new Map<string, AdhkarDailyLog>();
  for (const l of [...(lData.adhkarLogs ?? []), ...(rData.adhkarLogs ?? [])]) {
    const prev = adhkarMap.get(l.id);
    if (!prev || l.updatedAt >= prev.updatedAt) {
      adhkarMap.set(l.id, l);
    }
  }
  const adhkarLogs = Array.from(adhkarMap.values());

  // Adhkar favorites (honor tombstones)
  const favDel = new Set(deletedIds.adhkarFavorites);
  const adhkarFavorites = mergeByKeyTimestamp<AdhkarFavorite>(
    lData.adhkarFavorites ?? [],
    rData.adhkarFavorites ?? [],
    (f) => f.adhkarId,
    favDel
  );

  // Personalized My Daily Adhkar routine (honor tombstones)
  const adhkarRoutine = mergeByKeyTimestamp<DailyAdhkarRoutineItem>(
    lData.adhkarRoutine ?? [],
    rData.adhkarRoutine ?? [],
    (r) => r.adhkarId,
    new Set(deletedIds.adhkarRoutine ?? [])
  );

  // Custom Dhikr & logs (honor tombstones)
  const customDhikr = mergeByKeyTimestamp<CustomDhikrItem>(
    lData.customDhikr ?? [],
    rData.customDhikr ?? [],
    (c) => c.id,
    new Set(deletedIds.customDhikr)
  );
  const customDhikrLogs = mergeByKeyTimestamp<CustomDhikrLog>(
    lData.customDhikrLogs ?? [],
    rData.customDhikrLogs ?? [],
    (c) => c.id
  );

  // Quran sessions (honor tombstones, never lose completed sessions!)
  const quranSessions = mergeByKeyTimestamp<QuranSession>(
    lData.quranSessions ?? [],
    rData.quranSessions ?? [],
    (q) => q.id,
    new Set(deletedIds.quranSessions)
  );

  // XP Transactions: strictly deduplicated by unique sourceKey!
  const xpTransactions = mergeByKeyTimestamp<XpTransaction>(
    lData.xpTransactions ?? [],
    rData.xpTransactions ?? [],
    (x) => x.sourceKey
  );

  // Quran Ayah progress: union readDateKeys, preserve earliest firstReadAt & max readCount!
  const qProgMap = new Map<string, QuranAyahProgress>();
  for (const row of [...(lData.quranProgress ?? []), ...(rData.quranProgress ?? [])]) {
    const prev = qProgMap.get(row.ayahKey);
    if (!prev) {
      qProgMap.set(row.ayahKey, row);
    } else {
      const mergedDates = Array.from(
        new Set([...(prev.readDateKeys ?? []), ...(row.readDateKeys ?? [])])
      ).sort();
      qProgMap.set(row.ayahKey, {
        ...prev,
        ...row,
        readCount: Math.max(prev.readCount, row.readCount, mergedDates.length),
        firstReadAt: prev.firstReadAt < row.firstReadAt ? prev.firstReadAt : row.firstReadAt,
        lastReadAt: prev.lastReadAt > row.lastReadAt ? prev.lastReadAt : row.lastReadAt,
        lastReadDateKey:
          prev.lastReadDateKey > row.lastReadDateKey ? prev.lastReadDateKey : row.lastReadDateKey,
        readDateKeys: mergedDates,
        updatedAt: prev.updatedAt > row.updatedAt ? prev.updatedAt : row.updatedAt,
      });
    }
  }
  const quranProgress = Array.from(qProgMap.values());

  // Quran Bookmarks & Favorite Surahs (honor tombstones!)
  const quranBookmarks = mergeByKeyTimestamp<QuranBookmark>(
    lData.quranBookmarks ?? [],
    rData.quranBookmarks ?? [],
    (b) => b.id,
    new Set(deletedIds.quranBookmarks ?? [])
  );
  const quranFavoriteSurahs = mergeByKeyTimestamp<QuranFavoriteSurah>(
    lData.quranFavoriteSurahs ?? [],
    rData.quranFavoriteSurahs ?? [],
    (f) => String(f.surahNumber),
    new Set(deletedIds.quranFavoriteSurahs ?? [])
  );

  // Quran Reader Settings: latest updatedAt
  let quranSettings = lData.quranSettings ?? null;
  if (!quranSettings) {
    quranSettings = rData.quranSettings ?? null;
  } else if (
    rData.quranSettings &&
    rData.quranSettings.updatedAt > quranSettings.updatedAt
  ) {
    quranSettings = rData.quranSettings;
  }

  // Quran Listening Logs: dedupe by id
  const quranListeningLogs = mergeByKeyTimestamp<QuranListeningLog>(
    lData.quranListeningLogs ?? [],
    rData.quranListeningLogs ?? [],
    (l) => l.id
  );

  const nowIso = new Date().toISOString();

  const merged: SyncEnvelope = {
    format: 'salah-journal-sync-v1',
    schemaVersion: Math.max(local.schemaVersion, remote.schemaVersion),
    revision: Math.max(local.revision, remote.revision) + 1,
    deviceId: local.deviceId,
    accountSub: local.accountSub || remote.accountSub,
    accountEmail: local.accountEmail || remote.accountEmail,
    updatedAt: nowIso,
    deletedIds,
    data: {
      profile,
      prayerMonths,
      qazaTransactions,
      exemptions,
      historicalAdjustments,
      goalSettings,
      earnedAchievements,
      balanceSnapshots,
      appMetadata: lData.appMetadata,
      adhkarLogs,
      adhkarFavorites,
      adhkarRoutine,
      customDhikr,
      customDhikrLogs,
      quranSessions,
      xpTransactions,
      quranProgress,
      quranBookmarks,
      quranFavoriteSurahs,
      quranSettings,
      quranListeningLogs,
    },
  };

  return { merged, conflicts };
}
