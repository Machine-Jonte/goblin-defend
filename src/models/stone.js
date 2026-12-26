// What is made of stone: golem and colossus.
import { GLOW, biped } from "./kit.js";
import { between, flip, plus } from "./cut.js";
import { TAU, figure } from "./figure.js";
import { crystal, face, horn, line, oval, patch, rock } from "./outfit.js";

const CHEST = [[-.5, .42], [-.43, .60], [-.22, .84], [.04, .98], [.24, 1], [.38, .88], [.47, .62], [.5, .36]];
const cracks = [[[-.03, .19], [.01, .13], [-.015, .08], [.03, .03], [.02, -.02]], [[.01, .13], [.07, .11], [.11, .12]], [[.13, .02], [.10, -.03], [.13, -.07]]];
const FIST = [[-.5, .50], [-.36, .84], [0, 1], [.34, .92], [.5, .60]];
const small = { n: 10, rows: [[-.5, .5], [-.34, .88], [.1, 1], [.38, .82], [.5, .45]], bumps: .04 };

// Boulders for limbs, with the light that holds them together at the joints; `q`: how big.
function boulders(k, { color, light, dark, glow, q = 1, nails }) {
  const by = v => v.map(a => a * q), o = { tip: light };
  return k.both((s, side) => {
    const { arm, fore, hand, leg, shin, foot } = k.b, at = (p, d) => flip(plus(p, d), s);
    k.on("leg" + side).ball(glow, at(shin, [-.006, .010, 0]), by([.085, .075, .085]), { mat: GLOW, detail: 1 });
    rock(k, color, at(leg, [.006, -.045, 0]), by([.225, .185, .245]), { ...o, rot: [0, s * 8, 0] });
    rock(k.on("shin" + side), color, at(shin, [.006, -.068, -.008]), by([.245, .165, .260]), { ...o, rot: [0, s * -6, 0] });
    rock(k.on("foot" + side), dark, at(foot, [.006, -.010, .050]), by([.270, .105, .350]), { n: 16, tip: color, rows: [[-.5, .92], [-.3, 1], [.1, .93], [.36, .74], [.5, .46]], bumps: .04 });
    if (nails != null) for (const x of [-.085, 0, .085]) horn(k, nails, [[x, .042, .190], [x * 1.12, .040, .250], [x * 1.22, .012, .315]].map(p => at([foot[0] + .006, 0, 0], p)), .034);
    k.on("arm" + side).ball(glow, at(fore, [-.016, .016, 0]), by([.098, .085, .098]), { mat: GLOW, detail: 1 });
    rock(k, color, at(arm, [.034, .056, 0]), by([.435, .365, .455]), { ...o, n: 18, bumps: .09, rot: [0, 0, s * -10] });
    const top = k.parts.at(-1);
    for (const path of cracks) line(k, top, dark, path.map(([x, y]) => at(arm, [x * q, y * q, 0])), .0085, { taper: true });
    rock(k, color, at(between(arm, fore, .54), [.016, 0, 0]), by([.205, .205, .215]), { ...o, rot: [0, 0, s * 14] });
    rock(k.on("fore" + side), color, at(between(fore, hand, .46), [.006, 0, 0]), by([.275, .260, .280]), { ...o, top: .84, rot: [-14, 0, 0] });
    k.ball(glow, at(hand, [-.004, .036, -.018]), by([.132, .034, .132]), { mat: GLOW, detail: 1 });
    rock(k, dark, at(hand, [.004, -.050, .010]), by([.320, .180, .300]), { tip: color, rows: FIST });
    for (const z of [-.092, 0, .092]) rock(k, color, at(hand, [.066 * q, -.100 * q, .012 + z * q]), by([.130, .120, .086]), { ...small, tip: light });
    rock(k, color, at(hand, [-.075 * q, -.075 * q, .100 * q]), by([.100, .110, .100]), { ...small, tip: light });
  });
}
// Moss hanging over a stone, with drops along its edge.
function moss(k, at, [w, h, d], rot) {
  const n = 18, ring = (r, y, hang) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, q = 1 + .10 * Math.sin(a * 3 + 1) + .06 * Math.sin(a * 5); return [Math.cos(a) * r * q * w / 2, (y - hang * (i % 3 ? i % 3 === 1 ? .2 : .55 : 1)) * h, Math.sin(a) * r * q * d / 2]; });
  k.skin(0x5d8f2c, [ring(.90, -.45, .5), ring(1, -.15, .6), ring(.90, .22, .12), ring(.55, .46, 0), ring(.18, .55, 0)], { at, rot, tip: 0x93c548 });
}

export function golem() {
  const k = figure({ hips: [0, .36, 0], chest: [0, .5, 0], head: [0, .92, .1], arm: [.4, .86, 0], fore: [.52, .58, .03], hand: [.54, .33, .1], leg: [.155, .36, 0], shin: [.17, .21, .02], foot: [.175, .06, -.01] });
  const color = 0x7d7a74, light = 0xb0aca0, dark = 0x55534f, glow = 0x5ff5e4, pale = 0xd6fffa;
  boulders(k, { color, light, dark, glow });
  k.both((s, side) => moss(k.on("arm" + side), [s * .430, 1.098, -.015], [.390, .125, .400], [0, s * 40, s * -10]));
  rock(k.on("hips"), dark, [0, .385, 0], [.390, .180, .310], { n: 18, tip: color });
  k.ball(glow, [0, .490, 0], [.185, .060, .145], { mat: GLOW, detail: 1 });
  rock(k.on("chest"), color, [0, .755, 0], [.810, .500, .550], { n: 26, rows: CHEST, bumps: .035, tip: light });
  const chest = k.parts.at(-1);
  // Two slabs for a breast, and between them the heart, with cracks of light running from it.
  rock(k, dark, [-.185, .845, .195], [.290, .215, .160], { rot: [-14, -14, 6], tip: light });
  rock(k, color, [.190, .820, .195], [.270, .250, .160], { rot: [-14, 14, -8], tip: light });
  const heart = face(k, chest, 0, .725, 0), hex = (r, z) => [plus(heart, [0, 0, z]), r];
  for (const [c, o, rows] of [[dark, {}, [hex(.108, -.03), hex(.112, .022), hex(.092, .042)]], [glow, { mat: GLOW }, [hex(.078, .030), hex(.078, .044), hex(.070, .050)]], [0xb8fff6, { mat: GLOW, edge: 20 }, [hex(.060, .040), hex(.056, .064), hex(.028, .078)]]])
    k.limb(c, rows.map(r => r[0]), rows.map(r => r[1]), { n: 6, ref: [0, 1, 0], turn: 0, edge: 40, ...o });
  for (const [path, r] of [[[[.07, .645], [.115, .610], [.135, .570], [.190, .555]], .013], [[[-.07, .645], [-.130, .625], [-.165, .580], [-.225, .575]], .013], [[[0, .625], [.015, .590], [-.010, .555]], .011]]) line(k, chest, glow, path, r, { mat: GLOW, taper: true });
  for (const [i, path] of [[-2, [[-.070, .800], [-.130, .840], [-.150, .885], [-.215, .915]]], [-1, [[.075, .790], [.130, .815], [.165, .870], [.150, .920]]]]) line(k, k.parts[k.parts.indexOf(chest) + (i === -2 ? 1 : 2)], glow, path, .013, { mat: GLOW, taper: true });
  moss(k, [.150, .985, -.070], [.330, .080, .280], [0, 30, -8]);
  moss(k, [-.210, .970, -.085], [.250, .080, .240], [0, 100, 10]);
  for (const [x, z, h, r] of [[0, -.17, .40, .070], [-.14, -.15, .29, .056], [.13, -.17, .27, .056], [-.24, -.08, .17, .042], [.05, -.25, .22, .046]]) crystal(k, glow, [x, .93, z], [x * 1.7, .93 + h, z - h * .45], r, { tip: pale });
  rock(k.on("head"), dark, [0, .965, .195], [.275, .115, .225], { tip: color });
  rock(k, color, [0, 1.075, .130], [.320, .260, .300], { n: 18, top: .86, tip: light, bumps: .04 });
  const skull = k.parts.at(-1);
  patch(k, skull, 0x20282a, [[-.128, 1.080], [-.118, 1.040], [-.050, 1.028], [.050, 1.028], [.118, 1.040], [.128, 1.080], [.060, 1.100], [-.060, 1.100]], .006);
  k.both(s => patch(k, skull, glow, [[.022, 1.046], [.060, 1.044], [.100, 1.052], [.108, 1.074], [.070, 1.084], [.026, 1.068]].map(p => flip([...p, 0], s)), .012, { mat: GLOW }));
  rock(k, light, [0, 1.132, .220], [.335, .080, .170], { rot: [14, 0, 0] });
  k.gem(glow, [0, 1.195, .150], .042, .080);
  return k.creature("gd2-golem", 1.3, biped({
    speed: 1.05 / 1.5, step: .34, duty: .66, lift: .09, bob: .03, sway: .055, lean: 6, twist: 7, roll: 7, swing: 15, heavy: 1.35, death: "front", idle: 3.2, look: 8, nod: 2,
    arms: { both: { arm: [0, 0, 4], fore: [-8, 0, 0] } }
  }));
}

export function colossus() {
  const k = figure({ hips: [0, .36, 0], chest: [0, .5, 0], head: [0, .9, .16], arm: [.42, .86, 0], fore: [.56, .58, .03], hand: [.57, .3, .11], leg: [.17, .36, 0], shin: [.19, .21, .02], foot: [.195, .06, -.01] });
  const color = 0x4a3a3e, light = 0x7d6660, dark = 0x2b2028, lava = 0xff5312, hot = 0xffa030, bone = 0xa08e86, white = 0xffe08a;
  boulders(k, { color, light, dark, glow: lava, q: 1.17, nails: bone });
  k.both((s, side) => {
    // Slabs of cooled crust on the shoulders with the fire showing between them.
    k.on("arm" + side).ball(lava, [s * .470, 1.140, 0], [.185, .062, .195], { mat: GLOW, detail: 1, rot: [0, 0, s * -18] });
    for (const z of [-.138, .138]) rock(k, dark, [s * .480, 1.150, z], [.340, .110, .165], { rot: [z * 60, 0, s * -18], tip: light });
    horn(k, bone, [[s * .500, 1.120, -.100], [s * .590, 1.200, -.120], [s * .645, 1.260, -.140], [s * .665, 1.350, -.160]], .066, 0x3a2c30);
    horn(k, bone, [[s * .555, 1.110, .090], [s * .645, 1.155, .105], [s * .700, 1.195, .115], [s * .715, 1.265, .120]], .052, 0x3a2c30);
    k.on("fore" + side).limb(hot, [[s * .690, .540, .010], [s * .715, .480, .050], [s * .712, .430, .100], [s * .690, .390, .140]], [.006, .017, .017, .006], { n: 6, soft: 1, mat: GLOW });
  });
  rock(k.on("hips"), dark, [0, .385, 0], [.450, .205, .350], { n: 18, tip: color });
  k.ball(lava, [0, .505, 0], [.225, .066, .175], { mat: GLOW, detail: 1 });
  rock(k.on("chest"), color, [0, .765, 0], [.890, .520, .610], { n: 26, rows: CHEST, bumps: .035, tip: light });
  const chest = k.parts.at(-1);
  patch(k, chest, lava, oval(0, .765, .235, .155, 0, 18), .012, { mat: GLOW });
  for (const [x, y, w, h, r] of [[-.165, .870, .300, .180, 8], [.165, .865, .300, .170, -10], [-.140, .690, .245, .135, -8], [.145, .685, .255, .125, 9]]) rock(k, dark, [x, y, face(k, chest, x, y, -.01)[2]], [w, h, .150], { rot: [y > .8 ? -16 : 8, x * 90, r], tip: light });
  const heart = plus(face(k, chest, 0, .775, 0), [0, 0, .02]), at = z => plus(heart, [0, 0, z]);
  k.limb(hot, [at(-.02), at(.030), at(.044)], [.088, .088, .074], { n: 6, mat: GLOW, ref: [0, 1, 0], turn: 0, edge: 40 }).limb(white, [at(.03), at(.062), at(.080)], [.070, .064, .030], { n: 6, mat: GLOW, ref: [0, 1, 0], turn: 0, edge: 20 });
  // A volcano's mouth between the shoulders, running over.
  const n = 16, rim = (y, x, z, rough) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, q = 1 + rough * Math.sin(a * 4 + y * 9); return [Math.sin(a) * x * q, y + rough * .14 * Math.sin(a * 3), -.12 + Math.cos(a) * z * q]; });
  k.skin((c, m) => c[1] > 1.10 && m[1] > -.2 ? light : color, [rim(.90, .330, .250, .01), rim(.98, .235, .190, .05), rim(1.06, .195, .165, .05), rim(1.12, .170, .145, .05), rim(1.135, .140, .120, .05), rim(1.10, .110, .092, .05)], { ends: [false, true] });
  k.ball(hot, [0, 1.110, -.120], [.125, .026, .105], { mat: GLOW, detail: 1 });
  for (const [x, z, h] of [[.03, -.11, .20], [-.065, -.14, .13], [.075, -.16, .12]]) k.limb(lava, [[x, 1.10, z], [x * 1.1, 1.10 + h * .35, z - .005], [x * 1.5, 1.10 + h * .7, z - .025], [x * 1.3, 1.10 + h * 1.15, z - .06]], [.038, .050, .030, 0], { n: 8, soft: 1, mat: GLOW, tip: white });
  k.both(s => k.limb(hot, [[s * .105, 1.125, -.055], [s * .160, 1.110, -.030], [s * .200, 1.035, .010], [s * .235, 1.005, .075]], [.016, .026, .024, .008], { n: 7, soft: 1, mat: GLOW }));
  rock(k.on("head"), dark, [0, .912, .262], [.320, .125, .260], { n: 16, tip: color });
  k.ball(hot, [0, .968, .285], [.128, .024, .098], { mat: GLOW, detail: 1 });
  for (const x of [-.090, -.032, .032, .090]) horn(k, bone, [[x, .940, .366 - x * x * 5], [x, .965, .382 - x * x * 5], [x, 1.004, .380 - x * x * 5]], .024);
  rock(k, color, [0, 1.055, .200], [.340, .230, .310], { n: 18, top: .84, tip: light, bumps: .04 });
  const skull = k.parts.at(-1);
  patch(k, skull, 0x1a0d10, [[-.138, 1.072], [-.128, 1.020], [-.050, 1.008], [.050, 1.008], [.128, 1.020], [.138, 1.072], [.060, 1.085], [-.060, 1.085]], .006);
  k.both(s => {
    patch(k, skull, 0xffd05a, [[.024, 1.026], [.064, 1.022], [.108, 1.032], [.120, 1.064], [.078, 1.066], [.028, 1.046]].map(p => flip([...p, 0], s)), .012, { mat: GLOW });
    k.limb(bone, [[.120, 1.110, .170], [.215, 1.180, .150], [.310, 1.180, .160], [.365, 1.105, .210], [.350, 1.015, .300], [.300, .985, .375], [.255, 1.010, .430]].map(p => flip(p, s)), [.074, .076, .072, .062, .048, .030, 0], { n: 10, soft: 1, tip: 0xd9c7b6 });
  });
  rock(k, dark, [0, 1.118, .295], [.350, .085, .180], { rot: [16, 0, 0], tip: light });
  k.limb(hot, [[0, 1.140, .370], [0, 1.168, .300], [.010, 1.178, .220], [-.005, 1.172, .130]], [.004, .016, .018, .006], { n: 6, soft: 1, mat: GLOW });
  return k.creature("gd2-colossus", 1.32, biped({
    speed: 1.5 / 1.8, step: .36, duty: .66, lift: .09, bob: .035, sway: .05, lean: 7, twist: 8, roll: 7, swing: 15, heavy: 1.45, death: "front", idle: 3.4, look: 8, nod: 2,
    arms: { both: { arm: [0, 0, 3], fore: [-8, 0, 0] } }
  }));
}
