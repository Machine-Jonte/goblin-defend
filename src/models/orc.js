// The orc: a barrel on legs with a jaw that juts past its brow, and a flint axe.
import { biped } from "./kit.js";
import { flip, levels, plus, unit } from "./cut.js";
import { band, boot, brow, ear, earring, eye, figure, fold, fingers, flesh, mirrored, palm, strap, TOOTH } from "./figure.js";
import { add, turned, shingles, staves, leaf, trophy, PLANKS, BARK, HEARTWOOD, ROPE, MOSS, LICHEN, IVORY, FERN } from "./parts.js";

const RAD = Math.PI / 180, SKIN = 0x7a9c3c, LIGHT = 0xb0cb62, SHADE = 0x4f6b26, LEATHER = 0x6b4128, TAN = 0x9a6540, UMBER = 0x3b2417, IRON = 0x6f675c, HORN = 0xb39a6c, PALE = 0xf6ecd0, MANE = 0x7c2f1c;
const JOINTS = { hips: [0, .36, 0], chest: [0, .5, 0], head: [0, .84, .1], arm: [.295, .775, .01], fore: [.405, .575, .01], hand: [.420, .430, .090], leg: [.125, .36, 0], shin: [.150, .21, .03], foot: [.155, .085, -.01] };
const TORSO = mirrored([
  [.330, [[0, .150], [.09, .140], [.165, .080], [.185, 0], [.165, -.09], [.09, -.15], [0, -.160]]],
  [.420, [[0, .212], [.12, .192], [.210, .110], [.232, 0], [.205, -.11], [.115, -.175], [0, -.188]]],
  [.510, [[0, .238], [.13, .212], [.226, .120], [.250, 0], [.220, -.12], [.125, -.190], [0, -.202]]],
  [.590, [[0, .212], [.13, .198], [.226, .118], [.256, 0], [.228, -.125], [.135, -.200], [0, -.208]]],
  [.640, [[0, .196], [.13, .212], [.234, .128], [.265, 0], [.240, -.13], [.140, -.208], [0, -.206]]],
  [.710, [[0, .196], [.13, .222], [.240, .134], [.275, -.01], [.250, -.13], [.145, -.206], [0, -.200]]],
  [.790, [[0, .168], [.11, .180], [.215, .110], [.258, -.01], [.222, -.12], [.130, -.186], [0, -.184]]],
  [.860, [[0, .130], [.07, .126], [.130, .080], [.160, .0], [.140, -.08], [.080, -.130], [0, -.140]]],
  [.920, [[0, .120], [.05, .110], [.090, .070], [.110, .01], [.090, -.05], [.050, -.090], [0, -.100]]]
], 24);
const SKULL = mirrored([
  [.800, [[0, .250], [.055, .235], [.105, .175], [.125, .090], [.112, .01], [.060, -.040], [0, -.055]]],
  [.842, [[0, .362], [.085, .340], [.148, .245], [.166, .120], [.155, .00], [.095, -.070], [0, -.090]]],
  [.895, [[0, .378], [.095, .352], [.168, .250], [.186, .120], [.175, -.01], [.112, -.085], [0, -.108]]],
  [.935, [[0, .338], [.088, .316], [.168, .232], [.196, .110], [.188, -.02], [.120, -.096], [0, -.120]]],
  [.985, [[0, .312], [.055, .284], [.146, .222], [.202, .105], [.196, -.02], [.122, -.104], [0, -.126]]],
  [1.035, [[0, .336], [.080, .322], [.164, .238], [.202, .105], [.192, -.02], [.120, -.102], [0, -.122]]],
  [1.100, [[0, .290], [.070, .276], [.138, .200], [.168, .095], [.158, -.01], [.100, -.080], [0, -.096]]],
  [1.155, [[0, .200], [.045, .190], [.085, .150], [.100, .085], [.090, .02], [.055, -.020], [0, -.030]]]
], 26);

export function orc() {
  const k = figure(JOINTS), { arm, fore, hand, leg, shin, foot } = JOINTS, open = palm(fore, hand, 1.5);
  k.on("hips", "chest", .16).skin((c, n) => n[2] > .72 && c[1] > .40 && c[1] < .63 ? LIGHT : SKIN, levels(TORSO, [0, .6, 1.2, 1.8, 2.4, 3, 3.7, 4.3, 5, 5.6, 6.2, 7, 7.5, 8]));
  const body = k.parts[k.parts.length - 1];
  k.both((s, side) => {
    // Under logs, limbs need fewer corners.
    for (const [worn, o] of [[[0, 3], { n: 12, soft: 1 }], [4, { n: 9 }]]) k.gear("armor", worn, () => {
      flesh(k.on("chest", "arm" + side, "fore" + side, .1), SKIN, [arm, fore, hand], [[-.40, .085], [-.14, .122], [.14, .130], [.48, .112], [.84, .088], [1.05, .084], [1.36, .098], [1.74, .084], [2.0, .062]], s, o);
      flesh(k.on("hips", "leg" + side, "shin" + side, .1), 0x5a4030, [leg, shin, foot], [[-.25, .105], [.10, .118], [.55, .108], [1, .094], [1.35, .100], [1.6, .090]], s, o);
    });
    flesh(k.on("fore" + side), (c, m) => m[1] > .4 ? TAN : LEATHER, [fore, hand], [[.30, .100], [.36, .112], [.84, .102], [.86, .080]], s, { n: 14 });
    fingers(k, s, open, SKIN, s > 0);
    flesh(k.on("shin" + side), (c, m) => m[1] > .4 ? TAN : LEATHER, [shin, foot], [[.12, .080], [.10, .110], [.40, .112], [1, .076]], s, { n: 14 });
    boot(k.on("foot" + side), s, foot, LEATHER, UMBER, [1.62, 1.02, 1.22]);
  });
  belt(k, body), axe(k, open), head(k), armour(k), shield(k), health(k);
  return k.creature("gd2-orc", 1.3, biped({
    speed: 1.4, step: .36, duty: .62, lift: .09, bob: .03, sway: .035, lean: 7, twist: 8, roll: 5, swing: 20, death: "front", idle: 2.2,
    arms: { R: { arm: [4, 0, 10], fore: [-26, 0, 0] } }
  }));
}
function belt(k, body) {
  strap(k.on("hips", "chest", .16), body, LEATHER, [0, .625, 0], unit([-.62, .78, 0]), unit([.78, .62, 0]), .030, 30, .010);
  band(k.on("hips"), UMBER, [0, .420, .010], .222, .034, 22, 6, { deep: .90 });
  // Hide hanging from the belt, ragged, with a skull for a buckle.
  for (const [x, z, a, l] of [[0, .205, 0, .230], [.125, .165, 30, .190], [-.125, .165, -30, .200], [.06, -.200, 164, .185], [-.07, -.195, 198, .210]])
    k.plate(a % 60 ? 0x8a5634 : 0xa66b40, [[-.078, 0], [.078, 0], [.080, -l * .62], [.046, -l], [.012, -l * .76], [-.022, -l * 1.08], [-.066, -l * .74]], .026, { at: [x, .405, z], rot: [-9, a, 0] });
  k.skin(IVORY, [[.236, .048, .040], [.262, .030, .026]].map(([z, a, b]) => [[-a, .43], [-a * .5, .43 + b], [a * .5, .43 + b], [a, .43], [a * .45, .43 - b * 1.2], [-a * .45, .43 - b * 1.2]].map(([x, y]) => [x, y, z])));
  // One hide over the shoulder of the axe, until there is something better.
  k.gear("armor", [0, 0], () => k.on("armR").loft((c, n) => n[1] > .6 ? TAN : LEATHER, [[-.055, .160, .175], [-.020, .168, .182], [.025, .154, .166], [.066, .116, .126], [.090, .050, .055]], { n: 16, at: [-.315, .820, .01], rot: [0, 0, 24] }));
}
function axe(k, open) {
  const right = v => flip(v, -1), at = (x, y, z = 0) => right(plus(plus(plus(open(.092, 0, .034), open.across, y), open.reach, -x), open.out, z)), way = right(open.across), side = right(open.reach);
  k.on("foreR").limb(0x5b3520, [-.26, -.10, .16, .52].map((y, i) => at(i % 2 * .008, y)), [.034, .027, .029, .032], { n: 6, ref: side });
  k.limb(UMBER, [at(0, -.30), at(0, -.24)], [.030, .042], { n: 6, ref: side });
  // A great flint, knapped to a crescent, with a stub behind.
  const edge = [[.17, -.045], [.19, .02], [.10, .055], [-.04, .065], [-.15, .125], [-.225, .235], [-.300, .140], [-.330, 0], [-.300, -.150], [-.220, -.240], [-.15, -.120], [-.04, -.06], [.10, -.050]], inner = ([x, y]) => [x < 0 ? x * .74 - .008 : x * .82, y * .66];
  k.skin((c, n, i) => i % 13 > 3 && i % 13 < 9 ? 0xd6d2c2 : 0x8b8a83, [
    edge.map(([x, y]) => at(...inner([x, y]), -.036).map((v, i) => v + way[i] * .40)), edge.map(([x, y]) => at(x, y).map((v, i) => v + way[i] * .40)), edge.map(([x, y]) => at(...inner([x, y]), .036).map((v, i) => v + way[i] * .40))]);
  for (const y of [.335, .465]) k.skin(ROPE, [-.022, .022].map(d => [[-.05, -.05], [.05, -.05], [.05, .05], [-.05, .05]].map(([x, z]) => at(x, y + d, z))));
}
function head(k) {
  const skull = k.on("head").skin((c, n) => c[1] < .93 && n[2] > .30 ? LIGHT : SKIN, [[[0, .775, .12]], ...SKULL, [[0, 1.175, .09]]], { soft: 1 }).parts.at(-1);
  const face = (x, y, lift) => plus(k.meet(skull, [x, y, .7], [0, 0, -1]), [0, 0, lift]);
  // A squashed nose, and a mouth that turns down at the corners.
  k.limb((c, n) => n[1] > .3 ? LIGHT : SKIN, [[0, 1.028, .295], [0, 1.000, .345], [0, .968, .378], [0, .944, .372], [0, .936, .330]], [[.026, .028], [.034, .034], [.050, .034], [.048, .026], .028], { n: 11, soft: 1 });
  const lip = u => .914 - .020 * u * u, steps = [-1, -.6, -.2, .2, .6, 1];
  k.add(0x3a1a16, [...steps.map(u => face(u * .112, lip(u) + .010, .006)), ...steps.map(u => face(u * .112, lip(u) - .010, .006))], steps.slice(1).map((_, i) => [i, i + 1, i + 7, i + 6]), { open: true, back: true, jitter: 0 });
  k.both(s => {
    k.limb(TOOTH, [[s * .083, .855, .302], [s * .088, .868, .312], [s * .108, .905, .352], [s * .136, .950, .350], [s * .150, .998, .322]], [.018, .031, .030, .020, 0], { n: 7, soft: 1 });
    eye(k, s, [.100, .990, .262], [.50, .04, 1], 1.22, 0xffd84a);
    brow(k, s, SHADE, [[.008, .325, 1.022, .012, .018], [.040, .326, 1.028, .018, .024], [.088, .300, 1.046, .021, .026], [.140, .250, 1.066, .018, .022], [.190, .165, 1.086, .008, .008]]);
    fold(k, s, SHADE, [[.052, .962, .305], [.088, .950, .298], [.130, .960, .272], [.166, .984, .226]], .011);
    ear(k, s, [[[.180, .955, .075], [0, 1, -.25], .034, .015], [[.232, .972, .055], [-.12, 1, -.5], .058, .019], [[.292, .996, .026], [-.2, 1, -.7], .050, .017], [[.345, 1.022, -.006], [-.25, 1, -.8], .028, .011]], [.402, 1.052, -.050], SKIN, 0xb0743f);
  });
  earring(k, 1, [.300, .925, .030], .032);
  // A mane of stiff locks from the brow to the neck.
  k.gear("armor", [0, 2], () => [[.215, 1.09, .15, .10], [.14, 1.14, .23, .03], [.05, 1.15, .26, -.05], [-.04, 1.11, .24, -.12], [-.09, 1.02, .20, -.16]].forEach(([z, y, l, back], i) => {
    const x = i % 2 ? .012 : -.012;
    k.limb(c => c[1] > y + l * .45 ? 0xb8552c : MANE, [[0, y - .06, z], [x, y + l * .42, z + back * .3 + .02], [x * 2, y + l * .95, z + back]], [[.042, .070], [.034, .056], 0], { n: 7, soft: 2 });
  }));
}
// Curved, ringed near the root and pale at the point.
const horn = (k, path, radii, n = 6) => k.limb((c, m, i) => i >= n * (path.length - 2) ? PALE : i % (2 * n) < n ? 0x8a6a44 : HORN, path, radii, { n });
// Armour goes on piece by piece: planks on the shoulders, a barrel, a wooden helmet with
// horns, split logs on the limbs, then tusks and fern.
function armour(k) {
  const { fore, hand, shin, foot } = JOINTS;
  k.gear("armor", 1, () => k.both((s, side) => {
    shingles(k.on("arm" + side), [s * .305, .745, .01], .152, [.140, .045, .32], [s * -14, s * 30, s * 72, s * 112]);
    for (const z of [-.09, .11]) k.limb(ROPE, [-20, 30, 72, 116].map(a => [s * (.305 + Math.sin(a * RAD) * .180), .745 + Math.cos(a * RAD) * .180, z]), .016, { n: 4 });
  }));
  k.gear("armor", 2, () => {
    staves(k.on("chest"), [0, .620, .008], [.284, .236], [.180, .32, .046], [0, 36, 72, 108, 144, 180, 216, 252, 288, 324], -3);
    for (const [x, z, r] of [[-.2, .15, .08], [.08, -.24, .1]]) k.ball(MOSS, [x, .775, z], [r, .04, r], { tip: LICHEN, detail: 0 });
    for (const y of [.53, .715]) band(k, ROPE, [0, y, .008], .322, .026, 16, 4, { deep: .85, uneven: .10 });
    trophy(k, [0, .635, .300], .085);
  });
  k.gear("armor", 3, () => {
    k.on("head").loft(0x64432a, [[1.01, .220, .220, 0, .105], [1.12, .212, .212, 0, .1], [1.20, .13, .14, 0, .09], [1.225, .03, .03, 0, .08]], { tip: 0x8d683d, n: 10 });
    staves(k, [0, 1.080, .105], [.216, .222], [.150, .14, .035], [0, 45, 90, 135, 180, 225, 270, 315], -14);
    band(k, ROPE, [0, 1.046, .105], .246, .026, 14, 4, { uneven: .12 });
    k.box(PLANKS[2][0], [0, 1.000, .372], [.050, .15, .034], { tip: PLANKS[2][1] });
    k.both(s => horn(k, [[s * .18, 1.07, .1], [s * .33, 1.07, .08], [s * .43, 1.16, .1], [s * .455, 1.37, .16]], [.072, .064, .044, 0], 7));
  });
  k.gear("armor", 4, () => {
    const log = (c, n, i) => i % 3 ? BARK : 0x8d683d;
    k.both((s, side) => {
      flesh(k.on("fore" + side), log, [fore, hand], [[.20, .095], [.22, .128], [.93, .112], [.95, .080]], s, { n: 8 });
      flesh(k, ROPE, [fore, hand], [[.48, .118], [.50, .140], [.66, .136], [.68, .114]], s, { n: 8 });
      flesh(k.on("shin" + side), log, [shin, foot], [[-.04, .090], [-.02, .122], [.84, .128], [.86, .090]], s, { n: 8 });
      flesh(k, ROPE, [shin, foot], [[.36, .124], [.38, .142], [.56, .144], [.58, .126]], s, { n: 8 });
    });
    for (const x of [-.14, 0, .14]) k.on("hips").box(PLANKS[x ? 0 : 2][0], [x, .315, .262 - Math.abs(x) * .3], [.12, .2, .035], { rot: [-10, x * 170, x * 30], tip: PLANKS[x ? 0 : 2][1] });
  });
  k.gear("armor", 5, () => {
    k.both((s, side) => {
      k.on("arm" + side);
      for (const [z, h] of [[-.11, .16], [.01, .23], [.13, .16]]) horn(k, [[s * .36, .87, z], [s * .48, .95, z], [s * .53, .95 + h, z + .02]], [.052, .043, 0]);
    });
    for (const a of [-50, -25, 0, 25, 50]) { const x = Math.sin(a * RAD), z = Math.cos(a * RAD); k.on("chest").spike(IVORY, [x * .25, .82, z * .19], [x * .34, .7, z * .31], .04, { n: 5 }); }
    for (const [z, y, lean, size] of [[.2, 1.13, 25, .2], [.12, 1.17, 0, .28], [.03, 1.16, -28, .3], [-.05, 1.1, -58, .28]]) for (const s of [-1, 1]) leaf(k.on("head"), [s * .015, y, z], [lean, 0, s * -26], size * 1.15, 0x4f7f2c, 0xa3c455, FERN);
  });
}
// Against splash, a shield on the back that grows: hide, planks, and a slice of a great tree
// with its rings. Seen best from above.
function shield(k) {
  const lying = { at: [0, .70, -.265], rot: [-72, 0, 0] }, spot = p => add(lying.at, turned(p, lying.rot));
  const disc = (rings, r, n = 12) => rings.forEach(([color, size, tip], i) => k.on("chest").loft(color, [[-.02 + i * .010, r * size], [.03 + i * .010, r * size * .97]], { n, ...lying, jitter: .06, tip }));
  k.gear("splash", [1, 1], () => disc([[UMBER, 1.06, BARK], [LEATHER, .92, 0xa87443], [0x9a6b3c, .42]], .25, 10));
  k.gear("splash", [2, 2], () => {
    disc([[BARK, 1], [ROPE, .96]], .32);
    for (const [x, h, i] of [[-.2, .36, 0], [-.07, .52, 1], [.07, .53, 2], [.2, .38, 0]]) k.box(PLANKS[i][0], spot([x, .045, 0]), [.125, .034, h], { rot: lying.rot, tip: PLANKS[i][1] });
    k.loft(IRON, [[.05, .085], [.085, .070], [.105, .03]], { n: 8, ...lying, tip: 0x9a9184 });
  });
  k.gear("splash", 3, () => {
    disc([[BARK, 1, 0x7a5a3a], [HEARTWOOD, .88], [0x9c7440, .66], [HEARTWOOD, .56], [0x9c7440, .32], [HEARTWOOD, .2]], .38);
    for (const a of [.75, 1.6, 2.5, 3.8, 4.7, 5.5]) k.spike(IVORY, spot([Math.sin(a) * .33, .02, Math.cos(a) * -.33]), spot([Math.sin(a) * .47, .12, Math.cos(a) * -.47]), .042, { n: 5 });
    for (const [a, size] of [[-.35, .11], [.05, .13], [.4, .1]]) k.ball(MOSS, spot([Math.sin(a) * .35, .02, Math.cos(a) * -.35]), [size, size * .7, size * .6], { tip: LICHEN, detail: 0 });
  });
}
// Health: a fur collar, war paint, trophies.
function health(k) {
  k.gear("health", 3, () => { for (let a = 0; a < 11; a++) { const x = Math.sin(a * TURN), z = Math.cos(a * TURN); k.on("chest").spike(a % 2 ? 0x7a5a3c : 0x90704c, [x * .14, .875, z * .11 + .01], [x * .31, .755, z * .25 + .01], .080, { n: 5, bend: [x * .03, .035, z * .03], tip: 0xc9a77a }); } });
  k.gear("health", 6, () => k.both((s, side) => {
    for (const y of [.958, .918]) k.on("head").box(0xc24a2c, [s * .172, y, .238], [.085, .022, .024], { rot: [0, s * 52, s * -14], jitter: 0 });
    flesh(k.on("arm" + side), 0xc24a2c, [JOINTS.arm, JOINTS.fore], [[.50, .108], [.51, .122], [.66, .112], [.67, .096]], s, { n: 9 });
  }));
  k.gear("health", 9, () => k.on("hips").both(s => trophy(k, [s * .215, .33, .175], .078, s * 40)));
}
const TURN = Math.PI * 2 / 11;
