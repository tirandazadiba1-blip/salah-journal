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

export type UserGender = 'female' | 'male' | 'prefer-not-to-say';

export interface TrackingModules {
  dailySalah: boolean;
  qaza: boolean;
  adhkar: boolean;
  quran: boolean;
}

export const DEFAULT_TRACKING_MODULES: TrackingModules = {
  dailySalah: true,
  qaza: true,
  adhkar: true,
  quran: true,
};

export interface UserProfile {
  id: 'primary';
  name: string;
  dateOfBirth: string; // YYYY-MM-DD (optional '' when Qaza is disabled)
  gender: UserGender;
  exemptionTrackingEnabled: boolean;
  enabledModules: TrackingModules;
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

export type ExemptionStartPrecision = 'exact' | 'month-year' | 'age';

export interface ExemptionPeriod {
  id: string;
  category: ExemptionCategory;
  mode: ExemptionMode;
  label: string;
  startDate: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD (undefined while active ongoing cycle)
  /** True when user is currently in an active Menstrual Cycle exemption mode */
  isActive?: boolean;
  /** True for historical recurring menstrual estimates; false/undefined for confirmed user-entered periods */
  isEstimated?: boolean;
  /** How the user specified the starting point for a historical menstrual estimate */
  startPrecision?: ExemptionStartPrecision;
  /** Approximate age used to derive the corresponding birthday starting date */
  approximateAge?: number;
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

export type AchievementCategory =
  | 'daily-salah'
  | 'qaza-journey'
  | 'adhkar-dhikr'
  | 'quran-reading'
  | 'consistency'
  | 'personal-goals'
  | 'xp-milestones';

export type AchievementId =
  // Daily Salah
  | 'salah-first'
  | 'peaceful-day'
  | 'salah-10'
  | 'salah-50'
  | 'salah-100'
  | 'salah-250'
  | 'salah-500'
  | 'salah-1000'
  | 'salah-fajr-30'
  // Qaza Journey
  | 'first-step'
  | 'little-bloom'
  | 'qaza-25'
  | 'growing-faith'
  | 'shining-star'
  | 'qaza-250'
  | 'flourishing-garden'
  | 'full-bloom'
  | 'qaza-2500'
  | 'golden-journey'
  | 'completed-chapter'
  | 'year-of-progress'
  | 'journey-complete'
  // Adhkar & Dhikr
  | 'first-adhkar'
  | 'adhkar-routine-builder'
  | 'morning-light'
  | 'evening-peace'
  | 'adhkar-after-salah'
  | 'adhkar-before-sleep'
  | 'dhikr-50'
  | 'dhikr-100'
  | 'dhikr-500'
  | 'dhikr-1000'
  | 'dhikr-5000'
  // Quran Reading
  | 'quran-first-ayah'
  | 'first-quran'
  | 'quran-50-ayahs'
  | 'quran-100-ayahs'
  | 'quran-500-ayahs'
  | 'quran-1000-ayahs'
  | 'quran-3000-ayahs'
  | 'quran-first-surah'
  | 'quran-5-surahs'
  | 'quran-first-juz'
  | 'quran-1h'
  | 'quran-10h'
  | 'quran-30h'
  | 'quran-complete'
  // Consistency
  | 'salah-streak-3'
  | 'consistent-week'
  | 'salah-streak-14'
  | 'salah-streak-30'
  | 'quran-streak-3'
  | 'quran-streak-7'
  | 'quran-streak-30'
  // Personal Goals
  | 'goal-first-qaza-day'
  | 'goal-7-qaza-days'
  | 'goal-30-qaza-days'
  | 'monthly-milestone'
  | 'quran-10-day'
  | 'goal-quran-7-days'
  | 'goal-custom-dhikr'
  // XP Milestones
  | 'xp-50'
  | 'xp-100'
  | 'xp-500'
  | 'xp-1000'
  | 'xp-2500'
  | 'xp-5000'
  | 'xp-10000';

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
  | 'protection'
  | 'rizq'
  | 'knowledge'
  | 'imaan'
  | 'forgiveness'
  | 'gratitude'
  | 'patience'
  | 'distress'
  | 'health'
  | 'guidance'
  | 'family'
  | 'general';

export type AdhkarSubcategory =
  | 'protection-evil'
  | 'protection-sihr'
  | 'protection-shaytan'
  | 'protection-harm'
  | 'protection-evil-eye';

export type AdhkarRoutineSchedule =
  | 'daily'
  | 'morning'
  | 'evening'
  | 'after-salah'
  | 'weekly';

export interface VerifiedAdhkarItem {
  id: string;
  category: AdhkarCategory;
  subcategory?: AdhkarSubcategory;
  title: string;
  arabic: string;
  transliteration: string;
  translation: string;
  /** Strictly 'The Quran', 'Sahih al-Bukhari', or 'Sahih Muslim' per religious content policy */
  sourceCollection: 'The Quran' | 'Sahih al-Bukhari' | 'Sahih Muslim';
  referenceNumber: string;
  sourceUrl: string;
  quranReference?: string;
  /** Prescribed repetition count strictly supported by the source (1 if no multi-repeat prescribed) */
  prescribedCount: number;
  /** True only when the source explicitly specifies a multi-repetition count (e.g. 3, 7, 33, 34, 100) */
  hasPrescribedMultiple: boolean;
  /** False when no specific repetition count is prescribed by the Quran/Hadith (general Dua/Dhikr) */
  hasPrescribedCount?: boolean;
  contextNote: string;
}

export interface DailyAdhkarRoutineItem {
  /** References VerifiedAdhkarItem.id */
  adhkarId: string;
  schedule: AdhkarRoutineSchedule;
  /** Optional days of week (0 = Sun .. 6 = Sat) when schedule === 'weekly' */
  daysOfWeek?: number[];
  /** Optional personal repetition goal — UI clearly distinguishes this from prescribed religious counts */
  personalTargetCount?: number | null;
  order: number;
  createdAt: string;
  updatedAt: string;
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
  /** Distinguishes built-in reader sessions from physical Mushaf reading logs */
  source?: 'reader' | 'physical';
  surah?: string;
  ayahNotes?: string;
  createdAt: string;
  completedAt: string | null;
  updatedAt: string;
}

// =====================================
// Interactive Quran Reader Models (v4)
// =====================================

export type QuranReadingMode = 'ayah' | 'continuous';
export type QuranReaderSurface = 'theme' | 'light' | 'dark';
export type QuranRepeatMode = 'none' | '3' | '5' | 'continuous';
export type QuranTranslationOptionId = 20 | 85 | 19 | 22;

export interface QuranAyahProgress {
  /** Composite key `${surahNumber}:${ayahNumber}` (e.g. "2:255") */
  ayahKey: string;
  surahNumber: number;
  ayahNumber: number;
  juzNumber: number;
  /** Total confirmed recitations of this Ayah (>= 1 once confirmed read; supports intentional rereading) */
  readCount: number;
  firstReadAt: string;
  lastReadAt: string;
  lastReadDateKey: string;
  /** Distinct local calendar dates (YYYY-MM-DD) on which the user confirmed reading this Ayah */
  readDateKeys: string[];
  updatedAt: string;
}

export interface QuranBookmark {
  id: string;
  ayahKey: string;
  surahNumber: number;
  ayahNumber: number;
  juzNumber: number;
  folder: string;
  /** Personal user reflection/note — strictly separate from authenticated Quran text */
  personalNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface QuranFavoriteSurah {
  surahNumber: number;
  createdAt: string;
}

export interface QuranReaderSettings {
  id: 'primary';
  dailyAyahGoal: number;
  readingMode: QuranReadingMode;
  readerSurface: QuranReaderSurface;
  distractionFree: boolean;
  tajweedEnabled: boolean;
  showTranslation: boolean;
  showTransliteration: boolean;
  translationId: QuranTranslationOptionId;
  arabicFontSize: number;
  translationFontSize: number;
  lineHeightScale: number;
  playbackSpeed: number;
  repeatMode: QuranRepeatMode;
  volume: number;
  lastReadSurah: number;
  lastReadAyah: number;
  updatedAt: string;
}

export interface QuranCacheEntry {
  cacheKey: string;
  kind: 'chapter-verses' | 'chapter-audio' | 'tafsir';
  payload: string;
  updatedAt: string;
}

export interface QuranListeningLog {
  id: string;
  dateKey: string;
  surahNumber: number;
  ayahKey: string;
  durationSeconds: number;
  reciterName: string;
  createdAt: string;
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
  | 'quran-ayah'
  | 'quran-milestone'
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
    adhkarRoutine?: DailyAdhkarRoutineItem[];
    customDhikr?: CustomDhikrItem[];
    customDhikrLogs?: CustomDhikrLog[];
    quranSessions?: QuranSession[];
    xpTransactions?: XpTransaction[];
    // v4 Interactive Quran user progress (cached Quran content & downloaded audio are intentionally excluded!)
    quranProgress?: QuranAyahProgress[];
    quranBookmarks?: QuranBookmark[];
    quranFavoriteSurahs?: QuranFavoriteSurah[];
    quranSettings?: QuranReaderSettings | null;
    quranListeningLogs?: QuranListeningLog[];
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
