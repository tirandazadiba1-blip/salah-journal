import React, { useState } from 'react';
import {
  ArrowRight,
  BookmarkCheck,
  BookmarkPlus,
  CheckCircle2,
  ExternalLink,
  Heart,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  Vibrate,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { DailyAdhkarRoutineItem, VerifiedAdhkarItem } from '../../domain/types';

interface AdhkarReadingSheetProps {
  item: VerifiedAdhkarItem | null;
  count: number;
  isFavorite: boolean;
  routineItem?: DailyAdhkarRoutineItem | null;
  hasNext: boolean;
  onClose: () => void;
  onIncrement: () => void;
  onUndo: () => void;
  onToggleCompleteAll: () => void;
  onToggleFavorite: () => void;
  onToggleRoutine?: () => void;
  onNext: () => void;
}

const ARABIC_SIZES = [
  { label: 'S', className: 'text-xl sm:text-2xl' },
  { label: 'M', className: 'text-2xl sm:text-3xl' },
  { label: 'L', className: 'text-3xl sm:text-4xl' },
  { label: 'XL', className: 'text-4xl sm:text-5xl' },
];

/**
 * Elegant bottom sheet on mobile and spacious dialog on iPad/desktop.
 * Keeps the reading content scrollable while pinning the tap-to-count footer so
 * the counter is ALWAYS reachable without scrolling away.
 */
export const AdhkarReadingSheet: React.FC<AdhkarReadingSheetProps> = ({
  item,
  count,
  isFavorite,
  routineItem,
  hasNext,
  onClose,
  onIncrement,
  onUndo,
  onToggleCompleteAll,
  onToggleFavorite,
  onToggleRoutine,
  onNext,
}) => {
  const [arabicSizeIdx, setArabicSizeIdx] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('sj_arabic_size'));
      return Number.isFinite(saved) && saved >= 0 && saved < ARABIC_SIZES.length ? saved : 1;
    } catch {
      return 1;
    }
  });

  const [hapticEnabled, setHapticEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('sj_haptics') !== 'off';
    } catch {
      return true;
    }
  });

  if (!item) return null;

  const effectiveTarget = Math.max(1, routineItem?.personalTargetCount ?? item.prescribedCount);
  const hasPersonalGoal =
    typeof routineItem?.personalTargetCount === 'number' &&
    routineItem.personalTargetCount > 0;
  const completed = count >= effectiveTarget;
  const pct = Math.min(100, Math.round((count / effectiveTarget) * 100));

  const prescribedLabel = item.hasPrescribedMultiple
    ? `Prescribed: ${item.prescribedCount}×`
    : item.hasPrescribedCount === false
      ? 'No fixed count prescribed'
      : '1× per narration';

  const changeArabicSize = (delta: number) => {
    setArabicSizeIdx((prev) => {
      const next = Math.max(0, Math.min(ARABIC_SIZES.length - 1, prev + delta));
      try {
        localStorage.setItem('sj_arabic_size', String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const toggleHaptics = () => {
    setHapticEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('sj_haptics', next ? 'on' : 'off');
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const handleCountTap = () => {
    if (hapticEnabled && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(12);
      } catch {
        // Ignore unsupported vibration
      }
    }
    onIncrement();
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="adhkar-sheet-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <motion.div
          initial={{ y: 28, opacity: 0.85 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 28, opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="journal-card w-full sm:max-w-2xl max-h-[92vh] sm:max-h-[88vh] rounded-b-none sm:rounded-b-[1.25rem] flex flex-col overflow-hidden safe-bottom"
        >
          {/* Pinned Header */}
          <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-start justify-between gap-3 shrink-0 bg-[var(--bg-surface)]">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 id="adhkar-sheet-title" className="text-xl sm:text-2xl font-bold leading-snug">
                  {item.title}
                </h2>
                {completed && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[var(--status-done-soft)] text-[var(--status-done)]">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Completed
                  </span>
                )}
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">{item.contextNote}</p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {onToggleRoutine && (
                <button
                  type="button"
                  onClick={onToggleRoutine}
                  aria-label={
                    routineItem ? 'Remove from My Daily Adhkar' : 'Add to My Daily Adhkar'
                  }
                  aria-pressed={Boolean(routineItem)}
                  className={`h-9 px-2.5 rounded-xl border text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                    routineItem
                      ? 'bg-[var(--status-done-soft)] border-[var(--status-done)]/40 text-[var(--status-done)]'
                      : 'bg-[var(--bg-surface-alt)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]'
                  }`}
                >
                  {routineItem ? (
                    <>
                      <BookmarkCheck className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">In Routine</span>
                    </>
                  ) : (
                    <>
                      <BookmarkPlus className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Add to Daily</span>
                    </>
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={onToggleFavorite}
                aria-label={isFavorite ? 'Remove from favourites' : 'Add to favourites'}
                aria-pressed={isFavorite}
                className={`w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer ${
                  isFavorite
                    ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                    : 'bg-[var(--bg-surface-alt)] border-[var(--border-subtle)] text-[var(--text-muted)]'
                }`}
              >
                <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Adhkar reading view"
                className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Scrollable Reading Content (Arabic + Transliteration + Translation + Verified Source) */}
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
            {/* Arabic Text Size & Haptics Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="inline-flex items-center gap-1.5 bg-[var(--bg-surface-alt)] rounded-xl p-1 border border-[var(--border-subtle)]">
                <span className="px-2 text-[var(--text-muted)] font-medium">Arabic Size</span>
                <button
                  type="button"
                  disabled={arabicSizeIdx === 0}
                  onClick={() => changeArabicSize(-1)}
                  aria-label="Decrease Arabic font size"
                  className="w-7 h-7 rounded-lg bg-[var(--bg-surface)] font-bold disabled:opacity-40 cursor-pointer"
                >
                  A−
                </button>
                <span className="w-6 text-center font-rounded font-bold text-[var(--accent-primary)]">
                  {ARABIC_SIZES[arabicSizeIdx]!.label}
                </span>
                <button
                  type="button"
                  disabled={arabicSizeIdx === ARABIC_SIZES.length - 1}
                  onClick={() => changeArabicSize(1)}
                  aria-label="Increase Arabic font size"
                  className="w-7 h-7 rounded-lg bg-[var(--bg-surface)] font-bold disabled:opacity-40 cursor-pointer"
                >
                  A+
                </button>
              </div>

              <button
                type="button"
                onClick={toggleHaptics}
                aria-pressed={hapticEnabled}
                className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                  hapticEnabled
                    ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)]/40 text-[var(--accent-primary)]'
                    : 'bg-[var(--bg-surface-alt)] border-[var(--border-subtle)] text-[var(--text-muted)]'
                }`}
              >
                <Vibrate className="w-3.5 h-3.5" />
                Haptic {hapticEnabled ? 'On' : 'Off'}
              </button>
            </div>

            {/* Complete Verified Arabic Text */}
            <div className="rounded-2xl bg-[var(--bg-surface-alt)]/75 border border-[var(--border-subtle)] p-4 sm:p-6">
              <p
                dir="rtl"
                lang="ar"
                className={`font-arabic text-right text-[var(--text-primary)] whitespace-pre-line ${ARABIC_SIZES[arabicSizeIdx]!.className}`}
              >
                {item.arabic}
              </p>
            </div>

            {/* Transliteration & Translation together in the same view */}
            <div className="space-y-2.5 text-sm">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1">
                  Transliteration
                </p>
                <p className="italic text-[var(--text-secondary)] leading-relaxed">
                  {item.transliteration}
                </p>
              </div>

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1">
                  English Translation
                </p>
                <p className="text-[var(--text-primary)] leading-relaxed">
                  &ldquo;{item.translation}&rdquo;
                </p>
              </div>
            </div>

            {/* Strictly Verified Source & Prescribed vs Personal Goal Badges */}
            <div className="flex flex-wrap items-center gap-2 text-xs pt-1">
              <a
                href={item.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)] font-semibold hover:underline"
              >
                <span>
                  {item.sourceCollection} {item.referenceNumber}
                </span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              {item.quranReference && item.sourceCollection !== 'The Quran' && (
                <span className="px-2.5 py-1 rounded-full bg-[var(--bg-surface-alt)] text-[var(--text-secondary)] font-medium">
                  {item.quranReference}
                </span>
              )}
              <span className="px-2.5 py-1 rounded-full bg-[var(--bg-surface-alt)] text-[var(--text-muted)]">
                {prescribedLabel}
              </span>
              {hasPersonalGoal && (
                <span className="px-2.5 py-1 rounded-full bg-[var(--accent-warm-soft)] text-[var(--text-primary)] font-medium">
                  Personal goal: {routineItem!.personalTargetCount}× (custom)
                </span>
              )}
            </div>
          </div>

          {/* Pinned Counter Footer */}
          <div className="px-5 py-3.5 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] shrink-0 space-y-2.5">
            <div className="h-1.5 rounded-full bg-[var(--bg-surface-alt)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-200"
                style={{ width: `${pct}%` }}
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={count <= 0}
                  onClick={onUndo}
                  aria-label="Undo one repetition"
                  className="w-11 h-11 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] flex items-center justify-center disabled:opacity-35 cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onToggleCompleteAll}
                  aria-label={completed ? 'Reset count' : 'Mark all repetitions completed'}
                  title={completed ? 'Reset count' : 'Mark completed'}
                  className="w-11 h-11 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--accent-primary)] cursor-pointer"
                >
                  {completed ? <RotateCcw className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                </button>
              </div>

              <button
                type="button"
                onClick={handleCountTap}
                className={`btn-primary flex-1 max-w-xs !min-h-[50px] text-sm sm:text-base font-rounded ${
                  completed ? '!bg-[var(--status-done)]' : ''
                }`}
              >
                {completed ? <Sparkles className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                <span>
                  {completed
                    ? `Completed (${count}/${effectiveTarget})`
                    : `Tap to Count · ${count} / ${effectiveTarget}`}
                </span>
              </button>

              {hasNext && (
                <button
                  type="button"
                  onClick={onNext}
                  className="btn-secondary !min-h-[46px] !px-3.5 text-xs shrink-0"
                >
                  Next <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
