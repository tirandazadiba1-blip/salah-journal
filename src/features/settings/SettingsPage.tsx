import React, { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Calendar,
  Check,
  Compass,
  Download,
  Eye,
  HeartHandshake,
  History,
  Palette,
  Plus,
  Settings as SettingsIcon,
  ShieldCheck,
  Smartphone,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { APP_VERSION, CURRENT_SCHEMA_VERSION } from '../../db/database';
import type {
  ExemptionCategory,
  ExemptionMode,
  QazaStartOption,
  ThemeId,
} from '../../domain/types';
import {
  useAllPrayerMonths,
  useExemptions,
  useHistoricalAdjustments,
  useJournalOverview,
} from '../../hooks/useJournalData';
import {
  createBackupPayload,
  restoreBackupPayload,
  triggerBackupDownload,
  validateBackupJson,
  type BackupValidationResult,
} from '../../services/backupService';
import { computeStartDateChange } from '../../services/historicalEstimator';
import {
  addExemptionPeriod,
  applyQazaStartDateChange,
  removeExemptionPeriod,
  resetAllApplicationData,
  updateProfileFields,
} from '../../services/journalService';
import { useAppStore } from '../../state/useAppStore';
import { THEME_LIST } from '../../themes/themes';
import {
  calculateAge,
  calculateQazaStartDate,
  formatShortDate,
  isValidDateKey,
} from '../../utils/dates';
import { ThemeMiniBadgeIcon } from '../../components/artwork/ThemeDecorations';

export const SettingsPage: React.FC = () => {
  const { profile, activeGoal, todayKey } = useJournalOverview();
  const allMonths = useAllPrayerMonths();
  const exemptions = useExemptions();
  const adjustments = useHistoricalAdjustments();
  const { pushToast } = useAppStore();

  // Profile fields
  const [name, setName] = useState(profile?.name ?? '');
  const [dob, setDob] = useState(profile?.dateOfBirth ?? '2004-06-15');

  // Start date change workflow (shows balance preview before confirming!)
  const [startOpt, setStartOpt] = useState<QazaStartOption>(
    profile?.qazaStartOption ?? 'age10'
  );
  const [customStart, setCustomStart] = useState(
    profile?.qazaStartDate ?? '2018-01-01'
  );
  const [fillEarlierAs, setFillEarlierAs] = useState<'m' | 'u'>('m');
  const [showStartPreview, setShowStartPreview] = useState(false);

  // Add Exemption form
  const [exCat, setExCat] = useState<ExemptionCategory>('menstruation');
  const [exMode, setExMode] = useState<ExemptionMode>('range');
  const [exLabel, setExLabel] = useState('');
  const [exStart, setExStart] = useState(todayKey);
  const [exEnd, setExEnd] = useState(todayKey);
  const [exDays, setExDays] = useState(6);
  const [exCycleLen, setExCycleLen] = useState(28);

  // Backup import state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importValidation, setImportValidation] =
    useState<BackupValidationResult | null>(null);
  const [restoring, setRestoring] = useState(false);

  // Reset confirmation
  const [resetConfirmText, setResetConfirmText] = useState('');

  const candidateStartDate = useMemo(() => {
    if (!isValidDateKey(dob)) return profile?.qazaStartDate ?? todayKey;
    return calculateQazaStartDate(dob, startOpt, customStart, todayKey);
  }, [dob, startOpt, customStart, todayKey, profile?.qazaStartDate]);

  const startDatePreview = useMemo(() => {
    if (!showStartPreview || !profile) return null;
    return computeStartDateChange(
      allMonths,
      profile.qazaStartDate,
      candidateStartDate,
      todayKey,
      exemptions,
      fillEarlierAs
    );
  }, [
    showStartPreview,
    profile,
    allMonths,
    candidateStartDate,
    todayKey,
    exemptions,
    fillEarlierAs,
  ]);

  if (!profile) return null;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !isValidDateKey(dob)) return;
    await updateProfileFields({ name: name.trim(), dateOfBirth: dob });
    pushToast({ title: 'Profile updated', description: 'Saved locally on your device.' });
  };

  const handleThemeChange = async (theme: ThemeId) => {
    await updateProfileFields({ theme });
    pushToast({
      title: `Theme switched to ${theme.replace('-', ' ')}`,
      description: 'Your prayer records remain untouched.',
    });
  };

  const handleConfirmStartDateChange = async () => {
    if (!startDatePreview) return;
    const { deltaOutstanding } = await applyQazaStartDateChange(
      startDatePreview.newStartDate,
      startOpt,
      fillEarlierAs,
      todayKey
    );
    setShowStartPreview(false);
    pushToast({
      title: 'Historical start date updated',
      description: `Balance changed by ${deltaOutstanding >= 0 ? '+' : ''}${deltaOutstanding} Qaza while preserving completed prayers.`,
    });
  };

  const handleAddExemption = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidDateKey(exStart)) return;
    if (exMode === 'range' && (!isValidDateKey(exEnd) || exEnd < exStart)) return;

    const label =
      exLabel.trim() ||
      (exCat === 'menstruation'
        ? exMode === 'recurring'
          ? `Recurring menstruation (${exDays}d / ${exCycleLen}d)`
          : 'Menstruation exemption'
        : exCat === 'postpartum'
          ? 'Postpartum exemption'
          : 'Exemption period');

    const { affectedSlots } = await addExemptionPeriod(
      {
        category: exCat,
        mode: exMode,
        label,
        startDate: exStart,
        endDate: exMode === 'range' ? exEnd : undefined,
        daysPerCycle: exMode === 'recurring' ? exDays : undefined,
        cycleLengthDays: exMode === 'recurring' ? exCycleLen : undefined,
      },
      todayKey
    );

    setExLabel('');
    pushToast({
      title: 'Exemption period added',
      description: `Marked ${affectedSlots} prayer slots exempt and updated balance.`,
    });
  };

  const handleRemoveExemption = async (id: string) => {
    const { restoredSlots } = await removeExemptionPeriod(id, 'm', todayKey);
    pushToast({
      title: 'Exemption removed',
      description: `Recalculated ${restoredSlots} prayer slots.`,
    });
  };

  const handleExportBackup = async () => {
    const payload = await createBackupPayload();
    triggerBackupDownload(payload);
    pushToast({
      title: 'Backup exported',
      description: 'Save the JSON file securely in your iPad Files app or personal drive.',
    });
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const validation = validateBackupJson(text);
    setImportValidation(validation);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleConfirmRestore = async () => {
    if (!importValidation || !importValidation.ok) return;
    setRestoring(true);
    try {
      await restoreBackupPayload(importValidation.payload);
      setImportValidation(null);
      pushToast({
        title: 'Backup restored successfully',
        description: 'All journal records, themes, and achievements were restored.',
      });
    } catch {
      pushToast({
        title: 'Restore failed safely',
        description: 'Your existing local records were preserved untouched.',
        tone: 'warning',
      });
    } finally {
      setRestoring(false);
    }
  };

  const handleResetData = async () => {
    if (resetConfirmText.trim().toUpperCase() !== 'RESET') return;
    await resetAllApplicationData();
    setResetConfirmText('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl sm:text-4xl font-bold leading-tight flex items-center gap-2.5">
          <SettingsIcon className="w-7 h-7 text-[var(--accent-primary)] shrink-0" />
          Settings &amp; Backup
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Manage your local profile, aesthetic theme, historical dates, exemptions, and offline backups.
        </p>
      </div>

      {/* 1. Theme Selector */}
      <section className="journal-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Palette className="w-5 h-5 text-[var(--accent-primary)]" />
          <h2 className="text-2xl font-bold">Journal Theme</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {THEME_LIST.map((t) => {
            const active = profile.theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => handleThemeChange(t.id)}
                aria-pressed={active}
                className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                  active
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]/50'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span
                    className="w-8 h-8 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: t.swatches[1], color: t.swatches[3] }}
                  >
                    <ThemeMiniBadgeIcon theme={t.id} className="w-4 h-4" />
                  </span>
                  {active && (
                    <span className="w-5 h-5 rounded-full bg-[var(--accent-primary)] text-[var(--text-on-accent)] flex items-center justify-center">
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                </div>
                <p className="font-semibold text-sm">{t.name}</p>
                <p className="text-[11px] text-[var(--text-muted)]">{t.tagline}</p>
                <div className="flex gap-1.5 mt-2.5">
                  {t.swatches.map((hex, idx) => (
                    <span
                      key={idx}
                      className="w-5 h-5 rounded-full border border-black/10"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Profile & Daily Review Preferences */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="journal-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <User className="w-5 h-5 text-[var(--accent-primary)]" />
            <h2 className="text-2xl font-bold">Personal Profile</h2>
          </div>
          <form onSubmit={handleSaveProfile} className="space-y-3.5">
            <div>
              <label htmlFor="set-name" className="block text-xs font-medium mb-1">
                Name
              </label>
              <input
                id="set-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="journal-input"
              />
            </div>
            <div>
              <label htmlFor="set-dob" className="block text-xs font-medium mb-1">
                Date of Birth (Age: {isValidDateKey(dob) ? calculateAge(dob, todayKey) : '—'})
              </label>
              <input
                id="set-dob"
                type="date"
                max={todayKey}
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="journal-input"
              />
            </div>
            <button type="submit" className="btn-primary">
              Save Profile
            </button>
          </form>
        </section>

        {/* Daily Review & Accessibility */}
        <section className="journal-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Eye className="w-5 h-5 text-[var(--accent-primary)]" />
            <h2 className="text-2xl font-bold">Daily Review &amp; Accessibility</h2>
          </div>

          <div className="space-y-3">
            <label className="flex items-start justify-between gap-3 p-3 rounded-2xl bg-[var(--bg-surface-alt)] cursor-pointer">
              <div>
                <p className="text-sm font-semibold">Auto-classify unresolved past prayers as missed</p>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  When disabled, unresolved prayers from earlier days stay in your End-of-Day Review prompt instead of automatically becoming Qaza.
                </p>
              </div>
              <input
                type="checkbox"
                checked={profile.autoMarkMissedAfterDayEnds}
                onChange={(e) =>
                  void updateProfileFields({
                    autoMarkMissedAfterDayEnds: e.target.checked,
                  })
                }
                className="w-5 h-5 mt-0.5 accent-[var(--accent-primary)] shrink-0"
              />
            </label>

            <label className="flex items-start justify-between gap-3 p-3 rounded-2xl bg-[var(--bg-surface-alt)] cursor-pointer">
              <div>
                <p className="text-sm font-semibold">Reduced Motion</p>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  Minimizes transitions and animations throughout the journal.
                </p>
              </div>
              <input
                type="checkbox"
                checked={profile.reducedMotion}
                onChange={(e) =>
                  void updateProfileFields({ reducedMotion: e.target.checked })
                }
                className="w-5 h-5 mt-0.5 accent-[var(--accent-primary)] shrink-0"
              />
            </label>

            <label className="flex items-start justify-between gap-3 p-3 rounded-2xl bg-[var(--bg-surface-alt)] cursor-pointer">
              <div>
                <p className="text-sm font-semibold">Higher Text &amp; Border Contrast</p>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  Increases contrast for comfortable reading in bright light.
                </p>
              </div>
              <input
                type="checkbox"
                checked={profile.highContrast}
                onChange={(e) =>
                  void updateProfileFields({ highContrast: e.target.checked })
                }
                className="w-5 h-5 mt-0.5 accent-[var(--accent-primary)] shrink-0"
              />
            </label>
          </div>
        </section>
      </div>

      {/* 3. Historical Qaza Start Date & Active Goal Shortcut */}
      <section className="journal-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[var(--accent-primary)]" />
            <h2 className="text-2xl font-bold">Historical Qaza Starting Date</h2>
          </div>
          <Link to="/goals" className="btn-ghost !min-h-[38px] text-xs">
            <Compass className="w-4 h-4" /> Edit Qaza Goal (+{activeGoal.dailyExtraTarget}/day)
          </Link>
        </div>

        <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
          Current start date: <strong>{formatShortDate(profile.qazaStartDate)}</strong>. Changing this date always preserves applicable completed prayer records and previews balance changes before applying.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {(
            [
              { id: 'age7', label: '7th Birthday' },
              { id: 'age10', label: '10th Birthday' },
              { id: 'custom', label: 'Custom Date' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setStartOpt(opt.id);
                setShowStartPreview(false);
              }}
              className={`p-3 rounded-xl border text-sm font-medium cursor-pointer ${
                startOpt === opt.id
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface-alt)]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-end gap-3">
          {startOpt === 'custom' && (
            <div>
              <label htmlFor="set-custom-start" className="block text-xs font-medium mb-1">
                Custom Start Date
              </label>
              <input
                id="set-custom-start"
                type="date"
                max={todayKey}
                value={customStart}
                onChange={(e) => {
                  setCustomStart(e.target.value);
                  setShowStartPreview(false);
                }}
                className="journal-input !w-auto"
              />
            </div>
          )}

          <div>
            <label htmlFor="set-fill-earlier" className="block text-xs font-medium mb-1">
              If moving earlier, mark newly added days as
            </label>
            <select
              id="set-fill-earlier"
              value={fillEarlierAs}
              onChange={(e) => setFillEarlierAs(e.target.value as 'm' | 'u')}
              className="journal-input !w-auto"
            >
              <option value="m">Outstanding Qaza (Missed)</option>
              <option value="u">Unclassified (Neutral)</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => setShowStartPreview(true)}
            disabled={candidateStartDate === profile.qazaStartDate}
            className="btn-secondary"
          >
            Preview Balance Change
          </button>
        </div>

        {startDatePreview && (
          <div className="rounded-2xl border border-[var(--accent-primary)] bg-[var(--accent-soft)]/50 p-4 space-y-3">
            <p className="text-sm font-semibold">
              Preview: {formatShortDate(startDatePreview.oldStartDate)} →{' '}
              {formatShortDate(startDatePreview.newStartDate)}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <div className="bg-[var(--bg-surface)] rounded-xl p-2.5">
                <p className="text-[var(--text-muted)]">Previous Outstanding</p>
                <p className="font-rounded font-bold text-base">
                  {startDatePreview.previousOutstanding.toLocaleString()}
                </p>
              </div>
              <div className="bg-[var(--bg-surface)] rounded-xl p-2.5">
                <p className="text-[var(--text-muted)]">New Outstanding</p>
                <p className="font-rounded font-bold text-base text-[var(--accent-primary)]">
                  {startDatePreview.newOutstanding.toLocaleString()} (
                  {startDatePreview.deltaOutstanding >= 0 ? '+' : ''}
                  {startDatePreview.deltaOutstanding.toLocaleString()})
                </p>
              </div>
              <div className="bg-[var(--bg-surface)] rounded-xl p-2.5">
                <p className="text-[var(--text-muted)]">Completed Records Preserved</p>
                <p className="font-rounded font-bold text-base text-[var(--status-done)]">
                  {startDatePreview.preservedCompletedCount.toLocaleString()}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleConfirmStartDateChange}
                className="btn-primary"
              >
                Confirm Date Change
              </button>
              <button
                type="button"
                onClick={() => setShowStartPreview(false)}
                className="btn-ghost"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 4. Exemptions Management */}
      <section className="journal-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <HeartHandshake className="w-5 h-5 text-[var(--accent-primary)]" />
          <h2 className="text-2xl font-bold">Exemption Periods (Private &amp; Local)</h2>
        </div>

        <form onSubmit={handleAddExemption} className="journal-card-soft p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <select
              aria-label="Category"
              value={exCat}
              onChange={(e) => setExCat(e.target.value as ExemptionCategory)}
              className="journal-input !min-h-[40px] text-sm"
            >
              <option value="menstruation">Menstruation</option>
              <option value="postpartum">Postpartum</option>
              <option value="other">Other</option>
            </select>
            <select
              aria-label="Mode"
              value={exMode}
              onChange={(e) => setExMode(e.target.value as ExemptionMode)}
              className="journal-input !min-h-[40px] text-sm"
            >
              <option value="range">Specific Date Range</option>
              <option value="recurring">Recurring Cycle</option>
            </select>
            <input
              type="text"
              placeholder="Optional label"
              value={exLabel}
              onChange={(e) => setExLabel(e.target.value)}
              className="journal-input !min-h-[40px] text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <label className="text-xs">
              <span className="block text-[var(--text-muted)] mb-1">Start Date</span>
              <input
                type="date"
                max={todayKey}
                value={exStart}
                onChange={(e) => setExStart(e.target.value)}
                className="journal-input !min-h-[40px] text-sm"
              />
            </label>
            {exMode === 'range' ? (
              <label className="text-xs">
                <span className="block text-[var(--text-muted)] mb-1">End Date</span>
                <input
                  type="date"
                  max={todayKey}
                  value={exEnd}
                  onChange={(e) => setExEnd(e.target.value)}
                  className="journal-input !min-h-[40px] text-sm"
                />
              </label>
            ) : (
              <>
                <label className="text-xs">
                  <span className="block text-[var(--text-muted)] mb-1">Days per cycle</span>
                  <input
                    type="number"
                    min={1}
                    max={15}
                    value={exDays}
                    onChange={(e) => setExDays(Math.max(1, Number(e.target.value) || 6))}
                    className="journal-input !min-h-[40px] text-sm"
                  />
                </label>
                <label className="text-xs">
                  <span className="block text-[var(--text-muted)] mb-1">Cycle length (days)</span>
                  <input
                    type="number"
                    min={20}
                    max={45}
                    value={exCycleLen}
                    onChange={(e) => setExCycleLen(Math.max(20, Number(e.target.value) || 28))}
                    className="journal-input !min-h-[40px] text-sm"
                  />
                </label>
              </>
            )}
          </div>

          <button type="submit" className="btn-secondary">
            <Plus className="w-4 h-4" /> Add Exemption Period
          </button>
        </form>

        {exemptions.length > 0 ? (
          <div className="space-y-2">
            {exemptions.map((ex) => (
              <div
                key={ex.id}
                className="journal-card-soft px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
              >
                <div>
                  <p className="font-semibold text-sm">{ex.label}</p>
                  <p className="text-[var(--text-muted)]">
                    {ex.mode === 'range'
                      ? `${ex.startDate} → ${ex.endDate ?? ex.startDate}`
                      : `Recurring from ${ex.startDate} (${ex.daysPerCycle}d every ${ex.cycleLengthDays}d)`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveExemption(ex.id)}
                  className="btn-ghost !min-h-[36px] !px-2.5 text-[var(--status-missed)]"
                >
                  <Trash2 className="w-4 h-4" /> Remove
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[var(--text-muted)]">
            No exemption periods recorded yet.
          </p>
        )}
      </section>

      {/* 5. Backup & Restore (Mandatory Offline Safety) */}
      <section className="journal-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[var(--accent-primary)]" />
            <h2 className="text-2xl font-bold">Backup &amp; Restore</h2>
          </div>
          <span className="text-xs text-[var(--text-muted)]">
            Last backup:{' '}
            <strong>
              {profile.lastBackupAt
                ? formatShortDate(profile.lastBackupAt.slice(0, 10))
                : 'Never'}
            </strong>
          </span>
        </div>

        <div className="rounded-2xl bg-[var(--accent-warm-soft)] border border-[var(--border-subtle)] p-3.5 text-xs text-[var(--text-secondary)] flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-[var(--accent-warm)] shrink-0 mt-0.5" />
          <p>
            <strong>Privacy notice:</strong> Exported backup JSON files contain your personal prayer history, dates, and exemption records in readable text. Store them in a private folder in your iPad Files app or personal encrypted storage.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={handleExportBackup} className="btn-primary">
            <Download className="w-4 h-4" /> Export JSON Backup
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileSelect}
            className="hidden"
            id="backup-file-input"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-secondary"
          >
            <Upload className="w-4 h-4" /> Import Backup File
          </button>

          <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] ml-auto">
            <span>Backup reminder:</span>
            <select
              value={profile.backupReminderDays}
              onChange={(e) =>
                void updateProfileFields({
                  backupReminderDays: Number(e.target.value),
                })
              }
              className="journal-input !w-auto !min-h-[36px] !py-1 text-xs"
            >
              <option value={0}>Off</option>
              <option value={7}>Every 7 days</option>
              <option value={14}>Every 14 days</option>
              <option value={30}>Every 30 days</option>
            </select>
          </label>
        </div>

        {/* Import Validation / Preview Box */}
        {importValidation && (
          <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] p-4 space-y-3">
            {!importValidation.ok ? (
              <div className="flex items-start justify-between gap-2 text-xs text-[var(--status-missed)]">
                <p>
                  <strong>Invalid backup file:</strong> {importValidation.error}
                </p>
                <button
                  type="button"
                  onClick={() => setImportValidation(null)}
                  className="underline cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            ) : (
              <>
                <p className="text-sm font-bold">Backup File Preview (Verified v{importValidation.preview.schemaVersion})</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div className="bg-[var(--bg-surface)] rounded-xl p-2.5">
                    <p className="text-[var(--text-muted)]">Journal Owner</p>
                    <p className="font-semibold">{importValidation.preview.userName}</p>
                  </div>
                  <div className="bg-[var(--bg-surface)] rounded-xl p-2.5">
                    <p className="text-[var(--text-muted)]">Outstanding Qaza</p>
                    <p className="font-rounded font-bold">
                      {importValidation.preview.totalOutstanding.toLocaleString()}
                    </p>
                  </div>
                  <div className="bg-[var(--bg-surface)] rounded-xl p-2.5">
                    <p className="text-[var(--text-muted)]">Recovered Qaza</p>
                    <p className="font-rounded font-bold text-[var(--status-done)]">
                      {importValidation.preview.totalRecovered.toLocaleString()}
                    </p>
                  </div>
                  <div className="bg-[var(--bg-surface)] rounded-xl p-2.5">
                    <p className="text-[var(--text-muted)]">Stickers / Months</p>
                    <p className="font-rounded font-bold">
                      {importValidation.preview.achievementsCount} / {importValidation.preview.monthsCount}
                    </p>
                  </div>
                </div>
                <p className="text-xs text-[var(--text-secondary)]">
                  Importing will replace your current local records on this device. If anything fails during restore, your existing data is automatically rolled back.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={restoring}
                    onClick={handleConfirmRestore}
                    className="btn-primary"
                  >
                    {restoring ? 'Restoring…' : 'Confirm & Replace Existing Records'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportValidation(null)}
                    className="btn-ghost"
                  >
                    Cancel
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </section>

      {/* 6. iPad Safari Installation Guide */}
      <section className="journal-card p-5 sm:p-6 space-y-3">
        <div className="flex items-center gap-2">
          <Smartphone className="w-5 h-5 text-[var(--accent-primary)]" />
          <h2 className="text-2xl font-bold">Install on iPad (Offline App Mode)</h2>
        </div>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
          iPadOS uses Safari&apos;s Add to Home Screen flow to install web apps for standalone offline use:
        </p>
        <ol className="list-decimal list-inside space-y-1.5 text-sm text-[var(--text-primary)] bg-[var(--bg-surface-alt)] rounded-2xl p-4">
          <li>Open Salah Journal using <strong>Safari</strong> on your iPad.</li>
          <li>Tap the <strong>Share</strong> button in the Safari toolbar.</li>
          <li>Select <strong>Add to Home Screen</strong>.</li>
          <li>Enable <strong>Open as Web App</strong> if shown.</li>
          <li>Tap <strong>Add</strong> — then launch Salah Journal from your Home Screen even in Airplane Mode.</li>
        </ol>
      </section>

      {/* 7. Recent History Corrections Log */}
      {adjustments.length > 0 && (
        <section className="journal-card p-5 sm:p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <History className="w-5 h-5 text-[var(--accent-primary)]" />
              Recent Prayer History Adjustments
            </h2>
            <Link to="/qaza" className="text-xs font-semibold text-[var(--accent-primary)] hover:underline">
              Edit in Qaza Journal →
            </Link>
          </div>
          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
            {adjustments.slice(0, 10).map((adj) => (
              <div
                key={adj.id}
                className="text-xs flex items-center justify-between gap-2 py-2 border-b border-[var(--border-subtle)] last:border-0"
              >
                <span className="text-[var(--text-secondary)]">{adj.summary}</span>
                <span className="text-[var(--text-muted)] shrink-0">
                  {adj.createdAt.slice(0, 10)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 8. App Version & Explicit Reset */}
      <section className="journal-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
          <span>
            Salah Journal <strong>v{APP_VERSION}</strong> · Local Schema{' '}
            <strong>v{CURRENT_SCHEMA_VERSION}</strong>
          </span>
          <span>100% Client-Side · Zero Cloud Telemetry</span>
        </div>

        <div className="pt-4 border-t border-[var(--border-subtle)] space-y-2.5">
          <h3 className="text-lg font-bold text-[var(--status-missed)]">
            Reset Local Journal Data
          </h3>
          <p className="text-xs text-[var(--text-secondary)]">
            Permanently erases all prayers, exemptions, goals, and stickers on this device. Export a JSON backup first if you may want them back. Type <strong>RESET</strong> below to enable.
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="text"
              aria-label="Type RESET to confirm"
              placeholder="Type RESET"
              value={resetConfirmText}
              onChange={(e) => setResetConfirmText(e.target.value)}
              className="journal-input !w-44 !min-h-[40px] text-sm"
            />
            <button
              type="button"
              disabled={resetConfirmText.trim().toUpperCase() !== 'RESET'}
              onClick={handleResetData}
              className="btn-ghost !border-[var(--status-missed)] !text-[var(--status-missed)] disabled:opacity-40"
            >
              <Trash2 className="w-4 h-4" /> Erase All Local Data
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
