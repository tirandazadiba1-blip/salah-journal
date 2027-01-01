import React, { useMemo, useRef, useState } from 'react';
import {
  Award,
  Bookmark,
  BookOpen,
  Calendar,
  Download,
  Flame,
  Headphones,
  Play,
  Sparkles,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { StickerArtwork } from '../../components/artwork/StickerArtwork';
import {
  getSurahMeta,
  TOTAL_QURAN_AYAHS,
  TOTAL_QURAN_JUZS,
  TOTAL_QURAN_SURAHS,
} from '../../data/quranMetadata';
import type {
  QuranBookmark,
  QuranListeningLog,
  QuranReaderSettings,
  QuranSession,
  ThemeId,
  XpTransaction,
} from '../../domain/types';
import type { AchievementProgressItem } from '../../services/achievementEngine';
import {
  deleteSurahAudioFromOffline,
  formatBytes,
  type DownloadedSurahAudioInfo,
} from '../../services/quranAudioService';
import { downloadAllChaptersTextForOffline } from '../../services/quranContentService';
import type { QuranProgressStats } from '../../services/quranMetrics';
import { updateQuranSettings } from '../../services/quranProgressService';
import { useAppStore } from '../../state/useAppStore';
import { THEMES } from '../../themes/themes';
import { shiftDateKey } from '../../utils/dates';

interface QuranDashboardViewProps {
  theme: ThemeId;
  settings: QuranReaderSettings;
  dailyMinutesGoal: number;
  stats: QuranProgressStats;
  bookmarks: QuranBookmark[];
  quranSessions: QuranSession[];
  listeningLogs: QuranListeningLog[];
  xpTransactions: XpTransaction[];
  achievementProgress: AchievementProgressItem[];
  cachedSurahs: number[];
  downloadedAudio: DownloadedSurahAudioInfo[];
  todayKey: string;
  onContinueReading: (surahNumber: number, ayahNumber: number) => void;
  onOpenLibrary: () => void;
  onRefreshOfflineStatus: () => void;
}

const GOAL_PRESETS = [5, 10, 20] as const;

export const QuranDashboardView: React.FC<QuranDashboardViewProps> = ({
  theme,
  settings,
  dailyMinutesGoal,
  stats,
  bookmarks,
  quranSessions,
  listeningLogs,
  xpTransactions,
  achievementProgress,
  cachedSurahs,
  downloadedAudio,
  todayKey,
  onContinueReading,
  onOpenLibrary,
  onRefreshOfflineStatus,
}) => {
  const { pushToast } = useAppStore();
  const colors = THEMES[theme].chartColors;

  const [customGoalInput, setCustomGoalInput] = useState(String(settings.dailyAyahGoal));
  const [bulkProgress, setBulkProgress] = useState<{
    done: number;
    total: number;
    surahName: string;
  } | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const lastSurahMeta = getSurahMeta(settings.lastReadSurah);

  const remainingToday = Math.max(0, settings.dailyAyahGoal - stats.ayahsReadToday);
  const todayGoalPct = Math.min(
    100,
    Math.round((stats.ayahsReadToday / Math.max(1, settings.dailyAyahGoal)) * 100)
  );

  const readingMinutesToday = useMemo(() => {
    const secs = quranSessions
      .filter((s) => s.status === 'completed' && s.dateKey === todayKey)
      .reduce((acc, s) => acc + s.durationSeconds, 0);
    return Math.round(secs / 60);
  }, [quranSessions, todayKey]);

  const listeningMinutesToday = useMemo(() => {
    const secs = listeningLogs
      .filter((l) => l.dateKey === todayKey)
      .reduce((acc, l) => acc + l.durationSeconds, 0);
    return Math.round(secs / 60);
  }, [listeningLogs, todayKey]);

  const totalQuranXp = useMemo(
    () =>
      xpTransactions
        .filter(
          (tx) =>
            tx.sourceType === 'quran-reading' ||
            tx.sourceType === 'quran-ayah' ||
            tx.sourceType === 'quran-milestone'
        )
        .reduce((acc, tx) => acc + tx.amount, 0),
    [xpTransactions]
  );

  const quranAchievements = useMemo(
    () =>
      achievementProgress.filter(
        (a) =>
          a.definition.category === 'quran-reading' ||
          a.definition.id.includes('quran')
      ),
    [achievementProgress]
  );

  const weeklyAyahChart = useMemo(() => {
    const rows = [];
    for (let i = 6; i >= 0; i--) {
      const dk = shiftDateKey(todayKey, -i);
      rows.push({
        day: dk.slice(5),
        ayahs: stats.dailyAyahCounts[dk] ?? 0,
      });
    }
    return rows;
  }, [stats.dailyAyahCounts, todayKey]);

  // 28-day consistency heatmap strip
  const consistencyDays = useMemo(() => {
    const activeSet = new Set(stats.activeDateKeys);
    const list = [];
    for (let i = 27; i >= 0; i--) {
      const dk = shiftDateKey(todayKey, -i);
      const count = stats.dailyAyahCounts[dk] ?? 0;
      list.push({
        dateKey: dk,
        count,
        active: activeSet.has(dk),
        metGoal: count >= settings.dailyAyahGoal,
      });
    }
    return list;
  }, [stats.activeDateKeys, stats.dailyAyahCounts, todayKey, settings.dailyAyahGoal]);

  const estimatedCompletionLabel = useMemo(() => {
    if (stats.estimatedDaysToComplete === 0) return 'Complete (All 6,236 Ayahs confirmed!)';
    if (stats.estimatedDaysToComplete === null) return 'Set a daily goal';
    const d = stats.estimatedDaysToComplete;
    const years = Math.floor(d / 365);
    const months = Math.floor((d % 365) / 30);
    const days = d % 30;
    const parts: string[] = [];
    if (years > 0) parts.push(`${years} yr${years === 1 ? '' : 's'}`);
    if (months > 0) parts.push(`${months} mo${months === 1 ? '' : 's'}`);
    if (days > 0 || parts.length === 0) parts.push(`${days} day${days === 1 ? '' : 's'}`);
    return `~${parts.join(', ')} at ${settings.dailyAyahGoal} Ayahs/day`;
  }, [stats.estimatedDaysToComplete, settings.dailyAyahGoal]);

  const handleBulkOfflineTextDownload = async () => {
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setBulkProgress({ done: cachedSurahs.length, total: TOTAL_QURAN_SURAHS, surahName: 'Starting…' });
    try {
      const res = await downloadAllChaptersTextForOffline(
        settings.translationId,
        (done, total, surahName) => setBulkProgress({ done, total, surahName }),
        ctrl.signal
      );
      setBulkProgress(null);
      onRefreshOfflineStatus();
      pushToast({
        title: res.cancelled ? 'Offline download paused' : 'Complete Quran text ready offline',
        description: `${res.cachedCount} of ${TOTAL_QURAN_SURAHS} Surahs are cached locally on this device.`,
      });
    } catch {
      setBulkProgress(null);
      onRefreshOfflineStatus();
      pushToast({
        title: 'Offline text download paused',
        description: 'Already downloaded Surahs remain cached offline.',
        tone: 'warning',
      });
    }
  };

  return (
    <div className="space-y-5">
      {/* Hero Continue Reading + Today's Goal Card */}
      <section className="journal-card p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        <div className="lg:col-span-7 space-y-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)]">
            <BookOpen className="w-3.5 h-3.5" /> Continue Reading
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold leading-tight">
            {lastSurahMeta?.nameSimple ?? `Surah ${settings.lastReadSurah}`}, Ayah{' '}
            {settings.lastReadAyah}
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Today&apos;s goal: <strong>{stats.ayahsReadToday} / {settings.dailyAyahGoal} Ayahs</strong>{' '}
            ({remainingToday === 0 ? 'Goal met today!' : `${remainingToday} remaining`}) ·{' '}
            <strong>{stats.completionPercent}%</strong> of the Noble Quran ({stats.uniqueAyahsRead.toLocaleString()} / {TOTAL_QURAN_AYAHS.toLocaleString()} unique Ayahs)
          </p>

          <div className="h-2.5 rounded-full bg-[var(--bg-surface-alt)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
              style={{ width: `${todayGoalPct}%` }}
            />
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              onClick={() =>
                onContinueReading(settings.lastReadSurah, settings.lastReadAyah)
              }
              className="btn-primary"
            >
              <Play className="w-4 h-4" /> Continue Reading
            </button>
            <button type="button" onClick={onOpenLibrary} className="btn-secondary">
              Browse 114 Surahs &amp; 30 Juz
            </button>
          </div>
        </div>

        {/* Quick KPIs Grid */}
        <div className="lg:col-span-5 grid grid-cols-2 gap-3">
          <div className="journal-card-soft p-3.5 space-y-0.5">
            <p className="text-[11px] text-[var(--text-muted)] flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-[var(--accent-warm)]" /> Reading Streak
            </p>
            <p className="font-rounded text-2xl font-bold text-[var(--accent-primary)]">
              {stats.currentStreak}d
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              Longest: {stats.longestStreak}d · {stats.daysReadThisMonth}d this month
            </p>
          </div>

          <div className="journal-card-soft p-3.5 space-y-0.5">
            <p className="text-[11px] text-[var(--text-muted)] flex items-center gap-1">
              <Target className="w-3.5 h-3.5 text-[var(--accent-primary)]" /> Reading Today
            </p>
            <p className="font-rounded text-2xl font-bold">
              {readingMinutesToday}m
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              Goal: {dailyMinutesGoal}m · <Headphones className="inline w-3 h-3" /> {listeningMinutesToday}m listened
            </p>
          </div>

          <div className="journal-card-soft p-3.5 space-y-0.5">
            <p className="text-[11px] text-[var(--text-muted)]">Surahs &amp; Juz Done</p>
            <p className="font-rounded text-xl font-bold">
              {stats.completedSurahs.length}/{TOTAL_QURAN_SURAHS}{' '}
              <span className="text-xs font-normal text-[var(--text-muted)]">Surahs</span>
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              {stats.completedJuzs.length} of {TOTAL_QURAN_JUZS} Juz completed
            </p>
          </div>

          <div className="journal-card-soft p-3.5 space-y-0.5">
            <p className="text-[11px] text-[var(--text-muted)] flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-[var(--accent-warm)]" /> Quran XP
            </p>
            <p className="font-rounded text-2xl font-bold text-[var(--accent-primary)]">
              {totalQuranXp.toLocaleString()}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              Habit tracking metric only
            </p>
          </div>
        </div>
      </section>

      {/* Personalized Daily Ayah Goal & Completion Estimate */}
      <section className="journal-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-xl font-bold">Daily Ayah Reading Goal</h3>
          <p className="text-xs text-[var(--text-secondary)]">
            Estimated full Quran completion: <strong>{estimatedCompletionLabel}</strong> (estimate
            based on unique remaining Ayahs).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {GOAL_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setCustomGoalInput(String(preset));
                void updateQuranSettings({ dailyAyahGoal: preset });
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                settings.dailyAyahGoal === preset
                  ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] border-[var(--accent-primary)]'
                  : 'bg-[var(--bg-surface-alt)] border-[var(--border-subtle)]'
              }`}
            >
              {preset} Ayahs/day
            </button>
          ))}
          <label className="inline-flex items-center gap-1.5 text-xs">
            <span className="text-[var(--text-muted)]">Custom:</span>
            <input
              type="number"
              aria-label="Custom daily Ayah reading goal"
              min={1}
              max={6236}
              value={customGoalInput}
              onChange={(e) => {
                setCustomGoalInput(e.target.value);
                const parsed = Number(e.target.value);
                if (Number.isFinite(parsed) && parsed >= 1) {
                  void updateQuranSettings({
                    dailyAyahGoal: Math.min(6236, Math.round(parsed)),
                  });
                }
              }}
              className="w-20 text-center font-rounded font-bold journal-input !min-h-[36px] !py-1 text-xs"
            />
          </label>
        </div>
      </section>

      {/* Weekly Ayahs Chart & 28-Day Consistency Calendar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="journal-card p-5 lg:col-span-7 space-y-3">
          <div>
            <h3 className="text-2xl font-bold">Ayahs Read per Day</h3>
            <p className="text-xs text-[var(--text-muted)]">
              Confirmed Ayahs read across the last 7 local days
            </p>
          </div>
          {stats.uniqueAyahsRead === 0 ? (
            <div className="h-44 rounded-2xl bg-[var(--bg-surface-alt)]/60 flex items-center justify-center text-xs text-[var(--text-muted)] p-4 text-center">
              Open any Surah and mark Ayahs as read to see your daily recitation chart.
            </div>
          ) : (
            <div className="h-44 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={weeklyAyahChart}
                  margin={{ top: 6, right: 10, left: -16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="ayahs"
                    name="Ayahs Read"
                    fill={colors.primary}
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="journal-card p-5 lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-2xl font-bold flex items-center gap-1.5">
                <Calendar className="w-5 h-5 text-[var(--accent-primary)]" /> Consistency
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Last 28 days · {stats.dailyGoalsCompletedCount} goal day
                {stats.dailyGoalsCompletedCount === 1 ? '' : 's'} met
              </p>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 pt-1">
            {consistencyDays.map((d) => (
              <div
                key={d.dateKey}
                title={`${d.dateKey}: ${d.count} Ayah${d.count === 1 ? '' : 's'} read`}
                className={`aspect-square rounded-lg flex items-center justify-center text-[10px] font-rounded font-semibold border ${
                  d.metGoal
                    ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] border-[var(--accent-primary)]'
                    : d.active
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] border-[var(--border-strong)]'
                      : 'bg-[var(--bg-surface-alt)] text-[var(--text-muted)] border-[var(--border-subtle)]'
                }`}
              >
                {d.dateKey.slice(8)}
              </div>
            ))}
          </div>

          <p className="text-[11px] text-[var(--text-muted)]">
            Filled = daily goal achieved · Soft tint = active reading day. If a streak pauses, all
            progress and unlocked stickers remain safely preserved.
          </p>
        </section>
      </div>

      {/* Recent Bookmarks & Recent Quran Stickers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="journal-card p-5 lg:col-span-5 space-y-3">
          <h3 className="text-2xl font-bold flex items-center gap-2">
            <Bookmark className="w-5 h-5 text-[var(--accent-warm)]" /> Recent Bookmarks
          </h3>
          {bookmarks.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">
              No bookmarks saved yet. Tap the bookmark button on any Ayah while reading to jump back
              anytime.
            </p>
          ) : (
            <div className="space-y-2">
              {bookmarks.slice(0, 4).map((bm) => {
                const s = getSurahMeta(bm.surahNumber);
                return (
                  <button
                    key={bm.id}
                    type="button"
                    onClick={() => onContinueReading(bm.surahNumber, bm.ayahNumber)}
                    className="w-full journal-card-soft p-3 text-left flex items-center justify-between gap-2 hover:border-[var(--accent-primary)] cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-sm truncate">
                        {s?.nameSimple ?? `Surah ${bm.surahNumber}`}, Ayah {bm.ayahNumber}
                      </p>
                      <p className="text-xs text-[var(--text-muted)] truncate">
                        {bm.personalNote || `${bm.folder} · Juz ${bm.juzNumber}`}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[var(--accent-primary)] shrink-0">
                      Open →
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <section className="journal-card p-5 lg:col-span-7 space-y-3">
          <h3 className="text-2xl font-bold flex items-center gap-2">
            <Award className="w-5 h-5 text-[var(--accent-primary)]" /> Quran Achievement Stickers
          </h3>
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
            {quranAchievements.slice(0, 6).map((item) => (
              <div
                key={item.definition.id}
                className="journal-card-soft p-2.5 flex flex-col items-center text-center gap-1"
                title={item.definition.requirementLabel}
              >
                <StickerArtwork
                  id={item.definition.id}
                  unlocked={item.unlocked}
                  className="w-12 h-12"
                />
                <p className="text-[11px] font-semibold leading-tight line-clamp-2">
                  {item.definition.title}
                </p>
                <span className="text-[10px] text-[var(--text-muted)]">
                  {item.unlocked ? 'Unlocked' : `${item.percent}%`}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Offline Reading & Authorized Audio Storage Manager */}
      <section className="journal-card p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-2xl font-bold">Offline Reading &amp; Audio Storage</h3>
            <p className="text-xs text-[var(--text-secondary)]">
              <strong>{cachedSurahs.length} / {TOTAL_QURAN_SURAHS}</strong> Surahs cached locally
              for offline text reading · <strong>{downloadedAudio.length}</strong> Surah audio file
              {downloadedAudio.length === 1 ? '' : 's'} saved privately on this device (never synced
              to Google Drive).
            </p>
          </div>
          {bulkProgress ? (
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-[var(--accent-primary)]">
                Caching {bulkProgress.done}/{bulkProgress.total} ({bulkProgress.surahName})…
              </span>
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                className="btn-ghost !min-h-[34px] !px-2.5 text-xs"
              >
                <X className="w-3.5 h-3.5" /> Stop
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void handleBulkOfflineTextDownload()}
              disabled={cachedSurahs.length >= TOTAL_QURAN_SURAHS}
              className="btn-secondary !min-h-[38px] text-xs shrink-0"
            >
              <Download className="w-3.5 h-3.5" />{' '}
              {cachedSurahs.length >= TOTAL_QURAN_SURAHS
                ? 'All 114 Surahs Cached Offline'
                : 'Cache Complete Quran Text Offline'}
            </button>
          )}
        </div>

        {downloadedAudio.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {downloadedAudio.map((item) => {
              const s = getSurahMeta(item.surahNumber);
              return (
                <div
                  key={item.surahNumber}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] text-xs"
                >
                  <span className="font-semibold">
                    {item.surahNumber}. {s?.nameSimple ?? `Surah ${item.surahNumber}`}
                  </span>
                  <span className="text-[var(--text-muted)]">{formatBytes(item.bytes)}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteSurahAudioFromOffline(item.audioUrl);
                      onRefreshOfflineStatus();
                    }}
                    aria-label={`Remove offline audio for Surah ${item.surahNumber}`}
                    className="text-[var(--status-missed)] hover:opacity-80 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
