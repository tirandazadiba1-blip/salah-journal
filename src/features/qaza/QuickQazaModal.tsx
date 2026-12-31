import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  PRAYER_LABELS,
  PRAYER_TYPES,
  createEmptyPrayerCounts,
  sumPrayerCounts,
  type PrayerCounts,
  type PrayerType,
} from '../../domain/types';
import { useJournalOverview } from '../../hooks/useJournalData';
import { logQuickQaza, revertQazaTransaction } from '../../services/journalService';
import { useAppStore } from '../../state/useAppStore';

export const QuickQazaModal: React.FC = () => {
  const {
    quickQazaModalOpen,
    setQuickQazaModalOpen,
    enqueueCelebrations,
    pushToast,
  } = useAppStore();
  const { summary, transactions, todayKey } = useJournalOverview();

  const [counts, setCounts] = useState<PrayerCounts>(createEmptyPrayerCounts());
  const [note, setNote] = useState('');
  const [step, setStep] = useState<'select' | 'review' | 'done'>('select');
  const [saving, setSaving] = useState(false);
  const [lastSavedCount, setLastSavedCount] = useState(0);

  const totalSelected = useMemo(() => sumPrayerCounts(counts), [counts]);
  const recentActiveTx = useMemo(
    () => transactions.filter((t) => !t.revertedAt).slice(0, 3),
    [transactions]
  );

  if (!quickQazaModalOpen) return null;

  const adjustCount = (prayer: PrayerType, delta: number) => {
    const maxAvail = summary.outstandingByPrayer[prayer];
    setCounts((prev) => ({
      ...prev,
      [prayer]: Math.max(0, Math.min(maxAvail, prev[prayer] + delta)),
    }));
  };

  const setDirectCount = (prayer: PrayerType, raw: number) => {
    const maxAvail = summary.outstandingByPrayer[prayer];
    setCounts((prev) => ({
      ...prev,
      [prayer]: Math.max(0, Math.min(maxAvail, Math.floor(raw) || 0)),
    }));
  };

  const applyPreset = (perPrayer: number) => {
    const next = createEmptyPrayerCounts();
    for (const p of PRAYER_TYPES) {
      next[p] = Math.min(summary.outstandingByPrayer[p], perPrayer);
    }
    setCounts(next);
  };

  const handleClose = () => {
    setQuickQazaModalOpen(false);
    setStep('select');
    setCounts(createEmptyPrayerCounts());
    setNote('');
  };

  const handleConfirmSave = async () => {
    if (totalSelected === 0) return;
    setSaving(true);
    try {
      const { transaction, appliedCounts, newlyUnlocked } = await logQuickQaza(
        counts,
        { note, todayKey }
      );
      const total = sumPrayerCounts(appliedCounts);
      setLastSavedCount(total);
      setStep('done');

      if (transaction) {
        pushToast({
          title: `Logged ${total} Qaza prayer${total === 1 ? '' : 's'}`,
          description: 'Matched to your oldest outstanding historical calendar dots.',
        });
      }

      setTimeout(() => {
        setStep('select');
        setCounts(createEmptyPrayerCounts());
        setNote('');
        setQuickQazaModalOpen(false);
        if (newlyUnlocked.length > 0) {
          enqueueCelebrations(newlyUnlocked);
        }
      }, 900);
    } finally {
      setSaving(false);
    }
  };

  const handleUndoTx = async (txId: string) => {
    const { revertedCount } = await revertQazaTransaction(txId, todayKey);
    if (revertedCount > 0) {
      pushToast({
        title: `Reverted ${revertedCount} Qaza prayer${revertedCount === 1 ? '' : 's'}`,
        description: 'Historical calendar dots and balance restored safely.',
      });
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black/35 backdrop-blur-[2px] flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-qaza-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) handleClose();
        }}
      >
        <motion.div
          initial={{ scale: 0.95, y: 12 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.95, y: 12 }}
          className="journal-card w-full max-w-lg max-h-[90vh] overflow-y-auto p-5 sm:p-6"
        >
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <h2 id="quick-qaza-title" className="text-2xl sm:text-3xl font-bold leading-tight">
                Quick Qaza Log
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
                Completed Qaza prayers automatically fill your oldest outstanding calendar dots.
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close Quick Qaza dialog"
              className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {step === 'done' && (
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="py-10 text-center space-y-3"
            >
              <div className="w-16 h-16 rounded-full bg-[var(--status-done-soft)] text-[var(--status-done)] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <p className="font-journal text-3xl font-bold">
                Alhamdulillah! +{lastSavedCount} Logged
              </p>
              <p className="text-sm text-[var(--text-secondary)]">
                Your historical calendar and goal timeline have been updated.
              </p>
            </motion.div>
          )}

          {step === 'select' && (
            <div className="space-y-4">
              {summary.totalOutstanding === 0 ? (
                <div className="journal-card-soft p-5 text-center space-y-2">
                  <Sparkles className="w-7 h-7 text-[var(--accent-primary)] mx-auto" />
                  <p className="font-semibold">Your Qaza balance is currently 0</p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    You have no outstanding tracked Qaza prayers right now. You can edit any historical date directly in the Qaza Journal if needed.
                  </p>
                </div>
              ) : (
                <>
                  {/* Quick presets */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-[var(--text-muted)] mr-1">Quick fill:</span>
                    <button
                      type="button"
                      onClick={() => applyPreset(1)}
                      className="btn-ghost !min-h-[34px] !py-1 !px-3 text-xs"
                    >
                      +1 full day (5)
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPreset(2)}
                      className="btn-ghost !min-h-[34px] !py-1 !px-3 text-xs"
                    >
                      +2 full days (10)
                    </button>
                    <button
                      type="button"
                      onClick={() => setCounts(createEmptyPrayerCounts())}
                      className="btn-ghost !min-h-[34px] !py-1 !px-3 text-xs"
                    >
                      Clear
                    </button>
                  </div>

                  {/* Per-prayer steppers */}
                  <div className="space-y-2.5">
                    {PRAYER_TYPES.map((prayer) => {
                      const remaining = summary.outstandingByPrayer[prayer];
                      const val = counts[prayer];
                      return (
                        <div
                          key={prayer}
                          className="journal-card-soft px-3.5 py-2.5 flex items-center justify-between gap-3"
                        >
                          <div>
                            <p className="font-semibold text-sm">{PRAYER_LABELS[prayer]}</p>
                            <p className="text-[11px] text-[var(--text-muted)]">
                              {remaining.toLocaleString()} remaining
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => adjustCount(prayer, -1)}
                              disabled={val <= 0}
                              aria-label={`Decrease ${PRAYER_LABELS[prayer]}`}
                              className="w-10 h-10 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] flex items-center justify-center disabled:opacity-40 cursor-pointer"
                            >
                              <Minus className="w-4 h-4" />
                            </button>
                            <input
                              type="number"
                              min={0}
                              max={remaining}
                              aria-label={`${PRAYER_LABELS[prayer]} Qaza count`}
                              value={val}
                              onChange={(e) => setDirectCount(prayer, Number(e.target.value))}
                              className="journal-input !w-16 !min-h-[40px] !p-1 text-center font-rounded font-bold"
                            />
                            <button
                              type="button"
                              onClick={() => adjustCount(prayer, 1)}
                              disabled={val >= remaining}
                              aria-label={`Increase ${PRAYER_LABELS[prayer]}`}
                              className="w-10 h-10 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] flex items-center justify-center disabled:opacity-40 cursor-pointer"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div>
                    <label htmlFor="qaza-note" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                      Optional journal note
                    </label>
                    <input
                      id="qaza-note"
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="e.g., After Fajr & Maghrib"
                      className="journal-input !min-h-[40px] text-sm"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)]">
                    <div className="text-sm">
                      <span className="text-[var(--text-muted)]">Selected: </span>
                      <span className="font-rounded font-bold text-base text-[var(--accent-primary)]">
                        {totalSelected} prayer{totalSelected === 1 ? '' : 's'}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={totalSelected === 0}
                      onClick={() => setStep('review')}
                      className="btn-primary"
                    >
                      Review Entry
                    </button>
                  </div>
                </>
              )}

              {/* Recent undoable Qaza logs */}
              {recentActiveTx.length > 0 && (
                <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
                  <p className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                    Recent Qaza Logs (Undoable)
                  </p>
                  {recentActiveTx.map((tx) => (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between gap-2 text-xs bg-[var(--bg-surface-alt)] rounded-xl px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="font-medium truncate">
                          +{tx.totalCount} Qaza ({PRAYER_TYPES.filter((p) => tx.counts[p] > 0)
                            .map((p) => `${PRAYER_LABELS[p]} ${tx.counts[p]}`)
                            .join(', ')})
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          {tx.dateKey}
                          {tx.note ? ` · ${tx.note}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleUndoTx(tx.id)}
                        className="btn-ghost !min-h-[32px] !py-1 !px-2.5 text-xs shrink-0"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Undo
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {step === 'review' && (
            <div className="space-y-4">
              <div className="journal-card-soft p-4 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Review Before Saving
                </p>
                <div className="grid grid-cols-5 gap-2 text-center">
                  {PRAYER_TYPES.map((p) => (
                    <div key={p} className="bg-[var(--bg-surface)] rounded-xl p-2 border border-[var(--border-subtle)]">
                      <p className="text-[11px] text-[var(--text-muted)]">{PRAYER_LABELS[p]}</p>
                      <p className="font-rounded font-bold text-lg text-[var(--accent-primary)]">
                        {counts[p]}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="text-xs text-[var(--text-secondary)] space-y-1 pt-1">
                  <p>
                    Total to record: <strong>{totalSelected}</strong> Qaza prayer{totalSelected === 1 ? '' : 's'}
                  </p>
                  <p>
                    New estimated remaining balance:{' '}
                    <strong>
                      {Math.max(0, summary.totalOutstanding - totalSelected).toLocaleString()}
                    </strong>
                  </p>
                  {note.trim() && <p>Note: &ldquo;{note.trim()}&rdquo;</p>}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setStep('select')}
                  className="btn-ghost"
                >
                  Edit Counts
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleConfirmSave}
                  className="btn-primary"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {saving ? 'Saving…' : 'Confirm & Save Qaza'}
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
