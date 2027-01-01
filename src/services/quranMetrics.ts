import {
  JUZ_LIST,
  SURAH_LIST,
  TOTAL_QURAN_AYAHS,
  type JuzMeta,
  type SurahMeta,
} from '../data/quranMetadata';
import type { QuranAyahProgress, QuranSession } from '../domain/types';
import { shiftDateKey } from '../utils/dates';

export interface QuranProgressStats {
  uniqueAyahsRead: number;
  totalRecitationsCount: number;
  completionPercent: number;
  ayahsReadToday: number;
  maxAyahsInOneDay: number;
  completedSurahs: number[];
  completedJuzs: number[];
  surahProgressMap: Record<number, { read: number; total: number; percent: number }>;
  juzProgressMap: Record<number, { read: number; total: number; percent: number }>;
  currentStreak: number;
  longestStreak: number;
  daysReadThisMonth: number;
  activeDateKeys: string[];
  dailyAyahCounts: Record<string, number>;
  dailyGoalsCompletedCount: number;
  estimatedDaysToComplete: number | null;
}

/**
 * Pure, deterministic Quran reading analytics computed from real stored QuranAyahProgress
 * and QuranSession records using the user's local calendar dates.
 */
export function computeQuranProgressStats(
  progressRows: QuranAyahProgress[],
  sessions: QuranSession[],
  todayKey: string,
  dailyAyahGoal = 10
): QuranProgressStats {
  const uniqueAyahsRead = progressRows.length;
  let totalRecitationsCount = 0;

  const surahReadSets = new Map<number, Set<number>>();
  const juzReadCounts = new Map<number, number>();
  const dailyAyahCounts: Record<string, number> = {};

  for (const row of progressRows) {
    totalRecitationsCount += Math.max(1, row.readCount);

    let sSet = surahReadSets.get(row.surahNumber);
    if (!sSet) {
      sSet = new Set<number>();
      surahReadSets.set(row.surahNumber, sSet);
    }
    sSet.add(row.ayahNumber);

    juzReadCounts.set(row.juzNumber, (juzReadCounts.get(row.juzNumber) ?? 0) + 1);

    const dates =
      Array.isArray(row.readDateKeys) && row.readDateKeys.length > 0
        ? row.readDateKeys
        : [row.lastReadDateKey];
    for (const dk of dates) {
      if (!dk) continue;
      dailyAyahCounts[dk] = (dailyAyahCounts[dk] ?? 0) + 1;
    }
  }

  // Surah progress & completed Surahs
  const surahProgressMap: Record<number, { read: number; total: number; percent: number }> = {};
  const completedSurahs: number[] = [];
  for (const s of SURAH_LIST as SurahMeta[]) {
    const read = surahReadSets.get(s.id)?.size ?? 0;
    const pct = Math.min(100, Math.round((read / s.versesCount) * 100));
    surahProgressMap[s.id] = { read, total: s.versesCount, percent: pct };
    if (read >= s.versesCount) {
      completedSurahs.push(s.id);
    }
  }

  // Juz progress & completed Juzs
  const juzProgressMap: Record<number, { read: number; total: number; percent: number }> = {};
  const completedJuzs: number[] = [];
  for (const j of JUZ_LIST as JuzMeta[]) {
    const read = juzReadCounts.get(j.juzNumber) ?? 0;
    const pct = Math.min(100, Math.round((read / j.versesCount) * 100));
    juzProgressMap[j.juzNumber] = { read, total: j.versesCount, percent: pct };
    if (read >= j.versesCount) {
      completedJuzs.push(j.juzNumber);
    }
  }

  // Active reading dates = any local date with >= 1 confirmed Ayah read OR >= 1 completed reading session
  const activeDateSet = new Set<string>(Object.keys(dailyAyahCounts));
  for (const sess of sessions) {
    if (sess.status === 'completed' && sess.durationSeconds > 0 && sess.dateKey) {
      activeDateSet.add(sess.dateKey);
    }
  }

  const activeDateKeys = Array.from(activeDateSet).sort();

  // Compute longest streak across all sorted active dates
  let longestStreak = 0;
  let run = 0;
  let prevDate: string | null = null;
  for (const dk of activeDateKeys) {
    if (prevDate && shiftDateKey(prevDate, 1) === dk) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longestStreak) longestStreak = run;
    prevDate = dk;
  }

  // Current streak: consecutive days ending on todayKey (or yesterday if user hasn't read yet today)
  let currentStreak = 0;
  const startCursor = activeDateSet.has(todayKey)
    ? todayKey
    : activeDateSet.has(shiftDateKey(todayKey, -1))
      ? shiftDateKey(todayKey, -1)
      : null;
  if (startCursor) {
    let cursor = startCursor;
    let guard = 0;
    while (activeDateSet.has(cursor) && guard < 10000) {
      currentStreak += 1;
      cursor = shiftDateKey(cursor, -1);
      guard += 1;
    }
  }

  const currentMonthPrefix = todayKey.slice(0, 7);
  const daysReadThisMonth = activeDateKeys.filter((d) => d.startsWith(currentMonthPrefix)).length;

  const ayahsReadToday = dailyAyahCounts[todayKey] ?? 0;
  const maxAyahsInOneDay = Object.values(dailyAyahCounts).reduce(
    (max, count) => (count > max ? count : max),
    0
  );

  const safeGoal = Math.max(1, dailyAyahGoal);
  const dailyGoalsCompletedCount = Object.values(dailyAyahCounts).filter(
    (count) => count >= safeGoal
  ).length;

  const remainingUnique = Math.max(0, TOTAL_QURAN_AYAHS - uniqueAyahsRead);
  const estimatedDaysToComplete =
    remainingUnique === 0 ? 0 : Math.ceil(remainingUnique / safeGoal);

  const completionPercent = Math.min(
    100,
    Math.round((uniqueAyahsRead / TOTAL_QURAN_AYAHS) * 1000) / 10
  );

  return {
    uniqueAyahsRead,
    totalRecitationsCount,
    completionPercent,
    ayahsReadToday,
    maxAyahsInOneDay,
    completedSurahs,
    completedJuzs,
    surahProgressMap,
    juzProgressMap,
    currentStreak,
    longestStreak,
    daysReadThisMonth,
    activeDateKeys,
    dailyAyahCounts,
    dailyGoalsCompletedCount,
    estimatedDaysToComplete,
  };
}
