// The quick and cheap creatures: runner, slime, orc, shaman, skeleton, imp, wraith.
import { Kit, biped, floater, METAL, GLOSS, GLOW } from "./kit.js";
import { body, legs, arms, eyes, sword, shaft, held, bone, wing, mix } from "./parts.js";

const RAD45 = Math.PI / 4;
export function runner() {
  const k = body({ hips: [0, .42, 0], chest: [0, .56, 0], head: [0, .82, .06], arm: [.17, .75, .01], fore: [.27, .6, -.03], hand: [.3, .46, .05], leg: [.1, .42, 0], shin: [.12, .24, .05], foot: [.12, .06, -.02] });
  const skin = 0x5f9e2c, light = 0x9ccf45, red = 0xc2322c;
  legs(k, skin, [.085, .062, .045], [.13, .075, .25], { foot: 0x4d8424, tip: light, claws: 0x5b3218 });
  k.on("hips").loft(0x7c4526, [[-.1, .15, .13], [.02, .165, .14], [.07, .14, .12]], { n: 8, at: [0, .43, 0] });
  k.on("hips").plate(red, [[-.07, 0], [.07, 0], [.05, -.17], [0, -.21], [-.05, -.15]], .02, { at: [0, .43, .14], rot: [-8, 0, 0] });
  k.on("chest").loft(skin, [[.46, .13, .11], [.58, .165, .135], [.72, .19, .13], [.8, .1, .09]], { n: 8, tip: light });
  k.tube(0x5b3218, [[-.17, .77, .1], [0, .62, .155], [.15, .5, .12]], .024, { n: 4 });
  k.box(0x8a5128, [-.13, .5, -.12], [.13, .13, .1], { rot: [0, 20, 0] });
  // The scarf streams behind: the thing you notice first from above.
  k.ring(red, [0, .81, .02], .11, .045, { n: 9, m: 5 });
  k.joint("scarf", "chest", [0, .83, -.1]).joint("scarf2", "scarf", [0, .85, -.32]);
  k.on("scarf").plate(red, [[-.06, 0], [.06, 0], [.075, .24], [-.075, .24]], .022, { at: [0, .83, -.09], rot: [-95, 0, 0], jitter: .02 });
  k.on("scarf2").plate(0xdd4a34, [[-.075, 0], [.075, 0], [.1, .24], [.02, .17], [-.06, .27]], .02, { at: [0, .85, -.31], rot: [-90, 0, 0], jitter: .02 });
  arms(k, skin, [.062, .05, .04, .062], { tip: light, cuff: 0x7c4526, claws: 0x5b3218 });
  k.on("foreR"); sword(k, [-.31, .45, .08], held([78, -8, 0]), .3, .075, { blade: 0xd6dfe6, guard: 0x6b3a1e });
  k.on("head").ball(skin, [0, .98, .1], [.235, .205, .23], { tip: light, rough: .05 });
  k.ball(0x8cc23f, [0, .885, .2], [.15, .085, .13]);
  k.spike(0x86b83a, [0, .98, .3], [0, .93, .47], .06, { n: 6 });
  eyes(k, 0xfff27a, [.105, 1.03, .275], .058, { brow: 0x3f6d1c });
  k.box(0x4a1712, [0, .875, .315], [.15, .028, .03], { jitter: 0 });
  for (const x of [-.045, .045]) k.spike(0xfff1cf, [x, .872, .32], [x, .92, .335], .018, { n: 4 });
  k.both((s) => {
    k.plate(skin, [[0, -.055], [.12, -.1], [.27, -.04], [.42, .06], [.24, .08], [.06, .07]], .03, { tip: light, puff: .02, at: [s * .19, 1.0, .06], rot: [-30, s > 0 ? 18 : 162, 8] });
    k.plate(0xc8673f, [[.04, -.03], [.13, -.055], [.3, .025], [.16, .045]], .07, { at: [s * .19, 1.0, .06], rot: [-30, s > 0 ? 18 : 162, 8], jitter: 0 });
  });
  // A yellow cap pulled low, its point flopping back with the speed.
  k.loft(0xf2b01e, [[1.06, .232, .228, 0, .085], [1.12, .225, .22, 0, .075], [1.2, .16, .16, 0, .03], [1.235, .08, .08, 0, -.02]], { n: 9, tip: 0xffdc55 });
  k.ring(0x8a4a1c, [0, 1.075, .085], .232, .03, { n: 12, m: 4 });
  k.tube(0xf2b01e, [[0, 1.17, -.02], [0, 1.2, -.17], [0, 1.1, -.3]], [.12, .075, .03], { n: 6, tip: 0xffdc55 });
  k.ball(red, [0, 1.09, -.33], .05, { detail: 0 });
  return k.creature("gd2-runner", 1.3, biped({
    speed: 3 / .8, step: .62, duty: .42, lift: .2, bob: .05, sway: .012, lean: 24, twist: 13, swing: 46, crouch: .03, nod: 4, idle: 1.3,
    arms: { both: { arm: [10, 0, 12], fore: [-62, 0, 0] } },
    extra(p, t, wave, still) {
      p.scarf = [still ? -50 + wave(t) * 5 : -12 + wave(t * 2) * 12, wave(t, .2) * 12, 0];
      p.scarf2 = [still ? -24 + wave(t, .8) * 8 : wave(t * 2, .75) * 22, wave(t, 0) * 16, 0];
    }
  }));
}

export function orc() {
  const k = body({ hips: [0, .36, 0], chest: [0, .5, 0], head: [0, .84, .1], arm: [.3, .78, .03], fore: [.41, .57, .04], hand: [.42, .37, .14], leg: [.135, .36, 0], shin: [.15, .21, .03], foot: [.155, .06, -.01] });
  const skin = 0x7d9a4c, light = 0xa9c467, leather = 0x6b4128, iron = 0x8d98a6, dark = 0x59636f;
  legs(k, 0x5a4433, [.115, .09, .075], [.18, .1, .29], { foot: leather, knee: iron, shin: leather });
  k.on("hips").loft(leather, [[.25, .23, .19], [.36, .24, .2], [.43, .22, .18]], { n: 8 });
  k.ring(0x3b2417, [0, .42, 0], .215, .035, { n: 10, m: 4, scale: [1, .86, 1] });
  k.box(0xd8a640, [0, .42, .2], [.11, .1, .05], { mat: METAL });
  for (const [x, a] of [[0, 0], [.14, 24], [-.14, -24]]) k.plate(0x8a5634, [[-.07, 0], [.07, 0], [.06, -.19], [0, -.23], [-.06, -.19]], .03, { at: [x, .4, .195 - Math.abs(x) * .3], rot: [-10, a, 0] });
  k.on("chest").loft(skin, [[.4, .2, .17], [.56, .27, .215, 0, .015], [.74, .29, .2], [.85, .15, .13, 0, .03]], { n: 8, square: .9, tip: light });
  k.loft(dark, [[.53, .285, .235, 0, .01], [.72, .305, .225], [.79, .25, .18, 0, .01]], { n: 8, mat: METAL, tip: iron });
  k.ball(0xd8a640, [0, .67, .235], [.06, .06, .035], { mat: METAL, detail: 0 });
  arms(k, skin, [.1, .08, .07, .088], { tip: light, cuff: leather });
  k.both((s, side) => {
    k.on("arm" + side).ball(iron, [s * .33, .83, .03], [.155, .115, .155], { mat: METAL, tip: 0xb5c0cc });
    k.ring(0xd8a640, [s * .355, .78, .03], .165, .022, { mat: METAL, n: 10, m: 4, rot: [90, 0, s * -14] });
    for (const z of [-.06, .1]) k.spike(0xe8d9b4, [s * .37, .9, z], [s * .47, 1.01, z], .038, { n: 5 });
  });
  k.on("foreR");
  const rot = held([66, 8, 0]), up = shaft(k, 0x5b3520, [-.43, .35, .18], rot, .2, .5, .03);
  for (const f of [1, -1]) k.plate(f > 0 ? 0xc3ced8 : 0x9aa6b3, [[.02, -.07], [.12, -.1], [.24, -.17], [.28, 0], [.24, .17], [.12, .1], [.02, .07]].map(([x, y]) => [x * f * (f > 0 ? 1.25 : .9), y * (f > 0 ? 1.25 : .9)]), .02, { puff: .03, mat: METAL, at: up([0, .4, 0]), rot, centre: [.1 * f, 0] });
  k.box(dark, up([0, .4, 0]), [.09, .16, .09], { mat: METAL, rot });
  k.on("head").ball(skin, [0, .95, .13], [.2, .19, .2], { tip: light });
  k.box(light, [0, .865, .245], [.25, .12, .16], { chamfer: .04, tip: skin });
  k.ball(0x6c873f, [0, .945, .33], [.055, .04, .045], { detail: 0 });
  k.box(0x3a1a16, [0, .895, .325], [.17, .022, .02], { jitter: 0 });
  k.both(s => {
    k.spike(0xfff0cc, [s * .085, .875, .31], [s * .115, 1.0, .355], .034, { n: 5, bend: [s * .012, 0, .02] });
    k.plate(skin, [[0, -.05], [.16, -.02], [.24, .05], [.1, .06], [0, .05]], .03, { puff: .02, at: [s * .18, .95, .1], rot: [-20, s > 0 ? 15 : 165, 0] });
  });
  eyes(k, 0xffd84a, [.088, .99, .305], .042, { squint: .6 });
  k.loft(skin, [[1.02, .19, .19, 0, .1], [1.12, .15, .16, 0, .08], [1.155, .06, .08, 0, .07]], { n: 8, tip: light });
  [[.24, .02, .1], [.15, .1, .16], [.05, .14, .19], [-.05, .12, .18], [-.13, .05, .14]].forEach(([z, y, l]) => k.plate(0x2c1a20, [[-.05, 0], [.05, 0], [.02, l], [-.035, l * .95]], .055, { tip: 0xd8462b, at: [0, 1.0 + y, z], rot: [-8, 90, 0] }));
  k.ring(0xd8a640, [-.2, .9, .1], .035, .011, { mat: METAL, n: 8, m: 4, rot: [0, 90, 0] });
  return k.creature("gd2-orc", 1.3, biped({
    speed: 1.4, step: .36, duty: .62, lift: .09, bob: .03, sway: .035, lean: 7, twist: 8, roll: 5, swing: 20, death: "front", idle: 2.2,
    arms: { R: { arm: [4, 0, 10], fore: [-26, 0, 0] } }
  }));
}

export function shaman() {
  const k = body({ hips: [0, .4, 0], chest: [0, .55, 0], head: [0, .82, .06], arm: [.18, .75, .01], fore: [.29, .61, .05], hand: [.34, .5, .17], leg: [.1, .4, 0], shin: [.115, .23, .03], foot: [.12, .06, 0] });
  const skin = 0x5f9e2c, light = 0x9ccf45, hide = 0xa9713c, dark = 0x5b3218, ivory = 0xf3e4bd, glow = 0x58f0d2, teal = 0x1f8f8a;
  k.joint("skirt", "hips", [0, .42, 0]);
  legs(k, skin, [.08, .062, .046], [.13, .075, .24], { foot: 0x4d8424, tip: light, claws: dark });
  // A hide skirt cut into strips, with painted hems.
  k.on("skirt").loft(hide, [[.2, .24, .23], [.34, .2, .185], [.46, .155, .135]], { n: 9, tip: 0xc48b4e, jitter: .08 });
  for (let a = 0; a < 8; a++) k.plate(a % 2 ? teal : dark, [[-.055, 0], [.055, 0], [.045, -.13], [0, -.18], [-.045, -.13]], .018, { at: [Math.sin(a * RAD45) * .225, .26, Math.cos(a * RAD45) * .215], rot: [-10, a * 45, 0] });
  k.on("chest").loft(skin, [[.45, .14, .12], [.58, .17, .14], [.72, .18, .13], [.8, .1, .09]], { n: 8, tip: light });
  // A fur mantle and a necklace of teeth.
  k.loft(0xd9cba4, [[.68, .27, .21], [.75, .25, .19], [.84, .13, .12]], { n: 11, tip: 0xf4ead0, jitter: .16 });
  for (const a of [-50, -25, 0, 25, 50]) k.spike(ivory, [Math.sin(a * RAD45 / 45) * .235, .7, Math.cos(a * RAD45 / 45) * .19], [Math.sin(a * RAD45 / 45) * .25, .59, Math.cos(a * RAD45 / 45) * .215], .025, { n: 4 });
  k.ball(glow, [0, .665, .215], [.04, .045, .03], { detail: 0, mat: GLOW });
  arms(k, skin, [.062, .052, .042, .062], { tip: light, cuff: teal, claws: dark });
  // A crooked staff with a bird skull and a glowing charm.
  k.on("foreR");
  const up = shaft(k, dark, [-.35, .48, .25], [8, 0, 6], .42, .58, .028);
  k.tube(dark, [up([0, .56, 0]), up([.05, .72, 0]), up([.15, .76, 0]), up([.19, .66, 0])], [.027, .024, .02, .006], { n: 5 });
  k.gem(glow, up([.1, .6, .01]), .07, .15);
  k.ring(teal, up([0, .47, 0]), .036, .016, { n: 7, m: 4 });
  for (const [x, c] of [[-.07, 0xd6452f], [-.02, 0xf2b01e]]) k.plate(c, [[-.02, 0], [.02, 0], [.03, -.12], [0, -.2], [-.03, -.12]], .012, { at: up([x, .46, .03]), rot: [0, 20, x * 200] });
  k.on("head").ball(skin, [0, .97, .1], [.23, .2, .22], { tip: light, rough: .05 });
  k.ball(0x8cc23f, [0, .88, .2], [.145, .08, .12]);
  k.spike(0x86b83a, [0, .965, .29], [0, .9, .46], .058, { n: 6 });
  eyes(k, 0xc9fff2, [.1, 1.0, .27], .052, { brow: 0x3f6d1c, angry: 8 });
  k.box(0x4a1712, [0, .865, .305], [.13, .024, .03], { jitter: 0 });
  // Two stripes of war paint on each cheek.
  k.both(s => { for (const y of [.94, .905]) k.box(ivory, [s * .145, y, .262], [.075, .016, .02], { rot: [0, s * 38, s * -12], jitter: 0 }); });
  k.both(s => k.plate(skin, [[0, -.055], [.12, -.1], [.27, -.04], [.4, .05], [.24, .08], [.06, .07]], .03, { tip: light, puff: .02, at: [s * .18, .99, .06], rot: [-30, s > 0 ? 18 : 162, 8] }));
  // The headdress: a horned skull on a band, feathers fanned out behind it.
  k.ring(dark, [0, 1.08, .07], .205, .035, { n: 12, m: 4 });
  k.ball(ivory, [0, 1.16, .16], [.145, .11, .15], { tip: 0xfffbe8 });
  k.box(ivory, [0, 1.1, .29], [.11, .075, .12], { chamfer: .025, tip: 0xfffbe8 });
  k.both(s => {
    k.ball(0x2a1826, [s * .06, 1.165, .285], [.034, .036, .025], { detail: 0, jitter: 0 });
    k.tube(0xc9a566, [[s * .12, 1.19, .12], [s * .27, 1.23, .1], [s * .33, 1.37, .11]], [.045, .036, .005], { n: 6, tip: ivory });
  });
  [[-62, 0x1f8f8a, .3], [-36, 0xf2b01e, .38], [-12, 0xd6452f, .44], [12, 0xd6452f, .44], [36, 0xf2b01e, .38], [62, 0x1f8f8a, .3]].forEach(([a, c, h]) =>
    k.plate(c, [[-.028, 0], [.028, 0], [.06, h * .55], [.035, h * .85], [0, h], [-.035, h * .85], [-.06, h * .55]], .016, { at: [Math.sin(a * RAD45 / 45) * .1, 1.13, -.03], rot: [-22, 0, -a], tip: ivory }));
  return k.creature("gd2-shaman", 1.3, biped({
    speed: 1.8 / 1.1, step: .32, duty: .58, lift: .1, bob: .035, sway: .025, lean: 9, twist: 8, roll: 5, swing: 14, crouch: .02, idle: 2.2, look: 12,
    arms: { L: { arm: [-24, 0, 14], fore: [-34, 0, 0] }, R: { arm: [-8, 0, 6], fore: [4, 0, 0] } },
    extra(p, t, wave, still) { p.skirt = [still ? 0 : 3 + wave(t * 2) * 4, wave(t) * (still ? 1 : 6), 0]; }
  }));
}

export function skeleton() {
  const k = body({ hips: [0, .42, 0], chest: [0, .56, 0], head: [0, .84, .05], arm: [.2, .77, 0], fore: [.29, .58, -.01], hand: [.31, .4, .08], leg: [.095, .42, 0], shin: [.11, .23, .03], foot: [.115, .06, 0] });
  const ivory = 0xd9cfae, pale = 0xf5eccd, iron = 0x7c8894, rust = 0xa7502a, cloth = 0x9c2a2e;
  k.both((s, side) => {
    const { leg, shin, foot } = k.b, at = p => [p[0] * s, p[1], p[2]];
    k.on("leg" + side); bone(k, ivory, at(leg), at(shin), .034, { tip: pale });
    k.on("shin" + side); bone(k, ivory, at(shin), at(foot), .03); k.ball(pale, at([shin[0], shin[1], shin[2] + .015]), .045, { detail: 0 });
    k.on("foot" + side).box(ivory, [s * .118, .032, .06], [.095, .06, .21], { top: [.8, .7], chamfer: .018 });
    for (const x of [-.028, .028]) k.box(pale, [s * .118 + x, .02, .175], [.035, .035, .05], { chamfer: .01 });
    k.on("arm" + side); bone(k, ivory, at([.2, .77, 0]), at([.29, .58, -.01]), .032, { tip: pale });
    k.on("fore" + side); bone(k, ivory, at([.29, .58, -.01]), at([.31, .4, .08]), .028); k.box(pale, [s * .312, .375, .095], [.08, .08, .08]);
    k.on("arm" + side).ball(iron, [s * .225, .81, 0], [.105, .075, .105], { mat: METAL, tip: 0xaab5bf });
    k.ring(rust, [s * .23, .78, 0], .095, .015, { n: 8, m: 4, rot: [90, 0, s * -20], mat: METAL });
  });
  k.on("hips").loft(ivory, [[.38, .07, .06], [.43, .15, .1], [.47, .1, .08]], { n: 8 });
  k.ring(0x5a3620, [0, .455, 0], .135, .026, { n: 9, m: 4, scale: [1, .8, 1] });
  k.plate(cloth, [[-.1, 0], [.1, 0], [.085, -.17], [.03, -.13], [-.01, -.22], [-.075, -.15]], .02, { at: [0, .45, .11], rot: [-6, 0, 0], tip: 0xc5443c });
  k.plate(cloth, [[-.1, 0], [.1, 0], [.08, -.19], [0, -.14], [-.08, -.2]], .02, { at: [0, .45, -.1], rot: [8, 0, 0] });
  k.on("chest").tube(ivory, [[0, .44, 0], [0, .6, -.035], [0, .82, 0]], .04, { n: 5 });
  k.loft(0x33262b, [[.54, .1, .07], [.68, .135, .09], [.77, .1, .07]], { n: 7, jitter: 0 });
  [[.555, .128, .098], [.62, .155, .118], [.685, .17, .126], [.75, .155, .112]].forEach(([y, r, d]) => k.ring(pale, [0, y, .005], r, .022, { n: 10, m: 4, scale: [1, d / r, 1.15], rot: [96, 0, 0] }));
  k.box(pale, [0, .665, .135], [.05, .22, .03]);
  k.tube(ivory, [[-.21, .8, 0], [0, .82, .03], [.21, .8, 0]], .03, { n: 5 });
  k.on("foreL");
  shield(k, [.4, .46, .11], .215, 0xa0602f, iron, rust);
  k.on("foreR"); sword(k, [-.315, .37, .11], held([68, -6, 0]), .46, .09, { blade: 0xb8c2c8, guard: rust, shape: (L, w, y) => [[-w * .5, y], [w * .5, y], [w * .55, y + L * .4], [w * .3, y + L * .47], [w * .55, y + L * .55], [w * .3, y + L * .9], [-w * .1, y + L], [-w * .55, y + L * .75]] });
  k.on("head").ball(ivory, [0, .995, .06], [.205, .185, .21], { tip: pale, rough: .04 });
  k.box(pale, [0, .895, .17], [.215, .1, .14], { chamfer: .03, top: [1.1, 1.1] });
  k.box(ivory, [0, .828, .155], [.18, .05, .13], { chamfer: .015 });
  k.box(0x1f1418, [0, .86, .165], [.19, .022, .13], { jitter: 0 });
  for (const x of [-.07, -.035, 0, .035, .07]) k.box(0xfff8e0, [x, .862, .232], [.026, .036, .018], { chamfer: .004, jitter: .1 });
  k.spike(0x241619, [0, .905, .25], [0, .96, .235], .026, { n: 3 });
  eyes(k, 0xff5a3c, [.082, .985, .225], .05, { blank: true, squint: .7, socket: 0x1a0d10 });
  k.loft(iron, [[1.045, .275, .275, 0, .05], [1.065, .265, .265, 0, .05], [1.09, .205, .205, 0, .05], [1.17, .165, .165, 0, .05], [1.225, .07, .07, 0, .05]], { n: 10, mat: METAL, tip: 0xa3afba });
  k.tube(rust, [[0, 1.075, .28], [0, 1.18, .19], [0, 1.24, .05], [0, 1.18, -.1], [0, 1.075, -.18]], .024, { n: 4, wide: 1.3, mat: METAL });
  k.ring(rust, [0, 1.055, .05], .27, .018, { n: 12, m: 4, mat: METAL });
  return k.creature("gd2-skeleton", 1.3, biped({
    speed: 1.8, step: .44, duty: .56, lift: .12, bob: .03, sway: .025, lean: 5, twist: 9, roll: 6, swing: 26, nod: 6, idle: 1.9,
    arms: { L: { arm: [-10, 0, 12], fore: [-40, 0, 0], swing: .5 }, R: { arm: [2, 0, 12], fore: [-30, 0, 0] } },
    rest: { head: [-10, 60, 0], armL: [0, 0, 84], armR: [10, 0, -70], legL: [-4, 0, 16], legR: [0, 0, -20], shinL: [4, 0, 0], shinR: [2, 0, 0] }
  }));
}

function shield(k, at, r, wood, rim, boss) {
  const rot = [0, 62, 0], face = z => [at[0] + Math.sin(62 * Math.PI / 180) * z, at[1], at[2] + Math.cos(62 * Math.PI / 180) * z];
  k.loft(wood, [[-.02, r * .98], [.02, r], [.045, r * .55]], { n: 12, at, rot: [90, 62, 0], tip: wood, jitter: .12 });
  k.ring(rim, face(.015), r, r * .13, { mat: METAL, n: 12, m: 5, rot });
  k.ball(boss, face(.045), [r * .32, r * .32, r * .26], { mat: METAL, rot });
  k.plate(rim, [[-r * .08, -r * .9], [r * .08, -r * .9], [r * .08, r * .9], [-r * .08, r * .9]], .03, { mat: METAL, at: face(.035), rot });
}

export function imp() {
  const k = body({ hips: [0, .38, 0], chest: [0, .52, 0], head: [0, .8, .06], arm: [.2, .73, .02], fore: [.31, .57, 0], hand: [.33, .43, .1], leg: [.11, .38, 0], shin: [.13, .23, .06], foot: [.13, .06, -.02] });
  const red = 0xb51d22, light = 0xe8473a, dark = 0x6d1420, bone_ = 0xf2dfb6;
  k.joint("wingL", "chest", [.09, .74, -.11]).joint("wingR", "chest", [-.09, .74, -.11]).joint("tail", "hips", [0, .4, -.1]).joint("tail2", "tail", [0, .33, -.32]);
  legs(k, red, [.095, .068, .05], [.13, .08, .2], { foot: 0x4a1218, tip: light, claws: 0x2a0d12 });
  k.on("hips").loft(red, [[.3, .13, .12], [.4, .16, .14], [.46, .14, .12]], { n: 8 });
  k.on("chest").loft(red, [[.42, .13, .12], [.54, .175, .155, 0, .01], [.7, .2, .14], [.8, .1, .1, 0, .02]], { n: 8, tip: light });
  k.ball(0xf7a25a, [0, .57, .1], [.125, .13, .085], { jitter: .03 });
  for (const [y, z] of [[.79, -.1], [.68, -.15], [.56, -.15]]) k.spike(dark, [0, y, z], [0, y + .06, z - .12], .045, { n: 4 });
  arms(k, red, [.07, .055, .045, .07], { tip: light, claws: 0x2a0d12 });
  k.both((s, side) => { k.on("wing" + side); wing(k, side, [s * .08, .75, -.1], .74, 0x5c1230, 0x8a1626, { tip: 0xa3223a, tilt: -58, sweep: 14, lift: 4 }); });
  k.on("tail").tube(red, [[0, .4, -.08], [0, .34, -.22], [0, .33, -.33]], [.05, .038, .03], { n: 5 });
  k.on("tail2").tube(red, [[0, .33, -.31], [0, .4, -.42], [0, .52, -.46]], [.03, .025, .018], { n: 5 });
  k.plate(dark, [[-.02, -.03], [.02, -.03], [.085, -.01], [0, .13], [-.085, -.01]], .02, { puff: .015, at: [0, .53, -.465], rot: [-10, 0, 0], tip: light });
  k.on("head").ball(red, [0, .96, .09], [.235, .2, .22], { tip: light, rough: .05 });
  k.box(light, [0, .865, .2], [.23, .11, .17], { chamfer: .04, tip: red });
  k.ball(0x9c2018, [0, .94, .305], [.04, .035, .04], { detail: 0 });
  k.box(0x35090f, [0, .872, .285], [.17, .038, .02], { jitter: 0 });
  for (const x of [-.06, -.02, .02, .06]) k.spike(0xfff1cf, [x, .89, .292], [x, .85, .3], .017, { n: 4 });
  eyes(k, 0xffe45a, [.1, 1.0, .275], .058, { brow: dark, angry: 26 });
  k.both(s => {
    k.spike(bone_, [s * .12, 1.09, .1], [s * .22, 1.36, .06], .06, { n: 6, bend: [s * .075, -.02, .02], tip: 0x5a2a20 });
    k.plate(red, [[0, -.05], [.13, -.07], [.32, .07], [.1, .07]], .03, { puff: .02, tip: light, at: [s * .2, .97, .05], rot: [-26, s > 0 ? 22 : 158, 6] });
  });
  k.spike(dark, [0, 1.13, .06], [0, 1.2, -.06], .06, { n: 4 });
  return k.creature("gd2-imp", 1.3, biped({
    speed: 2.8 / .85, step: .54, duty: .44, lift: .17, bob: .07, sway: .012, lean: 18, twist: 8, swing: 30, nod: 4, idle: 1.5,
    arms: { both: { arm: [-6, 0, 16], fore: [-52, 0, 0] } },
    extra(p, t, wave, still) {
      const beat = still ? wave(t * 2) * 13 - 4 : wave(t * 2, .1) * 30;
      p.wingL = [0, 0, beat]; p.wingR = [0, 0, -beat];
      p.tail = [wave(t, .3) * 6, wave(t) * 16, 0]; p.tail2 = [wave(t, .1) * 10, wave(t, .75) * 24, 0];
    },
    rest: { wingL: [0, 20, -24], wingR: [0, -20, 24], tail: [40, 0, 0] }
  }));
}

export function slime() {
  const k = new Kit(), goo = 0x43a51f, light = 0x9be84a, deep = 0x23701c;
  k.joint("root", null, [0, 0, 0]).joint("body", "root", [0, .02, 0]).joint("top", "body", [0, .42, 0]).joint("eyeL", "top", [.24, .58, .4]).joint("eyeR", "top", [-.24, .58, .4]);
  k.on("root").loft(deep, [[0, .7, .7], [.05, .76, .76], [.1, .62, .62]], { n: 14, mat: GLOSS, tip: goo, jitter: .12 });
  for (const [a, r, d] of [[.5, .16, .74], [2.1, .13, .72], [3.6, .17, .74], [5.2, .12, .78]]) k.ball(goo, [Math.sin(a) * d, .04, Math.cos(a) * d], [r, .05, r], { mat: GLOSS });
  k.on("body").loft(goo, [[.03, .66, .64], [.14, .72, .7], [.32, .7, .68], [.45, .63, .61]], { n: 14, mat: GLOSS, tip: 0x58bf28, jitter: .04 });
  k.on("top").loft(0x58bf28, [[.44, .635, .615], [.6, .53, .52], [.73, .37, .37], [.81, .2, .2], [.835, .05, .05]], { n: 14, mat: GLOSS, tip: light, jitter: .04 });
  // Highlights painted on: a wet shine that stays put from above.
  k.ball(0xeaffc4, [-.27, .665, .17], [.13, .035, .08], { rot: [18, 40, 22], mat: GLOW, jitter: 0 });
  k.ball(0xeaffc4, [-.39, .575, .05], [.05, .025, .04], { rot: [0, 0, 40], mat: GLOW, jitter: 0 });
  for (const [x, y, z, r] of [[.42, .52, -.22, .1], [-.36, .6, -.28, .08], [.1, .78, -.22, .09], [.52, .34, .3, .07], [-.56, .36, .24, .08]]) k.ball(0x7ed83a, [x, y, z], r, { mat: GLOSS, tip: light });
  // What it has eaten: a rusty sword, a bone, a coin.
  sword(k, [.2, .98, -.22], [-168, 0, 14], .42, .1, { blade: 0xb8c2c8, guard: 0xa7502a });
  bone(k, 0xe9e0c4, [-.3, .62, -.12], [-.44, .86, -.34], .03); k.both(s => k.ball(0xf5eccd, [-.45 + s * .03, .89, -.36], .045, { detail: 0 }));
  k.loft(0xf6bf35, [[-.02, .09], [.02, .09]], { n: 9, at: [.33, .695, .02], rot: [10, 0, -40], mat: METAL });
  k.both((s, side) => {
    k.on("eye" + side).ball(0x3b8d1c, [s * .24, .565, .39], [.17, .17, .15], { mat: GLOSS, tip: light });
    k.ball(0xffffff, [s * .245, .605, .43], [.14, .14, .125], { mat: GLOSS, jitter: 0 });
    k.ball(0x18220f, [s * .225, .635, .535], [.062, .075, .04], { mat: GLOSS, jitter: 0 });
    k.ball(0xffffff, [s * .225 + .025, .675, .56], .02, { detail: 0, mat: GLOW, jitter: 0 });
  });
  k.on("body").box(0x173d10, [0, .335, .672], [.36, .1, .05], { chamfer: .03, jitter: 0 });
  k.both(s => k.box(0x173d10, [s * .19, .375, .648], [.09, .07, .05], { rot: [0, s * 20, s * 34], jitter: 0 }));
  k.ball(0xd9566a, [.03, .315, .69], [.1, .035, .025], { jitter: 0 });
  k.both(s => k.spike(0xffffff, [s * .11, .385, .695], [s * .11, .315, .705], .028, { n: 4 }));
  return k.creature("gd2-slime", .85, rig => {
    const wave = (t, p = 0) => Math.sin((t + p) * Math.PI * 2);
    // One hop: gather, stretch, fly, splat.
    const hop = [[0, 1.13, .74, 0], [.16, 1.0, 1.0, 0], [.3, .86, 1.24, .1], [.48, .95, 1.08, .24], [.64, .93, 1.12, .1], [.76, 1.16, .7, 0], [.88, 1.05, .92, 0], [1, 1.13, .74, 0]];
    const poses = hop.map(([t, w, h, y], i) => ({ root: [0, 0, 0, 0, y, 0], body: [i > 1 && i < 4 ? -7 : i === 4 ? 6 : 0, 0, 0, 0, 0, 0, w, h], top: [i > 1 && i < 4 ? 9 : -6, 0, 0], eyeL: [0, 0, 0, 0, (1 - h) * .1, 0], eyeR: [0, 0, 0, 0, (1 - h) * .1, 0] }));
    const T = .62, puddle = { body: [0, 0, 0, 0, 0, 0, 1.22, .16], top: [0, 0, 0, 0, 0, 0, 1.04, .7], root: [0, 0, 0, 0, 0, 0] };
    return [rig.clip("Walk", hop.map(h => h[0] * T), poses),
      rig.loop("Idle", 1.8, t => ({ root: [0, 0, 0, 0, 0, 0], body: [0, 0, wave(t) * 1.5, 0, 0, 0, 1 + wave(t * 2) * .025, 1 - wave(t * 2) * .045], top: [wave(t, .3) * 4, wave(t) * 6, 0], eyeL: [0, 0, 0, 0, wave(t * 2, .2) * .008, 0], eyeR: [0, 0, 0, 0, wave(t * 2, .3) * .008, 0] })),
      rig.clip("Death", [0, .1, .26, .42, .6, .8], [poses[1], { root: [0, 0, 0, 0, .1, 0], body: [-8, 0, 0, 0, 0, 0, .84, 1.28], top: [-10, 0, 0] }, { root: [0, 0, 0, 0, 0, 0], body: [0, 0, 0, 0, 0, 0, 1.24, .4], top: [0, 0, 0] }, { ...puddle, body: [0, 0, 0, 0, 0, 0, 1.1, .3] }, puddle, { ...puddle, body: [0, 0, 0, 0, 0, 0, 1.24, .13] }])];
  });
}

export function wraith() {
  const k = new Kit(), cloth = 0x1f4d63, light = 0x3f87a0, dark = 0x12303f, ghost = 0x8ff4ff;
  k.joint("root", null, [0, 0, 0]).joint("hips", "root", [0, .42, 0]).joint("chest", "hips", [0, .58, 0]).joint("head", "chest", [0, .84, .04]);
  k.both((s, side) => k.joint("arm" + side, "chest", [s * .18, .77, .03]).joint("fore" + side, "arm" + side, [s * .31, .62, .06]));
  // Torn strips round the hem, each on its own hinge.
  const N = 7, strips = Array.from({ length: N }, (_, i) => i / N * Math.PI * 2 + .45);
  strips.forEach((a, i) => k.joint("rag" + i, "hips", [Math.sin(a) * .15, .4, Math.cos(a) * .15]));
  k.on("hips").loft(cloth, [[.2, .17, .16], [.36, .2, .19], [.5, .165, .15]], { n: 9, tip: light });
  strips.forEach((a, i) => {
    const l = .36 + (i * 37 % 5) * .035, w = .1;
    k.on("rag" + i).plate(i % 2 ? cloth : dark, [[-w, 0], [w, 0], [w * .9, -l * .5], [w * .35, -l * .62], [w * .3, -l], [-w * .3, -l * .7], [-w * .8, -l * .86]], .022, { at: [Math.sin(a) * .165, .43, Math.cos(a) * .155], rot: [-14, a * 180 / Math.PI, 0], tip: light });
  });
  k.on("chest").loft(cloth, [[.46, .17, .15], [.62, .2, .16], [.78, .235, .165], [.86, .12, .12]], { n: 9, tip: light });
  k.loft(dark, [[.7, .275, .21], [.79, .24, .18], [.88, .13, .13]], { n: 9, tip: light, jitter: .1 });
  for (let i = 0; i < 9; i++) { const a = (i + .5) / 9 * Math.PI * 2; k.plate(dark, [[-.08, 0], [.08, 0], [.02, -.13 - i % 3 * .03]], .02, { at: [Math.sin(a) * .262, .72, Math.cos(a) * .2], rot: [-12, a * 180 / Math.PI, 0], tip: cloth }); }
  k.ring(0x8d9aa3, [0, .72, .015], .255, .017, { mat: METAL, n: 12, m: 4, scale: [1, .82, 1], rot: [97, 0, 0] });
  k.gem(ghost, [0, .69, .23], .042, .11);
  k.both((s, side) => {
    k.on("arm" + side).tube(cloth, [[s * .17, .78, .02], [s * .25, .7, .04], [s * .33, .61, .07]], [.085, .08, .1], { tip: light });
    k.on("fore" + side).tube(cloth, [[s * .3, .64, .05], [s * .35, .55, .13], [s * .38, .48, .2]], [.075, .1, .135], { tip: light });
    k.plate(dark, [[-.09, 0], [.09, 0], [.05, -.13], [-.01, -.08], [-.06, -.2]], .02, { at: [s * .37, .47, .15], rot: [10, s * 15, 0] });
    k.tube(ghost, [[s * .37, .5, .18], [s * .4, .45, .27]], [.05, .045], { mat: GLOW });
    for (const x of [-.05, 0, .05]) k.tube(ghost, [[s * .4 + x * .7, .455, .26], [s * .405 + x * 1.3, .47, .345], [s * .405 + x * 1.5, .4, .41]], [.022, .018, 0], { n: 4, mat: GLOW });
    k.spike(ghost, [s * .36, .46, .24], [s * .31, .45, .33], .02, { n: 4, mat: GLOW });
  });
  // The hood: a shell whose mouth is darkness, its tail trailing behind.
  k.on("head").tube(cloth, [[0, .97, .25], [0, 1.0, .13], [0, 1.03, -.03], [0, 1.08, -.2], [0, 1.05, -.36], [0, .95, -.47]], [.2, .235, .215, .13, .065, .012], { n: 9, tip: light, wide: .98 });
  k.ring(dark, [0, .97, .25], .195, .032, { n: 9, m: 5, rot: [0, 0, 20], tip: light, scale: [1, 1.03, 1] });
  k.ball(0x05090d, [0, .965, .245], [.17, .172, .035], { jitter: 0 });
  k.both(s => k.plate(ghost, [[-.05, -.012], [-.02, -.034], [.05, .012], [.045, .04]].map(([x, y]) => [x * s, y]), .02, { at: [s * .07, 1.0, .285], mat: GLOW, jitter: 0 }));
  for (const x of [-.045, 0, .045]) k.spike(ghost, [x, .905, .28], [x, .862, .285], .014, { n: 4, mat: GLOW });
  k.plate(dark, [[-.21, 0], [.21, 0], [.1, -.2], [0, -.14], [-.09, -.22]], .025, { at: [0, .87, -.1], rot: [14, 0, 0], tip: cloth });
  return k.creature("gd2-wraith", 1.3, floater({
    lean: 16, arms: { both: { arm: [-26, 0, 12], fore: [-18, 0, 0] } },
    extra(p, t, wave, still) { strips.forEach((a, i) => { const back = Math.cos(a); p["rag" + i] = [(still ? 0 : 20) + wave(t, i * .29) * (still ? 7 : 13) * (back < 0 ? 1.2 : 1), 0, wave(t, i * .41) * 5]; }); }
  }));
}
