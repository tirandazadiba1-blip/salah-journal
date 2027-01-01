import { db } from '../db/database';
import { getAdhkarByCategory, VERIFIED_ADHKAR } from '../data/verifiedAdhkar';
import type {
  AchievementId,
  AdhkarDailyLog,
  AdhkarRoutineSchedule,
  CustomDhikrItem,
  CustomDhikrLog,
  DailyAdhkarRoutineItem,
  QuranSession,
  XpSourceType,
} from '../domain/types';
import { XP_RULES } from '../domain/xpConfig';
import { getTodayDateKey } from '../utils/dates';
import { evaluateAchievements } from './achievementEngine';
import { computeQazaSummary } from './monthSlots';

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Idempotently sets or removes a ledger XP entry by deterministic sourceKey.
 * Prevents duplicate XP awards when cards are reopened or toggled!
 */
export async function upsertXpLedgerEntry(params: {
  sourceKey: string;
  sourceType: XpSourceType;
  dateKey: string;
  amount: number;
  description: string;
}): Promise<void> {
  const existing = await db.xpTransactions
    .where('sourceKey')
    .equals(params.sourceKey)
    .first();

  if (params.amount <= 0) {
    if (existing) {
      await db.xpTransactions.delete(existing.id);
    }
    return;
  }

  const nowIso = new Date().toISOString();
  if (existing) {
    await db.xpTransactions.put({
      ...existing,
      amount: params.amount,
      description: params.description,
      updatedAt: nowIso,
    });
  } else {
    await db.xpTransactions.put({
      id: makeId('xp'),
      sourceKey: params.sourceKey,
      sourceType: params.sourceType,
      dateKey: params.dateKey,
      amount: params.amount,
      description: params.description,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }
}

export async function evaluateAndPersistAllAchievements(
  todayKey: string = getTodayDateKey()
): Promise<AchievementId[]> {
  const [
    profile,
    months,
    transactions,
    goalSettings,
    existingEarned,
    adhkarLogs,
    adhkarRoutine,
    customDhikrLogs,
    quranSessions,
    quranProgress,
    quranSettings,
    xpTransactions,
  ] = await Promise.all([
    db.profile.get('primary'),
    db.prayerMonths.toArray(),
    db.qazaTransactions.toArray(),
    db.goalSettings.get('primary'),
    db.earnedAchievements.toArray(),
    db.adhkarLogs.toArray(),
    db.adhkarRoutine.toArray(),
    db.customDhikrLogs.toArray(),
    db.quranSessions.toArray(),
    db.quranProgress.toArray(),
    db.quranSettings.get('primary'),
    db.xpTransactions.toArray(),
  ]);

  if (!profile) return [];

  const summary = computeQazaSummary(months);
  const { newlyUnlocked } = evaluateAchievements({
    summary,
    months,
    transactions,
    goalSettings: goalSettings ?? null,
    trackingStartDate: profile.trackingStartDate,
    todayDateKey: todayKey,
    existingEarned,
    adhkarLogs,
    adhkarRoutine,
    customDhikrLogs,
    quranSessions,
    quranProgress,
    quranSettings: quranSettings ?? null,
    xpTransactions,
  });

  if (newlyUnlocked.length > 0) {
    const nowIso = new Date().toISOString();
    await db.earnedAchievements.bulkPut(
      newlyUnlocked.map((id) => ({
        id,
        unlockedAt: nowIso,
        seen: false,
      }))
    );
  }

  return newlyUnlocked;
}

// =====================================
// Daily Adhkar Counter (Auto-Saved)
// =====================================

export async function updateAdhkarCount(
  adhkarId: string,
  delta: number,
  todayKey: string = getTodayDateKey()
): Promise<{
  log: AdhkarDailyLog | null;
  justCompletedCard: boolean;
  justCompletedCollection: boolean;
  newlyUnlocked: AchievementId[];
}> {
  const item = VERIFIED_ADHKAR.find((a) => a.id === adhkarId);
  if (!item) {
    return {
      log: null,
      justCompletedCard: false,
      justCompletedCollection: false,
      newlyUnlocked: [],
    };
  }

  const logId = `${todayKey}__${adhkarId}`;
  let savedLog: AdhkarDailyLog | null = null;
  let justCompletedCard = false;
  let justCompletedCollection = false;
  let newlyUnlocked: AchievementId[] = [];

  await db.transaction(
    'rw',
    [
      db.adhkarLogs,
      db.adhkarRoutine,
      db.xpTransactions,
      db.profile,
      db.prayerMonths,
      db.qazaTransactions,
      db.goalSettings,
      db.earnedAchievements,
      db.customDhikrLogs,
      db.quranSessions,
      db.quranProgress,
      db.quranSettings,
    ],
    async () => {
      const existing = await db.adhkarLogs.get(logId);
      const routineEntry = await db.adhkarRoutine.get(adhkarId);
      const effectiveTarget = Math.max(
        1,
        routineEntry?.personalTargetCount ?? item.prescribedCount
      );
      const prevCount = existing?.count ?? 0;
      const wasCompleted = existing?.completed ?? false;
      const nextCount = Math.max(0, prevCount + delta);
      const nowCompleted = nextCount >= effectiveTarget;
      const nowIso = new Date().toISOString();

      justCompletedCard = !wasCompleted && nowCompleted;

      savedLog = {
        id: logId,
        dateKey: todayKey,
        adhkarId: item.id,
        category: item.category,
        count: nextCount,
        targetCount: effectiveTarget,
        completed: nowCompleted,
        completedAt: nowCompleted ? existing?.completedAt ?? nowIso : null,
        updatedAt: nowIso,
      };

      await db.adhkarLogs.put(savedLog);

      // Update repetition XP deterministically (1 XP per repetition, capped cleanly to avoid double rewards)
      await upsertXpLedgerEntry({
        sourceKey: `adhkar-rep:${todayKey}:${item.id}`,
        sourceType: 'adhkar-rep',
        dateKey: todayKey,
        amount: nextCount * XP_RULES.adhkarRepetition,
        description: `${item.title} (${nextCount}x)`,
      });

      // Check whether the whole category collection is completed today -> +20 XP bonus once per day!
      const catItems = getAdhkarByCategory(item.category);
      const todayCatLogs = await db.adhkarLogs
        .where('dateKey')
        .equals(todayKey)
        .and((l) => l.category === item.category)
        .toArray();
      const completedIds = new Set(
        todayCatLogs.filter((l) => l.completed).map((l) => l.adhkarId)
      );
      const allDone =
        catItems.length > 0 && catItems.every((c) => completedIds.has(c.id));

      const bonusKey = `adhkar-col:${todayKey}:${item.category}`;
      const existingBonus = await db.xpTransactions
        .where('sourceKey')
        .equals(bonusKey)
        .first();

      if (allDone && !existingBonus) {
        justCompletedCollection = true;
        await upsertXpLedgerEntry({
          sourceKey: bonusKey,
          sourceType: 'adhkar-collection',
          dateKey: todayKey,
          amount: XP_RULES.adhkarCollectionBonus,
          description: `Completed ${item.category} Adhkar collection`,
        });
      }

      newlyUnlocked = await evaluateAndPersistAllAchievements(todayKey);
    }
  );

  return {
    log: savedLog,
    justCompletedCard,
    justCompletedCollection,
    newlyUnlocked,
  };
}

export async function toggleAdhkarFavorite(adhkarId: string): Promise<boolean> {
  const existing = await db.adhkarFavorites.get(adhkarId);
  if (existing) {
    await db.adhkarFavorites.delete(adhkarId);
    return false;
  }
  await db.adhkarFavorites.put({
    adhkarId,
    createdAt: new Date().toISOString(),
  });
  return true;
}

/**
 * One-tap completion toggle for the compact Adhkar checklist:
 * - If not completed, jumps count directly to prescribedCount (awarding exact non-duplicate XP).
 * - If already completed, resets today's count to 0 cleanly so mistakes can be undone.
 */
export async function toggleAdhkarCompleteAll(
  adhkarId: string,
  todayKey: string = getTodayDateKey()
): Promise<{
  completed: boolean;
  justCompletedCollection: boolean;
  newlyUnlocked: AchievementId[];
}> {
  const item = VERIFIED_ADHKAR.find((a) => a.id === adhkarId);
  if (!item) {
    return { completed: false, justCompletedCollection: false, newlyUnlocked: [] };
  }
  const existing = await db.adhkarLogs.get(`${todayKey}__${adhkarId}`);
  const routineEntry = await db.adhkarRoutine.get(adhkarId);
  const effectiveTarget = Math.max(
    1,
    routineEntry?.personalTargetCount ?? item.prescribedCount
  );
  const currentCount = existing?.count ?? 0;
  const isDone = currentCount >= effectiveTarget;
  const delta = isDone ? -currentCount : effectiveTarget - currentCount;
  const res = await updateAdhkarCount(adhkarId, delta, todayKey);
  return {
    completed: Boolean(res.log?.completed),
    justCompletedCollection: res.justCompletedCollection,
    newlyUnlocked: res.newlyUnlocked,
  };
}

// =====================================
// Personalized "My Daily Adhkar" Routine
// =====================================

export function isRoutineItemScheduledForDate(
  routine: DailyAdhkarRoutineItem,
  dateKey: string = getTodayDateKey()
): boolean {
  if (routine.schedule !== 'weekly') return true;
  const days = routine.daysOfWeek ?? [];
  if (days.length === 0) return true;
  const [y, m, d] = dateKey.split('-').map(Number);
  const dow = new Date(y!, (m! || 1) - 1, d! || 1).getDay();
  return days.includes(dow);
}

export async function addAdhkarToRoutine(
  adhkarId: string,
  options?: {
    schedule?: AdhkarRoutineSchedule;
    daysOfWeek?: number[];
    personalTargetCount?: number | null;
    todayKey?: string;
  }
): Promise<{ item: DailyAdhkarRoutineItem | null; newlyUnlocked: AchievementId[] }> {
  const verified = VERIFIED_ADHKAR.find((a) => a.id === adhkarId);
  if (!verified) return { item: null, newlyUnlocked: [] };

  const todayKey = options?.todayKey ?? getTodayDateKey();
  let saved: DailyAdhkarRoutineItem | null = null;
  let newlyUnlocked: AchievementId[] = [];

  await db.transaction(
    'rw',
    [
      db.adhkarRoutine,
      db.adhkarLogs,
      db.xpTransactions,
      db.profile,
      db.prayerMonths,
      db.qazaTransactions,
      db.goalSettings,
      db.earnedAchievements,
      db.customDhikrLogs,
      db.quranSessions,
      db.quranProgress,
      db.quranSettings,
    ],
    async () => {
      const existing = await db.adhkarRoutine.get(adhkarId);
      const all = await db.adhkarRoutine.toArray();
      const maxOrder = all.reduce((m, r) => Math.max(m, r.order), -1);
      const nowIso = new Date().toISOString();

      const defaultSchedule: AdhkarRoutineSchedule =
        verified.category === 'morning'
          ? 'morning'
          : verified.category === 'evening'
            ? 'evening'
            : verified.category === 'after-salah'
              ? 'after-salah'
              : 'daily';

      saved = {
        adhkarId,
        schedule: options?.schedule ?? existing?.schedule ?? defaultSchedule,
        daysOfWeek: options?.daysOfWeek ?? existing?.daysOfWeek,
        personalTargetCount:
          options?.personalTargetCount !== undefined
            ? options.personalTargetCount
            : existing?.personalTargetCount ?? null,
        order: existing?.order ?? maxOrder + 1,
        createdAt: existing?.createdAt ?? nowIso,
        updatedAt: nowIso,
      };
      await db.adhkarRoutine.put(saved);
      newlyUnlocked = await evaluateAndPersistAllAchievements(todayKey);
    }
  );

  return { item: saved, newlyUnlocked };
}

export async function removeAdhkarFromRoutine(adhkarId: string): Promise<void> {
  await db.adhkarRoutine.delete(adhkarId);
}

export async function updateAdhkarRoutineItem(
  adhkarId: string,
  patch: {
    schedule?: AdhkarRoutineSchedule;
    daysOfWeek?: number[];
    personalTargetCount?: number | null;
  }
): Promise<DailyAdhkarRoutineItem | null> {
  const existing = await db.adhkarRoutine.get(adhkarId);
  if (!existing) return null;
  const sanitizedTarget =
    patch.personalTargetCount === undefined
      ? existing.personalTargetCount
      : patch.personalTargetCount === null
        ? null
        : Math.max(1, Math.min(10000, Math.floor(patch.personalTargetCount)));

  const updated: DailyAdhkarRoutineItem = {
    ...existing,
    schedule: patch.schedule ?? existing.schedule,
    daysOfWeek: patch.daysOfWeek !== undefined ? patch.daysOfWeek : existing.daysOfWeek,
    personalTargetCount: sanitizedTarget,
    updatedAt: new Date().toISOString(),
  };
  await db.adhkarRoutine.put(updated);
  return updated;
}

export async function reorderAdhkarRoutineItem(
  adhkarId: string,
  direction: 'up' | 'down'
): Promise<void> {
  const all = (await db.adhkarRoutine.toArray()).sort((a, b) => a.order - b.order);
  const idx = all.findIndex((r) => r.adhkarId === adhkarId);
  if (idx < 0) return;
  const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (swapIdx < 0 || swapIdx >= all.length) return;

  const nowIso = new Date().toISOString();
  const reordered = [...all];
  const [moved] = reordered.splice(idx, 1);
  reordered.splice(swapIdx, 0, moved!);

  await db.adhkarRoutine.bulkPut(
    reordered.map((r, i) => ({ ...r, order: i, updatedAt: nowIso }))
  );
}

// =====================================
// Custom Dhikr & Digital Tasbih
// =====================================

export async function createCustomDhikr(input: {
  name: string;
  arabic?: string;
  transliteration?: string;
  translation?: string;
  targetCount: number;
  frequency: 'daily' | 'custom';
}): Promise<CustomDhikrItem> {
  const nowIso = new Date().toISOString();
  const item: CustomDhikrItem = {
    id: makeId('cdh'),
    name: input.name.trim(),
    arabic: input.arabic?.trim() || undefined,
    transliteration: input.transliteration?.trim() || undefined,
    translation: input.translation?.trim() || undefined,
    targetCount: Math.max(1, Math.floor(input.targetCount) || 33),
    frequency: input.frequency,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  await db.customDhikr.put(item);
  return item;
}

export async function deleteCustomDhikr(dhikrId: string): Promise<void> {
  await db.transaction('rw', [db.customDhikr, db.customDhikrLogs], async () => {
    await db.customDhikr.delete(dhikrId);
    await db.customDhikrLogs.where('dhikrId').equals(dhikrId).delete();
  });
}

export async function updateCustomDhikrCount(
  dhikrId: string,
  delta: number,
  options?: { reset?: boolean; todayKey?: string }
): Promise<{ log: CustomDhikrLog | null; newlyUnlocked: AchievementId[] }> {
  const todayKey = options?.todayKey ?? getTodayDateKey();
  const item = await db.customDhikr.get(dhikrId);
  if (!item) return { log: null, newlyUnlocked: [] };

  const logId =
    item.frequency === 'daily' ? `${todayKey}__${item.id}` : `custom__${item.id}`;

  let saved: CustomDhikrLog | null = null;
  let newlyUnlocked: AchievementId[] = [];

  await db.transaction(
    'rw',
    [
      db.customDhikrLogs,
      db.xpTransactions,
      db.profile,
      db.prayerMonths,
      db.qazaTransactions,
      db.goalSettings,
      db.earnedAchievements,
      db.adhkarLogs,
      db.adhkarRoutine,
      db.quranSessions,
      db.quranProgress,
      db.quranSettings,
    ],
    async () => {
      const existing = await db.customDhikrLogs.get(logId);
      const prevCount = existing?.count ?? 0;
      const nextCount = options?.reset ? 0 : Math.max(0, prevCount + delta);
      const nowIso = new Date().toISOString();

      saved = {
        id: logId,
        dateKey: todayKey,
        dhikrId: item.id,
        count: nextCount,
        targetCount: item.targetCount,
        completed: nextCount >= item.targetCount,
        updatedAt: nowIso,
      };
      await db.customDhikrLogs.put(saved);

      // Update XP ledger for this custom dhikr log (preserve earned XP on session reset by only increasing or matching active count when undo)
      if (!options?.reset) {
        await upsertXpLedgerEntry({
          sourceKey: `custom-dhikr:${logId}`,
          sourceType: 'custom-dhikr',
          dateKey: todayKey,
          amount: nextCount * XP_RULES.customDhikrRepetition,
          description: `Custom Dhikr: ${item.name} (${nextCount}x)`,
        });
      }

      newlyUnlocked = await evaluateAndPersistAllAchievements(todayKey);
    }
  );

  return { log: saved, newlyUnlocked };
}

// =====================================
// Quran Reading Timer (Timestamp-Based)
// =====================================

export function computeLiveSessionSeconds(
  session: QuranSession,
  nowMs: number = Date.now()
): number {
  if (session.status === 'completed') return session.durationSeconds;
  if (session.status === 'active' && session.activeSegmentStartedAt !== null) {
    const liveDelta = Math.max(0, Math.floor((nowMs - session.activeSegmentStartedAt) / 1000));
    return session.accumulatedSeconds + liveDelta;
  }
  return session.accumulatedSeconds;
}

export async function startQuranSession(
  options?: { surah?: string; ayahNotes?: string; todayKey?: string; nowMs?: number }
): Promise<QuranSession> {
  const nowMs = options?.nowMs ?? Date.now();
  const todayKey = options?.todayKey ?? getTodayDateKey();
  const nowIso = new Date(nowMs).toISOString();

  // If there is already an active/paused session, resume it cleanly instead of duplicating
  const existing = await db.quranSessions
    .filter((s) => s.status === 'active' || s.status === 'paused')
    .first();

  if (existing) {
    if (existing.status === 'paused') {
      const resumed: QuranSession = {
        ...existing,
        status: 'active',
        activeSegmentStartedAt: nowMs,
        updatedAt: nowIso,
      };
      await db.quranSessions.put(resumed);
      return resumed;
    }
    return existing;
  }

  const session: QuranSession = {
    id: makeId('qur'),
    dateKey: todayKey,
    status: 'active',
    activeSegmentStartedAt: nowMs,
    accumulatedSeconds: 0,
    durationSeconds: 0,
    surah: options?.surah?.trim() || undefined,
    ayahNotes: options?.ayahNotes?.trim() || undefined,
    createdAt: nowIso,
    completedAt: null,
    updatedAt: nowIso,
  };
  await db.quranSessions.put(session);
  return session;
}

export async function pauseQuranSession(
  sessionId: string,
  nowMs: number = Date.now()
): Promise<QuranSession | null> {
  const existing = await db.quranSessions.get(sessionId);
  if (!existing || existing.status !== 'active') return existing ?? null;
  const elapsed = computeLiveSessionSeconds(existing, nowMs);
  const updated: QuranSession = {
    ...existing,
    status: 'paused',
    accumulatedSeconds: elapsed,
    durationSeconds: elapsed,
    activeSegmentStartedAt: null,
    updatedAt: new Date(nowMs).toISOString(),
  };
  await db.quranSessions.put(updated);
  return updated;
}

export async function resumeQuranSession(
  sessionId: string,
  nowMs: number = Date.now()
): Promise<QuranSession | null> {
  const existing = await db.quranSessions.get(sessionId);
  if (!existing || existing.status !== 'paused') return existing ?? null;
  const updated: QuranSession = {
    ...existing,
    status: 'active',
    activeSegmentStartedAt: nowMs,
    updatedAt: new Date(nowMs).toISOString(),
  };
  await db.quranSessions.put(updated);
  return updated;
}

export async function finishQuranSession(
  sessionId: string,
  options?: {
    surah?: string;
    ayahNotes?: string;
    overrideDurationSeconds?: number;
    nowMs?: number;
  }
): Promise<{ session: QuranSession | null; xpAwarded: number; newlyUnlocked: AchievementId[] }> {
  const nowMs = options?.nowMs ?? Date.now();
  let completed: QuranSession | null = null;
  let xpAwarded = 0;
  let newlyUnlocked: AchievementId[] = [];

  await db.transaction(
    'rw',
    [
      db.quranSessions,
      db.xpTransactions,
      db.profile,
      db.prayerMonths,
      db.qazaTransactions,
      db.goalSettings,
      db.earnedAchievements,
      db.adhkarLogs,
      db.adhkarRoutine,
      db.customDhikrLogs,
      db.quranProgress,
      db.quranSettings,
    ],
    async () => {
      const existing = await db.quranSessions.get(sessionId);
      if (!existing) return;

      const rawSeconds =
        typeof options?.overrideDurationSeconds === 'number'
          ? Math.max(0, Math.floor(options.overrideDurationSeconds))
          : computeLiveSessionSeconds(existing, nowMs);

      const nowIso = new Date(nowMs).toISOString();
      completed = {
        ...existing,
        status: 'completed',
        activeSegmentStartedAt: null,
        accumulatedSeconds: rawSeconds,
        durationSeconds: rawSeconds,
        surah: options?.surah !== undefined ? options.surah.trim() || undefined : existing.surah,
        ayahNotes:
          options?.ayahNotes !== undefined
            ? options.ayahNotes.trim() || undefined
            : existing.ayahNotes,
        completedAt: nowIso,
        updatedAt: nowIso,
      };
      await db.quranSessions.put(completed);

      const completedMinutes = Math.floor(rawSeconds / 60);
      xpAwarded = completedMinutes * XP_RULES.quranPerCompletedMinute;

      await upsertXpLedgerEntry({
        sourceKey: `quran:${completed.id}`,
        sourceType: 'quran-reading',
        dateKey: completed.dateKey,
        amount: xpAwarded,
        description: `Quran reading (${completedMinutes} min${completed.surah ? ` · ${completed.surah}` : ''})`,
      });

      newlyUnlocked = await evaluateAndPersistAllAchievements(completed.dateKey);
    }
  );

  return { session: completed, xpAwarded, newlyUnlocked };
}

export async function updateQuranSessionDetails(
  sessionId: string,
  patch: { durationMinutes: number; surah?: string; ayahNotes?: string }
): Promise<{ newlyUnlocked: AchievementId[] }> {
  let newlyUnlocked: AchievementId[] = [];
  await db.transaction(
    'rw',
    [
      db.quranSessions,
      db.xpTransactions,
      db.profile,
      db.prayerMonths,
      db.qazaTransactions,
      db.goalSettings,
      db.earnedAchievements,
      db.adhkarLogs,
      db.adhkarRoutine,
      db.customDhikrLogs,
      db.quranProgress,
      db.quranSettings,
    ],
    async () => {
      const existing = await db.quranSessions.get(sessionId);
      if (!existing) return;
      const mins = Math.max(0, Math.round(patch.durationMinutes));
      const secs = mins * 60;
      const updated: QuranSession = {
        ...existing,
        durationSeconds: secs,
        accumulatedSeconds: secs,
        surah: patch.surah?.trim() || undefined,
        ayahNotes: patch.ayahNotes?.trim() || undefined,
        updatedAt: new Date().toISOString(),
      };
      await db.quranSessions.put(updated);

      await upsertXpLedgerEntry({
        sourceKey: `quran:${updated.id}`,
        sourceType: 'quran-reading',
        dateKey: updated.dateKey,
        amount: mins * XP_RULES.quranPerCompletedMinute,
        description: `Quran reading (${mins} min${updated.surah ? ` · ${updated.surah}` : ''})`,
      });

      newlyUnlocked = await evaluateAndPersistAllAchievements(updated.dateKey);
    }
  );
  return { newlyUnlocked };
}

export async function deleteQuranSession(sessionId: string): Promise<void> {
  await db.transaction('rw', [db.quranSessions, db.xpTransactions], async () => {
    await db.quranSessions.delete(sessionId);
    const xp = await db.xpTransactions
      .where('sourceKey')
      .equals(`quran:${sessionId}`)
      .first();
    if (xp) await db.xpTransactions.delete(xp.id);
  });
}

// =====================================
// Persistent Calendar Expansion State
// =====================================

const EXPANDED_YEARS_KEY = 'qazaExpandedYears';

export async function getPersistedExpandedYears(): Promise<number[] | null> {
  const row = await db.appMetadata.get(EXPANDED_YEARS_KEY);
  if (!row) return null;
  try {
    const parsed = JSON.parse(row.value);
    if (Array.isArray(parsed)) {
      return parsed.filter((n): n is number => typeof n === 'number');
    }
    return null;
  } catch {
    return null;
  }
}

export async function savePersistedExpandedYears(years: number[]): Promise<void> {
  await db.appMetadata.put({
    key: EXPANDED_YEARS_KEY,
    value: JSON.stringify(years),
  });
}
