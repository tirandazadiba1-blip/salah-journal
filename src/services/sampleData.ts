import { completeOnboarding, logQuickQaza, setDailyPrayerStatus } from './journalService';
import { createDefaultGoalSettings } from './goalEngine';
import type { ThemeId } from '../domain/types';
import { getTodayDateKey, shiftDateKey } from '../utils/dates';

/**
 * Seeds a completely fictional demo journal ("Amina") for portfolio previews or trying out the app.
 * Contains zero real personal data.
 */
export async function loadSampleDemoJournal(theme: ThemeId = 'matcha'): Promise<void> {
  const todayKey = getTodayDateKey();
  const qazaStartDate = '2021-01-01';

  await completeOnboarding({
    name: 'Amina',
    dateOfBirth: '2011-01-01',
    theme,
    qazaStartOption: 'age10',
    qazaStartDate,
    todayDateKey: todayKey,
    estimation: {
      qazaStartDate,
      todayDateKey: todayKey,
      baseClassification: 'estimated-missed',
      estimatedAlreadyCompletedPercent: 55,
      knownCompletedRanges: [
        {
          id: 'demo_range_1',
          startDate: '2025-01-01',
          endDate: '2025-12-31',
          label: 'Consistent Year',
        },
      ],
      exemptions: [
        {
          id: 'demo_ex_1',
          category: 'menstruation',
          mode: 'recurring',
          label: 'Monthly cycle (sample)',
          startDate: '2023-01-05',
          daysPerCycle: 6,
          cycleLengthDays: 29,
          createdAt: new Date().toISOString(),
        },
      ],
    },
    goalSettings: {
      ...createDefaultGoalSettings(),
      planId: 'balanced',
      dailyTotalTarget: 5,
    },
  });

  // Log a few sample days of Qaza recovery so charts, calendars, and stickers shine
  await logQuickQaza(
    { fajr: 6, dhuhr: 5, asr: 5, maghrib: 4, isha: 5 },
    { note: 'Weekend Qaza session', todayKey: shiftDateKey(todayKey, -4) }
  );
  await logQuickQaza(
    { fajr: 4, dhuhr: 4, asr: 4, maghrib: 4, isha: 4 },
    { note: 'Steady weekday pace', todayKey: shiftDateKey(todayKey, -2) }
  );
  await logQuickQaza(
    { fajr: 3, dhuhr: 3, asr: 2, maghrib: 2, isha: 2 },
    { note: 'Morning & evening recovery', todayKey }
  );

  // Mark 3 of today's prayers completed
  await setDailyPrayerStatus(todayKey, 'fajr', 'completed', todayKey);
  await setDailyPrayerStatus(todayKey, 'dhuhr', 'completed', todayKey);
  await setDailyPrayerStatus(todayKey, 'asr', 'completed', todayKey);
}
