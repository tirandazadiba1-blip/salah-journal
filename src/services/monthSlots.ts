import {
  PRAYER_TYPES,
  createEmptyPrayerCounts,
  sumPrayerCounts,
  type DailyPrayerStatus,
  type PrayerCounts,
  type PrayerMonthRecord,
  type PrayerType,
  type QazaSummary,
  type SlotCode,
  type YearSummary,
} from '../domain/types';
import { formatMonthKey, getDaysInYearMonth } from '../utils/dates';

export function getPrayerIndex(prayer: PrayerType): number {
  return PRAYER_TYPES.indexOf(prayer);
}

export function getSlotIndex(day: number, prayer: PrayerType): number {
  return (day - 1) * 5 + getPrayerIndex(prayer);
}

export function getSlotCode(
  month: PrayerMonthRecord,
  day: number,
  prayer: PrayerType
): SlotCode {
  if (day < 1 || day > month.daysInMonth) return 'u';
  const ch = month.slots[getSlotIndex(day, prayer)] as SlotCode | undefined;
  return ch ?? 'u';
}

export function getDaySlotCodes(
  month: PrayerMonthRecord,
  day: number
): Record<PrayerType, SlotCode> {
  const base = (day - 1) * 5;
  return {
    fajr: (month.slots[base] as SlotCode) ?? 'u',
    dhuhr: (month.slots[base + 1] as SlotCode) ?? 'u',
    asr: (month.slots[base + 2] as SlotCode) ?? 'u',
    maghrib: (month.slots[base + 3] as SlotCode) ?? 'u',
    isha: (month.slots[base + 4] as SlotCode) ?? 'u',
  };
}

export function slotCodeToDailyStatus(code: SlotCode): DailyPrayerStatus {
  switch (code) {
    case 'd':
    case 'q':
      return 'completed';
    case 'm':
      return 'missed';
    case 'x':
      return 'exempt';
    case 'p':
    case 'u':
    default:
      return 'pending';
  }
}

export function dailyStatusToSlotCode(status: DailyPrayerStatus): SlotCode {
  switch (status) {
    case 'completed':
      return 'd';
    case 'missed':
      return 'm';
    case 'exempt':
      return 'x';
    case 'pending':
    default:
      return 'p';
  }
}

export function recountMonth(month: PrayerMonthRecord): PrayerMonthRecord {
  const missedCounts = createEmptyPrayerCounts();
  const recoveredCounts = createEmptyPrayerCounts();
  const dailyDoneCounts = createEmptyPrayerCounts();
  const exemptCounts = createEmptyPrayerCounts();
  const unclassifiedCounts = createEmptyPrayerCounts();

  const slots = month.slots;
  const totalSlots = month.daysInMonth * 5;

  for (let i = 0; i < totalSlots; i++) {
    const prayer = PRAYER_TYPES[i % 5]!;
    const code = slots[i] as SlotCode;
    switch (code) {
      case 'm':
        missedCounts[prayer] += 1;
        break;
      case 'q':
        recoveredCounts[prayer] += 1;
        break;
      case 'd':
        dailyDoneCounts[prayer] += 1;
        break;
      case 'x':
        exemptCounts[prayer] += 1;
        break;
      case 'u':
        unclassifiedCounts[prayer] += 1;
        break;
      case 'p':
      default:
        break;
    }
  }

  return {
    ...month,
    missedCounts,
    recoveredCounts,
    dailyDoneCounts,
    exemptCounts,
    unclassifiedCounts,
    updatedAt: new Date().toISOString(),
  };
}

export function createMonthRecord(
  year: number,
  month: number,
  defaultCode: SlotCode = 'u'
): PrayerMonthRecord {
  const daysInMonth = getDaysInYearMonth(year, month);
  const slots = defaultCode.repeat(daysInMonth * 5);
  const base: PrayerMonthRecord = {
    monthKey: formatMonthKey(year, month),
    year,
    month,
    daysInMonth,
    slots,
    missedCounts: createEmptyPrayerCounts(),
    recoveredCounts: createEmptyPrayerCounts(),
    dailyDoneCounts: createEmptyPrayerCounts(),
    exemptCounts: createEmptyPrayerCounts(),
    unclassifiedCounts: createEmptyPrayerCounts(),
    updatedAt: new Date().toISOString(),
  };
  return recountMonth(base);
}

export function setSlotCode(
  month: PrayerMonthRecord,
  day: number,
  prayer: PrayerType,
  newCode: SlotCode
): PrayerMonthRecord {
  if (day < 1 || day > month.daysInMonth) return month;
  const idx = getSlotIndex(day, prayer);
  if (month.slots[idx] === newCode) return month;
  const updatedSlots =
    month.slots.slice(0, idx) + newCode + month.slots.slice(idx + 1);
  return recountMonth({
    ...month,
    slots: updatedSlots,
  });
}

function addIntoCounts(target: PrayerCounts, source: PrayerCounts): void {
  target.fajr += source.fajr;
  target.dhuhr += source.dhuhr;
  target.asr += source.asr;
  target.maghrib += source.maghrib;
  target.isha += source.isha;
}

export function computeQazaSummary(months: PrayerMonthRecord[]): QazaSummary {
  const outstandingByPrayer = createEmptyPrayerCounts();
  const recoveredByPrayer = createEmptyPrayerCounts();
  const dailyDoneByPrayer = createEmptyPrayerCounts();
  const exemptByPrayer = createEmptyPrayerCounts();
  const unclassifiedByPrayer = createEmptyPrayerCounts();

  let clearedMonthsCount = 0;
  let remainingFullDays = 0;
  let completedFullDays = 0;
  const yearStats = new Map<number, { missed: number; recovered: number }>();

  for (const m of months) {
    addIntoCounts(outstandingByPrayer, m.missedCounts);
    addIntoCounts(recoveredByPrayer, m.recoveredCounts);
    addIntoCounts(dailyDoneByPrayer, m.dailyDoneCounts);
    addIntoCounts(exemptByPrayer, m.exemptCounts);
    addIntoCounts(unclassifiedByPrayer, m.unclassifiedCounts);

    // Exact date-based countdown:
    // - A date counts toward remainingFullDays iff it has >= 1 outstanding Qaza ('m') slot.
    //   Fully exempt days ('x') have 0 'm' slots and are NEVER included.
    // - A date counts toward completedFullDays iff it has 0 'm' slots AND >= 1 recovered Qaza ('q') slot.
    const slots = m.slots;
    for (let day = 0; day < m.daysInMonth; day++) {
      const base = day * 5;
      let hasMissed = false;
      let hasRecovered = false;
      for (let p = 0; p < 5; p++) {
        const ch = slots[base + p];
        if (ch === 'm') hasMissed = true;
        else if (ch === 'q') hasRecovered = true;
      }
      if (hasMissed) {
        remainingFullDays += 1;
      } else if (hasRecovered) {
        completedFullDays += 1;
      }
    }

    const mMissed = sumPrayerCounts(m.missedCounts);
    const mRecovered = sumPrayerCounts(m.recoveredCounts);

    if (mMissed === 0 && mRecovered > 0) {
      clearedMonthsCount += 1;
    }

    const existing = yearStats.get(m.year) ?? { missed: 0, recovered: 0 };
    existing.missed += mMissed;
    existing.recovered += mRecovered;
    yearStats.set(m.year, existing);
  }

  let clearedYearsCount = 0;
  for (const stat of yearStats.values()) {
    if (stat.missed === 0 && stat.recovered > 0) {
      clearedYearsCount += 1;
    }
  }

  const totalOutstanding = sumPrayerCounts(outstandingByPrayer);
  const totalRecovered = sumPrayerCounts(recoveredByPrayer);
  const totalDailyDone = sumPrayerCounts(dailyDoneByPrayer);
  const totalExempt = sumPrayerCounts(exemptByPrayer);
  const totalUnclassified = sumPrayerCounts(unclassifiedByPrayer);
  const totalTrackedHistorical = totalOutstanding + totalRecovered;

  // Partial progress: how many prayers on remaining dates are already cleared (recovered/done/exempt)
  const partialProgressPrayers = Math.max(
    0,
    remainingFullDays * 5 - totalOutstanding
  );

  const completionPercent =
    totalTrackedHistorical === 0
      ? totalDailyDone > 0
        ? 100
        : 0
      : Math.round((totalRecovered / totalTrackedHistorical) * 1000) / 10;

  return {
    outstandingByPrayer,
    recoveredByPrayer,
    dailyDoneByPrayer,
    exemptByPrayer,
    unclassifiedByPrayer,
    totalOutstanding,
    totalRecovered,
    remainingFullDays,
    completedFullDays,
    partialProgressPrayers,
    totalDailyDone,
    totalExempt,
    totalUnclassified,
    totalTrackedHistorical,
    completionPercent,
    clearedMonthsCount,
    clearedYearsCount,
  };
}

export function computeYearSummaries(months: PrayerMonthRecord[]): YearSummary[] {
  const byYear = new Map<number, YearSummary>();

  for (const m of months) {
    let ys = byYear.get(m.year);
    if (!ys) {
      ys = {
        year: m.year,
        outstanding: 0,
        recovered: 0,
        dailyDone: 0,
        exempt: 0,
        unclassified: 0,
        completionPercent: 0,
        monthsPresent: [],
      };
      byYear.set(m.year, ys);
    }

    ys.outstanding += sumPrayerCounts(m.missedCounts);
    ys.recovered += sumPrayerCounts(m.recoveredCounts);
    ys.dailyDone += sumPrayerCounts(m.dailyDoneCounts);
    ys.exempt += sumPrayerCounts(m.exemptCounts);
    ys.unclassified += sumPrayerCounts(m.unclassifiedCounts);
    ys.monthsPresent.push(m.month);
  }

  const list = Array.from(byYear.values()).sort((a, b) => b.year - a.year);
  for (const ys of list) {
    ys.monthsPresent.sort((a, b) => a - b);
    const denom = ys.outstanding + ys.recovered;
    ys.completionPercent =
      denom === 0
        ? ys.dailyDone > 0
          ? 100
          : 0
        : Math.round((ys.recovered / denom) * 1000) / 10;
  }

  return list;
}
