// The game's sound: every take of every cue in one file (sounds/ builds it),
// and two quiet music loops, for the menus and the match. All takes are equally loud in the file; MIX says how
// loud each is in the game and how often it may be heard.
//
//   arena takes -> shots | arena -> effects \
//   the player's own takes  -----> effects -> limiter -> master -> speakers
//   menu track | match track -> duck -> music /
import { CLIPS } from "./sound-clips.js";
import { MUSIC } from "./music-tracks.js";

const STORE = "goblin-defend.sound";
export const DEFAULTS = { muted: false, volume: 80, effects: 100, music: 35 };
// More takes than this at once is only noise.
export const MAX_ARENA_VOICES = 14;
// How long one track takes to give way to the other, in seconds.
const MUSIC_FADE = 1.5;

// db: level. gap: shortest time between two, in seconds. voices: how many may
// overlap. vary: how far the pitch wanders, in cents. rank: who gives way when
// too much is going on; from 3 up the shots also duck under it.
const cue = (db, gap, voices, vary, rank) => ({ db, gap, voices, vary, rank });
export const MIX = {
  "fire.watch": cue(-12, 0.07, 3, 120, 0),
  "fire.archer": cue(-11, 0.08, 3, 120, 0),
  "fire.mage": cue(-12, 0.1, 2, 120, 0),
  "fire.siege": cue(-10, 0.12, 2, 100, 1),
  "fire.poison": cue(-11, 0.1, 2, 150, 0),
  "fire.chain": cue(-11, 0.1, 2, 150, 0),
  "fire.cannon": cue(-9, 0.12, 2, 100, 1),
  "fire.sniper": cue(-9, 0.12, 2, 100, 1),
  "fire.flame": cue(-13, 0.2, 2, 120, 0),
  "fire.curse": cue(-13, 0.25, 2, 120, 0),
  "fire.quake": cue(-9, 0.2, 2, 100, 1),
  "fire.executioner": cue(-10, 0.12, 2, 100, 1),
  // Fires four times a second: a glint now and then, not a bell.
  "fire.prism": cue(-15, 0.4, 1, 60, 0),
  "hit.siege": cue(-4, 0.12, 2, 120, 1),
  "hit.cannon": cue(-4, 0.12, 2, 120, 1),
  "hit.mage": cue(-14, 0.12, 2, 150, 0),
  "hit.poison": cue(-13, 0.12, 2, 150, 0),
  "kill.small": cue(-8, 0.07, 3, 200, 1),
  "kill.big": cue(-6, 0.1, 2, 150, 2),
  incoming: cue(-5, 0.6, 1, 40, 2),
  income: cue(-6, 0.1, 1, 80, 2),
  leak: cue(0, 0.5, 1, 60, 3),
  out: cue(0, 1, 1, 0, 3),
  ready: cue(-4, 1, 1, 0, 3),
  begin: cue(0, 1, 1, 0, 3),
  win: cue(0, 1, 1, 0, 3),
  lose: cue(0, 1, 1, 0, 3),
  build: cue(-4, 0.05, 2, 80, 2),
  upgrade: cue(-4, 0.05, 2, 40, 2),
  sell: cue(-5, 0.05, 2, 60, 2),
  send: cue(-6, 0.05, 2, 100, 2),
  refuse: cue(-7, 0.1, 1, 40, 2),
  click: cue(-12, 0.04, 2, 80, 1),
};

const DEATHS = { goblin: "small", orc: "big", shaman: "small", troll: "big" };
// What an arena event sounds like, or nothing.
export function cueFor(event, payload) {
  switch (event) {
    case "fire":
    case "hit": return event + "." + payload.type;
    case "kill": return "kill." + (DEATHS[payload.unit] || "small");
    case "round": return "income";
    case "research": return "upgrade";
    // The curse tower's whisper suits a spell.
    case "cast": return "fire.curse";
    // Iron snapping shut, and wood put down.
    case "snare": return "fire.executioner";
    case "plank": return "build";
    // A big arm let go, and ropes pulled tight.
    case "throw": return "fire.siege";
    case "net": return "fire.archer";
    // Something brittle.
    case "broken": return "hit.mage";
    case "blast": return "hit.siege";
    case "incoming":
    case "leak": return event;
    case "dead": return "out";
  }
}

const gainOf = db => 10 ** (db / 20);
// Sliders feel even when the bottom half gets quieter faster than the top.
const slider = value => (value / 100) ** 1.5;
const percent = value => Math.round(Math.max(0, Math.min(100, value)));

export const Sound = class {
  constructor() {
    Object.assign(this, DEFAULTS);
    this.ctx = null;
    this.files = {}, this.buffers = {}, this.decoding = {};
    this.last = {}, this.heat = {}, this.lastTake = {};
    this.voices = new Set();
    this.arenaSeat = null;
    this.track = "menu", this.playing = null;
    try {
      this.restoreSettings(JSON.parse(localStorage.getItem(STORE)));
    } catch {}
  }

  // Settings
  restoreSettings(saved) {
    if (!saved) return;
    if (typeof saved.muted === "boolean") this.muted = saved.muted;
    for (const key of ["volume", "effects", "music"]) {
      if (Number.isFinite(saved[key])) this[key] = percent(saved[key]);
    }
    // Before the music there was one volume, and 100 was what it came with.
    if (!saved.v && saved.volume === 100) this.volume = DEFAULTS.volume;
    this.applySettings();
  }
  async loadSettings(kv) {
    this.settingsStore = kv;
    if (!kv) return;
    try {
      this.restoreSettings(await kv.get(STORE));
    } catch (error) {
      console.warn("Could not load saved sound settings", error);
    }
  }
  applySettings() {
    if (this.out) {
      this.level(this.master, this.muted ? 0 : slider(this.volume));
      this.level(this.effectsOut, slider(this.effects));
      this.level(this.musicOut, slider(this.music));
      this.loadMusic();
    }
  }
  saveSettings() {
    const { muted, volume, effects, music } = this;
    const saved = { v: 2, muted, volume, effects, music };
    try {
      localStorage.setItem(STORE, JSON.stringify(saved));
    } catch {}
    this.settingsStore?.set(STORE, saved).catch(error => console.warn("Could not save sound settings", error));
  }
  level(node, value, seconds = 0.02) {
    node.gain.cancelScheduledValues(this.ctx.currentTime);
    node.gain.setTargetAtTime(value, this.ctx.currentTime, seconds);
  }
  setMuted(muted) {
    this.muted = Boolean(muted);
    this.applySettings();
    this.saveSettings();
  }
  // part: "volume" (everything), "effects" or "music"
  setLevel(part, value) {
    if (!Number.isFinite(value)) return;
    this[part] = percent(value);
    this.applySettings();
    this.saveSettings();
  }

  // Loading. The files come after the game is up, the music after the effects.
  async load(read) {
    this.read = read;
    try {
      this.files.effects = await read("gd-sfx.mp3");
      await this.decode("effects");
    } catch (error) {
      console.warn("No sound effects", error);
    }
    this.effectsSettled = true;
    this.loadMusic();
  }
  // Which track belongs to what is on screen: "menu" or "match".
  setMusic(name) {
    if (name === this.track) return;
    this.track = name;
    this.musicAsked = false;
    this.loadMusic();
  }
  async loadMusic() {
    const name = this.track;
    if (!this.effectsSettled || !this.ctx || this.muted || !this.volume || !this.music || this.musicAsked || this.playing?.name === name) return;
    this.musicAsked = true;
    try {
      this.files[name] ||= await this.read(MUSIC[name].file);
      // Decoding empties what it is given, and a decoded track is some 20 MB:
      // the small file is kept, and only what is playing stays decoded.
      const buffer = await this.decodeBytes(this.files[name].slice(0));
      if (this.track === name && this.playing?.name !== name) this.startMusic(name, buffer);
    } catch (error) {
      console.warn("No music", error);
    }
  }
  decodeBytes(bytes) {
    // The callback form: older Safari has no other.
    return new Promise((resolve, reject) => this.ctx.decodeAudioData(bytes, resolve, reject));
  }
  async decode(name) {
    if (!this.ctx || !this.files[name] || this.decoding[name]) return;
    this.decoding[name] = true;
    const buffer = await this.decodeBytes(this.files[name]);
    delete this.files[name];
    this.marker = markerIn(buffer);
    this.buffers[name] = buffer;
  }
  // Fades the track in, and the one before it out.
  startMusic(name, buffer) {
    const now = this.ctx.currentTime, before = this.playing;
    const source = this.ctx.createBufferSource(), gain = this.ctx.createGain();
    source.buffer = buffer;
    source.loop = true;
    [source.loopStart, source.loopEnd] = MUSIC[name].loop;
    source.connect(gain);
    gain.connect(this.musicDuck);
    gain.gain.setValueAtTime(0, now);
    gain.gain.setTargetAtTime(1, now, MUSIC_FADE / 4);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
    };
    source.start(now, source.loopStart);
    this.playing = { name, source, gain };
    if (!before) return;
    before.gain.gain.setTargetAtTime(0, now, MUSIC_FADE / 4);
    before.source.stop(now + MUSIC_FADE * 2);
  }

  // Browsers only let sound start from a tap or a key, and phones take it away
  // again for a call or another app: every input asks for it back.
  unlock() {
    if (!this.ctx) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      // A game's sound: silenced by the iPhone's switch, and mixed with
      // whatever the player is listening to already.
      if (navigator.audioSession) navigator.audioSession.type = "ambient";
      this.ctx = new Context({ latencyHint: "interactive" });
      this.connect();
      this.applySettings();
      this.decode("effects").catch(error => console.warn("No sound effects", error));
    }
    this.wake();
  }
  wake() {
    if (this.ctx && this.ctx.state !== "running" && !document.hidden) this.ctx.resume().catch(() => {});
  }
  // A hidden game is silent, and a phone's battery is left alone.
  setHidden(hidden) {
    if (!hidden) this.wake();
    else if (this.ctx && this.ctx.state === "running") this.ctx.suspend().catch(() => {});
  }
  connect() {
    const bus = to => {
      const node = this.ctx.createGain();
      node.connect(to);
      return node;
    };
    this.master = bus(this.ctx.destination);
    // A big fight pushes against this instead of cracking the speaker.
    const limiter = this.out = this.ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.knee.value = 6;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.2;
    limiter.connect(this.master);
    this.effectsOut = bus(limiter);
    this.shots = bus(this.effectsOut);
    this.musicOut = bus(limiter);
    this.musicDuck = bus(this.musicOut);
  }

  // Which arena is on screen. Only that one is heard, and changing it cuts
  // off what is left of the previous one.
  setArena(seat, reset = false) {
    if (!reset && seat === this.arenaSeat) return;
    this.arenaSeat = seat;
    this.stopArena();
    for (const key of Object.keys(this.last)) if (key.startsWith("arena:")) delete this.last[key], delete this.heat[key];
  }
  stopArena() {
    for (const voice of this.voices) if (voice.arena) this.stop(voice);
  }
  stop(voice) {
    const now = this.ctx.currentTime;
    this.voices.delete(voice);
    voice.gain.gain.cancelScheduledValues(now);
    voice.gain.gain.setTargetAtTime(0, now, 0.006);
    voice.source.stop(now + 0.03);
  }
  playArena(event, payload, seat) {
    if (seat === null || seat !== this.arenaSeat) return;
    const name = cueFor(event, payload);
    if (CLIPS[name]) this.play(name, true);
  }

  play(name, arena = false) {
    const { ctx } = this, mix = MIX[name], takes = CLIPS[name];
    // While the context sleeps its clock stands still: anything started now
    // would all sound at once when it wakes.
    if (!ctx || ctx.state !== "running" || this.muted || !this.effects || !this.buffers.effects) return;
    if (arena && this.arenaSeat === null) return;
    const key = (arena ? "arena:" : "ui:") + name, now = ctx.currentTime;
    const since = now - (this.last[key] ?? -Infinity);
    if (since < mix.gap || !this.makeRoom(name, arena, mix)) return;
    this.last[key] = now;
    // The tenth arrow in a row is worth less than the first.
    const heat = this.heat[key] = (this.heat[key] || 0) * Math.exp(-since / 0.8) + 1;
    const tired = arena ? Math.min(6, 1.2 * (heat - 1)) : 0;

    let take = Math.floor(Math.random() * takes.length);
    if (take === this.lastTake[name]) take = (take + 1) % takes.length;
    this.lastTake[name] = take;
    const [at, length] = takes[take];
    const source = ctx.createBufferSource(), gain = ctx.createGain();
    source.buffer = this.buffers.effects;
    source.playbackRate.value = 2 ** ((Math.random() * 2 - 1) * mix.vary / 1200);
    gain.gain.value = gainOf(mix.db - tired - (mix.rank < 3 ? Math.random() * 2 : 0));
    source.connect(gain);
    gain.connect(arena && mix.rank < 2 ? this.shots : this.effectsOut);
    const voice = { name, arena, rank: mix.rank, source, gain };
    source.onended = () => {
      this.voices.delete(voice);
      source.disconnect();
      gain.disconnect();
    };
    this.voices.add(voice);
    source.start(now, this.marker + at, length);
    if (mix.rank >= 3) this.duck(this.shots, 0.5, 0.4);
  }
  // Whether one more may sound; the oldest of the least important gives way.
  makeRoom(name, arena, mix) {
    const same = [...this.voices].filter(voice => voice.name === name && voice.arena === arena);
    if (same.length >= mix.voices) this.stop(same[0]);
    if (!arena) return true;
    const heard = [...this.voices].filter(voice => voice.arena);
    if (heard.length < MAX_ARENA_VOICES) return true;
    const least = heard.reduce((a, b) => b.rank < a.rank ? b : a);
    if (least.rank > mix.rank) return false;
    this.stop(least);
    return true;
  }
  duck(node, to, seconds) {
    const now = this.ctx.currentTime;
    node.gain.cancelScheduledValues(now);
    node.gain.setTargetAtTime(to, now, 0.03);
    node.gain.setTargetAtTime(1, now + seconds, 0.25);
  }

  // The player's own actions
  build() { this.play("build"); }
  upgrade() { this.play("upgrade"); }
  sell() { this.play("sell"); }
  send() { this.play("send"); }
  no() { this.play("refuse"); }
  // A button, unless what it did has a sound of its own.
  click() {
    const now = this.ctx?.currentTime;
    const spoken = Object.entries(this.last).some(([key, at]) => key.startsWith("ui:") && key !== "ui:click" && now - at < 0.3);
    if (!spoken) this.play("click");
  }
  // The match
  ready() { this.play("ready"); }
  begin() { this.play("begin"); }
  end(won) {
    this.stopArena();
    this.play(won ? "win" : "lose");
    if (this.ctx) this.duck(this.musicDuck, 0.25, 2);
  }
};

// Where the marker click is: how much silence decoders leave before it varies.
function markerIn(buffer) {
  const samples = buffer.getChannelData(0), end = Math.min(samples.length, Math.round(buffer.sampleRate * 0.09));
  let peak = 0;
  for (let i = 0; i < end; i++) peak = Math.max(peak, Math.abs(samples[i]));
  for (let i = 0; i < end; i++) if (Math.abs(samples[i]) > peak / 2) return i / buffer.sampleRate;
  return 0;
}
