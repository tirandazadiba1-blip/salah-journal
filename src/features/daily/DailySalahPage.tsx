import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Heart,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  PRAYER_LABELS,
  PRAYER_SHORT_LABELS,
  PRAYER_TYPES,
  type DailyPrayerStatus,
  type PrayerType,
  type SlotCode,
} from '../../domain/types';
import { useJournalOverview, useMonthRecord } from '../../hooks/useJournalData';
import {
  setDailyPrayerStatus,
  syncDailyTrackingAndReview,
  toggleMenstruationMode,
  type UnresolvedDayItem,
} from '../../services/journalService';
import { getDaySlotCodes, slotCodeToDailyStatus } from '../../services/monthSlots';
import { useAppStore } from '../../state/useAppStore';
import { DatePicker } from '../../components/ui/DatePickerInput';
import {
  formatDateKey,
  formatMonthTitle,
  formatReadableDate,
  formatShortDate,
  getDayOfDateKey,
  getDaysInYearMonth,
  getFirstWeekdayOfMonth,
  getMonthKeyFromDateKey,
  getMonthOfDateKey,
  getYearOfDateKey,
  shiftDateKey,
} from '../../utils/dates';

const STATUS_META: Record<
  DailyPrayerStatus,
  { label: string; bg: string; fg: string; border: string }
> = {
  completed: {
    label: 'Completed',
    bg: 'bg-[var(--status-done-soft)]',
    fg: 'text-[var(--status-done)]',
    border: 'border-[var(--status-done)]/40',
  },
  pending: {
    label: 'Pending',
    bg: 'bg-[var(--status-pending-soft)]',
    fg: 'text-[var(--status-pending)]',
    border: 'border-[var(--border-subtle)]',
  },
  missed: {
    label: 'Missed',
    bg: 'bg-[var(--status-missed-soft)]',
    fg: 'text-[var(--status-missed)]',
    border: 'border-[var(--status-missed)]/40',
  },
  exempt: {
    label: 'Exempt',
    bg: 'bg-[var(--status-exempt-soft)]',
    fg: 'text-[var(--status-exempt)]',
    border: 'border-[var(--status-exempt)]/40',
  },
};

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const DailySalahPage: React.FC = () => {
  const { profile, months, activeMenstruation, todayKey } = useJournalOverview();
  const { enqueueCelebrations, pushToast } = useAppStore();
  const qazaEnabled = profile?.enabledModules?.qaza ?? true;
  const exemptionEnabled = profile?.exemptionTrackingEnabled ?? true;

  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [historyTab, setHistoryTab] = useState<'week' | 'month'>('week');
  const [calendarYear, setCalendarYear] = useState(getYearOfDateKey(todayKey));
  const [calendarMonth, setCalendarMonth] = useState(getMonthOfDateKey(todayKey));
  const [lastChange, setLastChange] = useState<{
    dateKey: string;
    prayer: PrayerType;
    previousStatus: DailyPrayerStatus;
  } | null>(null);
  const [unresolvedDays, setUnresolvedDays] = useState<UnresolvedDayItem[]>([]);
  const [togglingCycle, setTogglingCycle] = useState(false);

  useEffect(() => {
    void syncDailyTrackingAndReview(todayKey).then((res) => {
      setUnresolvedDays(res.unresolvedPastDays);
    });
  }, [todayKey, months.length]);

  const selectedMonthKey = getMonthKeyFromDateKey(selectedDate);
  const selectedMonthRec = useMonthRecord(selectedMonthKey);
  const calendarMonthKey = `${String(calendarYear).padStart(4, '0')}-${String(calendarMonth).padStart(2, '0')}`;
  const calendarMonthRec = useMonthRecord(calendarMonthKey);

  const monthMap = useMemo(
    () => new Map(months.map((m) => [m.monthKey, m])),
    [months]
  );

  const selectedDayCodes = useMemo<Record<PrayerType, SlotCode>>(() => {
    if (!selectedMonthRec) {
      return { fajr: 'p', dhuhr: 'p', asr: 'p', maghrib: 'p', isha: 'p' };
    }
    return getDaySlotCodes(selectedMonthRec, getDayOfDateKey(selectedDate));
  }, [selectedMonthRec, selectedDate]);

  const dayStats = useMemo(() => {
    let completed = 0;
    let exempt = 0;
    let missed = 0;
    for (const p of PRAYER_TYPES) {
      const s = slotCodeToDailyStatus(selectedDayCodes[p]);
      if (s === 'completed') completed += 1;
      else if (s === 'exempt') exempt += 1;
      else if (s === 'missed') missed += 1;
    }
    const applicable = 5 - exempt;
    const pct = applicable === 0 ? 100 : Math.round((completed / applicable) * 100);
    return { completed, exempt, missed, applicable, pct };
  }, [selectedDayCodes]);

  const handleToggleMenstruation = async () => {
    setTogglingCycle(true);
    try {
      const nextState = !Boolean(activeMenstruation);
      const { newlyUnlocked } = await toggleMenstruationMode(nextState, todayKey);
      if (newlyUnlocked.length > 0) enqueueCelebrations(newlyUnlocked);
      pushToast({
        title: nextState ? 'Menstruation mode enabled' : 'Menstruation mode turned off',
        description: nextState
          ? 'Remaining prayers marked exempt (+5 self-care XP). Saved automatically.'
          : 'Exemption ended cleanly. You can log remaining prayers normally.',
      });
    } finally {
      setTogglingCycle(false);
    }
  };

  const handleSetStatus = async (
    dateKey: string,
    prayer: PrayerType,
    status: DailyPrayerStatus
  ) => {
    const m = monthMap.get(getMonthKeyFromDateKey(dateKey));
    const prevCode = m ? getDaySlotCodes(m, getDayOfDateKey(dateKey))[prayer] : 'p';
    const prevStatus = slotCodeToDailyStatus(prevCode);
    if (prevStatus === status && prevCode !== 'u') return;

    const { newlyUnlocked } = await setDailyPrayerStatus(dateKey, prayer, status, todayKey);
    setLastChange({ dateKey, prayer, previousStatus: prevStatus });

    if (status === 'missed') {
      pushToast({
        title: `${PRAYER_LABELS[prayer]} marked missed`,
        description: qazaEnabled
          ? 'Added +1 to your Qaza backlog automatically.'
          : 'Recorded in your daily Salah history.',
      });
    } else if (prevStatus === 'missed') {
      pushToast({
        title: `${PRAYER_LABELS[prayer]} updated to ${status}`,
        description: qazaEnabled
          ? 'Removed from your Qaza backlog and recalculated balance.'
          : 'Daily Salah history updated.',
      });
    }

    if (newlyUnlocked.length > 0) {
      enqueueCelebrations(newlyUnlocked);
    }

    const review = await syncDailyTrackingAndReview(todayKey);
    setUnresolvedDays(review.unresolvedPastDays);
  };

  const handleUndo = async () => {
    if (!lastChange) return;
    await setDailyPrayerStatus(
      lastChange.dateKey,
      lastChange.prayer,
      lastChange.previousStatus,
      todayKey
    );
    pushToast({
      title: 'Action undone',
      description: `${PRAYER_LABELS[lastChange.prayer]} restored to ${lastChange.previousStatus}.`,
    });
    setLastChange(null);
  };

  const handleCompleteAllRemaining = async () => {
    for (const p of PRAYER_TYPES) {
      const st = slotCodeToDailyStatus(selectedDayCodes[p]);
      if (st === 'pending') {
        const { newlyUnlocked } = await setDailyPrayerStatus(
          selectedDate,
          p,
          'completed',
          todayKey
        );
        if (newlyUnlocked.length > 0) enqueueCelebrations(newlyUnlocked);
      }
    }
    pushToast({ title: 'All pending prayers marked completed' });
  };

  const last7Days = useMemo(() => {
    const arr: Array<{ dateKey: string; codes: Record<PrayerType, SlotCode> }> = [];
    for (let i = 6; i >= 0; i--) {
      const dk = shiftDateKey(todayKey, -i);
      const m = monthMap.get(getMonthKeyFromDateKey(dk));
      const codes = m
        ? getDaySlotCodes(m, getDayOfDateKey(dk))
        : {
            fajr: 'p' as SlotCode,
            dhuhr: 'p' as SlotCode,
            asr: 'p' as SlotCode,
            maghrib: 'p' as SlotCode,
            isha: 'p' as SlotCode,
          };
      arr.push({ dateKey: dk, codes });
    }
    return arr;
  }, [todayKey, monthMap]);

  const navigateMonth = (delta: number) => {
    let m = calendarMonth + delta;
    let y = calendarYear;
    if (m < 1) {
      m = 12;
      y -= 1;
    } else if (m > 12) {
      m = 1;
      y += 1;
    }
    setCalendarYear(y);
    setCalendarMonth(m);
  };

  const dotClass = (code: SlotCode) => {
    if (code === 'd' || code === 'q') return 'qaza-dot qaza-dot-daily';
    if (code === 'm') return 'qaza-dot qaza-dot-missed';
    if (code === 'x') return 'qaza-dot qaza-dot-exempt';
    if (code === 'p') return 'qaza-dot qaza-dot-pending';
    return 'qaza-dot qaza-dot-unclassified';
  };

  const daysInCalMonth = getDaysInYearMonth(calendarYear, calendarMonth);
  const firstWeekday = getFirstWeekdayOfMonth(calendarYear, calendarMonth);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold leading-tight">Daily Salah</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Tap any prayer to complete it — every tap saves automatically.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="w-52">
            <DatePicker
              ariaLabel="Jump to Salah history date"
              value={selectedDate}
              max={todayKey}
              onChange={(dk) => {
                if (!dk) return;
                setSelectedDate(dk);
                setCalendarYear(getYearOfDateKey(dk));
                setCalendarMonth(getMonthOfDateKey(dk));
              }}
            />
          </div>
          {lastChange && (
            <button type="button" onClick={handleUndo} className="btn-ghost text-xs">
              <RotateCcw className="w-3.5 h-3.5" /> Undo last edit
            </button>
          )}
          {selectedDate !== todayKey && (
            <button
              type="button"
              onClick={() => setSelectedDate(todayKey)}
              className="btn-secondary text-xs"
            >
              Jump to Today
            </button>
          )}
        </div>
      </div>

      {/* Single One-Tap Menstruation Toggle (shown only when exemption tracking is enabled!) */}
      {exemptionEnabled && (
      <section
        className={`journal-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
          activeMenstruation
            ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]/50'
            : ''
        }`}
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
            <Heart className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-bold leading-tight">Menstruation</h2>
              {activeMenstruation && (
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[var(--accent-primary)] text-[var(--text-on-accent)]">
                  Active since {formatShortDate(activeMenstruation.startDate)}
                </span>
              )}
            </div>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
              {activeMenstruation
                ? 'Remaining prayers are automatically marked exempt (never added to Qaza), streaks stay protected, and +5 daily check-in XP is recorded. Adhkar & Dhikr remain available anytime.'
                : 'One toggle automatically marks remaining prayers exempt across days while keeping already completed prayers intact.'}
            </p>
            <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[11px]">
              <Link to="/adhkar" className="font-semibold text-[var(--accent-primary)] hover:underline">
                Open Adhkar &amp; Dhikr →
              </Link>
              <Link to="/settings" className="text-[var(--text-muted)] hover:underline">
                Partial-day corrections in Settings
              </Link>
            </div>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={Boolean(activeMenstruation)}
          aria-label="Menstruation exemption mode"
          disabled={togglingCycle}
          onClick={handleToggleMenstruation}
          className={`shrink-0 inline-flex items-center gap-2.5 px-4 py-2.5 rounded-2xl font-semibold text-sm min-h-[44px] border transition-all cursor-pointer ${
            activeMenstruation
              ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] border-[var(--accent-primary)]'
              : 'bg-[var(--bg-surface-alt)] text-[var(--text-primary)] border-[var(--border-strong)] hover:border-[var(--accent-primary)]'
          }`}
        >
          <span
            className={`w-9 h-5 rounded-full relative transition-colors inline-block ${
              activeMenstruation ? 'bg-white/30' : 'bg-[var(--border-strong)]'
            }`}
          >
            <span
              className={`w-4 h-4 rounded-full bg-white absolute top-0.5 transition-all ${
                activeMenstruation ? 'left-4' : 'left-0.5'
              }`}
            />
          </span>
          <span>{activeMenstruation ? 'On' : 'Off'}</span>
        </button>
      </section>
      )}

      {/* End-of-Day Review Banner for Unresolved Past Days */}
      {unresolvedDays.length > 0 && (
        <section className="journal-card p-4 sm:p-5 border-l-4 border-l-[var(--accent-warm)] space-y-3">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-[var(--accent-warm)] shrink-0 mt-0.5" />
            <div className="flex-1">
              <h2 className="text-xl font-bold">End-of-Day Review</h2>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                You have unrecorded prayers from {unresolvedDays.length} recent day
                {unresolvedDays.length === 1 ? '' : 's'}. Review them so your Qaza balance stays accurate.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {unresolvedDays.slice(0, 5).map((item) => (
              <div
                key={item.dateKey}
                className="journal-card-soft p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <p className="text-sm font-semibold">{formatShortDate(item.dateKey)}</p>
                  <p className="text-xs text-[var(--text-muted)]">
                    Unrecorded: {item.pendingPrayers.map((p) => PRAYER_LABELS[p]).join(', ')}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedDate(item.dateKey)}
                    className="btn-ghost !min-h-[34px] !py-1 !px-3 text-xs"
                  >
                    Inspect Day
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      for (const p of item.pendingPrayers) {
                        await setDailyPrayerStatus(item.dateKey, p, 'completed', todayKey);
                      }
                      const rev = await syncDailyTrackingAndReview(todayKey);
                      setUnresolvedDays(rev.unresolvedPastDays);
                    }}
                    className="btn-secondary !min-h-[34px] !py-1 !px-3 text-xs"
                  >
                    Mark All Done
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      for (const p of item.pendingPrayers) {
                        await setDailyPrayerStatus(item.dateKey, p, 'missed', todayKey);
                      }
                      const rev = await syncDailyTrackingAndReview(todayKey);
                      setUnresolvedDays(rev.unresolvedPastDays);
                    }}
                    className="btn-ghost !min-h-[34px] !py-1 !px-3 text-xs text-[var(--status-missed)]"
                  >
                    Move to Qaza
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Active Day Card (Compact, Clean — No Per-Card Exempt Buttons!) */}
      <section className="journal-card p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedDate(shiftDateKey(selectedDate, -1))}
              aria-label="Previous day"
              className="w-10 h-10 rounded-xl border border-[var(--border-subtle)] flex items-center justify-center hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="px-2">
              <p className="font-journal text-2xl font-bold leading-tight">
                {selectedDate === todayKey ? 'Today' : formatShortDate(selectedDate)}
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                {formatReadableDate(selectedDate)}
              </p>
            </div>
            <button
              type="button"
              disabled={selectedDate >= todayKey}
              onClick={() => setSelectedDate(shiftDateKey(selectedDate, 1))}
              aria-label="Next day"
              className="w-10 h-10 rounded-xl border border-[var(--border-subtle)] flex items-center justify-center hover:bg-[var(--bg-hover)] disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-xs text-[var(--text-muted)]">Daily Progress</p>
              <p className="font-rounded font-bold text-lg text-[var(--accent-primary)]">
                {dayStats.applicable === 0
                  ? 'Exempt Day'
                  : `${dayStats.completed}/${dayStats.applicable} · ${dayStats.pct}%`}
              </p>
            </div>
            {dayStats.completed + dayStats.exempt + dayStats.missed < 5 && (
              <button
                type="button"
                onClick={handleCompleteAllRemaining}
                className="btn-secondary !min-h-[40px] text-xs"
              >
                <Sparkles className="w-3.5 h-3.5" /> Complete Pending
              </button>
            )}
          </div>
        </div>

        {/* 5 Prayers List — Clean Pending / Done / Missed controls (no cluttered Exempt button!) */}
        <div className="space-y-2.5">
          {PRAYER_TYPES.map((prayer) => {
            const code = selectedDayCodes[prayer];
            const status = slotCodeToDailyStatus(code);
            const meta = STATUS_META[status];

            return (
              <div
                key={prayer}
                className={`rounded-2xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${meta.border} ${
                  status === 'completed'
                    ? 'bg-[var(--status-done-soft)]/50'
                    : status === 'exempt'
                      ? 'bg-[var(--status-exempt-soft)]/55'
                      : 'bg-[var(--bg-surface)]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      handleSetStatus(
                        selectedDate,
                        prayer,
                        status === 'completed' ? 'pending' : 'completed'
                      )
                    }
                    aria-label={`Toggle ${PRAYER_LABELS[prayer]} completed`}
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 transition-all cursor-pointer border ${
                      status === 'completed'
                        ? 'bg-[var(--status-done)] text-white border-[var(--status-done)]'
                        : 'bg-[var(--bg-surface-alt)] text-[var(--text-muted)] border-[var(--border-strong)] hover:border-[var(--accent-primary)]'
                    }`}
                  >
                    <Check className="w-5 h-5" />
                  </button>
                  <div>
                    <p className="font-semibold text-base">{PRAYER_LABELS[prayer]}</p>
                    <span
                      className={`inline-flex items-center text-[11px] font-medium px-2 py-0.5 rounded-full ${meta.bg} ${meta.fg}`}
                    >
                      {meta.label}
                      {code === 'q' ? ' (Qaza)' : ''}
                    </span>
                  </div>
                </div>

                {/* Compact 3-button control: Pending / Done / Missed */}
                <div className="grid grid-cols-3 gap-1.5 sm:flex sm:items-center">
                  {(
                    [
                      { id: 'pending', label: 'Pending', icon: Clock },
                      { id: 'completed', label: 'Done', icon: Check },
                      { id: 'missed', label: 'Missed', icon: XCircle },
                    ] as const
                  ).map((opt) => {
                    const Icon = opt.icon;
                    const active = status === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSetStatus(selectedDate, prayer, opt.id)}
                        aria-pressed={active}
                        className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer border ${
                          active
                            ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] border-[var(--accent-primary)]'
                            : 'bg-[var(--bg-surface-alt)] text-[var(--text-secondary)] border-transparent hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Weekly & Monthly History Review */}
      <section className="journal-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-[var(--accent-primary)]" />
            <h2 className="text-2xl font-bold">Prayer History</h2>
          </div>

          <div className="inline-flex rounded-xl bg-[var(--bg-surface-alt)] p-1 border border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setHistoryTab('week')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                historyTab === 'week'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              Weekly View
            </button>
            <button
              type="button"
              onClick={() => setHistoryTab('month')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                historyTab === 'month'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              Monthly View
            </button>
          </div>
        </div>

        {historyTab === 'week' ? (
          <div className="grid grid-cols-2 sm:grid-cols-7 gap-2">
            {last7Days.map(({ dateKey, codes }) => {
              const isSelected = dateKey === selectedDate;
              const dayNum = getDayOfDateKey(dateKey);
              const weekday =
                WEEKDAYS[
                  new Date(
                    getYearOfDateKey(dateKey),
                    getMonthOfDateKey(dateKey) - 1,
                    dayNum
                  ).getDay()
                ];
              return (
                <button
                  key={dateKey}
                  type="button"
                  onClick={() => setSelectedDate(dateKey)}
                  className={`rounded-2xl p-2.5 border text-center transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]/60'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface-alt)]/50 hover:border-[var(--border-strong)]'
                  }`}
                >
                  <p className="text-[11px] text-[var(--text-muted)]">{weekday}</p>
                  <p className="font-rounded font-bold text-lg my-0.5">{dayNum}</p>
                  <div className="flex items-center justify-center gap-1 mt-1.5">
                    {PRAYER_TYPES.map((p) => (
                      <span
                        key={p}
                        title={`${PRAYER_LABELS[p]}: ${slotCodeToDailyStatus(codes[p])}`}
                        className={dotClass(codes[p])}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => navigateMonth(-1)}
                aria-label="Previous month"
                className="btn-ghost !min-h-[38px] !px-3"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <h3 className="text-xl font-bold">
                {formatMonthTitle(calendarYear, calendarMonth)}
              </h3>
              <button
                type="button"
                onClick={() => navigateMonth(1)}
                aria-label="Next month"
                className="btn-ghost !min-h-[38px] !px-3"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-[var(--text-muted)]">
              {WEEKDAYS.map((w) => (
                <div key={w} className="py-1">
                  {w}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: firstWeekday }).map((_, i) => (
                <div key={`pad-${i}`} />
              ))}
              {Array.from({ length: daysInCalMonth }).map((_, idx) => {
                const day = idx + 1;
                const dk = formatDateKey(
                  new Date(calendarYear, calendarMonth - 1, day, 12, 0, 0, 0)
                );
                const future = dk > todayKey;
                const codes = calendarMonthRec
                  ? getDaySlotCodes(calendarMonthRec, day)
                  : {
                      fajr: 'u' as SlotCode,
                      dhuhr: 'u' as SlotCode,
                      asr: 'u' as SlotCode,
                      maghrib: 'u' as SlotCode,
                      isha: 'u' as SlotCode,
                    };
                const active = dk === selectedDate;
                return (
                  <button
                    key={dk}
                    type="button"
                    disabled={future}
                    onClick={() => setSelectedDate(dk)}
                    className={`rounded-xl p-1.5 border text-center min-h-[48px] flex flex-col items-center justify-between transition-all ${
                      future
                        ? 'opacity-35 border-transparent cursor-not-allowed'
                        : active
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] cursor-pointer'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] cursor-pointer'
                    }`}
                  >
                    <span className="text-xs font-rounded font-semibold">{day}</span>
                    <div className="flex items-center justify-center gap-0.5 flex-wrap">
                      {PRAYER_TYPES.map((p) => (
                        <span
                          key={p}
                          title={`${PRAYER_SHORT_LABELS[p]}`}
                          className={dotClass(codes[p])}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
