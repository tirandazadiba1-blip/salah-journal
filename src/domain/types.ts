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
 * - 'u': unclassified (historically neutral dot, e.g. outside tracking range)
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
  trackingStartDate: string; // YYYY-MM-DD
  theme: ThemeId;
  onboardingCompleted: boolean;
  autoMarkMissedAfterDayEnds: boolean;
  backupReminderDays: number;
  lastBackupAt: string | null;
  reducedMotion: boolean;
  highContrast: boolean;
  dailyQuranGoalMinutes: number;
  createdAt: string;
  updatedAt: string;
}

export interface PrayerMonthRecord {
  monthKey: string; // YYYY-MM
  year: number;
  month: number; // 1..12
  daysInMonth: number;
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
  createdAt: string;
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
  endDate?: string; // YYYY-MM-DD (undefined while active ongoing cycle)
  /** True when user is currently in an active Menstrual Cycle exemption mode */
  isActive?: boolean;
  daysPerCycle?: number;
  cycleLengthDays?: number;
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
  targetCompletionDate: string | null;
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
  | 'journey-complete'
  // New Ibadah & XP achievements
  | 'first-adhkar'
  | 'morning-light'
  | 'evening-peace'
  | 'dhikr-100'
  | 'dhikr-500'
  | 'dhikr-1000'
  | 'first-quran'
  | 'quran-1h'
  | 'quran-10h'
  | 'quran-30h'
  | 'xp-500'
  | 'xp-2500';

export interface EarnedAchievement {
  id: AchievementId;
  unlockedAt: string;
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
  remainingFullDays: number;
  completedFullDays: number;
  fullDaysRecoveredToday?: number;
  missedAddedToday: number;
  recoveredToday: number;
}

// =====================================
// Adhkar & Custom Dhikr Models
// =====================================

export type AdhkarCategory =
  | 'morning'
  | 'evening'
  | 'after-salah'
  | 'before-sleep'
  | 'after-waking'
  | 'general';

export interface VerifiedAdhkarItem {
  id: string;
  category: AdhkarCategory;
  title: string;
  arabic: string;
  transliteration: string;
  translation: string;
  /** Strictly 'Sahih al-Bukhari' or 'Sahih Muslim' per religious content policy */
  sourceCollection: 'Sahih al-Bukhari' | 'Sahih Muslim';
  referenceNumber: string;
  sourceUrl: string;
  quranReference?: string;
  /** Prescribed repetition count strictly supported by the narration (1 if no multi-repeat prescribed) */
  prescribedCount: number;
  /** True only when the Hadith explicitly specifies a multi-repetition count (e.g. 3, 33, 34, 100) */
  hasPrescribedMultiple: boolean;
  contextNote: string;
}

export interface AdhkarDailyLog {
  /** Composite key: `${dateKey}__${adhkarId}` */
  id: string;
  dateKey: string;
  adhkarId: string;
  category: AdhkarCategory;
  count: number;
  targetCount: number;
  completed: boolean;
  completedAt: string | null;
  updatedAt: string;
}

export interface AdhkarFavorite {
  adhkarId: string;
  createdAt: string;
}

export interface CustomDhikrItem {
  id: string;
  name: string;
  arabic?: string;
  transliteration?: string;
  translation?: string;
  targetCount: number;
  frequency: 'daily' | 'custom';
  createdAt: string;
  updatedAt: string;
}

export interface CustomDhikrLog {
  /** Composite key: `${dateKey}__${dhikrId}` for daily, or `custom__${dhikrId}` for custom */
  id: string;
  dateKey: string;
  dhikrId: string;
  count: number;
  targetCount: number;
  completed: boolean;
  updatedAt: string;
}

// =====================================
// Quran Reading Timer Models
// =====================================

export interface QuranSession {
  id: string;
  dateKey: string; // YYYY-MM-DD local date started
  status: 'active' | 'paused' | 'completed';
  /** Epoch ms when the current running segment began (null if paused/completed) */
  activeSegmentStartedAt: number | null;
  /** Seconds accumulated from completed/paused segments */
  accumulatedSeconds: number;
  /** Final confirmed seconds (editable by user after completion) */
  durationSeconds: number;
  surah?: string;
  ayahNotes?: string;
  createdAt: string;
  completedAt: string | null;
  updatedAt: string;
}

// =====================================
// Unified XP Ledger Models
// =====================================

export type XpSourceType =
  | 'daily-salah'
  | 'qaza-salah'
  | 'adhkar-rep'
  | 'adhkar-collection'
  | 'custom-dhikr'
  | 'quran-reading'
  | 'menstrual-checkin';

export interface XpTransaction {
  id: string;
  /** Deterministic unique key to prevent duplicate rewards and support clean updates/reversals */
  sourceKey: string;
  sourceType: XpSourceType;
  dateKey: string; // YYYY-MM-DD
  amount: number;
  description: string;
  createdAt: string;
  updatedAt: string;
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
    adhkarLogs?: AdhkarDailyLog[];
    adhkarFavorites?: AdhkarFavorite[];
    customDhikr?: CustomDhikrItem[];
    customDhikrLogs?: CustomDhikrLog[];
    quranSessions?: QuranSession[];
    xpTransactions?: XpTransaction[];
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
  /** Full prayer days remaining = max across all 5 prayer types */
  remainingFullDays: number;
  /** Full prayer days completed = min recovered across all 5 prayer types */
  completedFullDays: number;
  /** Partial prayers completed ahead of the bottleneck prayer toward reducing full days */
  partialProgressPrayers: number;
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
  estimatedRemainingDays: number;
  estimatedCompletionDate: string | null;
  isComplete: boolean;
}

export function createEmptyPrayerCounts(): PrayerCounts {
  return { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 };
}

export function sumPrayerCounts(counts: PrayerCounts): number {
  return counts.fajr + counts.dhuhr + counts.asr + counts.maghrib + counts.isha;
}
