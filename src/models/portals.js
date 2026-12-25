// The two gates: the horned skull the goblins come out of, and the gate
// of the Stronghold they must not reach. Both are built round the same opening, which
// stays clear: .84 to each side, straight to 1.62 and a half circle above that.
import { Group, Mesh, MeshStandardMaterial } from "../vendor/three/three.module.js";
import { Kit, unitMaterial, METAL, GLOSS, GLOW } from "./kit.js";
import { group, skull } from "./scenery.js";

const TAU = Math.PI * 2, DEG = 180 / Math.PI;
const BONE = 0xe9dcbb, BONEDARK = 0x7a5a45, LAVA = 0xff5a1c, HOT = 0xffb84a, BASALT = 0x34283f, BASALTTIP = 0x6d5878;
const GOLD = 0xe8b13c, GOLDTIP = 0xffe08a;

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

// The Stronghold: the exit arch is its gate, and the castle stands behind it.
// `glow` holds what shines in the colour of its owner; `stages` is what each
// level of its own research adds.
const WALL = 0xa79f97, WALLTIP = 0xd2cabd, TIMBER = 0x7a4c38, TIMBERTIP = 0xb07a52, SLATE = 0x2f6fc4, SLATETIP = 0x7db4ee, LAMP = 0xffc65c;
export function stronghold() {
  let k = new Kit(), glow = new Kit();
  k.seed = 23;
  // A round tower: a battered foot, courses of stone, a timber gallery and a shingled cone.
  const tower = (x, z, r, h, { roof = 1.5, flag = false, lights = [0], gold = false } = {}) => {
    k.loft(0x8f8881, [[-.2, r * 1.32], [.14, r * 1.22], [.42, r * 1.04]], { at: [x, 0, z], n: 10, tip: WALL });
    k.loft(WALL, [[.36, r * 1.03], [h * .55, r * .95], [h, r]], { at: [x, 0, z], n: 10, tip: WALLTIP, jitter: .08 });
    // Stones that stand proud of the wall.
    for (let i = 0; i < 9; i++) { const a = i * 2.4, y = .55 + (i * .37 % 1) * (h - .85); k.box(i % 2 ? 0xc3bab0 : 0x8d857f, [x + Math.sin(a) * r * .96, y, z + Math.cos(a) * r * .96], [.2, .12, .08], { rot: [0, a * DEG, 0], jitter: .1 }); }
    for (let i = 0; i < 10; i++) { const a = (i + .5) / 10 * TAU; k.spike(TIMBER, [x + Math.sin(a) * r * .95, h - .26, z + Math.cos(a) * r * .95], [x + Math.sin(a) * r * 1.28, h + .06, z + Math.cos(a) * r * 1.28], .05, { n: 4, tip: TIMBERTIP }); }
    k.loft(TIMBER, [[h, r * 1.26], [h + .06, r * 1.34], [h + .36, r * 1.3]], { at: [x, 0, z], n: 10, tip: TIMBERTIP, jitter: .12 });
    for (const a of lights) { const X = x + Math.sin(a) * r * .99, Z = z + Math.cos(a) * r * .99; k.box(TIMBER, [X, h * .62 + .1, Z], [.24, .42, .06], { rot: [0, a * DEG, 0], tip: TIMBERTIP }); k.box(LAMP, [X + Math.sin(a) * .03, h * .62 + .1, Z + Math.cos(a) * .03], [.14, .3, .05], { rot: [0, a * DEG, 0], mat: GLOW, jitter: 0 }); }
    if (!roof) {
      // An open deck with a brazier on it.
      k.loft(TIMBER, [[h + .3, r * 1.02], [h + .37, r * 1.02]], { at: [x, 0, z], n: 10, tip: TIMBERTIP });
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; k.box(i % 2 ? WALLTIP : 0xc0b7ab, [x + Math.sin(a) * r * 1.2, h + .46, z + Math.cos(a) * r * 1.2], [.23, .3, .17], { rot: [0, a * DEG, 0], tip: 0xeae3d6, jitter: .08 }); }
      k.loft(0x4a3a3c, [[h + .36, .1], [h + .5, .2], [h + .62, .24]], { at: [x, 0, z], n: 8, tip: 0x7d6a66 }); k.gem(0xffa02e, [x, h + .74, z], .16, .34);
      return;
    }
    const top = h + .3, R = r * 1.55, rows = 5;
    for (let i = 0; i < rows; i++) { const t = i / rows, at = n => R * (1 - n * .93); k.loft(gold ? i % 2 ? 0xf0b93c : GOLD : i % 2 ? 0x3c82d8 : SLATE, [[top + t * roof, at(t) * .95], [top + .05 + t * roof, at(t) * 1.03], [top + (t + 1.12 / rows) * roof, at(t + 1 / rows) * .96]], { at: [x, 0, z], n: 10, turn: i * .5, tip: gold ? GOLDTIP : SLATETIP, jitter: .12 }); }
    k.ball(GOLD, [x, top + roof + .05, z], .085, { mat: METAL, tip: GOLDTIP });
    if (flag) {
      k.tube(TIMBER, [[x, top + roof, z], [x, top + roof + .75, z]], [.035, .03], { n: 5 });
      glow.plate(0xffffff, [[0, .19], [.62, .1], [.42, 0], [.62, -.12], [0, -.19]], .04, { at: [x + .02, top + roof + .54, z], rot: [-24, 0, 0], jitter: 0 });
    }
  };
  const merlons = (n, from, to) => { for (let i = 0; i < n; i++) { const t = i / (n - 1), [x, y, z] = from.map((v, a) => v + (to[a] - v) * t); k.box(i % 2 ? WALLTIP : 0xc0b7ab, [x, y, z], [.24, .26, .26], { top: [.86, .86], jitter: .08, tip: 0xeae3d6 }); } };
  const ivy = (x, y, z, n, spread = .3) => { for (let i = 0; i < n; i++) k.ball(i % 3 ? 0x5f8f3c : 0x7dac4a, [x + (k.random() - .5) * spread, y - i * .13, z + (k.random() - .5) * spread * .6], [.15 - i * .008, .12, .13], { detail: 0, rough: .3, tip: 0xa8d060, jitter: .12 }); for (let i = 0; i < 3; i++) k.ball(0xd8414f, [x + (k.random() - .5) * spread, y - .1 - k.random() * n * .1, z + .14], .05, { detail: 0, mat: GLOSS }); };
  k.both(s => {
    // The legs of the arch, and the towers either side of it.
    k.box(0x8f8881, [s * 1.13, -.02, 0], [.6, .36, .74], { tip: WALL });
    k.loft(WALL, [[.12, .25, .3], [.9, .22, .27], [1.6, .245, .29]], { at: [s * 1.13, 0, 0], n: 8, tip: WALLTIP });
    k.box(TIMBER, [s * 1.13, 1.54, 0], [.56, .13, .7], { tip: TIMBERTIP });
    tower(s * 1.95, .02, .46, 1.75, { roof: 0, lights: [0, -s * .9] });
    // A shield on each tower, its stone lit from inside.
    k.plate(GOLD, [[-.22, .24], [.22, .24], [.21, -.06], [0, -.32], [-.21, -.06]], .06, { at: [s * 1.95, .62, .52], rot: [-10, 0, 0], puff: .03, mat: METAL, tip: GOLDTIP });
    glow.plate(0xffffff, [[-.15, .17], [.15, .17], [.14, -.05], [0, -.23], [-.14, -.05]], .06, { at: [s * 1.95, .62, .56], rot: [-10, 0, 0], puff: .02, jitter: 0 });
    ivy(s * 2.36, 1.1, .26, 7);
  });
  // The arch: rough stone, a timber wedge between every two.
  for (let i = 0; i < 9; i++) {
    const a = (i + .5) / 9 * Math.PI, wood = i % 2;
    k.box(wood ? 0x8c857e : WALL, [Math.cos(a) * 1.13, 1.62 + Math.sin(a) * 1.13, 0], [.43, .5 + (i * 3 % 4) * .02, wood ? .62 : .72], { rot: [0, 0, a * DEG - 90], top: [1.24, 1], chamfer: .06, tip: wood ? WALL : WALLTIP, jitter: .1 });
  }
  for (const z of [.36, -.36]) k.ring(GOLD, [0, 1.62, z], .9, .045, { arc: Math.PI, n: 14, m: 5, mat: METAL, tip: GOLDTIP });
  // Curtain walls run back to the keep, with a courtyard between them.
  k.both(s => {
    k.box(WALL, [s * 1.86, .52, .98], [.34, 1.3, 1.35], { tip: WALLTIP, jitter: .06 });
    k.box(0x8f8881, [s * 1.86, -.06, .98], [.5, .3, 1.45], { tip: WALL });
    merlons(4, [s * 1.86, 1.28, .5], [s * 1.86, 1.28, 1.5]);
  });
  k.box(0xb9a98d, [0, -.12, 1.2], [3.5, .16, 1.9], { chamfer: .04, tip: 0xd8c8a4 });
  // The crest is a mesh of its own, so that the board need not lie in its shade.
  k.joint("gate", null, [0, 0, 0]).joint("crest", "gate", [0, 0, 0]).on("crest");
  // The gatehouse over the arch: a timber gallery under a shingled ridge.
  k.box(WALL, [0, 2.78, .1], [2.5, .34, .74], { tip: WALLTIP, jitter: .06 });
  merlons(7, [-1.14, 3.06, .36], [1.14, 3.06, .36]); merlons(7, [-1.14, 3.06, -.16], [1.14, 3.06, -.16]);
  glow.plate(0xffffff, [[-.3, .42], [.3, .42], [.3, -.3], [0, -.52], [-.3, -.3]], .05, { at: [0, 2.56, .52], rot: [-8, 0, 0], jitter: 0 });
  k.box(GOLD, [0, 2.98, .52], [.76, .09, .1], { mat: METAL, tip: GOLDTIP });
  k.ball(GOLD, [0, 2.6, .57], [.13, .13, .05], { mat: METAL, tip: GOLDTIP });
  // The great keep leans well back: the board is seen from above, and a
  // castle that stood straight would be nothing but roofs.
  const mine = k.parts.length, lit = glow.parts.length;
  // The great keep and its turrets, and two towers at the back corners.
  k.loft(0x8f8881, [[-.2, 1.02, .62], [.3, .92, .55]], { at: [0, 0, 1.55], n: 4, turn: .5, tip: WALL });
  k.loft(WALL, [[.2, 1.0, .72], [1.7, .92, .66], [2.1, 1, .74]], { at: [0, 0, 1.5], n: 8, tip: WALLTIP, jitter: .08 });
  merlons(6, [-.78, 2.2, 1.98], [.78, 2.2, 1.98]);
  tower(0, 1.36, .58, 2.7, { roof: 1.1, flag: true, lights: [-.5, .5] });
  k.both(s => { tower(s * 1.86, 1.86, .4, 1.55, { roof: 1.0, lights: [0] }); ivy(s * 1.44, 1.2, 2.06, 8, .34); });
  // Its back door, a lamp on either side, and the study above where new things are found out.
  k.plate(TIMBER, [[-.3, -.42], [.3, -.42], [.3, .2], [0, .46], [-.3, .2]], .08, { at: [0, .42, 2.2], tip: TIMBERTIP });
  k.both(s => { k.box(LAMP, [s * .5, .62, 2.16], [.13, .19, .13], { mat: GLOW, jitter: 0 }); k.spike(TIMBER, [s * .5, .74, 2.16], [s * .5, .9, 2.16], .11, { n: 4 }); });
  k.ring(TIMBER, [0, 1.42, 2.16], .24, .05, { n: 12, m: 5, tip: TIMBERTIP }); k.ball(0x7fe0c0, [0, 1.42, 2.13], [.2, .2, .07], { mat: GLOW, jitter: 0 });
  const lean = (kit, from) => kit.placed(from, [0, -.5, 1.95], [-46, 0, 0], .8);
  lean(k, mine), lean(glow, lit);
  k.on("gate");
  k.box(0xc4bcae, [0, -.16, 2.42], [1.3, .1, .5], { chamfer: .04, tip: WALLTIP });
  const base = { k, glow }, stage = (seed, build) => {
    k = new Kit(), glow = new Kit(), k.seed = seed;
    build(), lean(k, 0), lean(glow, 0);
    return { k, glow };
  };
  const wing = (s, from, to, z, h) => {
    k.box(WALL, [s * (from + to) / 2, h / 2, z], [to - from, h, .4], { tip: WALLTIP, jitter: .06 });
    merlons(4, [s * (from + .12), h + .12, z + .1], [s * (to - .12), h + .12, z + .1]);
  };
  const stages = [
    // Stone Keep: a wing with a tower of its own on either side.
    stage(31, () => k.both(s => { wing(s, 2.1, 2.9, 1.7, 1.1); tower(s * 3.1, 1.75, .44, 1.75, { roof: 1.05, flag: true }); })),
    // Royal Keep: the walls reach further, and end in towers with braziers.
    stage(37, () => k.both(s => { wing(s, 3.5, 4.3, 1.85, .95); tower(s * 4.5, 1.9, .5, 1.35, { roof: 0 }); })),
    // Grand Citadel: a golden spire round the old keep.
    stage(41, () => { tower(0, 1.3, .74, 3.3, { roof: 1.7, flag: true, gold: true, lights: [-.5, .5] }); k.both(s => tower(s * 1.02, 1.62, .3, 2.7, { roof: .9, gold: true })); })
  ];
  return { ...base, stages };
}

export function portals() {
  const root = new Group();
  const entrance = group("gate-entrance", new Mesh(skullGate().still(), unitMaterial()));
  const { k, glow, stages } = stronghold();
  const lamp = new MeshStandardMaterial({ color: 0x1a2030, emissive: 0x1f7dff, roughness: .35 });
  const shine = new Mesh(glow.still(), lamp);
  shine.name = "gate-exit-glow";
  const [arch, crest] = [0, 1].map(bone => new Mesh(k.geometry(k.bake([bone])), unitMaterial()));
  crest.name = "gate-exit-crest";
  root.add(entrance, group("gate-exit", arch, crest, shine, ...stages.map(stage => {
    const added = group("keep-stage", new Mesh(stage.k.still(false), unitMaterial()));
    if (stage.glow.parts.length) added.add(new Mesh(stage.glow.still(false), lamp));
    added.visible = false;
    return added;
  })));
  return { root, clips: [], skinned: false };
}
