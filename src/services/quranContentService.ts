import { db } from '../db/database';
import { getJuzForAyah, SURAH_LIST } from '../data/quranMetadata';
import type { QuranTranslationOptionId } from '../domain/types';

export interface QuranTranslationMeta {
  id: QuranTranslationOptionId;
  name: string;
  translator: string;
  editionNote: string;
}

export const AVAILABLE_TRANSLATIONS: QuranTranslationMeta[] = [
  {
    id: 20,
    name: 'Saheeh International',
    translator: 'Saheeh International (Abul-Qasim Publishing House)',
    editionNote: 'Published English translation via Quran.com API v4 (Resource #20)',
  },
  {
    id: 85,
    name: 'M.A.S. Abdel Haleem',
    translator: 'Prof. M.A.S. Abdel Haleem (Oxford World’s Classics)',
    editionNote: 'Published English translation via Quran.com API v4 (Resource #85)',
  },
  {
    id: 19,
    name: 'M. Pickthall',
    translator: 'Mohammed Marmaduke William Pickthall',
    editionNote: 'Classic published English translation via Quran.com API v4 (Resource #19)',
  },
  {
    id: 22,
    name: 'A. Yusuf Ali',
    translator: 'Abdullah Yusuf Ali',
    editionNote: 'Classic published English translation via Quran.com API v4 (Resource #22)',
  },
];

export const QURAN_RECITER_META = {
  id: 7,
  name: 'Sheikh Mishary Rashid Alafasy',
  style: 'Murattal',
  provider: 'Quran.com / QuranicAudio.com',
  wbwReciterName: 'Imam Wisam Sharieff',
  wbwProvider: 'Quran.com Word-by-Word Audio (audio.qurancdn.com)',
} as const;

export const TAFSIR_IBN_KATHIR_META = {
  resourceId: 169,
  title: 'Tafsir Ibn Kathir (Abridged)',
  author: 'Hafiz Imad al-Din Ismail ibn Kathir (d. 774 AH)',
  edition: 'Darussalam English Abridged Edition (supervised by Shaykh Safiur-Rahman al-Mubarakpuri)',
  provider: 'Quran.com Public API v4 (Resource #169)',
} as const;

export interface QuranWordData {
  id: number;
  position: number;
  charType: 'word' | 'end' | 'pause';
  textUthmani: string;
  textTajweed: string;
  translation: string;
  transliteration: string;
  /** Relative WBW audio path (e.g. 'wbw/001_001_001.mp3'), resolved to https://audio.qurancdn.com/... */
  wbwAudioUrl: string | null;
}

export interface QuranVerseData {
  id: number;
  surahNumber: number;
  ayahNumber: number;
  ayahKey: string;
  juzNumber: number;
  pageNumber: number;
  textUthmani: string;
  textTajweed: string;
  translationText: string;
  transliterationText: string;
  words: QuranWordData[];
}

export interface ChapterVerseTiming {
  ayahKey: string;
  timestampFrom: number; // ms
  timestampTo: number; // ms
  duration: number; // ms
  /** Verified [wordPosition (1-based), startMs, endMs] tuples matched to the chapter recording */
  segments: [number, number, number][];
}

export interface ChapterAudioData {
  surahNumber: number;
  reciterId: number;
  reciterName: string;
  audioUrl: string;
  fileSize: number;
  durationMs: number;
  verseTimings: ChapterVerseTiming[];
  hasVerifiedWordTimings: boolean;
}

export interface TafsirEntryData {
  ayahKey: string;
  resourceId: number;
  resourceName: string;
  editionNote: string;
  paragraphs: { kind: 'heading' | 'paragraph'; text: string }[];
}

const QURAN_API_BASE = 'https://api.quran.com/api/v4';
const QDC_AUDIO_API_BASE = 'https://api.qurancdn.com/api/qdc/audio/reciters/7/audio_files';
const WBW_AUDIO_BASE = 'https://audio.qurancdn.com/';

function cleanTranslationHtml(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(/<sup\b[^>]*>[\s\S]*?<\/sup>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Safely parses verified Tafsir Ibn Kathir HTML into clean, XSS-free structured blocks
 * without summarizing, altering, or inventing any scholarly content.
 */
export function parseTafsirHtmlBlocks(
  rawHtml: string
): { kind: 'heading' | 'paragraph'; text: string }[] {
  if (!rawHtml) return [];
  const blocks: { kind: 'heading' | 'paragraph'; text: string }[] = [];

  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(rawHtml, 'text/html');
    const walk = (node: ChildNode) => {
      if (node.nodeType === 1) {
        const el = node as HTMLElement;
        const tag = el.tagName.toLowerCase();
        if (tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4') {
          const txt = (el.textContent ?? '').replace(/\s+/g, ' ').trim();
          if (txt) blocks.push({ kind: 'heading', text: txt });
          return;
        }
        if (tag === 'p' || tag === 'li' || tag === 'blockquote') {
          const txt = (el.textContent ?? '').replace(/\s+/g, ' ').trim();
          if (txt) blocks.push({ kind: 'paragraph', text: txt });
          return;
        }
        for (const child of Array.from(el.childNodes)) {
          walk(child);
        }
      } else if (node.nodeType === 3) {
        const txt = (node.textContent ?? '').replace(/\s+/g, ' ').trim();
        if (txt) blocks.push({ kind: 'paragraph', text: txt });
      }
    };
    for (const child of Array.from(doc.body.childNodes)) {
      walk(child);
    }
  } else {
    const stripped = rawHtml
      .replace(/<\/(h[1-4]|p|div|li)>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    for (const text of stripped) {
      blocks.push({ kind: 'paragraph', text });
    }
  }

  return blocks;
}

interface RawVerseApiResponse {
  verses: Array<{
    id: number;
    verse_number: number;
    verse_key: string;
    juz_number?: number;
    page_number?: number;
    text_uthmani?: string;
    text_uthmani_tajweed?: string;
    translations?: Array<{ text: string; resource_id: number }>;
    words?: Array<{
      id: number;
      position: number;
      char_type_name: string;
      text_uthmani?: string;
      text?: string;
      text_uthmani_tajweed?: string;
      audio_url?: string | null;
      translation?: { text?: string | null } | null;
      transliteration?: { text?: string | null } | null;
    }>;
  }>;
  pagination?: {
    current_page: number;
    next_page: number | null;
    total_pages: number;
  };
}

function mapRawVerse(
  surahNumber: number,
  raw: RawVerseApiResponse['verses'][number]
): QuranVerseData {
  const words: QuranWordData[] = (raw.words ?? [])
    .filter((w) => w.char_type_name === 'word')
    .map((w) => ({
      id: w.id,
      position: w.position,
      charType: 'word',
      textUthmani: w.text_uthmani || w.text || '',
      textTajweed: w.text_uthmani_tajweed || w.text_uthmani || w.text || '',
      translation: w.translation?.text?.trim() || '',
      transliteration: w.transliteration?.text?.trim() || '',
      wbwAudioUrl: w.audio_url
        ? w.audio_url.startsWith('http')
          ? w.audio_url
          : `${WBW_AUDIO_BASE}${w.audio_url.replace(/^\/+/, '')}`
        : null,
    }));

  const transliterationText = words
    .map((w) => w.transliteration)
    .filter(Boolean)
    .join(' ');

  return {
    id: raw.id,
    surahNumber,
    ayahNumber: raw.verse_number,
    ayahKey: raw.verse_key,
    juzNumber: raw.juz_number ?? getJuzForAyah(surahNumber, raw.verse_number),
    pageNumber: raw.page_number ?? 1,
    textUthmani: raw.text_uthmani || words.map((w) => w.textUthmani).join(' '),
    textTajweed: raw.text_uthmani_tajweed || raw.text_uthmani || '',
    translationText: cleanTranslationHtml(raw.translations?.[0]?.text ?? ''),
    transliterationText,
    words,
  };
}

/**
 * Loads all verses for a Surah (Arabic Uthmani, word-by-word tokens, Tajweed markup,
 * published translation, and transliteration), returning from local IndexedDB cache first
 * for instant offline access and caching dynamically on fetch.
 */
export async function fetchChapterVerses(
  surahNumber: number,
  translationId: QuranTranslationOptionId = 20
): Promise<{ verses: QuranVerseData[]; fromCache: boolean }> {
  const cacheKey = `chapter_verses_${surahNumber}_tr_${translationId}`;
  const cached = await db.quranCache.get(cacheKey);
  if (cached) {
    try {
      const parsed = JSON.parse(cached.payload) as QuranVerseData[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return { verses: parsed, fromCache: true };
      }
    } catch {
      // Corrupt cache entry; refetch below
    }
  }

  const allVerses: QuranVerseData[] = [];
  let page = 1;
  let totalPages = 1;

  while (page <= totalPages) {
    const url =
      `${QURAN_API_BASE}/verses/by_chapter/${surahNumber}` +
      `?language=en&words=true&translations=${translationId}` +
      `&fields=text_uthmani,text_uthmani_tajweed,juz_number,page_number` +
      `&word_fields=text_uthmani,text_uthmani_tajweed,audio_url,translation,transliteration` +
      `&per_page=50&page=${page}`;

    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Could not load Surah ${surahNumber} (HTTP ${res.status}).`);
    }
    const json = (await res.json()) as RawVerseApiResponse;
    for (const v of json.verses ?? []) {
      allVerses.push(mapRawVerse(surahNumber, v));
    }
    totalPages = json.pagination?.total_pages ?? 1;
    page += 1;
  }

  await db.quranCache.put({
    cacheKey,
    kind: 'chapter-verses',
    payload: JSON.stringify(allVerses),
    updatedAt: new Date().toISOString(),
  });

  return { verses: allVerses, fromCache: false };
}

/**
 * Fetches verified chapter audio metadata & genuine word-level timing segments for
 * Sheikh Mishary Rashid Alafasy (Reciter 7). Cached in IndexedDB for offline timing support.
 */
export async function fetchChapterAudioTimings(
  surahNumber: number
): Promise<{ audio: ChapterAudioData; fromCache: boolean }> {
  const cacheKey = `chapter_audio_reciter7_${surahNumber}`;
  const cached = await db.quranCache.get(cacheKey);
  if (cached) {
    try {
      const parsed = JSON.parse(cached.payload) as ChapterAudioData;
      if (parsed && parsed.audioUrl) {
        return { audio: parsed, fromCache: true };
      }
    } catch {
      // Refetch below
    }
  }

  const url = `${QDC_AUDIO_API_BASE}?chapter=${surahNumber}&segments=true`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Could not load recitation timings for Surah ${surahNumber}.`);
  }

  const json = (await res.json()) as {
    audio_files?: Array<{
      chapter_id: number;
      audio_url: string;
      file_size?: number;
      duration?: number;
      verse_timings?: Array<{
        verse_key: string;
        timestamp_from: number;
        timestamp_to: number;
        duration: number;
        segments?: number[][];
      }>;
    }>;
  };

  const file = json.audio_files?.[0];
  if (!file || !file.audio_url) {
    throw new Error(`No verified recitation audio found for Surah ${surahNumber}.`);
  }

  const verseTimings: ChapterVerseTiming[] = (file.verse_timings ?? []).map((vt) => ({
    ayahKey: vt.verse_key,
    timestampFrom: vt.timestamp_from,
    timestampTo: vt.timestamp_to,
    duration: vt.duration,
    segments: (vt.segments ?? [])
      .filter((seg) => Array.isArray(seg) && seg.length >= 3)
      .map((seg) => [Number(seg[0]), Number(seg[1]), Number(seg[2])] as [number, number, number]),
  }));

  const hasVerifiedWordTimings = verseTimings.some((vt) => vt.segments.length > 0);

  const audio: ChapterAudioData = {
    surahNumber,
    reciterId: QURAN_RECITER_META.id,
    reciterName: QURAN_RECITER_META.name,
    audioUrl: file.audio_url,
    fileSize: Math.round(file.file_size ?? 0),
    durationMs: Math.round(file.duration ?? 0),
    verseTimings,
    hasVerifiedWordTimings,
  };

  await db.quranCache.put({
    cacheKey,
    kind: 'chapter-audio',
    payload: JSON.stringify(audio),
    updatedAt: new Date().toISOString(),
  });

  return { audio, fromCache: false };
}

/**
 * Fetches verified Tafsir Ibn Kathir (Abridged — Darussalam English Edition, Resource #169)
 * for a specific Ayah key (e.g. "2:255") and caches it locally in IndexedDB for offline access.
 */
export async function fetchTafsirIbnKathir(
  ayahKey: string
): Promise<{ tafsir: TafsirEntryData; fromCache: boolean }> {
  const cacheKey = `tafsir_169_${ayahKey}`;
  const cached = await db.quranCache.get(cacheKey);
  if (cached) {
    try {
      const parsed = JSON.parse(cached.payload) as TafsirEntryData;
      if (parsed && Array.isArray(parsed.paragraphs)) {
        return { tafsir: parsed, fromCache: true };
      }
    } catch {
      // Refetch
    }
  }

  const url = `${QURAN_API_BASE}/tafsirs/${TAFSIR_IBN_KATHIR_META.resourceId}/by_ayah/${encodeURIComponent(ayahKey)}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Could not load Tafsir Ibn Kathir for Ayah ${ayahKey}.`);
  }

  const json = (await res.json()) as {
    tafsir?: {
      resource_id?: number;
      resource_name?: string;
      text?: string;
    };
  };

  const rawHtml = json.tafsir?.text ?? '';
  const paragraphs = parseTafsirHtmlBlocks(rawHtml);

  const tafsir: TafsirEntryData = {
    ayahKey,
    resourceId: TAFSIR_IBN_KATHIR_META.resourceId,
    resourceName: json.tafsir?.resource_name || TAFSIR_IBN_KATHIR_META.title,
    editionNote: `${TAFSIR_IBN_KATHIR_META.author} — ${TAFSIR_IBN_KATHIR_META.edition}`,
    paragraphs,
  };

  await db.quranCache.put({
    cacheKey,
    kind: 'tafsir',
    payload: JSON.stringify(tafsir),
    updatedAt: new Date().toISOString(),
  });

  return { tafsir, fromCache: false };
}

/**
 * Returns the list of Surah numbers currently cached locally for offline text reading.
 */
export async function getCachedSurahNumbers(
  translationId: QuranTranslationOptionId = 20
): Promise<number[]> {
  const entries = await db.quranCache.where('kind').equals('chapter-verses').toArray();
  const suffix = `_tr_${translationId}`;
  const nums: number[] = [];
  for (const e of entries) {
    if (e.cacheKey.startsWith('chapter_verses_') && e.cacheKey.endsWith(suffix)) {
      const n = Number(e.cacheKey.slice('chapter_verses_'.length, -suffix.length));
      if (Number.isInteger(n) && n >= 1 && n <= 114) nums.push(n);
    }
  }
  return nums.sort((a, b) => a - b);
}

/**
 * Optional user-initiated offline pack download: caches all 114 Surahs of verified Quran text
 * + translation + Tajweed + word-by-word metadata directly into local IndexedDB (never synced to Drive).
 */
export async function downloadAllChaptersTextForOffline(
  translationId: QuranTranslationOptionId,
  onProgress?: (completed: number, total: number, currentSurahName: string) => void,
  signal?: AbortSignal
): Promise<{ cachedCount: number; cancelled: boolean }> {
  const existing = new Set(await getCachedSurahNumbers(translationId));
  let completed = existing.size;
  const total = SURAH_LIST.length;

  for (const surah of SURAH_LIST) {
    if (signal?.aborted) {
      return { cachedCount: completed, cancelled: true };
    }
    if (existing.has(surah.id)) {
      onProgress?.(completed, total, surah.nameSimple);
      continue;
    }
    await fetchChapterVerses(surah.id, translationId);
    completed += 1;
    onProgress?.(completed, total, surah.nameSimple);
  }

  return { cachedCount: completed, cancelled: false };
}
