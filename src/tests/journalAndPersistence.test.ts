import { beforeEach, describe, expect, it } from 'vitest';
import Dexie from 'dexie';
import { db, SalahJournalDatabase } from '../db/database';
import {
  addExemptionPeriod,
  completeOnboarding,
  logQuickQaza,
  removeExemptionPeriod,
  resetAllApplicationData,
  revertQazaTransaction,
  setDailyPrayerStatus,
  syncDailyTrackingAndReview,
} from '../services/journalService';
import {
  createBackupPayload,
  restoreBackupPayload,
  validateBackupJson,
} from '../services/backupService';
import { createDefaultGoalSettings } from '../services/goalEngine';
import { computeQazaSummary, getSlotCode } from '../services/monthSlots';
import { PRAYER_TYPES } from '../domain/types';

describe('Journal Service, IndexedDB Persistence, Achievements & Backup', () => {
  const TODAY = '2026-04-10';

  beforeEach(async () => {
    await resetAllApplicationData();
  });

  async function seedBasicJournal(startDate = '2026-04-01') {
    return completeOnboarding({
      name: 'Layla',
      dateOfBirth: '2000-01-01',
      theme: 'matcha',
      qazaStartOption: 'custom',
      qazaStartDate: startDate,
      todayDateKey: TODAY,
      estimation: {
        qazaStartDate: startDate,
        todayDateKey: TODAY,
        baseClassification: 'estimated-missed',
        estimatedAlreadyCompletedPercent: 0,
        knownCompletedRanges: [],
        exemptions: [],
      },
      goalSettings: createDefaultGoalSettings(),
    });
  }

  it('persists onboarding, transitions daily prayer statuses without duplicates, and syncs Qaza balance', async () => {
    await seedBasicJournal('2026-04-08'); // Apr 8, 9 -> 2 days * 5 = 10 initial Qaza; Apr 10 pending

    let months = await db.prayerMonths.toArray();
    let summary = computeQazaSummary(months);
    expect(summary.totalOutstanding).toBe(10);

    // Mark today's Fajr as missed -> automatically adds 1 to Qaza
    await setDailyPrayerStatus(TODAY, 'fajr', 'missed', TODAY);
    // Repeating same status never creates duplicates
    await setDailyPrayerStatus(TODAY, 'fajr', 'missed', TODAY);

    months = await db.prayerMonths.toArray();
    summary = computeQazaSummary(months);
    expect(summary.totalOutstanding).toBe(11);
    expect(summary.outstandingByPrayer.fajr).toBe(3);

    // Correcting missed Fajr to completed automatically reduces Qaza back to 10
    await setDailyPrayerStatus(TODAY, 'fajr', 'completed', TODAY);
    months = await db.prayerMonths.toArray();
    summary = computeQazaSummary(months);
    expect(summary.totalOutstanding).toBe(10);
  });

  it('allocates Quick Qaza oldest-first, prevents negative balance, and undoes transactions cleanly', async () => {
    await seedBasicJournal('2026-04-08'); // Apr 8, 9 -> 2 of each prayer (10 total)

    // Attempt to log 5 Fajr when only 2 are outstanding -> caps safely at 2 (never negative!)
    const res = await logQuickQaza(
      { fajr: 5, dhuhr: 1, asr: 0, maghrib: 0, isha: 0 },
      { todayKey: TODAY, note: 'Morning session' }
    );

    expect(res.appliedCounts.fajr).toBe(2);
    expect(res.appliedCounts.dhuhr).toBe(1);
    expect(res.transaction).not.toBeNull();
    expect(res.newlyUnlocked).toContain('first-step');

    let apr = (await db.prayerMonths.get('2026-04'))!;
    // Oldest Fajr (Apr 8 & Apr 9) and oldest Dhuhr (Apr 8) are now 'q'
    expect(getSlotCode(apr, 8, 'fajr')).toBe('q');
    expect(getSlotCode(apr, 9, 'fajr')).toBe('q');
    expect(getSlotCode(apr, 8, 'dhuhr')).toBe('q');
    expect(getSlotCode(apr, 9, 'dhuhr')).toBe('m');

    const summaryAfter = computeQazaSummary([apr]);
    expect(summaryAfter.totalOutstanding).toBe(7);
    expect(summaryAfter.totalRecovered).toBe(3);

    // Undo the transaction -> restores exact slots back to 'm'!
    const undoRes = await revertQazaTransaction(res.transaction!.id, TODAY);
    expect(undoRes.revertedCount).toBe(3);

    apr = (await db.prayerMonths.get('2026-04'))!;
    expect(getSlotCode(apr, 8, 'fajr')).toBe('m');
    expect(getSlotCode(apr, 9, 'fajr')).toBe('m');
    expect(getSlotCode(apr, 8, 'dhuhr')).toBe('m');
    expect(computeQazaSummary([apr]).totalOutstanding).toBe(10);
  });

  it('unlocks Peaceful Day, Little Bloom, Completed Chapter, Year of Progress, Journey Complete and NEVER revokes earned stickers', async () => {
    await seedBasicJournal('2026-04-08'); // 10 Qaza in Apr 2026

    // Complete all 5 prayers today -> Peaceful Day
    for (const p of PRAYER_TYPES) {
      await setDailyPrayerStatus(TODAY, p, 'completed', TODAY);
    }

    // Clear all 10 Qaza prayers -> First Step, Little Bloom, Completed Chapter, Year of Progress, Journey Complete!
    await logQuickQaza(
      { fajr: 2, dhuhr: 2, asr: 2, maghrib: 2, isha: 2 },
      { todayKey: TODAY }
    );

    const earnedIds = (await db.earnedAchievements.toArray()).map((a) => a.id);
    expect(earnedIds).toContain('peaceful-day');
    expect(earnedIds).toContain('first-step');
    expect(earnedIds).toContain('little-bloom');
    expect(earnedIds).toContain('completed-chapter');
    expect(earnedIds).toContain('year-of-progress');
    expect(earnedIds).toContain('journey-complete');

    // Now mark a prayer missed -> earned achievements must NOT be removed!
    await setDailyPrayerStatus(TODAY, 'isha', 'missed', TODAY);
    const earnedAfterMiss = (await db.earnedAchievements.toArray()).map((a) => a.id);
    expect(earnedAfterMiss).toContain('peaceful-day');
    expect(earnedAfterMiss).toContain('journey-complete');
  });

  it('supports End-of-Day review and optional automatic missed conversion', async () => {
    await seedBasicJournal('2026-04-09');
    // Move to next day without completing Apr 10 prayers
    const nextDay = '2026-04-11';
    const reviewOff = await syncDailyTrackingAndReview(nextDay);
    expect(reviewOff.autoMarkedMissed).toBe(0);
    expect(reviewOff.unresolvedPastDays.some((d) => d.dateKey === '2026-04-10')).toBe(true);

    // Enable auto-mark missed and sync again
    const profile = (await db.profile.get('primary'))!;
    await db.profile.put({ ...profile, autoMarkMissedAfterDayEnds: true });
    const reviewOn = await syncDailyTrackingAndReview(nextDay);
    expect(reviewOn.autoMarkedMissed).toBe(5);
    expect(reviewOn.unresolvedPastDays).toHaveLength(0);
  });

  it('applies and removes exemption periods accurately', async () => {
    await seedBasicJournal('2026-04-05'); // 5 days * 5 = 25 Qaza
    const { exemption, affectedSlots } = await addExemptionPeriod(
      {
        category: 'menstruation',
        mode: 'range',
        label: 'April cycle',
        startDate: '2026-04-06',
        endDate: '2026-04-07',
      },
      TODAY
    );
    expect(affectedSlots).toBe(10); // 2 days * 5
    let summary = computeQazaSummary(await db.prayerMonths.toArray());
    expect(summary.totalOutstanding).toBe(15);
    expect(summary.totalExempt).toBe(10);

    await removeExemptionPeriod(exemption.id, 'm', TODAY);
    summary = computeQazaSummary(await db.prayerMonths.toArray());
    expect(summary.totalOutstanding).toBe(25);
  });

  it('exports, validates, and atomically restores backups while rejecting corrupted files', async () => {
    await seedBasicJournal('2026-04-08');
    await logQuickQaza({ fajr: 1, dhuhr: 1, asr: 0, maghrib: 0, isha: 0 }, { todayKey: TODAY });

    const payload = await createBackupPayload();
    const json = JSON.stringify(payload);
    const valid = validateBackupJson(json);
    expect(valid.ok).toBe(true);
    if (valid.ok) {
      expect(valid.preview.userName).toBe('Layla');
      expect(valid.preview.totalRecovered).toBe(2);
      expect(valid.preview.totalOutstanding).toBe(8);
    }

    // Reject bad JSON and corrupted records
    expect(validateBackupJson('not json').ok).toBe(false);
    expect(validateBackupJson(JSON.stringify({ app: 'other' })).ok).toBe(false);

    // Wipe DB and restore backup
    await resetAllApplicationData();
    expect(await db.profile.get('primary')).toBeUndefined();

    if (valid.ok) {
      await restoreBackupPayload(valid.payload);
    }
    const restoredProfile = await db.profile.get('primary');
    expect(restoredProfile?.name).toBe('Layla');
    const restoredSummary = computeQazaSummary(await db.prayerMonths.toArray());
    expect(restoredSummary.totalRecovered).toBe(2);
    expect(restoredSummary.totalOutstanding).toBe(8);
  });

  it('migrates database cleanly from v1 to v2 while preserving user records', async () => {
    const migName = `SalahJournalMigTest_${Date.now()}`;
    const v1 = new Dexie(migName);
    v1.version(1).stores({
      profile: 'id',
      prayerMonths: 'monthKey, year',
      qazaTransactions: 'id, createdAt, dateKey, revertedAt',
      exemptions: 'id, category, mode, startDate',
      historicalAdjustments: 'id, createdAt, kind',
      goalSettings: 'id',
      earnedAchievements: 'id, unlockedAt',
      balanceSnapshots: 'dateKey',
      appMetadata: 'key',
    });
    await v1.open();
    await v1.table('profile').put({
      id: 'primary',
      name: 'Nadia',
      dateOfBirth: '1999-05-05',
      qazaStartOption: 'age10',
      qazaStartDate: '2009-05-05',
      trackingStartDate: '2026-01-01',
      theme: 'coffee',
      onboardingCompleted: true,
      autoMarkMissedAfterDayEnds: false,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    });
    v1.close();

    // Open with v6 SalahJournalDatabase -> triggers v1->v2->v3->v4->v5->v6 upgrades cleanly!
    const v6 = new SalahJournalDatabase(migName);
    await v6.open();
    const migrated = await v6.profile.get('primary');
    expect(migrated?.name).toBe('Nadia');
    expect(migrated?.reducedMotion).toBe(false);
    expect(migrated?.highContrast).toBe(false);
    expect(migrated?.backupReminderDays).toBe(14);
    expect(migrated?.dailyQuranGoalMinutes).toBe(15);
    expect(migrated?.gender).toBe('prefer-not-to-say');
    expect(migrated?.exemptionTrackingEnabled).toBe(true);
    expect(migrated?.enabledModules).toEqual({
      dailySalah: true,
      qaza: true,
      adhkar: true,
      quran: true,
    });
    const qSettings = await v6.quranSettings.get('primary');
    expect(qSettings?.dailyAyahGoal).toBe(10);
    expect(await v6.adhkarRoutine.toArray()).toEqual([]);
    const meta = await v6.appMetadata.get('schemaVersion');
    expect(meta?.value).toBe('6');

    await v6.delete();
  });
});
