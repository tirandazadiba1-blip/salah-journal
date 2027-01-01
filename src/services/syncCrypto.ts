import type { SyncEnvelope } from './syncMergeEngine';

export interface EncryptedCloudBlob {
  format: 'salah-journal-encrypted-v1';
  algorithm: 'AES-GCM-256';
  kdf: 'PBKDF2-SHA256';
  iterations: number;
  saltBase64: string;
  ivBase64: string;
  ciphertextBase64: string;
  revision: number;
  updatedAt: string;
  deviceId: string;
  accountHintHash: string;
}

const PBKDF2_ITERATIONS = 250_000;

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function getSubtle(): SubtleCrypto {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('Web Crypto API is unavailable in this browser context.');
  }
  return subtle;
}

async function deriveAesKey(
  passphrase: string,
  accountSub: string,
  salt: Uint8Array
): Promise<CryptoKey> {
  const subtle = getSubtle();
  const encoder = new TextEncoder();
  const material = await subtle.importKey(
    'raw',
    encoder.encode(`${passphrase}::${accountSub}`),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  return subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function hashAccountHint(accountSub: string): Promise<string> {
  const subtle = getSubtle();
  const digest = await subtle.digest(
    'SHA-256',
    new TextEncoder().encode(`salah-journal:${accountSub}`)
  );
  return bytesToBase64(new Uint8Array(digest)).slice(0, 16);
}

export async function encryptSyncEnvelope(
  envelope: SyncEnvelope,
  passphrase: string,
  accountSub: string
): Promise<EncryptedCloudBlob> {
  if (!passphrase || passphrase.trim().length < 6) {
    throw new Error('Sync passphrase must be at least 6 characters.');
  }
  const subtle = getSubtle();
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(passphrase, accountSub, salt);

  const plaintext = new TextEncoder().encode(JSON.stringify(envelope));
  const encryptedBuf = await subtle.encrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    key,
    plaintext
  );

  return {
    format: 'salah-journal-encrypted-v1',
    algorithm: 'AES-GCM-256',
    kdf: 'PBKDF2-SHA256',
    iterations: PBKDF2_ITERATIONS,
    saltBase64: bytesToBase64(salt),
    ivBase64: bytesToBase64(iv),
    ciphertextBase64: bytesToBase64(new Uint8Array(encryptedBuf)),
    revision: envelope.revision,
    updatedAt: envelope.updatedAt,
    deviceId: envelope.deviceId,
    accountHintHash: await hashAccountHint(accountSub),
  };
}

export class SyncDecryptionError extends Error {
  constructor(message = 'Could not decrypt cloud backup. Check your sync passphrase.') {
    super(message);
    this.name = 'SyncDecryptionError';
  }
}

export async function decryptSyncEnvelope(
  blob: EncryptedCloudBlob,
  passphrase: string,
  accountSub: string
): Promise<SyncEnvelope> {
  if (!blob || blob.format !== 'salah-journal-encrypted-v1') {
    throw new SyncDecryptionError('Unrecognized cloud backup format.');
  }

  const subtle = getSubtle();
  const salt = base64ToBytes(blob.saltBase64);
  const iv = base64ToBytes(blob.ivBase64);
  const ciphertext = base64ToBytes(blob.ciphertextBase64);

  try {
    const key = await deriveAesKey(passphrase, accountSub, salt);
    const decryptedBuf = await subtle.decrypt(
      { name: 'AES-GCM', iv: iv as BufferSource },
      key,
      ciphertext as BufferSource
    );
    const json = new TextDecoder().decode(decryptedBuf);
    const parsed = JSON.parse(json) as SyncEnvelope;
    if (!parsed || parsed.format !== 'salah-journal-sync-v1') {
      throw new SyncDecryptionError('Decrypted backup failed validation.');
    }
    return parsed;
  } catch (err) {
    if (err instanceof SyncDecryptionError) throw err;
    throw new SyncDecryptionError();
  }
}

const RECOVERY_WORDS = [
  'salam', 'fajr', 'noor', 'sabr', 'garden', 'crescent', 'olive', 'bloom',
  'mercy', 'dawn', 'star', 'tranquil', 'lantern', 'petal', 'cedar', 'lotus',
  'spring', 'breeze', 'journal', 'amber', 'pearl', 'meadow', 'horizon', 'calm',
];

export function generateRecoveryPassphrase(): string {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(6));
  const words = Array.from(bytes.slice(0, 4)).map(
    (b) => RECOVERY_WORDS[b % RECOVERY_WORDS.length]!
  );
  const num = ((bytes[4]! << 8) | bytes[5]!) % 9000 + 1000;
  return `${words.join('-')}-${num}`;
}
