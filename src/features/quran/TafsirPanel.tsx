import React, { useEffect, useState } from 'react';
import { BookOpen, Loader2, WifiOff, X } from 'lucide-react';
import { getSurahMeta } from '../../data/quranMetadata';
import {
  AVAILABLE_TRANSLATIONS,
  fetchTafsirIbnKathir,
  TAFSIR_IBN_KATHIR_META,
  type QuranVerseData,
  type TafsirEntryData,
} from '../../services/quranContentService';
import type { QuranTranslationOptionId } from '../../domain/types';

interface TafsirPanelProps {
  verse: QuranVerseData;
  translationId: QuranTranslationOptionId;
  onClose: () => void;
}

export const TafsirPanel: React.FC<TafsirPanelProps> = ({
  verse,
  translationId,
  onClose,
}) => {
  const [tafsir, setTafsir] = useState<TafsirEntryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fromCache, setFromCache] = useState(false);

  const surahMeta = getSurahMeta(verse.surahNumber);
  const translationMeta =
    AVAILABLE_TRANSLATIONS.find((t) => t.id === translationId) ?? AVAILABLE_TRANSLATIONS[0]!;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchTafsirIbnKathir(verse.ayahKey)
      .then((res) => {
        if (cancelled) return;
        setTafsir(res.tafsir);
        setFromCache(res.fromCache);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setError(
          'Tafsir Ibn Kathir for this Ayah is not cached offline yet. Connect to the internet to load and cache it.'
        );
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [verse.ayahKey]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50 p-0 md:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={`Tafsir Ibn Kathir for ${verse.ayahKey}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="journal-card w-full md:max-w-3xl h-[88vh] md:h-[85vh] rounded-t-3xl md:rounded-3xl flex flex-col overflow-hidden shadow-[var(--shadow-float)]">
        {/* Sticky Header */}
        <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3 bg-[var(--bg-surface)]">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[var(--accent-primary)] flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" />
              {TAFSIR_IBN_KATHIR_META.title} · Surah {surahMeta?.nameSimple ?? verse.surahNumber},
              Ayah {verse.ayahNumber} (Juz {verse.juzNumber})
            </p>
            <h2 className="text-xl sm:text-2xl font-bold truncate">
              {surahMeta?.nameSimple} ({verse.ayahKey})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Tafsir and return to reading position"
            className="btn-secondary !min-h-[38px] !px-3 text-xs shrink-0"
          >
            <X className="w-4 h-4" /> Return to Ayah
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-5">
          {/* Original Arabic & Published Translation */}
          <div className="rounded-2xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] p-4 sm:p-5 space-y-3">
            <p className="font-quran text-2xl sm:text-3xl leading-[2.2] text-right text-[var(--text-primary)]">
              {verse.textUthmani}
            </p>
            {verse.translationText && (
              <div className="border-t border-[var(--border-subtle)] pt-3 space-y-1">
                <p className="text-sm sm:text-base text-[var(--text-primary)] leading-relaxed">
                  {verse.translationText}
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Translation: {translationMeta.name} — {translationMeta.translator}
                </p>
              </div>
            )}
          </div>

          {/* Tafsir Body */}
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-sm text-[var(--text-muted)]">
              <Loader2 className="w-6 h-6 animate-spin text-[var(--accent-primary)]" />
              Loading authentic Tafsir Ibn Kathir…
            </div>
          ) : error ? (
            <div className="rounded-2xl bg-[var(--status-missed-soft)] border border-[var(--border-subtle)] p-5 flex items-start gap-3 text-sm text-[var(--text-primary)]">
              <WifiOff className="w-5 h-5 shrink-0 text-[var(--status-missed)] mt-0.5" />
              <p>{error}</p>
            </div>
          ) : tafsir && tafsir.paragraphs.length > 0 ? (
            <article className="space-y-3.5 text-sm sm:text-base leading-relaxed text-[var(--text-primary)]">
              {tafsir.paragraphs.map((blk, i) =>
                blk.kind === 'heading' ? (
                  <h3
                    key={i}
                    className="text-xl font-bold pt-2 text-[var(--accent-primary)]"
                  >
                    {blk.text}
                  </h3>
                ) : (
                  <p key={i} className="text-[var(--text-primary)]">
                    {blk.text}
                  </p>
                )
              )}
            </article>
          ) : (
            <p className="text-sm text-[var(--text-muted)]">
              No commentary text was returned for this Ayah in this edition.
            </p>
          )}

          {/* Edition & Source Attribution */}
          <footer className="border-t border-[var(--border-subtle)] pt-4 text-xs text-[var(--text-muted)] space-y-1">
            <p>
              <strong>Edition:</strong> {TAFSIR_IBN_KATHIR_META.title} —{' '}
              {TAFSIR_IBN_KATHIR_META.edition}
            </p>
            <p>
              <strong>Author:</strong> {TAFSIR_IBN_KATHIR_META.author}
            </p>
            <p>
              <strong>Source:</strong> {TAFSIR_IBN_KATHIR_META.provider}
              {fromCache ? ' (Loaded from local offline cache)' : ' (Cached locally for offline reading)'}
            </p>
          </footer>
        </div>
      </div>
    </div>
  );
};
