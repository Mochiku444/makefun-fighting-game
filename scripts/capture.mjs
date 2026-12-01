import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => {
  if (m.type() === 'error') {
    const p = m.location();
    errors.push('console: ' + m.text() + ' @ ' + p.url + ':' + p.lineNumber + ':' + p.columnNumber);
  }
});
const assert = (ok, msg) => { if (!ok) throw new Error(msg); };
const wait = ms => page.waitForTimeout(ms);
const state = () => page.evaluate(() => window.__VEILBOUND_QA__?.state());
const configure = opts => page.evaluate(v => window.__VEILBOUND_QA__.configure(v), opts);
await mkdir('screenshots', { recursive: true });
await page.goto('http://127.0.0.1:8080/?qa=1', { waitUntil: 'networkidle' });
await page.screenshot({ path: 'screenshots/1-cover.jpg', type: 'jpeg', quality: 88, fullPage: true });

async function viewport(width, height, label) {
  await page.setViewportSize({ width, height });
  await wait(80);
  const m = await page.evaluate(() => {
    const shell = document.querySelector('.shell').getBoundingClientRect();
    const active = document.querySelector('.screen.active');
    const escaped = [...active.querySelectorAll('button,canvas,.hud,.hints,.hero,.art,.pickers,.arena-grid')]
      .filter(el => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && (r.left < shell.left - 1 || r.right > shell.right + 1);
      }).map(el => el.id || el.className || el.tagName);
    return { width: innerWidth, doc: document.documentElement.scrollWidth, left: shell.left, right: shell.right, escaped, screen: active.id };
  });
  assert(m.doc <= width + 1, label + ': horizontal overflow ' + m.doc + 'px at ' + width + 'px.');
  assert(m.left >= -1 && m.right <= width + 1, label + ': game shell outside viewport.');
  assert(m.escaped.length === 0, label + ': clipped/escaped elements: ' + m.escaped.join(', '));
}

await page.locator('#how').click();
assert(await page.locator('#howto').isVisible(), 'How To Play failed to open.');
await page.locator('#how').click();
assert(!(await page.locator('#howto').isVisible()), 'How To Play failed to close.');
await page.locator('#start').click();
await page.waitForFunction(() => document.querySelector('#select')?.classList.contains('active'));
assert(await page.locator('#p1roster .fighter').count() === 4, 'P1 roster does not contain four fighters.');
assert(await page.locator('#p2roster .fighter').count() === 4, 'P2 roster does not contain four fighters.');
assert(await page.locator('#arenas .arena').count() === 3, 'Arena selector does not contain three arenas.');
const statCards = await page.locator('#p1roster .fighter-stats').allTextContents();
assert(new Set(statCards).size === 4, 'Fighter stat profiles are not distinct.');
await page.locator('#p1roster .fighter').nth(2).click();
assert(await page.locator('#p1roster .fighter').nth(2).getAttribute('aria-pressed') === 'true', 'P1 character selection failed.');
assert(await page.locator('#p2roster .fighter').nth(2).isDisabled(), 'Duplicate fighter was not blocked for P2.');
await page.locator('#p1roster .fighter').nth(0).click();
await page.locator('#p2roster .fighter').nth(1).click();
for (let i = 0; i < 3; i++) {
  await page.locator('#arenas .arena').nth(i).click();
  assert(await page.locator('#arenas .arena').nth(i).getAttribute('aria-pressed') === 'true', 'Arena selection failed: ' + i);
}
await page.locator('#arenas .arena').nth(1).click();
await page.locator('#cpuMode').click();
assert(await page.locator('#cpuMode').getAttribute('aria-pressed') === 'true', 'Rift AI ON failed.');
for (const label of ['AI: VETERAN', 'AI: NOVICE', 'AI: STANDARD']) {
  await page.locator('#aiLevel').click();
  assert(await page.locator('#aiLevel').textContent() === label, 'AI difficulty cycle failed at ' + label + '.');
}
await page.locator('#cpuMode').click();
assert(await page.locator('#cpuMode').getAttribute('aria-pressed') === 'false', 'Rift AI OFF failed.');

for (const [w,h] of [[1024,768],[1280,800],[1440,900],[1920,1080]]) {
  await viewport(w,h,'Selection');
  if (w === 1024) await page.screenshot({ path: 'screenshots/5-desktop-compact.jpg', type: 'jpeg', quality: 88, fullPage: true });
  if (w === 1920) await page.screenshot({ path: 'screenshots/6-desktop-wide.jpg', type: 'jpeg', quality: 88, fullPage: true });
}
await page.setViewportSize({ width: 1440, height: 900 });
await page.locator('#fight').click();
await page.waitForFunction(() => document.querySelector('#battle')?.classList.contains('active'));
await page.waitForFunction(() => !!window.__VEILBOUND_QA__);
assert(await page.locator('#matchline').textContent() === 'ROUND 1 · 0 — 0', 'Round tracker did not initialize.');
assert(!(await page.locator('#n2').textContent()).includes('RIFT AI'), 'Rift AI should be OFF in local versus.');
let a = await state();
await wait(900);
let b = await state();
assert(Math.abs(b.players[1].x - a.players[1].x) < 1, 'P2 moved without input while Rift AI was OFF.');

await configure({ x1: 300, x2: 900 });
await page.keyboard.down('d'); await wait(250); await page.keyboard.up('d'); await wait(100);
let s = await state();
assert(s.players[0].x > 315, 'P1 A/D movement failed.');
await configure({ x1: 300, x2: 900 });
await page.keyboard.down('ArrowLeft'); await wait(250); await page.keyboard.up('ArrowLeft'); await wait(100);
s = await state();
assert(s.players[1].x < 885, 'P2 arrow movement failed.');
await configure({ x1: 300, x2: 900 });
await page.keyboard.down('w'); await wait(100);
s = await state();
assert(s.players[0].y < 520, 'P1 W jump failed.');
await page.keyboard.up('w'); await wait(240);
await configure({ x1: 300, x2: 900 });
await page.keyboard.down('ArrowUp'); await wait(100);
s = await state();
assert(s.players[1].y < 520, 'P2 ArrowUp jump failed.');
await page.keyboard.up('ArrowUp'); await wait(240);

await configure({ x1: 500, x2: 600, hp2: 124, meter2: 50 });
await page.keyboard.down('ArrowDown'); await wait(500);
await page.keyboard.down('f'); await wait(25); await page.keyboard.up('f'); await wait(180);
await page.keyboard.up('ArrowDown');
s = await state();
const blocked = 124 - s.players[1].hp;
assert(blocked >= 1 && blocked <= 3, 'Directional guard damage reduction failed; damage=' + blocked + '.');
await configure({ x1: 500, x2: 600, hp2: 124, meter2: 50 });
await page.keyboard.down('f'); await wait(45); await page.keyboard.down('ArrowDown');
await wait(25); await page.keyboard.up('f'); await wait(180); await page.keyboard.up('ArrowDown');
s = await state();
assert(s.players[1].hp === 124 && s.players[1].meter >= 72, 'Timed parry failed: P2 HP=' + s.players[1].hp + ', meter=' + s.players[1].meter + ', guardAge=' + s.players[1].guardAge + '.');

await configure({ x1: 500, x2: 600, hp2: 124 });
await page.keyboard.down('f'); await wait(25); await page.keyboard.up('f'); await wait(220);
s = await state();
assert(124 - s.players[1].hp === 9, 'P1 light hit/damage failed.');
await configure({ x1: 500, x2: 600, hp2: 124 });
await page.keyboard.down('g'); await wait(25); await page.keyboard.up('g'); await wait(260);
s = await state();
assert(124 - s.players[1].hp === 14, 'P1 heavy hit/damage failed.');
await configure({ x1: 500, x2: 600, hp2: 124, meter1: 100 });
await page.keyboard.down('h'); await wait(25); await page.keyboard.up('h'); await wait(300);
s = await state();
assert(124 - s.players[1].hp === 21, 'P1 Echo Art hit/damage failed.');
assert(s.players[0].meter === 62, 'Echo meter spend/gain incorrect: ' + s.players[0].meter + '.');

await configure({ x1: 570, x2: 500, hp1: 100, meter2: 100 });
await page.keyboard.down('k'); await wait(25); await page.keyboard.up('k'); await wait(220);
s = await state();
assert(100 - s.players[0].hp === 13, 'P2 K light attack failed.');
await configure({ x1: 570, x2: 500, hp1: 100 });
await page.keyboard.down('l'); await wait(25); await page.keyboard.up('l'); await wait(260);
s = await state();
assert(100 - s.players[0].hp === 20, 'P2 L heavy attack failed.');
await configure({ x1: 570, x2: 500, hp1: 100, meter2: 100 });
await page.keyboard.down(';'); await wait(25); await page.keyboard.up(';'); await wait(300);
s = await state();
assert(100 - s.players[0].hp === 31, 'P2 semicolon Echo Art failed.');

await configure({ x1: 500, x2: 600, hp2: 124 });
await page.keyboard.down('Shift'); await wait(90); await page.keyboard.up('Shift'); await wait(60);
s = await state();
assert(s.players[0].x > 520, 'P1 Shift dash failed to create a movement burst.');
await configure({ x1: 500, x2: 900 });
await page.keyboard.down('Enter'); await wait(90); await page.keyboard.up('Enter'); await wait(60);
s = await state();
assert(s.players[1].x < 880, 'P2 Enter dash failed to create a movement burst.');

await configure({ x1: 500, x2: 600, hp2: 124 });
await page.keyboard.down('f'); await wait(25); await page.keyboard.up('f'); await wait(500);
await page.keyboard.down('f'); await wait(25); await page.keyboard.up('f'); await wait(180);
s = await state();
assert(s.players[0].combo >= 2, 'Combo counter did not increment after consecutive hits.');
const t0 = Number(await page.locator('#clock').textContent());
await wait(1100);
assert(Number(await page.locator('#clock').textContent()) < t0, 'Match timer did not count down.');

await page.locator('#pause').click();
assert(await page.locator('#pause').textContent() === 'RESUME', 'Pause button failed.');
const frozen = (await state()).time;
await wait(600);
assert(Math.abs((await state()).time - frozen) < 0.01, 'Timer continued while paused.');
await page.keyboard.press('Escape');
assert(await page.locator('#pause').textContent() === 'PAUSE', 'Escape resume failed.');
await page.keyboard.press('Escape');
assert(await page.locator('#pause').textContent() === 'RESUME', 'Escape pause failed.');
await page.locator('#pause').click();
assert(await page.locator('#pause').textContent() === 'PAUSE', 'Resume button failed.');
await page.locator('#sound').click();
assert(await page.locator('#sound').getAttribute('aria-pressed') === 'false', 'Sound button mute failed.');
await page.keyboard.press('m');
assert(await page.locator('#sound').getAttribute('aria-pressed') === 'true', 'M-key unmute failed.');
await page.locator('#sound').click();
assert(await page.locator('#sound').getAttribute('aria-pressed') === 'false', 'Sound button re-mute failed.');

for (const [w,h] of [[1024,768],[1280,800],[1440,900],[1920,1080]]) await viewport(w,h,'Local battle');
await page.setViewportSize({ width: 1440, height: 900 });
await page.screenshot({ path: 'screenshots/3-fight.jpg', type: 'jpeg', quality: 88, fullPage: true });
await page.locator('#quit').click();
assert(await page.locator('#home').evaluate(el => el.classList.contains('active')), 'Forfeit/Menu did not return home.');
await page.locator('#start').click();
await page.locator('#back').click();
assert(await page.locator('#home').evaluate(el => el.classList.contains('active')), 'Back button did not return home.');

await page.locator('#start').click();
await page.locator('#cpuMode').click();
assert(await page.locator('#cpuMode').getAttribute('aria-pressed') === 'true', 'Rift AI did not activate.');
await page.locator('#aiLevel').click();
assert(await page.locator('#aiLevel').textContent() === 'AI: VETERAN', 'Veteran AI preset failed.');
await page.locator('#aiLevel').click(); await page.locator('#aiLevel').click();
assert(await page.locator('#aiLevel').textContent() === 'AI: STANDARD', 'Standard AI preset restore failed.');
await page.locator('#arenas .arena').nth(1).click();
await page.locator('#fight').click();
await page.waitForFunction(() => document.querySelector('#battle')?.classList.contains('active'));
assert((await page.locator('#n2').textContent()).includes('RIFT AI'), 'Rift AI HUD label missing.');
a = await state();
await wait(1400);
b = await state();
assert(b.players[1].x < a.players[1].x - 30, 'Rift AI did not approach P1.');
await wait(2600);
s = await state();
assert(s.players[0].hp < 100 || s.round[1] > 0, 'Rift AI did not land an attack in the test window.');
await page.screenshot({ path: 'screenshots/4-arena.jpg', type: 'jpeg', quality: 88, fullPage: true });
for (const [w,h] of [[1024,768],[1280,800],[1440,900],[1920,1080]]) await viewport(w,h,'Rift AI battle');

await page.goto('http://127.0.0.1:8080/?qa=1', { waitUntil: 'networkidle' });
await page.locator('#start').click();
await page.locator('#fight').click();
await page.waitForFunction(() => !!window.__VEILBOUND_QA__);
await page.evaluate(() => window.__VEILBOUND_QA__.setHp(50,62));
await page.evaluate(() => window.__VEILBOUND_QA__.forceEndRound());
await wait(1350);
s = await state();
assert(s.suddenDeath && s.screen === 'battle' && s.matchline.includes('SUDDEN DEATH'), 'Tied round did not enter Sudden Death.');
assert(await page.locator('#clock').textContent() === '45', 'Sudden Death clock is not 45 seconds.');
const hit = await page.evaluate(() => window.__VEILBOUND_QA__.prepareSuddenDeathHit());
assert(hit.p2 === 0 && hit.p1 === 100, 'Sudden Death first-hit priority failed.');
await wait(1250);
s = await state();
assert(s.round[0] === 1 && s.round[1] === 0 && !s.suddenDeath, 'Sudden Death did not award exactly one round.');
await page.evaluate(() => { window.__VEILBOUND_QA__.setHp(100,0); window.__VEILBOUND_QA__.forceEndRound(); });
await wait(800);
s = await state();
assert(s.screen === 'result' && s.winner.includes('ASTER'), 'Best-of-three winner screen failed.');
for (const [w,h] of [[1024,768],[1280,800],[1440,900],[1920,1080]]) await viewport(w,h,'Result screen');
await page.setViewportSize({ width: 1440, height: 900 });
await page.locator('#rematch').click();
s = await state();
assert(s.screen === 'battle' && s.round[0] === 0 && s.round[1] === 0 && !s.suddenDeath, 'Rematch did not reset match state.');
await page.locator('#quit').click();

await page.goto('http://127.0.0.1:8080/?qa=1', { waitUntil: 'networkidle' });
await page.locator('#start').click();
await page.locator('#fight').click();
await page.waitForFunction(() => !!window.__VEILBOUND_QA__);
await page.evaluate(() => window.__VEILBOUND_QA__.setTime(0.05));
await wait(250);
s = await state();
assert(s.suddenDeath, 'A tied timeout did not transition to Sudden Death.');
await page.locator('#quit').click();

if (errors.length) throw new Error('Browser runtime errors: ' + errors.join(' | '));
await browser.close();
console.log('VEIL//BOUND desktop QA passed: menus, rosters, arenas, P1/P2 controls, guard/parry, attacks, Echo meter, dash, combos, timer, AI, round flow, audio, and four desktop viewport sizes.');
