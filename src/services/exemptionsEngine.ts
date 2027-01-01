import { differenceInCalendarDays } from 'date-fns';
import type { ExemptionPeriod, ExemptionStartPrecision } from '../domain/types';
import {
  addYearsToDateKey,
  formatDayMonthYear,
  getDayOfDateKey,
  isValidDateKey,
  parseDateKey,
  shiftDateKey,
} from '../utils/dates';

/**
 * Checks whether a single local calendar date (YYYY-MM-DD) falls within a single ExemptionPeriod.
 * - Historical estimated exemptions (`isEstimated: true`) NEVER apply to `referenceTodayKey` or future dates,
 *   ensuring historical estimates never automatically create future exemptions.
 * - Supports both explicit confirmed date ranges (e.g. postpartum Nifas or active daily menstruation)
 *   and recurring historical menstrual cycle estimates.
 */
export function isDateInExemption(
  dateKey: string,
  exemption: ExemptionPeriod,
  referenceTodayKey?: string
): boolean {
  if (!exemption.startDate || dateKey < exemption.startDate) return false;
  if (exemption.isEstimated && referenceTodayKey && dateKey >= referenceTodayKey) {
    return false;
  }
  if (exemption.endDate && dateKey > exemption.endDate) return false;

  if (exemption.mode === 'range') {
    if (!exemption.endDate) {
      return exemption.isActive ? dateKey >= exemption.startDate : dateKey === exemption.startDate;
    }
    return dateKey >= exemption.startDate && dateKey <= exemption.endDate;
  }

  // Recurring mode
  const duration = Math.max(1, Math.min(28, exemption.daysPerCycle ?? 6));

  if (typeof exemption.anchorDayOfMonth === 'number' && exemption.anchorDayOfMonth >= 1) {
    const dom = getDayOfDateKey(dateKey);
    const startDom = exemption.anchorDayOfMonth;
    const endDom = startDom + duration - 1;
    return dom >= startDom && dom <= endDom;
  }

  const cycleLen = Math.max(duration, exemption.cycleLengthDays ?? 28);
  const diffDays = differenceInCalendarDays(
    parseDateKey(dateKey),
    parseDateKey(exemption.startDate)
  );
  if (diffDays < 0) return false;
  const posInCycle = diffDays % cycleLen;
  return posInCycle < duration;
}

/**
 * Checks whether a date falls within ANY of the user's exemption periods (union — no double counting).
 */
export function isDateExempt(
  dateKey: string,
  exemptions: ExemptionPeriod[],
  referenceTodayKey?: string
): boolean {
  for (const ex of exemptions) {
    if (isDateInExemption(dateKey, ex, referenceTodayKey)) return true;
  }
  return false;
}

/**
 * Distinguishes confirmed user-entered exempt dates (e.g. postpartum Nifas, manual dates,
 * daily menstruation toggle) from estimated historical menstrual dates.
 * When both cover the same date, 'confirmed' takes precedence.
 */
export function classifyDateExemption(
  dateKey: string,
  exemptions: ExemptionPeriod[],
  referenceTodayKey?: string
): 'confirmed' | 'estimated' | null {
  let hasEstimated = false;
  for (const ex of exemptions) {
    if (!isDateInExemption(dateKey, ex, referenceTodayKey)) continue;
    if (!ex.isEstimated) return 'confirmed';
    hasEstimated = true;
  }
  return hasEstimated ? 'estimated' : null;
}

export interface FirstPeriodInput {
  precision: ExemptionStartPrecision;
  exactDate?: string;
  approxMonth?: number; // 1..12
  approxYear?: number;
  approxAge?: number;
  dateOfBirth?: string; // YYYY-MM-DD
  maxDateKey: string; // Typically yesterday (never today/future for historical estimate)
}

/**
 * Resolves the starting YYYY-MM-DD for a historical menstrual exemption estimate from
 * an exact date, approximate month & year, or approximate age (mapped to corresponding birthday).
 */
export function resolveFirstPeriodStartDate(input: FirstPeriodInput): {
  startDate: string | null;
  disclosure: string | null;
} {
  if (input.precision === 'exact') {
    if (!input.exactDate || !isValidDateKey(input.exactDate)) {
      return { startDate: null, disclosure: null };
    }
    const clamped =
      input.exactDate > input.maxDateKey ? input.maxDateKey : input.exactDate;
    return {
      startDate: clamped,
      disclosure: `Estimated menstrual cycles starting from ${formatDayMonthYear(clamped)} through yesterday.`,
    };
  }

  if (input.precision === 'month-year') {
    const y = Number(input.approxYear);
    const m = Number(input.approxMonth);
    if (!Number.isInteger(y) || y < 1920 || !Number.isInteger(m) || m < 1 || m > 12) {
      return { startDate: null, disclosure: null };
    }
    const candidate = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-01`;
    if (!isValidDateKey(candidate)) return { startDate: null, disclosure: null };
    const clamped = candidate > input.maxDateKey ? input.maxDateKey : candidate;
    return {
      startDate: clamped,
      disclosure: `Using ${formatDayMonthYear(clamped)} (1st of your chosen month) as the estimated starting date through yesterday.`,
    };
  }

  // Approximate age -> corresponding birthday
  const age = Math.floor(Number(input.approxAge));
  if (
    !input.dateOfBirth ||
    !isValidDateKey(input.dateOfBirth) ||
    !Number.isFinite(age) ||
    age < 7 ||
    age > 60
  ) {
    return { startDate: null, disclosure: null };
  }
  const birthdayKey = addYearsToDateKey(input.dateOfBirth, age);
  const clamped = birthdayKey > input.maxDateKey ? input.maxDateKey : birthdayKey;
  return {
    startDate: clamped,
    disclosure: `Using your age-${age} birthday (${formatDayMonthYear(clamped)}) as the estimated starting date. This is an estimate only and can be adjusted anytime.`,
  };
}

export interface ExemptionBreakdownSummary {
  totalUniqueExemptDays: number;
  menstrualDays: number;
  postpartumDays: number;
  otherDays: number;
  overlapDays: number;
}

/**
 * Counts unique historical exempt days across Menstruation, Postpartum (Nifas), and Other
 * between startDate..endDate inclusive without double-counting overlapping dates.
 */
export function countCombinedExemptionBreakdown(
  startDate: string,
  endDate: string,
  exemptions: ExemptionPeriod[],
  referenceTodayKey?: string
): ExemptionBreakdownSummary {
  if (!startDate || !endDate || endDate < startDate || exemptions.length === 0) {
    return {
      totalUniqueExemptDays: 0,
      menstrualDays: 0,
      postpartumDays: 0,
      otherDays: 0,
      overlapDays: 0,
    };
  }

  const menstrualEx = exemptions.filter((e) => e.category === 'menstruation');
  const postpartumEx = exemptions.filter((e) => e.category === 'postpartum');
  const otherEx = exemptions.filter((e) => e.category === 'other');

  let totalUniqueExemptDays = 0;
  let menstrualDays = 0;
  let postpartumDays = 0;
  let otherDays = 0;
  let overlapDays = 0;

  let cursor = startDate;
  let guard = 0;
  while (cursor <= endDate && guard < 40000) {
    guard += 1;
    const isMens = isDateExempt(cursor, menstrualEx, referenceTodayKey);
    const isPost = isDateExempt(cursor, postpartumEx, referenceTodayKey);
    const isOther = isDateExempt(cursor, otherEx, referenceTodayKey);

    const matchedCategories = (isMens ? 1 : 0) + (isPost ? 1 : 0) + (isOther ? 1 : 0);
    if (matchedCategories > 0) {
      totalUniqueExemptDays += 1;
      if (isMens) menstrualDays += 1;
      if (isPost) postpartumDays += 1;
      if (isOther) otherDays += 1;
      if (matchedCategories > 1) overlapDays += 1;
    }

    cursor = shiftDateKey(cursor, 1);
  }

  return {
    totalUniqueExemptDays,
    menstrualDays,
    postpartumDays,
    otherDays,
    overlapDays,
  };
}
