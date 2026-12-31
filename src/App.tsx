import React, { useEffect, useRef } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { registerSW } from 'virtual:pwa-register';
import { AppShell } from './components/layout/AppShell';
import { DailySalahPage } from './features/daily/DailySalahPage';
import { DashboardPage } from './features/dashboard/DashboardPage';
import { GoalPlannerPage } from './features/goals/GoalPlannerPage';
import { OnboardingFlow } from './features/onboarding/OnboardingFlow';
import { QazaJournalPage } from './features/qaza/QazaJournalPage';
import { QuickQazaModal } from './features/qaza/QuickQazaModal';
import { SettingsPage } from './features/settings/SettingsPage';
import { StickerCollectionPage } from './features/stickers/StickerCollectionPage';
import { useProfile } from './hooks/useJournalData';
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

  if (!profile || !profile.onboardingCompleted) {
    return <OnboardingFlow onComplete={() => {}} />;
  }

  return (
    <HashRouter>
      <Routes>
        <Route
          path="/"
          element={
            <AppShell
              theme={profile.theme}
              userName={profile.name}
              highContrast={profile.highContrast}
              reducedMotion={profile.reducedMotion}
              onUpdatePwa={() => void updateSwRef.current?.(true)}
            />
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="daily" element={<DailySalahPage />} />
          <Route path="qaza" element={<QazaJournalPage />} />
          <Route path="goals" element={<GoalPlannerPage />} />
          <Route path="stickers" element={<StickerCollectionPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
      <QuickQazaModal />
    </HashRouter>
  );
};

export default App;
