// BANNERCLASH main: screens (title, character select with move lists and
// ranges, winner), the match state machine (intro -> fight -> round end ->
// match end), best-of-three rounds on a 60-second clock, hitstop and KO
// slow motion, event-driven effects and sound, and deterministic shot
// staging for the entry screenshots.

import { FIGHTERS, STAGES, ARENA, CONTROLS_TEXT } from './data.js';
import { Fighter, updateProjectiles } from './fighter.js';
import { Input } from './input.js';
import { Cpu } from './ai.js';
import { Sfx } from './audio.js';
import { Fx, drawStage, drawFighter, drawProjectiles, drawHud } from './render.js';

const $ = (id) => document.getElementById(id);
const canvas = $('game');
const ctx = canvas.getContext('2d');
const input = new Input();
const sfx = new Sfx();
const fx = new Fx();

const QUALITY = {
  low: { rain: 0, embers: 0, particles: 0.35 },
  med: { rain: 60, embers: 14, particles: 0.65 },
  high: { rain: 130, embers: 26, particles: 1 },
};
let quality = QUALITY[localStorage.getItem('bannerclashQuality') || 'med'] || QUALITY.med;

const game = {
  screen: 'title',
  mode: '1p',
  stageIdx: 0,
  pick1: 0, pick2: 3,
  p1: null, p2: null,
  cpu2: new Cpu(), cpu1: new Cpu(),
  projectiles: [],
  timer: 60, round: 1,
  phase: 'idle', phaseT: 0,
  announce: null,
  hitstop: 0, slowmo: 0, shake: 0,
  disp1: 0, disp2: 0,
  demo: false, frozen: false, paused: false,
  time: 0,
};

function show(id) {
  for (const el of document.querySelectorAll('.screen')) el.classList.toggle('show', el.id === id);
  game.screen = id ? id.replace('screen-', '').replace('banner-', '') : 'fight';
  $('stage-box').classList.toggle('live', !id);
}
function setAnnounce(text, sub, dur, color, size, y) {
  game.announce = { text, sub, t: 0, dur, color, size, y };
}

// ---------- title & select screens ----------
function buildTitle() {
  const row = $('stage-row');
  row.innerHTML = '';
  STAGES.forEach((s, i) => {
    const b = document.createElement('button');
    b.textContent = s.name;
    if (i === game.stageIdx) b.classList.add('on');
    b.onclick = () => { game.stageIdx = i; sfx.ensure(); buildTitle(); };
    row.appendChild(b);
  });
  document.querySelectorAll('#quality-row button').forEach((b) => {
    b.classList.toggle('on', QUALITY[b.dataset.q] === quality);
    b.onclick = () => { quality = QUALITY[b.dataset.q]; localStorage.setItem('bannerclashQuality', b.dataset.q); buildTitle(); };
  });
  $('btn-sound').textContent = sfx.muted ? '🔇 Sound off' : '🔊 Sound on';
}
$('mode-1p').onclick = () => { game.mode = '1p'; $('mode-1p').classList.add('on'); $('mode-2p').classList.remove('on'); sfx.ensure(); };
$('mode-2p').onclick = () => { game.mode = '2p'; $('mode-2p').classList.add('on'); $('mode-1p').classList.remove('on'); sfx.ensure(); };
$('btn-sound').onclick = () => { sfx.ensure(); sfx.setMuted(!sfx.muted); buildTitle(); };
$('btn-to-select').onclick = () => { sfx.ensure(); buildSelect(); show('screen-select'); };
$('btn-back').onclick = () => show('screen-title');
$('btn-fight').onclick = () => { startMatch(); show(null); };
$('btn-rematch').onclick = () => { startMatch(); show(null); };
$('btn-change').onclick = () => { buildSelect(); show('screen-select'); };

function fighterCard(f, picked) {
  return `<canvas class="portrait" width="168" height="118"></canvas><div class="nm" style="color:${f.colors.main}">${f.name}</div>
    <div class="role">${f.role} · ${f.weapon.toUpperCase()}</div>
    <div class="stats">HP <b>${f.hp}</b> · Speed <b>${f.speed}</b><br>
    Light <b>${f.moves.light.dmg}</b> dmg · <b>${f.moves.light.range}px</b> range<br>
    Heavy <b>${f.moves.heavy.dmg}</b> dmg · <b>${f.moves.heavy.range}px</b> range</div>`;
}
function buildSelect() {
  $('p2-title').textContent = game.mode === '1p' ? 'CPU OPPONENT' : 'PLAYER 2';
  for (const [elId, pickKey] of [['cards-p1', 'pick1'], ['cards-p2', 'pick2']]) {
    const el = $(elId);
    el.innerHTML = '';
    FIGHTERS.forEach((f, i) => {
      const b = document.createElement('button');
      b.className = 'fcard' + (game[pickKey] === i ? ' on' : '');
      b.innerHTML = fighterCard(f);
      b.onclick = () => { game[pickKey] = i; sfx.ensure(); buildSelect(); };
      el.appendChild(b);
      drawPortrait(b.querySelector('.portrait'), f, elId === 'cards-p1' ? 1 : -1);
    });
  }
  const a = FIGHTERS[game.pick1], b = FIGHTERS[game.pick2];
  const mv = (f, who) => `<b>${who} ${f.name}</b> — ${f.blurb}<br>
    Light <b>${f.moves.light.name}</b> ${f.moves.light.dmg} dmg <span class="rng">range ${f.moves.light.range}px</span> ·
    Heavy <b>${f.moves.heavy.name}</b> ${f.moves.heavy.dmg} dmg <span class="rng">range ${f.moves.heavy.range}px</span> ·
    Special <b>${f.moves.special.name}</b> ${f.moves.special.dmg} dmg <span class="rng">${f.moves.special.kind === 'dash' ? 'charging strike' : 'range ' + f.moves.special.range + 'px'}</span> (50 meter)`;
  $('move-list').innerHTML = `${mv(a, 'P1')} <span style="color:#4f83c2">(${CONTROLS_TEXT.p1})</span><br>${mv(b, game.mode === '1p' ? 'CPU' : 'P2')} <span style="color:#c25b4f">(${CONTROLS_TEXT.p2})</span>`;
}

// Portraits are the game's own fighter renderer on a small canvas, so the
// select screen shows the actual in-game characters, not stock art.
function drawPortrait(cv, def, facing) {
  if (!cv) return;
  const c = cv.getContext('2d');
  const f = new Fighter(def, 0, facing);
  c.save();
  c.scale(0.62, 0.62);
  f.x = cv.width / 0.62 / 2;
  f.y = 178;
  drawFighter(c, f, 0.8);
  c.restore();
}

// Desktop-first edition: all live match controls are handled by the keyboard.

// ---------- match flow ----------
function startMatch() {
  game.p1 = new Fighter(FIGHTERS[game.pick1], 420, 1);
  game.p2 = new Fighter(FIGHTERS[game.pick2], 860, -1);
  game.cpu1 = new Cpu(); game.cpu2 = new Cpu();
  game.round = 1;
  startRound();
}
function startRound() {
  const { p1, p2 } = game;
  for (const [f, x, face] of [[p1, 420, 1], [p2, 860, -1]]) {
    f.x = x; f.y = ARENA.floor; f.vx = 0; f.vy = 0; f.facing = face;
    f.hp = f.maxHp; f.meter = 0; f.state = 'idle'; f.attack = null; f.flash = 0;
  }
  game.projectiles = [];
  game.timer = 60;
  game.disp1 = p1.hp; game.disp2 = p2.hp;
  game.phase = 'intro'; game.phaseT = 0;
  setAnnounce(`ROUND ${game.round}`, 'First to win 2 rounds takes the match', 1.15, '#eef2f7', 64);
}
function endRound(winner, byKo) {
  game.phase = 'roundEnd'; game.phaseT = 0;
  if (winner) winner.roundsWon++;
  if (byKo) { setAnnounce('K.O.!', winner ? `${winner.def.name} takes round ${game.round}` : '', 2.0, '#BCA7FF', 92); game.slowmo = 0.55; }
  else setAnnounce('TIME UP', winner ? `${winner.def.name} takes round ${game.round} on health` : 'Round drawn', 2.0, '#FFFFFF', 72);
}
function endMatch() {
  game.phase = 'matchEnd';
  const w = game.p1.roundsWon > game.p2.roundsWon ? game.p1 : game.p2;
  const l = w === game.p1 ? game.p2 : game.p1;
  if (l.state !== 'ko') l.state = 'idle';
  w.state = 'win';
  $('win-text').textContent = `${w.def.name} WINS`;
  $('win-text').style.color = w.def.colors.main;
  $('win-sub').textContent = `${w.def.name} (${w.def.role.toLowerCase()}) takes the match ${w.roundsWon}–${l.roundsWon} on ${STAGES[game.stageIdx].name}.`;
  sfx.jingle(true);
  show('banner-win');
}

function handleEvents(events) {
  for (const ev of events) {
    if (ev.type === 'hit') {
      fx.burst(ev.x, ev.y, Math.round((ev.heavy ? 22 : 13) * quality.particles) + 4, ['#BCA7FF', '#ffffff', '#EFE9FF'], ev.heavy ? 430 : 320, 4.4, 0.34);
      sfx.hit(ev.x, ev.heavy);
      game.hitstop = Math.max(game.hitstop, ev.heavy ? 0.085 : 0.045);
      game.shake = Math.max(game.shake, ev.heavy ? 10 : 5);
    } else if (ev.type === 'block') {
      fx.burst(ev.x, ev.y, 6, ['#a8cdff', '#ffffff'], 220, 3.4, 0.22);
      sfx.block(ev.x);
      game.shake = Math.max(game.shake, 2.5);
    } else if (ev.type === 'swing') sfx.swing(ev.x);
    else if (ev.type === 'shoot') sfx.shoot(ev.x);
    else if (ev.type === 'jump') sfx.jump();
    else if (ev.type === 'clash') fx.burst(ev.x, ev.y, 14, ['#ffffff', '#ffd97a'], 300, 4, 0.3);
    else if (ev.type === 'ko') {
      fx.ring(ev.x, ev.y, 130, '#BCA7FF');
      fx.burst(ev.x, ev.y, 30, ['#BCA7FF', '#EFE9FF', '#ffffff'], 480, 5, 0.5);
      sfx.ko();
      game.shake = Math.max(game.shake, 16);
    }
  }
}

// ---------- simulation ----------
function step(dt) {
  game.phaseT += dt;
  const { p1, p2 } = game;
  if (game.phase === 'intro') {
    if (game.phaseT >= 1.2) { game.phase = 'fight'; game.phaseT = 0; setAnnounce('FIGHT!', '', 0.55, '#BCA7FF', 84); sfx.bell(); }
    return;
  }
  if (game.phase === 'roundEnd') {
    // bodies still settle; projectiles freeze
    const evs = [];
    p1.update(dt, Input.blank(), p2, evs, game.projectiles);
    p2.update(dt, Input.blank(), p1, evs, game.projectiles);
    handleEvents(evs);
    if (game.phaseT >= 2.1) {
      if (p1.roundsWon >= 2 || p2.roundsWon >= 2) endMatch();
      else { game.round++; startRound(); }
    }
    return;
  }
  if (game.phase !== 'fight') return;
  game.timer -= dt;
  const in1 = game.demo ? game.cpu1.update(dt, p1, p2)
    : input.consume(input.p1);
  const in2 = (game.demo || game.mode === '1p') ? game.cpu2.update(dt, p2, p1)
    : input.consume(input.p2);
  const evs = [];
  p1.update(dt, in1, p2, evs, game.projectiles);
  p2.update(dt, in2, p1, evs, game.projectiles);
  game.projectiles = updateProjectiles(dt, game.projectiles, [p1, p2], evs);
  handleEvents(evs);
  if (p1.state === 'ko' || p2.state === 'ko') {
    endRound(p1.state === 'ko' ? p2 : p1, true);
  } else if (game.timer <= 0) {
    const f1 = p1.hp / p1.maxHp, f2 = p2.hp / p2.maxHp;
    endRound(f1 === f2 ? null : f1 > f2 ? p1 : p2, false);
  }
}

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.time += dt;
  if (game.announce && !game.paused) { game.announce.t += dt; if (game.announce.t >= game.announce.dur) game.announce = null; }
  if (!game.frozen && game.p1 && !game.paused) {
    if (game.hitstop > 0) game.hitstop -= dt;
    else {
      const scale = game.slowmo > 0 ? 0.3 : 1;
      if (game.slowmo > 0) game.slowmo -= dt;
      step(dt * scale);
    }
    // damage ghost bars trail the real hp
    game.disp1 = Math.max(game.p1.hp, game.disp1 - dt * 26);
    game.disp2 = Math.max(game.p2.hp, game.disp2 - dt * 26);
    fx.update(dt, quality.particles);
  }
  // Render arena impacts with a brief camera kick; keep the broadcast HUD steady.
  if (!game.paused) game.shake = Math.max(0, game.shake - dt * 34);
  const kick = game.shake;
  ctx.save();
  if (kick > 0.15) ctx.translate((Math.random() - 0.5) * kick, (Math.random() - 0.5) * kick * 0.55);
  drawStage(ctx, STAGES[game.stageIdx], game.time, quality);
  if (game.p1) {
    drawProjectiles(ctx, game.projectiles, game.time);
    drawFighter(ctx, game.p1, game.time);
    drawFighter(ctx, game.p2, game.time);
    fx.draw(ctx);
  }
  ctx.restore();
  if (game.p1) drawHud(ctx, { p1: game.p1, p2: game.p2, timer: Math.max(0, game.timer), round: game.round, announce: game.announce, disp1: game.disp1, disp2: game.disp2 });
}
requestAnimationFrame(frame);

// Pause is available during a live round; the simulation and effects stop together.
function togglePause() {
  if (!game.p1 || !['fight', 'intro'].includes(game.phase)) return;
  game.paused = !game.paused;
  show(game.paused ? 'screen-pause' : null);
}
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (game.paused) { game.paused = false; show(null); }
    else togglePause();
    e.preventDefault();
  }
});
$('btn-resume').onclick = () => { game.paused = false; show(null); };
$('btn-pause-menu').onclick = () => {
  game.paused = false; game.p1 = null; game.p2 = null;
  buildTitle(); show('screen-title');
};

// ---------- staging & debug ----------
function stageShot(kind) {
  if (kind === 'select') {
    game.pick1 = 0; game.pick2 = 3;
    buildSelect(); show('screen-select');
    game.frozen = true;
    return;
  }
  show(null);
  if (kind === 'cover') {
    game.pick1 = 0; game.pick2 = 1; game.stageIdx = 0;
    startMatch();
    const { p1, p2 } = game;
    game.announce = null;
    p1.x = 545; p2.x = 690;
    p1.hp = 84; p2.hp = 41; game.disp1 = 84; game.disp2 = 47;
    p1.meter = 68; p2.meter = 50;
    game.timer = 41; game.phase = 'fight';
    p1.startAttack('heavy', []);
    p1.attack.t = p1.def.moves.heavy.startup + 0.03;
    p2.state = 'hit'; p2.stateT = 0.1;
    fx.burst(700, 500, 18, ['#BCA7FF', '#ffffff', '#EFE9FF'], 400, 4.4, 0.4);
    game.frozen = true;
  } else if (kind === 'special') {
    game.pick1 = 3; game.pick2 = 2; game.stageIdx = 2;
    startMatch();
    const { p1, p2 } = game;
    game.announce = null;
    p1.x = 380; p2.x = 900;
    p1.hp = 63; p2.hp = 97; game.disp1 = 63; game.disp2 = 97;
    p1.meter = 14; p2.meter = 50;
    game.timer = 27; game.phase = 'fight';
    game.projectiles.push({ x: 690, y: ARENA.floor - 71, vx: 900, r: 11, dmg: 11, push: 160, owner: p1, kind: 'projectile', color: p1.def.colors.trim, dead: false });
    game.frozen = true;
  } else if (kind === 'ko') {
    game.pick1 = 1; game.pick2 = 0; game.stageIdx = 1;
    startMatch();
    const { p1, p2 } = game;
    p1.x = 470; p2.x = 660;
    p1.roundsWon = 2; p2.roundsWon = 1;
    p1.hp = 38; p2.hp = 0; game.disp1 = 38; game.disp2 = 6;
    p1.meter = 34; p2.meter = 0;
    p2.state = 'ko';
    p1.state = 'win';
    game.timer = 12;
    game.round = 3;
    game.phase = 'matchEnd';
    setAnnounce('K.O.!', 'VALE WINS THE MATCH 2–1', 999, '#BCA7FF', 92);
    game.announce.t = 0.4;
    game.frozen = true;
  }
}

const qs = new URLSearchParams(location.search);
if (qs.get('demo')) { game.demo = true; game.mode = '2p'; startMatch(); show(null); }
else if (qs.get('shot')) stageShot(qs.get('shot'));
else { buildTitle(); show('screen-title'); }
buildTitle();

window.__bannerclash = { game, startMatch, stageShot, FIGHTERS, STAGES };
