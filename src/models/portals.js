// The two gates: the horned skull the goblins come out of, and the arch
// of boughs they must not reach. Both are built round the same opening, which
// stays clear: .84 to each side, straight to 1.62 and a half circle above that.
import { Group, Mesh } from "../vendor/three/three.module.js";
import { Kit, unitMaterial, METAL, GLOW } from "./kit.js";
import { rope, MOSS } from "./parts.js";
import { group, skull } from "./scenery.js";

const TAU = Math.PI * 2, DEG = 180 / Math.PI;
const BONE = 0xe9dcbb, BONEDARK = 0x7a5a45, LAVA = 0xff5a1c, HOT = 0xffb84a, BASALT = 0x34283f, BASALTTIP = 0x6d5878;
const GOLD = 0xe8b13c;

export function skullGate() {
  const k = new Kit();
  k.seed = 19;
  // Rough basalt legs, and seven leaning stones over the opening with fire between them.
  k.both(s => {
    k.loft(BASALT, [[-.25, .62, .56], [.35, .5, .44], [1, .46, .42], [1.72, .47, .42]], { at: [s * 1.35, 0, 0], n: 7, turn: s * .3, tip: BASALTTIP, jitter: .13 });
    k.ball(BASALT, [s * 1.72, .12, .12], [.4, .42, .4], { rough: .35, tip: BASALTTIP, jitter: .12 });
    k.ball(0x2a2034, [s * 1.5, .2, -.42], [.46, .62, .4], { rough: .35, tip: BASALTTIP, jitter: .12 });
    // Cracks down the legs.
    k.tube(LAVA, [[s * 1.5, .1, .5], [s * 1.36, .5, .46], [s * 1.5, .86, .44], [s * 1.34, 1.3, .43], [s * 1.42, 1.66, .42]], [.05, .035, .045, .03, .012], { n: 4, mat: GLOW, jitter: 0, tip: HOT });
    k.tube(LAVA, [[s * 1.36, .5, .46], [s * 1.18, .74, .44], [s * 1.1, .98, .42]], [.028, .024, 0], { n: 4, mat: GLOW, jitter: 0 });
  });
  for (let i = 0; i < 7; i++) {
    const a = (i + .5) / 7 * Math.PI, R = 1.23 + (i % 2) * .05, tilt = (k.random() - .5) * 9;
    k.box(i % 2 ? BASALT : 0x3d2f49, [Math.cos(a) * R, 1.62 + Math.sin(a) * R, -.02], [.56, .7, .82 + k.random() * .16], { rot: [0, tilt * .4, a * DEG - 90 + tilt], top: [1.12, .92], chamfer: .1, tip: BASALTTIP, jitter: .12 });
  }
  for (let i = 1; i < 7; i++) { const a = i / 7 * Math.PI; k.box(i % 2 ? LAVA : 0xff7a26, [Math.cos(a) * 1.2, 1.62 + Math.sin(a) * 1.2, -.02], [.09, .66, .76], { rot: [0, 0, a * DEG - 90], mat: GLOW, jitter: 0, chamfer: .01 }); }
  // The glowing lip of the opening.
  const lip = [[-.9, 0, .36], [-.9, 1.62, .36]];
  for (let i = 1; i < 10; i++) { const a = Math.PI - i / 10 * Math.PI; lip.push([Math.cos(a) * .9, 1.62 + Math.sin(a) * .9, .36]); }
  lip.push([.9, 1.62, .36], [.9, 0, .36]);
  k.tube(HOT, lip, .045, { n: 4, mat: GLOW, jitter: 0 });
  // Obsidian behind, like a crown of thorns.
  for (let i = 0; i < 11; i++) {
    const a = (i + .5) / 11 * Math.PI, L = 1 + (i % 2) * .4 + k.random() * .2, x = Math.cos(a), y = Math.sin(a);
    k.spike(0x2c1f38, [x * 1.35, 1.35 + y * 1.25, -.3], [x * (1.45 + L * .7), 1.4 + y * (1.3 + L * .45), -.55 - L * .55], .17, { n: 5, bend: [x * .1, .12, 0], tip: i % 2 ? 0xa8323c : 0x7d4a8c, jitter: .1 });
  }
  // The beast's skull over the arch, tipped back so it faces the player.
  skull(k, [0, 2.72, .3], .62, { tilt: -34, eyes: 0xff4a18, jaw: false });
  // Its horns sweep out over the legs and forward: the gate's outline from above.
  k.both(s => {
    const path = [[s * .4, 2.95, .02], [s * .98, 3.2, -.12], [s * 1.7, 3.2, -.08], [s * 2.34, 3.0, .18], [s * 2.66, 2.86, .62], [s * 2.6, 2.86, 1.06]];
    k.tube(BONE, path, [.27, .29, .25, .19, .11, 0], { n: 8, tip: 0xfff3d6, jitter: .06 });
    k.tube(BONEDARK, path.slice(3).map(([x, y, z], i) => [x, y + .012, z]), [.2, .122, 0], { n: 8, tip: 0x4a3230, jitter: .06 });
    for (let i = 0; i < 6; i++) {
      const t = i / 6 * 2.7, j = Math.floor(t), f = t - j, at = path[j].map((v, n) => v + (path[j + 1][n] - v) * f), way = [path[j + 1][0] - path[j][0], path[j + 1][2] - path[j][2]];
      k.ring(i % 2 ? 0xc9b48c : 0xb39a72, at, .275 - i * .012, .035, { rot: [0, Math.atan2(way[0], way[1]) * DEG, 0], n: 9, m: 4 });
    }
    k.ring(GOLD, [s * .8, 3.13, -.06], .31, .055, { rot: [0, 90, 0], n: 9, m: 4, mat: METAL });
  });
  // Offerings: crystals, small skulls and candles at its feet.
  k.both(s => {
    for (const [x, z, r, h, turn] of [[2.0, .2, .15, .95, 14], [2.22, .02, .1, .62, 30], [1.86, -.1, .12, .72, -4]]) k.gem(0xff3d2a, [s * x, h * .3, z], r, h, { rot: [8, 0, -s * turn], tip: 0xffa07a, jitter: .1 });
    skull(k, [s * 1.36, .14, .62], .17, { tilt: -20, turn: s * 14 }); skull(k, [s * 1.7, .1, .66], .14, { tilt: -10, turn: s * 40 }); skull(k, [s * 1.53, .36, .56], .13, { tilt: -30, turn: -s * 20 });
    for (const [x, z, h] of [[1.1, .58, .2], [1.95, .52, .16]]) { k.tube(0xe8d8b0, [[s * x, -.1, z], [s * x, h, z]], [.065, .055], { n: 6, tip: 0xfff1cc }); k.gem(HOT, [s * x, h + .07, z], .035, .15); }
  });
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
  // Flagstones from the board's edge through the gate to the log path.
  for (const [z, d, cuts] of [[-.24, .4, [-.86, -.28, .4, .86]], [.18, .4, [-.86, -.42, .2, .86]], [.6, .4, [-.92, -.2, .46, .92]]]) for (let i = 1; i < cuts.length; i++) {
    k.box(0x7f7a6b, [(cuts[i] + cuts[i - 1]) / 2, -.02 + k.random() * .02, z], [cuts[i] - cuts[i - 1] - .03, .14, d - .03], { chamfer: .035, tip: 0xb3ab95, jitter: .1, facets: true });
  }
  for (const z of [.17, -.19]) k.tube(LOGS[z > 0 ? 1 : 0][0], Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (1 - i / 8), R = 1.085; return [Math.cos(a) * R, 1.6 + Math.sin(a) * R, z]; }), .165, { sides: 9, edgy: true, tip: LOGS[1][1], jitter: .08, paint: bark });
  for (const a of [22, 58, 90, 122, 158]) { const x = Math.cos(a / DEG), y = Math.sin(a / DEG); for (const d of [-2.4, 2.4]) cord([Math.cos((a + d) / DEG) * 1.085, 1.6 + Math.sin((a + d) / DEG) * 1.085, -.01], .27, .036, { sides: 14, rot: [0, 90, a - 90], scale: [1.32, .72, 1] }); moss([x * 1.27, 1.62 + y * 1.27, .1], .1 + a % 4 * .015, .6); }
  return k;
}

export function portals() {
  const root = new Group();
  root.add(group("gate-entrance", new Mesh(skullGate().still(), unitMaterial())), group("gate-exit", new Mesh(boughGate().still(), unitMaterial())));
  return { root, clips: [], skinned: false };
}
