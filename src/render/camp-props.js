// The goblin camp behind the menus, piece by piece. Same kit and same material
// as the creatures and towers, so the camp needs no model files of its own.
import { Mesh } from "../vendor/three/three.module.js";
import { Kit, unitMaterial, METAL, GLOSS, GLOW } from "../models/kit.js";
import { round, wall } from "../models/towers-stone.js";
import { mix } from "../models/parts.js";

export const geometry = (k, ground = true) => k.geometry(k.bake(null, ground));
export function still(k, ground) {
  const mesh = new Mesh(geometry(k, ground), unitMaterial());
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
const WOOD = 0x6b4a2e, WOODTIP = 0x9a7147, DARK = 0x3d2a1c, STONE = 0x7d7a78, STONETIP = 0xa9a49b, BONE = 0xe6d9b8, IRON = 0x8d97a3, ROPE = 0xb79a66;

export function pine(seed) {
  const k = new Kit(); k.seed = seed;
  k.tube(0x4a3324, [[0, 0, 0], [.03, 1, 0]], [.16, .1], { n: 6 });
  const tiers = 5, lean = (k.random() - .5) * .16;
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers, r = (1.05 - t * .82) * (.92 + k.random() * .16), y = .55 + t * 2.7, x = lean * t, z = (k.random() - .5) * .1;
    k.loft(i % 2 ? 0x24503f : 0x1f473b, [[y - .1, r * .55, r * .55, x, z], [y - .16, r, r, x, z], [y + .3, r * .56, r * .56, x, z], [y + .92, .03, .03, x, z]], { n: 8, turn: k.random(), tip: 0x4c8560, jitter: .16 });
  }
  return geometry(k);
}
export function rock(seed, moss = true) {
  const k = new Kit(); k.seed = seed;
  k.ball(STONE, [0, .3, 0], [.6, .46, .5], { rough: .32, tip: STONETIP, jitter: .08 });
  k.ball(0x6d6b6d, [.48, .16, .2], [.28, .24, .26], { rough: .35, tip: STONETIP });
  if (moss) k.ball(0x4f7a3c, [-.08, .64, -.02], [.34, .1, .28], { rough: .4, tip: 0x79a04e });
  return geometry(k);
}
export function tuft() {
  const k = new Kit();
  for (let i = 0; i < 6; i++) { const a = i * 1.05, r = .05 + i % 3 * .03; k.spike(0x3c6a35, [Math.sin(a) * r, 0, Math.cos(a) * r], [Math.sin(a) * r * 3.2, .2 + i % 3 * .07, Math.cos(a) * r * 3.2], .028, { n: 3, tip: 0x86ab55 }); }
  return geometry(k, false);
}
export function tent(hide, tip, seed) {
  const k = new Kit(); k.seed = seed;
  const n = 7, R = 1.25, H = 2.15;
  k.loft(hide, [[0, R, R * .95], [.12, R * 1.03, R * .98], [1.15, R * .56, R * .54], [H, .09]], { n, tip, jitter: .13 });
  round(n, R * 1.0, (x, z, a) => k.tube(DARK, [[x * .99, .02, z * .95], [x * .05, H + .02, z * .05], [-x * .16, H + .46, -z * .16]], [.045, .04, .025], { n: 4, tip: WOODTIP }));
  // The way in: a dark slit with lamp light behind it, and two flaps folded back.
  k.plate(0x2a1710, [[-.42, 0], [.42, 0], [.05, 1.3], [-.05, 1.3]], .03, { at: [0, .02, R * .92], rot: [-24, 0, 0] });
  k.plate(0xffa348, [[-.26, 0], [.26, 0], [.02, .95], [-.02, .95]], .05, { at: [0, .03, R * .925], rot: [-24, 0, 0], mat: GLOW, jitter: 0 });
  k.both(s => k.plate(tip, [[0, 0], [s * .42, .02], [s * .3, .5], [0, 1.28]], .05, { at: [s * .3, .02, R * .96], rot: [-22, s * 24, s * 10], puff: .03, jitter: .1 }));
  for (let i = 0; i < 7; i++) { const a = k.random() * 6.28, y = .3 + k.random() * .9, r = R * (1 - y / H * .92) * .98; k.plate(i % 2 ? tip : 0x7d5734, [[-.17, -.13], [.15, -.16], [.18, .12], [-.13, .15]], .03, { at: [Math.sin(a) * r, y, Math.cos(a) * r], rot: [-29, a * 57.3, k.random() * 40], jitter: .1 }); }
  k.ring(ROPE, [0, H - .12, 0], .13, .035, { n: 9 });
  return k;
}
export function fence(seed) {
  const k = new Kit(); k.seed = seed;
  for (let i = 0; i < 8; i++) {
    const x = -1.4 + i * .4, h = 1.75 + k.random() * .5, z = (k.random() - .5) * .1, l = (k.random() - .5) * .12;
    k.tube(i % 3 ? WOOD : 0x5d4129, [[x, 0, z], [x + l, h - .4, z], [x + l * 1.2, h, z]], [.2, .185, .01], { n: 7, tip: WOODTIP, jitter: .1 });
  }
  for (const y of [.55, 1.25]) { k.tube(DARK, [[-1.6, y, .2], [1.6, y + .05, .2]], .075, { n: 5, tip: WOOD }); for (let i = 0; i < 4; i++) k.ring(ROPE, [-1.2 + i * .8, y + .02, .16], .13, .028, { rot: [0, 90, 0], n: 7 }); }
  return geometry(k);
}
function skull(k, at, r, o = {}) {
  const [x, y, z] = at;
  k.ball(BONE, [x, y, z], [r, r * .92, r * 1.05], { rough: .06 });
  k.box(BONE, [x, y - r * .75, z + r * .45], [r * 1.05, r * .6, r * .9], { top: [1.2, 1.1] });
  k.both(s => { k.ball(o.eyes ?? 0x1d1216, [x + s * r * .42, y - r * .05, z + r * .85], [r * .28, r * .26, r * .22], { mat: o.eyes ? GLOW : GLOSS, jitter: 0 }); if (o.horns) k.spike(0xd8c49a, [x + s * r * .8, y + r * .3, z], [x + s * r * 2.3, y + r * 1.9, z + r * .5], r * .34, { bend: [s * r * .8, -r * .3, 0], tip: 0x6d5236, n: 6 }); });
}
export function gate() {
  const k = new Kit();
  k.both(s => {
    k.tube(WOOD, [[s * 1.55, 0, 0], [s * 1.5, 1.6, 0], [s * 1.42, 3.2, 0]], [.32, .27, .22], { n: 8, tip: WOODTIP, jitter: .1 });
    k.spike(BONE, [s * 1.42, 3.1, 0], [s * 1.9, 4.05, .12], .19, { bend: [s * .28, -.05, 0], tip: 0x8b6b49, n: 6 });
    for (const y of [.75, 2.2]) k.ring(IRON, [s * 1.51, y, 0], .29, .05, { n: 9, mat: METAL });
    k.tube(DARK, [[s * 1.6, .1, .3], [s * 1.95, 1.7, .55]], [.05, .04], { n: 5 });
    k.loft(IRON, [[0, .05], [.16, .15], [.22, .13]], { at: [s * 1.96, 1.68, .56], n: 7, mat: METAL });
    k.gem(0xffb347, [s * 1.96, 1.98, .56], .12, .34);
  });
  k.tube(WOOD, [[-1.95, 2.75, 0], [0, 2.92, 0], [1.95, 2.75, 0]], [.2, .24, .2], { n: 7, tip: WOODTIP });
  k.tube(DARK, [[-1.7, 2.3, .02], [1.7, 2.3, .02]], .09, { n: 5, tip: WOOD });
  skull(k, [0, 2.95, .3], .34, { horns: true, eyes: 0xff5a2a });
  return k;
}
export function firepit() {
  const k = new Kit();
  k.loft(0x33231c, [[0, .62], [.07, .55]], { n: 12 });
  round(11, .74, (x, z, a, i) => k.ball(i % 2 ? STONE : 0x8f8a84, [x, .13, z], [.2, .17 + i % 3 * .03, .17], { rough: .28, tip: STONETIP }));
  for (let i = 0; i < 6; i++) { const a = i * 1.05; k.tube(0x4d3020, [[Math.sin(a) * .56, .08, Math.cos(a) * .56], [-Math.sin(a) * .07, .56, -Math.cos(a) * .07]], [.09, .07], { n: 6, tip: 0x1d1310 }); }
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .1 + i * .042; k.ball(i % 2 ? 0xff7a22 : 0xffb240, [Math.sin(a) * r, .1, Math.cos(a) * r], .075, { mat: GLOW, detail: 0 }); }
  return k;
}
// What lies about: log benches, crates, barrels, a rack of spears and a painted shield.
export function log(L = 1.5) {
  const k = new Kit();
  k.tube(0x5b3e2a, [[-L / 2, .2, 0], [L / 2, .22, .03]], [.21, .2], { n: 9, tip: 0x836041, jitter: .12 });
  k.both(s => { k.loft(0xc49a66, [[0, .175], [.02, .165]], { n: 9, at: [s * L / 2, .21, s > 0 ? .03 : 0], rot: [0, 0, -90 * s] }); });
  k.ball(0x5c8743, [-L * .2, .39, 0], [.24, .05, .13], { rough: .4 });
  return k;
}
export function stores() {
  const k = new Kit();
  const crate = (x, y, z, s, a) => { k.box(WOOD, [x, y + s / 2, z], [s, s, s], { rot: [0, a, 0], tip: WOODTIP, jitter: .1 }); for (const e of [-1, 1]) k.box(DARK, [x, y + s / 2 + e * s * .42, z], [s * 1.06, s * .13, s * 1.06], { rot: [0, a, 0], tip: WOOD }); };
  crate(0, 0, 0, .72, 14); crate(.12, .72, -.02, .5, -20); crate(.82, 0, .16, .52, 35);
  k.loft(0x7a5332, [[0, .27], [.36, .34], [.72, .27]], { at: [-.78, 0, .1], n: 10, tip: 0xa27a4c, jitter: .14 });
  for (const y of [.13, .56]) k.ring(IRON, [-.78, y, .1], .305, .028, { n: 11, mat: METAL });
  k.ball(0xb8412f, [.1, 1.3, -.02], [.1, .09, .1]); k.ball(0xcf9b3a, [.25, 1.29, .1], [.09, .08, .09]);
  return k;
}
export function rack(shield) {
  const k = new Kit();
  k.both(s => { k.tube(WOOD, [[s * .95, 0, .3], [s * .85, 1.5, -.02]], .06, { n: 5, tip: WOODTIP }); k.tube(WOOD, [[s * .95, 0, -.35], [s * .85, 1.5, .02]], .06, { n: 5, tip: WOODTIP }); });
  k.tube(WOODTIP, [[-1.08, 1.42, 0], [1.08, 1.42, 0]], .065, { n: 6 });
  for (const [i, x] of [-.62, -.3, .52, .8].entries()) {
    k.tube(DARK, [[x, .02, .34], [x * .97, 2.02 + i % 2 * .16, -.1]], .03, { n: 5, tip: WOODTIP });
    k.plate(0xc4ced8, [[-.09, 0], [.09, 0], [0, .36]], .02, { at: [x * .97, 2 + i % 2 * .16, -.1], rot: [-12, 20, 0], puff: .035, mat: METAL });
  }
  const at = [.08, .72, .3], rot = [66, 0, 0];
  k.loft(shield, [[0, .52], [.07, .5], [.13, .26]], { at, rot, n: 14, tip: 0xe2c064, jitter: .1 });
  k.ring(0xc7a24c, [.08, .74, .32], .5, .045, { n: 16, rot: [156, 0, 0], mat: METAL });
  k.ball(0xd9b95a, [.08, .79, .43], .13, { mat: METAL });
  return k;
}
export function totem() {
  const k = new Kit();
  k.tube(WOOD, [[0, 0, 0], [.04, 1.1, 0], [0, 1.95, 0]], [.09, .075, .06], { n: 6, tip: WOODTIP });
  skull(k, [0, 2, .02], .25, { horns: true, eyes: 0x7dff6a });
  k.tube(DARK, [[-.42, 1.55, 0], [.42, 1.6, 0]], .04, { n: 5 });
  k.both(s => { k.tube(ROPE, [[s * .34, 1.55, 0], [s * .34, 1.28, .02]], .012, { n: 4 }); k.ball(BONE, [s * .34, 1.2, .02], .09, { rough: .1 }); });
  k.plate(0xa2352c, [[-.24, 0], [.24, 0], [.17, -.55], [0, -.42], [-.15, -.62]], .025, { at: [0, 1.62, .1], jitter: .1 });
  return k;
}
export function pole(h = 3) {
  const k = new Kit();
  k.loft(STONE, [[0, .3], [.12, .27], [.2, .14]], { n: 8, tip: STONETIP });
  k.tube(WOOD, [[0, 0, 0], [0, h, 0]], [.065, .05], { n: 6, tip: WOODTIP });
  k.tube(DARK, [[-.62, h - .16, .04], [.62, h - .16, .04]], .04, { n: 5, tip: WOODTIP });
  k.gem(0xe9bd4d, [0, h + .12, 0], .1, .34, { mat: METAL });
  return k;
}
// The map table: the arena's board, cell for cell, on trestles.
export const TABLE = { cols: 11, rows: 15, cell: .16, top: .92 };
export function table() {
  const k = new Kit(), { cols, rows, cell, top } = TABLE, w = cols * cell, d = rows * cell;
  for (const z of [-d * .34, d * .34]) { k.both(s => k.tube(WOOD, [[s * w * .55, 0, z * 1.1], [s * w * .36, top - .12, z]], .075, { n: 6, tip: WOODTIP })); k.box(DARK, [0, top - .16, z], [w * 1.02, .1, .12], { tip: WOOD }); }
  for (let i = 0; i < 6; i++) k.box(i % 2 ? WOOD : 0x7d5836, [(-2.5 + i) * w * 1.2 / 6, top - .08, 0], [w * 1.2 / 6 - .012, .08, d * 1.16], { tip: WOODTIP, jitter: .14, chamfer: .015 });
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) k.box((r + c) % 2 ? 0xe2b36e : 0xd19d58, [(c - (cols - 1) / 2) * cell, top - .02, (r - (rows - 1) / 2) * cell], [cell * .97, .05, cell * .97], { chamfer: .012, jitter: .08 });
  for (const s of [-1, 1]) { k.box(STONETIP, [s * (w / 2 + .05), top + .01, 0], [.07, .12, d + .16], { tip: 0xd4cbb6 }); k.box(STONETIP, [0, top + .01, s * (d / 2 + .05)], [w + .16, .12, .07], { tip: 0xd4cbb6 }); }
  const door = (z, color, glow) => { k.ring(color, [0, top + .06, z], .2, .06, { rot: [0, 0, 0], arc: Math.PI, n: 10, m: 6 }); k.plate(glow, [[-.16, 0], [.16, 0], [.13, .13], [0, .19], [-.13, .13]], .03, { at: [0, top + .02, z], mat: GLOW, jitter: 0 }); };
  door(-d / 2 - .02, 0x4a2b52, 0xff5b2e); door(d / 2 + .02, 0xcfc7b4, 0x44b7ff);
  // A candle, a rolled map and a dagger stuck in the wood.
  k.tube(0xf1e3bd, [[w * .56, top - .04, d * .53], [w * .56, top + .2, d * .53]], .05, { n: 7 }); k.gem(0xffc45a, [w * .56, top + .27, d * .53], .035, .12);
  k.tube(0xe8d6a5, [[-w * .5, top + .02, -d * .53], [w * .3, top + .02, -d * .55]], .055, { n: 7 });
  skull(k, [-w * .565, top + .05, d * .47], .075, { eyes: 0xffb240 });
  for (const [x, z, y] of [[-.555, .33, 0], [-.575, .35, .016], [-.545, .29, 0], [-.58, .27, 0]]) k.loft(0xe9bd4d, [[0, .034], [.014, .034]], { n: 7, at: [w * x, top - .036 + y, d * z], mat: METAL });
  return k;
}
// ---- goblin housekeeping ----
export function cauldron() {
  const k = new Kit();
  round(3, .62, (x, z) => k.tube(WOOD, [[x, 0, z], [-x * .1, 1.55, -z * .1]], [.05, .035], { n: 5, tip: WOODTIP }));
  k.ring(ROPE, [0, 1.42, 0], .075, .03, { n: 7 });
  k.tube(IRON, [[0, 1.42, 0], [0, .92, 0]], .014, { n: 4, mat: METAL });
  k.loft(0x33363d, [[.3, .14], [.36, .3], [.54, .39], [.72, .34], [.8, .3], [.83, .35], [.88, .35]], { n: 11, tip: 0x5a606b, jitter: .08 });
  k.ring(0x4a4e57, [0, .92, 0], .3, .016, { rot: [0, 40, 0], arc: Math.PI, n: 9, m: 4, mat: METAL });
  k.loft(0x7fe04a, [[.84, .31], [.87, .3]], { n: 11, mat: GLOW });
  for (const [x, z, r] of [[.12, .08, .07], [-.1, .1, .05], [-.03, -.13, .06]]) k.ball(0xb6ff6a, [x, .88, z], r, { mat: GLOW, detail: 0 });
  k.tube(BONE, [[.1, .85, -.1], [.3, 1.18, -.2]], .025, { n: 5 }); k.ball(BONE, [.31, 1.21, -.2], .045);
  for (let i = 0; i < 5; i++) { const a = i * 1.26; k.tube(0x4d3020, [[Math.sin(a) * .38, .05, Math.cos(a) * .38], [0, .16, 0]], .05, { n: 5, tip: 0x1d1310 }); }
  k.ball(0xff7a22, [0, .13, 0], [.16, .1, .16], { mat: GLOW, detail: 0 });
  return k;
}
// A rope between two posts with lamps and rags on it.
export function lanterns(L) {
  const k = new Kit(), sag = x => 2.95 - .42 * (1 - (2 * x / L) ** 2), n = 9;
  k.tube(ROPE, Array.from({ length: n }, (_, i) => { const x = (i / (n - 1) - .5) * L; return [x, sag(x), 0]; }), .018, { n: 4 });
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * L / 10, y = sag(x);
    if (i % 2) lamp(k, [x, y, 0], .8);
    else k.plate([0xa2352c, 0x5c8743, 0xc08a35][i / 2 % 3], [[-.11, 0], [.11, 0], [.02, -.3]], .015, { at: [x, y, 0], jitter: .1 });
  }
  return k;
}
function lamp(k, [x, y, z], s = 1) {
  k.tube(IRON, [[x, y, z], [x, y - .1 * s, z]], .01, { n: 4 });
  k.loft(DARK, [[-.1 * s, .02 * s], [-.16 * s, .09 * s]].reverse(), { n: 6, at: [x, y, z] });
  k.loft(0xffb548, [[-.33 * s, .055 * s], [-.25 * s, .075 * s], [-.16 * s, .055 * s]], { n: 6, at: [x, y, z], mat: GLOW });
  k.loft(DARK, [[-.37 * s, .08 * s], [-.33 * s, .08 * s]], { n: 6, at: [x, y, z] });
}
export function lampPost() {
  const k = new Kit();
  k.tube(WOOD, [[0, 0, 0], [.05, 1.4, 0], [-.02, 2.6, 0]], [.085, .07, .055], { n: 6, tip: WOODTIP, jitter: .1 });
  k.tube(WOOD, [[0, 2.42, 0], [-.35, 2.56, 0], [-.68, 2.5, 0]], [.045, .04, .03], { n: 5, tip: WOODTIP });
  k.ring(ROPE, [0, 2.42, 0], .075, .025, { rot: [90, 0, 0], n: 7 });
  lamp(k, [-.62, 2.5, 0], 1.25);
  return k;
}
export function toadstools() {
  const k = new Kit();
  for (const [x, z, h, r] of [[0, 0, .26, .15], [.2, .08, .16, .1], [-.13, .14, .12, .08]]) {
    k.tube(0xe8dcc0, [[x, 0, z], [x + .02, h, z]], [.045 * r / .12, .03 * r / .12], { n: 6 });
    k.loft(0xb8332b, [[h - .02, r], [h + r * .35, r * .8], [h + r * .7, r * .3]], { n: 8, at: [x + .02, 0, z], tip: 0xe0584a });
    for (const a of [.4, 2.2, 4.1]) k.ball(0xf4ead0, [x + .02 + Math.sin(a) * r * .72, h + r * .42, z + Math.cos(a) * r * .72], r * .15, { detail: 0 });
  }
  return k;
}
// What is left of supper.
export function leftovers() {
  const k = new Kit();
  const bone = (x, z, a, l) => { const u = Math.sin(a) * l, v = Math.cos(a) * l; k.tube(BONE, [[x - u, .04, z - v], [x + u, .045, z + v]], .022, { n: 5 }); for (const s of [-1, 1]) for (const t of [-1, 1]) k.ball(BONE, [x + s * u + t * v * .16, .045, z + s * v - t * u * .16], .032, { detail: 0 }); };
  bone(0, 0, .5, .15); bone(.18, .12, 1.9, .11); bone(-.2, .16, 2.7, .09);
  return k;
}
export function pebble() {
  const k = new Kit();
  k.ball(0x77706c, [0, .055, 0], [.085, .075, .08], { rough: .4, tip: 0xaaa29a }); k.ball(0x64923f, [0, .12, 0], [.05, .02, .045], { rough: .3 });
  return geometry(k, false);
}
// Where the winner stands.
export function podium() {
  const k = new Kit();
  k.loft(0x7f7a74, [[0, 1.5], [.2, 1.46], [.26, 1.36]], { n: 11, tip: STONETIP, jitter: .1 });
  k.loft(0x8b857c, [[.24, 1.08], [.5, 1.04], [.56, .96]], { n: 10, tip: 0xc4bcab, jitter: .1 });
  k.loft(0xc99a3c, [[.55, .74], [.6, .7]], { n: 10, mat: METAL });
  round(9, 1.42, (x, z, a, i) => k.box(i % 2 ? 0x9d968a : 0xb3ab9c, [x, .12, z], [.5, .26, .2], { rot: [0, a, 0], jitter: .1 }));
  // Coins and trophies at its feet.
  for (let i = 0; i < 46; i++) { const a = k.random() * 6.28, r = 1.45 + k.random() * k.random() * .9; k.loft(i % 4 ? 0xf2c14a : 0xffdf82, [[0, .075], [.03, .07]], { n: 7, at: [Math.sin(a) * r, .02 + Math.max(0, 1.75 - r) * .3 * k.random(), Math.cos(a) * r], rot: [(k.random() - .5) * 50, 0, (k.random() - .5) * 50], mat: METAL, jitter: .1 }); }
  k.box(WOOD, [1.65, .26, .9], [.8, .46, .5], { rot: [0, -28, 0], tip: WOODTIP }); k.box(0xd2a642, [1.65, .5, .9], [.72, .1, .42], { rot: [0, -28, 0], mat: METAL });
  return k;
}
// A tower that did not hold.
export function ruin() {
  const k = new Kit();
  k.loft(0x6f6a66, [[0, 1.35], [.2, 1.3], [.28, 1.2]], { n: 11, tip: STONETIP });
  wall(k, 0x6d6660, 0x948b80, .25, 1.6, 1.1, .96, { rows: 4, n: 10, stones: 16 });
  k.loft(0x1c1513, [[1.52, .82], [1.63, .78]], { n: 10 });
  round(10, .92, (x, z, a, i) => { const h = [.2, .55, 1.05, 1.5, 1.7, 1.1, .5, .16, .1, .12][i]; k.box(i % 2 ? 0x7a726a : 0x8d857a, [x, 1.55 + h / 2, z], [.6, h + .1, .24], { rot: [0, a, 0], top: [.8, .9], tip: 0xa59b8d, jitter: .12 }); });
  k.tube(0x33231a, [[-.3, 1.5, .1], [.2, 2.7, -.25], [.95, 3.1, -.5]], [.12, .1, .05], { n: 5, tip: 0x15100e });
  k.tube(0x33231a, [[.4, 1.5, .4], [1.25, 1.9, .85]], [.1, .05], { n: 5 });
  for (let i = 0; i < 26; i++) { const a = -1.2 + k.random() * 3.4, r = 1.35 + k.random() * 1.6, s = .1 + k.random() * .22; k.box(i % 3 ? 0x7b736b : 0x5f5854, [Math.sin(a) * r, s * .55, Math.cos(a) * r], [s * 1.5, s, s * 1.2], { rot: [k.random() * 60, k.random() * 180, k.random() * 40], tip: STONETIP }); }
  for (let i = 0; i < 6; i++) k.ball(0xff6a1e, [(k.random() - .5) * 1.1, 1.62, (k.random() - .5) * 1.1], .09, { mat: GLOW, detail: 0 });
  return k;
}
// The keep on the ridge: the goblin fort at the end of the board (models/portals.js) seen
// from far away at dusk, with its open gate towers, its log hall and its thatched roofs.
export function keep() {
  const k = new Kit(), S = 0x2b2640, T = 0x5a4860, ROOF = 0x4a3c50, STRAW = 0x7d6660, WOOD = 0x3a2738;
  const windows = (x, z, r, h) => { for (let i = 0; i < 3; i++) k.box(0xffb84e, [x + (i - 1) * r * .5, h * (.42 + i % 2 * .26), z + r * 1.05], [r * .15, r * .3, .1], { mat: GLOW, jitter: 0 }); };
  const stake = (x, z, r, h) => k.loft(S, [[0, r * 1.1], [h, r], [h + r * 2.4, .02]], { at: [x, 0, z], n: 6, tip: T, jitter: .12 });
  const tower = (x, z, r, h, roof) => {
    round(9, r, (X, Z, a, i) => stake(x + X, z + Z, r * .36, h - .1 + i % 3 * .1));
    k.loft(WOOD, [[h - .1, r * 1.3], [h + .06, r * 1.45], [h + .14, r * 1.4]], { at: [x, 0, z], n: 10, tip: 0x5c3f4c, jitter: .1 });
    windows(x, z, r, h);
    if (!roof) {
      round(9, r * 1.35, (X, Z) => k.spike(T, [x + X, h, z + Z], [x + X * 1.2, h + .75, z + Z * 1.2], .13, { n: 5, tip: 0x8a7078 }));
      return k.gem(0xffa02e, [x, h + .5, z], .26, .6);
    }
    for (let i = 0; i < 4; i++) { const t = i / 4, w = n => r * 1.85 * (1 - n * .93); k.loft(i % 2 ? 0x5a4856 : ROOF, [[h + .3 + t * roof, w(t)], [h + .3 + (t + .3) * roof, w(t + .3)]], { at: [x, 0, z], n: 10, turn: i * .5, tip: STRAW, jitter: .16 }); }
    for (const s of [-1, 1]) k.tube(WOOD, [[x - s * .08, h + .1 + roof, z], [x + s * .32, h + .8 + roof, z]], [.07, .05], { n: 4 });
  };
  for (let i = 0; i < 15; i++) stake(-3.3 + i * .47, 1 + (i % 2) * .08, .27, 1.7 + i % 3 * .14);
  tower(-1.45, 1, .62, 2.5, 0); tower(1.45, 1, .62, 2.5, 0);
  tower(-2.75, -.1, .6, 2.8, 1.9); tower(2.75, -.1, .6, 2.8, 1.9);
  for (let i = 0; i < 9; i++) stake(-1.5 + i * .375, -.1, .24, 3.3 + i % 3 * .16);
  tower(0, -.8, .95, 4.8, 2.6);
  // Two great tusks over the gate.
  for (const s of [-1, 1]) k.tube(0x8f8078, [[s * .7, 2.1, 1.5], [s * 1.0, 2.8, 1.75], [s * .75, 3.6, 1.8]], [.17, .13, .02], { n: 6, tip: 0xcbb8a4 });
  k.tube(WOOD, [[0, 7.4, -.8], [0, 9.2, -.8]], [.07, .05], { n: 5 });
  k.plate(0xff7a34, [[0, .32], [1.15, .16], [.8, 0], [1.15, -.2], [0, -.32]], .06, { at: [.04, 8.8, -.8], mat: GLOW, jitter: 0 });
  k.plate(0xff7a34, [[-.4, 0], [.4, 0], [.4, .7], [0, 1.1], [-.4, .7]], .1, { at: [0, 0, 1.42], mat: GLOW, jitter: 0 });
  return k;
}
export { mix };
