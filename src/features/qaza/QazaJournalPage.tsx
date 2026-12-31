import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  History,
  PlusCircle,
  RotateCcw,
} from 'lucide-react';
import { PRAYER_LABELS, PRAYER_TYPES } from '../../domain/types';
import { useJournalOverview } from '../../hooks/useJournalData';
import { revertQazaTransaction } from '../../services/journalService';
import { useAppStore } from '../../state/useAppStore';
import { formatShortDate } from '../../utils/dates';
import { DayDetailModal } from './DayDetailModal';
import { YearCalendarSection } from './YearCalendarSection';

export const QazaJournalPage: React.FC = () => {
  const { profile, summary, yearSummaries, transactions, todayKey } =
    useJournalOverview();
  const { setQuickQazaModalOpen, pushToast } = useAppStore();

  const [expandedYears, setExpandedYears] = useState<Set<number>>(new Set());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  // Default expand ONLY 1 year (most recent year with remaining Qaza, or latest year) for crisp performance & above-the-fold visibility
  useEffect(() => {
    if (yearSummaries.length > 0 && expandedYears.size === 0) {
      const topWithRemaining = yearSummaries.find((y) => y.outstanding > 0);
      const initialYear = topWithRemaining?.year ?? yearSummaries[0]!.year;
      setExpandedYears(new Set([initialYear]));
    }
  }, [yearSummaries, expandedYears.size]);

  const toggleYear = (year: number) => {
    setExpandedYears((prev) => {
      const next = new Set(prev);
      if (next.has(year)) next.delete(year);
      else next.add(year);
      return next;
    });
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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold leading-tight flex items-center gap-2.5">
            <BookOpen className="w-7 h-7 text-[var(--accent-primary)] shrink-0" />
            Qaza Journal
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Historical calendar from{' '}
            <strong>
              {profile ? formatShortDate(profile.qazaStartDate) : '—'}
            </strong>{' '}
            to today. Tap any day to inspect or update individual prayers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            className="btn-ghost text-xs"
          >
            <History className="w-4 h-4" />
            {showHistory ? 'Hide' : 'Recent'} Logs ({activeTransactions.length})
          </button>
          <button
            type="button"
            onClick={() => setQuickQazaModalOpen(true)}
            className="btn-primary"
          >
            <PlusCircle className="w-4 h-4" />
            Quick Qaza Log
          </button>
        </div>
      </div>

      {/* Per-Prayer Remaining Summary Strip */}
      <section className="journal-card p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {PRAYER_TYPES.map((p) => {
            const rem = summary.outstandingByPrayer[p];
            const rec = summary.recoveredByPrayer[p];
            const total = rem + rec;
            const pct = total === 0 ? 100 : Math.round((rec / total) * 100);
            return (
              <div key={p} className="journal-card-soft p-3 text-center">
                <p className="text-xs font-semibold text-[var(--text-secondary)]">
                  {PRAYER_LABELS[p]}
                </p>
                <p className="font-rounded text-xl font-bold mt-0.5 text-[var(--text-primary)]">
                  {rem.toLocaleString()}
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  left · {rec.toLocaleString()} done
                </p>
                <div className="h-1.5 rounded-full bg-[var(--bg-surface)] mt-2 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--accent-primary)]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Accessible Dot Legend + Canonical Dot Order */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="qaza-dot qaza-dot-missed !w-2.5 !h-2.5" />
              Outstanding Qaza (hollow ring)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="qaza-dot qaza-dot-recovered !w-2.5 !h-2.5" />
              Completed (solid circle)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="qaza-dot qaza-dot-exempt !w-2.5 !h-2.5" />
              Exempt (crossed square)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="qaza-dot qaza-dot-unclassified !w-2.5 !h-2.5" />
              Unclassified (neutral)
            </span>
          </div>
          <span className="text-[11px] text-[var(--text-muted)] font-medium">
            Dot order: Fajr · Dhuhr · Asr (top) · Maghrib · Isha (bottom)
          </span>
        </div>
      </section>

      {/* Optional Recent Qaza Transactions Panel */}
      {showHistory && (
        <section className="journal-card p-4 sm:p-5 space-y-3">
          <h2 className="text-xl font-bold">Recent Qaza Completion Transactions</h2>
          {activeTransactions.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">
              No Qaza batch logs recorded yet. Use Quick Qaza Log to fill your oldest outstanding dots automatically.
            </p>
          ) : (
            <div className="space-y-2">
              {activeTransactions.map((tx) => (
                <div
                  key={tx.id}
                  className="journal-card-soft px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-semibold text-sm">
                      +{tx.totalCount} Qaza logged on {formatShortDate(tx.dateKey)}
                    </p>
                    <p className="text-[var(--text-secondary)] mt-0.5">
                      {PRAYER_TYPES.filter((p) => tx.counts[p] > 0)
                        .map((p) => `${PRAYER_LABELS[p]}: ${tx.counts[p]}`)
                        .join(' · ')}
                      {tx.note ? ` — "${tx.note}"` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUndo(tx.id)}
                    className="btn-ghost !min-h-[36px] !px-3 text-xs shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Undo Transaction
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Lazy-Loaded Expandable Year Sections */}
      <div className="space-y-4">
        {yearSummaries.map((ys) => (
          <YearCalendarSection
            key={ys.year}
            yearSummary={ys}
            isExpanded={expandedYears.has(ys.year)}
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
    </div>
  );
};
