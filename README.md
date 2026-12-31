# Salah Journal — Offline Salah & Qaza Tracker

A calm, aesthetic, privacy-first digital journal for daily Salah tracking and historical Qaza recovery — built as an installable Progressive Web App (PWA) tailored for Apple iPad, mobile phones, and desktop browsers.

**Live App (GitHub Pages):** https://tirandazadiba1-blip.github.io/salah-journal/

> **100% Private & Offline-First:** Zero accounts, zero backend servers, zero analytics, and zero cloud tracking. All prayers, historical estimates, exemption periods, and collectible stickers stay strictly inside your device's local IndexedDB storage.

---

## Highlights & Features

- **Four Full Aesthetic Themes:** Switch anytime between **Matcha** (botanical garden), **Baby Pink** (soft journal with bows & florals), **Baby Blue** (dreamy sky with clouds, moons & stars), and **Coffee** (cozy warm minimalist) without altering your data.
- **Thoughtful 6-Step Onboarding:** Live theme previews, personal profile & automatic age calculation, Qaza starting date options (7th birthday, 10th birthday, or custom date with a gentle disclaimer that age selection is a personal tracking assumption), non-assumptive historical estimation with private exemption periods, and goal selection.
- **Daily Salah Tracker:** One-tap completion for Fajr, Dhuhr, Asr, Maghrib, and Isha with four statuses (`Pending`, `Completed`, `Missed`, `Exempt`), undo support, end-of-day review for unresolved days, weekly & monthly history, and automatic Qaza balance synchronization.
- **Qaza Journal (Signature Historical Calendar):** Expandable year-by-year lazy-loaded calendar from your starting date to today. Each day displays five canonical accessible dots (`Fajr · Dhuhr · Asr · Maghrib · Isha`) with distinct shapes beyond color alone (hollow ring = outstanding Qaza, solid circle = completed, crossed square = exempt, neutral dot = unclassified). Tap any day for individual prayer corrections.
- **Quick Qaza Logging:** Log multiple prayer categories in one reviewable action, automatically matching the oldest outstanding Qaza slots first, preventing negative balances, and recording undoable completion transactions.
- **Offline Intelligent Goal Planner & Analytics:** Deterministic local projections for Gentle, Balanced, Accelerated, Custom (total or per-prayer), and Target Date / Timeline (1, 2, 5, 10 years) plans. Accounts for uneven remaining balances across prayer types and updates live alongside theme-aware Recharts analytics.
- **Collectible Sticker Album:** 13 original illustrated SVG achievements (*First Step*, *Little Bloom*, *Growing Faith*, *Shining Star*, *Flourishing Garden*, *Full Bloom*, *Golden Journey*, *Peaceful Day*, *Consistent Week*, *Monthly Milestone*, *Completed Chapter*, *Year of Progress*, *Journey Complete*). Earned stickers are never revoked if a prayer is missed later.
- **Mandatory JSON Backup & Restore:** Export complete backups, validate schema versions, preview imported records before replacing local data, and restore inside an atomic IndexedDB transaction with automatic rollback on failure.
- **Installable iPad PWA:** Standalone home-screen web app with locally bundled typography (`@fontsource`), custom icons, safe-area support, and Workbox offline app-shell caching.

---

## Screenshots

*All screenshots below use fictional sample data ("Amina").*

| iPad Landscape — Matcha Dashboard | iPad Landscape — Qaza Journal |
| --- | --- |
| ![Dashboard Matcha iPad](docs/screenshots/dashboard-matcha-ipad.png) | ![Qaza Journal iPad](docs/screenshots/qaza-journal-ipad.png) |

| Goal Planner & Analytics | Sticker Collection — Baby Pink |
| --- | --- |
| ![Goal Planner iPad](docs/screenshots/goal-planner-ipad.png) | ![Sticker Collection Baby Pink](docs/screenshots/stickers-babypink-ipad.png) |

| iPad Portrait — Baby Blue | Mobile — Coffee Theme |
| --- | --- |
| ![Dashboard Baby Blue Portrait](docs/screenshots/dashboard-babyblue-portrait.png) | ![Dashboard Coffee Mobile](docs/screenshots/dashboard-coffee-mobile.png) |

---

## Technology Stack

- **Frontend:** React 19, TypeScript (strict mode), Vite 6, Tailwind CSS v4
- **Local Persistence:** IndexedDB via Dexie.js (`dexie`, `dexie-react-hooks`) with schema versioning & migrations
- **State & Routing:** Zustand + React Router (`HashRouter` for seamless GitHub Pages support)
- **Visualizations & UI:** Recharts, Lucide React, Motion (`motion/react`), locally bundled `@fontsource` fonts
- **Dates & PWA:** `date-fns` (timezone-safe local calendar keys), `vite-plugin-pwa` (Workbox)
- **Testing & CI/CD:** Vitest, React Testing Library, `fake-indexeddb`, Playwright (Chromium, WebKit, iPad & Mobile viewports), GitHub Actions, GitHub Pages

---

## Architecture Overview

```text
src/
├── components/
│   ├── artwork/        # Original SVG theme motifs & 13 collectible stickers
│   └── layout/         # Responsive collapsible sidebar + mobile tab shell
├── db/                 # Dexie IndexedDB schema & version migrations
├── domain/             # Strict TypeScript domain models & canonical prayer types
├── features/
│   ├── dashboard/      # Daily hub, quick actions, consistency & trend preview
│   ├── daily/          # Daily Salah tracker, End-of-Day review, weekly/monthly views
│   ├── goals/          # Offline Qaza goal planner & Recharts analytics suite
│   ├── onboarding/     # 6-step guided setup & optional sample journal loader
│   ├── qaza/           # Lazy-loaded year/month Qaza Journal, day editor, Quick Qaza modal
│   ├── settings/       # Profile, themes, start date previewer, exemptions, backup/restore
│   └── stickers/       # Collectible sticker album with progress indicators
├── hooks/              # Reactive Dexie live-query hooks
├── services/           # Pure calculation engines + atomic transactional DB services
├── state/              # Lightweight Zustand UI store
├── styles/             # Theme CSS custom properties, safe areas, accessible dots
├── themes/             # Theme definitions & chart color palettes
├── tests/              # Vitest unit & integration tests
└── utils/              # Timezone-safe YYYY-MM-DD local calendar & leap-year helpers
```

### Compact Decades-Scale Storage Model

To support decades of historical prayer records effortlessly on iPad browsers, Salah Journal packs each calendar month (`YYYY-MM`) into a compact `PrayerMonthRecord` with a fixed-length slot string (`daysInMonth × 5`) plus cached per-prayer summary counts (`missed`, `recovered`, `dailyDone`, `exempt`, `unclassified`). This keeps 30+ years of daily records under ~100 KB, makes balance aggregation O(months), prevents duplicate prayer entries structurally, and allows the Qaza Journal to lazy-load only expanded years.

---

## Local Development

### Prerequisites

- Node.js 20+
- npm 10+

### Setup & Run

```bash
git clone https://github.com/tirandazadiba1-blip/salah-journal.git
cd salah-journal
npm install
npm run dev
```

### Production Build & Local Preview

```bash
npm run build
npm run preview
```

---

## Running Tests

```bash
# TypeScript strict check
npm run typecheck

# Unit & integration tests (Vitest + React Testing Library + fake-indexeddb)
npm test

# End-to-end tests across Chromium, iPad Portrait, iPad Landscape & Mobile
npm run build
npx playwright test
```

---

## Installing on iPad (Safari Offline PWA)

1. Open the deployed HTTPS URL using **Safari** on your iPad.
2. Tap the **Share** button in the Safari toolbar.
3. Select **Add to Home Screen**.
4. Enable **Open as Web App** if shown.
5. Tap **Add**.

Once opened at least once online so the service worker finishes caching the app shell and local fonts, all core features work with **Airplane Mode enabled**.

---

## Privacy & Local Storage

- All personal data (name, date of birth, prayer logs, historical estimates, exemption periods, goals, and achievements) is stored strictly in your browser's local **IndexedDB**.
- Nothing is transmitted to GitHub, analytics platforms, or external APIs.
- Anyone visiting the public GitHub Pages URL gets their own completely isolated local journal on their device.
- **Important:** Because mobile browsers can occasionally evict storage if a device runs low on space or browser history is cleared, use **Settings → Backup & Restore → Export JSON Backup** regularly to save a copy to your iPad Files app. Backup files contain personal information in readable JSON — store them privately.

---

## Known Limitations

- **No Automatic Cloud Sync:** By design for zero-cost privacy, data does not sync automatically between devices. Use JSON export/import to move between devices.
- **iOS/iPadOS PWA Prompts:** Safari on iPadOS does not support Chromium's `beforeinstallprompt` banner; installation uses Safari's built-in **Share → Add to Home Screen** flow.
- **Real-Device Verification:** Automated Playwright Chromium/WebKit tests verify layout, persistence, and offline caching in emulated viewports, which does not replace final real-device Safari installation and airplane-mode testing on a physical iPad.

---

## License

Released under the [MIT License](LICENSE).
