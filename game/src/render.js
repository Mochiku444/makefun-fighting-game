// BANNERCLASH rendering: three mood-lit arenas, procedural fighters whose
// poses follow their state machine, translucent range wedges on the active
// frames of every strike (the range a move covers, drawn to scale), impact
// particles, and the full match HUD — health bars with names and damage
// ghosts, round timer, round pips, and meter bars.

import { ARENA } from './data.js';

export class Fx {
  constructor() { this.parts = []; this.rings = []; }
  burst(x, y, n, colors, speed, size, life) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = speed * (0.3 + Math.random() * 0.7);
      this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, life: 0, max: life * (0.6 + Math.random() * 0.4), size: size * (0.6 + Math.random() * 0.8), color: colors[(Math.random() * colors.length) | 0], grav: 500 });
    }
  }
  ring(x, y, maxR, color) { this.rings.push({ x, y, r: 8, maxR, life: 0, max: 0.35, color }); }
  update(dt, scale) {
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i];
      p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.grav * dt;
      if (p.life >= p.max) this.parts.splice(i, 1);
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life += dt; r.r += (r.maxR - r.r) * Math.min(0.5, dt * 9);
      if (r.life >= r.max) this.rings.splice(i, 1);
    }
    this.scale = scale;
  }
  draw(ctx) {
    for (const p of this.parts) {
      ctx.globalAlpha = 1 - p.life / p.max;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    for (const r of this.rings) {
      ctx.globalAlpha = 0.55 * (1 - r.life / r.max);
      ctx.strokeStyle = r.color; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(r.x, r.y, Math.max(0.1, r.r), 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}

function hash(n) { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }

export function drawStage(ctx, stage, t, quality) {
  const { w, h } = ARENA;
  const sky = ctx.createLinearGradient(0, 0, 0, ARENA.floor);
  sky.addColorStop(0, stage.sky[0]); sky.addColorStop(0.55, stage.sky[1]); sky.addColorStop(1, stage.sky[2]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, ARENA.floor);
  ctx.fillStyle = stage.far;
  if (stage.mood === 'dusk') {
    ctx.fillStyle = 'rgba(255,236,190,.85)';
    ctx.beginPath(); ctx.arc(w - 250, 128, 44, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = stage.far;
    // castle silhouette
    ctx.fillRect(60, 300, 210, 318); ctx.fillRect(86, 236, 52, 382); ctx.fillRect(196, 256, 44, 362);
    ctx.beginPath(); ctx.moveTo(86, 236); ctx.lineTo(112, 196); ctx.lineTo(138, 236); ctx.fill();
    ctx.beginPath(); ctx.moveTo(196, 256); ctx.lineTo(218, 220); ctx.lineTo(240, 256); ctx.fill();
    ctx.fillRect(880, 340, 330, 278); ctx.fillRect(906, 286, 40, 332); ctx.fillRect(1150, 300, 34, 318);
    ctx.fillStyle = 'rgba(255,214,140,.5)';
    for (const [wx, wy] of [[104, 330], [150, 380], [940, 400], [1010, 360], [1100, 420]]) ctx.fillRect(wx, wy, 10, 14);
  } else if (stage.mood === 'rain') {
    ctx.fillStyle = 'rgba(230,238,250,.9)';
    ctx.beginPath(); ctx.arc(640, 186, 27, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(180,200,225,.16)';
    ctx.beginPath(); ctx.arc(640, 186, 47, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = stage.far;
    // rooftop line with chimneys and gables
    ctx.beginPath(); ctx.moveTo(0, 470);
    for (let x = 0; x <= w; x += 160) { ctx.lineTo(x + 70, 428 + hash(x) * 26); ctx.lineTo(x + 160, 470); }
    ctx.lineTo(w, ARENA.floor); ctx.lineTo(0, ARENA.floor); ctx.fill();
    ctx.fillRect(300, 380, 26, 70); ctx.fillRect(760, 366, 30, 84); ctx.fillRect(1060, 388, 24, 62);
    ctx.fillStyle = 'rgba(255,220,150,.4)';
    for (const [wx, wy] of [[120, 500], [430, 486], [660, 506], [950, 492], [1180, 500]]) ctx.fillRect(wx, wy, 9, 12);
  } else {
    const glow = ctx.createRadialGradient(w / 2, ARENA.floor, 60, w / 2, ARENA.floor, 640);
    glow.addColorStop(0, 'rgba(242,184,213,.28)'); glow.addColorStop(1, 'rgba(242,184,213,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 120, w, ARENA.floor);
    ctx.fillStyle = stage.far;
    // foundry silhouettes: beams, a gear, hanging chains
    ctx.fillRect(90, 210, 26, 408); ctx.fillRect(1164, 210, 26, 408); ctx.fillRect(90, 210, 1100, 22);
    ctx.beginPath(); ctx.arc(1080, 330, 62, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = stage.sky[2];
    ctx.beginPath(); ctx.arc(1080, 330, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = stage.far;
    for (const cx of [300, 520, 940]) { ctx.fillRect(cx, 232, 5, 120 + hash(cx) * 60); ctx.fillRect(cx - 9, 344 + hash(cx) * 60, 23, 12); }
  }
  // mid layer
  ctx.fillStyle = stage.mid;
  if (stage.mood === 'dusk') {
    for (const bx of [420, 640, 840]) {
      ctx.fillRect(bx, 420, 6, 198);
      ctx.fillStyle = bx % 3 ? '#7a3b4e' : '#3d5a7a';
      ctx.beginPath(); ctx.moveTo(bx + 6, 424); ctx.lineTo(bx + 52, 436); ctx.lineTo(bx + 6, 452); ctx.fill();
      ctx.fillStyle = stage.mid;
    }
    ctx.fillRect(0, 560, w, 58);
  } else if (stage.mood === 'rain') {
    ctx.fillRect(0, 540, w, 78);
  } else {
    ctx.fillRect(0, 566, w, 52);
    ctx.fillStyle = 'rgba(242,184,213,.20)';
    for (let i = 0; i < 7; i++) { const gx = 120 + i * 160 + hash(i * 7) * 60; ctx.fillRect(gx, 600, 44, 4); }
  }
  // ground
  ctx.fillStyle = stage.ground; ctx.fillRect(0, ARENA.floor, w, h - ARENA.floor);
  ctx.fillStyle = stage.groundTop; ctx.fillRect(0, ARENA.floor, w, 10);
  ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 2;
  for (let x = 40; x < w; x += 92) { ctx.beginPath(); ctx.moveTo(x, ARENA.floor + 26); ctx.lineTo(x + 46, ARENA.floor + 26); ctx.stroke(); }

  // Arena depth: perspective seams, edge lights, and a soft center spotlight.
  const floorGlow = ctx.createRadialGradient(w / 2, ARENA.floor + 8, 18, w / 2, ARENA.floor + 20, 590);
  floorGlow.addColorStop(0, stage.mood === 'foundry' ? 'rgba(220,164,255,.17)' : 'rgba(197,181,255,.18)');
  floorGlow.addColorStop(1, 'rgba(20,16,42,0)');
  ctx.fillStyle = floorGlow; ctx.fillRect(0, ARENA.floor, w, h - ARENA.floor);
  ctx.save();
  ctx.strokeStyle = 'rgba(220,213,255,.12)'; ctx.lineWidth = 1.5;
  for (let i = -6; i <= 6; i++) {
    const x = w / 2 + i * 78;
    ctx.beginPath(); ctx.moveTo(w / 2 + i * 18, ARENA.floor + 2); ctx.lineTo(x, h); ctx.stroke();
  }
  for (let y = ARENA.floor + 34; y < h; y += 34) {
    const k = (y - ARENA.floor) / (h - ARENA.floor);
    ctx.globalAlpha = 0.12 + k * 0.12;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Thin luminous boundaries make the playable stage read clearly.
  const edge = ctx.createLinearGradient(0, ARENA.floor, w, ARENA.floor);
  edge.addColorStop(0, 'rgba(165,216,255,.05)');
  edge.addColorStop(.5, 'rgba(220,213,255,.62)');
  edge.addColorStop(1, 'rgba(242,184,213,.05)');
  ctx.fillStyle = edge; ctx.fillRect(0, ARENA.floor, w, 3);
  ctx.restore();

  // rain
  if (stage.mood === 'rain' && quality.rain > 0) {
    ctx.strokeStyle = 'rgba(190,215,245,.4)'; ctx.lineWidth = 1.4;
    ctx.beginPath();
    const n = quality.rain;
    for (let i = 0; i < n; i++) {
      const x = (hash(i * 3.7) * w + t * 130) % w, y = (hash(i * 9.1) * ARENA.floor + t * 640) % ARENA.floor;
      ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 15);
    }
    ctx.stroke();
  }
  // foundry embers
  if (stage.mood === 'foundry' && quality.embers > 0) {
    ctx.fillStyle = 'rgba(242,184,213,.5)';
    for (let i = 0; i < quality.embers; i++) {
      const x = (hash(i * 5.3) * w + Math.sin(t * 0.7 + i) * 12), y = ARENA.floor - ((t * 34 * (0.5 + hash(i)) + hash(i * 31) * 380) % 380);
      ctx.fillRect(x, y, 3, 3);
    }
  }
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawWeapon(ctx, kind, hx, hy, ang, len, colors) {
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(ang);
  ctx.strokeStyle = '#d7dee8'; ctx.fillStyle = '#d7dee8';
  if (kind === 'longsword') {
    ctx.fillStyle = '#8a6f3c'; ctx.fillRect(-4, -3, 12, 6);
    ctx.fillStyle = '#d7dee8'; ctx.beginPath(); ctx.moveTo(8, -3.4); ctx.lineTo(len, 0); ctx.lineTo(8, 3.4); ctx.fill();
  } else if (kind === 'twin daggers') {
    ctx.fillStyle = '#d7dee8'; ctx.beginPath(); ctx.moveTo(4, -2.4); ctx.lineTo(len * 0.62, 0); ctx.lineTo(4, 2.4); ctx.fill();
    ctx.fillStyle = '#8a6f3c'; ctx.fillRect(-3, -2, 8, 4);
  } else if (kind === 'iron maul') {
    ctx.strokeStyle = '#7a5a38'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len * 0.7, 0); ctx.stroke();
    ctx.fillStyle = '#5a6068'; rr(ctx, len * 0.7 - 6, -13, 24, 26, 4); ctx.fill();
    ctx.fillStyle = '#787f88'; ctx.fillRect(len * 0.7 - 6, -13, 24, 6);
  } else { // storm staff
    ctx.strokeStyle = '#6a5138'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-len * 0.3, 0); ctx.lineTo(len * 0.78, 0); ctx.stroke();
    ctx.fillStyle = colors.trim; ctx.beginPath(); ctx.arc(len * 0.82, 0, 7.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.arc(len * 0.82, 0, 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function drawFighter(ctx, f, t) {
  const d = f.def, c = d.colors;
  const H = d.height, W = d.width;
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,.3)';
  ctx.beginPath(); ctx.ellipse(f.x, ARENA.floor + 8, W * 0.72, 8, 0, 0, Math.PI * 2); ctx.fill();
  // Character-specific floor glow anchors each fighter in the arena.
  const aura = ctx.createRadialGradient(f.x, ARENA.floor + 1, 2, f.x, ARENA.floor + 1, W * 1.9);
  aura.addColorStop(0, c.trim + '35'); aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aura; ctx.fillRect(f.x - W * 2, ARENA.floor - 8, W * 4, 24);
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.facing, 1);
  const ko = f.state === 'ko';
  if (ko) { ctx.translate(6, -6); ctx.rotate(1.35); ctx.translate(-6, 6); }
  const bob = f.state === 'idle' && f.grounded ? Math.sin(t * 3.2 + f.x) * 1.6 : 0;
  const hipY = -H * 0.5 + bob, shoY = -H * 0.86 + bob;
  const flash = f.flash > 0;
  const main = flash ? '#ffffff' : c.main, trim = flash ? '#ffffff' : c.trim, skin = flash ? '#ffffff' : c.skin, dark = flash ? '#e8e8e8' : c.dark;
  // legs
  ctx.strokeStyle = dark; ctx.lineWidth = 9; ctx.lineCap = 'round';
  const wp = f.walkPhase;
  const l1 = f.grounded && f.state === 'idle' ? Math.sin(wp) * 10 : 6;
  const l2 = f.grounded && f.state === 'idle' ? Math.sin(wp + Math.PI) * 10 : -6;
  const air = !f.grounded;
  ctx.beginPath(); ctx.moveTo(-3, hipY); ctx.lineTo(-3 + (air ? 8 : l1), air ? -16 : -2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4, hipY); ctx.lineTo(4 + (air ? 14 : l2), air ? -24 : -2); ctx.stroke();
  // torso: shaded armor/tunic with a bright seam and a readable class insignia.
  const bodyGrad = ctx.createLinearGradient(-W / 2, 0, W / 2, 0);
  bodyGrad.addColorStop(0, dark); bodyGrad.addColorStop(.28, main);
  bodyGrad.addColorStop(.72, main); bodyGrad.addColorStop(1, dark);
  ctx.fillStyle = bodyGrad;
  rr(ctx, -W / 2, shoY, W, hipY - shoY + 8, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 1.5;
  rr(ctx, -W / 2, shoY, W, hipY - shoY + 8, 8); ctx.stroke();
  ctx.fillStyle = trim; ctx.fillRect(-W / 2, shoY + 9, W, 4);
  ctx.fillStyle = dark; ctx.fillRect(-W / 2, hipY - 2, W, 6);
  ctx.fillStyle = trim;
  ctx.beginPath(); ctx.moveTo(2, shoY + 18); ctx.lineTo(8, shoY + 25);
  ctx.lineTo(2, shoY + 32); ctx.lineTo(-4, shoY + 25); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.32)';
  ctx.fillRect(-W / 2 + 4, shoY + 7, 3, Math.max(8, hipY - shoY - 4));
  // head
  const headY = shoY - 13;
  ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(2, headY, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = trim;
  if (d.head === 'helm') { ctx.beginPath(); ctx.arc(2, headY - 2, 12, Math.PI, Math.PI * 2); ctx.fill(); ctx.fillRect(-10, headY - 3, 24, 3.4); ctx.fillRect(0, headY - 20, 4, 9); }
  else if (d.head === 'hood') { ctx.beginPath(); ctx.moveTo(-11, headY + 4); ctx.quadraticCurveTo(2, headY - 22, 15, headY + 4); ctx.quadraticCurveTo(2, headY - 4, -11, headY + 4); ctx.fill(); }
  else if (d.head === 'hair') { ctx.beginPath(); ctx.arc(1, headY - 3, 11.5, Math.PI * 0.95, Math.PI * 2.05); ctx.fill(); ctx.fillRect(-10, headY - 4, 6, 22); }
  else { ctx.beginPath(); ctx.arc(2, headY - 3, 11, Math.PI, Math.PI * 2); ctx.fill(); }
  // attack pose math
  let armAng = d.weapon === 'storm staff' ? -1.05 : 0.5, armExt = 0, lean = 0;
  if (f.state === 'attack' && f.attack) {
    const m = f.attack.move, ph = f.phase();
    const total = m.startup + m.active + m.recover;
    const p = Math.min(1, f.attack.t / total);
    if (f.attack.key === 'heavy') { armAng = ph === 'startup' ? -2.3 + p : ph === 'active' ? 0.25 : 0.9; lean = ph === 'active' ? 7 : 0; }
    else { armAng = ph === 'startup' ? -1.5 : ph === 'active' ? 0.05 : 0.6; lean = ph === 'active' ? 5 : 0; }
    armExt = ph === 'active' ? 4 : 0;
  }
  if (f.state === 'hit') lean = -7;
  ctx.translate(lean, 0);
  // back arm
  ctx.strokeStyle = dark; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(-4, shoY + 8); ctx.lineTo(-14, shoY + 26 + (f.state === 'attack' ? -6 : 0)); ctx.stroke();
  // front arm + weapon
  const shX = 6, shY = shoY + 8;
  const handX = shX + Math.cos(armAng) * (20 + armExt), handY = shY + Math.sin(armAng) * (20 + armExt);
  ctx.strokeStyle = main; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(shX, shY); ctx.lineTo(handX, handY); ctx.stroke();
  if (!ko) drawWeapon(ctx, d.weapon, handX, handY, armAng, f.attack ? f.attack.move.range * 0.92 : d.moves.light.range * 0.8, c);
  if (d.weapon === 'twin daggers' && !ko) drawWeapon(ctx, d.weapon, -14, shoY + 26, 2.6, d.moves.light.range * 0.8, c);
  ctx.restore();

  // range wedge on active frames (drawn unflipped, in facing direction)
  if (f.state === 'attack' && f.attack && f.phase() === 'active') {
    const z = f.strikeZone();
    const grad = ctx.createLinearGradient(f.x, 0, f.x + f.facing * (z.x1 - z.x0), 0);
    const col = f.def.colors.main;
    grad.addColorStop(0, 'rgba(255,255,255,.30)'); grad.addColorStop(1, 'rgba(255,255,255,.04)');
    ctx.fillStyle = grad;
    ctx.fillRect(Math.min(z.x0, z.x1), z.y0, Math.abs(z.x1 - z.x0), z.y1 - z.y0);
    ctx.strokeStyle = col; ctx.globalAlpha = 0.75; ctx.lineWidth = 2;
    ctx.strokeRect(Math.min(z.x0, z.x1), z.y0, Math.abs(z.x1 - z.x0), z.y1 - z.y0);
    ctx.globalAlpha = 1;
    // range readout at the tip
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 13px Rajdhani,  "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${f.attack.move.name} · ${f.attack.move.range} px`, (z.x0 + z.x1) / 2, z.y0 - 8);
  }
  // block guard
  if (f.state === 'block') {
    ctx.strokeStyle = 'rgba(160,205,255,.85)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(f.x + f.facing * (W / 2 + 12), f.y - H * 0.55, 42, -1.1, 1.1); ctx.stroke();
    ctx.strokeStyle = 'rgba(160,205,255,.3)';
    ctx.beginPath(); ctx.arc(f.x + f.facing * (W / 2 + 12), f.y - H * 0.55, 48, -1.1, 1.1); ctx.stroke();
  }
}

export function drawProjectiles(ctx, projectiles, t) {
  for (const p of projectiles) {
    ctx.save(); ctx.translate(p.x, p.y);
    if (p.kind === 'wave') {
      ctx.fillStyle = 'rgba(242,184,213,.9)';
      ctx.beginPath(); ctx.moveTo(-p.r * 1.5, 0); ctx.quadraticCurveTo(0, -p.r * 2.4, p.r * 1.5, 0); ctx.fill();
      ctx.fillStyle = 'rgba(255,241,204,.95)';
      ctx.beginPath(); ctx.moveTo(-p.r * 0.8, 0); ctx.quadraticCurveTo(0, -p.r * 1.4, p.r * 0.8, 0); ctx.fill();
    } else {
      ctx.rotate(Math.sign(p.vx) * (t * 14));
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      ctx.beginPath(); ctx.arc(0, 0, p.r * 0.42, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = p.color; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-p.r - 9, 0); ctx.lineTo(-p.r - 2, 0); ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawHud(ctx, view) {
  const { p1, p2, timer, round, announce } = view;
  const barW = 470, barH = 24, y = 22;
  const drawBar = (f, x, flip, dispHp) => {
    ctx.fillStyle = 'rgba(33,28,59,.90)'; rr(ctx, x - 6, y - 6, barW + 12, 102, 10); ctx.fill();
    ctx.fillStyle = '#171230'; rr(ctx, x, y, barW, barH, 5); ctx.fill();
    const frac = Math.max(0, f.hp / f.maxHp), dfrac = Math.max(frac, dispHp / f.maxHp);
    const wOf = (v) => (flip ? barW * v : barW * v);
    ctx.fillStyle = '#71639B';
    if (flip) ctx.fillRect(x + barW - wOf(dfrac), y, wOf(dfrac), barH); else ctx.fillRect(x, y, wOf(dfrac), barH);
    const grad = ctx.createLinearGradient(0, y, 0, y + barH);
    grad.addColorStop(0, '#EFE9FF'); grad.addColorStop(0.5, '#BCA7FF'); grad.addColorStop(1, '#8F7BE0');
    ctx.fillStyle = grad;
    if (flip) ctx.fillRect(x + barW - wOf(frac), y, wOf(frac), barH); else ctx.fillRect(x, y, wOf(frac), barH);
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.4; rr(ctx, x, y, barW, barH, 5); ctx.stroke();
    // meter
    const my = y + barH + 7, mh = 9;
    ctx.fillStyle = '#171230'; rr(ctx, x, my, barW, mh, 4); ctx.fill();
    const ready = f.meter >= f.def.moves.special.cost;
    ctx.fillStyle = ready ? '#BCA7FF' : '#9586D0';
    const mf = f.meter / 100;
    if (flip) ctx.fillRect(x + barW - barW * mf, my, barW * mf, mh); else ctx.fillRect(x, my, barW * mf, mh);
    ctx.fillStyle = '#F4F2FA'; ctx.font = '700 16px Rajdhani,  "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = flip ? 'right' : 'left';
    ctx.fillText(`${f.def.name}  ·  ${Math.ceil(f.hp)} HP`, flip ? x + barW : x, y + barH + 38);
    if (ready) {
      ctx.fillStyle = '#EFE9FF'; ctx.font = '700 12px Rajdhani,  "Segoe UI", system-ui, sans-serif';
      ctx.fillText('SPECIAL READY', flip ? x + barW : x, y + barH + 56);
    }
    // round pips on the name row, at the end opposite the name
    for (let i = 0; i < 2; i++) {
      ctx.beginPath();
      const px = flip ? x + 12 + i * 22 : x + barW - 12 - i * 22;
      ctx.arc(px, y + barH + 32, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = i < f.roundsWon ? '#BCA7FF' : 'rgba(255,255,255,.22)';
      ctx.fill();
    }
  };
  drawBar(p1, 36, false, view.disp1);
  drawBar(p2, ARENA.w - 36 - barW, true, view.disp2);
  // VS spine and subtle header rails give the HUD a tournament broadcast feel.
  ctx.fillStyle = 'rgba(188,167,255,.22)';
  ctx.fillRect(36, 138, 1208, 2);
  ctx.fillStyle = 'rgba(188,167,255,.12)';
  ctx.fillRect(36, 144, 1208, 1);
  // timer
  ctx.fillStyle = 'rgba(33,28,59,.94)';
  ctx.beginPath(); ctx.arc(ARENA.w / 2, 52, 34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = timer <= 10 ? '#BCA7FF' : 'rgba(188,167,255,.45)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(ARENA.w / 2, 52, 34, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = timer <= 10 ? '#FFFFFF' : '#FFFFFF';
  ctx.font = '800 30px Oxanium,  "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(timer))), ARENA.w / 2, 62);
  ctx.font = '700 11px Rajdhani, "Segoe UI", sans-serif'; ctx.fillStyle = '#A49EC4';
  ctx.fillText(`ROUND ${round}`, ARENA.w / 2, 104);
  // announcement
  if (announce && announce.t > 0) {
    const a = Math.min(1, announce.t / 0.25, (announce.dur - announce.t) / 0.3 + 0.4);
    ctx.globalAlpha = Math.max(0, Math.min(1, a));
    ctx.font = `800 ${announce.size || 74}px Oxanium,  "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(16,14,32,.90)';
    const yy = announce.y || 300;
    ctx.strokeText(announce.text, ARENA.w / 2, yy);
    ctx.fillStyle = announce.color || '#D7CCFF';
    ctx.fillText(announce.text, ARENA.w / 2, yy);
    if (announce.sub) {
      ctx.font = '700 21px Rajdhani,  "Segoe UI", system-ui, sans-serif';
      ctx.lineWidth = 6; ctx.strokeText(announce.sub, ARENA.w / 2, yy + 36);
      ctx.fillStyle = '#F7F3FF'; ctx.fillText(announce.sub, ARENA.w / 2, yy + 36);
    }
    ctx.globalAlpha = 1;
  }
}
