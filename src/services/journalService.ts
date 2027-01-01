import { db, APP_VERSION, CURRENT_SCHEMA_VERSION } from '../db/database';
import {
  DEFAULT_TRACKING_MODULES,
  PRAYER_TYPES,
  createEmptyPrayerCounts,
  sumPrayerCounts,
  type AchievementId,
  type DailyPrayerStatus,
  type ExemptionPeriod,
  type GoalSettings,
  type PrayerCounts,
  type PrayerMonthRecord,
  type PrayerType,
  type QazaAllocation,
  type QazaStartOption,
  type QazaTransaction,
  type SlotCode,
  type ThemeId,
  type TrackingModules,
  type UserGender,
  type UserProfile,
} from '../domain/types';
import { scheduleDebouncedSync } from './syncManager';
import { XP_RULES } from '../domain/xpConfig';
import {
  formatDateKey,
  getDayOfDateKey,
  getMonthKeyFromDateKey,
  getMonthOfDateKey,
  getTodayDateKey,
  getYearOfDateKey,
  shiftDateKey,
} from '../utils/dates';
import { isDateExempt } from './exemptionsEngine';
import { createDefaultGoalSettings } from './goalEngine';
import {
  buildHistoricalMonths,
  computeStartDateChange,
  type HistoricalEstimationInput,
} from './historicalEstimator';
import {
  evaluateAndPersistAllAchievements,
  upsertXpLedgerEntry,
} from './ibadahService';
import {
  computeQazaSummary,
  createMonthRecord,
  dailyStatusToSlotCode,
  getDaySlotCodes,
  getSlotCode,
  recountMonth,
  setSlotCode,
} from './monthSlots';

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${Date.now()}_${rand}`;
}

const ALL_TABLES = () => [
  db.profile,
  db.prayerMonths,
  db.qazaTransactions,
  db.exemptions,
  db.historicalAdjustments,
  db.goalSettings,
  db.earnedAchievements,
  db.balanceSnapshots,
  db.appMetadata,
  db.adhkarLogs,
  db.adhkarFavorites,
  db.adhkarRoutine,
  db.customDhikr,
  db.customDhikrLogs,
  db.quranSessions,
  db.xpTransactions,
  db.quranProgress,
  db.quranBookmarks,
  db.quranFavoriteSurahs,
  db.quranSettings,
  db.quranCache,
  db.quranListeningLogs,
];

async function syncSnapshotAndAchievements(
  todayKey: string,
  deltaMissedToday = 0,
  deltaRecoveredToday = 0
): Promise<AchievementId[]> {
  const [months, existingSnapshot] = await Promise.all([
    db.prayerMonths.toArray(),
    db.balanceSnapshots.get(todayKey),
  ]);

  const summary = computeQazaSummary(months);

  await db.balanceSnapshots.put({
    dateKey: todayKey,
    outstandingTotal: summary.totalOutstanding,
    recoveredTotal: summary.totalRecovered,
    remainingFullDays: summary.remainingFullDays,
    completedFullDays: summary.completedFullDays,
    missedAddedToday: Math.max(
      0,
      (existingSnapshot?.missedAddedToday ?? 0) + deltaMissedToday
    ),
    recoveredToday: Math.max(
      0,
      (existingSnapshot?.recoveredToday ?? 0) + deltaRecoveredToday
    ),
  });

  return evaluateAndPersistAllAchievements(todayKey);
}

export interface OnboardingPayload {
  name: string;
  dateOfBirth?: string;
  gender?: UserGender;
  exemptionTrackingEnabled?: boolean;
  enabledModules?: TrackingModules;
  theme: ThemeId;
  qazaStartOption?: QazaStartOption;
  qazaStartDate?: string;
  estimation?: HistoricalEstimationInput;
  goalSettings?: GoalSettings;
  todayDateKey?: string;
}

export async function completeOnboarding(
  payload: OnboardingPayload
): Promise<{ newlyUnlocked: AchievementId[] }> {
  const todayKey = payload.todayDateKey ?? getTodayDateKey();
  const nowIso = new Date().toISOString();

  const enabledModules: TrackingModules = payload.enabledModules ?? {
    ...DEFAULT_TRACKING_MODULES,
  };
  const gender: UserGender = payload.gender ?? 'prefer-not-to-say';
  const exemptionTrackingEnabled =
    typeof payload.exemptionTrackingEnabled === 'boolean'
      ? payload.exemptionTrackingEnabled
      : gender === 'female';

  const qazaEnabled = enabledModules.qaza;
  const effectiveQazaStart =
    qazaEnabled && payload.qazaStartDate ? payload.qazaStartDate : todayKey;

  let months: PrayerMonthRecord[] = [];
  let previewMissedSlots = 0;

  if (qazaEnabled && payload.estimation) {
    const built = buildHistoricalMonths({
      ...payload.estimation,
      qazaStartDate: effectiveQazaStart,
      todayDateKey: todayKey,
    });
    months = built.months;
    previewMissedSlots = built.preview.estimatedMissedSlots;
  } else {
    // Qaza tracking disabled: do NOT create any historical Qaza backlog!
    // Initialize today's month cleanly with pending ('p') slots for today only.
    const y = getYearOfDateKey(todayKey);
    const m = getMonthOfDateKey(todayKey);
    const day = getDayOfDateKey(todayKey);
    let rec = createMonthRecord(y, m, 'u');
    for (const p of PRAYER_TYPES) {
      rec = setSlotCode(rec, day, p, 'p');
    }
    months = [rec];
  }

  const profile: UserProfile = {
    id: 'primary',
    name: payload.name.trim(),
    dateOfBirth: payload.dateOfBirth ?? '',
    gender,
    exemptionTrackingEnabled,
    enabledModules,
    qazaStartOption: payload.qazaStartOption ?? 'age10',
    qazaStartDate: effectiveQazaStart,
    trackingStartDate: todayKey,
    theme: payload.theme,
    onboardingCompleted: true,
    autoMarkMissedAfterDayEnds: false,
    backupReminderDays: 14,
    lastBackupAt: null,
    reducedMotion: false,
    highContrast: false,
    dailyQuranGoalMinutes: 15,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  let newlyUnlocked: AchievementId[] = [];

  await db.transaction('rw', ALL_TABLES(), async () => {
    await Promise.all([
      db.prayerMonths.clear(),
      db.exemptions.clear(),
      db.qazaTransactions.clear(),
      db.historicalAdjustments.clear(),
      db.earnedAchievements.clear(),
      db.balanceSnapshots.clear(),
      db.adhkarLogs.clear(),
      db.customDhikrLogs.clear(),
      db.quranSessions.clear(),
      db.xpTransactions.clear(),
    ]);

    await db.profile.put(profile);
    await db.prayerMonths.bulkPut(months);
    if (qazaEnabled && payload.estimation && payload.estimation.exemptions.length > 0) {
      await db.exemptions.bulkPut(payload.estimation.exemptions);
    }
    await db.goalSettings.put({
      ...(payload.goalSettings ?? createDefaultGoalSettings()),
      id: 'primary',
      updatedAt: nowIso,
    });
    if (qazaEnabled) {
      await db.historicalAdjustments.put({
        id: makeId('adj'),
        createdAt: nowIso,
        kind: 'initial-estimation',
        summary: `Initial calculation from ${effectiveQazaStart}: ${previewMissedSlots.toLocaleString()} missed prayers.`,
        deltaMissed: previewMissedSlots,
        deltaRecovered: 0,
      });
    }
    await db.appMetadata.bulkPut([
      { key: 'schemaVersion', value: String(CURRENT_SCHEMA_VERSION) },
      { key: 'appVersion', value: APP_VERSION },
    ]);

    newlyUnlocked = await syncSnapshotAndAchievements(todayKey, 0, 0);
  });

  scheduleDebouncedSync();
  return { newlyUnlocked };
}

async function getOrCreateMonth(dateKey: string): Promise<PrayerMonthRecord> {
  const monthKey = getMonthKeyFromDateKey(dateKey);
  const existing = await db.prayerMonths.get(monthKey);
  if (existing) return existing;
  const year = getYearOfDateKey(dateKey);
  const month = getMonthOfDateKey(dateKey);
  return createMonthRecord(year, month, 'u');
}

/**
 * Sets a daily prayer status (Pending, Completed, Missed, Exempt).
 * - Immediately saves to IndexedDB.
 * - Completed awards +10 XP via idempotent XP ledger; missed never deducts XP as punishment.
 * - Marking Missed automatically adds +1 to Qaza backlog and updates snapshot + projections.
 * - Correcting Missed back to Completed/Pending/Exempt automatically reduces Qaza backlog.
 */
export async function setDailyPrayerStatus(
  dateKey: string,
  prayer: PrayerType,
  status: DailyPrayerStatus,
  todayKey: string = getTodayDateKey()
): Promise<{ previousCode: SlotCode; newCode: SlotCode; newlyUnlocked: AchievementId[] }> {
  const newCode = dailyStatusToSlotCode(status);
  let previousCode: SlotCode = 'p';
  let newlyUnlocked: AchievementId[] = [];

  await db.transaction('rw', ALL_TABLES(), async () => {
    const month = await getOrCreateMonth(dateKey);
    const day = getDayOfDateKey(dateKey);
    previousCode = getSlotCode(month, day, prayer);
    if (previousCode === newCode) return;

    const updated = setSlotCode(month, day, prayer, newCode);
    await db.prayerMonths.put(updated);

    // XP ledger: +10 XP ONLY when actually performed ('d'), 0 when not performed (never awards Salah XP for exempt!)
    await upsertXpLedgerEntry({
      sourceKey: `daily-salah:${dateKey}:${prayer}`,
      sourceType: 'daily-salah',
      dateKey,
      amount: newCode === 'd' ? XP_RULES.dailySalahCompleted : 0,
      description: `Completed ${prayer} on ${dateKey}`,
    });

    const deltaMissed =
      (newCode === 'm' ? 1 : 0) - (previousCode === 'm' ? 1 : 0);
    newlyUnlocked = await syncSnapshotAndAchievements(todayKey, deltaMissed, 0);
  });

  return { previousCode, newCode, newlyUnlocked };
}

export async function setHistoricalSlotStatus(
  dateKey: string,
  prayer: PrayerType,
  newCode: SlotCode,
  todayKey: string = getTodayDateKey()
): Promise<{ previousCode: SlotCode; newlyUnlocked: AchievementId[] }> {
  let previousCode: SlotCode = 'u';
  let newlyUnlocked: AchievementId[] = [];

  await db.transaction('rw', ALL_TABLES(), async () => {
    const month = await getOrCreateMonth(dateKey);
    const day = getDayOfDateKey(dateKey);
    previousCode = getSlotCode(month, day, prayer);
    if (previousCode === newCode) return;

    const updated = setSlotCode(month, day, prayer, newCode);
    await db.prayerMonths.put(updated);

    const deltaMissed =
      (newCode === 'm' ? 1 : 0) - (previousCode === 'm' ? 1 : 0);
    const deltaRecovered =
      (newCode === 'q' ? 1 : 0) - (previousCode === 'q' ? 1 : 0);

    await db.historicalAdjustments.put({
      id: makeId('adj'),
      createdAt: new Date().toISOString(),
      kind: 'manual-day-edit',
      summary: `Updated ${prayer} on ${dateKey} (${previousCode} → ${newCode}).`,
      deltaMissed,
      deltaRecovered,
    });

    newlyUnlocked = await syncSnapshotAndAchievements(
      todayKey,
      deltaMissed,
      deltaRecovered
    );
  });

  return { previousCode, newlyUnlocked };
}

/**
 * Quick Qaza Logging (oldest-first automatic allocation by prayer type).
 * Immediately saves to IndexedDB, fills oldest matching calendar dots,
 * awards +10 XP per recovered Qaza via ledger, and prevents negative balances.
 */
export async function logQuickQaza(
  requestedCounts: PrayerCounts,
  options?: { note?: string; todayKey?: string }
): Promise<{
  transaction: QazaTransaction | null;
  appliedCounts: PrayerCounts;
  newlyUnlocked: AchievementId[];
}> {
  const todayKey = options?.todayKey ?? getTodayDateKey();
  const sanitized: PrayerCounts = {
    fajr: Math.max(0, Math.floor(requestedCounts.fajr || 0)),
    dhuhr: Math.max(0, Math.floor(requestedCounts.dhuhr || 0)),
    asr: Math.max(0, Math.floor(requestedCounts.asr || 0)),
    maghrib: Math.max(0, Math.floor(requestedCounts.maghrib || 0)),
    isha: Math.max(0, Math.floor(requestedCounts.isha || 0)),
  };

  if (sumPrayerCounts(sanitized) === 0) {
    return {
      transaction: null,
      appliedCounts: createEmptyPrayerCounts(),
      newlyUnlocked: [],
    };
  }

  let createdTx: QazaTransaction | null = null;
  const appliedCounts = createEmptyPrayerCounts();
  let newlyUnlocked: AchievementId[] = [];

  await db.transaction('rw', ALL_TABLES(), async () => {
    const allMonths = await db.prayerMonths.orderBy('monthKey').toArray();
    const remainingToAllocate: PrayerCounts = { ...sanitized };
    const allocations: QazaAllocation[] = [];
    const modifiedMonths: PrayerMonthRecord[] = [];

    for (const month of allMonths) {
      if (sumPrayerCounts(remainingToAllocate) === 0) break;

      let monthNeedsWork = false;
      for (const p of PRAYER_TYPES) {
        if (remainingToAllocate[p] > 0 && month.missedCounts[p] > 0) {
          monthNeedsWork = true;
          break;
        }
      }
      if (!monthNeedsWork) continue;

      const chars = month.slots.split('');
      let touched = false;

      for (let day = 1; day <= month.daysInMonth; day++) {
        if (sumPrayerCounts(remainingToAllocate) === 0) break;
        const base = (day - 1) * 5;
        for (let pi = 0; pi < 5; pi++) {
          const prayer = PRAYER_TYPES[pi]!;
          if (remainingToAllocate[prayer] <= 0) continue;
          const slotIdx = base + pi;
          if (chars[slotIdx] === 'm') {
            chars[slotIdx] = 'q';
            remainingToAllocate[prayer] -= 1;
            appliedCounts[prayer] += 1;
            const dateKey = formatDateKey(
              new Date(month.year, month.month - 1, day, 12, 0, 0, 0)
            );
            allocations.push({
              date: dateKey,
              prayer,
              previousStatus: 'm',
            });
            touched = true;
          }
        }
      }

      if (touched) {
        modifiedMonths.push(recountMonth({ ...month, slots: chars.join('') }));
      }
    }

    const totalApplied = sumPrayerCounts(appliedCounts);
    if (totalApplied === 0) return;

    await db.prayerMonths.bulkPut(modifiedMonths);

    createdTx = {
      id: makeId('qtx'),
      createdAt: new Date().toISOString(),
      dateKey: todayKey,
      counts: { ...appliedCounts },
      totalCount: totalApplied,
      mode: 'oldest-first',
      allocations,
      note: options?.note?.trim() || undefined,
      revertedAt: null,
    };

    await db.qazaTransactions.put(createdTx);

    await upsertXpLedgerEntry({
      sourceKey: `qaza-tx:${createdTx.id}`,
      sourceType: 'qaza-salah',
      dateKey: todayKey,
      amount: totalApplied * XP_RULES.qazaSalahCompleted,
      description: `Recovered ${totalApplied} Qaza prayer${totalApplied === 1 ? '' : 's'}`,
    });

    newlyUnlocked = await syncSnapshotAndAchievements(todayKey, 0, totalApplied);
  });

  return { transaction: createdTx, appliedCounts, newlyUnlocked };
}

/**
 * Undoes a single completed Qaza of the given prayer type logged today
 * (used by the Dashboard's one-tap Quick Log Qaza minus/undo buttons).
 */
export async function undoSingleQazaToday(
  prayer: PrayerType,
  todayKey: string = getTodayDateKey()
): Promise<{ undone: boolean }> {
  let undone = false;

  await db.transaction('rw', ALL_TABLES(), async () => {
    const todayTxs = await db.qazaTransactions
      .where('dateKey')
      .equals(todayKey)
      .reverse()
      .sortBy('createdAt');

    // Find newest active transaction today that contains an allocation for this prayer
    const targetTx = todayTxs
      .reverse()
      .find((t) => !t.revertedAt && t.counts[prayer] > 0 && t.allocations.some((a) => a.prayer === prayer));

    if (!targetTx) return;

    // Pick the last allocation for this prayer inside that transaction
    let allocIdx = -1;
    for (let i = targetTx.allocations.length - 1; i >= 0; i--) {
      if (targetTx.allocations[i]!.prayer === prayer) {
        allocIdx = i;
        break;
      }
    }
    if (allocIdx === -1) return;

    const alloc = targetTx.allocations[allocIdx]!;
    const mKey = getMonthKeyFromDateKey(alloc.date);
    const month = await db.prayerMonths.get(mKey);
    if (month) {
      const day = getDayOfDateKey(alloc.date);
      if (getSlotCode(month, day, prayer) === 'q') {
        const updatedMonth = setSlotCode(month, day, prayer, alloc.previousStatus);
        await db.prayerMonths.put(updatedMonth);
      }
    }

    const nextAllocations = [
      ...targetTx.allocations.slice(0, allocIdx),
      ...targetTx.allocations.slice(allocIdx + 1),
    ];
    const nextCounts: PrayerCounts = {
      ...targetTx.counts,
      [prayer]: Math.max(0, targetTx.counts[prayer] - 1),
    };
    const nextTotal = sumPrayerCounts(nextCounts);

    await db.qazaTransactions.put({
      ...targetTx,
      counts: nextCounts,
      totalCount: nextTotal,
      allocations: nextAllocations,
      revertedAt: nextTotal === 0 ? new Date().toISOString() : null,
    });

    await upsertXpLedgerEntry({
      sourceKey: `qaza-tx:${targetTx.id}`,
      sourceType: 'qaza-salah',
      dateKey: todayKey,
      amount: nextTotal * XP_RULES.qazaSalahCompleted,
      description: `Recovered ${nextTotal} Qaza prayer${nextTotal === 1 ? '' : 's'}`,
    });

    undone = true;
    await syncSnapshotAndAchievements(todayKey, 0, -1);
  });

  return { undone };
}

export async function revertQazaTransaction(
  transactionId: string,
  todayKey: string = getTodayDateKey()
): Promise<{ revertedCount: number }> {
  let revertedCount = 0;

  await db.transaction('rw', ALL_TABLES(), async () => {
    const tx = await db.qazaTransactions.get(transactionId);
    if (!tx || tx.revertedAt) return;

    const byMonth = new Map<string, QazaAllocation[]>();
    for (const alloc of tx.allocations) {
      const mKey = getMonthKeyFromDateKey(alloc.date);
      const list = byMonth.get(mKey) ?? [];
      list.push(alloc);
      byMonth.set(mKey, list);
    }

    const updatedMonths: PrayerMonthRecord[] = [];
    for (const [mKey, allocs] of byMonth.entries()) {
      const month = await db.prayerMonths.get(mKey);
      if (!month) continue;
      let current = month;
      let changed = false;

      for (const alloc of allocs) {
        const day = getDayOfDateKey(alloc.date);
        if (getSlotCode(current, day, alloc.prayer) === 'q') {
          current = setSlotCode(current, day, alloc.prayer, alloc.previousStatus);
          revertedCount += 1;
          changed = true;
        }
      }
      if (changed) updatedMonths.push(current);
    }

    if (updatedMonths.length > 0) {
      await db.prayerMonths.bulkPut(updatedMonths);
    }

    await db.qazaTransactions.put({
      ...tx,
      revertedAt: new Date().toISOString(),
    });

    await upsertXpLedgerEntry({
      sourceKey: `qaza-tx:${tx.id}`,
      sourceType: 'qaza-salah',
      dateKey: tx.dateKey,
      amount: 0,
      description: 'Reverted Qaza transaction',
    });

    await syncSnapshotAndAchievements(todayKey, 0, -revertedCount);
  });

  return { revertedCount };
}

/**
 * One-toggle Menstruation Exemption Mode!
 * - Enable: starts an active exemption starting today, marks ONLY pending/unclassified prayers
 *   as exempt ('x'), strictly preserving completed ('d') and confirmed missed ('m') prayers,
 *   awards 5 daily self-care/check-in XP once per day (never Salah XP), and stays active across days.
 * - Disable: ends the active exemption cleanly, restores today's 'x' prayers back to 'p' so the
 *   user can log remaining prayers normally, while keeping prior exempt days intact!
 */
export async function toggleMenstruationMode(
  enable: boolean,
  todayKey: string = getTodayDateKey()
): Promise<{ active: boolean; exemptedToday: number; newlyUnlocked: AchievementId[] }> {
  let exemptedToday = 0;
  let newlyUnlocked: AchievementId[] = [];

  await db.transaction('rw', ALL_TABLES(), async () => {
    const allExemptions = await db.exemptions.toArray();
    const activeEx = allExemptions.find(
      (e) => e.category === 'menstruation' && e.isActive
    );

    if (enable) {
      if (!activeEx) {
        const newEx: ExemptionPeriod = {
          id: makeId('ex'),
          category: 'menstruation',
          mode: 'range',
          label: 'Menstruation',
          startDate: todayKey,
          endDate: undefined,
          isActive: true,
          createdAt: new Date().toISOString(),
        };
        await db.exemptions.put(newEx);
      }

      // Mark today's pending/unclassified prayers as 'x' (strictly preserving 'd' and 'm'!)
      let month = await getOrCreateMonth(todayKey);
      const day = getDayOfDateKey(todayKey);
      let touched = false;

      for (const p of PRAYER_TYPES) {
        const code = getSlotCode(month, day, p);
        if (code === 'p' || code === 'u') {
          month = setSlotCode(month, day, p, 'x');
          exemptedToday += 1;
          touched = true;
        }
      }
      if (touched) {
        await db.prayerMonths.put(month);
      }

      // Award 5 daily self-care/check-in XP once per day (NOT Salah XP!)
      await upsertXpLedgerEntry({
        sourceKey: `menstrual-checkin:${todayKey}`,
        sourceType: 'menstrual-checkin',
        dateKey: todayKey,
        amount: XP_RULES.menstrualCheckInDaily,
        description: `Self-care check-in (${todayKey})`,
      });

      newlyUnlocked = await syncSnapshotAndAchievements(todayKey, 0, 0);
    } else {
      // Turn OFF active menstruation mode
      if (activeEx) {
        if (activeEx.startDate === todayKey) {
          // Started & turned off same day: remove record and today's check-in XP
          await db.exemptions.delete(activeEx.id);
          await upsertXpLedgerEntry({
            sourceKey: `menstrual-checkin:${todayKey}`,
            sourceType: 'menstrual-checkin',
            dateKey: todayKey,
            amount: 0,
            description: 'Cancelled check-in',
          });
        } else {
          // Active across multiple days: close cleanly at yesterday so prior days stay exempt!
          await db.exemptions.put({
            ...activeEx,
            isActive: false,
            endDate: shiftDateKey(todayKey, -1),
          });
        }
      }

      // Revert today's 'x' prayers back to 'p' (preserving 'd' and 'm'!)
      const month = await db.prayerMonths.get(getMonthKeyFromDateKey(todayKey));
      if (month) {
        let cur = month;
        const day = getDayOfDateKey(todayKey);
        let touched = false;
        for (const p of PRAYER_TYPES) {
          if (getSlotCode(cur, day, p) === 'x') {
            cur = setSlotCode(cur, day, p, 'p');
            touched = true;
          }
        }
        if (touched) await db.prayerMonths.put(cur);
      }

      newlyUnlocked = await syncSnapshotAndAchievements(todayKey, 0, 0);
    }
  });

  return { active: enable, exemptedToday, newlyUnlocked };
}

export interface UnresolvedDayItem {
  dateKey: string;
  pendingPrayers: PrayerType[];
}

export async function syncDailyTrackingAndReview(
  todayKey: string = getTodayDateKey()
): Promise<{ autoMarkedMissed: number; unresolvedPastDays: UnresolvedDayItem[] }> {
  const profile = await db.profile.get('primary');
  if (!profile || !profile.onboardingCompleted) {
    return { autoMarkedMissed: 0, unresolvedPastDays: [] };
  }

  let autoMarkedMissed = 0;
  const unresolvedPastDays: UnresolvedDayItem[] = [];

  await db.transaction('rw', ALL_TABLES(), async () => {
    const exemptions = await db.exemptions.toArray();
    const activeMenstruation = exemptions.find(
      (e) => e.category === 'menstruation' && e.isActive
    );
    const trackingStart = profile.trackingStartDate;
    const modified = new Map<string, PrayerMonthRecord>();

    const getMonthMutable = async (dateKey: string) => {
      const mKey = getMonthKeyFromDateKey(dateKey);
      const cached = modified.get(mKey);
      if (cached) return cached;
      return getOrCreateMonth(dateKey);
    };

    const windowStart =
      shiftDateKey(todayKey, -60) > trackingStart
        ? shiftDateKey(todayKey, -60)
        : trackingStart;

    let cursor = windowStart;
    let guard = 0;
    while (cursor <= todayKey && guard < 100) {
      guard += 1;
      let month = await getMonthMutable(cursor);
      const day = getDayOfDateKey(cursor);
      const codes = getDaySlotCodes(month, day);

      const inActiveCycle =
        Boolean(activeMenstruation) && cursor >= activeMenstruation!.startDate;
      // Historical estimated menstrual cycles NEVER auto-create today or future exemptions!
      const exemptDay = inActiveCycle || isDateExempt(cursor, exemptions, todayKey);
      const pendingHere: PrayerType[] = [];

      for (const prayer of PRAYER_TYPES) {
        const code = codes[prayer];
        if (cursor === todayKey) {
          if (code === 'u' || (exemptDay && code === 'p')) {
            // Preserve 'd' and 'm' strictly!
            month = setSlotCode(month, day, prayer, exemptDay ? 'x' : 'p');
            modified.set(month.monthKey, month);
          }
        } else {
          if (code === 'u' || code === 'p') {
            if (exemptDay) {
              month = setSlotCode(month, day, prayer, 'x');
              modified.set(month.monthKey, month);
            } else if (profile.autoMarkMissedAfterDayEnds) {
              month = setSlotCode(month, day, prayer, 'm');
              modified.set(month.monthKey, month);
              autoMarkedMissed += 1;
            } else {
              if (code === 'u') {
                month = setSlotCode(month, day, prayer, 'p');
                modified.set(month.monthKey, month);
              }
              pendingHere.push(prayer);
            }
          }
        }
      }

      if (pendingHere.length > 0) {
        unresolvedPastDays.push({ dateKey: cursor, pendingPrayers: pendingHere });
      }

      cursor = shiftDateKey(cursor, 1);
    }

    if (modified.size > 0) {
      await db.prayerMonths.bulkPut(Array.from(modified.values()));
    }

    // If menstruation mode is active today, award the 5 daily self-care XP once for todayKey
    if (activeMenstruation && todayKey >= activeMenstruation.startDate) {
      await upsertXpLedgerEntry({
        sourceKey: `menstrual-checkin:${todayKey}`,
        sourceType: 'menstrual-checkin',
        dateKey: todayKey,
        amount: XP_RULES.menstrualCheckInDaily,
        description: `Self-care check-in (${todayKey})`,
      });
    }

    if (autoMarkedMissed > 0) {
      await db.historicalAdjustments.put({
        id: makeId('adj'),
        createdAt: new Date().toISOString(),
        kind: 'daily-review',
        summary: `Automatically moved ${autoMarkedMissed} unresolved past prayer(s) to Qaza.`,
        deltaMissed: autoMarkedMissed,
        deltaRecovered: 0,
      });
      await syncSnapshotAndAchievements(todayKey, autoMarkedMissed, 0);
    }
  });

  return { autoMarkedMissed, unresolvedPastDays };
}

export async function addExemptionPeriod(
  exemption: Omit<ExemptionPeriod, 'id' | 'createdAt'>,
  todayKey: string = getTodayDateKey()
): Promise<{ exemption: ExemptionPeriod; affectedSlots: number }> {
  const yesterdayKey = shiftDateKey(todayKey, -1);
  const newEx: ExemptionPeriod = {
    ...exemption,
    // Historical estimated cycles are strictly capped at yesterday so they never create future exemptions
    endDate:
      exemption.isEstimated && (!exemption.endDate || exemption.endDate >= todayKey)
        ? yesterdayKey
        : exemption.endDate,
    id: makeId('ex'),
    createdAt: new Date().toISOString(),
  };

  let affectedSlots = 0;

  await db.transaction('rw', ALL_TABLES(), async () => {
    await db.exemptions.put(newEx);
    const months = await db.prayerMonths.toArray();
    const updated: PrayerMonthRecord[] = [];
    let deltaMissed = 0;

    for (const m of months) {
      let cur = m;
      let touched = false;
      for (let day = 1; day <= m.daysInMonth; day++) {
        const dateKey = formatDateKey(new Date(m.year, m.month - 1, day, 12, 0, 0, 0));
        if (dateKey > todayKey) continue;
        if (!isDateExempt(dateKey, [newEx], todayKey)) continue;
        for (const p of PRAYER_TYPES) {
          const code = getSlotCode(cur, day, p);
          // Strictly preserve completed ('d') and recovered ('q') prayer records!
          if (code === 'm' || code === 'p' || code === 'u') {
            if (code === 'm') deltaMissed -= 1;
            cur = setSlotCode(cur, day, p, 'x');
            affectedSlots += 1;
            touched = true;
          }
        }
      }
      if (touched) updated.push(cur);
    }

    if (updated.length > 0) {
      await db.prayerMonths.bulkPut(updated);
    }

    await db.historicalAdjustments.put({
      id: makeId('adj'),
      createdAt: new Date().toISOString(),
      kind: 'exemption-applied',
      summary: `Added exemption "${newEx.label}" (${affectedSlots} prayer slots marked exempt).`,
      deltaMissed,
      deltaRecovered: 0,
    });

    await syncSnapshotAndAchievements(todayKey, deltaMissed, 0);
  });

  return { exemption: newEx, affectedSlots };
}

/**
 * Updates an existing exemption period (e.g. editing Postpartum start/end dates or historical
 * Menstruation cycle estimates) cleanly: restores slots that are no longer exempt (unless covered
 * by another exemption), marks newly exempt slots as 'x', preserves all 'd' & 'q' records,
 * and recalculates balance snapshots immediately without awarding XP.
 */
export async function updateExemptionPeriod(
  exemptionId: string,
  patch: Partial<Omit<ExemptionPeriod, 'id' | 'createdAt'>>,
  todayKey: string = getTodayDateKey()
): Promise<{ exemption: ExemptionPeriod | null; deltaMissed: number }> {
  let saved: ExemptionPeriod | null = null;
  let deltaMissed = 0;

  await db.transaction('rw', ALL_TABLES(), async () => {
    const prev = await db.exemptions.get(exemptionId);
    if (!prev) return;

    const yesterdayKey = shiftDateKey(todayKey, -1);
    const next: ExemptionPeriod = {
      ...prev,
      ...patch,
      endDate:
        (patch.isEstimated ?? prev.isEstimated) &&
        (!(patch.endDate ?? prev.endDate) || (patch.endDate ?? prev.endDate)! >= todayKey)
          ? yesterdayKey
          : patch.endDate !== undefined
            ? patch.endDate
            : prev.endDate,
    };

    await db.exemptions.put(next);
    saved = next;

    const allExemptions = await db.exemptions.toArray();
    const otherExemptions = allExemptions.filter((e) => e.id !== exemptionId);
    const profile = await db.profile.get('primary');
    const startKey = profile?.qazaStartDate ?? '1900-01-01';

    const months = await db.prayerMonths.toArray();
    const updated: PrayerMonthRecord[] = [];

    for (const m of months) {
      let cur = m;
      let touched = false;
      for (let day = 1; day <= m.daysInMonth; day++) {
        const dateKey = formatDateKey(new Date(m.year, m.month - 1, day, 12, 0, 0, 0));
        if (dateKey < startKey || dateKey > todayKey) continue;

        const wasExemptByThis = isDateExempt(dateKey, [prev], todayKey);
        const nowExemptByThis = isDateExempt(dateKey, [next], todayKey);
        if (wasExemptByThis === nowExemptByThis) continue;

        const exemptByOther = isDateExempt(dateKey, otherExemptions, todayKey);

        for (const p of PRAYER_TYPES) {
          const code = getSlotCode(cur, day, p);
          if (nowExemptByThis && !wasExemptByThis) {
            if (code === 'm' || code === 'p' || code === 'u') {
              if (code === 'm') deltaMissed -= 1;
              cur = setSlotCode(cur, day, p, 'x');
              touched = true;
            }
          } else if (wasExemptByThis && !nowExemptByThis && !exemptByOther) {
            if (code === 'x') {
              const restored: SlotCode = dateKey === todayKey ? 'p' : 'm';
              if (restored === 'm') deltaMissed += 1;
              cur = setSlotCode(cur, day, p, restored);
              touched = true;
            }
          }
        }
      }
      if (touched) updated.push(cur);
    }

    if (updated.length > 0) {
      await db.prayerMonths.bulkPut(updated);
    }

    await db.historicalAdjustments.put({
      id: makeId('adj'),
      createdAt: new Date().toISOString(),
      kind: 'exemption-applied',
      summary: `Updated exemption "${next.label}".`,
      deltaMissed,
      deltaRecovered: 0,
    });

    await syncSnapshotAndAchievements(todayKey, deltaMissed, 0);
  });

  return { exemption: saved, deltaMissed };
}

export async function removeExemptionPeriod(
  exemptionId: string,
  restoreAs: 'm' | 'u' = 'm',
  todayKey: string = getTodayDateKey()
): Promise<{ restoredSlots: number }> {
  let restoredSlots = 0;

  await db.transaction('rw', ALL_TABLES(), async () => {
    const target = await db.exemptions.get(exemptionId);
    if (!target) return;

    await db.exemptions.delete(exemptionId);
    const remainingExemptions = await db.exemptions.toArray();
    const profile = await db.profile.get('primary');
    const startKey = profile?.qazaStartDate ?? '1900-01-01';

    const months = await db.prayerMonths.toArray();
    const updated: PrayerMonthRecord[] = [];
    let deltaMissed = 0;

    for (const m of months) {
      let cur = m;
      let touched = false;
      for (let day = 1; day <= m.daysInMonth; day++) {
        const dateKey = formatDateKey(new Date(m.year, m.month - 1, day, 12, 0, 0, 0));
        if (dateKey < startKey || dateKey > todayKey) continue;
        if (!isDateExempt(dateKey, [target])) continue;
        if (isDateExempt(dateKey, remainingExemptions)) continue;

        for (const p of PRAYER_TYPES) {
          if (getSlotCode(cur, day, p) === 'x') {
            const nextCode: SlotCode = dateKey === todayKey ? 'p' : restoreAs;
            if (nextCode === 'm') deltaMissed += 1;
            cur = setSlotCode(cur, day, p, nextCode);
            restoredSlots += 1;
            touched = true;
          }
        }
      }
      if (touched) updated.push(cur);
    }

    if (updated.length > 0) {
      await db.prayerMonths.bulkPut(updated);
    }

    await db.historicalAdjustments.put({
      id: makeId('adj'),
      createdAt: new Date().toISOString(),
      kind: 'exemption-removed',
      summary: `Removed exemption "${target.label}" (${restoredSlots} slots updated).`,
      deltaMissed,
      deltaRecovered: 0,
    });

    await syncSnapshotAndAchievements(todayKey, deltaMissed, 0);
  });

  return { restoredSlots };
}

export async function applyQazaStartDateChange(
  newStartDate: string,
  newOption: QazaStartOption,
  fillEarlierPeriodAs: 'm' | 'u' = 'm',
  todayKey: string = getTodayDateKey()
): Promise<{ deltaOutstanding: number }> {
  let deltaOutstanding = 0;

  await db.transaction('rw', ALL_TABLES(), async () => {
    const profile = await db.profile.get('primary');
    if (!profile) return;

    const existingMonths = await db.prayerMonths.toArray();
    const exemptions = await db.exemptions.toArray();
    const change = computeStartDateChange(
      existingMonths,
      profile.qazaStartDate,
      newStartDate,
      todayKey,
      exemptions,
      fillEarlierPeriodAs
    );

    deltaOutstanding = change.deltaOutstanding;

    if (change.monthKeysToDelete.length > 0) {
      await db.prayerMonths.bulkDelete(change.monthKeysToDelete);
    }
    if (change.updatedMonths.length > 0) {
      await db.prayerMonths.bulkPut(change.updatedMonths);
    }

    await db.profile.put({
      ...profile,
      qazaStartDate: change.newStartDate,
      qazaStartOption: newOption,
      updatedAt: new Date().toISOString(),
    });

    await db.historicalAdjustments.put({
      id: makeId('adj'),
      createdAt: new Date().toISOString(),
      kind: 'start-date-change',
      summary: `Changed Qaza start date from ${profile.qazaStartDate} to ${change.newStartDate} (Δ ${deltaOutstanding >= 0 ? '+' : ''}${deltaOutstanding} Qaza; ${change.preservedCompletedCount} completed records preserved).`,
      deltaMissed: deltaOutstanding,
      deltaRecovered: 0,
    });

    await syncSnapshotAndAchievements(todayKey, Math.max(0, deltaOutstanding), 0);
  });

  return { deltaOutstanding };
}

export async function updateProfileFields(
  patch: Partial<Omit<UserProfile, 'id'>>
): Promise<UserProfile | null> {
  const existing = await db.profile.get('primary');
  if (!existing) return null;
  const updated: UserProfile = {
    ...existing,
    ...patch,
    id: 'primary',
    updatedAt: new Date().toISOString(),
  };
  await db.profile.put(updated);
  scheduleDebouncedSync();
  return updated;
}

export async function saveGoalSettings(
  settings: Partial<GoalSettings>
): Promise<GoalSettings> {
  const existing = (await db.goalSettings.get('primary')) ?? createDefaultGoalSettings();
  const updated: GoalSettings = {
    ...existing,
    ...settings,
    id: 'primary',
    updatedAt: new Date().toISOString(),
  };
  await db.goalSettings.put(updated);
  return updated;
}

export async function markAchievementsSeen(): Promise<void> {
  await db.earnedAchievements.toCollection().modify({ seen: true });
}

export async function resetAllApplicationData(): Promise<void> {
  await db.transaction('rw', ALL_TABLES(), async () => {
    await Promise.all([
      db.profile.clear(),
      db.prayerMonths.clear(),
      db.qazaTransactions.clear(),
      db.exemptions.clear(),
      db.historicalAdjustments.clear(),
      db.goalSettings.clear(),
      db.earnedAchievements.clear(),
      db.balanceSnapshots.clear(),
      db.appMetadata.clear(),
      db.adhkarLogs.clear(),
      db.adhkarFavorites.clear(),
      db.customDhikr.clear(),
      db.customDhikrLogs.clear(),
      db.quranSessions.clear(),
      db.xpTransactions.clear(),
      db.quranProgress.clear(),
      db.quranBookmarks.clear(),
      db.quranFavoriteSurahs.clear(),
      db.quranSettings.clear(),
      db.quranCache.clear(),
      db.quranListeningLogs.clear(),
    ]);
  });
}
