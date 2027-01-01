import Dexie, { type EntityTable } from 'dexie';
import type {
  AdhkarDailyLog,
  AdhkarFavorite,
  AppMetadata,
  BalanceSnapshot,
  CustomDhikrItem,
  CustomDhikrLog,
  EarnedAchievement,
  ExemptionPeriod,
  GoalSettings,
  HistoricalAdjustment,
  PrayerMonthRecord,
  QazaTransaction,
  QuranSession,
  UserProfile,
  XpTransaction,
} from '../domain/types';

export const CURRENT_SCHEMA_VERSION = 3;
export const APP_VERSION = '2.0.0';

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
          value: String(CURRENT_SCHEMA_VERSION),
        });
      });
  }
}

export const db = new SalahJournalDatabase();
