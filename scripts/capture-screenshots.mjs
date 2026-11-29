import { chromium } from 'playwright';
import { mkdir, stat } from 'node:fs/promises';
import { join } from 'node:path';

const base = process.env.GAME_PREVIEW_URL ?? 'http://127.0.0.1:8080/';
const out = 'screenshots';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  });
  page.on('pageerror', (error) => { throw error; });
  const shots = [
    ['cover', '1-cover.jpg'],
    ['select', '2-select.jpg'],
    ['special', '3-special.jpg'],
    ['ko', '4-ko.jpg'],
  ];
  for (const [kind, filename] of shots) {
    await page.goto(`${base}?shot=${kind}&capture=1`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(350);
    await page.evaluate((screen) => {
      document.querySelectorAll('.screen').forEach((el) => {
        const visible = screen === 'select' && el.id === 'screen-select';
        el.classList.toggle('show', visible);
        el.style.display = visible ? 'flex' : 'none';
      });
      document.querySelector('#stage-box')?.classList.toggle('live', screen !== 'select');
    }, kind);
    const visibleScreens = await page.locator('.screen.show').count();
    if (visibleScreens !== (kind === 'select' ? 1 : 0)) {
      throw new Error(`Unexpected overlay state for ${kind}: ${visibleScreens} screens visible`);
    }
    await page.screenshot({
      path: join(out, filename),
      type: 'jpeg',
      quality: 86,
      fullPage: false,
    });
    const { size } = await stat(join(out, filename));
    if (size > 262144) throw new Error(`${filename} exceeds 256 KiB: ${size}`);
    console.log(`Captured ${filename} (${size} bytes)`);
  }
} finally {
  await browser.close();
}
