import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Cloud,
  Compass,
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
  type ExemptionCategory,
  type ExemptionPeriod,
  type GoalPlanId,
  type PrayerCounts,
  type QazaStartOption,
  type ThemeId,
} from '../../domain/types';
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
  formatShortDate,
  getTodayDateKey,
  isValidDateKey,
} from '../../utils/dates';
import { ThemeCornerMotif, ThemeMiniBadgeIcon } from '../../components/artwork/ThemeDecorations';
import { DatePickerInput } from '../../components/ui/DatePickerInput';

const TOTAL_STEPS = 6;

const STEP_LABELS = [
  'Theme',
  'Profile',
  'Start Date',
  'Missed Prayers',
  'Goal Pace',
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

  // Step 2: Profile (no hardcoded personal info or birth dates!)
  const [name, setName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');

  // Step 3: Qaza start date
  const [startOption, setStartOption] = useState<QazaStartOption>('age10');
  const [customStartDate, setCustomStartDate] = useState('');

  // Step 4: Calculate Your Missed Prayers (default 0% excluded so full calculated days appear immediately!)
  const [estimatedCompletedPercent, setEstimatedCompletedPercent] = useState(0);
  const [knownRanges, setKnownRanges] = useState<CompletedDateRange[]>([]);
  const [newRangeStart, setNewRangeStart] = useState('');
  const [newRangeEnd, setNewRangeEnd] = useState('');
  const [knownCounts, setKnownCounts] = useState<PrayerCounts>(createEmptyPrayerCounts());

  // Exemptions
  const [exemptions, setExemptions] = useState<ExemptionPeriod[]>([]);
  const [useRecurringCycle, setUseRecurringCycle] = useState(false);
  const [recurringStart, setRecurringStart] = useState('');
  const [recurringDaysPerCycle, setRecurringDaysPerCycle] = useState(6);
  const [recurringCycleLen, setRecurringCycleLen] = useState(28);

  const [exCat, setExCat] = useState<ExemptionCategory>('menstruation');
  const [exStart, setExStart] = useState('');
  const [exEnd, setExEnd] = useState('');
  const [exLabel, setExLabel] = useState('');
  const [estimationConfirmed, setEstimationConfirmed] = useState(false);

  // Step 5: Goal pace selection
  const [selectedPlanId, setSelectedPlanId] = useState<GoalPlanId | 'later'>('balanced');
  const [customDailyTarget, setCustomDailyTarget] = useState(5);

  // Optional Google Sign-In during onboarding (restore existing Drive backup or continue without account)
  const [googleRestorePrompt, setGoogleRestorePrompt] = useState<{
    email: string;
    hasRemoteBackup: boolean;
  } | null>(null);
  const [googlePassphrase, setGooglePassphrase] = useState('');
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);

  const handleContinueWithGoogle = async () => {
    setGoogleBusy(true);
    setGoogleError(null);
    try {
      const cid = await getConfiguredGoogleClientId();
      if (!cid) {
        setGoogleError(
          'Google Sign-In is not configured with a Client ID yet. Choose "Continue without an account" to start right away, or configure your OAuth Client ID in Settings.'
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
    } catch (err) {
      setGoogleError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleRestoreFromGoogle = async () => {
    if (googlePassphrase.trim().length < 6) {
      setGoogleError('Enter your sync passphrase (at least 6 characters).');
      return;
    }
    setGoogleBusy(true);
    setGoogleError(null);
    try {
      const res = await runGoogleDriveSync({ passphrase: googlePassphrase.trim() });
      if (res.ok && res.restoredFromCloud) {
        pushToast({
          title: 'Journal restored from Google Drive',
          description: 'Welcome back — all your synchronized progress is ready.',
        });
        onComplete();
      } else if (res.error) {
        setGoogleError(res.error);
      }
    } finally {
      setGoogleBusy(false);
    }
  };

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  const userAge = useMemo(
    () => (isValidDateKey(dateOfBirth) ? calculateAge(dateOfBirth, todayKey) : null),
    [dateOfBirth, todayKey]
  );

  const qazaStartDate = useMemo(() => {
    if (startOption === 'custom') {
      return isValidDateKey(customStartDate) ? customStartDate : '';
    }
    if (!isValidDateKey(dateOfBirth)) return '';
    return calculateQazaStartDate(dateOfBirth, startOption, undefined, todayKey);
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

  // Live automatic calculation from selected starting date through yesterday
  const estimationPreview = useMemo(() => {
    if (!isValidDateKey(qazaStartDate)) {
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
    if (!isValidDateKey(qazaStartDate) || !isValidDateKey(dateOfBirth)) return;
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
          baseClassification: 'estimated-missed',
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
        description: 'Your personal offline Salah Journal is ready.',
      });
      onComplete();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] py-6 px-4 sm:px-6 lg:px-8 flex flex-col items-center justify-center safe-top safe-bottom">
      <div className="w-full max-w-3xl">
        {/* Header Brand (no demo buttons — clean production onboarding for real users) */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-primary)] flex items-center justify-center border border-[var(--border-subtle)]">
              <ThemeMiniBadgeIcon theme={theme} className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold leading-none">Salah Journal</h1>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                Private, offline-first Salah, Qaza, Adhkar &amp; Quran planner
              </p>
            </div>
          </div>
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
            className="w-28 h-28 absolute -top-2 -right-2 opacity-35 sm:opacity-65"
          />

          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.16 }}
              className="relative z-10"
            >
              {/* STEP 1: THEME + OPTIONAL GOOGLE SIGN-IN */}
              {step === 1 && (
                <div className="space-y-5">
                  {/* Optional Account Choice: Continue with Google OR Continue without an account */}
                  <div className="journal-card-soft p-4 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold">
                          Optional Cross-Device Sync
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          Sign in with Google to restore an existing encrypted journal from your personal Google Drive, or continue privately without an account.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={googleBusy}
                          onClick={handleContinueWithGoogle}
                          className="btn-secondary !min-h-[40px] text-xs"
                        >
                          <Cloud className="w-4 h-4" />
                          {googleBusy ? 'Connecting…' : 'Continue with Google'}
                        </button>
                      </div>
                    </div>

                    {googleRestorePrompt && (
                      <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--accent-primary)] p-3 space-y-2 text-xs">
                        <p className="font-semibold">
                          Signed in as {googleRestorePrompt.email}
                        </p>
                        {googleRestorePrompt.hasRemoteBackup ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <KeyRound className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                            <input
                              type="password"
                              value={googlePassphrase}
                              onChange={(e) => setGooglePassphrase(e.target.value)}
                              placeholder="Enter your sync passphrase to restore"
                              className="journal-input !w-auto flex-1 !min-h-[38px] text-xs"
                            />
                            <button
                              type="button"
                              disabled={googleBusy}
                              onClick={handleRestoreFromGoogle}
                              className="btn-primary !min-h-[38px] text-xs"
                            >
                              Restore My Journal
                            </button>
                          </div>
                        ) : (
                          <p className="text-[var(--text-secondary)]">
                            No previous cloud backup found yet — continue below to set up your new journal and sync it afterward in Settings.
                          </p>
                        )}
                      </div>
                    )}

                    {googleError && (
                      <p className="text-xs text-[var(--status-missed)]">{googleError}</p>
                    )}
                  </div>

                  <div>
                    <h2 className="text-3xl font-bold">Choose Your Journal Theme</h2>
                    <p className="text-sm text-[var(--text-secondary)] mt-1">
                      Continue without an account anytime — pick a calm theme below and tap Continue.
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
                    <h2 className="text-3xl font-bold">About You</h2>
                    <p className="text-sm text-[var(--text-secondary)] mt-1">
                      Enter your name and date of birth so we can calculate your prayer timeline privately on this device.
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
                        placeholder="Enter your first name"
                        className="journal-input"
                        autoFocus
                      />
                    </div>

                    <DatePickerInput
                      id="onb-dob"
                      label="Date of Birth"
                      value={dateOfBirth}
                      min="1920-01-01"
                      max={todayKey}
                      onChange={setDateOfBirth}
                      required
                    />

                    {userAge !== null && isValidDateKey(dateOfBirth) && dateOfBirth <= todayKey && (
                      <div className="journal-card-soft p-4 flex items-center gap-3">
                        <Calendar className="w-5 h-5 text-[var(--accent-primary)] shrink-0" />
                        <div className="text-sm">
                          <p className="font-medium">
                            Current age: <span className="font-rounded font-bold">{userAge} years old</span>
                          </p>
                          <p className="text-xs text-[var(--text-muted)]">
                            Born {formatShortDate(dateOfBirth)}
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="flex items-start gap-2.5 text-xs text-[var(--text-muted)] pt-1">
                      <Lock className="w-4 h-4 shrink-0 mt-0.5 text-[var(--accent-primary)]" />
                      <span>
                        100% private. Everything saves automatically to your device only — no account or cloud server.
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: QAZA STARTING DATE */}
              {step === 3 && (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-3xl font-bold">When Would You Like to Start Counting?</h2>
                    <p className="text-sm text-[var(--text-secondary)] mt-1">
                      Choose the starting date for your missed prayer count. We will automatically count the calendar days between this date and yesterday.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3">
                    {[
                      {
                        id: 'age7' as const,
                        title: 'Start from my 7th birthday',
                        date: isValidDateKey(dateOfBirth)
                          ? calculateQazaStartDate(dateOfBirth, 'age7', undefined, todayKey)
                          : '',
                      },
                      {
                        id: 'age10' as const,
                        title: 'Start from my 10th birthday',
                        date: isValidDateKey(dateOfBirth)
                          ? calculateQazaStartDate(dateOfBirth, 'age10', undefined, todayKey)
                          : '',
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
                            {opt.id !== 'custom' && opt.date && (
                              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                                Starting date: <strong>{formatShortDate(opt.date)}</strong>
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
                      <DatePickerInput
                        id="onb-custom-start"
                        label="Custom Starting Date"
                        value={customStartDate}
                        max={todayKey}
                        onChange={setCustomStartDate}
                      />
                    </div>
                  )}

                  <div className="journal-card-soft p-4 flex items-start gap-3">
                    <Info className="w-5 h-5 text-[var(--accent-primary)] shrink-0 mt-0.5" />
                    <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                      <strong>Personal tracking note:</strong> Selecting age 7, age 10, or a custom date is simply a personal starting point for your journal, not a religious ruling about when Salah becomes obligatory.
                    </p>
                  </div>
                </div>
              )}

              {/* STEP 4: CALCULATE YOUR MISSED PRAYERS */}
              {step === 4 && (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-3xl font-bold">Calculate Your Missed Prayers</h2>
                    <p className="text-sm text-[var(--text-secondary)] mt-1">
                      From <strong>{isValidDateKey(qazaStartDate) ? formatShortDate(qazaStartDate) : 'your start date'}</strong> through yesterday, there are{' '}
                      <strong>{estimationPreview.totalHistoricalDays.toLocaleString()} full prayer days</strong> ({(estimationPreview.totalHistoricalDays * 5).toLocaleString()} individual prayers). Adjust below for prayers you already completed or exempt periods.
                    </p>
                  </div>

                  {/* Simplified 4-Metric Summary (Full Days vs Individual Prayers) */}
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

                  {/* Adjustments: Previously Completed */}
                  <div className="journal-card-soft p-4 space-y-4">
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
                      <div className="flex justify-between text-[11px] text-[var(--text-muted)]">
                        <span>0% (count all days)</span>
                        <span>50% prayed</span>
                        <span>100% prayed</span>
                      </div>
                    </div>

                    {/* Specific Date Ranges Completed */}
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

                    {/* Previously Made-Up Qaza Counts */}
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

                  {/* Exemption Periods (All Date Pickers Fixed with DatePickerInput!) */}
                  <div className="journal-card-soft p-4 space-y-3.5">
                    <div>
                      <p className="text-sm font-semibold flex items-center gap-1.5">
                        <HeartHandshake className="w-4 h-4 text-[var(--accent-primary)]" />
                        Exempt Days (Menstruation, Postpartum, or Other — 100% Local)
                      </p>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        Exempt days are excluded from missed prayers and stored strictly on your device.
                      </p>
                    </div>

                    <label className="flex items-center gap-2.5 text-sm cursor-pointer">
                      <input
                        type="checkbox"
                        checked={useRecurringCycle}
                        onChange={(e) => {
                          setUseRecurringCycle(e.target.checked);
                          if (e.target.checked && !recurringStart && qazaStartDate) {
                            setRecurringStart(qazaStartDate);
                          }
                        }}
                        className="w-4 h-4 accent-[var(--accent-primary)]"
                      />
                      <span>Include average recurring monthly menstruation days</span>
                    </label>

                    {useRecurringCycle && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pl-2 sm:pl-6">
                        <DatePickerInput
                          label="Starting from"
                          value={recurringStart}
                          max={todayKey}
                          onChange={setRecurringStart}
                        />
                        <label className="text-xs">
                          <span className="block text-[var(--text-muted)] mb-1.5">Days per cycle</span>
                          <input
                            type="number"
                            min={1}
                            max={15}
                            value={recurringDaysPerCycle}
                            onChange={(e) =>
                              setRecurringDaysPerCycle(
                                Math.max(1, Math.min(15, Number(e.target.value) || 6))
                              )
                            }
                            className="journal-input"
                          />
                        </label>
                        <label className="text-xs">
                          <span className="block text-[var(--text-muted)] mb-1.5">Cycle length (days)</span>
                          <input
                            type="number"
                            min={20}
                            max={45}
                            value={recurringCycleLen}
                            onChange={(e) =>
                              setRecurringCycleLen(
                                Math.max(20, Math.min(45, Number(e.target.value) || 28))
                              )
                            }
                            className="journal-input"
                          />
                        </label>
                      </div>
                    )}

                    {/* Individual Exemption Range — spacious 2x2 grid so calendar pickers always open cleanly */}
                    <div className="pt-3 border-t border-[var(--border-subtle)] space-y-3">
                      <p className="text-xs font-semibold text-[var(--text-secondary)]">
                        Add a specific exemption period (e.g., postpartum or individual dates)
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label className="text-xs">
                          <span className="block text-[var(--text-primary)] font-medium mb-1.5">Type</span>
                          <select
                            aria-label="Exemption category"
                            value={exCat}
                            onChange={(e) => setExCat(e.target.value as ExemptionCategory)}
                            className="journal-input"
                          >
                            <option value="menstruation">Menstruation</option>
                            <option value="postpartum">Postpartum</option>
                            <option value="other">Other</option>
                          </select>
                        </label>
                        <label className="text-xs">
                          <span className="block text-[var(--text-primary)] font-medium mb-1.5">
                            Label (optional)
                          </span>
                          <input
                            type="text"
                            placeholder="e.g., Postpartum 2023"
                            value={exLabel}
                            onChange={(e) => setExLabel(e.target.value)}
                            className="journal-input"
                          />
                        </label>
                        <DatePickerInput
                          label="Exemption Start Date"
                          value={exStart}
                          max={todayKey}
                          onChange={setExStart}
                        />
                        <DatePickerInput
                          label="Exemption End Date"
                          value={exEnd}
                          min={exStart || undefined}
                          max={todayKey}
                          onChange={setExEnd}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={addIndividualExemption}
                        className="btn-secondary"
                      >
                        <Plus className="w-4 h-4" /> Add Exemption Period
                      </button>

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

                  {/* Explicit Confirmation */}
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

              {/* STEP 5: GOAL PACE SELECTION (Immediate Y/M/D + Completion Date + Per-Prayer Distribution!) */}
              {step === 5 && (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-3xl font-bold">Choose Your Qaza Pace</h2>
                    <p className="text-sm text-[var(--text-secondary)] mt-1">
                      Current daily Salah always comes first. Select a pace to see your exact estimated completion timeline right away.
                    </p>
                  </div>

                  {/* Live Immediate Projection Preview Banner */}
                  <div className="rounded-2xl border border-[var(--accent-primary)] bg-[var(--accent-soft)]/50 p-4 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
                          Selected Pace: {activeStep5Plan.title}
                        </p>
                        <p className="font-rounded font-bold text-xl mt-0.5">
                          {activeStep5Plan.dailyExtraTarget} extra prayers daily
                        </p>
                      </div>
                      <div className="sm:text-right">
                        <p className="text-xs text-[var(--text-muted)]">Estimated Completion</p>
                        <p className="font-rounded font-bold text-sm sm:text-base text-[var(--text-primary)]">
                          {activeStep5Plan.isComplete
                            ? 'All Clear'
                            : formatDurationEstimate(
                                activeStep5Plan.estimatedYears,
                                activeStep5Plan.estimatedMonths,
                                activeStep5Plan.estimatedDays,
                                activeStep5Plan.estimatedRemainingDays
                              )}
                        </p>
                        {activeStep5Plan.estimatedCompletionDate && !activeStep5Plan.isComplete && (
                          <p className="text-xs text-[var(--text-secondary)]">
                            Est. date: {formatShortDate(activeStep5Plan.estimatedCompletionDate)}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-5 gap-1.5 text-center text-xs pt-2 border-t border-[var(--border-subtle)]">
                      {PRAYER_TYPES.map((p) => (
                        <div key={p} className="bg-[var(--bg-surface)] rounded-lg py-1.5">
                          <span className="block text-[10px] text-[var(--text-muted)]">
                            {PRAYER_LABELS[p]}
                          </span>
                          <span className="font-rounded font-bold text-[var(--accent-primary)]">
                            {activeStep5Plan.suggestedDistribution[p]}/day
                          </span>
                        </div>
                      ))}
                    </div>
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
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]/45'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-semibold text-sm sm:text-base">{plan.title}</span>
                              {active && (
                                <CheckCircle2 className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                              )}
                            </div>
                            <p className="text-xs text-[var(--text-secondary)] mt-1">
                              {plan.subtitle}
                            </p>
                          </div>
                          <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] space-y-1">
                            <p className="font-rounded font-bold text-lg text-[var(--accent-primary)]">
                              +{plan.dailyExtraTarget} / day
                            </p>
                            <p className="text-xs text-[var(--text-muted)] leading-snug">
                              {formatDurationEstimate(
                                plan.estimatedYears,
                                plan.estimatedMonths,
                                plan.estimatedDays,
                                plan.estimatedRemainingDays
                              )}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div
                      onClick={() => setSelectedPlanId('custom')}
                      className={`text-left p-4 rounded-2xl border-2 cursor-pointer ${
                        selectedPlanId === 'custom'
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]/45'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                      }`}
                    >
                      <p className="font-semibold text-sm flex items-center gap-2">
                        <Compass className="w-4 h-4 text-[var(--accent-primary)]" />
                        Custom daily prayers
                      </p>
                      <div className="mt-3 flex items-center gap-2">
                        <input
                          type="number"
                          aria-label="Custom daily extra Qaza prayers"
                          min={1}
                          max={60}
                          value={customDailyTarget}
                          onFocus={() => setSelectedPlanId('custom')}
                          onChange={(e) => {
                            setSelectedPlanId('custom');
                            setCustomDailyTarget(
                              Math.max(1, Math.min(60, Number(e.target.value) || 1))
                            );
                          }}
                          className="journal-input !w-24 !min-h-[40px] text-sm"
                        />
                        <span className="text-xs text-[var(--text-secondary)]">
                          extra prayers / day
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedPlanId('later')}
                      className={`text-left p-4 rounded-2xl border-2 cursor-pointer ${
                        selectedPlanId === 'later'
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]/45'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                      }`}
                    >
                      <p className="font-semibold text-sm">Configure my goal later</p>
                      <p className="text-xs text-[var(--text-secondary)] mt-1">
                        Start gently (+2/day) and customize anytime inside Qaza Journal.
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
                      Review your starting journal summary. Everything saves automatically to your device.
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
                        <span className="font-semibold">{userAge ?? '—'} years</span>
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
                          {isValidDateKey(qazaStartDate) ? formatShortDate(qazaStartDate) : '—'} → Today
                        </span>
                      </div>
                    </div>

                    <div className="journal-card-soft p-4 space-y-2 text-sm">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Starting Qaza Balance
                      </p>
                      <p className="font-rounded text-2xl font-bold text-[var(--accent-primary)]">
                        {remainingFullDaysPreview.toLocaleString()} full prayer days
                      </p>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {estimationPreview.estimatedMissedSlots.toLocaleString()} individual prayers remaining
                      </p>
                      <div className="grid grid-cols-5 gap-1 pt-2 text-center text-xs">
                        {PRAYER_TYPES.map((p) => (
                          <div key={p} className="bg-[var(--bg-surface)] rounded-lg py-1.5">
                            <p className="text-[10px] text-[var(--text-muted)]">
                              {PRAYER_LABELS[p]}
                            </p>
                            <p className="font-rounded font-bold">
                              {estimationPreview.estimatedMissedByPrayer[p].toLocaleString()}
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
