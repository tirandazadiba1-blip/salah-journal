import { db, APP_VERSION, CURRENT_SCHEMA_VERSION } from '../db/database';
import {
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
  type UserProfile,
} from '../domain/types';
import {
  formatDateKey,
  getDayOfDateKey,
  getMonthKeyFromDateKey,
  getMonthOfDateKey,
  getTodayDateKey,
  getYearOfDateKey,
  shiftDateKey,
} from '../utils/dates';
import { evaluateAchievements } from './achievementEngine';
import { isDateExempt } from './exemptionsEngine';
import { createDefaultGoalSettings } from './goalEngine';
import {
  buildHistoricalMonths,
  computeStartDateChange,
  type HistoricalEstimationInput,
} from './historicalEstimator';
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

async function syncSnapshotAndAchievements(
  todayKey: string,
  deltaMissedToday = 0,
  deltaRecoveredToday = 0
): Promise<AchievementId[]> {
  const [profile, months, transactions, goalSettings, existingEarned, existingSnapshot] =
    await Promise.all([
      db.profile.get('primary'),
      db.prayerMonths.toArray(),
      db.qazaTransactions.toArray(),
      db.goalSettings.get('primary'),
      db.earnedAchievements.toArray(),
      db.balanceSnapshots.get(todayKey),
    ]);

  const summary = computeQazaSummary(months);

  await db.balanceSnapshots.put({
    dateKey: todayKey,
    outstandingTotal: summary.totalOutstanding,
    recoveredTotal: summary.totalRecovered,
    missedAddedToday: Math.max(
      0,
      (existingSnapshot?.missedAddedToday ?? 0) + deltaMissedToday
    ),
    recoveredToday: Math.max(
      0,
      (existingSnapshot?.recoveredToday ?? 0) + deltaRecoveredToday
    ),
  });

  if (!profile) return [];

  const { newlyUnlocked } = evaluateAchievements({
    summary,
    months,
    transactions,
    goalSettings: goalSettings ?? null,
    trackingStartDate: profile.trackingStartDate,
    todayDateKey: todayKey,
    existingEarned,
  });

  if (newlyUnlocked.length > 0) {
    const nowIso = new Date().toISOString();
    await db.earnedAchievements.bulkPut(
      newlyUnlocked.map((id) => ({
        id,
        unlockedAt: nowIso,
        seen: false,
      }))
    );
  }

  return newlyUnlocked;
}

export interface OnboardingPayload {
  name: string;
  dateOfBirth: string;
  theme: ThemeId;
  qazaStartOption: QazaStartOption;
  qazaStartDate: string;
  estimation: HistoricalEstimationInput;
  goalSettings: GoalSettings;
  todayDateKey?: string;
}

export async function completeOnboarding(
  payload: OnboardingPayload
): Promise<{ newlyUnlocked: AchievementId[] }> {
  const todayKey = payload.todayDateKey ?? getTodayDateKey();
  const nowIso = new Date().toISOString();

  const { months, preview } = buildHistoricalMonths({
    ...payload.estimation,
    qazaStartDate: payload.qazaStartDate,
    todayDateKey: todayKey,
  });

  const profile: UserProfile = {
    id: 'primary',
    name: payload.name.trim(),
    dateOfBirth: payload.dateOfBirth,
    qazaStartOption: payload.qazaStartOption,
    qazaStartDate: payload.qazaStartDate,
    trackingStartDate: todayKey,
    theme: payload.theme,
    onboardingCompleted: true,
    autoMarkMissedAfterDayEnds: false,
    backupReminderDays: 14,
    lastBackupAt: null,
    reducedMotion: false,
    highContrast: false,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  let newlyUnlocked: AchievementId[] = [];

  await db.transaction(
    'rw',
    [
      db.profile,
      db.prayerMonths,
      db.exemptions,
      db.goalSettings,
      db.historicalAdjustments,
      db.balanceSnapshots,
      db.earnedAchievements,
      db.qazaTransactions,
      db.appMetadata,
    ],
    async () => {
      await db.prayerMonths.clear();
      await db.exemptions.clear();
      await db.qazaTransactions.clear();
      await db.historicalAdjustments.clear();
      await db.earnedAchievements.clear();
      await db.balanceSnapshots.clear();

      await db.profile.put(profile);
      await db.prayerMonths.bulkPut(months);
      if (payload.estimation.exemptions.length > 0) {
        await db.exemptions.bulkPut(payload.estimation.exemptions);
      }
      await db.goalSettings.put({
        ...payload.goalSettings,
        id: 'primary',
        updatedAt: nowIso,
      });
      await db.historicalAdjustments.put({
        id: makeId('adj'),
        createdAt: nowIso,
        kind: 'initial-estimation',
        summary: `Initial historical setup from ${payload.qazaStartDate}: ${preview.estimatedMissedSlots} estimated Qaza prayers.`,
        deltaMissed: preview.estimatedMissedSlots,
        deltaRecovered: 0,
      });
      await db.appMetadata.bulkPut([
        { key: 'schemaVersion', value: String(CURRENT_SCHEMA_VERSION) },
        { key: 'appVersion', value: APP_VERSION },
      ]);

      newlyUnlocked = await syncSnapshotAndAchievements(todayKey, 0, 0);
    }
  );

  return { newlyUnlocked };
}

/**
 * Ensures a PrayerMonthRecord exists for the given dateKey.
 */
async function getOrCreateMonth(dateKey: string): Promise<PrayerMonthRecord> {
  const monthKey = getMonthKeyFromDateKey(dateKey);
  const existing = await db.prayerMonths.get(monthKey);
  if (existing) return existing;
  const year = getYearOfDateKey(dateKey);
  const month = getMonthOfDateKey(dateKey);
  const created = createMonthRecord(year, month, 'u');
  return created;
}

/**
 * Sets a daily prayer status (Pending, Completed, Missed, Exempt) for a date and prayer.
 * - Duplicate entries are structurally impossible (1 unique slot per date+prayer).
 * - Marking a prayer as Missed automatically adds it to the Qaza backlog ('m').
 * - Correcting a Missed prayer to Completed/Exempt/Pending automatically reduces the Qaza backlog.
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

  await db.transaction(
    'rw',
    [
      db.profile,
      db.prayerMonths,
      db.qazaTransactions,
      db.goalSettings,
      db.earnedAchievements,
      db.balanceSnapshots,
    ],
    async () => {
      const month = await getOrCreateMonth(dateKey);
      const day = getDayOfDateKey(dateKey);
      previousCode = getSlotCode(month, day, prayer);
      if (previousCode === newCode) return;

      const updated = setSlotCode(month, day, prayer, newCode);
      await db.prayerMonths.put(updated);

      const deltaMissed =
        (newCode === 'm' ? 1 : 0) - (previousCode === 'm' ? 1 : 0);
      newlyUnlocked = await syncSnapshotAndAchievements(todayKey, deltaMissed, 0);
    }
  );

  return { previousCode, newCode, newlyUnlocked };
}

/**
 * Direct slot update for Historical Qaza Journal Day Details modal (supports all SlotCodes).
 */
export async function setHistoricalSlotStatus(
  dateKey: string,
  prayer: PrayerType,
  newCode: SlotCode,
  todayKey: string = getTodayDateKey()
): Promise<{ previousCode: SlotCode; newlyUnlocked: AchievementId[] }> {
  let previousCode: SlotCode = 'u';
  let newlyUnlocked: AchievementId[] = [];

  await db.transaction(
    'rw',
    [
      db.profile,
      db.prayerMonths,
      db.qazaTransactions,
      db.goalSettings,
      db.earnedAchievements,
      db.balanceSnapshots,
      db.historicalAdjustments,
    ],
    async () => {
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
    }
  );

  return { previousCode, newlyUnlocked };
}

/**
 * Quick Qaza Logging (oldest-first automatic allocation by prayer type).
 * Never allows outstanding balance to become negative.
 * Records exact slot allocations in a QazaTransaction so it can be cleanly undone!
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

  await db.transaction(
    'rw',
    [
      db.profile,
      db.prayerMonths,
      db.qazaTransactions,
      db.goalSettings,
      db.earnedAchievements,
      db.balanceSnapshots,
    ],
    async () => {
      // Load months in chronological order
      const allMonths = await db.prayerMonths.orderBy('monthKey').toArray();
      const remainingToAllocate: PrayerCounts = { ...sanitized };
      const allocations: QazaAllocation[] = [];
      const modifiedMonths: PrayerMonthRecord[] = [];

      for (const month of allMonths) {
        if (sumPrayerCounts(remainingToAllocate) === 0) break;

        // Skip months with zero missed slots for any needed prayer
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
      if (totalApplied === 0) {
        return;
      }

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

      newlyUnlocked = await syncSnapshotAndAchievements(
        todayKey,
        0,
        totalApplied
      );
    }
  );

  return { transaction: createdTx, appliedCounts, newlyUnlocked };
}

/**
 * Safely undoes a QazaTransaction by restoring its exact allocated slots back to 'm'
 * without corrupting unrelated historical edits.
 */
export async function revertQazaTransaction(
  transactionId: string,
  todayKey: string = getTodayDateKey()
): Promise<{ revertedCount: number }> {
  let revertedCount = 0;

  await db.transaction(
    'rw',
    [
      db.profile,
      db.prayerMonths,
      db.qazaTransactions,
      db.goalSettings,
      db.earnedAchievements,
      db.balanceSnapshots,
    ],
    async () => {
      const tx = await db.qazaTransactions.get(transactionId);
      if (!tx || tx.revertedAt) return;

      // Group allocations by monthKey for minimal DB writes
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

      await syncSnapshotAndAchievements(todayKey, 0, -revertedCount);
    }
  );

  return { revertedCount };
}

export interface UnresolvedDayItem {
  dateKey: string;
  pendingPrayers: PrayerType[];
}

/**
 * Ensures today has initialized 'p' (or 'x' if exempt) slots instead of 'u',
 * and handles past unresolved days since trackingStartDate:
 * - If autoMarkMissedAfterDayEnds is ON, transitions past 'p' slots to 'm' automatically.
 * - Returns remaining unresolved past days for the End-of-Day Review prompt.
 */
export async function syncDailyTrackingAndReview(
  todayKey: string = getTodayDateKey()
): Promise<{ autoMarkedMissed: number; unresolvedPastDays: UnresolvedDayItem[] }> {
  const profile = await db.profile.get('primary');
  if (!profile || !profile.onboardingCompleted) {
    return { autoMarkedMissed: 0, unresolvedPastDays: [] };
  }

  let autoMarkedMissed = 0;
  const unresolvedPastDays: UnresolvedDayItem[] = [];

  await db.transaction(
    'rw',
    [
      db.profile,
      db.prayerMonths,
      db.exemptions,
      db.qazaTransactions,
      db.goalSettings,
      db.earnedAchievements,
      db.balanceSnapshots,
      db.historicalAdjustments,
    ],
    async () => {
      const exemptions = await db.exemptions.toArray();
      const trackingStart = profile.trackingStartDate;

      // Ensure every day from trackingStart..today exists (typically recent days)
      const modified = new Map<string, PrayerMonthRecord>();

      const getMonthMutable = async (dateKey: string) => {
        const mKey = getMonthKeyFromDateKey(dateKey);
        const cached = modified.get(mKey);
        if (cached) return cached;
        const m = await getOrCreateMonth(dateKey);
        return m;
      };

      // Walk from max(trackingStart, today - 60 days) to today to keep startup O(1)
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
        const exemptDay = isDateExempt(cursor, exemptions);
        const pendingHere: PrayerType[] = [];

        for (const prayer of PRAYER_TYPES) {
          const code = codes[prayer];
          if (cursor === todayKey) {
            if (code === 'u') {
              month = setSlotCode(month, day, prayer, exemptDay ? 'x' : 'p');
              modified.set(month.monthKey, month);
            }
          } else {
            // Past tracked day (trackingStart <= cursor < todayKey)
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
    }
  );

  return { autoMarkedMissed, unresolvedPastDays };
}

/**
 * Adds a new exemption period and marks matching non-completed slots as 'x'.
 */
export async function addExemptionPeriod(
  exemption: Omit<ExemptionPeriod, 'id' | 'createdAt'>,
  todayKey: string = getTodayDateKey()
): Promise<{ exemption: ExemptionPeriod; affectedSlots: number }> {
  const newEx: ExemptionPeriod = {
    ...exemption,
    id: makeId('ex'),
    createdAt: new Date().toISOString(),
  };

  let affectedSlots = 0;

  await db.transaction(
    'rw',
    [
      db.profile,
      db.prayerMonths,
      db.exemptions,
      db.qazaTransactions,
      db.goalSettings,
      db.earnedAchievements,
      db.balanceSnapshots,
      db.historicalAdjustments,
    ],
    async () => {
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
          if (!isDateExempt(dateKey, [newEx])) continue;
          for (const p of PRAYER_TYPES) {
            const code = getSlotCode(cur, day, p);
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
    }
  );

  return { exemption: newEx, affectedSlots };
}

/**
 * Deletes an exemption period and reverts slots that are no longer covered by any remaining exemption
 * back to 'm' (for historical days before trackingStartDate) or 'p' (for today).
 */
export async function removeExemptionPeriod(
  exemptionId: string,
  restoreAs: 'm' | 'u' = 'm',
  todayKey: string = getTodayDateKey()
): Promise<{ restoredSlots: number }> {
  let restoredSlots = 0;

  await db.transaction(
    'rw',
    [
      db.profile,
      db.prayerMonths,
      db.exemptions,
      db.qazaTransactions,
      db.goalSettings,
      db.earnedAchievements,
      db.balanceSnapshots,
      db.historicalAdjustments,
    ],
    async () => {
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
    }
  );

  return { restoredSlots };
}

/**
 * Updates the historical Qaza starting date while preserving existing completed records.
 */
export async function applyQazaStartDateChange(
  newStartDate: string,
  newOption: QazaStartOption,
  fillEarlierPeriodAs: 'm' | 'u' = 'm',
  todayKey: string = getTodayDateKey()
): Promise<{ deltaOutstanding: number }> {
  let deltaOutstanding = 0;

  await db.transaction(
    'rw',
    [
      db.profile,
      db.prayerMonths,
      db.exemptions,
      db.qazaTransactions,
      db.goalSettings,
      db.earnedAchievements,
      db.balanceSnapshots,
      db.historicalAdjustments,
    ],
    async () => {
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
    }
  );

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
  await db.transaction(
    'rw',
    [
      db.profile,
      db.prayerMonths,
      db.qazaTransactions,
      db.exemptions,
      db.historicalAdjustments,
      db.goalSettings,
      db.earnedAchievements,
      db.balanceSnapshots,
      db.appMetadata,
    ],
    async () => {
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
      ]);
    }
  );
}
