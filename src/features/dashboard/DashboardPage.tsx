import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookMarked,
  BookOpen,
  BookOpenText,
  CalendarCheck2,
  Check,
  CheckCheck,
  ChevronRight,
  Clock,
  Heart,
  Minus,
  Plus,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getAdhkarByCategory, getAdhkarById } from '../../data/verifiedAdhkar';
import {
  PRAYER_LABELS,
  PRAYER_TYPES,
  createEmptyPrayerCounts,
  type AdhkarCategory,
  type DailyAdhkarRoutineItem,
  type DailyPrayerStatus,
  type PrayerCounts,
  type PrayerType,
  type SlotCode,
  type VerifiedAdhkarItem,
} from '../../domain/types';
import { XP_DISCLAIMER } from '../../domain/xpConfig';
import {
  useAdhkarFavorites,
  useBalanceSnapshots,
  useCustomDhikrItems,
  useJournalOverview,
  useMonthRecord,
} from '../../hooks/useJournalData';
import {
  addAdhkarToRoutine,
  isRoutineItemScheduledForDate,
  removeAdhkarFromRoutine,
  toggleAdhkarCompleteAll,
  toggleAdhkarFavorite,
  updateAdhkarCount,
  updateCustomDhikrCount,
} from '../../services/ibadahService';
import { AdhkarReadingSheet } from '../adhkar/AdhkarReadingSheet';
import {
  logQuickQaza,
  setDailyPrayerStatus,
  syncDailyTrackingAndReview,
  toggleMenstruationMode,
  undoSingleQazaToday,
  type UnresolvedDayItem,
} from '../../services/journalService';
import { formatDurationEstimate } from '../../services/goalEngine';
import { getDaySlotCodes, slotCodeToDailyStatus } from '../../services/monthSlots';
import { recordSyncDeletion, scheduleDebouncedSync } from '../../services/syncManager';
import { useAppStore } from '../../state/useAppStore';
import { THEMES } from '../../themes/themes';
import {
  formatReadableDate,
  formatShortDate,
  getDayOfDateKey,
  getMonthKeyFromDateKey,
  shiftDateKey,
} from '../../utils/dates';
import { StickerArtwork } from '../../components/artwork/StickerArtwork';
import { ThemeCornerMotif } from '../../components/artwork/ThemeDecorations';
import { DatePicker } from '../../components/ui/DatePickerInput';

type WorkspaceMode = 'today' | 'qaza' | 'adhkar';
type QuickAdhkarTab = 'routine' | 'morning' | 'evening' | 'after-salah' | 'general' | 'custom';

export const DashboardPage: React.FC = () => {
  const {
    profile,
    months,
    summary,
    activeGoal,
    transactions,
    adhkarLogs,
    adhkarRoutine,
    customDhikrLogs,
    quranSessions,
    quranSettings,
    quranStats,
    xpTransactions,
    totalXp,
    todayXp,
    levelProgress,
    activeMenstruation,
    achievementProgress,
    todayKey,
  } = useJournalOverview();
  const customDhikrItems = useCustomDhikrItems();
  const adhkarFavorites = useAdhkarFavorites();
  const snapshots = useBalanceSnapshots();
  const todayMonthRec = useMonthRecord(getMonthKeyFromDateKey(todayKey));
  const { enqueueCelebrations, pushToast } = useAppStore();

  const [mode, setMode] = useState<WorkspaceMode>('today');
  const [adhkarTab, setAdhkarTab] = useState<QuickAdhkarTab>('routine');
  const [openAdhkarId, setOpenAdhkarId] = useState<string | null>(null);
  const [reviewedDayKey, setReviewedDayKey] = useState<string>(todayKey);
  const [unresolvedDays, setUnresolvedDays] = useState<UnresolvedDayItem[]>([]);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [fullDayCelebration, setFullDayCelebration] = useState(false);

  const enabledModules = useMemo(
    () =>
      profile?.enabledModules ?? {
        dailySalah: true,
        qaza: true,
        adhkar: true,
        quran: true,
      },
    [profile?.enabledModules]
  );
  const exemptionTrackingEnabled = profile?.exemptionTrackingEnabled ?? true;

  const availableWorkspaceTabs = useMemo(() => {
    const tabs: Array<{ id: WorkspaceMode; label: string; icon: typeof CalendarCheck2 }> = [];
    if (enabledModules.dailySalah) tabs.push({ id: 'today', label: 'Today', icon: CalendarCheck2 });
    if (enabledModules.qaza) tabs.push({ id: 'qaza', label: 'Qaza', icon: Sparkles });
    if (enabledModules.adhkar) tabs.push({ id: 'adhkar', label: 'Adhkar', icon: BookMarked });
    return tabs;
  }, [enabledModules]);

  const effectiveMode: WorkspaceMode | null = useMemo(() => {
    if (availableWorkspaceTabs.length === 0) return null;
    if (availableWorkspaceTabs.some((t) => t.id === mode)) return mode;
    return availableWorkspaceTabs[0]!.id;
  }, [availableWorkspaceTabs, mode]);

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

  const routineMap = useMemo(
    () => new Map<string, DailyAdhkarRoutineItem>(adhkarRoutine.map((r) => [r.adhkarId, r])),
    [adhkarRoutine]
  );

  const dueRoutineItems = useMemo(
    () =>
      adhkarRoutine
        .filter((r) => isRoutineItemScheduledForDate(r, todayKey))
        .map((r) => getAdhkarById(r.adhkarId))
        .filter((item): item is VerifiedAdhkarItem => Boolean(item)),
    [adhkarRoutine, todayKey]
  );

  const favSet = useMemo(
    () => new Set(adhkarFavorites.map((f) => f.adhkarId)),
    [adhkarFavorites]
  );

  useEffect(() => {
    void syncDailyTrackingAndReview(todayKey).then((res) => {
      setUnresolvedDays(res.unresolvedPastDays);
    });
  }, [todayKey, months.length]);

  const theme = profile?.theme ?? 'matcha';
  const themeDef = THEMES[theme];

  const todayCodes = useMemo<Record<PrayerType, SlotCode>>(() => {
    if (!todayMonthRec) {
      return { fajr: 'p', dhuhr: 'p', asr: 'p', maghrib: 'p', isha: 'p' };
    }
    return getDaySlotCodes(todayMonthRec, getDayOfDateKey(todayKey));
  }, [todayMonthRec, todayKey]);

  const todayProgress = useMemo(() => {
    let completed = 0;
    let exempt = 0;
    for (const p of PRAYER_TYPES) {
      const s = slotCodeToDailyStatus(todayCodes[p]);
      if (s === 'completed') completed += 1;
      else if (s === 'exempt') exempt += 1;
    }
    const applicable = Math.max(0, 5 - exempt);
    const pct = applicable === 0 ? 100 : Math.round((completed / applicable) * 100);
    return { completed, applicable, exempt, pct };
  }, [todayCodes]);

  // Qaza completed today per prayer type
  const qazaTodayByPrayer = useMemo<PrayerCounts>(() => {
    const counts = createEmptyPrayerCounts();
    for (const tx of transactions) {
      if (tx.revertedAt || tx.dateKey !== todayKey) continue;
      for (const p of PRAYER_TYPES) {
        counts[p] += tx.counts[p];
      }
    }
    return counts;
  }, [transactions, todayKey]);

  const todaySnapshot = useMemo(
    () => snapshots.find((s) => s.dateKey === todayKey) ?? null,
    [snapshots, todayKey]
  );

  // Full prayer days recovered today (minimum completed across all 5 prayer types today OR tracked cleared dates)
  const fullDaysRecoveredToday = useMemo(() => {
    const minFiveToday = Math.min(
      qazaTodayByPrayer.fajr,
      qazaTodayByPrayer.dhuhr,
      qazaTodayByPrayer.asr,
      qazaTodayByPrayer.maghrib,
      qazaTodayByPrayer.isha
    );
    return Math.max(minFiveToday, todaySnapshot?.fullDaysRecoveredToday ?? 0);
  }, [qazaTodayByPrayer, todaySnapshot]);

  // Today Adhkar lookup
  const todayAdhkarCountMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const l of adhkarLogs) {
      if (l.dateKey === todayKey) map.set(l.adhkarId, l.count);
    }
    return map;
  }, [adhkarLogs, todayKey]);

  const customCountById = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of customDhikrItems) {
      const logId =
        item.frequency === 'daily' ? `${todayKey}__${item.id}` : `custom__${item.id}`;
      const match = customDhikrLogs.find((l) => l.id === logId);
      map.set(item.id, match?.count ?? 0);
    }
    return map;
  }, [customDhikrItems, customDhikrLogs, todayKey]);

  const todayAdhkarCompletedCards = useMemo(
    () => adhkarLogs.filter((l) => l.dateKey === todayKey && l.completed).length,
    [adhkarLogs, todayKey]
  );

  const quranMinutesToday = useMemo(() => {
    const secs = quranSessions
      .filter((s) => s.status === 'completed' && s.dateKey === todayKey)
      .reduce((acc, s) => acc + s.durationSeconds, 0);
    return Math.floor(secs / 60);
  }, [quranSessions, todayKey]);

  // Analytics datasets (100% real stored data!)
  const monthMap = useMemo(
    () => new Map(months.map((m) => [m.monthKey, m])),
    [months]
  );

  const weeklySalahConsistency = useMemo(() => {
    const shortDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const rows = [];
    for (let i = 6; i >= 0; i--) {
      const dk = shiftDateKey(todayKey, -i);
      const dObj = new Date(
        Number(dk.slice(0, 4)),
        Number(dk.slice(5, 7)) - 1,
        Number(dk.slice(8, 10)),
        12
      );
      const m = monthMap.get(getMonthKeyFromDateKey(dk));
      const codes = m ? getDaySlotCodes(m, getDayOfDateKey(dk)) : null;
      let done = 0;
      let exempt = 0;
      if (codes) {
        for (const p of PRAYER_TYPES) {
          if (codes[p] === 'd') done += 1;
          else if (codes[p] === 'x') exempt += 1;
        }
      }
      rows.push({
        label: shortDays[dObj.getDay()] ?? '',
        dateKey: dk,
        done,
        exempt,
        applicable: Math.max(0, 5 - exempt),
      });
    }
    return rows;
  }, [todayKey, monthMap]);

  const remainingDaysTrendData = useMemo(
    () =>
      snapshots.slice(-30).map((s) => ({
        date: s.dateKey.slice(5),
        remainingDays: s.remainingFullDays,
        remainingPrayers: s.outstandingTotal,
      })),
    [snapshots]
  );

  const weeklyXpData = useMemo(() => {
    const byDate = new Map<string, number>();
    for (const tx of xpTransactions) {
      byDate.set(tx.dateKey, (byDate.get(tx.dateKey) ?? 0) + tx.amount);
    }
    const rows = [];
    for (let i = 6; i >= 0; i--) {
      const dk = shiftDateKey(todayKey, -i);
      rows.push({ day: dk.slice(5), xp: byDate.get(dk) ?? 0 });
    }
    return rows;
  }, [xpTransactions, todayKey]);

  const unlockedStickers = useMemo(
    () => relevantAchievements.filter((a) => a.unlocked).slice(-4).reverse(),
    [relevantAchievements]
  );

  const nextSticker = useMemo(
    () =>
      relevantAchievements
        .filter((a) => !a.unlocked)
        .sort((a, b) => b.percent - a.percent)[0] ?? null,
    [relevantAchievements]
  );

  // Handlers
  const triggerFullDayCelebration = () => {
    setFullDayCelebration(true);
    setTimeout(() => setFullDayCelebration(false), 2600);
  };

  const handleSetTodayPrayer = async (
    prayer: PrayerType,
    status: DailyPrayerStatus
  ) => {
    const { newlyUnlocked } = await setDailyPrayerStatus(todayKey, prayer, status, todayKey);
    scheduleDebouncedSync();
    if (newlyUnlocked.length > 0) enqueueCelebrations(newlyUnlocked);
    if (status === 'missed') {
      pushToast({
        title: `${PRAYER_LABELS[prayer]} marked missed`,
        description: 'Added to your Qaza countdown automatically.',
      });
    }
  };

  const handleToggleMenstruation = async () => {
    const next = !Boolean(activeMenstruation);
    const { newlyUnlocked } = await toggleMenstruationMode(next, todayKey);
    scheduleDebouncedSync();
    if (newlyUnlocked.length > 0) enqueueCelebrations(newlyUnlocked);
    pushToast({
      title: next ? 'Menstruation mode active' : 'Menstruation mode turned off',
      description: next
        ? 'Remaining prayers marked exempt (+5 check-in XP).'
        : 'Exemption ended cleanly.',
    });
  };

  const handleQuickLogOne = async (prayer: PrayerType) => {
    if (summary.outstandingByPrayer[prayer] <= 0 || busyKey) return;
    setBusyKey(prayer);
    try {
      const prevDays = summary.remainingFullDays;
      const counts = createEmptyPrayerCounts();
      counts[prayer] = 1;
      const { newlyUnlocked } = await logQuickQaza(counts, { todayKey });
      scheduleDebouncedSync();
      // Check if this tap just completed a full prayer day!
      const minAfter =
        Math.min(
          qazaTodayByPrayer.fajr + (prayer === 'fajr' ? 1 : 0),
          qazaTodayByPrayer.dhuhr + (prayer === 'dhuhr' ? 1 : 0),
          qazaTodayByPrayer.asr + (prayer === 'asr' ? 1 : 0),
          qazaTodayByPrayer.maghrib + (prayer === 'maghrib' ? 1 : 0),
          qazaTodayByPrayer.isha + (prayer === 'isha' ? 1 : 0)
        ) > fullDaysRecoveredToday;
      if (minAfter || (prevDays > 0 && summary.totalOutstanding === 1)) {
        triggerFullDayCelebration();
      }
      if (newlyUnlocked.length > 0) enqueueCelebrations(newlyUnlocked);
    } finally {
      setBusyKey(null);
    }
  };

  const handleQuickUndoOne = async (prayer: PrayerType) => {
    if (qazaTodayByPrayer[prayer] <= 0 || busyKey) return;
    setBusyKey(`undo-${prayer}`);
    try {
      await undoSingleQazaToday(prayer, todayKey);
      scheduleDebouncedSync();
    } finally {
      setBusyKey(null);
    }
  };

  const handleLogAllFive = async () => {
    if (summary.totalOutstanding <= 0 || busyKey) return;
    setBusyKey('all-five');
    try {
      const counts = createEmptyPrayerCounts();
      for (const p of PRAYER_TYPES) {
        counts[p] = summary.outstandingByPrayer[p] > 0 ? 1 : 0;
      }
      const { appliedCounts, newlyUnlocked } = await logQuickQaza(counts, {
        todayKey,
        note: 'Full Qaza day logged',
      });
      scheduleDebouncedSync();
      const total =
        appliedCounts.fajr +
        appliedCounts.dhuhr +
        appliedCounts.asr +
        appliedCounts.maghrib +
        appliedCounts.isha;
      if (total > 0) {
        triggerFullDayCelebration();
        pushToast({
          title: `Full Qaza day recorded (+${total} prayers)`,
          description: 'Historical calendar dots and countdown updated.',
        });
      }
      if (newlyUnlocked.length > 0) enqueueCelebrations(newlyUnlocked);
    } finally {
      setBusyKey(null);
    }
  };

  const handleQuickAdhkarTap = async (adhkarId: string, delta: number) => {
    const res = await updateAdhkarCount(adhkarId, delta, todayKey);
    scheduleDebouncedSync();
    if (res.justCompletedCollection) {
      pushToast({
        title: 'Adhkar Collection Complete (+20 XP)',
        description: 'MashaAllah — every verified Adhkar in this collection is done today.',
      });
    }
    if (res.newlyUnlocked.length > 0) enqueueCelebrations(res.newlyUnlocked);
  };

  const handleToggleAdhkarAll = async (adhkarId: string) => {
    const res = await toggleAdhkarCompleteAll(adhkarId, todayKey);
    scheduleDebouncedSync();
    if (res.justCompletedCollection) {
      pushToast({
        title: 'Adhkar Collection Complete (+20 XP)',
        description: 'Every verified Adhkar in this collection is done today.',
      });
    }
    if (res.newlyUnlocked.length > 0) enqueueCelebrations(res.newlyUnlocked);
  };

  const handleQuickCustomTap = async (dhikrId: string, delta: number) => {
    const res = await updateCustomDhikrCount(dhikrId, delta, { todayKey });
    scheduleDebouncedSync();
    if (res.newlyUnlocked.length > 0) enqueueCelebrations(res.newlyUnlocked);
  };

  const handleToggleRoutine = async (adhkarId: string) => {
    if (routineMap.has(adhkarId)) {
      await removeAdhkarFromRoutine(adhkarId);
      await recordSyncDeletion('adhkarRoutine', adhkarId);
      scheduleDebouncedSync();
      pushToast({ title: 'Removed from My Daily Adhkar' });
    } else {
      const res = await addAdhkarToRoutine(adhkarId, { todayKey });
      scheduleDebouncedSync();
      if (res.newlyUnlocked.length > 0) enqueueCelebrations(res.newlyUnlocked);
      pushToast({ title: 'Added to My Daily Adhkar' });
    }
  };

  const quickAdhkarItems = useMemo(() => {
    if (adhkarTab === 'custom') return [];
    if (adhkarTab === 'routine') return dueRoutineItems;
    return getAdhkarByCategory(adhkarTab as AdhkarCategory);
  }, [adhkarTab, dueRoutineItems]);

  const openAdhkarIdx = useMemo(
    () => quickAdhkarItems.findIndex((a) => a.id === openAdhkarId),
    [quickAdhkarItems, openAdhkarId]
  );
  const openAdhkarItem =
    openAdhkarIdx >= 0 ? quickAdhkarItems[openAdhkarIdx]! : null;

  const qazaTodayTotal =
    qazaTodayByPrayer.fajr +
    qazaTodayByPrayer.dhuhr +
    qazaTodayByPrayer.asr +
    qazaTodayByPrayer.maghrib +
    qazaTodayByPrayer.isha;

  const customDailyTargetsTotal = useMemo(
    () => customDhikrItems.filter((c) => c.frequency === 'daily').length,
    [customDhikrItems]
  );
  const customDailyCompleted = useMemo(
    () =>
      customDhikrItems.filter(
        (c) =>
          c.frequency === 'daily' &&
          (customCountById.get(c.id) ?? 0) >= c.targetCount
      ).length,
    [customDhikrItems, customCountById]
  );

  // Reviewed day breakdown for the interactive 7-day history selector
  const reviewedDayStats = useMemo(() => {
    const m = monthMap.get(getMonthKeyFromDateKey(reviewedDayKey));
    const codes = m ? getDaySlotCodes(m, getDayOfDateKey(reviewedDayKey)) : null;
    let salahDone = 0;
    let salahExempt = 0;
    if (codes) {
      for (const p of PRAYER_TYPES) {
        if (codes[p] === 'd') salahDone += 1;
        else if (codes[p] === 'x') salahExempt += 1;
      }
    }
    const qazaDay = transactions
      .filter((t) => !t.revertedAt && t.dateKey === reviewedDayKey)
      .reduce((acc, t) => acc + t.totalCount, 0);
    const adhkarDay = adhkarLogs.filter(
      (l) => l.dateKey === reviewedDayKey && l.completed
    ).length;
    const quranMinsDay = Math.floor(
      quranSessions
        .filter((s) => s.status === 'completed' && s.dateKey === reviewedDayKey)
        .reduce((acc, s) => acc + s.durationSeconds, 0) / 60
    );
    return {
      salahDone,
      salahApplicable: Math.max(0, 5 - salahExempt),
      qazaDay,
      adhkarDay,
      quranMinsDay,
    };
  }, [reviewedDayKey, monthMap, transactions, adhkarLogs, quranSessions]);

  return (
    <div className="space-y-5">
      {/* 1. PERSONALIZED GREETING */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent-primary)]">
            {formatReadableDate(todayKey)}
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold mt-0.5 leading-tight">
            Assalamu Alaikum, {profile?.name ?? 'Friend'}
          </h1>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="px-3 py-1.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)] font-semibold">
            Lvl {levelProgress.currentLevel.level} · {levelProgress.currentLevel.name} ({totalXp.toLocaleString()} XP)
          </span>
        </div>
      </header>

      {/* 2. MAIN HERO: Qaza Countdown (when Qaza enabled) OR Daily Activity Progress (when Qaza disabled) */}
      {enabledModules.qaza ? (
        <section
          aria-label="Main Qaza Countdown"
          className="journal-card p-5 sm:p-7 relative overflow-hidden border-[var(--accent-primary)]/35"
        >
          <ThemeCornerMotif
            theme={theme}
            className="w-32 h-32 sm:w-44 sm:h-44 absolute -top-3 -right-3 opacity-25 sm:opacity-65"
          />

          <div className="relative z-10 space-y-4">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent-primary)]">
                  Main Qaza Countdown
                </p>
                <div className="flex items-baseline gap-3 flex-wrap mt-1">
                  <motion.span
                    key={summary.remainingFullDays}
                    initial={{ scale: 0.96, opacity: 0.7 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="font-rounded text-5xl sm:text-7xl font-bold tracking-tight text-[var(--text-primary)] leading-none"
                  >
                    {summary.remainingFullDays.toLocaleString()}
                  </motion.span>
                  <span className="font-journal text-2xl sm:text-3xl font-semibold text-[var(--text-secondary)]">
                    prayer day{summary.remainingFullDays === 1 ? '' : 's'} remaining
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-xs sm:text-sm text-[var(--text-secondary)]">
                  <span>
                    <strong className="font-rounded text-[var(--text-primary)]">
                      {summary.totalOutstanding.toLocaleString()}
                    </strong>{' '}
                    individual Qaza prayers remaining
                  </span>
                  {summary.partialProgressPrayers > 0 && (
                    <span className="text-[var(--accent-primary)] font-medium">
                      · {summary.partialProgressPrayers.toLocaleString()} partial prayer
                      {summary.partialProgressPrayers === 1 ? '' : 's'} cleared on open days
                    </span>
                  )}
                </div>
              </div>

              {/* Full Prayer Days Recovered Today Badge */}
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="journal-card-soft px-4 py-2.5 text-center min-w-[140px]">
                  <p className="text-[11px] text-[var(--text-muted)]">Full Days Recovered Today</p>
                  <p className="font-rounded text-2xl font-bold text-[var(--status-done)]">
                    {fullDaysRecoveredToday}
                  </p>
                </div>
                <Link to="/qaza" className="btn-secondary !min-h-[44px] text-xs">
                  <BookOpen className="w-4 h-4" /> Qaza Calendar
                </Link>
              </div>
            </div>

            {/* Gentle Full-Day Recovered Celebration Banner */}
            <AnimatePresence>
              {fullDayCelebration && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="rounded-2xl bg-[var(--status-done-soft)] border border-[var(--status-done)]/40 px-4 py-2.5 flex items-center gap-2 text-xs sm:text-sm font-semibold text-[var(--status-done)]"
                >
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>Alhamdulillah! You just cleared a full Qaza prayer day.</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* 5 Prayer-Specific Remaining Balances */}
            <div className="grid grid-cols-5 gap-2 pt-2 border-t border-[var(--border-subtle)]">
              {PRAYER_TYPES.map((p) => (
                <div
                  key={p}
                  className="rounded-xl bg-[var(--bg-surface-alt)]/80 py-2 px-1.5 text-center"
                >
                  <p className="text-[10px] sm:text-xs font-medium text-[var(--text-muted)]">
                    {PRAYER_LABELS[p]}
                  </p>
                  <p className="font-rounded font-bold text-sm sm:text-lg text-[var(--text-primary)] mt-0.5">
                    {summary.outstandingByPrayer[p].toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : (
        (() => {
          const heroPcts: number[] = [];
          if (enabledModules.dailySalah) heroPcts.push(todayProgress.pct);
          if (enabledModules.adhkar) {
            const adhkarTarget = 7 + customDailyTargetsTotal;
            heroPcts.push(
              Math.min(
                100,
                Math.round(
                  ((todayAdhkarCompletedCards + customDailyCompleted) / Math.max(1, adhkarTarget)) *
                    100
                )
              )
            );
          }
          if (enabledModules.quran) {
            heroPcts.push(
              Math.min(
                100,
                Math.round((quranStats.ayahsReadToday / Math.max(1, quranSettings.dailyAyahGoal)) * 100)
              )
            );
          }
          const combinedDailyPct =
            heroPcts.length === 0
              ? 0
              : Math.round(heroPcts.reduce((a, b) => a + b, 0) / heroPcts.length);

          return (
            <section
              aria-label="Daily Activity Progress"
              className="journal-card p-5 sm:p-7 relative overflow-hidden border-[var(--accent-primary)]/35"
            >
              <ThemeCornerMotif
                theme={theme}
                className="w-32 h-32 sm:w-44 sm:h-44 absolute -top-3 -right-3 opacity-25 sm:opacity-65"
              />
              <div className="relative z-10 space-y-4">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent-primary)]">
                      Daily Activity Progress
                    </p>
                    <div className="flex items-baseline gap-3 flex-wrap mt-1">
                      <span className="font-rounded text-5xl sm:text-6xl font-bold tracking-tight text-[var(--text-primary)] leading-none">
                        {combinedDailyPct}%
                      </span>
                      <span className="font-journal text-2xl sm:text-3xl font-semibold text-[var(--text-secondary)]">
                        of today&apos;s goals completed
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {enabledModules.quran && (
                      <Link to="/quran" className="btn-secondary !min-h-[42px] text-xs">
                        <BookOpenText className="w-4 h-4" /> Continue Quran
                      </Link>
                    )}
                    <Link to="/settings" className="btn-ghost !min-h-[42px] text-xs">
                      Manage Features
                    </Link>
                  </div>
                </div>
                <div className="h-2.5 rounded-full bg-[var(--bg-surface-alt)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
                    style={{ width: `${combinedDailyPct}%` }}
                  />
                </div>
              </div>
            </section>
          );
        })()
      )}

      {/* 3. DAILY ACTIVITY & GOALS SUMMARY (Always visible regardless of selected toggle) */}
      <section
        aria-label="Daily Activity and Goals"
        className="journal-card p-4 sm:p-5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold leading-tight">
              Daily Activity &amp; Goals
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Today&apos;s progress across Salah, Qaza, Adhkar, and Quran
            </p>
          </div>
          {enabledModules.qaza && (
            <Link
              to="/qaza?tab=goals"
              className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
            >
              {activeGoal.isComplete
                ? 'Qaza Complete'
                : `Est: ${formatDurationEstimate(activeGoal.estimatedYears, activeGoal.estimatedMonths, activeGoal.estimatedDays, activeGoal.estimatedRemainingDays)} (${activeGoal.estimatedCompletionDate ? formatShortDate(activeGoal.estimatedCompletionDate) : '—'})`} →
            </Link>
          )}
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          {[
            enabledModules.dailySalah
              ? {
                  label: 'Salah',
                  done: todayProgress.completed,
                  target: todayProgress.applicable,
                  sublabel:
                    todayProgress.applicable === 0
                      ? 'Exempt day'
                      : todayProgress.completed >= todayProgress.applicable
                        ? 'All done today'
                        : `${todayProgress.applicable - todayProgress.completed} remaining`,
                  to: '/salah',
                }
              : null,
            enabledModules.qaza
              ? {
                  label: 'Qaza',
                  done: qazaTodayTotal,
                  target: activeGoal.dailyExtraTarget,
                  sublabel:
                    activeGoal.dailyExtraTarget <= 0
                      ? 'Goal complete'
                      : qazaTodayTotal >= activeGoal.dailyExtraTarget
                        ? 'Daily target met'
                        : `${activeGoal.dailyExtraTarget - qazaTodayTotal} prayers left`,
                  to: '/qaza',
                }
              : null,
            enabledModules.adhkar
              ? {
                  label: 'Adhkar',
                  done: todayAdhkarCompletedCards + customDailyCompleted,
                  target: 7 + customDailyTargetsTotal,
                  sublabel:
                    todayAdhkarCompletedCards + customDailyCompleted >=
                    7 + customDailyTargetsTotal
                      ? 'Daily goal met'
                      : `${7 + customDailyTargetsTotal - (todayAdhkarCompletedCards + customDailyCompleted)} remaining`,
                  to: '/adhkar',
                }
              : null,
            enabledModules.quran
              ? {
                  label: 'Quran',
                  done: quranStats.ayahsReadToday,
                  target: quranSettings.dailyAyahGoal,
                  sublabel: `${quranMinutesToday}m · ${quranStats.currentStreak}d streak · ${quranStats.completionPercent}%`,
                  to: '/quran',
                }
              : null,
          ]
            .filter((x): x is NonNullable<typeof x> => x !== null)
            .map((g) => {
            const pct =
              g.target <= 0
                ? g.label === 'Salah' || g.label === 'Qaza'
                  ? 100
                  : 0
                : Math.min(100, Math.round((g.done / g.target) * 100));
            return (
              <Link
                key={g.label}
                to={g.to}
                className="journal-card-soft p-3 space-y-1.5 hover:border-[var(--accent-primary)] transition-colors"
              >
                <div className="flex items-center justify-between text-xs gap-1">
                  <span className="font-semibold text-[var(--text-primary)]">{g.label}</span>
                  <span className="font-rounded font-bold text-[var(--accent-primary)]">
                    {g.target > 0 ? `${g.done}/${g.target}` : 'Done'}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-[var(--bg-surface)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="text-[10px] text-[var(--text-muted)] truncate">{g.sublabel}</p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Unresolved Past Days Alert */}
      {enabledModules.dailySalah && unresolvedDays.length > 0 && (
        <Link
          to="/salah"
          className="journal-card px-4 py-3 flex items-center justify-between gap-3 hover:border-[var(--accent-primary)] transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-4 h-4 text-[var(--accent-warm)] shrink-0" />
            <span className="text-xs sm:text-sm font-medium">
              {unresolvedDays.length} earlier day{unresolvedDays.length === 1 ? '' : 's'} awaiting end-of-day review
            </span>
          </div>
          <ArrowRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
        </Link>
      )}

      {/* 4. SEGMENTED WORKSPACE TOGGLE (Only enabled tabs shown!) */}
      {availableWorkspaceTabs.length > 1 && (
        <div
          role="tablist"
          aria-label="Daily Ibadah Workspace Mode"
          className="journal-card p-1.5 grid gap-1.5"
          style={{
            gridTemplateColumns: `repeat(${availableWorkspaceTabs.length}, minmax(0, 1fr))`,
          }}
        >
          {availableWorkspaceTabs.map((tab) => {
            const Icon = tab.icon;
            const active = effectiveMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMode(tab.id)}
                className={`min-h-[46px] rounded-2xl text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  active
                    ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] shadow-sm'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* 5. SELECTED ACTIVITY CONTROLS */}
      <section className="journal-card p-4 sm:p-6">
        {effectiveMode === null && enabledModules.quran && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold leading-tight">Continue Quran Reading</h2>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                Today: <strong>{quranStats.ayahsReadToday} / {quranSettings.dailyAyahGoal} Ayahs</strong> ·{' '}
                {quranStats.currentStreak}-day streak · {quranStats.completionPercent}% complete
              </p>
            </div>
            <Link to="/quran" className="btn-primary">
              <BookOpenText className="w-4 h-4" /> Open Quran Reader
            </Link>
          </div>
        )}

        {/* === TODAY MODE === */}
        {effectiveMode === 'today' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold leading-tight">Today&apos;s Obligatory Salah</h2>
                <p className="text-xs text-[var(--text-muted)]">
                  {todayProgress.applicable === 0
                    ? 'Exempt day (Menstruation mode active)'
                    : `${todayProgress.completed} of ${todayProgress.applicable} completed (${todayProgress.pct}%)`}
                </p>
              </div>

              {/* Single Menstruation Toggle — shown ONLY when exemption tracking is enabled! */}
              {exemptionTrackingEnabled && (
                <button
                  type="button"
                  role="switch"
                  aria-checked={Boolean(activeMenstruation)}
                  onClick={handleToggleMenstruation}
                  className={`min-h-[42px] px-3.5 py-2 rounded-2xl text-xs font-semibold inline-flex items-center gap-2 border transition-colors cursor-pointer ${
                    activeMenstruation
                      ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] border-[var(--accent-primary)]'
                      : 'bg-[var(--bg-surface-alt)] text-[var(--text-secondary)] border-[var(--border-strong)] hover:border-[var(--accent-primary)]'
                  }`}
                >
                  <Heart className="w-4 h-4" />
                  <span>Menstruation: {activeMenstruation ? 'On' : 'Off'}</span>
                </button>
              )}
            </div>

            <div className="h-2 rounded-full bg-[var(--bg-surface-alt)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
                style={{ width: `${todayProgress.pct}%` }}
              />
            </div>

            <div className="space-y-2">
              {PRAYER_TYPES.map((prayer) => {
                const status = slotCodeToDailyStatus(todayCodes[prayer]);
                return (
                  <div
                    key={prayer}
                    className={`rounded-2xl border px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                      status === 'completed'
                        ? 'bg-[var(--status-done-soft)]/55 border-[var(--status-done)]/40'
                        : status === 'missed'
                          ? 'bg-[var(--status-missed-soft)]/50 border-[var(--status-missed)]/40'
                          : status === 'exempt'
                            ? 'bg-[var(--status-exempt-soft)]/55 border-[var(--status-exempt)]/40'
                            : 'bg-[var(--bg-surface-alt)]/45 border-[var(--border-subtle)]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          void handleSetTodayPrayer(
                            prayer,
                            status === 'completed' ? 'pending' : 'completed'
                          )
                        }
                        aria-label={`Toggle ${PRAYER_LABELS[prayer]} completed`}
                        className={`w-10 h-10 rounded-xl flex items-center justify-center border shrink-0 cursor-pointer ${
                          status === 'completed'
                            ? 'bg-[var(--status-done)] text-white border-[var(--status-done)]'
                            : 'bg-[var(--bg-surface)] text-[var(--text-muted)] border-[var(--border-strong)]'
                        }`}
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <div>
                        <p className="font-semibold text-sm sm:text-base">{PRAYER_LABELS[prayer]}</p>
                        <p className="text-[11px] capitalize text-[var(--text-muted)]">{status}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 sm:flex sm:items-center">
                      {(
                        [
                          { id: 'pending', label: 'Pending', icon: Clock },
                          { id: 'completed', label: 'Done', icon: Check },
                          { id: 'missed', label: 'Missed', icon: XCircle },
                        ] as const
                      ).map((opt) => {
                        const Icon = opt.icon;
                        const active = status === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => void handleSetTodayPrayer(prayer, opt.id)}
                            aria-pressed={active}
                            className={`min-h-[38px] px-2.5 py-1 rounded-xl text-xs font-medium flex items-center justify-center gap-1 border cursor-pointer ${
                              active
                                ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] border-[var(--accent-primary)]'
                                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* === QAZA MODE === */}
        {effectiveMode === 'qaza' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold leading-tight">Quick Log Qaza</h2>
                <p className="text-xs text-[var(--text-muted)]">
                  One tap logs a Qaza prayer immediately and fills your oldest historical calendar dot.
                </p>
              </div>
              <button
                type="button"
                disabled={summary.totalOutstanding === 0 || busyKey !== null}
                onClick={handleLogAllFive}
                className="btn-primary !min-h-[42px] text-xs"
              >
                <CheckCheck className="w-4 h-4" /> Log all five Qaza prayers
              </button>
            </div>

            <div className="space-y-2">
              {PRAYER_TYPES.map((prayer) => {
                const rem = summary.outstandingByPrayer[prayer];
                const doneToday = qazaTodayByPrayer[prayer];
                return (
                  <div
                    key={prayer}
                    className="journal-card-soft px-3.5 py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-sm sm:text-base">{PRAYER_LABELS[prayer]}</p>
                      <p className="text-xs text-[var(--text-secondary)]">
                        <strong className="font-rounded text-[var(--text-primary)]">
                          {rem.toLocaleString()}
                        </strong>{' '}
                        remaining ·{' '}
                        <span className="text-[var(--status-done)] font-medium">
                          {doneToday} completed today
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={doneToday <= 0 || busyKey !== null}
                        onClick={() => void handleQuickUndoOne(prayer)}
                        aria-label={`Undo one ${PRAYER_LABELS[prayer]} Qaza`}
                        className="w-10 h-10 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] flex items-center justify-center disabled:opacity-35 cursor-pointer"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={rem <= 0 || busyKey !== null}
                        onClick={() => void handleQuickLogOne(prayer)}
                        aria-label={`Log one ${PRAYER_LABELS[prayer]} Qaza`}
                        className="min-w-[48px] h-10 px-3 rounded-xl bg-[var(--accent-primary)] text-[var(--text-on-accent)] font-semibold text-xs inline-flex items-center justify-center gap-1 hover:bg-[var(--accent-primary-hover)] disabled:opacity-35 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" /> +1
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* === ADHKAR MODE === */}
        {effectiveMode === 'adhkar' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-2xl font-bold leading-tight">My Daily Adhkar &amp; Dhikr</h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Keep your daily routine calm and compact. Browse the full verified Quran, Bukhari &amp; Muslim library anytime.
                </p>
              </div>
              <Link to="/adhkar" className="text-xs font-semibold text-[var(--accent-primary)] hover:underline">
                Full Adhkar Library →
              </Link>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'routine', label: `My Daily (${dueRoutineItems.length})` },
                  { id: 'morning', label: 'Morning' },
                  { id: 'evening', label: 'Evening' },
                  { id: 'after-salah', label: 'After Salah' },
                  { id: 'custom', label: `Custom (${customDhikrItems.length})` },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setAdhkarTab(t.id)}
                  className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-semibold border cursor-pointer ${
                    adhkarTab === t.id
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] border-[var(--accent-primary)]'
                      : 'bg-[var(--bg-surface-alt)] text-[var(--text-secondary)] border-transparent'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {adhkarTab === 'custom' ? (
              customDhikrItems.length === 0 ? (
                <div className="journal-card-soft p-5 text-center space-y-2">
                  <p className="text-xs text-[var(--text-secondary)]">
                    No custom Dhikr counters yet.
                  </p>
                  <Link to="/adhkar" className="btn-secondary !min-h-[38px] text-xs">
                    Create Custom Dhikr
                  </Link>
                </div>
              ) : (
                <div className="space-y-2">
                  {customDhikrItems.map((item) => {
                    const count = customCountById.get(item.id) ?? 0;
                    return (
                      <div
                        key={item.id}
                        className="journal-card-soft px-3.5 py-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-sm truncate">{item.name}</p>
                          <p className="text-[11px] text-[var(--text-muted)]">
                            Personal target: {count}/{item.targetCount}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={count <= 0}
                            onClick={() => void handleQuickCustomTap(item.id, -1)}
                            aria-label={`Undo ${item.name}`}
                            className="w-9 h-9 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] flex items-center justify-center disabled:opacity-35 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleQuickCustomTap(item.id, 1)}
                            className="btn-primary !min-h-[38px] !py-1 !px-3 text-xs font-rounded"
                          >
                            +1 ({count}/{item.targetCount})
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            ) : quickAdhkarItems.length === 0 ? (
              <div className="journal-card-soft p-5 text-center space-y-2">
                <p className="font-semibold text-sm">Your personal daily Adhkar list is empty</p>
                <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">
                  Nothing is added automatically. Browse the verified Adhkar Library and tap &ldquo;Add to My Daily Adhkar&rdquo; on any Dua you wish to include here, or switch to Morning / Evening above.
                </p>
                <Link to="/adhkar" className="btn-primary !min-h-[38px] text-xs">
                  Browse Adhkar Library
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
                {quickAdhkarItems.map((item) => {
                  const effectiveTarget = Math.max(
                    1,
                    routineMap.get(item.id)?.personalTargetCount ?? item.prescribedCount
                  );
                  const count = todayAdhkarCountMap.get(item.id) ?? 0;
                  const done = count >= effectiveTarget;
                  return (
                    <div
                      key={item.id}
                      className={`journal-card-soft p-3 flex items-center gap-3 transition-colors hover:border-[var(--accent-primary)]/60 ${
                        done ? 'bg-[var(--status-done-soft)]/40 border-[var(--status-done)]/45' : ''
                      }`}
                    >
                      {/* Circular One-Tap Completion Control */}
                      <button
                        type="button"
                        onClick={() => void handleToggleAdhkarAll(item.id)}
                        aria-label={
                          done
                            ? `Uncheck ${item.title}`
                            : `Complete all repetitions of ${item.title}`
                        }
                        aria-pressed={done}
                        className={`w-10 h-10 rounded-full border-2 flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                          done
                            ? 'bg-[var(--status-done)] border-[var(--status-done)] text-white'
                            : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-[var(--accent-primary)]'
                        }`}
                      >
                        {done ? (
                          <Check className="w-4 h-4" />
                        ) : (
                          <span className="text-[10px] font-rounded font-bold">
                            {count}/{effectiveTarget}
                          </span>
                        )}
                      </button>

                      {/* Tappable Entry -> Opens Expanded Adhkar Reading Sheet */}
                      <button
                        type="button"
                        aria-label={`Read and count ${item.title}`}
                        onClick={() => setOpenAdhkarId(item.id)}
                        className="flex-1 min-w-0 text-left space-y-0.5 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-semibold text-sm leading-snug truncate">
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
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-[var(--accent-primary)] font-medium">
                            {item.sourceCollection} {item.referenceNumber}
                          </span>
                          <span className="font-rounded text-[var(--text-muted)]">
                            {count}/{effectiveTarget}
                          </span>
                        </div>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 6. ANALYTICS AND PROGRESS GRAPHS (Real Stored Data Only — No Duplicate Summary) */}
      <section aria-label="Analytics and Progress Graphs" className="space-y-4">
        {/* Interactive Recent Day Analytics Review + Date Picker Filter */}
        <div className="journal-card p-4 sm:p-5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-[var(--text-secondary)]">
                Review Day ({reviewedDayKey === todayKey ? 'Today' : formatShortDate(reviewedDayKey)})
              </span>
              <div className="w-48">
                <DatePicker
                  ariaLabel="Select analytics date to review"
                  value={reviewedDayKey}
                  max={todayKey}
                  onChange={(dk) => dk && setReviewedDayKey(dk)}
                />
              </div>
            </div>
            <span className="text-[var(--text-muted)]">
              {[
                enabledModules.dailySalah
                  ? `Salah ${reviewedDayStats.salahApplicable === 0 ? 'Exempt' : `${reviewedDayStats.salahDone}/${reviewedDayStats.salahApplicable}`}`
                  : null,
                enabledModules.qaza ? `Qaza +${reviewedDayStats.qazaDay}` : null,
                enabledModules.adhkar ? `Adhkar ${reviewedDayStats.adhkarDay}` : null,
                enabledModules.quran ? `Quran ${reviewedDayStats.quranMinsDay}m` : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {weeklySalahConsistency.map((d) => {
              const selected = d.dateKey === reviewedDayKey;
              const pct =
                d.applicable === 0 ? 100 : Math.round((d.done / d.applicable) * 100);
              return (
                <button
                  key={d.dateKey}
                  type="button"
                  onClick={() => setReviewedDayKey(d.dateKey)}
                  className={`rounded-xl p-1.5 border text-center transition-colors cursor-pointer ${
                    selected
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]/60'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface-alt)]/50 hover:border-[var(--border-strong)]'
                  }`}
                >
                  <p className="text-[10px] text-[var(--text-muted)]">{d.label}</p>
                  <p className="font-rounded font-bold text-xs">{Number(d.dateKey.slice(8, 10))}</p>
                  <div className="h-1.5 rounded-full bg-[var(--bg-surface)] mt-1 overflow-hidden">
                    <div
                      className="h-full bg-[var(--accent-primary)]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Remaining Qaza Days Over Time Graph — ONLY when Qaza tracking is enabled */}
          {enabledModules.qaza && (
            <div className="journal-card p-5 lg:col-span-6 space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold">Remaining Prayer Days Over Time</h2>
                <Link to="/qaza?tab=goals" className="text-xs font-semibold text-[var(--accent-primary)]">
                  All Charts →
                </Link>
              </div>
              {remainingDaysTrendData.length === 0 ? (
                <div className="h-44 rounded-2xl bg-[var(--bg-surface-alt)]/60 flex items-center justify-center text-xs text-[var(--text-muted)] p-4 text-center">
                  Snapshots build automatically as you record Qaza and daily prayers.
                </div>
              ) : (
                <div className="h-44 w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={remainingDaysTrendData} margin={{ top: 6, right: 10, left: -14, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={themeDef.chartColors.grid} />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                      <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-subtle)',
                          borderRadius: '12px',
                          fontSize: '12px',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="remainingDays"
                        name="Remaining Prayer Days"
                        stroke={themeDef.chartColors.primary}
                        fill={themeDef.chartColors.secondary}
                        fillOpacity={0.35}
                        strokeWidth={2.2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          )}

          {/* Weekly XP & Daily Salah Consistency */}
          <div className={`journal-card p-5 space-y-4 ${enabledModules.qaza ? 'lg:col-span-6' : 'lg:col-span-12'}`}>
            <div>
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-xl font-bold">Daily &amp; Weekly XP</h2>
                <span className="text-xs font-rounded font-bold text-[var(--accent-primary)]">
                  +{todayXp} today · {totalXp.toLocaleString()} total
                </span>
              </div>
              {totalXp === 0 ? (
                <div className="h-28 rounded-2xl bg-[var(--bg-surface-alt)]/60 flex items-center justify-center text-xs text-[var(--text-muted)] p-3 text-center">
                  Record your daily activities to chart your weekly progress.
                </div>
              ) : (
                <div className="h-28 w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={weeklyXpData} margin={{ top: 4, right: 6, left: -22, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={themeDef.chartColors.grid} />
                      <XAxis dataKey="day" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
                      <YAxis tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-subtle)',
                          borderRadius: '12px',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="xp" name="XP" fill={themeDef.chartColors.primary} radius={[5, 5, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
              <p className="text-[10px] text-[var(--text-muted)] mt-1">{XP_DISCLAIMER}</p>
            </div>

            {/* 7-Day Daily Salah Consistency — ONLY when Daily Salah is enabled */}
            {enabledModules.dailySalah && (
              <div className="pt-2 border-t border-[var(--border-subtle)]">
                <p className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
                  7-Day Daily Salah Consistency
                </p>
                <div className="grid grid-cols-7 gap-1.5">
                  {weeklySalahConsistency.map((d) => {
                    const pct =
                      d.applicable === 0
                        ? 100
                        : Math.round((d.done / d.applicable) * 100);
                    return (
                      <div key={d.dateKey} className="text-center">
                        <div className="h-10 rounded-lg bg-[var(--bg-surface-alt)] flex items-end p-0.5 overflow-hidden">
                          <div
                            className="w-full rounded bg-[var(--accent-primary)]"
                            style={{
                              height: `${Math.max(12, pct)}%`,
                              opacity: d.done > 0 || d.exempt === 5 ? 0.95 : 0.15,
                            }}
                            title={`${d.dateKey}: ${d.applicable === 0 ? 'Exempt' : `${d.done}/${d.applicable}`}`}
                          />
                        </div>
                        <span className="text-[10px] text-[var(--text-muted)]">{d.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 7. RECENT ACHIEVEMENT STICKERS */}
      <section className="journal-card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Award className="w-5 h-5 text-[var(--accent-primary)]" />
            Recent Achievement Stickers
          </h2>
          <Link to="/achievements" className="text-xs font-semibold text-[var(--accent-primary)] hover:underline">
            View All ({relevantAchievements.filter((a) => a.unlocked).length}/{relevantAchievements.length}) →
          </Link>
        </div>

        {unlockedStickers.length > 0 ? (
          <div className="flex items-center gap-4 overflow-x-auto pb-1">
            {unlockedStickers.map((item) => (
              <div key={item.definition.id} className="shrink-0 flex flex-col items-center text-center w-20">
                <StickerArtwork id={item.definition.id} unlocked={true} className="w-16 h-16" />
                <span className="text-[11px] font-medium mt-1 leading-tight">
                  {item.definition.title}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="journal-card-soft p-4 flex items-center gap-3">
            <BookOpenText className="w-5 h-5 text-[var(--accent-primary)] shrink-0 opacity-75" />
            <p className="text-xs text-[var(--text-secondary)]">
              Stickers unlock automatically as you complete your daily goals.
            </p>
          </div>
        )}

        {nextSticker && (
          <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs">
            <span className="text-[var(--text-muted)]">
              Next milestone: <strong className="text-[var(--text-primary)]">{nextSticker.definition.title}</strong>
            </span>
            <span className="font-rounded font-bold text-[var(--accent-primary)]">
              {nextSticker.percent}%
            </span>
          </div>
        )}
      </section>

      {/* Expanded Adhkar Reading Sheet / Dialog (Mobile Bottom Sheet, iPad/Desktop Modal) */}
      <AdhkarReadingSheet
        item={openAdhkarItem}
        count={openAdhkarItem ? todayAdhkarCountMap.get(openAdhkarItem.id) ?? 0 : 0}
        isFavorite={openAdhkarItem ? favSet.has(openAdhkarItem.id) : false}
        routineItem={openAdhkarItem ? routineMap.get(openAdhkarItem.id) ?? null : null}
        hasNext={
          openAdhkarIdx >= 0 && openAdhkarIdx < quickAdhkarItems.length - 1
        }
        onClose={() => setOpenAdhkarId(null)}
        onIncrement={() =>
          openAdhkarItem && void handleQuickAdhkarTap(openAdhkarItem.id, 1)
        }
        onUndo={() =>
          openAdhkarItem && void handleQuickAdhkarTap(openAdhkarItem.id, -1)
        }
        onToggleCompleteAll={() =>
          openAdhkarItem && void handleToggleAdhkarAll(openAdhkarItem.id)
        }
        onToggleFavorite={() =>
          openAdhkarItem && void toggleAdhkarFavorite(openAdhkarItem.id)
        }
        onToggleRoutine={() =>
          openAdhkarItem && void handleToggleRoutine(openAdhkarItem.id)
        }
        onNext={() => {
          const next = quickAdhkarItems[openAdhkarIdx + 1];
          if (next) setOpenAdhkarId(next.id);
        }}
      />
    </div>
  );
};
