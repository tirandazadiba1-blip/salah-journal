import { beforeEach, describe, expect, it } from 'vitest';
import {
  VERIFIED_ADHKAR,
  getAdhkarByCategory,
  getPopulatedAdhkarCategories,
} from '../data/verifiedAdhkar';
import { db } from '../db/database';
import {
  ACHIEVEMENT_CATALOG,
  ACHIEVEMENT_CATEGORIES,
} from '../services/achievementEngine';
import { createBackupPayload, restoreBackupPayload, validateBackupJson } from '../services/backupService';
import {
  addAdhkarToRoutine,
  isRoutineItemScheduledForDate,
  removeAdhkarFromRoutine,
  reorderAdhkarRoutineItem,
  updateAdhkarCount,
  updateAdhkarRoutineItem,
} from '../services/ibadahService';
import {
  completeOnboarding,
  logQuickQaza,
  resetAllApplicationData,
  setDailyPrayerStatus,
} from '../services/journalService';
import { createEmptyTombstones, mergeSyncEnvelopes, type SyncEnvelope } from '../services/syncMergeEngine';

const TODAY = '2026-04-12'; // Sunday

describe('Expanded Adhkar Library, My Daily Adhkar Routine & 68-Sticker Album', () => {
  beforeEach(async () => {
    await resetAllApplicationData();
    await completeOnboarding({
      name: 'Amina',
      dateOfBirth: '1998-06-15',
      gender: 'female',
      exemptionTrackingEnabled: true,
      enabledModules: { dailySalah: true, qaza: true, adhkar: true, quran: true },
      theme: 'matcha',
      qazaStartOption: 'custom',
      qazaStartDate: '2026-04-10',
      estimation: {
        qazaStartDate: '2026-04-10',
        todayDateKey: TODAY,
        baseClassification: 'estimated-missed',
        estimatedAlreadyCompletedPercent: 0,
        knownCompletedRanges: [],
        exemptions: [],
      },
      todayDateKey: TODAY,
    });
  });

  it('enforces strict Quran, Sahih al-Bukhari, and Sahih Muslim only source policy across all library entries', () => {
    const allowedSources = new Set(['The Quran', 'Sahih al-Bukhari', 'Sahih Muslim']);
    expect(VERIFIED_ADHKAR.length).toBeGreaterThanOrEqual(45);

    const seenIds = new Set<string>();
    for (const item of VERIFIED_ADHKAR) {
      expect(seenIds.has(item.id)).toBe(false);
      seenIds.add(item.id);
      expect(allowedSources.has(item.sourceCollection)).toBe(true);
      expect(item.arabic.trim().length).toBeGreaterThan(0);
      expect(item.transliteration.trim().length).toBeGreaterThan(0);
      expect(item.translation.trim().length).toBeGreaterThan(0);
      expect(item.referenceNumber.trim().length).toBeGreaterThan(0);

      if (item.sourceCollection === 'The Quran') {
        expect(item.sourceUrl.startsWith('https://quran.com/')).toBe(true);
      } else if (item.sourceCollection === 'Sahih al-Bukhari') {
        expect(item.sourceUrl.startsWith('https://sunnah.com/bukhari:')).toBe(true);
      } else if (item.sourceCollection === 'Sahih Muslim') {
        expect(item.sourceUrl.startsWith('https://sunnah.com/muslim:')).toBe(true);
      }
    }

    const categories = getPopulatedAdhkarCategories();
    expect(categories.length).toBe(17);
    const protectionCat = categories.find((c) => c.id === 'protection');
    expect(protectionCat?.subcategories?.length).toBe(5);
    for (const sub of protectionCat!.subcategories!) {
      expect(getAdhkarByCategory('protection', sub.id).length).toBeGreaterThan(0);
    }
  });

  it('starts My Daily Adhkar empty, supports routine CRUD, scheduling, reordering, personal goals, and unlocks Personal Sanctuary sticker', async () => {
    expect((await db.adhkarRoutine.toArray()).length).toBe(0);

    // Add 3 verified entries across categories -> unlocks adhkar-routine-builder
    await addAdhkarToRoutine('prot-evil-eye-ruqyah', { todayKey: TODAY });
    await addAdhkarToRoutine('rizq-huda-ghina', {
      schedule: 'weekly',
      daysOfWeek: [0, 4], // Sun & Thu
      personalTargetCount: 5,
      todayKey: TODAY,
    });
    const third = await addAdhkarToRoutine('knowledge-rabbi-zidni', { todayKey: TODAY });
    expect(third.newlyUnlocked).toContain('adhkar-routine-builder');

    const routine = (await db.adhkarRoutine.toArray()).sort((a, b) => a.order - b.order);
    expect(routine.map((r) => r.adhkarId)).toEqual([
      'prot-evil-eye-ruqyah',
      'rizq-huda-ghina',
      'knowledge-rabbi-zidni',
    ]);

    // Weekly scheduling check: 2026-04-12 is Sunday (0), 2026-04-13 is Monday (1)
    const rizqRoutine = routine.find((r) => r.adhkarId === 'rizq-huda-ghina')!;
    expect(isRoutineItemScheduledForDate(rizqRoutine, '2026-04-12')).toBe(true);
    expect(isRoutineItemScheduledForDate(rizqRoutine, '2026-04-13')).toBe(false);

    // Reorder up
    await reorderAdhkarRoutineItem('knowledge-rabbi-zidni', 'up');
    const afterReorder = (await db.adhkarRoutine.toArray()).sort((a, b) => a.order - b.order);
    expect(afterReorder.map((r) => r.adhkarId)).toEqual([
      'prot-evil-eye-ruqyah',
      'knowledge-rabbi-zidni',
      'rizq-huda-ghina',
    ]);

    // Personal repetition goal tracking (target 5 on rizq-huda-ghina)
    const countRes = await updateAdhkarCount('rizq-huda-ghina', 3, TODAY);
    expect(countRes.log?.targetCount).toBe(5);
    expect(countRes.log?.completed).toBe(false);

    const completeRes = await updateAdhkarCount('rizq-huda-ghina', 2, TODAY);
    expect(completeRes.log?.completed).toBe(true);
    expect(completeRes.newlyUnlocked).toContain('first-adhkar');

    // Update personal goal and remove an item
    await updateAdhkarRoutineItem('prot-evil-eye-ruqyah', { personalTargetCount: 3 });
    expect((await db.adhkarRoutine.get('prot-evil-eye-ruqyah'))?.personalTargetCount).toBe(3);

    await removeAdhkarFromRoutine('knowledge-rabbi-zidni');
    expect((await db.adhkarRoutine.toArray()).length).toBe(2);

    // Backup & Restore preserves adhkarRoutine
    const backup = await createBackupPayload();
    const validated = validateBackupJson(JSON.stringify(backup));
    expect(validated.ok).toBe(true);
    await resetAllApplicationData();
    if (validated.ok) await restoreBackupPayload(validated.payload);
    expect((await db.adhkarRoutine.toArray()).length).toBe(2);

    // Sync merge honors adhkarRoutine tombstones across devices
    const envA: SyncEnvelope = {
      format: 'salah-journal-sync-v1',
      schemaVersion: 6,
      revision: 2,
      deviceId: 'devA',
      accountSub: 'sub1',
      accountEmail: 'a@example.com',
      updatedAt: '2026-04-12T12:00:00Z',
      deletedIds: { ...createEmptyTombstones(), adhkarRoutine: ['prot-evil-eye-ruqyah'] },
      data: backup.data,
    };
    const envB: SyncEnvelope = {
      ...envA,
      deviceId: 'devB',
      deletedIds: createEmptyTombstones(),
    };
    const { merged } = mergeSyncEnvelopes(envA, envB);
    expect(merged.data.adhkarRoutine?.some((r) => r.adhkarId === 'prot-evil-eye-ruqyah')).toBe(
      false
    );
    expect(merged.data.adhkarRoutine?.some((r) => r.adhkarId === 'rizq-huda-ghina')).toBe(true);
  });

  it('provides at least 60 unique collectible stickers across all 7 album categories and unlocks genuinely from activity', async () => {
    expect(ACHIEVEMENT_CATALOG.length).toBeGreaterThanOrEqual(60);
    expect(ACHIEVEMENT_CATEGORIES.length).toBe(7);

    const uniqueIds = new Set(ACHIEVEMENT_CATALOG.map((a) => a.id));
    expect(uniqueIds.size).toBe(ACHIEVEMENT_CATALOG.length);

    for (const cat of ACHIEVEMENT_CATEGORIES) {
      const inCat = ACHIEVEMENT_CATALOG.filter((a) => a.category === cat.id);
      expect(inCat.length).toBeGreaterThanOrEqual(7);
    }

    // Initially zero stickers unlocked
    expect((await db.earnedAchievements.toArray()).length).toBe(0);

    // Completing 1 daily prayer unlocks salah-first
    const s1 = await setDailyPrayerStatus(TODAY, 'fajr', 'completed', TODAY);
    expect(s1.newlyUnlocked).toContain('salah-first');

    // Recovering 1 full Qaza day unlocks first-step, goal-first-qaza-day, and xp-50 (10 + 50 = 60 XP)
    const q1 = await logQuickQaza(
      { fajr: 1, dhuhr: 1, asr: 1, maghrib: 1, isha: 1 },
      { todayKey: TODAY }
    );
    expect(q1.newlyUnlocked).toContain('first-step');
    expect(q1.newlyUnlocked).toContain('goal-first-qaza-day');
    expect(q1.newlyUnlocked).toContain('xp-50');
  });
});
