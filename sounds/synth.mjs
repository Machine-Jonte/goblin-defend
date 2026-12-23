// Small sounds drawn in code, for what the CC0 packs do not have. Each returns
// its samples at RATE, always the same ones: the noise is seeded.
export const RATE = 44100;
const noise = seed => {
  let s = seed * 7919 + 1;
  return () => (s = s * 48271 % 2147483647) / 1073741824 - 1;
};
const draw = (seconds, at) => Float32Array.from({ length: Math.round(seconds * RATE) }, (_, i) => at(i / RATE, i));

// Two-pole band-pass whose centre may move with time.
function band(input, centre, q) {
  let low = 0, mid = 0;
  return input.map((x, i) => {
    const f = 2 * Math.sin(Math.PI * Math.max(40, Math.min(centre(i / RATE), 7000)) / RATE);
    low += f * mid;
    mid += f * (x - low - mid / q);
    return mid;
  });
}

// A bowstring: a plucked string that dies at once.
export function twang(freq, seconds, seed) {
  const random = noise(seed), size = Math.round(RATE / freq);
  const string = Float32Array.from({ length: size }, random);
  let i = 0;
  return draw(seconds, t => {
    const next = (i + 1) % size, value = string[i];
    string[i] = 0.491 * (string[i] + string[next]);
    i = next;
    return value * Math.exp(-t * 14);
  });
}

// Air: something thrown past.
export function whoosh(freq, seconds, seed) {
  const air = band(draw(seconds, noise(seed)), t => freq * (1.35 - 0.7 * t / seconds), 1.6);
  return air.map((x, i) => x * Math.sin(Math.PI * (i / air.length) ** 0.6) ** 2);
}

// Lightning: noise torn into crackles over a falling buzz.
export function zap(seconds, seed) {
  const random = noise(seed);
  let gate = 1, phase = 0;
  const raw = draw(seconds, (t, i) => {
    if (i % 90 === 0) gate = random() > -0.1 - t ? 1 : 0.08;
    phase += (190 - 260 * t) / RATE;
    return gate * (random() * 0.7 + (phase % 1 - 0.5) * 0.9) * Math.exp(-t * 13);
  });
  return band(raw, t => 3400 - 5000 * t, 0.9);
}

// A skin drum, or the weight under an impact.
export function thud(from, to, seconds) {
  let phase = 0;
  return draw(seconds, t => {
    phase += (to + (from - to) * Math.exp(-t * 22)) / RATE;
    const x = Math.sin(2 * Math.PI * phase) + 0.25 * Math.sin(4 * Math.PI * phase);
    return x * Math.min(1, t * 700) * Math.exp(-t * 5 / seconds);
  });
}

// Struck crystal.
export function chime(freqs, seconds) {
  return draw(seconds, t => {
    let x = 0;
    for (const [i, f] of freqs.entries()) {
      x += Math.sin(2 * Math.PI * f * t) / (i + 1) + 0.25 * Math.sin(2 * Math.PI * f * 2.76 * t) * Math.exp(-t * 30);
    }
    return x * Math.min(1, t * 400) * Math.exp(-t * 6 / seconds);
  });
}

// A war horn. Notes are [Hz, start, seconds]; the tone opens up as it is blown.
export function horn(notes, bright = 1500) {
  const tail = 0.25, end = Math.max(...notes.map(([, start, seconds]) => start + seconds));
  const out = new Float32Array(Math.round((end + tail) * RATE));
  for (const [freq, start, seconds] of notes) for (const cents of [-6, 5]) {
    const f0 = freq * 2 ** (cents / 1200), first = Math.round(start * RATE);
    let phase = 0;
    for (let i = 0; i < (seconds + tail) * RATE && first + i < out.length; i++) {
      const t = i / RATE;
      const blown = Math.min(1, t / 0.05) * (t > seconds ? Math.exp(-(t - seconds) * 16) : 1);
      const vibrato = 0.004 * Math.min(1, t) * Math.sin(2 * Math.PI * 5 * t);
      phase += f0 * (1 - 0.03 * Math.exp(-t * 35) + vibrato) / RATE;
      let x = 0;
      for (let h = 1; h < 20 && h * f0 < 5000; h++) {
        x += Math.sin(2 * Math.PI * h * phase) / h / (1 + (h * f0 / (bright * (0.35 + 0.65 * blown))) ** 3);
      }
      out[first + i] += x * blown * (0.8 + 0.2 * Math.exp(-t * 6));
    }
  }
  return out;
}
