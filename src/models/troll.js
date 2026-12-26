// The troll: a hill of a back on arms that reach the ground. It walks on its knuckles, its
// legs are short, and its small head hangs low between the shoulders with the jaw in front.
import { biped, GLOW, METAL } from "./kit.js";
import { flip, hoops, minus, mould, plus, unit } from "./cut.js";
import { band, ear, eye, figure, fitted, flesh, foot, mirrored, TAU, TOOTH } from "./figure.js";
import { shingles, leaf, branch, trophy, PLANKS, BARK, HEARTWOOD, ROPE, LICHEN, IVORY, MOSS } from "./parts.js";
import { Vector3 } from "../vendor/three/three.module.js";

const RAD = Math.PI / 180;
const SKIN = 0x758c48, BACK = 0x839a50, LIGHT = 0xa2b06c, PALE = 0xb4bb84, FUR = 0x54402e, TIPS = 0x8a6d4c, CLOTH = 0x6b5340, WORN = 0x7f6650, CORD = 0x3d2c1e, HAIR = 0x3a2a20, STRAND = 0x5a4231, IRON = 0x77736c, LEATHER = 0x5e3324, NAIL = 0xa39a6a, HORN = 0xb39a6c, STONE = 0x8b9088;
const JOINTS = { hips: [0, .40, -.15], chest: [0, .56, -.09], head: [0, .95, .15], arm: [.390, .900, .015], fore: [.510, .680, -.065], hand: [.495, .230, .075], leg: [.125, .36, -.15], shin: [.155, .215, -.105], foot: [.155, .085, -.145] };
const both = make => [1, -1].map(make);

const TORSO = mould([[.37, -.15], [.41, -.14], [.455, -.12], [.50, -.10], [.55, -.08], [.60, -.06], [.64, -.045], [.68, -.035], [.73, -.02], [.79, -.01], [.85, -.01], [.92, -.015], [.99, -.025], [1.05, -.035], [1.10, -.045], [1.14, -.05], [1.165, -.05]].map(([y, z]) => [0, y, z]), 28, [
  [[0, .42, -.14], [.215, .13, .165]],
  [[0, .560, -.035], [.300, .165, .245]],
  [[0, .80, -.05], [.305, .240, .230]],
  ...both(s => [[s * .130, .765, .115], [.155, .120, .120]]),
  [[0, .97, -.07], [.270, .235, .235]],
  ...both(s => [[s * .10, 1.02, -.05], [s * .36, .93, 0], .150, .130])
], { melt: .045 });
const ARM = mould([[.31, .985, .015], [.340, .960, .013], [.380, .915, .010], [.420, .865, 0], [.450, .815, -.015], [.478, .765, -.032], [.498, .715, -.050], [.508, .665, -.052], [.510, .605, -.038], [.508, .535, -.018], [.505, .455, .006], [.502, .375, .030], [.498, .295, .056], [.495, .22, .078], [.495, .15, .090], [.495, .09, .095], [.495, .045, .095]], 18, [
  [[.405, .890, .010], [.180, .190, .190]],
  [[.430, .85, .03], [.500, .70, -.01], .122, .112],
  [[.555, .690, -.135], [.070, .095, .070]],
  [[.515, .545, -.020], [.150, .150, .155]],
  [[.51, .66, -.05], [.495, .24, .070], .108, .112],
  [[.495, .22, .080], [.495, .115, .095], .134, .122]
], { melt: .04 });
const SKULL = mould([[.84, .30], [.88, .315], [.92, .32], [.96, .315], [1.00, .31], [1.04, .30], [1.075, .285], [1.10, .27]].map(([y, z]) => [0, y, z]), 20, [
  [[0, 1.00, .285], [.132, .118, .140]],
  [[0, .90, .28], [0, .92, .05], .130, .20],
  ...both(s => [[s * .085, .925, .355], [.060, .055, .060]]),
  [[0, .905, .370], [.095, .070, .085]]
], { melt: .05 });
// The jaw: a trough wider than the skull, open on top.
const JAW = mirrored([
  [.785, [[0, .455], [.055, .445], [.095, .400], [.105, .340], [.095, .270], [.050, .220], [0, .205]]],
  [.815, [[0, .518], [.080, .505], [.140, .450], [.153, .360], [.138, .260], [.075, .185], [0, .165]]],
  [.860, [[0, .542], [.100, .528], [.164, .470], [.176, .365], [.158, .250], [.085, .170], [0, .150]]],
  [.905, [[0, .542], [.108, .528], [.168, .472], [.178, .365], [.158, .250], [.085, .170], [0, .150]]],
  [.925, [[0, .532], [.104, .518], [.160, .466], [.170, .365], [.150, .255], [.080, .180], [0, .160]]],
  [.922, [[0, .510], [.092, .496], [.140, .452], [.150, .365], [.132, .265], [.070, .200], [0, .180]]],
  [.885, [[0, .495], [.084, .482], [.130, .444], [.140, .365], [.122, .270], [.065, .210], [0, .190]]]
], 24);

export function troll(o = {}) {
  const k = figure(JOINTS), { hand, leg, shin, foot: ankle } = JOINTS;
  k.both((s, side) => k.joint("hand" + side, "fore" + side, flip(hand, s)));
  const body = k.on("hips", "chest", .16).skin((c, n) => n[2] > .45 && c[1] < .70 ? LIGHT : n[1] > .7 ? BACK : SKIN, TORSO).parts.at(-1);
  k.both((s, side) => {
    k.on("chest", "arm" + side, "fore" + side, "hand" + side, .12).skin((c, n) => c[1] < .56 && n[2] > -.3 ? LIGHT : n[1] > .7 ? BACK : SKIN, ARM.map(r => r.map(p => flip(p, s))));
    fist(k, s, side);
    flesh(k.on("hips", "leg" + side, "shin" + side, .08), SKIN, [leg, shin, ankle], [[-.35, .085], [.10, .110], [.60, .096], [1, .082], [1.35, .080], [2, .062]], s, { n: 10, soft: 1 });
    foot(k.on("foot" + side), s, ankle, SKIN, NAIL, [1.50, 1.0, 1.30]);
  });
  head(k), bands(k), armour(k), regrowth(k, body);
  if (o.plain) loincloth(k); else fur(k), club(k);
  if (!o.plain && !o.bald) hair(k);
  // Health: a necklace of teeth, a studded club, skulls it has taken.
  k.gear("health", 3, () => { for (const x of [-.24, -.16, -.08, .08, .16, .24]) { const top = k.meet(body, [x, .80 + x * x, 1], [0, 0, -1]); k.on("chest").spike(IVORY, plus(top, [0, .02, -.02]), plus(top, [0, -.115, .035]), .034, { n: 5 }); } });
  k.gear("health", 9, () => k.on("hips").both(s => trophy(k, [s * .185, .360, .085], .085, s * 30)));
  const moves = { step: .30, duty: .64, lift: .06, arms: { duty: .68, lift: .10, lead: .62 } };
  return k.creature("gd2-troll", 1.3, rig => biped({
    ...moves, speed: 1.1 / 1.45, bob: .018, sway: .035, lean: 0, twist: 5, roll: 5, crouch: .03, nod: 3, heavy: 1.25, death: "front", idle: 2.8, look: 0, arms: {},
    extra: (p, t, wave, still) => knuckles(rig, p, t, still, moves)
  })(rig));
}
// Walks the fists over the ground at the pace of the feet, each a little ahead of the far foot.
function knuckles(rig, p, t, still, { step, duty, arms }) {
  for (const [s, side] of [[1, "L"], [-1, "R"]]) {
    const at = (t + arms.lead + (s > 0 ? 0 : .5)) % 1, long = step * arms.duty / duty, down = still || at < arms.duty, u = down ? at / arms.duty : (at - arms.duty) / (1 - arms.duty);
    const z = still ? s * .025 : (down ? .5 - u : -.5 + u * u * (3 - 2 * u)) * long, y = down ? 0 : Math.sin(Math.PI * u) * arms.lift;
    rig.plant(p, side, rig.at("hand" + side).clone().add(new Vector3(0, y, z).multiplyScalar(rig.scale)), down ? 0 : Math.sin(Math.PI * u) * (s > 0 ? 24 : -8));
  }
}
// Four knuckles on the ground with the fingers curled in under them, and a thumb.
function fist(k, s, side) {
  const { hand } = JOINTS, at = ([x, y, z]) => flip([hand[0] + x, y, z + .015], s);
  k.on("hand" + side);
  for (const [i, x] of [-.099, -.033, .033, .099].entries()) {
    const back = i % 3 ? 0 : -.012;
    k.limb(LIGHT, [[x * .86, .215, .140 + back], [x * .98, .130, .182 + back], [x, .058, .182 + back], [x, .038, .105 + back], [x * .95, .070, .040]].map(at), [.026, .041, .044, .038, .026], { n: 8, ref: [1, 0, 0] });
  }
  k.limb(SKIN, [[-.085, .200, .040], [-.135, .130, .085], [-.128, .060, .125], [-.115, .035, .160]].map(at), [.036, .042, .036, .020], { n: 7, soft: 1, ref: [0, 0, 1] });
}
function head(k) {
  k.on("chest", "head", .14).skin((c, n) => n[1] > .6 ? BACK : SKIN, SKULL);
  k.on("head").skin((c, n) => c[1] > .89 && n[1] < .3 && Math.hypot(c[0], c[2] - .35) < .155 ? 0x35150f : c[1] < .85 ? PALE : LIGHT, [[[0, .770, .33]], ...JAW], { edge: 100 });
  // Nose, brows and eyes sit close together above the lip.
  k.limb(LIGHT, [[0, 1.015, .395], [0, .985, .448], [0, .950, .485], [0, .918, .490], [0, .900, .470]], [.020, .028, .040, .040, .018], { n: 10, soft: 1 });
  k.both(s => {
    k.ball(LIGHT, [s * .036, .925, .462], [.026, .024, .030], { detail: 1 });
    k.limb(SKIN, [[.006, .992, .425], [.045, 1.010, .438], [.095, 1.020, .408], [.135, 1.005, .345], [.145, .985, .290]].map(p => flip(p, s)), [.018, .032, .036, .028, .010], { n: 8, soft: 1 });
    eye(k, s, [.066, .968, .417], [.30, .02, 1], .72, 0xe8b23a);
    k.limb(TOOTH, [[.118, .885, .462], [.122, .930, .470], [.126, .985, .470], [.118, 1.050, .452]].map(p => flip(p, s)), [.030, .035, .027, 0], { n: 8, soft: 1 });
    for (const [x, h] of [[.030, .030], [.072, .022]]) k.limb(TOOTH, [[x, .905, .508], [x, .925, .510], [x, .930 + h, .506]].map(p => flip(p, s)), [.014, .014, 0], { n: 5 });
    ear(k, s, [[[.110, .985, .260], [0, 1, -.1], .034, .016], [[.175, .990, .255], [.10, 1, -.2], .052, .020], [[.245, .975, .240], [.25, 1, -.3], .046, .018], [[.310, .945, .222], [.35, 1, -.3], .028, .012]], [.385, .885, .200], SKIN, 0x8f9560);
  });
}
// Long strings of hair from a parting down the middle, before and behind the ears.
function hair(k) {
  k.on("head").both(s => {
    for (const [i, [z, out, low, end]] of [[.350, .200, .800, .385], [.325, .206, .640, .330], [.285, .206, .760, .270], [.235, .200, .600, .225], [.185, .180, .690, .170], [.140, .120, .740, .080]].entries()) {
      const top = 1.118 - Math.max(0, Math.abs(z - .285) - .02) ** 2 * 4.5;
      k.skin(i % 2 ? STRAND : HAIR, hoops([[-.012, top - .012, z], [.055, top - .002, z], [.118, top - .060, z + (end - z) * .2], [out * .86, .950, z + (end - z) * .4], [out, (low + .950) * .5, z + (end - z) * .8], [out + .004, low, end]].map(p => flip(p, s)), [[.034, .012], [.040, .018], [.040, .020], [.034, .017], [.024, .012], 0], 6, { ref: [0, 0, 1] }), { soft: 1, edge: 100 });
    }
  });
}
// A shaggy hide round the hips: two layers in points, longest in front and behind.
function fur(k) {
  k.on("hips");
  const n = 32, layer = (top, low, fat, color, off) => {
    const ring = (y, r, deep = 0) => Array.from({ length: n }, (_, i) => { const a = (i + off) / n * TAU, tip = i % 2, h = y - (tip ? deep * (.7 + .3 * Math.sin(i * 2.4)) : 0) - Math.abs(Math.cos(a)) ** 3 * deep * .7; return [Math.sin(a) * r * (tip && deep ? 1.05 : 1), h, -.125 + Math.cos(a) * r * .92 * (tip && deep ? 1.05 : 1)]; });
    k.skin((c, m, i) => i >= n && i < 2 * n && i % 2 ? TIPS : color, [ring(top, .216 + fat), ring((top + low) / 2, .240 + fat), ring(low, .248 + fat, .085), ring(low + .01, .232 + fat, .080), ring(top - .02, .200)], { edge: 60 });
  };
  layer(.33, .235, 0, FUR, 0), layer(.425, .330, .012, 0x634b35, .5);
  band(k, CORD, [0, .418, -.123], .226, .017, 26, 5, { deep: .92, uneven: .16 });
}
// A sheet hanging from the belt between two angles from the front, its hem in tatters.
function sheet(k, from, to, n, low, color) {
  const put = (a, y, out) => { const w = 1 + (.40 - y) * .28; return [Math.sin(a) * (.222 * w + out), y, -.125 + Math.cos(a) * (.205 * w + out)]; };
  const row = (y, out) => { const side = Array.from({ length: n }, (_, i) => [from + (to - from) * i / (n - 1), i]), lie = i => typeof y === "function" ? y(i) : y, fall = i => out + .010 * Math.sin(i * 1.9); return [...side.map(([a, i]) => put(a, lie(i), fall(i))), ...side.reverse().map(([a, i]) => put(a, lie(i), fall(i) - .012))]; };
  const hem = i => low + [.050, 0, .070, .015, .085, .030][i % 6];
  k.skin(color, [row(.415, -.004), row(.33, .006), row(.25, .004), row(hem, .010)], { edge: 60 });
}
function loincloth(k) {
  k.on("hips");
  sheet(k, -.62, .62, 9, .115, CLOTH);
  for (const s of [1, -1]) sheet(k, s > 0 ? 1.05 : -1.95, s > 0 ? 1.95 : -1.05, 5, .165, WORN);
  sheet(k, 2.25, 4.03, 9, .140, CLOTH);
  band(k, CORD, [0, .418, -.123], .226, .019, 26, 5, { deep: .92, uneven: .16 });
}
// An iron band on the right arm, a strap with bone spikes on the left.
const along = t => plus(JOINTS.fore, minus(JOINTS.hand, JOINTS.fore), t);
// Something standing out of a forearm: how far down it, the angle from the outside to the front.
const around = (s, t, a, r) => { const way = [Math.cos(a), 0, Math.sin(a)]; return flip(plus(plus(along(t), way, r), [0, .3 * Math.sin(a) * r, 0]), s); };
function bands(k) {
  const ring = (color, rows, s, o) => flesh(k.on("fore" + (s > 0 ? "L" : "R")), color, [JOINTS.fore, JOINTS.hand], rows, s, { n: 18, ...o });
  k.gear("armor", [0, 3], () => {
    ring(IRON, [[.47, .130], [.47, .172], [.50, .177], [.71, .170], [.74, .165], [.74, .120]], -1, { mat: METAL, edge: 50 });
    for (const [t, a] of [[.54, .9], [.67, .9], [.54, 1.5], [.67, 1.5], [.54, 2.6], [.67, 2.6]]) k.ball(0x8d8980, around(-1, t, a, .172), .017, { mat: METAL, detail: 0 });
    for (const [t, r] of [[.48, .170], [.62, .164]]) ring(LEATHER, [[t, .125], [t, r - .004], [t + .02, r], [t + .10, r - .002], [t + .12, r - .006], [t + .12, .120]], 1, { edge: 50 });
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + .4; k.limb(IVORY, [around(1, .52, a, .160), around(1, .60, a, .188), around(1, .76, a, .206)], [.020, .024, 0], { n: 6, ref: [0, 1, .2] }); }
  });
  // Horn grows out of its skin below the elbows.
  k.both((s, side) => {
    k.on("fore" + side);
    for (const [t, a, l] of [[.20, .2, .085], [.33, 1.0, .060], [.34, -.6, .065]]) k.limb(IVORY, [around(s, t + .03, a, .120), around(s, t, a, .165), plus(around(s, t - .06, a, .160 + l), [0, .02, 0])], [.032, .025, 0], { n: 6, soft: 1, ref: [0, 1, .2] });
  });
}
// A log for a club, held in the fist it walks on; the branch it broke off at is the handle.
function club(k) {
  const grip = [-.495, .062, .120], way = unit([-.20, .070, 1]), at = d => plus(grip, way, d), o = { ref: [1, 0, 0], n: 11 };
  k.on("handR").skin((c, m, i) => i % 4 === 1 ? 0x71583c : BARK, hoops([-.24, -.10, .06, .17, .26, .45, .66].map(at), [.034, .044, .046, .062, .092, .102, .108], 11, o), { edge: 60 });
  for (const [color, r, d] of [[HEARTWOOD, .092, .664], [0x9c7440, .062, .668], [HEARTWOOD, .040, .672]]) k.skin(color, hoops([at(.65), at(d)], [r, r], 11, o));
  k.limb(BARK, [plus(at(.34), [-.06, .03, 0]), plus(at(.38), [-.15, .10, 0]), plus(at(.46), [-.19, .17, 0])], [.034, .024, .016], { n: 5 });
  k.gear("health", 6, () => {
    for (const d of [.30, .52]) k.limb(ROPE, [-.034, -.024, .024, .034].map(e => at(d + e)), [.080, .117, .119, .085], { n: 12, ref: [1, 0, 0] });
    for (const [a, d] of [[.2, .41], [1.2, .60], [1.9, .41], [2.9, .60], [3.4, .41], [5.6, .60]]) { const out = [Math.cos(a), Math.sin(a), 0]; k.spike(IVORY, plus(at(d), out, .08), plus(at(d + .015), out, .205), .034, { n: 5 }); }
  });
}
// Regrowth: more and bigger grows on it, until it glows.
function regrowth(k, body) {
  const mushroom = ([x, z, r], cap, tip, mat) => {
    const y = k.meet(body, [x, 2, z], [0, -1, 0])[1] + r * .55;
    k.on("chest").limb(0xf1e4c6, [[x, y - .1, z], [x, y + .02, z]], [r * .34, r * .26], { n: 5 });
    k.loft((c, n, i) => i > 7 && i % 5 === 1 ? 0xfff3dc : n[1] > .5 ? tip : cap, [[y - .005, r], [y + r * .45, r * .86], [y + r * .82, r * .4], [y + r * .9, r * .06]], { n: 8, at: [x, 0, z], mat });
  };
  k.gear("regrowth", 1, () => { for (const m of [[-.15, -.10, .13], [.17, -.08, .095]]) mushroom(m, 0xd1302a, 0xf4583e); });
  k.gear("regrowth", 2, () => { for (const m of [[.03, -.17, .13], [-.28, -.02, .085], [-.02, -.01, .070]]) mushroom(m, 0xe08a2a, 0xffc25e); });
  k.gear("regrowth", 3, () => { for (const m of [[.26, -.14, .10], [-.16, -.21, .10], [.13, -.24, .085]]) mushroom(m, 0x6dff7a, 0xc8ff9e, GLOW); });
}
// Armour: bark on the shoulders, logs lashed over the belly, a tree stump for a helmet,
// hollow logs on the limbs, and then it all grows branches and thorns.
function armour(k) {
  const { fore, hand, shin, foot: ankle } = JOINTS;
  k.gear("armor", 1, () => k.both((s, side) => {
    shingles(k.on("arm" + side), [s * .405, .870, .010], .208, [.17, .055, .38], [s * -8, s * 32, s * 70, s * 106]);
    for (const z of [-.10, .12]) k.limb(ROPE, [-14, 32, 70, 110].map(a => [s * (.405 + Math.sin(a * RAD) * .243), .870 + Math.cos(a * RAD) * .243, z]), .021, { n: 4 });
    for (const [x, y, z, r] of [[.49, 1.085, -.09, .09], [.59, 1.01, .08, .065]]) k.ball(MOSS, [s * x, y, z], [r, r * .5, r], { tip: LICHEN, detail: 0 });
  }));
  k.gear("armor", 2, () => {
    const n = 14, ring = (y, w, d, z) => Array.from({ length: n }, (_, i) => { const a = (i + .5) / n * TAU; return [Math.sin(a) * w, y, z + Math.cos(a) * d]; });
    [[.440, .575, .315, .272, -.060], [.570, .700, .338, .300, -.030], [.695, .815, .330, .288, .002]].forEach(([low, high, w, d, z], i) =>
      k.on("chest").skin((c, m) => m[1] > .35 ? PLANKS[i][1] : PLANKS[i][0], [ring(low, w * .86, d * .86, z), ring(low + .030, w, d, z), ring(high - .030, w, d, z), ring(high, w * .86, d * .86, z)], { jitter: .06 }));
    k.both(s => k.limb(ROPE, [[s * .16, .83, .215], [s * .17, .780, .275], [s * .165, .650, .268], [s * .15, .500, .215], [s * .13, .440, .150]], .021, { n: 4 }));
  });
  k.gear("armor", 3, () => {
    k.on("head");
    fitted(k, [0, .290, .162], .74, () => {
      k.loft((c, n, i) => i % 3 ? BARK : 0x8d683d, [[1.025, .238, .240, 0, .165], [1.09, .220, .220, 0, .165], [1.22, .205, .205, 0, .16]], { n: 10, jitter: .08 });
      [[HEARTWOOD, .180], [0x9c7440, .128], [HEARTWOOD, .096], [0x9c7440, .045]].forEach(([color, r], i) => k.loft(color, [[1.215, r], [1.228 + i * .006, r]], { n: 10, at: [0, 0, .16] }));
      for (const a of [30, 100, 170, 245, 320]) k.limb(BARK, [[Math.sin(a * RAD) * .2, 1.09, .165 + Math.cos(a * RAD) * .2], [Math.sin(a * RAD) * .29, 1.015, .165 + Math.cos(a * RAD) * .29]], [.052, .018], { n: 5 });
      k.both(s => branch(k, [s * .17, 1.14, .15], [s * .4, 1.32, .16], .048, .15, { bare: s < 0, tip: 0x8d683d }));
    });
  });
  k.gear("armor", 4, () => {
    const log = (c, n, i) => i % 3 ? BARK : 0x8d683d;
    k.both((s, side) => {
      flesh(k.on("fore" + side), log, [fore, hand], [[.40, .130], [.42, .186], [.88, .176], [.90, .120]], s, { n: 11 });
      for (const t of [.48, .70]) flesh(k, ROPE, [fore, hand], [[t - .02, .160], [t, .199], [t + .10, .196], [t + .12, .156]], s, { n: 11 });
      flesh(k.on("shin" + side), log, [shin, ankle], [[.02, .080], [.04, .108], [.78, .112], [.80, .080]], s, { n: 9 });
    });
  });
  k.gear("armor", 5, () => {
    k.both((s, side) => {
      k.on("arm" + side);
      branch(k, [s * .46, 1.06, -.09], [s * .62, 1.30, -.14], .048, .17, { tip: 0x8d683d });
      for (const [z, h] of [[.05, .20], [.16, .15]]) k.limb((c, m, i) => i >= 14 ? IVORY : i % 14 < 7 ? 0x8a6a44 : HORN, [[s * .50, 1.02, z], [s * .60, 1.08, z], [s * .645, 1.12, z + .01], [s * .67, 1.08 + h, z + .02]], [.060, .050, .043, 0], { n: 7 });
      k.on("fore" + side);
      for (const a of [-.2, .8, 1.8]) k.spike(IVORY, around(s, .64, a, .16), plus(around(s, .64, a, .315), [0, .02, 0]), .040, { n: 5 });
    });
    k.on("head"); for (const [x, z, turn, size] of [[-.03, .275, 200, .17], [.03, .29, 60, .18], [0, .26, 310, .15]]) leaf(k, [x, 1.19, z], [40, turn, 0], size);
  });
}
