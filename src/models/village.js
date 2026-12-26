// The village at the foot of the board that the creatures who get through fall
// upon: five huts, each in five states from whole to a heap of ash.
import { Group, Mesh } from "../vendor/three/three.module.js";
import { Kit, unitMaterial, GLOW } from "./kit.js";

export const STATES = 5;
// Where each hut stands, turned a little so they do not line up, and where the
// creatures stand that lay into it. The hall in the middle falls last.
export const PLOTS = [
  { kind: "cottage", x: -2.95, z: 9.1, turn: 5, from: [-1.95, 8.75] },
  { kind: "cabin", x: 3, z: 9.1, turn: -6, from: [2, 8.75] },
  { kind: "cabin", x: -5.05, z: 9, turn: 9, from: [-4.1, 8.7] },
  { kind: "cottage", x: 5.05, z: 8.95, turn: -8, from: [4.12, 8.7] },
  { kind: "hall", x: 0, z: 9.25, turn: 0, from: [0, 8.2] }
];
// Which hut the next lost life costs a state: twenty lives, twenty steps.
export const TOLL = [0, 1, 0, 2, 1, 3, 0, 4, 2, 1, 3, 0, 2, 4, 1, 3, 2, 4, 3, 4];

const mixed = (a, b, t) => [16, 8, 0].reduce((sum, s) => sum | Math.round((a >> s & 255) * (1 - t) + (b >> s & 255) * t) << s, 0);
const STONE = 0x6a675f, STONETIP = 0xa8a494, BEAM = 0x5c3f28, BEAMTIP = 0x8f6841, COAL = 0x1c1715, ASH = 0x4b4644, EMBER = 0xff5a18, HOT = 0xffb648;
const KINDS = {
  cottage: { w: 1.3, d: 1.15, wall: 0xd9c39a, tip: 0xf0dfba, roof: [0xb58b46, 0x9c7436], ridge: 0xd9b468, chimney: 1, seed: 7 },
  cabin: { w: 1.25, d: 1.2, wall: 0x7d5835, tip: 0xa87c4e, roof: [0x5d7a3e, 0x4c6a38], ridge: 0x86a050, chimney: -1, seed: 19 },
  hall: { w: 1.85, d: 1.25, wall: 0xcdb58c, tip: 0xecd9b2, roof: [0xa5492f, 0x8a3c29], ridge: 0xc8714a, chimney: 1, seed: 31 }
};
function hut({ w, d, wall, tip, roof, ridge, chimney, seed }, state) {
  const k = new Kit(), x = w / 2, z = d / 2, high = .72, peak = 1.42;
  k.seed = seed;
  const burnt = [0, .22, .62, .85, .95][state], sooty = (c, more = 0) => mixed(c, COAL, Math.max(0, Math.min(.96, burnt + more)));
  const ember = (px, py, pz, r) => k.ball(k.random() < .5 ? EMBER : HOT, [px, py, pz], [r, r * .7, r], { detail: 0, mat: GLOW, jitter: 0 });
  // The ground round it goes black with it.
  if (state) k.ball(state > 2 ? 0x1f1a17 : 0x33291f, [0, -.02, 0], [x + .12 + state * .07, .035, z + .1 + state * .07], { rough: .25, tip: state > 2 ? ASH : 0x4a3b2a });
  for (const s of [-1, 1]) { k.box(STONE, [0, .06, s * z], [w + .14, .2, .16], { chamfer: .04, tip: state > 2 ? 0x6b655d : STONETIP, jitter: .14 }); k.box(STONE, [s * x, .06, 0], [.16, .2, d], { chamfer: .04, tip: state > 2 ? 0x6b655d : STONETIP, jitter: .14 }); }
  if (state < 3) {
    k.box(sooty(wall, -.15), [0, high / 2 + .08, 0], [w - .06, high, d - .06], { chamfer: .03, tip: sooty(tip, -.1), jitter: .08 });
    for (const [px, pz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) k.box(sooty(BEAM), [px * (x - .02), .46, pz * (z - .02)], [.13, .82, .13], { chamfer: .03, tip: sooty(BEAMTIP) });
    // Door and windows, on the side the player sees; warm within, then on fire within.
    k.box(sooty(0x4a3020), [-.12, .36, z], [.3, .52, .06], { chamfer: .03, tip: sooty(0x7a5434) });
    for (const px of w > 1.6 ? [-.6, .32, .66] : [.32]) { k.box(sooty(BEAM), [px, .48, z - .01], [.26, .26, .05], { chamfer: .02 }); k.box(state === 2 ? EMBER : 0xffc766, [px, .48, z + .02], [.17, .17, .03], { mat: GLOW, jitter: 0, chamfer: .01, tip: state === 2 ? HOT : 0xffe2a0 }); }
    // Gable ends, then the roof in overlapping courses, high along the ridge.
    for (const s of [-1, 1]) k.add(sooty(wall, -.1), [[s * (x - .05), high, -z + .05], [s * (x - .05), high, z - .05], [s * (x - .05), peak - .06, 0], [s * (x - .13), high, -z + .05], [s * (x - .13), high, z - .05], [s * (x - .13), peak - .06, 0]], [[0, 1, 2], [3, 5, 4], [0, 2, 5, 3], [1, 4, 5, 2]], { tip: sooty(tip) });
    const slope = Math.atan2(peak - high, z + .06) * 57.3, courses = 4, cols = w > 1.6 ? 6 : 4;
    for (const s of [-1, 1]) for (let i = 0; i < courses; i++) for (let j = 0; j < cols; j++) {
      const t = (i + .5) / courses, gone = state === 2 && k.random() < (s > 0 ? .42 : .25), wide = (w + .26) / cols, jut = k.random() * .05;
      if (gone) continue;
      const scorched = state === 1 && Math.hypot(j - cols * .7, i - 2.4) < 1.5 && s > 0 ? .55 : 0;
      k.box(sooty(roof[(i + j) % 2], scorched), [-(w + .26) / 2 + (j + .5) * wide, high - .03 + t * (peak - high) + .05, s * (z + .1 - t * (z + .1) + jut)], [wide * 1.02, .11, .3], { rot: [s * slope, 0, (k.random() - .5) * 4], chamfer: .03, tip: sooty(ridge, scorched), jitter: .13 });
    }
    if (state === 2) {
      // The rafters show through, glowing.
      for (const s of [-1, 1]) for (let j = 0; j < 5; j++) { const px = -x + j / 4 * w; k.tube(COAL, [[px, high, s * (z + .05)], [px, peak - .02, 0]], [.04, .035], { n: 4, tip: 0x5a2a14 }); }
      k.box(0x7a2408, [0, high - .02, 0], [w - .2, .05, d - .2], { mat: GLOW, jitter: 0, tip: 0xd84a10 });
      for (let i = 0; i < 12; i++) ember((k.random() - .5) * w, high + .1 + k.random() * .35, (k.random() - .5) * d * .7, .03 + k.random() * .03);
    }
    k.tube(sooty(BEAM), [[-x - .16, peak + .03, 0], [x + .16, peak + .03, 0]], [.075, .075], { n: 6, tip: sooty(ridge) });
  } else {
    // What is left of the walls, broken off; lower and blacker in the end.
    const left = state === 3 ? 1 : .45;
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const h = (.16 + k.random() * .42) * left, px = -x + (i + .5) * w / 4; if (k.random() < .8) k.box(sooty(wall, -.05), [px, h / 2 + .1, s * (z - .02)], [w / 4 * .96, h, .11], { top: [.7, .8], rot: [0, 0, (k.random() - .5) * 12], chamfer: .02, tip: sooty(tip, -.1), jitter: .16 }); }
    for (const [px, pz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { const h = (.4 + k.random() * .5) * (state === 3 ? 1 : .7); k.tube(COAL, [[px * x, 0, pz * z], [px * (x - .05), h, pz * (z - .04)]], [.075, .04], { n: 5, tip: 0x40332c }); }
    // The roof lies inside, tiles and beams; then only ash, and what still glows in it.
    if (state === 3) for (let i = 0; i < 11; i++) k.box(sooty(roof[i % 2], -.25), [(k.random() - .5) * w * .85, .2 + k.random() * .22, (k.random() - .5) * d * .75], [.34, .09, .28], { rot: [(k.random() - .5) * 70, k.random() * 180, (k.random() - .5) * 60], chamfer: .03, tip: sooty(ridge, -.25), jitter: .15 });
    else for (let i = 0; i < 6; i++) k.ball(0x2a2523, [(k.random() - .5) * w * .7, .06, (k.random() - .5) * d * .7], [.3, .16, .26], { rough: .4, tip: 0x6b6460 });
    for (let i = 0; i < 5; i++) { const a = k.random() * 6.28, px = (k.random() - .5) * w * .5, pz = (k.random() - .5) * d * .4, L = .35 + k.random() * .4; k.tube(COAL, [[px - Math.cos(a) * L, .1, pz - Math.sin(a) * L], [px + Math.cos(a) * L, .32 + k.random() * .4 * left, pz + Math.sin(a) * L]], [.055, .04], { n: 5, tip: 0x4a3024 }); }
    for (let i = 0; i < 14; i++) ember((k.random() - .5) * w * .9, .14 + k.random() * .16, (k.random() - .5) * d * .85, .025 + k.random() * .035);
    for (let i = 0; i < 6; i++) { const a = k.random() * 6.28; k.ball(0x4d4843, [Math.sin(a) * (x + .22), .03, Math.cos(a) * (z + .2)], [.1, .07, .08], { detail: 0, rough: .4, tip: 0x8a837a }); }
  }
  // The chimney stands to the last.
  const tall = [1.62, 1.62, 1.55, 1.1, .8][state];
  k.box(state > 2 ? 0x4a4642 : 0x77736a, [chimney * x * .62, tall / 2, -z * .5], [.26, tall, .26], { chamfer: .04, top: [.86, .86], tip: state > 2 ? 0x77716a : STONETIP, jitter: .14 });
  if (state < 3) k.box(0x4e4b45, [chimney * x * .62, tall + .02, -z * .5], [.3, .08, .3], { chamfer: .03, tip: STONETIP });
  return k.still();
}

export function village() {
  const root = new Group();
  for (const [name, kind] of Object.entries(KINDS)) for (let state = 0; state < STATES; state++) {
    const mesh = new Mesh(hut(kind, state), unitMaterial());
    mesh.name = `${name}-${state}`;
    root.add(mesh);
  }
  return { root, clips: [], skinned: false };
}
