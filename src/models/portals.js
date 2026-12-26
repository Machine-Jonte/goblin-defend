// The cave the goblins come out of, 1.1 to each side and 2.5 high for the biggest of them.
import { Group, Mesh } from "../vendor/three/three.module.js";
import { Kit, unitMaterial } from "./kit.js";
import { group, skull } from "./scenery.js";

const DEG = 180 / Math.PI;
const ROCK = 0x57564f, ROCKDARK = 0x43443f, ROCKTIP = 0x98968a, MOSSDEEP = 0x33502c, MOSSLIGHT = 0x63803f;

// A mossy outcrop, open at the front. Seen from high above, so the brow over the
// mouth sits back from its sides and the dark between them shows.
export function caveMouth() {
  const k = new Kit();
  k.seed = 19;
  const rock = (x, y, z, w, h, d, o = {}) => k.ball(o.dark ? ROCKDARK : ROCK, [x, y, z], [w, h, d], { rough: .3, tip: ROCKTIP, jitter: .1, rot: [0, k.random() * 90, 0], ...o });
  const moss = (x, y, z, r, flat = .3) => k.ball(MOSSDEEP, [x, y, z], [r, r * flat, r * .8], { rough: .5, detail: 2, tip: MOSSLIGHT, jitter: .14 });
  k.both(s => {
    // The cheeks of the mouth: stacked slabs, straight on the inside.
    for (const [y, x, w, d, turn] of [[.35, 1.72, 1.15, 1.7, 4], [1.08, 1.68, 1.05, 1.5, -5], [1.78, 1.66, 1.1, 1.35, 6], [2.42, 1.62, 1.1, 1.05, -4]]) k.box(y > 1 ? ROCK : ROCKDARK, [s * x, y, -.98 + (1.7 - d) * -.3], [w, .82, d], { rot: [0, s * turn, (k.random() - .5) * 5], chamfer: .16, top: [.92, .9], tip: ROCKTIP, jitter: .12 });
    // The outcrop falling away to the side.
    rock(s * 2.6, .8, -1.25, .85, 1.35, .8); rock(s * 3.45, .45, -1.15, .8, .95, .7); rock(s * 4.25, .15, -1.35, .7, .65, .6, { dark: true });
    rock(s * 3.2, 1.35, -2.3, 1.1, 1.3, 1); rock(s * 4.4, .7, -2.5, .95, .95, .9); rock(s * 2.2, 2.2, -2.2, 1, 1, .95, { dark: true });
    rock(s * 2.55, .02, -.32, .32, .26, .28); rock(s * 3.05, 0, -.42, .22, .18, .2, { dark: true }); rock(s * 1.42, .02, -.02, .2, .2, .2);
    moss(s * 2.6, 2.02, -1.2, .56); moss(s * 3.45, 1.28, -1.1, .5); moss(s * 3.25, 2.52, -2.25, .75); moss(s * 4.35, 1.5, -2.45, .62); moss(s * 1.75, 2.86, -.85, .42); moss(s * 4.2, .7, -1.3, .4);
    // Teeth of stone hanging in the dark.
    for (const [x, h] of [[.36, .3], [.72, .46], [1.0, .3]]) k.spike(ROCKDARK, [s * x, 2.62, -1.02], [s * x, 2.62 - h, -.98], .11, { n: 5, tip: ROCK });
  });
  // The brow, and the hill going up behind it.
  k.box(ROCK, [-.62, 2.92, -1.45], [1.75, .82, 1.15], { rot: [6, 5, 5], chamfer: .2, top: [.9, .82], tip: ROCKTIP, jitter: .12 });
  k.box(ROCKDARK, [.82, 2.9, -1.42], [1.6, .76, 1.05], { rot: [5, -7, -6], chamfer: .2, top: [.9, .82], tip: ROCKTIP, jitter: .12 });
  rock(-.9, 3.05, -2.45, 1.15, .95, .9); rock(.75, 3.1, -2.6, 1.2, .9, .95, { dark: true }); rock(.1, 3.3, -1.95, .55, .4, .45);
  moss(-.75, 3.4, -1.55, .62); moss(.95, 3.36, -1.5, .5); moss(-.95, 3.95, -2.45, .8); moss(.8, 3.96, -2.55, .85); moss(.12, 3.68, -1.95, .35);
  // Ivy over the edge.
  for (const [x, l] of [[-1.25, .75], [-.88, .5], [-.3, .3], [.45, .42], [1.05, .85], [1.35, .55]]) {
    k.tube(0x3c5229, [[x, 3.28, -1.2], [x + .03, 3.1, -.82], [x - .02, 3.02 - l * .5, -.72], [x + .04, 3 - l, -.74]], [.03, .03, .025, 0], { n: 4, tip: 0x5f7a3c });
    for (let i = 0; i < 7; i++) k.ball(i % 2 ? 0x3f5f30 : 0x4c7036, [x + (k.random() - .5) * .22, 3.2 - i / 6 * l, -.72 + (i ? 0 : -.14)], [.09, .07, .05], { detail: 0, rot: [30, k.random() * 90, 0], tip: 0x7a9a4c });
  }
  // What they left lying about.
  skull(k, [-2.5, .12, -.1], .17, { tilt: -25, turn: 24 }); skull(k, [2.42, .1, .05], .14, { tilt: -20, turn: -30 });
  for (const [x, z, turn] of [[-2.7, .1, 30], [2.7, .16, -50]]) k.tube(0xe6d9b8, [[x - Math.cos(turn / DEG) * .2, .05, z - Math.sin(turn / DEG) * .2], [x + Math.cos(turn / DEG) * .2, .07, z + Math.sin(turn / DEG) * .2]], [.045, .045], { n: 5, tip: 0xfff6dc });
  return k;
}

export function portals() {
  const root = new Group();
  root.add(group("gate-entrance", new Mesh(caveMouth().still(), unitMaterial())));
  return { root, clips: [], skinned: false };
}
