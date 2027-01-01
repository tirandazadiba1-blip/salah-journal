import React, { useEffect, useRef } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { registerSW } from 'virtual:pwa-register';
import { AppShell } from './components/layout/AppShell';
import { AdhkarPage } from './features/adhkar/AdhkarPage';
import { DailySalahPage } from './features/daily/DailySalahPage';
import { DashboardPage } from './features/dashboard/DashboardPage';
import { OnboardingFlow } from './features/onboarding/OnboardingFlow';
import { PrivacyPage } from './features/privacy/PrivacyPage';
import { QazaJournalPage } from './features/qaza/QazaJournalPage';
import { QuickQazaModal } from './features/qaza/QuickQazaModal';
import { QuranPage } from './features/quran/QuranPage';
import { SettingsPage } from './features/settings/SettingsPage';
import { StickerCollectionPage } from './features/stickers/StickerCollectionPage';
import { DEFAULT_TRACKING_MODULES } from './domain/types';
import { useProfile } from './hooks/useJournalData';
import {
  hasUnlockedPassphrase,
  hasValidAccessToken,
  runGoogleDriveSync,
} from './services/syncManager';
import { useAppStore } from './state/useAppStore';

export const App: React.FC = () => {
  const { profile, isLoading } = useProfile();
  const { setPwaStatus, pushToast } = useAppStore();
  const updateSwRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    try {
      const updateSW = registerSW({
        immediate: true,
        onNeedRefresh() {
          setPwaStatus({ needRefresh: true });
        },
        onOfflineReady() {
          setPwaStatus({ offlineReady: true });
          pushToast({
            title: 'Ready for offline use',
            description: 'Salah Journal is cached locally for airplane mode.',
          });
        },
      });
      updateSwRef.current = updateSW;
    } catch {
      // Service worker registration skipped in non-PWA test environments
    }
  }, [setPwaStatus, pushToast]);

  // Trigger optional Google Drive sync on open, foreground return, and online reconnect
  useEffect(() => {
    const maybeSync = () => {
      if (navigator.onLine && hasValidAccessToken() && hasUnlockedPassphrase()) {
        void runGoogleDriveSync();
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') maybeSync();
    };
    window.addEventListener('online', maybeSync);
    window.addEventListener('focus', maybeSync);
    document.addEventListener('visibilitychange', onVisibility);
    maybeSync();
    return () => {
      window.removeEventListener('online', maybeSync);
      window.removeEventListener('focus', maybeSync);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        <div className="text-center space-y-2">
          <p className="font-journal text-3xl font-bold">Salah Journal</p>
          <p className="text-xs text-[var(--text-muted)]">Opening your local journal…</p>
        </div>
      </div>
    );
  }

  return (
    <HashRouter>
      {!profile || !profile.onboardingCompleted ? (
        <Routes>
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="*" element={<OnboardingFlow onComplete={() => {}} />} />
        </Routes>
      ) : (
        <>
          <Routes>
            <Route
              path="/"
              element={
                <AppShell
                  theme={profile.theme}
                  userName={profile.name}
                  enabledModules={profile.enabledModules ?? DEFAULT_TRACKING_MODULES}
                  highContrast={profile.highContrast}
                  reducedMotion={profile.reducedMotion}
                  onUpdatePwa={() => void updateSwRef.current?.(true)}
                />
              }
            >
              <Route index element={<DashboardPage />} />
              <Route
                path="salah"
                element={
                  (profile.enabledModules?.dailySalah ?? true) ? (
                    <DailySalahPage />
                  ) : (
                    <Navigate to="/" replace />
                  )
                }
              />
              <Route path="daily" element={<Navigate to="/salah" replace />} />
              <Route
                path="qaza"
                element={
                  (profile.enabledModules?.qaza ?? true) ? (
                    <QazaJournalPage />
                  ) : (
                    <Navigate to="/" replace />
                  )
                }
              />
              <Route path="goals" element={<Navigate to="/qaza?tab=goals" replace />} />
              <Route
                path="adhkar"
                element={
                  (profile.enabledModules?.adhkar ?? true) ? (
                    <AdhkarPage />
                  ) : (
                    <Navigate to="/" replace />
                  )
                }
              />
              <Route
                path="quran"
                element={
                  (profile.enabledModules?.quran ?? true) ? (
                    <QuranPage />
                  ) : (
                    <Navigate to="/" replace />
                  )
                }
              />
              <Route path="achievements" element={<StickerCollectionPage />} />
              <Route path="stickers" element={<Navigate to="/achievements" replace />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="privacy" element={<PrivacyPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
          {(profile.enabledModules?.qaza ?? true) && <QuickQazaModal />}
        </>
      )}
    </HashRouter>
  );
};

export default App;
