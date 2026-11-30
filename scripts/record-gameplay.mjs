// VEIL//BOUND — gameplay video recorder.
//
// Records a short real match so a human reviewer can watch the game
// move without installing anything: Chromium plays against the Rift
// AI while a fixed script of Player 1 inputs (advance, strike, jump,
// guard, Echo Art) runs on a timer, and Playwright's video capture
// writes the whole session to a .webm file.
//
// The game must already be served; the recorder only visits it.
//   QA_BASE_URL  where the game is served (default http://127.0.0.1:8080/)
//   VIDEO_DIR    output directory for the recording (default ./gameplay)
//   CLIP_MS      rough match length to record (default 30000)
//
// Usage: node scripts/record-gameplay.mjs

import { chromium } from 'playwright';

const baseUrl = process.env.QA_BASE_URL ?? 'http://127.0.0.1:8080/';
const videoDir = process.env.VIDEO_DIR ?? 'gameplay';
const clipMs = Number(process.env.CLIP_MS ?? 30000);

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1600, height: 900 },
  recordVideo: { dir: videoDir, size: { width: 1600, height: 900 } },
});
const page = await context.newPage();
const video = page.video();

await page.goto(baseUrl, { waitUntil: 'load' });
await page.getByText('VEIL//BOUND').first().waitFor();
await page.getByRole('button', { name: /ENTER THE RIFT/i }).click();
await page.getByText('SELECT FIGHTERS').waitFor();
await page.getByText('ASTER', { exact: true }).first().click();
await page.getByText('NYX', { exact: true }).nth(1).click();
await page.getByText('SKY FORGE', { exact: true }).click();
await page.getByRole('button', { name: /RIFT AI:/i }).click();
await page.getByRole('button', { name: /BEGIN DUEL/i }).click();
await page.getByText('ROUND 1').waitFor();

// A simple repeating offence pattern: walk in, strike, back off,
// jump in, heavy strike, guard, then try the Echo Art key.
const pattern = [
  ['down', 'd'], ['wait', 350], ['up', 'd'],
  ['press', 'f'], ['wait', 250], ['press', 'f'],
  ['down', 'a'], ['wait', 200], ['up', 'a'],
  ['press', 'w'], ['press', 'g'], ['wait', 300],
  ['down', 's'], ['wait', 400], ['up', 's'],
  ['press', 'h'], ['wait', 500],
];
const started = Date.now();
while (Date.now() - started < clipMs) {
  for (const [action, value] of pattern) {
    if (action === 'wait') await page.waitForTimeout(value);
    else await page.keyboard[action](value);
  }
}

// Closing the context flushes the video file to disk.
await context.close();
await browser.close();
console.log(`gameplay video: ${await video.path()}`);
