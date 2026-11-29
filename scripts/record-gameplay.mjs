import { chromium } from 'playwright';
import { mkdir, copyFile } from 'node:fs/promises';

const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  recordVideo: { dir: '/tmp/veilbound-video', size: { width: 1440, height: 900 } }
});
const page = await context.newPage();
const errors = [];
page.on('pageerror', error => errors.push(error.message));
await page.goto('http://127.0.0.1:8080', { waitUntil: 'networkidle' });
await page.locator('#start').click();
await page.locator('#fight').click();
await page.waitForTimeout(900);

// Play a short, varied two-player showcase: movement, jumps, guards and attacks.
const actions = [
  ['d', 700], ['ArrowLeft', 450], ['f', 180], ['k', 180],
  ['w', 220], ['ArrowUp', 220], ['g', 220], ['l', 220],
  ['Shift', 180], ['Enter', 180], ['h', 260], [';', 260],
  ['a', 500], ['ArrowRight', 500], ['f', 180], ['k', 180],
  ['s', 450], ['ArrowDown', 450], ['g', 220], ['l', 220],
  ['d', 450], ['ArrowLeft', 450], ['h', 260], [';', 260]
];
for (const [key, duration] of actions) {
  await page.keyboard.down(key);
  await page.waitForTimeout(duration);
  await page.keyboard.up(key);
  await page.waitForTimeout(140);
}
await page.waitForTimeout(1800);
if (errors.length) throw new Error('Browser runtime errors: ' + errors.join(' | '));
const video = page.video();
await context.close();
await mkdir('game', { recursive: true });
await video.saveAs('game/gameplay.webm');
await browser.close();
