import Dexie, { type EntityTable } from 'dexie';
import {
  DEFAULT_TRACKING_MODULES,
  type AdhkarDailyLog,
  type AdhkarFavorite,
  type AppMetadata,
  type BalanceSnapshot,
  type CustomDhikrItem,
  type CustomDhikrLog,
  type DailyAdhkarRoutineItem,
  type EarnedAchievement,
  type ExemptionPeriod,
  type GoalSettings,
  type HistoricalAdjustment,
  type PrayerMonthRecord,
  type QazaTransaction,
  type QuranAyahProgress,
  type QuranBookmark,
  type QuranCacheEntry,
  type QuranFavoriteSurah,
  type QuranListeningLog,
  type QuranReaderSettings,
  type QuranSession,
  type UserProfile,
  type XpTransaction,
} from '../domain/types';

export const CURRENT_SCHEMA_VERSION = 6;
export const APP_VERSION = '2.3.0';

export function createDefaultQuranSettings(nowIso = new Date().toISOString()): QuranReaderSettings {
  return {
    id: 'primary',
    dailyAyahGoal: 10,
    readingMode: 'ayah',
    readerSurface: 'theme',
    distractionFree: false,
    tajweedEnabled: false,
    showTranslation: true,
    showTransliteration: true,
    translationId: 20,
    arabicFontSize: 30,
    translationFontSize: 15,
    lineHeightScale: 2.25,
    playbackSpeed: 1,
    repeatMode: 'none',
    volume: 1,
    lastReadSurah: 1,
    lastReadAyah: 1,
    updatedAt: nowIso,
  };
}

export class SalahJournalDatabase extends Dexie {
  profile!: EntityTable<UserProfile, 'id'>;
  prayerMonths!: EntityTable<PrayerMonthRecord, 'monthKey'>;
  qazaTransactions!: EntityTable<QazaTransaction, 'id'>;
  exemptions!: EntityTable<ExemptionPeriod, 'id'>;
  historicalAdjustments!: EntityTable<HistoricalAdjustment, 'id'>;
  goalSettings!: EntityTable<GoalSettings, 'id'>;
  earnedAchievements!: EntityTable<EarnedAchievement, 'id'>;
  balanceSnapshots!: EntityTable<BalanceSnapshot, 'dateKey'>;
  appMetadata!: EntityTable<AppMetadata, 'key'>;
  // v3 tables: Adhkar, Custom Dhikr, Quran Timer, Unified XP Ledger
  adhkarLogs!: EntityTable<AdhkarDailyLog, 'id'>;
  adhkarFavorites!: EntityTable<AdhkarFavorite, 'adhkarId'>;
  customDhikr!: EntityTable<CustomDhikrItem, 'id'>;
  customDhikrLogs!: EntityTable<CustomDhikrLog, 'id'>;
  quranSessions!: EntityTable<QuranSession, 'id'>;
  xpTransactions!: EntityTable<XpTransaction, 'id'>;
  // v4 tables: Interactive Quran Reader progress, bookmarks, settings, offline content cache & listening log
  quranProgress!: EntityTable<QuranAyahProgress, 'ayahKey'>;
  quranBookmarks!: EntityTable<QuranBookmark, 'id'>;
  quranFavoriteSurahs!: EntityTable<QuranFavoriteSurah, 'surahNumber'>;
  quranSettings!: EntityTable<QuranReaderSettings, 'id'>;
  quranCache!: EntityTable<QuranCacheEntry, 'cacheKey'>;
  quranListeningLogs!: EntityTable<QuranListeningLog, 'id'>;
  // v6 table: Personalized My Daily Adhkar routine (separate from full Adhkar Library)
  adhkarRoutine!: EntityTable<DailyAdhkarRoutineItem, 'adhkarId'>;

  constructor(name = 'SalahJournalDB') {
    super(name);

    this.version(1).stores({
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

    this.version(2)
      .stores({
        profile: 'id',
        prayerMonths: 'monthKey, year',
        qazaTransactions: 'id, createdAt, dateKey, revertedAt',
        exemptions: 'id, category, mode, startDate',
        historicalAdjustments: 'id, createdAt, kind',
        goalSettings: 'id',
        earnedAchievements: 'id, unlockedAt',
        balanceSnapshots: 'dateKey',
        appMetadata: 'key',
      })
      .upgrade(async (tx) => {
        const profiles = tx.table<UserProfile>('profile');
        await profiles.toCollection().modify((p) => {
          if (typeof p.reducedMotion !== 'boolean') p.reducedMotion = false;
          if (typeof p.highContrast !== 'boolean') p.highContrast = false;
          if (typeof p.backupReminderDays !== 'number') p.backupReminderDays = 14;
          if (p.lastBackupAt === undefined) p.lastBackupAt = null;
        });

        const meta = tx.table<AppMetadata>('appMetadata');
        await meta.put({ key: 'schemaVersion', value: '2' });
      });

    // Version 3: Add Ibadah tracking tables (Adhkar, Custom Dhikr, Quran Timer, XP Ledger)
    // Preserves 100% of existing v1/v2 user data safely!
    this.version(3)
      .stores({
        profile: 'id',
        prayerMonths: 'monthKey, year',
        qazaTransactions: 'id, createdAt, dateKey, revertedAt',
        exemptions: 'id, category, mode, startDate, isActive',
        historicalAdjustments: 'id, createdAt, kind',
        goalSettings: 'id',
        earnedAchievements: 'id, unlockedAt',
        balanceSnapshots: 'dateKey',
        appMetadata: 'key',
        adhkarLogs: 'id, dateKey, adhkarId, category',
        adhkarFavorites: 'adhkarId',
        customDhikr: 'id, createdAt',
        customDhikrLogs: 'id, dateKey, dhikrId',
        quranSessions: 'id, dateKey, status, createdAt',
        xpTransactions: 'id, &sourceKey, dateKey, sourceType, createdAt',
      })
      .upgrade(async (tx) => {
        const profiles = tx.table<UserProfile>('profile');
        await profiles.toCollection().modify((p) => {
          if (typeof p.dailyQuranGoalMinutes !== 'number') {
            p.dailyQuranGoalMinutes = 15;
          }
        });

        const snapshots = tx.table<BalanceSnapshot>('balanceSnapshots');
        await snapshots.toCollection().modify((s) => {
          if (typeof s.remainingFullDays !== 'number') {
            s.remainingFullDays = Math.ceil((s.outstandingTotal || 0) / 5);
          }
          if (typeof s.completedFullDays !== 'number') {
            s.completedFullDays = Math.floor((s.recoveredTotal || 0) / 5);
          }
        });

        const meta = tx.table<AppMetadata>('appMetadata');
        await meta.put({
          key: 'schemaVersion',
          value: '3',
        });
      });

    // Version 4: Add Interactive Quran Reader tables (progress, bookmarks, favorite Surahs, settings, local cache, listening logs)
    // Preserves 100% of existing v1/v2/v3 user data safely!
    this.version(4)
      .stores({
        profile: 'id',
        prayerMonths: 'monthKey, year',
        qazaTransactions: 'id, createdAt, dateKey, revertedAt',
        exemptions: 'id, category, mode, startDate, isActive',
        historicalAdjustments: 'id, createdAt, kind',
        goalSettings: 'id',
        earnedAchievements: 'id, unlockedAt',
        balanceSnapshots: 'dateKey',
        appMetadata: 'key',
        adhkarLogs: 'id, dateKey, adhkarId, category',
        adhkarFavorites: 'adhkarId',
        customDhikr: 'id, createdAt',
        customDhikrLogs: 'id, dateKey, dhikrId',
        quranSessions: 'id, dateKey, status, createdAt',
        xpTransactions: 'id, &sourceKey, dateKey, sourceType, createdAt',
        quranProgress: 'ayahKey, surahNumber, juzNumber, lastReadDateKey, lastReadAt',
        quranBookmarks: 'id, ayahKey, surahNumber, folder, createdAt',
        quranFavoriteSurahs: 'surahNumber',
        quranSettings: 'id',
        quranCache: 'cacheKey, kind, updatedAt',
        quranListeningLogs: 'id, dateKey, surahNumber, createdAt',
      })
      .upgrade(async (tx) => {
        const qSettings = tx.table<QuranReaderSettings>('quranSettings');
        const existing = await qSettings.get('primary');
        if (!existing) {
          await qSettings.put(createDefaultQuranSettings());
        }
        const meta = tx.table<AppMetadata>('appMetadata');
        await meta.put({
          key: 'schemaVersion',
          value: '4',
        });
      });

    // Version 5: Add profile personalization (gender, exemptionTrackingEnabled, enabledModules)
    // Preserves 100% of existing v1–v4 user records with all modules enabled by default!
    this.version(5)
      .stores({
        profile: 'id',
        prayerMonths: 'monthKey, year',
        qazaTransactions: 'id, createdAt, dateKey, revertedAt',
        exemptions: 'id, category, mode, startDate, isActive',
        historicalAdjustments: 'id, createdAt, kind',
        goalSettings: 'id',
        earnedAchievements: 'id, unlockedAt',
        balanceSnapshots: 'dateKey',
        appMetadata: 'key',
        adhkarLogs: 'id, dateKey, adhkarId, category',
        adhkarFavorites: 'adhkarId',
        customDhikr: 'id, createdAt',
        customDhikrLogs: 'id, dateKey, dhikrId',
        quranSessions: 'id, dateKey, status, createdAt',
        xpTransactions: 'id, &sourceKey, dateKey, sourceType, createdAt',
        quranProgress: 'ayahKey, surahNumber, juzNumber, lastReadDateKey, lastReadAt',
        quranBookmarks: 'id, ayahKey, surahNumber, folder, createdAt',
        quranFavoriteSurahs: 'surahNumber',
        quranSettings: 'id',
        quranCache: 'cacheKey, kind, updatedAt',
        quranListeningLogs: 'id, dateKey, surahNumber, createdAt',
      })
      .upgrade(async (tx) => {
        const profiles = tx.table<UserProfile>('profile');
        await profiles.toCollection().modify((p) => {
          if (!p.gender) p.gender = 'prefer-not-to-say';
          if (typeof p.exemptionTrackingEnabled !== 'boolean') {
            p.exemptionTrackingEnabled = true;
          }
          if (!p.enabledModules) {
            p.enabledModules = { ...DEFAULT_TRACKING_MODULES };
          }
        });
        const meta = tx.table<AppMetadata>('appMetadata');
        await meta.put({
          key: 'schemaVersion',
          value: '5',
        });
      });

    // Version 6: Add personalized My Daily Adhkar routine table (preserves 100% of v1–v5 user data)
    this.version(6)
      .stores({
        profile: 'id',
        prayerMonths: 'monthKey, year',
        qazaTransactions: 'id, createdAt, dateKey, revertedAt',
        exemptions: 'id, category, mode, startDate, isActive',
        historicalAdjustments: 'id, createdAt, kind',
        goalSettings: 'id',
        earnedAchievements: 'id, unlockedAt',
        balanceSnapshots: 'dateKey',
        appMetadata: 'key',
        adhkarLogs: 'id, dateKey, adhkarId, category',
        adhkarFavorites: 'adhkarId',
        adhkarRoutine: 'adhkarId, schedule, order',
        customDhikr: 'id, createdAt',
        customDhikrLogs: 'id, dateKey, dhikrId',
        quranSessions: 'id, dateKey, status, createdAt',
        xpTransactions: 'id, &sourceKey, dateKey, sourceType, createdAt',
        quranProgress: 'ayahKey, surahNumber, juzNumber, lastReadDateKey, lastReadAt',
        quranBookmarks: 'id, ayahKey, surahNumber, folder, createdAt',
        quranFavoriteSurahs: 'surahNumber',
        quranSettings: 'id',
        quranCache: 'cacheKey, kind, updatedAt',
        quranListeningLogs: 'id, dateKey, surahNumber, createdAt',
      })
      .upgrade(async (tx) => {
        const meta = tx.table<AppMetadata>('appMetadata');
        await meta.put({
          key: 'schemaVersion',
          value: String(CURRENT_SCHEMA_VERSION),
        });
      });
  }
}

export const db = new SalahJournalDatabase();
