import React, { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Square, Volume2, X } from 'lucide-react';
import {
  QURAN_RECITER_META,
  type ChapterAudioData,
  type QuranVerseData,
  type QuranWordData,
} from '../../services/quranContentService';
import {
  computePronunciationClipWindow,
  resolvePlayableAudioUrl,
  setPitchPreservingRate,
} from '../../services/quranAudioService';
import { parseTajweedMarkup, TAJWEED_RULES_LEGEND } from '../../services/tajweedParser';

interface WordPronunciationModalProps {
  verse: QuranVerseData;
  word: QuranWordData;
  chapterAudio: ChapterAudioData | null;
  tajweedEnabled: boolean;
  initialVolume: number;
  onSelectWord?: (word: QuranWordData) => void;
  onClose: () => void;
}

const SPEED_OPTIONS = [0.75, 0.85, 1] as const;

export const WordPronunciationModal: React.FC<WordPronunciationModalProps> = ({
  verse,
  word,
  chapterAudio,
  tajweedEnabled,
  initialVolume,
  onSelectWord,
  onClose,
}) => {
  const verseTiming = chapterAudio?.verseTimings.find((vt) => vt.ayahKey === verse.ayahKey);
  const clipWindow = computePronunciationClipWindow(verseTiming, word.position);

  // Default to Alafasy recitation clip if available, otherwise standalone Quran.com WBW (Imam Wisam Sharieff)
  const [audioSourceMode, setAudioSourceMode] = useState<'alafasy' | 'wbw'>(
    clipWindow && chapterAudio?.audioUrl ? 'alafasy' : 'wbw'
  );
  const [speed, setSpeed] = useState<number>(0.85);
  const [volume, setVolume] = useState<number>(initialVolume);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const stopTimerRef = useRef<number | null>(null);
  const blobUrlRef = useRef<string | null>(null);

  const stopPlayback = () => {
    if (stopTimerRef.current !== null) {
      window.clearInterval(stopTimerRef.current);
      stopTimerRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setIsPlaying(false);
  };

  useEffect(() => {
    return () => {
      stopPlayback();
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
    };
  }, []);

  // Re-evaluate default source if user switches word inside the panel
  useEffect(() => {
    stopPlayback();
    setAudioError(null);
    if (!clipWindow && word.wbwAudioUrl) {
      setAudioSourceMode('wbw');
    }
  }, [word.id]);

  const playWordAudio = async (overrideSpeed?: number) => {
    stopPlayback();
    setAudioError(null);
    const playSpeed = overrideSpeed ?? speed;

    try {
      let targetUrl: string | null = null;
      let startSec = 0;
      let endSec: number | null = null;

      if (audioSourceMode === 'alafasy' && clipWindow && chapterAudio?.audioUrl) {
        const resolved = await resolvePlayableAudioUrl(chapterAudio.audioUrl);
        if (resolved.isOfflineBlob) {
          if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
          blobUrlRef.current = resolved.src;
        }
        targetUrl = resolved.src;
        startSec = clipWindow.startMs / 1000;
        endSec = clipWindow.endMs / 1000;
      } else if (word.wbwAudioUrl) {
        targetUrl = word.wbwAudioUrl;
      }

      if (!targetUrl) {
        setAudioError('No verified pronunciation recording is available for this word offline.');
        return;
      }

      const audio = audioRef.current ?? new Audio();
      audioRef.current = audio;
      audio.crossOrigin = 'anonymous';
      if (audio.src !== targetUrl) {
        audio.src = targetUrl;
      }
      audio.volume = Math.max(0, Math.min(1, volume));
      setPitchPreservingRate(audio, playSpeed);

      audio.onended = () => {
        stopPlayback();
      };
      audio.onerror = () => {
        stopPlayback();
        setAudioError(
          'Audio could not be loaded. Connect to the internet or download this Surah for offline listening.'
        );
      };

      const startPlaybackFrom = async () => {
        try {
          if (startSec > 0) {
            audio.currentTime = startSec;
          } else {
            audio.currentTime = 0;
          }
          setPitchPreservingRate(audio, playSpeed);
          await audio.play();
          setIsPlaying(true);

          if (endSec !== null) {
            stopTimerRef.current = window.setInterval(() => {
              if (audio.currentTime >= endSec!) {
                stopPlayback();
              }
            }, 30);
          }
        } catch {
          stopPlayback();
          setAudioError('Tap Replay to start pronunciation audio.');
        }
      };

      if (audio.readyState >= 1) {
        await startPlaybackFrom();
      } else {
        audio.onloadedmetadata = () => {
          void startPlaybackFrom();
        };
        audio.load();
      }
    } catch {
      stopPlayback();
      setAudioError('Could not play pronunciation audio.');
    }
  };

  // Auto-play once when panel opens or word changes (if online / cached)
  useEffect(() => {
    void playWordAudio();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [word.id, audioSourceMode]);

  const handleSpeedChange = (nextSpeed: number) => {
    setSpeed(nextSpeed);
    if (audioRef.current) {
      setPitchPreservingRate(audioRef.current, nextSpeed);
    }
  };

  const handleVolumeChange = (nextVol: number) => {
    setVolume(nextVol);
    if (audioRef.current) {
      audioRef.current.volume = nextVol;
    }
  };

  const tajweedSpans = tajweedEnabled ? parseTajweedMarkup(word.textTajweed) : [];
  const contextPhraseWords =
    clipWindow && clipWindow.isContextualPhrase
      ? verse.words.filter((w) => clipWindow.coveredWordPositions.includes(w.position))
      : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Word pronunciation for ${word.textUthmani}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          stopPlayback();
          onClose();
        }
      }}
    >
      <div className="journal-card w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto shadow-[var(--shadow-float)]">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-[var(--accent-primary)]">
              Word Pronunciation · Ayah {verse.ayahKey} (Word {word.position})
            </p>
            <h2 className="text-xl font-bold leading-snug">Authentic Human Recitation</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              stopPlayback();
              onClose();
            }}
            aria-label="Close pronunciation panel"
            className="btn-ghost !min-h-[38px] !px-2.5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Highlighted Arabic Word */}
        <div className="rounded-2xl bg-[var(--accent-soft)]/70 border border-[var(--border-subtle)] p-5 text-center space-y-2">
          <p className="font-quran text-4xl sm:text-5xl leading-[2] text-[var(--text-primary)]">
            {tajweedEnabled && tajweedSpans.length > 0
              ? tajweedSpans.map((sp, i) => (
                  <span
                    key={i}
                    className={
                      sp.ruleFamily ? TAJWEED_RULES_LEGEND[sp.ruleFamily].cssClass : undefined
                    }
                  >
                    {sp.text}
                  </span>
                ))
              : word.textUthmani}
          </p>

          {word.transliteration && (
            <p className="text-base font-semibold text-[var(--accent-primary)]">
              {word.transliteration}
            </p>
          )}
          {word.translation && (
            <p className="text-sm text-[var(--text-secondary)]">
              Meaning: <strong>{word.translation}</strong>
            </p>
          )}
          <p className="text-[11px] text-[var(--text-muted)]">
            Transliteration is a pronunciation aid only and does not replace Arabic recitation.
          </p>
        </div>

        {/* Contextual Pronunciation Notice when surrounding words are included */}
        {audioSourceMode === 'alafasy' && clipWindow?.isContextualPhrase && (
          <div className="rounded-xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] p-3 text-xs space-y-1">
            <p className="font-semibold text-[var(--text-primary)]">
              Contextual Pronunciation Clip
            </p>
            <p className="text-[var(--text-secondary)]">
              Because this word connects closely to adjacent words in Tajweed recitation, the
              surrounding phrase is played to preserve authentic pronunciation:
            </p>
            <p className="font-quran text-xl text-right pt-1 text-[var(--text-primary)]">
              {contextPhraseWords.map((w) => (
                <span
                  key={w.id}
                  className={
                    w.position === word.position
                      ? 'px-1.5 rounded bg-[var(--accent-soft)] font-bold'
                      : 'px-1 opacity-75'
                  }
                >
                  {w.textUthmani}
                </span>
              ))}
            </p>
          </div>
        )}

        {/* Reciter / Audio Source Switcher (strictly transparent reciter credit!) */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[var(--text-secondary)]">
            Recording Source
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {clipWindow && chapterAudio?.audioUrl && (
              <button
                type="button"
                onClick={() => setAudioSourceMode('alafasy')}
                className={`text-left p-2.5 rounded-xl border text-xs transition-colors cursor-pointer ${
                  audioSourceMode === 'alafasy'
                    ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] font-semibold'
                    : 'bg-[var(--bg-surface-alt)] border-[var(--border-subtle)]'
                }`}
              >
                <p>{QURAN_RECITER_META.name}</p>
                <p className="text-[11px] font-normal text-[var(--text-muted)]">
                  {clipWindow.isContextualPhrase
                    ? 'Contextual recitation phrase'
                    : 'Recitation timestamp segment'}
                </p>
              </button>
            )}
            {word.wbwAudioUrl && (
              <button
                type="button"
                onClick={() => setAudioSourceMode('wbw')}
                className={`text-left p-2.5 rounded-xl border text-xs transition-colors cursor-pointer ${
                  audioSourceMode === 'wbw'
                    ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] font-semibold'
                    : 'bg-[var(--bg-surface-alt)] border-[var(--border-subtle)]'
                }`}
              >
                <p>{QURAN_RECITER_META.wbwReciterName}</p>
                <p className="text-[11px] font-normal text-[var(--text-muted)]">
                  Standalone word pronunciation (Quran.com WBW)
                </p>
              </button>
            )}
          </div>
        </div>

        {/* Playback Controls: Replay, Slow Speeds (0.75x, 0.85x, 1x), Volume */}
        <div className="space-y-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => (isPlaying ? stopPlayback() : void playWordAudio())}
              className="btn-primary flex-1 min-w-[140px]"
            >
              {isPlaying ? (
                <>
                  <Square className="w-4 h-4" /> Stop
                </>
              ) : (
                <>
                  <RotateCcw className="w-4 h-4" /> Replay Word
                </>
              )}
            </button>

            <div className="inline-flex items-center gap-1 rounded-xl bg-[var(--bg-surface-alt)] p-1 border border-[var(--border-subtle)]">
              {SPEED_OPTIONS.map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => {
                    handleSpeedChange(rate);
                    void playWordAudio(rate);
                  }}
                  aria-label={`Play at ${rate}x speed`}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    speed === rate
                      ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  {rate}x
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-3 text-xs text-[var(--text-secondary)]">
            <Volume2 className="w-4 h-4 shrink-0 text-[var(--accent-primary)]" />
            <span>Volume</span>
            <input
              type="range"
              aria-label="Pronunciation volume"
              min={0.1}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => handleVolumeChange(Number(e.target.value))}
              className="flex-1 accent-[var(--accent-primary)]"
            />
            <span className="w-9 text-right font-rounded font-semibold">
              {Math.round(volume * 100)}%
            </span>
          </label>

          {audioError && (
            <p className="text-xs text-[var(--status-missed)] bg-[var(--status-missed-soft)] rounded-xl p-2.5">
              {audioError}
            </p>
          )}
        </div>

        {/* Accessible quick word selector within this Ayah */}
        {onSelectWord && verse.words.length > 1 && (
          <div className="border-t border-[var(--border-subtle)] pt-3 space-y-2">
            <p className="text-[11px] font-semibold text-[var(--text-muted)]">
              Select another word in Ayah {verse.ayahKey}
            </p>
            <div className="flex flex-wrap gap-1.5 justify-end" dir="rtl">
              {verse.words.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => onSelectWord(w)}
                  className={`font-quran text-lg px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                    w.id === word.id
                      ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] border-[var(--accent-primary)]'
                      : 'bg-[var(--bg-surface-alt)] border-[var(--border-subtle)] hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  {w.textUthmani}
                </button>
              ))}
            </div>
          </div>
        )}

        <p className="text-[11px] text-[var(--text-muted)] flex items-center gap-1.5 pt-1">
          <Play className="w-3 h-3 shrink-0" />
          Pitch-preserving slow playback uses authentic human recordings only — zero AI or synthetic speech.
        </p>
      </div>
    </div>
  );
};
