// The undead: skeleton, ghoul, wraith, necromancer, death knight, revenant.
import { biped, floater, METAL, GLOW } from "./kit.js";
import { Cut, between, corners, flip, hoop, hoops, levels, minus, plus, unit } from "./cut.js";
import { TAU, TOOTH, band, boot, brow, ear, eye, figure, fingers, flesh, fold, foot, mirrored, palm } from "./figure.js";
import { blade, bone, cape, crystal, face, flap, forged, greave, grip, horn, limbs, line, littleSkull, mantle, oval, patch, pauldron, ribs, robe, skull, sleeve, spine, swing, trunk } from "./outfit.js";

const IVORY = 0xd9cfae, PALE = 0xf5eccd;

// Bones down to the hands and feet; a hand that holds something is closed.
function bones(k, color, tip, { r = 1, size = .9, claw = tip, foot: f = [.86, .9, .92], hands = true }) {
  const { arm, fore, hand, leg, shin, foot: ankle } = k.b;
  return k.both((s, side) => {
    const at = p => flip(p, s), kneecap = [shin[0], shin[1] + .004, shin[2] + .030 * r];
    bone(k.on("leg" + side), color, at(plus(leg, [0, .01, 0])), at(plus(shin, [0, .012, 0])), .032 * r);
    bone(k.on("shin" + side), color, at(plus(shin, [0, -.012, 0])), at(plus(ankle, [0, .012, 0])), .028 * r);
    k.ball(tip, at(kneecap), [.030 * r, .034 * r, .020 * r]);
    if (f) foot(k.on("foot" + side), s, ankle, color, claw, f);
    bone(k.on("arm" + side), color, at(arm), at(fore), .030 * r);
    const palmed = palm(fore, hand, size);
    bone(k.on("fore" + side), color, at(fore), at(plus(hand, palmed.reach, .01)), .026 * r);
    if (hands) fingers(k, s, palmed, color, false, claw);
  });
}
// A pelvis: a bowl with two wings.
const pelvis = (k, color, y, r = 1) => {
  k.on("hips").limb(color, [[0, y - .055, -.01], [0, y - .02, -.012], [0, y + .015, -.02], [0, y + .055, -.03]], [[.040, .045], [.075, .058], [.066, .050], [.036, .034]].map(a => a.map(v => v * r)), { n: 12 });
  k.both(s => k.limb(color, [[.030, y - .030, .040], [.085, y - .010, .030], [.128, y + .040, -.005], [.108, y + .072, -.050], [.045, y + .050, -.070]].map(p => flip(p.map((v, i) => i === 1 ? v : v * r), s)), [[.022, .016], [.036, .020], [.040, .017], [.030, .017], [.022, .016]], { n: 7, ref: [0, 1, 0], soft: 1 }));
};

export function skeleton() {
  const k = figure({ hips: [0, .42, 0], chest: [0, .56, 0], head: [0, .84, .05], arm: [.2, .77, 0], fore: [.29, .58, -.01], hand: [.31, .4, .08], leg: [.095, .42, 0], shin: [.11, .23, .03], foot: [.115, .06, 0] });
  const iron = 0x7c8894, shine = 0xaab5bf, rust = 0xa7502a, cloth = 0x9c2a2e, belt = 0x5a3620;
  bones(k, IVORY, PALE, {});
  pelvis(k, IVORY, .425);
  band(k, belt, [0, .462, -.012], .118, .022, 20, 5, { deep: .74, uneven: .08 });
  k.limb(0x8a929a, [[0, .462, .062], [0, .462, .094]], [[.034, .034], [.026, .026]], { n: 8, ref: [0, 1, 0], mat: METAL });
  flap(k, cloth, [0, .468, .085], 0, .100, .25);
  flap(k, cloth, [0, .468, -.105], 180, .100, .25);
  // Ribs round the dark, on a spine that bends.
  k.on("hips", "chest", .12);
  spine(k, IVORY, [[0, .44, -.03], [0, .55, -.055], [0, .68, -.060], [0, .79, -.040], [0, .87, .01]], .036);
  k.on("chest").limb(0x33262b, [.535, .60, .70, .775].map(y => [0, y, .010]), [[.060, .045], [.105, .070], [.110, .075], [.065, .045]], { n: 14, jitter: 0, soft: 1, ref: [1, 0, 0] });
  ribs(k, IVORY, [[.560, .118, .100], [.612, .148, .124], [.664, .162, .134], [.716, .160, .130], [.764, .135, .108]]);
  k.limb(PALE, [[0, .555, .108], [0, .60, .130], [0, .69, .140], [0, .765, .116]], [[.012, .010], [.020, .013], [.027, .014], [.034, .016]], { n: 7, ref: [1, 0, 0], soft: 1 });
  k.both(s => k.limb(PALE, [[0, .790, .085], [.07, .806, .080], [.14, .806, .040], [.20, .795, .0]].map(p => flip(p, s)), [.018, .017, .018, .024], { n: 7, soft: 1 }));
  k.both((s, side) => pauldron(k.on("arm" + side), s, [.225, .800, 0], [.105, .105], iron, shine, rust));
  // A round shield of planks.
  const turn = [0, 62, 0], sx = Math.sin(62 * Math.PI / 180), cx = Math.cos(62 * Math.PI / 180), R = .212, spot = (u, v, z) => [.40 + sx * z + cx * u, .46 + v, .11 + cx * z - sx * u];
  const disc = (r, z, n = 16) => Array.from({ length: n }, (_, i) => spot(Math.cos(i / n * TAU) * r, Math.sin(i / n * TAU) * r, z));
  k.on("foreL");
  for (let i = -2; i <= 2; i++) {
    const high = u => Math.sqrt(R * R - u * u), bow = (u, v) => .040 - (u * u + v * v) * .62, a = Math.max(-R * .97, (i - .48) * .088), b = Math.min(R * .97, (i + .48) * .088);
    k.skin([0x9a5a2a, 0xb06e38, 0x8f5427][(i + 5) % 3], [-1, -.5, 0, .5, 1].map(t => [[a, high(a) * t], [(a + b) / 2, high((a + b) / 2) * t], [b, high(b) * t]]).map(r => [...r.map(([u, v]) => spot(u, v, bow(u, v))), ...r.reverse().map(([u, v]) => spot(u, v, -.02))]), { jitter: .2 });
  }
  k.ring(iron, spot(0, 0, .004), .214, .028, { n: 28, m: 6, rot: turn, mat: METAL });
  k.skin(rust, [disc(.082, .024), disc(.080, .046), disc(.062, .058), disc(.054, .078), disc(.032, .096), [spot(0, 0, .102)]], { mat: METAL });
  for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * TAU, r = .214; k.ball(shine, spot(Math.cos(a) * r, Math.sin(a) * r, .034), .014, { mat: METAL, detail: 0 }); }
  sword(k.on("foreR"), grip(palm(k.b.fore, k.b.hand, .9), -1), belt, rust, 0xb8c2c8);
  // An iron hat over the skull.
  skull(k, IVORY, 0xfff8e0, 0xff5a3c);
  const hat = { n: 24, at: [0, 0, .05], mat: METAL };
  k.loft(iron, [[1.066, .200, .205], [1.040, .262, .268], [1.036, .280, .288], [1.046, .284, .292], [1.066, .262, .268], [1.092, .214, .220], [1.108, .206, .212], [1.150, .190, .196], [1.192, .152, .158], [1.222, .098, .102], [1.238, .034, .036]], { ...hat, tip: 0xa3afba });
  k.skin(rust, Array.from({ length: 28 }, (_, i) => { const a = i / 28 * TAU; return [[1.0, 1.090], [1.055, 1.094], [1.055, 1.122], [1.0, 1.128]].map(([r, y]) => [Math.sin(a) * .206 * r, y, .05 + Math.cos(a) * .212 * r]); }), { wrap: true, mat: METAL });
  k.limb(rust, [[0, 1.100, .262], [0, 1.158, .232], [0, 1.214, .172], [0, 1.246, .100], [0, 1.256, .04], [0, 1.246, -.03], [0, 1.206, -.100], [0, 1.150, -.142], [0, 1.100, -.160]], [[.020, .012], [.026, .015], [.032, .015], [.036, .015], [.038, .015], [.036, .015], [.030, .015], [.024, .014], [.018, .012]], { n: 8, ref: [0, 1, .2], mat: METAL });
  return k.creature("gd2-skeleton", 1.3, biped({
    speed: 1.8, step: .44, duty: .56, lift: .12, bob: .03, sway: .025, lean: 5, twist: 9, roll: 6, swing: 26, nod: 6, idle: 1.9,
    arms: { L: { arm: [-10, 0, 12], fore: [-40, 0, 0], swing: .5 }, R: { arm: [2, 0, 12], fore: [-30, 0, 0] } },
    rest: { head: [-10, 60, 0], armL: [0, 0, 84], armR: [10, 0, -70], legL: [-4, 0, 16], legR: [0, 0, -20], shinL: [4, 0, 0], shinR: [2, 0, 0] }
  }));
}
// An old sword with bites out of its edge.
function sword(k, at, leather, guard, steel) {
  k.skin(leather, [-.075, -.05, -.02, .01, .04, .06].map((y, i) => hoop(at(0, y), at.up, i % 2 ? .021 : .017, i % 2 ? .021 : .017, 8, at.edge)));
  k.ball(guard, at(0, -.088), .026, { mat: METAL });
  k.limb(guard, [-.095, -.06, 0, .06, .095].map(x => at(x, .066 + x * x * 1.6)), [.020, .015, .018, .015, .020], { n: 8, mat: METAL });
  const w = .044, L = .47;
  blade(k, steel, at, [[-w, .075], [w, .075], [w * 1.04, .20], [w * 1.0, .255], [w * .62, .272], [w * 1.0, .30], [w * .98, .40], [w * .58, .418], [w * .92, .44], [w * .50, L + .03], [-w * .10, L + .085], [-w * .70, L], [-w * .98, .40], [-w * .72, .345], [-w * 1.02, .32], [-w, .20]], .013);
}

const GHOUL = mirrored([
  [.790, [[0, .100], [.046, .092], [.076, .06], [.084, .01], [.070, -.05], [.042, -.09], [0, -.105]]],
  [.835, [[0, .235], [.070, .215], [.135, .15], [.155, .06], [.140, -.05], [.09, -.13], [0, -.155]]],
  [.885, [[0, .256], [.090, .234], [.175, .162], [.195, .06], [.180, -.07], [.115, -.16], [0, -.185]]],
  [.935, [[0, .240], [.090, .226], [.190, .162], [.222, .05], [.205, -.08], [.130, -.18], [0, -.205]]],
  [.985, [[0, .222], [.070, .192], [.170, .146], [.215, .05], [.205, -.085], [.130, -.185], [0, -.212]]],
  [1.045, [[0, .250], [.090, .236], [.180, .165], [.210, .04], [.200, -.085], [.125, -.18], [0, -.200]]],
  [1.105, [[0, .190], [.080, .175], [.145, .120], [.170, .02], [.160, -.075], [.100, -.145], [0, -.162]]],
  [1.145, [[0, .105], [.045, .096], [.085, .065], [.100, .005], [.092, -.045], [.058, -.085], [0, -.095]]]
], 30);
export function ghoul() {
  const skin = 0x748868, pale = 0xa9b184, dark = 0x44543c, claw = 0xd8cfae, wrap = 0x9a5a2c, orange = 0xc4622a;
  const k = figure({ hips: [0, .40, 0], chest: [0, .53, 0], head: [0, .80, .02], arm: [.168, .70, 0], fore: [.270, .565, -.02], hand: [.335, .42, .05], leg: [.088, .40, 0], shin: [.118, .235, .035], foot: [.120, .08, -.02] });
  k.both((s, side) => k.joint("ear" + side, "head", [s * .205, .98, .01], false, [s, .15, -.2]));
  limbs(k, skin, claw, { arm: 1.12, leg: 1.05, hand: 1.06, foot: [1.02, 1.02, 1.0] });
  trunk(k, (c, n) => n[2] > .70 && c[1] > .43 && c[1] < .68 ? pale : skin, [[.345, .112, .098], [.40, .146, .130, .008], [.465, .156, .148, .018], [.53, .152, .140, .014], [.61, .164, .126, .004], [.69, .156, .112, -.004], [.74, .112, .092, 0], [.78, .080, .076, .004], [.85, .074, .070, .01]]);
  // A belly button, ribs that show, and a scar.
  k.on("hips", "chest", .16);
  k.both(s => [.585, .625].forEach((y, i) => fold(k, s, 0x5b6d50, [[.060, y, .138 - i * .004], [.095, y + .012, .122 - i * .004], [.135, y + .028, .078], [.150, y + .040, .030]], .007)));
  const head = [[[0, .775, .02]], ...levels(GHOUL, [0, .5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 7]), [[0, 1.158, .005]]];
  k.on("head").skin((c, n) => c[1] < .87 && n[2] > .5 ? pale : skin, head);
  const skull = k.parts.at(-1);
  k.limb((c, n) => c[2] > .33 && n[1] > -.2 ? pale : skin, [[0, 1.020, .190], [0, 1.012, .250], [0, .990, .306], [0, .958, .338], [0, .930, .330]], [[.030, .028], [.040, .038], [.050, .044], [.045, .036], 0], { n: 12, ref: [1, 0, 0], soft: 1 });
  const grin = (u, h) => { const y = .872 + .050 * u * u, t = h * (1 - Math.abs(u) ** 2.6); return [u * .150, y + t]; }, steps = [-1, -.75, -.5, -.25, 0, .25, .5, .75, 1];
  patch(k, skull, 0x35101a, [...steps.map(u => grin(u, .024)), ...steps.slice(1, -1).reverse().map(u => grin(u, -.030))], .004);
  k.limb(dark, steps.map(u => face(k, skull, u * .146, .872 + .050 * u * u - .034 * (1 - Math.abs(u) ** 2.6), .001)), steps.map(u => .013 - .007 * u * u), { n: 6 });
  for (const [u, w, h] of [[-.72, .013, .036], [-.36, .012, .030], [.10, .011, .026], [.50, .012, .032], [.80, .012, .036], [-.52, .011, -.028], [-.16, .011, -.026], [.30, .011, -.028], [.66, .011, -.026]]) {
    const [x, y] = grin(u, h > 0 ? -.030 : .024), a = face(k, skull, x, y, .004), b = face(k, skull, x, y + h * .5, .013);
    k.limb(TOOTH, [a, b, face(k, skull, x, y + h, .014)], [w, w * .8, 0], { n: 5, jitter: .02 });
  }
  k.both((s, side) => {
    eye(k, s, [.098, .992, .182], [.40, .05, 1], 1.16, 0xffe6a0, { blank: true, ink: 0x141c10, lid: [[-.052, -.022], [-.034, .010], [.010, .024], [.038, .032], [.054, .034], [.050, .006], [.020, -.020], [-.022, -.030]] });
    brow(k, s, dark, [[.010, .240, 1.006, .014, .022], [.048, .236, 1.020, .021, .032], [.092, .218, 1.040, .025, .034], [.144, .172, 1.060, .022, .026], [.204, .092, 1.076, .008, .008]]);
    fold(k, s, dark, [[.044, .960, .206], [.086, .952, .206], [.130, .962, .184], [.168, .984, .146]], .010);
    k.ball(skin, [s * .150, .915, .150], [.058, .036, .040], { tip: pale });
    ear(k.on("head", "ear" + side, .1), s, [[[.186, .970, .010], [0, 1, -.25], .046, .018], [[.240, .990, -.002], [-.12, 1, -.52], .076, .022], [[.300, 1.012, -.018], [-.22, 1, -.75], .094, .023], [[.366, 1.045, -.038], [-.24, 1, -.78], .084, .021], [[.436, 1.088, -.062], [-.25, 1, -.80], .058, .016], [[.505, 1.134, -.088], [-.25, 1, -.80], .028, .009]], [.572, 1.176, -.114], skin, 0xb0563c);
    k.on("head").ball(dark, [s * .10, 1.120 - (s > 0 ? 0 : .02), .085], [.024, .012, .024]);
  });
  // A rag round the neck, its knot behind.
  k.on("chest");
  const rag = (c, n) => n[1] > .6 ? 0xdc8244 : orange;
  band(k, rag, [0, .775, .006], .112, .036, 20, 6, { tilt: .016, deep: .96, uneven: .10 });
  band(k, rag, [0, .735, .008], .128, .028, 20, 6, { tilt: -.012, deep: .92, uneven: -.10 });
  k.ball(orange, [.02, .752, -.140], [.040, .036, .030], { tip: 0xdc8244 });
  flap(k, orange, [.045, .752, -.140], 168, .055, .20, { lean: .30 });
  flap(k, orange, [-.015, .750, -.140], 196, .045, .14, { lean: .45 });
  // A ragged skirt on a rope, and rags round the wrists and one shin.
  skirt(k, 0x8a4f26, 0x6b3a1c, .425, [.158, .142], .155, i => [0, .05, -.02, .03, -.035, .04][i % 6]);
  band(k.on("hips"), 0xb08a54, [0, .432, .008], .156, .020, 24, 5, { deep: .92, uneven: .12 });
  k.limb(0x5b3218, [[.110, .446, .125], [.112, .436, .140], [.114, .395, .152], [.112, .375, .140]], [0, .030, .032, 0], { n: 7 });
  k.both((s, side) => {
    const joints = [k.b.arm, k.b.fore, k.b.hand];
    flesh(k.on("fore" + side), wrap, joints, [[1.56, .056], [1.58, .066], [1.70, .068], [1.72, .060], [1.74, .066], [1.86, .062], [1.90, .052]], s, { n: 12 });
  });
  return k.creature("gd2-ghoul", 1.3, biped({
    speed: 1.88, step: .46, duty: .54, lift: .13, bob: .04, sway: .02, lean: 17, twist: 11, roll: 5, swing: 30, crouch: .02, nod: 6, look: 14, idle: 1.7,
    arms: { both: { arm: [-14, 0, 2], fore: [-46, 0, 0] } },
    extra(p, t, wave, still) { for (const [s, side] of [[1, "L"], [-1, "R"]]) p["ear" + side] = [0, s * (still ? wave(t, .2) * 2 : 8 + wave(t * 2, .4) * 5), s * (still ? wave(t, .5) * 2 : wave(t * 2, .2) * 6)]; }
  }));
}
// A short skirt: `long` down from `y`, its hem as ragged as `cut` says.
function skirt(k, color, tip, y, [rx, rz], long, cut) {
  const n = 24, ring = (t, r = 0, rag) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, q = 1 + .22 * t + .025 * t * Math.cos(a * 6) - r; return [Math.sin(a) * rx * q, y - long * t + (rag ? cut(i) : 0), .008 + Math.cos(a) * rz * q]; });
  k.on("hips").skin(c => c[1] < y - long * .72 ? tip : color, [ring(-.02), ring(.35), ring(.7), ring(1, 0, true), ring(1, .06, true), ring(0, .1)], { wrap: true });
}

export function wraith() {
  const k = new Cut(), cloth = 0x1f4d63, light = 0x3f87a0, dark = 0x12303f, ghost = 0x8ff4ff;
  k.joint("root", null, [0, 0, 0]).joint("hips", "root", [0, .42, 0]).joint("chest", "hips", [0, .58, 0], false, [0, 1, 0]).joint("head", "chest", [0, .84, .04]);
  k.both((s, side) => k.joint("arm" + side, "chest", [s * .18, .77, .03]).joint("fore" + side, "arm" + side, [s * .31, .62, .06]));
  // Torn strips round the hem, each on its own hinge.
  const N = 7, strips = Array.from({ length: N }, (_, i) => i / N * TAU + .45);
  strips.forEach((a, i) => k.joint("rag" + i, "hips", [Math.sin(a) * .15, .4, Math.cos(a) * .15]));
  const round = (y, x, z, n, folds = 0, hem) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, r = 1 + folds * Math.cos(a * n / 4); return [Math.sin(a) * x * r, y + (hem ? hem(i) : 0), Math.cos(a) * z * r]; });
  const torn = i => [0, .05, -.03, .035, -.015, .055, -.045, .03][i % 8];
  k.on("hips", "chest", .16).skin(cloth, [round(.17, .13, .12, 24, .06, torn), round(.21, .175, .16, 24, .06, torn), round(.30, .195, .180, 24, .05), round(.40, .185, .172, 24, .035), round(.50, .165, .150, 24, .02), round(.60, .180, .150, 24), round(.70, .205, .155, 24), round(.79, .190, .145, 24), round(.86, .115, .110, 24)], { tip: light });
  strips.forEach((a, i) => flap(k.on("rag" + i), i % 2 ? cloth : dark, [Math.sin(a) * .176, .43, Math.cos(a) * .160], a / TAU * 360, .098, .36 + (i * 37 % 5) * .035, { ragged: [[.30, .16, .34, .02, .22, .05, .36], [.10, .30, .02, .20, .08, .34, .24]][i % 2], lean: .20, flare: -.12 }));
  // A mantle with a torn hem, a chain over it.
  k.on("chest").skin(c => c[1] < .72 ? dark : cloth, [round(.67, .272, .212, 32, .02, i => torn(i) * .8), round(.73, .262, .204, 32, .02), round(.79, .230, .178, 32), round(.85, .165, .145, 32), round(.90, .110, .110, 32), round(.885, .10, .10, 32), round(.72, .235, .175, 32), round(.68, .252, .192, 32, .02, i => torn(i) * .8)], { wrap: true, edge: 100 });
  k.skin(0x8d9aa3, Array.from({ length: 48 }, (_, i) => { const a = i / 48 * TAU, r = i % 2 ? .010 : .019, x = Math.sin(a), z = Math.cos(a), y = .742 - .030 * z; return Array.from({ length: 5 }, (_, j) => { const c = Math.cos(j / 5 * TAU) * r, v = Math.sin(j / 5 * TAU) * r; return [x * (.266 + c), y + v, .008 + z * (.210 + c)]; }); }), { wrap: true, mat: METAL, edge: 100 });
  k.gem(ghost, [0, .672, .236], .042, .11);
  k.both((s, side) => {
    const joints = [[.18, .77, .03], [.31, .62, .06], [.372, .485, .19]];
    const rows = [[-.30, .072], [0, .088], [.45, .080], [.9, .082], [1.3, .098], [1.7, .122], [2.0, .142]].map(([t, r]) => [t, r]);
    const sleeve = rings => rings.map(r => r.map(p => flip(p, s))), at = t => { const i = t < 1 ? 0 : 1; return plus(joints[i], minus(joints[i + 1], joints[i]), t - i); };
    const h = hoops(rows.map(r => at(r[0])), rows.map(r => r[1]), 16, { ref: [0, 0, 1] }), way = unit(minus(joints[2], joints[1])), ragged = h.at(-1).map((p, i) => plus(p, plus(way, [0, -.6, 0]), Math.max(0, .02 + torn(i) * 1.1)));
    k.on("chest", "arm" + side, "fore" + side, .1).skin(cloth, sleeve([...h.slice(0, -1), ragged]), { tip: light, soft: 1 });
    k.on("fore" + side).skin(0x081820, sleeve([hoop(at(1.88), way, .112, .112, 16, [0, 0, 1]), hoop(at(2.0), way, .131, .131, 16, [0, 0, 1])]), { jitter: 0 });
    // A hand of light.
    const q = (d, w, n) => { const across = [.35, .55, -.45], out = [.2, .75, .55]; return flip(plus(plus(plus(at(2), way, d), across, w), out, n), s); }, glow = { mat: GLOW, n: 6, soft: 1 };
    k.limb(ghost, [q(-.03, 0, 0), q(.03, 0, .004), q(.08, 0, .010), q(.105, 0, .012)], [[.030, .024], [.040, .026], [.048, .026], [.034, .020]], { ...glow, n: 8 });
    for (const w of [-.045, 0, .045]) k.limb(ghost, [q(.09, w * .9, .010), q(.140, w * 1.6, .034), q(.175, w * 1.9, .026), q(.225, w * 2.1, -.012)], [.018, .016, .012, 0], glow);
    k.limb(ghost, [q(.03, -.04, .010), q(.060, -.085, .036), q(.110, -.098, .040)], [.018, .015, 0], glow);
  });
  // The hood: a shell round nothing but the dark, its tail trailing behind.
  const n = 26, peak = r => r.map(([x, y, z]) => { const t = Math.max(0, (y - 1.0) / .22); return [x * (1 - .10 * t * t), y + .030 * t * t, z]; });
  const shell = hoops([[0, .945, -.480], [0, 1.045, -.370], [0, 1.085, -.220], [0, 1.045, -.050], [0, 1.005, .110], [0, .975, .220], [0, .965, .262]], [0, [.066, .066], [.140, .134], [.218, .212], [.240, .236], [.218, .222], [.206, .212]], n, { ref: [1, 0, 0] }).map(peak);
  const mouth = (r, y, z) => peak(hoop([0, y, z], [0, -.2, 1], r, r * 1.03, n));
  const rings = [shell[0], ...[1, 2, 3, 4, 5].flatMap(i => i < 2 ? [shell[1]] : [levels(shell.slice(1), [i - 1.5])[0], shell[i]]), shell[6], mouth(.198, .960, .288), mouth(.176, .960, .282), mouth(.168, .965, .245), mouth(.164, .970, .16), mouth(.12, .975, .09), [[0, .975, .075]]], lip = (rings.length - 6) * n;
  k.on("head").skin((c, m, i) => i < lip - n ? cloth : i < lip + n ? light : 0x04080c, rings, { crisp: true, edge: 100, paint: (x, y, z) => [light, Math.max(0, Math.min(.8, (y - .95) * 3)) * (z < .24 || y > 1.1 ? 1 : 0)] });
  k.both(s => k.skin(ghost, [.150, .172].map(z => [[.020, -.020], [.046, .004], [.112, .040], [.104, .008], [.060, -.026]].map(([x, y]) => [s * x, .995 + y, z])), { mat: GLOW }));
  for (const [x, h] of [[-.072, .034], [-.036, .050], [0, .040], [.036, .050], [.072, .034]]) k.limb(ghost, [[x, .905, .170], [x, .905 - h * .5, .176], [x, .905 - h, .174]], [.012, .009, 0], { n: 5, mat: GLOW });
  return k.creature("gd2-wraith", 1.3, floater({
    lean: 16, arms: { both: { arm: [-26, 0, 12], fore: [-18, 0, 0] } },
    extra(p, t, wave, still) { strips.forEach((a, i) => { const back = Math.cos(a); p["rag" + i] = [(still ? 0 : 20) + wave(t, i * .29) * (still ? 7 : 13) * (back < 0 ? 1.2 : 1), 0, wave(t, i * .41) * 5]; }); }
  }));
}

export function necromancer() {
  const k = figure({ hips: [0, .42, 0], chest: [0, .58, 0], head: [0, .85, .05], arm: [.2, .78, .02], fore: [.31, .62, .05], hand: [.35, .52, .17], leg: [.09, .4, 0], shin: [.1, .23, .03], foot: [.11, .06, 0] });
  const cloth = 0x55278a, light = 0x8a4fc0, dark = 0x2f1450, gold = 0xe0a83a, glow = 0xc97bff, ivory = 0xeadfc0, red = 0xa22b38, wood = 0x5a3a22;
  k.joint("robe", "hips", [0, .42, 0]).joint("orb", "foreL", [.36, .74, .2]);
  k.both((s, side) => boot(k.on("foot" + side), s, k.b.foot, 0x3a2030, 0x1c1016, [1.0, .9, 1.05]));
  robe(k.on("robe"), light, cloth, [[.475, .150, .135], [.40, .178, .165], [.30, .215, .204], [.19, .250, .243], [.10, .270, .268], [.055, .275, .274]], { trim: gold, folds: .035 });
  flap(k, dark, [0, .465, .136], 0, .044, .375, { lean: .385, flare: .5, ragged: [0, 0, 0, 0, 0, 0, 0] });
  for (const y of [.17, .26, .35]) k.ball(glow, [0, y, .316 - (y - .1) * .40], [.022, .022, .014], { mat: GLOW });
  band(k.on("hips"), 0x7a1f2c, [0, .468, 0], .160, .028, 24, 6, { deep: .90 });
  k.limb(gold, [[0, .468, .150], [0, .468, .178]], [.038, .030], { n: 10, mat: METAL });
  flap(k, red, [.092, .475, .130], 24, .040, .27, { lean: .34, ragged: [0, .03, .06, .10, .06, .03, 0], hem: gold });
  k.box(0x6b4128, [-.182, .405, .082], [.052, .140, .120], { rot: [0, 0, -8], chamfer: .010 }).box(ivory, [-.187, .405, .087], [.032, .122, .124], { rot: [0, 0, -8], chamfer: 0 });
  k.box(gold, [-.208, .400, .112], [.012, .040, .060], { rot: [0, 0, -8], chamfer: 0, mat: METAL });
  trunk(k, cloth, [[.44, .148, .132], [.52, .156, .140], [.62, .182, .152], [.72, .200, .154], [.79, .180, .142], [.85, .110, .105], [.90, .085, .082]], 20);
  mantle(k, cloth, light, [[.700, .292, .232], [.750, .272, .214], [.805, .226, .184], [.860, .150, .150], [.905, .118, .122]], { trim: gold, dip: -.012 });
  k.on("chest").limb(gold, [[0, .715, .195], [0, .715, .240], [0, .715, .252]], [.060, .060, .050], { n: 14, mat: METAL });
  littleSkull(k, ivory, glow, [0, .722, .255], .24);
  const up = [.10, 1, .15];
  k.both((s, side) => {
    const { arm, fore, hand } = k.b;
    sleeve(k, s, side, [arm, fore, hand], cloth, gold, .92, { mat: METAL });
    const held = palm(plus(hand, [-.01, .02, -.1]), plus(hand, [0, -.014, .02]), .92, s > 0 ? [-.2, .3, .8] : up);
    fingers(k.on("fore" + side), s, s > 0 ? palm(plus(hand, [-.02, -.05, -.08]), plus(hand, [0, -.01, .02]), .95, [1, .2, 0]) : held, ivory, s > 0, 0x4a3542);
    if (s > 0) return;
    // A crooked staff with a horned skull on it, and a flame over that.
    const at = grip(held, s), y = [-.43, -.28, -.10, .10, .28, .42, .50];
    k.limb(wood, y.map((v, i) => at([0, .010, -.008, .006, -.010, .006, 0][i], v)), [.020, .026, .022, .027, .023, .028, .034], { n: 8, soft: 1, ref: [1, 0, 0] });
    k.limb(gold, [.455, .475, .500, .520].map(v => at(0, v)), [.034, .044, .044, .034], { n: 12, mat: METAL, ref: [1, 0, 0] });
    littleSkull(k, ivory, glow, at(0, .600, 0), .50);
    const top = at(0, .600);
    k.both(q => horn(k, 0x6d5a48, [[.07, .025, 0], [.125, .055, 0], [.160, .115, .01], [.150, .185, .03]].map(p => plus(top, flip(p, q))), .032, 0x2f2620));
    k.gem(glow, plus(top, [0, .200, 0]), .046, .15);
  });
  // The flame over the left hand.
  k.on("orb").limb(0xefc8ff, [[.36, .675, .24], [.36, .705, .24], [.36, .745, .24], [.36, .785, .24], [.36, .815, .24]], [.022, .058, .068, .046, 0], { n: 12, mat: GLOW, ref: [1, 0, 0] });
  for (let i = 0; i < 4; i++) { const at = (a, r, y) => [.36 + Math.sin(a + i * 1.571) * r, y, .24 + Math.cos(a + i * 1.571) * r]; k.limb(glow, [at(0, .045, .700), at(.25, .072, .745), at(.6, .066, .80), at(1.0, .036, .850 + i % 2 * .05)], [.026, .034, .022, 0], { n: 6, soft: 1, mat: GLOW }); }
  // A skull under a wide, crooked hat, grey hair down its sides.
  skull(k, ivory, 0xfff6dc, glow, [0, .040, .038], .925, { dark: 0x1c0c26 });
  k.both(s => { for (const [x, z, l, r] of [[.176, .085, .205, .040], [.186, .010, .235, .046], [.165, -.070, .250, .048], [.085, -.120, .240, .055]]) k.limb(0x9d96a8, [[s * x * .92, 1.030, z], [s * (x + .022), .955, z + .006], [s * (x + .030), 1.030 - l * .75, z + .022], [s * (x + .006), 1.030 - l * 1.18, z + .040]], [r * .8, r, r * .72, 0], { n: 7, soft: 1, tip: 0xc9c4d2 }); });
  const n = 32, brim = (r, y, up = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU; return [Math.sin(a) * r, y + up + (r - .19) / .17 * (.020 * Math.cos(a * 2 + .6) - .012 * Math.cos(a)), .05 + Math.cos(a) * r * .97]; });
  k.on("head").skin(c => c[1] < 1.045 && Math.hypot(c[0], c[2] - .05) < .34 ? dark : cloth, [brim(.185, 1.040), brim(.28, 1.034), brim(.352, 1.030), brim(.352, 1.050), brim(.28, 1.064), brim(.205, 1.090)], { wrap: true, tip: light, crisp: true });
  k.skin(gold, [[.346, 1.024], [.368, 1.028], [.368, 1.050], [.346, 1.056]].map(([r, y]) => brim(r, y)), { wrap: true, mat: METAL, edge: 100 });
  k.limb(cloth, [[0, 1.050, .050], [0, 1.120, .047], [.002, 1.190, .036], [.004, 1.225, .028], [.012, 1.300, -.012], [.026, 1.360, -.060], [.034, 1.385, -.085], [.055, 1.425, -.160], [.076, 1.410, -.235], [.094, 1.355, -.290]], [.206, .180, .160, .140, .116, .098, .080, .062, .036, 0], { n: 20, soft: 1, tip: light, ref: [1, 0, 0] });
  k.limb(red, [[0, 1.068, .050], [0, 1.074, .050], [0, 1.120, .048], [0, 1.128, .047]], [.196, .212, .194, .176], { n: 24, ref: [1, 0, 0] });
  k.limb(gold, [[0, 1.098, .235], [0, 1.104, .262]], [.042, .034], { n: 6, mat: METAL, ref: [0, 1, 0], turn: 0 }).gem(glow, [0, 1.096, .262], .026, .060);
  return k.creature("gd2-necromancer", 1.38, biped({
    speed: 1.65 / 1.3, step: .3, duty: .6, lift: .07, bob: .02, sway: .02, lean: 9, twist: 6, roll: 4, swing: 5, crouch: .01, idle: 2.6, look: 14,
    arms: { L: { arm: [-20, 0, 8], fore: [-22, 0, 0] }, R: { arm: [-8, 0, 6], fore: [4, 0, 0] } },
    extra(p, t, wave, still) { p.robe = [still ? 0 : 5 + wave(t * 2) * 3, wave(t) * (still ? 1 : 5), 0]; p.orb = [0, t * 120, 0, 0, wave(t * (still ? 1 : 2)) * .025, 0]; },
    rest: { robe: [-6, 0, 0], orb: [0, 0, 0, 0, -.2, 0, .05, .05] }
  }));
}

export function deathknight() {
  const k = figure({ hips: [0, .4, 0], chest: [0, .55, 0], head: [0, .87, .05], arm: [.3, .83, 0], fore: [.41, .61, 0], hand: [.42, .42, .1], leg: [.13, .4, 0], shin: [.145, .23, .02], foot: [.15, .06, -.01] });
  const steel = 0x46536f, light = 0x8092b5, dark = 0x262c40, gold = 0xd9a03a, fire = 0xff5340, hot = 0xffa07a, cloth = 0x8c1d2e, bright = 0xc23440, black = 0x0d0a12;
  cape(k, cloth, bright, [.90, -.17], .37, .76, 0x5c1220);
  limbs(k, dark, null, { arm: 1.55, leg: 1.42, feet: false, hand: 1.30, loose: () => false });
  k.both((s, side) => {
    const joints = [k.b.arm, k.b.fore, k.b.hand];
    greave(k, s, side, steel, light, gold, .092, [.170, .100, .275]);
    forged(k, () => {
      k.on("fore" + side);
      flesh(k, steel, joints, [[1.18, .086], [1.20, .102], [1.30, .104], [1.74, .078], [1.90, .092], [1.94, .080]], s, { n: 14 });
      const elbow = flip(plus(k.b.fore, [.02, .0, -.05]), s);
      k.limb(steel, [plus(elbow, [0, 0, .02]), elbow, plus(elbow, [s * .02, 0, -.035]), plus(elbow, [s * .035, .01, -.075])], [.070, .072, .044, 0], { n: 10 });
      const hand = palm(k.b.fore, k.b.hand, 1.30);
      k.limb(steel, [-.02, .05, .085].map(d => flip(hand(d, 0, -.018), s)), [[.052, .036], [.058, .036], [.050, .024]], { n: 10, ref: flip(hand.across, s) });
    }, light);
    pauldron(k.on("arm" + side), s, [.345, .860, 0], [.186, .194], steel, light, gold, 17);
    pauldron(k, s, [.372, .790, 0], [.150, .162], steel, light, gold, 30);
    for (const [from, to, r] of [[[.36, .92, 0], [.505, 1.125, -.03], .050], [[.43, .885, .08], [.565, .985, .115], .036], [[.43, .885, -.08], [.565, .985, -.125], .036]]) k.limb(light, [between(from, to, -.1), between(from, to, .12), plus(between(from, to, .55), [.012, -.012, 0]), to].map(p => flip(p, s)), [r * 1.1, r, r * .55, 0], { n: 9, mat: METAL, soft: 1 });
  });
  k.on("hips").limb(dark, [[0, .31, 0], [0, .36, 0], [0, .45, 0], [0, .52, 0]], [[.150, .125], [.182, .155], [.186, .152], [.168, .140]], { n: 18, ref: [1, 0, 0], soft: 1 });
  forged(k, () => { for (const [x, a, z] of [[.082, 12, .150], [.182, 62, .060], [.168, 122, -.080], [.070, 168, -.135]]) k.both(s => flap(k, steel, [s * x, .470, z], s * a, .080, .21, { lean: .30, hem: gold, ragged: [-.26, -.10, 0, .05, 0, -.10, -.26] })); }, light);
  flap(k, cloth, [0, .470, .172], 0, .052, .30, { lean: .16, hem: bright, ragged: [-.16, -.06, .02, .08, .02, -.06, -.16] });
  k.skin(gold, [[-.030, 1], [-.022, 1.09], [.022, 1.09], [.030, 1]].map(([y, q]) => hoop([0, .478 + y, 0], [0, 1, 0], .192 * q, .160 * q, 24, [1, 0, 0])), { wrap: false, ends: [false, false], mat: METAL });
  k.limb(gold, [[0, .478, .150], [0, .478, .188], [0, .478, .196]], [.044, .044, .034], { n: 6, mat: METAL, ref: [0, 1, 0], turn: 0 });
  // The breastplate, its trims laid on it, and a stone that burns.
  k.on("chest").loft(steel, [[.480, .172, .142], [.530, .176, .150, 0, .004], [.600, .222, .186, 0, .012], [.690, .264, .212, 0, .016], [.770, .272, .206, 0, .008], [.835, .238, .176], [.880, .170, .145], [.905, .150, .135]], { n: 26, square: .88, mat: METAL, tip: light });
  const plate = k.parts.at(-1);
  k.loft(steel, [[.880, .150, .140], [.900, .168, .158], [.950, .172, .165], [.955, .150, .145]], { n: 20, mat: METAL, tip: light });
  k.both(s => {
    line(k, plate, gold, [[0, .565], [.08, .590], [.16, .650], [.225, .745]].map(p => flip([...p, 0], s)), .015, { mat: METAL, ref: [0, 1, 0] });
    line(k, plate, gold, [[.055, .858], [.11, .800], [.17, .770], [.245, .775]].map(p => flip([...p, 0], s)), .012, { mat: METAL, ref: [0, 1, 0] });
    line(k, plate, fire, [[.050, .725], [.10, .745], [.150, .790], [.195, .835]].map(p => flip([...p, 0], s)), .013, { mat: GLOW, taper: true });
  });
  line(k, plate, light, [[0, .505], [0, .56], [0, .63]], .012, { mat: METAL });
  const heart = face(k, plate, 0, .705, 0);
  k.limb(gold, [[0, 0, -.02], [0, 0, .014], [0, 0, .024]].map(p => plus(heart, p)), [.078, .078, .062], { n: 6, mat: METAL, ref: [0, 1, 0], turn: 0 });
  k.limb(fire, [[0, 0, .010], [0, 0, .034], [0, 0, .050]].map(p => plus(heart, p)), [.056, .050, .024], { n: 6, mat: GLOW, ref: [0, 1, 0], turn: 0, edge: 30 });
  // A great sword with a line of fire in it.
  const at = grip(palm(k.b.fore, k.b.hand, 1.30, [.05, .45, 1]), -1), w = .070, L = .76;
  k.on("foreR").skin(0x2c1a20, [-.115, -.08, -.04, 0, .04, .075].map((y, i) => hoop(at(0, y), at.up, i % 2 ? .027 : .022, i % 2 ? .027 : .022, 8, at.edge)));
  k.ball(gold, at(0, -.135), .038, { mat: METAL }).limb(gold, [[-.170, .125], [-.120, .100], [-.05, .092], [0, .096], [.05, .092], [.120, .100], [.170, .125]].map(p => at(...p)), [.012, .024, .024, .034, .024, .024, .012], { n: 9, mat: METAL });
  k.ball(fire, at(0, .096, .030), .020, { mat: GLOW }).ball(fire, at(0, .096, -.030), .020, { mat: GLOW });
  blade(k, 0x6a789a, at, [[-w * .9, .10], [w * .9, .10], [w * .82, .30], [w * 1.25, .385], [w * .86, .45], [w * .92, L - .06], [w * .5, L + .02], [0, L + .10], [-w * .5, L + .02], [-w * .92, L - .06], [-w * .86, .45], [-w * 1.25, .385], [-w * .82, .30]], .018);
  k.limb(fire, [.15, .22, .45, .64, .76].map(y => at(0, y)), [[.010, .021], [.016, .023], [.013, .023], [.012, .023], [.003, .018]], { n: 6, ref: at.edge, mat: GLOW });
  // The helmet: eyes in a slit, a bar down the nose, horns, and a crest.
  k.on("head").loft(steel, [[.870, .135, .140, 0, .075], [.890, .165, .180, 0, .072], [.940, .188, .206, 0, .068], [1.010, .197, .213, 0, .062], [1.070, .196, .210, 0, .060], [1.130, .174, .186, 0, .054], [1.175, .132, .142, 0, .049], [1.205, .076, .082, 0, .045], [1.216, .020, .022, 0, .042]], { n: 26, mat: METAL, tip: light });
  const helm = k.parts.at(-1), mirror = list => [...list, ...list.slice().reverse().map(p => flip([...p, 0], -1)).filter(p => p[0])];
  patch(k, helm, black, corners(mirror([[0, .992], [.06, .994], [.130, 1.002], [.172, 1.020], [.172, 1.050], [.120, 1.056], [.05, 1.048], [0, 1.040]].map(p => p)).map(p => [p[0], p[1]]), 30), .004);
  k.both(s => {
    patch(k, helm, hot, [[.036, 1.006], [.070, 1.008], [.125, 1.018], [.158, 1.036], [.150, 1.046], [.095, 1.040], [.036, 1.022]].map(p => flip([...p, 0], s)), .009, { mat: GLOW });
    for (const [y, l] of [[.968, .055], [.940, .050], [.912, .042]]) patch(k, helm, black, [[.045, y - .007], [.045 + l, y - .001], [.055 + l, y + .006], [.045 + l, y + .012], [.045, y + .007]].map(p => flip([...p, 0], s)), .003);
    line(k, helm, light, [[.030, .985], [.090, .984], [.150, .993], [.182, 1.010]].map(p => flip([...p, 0], s)), .009, { mat: METAL });
    horn(k, 0xe6d8b8, [[.165, 1.105, .055], [.245, 1.115, .045], [.325, 1.160, .055], [.372, 1.250, .090], [.360, 1.340, .135], [.325, 1.400, .175]].map(p => flip(p, s)), .060, 0x4a3230);
    k.limb(gold, [[.182, 1.108, .054], [.198, 1.110, .052], [.222, 1.112, .049], [.232, 1.113, .048]].map(p => flip(p, s)), [.060, .070, .068, .056], { n: 14, mat: METAL });
  });
  k.limb(light, [[0, 1.110], [0, 1.050], [0, .985], [0, .900]].map(([x, y], i) => face(k, helm, x, y, .008)), [[.020, .022], [.024, .024], [.022, .022], [.012, .014]], { n: 8, ref: [1, 0, 0], soft: 1, mat: METAL });
  k.loft(gold, [[1.074, .200, .214, 0, .060], [1.078, .208, .222, 0, .060], [1.106, .200, .213, 0, .057], [1.110, .188, .201, 0, .057]], { n: 26, mat: METAL });
  k.limb(gold, [[0, 1.120, .238], [0, 1.180, .190], [0, 1.218, .110], [0, 1.224, .040], [0, 1.206, -.030], [0, 1.150, -.095], [0, 1.080, -.140]], [.014, .020, .023, .024, .023, .020, .014], { n: 8, mat: METAL });
  [[.195, 1.185, .13, 24], [.135, 1.215, .17, 10], [.065, 1.228, .205, -4], [-.010, 1.222, .215, -18], [-.075, 1.185, .215, -34], [-.120, 1.125, .205, -52], [-.150, 1.055, .180, -72]].forEach(([z, y, l, a]) => {
    const up = [0, Math.cos(a * Math.PI / 180), Math.sin(a * Math.PI / 180)], back = [0, -.35 * up[2] - .2, -.7];
    k.limb((c, n) => bright, [[0, 0], [.35, .02], [.72, .10], [1.05, .26]].map(([u, b]) => plus(plus([0, y - .012, z], up, l * u), back, l * b)), [[.026, .046], [.040, .058], [.033, .044], 0], { n: 9, ref: [1, 0, 0], soft: 1, tip: 0xff5a4a });
  });
  return k.creature("gd2-deathknight", 1.36, biped({
    speed: 1.8 / 1.5, step: .42, duty: .6, lift: .1, bob: .028, sway: .03, lean: 6, twist: 8, roll: 4, swing: 19, heavy: 1.15, death: "front", idle: 2.6, look: 10,
    arms: { L: { arm: [0, 0, 8], fore: [-22, 0, 0] }, R: { arm: [2, 0, 12], fore: [-22, 0, 0], swing: .7 } }, extra: swing
  }));
}

export function revenant() {
  const k = figure({ hips: [0, .44, 0], chest: [0, .58, 0], head: [0, .87, .06], arm: [.26, .82, 0], fore: [.37, .62, -.01], hand: [.39, .45, .1], leg: [.11, .44, 0], shin: [.125, .25, .03], foot: [.13, .06, -.01] });
  const ice = 0x4db9e6, frost = 0xc4f0ff, pale = 0xe4f6fb, steel = 0x4a6f8c, light = 0x86b3cc, dark = 0x223c54, glow = 0x7df0ff, cloth = 0x24557a, bright = 0x4d95bd;
  cape(k, cloth, bright, [.88, -.16], .37, .78, 0x173a56);
  bones(k, pale, 0xffffff, { r: 1.35, foot: null, hands: false });
  k.both((s, side) => {
    const { arm, fore, hand, leg, shin, foot: ankle } = k.b;
    greave(k, s, side, steel, light, light, .080, [.155, .095, .270]);
    crystal(k.on("shin" + side), glow, [s * .127, .285, .100], [s * .140, .400, .175], .034);
    forged(k, () => {
      flesh(k.on("leg" + side), steel, [leg, shin, ankle], [[.12, .068], [.14, .084], [.40, .088], [.66, .070], [.68, .058]], s, { n: 14 });
      flesh(k.on("fore" + side), steel, [arm, fore, hand], [[1.20, .062], [1.22, .080], [1.34, .082], [1.78, .060], [1.90, .068], [1.93, .054]], s, { n: 14 });
    }, light);
    crystal(k, glow, [s * .425, .555, .02], [s * .515, .675, -.035], .032);
    fingers(k, s, s > 0 ? palm(fore, hand, 1.12) : palm(plus(hand, [-.02, .05, -.1]), hand, 1.12, [.18, .80, .55]), pale, s > 0, dark);
    pauldron(k.on("arm" + side), s, [.305, .862, 0], [.166, .176], steel, light, ice, 18);
    for (const [x, z, l, r] of [[0, 0, .33, .052], [.05, .1, .22, .040], [.05, -.1, .24, .042], [-.05, -.06, .24, .038]]) crystal(k, ice, [s * (.31 + x), .885, z], [s * (.4 + x * 3), .89 + l, z * 1.7], r, { tip: frost });
  });
  pelvis(k, pale, .445, 1.1);
  k.on("hips").limb(dark, [[0, .37, -.005], [0, .42, 0], [0, .49, 0], [0, .52, 0]], [[.120, .100], [.148, .122], [.150, .118], [.120, .095]], { n: 16, ref: [1, 0, 0], soft: 1 });
  k.skin(light, [[-.026, .98], [-.018, 1.08], [.018, 1.08], [.026, .98]].map(([y, q]) => hoop([0, .482 + y, 0], [0, 1, 0], .162 * q, .130 * q, 22, [1, 0, 0])), { ends: [false, false], mat: METAL });
  k.limb(light, [[0, .482, .120], [0, .482, .152], [0, .482, .160]], [.044, .044, .034], { n: 6, mat: METAL, ref: [0, 1, 0], turn: 0 }).limb(glow, [[0, .482, .150], [0, .482, .170], [0, .482, .180]], [.030, .026, .012], { n: 6, mat: GLOW, ref: [0, 1, 0], turn: 0 });
  for (const [x, a, z] of [[.122, 48, .080], [-.122, -48, .080], [0, 0, .122]]) flap(k, x ? cloth : 0x2f6d97, [x, .475, z], a, .074, .25, { lean: .20, hem: bright });
  // A frozen heart behind the ribs.
  spine(k.on("hips", "chest", .12), pale, [[0, .47, -.03], [0, .58, -.062], [0, .70, -.068], [0, .82, -.045], [0, .90, .015]], .042);
  k.on("chest").limb(glow, [[0, .590, .010], [0, .630, .012], [0, .700, .012], [0, .760, .010], [0, .790, .008]], [.030, .075, .096, .070, .024], { n: 12, mat: GLOW, ref: [1, 0, 0] });
  ribs(k, pale, [[.580, .136, .112], [.636, .170, .138], [.692, .186, .152], [.748, .182, .146]], .021);
  k.limb(0xffffff, [[0, .575, .122], [0, .63, .146], [0, .72, .160], [0, .80, .138]], [[.014, .011], [.024, .015], [.033, .016], [.040, .018]], { n: 8, ref: [1, 0, 0], soft: 1 });
  k.loft(steel, [[.768, .236, .166], [.776, .252, .180], [.800, .248, .176], [.850, .206, .156], [.890, .140, .128], [.925, .124, .120], [.930, .108, .105]], { n: 24, mat: METAL, tip: light });
  k.loft(ice, [[.756, .238, .168], [.758, .258, .186], [.786, .262, .190], [.790, .240, .170]], { n: 24, mat: METAL, tip: frost });
  // A glaive of ice.
  const at = grip(palm(plus(k.b.hand, [-.02, .05, -.1]), k.b.hand, 1.12, [.18, .80, .55]), -1), side = at.edge;
  k.on("foreR").limb(dark, [-.42, -.20, 0, .20, .42, .60].map(y => at(0, y)), [.022, .025, .024, .024, .025, .026], { n: 9 });
  for (const y of [-.12, .16, .30]) k.limb(light, [-.020, -.012, .012, .020].map(d => at(0, y + d)), [.025, .032, .032, .025], { n: 10, mat: METAL });
  k.limb(light, [.50, .52, .58, .64, .66].map(y => at(0, y)), [.028, .044, .034, .046, .024], { n: 10, mat: METAL });
  k.limb(light, [-.40, -.43, -.56].map(y => at(0, y)), [.024, .034, 0], { n: 8, mat: METAL });
  blade(k, ice, at, [[-.030, .56], [.050, .58], [.130, .68], [.172, .80], [.165, .92], [.120, 1.02], [.055, 1.10], [.058, 1.00], [.040, .90], [-.005, .84], [-.062, .84], [-.108, .79], [-.060, .755], [-.045, .70], [-.085, .64]], .022, { mat: GLOW, tip: frost, middle: ([, y]) => [.035 + Math.max(0, y - .8) * .15, y], edge: 40 });
  // An iron band over the skull, and a crown of ice.
  skull(k, pale, 0xffffff, glow, [0, .010, .022], 1.02, { dark: 0x0c1c2a });
  k.on("head").loft(steel, [[1.082, .200, .206, 0, .070], [1.088, .216, .222, 0, .070], [1.126, .212, .218, 0, .070], [1.132, .196, .202, 0, .070]], { n: 26, mat: METAL, tip: light });
  k.loft(dark, [[1.110, .200, .205, 0, .068], [1.160, .176, .182, 0, .066], [1.196, .120, .126, 0, .064], [1.214, .040, .044, 0, .062]], { n: 18, tip: steel });
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, l = i ? [.15, .22, .15, .25][i % 4] : .33; crystal(k, ice, [Math.sin(a) * .200, 1.105, .07 + Math.cos(a) * .206], [Math.sin(a) * .275, 1.10 + l, .07 + Math.cos(a) * .275], .042, { tip: frost }); }
  k.limb(glow, [[0, 1.106, .280], [0, 1.106, .300], [0, 1.106, .310]], [.030, .024, .010], { n: 6, mat: GLOW, ref: [0, 1, 0], turn: 0, edge: 30 });
  return k.creature("gd2-revenant", 1.36, biped({
    speed: 1.7 / 1.85, step: .38, duty: .62, lift: .09, bob: .025, sway: .03, lean: 7, twist: 7, roll: 4, swing: 17, heavy: 1.2, idle: 2.8, look: 10,
    arms: { L: { arm: [0, 0, 10], fore: [-24, 0, 0] }, R: { arm: [-4, 0, 14], fore: [-14, 0, 0], swing: .5 } }, extra: swing, rest: { cape: [0, 0, 0], cape2: [0, 0, 0] }
  }));
}
