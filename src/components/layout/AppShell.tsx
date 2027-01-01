import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  Award,
  BookMarked,
  BookOpen,
  BookOpenText,
  CalendarCheck2,
  ChevronLeft,
  ChevronRight,
  Cloud,
  CloudOff,
  Home,
  RefreshCw,
  Settings,
  Sparkles,
  WifiOff,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  DEFAULT_TRACKING_MODULES,
  type ThemeId,
  type TrackingModules,
} from '../../domain/types';
import { getAchievementById } from '../../services/achievementEngine';
import { markAchievementsSeen } from '../../services/journalService';
import {
  subscribeSyncStatus,
  type SyncUiStatus,
} from '../../services/syncManager';
import { useAppStore } from '../../state/useAppStore';
import { applyThemeToDocument } from '../../themes/themes';
import { StickerArtwork } from '../artwork/StickerArtwork';
import { ThemeCornerMotif, ThemeMiniBadgeIcon } from '../artwork/ThemeDecorations';

interface AppShellProps {
  theme: ThemeId;
  userName: string;
  enabledModules?: TrackingModules;
  highContrast?: boolean;
  reducedMotion?: boolean;
  onUpdatePwa?: () => void;
}

const SIDEBAR_NAV_ITEMS: Array<{
  to: string;
  label: string;
  icon: typeof Home;
  moduleKey?: keyof TrackingModules;
}> = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/salah', label: 'Salah', icon: CalendarCheck2, moduleKey: 'dailySalah' },
  { to: '/qaza', label: 'Qaza Journal', icon: BookOpen, moduleKey: 'qaza' },
  { to: '/adhkar', label: 'Adhkar & Dhikr', icon: BookMarked, moduleKey: 'adhkar' },
  { to: '/quran', label: 'Quran', icon: BookOpenText, moduleKey: 'quran' },
  { to: '/achievements', label: 'Achievements', icon: Award },
  { to: '/settings', label: 'Settings', icon: Settings },
];

// Clean, uncluttered mobile bottom bar dynamically filtered to enabled tracking features
const MOBILE_BOTTOM_NAV: Array<{
  to: string;
  label: string;
  icon: typeof Home;
  moduleKey?: keyof TrackingModules;
}> = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/salah', label: 'Salah', icon: CalendarCheck2, moduleKey: 'dailySalah' },
  { to: '/qaza', label: 'Qaza', icon: BookOpen, moduleKey: 'qaza' },
  { to: '/adhkar', label: 'Adhkar', icon: BookMarked, moduleKey: 'adhkar' },
  { to: '/quran', label: 'Quran', icon: BookOpenText, moduleKey: 'quran' },
];

const SYNC_STATUS_LABEL: Record<SyncUiStatus, string> = {
  'saved-locally': 'Saved locally',
  syncing: 'Synchronizing…',
  synced: 'Everything synced',
  offline: 'Offline',
  'reconnect-required': 'Reconnection required',
  failed: 'Sync failed — retry',
};

export const AppShell: React.FC<AppShellProps> = ({
  theme,
  userName,
  enabledModules = DEFAULT_TRACKING_MODULES,
  highContrast = false,
  reducedMotion = false,
  onUpdatePwa,
}) => {
  const visibleSidebarItems = SIDEBAR_NAV_ITEMS.filter(
    (item) => !item.moduleKey || enabledModules[item.moduleKey]
  );
  const visibleMobileItems = MOBILE_BOTTOM_NAV.filter(
    (item) => !item.moduleKey || enabledModules[item.moduleKey]
  );
  const location = useLocation();
  const {
    sidebarCollapsed,
    toggleSidebar,
    celebrationQueue,
    dismissCelebration,
    toasts,
    dismissToast,
    pwaNeedRefresh,
  } = useAppStore();

  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [syncStatus, setSyncStatus] = useState<SyncUiStatus>('saved-locally');

  useEffect(() => {
    applyThemeToDocument(theme, { highContrast, reducedMotion });
  }, [theme, highContrast, reducedMotion]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [location.pathname]);

  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    const unsub = subscribeSyncStatus((st) => setSyncStatus(st));
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      unsub();
    };
  }, []);

  const currentCelebrationId = celebrationQueue[0] ?? null;
  const celebrationDef = currentCelebrationId
    ? getAchievementById(currentCelebrationId)
    : null;

  const handleCloseCelebration = () => {
    dismissCelebration();
    void markAchievementsSeen();
  };

  const effectiveSyncLabel = isOffline
    ? 'Offline'
    : SYNC_STATUS_LABEL[syncStatus];

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[var(--bg-canvas)] text-[var(--text-primary)] safe-top">
      {/* Desktop / Tablet Collapsible Sidebar */}
      <aside
        aria-label="Primary navigation"
        className={`hidden md:flex flex-col shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)] transition-all duration-200 sticky top-0 h-screen safe-left ${
          sidebarCollapsed ? 'w-[82px]' : 'w-[250px]'
        }`}
      >
        <div className="p-4 flex items-center justify-between gap-2 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-10 h-10 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-primary)] flex items-center justify-center shrink-0 border border-[var(--border-subtle)]">
              <ThemeMiniBadgeIcon theme={theme} className="w-5 h-5" />
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <p className="font-journal text-xl font-bold leading-tight truncate">
                  Salah Journal
                </p>
                <p className="text-xs text-[var(--text-muted)] truncate">
                  {userName}&apos;s Journal
                </p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] shrink-0 cursor-pointer"
          >
            {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {visibleSidebarItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                title={sidebarCollapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-medium transition-all min-h-[44px] ${
                    isActive
                      ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                  } ${sidebarCollapsed ? 'justify-center px-0' : ''}`
                }
              >
                <Icon className="w-5 h-5 shrink-0" />
                {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[var(--border-subtle)] space-y-2">
          {!sidebarCollapsed && (
            <NavLink
              to="/settings"
              className="flex items-center gap-2 text-xs px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)] transition-colors"
            >
              {isOffline ? (
                <CloudOff className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
              ) : (
                <Cloud className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
              )}
              <span className="truncate font-medium">{effectiveSyncLabel}</span>
            </NavLink>
          )}
          {!sidebarCollapsed && (
            <div className="relative rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3 pr-10 overflow-hidden">
              <p className="text-[11px] font-medium text-[var(--text-secondary)]">
                Private &amp; Auto-Saved
              </p>
              <p className="text-[11px] text-[var(--text-muted)] mt-0.5 leading-snug relative z-10">
                Saved instantly on your device; optional encrypted Drive sync.
              </p>
              <ThemeCornerMotif theme={theme} className="w-12 h-12 absolute -right-1 -bottom-1 opacity-35" />
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Mobile Header with quick access to Achievements & Settings */}
        <header className="md:hidden sticky top-0 z-30 bg-[var(--bg-sidebar)]/95 backdrop-blur-md border-b border-[var(--border-subtle)] px-3.5 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
              <ThemeMiniBadgeIcon theme={theme} className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="font-journal text-lg font-bold leading-tight truncate">
                Salah Journal
              </p>
              <p className="text-[10px] text-[var(--text-muted)] truncate">
                {effectiveSyncLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <NavLink
              to="/achievements"
              aria-label="Achievements"
              className={({ isActive }) =>
                `w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                  isActive
                    ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-subtle)]'
                }`
              }
            >
              <Award className="w-4 h-4" />
            </NavLink>
            <NavLink
              to="/settings"
              aria-label="Settings"
              className={({ isActive }) =>
                `w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                  isActive
                    ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-subtle)]'
                }`
              }
            >
              <Settings className="w-4 h-4" />
            </NavLink>
          </div>
        </header>

        {/* Offline / PWA Update Banners */}
        {(isOffline || pwaNeedRefresh) && (
          <div className="px-4 md:px-8 pt-3 flex flex-wrap gap-2">
            {isOffline && (
              <div className="inline-flex items-center gap-2 text-xs font-medium px-3.5 py-2 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)] border border-[var(--border-subtle)]">
                <WifiOff className="w-3.5 h-3.5" />
                <span>Offline mode active — all changes save locally</span>
              </div>
            )}
            {pwaNeedRefresh && onUpdatePwa && (
              <div className="inline-flex items-center gap-2 text-xs font-medium px-3.5 py-2 rounded-full bg-[var(--accent-warm-soft)] text-[var(--text-primary)] border border-[var(--border-subtle)]">
                <RefreshCw className="w-3.5 h-3.5" />
                <span>A new version of Salah Journal is ready.</span>
                <button
                  type="button"
                  onClick={onUpdatePwa}
                  className="underline font-semibold text-[var(--accent-primary)] cursor-pointer"
                >
                  Update now
                </button>
              </div>
            )}
          </div>
        )}

        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 pb-24 md:pb-10">
          <Outlet />
        </main>
      </div>

      {/* Uncluttered 5-Tab Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[var(--bg-surface)]/95 backdrop-blur-md border-t border-[var(--border-subtle)] safe-bottom"
      >
        <div
          className="grid gap-1 px-2 py-1.5"
          style={{ gridTemplateColumns: `repeat(${Math.max(1, visibleMobileItems.length)}, minmax(0, 1fr))` }}
        >
          {visibleMobileItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl min-h-[50px] text-[11px] font-medium transition-colors ${
                    isActive
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] font-semibold'
                      : 'text-[var(--text-muted)]'
                  }`
                }
              >
                <Icon className="w-4 h-4" />
                <span className="truncate max-w-full px-0.5">{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>

      {/* Subtle Toast Notifications */}
      <div
        aria-live="polite"
        className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
      >
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              className="pointer-events-auto journal-card px-4 py-3 flex items-start gap-3 shadow-lg"
            >
              <Sparkles className="w-4 h-4 text-[var(--accent-primary)] mt-0.5 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold">{t.title}</p>
                {t.description && (
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    {t.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                aria-label="Dismiss notification"
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Achievement Sticker Unlock Celebration Modal */}
      <AnimatePresence>
        {celebrationDef && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-black/30 backdrop-blur-[2px] flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sticker-unlock-title"
          >
            <motion.div
              initial={{ scale: 0.9, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.92, y: 10 }}
              className="journal-card max-w-sm w-full p-6 text-center relative overflow-hidden"
            >
              <ThemeCornerMotif
                theme={theme}
                className="w-24 h-24 absolute -top-3 -right-3 opacity-55"
              />
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-[var(--accent-warm-soft)] text-[var(--accent-primary)]">
                <Sparkles className="w-3.5 h-3.5" />
                New Sticker Collected
              </span>
              <div className="flex justify-center my-4">
                <StickerArtwork
                  id={celebrationDef.id}
                  unlocked={true}
                  className="w-28 h-28"
                />
              </div>
              <h2 id="sticker-unlock-title" className="text-2xl font-bold">
                {celebrationDef.title}
              </h2>
              <p className="text-sm text-[var(--text-secondary)] mt-2 leading-relaxed">
                {celebrationDef.description}
              </p>
              <p className="text-xs text-[var(--text-muted)] mt-2">
                {celebrationDef.requirementLabel}
              </p>
              <button
                type="button"
                onClick={handleCloseCelebration}
                className="btn-primary w-full mt-5"
              >
                Add to Sticker Album
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
