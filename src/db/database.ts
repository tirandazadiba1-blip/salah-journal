import Dexie, { type EntityTable } from 'dexie';
import type {
  AppMetadata,
  BalanceSnapshot,
  EarnedAchievement,
  ExemptionPeriod,
  GoalSettings,
  HistoricalAdjustment,
  PrayerMonthRecord,
  QazaTransaction,
  UserProfile,
} from '../domain/types';

export const CURRENT_SCHEMA_VERSION = 2;
export const APP_VERSION = '1.0.0';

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

    // Version 2 migration: ensure accessibility preferences & backup reminder fields exist safely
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
        await meta.put({
          key: 'schemaVersion',
          value: String(CURRENT_SCHEMA_VERSION),
        });
      });
  }
}

export const db = new SalahJournalDatabase();
