import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Calendar,
  Check,
  Cloud,
  CloudOff,
  Compass,
  Download,
  Eye,
  HeartHandshake,
  History,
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
import { generateRecoveryPassphrase } from '../../services/syncCrypto';
import {
  connectGoogleAccount,
  disconnectGoogleDrive,
  getConfiguredGoogleClientId,
  getSyncMetadataState,
  hasUnlockedPassphrase,
  runGoogleDriveSync,
  saveSyncMetadataState,
  subscribeSyncStatus,
  type SyncMetadataState,
  type SyncUiStatus,
} from '../../services/syncManager';
import { useAppStore } from '../../state/useAppStore';
import { THEME_LIST } from '../../themes/themes';
import {
  calculateAge,
  calculateQazaStartDate,
  formatShortDate,
  isValidDateKey,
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

  // Add Exemption form (advanced partial-day & historical corrections)
  const [exCat, setExCat] = useState<ExemptionCategory>('menstruation');
  const [exMode, setExMode] = useState<ExemptionMode>('range');
  const [exLabel, setExLabel] = useState('');
  const [exStart, setExStart] = useState(todayKey);
  const [exEnd, setExEnd] = useState(todayKey);
  const [exDays, setExDays] = useState(6);
  const [exCycleLen, setExCycleLen] = useState(28);

  // Google Account & Encrypted Drive Sync state
  const [syncMeta, setSyncMeta] = useState<SyncMetadataState | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncUiStatus>('saved-locally');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [passphraseInput, setPassphraseInput] = useState('');
  const [clientIdInput, setClientIdInput] = useState('');
  const [envHasClientId, setEnvHasClientId] = useState(false);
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
      setClientIdInput(m.customClientId);
    });
    const envId = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim();
    setEnvHasClientId(Boolean(envId));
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

  if (!profile) return null;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !isValidDateKey(dob)) return;
    await updateProfileFields({ name: name.trim(), dateOfBirth: dob });
    pushToast({ title: 'Profile updated', description: 'Saved automatically.' });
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

  const handleConnectGoogle = async () => {
    setSyncBusy(true);
    setSyncError(null);
    try {
      if (!envHasClientId && clientIdInput.trim()) {
        await saveSyncMetadataState({ customClientId: clientIdInput.trim() });
      }
      const cid = await getConfiguredGoogleClientId();
      if (!cid) {
        setSyncError(
          'Enter your Google OAuth Web Client ID below (from Google Cloud Console) before connecting.'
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
          ? 'Existing Salah Journal folder found. Enter your passphrase and tap Sync Now.'
          : 'Private Salah Journal folder ready. Set a passphrase and tap Sync Now.',
      });
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Google Sign-In failed.');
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

      {/* 1. Account & Optional Encrypted Google Drive Synchronization */}
      <section className="journal-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cloud className="w-5 h-5 text-[var(--accent-primary)]" />
            <h2 className="text-2xl font-bold">Google Drive Sync (Optional)</h2>
          </div>
          <span className={`text-xs font-semibold px-3 py-1 rounded-full ${badge.tone}`}>
            {badge.label}
          </span>
        </div>

        <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
          Sync your journal privately across Android, iPhone, iPad, and desktop using your own personal Google Drive folder (<code>Salah Journal</code>) with restricted <code>drive.file</code> access and client-side AES-256-GCM encryption.
        </p>

        {!envHasClientId && (
          <div className="journal-card-soft p-3.5 space-y-2">
            <label htmlFor="google-client-id" className="block text-xs font-semibold">
              Google OAuth Web Client ID
            </label>
            <input
              id="google-client-id"
              type="text"
              value={clientIdInput}
              onChange={(e) => setClientIdInput(e.target.value)}
              placeholder="Paste your OAuth 2.0 Web Client ID (e.g. 123456-abc.apps.googleusercontent.com)"
              className="journal-input !min-h-[40px] text-xs"
            />
          </div>
        )}

        {syncMeta?.account ? (
          <div className="space-y-3.5">
            <div className="journal-card-soft p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-semibold text-sm">{syncMeta.account.email}</p>
                <p className="text-[var(--text-muted)]">
                  Last synced:{' '}
                  <strong>
                    {syncMeta.lastSyncedAt
                      ? `${formatShortDate(syncMeta.lastSyncedAt.slice(0, 10))} at ${syncMeta.lastSyncedAt.slice(11, 16)} UTC`
                      : 'Not yet synced'}
                  </strong>
                </p>
              </div>
              <span className="text-[11px] text-[var(--text-muted)]">
                Folder: <strong>Salah Journal</strong> (private)
              </span>
            </div>

            {/* Passphrase Unlock / Setup */}
            <div className="journal-card-soft p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="sync-passphrase" className="text-xs font-semibold flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  Encryption Passphrase ({hasUnlockedPassphrase() ? 'Unlocked on this device' : 'Required to sync'})
                </label>
                <button
                  type="button"
                  onClick={() => setPassphraseInput(generateRecoveryPassphrase())}
                  className="text-[11px] font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
                >
                  Generate Recovery Key
                </button>
              </div>
              <input
                id="sync-passphrase"
                type="password"
                value={passphraseInput}
                onChange={(e) => setPassphraseInput(e.target.value)}
                placeholder="Enter your secret passphrase (min 6 chars) — use the same passphrase on your other devices"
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
                Sync Now
              </button>
              {syncStatus === 'reconnect-required' && (
                <button
                  type="button"
                  disabled={syncBusy}
                  onClick={handleConnectGoogle}
                  className="btn-secondary"
                >
                  Reconnect Google
                </button>
              )}
              <button
                type="button"
                disabled={syncBusy}
                onClick={() => void handleDisconnect(false)}
                className="btn-ghost"
              >
                <CloudOff className="w-4 h-4" /> Disconnect Google Drive
              </button>
              <button
                type="button"
                disabled={syncBusy}
                onClick={() => void handleDisconnect(true)}
                className="btn-ghost text-[var(--status-missed)]"
              >
                <Trash2 className="w-4 h-4" /> Delete Cloud Backup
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
              {syncBusy ? 'Connecting…' : 'Connect Google Drive'}
            </button>
            <span className="text-xs text-[var(--text-muted)]">
              Completely optional — Salah Journal works 100% offline without an account.
            </span>
          </div>
        )}

        {syncError && (
          <p className="text-xs text-[var(--status-missed)] bg-[var(--status-missed-soft)] rounded-xl px-3 py-2">
            {syncError}
          </p>
        )}

        {accountSwitchPending && (
          <div className="rounded-2xl border border-[var(--status-missed)] bg-[var(--status-missed-soft)] p-4 text-xs space-y-2">
            <p className="font-semibold">
              Different Google account detected ({accountSwitchPending.newEmail} vs {accountSwitchPending.previousEmail})
            </p>
            <p>
              To protect privacy and prevent mixing another person&apos;s records, export a local backup and reset local data before signing into a different Google account on this browser.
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

        {/* Short Clear Privacy Disclosure */}
        <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
            Data stays in your device&apos;s IndexedDB and optionally encrypted in your own personal Google Drive. Zero developer servers or analytics.
          </span>
          <Link to="/privacy" className="font-semibold text-[var(--accent-primary)] hover:underline">
            Privacy Disclosure →
          </Link>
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
              label={`Date of Birth (Age: ${isValidDateKey(dob) ? calculateAge(dob, todayKey) : '—'})`}
              min="1920-01-01"
              max={todayKey}
              value={dob}
              onChange={setDob}
            />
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

      {/* 4. Historical Qaza Start Date */}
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

      {/* 5. Exemptions & Partial-Day Corrections */}
      <section className="journal-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HeartHandshake className="w-5 h-5 text-[var(--accent-primary)]" />
            <h2 className="text-2xl font-bold">Exemption Periods &amp; Corrections</h2>
          </div>
          <Link to="/qaza" className="text-xs font-semibold text-[var(--accent-primary)] hover:underline">
            Edit individual prayers on any date →
          </Link>
        </div>

        <form onSubmit={handleAddExemption} className="journal-card-soft p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <select
              aria-label="Category"
              value={exCat}
              onChange={(e) => setExCat(e.target.value as ExemptionCategory)}
              className="journal-input text-sm"
            >
              <option value="menstruation">Menstruation</option>
              <option value="postpartum">Postpartum</option>
              <option value="other">Other</option>
            </select>
            <select
              aria-label="Mode"
              value={exMode}
              onChange={(e) => setExMode(e.target.value as ExemptionMode)}
              className="journal-input text-sm"
            >
              <option value="range">Specific Date Range</option>
              <option value="recurring">Recurring Cycle</option>
            </select>
            <input
              type="text"
              placeholder="Optional label"
              value={exLabel}
              onChange={(e) => setExLabel(e.target.value)}
              className="journal-input text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <DatePickerInput
              label="Exemption Start Date"
              max={todayKey}
              value={exStart}
              onChange={setExStart}
            />
            {exMode === 'range' ? (
              <DatePickerInput
                label="Exemption End Date"
                min={exStart || undefined}
                max={todayKey}
                value={exEnd}
                onChange={setExEnd}
              />
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <label className="text-xs">
                  <span className="block font-medium mb-1.5">Days / cycle</span>
                  <input
                    type="number"
                    min={1}
                    max={15}
                    value={exDays}
                    onChange={(e) => setExDays(Math.max(1, Number(e.target.value) || 6))}
                    className="journal-input text-sm"
                  />
                </label>
                <label className="text-xs">
                  <span className="block font-medium mb-1.5">Cycle length</span>
                  <input
                    type="number"
                    min={20}
                    max={45}
                    value={exCycleLen}
                    onChange={(e) => setExCycleLen(Math.max(20, Number(e.target.value) || 28))}
                    className="journal-input text-sm"
                  />
                </label>
              </div>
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
                  <p className="font-semibold text-sm">
                    {ex.label} {ex.isActive ? '(Active)' : ''}
                  </p>
                  <p className="text-[var(--text-muted)]">
                    {ex.mode === 'range'
                      ? `${ex.startDate} → ${ex.isActive ? 'Ongoing' : ex.endDate ?? ex.startDate}`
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
