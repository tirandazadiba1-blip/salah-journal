import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  BookOpen,
  BookOpenText,
  Calendar,
  CalendarCheck2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cloud,
  Compass,
  Edit3,
  HeartHandshake,
  Info,
  KeyRound,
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
  type ExemptionPeriod,
  type ExemptionStartPrecision,
  type GoalPlanId,
  type PrayerCounts,
  type QazaStartOption,
  type ThemeId,
  type TrackingModules,
  type UserGender,
} from '../../domain/types';
import {
  countCombinedExemptionBreakdown,
  resolveFirstPeriodStartDate,
} from '../../services/exemptionsEngine';
import {
  buildPlanRecommendation,
  createDefaultGoalSettings,
  formatDurationEstimate,
  generatePresetGoalPlans,
} from '../../services/goalEngine';
import {
  buildHistoricalMonths,
  type CompletedDateRange,
} from '../../services/historicalEstimator';
import { completeOnboarding } from '../../services/journalService';
import {
  connectGoogleAccount,
  getConfiguredGoogleClientId,
  runGoogleDriveSync,
} from '../../services/syncManager';
import { useAppStore } from '../../state/useAppStore';
import { THEME_LIST, applyThemeToDocument } from '../../themes/themes';
import {
  calculateAge,
  calculateQazaStartDate,
  formatDayMonthYear,
  formatShortDate,
  getTodayDateKey,
  getYearOfDateKey,
  isValidDateKey,
  shiftDateKey,
} from '../../utils/dates';
import { ThemeCornerMotif, ThemeMiniBadgeIcon } from '../../components/artwork/ThemeDecorations';
import { DatePickerInput } from '../../components/ui/DatePickerInput';

type OnboardingStepId =
  | 'welcome'
  | 'profile'
  | 'features'
  | 'qaza-start'
  | 'qaza-estimate'
  | 'qaza-pace'
  | 'confirm';

const STEP_META: Record<OnboardingStepId, string> = {
  welcome: 'Welcome',
  profile: 'About You',
  features: 'Features',
  'qaza-start': 'Start Date',
  'qaza-estimate': 'Missed Prayers',
  'qaza-pace': 'Goal Pace',
  confirm: 'Confirm',
};

export const OnboardingFlow: React.FC<{ onComplete: () => void }> = ({
  onComplete,
}) => {
  const { enqueueCelebrations, pushToast } = useAppStore();
  const todayKey = useMemo(() => getTodayDateKey(), []);
  const yesterdayKey = useMemo(() => shiftDateKey(todayKey, -1), [todayKey]);

  const [stepId, setStepId] = useState<OnboardingStepId>('welcome');
  const [submitting, setSubmitting] = useState(false);

  // Step 1: Welcome, Google Sign-In & Theme
  const [theme, setTheme] = useState<ThemeId>('matcha');
  const [googleRestorePrompt, setGoogleRestorePrompt] = useState<{
    email: string;
    hasRemoteBackup: boolean;
  } | null>(null);
  const [googlePassphrase, setGooglePassphrase] = useState('');
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleNotice, setGoogleNotice] = useState<string | null>(null);

  // Step 2: Profile Personalization (Name + Gender + optional exemption toggle)
  const [name, setName] = useState('');
  const [gender, setGender] = useState<UserGender>('prefer-not-to-say');
  const [exemptionTrackingEnabled, setExemptionTrackingEnabled] = useState(false);

  // Step 3: Optional Tracking Modules
  const [enabledModules, setEnabledModules] = useState<TrackingModules>({
    dailySalah: true,
    qaza: true,
    adhkar: true,
    quran: true,
  });

  // Conditional Qaza Steps (asked ONLY when enabledModules.qaza is true!)
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [startOption, setStartOption] = useState<QazaStartOption>('age10');
  const [customStartDate, setCustomStartDate] = useState('');

  // Qaza Estimation & Redesigned Historical Exemptions
  const [showAdvancedAdjustments, setShowAdvancedAdjustments] = useState(false);
  const [estimatedCompletedPercent, setEstimatedCompletedPercent] = useState(0);
  const [knownRanges, setKnownRanges] = useState<CompletedDateRange[]>([]);
  const [newRangeStart, setNewRangeStart] = useState('');
  const [newRangeEnd, setNewRangeEnd] = useState('');
  const [knownCounts, setKnownCounts] = useState<PrayerCounts>(createEmptyPrayerCounts());

  // Two independent historical exemption toggles, both OFF by default
  const [enableMenstruationEstimate, setEnableMenstruationEstimate] = useState(false);
  const [mensPrecision, setMensPrecision] = useState<ExemptionStartPrecision>('age');
  const [mensExactDate, setMensExactDate] = useState('');
  const [mensApproxMonth, setMensApproxMonth] = useState(1);
  const [mensApproxYear, setMensApproxYear] = useState(2010);
  const [mensApproxAge, setMensApproxAge] = useState(12);
  const [mensDurationDays, setMensDurationDays] = useState(6);
  const [mensCycleLenDays, setMensCycleLenDays] = useState(28);

  const [enablePostpartum, setEnablePostpartum] = useState(false);
  const [postpartumPeriods, setPostpartumPeriods] = useState<ExemptionPeriod[]>([]);
  const [nifasStart, setNifasStart] = useState('');
  const [nifasEnd, setNifasEnd] = useState('');
  const [editingNifasId, setEditingNifasId] = useState<string | null>(null);
  const [estimationConfirmed, setEstimationConfirmed] = useState(false);

  // Qaza Goal Pace
  const [selectedPlanId, setSelectedPlanId] = useState<GoalPlanId | 'later'>('balanced');
  const [customDailyTarget, setCustomDailyTarget] = useState(5);

  const activeSteps = useMemo<OnboardingStepId[]>(() => {
    if (enabledModules.qaza) {
      return [
        'welcome',
        'profile',
        'features',
        'qaza-start',
        'qaza-estimate',
        'qaza-pace',
        'confirm',
      ];
    }
    return ['welcome', 'profile', 'features', 'confirm'];
  }, [enabledModules.qaza]);

  const currentStepIndex = Math.max(0, activeSteps.indexOf(stepId));

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  const handleSelectGender = (nextGender: UserGender) => {
    setGender(nextGender);
    if (nextGender === 'female') {
      setExemptionTrackingEnabled(true);
    } else if (nextGender === 'male') {
      setExemptionTrackingEnabled(false);
      setEnableMenstruationEstimate(false);
      setEnablePostpartum(false);
    } else {
      setExemptionTrackingEnabled(false);
    }
  };

  const handleToggleModule = (key: keyof TrackingModules) => {
    setEnabledModules((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const anyModuleEnabled =
    enabledModules.dailySalah ||
    enabledModules.qaza ||
    enabledModules.adhkar ||
    enabledModules.quran;

  // Friendly, non-technical Google Sign-In handler
  const handleContinueWithGoogle = async () => {
    setGoogleBusy(true);
    setGoogleNotice(null);
    try {
      const cid = await getConfiguredGoogleClientId();
      if (!cid) {
        setGoogleNotice(
          'Google Sign-In is not available right now. You can continue without an account and use Salah Journal privately on this device.'
        );
        return;
      }
      const res = await connectGoogleAccount();
      setGoogleRestorePrompt({
        email: res.account.email,
        hasRemoteBackup: res.remoteBackupExists,
      });
      if (!res.remoteBackupExists && res.account.name && !name) {
        setName(res.account.name.split(' ')[0] ?? res.account.name);
      }
    } catch {
      setGoogleNotice(
        'We could not sign in with Google right now. Please try again or continue without an account.'
      );
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleRestoreFromGoogle = async () => {
    if (googlePassphrase.trim().length < 6) {
      setGoogleNotice('Please enter your recovery passphrase (at least 6 characters).');
      return;
    }
    setGoogleBusy(true);
    setGoogleNotice(null);
    try {
      const res = await runGoogleDriveSync({ passphrase: googlePassphrase.trim() });
      if (res.ok && res.restoredFromCloud) {
        pushToast({
          title: 'Welcome back!',
          description: 'Your saved Salah Journal progress has been restored on this device.',
        });
        onComplete();
      } else {
        setGoogleNotice(
          'That recovery passphrase did not unlock your backup. Please double-check it and try again.'
        );
      }
    } finally {
      setGoogleBusy(false);
    }
  };

  const userAge = useMemo(
    () => (isValidDateKey(dateOfBirth) ? calculateAge(dateOfBirth, todayKey) : null),
    [dateOfBirth, todayKey]
  );

  const qazaStartDate = useMemo(() => {
    if (!enabledModules.qaza) return todayKey;
    if (startOption === 'custom') {
      return isValidDateKey(customStartDate) ? customStartDate : '';
    }
    if (!isValidDateKey(dateOfBirth)) return '';
    return calculateQazaStartDate(dateOfBirth, startOption, undefined, todayKey);
  }, [enabledModules.qaza, dateOfBirth, startOption, customStartDate, todayKey]);

  const resolvedMenstruationStart = useMemo(
    () =>
      resolveFirstPeriodStartDate({
        precision: mensPrecision,
        exactDate: mensExactDate,
        approxMonth: mensApproxMonth,
        approxYear: mensApproxYear,
        approxAge: mensApproxAge,
        dateOfBirth,
        maxDateKey: yesterdayKey,
      }),
    [
      mensPrecision,
      mensExactDate,
      mensApproxMonth,
      mensApproxYear,
      mensApproxAge,
      dateOfBirth,
      yesterdayKey,
    ]
  );

  const effectiveExemptions = useMemo<ExemptionPeriod[]>(() => {
    if (!enabledModules.qaza || !exemptionTrackingEnabled) return [];
    const list: ExemptionPeriod[] = [];
    if (enableMenstruationEstimate && resolvedMenstruationStart.startDate) {
      list.push({
        id: 'onb_est_menstruation',
        category: 'menstruation',
        mode: 'recurring',
        isEstimated: true,
        startPrecision: mensPrecision,
        approximateAge: mensPrecision === 'age' ? mensApproxAge : undefined,
        label: `Estimated menstruation (${mensDurationDays}d every ${mensCycleLenDays}d)`,
        startDate: resolvedMenstruationStart.startDate,
        endDate: yesterdayKey,
        daysPerCycle: mensDurationDays,
        cycleLengthDays: mensCycleLenDays,
        createdAt: new Date().toISOString(),
      });
    }
    if (enablePostpartum && postpartumPeriods.length > 0) {
      list.push(...postpartumPeriods);
    }
    return list;
  }, [
    enabledModules.qaza,
    exemptionTrackingEnabled,
    enableMenstruationEstimate,
    resolvedMenstruationStart.startDate,
    mensPrecision,
    mensApproxAge,
    mensDurationDays,
    mensCycleLenDays,
    yesterdayKey,
    enablePostpartum,
    postpartumPeriods,
  ]);

  const exemptionBreakdown = useMemo(() => {
    if (!enabledModules.qaza || !isValidDateKey(qazaStartDate) || qazaStartDate > yesterdayKey) {
      return {
        totalUniqueExemptDays: 0,
        menstrualDays: 0,
        postpartumDays: 0,
        otherDays: 0,
        overlapDays: 0,
      };
    }
    return countCombinedExemptionBreakdown(
      qazaStartDate,
      yesterdayKey,
      effectiveExemptions,
      todayKey
    );
  }, [enabledModules.qaza, qazaStartDate, yesterdayKey, effectiveExemptions, todayKey]);

  const estimationPreview = useMemo(() => {
    if (!enabledModules.qaza || !isValidDateKey(qazaStartDate)) {
      return {
        totalHistoricalDays: 0,
        exemptDays: 0,
        totalHistoricalSlots: 0,
        exemptSlots: 0,
        completedSlots: 0,
        estimatedMissedSlots: 0,
        unclassifiedSlots: 0,
        estimatedMissedByPrayer: createEmptyPrayerCounts(),
      };
    }
    return buildHistoricalMonths({
      qazaStartDate,
      todayDateKey: todayKey,
      baseClassification: 'estimated-missed',
      estimatedAlreadyCompletedPercent: estimatedCompletedPercent,
      knownCompletedRanges: knownRanges,
      knownAlreadyCompletedCounts: knownCounts,
      exemptions: effectiveExemptions,
    }).preview;
  }, [
    enabledModules.qaza,
    qazaStartDate,
    todayKey,
    estimatedCompletedPercent,
    knownRanges,
    knownCounts,
    effectiveExemptions,
  ]);

  const remainingFullDaysPreview = useMemo(() => {
    const c = estimationPreview.estimatedMissedByPrayer;
    return Math.max(c.fajr, c.dhuhr, c.asr, c.maghrib, c.isha);
  }, [estimationPreview.estimatedMissedByPrayer]);

  const presetPlans = useMemo(
    () => generatePresetGoalPlans(estimationPreview.estimatedMissedByPrayer, todayKey),
    [estimationPreview.estimatedMissedByPrayer, todayKey]
  );

  const customPreviewPlan = useMemo(
    () =>
      buildPlanRecommendation(
        'custom',
        'Custom Daily Pace',
        'Your chosen number of extra Qaza prayers daily.',
        Math.max(1, customDailyTarget),
        estimationPreview.estimatedMissedByPrayer,
        todayKey
      ),
    [customDailyTarget, estimationPreview.estimatedMissedByPrayer, todayKey]
  );

  const activeStep5Plan = useMemo(() => {
    if (selectedPlanId === 'custom') return customPreviewPlan;
    if (selectedPlanId === 'later') return presetPlans[0]!;
    return presetPlans.find((p) => p.planId === selectedPlanId) ?? presetPlans[1]!;
  }, [selectedPlanId, customPreviewPlan, presetPlans]);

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

  const savePostpartumPeriod = () => {
    if (!isValidDateKey(nifasStart) || !isValidDateKey(nifasEnd)) return;
    if (nifasEnd < nifasStart) return;
    if (editingNifasId) {
      setPostpartumPeriods((prev) =>
        prev.map((p) =>
          p.id === editingNifasId
            ? { ...p, startDate: nifasStart, endDate: nifasEnd }
            : p
        )
      );
      setEditingNifasId(null);
    } else {
      setPostpartumPeriods((prev) => [
        ...prev,
        {
          id: `nifas_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          category: 'postpartum',
          mode: 'range',
          isEstimated: false,
          label: 'Postpartum bleeding (Nifas)',
          startDate: nifasStart,
          endDate: nifasEnd,
          createdAt: new Date().toISOString(),
        },
      ]);
    }
    setNifasStart('');
    setNifasEnd('');
  };

  const canProceed = () => {
    if (stepId === 'profile') {
      return name.trim().length > 0;
    }
    if (stepId === 'features') {
      return anyModuleEnabled;
    }
    if (stepId === 'qaza-start') {
      const hasValidDob =
        startOption === 'custom'
          ? !dateOfBirth || (isValidDateKey(dateOfBirth) && dateOfBirth <= todayKey)
          : isValidDateKey(dateOfBirth) && dateOfBirth <= todayKey;
      return hasValidDob && isValidDateKey(qazaStartDate) && qazaStartDate <= todayKey;
    }
    if (stepId === 'qaza-estimate') {
      return estimationConfirmed;
    }
    return true;
  };

  const goNext = () => {
    const nextIdx = currentStepIndex + 1;
    if (nextIdx < activeSteps.length) {
      setStepId(activeSteps[nextIdx]!);
    }
  };

  const goBack = () => {
    const prevIdx = currentStepIndex - 1;
    if (prevIdx >= 0) {
      setStepId(activeSteps[prevIdx]!);
    }
  };

  const handleFinish = async () => {
    if (!name.trim()) return;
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
        dateOfBirth: isValidDateKey(dateOfBirth) ? dateOfBirth : '',
        gender,
        exemptionTrackingEnabled,
        enabledModules,
        theme,
        qazaStartOption: startOption,
        qazaStartDate: enabledModules.qaza ? qazaStartDate : todayKey,
        estimation: enabledModules.qaza
          ? {
              qazaStartDate,
              todayDateKey: todayKey,
              baseClassification: 'estimated-missed',
              estimatedAlreadyCompletedPercent: estimatedCompletedPercent,
              knownCompletedRanges: knownRanges,
              knownAlreadyCompletedCounts: knownCounts,
              exemptions: effectiveExemptions,
            }
          : undefined,
        goalSettings,
        todayDateKey: todayKey,
      });

      if (newlyUnlocked.length > 0) {
        enqueueCelebrations(newlyUnlocked);
      }
      pushToast({
        title: `Assalamu Alaikum, ${name.trim()}`,
        description: 'Your personal Salah Journal is ready and saved locally.',
      });
      onComplete();
    } finally {
      setSubmitting(false);
    }
  };

  const enabledFeatureNames = [
    enabledModules.dailySalah && 'Daily Salah',
    enabledModules.qaza && 'Qaza Prayers',
    enabledModules.adhkar && 'Adhkar & Dhikr',
    enabledModules.quran && 'Quran Reading',
  ].filter(Boolean) as string[];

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
              <h1 className="text-2xl sm:text-3xl font-bold leading-none">
                Salah Journal
              </h1>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                A calm, private daily companion for worship and reflection
              </p>
            </div>
          </div>
        </div>

        {/* Dynamic Step Progress Indicator */}
        <div className="mb-6">
          <div className="flex items-center justify-between gap-1.5">
            {activeSteps.map((sId, idx) => {
              const active = idx === currentStepIndex;
              const done = idx < currentStepIndex;
              return (
                <div key={sId} className="flex-1 flex flex-col items-center gap-1.5">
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
                    {idx + 1}. {STEP_META[sId]}
                  </span>
                </div>
              );
            })}
          </div>
          <p className="sm:hidden text-xs text-[var(--text-secondary)] mt-2 text-center font-medium">
            Step {currentStepIndex + 1} of {activeSteps.length}: {STEP_META[stepId]}
          </p>
        </div>

        {/* Main Card */}
        <div className="journal-card p-5 sm:p-8 relative overflow-hidden">
          <ThemeCornerMotif
            theme={theme}
            className="w-28 h-28 absolute -top-2 -right-2 opacity-50 pointer-events-none"
          />

          <AnimatePresence mode="wait">
            <motion.div
              key={stepId}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="relative z-10 space-y-6"
            >
              {/* STEP 1: WELCOME, GOOGLE SIGN-IN & THEME */}
              {stepId === 'welcome' && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-3xl sm:text-4xl font-bold">
                      Welcome to Salah Journal
                    </h2>
                    <p className="text-sm text-[var(--text-secondary)] mt-1">
                      Keep your prayers, Adhkar, and Quran reading private on this device — or connect Google to access your journal across devices.
                    </p>
                  </div>

                  {/* Clean Returning-User Recovery Screen OR Welcome Sign-In Options */}
                  {googleRestorePrompt?.hasRemoteBackup ? (
                    <div className="journal-card-soft p-5 space-y-4 border border-[var(--accent-primary)]/40">
                      <div className="flex items-start gap-3">
                        <KeyRound className="w-5 h-5 text-[var(--accent-primary)] shrink-0 mt-0.5" />
                        <div>
                          <h3 className="text-xl font-bold">Restore Your Saved Journal</h3>
                          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
                            We found your existing Salah Journal backup for{' '}
                            <strong>{googleRestorePrompt.email}</strong>. Enter your recovery passphrase to restore all your progress and skip setup.
                          </p>
                        </div>
                      </div>
                      <label className="block text-xs">
                        <span className="block font-semibold text-[var(--text-secondary)] mb-1">
                          Recovery Passphrase
                        </span>
                        <input
                          type="password"
                          value={googlePassphrase}
                          onChange={(e) => setGooglePassphrase(e.target.value)}
                          placeholder="Enter your recovery passphrase"
                          className="journal-input"
                          autoFocus
                        />
                      </label>
                      {googleNotice && (
                        <p className="text-xs text-[var(--status-missed)]">{googleNotice}</p>
                      )}
                      <div className="flex flex-wrap gap-2.5">
                        <button
                          type="button"
                          disabled={googleBusy}
                          onClick={handleRestoreFromGoogle}
                          className="btn-primary"
                        >
                          <Check className="w-4 h-4" />
                          {googleBusy ? 'Restoring…' : 'Restore My Journal'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setGoogleRestorePrompt(null);
                            setGoogleNotice(null);
                          }}
                          className="btn-ghost"
                        >
                          Start Fresh Instead
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="journal-card-soft p-4 sm:p-5 space-y-3">
                        <div className="flex flex-col sm:flex-row gap-2.5">
                          <button
                            type="button"
                            disabled={googleBusy}
                            onClick={handleContinueWithGoogle}
                            className="btn-secondary flex-1"
                          >
                            <Cloud className="w-4 h-4" />
                            {googleBusy ? 'Connecting…' : 'Continue with Google'}
                          </button>
                          <button
                            type="button"
                            onClick={goNext}
                            className="btn-primary flex-1"
                          >
                            Continue without an account
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        </div>

                        {googleRestorePrompt && !googleRestorePrompt.hasRemoteBackup && (
                          <p className="text-xs text-[var(--status-done)] font-medium">
                            Signed in as <strong>{googleRestorePrompt.email}</strong>. Choose your favorite theme below and continue to set up your new journal.
                          </p>
                        )}
                        {googleNotice && (
                          <p className="text-xs text-[var(--text-secondary)] bg-[var(--bg-surface)] rounded-xl px-3 py-2 border border-[var(--border-subtle)]">
                            {googleNotice}
                          </p>
                        )}
                      </div>

                      {/* Theme Collection */}
                      <div className="space-y-3">
                        <div>
                          <h3 className="text-xl font-bold">Choose Your Journal Theme</h3>
                          <p className="text-xs text-[var(--text-muted)]">
                            You can switch themes anytime later without affecting your data.
                          </p>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          {THEME_LIST.map((t) => {
                            const selected = theme === t.id;
                            return (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() => setTheme(t.id)}
                                className={`text-left rounded-2xl p-4 border-2 transition-all cursor-pointer relative overflow-hidden ${
                                  selected
                                    ? 'border-[var(--accent-primary)] shadow-md scale-[1.01]'
                                    : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                                }`}
                                style={{ backgroundColor: t.swatches[0] }}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <p
                                      className="font-journal text-2xl font-bold leading-tight"
                                      style={{ color: t.swatches[3] }}
                                    >
                                      {t.name}
                                    </p>
                                    <p
                                      className="text-xs font-medium mt-0.5 opacity-85"
                                      style={{ color: t.swatches[3] }}
                                    >
                                      {t.tagline}
                                    </p>
                                  </div>
                                  <span
                                    className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                                    style={{
                                      backgroundColor: selected ? t.swatches[3] : t.swatches[1],
                                      color: selected ? '#fff' : t.swatches[3],
                                    }}
                                  >
                                    {selected ? (
                                      <Check className="w-4 h-4" />
                                    ) : (
                                      <ThemeMiniBadgeIcon theme={t.id} className="w-4 h-4" />
                                    )}
                                  </span>
                                </div>
                                <div
                                  className="mt-3 rounded-xl p-2.5 border flex items-center justify-between"
                                  style={{
                                    backgroundColor: '#ffffff',
                                    borderColor: t.swatches[1],
                                  }}
                                >
                                  <div className="flex items-center gap-1.5">
                                    {[1, 2, 3, 4, 5].map((i) => (
                                      <span
                                        key={i}
                                        className="w-2.5 h-2.5 rounded-full"
                                        style={{
                                          backgroundColor: i <= 3 ? t.swatches[3] : 'transparent',
                                          border: `1.5px solid ${t.swatches[3]}`,
                                        }}
                                      />
                                    ))}
                                  </div>
                                  <span
                                    className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                                    style={{
                                      backgroundColor: t.swatches[1],
                                      color: t.swatches[3],
                                    }}
                                  >
                                    Preview
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* STEP 2: PROFILE PERSONALIZATION (Name + Gender — No DOB unless Qaza is enabled!) */}
              {stepId === 'profile' && (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-3xl font-bold">Tell Us About You</h2>
                    <p className="text-sm text-[var(--text-secondary)] mt-1">
                      Personalize your greeting and relevant features. Everything can be changed later in Settings.
                    </p>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label htmlFor="onb-name" className="block text-sm font-medium mb-1.5">
                        Your Name
                      </label>
                      <input
                        id="onb-name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Enter your first name"
                        className="journal-input"
                        autoFocus
                      />
                    </div>

                    <div className="space-y-2">
                      <p className="text-sm font-medium">Gender</p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {(
                          [
                            {
                              id: 'female',
                              label: 'Female',
                              desc: 'Includes menstrual & postpartum exemption tools',
                            },
                            {
                              id: 'male',
                              label: 'Male',
                              desc: 'Hides menstrual & postpartum features',
                            },
                            {
                              id: 'prefer-not-to-say',
                              label: 'Prefer not to say',
                              desc: 'Optional exemption tools available below',
                            },
                          ] as const
                        ).map((opt) => {
                          const selected = gender === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => handleSelectGender(opt.id)}
                              className={`text-left rounded-2xl p-3.5 border-2 transition-all cursor-pointer ${
                                selected
                                  ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]/55'
                                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                              }`}
                            >
                              <p className="font-semibold text-sm">{opt.label}</p>
                              <p className="text-[11px] text-[var(--text-muted)] mt-0.5 leading-snug">
                                {opt.desc}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {gender === 'prefer-not-to-say' && (
                      <div className="journal-card-soft p-3.5 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-medium">Enable prayer exemption tracking</p>
                          <p className="text-xs text-[var(--text-muted)]">
                            Optionally show menstrual and postpartum exemption tools.
                          </p>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={exemptionTrackingEnabled}
                          aria-label="Enable prayer exemption tracking"
                          onClick={() => setExemptionTrackingEnabled((v) => !v)}
                          className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
                            exemptionTrackingEnabled
                              ? 'bg-[var(--accent-primary)]'
                              : 'bg-[var(--border-strong)]'
                          }`}
                        >
                          <span
                            className={`block w-5 h-5 rounded-full bg-white shadow transition-transform mx-1 ${
                              exemptionTrackingEnabled ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>
                    )}

                    <div className="flex items-start gap-2.5 text-xs text-[var(--text-muted)] pt-1">
                      <Lock className="w-4 h-4 shrink-0 mt-0.5 text-[var(--accent-primary)]" />
                      <span>
                        Stored locally on your device, and protected with encryption if you choose to connect Google later.
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: OPTIONAL TRACKING FEATURES */}
              {stepId === 'features' && (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-3xl font-bold">What Would You Like to Track?</h2>
                    <p className="text-sm text-[var(--text-secondary)] mt-1">
                      Choose the features that fit your daily routine. You can change these anytime in Settings without losing your history.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(
                      [
                        {
                          key: 'dailySalah',
                          title: 'Daily Salah',
                          desc: 'Track your five daily prayers with one tap and gentle daily reviews.',
                          icon: CalendarCheck2,
                        },
                        {
                          key: 'qaza',
                          title: 'Qaza Prayers',
                          desc: 'Estimate past missed prayers, plan a comfortable pace, and track recovery.',
                          icon: BookOpen,
                        },
                        {
                          key: 'adhkar',
                          title: 'Adhkar & Dhikr',
                          desc: 'Authentic morning, evening, and after-Salah Adhkar plus custom Tasbih.',
                          icon: BookMarked,
                        },
                        {
                          key: 'quran',
                          title: 'Quran Reading',
                          desc: 'Complete Quran reader with Tajweed, Tafsir, audio, and daily Ayah goals.',
                          icon: BookOpenText,
                        },
                      ] as const
                    ).map((mod) => {
                      const active = enabledModules[mod.key];
                      const Icon = mod.icon;
                      return (
                        <button
                          key={mod.key}
                          type="button"
                          role="checkbox"
                          aria-checked={active}
                          onClick={() => handleToggleModule(mod.key)}
                          className={`text-left rounded-2xl p-4 border-2 transition-all cursor-pointer flex items-start gap-3 ${
                            active
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]/50'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] opacity-75'
                          }`}
                        >
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                              active
                                ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)]'
                                : 'bg-[var(--bg-surface-alt)] text-[var(--text-muted)]'
                            }`}
                          >
                            <Icon className="w-5 h-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-semibold text-sm">{mod.title}</p>
                              <span
                                className={`w-5 h-5 rounded-full flex items-center justify-center border ${
                                  active
                                    ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-white'
                                    : 'border-[var(--border-strong)]'
                                }`}
                              >
                                {active && <Check className="w-3 h-3" />}
                              </span>
                            </div>
                            <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                              {mod.desc}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {!anyModuleEnabled && (
                    <p className="text-xs text-[var(--status-missed)]">
                      Please select at least one feature to continue.
                    </p>
                  )}

                  {!enabledModules.qaza && anyModuleEnabled && (
                    <div className="journal-card-soft p-3.5 text-xs text-[var(--text-secondary)] flex items-start gap-2">
                      <Info className="w-4 h-4 text-[var(--accent-primary)] shrink-0 mt-0.5" />
                      <span>
                        Since Qaza prayers is turned off, we&apos;ll skip Qaza setup and take you straight to your personalized dashboard. You can enable Qaza tracking anytime in Settings.
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* CONDITIONAL QAZA STEP A: DATE OF BIRTH & STARTING DATE */}
              {stepId === 'qaza-start' && (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-3xl font-bold">When Should Your Qaza Tracking Begin?</h2>
                    <p className="text-sm text-[var(--text-secondary)] mt-1">
                      Enter your date of birth to calculate from age 7 or age 10, or choose any custom date.
                    </p>
                  </div>

                  <DatePickerInput
                    id="onb-dob"
                    label="Date of Birth"
                    value={dateOfBirth}
                    min="1920-01-01"
                    max={todayKey}
                    onChange={setDateOfBirth}
                    required={startOption !== 'custom'}
                  />

                  {userAge !== null && isValidDateKey(dateOfBirth) && dateOfBirth <= todayKey && (
                    <div className="journal-card-soft p-3.5 flex items-center gap-3 text-sm">
                      <Calendar className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                      <span>
                        Current age: <strong className="font-rounded">{userAge} years old</strong> ({formatShortDate(dateOfBirth)})
                      </span>
                    </div>
                  )}

                  <div className="space-y-2.5">
                    {(
                      [
                        {
                          id: 'age7',
                          title: 'Start tracking from my 7th birthday',
                          desc: isValidDateKey(dateOfBirth)
                            ? `Calculated start date: ${formatShortDate(calculateQazaStartDate(dateOfBirth, 'age7', undefined, todayKey))}`
                            : 'Select your date of birth above to calculate',
                        },
                        {
                          id: 'age10',
                          title: 'Start tracking from my 10th birthday',
                          desc: isValidDateKey(dateOfBirth)
                            ? `Calculated start date: ${formatShortDate(calculateQazaStartDate(dateOfBirth, 'age10', undefined, todayKey))}`
                            : 'Select your date of birth above to calculate',
                        },
                        {
                          id: 'custom',
                          title: 'Choose a custom starting date',
                          desc: 'Pick any specific date you want your Qaza journal to begin from.',
                        },
                      ] as const
                    ).map((opt) => {
                      const selected = startOption === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setStartOption(opt.id)}
                          className={`w-full text-left rounded-2xl p-4 border-2 transition-all cursor-pointer flex items-center justify-between gap-3 ${
                            selected
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]/50'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          <div>
                            <p className="font-semibold text-sm sm:text-base">{opt.title}</p>
                            <p className="text-xs text-[var(--text-secondary)] mt-0.5">{opt.desc}</p>
                          </div>
                          <span
                            className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                              selected
                                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                                : 'border-[var(--border-strong)]'
                            }`}
                          >
                            {selected && <Check className="w-3 h-3" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {startOption === 'custom' && (
                    <div className="journal-card-soft p-4">
                      <DatePickerInput
                        id="onb-custom-start"
                        label="Custom Starting Date"
                        value={customStartDate}
                        max={todayKey}
                        onChange={setCustomStartDate}
                        required
                      />
                    </div>
                  )}

                  <div className="rounded-2xl bg-[var(--accent-warm-soft)] border border-[var(--border-subtle)] p-4 flex items-start gap-3 text-xs sm:text-sm text-[var(--text-secondary)]">
                    <Info className="w-4 h-4 text-[var(--accent-warm)] shrink-0 mt-0.5" />
                    <p>
                      The selected age or date is purely a <strong>personal tracking assumption</strong> to help organize your journal — not a religious ruling about when Salah becomes obligatory.
                    </p>
                  </div>
                </div>
              )}

              {/* CONDITIONAL QAZA STEP B: CALCULATE MISSED PRAYERS & EXEMPTIONS */}
              {stepId === 'qaza-estimate' && (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-3xl font-bold">Calculate Your Missed Prayers</h2>
                    <p className="text-sm text-[var(--text-secondary)] mt-1">
                      Based on <strong>{formatShortDate(qazaStartDate)}</strong> through yesterday, here is your starting balance before any adjustments.
                    </p>
                  </div>

                  {/* Simplified 4-Card Summary */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="journal-card-soft p-3.5 text-center">
                      <p className="text-[11px] font-medium text-[var(--text-muted)]">Total Prayer Days</p>
                      <p className="font-rounded font-bold text-xl mt-0.5">
                        {estimationPreview.totalHistoricalDays.toLocaleString()}
                      </p>
                      <p className="text-[10px] text-[var(--text-muted)]">
                        {(estimationPreview.totalHistoricalDays * 5).toLocaleString()} individual prayers
                      </p>
                    </div>
                    <div className="journal-card-soft p-3.5 text-center">
                      <p className="text-[11px] font-medium text-[var(--text-muted)]">Exempt Days</p>
                      <p className="font-rounded font-bold text-xl mt-0.5">
                        {estimationPreview.exemptDays.toLocaleString()}
                      </p>
                      <p className="text-[10px] text-[var(--text-muted)]">
                        {estimationPreview.exemptSlots.toLocaleString()} exempt prayers
                      </p>
                    </div>
                    <div className="journal-card-soft p-3.5 text-center">
                      <p className="text-[11px] font-medium text-[var(--text-muted)]">Previously Completed</p>
                      <p className="font-rounded font-bold text-xl mt-0.5 text-[var(--status-done)]">
                        {estimationPreview.completedSlots.toLocaleString()}
                      </p>
                      <p className="text-[10px] text-[var(--text-muted)]">individual prayers</p>
                    </div>
                    <div className="rounded-2xl border border-[var(--accent-primary)] bg-[var(--accent-soft)]/55 p-3.5 text-center">
                      <p className="text-[11px] font-semibold text-[var(--accent-primary)]">Remaining Qaza</p>
                      <p className="font-rounded font-bold text-xl mt-0.5 text-[var(--accent-primary)]">
                        {estimationPreview.estimatedMissedSlots.toLocaleString()}
                      </p>
                      <p className="text-[10px] text-[var(--text-secondary)] font-medium">
                        ≈ {remainingFullDaysPreview.toLocaleString()} full prayer days
                      </p>
                    </div>
                  </div>

                  {/* Per-Prayer Breakdown Strip */}
                  <div className="grid grid-cols-5 gap-2 text-center text-xs">
                    {PRAYER_TYPES.map((p) => (
                      <div key={p} className="bg-[var(--bg-surface-alt)] rounded-xl py-2 px-1">
                        <p className="text-[10px] text-[var(--text-muted)]">{PRAYER_LABELS[p]}</p>
                        <p className="font-rounded font-bold text-sm">
                          {estimationPreview.estimatedMissedByPrayer[p].toLocaleString()}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Historical Exemptions Section — ONLY shown when exemptionTrackingEnabled is true! */}
                  {exemptionTrackingEnabled && (
                    <div className="journal-card-soft p-4 sm:p-5 space-y-4">
                      <div>
                        <h3 className="text-xl font-bold flex items-center gap-2">
                          <HeartHandshake className="w-5 h-5 text-[var(--accent-primary)]" />
                          Adjust your missed prayer estimate
                        </h3>
                        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                          Optionally exclude historical days when prayers were not obligatory. Stored locally on your device, and protected with encryption if you enable optional Google sync.
                        </p>
                      </div>

                      {/* Toggle 1: Menstruation */}
                      <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 space-y-3.5">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold">Menstruation</p>
                            <p className="text-xs text-[var(--text-muted)]">
                              Automatically estimate historical menstrual days without entering every cycle manually.
                            </p>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={enableMenstruationEstimate}
                            aria-label="Menstruation historical exemption"
                            onClick={() => {
                              const next = !enableMenstruationEstimate;
                              setEnableMenstruationEstimate(next);
                              if (next && !mensExactDate && qazaStartDate) {
                                setMensExactDate(qazaStartDate);
                                setMensApproxYear(getYearOfDateKey(qazaStartDate));
                              }
                            }}
                            className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
                              enableMenstruationEstimate
                                ? 'bg-[var(--accent-primary)]'
                                : 'bg-[var(--border-strong)]'
                            }`}
                          >
                            <span
                              className={`block w-5 h-5 rounded-full bg-white shadow transition-transform mx-1 ${
                                enableMenstruationEstimate ? 'translate-x-5' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>

                        {enableMenstruationEstimate && (
                          <div className="space-y-3.5 pt-2 border-t border-[var(--border-subtle)]">
                            <div className="space-y-2">
                              <p className="text-xs font-semibold text-[var(--text-secondary)]">
                                First menstrual period
                              </p>
                              <div className="inline-flex flex-wrap gap-1.5 rounded-xl bg-[var(--bg-surface-alt)] p-1 border border-[var(--border-subtle)] text-xs">
                                {(
                                  [
                                    { id: 'age', label: 'Approximate age' },
                                    { id: 'month-year', label: 'Month & year' },
                                    { id: 'exact', label: 'Exact date' },
                                  ] as const
                                ).map((opt) => (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => setMensPrecision(opt.id)}
                                    className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                                      mensPrecision === opt.id
                                        ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)]'
                                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                                    }`}
                                  >
                                    {opt.label}
                                  </button>
                                ))}
                              </div>

                              {mensPrecision === 'exact' && (
                                <DatePickerInput
                                  label="Exact first period date"
                                  value={mensExactDate}
                                  min={dateOfBirth || '1920-01-01'}
                                  max={yesterdayKey}
                                  onChange={setMensExactDate}
                                />
                              )}

                              {mensPrecision === 'month-year' && (
                                <div className="grid grid-cols-2 gap-2.5">
                                  <label className="text-xs">
                                    <span className="block text-[var(--text-muted)] mb-1">Month</span>
                                    <select
                                      aria-label="First period approximate month"
                                      value={mensApproxMonth}
                                      onChange={(e) => setMensApproxMonth(Number(e.target.value))}
                                      className="journal-input !min-h-[42px] text-sm"
                                    >
                                      {[
                                        'January', 'February', 'March', 'April', 'May', 'June',
                                        'July', 'August', 'September', 'October', 'November', 'December',
                                      ].map((mName, idx) => (
                                        <option key={mName} value={idx + 1}>{mName}</option>
                                      ))}
                                    </select>
                                  </label>
                                  <label className="text-xs">
                                    <span className="block text-[var(--text-muted)] mb-1">Year</span>
                                    <select
                                      aria-label="First period approximate year"
                                      value={mensApproxYear}
                                      onChange={(e) => setMensApproxYear(Number(e.target.value))}
                                      className="journal-input !min-h-[42px] text-sm"
                                    >
                                      {Array.from(
                                        {
                                          length: Math.max(
                                            1,
                                            getYearOfDateKey(yesterdayKey) -
                                              (isValidDateKey(dateOfBirth)
                                                ? getYearOfDateKey(dateOfBirth) + 7
                                                : 1940) +
                                              1
                                          ),
                                        },
                                        (_, i) => getYearOfDateKey(yesterdayKey) - i
                                      ).map((yr) => (
                                        <option key={yr} value={yr}>{yr}</option>
                                      ))}
                                    </select>
                                  </label>
                                </div>
                              )}

                              {mensPrecision === 'age' && (
                                <label className="block text-xs max-w-[200px]">
                                  <span className="block text-[var(--text-muted)] mb-1">
                                    Approximate age (years)
                                  </span>
                                  <input
                                    type="number"
                                    aria-label="Approximate age at first menstrual period"
                                    min={7}
                                    max={60}
                                    value={mensApproxAge}
                                    onChange={(e) =>
                                      setMensApproxAge(
                                        Math.max(7, Math.min(60, Number(e.target.value) || 12))
                                      )
                                    }
                                    className="journal-input !min-h-[42px] text-sm"
                                  />
                                </label>
                              )}

                              {resolvedMenstruationStart.disclosure && (
                                <p className="text-[11px] text-[var(--text-secondary)] bg-[var(--accent-soft)]/50 rounded-xl px-3 py-2 flex items-start gap-2">
                                  <Info className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0 mt-0.5" />
                                  <span>{resolvedMenstruationStart.disclosure}</span>
                                </p>
                              )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <label className="text-xs">
                                <span className="block text-[var(--text-primary)] font-medium mb-1">
                                  Average menstrual bleeding duration (days)
                                </span>
                                <input
                                  type="number"
                                  min={1}
                                  max={15}
                                  value={mensDurationDays}
                                  onChange={(e) =>
                                    setMensDurationDays(
                                      Math.max(1, Math.min(15, Number(e.target.value) || 6))
                                    )
                                  }
                                  className="journal-input !min-h-[42px] text-sm"
                                />
                              </label>
                              <label className="text-xs">
                                <span className="block text-[var(--text-primary)] font-medium mb-1">
                                  Average menstrual cycle length (days)
                                </span>
                                <input
                                  type="number"
                                  min={20}
                                  max={45}
                                  value={mensCycleLenDays}
                                  onChange={(e) =>
                                    setMensCycleLenDays(
                                      Math.max(20, Math.min(45, Number(e.target.value) || 28))
                                    )
                                  }
                                  className="journal-input !min-h-[42px] text-sm"
                                />
                              </label>
                            </div>

                            <p className="text-[11px] text-[var(--text-muted)]">
                              Estimated historical menstrual days: <strong>{exemptionBreakdown.menstrualDays.toLocaleString()}</strong>. Historical estimates do not create future exemptions.
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Toggle 2: Postpartum bleeding (Nifas) */}
                      <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 space-y-3.5">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold">Postpartum bleeding (Nifas)</p>
                            <p className="text-xs text-[var(--text-muted)]">
                              Enter your actual applicable postpartum start and end dates (no fixed duration assumed).
                            </p>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={enablePostpartum}
                            aria-label="Postpartum bleeding (Nifas) exemption"
                            onClick={() => setEnablePostpartum((v) => !v)}
                            className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
                              enablePostpartum
                                ? 'bg-[var(--accent-primary)]'
                                : 'bg-[var(--border-strong)]'
                            }`}
                          >
                            <span
                              className={`block w-5 h-5 rounded-full bg-white shadow transition-transform mx-1 ${
                                enablePostpartum ? 'translate-x-5' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>

                        {enablePostpartum && (
                          <div className="space-y-3 pt-2 border-t border-[var(--border-subtle)]">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <DatePickerInput
                                label="Start date"
                                value={nifasStart}
                                min={qazaStartDate || undefined}
                                max={yesterdayKey}
                                onChange={setNifasStart}
                              />
                              <DatePickerInput
                                label="End date"
                                value={nifasEnd}
                                min={nifasStart || qazaStartDate || undefined}
                                max={yesterdayKey}
                                onChange={setNifasEnd}
                              />
                            </div>

                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={savePostpartumPeriod}
                                disabled={
                                  !isValidDateKey(nifasStart) ||
                                  !isValidDateKey(nifasEnd) ||
                                  nifasEnd < nifasStart
                                }
                                className="btn-secondary text-xs"
                              >
                                <Plus className="w-4 h-4" />
                                {editingNifasId
                                  ? 'Save postpartum period'
                                  : postpartumPeriods.length > 0
                                    ? 'Add another postpartum period'
                                    : 'Add postpartum period'}
                              </button>
                              {editingNifasId && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingNifasId(null);
                                    setNifasStart('');
                                    setNifasEnd('');
                                  }}
                                  className="btn-ghost text-xs"
                                >
                                  Cancel
                                </button>
                              )}
                            </div>

                            {postpartumPeriods.length > 0 && (
                              <div className="space-y-2 pt-1">
                                {postpartumPeriods.map((p, idx) => (
                                  <div
                                    key={p.id}
                                    className="rounded-xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                                  >
                                    <div>
                                      <span className="font-semibold">Postpartum #{idx + 1}</span>{' '}
                                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)] font-semibold">
                                        Confirmed
                                      </span>
                                      <p className="text-[var(--text-secondary)] mt-0.5">
                                        {formatDayMonthYear(p.startDate)} →{' '}
                                        {formatDayMonthYear(p.endDate || p.startDate)}
                                      </p>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingNifasId(p.id);
                                          setNifasStart(p.startDate);
                                          setNifasEnd(p.endDate || p.startDate);
                                        }}
                                        aria-label={`Edit postpartum period ${idx + 1}`}
                                        className="btn-ghost !min-h-[32px] !px-2 text-xs"
                                      >
                                        <Edit3 className="w-3.5 h-3.5" /> Edit
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setPostpartumPeriods((prev) =>
                                            prev.filter((x) => x.id !== p.id)
                                          )
                                        }
                                        aria-label={`Remove postpartum period ${idx + 1}`}
                                        className="btn-ghost !min-h-[32px] !px-2 text-[var(--status-missed)] text-xs"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" /> Remove
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {exemptionBreakdown.totalUniqueExemptDays > 0 && (
                        <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--accent-primary)]/40 px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
                          Combined unique exempt days excluded:{' '}
                          <strong className="text-[var(--text-primary)]">
                            {exemptionBreakdown.totalUniqueExemptDays.toLocaleString()} days
                          </strong>{' '}
                          ({(exemptionBreakdown.totalUniqueExemptDays * 5).toLocaleString()} prayers)
                          {exemptionBreakdown.overlapDays > 0 && (
                            <span>
                              {' '}— including {exemptionBreakdown.overlapDays.toLocaleString()} overlapping day
                              {exemptionBreakdown.overlapDays === 1 ? '' : 's'} counted once.
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Collapsible Advanced Historical Completion Adjustments */}
                  <div className="journal-card-soft p-4 space-y-3">
                    <button
                      type="button"
                      onClick={() => setShowAdvancedAdjustments((v) => !v)}
                      aria-expanded={showAdvancedAdjustments}
                      className="w-full flex items-center justify-between text-xs sm:text-sm font-semibold text-[var(--text-secondary)] cursor-pointer"
                    >
                      <span>Advanced historical adjustments (previously completed prayers — optional)</span>
                      {showAdvancedAdjustments ? (
                        <ChevronUp className="w-4 h-4 shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 shrink-0" />
                      )}
                    </button>

                    {showAdvancedAdjustments && (
                      <div className="space-y-4 pt-3 border-t border-[var(--border-subtle)]">
                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <label htmlFor="onb-pct" className="text-sm font-semibold">
                              Roughly what percentage did you already pray during this period?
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
                        </div>

                        <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2.5">
                          <p className="text-xs font-semibold text-[var(--text-secondary)]">
                            Exclude specific dates you prayed regularly (optional)
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
                            <DatePickerInput
                              ariaLabel="Completed period start date"
                              label="From"
                              value={newRangeStart}
                              min={qazaStartDate || undefined}
                              max={todayKey}
                              onChange={setNewRangeStart}
                            />
                            <DatePickerInput
                              ariaLabel="Completed period end date"
                              label="To"
                              value={newRangeEnd}
                              min={newRangeStart || qazaStartDate || undefined}
                              max={todayKey}
                              onChange={setNewRangeEnd}
                            />
                            <button
                              type="button"
                              onClick={addCompletedRange}
                              className="btn-secondary w-full"
                            >
                              <Plus className="w-4 h-4" /> Add Period
                            </button>
                          </div>
                          {knownRanges.length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-1">
                              {knownRanges.map((r) => (
                                <span
                                  key={r.id}
                                  className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                                >
                                  {formatDayMonthYear(r.startDate)} → {formatDayMonthYear(r.endDate)}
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

                        <div className="pt-3 border-t border-[var(--border-subtle)]">
                          <p className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
                            Qaza prayers you already made up before today (optional)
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
                                  className="journal-input !min-h-[42px] text-sm"
                                />
                              </label>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Confirmation Checkbox */}
                  <label className="flex items-start gap-2.5 text-sm cursor-pointer rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4">
                    <input
                      id="onb-confirm-estimate"
                      type="checkbox"
                      checked={estimationConfirmed}
                      onChange={(e) => setEstimationConfirmed(e.target.checked)}
                      className="w-4 h-4 mt-0.5 accent-[var(--accent-primary)] shrink-0"
                    />
                    <span className="text-xs sm:text-sm">
                      I confirm my starting Qaza balance of{' '}
                      <strong>{estimationPreview.estimatedMissedSlots.toLocaleString()} individual prayers</strong>{' '}
                      ({remainingFullDaysPreview.toLocaleString()} full prayer days). I know I can adjust any day or exemption later.
                    </span>
                  </label>
                </div>
              )}

              {/* CONDITIONAL QAZA STEP C: GOAL PACE SELECTION */}
              {stepId === 'qaza-pace' && (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-3xl font-bold">Choose Your Qaza Pace</h2>
                    <p className="text-sm text-[var(--text-secondary)] mt-1">
                      Current daily Salah always comes first. Select a comfortable pace to see your estimated timeline right away.
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    {presetPlans.map((plan) => {
                      const selected = selectedPlanId === plan.planId;
                      return (
                        <button
                          key={plan.planId}
                          type="button"
                          onClick={() => setSelectedPlanId(plan.planId)}
                          className={`w-full text-left rounded-2xl p-4 border-2 transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                            selected
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]/50'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          <div>
                            <p className="font-semibold text-base flex items-center gap-2">
                              <Compass className="w-4 h-4 text-[var(--accent-primary)]" />
                              {plan.title}
                            </p>
                            <p className="text-xs text-[var(--text-secondary)] mt-0.5">{plan.subtitle}</p>
                            <p className="text-[11px] text-[var(--text-muted)] mt-1">
                              {plan.dailyExtraTarget} extra prayers daily
                            </p>
                          </div>
                          <div className="sm:text-right">
                            <p className="font-rounded font-bold text-sm text-[var(--accent-primary)]">
                              {plan.isComplete
                                ? 'No Qaza remaining'
                                : formatDurationEstimate(
                                    plan.estimatedYears,
                                    plan.estimatedMonths,
                                    plan.estimatedDays,
                                    plan.estimatedRemainingDays
                                  )}
                            </p>
                            {plan.estimatedCompletionDate && !plan.isComplete && (
                              <p className="text-[11px] text-[var(--text-muted)]">
                                Est. {formatShortDate(plan.estimatedCompletionDate)}
                              </p>
                            )}
                          </div>
                        </button>
                      );
                    })}

                    <div
                      className={`rounded-2xl p-4 border-2 transition-all ${
                        selectedPlanId === 'custom'
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]/45'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => setSelectedPlanId('custom')}
                          className="text-left cursor-pointer"
                        >
                          <p className="font-semibold text-base">Custom Daily Extra Prayers</p>
                          <p className="text-xs text-[var(--text-secondary)]">
                            Choose any exact number of extra Qaza prayers per day.
                          </p>
                        </button>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            aria-label="Custom daily Qaza target"
                            min={1}
                            max={50}
                            value={customDailyTarget}
                            onFocus={() => setSelectedPlanId('custom')}
                            onChange={(e) => {
                              setSelectedPlanId('custom');
                              setCustomDailyTarget(Math.max(1, Math.min(50, Number(e.target.value) || 1)));
                            }}
                            className="w-20 journal-input !min-h-[40px] text-center font-rounded font-bold"
                          />
                          <span className="text-xs text-[var(--text-muted)]">/ day</span>
                        </div>
                      </div>
                      {selectedPlanId === 'custom' && (
                        <p className="text-xs text-[var(--accent-primary)] font-semibold mt-2">
                          Estimated completion:{' '}
                          {formatDurationEstimate(
                            customPreviewPlan.estimatedYears,
                            customPreviewPlan.estimatedMonths,
                            customPreviewPlan.estimatedDays,
                            customPreviewPlan.estimatedRemainingDays
                          )}
                          {customPreviewPlan.estimatedCompletionDate
                            ? ` (${formatShortDate(customPreviewPlan.estimatedCompletionDate)})`
                            : ''}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedPlanId('later')}
                      className={`w-full text-left rounded-2xl p-3.5 border-2 transition-all cursor-pointer ${
                        selectedPlanId === 'later'
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]/50'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                      }`}
                    >
                      <p className="font-semibold text-sm">Configure a goal later</p>
                      <p className="text-xs text-[var(--text-muted)]">
                        Start with a gentle default and customize anytime in Goal Planner.
                      </p>
                    </button>
                  </div>

                  {/* Live Recommended Breakdown */}
                  <div className="journal-card-soft p-4 space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[var(--text-primary)]">
                        Selected Pace Summary (Estimate)
                      </span>
                      <span className="font-rounded font-bold text-[var(--accent-primary)]">
                        {activeStep5Plan.dailyExtraTarget} extra prayers / day
                      </span>
                    </div>
                    <p className="text-[var(--text-secondary)]">
                      Remaining duration:{' '}
                      <strong>
                        {formatDurationEstimate(
                          activeStep5Plan.estimatedYears,
                          activeStep5Plan.estimatedMonths,
                          activeStep5Plan.estimatedDays,
                          activeStep5Plan.estimatedRemainingDays
                        )}
                      </strong>
                      {activeStep5Plan.estimatedCompletionDate
                        ? ` · Est. completion ${formatShortDate(activeStep5Plan.estimatedCompletionDate)}`
                        : ''}
                    </p>
                  </div>
                </div>
              )}

              {/* FINAL STEP: CONFIRMATION */}
              {stepId === 'confirm' && (
                <div className="space-y-5">
                  <div className="text-center space-y-2">
                    <div className="w-14 h-14 mx-auto rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-primary)] flex items-center justify-center">
                      <CheckCircle2 className="w-8 h-8" />
                    </div>
                    <h2 className="text-3xl font-bold">
                      Assalamu Alaikum, {name.trim() || 'Friend'}
                    </h2>
                    <p className="text-sm text-[var(--text-secondary)] max-w-lg mx-auto">
                      Your personalized journal is ready. Every tap saves automatically on this device.
                    </p>
                  </div>

                  <div className="journal-card-soft p-5 space-y-3 text-sm">
                    <div className="flex justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
                      <span className="text-[var(--text-muted)]">Selected Theme</span>
                      <span className="font-semibold capitalize">{theme.replace('-', ' ')}</span>
                    </div>
                    <div className="flex justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
                      <span className="text-[var(--text-muted)]">Tracking Features</span>
                      <span className="font-semibold text-right">
                        {enabledFeatureNames.join(', ')}
                      </span>
                    </div>
                    {enabledModules.qaza && (
                      <>
                        <div className="flex justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
                          <span className="text-[var(--text-muted)]">Qaza Start Date</span>
                          <span className="font-semibold">{formatShortDate(qazaStartDate)}</span>
                        </div>
                        <div className="flex justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
                          <span className="text-[var(--text-muted)]">Estimated Starting Qaza</span>
                          <span className="font-rounded font-bold text-[var(--accent-primary)]">
                            {remainingFullDaysPreview.toLocaleString()} full days ({estimationPreview.estimatedMissedSlots.toLocaleString()} prayers)
                          </span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-[var(--text-muted)]">Qaza Pace</span>
                          <span className="font-semibold">
                            {activeStep5Plan.dailyExtraTarget} / day (
                            {formatDurationEstimate(
                              activeStep5Plan.estimatedYears,
                              activeStep5Plan.estimatedMonths,
                              activeStep5Plan.estimatedDays,
                              activeStep5Plan.estimatedRemainingDays
                            )}
                            )
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Footer Navigation Buttons */}
          {!googleRestorePrompt?.hasRemoteBackup && (
            <div className="flex items-center justify-between gap-3 mt-8 pt-5 border-t border-[var(--border-subtle)]">
              {currentStepIndex > 0 ? (
                <button type="button" onClick={goBack} className="btn-ghost">
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
              ) : (
                <div />
              )}

              {stepId !== 'confirm' ? (
                <button
                  type="button"
                  disabled={!canProceed()}
                  onClick={goNext}
                  className="btn-primary"
                >
                  Continue <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleFinish}
                  className="btn-primary min-w-[190px]"
                >
                  <Sparkles className="w-4 h-4" />
                  {submitting ? 'Setting up…' : 'Open My Salah Journal'}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
