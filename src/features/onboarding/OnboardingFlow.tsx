import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Compass,
  HeartHandshake,
  Info,
  Lock,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  PRAYER_LABELS,
  PRAYER_TYPES,
  createEmptyPrayerCounts,
  type ExemptionCategory,
  type ExemptionPeriod,
  type GoalPlanId,
  type PrayerCounts,
  type QazaStartOption,
  type ThemeId,
} from '../../domain/types';
import {
  createDefaultGoalSettings,
  formatDurationEstimate,
  generatePresetGoalPlans,
} from '../../services/goalEngine';
import {
  buildHistoricalMonths,
  type CompletedDateRange,
} from '../../services/historicalEstimator';
import { completeOnboarding } from '../../services/journalService';
import { loadSampleDemoJournal } from '../../services/sampleData';
import { useAppStore } from '../../state/useAppStore';
import { THEME_LIST, applyThemeToDocument } from '../../themes/themes';
import {
  calculateAge,
  calculateQazaStartDate,
  formatShortDate,
  getTodayDateKey,
  isValidDateKey,
} from '../../utils/dates';
import { ThemeCornerMotif, ThemeMiniBadgeIcon } from '../../components/artwork/ThemeDecorations';

const TOTAL_STEPS = 6;

const STEP_LABELS = [
  'Theme',
  'Profile',
  'Start Date',
  'Estimation',
  'Goal Plan',
  'Confirm',
];

export const OnboardingFlow: React.FC<{ onComplete: () => void }> = ({
  onComplete,
}) => {
  const { enqueueCelebrations, pushToast } = useAppStore();
  const todayKey = useMemo(() => getTodayDateKey(), []);

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  // Step 1: Theme
  const [theme, setTheme] = useState<ThemeId>('matcha');

  // Step 2: Profile
  const [name, setName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('2004-06-15');

  // Step 3: Qaza start date
  const [startOption, setStartOption] = useState<QazaStartOption>('age10');
  const [customStartDate, setCustomStartDate] = useState('2018-01-01');

  // Step 4: Historical estimation
  const [baseClassification, setBaseClassification] = useState<
    'estimated-missed' | 'unclassified'
  >('estimated-missed');
  const [estimatedCompletedPercent, setEstimatedCompletedPercent] = useState(50);
  const [knownRanges, setKnownRanges] = useState<CompletedDateRange[]>([]);
  const [newRangeStart, setNewRangeStart] = useState('');
  const [newRangeEnd, setNewRangeEnd] = useState('');
  const [knownCounts, setKnownCounts] = useState<PrayerCounts>(createEmptyPrayerCounts());

  // Exemptions
  const [exemptions, setExemptions] = useState<ExemptionPeriod[]>([]);
  const [useRecurringCycle, setUseRecurringCycle] = useState(false);
  const [recurringStart, setRecurringStart] = useState('2016-01-01');
  const [recurringDaysPerCycle, setRecurringDaysPerCycle] = useState(6);
  const [recurringCycleLen, setRecurringCycleLen] = useState(28);

  const [exCat, setExCat] = useState<ExemptionCategory>('postpartum');
  const [exStart, setExStart] = useState('');
  const [exEnd, setExEnd] = useState('');
  const [exLabel, setExLabel] = useState('');
  const [estimationConfirmed, setEstimationConfirmed] = useState(false);

  // Step 5: Goal selection
  const [selectedPlanId, setSelectedPlanId] = useState<GoalPlanId | 'later'>('balanced');
  const [customDailyTarget, setCustomDailyTarget] = useState(4);

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  const userAge = useMemo(
    () => (isValidDateKey(dateOfBirth) ? calculateAge(dateOfBirth, todayKey) : 0),
    [dateOfBirth, todayKey]
  );

  const qazaStartDate = useMemo(() => {
    if (!isValidDateKey(dateOfBirth)) return todayKey;
    return calculateQazaStartDate(dateOfBirth, startOption, customStartDate, todayKey);
  }, [dateOfBirth, startOption, customStartDate, todayKey]);

  const effectiveExemptions = useMemo<ExemptionPeriod[]>(() => {
    const list = [...exemptions];
    if (useRecurringCycle && isValidDateKey(recurringStart)) {
      list.unshift({
        id: 'onb_recurring_cycle',
        category: 'menstruation',
        mode: 'recurring',
        label: `Recurring cycle (${recurringDaysPerCycle} days / ${recurringCycleLen}d)`,
        startDate: recurringStart,
        daysPerCycle: recurringDaysPerCycle,
        cycleLengthDays: recurringCycleLen,
        createdAt: new Date().toISOString(),
      });
    }
    return list;
  }, [exemptions, useRecurringCycle, recurringStart, recurringDaysPerCycle, recurringCycleLen]);

  // Live preview of historical estimation
  const estimationPreview = useMemo(() => {
    return buildHistoricalMonths({
      qazaStartDate,
      todayDateKey: todayKey,
      baseClassification,
      estimatedAlreadyCompletedPercent: estimatedCompletedPercent,
      knownCompletedRanges: knownRanges,
      knownAlreadyCompletedCounts: knownCounts,
      exemptions: effectiveExemptions,
    }).preview;
  }, [
    qazaStartDate,
    todayKey,
    baseClassification,
    estimatedCompletedPercent,
    knownRanges,
    knownCounts,
    effectiveExemptions,
  ]);

  const presetPlans = useMemo(
    () => generatePresetGoalPlans(estimationPreview.estimatedMissedByPrayer, todayKey),
    [estimationPreview.estimatedMissedByPrayer, todayKey]
  );

  const addCompletedRange = () => {
    if (!isValidDateKey(newRangeStart) || !isValidDateKey(newRangeEnd)) return;
    if (newRangeEnd < newRangeStart) return;
    setKnownRanges((prev) => [
      ...prev,
      {
        id: `kr_${Date.now()}`,
        startDate: newRangeStart,
        endDate: newRangeEnd,
        label: `${newRangeStart} to ${newRangeEnd}`,
      },
    ]);
    setNewRangeStart('');
    setNewRangeEnd('');
  };

  const addIndividualExemption = () => {
    if (!isValidDateKey(exStart) || !isValidDateKey(exEnd)) return;
    if (exEnd < exStart) return;
    const defaultTitle =
      exCat === 'postpartum'
        ? 'Postpartum exemption'
        : exCat === 'menstruation'
          ? 'Menstruation exemption'
          : 'Exemption period';
    setExemptions((prev) => [
      ...prev,
      {
        id: `ex_${Date.now()}`,
        category: exCat,
        mode: 'range',
        label: exLabel.trim() || defaultTitle,
        startDate: exStart,
        endDate: exEnd,
        createdAt: new Date().toISOString(),
      },
    ]);
    setExStart('');
    setExEnd('');
    setExLabel('');
  };

  const canProceed = () => {
    if (step === 2) {
      return name.trim().length > 0 && isValidDateKey(dateOfBirth) && dateOfBirth <= todayKey;
    }
    if (step === 3) {
      return isValidDateKey(qazaStartDate) && qazaStartDate <= todayKey;
    }
    if (step === 4) {
      return estimationConfirmed;
    }
    return true;
  };

  const handleFinish = async () => {
    setSubmitting(true);
    try {
      const defaultGoal = createDefaultGoalSettings();
      const goalSettings =
        selectedPlanId === 'later'
          ? { ...defaultGoal, planId: 'gentle' as const, dailyTotalTarget: 2 }
          : selectedPlanId === 'custom'
            ? {
                ...defaultGoal,
                planId: 'custom' as const,
                dailyTotalTarget: Math.max(1, customDailyTarget),
              }
            : {
                ...defaultGoal,
                planId: selectedPlanId,
                dailyTotalTarget:
                  presetPlans.find((p) => p.planId === selectedPlanId)?.dailyExtraTarget ?? 5,
              };

      const { newlyUnlocked } = await completeOnboarding({
        name: name.trim(),
        dateOfBirth,
        theme,
        qazaStartOption: startOption,
        qazaStartDate,
        todayDateKey: todayKey,
        estimation: {
          qazaStartDate,
          todayDateKey: todayKey,
          baseClassification,
          estimatedAlreadyCompletedPercent: estimatedCompletedPercent,
          knownCompletedRanges: knownRanges,
          knownAlreadyCompletedCounts: knownCounts,
          exemptions: effectiveExemptions,
        },
        goalSettings,
      });

      if (newlyUnlocked.length > 0) {
        enqueueCelebrations(newlyUnlocked);
      }
      pushToast({
        title: `Welcome, ${name.trim()}`,
        description: 'Your private offline Salah Journal is ready.',
      });
      onComplete();
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoadDemo = async () => {
    setSubmitting(true);
    try {
      await loadSampleDemoJournal(theme);
      pushToast({
        title: 'Sample journal loaded',
        description: 'Exploring fictional demo data for Amina.',
      });
      onComplete();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] py-6 px-4 sm:px-6 lg:px-8 flex flex-col items-center justify-center safe-top safe-bottom">
      <div className="w-full max-w-3xl">
        {/* Header Brand */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-primary)] flex items-center justify-center border border-[var(--border-subtle)]">
              <ThemeMiniBadgeIcon theme={theme} className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold leading-none">Salah Journal</h1>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                Private, offline-first daily Salah &amp; Qaza planner
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLoadDemo}
            disabled={submitting}
            className="btn-ghost text-xs !min-h-[38px] !px-3"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Try Sample Journal</span>
          </button>
        </div>

        {/* Progress Stepper */}
        <div className="mb-6">
          <div className="flex items-center justify-between gap-1.5">
            {STEP_LABELS.map((label, idx) => {
              const num = idx + 1;
              const active = num === step;
              const done = num < step;
              return (
                <div key={label} className="flex-1 flex flex-col items-center gap-1.5">
                  <div
                    className={`w-full h-1.5 rounded-full transition-colors ${
                      done || active
                        ? 'bg-[var(--accent-primary)]'
                        : 'bg-[var(--border-subtle)]'
                    }`}
                  />
                  <span
                    className={`text-[11px] font-medium hidden sm:block ${
                      active
                        ? 'text-[var(--accent-primary)] font-semibold'
                        : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {num}. {label}
                  </span>
                </div>
              );
            })}
          </div>
          <p className="sm:hidden text-xs text-[var(--text-secondary)] mt-2 text-center font-medium">
            Step {step} of {TOTAL_STEPS}: {STEP_LABELS[step - 1]}
          </p>
        </div>

        {/* Main Card */}
        <div className="journal-card p-5 sm:p-8 relative overflow-hidden">
          <ThemeCornerMotif
            theme={theme}
            className="w-28 h-28 absolute -top-2 -right-2 opacity-65"
          />

          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.18 }}
              className="relative z-10"
            >
              {/* STEP 1: THEME */}
              {step === 1 && (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-3xl font-bold">Choose Your Journal Aesthetic</h2>
                    <p className="text-sm text-[var(--text-secondary)] mt-1">
                      Select a cozy palette for your daily planner. You can switch themes anytime without affecting your records.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {THEME_LIST.map((t) => {
                      const selected = theme === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setTheme(t.id)}
                          aria-pressed={selected}
                          className={`text-left rounded-2xl p-4 border-2 transition-all cursor-pointer relative overflow-hidden ${
                            selected
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]/50 shadow-sm'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2.5">
                              <span
                                className="w-8 h-8 rounded-xl flex items-center justify-center border border-black/5"
                                style={{ backgroundColor: t.swatches[1], color: t.swatches[3] }}
                              >
                                <ThemeMiniBadgeIcon theme={t.id} className="w-4 h-4" />
                              </span>
                              <div>
                                <p className="font-semibold text-base">{t.name}</p>
                                <p className="text-xs text-[var(--text-muted)]">{t.tagline}</p>
                              </div>
                            </div>
                            {selected && (
                              <span className="w-6 h-6 rounded-full bg-[var(--accent-primary)] text-[var(--text-on-accent)] flex items-center justify-center">
                                <Check className="w-3.5 h-3.5" />
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[var(--text-secondary)] leading-relaxed mb-3">
                            {t.description}
                          </p>
                          {/* Mini palette & journal card preview */}
                          <div className="flex items-center gap-2">
                            {t.swatches.map((hex, i) => (
                              <span
                                key={i}
                                className="w-7 h-7 rounded-full border border-black/10"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                            <span className="ml-auto text-[11px] text-[var(--text-muted)]">
                              {t.motifLabel}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* STEP 2: PERSONAL PROFILE */}
              {step === 2 && (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-3xl font-bold">Personalize Your Journal</h2>
                    <p className="text-sm text-[var(--text-secondary)] mt-1">
                      Stored exclusively on this device so we can greet you warmly and calculate your historical timeline.
                    </p>
                  </div>

                  <div className="space-y-4 max-w-lg">
                    <div>
                      <label htmlFor="onb-name" className="block text-sm font-medium mb-1.5">
                        Your Name
                      </label>
                      <input
                        id="onb-name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g., Amina"
                        className="journal-input"
                        autoFocus
                      />
                    </div>

                    <div>
                      <label htmlFor="onb-dob" className="block text-sm font-medium mb-1.5">
                        Date of Birth
                      </label>
                      <input
                        id="onb-dob"
                        type="date"
                        value={dateOfBirth}
                        max={todayKey}
                        onChange={(e) => setDateOfBirth(e.target.value)}
                        className="journal-input"
                      />
                    </div>

                    {isValidDateKey(dateOfBirth) && dateOfBirth <= todayKey && (
                      <div className="journal-card-soft p-4 flex items-center gap-3">
                        <Calendar className="w-5 h-5 text-[var(--accent-primary)] shrink-0" />
                        <div className="text-sm">
                          <p className="font-medium">
                            Current age: <span className="font-rounded font-bold">{userAge} years old</span>
                          </p>
                          <p className="text-xs text-[var(--text-muted)]">
                            Calculated locally from {formatShortDate(dateOfBirth)}
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="flex items-start gap-2.5 text-xs text-[var(--text-muted)] pt-1">
                      <Lock className="w-4 h-4 shrink-0 mt-0.5 text-[var(--accent-primary)]" />
                      <span>
                        No account, cloud sync, or analytics. Your profile never leaves your browser&apos;s local IndexedDB storage.
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: QAZA STARTING DATE */}
              {step === 3 && (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-3xl font-bold">Choose Your Qaza Starting Date</h2>
                    <p className="text-sm text-[var(--text-secondary)] mt-1">
                      Pick the starting date for your historical Qaza calendar. You can adjust this later in Settings while preserving completed prayers.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3">
                    {[
                      {
                        id: 'age7' as const,
                        title: 'Start tracking from my 7th birthday',
                        date: isValidDateKey(dateOfBirth)
                          ? calculateQazaStartDate(dateOfBirth, 'age7', undefined, todayKey)
                          : todayKey,
                      },
                      {
                        id: 'age10' as const,
                        title: 'Start tracking from my 10th birthday',
                        date: isValidDateKey(dateOfBirth)
                          ? calculateQazaStartDate(dateOfBirth, 'age10', undefined, todayKey)
                          : todayKey,
                      },
                      {
                        id: 'custom' as const,
                        title: 'Choose a custom starting date',
                        date: customStartDate,
                      },
                    ].map((opt) => {
                      const active = startOption === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setStartOption(opt.id)}
                          className={`text-left p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between gap-3 ${
                            active
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]/50'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          <div>
                            <p className="font-semibold text-sm sm:text-base">{opt.title}</p>
                            {opt.id !== 'custom' && (
                              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                                Calculated date: <strong>{formatShortDate(opt.date)}</strong>
                              </p>
                            )}
                          </div>
                          <span
                            className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
                              active
                                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--text-on-accent)]'
                                : 'border-[var(--border-strong)]'
                            }`}
                          >
                            {active && <Check className="w-3.5 h-3.5" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {startOption === 'custom' && (
                    <div className="max-w-xs">
                      <label htmlFor="onb-custom-start" className="block text-sm font-medium mb-1.5">
                        Custom Starting Date
                      </label>
                      <input
                        id="onb-custom-start"
                        type="date"
                        value={customStartDate}
                        max={todayKey}
                        onChange={(e) => setCustomStartDate(e.target.value)}
                        className="journal-input"
                      />
                    </div>
                  )}

                  <div className="journal-card-soft p-4 flex items-start gap-3">
                    <Info className="w-5 h-5 text-[var(--accent-primary)] shrink-0 mt-0.5" />
                    <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                      <strong>Gentle note:</strong> The selected age or starting date is simply a personal tracking assumption for your journal, not a religious ruling about when Salah becomes obligatory.
                    </p>
                  </div>
                </div>
              )}

              {/* STEP 4: HISTORICAL PRAYER ESTIMATION */}
              {step === 4 && (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-3xl font-bold">Estimate Your Historical Balance</h2>
                    <p className="text-sm text-[var(--text-secondary)] mt-1">
                      We never assume every past prayer was missed. Tailor your estimate from{' '}
                      <strong>{formatShortDate(qazaStartDate)}</strong> to yesterday, exclude prayers you already completed, and add any exemption periods.
                    </p>
                  </div>

                  {/* Base Classification Choice */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setBaseClassification('estimated-missed')}
                      className={`p-4 rounded-2xl border-2 text-left cursor-pointer ${
                        baseClassification === 'estimated-missed'
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]/50'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                      }`}
                    >
                      <p className="font-semibold text-sm">Estimate missed prayers now</p>
                      <p className="text-xs text-[var(--text-secondary)] mt-1">
                        Use a completion percentage, known completed periods, and exemptions to calculate your starting Qaza balance.
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setBaseClassification('unclassified')}
                      className={`p-4 rounded-2xl border-2 text-left cursor-pointer ${
                        baseClassification === 'unclassified'
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]/50'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                      }`}
                    >
                      <p className="font-semibold text-sm">Leave past days unclassified</p>
                      <p className="text-xs text-[var(--text-secondary)] mt-1">
                        Start with a neutral historical calendar (0 initial Qaza) and mark specific days or periods later at your own pace.
                      </p>
                    </button>
                  </div>

                  {baseClassification === 'estimated-missed' && (
                    <div className="journal-card-soft p-4 space-y-4">
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label htmlFor="onb-pct" className="text-sm font-semibold">
                            Estimated prayers already completed during this period
                          </label>
                          <span className="font-rounded font-bold text-base text-[var(--accent-primary)]">
                            {estimatedCompletedPercent}%
                          </span>
                        </div>
                        <input
                          id="onb-pct"
                          type="range"
                          min={0}
                          max={100}
                          step={5}
                          value={estimatedCompletedPercent}
                          onChange={(e) => setEstimatedCompletedPercent(Number(e.target.value))}
                          className="w-full accent-[var(--accent-primary)]"
                        />
                        <div className="flex justify-between text-[11px] text-[var(--text-muted)]">
                          <span>0% prayed</span>
                          <span>50% prayed</span>
                          <span>100% prayed</span>
                        </div>
                      </div>

                      {/* Known Completed Date Ranges */}
                      <div className="pt-2 border-t border-[var(--border-subtle)]">
                        <p className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
                          Exclude specific date ranges you prayed regularly (optional)
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="date"
                            aria-label="Completed range start"
                            value={newRangeStart}
                            min={qazaStartDate}
                            max={todayKey}
                            onChange={(e) => setNewRangeStart(e.target.value)}
                            className="journal-input !w-auto flex-1 min-w-[140px] !min-h-[38px] text-xs"
                          />
                          <span className="text-xs text-[var(--text-muted)]">to</span>
                          <input
                            type="date"
                            aria-label="Completed range end"
                            value={newRangeEnd}
                            min={qazaStartDate}
                            max={todayKey}
                            onChange={(e) => setNewRangeEnd(e.target.value)}
                            className="journal-input !w-auto flex-1 min-w-[140px] !min-h-[38px] text-xs"
                          />
                          <button
                            type="button"
                            onClick={addCompletedRange}
                            className="btn-secondary !min-h-[38px] !py-1.5 !px-3 text-xs"
                          >
                            <Plus className="w-3.5 h-3.5" /> Add Period
                          </button>
                        </div>
                        {knownRanges.length > 0 && (
                          <div className="flex flex-wrap gap-2 mt-2">
                            {knownRanges.map((r) => (
                              <span
                                key={r.id}
                                className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                              >
                                {r.startDate} → {r.endDate}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setKnownRanges((prev) => prev.filter((x) => x.id !== r.id))
                                  }
                                  aria-label="Remove completed period"
                                  className="text-[var(--text-muted)] hover:text-[var(--status-missed)] cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Previously Recovered Qaza Counts */}
                      <div className="pt-2 border-t border-[var(--border-subtle)]">
                        <p className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
                          Qaza prayers you have already made up previously (optional)
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                          {PRAYER_TYPES.map((p) => (
                            <label key={p} className="text-xs">
                              <span className="block text-[var(--text-muted)] mb-1">
                                {PRAYER_LABELS[p]}
                              </span>
                              <input
                                type="number"
                                min={0}
                                value={knownCounts[p]}
                                onChange={(e) =>
                                  setKnownCounts((prev) => ({
                                    ...prev,
                                    [p]: Math.max(0, Number(e.target.value) || 0),
                                  }))
                                }
                                className="journal-input !min-h-[38px] !py-1 text-xs"
                              />
                            </label>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Exemption Periods (Private, On-Device Only) */}
                  <div className="journal-card-soft p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold flex items-center gap-1.5">
                          <HeartHandshake className="w-4 h-4 text-[var(--accent-primary)]" />
                          Exemption Periods (Optional &amp; 100% Local)
                        </p>
                        <p className="text-xs text-[var(--text-muted)] mt-0.5">
                          Exclude menstruation, postpartum, or other non-obligatory days. Never leaves your device.
                        </p>
                      </div>
                    </div>

                    <label className="flex items-center gap-2.5 text-sm cursor-pointer">
                      <input
                        type="checkbox"
                        checked={useRecurringCycle}
                        onChange={(e) => setUseRecurringCycle(e.target.checked)}
                        className="w-4 h-4 accent-[var(--accent-primary)]"
                      />
                      <span>Include recurring monthly exemption days</span>
                    </label>

                    {useRecurringCycle && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pl-6">
                        <label className="text-xs">
                          <span className="block text-[var(--text-muted)] mb-1">Starting from</span>
                          <input
                            type="date"
                            value={recurringStart}
                            max={todayKey}
                            onChange={(e) => setRecurringStart(e.target.value)}
                            className="journal-input !min-h-[38px] text-xs"
                          />
                        </label>
                        <label className="text-xs">
                          <span className="block text-[var(--text-muted)] mb-1">Days per cycle</span>
                          <input
                            type="number"
                            min={1}
                            max={15}
                            value={recurringDaysPerCycle}
                            onChange={(e) =>
                              setRecurringDaysPerCycle(Math.max(1, Math.min(15, Number(e.target.value) || 6)))
                            }
                            className="journal-input !min-h-[38px] text-xs"
                          />
                        </label>
                        <label className="text-xs">
                          <span className="block text-[var(--text-muted)] mb-1">Cycle length (days)</span>
                          <input
                            type="number"
                            min={20}
                            max={45}
                            value={recurringCycleLen}
                            onChange={(e) =>
                              setRecurringCycleLen(Math.max(20, Math.min(45, Number(e.target.value) || 28)))
                            }
                            className="journal-input !min-h-[38px] text-xs"
                          />
                        </label>
                      </div>
                    )}

                    {/* Individual Exemption Range */}
                    <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
                      <p className="text-xs font-medium text-[var(--text-secondary)]">
                        Add individual exemption period (e.g., postpartum or specific dates)
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                        <select
                          aria-label="Exemption category"
                          value={exCat}
                          onChange={(e) => setExCat(e.target.value as ExemptionCategory)}
                          className="journal-input !min-h-[38px] text-xs"
                        >
                          <option value="postpartum">Postpartum</option>
                          <option value="menstruation">Menstruation</option>
                          <option value="other">Other</option>
                        </select>
                        <input
                          type="date"
                          aria-label="Exemption start date"
                          value={exStart}
                          max={todayKey}
                          onChange={(e) => setExStart(e.target.value)}
                          className="journal-input !min-h-[38px] text-xs"
                        />
                        <input
                          type="date"
                          aria-label="Exemption end date"
                          value={exEnd}
                          max={todayKey}
                          onChange={(e) => setExEnd(e.target.value)}
                          className="journal-input !min-h-[38px] text-xs"
                        />
                        <button
                          type="button"
                          onClick={addIndividualExemption}
                          className="btn-secondary !min-h-[38px] text-xs"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add
                        </button>
                      </div>

                      {exemptions.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {exemptions.map((ex) => (
                            <span
                              key={ex.id}
                              className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                            >
                              {ex.label}: {ex.startDate} → {ex.endDate}
                              <button
                                type="button"
                                onClick={() =>
                                  setExemptions((prev) => prev.filter((x) => x.id !== ex.id))
                                }
                                aria-label="Remove exemption"
                                className="text-[var(--text-muted)] hover:text-[var(--status-missed)] cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Live Estimated Summary & Explicit Confirmation */}
                  <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--accent-soft)]/45 p-4 space-y-3">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                      <div className="bg-[var(--bg-surface)] rounded-xl p-2.5">
                        <p className="text-[11px] text-[var(--text-muted)]">Historical Days</p>
                        <p className="font-rounded font-bold text-lg">
                          {estimationPreview.totalHistoricalDays.toLocaleString()}
                        </p>
                      </div>
                      <div className="bg-[var(--bg-surface)] rounded-xl p-2.5">
                        <p className="text-[11px] text-[var(--text-muted)]">Exempt Days</p>
                        <p className="font-rounded font-bold text-lg">
                          {estimationPreview.exemptDays.toLocaleString()}
                        </p>
                      </div>
                      <div className="bg-[var(--bg-surface)] rounded-xl p-2.5">
                        <p className="text-[11px] text-[var(--text-muted)]">Excluded / Done</p>
                        <p className="font-rounded font-bold text-lg text-[var(--status-done)]">
                          {estimationPreview.completedSlots.toLocaleString()}
                        </p>
                      </div>
                      <div className="bg-[var(--bg-surface)] rounded-xl p-2.5">
                        <p className="text-[11px] text-[var(--text-muted)]">Estimated Qaza</p>
                        <p className="font-rounded font-bold text-lg text-[var(--accent-primary)]">
                          {estimationPreview.estimatedMissedSlots.toLocaleString()}
                        </p>
                      </div>
                    </div>

                    <label className="flex items-start gap-2.5 text-sm cursor-pointer pt-1">
                      <input
                        id="onb-confirm-estimate"
                        type="checkbox"
                        checked={estimationConfirmed}
                        onChange={(e) => setEstimationConfirmed(e.target.checked)}
                        className="w-4 h-4 mt-0.5 accent-[var(--accent-primary)]"
                      />
                      <span className="text-xs sm:text-sm">
                        I have reviewed this personal estimate ({estimationPreview.estimatedMissedSlots.toLocaleString()} estimated Qaza prayers) and know I can adjust any day or exemption anytime.
                      </span>
                    </label>
                  </div>
                </div>
              )}

              {/* STEP 5: GOAL SELECTION */}
              {step === 5 && (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-3xl font-bold">Select a Calm Qaza Pace</h2>
                    <p className="text-sm text-[var(--text-secondary)] mt-1">
                      Current obligatory Salah always comes first. Choose a comfortable daily Qaza target — all timelines are gentle estimates that adapt automatically.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {presetPlans.map((plan) => {
                      const active = selectedPlanId === plan.planId;
                      return (
                        <button
                          key={plan.planId}
                          type="button"
                          onClick={() => setSelectedPlanId(plan.planId)}
                          className={`text-left p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                            active
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]/50'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-base">{plan.title}</span>
                              {active && (
                                <CheckCircle2 className="w-4 h-4 text-[var(--accent-primary)]" />
                              )}
                            </div>
                            <p className="text-xs text-[var(--text-secondary)] mt-1">
                              {plan.subtitle}
                            </p>
                          </div>
                          <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] space-y-1">
                            <p className="font-rounded font-bold text-lg text-[var(--accent-primary)]">
                              +{plan.dailyExtraTarget} Qaza / day
                            </p>
                            <p className="text-xs text-[var(--text-muted)]">
                              Est. {formatDurationEstimate(plan.estimatedYears, plan.estimatedMonths, plan.estimatedDays)}
                              {plan.estimatedCompletionDate && !plan.isComplete
                                ? ` · ${formatShortDate(plan.estimatedCompletionDate)}`
                                : ''}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedPlanId('custom')}
                      className={`text-left p-4 rounded-2xl border-2 cursor-pointer ${
                        selectedPlanId === 'custom'
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]/50'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                      }`}
                    >
                      <p className="font-semibold text-sm flex items-center gap-2">
                        <Compass className="w-4 h-4 text-[var(--accent-primary)]" />
                        Custom daily target
                      </p>
                      {selectedPlanId === 'custom' && (
                        <div className="mt-3 flex items-center gap-2">
                          <input
                            type="number"
                            min={1}
                            max={50}
                            value={customDailyTarget}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) =>
                              setCustomDailyTarget(Math.max(1, Math.min(50, Number(e.target.value) || 1)))
                            }
                            className="journal-input !w-24 !min-h-[38px] text-sm"
                          />
                          <span className="text-xs text-[var(--text-secondary)]">
                            extra prayers per day
                          </span>
                        </div>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedPlanId('later')}
                      className={`text-left p-4 rounded-2xl border-2 cursor-pointer ${
                        selectedPlanId === 'later'
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]/50'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                      }`}
                    >
                      <p className="font-semibold text-sm">Configure my goal later</p>
                      <p className="text-xs text-[var(--text-secondary)] mt-1">
                        Start gently (+2/day placeholder) and customize anytime in Goal Planner.
                      </p>
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 6: CONFIRMATION */}
              {step === 6 && (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-3xl font-bold">
                      Assalamu Alaikum, {name.trim() || 'Friend'}
                    </h2>
                    <p className="text-sm text-[var(--text-secondary)] mt-1">
                      Review your journal setup before we create your local IndexedDB planner.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="journal-card-soft p-4 space-y-2 text-sm">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Journal Details
                      </p>
                      <div className="flex justify-between">
                        <span className="text-[var(--text-secondary)]">Name</span>
                        <span className="font-semibold">{name.trim()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[var(--text-secondary)]">Age</span>
                        <span className="font-semibold">{userAge} years</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[var(--text-secondary)]">Theme</span>
                        <span className="font-semibold capitalize">
                          {theme.replace('-', ' ')}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[var(--text-secondary)]">Historical Period</span>
                        <span className="font-semibold">
                          {formatShortDate(qazaStartDate)} → Today
                        </span>
                      </div>
                    </div>

                    <div className="journal-card-soft p-4 space-y-2 text-sm">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Estimated Qaza Balance
                      </p>
                      <p className="font-rounded text-3xl font-bold text-[var(--accent-primary)]">
                        {estimationPreview.estimatedMissedSlots.toLocaleString()}
                        <span className="text-xs font-normal text-[var(--text-muted)] ml-1.5">
                          estimated prayers
                        </span>
                      </p>
                      <div className="grid grid-cols-5 gap-1 pt-2 text-center text-xs">
                        {PRAYER_TYPES.map((p) => (
                          <div key={p} className="bg-[var(--bg-surface)] rounded-lg py-1.5">
                            <p className="text-[10px] text-[var(--text-muted)]">
                              {PRAYER_LABELS[p]}
                            </p>
                            <p className="font-rounded font-bold">
                              {estimationPreview.estimatedMissedByPrayer[p]}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Footer Navigation Controls */}
          <div className="mt-8 pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.max(1, s - 1))}
                className="btn-ghost"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
            ) : (
              <div />
            )}

            {step < TOTAL_STEPS ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(TOTAL_STEPS, s + 1))}
                disabled={!canProceed()}
                className="btn-primary"
              >
                Continue <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinish}
                disabled={submitting}
                className="btn-primary"
              >
                <Sparkles className="w-4 h-4" />
                {submitting ? 'Creating Journal…' : 'Open My Salah Journal'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
