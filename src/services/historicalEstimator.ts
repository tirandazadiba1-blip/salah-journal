import {
  PRAYER_TYPES,
  createEmptyPrayerCounts,
  sumPrayerCounts,
  type ExemptionPeriod,
  type PrayerCounts,
  type PrayerMonthRecord,
  type SlotCode,
} from '../domain/types';
import {
  enumerateMonthKeys,
  formatDateKey,
  getDaysInYearMonth,
  getTodayDateKey,
} from '../utils/dates';
import { isDateExempt } from './exemptionsEngine';
import { createMonthRecord, getSlotCode, recountMonth, setSlotCode } from './monthSlots';

export interface CompletedDateRange {
  id: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  label?: string;
}

export interface HistoricalEstimationInput {
  qazaStartDate: string; // YYYY-MM-DD
  todayDateKey?: string; // YYYY-MM-DD
  /**
   * 'estimated-missed': classify non-exempt, non-completed historical prayers as missed ('m')
   * 'unclassified': leave historical prayers neutral ('u') so user can classify gradually
   */
  baseClassification: 'estimated-missed' | 'unclassified';
  /** Percentage (0..100) of non-exempt historical prayers the user estimates they already prayed */
  estimatedAlreadyCompletedPercent: number;
  /** Explicit date ranges the user knows they completed regularly */
  knownCompletedRanges: CompletedDateRange[];
  /** Optional explicit per-prayer count of already-recovered Qaza prayers */
  knownAlreadyCompletedCounts?: PrayerCounts;
  /** Exemption periods (menstruation, postpartum, other) */
  exemptions: ExemptionPeriod[];
}

export interface HistoricalEstimatePreview {
  totalHistoricalDays: number;
  exemptDays: number;
  totalHistoricalSlots: number;
  exemptSlots: number;
  completedSlots: number;
  estimatedMissedSlots: number;
  unclassifiedSlots: number;
  estimatedMissedByPrayer: PrayerCounts;
}

function isDateInCompletedRanges(
  dateKey: string,
  ranges: CompletedDateRange[]
): boolean {
  for (const r of ranges) {
    if (r.startDate && r.endDate && dateKey >= r.startDate && dateKey <= r.endDate) {
      return true;
    }
  }
  return false;
}

/**
 * Generates compact month-packed PrayerMonthRecord[] from qazaStartDate through todayDateKey.
 * - Dates strictly before qazaStartDate in the first month are marked 'u' (unclassified).
 * - Today's slots are ALWAYS initialized to 'p' (pending) — never prematurely missed!
 * - Future dates within today's month are 'u'.
 * - Historical dates (qazaStartDate .. yesterday) respect exemptions, known completed ranges,
 *   estimated completion percentage (applied evenly/deterministically across remaining historical days),
 *   and optional known already-completed counts.
 */
export function buildHistoricalMonths(input: HistoricalEstimationInput): {
  months: PrayerMonthRecord[];
  preview: HistoricalEstimatePreview;
} {
  const todayKey = input.todayDateKey ?? getTodayDateKey();
  const startKey = input.qazaStartDate <= todayKey ? input.qazaStartDate : todayKey;
  const monthSpecs = enumerateMonthKeys(startKey, todayKey);

  let totalHistoricalDays = 0;
  let exemptDays = 0;

  const months: PrayerMonthRecord[] = monthSpecs.map(({ year, month }) => {
    const daysInMonth = getDaysInYearMonth(year, month);
    const chars = new Array<SlotCode>(daysInMonth * 5).fill('u');

    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey = formatDateKey(new Date(year, month - 1, day, 12, 0, 0, 0));
      const baseSlot = (day - 1) * 5;

      if (dateKey < startKey || dateKey > todayKey) {
        continue; // remains 'u'
      }

      if (dateKey === todayKey) {
        // Historical estimates NEVER auto-exempt today or future days!
        const exemptToday = isDateExempt(dateKey, input.exemptions, todayKey);
        for (let p = 0; p < 5; p++) {
          chars[baseSlot + p] = exemptToday ? 'x' : 'p';
        }
        continue;
      }

      // Historical day: startKey <= dateKey < todayKey
      totalHistoricalDays += 1;

      if (isDateExempt(dateKey, input.exemptions, todayKey)) {
        exemptDays += 1;
        for (let p = 0; p < 5; p++) {
          chars[baseSlot + p] = 'x';
        }
        continue;
      }

      if (isDateInCompletedRanges(dateKey, input.knownCompletedRanges)) {
        for (let p = 0; p < 5; p++) {
          chars[baseSlot + p] = 'd';
        }
        continue;
      }

      const defaultHist: SlotCode =
        input.baseClassification === 'estimated-missed' ? 'm' : 'u';
      for (let p = 0; p < 5; p++) {
        chars[baseSlot + p] = defaultHist;
      }
    }

    return {
      monthKey: `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`,
      year,
      month,
      daysInMonth,
      slots: chars.join(''),
      missedCounts: createEmptyPrayerCounts(),
      recoveredCounts: createEmptyPrayerCounts(),
      dailyDoneCounts: createEmptyPrayerCounts(),
      exemptCounts: createEmptyPrayerCounts(),
      unclassifiedCounts: createEmptyPrayerCounts(),
      updatedAt: new Date().toISOString(),
    };
  });

  // Collect all currently-'m' historical slots per prayer type to apply
  // estimatedAlreadyCompletedPercent evenly and fairly across all 5 prayers.
  if (input.baseClassification === 'estimated-missed') {
    const clampedPct = Math.max(0, Math.min(100, input.estimatedAlreadyCompletedPercent));
    if (clampedPct > 0) {
      const slotsByPrayer: Array<Array<{ monthIdx: number; slotIdx: number }>> = [
        [],
        [],
        [],
        [],
        [],
      ];

      for (let mi = 0; mi < months.length; mi++) {
        const m = months[mi]!;
        for (let si = 0; si < m.slots.length; si++) {
          if (m.slots[si] === 'm') {
            slotsByPrayer[si % 5]!.push({ monthIdx: mi, slotIdx: si });
          }
        }
      }

      const mutBuffers = new Map<number, string[]>();
      for (let pi = 0; pi < 5; pi++) {
        const list = slotsByPrayer[pi]!;
        const total = list.length;
        const slotsToMarkDone = Math.round((total * clampedPct) / 100);
        if (slotsToMarkDone <= 0 || total === 0) continue;

        let accumulator = 0;
        let marked = 0;
        for (let i = 0; i < total && marked < slotsToMarkDone; i++) {
          accumulator += slotsToMarkDone;
          if (accumulator >= total) {
            accumulator -= total;
            const target = list[i]!;
            let buf = mutBuffers.get(target.monthIdx);
            if (!buf) {
              buf = months[target.monthIdx]!.slots.split('');
              mutBuffers.set(target.monthIdx, buf);
            }
            buf[target.slotIdx] = 'd';
            marked += 1;
          }
        }
      }

      for (const [mi, buf] of mutBuffers.entries()) {
        months[mi]!.slots = buf.join('');
      }
    }

    // Apply explicit knownAlreadyCompletedCounts (e.g., user already made up 50 Fajr Qaza before installing app)
    if (input.knownAlreadyCompletedCounts) {
      const remainingToApply: PrayerCounts = {
        fajr: Math.max(0, Math.floor(input.knownAlreadyCompletedCounts.fajr || 0)),
        dhuhr: Math.max(0, Math.floor(input.knownAlreadyCompletedCounts.dhuhr || 0)),
        asr: Math.max(0, Math.floor(input.knownAlreadyCompletedCounts.asr || 0)),
        maghrib: Math.max(0, Math.floor(input.knownAlreadyCompletedCounts.maghrib || 0)),
        isha: Math.max(0, Math.floor(input.knownAlreadyCompletedCounts.isha || 0)),
      };

      if (sumPrayerCounts(remainingToApply) > 0) {
        for (let mi = 0; mi < months.length; mi++) {
          if (sumPrayerCounts(remainingToApply) === 0) break;
          const m = months[mi]!;
          let buf: string[] | null = null;
          for (let si = 0; si < m.slots.length; si++) {
            if (m.slots[si] !== 'm') continue;
            const prayer = PRAYER_TYPES[si % 5]!;
            if (remainingToApply[prayer] > 0) {
              if (!buf) buf = m.slots.split('');
              buf[si] = 'q';
              remainingToApply[prayer] -= 1;
            }
          }
          if (buf) {
            m.slots = buf.join('');
          }
        }
      }
    }
  }

  // Recount all months and compute preview
  const recounted = months.map((m) => recountMonth(m));
  const estimatedMissedByPrayer = createEmptyPrayerCounts();
  let exemptSlots = 0;
  let completedSlots = 0;
  let unclassifiedSlots = 0;

  for (const m of recounted) {
    for (const p of PRAYER_TYPES) {
      estimatedMissedByPrayer[p] += m.missedCounts[p];
    }
    exemptSlots += sumPrayerCounts(m.exemptCounts);
    completedSlots +=
      sumPrayerCounts(m.dailyDoneCounts) + sumPrayerCounts(m.recoveredCounts);
    unclassifiedSlots += sumPrayerCounts(m.unclassifiedCounts);
  }

  // Subtract out-of-range unclassified padding in first/last months for clean preview count
  const totalHistoricalSlots = totalHistoricalDays * 5;
  const estimatedMissedSlots = sumPrayerCounts(estimatedMissedByPrayer);
  const inRangeUnclassified = Math.max(
    0,
    totalHistoricalSlots - exemptSlots - completedSlots - estimatedMissedSlots
  );

  return {
    months: recounted,
    preview: {
      totalHistoricalDays,
      exemptDays,
      totalHistoricalSlots,
      exemptSlots,
      completedSlots,
      estimatedMissedSlots,
      unclassifiedSlots: inRangeUnclassified,
      estimatedMissedByPrayer,
    },
  };
}

export interface StartDateChangePreview {
  oldStartDate: string;
  newStartDate: string;
  previousOutstanding: number;
  newOutstanding: number;
  deltaOutstanding: number;
  preservedCompletedCount: number;
  updatedMonths: PrayerMonthRecord[];
  monthKeysToDelete: string[];
}

/**
 * Pure preview & calculator for changing the historical Qaza start date in Settings.
 * Always preserves existing completed ('d', 'q') records on or after the new start date.
 */
export function computeStartDateChange(
  existingMonths: PrayerMonthRecord[],
  oldStartDate: string,
  newStartDate: string,
  todayKey: string,
  exemptions: ExemptionPeriod[],
  fillEarlierPeriodAs: 'm' | 'u' = 'm'
): StartDateChangePreview {
  const safeNewStart = newStartDate <= todayKey ? newStartDate : todayKey;
  const existingMap = new Map(existingMonths.map((m) => [m.monthKey, m]));

  let previousOutstanding = 0;
  for (const m of existingMonths) {
    previousOutstanding += sumPrayerCounts(m.missedCounts);
  }

  const desiredMonthSpecs = enumerateMonthKeys(safeNewStart, todayKey);
  const desiredKeySet = new Set(desiredMonthSpecs.map((s) => s.monthKey));
  const monthKeysToDelete: string[] = [];

  for (const m of existingMonths) {
    if (!desiredKeySet.has(m.monthKey) && m.monthKey < safeNewStart.slice(0, 7)) {
      monthKeysToDelete.push(m.monthKey);
    }
  }

  const updatedMonths: PrayerMonthRecord[] = [];
  let newOutstanding = 0;
  let preservedCompletedCount = 0;

  for (const { monthKey, year, month } of desiredMonthSpecs) {
    let record = existingMap.get(monthKey) ?? createMonthRecord(year, month, 'u');
    const daysInMonth = record.daysInMonth;

    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey = formatDateKey(new Date(year, month - 1, day, 12, 0, 0, 0));

      for (const prayer of PRAYER_TYPES) {
        const current = getSlotCode(record, day, prayer);

        if (dateKey < safeNewStart) {
          // Date is now before the new start date: clear outstanding 'm' to 'u'
          if (current === 'm' || current === 'x') {
            record = setSlotCode(record, day, prayer, 'u');
          }
        } else if (dateKey < oldStartDate && dateKey < todayKey) {
          // Newly added earlier historical date: preserve 'd'/'q' if present; otherwise fill
          if (current === 'd' || current === 'q') {
            preservedCompletedCount += 1;
          } else if (isDateExempt(dateKey, exemptions)) {
            record = setSlotCode(record, day, prayer, 'x');
          } else {
            record = setSlotCode(record, day, prayer, fillEarlierPeriodAs);
          }
        } else {
          // Inside existing range: preserve all completed records
          if (current === 'd' || current === 'q') {
            preservedCompletedCount += 1;
          }
        }
      }
    }

    updatedMonths.push(record);
    newOutstanding += sumPrayerCounts(record.missedCounts);
  }

  return {
    oldStartDate,
    newStartDate: safeNewStart,
    previousOutstanding,
    newOutstanding,
    deltaOutstanding: newOutstanding - previousOutstanding,
    preservedCompletedCount,
    updatedMonths,
    monthKeysToDelete,
  };
}
