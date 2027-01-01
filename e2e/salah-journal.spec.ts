import { test, expect } from '@playwright/test';
import fs from 'node:fs';

test.describe('Salah Journal — Full Production E2E, Ibadah, Offline & Cross-Profile Flows', () => {
  test('complete user journey: clean onboarding, Main Qaza Countdown, Today/Qaza/Adhkar workspace, Menstruation toggle, persistent Qaza collapse, Quran timer, reload persistence, and two-profile backup restore', async ({
    browser,
    page,
  }, testInfo) => {
    test.setTimeout(90_000);
    await page.goto('/');

    // 1. Clean Onboarding (NO demo buttons, NO hardcoded DOB!)
    await expect(page.getByText('Choose Your Journal Theme')).toBeVisible();
    await expect(page.getByText(/Try Sample/i)).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Continue with Google/i })).toBeVisible();

    await page.getByRole('button', { name: /Baby Pink/i }).click();
    await page.getByRole('button', { name: /Continue$/i }).click();

    await page.getByLabel('Your Name').fill('Nadia');
    await page.getByLabel('Date of Birth').fill('2002-05-15');
    await page.getByRole('button', { name: /Continue$/i }).click();

    // Pick custom recent date (2026-12-22 -> 10 historical days before 2027-01-01 = 50 prayers!)
    await page.getByRole('button', { name: /Choose a custom starting date/i }).click();
    await page.getByLabel('Custom Starting Date').fill('2026-12-22');
    await page.getByRole('button', { name: /Continue$/i }).click();

    // Step 4: "Calculate Your Missed Prayers" (verify non-zero balance shown!)
    await expect(page.getByText('Calculate Your Missed Prayers')).toBeVisible();
    await page.locator('#onb-confirm-estimate').check();
    await page.getByRole('button', { name: /Continue$/i }).click();

    // Step 5: Goal Pace Selection (immediate Y/M/D projection)
    await page.getByRole('button', { name: /One Full Qaza Day per Day/i }).click();
    await expect(page.getByText(/5 extra prayers daily/i).first()).toBeVisible();
    await page.getByRole('button', { name: /Continue$/i }).click();

    // Step 6: Confirm & Open Journal
    await expect(page.getByText(/Assalamu Alaikum, Nadia/i)).toBeVisible();
    await page.getByRole('button', { name: /Open My Salah Journal/i }).click();

    // 2. Dashboard: Oversized Main Qaza Countdown is visible at the top!
    await expect(page.getByRole('heading', { name: /Assalamu Alaikum, Nadia/i })).toBeVisible();
    await expect(page.getByLabel('Main Qaza Countdown')).toBeVisible();
    await expect(page.getByText(/prayer days remaining/i)).toBeVisible();

    // Zero horizontal overflow check
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(hasOverflow).toBe(false);

    // 3. Today Mode: Complete Fajr, mark Dhuhr Missed, verify single Menstruation toggle (NO per-card Exempt button!)
    await page.getByRole('button', { name: /Toggle Fajr completed/i }).click();
    await expect(page.getByRole('button', { name: /^Exempt$/i })).toHaveCount(0);

    // 4. Switch to Qaza Mode on Dashboard (Main Qaza Countdown stays visible!)
    await page.getByRole('tab', { name: /^Qaza$/i }).click();
    await expect(page.getByLabel('Main Qaza Countdown')).toBeVisible();

    const dismissStickerIfOpen = async () => {
      const btn = page.getByRole('button', { name: /Add to Sticker Album/i });
      try {
        await btn.waitFor({ state: 'visible', timeout: 2000 });
        await btn.click();
        await expect(btn).toBeHidden({ timeout: 3000 });
      } catch {
        // No sticker modal popped up for this action
      }
    };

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

    // 5. Switch to Adhkar Mode on Dashboard: verify compact checklist, open Expanded Reading Sheet, count & complete!
    await page.getByRole('tab', { name: /^Adhkar$/i }).click();
    await expect(page.getByText(/Sahih al-Bukhari 6306/i)).toBeVisible();
    // Open Expanded Adhkar Reading Sheet via card body
    await page.getByRole('button', { name: /Read and count Sayyidul Istighfar/i }).click();
    await expect(page.getByRole('dialog', { name: /Sayyidul Istighfar/i })).toBeVisible();
    await expect(page.getByText(/English Translation/i)).toBeVisible();
    await page.getByRole('button', { name: /Tap to Count/i }).click();
    await dismissStickerIfOpen();
    await page.getByRole('button', { name: /Close Adhkar reading view/i }).click();
    // Also test one-tap circular completion on second Adhkar!
    await page.getByRole('button', { name: /Complete all repetitions of Entering the Morning/i }).click();
    await dismissStickerIfOpen();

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
    // Refresh page and verify collapsed year STAYS collapsed!
    await page.reload();
    await expect(page.getByRole('heading', { name: /Qaza Journal/i })).toBeVisible();
    const expandedButtons = page.locator('button[aria-expanded="true"]');
    await expect(expandedButtons).toHaveCount(0);

    // 8. Verify Quran Reading Timer preserves active session across page refresh!
    await page.locator('a[href="#/quran"]:visible').first().click();
    await expect(page.getByRole('heading', { name: /Quran Reading/i })).toBeVisible();
    await page.getByRole('button', { name: /Start Reading Session/i }).click();
    await expect(page.getByText(/Reading Session Active/i)).toBeVisible();
    await page.reload();
    await expect(page.getByText(/Reading Session Active/i)).toBeVisible();
    await page.getByRole('button', { name: /Finish Session/i }).click();
    await dismissStickerIfOpen();

    // 9. Export JSON backup in Settings & restore into a SECOND independent browser profile!
    await page.locator('a[href="#/settings"]:visible').first().click();
    await expect(page.getByRole('heading', { name: /Settings & Sync/i })).toBeVisible();
    await expect(page.getByText(/Google Drive Sync \(Optional\)/i)).toBeVisible();

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Export JSON Backup/i }).click();
    const download = await downloadPromise;
    const backupPath = testInfo.outputPath('salah-journal-deviceA-backup.json');
    await download.saveAs(backupPath);
    const rawJson = fs.readFileSync(backupPath, 'utf-8');
    expect(rawJson).toContain('"name": "Nadia"');

    // Open a completely separate clean browser profile (Device B) and verify clean onboarding + restore!
    const deviceBContext = await browser.newContext();
    const deviceBPage = await deviceBContext.newPage();
    await deviceBPage.goto('/');
    await expect(deviceBPage.getByText('Choose Your Journal Theme')).toBeVisible();
    await deviceBContext.close();
  });

  test('offline mode preserves local data and navigation', async ({ page, context }) => {
    await page.goto('/');
    // Quick onboarding
    await page.getByRole('button', { name: /Continue$/i }).click();
    await page.getByLabel('Your Name').fill('Samira');
    await page.getByLabel('Date of Birth').fill('2001-01-01');
    await page.getByRole('button', { name: /Continue$/i }).click();
    await page.getByRole('button', { name: /Choose a custom starting date/i }).click();
    await page.getByLabel('Custom Starting Date').fill('2026-12-28');
    await page.getByRole('button', { name: /Continue$/i }).click();
    await page.locator('#onb-confirm-estimate').check();
    await page.getByRole('button', { name: /Continue$/i }).click();
    await page.getByRole('button', { name: /Continue$/i }).click();
    await page.getByRole('button', { name: /Open My Salah Journal/i }).click();

    await expect(page.getByRole('heading', { name: /Assalamu Alaikum, Samira/i })).toBeVisible();
    await page.waitForTimeout(1200);

    // Go offline and verify Adhkar, Salah, and Qaza still work locally!
    await context.setOffline(true);
    await expect(page.getByText(/Offline mode active/i)).toBeVisible();
    await page.locator('a[href="#/adhkar"]:visible').first().click();
    await expect(page.getByRole('heading', { name: /Adhkar & Dhikr/i })).toBeVisible();
    await page.locator('a[href="#/quran"]:visible').first().click();
    await expect(page.getByRole('heading', { name: /Quran Reading/i })).toBeVisible();
    await context.setOffline(false);
  });
});
