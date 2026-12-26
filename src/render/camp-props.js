// The goblin camp behind the menus, piece by piece. Same kit and same material
// as the creatures and towers, so the camp needs no model files of its own.
import { Euler, Matrix4, Mesh, Vector3 } from "../vendor/three/three.module.js";
import { Kit, unitMaterial, METAL, GLOSS, GLOW } from "../models/kit.js";
import { round } from "../models/towers-stone.js";
import { skirt, trunk } from "../models/scenery.js";
import { mix } from "../models/parts.js";

export const geometry = (k, ground = true) => k.geometry(k.bake(null, ground));
export function still(k, ground) {
  const mesh = new Mesh(k.shares ? k.still(ground) : geometry(k, ground), unitMaterial());
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
const WOOD = 0x6b4a2e, WOODTIP = 0x9a7147, DARK = 0x3d2a1c, STONE = 0x7d7a78, STONETIP = 0xa9a49b, BONE = 0xe6d9b8, IRON = 0x8d97a3, ROPE = 0xb79a66;

// An old conifer of the north, for eye level: bare for a man's height and more, with
// dead snags and moss on the trunk, then boughs like the arena's pines, but longer.
export function giant(seed, tiers = 8) {
  const k = new Kit(); k.seed = seed;
  trunk(k, 4.3, .13, 0x3a2a22, 0x6b4f3c);
  for (let i = 0; i < 5; i++) { const a = k.random() * 6.28, y = .75 + i * .16, l = .2 + k.random() * .3; k.spike(0x33261f, [Math.sin(a) * .08, y, Math.cos(a) * .08], [Math.sin(a) * l, y - .04 + k.random() * .1, Math.cos(a) * l], .022, { n: 3, tip: 0x57483c }); }
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + .5; k.ball(0x3f6233, [Math.sin(a) * .17, .05 + i % 2 * .05, Math.cos(a) * .17], [.1, .07, .1], { rough: .4, tip: 0x6f9148, detail: 0 }); }
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers;
    skirt(k, i % 2 ? 0x1b4034 : 0x16362d, i % 2 ? 0x3c6e50 : 0x315f47, 1.35 + t * 3, (.95 - t * .74) * (.88 + k.random() * .24), .72 - t * .2, 9 - (i >> 1), [(k.random() - .5) * .08, (k.random() - .5) * .08]);
  }
  return geometry(k);
}
export function stump() {
  const k = new Kit();
  trunk(k, .5, .3, 0x4a3526, 0x7a5c42);
  k.loft(0xb48a5a, [[.49, .225], [.52, .215]], { n: 9, tip: 0xd0a873 });
  k.ball(0x4f7434, [-.2, .44, .1], [.16, .07, .14], { rough: .4, tip: 0x86a84f });
  return geometry(k);
}
function skull(k, at, r, o = {}) {
  const [x, y, z] = at;
  k.ball(BONE, [x, y, z], [r, r * .92, r * 1.05], { rough: .06 });
  k.box(BONE, [x, y - r * .75, z + r * .45], [r * 1.05, r * .6, r * .9], { top: [1.2, 1.1] });
  k.both(s => { k.ball(o.eyes ?? 0x1d1216, [x + s * r * .42, y - r * .05, z + r * .85], [r * .28, r * .26, r * .22], { mat: o.eyes ? GLOW : GLOSS, jitter: 0 }); if (o.horns) k.spike(0xd8c49a, [x + s * r * .8, y + r * .3, z], [x + s * r * 2.3, y + r * 1.9, z + r * .5], r * .34, { bend: [s * r * .8, -r * .3, 0], tip: 0x6d5236, n: 6 }); });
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
// An open pot on three stones over embers, full to the brim with what the shaman stirs in it. It leans
// towards the camera, about the middle of the brew: from so low down the rim would hide what is inside.
export const BREW = .52;
const LEAN = 17, tipped = ([x, y, z]) => { const a = LEAN * Math.PI / 180, h = y - BREW; return [x, BREW + h * Math.cos(a) - z * Math.sin(a), z * Math.cos(a) + h * Math.sin(a)]; };
export function pot() {
  const k = new Kit(), o = { at: tipped([0, 0, 0]), rot: [LEAN, 0, 0] };
  k.loft(0x33231c, [[0, .36], [.03, .31]], { n: 10 });
  round(3, .25, (x, z, a, i) => k.ball(i % 2 ? STONE : 0x8f8a84, [x, .07, z], [.12, .10, .11], { rough: .28, tip: STONETIP }));
  round(3, -.24, (x, z) => k.tube(0x4d3020, [[x * 1.5, .04, z * 1.5], [x * .2, .09, z * .2]], .04, { n: 5, tip: 0x1d1310 }));
  k.ball(0xff7a22, [0, .06, 0], [.15, .07, .15], { mat: GLOW, detail: 0 });
  // Over the rim and down the inside again, to under the brew.
  k.loft(0x33363d, [[.13, .12], [.18, .25], [.32, .33], [.44, .30], [.49, .29], [.51, .345], [.56, .35], [.565, .315], [.48, .29]], { ...o, n: 14, tip: 0x5a606b, jitter: .08 });
  for (const s of [1, -1]) k.ring(0x4a4e57, tipped([s * .335, .40, 0]), .055, .014, { rot: [0, 0, 0], n: 7, m: 4, mat: METAL });
  // Brighter where it is stirred than along the wall, with bubbles on it.
  k.loft(0x1f8f1c, [[BREW - .03, .30], [BREW, .305]], { ...o, n: 14, mat: GLOW });
  k.loft(0x3cc528, [[BREW, .23], [BREW + .006, .22]], { ...o, n: 11, mat: GLOW });
  for (const [x, z, r] of [[.17, .10, .055], [-.17, .12, .045], [-.05, .20, .035], [-.20, -.06, .035], [.08, -.19, .04]]) k.ball(0x62e02c, tipped([x, BREW + .005, z]), r, { mat: GLOW, detail: 1 });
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
// ---- a match won, a match lost ----
// Puts what another kit holds into this one, so that both are one draw call.
function join(k, other, at, rot = [0, 0, 0], size = 1) {
  const turn = rot.map(a => a * Math.PI / 180), m = new Matrix4().makeRotationFromEuler(new Euler(...turn, "YXZ")).scale(new Vector3(size, size, size)).setPosition(...at);
  for (const part of other.parts) { part.p.forEach(p => p.applyMatrix4(m)); part.middle.applyMatrix4(m); k.parts.push(part); }
  return k;
}
function coins(k, count, place) {
  for (let i = 0; i < count; i++) { const [x, y, z] = place(k.random(), k.random()); k.loft(i % 4 ? 0xffc93a : 0xffe88f, [[0, .1], [.035, .092]], { n: 5, at: [x, y, z], rot: [(k.random() - .5) * 60, 0, (k.random() - .5) * 60], jitter: .1 }); }
}
function buckler(k, color, at, rot, r = .46) {
  k.loft(color, [[0, r], [.06, r * .96], [.12, r * .5]], { at, rot, n: 12, tip: 0xe2c064, jitter: .1 });
  k.loft(0xd9b95a, [[.10, r * .28], [.18, r * .1]], { at, rot, n: 8, mat: METAL });
}
// A fire for a feast: whole trunks on end in a ring of stones.
export function bonfire() {
  const k = new Kit();
  k.loft(0x33231c, [[0, .98], [.08, .88]], { n: 14 });
  round(15, 1.08, (x, z, a, i) => k.ball(i % 2 ? STONE : 0x8f8a84, [x, .14, z], [.23, .19 + i % 3 * .04, .2], { rough: .28, tip: STONETIP }));
  round(9, .74, (x, z, a, i) => k.tube(i % 2 ? 0x4d3020 : 0x5b3a26, [[x, .05, z], [-x * .16, 1.35 + i % 3 * .16, -z * .16]], [.12, .085], { n: 7, tip: 0x1d1310, jitter: .12 }));
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .12 + i * .042; k.ball(i % 2 ? 0xff7a22 : 0xffb240, [Math.sin(a) * r, .13, Math.cos(a) * r], .1, { mat: GLOW, detail: 0 }); }
  return k;
}
// What the clan carried home, heaped up for its champion to stand on.
export const HOARD = .62;
export function hoard() {
  const k = new Kit(), side = r => HOARD * Math.max(0, 1 - Math.max(0, r - .5) / .95);
  k.loft(0xf0ae24, [[0, 1.42], [.1, 1.22], [.3, .94], [.5, .68], [HOARD - .02, .5]], { n: 13, tip: 0xffd95a, jitter: .3 });
  coins(k, 60, (a, b) => { const r = .5 + b * 1.45; return [Math.sin(a * 6.28) * r, side(r) + .01, Math.cos(a * 6.28) * r]; });
  // A chest that no longer shuts, a crown, cups, and the shields of those who lost.
  const chest = new Kit();
  chest.box(WOOD, [0, .22, 0], [.78, .42, .5], { tip: WOODTIP }); for (const x of [-.26, .26]) chest.box(0xb98a34, [x, .22, 0], [.09, .44, .53], { mat: METAL });
  chest.loft(0xf2c14a, [[.38, .36, .22], [.52, .2, .1]], { n: 9, mat: METAL, jitter: .14 });
  chest.box(0x7d5836, [0, .62, -.3], [.8, .12, .46], { rot: [-68, 0, 0], tip: WOODTIP });
  join(k, chest, [.98, .04, .78], [0, 24, 6], .92);
  k.loft(0xffcf4a, [[0, .15], [.1, .16]], { n: 10, at: [-.72, .46, .5], rot: [14, 0, 16], mat: METAL }); round(5, .15, (x, z) => k.spike(0xffdf82, [-.75 + x, .54, .52 + z], [-.79 + x * 1.25, .72, .54 + z * 1.25], .04, { n: 4, mat: METAL }));
  for (const [x, z, a] of [[.16, 1.12, 74], [-.36, 1.2, -62]]) k.loft(0xd8dde4, [[0, .07], [.03, .025], [.14, .025], [.19, .09], [.32, .1]], { n: 8, at: [x, .16, z], rot: [20, a, a], mat: METAL });
  buckler(k, 0x8c2f2a, [-1.12, .42, .62], [62, -48, 0]); buckler(k, 0x35588c, [.2, .3, 1.2], [58, 8, 0], .36);
  for (const [x, z, lean] of [[-.98, -.3, -14], [-.8, -.62, -7]]) { k.plate(0xc4ced8, [[-.055, 0], [.055, 0], [.045, .8], [0, .92], [-.045, .8]], .03, { at: [x, .2, z], rot: [0, 28, -lean], puff: .02, mat: METAL }); k.box(0xb98a34, [x - lean * .0165, 1.12, z], [.3, .06, .07], { rot: [0, 28, -lean], mat: METAL }); }
  return k;
}
// A torch on either hand.
export const TORCH = 1.95;
export function torches(spots) {
  const k = new Kit();
  for (const [x, z] of spots) { k.tube(DARK, [[x, 0, z], [x * 1.01, TORCH - .2, z]], [.06, .05], { n: 6, tip: WOODTIP }); k.loft(IRON, [[TORCH - .3, .05], [TORCH - .1, .15], [TORCH - .02, .13]], { n: 8, at: [x * 1.01, 0, z], mat: METAL }); k.ball(0xffa63a, [x * 1.01, TORCH - .02, z], [.1, .06, .1], { mat: GLOW, detail: 0 }); }
  return k;
}
// The camp after a lost fight: the hearth kicked apart, a tree brought down, and everything the
// clan fought with, broken.
export function wreck() {
  const k = new Kit(), char = 0x2a1f1a, spear = (at, rot, l, head = true) => { const s = new Kit(); s.tube(DARK, [[0, 0, 0], [0, l, 0]], .03, { n: 5, tip: WOODTIP }); if (head) s.plate(0xaab4be, [[-.09, 0], [.09, 0], [0, .34]], .02, { at: [0, l - .02, 0], puff: .035, mat: METAL }); else s.spike(0xb98d5c, [0, l - .02, 0], [.02, l + .13, .01], .03, { n: 4 }); join(k, s, at, rot); };
  k.loft(0x211a18, [[0, .74], [.05, .62]], { n: 12, tip: 0x4a4342 });
  round(11, .82, (x, z, a, i) => i % 4 && k.ball(i % 2 ? 0x5d5a59 : 0x6f6a66, [x * (1 + i % 3 * .12), .11, z * (1 + i % 3 * .12)], [.2, .15 + i % 3 * .03, .17], { rough: .28, tip: 0x8d8780 }));
  for (const [x, z, a, l, y] of [[-.1, .1, .5, .62, .12], [.16, -.12, 2.1, .56, .15], [.05, .12, 1.3, .5, .24], [.95, .95, .3, .42, .09]]) k.tube(char, [[x - Math.sin(a) * l, y - .02, z - Math.cos(a) * l], [x + Math.sin(a) * l, y + .06, z + Math.cos(a) * l]], [.1, .075], { n: 7, tip: 0x57483f });
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .08 + i * .055; k.ball(i % 3 ? 0xd8401a : 0xff7a22, [Math.sin(a) * r, .1, Math.cos(a) * r], .06, { mat: GLOW, detail: 0 }); }
  // The tree lies behind it all, next to what is left of its trunk.
  k.tube(0x3a2a22, [[-1.5, .46, -2.75], [.6, .42, -2.5], [3.1, .36, -2.6]], [.42, .37, .3], { n: 9, tip: 0x6b4f3c, jitter: .14 });
  k.loft(0x4a3526, [[0, .72], [.25, .5], [.8, .44], [1, .4]], { n: 9, at: [-2.55, 0, -2.9], tip: 0x6b4f3c, jitter: .12 });
  round(8, .33, (x, z, a, i) => { k.spike(0xb98d5c, [-2.55 + x, .92, -2.9 + z], [-2.55 + x * .9, 1.2 + i * 5 % 4 * .13, -2.9 + z * .9], .12, { n: 4, tip: 0xd9b486 }); k.spike(0xb98d5c, [-1.45, .46 + x * .9, -2.75 + z * .9], [-1.75 - i * 5 % 4 * .1, .46 + x, -2.75 + z], .11, { n: 4, tip: 0xd9b486 }); });
  for (const [x, l, a] of [[-.4, .7, 20], [.9, .9, -14], [1.9, .6, 30]]) k.spike(0x33261f, [x, .7, -2.55], [x + a * .012, .7 + l, -2.4], .07, { n: 5, tip: 0x57483c });
  // Its weapon rack on its face, spears where they struck, shields split.
  join(k, rack(0x6d3a2c), [-2.7, .32, -.5], [78, 38, 0], .92);
  for (const [at, rot, l, head] of [[[-1.35, 0, -1.25], [12, 0, 16], 1.05, false], [[1.45, 0, -1.2], [-14, 20, -22], 1.5, false], [[2.55, 0, .55], [6, 0, -28], 1.15, false], [[-.35, .05, 1.35], [88, 64, 0], .95, true], [[1.9, .05, 1.5], [87, -50, 0], .8, true], [[-3, 0, .9], [-8, 0, 24], 1.2, false]]) spear(at, rot, l, head);
  const half = (at, rot, color) => { const s = new Kit(); s.plate(color, [[-.44, 0], [-.3, .1], [-.14, .02], [.04, .13], [.2, .03], [.44, .06], [.36, .3], [.16, .44], [-.12, .45], [-.35, .29]], .07, { puff: .05, jitter: .1 }); s.plate(0xb09a5a, [[-.16, .04], [.05, .14], [.14, .06], [.08, .2], [-.08, .2]], .09, { puff: .05, mat: METAL }); join(k, s, at, rot); };
  half([1.05, .07, 2.05], [-86, 30, 0], 0x6d3a2c); half([.35, .05, 2.4], [-90, 170, 0], 0x6d3a2c); half([-1.9, .02, .45], [-28, 40, 0], 0x3c5a3a);
  // The clan's own colours, trodden down.
  const torn = new Kit(); torn.tube(WOOD, [[0, 0, 0], [0, 1.25, 0]], [.06, .05], { n: 6, tip: WOODTIP }); torn.spike(0xb98d5c, [0, 1.23, 0], [.03, 1.45, 0], .05, { n: 4 }); torn.tube(DARK, [[-.45, .95, .04], [.4, 1.05, .04]], .035, { n: 5, tip: WOODTIP });
  torn.plate(0x7a2f2a, [[-.4, .97], [.34, 1.03], [.36, .6], [.22, .68], [.16, .32], [.02, .52], [-.1, .2], [-.2, .5], [-.38, .42]], .025, { at: [0, 0, .1], puff: .02, tip: 0x54221f });
  join(k, torn, [-1.0, 0, -1.55], [-10, 14, 17]);
  // The kettle rolled away, and a few helmets nobody wears now.
  k.loft(0x33363d, [[.0, .14], [.06, .3], [.24, .39], [.42, .34], [.5, .3], [.55, .36]], { n: 11, at: [2.95, .36, -.75], rot: [70, 40, 0], tip: 0x5a606b, jitter: .08 });
  for (const [x, z, a] of [[.45, 1.35, 20], [-2.35, 1.75, 70]]) { k.loft(0x7c8794, [[0, .19], [.1, .18], [.2, .1], [.24, .02]], { n: 9, at: [x, .1, z], rot: [100, a, 0], mat: METAL }); }
  return k;
}
export { mix };
