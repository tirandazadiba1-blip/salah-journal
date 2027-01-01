import React, { useMemo, useState } from 'react';
import {
  BookMarked,
  Check,
  ChevronRight,
  Heart,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ADHKAR_CATEGORIES,
  VERIFIED_ADHKAR,
  getAdhkarByCategory,
} from '../../data/verifiedAdhkar';
import type {
  AdhkarCategory,
  CustomDhikrItem,
  VerifiedAdhkarItem,
} from '../../domain/types';
import {
  useAdhkarFavorites,
  useAdhkarLogs,
  useCustomDhikrItems,
  useCustomDhikrLogs,
} from '../../hooks/useJournalData';
import {
  createCustomDhikr,
  deleteCustomDhikr,
  toggleAdhkarCompleteAll,
  toggleAdhkarFavorite,
  updateAdhkarCount,
  updateCustomDhikrCount,
} from '../../services/ibadahService';
import { scheduleDebouncedSync } from '../../services/syncManager';
import { useAppStore } from '../../state/useAppStore';
import { getTodayDateKey } from '../../utils/dates';
import { AdhkarReadingSheet } from './AdhkarReadingSheet';

type PageSection = 'adhkar' | 'custom';

export const AdhkarPage: React.FC = () => {
  const todayKey = getTodayDateKey();
  const adhkarLogs = useAdhkarLogs();
  const favorites = useAdhkarFavorites();
  const customItems = useCustomDhikrItems();
  const customLogs = useCustomDhikrLogs();
  const { enqueueCelebrations, pushToast } = useAppStore();

  const [section, setSection] = useState<PageSection>('adhkar');
  const [selectedCategory, setSelectedCategory] = useState<AdhkarCategory | 'favorites'>(
    'morning'
  );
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

  const favSet = useMemo(
    () => new Set(favorites.map((f) => f.adhkarId)),
    [favorites]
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

  const displayedAdhkar = useMemo(() => {
    if (selectedCategory === 'favorites') {
      return VERIFIED_ADHKAR.filter((a) => favSet.has(a.id));
    }
    return getAdhkarByCategory(selectedCategory);
  }, [selectedCategory, favSet]);

  const activeSheetIndex = useMemo(
    () => displayedAdhkar.findIndex((a) => a.id === activeSheetId),
    [displayedAdhkar, activeSheetId]
  );

  const activeSheetItem: VerifiedAdhkarItem | null =
    activeSheetIndex >= 0 ? displayedAdhkar[activeSheetIndex]! : null;

  const categoryProgress = useMemo(() => {
    const map = new Map<AdhkarCategory, { done: number; total: number }>();
    for (const cat of ADHKAR_CATEGORIES) {
      const items = getAdhkarByCategory(cat.id);
      const done = items.filter(
        (a) => (todayLogByAdhkar.get(a.id) ?? 0) >= a.prescribedCount
      ).length;
      map.set(cat.id, { done, total: items.length });
    }
    return map;
  }, [todayLogByAdhkar]);

  const handleTapAdhkar = async (adhkarId: string, delta: number) => {
    const res = await updateAdhkarCount(adhkarId, delta, todayKey);
    scheduleDebouncedSync();
    if (res.justCompletedCollection) {
      pushToast({
        title: 'Collection Completed! (+20 bonus XP)',
        description: 'MashaAllah — every verified Adhkar in this collection is done for today.',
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
        description: 'Every verified Adhkar in this collection is complete for today.',
      });
    }
    if (res.newlyUnlocked.length > 0) enqueueCelebrations(res.newlyUnlocked);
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

  const handleCustomTap = async (
    dhikrId: string,
    delta: number,
    reset = false
  ) => {
    const { newlyUnlocked } = await updateCustomDhikrCount(dhikrId, delta, {
      reset,
      todayKey,
    });
    scheduleDebouncedSync();
    if (newlyUnlocked.length > 0) enqueueCelebrations(newlyUnlocked);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold leading-tight flex items-center gap-2.5">
            <BookMarked className="w-7 h-7 text-[var(--accent-primary)] shrink-0" />
            Adhkar &amp; Dhikr
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Verified remembrances exclusively from <strong>Sahih al-Bukhari</strong> and{' '}
            <strong>Sahih Muslim</strong>. Tap the circle to check off, or tap any card to read and count.
          </p>
        </div>

        <div className="inline-flex rounded-2xl bg-[var(--bg-surface-alt)] p-1 border border-[var(--border-subtle)] self-start">
          <button
            type="button"
            onClick={() => setSection('adhkar')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              section === 'adhkar'
                ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] shadow-sm'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            Verified Adhkar
          </button>
          <button
            type="button"
            onClick={() => setSection('custom')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              section === 'custom'
                ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] shadow-sm'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            Custom Dhikr ({customItems.length})
          </button>
        </div>
      </div>

      {section === 'adhkar' ? (
        <>
          {/* Category Pills */}
          <div className="flex flex-wrap gap-2">
            {ADHKAR_CATEGORIES.map((cat) => {
              const prog = categoryProgress.get(cat.id) ?? { done: 0, total: 0 };
              const active = selectedCategory === cat.id;
              const allDone = prog.total > 0 && prog.done === prog.total;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`min-h-[40px] px-3.5 py-2 rounded-2xl text-xs font-semibold border inline-flex items-center gap-2 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] border-[var(--accent-primary)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                  }`}
                >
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
              onClick={() => setSelectedCategory('favorites')}
              className={`min-h-[40px] px-3.5 py-2 rounded-2xl text-xs font-semibold border inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                selectedCategory === 'favorites'
                  ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] border-[var(--accent-primary)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
              }`}
            >
              <Heart className="w-3.5 h-3.5" />
              Favourites ({favSet.size})
            </button>
          </div>

          {/* Spacious 2-Column Compact Adhkar Checklist on iPad / Desktop */}
          {displayedAdhkar.length === 0 ? (
            <div className="journal-card p-8 text-center space-y-2">
              <Heart className="w-7 h-7 text-[var(--accent-primary)] mx-auto opacity-60" />
              <p className="font-semibold">No favourite Adhkar saved yet</p>
              <p className="text-xs text-[var(--text-muted)]">
                Open any Adhkar card and tap the heart icon to pin it here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {displayedAdhkar.map((item) => {
                const count = todayLogByAdhkar.get(item.id) ?? 0;
                const completed = count >= item.prescribedCount;
                const isFav = favSet.has(item.id);
                const pct = Math.min(100, Math.round((count / item.prescribedCount) * 100));

                return (
                  <div
                    key={item.id}
                    className={`journal-card p-3.5 sm:p-4 flex items-center gap-3 transition-all hover:border-[var(--accent-primary)]/60 ${
                      completed ? 'bg-[var(--status-done-soft)]/35 border-[var(--status-done)]/45' : ''
                    }`}
                  >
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
                          {count}/{item.prescribedCount}
                        </span>
                      )}
                    </button>

                    {/* Tappable Entry Body -> Opens Expanded Adhkar Reading Sheet */}
                    <button
                      type="button"
                      aria-label={`Read and count ${item.title}`}
                      onClick={() => setActiveSheetId(item.id)}
                      className="flex-1 min-w-0 text-left space-y-1 cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-sm sm:text-base leading-snug truncate">
                          {item.title}
                        </p>
                        <div className="flex items-center gap-1 shrink-0">
                          {isFav && (
                            <Heart className="w-3.5 h-3.5 text-[var(--accent-primary)] fill-current" />
                          )}
                          <ChevronRight className="w-4 h-4 text-[var(--text-muted)]" />
                        </div>
                      </div>
                      <p
                        dir="rtl"
                        lang="ar"
                        className="font-arabic text-base text-right truncate text-[var(--text-secondary)]"
                      >
                        {item.arabic}
                      </p>
                      <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px]">
                        <span className="text-[var(--accent-primary)] font-medium">
                          {item.sourceCollection} {item.referenceNumber}
                        </span>
                        <span className="font-rounded font-semibold text-[var(--text-muted)]">
                          {count} / {item.prescribedCount}
                        </span>
                      </div>
                      <div className="h-1 rounded-full bg-[var(--bg-surface-alt)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[var(--accent-primary)] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        /* CUSTOM DHIKR & DIGITAL TASBIH */
        <div className="space-y-4">
          <div className="journal-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="inline-block text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[var(--accent-warm-soft)] text-[var(--text-primary)] mb-1">
                Personal Custom Dhikr
              </span>
              <h2 className="text-2xl font-bold leading-tight">My Custom Dhikr &amp; Tasbih</h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Targets here are personal user-defined goals, clearly separated from authenticated Hadith counts.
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
                        onClick={() => void deleteCustomDhikr(item.id)}
                        aria-label={`Delete ${item.name}`}
                        className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--status-missed)] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={count <= 0}
                          onClick={() => void handleCustomTap(item.id, -1)}
                          aria-label={`Undo ${item.name}`}
                          className="w-10 h-10 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] flex items-center justify-center disabled:opacity-35 cursor-pointer"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleCustomTap(item.id, 1)}
                          className={`btn-primary !min-h-[42px] font-rounded text-sm ${
                            done ? '!bg-[var(--status-done)]' : ''
                          }`}
                        >
                          +1 ({count}/{item.targetCount})
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setTasbihItem(item)}
                        className="btn-secondary !min-h-[40px] text-xs"
                      >
                        Open Tasbih
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Expanded Adhkar Reading Sheet / Dialog */}
      <AdhkarReadingSheet
        item={activeSheetItem}
        count={activeSheetItem ? todayLogByAdhkar.get(activeSheetItem.id) ?? 0 : 0}
        isFavorite={activeSheetItem ? favSet.has(activeSheetItem.id) : false}
        hasNext={
          activeSheetIndex >= 0 && activeSheetIndex < displayedAdhkar.length - 1
        }
        onClose={() => setActiveSheetId(null)}
        onIncrement={() =>
          activeSheetItem && void handleTapAdhkar(activeSheetItem.id, 1)
        }
        onUndo={() =>
          activeSheetItem && void handleTapAdhkar(activeSheetItem.id, -1)
        }
        onToggleCompleteAll={() =>
          activeSheetItem && void handleToggleAllAdhkar(activeSheetItem.id)
        }
        onToggleFavorite={() =>
          activeSheetItem && void toggleAdhkarFavorite(activeSheetItem.id)
        }
        onNext={() => {
          const next = displayedAdhkar[activeSheetIndex + 1];
          if (next) setActiveSheetId(next.id);
        }}
      />

      {/* Full-Focus Digital Tasbih Modal */}
      <AnimatePresence>
        {tasbihItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="tasbih-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setTasbihItem(null);
            }}
          >
            <motion.div
              initial={{ scale: 0.94, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.94, y: 12 }}
              className="journal-card w-full max-w-md p-6 text-center space-y-5"
            >
              <div className="flex items-start justify-between gap-2 text-left">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Personal Custom Tasbih
                  </span>
                  <h2 id="tasbih-title" className="text-2xl font-bold">
                    {tasbihItem.name}
                  </h2>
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
                <p dir="rtl" className="font-arabic text-2xl text-[var(--text-primary)]">
                  {tasbihItem.arabic}
                </p>
              )}

              <div className="flex justify-center py-2">
                <button
                  type="button"
                  onClick={() => void handleCustomTap(tasbihItem.id, 1)}
                  className="w-52 h-52 rounded-full bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] active:scale-95 text-[var(--text-on-accent)] shadow-lg flex flex-col items-center justify-center gap-1 transition-transform cursor-pointer select-none border-8 border-[var(--accent-soft)]"
                >
                  <span className="font-rounded text-5xl font-bold leading-none">
                    {customCountById.get(tasbihItem.id) ?? 0}
                  </span>
                  <span className="text-xs opacity-90">
                    of {tasbihItem.targetCount} target
                  </span>
                  <span className="text-[11px] opacity-75 mt-2">Tap to count</span>
                </button>
              </div>

              <div className="flex items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  disabled={(customCountById.get(tasbihItem.id) ?? 0) <= 0}
                  onClick={() => void handleCustomTap(tasbihItem.id, -1)}
                  className="btn-ghost"
                >
                  <Minus className="w-4 h-4" /> Undo
                </button>
                <button
                  type="button"
                  disabled={(customCountById.get(tasbihItem.id) ?? 0) <= 0}
                  onClick={() => void handleCustomTap(tasbihItem.id, 0, true)}
                  className="btn-ghost"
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
