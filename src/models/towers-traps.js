// The snare and the puddle: flat on the path, for creatures walk over them. Each carries
// both of its looks, on the joints `set` and `used` (render/looks.js takes one away).
import { Kit, METAL, GLOSS } from "./kit.js";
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
export function puddle() {
  const k = ground();
  const pool = (color, size, y, o) => { for (const [x, z, r] of [[0, 0, .36], [-.2, .13, .25], [.21, -.12, .26], [.12, .22, .2], [-.15, -.21, .21]]) k.loft(color, [[y - .02, r * size], [y, r * size * .95]], { n: 11, at: [x, 0, z], jitter: .05, ...o }); };
  pool(0x5a4026, 1.12, .022, { tip: 0x7a5a38 });
  pool(0x3f7f96, .93, .038, { mat: GLOSS, tip: 0x6fc0d2 });
  k.ring(0xc4ecf2, [-.05, .042, .02], .16, .008, { n: 14, m: 3, mat: GLOSS }); k.ring(0xc4ecf2, [.2, .042, -.13], .08, .007, { n: 12, m: 3, mat: GLOSS });
  for (const [x, z, r] of [[.42, .18, .06], [-.42, -.1, .07], [-.36, .32, .05], [.33, -.35, .055]]) k.ball(0x9d9384, [x, .03, z], [r, r * .7, r], { tip: 0xc9bfaa, jitter: .1 });
  k.both(s => { for (const [x, z, h] of [[.4, -.02, .26], [.43, .03, .2], [.37, .05, .17]]) k.spike(0x6f8f3a, [s * x, .01, z - s * .22], [s * (x + .04), h, z - s * .24], .016, { n: 4, tip: 0xa8c45a }); });
  look(k, "set");
  look(k, "used");
  for (const x of [-.13, .13]) k.box(x > 0 ? WOOD : 0x9c6438, [x, .1, x * .2], [.23, .05, 1], { rot: [0, x * 14, 0], chamfer: .012, tip: LIGHT, jitter: .12 });
  for (const z of [-.33, .33]) k.box(0x6b4024, [0, .135, z], [.5, .03, .07], { chamfer: .008, tip: LIGHT });
  return k.tower("puddle", { Fire: { seconds: .3 } });
}
