// The mountain the cave runs into: a face of huge blocks across the top of the map, coming
// forward in a spur on both sides, that goes up in rows and off the top of the screen. The
// camera looks almost straight down, so an upright wall would hardly show: every block
// leans back, and each row stands well behind the one below it.
// world.js raises the ground behind the foot.
import { Kit } from "./kit.js";

// The stone of the cave's mouth in a few shades, dark at the foot of a block and light on top.
const STONES = [[0x43443f, 0x98968a], [0x4a4a44, 0xa9a698], [0x3a3c39, 0x82827a], [0x4b4841, 0xa39c8b]];
const FLOOR = -.35;
const ease = (from, to, v) => { const t = Math.max(0, Math.min(1, (v - from) / (to - from))); return t * t * (3 - 2 * t); };
// Where its foot runs.
export const cliffFoot = x => -8.95 + ease(7.5, 17, Math.abs(x)) * 4 + Math.sin(x * .7 + 1.6) * .16 * ease(2, 5, Math.abs(x));
// How far up the ground has come at a point, hidden behind the stone.
export const cliffRise = (x, z) => ease(.75, 1.75, cliffFoot(x) - z) * 1.1;

// The rows from the foot up: how far behind the foot, where the stone starts and ends,
// how wide the blocks are and how deep.
const ROWS = [
  { back: 0, floor: FLOOR, top: 2.5, wide: [2.5, 3.5], deep: 2.6 },
  { back: 1.7, floor: .6, top: 5, wide: [3.4, 4.8], deep: 3.4 },
  { back: 4, floor: 2.4, top: 8.2, wide: [4, 5.8], deep: 4.2 },
  { back: 7, floor: 4.6, top: 12, wide: [4.8, 6.6], deep: 5 }
];

// One block, its front foot at z: a slab with broken corners, leaning back, with a ledge
// where the upper part has split off.
function block(k, x, z, floor, high, wide, deep, turn = 0) {
  const r = (from, to) => from + k.random() * (to - from), p = [], f = [], n = 8;
  const W = wide / 2, D = deep / 2, cut = () => r(.2, .75), foot = [];
  for (const [i, j] of [[1, -1], [1, 1], [-1, 1], [-1, -1]]) {
    const a = [i * W, j * D * (1 - cut())], b = [i * W * (1 - cut()), j * D];
    foot.push(...(i * j > 0 ? [a, b] : [b, a]));
  }
  const split = r(.42, .6), slope = r(-.13, .13), sin = Math.sin(turn), cos = Math.cos(turn);
  for (const [t, size, tilt] of [[0, 1, 0], [split, .95, .6], [split + .05, .76, .6], [.88, .68, 1], [1, .42, 1]]) for (const [u, v] of foot) {
    const a = u * size * r(.93, 1.07), b = v * size * r(.9, 1.1) - t * high * .34;
    p.push([x + a * cos + b * sin, floor + high * (t + (slope * u / W + r(-.02, .02)) * tilt), z - D + b * cos - a * sin]);
  }
  for (let m = n; m < p.length; m += n) for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push([m - n + i, m - n + j, m + j], [m - n + i, m + j, m + i]); }
  f.push([...Array(n).keys()].map(i => p.length - n + i));
  const [low, tip] = STONES[Math.floor(k.random() * STONES.length)];
  k.add(low, p, f, { tip, jitter: .15 });
}

export function cliff(reach = 26) {
  const k = new Kit();
  k.seed = 43;
  const r = (from, to) => from + k.random() * (to - from);
  ROWS.forEach(({ back, floor, top, wide, deep }, row) => {
    // The first one leaves the cave free: over the mouth stands a block of its own.
    for (const side of row ? [0] : [-1, 1]) for (let from = side ? 1.75 : -reach; from < reach;) {
      const w = r(...wide), at = from + w / 2, x = side ? side * at : at;
      from += w * .86;
      const z = cliffFoot(x) - back + (row ? r(-.7, .7) : r(-.5, .4));
      // The spurs face the board.
      block(k, x, z, floor, (top - floor) * r(.85, 1.15), w, deep, -Math.sign(x) * ease(8, 13, Math.abs(x)) * .4 + r(-.1, .1));
    }
  });
  block(k, .1, -9.55, 2.6, 2.6, 4.4, 2.6);
  // What has broken off it, in heaps, but none in the way of the kerb.
  for (const [x, out, s] of [[-7.5, .5, 1.5], [-6.6, .25, .8], [-3.9, .3, .9], [4.9, .35, 1.2], [8.3, .5, 1.7], [9.4, .7, .9], [-11.2, .6, 1.8], [12.2, .6, 1.6]]) block(k, x, cliffFoot(x) + out, FLOOR - .1, s * .75, s, s * .9, r(-.6, .6));
  return k;
}
