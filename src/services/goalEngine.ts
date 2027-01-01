import { differenceInCalendarDays, intervalToDuration } from 'date-fns';
import {
  PRAYER_TYPES,
  createEmptyPrayerCounts,
  sumPrayerCounts,
  type GoalPlanId,
  type GoalPlanRecommendation,
  type GoalSettings,
  type PrayerCounts,
} from '../domain/types';
import { getTodayDateKey, parseDateKey, shiftDateKey } from '../utils/dates';

/**
 * Largest-remainder proportional distribution across prayer types.
 * Respects each prayer type's remaining balance so categories with 0 remaining receive 0,
 * and categories with higher remaining counts receive proportionally more daily slots.
 */
export function distributeDailyTargetByPrayer(
  dailyTotal: number,
  outstandingByPrayer: PrayerCounts
): PrayerCounts {
  const result = createEmptyPrayerCounts();
  const totalOutstanding = sumPrayerCounts(outstandingByPrayer);
  const safeTotal = Math.max(0, Math.round(dailyTotal));

  if (safeTotal === 0 || totalOutstanding === 0) {
    return result;
  }

  const effectiveTotal = Math.min(safeTotal, totalOutstanding);
  const quotas = PRAYER_TYPES.map((p) => {
    const exact = (outstandingByPrayer[p] / totalOutstanding) * effectiveTotal;
    const floorVal = Math.floor(exact);
    return {
      prayer: p,
      floorVal,
      remainder: exact - floorVal,
      cap: outstandingByPrayer[p],
    };
  });

  let assigned = 0;
  for (const q of quotas) {
    result[q.prayer] = Math.min(q.floorVal, q.cap);
    assigned += result[q.prayer];
  }

  const sortedByRem = [...quotas].sort((a, b) => {
    if (b.remainder !== a.remainder) return b.remainder - a.remainder;
    return b.cap - a.cap;
  });

  let guard = 0;
  while (assigned < effectiveTotal && guard < 20) {
    guard += 1;
    let progressed = false;
    for (const q of sortedByRem) {
      if (assigned >= effectiveTotal) break;
      if (result[q.prayer] < q.cap) {
        result[q.prayer] += 1;
        assigned += 1;
        progressed = true;
      }
    }
    if (!progressed) break;
  }

  return result;
}

/**
 * Calendar-accurate years, months, and remaining days breakdown between today and completion date.
 */
export function computeCalendarYMD(
  todayKey: string,
  totalDays: number
): { years: number; months: number; days: number } {
  if (totalDays <= 0) return { years: 0, months: 0, days: 0 };
  const start = parseDateKey(todayKey);
  const end = parseDateKey(shiftDateKey(todayKey, totalDays));
  const dur = intervalToDuration({ start, end });
  return {
    years: dur.years ?? 0,
    months: dur.months ?? 0,
    days: dur.days ?? 0,
  };
}

export function formatDurationEstimate(
  years: number,
  months: number,
  totalDays: number,
  remainingDays?: number
): string {
  if (totalDays <= 0) return 'Completed';
  const parts: string[] = [];
  if (years > 0) parts.push(`${years} year${years === 1 ? '' : 's'}`);
  if (months > 0) parts.push(`${months} month${months === 1 ? '' : 's'}`);
  const d = remainingDays ?? (years === 0 && months === 0 ? totalDays : 0);
  if (d > 0) parts.push(`${d} day${d === 1 ? '' : 's'}`);
  if (parts.length === 0) return `${totalDays} day${totalDays === 1 ? '' : 's'}`;
  if (parts.length === 1) return parts[0]!;
  if (parts.length === 2) return `${parts[0]} and ${parts[1]}`;
  return `${parts[0]}, ${parts[1]}, and ${parts[2]}`;
}

export function buildPlanRecommendation(
  planId: GoalPlanId,
  title: string,
  subtitle: string,
  dailyExtraTarget: number,
  outstandingByPrayer: PrayerCounts,
  todayKey: string = getTodayDateKey()
): GoalPlanRecommendation {
  const totalOutstanding = sumPrayerCounts(outstandingByPrayer);

  if (totalOutstanding === 0) {
    return {
      planId,
      title,
      subtitle,
      dailyExtraTarget: 0,
      weeklyTarget: 0,
      monthlyTarget: 0,
      suggestedDistribution: createEmptyPrayerCounts(),
      estimatedDays: 0,
      estimatedYears: 0,
      estimatedMonths: 0,
      estimatedRemainingDays: 0,
      estimatedCompletionDate: todayKey,
      isComplete: true,
    };
  }

  const safeDaily = Math.max(1, Math.round(dailyExtraTarget));
  const distribution = distributeDailyTargetByPrayer(safeDaily, outstandingByPrayer);
  const estimatedDays = Math.ceil(totalOutstanding / safeDaily);
  const ymd = computeCalendarYMD(todayKey, estimatedDays);
  const estimatedCompletionDate = shiftDateKey(todayKey, estimatedDays);

  return {
    planId,
    title,
    subtitle,
    dailyExtraTarget: safeDaily,
    weeklyTarget: safeDaily * 7,
    monthlyTarget: safeDaily * 30,
    suggestedDistribution: distribution,
    estimatedDays,
    estimatedYears: ymd.years,
    estimatedMonths: ymd.months,
    estimatedRemainingDays: ymd.days,
    estimatedCompletionDate,
    isComplete: false,
  };
}

export function generatePresetGoalPlans(
  outstandingByPrayer: PrayerCounts,
  todayKey: string = getTodayDateKey()
): GoalPlanRecommendation[] {
  const total = sumPrayerCounts(outstandingByPrayer);
  const gentleDaily = total > 0 ? Math.min(total, 2) : 2;
  const balancedDaily = total > 0 ? Math.min(total, 5) : 5;
  const acceleratedDaily = total > 0 ? Math.min(total, 10) : 10;

  return [
    buildPlanRecommendation(
      'gentle',
      'Gentle Pace',
      '2 extra Qaza prayers daily alongside your daily obligatory Salah.',
      gentleDaily,
      outstandingByPrayer,
      todayKey
    ),
    buildPlanRecommendation(
      'balanced',
      'One Full Qaza Day per Day',
      '5 extra prayers daily — pair one Qaza with each daily prayer.',
      balancedDaily,
      outstandingByPrayer,
      todayKey
    ),
    buildPlanRecommendation(
      'accelerated',
      'Two Full Qaza Days per Day',
      '10 extra prayers daily — steady momentum for larger balances.',
      acceleratedDaily,
      outstandingByPrayer,
      todayKey
    ),
  ];
}

export function calculatePerPrayerCustomPlan(
  perPrayerDailyTargets: PrayerCounts,
  outstandingByPrayer: PrayerCounts,
  todayKey: string = getTodayDateKey()
): GoalPlanRecommendation & { uncoveredPrayers: string[] } {
  const totalOutstanding = sumPrayerCounts(outstandingByPrayer);
  const dailySum = sumPrayerCounts(perPrayerDailyTargets);

  if (totalOutstanding === 0) {
    return {
      ...buildPlanRecommendation(
        'custom',
        'Custom Plan',
        'Tailored daily targets by prayer category.',
        0,
        outstandingByPrayer,
        todayKey
      ),
      uncoveredPrayers: [],
    };
  }

  let maxDays = 0;
  const uncoveredPrayers: string[] = [];

  for (const p of PRAYER_TYPES) {
    const rem = outstandingByPrayer[p];
    const target = Math.max(0, perPrayerDailyTargets[p]);
    if (rem > 0 && target === 0) {
      uncoveredPrayers.push(p);
    } else if (rem > 0 && target > 0) {
      maxDays = Math.max(maxDays, Math.ceil(rem / target));
    }
  }

  const effectiveDays =
    uncoveredPrayers.length > 0
      ? dailySum > 0
        ? Math.ceil(totalOutstanding / dailySum)
        : 0
      : maxDays;

  const ymd = computeCalendarYMD(todayKey, effectiveDays);
  const estimatedCompletionDate =
    effectiveDays > 0 ? shiftDateKey(todayKey, effectiveDays) : null;

  return {
    planId: 'custom',
    title: 'Custom Plan',
    subtitle: 'Your personalized per-prayer daily rhythm.',
    dailyExtraTarget: dailySum,
    weeklyTarget: dailySum * 7,
    monthlyTarget: dailySum * 30,
    suggestedDistribution: { ...perPrayerDailyTargets },
    estimatedDays: effectiveDays,
    estimatedYears: ymd.years,
    estimatedMonths: ymd.months,
    estimatedRemainingDays: ymd.days,
    estimatedCompletionDate,
    isComplete: false,
    uncoveredPrayers,
  };
}

export function calculateTargetDatePlan(
  targetDateKey: string,
  outstandingByPrayer: PrayerCounts,
  todayKey: string = getTodayDateKey()
): GoalPlanRecommendation & { exactDailyAverage: number; isIntense: boolean } {
  const totalOutstanding = sumPrayerCounts(outstandingByPrayer);
  if (totalOutstanding === 0) {
    return {
      ...buildPlanRecommendation(
        'target-date',
        'Target Date Plan',
        'All tracked Qaza prayers are already complete.',
        0,
        outstandingByPrayer,
        todayKey
      ),
      exactDailyAverage: 0,
      isIntense: false,
    };
  }

  const diffDays = Math.max(
    1,
    differenceInCalendarDays(parseDateKey(targetDateKey), parseDateKey(todayKey))
  );
  const exactDailyAverage = Math.round((totalOutstanding / diffDays) * 10) / 10;
  const requiredDailyCeil = Math.max(1, Math.ceil(totalOutstanding / diffDays));
  const distribution = distributeDailyTargetByPrayer(
    requiredDailyCeil,
    outstandingByPrayer
  );
  const ymd = computeCalendarYMD(todayKey, diffDays);

  return {
    planId: 'target-date',
    title: 'Target Date Plan',
    subtitle: `Estimated pace to finish by ${targetDateKey}.`,
    dailyExtraTarget: requiredDailyCeil,
    weeklyTarget: Math.ceil(exactDailyAverage * 7),
    monthlyTarget: Math.ceil(exactDailyAverage * 30),
    suggestedDistribution: distribution,
    estimatedDays: diffDays,
    estimatedYears: ymd.years,
    estimatedMonths: ymd.months,
    estimatedRemainingDays: ymd.days,
    estimatedCompletionDate: targetDateKey,
    isComplete: false,
    exactDailyAverage,
    isIntense: exactDailyAverage > 15,
  };
}

export function calculateTimelineOption(
  years: number,
  outstandingByPrayer: PrayerCounts,
  todayKey: string = getTodayDateKey()
): GoalPlanRecommendation & { exactDailyAverage: number; isIntense: boolean } {
  const targetDateKey = shiftDateKey(todayKey, Math.round(years * 365.25));
  return calculateTargetDatePlan(targetDateKey, outstandingByPrayer, todayKey);
}

export function evaluateActiveGoal(
  settings: GoalSettings | null | undefined,
  outstandingByPrayer: PrayerCounts,
  todayKey: string = getTodayDateKey()
): GoalPlanRecommendation {
  if (!settings) {
    return generatePresetGoalPlans(outstandingByPrayer, todayKey)[1]!;
  }

  if (settings.planId === 'target-date' && settings.targetCompletionDate) {
    const safeTarget =
      settings.targetCompletionDate > todayKey
        ? settings.targetCompletionDate
        : shiftDateKey(todayKey, 30);
    return calculateTargetDatePlan(safeTarget, outstandingByPrayer, todayKey);
  }

  if (settings.planId === 'custom' && settings.useCustomPerPrayerTargets) {
    return calculatePerPrayerCustomPlan(
      settings.perPrayerDailyTargets,
      outstandingByPrayer,
      todayKey
    );
  }

  if (settings.planId === 'gentle') {
    return generatePresetGoalPlans(outstandingByPrayer, todayKey)[0]!;
  }
  if (settings.planId === 'balanced') {
    return generatePresetGoalPlans(outstandingByPrayer, todayKey)[1]!;
  }
  if (settings.planId === 'accelerated') {
    return generatePresetGoalPlans(outstandingByPrayer, todayKey)[2]!;
  }

  return buildPlanRecommendation(
    'custom',
    'Custom Daily Target',
    'A custom daily Qaza goal set by you.',
    Math.max(1, settings.dailyTotalTarget),
    outstandingByPrayer,
    todayKey
  );
}

export function createDefaultGoalSettings(): GoalSettings {
  return {
    id: 'primary',
    planId: 'balanced',
    dailyTotalTarget: 5,
    perPrayerDailyTargets: { fajr: 1, dhuhr: 1, asr: 1, maghrib: 1, isha: 1 },
    useCustomPerPrayerTargets: false,
    targetCompletionDate: null,
    targetYears: null,
    updatedAt: new Date().toISOString(),
  };
}
