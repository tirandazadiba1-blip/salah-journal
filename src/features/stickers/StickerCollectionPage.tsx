import React, { useMemo, useState } from 'react';
import { Award, Lock, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import { useJournalOverview } from '../../hooks/useJournalData';
import { StickerArtwork } from '../../components/artwork/StickerArtwork';
import { ThemeCornerMotif } from '../../components/artwork/ThemeDecorations';
import { ACHIEVEMENT_CATEGORIES } from '../../services/achievementEngine';
import type { AchievementCategory } from '../../domain/types';
import { formatShortDate } from '../../utils/dates';

type StatusFilter = 'all' | 'unlocked' | 'locked';

export const StickerCollectionPage: React.FC = () => {
  const { profile, achievementProgress } = useJournalOverview();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [selectedCategory, setSelectedCategory] = useState<AchievementCategory | 'all'>('all');

  const theme = profile?.theme ?? 'matcha';
  const enabledModules = profile?.enabledModules ?? {
    dailySalah: true,
    qaza: true,
    adhkar: true,
    quran: true,
  };

  // Show only achievement categories matching enabled modules (always preserving already-unlocked stickers!)
  const relevantAchievements = useMemo(() => {
    return achievementProgress.filter((a) => {
      if (a.unlocked) return true;
      switch (a.definition.category) {
        case 'daily-salah':
          return enabledModules.dailySalah;
        case 'qaza-journey':
          return enabledModules.qaza;
        case 'adhkar-dhikr':
          return enabledModules.adhkar;
        case 'quran-reading':
          return enabledModules.quran;
        case 'consistency':
          if (a.definition.id.startsWith('quran-')) return enabledModules.quran;
          return enabledModules.dailySalah;
        case 'personal-goals':
          if (a.definition.id.includes('qaza') || a.definition.id === 'monthly-milestone') {
            return enabledModules.qaza;
          }
          if (a.definition.id.includes('quran')) return enabledModules.quran;
          if (a.definition.id.includes('dhikr')) return enabledModules.adhkar;
          return true;
        case 'xp-milestones':
        default:
          return true;
      }
    });
  }, [achievementProgress, enabledModules]);

  const unlockedCount = useMemo(
    () => relevantAchievements.filter((a) => a.unlocked).length,
    [relevantAchievements]
  );

  // Closest locked sticker to unlock next
  const nextUpSticker = useMemo(() => {
    const locked = relevantAchievements.filter((a) => !a.unlocked);
    if (locked.length === 0) return null;
    return [...locked].sort((a, b) => b.percent - a.percent)[0]!;
  }, [relevantAchievements]);

  const visibleCategories = useMemo(() => {
    return ACHIEVEMENT_CATEGORIES.filter((cat) =>
      relevantAchievements.some((a) => a.definition.category === cat.id)
    );
  }, [relevantAchievements]);

  const filtered = useMemo(() => {
    return relevantAchievements.filter((a) => {
      if (selectedCategory !== 'all' && a.definition.category !== selectedCategory) {
        return false;
      }
      if (statusFilter === 'unlocked') return a.unlocked;
      if (statusFilter === 'locked') return !a.unlocked;
      return true;
    });
  }, [relevantAchievements, selectedCategory, statusFilter]);

  // Group by category when viewing All categories for a true collectible album feel
  const groupedByCategory = useMemo(() => {
    const categoriesToShow =
      selectedCategory === 'all'
        ? visibleCategories
        : visibleCategories.filter((c) => c.id === selectedCategory);

    return categoriesToShow
      .map((cat) => ({
        meta: cat,
        items: filtered.filter((a) => a.definition.category === cat.id),
        totalInCat: relevantAchievements.filter((a) => a.definition.category === cat.id).length,
        unlockedInCat: relevantAchievements.filter(
          (a) => a.definition.category === cat.id && a.unlocked
        ).length,
      }))
      .filter((g) => g.items.length > 0);
  }, [visibleCategories, selectedCategory, filtered, relevantAchievements]);

  return (
    <div className="space-y-6">
      {/* Album Header */}
      <section className="journal-card p-5 sm:p-7 relative overflow-hidden">
        <ThemeCornerMotif
          theme={theme}
          className="w-32 h-32 absolute -top-2 -right-2 opacity-65"
        />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent-primary)]">
              Collectible Journal Album · {relevantAchievements.length} Original Stickers
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold mt-1 flex items-center gap-2.5">
              <Award className="w-7 h-7 text-[var(--accent-primary)]" />
              Sticker Collection
            </h1>
            <p className="text-sm text-[var(--text-secondary)] mt-1 max-w-xl">
              Celebrate gentle habit milestones with collectible digital stickers. Once unlocked, a sticker stays in your album forever. Stickers and XP are strictly personal habit-tracking milestones — never a measure of divine reward.
            </p>
          </div>

          <div className="journal-card-soft px-4 py-3 text-center shrink-0">
            <p className="text-[11px] text-[var(--text-muted)] uppercase tracking-wider font-semibold">
              Collected
            </p>
            <p className="font-rounded text-2xl font-bold text-[var(--accent-primary)]">
              {unlockedCount} / {relevantAchievements.length}
            </p>
          </div>
        </div>

        {/* Next Sticker Progress Highlight */}
        {nextUpSticker && (
          <div className="relative z-10 mt-5 pt-4 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <StickerArtwork
                id={nextUpSticker.definition.id}
                unlocked={false}
                className="w-12 h-12 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
                  Next Sticker In Reach
                </p>
                <p className="font-bold text-sm truncate">
                  {nextUpSticker.definition.title} — {nextUpSticker.definition.requirementLabel}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <div className="flex-1 h-2 rounded-full bg-[var(--bg-surface-alt)] overflow-hidden max-w-xs">
                    <div
                      className="h-full rounded-full bg-[var(--accent-primary)] transition-all"
                      style={{ width: `${nextUpSticker.percent}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-rounded font-bold text-[var(--text-secondary)]">
                    {nextUpSticker.currentValue.toLocaleString()} /{' '}
                    {nextUpSticker.targetValue.toLocaleString()} ({nextUpSticker.percent}%)
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'all', label: `All Stickers (${relevantAchievements.length})` },
            { id: 'unlocked', label: `Unlocked (${unlockedCount})` },
            {
              id: 'locked',
              label: `In Progress (${relevantAchievements.length - unlockedCount})`,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id)}
            className={`min-h-[40px] px-4 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
              statusFilter === tab.id
                ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] border-[var(--accent-primary)]'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Category Filter Pills (7 Album Chapters) */}
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Sticker categories">
        <button
          type="button"
          role="tab"
          aria-selected={selectedCategory === 'all'}
          onClick={() => setSelectedCategory('all')}
          className={`min-h-[36px] px-3.5 rounded-2xl text-xs font-semibold border transition-colors cursor-pointer ${
            selectedCategory === 'all'
              ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] border-[var(--accent-primary)]'
              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
          }`}
        >
          All Categories ({visibleCategories.length})
        </button>
        {visibleCategories.map((cat) => {
          const catItems = relevantAchievements.filter((a) => a.definition.category === cat.id);
          const catUnlocked = catItems.filter((a) => a.unlocked).length;
          const active = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedCategory(cat.id)}
              className={`min-h-[36px] px-3.5 rounded-2xl text-xs font-semibold border inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                active
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] border-[var(--accent-primary)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
              }`}
            >
              <span>{cat.title}</span>
              <span className="text-[10px] font-rounded text-[var(--text-muted)]">
                {catUnlocked}/{catItems.length}
              </span>
            </button>
          );
        })}
      </div>

      {/* Grouped Sticker Album Sections */}
      {groupedByCategory.length === 0 ? (
        <div className="journal-card p-8 text-center space-y-1.5">
          <Award className="w-7 h-7 text-[var(--accent-primary)] mx-auto opacity-60" />
          <p className="font-semibold text-sm">No stickers match this filter yet</p>
          <p className="text-xs text-[var(--text-muted)]">
            Keep recording your daily Salah, Qaza, Adhkar, or Quran reading to unlock stickers naturally.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {groupedByCategory.map((group) => (
            <section key={group.meta.id} className="space-y-3.5">
              <div className="flex items-end justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
                <div>
                  <h2 className="text-2xl font-bold leading-tight">{group.meta.title}</h2>
                  <p className="text-xs text-[var(--text-muted)]">{group.meta.subtitle}</p>
                </div>
                <span className="text-xs font-rounded font-bold text-[var(--accent-primary)] shrink-0">
                  {group.unlockedInCat} / {group.totalInCat} unlocked
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {group.items.map((item) => {
                  const {
                    definition,
                    unlocked,
                    unlockedAt,
                    currentValue,
                    targetValue,
                    percent,
                  } = item;
                  return (
                    <motion.article
                      key={definition.id}
                      whileHover={{ y: -2 }}
                      className={`journal-card p-4 sm:p-5 flex flex-col justify-between gap-3.5 relative overflow-hidden ${
                        unlocked ? '' : 'opacity-90'
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <div className="shrink-0 relative">
                          <StickerArtwork
                            id={definition.id}
                            unlocked={unlocked}
                            className="w-18 h-18 sm:w-20 sm:h-20"
                          />
                          {!unlocked && (
                            <span className="w-6 h-6 rounded-full bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--text-muted)] flex items-center justify-center absolute -bottom-1 -right-1">
                              <Lock className="w-3 h-3" />
                            </span>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h3 className="text-lg font-bold leading-tight">
                              {definition.title}
                            </h3>
                            {unlocked && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[var(--status-done-soft)] text-[var(--status-done)]">
                                <Sparkles className="w-2.5 h-2.5" /> Unlocked
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                            {definition.description}
                          </p>
                          <p className="text-[11px] text-[var(--text-muted)] mt-1.5 font-medium">
                            {definition.requirementLabel}
                          </p>
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-[var(--border-subtle)]">
                        {unlocked ? (
                          <p className="text-xs text-[var(--status-done)] font-medium">
                            Earned on{' '}
                            {unlockedAt ? formatShortDate(unlockedAt.slice(0, 10)) : 'your journey'}
                          </p>
                        ) : (
                          <div className="space-y-1.5">
                            <div className="flex justify-between text-[11px] text-[var(--text-muted)]">
                              <span>
                                Progress: {currentValue.toLocaleString()} /{' '}
                                {targetValue.toLocaleString()}
                              </span>
                              <span className="font-rounded font-bold text-[var(--accent-primary)]">
                                {percent}%
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-[var(--bg-surface-alt)] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
                                style={{ width: `${percent}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
