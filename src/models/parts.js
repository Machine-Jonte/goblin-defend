// Bits and pieces the creatures, the portals and the props have in common.
import { GLOW } from "./kit.js";

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const flip = (p, s) => [p[0] * s, p[1], p[2]];
export { mix, flip };

export const add = (a, b) => a.map((v, i) => v + b[i]);
export function turned([x, y, z], [rx, ry, rz]) {
  const R = Math.PI / 180, c = Math.cos, s = Math.sin; rx *= R; ry *= R; rz *= R;
  [x, y] = [x * c(rz) - y * s(rz), x * s(rz) + y * c(rz)];
  [y, z] = [y * c(rx) - z * s(rx), y * s(rx) + z * c(rx)];
  [x, z] = [x * c(ry) + z * s(ry), -x * s(ry) + z * c(ry)];
  return [x, y, z];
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
