import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Cloud,
  CloudOff,
  Compass,
  Download,
  Edit3,
  Eye,
  HeartHandshake,
  History,
  Info,
  KeyRound,
  Lock,
  Palette,
  Plus,
  RefreshCw,
  Settings as SettingsIcon,
  ShieldCheck,
  Smartphone,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { APP_VERSION, CURRENT_SCHEMA_VERSION } from '../../db/database';
import {
  DEFAULT_TRACKING_MODULES,
  type ExemptionCategory,
  type ExemptionStartPrecision,
  type QazaStartOption,
  type ThemeId,
  type TrackingModules,
  type UserGender,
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
import { resolveFirstPeriodStartDate } from '../../services/exemptionsEngine';
import { computeStartDateChange } from '../../services/historicalEstimator';
import {
  addExemptionPeriod,
  applyQazaStartDateChange,
  removeExemptionPeriod,
  resetAllApplicationData,
  updateExemptionPeriod,
  updateProfileFields,
} from '../../services/journalService';
import { generateRecoveryPassphrase } from '../../services/syncCrypto';
import {
  connectGoogleAccount,
  disconnectGoogleDrive,
  getConfiguredGoogleClientId,
  getSyncMetadataState,
  hasUnlockedPassphrase,
  runGoogleDriveSync,
  subscribeSyncStatus,
  type SyncMetadataState,
  type SyncUiStatus,
} from '../../services/syncManager';
import { useAppStore } from '../../state/useAppStore';
import { THEME_LIST } from '../../themes/themes';
import {
  calculateAge,
  calculateQazaStartDate,
  formatDayMonthYear,
  formatShortDate,
  getYearOfDateKey,
  isValidDateKey,
  shiftDateKey,
} from '../../utils/dates';
import { ThemeMiniBadgeIcon } from '../../components/artwork/ThemeDecorations';
import { DatePickerInput } from '../../components/ui/DatePickerInput';

const SYNC_STATUS_BADGE: Record<SyncUiStatus, { label: string; tone: string }> = {
  'saved-locally': { label: 'Saved locally', tone: 'bg-[var(--bg-surface-alt)] text-[var(--text-secondary)]' },
  syncing: { label: 'Synchronizing…', tone: 'bg-[var(--accent-soft)] text-[var(--accent-primary)]' },
  synced: { label: 'Everything synced', tone: 'bg-[var(--status-done-soft)] text-[var(--status-done)]' },
  offline: { label: 'Offline', tone: 'bg-[var(--accent-warm-soft)] text-[var(--text-primary)]' },
  'reconnect-required': { label: 'Reconnection required', tone: 'bg-[var(--accent-warm-soft)] text-[var(--accent-warm)]' },
  failed: { label: 'Sync failed — retry', tone: 'bg-[var(--status-missed-soft)] text-[var(--status-missed)]' },
};

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
}

export const SettingsPage: React.FC = () => {
  const { profile, activeGoal, todayKey } = useJournalOverview();
  const allMonths = useAllPrayerMonths();
  const exemptions = useExemptions();
  const adjustments = useHistoricalAdjustments();
  const { pushToast } = useAppStore();

  // Profile fields
  const [name, setName] = useState(profile?.name ?? '');
  const [dob, setDob] = useState(profile?.dateOfBirth ?? '');

  // Start date change workflow
  const [startOpt, setStartOpt] = useState<QazaStartOption>(
    profile?.qazaStartOption ?? 'age10'
  );
  const [customStart, setCustomStart] = useState(
    profile?.qazaStartDate ?? ''
  );
  const [fillEarlierAs, setFillEarlierAs] = useState<'m' | 'u'>('m');
  const [showStartPreview, setShowStartPreview] = useState(false);

  // Redesigned Historical Exemptions state (Menstruation Estimate + Postpartum Nifas + Advanced)
  const yesterdayKey = useMemo(() => shiftDateKey(todayKey, -1), [todayKey]);
  const [showMenstruationForm, setShowMenstruationForm] = useState(false);
  const [mensPrecision, setMensPrecision] = useState<ExemptionStartPrecision>('age');
  const [mensExactDate, setMensExactDate] = useState(profile?.qazaStartDate ?? '');
  const [mensApproxMonth, setMensApproxMonth] = useState(1);
  const [mensApproxYear, setMensApproxYear] = useState(2010);
  const [mensApproxAge, setMensApproxAge] = useState(12);
  const [mensDurationDays, setMensDurationDays] = useState(6);
  const [mensCycleLenDays, setMensCycleLenDays] = useState(28);
  const [editingMensId, setEditingMensId] = useState<string | null>(null);

  const [showPostpartumForm, setShowPostpartumForm] = useState(false);
  const [nifasStart, setNifasStart] = useState('');
  const [nifasEnd, setNifasEnd] = useState('');
  const [editingNifasId, setEditingNifasId] = useState<string | null>(null);

  const [showAdvancedExemptions, setShowAdvancedExemptions] = useState(false);
  const [advCat, setAdvCat] = useState<ExemptionCategory>('other');
  const [advLabel, setAdvLabel] = useState('');
  const [advStart, setAdvStart] = useState('');
  const [advEnd, setAdvEnd] = useState('');

  // Google Account Sync state
  const [syncMeta, setSyncMeta] = useState<SyncMetadataState | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncUiStatus>('saved-locally');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [passphraseInput, setPassphraseInput] = useState('');
  const [syncBusy, setSyncBusy] = useState(false);
  const [accountSwitchPending, setAccountSwitchPending] = useState<{
    newEmail: string;
    previousEmail: string;
  } | null>(null);

  // Android / Chrome PWA Install prompt
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  // Backup import state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importValidation, setImportValidation] =
    useState<BackupValidationResult | null>(null);
  const [restoring, setRestoring] = useState(false);

  // Reset confirmation
  const [resetConfirmText, setResetConfirmText] = useState('');

  useEffect(() => {
    void getSyncMetadataState().then((m) => {
      setSyncMeta(m);
    });
    const unsub = subscribeSyncStatus((st, err) => {
      setSyncStatus(st);
      setSyncError(err ?? null);
    });
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => {
      unsub();
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  }, []);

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

  const resolvedMensPreview = useMemo(
    () =>
      resolveFirstPeriodStartDate({
        precision: mensPrecision,
        exactDate: mensExactDate,
        approxMonth: mensApproxMonth,
        approxYear: mensApproxYear,
        approxAge: mensApproxAge,
        dateOfBirth: dob || profile?.dateOfBirth,
        maxDateKey: yesterdayKey,
      }),
    [
      mensPrecision,
      mensExactDate,
      mensApproxMonth,
      mensApproxYear,
      mensApproxAge,
      dob,
      profile?.dateOfBirth,
      yesterdayKey,
    ]
  );

  if (!profile) return null;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (dob && !isValidDateKey(dob)) return;
    await updateProfileFields({ name: name.trim(), dateOfBirth: dob });
    pushToast({ title: 'Profile updated', description: 'Saved automatically.' });
  };

  const enabledModules: TrackingModules = profile.enabledModules ?? {
    ...DEFAULT_TRACKING_MODULES,
  };

  const handleToggleModule = async (key: keyof TrackingModules) => {
    const nextModules: TrackingModules = {
      ...enabledModules,
      [key]: !enabledModules[key],
    };
    const anyOn =
      nextModules.dailySalah ||
      nextModules.qaza ||
      nextModules.adhkar ||
      nextModules.quran;
    if (!anyOn) {
      pushToast({
        title: 'Keep at least one feature enabled',
        description: 'At least one tracking feature must stay active.',
        tone: 'warning',
      });
      return;
    }
    await updateProfileFields({ enabledModules: nextModules });
    pushToast({
      title: nextModules[key] ? 'Feature enabled' : 'Feature hidden',
      description: nextModules[key]
        ? 'Your existing progress has been restored.'
        : 'Hidden from your dashboard without deleting any saved history.',
    });
  };

  const handleChangeGender = async (nextGender: UserGender) => {
    const nextExemptions =
      nextGender === 'female'
        ? true
        : nextGender === 'male'
          ? false
          : profile.exemptionTrackingEnabled;
    await updateProfileFields({
      gender: nextGender,
      exemptionTrackingEnabled: nextExemptions,
    });
    pushToast({ title: 'Preferences updated', description: 'Saved automatically.' });
  };

  const handleThemeChange = async (theme: ThemeId) => {
    await updateProfileFields({ theme });
    pushToast({
      title: `Theme switched to ${theme.replace('-', ' ')}`,
      description: 'Your records remain untouched.',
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

  const handleSaveMenstruationEstimate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvedMensPreview.startDate) return;
    const label = `Estimated menstruation (${mensDurationDays}d every ${mensCycleLenDays}d)`;
    if (editingMensId) {
      await updateExemptionPeriod(
        editingMensId,
        {
          label,
          startDate: resolvedMensPreview.startDate,
          endDate: yesterdayKey,
          isEstimated: true,
          startPrecision: mensPrecision,
          approximateAge: mensPrecision === 'age' ? mensApproxAge : undefined,
          daysPerCycle: mensDurationDays,
          cycleLengthDays: mensCycleLenDays,
        },
        todayKey
      );
      setEditingMensId(null);
      setShowMenstruationForm(false);
      pushToast({
        title: 'Menstrual estimate updated',
        description: 'Historical calendar and Qaza balance recalculated cleanly.',
      });
    } else {
      const { affectedSlots } = await addExemptionPeriod(
        {
          category: 'menstruation',
          mode: 'recurring',
          isEstimated: true,
          startPrecision: mensPrecision,
          approximateAge: mensPrecision === 'age' ? mensApproxAge : undefined,
          label,
          startDate: resolvedMensPreview.startDate,
          endDate: yesterdayKey,
          daysPerCycle: mensDurationDays,
          cycleLengthDays: mensCycleLenDays,
        },
        todayKey
      );
      setShowMenstruationForm(false);
      pushToast({
        title: 'Historical menstrual estimate applied',
        description: `${affectedSlots.toLocaleString()} historical prayers marked exempt without touching completed prayers.`,
      });
    }
  };

  const handleSavePostpartum = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidDateKey(nifasStart) || !isValidDateKey(nifasEnd) || nifasEnd < nifasStart) return;
    if (editingNifasId) {
      await updateExemptionPeriod(
        editingNifasId,
        {
          startDate: nifasStart,
          endDate: nifasEnd,
          isEstimated: false,
        },
        todayKey
      );
      setEditingNifasId(null);
      setNifasStart('');
      setNifasEnd('');
      pushToast({
        title: 'Postpartum period updated',
        description: 'Calendar and remaining Qaza recalculated automatically.',
      });
    } else {
      const { affectedSlots } = await addExemptionPeriod(
        {
          category: 'postpartum',
          mode: 'range',
          isEstimated: false,
          label: 'Postpartum bleeding (Nifas)',
          startDate: nifasStart,
          endDate: nifasEnd,
        },
        todayKey
      );
      setNifasStart('');
      setNifasEnd('');
      pushToast({
        title: 'Postpartum period added',
        description: `${affectedSlots.toLocaleString()} prayers marked exempt (no double-counting with overlapping dates).`,
      });
    }
  };

  const handleAddAdvancedExemption = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidDateKey(advStart) || !isValidDateKey(advEnd) || advEnd < advStart) return;
    const { affectedSlots } = await addExemptionPeriod(
      {
        category: advCat,
        mode: 'range',
        isEstimated: false,
        label: advLabel.trim() || 'Confirmed exemption period',
        startDate: advStart,
        endDate: advEnd,
      },
      todayKey
    );
    setAdvLabel('');
    setAdvStart('');
    setAdvEnd('');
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

  const handleConnectGoogle = async () => {
    setSyncBusy(true);
    setSyncError(null);
    try {
      const cid = await getConfiguredGoogleClientId();
      if (!cid) {
        setSyncError(
          'Google Sign-In is not available right now. Your progress remains safely saved on this device.'
        );
        return;
      }
      const res = await connectGoogleAccount();
      if (res.accountSwitched) {
        setAccountSwitchPending({
          newEmail: res.account.email,
          previousEmail: res.previousAccountEmail || 'previous account',
        });
        return;
      }
      setSyncMeta(await getSyncMetadataState());
      pushToast({
        title: `Connected ${res.account.email}`,
        description: res.remoteBackupExists
          ? 'Existing backup found. Enter your recovery passphrase and tap Sync now.'
          : 'Set a recovery passphrase and tap Sync now to keep your journal backed up.',
      });
    } catch {
      setSyncError('We could not connect your Google account right now. Please try again later.');
    } finally {
      setSyncBusy(false);
    }
  };

  const handleSyncNow = async () => {
    setSyncBusy(true);
    setSyncError(null);
    try {
      const res = await runGoogleDriveSync({
        passphrase: passphraseInput.trim() || undefined,
      });
      setSyncMeta(await getSyncMetadataState());
      if (res.ok) {
        pushToast({
          title: 'Everything synced',
          description: res.restoredFromCloud
            ? 'Merged encrypted Drive data with this device.'
            : 'Encrypted backup saved to your personal Google Drive.',
        });
      } else if (res.error) {
        setSyncError(res.error);
      }
    } finally {
      setSyncBusy(false);
    }
  };

  const handleDisconnect = async (deleteCloudBackup: boolean) => {
    setSyncBusy(true);
    try {
      await disconnectGoogleDrive({ deleteCloudBackup });
      setSyncMeta(await getSyncMetadataState());
      setPassphraseInput('');
      pushToast({
        title: deleteCloudBackup
          ? 'Disconnected & deleted cloud backup'
          : 'Disconnected Google Drive',
        description: 'Your local device records remain intact.',
      });
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Could not disconnect.');
    } finally {
      setSyncBusy(false);
    }
  };

  const handleExportBackup = async () => {
    const payload = await createBackupPayload();
    triggerBackupDownload(payload);
    pushToast({
      title: 'Backup exported',
      description: 'Save the JSON file securely in your device Files app.',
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
        description: 'All journal records, themes, XP, and achievements were restored.',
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

  const badge = SYNC_STATUS_BADGE[syncStatus];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl sm:text-4xl font-bold leading-tight flex items-center gap-2.5">
          <SettingsIcon className="w-7 h-7 text-[var(--accent-primary)] shrink-0" />
          Settings &amp; Sync
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Manage your profile, theme, optional encrypted Google Drive sync, exemptions, and local backups.
        </p>
      </div>

      {/* 1. Simplified Google Account Sync */}
      <section className="journal-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cloud className="w-5 h-5 text-[var(--accent-primary)]" />
            <h2 className="text-2xl font-bold">Google Account Sync</h2>
          </div>
          <span className={`text-xs font-semibold px-3 py-1 rounded-full ${badge.tone}`}>
            {badge.label}
          </span>
        </div>

        <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
          Connect your Google account to keep your progress safe and access it on other devices.
        </p>

        {syncMeta?.account ? (
          <div className="space-y-3.5">
            <div className="journal-card-soft p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <p className="text-[11px] text-[var(--text-muted)]">Connected account</p>
                <p className="font-semibold text-sm">{syncMeta.account.email}</p>
              </div>
              <div className="sm:text-right">
                <p className="text-[11px] text-[var(--text-muted)]">Last synced</p>
                <p className="font-semibold text-xs">
                  {syncMeta.lastSyncedAt
                    ? `${formatShortDate(syncMeta.lastSyncedAt.slice(0, 10))} at ${syncMeta.lastSyncedAt.slice(11, 16)}`
                    : 'Not yet synced'}
                </p>
              </div>
            </div>

            {/* Simple Recovery Passphrase */}
            <div className="journal-card-soft p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="sync-passphrase" className="text-xs font-semibold flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  Recovery Passphrase ({hasUnlockedPassphrase() ? 'Unlocked' : 'Needed to sync'})
                </label>
                <button
                  type="button"
                  onClick={() => setPassphraseInput(generateRecoveryPassphrase())}
                  className="text-[11px] font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
                >
                  Suggest passphrase
                </button>
              </div>
              <input
                id="sync-passphrase"
                type="password"
                value={passphraseInput}
                onChange={(e) => setPassphraseInput(e.target.value)}
                placeholder="Enter a secret passphrase to protect your synced journal"
                className="journal-input !min-h-[40px] text-xs"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={syncBusy}
                onClick={handleSyncNow}
                className="btn-primary"
              >
                <RefreshCw className={`w-4 h-4 ${syncBusy ? 'animate-spin' : ''}`} />
                Sync now
              </button>
              <button
                type="button"
                disabled={syncBusy}
                onClick={() => void handleDisconnect(false)}
                className="btn-ghost"
              >
                <CloudOff className="w-4 h-4" /> Disconnect
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={syncBusy}
              onClick={handleConnectGoogle}
              className="btn-primary"
            >
              <Cloud className="w-4 h-4" />
              {syncBusy ? 'Connecting…' : 'Connect Google'}
            </button>
          </div>
        )}

        {syncError && (
          <p className="text-xs text-[var(--text-secondary)] bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] rounded-xl px-3 py-2">
            {syncError}
          </p>
        )}

        {accountSwitchPending && (
          <div className="rounded-2xl border border-[var(--status-missed)] bg-[var(--status-missed-soft)] p-4 text-xs space-y-2">
            <p className="font-semibold">
              Different Google account detected ({accountSwitchPending.newEmail} vs {accountSwitchPending.previousEmail})
            </p>
            <p>
              To protect privacy and avoid mixing accounts, export a backup and reset local data before connecting a different Google account on this device.
            </p>
            <button
              type="button"
              onClick={() => setAccountSwitchPending(null)}
              className="btn-ghost !min-h-[34px] text-xs"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
            Your journal stays private on your device and encrypted if you choose to sync.
          </span>
          <Link to="/privacy" className="font-semibold text-[var(--accent-primary)] hover:underline">
            Privacy Details →
          </Link>
        </div>
      </section>

      {/* 1b. Enabled Tracking Features (Disabling hides without deleting data!) */}
      <section className="journal-card p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-2xl font-bold">Tracking Features</h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Turn features on or off anytime. Turning a feature off only hides it — your saved progress is never deleted.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(
            [
              { key: 'dailySalah', label: 'Daily Salah', desc: 'Track your five daily obligatory prayers' },
              { key: 'qaza', label: 'Qaza Prayers', desc: 'Qaza countdown, historical calendar & recovery planner' },
              { key: 'adhkar', label: 'Adhkar & Dhikr', desc: 'Daily verified Adhkar and custom Tasbih counters' },
              { key: 'quran', label: 'Quran Reading', desc: 'Interactive Quran reader, audio, Tafsir & daily goals' },
            ] as const
          ).map((item) => {
            const on = enabledModules[item.key];
            return (
              <div
                key={item.key}
                className="journal-card-soft p-3.5 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-semibold">{item.label}</p>
                  <p className="text-xs text-[var(--text-muted)]">{item.desc}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={on}
                  aria-label={`Toggle ${item.label}`}
                  onClick={() => void handleToggleModule(item.key)}
                  className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
                    on ? 'bg-[var(--accent-primary)]' : 'bg-[var(--border-strong)]'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white shadow transition-transform mx-1 ${
                      on ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. Theme Selector */}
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

      {/* 3. Profile & Daily Review Preferences */}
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
            <DatePickerInput
              id="set-dob"
              label={`Date of Birth${isValidDateKey(dob) ? ` (Age: ${calculateAge(dob, todayKey)})` : ' (optional)'}`}
              min="1920-01-01"
              max={todayKey}
              value={dob}
              clearable
              onChange={setDob}
            />

            <div className="space-y-1.5">
              <span className="block text-xs font-medium">Gender</span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'female', label: 'Female' },
                    { id: 'male', label: 'Male' },
                    { id: 'prefer-not-to-say', label: 'Prefer not to say' },
                  ] as const
                ).map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => void handleChangeGender(g.id)}
                    aria-pressed={(profile.gender ?? 'prefer-not-to-say') === g.id}
                    className={`py-2 px-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                      (profile.gender ?? 'prefer-not-to-say') === g.id
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[var(--bg-surface-alt)] cursor-pointer text-xs">
              <div>
                <p className="font-semibold text-[var(--text-primary)]">
                  Menstrual &amp; postpartum exemption tracking
                </p>
                <p className="text-[var(--text-muted)]">
                  Show daily Menstruation toggle and historical exemption tools.
                </p>
              </div>
              <input
                type="checkbox"
                checked={profile.exemptionTrackingEnabled ?? true}
                onChange={(e) =>
                  void updateProfileFields({
                    exemptionTrackingEnabled: e.target.checked,
                  })
                }
                className="w-5 h-5 accent-[var(--accent-primary)] shrink-0"
              />
            </label>

            <button type="submit" className="btn-primary">
              Save Profile
            </button>
          </form>
        </section>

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
                  When off, unresolved prayers stay in End-of-Day Review instead of becoming Qaza automatically.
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

      {/* 4. Historical Qaza Start Date (shown only when Qaza tracking is enabled) */}
      {enabledModules.qaza && (
      <section className="journal-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[var(--accent-primary)]" />
            <h2 className="text-2xl font-bold">Historical Qaza Starting Date</h2>
          </div>
          <Link to="/qaza?tab=goals" className="btn-ghost !min-h-[38px] text-xs">
            <Compass className="w-4 h-4" /> Edit Qaza Goal (+{activeGoal.dailyExtraTarget}/day)
          </Link>
        </div>

        <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
          Current start date: <strong>{formatShortDate(profile.qazaStartDate)}</strong>. Changing this preserves completed prayers and previews balance changes first.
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

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          {startOpt === 'custom' && (
            <DatePickerInput
              id="set-custom-start"
              label="Custom Start Date"
              max={todayKey}
              value={customStart}
              onChange={(val) => {
                setCustomStart(val);
                setShowStartPreview(false);
              }}
            />
          )}

          <div>
            <label htmlFor="set-fill-earlier" className="block text-xs font-medium mb-1.5">
              If moving earlier, mark added days as
            </label>
            <select
              id="set-fill-earlier"
              value={fillEarlierAs}
              onChange={(e) => setFillEarlierAs(e.target.value as 'm' | 'u')}
              className="journal-input"
            >
              <option value="m">Remaining Qaza (Missed)</option>
              <option value="u">Unclassified (Neutral)</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => setShowStartPreview(true)}
            disabled={candidateStartDate === profile.qazaStartDate}
            className="btn-secondary w-full"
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
                <p className="text-[var(--text-muted)]">Previous Remaining</p>
                <p className="font-rounded font-bold text-base">
                  {startDatePreview.previousOutstanding.toLocaleString()}
                </p>
              </div>
              <div className="bg-[var(--bg-surface)] rounded-xl p-2.5">
                <p className="text-[var(--text-muted)]">New Remaining</p>
                <p className="font-rounded font-bold text-base text-[var(--accent-primary)]">
                  {startDatePreview.newOutstanding.toLocaleString()} (
                  {startDatePreview.deltaOutstanding >= 0 ? '+' : ''}
                  {startDatePreview.deltaOutstanding.toLocaleString()})
                </p>
              </div>
              <div className="bg-[var(--bg-surface)] rounded-xl p-2.5">
                <p className="text-[var(--text-muted)]">Completed Preserved</p>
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
      )}

      {/* 5. Adjust Your Missed Prayer Estimate (shown only when Qaza & exemption tracking are enabled) */}
      {enabledModules.qaza && (profile.exemptionTrackingEnabled ?? true) && (
      <section className="journal-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <HeartHandshake className="w-5 h-5 text-[var(--accent-primary)]" />
              <h2 className="text-2xl font-bold">Adjust your missed prayer estimate</h2>
            </div>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Stored locally on your device, and protected with client-side encryption if you enable optional Google Drive sync. Completed prayers are always preserved, and historical estimates never create future exemptions.
            </p>
          </div>
          <Link to="/qaza" className="text-xs font-semibold text-[var(--accent-primary)] hover:underline">
            Edit individual prayers on any date →
          </Link>
        </div>

        {/* Toggle 1: Historical Menstruation Estimate */}
        <div className="journal-card-soft p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold">Menstruation (Historical Estimate)</p>
              <p className="text-xs text-[var(--text-muted)]">
                Estimate past menstrual days automatically; ongoing cycles stay controlled by the daily toggle.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={showMenstruationForm}
              aria-label="Toggle historical menstruation editor"
              onClick={() => setShowMenstruationForm((v) => !v)}
              className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
                showMenstruationForm
                  ? 'bg-[var(--accent-primary)]'
                  : 'bg-[var(--border-strong)]'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white shadow transition-transform mx-1 ${
                  showMenstruationForm ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {showMenstruationForm && (
            <form onSubmit={handleSaveMenstruationEstimate} className="space-y-3 pt-2 border-t border-[var(--border-subtle)]">
              <div className="inline-flex flex-wrap gap-1.5 rounded-xl bg-[var(--bg-surface)] p-1 border border-[var(--border-subtle)] text-xs">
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
                    className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                      mensPrecision === opt.id
                        ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)]'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {mensPrecision === 'exact' && (
                <DatePickerInput
                  label="First menstrual period date"
                  value={mensExactDate}
                  min={profile.dateOfBirth || '1920-01-01'}
                  max={yesterdayKey}
                  onChange={setMensExactDate}
                />
              )}

              {mensPrecision === 'month-year' && (
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="text-xs">
                    <span className="block text-[var(--text-muted)] mb-1">Month</span>
                    <select
                      value={mensApproxMonth}
                      onChange={(e) => setMensApproxMonth(Number(e.target.value))}
                      className="journal-input !min-h-[40px] text-sm"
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
                    <input
                      type="number"
                      min={1920}
                      max={getYearOfDateKey(yesterdayKey)}
                      value={mensApproxYear}
                      onChange={(e) => setMensApproxYear(Number(e.target.value) || 2010)}
                      className="journal-input !min-h-[40px] text-sm"
                    />
                  </label>
                </div>
              )}

              {mensPrecision === 'age' && (
                <label className="block text-xs max-w-[200px]">
                  <span className="block text-[var(--text-muted)] mb-1">Approximate age</span>
                  <input
                    type="number"
                    min={7}
                    max={60}
                    value={mensApproxAge}
                    onChange={(e) => setMensApproxAge(Math.max(7, Math.min(60, Number(e.target.value) || 12)))}
                    className="journal-input !min-h-[40px] text-sm"
                  />
                </label>
              )}

              {resolvedMensPreview.disclosure && (
                <p className="text-[11px] text-[var(--text-secondary)] bg-[var(--bg-surface)] rounded-xl px-3 py-2 flex items-start gap-2">
                  <Info className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0 mt-0.5" />
                  <span>{resolvedMensPreview.disclosure}</span>
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="text-xs">
                  <span className="block font-medium mb-1">Average bleeding duration (days)</span>
                  <input
                    type="number"
                    min={1}
                    max={15}
                    value={mensDurationDays}
                    onChange={(e) => setMensDurationDays(Math.max(1, Math.min(15, Number(e.target.value) || 6)))}
                    className="journal-input !min-h-[40px] text-sm"
                  />
                </label>
                <label className="text-xs">
                  <span className="block font-medium mb-1">Average cycle length (days)</span>
                  <input
                    type="number"
                    min={20}
                    max={45}
                    value={mensCycleLenDays}
                    onChange={(e) => setMensCycleLenDays(Math.max(20, Math.min(45, Number(e.target.value) || 28)))}
                    className="journal-input !min-h-[40px] text-sm"
                  />
                </label>
              </div>

              <div className="flex gap-2">
                <button type="submit" disabled={!resolvedMensPreview.startDate} className="btn-primary text-xs">
                  {editingMensId ? 'Save Menstrual Estimate' : 'Apply Menstrual Estimate'}
                </button>
                {editingMensId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingMensId(null);
                      setShowMenstruationForm(false);
                    }}
                    className="btn-ghost text-xs"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          )}
        </div>

        {/* Toggle 2: Postpartum bleeding (Nifas) */}
        <div className="journal-card-soft p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold">Postpartum bleeding (Nifas)</p>
              <p className="text-xs text-[var(--text-muted)]">
                Add or edit exact start and end dates (no fixed duration assumed).
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={showPostpartumForm}
              aria-label="Toggle postpartum bleeding editor"
              onClick={() => setShowPostpartumForm((v) => !v)}
              className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
                showPostpartumForm
                  ? 'bg-[var(--accent-primary)]'
                  : 'bg-[var(--border-strong)]'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white shadow transition-transform mx-1 ${
                  showPostpartumForm ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {showPostpartumForm && (
            <form onSubmit={handleSavePostpartum} className="space-y-3 pt-2 border-t border-[var(--border-subtle)]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <DatePickerInput
                  label="Start date"
                  value={nifasStart}
                  max={yesterdayKey}
                  onChange={setNifasStart}
                />
                <DatePickerInput
                  label="End date"
                  value={nifasEnd}
                  min={nifasStart || undefined}
                  max={yesterdayKey}
                  onChange={setNifasEnd}
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={!isValidDateKey(nifasStart) || !isValidDateKey(nifasEnd) || nifasEnd < nifasStart}
                  className="btn-secondary text-xs"
                >
                  <Plus className="w-4 h-4" />
                  {editingNifasId ? 'Save postpartum period' : 'Add postpartum period'}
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
            </form>
          )}
        </div>

        {/* Recorded Exemptions List (clearly distinguishing Estimated vs Confirmed!) */}
        {exemptions.length > 0 ? (
          <div className="space-y-2">
            {exemptions.map((ex) => (
              <div
                key={ex.id}
                className="journal-card-soft px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <p className="font-semibold text-sm flex flex-wrap items-center gap-1.5">
                    <span>{ex.label}</span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                        ex.isEstimated
                          ? 'bg-[var(--accent-warm-soft)] text-[var(--accent-warm)]'
                          : 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                      }`}
                    >
                      {ex.isActive ? 'Active Daily' : ex.isEstimated ? 'Estimated' : 'Confirmed'}
                    </span>
                  </p>
                  <p className="text-[var(--text-muted)]">
                    {ex.mode === 'range'
                      ? `${formatDayMonthYear(ex.startDate)} → ${ex.isActive ? 'Ongoing' : formatDayMonthYear(ex.endDate ?? ex.startDate)}`
                      : `From ${formatDayMonthYear(ex.startDate)} through ${formatDayMonthYear(ex.endDate ?? yesterdayKey)} (${ex.daysPerCycle}d every ${ex.cycleLengthDays}d)`}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {ex.category === 'postpartum' && ex.mode === 'range' && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowPostpartumForm(true);
                        setEditingNifasId(ex.id);
                        setNifasStart(ex.startDate);
                        setNifasEnd(ex.endDate ?? ex.startDate);
                      }}
                      className="btn-ghost !min-h-[34px] !px-2.5 text-xs"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit
                    </button>
                  )}
                  {ex.isEstimated && ex.mode === 'recurring' && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowMenstruationForm(true);
                        setEditingMensId(ex.id);
                        setMensPrecision(ex.startPrecision ?? 'exact');
                        setMensExactDate(ex.startDate);
                        if (ex.approximateAge) setMensApproxAge(ex.approximateAge);
                        if (ex.daysPerCycle) setMensDurationDays(ex.daysPerCycle);
                        if (ex.cycleLengthDays) setMensCycleLenDays(ex.cycleLengthDays);
                      }}
                      className="btn-ghost !min-h-[34px] !px-2.5 text-xs"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemoveExemption(ex.id)}
                    className="btn-ghost !min-h-[34px] !px-2.5 text-[var(--status-missed)]"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[var(--text-muted)]">
            No historical exemption periods recorded yet.
          </p>
        )}

        {/* Collapsible Advanced Exemption Settings (hidden unless requested!) */}
        <div className="pt-2 border-t border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => setShowAdvancedExemptions((v) => !v)}
            aria-expanded={showAdvancedExemptions}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            {showAdvancedExemptions ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
            <span>{showAdvancedExemptions ? 'Hide advanced exemption settings' : 'Show advanced exemption settings'}</span>
          </button>

          {showAdvancedExemptions && (
            <form onSubmit={handleAddAdvancedExemption} className="journal-card-soft p-4 mt-3 space-y-3">
              <p className="text-xs text-[var(--text-secondary)]">
                Add a custom confirmed date range (e.g. partial historical correction or other confirmed exemption).
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <select
                  aria-label="Advanced exemption category"
                  value={advCat}
                  onChange={(e) => setAdvCat(e.target.value as ExemptionCategory)}
                  className="journal-input text-sm"
                >
                  <option value="other">Other</option>
                  <option value="menstruation">Confirmed Menstruation Range</option>
                  <option value="postpartum">Postpartum (Nifas)</option>
                </select>
                <input
                  type="text"
                  placeholder="Optional label"
                  value={advLabel}
                  onChange={(e) => setAdvLabel(e.target.value)}
                  className="journal-input text-sm"
                />
                <DatePickerInput
                  label="Start Date"
                  max={todayKey}
                  value={advStart}
                  onChange={setAdvStart}
                />
                <DatePickerInput
                  label="End Date"
                  min={advStart || undefined}
                  max={todayKey}
                  value={advEnd}
                  onChange={setAdvEnd}
                />
              </div>
              <button type="submit" className="btn-secondary text-xs">
                <Plus className="w-4 h-4" /> Add Custom Exemption
              </button>
            </form>
          )}
        </div>
      </section>
      )}

      {/* 6. Local JSON Backup & Restore */}
      <section className="journal-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[var(--accent-primary)]" />
            <h2 className="text-2xl font-bold">Manual JSON Backup &amp; Restore</h2>
          </div>
          <span className="text-xs text-[var(--text-muted)]">
            Last export:{' '}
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
            <strong>Privacy notice:</strong> Exported JSON backup files contain your personal prayer history, dates, and exemption records in readable text. Store them privately in your Files app.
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
        </div>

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
                <p className="text-sm font-bold">
                  Backup File Preview (Verified v{importValidation.preview.schemaVersion})
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div className="bg-[var(--bg-surface)] rounded-xl p-2.5">
                    <p className="text-[var(--text-muted)]">Owner</p>
                    <p className="font-semibold">{importValidation.preview.userName}</p>
                  </div>
                  <div className="bg-[var(--bg-surface)] rounded-xl p-2.5">
                    <p className="text-[var(--text-muted)]">Remaining Qaza</p>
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
                    <p className="text-[var(--text-muted)]">XP / Stickers</p>
                    <p className="font-rounded font-bold">
                      {importValidation.preview.totalXp} XP · {importValidation.preview.achievementsCount}
                    </p>
                  </div>
                </div>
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

      {/* 7. Cross-Platform PWA Installation Guide (iPad Safari + Android Chrome) */}
      <section className="journal-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-[var(--accent-primary)]" />
            <h2 className="text-2xl font-bold">Install Offline App (iPad, iPhone &amp; Android)</h2>
          </div>
          {installPrompt && (
            <button
              type="button"
              onClick={async () => {
                await installPrompt.prompt();
                setInstallPrompt(null);
              }}
              className="btn-primary !min-h-[38px] text-xs"
            >
              Install App Now
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs sm:text-sm">
          <div className="bg-[var(--bg-surface-alt)] rounded-2xl p-4 space-y-1.5">
            <p className="font-semibold text-[var(--text-primary)]">iPad &amp; iPhone (Safari)</p>
            <ol className="list-decimal list-inside space-y-1 text-[var(--text-secondary)]">
              <li>Open Salah Journal in <strong>Safari</strong>.</li>
              <li>Tap the <strong>Share</strong> button.</li>
              <li>Select <strong>Add to Home Screen</strong>.</li>
              <li>Enable <strong>Open as Web App</strong> if shown.</li>
              <li>Tap <strong>Add</strong> for standalone offline mode.</li>
            </ol>
          </div>
          <div className="bg-[var(--bg-surface-alt)] rounded-2xl p-4 space-y-1.5">
            <p className="font-semibold text-[var(--text-primary)]">Android &amp; Desktop (Chrome / Edge)</p>
            <ol className="list-decimal list-inside space-y-1 text-[var(--text-secondary)]">
              <li>Open Salah Journal in <strong>Chrome</strong> or <strong>Edge</strong>.</li>
              <li>Tap the browser menu (<strong>⋮</strong>) or install icon in the address bar.</li>
              <li>Choose <strong>Install app</strong> / <strong>Add to Home screen</strong>.</li>
              <li>Launch directly from your app drawer offline anytime.</li>
            </ol>
          </div>
        </div>
      </section>

      {/* 8. Recent History Adjustments */}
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
          <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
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

      {/* 9. App Version & Explicit Reset */}
      <section className="journal-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
          <span>
            Salah Journal <strong>v{APP_VERSION}</strong> · Local Schema{' '}
            <strong>v{CURRENT_SCHEMA_VERSION}</strong>
          </span>
          <span>Zero Cloud Telemetry · Local IndexedDB First</span>
        </div>

        <div className="pt-4 border-t border-[var(--border-subtle)] space-y-2.5">
          <h3 className="text-lg font-bold text-[var(--status-missed)]">
            Reset Local Journal Data
          </h3>
          <p className="text-xs text-[var(--text-secondary)]">
            Permanently erases all local records on this device. Type <strong>RESET</strong> below to enable.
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
