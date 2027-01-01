import type { EncryptedCloudBlob } from './syncCrypto';

export interface GoogleAccountProfile {
  sub: string;
  email: string;
  name: string;
  picture?: string;
}

export interface CloudDriveTransport {
  findOrCreateFolder(accessToken: string): Promise<string>;
  findSyncFile(accessToken: string, folderId: string): Promise<string | null>;
  downloadBlob(accessToken: string, fileId: string): Promise<EncryptedCloudBlob | null>;
  uploadBlob(
    accessToken: string,
    folderId: string,
    existingFileId: string | null,
    blob: EncryptedCloudBlob
  ): Promise<string>;
  deleteSyncFile(accessToken: string, fileId: string): Promise<void>;
}

const DRIVE_FOLDER_NAME = 'Salah Journal';
const DRIVE_SYNC_FILENAME = 'salah-journal-sync.enc.json';
const DRIVE_SCOPES = 'https://www.googleapis.com/auth/drive.file openid email profile';

interface GisTokenResponse {
  access_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
}

interface GisTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (resp: GisTokenResponse) => void;
            error_callback?: (err: { type: string; message?: string }) => void;
          }) => GisTokenClient;
          revoke?: (token: string, done?: () => void) => void;
        };
      };
    };
  }
}

export class AuthExpiredError extends Error {
  constructor(message = 'Google authorization expired. Please reconnect.') {
    super(message);
    this.name = 'AuthExpiredError';
  }
}

let gisLoadPromise: Promise<void> | null = null;

/**
 * Lazily loads official Google Identity Services script ONLY when online and needed.
 * Never blocks offline app startup.
 */
export function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Browser environment required.'));
  }
  if (window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  if (!navigator.onLine) {
    return Promise.reject(new Error('Offline — Google Sign-In requires an internet connection.'));
  }
  if (gisLoadPromise) return gisLoadPromise;

  gisLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Sign-In.')), {
        once: true,
      });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gisLoadPromise = null;
      reject(new Error('Could not load Google Identity Services.'));
    };
    document.head.appendChild(script);
  });

  return gisLoadPromise;
}

export async function requestGoogleOAuthToken(
  clientId: string,
  prompt: '' | 'consent' | 'select_account' = 'select_account'
): Promise<{ accessToken: string; expiresAt: number }> {
  if (!clientId.trim()) {
    throw new Error(
      'Google OAuth Client ID is not configured yet. Configure VITE_GOOGLE_CLIENT_ID or enter your OAuth Web Client ID in Settings.'
    );
  }
  await loadGoogleIdentityScript();
  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2) {
    throw new Error('Google Identity Services failed to initialize.');
  }

  return new Promise((resolve, reject) => {
    const client = oauth2.initTokenClient({
      client_id: clientId.trim(),
      scope: DRIVE_SCOPES,
      callback: (resp) => {
        if (resp.error || !resp.access_token) {
          reject(
            new Error(resp.error_description || resp.error || 'Google sign-in was cancelled.')
          );
          return;
        }
        const expiresInSec = Number(resp.expires_in) || 3500;
        resolve({
          accessToken: resp.access_token,
          expiresAt: Date.now() + Math.max(60, expiresInSec - 60) * 1000,
        });
      },
      error_callback: (err) => {
        reject(new Error(err.message || err.type || 'Google sign-in failed.'));
      },
    });
    client.requestAccessToken({ prompt });
  });
}

export async function fetchGoogleUserInfo(
  accessToken: string
): Promise<GoogleAccountProfile> {
  const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (res.status === 401) throw new AuthExpiredError();
  if (!res.ok) throw new Error(`Could not fetch Google profile (${res.status}).`);
  const data = (await res.json()) as {
    sub: string;
    email: string;
    name?: string;
    picture?: string;
  };
  return {
    sub: data.sub,
    email: data.email,
    name: data.name || data.email.split('@')[0] || 'User',
    picture: data.picture,
  };
}

export function revokeGoogleToken(accessToken: string): void {
  try {
    window.google?.accounts?.oauth2?.revoke?.(accessToken);
  } catch {
    // Ignore revoke errors when offline
  }
}

async function driveFetch(url: string, accessToken: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init?.headers ?? {}),
    },
  });
  if (res.status === 401 || res.status === 403) {
    throw new AuthExpiredError();
  }
  return res;
}

/**
 * Official Google Drive REST v3 transport restricted strictly to drive.file scope.
 * Creates/reuses a single private "Salah Journal" folder and single encrypted file.
 */
export const googleDriveTransport: CloudDriveTransport = {
  async findOrCreateFolder(accessToken: string): Promise<string> {
    const q = encodeURIComponent(
      `name = '${DRIVE_FOLDER_NAME}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`
    );
    const listRes = await driveFetch(
      `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)&spaces=drive&pageSize=5`,
      accessToken
    );
    if (!listRes.ok) throw new Error(`Drive folder search failed (${listRes.status}).`);
    const listJson = (await listRes.json()) as { files?: Array<{ id: string }> };
    if (listJson.files && listJson.files.length > 0) {
      return listJson.files[0]!.id;
    }

    const createRes = await driveFetch(
      'https://www.googleapis.com/drive/v3/files?fields=id',
      accessToken,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: DRIVE_FOLDER_NAME,
          mimeType: 'application/vnd.google-apps.folder',
        }),
      }
    );
    if (!createRes.ok) throw new Error(`Drive folder creation failed (${createRes.status}).`);
    const created = (await createRes.json()) as { id: string };
    return created.id;
  },

  async findSyncFile(accessToken: string, folderId: string): Promise<string | null> {
    const q = encodeURIComponent(
      `'${folderId}' in parents and name = '${DRIVE_SYNC_FILENAME}' and trashed = false`
    );
    const res = await driveFetch(
      `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,modifiedTime)&spaces=drive&pageSize=5`,
      accessToken
    );
    if (!res.ok) throw new Error(`Drive file search failed (${res.status}).`);
    const json = (await res.json()) as { files?: Array<{ id: string }> };
    return json.files && json.files.length > 0 ? json.files[0]!.id : null;
  },

  async downloadBlob(
    accessToken: string,
    fileId: string
  ): Promise<EncryptedCloudBlob | null> {
    const res = await driveFetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
      accessToken
    );
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`Drive download failed (${res.status}).`);
    return (await res.json()) as EncryptedCloudBlob;
  },

  async uploadBlob(
    accessToken: string,
    folderId: string,
    existingFileId: string | null,
    blob: EncryptedCloudBlob
  ): Promise<string> {
    const bodyText = JSON.stringify(blob);

    if (existingFileId) {
      const res = await driveFetch(
        `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(existingFileId)}?uploadType=media&fields=id`,
        accessToken,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: bodyText,
        }
      );
      if (!res.ok) throw new Error(`Drive update failed (${res.status}).`);
      const json = (await res.json()) as { id: string };
      return json.id;
    }

    const boundary = `salah_journal_boundary_${Date.now()}`;
    const metadata = JSON.stringify({
      name: DRIVE_SYNC_FILENAME,
      parents: [folderId],
      mimeType: 'application/json',
    });
    const multipart =
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n` +
      `--${boundary}\r\nContent-Type: application/json\r\n\r\n${bodyText}\r\n` +
      `--${boundary}--`;

    const res = await driveFetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id',
      accessToken,
      {
        method: 'POST',
        headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
        body: multipart,
      }
    );
    if (!res.ok) throw new Error(`Drive upload failed (${res.status}).`);
    const json = (await res.json()) as { id: string };
    return json.id;
  },

  async deleteSyncFile(accessToken: string, fileId: string): Promise<void> {
    const res = await driveFetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`,
      accessToken,
      { method: 'DELETE' }
    );
    if (!res.ok && res.status !== 404) {
      throw new Error(`Could not delete cloud backup (${res.status}).`);
    }
  },
};
