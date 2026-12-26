// The snare, the mud, the net and the Spell Breaker: flat on the path, for creatures walk over them. Each carries
// both of its looks, on the joints `set` and `used` (render/looks.js takes one away).
import { Kit, METAL, GLOSS, GLOW } from "./kit.js";
import { moving, round } from "./towers-stone.js";

const IRON = 0x59636f, SHINE = 0xaab4c0, WOOD = 0x8a5632, LIGHT = 0xb87a45;
const look = (k, name) => moving(k, name, [0, 0, 0]);
const ground = () => { const k = new Kit(); k.joint("body", null, [0, 0, 0]).on("body"); return k; };

// Two toothed half rings on a hinge, `up` degrees from lying flat.
function jaws(k, up) {
  const A = up * Math.PI / 180, R = .37;
  for (const s of [-1, 1]) {
    const at = (a, r, lift = 0) => { const z = Math.sin(a) * r; return [Math.cos(a) * r, .07 + z * Math.sin(A) + lift * Math.cos(A), s * (z * Math.cos(A) - lift * Math.sin(A))]; };
    k.tube(IRON, Array.from({ length: 9 }, (_, i) => at(i / 8 * Math.PI, R)), .034, { n: 5, mat: METAL, tip: SHINE });
    for (let i = 0; i < 6; i++) { const a = (i + (s > 0 ? .75 : .35)) / 6.1 * Math.PI; k.spike(0xe8eef4, at(a, R), at(a, R - .035, .15), .032, { n: 4, mat: METAL }); }
  }
}
export function snare() {
  const k = ground(), leaf = [0x6f8f3a, 0xa9702e, 0x8aa544];
  k.loft(0x5d4a34, [[0, .43], [.022, .4]], { n: 11, tip: 0x7a6446, jitter: .12 });
  k.box(IRON, [0, .05, 0], [.86, .035, .08], { mat: METAL, chamfer: .01 });
  for (const s of [-1, 1]) k.ball(SHINE, [s * .39, .075, 0], .05, { mat: METAL, detail: 0 });
  k.tube(IRON, [[.41, .06, .02], [.45, .05, .2], [.36, .05, .38]], .02, { n: 4, mat: METAL });
  k.spike(WOOD, [.36, .2, .4], [.35, -.02, .37], .045, { n: 5, tip: LIGHT });
  round(7, .4, (x, z, a, i) => k.box(leaf[i % 3], [x, .035, z], [.1, .012, .06], { rot: [0, a * 1.7, 8], jitter: .15 }), .4);
  look(k, "set"); jaws(k, 8);
  k.loft(0xb8402c, [[.06, .12], [.085, .1]], { n: 8, mat: METAL, tip: 0xe0604a });
  look(k, "used"); jaws(k, 74);
  return k.tower("snare", { Fire: { seconds: .3 } });
}
export function mud() {
  const k = ground(), WET = 0x4a2c18, CLOD = 0x6e4526;
  const pool = (color, size, y, o) => { for (const [x, z, r] of [[0, 0, .5], [-.32, .2, .34], [.33, -.2, .35], [.2, .34, .28], [-.24, -.33, .3]]) k.loft(color, [[y - .02, r * size], [y, r * size * .95]], { n: 11, at: [x, 0, z], jitter: .07, ...o }); };
  // It spills over its tile, for it slows everyone who comes near its middle. A dry, crumbling rim, thick mud in it and a few wet spots that catch the light.
  pool(0x8a6540, 1.16, .02, { tip: 0xa27c50, jitter: .12 });
  pool(CLOD, 1, .036, { tip: 0x7c5030, jitter: .1 });
  pool(WET, .84, .046, { tip: 0x5c3820 });
  for (const [x, z, r] of [[-.62, -.2, .09], [.6, .22, .1], [-.05, .7, .08], [.08, -.66, .1], [.5, .55, .06], [-.56, .5, .05]]) k.loft(CLOD, [[.012, r], [.03, r * .8]], { n: 8, at: [x, 0, z], jitter: .1, tip: 0x7c5030 });
  for (const [x, z, r] of [[-.2, .16, .18], [.3, -.2, .14], [.16, .32, .1], [-.2, -.34, .09]]) k.loft(0x3a2212, [[.04, r], [.052, r * .92]], { n: 9, at: [x, 0, z], mat: GLOSS, tip: 0x8a6448, jitter: .05 });
  // Clods pushed up round it, prints of those who came through, and bubbles.
  round(11, .57, (x, z, a, i) => k.ball(i % 2 ? CLOD : 0x7d5230, [x, .035, z], [.05 + i % 3 * .014, .035 + i % 2 * .012, .045], { rot: [0, a * 57, 0], tip: 0x9a6c42, jitter: .16 }), .5);
  for (const [x, z, a] of [[.02, -.36, 10], [-.1, -.1, -8], [.12, .06, 14], [-.02, .36, -6]]) k.loft(0x2c190d, [[.05, .052], [.055, .044]], { n: 8, at: [x, 0, z], rot: [0, a, 0] });
  for (const [x, z, r] of [[-.38, .2, .042], [-.31, .27, .026], [.42, -.1, .036]]) k.ball(0x7a5234, [x, .055, z], [r, r * .8, r], { mat: GLOSS, tip: 0xb08a62 });
  k.both(s => { for (const [x, z, h] of [[.62, -.02, .2], [.65, .04, .15]]) k.spike(0x7f8a3c, [s * x, .01, z - s * .24], [s * (x + .04), h, z - s * .26], .015, { n: 4, tip: 0xb0ac58 }); });
  look(k, "set");
  look(k, "used");
  for (const x of [-.13, .13]) k.box(x > 0 ? WOOD : 0x9c6438, [x, .1, x * .2], [.23, .05, 1.3], { rot: [0, x * 14, 0], chamfer: .012, tip: LIGHT, jitter: .12 });
  for (const z of [-.46, .46]) k.box(0x6b4024, [0, .135, z], [.5, .03, .07], { chamfer: .008, tip: LIGHT });
  return k.tower("mud", { Fire: { seconds: .3 } });
}
// A net pegged down over the path; when a troll wants to throw there it goes up on four poles.
const ROPE = 0xe2c88e, CORD = 0xb08a52;
function ropes(k, at) {
  const line = (u, v) => k.tube(u === null ? ROPE : CORD, Array.from({ length: 7 }, (_, i) => { const w = i / 3 - 1; return u === null ? at(w, v) : at(u, w); }), .021, { n: 4, tip: 0xf4e2b4 });
  for (const w of [-1, -.6, -.2, .2, .6, 1]) line(null, w), line(w, null);
}
export function net() {
  const k = ground(), corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  look(k, "set");
  // Its middle lies loose, its corners are held by pegs with a red rag.
  ropes(k, (u, v) => [u * .43, .05 + .035 * Math.cos(u * 5) * Math.cos(v * 4), v * .43]);
  for (const [u, v] of corners) { k.spike(WOOD, [u * .40, -.01, v * .40], [u * .47, .2, v * .47], .035, { n: 5, tip: LIGHT }); k.ball(0xc8412f, [u * .46, .16, v * .46], [.05, .03, .05], { detail: 0 }); }
  look(k, "used");
  ropes(k, (u, v) => [u * .46, 1.42 - .24 * (1 - u * u) * (1 - v * v), v * .46]);
  for (const [u, v] of corners) {
    k.tube(WOOD, [[u * .47, 0, v * .47], [u * .48, .75, v * .48], [u * .46, 1.5, v * .46]], .035, { n: 6, tip: LIGHT });
    k.ball(0xc8412f, [u * .46, 1.5, v * .46], [.06, .045, .06], { detail: 0 });
  }
  return k.tower("net", { Fire: { seconds: .3 } });
}
// A ring of standing stones round a dark crystal, which rises and glows once it breaks a spell.
export function breaker() {
  const k = ground(), STONE = 0x5b5470, EDGE = 0x8f86ad, VIOLET = 0x9a5ce6, BRIGHT = 0xe3c8ff;
  k.loft(STONE, [[0, .46], [.03, .44], [.05, .36]], { n: 10, tip: EDGE, jitter: .1 });
  k.loft(0x2f2744, [[.05, .3], [.062, .28]], { n: 10 });
  round(6, .38, (x, z, a, i) => k.box(i % 2 ? STONE : 0x6d6488, [x, .1, z], [.1, .14 + i % 3 * .03, .08], { rot: [0, a, i % 2 ? 7 : -6], chamfer: .015, tip: EDGE, jitter: .1 }));
  look(k, "set");
  k.gem(0x5f3a96, [0, .11, 0], .1, .26, { rot: [90, 30, 0], tip: VIOLET });
  round(6, .22, (x, z) => k.ball(VIOLET, [x, .062, z], [.03, .012, .03], { detail: 0 }), .5);
  look(k, "used");
  k.gem(VIOLET, [0, .52, 0], .13, .5, { tip: BRIGHT });
  round(6, .22, (x, z) => k.ball(BRIGHT, [x, .066, z], [.04, .015, .04], { detail: 0, mat: GLOW }), .5);
  round(3, .27, (x, z, a, i) => k.box(EDGE, [x, .42 + i * .1, z], [.07, .06, .06], { rot: [20, a, 25], chamfer: .012, tip: BRIGHT }));
  return k.tower("breaker", { Fire: { seconds: .3 } });
}
