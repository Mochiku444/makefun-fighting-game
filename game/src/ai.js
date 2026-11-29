// BANNERCLASH CPU controller: a spacing-driven state machine that produces
// the same input shape as a keyboard player. It approaches until it is
// inside its own heavy range, mixes light and heavy attacks, blocks some
// incoming strikes, jumps in occasionally, and spends meter on specials
// from the ranges where they connect.

import { Input } from './input.js';

export class Cpu {
  constructor() {
    this.think = 0;
    this.plan = 'approach';
    this.planT = 0;
    this.blockT = 0;
  }
  update(dt, me, foe) {
    const inp = Input.blank();
    this.think -= dt; this.planT -= dt;
    if (this.blockT > 0) { this.blockT -= dt; inp.block = true; return inp; }
    if (me.state !== 'idle' && me.state !== 'block') return inp;

    const dist = Math.abs(foe.x - me.x);
    const toward = foe.x > me.x ? 'right' : 'left';
    const away = foe.x > me.x ? 'left' : 'right';
    const myHeavy = me.def.moves.heavy.range + me.def.width / 2 + foe.def.width / 2;

    // React to an incoming attack at close range.
    if (foe.state === 'attack' && dist < 190 && Math.random() < 0.5) {
      this.blockT = 0.22 + Math.random() * 0.15;
      inp.block = true;
      return inp;
    }
    if (this.think <= 0) {
      this.think = 0.1 + Math.random() * 0.08;
      const sp = me.def.moves.special;
      if (me.meter >= sp.cost && ((sp.kind !== 'dash' && dist > 240) || (sp.kind === 'dash' && dist > 130 && dist < 330)) && Math.random() < 0.75) {
        this.plan = 'special';
      } else if (dist <= myHeavy) {
        const r = Math.random();
        this.plan = r < 0.52 ? 'light' : r < 0.82 ? 'heavy' : r < 0.9 ? 'retreat' : 'hold';
        this.planT = 0.25;
      } else if (dist < 300 && Math.random() < 0.14) {
        this.plan = 'jumpin';
      } else {
        this.plan = 'approach';
      }
    }
    switch (this.plan) {
      case 'special': inp.specialHit = true; this.plan = 'approach'; break;
      case 'light': inp.lightHit = true; this.plan = 'approach'; break;
      case 'heavy': inp.heavyHit = true; this.plan = 'approach'; break;
      case 'jumpin': inp[toward] = true; inp.jumpHit = true; this.plan = 'approach'; break;
      case 'retreat': if (this.planT > 0) inp[away] = true; else this.plan = 'approach'; break;
      case 'hold': break;
      default: inp[toward] = true;
    }
    return inp;
  }
}
