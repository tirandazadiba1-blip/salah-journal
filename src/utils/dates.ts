import {
  addDays,
  addMonths,
  addYears,
  differenceInCalendarDays,
  differenceInYears,
  format,
  getDaysInMonth,
  isValid,
} from 'date-fns';

/**
 * All calendar dates in Salah Journal use local YYYY-MM-DD strings
 * to guarantee timezone-safe day boundaries and avoid UTC midnight shifts.
 */

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayDateKey(now: Date = new Date()): string {
  return formatDateKey(now);
}

export function parseDateKey(dateKey: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) {
    throw new Error(`Invalid date key: "${dateKey}". Expected YYYY-MM-DD.`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day, 12, 0, 0, 0);
  if (
    !isValid(date) ||
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    throw new Error(`Calendar date does not exist: "${dateKey}".`);
  }
  return date;
}

export function isValidDateKey(dateKey: string): boolean {
  try {
    parseDateKey(dateKey);
    return true;
  } catch {
    return false;
  }
}

export function getMonthKeyFromDateKey(dateKey: string): string {
  return dateKey.slice(0, 7);
}

export function formatMonthKey(year: number, month: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`;
}

export function parseMonthKey(monthKey: string): { year: number; month: number } {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
  if (!match) {
    throw new Error(`Invalid month key: "${monthKey}".`);
  }
  return { year: Number(match[1]), month: Number(match[2]) };
}

export function getDaysInYearMonth(year: number, month: number): number {
  return getDaysInMonth(new Date(year, month - 1, 1, 12, 0, 0, 0));
}

export function getDayOfDateKey(dateKey: string): number {
  return Number(dateKey.slice(8, 10));
}

export function getYearOfDateKey(dateKey: string): number {
  return Number(dateKey.slice(0, 4));
}

export function getMonthOfDateKey(dateKey: string): number {
  return Number(dateKey.slice(5, 7));
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  return formatDateKey(addDays(parseDateKey(dateKey), deltaDays));
}

export function shiftDateKeyMonths(dateKey: string, deltaMonths: number): string {
  return formatDateKey(addMonths(parseDateKey(dateKey), deltaMonths));
}

/**
 * Adds exact calendar years to a DOB (handling Feb 29 leap-day birthdays safely:
 * Feb 29 + N non-leap years maps to Feb 28 per date-fns addYears standard).
 */
export function addYearsToDateKey(dateKey: string, years: number): string {
  const d = parseDateKey(dateKey);
  return formatDateKey(addYears(d, years));
}

export function calculateAge(dateOfBirthKey: string, referenceDateKey: string = getTodayDateKey()): number {
  if (!isValidDateKey(dateOfBirthKey) || !isValidDateKey(referenceDateKey)) return 0;
  const dob = parseDateKey(dateOfBirthKey);
  const ref = parseDateKey(referenceDateKey);
  const age = differenceInYears(ref, dob);
  return Math.max(0, age);
}

export function calculateQazaStartDate(
  dateOfBirthKey: string,
  option: 'age7' | 'age10' | 'custom',
  customDateKey?: string,
  referenceTodayKey: string = getTodayDateKey()
): string {
  if (option === 'custom' && customDateKey && isValidDateKey(customDateKey)) {
    return customDateKey > referenceTodayKey ? referenceTodayKey : customDateKey;
  }
  const offsetYears = option === 'age7' ? 7 : 10;
  const target = addYearsToDateKey(dateOfBirthKey, offsetYears);
  return target > referenceTodayKey ? referenceTodayKey : target;
}

export function daysBetweenInclusive(startKey: string, endKey: string): number {
  if (endKey < startKey) return 0;
  return differenceInCalendarDays(parseDateKey(endKey), parseDateKey(startKey)) + 1;
}

export function enumerateMonthKeys(startKey: string, endKey: string): Array<{ monthKey: string; year: number; month: number }> {
  if (endKey < startKey) return [];
  const startYear = getYearOfDateKey(startKey);
  const startMonth = getMonthOfDateKey(startKey);
  const endYear = getYearOfDateKey(endKey);
  const endMonth = getMonthOfDateKey(endKey);

  const result: Array<{ monthKey: string; year: number; month: number }> = [];
  let y = startYear;
  let m = startMonth;
  while (y < endYear || (y === endYear && m <= endMonth)) {
    result.push({ monthKey: formatMonthKey(y, m), year: y, month: m });
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return result;
}

export function formatReadableDate(dateKey: string): string {
  return format(parseDateKey(dateKey), 'EEEE, MMMM d, yyyy');
}

export function formatShortDate(dateKey: string): string {
  return format(parseDateKey(dateKey), 'MMM d, yyyy');
}

export function formatMonthTitle(year: number, month: number): string {
  return format(new Date(year, month - 1, 1, 12, 0, 0, 0), 'MMMM yyyy');
}

export function formatMonthShortName(month: number): string {
  return format(new Date(2024, month - 1, 1, 12, 0, 0, 0), 'MMM');
}

/** Returns 0 (Sun) .. 6 (Sat) for the first day of the given month */
export function getFirstWeekdayOfMonth(year: number, month: number): number {
  return new Date(year, month - 1, 1, 12, 0, 0, 0).getDay();
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}
