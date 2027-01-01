import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  Calendar,
  Compass,
  History,
  PlusCircle,
  RotateCcw,
} from 'lucide-react';
import { PRAYER_LABELS, PRAYER_TYPES } from '../../domain/types';
import { useJournalOverview } from '../../hooks/useJournalData';
import {
  getPersistedExpandedYears,
  savePersistedExpandedYears,
} from '../../services/ibadahService';
import { revertQazaTransaction } from '../../services/journalService';
import { useAppStore } from '../../state/useAppStore';
import { formatShortDate } from '../../utils/dates';
import { DatePicker } from '../../components/ui/DatePickerInput';
import { GoalPlannerPage } from '../goals/GoalPlannerPage';
import { DayDetailModal } from './DayDetailModal';
import { YearCalendarSection } from './YearCalendarSection';

export const QazaJournalPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') === 'goals' ? 'goals' : 'calendar';

  const { profile, summary, yearSummaries, transactions, todayKey } =
    useJournalOverview();
  const { setQuickQazaModalOpen, pushToast } = useAppStore();

  const [expandedYears, setExpandedYears] = useState<Set<number> | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  // Load persisted expansion preference ONCE from IndexedDB.
  // If user collapses all years ([]), it stays [] across state updates, refreshes, and navigation!
  useEffect(() => {
    let cancelled = false;
    async function load() {
      const saved = await getPersistedExpandedYears();
      if (cancelled) return;
      if (saved !== null) {
        setExpandedYears(new Set(saved));
      } else if (yearSummaries.length > 0) {
        const topWithRemaining = yearSummaries.find((y) => y.outstanding > 0);
        const initialYear = topWithRemaining?.year ?? yearSummaries[0]!.year;
        const initial = [initialYear];
        setExpandedYears(new Set(initial));
        await savePersistedExpandedYears(initial);
      }
    }
    if (expandedYears === null && yearSummaries.length > 0) {
      void load();
    }
    return () => {
      cancelled = true;
    };
  }, [yearSummaries, expandedYears]);

  const toggleYear = (year: number) => {
    setExpandedYears((prev) => {
      const next = new Set(prev ?? []);
      if (next.has(year)) next.delete(year);
      else next.add(year);
      void savePersistedExpandedYears(Array.from(next));
      return next;
    });
  };

  const collapseAll = () => {
    setExpandedYears(new Set());
    void savePersistedExpandedYears([]);
  };

  const activeTransactions = useMemo(
    () => transactions.filter((t) => !t.revertedAt).slice(0, 12),
    [transactions]
  );

  const handleUndo = async (txId: string) => {
    const { revertedCount } = await revertQazaTransaction(txId, todayKey);
    if (revertedCount > 0) {
      pushToast({
        title: `Undid ${revertedCount} Qaza prayer${revertedCount === 1 ? '' : 's'}`,
        description: 'Historical calendar dots have been restored.',
      });
    }
  };

  return (
    <div className="space-y-5">
      {/* Header + Calendar / Goal Planner Tab Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold leading-tight flex items-center gap-2.5">
            <BookOpen className="w-7 h-7 text-[var(--accent-primary)] shrink-0" />
            Qaza Journal
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {summary.remainingFullDays.toLocaleString()} full prayer days remaining (
            {summary.totalOutstanding.toLocaleString()} individual prayers) · Started{' '}
            <strong>{profile ? formatShortDate(profile.qazaStartDate) : '—'}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-2xl bg-[var(--bg-surface-alt)] p-1 border border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setSearchParams({})}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'calendar'
                  ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] shadow-sm'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" /> Historical Calendar
            </button>
            <button
              type="button"
              onClick={() => setSearchParams({ tab: 'goals' })}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'goals'
                  ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] shadow-sm'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <Compass className="w-3.5 h-3.5" /> Goal Planner &amp; Graphs
            </button>
          </div>
        </div>
      </div>

      {activeTab === 'goals' ? (
        <GoalPlannerPage embedded />
      ) : (
        <>
          {/* Compact Per-Prayer Remaining Summary + Actions */}
          <section className="journal-card p-3.5 sm:p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-[var(--text-secondary)]">
                Your calendar fills automatically from oldest to newest whenever you log Qaza on Home. Tap any date for manual edits.
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="w-48">
                  <DatePicker
                    ariaLabel="Jump to historical Qaza date"
                    value={selectedDate ?? ''}
                    min={profile?.qazaStartDate}
                    max={todayKey}
                    placeholder="Edit a date…"
                    clearable
                    onChange={(dk) => setSelectedDate(dk || null)}
                  />
                </div>
                <button
                  type="button"
                  onClick={collapseAll}
                  className="btn-ghost !min-h-[36px] !py-1 !px-2.5 text-xs"
                >
                  Collapse All
                </button>
                <button
                  type="button"
                  onClick={() => setShowHistory((v) => !v)}
                  className="btn-ghost !min-h-[36px] !py-1 !px-2.5 text-xs"
                >
                  <History className="w-3.5 h-3.5" /> Logs ({activeTransactions.length})
                </button>
                <button
                  type="button"
                  onClick={() => setQuickQazaModalOpen(true)}
                  className="btn-primary !min-h-[36px] !py-1 !px-3 text-xs"
                >
                  <PlusCircle className="w-3.5 h-3.5" /> Batch Log
                </button>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {PRAYER_TYPES.map((p) => {
                const rem = summary.outstandingByPrayer[p];
                const rec = summary.recoveredByPrayer[p];
                const total = rem + rec;
                const pct = total === 0 ? 100 : Math.round((rec / total) * 100);
                return (
                  <div key={p} className="journal-card-soft p-2 sm:p-2.5 text-center">
                    <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                      {PRAYER_LABELS[p]}
                    </p>
                    <p className="font-rounded text-base sm:text-lg font-bold text-[var(--text-primary)]">
                      {rem.toLocaleString()}
                    </p>
                    <p className="text-[10px] text-[var(--text-muted)]">
                      {rec.toLocaleString()} done
                    </p>
                    <div className="h-1 rounded-full bg-[var(--bg-surface)] mt-1.5 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--accent-primary)]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Dot Legend */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)] text-[11px] text-[var(--text-secondary)]">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <span className="qaza-dot qaza-dot-missed !w-2 !h-2" />
                  Remaining Qaza
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="qaza-dot qaza-dot-recovered !w-2 !h-2" />
                  Completed
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="qaza-dot qaza-dot-exempt !w-2 !h-2" />
                  Confirmed Exempt
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="qaza-dot qaza-dot-exempt-estimated !w-2 !h-2" />
                  Estimated Menstrual
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="qaza-dot qaza-dot-unclassified !w-2 !h-2" />
                  Unclassified
                </span>
              </div>
              <span className="text-[10px] text-[var(--text-muted)] font-medium">
                Fajr · Dhuhr · Asr (top) · Maghrib · Isha (bottom)
              </span>
            </div>
          </section>

          {/* Recent Transactions */}
          {showHistory && (
            <section className="journal-card p-4 space-y-2.5">
              <h2 className="text-xl font-bold">Recent Qaza Logs</h2>
              {activeTransactions.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">
                  No Qaza logs recorded yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {activeTransactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="journal-card-soft px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <p className="font-semibold">
                          +{tx.totalCount} Qaza on {formatShortDate(tx.dateKey)}
                        </p>
                        <p className="text-[var(--text-secondary)]">
                          {PRAYER_TYPES.filter((p) => tx.counts[p] > 0)
                            .map((p) => `${PRAYER_LABELS[p]}: ${tx.counts[p]}`)
                            .join(' · ')}
                          {tx.note ? ` — "${tx.note}"` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleUndo(tx.id)}
                        className="btn-ghost !min-h-[34px] !px-2.5 text-xs shrink-0"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Undo
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Compact Expandable Year Sections */}
          <div className="space-y-2.5">
            {yearSummaries.map((ys) => (
              <YearCalendarSection
                key={ys.year}
                yearSummary={ys}
                isExpanded={expandedYears?.has(ys.year) ?? false}
                onToggle={() => toggleYear(ys.year)}
                onSelectDate={setSelectedDate}
                qazaStartDate={profile?.qazaStartDate ?? todayKey}
                todayKey={todayKey}
              />
            ))}
          </div>

          <DayDetailModal
            dateKey={selectedDate}
            onClose={() => setSelectedDate(null)}
          />
        </>
      )}
    </div>
  );
};
