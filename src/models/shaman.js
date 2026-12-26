// The shaman: a goblin with a staff. The costume, the headdress and the top of the staff are
// its spell's; its ears hang with age.
import { biped, GLOW } from "./kit.js";
import { flip } from "./cut.js";
import { band, fitted, flesh, palm, TAU, TOOTH } from "./figure.js";
import { BODY, goblinoid, torso, limbs, head } from "./goblin.js";
import { add, turned, shingles, leaf, feather, rope, trophy, BARK, IVORY, ROPE, OAK } from "./parts.js";

const RAD = Math.PI / 180, DARK = 0x5b3218, ANTLER = 0xb39a6c, PALE = 0xfffbe8;
const around = (list, build) => list.forEach((a, i) => build(Math.sin(a * RAD), Math.cos(a * RAD), a, i));

export function shaman() {
  const b = { ...BODY, fore: [.218, .532, .004], hand: [.282, .474, .118] }, k = goblinoid(b), hand = palm(b.fore, b.hand, 1, [0, 1, 0]);
  k.joint("skirt", "hips", [0, .40, 0]).joint("halo", "chest", [0, .98, -.12]);
  torso(k), limbs(k, hand, [0, 1, 0]), head(k, 0xfff6c9);
  const grip = flip(hand(.092, 0, .034), -1), up = p => add(grip, turned(p, [4, 0, 5])), staff = () => k.on("foreR");
  const hat = build => fitted(k.on("head"), [0, -.018, -.070], .93, build);
  // A staff of grown wood: it bends, and has knots.
  staff().limb(c => c[1] > .85 ? 0x8a5a34 : c[1] > .4 ? 0x6e4224 : DARK, [[0, -.42, 0], [.020, -.20, .01], [-.010, 0, 0], [.016, .30, -.012], [0, .58, 0]].map(up), [.021, .031, .024, .034, .029], { n: 7, soft: 1 });
  for (const [x, y] of [[.028, .24], [-.028, -.14]]) k.ball(DARK, up([x, y, .01]), .026);

  // A skirt cut into strips, a mantle over the shoulders and cuffs, in the spell's colours.
  const robe = (cloth, tip, strips, long = 0) => {
    const n = 20, ring = (y, r, z) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, w = i % 2 ? .93 : 1.05; return [Math.sin(a) * r * w, y, .008 + Math.cos(a) * z * w]; });
    k.on("skirt").skin((c, m, i) => i % 4 === 1 ? strips[0] : c[1] > .33 ? tip : cloth, [ring(.425, .136, .126), ring(.370, .170, .172), ring(.315, .194, .206), ring(.185 - long, .230 + long * .3, .250 + long * .3), ring(.190 - long, .205 + long * .3, .224 + long * .3), ring(.405, .11, .10)], { wrap: true });
    band(k.on("hips"), ROPE, [0, .418, .008], .134, .023, 20, 5, { deep: .94, uneven: .12 });
    k.on("skirt");
    for (let i = 0; i < 8; i++) k.plate(strips[i % strips.length], [[-.055, 0], [.055, 0], [.060, -.10], [.028, -.13], [0, -.18], [-.032, -.12], [-.056, -.11]], .018, { at: [Math.sin(i / 8 * TAU) * .212, .25 - long * .5, .008 + Math.cos(i / 8 * TAU) * .234], rot: [-10, i * 45, 0] });
    k.both((s, side) => flesh(k.on("fore" + side), (c, m) => m[1] > .3 ? tip : strips[0], [b.fore, b.hand], [[.36, .052], [.60, .064], [.97, .070], [.98, .042]], s, { n: 14 }));
  };
  const mantle = (cloth, tip, jitter = .1) => {
    // Fur over the shoulders and back. Open at the throat: under a chin it reads as a beard.
    k.on("chest").loft(cloth, [[.610, .182, .118, 0, -.024], [.675, .184, .122, 0, -.02], [.735, .104, .084, 0, -.012]], { n: 18, tip, jitter: .05 });
    for (const [n, y, r, l] of [[11, .668, .160, .115], [9, .722, .104, .095]]) for (let i = 0; i < n; i++) {
      const a = (i + n % 2 * .5) / n * TAU, x = Math.sin(a), z = Math.cos(a) * .8;
      if (z < .42) k.spike(i % 2 ? cloth : tip, [x * r * .8, y, z * r * .8], [x * (r + .08), y - l, z * (r + .08)], .054, { n: 4, bend: [x * .028, .024, z * .028], tip, jitter });
    }
  };
  k.gear("spell", null, () => robe(0xa9713c, 0xc48b4e, [DARK, 0x8a5128]));
  costumes(k, { robe, mantle, hat, staff, up });
  power(k), casting(k, up), health(k);
  return k.creature("gd2-shaman", 1.3, biped({
    speed: 1.8 / 1.1, step: .32, duty: .58, lift: .1, bob: .035, sway: .025, lean: 9, twist: 8, roll: 5, swing: 14, crouch: .02, idle: 2.2, look: 14,
    arms: { L: { arm: [-20, 0, 4], fore: [-30, 0, 0] }, R: { arm: [-8, 0, -2], fore: [4, 0, 0] } },
    extra(p, t, wave, still) {
      p.skirt = [still ? 0 : 3 + wave(t * 2) * 4, wave(t) * (still ? 1 : 6), 0];
      p.halo = [0, 0, wave(t) * 7, 0, wave(t, .3) * .03, 0];
      for (const [s, side] of [[1, "L"], [-1, "R"]]) p["ear" + side] = [0, s * (still ? wave(t, .2) * 2 : 4 + wave(t * 2, .4) * 4), s * (-17 + (still ? wave(t, .5) * 2 : wave(t * 2, .2) * 5))];
    }
  }));
}
function costumes(k, { robe, mantle, hat, staff, up }) {
  // War Chant: a crown of autumn leaves, an antler staff, a drum on the hip.
  k.gear("spell", "haste", () => {
    robe(0x8a4526, 0xb86d38, [0xb98232, 0x5e2f1c]);
    mantle(0x9a6b3c, 0xc99a62);
    const drum = { n: 9, at: [.235, .375, .085], rot: [35, 0, -30] };
    k.on("hips").loft(BARK, [[-.09, .11], [0, .128], [.09, .115]], { ...drum, tip: 0x8d683d });
    for (const y of [-.062, .062]) k.loft(ROPE, [[y - .013, .130], [y + .013, .130]], drum);
    k.loft(IVORY, [[.09, .122], [.112, .11]], drum);
    staff().both(s => { k.tube(ANTLER, [up([0, .54, 0]), up([s * .1, .58, 0]), up([s * .17, .69, 0]), up([s * .13, .86, .02])], [.036, .034, .026, .003], { n: 5, tip: IVORY }); k.spike(ANTLER, up([s * .14, .63, 0]), up([s * .25, .74, .02]), .024, { tip: IVORY }); });
    k.gem(0xffa52e, up([0, .68, 0]), .075, .18);
    hat(() => {
      band(k, ROPE, [0, 1.085, .075], .226, .036, 14, 4, { uneven: .12 });
      trophy(k, [0, 1.1, .31], .055);
      around([-96, -70, -46, -22, 4, 28, 52, 76, 100], (x, y, a, i) => leaf(k, [x * .16, 1.08, -.01 - i % 2 * .05], [-30 + i % 3 * 8, 0, -a], [.4, .47, .42][i % 3], [0xb5452a, 0xd08a2e, 0x9c5426][i % 3], [0xe08a4a, 0xf0c468, 0xd99a50][i % 3], OAK));
    });
  });
  // Bone Shield: a great horned skull for a helmet, ribs, and a shield of bone.
  k.gear("spell", "shield", () => {
    robe(0x4b4a3c, 0x7a7660, [IVORY, 0x35342b]);
    mantle(0x6b6250, 0xa89c80, .2);
    k.on("hips", "chest", .14).both(s => { for (const y of [.460, .520, .580]) k.limb(IVORY, [[0, y, .134], [s * .100, y + .012, .114], [s * .150, y + .032, .030]], [.019, .022, .012], { n: 4 }); });
    // The skull of something horned, worn down to the eyes, its upper teeth over the brow.
    hat(() => {
      k.loft(IVORY, [[1.03, .245, .24, 0, .07], [1.1, .258, .255, 0, .085], [1.2, .225, .235, 0, .08], [1.29, .12, .14, 0, .05], [1.315, .02, .03, 0, .04]], { n: 12, tip: PALE });
      k.limb(IVORY, [[0, 1.17, .27], [0, 1.13, .36], [0, 1.085, .44]], [[.130, .105], [.106, .090], [.056, .048]], { n: 8, tip: PALE });
      k.both(s => {
        const socket = [[-.052, .004], [-.022, .052], [.040, .054], [.062, .008], [.026, -.044], [-.026, -.042]], put = ([x, y], d, q) => [s * (.118 + x * q), 1.165 + y * q, .322 - x * .55 + d];
        k.skin(0x2a201c, [-.05, .006].map(d => socket.map(p => put(p, d, 1.1))), { jitter: 0 });
        k.skin(0x9fb8ff, [.004, .016].map(d => socket.map(p => put(p, d, .52))), { mat: GLOW });
        k.skin(0x2a201c, [.44, .488].map(z => [[.010, 1.105], [.020, 1.140], [.036, 1.108]].map(([x, y]) => [s * x, y, z])), { jitter: 0 });
        k.limb(IVORY, [[s * .03, 1.235, .305], [s * .12, 1.25, .3], [s * .2, 1.2, .24]], [.022, .036, .016], { n: 5, tip: PALE });
        for (const [x, z] of [[.04, .43], [.08, .39], [.115, .34]]) k.spike(TOOTH, [s * x, 1.07, z], [s * x, .985, z + .01], .022);
        k.limb((c, n, i) => i > 13 ? IVORY : i % 14 < 7 ? 0x8a6a44 : 0xa88858, [[s * .2, 1.19, .06], [s * .34, 1.17, .03], [s * .45, 1.27, .05], [s * .44, 1.46, .13]], [.075, .066, .045, 0], { n: 7 });
      });
    });
    trophy(staff(), up([0, .65, .02]), .1, 0, 0x9fb8ff);
    rope(k, up([0, .53, 0]), .038, .02, { n: 7, rot: [98, 0, 6] });
    const round = { at: [.36, .49, .135], rot: [90, 58, 0], n: 12 };
    k.on("foreL").loft(IVORY, [[-.02, .20], [.025, .21], [.055, .11]], { ...round, tip: PALE, jitter: .03 });
    k.loft(0x9c8558, [[.030, .150], [.046, .140]], round);
    k.gem(0x9fb8ff, [.42, .49, .172], .06, .1);
  });
  // Mending: a mushroom for a hat, leaves, and a vine grown round the staff.
  k.gear("spell", "heal", () => {
    robe(0x4f7d2c, 0x86b64a, [0x9ccf45, 0x35591f]);
    around([-150, -110, -70, -30, 30, 70, 110, 150, 180], (x, z, a) => leaf(k.on("chest"), [x * .09, .735, z * .08], [118, a, 0], a % 20 ? .23 : .20, a % 20 ? 0x6fae35 : 0x4f8a28, 0xb5dd62));
    // Gills under a wide cap that sags at the rim.
    hat(() => {
      const n = 14, at = [0, 0, .055];
      k.loft((c, m, i) => i % 2 ? 0xd8b48c : 0xfff1d6, [[1.04, .2], [1.1, .19], [1.125, .345]], { n, at, jitter: 0 });
      k.loft(0xa83c26, [[1.095, .35], [1.085, .385], [1.14, .4], [1.24, .335, .335, .005], [1.34, .21, .21, .01], [1.395, .08, .08, .012], [1.405, .01, .01, .012]], { n, at, tip: 0xd8704a, jitter: .04 });
      for (const [a, r, y, size, lean] of [[10, .32, 1.255, .062, 42], [52, .37, 1.19, .036, 60], [85, .29, 1.29, .048, 40], [140, .32, 1.255, .06, 42], [215, .28, 1.295, .05, 38], [262, .365, 1.195, .036, 60], [300, .32, 1.255, .058, 42], [40, .13, 1.385, .05, 18], [200, .14, 1.38, .036, 18]])
        k.loft(0xfff6e2, [[-.02, size], [.008, size * .95], [.024, size * .5]], { n: 6, at: [Math.sin(a * RAD) * r, y, .055 + Math.cos(a * RAD) * r], rot: [lean, a, 0], jitter: .02 });
    });
    staff().tube(0x6fae35, [up([.03, .1, .02]), up([-.04, .25, .02]), up([.04, .4, -.02]), up([0, .56, .03]), up([.1, .72, 0]), up([.2, .66, 0]), up([.15, .58, 0])], [.018, .022, .022, .026, .026, .018, .006], { n: 4, tip: 0xb5dd62 });
    k.gem(0x8dff6a, up([.09, .64, .01]), .07, .15);
    k.on("hips").both(s => k.ball(s > 0 ? 0xa83c26 : 0x7a4a28, [s * .155, .35, .125], [.045, .05, .045], { tip: 0xcf6a44 }));
  });
  // Free Step: a tall crooked hat of bark with lichen, owl wings on the staff.
  k.gear("spell", "ward", () => {
    robe(0x5f7468, 0x93a690, [0xc9bb95, 0x46584e], .06);
    mantle(0xa39a7c, 0xd9cdb0, .14);
    hat(() => {
      k.loft((c, n, i) => i % 3 ? 0x7d6a4c : 0x5c4a34, [[1.075, .345], [1.082, .365], [1.108, .34], [1.115, .235], [1.24, .185, .185, 0, -.02], [1.37, .13, .13, .015, -.04], [1.45, .125, .125, .01, -.06], [1.54, .07, .07, .05, -.13], [1.57, .035, .035, .11, -.22], [1.52, .008, .008, .15, -.28]], { n: 11, at: [0, 0, .06], tip: 0xa8977a, jitter: .06 });
      band(k, ROPE, [0, 1.135, .055], .238, .030, 14, 4, { uneven: .12 });
      around([-140, -75, 20, 110, 165], (x, z) => k.ball(0x7fa08c, [x * .27, 1.11, .06 + z * .27], [.085, .035, .075], { rough: .25, tip: 0xc3d6bd, detail: 0 }));
      k.both(s => { feather(k, [s * .19, 1.13, .12], [-30, 0, s * -46], .4, 0xe6dcc2, 0x6b5a42); feather(k, [s * .2, 1.12, .07], [-46, 0, s * -66], .33, 0xc9b98f, 0x54442c); });
    });
    staff().both(s => {
      // An owl's wing: long feathers fanned out, short ones over their quills.
      [12, 34, 56, 78, 100].forEach((a, i) => feather(k, up([s * .02, .6, -.01 - i * .004]), [-16, 0, s * -a], [.27, .31, .31, .27, .21][i], 0xe0d4b4, 0x7a6648));
      [28, 58, 88].forEach(a => feather(k, up([s * .02, .6, .025]), [-10, 0, s * -a], .155, ANTLER, 0x54442c));
    });
    rope(k, up([0, .57, 0]), .04, .02, { n: 7, rot: [98, 0, 6] });
    k.gem(0x9fe8ff, up([0, .68, 0]), .06, .14);
  });
}
// Spell power: river stones with a rune in the spell's colour, one more each level.
function power(k) {
  const stone = (glow, [x, y, z], size) => { k.ball(0x6f6d60, [x, y, z], [size, size * 1.25, size * .8], { tip: 0xa3a08c, detail: 1 }); k.gem(glow, [x, y, z + size * .55], size * .5, size * .95); };
  for (const [spell, glow] of [["haste", 0xffb52e], ["shield", 0x9fb8ff], ["heal", 0x8dff6a], ["ward", 0x9fe8ff]]) k.gear("spell", spell, () => {
    k.gear("power", 1, () => stone(glow, [0, .570, .150], .055));
    k.gear("power", 2, () => k.both(s => stone(glow, [s * .190, .770, -.02], .078)));
    k.gear("power", 3, () => k.on("halo").both(s => stone(glow, [s * .36, 1.12, -.16], .1)));
    k.gear("power", 4, () => { stone(glow, [0, 1.36, -.36], .125); k.ring(BARK, [0, 1.06, -.27], .3, .028, { rot: [12, 0, 0], tip: 0x8d683d }); });
  });
}
// Quick casting: rolls of birch bark, charms on the staff, a book bound in bark.
function casting(k, up) {
  k.gear("casting", 1, () => { for (const x of [-.10, 0, .10]) k.on("hips").limb(IVORY, [[x - .042, .330, -.175], [x + .042, .385, -.175]], [.034, .034], { n: 6, tip: PALE }); });
  k.gear("casting", 2, () => {
    for (const y of [.26, .44]) rope(k.on("foreR"), up([0, y, 0]), .045, .022, { n: 7, rot: [98, 0, 6] });
    for (const [x, c] of [[-.07, 0xa63f22], [.05, 0xb98232]]) k.plate(c, [[-.02, 0], [.02, 0], [.035, -.12], [0, -.22], [-.035, -.12]], .012, { at: up([x, .42, .03]), rot: [0, 20, x * 200] });
  });
  k.gear("casting", 3, () => k.on("chest").both(s => k.box(BARK, [s * .105, .56, -.160], [.140, .19, .034], { rot: [0, s * 14, 0], tip: 0x8d683d })).box(IVORY, [0, .56, -.150], [.19, .165, .03]));
}
// Health: leather on the shins, planks on the shoulders, a collar of teeth.
function health(k) {
  const { shin, foot } = k.b;
  k.gear("health", 3, () => k.both((s, side) => flesh(k.on("shin" + side), 0x8a5128, [shin, foot], [[.22, .062, [0, 0, -.006]], [.45, .068, [0, 0, -.008]], [.98, .052]], s, { n: 7, tip: 0xb87a43 })));
  k.gear("health", 6, () => k.both((s, side) => shingles(k.on("arm" + side), [s * .165, .655, -.004], .105, [.092, .034, .20], [s * -5, s * 42, s * 86])));
  k.gear("health", 9, () => { band(k.on("chest"), ROPE, [0, .725, .008], .112, .026, 12, 4, { uneven: .12 }); around([-60, -30, 0, 30, 60], (x, z) => k.spike(IVORY, [x * .13, .72, z * .13], [x * .205, .61, z * .205], .030)); });
}
