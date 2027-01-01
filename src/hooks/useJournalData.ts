import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { createDefaultQuranSettings, db } from '../db/database';
import { calculateLevelProgress } from '../domain/xpConfig';
import { evaluateAchievements } from '../services/achievementEngine';
import { evaluateActiveGoal } from '../services/goalEngine';
import { computeQazaSummary, computeYearSummaries } from '../services/monthSlots';
import { computeQuranProgressStats } from '../services/quranMetrics';
import { getTodayDateKey } from '../utils/dates';

export function useProfile() {
  const result = useLiveQuery(async () => {
    const p = await db.profile.get('primary');
    return p ?? null;
  }, []);
  return {
    profile: result ?? null,
    isLoading: result === undefined,
  };
}

export function useAllPrayerMonths() {
  return useLiveQuery(() => db.prayerMonths.orderBy('monthKey').toArray(), []) ?? [];
}

export function useYearMonths(year: number | null) {
  return (
    useLiveQuery(async () => {
      if (year === null) return [];
      const rows = await db.prayerMonths.where('year').equals(year).toArray();
      return rows.sort((a, b) => a.month - b.month);
    }, [year]) ?? []
  );
}

export function useMonthRecord(monthKey: string | null) {
  return useLiveQuery(async () => {
    if (!monthKey) return null;
    return (await db.prayerMonths.get(monthKey)) ?? null;
  }, [monthKey]);
}

export function useGoalSettings() {
  return useLiveQuery(async () => (await db.goalSettings.get('primary')) ?? null, []);
}

export function useExemptions() {
  return (
    useLiveQuery(() => db.exemptions.orderBy('startDate').reverse().toArray(), []) ?? []
  );
}

export function useActiveMenstruation() {
  const exemptions = useExemptions();
  return useMemo(
    () => exemptions.find((e) => e.category === 'menstruation' && e.isActive) ?? null,
    [exemptions]
  );
}

export function useQazaTransactions() {
  return (
    useLiveQuery(() => db.qazaTransactions.orderBy('createdAt').reverse().toArray(), []) ??
    []
  );
}

export function useEarnedAchievements() {
  return useLiveQuery(() => db.earnedAchievements.toArray(), []) ?? [];
}

export function useBalanceSnapshots() {
  return (
    useLiveQuery(() => db.balanceSnapshots.orderBy('dateKey').toArray(), []) ?? []
  );
}

export function useHistoricalAdjustments() {
  return (
    useLiveQuery(
      () => db.historicalAdjustments.orderBy('createdAt').reverse().limit(40).toArray(),
      []
    ) ?? []
  );
}

export function useAdhkarLogs() {
  return useLiveQuery(() => db.adhkarLogs.toArray(), []) ?? [];
}

export function useAdhkarFavorites() {
  return useLiveQuery(() => db.adhkarFavorites.toArray(), []) ?? [];
}

export function useAdhkarRoutine() {
  return useLiveQuery(() => db.adhkarRoutine.orderBy('order').toArray(), []) ?? [];
}

export function useCustomDhikrItems() {
  return useLiveQuery(() => db.customDhikr.orderBy('createdAt').reverse().toArray(), []) ?? [];
}

export function useCustomDhikrLogs() {
  return useLiveQuery(() => db.customDhikrLogs.toArray(), []) ?? [];
}

export function useQuranSessions() {
  return useLiveQuery(() => db.quranSessions.orderBy('createdAt').reverse().toArray(), []) ?? [];
}

export function useXpTransactions() {
  return useLiveQuery(() => db.xpTransactions.orderBy('createdAt').reverse().toArray(), []) ?? [];
}

export function useQuranProgress() {
  return useLiveQuery(() => db.quranProgress.toArray(), []) ?? [];
}

export function useQuranBookmarks() {
  return (
    useLiveQuery(() => db.quranBookmarks.orderBy('createdAt').reverse().toArray(), []) ?? []
  );
}

export function useQuranFavoriteSurahs() {
  return useLiveQuery(() => db.quranFavoriteSurahs.toArray(), []) ?? [];
}

export function useQuranSettings() {
  const row = useLiveQuery(async () => (await db.quranSettings.get('primary')) ?? null, []);
  return useMemo(() => row ?? createDefaultQuranSettings(), [row]);
}

export function useQuranListeningLogs() {
  return (
    useLiveQuery(() => db.quranListeningLogs.orderBy('createdAt').reverse().toArray(), []) ?? []
  );
}

export function useJournalOverview() {
  const { profile, isLoading } = useProfile();
  const months = useAllPrayerMonths();
  const goalSettings = useGoalSettings();
  const transactions = useQazaTransactions();
  const earnedAchievements = useEarnedAchievements();
  const adhkarLogs = useAdhkarLogs();
  const adhkarRoutine = useAdhkarRoutine();
  const customDhikrLogs = useCustomDhikrLogs();
  const quranSessions = useQuranSessions();
  const quranProgress = useQuranProgress();
  const quranBookmarks = useQuranBookmarks();
  const quranFavoriteSurahs = useQuranFavoriteSurahs();
  const quranSettings = useQuranSettings();
  const quranListeningLogs = useQuranListeningLogs();
  const xpTransactions = useXpTransactions();
  const activeMenstruation = useActiveMenstruation();
  const todayKey = getTodayDateKey();

  const summary = useMemo(() => computeQazaSummary(months), [months]);
  const yearSummaries = useMemo(() => computeYearSummaries(months), [months]);
  const quranStats = useMemo(
    () =>
      computeQuranProgressStats(
        quranProgress,
        quranSessions,
        todayKey,
        quranSettings.dailyAyahGoal
      ),
    [quranProgress, quranSessions, todayKey, quranSettings.dailyAyahGoal]
  );

  const activeGoal = useMemo(
    () => evaluateActiveGoal(goalSettings ?? null, summary.outstandingByPrayer, todayKey),
    [goalSettings, summary.outstandingByPrayer, todayKey]
  );

  const totalXp = useMemo(
    () => Math.max(0, xpTransactions.reduce((acc, tx) => acc + tx.amount, 0)),
    [xpTransactions]
  );

  const todayXp = useMemo(
    () =>
      xpTransactions
        .filter((tx) => tx.dateKey === todayKey)
        .reduce((acc, tx) => acc + tx.amount, 0),
    [xpTransactions, todayKey]
  );

  const levelProgress = useMemo(() => calculateLevelProgress(totalXp), [totalXp]);

  const achievementProgress = useMemo(() => {
    if (!profile) return [];
    return evaluateAchievements({
      summary,
      months,
      transactions,
      goalSettings: goalSettings ?? null,
      trackingStartDate: profile.trackingStartDate,
      todayDateKey: todayKey,
      existingEarned: earnedAchievements,
      adhkarLogs,
      adhkarRoutine,
      customDhikrLogs,
      quranSessions,
      quranProgress,
      quranSettings,
      xpTransactions,
    }).progress;
  }, [
    profile,
    summary,
    months,
    transactions,
    goalSettings,
    todayKey,
    earnedAchievements,
    adhkarLogs,
    adhkarRoutine,
    customDhikrLogs,
    quranSessions,
    quranProgress,
    quranSettings,
    xpTransactions,
  ]);

  return {
    profile,
    isLoading,
    months,
    summary,
    yearSummaries,
    goalSettings: goalSettings ?? null,
    activeGoal,
    transactions,
    earnedAchievements,
    adhkarLogs,
    adhkarRoutine,
    customDhikrLogs,
    quranSessions,
    quranProgress,
    quranBookmarks,
    quranFavoriteSurahs,
    quranSettings,
    quranListeningLogs,
    quranStats,
    xpTransactions,
    totalXp,
    todayXp,
    levelProgress,
    activeMenstruation,
    achievementProgress,
    todayKey,
  };
}
