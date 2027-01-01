import { createDefaultQuranSettings, db } from '../db/database';
import { getJuzForAyah, getSurahMeta } from '../data/quranMetadata';
import type {
  AchievementId,
  QuranAyahProgress,
  QuranBookmark,
  QuranListeningLog,
  QuranReaderSettings,
  QuranSession,
} from '../domain/types';
import { XP_RULES } from '../domain/xpConfig';
import { getTodayDateKey } from '../utils/dates';
import {
  evaluateAndPersistAllAchievements,
  upsertXpLedgerEntry,
} from './ibadahService';
import { computeQuranProgressStats } from './quranMetrics';
import { recordSyncDeletion, scheduleDebouncedSync } from './syncManager';

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export async function getOrInitQuranSettings(): Promise<QuranReaderSettings> {
  const existing = await db.quranSettings.get('primary');
  if (existing) return existing;
  const created = createDefaultQuranSettings();
  await db.quranSettings.put(created);
  return created;
}

export async function updateQuranSettings(
  patch: Partial<Omit<QuranReaderSettings, 'id'>>
): Promise<QuranReaderSettings> {
  const current = await getOrInitQuranSettings();
  const next: QuranReaderSettings = {
    ...current,
    ...patch,
    id: 'primary',
    updatedAt: new Date().toISOString(),
  };
  await db.quranSettings.put(next);
  scheduleDebouncedSync();
  return next;
}

/**
 * Explicitly confirms an Ayah as read by the user.
 * - NEVER called automatically on displaying or playing an Ayah.
 * - Prevents accidental duplicate progress on the same calendar day unless `allowReread` is true.
 * - Distinguishes unique Quran completion progress from intentional rereading (`readCount`).
 * - Awards idempotent XP for Ayahs, daily goal completion, Surah/Juz completion, and streaks.
 */
export async function markAyahAsRead(params: {
  surahNumber: number;
  ayahNumber: number;
  dateKey?: string;
  allowRereadToday?: boolean;
}): Promise<{
  record: QuranAyahProgress;
  wasAlreadyReadToday: boolean;
  xpAwarded: number;
  newlyUnlocked: AchievementId[];
}> {
  const dateKey = params.dateKey ?? getTodayDateKey();
  const ayahKey = `${params.surahNumber}:${params.ayahNumber}`;
  const juzNumber = getJuzForAyah(params.surahNumber, params.ayahNumber);
  const nowIso = new Date().toISOString();

  const existing = await db.quranProgress.get(ayahKey);
  const alreadyToday = Boolean(existing?.readDateKeys?.includes(dateKey));

  if (alreadyToday && !params.allowRereadToday) {
    // Update last-read position cleanly without awarding duplicate progress or XP
    await updateQuranSettings({
      lastReadSurah: params.surahNumber,
      lastReadAyah: params.ayahNumber,
    });
    return {
      record: existing!,
      wasAlreadyReadToday: true,
      xpAwarded: 0,
      newlyUnlocked: [],
    };
  }

  const nextDates = existing
    ? Array.from(new Set([...(existing.readDateKeys ?? []), dateKey])).sort()
    : [dateKey];

  const record: QuranAyahProgress = existing
    ? {
        ...existing,
        readCount: existing.readCount + 1,
        lastReadAt: nowIso,
        lastReadDateKey: dateKey,
        readDateKeys: nextDates,
        updatedAt: nowIso,
      }
    : {
        ayahKey,
        surahNumber: params.surahNumber,
        ayahNumber: params.ayahNumber,
        juzNumber,
        readCount: 1,
        firstReadAt: nowIso,
        lastReadAt: nowIso,
        lastReadDateKey: dateKey,
        readDateKeys: nextDates,
        updatedAt: nowIso,
      };

  await db.quranProgress.put(record);
  const settings = await updateQuranSettings({
    lastReadSurah: params.surahNumber,
    lastReadAyah: params.ayahNumber,
  });

  // Deterministic, idempotent XP per (dateKey + ayahKey) so retries/double-taps never award duplicate XP!
  let xpAwarded = 0;
  if (!alreadyToday) {
    await upsertXpLedgerEntry({
      sourceKey: `quran-ayah:${dateKey}:${ayahKey}`,
      sourceType: 'quran-ayah',
      dateKey,
      amount: XP_RULES.quranAyahRead,
      description: `Confirmed reading Ayah ${ayahKey}`,
    });
    xpAwarded += XP_RULES.quranAyahRead;
  }

  // Recompute real stats to check daily Ayah goal, Surah completion, Juz completion, and streaks
  const [allProgress, allSessions] = await Promise.all([
    db.quranProgress.toArray(),
    db.quranSessions.toArray(),
  ]);
  const stats = computeQuranProgressStats(
    allProgress,
    allSessions,
    dateKey,
    settings.dailyAyahGoal
  );

  // Daily Ayah reading goal bonus (once per local day)
  if (stats.ayahsReadToday >= settings.dailyAyahGoal) {
    const goalKey = `quran-daily-goal:${dateKey}`;
    const existingGoalXp = await db.xpTransactions.where('sourceKey').equals(goalKey).first();
    if (!existingGoalXp) {
      await upsertXpLedgerEntry({
        sourceKey: goalKey,
        sourceType: 'quran-milestone',
        dateKey,
        amount: XP_RULES.quranDailyGoalBonus,
        description: `Completed daily Quran goal (${settings.dailyAyahGoal} Ayahs)`,
      });
      xpAwarded += XP_RULES.quranDailyGoalBonus;
    }
  }

  // Surah completion bonus (once per Surah)
  if (stats.completedSurahs.includes(params.surahNumber)) {
    const surahKey = `quran-surah-complete:${params.surahNumber}`;
    const existingSurahXp = await db.xpTransactions.where('sourceKey').equals(surahKey).first();
    if (!existingSurahXp) {
      const meta = getSurahMeta(params.surahNumber);
      await upsertXpLedgerEntry({
        sourceKey: surahKey,
        sourceType: 'quran-milestone',
        dateKey,
        amount: XP_RULES.quranSurahCompleted,
        description: `Completed Surah ${meta?.nameSimple ?? params.surahNumber}`,
      });
      xpAwarded += XP_RULES.quranSurahCompleted;
    }
  }

  // Juz completion bonus (once per Juz)
  if (stats.completedJuzs.includes(juzNumber)) {
    const juzKey = `quran-juz-complete:${juzNumber}`;
    const existingJuzXp = await db.xpTransactions.where('sourceKey').equals(juzKey).first();
    if (!existingJuzXp) {
      await upsertXpLedgerEntry({
        sourceKey: juzKey,
        sourceType: 'quran-milestone',
        dateKey,
        amount: XP_RULES.quranJuzCompleted,
        description: `Completed Juz ${juzNumber}`,
      });
      xpAwarded += XP_RULES.quranJuzCompleted;
    }
  }

  // Streak milestone bonuses (idempotent)
  if (stats.currentStreak >= 7) {
    const s7Key = 'quran-streak-milestone:7';
    if (!(await db.xpTransactions.where('sourceKey').equals(s7Key).first())) {
      await upsertXpLedgerEntry({
        sourceKey: s7Key,
        sourceType: 'quran-milestone',
        dateKey,
        amount: XP_RULES.quranStreakBonus7,
        description: '7-day Quran reading streak milestone',
      });
      xpAwarded += XP_RULES.quranStreakBonus7;
    }
  }
  if (stats.currentStreak >= 30) {
    const s30Key = 'quran-streak-milestone:30';
    if (!(await db.xpTransactions.where('sourceKey').equals(s30Key).first())) {
      await upsertXpLedgerEntry({
        sourceKey: s30Key,
        sourceType: 'quran-milestone',
        dateKey,
        amount: XP_RULES.quranStreakBonus30,
        description: '30-day Quran reading streak milestone',
      });
      xpAwarded += XP_RULES.quranStreakBonus30;
    }
  }

  const newlyUnlocked = await evaluateAndPersistAllAchievements(dateKey);
  scheduleDebouncedSync();

  return {
    record,
    wasAlreadyReadToday: alreadyToday,
    xpAwarded,
    newlyUnlocked,
  };
}

/**
 * Undoes today's confirmation for an Ayah (or removes the record if it was only read today),
 * reversing only that Ayah's today XP without removing earned stickers.
 */
export async function unmarkAyahReadToday(params: {
  surahNumber: number;
  ayahNumber: number;
  dateKey?: string;
}): Promise<void> {
  const dateKey = params.dateKey ?? getTodayDateKey();
  const ayahKey = `${params.surahNumber}:${params.ayahNumber}`;
  const existing = await db.quranProgress.get(ayahKey);
  if (!existing) return;

  const filteredDates = (existing.readDateKeys ?? []).filter((d) => d !== dateKey);
  if (filteredDates.length === 0) {
    await db.quranProgress.delete(ayahKey);
  } else {
    await db.quranProgress.put({
      ...existing,
      readCount: Math.max(filteredDates.length, existing.readCount - 1),
      readDateKeys: filteredDates,
      lastReadDateKey: filteredDates[filteredDates.length - 1]!,
      updatedAt: new Date().toISOString(),
    });
  }

  await upsertXpLedgerEntry({
    sourceKey: `quran-ayah:${dateKey}:${ayahKey}`,
    sourceType: 'quran-ayah',
    dateKey,
    amount: 0,
    description: `Unmarked Ayah ${ayahKey}`,
  });

  scheduleDebouncedSync();
}

// ======================================================
// Bookmarks, Personal Notes & Favorite Surahs
// ======================================================

export async function saveQuranBookmark(params: {
  id?: string;
  surahNumber: number;
  ayahNumber: number;
  folder?: string;
  personalNote?: string;
}): Promise<QuranBookmark> {
  const ayahKey = `${params.surahNumber}:${params.ayahNumber}`;
  const nowIso = new Date().toISOString();
  const existing = params.id
    ? await db.quranBookmarks.get(params.id)
    : await db.quranBookmarks.where('ayahKey').equals(ayahKey).first();

  const record: QuranBookmark = existing
    ? {
        ...existing,
        folder: (params.folder ?? existing.folder).trim() || 'General',
        personalNote: params.personalNote ?? existing.personalNote,
        updatedAt: nowIso,
      }
    : {
        id: makeId('qbm'),
        ayahKey,
        surahNumber: params.surahNumber,
        ayahNumber: params.ayahNumber,
        juzNumber: getJuzForAyah(params.surahNumber, params.ayahNumber),
        folder: (params.folder ?? 'General').trim() || 'General',
        personalNote: params.personalNote ?? '',
        createdAt: nowIso,
        updatedAt: nowIso,
      };

  await db.quranBookmarks.put(record);
  scheduleDebouncedSync();
  return record;
}

export async function deleteQuranBookmark(id: string): Promise<void> {
  await db.quranBookmarks.delete(id);
  await recordSyncDeletion('quranBookmarks', id);
  scheduleDebouncedSync();
}

export async function toggleFavoriteSurah(surahNumber: number): Promise<boolean> {
  const existing = await db.quranFavoriteSurahs.get(surahNumber);
  if (existing) {
    await db.quranFavoriteSurahs.delete(surahNumber);
    await recordSyncDeletion('quranFavoriteSurahs', String(surahNumber));
    scheduleDebouncedSync();
    return false;
  }
  await db.quranFavoriteSurahs.put({
    surahNumber,
    createdAt: new Date().toISOString(),
  });
  scheduleDebouncedSync();
  return true;
}

// ======================================================
// Physical Mushaf Reading Log & Listening Log (kept cleanly distinct!)
// ======================================================

export async function logPhysicalQuranReading(params: {
  durationMinutes: number;
  surah?: string;
  ayahNotes?: string;
  dateKey?: string;
}): Promise<{
  session: QuranSession;
  xpAwarded: number;
  newlyUnlocked: AchievementId[];
}> {
  const dateKey = params.dateKey ?? getTodayDateKey();
  const safeMins = Math.max(1, Math.min(600, Math.round(params.durationMinutes)));
  const durationSeconds = safeMins * 60;
  const nowIso = new Date().toISOString();

  const session: QuranSession = {
    id: makeId('qur'),
    dateKey,
    status: 'completed',
    activeSegmentStartedAt: null,
    accumulatedSeconds: durationSeconds,
    durationSeconds,
    source: 'physical',
    surah: params.surah?.trim() || 'Physical Mushaf',
    ayahNotes: params.ayahNotes?.trim() || '',
    createdAt: nowIso,
    completedAt: nowIso,
    updatedAt: nowIso,
  };

  await db.quranSessions.put(session);

  const xpAwarded = safeMins * XP_RULES.quranPerCompletedMinute;
  await upsertXpLedgerEntry({
    sourceKey: `quran:${session.id}`,
    sourceType: 'quran-reading',
    dateKey,
    amount: xpAwarded,
    description: `Physical Quran reading (${safeMins} min)`,
  });

  const newlyUnlocked = await evaluateAndPersistAllAchievements(dateKey);
  scheduleDebouncedSync();

  return { session, xpAwarded, newlyUnlocked };
}

export async function recordQuranListeningLog(params: {
  surahNumber: number;
  ayahKey: string;
  durationSeconds: number;
  reciterName: string;
  dateKey?: string;
}): Promise<QuranListeningLog | null> {
  const secs = Math.floor(params.durationSeconds);
  if (secs < 5) return null;
  const nowIso = new Date().toISOString();
  const log: QuranListeningLog = {
    id: makeId('qlisten'),
    dateKey: params.dateKey ?? getTodayDateKey(),
    surahNumber: params.surahNumber,
    ayahKey: params.ayahKey,
    durationSeconds: secs,
    reciterName: params.reciterName,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  await db.quranListeningLogs.put(log);
  scheduleDebouncedSync();
  return log;
}
