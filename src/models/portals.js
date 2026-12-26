// The two ends of the board: the cave the goblins come out of, and the arch of
// boughs they must not reach. The arch is built round an opening that stays clear:
// .84 to each side, straight to 1.62 and a half circle above that. The cave's is
// 1.1 to each side and 2.5 high, for the biggest of them.
import { Group, Mesh } from "../vendor/three/three.module.js";
import { Kit, unitMaterial } from "./kit.js";
import { rope, MOSS } from "./parts.js";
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

// The gate they must not reach: two mossy trunks with boughs bent over them, tied
// together round the blue magic.
const LOGS = [[0x5b4029, 0x86623c], [0x6b4a2a, 0x9a7242]];
export function boughGate() {
  const k = new Kit();
  k.seed = 23;
  k.fine = true;
  const cord = (at, R, r, o) => rope(k, at, R, r, { m: 4, ...o }), bark = (x, y, z, i) => [0x3a2413, i % 3 === 0 ? .5 : 0];
  const moss = (at, r, flat = .4) => k.ball(MOSS, at, [r, r * flat, r * .85], { rough: .3, fine: 1, tip: 0x9cc04f, jitter: .12 });
  const toadstool = ([x, y, z], r) => { k.tube(0xf1e4c6, [[x, y - .06, z], [x, y + r * .9, z]], [r * .36, r * .28], { sides: 6 }); k.loft(0xb8392a, [[y + r * .7, r * 1.02], [y + r * .95, r], [y + r * 1.5, r * .6], [y + r * 1.7, r * .1]], { at: [x, 0, z], sides: 10, edgy: true, tip: 0xe0684a }); for (const a of [.5, 2.6, 4.6]) k.ball(0xfff3dc, [x + Math.sin(a) * r * .62, y + r * 1.38, z + Math.cos(a) * r * .62], r * .17, { fine: 0 }); };
  k.both(s => {
    k.loft(LOGS[0][0], [[-.2, .34, .42, s * .07], [.1, .28, .35, s * .03], [.45, .23, .3], [1.1, .22, .28], [1.7, .235, .3]], { at: [s * 1.14, 0, 0], sides: 14, tip: 0x8d683d, jitter: .08, paint: bark });
    for (const [x, z] of [[.45, .35], [.5, -.25], [.12, .62]]) k.tube(LOGS[0][0], [[s * 1.2, .34, z * .3], [s * (1.16 + x * .6), .12, z * .7], [s * (1.16 + x), -.06, z]], [.15, .1, .04], { sides: 7, tip: 0x7a5836 });
    for (const y of [.62, 1.5]) for (const d of [-.035, .035]) cord([s * 1.14, y + d, 0], .29, .038, { sides: 14, scale: [.86, 1.08, 1] });
    moss([s * 1.3, 1.02, .24], .13, 1.2); moss([s * 1.2, .16, .42], .17, .6);
    toadstool([s * 1.52, .06, .5], .11); toadstool([s * 1.34, .04, .62], .075);
  });
  for (const z of [.13, -.21]) k.tube(LOGS[z > 0 ? 1 : 0][0], Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (1 - i / 8), R = 1.085; return [Math.cos(a) * R, 1.6 + Math.sin(a) * R, z]; }), .165, { sides: 9, edgy: true, tip: LOGS[1][1], jitter: .08, paint: bark });
  for (const a of [22, 58, 90, 122, 158]) { const x = Math.cos(a / DEG), y = Math.sin(a / DEG); for (const d of [-2.4, 2.4]) cord([Math.cos((a + d) / DEG) * 1.085, 1.6 + Math.sin((a + d) / DEG) * 1.085, -.01], .27, .036, { sides: 14, rot: [0, 90, a - 90], scale: [1.32, .72, 1] }); moss([x * 1.27, 1.62 + y * 1.27, .1], .1 + a % 4 * .015, .6); }
  // Grown into the forest: roots running out from the trunks, moss on them, ivy up one side.
  k.both(s => {
    for (const [x, z, bend] of [[1.25, .5, .2], [1.05, 1.0, -.15], [1.35, -.05, .1], [.35, 1.15, .2]]) {
      k.tube(LOGS[0][0], [[s * 1.2, .2, .1], [s * (1.2 + x * .45), .1, z * .45 + bend], [s * (1.2 + x * .8), .02, z * .8], [s * (1.2 + x), -.1, z]], [.12, .1, .07, .02], { sides: 7, tip: 0x7a5836 });
      moss([s * (1.2 + x * .5), .14, z * .5 + bend], .12, .4);
    }
    for (let i = 0; i < 9; i++) k.ball(i % 2 ? 0x3f5f30 : 0x4c7036, [s * (1.14 + Math.sin(i * 1.9) * .26), .3 + i * .17, .24 + Math.cos(i * 1.9) * .05], [.1, .07, .05], { fine: 0, rot: [20, i * 40, 0], tip: 0x86a84f });
  });
  return k;
}

// All of the arch that casts a shadow: two stubs hidden in its trunks. The whole
// arch would darken the last rows of the board.
function stubs() {
  const k = new Kit();
  k.both(s => k.box(0x3a2413, [s * 1.14, .45, 0], [.3, .9, .3], { chamfer: .02 }));
  const mesh = new Mesh(k.still(), unitMaterial());
  mesh.name = "gate-shadow";
  return mesh;
}

export function portals() {
  const root = new Group();
  root.add(group("gate-entrance", new Mesh(caveMouth().still(), unitMaterial())), group("gate-exit", new Mesh(boughGate().still(), unitMaterial()), stubs()));
  return { root, clips: [], skinned: false };
}
