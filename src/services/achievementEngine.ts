import { getAdhkarByCategory } from '../data/verifiedAdhkar';
import { TOTAL_QURAN_AYAHS } from '../data/quranMetadata';
import {
  PRAYER_TYPES,
  type AchievementCategory,
  type AchievementId,
  type AdhkarCategory,
  type AdhkarDailyLog,
  type CustomDhikrLog,
  type DailyAdhkarRoutineItem,
  type EarnedAchievement,
  type GoalSettings,
  type PrayerMonthRecord,
  type QazaSummary,
  type QazaTransaction,
  type QuranAyahProgress,
  type QuranReaderSettings,
  type QuranSession,
  type XpTransaction,
} from '../domain/types';
import { shiftDateKey } from '../utils/dates';
import { evaluateActiveGoal } from './goalEngine';
import { getDaySlotCodes } from './monthSlots';
import { computeQuranProgressStats } from './quranMetrics';

export interface AchievementDefinition {
  id: AchievementId;
  title: string;
  description: string;
  requirementLabel: string;
  targetValue: number;
  category: AchievementCategory;
}

export interface AchievementCategoryMeta {
  id: AchievementCategory;
  title: string;
  subtitle: string;
}

export const ACHIEVEMENT_CATEGORIES: AchievementCategoryMeta[] = [
  {
    id: 'daily-salah',
    title: 'Daily Salah',
    subtitle: 'Celebrating faithful daily obligatory prayers',
  },
  {
    id: 'qaza-journey',
    title: 'Qaza Journey',
    subtitle: 'Milestones along your historical Qaza recovery path',
  },
  {
    id: 'adhkar-dhikr',
    title: 'Adhkar & Dhikr',
    subtitle: 'Verified remembrances, routines, and daily Tasbih',
  },
  {
    id: 'quran-reading',
    title: 'Quran Reading',
    subtitle: 'Confirmed Ayahs, Surahs, Juz, and reading time',
  },
  {
    id: 'consistency',
    title: 'Consistency',
    subtitle: 'Gentle daily rhythms and consecutive streaks',
  },
  {
    id: 'personal-goals',
    title: 'Personal Goals',
    subtitle: 'Completing daily, monthly, and custom habit targets',
  },
  {
    id: 'xp-milestones',
    title: 'XP Milestones',
    subtitle: 'App habit-tracking milestones across your journal',
  },
];

/**
 * 68 original collectible stickers organized into 7 album categories.
 * Every sticker unlocks exclusively from genuine recorded user activity
 * and is explicitly an app habit-tracking milestone — never divine reward.
 */
export const ACHIEVEMENT_CATALOG: AchievementDefinition[] = [
  // ========================
  // 1. DAILY SALAH (9)
  // ========================
  {
    id: 'salah-first',
    title: 'First Prayer Logged',
    description: 'Recorded your very first obligatory daily prayer in Salah Journal.',
    requirementLabel: 'Complete 1 daily Salah prayer',
    targetValue: 1,
    category: 'daily-salah',
  },
  {
    id: 'peaceful-day',
    title: 'Peaceful Day',
    description: 'Completed all applicable obligatory prayers in a single day.',
    requirementLabel: 'Complete all applicable daily prayers in one day',
    targetValue: 1,
    category: 'daily-salah',
  },
  {
    id: 'salah-10',
    title: 'Dawn & Dusk',
    description: 'Fulfilled ten recorded daily obligatory prayers.',
    requirementLabel: 'Complete 10 daily Salah prayers',
    targetValue: 10,
    category: 'daily-salah',
  },
  {
    id: 'salah-50',
    title: 'Quiet Devotion',
    description: 'Fifty daily prayers logged with calm presence.',
    requirementLabel: 'Complete 50 daily Salah prayers',
    targetValue: 50,
    category: 'daily-salah',
  },
  {
    id: 'salah-100',
    title: 'Hundred Prayers',
    description: 'One hundred daily obligatory prayers recorded in your journal.',
    requirementLabel: 'Complete 100 daily Salah prayers',
    targetValue: 100,
    category: 'daily-salah',
  },
  {
    id: 'salah-250',
    title: 'Meadow of Peace',
    description: 'Two hundred and fifty daily prayers blooming across your calendar.',
    requirementLabel: 'Complete 250 daily Salah prayers',
    targetValue: 250,
    category: 'daily-salah',
  },
  {
    id: 'salah-500',
    title: 'Five Hundred Pillars',
    description: 'Five hundred daily prayers faithfully recorded.',
    requirementLabel: 'Complete 500 daily Salah prayers',
    targetValue: 500,
    category: 'daily-salah',
  },
  {
    id: 'salah-1000',
    title: 'Thousand Prostrations',
    description: 'One thousand daily prayers recorded across your journey.',
    requirementLabel: 'Complete 1,000 daily Salah prayers',
    targetValue: 1000,
    category: 'daily-salah',
  },
  {
    id: 'salah-fajr-30',
    title: 'Dawn Lantern',
    description: 'Recorded thirty completed Fajr prayers at the break of dawn.',
    requirementLabel: 'Complete 30 daily Fajr prayers',
    targetValue: 30,
    category: 'daily-salah',
  },

  // ========================
  // 2. QAZA JOURNEY (13)
  // ========================
  {
    id: 'first-step',
    title: 'First Step',
    description: 'Every meaningful journey begins with a single sincere prayer.',
    requirementLabel: 'Complete 1 Qaza prayer',
    targetValue: 1,
    category: 'qaza-journey',
  },
  {
    id: 'little-bloom',
    title: 'Little Bloom',
    description: 'Ten recovered prayers planted like tender blossoms.',
    requirementLabel: 'Complete 10 Qaza prayers',
    targetValue: 10,
    category: 'qaza-journey',
  },
  {
    id: 'qaza-25',
    title: 'Tender Sapling',
    description: 'Twenty-five Qaza prayers taking root with patience.',
    requirementLabel: 'Complete 25 Qaza prayers',
    targetValue: 25,
    category: 'qaza-journey',
  },
  {
    id: 'growing-faith',
    title: 'Growing Faith',
    description: 'Fifty Qaza prayers fulfilled with quiet perseverance.',
    requirementLabel: 'Complete 50 Qaza prayers',
    targetValue: 50,
    category: 'qaza-journey',
  },
  {
    id: 'shining-star',
    title: 'Shining Star',
    description: 'One hundred prayers restored — a glowing milestone in your journal.',
    requirementLabel: 'Complete 100 Qaza prayers',
    targetValue: 100,
    category: 'qaza-journey',
  },
  {
    id: 'qaza-250',
    title: 'Blossom Arch',
    description: 'Two hundred and fifty Qaza prayers thoughtfully recovered.',
    requirementLabel: 'Complete 250 Qaza prayers',
    targetValue: 250,
    category: 'qaza-journey',
  },
  {
    id: 'flourishing-garden',
    title: 'Flourishing Garden',
    description: 'Five hundred Qaza prayers completed with steady devotion.',
    requirementLabel: 'Complete 500 Qaza prayers',
    targetValue: 500,
    category: 'qaza-journey',
  },
  {
    id: 'full-bloom',
    title: 'Full Bloom',
    description: 'One thousand recovered prayers — a thriving garden of consistency.',
    requirementLabel: 'Complete 1,000 Qaza prayers',
    targetValue: 1000,
    category: 'qaza-journey',
  },
  {
    id: 'qaza-2500',
    title: 'Starlit Orchard',
    description: 'Two thousand five hundred Qaza prayers restored across the years.',
    requirementLabel: 'Complete 2,500 Qaza prayers',
    targetValue: 2500,
    category: 'qaza-journey',
  },
  {
    id: 'golden-journey',
    title: 'Golden Journey',
    description: 'Five thousand Qaza prayers fulfilled over your steadfast journey.',
    requirementLabel: 'Complete 5,000 Qaza prayers',
    targetValue: 5000,
    category: 'qaza-journey',
  },
  {
    id: 'completed-chapter',
    title: 'Completed Chapter',
    description: 'Cleared every outstanding Qaza prayer in an entire historical month.',
    requirementLabel: 'Clear an entire historical month of Qaza',
    targetValue: 1,
    category: 'qaza-journey',
  },
  {
    id: 'year-of-progress',
    title: 'Year of Progress',
    description: 'Cleared every outstanding Qaza prayer in an entire historical year.',
    requirementLabel: 'Clear an entire historical year of Qaza',
    targetValue: 1,
    category: 'qaza-journey',
  },
  {
    id: 'journey-complete',
    title: 'Journey Complete',
    description: 'Cleared your entire tracked outstanding Qaza balance.',
    requirementLabel: 'Clear the entire outstanding Qaza balance',
    targetValue: 1,
    category: 'qaza-journey',
  },

  // ========================
  // 3. ADHKAR & DHIKR (11)
  // ========================
  {
    id: 'first-adhkar',
    title: 'Gentle Whisper',
    description: 'Completed your very first verified Adhkar entry.',
    requirementLabel: 'Complete 1 verified Adhkar',
    targetValue: 1,
    category: 'adhkar-dhikr',
  },
  {
    id: 'adhkar-routine-builder',
    title: 'Personal Sanctuary',
    description: 'Curated your own My Daily Adhkar routine from the verified library.',
    requirementLabel: 'Add 3 Adhkar to My Daily Adhkar',
    targetValue: 3,
    category: 'adhkar-dhikr',
  },
  {
    id: 'morning-light',
    title: 'Morning Light',
    description: 'Completed every verified Morning Adhkar in one day.',
    requirementLabel: 'Complete the Morning Adhkar collection',
    targetValue: 1,
    category: 'adhkar-dhikr',
  },
  {
    id: 'evening-peace',
    title: 'Evening Peace',
    description: 'Completed every verified Evening Adhkar in one day.',
    requirementLabel: 'Complete the Evening Adhkar collection',
    targetValue: 1,
    category: 'adhkar-dhikr',
  },
  {
    id: 'adhkar-after-salah',
    title: 'Tranquil Taslim',
    description: 'Completed every verified After-Salah remembrance in one day.',
    requirementLabel: 'Complete the After-Salah Adhkar collection',
    targetValue: 1,
    category: 'adhkar-dhikr',
  },
  {
    id: 'adhkar-before-sleep',
    title: 'Starry Repose',
    description: 'Completed every verified Before-Sleeping remembrance in one night.',
    requirementLabel: 'Complete the Before-Sleeping Adhkar collection',
    targetValue: 1,
    category: 'adhkar-dhikr',
  },
  {
    id: 'dhikr-50',
    title: 'Fifty Petals',
    description: 'Recorded fifty calm repetitions of Adhkar and Dhikr.',
    requirementLabel: 'Complete 50 Dhikr repetitions',
    targetValue: 50,
    category: 'adhkar-dhikr',
  },
  {
    id: 'dhikr-100',
    title: 'Hundred Petals',
    description: 'Recorded 100 cumulative Dhikr and Adhkar repetitions.',
    requirementLabel: 'Complete 100 Dhikr repetitions',
    targetValue: 100,
    category: 'adhkar-dhikr',
  },
  {
    id: 'dhikr-500',
    title: 'Tranquil Beads',
    description: 'Recorded 500 cumulative Dhikr and Adhkar repetitions.',
    requirementLabel: 'Complete 500 Dhikr repetitions',
    targetValue: 500,
    category: 'adhkar-dhikr',
  },
  {
    id: 'dhikr-1000',
    title: 'Heart in Remembrance',
    description: 'Recorded 1,000 cumulative Dhikr and Adhkar repetitions.',
    requirementLabel: 'Complete 1,000 Dhikr repetitions',
    targetValue: 1000,
    category: 'adhkar-dhikr',
  },
  {
    id: 'dhikr-5000',
    title: 'Endless Tasbih',
    description: 'Recorded 5,000 cumulative Dhikr and Adhkar repetitions.',
    requirementLabel: 'Complete 5,000 Dhikr repetitions',
    targetValue: 5000,
    category: 'adhkar-dhikr',
  },

  // ========================
  // 4. QURAN READING (14)
  // ========================
  {
    id: 'quran-first-ayah',
    title: 'First Ayah',
    description: 'Confirmed reading your very first Ayah in the Quran Reader.',
    requirementLabel: 'Mark 1 Ayah as read',
    targetValue: 1,
    category: 'quran-reading',
  },
  {
    id: 'first-quran',
    title: 'Open Mushaf',
    description: 'Completed your first recorded Quran reading session.',
    requirementLabel: 'Complete 1 Quran reading session',
    targetValue: 1,
    category: 'quran-reading',
  },
  {
    id: 'quran-50-ayahs',
    title: 'Fifty Verses',
    description: 'Confirmed reading fifty unique Ayahs of the Noble Quran.',
    requirementLabel: 'Read 50 unique Ayahs',
    targetValue: 50,
    category: 'quran-reading',
  },
  {
    id: 'quran-100-ayahs',
    title: 'Hundred Verses',
    description: 'Confirmed 100 unique Ayahs in your Quran journey.',
    requirementLabel: 'Read 100 unique Ayahs',
    targetValue: 100,
    category: 'quran-reading',
  },
  {
    id: 'quran-500-ayahs',
    title: 'Five Hundred Verses',
    description: 'Confirmed five hundred unique Ayahs with peaceful focus.',
    requirementLabel: 'Read 500 unique Ayahs',
    targetValue: 500,
    category: 'quran-reading',
  },
  {
    id: 'quran-1000-ayahs',
    title: 'Thousand Verses',
    description: 'Confirmed 1,000 unique Ayahs with steady devotion.',
    requirementLabel: 'Read 1,000 unique Ayahs',
    targetValue: 1000,
    category: 'quran-reading',
  },
  {
    id: 'quran-3000-ayahs',
    title: 'Halfway Lantern',
    description: 'Confirmed over 3,000 unique Ayahs — nearly half the Noble Quran.',
    requirementLabel: 'Read 3,000 unique Ayahs',
    targetValue: 3000,
    category: 'quran-reading',
  },
  {
    id: 'quran-first-surah',
    title: 'First Surah',
    description: 'Completed every Ayah of a full Surah.',
    requirementLabel: 'Complete 1 full Surah',
    targetValue: 1,
    category: 'quran-reading',
  },
  {
    id: 'quran-5-surahs',
    title: 'Five Chapters',
    description: 'Completed five full Surahs across your reading journal.',
    requirementLabel: 'Complete 5 full Surahs',
    targetValue: 5,
    category: 'quran-reading',
  },
  {
    id: 'quran-first-juz',
    title: 'First Juz',
    description: 'Completed an entire Juz of the Noble Quran.',
    requirementLabel: 'Complete 1 full Juz',
    targetValue: 1,
    category: 'quran-reading',
  },
  {
    id: 'quran-1h',
    title: 'Hour of Reflection',
    description: 'Spent 1 full hour reading the Quran.',
    requirementLabel: 'Read Quran for 1 hour total',
    targetValue: 60,
    category: 'quran-reading',
  },
  {
    id: 'quran-10h',
    title: 'Ten Hours of Light',
    description: 'Spent 10 cumulative hours reading the Quran.',
    requirementLabel: 'Read Quran for 10 hours total',
    targetValue: 600,
    category: 'quran-reading',
  },
  {
    id: 'quran-30h',
    title: 'Companion of the Quran',
    description: 'Spent 30 cumulative hours reading the Quran.',
    requirementLabel: 'Read Quran for 30 hours total',
    targetValue: 1800,
    category: 'quran-reading',
  },
  {
    id: 'quran-complete',
    title: 'Khatm Journey',
    description: 'Completed every single Ayah across all 114 Surahs of the Quran.',
    requirementLabel: 'Complete all 6,236 Ayahs of the Quran',
    targetValue: TOTAL_QURAN_AYAHS,
    category: 'quran-reading',
  },

  // ========================
  // 5. CONSISTENCY (7)
  // ========================
  {
    id: 'salah-streak-3',
    title: 'Three Peaceful Days',
    description: 'Three consecutive days fulfilling all applicable daily prayers.',
    requirementLabel: 'Maintain a 3-day Salah streak',
    targetValue: 3,
    category: 'consistency',
  },
  {
    id: 'consistent-week',
    title: 'Consistent Week',
    description: 'Seven consecutive days of fulfilling all applicable daily prayers.',
    requirementLabel: 'Complete all applicable prayers for 7 consecutive days',
    targetValue: 7,
    category: 'consistency',
  },
  {
    id: 'salah-streak-14',
    title: 'Fortnight of Calm',
    description: 'Fourteen consecutive days of consistent daily Salah.',
    requirementLabel: 'Maintain a 14-day Salah streak',
    targetValue: 14,
    category: 'consistency',
  },
  {
    id: 'salah-streak-30',
    title: 'Lunar Devotion',
    description: 'Thirty consecutive days fulfilling every applicable daily prayer.',
    requirementLabel: 'Maintain a 30-day Salah streak',
    targetValue: 30,
    category: 'consistency',
  },
  {
    id: 'quran-streak-3',
    title: 'Three Days of Light',
    description: 'Read from the Quran for three consecutive calendar days.',
    requirementLabel: 'Maintain a 3-day Quran reading streak',
    targetValue: 3,
    category: 'consistency',
  },
  {
    id: 'quran-streak-7',
    title: 'Seven-Day Recitation',
    description: 'Read from the Quran for seven consecutive calendar days.',
    requirementLabel: 'Maintain a 7-day Quran reading streak',
    targetValue: 7,
    category: 'consistency',
  },
  {
    id: 'quran-streak-30',
    title: 'Moon of Recitation',
    description: 'Read from the Quran for thirty consecutive calendar days.',
    requirementLabel: 'Maintain a 30-day Quran reading streak',
    targetValue: 30,
    category: 'consistency',
  },

  // ========================
  // 6. PERSONAL GOALS (7)
  // ========================
  {
    id: 'goal-first-qaza-day',
    title: 'First Full Qaza Day',
    description: 'Recovered at least one full Qaza prayer day across all five prayers.',
    requirementLabel: 'Recover 1 full Qaza prayer day',
    targetValue: 1,
    category: 'personal-goals',
  },
  {
    id: 'goal-7-qaza-days',
    title: 'Week Reclaimed',
    description: 'Recovered seven full Qaza prayer days through steady effort.',
    requirementLabel: 'Recover 7 full Qaza prayer days',
    targetValue: 7,
    category: 'personal-goals',
  },
  {
    id: 'goal-30-qaza-days',
    title: 'Month Reclaimed',
    description: 'Recovered thirty full Qaza prayer days — an entire month restored.',
    requirementLabel: 'Recover 30 full Qaza prayer days',
    targetValue: 30,
    category: 'personal-goals',
  },
  {
    id: 'monthly-milestone',
    title: 'Monthly Milestone',
    description: 'Reached your monthly Qaza recovery target.',
    requirementLabel: 'Achieve a monthly Qaza target',
    targetValue: 1,
    category: 'personal-goals',
  },
  {
    id: 'quran-10-day',
    title: 'Ten Verses a Day',
    description: 'Read at least 10 confirmed Ayahs in a single day.',
    requirementLabel: 'Read 10 Ayahs in one day',
    targetValue: 10,
    category: 'personal-goals',
  },
  {
    id: 'goal-quran-7-days',
    title: 'Seven Daily Quran Goals',
    description: 'Met your daily Quran Ayah target on seven separate calendar days.',
    requirementLabel: 'Meet your daily Quran goal 7 times',
    targetValue: 7,
    category: 'personal-goals',
  },
  {
    id: 'goal-custom-dhikr',
    title: 'Personal Dhikr Habit',
    description: 'Completed a personal repetition goal on one of your Custom Dhikr counters.',
    requirementLabel: 'Complete 1 Custom Dhikr target',
    targetValue: 1,
    category: 'personal-goals',
  },

  // ========================
  // 7. XP MILESTONES (7)
  // ========================
  {
    id: 'xp-50',
    title: 'Tiny Acorn',
    description: 'Reached 50 habit-tracking XP in your Salah Journal.',
    requirementLabel: 'Accumulate 50 total XP',
    targetValue: 50,
    category: 'xp-milestones',
  },
  {
    id: 'xp-100',
    title: 'Sprouting Leaf',
    description: 'Reached 100 habit-tracking XP across your daily habits.',
    requirementLabel: 'Accumulate 100 total XP',
    targetValue: 100,
    category: 'xp-milestones',
  },
  {
    id: 'xp-500',
    title: 'Steady Rhythm',
    description: 'Reached 500 habit-tracking XP across your daily Ibadah journal.',
    requirementLabel: 'Accumulate 500 total XP',
    targetValue: 500,
    category: 'xp-milestones',
  },
  {
    id: 'xp-1000',
    title: 'Blooming Butterfly',
    description: 'Reached 1,000 habit-tracking XP with calm persistence.',
    requirementLabel: 'Accumulate 1,000 total XP',
    targetValue: 1000,
    category: 'xp-milestones',
  },
  {
    id: 'xp-2500',
    title: 'Radiant Journal',
    description: 'Reached 2,500 habit-tracking XP through lasting daily devotion.',
    requirementLabel: 'Accumulate 2,500 total XP',
    targetValue: 2500,
    category: 'xp-milestones',
  },
  {
    id: 'xp-5000',
    title: 'Starlight Conservatory',
    description: 'Reached 5,000 habit-tracking XP across your personal journal.',
    requirementLabel: 'Accumulate 5,000 total XP',
    targetValue: 5000,
    category: 'xp-milestones',
  },
  {
    id: 'xp-10000',
    title: 'Everlasting Garden',
    description: 'Reached 10,000 habit-tracking XP — a serene garden of consistency.',
    requirementLabel: 'Accumulate 10,000 total XP',
    targetValue: 10000,
    category: 'xp-milestones',
  },
];

export interface AchievementProgressItem {
  definition: AchievementDefinition;
  unlocked: boolean;
  unlockedAt: string | null;
  currentValue: number;
  targetValue: number;
  percent: number;
}

export interface AchievementEvalContext {
  summary: QazaSummary;
  months: PrayerMonthRecord[];
  transactions: QazaTransaction[];
  goalSettings: GoalSettings | null;
  trackingStartDate: string;
  todayDateKey: string;
  existingEarned: EarnedAchievement[];
  adhkarLogs?: AdhkarDailyLog[];
  adhkarRoutine?: DailyAdhkarRoutineItem[];
  customDhikrLogs?: CustomDhikrLog[];
  quranSessions?: QuranSession[];
  quranProgress?: QuranAyahProgress[];
  quranSettings?: QuranReaderSettings | null;
  xpTransactions?: XpTransaction[];
}

/**
 * Counts consecutive daily completion streak across trackingStartDate..todayDateKey.
 * IMPORTANT: Fully exempt days (e.g. Menstrual Cycle mode where all 5 prayers are 'x')
 * NEVER penalize or break a user's streak — they seamlessly bridge across the exemption!
 */
export function computeDailyCompletionStreak(
  months: PrayerMonthRecord[],
  trackingStartDate: string,
  todayDateKey: string
): { hasPeacefulDay: boolean; bestStreak: number; currentStreak: number } {
  if (!trackingStartDate || trackingStartDate > todayDateKey) {
    return { hasPeacefulDay: false, bestStreak: 0, currentStreak: 0 };
  }

  const monthMap = new Map(months.map((m) => [m.monthKey, m]));
  let hasPeacefulDay = false;
  let bestStreak = 0;
  let running = 0;

  let cursor = trackingStartDate;
  let guard = 0;
  while (cursor <= todayDateKey && guard < 40000) {
    guard += 1;
    const mKey = cursor.slice(0, 7);
    const day = Number(cursor.slice(8, 10));
    const month = monthMap.get(mKey);

    let dayComplete = false;
    let dayFullyExempt = false;

    if (month) {
      const codes = getDaySlotCodes(month, day);
      let completedCount = 0;
      let exemptCount = 0;
      let allApplicableDone = true;
      for (const p of PRAYER_TYPES) {
        const c = codes[p];
        if (c === 'd') {
          completedCount += 1;
        } else if (c === 'x') {
          exemptCount += 1;
        } else {
          allApplicableDone = false;
        }
      }
      dayFullyExempt = exemptCount === 5;
      dayComplete = allApplicableDone && completedCount > 0;
    }

    if (dayComplete) {
      hasPeacefulDay = true;
      running += 1;
      if (running > bestStreak) bestStreak = running;
    } else if (dayFullyExempt) {
      // Menstrual/exemption day: never breaks or penalizes the streak!
    } else {
      if (cursor !== todayDateKey) {
        running = 0;
      }
    }

    cursor = shiftDateKey(cursor, 1);
  }

  return { hasPeacefulDay, bestStreak, currentStreak: running };
}

function hasCompletedCategoryOnAnyDay(
  logs: AdhkarDailyLog[],
  category: AdhkarCategory
): boolean {
  const requiredIds = getAdhkarByCategory(category).map((a) => a.id);
  if (requiredIds.length === 0) return false;
  const byDate = new Map<string, Set<string>>();
  for (const log of logs) {
    if (log.category !== category || !log.completed) continue;
    let set = byDate.get(log.dateKey);
    if (!set) {
      set = new Set();
      byDate.set(log.dateKey, set);
    }
    set.add(log.adhkarId);
  }
  for (const completedSet of byDate.values()) {
    if (requiredIds.every((id) => completedSet.has(id))) return true;
  }
  return false;
}

export function evaluateAchievements(ctx: AchievementEvalContext): {
  newlyUnlocked: AchievementId[];
  progress: AchievementProgressItem[];
} {
  const earnedMap = new Map(ctx.existingEarned.map((e) => [e.id, e]));
  const recovered = ctx.summary.totalRecovered;
  const totalDailyDone = ctx.summary.totalDailyDone;
  const totalFajrDone = ctx.summary.dailyDoneByPrayer.fajr;
  const completedFullQazaDays = ctx.summary.completedFullDays;

  const activeGoal = evaluateActiveGoal(
    ctx.goalSettings,
    ctx.summary.outstandingByPrayer,
    ctx.todayDateKey
  );

  const monthlyRecoveredTotals = new Map<string, number>();
  for (const tx of ctx.transactions) {
    if (tx.revertedAt) continue;
    const mKey = tx.dateKey.slice(0, 7);
    monthlyRecoveredTotals.set(mKey, (monthlyRecoveredTotals.get(mKey) ?? 0) + tx.totalCount);
  }
  const maxRecoveredInAnyMonth = Math.max(0, ...monthlyRecoveredTotals.values());
  const monthlyTarget = Math.max(1, activeGoal.monthlyTarget || 30);

  const { hasPeacefulDay, bestStreak } = computeDailyCompletionStreak(
    ctx.months,
    ctx.trackingStartDate,
    ctx.todayDateKey
  );

  const adhkarLogs = ctx.adhkarLogs ?? [];
  const adhkarRoutineCount = (ctx.adhkarRoutine ?? []).length;
  const customDhikrLogs = ctx.customDhikrLogs ?? [];
  const quranSessions = (ctx.quranSessions ?? []).filter((s) => s.status === 'completed');
  const xpTransactions = ctx.xpTransactions ?? [];

  const completedAdhkarCount = adhkarLogs.filter((l) => l.completed).length;
  const morningComplete = hasCompletedCategoryOnAnyDay(adhkarLogs, 'morning');
  const eveningComplete = hasCompletedCategoryOnAnyDay(adhkarLogs, 'evening');
  const afterSalahComplete = hasCompletedCategoryOnAnyDay(adhkarLogs, 'after-salah');
  const beforeSleepComplete = hasCompletedCategoryOnAnyDay(adhkarLogs, 'before-sleep');
  const completedCustomDhikrGoals = customDhikrLogs.filter((l) => l.completed).length;

  const totalDhikrReps =
    adhkarLogs.reduce((acc, l) => acc + l.count, 0) +
    customDhikrLogs.reduce((acc, l) => acc + l.count, 0);

  const completedQuranSessions = quranSessions.length;
  const totalQuranMinutes = Math.floor(
    quranSessions.reduce((acc, s) => acc + s.durationSeconds, 0) / 60
  );
  const dailyAyahGoal = ctx.quranSettings?.dailyAyahGoal ?? 10;
  const quranStats = computeQuranProgressStats(
    ctx.quranProgress ?? [],
    quranSessions,
    ctx.todayDateKey,
    dailyAyahGoal
  );

  const totalXp = Math.max(
    0,
    xpTransactions.reduce((acc, tx) => acc + tx.amount, 0)
  );

  const newlyUnlocked: AchievementId[] = [];
  const progress: AchievementProgressItem[] = [];

  for (const def of ACHIEVEMENT_CATALOG) {
    const existing = earnedMap.get(def.id);
    let currentValue = 0;
    let targetValue = def.targetValue;
    let conditionMet = false;

    switch (def.id) {
      // Daily Salah
      case 'salah-first':
      case 'salah-10':
      case 'salah-50':
      case 'salah-100':
      case 'salah-250':
      case 'salah-500':
      case 'salah-1000':
        currentValue = totalDailyDone;
        conditionMet = totalDailyDone >= def.targetValue;
        break;
      case 'peaceful-day':
        currentValue = hasPeacefulDay ? 1 : 0;
        conditionMet = hasPeacefulDay;
        break;
      case 'salah-fajr-30':
        currentValue = totalFajrDone;
        conditionMet = totalFajrDone >= def.targetValue;
        break;

      // Qaza Journey
      case 'first-step':
      case 'little-bloom':
      case 'qaza-25':
      case 'growing-faith':
      case 'shining-star':
      case 'qaza-250':
      case 'flourishing-garden':
      case 'full-bloom':
      case 'qaza-2500':
      case 'golden-journey':
        currentValue = recovered;
        conditionMet = recovered >= def.targetValue;
        break;
      case 'completed-chapter':
        currentValue = ctx.summary.clearedMonthsCount;
        conditionMet = ctx.summary.clearedMonthsCount >= 1;
        break;
      case 'year-of-progress':
        currentValue = ctx.summary.clearedYearsCount;
        conditionMet = ctx.summary.clearedYearsCount >= 1;
        break;
      case 'journey-complete':
        currentValue =
          ctx.summary.totalTrackedHistorical > 0 && ctx.summary.totalOutstanding === 0
            ? 1
            : 0;
        conditionMet =
          ctx.summary.totalTrackedHistorical > 0 &&
          ctx.summary.totalOutstanding === 0 &&
          ctx.summary.totalRecovered > 0;
        break;

      // Adhkar & Dhikr
      case 'first-adhkar':
        currentValue = Math.min(1, completedAdhkarCount);
        conditionMet = completedAdhkarCount >= 1;
        break;
      case 'adhkar-routine-builder':
        currentValue = adhkarRoutineCount;
        conditionMet = adhkarRoutineCount >= def.targetValue;
        break;
      case 'morning-light':
        currentValue = morningComplete ? 1 : 0;
        conditionMet = morningComplete;
        break;
      case 'evening-peace':
        currentValue = eveningComplete ? 1 : 0;
        conditionMet = eveningComplete;
        break;
      case 'adhkar-after-salah':
        currentValue = afterSalahComplete ? 1 : 0;
        conditionMet = afterSalahComplete;
        break;
      case 'adhkar-before-sleep':
        currentValue = beforeSleepComplete ? 1 : 0;
        conditionMet = beforeSleepComplete;
        break;
      case 'dhikr-50':
      case 'dhikr-100':
      case 'dhikr-500':
      case 'dhikr-1000':
      case 'dhikr-5000':
        currentValue = totalDhikrReps;
        conditionMet = totalDhikrReps >= def.targetValue;
        break;

      // Quran Reading
      case 'quran-first-ayah':
      case 'quran-50-ayahs':
      case 'quran-100-ayahs':
      case 'quran-500-ayahs':
      case 'quran-1000-ayahs':
      case 'quran-3000-ayahs':
      case 'quran-complete':
        currentValue = quranStats.uniqueAyahsRead;
        conditionMet = quranStats.uniqueAyahsRead >= def.targetValue;
        break;
      case 'first-quran':
        currentValue = Math.min(1, completedQuranSessions);
        conditionMet = completedQuranSessions >= 1;
        break;
      case 'quran-first-surah':
      case 'quran-5-surahs':
        currentValue = quranStats.completedSurahs.length;
        conditionMet = quranStats.completedSurahs.length >= def.targetValue;
        break;
      case 'quran-first-juz':
        currentValue = quranStats.completedJuzs.length;
        conditionMet = quranStats.completedJuzs.length >= def.targetValue;
        break;
      case 'quran-1h':
      case 'quran-10h':
      case 'quran-30h':
        currentValue = totalQuranMinutes;
        conditionMet = totalQuranMinutes >= def.targetValue;
        break;

      // Consistency
      case 'salah-streak-3':
      case 'consistent-week':
      case 'salah-streak-14':
      case 'salah-streak-30':
        currentValue = bestStreak;
        conditionMet = bestStreak >= def.targetValue;
        break;
      case 'quran-streak-3':
      case 'quran-streak-7':
      case 'quran-streak-30':
        currentValue = quranStats.longestStreak;
        conditionMet = quranStats.longestStreak >= def.targetValue;
        break;

      // Personal Goals
      case 'goal-first-qaza-day':
      case 'goal-7-qaza-days':
      case 'goal-30-qaza-days':
        currentValue = completedFullQazaDays;
        conditionMet = completedFullQazaDays >= def.targetValue;
        break;
      case 'monthly-milestone':
        currentValue = maxRecoveredInAnyMonth;
        targetValue = monthlyTarget;
        conditionMet = maxRecoveredInAnyMonth >= monthlyTarget && recovered > 0;
        break;
      case 'quran-10-day':
        currentValue = quranStats.maxAyahsInOneDay;
        conditionMet = quranStats.maxAyahsInOneDay >= def.targetValue;
        break;
      case 'goal-quran-7-days':
        currentValue = quranStats.dailyGoalsCompletedCount;
        conditionMet = quranStats.dailyGoalsCompletedCount >= def.targetValue;
        break;
      case 'goal-custom-dhikr':
        currentValue = Math.min(1, completedCustomDhikrGoals);
        conditionMet = completedCustomDhikrGoals >= 1;
        break;

      // XP Milestones
      case 'xp-50':
      case 'xp-100':
      case 'xp-500':
      case 'xp-1000':
      case 'xp-2500':
      case 'xp-5000':
      case 'xp-10000':
        currentValue = totalXp;
        conditionMet = totalXp >= def.targetValue;
        break;
    }

    // Never revoke an earned achievement!
    const unlocked = Boolean(existing) || conditionMet;
    if (!existing && conditionMet) {
      newlyUnlocked.push(def.id);
    }

    const percent = unlocked
      ? 100
      : Math.min(99, Math.round((Math.min(currentValue, targetValue) / Math.max(1, targetValue)) * 100));

    progress.push({
      definition: def,
      unlocked,
      unlockedAt: existing?.unlockedAt ?? null,
      currentValue: Math.min(currentValue, targetValue),
      targetValue,
      percent,
    });
  }

  return { newlyUnlocked, progress };
}

export function getAchievementById(id: AchievementId): AchievementDefinition | undefined {
  return ACHIEVEMENT_CATALOG.find((a) => a.id === id);
}
