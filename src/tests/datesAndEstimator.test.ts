import { describe, expect, it } from 'vitest';
import {
  addYearsToDateKey,
  calculateAge,
  calculateQazaStartDate,
  daysBetweenInclusive,
  enumerateMonthKeys,
  getDaysInYearMonth,
  isLeapYear,
  parseDateKey,
  shiftDateKey,
} from '../utils/dates';
import { isDateExempt } from '../services/exemptionsEngine';
import {
  buildHistoricalMonths,
  computeStartDateChange,
} from '../services/historicalEstimator';
import { getSlotCode } from '../services/monthSlots';
import type { ExemptionPeriod } from '../domain/types';

describe('Date, Birthday, Leap Year, and Calendar Utilities', () => {
  it('calculates age accurately before and after birthday', () => {
    expect(calculateAge('2000-06-15', '2026-06-14')).toBe(25);
    expect(calculateAge('2000-06-15', '2026-06-15')).toBe(26);
    expect(calculateAge('2000-02-29', '2024-02-29')).toBe(24);
  });

  it('handles leap years and Feb 29 birthdays cleanly', () => {
    expect(isLeapYear(2024)).toBe(true);
    expect(isLeapYear(2023)).toBe(false);
    expect(isLeapYear(2000)).toBe(true);
    expect(isLeapYear(1900)).toBe(false);
    expect(getDaysInYearMonth(2024, 2)).toBe(29);
    expect(getDaysInYearMonth(2025, 2)).toBe(28);

    // Feb 29 + 7 years lands safely on Feb 28 in a non-leap year
    expect(addYearsToDateKey('2004-02-29', 7)).toBe('2011-02-28');
    // Feb 29 + 8 years lands on Feb 29 in a leap year
    expect(addYearsToDateKey('2004-02-29', 8)).toBe('2012-02-29');
  });

  it('calculates 7th birthday, 10th birthday, and custom Qaza start dates', () => {
    expect(calculateQazaStartDate('2005-03-10', 'age7', undefined, '2026-01-01')).toBe('2012-03-10');
    expect(calculateQazaStartDate('2005-03-10', 'age10', undefined, '2026-01-01')).toBe('2015-03-10');
    expect(calculateQazaStartDate('2005-03-10', 'custom', '2018-09-01', '2026-01-01')).toBe('2018-09-01');
    // Clamps future start date to today
    expect(calculateQazaStartDate('2022-01-01', 'age10', undefined, '2026-01-01')).toBe('2026-01-01');
  });

  it('keeps local date parsing immune to timezone off-by-one shifts', () => {
    const parsed = parseDateKey('2024-02-29');
    expect(parsed.getFullYear()).toBe(2024);
    expect(parsed.getMonth()).toBe(1);
    expect(parsed.getDate()).toBe(29);
    expect(shiftDateKey('2024-02-28', 1)).toBe('2024-02-29');
    expect(shiftDateKey('2024-02-29', 1)).toBe('2024-03-01');
    expect(daysBetweenInclusive('2024-02-28', '2024-03-01')).toBe(3);
  });

  it('enumerates months accurately across year boundaries', () => {
    const months = enumerateMonthKeys('2023-11-15', '2024-02-02');
    expect(months.map((m) => m.monthKey)).toEqual([
      '2023-11',
      '2023-12',
      '2024-01',
      '2024-02',
    ]);
  });
});

describe('Exemption Periods Engine', () => {
  it('matches both specific ranges and recurring menstruation cycles', () => {
    const exemptions: ExemptionPeriod[] = [
      {
        id: 'ex1',
        category: 'postpartum',
        mode: 'range',
        label: 'Postpartum',
        startDate: '2024-05-01',
        endDate: '2024-06-09',
        createdAt: '2026-01-01T00:00:00Z',
      },
      {
        id: 'ex2',
        category: 'menstruation',
        mode: 'recurring',
        label: 'Monthly cycle',
        startDate: '2024-01-01',
        daysPerCycle: 6,
        cycleLengthDays: 28,
        createdAt: '2026-01-01T00:00:00Z',
      },
    ];

    expect(isDateExempt('2024-01-01', exemptions)).toBe(true);
    expect(isDateExempt('2024-01-06', exemptions)).toBe(true);
    expect(isDateExempt('2024-01-07', exemptions)).toBe(false);
    // Next cycle starts 28 days after Jan 1 -> Jan 29
    expect(isDateExempt('2024-01-29', exemptions)).toBe(true);
    expect(isDateExempt('2024-05-20', exemptions)).toBe(true);
    expect(isDateExempt('2024-06-10', exemptions)).toBe(false);
  });
});

describe('Historical Estimator & Start Date Changes', () => {
  it('builds historical months without marking today as missed', () => {
    const { months, preview } = buildHistoricalMonths({
      qazaStartDate: '2025-01-01',
      todayDateKey: '2025-01-11',
      baseClassification: 'estimated-missed',
      estimatedAlreadyCompletedPercent: 20,
      knownCompletedRanges: [],
      exemptions: [
        {
          id: 'ex1',
          category: 'menstruation',
          mode: 'range',
          label: 'Cycle',
          startDate: '2025-01-01',
          endDate: '2025-01-02',
          createdAt: '2025-01-11T00:00:00Z',
        },
      ],
    });

    // 10 historical days (Jan 1..10); 2 exempt days (10 slots); 8 remaining days per prayer
    // 20% of 8 = 1.6 -> rounds to 2 completed per prayer (10 total) -> 6 missed per prayer (30 total), evenly balanced!
    expect(preview.totalHistoricalDays).toBe(10);
    expect(preview.exemptDays).toBe(2);
    expect(preview.completedSlots).toBe(10);
    expect(preview.estimatedMissedSlots).toBe(30);
    expect(preview.estimatedMissedByPrayer).toEqual({
      fajr: 6,
      dhuhr: 6,
      asr: 6,
      maghrib: 6,
      isha: 6,
    });

    // Today (Jan 11) must be pending 'p', never missed 'm'
    const jan = months[0]!;
    expect(getSlotCode(jan, 11, 'fajr')).toBe('p');
    expect(getSlotCode(jan, 11, 'isha')).toBe('p');
  });

  it('supports unclassified mode (0 initial missed) when user opts out of estimating', () => {
    const { preview } = buildHistoricalMonths({
      qazaStartDate: '2025-01-01',
      todayDateKey: '2025-01-11',
      baseClassification: 'unclassified',
      estimatedAlreadyCompletedPercent: 0,
      knownCompletedRanges: [],
      exemptions: [],
    });

    expect(preview.estimatedMissedSlots).toBe(0);
    expect(preview.unclassifiedSlots).toBe(50);
  });

  it('preserves completed records when shifting Qaza start date', () => {
    const { months } = buildHistoricalMonths({
      qazaStartDate: '2025-02-01',
      todayDateKey: '2025-02-10',
      baseClassification: 'estimated-missed',
      estimatedAlreadyCompletedPercent: 50,
      knownCompletedRanges: [],
      exemptions: [],
    });

    const earlierPreview = computeStartDateChange(
      months,
      '2025-02-01',
      '2025-01-25',
      '2025-02-10',
      [],
      'm'
    );

    // 7 newly added days (Jan 25..31) * 5 = +35 missed; existing completed preserved!
    expect(earlierPreview.deltaOutstanding).toBe(35);
    expect(earlierPreview.preservedCompletedCount).toBeGreaterThan(0);
  });
});
