// Everything that grows and stands round the board, from the same kit as the
// creatures: the blighted ground the goblins come out of in the north, the
// goblin fort's yard behind the exit in the south, and the meadow between them.
import { BufferAttribute, BufferGeometry, Color, Euler, Group, Matrix4, Mesh, Quaternion, Vector3 } from "../vendor/three/three.module.js";
import { Kit, unitMaterial, METAL, GLOSS, GLOW } from "./kit.js";
import { round } from "./towers-stone.js";

const TAU = Math.PI * 2, DEG = 180 / Math.PI, FLOOR = -.32;
const mix = (a, b, t) => new Color(a).lerp(new Color(b), t).getHex();
const WOOD = 0x6b4a2e, WOODTIP = 0x9a7147, DARK = 0x3d2a1c, STONE = 0x7d7a78, STONETIP = 0xb5afa6, BONE = 0xe6d9b8, IRON = 0x59606b, ROPE = 0xb79a66;
const MARBLE = 0xcfc8ba, MARBLETIP = 0xfffaf0, GOLD = 0xe8b13c, GOLDTIP = 0xffe08a, MOSS = 0x5f8f3c, MOSSTIP = 0x9cc95f;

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
const leafy = (colors, seed, extra) => () => {
  const k = new Kit(); k.seed = seed;
  trunk(k, 1.25, .16);
  k.both(s => k.tube(0x5a3f2b, [[0, .75, 0], [s * .42, 1.25, s * .16]], [.09, .05], { n: 5 }));
  crown(k, [[0, 1.42, 0, .74], [.56, 1.3, .24, .5], [-.5, 1.36, -.26, .54], [.16, 1.36, -.56, .48], [-.28, 1.32, .52, .5], [.1, 1.9, .02, .56]], colors, 26);
  extra?.(k);
  return k;
};
const dots = (k, n, color, y, r, size) => { for (let i = 0; i < n; i++) { const a = i * 2.4, R = r * Math.sqrt((i + .5) / n); k.ball(color, [Math.sin(a) * R, y - R * R * .55 / r, Math.cos(a) * R], size, { detail: 0, mat: GLOSS }); } };
function flower(k, x, z, h, r, petal, heart, n = 5) {
  k.tube(0x4d8a3a, [[x, -.05, z], [x + .01, h, z]], [.018, .014], { n: 3 });
  const from = k.parts.length, p = [[0, .02, 0], [0, -.02, 0]], f = [];
  for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU, R = i % 2 ? r * .5 : r; p.push([Math.sin(a) * R, i % 2 ? 0 : .035, Math.cos(a) * R]); }
  for (let i = 0; i < n * 2; i++) { const a = 2 + i, b = 2 + (i + 1) % (n * 2); f.push([0, a, b], [1, b, a]); }
  k.add(petal, p, f, { jitter: .06 }); k.spike(heart, [0, 0, 0], [0, .06, 0], r * .36, { n: 4 });
  k.placed(from, [x, h, z], [14 + k.random() * 16, k.random() * 360, 0]);
}
const tufts = (k, n, r, h, w, color, tip) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + k.random() * .5, R = r * (.3 + k.random() * .4), L = h * (.7 + k.random() * .5); k.spike(color, [Math.sin(a) * R * .4, -.05, Math.cos(a) * R * .4], [Math.sin(a) * (R + r * .8), L, Math.cos(a) * (R + r * .8)], w, { n: 3, tip }); } };
const boulder = (dark, light, moss) => () => {
  const k = new Kit(); k.seed = 13;
  k.ball(dark, [0, .24, 0], [.6, .52, .5], { rough: .34, tip: light, jitter: .1 }); k.ball(mix(dark, 0x4c4550, .25), [.46, .1, .22], [.3, .28, .28], { rough: .36, tip: light, jitter: .1 }); k.ball(dark, [-.4, .06, .34], [.22, .2, .2], { rough: .36, tip: light });
  if (moss) { k.ball(MOSS, [-.06, .67, -.04], [.36, .1, .3], { rough: .42, tip: MOSSTIP }); k.ball(MOSS, [.48, .34, .2], [.17, .06, .15], { rough: .4, tip: MOSSTIP, detail: 0 }); }
  return k;
};

// What is scattered in numbers: one draw call each.
export const PLANTS = {
  "tree-oak": leafy([0x2f6b34, 0x4f9a41, 0x9fd65a], 5, k => dots(k, 7, 0xe0453a, 2.32, .75, .062)),
  "tree-autumn": leafy([0x9c4a1c, 0xd9822b, 0xffc650], 17),
  "tree-blossom": leafy([0xb85684, 0xee92b6, 0xffdbe6], 29),
  "tree-pine"() {
    const k = new Kit(); k.seed = 3;
    trunk(k, .8, .14, 0x4a3324, 0x7a5a3e);
    for (let i = 0; i < 6; i++) { const t = i / 6; skirt(k, i % 2 ? 0x23563f : 0x1c4a3a, i % 2 ? 0x5c9d63 : 0x468a5a, .42 + t * 2.05, 1.02 - t * .78, .8 - t * .22, 8 - (i >> 1)); }
    return k;
  },
  "tree-dead"() {
    const k = new Kit(); k.seed = 37;
    const bark = 0x4a3a40, pale = 0x8d7a78;
    k.tube(bark, [[0, -.1, 0], [.08, .5, .04], [-.06, 1.1, -.02], [.1, 1.7, .06], [.02, 2.1, .1]], [.26, .17, .14, .09, .03], { n: 6, tip: pale, jitter: .12 });
    for (let i = 0; i < 5; i++) { const a = i * 1.26; k.spike(bark, [Math.sin(a) * .1, .12, Math.cos(a) * .1], [Math.sin(a) * .55, -.06, Math.cos(a) * .55], .09, { n: 4, tip: pale }); }
    for (const [a, y, L] of [[.4, .8, .9], [2.3, 1.05, 1.05], [4.3, 1.25, .95], [5.6, 1.55, .75], [1.4, 1.65, .7], [3.3, 1.75, .6]]) {
      const x = Math.sin(a), z = Math.cos(a), mid = [x * L * .5, y + .22, z * L * .5];
      k.tube(bark, [[0, y, 0], mid, [x * L + z * .16, y + .52, z * L - x * .16]], [.085, .055, .008], { n: 4, tip: pale });
      k.spike(bark, mid, [mid[0] + x * .16 - z * .34, y + .56, mid[2] + z * .16 + x * .34], .035, { n: 3, tip: pale });
    }
    return k;
  },
  bush() {
    const k = new Kit(); k.seed = 11;
    crown(k, [[0, .2, 0, .42], [.34, .14, .14, .3], [-.3, .15, -.12, .32], [.02, .14, -.32, .28]], [0x34703a, 0x559c45, 0xa4d860], 8, .15);
    return k;
  },
  "bush-rose"() {
    const k = new Kit(); k.seed = 21;
    crown(k, [[0, .2, 0, .4], [.32, .15, .16, .28], [-.3, .15, -.1, .3]], [0x2f6a3a, 0x4a9147, 0x86c455], 3, .14);
    for (let i = 0; i < 13; i++) { const a = i * 2.4, r = .5 * Math.sqrt((i + .4) / 13); k.ball(i % 3 ? 0xf5709f : 0xfff3f0, [Math.sin(a) * r, .55 - r * r * 1.05, Math.cos(a) * r], [.085, .06, .085], { detail: 0, tip: 0xffd9e4 }); }
    return k;
  },
  bramble() {
    const k = new Kit(); k.seed = 31;
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05, x = Math.sin(a), z = Math.cos(a), h = .3 + k.random() * .25;
      k.tube(0x4a2f45, [[x * .08, -.05, z * .08], [x * .3 - z * .1, h, z * .3 + x * .1], [x * .62, h * .75, z * .62], [x * .74 + z * .1, .05, z * .74 - x * .1]], [.055, .048, .035, .01], { n: 4, tip: 0x8a5268, jitter: .12 });
      for (const t of [.34, .55]) k.spike(0xb9808a, [x * t, h * .92, z * t], [x * t + z * .1, h + .16, z * t - x * .1], .025, { n: 3 });
    }
    k.gem(0xb05cff, [0, .16, 0], .06, .2, { tip: 0xe3b8ff }); k.gem(0xb05cff, [.22, .1, -.14], .045, .15, { tip: 0xe3b8ff });
    return k;
  },
  fern() {
    const k = new Kit(); k.seed = 9;
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + k.random() * .3, L = .4 + k.random() * .16, x = Math.sin(a), z = Math.cos(a); k.tube(i % 2 ? 0x3b7d3a : 0x4b9242, [[x * .03, 0, z * .03], [x * L * .55, .27, z * L * .55], [x * L, .12, z * L]], [.02, .035, 0], { n: 4, wide: 2.6, tip: 0xa6d765 }); }
    return k;
  },
  tuft() { const k = new Kit(); k.seed = 15; tufts(k, 8, .13, .27, .05, 0x5c9c42, 0xc4ea7c); return k; },
  daisies() {
    const k = new Kit(); k.seed = 25;
    [[0, 0], [.2, .08], [-.16, .14], [.06, -.2], [-.2, -.12]].forEach(([x, z], i) => flower(k, x, z, .13 + i % 3 * .05, .125, [0xffffff, 0xffe169, 0xffffff][i % 3], [0xffc13b, 0xe8842e, 0xffc13b][i % 3]));
    tufts(k, 4, .12, .16, .03, 0x4b8a38, 0xa6d765);
    return k;
  },
  tulips() {
    const k = new Kit(); k.seed = 27;
    [[0, 0], [.2, .1], [-.18, .12], [.05, -.21], [-.21, -.1]].forEach(([x, z], i) => flower(k, x, z, .16 + i % 3 * .05, .13, [0xff6f91, 0x8fa2ff, 0xffa24d][i % 3], [0xffe38a, 0xfff3c4, 0xfff0a8][i % 3], 6));
    tufts(k, 4, .12, .18, .03, 0x4b8a38, 0xa6d765);
    return k;
  },
  mushrooms() {
    const k = new Kit(); k.seed = 33;
    for (const [x, z, s] of [[0, 0, 1], [.25, .1, .66], [-.17, .2, .55], [.08, -.24, .42]]) {
      k.loft(0xeadfc6, [[-.05, .06 * s], [.2 * s, .05 * s]], { at: [x, 0, z], n: 6 });
      k.loft(0xc9382e, [[.16 * s, .14 * s], [.19 * s, .2 * s], [.28 * s, .15 * s], [.34 * s, .03 * s]], { at: [x, 0, z], n: 8, tip: 0xf4614a, mat: GLOSS });
      if (s > .6) for (let i = 0; i < 4; i++) { const a = i * 1.7 + x; k.ball(0xfff6e6, [x + Math.sin(a) * .11 * s, .295 * s, z + Math.cos(a) * .11 * s], [.032 * s, .02 * s, .032 * s], { detail: 0 }); }
    }
    return k;
  },
  "rock-moss": boulder(0x77736f, 0xbdb6aa, true),
  "rock-dark": boulder(0x40354a, 0x86718c, false),
  pebbles() {
    const k = new Kit(); k.seed = 43;
    for (const [x, z, r] of [[0, 0, .15], [.22, .07, .09], [-.14, .16, .08], [.08, -.18, .06]]) k.ball(0x837d78, [x, r * .3, z], [r, r * .7, r * .9], { rough: .36, tip: 0xcac3b7, detail: r > .1 ? 1 : 0 });
    return k;
  }
};
export const SWAYS = new Set(["tree-oak", "tree-autumn", "tree-blossom", "tree-pine", "bush", "bush-rose", "fern", "tuft", "daisies", "tulips"]);
export const CASTS = new Set(["tree-oak", "tree-autumn", "tree-blossom", "tree-pine", "tree-dead", "rock-moss", "rock-dark", "bush", "bush-rose"]);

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
function stake(k) {
  k.tube(WOOD, [[0, -.1, 0], [.04, .7, 0], [0, 1.25, 0]], [.075, .06, .05], { n: 5, tip: WOODTIP });
  skull(k, [0, 1.36, .02], .25, { tilt: -30 });
  k.both(s => k.spike(0xcdb98e, [s * .18, 1.5, 0], [s * .48, 1.75, .08], .075, { bend: [s * .1, -.04, 0], n: 5, tip: 0x5a4334 }));
  k.tube(DARK, [[-.3, 1, 0], [.3, 1.03, 0]], .03, { n: 4 }); k.both(s => k.ball(BONE, [s * .26, .88, .02], .06, { detail: 0 }));
}
function ribs(k) {
  k.tube(BONE, [[0, .1, -1.1], [.05, .2, -.4], [0, .17, .4], [.05, .02, 1.2]], [.1, .13, .11, .05], { n: 6, tip: 0xfff4d8 });
  for (let i = 0; i < 5; i++) { const z = -.85 + i * .38, w = .62 - Math.abs(i - 1.6) * .1; k.both(s => k.tube(BONE, [[0, .18, z], [s * w * .8, .42, z + .04], [s * w * 1.1, .28, z + .1], [s * w * .98, -.08, z + .14]], [.055, .06, .05, .02], { n: 5, tip: 0xfff4d8 })); }
  skull(k, [.02, .16, 1.55], .34, { tilt: -24, turn: 12 });
}
function tent(k) {
  const n = 7, R = 1.2, H = 1.75;
  k.loft(0x7d4a35, [[-.1, R], [.08, R * 1.03], [.95, R * .56], [H, .09]], { n, tip: 0xc98a5b, jitter: .14 });
  round(n, R, (x, z) => k.tube(DARK, [[x * .99, -.05, z * .99], [x * .05, H + .02, z * .05], [-x * .16, H + .42, -z * .16]], [.05, .045, .028], { n: 4, tip: WOODTIP }));
  for (let i = 0; i < 7; i++) { const a = i * .9 + .3, y = .3 + k.random() * .7, r = R * (1 - y / H * .92) * 1.02; k.plate(i % 2 ? 0xb0403a : 0x5d3a2c, [[-.19, -.15], [.17, -.17], [.2, .14], [-.15, .16]], .04, { at: [Math.sin(a) * r, y, Math.cos(a) * r], rot: [-36, a * DEG, k.random() * 40], jitter: .1 }); }
  k.plate(0xffa348, [[-.3, 0], [.3, 0], [.02, .85], [-.02, .85]], .05, { at: [0, 0, R * .94], rot: [-27, 0, 0], mat: GLOW, jitter: 0 });
}
function cauldron(k) {
  round(6, .42, (x, z, a, i) => k.ball(i % 2 ? STONE : 0x5c5560, [x, 0, z], [.15, .13, .14], { rough: .3, tip: STONETIP, detail: 0 }));
  for (let i = 0; i < 5; i++) { const a = i * 1.26; k.ball(i % 2 ? 0xff6a1c : 0xffb23c, [Math.sin(a) * .26, .03, Math.cos(a) * .26], .1, { detail: 0, mat: GLOW, jitter: 0 }); }
  k.loft(0x3a3f4a, [[.12, .2], [.24, .4], [.46, .46], [.62, .38], [.7, .43], [.7, .34]], { n: 10, mat: METAL, tip: 0x737c8b });
  k.loft(0x6fe03a, [[.62, .34], [.69, .34]], { n: 10, mat: GLOW, jitter: 0 });
  for (const [x, z, r] of [[.1, .08, .1], [-.14, .02, .07], [.02, -.16, .06]]) k.ball(0xb8ff6a, [x, .7, z], r, { detail: 0, mat: GLOW, jitter: 0 });
  k.tube(WOOD, [[.1, .66, 0], [.42, 1.2, -.14]], [.03, .035], { n: 4, tip: WOODTIP });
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
function fountain(k) {
  k.loft(0xb3aa9b, [[-.15, 1.04], [.16, 1], [.3, 1.05], [.36, 1.03]], { n: 14, tip: MARBLETIP, jitter: .06 }); k.loft(0x3aa9d8, [[.3, .84], [.375, .84]], { n: 14, mat: GLOSS, tip: 0x8fe3f5, jitter: .05 });
  round(8, .95, (x, z, a, i) => k.box(i % 2 ? GOLD : MARBLETIP, [x, .38, z], [.2, .09, .2], { rot: [0, a, 0], mat: i % 2 ? METAL : undefined, tip: i % 2 ? GOLDTIP : undefined }));
  k.loft(MARBLE, [[.2, .2], [.55, .12], [.8, .15], [.9, .5], [1, .52], [1, .42]], { n: 10, tip: MARBLETIP }); k.loft(0x55c1e6, [[.92, .42], [.985, .42]], { n: 10, mat: GLOSS, tip: 0xb4f1fb, jitter: .05 });
  k.loft(MARBLE, [[.95, .1], [1.2, .07], [1.26, .2], [1.32, .19]], { n: 8, tip: MARBLETIP }); k.ball(GOLD, [0, 1.4, 0], [.1, .13, .1], { mat: METAL, tip: GOLDTIP });
}
// The hero's sword, waiting in its stone.
function swordstone(k) {
  k.loft(0xb3aa9b, [[-.15, 1], [.05, .96], [.1, .88]], { n: 12, tip: MARBLETIP, jitter: .08 });
  k.ball(0x77736f, [0, .3, 0], [.56, .46, .5], { rough: .3, tip: 0xc6bfb3 }); k.ball(MOSS, [-.26, .55, .18], [.2, .07, .16], { rough: .4, tip: MOSSTIP, detail: 0 });
  const from = k.parts.length;
  k.plate(0xc7d6e6, [[-.09, 0], [.09, 0], [.09, 1.05], [-.09, 1.05]], .03, { puff: .03, mat: METAL, tip: 0xffffff }); k.box(GOLD, [0, 1.08, 0], [.52, .1, .12], { mat: METAL, tip: GOLDTIP });
  k.tube(0x7c2f3a, [[0, 1.1, 0], [0, 1.4, 0]], .045, { n: 6 }); k.ball(GOLD, [0, 1.46, 0], .08, { mat: METAL, tip: GOLDTIP }); k.gem(0x5cc8ff, [0, 1.09, .07], .05, .1);
  k.placed(from, [.02, .5, 0], [-18, 24, 7]);
  round(7, .78, (x, z, a, i) => { k.ball(0x4f8f3e, [x, .1, z], [.17, .13, .17], { rough: .3, tip: 0x93cc5c, detail: 0 }); k.ball(i % 2 ? 0xfff3f0 : 0x9fb4ff, [x, .23, z], .06, { detail: 0 }); });
}
// A sawn stump with toadstools on it.
function toadstump(k) {
  k.loft(WOOD, [[-.12, .46], [.08, .34], [.42, .31]], { n: 10, tip: WOODTIP, jitter: .12 }); k.loft(0xe0bd84, [[.42, .28], [.44, .28]], { n: 10, tip: 0xf0d8a4 }); k.loft(0xb98a52, [[.44, .17], [.45, .17]], { n: 9 }); k.loft(0xe0bd84, [[.45, .11], [.46, .11]], { n: 8 });
  for (const a of [.6, 2.6, 4.5]) k.tube(WOOD, [[Math.sin(a) * .26, .14, Math.cos(a) * .26], [Math.sin(a) * .58, -.06, Math.cos(a) * .58]], [.12, .04], { n: 5, tip: WOODTIP });
  k.ball(MOSS, [-.2, .4, .16], [.18, .08, .16], { rough: .4, tip: MOSSTIP, detail: 0 }); k.ball(MOSS, [.3, .1, -.22], [.2, .12, .2], { rough: .4, tip: MOSSTIP, detail: 0 });
  for (const [x, y, z, r] of [[.12, .44, -.06, .2], [.42, .02, .26, .16], [-.36, .02, .34, .12]]) {
    k.tube(0xf1e4c6, [[x, y - .05, z], [x, y + r * 1.1, z]], r * .32, { n: 6 }); k.loft(0xb8392a, [[y + r * .9, r], [y + r * 1.2, r * .94], [y + r * 1.75, r * .5], [y + r * 1.9, .01]], { at: [x, 0, z], n: 9, tip: 0xe0684a });
    for (const a of [.4, 2.5, 4.5]) k.ball(0xfff3dc, [x + Math.sin(a) * r * .58, y + r * 1.62, z + Math.cos(a) * r * .58], r * .16, { detail: 0 });
  }
}
// A fence of pointed logs, with moss and flowers at its foot.
function fence(k) {
  for (let i = 0; i < 11; i++) { const x = -1.4 + i * .28, h = .62 + k.random() * .16, r = .125 + k.random() * .02, z = (k.random() - .5) * .05; k.loft(i % 2 ? WOOD : 0x7d5733, [[-.15, r], [h, r * .94]], { at: [x, 0, z], n: 7, tip: i % 3 ? WOODTIP : 0xb58a55, jitter: .1 }); k.loft(0xe0bd84, [[h, r * .94], [h + .24, .012]], { at: [x, 0, z], n: 7, tip: 0xf3dcae }); }
  for (const z of [.15, -.15]) k.tube(WOOD, [[-1.5, .4, z], [1.5, .44, z]], .05, { n: 5, tip: WOODTIP });
  for (const x of [-1.12, 0, 1.12]) k.box(ROPE, [x, .42, 0], [.1, .14, .44], { chamfer: .03, tip: 0xe0c791 });
  for (const s of [1, -1]) for (let i = 0; i < 5; i++) { const x = -1.2 + i * .6 + (k.random() - .5) * .3; k.ball(MOSS, [x, .02, s * .26], [.2 + k.random() * .08, .1, .14], { rough: .35, tip: MOSSTIP, detail: 0 }); k.ball(i % 2 ? 0xffffff : 0xf58fb4, [x + .1, .14, s * .3], [.06, .04, .06], { detail: 0, tip: 0xfff2f6 }); }
}
// Standing stones with old runes in them.
function circle(k) {
  for (const [a, h] of [[.3, 1.2], [1.7, .95], [2.9, 1.35], [4.2, .8], [5.3, 1.1]]) {
    const x = Math.sin(a) * .62, z = Math.cos(a) * .85, from = k.parts.length;
    k.loft(0x7b7a80, [[-.15, .24, .16], [h * .6, .2, .14], [h, .12, .1]], { n: 6, tip: 0xc3bfc0, jitter: .1 }); k.ball(MOSS, [0, h, 0], [.15, .05, .12], { rough: .4, tip: MOSSTIP, detail: 0 });
    k.tube(0x58e0ff, [[-.06, h * .72, .15], [.05, h * .58, .17], [-.05, h * .46, .18], [.05, h * .3, .19]], .02, { n: 3, mat: GLOW, jitter: 0 });
    k.placed(from, [x, 0, z], [-8 + k.random() * 6, a * DEG * .2, (k.random() - .5) * 14]);
  }
  k.loft(0x8d8a8c, [[-.1, .34], [.05, .3]], { n: 7, tip: 0xc3bfc0 }); k.ring(0x58e0ff, [0, .06, 0], .19, .025, { n: 10, m: 3, mat: GLOW, jitter: 0 });
}
function pond(k) {
  k.loft(0x2f8fb8, [[-.1, .56, .98], [.035, .56, .98]], { n: 14, mat: GLOSS, tip: 0x6fd0e2, jitter: .07 });
  for (let i = 0; i < 15; i++) { const a = i / 15 * TAU, r = .1 + k.random() * .08; k.ball(i % 3 ? 0x86807b : 0xa39b91, [Math.sin(a) * .62, .02, Math.cos(a) * 1.05], [r, r * .7, r], { rough: .3, tip: 0xd0c9bd, detail: 0, rot: [0, a * 60, 0] }); }
  for (const [x, z, r] of [[-.18, .3, .15], [.16, .5, .11], [.12, -.42, .16], [-.22, -.2, .1]]) k.loft(0x4c9a45, [[.035, r], [.055, r * .94]], { at: [x, 0, z], n: 7, tip: 0x93d060 });
  k.ball(0xffb3d1, [.12, .1, -.42], [.07, .05, .07], { detail: 0, tip: 0xffffff }); k.ball(0xffffff, [-.18, .09, .3], [.055, .04, .055], { detail: 0 });
  for (let i = 0; i < 5; i++) { const x = -.36 + k.random() * .16, z = .68 + k.random() * .16; k.tube(0x4c8a3c, [[x, 0, z], [x + .02, .55 + i * .05, z]], .015, { n: 3 }); k.tube(0x7a4a2a, [[x + .02, .5 + i * .05, z], [x + .02, .66 + i * .05, z]], .035, { n: 5 }); }
}
function patch(k) {
  k.box(0x6b4529, [0, -.02, 0], [1.2, .2, 1.75], { chamfer: .06, tip: 0x8a5f3a, jitter: .12 });
  for (const x of [-.36, 0, .36]) k.box(0x7d5433, [x, .08, 0], [.22, .1, 1.6], { chamfer: .04, tip: 0xa0744a, jitter: .14 });
  for (let i = 0; i < 5; i++) { const z = -.64 + i * .32, r = .11 + k.random() * .05; k.loft(0xe06f1c, [[.1, r * .6], [.1 + r * .7, r], [.1 + r * 1.4, r * .5]], { at: [-.36, 0, z], n: 8, tip: 0xffa544 }); k.tube(0x4c7a34, [[-.36, .1 + r * 1.3, z], [-.34, .16 + r * 1.6, z]], .02, { n: 3 });
    for (let j = 0; j < 4; j++) k.spike(0x3f8f3c, [0, .1, z], [Math.sin(j * 1.57 + i) * .13, .27, z + Math.cos(j * 1.57 + i) * .13], .035, { n: 3, tip: 0x9ad860 });
    k.ball(i % 2 ? 0x9fd86a : 0x7cc455, [.36, .16, z], [.13, .1, .13], { rough: .3, tip: 0xd6f0a0 }); }
  k.both(s => { for (let i = 0; i < 4; i++) k.tube(WOOD, [[s * .7, -.1, -.84 + i * .56], [s * .7, .36, -.84 + i * .56]], .035, { n: 4, tip: WOODTIP }); k.tube(WOODTIP, [[s * .7, .26, -.95], [s * .7, .25, .95]], .028, { n: 4 }); });
}
// The landing stage the boat ties up to, out over the water at +x.
function jetty(k) {
  for (let i = 0; i < 12; i++) k.box(i % 2 ? 0x8a6238 : 0x9c7345, [.1 + i * .23, .04 + (k.random() - .5) * .03, 0], [.2, .07, .98], { chamfer: .015, rot: [0, (k.random() - .5) * 5, 0], tip: 0xc49a63, jitter: .14 });
  for (const x of [.2, 1.4, 2.6]) k.both(s => k.tube(0x5b3e2a, [[x, -2.2, s * .46], [x, .36, s * .46]], [.09, .08], { n: 6, tip: 0xa27a4c }));
  k.box(WOOD, [.55, .3, -.2], [.42, .42, .42], { rot: [0, 18, 0], tip: WOODTIP }); k.loft(0x7a5332, [[.06, .17], [.3, .22], [.52, .17]], { at: [1.02, 0, -.22], n: 9, tip: 0xa27a4c }); k.ring(IRON, [1.02, .17, -.22], .2, .02, { n: 9, m: 3, mat: METAL }); k.ring(IRON, [1.02, .44, -.22], .2, .02, { n: 9, m: 3, mat: METAL });
  for (let i = 0; i < 3; i++) k.ball(0x7fb7d6, [.5 + i * .07, .54, -.24 + i * .06], [.11, .03, .045], { detail: 0, mat: GLOSS, rot: [0, i * 50, 0], tip: 0xe6f4fb });
  k.ring(ROPE, [2.35, .1, .2], .14, .035, { n: 9, m: 4 }); k.ring(ROPE, [2.35, .15, .2], .1, .035, { n: 9, m: 4 });
}
function log(k) {
  k.tube(0x5b3e2a, [[-.75, .16, 0], [.75, .18, .03]], [.21, .19], { n: 9, tip: 0x8f6a48, jitter: .13 }); k.both(s => k.loft(0xd1a670, [[0, .17], [.02, .16]], { n: 9, at: [s * .75, .17, s > 0 ? .03 : 0], rot: [0, 0, -90 * s], tip: 0xf0cf98 }));
  k.ball(MOSS, [-.26, .36, 0], [.26, .05, .14], { rough: .4, tip: MOSSTIP }); k.spike(0x5b3e2a, [.3, .28, .06], [.42, .56, .2], .06, { n: 4 });
  k.both(s => k.loft(0xd98a3c, [[.3, .02], [.36, .08], [.39, .03]], { at: [.16 + s * .1, 0, .12], n: 6, tip: 0xffc070 }));
}
function stump(k) {
  k.loft(0x5b3e2a, [[-.1, .42], [.1, .3], [.4, .27]], { n: 9, tip: 0x8f6a48, jitter: .12 }); k.loft(0xd9b07a, [[.39, .26], [.42, .25]], { n: 9, tip: 0xf0cf98 }); k.ring(0xb58450, [0, .42, 0], .15, .012, { n: 9, m: 3 });
  k.tube(WOODTIP, [[.05, .46, 0], [.5, .85, .1]], .032, { n: 5 }); k.plate(0xb9c4d0, [[-.05, -.09], [.17, -.13], [.17, .15], [-.05, .09]], .05, { at: [.04, .5, 0], rot: [0, -12, -46], mat: METAL, tip: 0xffffff });
  for (let i = 0; i < 4; i++) k.tube(0x7a5332, [[-.62 + i % 2 * .1, .02 + (i >> 1) * .16, -.3 + i % 2 * .22], [-.6 + i % 2 * .1, .02 + (i >> 1) * .16, .3 + i % 2 * .1]], .085, { n: 6, tip: 0xd1a670 });
}
// Logs laid down the path to the fort, and fire in the cracks round the skull gate.
function path(k) {
  for (let r = 0; r < 7; r++) k.box(r % 2 ? WOOD : 0x7d5733, [(k.random() - .5) * .16, -.03, r * .43], [2.25 + k.random() * .2, .12, .33], { chamfer: .06, rot: [0, (k.random() - .5) * 5, 0], tip: r % 3 ? WOODTIP : 0xb58a55, jitter: .12 });
  k.both(s => { for (let i = 0; i < 7; i++) { k.ball(i % 3 ? 0x8a8072 : MOSS, [s * 1.36, .02, i * .43], [.14, .13, .2], { rough: .3, tip: i % 3 ? 0xc4b99f : MOSSTIP, detail: 0 }); } });
}
function cracks(k) {
  k.both(s => {
    for (const [x, z, way, L] of [[1.95, .1, .9, 1.7], [1.5, -.75, 1.75, 1.7], [.7, -1, 2.5, 1.5], [2.0, .5, .55, 1.2]]) {
      let at = [x, z], a = way; const path = [[s * x, .035, z]];
      for (let i = 0; i < 5; i++) { a = way + (i % 2 ? .7 : -.6) * (.6 + k.random() * .6); at = [at[0] + Math.sin(a) * L / 5, at[1] + Math.cos(a) * L / 5]; path.push([s * at[0], .03, at[1]]); }
      k.tube(0xff4a14, path, [.075, .06, .065, .045, .035, 0], { n: 4, mat: GLOW, jitter: 0, side: [0, 1, 0] });
    }
    for (let i = 0; i < 9; i++) { const x = 1.7 + k.random() * 2, z = -1.3 + k.random() * 1.3; k.ball(0x3b3044, [s * x, .02, z], [.1 + k.random() * .1, .09, .1 + k.random() * .08], { rough: .4, tip: 0x7a6780, detail: 0 }); }
  });
}
const NORTH = -9.6, SOUTH = 9.6;
const LANDMARKS = [
  [cracks, 0, -7.95], [palisade, -4.25, NORTH, 4], [palisade, 4.25, NORTH, -4], [brazier, -2.75, -8.75], [brazier, 2.75, -8.75], [stake, -3.6, -8.8, 14], [stake, 3.6, -8.8, -14],
  [ribs, 5.3, -8.9, -64, .8], [tent, -5.6, -10.1, 24, .72], [tent, 5.0, -10.7, -20, .62], [cauldron, -4.75, -8.8], [stake, -7.1, -8.0, 50], [stake, 7.2, -7.7, -50], [brazier, -7.0, -6.3, 0, .85],
  [path, 0, 9.45], [fence, -3.15, 10.55, 0], [fence, 3.15, 10.55, 0], [lamp, -1.75, 9.3], [lamp, 1.75, 9.3], [lamp, -1.75, 10.65], [lamp, 1.75, 10.65], [toadstump, -2.75, 8.75], [toadstump, 2.75, 8.75],
  [fountain, -4.35, 9.35, 0, .82], [swordstone, 4.35, 9.35, 0, .82], [lamp, -7.0, 7.3], [lamp, 7.0, 7.3],
  [circle, -7.25, -3.2], [pond, -7.15, 3.1], [log, -7.1, 5.4, 68], [patch, 7.15, -3.3, 0, .9], [stump, 7.1, 5.0, 30], [jetty, 7.95, 1.2]
];
// Where fire burns, water springs and so on, for the sparks in ambience.js.
export const FIRES = [[-2.75, .52, -8.75, 1], [2.75, .52, -8.75, 1], [-7, .4, -6.3, .85], [-5.75, 1.0, -7.75, .75], [5.75, 1.0, -7.75, .75]];
export const FOUNTAIN = [-4.35, .85, 9.35], CAULDRON = [-4.75, .42, -8.8];

// Joins finished pieces into one mesh: [geometry, x, y, z, turn, size].
export function join(pieces, extra = []) {
  const total = pieces.reduce((n, [g]) => n + g.attributes.position.count, 0), out = new BufferGeometry();
  const sizes = { position: 3, normal: 3, color: 4, ...Object.fromEntries(extra) }, data = Object.fromEntries(Object.entries(sizes).map(([name, size]) => [name, new Float32Array(total * size)]));
  let at = 0;
  for (const [g, x, y, z, turn = 0, size = 1] of pieces) {
    g.applyMatrix4(new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(0, turn / DEG, 0)), new Vector3(size, size, size)));
    for (const name in sizes) if (g.attributes[name]) data[name].set(g.attributes[name].array, at * sizes[name]);
    at += g.attributes.position.count;
  }
  for (const name in sizes) out.setAttribute(name, new BufferAttribute(data[name], sizes[name]));
  return out;
}
// The ground they stand on, as [x0, z0, x1, z1], for what grows between them.
export const taken = [];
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
// The kerb round the board: scorched in the north, sandstone, then mossy field stone.

function kerb() {
  const k = new Kit();
  k.seed = 57;
  const tone = (z, c) => { const t = (z + 7.7) / 15.4; return t < .42 ? mix(c[0], c[1], t / .42) : mix(c[1], c[2], Math.max(0, (t - .55) / .45)); };
  const LOW = [0x453a50, 0xa08c70, 0x857a68], HIGH = [0x84708c, 0xdcc6a0, 0xcfc4a8];
  const block = (x, z, turn, L) => {
    const h = .38 + k.random() * .13, low = tone(z, LOW), high = tone(z, HIGH);
    k.box(k.random() < .3 ? mix(low, high, .25) : low, [x + (k.random() - .5) * .04, .06 + h * .1, z + (k.random() - .5) * .04], [L * (.94 + k.random() * .05), h, .38 + k.random() * .06], { rot: [0, turn + (k.random() - .5) * 6, (k.random() - .5) * 3], chamfer: .06, tip: high, jitter: .1 });
    if (k.random() < (z > 3 ? .4 : .2) && z > -6) { const o = (k.random() - .5) * L * .5; k.ball(MOSS, [x + (turn ? 0 : o), .1 + h * .6, z + (turn ? o : 0)], [turn ? .15 : .24, .05, turn ? .24 : .15], { rough: .4, tip: MOSSTIP, detail: 0 }); }
  };
  for (const s of [-1, 1]) {
    for (let i = 0; i < 17; i++) block(s * 5.72, -7.2 + i * .9, 90, .9);
    for (const z of [-7.72, 7.72]) for (let i = 0; i < 4; i++) block(s * (1.95 + (z < 0 ? .15 : .55) + i * (z < 0 ? .92 : .84)), z, 0, z < 0 ? .92 : .84);
    // Corner posts: fire bowls towards the goblins, stones of light towards the fort.
    k.loft(0x3d3248, [[-.4, .5], [-.1, .44], [.55, .36], [.7, .42], [.78, .4]], { at: [s * 5.75, 0, -7.75], n: 7, tip: 0x8d7894, jitter: .12 });
    k.loft(IRON, [[.74, .2], [.9, .33], [.97, .33], [.97, .25]], { at: [s * 5.75, 0, -7.75], n: 8, mat: METAL, tip: 0x98a0ad });
    for (let i = 0; i < 6; i++) k.ball(i % 2 ? 0xff6a1c : 0xffb23c, [s * 5.75 + Math.sin(i * 2.4) * .14, 1, -7.75 + Math.cos(i * 2.4) * .14], .085, { detail: 0, mat: GLOW, jitter: 0 });
    for (const a of [.6, 2.2, 3.8, 5.4]) k.spike(BONE, [s * 5.75 + Math.sin(a) * .36, .6, -7.75 + Math.cos(a) * .36], [s * 5.75 + Math.sin(a) * .62, 1.05, -7.75 + Math.cos(a) * .62], .075, { n: 5, tip: 0xfff4d8 });
    k.loft(WOOD, [[-.4, .5], [-.1, .43], [.7, .39]], { at: [s * 5.75, 0, 7.75], n: 10, tip: WOODTIP, jitter: .12 }); k.loft(0xe0bd84, [[.7, .35], [.73, .35]], { at: [s * 5.75, 0, 7.75], n: 10, tip: 0xf0d8a4 });
    for (const y of [.2, .28, .5]) k.loft(ROPE, [[y, .44], [y + .06, .44]], { at: [s * 5.75, 0, 7.75], n: 10, tip: 0xe0c791 });
    k.gem(0x4aa8ff, [s * 5.75, 1.12, 7.75], .2, .66, { tip: 0xc6ecff, jitter: .08 }); for (const a of [.8, 2.4, 3.9, 5.5]) k.spike(BONE, [s * 5.75 + Math.sin(a) * .28, .7, 7.75 + Math.cos(a) * .28], [s * 5.75 + Math.sin(a) * .36, 1.14, 7.75 + Math.cos(a) * .36], .07, { n: 5, tip: 0xfff4d8 });
  }
  return k.still(false);
}

// What moves by itself: see wind.js for what `life` and `gullAt` mean.
function living() {
  const pieces = [];
  const put = (k, at, life, gull = [0, 0, 0]) => {
    const g = k.still(false), n = g.attributes.position.count, p = g.attributes.position, a = new Float32Array(n * 4), b = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a.set(life(p.getX(i), p.getY(i), p.getZ(i)), i * 4); b.set(gull, i * 3); }
    g.setAttribute("life", new BufferAttribute(a, 4)); g.setAttribute("gullAt", new BufferAttribute(b, 3));
    pieces.push([g, ...at]);
  };
  // Flags hang from poles that stand still, so both are drawn here.
  const flag = (x, z, h, cloth, tip, crest, goblin) => {
    const pole = new Kit();
    pole.tube(goblin ? DARK : 0x2f4e86, [[0, FLOOR - .1, 0], [0, h, 0]], [.055, .04], { n: 5, tip: goblin ? WOODTIP : 0x7fa6e0 });
    if (goblin) { pole.spike(BONE, [0, h, 0], [.02, h + .4, 0], .07, { n: 5 }); pole.spike(BONE, [0, h - .02, 0], [-.28, h + .2, 0], .05, { n: 4 }); } else pole.ball(GOLD, [0, h + .05, 0], .08, { mat: METAL, tip: GOLDTIP });
    put(pole, [x, 0, z], () => [0, 0, 0, 0]);
    // The cloth lies tilted, so that it reads from straight above as well.
    const k = new Kit(), L = 1.15, n = 6, p = [], f = [];
    for (let i = 0; i <= n; i++) { const u = i / n * L, w = goblin ? .3 + (i % 2) * .07 - i * .012 : .32 - i * .035; for (const y of [.004, -.004]) for (const e of [1, -1]) p.push([u, e * w * .62 + y, e * -w * .78 + y]); }
    for (let i = 0; i < n; i++) { const a = i * 4, b = a + 4; f.push([a, a + 1, b + 1, b], [a + 2, b + 2, b + 3, a + 3], [a, b, b + 2, a + 2], [a + 1, a + 3, b + 3, b + 1]); }
    f.push([0, 2, 3, 1], [n * 4, n * 4 + 1, n * 4 + 3, n * 4 + 2]);
    k.add(cloth, p, f, { tip, jitter: .1 });
    k.ball(crest, [.42, .03, .02], [.13, .1, .13], { detail: 0, jitter: 0 });
    put(k, [x, h - .3, z], u => [0, Math.max(0, u), x * 1.7 + z, 0]);
  };
  flag(-3.05, -9.35, 1.75, 0x9c2430, 0xe0503f, 0x1c1016, true); flag(2.2, -9.35, 1.75, 0x9c2430, 0xe0503f, 0x1c1016, true); flag(6.5, -9.6, 1.5, 0x6a2f7c, 0xa85cc0, 0xe6d9b8, true); flag(-7.6, -6.9, 1.4, 0x6a2f7c, 0xa85cc0, 0xe6d9b8, true);
  flag(-6.0, 8.9, 1.7, 0x2f6fd6, 0x7db4ff, 0xffd766, false); flag(5.3, 8.6, 1.7, 0x2f6fd6, 0x7db4ff, 0xffd766, false);
  // A fishing boat by the landing stage.
  const boat = new Kit();
  boat.loft(0x7d4f2c, [[-.1, .3, .75], [.16, .5, 1.15], [.32, .55, 1.32], [.34, .46, 1.18]], { n: 10, square: .9, tip: 0xc08a50, jitter: .1 }); boat.loft(0x4a2f1c, [[.2, .42, 1.08], [.25, .42, 1.08]], { n: 10, square: .9 });
  boat.loft(0xd8483c, [[.24, .535, 1.25], [.31, .565, 1.33]], { n: 10, square: .9, tip: 0xf07a5c }); for (const z of [-.5, .3]) boat.box(WOODTIP, [0, .32, z], [.88, .05, .2], { tip: 0xd9b07a });
  boat.tube(WOOD, [[0, .1, -.15], [0, 2, -.15]], [.05, .035], { n: 5, tip: WOODTIP });
  boat.plate(0xfff3dc, [[0, .55], [1.15, .62], [.1, 1.9]], .04, { at: [.03, 0, -.15], rot: [-24, 62, 0], puff: .05, tip: 0xffffff }); boat.plate(0xe25548, [[0, .55], [-.6, .62], [-.06, 1.6]], .04, { at: [-.03, 0, -.15], rot: [24, 62, 0], puff: .04, tip: 0xff8a72 });
  boat.tube(WOODTIP, [[-.75, .42, -.1], [.75, .42, .35]], .025, { n: 4 }); boat.ball(0xe0a43a, [.12, .34, .75], [.16, .1, .16], { detail: 0 });
  put(boat, [10.75, -2.4, 2.75, 14], () => [1, 0, .4, 10.75]);
  for (const [x, y, z, R, speed, phase] of [[11.5, 1.6, -4, 2.1, .34, 0], [11, 2, -3.4, 1.4, -.42, 2], [-11.6, 1.7, 3, 2.3, .3, 4], [-11.4, 2.1, 7.5, 1.7, .38, 1]]) {
    const gull = new Kit(), way = speed > 0 ? -1 : 1;
    gull.tube(0xf4f6f8, [[0, 0, -.26 * way], [0, .03, 0], [0, .02, .24 * way], [0, 0, .32 * way]], [.02, .08, .055, .01], { n: 5, tip: 0xffffff }); gull.spike(0xffa92e, [0, .01, .28 * way], [0, 0, .42 * way], .02, { n: 3 });
    gull.both(s => gull.plate(0xe3e9ef, [[0, .1], [.42, .13], [.78, -.06], [.4, -.05], [0, -.08]].map(([a, b]) => [s * a, b * way]), .025, { rot: [90, 0, 0], tip: 0x59636f }));
    // Built round the middle of its own round; wind.js carries it out and turns it.
    put(gull, [0, y, 0], px => [2, Math.abs(px), phase, speed], [x, z, R]);
  }
  return join(pieces, [["life", 4], ["gullAt", 3]]);
}

export function scenery() {
  const root = new Group(), put = (name, geometry) => { const mesh = new Mesh(geometry, unitMaterial()); mesh.name = name; root.add(mesh); };
  for (const [name, build] of Object.entries(PLANTS)) put(name, build().still());
  put("landmarks", landmarks()); put("kerb", kerb()); put("living", living());
  return { root, clips: [], skinned: false };
}
