// The four at the end of the shop: Ghoul Lord, colossus, revenant, sovereign.
import { biped, METAL, GLOSS, GLOW } from "./kit.js";
import { body, legs, arms, eyes, shaft, held, bone, wing, mix } from "./parts.js";
import { cape, swing, crystal } from "./creatures-large.js";

function crown(k, color, at, r, h, n, gem, o = {}) {
  k.loft(color, [[-.03, r * 1.02], [.045, r * 1.06]], { n: 10, at, mat: METAL, ...o });
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, tall = i ? (i % 2 ? .72 : 1) : 1.3, p = [at[0] + Math.sin(a) * r, at[1], at[2] + Math.cos(a) * r];
    k.spike(color, [p[0], p[1] + .02, p[2]], [p[0] + Math.sin(a) * r * .22, p[1] + h * tall, p[2] + Math.cos(a) * r * .22], r * .26, { n: 4, mat: METAL, ...o });
    if (gem != null && i % 2 === 0) k.ball(gem, [p[0] + Math.sin(a) * r * .1, p[1] + .012, p[2] + Math.cos(a) * r * .1], r * .15, { detail: 0, mat: GLOW });
  }
}

export function brute() {
  const k = body({ hips: [0, .36, 0], chest: [0, .52, 0], head: [0, .84, .12], arm: [.32, .81, .02], fore: [.45, .59, .02], hand: [.46, .37, .13], leg: [.145, .36, 0], shin: [.165, .21, .04], foot: [.17, .06, -.02] });
  const skin = 0xa8283a, light = 0xe0584e, gold = 0xeeb23c, cloth = 0x4b1f5c, leather = 0x54301f, iron = 0x6f7885, bone_ = 0xf5e6c2;
  cape(k, cloth, [.88, -.18], .42, .72, { tip: 0x7d3796 });
  legs(k, skin, [.125, .1, .08], [.2, .1, .28], { tip: light, claws: bone_ });
  k.on("hips").loft(leather, [[.24, .25, .2], [.35, .25, .21], [.43, .235, .195]], { n: 9 });
  k.ring(gold, [0, .425, 0], .232, .034, { mat: METAL, n: 11, m: 4, scale: [1, .86, 1] });
  k.gem(0x67f0a0, [0, .425, .225], .05, .08, { rot: [84, 0, 0] });
  k.plate(cloth, [[-.12, 0], [.12, 0], [.1, -.22], [0, -.28], [-.1, -.22]], .025, { at: [0, .41, .2], rot: [-8, 0, 0], tip: 0x7d3796 });
  k.plate(gold, [[-.105, -.19], [.105, -.19], [.1, -.23], [0, -.29], [-.1, -.23]], .035, { at: [0, .41, .2], rot: [-8, 0, 0], mat: METAL });
  k.both(s => k.plate(leather, [[-.08, 0], [.08, 0], [.07, -.18], [-.07, -.18]], .03, { at: [s * .2, .41, .1], rot: [-10, s * 55, 0], tip: 0x855132 }));
  k.on("chest").loft(skin, [[.38, .21, .18], [.56, .3, .235, 0, .02], [.74, .33, .225], [.88, .2, .16, 0, .02]], { n: 9, tip: light, jitter: .07 });
  k.both(s => k.ball(light, [s * .115, .73, .165], [.115, .085, .07], { jitter: .04 })); k.ball(light, [0, .56, .175], [.16, .12, .08], { jitter: .04 });
  k.tube(leather, [[-.27, .82, .14], [0, .65, .255], [.23, .47, .18]], .032, { n: 4, wide: 1.2 });
  k.loft(gold, [[-.02, .075], [.03, .055]], { n: 8, at: [0, .655, .265], rot: [80, 0, 0], mat: METAL }); k.ball(0x67f0a0, [0, .66, .295], .034, { detail: 0, mat: GLOW });
  for (let i = 0; i < 9; i++) { const a = (i - 4) * .33 + Math.PI; k.spike(0xe9dcc3, [Math.sin(a) * .17, .87, Math.cos(a) * .15 + .02], [Math.sin(a) * .33, .96, Math.cos(a) * .3], .07, { n: 4 }); }
  arms(k, skin, [.125, .1, .085, .11], { tip: light, claws: bone_, cuff: leather });
  k.both((s, side) => {
    k.on("fore" + side).ring(gold, [s * .458, .43, .095], .125, .024, { mat: METAL, n: 9, m: 4, rot: [70, 0, 0] });
    k.on("arm" + side).loft(iron, [[-.08, .175, .18], [-.02, .185, .19], [.06, .13, .14], [.095, .05, .06]], { n: 8, at: [s * .36, .87, .02], rot: [0, 0, s * -20], mat: METAL, tip: 0xaab4c0 });
    k.loft(gold, [[-.095, .18, .185], [-.06, .19, .195]], { n: 8, at: [s * .36, .87, .02], rot: [0, 0, s * -20], mat: METAL });
    for (const [x, z] of [[.02, -.09], [.05, .02], [.02, .13]]) k.spike(bone_, [s * (.38 + x), .92, z], [s * (.5 + x), 1.08, z * 1.3], .042, { n: 5 });
  });
  k.on("foreR");
  const at = [-.465, .34, .18], rot = held([64, 6, 0]), up = shaft(k, leather, at, rot, .24, .56, .036);
  k.box(iron, up([0, .56, 0]), [.42, .25, .25], { chamfer: .045, rot, mat: METAL, tip: 0x9aa5b1 });
  k.both(s => { k.box(gold, up([s * .185, .56, 0]), [.07, .275, .275], { chamfer: .03, rot, mat: METAL }); k.ball(0x67f0a0, up([s * .222, .56, 0]), [.05, .05, .05], { detail: 0, mat: GLOW }); });
  k.gem(gold, up([0, -.27, 0]), .05, .1, { mat: METAL, rot });
  // The Ghoul's own face, grown broad and old.
  k.on("head").ball(skin, [0, .985, .15], [.235, .205, .225], { tip: light, rough: .05 });
  k.box(light, [0, .875, .265], [.29, .13, .19], { chamfer: .045, tip: skin });
  k.tube(0xc23a42, [[0, 1.03, .33], [0, .97, .43], [0, .91, .43]], [.05, .068, .04], { n: 6 });
  k.box(0x33090f, [0, .885, .355], [.22, .05, .02], { jitter: 0 });
  for (const x of [-.085, -.03, .03, .085]) k.spike(bone_, [x, .865, .362], [x, .92, .37], .024, { n: 4 });
  k.both(s => k.spike(bone_, [s * .115, .86, .345], [s * .15, .99, .385], .036, { n: 5, bend: [s * .02, -.01, .02] }));
  eyes(k, 0xfff07a, [.1, 1.035, .325], .054, { brow: 0x6d1424, squint: .72 });
  k.both(s => {
    const rot = [-28, s > 0 ? 20 : 160, 4];
    k.plate(skin, [[0, -.06], [.14, -.1], [.34, -.01], [.44, .1], [.2, .1], [.04, .07]], .035, { puff: .022, tip: light, at: [s * .2, 1.0, .1], rot });
    k.plate(0x5e1730, [[.04, -.03], [.14, -.055], [.31, .025], [.15, .055]], .085, { at: [s * .2, 1.0, .1], rot, jitter: 0 });
    k.ring(gold, [s * .43, .95, .02], .04, .012, { mat: METAL, n: 8, m: 4, rot: [0, 40, 0] });
  });
  crown(k, gold, [0, 1.145, .11], .185, .17, 8, 0x67f0a0);
  k.ball(cloth, [0, 1.16, .11], [.16, .08, .16], { tip: 0x7d3796 });
  return k.creature("gd2-brute", 1.34, biped({
    speed: 1.4 / 1.7, step: .36, duty: .64, lift: .09, bob: .03, sway: .045, lean: 9, twist: 8, roll: 6, swing: 17, heavy: 1.3, death: "front", idle: 2.8, look: 13,
    arms: { L: { arm: [2, 0, 8], fore: [-20, 0, 0] }, R: { arm: [2, 0, 12], fore: [-18, 0, 0], swing: .7 } }, extra: swing
  }));
}

export function colossus() {
  const k = body({ hips: [0, .36, 0], chest: [0, .5, 0], head: [0, .9, .16], arm: [.42, .86, 0], fore: [.56, .58, .03], hand: [.57, .3, .11], leg: [.17, .36, 0], shin: [.19, .21, .02], foot: [.195, .06, -.01] });
  const rock = 0x4a3a3e, light = 0x7d6660, dark = 0x2b2028, lava = 0xff5312, hot = 0xffa030, horn = 0xa08e86;
  k.both((s, side) => {
    k.on("leg" + side).ball(lava, [s * .18, .22, .02], .085, { mat: GLOW, detail: 0 }); k.box(rock, [s * .175, .315, 0], [.25, .18, .27], { chamfer: .05, tip: light });
    k.on("shin" + side).box(rock, [s * .19, .145, .015], [.26, .15, .29], { chamfer: .05, tip: light, rot: [0, s * -6, 0] });
    k.on("foot" + side).box(dark, [s * .2, .05, .05], [.29, .1, .38], { chamfer: .035, tip: rock }); for (const x of [-.09, 0, .09]) k.spike(horn, [s * .2 + x, .035, .22], [s * .2 + x * 1.2, .008, .32], .034, { n: 4 });
    k.on("arm" + side).ball(lava, [s * .54, .6, .03], .105, { mat: GLOW, detail: 0 });
    k.ball(rock, [s * .46, .91, 0], [.245, .21, .25], { rough: .16, tip: light, jitter: .08 });
    k.box(rock, [s * .52, .71, .015], [.22, .2, .23], { chamfer: .05, tip: light, rot: [0, 0, s * 14] });
    // Slabs of cooled crust with the fire showing between them.
    k.box(lava, [s * .47, 1.07, 0], [.3, .09, .36], { mat: GLOW, rot: [0, 0, s * -20], chamfer: .02 });
    for (const z of [-.125, .125]) k.box(dark, [s * .48, 1.085, z], [.32, .11, .17], { chamfer: .03, rot: [z * 60, 0, s * -20], tip: light, jitter: .1 });
    k.spike(horn, [s * .5, 1.08, -.1], [s * .68, 1.32, -.16], .07, { n: 5, bend: [s * .05, -.04, 0], tip: 0x3a2c30 }); k.spike(horn, [s * .55, 1.05, .09], [s * .73, 1.21, .12], .055, { n: 5, bend: [s * .04, -.03, 0], tip: 0x3a2c30 });
    k.on("fore" + side).box(rock, [s * .565, .46, .06], [.29, .22, .3], { chamfer: .065, tip: light, top: [.82, .82] });
    k.box(lava, [s * .57, .345, .095], [.26, .06, .27], { mat: GLOW, chamfer: .02 });
    k.box(dark, [s * .575, .255, .12], [.35, .17, .33], { chamfer: .06, tip: rock });
    for (const z of [-.1, 0, .1]) { k.box(rock, [s * .62, .2, .12 + z], [.16, .12, .085], { chamfer: .028, tip: light }); }
    k.tube(hot, [[s * .72, .5, .02], [s * .725, .44, .09], [s * .7, .4, .14]], .016, { n: 4, mat: GLOW });
  });
  k.on("hips").box(dark, [0, .39, 0], [.42, .19, .32], { chamfer: .06, tip: rock }); k.ball(lava, [0, .5, 0], [.21, .075, .16], { mat: GLOW });
  k.on("chest").loft(rock, [[.51, .23, .19], [.63, .36, .27], [.84, .44, .3], [.99, .31, .24], [1.02, .17, .15]], { n: 9, square: .82, tip: light, jitter: .1 });
  k.box(lava, [0, .77, .235], [.4, .3, .1], { mat: GLOW, chamfer: .04, rot: [-10, 0, 0] });
  for (const [x, y, w, h, r] of [[-.155, .86, .27, .17, 8], [.155, .855, .27, .16, -10], [-.13, .69, .22, .13, -8], [.135, .685, .23, .12, 9]]) k.box(dark, [x, y, .275], [w, h, .1], { chamfer: .035, tip: light, rot: [-10, x * 60, r], jitter: .1 });
  k.gem(0xffe08a, [0, .775, .335], .075, .11, { rot: [84, 0, 0] });
  // A volcano's mouth between the shoulders.
  k.loft(dark, [[.93, .24, .19], [1.06, .19, .16], [1.12, .16, .135]], { n: 8, at: [0, 0, -.12], tip: light, jitter: .12 }); k.ball(hot, [0, 1.12, -.12], [.13, .035, .11], { mat: GLOW });
  for (const [x, z, h] of [[.03, -.12, .17], [-.06, -.15, .11], [.07, -.17, .1]]) k.spike(lava, [x, 1.11, z], [x * 1.5, 1.11 + h, z - .05], .05, { n: 5, mat: GLOW, tip: 0xffe08a });
  for (const path of [[[.2, 1.0, .18], [.27, .99, .06], [.23, 1.0, -.06]], [[-.2, 1.0, .18], [-.27, .99, .06], [-.22, 1.0, -.08]]]) k.tube(hot, path, .028, { n: 4, mat: GLOW });
  k.on("head").box(rock, [0, 1.03, .2], [.31, .24, .28], { chamfer: .06, tip: light, top: [.82, .85] }); k.box(dark, [0, .915, .27], [.29, .11, .22], { chamfer: .035, tip: rock });
  k.box(hot, [0, .965, .315], [.22, .035, .07], { mat: GLOW, chamfer: .01 }); for (const x of [-.08, -.027, .027, .08]) k.spike(horn, [x, .95, .36], [x, .995, .36], .024, { n: 4 });
  k.box(0x1a0d10, [0, 1.045, .325], [.26, .07, .05], { jitter: 0 });
  k.both(s => {
    k.box(0xffd05a, [s * .068, 1.045, .345], [.09, .042, .04], { mat: GLOW, rot: [0, 0, s * 16], chamfer: .01, jitter: 0 });
    k.tube(horn, [[s * .13, 1.1, .17], [s * .28, 1.18, .15], [s * .36, 1.1, .22], [s * .33, 1.0, .33], [s * .27, 1.0, .4]], [.075, .068, .056, .04, 0], { n: 6, tip: 0xd9c7b6 });
  });
  k.box(dark, [0, 1.105, .3], [.32, .075, .13], { chamfer: .025, rot: [16, 0, 0], tip: light }); k.tube(hot, [[0, 1.13, .33], [0, 1.16, .2], [0, 1.15, .1]], .017, { n: 4, mat: GLOW });
  return k.creature("gd2-colossus", 1.32, biped({
    speed: 1.5 / 1.8, step: .36, duty: .66, lift: .09, bob: .035, sway: .05, lean: 7, twist: 8, roll: 7, swing: 15, heavy: 1.45, death: "front", idle: 3.4, look: 8, nod: 2,
    arms: { both: { arm: [0, 0, 3], fore: [-8, 0, 0] } }
  }));
}

export function revenant() {
  const k = body({ hips: [0, .44, 0], chest: [0, .58, 0], head: [0, .87, .06], arm: [.26, .82, 0], fore: [.37, .62, -.01], hand: [.39, .45, .1], leg: [.11, .44, 0], shin: [.125, .25, .03], foot: [.13, .06, -.01] });
  const ice = 0x4db9e6, pale = 0xe4f6fb, steel = 0x4a6f8c, light = 0x86b3cc, dark = 0x223c54, glow = 0x7df0ff, cloth = 0x24557a;
  cape(k, cloth, [.86, -.16], .36, .76, { tip: 0x4d95bd });
  k.both((s, side) => {
    const { leg, shin, foot, arm, fore, hand } = k.b, at = p => [p[0] * s, p[1], p[2]];
    k.on("leg" + side); bone(k, pale, at(leg), at(shin), .042); k.box(steel, [s * .125, .37, .02], [.14, .16, .15], { mat: METAL, tip: light, chamfer: .03 });
    k.on("shin" + side).tube(steel, [at(shin), mix(at(shin), at(foot), .5), at(foot)], [.075, .085, .06], { n: 7, mat: METAL, tip: light }); k.spike(glow, [s * .127, .26, .07], [s * .135, .36, .16], .04, { n: 4, mat: GLOW });
    k.on("foot" + side).loft(steel, [[0, .08, .15, 0, .06], [.05, .08, .145, 0, .055], [.1, .05, .06, 0, 0]], { n: 8, square: .75, at: [s * .13, 0, -.01], mat: METAL, tip: light }); k.spike(light, [s * .13, .03, .16], [s * .13, .015, .27], .04, { n: 4, mat: METAL });
    k.on("arm" + side); bone(k, pale, at(arm), at(fore), .04);
    k.loft(steel, [[-.07, .155, .165], [-.02, .165, .175], [.05, .12, .13], [.085, .05, .05]], { n: 8, at: [s * .305, .855, 0], rot: [0, 0, s * -18], mat: METAL, tip: light });
    for (const [x, z, l, r] of [[0, 0, .33, .055], [.05, .1, .22, .042], [.05, -.1, .24, .044], [-.05, -.06, .24, .04]]) crystal(k, ice, [s * (.31 + x), .89, z], [s * (.4 + x * 3), .89 + l, z * 1.7], r, { tip: 0xc4f0ff });
    k.on("fore" + side); bone(k, pale, at(fore), at(hand), .036); k.tube(steel, [mix(at(fore), at(hand), .25), mix(at(fore), at(hand), .95)], [.075, .06], { n: 7, mat: METAL, tip: light });
    k.box(pale, [s * .392, .42, .115], [.09, .09, .095], { chamfer: .02 }); k.spike(glow, [s * .42, .56, .03], [s * .51, .66, -.03], .035, { n: 4, mat: GLOW });
  });
  k.on("hips").loft(dark, [[.38, .15, .12], [.46, .165, .13], [.52, .13, .1]], { n: 8 }); k.ring(light, [0, .475, 0], .16, .027, { mat: METAL, n: 10, m: 4, scale: [1, .82, 1] }); k.gem(glow, [0, .475, .145], .04, .07, { rot: [84, 0, 0] });
  for (const [x, a] of [[0, 0], [.13, 50], [-.13, -50]]) k.plate(x ? cloth : 0x2f6d97, [[-.075, 0], [.075, 0], [.06, -.2], [.02, -.17], [0, -.28], [-.03, -.18], [-.065, -.23]], .02, { at: [x, .47, x ? .09 : .135], rot: [-8, a, 0], tip: 0x4d95bd });
  k.on("chest").tube(pale, [[0, .48, 0], [0, .64, -.04], [0, .86, 0]], .045, { n: 5 });
  k.ball(glow, [0, .68, .02], [.085, .12, .06], { mat: GLOW });
  [[.58, .15, .11], [.65, .185, .14], [.72, .205, .155], [.79, .19, .14]].forEach(([y, r, d]) => k.ring(pale, [0, y, .005], r, .025, { n: 10, m: 4, scale: [1, d / r, 1.2], rot: [97, 0, 0] })); k.box(pale, [0, .7, .165], [.055, .25, .035]);
  k.loft(steel, [[.77, .245, .17], [.85, .2, .15], [.91, .1, .1]], { n: 9, mat: METAL, tip: light }); k.ring(ice, [0, .775, 0], .245, .02, { n: 10, m: 4, scale: [1, .7, 1], mat: GLOSS });
  k.on("foreR");
  const at = [-.392, .4, .13], rot = held([46, 0, 24]), up = shaft(k, dark, at, rot, .42, .62, .024);
  k.plate(ice, [[-.03, .5], [.05, .52], [.17, .66], [.17, .84], [.06, 1.04], [.045, .86], [-.03, .74], [-.1, .7], [-.05, .62]], .02, { puff: .035, at, rot, centre: [.05, .72], mat: GLOW, tip: 0xc4f0ff });
  k.gem(light, up([0, .56, 0]), .05, .13, { mat: METAL, rot }); k.spike(light, up([0, -.4, 0]), up([0, -.54, 0]), .035, { n: 4, mat: METAL });
  k.on("head").ball(pale, [0, 1.0, .08], [.19, .18, .195], { rough: .04, tip: 0xffffff }); k.box(pale, [0, .895, .17], [.19, .09, .14], { chamfer: .028 }); k.box(0xb8d5e0, [0, .835, .155], [.155, .045, .12], { chamfer: .014 }); k.box(0x0c1c2a, [0, .864, .165], [.165, .02, .12], { jitter: 0 });
  for (const x of [-.055, -.018, .018, .055]) k.box(0xffffff, [x, .866, .233], [.026, .034, .016], { chamfer: .004 }); k.spike(0x0c1c2a, [0, .915, .255], [0, .965, .24], .023, { n: 3 });
  eyes(k, glow, [.078, 1.0, .235], .048, { blank: true, socket: 0x0c1c2a, squint: .75, brow: 0xc3e2ec, angry: 18 });
  k.loft(steel, [[1.06, .2, .205, 0, .07], [1.115, .195, .2, 0, .068]], { n: 10, mat: METAL, tip: light }); k.ball(dark, [0, 1.125, .07], [.175, .085, .18], { tip: steel });
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, l = i ? [.15, .22, .15, .25][i % 4] : .33; crystal(k, ice, [Math.sin(a) * .185, 1.09, .07 + Math.cos(a) * .19], [Math.sin(a) * .27, 1.09 + l, .07 + Math.cos(a) * .27], .042, { tip: 0xc4f0ff }); }
  return k.creature("gd2-revenant", 1.36, biped({
    speed: 1.7 / 1.85, step: .38, duty: .62, lift: .09, bob: .025, sway: .03, lean: 7, twist: 7, roll: 4, swing: 17, heavy: 1.2, idle: 2.8, look: 10,
    arms: { L: { arm: [0, 0, 10], fore: [-24, 0, 0] }, R: { arm: [-4, 0, 14], fore: [-14, 0, 0], swing: .5 } }, extra: swing, rest: { cape: [0, 0, 0], cape2: [0, 0, 0] }
  }));
}

export function sovereign() {
  const k = body({ hips: [0, .44, 0], chest: [0, .6, 0], head: [0, .9, .07], arm: [.26, .85, .01], fore: [.38, .67, .03], hand: [.4, .53, .15], leg: [.11, .42, 0], shin: [.12, .24, .03], foot: [.13, .06, 0] });
  const robe = 0x43206e, light = 0x7c46b8, skin = 0x9c3568, pale = 0xd9688f, gold = 0xf0b440, glow = 0xd08bff, dark = 0x22103c, horn = 0x35202f;
  k.joint("robe", "hips", [0, .44, 0]).joint("wingL", "chest", [.1, .84, -.14]).joint("wingR", "chest", [-.1, .84, -.14]);
  legs(k, dark, [.08, .07, .06], [.14, .08, .24], { foot: gold, footMat: METAL });
  k.on("robe").loft(robe, [[.07, .31, .3], [.14, .3, .29], [.32, .235, .215], [.49, .17, .15]], { n: 12, tip: light, jitter: .1 }); k.loft(dark, [[.045, .305, .295], [.06, .305, .295]], { n: 12 }); k.loft(gold, [[.05, .315, .305], [.115, .318, .308]], { n: 12, mat: METAL });
  k.loft(0x6a1f49, [[.1, .085, .035, 0, .28], [.32, .07, .035, 0, .2], [.48, .05, .03, 0, .14]], { n: 6, tip: 0xa03a63 });
  for (const [y, z] of [[.18, .3], [.29, .245], [.39, .198]]) k.gem(glow, [0, y, z], .035, .06, { rot: [80, 0, 0] });
  k.both(s => k.tube(gold, [[s * .09, .11, .29], [s * .078, .32, .21], [s * .055, .48, .145]], .014, { n: 4, mat: METAL }));
  k.on("hips").ring(gold, [0, .49, 0], .172, .034, { mat: METAL, n: 10, m: 4, scale: [1, .88, 1] }); k.ball(glow, [0, .49, .165], [.045, .045, .03], { detail: 0, mat: GLOW });
  k.on("chest").loft(robe, [[.47, .165, .14], [.62, .215, .175, 0, .01], [.8, .26, .18], [.9, .13, .12]], { n: 9, tip: light });
  k.plate(gold, [[-.17, .11], [0, .06], [.17, .11], [.13, -.03], [0, -.15], [-.13, -.03]], .03, { puff: .05, mat: METAL, at: [0, .72, .165], rot: [-10, 0, 0] }); k.gem(glow, [0, .735, .245], .05, .08, { rot: [80, 0, 0] });
  // Collar: a high fan behind the head.
  for (let i = 0; i < 7; i++) { const a = (i - 3) * .38 + Math.PI, S = Math.sin(a), C = Math.cos(a); k.plate(robe, [[-.07, 0], [.07, 0], [.055, .2], [0, .27], [-.055, .2]], .02, { puff: .012, at: [S * .16, .87, C * .14], rot: [24, a / (Math.PI / 180), 0], tip: 0xa86ae0 }); }
  k.both((s, side) => {
    k.on("arm" + side).tube(robe, [[s * .25, .86, 0], [s * .33, .76, .015], [s * .39, .66, .04]], [.09, .085, .09], { tip: light });
    k.loft(gold, [[-.075, .17, .175], [-.03, .185, .19], [.045, .135, .14], [.09, .05, .05]], { n: 8, at: [s * .31, .89, 0], rot: [0, 0, s * -18], mat: METAL, tip: 0xffdf85 }); k.ball(glow, [s * .33, .975, .03], [.055, .05, .055], { detail: 0, mat: GLOW });
    k.spike(gold, [s * .38, .93, -.03], [s * .54, 1.1, -.06], .055, { n: 5, mat: METAL, bend: [s * .03, -.035, 0] });
    k.on("fore" + side).tube(robe, [[s * .37, .68, .025], [s * .395, .6, .1], [s * .405, .54, .17]], [.08, .095, .115], { tip: light }); k.ring(gold, [s * .405, .54, .17], .112, .02, { mat: METAL, n: 9, m: 4, rot: [32, s * 8, 0] });
    k.ball(skin, [s * .405, .51, .22], [.06, .06, .065], { tip: pale }); for (const x of [-.035, 0, .035]) k.spike(skin, [s * .405 + x, .505, .26], [s * .405 + x * 1.5, .5, .36], .022, { n: 4, tip: horn });
    k.on("wing" + side); wing(k, side, [s * .09, .85, -.13], .8, 0x341349, 0x8a4aa0, { tip: 0x8e2f86, tilt: -56, sweep: 14, lift: 6, claw: gold });
  });
  k.on("foreR"); const up = shaft(k, gold, [-.405, .51, .26], [10, 0, 5], .46, .56, .024, { mat: METAL });
  k.both(s => k.tube(gold, [up([0, .52, 0]), up([s * .1, .6, 0]), up([s * .11, .72, 0]), up([s * .04, .84, 0])], [.026, .03, .025, 0], { n: 5, mat: METAL })); k.ball(0xe4b8ff, up([0, .69, 0]), .075, { mat: GLOW }); k.gem(gold, up([0, -.46, 0]), .04, .1, { mat: METAL });
  k.on("head").ball(skin, [0, 1.02, .1], [.2, .195, .2], { tip: pale, rough: .05 }); k.box(pale, [0, .905, .19], [.18, .11, .15], { chamfer: .04, tip: skin }); k.spike(horn, [0, .87, .24], [0, .76, .29], .04, { n: 5 });
  k.tube(0xb5486f, [[0, 1.03, .27], [0, .965, .34], [0, .945, .3]], [.026, .035, .02], { n: 5 }); k.box(0x260716, [0, .905, .27], [.13, .022, .02], { jitter: 0 }); k.both(s => k.spike(0xfff1cf, [s * .05, .907, .274], [s * .053, .86, .285], .018, { n: 4 }));
  eyes(k, 0xffe066, [.082, 1.045, .262], .046, { brow: horn, angry: 24, squint: .68 });
  k.both(s => {
    k.tube(horn, [[s * .14, 1.13, .08], [s * .29, 1.2, .05], [s * .38, 1.35, .09], [s * .33, 1.5, .17]], [.07, .06, .042, 0], { n: 6, tip: 0x8a5a78 });
    k.plate(skin, [[0, -.04], [.13, -.05], [.29, .06], [.1, .06]], .03, { puff: .018, tip: pale, at: [s * .18, 1.02, .07], rot: [-26, s > 0 ? 24 : 156, 6] });
  });
  crown(k, gold, [0, 1.185, .085], .165, .19, 8, glow); k.ball(0x6a1f49, [0, 1.195, .085], [.14, .08, .14], { tip: 0xa03a63 });
  return k.creature("gd2-sovereign", 1.42, biped({
    speed: 1.9 / 1.95, step: .32, duty: .6, lift: .07, bob: .022, sway: .025, lean: 7, twist: 6, roll: 4, swing: 6, crouch: .01, heavy: 1.2, idle: 3, look: 13,
    arms: { L: { arm: [-10, 0, 14], fore: [-14, 0, 0] }, R: { arm: [-8, 0, 10], fore: [6, 0, 0] } },
    extra(p, t, wave, still) { const beat = still ? wave(t) * 7 : wave(t * 2, .1) * 14; p.wingL = [0, 0, beat]; p.wingR = [0, 0, -beat]; p.robe = [still ? 0 : 5 + wave(t * 2) * 3, wave(t) * (still ? 1 : 5), 0]; },
    rest: { wingL: [0, 22, -20], wingR: [0, -22, 20], robe: [-6, 0, 0] }
  }));
}
