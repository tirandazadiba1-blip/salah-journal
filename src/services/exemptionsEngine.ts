import { differenceInCalendarDays } from 'date-fns';
import type { ExemptionPeriod } from '../domain/types';
import { getDayOfDateKey, parseDateKey } from '../utils/dates';

/**
 * Checks whether a single local calendar date (YYYY-MM-DD) falls within a single ExemptionPeriod.
 * Supports both explicit date ranges (e.g. postpartum or single cycle) and recurring cycles
 * (e.g. recurring menstruation periods of N days every C days or anchored to a day of the month).
 */
export function isDateInExemption(dateKey: string, exemption: ExemptionPeriod): boolean {
  if (dateKey < exemption.startDate) return false;
  if (exemption.endDate && dateKey > exemption.endDate) return false;

  if (exemption.mode === 'range') {
    if (!exemption.endDate) {
      return dateKey === exemption.startDate;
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
 * Checks whether a date falls within ANY of the user's exemption periods.
 */
export function isDateExempt(dateKey: string, exemptions: ExemptionPeriod[]): boolean {
  for (const ex of exemptions) {
    if (isDateInExemption(dateKey, ex)) return true;
  }
  return false;
}
