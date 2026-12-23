// Builds the game's audio from recipe.mjs:
//
//   node sounds/build.mjs <folder for the downloaded packs> [music]
//
// writes assets/gd-sfx.mp3 (every take, one after the other, behind a marker
// click) and src/sound-clips.js (where each take is), then the music:
// assets/gd-music-menu.mp3 and assets/gd-music-match.mp3 (each loop, with a
// little of itself on both sides) and src/music-tracks.js (where they loop).
// With "music" it builds only the music. Needs ffmpeg and unzip.
//
// Every take comes out equally loud (LOUDNESS, over its loudest 100 ms, with
// the ear's weighting of ITU-R BS.1770), so how loud a sound is in the game is
// decided in one place: the mix in src/sound.js.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { cues, music, packs } from "./recipe.mjs";
import { RATE } from "./synth.mjs";

const SITE = "https://opengameart.org/sites/default/files/";
const LOUDNESS = -16, PEAK = 0.84, GAP = 0.06, LEAD = 0.1, MUSIC_WRAP = 0.25, MUSIC_LOUDNESS = -17;
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const cache = process.argv[2];
if (!cache) throw new Error("usage: node sounds/build.mjs <folder for the downloaded packs> [music]");

const db = x => 10 ** (x / 20);
const ffmpeg = (args, input) => execFileSync("ffmpeg", ["-v", "error", "-y", ...args], { input, maxBuffer: 1 << 30 });

function fetched(name) {
  const file = join(cache, name);
  mkdirSync(cache, { recursive: true });
  if (!existsSync(file)) execFileSync("curl", ["-sfL", "-o", file, SITE + name]);
  return file;
}
const folders = {};
function clipFile(source) {
  const [pack, clip] = source.split("/");
  if (!folders[pack]) {
    const dir = join(cache, pack);
    if (!existsSync(dir)) {
      mkdirSync(dir);
      execFileSync("unzip", ["-qo", "-j", fetched(packs[pack]), "-d", dir]);
    }
    folders[pack] = dir;
  }
  const file = readdirSync(folders[pack]).find(name => name.replace(/\.\w+$/, "") === clip);
  if (!file) throw new Error("no such clip: " + source);
  return join(folders[pack], file);
}
function decode(file, channels = 1) {
  const bytes = ffmpeg(["-i", file, "-ac", String(channels), "-ar", String(RATE), "-f", "f32le", "-"]);
  return new Float32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length - bytes.length % 4));
}

function biquad(x, [b0, b1, b2, a1, a2]) {
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return x.map(v => {
    const y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = v; y2 = y1; y1 = y;
    return y;
  });
}
function pass(kind, freq, q = Math.SQRT1_2, gain = 0) {
  const w = 2 * Math.PI * freq / RATE, c = Math.cos(w), alpha = Math.sin(w) / 2 / q;
  let b, a;
  if (kind === "low") b = [(1 - c) / 2, 1 - c, (1 - c) / 2], a = [1 + alpha, -2 * c, 1 - alpha];
  else if (kind === "high") b = [(1 + c) / 2, -1 - c, (1 + c) / 2], a = [1 + alpha, -2 * c, 1 - alpha];
  else {
    const A = 10 ** (gain / 40), s = 2 * Math.sqrt(A) * alpha;
    b = [A * (A + 1 + (A - 1) * c + s), -2 * A * (A - 1 + (A + 1) * c), A * (A + 1 + (A - 1) * c - s)];
    a = [A + 1 - (A - 1) * c + s, 2 * (A - 1 - (A + 1) * c), A + 1 - (A - 1) * c - s];
  }
  return [...b, a[1], a[2]].map(v => v / a[0]);
}
// The loudest 100 ms, in LUFS.
function loudness(x) {
  const y = biquad(biquad(x, pass("shelf", 1682, 0.71, 4)), pass("high", 38, 0.5));
  const size = Math.round(RATE / 10);
  let sum = 0, most = 0;
  for (let i = 0; i < y.length; i++) {
    sum += y[i] ** 2 - (i >= size ? y[i - size] ** 2 : 0);
    most = Math.max(most, sum);
  }
  return -0.691 + 10 * Math.log10(most / size);
}

const peakOf = x => x.reduce((most, v) => Math.max(most, Math.abs(v)), 0);
// Cuts the quiet ends off, and fades what is left out.
function trim(x) {
  const floor = peakOf(x) * 0.02;
  let from = x.findIndex(v => Math.abs(v) > floor), to = x.length;
  while (to > from && Math.abs(x[to - 1]) < floor) to--;
  from = Math.max(0, from - 30);
  const out = x.slice(from, Math.min(x.length, to + 400)), fade = Math.min(out.length / 4, 0.03 * RATE);
  return out.map((v, i) => v * Math.min(1, (i + 1) / 30, (out.length - i) / fade));
}
function layer([source, { g = 0, r = 1, at = 0, len, hp, lp } = {}]) {
  let x = trim(typeof source === "string" ? decode(clipFile(source)) : source);
  if (r !== 1) {
    const from = x;
    x = Float32Array.from({ length: Math.floor((from.length - 1) / r) }, (_, i) => {
      const k = Math.floor(i * r), part = i * r - k;
      return from[k] * (1 - part) + (from[k + 1] || 0) * part;
    });
  }
  if (len) {
    x = x.slice(0, len / 1000 * RATE);
    const fade = x.length * 0.4;
    x = x.map((v, i) => v * Math.min(1, (x.length - i) / fade));
  }
  if (hp) x = biquad(x, pass("high", hp));
  if (lp) x = biquad(x, pass("low", lp));
  const gain = db(g - loudness(x) + LOUDNESS);
  return { at: Math.round(at / 1000 * RATE), x: x.map(v => v * gain) };
}
function take(layers) {
  const parts = layers.map(layer);
  let x = new Float32Array(Math.max(...parts.map(p => p.at + p.x.length)));
  for (const part of parts) part.x.forEach((v, i) => { x[part.at + i] += v; });
  // Rumble no phone can play only eats headroom.
  x = trim(biquad(x, pass("high", 45)));
  // Loud enough with the peaks rounded off, not cut: a few rounds settle it.
  for (let round = 0; round < 6; round++) {
    const gain = db(LOUDNESS - loudness(x));
    x = x.map(v => {
      const y = Math.abs(v * gain), knee = PEAK * 0.7;
      return Math.sign(v) * (y < knee ? y : knee + (PEAK - knee) * Math.tanh((y - knee) / (PEAK - knee)));
    });
  }
  return x;
}

const wav = (x, channels) => ["-f", "f32le", "-ar", String(RATE), "-ac", String(channels), "-i", "-"];
const bytesOf = x => Buffer.from(x.buffer, x.byteOffset, x.byteLength);

const report = name => console.log(name, Math.round(statSync(join(root, "assets", name)).size / 1024) + " KB");

if (process.argv[3] !== "music") effects();

function effects() {
  const clips = {}, pieces = [];
  let time = LEAD;
  for (const [cue, takes] of Object.entries(cues)) {
    clips[cue] = takes.map(layers => {
      const x = take(layers), length = x.length / RATE;
      const place = [Number(time.toFixed(4)), Number(length.toFixed(4))];
      pieces.push([Math.round(time * RATE), x]);
      console.log(cue.padEnd(18), length.toFixed(2) + "s", loudness(x).toFixed(1) + " LUFS", "peak " + peakOf(x).toFixed(2));
      time += length + GAP;
      return place;
    });
  }
  const sprite = new Float32Array(Math.ceil((time + 0.1) * RATE));
  // Decoders disagree on how much silence an MP3 starts with; the game finds
  // this click and counts from there.
  sprite.fill(0.9, 0, 20);
  for (const [at, x] of pieces) sprite.set(x, at);
  ffmpeg([...wav(sprite, 1), "-c:a", "libmp3lame", "-b:a", "80k", "-map_metadata", "-1", join(root, "assets/gd-sfx.mp3")], bytesOf(sprite));

  writeFileSync(join(root, "src/sound-clips.js"), `// Written by sounds/build.mjs. Seconds from the marker click in gd-sfx.mp3 to
// each take, and how long it lasts.
export const CLIPS = ${JSON.stringify(clips, null, 1).replace(/\[\s+([\d.]+),\s+([\d.]+)\s+\]/g, "[$1, $2]")};
`);
  report("gd-sfx.mp3");
}

// A loop starts and ends with a bit of its own other end, so the seam falls
// where the encoder left the samples alone.
function musicLoop(name, source) {
  const file = fetched(source), left = decode(file, 2), wrap = Math.round(MUSIC_WRAP * RATE) * 2;
  const measured = execFileSync("sh", ["-c", 'ffmpeg -nostats -i "$0" -af ebur128 -f null - 2>&1 | grep " I:" | tail -1', file]).toString();
  const gain = db(MUSIC_LOUDNESS - Number(measured.match(/-?[\d.]+/)[0]));
  const loop = new Float32Array(left.length + 2 * wrap);
  loop.set(left.subarray(left.length - wrap), 0);
  loop.set(left, wrap);
  loop.set(left.subarray(0, wrap), wrap + left.length);
  for (let i = 0; i < loop.length; i++) loop[i] *= gain;
  const out = `gd-music-${name}.mp3`;
  ffmpeg([...wav(loop, 2), "-c:a", "libmp3lame", "-b:a", "112k", "-map_metadata", "-1", join(root, "assets", out)], bytesOf(loop));
  report(out);
  return { file: out, loop: [MUSIC_WRAP, Number((MUSIC_WRAP + left.length / 2 / RATE).toFixed(5))] };
}
const tracks = Object.entries(music).map(([name, source]) => `  ${name}: ${JSON.stringify(musicLoop(name, source))},\n`);
writeFileSync(join(root, "src/music-tracks.js"), `// Written by sounds/build.mjs. The music, and where each track loops, in seconds.
export const MUSIC = {
${tracks.join("")}};
`);
