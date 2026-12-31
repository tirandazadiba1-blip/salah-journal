import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const outDir = path.resolve('docs/screenshots');
fs.mkdirSync(outDir, { recursive: true });

const BASE_URL = 'http://127.0.0.1:4173/';

async function dismissToasts(page) {
  const btns = page.locator('button[aria-label="Dismiss notification"]');
  const count = await btns.count();
  for (let i = count - 1; i >= 0; i--) {
    await btns.nth(i).click().catch(() => {});
  }
  await page.waitForTimeout(250);
}

const browser = await chromium.launch();
try {
  // 1. iPad Landscape (1194 x 834) — Matcha Dashboard + Qaza Journal + Goal Planner
  const context = await browser.newContext({
    viewport: { width: 1194, height: 834 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  await page.goto(BASE_URL);
  await page.getByRole('button', { name: /Try Sample Journal/i }).click();
  await page.waitForSelector('h1:has-text("Assalamu Alaikum")');
  await page.waitForTimeout(800);
  await dismissToasts(page);
  await page.screenshot({ path: path.join(outDir, 'dashboard-matcha-ipad.png') });

  // Qaza Journal (now auto-expands 2026 right at the top!)
  await page.locator('a[href="#/qaza"]:visible').first().click();
  await page.waitForSelector('h1:has-text("Qaza Journal")');
  await page.waitForTimeout(700);
  await dismissToasts(page);
  await page.screenshot({ path: path.join(outDir, 'qaza-journal-ipad.png') });

  // Goal Planner
  await page.locator('a[href="#/goals"]:visible').first().click();
  await page.waitForSelector('h1:has-text("Goal Planner")');
  await page.waitForTimeout(700);
  await dismissToasts(page);
  await page.screenshot({ path: path.join(outDir, 'goal-planner-ipad.png') });

  // Switch theme to Baby Pink for Sticker Album showcase
  await page.locator('a[href="#/settings"]:visible').first().click();
  await page.waitForSelector('h1:has-text("Settings")');
  await page.getByRole('button', { name: /Baby Pink/i }).click();
  await page.waitForTimeout(300);

  await page.locator('a[href="#/stickers"]:visible').first().click();
  await page.waitForSelector('h1:has-text("Sticker Collection")');
  await page.waitForTimeout(500);
  await dismissToasts(page);
  await page.screenshot({ path: path.join(outDir, 'stickers-babypink-ipad.png') });

  // Switch to Baby Blue for iPad Portrait (834 x 1194)
  await page.setViewportSize({ width: 834, height: 1194 });
  await page.locator('a[href="#/settings"]:visible').first().click();
  await page.getByRole('button', { name: /Baby Blue/i }).click();
  await page.locator('a[href="#/"]:visible').first().click();
  await page.waitForTimeout(600);
  await dismissToasts(page);
  await page.screenshot({ path: path.join(outDir, 'dashboard-babyblue-portrait.png') });

  // Switch to Coffee for Mobile (390 x 844)
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('a[href="#/settings"]:visible').first().click();
  await page.getByRole('button', { name: /Coffee/i }).click();
  await page.locator('a[href="#/"]:visible').first().click();
  await page.waitForTimeout(600);
  await dismissToasts(page);
  await page.screenshot({ path: path.join(outDir, 'dashboard-coffee-mobile.png') });

  console.log('Captured spotless portfolio screenshots in docs/screenshots/');
} finally {
  await browser.close();
}
