import {
  PRAYER_TYPES,
  type AchievementId,
  type EarnedAchievement,
  type GoalSettings,
  type PrayerMonthRecord,
  type QazaSummary,
  type QazaTransaction,
} from '../domain/types';
import { formatDateKey, shiftDateKey } from '../utils/dates';
import { evaluateActiveGoal } from './goalEngine';
import { getDaySlotCodes } from './monthSlots';

export interface AchievementDefinition {
  id: AchievementId;
  title: string;
  description: string;
  requirementLabel: string;
  targetValue: number;
  category: 'qaza-milestone' | 'daily-consistency' | 'chapter-completion';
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
}

/**
 * Counts the longest consecutive streak (and whether at least 1 peaceful day exists)
 * across the daily tracking range (trackingStartDate .. todayDateKey).
 * A day counts as a "Peaceful Day" when all 5 prayers are either 'd' (daily done) or 'x' (exempt),
 * with at least 1 prayer completed ('d').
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

  // Iterate day by day from trackingStartDate through todayDateKey (bounded safely)
  let cursor = trackingStartDate;
  let guard = 0;
  while (cursor <= todayDateKey && guard < 40000) {
    guard += 1;
    const mKey = cursor.slice(0, 7);
    const day = Number(cursor.slice(8, 10));
    const month = monthMap.get(mKey);

    let dayComplete = false;
    if (month) {
      const codes = getDaySlotCodes(month, day);
      let completedCount = 0;
      let allApplicableDone = true;
      for (const p of PRAYER_TYPES) {
        const c = codes[p];
        if (c === 'd') {
          completedCount += 1;
        } else if (c === 'x') {
          // exempt does not break peaceful day
        } else {
          allApplicableDone = false;
        }
      }
      dayComplete = allApplicableDone && completedCount > 0;
    }

    if (dayComplete) {
      hasPeacefulDay = true;
      running += 1;
      if (running > bestStreak) bestStreak = running;
    } else {
      // Don't break currentStreak on today if today is still in progress
      if (cursor !== todayDateKey) {
        running = 0;
      }
    }

    cursor = shiftDateKey(cursor, 1);
  }

  return { hasPeacefulDay, bestStreak, currentStreak: running };
}

/**
 * Evaluates all 13 achievements, returning:
 * - newlyUnlocked: achievements whose criteria are met and were not previously earned
 * - progress: full progress view for the Sticker Album
 *
 * IMPORTANT: Already-earned achievements are NEVER revoked when a user misses a prayer later.
 */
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

  // Monthly Qaza total per YYYY-MM from non-reverted transactions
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

/** Utility for checking whether a specific day has all 5 prayers completed/exempt */
export function isDayPeaceful(
  month: PrayerMonthRecord | undefined,
  day: number
): boolean {
  if (!month) return false;
  const codes = getDaySlotCodes(month, day);
  let doneCount = 0;
  for (const p of PRAYER_TYPES) {
    if (codes[p] === 'd') doneCount += 1;
    else if (codes[p] !== 'x') return false;
  }
  return doneCount > 0;
}

export function getTodayMonthDay(now = new Date()): { monthKey: string; day: number; dateKey: string } {
  const dateKey = formatDateKey(now);
  return {
    dateKey,
    monthKey: dateKey.slice(0, 7),
    day: Number(dateKey.slice(8, 10)),
  };
}
