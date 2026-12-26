// The forest round the board, from the same kit as the creatures: conifers,
// ferns, dead wood and mossy stone in one cool green, and what stands at the
// two ends of the board: torches by the cave, the gate, well and hay of the village.
import { BufferAttribute, BufferGeometry, Color, Euler, Group, Matrix4, Mesh, Quaternion, Vector3 } from "../vendor/three/three.module.js";
import { Kit, unitMaterial, METAL, GLOW } from "./kit.js";
import { round } from "./towers-stone.js";

const TAU = Math.PI * 2, DEG = 180 / Math.PI, FLOOR = -.32;
const mix = (a, b, t) => new Color(a).lerp(new Color(b), t).getHex();
const WOOD = 0x6b4a2e, WOODTIP = 0x9a7147, DARK = 0x3d2a1c, BONE = 0xe6d9b8, IRON = 0x59606b, ROPE = 0xb79a66;
const MOSS = 0x4f7434, MOSSTIP = 0x86a84f;

export function group(name, ...children) {
  const g = new Group();
  g.name = name;
  return g.add(...children);
}
// A beast's skull facing +z; tilt tips it back towards a camera above.
export function skull(k, at, r, o = {}) {
  const from = k.parts.length;
  k.ball(BONE, [0, .08, -.12], [.98, .86, 1.02], { rough: .08, tip: 0xfff6dc, detail: r > .3 ? 1 : 0 });
  if (r > .3) {
    k.box(BONE, [0, -.3, .78], [.86, .5, .95], { top: [.74, .86], chamfer: .12, tip: 0xfff6dc });
    k.box(0xf6ecd0, [0, .24, .72], [1.32, .24, .4], { chamfer: .09, top: [.86, .8], tip: 0xfffbea });
    k.tube(0xfff6dc, [[0, .9, -.5], [0, .98, .1], [0, .5, .8], [0, .02, 1.22]], [.05, .12, .13, .07], { n: 5 });
    k.both(s => {
      k.ball(0x241018, [s * .46, .02, .78], [.29, .25, .26], { jitter: 0 }); k.ball(o.eyes ?? 0x241018, [s * .46, .03, .92], [.18, .15, .17], { mat: GLOW, jitter: 0, tip: 0xffd070 });
      k.ball(0x241018, [s * .15, -.12, 1.24], [.07, .1, .06], { detail: 0, jitter: 0 });
      k.ball(BONE, [s * .7, -.2, .5], [.26, .22, .4], { rough: .15 });
      for (const [x, z, h] of [[.12, 1.22, .24], [.3, 1.16, .5], [.42, .9, .26], [.45, .68, .22]]) k.spike(0xfffbea, [s * x, -.48, z], [s * x * 1.05, -.5 - h, z + .1], .085, { n: 4 });
      k.tube(o.eyes ?? BONE, [[s * .08, .8, .42], [s * .2, .62, .62], [s * .1, .5, .76]], [.02, .04, .015], { n: 4, mat: GLOW, jitter: 0 });
    });
  } else {
    k.box(BONE, [0, -.6, .5], [1, .6, .8], { chamfer: .1, tip: 0xfff6dc });
    k.both(s => k.ball(0x241018, [s * .42, -.02, .72], [.3, .28, .3], { detail: 0, jitter: 0 }));
  }
  k.placed(from, at, [o.tilt || 0, o.turn || 0, o.roll || 0], r);
}
// A tier of a fir, seen from above as a ragged star.
export function skirt(k, color, tip, y, r, h, n, at = [0, 0], under = true) {
  const p = [[at[0], y + h, at[1]], [at[0], y + .1, at[1]]], f = [], turn = k.random() * TAU;
  for (let i = 0; i < n * 2; i++) { const a = turn + i / (n * 2) * TAU, R = r * (i % 2 ? .66 : .92 + k.random() * .2); p.push([at[0] + Math.sin(a) * R, y + (i % 2 ? .06 : -.08), at[1] + Math.cos(a) * R]); }
  for (let i = 0; i < n * 2; i++) { const a = 2 + i, b = 2 + (i + 1) % (n * 2); f.push([0, a, b]); if (under) f.push([1, b, a]); }
  return k.add(color, p, f, { tip, jitter: .16 });
}
// A crown of leaves: big soft shapes, and small ones on top that catch the sun.
function crown(k, blobs, colors, clumps, size = .2) {
  const [dark, mid, light] = colors;
  blobs.forEach(([x, y, z, r], i) => k.ball(i < blobs.length / 2 ? dark : mix(dark, mid, .6), [x, y, z], [r, r * .84, r], { rough: .3, tip: i < blobs.length / 2 ? mid : mix(mid, light, .5), jitter: .1 }));
  for (let i = 0; i < clumps; i++) {
    const [x, y, z, r] = blobs[i % blobs.length], a = k.random() * TAU, up = .25 + k.random() * .7, out = Math.sqrt(1 - up * up), s = size * (.7 + k.random() * .7);
    k.ball(mix(mid, light, k.random()), [x + Math.sin(a) * out * r * .95, y + up * r * .84, z + Math.cos(a) * out * r * .95], [s, s * .6, s], { detail: 0, rough: .5, rot: [0, k.random() * 90, 0], tip: light, jitter: .14 });
  }
}
export function trunk(k, h, r, color = 0x5a3f2b, tip = 0x8c6844) {
  k.tube(color, [[0, -.1, 0], [.02, h * .3, .01], [-.03, h, 0]], [r * 1.5, r, r * .75], { n: 7, tip });
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + .5; k.spike(color, [Math.sin(a) * r * .6, .14, Math.cos(a) * r * .6], [Math.sin(a) * r * 3, -.06, Math.cos(a) * r * 3], r * .55, { n: 4, tip }); }
}
const tufts = (k, n, r, h, w, color, tip) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + k.random() * .5, R = r * (.3 + k.random() * .4), L = h * (.7 + k.random() * .5); k.spike(color, [Math.sin(a) * R * .4, -.05, Math.cos(a) * R * .4], [Math.sin(a) * (R + r * .8), L, Math.cos(a) * (R + r * .8)], w, { n: 3, tip }); } };
const boulder = () => {
  const k = new Kit(), dark = 0x68665e, light = 0xa09c8c; k.seed = 13;
  k.ball(dark, [0, .24, 0], [.6, .52, .5], { rough: .34, tip: light, jitter: .1 }); k.ball(0x5d5b54, [.46, .1, .22], [.3, .28, .28], { rough: .36, tip: light, jitter: .1 }); k.ball(dark, [-.4, .06, .34], [.22, .2, .2], { rough: .36, tip: light });
  k.ball(MOSS, [-.06, .67, -.04], [.36, .1, .3], { rough: .42, tip: MOSSTIP }); k.ball(MOSS, [.48, .34, .2], [.17, .06, .15], { rough: .4, tip: MOSSTIP, detail: 0 });
  return k;
};

// What is scattered in numbers: one draw call each.
export const PLANTS = {
  "tree-pine"() {
    const k = new Kit(); k.seed = 3;
    trunk(k, .8, .14, 0x4a3324, 0x7a5a3e);
    for (let i = 0; i < 6; i++) { const t = i / 6; skirt(k, i % 2 ? 0x24503a : 0x1d4434, i % 2 ? 0x4f8455 : 0x3e744c, .42 + t * 2.05, 1.02 - t * .78, .8 - t * .22, 8 - (i >> 1)); }
    return k;
  },
  // Old and tall, with a bare foot: the woods proper.
  "tree-fir"() {
    const k = new Kit(); k.seed = 21;
    trunk(k, 1.4, .15, 0x3f2d23, 0x6b4f3c);
    for (let i = 0; i < 7; i++) { const t = i / 7; skirt(k, i % 2 ? 0x1f4438 : 0x183a30, i % 2 ? 0x417055 : 0x35634c, .9 + t * 2.5, (1.05 - t * .82) * (.9 + k.random() * .2), .84 - t * .24, 9 - (i >> 1), [(k.random() - .5) * .07, (k.random() - .5) * .07]); }
    return k;
  },
  // The same tree with half the work in it, for the hundreds further out.
  "tree-far"() {
    const k = new Kit(); k.seed = 27;
    for (let i = 0; i < 4; i++) { const t = i / 4; skirt(k, i % 2 ? 0x1f4438 : 0x183a30, i % 2 ? 0x3f6d54 : 0x33604a, .7 + t * 2.5, 1.06 - t * .82, 1.05 - t * .2, 7 - (i >> 1), [0, 0], false); }
    return k;
  },
  stump() {
    const k = new Kit(); k.seed = 19;
    trunk(k, .42, .24, 0x4a3526, 0x7a5c42);
    k.loft(0xa88055, [[.4, .185], [.43, .175]], { n: 9, tip: 0xc79c66 }); k.loft(0x8a6440, [[.432, .1], [.436, .09]], { n: 8, tip: 0x8a6440 });
    k.ball(MOSS, [-.15, .36, .1], [.15, .07, .13], { rough: .4, tip: MOSSTIP, detail: 0 }); k.ball(MOSS, [.2, .06, .22], [.2, .08, .16], { rough: .4, tip: MOSSTIP, detail: 0 });
    return k;
  },
  log() {
    const k = new Kit(); k.seed = 23;
    k.tube(0x4d3727, [[-1, .16, 0], [-.2, .19, .05], [1, .15, -.03]], [.21, .2, .16], { n: 9, tip: 0x7c5f45, jitter: .12 });
    k.ball(0xa88055, [-1, .16, 0], [.03, .17, .17], { jitter: .05, tip: 0xc79c66 }); k.ball(0xa88055, [1, .15, -.03], [.03, .13, .13], { jitter: .05, tip: 0xc79c66 });
    k.spike(0x4d3727, [.35, .25, .05], [.55, .6, .2], .06, { n: 5, tip: 0x7c5f45 }); k.spike(0x4d3727, [-.4, .2, .1], [-.55, .32, .5], .055, { n: 5, tip: 0x7c5f45 });
    for (const [x, z, r] of [[-.6, .02, .26], [-.1, .06, .2], [.62, -.02, .22]]) k.ball(MOSS, [x, .33, z], [r, .07, .15], { rough: .42, tip: MOSSTIP, detail: 0 });
    return k;
  },
  bush() {
    const k = new Kit(); k.seed = 11;
    crown(k, [[0, .2, 0, .42], [.34, .14, .14, .3], [-.3, .15, -.12, .32], [.02, .14, -.32, .28]], [0x2d5630, 0x45733a, 0x7fa24c], 8, .15);
    return k;
  },
  fern() {
    const k = new Kit(); k.seed = 9;
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + k.random() * .3, L = .4 + k.random() * .16, x = Math.sin(a), z = Math.cos(a); k.tube(i % 2 ? 0x37693a : 0x457a3e, [[x * .03, 0, z * .03], [x * L * .55, .27, z * L * .55], [x * L, .12, z * L]], [.02, .035, 0], { n: 4, wide: 2.6, tip: 0x86ac54 }); }
    return k;
  },
  tuft() { const k = new Kit(); k.seed = 15; tufts(k, 8, .13, .27, .05, 0x4d7c3a, 0x92b45a); return k; },
  mushrooms() {
    const k = new Kit(); k.seed = 33;
    for (const [x, z, s] of [[0, 0, 1], [.25, .1, .66], [-.17, .2, .55], [.08, -.24, .42]]) {
      k.loft(0xeadfc6, [[-.05, .06 * s], [.2 * s, .05 * s]], { at: [x, 0, z], n: 6 });
      k.loft(0x8a5634, [[.16 * s, .14 * s], [.19 * s, .2 * s], [.28 * s, .15 * s], [.34 * s, .03 * s]], { at: [x, 0, z], n: 8, tip: 0xb98455 });
      if (s > .6) for (let i = 0; i < 4; i++) { const a = i * 1.7 + x; k.ball(0xfff6e6, [x + Math.sin(a) * .11 * s, .295 * s, z + Math.cos(a) * .11 * s], [.032 * s, .02 * s, .032 * s], { detail: 0 }); }
    }
    return k;
  },
  "rock-moss": boulder,
  pebbles() {
    const k = new Kit(); k.seed = 43;
    for (const [x, z, r] of [[0, 0, .15], [.22, .07, .09], [-.14, .16, .08], [.08, -.18, .06]]) k.ball(0x6f6c62, [x, r * .3, z], [r, r * .7, r * .9], { rough: .36, tip: 0xa39e8e, detail: r > .1 ? 1 : 0 });
    return k;
  }
};
export const SWAYS = new Set(["tree-pine", "tree-fir", "bush", "fern", "tuft"]);
export const CASTS = new Set(["tree-pine", "tree-fir", "rock-moss", "bush", "stump", "log"]);

// What stands there once, with [x, z, turn, size]. All of it becomes one mesh.
// A pitch torch on a stake, wedged upright with stones.
function torch(k) {
  k.tube(DARK, [[0, -.1, 0], [.03, .6, .02], [0, 1.2, 0]], [.075, .06, .065], { n: 6, tip: WOODTIP });
  for (const [a, r] of [[.4, .15], [2.4, .17], [4.5, .14]]) k.ball(0x5d5b54, [Math.sin(a) * .15, .04, Math.cos(a) * .15], [r, r * .8, r], { rough: .34, tip: 0xa09c8c, detail: 0 });
  for (const y of [1, 1.1]) k.loft(ROPE, [[y, .09], [y + .06, .09]], { n: 7, tip: 0xe0c791 });
  k.loft(IRON, [[1.14, .08], [1.24, .17], [1.36, .2], [1.37, .15]], { n: 8, mat: METAL, tip: 0x98a0ad });
  for (let i = 0; i < 6; i++) { const a = i * 2.4, r = .03 + i * .02; k.ball(i % 2 ? 0xff6a1c : 0xffb23c, [Math.sin(a) * r, 1.4, Math.cos(a) * r], .07, { detail: 0, mat: GLOW, jitter: 0 }); }
}
// A lantern on a crooked pole, under a cap of hide.
function lamp(k) {
  k.loft(WOOD, [[-.1, .2], [.06, .17], [.16, .1]], { n: 7, tip: MOSSTIP });
  k.tube(WOOD, [[0, 0, 0], [.05, .5, 0], [-.02, 1.1, 0], [0, 1.24, 0]], [.075, .06, .055, .05], { n: 6, tip: WOODTIP });
  for (const y of [.62, .69]) k.loft(ROPE, [[y, .08], [y + .05, .08]], { at: [.03, 0, 0], n: 7, tip: 0xe0c791 });
  k.loft(WOOD, [[1.18, .06], [1.23, .17], [1.27, .17]], { n: 7, tip: WOODTIP });
  k.loft(0xffd98a, [[1.25, .11], [1.45, .13]], { n: 6, mat: GLOW, jitter: 0 });
  k.loft(0x8a5128, [[1.42, .25], [1.47, .23], [1.6, .12], [1.72, .02]], { n: 7, tip: 0xc99058, jitter: .1 }); k.spike(BONE, [0, 1.66, 0], [.03, 1.86, 0], .035, { n: 5, tip: 0xfff4d8 });
}
// A fence of pointed logs, with moss at its foot.
function fence(k) {
  for (let i = 0; i < 11; i++) { const x = -1.4 + i * .28, h = .62 + k.random() * .16, r = .125 + k.random() * .02, z = (k.random() - .5) * .05; k.loft(i % 2 ? WOOD : 0x7d5733, [[-.15, r], [h, r * .94]], { at: [x, 0, z], n: 7, tip: i % 3 ? WOODTIP : 0xb58a55, jitter: .1 }); k.loft(0xe0bd84, [[h, r * .94], [h + .24, .012]], { at: [x, 0, z], n: 7, tip: 0xf3dcae }); }
  for (const z of [.15, -.15]) k.tube(WOOD, [[-1.5, .4, z], [1.5, .44, z]], .05, { n: 5, tip: WOODTIP });
  for (const x of [-1.12, 0, 1.12]) k.box(ROPE, [x, .42, 0], [.1, .14, .44], { chamfer: .03, tip: 0xe0c791 });
  for (const s of [1, -1]) for (let i = 0; i < 5; i++) { const x = -1.2 + i * .6 + (k.random() - .5) * .3; k.ball(MOSS, [x, .02, s * .26], [.2 + k.random() * .08, .1, .14], { rough: .35, tip: MOSSTIP, detail: 0 }); }
}
// The way into the village: two lamp posts, and pickets from there to the kerb.
function gate(k) {
  k.both(s => {
    for (let i = 0; i < 4; i++) { const h = .5 + k.random() * .12; k.loft(i % 2 ? WOOD : 0x7d5733, [[-.1, .1], [h, .09], [h + .18, .01]], { at: [s * (1.5 + i * .21), 0, 0], n: 6, tip: WOODTIP, jitter: .1 }); }
    k.tube(DARK, [[s * 1.35, .36, .08], [s * 2.25, .34, .08]], .045, { n: 5, tip: WOODTIP });
  });
}
function well(k) {
  round(9, .4, (x, z, a, i) => k.box(i % 2 ? 0x6a675f : 0x5a5750, [x, .18, z], [.3, .42, .2], { rot: [0, a * DEG, 0], chamfer: .05, tip: 0xa8a494, jitter: .12 }));
  k.loft(0x17303a, [[.18, .36], [.22, .36]], { n: 10, tip: 0x2f6470 });
  k.both(s => k.tube(WOOD, [[s * .42, 0, 0], [s * .42, 1.05, 0]], [.055, .05], { n: 5, tip: WOODTIP }));
  for (const s of [-1, 1]) k.box(0x9c7436, [0, 1.12, s * .16], [1.1, .07, .42], { rot: [s * 32, 0, 0], chamfer: .02, tip: 0xd9b468 });
  k.tube(DARK, [[-.42, .84, 0], [.42, .84, 0]], .04, { n: 5, tip: WOODTIP }); k.tube(ROPE, [[.08, .84, 0], [.08, .5, 0]], .02, { n: 4 }); k.loft(WOOD, [[.4, .08], [.54, .1]], { at: [.08, 0, 0], n: 7, tip: WOODTIP });
}
function hay(k) {
  k.loft(0xb58b46, [[-.05, .42], [.2, .44], [.42, .3], [.6, .06]], { n: 9, tip: 0xe3c270, jitter: .14 });
  k.loft(0xb58b46, [[-.05, .24], [.14, .25], [.28, .06]], { at: [.52, 0, .14], n: 8, tip: 0xe3c270, jitter: .14 });
}
const LANDMARKS = [
  [torch, -2.05, -8.05], [torch, 2.05, -8.05],
  [gate, 0, 7.95], [lamp, -1.3, 7.98, 0, .85], [lamp, 1.3, 7.98, 0, .85], [well, 1.65, 9.45], [hay, -1.75, 9.5, 20], [fence, -3.9, 10, 3], [fence, 3.9, 10, -3]
];
// Where fire burns, for the sparks in surroundings.js.
export const FIRES = [[-2.05, 1.08, -8.05, .8], [2.05, 1.08, -8.05, .8], [-5.75, 1.0, -7.75, .75], [5.75, 1.0, -7.75, .75]];

// Joins finished pieces into one mesh: [geometry, x, y, z, turn, size].
function join(pieces) {
  const total = pieces.reduce((n, [g]) => n + g.attributes.position.count, 0), out = new BufferGeometry();
  const sizes = { position: 3, normal: 3, color: 4 }, data = Object.fromEntries(Object.entries(sizes).map(([name, size]) => [name, new Float32Array(total * size)]));
  let at = 0;
  for (const [g, x, y, z, turn = 0, size = 1] of pieces) {
    g.applyMatrix4(new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(0, turn / DEG, 0)), new Vector3(size, size, size)));
    for (const name in sizes) if (g.attributes[name]) data[name].set(g.attributes[name].array, at * sizes[name]);
    at += g.attributes.position.count;
  }
  for (const name in sizes) out.setAttribute(name, new BufferAttribute(data[name], sizes[name]));
  return out;
}
// The ground they, the cave and the village stand on, as [x0, z0, x1, z1], for what grows between them.
export const taken = [[-3.6, -10.6, 3.6, -8.1], [-1.9, -8.2, 1.9, -7.7], [-6.1, 7.9, 6.1, 10.6]];
function landmarks() {
  return join(LANDMARKS.map(([build, x, z, turn = 0, size = 1], i) => {
    const k = new Kit(), sin = Math.sin(turn / DEG) * size, cos = Math.cos(turn / DEG) * size;
    k.seed = 101 + i * 7;
    build(k);
    const xs = [], zs = [];
    for (const part of k.parts) for (const p of part.p) xs.push(x + p.x * cos + p.z * sin), zs.push(z + p.z * cos - p.x * sin);
    taken.push([Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]);
    return [k.still(), x, FLOOR, z, turn, size];
  }));
}
// The kerb round the board: mossy field stone, smoked dark by the torches at the cave.
function kerb() {
  const k = new Kit();
  k.seed = 57;
  const tone = (z, c) => { const t = (z + 7.7) / 15.4; return t < .42 ? mix(c[0], c[1], t / .42) : mix(c[1], c[2], Math.max(0, (t - .55) / .45)); };
  const LOW = [0x443e37, 0x6f6a5c, 0x68665a], HIGH = [0x7d7365, 0xaea58c, 0xa8a48c];
  const block = (x, z, turn, L) => {
    const h = .38 + k.random() * .13, low = tone(z, LOW), high = tone(z, HIGH);
    k.box(k.random() < .3 ? mix(low, high, .25) : low, [x + (k.random() - .5) * .04, .06 + h * .1, z + (k.random() - .5) * .04], [L * (.94 + k.random() * .05), h, .38 + k.random() * .06], { rot: [0, turn + (k.random() - .5) * 6, (k.random() - .5) * 3], chamfer: .06, tip: high, jitter: .1 });
    if (k.random() < (z > 3 ? .4 : .2) && z > -6) { const o = (k.random() - .5) * L * .5; k.ball(MOSS, [x + (turn ? 0 : o), .1 + h * .6, z + (turn ? o : 0)], [turn ? .15 : .24, .05, turn ? .24 : .15], { rough: .4, tip: MOSSTIP, detail: 0 }); }
  };
  for (const s of [-1, 1]) {
    for (let i = 0; i < 17; i++) block(s * 5.72, -7.2 + i * .9, 90, .9);
    for (const z of [-7.72, 7.72]) for (let i = 0; i < 4; i++) block(s * (1.95 + (z < 0 ? .15 : .55) + i * (z < 0 ? .92 : .84)), z, 0, z < 0 ? .92 : .84);
    // Corner posts: fire bowls towards the cave, lamps towards the village.
    k.loft(0x3f3a35, [[-.4, .5], [-.1, .44], [.55, .36], [.7, .42], [.78, .4]], { at: [s * 5.75, 0, -7.75], n: 7, tip: 0x857c6e, jitter: .12 });
    k.loft(IRON, [[.74, .2], [.9, .33], [.97, .33], [.97, .25]], { at: [s * 5.75, 0, -7.75], n: 8, mat: METAL, tip: 0x98a0ad });
    for (let i = 0; i < 6; i++) k.ball(i % 2 ? 0xff6a1c : 0xffb23c, [s * 5.75 + Math.sin(i * 2.4) * .14, 1, -7.75 + Math.cos(i * 2.4) * .14], .085, { detail: 0, mat: GLOW, jitter: 0 });
    for (const a of [.6, 2.2, 3.8, 5.4]) k.spike(BONE, [s * 5.75 + Math.sin(a) * .36, .6, -7.75 + Math.cos(a) * .36], [s * 5.75 + Math.sin(a) * .62, 1.05, -7.75 + Math.cos(a) * .62], .075, { n: 5, tip: 0xfff4d8 });
    k.loft(WOOD, [[-.4, .5], [-.1, .43], [.7, .39]], { at: [s * 5.75, 0, 7.75], n: 10, tip: WOODTIP, jitter: .12 }); k.loft(0xe0bd84, [[.7, .35], [.73, .35]], { at: [s * 5.75, 0, 7.75], n: 10, tip: 0xf0d8a4 });
    for (const y of [.2, .28, .5]) k.loft(ROPE, [[y, .44], [y + .06, .44]], { at: [s * 5.75, 0, 7.75], n: 10, tip: 0xe0c791 });
    k.loft(0xffd98a, [[.73, .15], [1.02, .17]], { at: [s * 5.75, 0, 7.75], n: 6, mat: GLOW, jitter: 0 }); k.loft(0x8a5128, [[1, .3], [1.05, .28], [1.2, .14], [1.34, .02]], { at: [s * 5.75, 0, 7.75], n: 7, tip: 0xc99058, jitter: .1 });
  }
  return k.still(false);
}

export function scenery() {
  const root = new Group(), put = (name, geometry) => { const mesh = new Mesh(geometry, unitMaterial()); mesh.name = name; root.add(mesh); };
  for (const [name, build] of Object.entries(PLANTS)) put(name, build().still());
  put("landmarks", landmarks()); put("kerb", kerb());
  return { root, clips: [], skinned: false };
}
