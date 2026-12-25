// The quick and cheap creatures: goblin, orc, shaman, skeleton, imp, wraith.
import { Kit, biped, floater, METAL, GLOSS, GLOW } from "./kit.js";
import { body, legs, arms, eyes, sword, shaft, held, bone, wing, mix, shingles, staves, leaf, feather, blade, rope, ear, goblinHead, FERN, OAK, branch, PLANKS, BARK, HEARTWOOD, ROPE, MOSS, LICHEN, IVORY, trophy, horn, add, turned } from "./parts.js";

// Gear of the sendable units is wood, hide, rope, bone and moss; no METAL but on the old ones.

const RAD45 = Math.PI / 4;
export function goblin() {
  const k = body({ hips: [0, .42, 0], chest: [0, .56, 0], head: [0, .82, .06], arm: [.17, .75, .01], fore: [.27, .6, -.03], hand: [.3, .46, .05], leg: [.1, .42, 0], shin: [.12, .24, .05], foot: [.12, .06, -.02] }, true);
  const skin = 0x5f9e2c, light = 0x9ccf45, red = 0xa63a26;
  legs(k, skin, [.085, .062, .045], [.13, .075, .25], { foot: 0x568f28, tip: light, claws: 0x5b3218 });
  k.on("hips").loft(0x7c4526, [[-.1, .15, .13], [.02, .165, .14], [.07, .14, .12]], { n: 8, at: [0, .43, 0] });
  rope(k, [0, .485, 0], .142, .02, { scale: [1, .9, 1] });
  k.on("hips").plate(red, [[-.08, 0], [.08, 0], [.075, -.12], [.05, -.19], [.03, -.16], [0, -.24], [-.03, -.17], [-.055, -.2], [-.075, -.1]], .02, { at: [0, .47, .15], rot: [-12, 0, 0], tip: 0xc65a38 });
  k.on("chest").loft(skin, [[.46, .125, .11, 0, .01], [.54, .16, .145, 0, .02], [.64, .165, .135, 0, .012], [.73, .19, .128], [.8, .1, .09]], { tip: light, paint: (x, y, z) => [0xb4cf6a, z > .08 && Math.abs(x) < .12 ? .55 : 0] });
  k.tube(0x5b3218, [[-.17, .77, .1], [0, .62, .155], [.15, .5, .12]], .024, { n: 4 });
  // Health: a hide vest, bark on the shoulders, a barrel to wear, an acorn cup for the
  // cap, and at last a chief's teeth and twigs.
  k.gear("health", [2, 5], () => { k.on("chest").loft(0x7a4a28, [[.47, .175, .16, 0, .012], [.5, .172, .158, 0, .012], [.62, .186, .155, 0, .008], [.73, .198, .142], [.79, .14, .11]], { tip: 0xa87443, jitter: .08, paint: (x, y) => [0xd2ab72, y < .475 ? .8 : 0] }); for (const y of [.54, .61, .68]) for (const d of [-1, 1]) k.tube(ROPE, [[-.045 * d, y, .162], [.045 * d, y + .045, .16]], .011, { n: 4 }); });
  k.gear("health", 4, () => k.both((s, side) => { shingles(k.on("arm" + side), [s * .19, .73, .01], .11, [.1, .035, .21], [s * -5, s * 45, s * 90]); }));
  k.gear("health", 6, () => {
    staves(k.on("chest"), [0, .635, .005], [.19, .16], [.115, .24, .04], [0, 40, 80, 120, 160, 200, 240, 280, 320]);
    for (const y of [.57, .7]) rope(k, [0, y, .005], .216, .02, { scale: [1, .86, 1] });
    k.both((s, side) => k.on("shin" + side).box(PLANKS[1][0], [s * .12, .23, .1], [.09, .13, .035], { rot: [8, 0, 0], tip: PLANKS[1][1] }));
  });
  k.gear("health", 10, () => { for (const a of [-60, -36, -12, 12, 36, 60]) { const x = Math.sin(a * RAD45 / 45), z = Math.cos(a * RAD45 / 45); k.on("chest").spike(IVORY, [x * .17, .8, z * .15], [x * .235, .68, z * .215], .03, { n: 4 }); } });
  // Count: they gather under a flag, then a bigger one.
  const flag = (w, h, top) => {
    k.on("chest").tube(0x5b3218, [[.1, .6, -.13], [.1, top, -.2]], .022, { n: 5 });
    k.tube(BARK, [[.14, top - .03, -.2], [.1 - w, top - .015, -.2]], .016, { n: 4 });
    k.plate(0x9a6b3c, [[0, 0], [-w, 0], [-w * .96, -h * .8], [-w * .7, -h], [-w * .45, -h * .82], [-w * .2, -h * 1.05], [0, -h * .85]], .02, { at: [.1, top - .04, -.2], tip: 0xc99a62 });
    k.plate(red, [[-.04, 0], [.04, 0], [0, -h * .5]], .034, { at: [.1 - w / 2, top - .04 - h * .2, -.2] });
  };
  k.gear("count", [1, 1], () => flag(.26, .2, 1.42));
  k.gear("count", 2, () => { flag(.38, .28, 1.54); k.ball(IVORY, [.1, 1.56, -.2], [.06, .065, .06]); k.ball(IVORY, [.1, 1.525, -.16], [.036, .03, .035]); k.both(s => k.ball(0x231512, [.1 + s * .023, 1.565, -.148], .016, { fine: 0 })); });
  k.on("chest").box(0x8a5128, [-.13, .5, -.12], [.13, .13, .1], { rot: [0, 20, 0] });
  // The scarf streams behind: the thing you notice first from above.
  k.ring(red, [0, .8, .025], .118, .05, { tip: 0xc65a38, paint: (x, y) => [0x7a2418, Math.sin(Math.atan2(y, x) * 7) > .4 ? .5 : 0] }); k.ball(red, [.09, .785, .13], .042);
  k.joint("scarf", "chest", [0, .83, -.1]).joint("scarf2", "scarf", [0, .85, -.32]);
  k.on("scarf").plate(red, [[-.06, 0], [.06, 0], [.075, .24], [-.075, .24]], .022, { at: [0, .83, -.09], rot: [-95, 0, 0], jitter: .02 });
  k.on("scarf2").plate(0xbf5535, [[-.075, 0], [.075, 0], [.1, .24], [.02, .17], [-.06, .27]], .02, { at: [0, .85, -.31], rot: [-90, 0, 0], jitter: .02 });
  arms(k, skin, [.062, .05, .04, .062], { tip: light, cuff: 0x7c4526, claws: 0x5b3218 });
  k.on("foreR"); sword(k, [-.31, .45, .08], held([78, -8, 0]), .3, .075, { blade: IVORY, guard: 0x6b3a1e, mat: 1, shape: (L, w, y) => [[-w * .42, y], [w * .45, y], [w * .3, y + L * .16], [w * .62, y + L * .34], [w * .5, y + L * .62], [w * .72, y + L * .78], [w * .1, y + L * 1.06], [-w * .5, y + L * .8], [-w * .62, y + L * .45]] });
  goblinHead(k, 0, skin, light, { teeth: [[-.055, .05], [.06, .062], [.02, .03]] });
  eyes(k, 0xfff27a, [.102, 1.025, .285], .06, { brow: 0x3f6d1c });
  k.both(s => {
    ear(k, s, [s * .185, 1.0, .07], [-26, s * 20, s * 6], .46, skin, light, 0xc8673f);
    k.ring(IVORY, [s * .44, .985, -.0], .032, .011, { sides: 10, rot: [0, 60, 0] });
  });
  // A hide cap pulled low, its point flopping back with the speed, an acorn at the end.
  k.gear("health", [0, 7], () => {
    const seam = (x, y, z) => [0x6e4418, Math.abs(x) < .02 ? .6 : 0];
    k.on("head").loft(0xb98232, [[1.045, .228, .226, 0, .088], [1.075, .243, .24, 0, .085], [1.13, .232, .226, 0, .07], [1.2, .18, .18, 0, .03], [1.25, .09, .1, 0, -.03]], { sides: 16, tip: 0xdcae58, paint: seam });
    k.tube(0xb98232, [[0, 1.16, -.02], [.01, 1.235, -.13], [.03, 1.2, -.27], [.05, 1.08, -.35]], [.14, .1, .06, .022], { tip: 0xdcae58, paint: seam });
    k.ring(BARK, [0, 1.065, .087], .238, .026, { sides: 18, rot: [86, 0, 0] });
    for (const a of [-62, -38, 38, 62, 90, -90]) { const x = Math.sin(a * RAD45 / 45), z = Math.cos(a * RAD45 / 45); k.tube(ROPE, [[x * .247, 1.09, .085 + z * .243], [x * .236, 1.15, .07 + z * .23]], .01, { n: 4 }); }
    k.ball(0x7a4a28, [.052, 1.05, -.36], [.044, .05, .044]); k.ball(BARK, [.05, 1.082, -.358], [.05, .024, .05], { fine: 0 });
  });
  k.gear("health", [4, 7], () => {
    rope(k.on("head"), [0, 1.08, .082], .254, .036);
    for (const a of [.8, 2.4, 3.9, 5.5]) k.spike(IVORY, [Math.sin(a) * .25, 1.09, .08 + Math.cos(a) * .25], [Math.sin(a) * .35, 1.15, .08 + Math.cos(a) * .35], .035, { n: 4 });
  });
  k.gear("health", 8, () => {
    // The scales of an acorn cup, row above row.
    [[1.035, .278, .088], [1.085, .272, .084], [1.135, .24, .078], [1.185, .19, .07], [1.23, .125, .06]].forEach(([y, r, z], row) => k.on("head").loft(row % 2 ? 0x7d5832 : 0x6b4a2a, [[y - .012, r * .86], [y, r], [y + .03, r * .96], [y + .062, r * .72]], { edgy: true, sides: 16, turn: row * .5, at: [0, 0, z], tip: 0xb08a54, jitter: .03, paint: (x, h, d, i) => [0x452c16, i % 2 && h < y + .04 ? .5 : 0] }));
    k.tube(BARK, [[0, 1.24, .05], [.015, 1.34, .03], [.06, 1.4, .02]], [.038, .03, .034], { n: 5 });
  });
  k.gear("health", 10, () => k.both(s => { branch(k.on("head"), [s * .15, 1.16, .06], [s * .3, 1.42, .02], .032, .13); leaf(k, [s * .05, 1.26, .08], [50, s * 40, 0], .16); }));
  // Speed: boots, hawk feathers behind the ears, then on the boots, and bigger ones with leaves whirling round.
  const boots = (color, tip) => k.both((s, side) => k.on("foot" + side).loft(color, [[0, .085, .15, 0, .06], [.05, .09, .15, 0, .06], [.1, .07, .09, 0, -.01], [.17, .068, .068, 0, -.02], [.19, .08, .08, 0, -.02]], { n: 8, at: [s * .12, 0, 0], tip }));
  const feathers = size => k.both((s, side) => { k.on("foot" + side); [[-35, 0x7a5330], [-62, 0xd9c79a], [-88, 0x7a5330]].forEach(([lean, color], i) => feather(k, [s * .19, .15 - i * .02, -.03], [lean, s * 14, 0], size * (1 - i * .16), color, i % 2 ? 0x8a633a : 0x3f2814)); });
  k.gear("speed", [1, 3], () => boots(0x7a4a28, 0xa87443));
  k.gear("speed", 2, () => k.on("head").both(s => { feather(k, [s * .2, 1.08, .02], [-48, s * 26, s * -14], .4, 0xc9a874, 0x5b3a20); feather(k, [s * .215, 1.05, .0], [-66, s * 40, s * -18], .32, red, 0x6b1f14); }));
  k.gear("speed", [3, 3], () => feathers(.3));
  k.gear("speed", 4, () => {
    boots(MOSS, LICHEN), feathers(.44);
    k.both((s, side) => { k.on("foot" + side).ring(0x8a7a5a, [s * .12, .185, -.02], .08, .034, { sides: 10, paint: (x, y) => [0xc9b98a, Math.sin(Math.atan2(y, x) * 5) > 0 ? .6 : 0] }); for (let a = 0; a < 5; a++) leaf(k, [s * .12 + Math.sin(a * 1.26) * .15, .03, .04 + Math.cos(a * 1.26) * .19], [-78, a * 72 + 90, 0], .12, 0x7fae3a, 0xd3e27a); });
  });
  return k.creature("gd2-goblin", 1.3, biped({
    speed: 2.6 / .74, step: .62, duty: .42, lift: .2, bob: .05, sway: .012, lean: 24, twist: 13, swing: 46, crouch: .03, nod: 4, idle: 1.3,
    arms: { both: { arm: [10, 0, 12], fore: [-62, 0, 0] } },
    extra(p, t, wave, still) {
      p.scarf = [still ? -50 + wave(t) * 5 : -12 + wave(t * 2) * 12, wave(t, .2) * 12, 0];
      p.scarf2 = [still ? -24 + wave(t, .8) * 8 : wave(t * 2, .75) * 22, wave(t, 0) * 16, 0];
    }
  }));
}

export function orc() {
  const k = body({ hips: [0, .36, 0], chest: [0, .5, 0], head: [0, .84, .1], arm: [.3, .78, .03], fore: [.41, .57, .04], hand: [.42, .37, .14], leg: [.135, .36, 0], shin: [.15, .21, .03], foot: [.155, .06, -.01] }, true);
  const skin = 0x7d9a4c, light = 0xa9c467, leather = 0x6b4128, iron = 0x6f675c, rust = 0x8f5b38;
  legs(k, 0x5a4433, [.115, .09, .075], [.18, .1, .29], { foot: leather, shin: leather });
  k.on("hips").loft(leather, [[.25, .23, .19], [.36, .24, .2], [.43, .22, .18]], { n: 8 });
  k.ring(0x3b2417, [0, .42, 0], .215, .035, { scale: [1, .86, 1] });
  k.ball(IVORY, [0, .42, .21], [.06, .06, .04], { detail: 0 });
  for (const [x, a] of [[0, 0], [.14, 24], [-.14, -24]]) k.plate(0x8a5634, [[-.07, 0], [.07, 0], [.068, -.15], [.045, -.215], [.012, -.185], [-.02, -.24], [-.06, -.18]], .03, { tip: 0xb07a4c, at: [x, .4, .195 - Math.abs(x) * .3], rot: [-10, a, 0] });
  k.on("chest").loft(skin, [[.39, .2, .18, 0, .01], [.48, .245, .225, 0, .03], [.6, .255, .215, 0, .02], [.74, .29, .2], [.86, .15, .13, 0, .03]], { square: .93, tip: light, paint: (x, y, z) => [0xc2cf84, z > .1 && y < .66 && Math.abs(x) < .17 ? .55 : 0] });
  k.both((s, side) => {
    k.ball(skin, [s * .115, .725, .135], [.125, .09, .085], { fine: 1, tip: light });
    k.on("arm" + side).ball(skin, [s * .315, .79, .03], [.125, .115, .13], { fine: 2, tip: light });
    k.on("chest");
  });
  k.tube(leather, [[-.25, .8, .08], [0, .64, .235], [.24, .46, .14]], .035, { n: 4 });
  k.tube(leather, [[-.25, .8, -.02], [0, .66, -.2], [.24, .46, -.1]], .035, { n: 4 });
  arms(k, skin, [.1, .08, .07, .088], { tip: light, cuff: leather });
  k.gear("armor", [0, 0], () => k.on("armR").ball(leather, [-.33, .825, .03], [.16, .105, .16], { tip: 0x9a6540, paint: (x, y) => [0xc79a62, y < -.35 ? .7 : 0] }));
  // Armour goes on piece by piece: planks on the shoulders, a barrel, a wooden helmet
  // with horns, split logs on the limbs, then tusks and fern.
  k.gear("armor", 1, () => k.both((s, side) => {
    shingles(k.on("arm" + side), [s * .31, .74, .03], .15, [.14, .045, .32], [s * -14, s * 30, s * 72, s * 112]);
    for (const z of [-.06, .12]) k.tube(ROPE, [-16, 30, 72, 112].map(a => [s * (.31 + Math.sin(a * RAD45 / 45) * .18), .74 + Math.cos(a * RAD45 / 45) * .18, z]), .015, { sides: 4, edgy: true });
  }));
  k.gear("armor", 2, () => {
    staves(k.on("chest"), [0, .62, .01], [.285, .23], [.165, .32, .05], [0, 36, 72, 108, 144, 180, 216, 252, 288, 324], -3);
    for (const [x, z, r] of [[-.2, .15, .08], [.24, -.08, .09], [-.08, -.23, .1]]) k.ball(MOSS, [x, .77, z], [r, .045, r], { rough: .25, tip: LICHEN });
    for (const y of [.53, .72]) rope(k, [0, y, .01], .32, .026, { scale: [1, .83, 1], sides: 18 });
    trophy(k, [0, .64, .285], .085);
  });
  k.gear("armor", 3, () => {
    k.on("head").loft(0x64432a, [[.99, .222, .222, 0, .11], [1.1, .208, .208, 0, .1], [1.18, .12, .13, 0, .09], [1.205, .03, .03, 0, .08]], { tip: 0x8d683d, sides: 14 });
    staves(k, [0, 1.055, .11], [.212, .212], [.13, .14, .035], [0, 45, 90, 135, 180, 225, 270, 315], -14);
    rope(k, [0, 1.02, .11], .238, .027);
    k.box(PLANKS[2][0], [0, .97, .345], [.055, .17, .035], { tip: PLANKS[2][1] });
    k.both(s => k.tube(0xb39a6c, [[s * .18, 1.07, .1], [s * .33, 1.07, .08], [s * .44, 1.17, .1], [s * .45, 1.36, .16]], [.07, .062, .042, .003], { tip: 0xf6ecd0, sides: 8, paint: horn }));
  });
  k.gear("armor", 4, () => {
    k.both((s, side) => {
      k.on("fore" + side).tube(BARK, [[s * .412, .54, .055], [s * .42, .39, .125]], [.115, .1], { n: 7, tip: 0x8d683d });
      rope(k, [s * .417, .465, .09], .114, .022, { rot: [26, 0, 0], sides: 10 });
      k.on("shin" + side).tube(BARK, [[s * .15, .23, .035], [s * .155, .08, 0]], [.105, .11], { n: 7, tip: 0x8d683d });
      rope(k, [s * .152, .15, .018], .114, .02, { sides: 10 });
    });
    for (const x of [-.14, 0, .14]) k.on("hips").box(PLANKS[x ? 0 : 2][0], [x, .315, .235 - Math.abs(x) * .3], [.12, .2, .035], { rot: [-10, x * 170, x * 30], tip: PLANKS[x ? 0 : 2][1] });
  });
  k.gear("armor", 5, () => {
    k.both((s, side) => {
      k.on("arm" + side);
      for (const [z, h] of [[-.1, .16], [.03, .23], [.16, .16]]) k.tube(0xb39a6c, [[s * .36, .88, z], [s * .48, .95, z], [s * .53, .95 + h, z + .02]], [.05, .042, .004], { sides: 6, tip: 0xf6ecd0, paint: horn });
      k.ball(MOSS, [s * .3, .91, .03], [.1, .045, .15], { rough: .25, tip: LICHEN });
    });
    k.on("chest"); for (const a of [-50, -25, 0, 25, 50]) { const x = Math.sin(a * RAD45 / 45), z = Math.cos(a * RAD45 / 45); k.spike(IVORY, [x * .25, .82, z * .2], [x * .34, .7, z * .3], .04, { n: 5 }); }
    k.on("head"); for (const [z, y, lean, size] of [[.2, 1.13, 25, .2], [.12, 1.17, 0, .28], [.03, 1.16, -28, .3], [-.05, 1.1, -58, .28]]) for (const s of [-1, 1]) leaf(k, [s * .015, y, z], [lean, 0, s * -26], size * 1.15, 0x4f7f2c, 0xa3c455, FERN);
  });
  // Against splash, a shield on the back that grows: hide, planks, and a slice of a great
  // tree with its rings. Seen best from above.
  const back = (rings, r) => rings.forEach(([color, size, tip], i) => k.on("chest").loft(color, [[-.02 + i * .012, r * size], [.03 + i * .012, r * size * .97]], { n: 13, at: [0, .7, -.25], rot: [-72, 0, 0], jitter: .08, tip }));
  const onBack = (a, r, out) => [Math.sin(a) * r, .7 + Math.cos(a) * r * .95 + out * .31, -.25 - out * .95 + Math.cos(a) * r * .31];
  k.gear("splash", [1, 1], () => { back([[0x7a4a28, 1, 0xa87443], [0x9a6b3c, .7]], .24); k.ring(BARK, [0, .7, -.26], .24, .026, { rot: [18, 0, 0] }); });
  k.gear("splash", [2, 2], () => {
    back([[BARK, 1]], .31);
    for (const [x, h, i] of [[-.2, .4, 0], [-.07, .56, 1], [.07, .57, 2], [.2, .42, 0]]) k.box(PLANKS[i][0], [x, .715, -.3], [.125, h, .035], { rot: [18, 0, 0], tip: PLANKS[i][1] });
    rope(k, [0, .71, -.285], .31, .036, { rot: [18, 0, 0], sides: 18 });
    k.ball(iron, [0, .725, -.34], [.085, .085, .05], { tip: rust });
  });
  k.gear("splash", 3, () => {
    back([[BARK, 1, 0x7a5a3a], [HEARTWOOD, .88], [0x9c7440, .66], [HEARTWOOD, .56], [0x9c7440, .32], [HEARTWOOD, .2]], .38);
    for (const a of [.75, 1.6, 2.5, 3.8, 4.7, 5.5]) k.spike(IVORY, onBack(a, .33, .02), onBack(a, .46, .13), .042, { n: 5 });
    for (const [a, size] of [[-.35, .11], [.05, .13], [.4, .1]]) k.ball(MOSS, onBack(a, .35, .03), [size, size * .7, size * .6], { rough: .25, tip: LICHEN });
  });
  // Health: a fur collar, war paint, trophies.
  k.gear("health", 3, () => { for (let a = 0; a < 9; a++) k.on("chest").spike(a % 2 ? 0x7a5a3c : 0x90704c, [Math.sin(a * .7) * .15, .87, Math.cos(a * .7) * .11 + .01], [Math.sin(a * .7) * .3, .76, Math.cos(a * .7) * .24 + .01], .095, { sides: 7, bend: [Math.sin(a * .7) * .03, .035, Math.cos(a * .7) * .03], tip: 0xc9a77a }); });
  k.gear("health", 6, () => { k.on("head").both(s => { for (const y of [.955, .915]) k.box(0xb5482e, [s * .16, y, .27], [.09, .022, .02], { rot: [0, s * 42, s * -14], jitter: 0 }); }); k.both((s, side) => k.on("arm" + side).ring(0xb5482e, [s * .37, .68, .035], .1, .02, { n: 8, m: 4, rot: [90, 0, s * 25] })); });
  k.gear("health", 9, () => k.on("hips").both(s => trophy(k, [s * .205, .33, .15], .075, s * 30)));
  k.on("foreR");
  const rot = held([66, 8, 0]), up = shaft(k, 0x5b3520, [-.43, .35, .18], rot, .2, .5, .03);
  // A great flint, knapped to a crescent, and a stub behind, lashed on with rope.
  k.plate(0x6f6d66, [[-.17, .045], [-.19, -.02], [-.1, -.055], [.04, -.06], [.15, -.12], [.215, -.235], [.29, -.15], [.325, 0], [.295, .14], [.225, .235], [.15, .125], [.04, .065], [-.09, .07]], .02, { puff: .034, jitter: .04, at: up([0, .4, 0]), rot, centre: [.07, 0], paint: (x, y, z, i) => i >= 26 ? [0x57564f, .6] : [0xcfcbb8, x > .2 ? .8 : 0] });
  for (const [y, turn] of [[.33, 0], [.47, 0], [.4, 32], [.4, -32]]) k.box(y === .4 ? 0xcdb47c : ROPE, up([0, y, 0]), turn ? [.105, .036, .09] : [.09, .04, .085], { rot: [rot[0], rot[1], rot[2] + turn] });
  k.on("head").loft(skin, [[.79, .09, .08, 0, .2], [.84, .16, .14, 0, .17], [.93, .195, .19, 0, .13], [1.03, .2, .2, 0, .11], [1.12, .155, .165, 0, .08], [1.17, .04, .05, 0, .07]], { tip: light, sides: 16 });
  // The jaw juts out past the brow, tusks up.
  k.ball(light, [0, .85, .25], [.145, .075, .125], { fine: 2, tip: 0xc2cf84 });
  k.ball(0x6c873f, [0, .94, .325], [.05, .036, .045], { fine: 1 }); k.both(s => k.ball(0x6c873f, [s * .045, .93, .315], [.028, .024, .03], { fine: 0 }));
  k.tube(0x3a1a16, [[-.125, .888, .3], [-.06, .902, .352], [0, .898, .368], [.06, .902, .352], [.125, .888, .3]], [.006, .013, .015, .013, .006], { sides: 5, jitter: 0 });
  k.both(s => {
    k.spike(0xfff0cc, [s * .085, .87, .325], [s * .125, 1.01, .36], .034, { sides: 7, bend: [s * .02, -.005, .025] });
    ear(k, s, [s * .175, .95, .09], [-18, s * 22, s * 10], .29, skin, light, 0x9c6a4a);
  });
  eyes(k, 0xffd84a, [.088, .99, .305], .042, { squint: .6, brow: 0x5f7a38, angry: 16, browTip: light });
  // A mane of stiff locks from the brow to the neck.
  k.gear("armor", [0, 2], () => [[.22, 1.09, .15, .1], [.14, 1.14, .22, .03], [.05, 1.15, .25, -.05], [-.04, 1.11, .23, -.12], [-.09, 1.02, .19, -.16]].forEach(([z, y, l, back], i) => k.spike(0x2c1a20, [0, y - .05, z], [i % 2 ? .02 : -.02, y + l * .92, z + back], .062, { sides: 7, bend: [0, l * .1, .04], tip: 0xa3502a })));
  k.ring(IVORY, [-.3, .925, .05], .035, .012, { sides: 10, rot: [0, 60, 0] });
  return k.creature("gd2-orc", 1.3, biped({
    speed: 1.4, step: .36, duty: .62, lift: .09, bob: .03, sway: .035, lean: 7, twist: 8, roll: 5, swing: 20, death: "front", idle: 2.2,
    arms: { R: { arm: [4, 0, 10], fore: [-26, 0, 0] } }
  }));
}

// A goblin with a staff; the costume, the headdress and the top of the staff are its spell's.
export function shaman() {
  const k = body({ hips: [0, .4, 0], chest: [0, .55, 0], head: [0, .82, .06], arm: [.18, .75, .01], fore: [.29, .61, .05], hand: [.34, .5, .17], leg: [.1, .4, 0], shin: [.115, .23, .03], foot: [.12, .06, 0] }, true);
  const TAU = Math.PI * 2, skin = 0x5f9e2c, light = 0x9ccf45, dark = 0x5b3218, ivory = IVORY, antler = 0xb39a6c;
  const around = (list, build) => list.forEach((a, i) => build(Math.sin(a * RAD45 / 45), Math.cos(a * RAD45 / 45), a, i));
  k.joint("skirt", "hips", [0, .42, 0]).joint("halo", "chest", [0, 1.05, -.12]);
  legs(k, skin, [.08, .062, .046], [.13, .075, .24], { foot: 0x4d8424, tip: light, claws: dark });
  k.on("chest").loft(skin, [[.45, .135, .125, 0, .015], [.55, .165, .155, 0, .022], [.72, .18, .13], [.8, .1, .09]], { tip: light, paint: (x, y, z) => [0xb4cf6a, z > .08 && Math.abs(x) < .12 ? .55 : 0] });
  arms(k, skin, [.062, .052, .042, .062], { tip: light, claws: dark });
  k.on("foreR");
  const up = p => add([-.35, .48, .25], turned(p, [8, 0, 6]));
  // A staff of grown wood: it bends, and has knots.
  k.tube(dark, [[0, -.44, 0], [.022, -.2, .01], [-.012, .05, 0], [.018, .3, -.012], [0, .58, 0]].map(up), [.022, .034, .027, .036, .03], { sides: 7, tip: 0x8a5a34 }); for (const [x, y] of [[.03, .24], [-.03, -.12]]) k.ball(dark, up([x, y, .01]), .026, { fine: 0 });
  goblinHead(k, -.012, skin, light, { teeth: [[.05, .05]] });
  eyes(k, 0xfff6c9, [.1, 1.005, .283], .055, { brow: 0x3f6d1c, angry: 12 });
  k.both(s => ear(k, s, [s * .18, .985, .07], [-26, s * 20, s * 4], .44, skin, light, 0xc8673f));

  // A skirt cut into strips, a mantle over the shoulders and cuffs, in the spell's colours.
  const robe = (cloth, tip, strips, long = 0) => {
    k.on("skirt").loft(cloth, [[.2 - long, .24 + long * .3, .23 + long * .3], [.34, .2, .185], [.46, .155, .135]], { sides: 16, tip, jitter: .05, paint: (x, y, z, i) => [strips[0], i % 4 ? 0 : .4] });
    rope(k.on("hips"), [0, .455, 0], .152, .022, { scale: [1, .9, 1] }); k.on("skirt");
    for (let a = 0; a < 8; a++) k.plate(strips[a % strips.length], [[-.06, 0], [.06, 0], [.066, -.1], [.03, -.14], [0, -.19], [-.035, -.13], [-.062, -.12]], .018, { at: [Math.sin(a * RAD45) * .225, .27 - long * .5, Math.cos(a * RAD45) * .215], rot: [-10, a * 45, 0] });
    k.both((s, side) => k.on("fore" + side).tube(strips[0], [[s * .3, .58, .08], [s * .335, .51, .16]], [.07, .075], { n: 7, tip }));
  };
  const mantle = (cloth, tip, jitter = .16) => {
    // Fur over the shoulders and back. Open at the throat: under a chin it reads as a beard.
    k.on("chest").loft(cloth, [[.7, .23, .15, 0, -.03], [.77, .23, .15, 0, -.025], [.83, .13, .1, 0, -.02]], { tip, jitter: .05 });
    for (const [n, y, r, l] of [[11, .765, .2, .15], [9, .83, .13, .12]]) for (let i = 0; i < n; i++) { const a = (i + n % 2 * .5) / n * TAU, x = Math.sin(a), z = Math.cos(a) * .8; if (z > .42) continue; k.spike(i % 2 ? cloth : tip, [x * r * .8, y, z * r * .8], [x * (r + .1), y - l, z * (r + .1)], .066, { sides: 5, bend: [x * .035, .03, z * .035], tip, jitter }); }
  };
  k.gear("spell", null, () => robe(0xa9713c, 0xc48b4e, [dark, 0x8a5128]));

  // War Chant: a crown of autumn leaves, an antler staff, a drum on the hip.
  k.gear("spell", "haste", () => {
    robe(0x8a4526, 0xb86d38, [0xb98232, 0x5e2f1c]);
    mantle(0x9a6b3c, 0xc99a62);
    k.on("hips").loft(BARK, [[-.1, .13], [0, .15], [.1, .135]], { n: 10, at: [.27, .42, .1], rot: [35, 0, -30], tip: 0x8d683d });
    for (const y of [-.07, .07]) k.loft(ROPE, [[y - .012, .152], [y + .012, .152]], { n: 10, at: [.27, .42, .1], rot: [35, 0, -30] });
    k.loft(ivory, [[.1, .145], [.125, .13]], { n: 10, at: [.27, .42, .1], rot: [35, 0, -30] });
    k.tube(dark, [[.24, .46, .1], [.05, .66, .17], [-.16, .8, .06]], .02, { n: 4 });
    k.on("foreR").both(s => { k.tube(antler, [up([0, .54, 0]), up([s * .1, .58, 0]), up([s * .17, .69, 0]), up([s * .13, .86, .02])], [.036, .034, .026, .003], { sides: 6, tip: ivory }); k.spike(antler, up([s * .14, .63, 0]), up([s * .25, .74, .02]), .022, { sides: 5, tip: ivory }); });
    k.gem(0xffa52e, up([0, .68, 0]), .075, .18);
    rope(k.on("head"), [0, 1.085, .075], .226, .036);
    trophy(k, [0, 1.1, .31], .055);
    around([-96, -70, -46, -22, 4, 28, 52, 76, 100], (x, y, a, i) => leaf(k, [x * .16, 1.08, -.01 - i % 2 * .05], [-30 + i % 3 * 8, 0, -a], [.4, .47, .42][i % 3], [0xb5452a, 0xd08a2e, 0x9c5426][i % 3], [0xe08a4a, 0xf0c468, 0xd99a50][i % 3], OAK));
    k.both(s => { for (const y of [.94, .905]) k.box(0xb5482e, [s * .145, y, .262], [.075, .018, .02], { rot: [0, s * 38, s * -12], jitter: 0 }); });
  });
  // Bone Shield: a great horned skull for a helmet, ribs, and a shield of bone.
  k.gear("spell", "shield", () => {
    robe(0x4b4a3c, 0x7a7660, [ivory, 0x35342b]);
    mantle(0x6b6250, 0xa89c80, .3);
    k.on("chest").both(s => { for (const y of [.52, .6, .68]) k.tube(ivory, [[0, y, .175], [s * .13, y + .015, .155], [s * .2, y + .04, .05]], [.022, .026, .014], { n: 5 }); });
    // The skull of something horned, worn down to the eyes, its upper teeth over the brow.
    k.on("head").loft(ivory, [[1.03, .245, .24, 0, .07], [1.1, .258, .255, 0, .085], [1.2, .225, .235, 0, .08], [1.29, .12, .14, 0, .05], [1.315, .02, .03, 0, .04]], { sides: 16, tip: 0xfffbe8, paint: (x, y, z) => [0xa58f62, y < 1.05 ? .6 : Math.abs(x) < .015 && z < .2 ? .5 : 0] });
    k.tube(ivory, [[0, 1.17, .27], [0, 1.13, .36], [0, 1.085, .44]], [.115, .095, .05], { wide: 1.15, side: [1, 0, 0], tip: 0xfffbe8 });
    k.both(s => {
      k.ball(0x2a201c, [s * .115, 1.165, .295], [.066, .06, .05], { fine: 1, jitter: 0 });
      k.ball(0x9fb8ff, [s * .115, 1.165, .335], [.03, .03, .02], { fine: 0, jitter: 0, mat: GLOW });
      k.ball(0x2a201c, [s * .024, 1.12, .474], [.014, .022, .014], { fine: 0, jitter: 0 });
      k.tube(ivory, [[s * .03, 1.235, .305], [s * .12, 1.25, .3], [s * .2, 1.2, .24]], [.022, .036, .016], { sides: 6, tip: 0xfffbe8 });
      for (const [x, z] of [[.04, .43], [.08, .39], [.115, .34]]) k.spike(ivory, [s * x, 1.07, z], [s * x, .995, z + .01], .02, { sides: 5 });
      k.tube(0x8a6a44, [[s * .2, 1.19, .06], [s * .34, 1.17, .03], [s * .45, 1.27, .05], [s * .44, 1.46, .13]], [.075, .066, .045, .003], { sides: 8, tip: ivory, paint: horn });
    });
    trophy(k.on("foreR"), up([0, .65, .02]), .1, 0, 0x9fb8ff);
    rope(k, up([0, .53, 0]), .038, .02, { sides: 10, rot: [98, 0, 6] });
    k.on("foreL").loft(ivory, [[-.02, .235], [.025, .245], [.06, .13]], { sides: 16, at: [.41, .52, .17], rot: [90, 58, 0], tip: 0xfffbe8, jitter: .03, paint: (x, y, z, i) => [0x9c8558, i % 4 === 0 ? .6 : 0] });
    k.gem(0x9fb8ff, [.475, .52, .21], .07, .1);
    for (let a = 0; a < 8; a++) k.gem(ivory, [.44 + Math.cos(58 * RAD45 / 45) * Math.cos(a * RAD45) * .19, .52 + Math.sin(a * RAD45) * .19, .19 - Math.sin(58 * RAD45 / 45) * Math.cos(a * RAD45) * .19], .03, .09, { mat: 1, tip: 0xfffbe8, rot: [90, 58, 0] });
  });
  // Mending: a mushroom for a hat, leaves, and a vine grown round the staff.
  k.gear("spell", "heal", () => {
    robe(0x4f7d2c, 0x86b64a, [0x9ccf45, 0x35591f]);
    around([-150, -110, -70, -30, 30, 70, 110, 150, 180], (x, z, a) => leaf(k.on("chest"), [x * .11, .83, z * .1], [118, a, 0], a % 20 ? .27 : .24, a % 20 ? 0x6fae35 : 0x4f8a28, 0xb5dd62));
    // Gills under a wide cap that sags at the rim.
    k.on("head").loft(0xfff1d6, [[1.04, .2], [1.1, .19], [1.125, .345]], { sides: 24, edgy: true, at: [0, 0, .06], jitter: 0, paint: (x, y, z, i) => [0xc99a72, i % 2 ? .6 : 0] });
    k.loft(0xa83c26, [[1.095, .35], [1.09, .385], [1.14, .4], [1.24, .335, .335, .005], [1.34, .21, .21, .01], [1.395, .08, .08, .012], [1.405, .01, .01, .012]], { sides: 24, at: [0, 0, .05], tip: 0xd8704a, jitter: .02 });
    for (const [a, r, y, size] of [[10, .32, 1.255, .062], [52, .355, 1.2, .036], [85, .29, 1.29, .048], [140, .32, 1.255, .06], [215, .28, 1.295, .05], [262, .36, 1.19, .036], [300, .32, 1.255, .058], [40, .13, 1.385, .05], [200, .14, 1.38, .036]]) k.ball(0xfff6e2, [Math.sin(a * RAD45 / 45) * r, y, .05 + Math.cos(a * RAD45 / 45) * r], [size, size * .5, size], { fine: 1, jitter: .02 });
    k.on("foreR").tube(0x6fae35, [up([.03, .1, .02]), up([-.04, .25, .02]), up([.04, .4, -.02]), up([0, .56, .03]), up([.1, .72, 0]), up([.2, .66, 0]), up([.15, .58, 0])], [.018, .022, .022, .026, .026, .018, .006], { n: 5, tip: 0xb5dd62 });
    k.gem(0x8dff6a, up([.09, .64, .01]), .07, .15);
    k.on("hips").both(s => k.ball(s > 0 ? 0xa83c26 : 0x7a4a28, [s * .19, .38, .16], [.05, .055, .05], { tip: 0xcf6a44 }));
  });
  // Free Step: a tall crooked hat of bark with lichen, owl wings on the staff.
  k.gear("spell", "ward", () => {
    robe(0x5f7468, 0x93a690, [0xc9bb95, 0x46584e], .1);
    mantle(0xa39a7c, 0xd9cdb0, .2);
    k.on("head").loft(0x6b5a42, [[1.075, .36], [1.075, .365], [1.1, .35], [1.115, .235], [1.24, .185, .185, 0, -.02], [1.37, .13, .13, .015, -.04], [1.45, .125, .125, .01, -.06], [1.54, .07, .07, .05, -.13], [1.57, .035, .035, .11, -.22], [1.52, .008, .008, .15, -.28]], { edgy: true, sides: 18, at: [0, 0, .06], tip: 0xa8977a, jitter: .04, paint: (x, y, z, i) => [i % 3 ? 0x8d7a5a : 0x43351f, i % 3 === 1 ? 0 : .4] });
    rope(k, [0, 1.13, .055], .238, .03);
    around([-140, -75, 20, 110, 165], (x, z, a, i) => k.ball(0x7fa08c, [x * .27, 1.11, .06 + z * .27], [.085, .035, .075], { rough: .25, tip: 0xc3d6bd, fine: 1 }));
    k.on("head").both(s => { feather(k, [s * .19, 1.13, .12], [-30, 0, s * -46], .4, 0xe6dcc2, 0x6b5a42); feather(k, [s * .2, 1.12, .07], [-46, 0, s * -66], .33, 0xc9b98f, 0x54442c); });
    k.on("foreR").both(s => {
      // An owl's wing: long feathers fanned out, short ones over their quills.
      [12, 34, 56, 78, 100].forEach((a, i) => feather(k, up([s * .02, .6, -.01 - i * .004]), [-16, 0, s * -a], [.27, .31, .31, .27, .21][i], 0xe0d4b4, 0x7a6648));
      [28, 58, 88].forEach(a => feather(k, up([s * .02, .6, .025]), [-10, 0, s * -a], .155, 0xb39a6c, 0x54442c));
    });
    rope(k, up([0, .57, 0]), .04, .02, { sides: 10, rot: [98, 0, 6] });
    k.gem(0x9fe8ff, up([0, .68, 0]), .06, .14);
  });
  // Spell power: river stones with a rune in the spell's colour, one more each level.
  const stone = (glow, [x, y, z], size) => { k.ball(0x6f6d60, [x, y, z], [size, size * 1.25, size * .8], { tip: 0xa3a08c, fine: 1 }); k.gem(glow, [x, y, z + size * .55], size * .5, size * .95); };
  for (const [spell, glow] of [["haste", 0xffb52e], ["shield", 0x9fb8ff], ["heal", 0x8dff6a], ["ward", 0x9fe8ff]]) k.gear("spell", spell, () => {
    k.gear("power", 1, () => stone(glow, [0, .66, .21], .065));
    k.gear("power", 2, () => k.both((s, side) => stone(glow, [s * .23, .9, 0], .085)));
    k.gear("power", 3, () => k.on("halo").both(s => stone(glow, [s * .36, 1.14, -.14], .1)));
    k.gear("power", 4, () => { stone(glow, [0, 1.36, -.32], .125); k.ring(BARK, [0, 1.1, -.25], .3, .028, { sides: 20, rot: [12, 0, 0], tip: 0x8d683d }); });
  });
  // Quick casting: rolls of birch bark, charms on the staff, a book bound in bark.
  k.gear("casting", 1, () => { for (const x of [-.12, 0, .12]) k.on("hips").tube(ivory, [[x - .05, .36, -.2], [x + .05, .42, -.2]], .038, { n: 6, tip: 0xfffbe8 }); });
  k.gear("casting", 2, () => { for (const y of [.3, .44]) rope(k.on("foreR"), up([0, y, 0]), .045, .022, { sides: 10, rot: [98, 0, 6] }); for (const [x, c] of [[-.07, 0xa63f22], [.05, 0xb98232]]) k.plate(c, [[-.02, 0], [.02, 0], [.035, -.12], [0, -.22], [-.035, -.12]], .012, { at: up([x, .42, .03]), rot: [0, 20, x * 200] }); });
  k.gear("casting", 3, () => k.on("chest").both(s => k.box(BARK, [s * .13, .66, -.2], [.17, .23, .04], { rot: [0, s * 14, 0], tip: 0x8d683d })).box(ivory, [0, .66, -.19], [.24, .2, .035]));
  // Health: leather on the shins, planks on the shoulders, a collar of teeth.
  k.gear("health", 3, () => k.both((s, side) => k.on("shin" + side).tube(0x8a5128, [[s * .115, .22, .035], [s * .12, .1, 0]], [.075, .065], { n: 7, tip: 0xb87a43 })));
  k.gear("health", 6, () => k.both((s, side) => shingles(k.on("arm" + side), [s * .215, .74, 0], .125, [.1, .035, .23], [s * -5, s * 42, s * 86])));
  k.gear("health", 9, () => { rope(k.on("chest"), [0, .8, .02], .16, .028); around([-60, -30, 0, 30, 60], (x, z) => k.spike(ivory, [x * .18, .8, z * .18], [x * .25, .69, z * .25], .032, { n: 4 })); });
  return k.creature("gd2-shaman", 1.3, biped({
    speed: 1.8 / 1.1, step: .32, duty: .58, lift: .1, bob: .035, sway: .025, lean: 9, twist: 8, roll: 5, swing: 14, crouch: .02, idle: 2.2, look: 12,
    arms: { L: { arm: [-24, 0, 14], fore: [-34, 0, 0] }, R: { arm: [-8, 0, 6], fore: [4, 0, 0] } },
    extra(p, t, wave, still) {
      p.skirt = [still ? 0 : 3 + wave(t * 2) * 4, wave(t) * (still ? 1 : 6), 0];
      p.halo = [0, 0, wave(t) * 7, 0, wave(t, .3) * .03, 0];
    }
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
