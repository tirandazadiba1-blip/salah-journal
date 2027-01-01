import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Lock } from 'lucide-react';

/**
 * Minimal, transparent privacy disclosure hosted inside the existing GitHub Pages app
 * (for Google OAuth Consent Screen compliance without creating any commercial website).
 */
export const PrivacyPage: React.FC = () => {
  return (
    <div className="max-w-2xl mx-auto py-8 px-4 space-y-5">
      <Link to="/" className="btn-ghost !min-h-[38px] text-xs inline-flex">
        <ArrowLeft className="w-4 h-4" /> Back to Salah Journal
      </Link>

      <article className="journal-card p-6 sm:p-8 space-y-4 text-sm leading-relaxed text-[var(--text-secondary)]">
        <div className="flex items-center gap-2.5 text-[var(--text-primary)]">
          <Lock className="w-5 h-5 text-[var(--accent-primary)]" />
          <h1 className="text-3xl font-bold">Salah Journal Privacy Disclosure</h1>
        </div>

        <p>
          Salah Journal is a free, non-commercial, personal offline-first Progressive Web App. There is no backend server, no central database, no analytics, and no advertising.
        </p>

        <h2 className="text-xl font-bold text-[var(--text-primary)] pt-2">
          1. Local Storage on Your Device
        </h2>
        <p>
          All personal records — including your name, date of birth, daily Salah, Qaza history, menstruation and exemption periods, Adhkar, Custom Dhikr, Quran reading sessions, XP, and achievements — are stored locally inside your browser&apos;s IndexedDB storage.
        </p>

        <h2 className="text-xl font-bold text-[var(--text-primary)] pt-2">
          2. Optional Google Drive Synchronization
        </h2>
        <p>
          Connecting a Google account is completely optional. When you choose to connect Google Drive, Salah Journal requests only the restricted <code>drive.file</code> scope (plus basic profile email/ID to isolate accounts), which grants access exclusively to the private <strong>Salah Journal</strong> folder created by this app inside your own Google Drive.
        </p>
        <p>
          Before any data is uploaded, it is encrypted on your device with AES-256-GCM using your personal sync passphrase. Backup files are never made public, never shared with the developer, and can be disconnected or deleted anytime in Settings.
        </p>

        <h2 className="text-xl font-bold text-[var(--text-primary)] pt-2">
          3. Data Control &amp; Deletion
        </h2>
        <p>
          You can export a local JSON backup, disconnect Google Drive, delete your encrypted cloud backup file, or erase all local device data directly from the Settings screen at any time.
        </p>
      </article>
    </div>
  );
};
