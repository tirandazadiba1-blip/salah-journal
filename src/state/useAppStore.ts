import { create } from 'zustand';
import type { AchievementId, ThemeId } from '../domain/types';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone?: 'success' | 'info' | 'warning';
}

interface AppUiState {
  previewTheme: ThemeId | null;
  sidebarCollapsed: boolean;
  quickQazaModalOpen: boolean;
  celebrationQueue: AchievementId[];
  toasts: ToastMessage[];
  pwaNeedRefresh: boolean;
  pwaOfflineReady: boolean;

  setPreviewTheme: (theme: ThemeId | null) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setQuickQazaModalOpen: (open: boolean) => void;
  enqueueCelebrations: (ids: AchievementId[]) => void;
  dismissCelebration: () => void;
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  setPwaStatus: (status: { needRefresh?: boolean; offlineReady?: boolean }) => void;
}

export const useAppStore = create<AppUiState>((set) => ({
  previewTheme: null,
  sidebarCollapsed: false,
  quickQazaModalOpen: false,
  celebrationQueue: [],
  toasts: [],
  pwaNeedRefresh: false,
  pwaOfflineReady: false,

  setPreviewTheme: (theme) => set({ previewTheme: theme }),
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
  setQuickQazaModalOpen: (open) => set({ quickQazaModalOpen: open }),
  enqueueCelebrations: (ids) =>
    set((s) => ({
      celebrationQueue: [...s.celebrationQueue, ...ids.filter((id) => !s.celebrationQueue.includes(id))],
    })),
  dismissCelebration: () =>
    set((s) => ({ celebrationQueue: s.celebrationQueue.slice(1) })),
  pushToast: (toast) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    set((s) => ({ toasts: [...s.toasts.slice(-1), { ...toast, id }] }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 2800);
  },
  dismissToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  setPwaStatus: (status) =>
    set((s) => ({
      pwaNeedRefresh: status.needRefresh ?? s.pwaNeedRefresh,
      pwaOfflineReady: status.offlineReady ?? s.pwaOfflineReady,
    })),
}));
