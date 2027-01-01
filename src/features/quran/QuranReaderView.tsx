import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Ear,
  Eye,
  EyeOff,
  Loader2,
  Maximize2,
  Minimize2,
  Moon,
  Palette,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Settings2,
  SkipBack,
  SkipForward,
  Sparkles,
  Square,
  Sun,
  Trash2,
  Volume2,
  WifiOff,
} from 'lucide-react';
import { getSurahMeta, SURAH_LIST } from '../../data/quranMetadata';
import type {
  QuranAyahProgress,
  QuranBookmark,
  QuranReaderSettings,
  QuranRepeatMode,
  QuranSession,
  QuranTranslationOptionId,
} from '../../domain/types';
import {
  computeLiveSessionSeconds,
  finishQuranSession,
  pauseQuranSession,
  resumeQuranSession,
  startQuranSession,
} from '../../services/ibadahService';
import {
  deleteSurahAudioFromOffline,
  downloadSurahAudioForOffline,
  findActiveSegmentAtTime,
  formatBytes,
  isSurahAudioDownloaded,
  resolvePlayableAudioUrl,
  setPitchPreservingRate,
} from '../../services/quranAudioService';
import {
  AVAILABLE_TRANSLATIONS,
  fetchChapterAudioTimings,
  fetchChapterVerses,
  QURAN_RECITER_META,
  type ChapterAudioData,
  type QuranVerseData,
  type QuranWordData,
} from '../../services/quranContentService';
import {
  markAyahAsRead,
  recordQuranListeningLog,
  saveQuranBookmark,
  unmarkAyahReadToday,
  updateQuranSettings,
} from '../../services/quranProgressService';
import {
  parseTajweedMarkup,
  TAJWEED_RULES_LEGEND,
  type TajweedRuleFamily,
} from '../../services/tajweedParser';
import { useAppStore } from '../../state/useAppStore';
import { TafsirPanel } from './TafsirPanel';
import { WordPronunciationModal } from './WordPronunciationModal';

interface QuranReaderViewProps {
  surahNumber: number;
  ayahNumber: number;
  settings: QuranReaderSettings;
  progressRows: QuranAyahProgress[];
  bookmarks: QuranBookmark[];
  activeSession: QuranSession | null;
  todayKey: string;
  onNavigateAyah: (surahNumber: number, ayahNumber: number) => void;
  onRefreshOfflineStatus?: () => void;
}

const PLAYBACK_SPEEDS = [0.75, 0.85, 1, 1.25] as const;

function formatAudioTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const QuranReaderView: React.FC<QuranReaderViewProps> = ({
  surahNumber,
  ayahNumber,
  settings,
  progressRows,
  bookmarks,
  activeSession,
  todayKey,
  onNavigateAyah,
  onRefreshOfflineStatus,
}) => {
  const { enqueueCelebrations, pushToast } = useAppStore();

  const [verses, setVerses] = useState<QuranVerseData[]>([]);
  const [loadingVerses, setLoadingVerses] = useState(true);
  const [versesError, setVersesError] = useState<string | null>(null);
  const [versesFromCache, setVersesFromCache] = useState(false);

  const [chapterAudio, setChapterAudio] = useState<ChapterAudioData | null>(null);
  const [audioDownloaded, setAudioDownloaded] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState<{
    loaded: number;
    total: number;
  } | null>(null);

  // Audio player runtime state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlRef = useRef<string | null>(null);
  const rafRef = useRef<number | null>(null);
  const repeatCounterRef = useRef<number>(0);
  const listenStartedAtRef = useRef<number | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const [durationSec, setDurationSec] = useState(0);
  const [continuousSurahPlay, setContinuousSurahPlay] = useState(true);
  const [activeSync, setActiveSync] = useState<{
    ayahKey: string | null;
    wordPosition: number | null;
    isWordTimed: boolean;
  }>({ ayahKey: null, wordPosition: null, isWordTimed: false });

  // Modals & Popovers
  const [showControlsDrawer, setShowControlsDrawer] = useState(false);
  const [showTajweedLegend, setShowTajweedLegend] = useState(false);
  const [selectedTajweedInfo, setSelectedTajweedInfo] = useState<{
    family: TajweedRuleFamily;
    detail: string;
    sampleText: string;
  } | null>(null);
  const [tafsirVerse, setTafsirVerse] = useState<QuranVerseData | null>(null);
  const [pronounceTarget, setPronounceTarget] = useState<{
    verse: QuranVerseData;
    word: QuranWordData;
  } | null>(null);
  const [bookmarkEditVerse, setBookmarkEditVerse] = useState<QuranVerseData | null>(null);
  const [bmFolder, setBmFolder] = useState('General');
  const [bmNote, setBmNote] = useState('');

  // Long-press pointer timer
  const longPressTimerRef = useRef<number | null>(null);
  const longPressFiredRef = useRef<boolean>(false);

  // Reading Timer live tick
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    if (!activeSession || activeSession.status !== 'active') return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [activeSession?.id, activeSession?.status]);

  // Auto-pause reading timer if user switches away from the browser tab (Section 14)
  useEffect(() => {
    if (!activeSession || activeSession.status !== 'active') return;
    const onVisChange = () => {
      if (document.hidden) {
        void pauseQuranSession(activeSession.id, Date.now());
      }
    };
    document.addEventListener('visibilitychange', onVisChange);
    return () => document.removeEventListener('visibilitychange', onVisChange);
  }, [activeSession]);

  const surahMeta = getSurahMeta(surahNumber) ?? SURAH_LIST[0]!;
  const progressMap = useMemo(
    () => new Map(progressRows.map((p) => [p.ayahKey, p])),
    [progressRows]
  );
  const bookmarkMap = useMemo(
    () => new Map(bookmarks.map((b) => [b.ayahKey, b])),
    [bookmarks]
  );

  // Save last-read position whenever user navigates to a Surah/Ayah
  useEffect(() => {
    if (
      settings.lastReadSurah !== surahNumber ||
      settings.lastReadAyah !== ayahNumber
    ) {
      void updateQuranSettings({
        lastReadSurah: surahNumber,
        lastReadAyah: ayahNumber,
      });
    }
  }, [surahNumber, ayahNumber, settings.lastReadSurah, settings.lastReadAyah]);

  // Load verified Surah verses + Alafasy audio timing segments
  useEffect(() => {
    let cancelled = false;
    setLoadingVerses(true);
    setVersesError(null);
    setAudioError(null);
    setIsPlaying(false);
    setActiveSync({ ayahKey: null, wordPosition: null, isWordTimed: false });

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.removeAttribute('src');
      audioRef.current.load();
    }
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }

    fetchChapterVerses(surahNumber, settings.translationId)
      .then((res) => {
        if (cancelled) return;
        setVerses(res.verses);
        setVersesFromCache(res.fromCache);
        setLoadingVerses(false);
        onRefreshOfflineStatus?.();
      })
      .catch(() => {
        if (cancelled) return;
        setVerses([]);
        setVersesError(
          `Surah ${surahMeta.nameSimple} is not cached on this device yet. Connect to the internet once to load and cache it for offline reading.`
        );
        setLoadingVerses(false);
      });

    fetchChapterAudioTimings(surahNumber)
      .then(async (res) => {
        if (cancelled) return;
        setChapterAudio(res.audio);
        setDurationSec(res.audio.durationMs / 1000);
        const dl = await isSurahAudioDownloaded(res.audio.audioUrl);
        if (!cancelled) setAudioDownloaded(dl);
      })
      .catch(() => {
        if (!cancelled) setChapterAudio(null);
      });

    return () => {
      cancelled = true;
    };
  }, [surahNumber, settings.translationId, surahMeta.nameSimple]);

  // Flush listening time cleanly on pause/unmount
  const flushListeningTime = useCallback(() => {
    if (listenStartedAtRef.current !== null) {
      const elapsedSec = Math.floor((Date.now() - listenStartedAtRef.current) / 1000);
      listenStartedAtRef.current = null;
      if (elapsedSec >= 5) {
        void recordQuranListeningLog({
          surahNumber,
          ayahKey: `${surahNumber}:${ayahNumber}`,
          durationSeconds: elapsedSec,
          reciterName: QURAN_RECITER_META.name,
          dateKey: todayKey,
        });
      }
    }
  }, [surahNumber, ayahNumber, todayKey]);

  useEffect(() => {
    return () => {
      flushListeningTime();
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (audioRef.current) audioRef.current.pause();
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
    };
  }, [flushListeningTime]);

  const currentVerse = useMemo(
    () => verses.find((v) => v.ayahNumber === ayahNumber) ?? verses[0] ?? null,
    [verses, ayahNumber]
  );

  // Smoothly scroll active Ayah into view in continuous mode
  useEffect(() => {
    if (settings.readingMode !== 'continuous' || !verses.length) return;
    const key = activeSync.ayahKey || `${surahNumber}:${ayahNumber}`;
    const el = document.getElementById(`ayah-card-${key.replace(':', '-')}`);
    if (el && (isPlaying || activeSync.ayahKey)) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeSync.ayahKey, settings.readingMode, isPlaying, surahNumber, ayahNumber, verses.length]);

  // Keep audio element playback speed & volume synced with settings
  useEffect(() => {
    if (!audioRef.current) return;
    setPitchPreservingRate(audioRef.current, settings.playbackSpeed);
    audioRef.current.volume = Math.max(0, Math.min(1, settings.volume));
  }, [settings.playbackSpeed, settings.volume]);

  const pauseMainPlayback = useCallback(() => {
    if (audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
    }
    setIsPlaying(false);
    flushListeningTime();
  }, [flushListeningTime]);

  const ensureAudioLoaded = useCallback(async (): Promise<HTMLAudioElement | null> => {
    if (!chapterAudio?.audioUrl) {
      setAudioError(
        'Recitation audio metadata is unavailable offline. Connect to the internet or download this Surah.'
      );
      return null;
    }

    const audio = audioRef.current ?? new Audio();
    audioRef.current = audio;
    audio.crossOrigin = 'anonymous';

    if (!audio.src) {
      setAudioLoading(true);
      const resolved = await resolvePlayableAudioUrl(chapterAudio.audioUrl);
      if (resolved.isOfflineBlob) {
        if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = resolved.src;
      }
      audio.src = resolved.src;
      audio.volume = Math.max(0, Math.min(1, settings.volume));
      setPitchPreservingRate(audio, settings.playbackSpeed);
      setAudioLoading(false);
    }

    return audio;
  }, [chapterAudio, settings.volume, settings.playbackSpeed]);

  const playFromAyah = useCallback(
    async (targetAyahNum: number) => {
      setAudioError(null);
      const audio = await ensureAudioLoaded();
      if (!audio || !chapterAudio) return;

      const targetKey = `${surahNumber}:${targetAyahNum}`;
      const vt = chapterAudio.verseTimings.find((t) => t.ayahKey === targetKey);
      repeatCounterRef.current = 0;

      const startAtSec = vt ? vt.timestampFrom / 1000 : 0;

      const doPlay = async () => {
        try {
          audio.currentTime = startAtSec;
          setPitchPreservingRate(audio, settings.playbackSpeed);
          audio.volume = Math.max(0, Math.min(1, settings.volume));
          await audio.play();
          setIsPlaying(true);
          listenStartedAtRef.current = Date.now();
          if (targetAyahNum !== ayahNumber) {
            onNavigateAyah(surahNumber, targetAyahNum);
          }
        } catch {
          setIsPlaying(false);
          setAudioError(
            'Unable to stream recitation right now. Check your connection or download this Surah for offline listening.'
          );
        }
      };

      if (audio.readyState >= 1) {
        await doPlay();
      } else {
        audio.onloadedmetadata = () => {
          setDurationSec(audio.duration || chapterAudio.durationMs / 1000);
          void doPlay();
        };
        audio.onerror = () => {
          setIsPlaying(false);
          setAudioError(
            'Recitation audio is unavailable offline. Download this Surah while online for offline playback.'
          );
        };
        audio.load();
      }
    },
    [
      ensureAudioLoaded,
      chapterAudio,
      surahNumber,
      ayahNumber,
      settings.playbackSpeed,
      settings.volume,
      onNavigateAyah,
    ]
  );

  const togglePlayPause = async () => {
    if (isPlaying) {
      pauseMainPlayback();
      return;
    }
    const audio = audioRef.current;
    if (audio && audio.src && audio.currentTime > 0 && !audio.ended) {
      try {
        setPitchPreservingRate(audio, settings.playbackSpeed);
        await audio.play();
        setIsPlaying(true);
        listenStartedAtRef.current = Date.now();
        return;
      } catch {
        // Fall through to playFromAyah
      }
    }
    await playFromAyah(ayahNumber);
  };

  // Real-time word-by-word highlight synchronization loop driven strictly by audio.currentTime
  useEffect(() => {
    if (!isPlaying || !chapterAudio || !audioRef.current) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }

    const audio = audioRef.current;
    const timings = chapterAudio.verseTimings;

    const tick = () => {
      if (!audio || audio.paused || audio.ended) {
        if (audio?.ended) {
          setIsPlaying(false);
          flushListeningTime();
        }
        return;
      }

      const currentSec = audio.currentTime;
      const ms = currentSec * 1000;
      setCurrentTimeSec(currentSec);
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDurationSec(audio.duration);
      }

      // Check Ayah repeat boundaries
      const currentKey = `${surahNumber}:${ayahNumber}`;
      const activeVt = timings.find((t) => t.ayahKey === currentKey);
      if (activeVt && ms >= activeVt.timestampTo - 40) {
        const repeatLimit =
          settings.repeatMode === 'continuous'
            ? Infinity
            : settings.repeatMode === '3'
              ? 3
              : settings.repeatMode === '5'
                ? 5
                : 1;

        if (repeatCounterRef.current + 1 < repeatLimit) {
          repeatCounterRef.current += 1;
          audio.currentTime = activeVt.timestampFrom / 1000;
        } else if (!continuousSurahPlay) {
          pauseMainPlayback();
          return;
        } else {
          repeatCounterRef.current = 0;
        }
      }

      const synced = findActiveSegmentAtTime(timings, ms);
      setActiveSync((prev) =>
        prev.ayahKey === synced.ayahKey &&
        prev.wordPosition === synced.wordPosition &&
        prev.isWordTimed === synced.isWordTimed
          ? prev
          : synced
      );

      // Keep active Ayah index in sync during continuous Surah playback
      if (synced.ayahKey) {
        const nextNum = Number(synced.ayahKey.split(':')[1]);
        if (Number.isInteger(nextNum) && nextNum !== ayahNumber && continuousSurahPlay) {
          onNavigateAyah(surahNumber, nextNum);
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [
    isPlaying,
    chapterAudio,
    surahNumber,
    ayahNumber,
    settings.repeatMode,
    continuousSurahPlay,
    onNavigateAyah,
    pauseMainPlayback,
    flushListeningTime,
  ]);

  const handleSeek = (nextSec: number) => {
    const audio = audioRef.current;
    if (!audio || !chapterAudio) return;
    audio.currentTime = nextSec;
    setCurrentTimeSec(nextSec);
    const synced = findActiveSegmentAtTime(chapterAudio.verseTimings, nextSec * 1000);
    setActiveSync(synced);
    if (synced.ayahKey) {
      const nextNum = Number(synced.ayahKey.split(':')[1]);
      if (Number.isInteger(nextNum)) onNavigateAyah(surahNumber, nextNum);
    }
  };

  const handleDownloadSurahAudio = async () => {
    if (!chapterAudio) return;
    setDownloadProgress({ loaded: 0, total: chapterAudio.fileSize });
    try {
      const res = await downloadSurahAudioForOffline(
        chapterAudio.audioUrl,
        chapterAudio.fileSize,
        (loaded, total) => setDownloadProgress({ loaded, total })
      );
      setAudioDownloaded(true);
      setDownloadProgress(null);
      onRefreshOfflineStatus?.();
      pushToast({
        title: `Surah ${surahMeta.nameSimple} audio saved offline`,
        description: `${formatBytes(res.bytes)} stored privately on this device (not synced to cloud).`,
      });
    } catch {
      setDownloadProgress(null);
      pushToast({
        title: 'Audio download failed',
        description: 'Check your internet connection and try again.',
        tone: 'warning',
      });
    }
  };

  const handleDeleteSurahAudio = async () => {
    if (!chapterAudio) return;
    pauseMainPlayback();
    await deleteSurahAudioFromOffline(chapterAudio.audioUrl);
    setAudioDownloaded(false);
    onRefreshOfflineStatus?.();
    pushToast({
      title: 'Offline audio removed',
      description: `Freed storage for Surah ${surahMeta.nameSimple}.`,
    });
  };

  // Word long-press gesture handlers
  const handleWordPointerDown = (verse: QuranVerseData, word: QuranWordData) => {
    longPressFiredRef.current = false;
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
    }
    longPressTimerRef.current = window.setTimeout(() => {
      longPressFiredRef.current = true;
      pauseMainPlayback();
      setPronounceTarget({ verse, word });
    }, 430);
  };

  const clearWordLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handleMarkRead = async (verse: QuranVerseData, allowReread = false) => {
    const res = await markAyahAsRead({
      surahNumber: verse.surahNumber,
      ayahNumber: verse.ayahNumber,
      dateKey: todayKey,
      allowRereadToday: allowReread,
    });
    if (res.newlyUnlocked.length > 0) enqueueCelebrations(res.newlyUnlocked);
    pushToast({
      title: allowReread
        ? `Reread recorded for ${verse.ayahKey}`
        : `Ayah ${verse.ayahKey} marked as read`,
      description:
        res.xpAwarded > 0
          ? `Progress saved automatically (+${res.xpAwarded} XP).`
          : 'Reading position updated.',
    });
  };

  const handleOpenBookmarkEditor = (verse: QuranVerseData) => {
    const existing = bookmarkMap.get(verse.ayahKey);
    setBmFolder(existing?.folder ?? 'General');
    setBmNote(existing?.personalNote ?? '');
    setBookmarkEditVerse(verse);
  };

  const handleSaveBookmark = async () => {
    if (!bookmarkEditVerse) return;
    await saveQuranBookmark({
      surahNumber: bookmarkEditVerse.surahNumber,
      ayahNumber: bookmarkEditVerse.ayahNumber,
      folder: bmFolder,
      personalNote: bmNote,
    });
    setBookmarkEditVerse(null);
    pushToast({
      title: `Bookmark saved (${bookmarkEditVerse.ayahKey})`,
      description: 'Personal notes are saved privately and separately from Quran text.',
    });
  };

  const handlePrevAyah = () => {
    if (ayahNumber > 1) {
      onNavigateAyah(surahNumber, ayahNumber - 1);
      if (isPlaying) void playFromAyah(ayahNumber - 1);
    } else if (surahNumber > 1) {
      const prevSurah = getSurahMeta(surahNumber - 1)!;
      onNavigateAyah(prevSurah.id, prevSurah.versesCount);
    }
  };

  const handleNextAyah = () => {
    if (ayahNumber < surahMeta.versesCount) {
      onNavigateAyah(surahNumber, ayahNumber + 1);
      if (isPlaying) void playFromAyah(ayahNumber + 1);
    } else if (surahNumber < 114) {
      onNavigateAyah(surahNumber + 1, 1);
    }
  };

  // Surface styling (respects Journal Theme, crisp Paper Light, or Calm Dark Reading mode)
  const surfaceClasses =
    settings.readerSurface === 'dark'
      ? 'quran-reader-dark bg-[#181b1e] text-[#f3f0e8] border-[#2d3338]'
      : settings.readerSurface === 'light'
        ? 'bg-[#ffffff] text-[#1f2421] border-[#e5e7eb]'
        : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-subtle)]';

  const mutedSurfaceText =
    settings.readerSurface === 'dark' ? 'text-[#a8b0b8]' : 'text-[var(--text-muted)]';

  const translationMeta =
    AVAILABLE_TRANSLATIONS.find((t) => t.id === settings.translationId) ??
    AVAILABLE_TRANSLATIONS[0]!;

  const liveTimerSec = activeSession ? computeLiveSessionSeconds(activeSession, nowMs) : 0;

  const renderArabicWord = (verse: QuranVerseData, word: QuranWordData) => {
    const isWordHighlighted =
      activeSync.ayahKey === verse.ayahKey &&
      activeSync.isWordTimed &&
      activeSync.wordPosition === word.position;

    const spans = settings.tajweedEnabled ? parseTajweedMarkup(word.textTajweed) : [];

    return (
      <span
        key={word.id}
        role="button"
        tabIndex={0}
        aria-label={`Word ${word.position}: ${word.textUthmani}. Hold or press Enter for pronunciation.`}
        onPointerDown={() => handleWordPointerDown(verse, word)}
        onPointerUp={clearWordLongPress}
        onPointerLeave={clearWordLongPress}
        onPointerCancel={clearWordLongPress}
        onContextMenu={(e) => {
          e.preventDefault();
          clearWordLongPress();
          pauseMainPlayback();
          setPronounceTarget({ verse, word });
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            pauseMainPlayback();
            setPronounceTarget({ verse, word });
          }
        }}
        onClick={(e) => {
          if (longPressFiredRef.current) {
            e.preventDefault();
            longPressFiredRef.current = false;
          }
        }}
        className={`quran-word-token ${isWordHighlighted ? 'quran-word-active' : ''}`}
      >
        {settings.tajweedEnabled && spans.length > 0
          ? spans.map((sp, idx) =>
              sp.ruleFamily ? (
                <span
                  key={idx}
                  onClick={(ev) => {
                    ev.stopPropagation();
                    setSelectedTajweedInfo({
                      family: sp.ruleFamily!,
                      detail: sp.ruleDetail || TAJWEED_RULES_LEGEND[sp.ruleFamily!].summary,
                      sampleText: sp.text,
                    });
                  }}
                  title={sp.ruleDetail || TAJWEED_RULES_LEGEND[sp.ruleFamily].label}
                  className={TAJWEED_RULES_LEGEND[sp.ruleFamily].cssClass}
                >
                  {sp.text}
                </span>
              ) : (
                <React.Fragment key={idx}>{sp.text}</React.Fragment>
              )
            )
          : word.textUthmani}
      </span>
    );
  };

  const renderVerseCard = (verse: QuranVerseData) => {
    const isActiveAyah = activeSync.ayahKey === verse.ayahKey;
    const isFocusedAyah = verse.ayahNumber === ayahNumber;
    const prog = progressMap.get(verse.ayahKey);
    const readToday = Boolean(prog?.readDateKeys?.includes(todayKey));
    const isBookmarked = bookmarkMap.has(verse.ayahKey);

    return (
      <article
        key={verse.ayahKey}
        id={`ayah-card-${verse.ayahKey.replace(':', '-')}`}
        className={`rounded-2xl border p-4 sm:p-6 transition-all space-y-4 ${surfaceClasses} ${
          isActiveAyah
            ? 'ring-2 ring-[var(--accent-primary)] shadow-[var(--shadow-float)]'
            : isFocusedAyah && settings.readingMode === 'continuous'
              ? 'border-[var(--accent-primary)]'
              : ''
        }`}
      >
        {/* Ayah Top Metadata & Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full font-rounded font-bold bg-[var(--accent-soft)] text-[var(--accent-primary)]">
              {verse.ayahKey}
            </span>
            <span className={mutedSurfaceText}>
              Juz {verse.juzNumber} · Page {verse.pageNumber}
            </span>
            {prog && (
              <span
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--status-done-soft)] text-[var(--status-done)] font-semibold"
                title={`Confirmed read ${prog.readCount} time${prog.readCount === 1 ? '' : 's'}`}
              >
                <Check className="w-3 h-3" />
                {prog.readCount > 1 ? `Read ${prog.readCount}×` : 'Read'}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => void playFromAyah(verse.ayahNumber)}
              aria-label={`Play recitation of Ayah ${verse.ayahKey}`}
              className="btn-ghost !min-h-[34px] !px-2.5 text-xs"
            >
              <Play className="w-3.5 h-3.5" /> Play
            </button>
            <button
              type="button"
              onClick={() => {
                pauseMainPlayback();
                const firstWord = verse.words[0];
                if (firstWord) setPronounceTarget({ verse, word: firstWord });
              }}
              aria-label={`Word pronunciation for Ayah ${verse.ayahKey}`}
              className="btn-ghost !min-h-[34px] !px-2.5 text-xs"
            >
              <Ear className="w-3.5 h-3.5" /> Pronounce
            </button>
            <button
              type="button"
              onClick={() => setTafsirVerse(verse)}
              aria-label={`Open Tafsir Ibn Kathir for Ayah ${verse.ayahKey}`}
              className="btn-ghost !min-h-[34px] !px-2.5 text-xs"
            >
              <BookOpen className="w-3.5 h-3.5" /> Tafsir
            </button>
            <button
              type="button"
              onClick={() => handleOpenBookmarkEditor(verse)}
              aria-label={`Bookmark or add note for Ayah ${verse.ayahKey}`}
              className={`btn-ghost !min-h-[34px] !px-2.5 text-xs ${
                isBookmarked ? '!text-[var(--accent-warm)]' : ''
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
            </button>
          </div>
        </div>

        {/* Original Verified Uthmani Arabic Text (Word-by-Word Interactive Tokens) */}
        <div
          dir="rtl"
          lang="ar"
          className="font-quran text-right select-none"
          style={{
            fontSize: `${settings.arabicFontSize}px`,
            lineHeight: settings.lineHeightScale,
          }}
        >
          {verse.words.length > 0 ? (
            verse.words.map((w) => renderArabicWord(verse, w))
          ) : (
            <span>{verse.textUthmani}</span>
          )}
          <span
            className="inline-block mx-1.5 text-[0.72em] opacity-70 font-rounded"
            aria-hidden="true"
          >
            ﴿{verse.ayahNumber}﴾
          </span>
        </div>

        {isActiveAyah && !activeSync.isWordTimed && (
          <p className={`text-[11px] italic ${mutedSurfaceText}`}>
            Ayah-level highlighting active (verified word-level timings unavailable for this verse).
          </p>
        )}

        {/* Transliteration (Optional, clearly labelled pronunciation aid) */}
        {settings.showTransliteration && verse.transliterationText && (
          <p className={`text-xs sm:text-sm italic leading-relaxed ${mutedSurfaceText}`}>
            {verse.transliterationText}
          </p>
        )}

        {/* Published English Translation */}
        {settings.showTranslation && verse.translationText && (
          <div className="space-y-1">
            <p
              className="leading-relaxed"
              style={{ fontSize: `${settings.translationFontSize}px` }}
            >
              {verse.translationText}
            </p>
            <p className={`text-[11px] ${mutedSurfaceText}`}>— {translationMeta.name}</p>
          </div>
        )}

        {/* Personal Note preview (strictly separated from Quran text) */}
        {bookmarkMap.get(verse.ayahKey)?.personalNote && (
          <div className="rounded-xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] px-3 py-2 text-xs text-[var(--text-secondary)]">
            <span className="font-semibold text-[10px] uppercase tracking-wide text-[var(--text-muted)] mr-2">
              Personal Note:
            </span>
            {bookmarkMap.get(verse.ayahKey)?.personalNote}
          </div>
        )}

        {/* Confirmed Reading Footer (Explicit User Confirmation Only) */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]/70">
          <span className={`text-[11px] ${mutedSurfaceText}`}>
            Press &amp; hold any Arabic word to hear pronunciation
          </span>
          <div className="flex items-center gap-2">
            {readToday ? (
              <>
                <button
                  type="button"
                  onClick={() => void handleMarkRead(verse, true)}
                  className="btn-ghost !min-h-[36px] !px-3 text-xs"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reread +1
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void unmarkAyahReadToday({
                      surahNumber: verse.surahNumber,
                      ayahNumber: verse.ayahNumber,
                      dateKey: todayKey,
                    })
                  }
                  className="btn-secondary !min-h-[36px] !px-3 text-xs"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Read Today (Undo)
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => void handleMarkRead(verse, false)}
                className="btn-primary !min-h-[36px] !px-3.5 text-xs"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Mark as Read
              </button>
            )}
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-4 pb-28">
      {/* Top Reader Toolbar */}
      <div className="journal-card p-3 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Surah Switcher */}
          <div className="flex items-center gap-2 min-w-0 flex-1 sm:flex-initial">
            <select
              aria-label="Select Surah"
              value={surahNumber}
              onChange={(e) => {
                pauseMainPlayback();
                onNavigateAyah(Number(e.target.value), 1);
              }}
              className="journal-input !min-h-[40px] !w-auto max-w-[230px] text-sm font-semibold"
            >
              {SURAH_LIST.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.id}. {s.nameSimple} ({s.versesCount})
                </option>
              ))}
            </select>

            <span className="hidden md:inline font-quran text-xl text-[var(--accent-primary)]">
              {surahMeta.nameArabic}
            </span>
          </div>

          {/* Mode Toggle + Tajweed + Reader Settings + Distraction-Free */}
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="inline-flex rounded-xl bg-[var(--bg-surface-alt)] p-0.5 border border-[var(--border-subtle)] text-xs">
              <button
                type="button"
                onClick={() => void updateQuranSettings({ readingMode: 'ayah' })}
                className={`px-2.5 py-1.5 rounded-lg font-semibold cursor-pointer ${
                  settings.readingMode === 'ayah'
                    ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                Ayah
              </button>
              <button
                type="button"
                onClick={() => void updateQuranSettings({ readingMode: 'continuous' })}
                className={`px-2.5 py-1.5 rounded-lg font-semibold cursor-pointer ${
                  settings.readingMode === 'continuous'
                    ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                Continuous
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                const next = !settings.tajweedEnabled;
                void updateQuranSettings({ tajweedEnabled: next });
                if (next) setShowTajweedLegend(true);
              }}
              aria-pressed={settings.tajweedEnabled}
              className={`btn-ghost !min-h-[36px] !px-2.5 text-xs ${
                settings.tajweedEnabled
                  ? '!bg-[var(--accent-soft)] !text-[var(--accent-primary)] !border-[var(--accent-primary)]'
                  : ''
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" /> Tajweed
            </button>

            <button
              type="button"
              onClick={() => setShowControlsDrawer((v) => !v)}
              aria-expanded={showControlsDrawer}
              className="btn-ghost !min-h-[36px] !px-2.5 text-xs"
            >
              <Settings2 className="w-3.5 h-3.5" /> Display
            </button>

            <button
              type="button"
              onClick={() =>
                void updateQuranSettings({ distractionFree: !settings.distractionFree })
              }
              aria-label={
                settings.distractionFree
                  ? 'Exit distraction-free reading'
                  : 'Enter distraction-free reading'
              }
              className="btn-ghost !min-h-[36px] !px-2.5 text-xs"
            >
              {settings.distractionFree ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Integrated Compact Reading Timer Pill (hidden in distraction-free mode) */}
        {!settings.distractionFree && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)] text-xs">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-[var(--text-secondary)]">Reading Timer:</span>
              <span className="font-rounded font-bold text-sm text-[var(--accent-primary)]">
                {formatAudioTime(liveTimerSec)}
              </span>
              {!activeSession && (
                <button
                  type="button"
                  onClick={() =>
                    void startQuranSession({
                      surah: surahMeta.nameSimple,
                      ayahNotes: `Ayah ${ayahNumber}`,
                      todayKey,
                    })
                  }
                  className="btn-secondary !min-h-[30px] !py-0.5 !px-2.5 text-xs"
                >
                  <Play className="w-3 h-3" /> Start
                </button>
              )}
              {activeSession?.status === 'active' && (
                <>
                  <button
                    type="button"
                    onClick={() => void pauseQuranSession(activeSession.id, Date.now())}
                    className="btn-ghost !min-h-[30px] !py-0.5 !px-2 text-xs"
                  >
                    <Pause className="w-3 h-3" /> Pause
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await finishQuranSession(activeSession.id, {
                        surah: surahMeta.nameSimple,
                        ayahNotes: `Up to Ayah ${ayahNumber}`,
                        nowMs: Date.now(),
                      });
                      if (res.newlyUnlocked.length > 0) enqueueCelebrations(res.newlyUnlocked);
                      pushToast({
                        title: 'Reading session saved',
                        description:
                          res.xpAwarded > 0
                            ? `Saved automatically (+${res.xpAwarded} XP).`
                            : 'Saved to your reading log.',
                      });
                    }}
                    className="btn-primary !min-h-[30px] !py-0.5 !px-2.5 text-xs"
                  >
                    <Square className="w-3 h-3" /> Finish
                  </button>
                </>
              )}
              {activeSession?.status === 'paused' && (
                <>
                  <button
                    type="button"
                    onClick={() => void resumeQuranSession(activeSession.id, Date.now())}
                    className="btn-secondary !min-h-[30px] !py-0.5 !px-2 text-xs"
                  >
                    <Play className="w-3 h-3" /> Resume
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await finishQuranSession(activeSession.id, {
                        surah: surahMeta.nameSimple,
                        ayahNotes: `Up to Ayah ${ayahNumber}`,
                        nowMs: Date.now(),
                      });
                      if (res.newlyUnlocked.length > 0) enqueueCelebrations(res.newlyUnlocked);
                      pushToast({ title: 'Reading session saved' });
                    }}
                    className="btn-ghost !min-h-[30px] !py-0.5 !px-2 text-xs"
                  >
                    Finish
                  </button>
                </>
              )}
            </div>

            {/* Surah Audio Offline Download Button */}
            {chapterAudio && (
              <div className="flex items-center gap-2">
                {downloadProgress ? (
                  <span className="text-[11px] font-semibold text-[var(--accent-primary)]">
                    Downloading {formatBytes(downloadProgress.loaded)} /{' '}
                    {formatBytes(downloadProgress.total)}…
                  </span>
                ) : audioDownloaded ? (
                  <div className="inline-flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-full bg-[var(--status-done-soft)] text-[var(--status-done)] font-semibold text-[11px]">
                      Offline Audio Ready ({formatBytes(chapterAudio.fileSize)})
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleDeleteSurahAudio()}
                      aria-label="Remove downloaded Surah audio"
                      className="p-1 text-[var(--status-missed)] hover:opacity-80 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleDownloadSurahAudio()}
                    className="btn-ghost !min-h-[30px] !py-0.5 !px-2.5 text-xs"
                  >
                    <Download className="w-3.5 h-3.5" /> Download Surah Audio (
                    {formatBytes(chapterAudio.fileSize)})
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Collapsible Display & Typography Settings Drawer */}
        {showControlsDrawer && (
          <div className="pt-3 border-t border-[var(--border-subtle)] grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="space-y-2">
              <p className="font-semibold text-[var(--text-secondary)]">Reading Surface</p>
              <div className="flex gap-1.5">
                {[
                  { id: 'theme', label: 'Journal', icon: Palette },
                  { id: 'light', label: 'Light', icon: Sun },
                  { id: 'dark', label: 'Dark', icon: Moon },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      void updateQuranSettings({
                        readerSurface: opt.id as QuranReaderSettings['readerSurface'],
                      })
                    }
                    className={`flex-1 py-2 px-2 rounded-xl border font-semibold inline-flex items-center justify-center gap-1 cursor-pointer ${
                      settings.readerSurface === opt.id
                        ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] border-[var(--accent-primary)]'
                        : 'bg-[var(--bg-surface-alt)] border-[var(--border-subtle)]'
                    }`}
                  >
                    <opt.icon className="w-3.5 h-3.5" /> {opt.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    void updateQuranSettings({ showTranslation: !settings.showTranslation })
                  }
                  className="btn-ghost !min-h-[34px] !px-2.5 text-xs"
                >
                  {settings.showTranslation ? (
                    <Eye className="w-3.5 h-3.5" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5" />
                  )}{' '}
                  Translation
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void updateQuranSettings({
                      showTransliteration: !settings.showTransliteration,
                    })
                  }
                  className="btn-ghost !min-h-[34px] !px-2.5 text-xs"
                >
                  {settings.showTransliteration ? (
                    <Eye className="w-3.5 h-3.5" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5" />
                  )}{' '}
                  Transliteration
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block">
                <span className="flex justify-between font-semibold text-[var(--text-secondary)]">
                  <span>Arabic Size</span>
                  <span>{settings.arabicFontSize}px</span>
                </span>
                <input
                  type="range"
                  min={22}
                  max={46}
                  value={settings.arabicFontSize}
                  onChange={(e) =>
                    void updateQuranSettings({ arabicFontSize: Number(e.target.value) })
                  }
                  className="w-full accent-[var(--accent-primary)]"
                />
              </label>
              <label className="block">
                <span className="flex justify-between font-semibold text-[var(--text-secondary)]">
                  <span>Translation Size</span>
                  <span>{settings.translationFontSize}px</span>
                </span>
                <input
                  type="range"
                  min={13}
                  max={22}
                  value={settings.translationFontSize}
                  onChange={(e) =>
                    void updateQuranSettings({ translationFontSize: Number(e.target.value) })
                  }
                  className="w-full accent-[var(--accent-primary)]"
                />
              </label>
            </div>

            <div className="space-y-2">
              <label className="block">
                <span className="block font-semibold text-[var(--text-secondary)] mb-1">
                  Published English Translation
                </span>
                <select
                  value={settings.translationId}
                  onChange={(e) =>
                    void updateQuranSettings({
                      translationId: Number(e.target.value) as QuranTranslationOptionId,
                    })
                  }
                  className="journal-input !min-h-[38px] text-xs"
                >
                  {AVAILABLE_TRANSLATIONS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="flex justify-between font-semibold text-[var(--text-secondary)]">
                  <span>Line Spacing</span>
                  <span>{settings.lineHeightScale.toFixed(1)}×</span>
                </span>
                <input
                  type="range"
                  min={1.8}
                  max={2.8}
                  step={0.1}
                  value={settings.lineHeightScale}
                  onChange={(e) =>
                    void updateQuranSettings({ lineHeightScale: Number(e.target.value) })
                  }
                  className="w-full accent-[var(--accent-primary)]"
                />
              </label>
            </div>
          </div>
        )}

        {/* Tajweed Accessible Legend & Selected Rule Card */}
        {settings.tajweedEnabled && (
          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <p className="font-semibold text-[var(--accent-primary)]">
                Tajweed Learning Mode Active — Tap any annotated letters to inspect the rule
              </p>
              <button
                type="button"
                onClick={() => setShowTajweedLegend((v) => !v)}
                className="underline text-[var(--text-secondary)] cursor-pointer"
              >
                {showTajweedLegend ? 'Hide legend' : 'Show legend'}
              </button>
            </div>

            {showTajweedLegend && (
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                {Object.values(TAJWEED_RULES_LEGEND).map((rule) => (
                  <button
                    key={rule.family}
                    type="button"
                    onClick={() =>
                      setSelectedTajweedInfo({
                        family: rule.family,
                        detail: rule.summary,
                        sampleText: rule.arabicLabel,
                      })
                    }
                    className="rounded-xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] p-2 text-left hover:border-[var(--accent-primary)] cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: rule.swatchColor }}
                      />
                      <span className="font-semibold truncate">{rule.label}</span>
                    </div>
                    <p className="text-[10px] text-[var(--text-muted)] mt-0.5">
                      {rule.patternLabel}
                    </p>
                  </button>
                ))}
              </div>
            )}

            {selectedTajweedInfo && (
              <div className="rounded-xl bg-[var(--accent-soft)]/70 border border-[var(--accent-primary)]/40 p-3 flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="font-semibold text-[var(--text-primary)]">
                    {TAJWEED_RULES_LEGEND[selectedTajweedInfo.family].label} (
                    <span className="font-quran text-base">
                      {selectedTajweedInfo.sampleText}
                    </span>
                    )
                  </p>
                  <p className="text-[var(--text-secondary)]">{selectedTajweedInfo.detail}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedTajweedInfo(null)}
                  className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Surah Header Banner (Bismillah when bismillahPre is true) */}
      {!settings.distractionFree && (
        <div className={`rounded-2xl border p-4 sm:p-5 text-center space-y-1.5 ${surfaceClasses}`}>
          <p className="font-quran text-3xl text-[var(--accent-primary)]">
            سُورَةُ {surahMeta.nameArabic}
          </p>
          <h2 className="text-2xl font-bold">
            {surahMeta.id}. {surahMeta.nameSimple} — {surahMeta.englishName}
          </h2>
          <p className={`text-xs ${mutedSurfaceText}`}>
            {surahMeta.revelationPlace === 'makkah' ? 'Makki' : 'Madani'} · {surahMeta.versesCount}{' '}
            Ayahs · {versesFromCache ? 'Loaded from local offline cache' : 'Verified Quran.com Uthmani text'}
          </p>
          {surahMeta.bismillahPre && (
            <p className="font-quran text-2xl sm:text-3xl pt-2 text-[var(--text-primary)]">
              بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ
            </p>
          )}
        </div>
      )}

      {/* Main Verses Canvas */}
      {loadingVerses ? (
        <div className="journal-card p-12 flex flex-col items-center justify-center gap-2 text-sm text-[var(--text-muted)]">
          <Loader2 className="w-6 h-6 animate-spin text-[var(--accent-primary)]" />
          Loading Surah {surahMeta.nameSimple}…
        </div>
      ) : versesError ? (
        <div className="journal-card p-6 flex items-start gap-3 text-sm">
          <WifiOff className="w-5 h-5 shrink-0 text-[var(--status-missed)] mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold">Offline — Surah not cached yet</p>
            <p className="text-[var(--text-secondary)]">{versesError}</p>
          </div>
        </div>
      ) : settings.readingMode === 'ayah' && currentVerse ? (
        <div className="space-y-4">
          {renderVerseCard(currentVerse)}
          {/* Ayah-by-Ayah Navigation Footer */}
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handlePrevAyah}
              disabled={surahNumber === 1 && ayahNumber === 1}
              className="btn-secondary flex-1 sm:flex-initial"
            >
              <ChevronLeft className="w-4 h-4" /> Previous Ayah
            </button>
            <span className="font-rounded text-xs font-bold text-[var(--text-muted)]">
              Ayah {ayahNumber} of {surahMeta.versesCount}
            </span>
            <button
              type="button"
              onClick={handleNextAyah}
              disabled={surahNumber === 114 && ayahNumber === surahMeta.versesCount}
              className="btn-secondary flex-1 sm:flex-initial"
            >
              Next Ayah <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3.5">{verses.map((v) => renderVerseCard(v))}</div>
      )}

      {/* Compact Sticky Audio Recitation Player */}
      <div className="fixed bottom-16 lg:bottom-4 left-3 right-3 lg:left-[268px] lg:right-6 z-30">
        <div className="journal-card px-4 py-3 shadow-[var(--shadow-float)] border-[var(--border-strong)] space-y-2">
          {audioError && (
            <p className="text-xs text-[var(--status-missed)]">{audioError}</p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Transport Buttons */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrevAyah}
                aria-label="Previous Ayah"
                className="btn-ghost !min-h-[38px] !px-2.5"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => void togglePlayPause()}
                disabled={audioLoading}
                aria-label={isPlaying ? 'Pause recitation' : 'Play recitation'}
                className="btn-primary !min-h-[40px] !px-4"
              >
                {audioLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="w-4 h-4" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
                <span className="hidden sm:inline">{isPlaying ? 'Pause' : 'Recite'}</span>
              </button>
              <button
                type="button"
                onClick={handleNextAyah}
                aria-label="Next Ayah"
                className="btn-ghost !min-h-[38px] !px-2.5"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>

            {/* Reciter & Sync Badge */}
            <div className="min-w-0 flex-1 px-2 hidden md:block">
              <p className="text-xs font-semibold truncate">
                {QURAN_RECITER_META.name} · {surahMeta.nameSimple} ({surahNumber}:{ayahNumber})
              </p>
              <p className="text-[11px] text-[var(--text-muted)] truncate">
                {QURAN_RECITER_META.provider} ·{' '}
                {chapterAudio?.hasVerifiedWordTimings
                  ? 'Word-level sync active'
                  : 'Ayah-level sync'}
              </p>
            </div>

            {/* Repeat, Continuous, Speed & Volume */}
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <select
                aria-label="Ayah repeat mode"
                value={settings.repeatMode}
                onChange={(e) =>
                  void updateQuranSettings({ repeatMode: e.target.value as QuranRepeatMode })
                }
                className="journal-input !min-h-[34px] !py-0.5 !px-2 !w-auto text-xs"
              >
                <option value="none">1×</option>
                <option value="3">Repeat 3×</option>
                <option value="5">Repeat 5×</option>
                <option value="continuous">Loop ∞</option>
              </select>

              <button
                type="button"
                onClick={() => setContinuousSurahPlay((v) => !v)}
                aria-pressed={continuousSurahPlay}
                title="Continuous Surah playback"
                className={`btn-ghost !min-h-[34px] !px-2 text-xs ${
                  continuousSurahPlay ? '!bg-[var(--accent-soft)] !text-[var(--accent-primary)]' : ''
                }`}
              >
                <Repeat className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Surah</span>
              </button>

              <select
                aria-label="Playback speed"
                value={settings.playbackSpeed}
                onChange={(e) =>
                  void updateQuranSettings({ playbackSpeed: Number(e.target.value) })
                }
                className="journal-input !min-h-[34px] !py-0.5 !px-2 !w-auto text-xs"
              >
                {PLAYBACK_SPEEDS.map((s) => (
                  <option key={s} value={s}>
                    {s}x
                  </option>
                ))}
              </select>

              <label className="hidden sm:inline-flex items-center gap-1.5 pl-1">
                <Volume2 className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                <input
                  type="range"
                  aria-label="Recitation volume"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.volume}
                  onChange={(e) =>
                    void updateQuranSettings({ volume: Number(e.target.value) })
                  }
                  className="w-16 accent-[var(--accent-primary)]"
                />
              </label>
            </div>
          </div>

          {/* Seekable Progress Bar */}
          <div className="flex items-center gap-2 text-[11px] font-rounded text-[var(--text-muted)]">
            <span className="w-9 text-right">{formatAudioTime(currentTimeSec)}</span>
            <input
              type="range"
              aria-label="Audio playback position"
              min={0}
              max={Math.max(1, durationSec)}
              step={0.25}
              value={Math.min(currentTimeSec, Math.max(1, durationSec))}
              onChange={(e) => handleSeek(Number(e.target.value))}
              className="flex-1 accent-[var(--accent-primary)] h-1.5"
            />
            <span className="w-9">{formatAudioTime(durationSec)}</span>
          </div>
        </div>
      </div>

      {/* Word Pronunciation Popover Modal */}
      {pronounceTarget && (
        <WordPronunciationModal
          verse={pronounceTarget.verse}
          word={pronounceTarget.word}
          chapterAudio={chapterAudio}
          tajweedEnabled={settings.tajweedEnabled}
          initialVolume={settings.volume}
          onSelectWord={(nextWord) =>
            setPronounceTarget({ verse: pronounceTarget.verse, word: nextWord })
          }
          onClose={() => setPronounceTarget(null)}
        />
      )}

      {/* Tafsir Ibn Kathir Panel */}
      {tafsirVerse && (
        <TafsirPanel
          verse={tafsirVerse}
          translationId={settings.translationId}
          onClose={() => setTafsirVerse(null)}
        />
      )}

      {/* Bookmark & Personal Note Dialog */}
      {bookmarkEditVerse && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Bookmark Ayah ${bookmarkEditVerse.ayahKey}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setBookmarkEditVerse(null);
          }}
        >
          <div className="journal-card w-full max-w-md p-5 space-y-4">
            <div>
              <p className="text-xs font-semibold text-[var(--accent-primary)]">
                Bookmark &amp; Personal Reflection
              </p>
              <h3 className="text-xl font-bold">
                Surah {surahMeta.nameSimple}, Ayah {bookmarkEditVerse.ayahNumber}
              </h3>
            </div>

            <label className="block text-xs space-y-1">
              <span className="font-semibold text-[var(--text-secondary)]">Folder</span>
              <input
                type="text"
                value={bmFolder}
                onChange={(e) => setBmFolder(e.target.value)}
                placeholder="e.g., Reflections, Memorization, Favorites"
                className="journal-input !min-h-[40px] text-sm"
              />
            </label>

            <label className="block text-xs space-y-1">
              <span className="font-semibold text-[var(--text-secondary)]">
                Personal Note (kept strictly separate from Quranic text)
              </span>
              <textarea
                rows={3}
                value={bmNote}
                onChange={(e) => setBmNote(e.target.value)}
                placeholder="Write a personal reminder or reflection…"
                className="journal-input text-sm"
              />
            </label>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBookmarkEditVerse(null)}
                className="btn-ghost"
              >
                Cancel
              </button>
              <button type="button" onClick={() => void handleSaveBookmark()} className="btn-primary">
                Save Bookmark
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
