// Synthesised sound effects (Web Audio, no files), unlocked on first input.
export const Sound = class {
  constructor() {
    this.ctx = null, this.last = {}, this.muted = false;
  }
  unlock() {
    if (this.ctx) {
      this.ctx.state === "suspended" && this.ctx.resume();
      return;
    }
    let e = window.AudioContext || window.webkitAudioContext;
    e && (this.ctx = new e(), this.out = this.ctx.createGain(), this.out.gain.value = 0.35, this.out.connect(this.ctx.destination));
  }
  tone(e, t, n, i, s, a = "square", o = 0.3) {
    let c = this.ctx;
    if (!c || this.muted) return;
    let l = c.currentTime;
    if (l - (this.last[e] || 0) < t) return;
    this.last[e] = l;
    let h = c.createOscillator(),
      u = c.createGain();
    h.type = a, h.frequency.setValueAtTime(n, l), h.frequency.exponentialRampToValueAtTime(i, l + s), u.gain.setValueAtTime(o, l), u.gain.exponentialRampToValueAtTime(1e-3, l + s), h.connect(u), u.connect(this.out), h.start(l), h.stop(l + s + 0.02);
  }
  fire(e) {
    e === "rock" ? this.tone("rock", 0.2, 140, 60, 0.25, "sawtooth", 0.18) : e === "frost" ? this.tone("frost", 0.15, 1400, 2200, 0.12, "sine", 0.12) : this.tone("arrow", 0.08, 900, 300, 0.07, "triangle", 0.12);
  }
  kill() {
    this.tone("kill", 0.06, 500, 900, 0.08, "square", 0.08);
  }
  leak() {
    this.tone("leak", 0.2, 220, 90, 0.35, "sawtooth", 0.25);
  }
  coin() {
    this.tone("coin", 0.1, 1200, 1800, 0.12, "square", 0.12), setTimeout(() => this.tone("coin2", 0.1, 1800, 2400, 0.12, "square", 0.1), 90);
  }
  build() {
    this.tone("build", 0.05, 300, 160, 0.12, "square", 0.2);
  }
  sell() {
    this.tone("sell", 0.05, 700, 1300, 0.1, "triangle", 0.2);
  }
  send() {
    this.tone("send", 0.05, 330, 660, 0.14, "sawtooth", 0.15);
  }
  horn() {
    this.tone("horn", 0.6, 196, 180, 0.5, "sawtooth", 0.15);
  }
  no() {
    this.tone("no", 0.1, 160, 120, 0.15, "square", 0.15);
  }
};