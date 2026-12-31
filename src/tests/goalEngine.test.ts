import { describe, expect, it } from 'vitest';
import {
  calculatePerPrayerCustomPlan,
  calculateTargetDatePlan,
  calculateTimelineOption,
  distributeDailyTargetByPrayer,
  generatePresetGoalPlans,
} from '../services/goalEngine';

describe('Intelligent Offline Qaza Goal Planner', () => {
  it('distributes daily target proportionally to uneven remaining balances', () => {
    const balance = { fajr: 600, dhuhr: 200, asr: 200, maghrib: 0, isha: 0 };
    const dist = distributeDailyTargetByPrayer(5, balance);

    expect(dist.fajr).toBe(3);
    expect(dist.dhuhr).toBe(1);
    expect(dist.asr).toBe(1);
    expect(dist.maghrib).toBe(0);
    expect(dist.isha).toBe(0);
  });

  it('generates gentle, balanced, and accelerated recommendations with valid timelines', () => {
    const balance = { fajr: 100, dhuhr: 100, asr: 100, maghrib: 100, isha: 100 };
    const plans = generatePresetGoalPlans(balance, '2026-01-01');

    expect(plans).toHaveLength(3);
    const [gentle, balanced, accelerated] = plans;
    expect(gentle!.dailyExtraTarget).toBe(2);
    expect(gentle!.estimatedDays).toBe(250);
    expect(balanced!.dailyExtraTarget).toBe(5);
    expect(balanced!.estimatedDays).toBe(100);
    expect(accelerated!.dailyExtraTarget).toBe(10);
    expect(accelerated!.estimatedDays).toBe(50);
  });

  it('handles custom per-prayer daily targets accurately', () => {
    const balance = { fajr: 100, dhuhr: 20, asr: 20, maghrib: 20, isha: 20 };
    const plan = calculatePerPrayerCustomPlan(
      { fajr: 2, dhuhr: 1, asr: 1, maghrib: 1, isha: 1 },
      balance,
      '2026-01-01'
    );

    // Bottleneck is Fajr: 100 / 2 = 50 days
    expect(plan.estimatedDays).toBe(50);
    expect(plan.dailyExtraTarget).toBe(6);
    expect(plan.uncoveredPrayers).toEqual([]);
  });

  it('calculates required daily average for target dates and 1/2/5/10-year timelines', () => {
    const balance = { fajr: 365, dhuhr: 365, asr: 365, maghrib: 365, isha: 365 };
    const oneYear = calculateTimelineOption(1, balance, '2026-01-01');
    const fiveYears = calculateTimelineOption(5, balance, '2026-01-01');

    expect(oneYear.dailyExtraTarget).toBe(5);
    expect(fiveYears.dailyExtraTarget).toBe(1);

    const targetDatePlan = calculateTargetDatePlan('2026-07-01', balance, '2026-01-01');
    expect(targetDatePlan.estimatedDays).toBe(181);
    expect(targetDatePlan.exactDailyAverage).toBeCloseTo(1825 / 181, 0);
  });

  it('recalculates immediately when balance increases from a missed prayer', () => {
    const before = generatePresetGoalPlans(
      { fajr: 10, dhuhr: 10, asr: 10, maghrib: 10, isha: 10 },
      '2026-01-01'
    )[1]!;
    const after = generatePresetGoalPlans(
      { fajr: 15, dhuhr: 10, asr: 10, maghrib: 10, isha: 10 },
      '2026-01-01'
    )[1]!;

    expect(before.estimatedDays).toBe(10);
    expect(after.estimatedDays).toBe(11);
  });
});
