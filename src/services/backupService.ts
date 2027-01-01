import {
  APP_VERSION,
  CURRENT_SCHEMA_VERSION,
  createDefaultQuranSettings,
  db,
} from '../db/database';
import { DEFAULT_TRACKING_MODULES, type BackupPayload } from '../domain/types';
import { computeQazaSummary } from './monthSlots';

export interface BackupPreview {
  userName: string;
  theme: string;
  qazaStartDate: string;
  exportedAt: string;
  schemaVersion: number;
  monthsCount: number;
  transactionsCount: number;
  exemptionsCount: number;
  achievementsCount: number;
  totalOutstanding: number;
  totalRecovered: number;
  totalXp: number;
  quranSessionsCount: number;
}

export type BackupValidationResult =
  | { ok: true; payload: BackupPayload; preview: BackupPreview }
  | { ok: false; error: string };

export async function createBackupPayload(): Promise<BackupPayload> {
  const [
    profile,
    prayerMonths,
    qazaTransactions,
    exemptions,
    historicalAdjustments,
    goalSettings,
    earnedAchievements,
    balanceSnapshots,
    appMetadata,
    adhkarLogs,
    adhkarFavorites,
    adhkarRoutine,
    customDhikr,
    customDhikrLogs,
    quranSessions,
    xpTransactions,
    quranProgress,
    quranBookmarks,
    quranFavoriteSurahs,
    quranSettings,
    quranListeningLogs,
  ] = await Promise.all([
    db.profile.get('primary'),
    db.prayerMonths.toArray(),
    db.qazaTransactions.toArray(),
    db.exemptions.toArray(),
    db.historicalAdjustments.toArray(),
    db.goalSettings.get('primary'),
    db.earnedAchievements.toArray(),
    db.balanceSnapshots.toArray(),
    db.appMetadata.toArray(),
    db.adhkarLogs.toArray(),
    db.adhkarFavorites.toArray(),
    db.adhkarRoutine.toArray(),
    db.customDhikr.toArray(),
    db.customDhikrLogs.toArray(),
    db.quranSessions.toArray(),
    db.xpTransactions.toArray(),
    // NOTE: db.quranCache and downloaded Cache API audio are intentionally EXCLUDED from backups/sync!
    db.quranProgress.toArray(),
    db.quranBookmarks.toArray(),
    db.quranFavoriteSurahs.toArray(),
    db.quranSettings.get('primary'),
    db.quranListeningLogs.toArray(),
  ]);

  const nowIso = new Date().toISOString();

  if (profile) {
    await db.profile.put({
      ...profile,
      lastBackupAt: nowIso,
      updatedAt: nowIso,
    });
  }

  return {
    app: 'salah-journal',
    schemaVersion: CURRENT_SCHEMA_VERSION,
    appVersion: APP_VERSION,
    exportedAt: nowIso,
    data: {
      profile: profile ? { ...profile, lastBackupAt: nowIso } : null,
      prayerMonths,
      qazaTransactions,
      exemptions,
      historicalAdjustments,
      goalSettings: goalSettings ?? null,
      earnedAchievements,
      balanceSnapshots,
      appMetadata,
      adhkarLogs,
      adhkarFavorites,
      adhkarRoutine,
      customDhikr,
      customDhikrLogs,
      quranSessions,
      xpTransactions,
      quranProgress,
      quranBookmarks,
      quranFavoriteSurahs,
      quranSettings: quranSettings ?? null,
      quranListeningLogs,
    },
  };
}

export function validateBackupJson(rawText: string): BackupValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      error: 'This file is not valid JSON. Please choose a Salah Journal backup file.',
    };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Backup file structure is empty or invalid.' };
  }

  const obj = parsed as Partial<BackupPayload>;
  if (obj.app !== 'salah-journal') {
    return { ok: false, error: 'This JSON file is not a Salah Journal backup.' };
  }

  if (typeof obj.schemaVersion !== 'number' || obj.schemaVersion < 1) {
    return { ok: false, error: 'Backup file is missing a valid schema version.' };
  }

  if (obj.schemaVersion > CURRENT_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `This backup was created by a newer schema version (v${obj.schemaVersion}). Please update Salah Journal before importing.`,
    };
  }

  if (!obj.data || typeof obj.data !== 'object') {
    return { ok: false, error: 'Backup file is missing its data section.' };
  }

  const data = obj.data;
  if (!Array.isArray(data.prayerMonths)) {
    return { ok: false, error: 'Backup file is missing valid prayer month records.' };
  }

  for (const m of data.prayerMonths) {
    if (
      !m ||
      typeof m.monthKey !== 'string' ||
      typeof m.slots !== 'string' ||
      typeof m.daysInMonth !== 'number' ||
      m.slots.length !== m.daysInMonth * 5
    ) {
      return {
        ok: false,
        error: `Corrupted month record detected in backup (${String(m?.monthKey ?? 'unknown')}).`,
      };
    }
  }

  const normalizedPayload: BackupPayload = {
    app: 'salah-journal',
    schemaVersion: obj.schemaVersion,
    appVersion: typeof obj.appVersion === 'string' ? obj.appVersion : APP_VERSION,
    exportedAt:
      typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    data: {
      profile: data.profile ?? null,
      prayerMonths: data.prayerMonths,
      qazaTransactions: Array.isArray(data.qazaTransactions) ? data.qazaTransactions : [],
      exemptions: Array.isArray(data.exemptions) ? data.exemptions : [],
      historicalAdjustments: Array.isArray(data.historicalAdjustments)
        ? data.historicalAdjustments
        : [],
      goalSettings: data.goalSettings ?? null,
      earnedAchievements: Array.isArray(data.earnedAchievements)
        ? data.earnedAchievements
        : [],
      balanceSnapshots: Array.isArray(data.balanceSnapshots) ? data.balanceSnapshots : [],
      appMetadata: Array.isArray(data.appMetadata) ? data.appMetadata : [],
      adhkarLogs: Array.isArray(data.adhkarLogs) ? data.adhkarLogs : [],
      adhkarFavorites: Array.isArray(data.adhkarFavorites) ? data.adhkarFavorites : [],
      adhkarRoutine: Array.isArray(data.adhkarRoutine) ? data.adhkarRoutine : [],
      customDhikr: Array.isArray(data.customDhikr) ? data.customDhikr : [],
      customDhikrLogs: Array.isArray(data.customDhikrLogs) ? data.customDhikrLogs : [],
      quranSessions: Array.isArray(data.quranSessions) ? data.quranSessions : [],
      xpTransactions: Array.isArray(data.xpTransactions) ? data.xpTransactions : [],
      quranProgress: Array.isArray(data.quranProgress) ? data.quranProgress : [],
      quranBookmarks: Array.isArray(data.quranBookmarks) ? data.quranBookmarks : [],
      quranFavoriteSurahs: Array.isArray(data.quranFavoriteSurahs) ? data.quranFavoriteSurahs : [],
      quranSettings: data.quranSettings ?? null,
      quranListeningLogs: Array.isArray(data.quranListeningLogs) ? data.quranListeningLogs : [],
    },
  };

  const summary = computeQazaSummary(normalizedPayload.data.prayerMonths);
  const totalXp = (normalizedPayload.data.xpTransactions ?? []).reduce(
    (acc, t) => acc + t.amount,
    0
  );

  return {
    ok: true,
    payload: normalizedPayload,
    preview: {
      userName: normalizedPayload.data.profile?.name || 'Unnamed Journal',
      theme: normalizedPayload.data.profile?.theme || 'matcha',
      qazaStartDate: normalizedPayload.data.profile?.qazaStartDate || 'Not set',
      exportedAt: normalizedPayload.exportedAt,
      schemaVersion: normalizedPayload.schemaVersion,
      monthsCount: normalizedPayload.data.prayerMonths.length,
      transactionsCount: normalizedPayload.data.qazaTransactions.filter((t) => !t.revertedAt)
        .length,
      exemptionsCount: normalizedPayload.data.exemptions.length,
      achievementsCount: normalizedPayload.data.earnedAchievements.length,
      totalOutstanding: summary.totalOutstanding,
      totalRecovered: summary.totalRecovered,
      totalXp,
      quranSessionsCount: (normalizedPayload.data.quranSessions ?? []).length,
    },
  };
}

export async function restoreBackupPayload(payload: BackupPayload): Promise<void> {
  if (payload.app !== 'salah-journal') {
    throw new Error('Invalid backup payload.');
  }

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
      db.quranListeningLogs,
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
        db.adhkarLogs.clear(),
        db.adhkarFavorites.clear(),
        db.adhkarRoutine.clear(),
        db.customDhikr.clear(),
        db.customDhikrLogs.clear(),
        db.quranSessions.clear(),
        db.xpTransactions.clear(),
        db.quranProgress.clear(),
        db.quranBookmarks.clear(),
        db.quranFavoriteSurahs.clear(),
        db.quranSettings.clear(),
        db.quranListeningLogs.clear(),
      ]);

      if (payload.data.profile) {
        await db.profile.put({
          ...payload.data.profile,
          id: 'primary',
          gender: payload.data.profile.gender ?? 'prefer-not-to-say',
          exemptionTrackingEnabled:
            typeof payload.data.profile.exemptionTrackingEnabled === 'boolean'
              ? payload.data.profile.exemptionTrackingEnabled
              : true,
          enabledModules: payload.data.profile.enabledModules ?? {
            ...DEFAULT_TRACKING_MODULES,
          },
          reducedMotion: Boolean(payload.data.profile.reducedMotion),
          highContrast: Boolean(payload.data.profile.highContrast),
          dailyQuranGoalMinutes:
            typeof payload.data.profile.dailyQuranGoalMinutes === 'number'
              ? payload.data.profile.dailyQuranGoalMinutes
              : 15,
          backupReminderDays:
            typeof payload.data.profile.backupReminderDays === 'number'
              ? payload.data.profile.backupReminderDays
              : 14,
          lastBackupAt: payload.data.profile.lastBackupAt ?? payload.exportedAt,
        });
      }

      if (payload.data.prayerMonths.length > 0)
        await db.prayerMonths.bulkPut(payload.data.prayerMonths);
      if (payload.data.qazaTransactions.length > 0)
        await db.qazaTransactions.bulkPut(payload.data.qazaTransactions);
      if (payload.data.exemptions.length > 0)
        await db.exemptions.bulkPut(payload.data.exemptions);
      if (payload.data.historicalAdjustments.length > 0)
        await db.historicalAdjustments.bulkPut(payload.data.historicalAdjustments);
      if (payload.data.goalSettings)
        await db.goalSettings.put({ ...payload.data.goalSettings, id: 'primary' });
      if (payload.data.earnedAchievements.length > 0)
        await db.earnedAchievements.bulkPut(payload.data.earnedAchievements);
      if (payload.data.balanceSnapshots.length > 0)
        await db.balanceSnapshots.bulkPut(payload.data.balanceSnapshots);
      if (payload.data.appMetadata.length > 0)
        await db.appMetadata.bulkPut(payload.data.appMetadata);
      if (payload.data.adhkarLogs && payload.data.adhkarLogs.length > 0)
        await db.adhkarLogs.bulkPut(payload.data.adhkarLogs);
      if (payload.data.adhkarFavorites && payload.data.adhkarFavorites.length > 0)
        await db.adhkarFavorites.bulkPut(payload.data.adhkarFavorites);
      if (payload.data.adhkarRoutine && payload.data.adhkarRoutine.length > 0)
        await db.adhkarRoutine.bulkPut(payload.data.adhkarRoutine);
      if (payload.data.customDhikr && payload.data.customDhikr.length > 0)
        await db.customDhikr.bulkPut(payload.data.customDhikr);
      if (payload.data.customDhikrLogs && payload.data.customDhikrLogs.length > 0)
        await db.customDhikrLogs.bulkPut(payload.data.customDhikrLogs);
      if (payload.data.quranSessions && payload.data.quranSessions.length > 0)
        await db.quranSessions.bulkPut(payload.data.quranSessions);
      if (payload.data.xpTransactions && payload.data.xpTransactions.length > 0)
        await db.xpTransactions.bulkPut(payload.data.xpTransactions);
      if (payload.data.quranProgress && payload.data.quranProgress.length > 0)
        await db.quranProgress.bulkPut(payload.data.quranProgress);
      if (payload.data.quranBookmarks && payload.data.quranBookmarks.length > 0)
        await db.quranBookmarks.bulkPut(payload.data.quranBookmarks);
      if (payload.data.quranFavoriteSurahs && payload.data.quranFavoriteSurahs.length > 0)
        await db.quranFavoriteSurahs.bulkPut(payload.data.quranFavoriteSurahs);
      if (payload.data.quranSettings) {
        await db.quranSettings.put({
          ...createDefaultQuranSettings(),
          ...payload.data.quranSettings,
          id: 'primary',
        });
      }
      if (payload.data.quranListeningLogs && payload.data.quranListeningLogs.length > 0)
        await db.quranListeningLogs.bulkPut(payload.data.quranListeningLogs);
    }
  );
}

export function triggerBackupDownload(payload: BackupPayload): void {
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const datePart = payload.exportedAt.slice(0, 10);
  const a = document.createElement('a');
  a.href = url;
  a.download = `salah-journal-backup-${datePart}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
