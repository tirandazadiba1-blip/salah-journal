import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarCheck2,
  Check,
  Compass,
  PlusCircle,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  PRAYER_LABELS,
  PRAYER_TYPES,
  type DailyPrayerStatus,
  type PrayerType,
  type SlotCode,
} from '../../domain/types';
import {
  useBalanceSnapshots,
  useJournalOverview,
  useMonthRecord,
} from '../../hooks/useJournalData';
import {
  setDailyPrayerStatus,
  syncDailyTrackingAndReview,
  type UnresolvedDayItem,
} from '../../services/journalService';
import { formatDurationEstimate } from '../../services/goalEngine';
import { getDaySlotCodes, slotCodeToDailyStatus } from '../../services/monthSlots';
import { useAppStore } from '../../state/useAppStore';
import { THEMES } from '../../themes/themes';
import {
  formatReadableDate,
  formatShortDate,
  getDayOfDateKey,
  getMonthKeyFromDateKey,
  shiftDateKey,
} from '../../utils/dates';
import { StickerArtwork } from '../../components/artwork/StickerArtwork';
import { ThemeCornerMotif } from '../../components/artwork/ThemeDecorations';

export const DashboardPage: React.FC = () => {
  const {
    profile,
    months,
    summary,
    activeGoal,
    transactions,
    achievementProgress,
    todayKey,
  } = useJournalOverview();
  const snapshots = useBalanceSnapshots();
  const todayMonthRec = useMonthRecord(getMonthKeyFromDateKey(todayKey));
  const { setQuickQazaModalOpen, enqueueCelebrations, pushToast } = useAppStore();
  const [unresolvedDays, setUnresolvedDays] = useState<UnresolvedDayItem[]>([]);

  useEffect(() => {
    void syncDailyTrackingAndReview(todayKey).then((res) => {
      setUnresolvedDays(res.unresolvedPastDays);
    });
  }, [todayKey, months.length]);

  const theme = profile?.theme ?? 'matcha';
  const themeDef = THEMES[theme];

  const todayCodes = useMemo<Record<PrayerType, SlotCode>>(() => {
    if (!todayMonthRec) {
      return { fajr: 'p', dhuhr: 'p', asr: 'p', maghrib: 'p', isha: 'p' };
    }
    return getDaySlotCodes(todayMonthRec, getDayOfDateKey(todayKey));
  }, [todayMonthRec, todayKey]);

  const todayProgress = useMemo(() => {
    let completed = 0;
    let exempt = 0;
    for (const p of PRAYER_TYPES) {
      const s = slotCodeToDailyStatus(todayCodes[p]);
      if (s === 'completed') completed += 1;
      else if (s === 'exempt') exempt += 1;
    }
    const applicable = Math.max(0, 5 - exempt);
    const pct = applicable === 0 ? 100 : Math.round((completed / applicable) * 100);
    return { completed, applicable, pct };
  }, [todayCodes]);

  const qazaTodayCount = useMemo(() => {
    return transactions
      .filter((t) => !t.revertedAt && t.dateKey === todayKey)
      .reduce((acc, t) => acc + t.totalCount, 0);
  }, [transactions, todayKey]);

  // Last 7 days daily Salah consistency
  const monthMap = useMemo(
    () => new Map(months.map((m) => [m.monthKey, m])),
    [months]
  );

  const weeklyConsistency = useMemo(() => {
    const days: Array<{ label: string; dateKey: string; done: number; applicable: number }> = [];
    const shortDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    for (let i = 6; i >= 0; i--) {
      const dk = shiftDateKey(todayKey, -i);
      const dObj = new Date(
        Number(dk.slice(0, 4)),
        Number(dk.slice(5, 7)) - 1,
        Number(dk.slice(8, 10)),
        12
      );
      const m = monthMap.get(getMonthKeyFromDateKey(dk));
      const codes = m ? getDaySlotCodes(m, getDayOfDateKey(dk)) : null;
      let done = 0;
      let exempt = 0;
      if (codes) {
        for (const p of PRAYER_TYPES) {
          if (codes[p] === 'd') done += 1;
          else if (codes[p] === 'x') exempt += 1;
        }
      }
      days.push({
        label: shortDays[dObj.getDay()] ?? '',
        dateKey: dk,
        done,
        applicable: Math.max(1, 5 - exempt),
      });
    }
    return days;
  }, [todayKey, monthMap]);

  // Qaza chart series from snapshots (or graceful single point if brand new)
  const qazaChartData = useMemo(() => {
    if (snapshots.length >= 2) {
      return snapshots.slice(-14).map((s) => ({
        date: s.dateKey.slice(5),
        recovered: s.recoveredTotal,
        outstanding: s.outstandingTotal,
      }));
    }
    const baseOut = summary.totalOutstanding + summary.totalRecovered;
    return [
      { date: 'Start', recovered: 0, outstanding: baseOut },
      {
        date: 'Today',
        recovered: summary.totalRecovered,
        outstanding: summary.totalOutstanding,
      },
    ];
  }, [snapshots, summary.totalOutstanding, summary.totalRecovered]);

  const unlockedStickers = useMemo(
    () => achievementProgress.filter((a) => a.unlocked).slice(-4).reverse(),
    [achievementProgress]
  );

  const nextSticker = useMemo(
    () =>
      achievementProgress
        .filter((a) => !a.unlocked)
        .sort((a, b) => b.percent - a.percent)[0] ?? null,
    [achievementProgress]
  );

  const handleToggleTodayPrayer = async (prayer: PrayerType) => {
    const current = slotCodeToDailyStatus(todayCodes[prayer]);
    const next: DailyPrayerStatus = current === 'completed' ? 'pending' : 'completed';
    const { newlyUnlocked } = await setDailyPrayerStatus(todayKey, prayer, next, todayKey);
    if (newlyUnlocked.length > 0) {
      enqueueCelebrations(newlyUnlocked);
    }
    if (next === 'completed') {
      pushToast({ title: `${PRAYER_LABELS[prayer]} completed`, description: 'May it be accepted.' });
    }
  };

  // Backup reminder check
  const showBackupReminder = useMemo(() => {
    if (!profile || !profile.backupReminderDays || profile.backupReminderDays <= 0) return false;
    const refIso = profile.lastBackupAt ?? profile.createdAt;
    const daysSince = (Date.now() - new Date(refIso).getTime()) / (1000 * 60 * 60 * 24);
    return daysSince >= profile.backupReminderDays;
  }, [profile]);

  return (
    <div className="space-y-6">
      {/* Greeting Banner */}
      <section className="journal-card p-5 sm:p-7 relative overflow-hidden">
        <ThemeCornerMotif
          theme={theme}
          className="w-28 h-28 sm:w-40 sm:h-40 absolute -top-2 -right-2 opacity-25 sm:opacity-75"
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent-primary)]">
              {formatReadableDate(todayKey)}
            </p>
            <h1 className="text-3xl sm:text-5xl font-bold mt-1 leading-tight">
              Assalamu Alaikum, {profile?.name ?? 'Friend'}
            </h1>
            <p className="text-sm text-[var(--text-secondary)] mt-1.5 max-w-xl">
              {summary.totalOutstanding === 0
                ? 'Your tracked Qaza balance is clear. Keep nurturing your daily prayers with peace.'
                : `One gentle step at a time — your daily target is +${activeGoal.dailyExtraTarget} Qaza prayer${activeGoal.dailyExtraTarget === 1 ? '' : 's'} alongside today’s five Salah.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setQuickQazaModalOpen(true)}
              className="btn-primary"
            >
              <PlusCircle className="w-4 h-4" />
              Quick Qaza Log
            </button>
            <Link to="/qaza" className="btn-secondary">
              <BookOpen className="w-4 h-4" />
              Open Qaza Journal
            </Link>
          </div>
        </div>
      </section>

      {/* Optional Gentle Reminders */}
      {(unresolvedDays.length > 0 || showBackupReminder) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {unresolvedDays.length > 0 && (
            <Link
              to="/daily"
              className="journal-card p-4 flex items-center justify-between gap-3 hover:border-[var(--accent-primary)] transition-colors"
            >
              <div className="flex items-center gap-3">
                <ShieldAlert className="w-5 h-5 text-[var(--accent-warm)] shrink-0" />
                <div>
                  <p className="text-sm font-semibold">
                    {unresolvedDays.length} day{unresolvedDays.length === 1 ? '' : 's'} awaiting end-of-day review
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    Tap to confirm unrecorded prayers from earlier days.
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
            </Link>
          )}
          {showBackupReminder && (
            <Link
              to="/settings"
              className="journal-card p-4 flex items-center justify-between gap-3 hover:border-[var(--accent-primary)] transition-colors"
            >
              <div className="flex items-center gap-3">
                <Sparkles className="w-5 h-5 text-[var(--accent-primary)] shrink-0" />
                <div>
                  <p className="text-sm font-semibold">Time for a local backup</p>
                  <p className="text-xs text-[var(--text-muted)]">
                    Export a JSON copy to your iPad Files app to keep your records safe.
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
            </Link>
          )}
        </div>
      )}

      {/* Today's Five Prayers + Daily Progress */}
      <section className="journal-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <CalendarCheck2 className="w-5 h-5 text-[var(--accent-primary)]" />
              Today&apos;s Obligatory Salah
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Tap a prayer to check it off, or open Daily Salah for missed/exempt options.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-rounded font-bold text-sm px-3 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)]">
              {todayProgress.completed} / {todayProgress.applicable} Done ({todayProgress.pct}%)
            </span>
            <Link to="/daily" className="text-xs font-semibold text-[var(--accent-primary)] hover:underline">
              Full Tracker →
            </Link>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-2 w-full rounded-full bg-[var(--bg-surface-alt)] overflow-hidden">
          <div
            className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
            style={{ width: `${todayProgress.pct}%` }}
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {PRAYER_TYPES.map((prayer) => {
            const status = slotCodeToDailyStatus(todayCodes[prayer]);
            const isDone = status === 'completed';
            const isMissed = status === 'missed';
            const isExempt = status === 'exempt';

            return (
              <button
                key={prayer}
                type="button"
                onClick={() => handleToggleTodayPrayer(prayer)}
                aria-pressed={isDone}
                className={`rounded-2xl p-3.5 border text-left transition-all min-h-[82px] flex flex-col justify-between cursor-pointer ${
                  isDone
                    ? 'bg-[var(--status-done-soft)] border-[var(--status-done)]/50'
                    : isMissed
                      ? 'bg-[var(--status-missed-soft)] border-[var(--status-missed)]/40'
                      : isExempt
                        ? 'bg-[var(--status-exempt-soft)] border-[var(--status-exempt)]/40'
                        : 'bg-[var(--bg-surface-alt)]/60 border-[var(--border-subtle)] hover:border-[var(--accent-primary)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm truncate">{PRAYER_LABELS[prayer]}</span>
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center border shrink-0 ${
                      isDone
                        ? 'bg-[var(--status-done)] text-white border-[var(--status-done)]'
                        : 'border-[var(--border-strong)] bg-[var(--bg-surface)]'
                    }`}
                  >
                    {isDone && <Check className="w-3.5 h-3.5" />}
                  </span>
                </div>
                <span className="text-[11px] font-medium text-[var(--text-secondary)] capitalize mt-2">
                  {status}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Core Qaza KPI Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="journal-card p-4 sm:p-5">
          <p className="text-xs text-[var(--text-muted)] font-medium">Outstanding Qaza</p>
          <p className="font-rounded text-2xl sm:text-3xl font-bold mt-1 text-[var(--text-primary)]">
            {summary.totalOutstanding.toLocaleString()}
          </p>
          <p className="text-[11px] text-[var(--text-secondary)] mt-1">
            Remaining across all 5 prayers
          </p>
        </div>

        <div className="journal-card p-4 sm:p-5">
          <p className="text-xs text-[var(--text-muted)] font-medium">Recovered Qaza</p>
          <p className="font-rounded text-2xl sm:text-3xl font-bold mt-1 text-[var(--status-done)]">
            {summary.totalRecovered.toLocaleString()}
          </p>
          <p className="text-[11px] text-[var(--text-secondary)] mt-1">
            {summary.completionPercent}% of tracked Qaza cleared
          </p>
        </div>

        <div className="journal-card p-4 sm:p-5">
          <p className="text-xs text-[var(--text-muted)] font-medium">Daily Qaza Target</p>
          <p className="font-rounded text-2xl sm:text-3xl font-bold mt-1 text-[var(--accent-primary)]">
            {qazaTodayCount} / {activeGoal.dailyExtraTarget}
          </p>
          <p className="text-[11px] text-[var(--text-secondary)] mt-1">
            {activeGoal.title} ({activeGoal.weeklyTarget}/wk)
          </p>
        </div>

        <div className="journal-card p-4 sm:p-5">
          <p className="text-xs text-[var(--text-muted)] font-medium">Est. Completion Date</p>
          <p className="font-rounded text-lg sm:text-xl font-bold mt-1.5 text-[var(--text-primary)] leading-tight">
            {activeGoal.isComplete
              ? 'All Clear'
              : activeGoal.estimatedCompletionDate
                ? formatShortDate(activeGoal.estimatedCompletionDate)
                : '—'}
          </p>
          <p className="text-[11px] text-[var(--text-secondary)] mt-1">
            Estimate · {formatDurationEstimate(activeGoal.estimatedYears, activeGoal.estimatedMonths, activeGoal.estimatedDays)}
          </p>
        </div>
      </section>

      {/* Two-Column Analytics + Weekly Consistency & Stickers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Qaza Progress Chart */}
        <section className="journal-card p-5 sm:p-6 lg:col-span-7 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-2xl font-bold">Qaza Progress Trend</h2>
              <p className="text-xs text-[var(--text-muted)]">
                Recovered vs. remaining balance over recent journal activity
              </p>
            </div>
            <Link to="/goals" className="text-xs font-semibold text-[var(--accent-primary)] hover:underline flex items-center gap-1">
              <Compass className="w-3.5 h-3.5" /> Full Analytics
            </Link>
          </div>

          <div className="h-56 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={qazaChartData} margin={{ top: 6, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={themeDef.chartColors.grid} />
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
                <Area
                  type="monotone"
                  dataKey="recovered"
                  name="Recovered Qaza"
                  stroke={themeDef.chartColors.primary}
                  fill={themeDef.chartColors.secondary}
                  fillOpacity={0.35}
                  strokeWidth={2.2}
                />
                <Area
                  type="monotone"
                  dataKey="outstanding"
                  name="Outstanding Balance"
                  stroke={themeDef.chartColors.accent}
                  fill={themeDef.chartColors.muted}
                  fillOpacity={0.22}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Weekly Salah Consistency + Recent Stickers */}
        <div className="lg:col-span-5 space-y-5">
          {/* Weekly Consistency */}
          <section className="journal-card p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xl font-bold">Weekly Salah Consistency</h2>
              <Link to="/daily" className="text-xs text-[var(--accent-primary)] font-semibold">
                History →
              </Link>
            </div>
            <div className="grid grid-cols-7 gap-1.5 items-end pt-2">
              {weeklyConsistency.map((day) => {
                const ratio = Math.min(1, day.done / day.applicable);
                return (
                  <div key={day.dateKey} className="flex flex-col items-center gap-1.5">
                    <div className="w-full h-20 rounded-xl bg-[var(--bg-surface-alt)] flex items-end p-1 overflow-hidden">
                      <div
                        className="w-full rounded-lg bg-[var(--accent-primary)] transition-all duration-300"
                        style={{ height: `${Math.max(8, Math.round(ratio * 100))}%`, opacity: day.done > 0 ? 1 : 0.2 }}
                        title={`${day.dateKey}: ${day.done}/${day.applicable}`}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-[var(--text-muted)]">
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Recent Achievements */}
          <section className="journal-card p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xl font-bold flex items-center gap-1.5">
                <Award className="w-5 h-5 text-[var(--accent-primary)]" />
                Sticker Album
              </h2>
              <Link to="/stickers" className="text-xs text-[var(--accent-primary)] font-semibold">
                View All ({achievementProgress.filter((a) => a.unlocked).length}/{achievementProgress.length}) →
              </Link>
            </div>

            {unlockedStickers.length > 0 ? (
              <div className="flex items-center gap-3 overflow-x-auto pb-1">
                {unlockedStickers.map((item) => (
                  <div
                    key={item.definition.id}
                    className="shrink-0 flex flex-col items-center text-center w-20"
                  >
                    <StickerArtwork
                      id={item.definition.id}
                      unlocked={true}
                      className="w-16 h-16"
                    />
                    <span className="text-[11px] font-medium mt-1 leading-tight">
                      {item.definition.title}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[var(--text-secondary)]">
                Complete your first Qaza or a peaceful day of Salah to unlock your very first collectible sticker!
              </p>
            )}

            {nextSticker && (
              <div className="mt-3 pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2 text-xs">
                <span className="text-[var(--text-muted)] truncate">
                  Next: <strong className="text-[var(--text-primary)]">{nextSticker.definition.title}</strong>
                </span>
                <span className="font-rounded font-bold text-[var(--accent-primary)] shrink-0">
                  {nextSticker.percent}%
                </span>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
