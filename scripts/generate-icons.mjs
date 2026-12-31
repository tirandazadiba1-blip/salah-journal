import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const publicDir = path.resolve('public');
const iconsDir = path.join(publicDir, 'icons');
fs.mkdirSync(iconsDir, { recursive: true });

const svgStandard = fs.readFileSync(path.join(publicDir, 'favicon.svg'), 'utf-8');

const svgMaskable = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#E6EFE2"/>
  <g transform="translate(64 64) scale(0.75)">
    <rect x="118" y="96" width="276" height="320" rx="34" fill="#FFFEFA" stroke="#5E825C" stroke-width="14"/>
    <line x1="164" y1="96" x2="164" y2="416" stroke="#5E825C" stroke-width="12"/>
    <path d="M294 96V208L322 184L350 208V96" fill="#C9A66B" stroke="#5E825C" stroke-width="10" stroke-linejoin="round"/>
    <path d="M276 232C242 238 220 270 229 306C238 340 272 362 308 352C278 348 258 323 258 292C258 267 265 246 276 232Z" fill="#5E825C"/>
    <circle cx="212" cy="378" r="10" fill="#5E825C"/>
    <circle cx="242" cy="378" r="10" fill="#5E825C"/>
    <circle cx="272" cy="378" r="10" fill="#5E825C"/>
    <circle cx="302" cy="378" r="10" fill="#98B592"/>
    <circle cx="332" cy="378" r="10" fill="none" stroke="#5E825C" stroke-width="5"/>
  </g>
</svg>`;

async function renderIcon(browser, svgMarkup, size, outPath) {
  const page = await browser.newPage({
    viewport: { width: size, height: size },
    deviceScaleFactor: 1,
  });
  await page.setContent(
    `<!doctype html><html><body style="margin:0;padding:0;width:${size}px;height:${size}px;overflow:hidden;">${svgMarkup}</body></html>`
  );
  await page.screenshot({ path: outPath, omitBackground: false });
  await page.close();
  console.log(`Generated ${outPath} (${size}x${size})`);
}

const browser = await chromium.launch();
try {
  await renderIcon(browser, svgStandard, 180, path.join(publicDir, 'apple-touch-icon.png'));
  await renderIcon(browser, svgStandard, 192, path.join(iconsDir, 'icon-192.png'));
  await renderIcon(browser, svgStandard, 512, path.join(iconsDir, 'icon-512.png'));
  await renderIcon(browser, svgMaskable, 512, path.join(iconsDir, 'icon-maskable-512.png'));
} finally {
  await browser.close();
}
