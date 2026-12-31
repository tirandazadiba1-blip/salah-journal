import { test, expect } from '@playwright/test';
import fs from 'node:fs';

test.describe('Salah Journal — End-to-End & Offline PWA Flows', () => {
  test('full user lifecycle: onboarding, daily Salah, missed->Qaza, Quick Qaza, calendar, goals, stickers, reload persistence, and backup/restore', async ({
    page,
  }, testInfo) => {
    test.setTimeout(60_000);
    await page.goto('/');

    // 1. Complete Onboarding
    await expect(page.getByText('Choose Your Journal Aesthetic')).toBeVisible();
    await page.getByRole('button', { name: /Baby Pink/i }).click();
    await page.getByRole('button', { name: /Continue/i }).click();

    await page.getByLabel('Your Name').fill('Amina');
    await page.getByLabel('Date of Birth').fill('2004-06-15');
    await page.getByRole('button', { name: /Continue/i }).click();

    // Pick custom recent date for crisp fast calendar checks
    await page.getByRole('button', { name: /Choose a custom starting date/i }).click();
    await page.getByLabel('Custom Starting Date').fill('2026-12-01');
    await page.getByRole('button', { name: /Continue/i }).click();

    // Confirm historical estimate
    await page.locator('#onb-confirm-estimate').check();
    await page.getByRole('button', { name: /Continue/i }).click();

    // Goal selection
    await page.getByRole('button', { name: /Balanced Journey/i }).click();
    await page.getByRole('button', { name: /Continue/i }).click();

    // Confirm & Open Journal
    await expect(page.getByText(/Assalamu Alaikum, Amina/i)).toBeVisible();
    await page.getByRole('button', { name: /Open My Salah Journal/i }).click();

    // Dashboard visible
    await expect(page.getByRole('heading', { name: /Assalamu Alaikum, Amina/i })).toBeVisible();

    // Check zero horizontal overflow on this viewport
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(hasOverflow).toBe(false);

    // 2. Record daily prayers on Dashboard
    await page.getByRole('button', { name: /Fajr/i }).first().click();
    await page.getByRole('button', { name: /Dhuhr/i }).first().click();

    // 3. Go to Daily Salah and mark Asr as Missed (adds to Qaza!)
    await page.locator('a[href="#/daily"]:visible').first().click();
    await expect(page.getByRole('heading', { name: /Daily Salah Tracker/i })).toBeVisible();

    const missedButtons = page.getByRole('button', { name: /^Missed$/i });
    await missedButtons.nth(2).click(); // Asr = index 2

    // 4. Record historical Qaza via Quick Qaza Log
    await page.locator('button:visible', { hasText: /Log Qaza/i }).first().click();
    await expect(page.getByRole('heading', { name: /Quick Qaza Log/i })).toBeVisible();
    await page.getByRole('button', { name: /\+1 full day \(5\)/i }).click();
    await page.getByRole('button', { name: /Review Entry/i }).click();
    await page.getByRole('button', { name: /Confirm & Save Qaza/i }).click();

    // Wait for Quick Qaza modal to finish its success animation & close
    await expect(page.getByRole('heading', { name: /Quick Qaza Log/i })).toBeHidden({
      timeout: 5000,
    });

    // Dismiss newly unlocked achievement sticker celebration modal
    const addToAlbumBtn = page.getByRole('button', { name: /Add to Sticker Album/i });
    await expect(addToAlbumBtn).toBeVisible({ timeout: 5000 });
    await addToAlbumBtn.click();
    await expect(addToAlbumBtn).toBeHidden({ timeout: 5000 });

    // 5. Verify Qaza Journal calendar updates
    await page.locator('a[href="#/qaza"]:visible').first().click();
    await expect(page.getByRole('heading', { name: /Qaza Journal/i })).toBeVisible();
    await expect(page.getByText(/5 recovered/i).first()).toBeVisible();

    // 6. Verify Goal Planner & charts render
    await page.locator('a[href="#/goals"]:visible').first().click();
    await expect(page.getByRole('heading', { name: /Goal Planner/i })).toBeVisible();
    await page.getByRole('button', { name: /Choose Gentle Pace/i }).click();
    await expect(page.getByText(/Active Plan: Gentle Pace/i)).toBeVisible();

    // 7. Verify Sticker Collection shows unlocked "First Step" sticker!
    await page.locator('a[href="#/stickers"]:visible').first().click();
    await expect(page.getByRole('heading', { name: /Sticker Collection/i })).toBeVisible();
    await expect(page.getByText('First Step')).toBeVisible();
    await expect(page.getByText(/Unlocked/i).first()).toBeVisible();

    // 8. Refresh page and verify IndexedDB persistence
    await page.reload();
    await expect(page.getByRole('heading', { name: /Sticker Collection/i })).toBeVisible();
    await page.locator('a[href="#/"]:visible').first().click();
    await expect(page.getByRole('heading', { name: /Assalamu Alaikum, Amina/i })).toBeVisible();

    // 9. Export & Restore Backup in Settings + Switch Themes
    await page.locator('a[href="#/settings"]:visible').first().click();
    await expect(page.getByRole('heading', { name: /Settings & Backup/i })).toBeVisible();

    // Switch theme to Coffee and verify attribute
    await page.getByRole('button', { name: /Coffee/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'coffee');

    // Export JSON backup
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Export JSON Backup/i }).click();
    const download = await downloadPromise;
    const backupPath = testInfo.outputPath('salah-journal-test-backup.json');
    await download.saveAs(backupPath);
    const rawJson = fs.readFileSync(backupPath, 'utf-8');
    expect(rawJson).toContain('"app": "salah-journal"');
    expect(rawJson).toContain('"name": "Amina"');

    // Import that exact backup file back & confirm preview + restore
    await page.locator('#backup-file-input').setInputFiles(backupPath);
    await expect(page.getByText(/Backup File Preview/i)).toBeVisible();
    await page.getByRole('button', { name: /Confirm & Replace Existing Records/i }).click();
    await expect(page.getByText(/Backup File Preview/i)).not.toBeVisible();
  });

  test('offline mode works with service worker cached assets', async ({ page, context }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Try Sample Journal/i }).click();
    await expect(page.getByRole('heading', { name: /Assalamu Alaikum, Amina/i })).toBeVisible();

    // Wait briefly for SW registration/activation
    await page.waitForTimeout(1500);

    // Go completely offline
    await context.setOffline(true);

    // Navigate across pages while offline!
    await page.locator('a[href="#/daily"]:visible').first().click();
    await expect(page.getByRole('heading', { name: /Daily Salah Tracker/i })).toBeVisible();
    await page.locator('a[href="#/qaza"]:visible').first().click();
    await expect(page.getByRole('heading', { name: /Qaza Journal/i })).toBeVisible();

    // Verify offline badge appears
    await expect(page.getByText(/Offline mode active/i)).toBeVisible();

    await context.setOffline(false);
  });
});
