// The mountain the cave runs into. Its foot is a cliff in ledges across the top of the map,
// coming forward in a spur on both sides; steep peaks stand close behind it, and paler
// ranges behind those. The camera looks almost straight down, so height moves things up
// the screen by about half of it: only what is low or near the foot is in the picture.
// world.js raises the ground behind the foot.
import { Kit } from "./kit.js";

const ROCK = 0x57564f, ROCKDARK = 0x43443f, ROCKTIP = 0x98968a, MOSSDEEP = 0x33502c, MOSSLIGHT = 0x63803f, ROOT = 0x5f4630, SNOW = 0xcfdde2, SNOWTIP = 0xf4f8f6;
const ease = (from, to, v) => { const t = Math.max(0, Math.min(1, (v - from) / (to - from))); return t * t * (3 - 2 * t); };
// Where its foot runs and how high the ledge above it stands over the forest floor.
export const cliffFoot = x => -8.95 + ease(7.5, 17, Math.abs(x)) * 4 + Math.sin(x * .7 + 1.6) * .16 * ease(2, 5, Math.abs(x));
export const cliffHeight = x => 3.3 - ease(1.5, 3, Math.abs(x)) * 1.9 + Math.sin(x * .9 + .6) * .3 + Math.sin(x * 2.1 + 2) * .2;
// How far up the ground has come at a point, hidden behind the stone.
export const cliffRise = (x, z) => ease(.75, 1.75, cliffFoot(x) - z) * 1.1;

// Peaks: x, how far behind the foot, height, reach. The one over the cave starts above it.
const PEAKS = [
  // Over the cave and to both sides of it.
  [.5, 2.1, 1.8, 1.5, 2.6], [-3.5, 1.35, 3.35, 2], [3.7, 1.3, 3.5, 2.1], [-6.1, 1.6, 4.2, 2.5], [6.8, 1.35, 3.3, 2.3],
  // The spurs.
  [-9.4, 1.9, 4, 2.8], [-12.6, 2.4, 5.6, 3.5], [9.9, 1.8, 4.1, 2.8], [13.2, 2.3, 5.4, 3.6], [-16.6, 2.8, 5.4, 3.6], [17.4, 2.8, 5.2, 3.7]
];
// Ranges further off, in the colours of the haze.
const RANGES = [[0x3f5a5c, 0x6d8b8b, 4, 3.9, 3, 18], [0x4a6a6a, 0x86a3a2, 7, 4.6, 4.2, 26]];

// A peak of stone in layers, each stepping back from the one below, ribs running down it.
function peak(k, [x, z], high, reach, { snow = false, n = 10, layers = [[ROCKDARK, ROCKTIP], [ROCK, ROCKTIP], [ROCK, 0xa9a79b]], floor = -.35 } = {}) {
  const r = (from, to) => from + k.random() * (to - from), turn = r(0, 1);
  const ribs = [...Array(n)].map((_, i) => (i % 2 ? .8 : 1.14) + r(-.1, .1)), lifts = ribs.map(() => r(-.045, .045));
  const at = (i, t, wide, out = 1) => { const a = (i + turn) / n * Math.PI * 2, R = reach * wide * (1 + (ribs[i] - 1) * (1 - t * .6)) * out; return [x + Math.sin(a) * R, floor + high * (t + (t && t < 1 ? lifts[i] : 0)), z + Math.cos(a) * R]; };
  const skin = (color, tip, rings) => {
    const p = [], f = [];
    for (const ring of rings) for (let i = 0; i < n; i++) p.push(ring(i));
    for (let m = 1; m < rings.length; m++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, q = m * n; f.push([q - n + i, q - n + j, q + j], [q - n + i, q + j, q + i]); }
    k.add(color, p, f, { tip, jitter: .13 });
  };
  const steps = layers.length === 1 ? [[0, 1, 1, .02]] : [[0, 1, .32, .76], [.34, .64, .56, .47], [.58, .39, 1, .02]];
  layers.forEach(([color, tip], i) => {
    const [low, wide, top, thin] = steps[i], next = steps[i + 1];
    // The ledge on top of a layer runs in under the next one.
    skin(color, tip, [j => at(j, low, wide), j => at(j, top, thin), ...(next ? [j => at(j, next[0], next[1] * .9)] : [])]);
  });
  // Snow on the top one, further down on every other rib.
  if (snow) skin(SNOW, SNOWTIP, [j => { const t = j % 2 ? .6 : .76; return at(j, t, .39 - (t - .58) * .88, 1.07); }, j => at(j, 1.02, .01)]);
}

export function cliff(reach = 30) {
  const k = new Kit(), FLOOR = -.35;
  k.seed = 43;
  const r = (from, to) => from + k.random() * (to - from);
  const moss = (x, y, z, w) => k.ball(MOSSDEEP, [x, y, z], [w, w * .3, w * .7], { rough: .5, detail: 1, tip: MOSSLIGHT, jitter: .14 });
  // The ledges at its foot: slabs of uneven width. Over the mouth one run of its own, so
  // that no gap opens beside it.
  for (const [from, to] of [[-reach, -1.55], [-1.75, 1.75], [1.55, reach]]) for (let left = from; left < to - .1;) {
    // Out where the mist has it the stones can be big.
    const far = Math.abs(left + .8) > 15, rest = to - left, wide = far ? r(2.4, 3.6) : r(.95, 2.3), w = rest < wide + .8 ? Math.min(rest, 2.2) : wide, x = left + w / 2, foot = cliffFoot(x), high = cliffHeight(x) + r(-.35, .35);
    left += w * .93;
    const mouth = to === 1.75, out = r(-.15, .4), cuts = mouth ? [high] : [high * r(.42, .62), high];
    let y = mouth ? 2.5 : 0;
    cuts.forEach((top, i) => {
      const back = (mouth ? .75 : .05) + i * r(.4, .65) - out + r(-.08, .08), deep = 1.7, tall = top - y + .3;
      k.box(k.random() < .35 ? ROCKDARK : ROCK, [x, FLOOR + top - tall / 2, foot - back - deep / 2 + .45], [w * r(1, 1.1), tall, deep], { rot: [r(-4, 1), r(-12, 12) - Math.sign(x) * ease(8, 12, Math.abs(x)) * 22, r(-5, 5)], chamfer: Math.min(.2, w * .14), top: [r(.82, .95), .9], tip: ROCKTIP, jitter: .12 });
      if (!far && k.random() < .4) moss(x + r(-.3, .3) * w, FLOOR + top + .02, foot - back + .1, w * r(.25, .4));
      y = top;
    });
    if (far || mouth) continue;
    // Fallen stone at its foot, but none in the way of the kerb.
    if (k.random() < .6) { const s = r(.22, .5); k.ball(ROCK, [x + r(-.4, .4), FLOOR + s * .4, foot + .5 + s * .2], [s, s * .8, s * .8], { rough: .3, tip: ROCKTIP, jitter: .1 }); }
  }
  for (const [x, back, high, wide, floor] of PEAKS) peak(k, [x, cliffFoot(x) - back], high, wide, { snow: true, floor });
  for (const [low, tip, back, high, wide, side] of RANGES) for (let x = -side; x <= side; x += wide * r(.75, 1.05)) peak(k, [x, -8.95 - back + r(-.5, .5)], high * r(.75, 1.2), wide * r(.8, 1.1), { n: 7, layers: [[low, tip]] });
  // Roots of the pines, let down over the edge.
  for (const [x, l, lean] of [[-6.9, 1.4, .4], [-4.9, 1.1, -.3], [5.4, 1.4, .4], [8.4, 1.2, -.4], [-10.6, 1.4, .3]]) {
    const top = FLOOR + cliffHeight(x) + .15, z = cliffFoot(x) - .4;
    k.tube(ROOT, [[x - lean * .5, top, z - .8], [x, top + .06, z + .22], [x + lean * .4, top - l * .5, z + .55], [x + lean, top - l, z + .72]], [.13, .11, .075, .015], { n: 5, tip: 0x94714c });
  }
  return k;
}
