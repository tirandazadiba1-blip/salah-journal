import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CalendarClock,
  CheckCircle2,
  Compass,
  Info,
  Sliders,
  Sparkles,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  PRAYER_LABELS,
  PRAYER_TYPES,
  sumPrayerCounts,
  type GoalPlanId,
  type PrayerCounts,
} from '../../domain/types';
import {
  useBalanceSnapshots,
  useJournalOverview,
} from '../../hooks/useJournalData';
import {
  calculatePerPrayerCustomPlan,
  calculateTargetDatePlan,
  calculateTimelineOption,
  formatDurationEstimate,
  generatePresetGoalPlans,
} from '../../services/goalEngine';
import { saveGoalSettings } from '../../services/journalService';
import { useAppStore } from '../../state/useAppStore';
import { THEMES } from '../../themes/themes';
import {
  formatShortDate,
  shiftDateKey,
  shiftDateKeyMonths,
} from '../../utils/dates';

export const GoalPlannerPage: React.FC = () => {
  const {
    profile,
    months,
    summary,
    goalSettings,
    activeGoal,
    transactions,
    todayKey,
  } = useJournalOverview();
  const snapshots = useBalanceSnapshots();
  const { pushToast } = useAppStore();

  const theme = profile?.theme ?? 'matcha';
  const colors = THEMES[theme].chartColors;

  const [customTotal, setCustomTotal] = useState(goalSettings?.dailyTotalTarget ?? 5);
  const [usePerPrayer, setUsePerPrayer] = useState(
    goalSettings?.useCustomPerPrayerTargets ?? false
  );
  const [perPrayerTargets, setPerPrayerTargets] = useState<PrayerCounts>(
    goalSettings?.perPrayerDailyTargets ?? {
      fajr: 1,
      dhuhr: 1,
      asr: 1,
      maghrib: 1,
      isha: 1,
    }
  );
  const [targetDate, setTargetDate] = useState(
    goalSettings?.targetCompletionDate ?? shiftDateKey(todayKey, 730)
  );

  useEffect(() => {
    if (!goalSettings) return;
    setCustomTotal(goalSettings.dailyTotalTarget);
    setUsePerPrayer(goalSettings.useCustomPerPrayerTargets);
    setPerPrayerTargets(goalSettings.perPrayerDailyTargets);
    if (goalSettings.targetCompletionDate) {
      setTargetDate(goalSettings.targetCompletionDate);
    }
  }, [goalSettings]);

  const presetPlans = useMemo(
    () => generatePresetGoalPlans(summary.outstandingByPrayer, todayKey),
    [summary.outstandingByPrayer, todayKey]
  );

  const customPerPrayerPlan = useMemo(
    () =>
      calculatePerPrayerCustomPlan(
        perPrayerTargets,
        summary.outstandingByPrayer,
        todayKey
      ),
    [perPrayerTargets, summary.outstandingByPrayer, todayKey]
  );

  const timelinePresets = useMemo(
    () =>
      [1, 2, 5, 10].map((years) => ({
        years,
        plan: calculateTimelineOption(years, summary.outstandingByPrayer, todayKey),
      })),
    [summary.outstandingByPrayer, todayKey]
  );

  const customTargetDatePlan = useMemo(() => {
    const safeTarget =
      targetDate > todayKey ? targetDate : shiftDateKey(todayKey, 30);
    return calculateTargetDatePlan(
      safeTarget,
      summary.outstandingByPrayer,
      todayKey
    );
  }, [targetDate, summary.outstandingByPrayer, todayKey]);

  const selectPresetPlan = async (planId: GoalPlanId, dailyTarget: number) => {
    await saveGoalSettings({
      planId,
      dailyTotalTarget: dailyTarget,
      useCustomPerPrayerTargets: false,
      targetCompletionDate: null,
      targetYears: null,
    });
    pushToast({
      title: 'Qaza goal updated',
      description: `Switched to ${planId} pace (+${dailyTarget}/day estimate).`,
    });
  };

  const applyCustomPlan = async () => {
    const effectiveDaily = usePerPrayer
      ? Math.max(1, sumPrayerCounts(perPrayerTargets))
      : Math.max(1, customTotal);
    await saveGoalSettings({
      planId: 'custom',
      dailyTotalTarget: effectiveDaily,
      useCustomPerPrayerTargets: usePerPrayer,
      perPrayerDailyTargets: perPrayerTargets,
      targetCompletionDate: null,
      targetYears: null,
    });
    pushToast({
      title: 'Custom Qaza plan saved',
      description: `Your daily estimate is now +${effectiveDaily} Qaza/day.`,
    });
  };

  const applyTargetDatePlan = async (dateKey: string, years: number | null) => {
    const plan = calculateTargetDatePlan(
      dateKey,
      summary.outstandingByPrayer,
      todayKey
    );
    setTargetDate(dateKey);
    await saveGoalSettings({
      planId: 'target-date',
      dailyTotalTarget: Math.max(1, plan.dailyExtraTarget),
      useCustomPerPrayerTargets: false,
      targetCompletionDate: dateKey,
      targetYears: years,
    });
    pushToast({
      title: 'Target completion date saved',
      description: `Estimated pace: ~${plan.exactDailyAverage} Qaza/day to finish by ${formatShortDate(dateKey)}.`,
    });
  };

  // Charts Data
  // 1. Recovery by Prayer Type
  const byPrayerChartData = useMemo(
    () =>
      PRAYER_TYPES.map((p) => ({
        prayer: PRAYER_LABELS[p],
        Recovered: summary.recoveredByPrayer[p],
        Outstanding: summary.outstandingByPrayer[p],
      })),
    [summary]
  );

  // 2. Balance & Recovery Over Time
  const balanceTrendData = useMemo(() => {
    if (snapshots.length >= 2) {
      return snapshots.slice(-30).map((s) => ({
        date: s.dateKey.slice(5),
        Outstanding: s.outstandingTotal,
        Recovered: s.recoveredTotal,
      }));
    }
    const starting = summary.totalOutstanding + summary.totalRecovered;
    return [
      { date: 'Start', Outstanding: starting, Recovered: 0 },
      {
        date: 'Today',
        Outstanding: summary.totalOutstanding,
        Recovered: summary.totalRecovered,
      },
    ];
  }, [snapshots, summary]);

  // 3. Planned vs Actual (last 7 days Qaza logged vs daily goal)
  const plannedVsActualData = useMemo(() => {
    const byDate = new Map<string, number>();
    for (const tx of transactions) {
      if (tx.revertedAt) continue;
      byDate.set(tx.dateKey, (byDate.get(tx.dateKey) ?? 0) + tx.totalCount);
    }
    const rows = [];
    for (let i = 6; i >= 0; i--) {
      const dk = shiftDateKey(todayKey, -i);
      rows.push({
        day: dk.slice(5),
        Planned: activeGoal.dailyExtraTarget,
        Actual: byDate.get(dk) ?? 0,
      });
    }
    return rows;
  }, [transactions, todayKey, activeGoal.dailyExtraTarget]);

  // 4. Projected Completion Timeline (next 6 milestones)
  const projectionCurveData = useMemo(() => {
    const total = summary.totalOutstanding;
    const daily = Math.max(1, activeGoal.dailyExtraTarget);
    if (total === 0) {
      return [{ label: 'Now', ProjectedRemaining: 0 }];
    }
    const totalMonths = Math.max(1, Math.ceil(total / (daily * 30.4375)));
    const steps = Math.min(8, Math.max(4, totalMonths));
    const stepMonths = totalMonths / steps;

    const rows = [];
    for (let i = 0; i <= steps; i++) {
      const monthsAhead = Math.round(i * stepMonths);
      const estDate = shiftDateKeyMonths(todayKey, monthsAhead);
      const remaining = Math.max(
        0,
        Math.round(total - i * stepMonths * 30.4375 * daily)
      );
      rows.push({
        label: i === 0 ? 'Today' : estDate.slice(0, 7),
        ProjectedRemaining: i === steps ? 0 : remaining,
      });
    }
    return rows;
  }, [summary.totalOutstanding, activeGoal.dailyExtraTarget, todayKey]);

  // 5. Monthly Daily Salah Completion (last 6 months with data)
  const monthlyDailyCompletionData = useMemo(() => {
    return months.slice(-6).map((m) => ({
      month: m.monthKey,
      CompletedDaily: sumPrayerCounts(m.dailyDoneCounts),
      RecoveredQaza: sumPrayerCounts(m.recoveredCounts),
    }));
  }, [months]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold leading-tight flex items-center gap-2.5">
            <Compass className="w-7 h-7 text-[var(--accent-primary)] shrink-0" />
            Goal Planner &amp; Analytics
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Transparent, offline Qaza projections that automatically adapt as you log prayers or adjust history.
          </p>
        </div>
      </div>

      {/* Active Plan Banner */}
      <section className="journal-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)]">
              <Sparkles className="w-3.5 h-3.5" /> Active Plan: {activeGoal.title}
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold mt-2">
              {activeGoal.isComplete
                ? 'Your tracked Qaza balance is completely clear!'
                : `+${activeGoal.dailyExtraTarget} extra Qaza per day · Est. ${formatDurationEstimate(activeGoal.estimatedYears, activeGoal.estimatedMonths, activeGoal.estimatedDays)}`}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
              {activeGoal.isComplete
                ? 'Alhamdulillah — continue nurturing your daily obligatory prayers.'
                : `Estimated completion date: ${activeGoal.estimatedCompletionDate ? formatShortDate(activeGoal.estimatedCompletionDate) : '—'} · Weekly target: ${activeGoal.weeklyTarget} · Monthly target: ${activeGoal.monthlyTarget}`}
            </p>
          </div>

          {/* Suggested Per-Prayer Distribution */}
          <div className="journal-card-soft p-3.5 min-w-[260px]">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
              Suggested Daily Distribution (by remaining balance)
            </p>
            <div className="grid grid-cols-5 gap-1.5 text-center">
              {PRAYER_TYPES.map((p) => (
                <div key={p} className="bg-[var(--bg-surface)] rounded-xl py-1.5 px-1">
                  <p className="text-[10px] text-[var(--text-muted)]">
                    {PRAYER_LABELS[p]}
                  </p>
                  <p className="font-rounded font-bold text-base text-[var(--accent-primary)]">
                    {activeGoal.suggestedDistribution[p]}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-start gap-2 text-xs text-[var(--text-muted)] pt-2 border-t border-[var(--border-subtle)]">
          <Info className="w-4 h-4 text-[var(--accent-primary)] shrink-0 mt-0.5" />
          <span>
            All projections are calm <strong>estimates</strong> calculated locally from your actual remaining balance per prayer category. Current obligatory Salah always takes priority.
          </span>
        </div>
      </section>

      {/* Preset Plans */}
      <section className="space-y-3">
        <h2 className="text-2xl font-bold">Recommended Plans</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {presetPlans.map((plan) => {
            const isSelected = goalSettings?.planId === plan.planId;
            return (
              <div
                key={plan.planId}
                className={`journal-card p-5 flex flex-col justify-between border-2 ${
                  isSelected
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]/35'
                    : 'border-[var(--border-subtle)]'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-bold">{plan.title}</h3>
                    {isSelected && (
                      <CheckCircle2 className="w-5 h-5 text-[var(--accent-primary)]" />
                    )}
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {plan.subtitle}
                  </p>

                  <div className="pt-2 space-y-1 text-xs">
                    <p className="font-rounded text-2xl font-bold text-[var(--accent-primary)]">
                      +{plan.dailyExtraTarget} / day
                    </p>
                    <p className="text-[var(--text-secondary)]">
                      Weekly: <strong>{plan.weeklyTarget}</strong> · Monthly:{' '}
                      <strong>{plan.monthlyTarget}</strong>
                    </p>
                    <p className="text-[var(--text-muted)]">
                      Estimate:{' '}
                      <strong>
                        {formatDurationEstimate(
                          plan.estimatedYears,
                          plan.estimatedMonths,
                          plan.estimatedDays
                        )}
                      </strong>
                      {plan.estimatedCompletionDate && !plan.isComplete
                        ? ` (${formatShortDate(plan.estimatedCompletionDate)})`
                        : ''}
                    </p>
                  </div>

                  {/* Mini distribution */}
                  <div className="grid grid-cols-5 gap-1 pt-2 text-center text-[10px]">
                    {PRAYER_TYPES.map((p) => (
                      <div key={p} className="bg-[var(--bg-surface-alt)] rounded-lg py-1">
                        <div className="text-[var(--text-muted)]">
                          {PRAYER_LABELS[p].slice(0, 1)}
                        </div>
                        <div className="font-rounded font-bold">
                          {plan.suggestedDistribution[p]}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => selectPresetPlan(plan.planId, plan.dailyExtraTarget)}
                  className={`${isSelected ? 'btn-secondary' : 'btn-primary'} w-full mt-4`}
                >
                  {isSelected ? 'Active Plan' : `Choose ${plan.title}`}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Custom Daily Target & Target Completion Date */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Custom Target Card */}
        <section className="journal-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-[var(--accent-primary)]" />
            <h2 className="text-2xl font-bold">Custom Daily Target</h2>
          </div>

          <label className="flex items-center gap-2.5 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={usePerPrayer}
              onChange={(e) => setUsePerPrayer(e.target.checked)}
              className="w-4 h-4 accent-[var(--accent-primary)]"
            />
            <span>Set different daily targets for each prayer type</span>
          </label>

          {!usePerPrayer ? (
            <div className="space-y-2">
              <label htmlFor="custom-daily-total" className="block text-xs font-medium text-[var(--text-secondary)]">
                Total extra Qaza prayers per day
              </label>
              <input
                id="custom-daily-total"
                type="number"
                min={1}
                max={60}
                value={customTotal}
                onChange={(e) =>
                  setCustomTotal(Math.max(1, Math.min(60, Number(e.target.value) || 1)))
                }
                className="journal-input max-w-[160px]"
              />
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {PRAYER_TYPES.map((p) => (
                  <label key={p} className="text-xs">
                    <span className="block text-[var(--text-muted)] mb-1">
                      {PRAYER_LABELS[p]}
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={perPrayerTargets[p]}
                      onChange={(e) =>
                        setPerPrayerTargets((prev) => ({
                          ...prev,
                          [p]: Math.max(0, Math.min(20, Number(e.target.value) || 0)),
                        }))
                      }
                      className="journal-input !min-h-[38px] text-center"
                    />
                  </label>
                ))}
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                Combined daily target: <strong>{customPerPrayerPlan.dailyExtraTarget}</strong> ·
                Est. completion:{' '}
                <strong>
                  {customPerPrayerPlan.estimatedCompletionDate
                    ? formatShortDate(customPerPrayerPlan.estimatedCompletionDate)
                    : '—'}
                </strong>
              </p>
              {customPerPrayerPlan.uncoveredPrayers.length > 0 && (
                <p className="text-xs text-[var(--accent-warm)]">
                  Tip: {customPerPrayerPlan.uncoveredPrayers.join(', ')} still have remaining Qaza with a 0 daily target.
                </p>
              )}
            </div>
          )}

          <button type="button" onClick={applyCustomPlan} className="btn-primary">
            Apply Custom Target
          </button>
        </section>

        {/* Target Completion Date & Timeline Presets */}
        <section className="journal-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-5 h-5 text-[var(--accent-primary)]" />
            <h2 className="text-2xl font-bold">Target Completion Timeline</h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {timelinePresets.map(({ years, plan }) => (
              <button
                key={years}
                type="button"
                onClick={() =>
                  plan.estimatedCompletionDate &&
                  applyTargetDatePlan(plan.estimatedCompletionDate, years)
                }
                className={`rounded-2xl p-3 border text-left transition-colors cursor-pointer ${
                  goalSettings?.planId === 'target-date' &&
                  goalSettings?.targetYears === years
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface-alt)]/60 hover:border-[var(--border-strong)]'
                }`}
              >
                <p className="font-semibold text-sm">{years} Year{years > 1 ? 's' : ''}</p>
                <p className="font-rounded font-bold text-base text-[var(--accent-primary)] mt-1">
                  ~{plan.exactDailyAverage}/day
                </p>
              </button>
            ))}
          </div>

          <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
            <label htmlFor="target-completion-date" className="block text-xs font-medium text-[var(--text-secondary)]">
              Or pick a specific target date
            </label>
            <div className="flex flex-wrap items-center gap-2.5">
              <input
                id="target-completion-date"
                type="date"
                min={shiftDateKey(todayKey, 7)}
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="journal-input !w-auto flex-1 min-w-[180px]"
              />
              <button
                type="button"
                onClick={() => applyTargetDatePlan(targetDate, null)}
                className="btn-secondary"
              >
                Set Target Date
              </button>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Requires approx. <strong>{customTargetDatePlan.exactDailyAverage} Qaza/day</strong>{' '}
              ({customTargetDatePlan.weeklyTarget}/week).
              {customTargetDatePlan.isIntense &&
                ' Consider a slightly longer timeline so your daily rhythm stays peaceful and sustainable.'}
            </p>
          </div>
        </section>
      </div>

      {/* Progress & Analytics Charts (Section 12) */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-[var(--accent-primary)]" />
          <h2 className="text-2xl font-bold">Progress &amp; Analytics</h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Chart 1: Recovery by Prayer Type */}
          <div className="journal-card p-5">
            <h3 className="text-xl font-bold">Recovery Progress by Prayer Type</h3>
            <p className="text-xs text-[var(--text-muted)] mb-4">
              Recovered vs. remaining Qaza per prayer category
            </p>
            <div className="h-60 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byPrayerChartData} margin={{ top: 5, right: 10, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} />
                  <XAxis dataKey="prayer" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="Recovered" fill={colors.primary} radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Outstanding" fill={colors.secondary} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: Outstanding & Recovered Over Time */}
          <div className="journal-card p-5">
            <h3 className="text-xl font-bold">Outstanding Balance &amp; Recovery Trend</h3>
            <p className="text-xs text-[var(--text-muted)] mb-4">
              Reflects both recovered Qaza and any newly missed prayers accurately
            </p>
            <div className="h-60 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={balanceTrendData} margin={{ top: 5, right: 10, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Area
                    type="monotone"
                    dataKey="Outstanding"
                    stroke={colors.accent}
                    fill={colors.muted}
                    fillOpacity={0.28}
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="Recovered"
                    stroke={colors.primary}
                    fill={colors.secondary}
                    fillOpacity={0.35}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 3: Planned vs Actual (Last 7 Days) */}
          <div className="journal-card p-5">
            <h3 className="text-xl font-bold">Planned vs. Actual Qaza (7 Days)</h3>
            <p className="text-xs text-[var(--text-muted)] mb-4">
              Daily Qaza logged compared to your active daily goal
            </p>
            <div className="h-60 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={plannedVsActualData} margin={{ top: 5, right: 10, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="Planned" fill={colors.muted} radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Actual" fill={colors.primary} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 4: Projected Completion Timeline */}
          <div className="journal-card p-5">
            <h3 className="text-xl font-bold">Projected Completion Timeline (Estimate)</h3>
            <p className="text-xs text-[var(--text-muted)] mb-4">
              Estimated balance trajectory at +{activeGoal.dailyExtraTarget} Qaza/day
            </p>
            <div className="h-60 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={projectionCurveData} margin={{ top: 5, right: 14, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="ProjectedRemaining"
                    name="Est. Remaining Qaza"
                    stroke={colors.primary}
                    strokeWidth={2.6}
                    dot={{ r: 3.5, fill: colors.primary }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 5: Monthly Completed Overview */}
          <div className="journal-card p-5 lg:col-span-2">
            <h3 className="text-xl font-bold">Monthly Prayer &amp; Qaza Summary</h3>
            <p className="text-xs text-[var(--text-muted)] mb-4">
              Completed daily prayers and recovered Qaza across recent journal months
            </p>
            <div className="h-56 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyDailyCompletionData} margin={{ top: 5, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="CompletedDaily" name="Daily Salah Completed" fill={colors.secondary} radius={[6, 6, 0, 0]} />
                  <Bar dataKey="RecoveredQaza" name="Qaza Recovered" fill={colors.primary} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
