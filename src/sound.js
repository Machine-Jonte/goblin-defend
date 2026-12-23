// Synthesised sound effects (Web Audio, no files), unlocked on first input.
export const Sound = class {
  constructor() {
    this.ctx = null, this.last = {}, this.muted = false;
    this.volume = 100;
    this.arenaSeat = null;
    this.arenaVoices = new Set();
    this.arenaTimers = new Set();
    try {
      const settings = JSON.parse(localStorage.getItem("goblin-defend.sound"));
      if (settings && typeof settings.muted === "boolean") this.muted = settings.muted;
      if (settings && Number.isFinite(settings.volume)) this.volume = Math.round(Math.max(0, Math.min(100, settings.volume)));
    } catch {}
  }
  applySettings() {
    if (this.out) {
      const gain = this.out.gain;
      gain.cancelScheduledValues(this.ctx.currentTime);
      gain.setValueAtTime(this.muted ? 0 : 0.35 * this.volume / 100, this.ctx.currentTime);
    }
    try {
      localStorage.setItem("goblin-defend.sound", JSON.stringify({ muted: this.muted, volume: this.volume }));
    } catch {}
  }
  setMuted(muted) {
    this.muted = Boolean(muted);
    this.applySettings();
  }
  setVolume(volume) {
    if (!Number.isFinite(volume)) return;
    this.volume = Math.round(Math.max(0, Math.min(100, volume)));
    this.applySettings();
  }
  unlock() {
    if (this.ctx) {
      this.ctx.state === "suspended" && this.ctx.resume();
      return;
    }
    let e = window.AudioContext || window.webkitAudioContext;
    e && (this.ctx = new e(), this.out = this.ctx.createGain(), this.applySettings(), this.out.connect(this.ctx.destination));
  }
  setArena(seat, reset = false) {
    if (!reset && seat === this.arenaSeat) return;
    this.arenaSeat = seat;
    for (const timer of this.arenaTimers) clearTimeout(timer);
    this.arenaTimers.clear();
    for (const voice of this.arenaVoices) {
      voice.gain.disconnect();
      try { voice.oscillator.stop(); } catch {}
    }
    this.arenaVoices.clear();
    for (const key of Object.keys(this.last)) if (key.startsWith("arena:")) delete this.last[key];
  }
  playArena(event, payload, seat) {
    if (seat === null || seat !== this.arenaSeat) return;
    switch (event) {
      case "fire": this.fire(payload, true); break;
      case "kill": this.kill(true); break;
      case "leak": this.leak(true); break;
      case "income": this.coin(true); break;
      case "incoming": this.horn(true); break;
    }
  }
  tone(e, t, n, i, s, a = "square", o = 0.3, arena = false) {
    let c = this.ctx;
    if (!c || this.muted) return;
    if (arena && this.arenaSeat === null) return;
    e = (arena ? "arena:" : "ui:") + e;
    let l = c.currentTime;
    if (l - (this.last[e] || 0) < t) return;
    this.last[e] = l;
    let h = c.createOscillator(),
      u = c.createGain();
    h.type = a, h.frequency.setValueAtTime(n, l), h.frequency.exponentialRampToValueAtTime(i, l + s), u.gain.setValueAtTime(o, l), u.gain.exponentialRampToValueAtTime(1e-3, l + s), h.connect(u), u.connect(this.out), h.start(l), h.stop(l + s + 0.02);
    const voice = {oscillator: h, gain: u};
    if (arena) this.arenaVoices.add(voice);
    h.onended = () => {
      this.arenaVoices.delete(voice);
      h.disconnect();
      u.disconnect();
    };
  }
  fire(e, arena = false) {
    e === "rock" ? this.tone("rock", 0.2, 140, 60, 0.25, "sawtooth", 0.18, arena) : e === "frost" ? this.tone("frost", 0.15, 1400, 2200, 0.12, "sine", 0.12, arena) : this.tone("arrow", 0.08, 900, 300, 0.07, "triangle", 0.12, arena);
  }
  kill(arena = false) {
    this.tone("kill", 0.06, 500, 900, 0.08, "square", 0.08, arena);
  }
  leak(arena = false) {
    this.tone("leak", 0.2, 220, 90, 0.35, "sawtooth", 0.25, arena);
  }
  coin(arena = false) {
    this.tone("coin", 0.1, 1200, 1800, 0.12, "square", 0.12, arena);
    const timer = setTimeout(() => {
      this.arenaTimers.delete(timer);
      this.tone("coin2", 0.1, 1800, 2400, 0.12, "square", 0.1, arena);
    }, 90);
    if (arena) this.arenaTimers.add(timer);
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
  horn(arena = false) {
    this.tone("horn", 0.6, 196, 180, 0.5, "sawtooth", 0.15, arena);
  }
  no() {
    this.tone("no", 0.1, 160, 120, 0.15, "square", 0.15);
  }
};
