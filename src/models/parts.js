// What the walking creatures share: a skeleton, limbs, eyes, blades. Heads and
// shoulders are drawn large because the board is seen almost straight down.
import { Euler, Matrix4 } from "../vendor/three/three.module.js";
import { Kit, METAL, GLOSS, GLOW } from "./kit.js";

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const flip = (p, s) => [p[0] * s, p[1], p[2]];
export { mix, flip };

export function body(b, fine = false) {
  const k = new Kit();
  k.fine = fine;
  k.joint("root", null, [0, 0, 0]).joint("hips", "root", b.hips).joint("chest", "hips", b.chest).joint("head", "chest", b.head);
  k.both((s, side) => {
    k.joint("arm" + side, "chest", flip(b.arm, s)).joint("fore" + side, "arm" + side, flip(b.fore, s));
    k.joint("leg" + side, "hips", flip(b.leg, s)).joint("shin" + side, "leg" + side, flip(b.shin, s)).joint("foot" + side, "shin" + side, flip(b.foot, s));
  });
  k.b = b;
  return k;
}
// r: hip, knee, ankle. The foot is a wedge with toes when it is bare.
export function legs(k, color, r, foot, o = {}) {
  const { leg, shin, foot: ankle } = k.b;
  k.both((s, side) => {
    const H = flip(leg, s), K = flip(shin, s), A = flip(ankle, s);
    k.on("leg" + side).tube(color, [[H[0], H[1] + r[0] * .5, H[2]], mix(H, K, .45), K], [r[0], r[0] * .95, r[1]], { tip: o.tip });
    k.on("shin" + side).tube(o.shin ?? color, [[K[0], K[1] + r[1] * .3, K[2]], mix(K, A, .4), A], [r[1] * 1.02, r[1] * 1.08, r[2]], { tip: o.tip });
    if (o.knee != null) k.ball(o.knee, [K[0], K[1] + .01, K[2] + r[1] * .75], [r[1] * .85, r[1] * .95, r[1] * .6], { mat: METAL, detail: 0 });
    const [w, h, l] = foot, c = o.foot ?? color;
    if (k.fine) {
      // A calf behind the shin, a foot that swells to the ball, and toes when it is bare.
      k.ball(o.shin ?? color, mix(K, A, .34).map((v, i) => i === 2 ? v - r[1] * .32 : v), [r[1] * .92, (K[1] - A[1]) * .42, r[1] * .85], { tip: o.tip, fine: 1 });
      k.on("foot" + side).tube(c, [[A[0], h * .9, A[2] - l * .16], [A[0], h * .62, A[2] + l * .1], [A[0], h * .5, A[2] + l * .4], [A[0], h * .45, A[2] + l * .56]], [r[2] * 1.05, w * .4, w * .46, w * .3], { wide: 1.12, side: [1, 0, 0], tip: o.tip });
      if (o.claws != null) for (const x of [-1, 0, 1]) {
        const toe = [A[0] + x * w * .33, h * .3, A[2] + l * (x ? .56 : .62)];
        k.ball(c, toe, [w * .19, h * .32, l * .13], { fine: 1 });
        k.spike(o.claws, [toe[0], toe[1], toe[2] + l * .07], [toe[0] + x * w * .05, .006, toe[2] + l * .24], h * .24, { sides: 5 });
      }
      return;
    }
    k.on("foot" + side).loft(c, [[0, w * .5, l * .5, 0, l * .22], [h * .5, w * .52, l * .5, 0, l * .2], [h, w * .38, l * .28, 0, l * .03], [h * 1.35, r[2] * .95, r[2] * .95, 0, -l * .04]], { n: 8, square: .75, at: [A[0], 0, A[2]], mat: o.footMat });
    if (o.claws != null) for (const x of [-1, 0, 1]) k.spike(o.claws, [A[0] + x * w * .3, h * .35, A[2] + l * .62], [A[0] + x * w * .4, .005, A[2] + l * .86], h * .26, { n: 4 });
  });
}
// r: shoulder, elbow, wrist, fist.
export function arms(k, color, r, o = {}) {
  const { arm, fore, hand } = k.b;
  k.both((s, side) => {
    if (o.only && o.only !== side) return;
    const S = flip(arm, s), E = flip(fore, s), H = flip(hand, s), d = mix(E, H, 1.14);
    k.on("arm" + side).tube(color, [S, mix(S, E, .4), E], [r[0], r[0] * 1.02, r[1]], { tip: o.tip });
    k.on("fore" + side).tube(o.fore ?? color, [mix(E, S, .08), mix(E, H, .35), H], [r[1] * 1.02, r[1] * 1.14, r[2]]);
    if (o.cuff != null) k.tube(o.cuff, [mix(E, H, .3), mix(E, H, .92)], [r[1] * 1.3, r[2] * 1.42], { n: 7, mat: o.cuffMat });
    if (o.bony) return;
    if (k.fine) return fist(k, o.hand ?? color, d, r[3], s, o);
    k.ball(o.hand ?? color, d, [r[3] * .92, r[3] * 1.05, r[3]], { rough: .1 });
    k.ball(o.hand ?? color, [d[0] - s * r[3] * .75, d[1] + r[3] * .2, d[2] + r[3] * .55], r[3] * .42, { detail: 0 });
    if (o.claws != null) for (const z of [-.5, .1, .7]) k.spike(o.claws, [d[0] + s * r[3] * .2, d[1] - r[3] * .7, d[2] + z * r[3]], [d[0] + s * r[3] * .15, d[1] - r[3] * 1.7, d[2] + z * r[3] * 1.3 + r[3] * .3], r[3] * .24, { n: 4 });
  });
}
// A closed hand: a palm, three fingers curled round whatever it holds, a thumb over them.
function fist(k, color, [x, y, z], r, s, o) {
  k.ball(color, [x, y + r * .12, z], [r * .82, r * .95, r * .9], { fine: 1, tip: o.tip });
  for (const c of [-.55, .05, .65]) {
    k.tube(color, [[x + s * r * .62, y + r * .3, z + c * r], [x + s * r * .8, y - r * .5, z + c * r * 1.08], [x + s * r * .05, y - r * .98, z + c * r * 1.05]], [r * .3, r * .34, r * .27], { sides: 6, edgy: true });
    if (o.claws != null) k.spike(o.claws, [x + s * r * .1, y - r * .95, z + c * r * 1.05], [x - s * r * .3, y - r * 1.5, z + c * r * 1.25], r * .24, { sides: 5 });
  }
  k.tube(color, [[x - s * r * .3, y + r * .45, z + r * .5], [x - s * r * .75, y + r * .05, z + r * .75], [x - s * r * .5, y - r * .45, z + r * .95]], [r * .32, r * .34, r * .24], { sides: 6, edgy: true });
}
// A sunken socket, a lit eye that also reads from above, and an angry brow.
export function eyes(k, color, [x, y, z], r, o = {}) {
  k.both(s => {
    k.ball(o.socket ?? 0x1b1420, [s * x, y, z - r * .35], [r * 1.35, r * 1.2, r * .9], { jitter: 0, mat: GLOSS });
    k.ball(color, [s * x, y + r * .12, z + r * .12], [r * .98, r * (o.squint ?? .78), r * .72], { mat: GLOW, jitter: 0 });
    if (!o.blank) k.ball(0x1a0d12, [s * (x - r * .12), y + r * .1, z + r * .7], [r * .24, r * .42, r * .24], { detail: 0, jitter: 0 });
    if (o.brow != null && k.fine) {
      // A brow that hangs low over the nose and sweeps up to the temple.
      const lift = Math.tan((o.angry ?? 20) * Math.PI / 180) * r;
      k.tube(o.brow, [[s * (x - r * 1.25), y + r * 1.02 - lift, z + r * .62], [s * (x - r * .2), y + r * 1.22 - lift * .2, z + r * .72], [s * (x + r * 1.05), y + r * 1.3 + lift, z + r * .12], [s * (x + r * 1.75), y + r * 1.25 + lift * 1.6, z - r * .7]], [r * .3, r * .46, r * .36, r * .06], { sides: 7, jitter: .02, tip: o.browTip });
    } else if (o.brow != null) k.box(o.brow, [s * x * 1.02, y + r * 1.12, z + r * .2], [r * 2.9, r * .72, r * 1.5], { rot: [14, 0, s * (o.angry ?? 20)], jitter: .02 });
  });
}
// The turn of a weapon in the hand. Weapons are drawn with their width along x,
// but an arm swings in y/z: a quarter turn about the shaft brings the edge (+x)
// or the hammer's face forward, into the swing. Round heads and staffs do without.
export function held(rot) {
  const R = Math.PI / 180, m = new Matrix4().makeRotationFromEuler(new Euler(...rot.map(a => a * R), "YXZ"));
  const e = new Euler().setFromRotationMatrix(m.multiply(new Matrix4().makeRotationY(-Math.PI / 2)), "YXZ");
  return [e.x / R, e.y / R, e.z / R];
}
// A sword standing along +y from its grip, later turned into the hand.
export function sword(k, at, rot, L, w, o = {}) {
  const place = { at, rot };
  k.tube(o.grip ?? 0x4a2c1c, [[0, -.09 * L * 1.6, 0], [0, .05, 0]], w * .3, { n: 5, ...place });
  const mat = o.mat ?? METAL;
  k.gem(o.guard ?? 0xc99a3c, add(at, turned([0, -.17 * L, 0], rot)), w * .42, w * .7, { mat, rot });
  k.box(o.guard ?? 0xc99a3c, add(at, turned([0, .06, 0], rot)), [w * 2.7, w * .55, w * .75], { mat, rot });
  const y = .08;
  k.plate(o.blade ?? 0xc9d4de, o.shape ? o.shape(L, w, y) : [[-w * .5, y], [w * .5, y], [w * .56, y + L * .72], [0, y + L], [-w * .56, y + L * .72]], .012, { puff: w * .24, mat, jitter: .02, ...place, ...o.look, centre: [0, y + L * .5] });
  if (o.rune != null) k.plate(o.rune, [[-w * .13, y + L * .06], [w * .13, y + L * .06], [w * .1, y + L * .74], [0, y + L * .84], [-w * .1, y + L * .74]], w * .62, { mat: GLOW, ...place });
}
export const add = (a, b) => a.map((v, i) => v + b[i]);
export function turned([x, y, z], [rx, ry, rz]) {
  const R = Math.PI / 180, c = Math.cos, s = Math.sin; rx *= R; ry *= R; rz *= R;
  [x, y] = [x * c(rz) - y * s(rz), x * s(rz) + y * c(rz)];
  [y, z] = [y * c(rx) - z * s(rx), y * s(rx) + z * c(rx)];
  [x, z] = [x * c(ry) + z * s(ry), -x * s(ry) + z * c(ry)];
  return [x, y, z];
}
// Shaft along +y through the grip, so anything on top goes at `head(y)`.
export function shaft(k, color, at, rot, down, up, r, o = {}) {
  k.tube(color, [[0, -down, 0], [0, (up - down) / 2, 0], [0, up, 0]], [r * .85, r, r * .9], { n: 6, at, rot, ...o });
  return p => add(at, turned(p, rot));
}
export function bone(k, color, a, b, r, o = {}) {
  k.tube(color, [a, mix(a, b, .22), mix(a, b, .78), b], [r * 1.5, r * .8, r * .75, r * 1.35], { n: 6, ...o });
}
// A bat's wing in the x/y plane, hinged at the origin and opening towards +x.
export function wing(k, side, at, size, skin, rib, o = {}) {
  const s = side === "L" ? 1 : -1, rot = [o.tilt ?? -40, s > 0 ? (o.sweep ?? 24) : 180 - (o.sweep ?? 24), s > 0 ? (o.lift ?? 14) : (o.lift ?? 14)];
  if (s < 0) rot[0] = -rot[0];
  const P = p => p.map(v => v * size), web = [[0, .03], [.2, .24], [.52, .36], [1, .3], [.86, .06], [.7, .1], [.6, -.14], [.42, -.04], [.28, -.24], [.12, -.1], [0, -.12]].map(P);
  k.plate(skin, web, .014, { at, rot, tip: o.tip, jitter: .08 });
  for (const path of [[[0, 0], [.22, .23], [.52, .36], [1.03, .3]], [[.22, .23], [.45, .12], [.6, -.15]], [[.22, .23], [.25, 0], [.28, -.25]], [[.52, .36], [.76, .2], [.87, .05]]])
    k.tube(rib, path.map(p => [...P(p), 0]), path.map((_, i) => .034 * size * (1 - i * .22)), { n: 4, at, rot });
  k.spike(o.claw ?? 0xf0e2bf, [...P([.5, .34]), 0], [...P([.54, .52]), 0], .04 * size, { n: 4, at, rot });
}
// What goblins, orcs and trolls have at hand: [colour, lighter tip].
export const PLANKS = [[0x7a5330, 0xa87c48], [0x64432a, 0x8d683d], [0x8a633a, 0xb88f58]];
// Wood that has been about: dark along one edge, pale where the axe cut it.
const grain = (h, axis) => (x, y, z, i) => { const v = [x, y, z][axis]; return Math.abs(v) > h * .46 ? [0xd2ab6e, .5] : i % 8 < 3 ? [0x3f2814, .42] : [0, 0]; };
export const BARK = 0x5b4029, HEARTWOOD = 0xc9a468, ROPE = 0xb79d66, MOSS = 0x4f7328, LICHEN = 0x8fab4c, IVORY = 0xe6d7ae;
// Planks lying front to back over a shoulder, like shingles; angles from straight up.
export function shingles(k, [x, y, z], r, [w, thick, long], angles) {
  angles.forEach((a, i) => {
    const [color, tip] = PLANKS[i % 3], t = a * Math.PI / 180;
    k.box(color, [x + Math.sin(t) * r, y + Math.cos(t) * r, z], [w, thick, long * (i % 2 ? .86 : 1)], { rot: [i % 2 ? 4 : -3, 0, -a], tip, chamfer: thick * .3, paint: k.fine && grain(long * (i % 2 ? .86 : 1), 2) });
  });
}
// Planks standing around a body like the staves of a barrel; angles from the front.
export function staves(k, [x, y, z], [rx, rz], [w, h, thick], angles, lean = 0) {
  angles.forEach((a, i) => {
    const [color, tip] = PLANKS[i % 3], t = a * Math.PI / 180;
    k.box(color, [x + Math.sin(t) * rx, y + (i % 2 ? .012 : -.008), z + Math.cos(t) * rz], [w, h * (i % 2 ? 1.1 : .96), thick], { rot: [lean, a, 0], tip, chamfer: thick * .3, paint: k.fine && grain(h * (i % 2 ? 1.1 : .96), 1) });
  });
}
// Something thin that grows: a leaf folded along its rib or a feather, along +y from
// `at`. `half` is its half width at even steps, `curl` bends the point out of the plane.
export function blade(k, at, rot, size, half, color, tip, o = {}) {
  const n = half.length - 1, p = [], f = [], fold = o.fold ?? .3, curl = o.curl ?? .16, thin = o.thin ?? .03;
  half.forEach((w, i) => {
    const y = i / n, z = -curl * y * y, x = (o.bend || 0) * y * y;
    p.push([x, y, z], [x - w, y - w * .12, z + w * fold], [x + w, y - w * .12, z + w * fold], [x, y, z - thin]);
  });
  for (let i = 0; i < n; i++) for (const [a, b] of [[0, 1], [2, 0], [1, 3], [3, 2]]) f.push([i * 4 + a, i * 4 + b, i * 4 + 4 + b], [i * 4 + a, i * 4 + 4 + b, i * 4 + 4 + a]);
  k.add(color, p.map(a => a.map(v => v * size)), f, { at, rot, tip, jitter: .06, paint: o.paint && ((x, y, z, i) => o.paint(i / 4 / n, i % 4 === 1 || i % 4 === 2)) });
}
export const LEAF = [.02, .23, .33, .3, .17, 0], FERN = [.03, .2, .15, .22, .12, .15, .05, 0], OAK = [.03, .1, .24, .14, .28, .15, .18, 0];
export function leaf(k, at, rot, size, color = 0x5f8f2f, tip = 0xa3c455, half = LEAF) {
  blade(k, at, rot, size, half, color, tip, { paint: (t, rim) => rim ? [tip, .3 * t] : [0x33501c, .28 * (1 - t)] });
}
// Barred like a hawk's or an owl's, with a pale quill.
export function feather(k, at, rot, size, color, bar, o = {}) {
  blade(k, at, rot, size, [.02, .085, .115, .125, .12, .1, 0], color, null, { fold: .12, curl: .2, thin: .02, ...o, paint: (t, rim) => rim ? [bar, Math.round(t * 6) % 2 ? .85 : 0] : [IVORY, .5] });
}
// A twisted rope tied round something: a ring whose strands are painted on.
export function rope(k, at, R, r, o = {}) {
  k.ring(o.color ?? ROPE, at, R, r, { sides: Math.max(12, Math.min(18, Math.round(R * 60))), jitter: .02, ...o, paint: (x, y, z) => [0x6e5630, Math.sin(Math.atan2(y, x) * Math.round(R * 46) + Math.atan2(z, Math.hypot(x, y) - R)) > .2 ? .55 : 0] });
}
// A long ear, cupped forward and drooping a little at the point, along +x (or -x) from `at`.
export function ear(k, s, at, rot, size, skin, tip, inner, o = {}) {
  const half = [.16, .24, .25, .2, .13, .06, 0], n = half.length - 1, across = [-1, -.55, 0, .55, 1], p = [], f = [];
  half.forEach((w, i) => {
    const t = i / n, x = s * t, y = Math.sin(t * 2.6) * .16 * (o.rise ?? 1) - t * .06, z = -.1 * t * t;
    for (const v of across) p.push([x, y + v * w - w * .15, z + (v * v - 1) * w * .42]);
    for (const v of [-.55, 0, .55]) p.push([x, y + v * w - w * .15, z + (v * v - 1) * w * .42 - .05 - w * .2]);
  });
  const around = [0, 1, 2, 3, 4, 7, 6, 5];
  for (let i = 0; i < n; i++) around.forEach((a, j) => { const b = around[(j + 1) % 8]; f.push([i * 8 + a, i * 8 + b, i * 8 + 8 + b], [i * 8 + a, i * 8 + 8 + b, i * 8 + 8 + a]); });
  f.push(around);
  k.add(skin, p.map(a => a.map(v => v * size)), f, { at, rot, jitter: .02, tip, paint: (x, y, z, i) => i % 8 > 0 && i % 8 < 4 ? [inner, i >= n * 8 ? 0 : .85] : [tip, .15 + .5 * Math.abs(x) / size] });
}
// The head goblins and shamans share: broad above, a pointed chin, cheeks, a long hooked
// nose and a crooked grin. `y` lifts it.
export function goblinHead(k, y, skin, light, o = {}) {
  const pale = 0x9fcb4a, dark = 0x4a7a20;
  k.on("head").loft(skin, [[.79 + y, .045, .05, 0, .2], [.825 + y, .115, .115, 0, .165], [.89 + y, .185, .185, 0, .12], [.98 + y, .228, .226, 0, .1], [1.07 + y, .215, .218, 0, .09], [1.15 + y, .135, .145, 0, .08], [1.185 + y, .03, .03, 0, .075]], { tip: light, sides: 16, paint: (x, h, z) => z > .24 && h < .93 + y ? [pale, .45] : [dark, h < .85 + y ? .3 : 0] });
  k.both(s => {
    k.ball(pale, [s * .125, .925 + y, .235], [.075, .058, .065], { fine: 1, tip: light });
    k.ball(skin, [s * .036, .925 + y, .335], [.032, .026, .036], { fine: 1 });
  });
  k.tube(0x8dbd3d, [[0, 1.035 + y, .29], [0, 1.0 + y, .36], [0, .945 + y, .415], [0, .885 + y, .42], [0, .85 + y, .395]], [.03, .042, .046, .034, .008], { sides: 9, tip: 0xb2d85c });
  k.tube(o.mouth ?? 0x4a1712, [[-.105, .892 + y, .272], [-.055, .862 + y, .313], [.01, .857 + y, .325], [.065, .868 + y, .31], [.115, .905 + y, .262]], [.008, .017, .019, .017, .006], { sides: 6, jitter: 0 });
  for (const [x, h] of o.teeth || []) k.spike(0xfff1cf, [x, .852 + y, .312], [x * 1.05, .852 + h + y, .338], .017, { sides: 5 });
  k.ball(0xb2d85c, [.15, .985 + y, .262], .016, { fine: 0 });
}
// Rings painted round a horn; the point stays clean.
export const horn = (x, y, z, i) => [0x6b4d2c, i % 16 < 8 && i < 32 ? .35 : 0];
// A small skull taken as a trophy, facing +z, turned `turn` degrees; `glow` lights its eyes.
export function trophy(k, at, r, turn = 0, glow) {
  const part = (color, p, size, o = {}) => k.ball(color, add(at, turned(p.map(v => v * r), [0, turn, 0])), [].concat(size).map(v => v * r), { fine: 1, jitter: .02, rot: [0, turn, 0], ...o });
  part(IVORY, [0, .15, 0], [.95, .9, .85], { tip: 0xfffbe8 }); part(IVORY, [0, -.62, .25], [.6, .42, .55]);
  k.both(s => { part(0x231512, [s * .4, .08, .68], [.3, .32, .22], { fine: 0 }); if (glow) part(glow, [s * .4, .08, .86], .17, { fine: 0, mat: GLOW }); });
  part(0x231512, [0, -.3, .82], [.11, .17, .08], { fine: 0 });
}
// A branch with its twigs, ending in leaves.
export function branch(k, from, to, r, size = .12, o = {}) {
  const side = to[0] < from[0] ? -1 : 1, fork = mix(from, to, .55), twig = add(fork, [-side * size * .7, size * .9, 0]);
  k.tube(o.color ?? BARK, [from, fork, to], [r, r * .7, r * .35], { n: 5, tip: o.tip });
  k.tube(o.color ?? BARK, [fork, twig], [r * .55, r * .25], { n: 4, tip: o.tip });
  if (o.bare) return;
  leaf(k, to, [-30, 0, side * -50], size * 1.15);
  leaf(k, to, [-50, 0, side * 25], size * 1.1, 0x7a9a38);
  leaf(k, to, [20, 0, side * -10], size * .9, 0x6f9a34);
  leaf(k, twig, [-40, 0, side * 40], size * .95);
}
