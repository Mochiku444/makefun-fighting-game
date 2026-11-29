// BANNERCLASH fighter: one combatant's body, state machine and strike
// resolution. States: idle, block, attack, hit, ko, win. Attacks run
// startup -> active -> recover from the move's data row; during the active
// window a strike zone extends `range` pixels in the facing direction and
// is tested against the foe's hurtbox once per swing.

import { ARENA } from './data.js';

const GRAV = 2100;

export class Fighter {
  constructor(def, x, facing) {
    // Bodies render and collide at 1.35x the data size for screen presence;
    // move ranges and damage stay exactly as the data rows publish them.
    this.def = { ...def, width: Math.round(def.width * 1.35), height: Math.round(def.height * 1.35) };
    this.x = x; this.y = ARENA.floor;
    this.vx = 0; this.vy = 0;
    this.facing = facing;
    this.hp = def.hp; this.maxHp = def.hp;
    this.meter = 0;
    this.state = 'idle';
    this.stateT = 0;
    this.attack = null; // { key, move, t, hasHit }
    this.blockStun = 0;
    this.flash = 0;
    this.walkPhase = 0;
    this.roundsWon = 0;
  }
  get grounded() { return this.y >= ARENA.floor - 0.01; }
  hurtbox() {
    return { x0: this.x - this.def.width / 2, x1: this.x + this.def.width / 2, y0: this.y - this.def.height, y1: this.y };
  }
  strikeZone() {
    if (!this.attack) return null;
    const m = this.attack.move;
    const reach = this.def.width / 2 + m.range;
    const x0 = this.facing > 0 ? this.x : this.x - reach;
    const x1 = this.facing > 0 ? this.x + reach : this.x;
    return { x0, x1, y0: this.y - this.def.height - 14, y1: this.y - 8, range: m.range };
  }
  startAttack(key, events) {
    const move = this.def.moves[key];
    if (key === 'special') {
      if (this.meter < move.cost) return false;
      this.meter -= move.cost;
    }
    this.state = 'attack';
    this.attack = { key, move, t: 0, hasHit: false, spawned: false };
    this.stateT = 0;
    if (key !== 'special') events.push({ type: 'swing', x: this.x, heavy: key === 'heavy' });
    return true;
  }
  phase() {
    if (!this.attack) return null;
    const m = this.attack.move, t = this.attack.t;
    if (t < m.startup) return 'startup';
    if (t < m.startup + m.active) return 'active';
    return 'recover';
  }
  takeHit(move, fromX, events) {
    const dir = this.x < fromX ? -1 : 1;
    const blocking = this.state === 'block' && this.grounded;
    if (blocking) {
      const chip = Math.max(1, Math.round(move.dmg * 0.1));
      this.hp = Math.max(0, this.hp - chip);
      this.blockStun = 0.14;
      this.vx = dir * move.push * 0.4;
      this.meter = Math.min(100, this.meter + 4);
      events.push({ type: 'block', x: this.x - dir * this.def.width / 2, y: this.y - this.def.height * 0.6, dmg: chip });
    } else {
      this.hp = Math.max(0, this.hp - move.dmg);
      this.state = 'hit';
      this.stateT = 0;
      this.attack = null;
      this.vx = dir * move.push;
      this.flash = 0.12;
      this.meter = Math.min(100, this.meter + move.dmg * 0.6);
      events.push({ type: 'hit', x: this.x, y: this.y - this.def.height * 0.62, dmg: move.dmg, heavy: move.dmg >= 10 });
    }
    if (this.hp <= 0 && this.state !== 'ko') {
      this.state = 'ko'; this.stateT = 0; this.attack = null;
      events.push({ type: 'ko', x: this.x, y: this.y - 40 });
    }
  }
  update(dt, input, foe, events, projectiles) {
    this.stateT += dt;
    if (this.flash > 0) this.flash -= dt;
    if (this.blockStun > 0) this.blockStun -= dt;
    if (this.state === 'ko' || this.state === 'win') { this.applyPhysics(dt, foe); return; }

    // Face the foe whenever free.
    if (this.state === 'idle' || this.state === 'block') this.facing = foe.x >= this.x ? 1 : -1;

    if (this.state === 'hit') {
      if (this.stateT > 0.30) { this.state = 'idle'; this.stateT = 0; }
      this.applyPhysics(dt, foe);
      return;
    }
    if (this.state === 'attack') {
      const a = this.attack, m = a.move;
      a.t += dt;
      const ph = this.phase();
      if (a.key === 'special' && m.kind === 'dash' && ph === 'active') this.vx = this.facing * m.dashSpeed;
      else if (this.grounded) this.vx = 0;
      if (a.key === 'special' && (m.kind === 'projectile' || m.kind === 'wave') && ph === 'active' && !a.spawned) {
        a.spawned = true;
        projectiles.push({
          x: this.x + this.facing * (this.def.width / 2 + 14),
          y: m.kind === 'wave' ? ARENA.floor : this.y - this.def.height * 0.62,
          vx: this.facing * m.projSpeed, r: m.projR, dmg: m.dmg, push: m.push,
          owner: this, kind: m.kind, color: this.def.colors.trim, dead: false,
        });
        events.push({ type: 'shoot', x: this.x, y: this.y - this.def.height * 0.6 });
      }
      if (ph === 'active' && !a.hasHit) {
        const z = this.strikeZone();
        const hb = foe.hurtbox();
        if (foe.state !== 'ko' && z.x0 < hb.x1 && z.x1 > hb.x0 && z.y0 < hb.y1 && z.y1 > hb.y0) {
          a.hasHit = true;
          this.meter = Math.min(100, this.meter + m.meter);
          foe.takeHit(m, this.x, events);
        }
      }
      if (a.t >= m.startup + m.active + m.recover) { this.state = 'idle'; this.attack = null; this.stateT = 0; }
      this.applyPhysics(dt, foe);
      return;
    }
    // idle / block: read input
    const wantBlock = input.block && this.grounded;
    this.state = wantBlock ? 'block' : 'idle';
    if (this.state === 'idle') {
      let mv = 0;
      if (input.left) mv -= 1;
      if (input.right) mv += 1;
      this.vx = mv * this.def.speed;
      if (mv !== 0) this.walkPhase += dt * 9;
      if (input.jumpHit && this.grounded) { this.vy = -this.def.jumpVel; events.push({ type: 'jump', x: this.x }); }
      if (input.lightHit) this.startAttack('light', events);
      else if (input.heavyHit) this.startAttack('heavy', events);
      else if (input.specialHit) this.startAttack('special', events);
    } else this.vx = 0;
    this.applyPhysics(dt, foe);
  }
  applyPhysics(dt, foe) {
    this.x += this.vx * dt;
    if (!this.grounded || this.vy < 0) {
      this.vy += GRAV * dt;
      this.y += this.vy * dt;
      if (this.y >= ARENA.floor) { this.y = ARENA.floor; this.vy = 0; }
    }
    // Body push: fighters cannot overlap.
    if (foe && this.state !== 'ko' && foe.state !== 'ko') {
      const minGap = (this.def.width + foe.def.width) / 2;
      const d = foe.x - this.x;
      if (Math.abs(d) < minGap && Math.abs(this.y - foe.y) < 60) {
        const push = (minGap - Math.abs(d)) / 2 * Math.sign(d || 1);
        this.x -= push; foe.x += push;
        foe.x = Math.max(ARENA.minX, Math.min(ARENA.maxX, foe.x));
      }
    }
    this.x = Math.max(ARENA.minX, Math.min(ARENA.maxX, this.x));
    if (this.grounded && this.state !== 'attack') this.vx *= Math.pow(0.0001, dt); // friction settles knockback
    if (this.grounded && this.state === 'attack') this.vx = 0;
  }
}

export function updateProjectiles(dt, projectiles, fighters, events) {
  for (const p of projectiles) {
    p.x += p.vx * dt;
    if (p.x < 20 || p.x > ARENA.w - 20) { p.dead = true; continue; }
    const foe = fighters.find((f) => f !== p.owner);
    if (foe && foe.state !== 'ko') {
      const hb = foe.hurtbox();
      const py0 = p.kind === 'wave' ? ARENA.floor - 34 : p.y - p.r;
      const py1 = p.kind === 'wave' ? ARENA.floor : p.y + p.r;
      if (p.x + p.r > hb.x0 && p.x - p.r < hb.x1 && py1 > hb.y0 && py0 < hb.y1) {
        p.dead = true;
        p.owner.meter = Math.min(100, p.owner.meter + 8);
        foe.takeHit({ dmg: p.dmg, push: p.push }, p.x - p.vx * 0.01, events);
      }
    }
    for (const q of projectiles) {
      if (q !== p && !q.dead && q.owner !== p.owner && Math.abs(q.x - p.x) < p.r + q.r && Math.abs(q.y - p.y) < 30) {
        p.dead = q.dead = true;
        events.push({ type: 'clash', x: (p.x + q.x) / 2, y: p.y });
      }
    }
  }
  return projectiles.filter((p) => !p.dead);
}
