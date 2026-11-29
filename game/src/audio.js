// BANNERCLASH audio: synthesized Web Audio effects, no assets. The context
// resumes on the first user gesture; a mute flag persists in localStorage.

export class Sfx {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = localStorage.getItem('bannerclashMuted') === '1';
  }
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return true;
  }
  setMuted(m) {
    this.muted = m;
    localStorage.setItem('bannerclashMuted', m ? '1' : '0');
    if (this.master) this.master.gain.value = m ? 0 : 0.5;
  }
  tone(freq, dur, type, vol, slideTo, pan = 0) {
    if (!this.ensure()) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const p = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    if (p) { p.pan.value = pan; g.connect(p); p.connect(this.master); } else g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.02);
  }
  noise(dur, vol, freq, pan = 0) {
    if (!this.ensure()) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, (dur * this.ctx.sampleRate) | 0);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
    const g = this.ctx.createGain(); g.gain.value = vol;
    const p = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    src.connect(f); f.connect(g);
    if (p) { p.pan.value = pan; g.connect(p); p.connect(this.master); } else g.connect(this.master);
    src.start(t);
  }
  panOf(x) { return Math.max(-0.8, Math.min(0.8, (x / 1280 - 0.5) * 1.6)); }
  swing(x) { this.noise(0.09, 0.16, 1400, this.panOf(x)); }
  hit(x, heavy) { this.noise(heavy ? 0.16 : 0.1, heavy ? 0.5 : 0.32, heavy ? 300 : 520, this.panOf(x)); this.tone(heavy ? 120 : 170, 0.1, 'square', 0.18, 60, this.panOf(x)); }
  block(x) { this.tone(880, 0.07, 'square', 0.14, 660, this.panOf(x)); this.noise(0.05, 0.1, 2400, this.panOf(x)); }
  shoot(x) { this.tone(720, 0.16, 'sawtooth', 0.14, 180, this.panOf(x)); }
  jump() { this.tone(300, 0.12, 'sine', 0.1, 520); }
  ko() { this.tone(160, 0.5, 'sawtooth', 0.3, 40); this.noise(0.4, 0.4, 200); }
  bell() { this.tone(1175, 0.35, 'sine', 0.22); this.tone(1568, 0.3, 'sine', 0.12); }
  jingle(win) {
    const seq = win ? [523, 659, 784, 1047] : [392, 330, 262];
    seq.forEach((f, i) => setTimeout(() => this.tone(f, 0.22, 'triangle', 0.2), i * 110));
  }
}
