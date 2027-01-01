import { getAdhkarByCategory } from '../data/verifiedAdhkar';
import { TOTAL_QURAN_AYAHS } from '../data/quranMetadata';
import {
  PRAYER_TYPES,
  type AchievementId,
  type AdhkarDailyLog,
  type CustomDhikrLog,
  type EarnedAchievement,
  type GoalSettings,
  type PrayerMonthRecord,
  type QazaSummary,
  type QazaTransaction,
  type QuranAyahProgress,
  type QuranSession,
  type XpTransaction,
} from '../domain/types';
import { formatDateKey, shiftDateKey } from '../utils/dates';
import { evaluateActiveGoal } from './goalEngine';
import { getDaySlotCodes } from './monthSlots';
import { computeQuranProgressStats } from './quranMetrics';

export interface AchievementDefinition {
  id: AchievementId;
  title: string;
  description: string;
  requirementLabel: string;
  targetValue: number;
  category: 'qaza-milestone' | 'daily-consistency' | 'chapter-completion' | 'adhkar-dhikr' | 'quran' | 'xp';
}

export const ACHIEVEMENT_CATALOG: AchievementDefinition[] = [
  {
    id: 'first-step',
    title: 'First Step',
    description: 'Every meaningful journey begins with a single sincere prayer.',
    requirementLabel: 'Complete 1 Qaza prayer',
    targetValue: 1,
    category: 'qaza-milestone',
  },
  {
    id: 'little-bloom',
    title: 'Little Bloom',
    description: 'Ten recovered prayers planted like tender blossoms.',
    requirementLabel: 'Complete 10 Qaza prayers',
    targetValue: 10,
    category: 'qaza-milestone',
  },
  {
    id: 'growing-faith',
    title: 'Growing Faith',
    description: 'Fifty Qaza prayers fulfilled with quiet perseverance.',
    requirementLabel: 'Complete 50 Qaza prayers',
    targetValue: 50,
    category: 'qaza-milestone',
  },
  {
    id: 'shining-star',
    title: 'Shining Star',
    description: 'One hundred prayers restored — a glowing milestone in your journal.',
    requirementLabel: 'Complete 100 Qaza prayers',
    targetValue: 100,
    category: 'qaza-milestone',
  },
  {
    id: 'flourishing-garden',
    title: 'Flourishing Garden',
    description: 'Five hundred Qaza prayers completed with steady devotion.',
    requirementLabel: 'Complete 500 Qaza prayers',
    targetValue: 500,
    category: 'qaza-milestone',
  },
  {
    id: 'full-bloom',
    title: 'Full Bloom',
    description: 'One thousand recovered prayers — a thriving garden of consistency.',
    requirementLabel: 'Complete 1,000 Qaza prayers',
    targetValue: 1000,
    category: 'qaza-milestone',
  },
  {
    id: 'golden-journey',
    title: 'Golden Journey',
    description: 'Five thousand Qaza prayers fulfilled over your steadfast journey.',
    requirementLabel: 'Complete 5,000 Qaza prayers',
    targetValue: 5000,
    category: 'qaza-milestone',
  },
  {
    id: 'peaceful-day',
    title: 'Peaceful Day',
    description: 'Completed all applicable obligatory prayers in a single day.',
    requirementLabel: 'Complete all applicable daily prayers',
    targetValue: 1,
    category: 'daily-consistency',
  },
  {
    id: 'consistent-week',
    title: 'Consistent Week',
    description: 'Seven consecutive days of fulfilling all applicable daily prayers.',
    requirementLabel: 'Complete all applicable prayers for 7 consecutive days',
    targetValue: 7,
    category: 'daily-consistency',
  },
  {
    id: 'monthly-milestone',
    title: 'Monthly Milestone',
    description: 'Reached your monthly Qaza recovery target.',
    requirementLabel: 'Achieve a monthly Qaza target',
    targetValue: 1,
    category: 'chapter-completion',
  },
  {
    id: 'completed-chapter',
    title: 'Completed Chapter',
    description: 'Cleared every outstanding Qaza prayer in an entire historical month.',
    requirementLabel: 'Clear an entire historical month of Qaza',
    targetValue: 1,
    category: 'chapter-completion',
  },
  {
    id: 'year-of-progress',
    title: 'Year of Progress',
    description: 'Cleared every outstanding Qaza prayer in an entire historical year.',
    requirementLabel: 'Clear an entire historical year of Qaza',
    targetValue: 1,
    category: 'chapter-completion',
  },
  {
    id: 'journey-complete',
    title: 'Journey Complete',
    description: 'Cleared your entire tracked outstanding Qaza balance.',
    requirementLabel: 'Clear the entire outstanding Qaza balance',
    targetValue: 1,
    category: 'chapter-completion',
  },
  // Adhkar & Dhikr Achievements
  {
    id: 'first-adhkar',
    title: 'Gentle Whisper',
    description: 'Completed your very first verified Adhkar card.',
    requirementLabel: 'Complete 1 Adhkar card',
    targetValue: 1,
    category: 'adhkar-dhikr',
  },
  {
    id: 'morning-light',
    title: 'Morning Light',
    description: 'Completed every verified Morning Adhkar in one day.',
    requirementLabel: 'Complete a full Morning Adhkar collection',
    targetValue: 1,
    category: 'adhkar-dhikr',
  },
  {
    id: 'evening-peace',
    title: 'Evening Peace',
    description: 'Completed every verified Evening Adhkar in one day.',
    requirementLabel: 'Complete a full Evening Adhkar collection',
    targetValue: 1,
    category: 'adhkar-dhikr',
  },
  {
    id: 'dhikr-100',
    title: 'Hundred Petals',
    description: 'Recorded 100 cumulative Dhikr and Adhkar repetitions.',
    requirementLabel: 'Complete 100 Dhikr repetitions',
    targetValue: 100,
    category: 'adhkar-dhikr',
  },
  {
    id: 'dhikr-500',
    title: 'Tranquil Beads',
    description: 'Recorded 500 cumulative Dhikr and Adhkar repetitions.',
    requirementLabel: 'Complete 500 Dhikr repetitions',
    targetValue: 500,
    category: 'adhkar-dhikr',
  },
  {
    id: 'dhikr-1000',
    title: 'Heart in Remembrance',
    description: 'Recorded 1,000 cumulative Dhikr and Adhkar repetitions.',
    requirementLabel: 'Complete 1,000 Dhikr repetitions',
    targetValue: 1000,
    category: 'adhkar-dhikr',
  },
  // Quran Achievements
  {
    id: 'first-quran',
    title: 'Open Mushaf',
    description: 'Completed your first recorded Quran reading session.',
    requirementLabel: 'Complete 1 Quran reading session',
    targetValue: 1,
    category: 'quran',
  },
  {
    id: 'quran-1h',
    title: 'Hour of Reflection',
    description: 'Spent 1 full hour reading the Quran.',
    requirementLabel: 'Read Quran for 1 hour total',
    targetValue: 60,
    category: 'quran',
  },
  {
    id: 'quran-10h',
    title: 'Ten Hours of Light',
    description: 'Spent 10 cumulative hours reading the Quran.',
    requirementLabel: 'Read Quran for 10 hours total',
    targetValue: 600,
    category: 'quran',
  },
  {
    id: 'quran-30h',
    title: 'Companion of the Quran',
    description: 'Spent 30 cumulative hours reading the Quran.',
    requirementLabel: 'Read Quran for 30 hours total',
    targetValue: 1800,
    category: 'quran',
  },
  // XP Milestones
  {
    id: 'xp-500',
    title: 'Steady Rhythm',
    description: 'Reached 500 habit-tracking XP across your daily Ibadah journal.',
    requirementLabel: 'Accumulate 500 total XP',
    targetValue: 500,
    category: 'xp',
  },
  {
    id: 'xp-2500',
    title: 'Radiant Journal',
    description: 'Reached 2,500 habit-tracking XP through lasting daily devotion.',
    requirementLabel: 'Accumulate 2,500 total XP',
    targetValue: 2500,
    category: 'xp',
  },
  // Interactive Quran Reader Stickers
  {
    id: 'quran-first-ayah',
    title: 'First Ayah',
    description: 'Confirmed reading your very first Ayah in the Quran Reader.',
    requirementLabel: 'Mark 1 Ayah as read',
    targetValue: 1,
    category: 'quran',
  },
  {
    id: 'quran-first-surah',
    title: 'First Surah',
    description: 'Completed every Ayah of a full Surah.',
    requirementLabel: 'Complete 1 full Surah',
    targetValue: 1,
    category: 'quran',
  },
  {
    id: 'quran-first-juz',
    title: 'First Juz',
    description: 'Completed an entire Juz of the Noble Quran.',
    requirementLabel: 'Complete 1 full Juz',
    targetValue: 1,
    category: 'quran',
  },
  {
    id: 'quran-10-day',
    title: 'Ten Verses a Day',
    description: 'Read at least 10 confirmed Ayahs in a single day.',
    requirementLabel: 'Read 10 Ayahs in one day',
    targetValue: 10,
    category: 'quran',
  },
  {
    id: 'quran-100-ayahs',
    title: 'Hundred Verses',
    description: 'Confirmed 100 unique Ayahs in your Quran journey.',
    requirementLabel: 'Read 100 unique Ayahs',
    targetValue: 100,
    category: 'quran',
  },
  {
    id: 'quran-1000-ayahs',
    title: 'Thousand Verses',
    description: 'Confirmed 1,000 unique Ayahs with steady devotion.',
    requirementLabel: 'Read 1,000 unique Ayahs',
    targetValue: 1000,
    category: 'quran',
  },
  {
    id: 'quran-streak-7',
    title: 'Seven-Day Recitation',
    description: 'Read from the Quran for seven consecutive calendar days.',
    requirementLabel: 'Maintain a 7-day Quran reading streak',
    targetValue: 7,
    category: 'quran',
  },
  {
    id: 'quran-streak-30',
    title: 'Moon of Recitation',
    description: 'Read from the Quran for thirty consecutive calendar days.',
    requirementLabel: 'Maintain a 30-day Quran reading streak',
    targetValue: 30,
    category: 'quran',
  },
  {
    id: 'quran-complete',
    title: 'Khatm Journey',
    description: 'Completed every single Ayah across all 114 Surahs of the Quran.',
    requirementLabel: 'Complete all 6,236 Ayahs of the Quran',
    targetValue: TOTAL_QURAN_AYAHS,
    category: 'quran',
  },
];

export interface AchievementProgressItem {
  definition: AchievementDefinition;
  unlocked: boolean;
  unlockedAt: string | null;
  currentValue: number;
  targetValue: number;
  percent: number;
}

export interface AchievementEvalContext {
  summary: QazaSummary;
  months: PrayerMonthRecord[];
  transactions: QazaTransaction[];
  goalSettings: GoalSettings | null;
  trackingStartDate: string;
  todayDateKey: string;
  existingEarned: EarnedAchievement[];
  adhkarLogs?: AdhkarDailyLog[];
  customDhikrLogs?: CustomDhikrLog[];
  quranSessions?: QuranSession[];
  quranProgress?: QuranAyahProgress[];
  xpTransactions?: XpTransaction[];
}

/**
 * Counts consecutive daily completion streak across trackingStartDate..todayDateKey.
 * IMPORTANT: Fully exempt days (e.g. Menstrual Cycle mode where all 5 prayers are 'x')
 * NEVER penalize or break a user's streak — they seamlessly bridge across the exemption!
 */
export function computeDailyCompletionStreak(
  months: PrayerMonthRecord[],
  trackingStartDate: string,
  todayDateKey: string
): { hasPeacefulDay: boolean; bestStreak: number; currentStreak: number } {
  if (!trackingStartDate || trackingStartDate > todayDateKey) {
    return { hasPeacefulDay: false, bestStreak: 0, currentStreak: 0 };
  }

  const monthMap = new Map(months.map((m) => [m.monthKey, m]));
  let hasPeacefulDay = false;
  let bestStreak = 0;
  let running = 0;

  let cursor = trackingStartDate;
  let guard = 0;
  while (cursor <= todayDateKey && guard < 40000) {
    guard += 1;
    const mKey = cursor.slice(0, 7);
    const day = Number(cursor.slice(8, 10));
    const month = monthMap.get(mKey);

    let dayComplete = false;
    let dayFullyExempt = false;

    if (month) {
      const codes = getDaySlotCodes(month, day);
      let completedCount = 0;
      let exemptCount = 0;
      let allApplicableDone = true;
      for (const p of PRAYER_TYPES) {
        const c = codes[p];
        if (c === 'd') {
          completedCount += 1;
        } else if (c === 'x') {
          exemptCount += 1;
        } else {
          allApplicableDone = false;
        }
      }
      dayFullyExempt = exemptCount === 5;
      dayComplete = allApplicableDone && completedCount > 0;
    }

    if (dayComplete) {
      hasPeacefulDay = true;
      running += 1;
      if (running > bestStreak) bestStreak = running;
    } else if (dayFullyExempt) {
      // Menstrual/exemption day: never breaks or penalizes the streak!
    } else {
      if (cursor !== todayDateKey) {
        running = 0;
      }
    }

    cursor = shiftDateKey(cursor, 1);
  }

  return { hasPeacefulDay, bestStreak, currentStreak: running };
}

function hasCompletedCategoryOnAnyDay(
  logs: AdhkarDailyLog[],
  category: 'morning' | 'evening'
): boolean {
  const requiredIds = getAdhkarByCategory(category).map((a) => a.id);
  if (requiredIds.length === 0) return false;
  const byDate = new Map<string, Set<string>>();
  for (const log of logs) {
    if (log.category !== category || !log.completed) continue;
    let set = byDate.get(log.dateKey);
    if (!set) {
      set = new Set();
      byDate.set(log.dateKey, set);
    }
    set.add(log.adhkarId);
  }
  for (const completedSet of byDate.values()) {
    if (requiredIds.every((id) => completedSet.has(id))) return true;
  }
  return false;
}

export function evaluateAchievements(ctx: AchievementEvalContext): {
  newlyUnlocked: AchievementId[];
  progress: AchievementProgressItem[];
} {
  const earnedMap = new Map(ctx.existingEarned.map((e) => [e.id, e]));
  const recovered = ctx.summary.totalRecovered;
  const activeGoal = evaluateActiveGoal(
    ctx.goalSettings,
    ctx.summary.outstandingByPrayer,
    ctx.todayDateKey
  );

  const monthlyRecoveredTotals = new Map<string, number>();
  for (const tx of ctx.transactions) {
    if (tx.revertedAt) continue;
    const mKey = tx.dateKey.slice(0, 7);
    monthlyRecoveredTotals.set(mKey, (monthlyRecoveredTotals.get(mKey) ?? 0) + tx.totalCount);
  }
  const maxRecoveredInAnyMonth = Math.max(0, ...monthlyRecoveredTotals.values());
  const monthlyTarget = Math.max(1, activeGoal.monthlyTarget || 30);

  const { hasPeacefulDay, bestStreak } = computeDailyCompletionStreak(
    ctx.months,
    ctx.trackingStartDate,
    ctx.todayDateKey
  );

  const adhkarLogs = ctx.adhkarLogs ?? [];
  const customDhikrLogs = ctx.customDhikrLogs ?? [];
  const quranSessions = (ctx.quranSessions ?? []).filter((s) => s.status === 'completed');
  const xpTransactions = ctx.xpTransactions ?? [];

  const completedAdhkarCount = adhkarLogs.filter((l) => l.completed).length;
  const morningComplete = hasCompletedCategoryOnAnyDay(adhkarLogs, 'morning');
  const eveningComplete = hasCompletedCategoryOnAnyDay(adhkarLogs, 'evening');
  const totalDhikrReps =
    adhkarLogs.reduce((acc, l) => acc + l.count, 0) +
    customDhikrLogs.reduce((acc, l) => acc + l.count, 0);

  const completedQuranSessions = quranSessions.length;
  const totalQuranMinutes = Math.floor(
    quranSessions.reduce((acc, s) => acc + s.durationSeconds, 0) / 60
  );
  const quranStats = computeQuranProgressStats(
    ctx.quranProgress ?? [],
    quranSessions,
    ctx.todayDateKey
  );

  const totalXp = Math.max(
    0,
    xpTransactions.reduce((acc, tx) => acc + tx.amount, 0)
  );

  const newlyUnlocked: AchievementId[] = [];
  const progress: AchievementProgressItem[] = [];

  for (const def of ACHIEVEMENT_CATALOG) {
    const existing = earnedMap.get(def.id);
    let currentValue = 0;
    let targetValue = def.targetValue;
    let conditionMet = false;

    switch (def.id) {
      case 'first-step':
      case 'little-bloom':
      case 'growing-faith':
      case 'shining-star':
      case 'flourishing-garden':
      case 'full-bloom':
      case 'golden-journey':
        currentValue = recovered;
        conditionMet = recovered >= def.targetValue;
        break;
      case 'peaceful-day':
        currentValue = hasPeacefulDay ? 1 : 0;
        conditionMet = hasPeacefulDay;
        break;
      case 'consistent-week':
        currentValue = Math.min(7, bestStreak);
        conditionMet = bestStreak >= 7;
        break;
      case 'monthly-milestone':
        currentValue = maxRecoveredInAnyMonth;
        targetValue = monthlyTarget;
        conditionMet = maxRecoveredInAnyMonth >= monthlyTarget && maxRecoveredInAnyMonth > 0;
        break;
      case 'completed-chapter':
        currentValue = ctx.summary.clearedMonthsCount;
        conditionMet = ctx.summary.clearedMonthsCount >= 1;
        break;
      case 'year-of-progress':
        currentValue = ctx.summary.clearedYearsCount;
        conditionMet = ctx.summary.clearedYearsCount >= 1;
        break;
      case 'journey-complete':
        currentValue =
          ctx.summary.totalOutstanding === 0 && ctx.summary.totalRecovered > 0 ? 1 : 0;
        conditionMet =
          ctx.summary.totalOutstanding === 0 && ctx.summary.totalRecovered > 0;
        break;
      case 'first-adhkar':
        currentValue = Math.min(1, completedAdhkarCount);
        conditionMet = completedAdhkarCount >= 1;
        break;
      case 'morning-light':
        currentValue = morningComplete ? 1 : 0;
        conditionMet = morningComplete;
        break;
      case 'evening-peace':
        currentValue = eveningComplete ? 1 : 0;
        conditionMet = eveningComplete;
        break;
      case 'dhikr-100':
      case 'dhikr-500':
      case 'dhikr-1000':
        currentValue = totalDhikrReps;
        conditionMet = totalDhikrReps >= def.targetValue;
        break;
      case 'first-quran':
        currentValue = Math.min(1, completedQuranSessions);
        conditionMet = completedQuranSessions >= 1;
        break;
      case 'quran-1h':
      case 'quran-10h':
      case 'quran-30h':
        currentValue = totalQuranMinutes;
        conditionMet = totalQuranMinutes >= def.targetValue;
        break;
      case 'xp-500':
      case 'xp-2500':
        currentValue = totalXp;
        conditionMet = totalXp >= def.targetValue;
        break;
      case 'quran-first-ayah':
        currentValue = Math.min(1, quranStats.uniqueAyahsRead);
        conditionMet = quranStats.uniqueAyahsRead >= 1;
        break;
      case 'quran-first-surah':
        currentValue = Math.min(1, quranStats.completedSurahs.length);
        conditionMet = quranStats.completedSurahs.length >= 1;
        break;
      case 'quran-first-juz':
        currentValue = Math.min(1, quranStats.completedJuzs.length);
        conditionMet = quranStats.completedJuzs.length >= 1;
        break;
      case 'quran-10-day':
        currentValue = quranStats.maxAyahsInOneDay;
        conditionMet = quranStats.maxAyahsInOneDay >= 10;
        break;
      case 'quran-100-ayahs':
        currentValue = quranStats.uniqueAyahsRead;
        conditionMet = quranStats.uniqueAyahsRead >= 100;
        break;
      case 'quran-1000-ayahs':
        currentValue = quranStats.uniqueAyahsRead;
        conditionMet = quranStats.uniqueAyahsRead >= 1000;
        break;
      case 'quran-streak-7':
        currentValue = quranStats.longestStreak;
        conditionMet = quranStats.longestStreak >= 7;
        break;
      case 'quran-streak-30':
        currentValue = quranStats.longestStreak;
        conditionMet = quranStats.longestStreak >= 30;
        break;
      case 'quran-complete':
        currentValue = quranStats.uniqueAyahsRead;
        conditionMet = quranStats.uniqueAyahsRead >= TOTAL_QURAN_AYAHS;
        break;
    }

    const unlocked = Boolean(existing) || conditionMet;
    if (!existing && conditionMet) {
      newlyUnlocked.push(def.id);
    }

    const clampedPct = unlocked
      ? 100
      : Math.min(99, Math.round((currentValue / Math.max(1, targetValue)) * 100));

    progress.push({
      definition: def,
      unlocked,
      unlockedAt: existing?.unlockedAt ?? (conditionMet ? new Date().toISOString() : null),
      currentValue: unlocked ? Math.max(currentValue, targetValue) : currentValue,
      targetValue,
      percent: clampedPct,
    });
  }

  return { newlyUnlocked, progress };
}

export function getAchievementById(id: AchievementId): AchievementDefinition {
  return ACHIEVEMENT_CATALOG.find((a) => a.id === id) ?? ACHIEVEMENT_CATALOG[0]!;
}

export function getTodayMonthDay(now = new Date()): { monthKey: string; day: number; dateKey: string } {
  const dateKey = formatDateKey(now);
  return {
    dateKey,
    monthKey: dateKey.slice(0, 7),
    day: Number(dateKey.slice(8, 10)),
  };
}
