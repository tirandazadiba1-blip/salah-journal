import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpenText, Clock, LayoutDashboard, Library } from 'lucide-react';
import { useJournalOverview } from '../../hooks/useJournalData';
import {
  listDownloadedSurahAudio,
  type DownloadedSurahAudioInfo,
} from '../../services/quranAudioService';
import { getCachedSurahNumbers } from '../../services/quranContentService';
import { QuranDashboardView } from './QuranDashboardView';
import { QuranLibraryView } from './QuranLibraryView';
import { QuranReaderView } from './QuranReaderView';
import { QuranTimerView } from './QuranTimerView';

type QuranTab = 'dashboard' | 'reader' | 'library' | 'timer';

export const QuranPage: React.FC = () => {
  const {
    profile,
    quranSessions,
    quranProgress,
    quranBookmarks,
    quranFavoriteSurahs,
    quranSettings,
    quranListeningLogs,
    quranStats,
    xpTransactions,
    achievementProgress,
    todayKey,
  } = useJournalOverview();

  const theme = profile?.theme ?? 'matcha';
  const dailyGoalMins = profile?.dailyQuranGoalMinutes ?? 15;

  const [activeTab, setActiveTab] = useState<QuranTab>('dashboard');
  const [activeSurah, setActiveSurah] = useState<number>(quranSettings.lastReadSurah || 1);
  const [activeAyah, setActiveAyah] = useState<number>(quranSettings.lastReadAyah || 1);

  const [cachedSurahs, setCachedSurahs] = useState<number[]>([]);
  const [downloadedAudio, setDownloadedAudio] = useState<DownloadedSurahAudioInfo[]>([]);

  const refreshOfflineStatus = useCallback(() => {
    void getCachedSurahNumbers(quranSettings.translationId).then(setCachedSurahs);
    void listDownloadedSurahAudio().then(setDownloadedAudio);
  }, [quranSettings.translationId]);

  useEffect(() => {
    refreshOfflineStatus();
  }, [refreshOfflineStatus]);

  const activeSession = useMemo(
    () =>
      quranSessions.find((s) => s.status === 'active' || s.status === 'paused') ?? null,
    [quranSessions]
  );

  const handleOpenAyah = (surahNumber: number, ayahNumber: number) => {
    setActiveSurah(surahNumber);
    setActiveAyah(ayahNumber);
    setActiveTab('reader');
  };

  return (
    <div className="space-y-5">
      {/* Unified Quran Module Header + Segmented Navigation */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold leading-tight flex items-center gap-2.5">
            <BookOpenText className="w-7 h-7 text-[var(--accent-primary)] shrink-0" />
            Interactive Quran Reader
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Complete 114 Surahs &amp; 30 Juz · Verified Uthmani text, Tajweed, Tafsir Ibn Kathir,
            and Sheikh Mishary Alafasy word-synced recitation.
          </p>
        </div>

        <nav
          aria-label="Quran section views"
          className="inline-flex flex-wrap rounded-2xl bg-[var(--bg-surface)] p-1 border border-[var(--border-subtle)] gap-1"
        >
          {[
            { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
            { id: 'reader', label: 'Read Quran', icon: BookOpenText },
            { id: 'library', label: 'Library', icon: Library },
            { id: 'timer', label: 'Timer & Log', icon: Clock },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as QuranTab)}
              aria-current={activeTab === tab.id ? 'page' : undefined}
              className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {activeTab === 'dashboard' && (
        <QuranDashboardView
          theme={theme}
          settings={quranSettings}
          dailyMinutesGoal={dailyGoalMins}
          stats={quranStats}
          bookmarks={quranBookmarks}
          quranSessions={quranSessions}
          listeningLogs={quranListeningLogs}
          xpTransactions={xpTransactions}
          achievementProgress={achievementProgress}
          cachedSurahs={cachedSurahs}
          downloadedAudio={downloadedAudio}
          todayKey={todayKey}
          onContinueReading={handleOpenAyah}
          onOpenLibrary={() => setActiveTab('library')}
          onRefreshOfflineStatus={refreshOfflineStatus}
        />
      )}

      {activeTab === 'reader' && (
        <QuranReaderView
          surahNumber={activeSurah}
          ayahNumber={activeAyah}
          settings={quranSettings}
          progressRows={quranProgress}
          bookmarks={quranBookmarks}
          activeSession={activeSession}
          todayKey={todayKey}
          onNavigateAyah={(s, a) => {
            setActiveSurah(s);
            setActiveAyah(a);
          }}
          onRefreshOfflineStatus={refreshOfflineStatus}
        />
      )}

      {activeTab === 'library' && (
        <QuranLibraryView
          stats={quranStats}
          bookmarks={quranBookmarks}
          favoriteSurahs={quranFavoriteSurahs}
          cachedSurahs={cachedSurahs}
          downloadedAudioSurahs={downloadedAudio.map((a) => a.surahNumber)}
          onOpenAyah={handleOpenAyah}
        />
      )}

      {activeTab === 'timer' && (
        <QuranTimerView
          theme={theme}
          dailyGoalMins={dailyGoalMins}
          quranSessions={quranSessions}
          todayKey={todayKey}
        />
      )}
    </div>
  );
};
