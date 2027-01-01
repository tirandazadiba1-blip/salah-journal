import { CURRENT_SCHEMA_VERSION, db } from '../db/database';
import { createBackupPayload, restoreBackupPayload } from './backupService';
import {
  AuthExpiredError,
  fetchGoogleUserInfo,
  googleDriveTransport,
  requestGoogleOAuthToken,
  revokeGoogleToken,
  type CloudDriveTransport,
  type GoogleAccountProfile,
} from './googleDriveClient';
import {
  decryptSyncEnvelope,
  encryptSyncEnvelope,
  SyncDecryptionError,
} from './syncCrypto';
import {
  createEmptyTombstones,
  mergeSyncEnvelopes,
  type SyncConflictRecord,
  type SyncEnvelope,
  type SyncTombstones,
} from './syncMergeEngine';

export type SyncUiStatus =
  | 'saved-locally'
  | 'syncing'
  | 'synced'
  | 'offline'
  | 'reconnect-required'
  | 'failed';

export interface SyncMetadataState {
  deviceId: string;
  account: GoogleAccountProfile | null;
  folderId: string | null;
  fileId: string | null;
  revision: number;
  lastSyncedAt: string | null;
  pendingDirty: boolean;
  deletedIds: SyncTombstones;
  conflicts: SyncConflictRecord[];
  customClientId: string;
}

const META_SYNC_KEY = 'googleDriveSyncState';

let runtimeAccessToken: string | null = null;
let runtimeTokenExpiresAt = 0;
let runtimePassphrase: string | null = null;
let debounceTimer: number | null = null;
let activeTransport: CloudDriveTransport = googleDriveTransport;

type SyncListener = (status: SyncUiStatus, error?: string | null) => void;
const listeners = new Set<SyncListener>();
let currentUiStatus: SyncUiStatus = 'saved-locally';
let currentUiError: string | null = null;

function emitStatus(status: SyncUiStatus, error: string | null = null): void {
  currentUiStatus = status;
  currentUiError = error;
  for (const fn of listeners) fn(status, error);
}

export function subscribeSyncStatus(fn: SyncListener): () => void {
  listeners.add(fn);
  fn(currentUiStatus, currentUiError);
  return () => listeners.delete(fn);
}

export function setCloudTransportForTesting(transport: CloudDriveTransport): void {
  activeTransport = transport;
}

export function setRuntimeSyncCredentials(params: {
  accessToken: string | null;
  expiresAt?: number;
  passphrase?: string | null;
}): void {
  runtimeAccessToken = params.accessToken;
  runtimeTokenExpiresAt = params.expiresAt ?? (params.accessToken ? Date.now() + 3600_000 : 0);
  if (params.passphrase !== undefined) {
    runtimePassphrase = params.passphrase;
  }
}

export function hasUnlockedPassphrase(): boolean {
  return Boolean(runtimePassphrase && runtimePassphrase.length >= 6);
}

export function hasValidAccessToken(): boolean {
  return Boolean(runtimeAccessToken && Date.now() < runtimeTokenExpiresAt);
}

function generateDeviceId(): string {
  return `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export async function getSyncMetadataState(): Promise<SyncMetadataState> {
  const row = await db.appMetadata.get(META_SYNC_KEY);
  if (row) {
    try {
      const parsed = JSON.parse(row.value) as Partial<SyncMetadataState>;
      return {
        deviceId: parsed.deviceId || generateDeviceId(),
        account: parsed.account ?? null,
        folderId: parsed.folderId ?? null,
        fileId: parsed.fileId ?? null,
        revision: typeof parsed.revision === 'number' ? parsed.revision : 0,
        lastSyncedAt: parsed.lastSyncedAt ?? null,
        pendingDirty: Boolean(parsed.pendingDirty),
        deletedIds: parsed.deletedIds ?? createEmptyTombstones(),
        conflicts: Array.isArray(parsed.conflicts) ? parsed.conflicts : [],
        customClientId: parsed.customClientId ?? '',
      };
    } catch {
      // Fall through to clean defaults
    }
  }

  const initial: SyncMetadataState = {
    deviceId: generateDeviceId(),
    account: null,
    folderId: null,
    fileId: null,
    revision: 0,
    lastSyncedAt: null,
    pendingDirty: false,
    deletedIds: createEmptyTombstones(),
    conflicts: [],
    customClientId: '',
  };
  await db.appMetadata.put({ key: META_SYNC_KEY, value: JSON.stringify(initial) });
  return initial;
}

export async function saveSyncMetadataState(
  patch: Partial<SyncMetadataState>
): Promise<SyncMetadataState> {
  const current = await getSyncMetadataState();
  const next: SyncMetadataState = { ...current, ...patch };
  await db.appMetadata.put({ key: META_SYNC_KEY, value: JSON.stringify(next) });
  return next;
}

export async function getConfiguredGoogleClientId(): Promise<string> {
  const envId = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim();
  if (envId) return envId;
  const meta = await getSyncMetadataState();
  return meta.customClientId.trim();
}

export async function recordSyncDeletion(
  bucket: keyof SyncTombstones,
  id: string
): Promise<void> {
  const meta = await getSyncMetadataState();
  const nextSet = Array.from(new Set([...(meta.deletedIds[bucket] ?? []), id]));
  await saveSyncMetadataState({
    deletedIds: { ...meta.deletedIds, [bucket]: nextSet },
    pendingDirty: true,
  });
}

export async function buildLocalSyncEnvelope(
  meta: SyncMetadataState
): Promise<SyncEnvelope> {
  const backup = await createBackupPayload();
  return {
    format: 'salah-journal-sync-v1',
    schemaVersion: CURRENT_SCHEMA_VERSION,
    revision: meta.revision,
    deviceId: meta.deviceId,
    accountSub: meta.account?.sub ?? '',
    accountEmail: meta.account?.email ?? '',
    updatedAt: new Date().toISOString(),
    deletedIds: meta.deletedIds,
    data: backup.data,
  };
}

export interface ConnectGoogleResult {
  account: GoogleAccountProfile;
  accountSwitched: boolean;
  previousAccountEmail?: string;
  remoteBackupExists: boolean;
}

/**
 * Initiates official Google OAuth 2.0 sign-in (drive.file minimal scope).
 * Detects account switching to prevent exposing another user's local records!
 */
export async function connectGoogleAccount(): Promise<ConnectGoogleResult> {
  const clientId = await getConfiguredGoogleClientId();
  const { accessToken, expiresAt } = await requestGoogleOAuthToken(clientId, 'select_account');
  const account = await fetchGoogleUserInfo(accessToken);

  const meta = await getSyncMetadataState();
  const accountSwitched = Boolean(meta.account && meta.account.sub !== account.sub);
  const previousAccountEmail = meta.account?.email;

  runtimeAccessToken = accessToken;
  runtimeTokenExpiresAt = expiresAt;

  const folderId = await activeTransport.findOrCreateFolder(accessToken);
  const fileId = await activeTransport.findSyncFile(accessToken, folderId);

  if (!accountSwitched) {
    await saveSyncMetadataState({
      account,
      folderId,
      fileId,
    });
  }

  return {
    account,
    accountSwitched,
    previousAccountEmail,
    remoteBackupExists: Boolean(fileId),
  };
}

/**
 * Runs a full encrypted, conflict-safe two-way synchronization cycle with Google Drive.
 */
export async function runGoogleDriveSync(options?: {
  passphrase?: string;
  forceUpload?: boolean;
}): Promise<{
  ok: boolean;
  status: SyncUiStatus;
  restoredFromCloud: boolean;
  conflictsCount: number;
  error?: string;
}> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    emitStatus('offline');
    return { ok: false, status: 'offline', restoredFromCloud: false, conflictsCount: 0 };
  }

  const meta = await getSyncMetadataState();
  if (!meta.account) {
    emitStatus('saved-locally');
    return { ok: true, status: 'saved-locally', restoredFromCloud: false, conflictsCount: 0 };
  }

  if (options?.passphrase) {
    runtimePassphrase = options.passphrase;
  }

  if (!hasValidAccessToken() || !runtimeAccessToken) {
    emitStatus('reconnect-required', 'Sign in with Google again to continue syncing.');
    return {
      ok: false,
      status: 'reconnect-required',
      restoredFromCloud: false,
      conflictsCount: 0,
      error: 'Reconnection required',
    };
  }

  if (!runtimePassphrase || runtimePassphrase.length < 6) {
    emitStatus('reconnect-required', 'Enter your sync passphrase to unlock encrypted sync.');
    return {
      ok: false,
      status: 'reconnect-required',
      restoredFromCloud: false,
      conflictsCount: 0,
      error: 'Passphrase required',
    };
  }

  emitStatus('syncing');

  try {
    const token = runtimeAccessToken;
    const folderId = meta.folderId || (await activeTransport.findOrCreateFolder(token));
    const fileId = meta.fileId || (await activeTransport.findSyncFile(token, folderId));

    const localEnvelope = await buildLocalSyncEnvelope(meta);
    let finalEnvelope = localEnvelope;
    let restoredFromCloud = false;
    let conflicts: SyncConflictRecord[] = [];

    if (fileId) {
      const remoteBlob = await activeTransport.downloadBlob(token, fileId);
      if (remoteBlob) {
        const remoteEnvelope = await decryptSyncEnvelope(
          remoteBlob,
          runtimePassphrase,
          meta.account.sub
        );

        // If local device has not onboarded yet, restore directly from cloud without repeating onboarding!
        if (!localEnvelope.data.profile?.onboardingCompleted && remoteEnvelope.data.profile) {
          finalEnvelope = {
            ...remoteEnvelope,
            deviceId: meta.deviceId,
          };
          await restoreBackupPayload({
            app: 'salah-journal',
            schemaVersion: finalEnvelope.schemaVersion,
            appVersion: '2.0.0',
            exportedAt: finalEnvelope.updatedAt,
            data: finalEnvelope.data,
          });
          restoredFromCloud = true;
        } else {
          // Both local & remote have data -> conflict-safe merge!
          const mergeRes = mergeSyncEnvelopes(localEnvelope, remoteEnvelope);
          finalEnvelope = mergeRes.merged;
          conflicts = mergeRes.conflicts;

          await restoreBackupPayload({
            app: 'salah-journal',
            schemaVersion: finalEnvelope.schemaVersion,
            appVersion: '2.0.0',
            exportedAt: finalEnvelope.updatedAt,
            data: finalEnvelope.data,
          });
          restoredFromCloud = true;
        }
      }
    } else {
      finalEnvelope = {
        ...localEnvelope,
        revision: meta.revision + 1,
        updatedAt: new Date().toISOString(),
      };
    }

    const encrypted = await encryptSyncEnvelope(
      finalEnvelope,
      runtimePassphrase,
      meta.account.sub
    );

    const savedFileId = await activeTransport.uploadBlob(
      token,
      folderId,
      fileId,
      encrypted
    );

    const nowIso = new Date().toISOString();
    await saveSyncMetadataState({
      account: meta.account,
      folderId,
      fileId: savedFileId,
      revision: finalEnvelope.revision,
      lastSyncedAt: nowIso,
      pendingDirty: false,
      deletedIds: finalEnvelope.deletedIds,
      conflicts: [...meta.conflicts.slice(-10), ...conflicts],
    });

    emitStatus('synced');
    return {
      ok: true,
      status: 'synced',
      restoredFromCloud,
      conflictsCount: conflicts.length,
    };
  } catch (err) {
    if (err instanceof AuthExpiredError) {
      runtimeAccessToken = null;
      runtimeTokenExpiresAt = 0;
      emitStatus('reconnect-required', err.message);
      return {
        ok: false,
        status: 'reconnect-required',
        restoredFromCloud: false,
        conflictsCount: 0,
        error: err.message,
      };
    }
    if (err instanceof SyncDecryptionError) {
      runtimePassphrase = null;
      emitStatus('failed', err.message);
      return {
        ok: false,
        status: 'failed',
        restoredFromCloud: false,
        conflictsCount: 0,
        error: err.message,
      };
    }
    const msg = err instanceof Error ? err.message : 'Synchronization failed.';
    emitStatus('failed', msg);
    return {
      ok: false,
      status: 'failed',
      restoredFromCloud: false,
      conflictsCount: 0,
      error: msg,
    };
  }
}

/**
 * Schedules a debounced cloud sync after local IndexedDB writes (3 seconds).
 * Always marks pendingDirty locally first so offline edits are queued safely.
 */
export function scheduleDebouncedSync(): void {
  void saveSyncMetadataState({ pendingDirty: true });

  if (typeof window === 'undefined') return;
  if (debounceTimer !== null) {
    window.clearTimeout(debounceTimer);
  }
  debounceTimer = window.setTimeout(() => {
    debounceTimer = null;
    if (navigator.onLine && hasValidAccessToken() && hasUnlockedPassphrase()) {
      void runGoogleDriveSync();
    } else if (!navigator.onLine) {
      emitStatus('offline');
    }
  }, 3000);
}

export async function disconnectGoogleDrive(options?: {
  deleteCloudBackup?: boolean;
}): Promise<void> {
  const meta = await getSyncMetadataState();
  if (options?.deleteCloudBackup && meta.fileId && runtimeAccessToken) {
    await activeTransport.deleteSyncFile(runtimeAccessToken, meta.fileId);
  }
  if (runtimeAccessToken) {
    revokeGoogleToken(runtimeAccessToken);
  }
  runtimeAccessToken = null;
  runtimeTokenExpiresAt = 0;
  runtimePassphrase = null;

  await saveSyncMetadataState({
    account: null,
    folderId: null,
    fileId: null,
    pendingDirty: false,
  });
  emitStatus('saved-locally');
}
