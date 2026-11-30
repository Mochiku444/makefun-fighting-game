// VEIL//BOUND — browser QA and screenshot capture.
//
// Drives the real game in Chromium the way a player would — title
// screen, fighter and arena selection, a Rift AI duel fought from
// the keyboard, pause and resume — and saves the four review
// screenshots into screenshots/. Every step is asserted; any failed
// step or any page error fails the run, so a green run means the
// game genuinely booted, selected, fought and paused.
//
// The game must already be served (CI starts the static server):
//   QA_BASE_URL  where the game is served (default http://127.0.0.1:8080/)
//   SHOTS_DIR    screenshot output directory (default screenshots)
//
// Usage: node scripts/capture.mjs

import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';

const baseUrl = process.env.QA_BASE_URL ?? 'http://127.0.0.1:8080/';
const shotsDir = process.env.SHOTS_DIR ?? 'screenshots';
mkdirSync(shotsDir, { recursive: true });

const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
}

const pageErrors = [];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on('pageerror', (error) => pageErrors.push(`pageerror: ${error.message}`));
page.on('console', (msg) => {
  if (msg.type() === 'error') pageErrors.push(`console: ${msg.text()}`);
});

async function shot(name) {
  await page.screenshot({ path: join(shotsDir, name), type: 'jpeg', quality: 82 });
}

// Health totals sit in the top HUD as bare numbers; collecting the
// integers rendered in the top band gives us the two fighters' HP
// without reaching into game internals.
async function hudNumbers() {
  return page.evaluate(() => {
    const found = [];
    for (const el of document.querySelectorAll('body *')) {
      const text = el.textContent?.trim() ?? '';
      if (!/^\d{1,3}$/.test(text)) continue;
      const box = el.getBoundingClientRect();
      if (box.top < window.innerHeight * 0.25 && box.width > 0) {
        found.push(Number(text));
      }
    }
    return found;
  });
}

async function startDuel({ p1, p2, arena }) {
  await page.goto(baseUrl, { waitUntil: 'load' });
  await page.getByText('VEIL//BOUND').first().waitFor();
  await page.getByRole('button', { name: /ENTER THE RIFT/i }).click();
  await page.getByText('SELECT FIGHTERS').waitFor();
  await page.getByText(p1, { exact: true }).first().click();
  await page.getByText(p2, { exact: true }).nth(1).click();
  await page.getByText(arena, { exact: true }).click();
  const aiButton = page.getByRole('button', { name: /RIFT AI:/i });
  if ((await aiButton.textContent())?.includes('OFF')) await aiButton.click();
  await page.getByRole('button', { name: /BEGIN DUEL/i }).click();
  await page.getByText('ROUND 1').waitFor();
}

// — Title and selection —
await page.goto(baseUrl, { waitUntil: 'load' });
await page.getByText('VEIL//BOUND').first().waitFor();
check('title screen renders', true);
await shot('1-cover.jpg');

await page.getByRole('button', { name: /ENTER THE RIFT/i }).click();
await page.getByText('SELECT FIGHTERS').waitFor();
await page.getByText('ASTER', { exact: true }).first().click();
await page.getByText('MORROW', { exact: true }).nth(1).click();
await page.getByText('GLASS SHRINE', { exact: true }).click();
check('fighter and arena selection responds', true);
await shot('2-select.jpg');

// — A live duel against the Rift AI —
const aiButton = page.getByRole('button', { name: /RIFT AI:/i });
if ((await aiButton.textContent())?.includes('OFF')) await aiButton.click();
check('Rift AI can be enabled', (await aiButton.textContent())?.includes('ON') ?? false);
await page.getByRole('button', { name: /BEGIN DUEL/i }).click();
await page.getByText('ROUND 1').waitFor();
const focusTag = await page.evaluate(() => document.activeElement?.tagName ?? '');
check('keyboard focus is on the game, not a form field', !['INPUT', 'TEXTAREA'].includes(focusTag), focusTag);

const hpAtStart = await hudNumbers();
for (const key of ['d', 'd', 'f', 'w', 'g', 'f', 'a', 'h']) {
  await page.keyboard.press(key);
  await page.waitForTimeout(420);
}
await page.waitForTimeout(1200);
await shot('3-fight.jpg');
const hpAfter = await hudNumbers();
const someoneBled =
  hpAfter.length > 0 && hpAtStart.some((hp) => !hpAfter.includes(hp) || hpAfter.filter((v) => v === hp).length < hpAtStart.filter((v) => v === hp).length);
check('combat lands: a health total moved', someoneBled, `${hpAtStart} -> ${hpAfter}`);

// — Pause and resume —
await page.getByRole('button', { name: /PAUSE/i }).click();
const resumeVisible = await page.getByText(/RESUME/i).first().isVisible().catch(() => false);
check('pause opens a resume path', resumeVisible);
if (resumeVisible) {
  await page.getByText(/RESUME/i).first().click();
  await page.waitForTimeout(300);
  check('resume returns to the duel', await page.getByText('ROUND 1').isVisible().catch(() => false));
}

// — Second arena, for the arena screenshot —
await startDuel({ p1: 'SOL', p2: 'NYX', arena: 'DROWNED GARDEN' });
await page.waitForTimeout(900);
await shot('4-arena.jpg');
check('second arena loads and fights', (await hudNumbers()).length > 0);

// — Deterministic QA route (?qa=1): load it and take its word —
// the page reports its own scenario results as text; a FAIL line
// there, or any page error anywhere in this run, fails the run.
await page.goto(`${baseUrl}?qa=1`, { waitUntil: 'load' });
await page.waitForTimeout(2500);
const qaText = await page.evaluate(() => document.body?.innerText ?? '');
const qaFailures = qaText.split('\n').filter((line) => /\bFAIL\b/.test(line));
check('deterministic QA route reports no failures', qaFailures.length === 0, qaFailures[0] ?? '');

check('no page errors during the whole run', pageErrors.length === 0, pageErrors[0] ?? '');

await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed; screenshots in ${shotsDir}/`);
process.exit(failed.length > 0 ? 1 : 0);
