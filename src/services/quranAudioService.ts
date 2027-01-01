import type { ChapterVerseTiming } from './quranContentService';

export const QURAN_AUDIO_CACHE_NAME = 'salah-journal-quran-audio-v1';

export interface ActiveSyncPosition {
  ayahKey: string | null;
  /** 1-based word position within the Ayah, or null when only Ayah-level timing is available */
  wordPosition: number | null;
  /** True only when highlighting is driven by genuine reciter-matched word segments */
  isWordTimed: boolean;
}

/**
 * Maps an exact audio playback position (in milliseconds) to the currently recited Ayah
 * and word using ONLY genuine reciter-matched timestamps.
 * Never estimates word positions by dividing verse duration equally!
 */
export function findActiveSegmentAtTime(
  verseTimings: ChapterVerseTiming[],
  currentTimeMs: number
): ActiveSyncPosition {
  if (!verseTimings || verseTimings.length === 0 || currentTimeMs < 0) {
    return { ayahKey: null, wordPosition: null, isWordTimed: false };
  }

  // Binary search for the verse containing currentTimeMs
  let lo = 0;
  let hi = verseTimings.length - 1;
  let activeVerse: ChapterVerseTiming | null = null;

  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const vt = verseTimings[mid]!;
    if (currentTimeMs < vt.timestampFrom) {
      hi = mid - 1;
    } else if (currentTimeMs >= vt.timestampTo) {
      lo = mid + 1;
    } else {
      activeVerse = vt;
      break;
    }
  }

  // Handle slight boundary overlap between adjacent verses
  if (!activeVerse) {
    for (const vt of verseTimings) {
      if (currentTimeMs >= vt.timestampFrom && currentTimeMs <= vt.timestampTo) {
        activeVerse = vt;
        break;
      }
    }
  }

  if (!activeVerse) {
    return { ayahKey: null, wordPosition: null, isWordTimed: false };
  }

  if (!activeVerse.segments || activeVerse.segments.length === 0) {
    return {
      ayahKey: activeVerse.ayahKey,
      wordPosition: null,
      isWordTimed: false,
    };
  }

  // Find the exact matching word segment (supports repeated words because each occurrence
  // has its own distinct [wordPosition, startMs, endMs] entry!)
  let matchedWord: number | null = null;
  for (const [wordPos, startMs, endMs] of activeVerse.segments) {
    if (currentTimeMs >= startMs && currentTimeMs <= endMs) {
      matchedWord = wordPos;
      break;
    }
  }

  // If currentTimeMs sits in a tiny micro-pause between two segments inside the same verse,
  // hold the immediately preceding spoken word gently without jumping.
  if (matchedWord === null) {
    let closestPrev: number | null = null;
    for (const [wordPos, startMs] of activeVerse.segments) {
      if (startMs <= currentTimeMs) {
        closestPrev = wordPos;
      } else {
        break;
      }
    }
    matchedWord = closestPrev;
  }

  return {
    ayahKey: activeVerse.ayahKey,
    wordPosition: matchedWord,
    isWordTimed: true,
  };
}

export interface PronunciationClipWindow {
  startMs: number;
  endMs: number;
  /** True when surrounding words were included to avoid clipping connected Tajweed pronunciation */
  isContextualPhrase: boolean;
  coveredWordPositions: number[];
}

/**
 * Computes a clean playback window inside Sheikh Mishary Alafasy's authentic chapter recording
 * for a tapped/long-pressed word. If a word segment is very brief (< 380ms), expands gently
 * into its neighboring word(s) and marks it clearly as contextual pronunciation so essential
 * Tajweed sounds are never clipped or distorted.
 */
export function computePronunciationClipWindow(
  verseTiming: ChapterVerseTiming | undefined,
  wordPosition: number
): PronunciationClipWindow | null {
  if (!verseTiming || !verseTiming.segments || verseTiming.segments.length === 0) {
    return null;
  }

  const idx = verseTiming.segments.findIndex((seg) => seg[0] === wordPosition);
  if (idx < 0) return null;

  const target = verseTiming.segments[idx]!;
  const segDuration = target[2] - target[1];

  if (segDuration >= 380) {
    return {
      startMs: Math.max(0, target[1] - 40),
      endMs: target[2] + 60,
      isContextualPhrase: false,
      coveredWordPositions: [target[0]],
    };
  }

  // Short or connected word: expand to include adjacent word(s) for authentic contextual flow
  const prevIdx = Math.max(0, idx - 1);
  const nextIdx = Math.min(verseTiming.segments.length - 1, idx + 1);
  const covered: number[] = [];
  for (let i = prevIdx; i <= nextIdx; i++) {
    covered.push(verseTiming.segments[i]![0]);
  }

  return {
    startMs: Math.max(0, verseTiming.segments[prevIdx]![1] - 40),
    endMs: verseTiming.segments[nextIdx]![2] + 80,
    isContextualPhrase: true,
    coveredWordPositions: covered,
  };
}

// ======================================================
// Optional Surah-Level Offline Audio Storage (Cache API)
// Privately stored in browser cache; NEVER synced to Google Drive or rehosted on GitHub.
// ======================================================

export interface DownloadedSurahAudioInfo {
  surahNumber: number;
  audioUrl: string;
  bytes: number;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export async function isSurahAudioDownloaded(audioUrl: string): Promise<boolean> {
  if (typeof caches === 'undefined' || !audioUrl) return false;
  try {
    const cache = await caches.open(QURAN_AUDIO_CACHE_NAME);
    const match = await cache.match(audioUrl);
    return Boolean(match);
  } catch {
    return false;
  }
}

export async function listDownloadedSurahAudio(): Promise<DownloadedSurahAudioInfo[]> {
  if (typeof caches === 'undefined') return [];
  try {
    const cache = await caches.open(QURAN_AUDIO_CACHE_NAME);
    const requests = await cache.keys();
    const list: DownloadedSurahAudioInfo[] = [];
    for (const req of requests) {
      const m = req.url.match(/\/(\d+)\.mp3(?:\?.*)?$/);
      if (!m) continue;
      const surahNumber = Number(m[1]);
      const res = await cache.match(req);
      let bytes = 0;
      if (res) {
        const lenHeader = res.headers.get('content-length');
        if (lenHeader) {
          bytes = Number(lenHeader) || 0;
        } else {
          const blob = await res.clone().blob();
          bytes = blob.size;
        }
      }
      list.push({ surahNumber, audioUrl: req.url, bytes });
    }
    return list.sort((a, b) => a.surahNumber - b.surahNumber);
  } catch {
    return [];
  }
}

export async function downloadSurahAudioForOffline(
  audioUrl: string,
  expectedBytes: number,
  onProgress?: (loadedBytes: number, totalBytes: number) => void
): Promise<{ bytes: number }> {
  if (typeof caches === 'undefined') {
    throw new Error('Offline audio storage is not supported in this browser.');
  }

  const res = await fetch(audioUrl, { mode: 'cors' });
  if (!res.ok) {
    throw new Error(`Could not download recitation audio (HTTP ${res.status}).`);
  }

  const totalBytes = Number(res.headers.get('content-length')) || expectedBytes || 0;
  let blob: Blob;

  if (res.body && typeof res.body.getReader === 'function') {
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let loaded = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        loaded += value.byteLength;
        onProgress?.(loaded, Math.max(totalBytes, loaded));
      }
    }
    blob = new Blob(chunks as BlobPart[], { type: 'audio/mpeg' });
  } else {
    blob = await res.blob();
    onProgress?.(blob.size, Math.max(totalBytes, blob.size));
  }

  const cache = await caches.open(QURAN_AUDIO_CACHE_NAME);
  await cache.put(
    audioUrl,
    new Response(blob, {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Length': String(blob.size),
      },
    })
  );

  return { bytes: blob.size };
}

export async function deleteSurahAudioFromOffline(audioUrl: string): Promise<void> {
  if (typeof caches === 'undefined' || !audioUrl) return;
  const cache = await caches.open(QURAN_AUDIO_CACHE_NAME);
  await cache.delete(audioUrl);
}

/**
 * Resolves a playable audio URL — returning a local Blob URL from Cache API when downloaded
 * for offline listening, or the streaming URL when online.
 */
export async function resolvePlayableAudioUrl(
  audioUrl: string
): Promise<{ src: string; isOfflineBlob: boolean }> {
  if (typeof caches !== 'undefined' && audioUrl) {
    try {
      const cache = await caches.open(QURAN_AUDIO_CACHE_NAME);
      const cached = await cache.match(audioUrl);
      if (cached) {
        const blob = await cached.blob();
        return { src: URL.createObjectURL(blob), isOfflineBlob: true };
      }
    } catch {
      // Fall back to direct URL
    }
  }
  return { src: audioUrl, isOfflineBlob: false };
}

/**
 * Applies pitch-preserving playback rate cleanly across Chrome, Safari/iPadOS, and Firefox.
 */
export function setPitchPreservingRate(audio: HTMLAudioElement, rate: number): void {
  const safeRate = Math.max(0.5, Math.min(2.0, rate));
  const ext = audio as HTMLAudioElement & {
    preservesPitch?: boolean;
    webkitPreservesPitch?: boolean;
    mozPreservesPitch?: boolean;
  };
  if ('preservesPitch' in ext) ext.preservesPitch = true;
  if ('webkitPreservesPitch' in ext) ext.webkitPreservesPitch = true;
  if ('mozPreservesPitch' in ext) ext.mozPreservesPitch = true;
  audio.playbackRate = safeRate;
}
