import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookmarkCheck,
  BookmarkPlus,
  BookMarked,
  Check,
  ChevronRight,
  Heart,
  Library,
  Minus,
  Plus,
  RotateCcw,
  Search,
  Settings2,
  Shield,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  VERIFIED_ADHKAR,
  getAdhkarByCategory,
  getAdhkarById,
  getPopulatedAdhkarCategories,
} from '../../data/verifiedAdhkar';
import type {
  AdhkarCategory,
  AdhkarRoutineSchedule,
  AdhkarSubcategory,
  CustomDhikrItem,
  DailyAdhkarRoutineItem,
  VerifiedAdhkarItem,
} from '../../domain/types';
import {
  useAdhkarFavorites,
  useAdhkarLogs,
  useAdhkarRoutine,
  useCustomDhikrItems,
  useCustomDhikrLogs,
} from '../../hooks/useJournalData';
import {
  addAdhkarToRoutine,
  createCustomDhikr,
  deleteCustomDhikr,
  isRoutineItemScheduledForDate,
  removeAdhkarFromRoutine,
  reorderAdhkarRoutineItem,
  toggleAdhkarCompleteAll,
  toggleAdhkarFavorite,
  updateAdhkarCount,
  updateAdhkarRoutineItem,
  updateCustomDhikrCount,
} from '../../services/ibadahService';
import { recordSyncDeletion, scheduleDebouncedSync } from '../../services/syncManager';
import { useAppStore } from '../../state/useAppStore';
import { getTodayDateKey } from '../../utils/dates';
import { AdhkarReadingSheet } from './AdhkarReadingSheet';

type PageSection = 'routine' | 'library' | 'custom';
type RoutineFilter = 'due-today' | 'all' | 'morning' | 'evening' | 'after-salah' | 'weekly';

const SCHEDULE_LABELS: Record<AdhkarRoutineSchedule, string> = {
  daily: 'Every Day',
  morning: 'Morning',
  evening: 'Evening',
  'after-salah': 'After Salah',
  weekly: 'Specific Days',
};

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const AdhkarPage: React.FC = () => {
  const todayKey = getTodayDateKey();
  const adhkarLogs = useAdhkarLogs();
  const favorites = useAdhkarFavorites();
  const routineItems = useAdhkarRoutine();
  const customItems = useCustomDhikrItems();
  const customLogs = useCustomDhikrLogs();
  const { enqueueCelebrations, pushToast } = useAppStore();

  const populatedCategories = useMemo(() => getPopulatedAdhkarCategories(), []);

  // Default to Adhkar Library so new users can browse immediately, or switch to My Daily Adhkar
  const [section, setSection] = useState<PageSection>('library');
  const [routineFilter, setRoutineFilter] = useState<RoutineFilter>('due-today');
  const [editingRoutineId, setEditingRoutineId] = useState<string | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<AdhkarCategory | 'favorites'>(
    'morning'
  );
  const [selectedSubcategory, setSelectedSubcategory] = useState<AdhkarSubcategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSheetId, setActiveSheetId] = useState<string | null>(null);

  // Custom Dhikr creation form
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [cName, setCName] = useState('');
  const [cArabic, setCArabic] = useState('');
  const [cTranslit, setCTranslit] = useState('');
  const [cTrans, setCTrans] = useState('');
  const [cTarget, setCTarget] = useState(33);
  const [cFreq, setCFreq] = useState<'daily' | 'custom'>('daily');

  // Active Digital Tasbih modal
  const [tasbihItem, setTasbihItem] = useState<CustomDhikrItem | null>(null);

  const favSet = useMemo(() => new Set(favorites.map((f) => f.adhkarId)), [favorites]);
  const routineMap = useMemo(
    () => new Map<string, DailyAdhkarRoutineItem>(routineItems.map((r) => [r.adhkarId, r])),
    [routineItems]
  );

  const todayLogByAdhkar = useMemo(() => {
    const map = new Map<string, number>();
    for (const l of adhkarLogs) {
      if (l.dateKey === todayKey) map.set(l.adhkarId, l.count);
    }
    return map;
  }, [adhkarLogs, todayKey]);

  const customCountById = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of customItems) {
      const logId =
        item.frequency === 'daily' ? `${todayKey}__${item.id}` : `custom__${item.id}`;
      const match = customLogs.find((l) => l.id === logId);
      map.set(item.id, match?.count ?? 0);
    }
    return map;
  }, [customItems, customLogs, todayKey]);

  const currentCategoryMeta = useMemo(
    () =>
      selectedCategory === 'favorites'
        ? null
        : populatedCategories.find((c) => c.id === selectedCategory) ?? null,
    [populatedCategories, selectedCategory]
  );

  // Filtered Library items
  const displayedLibraryAdhkar = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      return VERIFIED_ADHKAR.filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.translation.toLowerCase().includes(q) ||
          a.transliteration.toLowerCase().includes(q) ||
          a.sourceCollection.toLowerCase().includes(q) ||
          a.referenceNumber.toLowerCase().includes(q)
      );
    }
    if (selectedCategory === 'favorites') {
      return VERIFIED_ADHKAR.filter((a) => favSet.has(a.id));
    }
    return getAdhkarByCategory(selectedCategory, selectedSubcategory);
  }, [searchQuery, selectedCategory, selectedSubcategory, favSet]);

  // Filtered My Daily Adhkar Routine items
  const displayedRoutineEntries = useMemo(() => {
    return routineItems
      .map((routine) => ({
        routine,
        item: getAdhkarById(routine.adhkarId),
      }))
      .filter(
        (entry): entry is { routine: DailyAdhkarRoutineItem; item: VerifiedAdhkarItem } =>
          Boolean(entry.item)
      )
      .filter(({ routine }) => {
        if (routineFilter === 'all') return true;
        if (routineFilter === 'due-today') {
          return isRoutineItemScheduledForDate(routine, todayKey);
        }
        return routine.schedule === routineFilter;
      });
  }, [routineItems, routineFilter, todayKey]);

  const activeListForSheet = useMemo(() => {
    if (section === 'routine') {
      return displayedRoutineEntries.map((e) => e.item);
    }
    return displayedLibraryAdhkar;
  }, [section, displayedRoutineEntries, displayedLibraryAdhkar]);

  const activeSheetIndex = useMemo(
    () => activeListForSheet.findIndex((a) => a.id === activeSheetId),
    [activeListForSheet, activeSheetId]
  );

  const activeSheetItem: VerifiedAdhkarItem | null =
    activeSheetIndex >= 0
      ? activeListForSheet[activeSheetIndex]!
      : activeSheetId
        ? getAdhkarById(activeSheetId) ?? null
        : null;

  const categoryProgress = useMemo(() => {
    const map = new Map<AdhkarCategory, { done: number; total: number }>();
    for (const cat of populatedCategories) {
      const items = getAdhkarByCategory(cat.id);
      const done = items.filter((a) => {
        const target = routineMap.get(a.id)?.personalTargetCount ?? a.prescribedCount;
        return (todayLogByAdhkar.get(a.id) ?? 0) >= target;
      }).length;
      map.set(cat.id, { done, total: items.length });
    }
    return map;
  }, [populatedCategories, todayLogByAdhkar, routineMap]);

  const handleTapAdhkar = async (adhkarId: string, delta: number) => {
    const res = await updateAdhkarCount(adhkarId, delta, todayKey);
    scheduleDebouncedSync();
    if (res.justCompletedCollection) {
      pushToast({
        title: 'Collection Completed! (+20 bonus XP)',
        description: 'MashaAllah — every verified Adhkar in this category is done for today.',
      });
    }
    if (res.newlyUnlocked.length > 0) {
      enqueueCelebrations(res.newlyUnlocked);
    }
  };

  const handleToggleAllAdhkar = async (adhkarId: string) => {
    const res = await toggleAdhkarCompleteAll(adhkarId, todayKey);
    scheduleDebouncedSync();
    if (res.justCompletedCollection) {
      pushToast({
        title: 'Collection Completed! (+20 bonus XP)',
        description: 'Every verified Adhkar in this category is complete for today.',
      });
    }
    if (res.newlyUnlocked.length > 0) enqueueCelebrations(res.newlyUnlocked);
  };

  const handleToggleRoutine = async (adhkarId: string) => {
    const exists = routineMap.has(adhkarId);
    if (exists) {
      await removeAdhkarFromRoutine(adhkarId);
      await recordSyncDeletion('adhkarRoutine', adhkarId);
      scheduleDebouncedSync();
      if (editingRoutineId === adhkarId) setEditingRoutineId(null);
      pushToast({
        title: 'Removed from My Daily Adhkar',
        description: 'Still available anytime in the Adhkar Library.',
      });
    } else {
      const res = await addAdhkarToRoutine(adhkarId, { todayKey });
      scheduleDebouncedSync();
      if (res.newlyUnlocked.length > 0) enqueueCelebrations(res.newlyUnlocked);
      pushToast({
        title: 'Added to My Daily Adhkar',
        description: 'Now pinned in your personal daily routine and Home dashboard.',
      });
    }
  };

  const handleToggleFavorite = async (adhkarId: string) => {
    const added = await toggleAdhkarFavorite(adhkarId);
    if (!added) {
      await recordSyncDeletion('adhkarFavorites', adhkarId);
    }
    scheduleDebouncedSync();
  };

  const handleCreateCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cName.trim()) return;
    await createCustomDhikr({
      name: cName,
      arabic: cArabic,
      transliteration: cTranslit,
      translation: cTrans,
      targetCount: cTarget,
      frequency: cFreq,
    });
    scheduleDebouncedSync();
    setCName('');
    setCArabic('');
    setCTranslit('');
    setCTrans('');
    setCTarget(33);
    setShowCreateForm(false);
    pushToast({ title: 'Custom Dhikr created', description: 'Saved automatically.' });
  };

  const handleCustomTap = async (dhikrId: string, delta: number, reset = false) => {
    const { newlyUnlocked } = await updateCustomDhikrCount(dhikrId, delta, {
      reset,
      todayKey,
    });
    scheduleDebouncedSync();
    if (newlyUnlocked.length > 0) enqueueCelebrations(newlyUnlocked);
  };

  const dueTodayCount = useMemo(
    () => routineItems.filter((r) => isRoutineItemScheduledForDate(r, todayKey)).length,
    [routineItems, todayKey]
  );

  const dueTodayCompleted = useMemo(
    () =>
      routineItems.filter((r) => {
        if (!isRoutineItemScheduledForDate(r, todayKey)) return false;
        const item = getAdhkarById(r.adhkarId);
        if (!item) return false;
        const target = r.personalTargetCount ?? item.prescribedCount;
        return (todayLogByAdhkar.get(r.adhkarId) ?? 0) >= target;
      }).length,
    [routineItems, todayKey, todayLogByAdhkar]
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold leading-tight flex items-center gap-2.5">
            <BookMarked className="w-7 h-7 text-[var(--accent-primary)] shrink-0" />
            Adhkar &amp; Dua Library
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Strictly verified from <strong>The Quran</strong>, <strong>Sahih al-Bukhari</strong>, and{' '}
            <strong>Sahih Muslim</strong>. Add any Dua to <strong>My Daily Adhkar</strong> to build your personal routine.
          </p>
        </div>

        {/* 3 Clean Section Tabs */}
        <div
          className="inline-flex flex-wrap rounded-2xl bg-[var(--bg-surface-alt)] p-1 border border-[var(--border-subtle)] self-start"
          role="tablist"
          aria-label="Adhkar sections"
        >
          <button
            type="button"
            role="tab"
            aria-selected={section === 'routine'}
            onClick={() => setSection('routine')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 ${
              section === 'routine'
                ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] shadow-sm'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            <BookmarkCheck className="w-3.5 h-3.5" />
            My Daily Adhkar ({routineItems.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={section === 'library'}
            onClick={() => setSection('library')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 ${
              section === 'library'
                ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] shadow-sm'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            <Library className="w-3.5 h-3.5" />
            Adhkar Library ({VERIFIED_ADHKAR.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={section === 'custom'}
            onClick={() => setSection('custom')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              section === 'custom'
                ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] shadow-sm'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            Custom Dhikr ({customItems.length})
          </button>
        </div>
      </div>

      {/* ======================================= */}
      {/* TAB 1: MY DAILY ADHKAR (PERSONALIZED)   */}
      {/* ======================================= */}
      {section === 'routine' && (
        <div className="space-y-4">
          <div className="journal-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
                Your Personal Routine
              </p>
              <h2 className="text-2xl font-bold leading-tight">My Daily Adhkar</h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                {routineItems.length === 0
                  ? 'Choose only the Adhkar and Duas you wish to recite regularly — nothing is added automatically.'
                  : `${dueTodayCompleted} of ${dueTodayCount} scheduled for today completed.`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSection('library')}
              className="btn-secondary !min-h-[40px] text-xs shrink-0"
            >
              <BookmarkPlus className="w-4 h-4" /> Browse Library to Add
            </button>
          </div>

          {routineItems.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'due-today', label: `Due Today (${dueTodayCount})` },
                  { id: 'all', label: `All Routine (${routineItems.length})` },
                  { id: 'morning', label: 'Morning' },
                  { id: 'evening', label: 'Evening' },
                  { id: 'after-salah', label: 'After Salah' },
                  { id: 'weekly', label: 'Specific Days' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setRoutineFilter(f.id)}
                  className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-semibold border cursor-pointer ${
                    routineFilter === f.id
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] border-[var(--accent-primary)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}

          {routineItems.length === 0 ? (
            <div className="journal-card p-8 text-center space-y-3">
              <BookmarkPlus className="w-8 h-8 text-[var(--accent-primary)] mx-auto opacity-70" />
              <h3 className="text-xl font-bold">Build Your Personal Daily Routine</h3>
              <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">
                Your daily checklist stays calm and uncluttered. Open the <strong>Adhkar Library</strong> and tap <strong>Add to My Daily Adhkar</strong> on any verified remembrance or Dua you want in your routine.
              </p>
              <button
                type="button"
                onClick={() => setSection('library')}
                className="btn-primary !min-h-[42px] text-xs"
              >
                <Library className="w-4 h-4" /> Explore Verified Adhkar Library
              </button>
            </div>
          ) : displayedRoutineEntries.length === 0 ? (
            <div className="journal-card p-6 text-center space-y-1">
              <p className="font-semibold text-sm">No routine items match this schedule filter</p>
              <p className="text-xs text-[var(--text-muted)]">
                Switch to &ldquo;All Routine&rdquo; to view or adjust your scheduled Adhkar.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {displayedRoutineEntries.map(({ routine, item }, idx) => {
                const effectiveTarget = Math.max(
                  1,
                  routine.personalTargetCount ?? item.prescribedCount
                );
                const count = todayLogByAdhkar.get(item.id) ?? 0;
                const completed = count >= effectiveTarget;
                const pct = Math.min(100, Math.round((count / effectiveTarget) * 100));
                const isEditing = editingRoutineId === item.id;
                const hasPersonalGoal =
                  typeof routine.personalTargetCount === 'number' &&
                  routine.personalTargetCount > 0;

                return (
                  <div
                    key={item.id}
                    className={`journal-card p-4 space-y-3 ${
                      completed
                        ? 'bg-[var(--status-done-soft)]/35 border-[var(--status-done)]/45'
                        : ''
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => void handleToggleAllAdhkar(item.id)}
                        aria-label={
                          completed
                            ? `Mark ${item.title} incomplete`
                            : `Mark ${item.title} completed`
                        }
                        aria-pressed={completed}
                        className={`w-11 h-11 rounded-full border-2 flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                          completed
                            ? 'bg-[var(--status-done)] border-[var(--status-done)] text-white'
                            : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-[var(--accent-primary)]'
                        }`}
                      >
                        {completed ? (
                          <Check className="w-5 h-5" />
                        ) : (
                          <span className="text-[11px] font-rounded font-bold">
                            {count}/{effectiveTarget}
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveSheetId(item.id)}
                        className="flex-1 min-w-0 text-left space-y-1 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-semibold text-sm sm:text-base leading-snug">
                            {item.title}
                          </p>
                          <ChevronRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                        </div>
                        <p
                          dir="rtl"
                          lang="ar"
                          className="font-arabic text-base text-right truncate text-[var(--text-secondary)]"
                        >
                          {item.arabic}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span className="px-2 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)] font-semibold">
                            {SCHEDULE_LABELS[routine.schedule]}
                            {routine.schedule === 'weekly' &&
                            routine.daysOfWeek &&
                            routine.daysOfWeek.length > 0
                              ? ` (${routine.daysOfWeek.map((d) => WEEKDAY_SHORT[d]).join(', ')})`
                              : ''}
                          </span>
                          <span className="text-[var(--text-muted)]">
                            {item.sourceCollection} {item.referenceNumber}
                          </span>
                          {item.hasPrescribedMultiple ? (
                            <span className="px-2 py-0.5 rounded-full bg-[var(--bg-surface-alt)] text-[var(--text-secondary)]">
                              Prescribed: {item.prescribedCount}×
                            </span>
                          ) : item.hasPrescribedCount === false ? (
                            <span className="px-2 py-0.5 rounded-full bg-[var(--bg-surface-alt)] text-[var(--text-muted)]">
                              No fixed count prescribed
                            </span>
                          ) : null}
                          {hasPersonalGoal && (
                            <span className="px-2 py-0.5 rounded-full bg-[var(--accent-warm-soft)] text-[var(--text-primary)] font-semibold">
                              Personal goal: {routine.personalTargetCount}× (custom)
                            </span>
                          )}
                        </div>
                      </button>
                    </div>

                    <div className="h-1.5 rounded-full bg-[var(--bg-surface-alt)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--accent-primary)] transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    {/* Routine Controls: +1, Undo, Reorder, Schedule/Goal settings, Remove */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={count <= 0}
                          onClick={() => void handleTapAdhkar(item.id, -1)}
                          aria-label={`Undo one ${item.title}`}
                          className="w-8 h-8 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] flex items-center justify-center disabled:opacity-35 cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleTapAdhkar(item.id, 1)}
                          className="h-8 px-3 rounded-lg bg-[var(--accent-primary)] text-[var(--text-on-accent)] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" /> +1 ({count}/{effectiveTarget})
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => {
                            void reorderAdhkarRoutineItem(item.id, 'up').then(() =>
                              scheduleDebouncedSync()
                            );
                          }}
                          aria-label={`Move ${item.title} up`}
                          className="w-8 h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] flex items-center justify-center disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === displayedRoutineEntries.length - 1}
                          onClick={() => {
                            void reorderAdhkarRoutineItem(item.id, 'down').then(() =>
                              scheduleDebouncedSync()
                            );
                          }}
                          aria-label={`Move ${item.title} down`}
                          className="w-8 h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] flex items-center justify-center disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setEditingRoutineId(isEditing ? null : item.id)
                          }
                          aria-label={`Customize schedule and goal for ${item.title}`}
                          className={`h-8 px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${
                            isEditing
                              ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-secondary)]'
                          }`}
                        >
                          <Settings2 className="w-3.5 h-3.5" /> Customize
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleToggleRoutine(item.id)}
                          aria-label={`Remove ${item.title} from My Daily Adhkar`}
                          className="w-8 h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-muted)] hover:text-[var(--status-missed)] flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Inline Routine Schedule & Personal Repetition Goal Editor */}
                    {isEditing && (
                      <div className="rounded-2xl bg-[var(--bg-surface-alt)]/80 border border-[var(--border-subtle)] p-3.5 space-y-3 text-xs">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <label>
                            <span className="block font-semibold mb-1">Routine Schedule</span>
                            <select
                              value={routine.schedule}
                              onChange={(e) => {
                                const nextSchedule = e.target.value as AdhkarRoutineSchedule;
                                void updateAdhkarRoutineItem(item.id, {
                                  schedule: nextSchedule,
                                  daysOfWeek:
                                    nextSchedule === 'weekly' &&
                                    (!routine.daysOfWeek || routine.daysOfWeek.length === 0)
                                      ? [1, 4, 5]
                                      : routine.daysOfWeek,
                                }).then(() => scheduleDebouncedSync());
                              }}
                              className="journal-input !py-2"
                            >
                              <option value="daily">Every Day</option>
                              <option value="morning">Morning Routine</option>
                              <option value="evening">Evening Routine</option>
                              <option value="after-salah">After Salah</option>
                              <option value="weekly">Specific Days of Week</option>
                            </select>
                          </label>

                          <label>
                            <span className="block font-semibold mb-1">
                              Personal Repetition Goal (optional custom target)
                            </span>
                            <div className="flex items-center gap-2">
                              <input
                                type="number"
                                min={1}
                                max={10000}
                                value={routine.personalTargetCount ?? ''}
                                placeholder={`Default (${item.prescribedCount}×)`}
                                onChange={(e) => {
                                  const raw = e.target.value.trim();
                                  const parsed = raw === '' ? null : Math.max(1, Number(raw) || 1);
                                  void updateAdhkarRoutineItem(item.id, {
                                    personalTargetCount: parsed,
                                  }).then(() => scheduleDebouncedSync());
                                }}
                                className="journal-input !py-2"
                              />
                              {hasPersonalGoal && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    void updateAdhkarRoutineItem(item.id, {
                                      personalTargetCount: null,
                                    }).then(() => scheduleDebouncedSync());
                                  }}
                                  className="btn-ghost !min-h-[36px] !px-2.5 text-[11px] shrink-0"
                                >
                                  Reset
                                </button>
                              )}
                            </div>
                            <p className="text-[11px] text-[var(--text-muted)] mt-1">
                              {item.hasPrescribedMultiple
                                ? `Source prescribes ${item.prescribedCount}×. Any different number is clearly marked as your personal goal.`
                                : 'No fixed multiple is prescribed in the source; any custom count is marked as a personal goal.'}
                            </p>
                          </label>
                        </div>

                        {routine.schedule === 'weekly' && (
                          <div>
                            <span className="block font-semibold mb-1.5">Active Days</span>
                            <div className="flex flex-wrap gap-1.5">
                              {WEEKDAY_SHORT.map((label, dow) => {
                                const days = routine.daysOfWeek ?? [];
                                const selected = days.includes(dow);
                                return (
                                  <button
                                    key={label}
                                    type="button"
                                    onClick={() => {
                                      const next = selected
                                        ? days.filter((d) => d !== dow)
                                        : [...days, dow].sort((a, b) => a - b);
                                      void updateAdhkarRoutineItem(item.id, {
                                        daysOfWeek: next,
                                      }).then(() => scheduleDebouncedSync());
                                    }}
                                    className={`px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer ${
                                      selected
                                        ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] border-[var(--accent-primary)]'
                                        : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                                    }`}
                                  >
                                    {label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ======================================= */}
      {/* TAB 2: COMPLETE VERIFIED ADHKAR LIBRARY */}
      {/* ======================================= */}
      {section === 'library' && (
        <div className="space-y-4">
          {/* Search Bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search verified Adhkar & Duas by title, meaning, or source (e.g. Bukhari, Muslim, Quran)..."
              className="journal-input !pl-10"
            />
          </div>

          {/* Verified Category Pills (only populated categories!) */}
          {!searchQuery.trim() && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap gap-2">
                {populatedCategories.map((cat) => {
                  const prog = categoryProgress.get(cat.id) ?? { done: 0, total: 0 };
                  const active = selectedCategory === cat.id;
                  const allDone = prog.total > 0 && prog.done === prog.total;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat.id);
                        setSelectedSubcategory('all');
                      }}
                      className={`min-h-[38px] px-3 py-1.5 rounded-2xl text-xs font-semibold border inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] border-[var(--accent-primary)]'
                          : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      {cat.id === 'protection' && <Shield className="w-3.5 h-3.5" />}
                      <span>{cat.title}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-rounded ${
                          active
                            ? 'bg-white/20 text-white'
                            : allDone
                              ? 'bg-[var(--status-done-soft)] text-[var(--status-done)]'
                              : 'bg-[var(--bg-surface-alt)] text-[var(--text-muted)]'
                        }`}
                      >
                        {prog.done}/{prog.total}
                      </span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('favorites');
                    setSelectedSubcategory('all');
                  }}
                  className={`min-h-[38px] px-3 py-1.5 rounded-2xl text-xs font-semibold border inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    selectedCategory === 'favorites'
                      ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] border-[var(--accent-primary)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <Heart className="w-3.5 h-3.5" />
                  Favourites ({favSet.size})
                </button>
              </div>

              {/* Subcategories (e.g., Protection subcategories — only populated ones!) */}
              {currentCategoryMeta?.subcategories &&
                currentCategoryMeta.subcategories.length > 0 && (
                  <div className="journal-card-soft p-3 space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      {currentCategoryMeta.title} Subcategories
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedSubcategory('all')}
                        className={`min-h-[34px] px-3 py-1 rounded-xl text-xs font-semibold border cursor-pointer ${
                          selectedSubcategory === 'all'
                            ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] border-[var(--accent-primary)]'
                            : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                        }`}
                      >
                        All {currentCategoryMeta.title}
                      </button>
                      {currentCategoryMeta.subcategories.map((sub) => (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => setSelectedSubcategory(sub.id)}
                          className={`min-h-[34px] px-3 py-1 rounded-xl text-xs font-semibold border cursor-pointer ${
                            selectedSubcategory === sub.id
                              ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] border-[var(--accent-primary)]'
                              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                          }`}
                        >
                          {sub.title}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
            </div>
          )}

          {/* Spacious 2-Column Library Grid */}
          {displayedLibraryAdhkar.length === 0 ? (
            <div className="journal-card p-8 text-center space-y-2">
              <Heart className="w-7 h-7 text-[var(--accent-primary)] mx-auto opacity-60" />
              <p className="font-semibold">
                {searchQuery.trim()
                  ? 'No matching verified Adhkar found'
                  : 'No favourite Adhkar saved yet'}
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                {searchQuery.trim()
                  ? 'Try a different keyword or browse by category.'
                  : 'Tap the heart icon on any library entry to pin it to Favourites.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
              {displayedLibraryAdhkar.map((item) => {
                const routineEntry = routineMap.get(item.id);
                const effectiveTarget = Math.max(
                  1,
                  routineEntry?.personalTargetCount ?? item.prescribedCount
                );
                const count = todayLogByAdhkar.get(item.id) ?? 0;
                const completed = count >= effectiveTarget;
                const isFav = favSet.has(item.id);
                const inRoutine = Boolean(routineEntry);
                const pct = Math.min(100, Math.round((count / effectiveTarget) * 100));

                return (
                  <article
                    key={item.id}
                    className={`journal-card p-4 flex flex-col justify-between gap-3 transition-all hover:border-[var(--accent-primary)]/60 ${
                      completed
                        ? 'bg-[var(--status-done-soft)]/35 border-[var(--status-done)]/45'
                        : ''
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {/* Circular One-Tap Completion Control */}
                      <button
                        type="button"
                        onClick={() => void handleToggleAllAdhkar(item.id)}
                        aria-label={
                          completed
                            ? `Mark ${item.title} incomplete`
                            : `Mark ${item.title} completed`
                        }
                        aria-pressed={completed}
                        className={`w-11 h-11 rounded-full border-2 flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                          completed
                            ? 'bg-[var(--status-done)] border-[var(--status-done)] text-white'
                            : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-[var(--accent-primary)]'
                        }`}
                      >
                        {completed ? (
                          <Check className="w-5 h-5" />
                        ) : (
                          <span className="text-[11px] font-rounded font-bold">
                            {count}/{effectiveTarget}
                          </span>
                        )}
                      </button>

                      {/* Tappable Entry Body -> Opens Full Reading & Counter Sheet */}
                      <button
                        type="button"
                        aria-label={`Read and count ${item.title}`}
                        onClick={() => setActiveSheetId(item.id)}
                        className="flex-1 min-w-0 text-left space-y-1 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-semibold text-sm sm:text-base leading-snug">
                            {item.title}
                          </h3>
                          <ChevronRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                        </div>
                        <p
                          dir="rtl"
                          lang="ar"
                          className="font-arabic text-base sm:text-lg text-right line-clamp-2 text-[var(--text-primary)]"
                        >
                          {item.arabic}
                        </p>
                        <p className="text-xs italic text-[var(--text-muted)] line-clamp-1">
                          {item.transliteration}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                          &ldquo;{item.translation}&rdquo;
                        </p>
                      </button>
                    </div>

                    {/* Footer: Verified Source, Prescribed vs Personal Count, Favourite & Add to My Daily Adhkar */}
                    <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span className="text-[var(--accent-primary)] font-semibold">
                          {item.sourceCollection} {item.referenceNumber}
                        </span>
                        <span className="font-rounded text-[var(--text-muted)]">
                          {item.hasPrescribedMultiple
                            ? `Prescribed: ${item.prescribedCount}×`
                            : item.hasPrescribedCount === false
                              ? 'No fixed count'
                              : '1× per narration'}
                        </span>
                      </div>

                      <div className="h-1 rounded-full bg-[var(--bg-surface-alt)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[var(--accent-primary)] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleTapAdhkar(item.id, 1)}
                            className="h-8 px-2.5 rounded-xl bg-[var(--bg-surface-alt)] border border-[var(--border-strong)] text-xs font-semibold hover:border-[var(--accent-primary)] cursor-pointer inline-flex items-center gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" /> {count}/{effectiveTarget}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleToggleFavorite(item.id)}
                            aria-label={
                              isFav
                                ? `Remove ${item.title} from favourites`
                                : `Add ${item.title} to favourites`
                            }
                            aria-pressed={isFav}
                            className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${
                              isFav
                                ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                                : 'bg-[var(--bg-surface-alt)] border-[var(--border-subtle)] text-[var(--text-muted)]'
                            }`}
                          >
                            <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => void handleToggleRoutine(item.id)}
                          aria-pressed={inRoutine}
                          className={`h-8 px-3 rounded-xl text-xs font-semibold border inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                            inRoutine
                              ? 'bg-[var(--status-done-soft)] border-[var(--status-done)]/45 text-[var(--status-done)]'
                              : 'bg-[var(--bg-surface)] border-[var(--border-strong)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]'
                          }`}
                        >
                          {inRoutine ? (
                            <>
                              <BookmarkCheck className="w-3.5 h-3.5" /> In My Daily Adhkar
                            </>
                          ) : (
                            <>
                              <BookmarkPlus className="w-3.5 h-3.5" /> Add to My Daily Adhkar
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ======================================= */}
      {/* TAB 3: CUSTOM DHIKR & DIGITAL TASBIH    */}
      {/* ======================================= */}
      {section === 'custom' && (
        <div className="space-y-4">
          <div className="journal-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="inline-block text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[var(--accent-warm-soft)] text-[var(--text-primary)] mb-1">
                Personal Custom Dhikr
              </span>
              <h2 className="text-2xl font-bold leading-tight">My Custom Dhikr &amp; Tasbih</h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Targets here are personal user-defined goals, clearly separated from authenticated Quran and Hadith counts.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateForm((v) => !v)}
              className="btn-primary shrink-0"
            >
              <Plus className="w-4 h-4" /> New Custom Dhikr
            </button>
          </div>

          {showCreateForm && (
            <form onSubmit={handleCreateCustom} className="journal-card p-5 space-y-3.5">
              <h3 className="text-xl font-bold">Add Custom Dhikr</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="text-xs">
                  <span className="block font-medium mb-1">Dhikr Name *</span>
                  <input
                    type="text"
                    required
                    value={cName}
                    onChange={(e) => setCName(e.target.value)}
                    placeholder="e.g., Salawat or Istighfar"
                    className="journal-input"
                  />
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs">
                    <span className="block font-medium mb-1">Personal Target *</span>
                    <input
                      type="number"
                      min={1}
                      max={10000}
                      value={cTarget}
                      onChange={(e) => setCTarget(Math.max(1, Number(e.target.value) || 33))}
                      className="journal-input"
                    />
                  </label>
                  <label className="text-xs">
                    <span className="block font-medium mb-1">Reset Frequency</span>
                    <select
                      value={cFreq}
                      onChange={(e) => setCFreq(e.target.value as 'daily' | 'custom')}
                      className="journal-input"
                    >
                      <option value="daily">Daily</option>
                      <option value="custom">Custom / Ongoing</option>
                    </select>
                  </label>
                </div>
                <label className="text-xs">
                  <span className="block font-medium mb-1">Arabic Text (optional)</span>
                  <input
                    type="text"
                    dir="rtl"
                    value={cArabic}
                    onChange={(e) => setCArabic(e.target.value)}
                    placeholder="Optional Arabic"
                    className="journal-input font-arabic text-base"
                  />
                </label>
                <label className="text-xs">
                  <span className="block font-medium mb-1">Transliteration (optional)</span>
                  <input
                    type="text"
                    value={cTranslit}
                    onChange={(e) => setCTranslit(e.target.value)}
                    placeholder="Optional transliteration"
                    className="journal-input"
                  />
                </label>
              </div>
              <label className="text-xs block">
                <span className="block font-medium mb-1">Translation (optional)</span>
                <input
                  type="text"
                  value={cTrans}
                  onChange={(e) => setCTrans(e.target.value)}
                  placeholder="Optional translation"
                  className="journal-input"
                />
              </label>
              <div className="flex gap-2">
                <button type="submit" className="btn-primary">
                  Save Custom Dhikr
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="btn-ghost"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {customItems.length === 0 ? (
            <div className="journal-card p-8 text-center space-y-2">
              <Sparkles className="w-7 h-7 text-[var(--accent-primary)] mx-auto opacity-60" />
              <p className="font-semibold">No custom Dhikr counters yet</p>
              <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto">
                Tap &ldquo;New Custom Dhikr&rdquo; to create your own personal counter and open the Digital Tasbih.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {customItems.map((item) => {
                const count = customCountById.get(item.id) ?? 0;
                const done = count >= item.targetCount;
                return (
                  <article key={item.id} className="journal-card p-4 sm:p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[var(--bg-surface-alt)] text-[var(--text-muted)]">
                          Custom · {item.frequency === 'daily' ? 'Daily Target' : 'Ongoing'}
                        </span>
                        <h3 className="text-xl font-bold mt-1">{item.name}</h3>
                        {item.arabic && (
                          <p dir="rtl" className="font-arabic text-xl mt-1">
                            {item.arabic}
                          </p>
                        )}
                        {item.transliteration && (
                          <p className="text-xs italic text-[var(--text-secondary)]">
                            {item.transliteration}
                          </p>
                        )}
                        {item.translation && (
                          <p className="text-xs text-[var(--text-muted)] mt-0.5">
                            {item.translation}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          void deleteCustomDhikr(item.id).then(async () => {
                            await recordSyncDeletion('customDhikr', item.id);
                            scheduleDebouncedSync();
                            pushToast({ title: 'Custom Dhikr removed' });
                          });
                        }}
                        aria-label={`Delete ${item.name}`}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--status-missed)] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
                      <span
                        className={`font-rounded font-bold text-sm ${
                          done ? 'text-[var(--status-done)]' : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {count} / {item.targetCount}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={count <= 0}
                          onClick={() => void handleCustomTap(item.id, -1)}
                          aria-label={`Undo ${item.name}`}
                          className="w-9 h-9 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] flex items-center justify-center disabled:opacity-35 cursor-pointer"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleCustomTap(item.id, 1)}
                          className="btn-primary !min-h-[38px] !px-3.5 text-xs"
                        >
                          +1
                        </button>
                        <button
                          type="button"
                          onClick={() => setTasbihItem(item)}
                          className="btn-secondary !min-h-[38px] !px-3 text-xs"
                        >
                          Tasbih
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Expanded Adhkar Reading Sheet */}
      <AdhkarReadingSheet
        item={activeSheetItem}
        count={activeSheetItem ? todayLogByAdhkar.get(activeSheetItem.id) ?? 0 : 0}
        isFavorite={activeSheetItem ? favSet.has(activeSheetItem.id) : false}
        routineItem={activeSheetItem ? routineMap.get(activeSheetItem.id) ?? null : null}
        hasNext={activeSheetIndex >= 0 && activeSheetIndex < activeListForSheet.length - 1}
        onClose={() => setActiveSheetId(null)}
        onIncrement={() => {
          if (activeSheetItem) void handleTapAdhkar(activeSheetItem.id, 1);
        }}
        onUndo={() => {
          if (activeSheetItem) void handleTapAdhkar(activeSheetItem.id, -1);
        }}
        onToggleCompleteAll={() => {
          if (activeSheetItem) void handleToggleAllAdhkar(activeSheetItem.id);
        }}
        onToggleFavorite={() => {
          if (activeSheetItem) void handleToggleFavorite(activeSheetItem.id);
        }}
        onToggleRoutine={() => {
          if (activeSheetItem) void handleToggleRoutine(activeSheetItem.id);
        }}
        onNext={() => {
          if (activeSheetIndex >= 0 && activeSheetIndex < activeListForSheet.length - 1) {
            setActiveSheetId(activeListForSheet[activeSheetIndex + 1]!.id);
          }
        }}
      />

      {/* Digital Tasbih Focus Modal */}
      <AnimatePresence>
        {tasbihItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Digital Tasbih Counter"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="journal-card w-full max-w-md p-6 text-center space-y-5"
            >
              <div className="flex items-start justify-between gap-2 text-left">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
                    Personal Custom Tasbih
                  </p>
                  <h2 className="text-2xl font-bold">{tasbihItem.name}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setTasbihItem(null)}
                  aria-label="Close Digital Tasbih"
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-hover)] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {tasbihItem.arabic && (
                <p dir="rtl" className="font-arabic text-3xl text-[var(--text-primary)]">
                  {tasbihItem.arabic}
                </p>
              )}

              <button
                type="button"
                onClick={() => void handleCustomTap(tasbihItem.id, 1)}
                className="w-52 h-52 mx-auto rounded-full bg-[var(--accent-soft)] border-4 border-[var(--accent-primary)] flex flex-col items-center justify-center gap-1 active:scale-95 transition-transform cursor-pointer shadow-md"
              >
                <span className="font-rounded text-5xl font-bold text-[var(--accent-primary)]">
                  {customCountById.get(tasbihItem.id) ?? 0}
                </span>
                <span className="text-xs font-semibold text-[var(--text-secondary)]">
                  of {tasbihItem.targetCount}
                </span>
                <span className="text-[11px] text-[var(--text-muted)] mt-1">Tap anywhere</span>
              </button>

              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={(customCountById.get(tasbihItem.id) ?? 0) <= 0}
                  onClick={() => void handleCustomTap(tasbihItem.id, -1)}
                  className="btn-secondary !min-h-[40px] text-xs"
                >
                  <Minus className="w-4 h-4" /> Undo
                </button>
                <button
                  type="button"
                  onClick={() => void handleCustomTap(tasbihItem.id, 0, true)}
                  className="btn-ghost !min-h-[40px] text-xs"
                >
                  <RotateCcw className="w-4 h-4" /> Reset Session
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
