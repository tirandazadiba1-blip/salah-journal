export const PRAYER_TYPES = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
export type PrayerType = (typeof PRAYER_TYPES)[number];

export const PRAYER_LABELS: Record<PrayerType, string> = {
  fajr: 'Fajr',
  dhuhr: 'Dhuhr',
  asr: 'Asr',
  maghrib: 'Maghrib',
  isha: 'Isha',
};

export const PRAYER_SHORT_LABELS: Record<PrayerType, string> = {
  fajr: 'F',
  dhuhr: 'D',
  asr: 'A',
  maghrib: 'M',
  isha: 'I',
};

export type ThemeId = 'matcha' | 'baby-pink' | 'baby-blue' | 'coffee';

/**
 * Compact 1-char slot status codes stored in PrayerMonthRecord.slots
 * - 'p': pending (current/active day not yet logged)
 * - 'd': completed daily prayer (prayed on its day)
 * - 'm': missed / outstanding Qaza (empty dot in Qaza Journal)
 * - 'q': recovered Qaza (filled dot in Qaza Journal)
 * - 'x': exempt (muted/crossed dot)
 * - 'u': unclassified (historically neutral dot, e.g. outside tracking range or not yet classified)
 */
export type SlotCode = 'p' | 'd' | 'm' | 'q' | 'x' | 'u';

export type DailyPrayerStatus = 'pending' | 'completed' | 'missed' | 'exempt';

export type PrayerCounts = Record<PrayerType, number>;

export type QazaStartOption = 'age7' | 'age10' | 'custom';

export interface UserProfile {
  id: 'primary';
  name: string;
  dateOfBirth: string; // YYYY-MM-DD
  qazaStartOption: QazaStartOption;
  qazaStartDate: string; // YYYY-MM-DD
  trackingStartDate: string; // YYYY-MM-DD (date user began daily tracking)
  theme: ThemeId;
  onboardingCompleted: boolean;
  autoMarkMissedAfterDayEnds: boolean;
  backupReminderDays: number; // 0 = off, e.g. 14 or 30
  lastBackupAt: string | null; // ISO timestamp
  reducedMotion: boolean;
  highContrast: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PrayerMonthRecord {
  monthKey: string; // YYYY-MM
  year: number;
  month: number; // 1..12
  daysInMonth: number;
  /** Length = daysInMonth * 5, indexed by (day - 1) * 5 + prayerIndex */
  slots: string;
  missedCounts: PrayerCounts;
  recoveredCounts: PrayerCounts;
  dailyDoneCounts: PrayerCounts;
  exemptCounts: PrayerCounts;
  unclassifiedCounts: PrayerCounts;
  updatedAt: string;
}

export interface QazaAllocation {
  date: string; // YYYY-MM-DD
  prayer: PrayerType;
  previousStatus: SlotCode;
}

export interface QazaTransaction {
  id: string;
  createdAt: string; // ISO timestamp
  dateKey: string; // YYYY-MM-DD local date when user logged it
  counts: PrayerCounts;
  totalCount: number;
  mode: 'oldest-first' | 'manual';
  allocations: QazaAllocation[];
  note?: string;
  revertedAt?: string | null;
}

export type ExemptionCategory = 'menstruation' | 'postpartum' | 'other';
export type ExemptionMode = 'range' | 'recurring';

export interface ExemptionPeriod {
  id: string;
  category: ExemptionCategory;
  mode: ExemptionMode;
  label: string;
  startDate: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD (for range, or optional end for recurring)
  /** For recurring monthly exemptions: days per cycle (e.g., 6) */
  daysPerCycle?: number;
  /** For recurring monthly exemptions: cycle length in days (default 28 or 30) */
  cycleLengthDays?: number;
  /** Day of month anchor if monthly-fixed (1..28) */
  anchorDayOfMonth?: number;
  notes?: string;
  createdAt: string;
}

export interface HistoricalAdjustment {
  id: string;
  createdAt: string;
  kind:
    | 'initial-estimation'
    | 'manual-day-edit'
    | 'start-date-change'
    | 'exemption-applied'
    | 'exemption-removed'
    | 'daily-review';
  summary: string;
  deltaMissed: number;
  deltaRecovered: number;
}

export type GoalPlanId = 'gentle' | 'balanced' | 'accelerated' | 'custom' | 'target-date';

export interface GoalSettings {
  id: 'primary';
  planId: GoalPlanId;
  dailyTotalTarget: number;
  perPrayerDailyTargets: PrayerCounts;
  useCustomPerPrayerTargets: boolean;
  targetCompletionDate: string | null; // YYYY-MM-DD
  targetYears: number | null;
  updatedAt: string;
}

export type AchievementId =
  | 'first-step'
  | 'little-bloom'
  | 'growing-faith'
  | 'shining-star'
  | 'flourishing-garden'
  | 'full-bloom'
  | 'golden-journey'
  | 'peaceful-day'
  | 'consistent-week'
  | 'monthly-milestone'
  | 'completed-chapter'
  | 'year-of-progress'
  | 'journey-complete';

export interface EarnedAchievement {
  id: AchievementId;
  unlockedAt: string; // ISO timestamp
  seen: boolean;
}

export interface AppMetadata {
  key: string;
  value: string;
}

export interface BalanceSnapshot {
  dateKey: string; // YYYY-MM-DD
  outstandingTotal: number;
  recoveredTotal: number;
  missedAddedToday: number;
  recoveredToday: number;
}

export interface BackupPayload {
  app: 'salah-journal';
  schemaVersion: number;
  appVersion: string;
  exportedAt: string;
  data: {
    profile: UserProfile | null;
    prayerMonths: PrayerMonthRecord[];
    qazaTransactions: QazaTransaction[];
    exemptions: ExemptionPeriod[];
    historicalAdjustments: HistoricalAdjustment[];
    goalSettings: GoalSettings | null;
    earnedAchievements: EarnedAchievement[];
    balanceSnapshots: BalanceSnapshot[];
    appMetadata: AppMetadata[];
  };
}

export interface QazaSummary {
  outstandingByPrayer: PrayerCounts;
  recoveredByPrayer: PrayerCounts;
  dailyDoneByPrayer: PrayerCounts;
  exemptByPrayer: PrayerCounts;
  unclassifiedByPrayer: PrayerCounts;
  totalOutstanding: number;
  totalRecovered: number;
  totalDailyDone: number;
  totalExempt: number;
  totalUnclassified: number;
  totalTrackedHistorical: number;
  completionPercent: number;
  clearedMonthsCount: number;
  clearedYearsCount: number;
}

export interface YearSummary {
  year: number;
  outstanding: number;
  recovered: number;
  dailyDone: number;
  exempt: number;
  unclassified: number;
  completionPercent: number;
  monthsPresent: number[];
}

export interface GoalPlanRecommendation {
  planId: GoalPlanId;
  title: string;
  subtitle: string;
  dailyExtraTarget: number;
  weeklyTarget: number;
  monthlyTarget: number;
  suggestedDistribution: PrayerCounts;
  estimatedDays: number;
  estimatedYears: number;
  estimatedMonths: number;
  estimatedCompletionDate: string | null; // YYYY-MM-DD
  isComplete: boolean;
}

export function createEmptyPrayerCounts(): PrayerCounts {
  return { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 };
}

export function sumPrayerCounts(counts: PrayerCounts): number {
  return counts.fajr + counts.dhuhr + counts.asr + counts.maghrib + counts.isha;
}
