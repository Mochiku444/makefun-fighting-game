// BANNERCLASH input: two keyboard players on one machine. Each player's
// state exposes held directions plus edge-triggered action flags that the
// fighter consumes once per step.

const P1_KEYS = { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', light: 'KeyF', heavy: 'KeyG', special: 'KeyH' };
const P2_KEYS = { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', light: 'KeyK', heavy: 'KeyL', special: 'KeyO' };

function makeState() {
  return { left: false, right: false, block: false, jumpHit: false, lightHit: false, heavyHit: false, specialHit: false };
}

export class Input {
  constructor() {
    this.p1 = makeState();
    this.p2 = makeState();
    this.touch = makeState();
    this.down = new Set();
    addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.down.add(e.code);
      this.route(e.code, true);
      if (e.code.startsWith('Arrow')) e.preventDefault();
    });
    addEventListener('keyup', (e) => { this.down.delete(e.code); this.route(e.code, false); });
    addEventListener('blur', () => { this.down.clear(); this.p1 = makeState(); this.p2 = makeState(); });
  }
  route(code, isDown) {
    for (const [state, map] of [[this.p1, P1_KEYS], [this.p2, P2_KEYS]]) {
      for (const k of Object.keys(map)) {
        if (map[k] !== code) continue;
        if (k === 'left' || k === 'right' || k === 'block') state[k] = isDown;
        else if (isDown) state[k + 'Hit'] = true;
      }
    }
  }
  // Touch buttons feed P1 only, merged with the keyboard so both coexist.
  setTouch(act, isDown) {
    if (act === 'left' || act === 'right' || act === 'block') this.touch[act] = isDown;
    else if (isDown) this.touch[act + 'Hit'] = true;
  }
  // Returns a fresh AI-shaped input object; used by the CPU controller.
  static blank() { return makeState(); }
  consume(state) {
    const out = { ...state };
    state.jumpHit = state.lightHit = state.heavyHit = state.specialHit = false;
    if (state === this.p1) {
      const t = this.touch;
      out.left = out.left || t.left; out.right = out.right || t.right; out.block = out.block || t.block;
      out.jumpHit = out.jumpHit || t.jumpHit; out.lightHit = out.lightHit || t.lightHit;
      out.heavyHit = out.heavyHit || t.heavyHit; out.specialHit = out.specialHit || t.specialHit;
      t.jumpHit = t.lightHit = t.heavyHit = t.specialHit = false;
    }
    return out;
  }
}
