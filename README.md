# Salah Journal — Offline Salah, Qaza, Adhkar & Quran Tracker

A calm, ad-free, privacy-first digital journal for daily Salah tracking, Qaza recovery, verified daily Adhkar, Custom Dhikr Tasbih, and Quran reading — built as an installable Progressive Web App (PWA) for iPad, iPhone, Android, and desktop browsers.

**Live App (GitHub Pages):** https://tirandazadiba1-blip.github.io/salah-journal/

> **Private, Offline-First & Permanently Ad-Free:** Works 100% locally in your device's IndexedDB with automatic saving on every tap. Optional client-side AES-256-GCM encrypted Google Drive synchronization (`drive.file` scope only) lets you sync privately across your own devices using your personal `Salah Journal` Drive folder. Zero developer servers, zero analytics, zero ads, and zero paywalls.

---

## Core Features

- **Signature Main Qaza Countdown:** Oversized remaining prayer days countdown at the top of the Home Dashboard — counts exact historical and current dates with at least one remaining Qaza prayer, shows all 5 prayer-specific balances, partial progress, full days recovered today, and celebrates every cleared full day.
- **Unified Daily Ibadah Workspace (`Today` · `Qaza` · `Adhkar`):**
  - **Today Mode:** Five daily Salah prayers, one-tap **Menstruation** toggle (auto-exempts remaining prayers across days without affecting Qaza or streaks, preserves already completed prayers, awards +5 daily check-in XP), and clean Pending/Done/Missed controls.
  - **Qaza Mode:** Direct one-tap `+1` and `−` undo counters for Fajr, Dhuhr, Asr, Maghrib, and Isha plus **Log all five Qaza prayers**, automatically filling your oldest outstanding historical calendar dots.
  - **Adhkar Mode:** Compact checklist with circular one-tap completion controls and an **Expanded Adhkar Reading Sheet** (bottom sheet on mobile, dialog on iPad/desktop) with adjustable Arabic text size, transliteration, translation, verified Hadith link, and pinned counter.
- **Comprehensive Adhkar & Dua Library + My Daily Adhkar:** 56 verified remembrances and Duas organized across **17 categories** (including **Protection** with 5 subcategories: Evil, Sihr/Magic, Shaytan, Harm & Calamities, and the Evil Eye; plus Rizq, Knowledge, Imaan, Forgiveness, Gratitude, Patience, Distress, Health, Guidance, Family, and General Remembrance). Sourced exclusively from **The Quran**, **Sahih al-Bukhari**, and **Sahih Muslim**. Users explicitly pick which Adhkar to add to **My Daily Adhkar** with custom schedules, ordering, and clearly distinguished personal repetition goals.
- **Custom Dhikr & Digital Tasbih:** Unlimited personal Dhikr counters (clearly separated from verified Hadith counts) with a full-focus circular Digital Tasbih counter.
- **Complete Interactive Quran Reader:**
  - All **114 Surahs**, **30 Juz**, and **6,236 Ayahs** with verified Uthmani Arabic text rendered in locally bundled **Amiri Quran**, published English translations (**Saheeh International**, **M.A.S. Abdel Haleem**, **M. Pickthall**, **A. Yusuf Ali**), word-by-word transliteration, verified **Tajweed** annotations with accessible pattern + color legend, and **Tafsir Ibn Kathir (Abridged — Darussalam English Edition)**.
  - **Authentic Human Recitation & Word-by-Word Synchronization:** Recitation by **Sheikh Mishary Rashid Alafasy** (`Quran.com` / `QuranicAudio.com`) with genuine reciter-matched word-level timestamps, Ayah-by-Ayah & Continuous reading modes, repeat modes (`1×`, `3×`, `5×`, `Loop`), slow pitch-preserving playback (`0.75x`, `0.85x`, `1x`, `1.25x`), and optional Surah-level offline audio storage (stored privately in Cache API and excluded from cloud sync).
  - **Long-Press Word Pronunciation:** Press and hold any Arabic word (or use the accessible Pronounce button) to hear Sheikh Mishary Alafasy's contextual recitation clip or standalone word pronunciation by **Imam Wisam Sharieff** (Quran.com WBW), with transparent reciter attribution.
  - **Quran Dashboard, Goals, Streaks, Bookmarks & Timer:** Daily Ayah goal (`5`, `10`, `20`, custom), confirmed Ayah progress (never auto-marked on display/playback), unique vs. reread tracking, local-date streaks, bookmarks & personal notes, integrated reading timer + physical Mushaf logging, and 9 Quran achievement stickers.
  - See [docs/QURAN_SOURCES_AND_VERIFICATION.md](docs/QURAN_SOURCES_AND_VERIFICATION.md) for the complete Source & Licensing Manifest and Religious Verification Report.
- **Compact Qaza Journal & Goal Planner:** Expandable lazy-loaded year sections with persistent collapse state, compact 12-month 5-dot grids, individual day editing, and transparent offline goal projections showing exact remaining years, months, and days.
- **Unified Habit XP, Peaceful Levels & 68 Collectible Stickers:** Auto-saved XP ledger progressing from *Little Seed* to *Radiant Garden*, with **68 original SVG stickers** organized into 7 album categories (*Daily Salah*, *Qaza Journey*, *Adhkar & Dhikr*, *Quran Reading*, *Consistency*, *Personal Goals*, and *XP Milestones*). Stickers and XP are explicitly presented as habit-tracking metrics only, never divine rewards.
- **Optional Encrypted Google Drive Sync & JSON Backup:** Sign in with Google (`drive.file` scope) to sync an AES-256-GCM encrypted backup inside your personal `Salah Journal` folder with conflict-safe cross-device merging, plus manual JSON export/import anytime.
- **Four Full Aesthetic Themes:** **Matcha**, **Baby Pink**, **Baby Blue**, and **Coffee** — switch anytime without modifying records.

---

## Technology Stack

- **Frontend:** React 19, TypeScript (strict mode), Vite 6, Tailwind CSS v4
- **Local Persistence & Sync:** IndexedDB via Dexie.js (schema v6 with safe v1 → v2 → v3 → v4 → v5 → v6 migrations), Web Crypto API (`AES-GCM-256` + `PBKDF2-SHA256`), Google Identity Services OAuth 2.0 + Drive v3 (`drive.file`)
- **State, Routing & Charts:** Zustand, React Router (`HashRouter`), Recharts, Lucide React, Motion (`motion/react`), locally bundled `@fontsource` fonts
- **Dates & PWA:** `date-fns`, `vite-plugin-pwa` (Workbox offline app-shell caching)
- **Testing & CI/CD:** Vitest, React Testing Library, `fake-indexeddb`, Playwright (Desktop Chrome, Desktop Edge, WebKit iPad Portrait, WebKit iPad Landscape, Mobile), GitHub Actions, GitHub Pages

---

## Local Development & Testing

```bash
git clone https://github.com/tirandazadiba1-blip/salah-journal.git
cd salah-journal
npm install
npm run dev
```

### Optional Google Drive Sync Configuration (Maintainers)

End users never enter OAuth credentials in the app. To enable **Continue with Google** / **Connect Google** for your deployment:

1. Create a Google Cloud project, enable the **Google Drive API**, and create an **OAuth 2.0 Web Client ID** with your GitHub Pages origin (`https://<username>.github.io`) and local dev origin (`http://localhost:5173`) under Authorized JavaScript origins.
2. Add the public OAuth Web Client ID as a GitHub Actions repository variable or secret named `VITE_GOOGLE_CLIENT_ID` (or in local `.env.local` as `VITE_GOOGLE_CLIENT_ID=...`). Never commit client secrets or personal tokens.
3. If `VITE_GOOGLE_CLIENT_ID` is not set at build time, the app works 100% locally and displays a friendly unavailable notice instead of technical instructions.

### Run All Verification Checks

```bash
npm run typecheck      # Strict TypeScript check
npm test               # 55 Vitest unit & integration tests
npm run build          # Production PWA build + Workbox service worker
npx playwright test    # 10 E2E & offline tests across Chrome, Edge, iPad & Mobile
```

---

## Installing on iPad, iPhone & Android

### iPad & iPhone (Safari)
1. Open **https://tirandazadiba1-blip.github.io/salah-journal/** in **Safari**.
2. Tap **Share**.
3. Select **Add to Home Screen**.
4. Enable **Open as Web App** if shown and tap **Add**.

### Android & Desktop (Chrome / Edge)
1. Open **https://tirandazadiba1-blip.github.io/salah-journal/** in **Chrome** or **Edge**.
2. Tap the browser menu (**⋮**) or install icon and select **Install app**.

---

## Privacy & Security

- All personal data is saved automatically to your browser's local **IndexedDB**.
- Optional Google Drive sync uses only the restricted `drive.file` scope (accessing only files created by Salah Journal inside your own private `Salah Journal` Drive folder) and encrypts your data client-side with AES-256-GCM before upload.
- Never stores secrets, passwords, or personal user records in the repository.

---

## License

Released under the [MIT License](LICENSE).
