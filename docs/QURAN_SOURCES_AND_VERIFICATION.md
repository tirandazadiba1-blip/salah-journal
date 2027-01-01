# Quran Content Sources, Licensing Manifest & Religious Verification Report

This document records every religious content source, edition, reciter, font, and technical safeguard used in the **Salah Journal Interactive Quran Reader**, in compliance with our strict religious authenticity and licensing policy.

> **Important Scholarly Review Notice:** Automated unit and end-to-end tests verify structural integrity (all 114 Surahs, 30 Juz, 6,236 Ayahs, zero character alteration during Tajweed rendering, exact timestamp mapping, and attribution presence). **Automated tests alone do not establish absolute religious accuracy.** Qualified human scholarly review is required before describing any religious dataset as independently verified.

---

## 1. Approved Source & Licensing Manifest

| Resource | Provider / Endpoint | Edition / Translator / Reciter | Integration & Compliance Notes |
|---|---|---|---|
| **Surah & Juz Metadata (114 Surahs, 30 Juz, 6,236 Ayahs)** | Quran.com Public API v4 (`/api/v4/chapters`, `/api/v4/juzs`) | Standard Hafs ‘an ‘Asim verse numbering (6,236 Ayahs) | Static structural metadata bundled in `src/data/quranMetadata.ts` for offline navigation. |
| **Original Arabic Quranic Text** | Quran.com Public API v4 (`/api/v4/verses/by_chapter/{id}` — `text_uthmani`) | King Fahd Glorious Quran Printing Complex (KFGQPC) Uthmani Script | Fetched dynamically on demand and cached locally in user's browser IndexedDB (`db.quranCache`) for offline reading. Never altered, rewritten, or rehosted as raw bulk JSON on GitHub. |
| **Arabic Quranic Font** | `@fontsource/amiri-quran` (SIL Open Font License 1.1) | Amiri Quran (Khaled Hosny) | Bundled locally inside the PWA for crisp, offline right-to-left Uthmani diacritic and pause-mark rendering with zero CDN dependency. |
| **English Translations** | Quran.com Public API v4 (`translations=20,85,19,22`) | Default: **Saheeh International** (#20). Optional: **M.A.S. Abdel Haleem** (#85), **M. Pickthall** (#19), **A. Yusuf Ali** (#22). | Translator and edition clearly displayed in the reader and Tafsir panel. Zero AI-generated translations. |
| **Word-by-Word Transliteration & Word Meanings** | Quran.com Public API v4 (`words=true`, `word_fields=translation,transliteration`) | Quran.com / Quranic Word-by-Word corpus | Clearly labelled in the UI as pronunciation assistance only — never a replacement for Arabic recitation. |
| **Tajweed Annotations** | Quran.com Public API v4 (`word_fields=text_uthmani_tajweed`) | Verified Quran.com Uthmani Tajweed rule markup (`ghunnah`, `ikhafa`, `idgham`, `iqlab`, `qalaqah`, `madda_*`, `ham_wasl`, `laam_shamsiyah`, `slnt`) | Parsed purely by `src/services/tajweedParser.ts`. Original Arabic characters and diacritics are never modified; accessible underline/overline patterns accompany color coding so guidance never relies solely on color. |
| **Tafsir Ibn Kathir** | Quran.com Public API v4 (`/api/v4/tafsirs/169/by_ayah/{key}`) | **Tafsir Ibn Kathir (Abridged)** — Hafiz Ibn Kathir, Darussalam English Edition (supervised by Shaykh Safiur-Rahman al-Mubarakpuri), Resource #169 | Rendered verbatim into sanitized headings and paragraphs with full edition, author, and provider credit. Zero AI summaries or synthetic commentary. |
| **Full-Surah Recitation Audio & Word Timestamps** | Quran.com QDC Public Audio API (`api.qurancdn.com/api/qdc/audio/reciters/7/audio_files?chapter={id}&segments=true`) & `download.quranicaudio.com` | **Sheikh Mishary Rashid Alafasy** (Murattal, Reciter ID 7) | Genuine reciter-matched `[wordPosition, startMs, endMs]` segments. Zero equal-division estimation, zero AI/TTS voices. Optional Surah-level offline audio is stored privately in the user's browser Cache API (`salah-journal-quran-audio-v1`), never rehosted on GitHub, and strictly excluded from JSON backups and Google Drive sync. |
| **Standalone Word Pronunciation Audio** | `audio.qurancdn.com/wbw/...` (via Quran.com WBW metadata) | **Imam Wisam Sharieff** (Quran.com Word-by-Word Pronunciation) | Explicitly credited as Imam Wisam Sharieff (never misattributed to Sheikh Mishary Rashid Alafasy). Users may switch between Sheikh Mishary Alafasy's contextual recitation clip and Imam Wisam Sharieff's standalone word recording. |
| **Built-in Hadith & Adhkar (Unchanged Policy)** | `src/data/verifiedAdhkar.ts` | Exclusively **Sahih al-Bukhari** and **Sahih Muslim** | Policy remains strictly enforced across the entire application. |

---

## 2. Security, Privacy & Free Hosting Verification

- **Zero API Secrets in Client Code:** All integrated Quran.com v4 / QDC public endpoints operate over HTTPS with CORS (`Access-Control-Allow-Origin: *`) and require no confidential client secrets or paid backend servers.
- **No Raw Database Rehosting:** Full Quranic texts, Tafsir commentary, and recitation MP3 audio are fetched dynamically by the user's browser and stored strictly inside the user's local device storage (IndexedDB `quranCache` and Cache API `salah-journal-quran-audio-v1`).
- **Sync & Backup Exclusion:** `backupService.ts` and `syncMergeEngine.ts` export and synchronize ONLY the user's personal records (confirmed Ayah progress, bookmarks, personal notes, favorite Surahs, reader settings, streaks, and reading/listening logs). Cached Quran texts, Tafsir payloads, and downloaded audio files are **never** included in backup JSONs or Google Drive sync envelopes.
- **Permanently Ad-Free & Free:** Zero ads, subscriptions, analytics, leaderboards, social profiles, or AI-generated religious content.

---

## 3. Automated & Human Verification Status

| Check | Status | Method |
|---|---|---|
| All 114 Surahs & 30 Juz totaling exactly 6,236 Ayahs | Verified (Automated) | `src/tests/quranReader.test.ts` |
| Zero mutation of Arabic letters/diacritics during Tajweed parsing | Verified (Automated) | `stripTajweedMarkupToText` exact equality tests |
| Exact word-timestamp sync, repeated words, seeking & fallback to Ayah-level highlight | Verified (Automated) | `findActiveSegmentAtTime` & `computePronunciationClipWindow` tests |
| Confirmed Ayah progress (no auto-mark on view/play), unique vs reread tracking, duplicate XP prevention, local-date streaks | Verified (Automated) | `quranProgressService` & `computeQuranProgressStats` tests |
| Dexie v3 → v4 migration preserving 100% of existing user data | Verified (Automated) | IndexedDB migration & backup/sync tests |
| Qualified Islamic Scholarly Review of full rendered Arabic, Tajweed, translation & Tafsir | **Pending Human Review** | Requires review by a qualified Quran/Tajweed scholar prior to certifying absolute religious accuracy |
| Real-device Safari iPad / iPhone & Android Chrome offline audio verification | **Pending Physical Device Test** | Playwright Chromium, Edge, and WebKit viewports tested; final real-device verification to be performed on user's iPad/phone |
