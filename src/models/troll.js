// The troll: long arms, a nose that hangs over its jaw and a back like a forest floor.
import { biped, GLOW } from "./kit.js";
import { flip, levels, plus } from "./cut.js";
import { band, brow, ear, eye, figure, fold, fingers, flesh, foot, mirrored, palm, TOOTH } from "./figure.js";
import { shingles, leaf, branch, trophy, PLANKS, BARK, HEARTWOOD, ROPE, LICHEN, IVORY } from "./parts.js";

const RAD = Math.PI / 180, SKIN = 0x547c33, LIGHT = 0x93b854, SHADE = 0x35571f, MOSS = 0x3f6b22, MOSSTIP = 0x79a83a, HIDE = 0x6e452a, UMBER = 0x3c2616, HORN = 0xb39a6c, PALE = 0xf6ecd0, STONE = 0x8b9088;
const JOINTS = { hips: [0, .34, -.02], chest: [0, .5, -.02], head: [0, .8, .16], arm: [.335, .800, -.01], fore: [.465, .575, .02], hand: [.475, .410, .080], leg: [.155, .34, -.02], shin: [.175, .2, .03], foot: [.18, .085, -.03] };
const TORSO = mirrored([
  [.300, [[0, .165], [.11, .150], [.195, .085], [.220, -.01], [.195, -.10], [.11, -.165], [0, -.175]]],
  [.400, [[0, .258], [.14, .226], [.250, .130], [.275, 0], [.245, -.13], [.140, -.205], [0, -.220]]],
  [.500, [[0, .302], [.16, .262], [.285, .145], [.315, 0], [.280, -.15], [.160, -.235], [0, -.250]]],
  [.590, [[0, .278], [.16, .246], [.300, .142], [.335, -.01], [.300, -.165], [.170, -.255], [0, -.270]]],
  [.645, [[0, .244], [.16, .258], [.310, .156], [.348, -.01], [.315, -.17], [.180, -.265], [0, -.275]]],
  [.735, [[0, .234], [.16, .264], [.315, .158], [.358, -.02], [.325, -.175], [.185, -.270], [0, -.275]]],
  [.830, [[0, .200], [.13, .212], [.265, .120], [.320, -.03], [.285, -.165], [.160, -.250], [0, -.255]]],
  [.915, [[0, .150], [.08, .140], [.160, .080], [.200, -.03], [.175, -.13], [.100, -.195], [0, -.200]]],
  [.970, [[0, .130], [.05, .120], [.100, .070], [.120, 0], [.100, -.08], [.060, -.130], [0, -.140]]]
], 24);
const SKULL = mirrored([
  [.770, [[0, .320], [.06, .300], [.120, .240], [.145, .150], [.130, .07], [.070, .010], [0, -.005]]],
  [.815, [[0, .438], [.10, .412], [.172, .300], [.192, .180], [.175, .06], [.105, -.020], [0, -.040]]],
  [.865, [[0, .452], [.112, .422], [.190, .315], [.210, .180], [.195, .05], [.120, -.030], [0, -.050]]],
  [.905, [[0, .405], [.10, .384], [.186, .292], [.214, .170], [.200, .04], [.125, -.040], [0, -.060]]],
  [.965, [[0, .374], [.06, .344], [.156, .276], [.212, .165], [.200, .04], [.125, -.045], [0, -.065]]],
  [1.02, [[0, .402], [.085, .386], [.174, .295], [.208, .165], [.195, .04], [.120, -.040], [0, -.060]]],
  [1.09, [[0, .345], [.075, .330], [.145, .255], [.170, .155], [.160, .05], [.100, -.020], [0, -.035]]],
  [1.145, [[0, .250], [.05, .240], [.090, .200], [.100, .140], [.090, .08], [.055, .040], [0, .030]]]
], 26);
// A mound of moss, pale on top, a little uneven.
const mound = (k, at, [x, y, z]) => k.skin((c, n) => n[1] > .62 ? MOSSTIP : MOSS, [[[0, -y, 0]], ...[-.80, -.35, .15, .55, .86].map((h, i) => Array.from({ length: 12 }, (_, j) => { const a = j / 12 * Math.PI * 2, r = Math.sqrt(1 - h * h) * (1 + .05 * Math.sin(a * 3 + i + at[0] * 40)); return [Math.cos(a) * r * x, h * y, Math.sin(a) * r * z]; })), [[0, y, 0]]], { at });

export function troll() {
  const k = figure(JOINTS), { arm, fore, hand, leg, shin, foot: ankle } = JOINTS, open = palm(fore, hand, 1.95);
  k.on("hips", "chest", .16).skin((c, n) => n[2] > .66 && c[1] > .36 && c[1] < .64 ? 0xb4cc70 : n[2] > .80 && c[1] > .64 ? LIGHT : SKIN, levels(TORSO, [0, .6, 1.2, 1.8, 2.4, 3, 3.7, 4.3, 5, 5.6, 6.2, 7, 7.5, 8]));
  k.both((s, side) => {
    // Under logs, limbs need fewer corners.
    for (const [worn, o] of [[[0, 3], { n: 12, soft: 1 }], [4, { n: 9 }]]) k.gear("armor", worn, () => {
      flesh(k.on("chest", "arm" + side, "fore" + side, .12), SKIN, [arm, fore, hand], [[-.42, .115], [-.16, .158], [.14, .168], [.50, .142], [.84, .116], [1.05, .112], [1.42, .136], [1.80, .118], [2.0, .090]], s, o);
      flesh(k.on("hips", "leg" + side, "shin" + side, .1), SKIN, [leg, shin, ankle], [[-.25, .120], [.10, .136], [.55, .126], [1, .108], [1.40, .118], [2, .086]], s, o);
    });
    flesh(k.on("fore" + side), UMBER, [fore, hand], [[1.66, .118], [1.68, .142], [1.90, .132], [1.92, .100]].map(([t, r]) => [t - 1, r]), s, { n: 14 });
    fingers(k, s, open, SKIN, s > 0, IVORY);
    foot(k.on("foot" + side), s, ankle, SKIN, IVORY, [1.95, 1.12, 1.55]);
    k.gear("armor", [0, 0], () => mound(k.on("arm" + side), [s * .365, .925, -.03], [.165, .085, .150]));
  });
  // A back like a forest floor.
  for (const [x, y, z, r] of [[-.12, .905, -.15, .17], [.13, .885, -.16, .15], [0, .76, -.255, .17], [-.24, .74, -.16, .12], [.25, .72, -.18, .13]]) mound(k.on("chest"), [x, y, z], [r, r * .72, r]);
  skirt(k), head(k), regrowth(k), armour(k), club(k, open);
  // Health: a necklace of teeth, a studded club, skulls it has taken.
  k.gear("health", 3, () => { for (const a of [-56, -28, 0, 28, 56]) { const x = Math.sin(a * RAD), z = Math.cos(a * RAD); k.on("chest").spike(IVORY, [x * .30, .825, z * .22], [x * .38, .68, z * .33], .046, { n: 5 }); } });
  k.gear("health", 9, () => k.on("hips").both(s => trophy(k, [s * .255, .34, .175], .1, s * 36)));
  return k.creature("gd2-troll", 1.3, biped({
    speed: 1.1 / 1.45, step: .38, duty: .64, lift: .1, bob: .035, sway: .05, lean: 10, twist: 9, roll: 7, swing: 17, heavy: 1.25, death: "front", idle: 2.8, look: 10,
    arms: { both: { arm: [2, 0, 6], fore: [-10, 0, 0] } }
  }));
}
function skirt(k) {
  const n = 20, ring = (y, x, z) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, w = i % 2 ? .96 : 1.04; return [Math.sin(a) * x * w, typeof y === "function" ? y(i) : y, Math.cos(a) * z * w - .005]; }), hem = i => (i % 2 ? .170 : .235) + i % 3 * .012;
  k.on("hips").skin((c, m, i) => i % 5 === 2 ? 0x85552f : HIDE, [ring(.425, .275, .245), ring(.330, .316, .290), ring(hem, .340, .322), ring(i => hem(i) + .006, .320, .302), ring(.400, .255, .225)], { wrap: true });
  band(k, UMBER, [0, .418, .008], .276, .034, 22, 6, { deep: .93 });
  trophy(k, [0, .405, .285], .074);
}
// A boulder on a trunk, mossy on top, held by a rope.
function club(k, open) {
  const at = y => flip(plus(open(.092, 0, .034), open.across, y), -1), side = flip(open.reach, -1), tied = (y, r) => k.limb(ROPE, [-.036, -.026, .026, .036].map(d => at(y + d)), [r - .03, r + .012, r + .012, r - .03], { n: 16, ref: side });
  k.on("foreR").limb((c, m, i) => i % 3 ? 0x7a4c2b : 0x5d3820, [-.24, -.05, .14, .34].map(at), [.036, .044, .042, .056], { n: 6, ref: side });
  k.limb((c, n) => n[1] > .62 && c[2] % .1 > .055 ? 0x7c9a4e : STONE, [.25, .28, .34, .42, .50, .58, .65, .69].map(at), [.080, .125, .160, .178, .178, .162, .118, .040], { n: 16, ref: side });
  tied(.36, .165);
  k.gear("health", 6, () => {
    tied(.49, .176), tied(.61, .148);
    const across = flip(open.out, -1);
    for (const [a, y] of [[0, .43], [1.6, .55], [3.1, .43], [4.7, .43], [.8, .55], [3.9, .55]]) { const d = side.map((v, i) => v * Math.sin(a) + across[i] * Math.cos(a)); k.spike(IVORY, plus(at(y), d, .14), plus(at(y + .02), d, .275), .038, { n: 4 }); }
  });
}
function head(k) {
  const skull = k.on("head").skin((c, n) => c[1] < .895 && n[2] > .30 ? LIGHT : SKIN, [[[0, .745, .17]], ...SKULL, [[0, 1.165, .14]]], { soft: 1 }).parts.at(-1);
  const face = (x, y, lift) => plus(k.meet(skull, [x, y, .8], [0, 0, -1]), [0, 0, lift]);
  k.limb((c, n) => n[1] > .1 || c[2] > .50 ? 0x9dbd58 : 0x6f9340, [[0, 1.022, .350], [0, .990, .435], [0, .932, .496], [0, .868, .508], [0, .826, .476]], [[.032, .032], [.046, .040], [.066, .050], [.060, .042], .020], { n: 11, soft: 1 });
  k.both(s => k.limb(0x6f9340, [[s * .044, .890, .390], [s * .064, .895, .440], [s * .054, .886, .480]], [.028, .034, 0], { n: 6, soft: 1 }));
  const lip = u => .872 - .016 * u * u, steps = [-1, -.6, -.2, .2, .6, 1];
  k.add(0x2a1310, [...steps.map(u => face(u * .122, lip(u) + .011, .006)), ...steps.map(u => face(u * .122, lip(u) - .011, .006))], steps.slice(1).map((_, i) => [i, i + 1, i + 7, i + 6]), { open: true, back: true, jitter: 0 });
  k.both(s => {
    k.limb(TOOTH, [[s * .104, .822, .366], [s * .110, .838, .378], [s * .134, .884, .424], [s * .170, .950, .420], [s * .186, 1.020, .380]], [.022, .038, .038, .026, 0], { n: 7, soft: 1 });
    eye(k, s, [.108, .972, .318], [.50, .04, 1], 1.22, 0xffc233);
    brow(k, s, SHADE, [[.010, .392, 1.006, .014, .020], [.044, .390, 1.012, .021, .028], [.096, .362, 1.030, .025, .032], [.150, .306, 1.050, .022, .026], [.200, .215, 1.070, .009, .008]]);
    fold(k, s, SHADE, [[.066, .940, .362], [.100, .930, .354], [.144, .940, .322], [.180, .962, .276]], .011);
    ear(k, s, [[[.190, .950, .140], [0, 1, -.25], .038, .016], [[.250, .955, .118], [-.02, 1, -.5], .066, .021], [[.318, .958, .086], [.06, 1, -.7], .058, .019], [[.378, .950, .050], [.16, 1, -.8], .032, .012]], [.440, .928, .005], SKIN, 0x9c7a3c);
  });
  k.gear("armor", [0, 2], () => mound(k, [0, 1.100, .150], [.158, .066, .146]));
}
// Regrowth: more and bigger grows on it, until it glows.
function regrowth(k) {
  const mushroom = ([x, y, z, r], cap, tip, mat) => {
    k.on("chest").limb(0xf1e4c6, [[x, y - .1, z], [x, y + .02, z]], [r * .34, r * .26], { n: 5 });
    k.loft((c, n, i) => i > 7 && i % 5 === 1 ? 0xfff3dc : n[1] > .5 ? tip : cap, [[y - .005, r], [y + r * .45, r * .86], [y + r * .82, r * .4], [y + r * .9, r * .06]], { n: 8, at: [x, 0, z], mat });
  };
  k.gear("regrowth", 1, () => { for (const m of [[-.14, 1.01, -.16, .13], [.16, .98, -.15, .095]]) mushroom(m, 0xd1302a, 0xf4583e); });
  k.gear("regrowth", 2, () => { for (const m of [[.02, .96, -.29, .14], [-.28, .87, -.15, .09], [-.02, 1.03, -.08, .065]]) mushroom(m, 0xe08a2a, 0xffc25e); });
  k.gear("regrowth", 3, () => { for (const m of [[.28, .86, -.21, .11], [-.17, .87, -.35, .11], [.17, .81, -.37, .09]]) mushroom(m, 0x6dff7a, 0xc8ff9e, GLOW); });
}
// Armour: bark on the shoulders, logs lashed over the chest, a tree stump for a helmet,
// hollow logs on the limbs, and then it all grows branches and thorns.
function armour(k) {
  const { fore, hand, shin, foot: ankle } = JOINTS;
  k.gear("armor", 1, () => k.both((s, side) => {
    shingles(k.on("arm" + side), [s * .355, .795, -.01], .184, [.17, .055, .38], [s * -14, s * 28, s * 68, s * 108]);
    for (const z of [-.12, .10]) k.limb(ROPE, [-20, 28, 68, 112].map(a => [s * (.355 + Math.sin(a * RAD) * .219), .795 + Math.cos(a * RAD) * .219, z]), .021, { n: 4 });
    for (const [x, y, z, r] of [[.44, 1.00, -.11, .09], [.53, .935, .06, .065]]) k.ball(MOSS, [s * x, y, z], [r, r * .5, r], { tip: LICHEN, detail: 0 });
  }));
  k.gear("armor", 2, () => {
    const n = 12, ring = (y, w, d, z) => Array.from({ length: n }, (_, i) => { const a = (i + .5) / n * Math.PI * 2; return [Math.sin(a) * w, y, z + Math.cos(a) * d]; });
    [[.435, .575, .355, .318, .012], [.570, .705, .398, .330, -.004], [.700, .835, .382, .300, -.022]].forEach(([low, high, w, d, z], i) =>
      k.on("chest").skin((c, m) => m[1] > .35 ? PLANKS[i][1] : PLANKS[i][0], [ring(low, w * .86, d * .86, z), ring(low + .030, w, d, z), ring(high - .030, w, d, z), ring(high, w * .86, d * .86, z)], { jitter: .06 }));
    k.both(s => k.limb(ROPE, [[s * .14, .86, .215], [s * .16, .790, .300], [s * .165, .650, .338], [s * .15, .500, .338], [s * .13, .430, .275]], .021, { n: 4 }));
  });
  k.gear("armor", 3, () => {
    k.on("head").loft((c, n, i) => i % 3 ? BARK : 0x8d683d, [[1.025, .238, .240, 0, .165], [1.09, .220, .220, 0, .165], [1.22, .205, .205, 0, .16]], { n: 10, jitter: .08 });
    [[HEARTWOOD, .180], [0x9c7440, .128], [HEARTWOOD, .096], [0x9c7440, .045]].forEach(([color, r], i) => k.loft(color, [[1.215, r], [1.228 + i * .006, r]], { n: 10, at: [0, 0, .16] }));
    for (const a of [30, 100, 170, 245, 320]) k.limb(BARK, [[Math.sin(a * RAD) * .2, 1.09, .165 + Math.cos(a * RAD) * .2], [Math.sin(a * RAD) * .29, 1.015, .165 + Math.cos(a * RAD) * .29]], [.052, .018], { n: 5 });
    k.both(s => branch(k, [s * .17, 1.14, .15], [s * .4, 1.32, .16], .048, .15, { bare: s < 0, tip: 0x8d683d }));
  });
  k.gear("armor", 4, () => {
    const log = (c, n, i) => i % 3 ? BARK : 0x8d683d;
    k.both((s, side) => {
      flesh(k.on("fore" + side), log, [fore, hand], [[.08, .120], [.10, .172], [.94, .160], [.96, .110]], s, { n: 9 });
      for (const t of [.26, .70]) flesh(k, ROPE, [fore, hand], [[t - .02, .150], [t, .186], [t + .14, .183], [t + .16, .148]], s, { n: 9 });
      flesh(k.on("shin" + side), log, [shin, ankle], [[-.06, .110], [-.04, .146], [.78, .150], [.80, .110]], s, { n: 9 });
      flesh(k, ROPE, [shin, ankle], [[.30, .136], [.32, .164], [.52, .166], [.54, .138]], s, { n: 9 });
    });
  });
  k.gear("armor", 5, () => {
    k.both((s, side) => {
      k.on("arm" + side);
      branch(k, [s * .42, .98, -.10], [s * .62, 1.26, -.14], .052, .18, { tip: 0x8d683d });
      for (const [z, h] of [[.03, .24], [.15, .19]]) k.limb((c, m, i) => i >= 14 ? PALE : i % 14 < 7 ? 0x8a6a44 : HORN, [[s * .44, .96, z], [s * .57, 1.03, z], [s * .60, 1.08, z + .01], [s * .63, 1.03 + h, z + .02]], [.060, .050, .043, 0], { n: 7 });
      for (const a of [30, 90, 150]) { const x = Math.sin(a * RAD), z = Math.cos(a * RAD); k.on("fore" + side).spike(IVORY, [s * (.47 + x * .14), .490 + z * .04, .050 + z * .13], [s * (.47 + x * .28), .510 + z * .08, .050 + z * .26], .042, { n: 5 }); }
    });
    k.on("head"); for (const [x, z, turn, size] of [[-.03, .15, 200, .2], [.03, .17, 60, .22], [0, .13, 310, .18]]) leaf(k, [x, 1.23, z], [40, turn, 0], size);
    k.limb(0x6f8f35, [[0, 1.22, .16], [.02, 1.38, .15]], [.02, .012], { n: 4 });
  });
}
