// The goblin: big ears, a hooked nose, a cap it has long outgrown. Cut from few corners.
import { biped, GLOW } from "./kit.js";
import { Cut, hoop, hoops, corners, levels, plus, minus, dot, cross, unit, between, flip } from "./cut.js";

const TAU = Math.PI * 2;
const SKIN = 0x6db034, LIGHT = 0xa8d94c, SHADE = 0x3f7420, RED = 0xa63a26, REDTIP = 0xc65a38, HIDE = 0x7c4526, UMBER = 0x5b3218;
const CAP = 0xb98232, CAPTOP = 0xdcae58, WOOD = 0x4a2d18, CORD = 0xd9bd84, POUCH = 0x8a5128, TOOTH = 0xefe3c0, EYE = 0xfff27a, INK = 0x1c2312;
const red = (c, n) => n[1] > .72 ? REDTIP : RED;

// The left limbs; the hand reaches along REACH, its fingers side by side along ACROSS,
// PALM points to the body.
const HIP = [.074, .375, 0], KNEE = [.104, .225, .036], ANKLE = [.110, .080, -.022];
const SHOULDER = [.128, .645, -.004], ELBOW = [.222, .545, -.022], WRIST = [.306, .440, .032];
const REACH = unit(minus(WRIST, ELBOW)), ACROSS = unit(plus([0, 0, 1], REACH, -REACH[2])), PALM = (n => n[0] > 0 ? n.map(v => -v) : n)(cross(REACH, ACROSS));
const hand = (d, w, n) => plus(plus(plus(WRIST, REACH, d * .96), ACROSS, w * .96), PALM, n * .96);

// Half of each ring round the head, from the middle of the face to the nape: [x, z].
const SKULL = [
  [.722, [[0, .098], [.034, .092], [.052, .062], [.060, .030], [.056, -.02], [.038, -.055], [0, -.07]]],
  [.752, [[0, .194], [.040, .160], [.094, .106], [.118, .040], [.112, -.04], [.074, -.10], [0, -.12]]],
  [.812, [[0, .200], [.066, .174], [.136, .126], [.164, .044], [.156, -.055], [.102, -.142], [0, -.168]]],
  [.866, [[0, .186], [.070, .172], [.160, .136], [.188, .040], [.178, -.065], [.116, -.162], [0, -.190]]],
  [.910, [[0, .180], [.058, .150], [.142, .118], [.186, .040], [.184, -.070], [.120, -.170], [0, -.200]]],
  [.965, [[0, .206], [.074, .196], [.156, .136], [.190, .030], [.186, -.076], [.120, -.176], [0, -.196]]],
  [1.02, [[0, .170], [.066, .158], [.130, .110], [.150, .020], [.140, -.060], [.090, -.120], [0, -.135]]]
].map(([y, half]) => { const left = half.map(([x, z]) => [x * 1.07, y, z]); return corners([...left, ...left.slice(1, -1).reverse().map(p => flip(p, -1))], 16); });

function ear(at, up, half, deep) {
  up = unit(up);
  let front = unit(cross([.93, .21, -.30], up));
  if (front[2] < 0) front = front.map(v => -v);
  const spot = (u, f) => plus(plus(at, up, half * u), front, deep * f);
  return [spot(1, 0), spot(.60, .5), spot(0, -.6), spot(-.62, .5), spot(-1, 0), spot(-.55, -1.35), spot(.45, -1.5)];
}
// A band lying round something, `thick` through; `tilt` lifts its front.
function band(k, color, [x, y, z], r, thick, n, m, o = {}) {
  k.skin(color, Array.from({ length: n }, (_, i) => {
    const a = i / n * TAU, out = [Math.cos(a), 0, Math.sin(a) * (o.deep ?? 1)], q = plus([x, y + Math.sin(a) * (o.tilt || 0), z], out, r), t = thick * (1 + (o.uneven || 0) * (i % 2 ? 1 : -1));
    return Array.from({ length: m }, (_, j) => plus(plus(q, out, Math.cos((j + .5) / m * TAU) * t), [0, 1, 0], Math.sin((j + .5) / m * TAU) * t));
  }), { wrap: true });
}

function torso(k) {
  k.on("hips", "chest", .14).skin((c, n) => n[2] > .74 && c[1] > .43 && c[1] < .62 ? LIGHT : SKIN, hoops(
    [[0, .345, 0], [0, .38, .008], [0, .425, .012], [0, .49, .010], [0, .575, .002], [0, .64, -.006], [0, .685, -.005], [0, .715, -.002], [0, .79, .010]],
    [[.100, .088], [.118, .106], [.124, .114], [.116, .107], [.130, .098], [.126, .088], [.094, .076], [.068, .064], [.062, .060]], 10, { first: [0, 1, 0], last: [0, 1, 0] }));
  return k.parts[k.parts.length - 1];
}
function limbs(k) {
  const upper = minus(ELBOW, SHOULDER), lower = minus(WRIST, ELBOW), thigh = minus(KNEE, HIP), shin = minus(ANKLE, KNEE);
  k.both((s, side) => {
    const skin = (path, radii, n) => k.skin(SKIN, hoops(path, radii, n, { ref: [0, 0, 1] }).map(r => r.map(p => flip(p, s))));
    k.on("chest", "arm" + side, "fore" + side, .09);
    skin([plus(SHOULDER, [-.055, .006, 0]), plus(SHOULDER, [-.022, .006, 0]), plus(SHOULDER, upper, .10), plus(SHOULDER, upper, .5), plus(SHOULDER, upper, .84), plus(ELBOW, lower, .1), plus(ELBOW, lower, .42), plus(ELBOW, lower, .75), plus(WRIST, REACH, .012)],
      [.046, .061, .062, .054, .044, .043, .053, .047, .036], 8);
    k.on("hips", "leg" + side, "shin" + side, .09);
    skin([plus(HIP, [-.004, .03, 0]), plus(HIP, thigh, .32), plus(HIP, thigh, .72), plus(KNEE, [0, .010, .002]), plus(KNEE, plus(shin, [0, 0, -.030]), .34), plus(KNEE, plus(shin, [0, 0, -.012]), .68), ANKLE],
      [[.076, .074], [.080, .075], [.066, .062], [.055, .053], [.063, .057], [.050, .046], .038], 8);
    foot(k.on("foot" + side), s);
    fingers(k.on("fore" + side), s);
  });
}
function foot(k, s) {
  // Flat underneath, a ridge on top.
  const slice = (z, x, w, low, high) => [[x - w, low], [x - w * .96, (low + high) * .5], [x - w * .55, high * .92], [x + w * .1, high], [x + w * .7, high * .84], [x + w, (low + high) * .42], [x + w, low]].map(([x, y]) => [s * x, y, z]);
  k.skin(SKIN, [slice(-.078, .106, .022, .010, .044), slice(-.055, .107, .034, .003, .078), slice(-.022, .109, .038, .003, .104), slice(.020, .111, .038, .003, .096), slice(.070, .116, .053, .003, .063), slice(.105, .118, .056, .004, .046)]);
  for (const [x, z, l] of [[.080, .100, .050], [.122, .104, .062], [.164, .098, .046]]) {
    const toe = (z, w, h) => [[-1, .003], [-.8, h * .7], [0, h], [.8, h * .7], [1, .003]].map(([u, y]) => [s * (x + w * u), y, z]), tip = z + l - .012;
    k.skin(SKIN, [toe(z - .012, .019, .042), toe(z + l * .55, .021, .040), toe(z + l, .013, .024)]);
    k.skin(TOOTH, [[[-.011, .008], [0, .030], [.011, .008]].map(([u, y]) => [s * (x + u), y, tip]), [[s * x, .004, tip + .042]]]);
  }
}
// The left hand hangs open, the right one is closed round a knife.
function fingers(k, s) {
  const at = p => flip(p, s), way = v => flip(v, s), loose = s > 0;
  k.skin(SKIN, [[-.012, 0, .028, .026], [.022, .002, .043, .030], [.066, .004, .049, .027], [.086, .008, .040, .020]].map(([d, n, w, h]) => hoop(at(hand(d, 0, n)), way(REACH), w, h, 7, way(ACROSS), 0)));
  for (const w of [-.034, 0, .034])
    k.skin(SKIN, hoops((loose ? [[.074, w, .004], [.112, w * 1.2, .010], [.136, w * 1.25, .044]] : [[.074, w, .004], [.116, w, .020], [.108, w, .060], [.074, w, .068]]).map(p => at(hand(...p))), loose ? [.0195, .0185, .010] : [.020, .020, .019, .014], 5, { ref: way(ACROSS) }));
  k.skin(SKIN, hoops((loose ? [[.012, .028, .010], [.044, .066, .026], [.074, .074, .052]] : [[.012, .026, .012], [.050, .058, .050], [.092, .030, .084]]).map(p => at(hand(...p))), [.022, .020, .011], 5, { ref: way(PALM) }));
}
function knife(k) {
  const at = (d, w, n) => flip(hand(d, w, n), -1), up = flip(ACROSS, -1), side = flip(REACH, -1);
  k.skin(UMBER, [[-.100, .018], [-.088, .029], [-.066, .019], [.056, .019]].map(([w, r]) => hoop(at(.092, w, .034), up, r, r, 6, side)));
  k.skin(WOOD, [[.052, .044, .020], [.072, .050, .023]].map(([w, a, b]) => hoop(at(.092, w, .034), up, a, b, 6, side)));
  k.skin(TOOTH, [...[[.070, .092, .025], [.105, .094, .031], [.150, .096, .037], [.225, .092, .041], [.300, .076, .030]].map(([w, c, h]) => [at(c - h, w, .034), at(c - h * .2, w, .046), at(c + h, w, .034), at(c - h * .2, w, .022)]), [at(.046, .378, .034)]]);
}

function head(k) {
  k.on("head").skin((c, n) => c[1] < .80 && n[2] > .5 && Math.abs(c[0]) < .06 ? LIGHT : SKIN, [[[0, .700, .025]], ...levels(SKULL, [0, 1, 1.55, 2.2, 3, 3.6, 4.2, 5, 6]), [[0, 1.06, 0]]]);
  const skull = k.parts[k.parts.length - 1], face = (x, y, lift) => plus(k.meet(skull, [x, y, .6], [0, 0, -1]), [0, 0, lift]);
  k.skin((c, n) => c[2] > .30 && n[1] > -.3 ? LIGHT : SKIN, hoops([[0, .938, .150], [0, .940, .212], [0, .926, .278], [0, .888, .328], [0, .834, .358], [0, .782, .350]], [[.029, .030], [.040, .040], [.049, .046], [.048, .042], [.036, .031], 0], 8, { turn: 0 }));
  k.both(s => k.skin(SKIN, hoops([[s * .034, .872, .160], [s * .042, .888, .222], [s * .036, .884, .258], [s * .018, .872, .290]], [.022, .027, .021, 0], 5)));
  k.both((s, side) => {
    // An angry eye: ink, the lit part, a pupil, and a heavy brow over it.
    const out = unit([.46, .06, 1]), u = (v => v[0] < 0 ? v.map(a => -a) : v)(unit(cross(out, [0, 1, 0]))), w = (v => v[1] < 0 ? v.map(a => -a) : v)(unit(cross(u, out)));
    const at = (a, b, d) => flip(plus(plus(plus([.084, .912, .152], u, a), w, b), out, d), s);
    const lid = [[-.050, -.020], [-.030, .006], [.012, .027], [.036, .036], [.051, .036], [.048, .010], [.020, -.018], [-.020, -.029]];
    const almond = (size, d) => lid.map(([a, b]) => at(a * size, b * size * 1.06, d));
    k.skin(INK, [almond(1.20, -.035), almond(1.20, .002)], { jitter: 0 });
    k.skin(EYE, [almond(.88, .001), almond(.84, .007)], { mat: GLOW });
    k.skin(INK, [.004, .011].map(d => [[-.011, 0], [-.007, .018], [.003, .022], [.011, .002], [.004, -.018], [-.006, -.017]].map(([a, b]) => at(a - .006, b + .001, d))), { jitter: 0 });
    k.skin(SHADE, [[.012, .191, .925, .012, .019], [.040, .195, .935, .019, .028], [.075, .185, .951, .023, .030], [.120, .152, .973, .021, .025], [.178, .092, .998, .008, .008]]
      .map(([x, z, y, h, d]) => [[x, y - h, z - .035], [x, y - h * .8, z + d], [x, y + h * .6, z + d * .7], [x, y + h, z - .035]].map(p => flip(p, s))));
    // An ear with a hard rim round a hollow.
    const rings = [[[.166, .885, .015], [0, 1, -.25], .040, .016], [[.215, .900, .002], [-.12, 1, -.52], .068, .021], [[.275, .917, -.014], [-.22, 1, -.75], .092, .022], [[.340, .943, -.035], [-.24, 1, -.78], .088, .021], [[.410, .970, -.060], [-.25, 1, -.80], .070, .017], [[.496, 1.000, -.095], [-.25, 1, -.80], .036, .010]];
    k.on("head", "ear" + side, .1).skin((c, n, i) => (i % 7 === 1 || i % 7 === 2) && i < 38 ? 0xd87448 : SKIN, [...rings.map(r => ear(...r).map(p => flip(p, s))), [[s * .580, 1.022, -.132]]]);
    k.skin(TOOTH, Array.from({ length: 7 }, (_, i) => { const a = i / 7 * TAU, o = [Math.cos(a), Math.sin(a), -.2 * Math.cos(a)], q = plus([.388, .880, -.004], o, .036); return [plus(q, o, .011), plus(plus(q, o, -.006), [.2, 0, 1], .009), plus(plus(q, o, -.006), [.2, 0, 1], -.009)].map(p => flip(p, s)); }), { wrap: true });
    k.on("head");
  });
  // A crooked grin.
  const grin = u => .792 + .046 * u * u + .010 * u, steps = Array.from({ length: 11 }, (_, i) => i / 5 - 1);
  k.add(0x3a1216, [...steps.map(u => face(u * .112, grin(u) + .017 * (1 - u ** 4), .005)), ...steps.map(u => face(u * .112, grin(u) - .021 * (1 - u ** 4), .005))], steps.slice(1).map((_, i) => [i, i + 1, i + 12, i + 11]), { open: true, back: true, jitter: 0 });
  for (const [u, w, h] of [[-.60, .013, -.034], [.62, .013, -.036], [-.24, .009, -.018], [.24, .009, -.018], [-.42, .011, .026], [.40, .012, .028], [.02, .009, .017]]) {
    const x = u * .112, y = grin(u) + (h < 0 ? .018 : -.022);
    k.skin(TOOTH, [[face(x - w, y, .003), face(x + w, y, .003), face(x, y, .016)], [face(x, y + h, .010)]], { jitter: .02 });
  }
}
// The cap sits askew on the brow and flops over behind; an acorn weighs down its point.
const brim = (a, r = 1) => [.222 * r * Math.cos(a), .985 + .067 * r * Math.sin(a), -.004 + .224 * r * Math.sin(a)];
function cap(k) {
  k.on("head", "cap", .16).skin((c, n) => n[1] > .52 ? CAPTOP : CAP, hoops(
    [[0, .985, -.004], [0, 1.030, -.009], [.002, 1.080, -.022], [.006, 1.130, -.046], [.014, 1.172, -.090], [.028, 1.196, -.160], [.048, 1.186, -.236], [.068, 1.132, -.306], [.080, 1.068, -.340], [.086, .990, -.352]],
    [[.216, .218], [.217, .215], [.200, .196], [.170, .164], [.130, .124], [.093, .090], [.073, .073], [.057, .057], [.041, .041], .021], 12, { turn: .25, first: [0, 1, -.30] }));
  k.limb(WOOD, [[.086, 1.012, -.352], [.087, .994, -.354], [.088, .976, -.355]], [.014, .036, .037], { n: 7 });
  k.limb(0xa8642a, [[.088, .978, -.355], [.089, .948, -.356], [.090, .910, -.357]], [.031, .029, 0], { n: 7 });
  const up = [0, .957, -.29], n = 14, out = a => unit([Math.cos(a), .30 * Math.sin(a), Math.sin(a)]);
  k.on("head").skin(WOOD, Array.from({ length: n }, (_, i) => { const a = (i + .5) / n * TAU, spot = (o, u) => plus(plus(brim(a), out(a), o), up, u); return [spot(-.02, -.026), spot(.016, -.022), spot(.012, .023), spot(-.02, .030)]; }), { wrap: true });
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * TAU, o = out(a), side = unit(cross(o, up)), spot = (d, u) => plus(plus(brim(a), o, d), up, u), mid = spot(.020, -.002);
    k.skin(CORD, [[spot(.006, -.040)], [plus(mid, side, -.012), plus(mid, o, .008), plus(mid, side, .012)], [spot(.002, .054)]]);
  }
}
function scarf(k) {
  k.on("chest");
  band(k, red, [0, .738, .010], .096, .043, 11, 5, { tilt: .020, deep: .98, uneven: .07 });
  band(k, red, [0, .690, .018], .106, .033, 10, 4, { tilt: -.014, deep: .96, uneven: -.07 });
  k.limb(red, [[.066, .768, -.100], [.066, .752, -.100], [.066, .715, -.100], [.066, .690, -.100]], [0, .030, .034, 0], { n: 6 });
  k.on("scarf", "scarf2", .12);
  for (const [path, half] of [[[[.066, .725, -.115], [.080, .745, -.215], [.092, .728, -.330], [.104, .742, -.455]], [.022, .042, .056, .062]], [[[.076, .705, -.112], [.128, .702, -.198], [.168, .684, -.290], [.204, .690, -.372]], [.020, .036, .046, .050]]]) {
    const up = unit([.30, 1, 0]), flat = [.0069, -.0021, .0007], way = unit(minus(path[3], path[2]));
    k.skin((c, n) => c[2] < path[2][2] + .04 ? REDTIP : RED, path.map((p, i) => [plus(p, up, -half[i]), plus(p, flat, 1 + i % 2), plus(p, up, half[i]), plus(p, flat, -1 - i % 2)].map((q, j) => i < 3 ? q : plus(q, way, [.050, -.030, .062, -.030][j]))));
  }
}
function clothes(k, body) {
  const n = 14, hem = i => (i % 2 ? .232 : .286) + (i % 3 ? 0 : .018), round = (i, y, r = 0) => { const a = i / n * TAU, wide = (.400 - y) * .36 - r; return [(.130 + wide) * Math.cos(a), y, .006 + (.121 + wide) * Math.sin(a)]; };
  const ring = (y, r) => Array.from({ length: n }, (_, i) => round(i, typeof y === "function" ? y(i) : y, r));
  k.on("hips").skin(c => c[1] > .30 ? HIDE : 0x693a20, [ring(.402), ring(.335), ring(hem), ring(i => hem(i) + .004, .012), ring(.390, .016)], { wrap: true });
  k.skin(c => c[1] < .222 ? REDTIP : RED, [[.396, .054, .144], [.315, .062, .170], [.225, .070, .194], [.165, .066, .206]].map(([y, w, z], i) => [[-w * .1, y, z + .010], [w, y, z], [w, y, z - .009], [-w * .1, y, z], [-w, y, z - .009], [-w, y, z]].map((p, j) => i < 3 ? p : plus(p, [0, [.030, -.052, -.052, .030, -.030, -.030][j], 0]))));
  band(k, CORD, [0, .398, .008], .128, .0215, 14, 4, { deep: .94, uneven: .10 });
  k.limb(CORD, [[-.052, .428, .138], [-.052, .412, .138], [-.052, .388, .138], [-.052, .368, .138]], [0, .024, .025, 0], { n: 6 });
  k.limb(CORD, [[-.056, .385, .152], [-.068, .335, .172], [-.070, .285, .180]], [.010, .011, .017], { n: 4 });
  // A strap from the shoulder to the pouch, laid close to the body.
  const square = unit([.80, .60, 0]), along = unit([.60, -.80, 0]), mid = [0, .540, 0];
  k.on("hips", "chest", .14).skin(UMBER, Array.from({ length: 14 }, (_, i) => {
    const a = i / 14 * TAU, d = plus(along.map(v => v * Math.cos(a)), [0, 0, Math.sin(a)]), q = k.meet(body, plus(mid, d, .6), d.map(v => -v)) || plus(mid, d, .1);
    return [[-.014, -.022], [.011, -.021], [.011, .021], [-.014, .022]].map(([o, w]) => plus(plus(q, d, o), square, w));
  }), { wrap: true });
  k.on("hips").box(POUCH, [.170, .340, -.030], [.072, .100, .112], { rot: [0, -10, 0], chamfer: .012 });
  k.box(UMBER, [.174, .374, -.030], [.082, .046, .122], { rot: [0, -10, 0], chamfer: .008 });
  k.limb(TOOTH, [[.210, .356, -.022], [.226, .352, -.020]], [.014, .007], { n: 5 });
  k.both((s, side) => {
    const wrap = (from, to, radii) => hoops([from, between(from, to, .5), to], radii, 8, { ref: [0, 0, 1] }).map(r => r.map(p => flip(p, s)));
    k.on("fore" + side).skin(HIDE, wrap(between(ELBOW, WRIST, .40), between(ELBOW, WRIST, .97), [.057, .061, .048]));
    k.on("shin" + side).skin(CORD, wrap(plus(between(KNEE, ANKLE, .34), [0, 0, -.010]), between(ANKLE, KNEE, .06), [.063, .061, .048]));
  });
}

export function goblin() {
  const k = new Cut();
  k.joint("root", null, [0, 0, 0]).joint("hips", "root", [0, .375, 0]).joint("chest", "hips", [0, .49, 0], false, [0, 1, 0]).joint("head", "chest", [0, .735, .01]);
  k.both((s, side) => {
    k.joint("arm" + side, "chest", flip(SHOULDER, s)).joint("fore" + side, "arm" + side, flip(ELBOW, s)).joint("ear" + side, "head", [s * .185, .885, .01], false, [s, .15, -.2]);
    k.joint("leg" + side, "hips", flip(HIP, s), false, [0, -1, 0]).joint("shin" + side, "leg" + side, flip(KNEE, s)).joint("foot" + side, "shin" + side, flip(ANKLE, s));
  });
  k.joint("cap", "head", [.010, 1.15, -.09], false, [.1, -.2, -1]).joint("scarf", "chest", [.070, .725, -.10]).joint("scarf2", "scarf", [.110, .725, -.27]);
  const body = torso(k);
  limbs(k), knife(k.on("foreR")), head(k), cap(k), scarf(k), clothes(k, body);
  return k.creature("gd2-goblin", 1.3, biped({
    speed: 2.6 / .74, step: .56, duty: .42, lift: .17, bob: .05, sway: .012, lean: 24, twist: 13, swing: 46, crouch: .02, nod: 4, look: 18, idle: 1.3,
    arms: { both: { arm: [10, 0, -8], fore: [-58, 0, 0] } },
    extra(p, t, wave, still) {
      p.scarf = [still ? -50 + wave(t) * 5 : -12 + wave(t * 2) * 12, wave(t, .2) * 12, 0];
      p.scarf2 = [still ? -24 + wave(t, .8) * 8 : wave(t * 2, .75) * 22, wave(t, 0) * 16, 0];
      p.cap = [still ? wave(t, .3) * 3 : 10 + wave(t * 2, .3) * 12, wave(t, .1) * (still ? 3 : 7), 0];
      for (const [s, side] of [[1, "L"], [-1, "R"]]) p["ear" + side] = [0, s * (still ? wave(t, .2) * 2 : 10 + wave(t * 2, .4) * 6), s * (still ? wave(t, .5) * 2 : wave(t * 2, .2) * 7)];
    }
  }));
}
