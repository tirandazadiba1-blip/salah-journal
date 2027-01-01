import React, { useMemo } from 'react';
import { CheckCircle2, ChevronDown, ChevronRight } from 'lucide-react';
import {
  PRAYER_TYPES,
  sumPrayerCounts,
  type PrayerMonthRecord,
  type SlotCode,
  type YearSummary,
} from '../../domain/types';
import { useExemptions, useYearMonths } from '../../hooks/useJournalData';
import { classifyDateExemption } from '../../services/exemptionsEngine';
import { getDaySlotCodes } from '../../services/monthSlots';
import {
  formatDateKey,
  formatMonthShortName,
  getDaysInYearMonth,
  getFirstWeekdayOfMonth,
} from '../../utils/dates';

interface YearCalendarSectionProps {
  yearSummary: YearSummary;
  isExpanded: boolean;
  onToggle: () => void;
  onSelectDate: (dateKey: string) => void;
  qazaStartDate: string;
  todayKey: string;
}

const MiniMonthCard: React.FC<{
  year: number;
  month: number;
  record: PrayerMonthRecord | undefined;
  exemptions: import('../../domain/types').ExemptionPeriod[];
  qazaStartDate: string;
  todayKey: string;
  onSelectDate: (dateKey: string) => void;
}> = React.memo(({ year, month, record, exemptions, qazaStartDate, todayKey, onSelectDate }) => {
  const daysInMonth = getDaysInYearMonth(year, month);
  const firstWeekday = getFirstWeekdayOfMonth(year, month);

  const monthMissed = record ? sumPrayerCounts(record.missedCounts) : 0;
  const monthRecovered = record ? sumPrayerCounts(record.recoveredCounts) : 0;
  const isMonthCleared = monthMissed === 0 && monthRecovered > 0;

  const dotClass = (code: SlotCode, isEstimatedExempt: boolean) => {
    switch (code) {
      case 'm':
        return 'qaza-dot qaza-dot-missed';
      case 'q':
        return 'qaza-dot qaza-dot-recovered';
      case 'd':
        return 'qaza-dot qaza-dot-daily';
      case 'x':
        return isEstimatedExempt
          ? 'qaza-dot qaza-dot-exempt-estimated'
          : 'qaza-dot qaza-dot-exempt';
      case 'p':
        return 'qaza-dot qaza-dot-pending';
      case 'u':
      default:
        return 'qaza-dot qaza-dot-unclassified';
    }
  };

  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 flex flex-col">
      <div className="flex items-center justify-between gap-1 mb-1 pb-1 border-b border-[var(--border-subtle)]">
        <span className="font-journal text-base font-bold leading-none">
          {formatMonthShortName(month)}
        </span>
        <div className="text-[10px] font-rounded">
          {isMonthCleared ? (
            <span className="inline-flex items-center gap-0.5 text-[var(--status-done)] font-semibold">
              <CheckCircle2 className="w-2.5 h-2.5" /> Done
            </span>
          ) : (
            <span className="text-[var(--text-muted)]">
              {monthMissed > 0 ? `${monthMissed} left` : monthRecovered > 0 ? `${monthRecovered}` : '—'}
            </span>
          )}
        </div>
      </div>

      {/* Compact weekday labels */}
      <div className="grid grid-cols-7 text-center text-[8px] text-[var(--text-muted)] mb-0.5">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
          <span key={i}>{d}</span>
        ))}
      </div>

      {/* Compact day cells with 5 clearly visible dots (3 top + 2 bottom) */}
      <div className="grid grid-cols-7 gap-[1px]">
        {Array.from({ length: firstWeekday }).map((_, i) => (
          <div key={`pad-${i}`} className="h-[26px]" />
        ))}

        {Array.from({ length: daysInMonth }).map((_, idx) => {
          const day = idx + 1;
          const dateKey = formatDateKey(new Date(year, month - 1, day, 12, 0, 0, 0));
          const outOfRange = dateKey < qazaStartDate || dateKey > todayKey;

          if (outOfRange) {
            return (
              <div
                key={day}
                className="h-[26px] rounded flex flex-col items-center justify-center opacity-20 select-none"
              >
                <span className="text-[8px] font-rounded leading-none">{day}</span>
              </div>
            );
          }

          const codes = record
            ? getDaySlotCodes(record, day)
            : {
                fajr: 'u' as SlotCode,
                dhuhr: 'u' as SlotCode,
                asr: 'u' as SlotCode,
                maghrib: 'u' as SlotCode,
                isha: 'u' as SlotCode,
              };

          const hasMissed =
            codes.fajr === 'm' ||
            codes.dhuhr === 'm' ||
            codes.asr === 'm' ||
            codes.maghrib === 'm' ||
            codes.isha === 'm';

          const isEstimatedExempt =
            classifyDateExemption(dateKey, exemptions, todayKey) === 'estimated';

          return (
            <button
              key={day}
              type="button"
              onClick={() => onSelectDate(dateKey)}
              aria-label={`Inspect ${dateKey}${isEstimatedExempt ? ' (estimated menstrual exemption)' : ''}`}
              className={`h-[26px] rounded flex flex-col items-center justify-center gap-[1px] transition-colors cursor-pointer ${
                hasMissed
                  ? 'hover:bg-[var(--status-missed-soft)]'
                  : 'hover:bg-[var(--accent-soft)]'
              }`}
            >
              <span className="text-[8px] font-rounded font-semibold leading-none text-[var(--text-secondary)]">
                {day}
              </span>
              <span className="flex flex-col items-center gap-[1px]">
                <span className="flex items-center gap-[1px]">
                  {PRAYER_TYPES.slice(0, 3).map((p) => (
                    <span
                      key={p}
                      className={`${dotClass(codes[p], isEstimatedExempt)} !w-[4.5px] !h-[4.5px]`}
                    />
                  ))}
                </span>
                <span className="flex items-center gap-[1px]">
                  {PRAYER_TYPES.slice(3, 5).map((p) => (
                    <span
                      key={p}
                      className={`${dotClass(codes[p], isEstimatedExempt)} !w-[4.5px] !h-[4.5px]`}
                    />
                  ))}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
});

MiniMonthCard.displayName = 'MiniMonthCard';

export const YearCalendarSection: React.FC<YearCalendarSectionProps> = ({
  yearSummary,
  isExpanded,
  onToggle,
  onSelectDate,
  qazaStartDate,
  todayKey,
}) => {
  const yearMonths = useYearMonths(isExpanded ? yearSummary.year : null);
  const exemptions = useExemptions();

  const monthByNum = useMemo(
    () => new Map(yearMonths.map((m) => [m.month, m])),
    [yearMonths]
  );

  const isYearCleared = yearSummary.outstanding === 0 && yearSummary.recovered > 0;

  return (
    <section className="journal-card overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isExpanded}
        className="w-full px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-left hover:bg-[var(--bg-hover)]/45 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
            {isExpanded ? (
              <ChevronDown className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl sm:text-2xl font-bold leading-none">
                {yearSummary.year}
              </h2>
              {isYearCleared && (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[var(--status-done-soft)] text-[var(--status-done)]">
                  <CheckCircle2 className="w-3 h-3" /> Cleared
                </span>
              )}
            </div>
            <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
              {yearSummary.recovered.toLocaleString()} recovered ·{' '}
              {yearSummary.outstanding.toLocaleString()} remaining ·{' '}
              {yearSummary.exempt.toLocaleString()} exempt
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 sm:min-w-[190px]">
          <div className="flex-1">
            <div className="flex justify-between text-[11px] mb-0.5">
              <span className="text-[var(--text-muted)]">Qaza cleared</span>
              <span className="font-rounded font-bold text-[var(--accent-primary)]">
                {yearSummary.completionPercent}%
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-[var(--bg-surface-alt)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
                style={{ width: `${Math.min(100, yearSummary.completionPercent)}%` }}
              />
            </div>
          </div>
        </div>
      </button>

      {isExpanded && (
        <div className="p-2.5 sm:p-3 border-t border-[var(--border-subtle)] bg-[var(--bg-surface-alt)]/35">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
            {Array.from({ length: 12 }, (_, i) => i + 1).map((monthNum) => (
              <MiniMonthCard
                key={monthNum}
                year={yearSummary.year}
                month={monthNum}
                record={monthByNum.get(monthNum)}
                exemptions={exemptions}
                qazaStartDate={qazaStartDate}
                todayKey={todayKey}
                onSelectDate={onSelectDate}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
