// The cliff the cave runs into: it stands across the top of the map and on past both
// sides of the screen. world.js raises the ground behind it, so the woods go on up there.
import { Kit } from "./kit.js";

const ROCK = 0x57564f, ROCKDARK = 0x43443f, ROCKTIP = 0x98968a, MOSSDEEP = 0x33502c, MOSSLIGHT = 0x63803f, ROOT = 0x5f4630;
const ease = (from, to, v) => { const t = Math.max(0, Math.min(1, (v - from) / (to - from))); return t * t * (3 - 2 * t); };
// Where its foot runs and how high it stands above the forest floor. It bends in a little
// at the sides and is lower there, so that the pines on it are in the picture.
export const cliffFoot = x => -8.95 + ease(7.5, 16, Math.abs(x)) * 1.3 + Math.sin(x * .7 + 1.6) * .16 * ease(2, 5, Math.abs(x));
export const cliffHeight = x => 4.6 - ease(2.5, 6.5, Math.abs(x)) * 1.6 + Math.sin(x * .45 + .6) * .25 + Math.sin(x * 1.1 + 2) * .25;
// How far up the ground has come at a point, hidden behind the stone.
export const cliffRise = (x, z) => ease(.75, 1.75, cliffFoot(x) - z) * (cliffHeight(x) - .15);

// Pillars of stone side by side, each of two or three blocks that step back as they go up.
export function cliff(reach = 34) {
  const k = new Kit(), FLOOR = -.35;
  k.seed = 43;
  const r = (from, to) => from + k.random() * (to - from);
  const moss = (x, y, z, w) => k.ball(MOSSDEEP, [x, y, z], [w, w * .3, w * .7], { rough: .5, detail: 1, tip: MOSSLIGHT, jitter: .14 });
  // Over the mouth one run of its own, so that no gap opens beside it.
  for (const [from, to] of [[-reach, -1.55], [-1.75, 1.75], [1.55, reach]]) for (let left = from; left < to - .1;) {
    // Out where the mist has it the stones can be big.
    const far = Math.abs(left + .8) > 17, rest = to - left, wide = far ? r(2, 3) : r(1.05, 1.9), w = rest < wide + .8 ? Math.min(rest, 2.2) : wide, x = left + w / 2, foot = cliffFoot(x), high = cliffHeight(x) + r(-.3, .4);
    left += w * .93;
    const mouth = to === 1.75, out = r(-.12, .3), cuts = mouth ? [3.3, high] : k.random() < .4 && !far ? [high * r(.5, .68), high] : [high * r(.26, .38), high * r(.6, .74), high];
    let y = mouth ? 2.5 : 0;
    cuts.forEach((top, i) => {
      const back = (mouth ? .75 : .05) + top / 4.7 * .75 - out + r(-.08, .08), deep = 1.7, tall = top - y + .3;
      k.box(k.random() < .35 ? ROCKDARK : ROCK, [x, FLOOR + top - tall / 2, foot - back - deep / 2 + .45], [w * r(1, 1.1), tall, deep], { rot: [r(-4, 1), r(-9, 9), r(-3, 3)], chamfer: Math.min(.2, w * .14), top: [r(.86, .95), .9], tip: ROCKTIP, jitter: .12 });
      if (!far && k.random() < .55) moss(x + r(-.3, .3) * w, FLOOR + top + .02, foot - back + .1, w * r(.3, .48));
      y = top;
    });
    if (far || mouth) continue;
    // Fallen stone at its foot, but none in the way of the kerb.
    if (k.random() < .6) { const s = r(.22, .5); k.ball(ROCK, [x + r(-.4, .4), FLOOR + s * .4, foot + .5 + s * .2], [s, s * .8, s * .8], { rough: .3, tip: ROCKTIP, jitter: .1 }); }
  }
  // Roots of the pines, let down over the edge.
  for (const [x, l, lean] of [[-6.9, 2.1, .4], [-6.4, 1.3, -.3], [-3.5, 1.7, -.4], [-3.1, 1, .3], [3.6, 2, .4], [4.05, 1.2, -.2], [7.6, 1.8, -.4], [-9.8, 1.6, .3], [10.4, 2, -.4]]) {
    const top = FLOOR + cliffHeight(x) + .25, z = cliffFoot(x) - .75;
    k.tube(ROOT, [[x - lean * .5, top, z - .8], [x, top + .06, z + .22], [x + lean * .4, top - l * .5, z + .55], [x + lean, top - l, z + .72]], [.13, .11, .075, .015], { n: 5, tip: 0x94714c });
  }
  return k;
}
