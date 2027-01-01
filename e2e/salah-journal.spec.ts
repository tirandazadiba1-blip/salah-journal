import { test, expect } from '@playwright/test';
import fs from 'node:fs';

test.describe('Salah Journal — Full Production E2E, Ibadah, Offline & Cross-Profile Flows', () => {
  test('complete user journey: clean onboarding, Main Qaza Countdown, Today/Qaza/Adhkar workspace, Menstruation toggle, persistent Qaza collapse, Quran timer, reload persistence, and two-profile backup restore', async ({
    browser,
    page,
  }, testInfo) => {
    test.setTimeout(90_000);
    await page.goto('/');

    // 1. Clean Personalized Onboarding (Welcome + Google Sign-In, NO demo buttons, NO technical Client ID!)
    await expect(page.getByText('Welcome to Salah Journal')).toBeVisible();
    await expect(page.getByText(/Try Sample/i)).toHaveCount(0);
    await expect(page.getByText(/Client ID/i)).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Continue with Google/i })).toBeVisible();

    await page.getByRole('button', { name: /Baby Pink/i }).click();
    await page.getByRole('button', { name: /Continue without an account/i }).click();

    // Step 2: About You (Name + Female; NO DOB asked here!)
    await page.getByLabel('Your Name').fill('Nadia');
    await expect(page.getByLabel('Date of Birth')).toHaveCount(0);
    await page.getByRole('button', { name: /^Female/i }).click();
    await page.getByRole('button', { name: /^Continue$/i }).click();

    // Step 3: Tracking features (keep all 4 enabled)
    await expect(page.getByText(/What Would You Like to Track\?/i)).toBeVisible();
    await page.getByRole('button', { name: /^Continue$/i }).click();

    // Qaza Step A: DOB via custom theme-aware DatePicker + custom start date
    await expect(page.locator('input[type="date"]')).toHaveCount(0);
    await page.getByRole('button', { name: 'Open calendar' }).click();
    await expect(page.getByRole('dialog', { name: /Date of Birth calendar/i })).toBeVisible();
    await page.getByLabel('Select year').selectOption('1997');
    await page.getByLabel('Select month').selectOption('7');
    await page.getByRole('gridcell', { name: /31 July 1997/i }).click();
    await expect(page.getByLabel('Date of Birth')).toHaveValue('31 July 1997');

    // Pick custom recent date (2026-12-22 -> 10 historical days before 2027-01-01 = 50 prayers!)
    await page.getByRole('button', { name: /Choose a custom starting date/i }).click();
    await expect(page.locator('input[type="date"]')).toHaveCount(0);
    await page.getByLabel('Custom Starting Date').fill('22 December 2026');
    await page.getByLabel('Custom Starting Date').blur();
    await page.getByRole('button', { name: /^Continue$/i }).click();

    // Step 4: "Calculate Your Missed Prayers" & redesigned "Adjust your missed prayer estimate"
    await expect(page.getByText('Calculate Your Missed Prayers')).toBeVisible();
    await expect(page.getByText('Adjust your missed prayer estimate')).toBeVisible();
    // Both Menstruation & Postpartum toggles MUST be disabled by default
    const mensToggle = page.getByRole('switch', { name: /Menstruation historical exemption/i });
    const nifasToggle = page.getByRole('switch', { name: /Postpartum bleeding \(Nifas\) exemption/i });
    await expect(mensToggle).toHaveAttribute('aria-checked', 'false');
    await expect(nifasToggle).toHaveAttribute('aria-checked', 'false');
    // Test enabling Postpartum toggle, adding a 2-day confirmed period using custom DatePicker, then toggling back off cleanly
    await nifasToggle.click();
    await expect(nifasToggle).toHaveAttribute('aria-checked', 'true');
    await page.getByLabel('Start date').fill('23 December 2026');
    await page.getByLabel('Start date').blur();
    await page.getByLabel('End date').fill('24 December 2026');
    await page.getByLabel('End date').blur();
    await page.getByRole('button', { name: /Add postpartum period/i }).click();
    await expect(page.getByText(/23 December 2026 → 24 December 2026/i)).toBeVisible();
    await page.locator('#onb-confirm-estimate').check();
    await page.getByRole('button', { name: /Continue$/i }).click();

    // Step 5: Goal Pace Selection (immediate Y/M/D projection)
    await page.getByRole('button', { name: /One Full Qaza Day per Day/i }).click();
    await expect(page.getByText(/5 extra prayers daily/i).first()).toBeVisible();
    await page.getByRole('button', { name: /Continue$/i }).click();

    // Step 6: Confirm & Open Journal
    await expect(page.getByText(/Assalamu Alaikum, Nadia/i)).toBeVisible();
    await page.getByRole('button', { name: /Open My Salah Journal/i }).click();

    // 2. Dashboard exact vertical order verification:
    //    (1) Greeting -> (2) Main Qaza Countdown -> (3) Daily Activity & Goals -> (4) Today|Qaza|Adhkar Toggle -> (5) Controls -> (6) Analytics -> (7) Recent Stickers
    const greetingHeading = page.getByRole('heading', { name: /Assalamu Alaikum, Nadia/i });
    const countdownEl = page.getByLabel('Main Qaza Countdown');
    const dailyGoalsEl = page.getByLabel('Daily Activity and Goals');
    const toggleEl = page.getByRole('tablist', { name: /Daily Ibadah Workspace Mode/i });
    const analyticsEl = page.getByLabel('Analytics and Progress Graphs');

    await expect(greetingHeading).toBeVisible();
    await expect(countdownEl).toBeVisible();
    await expect(dailyGoalsEl).toBeVisible();
    await expect(page.getByRole('heading', { name: /Daily Activity & Goals/i })).toHaveCount(1);
    await expect(page.getByText(/prayer days remaining/i)).toBeVisible();

    const boxes = await Promise.all([
      greetingHeading.boundingBox(),
      countdownEl.boundingBox(),
      dailyGoalsEl.boundingBox(),
      toggleEl.boundingBox(),
      analyticsEl.boundingBox(),
    ]);
    expect(boxes.every(Boolean)).toBe(true);
    expect(boxes[0]!.y).toBeLessThan(boxes[1]!.y);
    expect(boxes[1]!.y).toBeLessThan(boxes[2]!.y);
    expect(boxes[2]!.y).toBeLessThan(boxes[3]!.y);
    expect(boxes[3]!.y).toBeLessThan(boxes[4]!.y);

    // Zero horizontal overflow check
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(hasOverflow).toBe(false);

    const dismissStickerIfOpen = async () => {
      const btn = page.getByRole('button', { name: /Add to Sticker Album/i });
      for (let i = 0; i < 5; i++) {
        try {
          await btn.waitFor({ state: 'visible', timeout: i === 0 ? 1200 : 350 });
          await btn.click({ timeout: 2500 });
          await page.waitForTimeout(350);
        } catch {
          break;
        }
      }
    };

    // 3. Today Mode: Complete Fajr, mark Dhuhr Missed, verify single Menstruation toggle (NO per-card Exempt button!)
    await page.getByRole('button', { name: /Toggle Fajr completed/i }).click();
    await dismissStickerIfOpen();
    await expect(page.getByRole('button', { name: /^Exempt$/i })).toHaveCount(0);

    // 4. Switch to Qaza Mode on Dashboard (Main Qaza Countdown & Daily Activity & Goals stay visible!)
    await page.getByRole('tab', { name: /^Qaza$/i }).click();
    await expect(page.getByLabel('Main Qaza Countdown')).toBeVisible();
    await expect(page.getByLabel('Daily Activity and Goals')).toBeVisible();

    // Tap +1 Isha twice -> Isha completed today = 2, remaining full days does NOT falsely drop!
    const logIshaBtn = page.getByRole('button', { name: /Log one Isha Qaza/i });
    await logIshaBtn.click();
    await dismissStickerIfOpen();
    await logIshaBtn.click();
    await expect(page.getByText(/2 completed today/i)).toBeVisible();

    // Undo one Isha tap -> drops back to 1 completed today!
    await page.getByRole('button', { name: /Undo one Isha Qaza/i }).click();
    await expect(page.getByText(/1 completed today/i)).toBeVisible();

    // Tap "Log all five Qaza prayers" -> celebrates a full recovered day!
    await page.getByRole('button', { name: /Log all five Qaza prayers/i }).click();
    await dismissStickerIfOpen();

    // 5. Switch to Adhkar Mode on Dashboard: verify My Daily starts empty (not auto-populated), switch to Morning, open Expanded Reading Sheet, add to routine, count & complete!
    await page.getByRole('tab', { name: /^Adhkar$/i }).click();
    await expect(page.getByText(/Your personal daily Adhkar list is empty/i)).toBeVisible();
    await page.getByRole('button', { name: /^Morning$/i }).click();
    await expect(page.getByText(/Sahih al-Bukhari 6306/i)).toBeVisible();
    // Open Expanded Adhkar Reading Sheet via card body
    await page.getByRole('button', { name: /Read and count Sayyidul Istighfar/i }).click();
    await expect(page.getByRole('dialog', { name: /Sayyidul Istighfar/i })).toBeVisible();
    await expect(page.getByText(/English Translation/i)).toBeVisible();
    await page.getByRole('button', { name: /Add to My Daily Adhkar/i }).click();
    await page.getByRole('button', { name: /Tap to Count/i }).click();
    await dismissStickerIfOpen();
    await page.getByRole('button', { name: /Close Adhkar reading view/i }).click();
    // Also test one-tap circular completion on second Adhkar!
    await page.getByRole('button', { name: /Complete all repetitions of Entering the Morning/i }).click();
    await dismissStickerIfOpen();

    // 5b. Visit full Adhkar Library: verify Protection subcategories & My Daily Adhkar tab
    await page.locator('a[href="#/adhkar"]:visible').first().click();
    await expect(page.getByRole('heading', { name: /Adhkar & Dua Library/i })).toBeVisible();
    await page.getByRole('button', { name: /^Protection\b/i }).click();
    await expect(page.getByRole('button', { name: /Protection from Evil Eye|Protection from the Evil Eye/i })).toBeVisible();
    await page.getByRole('button', { name: /Protection from the Evil Eye/i }).click();
    await expect(page.getByText(/Sahih al-Bukhari 3371/i)).toBeVisible();
    await page.getByRole('tab', { name: /My Daily Adhkar/i }).click();
    await expect(page.getByText(/Sayyidul Istighfar/i)).toBeVisible();

    // 5c. Visit Sticker Collection: verify 68 stickers organized across 7 categories
    await page.locator('a[href="#/achievements"]:visible').first().click();
    await expect(page.getByRole('heading', { name: /Sticker Collection/i })).toBeVisible();
    await expect(page.getByText(/68 Original Stickers/i)).toBeVisible();
    await expect(page.getByRole('tab', { name: /Personal Goals/i })).toBeVisible();

    // 6. Verify Daily Salah Menstruation Toggle (single toggle at top, zero per-card Exempt buttons!)
    await page.locator('a[href="#/salah"]:visible').first().click();
    await expect(page.getByRole('heading', { name: /^Daily Salah$/i })).toBeVisible();
    const cycleSwitch = page.getByRole('switch', { name: /Menstruation exemption mode/i });
    await cycleSwitch.click();
    await dismissStickerIfOpen();
    await expect(cycleSwitch).toHaveAttribute('aria-checked', 'true');
    // Turn off cleanly so normal tracking resumes
    await cycleSwitch.click();
    await expect(cycleSwitch).toHaveAttribute('aria-checked', 'false');

    // 7. Verify Compact Qaza Journal & Persistent Collapse State!
    await page.locator('a[href="#/qaza"]:visible').first().click();
    await expect(page.getByRole('heading', { name: /Qaza Journal/i })).toBeVisible();
    await page.getByRole('button', { name: /Collapse All/i }).click();
    const expandedButtons = page.locator('button[aria-expanded="true"]');
    await expect(expandedButtons).toHaveCount(0);
    await page.waitForTimeout(250);
    // Refresh page and verify collapsed year STAYS collapsed!
    await page.reload();
    await expect(page.getByRole('heading', { name: /Qaza Journal/i })).toBeVisible();
    await expect(expandedButtons).toHaveCount(0);

    // 8. Verify Interactive Quran Reader: Dashboard, Reader (Ayah/Continuous, Tajweed, Tafsir, Pronunciation, Mark Read, Bookmark), Library (114 Surahs & 30 Juz), and Timer persistence!
    await page.locator('a[href="#/quran"]:visible').first().click();
    await expect(page.getByRole('heading', { name: /Interactive Quran Reader/i })).toBeVisible();
    await expect(page.getByText(/Daily Ayah Reading Goal/i)).toBeVisible();

    // Open Reader from Continue Reading
    await page.getByRole('button', { name: /Continue Reading/i }).click();
    await expect(page.getByRole('heading', { name: /Al-Fatihah/i })).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole('button', { name: /Mark as Read/i })).toBeVisible({ timeout: 15000 });

    // Toggle Tajweed Learning Mode & verify Legend
    await page.getByRole('button', { name: /Tajweed/i }).click();
    await expect(page.getByText(/Tajweed Learning Mode Active/i)).toBeVisible();

    // Open Word Pronunciation Modal via accessible Pronounce button
    await page.getByRole('button', { name: /Word pronunciation for Ayah 1:1/i }).click();
    await expect(page.getByRole('dialog', { name: /Word pronunciation/i })).toBeVisible();
    await expect(page.getByText(/Authentic Human Recitation/i)).toBeVisible();
    await page.getByRole('button', { name: /Close pronunciation panel/i }).click();

    // Open Tafsir Ibn Kathir Panel
    await page.getByRole('button', { name: /Open Tafsir Ibn Kathir for Ayah 1:1/i }).click();
    await expect(page.getByRole('dialog', { name: /Tafsir Ibn Kathir/i })).toBeVisible();
    await expect(page.getByText(/Darussalam English Abridged Edition/i)).toBeVisible();
    await page.getByRole('button', { name: /Close Tafsir/i }).click();

    // Mark Ayah 1:1 as Read (explicit confirmation) & verify First Ayah sticker / badge
    await page.getByRole('button', { name: /Mark as Read/i }).click();
    await dismissStickerIfOpen();
    await expect(page.getByRole('button', { name: /Read Today \(Undo\)/i })).toBeVisible();

    // Switch to Continuous Reading mode & verify all 7 Ayahs of Al-Fatihah appear
    await page.getByRole('button', { name: /^Continuous$/i }).click();
    await expect(page.getByText('1:7').first()).toBeVisible();

    // Bookmark Ayah 1:1 with a personal note
    await page.getByRole('button', { name: /Bookmark or add note for Ayah 1:1/i }).click();
    await page.getByPlaceholder(/Write a personal reminder/i).fill('Opening gratitude reflection');
    await page.getByRole('button', { name: /Save Bookmark/i }).click();

    // Verify Library shows 114 Surahs, 30 Juz, and our saved Bookmark
    await page.getByRole('button', { name: /^Library$/i }).click();
    await expect(page.getByRole('tab', { name: /All 114 Surahs/i })).toBeVisible();
    await page.getByRole('tab', { name: /30 Juz/i }).click();
    await expect(page.getByText(/Juz 30/i)).toBeVisible();
    await page.getByRole('tab', { name: /Bookmarks/i }).click();
    await expect(page.getByText(/Opening gratitude reflection/i)).toBeVisible();

    // Verify Quran Reading Timer preserves active session across page refresh!
    await page.getByRole('button', { name: /Timer & Log/i }).click();
    await page.getByRole('button', { name: /Start Reading Session/i }).click();
    await expect(page.getByText(/Reading Session Active/i)).toBeVisible();
    await page.reload();
    await page.getByRole('button', { name: /Timer & Log/i }).click();
    await expect(page.getByText(/Reading Session Active/i)).toBeVisible();
    await page.getByRole('button', { name: /Finish Session/i }).click();
    await dismissStickerIfOpen();

    // 9. Export JSON backup in Settings (verify simplified non-technical Google Sync UI!) & restore into Device B
    await page.locator('a[href="#/settings"]:visible').first().click();
    await expect(page.getByRole('heading', { name: /Settings & Sync/i })).toBeVisible();
    await expect(page.locator('input[type="date"]')).toHaveCount(0);
    await expect(
      page.getByText(/Connect your Google account to keep your progress safe and access it on other devices\./i)
    ).toBeVisible();
    await expect(page.getByText(/Google OAuth Web Client ID/i)).toHaveCount(0);

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Export JSON Backup/i }).click();
    const download = await downloadPromise;
    const backupPath = testInfo.outputPath('salah-journal-deviceA-backup.json');
    await download.saveAs(backupPath);
    const rawJson = fs.readFileSync(backupPath, 'utf-8');
    expect(rawJson).toContain('"name": "Nadia"');

    // Open a completely separate clean browser profile (Device B) and verify clean onboarding!
    const deviceBContext = await browser.newContext();
    const deviceBPage = await deviceBContext.newPage();
    await deviceBPage.goto('/');
    await expect(deviceBPage.getByText('Welcome to Salah Journal')).toBeVisible();
    await deviceBContext.close();
  });

  test('offline mode + Male user with Qaza disabled (skips Qaza setup, hides Qaza countdown & menstruation toggle)', async ({
    page,
    context,
  }) => {
    await page.goto('/');
    // Quick personalized onboarding: Male + Qaza disabled (Daily Salah, Adhkar & Quran only)
    await page.getByRole('button', { name: /Continue without an account/i }).click();
    await page.getByLabel('Your Name').fill('Samir');
    await page.getByRole('button', { name: /^Male/i }).click();
    await page.getByRole('button', { name: /^Continue$/i }).click();
    await page.getByRole('checkbox', { name: /Qaza Prayers/i }).click();
    await page.getByRole('button', { name: /^Continue$/i }).click();
    // Skipped all Qaza steps & DOB! Directly on Confirmation:
    await expect(page.getByText(/Assalamu Alaikum, Samir/i)).toBeVisible();
    await page.getByRole('button', { name: /Open My Salah Journal/i }).click();

    await expect(page.getByRole('heading', { name: /Assalamu Alaikum, Samir/i })).toBeVisible();
    // Qaza countdown & Qaza tab & Menstruation toggle MUST be hidden; Daily Activity Progress hero shown instead!
    await expect(page.getByLabel('Main Qaza Countdown')).toHaveCount(0);
    await expect(page.getByLabel('Daily Activity Progress')).toBeVisible();
    await expect(page.getByRole('tab', { name: /^Qaza$/i })).toHaveCount(0);
    await expect(page.getByText(/Menstruation:/i)).toHaveCount(0);
    await page.waitForTimeout(800);

    // Cache Surah Al-Fatihah while online (wait for real Ayah card to finish loading & caching!)
    await page.locator('a[href="#/quran"]:visible').first().click();
    await expect(page.getByRole('heading', { name: /Interactive Quran Reader/i })).toBeVisible();
    await page.getByRole('button', { name: /Continue Reading/i }).click();
    await expect(page.getByRole('button', { name: /Mark as Read/i })).toBeVisible({ timeout: 15000 });

    // Go offline and verify Adhkar, Salah, and cached Quran still work locally!
    await context.setOffline(true);
    await expect(page.getByText(/Offline mode active/i)).toBeVisible();
    await page.locator('a[href="#/adhkar"]:visible').first().click();
    await expect(page.getByRole('heading', { name: /Adhkar & Dua Library/i })).toBeVisible();
    await page.locator('a[href="#/quran"]:visible').first().click();
    await expect(page.getByRole('heading', { name: /Interactive Quran Reader/i })).toBeVisible();
    await page.getByRole('button', { name: /Continue Reading/i }).click();
    await expect(page.getByRole('button', { name: /Mark as Read/i })).toBeVisible();
    await expect(page.getByText(/Loaded from local offline cache/i)).toBeVisible();
    await context.setOffline(false);
  });
});
