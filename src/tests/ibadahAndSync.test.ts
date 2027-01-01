import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../db/database';
import { VERIFIED_ADHKAR, getAdhkarByCategory } from '../data/verifiedAdhkar';
import { PRAYER_TYPES } from '../domain/types';
import { calculateLevelProgress, XP_RULES } from '../domain/xpConfig';
import { computeDailyCompletionStreak } from '../services/achievementEngine';
import { createDefaultGoalSettings } from '../services/goalEngine';
import {
  computeLiveSessionSeconds,
  createCustomDhikr,
  finishQuranSession,
  getPersistedExpandedYears,
  pauseQuranSession,
  resumeQuranSession,
  savePersistedExpandedYears,
  startQuranSession,
  updateAdhkarCount,
  updateCustomDhikrCount,
  updateQuranSessionDetails,
} from '../services/ibadahService';
import {
  completeOnboarding,
  logQuickQaza,
  resetAllApplicationData,
  setDailyPrayerStatus,
  syncDailyTrackingAndReview,
  toggleMenstruationMode,
  undoSingleQazaToday,
} from '../services/journalService';
import { computeQazaSummary, getSlotCode } from '../services/monthSlots';
import {
  decryptSyncEnvelope,
  encryptSyncEnvelope,
  SyncDecryptionError,
  type EncryptedCloudBlob,
} from '../services/syncCrypto';
import {
  buildLocalSyncEnvelope,
  runGoogleDriveSync,
  saveSyncMetadataState,
  setCloudTransportForTesting,
  setRuntimeSyncCredentials,
} from '../services/syncManager';
import { mergeSyncEnvelopes } from '../services/syncMergeEngine';
import { AuthExpiredError, type CloudDriveTransport } from '../services/googleDriveClient';

describe('Main Qaza Countdown, Menstruation Toggle, Adhkar, Quran Timer & Encrypted Sync', () => {
  const TODAY = '2026-05-10';

  beforeEach(async () => {
    await resetAllApplicationData();
  });

  async function seedUser(startDate = '2026-05-01') {
    await completeOnboarding({
      name: 'Hana',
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

  it('tracks Main Qaza Countdown by exact dates with >= 1 outstanding Qaza, never falsely dropping on single-prayer logging', async () => {
    // May 1..9 = 9 full prayer days (45 individual prayers)
    await seedUser('2026-05-01');
    let summary = computeQazaSummary(await db.prayerMonths.toArray());
    expect(summary.remainingFullDays).toBe(9);
    expect(summary.totalOutstanding).toBe(45);

    // Log 5 Isha prayers ONLY -> Isha drops from 9 to 4, total drops to 40,
    // BUT remainingFullDays MUST stay 9 because all 9 days still have F/D/A/M remaining!
    await logQuickQaza({ fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 5 }, { todayKey: TODAY });
    summary = computeQazaSummary(await db.prayerMonths.toArray());
    expect(summary.outstandingByPrayer.isha).toBe(4);
    expect(summary.totalOutstanding).toBe(40);
    expect(summary.remainingFullDays).toBe(9);
    expect(summary.completedFullDays).toBe(0);

    // Now log 1 each of Fajr, Dhuhr, Asr, Maghrib -> May 1 now has ALL 5 slots 'q'!
    await logQuickQaza({ fajr: 1, dhuhr: 1, asr: 1, maghrib: 1, isha: 0 }, { todayKey: TODAY });
    summary = computeQazaSummary(await db.prayerMonths.toArray());
    expect(summary.remainingFullDays).toBe(8);
    expect(summary.completedFullDays).toBe(1);

    // Undo 1 Fajr logged today -> May 1 Fajr flips back to 'm', remainingFullDays returns to 9!
    const undo = await undoSingleQazaToday('fajr', TODAY);
    expect(undo.undone).toBe(true);
    summary = computeQazaSummary(await db.prayerMonths.toArray());
    expect(summary.remainingFullDays).toBe(9);

    // Mark today's Fajr as missed -> creates a new date (May 10) with 'm' -> remainingFullDays increases to 10!
    await setDailyPrayerStatus(TODAY, 'fajr', 'missed', TODAY);
    summary = computeQazaSummary(await db.prayerMonths.toArray());
    expect(summary.remainingFullDays).toBe(10);
  });

  it('one-tap Menstruation toggle preserves completed/missed prayers, never adds Qaza, awards 5 daily check-in XP once, and protects streaks', async () => {
    await seedUser('2026-05-09'); // 1 historical day (5 Qaza)
    // User already prayed Fajr today before starting Menstruation mode
    await setDailyPrayerStatus(TODAY, 'fajr', 'completed', TODAY);
    await setDailyPrayerStatus(TODAY, 'dhuhr', 'missed', TODAY);

    const beforeXp = (await db.xpTransactions.toArray()).reduce((a, b) => a + b.amount, 0);
    expect(beforeXp).toBe(XP_RULES.dailySalahCompleted); // 10 XP for Fajr

    // Turn Menstruation mode ON
    await toggleMenstruationMode(true, TODAY);

    const may = (await db.prayerMonths.get('2026-05'))!;
    // Fajr ('d') and Dhuhr ('m') MUST be preserved; Asr, Maghrib, Isha become exempt ('x')!
    expect(getSlotCode(may, 10, 'fajr')).toBe('d');
    expect(getSlotCode(may, 10, 'dhuhr')).toBe('m');
    expect(getSlotCode(may, 10, 'asr')).toBe('x');
    expect(getSlotCode(may, 10, 'maghrib')).toBe('x');
    expect(getSlotCode(may, 10, 'isha')).toBe('x');

    // XP: 10 (Fajr) + 5 (daily self-care check-in) = 15 (NO Salah XP for exempt prayers!)
    const afterXp = (await db.xpTransactions.toArray()).reduce((a, b) => a + b.amount, 0);
    expect(afterXp).toBe(15);

    // Next day automatically continues exemption mode & awards 5 check-in XP once!
    const nextDay = '2026-05-11';
    await syncDailyTrackingAndReview(nextDay);
    const mayNext = (await db.prayerMonths.get('2026-05'))!;
    for (const p of PRAYER_TYPES) {
      expect(getSlotCode(mayNext, 11, p)).toBe('x');
    }
    const nextDayXp = (await db.xpTransactions.toArray()).reduce((a, b) => a + b.amount, 0);
    expect(nextDayXp).toBe(20); // +5 for May 11

    // Turning OFF on May 12 keeps May 11 exempt and sets May 12 back to pending
    await syncDailyTrackingAndReview('2026-05-12');
    await toggleMenstruationMode(false, '2026-05-12');
    const mayFinal = (await db.prayerMonths.get('2026-05'))!;
    expect(getSlotCode(mayFinal, 11, 'fajr')).toBe('x');
    expect(getSlotCode(mayFinal, 12, 'fajr')).toBe('p');

    // Streak protection: a fully exempt day between completed days does NOT break a streak!
    await setDailyPrayerStatus('2026-05-09', 'fajr', 'completed', '2026-05-12');
    for (const p of PRAYER_TYPES) {
      await setDailyPrayerStatus('2026-05-09', p, 'completed', '2026-05-12');
      await setDailyPrayerStatus('2026-05-12', p, 'completed', '2026-05-12');
    }
    // Make May 10 fully exempt to verify streak bridges May 9 -> May 10(x) -> May 11(x) -> May 12
    await setDailyPrayerStatus('2026-05-10', 'fajr', 'exempt', '2026-05-12');
    await setDailyPrayerStatus('2026-05-10', 'dhuhr', 'exempt', '2026-05-12');
    const streak = computeDailyCompletionStreak(
      await db.prayerMonths.toArray(),
      '2026-05-09',
      '2026-05-12'
    );
    expect(streak.bestStreak).toBe(2); // May 9 + May 12 bridged seamlessly across exempt May 10-11!
  });

  it('strictly enforces Quran, Sahih al-Bukhari & Sahih Muslim ONLY religious content policy across all built-in Adhkar', () => {
    expect(VERIFIED_ADHKAR.length).toBeGreaterThanOrEqual(45);
    for (const item of VERIFIED_ADHKAR) {
      expect(['The Quran', 'Sahih al-Bukhari', 'Sahih Muslim']).toContain(item.sourceCollection);
      expect(item.arabic.trim().length).toBeGreaterThan(5);
      expect(item.transliteration.trim().length).toBeGreaterThan(5);
      expect(item.translation.trim().length).toBeGreaterThan(5);
      expect(item.referenceNumber.trim().length).toBeGreaterThan(0);
      if (item.sourceCollection === 'The Quran') {
        expect(item.sourceUrl).toMatch(/^https:\/\/quran\.com\//);
      } else {
        expect(item.sourceUrl).toMatch(/^https:\/\/sunnah\.com\/(bukhari|muslim):/);
      }
      expect(item.prescribedCount).toBeGreaterThanOrEqual(1);
    }
  });

  it('auto-saves Adhkar taps, prevents duplicate collection bonus XP, and supports Custom Dhikr', async () => {
    await seedUser('2026-05-09');
    const wakingItems = getAdhkarByCategory('after-waking');
    expect(wakingItems.length).toBe(2);

    // Complete both cards in after-waking collection -> unlocks first-adhkar + awards 20 XP bonus ONCE!
    const r1 = await updateAdhkarCount(wakingItems[0]!.id, 1, TODAY);
    expect(r1.justCompletedCard).toBe(true);
    expect(r1.newlyUnlocked).toContain('first-adhkar');

    const r2 = await updateAdhkarCount(wakingItems[1]!.id, 1, TODAY);
    expect(r2.justCompletedCollection).toBe(true);

    // Extra tap does NOT re-award the 20 XP collection bonus!
    const r3 = await updateAdhkarCount(wakingItems[1]!.id, 1, TODAY);
    expect(r3.justCompletedCollection).toBe(false);

    const bonusTxs = (await db.xpTransactions.toArray()).filter(
      (t) => t.sourceType === 'adhkar-collection'
    );
    expect(bonusTxs).toHaveLength(1);
    expect(bonusTxs[0]!.amount).toBe(XP_RULES.adhkarCollectionBonus);

    // Custom Dhikr counter
    const custom = await createCustomDhikr({
      name: 'Salawat',
      targetCount: 10,
      frequency: 'daily',
    });
    const cRes = await updateCustomDhikrCount(custom.id, 3, { todayKey: TODAY });
    expect(cRes.log?.count).toBe(3);
    const cUndo = await updateCustomDhikrCount(custom.id, -1, { todayKey: TODAY });
    expect(cUndo.log?.count).toBe(2);
  });

  it('preserves timestamp-based Quran timer across pauses/reloads and awards 2 XP/min with edit support', async () => {
    await seedUser('2026-05-09');
    const t0 = 1_700_000_000_000;
    const session = await startQuranSession({ surah: 'Al-Mulk', todayKey: TODAY, nowMs: t0 });

    // Simulate 3 minutes elapsed while app was closed/backgrounded!
    expect(computeLiveSessionSeconds(session, t0 + 180_000)).toBe(180);

    const paused = await pauseQuranSession(session.id, t0 + 180_000);
    expect(paused?.accumulatedSeconds).toBe(180);

    // 5 minutes pass while paused -> must NOT add to duration!
    const resumed = await resumeQuranSession(session.id, t0 + 480_000);
    expect(computeLiveSessionSeconds(resumed!, t0 + 480_000)).toBe(180);

    // Read 2 more minutes -> finish at 5 minutes total -> 10 XP + unlocks first-quran!
    const done = await finishQuranSession(session.id, { nowMs: t0 + 600_000 });
    expect(done.session?.durationSeconds).toBe(300);
    expect(done.xpAwarded).toBe(10);
    expect(done.newlyUnlocked).toContain('first-quran');

    // User edits session duration to 15 minutes -> XP recalculates cleanly to 30!
    await updateQuranSessionDetails(session.id, { durationMinutes: 15, surah: 'Al-Mulk' });
    const qXp = await db.xpTransactions.where('sourceKey').equals(`quran:${session.id}`).first();
    expect(qXp?.amount).toBe(30);

    // Level progression check
    expect(calculateLevelProgress(0).currentLevel.name).toBe('Little Seed');
    expect(calculateLevelProgress(120).currentLevel.name).toBe('Growing Sprout');
  });

  it('persists Qaza calendar collapse state (even empty []) across reloads', async () => {
    expect(await getPersistedExpandedYears()).toBeNull();
    await savePersistedExpandedYears([]);
    expect(await getPersistedExpandedYears()).toEqual([]);
    await savePersistedExpandedYears([2025, 2024]);
    expect(await getPersistedExpandedYears()).toEqual([2025, 2024]);
  });

  it('encrypts/decrypts cloud sync envelopes, rejects wrong passphrases, merges concurrent two-device edits safely, and handles folder reuse + token expiry', async () => {
    await seedUser('2026-05-05');
    await saveSyncMetadataState({
      account: { sub: 'google-sub-123', email: 'user@example.com', name: 'Hana' },
    });

    // Mock Google Drive transport storing a single folder & single encrypted file in memory
    let folderCreations = 0;
    let storedBlob: EncryptedCloudBlob | null = null;
    let expireNextToken = false;

    const mockTransport: CloudDriveTransport = {
      async findOrCreateFolder() {
        if (expireNextToken) throw new AuthExpiredError();
        folderCreations += 1;
        return 'folder_salah_journal_1';
      },
      async findSyncFile() {
        if (expireNextToken) throw new AuthExpiredError();
        return storedBlob ? 'file_sync_1' : null;
      },
      async downloadBlob() {
        if (expireNextToken) throw new AuthExpiredError();
        return storedBlob;
      },
      async uploadBlob(_tok, _folder, _file, blob) {
        if (expireNextToken) throw new AuthExpiredError();
        storedBlob = blob;
        return 'file_sync_1';
      },
      async deleteSyncFile() {
        storedBlob = null;
      },
    };
    setCloudTransportForTesting(mockTransport);
    setRuntimeSyncCredentials({
      accessToken: 'valid-token',
      expiresAt: Date.now() + 3600_000,
      passphrase: 'calm-garden-passphrase',
    });

    // Device A logs Fajr + syncs -> creates folder & uploads encrypted blob
    await setDailyPrayerStatus(TODAY, 'fajr', 'completed', TODAY);
    const sync1 = await runGoogleDriveSync();
    expect(sync1.ok).toBe(true);
    expect(folderCreations).toBe(1);
    expect(storedBlob).not.toBeNull();
    expect(storedBlob!.ciphertextBase64).not.toContain('Hana'); // encrypted!

    // Wrong passphrase MUST fail decryption cleanly!
    await expect(
      decryptSyncEnvelope(storedBlob!, 'wrong-passphrase', 'google-sub-123')
    ).rejects.toThrow(SyncDecryptionError);

    // Correct passphrase decrypts cleanly!
    const decrypted = await decryptSyncEnvelope(
      storedBlob!,
      'calm-garden-passphrase',
      'google-sub-123'
    );
    expect(decrypted.data.profile?.name).toBe('Hana');

    // Simulate concurrent edits on Device B vs Device A:
    const devAEnvelope = await buildLocalSyncEnvelope(
      await saveSyncMetadataState({ deviceId: 'dev_A' })
    );
    // Device B completes Dhuhr + logs a Quran session independently
    await setDailyPrayerStatus(TODAY, 'dhuhr', 'completed', TODAY);
    const qSess = await startQuranSession({ surah: 'Yasin', todayKey: TODAY, nowMs: 1_700_000_000_000 });
    await finishQuranSession(qSess.id, { nowMs: 1_700_000_120_000 });
    const devBEnvelope = await buildLocalSyncEnvelope(
      await saveSyncMetadataState({ deviceId: 'dev_B' })
    );

    const { merged } = mergeSyncEnvelopes(devAEnvelope, devBEnvelope);
    // Both Fajr and Dhuhr preserved, Quran session preserved, zero duplicate XP!
    const mergedMay = merged.data.prayerMonths.find((m) => m.monthKey === '2026-05')!;
    expect(getSlotCode(mergedMay, 10, 'fajr')).toBe('d');
    expect(getSlotCode(mergedMay, 10, 'dhuhr')).toBe('d');
    expect(merged.data.quranSessions?.some((s) => s.id === qSess.id)).toBe(true);
    const xpKeys = (merged.data.xpTransactions ?? []).map((x) => x.sourceKey);
    expect(new Set(xpKeys).size).toBe(xpKeys.length);

    // Re-encrypt roundtrip check
    const reEnc = await encryptSyncEnvelope(merged, 'calm-garden-passphrase', 'google-sub-123');
    expect(reEnc.revision).toBeGreaterThan(decrypted.revision);

    // Second sync reuses cached folderId (folderCreations remains 1!)
    const sync2 = await runGoogleDriveSync();
    expect(sync2.ok).toBe(true);
    expect(folderCreations).toBe(1);

    // Token expiry handled gracefully -> 'reconnect-required'
    expireNextToken = true;
    const expiredRes = await runGoogleDriveSync();
    expect(expiredRes.ok).toBe(false);
    expect(expiredRes.status).toBe('reconnect-required');
  });
});
