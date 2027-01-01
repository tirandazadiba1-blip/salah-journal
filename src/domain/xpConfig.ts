import type { XpSourceType } from './types';

/**
 * Centralized XP rules configuration.
 * XP is strictly an application engagement and habit-tracking metric —
 * it never represents divine reward, religious merit, or spiritual worth.
 */
export const XP_RULES = {
  dailySalahCompleted: 10,
  qazaSalahCompleted: 10,
  adhkarRepetition: 1,
  adhkarCollectionBonus: 20,
  customDhikrRepetition: 1,
  quranPerCompletedMinute: 2,
  quranAyahRead: 2,
  quranDailyGoalBonus: 15,
  quranSurahCompleted: 30,
  quranJuzCompleted: 75,
  quranStreakBonus7: 40,
  quranStreakBonus30: 120,
  menstrualCheckInDaily: 5,
} as const;

export const XP_SOURCE_LABELS: Record<XpSourceType, string> = {
  'daily-salah': 'Daily Salah',
  'qaza-salah': 'Qaza Recovery',
  'adhkar-rep': 'Daily Adhkar',
  'adhkar-collection': 'Adhkar Collections',
  'custom-dhikr': 'Custom Dhikr',
  'quran-reading': 'Quran Reading Time',
  'quran-ayah': 'Quran Ayahs Read',
  'quran-milestone': 'Quran Milestones',
  'menstrual-checkin': 'Self-Care Check-in',
};

export const XP_DISCLAIMER =
  'XP and levels are local habit-tracking metrics designed to encourage consistency — they do not represent divine reward or spiritual worth.';

export interface LevelDefinition {
  level: number;
  name: string;
  minXp: number;
  description: string;
}

export const LEVELS: LevelDefinition[] = [
  {
    level: 1,
    name: 'Little Seed',
    minXp: 0,
    description: 'Every quiet habit begins with a sincere first step.',
  },
  {
    level: 2,
    name: 'Growing Sprout',
    minXp: 100,
    description: 'Steady daily moments of remembrance taking root.',
  },
  {
    level: 3,
    name: 'Budding Flower',
    minXp: 350,
    description: 'Consistent prayer, dhikr, and reflection blossoming.',
  },
  {
    level: 4,
    name: 'Flourishing Garden',
    minXp: 800,
    description: 'A thriving daily rhythm nurtured with patience.',
  },
  {
    level: 5,
    name: 'Moonlit Garden',
    minXp: 1800,
    description: 'Calm perseverance across days, weeks, and chapters.',
  },
  {
    level: 6,
    name: 'Radiant Garden',
    minXp: 3500,
    description: 'A deeply rooted, joyful lifelong journal of devotion.',
  },
];

export interface LevelProgressInfo {
  totalXp: number;
  currentLevel: LevelDefinition;
  nextLevel: LevelDefinition | null;
  xpIntoCurrentLevel: number;
  xpNeededForNext: number;
  progressPercent: number;
}

export function calculateLevelProgress(totalXp: number): LevelProgressInfo {
  const safeXp = Math.max(0, Math.floor(totalXp));
  let current = LEVELS[0]!;
  let next: LevelDefinition | null = LEVELS[1] ?? null;

  for (let i = 0; i < LEVELS.length; i++) {
    if (safeXp >= LEVELS[i]!.minXp) {
      current = LEVELS[i]!;
      next = LEVELS[i + 1] ?? null;
    }
  }

  if (!next) {
    return {
      totalXp: safeXp,
      currentLevel: current,
      nextLevel: null,
      xpIntoCurrentLevel: safeXp - current.minXp,
      xpNeededForNext: 0,
      progressPercent: 100,
    };
  }

  const span = next.minXp - current.minXp;
  const into = safeXp - current.minXp;
  const pct = Math.min(100, Math.max(0, Math.round((into / span) * 100)));

  return {
    totalXp: safeXp,
    currentLevel: current,
    nextLevel: next,
    xpIntoCurrentLevel: into,
    xpNeededForNext: Math.max(0, next.minXp - safeXp),
    progressPercent: pct,
  };
}
