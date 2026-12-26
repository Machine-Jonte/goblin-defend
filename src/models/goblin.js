// The goblin: big ears, a hooked nose, a cap it has long outgrown.
import { biped } from "./kit.js";
import { hoop, hoops, levels, plus, minus, cross, unit, between, flip } from "./cut.js";
import { shingles, staves, leaf, feather, branch, trophy, PLANKS, BARK, MOSS, LICHEN, IVORY } from "./parts.js";
import { figure, mirrored, band, foot, palm, fingers, ear, earring, eye, brow, fold, strap, fitted, tread, TAU, TOOTH } from "./figure.js";
import { Vector3 } from "../vendor/three/three.module.js";

const SKIN = 0x6db034, LIGHT = 0xa8d94c, SHADE = 0x3f7420, RED = 0xa63a26, REDTIP = 0xc65a38, HIDE = 0x7c4526, UMBER = 0x5b3218;
const CAP = 0xb98232, CAPTOP = 0xdcae58, WOOD = 0x4a2d18, CORD = 0xd9bd84, POUCH = 0x8a5128, EYE = 0xfff27a;
// The colours of its skin: the most of it, the belly and nose, the folds, the hollow of an ear, the mouth.
const GREEN = { skin: SKIN, light: LIGHT, shade: SHADE, ear: 0xd87448, mouth: 0x24380f };
const red = (c, n) => n[1] > .72 ? REDTIP : RED;

// The left limbs.
const HIP = [.074, .375, 0], KNEE = [.104, .225, .036], ANKLE = [.110, .080, -.022];
const SHOULDER = [.128, .645, -.004], ELBOW = [.222, .545, -.022], WRIST = [.306, .440, .032];
export const BODY = { hips: [0, .375, 0], chest: [0, .49, 0], head: [0, .735, .01], arm: SHOULDER, fore: ELBOW, hand: WRIST, leg: HIP, shin: KNEE, foot: ANKLE };

// Half of each ring round the head, from the middle of the face to the nape: [x, z].
const SKULL = mirrored([
  [.722, [[0, .098], [.034, .092], [.052, .062], [.060, .030], [.056, -.02], [.038, -.055], [0, -.07]]],
  [.752, [[0, .194], [.040, .160], [.094, .106], [.118, .040], [.112, -.04], [.074, -.10], [0, -.12]]],
  [.812, [[0, .200], [.066, .174], [.136, .126], [.164, .044], [.156, -.055], [.102, -.142], [0, -.168]]],
  [.866, [[0, .186], [.070, .172], [.160, .136], [.188, .040], [.178, -.065], [.116, -.162], [0, -.190]]],
  [.910, [[0, .180], [.058, .150], [.142, .118], [.186, .040], [.184, -.070], [.120, -.170], [0, -.200]]],
  [.965, [[0, .206], [.074, .196], [.156, .136], [.190, .030], [.186, -.076], [.120, -.176], [0, -.196]]],
  [1.02, [[0, .170], [.066, .158], [.130, .110], [.150, .020], [.140, -.060], [.090, -.120], [0, -.135]]],
  [1.052, [[0, .098], [.040, .090], [.078, .062], [.090, .008], [.082, -.038], [.052, -.074], [0, -.084]]]
], 30, 1.07);

// What goblins and shamans have in common: a kit with their joints, and the parts of the body.
export function goblinoid(b) {
  const k = figure(b);
  return k.both((s, side) => k.joint("ear" + side, "head", [s * .185, .885, .01], false, [s, .15, -.2]));
}
function torso(k) {
  k.on("hips", "chest", .14).skin((c, n) => n[2] > .74 && c[1] > .43 && c[1] < .62 ? LIGHT : SKIN, hoops(
    [[0, .345, 0], [0, .38, .008], [0, .425, .012], [0, .49, .010], [0, .575, .002], [0, .64, -.006], [0, .685, -.005], [0, .715, -.002], [0, .79, .010]],
    [[.100, .088], [.118, .106], [.124, .114], [.116, .107], [.130, .098], [.126, .088], [.094, .076], [.068, .064], [.062, .060]], 14, { first: [0, 1, 0], last: [0, 1, 0] }), { soft: 1 });
  return k.parts[k.parts.length - 1];
}
// `right` is the right hand, closed round what it holds; the left one hangs open but for `left`.
// `dressed`: a robe hides all but the ends of the legs, and `arm(s, side)` draws the arms down to
// the wrists. `toes`: they bend on joints of their own.
export function limbs(k, right, { left, dressed, arm, toes, tone = GREEN } = {}) {
  const { arm: SHOULDER, fore: ELBOW, hand: WRIST } = k.b, open = palm(ELBOW, WRIST);
  const upper = minus(ELBOW, SHOULDER), lower = minus(WRIST, ELBOW), thigh = minus(KNEE, HIP), shin = minus(ANKLE, KNEE);
  k.both((s, side) => {
    const skin = (path, radii, n) => k.skin(tone.skin, hoops(dressed ? path.slice(3) : path, dressed ? radii.slice(3) : radii, n, { ref: [0, 0, 1] }).map(r => r.map(p => flip(p, s))), { soft: dressed ? 0 : 1 });
    k.on("chest", "arm" + side, "fore" + side, .09);
    arm ? arm(s, side) : skin([plus(SHOULDER, [-.055, .006, 0]), plus(SHOULDER, [-.022, .006, 0]), plus(SHOULDER, upper, .10), plus(SHOULDER, upper, .5), plus(SHOULDER, upper, .84), plus(ELBOW, lower, .1), plus(ELBOW, lower, .42), plus(ELBOW, lower, .75), plus(WRIST, (s > 0 && left || open).reach, .012)],
      [.046, .061, .062, .054, .044, .043, .053, .047, .036], 10);
    k.on("hips", "leg" + side, "shin" + side, .09);
    skin([plus(HIP, [-.004, .03, 0]), plus(HIP, thigh, .32), plus(HIP, thigh, .72), plus(KNEE, [0, .010, .002]), plus(KNEE, plus(shin, [0, 0, -.030]), .34), plus(KNEE, plus(shin, [0, 0, -.012]), .68), ANKLE],
      [[.076, .074], [.080, .075], [.066, .062], [.055, .053], [.063, .057], [.050, .046], .038], 10);
    k.gear("speed", [0, 0], () => foot(toes ? k.on("foot" + side, "toe" + side, .05) : k.on("foot" + side), s, ANKLE, tone.skin, TOOTH));
    fingers(k.on("fore" + side), s, s > 0 ? left || open : right, tone.skin, s > 0 && !left);
  });
}
function knife(k, hand) {
  const at = (d, w, n) => flip(hand(d, w, n), -1), up = flip(hand.across, -1), side = flip(hand.reach, -1);
  k.skin(UMBER, [[-.100, .018], [-.088, .029], [-.066, .019], [.056, .019]].map(([w, r]) => hoop(at(.092, w, .034), up, r, r, 6, side)));
  k.skin(WOOD, [[.052, .044, .020], [.072, .050, .023]].map(([w, a, b]) => hoop(at(.092, w, .034), up, a, b, 6, side)));
  k.skin(TOOTH, [...[[.070, .092, .025], [.105, .094, .031], [.150, .096, .037], [.225, .092, .041], [.300, .076, .030]].map(([w, c, h]) => [at(c - h, w, .034), at(c - h * .2, w, .046), at(c + h, w, .034), at(c - h * .2, w, .022)]), [at(.046, .378, .034)]]);
}

export function head(k, { lit = EYE, hair, grim, tone = GREEN } = {}) {
  const { skin: SKIN, light: LIGHT, shade: SHADE } = tone, ears = [];
  k.on("head").skin((c, n) => c[1] < .80 && n[2] > .5 && Math.abs(c[0]) < .06 ? LIGHT : hair != null && c[1] > .94 && c[2] < .095 - (c[1] - .94) * .5 ? hair : SKIN, [[[0, .700, .025]], ...levels(SKULL, [0, .4, .8, 1.2, 1.7, 2.2, 2.7, 3.2, 3.8, 4.4, 5, 5.5, 6, 7]), [[0, 1.064, 0]]]);
  const skull = k.parts[k.parts.length - 1], face = (x, y, lift) => plus(k.meet(skull, [x, y, .6], [0, 0, -1]), [0, 0, lift]);
  const nose = k.skin((c, n) => c[2] > .30 && n[1] > -.3 ? LIGHT : SKIN, hoops([[0, .938, .150], [0, .940, .212], [0, .926, .278], [0, .888, .328], [0, .834, .358], [0, .782, .350]], [[.029, .030], [.040, .040], [.049, .046], [.048, .042], [.036, .031], 0], 12, { turn: 0 }), { soft: 1 }).parts.at(-1);
  k.both(s => k.skin(SKIN, hoops([[s * .034, .872, .160], [s * .042, .888, .222], [s * .036, .884, .258], [s * .018, .872, .290]], [.022, .027, .021, 0], 6), { soft: 1 }));
  k.both((s, side) => {
    eye(k, s, [.085, .912, .157], [.46, .06, 1], 1, lit);
    brow(k, s, SHADE, [[.012, .191, .925, .012, .019], [.040, .195, .935, .019, .028], [.075, .185, .951, .023, .030], [.120, .152, .973, .021, .025], [.178, .092, .998, .008, .008]]);
    fold(k, s, SHADE, [[.036, .888, .170], [.070, .880, .172], [.108, .888, .156], [.142, .908, .126]], .010);
    const rings = [[[.166, .885, .015], [0, 1, -.25], .040, .016], [[.215, .900, .002], [-.12, 1, -.52], .068, .021], [[.275, .917, -.014], [-.22, 1, -.75], .092, .022], [[.340, .943, -.035], [-.24, 1, -.78], .088, .021], [[.410, .970, -.060], [-.25, 1, -.80], .070, .017], [[.496, 1.000, -.095], [-.25, 1, -.80], .036, .010]];
    ear(k.on("head", "ear" + side, .1), s, rings, [.580, 1.022, -.132], SKIN, tone.ear), ears.push(k.parts.at(-1));
    earring(k, s, [.388, .880, -.004]);
    k.on("head");
  });
  if (grim) {
    // A shut mouth, turned down, with two fangs over the lip.
    const line = [-1, -.6, -.2, .2, .6, 1].map(u => face(u * .098, .790 - .034 * u * u, .002));
    k.skin(tone.mouth, hoops(line, [.005, .011, .012, .012, .011, .005], 6));
    k.skin(SKIN, hoops([-1, 0, 1].map(u => face(u * .062, .762 - .014 * u * u, -.004)), [.008, .024, .008], 7), { soft: 1 });
    for (const s of [1, -1]) k.skin(TOOTH, [[face(s * .056 - .013, .776, .006), face(s * .056 + .013, .776, .006), face(s * .056, .776, .022)], [face(s * .058, .826, .012)]], { jitter: .02 });
    return { skull, nose, ears };
  }
  // A crooked grin.
  const grin = u => .792 + .046 * u * u + .010 * u, steps = Array.from({ length: 11 }, (_, i) => i / 5 - 1);
  k.add(0x3a1216, [...steps.map(u => face(u * .112, grin(u) + .017 * (1 - u ** 4), .010)), ...steps.map(u => face(u * .112, grin(u) - .021 * (1 - u ** 4), .010))], steps.slice(1).map((_, i) => [i, i + 1, i + 12, i + 11]), { open: true, back: true, jitter: 0 });
  k.skin(SHADE, hoops(steps.map(u => face(u * .108, grin(u) - .024 * (1 - u ** 4), .001)), steps.map(u => .010 - .006 * u * u), 5));
  for (const [u, w, h] of [[-.60, .013, -.034], [.62, .013, -.036], [-.24, .009, -.018], [.24, .009, -.018], [-.42, .011, .026], [.40, .012, .028], [.02, .009, .017]]) {
    const x = u * .112, y = grin(u) + (h < 0 ? .018 : -.022);
    k.skin(TOOTH, [[face(x - w, y, .007), face(x + w, y, .007), face(x, y, .020)], [face(x, y + h, .014)]], { jitter: .02 });
  }
  return { skull, nose, ears };
}
// The cap sits askew on the brow and flops over behind; an acorn weighs down its point.
const brim = (a, r = 1) => [.222 * r * Math.cos(a), .985 + .067 * r * Math.sin(a), -.004 + .224 * r * Math.sin(a)];
function cap(k) {
  k.on("head", "cap", .16).skin((c, n) => n[1] > .52 ? CAPTOP : CAP, hoops(
    [[0, .985, -.004], [0, 1.030, -.009], [.002, 1.080, -.022], [.006, 1.130, -.046], [.014, 1.172, -.090], [.028, 1.196, -.160], [.048, 1.186, -.236], [.068, 1.132, -.306], [.080, 1.068, -.340], [.086, .990, -.352]],
    [[.216, .218], [.217, .215], [.200, .196], [.170, .164], [.130, .124], [.093, .090], [.073, .073], [.057, .057], [.041, .041], .021], 20, { turn: .25, first: [0, 1, -.30] }), { soft: 1 });
  k.limb(WOOD, [[.086, 1.012, -.352], [.087, .994, -.354], [.088, .976, -.355]], [.014, .036, .037], { n: 7 });
  k.limb(0xa8642a, [[.088, .978, -.355], [.089, .948, -.356], [.090, .910, -.357]], [.031, .029, 0], { n: 7 });
  const up = [0, .957, -.29], n = 24, out = a => unit([Math.cos(a), .30 * Math.sin(a), Math.sin(a)]);
  k.on("head").skin(WOOD, Array.from({ length: n }, (_, i) => { const a = (i + .5) / n * TAU, spot = (o, u) => plus(plus(brim(a), out(a), o), up, u); return [spot(-.02, -.026), spot(.016, -.022), spot(.012, .023), spot(-.02, .030)]; }), { wrap: true });
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * TAU, o = out(a), side = unit(cross(o, up)), spot = (d, u) => plus(plus(brim(a), o, d), up, u), mid = spot(.020, -.002);
    k.skin(CORD, [[spot(.006, -.040)], [plus(mid, side, -.012), plus(mid, o, .008), plus(mid, side, .012)], [spot(.002, .054)]], { edge: 130 });
  }
}
function scarf(k) {
  k.on("chest");
  band(k, red, [0, .738, .010], .096, .043, 18, 6, { tilt: .020, deep: .98, uneven: .07 });
  band(k, red, [0, .690, .018], .106, .033, 18, 6, { tilt: -.014, deep: .96, uneven: -.07 });
  k.limb(red, [[.066, .768, -.100], [.066, .752, -.100], [.066, .715, -.100], [.066, .690, -.100]], [0, .030, .034, 0], { n: 6 });
  k.on("scarf", "scarf2", .12);
  for (const [path, half] of [[[[.066, .725, -.115], [.080, .745, -.215], [.092, .728, -.330], [.104, .742, -.455]], [.022, .042, .056, .062]], [[[.076, .705, -.112], [.128, .702, -.198], [.168, .684, -.290], [.204, .690, -.372]], [.020, .036, .046, .050]]]) {
    const up = unit([.30, 1, 0]), flat = [.0069, -.0021, .0007], way = unit(minus(path[3], path[2]));
    k.skin((c, n) => c[2] < path[2][2] + .04 ? REDTIP : RED, path.map((p, i) => [plus(p, up, -half[i]), plus(p, flat, 1 + i % 2), plus(p, up, half[i]), plus(p, flat, -1 - i % 2)].map((q, j) => i < 3 ? q : plus(q, way, [.050, -.030, .062, -.030][j]))));
  }
}
function clothes(k, body) {
  const n = 16, hem = i => (i % 2 ? .232 : .286) + (i % 3 ? 0 : .018), round = (i, y, r = 0) => { const a = i / n * TAU, wide = (.400 - y) * .36 - r; return [(.130 + wide) * Math.cos(a), y, .006 + (.121 + wide) * Math.sin(a)]; };
  const ring = (y, r) => Array.from({ length: n }, (_, i) => round(i, typeof y === "function" ? y(i) : y, r));
  k.on("hips").skin(c => c[1] > .30 ? HIDE : 0x693a20, [ring(.402), ring(.335), ring(hem), ring(i => hem(i) + .004, .012), ring(.390, .016)], { wrap: true });
  k.skin(c => c[1] < .222 ? REDTIP : RED, [[.396, .054, .144], [.315, .062, .170], [.225, .070, .194], [.165, .066, .206]].map(([y, w, z], i) => [[-w * .1, y, z + .010], [w, y, z], [w, y, z - .009], [-w * .1, y, z], [-w, y, z - .009], [-w, y, z]].map((p, j) => i < 3 ? p : plus(p, [0, [.030, -.052, -.052, .030, -.030, -.030][j], 0]))));
  band(k, CORD, [0, .398, .008], .128, .0215, 18, 5, { deep: .94, uneven: .10 });
  k.limb(CORD, [[-.052, .428, .138], [-.052, .412, .138], [-.052, .388, .138], [-.052, .368, .138]], [0, .024, .025, 0], { n: 6 });
  k.limb(CORD, [[-.056, .385, .152], [-.068, .335, .172], [-.070, .285, .180]], [.010, .011, .017], { n: 4 });
  // A strap from the shoulder to the pouch, laid close to the body.
  strap(k.on("hips", "chest", .14), body, UMBER, [0, .540, 0], unit([.60, -.80, 0]), unit([.80, .60, 0]));
  k.on("hips").box(POUCH, [.170, .340, -.030], [.072, .100, .112], { rot: [0, -10, 0], chamfer: .012 });
  k.box(UMBER, [.174, .374, -.030], [.082, .046, .122], { rot: [0, -10, 0], chamfer: .008 });
  k.limb(TOOTH, [[.210, .356, -.022], [.226, .352, -.020]], [.014, .007], { n: 5 });
  k.both((s, side) => {
    const wrap = (from, to, radii) => hoops([from, between(from, to, .5), to], radii, 11, { ref: [0, 0, 1] }).map(r => r.map(p => flip(p, s)));
    k.on("fore" + side).skin(HIDE, wrap(between(ELBOW, WRIST, .40), between(ELBOW, WRIST, .97), [.057, .061, .048]));
    k.on("shin" + side).skin(CORD, wrap(plus(between(KNEE, ANKLE, .34), [0, 0, -.010]), between(ANKLE, KNEE, .06), [.069, .066, .050]));
  });
}

// Health: a hide vest, bark on the shoulders, a rope of teeth round the cap, a barrel to
// wear, an acorn cup for the cap, and at last a chief's collar and twigs.
function health(k) {
  k.gear("health", [2, 5], () => {
    k.on("hips", "chest", .14).skin(c => c[1] < .475 ? 0xc79a62 : c[1] > .62 ? 0x9a6540 : 0x7a4a28, hoops([[0, .440, .012], [0, .470, .012], [0, .575, .004], [0, .645, -.004], [0, .695, -.004]], [[.146, .136], [.140, .130], [.150, .118], [.148, .108], [.104, .086]], 10, { first: [0, 1, 0], last: [0, 1, 0] }));
    for (const y of [.505, .565, .625]) for (const d of [-1, 1]) k.limb(CORD, [[-.040 * d, y - .018, .138 - (y - .5) * .1], [.040 * d, y + .018, .138 - (y - .5) * .1]], [.009, .009], { n: 3 });
  });
  k.gear("health", 4, () => k.both((s, side) => shingles(k.on("arm" + side), [s * .150, .655, -.004], .085, [.086, .032, .19], [s * -5, s * 45, s * 90])));
  k.gear("health", [4, 7], () => {
    band(k.on("head", "cap", .16), CORD, [0, 1.062, -.014], .214, .030, 14, 4, { tilt: .052, uneven: .12 });
    for (let i = 0; i < 7; i++) { const a = (i + .75) / 7 * TAU, x = Math.cos(a), z = Math.sin(a), y = 1.066 + .052 * z; k.spike(IVORY, [x * .225, y, -.014 + z * .225], [x * .325, y + .055, -.014 + z * .325], .032); }
  });
  k.gear("health", 6, () => {
    staves(k.on("chest"), [0, .572, 0], [.163, .148], [.102, .21, .036], [0, 40, 80, 120, 160, 200, 240, 280, 320]);
    for (const y of [.515, .632]) band(k, CORD, [0, y, 0], .186, .019, 14, 4, { deep: .92, uneven: .12 });
    k.both((s, side) => k.on("shin" + side).box(PLANKS[1][0], [s * .108, .185, .060], [.084, .115, .030], { rot: [16, 0, 0], tip: PLANKS[1][1] }));
  });
  k.gear("health", 8, () => fitted(k.on("head"), [0, .010, -.085], .90, () => {
    // The scales of an acorn cup, row above row.
    [[1.035, .278, .088], [1.085, .272, .084], [1.135, .24, .078], [1.185, .19, .07], [1.23, .125, .06]].forEach(([y, r, z], row) => k.loft(row % 2 ? 0x8a6238 : 0x6b4a2a, [[y - .012, r * .86], [y, r], [y + .035, r * .95], [y + .066, r * .70]], { n: 12, turn: row * .5, at: [0, 0, z], tip: 0xb08a54, jitter: .10 }));
    k.tube(BARK, [[0, 1.24, .05], [.015, 1.34, .03], [.06, 1.4, .02]], [.038, .03, .034], { n: 5 });
  }));
  k.gear("health", 10, () => {
    for (const a of [-70, -42, -14, 14, 42, 70].map(a => a * Math.PI / 180)) { const x = Math.sin(a), z = Math.cos(a); k.on("chest").spike(IVORY, [x * .125, .705, z * .125], [x * .215, .590, z * .225], .030); }
    fitted(k.on("head"), [0, .010, -.085], .90, () => k.both(s => { branch(k, [s * .15, 1.16, .06], [s * .3, 1.42, .02], .032, .13); leaf(k, [s * .05, 1.26, .08], [50, s * 40, 0], .16); }));
  });
}
// Count: they gather under a flag, then a bigger one. The pole is stuck in the belt and leans back
// and to the right: straight up it would go through the head, which the goblin holds far back.
function count(k) {
  const flag = (w, h, top, more) => fitted(k.on("hips"), [-.100, .370, -.105], 1, () => {
    k.limb(UMBER, [[0, 0, 0], [0, top, 0]], [.017, .015], { n: 5 });
    k.limb(BARK, [[.05, top - .035, 0], [-.07 - w, top - .02, 0]], [.013, .012], { n: 4 });
    k.plate(0x9a6b3c, [[0, 0], [-w, 0], [-w * .96, -h * .8], [-w * .7, -h], [-w * .45, -h * .82], [-w * .2, -h * 1.05], [0, -h * .85]], .02, { at: [-.03, top - .04, 0], tip: 0xc99a62 });
    k.skin(RED, [-.016, .016].map(z => [[-w * .20, -h * .16], [-w * .80, -h * .16], [-w * .5, -h * .74]].map(([x, y]) => [x - .03, top - .04 + y, z])));
    more?.();
  }, [-35, 0, 30]);
  k.gear("count", [1, 1], () => flag(.27, .21, 1.20));
  k.gear("count", 2, () => flag(.38, .29, 1.30, () => trophy(k, [0, 1.335, 0], .058)));
}
// Speed: boots, hawk feathers behind the ears, then on the boots, and at last bigger ones
// with leaves whirling round.
function speed(k) {
  const boots = (color, tip) => k.both((s, side) => k.on("foot" + side).loft(color, [[0, .080, .148, 0, .055], [.055, .081, .142, 0, .055], [.112, .062, .088, 0, -.012], [.165, .060, .060, 0, -.018], [.188, .074, .074, 0, -.016]], { n: 9, at: [s * .118, 0, 0], tip }));
  const feathers = size => k.both((s, side) => { k.on("foot" + side); [[-35, 0x7a5330], [-62, 0xd9c79a], [-88, 0x7a5330]].forEach(([lean, color], i) => feather(k, [s * .18, .145 - i * .02, -.03], [lean, s * 14, 0], size * (1 - i * .16), color, i % 2 ? 0x8a633a : 0x3f2814)); });
  k.gear("speed", [1, 3], () => boots(0x7a4a28, 0xa87443));
  k.gear("speed", 2, () => k.on("head").both(s => { feather(k, [s * .165, .985, -.085], [-48, s * 26, s * -14], .38, 0xc9a874, 0x5b3a20); feather(k, [s * .185, .955, -.085], [-66, s * 40, s * -18], .31, RED, 0x6b1f14); }));
  k.gear("speed", [3, 3], () => feathers(.28));
  k.gear("speed", 4, () => {
    boots(MOSS, LICHEN), feathers(.42);
    k.both((s, side) => { band(k.on("foot" + side), 0xa8946a, [s * .118, .188, -.018], .068, .030, 8, 4, { uneven: .2 }); for (let a = 0; a < 5; a++) leaf(k, [s * .118 + Math.sin(a * 1.26) * .14, .03, .035 + Math.cos(a * 1.26) * .18], [-78, a * 72 + 90, 0], .12, 0x7fae3a, 0xd3e27a); });
  });
}

export function goblin() {
  const k = goblinoid(BODY), hand = palm(ELBOW, WRIST);
  k.joint("cap", "head", [.010, 1.15, -.09], false, [.1, -.2, -1]).joint("scarf", "chest", [.070, .725, -.10]).joint("scarf2", "scarf", [.110, .725, -.27]);
  const body = torso(k);
  limbs(k, hand), knife(k.on("foreR"), hand), head(k), scarf(k), clothes(k, body);
  k.gear("health", [0, 7], () => cap(k));
  health(k), count(k), speed(k);
  return k.creature("gd2-goblin", 1.3, scamper);
}

// It runs wherever it can: bent forward over quick feet, off the ground between two steps, sinking
// onto each foot it lands on. Slowed, it creeps on: low, its weight over one bent leg while the other
// feels its way forward, the knife held back and the free hand out in front. Both clips take four
// steps, so that it looks to the left on one stride and to the right on the next.
const SPEED = 2.6 / .74;
const RUN = { step: .42, duty: .30, lift: .03, land: 6, leave: 42, back: .05, hop: .09, peak: t => 1 - (1 - t) ** 1.6, kick: 34, out: .3 };
const CREEP = { step: .47, duty: .52, lift: .02, land: 5, leave: 30, back: .03, hop: .085, peak: t => t ** 1.3, kick: -10, out: .6 };
const round = (t, at, n = 1) => Math.cos((t - at) * n * TAU);
// `body(t)` moves the rest, t counting strides: the left foot lands at 0, the right one at .5.
function pace(rig, name, o, body) {
  const sole = tread({ ...o, high: ANKLE[1], ball: .205, heel: -.050 });
  return rig.loop(name, 2 * o.step * rig.scale / (o.duty * SPEED), half => {
    const t = half * 2, p = { root: [0, 0, 0, 0, 0, 0], ...body(t) };
    for (const [s, side] of [[1, "L"], [-1, "R"]]) {
      const own = (t + (s > 0 ? 0 : .5)) % 1, f = sole(own), to = rig.at("foot" + side).clone();
      const up = own < o.duty ? 0 : Math.sin(Math.PI * o.peak((own - o.duty) / (1 - o.duty))) ** 2;
      to.x -= s * .03 * rig.scale, to.y += (f.y + up * o.hop) * rig.scale, to.z += (f.z - o.back) * rig.scale;
      rig.grasp(p, to, [f.pitch + up * o.kick, 0, 0], ["leg" + side, "shin" + side, "foot" + side], line => new Vector3(s * o.out, line.z, -line.y));
    }
    return p;
  }, 64);
}
function scamper(rig) {
  const clips = biped({
    speed: SPEED, lean: 24, crouch: .02, look: 18, death: "crumple", idle: 1.3,
    arms: { both: { arm: [10, 0, -8], fore: [-58, 0, 0] } },
    extra(p, t, wave) {
      p.scarf = [-50 + wave(t) * 5, wave(t, .2) * 12, 0], p.scarf2 = [-24 + wave(t, .8) * 8, wave(t, 0) * 16, 0];
      p.cap = [wave(t, .3) * 3, wave(t, .1) * 3, 0];
      for (const [s, side] of [[1, "L"], [-1, "R"]]) p["ear" + side] = [0, s * wave(t, .2) * 2, s * wave(t, .5) * 2];
    }
  })(rig);
  clips[0] = pace(rig, "Run", RUN, t => {
    // Deepest just after the middle of a stand, highest in the air; `turn` is 1 with the left foot in front.
    const low = round(t, .17, 2), turn = round(t, .98), over = round(t, .17), slow = round(t, .3, .5);
    const p = { hips: [14, -12 * turn, -5 * over, .016 * over, -.062 - .040 * low, .02] };
    p.chest = [28 + 5 * round(t, .22, 2), 24 * round(t, .02), 7 * over, 0, 0, 0];
    p.head = [-47 - 5 * round(t, .29, 2), -12 * round(t, .03) + 6 * slow, -4 * over + 3 * slow, 0, 0, .010 * round(t, .3, 2)];
    for (const [s, side] of [[1, "L"], [-1, "R"]]) {
      // 1 with the arm at the back, as the leg of its side lands in front.
      const back = s * round(t, 0), after = s * round(t, .06);
      p["arm" + side] = [(s > 0 ? -4 : 6) + (s > 0 ? 44 : 34) * back, s * -10, s * (-10 + 8 * back)];
      p["fore" + side] = [(s > 0 ? -72 : -66) + 22 * after, 0, 0];
      p["ear" + side] = [0, s * (16 + 5 * round(t, .1, 2)), s * (-2 - 12 * round(t, .36, 2))];
    }
    p.scarf = [-26 + 11 * round(t, .32, 2), 12 * round(t, .2), 0], p.scarf2 = [-6 + 18 * round(t, .44, 2), 16 * round(t, .34), 0];
    p.cap = [8 + 13 * round(t, .32, 2), 7 * round(t, .3), 0];
    return p;
  });
  clips.push(pace(rig, "Walk", CREEP, t => {
    // `over` is 1 with its weight on the left foot.
    const low = round(t, .12, 2), over = round(t, .27), turn = round(t, .02), slow = round(t, .5, .5);
    const p = { hips: [10, -13 * turn, -5 * over, .034 * over, -.092 - .014 * low, .016 * round(t, .06, 2)] };
    p.chest = [32 + 4 * round(t, .16, 2), 16 * round(t, .06), 8 * over, 0, 0, 0];
    p.head = [-46 - 4 * round(t, .24, 2), -4 * turn + 20 * slow, -4 * over + 5 * slow, 0, 0, .022 + .014 * round(t, .1, 2)];
    for (const [s, side] of [[1, "L"], [-1, "R"]]) {
      const back = s * round(t, .05);
      p["arm" + side] = s > 0 ? [-34 + 20 * back, 0, -12 + 5 * low] : [20 + 12 * back, 0, 6 - 4 * low];
      p["fore" + side] = [(s > 0 ? -52 : -96) + (s > 0 ? 14 : 8) * s * round(t, .14), 0, 0];
      p["ear" + side] = [0, s * (-6 + 5 * round(t, .32, 2)), s * (8 + 6 * round(t, .34, 2)) + 5 * slow];
    }
    p.scarf = [-42 + 6 * round(t, .22, 2), 9 * round(t, .4), 0], p.scarf2 = [-20 + 9 * round(t, .32, 2), 12 * round(t, .5), 0];
    p.cap = [2 + 6 * round(t, .28, 2), 8 * round(t, .45), 0];
    return p;
  }));
  return clips;
}
