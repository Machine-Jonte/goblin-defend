// The units players send, as solids: what sculpt.py starts from, and all their gear.
import { GLOW } from "../../../src/models/kit.js";
import { body, legs, arms, eyes, sword, shaft, held, bone, wing, mix, shingles, staves, leaf, feather, blade, rope, ear, goblinHead, FERN, OAK, branch, PLANKS, BARK, HEARTWOOD, ROPE, MOSS, LICHEN, IVORY, trophy, horn, add, turned } from "../../../src/models/parts.js";

// Gear of the sendable units is wood, hide, rope, bone and moss; no METAL but on the old ones.

const RAD45 = Math.PI / 4, RAD = Math.PI / 180;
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
  return k.creature("gd2-goblin", 1.3);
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
  return k.creature("gd2-orc", 1.3);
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
  return k.creature("gd2-shaman", 1.3);
}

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
  return k.creature("gd2-troll", 1.3);
}
