// The middle of the shop: troll, golem, necromancer, death knight.
import { biped, METAL, GLOSS, GLOW } from "./kit.js";
import { body, legs, arms, eyes, sword, shaft, held, mix, add, shingles, leaf, branch, rope, ear, trophy, horn, PLANKS, BARK, HEARTWOOD, ROPE, LICHEN } from "./parts.js";

const RAD = Math.PI / 180;
export function crystal(k, color, at, to, r, o = {}) {
  k.tube(color, [mix(at, to, -.1), mix(at, to, .55), to], [r * .8, r, 0], { n: 5, mat: GLOW, jitter: .12, ...o });
}
// A cloak in two hinged halves, so it swings without a cloth simulation.
export function cape(k, color, [y, z], w, h, o = {}) {
  k.joint("cape", "chest", [0, y, z]).joint("cape2", "cape", [0, y - h * .5, z - .05]);
  const fold = (top, bottom, y0, y1, z0, z1, hem) => {
    const p = [], f = [], n = 8;
    for (const back of [0, 1]) for (let i = 0; i <= n; i++) for (const e of [0, 1]) {
      const u = i / n * 2 - 1, W = e ? bottom : top, wave = (i % 2 ? .022 : -.014) * (e ? 1.6 : 1);
      p.push([u * W, (e ? y1 - (hem ? [0, .09, .02, .12, 0, .07, .03, .11, .01][i] * h : 0) : y0), (e ? z1 : z0) + u * u * W * .28 + wave - back * .022]);
    }
    const at = (b, i, e) => b * (n + 1) * 2 + i * 2 + e;
    for (let i = 0; i < n; i++) {
      for (const b of [0, 1]) f.push([at(b, i, 0), at(b, i + 1, 0), at(b, i + 1, 1), at(b, i, 1)].sort(() => 0).slice()[b ? "reverse" : "slice"]());
      f.push([at(0, i + 1, 0), at(0, i, 0), at(1, i, 0), at(1, i + 1, 0)], [at(0, i, 1), at(0, i + 1, 1), at(1, i + 1, 1), at(1, i, 1)]);
    }
    f.push([at(0, 0, 0), at(0, 0, 1), at(1, 0, 1), at(1, 0, 0)], [at(0, n, 1), at(0, n, 0), at(1, n, 0), at(1, n, 1)]);
    k.add(color, p, f, { tip: o.tip, jitter: .06 });
  };
  k.on("cape"); fold(w * .62, w * .86, y, y - h * .53, z, z - .07);
  k.on("cape2"); fold(w * .85, w, y - h * .5, y - h, z - .065, z - .13, true);
}
export const swing = (p, t, wave, still, a = 1) => {
  p.cape = [(still ? 5 : 16 + 7 * wave(t * 2, .1)) * a + (still ? wave(t) * 2 : 0), 0, 0];
  p.cape2 = [(still ? 3 : 8 + 13 * wave(t * 2, .85)) * a + (still ? wave(t, .8) * 3 : 0), 0, still ? 0 : wave(t) * 3];
};

export function troll() {
  const k = body({ hips: [0, .34, -.02], chest: [0, .5, -.02], head: [0, .8, .16], arm: [.34, .8, .03], fore: [.47, .55, .05], hand: [.47, .32, .16], leg: [.155, .34, -.02], shin: [.175, .2, .03], foot: [.18, .06, -.03] }, true);
  const skin = 0x5a7a37, light = 0x8fb052, hide = 0x6e452a, moss = 0x3f6b22, bone_ = 0xeadcb6;
  legs(k, skin, [.135, .11, .09], [.22, .1, .3], { tip: light, claws: bone_ });
  k.on("hips").loft(hide, [[.22, .27, .22], [.34, .27, .23], [.42, .25, .21]], { n: 9, tip: 0x8a5a36, jitter: .1 });
  for (let i = 0; i < 7; i++) { const a = (i / 7 * 2 - 1) * 2.7; k.plate(i % 2 ? hide : 0x85552f, [[-.1, 0], [.1, 0], [.05, -.14], [0, -.2 - i % 3 * .03], [-.07, -.13]], .03, { at: [Math.sin(a) * .25, .34, Math.cos(a) * .215], rot: [-10, a / RAD, 0] }); }
  k.ring(0x3c2616, [0, .415, 0], .25, .034, { n: 11, m: 4, scale: [1, .86, 1] });
  trophy(k, [0, .405, .235], .07);
  k.on("chest").loft(skin, [[.36, .22, .2], [.52, .33, .27, 0, .02], [.72, .37, .27, 0, -.01], [.88, .25, .21, 0, -.03], [.93, .1, .1, 0, -.02]], { tip: light, jitter: .05, sides: 16 });
  k.ball(0x7f9c4a, [0, .54, .125], [.25, .19, .18], { fine: 2, tip: 0xc3d083, paint: (x, y, z) => [0xbac978, z > .2 ? .7 : .15] });
  k.both(s => k.ball(skin, [s * .15, .755, .165], [.155, .1, .1], { fine: 1, tip: light }));
  // A back like a forest floor.
  for (const [x, y, z, r] of [[-.12, .9, -.14, .17], [.13, .88, -.15, .15], [0, .76, -.25, .17], [-.24, .74, -.14, .12], [.25, .72, -.16, .13]]) k.ball(moss, [x, y, z], [r, r * .72, r], { rough: .2, fine: 2, tip: 0x79a83a, jitter: .1 });
  const mushroom = ([x, y, z, r], cap, tip, mat) => {
    k.on("chest").tube(0xf1e4c6, [[x, y - .1, z], [x, y + .02, z]], [r * .34, r * .26], { n: 5 });
    k.loft(cap, [[y - .005, r], [y + r * .5, r * .82], [y + r * .85, r * .3]], { n: 7, at: [x, 0, z], tip, mat });
    for (const a of [.4, 2.5, 4.4]) k.ball(0xfff3dc, [x + Math.sin(a) * r * .6, y + r * .58, z + Math.cos(a) * r * .6], r * .17, { detail: 0 });
  };
  // Regrowth: more and bigger grows on it, until it glows.
  k.gear("regrowth", 1, () => { for (const m of [[-.14, 1.0, -.15, .12], [.16, .97, -.14, .085]]) mushroom(m, 0xd1302a, 0xf4583e); });
  k.gear("regrowth", 2, () => { for (const m of [[.02, .95, -.28, .13], [-.27, .86, -.13, .08], [-.02, 1.02, -.08, .06]]) mushroom(m, 0xe08a2a, 0xffc25e); });
  k.gear("regrowth", 3, () => { for (const m of [[.27, .85, -.19, .1], [-.17, .86, -.33, .1], [.17, .8, -.35, .08]]) mushroom(m, 0x6dff7a, 0xc8ff9e, GLOW); });
  // Armour: bark on the shoulders, logs lashed over the chest, a tree stump for a helmet,
  // hollow logs on the limbs, and then it all grows branches and thorns.
  k.gear("armor", 1, () => k.both((s, side) => {
    shingles(k.on("arm" + side), [s * .36, .79, .03], .18, [.16, .06, .38], [s * -14, s * 28, s * 68, s * 108]);
    for (const z of [-.08, .14]) k.tube(ROPE, [-16, 28, 68, 108].map(a => [s * (.36 + Math.sin(a * RAD) * .218), .79 + Math.cos(a * RAD) * .218, z]), .02, { sides: 4, edgy: true });
    for (const [x, y, z, r] of [[.44, .98, -.08, .09], [.53, .92, .1, .065]]) k.ball(moss, [s * x, y, z], [r, r * .5, r], { rough: .25, tip: LICHEN });
  }));
  k.gear("armor", 2, () => {
    const logs = [[.44, .3, .255, .02], [.5, .345, .3, .03], [.56, .335, .29, .035], [.565, .335, .29, .035], [.635, .395, .33, .02], [.7, .37, .29, .01], [.705, .37, .29, .01], [.77, .395, .31, 0], [.84, .3, .24, -.02]];
    logs.slice(1).forEach(([y, w, d, z], i) => { const [y0, w0, d0, z0] = logs[i], [color, tip] = PLANKS[(i / 3 | 0) % 3]; if (y - y0 > .01) k.on("chest").loft(color, [[y0, w0, d0, 0, z0], [y, w, d, 0, z]], { n: 10, tip, jitter: .07 }); });
    k.both(s => k.tube(ROPE, [[s * .14, .85, .22], [s * .16, .77, .305], [s * .165, .635, .345], [s * .15, .5, .32], [s * .13, .43, .26]], .02, { n: 4 }));
  });
  k.gear("armor", 3, () => {
    k.on("head").loft(BARK, [[1.0, .235, .235, 0, .18], [1.08, .215, .215, 0, .17], [1.2, .2, .2, 0, .16]], { n: 10, tip: 0x8d683d, jitter: .1 });
    [[HEARTWOOD, .175], [0x9c7440, .125], [HEARTWOOD, .095], [0x9c7440, .045]].forEach(([color, r], i) => k.loft(color, [[1.195, r], [1.208 + i * .006, r]], { n: 10, at: [0, 0, .16] }));
    for (const a of [30, 100, 170, 245, 320]) k.tube(BARK, [[Math.sin(a * RAD) * .2, 1.07, .17 + Math.cos(a * RAD) * .2], [Math.sin(a * RAD) * .28, .99, .17 + Math.cos(a * RAD) * .28]], [.05, .02], { n: 5, tip: 0x8d683d });
    k.both(s => branch(k, [s * .17, 1.12, .15], [s * .4, 1.3, .16], .045, .15, { bare: s < 0, tip: 0x8d683d }));
  });
  k.gear("armor", 4, () => k.both((s, side) => {
    k.on("fore" + side).tube(BARK, [[s * .47, .54, .055], [s * .47, .36, .145]], [.16, .15], { n: 8, tip: 0x8d683d, jitter: .1 });
    for (const t of [.25, .75]) rope(k, mix([s * .47, .54, .055], [s * .47, .36, .145], t), .163, .026, { sides: 12, rot: [26, 0, 0] });
    k.on("shin" + side).tube(BARK, [[s * .175, .22, .03], [s * .18, .08, -.02]], [.135, .13], { n: 7, tip: 0x8d683d, jitter: .1 });
    rope(k, [s * .178, .15, .005], .14, .024, { sides: 12 });
  }));
  k.gear("armor", 5, () => {
    k.both((s, side) => {
      k.on("arm" + side);
      branch(k, [s * .42, .96, -.06], [s * .62, 1.24, -.1], .05, .18, { tip: 0x8d683d });
      for (const [z, h] of [[.06, .24], [.18, .19]]) k.tube(0xb39a6c, [[s * .44, .95, z], [s * .57, 1.02, z], [s * .62, 1.02 + h, z + .02]], [.058, .048, .004], { sides: 7, tip: 0xf6ecd0, paint: horn });
      k.ball(moss, [s * .36, .99, .02], [.13, .05, .17], { rough: .25, tip: LICHEN });
      k.on("fore" + side); for (const a of [40, 90, 140]) k.spike(bone_, [s * (.47 + Math.sin(a * RAD) * .14), .45 + Math.cos(a * RAD) * .06, .1 + Math.cos(a * RAD) * .12], [s * (.47 + Math.sin(a * RAD) * .27), .47 + Math.cos(a * RAD) * .1, .1 + Math.cos(a * RAD) * .2], .04, { n: 5 });
    });
    k.on("head"); for (const [x, z, turn, size] of [[-.03, .15, 200, .2], [.03, .17, 60, .22], [0, .13, 310, .18]]) leaf(k, [x, 1.21, z], [40, turn, 0], size);
    k.tube(0x6f8f35, [[0, 1.2, .16], [.02, 1.36, .15]], [.02, .012], { n: 4 });
  });
  // Health: a necklace of teeth, a studded club, skulls it has taken.
  k.gear("health", 3, () => { for (const a of [-56, -28, 0, 28, 56]) { const x = Math.sin(a * RAD), z = Math.cos(a * RAD); k.on("chest").spike(bone_, [x * .3, .82, z * .26], [x * .37, .68, z * .33], .042, { n: 5 }); } });
  k.gear("health", 9, () => k.on("hips").both(s => trophy(k, [s * .26, .34, .16], .1, s * 28)));
  arms(k, skin, [.14, .115, .1, .13], { tip: light, claws: bone_ });
  k.both((s, side) => {
    k.on("arm" + side).ball(moss, [s * .37, .88, .02], [.16, .09, .15], { rough: .2, fine: 2, tip: 0x79a83a, jitter: .1 });
    k.on("fore" + side).ring(0x3c2616, [s * .47, .41, .13], .125, .026, { n: 8, m: 4, rot: [68, 0, 0] });
  });
  k.on("foreR");
  const grip = [-.47, .29, .2], rot = [58, 14, 0], up = shaft(k, 0x7a4c2b, grip, rot, .2, .3, .042);
  // A boulder on a trunk, mossy on top, split where it has struck and held by a rope.
  k.loft(0x767b74, [[.25, .08, .08], [.31, .14, .13], [.42, .168, .155], [.55, .165, .15], [.65, .12, .115], [.685, .03, .03]], { sides: 12, at: grip, rot, tip: 0xb3b8ae, jitter: .1, paint: (x, y, z, i) => i % 12 === 4 && y < .6 ? [0x3c413c, .8] : [0x5f8a34, y > .5 && x > 0 ? .55 : 0] });
  rope(k, up([0, .36, 0]), .162, .026, { rot: [58 + 90, 14, 0] });
  k.gear("health", 6, () => { k.on("foreR"); for (const y of [.45, .6]) rope(k, up([0, y, 0]), y < .5 ? .175 : .16, .03, { rot: [58 + 90, 14, 0] }); for (const [a, y] of [[0, .42], [1.6, .47], [3.1, .4], [4.7, .5], [.8, .58], [3.9, .58]]) k.spike(bone_, up([Math.sin(a) * .15, y, Math.cos(a) * .14]), up([Math.sin(a) * .28, y + .03, Math.cos(a) * .27]), .035, { n: 4 }); });
  k.on("head").loft(skin, [[.77, .1, .08, 0, .25], [.82, .165, .14, 0, .22], [.93, .2, .185, 0, .19], [1.03, .2, .195, 0, .175], [1.11, .15, .16, 0, .15], [1.15, .04, .05, 0, .14]], { tip: light, sides: 16 });
  // A shovel of a jaw, and a nose that hangs over it.
  k.ball(light, [0, .835, .31], [.17, .085, .135], { fine: 2, tip: 0xb9cb74 });
  k.tube(0x7b9a45, [[0, 1.02, .355], [0, .985, .425], [0, .92, .475], [0, .855, .475], [0, .825, .455]], [.035, .052, .066, .055, .02], { sides: 9, tip: 0x9db85a });
  k.both(s => k.ball(0x7b9a45, [s * .058, .885, .43], [.036, .032, .04], { fine: 1 }));
  k.tube(0x2a1310, [[-.15, .862, .355], [-.08, .876, .425], [0, .87, .445], [.08, .876, .425], [.15, .862, .355]], [.006, .014, .016, .014, .006], { sides: 5, jitter: 0 });
  k.both(s => {
    k.spike(0xfff0cc, [s * .105, .85, .395], [s * .165, 1.03, .42], .042, { sides: 7, bend: [s * .03, -.02, .035] });
    ear(k, s, [s * .18, .95, .14], [-18, s * 26, s * -4], .33, skin, light, 0x8f7a48, { rise: .5 });
  });
  eyes(k, 0xffc233, [.083, 1.0, .355], .04, { brow: moss, angry: 14, squint: .7 });
  k.ball(moss, [0, 1.09, .16], [.16, .07, .15], { rough: .25, tip: 0x79a83a });
  return k.creature("gd2-troll", 1.3, biped({
    speed: 1.1 / 1.45, step: .38, duty: .64, lift: .1, bob: .035, sway: .05, lean: 10, twist: 9, roll: 7, swing: 17, heavy: 1.25, death: "front", idle: 2.8, look: 10,
    arms: { both: { arm: [2, 0, 6], fore: [-10, 0, 0] } }
  }));
}

export function golem() {
  const k = body({ hips: [0, .36, 0], chest: [0, .5, 0], head: [0, .92, .1], arm: [.4, .86, 0], fore: [.52, .58, .03], hand: [.54, .33, .1], leg: [.155, .36, 0], shin: [.17, .21, .02], foot: [.175, .06, -.01] });
  const rock = 0x7d7a74, light = 0xb0aca0, dark = 0x55534f, glow = 0x5ff5e4, moss = 0x5d8f2c;
  const stone = (at, size, o = {}) => k.ball(o.color ?? rock, at, size, { rough: .2, tip: light, jitter: .08, ...o });
  k.both((s, side) => {
    k.on("leg" + side).ball(glow, [s * .165, .22, .02], .07, { mat: GLOW, detail: 0 });
    k.box(rock, [s * .16, .31, 0], [.21, .17, .23], { chamfer: .04, tip: light, rot: [0, s * 8, 0] });
    k.on("shin" + side).box(rock, [s * .175, .14, .01], [.23, .15, .25], { chamfer: .045, tip: light, rot: [0, -s * 6, 0] });
    k.on("foot" + side).box(dark, [s * .18, .045, .04], [.25, .09, .33], { chamfer: .03, tip: rock });
    k.on("arm" + side).ball(glow, [s * .5, .6, .03], .085, { mat: GLOW, detail: 0 });
    stone([s * .43, .92, 0], [.215, .185, .225]);
    k.box(rock, [s * .485, .71, .015], [.19, .2, .2], { chamfer: .045, tip: light, rot: [0, 0, s * 14] });
    k.ball(moss, [s * .42, 1.055, -.02], [.17, .06, .17], { rough: .3, tip: 0x93c548 });
    k.on("fore" + side).box(rock, [s * .53, .46, .06], [.25, .24, .25], { chamfer: .06, tip: light, top: [.85, .85] });
    k.box(dark, [s * .545, .285, .11], [.29, .17, .27], { chamfer: .055, tip: rock });
    for (const z of [-.075, .015, .105]) k.box(rock, [s * .60, .235, .11 + z], [.1, .1, .075], { chamfer: .025 });
    k.ring(glow, [s * .53, .365, .08], .128, .017, { mat: GLOW, n: 4, m: 4, rot: [90, 45, 0] });
  });
  k.on("hips").box(dark, [0, .39, 0], [.36, .17, .28], { chamfer: .05, tip: rock });
  k.ball(glow, [0, .49, 0], [.17, .07, .13], { mat: GLOW });
  k.on("chest").loft(rock, [[.5, .2, .17], [.62, .32, .235], [.84, .4, .265], [.98, .28, .21], [1.0, .15, .13]], { n: 8, square: .8, tip: light, jitter: .1 });
  k.box(dark, [-.17, .8, .235], [.26, .22, .1], { chamfer: .04, rot: [-12, -12, 6], tip: light }); k.box(rock, [.18, .77, .235], [.24, .26, .1], { chamfer: .04, rot: [-12, 14, -8], tip: light });
  // The heart, with cracks of light running from it.
  k.loft(dark, [[-.03, .105], [.03, .09]], { n: 6, at: [0, .74, .29], rot: [82, 0, 0] });
  k.gem(0xb8fff6, [0, .74, .325], .062, .1, { rot: [82, 0, 0] });
  for (const path of [[[.06, .82, .3], [.12, .88, .29], [.11, .95, .235]], [[-.06, .68, .305], [-.13, .62, .285], [-.2, .63, .235]], [[-.05, .82, .3], [-.13, .9, .28]], [[.06, .67, .3], [.13, .58, .27]]]) k.tube(glow, path, .014, { n: 4, mat: GLOW });
  k.ball(moss, [.15, 1.0, -.08], [.17, .05, .14], { rough: .3, tip: 0x93c548 }); k.ball(moss, [-.2, .98, -.1], [.12, .05, .12], { rough: .3, tip: 0x93c548 });
  for (const [x, z, h, r] of [[0, -.17, .4, .07], [-.14, -.15, .29, .055], [.13, -.17, .27, .055], [-.24, -.08, .17, .04], [.05, -.25, .22, .045]]) crystal(k, glow, [x, .93, z], [x * 1.7, .93 + h, z - h * .45], r, { tip: 0xd6fffa });
  k.on("head").box(rock, [0, 1.07, .13], [.29, .24, .27], { chamfer: .06, tip: light, top: [.85, .85], jitter: .08 });
  k.box(dark, [0, .97, .2], [.25, .1, .2], { chamfer: .035, tip: rock });
  k.box(0x20282a, [0, 1.065, .255], [.25, .075, .05], { jitter: 0 });
  k.both(s => k.box(glow, [s * .062, 1.068, .275], [.085, .045, .04], { mat: GLOW, rot: [0, 0, s * 12], chamfer: .01, jitter: 0 }));
  k.box(light, [0, 1.13, .235], [.3, .075, .13], { chamfer: .025, rot: [14, 0, 0] });
  k.gem(glow, [0, 1.185, .16], .04, .07);
  return k.creature("gd2-golem", 1.3, biped({
    speed: 1.05 / 1.5, step: .34, duty: .66, lift: .09, bob: .03, sway: .055, lean: 6, twist: 7, roll: 7, swing: 15, heavy: 1.35, death: "front", idle: 3.2, look: 8, nod: 2,
    arms: { both: { arm: [0, 0, 4], fore: [-8, 0, 0] } }
  }));
}

export function necromancer() {
  const k = body({ hips: [0, .42, 0], chest: [0, .58, 0], head: [0, .85, .05], arm: [.2, .78, .02], fore: [.31, .62, .05], hand: [.35, .52, .17], leg: [.09, .4, 0], shin: [.1, .23, .03], foot: [.11, .06, 0] });
  const robe = 0x55278a, light = 0x8a4fc0, dark = 0x2f1450, gold = 0xe0a83a, glow = 0xc97bff, ivory = 0xeadfc0;
  k.joint("robe", "hips", [0, .42, 0]).joint("orb", "foreL", [.36, .74, .2]);
  legs(k, dark, [.07, .06, .05], [.12, .07, .2], { foot: 0x3a2030 });
  k.on("robe").loft(robe, [[.07, .27, .27], [.13, .265, .265], [.3, .215, .2], [.46, .165, .145]], { n: 11, tip: light, jitter: .1 });
  k.loft(gold, [[.045, .275, .275], [.105, .277, .277]], { n: 11, mat: METAL });
  k.loft(dark, [[.04, .262], [.05, .262]], { n: 11 });
  k.loft(dark, [[.1, .055, .03, 0, .25], [.3, .05, .03, 0, .19], [.46, .04, .03, 0, .135]], { n: 6 });
  for (const y of [.16, .26, .36]) k.ball(glow, [0, y, .285 - (y - .1) * .33], .022, { detail: 0, mat: GLOW });
  k.on("hips").ring(0x7a1f2c, [0, .46, 0], .165, .034, { n: 10, m: 4, scale: [1, .88, 1] });
  k.plate(0xa22b38, [[-.045, 0], [.045, 0], [.05, -.24], [0, -.29], [-.05, -.23]], .02, { at: [.09, .46, .15], rot: [-16, 20, 0] });
  k.box(0x6b4128, [-.17, .4, .08], [.05, .14, .12], { rot: [0, 0, -8] }); k.box(ivory, [-.175, .4, .085], [.03, .12, .125], { rot: [0, 0, -8] });
  k.on("chest").loft(robe, [[.45, .16, .14], [.62, .19, .155], [.78, .22, .15], [.86, .1, .1]], { n: 10, tip: light });
  k.loft(dark, [[.7, .3, .235], [.78, .27, .2], [.88, .14, .14]], { n: 10, tip: robe, jitter: .1 });
  k.ring(gold, [0, .705, 0], .297, .02, { mat: METAL, n: 12, m: 4, scale: [1, .8, 1] });
  k.ball(ivory, [0, .72, .235], [.055, .06, .045]); k.both(s => k.ball(glow, [s * .022, .73, .272], .015, { detail: 0, mat: GLOW }));
  k.both((s, side) => {
    k.on("arm" + side).tube(robe, [[s * .19, .79, .01], [s * .26, .7, .03], [s * .32, .62, .06]], [.085, .08, .085], { tip: light });
    k.on("fore" + side).tube(robe, [[s * .3, .64, .04], [s * .34, .56, .12], [s * .355, .52, .19]], [.075, .095, .12], { tip: light });
    k.ring(gold, [s * .355, .518, .19], .115, .017, { mat: METAL, n: 9, m: 4, rot: [28, s * 14, 0] });
    k.ball(ivory, [s * .36, .5, .24], [.05, .045, .055], { detail: 0 });
    for (const x of [-.035, 0, .035]) k.tube(ivory, [[s * .36 + x, .5, .27], [s * .36 + x * 1.3, side === "L" ? .55 : .51, .32], [s * .36 + x, side === "L" ? .6 : .47, .32]], [.018, .015, .005], { n: 4 });
  });
  k.on("orb").ball(0xefc8ff, [.36, .74, .24], [.07, .08, .07], { mat: GLOW, detail: 0 });
  for (const a of [0, 2.1, 4.2]) k.spike(glow, [.36 + Math.sin(a) * .06, .76, .24 + Math.cos(a) * .06], [.36 + Math.sin(a + .7) * .05, .9, .24 + Math.cos(a + .7) * .05], .035, { n: 4, mat: GLOW });
  k.on("foreR");
  const up = shaft(k, 0x5a3a22, [-.36, .49, .27], [8, 0, 6], .42, .56, .026);
  k.ball(ivory, up([0, .62, 0]), [.085, .095, .095], { tip: 0xfff6dc }); k.box(ivory, up([0, .53, .03]), [.09, .06, .1], { chamfer: .015 });
  k.both(s => { k.ball(glow, up([s * .034, .625, .078]), .026, { detail: 0, mat: GLOW }); k.spike(0x6d5a48, up([s * .06, .66, 0]), up([s * .17, .82, .02]), .032, { n: 5, bend: [s * .05, -.01, 0] }); });
  k.gem(glow, up([0, .8, 0]), .05, .13);
  // Skull under a wide, crooked hat.
  k.on("head").ball(ivory, [0, .965, .09], [.17, .165, .175], { tip: 0xfff6dc });
  k.box(ivory, [0, .865, .165], [.165, .09, .12], { chamfer: .025 }); k.box(0x2a1826, [0, .868, .222], [.13, .016, .02], { jitter: 0 });
  for (const x of [-.045, 0, .045]) k.box(0x4a3542, [x, .87, .228], [.008, .05, .01], { chamfer: .002, jitter: 0 });
  k.spike(0x2a1826, [0, .905, .255], [0, .95, .24], .02, { n: 3 });
  eyes(k, glow, [.07, .985, .225], .044, { blank: true, socket: 0x1c0c26, squint: .85 });
  k.both(s => k.tube(0x9d96a8, [[s * .15, .96, .06], [s * .2, .84, .1], [s * .17, .72, .15]], [.05, .04, .005], { n: 5 }));
  k.loft(robe, [[1.03, .36, .35, 0, .05], [1.055, .35, .34, 0, .05], [1.085, .2, .2, 0, .05]], { n: 12, tip: light, jitter: .09 });
  k.ring(gold, [0, 1.042, .05], .35, .015, { mat: METAL, n: 12, m: 4 });
  k.tube(robe, [[0, 1.05, .05], [0, 1.18, .035], [.015, 1.32, -.03], [.05, 1.42, -.15], [.09, 1.4, -.27]], [.205, .15, .1, .055, .008], { n: 9, tip: light, side: [1, 0, 0] });
  k.tube(0xa22b38, [[0, 1.075, .048], [0, 1.125, .043]], [.205, .18], { n: 9 });
  k.gem(glow, [0, 1.1, .235], .035, .07); 
  return k.creature("gd2-necromancer", 1.38, biped({
    speed: 1.65 / 1.3, step: .3, duty: .6, lift: .07, bob: .02, sway: .02, lean: 9, twist: 6, roll: 4, swing: 5, crouch: .01, idle: 2.6, look: 14,
    arms: { L: { arm: [-20, 0, 8], fore: [-22, 0, 0] }, R: { arm: [-8, 0, 6], fore: [4, 0, 0] } },
    extra(p, t, wave, still) { p.robe = [still ? 0 : 5 + wave(t * 2) * 3, wave(t) * (still ? 1 : 5), 0]; p.orb = [0, t * 120, 0, 0, wave(t * (still ? 1 : 2)) * .025, 0]; },
    rest: { robe: [-6, 0, 0], orb: [0, 0, 0, 0, -.2, 0, .05, .05] }
  }));
}

export function deathknight() {
  const k = body({ hips: [0, .4, 0], chest: [0, .55, 0], head: [0, .87, .05], arm: [.3, .83, 0], fore: [.41, .61, 0], hand: [.42, .42, .1], leg: [.13, .4, 0], shin: [.145, .23, .02], foot: [.15, .06, -.01] });
  const steel = 0x46536f, light = 0x8092b5, dark = 0x262c40, gold = 0xd9a03a, fire = 0xff5340, hot = 0xffa07a, cloth = 0x8c1d2e;
  cape(k, cloth, [.88, -.17], .36, .74, { tip: 0xc23440 });
  legs(k, steel, [.115, .09, .075], [.18, .1, .3], { foot: steel, footMat: METAL, knee: gold, tip: light });
  k.on("hips").loft(dark, [[.32, .19, .16], [.42, .2, .165], [.5, .17, .14]], { n: 8 });
  k.ring(gold, [0, .465, 0], .2, .03, { mat: METAL, n: 10, m: 4, scale: [1, .84, 1] });
  k.both(s => { for (const [x, a, z] of [[.075, 10, .165], [.185, 58, .07], [.17, 125, -.08]]) k.plate(steel, [[-.085, 0], [.085, 0], [.075, -.16], [0, -.2], [-.075, -.16]], .025, { puff: .015, mat: METAL, tip: light, at: [s * x, .46, z], rot: [-14, s * a, 0] }); });
  k.plate(cloth, [[-.06, 0], [.06, 0], [.06, -.24], [0, -.3], [-.06, -.24]], .02, { at: [0, .46, .19], rot: [-6, 0, 0], tip: 0xc23440 });
  k.on("chest").loft(steel, [[.47, .17, .14], [.6, .225, .19, 0, .015], [.78, .28, .2], [.88, .16, .14]], { n: 8, square: .9, mat: METAL, tip: light });
  k.gem(fire, [0, .71, .215], .062, .12, { rot: [80, 0, 0] });
  k.both(s => { k.tube(fire, [[s * .07, .74, .215], [s * .15, .81, .185], [s * .2, .85, .12]], .013, { n: 4, mat: GLOW }); k.tube(gold, [[s * .02, .56, .2], [s * .13, .62, .185], [s * .24, .72, .1]], .017, { n: 4, mat: METAL }); });
  arms(k, dark, [.1, .08, .07, .082], { cuff: steel, cuffMat: METAL, hand: dark });
  k.both((s, side) => {
    k.on("arm" + side);
    k.loft(steel, [[-.075, .175, .185], [-.03, .19, .2], [.05, .15, .165], [.1, .06, .08]], { n: 8, at: [s * .345, .85, 0], rot: [0, 0, s * -16], mat: METAL, tip: light });
    k.loft(gold, [[-.09, .165, .175], [-.06, .187, .197]], { n: 8, at: [s * .345, .85, 0], rot: [0, 0, s * -16], mat: METAL });
    k.spike(light, [s * .35, .92, 0], [s * .5, 1.12, -.03], .055, { n: 5, mat: METAL, bend: [s * .04, -.03, 0] });
    k.spike(light, [s * .42, .88, .07], [s * .56, .97, .09], .038, { n: 5, mat: METAL }); k.spike(light, [s * .42, .88, -.08], [s * .56, .97, -.12], .038, { n: 5, mat: METAL });
  });
  k.on("foreR"); sword(k, [-.425, .39, .15], held([72, -7, 0]), .74, .15, { blade: 0x5d6a88, guard: gold, rune: fire, shape: (L, w, y) => [[-w * .5, y], [w * .5, y], [w * .42, y + L * .3], [w * .62, y + L * .42], [w * .45, y + L * .52], [w * .5, y + L * .8], [0, y + L], [-w * .5, y + L * .8], [-w * .45, y + L * .52], [-w * .62, y + L * .42], [-w * .42, y + L * .3]] });
  k.on("head").loft(steel, [[.86, .13, .13, 0, .08], [.93, .185, .195, 0, .07], [1.06, .195, .205, 0, .06], [1.16, .15, .16, 0, .05], [1.205, .05, .06, 0, .04]], { n: 9, mat: METAL, tip: light });
  k.box(0x0d0a12, [0, 1.025, .235], [.285, .075, .07], { jitter: 0 });
  k.both(s => k.plate(hot, [[.02, -.024], [.125, -.005], [.12, .034], [.02, .004]].map(([x, y]) => [x * s, y]), .02, { at: [0, 1.025, .275], mat: GLOW, jitter: 0 }));
  k.plate(light, [[-.022, .1], [.022, .1], [.03, -.03], [.02, -.17], [-.02, -.17], [-.03, -.03]], .035, { puff: .02, mat: METAL, at: [0, 1.04, .265] });
  for (const s of [-1, 1]) for (const y of [.92, .955]) k.box(0x0d0a12, [s * .075, y, .24], [.07, .013, .05], { rot: [0, s * 22, 0], jitter: 0 });
  k.loft(gold, [[1.075, .2, .212, 0, .058], [1.11, .185, .195, 0, .055]], { n: 9, mat: METAL });
  k.both(s => k.tube(0xe6d8b8, [[s * .17, 1.1, .06], [s * .3, 1.15, .05], [s * .37, 1.27, .1], [s * .33, 1.38, .16]], [.06, .052, .034, 0], { n: 6, tip: 0x4a3230 }));
  [[.2, 1.17, .15], [.1, 1.215, .2], [-.01, 1.21, .21], [-.11, 1.15, .2], [-.17, 1.05, .18]].forEach(([z, y, l]) => k.plate(cloth, [[-.06, -.03], [.06, -.03], [.01, l], [-.065, l * .8]], .045, { puff: .012, at: [0, y, z], rot: [-14, 90, 0], tip: 0xff5a4a }));
  return k.creature("gd2-deathknight", 1.36, biped({
    speed: 1.8 / 1.5, step: .42, duty: .6, lift: .1, bob: .028, sway: .03, lean: 6, twist: 8, roll: 4, swing: 19, heavy: 1.15, death: "front", idle: 2.6, look: 10,
    arms: { L: { arm: [0, 0, 8], fore: [-22, 0, 0] }, R: { arm: [2, 0, 12], fore: [-22, 0, 0], swing: .7 } }, extra: swing
  }));
}
