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
  buildPlanRecommendation,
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
import { DatePickerInput } from '../../components/ui/DatePickerInput';

export const GoalPlannerPage: React.FC<{ embedded?: boolean }> = ({
  embedded = false,
}) => {
  const {
    profile,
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

  const customTotalPreview = useMemo(
    () =>
      buildPlanRecommendation(
        'custom',
        'Custom Daily Target',
        'Your chosen extra Qaza prayers daily.',
        Math.max(1, customTotal),
        summary.outstandingByPrayer,
        todayKey
      ),
    [customTotal, summary.outstandingByPrayer, todayKey]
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
      title: 'Qaza pace updated',
      description: `Saved automatically (+${dailyTarget} extra prayers daily).`,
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
      description: `Daily target set to +${effectiveDaily} Qaza/day.`,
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

  // Real-Data Charts (Zero fabricated placeholder data!)
  const byPrayerChartData = useMemo(
    () =>
      PRAYER_TYPES.map((p) => ({
        prayer: PRAYER_LABELS[p],
        Recovered: summary.recoveredByPrayer[p],
        Remaining: summary.outstandingByPrayer[p],
      })),
    [summary]
  );

  const balanceTrendData = useMemo(() => {
    return snapshots.slice(-30).map((s) => ({
      date: s.dateKey.slice(5),
      RemainingPrayers: s.outstandingTotal,
      RecoveredPrayers: s.recoveredTotal,
      RemainingDays: s.remainingFullDays,
      CompletedDays: s.completedFullDays,
    }));
  }, [snapshots]);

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
        Goal: activeGoal.dailyExtraTarget,
        Actual: byDate.get(dk) ?? 0,
      });
    }
    return rows;
  }, [transactions, todayKey, activeGoal.dailyExtraTarget]);

  const projectionCurveData = useMemo(() => {
    const total = summary.totalOutstanding;
    const daily = Math.max(1, activeGoal.dailyExtraTarget);
    if (total === 0) return [];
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

  const activeCustomPreview = usePerPrayer ? customPerPrayerPlan : customTotalPreview;

  return (
    <div className="space-y-6">
      {!embedded && (
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold leading-tight flex items-center gap-2.5">
            <Compass className="w-7 h-7 text-[var(--accent-primary)] shrink-0" />
            Goal Planner &amp; Analytics
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Transparent, offline Qaza projections that automatically update with every logged or missed prayer.
          </p>
        </div>
      )}

      {/* Active Plan Banner (Shows Y / M / D + Completion Date + Per-Prayer Distribution!) */}
      <section className="journal-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)]">
              <Sparkles className="w-3.5 h-3.5" /> Active Plan: {activeGoal.title}
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold mt-2">
              {activeGoal.isComplete
                ? 'Your tracked Qaza balance is completely clear!'
                : `${activeGoal.dailyExtraTarget} extra prayers daily`}
            </h2>
            {!activeGoal.isComplete && (
              <p className="text-sm text-[var(--text-secondary)] mt-1">
                Estimated completion:{' '}
                <strong>
                  {formatDurationEstimate(
                    activeGoal.estimatedYears,
                    activeGoal.estimatedMonths,
                    activeGoal.estimatedDays,
                    activeGoal.estimatedRemainingDays
                  )}
                </strong>{' '}
                (est.{' '}
                <strong>
                  {activeGoal.estimatedCompletionDate
                    ? formatShortDate(activeGoal.estimatedCompletionDate)
                    : '—'}
                </strong>
                ) · Weekly: {activeGoal.weeklyTarget} · Monthly: {activeGoal.monthlyTarget}
              </p>
            )}
          </div>

          <div className="journal-card-soft p-3.5 min-w-[260px]">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
              Recommended Daily Prayers by Type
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
            All projections are dynamic <strong>estimates</strong> calculated locally from your real remaining balance ({summary.remainingFullDays.toLocaleString()} full days / {summary.totalOutstanding.toLocaleString()} individual prayers).
          </span>
        </div>
      </section>

      {/* Preset Pace Plans */}
      <section className="space-y-3">
        <h2 className="text-2xl font-bold">Select Qaza Pace</h2>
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
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xl font-bold leading-snug">{plan.title}</h3>
                    {isSelected && (
                      <CheckCircle2 className="w-5 h-5 text-[var(--accent-primary)] shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">{plan.subtitle}</p>

                  <div className="pt-2 space-y-1 text-xs">
                    <p className="font-rounded text-2xl font-bold text-[var(--accent-primary)]">
                      {plan.dailyExtraTarget} extra prayers daily
                    </p>
                    <p className="text-[var(--text-primary)] font-medium">
                      Estimated completion:{' '}
                      {formatDurationEstimate(
                        plan.estimatedYears,
                        plan.estimatedMonths,
                        plan.estimatedDays,
                        plan.estimatedRemainingDays
                      )}
                    </p>
                    {plan.estimatedCompletionDate && !plan.isComplete && (
                      <p className="text-[var(--text-muted)]">
                        Est. date: {formatShortDate(plan.estimatedCompletionDate)} · {plan.weeklyTarget}/wk
                      </p>
                    )}
                  </div>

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

      {/* Custom Target & Target Completion Date (Live Immediate Calculation + Fixed DatePicker!) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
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
                Extra Qaza prayers per day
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
                    className="journal-input !min-h-[40px] text-center"
                  />
                </label>
              ))}
            </div>
          )}

          {/* Immediate live projection preview */}
          <div className="journal-card-soft p-3.5 text-xs space-y-1">
            <p className="font-semibold text-sm">
              {activeCustomPreview.dailyExtraTarget} extra prayers daily
            </p>
            <p className="text-[var(--text-secondary)]">
              Estimated completion:{' '}
              <strong>
                {formatDurationEstimate(
                  activeCustomPreview.estimatedYears,
                  activeCustomPreview.estimatedMonths,
                  activeCustomPreview.estimatedDays,
                  activeCustomPreview.estimatedRemainingDays
                )}
              </strong>{' '}
              {activeCustomPreview.estimatedCompletionDate && !activeCustomPreview.isComplete
                ? `(${formatShortDate(activeCustomPreview.estimatedCompletionDate)})`
                : ''}
            </p>
            <p className="text-[var(--text-muted)]">
              Distribution:{' '}
              {PRAYER_TYPES.map(
                (p) => `${PRAYER_LABELS[p]} ${activeCustomPreview.suggestedDistribution[p]}`
              ).join(' · ')}
            </p>
          </div>

          <button type="button" onClick={applyCustomPlan} className="btn-primary">
            Apply Custom Target
          </button>
        </section>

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

          <div className="pt-2 border-t border-[var(--border-subtle)] space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <DatePickerInput
                id="target-completion-date"
                label="Or choose a target completion date"
                min={shiftDateKey(todayKey, 7)}
                value={targetDate}
                onChange={setTargetDate}
              />
              <button
                type="button"
                onClick={() => applyTargetDatePlan(targetDate, null)}
                className="btn-secondary w-full"
              >
                Set Target Date
              </button>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Requires approx. <strong>{customTargetDatePlan.exactDailyAverage} Qaza/day</strong> (
              {formatDurationEstimate(
                customTargetDatePlan.estimatedYears,
                customTargetDatePlan.estimatedMonths,
                customTargetDatePlan.estimatedDays,
                customTargetDatePlan.estimatedRemainingDays
              )}
              ).
              {customTargetDatePlan.isIntense &&
                ' Consider a slightly longer timeline so your daily rhythm stays sustainable.'}
            </p>
          </div>
        </section>
      </div>

      {/* Real-Data Progress Graphs (Section 10) */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-[var(--accent-primary)]" />
          <h2 className="text-2xl font-bold">Real Progress Graphs</h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Graph 1: Remaining Full Prayer Days Over Time */}
          <div className="journal-card p-5">
            <h3 className="text-xl font-bold">Remaining Prayer Days Over Time</h3>
            <p className="text-xs text-[var(--text-muted)] mb-4">
              Decreases as full days are cleared and increases when current prayers are missed
            </p>
            {balanceTrendData.length === 0 ? (
              <div className="h-56 rounded-2xl bg-[var(--bg-surface-alt)]/60 flex items-center justify-center text-xs text-[var(--text-muted)] p-4 text-center">
                No historical snapshots recorded yet.
              </div>
            ) : (
              <div className="h-56 w-full min-w-0">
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
                      dataKey="RemainingDays"
                      name="Remaining Full Days"
                      stroke={colors.accent}
                      fill={colors.muted}
                      fillOpacity={0.3}
                      strokeWidth={2.2}
                    />
                    <Area
                      type="monotone"
                      dataKey="CompletedDays"
                      name="Completed Full Days"
                      stroke={colors.primary}
                      fill={colors.secondary}
                      fillOpacity={0.35}
                      strokeWidth={2.2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Graph 2: Remaining & Recovered Individual Prayers Over Time */}
          <div className="journal-card p-5">
            <h3 className="text-xl font-bold">Total Remaining &amp; Recovered Qaza</h3>
            <p className="text-xs text-[var(--text-muted)] mb-4">
              Actual stored balance snapshots over time
            </p>
            {balanceTrendData.length === 0 ? (
              <div className="h-56 rounded-2xl bg-[var(--bg-surface-alt)]/60 flex items-center justify-center text-xs text-[var(--text-muted)] p-4 text-center">
                Snapshots appear automatically as you record prayers.
              </div>
            ) : (
              <div className="h-56 w-full min-w-0">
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
                      dataKey="RemainingPrayers"
                      name="Remaining Prayers"
                      stroke={colors.accent}
                      fill={colors.muted}
                      fillOpacity={0.25}
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="RecoveredPrayers"
                      name="Recovered Prayers"
                      stroke={colors.primary}
                      fill={colors.secondary}
                      fillOpacity={0.35}
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Graph 3: Remaining Balance by Prayer Type */}
          <div className="journal-card p-5">
            <h3 className="text-xl font-bold">Balance by Prayer Type</h3>
            <p className="text-xs text-[var(--text-muted)] mb-4">
              Recovered vs. remaining individual prayers for each Salah
            </p>
            <div className="h-56 w-full min-w-0">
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
                  <Bar dataKey="Remaining" fill={colors.secondary} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Graph 4: Actual Progress vs Selected Goal (Last 7 Days) */}
          <div className="journal-card p-5">
            <h3 className="text-xl font-bold">Actual Progress vs. Daily Goal (7 Days)</h3>
            <p className="text-xs text-[var(--text-muted)] mb-4">
              Actual Qaza logged each day compared to your selected goal (+{activeGoal.dailyExtraTarget}/day)
            </p>
            <div className="h-56 w-full min-w-0">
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
                  <Bar dataKey="Goal" fill={colors.muted} radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Actual" fill={colors.primary} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Graph 5: Projected Completion Curve */}
          {projectionCurveData.length > 0 && (
            <div className="journal-card p-5 lg:col-span-2">
              <h3 className="text-xl font-bold">Projected Completion Trajectory (Estimate)</h3>
              <p className="text-xs text-[var(--text-muted)] mb-4">
                Estimated remaining prayers at +{activeGoal.dailyExtraTarget}/day
              </p>
              <div className="h-52 w-full min-w-0">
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
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: colors.primary }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
