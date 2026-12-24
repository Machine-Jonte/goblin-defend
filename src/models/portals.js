// The two gates: the horned skull the goblins come out of, and the winged
// royal arch they must not reach. Both are built round the same opening, which
// stays clear: .84 to each side, straight to 1.62 and a half circle above that.
import { Group, Mesh, MeshStandardMaterial } from "../vendor/three/three.module.js";
import { Kit, unitMaterial, METAL, GLOSS, GLOW } from "./kit.js";
import { group, skull } from "./scenery.js";

const TAU = Math.PI * 2, DEG = 180 / Math.PI;
const BONE = 0xe9dcbb, BONEDARK = 0x7a5a45, LAVA = 0xff5a1c, HOT = 0xffb84a, BASALT = 0x34283f, BASALTTIP = 0x6d5878;
const MARBLE = 0xd9d3c6, MARBLETIP = 0xfffaf0, GOLD = 0xe8b13c, GOLDTIP = 0xffe08a, BLUE = 0x2f6fd6, BLUETIP = 0x7db4ff;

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

// The royal arch. `glow` holds what shines in the colour of the keep's owner.
export function royalGate() {
  const k = new Kit(), glow = new Kit();
  k.seed = 23;
  k.both(s => {
    // Legs with gold feet and heads.
    k.box(0xb9b2a6, [s * 1.13, -.02, 0], [.58, .34, .72], { tip: MARBLE });
    k.loft(MARBLE, [[.12, .24, .28], [.9, .215, .25], [1.5, .235, .27]], { at: [s * 1.13, 0, 0], n: 8, tip: MARBLETIP });
    k.box(GOLD, [s * 1.13, .2, 0], [.54, .09, .66], { mat: METAL, tip: GOLDTIP }); k.box(GOLD, [s * 1.13, 1.52, 0], [.56, .13, .7], { mat: METAL, tip: GOLDTIP });
    // Round towers with tiled roofs.
    const x = s * 1.92;
    k.loft(0xaea799, [[-.2, .56], [.12, .52], [.2, .46]], { at: [x, 0, 0], n: 10, tip: MARBLE });
    k.loft(MARBLE, [[.16, .41], [1, .385], [1.78, .4]], { at: [x, 0, 0], n: 10, tip: MARBLETIP });
    k.loft(GOLD, [[1.0, .4], [1.03, .425], [1.1, .425], [1.13, .4]], { at: [x, 0, 0], n: 10, mat: METAL, tip: GOLDTIP });
    k.loft(MARBLE, [[1.7, .4], [1.84, .52], [1.98, .52]], { at: [x, 0, 0], n: 10, tip: MARBLETIP });
    for (let i = 0; i < 4; i++) { const t = i / 4, r = .62 * (1 - t * .82); k.loft(i % 2 ? 0x3f86ea : BLUE, [[1.94 + t * 1.05, r * .96], [1.98 + t * 1.05, r], [1.98 + (t + .27) * 1.05, .62 * (1 - (t + .25) * .86)]], { at: [x, 0, 0], n: 10, turn: i * .5, tip: BLUETIP, jitter: .1 }); }
    k.loft(GOLD, [[1.94, .63], [1.99, .655], [2.03, .62]], { at: [x, 0, 0], n: 10, mat: METAL, tip: GOLDTIP });
    k.ball(GOLD, [x, 3.08, 0], .1, { mat: METAL, tip: GOLDTIP }); k.spike(GOLDTIP, [x, 3.1, 0], [x, 3.42, 0], .045, { mat: METAL });
    // A shield on each, its stone lit from inside.
    k.plate(GOLD, [[-.24, .26], [.24, .26], [.23, -.06], [0, -.34], [-.23, -.06]], .06, { at: [x, .66, .42], rot: [-12, 0, 0], puff: .03, mat: METAL, tip: GOLDTIP });
    k.plate(BLUE, [[-.18, .2], [.18, .2], [.17, -.05], [0, -.26], [-.17, -.05]], .06, { at: [x, .66, .45], rot: [-12, 0, 0], puff: .03, mat: GLOSS, tip: BLUETIP });
    glow.gem(0xffffff, [x, .68, .53], .06, .16, { jitter: 0 });
    for (const a of [-1, 0, 1]) glow.plate(0xffffff, [[-.06, 0], [.06, 0], [.06, .2], [0, .29], [-.06, .2]], .05, { at: [x + Math.sin(a) * .4, 1.28, Math.cos(a) * .4], rot: [0, a * DEG, 0], jitter: 0 });
    // Roses round the feet.
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI - .2, bx = x + Math.cos(a) * .56, z = Math.sin(a) * .56; k.ball(0x4f8f3e, [bx, .0, z], [.2, .18, .2], { rough: .3, tip: 0x93cc5c, jitter: .1 }); k.ball(i % 2 ? 0xffffff : 0xf58fb4, [bx + .03, .17, z + .04], .065, { detail: 0, tip: 0xffe9f0 }); }
  });
  // The arch: marble, with every other stone in blue and gold ribs between.
  for (let i = 0; i < 9; i++) {
    const a = (i + .5) / 9 * Math.PI, blue = i % 2;
    k.box(blue ? BLUE : MARBLE, [Math.cos(a) * 1.13, 1.62 + Math.sin(a) * 1.13, 0], [.42, .5, blue ? .6 : .68], { rot: [0, 0, a * DEG - 90], top: [1.24, 1], chamfer: .05, tip: blue ? BLUETIP : MARBLETIP, mat: blue ? GLOSS : undefined, jitter: .05 });
  }
  for (const [R, z, r] of [[.9, .33, .05], [1.37, .33, .045], [1.37, -.33, .045]]) k.ring(GOLD, [0, 1.62, z], R, r, { rot: [0, 0, 0], arc: Math.PI, n: 14, m: 5, mat: METAL, tip: GOLDTIP });
  // The crest is a mesh of its own, so that the board need not lie in its shade.
  k.joint("gate", null, [0, 0, 0]).joint("crest", "gate", [0, 0, 0]).on("crest");
  // The crown on the keystone, round one great stone.
  k.loft(GOLD, [[2.84, .33, .3], [2.98, .36, .33], [3.05, .33, .3]], { n: 10, mat: METAL, tip: GOLDTIP, at: [0, 0, .06] });
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, x = Math.sin(a) * .33, z = .06 + Math.cos(a) * .3; k.spike(GOLD, [x, 3, z], [x * 1.32, 3.32 + (i % 2) * .08, .06 + (z - .06) * 1.32], .085, { n: 4, mat: METAL, tip: GOLDTIP }); k.ball(i % 2 ? 0xff5470 : 0xfff6df, [x * 1.33, 3.35 + (i % 2) * .08, .06 + (z - .06) * 1.33], .045, { detail: 0, mat: GLOSS }); }
  glow.gem(0xffffff, [0, 3.16, .06], .21, .52, { jitter: .06 });
  // Wings, tipped back to face the player, answer the horns at the other end.
  k.both(s => {
    for (let row = 0; row < 2; row++) for (let i = 0; i < 6 - row; i++) {
      const a = (8 + i * 15 + row * 7) / DEG, L = (1.32 - i * .13) * (row ? .62 : 1), w = .12;
      k.plate(row ? 0xfff7e6 : 0xf3f0ea, [[0, -w * .5], [L * .7, -w], [L, 0], [L * .72, w * .9], [0, w * .5]].map(([x, y]) => [s * x, y]), .04, { at: [s * .3, 2.86 + row * .05 + i * .035, .08 + row * .07 - i * .02], rot: [-52, 0, s * a * DEG], puff: .02, tip: row ? GOLDTIP : 0xa9d2ff, jitter: .05 });
    }
    k.ball(GOLD, [s * .34, 2.96, .14], [.13, .15, .12], { mat: METAL, tip: GOLDTIP });
  });
  k.on("gate");
  // Steps down to the garden, and the carpet over them.
  k.box(0xc4bcae, [0, -.12, .74], [2.05, .16, .84], { chamfer: .04, tip: MARBLETIP }); k.box(0xb5ad9f, [0, -.18, 1.28], [2.4, .12, .5], { chamfer: .04, tip: MARBLE });
  k.box(BLUE, [0, -.03, .76], [.98, .045, .86], { chamfer: .012, tip: 0x3a7ce2 }); k.box(BLUE, [0, -.11, 1.3], [.98, .05, .5], { chamfer: .012, tip: 0x3a7ce2 });
  k.both(s => { k.box(GOLD, [s * .43, -.022, .76], [.07, .05, .87], { chamfer: .01, tip: GOLDTIP }); k.box(GOLD, [s * .43, -.102, 1.3], [.07, .055, .51], { chamfer: .01, tip: GOLDTIP }); });
  return { k, glow };
}

export function portals() {
  const root = new Group();
  const entrance = group("gate-entrance", new Mesh(skullGate().still(), unitMaterial()));
  const { k, glow } = royalGate();
  const shine = new Mesh(glow.still(), new MeshStandardMaterial({ color: 0x1a2030, emissive: 0x1f7dff, roughness: .35 }));
  shine.name = "gate-exit-glow";
  const [arch, crest] = [0, 1].map(bone => new Mesh(k.geometry(k.bake([bone])), unitMaterial()));
  crest.name = "gate-exit-crest";
  root.add(entrance, group("gate-exit", arch, crest, shine));
  return { root, clips: [], skinned: false };
}
