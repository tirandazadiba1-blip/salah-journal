import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  CheckCircle2,
  CloudOff,
  Compass,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import {
  getJuzStartAyah,
  getSurahMeta,
  JUZ_LIST,
  SURAH_LIST,
} from '../../data/quranMetadata';
import type { QuranBookmark, QuranFavoriteSurah } from '../../domain/types';
import type { QuranProgressStats } from '../../services/quranMetrics';
import {
  deleteQuranBookmark,
  toggleFavoriteSurah,
} from '../../services/quranProgressService';

interface QuranLibraryViewProps {
  stats: QuranProgressStats;
  bookmarks: QuranBookmark[];
  favoriteSurahs: QuranFavoriteSurah[];
  cachedSurahs: number[];
  downloadedAudioSurahs: number[];
  onOpenAyah: (surahNumber: number, ayahNumber: number) => void;
}

export const QuranLibraryView: React.FC<QuranLibraryViewProps> = ({
  stats,
  bookmarks,
  favoriteSurahs,
  cachedSurahs,
  downloadedAudioSurahs,
  onOpenAyah,
}) => {
  const [subTab, setSubTab] = useState<'surahs' | 'juz' | 'bookmarks'>('surahs');
  const [search, setSearch] = useState('');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [jumpSurah, setJumpSurah] = useState(1);
  const [jumpAyah, setJumpAyah] = useState(1);
  const [bookmarkFolder, setBookmarkFolder] = useState<string>('All');

  const favSet = useMemo(
    () => new Set(favoriteSurahs.map((f) => f.surahNumber)),
    [favoriteSurahs]
  );
  const cachedSet = useMemo(() => new Set(cachedSurahs), [cachedSurahs]);
  const audioSet = useMemo(() => new Set(downloadedAudioSurahs), [downloadedAudioSurahs]);

  const filteredSurahs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SURAH_LIST.filter((s) => {
      if (favoritesOnly && !favSet.has(s.id)) return false;
      if (!q) return true;
      return (
        String(s.id) === q ||
        s.nameSimple.toLowerCase().includes(q) ||
        s.englishName.toLowerCase().includes(q) ||
        s.nameArabic.includes(q)
      );
    });
  }, [search, favoritesOnly, favSet]);

  const folders = useMemo(() => {
    const set = new Set<string>(['All']);
    for (const b of bookmarks) set.add(b.folder || 'General');
    return Array.from(set);
  }, [bookmarks]);

  const filteredBookmarks = useMemo(() => {
    if (bookmarkFolder === 'All') return bookmarks;
    return bookmarks.filter((b) => (b.folder || 'General') === bookmarkFolder);
  }, [bookmarks, bookmarkFolder]);

  const selectedJumpSurahMeta = getSurahMeta(jumpSurah) ?? SURAH_LIST[0]!;

  return (
    <div className="space-y-5">
      {/* Direct Jump Bar (Navigate to any Surah + Ayah directly) */}
      <section className="journal-card p-4 sm:p-5 flex flex-col md:flex-row md:items-end gap-3">
        <div className="flex-1 grid grid-cols-1 sm:grid-cols-12 gap-3">
          <label className="sm:col-span-7 text-xs">
            <span className="block font-semibold text-[var(--text-secondary)] mb-1">
              Jump directly to Surah
            </span>
            <select
              aria-label="Jump to Surah"
              value={jumpSurah}
              onChange={(e) => {
                const nextS = Number(e.target.value);
                setJumpSurah(nextS);
                setJumpAyah(1);
              }}
              className="journal-input !min-h-[42px] text-sm"
            >
              {SURAH_LIST.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.id}. {s.nameSimple} — {s.englishName} ({s.versesCount} Ayahs)
                </option>
              ))}
            </select>
          </label>
          <label className="sm:col-span-5 text-xs">
            <span className="block font-semibold text-[var(--text-secondary)] mb-1">
              Ayah (1–{selectedJumpSurahMeta.versesCount})
            </span>
            <input
              type="number"
              aria-label="Jump to Ayah number"
              min={1}
              max={selectedJumpSurahMeta.versesCount}
              value={jumpAyah}
              onChange={(e) =>
                setJumpAyah(
                  Math.max(
                    1,
                    Math.min(selectedJumpSurahMeta.versesCount, Number(e.target.value) || 1)
                  )
                )
              }
              className="journal-input !min-h-[42px] text-sm"
            />
          </label>
        </div>
        <button
          type="button"
          onClick={() => onOpenAyah(jumpSurah, jumpAyah)}
          className="btn-primary shrink-0 !min-h-[42px]"
        >
          <Compass className="w-4 h-4" /> Open Ayah
        </button>
      </section>

      {/* Sub-navigation: Surahs (114) | Juz (30) | Bookmarks & Notes */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex rounded-2xl bg-[var(--bg-surface)] p-1 border border-[var(--border-subtle)]"
          role="tablist"
          aria-label="Quran library navigation"
        >
          {[
            { id: 'surahs', label: 'All 114 Surahs' },
            { id: 'juz', label: '30 Juz' },
            { id: 'bookmarks', label: `Bookmarks (${bookmarks.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={subTab === t.id}
              onClick={() => setSubTab(t.id as 'surahs' | 'juz' | 'bookmarks')}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                subTab === t.id
                  ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {subTab === 'surahs' && (
          <div className="flex items-center gap-2 flex-1 sm:flex-initial">
            <div className="relative flex-1 sm:w-60">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Surah name or #…"
                aria-label="Search Surahs"
                className="journal-input !min-h-[40px] !pl-9 text-sm"
              />
            </div>
            <button
              type="button"
              onClick={() => setFavoritesOnly((v) => !v)}
              aria-pressed={favoritesOnly}
              className={`btn-ghost !min-h-[40px] !px-3 text-xs ${
                favoritesOnly ? '!bg-[var(--accent-soft)] !text-[var(--accent-primary)]' : ''
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${favoritesOnly ? 'fill-current' : ''}`} />
              Saved
            </button>
          </div>
        )}
      </div>

      {/* 114 Surahs Grid */}
      {subTab === 'surahs' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredSurahs.map((surah) => {
            const prog = stats.surahProgressMap[surah.id] ?? {
              read: 0,
              total: surah.versesCount,
              percent: 0,
            };
            const isFav = favSet.has(surah.id);
            const isOfflineText = cachedSet.has(surah.id);
            const isOfflineAudio = audioSet.has(surah.id);

            return (
              <div
                key={surah.id}
                className="journal-card p-3.5 flex flex-col justify-between gap-2.5 hover:border-[var(--accent-primary)] transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenAyah(surah.id, 1)}
                    className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer"
                  >
                    <span className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)] font-rounded font-bold text-sm flex items-center justify-center shrink-0">
                      {surah.id}
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm truncate text-[var(--text-primary)]">
                        {surah.nameSimple}
                      </p>
                      <p className="text-xs text-[var(--text-muted)] truncate">
                        {surah.englishName} · {surah.versesCount} Ayahs
                      </p>
                    </div>
                  </button>

                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className="font-quran text-lg leading-none text-[var(--text-primary)]">
                      {surah.nameArabic}
                    </span>
                    <button
                      type="button"
                      onClick={() => void toggleFavoriteSurah(surah.id)}
                      aria-label={
                        isFav
                          ? `Remove ${surah.nameSimple} from favorite Surahs`
                          : `Save ${surah.nameSimple} to favorite Surahs`
                      }
                      className="p-1 text-[var(--text-muted)] hover:text-[var(--accent-warm)] cursor-pointer"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          isFav ? 'fill-[var(--accent-warm)] text-[var(--accent-warm)]' : ''
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* Progress & Offline indicators */}
                <div className="space-y-1.5">
                  <div className="h-1.5 rounded-full bg-[var(--bg-surface-alt)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--accent-primary)] transition-all"
                      style={{ width: `${prog.percent}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                    <span className="capitalize">
                      {surah.revelationPlace} · {prog.read}/{prog.total} read
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      {prog.percent === 100 && (
                        <CheckCircle2
                          className="w-3.5 h-3.5 text-[var(--status-done)]"
                          aria-label="Surah completed"
                        />
                      )}
                      {isOfflineText && (
                        <span
                          className="px-1.5 py-0.5 rounded bg-[var(--bg-surface-alt)] text-[10px]"
                          title="Text cached for offline reading"
                        >
                          Offline Text
                        </span>
                      )}
                      {isOfflineAudio && (
                        <span
                          className="px-1.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent-primary)] text-[10px]"
                          title="Audio downloaded for offline listening"
                        >
                          Audio
                        </span>
                      )}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 30 Juz Grid */}
      {subTab === 'juz' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {JUZ_LIST.map((juz) => {
            const prog = stats.juzProgressMap[juz.juzNumber] ?? {
              read: 0,
              total: juz.versesCount,
              percent: 0,
            };
            const start = getJuzStartAyah(juz.juzNumber);
            const startSurah = getSurahMeta(start.surahNumber);
            const mappingSummary = Object.entries(juz.verseMapping)
              .slice(0, 3)
              .map(([sId, range]) => `${getSurahMeta(Number(sId))?.nameSimple ?? sId} (${range})`)
              .join(' · ');

            return (
              <button
                key={juz.juzNumber}
                type="button"
                onClick={() => onOpenAyah(start.surahNumber, start.ayahNumber)}
                className="journal-card p-4 text-left space-y-2.5 hover:border-[var(--accent-primary)] transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)] font-rounded font-bold text-sm flex items-center justify-center">
                      {juz.juzNumber}
                    </span>
                    <div>
                      <p className="font-semibold text-sm">Juz {juz.juzNumber}</p>
                      <p className="text-xs text-[var(--text-muted)]">
                        Starts at {startSurah?.nameSimple} {start.surahNumber}:{start.ayahNumber}
                      </p>
                    </div>
                  </div>
                  <span className="font-rounded text-xs font-bold text-[var(--accent-primary)]">
                    {prog.percent}%
                  </span>
                </div>

                <p className="text-[11px] text-[var(--text-secondary)] line-clamp-1">
                  {mappingSummary}
                </p>

                <div className="h-1.5 rounded-full bg-[var(--bg-surface-alt)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--accent-primary)]"
                    style={{ width: `${prog.percent}%` }}
                  />
                </div>
                <p className="text-[11px] text-[var(--text-muted)]">
                  {prog.read} of {prog.total} Ayahs confirmed read
                </p>
              </button>
            );
          })}
        </div>
      )}

      {/* Bookmarks & Personal Notes */}
      {subTab === 'bookmarks' && (
        <div className="space-y-3">
          {folders.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              {folders.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setBookmarkFolder(f)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                    bookmarkFolder === f
                      ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] border-[var(--accent-primary)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          )}

          {filteredBookmarks.length === 0 ? (
            <div className="journal-card p-8 text-center space-y-2">
              <Bookmark className="w-7 h-7 mx-auto text-[var(--text-muted)]" />
              <p className="font-semibold text-sm">No bookmarked Ayahs yet</p>
              <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto">
                Tap the Bookmark icon on any Ayah while reading to save your place and add personal
                reflections (always kept separate from authenticated Quranic text).
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredBookmarks.map((bm) => {
                const surah = getSurahMeta(bm.surahNumber);
                return (
                  <div
                    key={bm.id}
                    className="journal-card p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                          {bm.folder || 'General'}
                        </span>
                        <span className="text-[11px] text-[var(--text-muted)]">
                          Juz {bm.juzNumber}
                        </span>
                      </div>
                      <p className="font-semibold text-base">
                        Surah {surah?.nameSimple ?? bm.surahNumber}, Ayah {bm.ayahNumber} (
                        {bm.ayahKey})
                      </p>
                      {bm.personalNote ? (
                        <div className="rounded-xl bg-[var(--bg-surface-alt)] p-2.5 text-xs text-[var(--text-secondary)]">
                          <span className="block text-[10px] uppercase tracking-wide text-[var(--text-muted)] mb-0.5">
                            Personal Note
                          </span>
                          {bm.personalNote}
                        </div>
                      ) : (
                        <p className="text-xs text-[var(--text-muted)] italic">
                          No personal note added.
                        </p>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onOpenAyah(bm.surahNumber, bm.ayahNumber)}
                        className="btn-secondary !min-h-[36px] !px-3 text-xs"
                      >
                        <BookOpen className="w-3.5 h-3.5" /> Resume Here
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteQuranBookmark(bm.id)}
                        aria-label={`Delete bookmark for ${bm.ayahKey}`}
                        className="btn-ghost !min-h-[36px] !px-2.5 text-[var(--status-missed)]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {cachedSurahs.length === 0 && (
            <p className="text-[11px] text-[var(--text-muted)] flex items-center gap-1.5">
              <CloudOff className="w-3.5 h-3.5" />
              Open any Surah while online to cache it automatically for offline reading, or download
              the full offline text pack from the Quran Dashboard.
            </p>
          )}
        </div>
      )}
    </div>
  );
};
