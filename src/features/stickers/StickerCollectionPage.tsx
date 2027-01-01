import React, { useMemo, useState } from 'react';
import { Award, Lock, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import { useJournalOverview } from '../../hooks/useJournalData';
import { StickerArtwork } from '../../components/artwork/StickerArtwork';
import { ThemeCornerMotif } from '../../components/artwork/ThemeDecorations';
import { formatShortDate } from '../../utils/dates';

type FilterTab = 'all' | 'unlocked' | 'locked';

export const StickerCollectionPage: React.FC = () => {
  const { profile, achievementProgress } = useJournalOverview();
  const [filter, setFilter] = useState<FilterTab>('all');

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
        case 'qaza-milestone':
        case 'chapter-completion':
          return enabledModules.qaza;
        case 'daily-consistency':
          return enabledModules.dailySalah;
        case 'adhkar-dhikr':
          return enabledModules.adhkar;
        case 'quran':
          return enabledModules.quran;
        case 'xp':
        default:
          return true;
      }
    });
  }, [achievementProgress, enabledModules]);

  const unlockedCount = useMemo(
    () => relevantAchievements.filter((a) => a.unlocked).length,
    [relevantAchievements]
  );

  const filtered = useMemo(() => {
    if (filter === 'unlocked') return relevantAchievements.filter((a) => a.unlocked);
    if (filter === 'locked') return relevantAchievements.filter((a) => !a.unlocked);
    return relevantAchievements;
  }, [relevantAchievements, filter]);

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
              Collectible Journal Album
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold mt-1 flex items-center gap-2.5">
              <Award className="w-7 h-7 text-[var(--accent-primary)]" />
              Sticker Collection
            </h1>
            <p className="text-sm text-[var(--text-secondary)] mt-1 max-w-xl">
              Celebrate gentle milestones with collectible digital stickers. Once a sticker is earned, it stays in your album forever.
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
      </section>

      {/* Filter Pills */}
      <div className="flex items-center gap-2">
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
            onClick={() => setFilter(tab.id)}
            className={`min-h-[40px] px-4 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
              filter === tab.id
                ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] border-[var(--accent-primary)]'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Sticker Album Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((item) => {
          const { definition, unlocked, unlockedAt, currentValue, targetValue, percent } =
            item;
          return (
            <motion.article
              key={definition.id}
              whileHover={{ y: -2 }}
              className={`journal-card p-5 flex flex-col justify-between gap-4 relative overflow-hidden ${
                unlocked ? '' : 'opacity-90'
              }`}
            >
              <div className="flex items-start gap-4">
                <div className="shrink-0 relative">
                  <StickerArtwork
                    id={definition.id}
                    unlocked={unlocked}
                    className="w-20 h-20"
                  />
                  {!unlocked && (
                    <span className="w-6 h-6 rounded-full bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--text-muted)] flex items-center justify-center absolute -bottom-1 -right-1">
                      <Lock className="w-3 h-3" />
                    </span>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h2 className="text-xl font-bold leading-tight">
                      {definition.title}
                    </h2>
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

              <div className="pt-3 border-t border-[var(--border-subtle)]">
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
    </div>
  );
};
