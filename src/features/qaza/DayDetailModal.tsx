import React from 'react';
import { Check, CheckCheck, ShieldOff, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  PRAYER_LABELS,
  PRAYER_TYPES,
  type PrayerType,
  type SlotCode,
} from '../../domain/types';
import { useExemptions, useMonthRecord } from '../../hooks/useJournalData';
import { classifyDateExemption } from '../../services/exemptionsEngine';
import { setHistoricalSlotStatus } from '../../services/journalService';
import { getDaySlotCodes } from '../../services/monthSlots';
import { useAppStore } from '../../state/useAppStore';
import {
  formatReadableDate,
  getDayOfDateKey,
  getMonthKeyFromDateKey,
  getTodayDateKey,
} from '../../utils/dates';

interface DayDetailModalProps {
  dateKey: string | null;
  onClose: () => void;
}

const SLOT_OPTIONS: Array<{
  code: SlotCode;
  label: string;
  dotClass: string;
}> = [
  { code: 'q', label: 'Recovered Qaza', dotClass: 'qaza-dot qaza-dot-recovered' },
  { code: 'm', label: 'Outstanding Qaza', dotClass: 'qaza-dot qaza-dot-missed' },
  { code: 'd', label: 'Prayed on Time', dotClass: 'qaza-dot qaza-dot-daily' },
  { code: 'x', label: 'Exempt', dotClass: 'qaza-dot qaza-dot-exempt' },
  { code: 'u', label: 'Unclassified', dotClass: 'qaza-dot qaza-dot-unclassified' },
];

export const DayDetailModal: React.FC<DayDetailModalProps> = ({
  dateKey,
  onClose,
}) => {
  const monthRec = useMonthRecord(dateKey ? getMonthKeyFromDateKey(dateKey) : null);
  const exemptions = useExemptions();
  const { enqueueCelebrations, pushToast } = useAppStore();
  const todayKey = getTodayDateKey();

  if (!dateKey) return null;

  const exemptionSource = classifyDateExemption(dateKey, exemptions, todayKey);

  const dayNum = getDayOfDateKey(dateKey);
  const codes: Record<PrayerType, SlotCode> = monthRec
    ? getDaySlotCodes(monthRec, dayNum)
    : { fajr: 'u', dhuhr: 'u', asr: 'u', maghrib: 'u', isha: 'u' };

  const handleSetSlot = async (prayer: PrayerType, code: SlotCode) => {
    const { newlyUnlocked } = await setHistoricalSlotStatus(
      dateKey,
      prayer,
      code,
      todayKey
    );
    if (newlyUnlocked.length > 0) {
      enqueueCelebrations(newlyUnlocked);
    }
  };

  const handleMarkWholeDay = async (targetCode: SlotCode, label: string) => {
    for (const p of PRAYER_TYPES) {
      const { newlyUnlocked } = await setHistoricalSlotStatus(
        dateKey,
        p,
        targetCode,
        todayKey
      );
      if (newlyUnlocked.length > 0) enqueueCelebrations(newlyUnlocked);
    }
    pushToast({ title: `Updated ${dateKey}`, description: `All 5 prayers marked ${label}.` });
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
        aria-labelledby="day-detail-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <motion.div
          initial={{ scale: 0.95, y: 12 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.95, y: 12 }}
          className="journal-card w-full max-w-lg max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
                Historical Day Details
              </p>
              <h2 id="day-detail-title" className="text-2xl sm:text-3xl font-bold mt-0.5">
                {formatReadableDate(dateKey)}
              </h2>
              {exemptionSource && (
                <span
                  className={`inline-block mt-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                    exemptionSource === 'estimated'
                      ? 'bg-[var(--accent-warm-soft)] text-[var(--accent-warm)]'
                      : 'bg-[var(--status-exempt-soft)] text-[var(--status-exempt)]'
                  }`}
                >
                  {exemptionSource === 'estimated'
                    ? 'Estimated historical menstrual exemption — adjust any prayer below'
                    : 'Confirmed user-entered exemption'}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close day details"
              className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Bulk Day Actions */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleMarkWholeDay('q', 'Recovered Qaza')}
              className="btn-secondary !min-h-[38px] !py-1.5 !px-3 text-xs"
            >
              <CheckCheck className="w-3.5 h-3.5" /> Mark Day Recovered Qaza
            </button>
            <button
              type="button"
              onClick={() => handleMarkWholeDay('x', 'Exempt')}
              className="btn-ghost !min-h-[38px] !py-1.5 !px-3 text-xs"
            >
              <ShieldOff className="w-3.5 h-3.5" /> Mark Day Exempt
            </button>
          </div>

          {/* Individual Prayers */}
          <div className="space-y-3">
            {PRAYER_TYPES.map((prayer) => {
              const current = codes[prayer];
              return (
                <div
                  key={prayer}
                  className="journal-card-soft p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm">{PRAYER_LABELS[prayer]}</span>
                    <span className="text-xs text-[var(--text-muted)]">
                      {SLOT_OPTIONS.find((o) => o.code === current)?.label ?? 'Pending'}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {SLOT_OPTIONS.map((opt) => {
                      const active = current === opt.code;
                      return (
                        <button
                          key={opt.code}
                          type="button"
                          onClick={() => handleSetSlot(prayer, opt.code)}
                          aria-pressed={active}
                          className={`min-h-[34px] px-2.5 py-1 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] border-[var(--accent-primary)]'
                              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          {active ? (
                            <Check className="w-3 h-3" />
                          ) : (
                            <span className={opt.dotClass} />
                          )}
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-end pt-2 border-t border-[var(--border-subtle)]">
            <button type="button" onClick={onClose} className="btn-primary">
              Done
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
