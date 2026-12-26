// The forest round the board, from the same kit as the creatures: pines, oaks,
// ferns and mossy stone in one muted green, and only what belongs to the two
// gates standing in it: a stake wall and fire bowls north, a log path and fences south.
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
function skirt(k, color, tip, y, r, h, n, at = [0, 0]) {
  const p = [[at[0], y + h, at[1]], [at[0], y + .1, at[1]]], f = [], turn = k.random() * TAU;
  for (let i = 0; i < n * 2; i++) { const a = turn + i / (n * 2) * TAU, R = r * (i % 2 ? .66 : .92 + k.random() * .2); p.push([at[0] + Math.sin(a) * R, y + (i % 2 ? .06 : -.08), at[1] + Math.cos(a) * R]); }
  for (let i = 0; i < n * 2; i++) { const a = 2 + i, b = 2 + (i + 1) % (n * 2); f.push([0, a, b], [1, b, a]); }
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
function trunk(k, h, r, color = 0x5a3f2b, tip = 0x8c6844) {
  k.tube(color, [[0, -.1, 0], [.02, h * .3, .01], [-.03, h, 0]], [r * 1.5, r, r * .75], { n: 7, tip });
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + .5; k.spike(color, [Math.sin(a) * r * .6, .14, Math.cos(a) * r * .6], [Math.sin(a) * r * 3, -.06, Math.cos(a) * r * 3], r * .55, { n: 4, tip }); }
}
const leafy = (colors, seed) => () => {
  const k = new Kit(); k.seed = seed;
  trunk(k, 1.25, .16);
  k.both(s => k.tube(0x5a3f2b, [[0, .75, 0], [s * .42, 1.25, s * .16]], [.09, .05], { n: 5 }));
  crown(k, [[0, 1.42, 0, .74], [.56, 1.3, .24, .5], [-.5, 1.36, -.26, .54], [.16, 1.36, -.56, .48], [-.28, 1.32, .52, .5], [.1, 1.9, .02, .56]], colors, 26);
  return k;
};
const tufts = (k, n, r, h, w, color, tip) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + k.random() * .5, R = r * (.3 + k.random() * .4), L = h * (.7 + k.random() * .5); k.spike(color, [Math.sin(a) * R * .4, -.05, Math.cos(a) * R * .4], [Math.sin(a) * (R + r * .8), L, Math.cos(a) * (R + r * .8)], w, { n: 3, tip }); } };
const boulder = () => {
  const k = new Kit(), dark = 0x68665e, light = 0xa09c8c; k.seed = 13;
  k.ball(dark, [0, .24, 0], [.6, .52, .5], { rough: .34, tip: light, jitter: .1 }); k.ball(0x5d5b54, [.46, .1, .22], [.3, .28, .28], { rough: .36, tip: light, jitter: .1 }); k.ball(dark, [-.4, .06, .34], [.22, .2, .2], { rough: .36, tip: light });
  k.ball(MOSS, [-.06, .67, -.04], [.36, .1, .3], { rough: .42, tip: MOSSTIP }); k.ball(MOSS, [.48, .34, .2], [.17, .06, .15], { rough: .4, tip: MOSSTIP, detail: 0 });
  return k;
};

// What is scattered in numbers: one draw call each.
export const PLANTS = {
  "tree-oak": leafy([0x294f2b, 0x426f35, 0x7a9f4a], 5),
  "tree-olive": leafy([0x3b4f27, 0x5d7434, 0x95a352], 17),
  "tree-pine"() {
    const k = new Kit(); k.seed = 3;
    trunk(k, .8, .14, 0x4a3324, 0x7a5a3e);
    for (let i = 0; i < 6; i++) { const t = i / 6; skirt(k, i % 2 ? 0x24503a : 0x1d4434, i % 2 ? 0x4f8455 : 0x3e744c, .42 + t * 2.05, 1.02 - t * .78, .8 - t * .22, 8 - (i >> 1)); }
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
export const SWAYS = new Set(["tree-oak", "tree-olive", "tree-pine", "bush", "fern", "tuft"]);
export const CASTS = new Set(["tree-oak", "tree-olive", "tree-pine", "rock-moss", "bush"]);

// What stands there once, with [x, z, turn, size]. All of it becomes one mesh.
function brazier(k) {
  k.both(s => k.tube(DARK, [[s * .26, -.05, .2], [s * .05, .62, 0]], [.045, .035], { n: 4, tip: IRON })); k.tube(DARK, [[0, -.05, -.3], [0, .62, 0]], [.045, .035], { n: 4, tip: IRON });
  k.loft(IRON, [[.5, .1], [.62, .27], [.78, .33], [.8, .27]], { n: 8, mat: METAL, tip: 0x98a0ad });
  round(6, .3, (x, z, a) => k.spike(IRON, [x, .74, z], [x * 1.35, .96, z * 1.35], .035, { n: 3, mat: METAL }));
  for (let i = 0; i < 7; i++) { const a = i * 2.4, r = .06 + i * .024; k.ball(i % 2 ? 0xff6a1c : 0xffb23c, [Math.sin(a) * r, .82, Math.cos(a) * r], .08, { detail: 0, mat: GLOW, jitter: 0 }); }
}
function palisade(k) {
  for (let i = 0; i < 9; i++) {
    const x = -1.6 + i * .4, h = .95 + k.random() * .5, l = (k.random() - .5) * .14, z = (k.random() - .5) * .1;
    k.tube(i % 3 ? WOOD : 0x54392a, [[x, -.1, z], [x + l, h - .28, z]], [.2, .175], { n: 7, tip: WOODTIP, jitter: .12 }); k.loft(0xc79c66, [[h - .3, .175], [h - .1, .1], [h + .06, .012]], { at: [x + l, 0, z], n: 6, tip: 0xe9c792 });
  }
  k.tube(DARK, [[-1.8, .55, .19], [1.8, .6, .19]], .07, { n: 5, tip: WOOD });
  for (const x of [-1.2, 0, 1.2]) k.ring(ROPE, [x, .57, .15], .13, .03, { rot: [0, 90, 0], n: 7, m: 4 });
  k.spike(WOOD, [-1.1, .1, .5], [-1.1, .75, 1.05], .08, { n: 5, tip: 0xe9c792 }); k.spike(WOOD, [1.1, .1, .5], [1.1, .75, 1.05], .08, { n: 5, tip: 0xe9c792 }); k.spike(WOOD, [0, .1, .5], [.1, .75, 1.05], .08, { n: 5, tip: 0xe9c792 });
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
// Logs laid down behind the blue portal, and fire in the cracks round the skull gate.
function path(k) {
  for (let r = 0; r < 7; r++) k.box(r % 2 ? WOOD : 0x7d5733, [(k.random() - .5) * .16, -.03, r * .43], [2.25 + k.random() * .2, .12, .33], { chamfer: .06, rot: [0, (k.random() - .5) * 5, 0], tip: r % 3 ? WOODTIP : 0xb58a55, jitter: .12 });
  k.both(s => { for (let i = 0; i < 7; i++) { k.ball(i % 3 ? 0x6f6c62 : MOSS, [s * 1.36, .02, i * .43], [.14, .13, .2], { rough: .3, tip: i % 3 ? 0xa39e8e : MOSSTIP, detail: 0 }); } });
}
function cracks(k) {
  k.both(s => {
    for (const [x, z, way, L] of [[1.95, .1, .9, 1.7], [1.5, -.75, 1.75, 1.7], [.7, -1, 2.5, 1.5], [2.0, .5, .55, 1.2]]) {
      let at = [x, z], a = way; const path = [[s * x, .035, z]];
      for (let i = 0; i < 5; i++) { a = way + (i % 2 ? .7 : -.6) * (.6 + k.random() * .6); at = [at[0] + Math.sin(a) * L / 5, at[1] + Math.cos(a) * L / 5]; path.push([s * at[0], .03, at[1]]); }
      k.tube(0xff4a14, path, [.075, .06, .065, .045, .035, 0], { n: 4, mat: GLOW, jitter: 0, side: [0, 1, 0] });
    }
    for (let i = 0; i < 9; i++) { const x = 1.7 + k.random() * 2, z = -1.3 + k.random() * 1.3; k.ball(0x3f372e, [s * x, .02, z], [.1 + k.random() * .1, .09, .1 + k.random() * .08], { rough: .4, tip: 0x7a6c5a, detail: 0 }); }
  });
}
const NORTH = -9.6;
const LANDMARKS = [
  [cracks, 0, -7.95], [palisade, -4.25, NORTH, 4], [palisade, 4.25, NORTH, -4], [brazier, -2.75, -8.75], [brazier, 2.75, -8.75],
  [path, 0, 9.45], [fence, -3.15, 10.55, 0], [fence, 3.15, 10.55, 0], [lamp, -1.75, 10.65], [lamp, 1.75, 10.65]
];
// Where fire burns, for the sparks in surroundings.js.
export const FIRES = [[-2.75, .52, -8.75, 1], [2.75, .52, -8.75, 1], [-5.75, 1.0, -7.75, .75], [5.75, 1.0, -7.75, .75]];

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
// The ground they and the two gates stand on, as [x0, z0, x1, z1], for what grows between them.
export const taken = [[-3.3, -9.2, 3.3, -7.9], [-2.9, 7.9, 2.9, 10.9]];
function landmarks() {
  return join(LANDMARKS.map(([build, x, z, turn = 0, size = 1], i) => {
    const k = new Kit(), sin = Math.sin(turn / DEG) * size, cos = Math.cos(turn / DEG) * size;
    k.seed = 101 + i * 7;
    build(k);
    if (build !== cracks) {
      const xs = [], zs = [];
      for (const part of k.parts) for (const p of part.p) xs.push(x + p.x * cos + p.z * sin), zs.push(z + p.z * cos - p.x * sin);
      taken.push([Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]);
    }
    return [k.still(), x, FLOOR, z, turn, size];
  }));
}
// The kerb round the board: mossy field stone, smoked dark by the skull gate.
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
    // Corner posts: fire bowls towards the goblins, stones of light towards the blue portal.
    k.loft(0x3f3a35, [[-.4, .5], [-.1, .44], [.55, .36], [.7, .42], [.78, .4]], { at: [s * 5.75, 0, -7.75], n: 7, tip: 0x857c6e, jitter: .12 });
    k.loft(IRON, [[.74, .2], [.9, .33], [.97, .33], [.97, .25]], { at: [s * 5.75, 0, -7.75], n: 8, mat: METAL, tip: 0x98a0ad });
    for (let i = 0; i < 6; i++) k.ball(i % 2 ? 0xff6a1c : 0xffb23c, [s * 5.75 + Math.sin(i * 2.4) * .14, 1, -7.75 + Math.cos(i * 2.4) * .14], .085, { detail: 0, mat: GLOW, jitter: 0 });
    for (const a of [.6, 2.2, 3.8, 5.4]) k.spike(BONE, [s * 5.75 + Math.sin(a) * .36, .6, -7.75 + Math.cos(a) * .36], [s * 5.75 + Math.sin(a) * .62, 1.05, -7.75 + Math.cos(a) * .62], .075, { n: 5, tip: 0xfff4d8 });
    k.loft(WOOD, [[-.4, .5], [-.1, .43], [.7, .39]], { at: [s * 5.75, 0, 7.75], n: 10, tip: WOODTIP, jitter: .12 }); k.loft(0xe0bd84, [[.7, .35], [.73, .35]], { at: [s * 5.75, 0, 7.75], n: 10, tip: 0xf0d8a4 });
    for (const y of [.2, .28, .5]) k.loft(ROPE, [[y, .44], [y + .06, .44]], { at: [s * 5.75, 0, 7.75], n: 10, tip: 0xe0c791 });
    k.gem(0x4aa8ff, [s * 5.75, 1.12, 7.75], .2, .66, { tip: 0xc6ecff, jitter: .08 }); for (const a of [.8, 2.4, 3.9, 5.5]) k.spike(BONE, [s * 5.75 + Math.sin(a) * .28, .7, 7.75 + Math.cos(a) * .28], [s * 5.75 + Math.sin(a) * .36, 1.14, 7.75 + Math.cos(a) * .36], .07, { n: 5, tip: 0xfff4d8 });
  }
  return k.still(false);
}

export function scenery() {
  const root = new Group(), put = (name, geometry) => { const mesh = new Mesh(geometry, unitMaterial()); mesh.name = name; root.add(mesh); };
  for (const [name, build] of Object.entries(PLANTS)) put(name, build().still());
  put("landmarks", landmarks()); put("kerb", kerb());
  return { root, clips: [], skinned: false };
}
