import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../db/database';
import {
  getJuzForAyah,
  getJuzStartAyah,
  JUZ_LIST,
  SURAH_LIST,
  TOTAL_QURAN_AYAHS,
  TOTAL_QURAN_JUZS,
  TOTAL_QURAN_SURAHS,
} from '../data/quranMetadata';
import { createBackupPayload, restoreBackupPayload, validateBackupJson } from '../services/backupService';
import { createDefaultGoalSettings } from '../services/goalEngine';
import { completeOnboarding, resetAllApplicationData } from '../services/journalService';
import {
  computePronunciationClipWindow,
  findActiveSegmentAtTime,
} from '../services/quranAudioService';
import { parseTafsirHtmlBlocks, type ChapterVerseTiming } from '../services/quranContentService';
import { computeQuranProgressStats } from '../services/quranMetrics';
import {
  deleteQuranBookmark,
  logPhysicalQuranReading,
  markAyahAsRead,
  recordQuranListeningLog,
  saveQuranBookmark,
  unmarkAyahReadToday,
  updateQuranSettings,
} from '../services/quranProgressService';
import { createEmptyTombstones, mergeSyncEnvelopes, type SyncEnvelope } from '../services/syncMergeEngine';
import { parseTajweedMarkup, stripTajweedMarkupToText } from '../services/tajweedParser';

async function resetDbForQuranTests() {
  await resetAllApplicationData();

  await completeOnboarding({
    name: 'Amina',
    dateOfBirth: '2000-01-01',
    theme: 'matcha',
    qazaStartOption: 'custom',
    qazaStartDate: '2026-04-01',
    todayDateKey: '2026-04-10',
    estimation: {
      qazaStartDate: '2026-04-01',
      todayDateKey: '2026-04-10',
      baseClassification: 'estimated-missed',
      estimatedAlreadyCompletedPercent: 100,
      knownCompletedRanges: [],
      exemptions: [],
    },
    goalSettings: createDefaultGoalSettings(),
  });
}

describe('Quran Metadata Completeness (114 Surahs, 30 Juz, 6,236 Ayahs)', () => {
  it('contains all 114 Surahs and 30 Juz summing to exactly 6,236 Ayahs', () => {
    expect(SURAH_LIST.length).toBe(TOTAL_QURAN_SURAHS);
    expect(JUZ_LIST.length).toBe(TOTAL_QURAN_JUZS);

    const surahAyahSum = SURAH_LIST.reduce((acc, s) => acc + s.versesCount, 0);
    const juzAyahSum = JUZ_LIST.reduce((acc, j) => acc + j.versesCount, 0);

    expect(surahAyahSum).toBe(TOTAL_QURAN_AYAHS);
    expect(juzAyahSum).toBe(TOTAL_QURAN_AYAHS);
    expect(SURAH_LIST[0]?.nameSimple).toBe('Al-Fatihah');
    expect(SURAH_LIST[0]?.versesCount).toBe(7);
    expect(SURAH_LIST[1]?.nameSimple).toBe('Al-Baqarah');
    expect(SURAH_LIST[1]?.versesCount).toBe(286);
    expect(SURAH_LIST[113]?.nameSimple).toBe('An-Nas');
    expect(SURAH_LIST[113]?.versesCount).toBe(6);
  });

  it('maps Ayahs to their exact Juz boundaries accurately', () => {
    expect(getJuzForAyah(1, 1)).toBe(1);
    expect(getJuzForAyah(2, 141)).toBe(1);
    expect(getJuzForAyah(2, 142)).toBe(2);
    expect(getJuzForAyah(2, 255)).toBe(3);
    expect(getJuzForAyah(112, 1)).toBe(30);
    expect(getJuzForAyah(114, 6)).toBe(30);

    expect(getJuzStartAyah(1)).toEqual({ surahNumber: 1, ayahNumber: 1 });
    expect(getJuzStartAyah(2)).toEqual({ surahNumber: 2, ayahNumber: 142 });
    expect(getJuzStartAyah(30)).toEqual({ surahNumber: 78, ayahNumber: 1 });
  });
});

describe('Tajweed Parser & Arabic Text Integrity', () => {
  it('parses verified Tajweed rules without mutating a single Arabic letter or diacritic', () => {
    const rawUthmani = 'ٱلرَّحۡمَـٰنِ';
    const rawTajweed =
      '<rule class=ham_wasl>ٱ</rule><rule class=laam_shamsiyah>ل</rule>رَّحۡمَ<rule class=madda_normal>ـٰ</rule>نِ';

    const spans = parseTajweedMarkup(rawTajweed);
    expect(stripTajweedMarkupToText(rawTajweed)).toBe(rawUthmani);
    expect(spans.some((s) => s.ruleFamily === 'madd')).toBe(true);
    expect(spans.some((s) => s.ruleFamily === 'silent')).toBe(true);
  });

  it('identifies Ghunnah, Ikhfa, Idgham, Iqlab, and Qalqalah accurately', () => {
    const sample =
      '<rule class=ghunnah>نّ</rule><rule class=ikhafa>ن</rule><rule class=idgham_ghunnah>ن</rule><rule class=iqlab>ن</rule><rule class=qalaqah>قْ</rule>';
    const spans = parseTajweedMarkup(sample);
    expect(spans.map((s) => s.ruleFamily)).toEqual([
      'ghunnah',
      'ikhfa',
      'idgham',
      'iqlab',
      'qalqalah',
    ]);
    expect(stripTajweedMarkupToText(sample)).toBe('نّنننقْ');
  });

  it('parses verified Tafsir Ibn Kathir HTML safely into structured blocks without raw tags', () => {
    const html = '<h2>The Meaning of Al-Fatihah</h2><p>This Surah is called Al-Fatihah.</p>';
    const blocks = parseTafsirHtmlBlocks(html);
    expect(blocks).toEqual([
      { kind: 'heading', text: 'The Meaning of Al-Fatihah' },
      { kind: 'paragraph', text: 'This Surah is called Al-Fatihah.' },
    ]);
  });
});

describe('Word-by-Word Audio Synchronization & Contextual Clip Calculator', () => {
  const sampleTimings: ChapterVerseTiming[] = [
    {
      ayahKey: '1:1',
      timestampFrom: 0,
      timestampTo: 6090,
      duration: 6090,
      segments: [
        [1, 0, 580],
        [2, 580, 1409],
        [3, 1409, 2502],
        [4, 2502, 5840],
      ],
    },
    {
      // Repeated word positions in the same verse (e.g. words 1 and 3 share the same Arabic word)
      ayahKey: '1:6',
      timestampFrom: 25000,
      timestampTo: 30000,
      duration: 5000,
      segments: [
        [1, 25000, 25250], // short 250ms connected word
        [2, 25250, 26800],
        [3, 26800, 29800],
      ],
    },
    {
      // Verse with no word-level timings -> MUST fall back to Ayah-level highlight, NEVER estimate!
      ayahKey: '1:7',
      timestampFrom: 30000,
      timestampTo: 42000,
      duration: 12000,
      segments: [],
    },
  ];

  it('maps playback timestamps to exact words and handles seeking across verses', () => {
    expect(findActiveSegmentAtTime(sampleTimings, 250)).toEqual({
      ayahKey: '1:1',
      wordPosition: 1,
      isWordTimed: true,
    });
    expect(findActiveSegmentAtTime(sampleTimings, 2000)).toEqual({
      ayahKey: '1:1',
      wordPosition: 3,
      isWordTimed: true,
    });
    // Seek directly into Ayah 1:6 word 3 (repeated phrase)
    expect(findActiveSegmentAtTime(sampleTimings, 27500)).toEqual({
      ayahKey: '1:6',
      wordPosition: 3,
      isWordTimed: true,
    });
  });

  it('falls back to Ayah-level highlight when verified word segments are unavailable', () => {
    expect(findActiveSegmentAtTime(sampleTimings, 35000)).toEqual({
      ayahKey: '1:7',
      wordPosition: null,
      isWordTimed: false,
    });
  });

  it('expands very brief/connected words into contextual phrase clips without clipping', () => {
    // Word 2 in 1:1 is 829ms -> isolated segment
    const standalone = computePronunciationClipWindow(sampleTimings[0], 2);
    expect(standalone?.isContextualPhrase).toBe(false);
    expect(standalone?.coveredWordPositions).toEqual([2]);

    // Word 1 in 1:6 is only 250ms -> contextual phrase including word 2
    const contextual = computePronunciationClipWindow(sampleTimings[1], 1);
    expect(contextual?.isContextualPhrase).toBe(true);
    expect(contextual?.coveredWordPositions).toEqual([1, 2]);
  });
});

describe('Confirmed Ayah Progress, Streaks, XP Deduplication, Bookmarks & Sync Safety', () => {
  beforeEach(async () => {
    await resetDbForQuranTests();
  });

  it('prevents duplicate XP, tracks rereads vs unique completion, and unlocks Surah stickers', async () => {
    // Complete Ayah 1:1 twice on the same day without allowReread -> second call is a safe no-op
    const first = await markAyahAsRead({ surahNumber: 1, ayahNumber: 1, dateKey: '2026-04-10' });
    expect(first.xpAwarded).toBeGreaterThan(0);
    expect(first.newlyUnlocked).toContain('quran-first-ayah');

    const dup = await markAyahAsRead({ surahNumber: 1, ayahNumber: 1, dateKey: '2026-04-10' });
    expect(dup.wasAlreadyReadToday).toBe(true);
    expect(dup.xpAwarded).toBe(0);

    // Intentional reread increments readCount without duplicating unique Ayah count or XP
    const reread = await markAyahAsRead({
      surahNumber: 1,
      ayahNumber: 1,
      dateKey: '2026-04-10',
      allowRereadToday: true,
    });
    expect(reread.record.readCount).toBe(2);
    expect(reread.xpAwarded).toBe(0);

    // Complete remaining 6 Ayahs of Surah Al-Fatihah -> unlocks quran-first-surah!
    let unlockedAll: string[] = [];
    for (let a = 2; a <= 7; a++) {
      const r = await markAyahAsRead({ surahNumber: 1, ayahNumber: a, dateKey: '2026-04-10' });
      unlockedAll.push(...r.newlyUnlocked);
    }
    expect(unlockedAll).toContain('quran-first-surah');

    const progress = await db.quranProgress.toArray();
    const stats = computeQuranProgressStats(progress, [], '2026-04-10', 10);
    expect(stats.uniqueAyahsRead).toBe(7);
    expect(stats.totalRecitationsCount).toBe(8);
    expect(stats.completedSurahs).toContain(1);

    // Undo today's Ayah 1:7 cleanly reverses its XP without removing earned stickers
    await unmarkAyahReadToday({ surahNumber: 1, ayahNumber: 7, dateKey: '2026-04-10' });
    const afterUndo = await db.quranProgress.toArray();
    expect(afterUndo.length).toBe(6);
    const earnedIds = (await db.earnedAchievements.toArray()).map((e) => e.id);
    expect(earnedIds).toContain('quran-first-surah');
  });

  it('tracks 7-day local reading streaks and preserves progress if a streak pauses', async () => {
    const dates = [
      '2026-04-01',
      '2026-04-02',
      '2026-04-03',
      '2026-04-04',
      '2026-04-05',
      '2026-04-06',
      '2026-04-07',
    ];
    let unlocked: string[] = [];
    for (let i = 0; i < dates.length; i++) {
      const r = await markAyahAsRead({
        surahNumber: 2,
        ayahNumber: i + 1,
        dateKey: dates[i],
      });
      unlocked.push(...r.newlyUnlocked);
    }
    expect(unlocked).toContain('quran-streak-7');

    // On 2026-04-10 (after a 2-day gap), currentStreak resets to 0, but longestStreak=7 & uniqueAyahsRead=7 remain intact!
    const rows = await db.quranProgress.toArray();
    const statsLater = computeQuranProgressStats(rows, [], '2026-04-10', 10);
    expect(statsLater.currentStreak).toBe(0);
    expect(statsLater.longestStreak).toBe(7);
    expect(statsLater.uniqueAyahsRead).toBe(7);
  });

  it('distinguishes physical Mushaf reading from listening-only logs and persists bookmarks & notes', async () => {
    const phys = await logPhysicalQuranReading({
      durationMinutes: 20,
      surah: 'Surah Al-Kahf',
      ayahNotes: 'Ayah 1-40',
      dateKey: '2026-04-10',
    });
    expect(phys.session.source).toBe('physical');
    expect(phys.xpAwarded).toBe(40);

    const listen = await recordQuranListeningLog({
      surahNumber: 1,
      ayahKey: '1:1',
      durationSeconds: 90,
      reciterName: 'Sheikh Mishary Rashid Alafasy',
      dateKey: '2026-04-10',
    });
    expect(listen?.durationSeconds).toBe(90);
    // Listening alone NEVER marks any Ayah as read!
    expect((await db.quranProgress.toArray()).length).toBe(0);

    const bm = await saveQuranBookmark({
      surahNumber: 2,
      ayahNumber: 255,
      folder: 'Favorites',
      personalNote: 'Ayat al-Kursi reflection',
    });
    expect((await db.quranBookmarks.toArray()).length).toBe(1);
    expect(bm.juzNumber).toBe(3);

    await deleteQuranBookmark(bm.id);
    expect((await db.quranBookmarks.toArray()).length).toBe(0);
  });

  it('excludes cached Quran content from backups/sync and merges cross-device progress cleanly', async () => {
    await markAyahAsRead({ surahNumber: 1, ayahNumber: 1, dateKey: '2026-04-10' });
    await saveQuranBookmark({
      surahNumber: 1,
      ayahNumber: 1,
      folder: 'General',
      personalNote: 'Opening verse',
    });
    await updateQuranSettings({ dailyAyahGoal: 20, tajweedEnabled: true });

    // Store large cached Surah data locally in quranCache
    await db.quranCache.put({
      cacheKey: 'chapter_verses_1_tr_20',
      kind: 'chapter-verses',
      payload: JSON.stringify([{ ayahKey: '1:1', textUthmani: 'بِسْمِ ٱللَّهِ' }]),
      updatedAt: new Date().toISOString(),
    });

    const backup = await createBackupPayload();
    const rawJson = JSON.stringify(backup);
    // Cached Quran text MUST NOT appear in backup/sync payloads!
    expect(rawJson).not.toContain('chapter_verses_1_tr_20');
    expect(backup.data.quranProgress?.length).toBe(1);
    expect(backup.data.quranBookmarks?.length).toBe(1);
    expect(backup.data.quranSettings?.dailyAyahGoal).toBe(20);

    // Backup validation & restore round-trip
    const validated = validateBackupJson(rawJson);
    expect(validated.ok).toBe(true);
    await db.quranProgress.clear();
    await db.quranBookmarks.clear();
    if (validated.ok) {
      await restoreBackupPayload(validated.payload);
    }
    expect((await db.quranProgress.toArray()).length).toBe(1);
    expect((await db.quranBookmarks.toArray()).length).toBe(1);

    // Cross-device merge test: Device A has 1:1, Device B has 1:2
    const localEnv: SyncEnvelope = {
      format: 'salah-journal-sync-v1',
      schemaVersion: 4,
      revision: 1,
      deviceId: 'dev_a',
      accountSub: 'sub_1',
      accountEmail: 'user@example.com',
      updatedAt: '2026-04-10T10:00:00.000Z',
      deletedIds: createEmptyTombstones(),
      data: backup.data,
    };
    const remoteEnv: SyncEnvelope = {
      ...localEnv,
      deviceId: 'dev_b',
      updatedAt: '2026-04-10T11:00:00.000Z',
      data: {
        ...backup.data,
        quranProgress: [
          {
            ayahKey: '1:2',
            surahNumber: 1,
            ayahNumber: 2,
            juzNumber: 1,
            readCount: 1,
            firstReadAt: '2026-04-10T11:00:00.000Z',
            lastReadAt: '2026-04-10T11:00:00.000Z',
            lastReadDateKey: '2026-04-10',
            readDateKeys: ['2026-04-10'],
            updatedAt: '2026-04-10T11:00:00.000Z',
          },
        ],
      },
    };
    const { merged } = mergeSyncEnvelopes(localEnv, remoteEnv);
    expect(merged.data.quranProgress?.map((p) => p.ayahKey).sort()).toEqual(['1:1', '1:2']);
  });
});
