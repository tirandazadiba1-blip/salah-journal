import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../db/database';
import type { ExemptionPeriod } from '../domain/types';
import {
  classifyDateExemption,
  countCombinedExemptionBreakdown,
  isDateExempt,
  resolveFirstPeriodStartDate,
} from '../services/exemptionsEngine';
import { buildHistoricalMonths } from '../services/historicalEstimator';
import { createDefaultGoalSettings } from '../services/goalEngine';
import {
  addExemptionPeriod,
  completeOnboarding,
  logQuickQaza,
  resetAllApplicationData,
  setDailyPrayerStatus,
  syncDailyTrackingAndReview,
  updateExemptionPeriod,
} from '../services/journalService';
import { computeQazaSummary, getSlotCode } from '../services/monthSlots';

describe('Redesigned Historical Prayer Exemptions (Menstruation Estimate & Postpartum Nifas)', () => {
  const TODAY = '2026-06-15';
  const YESTERDAY = '2026-06-14';

  beforeEach(async () => {
    await resetAllApplicationData();
  });

  it('resolves first menstrual period from exact date, approximate month/year, or approximate age birthday with clear disclosure', () => {
    const exact = resolveFirstPeriodStartDate({
      precision: 'exact',
      exactDate: '2010-03-15',
      maxDateKey: YESTERDAY,
    });
    expect(exact.startDate).toBe('2010-03-15');
    expect(exact.disclosure).toContain('15 March 2010');

    const monthYear = resolveFirstPeriodStartDate({
      precision: 'month-year',
      approxMonth: 3,
      approxYear: 2010,
      maxDateKey: YESTERDAY,
    });
    expect(monthYear.startDate).toBe('2010-03-01');
    expect(monthYear.disclosure).toContain('1 March 2010');

    const byAge = resolveFirstPeriodStartDate({
      precision: 'age',
      approxAge: 12,
      dateOfBirth: '1997-07-31',
      maxDateKey: YESTERDAY,
    });
    expect(byAge.startDate).toBe('2009-07-31');
    expect(byAge.disclosure).toContain('age-12 birthday');
    expect(byAge.disclosure).toContain('31 July 2009');
  });

  it('combines Menstruation + Postpartum (Nifas) without double-counting overlapping dates and distinguishes estimated vs confirmed', () => {
    const exemptions: ExemptionPeriod[] = [
      {
        id: 'est_m',
        category: 'menstruation',
        mode: 'recurring',
        isEstimated: true,
        label: 'Estimated menstruation (6d every 28d)',
        startDate: '2026-05-01', // May 1..6 (6 days) and May 29..Jun 3 (6 days)
        endDate: YESTERDAY,
        daysPerCycle: 6,
        cycleLengthDays: 28,
        createdAt: '2026-06-15T00:00:00Z',
      },
      {
        id: 'nifas_1',
        category: 'postpartum',
        mode: 'range',
        isEstimated: false,
        label: 'Postpartum bleeding (Nifas)',
        startDate: '2026-05-04', // Overlaps May 4, 5, 6 (3 days) + May 7..13 (7 non-overlapping days) = 10 days total
        endDate: '2026-05-13',
        createdAt: '2026-06-15T00:00:00Z',
      },
    ];

    // Window May 1 .. May 20 (20 days total):
    // Menstrual: May 1..6 (6 days)
    // Postpartum: May 4..13 (10 days)
    // Overlap: May 4, 5, 6 (3 days) -> Unique combined exempt days MUST be 6 + 10 - 3 = 13 (NOT 16!)
    const breakdown = countCombinedExemptionBreakdown(
      '2026-05-01',
      '2026-05-20',
      exemptions,
      TODAY
    );
    expect(breakdown.menstrualDays).toBe(6);
    expect(breakdown.postpartumDays).toBe(10);
    expect(breakdown.overlapDays).toBe(3);
    expect(breakdown.totalUniqueExemptDays).toBe(13);

    // Classification distinction: May 2 is estimated, May 5 (overlap) & May 10 are confirmed!
    expect(classifyDateExemption('2026-05-02', exemptions, TODAY)).toBe('estimated');
    expect(classifyDateExemption('2026-05-05', exemptions, TODAY)).toBe('confirmed');
    expect(classifyDateExemption('2026-05-10', exemptions, TODAY)).toBe('confirmed');
    expect(classifyDateExemption('2026-05-15', exemptions, TODAY)).toBeNull();
  });

  it('never allows historical estimated menstrual cycles to auto-create today or future exemptions', async () => {
    const estMenstruation: ExemptionPeriod = {
      id: 'est_future_guard',
      category: 'menstruation',
      mode: 'recurring',
      isEstimated: true,
      label: 'Estimated menstruation',
      // Starts exactly 28 days before TODAY so TODAY would land on day 0 of a new cycle if uncapped!
      startDate: '2026-05-18',
      daysPerCycle: 6,
      cycleLengthDays: 28,
      createdAt: '2026-06-15T00:00:00Z',
    };

    expect(isDateExempt(TODAY, [estMenstruation], TODAY)).toBe(false);
    expect(isDateExempt('2026-06-16', [estMenstruation], TODAY)).toBe(false);
    expect(isDateExempt('2026-05-18', [estMenstruation], TODAY)).toBe(true);

    const { months } = buildHistoricalMonths({
      qazaStartDate: '2026-05-18',
      todayDateKey: TODAY,
      baseClassification: 'estimated-missed',
      estimatedAlreadyCompletedPercent: 0,
      knownCompletedRanges: [],
      exemptions: [estMenstruation],
    });
    const june = months.find((m) => m.monthKey === '2026-06')!;
    // TODAY (June 15) MUST remain pending ('p'), NOT exempt ('x')!
    expect(getSlotCode(june, 15, 'fajr')).toBe('p');
  });

  it('excludes exempt days from Main Qaza Countdown, preserves completed prayers, awards 0 XP for exemptions, and supports editing postpartum periods', async () => {
    // 10 historical days: June 5..14 (50 individual prayers, 10 full prayer days)
    await completeOnboarding({
      name: 'Mariam',
      dateOfBirth: '1997-07-31',
      theme: 'matcha',
      qazaStartOption: 'custom',
      qazaStartDate: '2026-06-05',
      todayDateKey: TODAY,
      estimation: {
        qazaStartDate: '2026-06-05',
        todayDateKey: TODAY,
        baseClassification: 'estimated-missed',
        estimatedAlreadyCompletedPercent: 0,
        knownCompletedRanges: [],
        exemptions: [],
      },
      goalSettings: createDefaultGoalSettings(),
    });

    // Recover 1 Fajr Qaza on June 5 (oldest) and complete today's Fajr
    await logQuickQaza({ fajr: 1, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 }, { todayKey: TODAY });
    await setDailyPrayerStatus(TODAY, 'fajr', 'completed', TODAY);
    const xpBeforeExemption = (await db.xpTransactions.toArray()).reduce((a, b) => a + b.amount, 0);

    // Add a 4-day confirmed Postpartum period covering June 5..8
    const { exemption } = await addExemptionPeriod(
      {
        category: 'postpartum',
        mode: 'range',
        isEstimated: false,
        label: 'Postpartum bleeding (Nifas)',
        startDate: '2026-06-05',
        endDate: '2026-06-08',
      },
      TODAY
    );

    const june = (await db.prayerMonths.get('2026-06'))!;
    // June 5 Fajr was already recovered ('q') -> MUST be preserved!
    expect(getSlotCode(june, 5, 'fajr')).toBe('q');
    // June 5 Dhuhr..Isha and June 6..8 all become 'x'
    expect(getSlotCode(june, 5, 'dhuhr')).toBe('x');
    expect(getSlotCode(june, 6, 'fajr')).toBe('x');

    // Main Qaza Countdown drops from 10 to 6 remaining prayer days (June 9..14)!
    let summary = computeQazaSummary(await db.prayerMonths.toArray());
    expect(summary.remainingFullDays).toBe(6);
    expect(summary.totalOutstanding).toBe(30);

    // ZERO historical completion XP awarded for adding exempt prayers!
    const xpAfterExemption = (await db.xpTransactions.toArray()).reduce((a, b) => a + b.amount, 0);
    expect(xpAfterExemption).toBe(xpBeforeExemption);

    // Edit Postpartum period to shrink to June 5..6 (June 7 & 8 restored cleanly to 'm')
    await updateExemptionPeriod(exemption.id, { startDate: '2026-06-05', endDate: '2026-06-06' }, TODAY);
    summary = computeQazaSummary(await db.prayerMonths.toArray());
    expect(summary.remainingFullDays).toBe(8);
    expect(summary.totalOutstanding).toBe(40);

    // Running daily sync never creates future exemptions from historical periods
    await syncDailyTrackingAndReview(TODAY);
    const juneAfterSync = (await db.prayerMonths.get('2026-06'))!;
    expect(getSlotCode(juneAfterSync, 15, 'fajr')).toBe('d');
    expect(getSlotCode(juneAfterSync, 15, 'dhuhr')).toBe('p');
  });
});
