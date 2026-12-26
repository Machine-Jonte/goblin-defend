// The shaman: an old goblin that lives in the woods. A beast's skull on its brow, leaves for a
// hood and a mantle, pouches on its belt and a staff that has grown into a spiral. All of that
// is what the healer wears; every other spell has a hood or a helmet and clothes of its own.
import { biped, METAL, GLOW } from "./kit.js";
import { flip, hoops, plus } from "./cut.js";
import { band, fitted, flesh, palm, strap, TOOTH } from "./figure.js";
import { BODY, goblinoid, head, limbs } from "./goblin.js";
import { ribs } from "./outfit.js";
import { blade, turned, leaf, feather, rope, BARK, IVORY, ROPE } from "./parts.js";

const RAD = Math.PI / 180, DARK = 0x4a2d1a, PALE = 0xfffbe8, STEEL = 0x8492a0, STEELTIP = 0xc9d6e0, REDTIP = 0xb83324, CORD = 0xf0bf3c;
const STRAP = 0x7c4526, HAIR = 0x33401f;
const GREEN = [[0x3f6d2a, 0x8fb24e], [0x56822f, 0xb5cc66], [0x34592a, 0x7da048]];
const AUTUMN = [[0xb8481e, 0xf0a040], [0xd07a26, 0xf7cc62], [0x8f3218, 0xd8742e]], HIDE = [[0x4a5468, 0x8d9ab0], [0x3b4356, 0x76839b], [0x5c677c, 0xa3afc2]], DOWN = [[0x2f7180, 0x8fd0d4], [0xe6e4d6, 0xffffff], [0x3c8794, 0xa9e0e0]];
// What each spell is dressed in: tunic, sleeves, trousers, wrists, the strips on the belt, and
// the leaves (or hide, or down) that go with it.
const DRUID = { cloth: 0x6a5a2c, sleeve: 0x4d5a26, legs: 0x5f6530, wrist: 0xb0642c, strips: [0x9a5a2a, 0xc08040], leaves: GREEN };
const DRUMMER = { cloth: 0xa03522, sleeve: 0xc9862e, legs: 0x5a3622, wrist: 0x7c4526, strips: [0xd89a34, 0x8a2a1c], leaves: AUTUMN };
const BONES = { cloth: 0x39435a, sleeve: 0x2f374a, legs: 0x4a4a52, wrist: IVORY, strips: [0x596784, 0x2f374a], leaves: HIDE };
const OWL = { cloth: 0x2b6f80, sleeve: 0xd8d4c0, legs: 0x3a4a58, wrist: 0x8a6a44, strips: [0xe8e2cc, 0x2f8294], leaves: DOWN };
const around = (list, build) => list.forEach((a, i) => build(Math.sin(a * RAD), Math.cos(a * RAD), a, i));

export function shaman() {
  const b = { ...BODY, fore: [.224, .532, .004], hand: [.296, .474, .112] }, k = goblinoid(b);
  const right = palm(b.fore, b.hand, 1, [.2, .3, 1]), left = palm(b.fore, b.hand, 1, [0, 1, 0]);
  k.joint("skirt", "hips", [0, .42, 0]).joint("halo", "chest", [0, .98, -.12]);
  limbs(k, right, { left, dressed: true });
  head(k, { lit: 0xfff6c9, hair: HAIR, grim: true });
  const grip = left(.092, 0, .034), up = p => plus(grip, turned(p, [3, 0, -4]));
  // Its own bone, so that it can fall out of the hand.
  k.joint("staff", "foreL", grip);
  staff(k, up), costumes(k, up), power(k), casting(k, up), health(k);
  for (const spell of [null, "haste", "heal", "ward"]) k.gear("spell", spell, () => sickle(k.on("foreR"), (d, w, n) => flip(right(d, w, n), -1)));
  return k.creature("gd2-shaman", 1.815, biped({
    speed: 1.8 / 1.1, step: .32, duty: .58, lift: .1, bob: .035, sway: .025, lean: 9, twist: 8, roll: 5, swing: 14, crouch: .02, death: "staff", idle: 2.2, look: 14,
    arms: { L: { arm: [-8, 0, -2], fore: [4, 0, 0], swing: .7 }, R: { arm: [-16, 0, 4], fore: [-30, 0, 0] } },
    extra(p, t, wave, still) {
      p.skirt = [still ? 0 : 3 + wave(t * 2) * 4, wave(t) * (still ? 1 : 6), 0];
      p.halo = [0, 0, wave(t) * 7, 0, wave(t, .3) * .03, 0];
      for (const [s, side] of [[1, "L"], [-1, "R"]]) p["ear" + side] = [0, s * (still ? wave(t, .2) * 2 : 4 + wave(t * 2, .4) * 4), s * (-12 + (still ? wave(t, .5) * 2 : wave(t * 2, .2) * 5))];
    }
  }));
}

// Where the beast's skull sits on the brow, and what is fastened to it.
const crest = (k, build) => fitted(k.on("head"), [0, 1.105, .070], 1.35, build, [30, 0, 0]);
// Leaves down the back of the head and beside the cheeks.
const locks = (k, build) => { k.on("head"); around([-150, -115, 115, 150, 180], (x, z, a, i) => build([x * .165, 1.01, z * .15 - .02], [142, a, 0], .30, i)); };
// A cap over the crown and the back of the head; its front edge lifts off the brow.
const cap = (k, color, tip, o = {}) => k.on("head").loft(color, [[-.075, .186, .196], [-.045, .204, .212], [.020, .200, .206], [.080, .160, .166], [.120, .100, .104], [.138, .030, .032]], { n: 16, at: [0, 1.000, -.004], rot: [-17, 0, 0], tip, ...o });
// The skull of something with a short snout, looking along z.
function beast(k) {
  k.limb((c, n) => n[1] < -.3 ? 0xc4b184 : IVORY, [[0, .004, -.092], [0, .012, -.066], [0, .018, -.005], [0, .006, .050], [0, -.004, .098], [0, -.014, .140], [0, -.030, .160]], [[.028, .030], [.066, .056], [.084, .066], [.060, .048], [.044, .036], [.040, .030], 0], { n: 12, soft: 1 });
  k.both(s => {
    k.ball(0x241814, [s * .054, .038, .022], [.026, .024, .032], { jitter: 0, detail: 1 });
    k.limb(PALE, [[s * .030, .066, -.030], [s * .070, .058, -.012], [s * .088, .020, .030]], [.010, .018, .008], { n: 6 });
    k.ball(0x241814, [s * .015, .012, .128], [.010, .012, .018], { jitter: 0 });
    for (const z of [.075, .110]) k.spike(TOOTH, [s * .040, -.012, z], [s * .044, -.052, z + .008], .011);
  });
}

function clothes(k, { cloth, sleeve, legs, wrist, strips, leaves }) {
  const { leg, shin, foot, arm, fore, hand } = k.b;
  k.on("hips", "chest", .14).skin(c => c[1] < .60 ? cloth : sleeve, hoops([[0, .36, .006], [0, .42, .010], [0, .50, .010], [0, .59, .002], [0, .67, -.006], [0, .725, -.002], [0, .765, .010]], [[.128, .120], [.142, .130], [.134, .124], [.146, .114], [.142, .102], [.100, .084], [.066, .066]], 14, { first: [0, 1, 0], last: [0, 1, 0] }), { soft: 1 });
  const body = k.parts.at(-1);
  strap(k.on("chest"), body, STRAP, [0, .60, 0], [.80, .60, 0], [-.60, .80, 0], .024);
  k.both((s, side) => {
    // Baggy trousers, bound at the ankles; short sleeves and leather on the wrists.
    flesh(k.on("hips", "leg" + side, "shin" + side, .09), legs, [leg, shin, foot], [[-.15, .070], [.3, .100], [.8, .102], [1.2, .094], [1.55, .080], [1.70, .050]], s, { n: 10, soft: 1 });
    flesh(k.on("shin" + side), wrist, [leg, shin, foot], [[1.62, .050], [1.68, .062], [1.80, .054], [1.90, .058], [1.96, .046]], s, { n: 9 });
    flesh(k.on("chest", "arm" + side, .09), sleeve, [arm, fore, hand], [[-.30, .060], [0, .080], [.45, .078], [.80, .088], [.86, .070]], s, { n: 10 });
    flesh(k.on("fore" + side), wrist, [fore, hand], [[.22, .050], [.30, .066], [.60, .060], [.90, .064], [.96, .046]], s, { n: 10 });
    for (const t of [.42, .78]) flesh(k, ROPE, [fore, hand], [[t - .05, .058], [t - .02, .070], [t + .02, .070], [t + .05, .058]], s, { n: 9 });
  });
  // Leaves and strips of leather hang from the belt.
  k.on("skirt");
  around([36, 72, 108, 144, 180, 216, 252, 288, 324], (x, z, a, i) => i % 2 ? leaf(k, [x * .135, .425, z * .125 + .008], [148, a, 0], .27, ...leaves[i % 3])
    : k.plate(strips[i / 2 % 2], [[-.052, .01], [.052, .01], [.062, -.12], [.026, -.16], [0, -.13], [-.030, -.18], [-.060, -.11]], .016, { at: [x * .150, .420, z * .142 + .008], rot: [-24, a, 0] }));
  k.plate(strips[1], [[-.062, .02], [.062, .02], [.070, -.17], [.030, -.23], [0, -.19], [-.036, -.25], [-.068, -.18]], .016, { at: [0, .415, .156], rot: [-12, 0, 0] });
  leaf(k, [.012, .400, .180], [168, 0, 0], .20, ...leaves[1]);
  band(k.on("hips"), ROPE, [0, .428, .008], .146, .024, 20, 5, { deep: .92, uneven: .14 });
  // Pouches, and a bone to fasten the belt.
  const pouch = (at, r, color, tip) => { k.loft(color, [[-1.4, .3], [-1.1, .85], [-.4, 1.05], [.35, .8], [.75, .42], [1.1, .6]].map(([y, w]) => [y * r, w * r]), { n: 10, at, tip }); k.ring(CORD, plus(at, [0, .75 * r, 0]), r * .46, r * .14, { rot: [90, 0, 0], n: 8 }); };
  pouch([-.105, .390, .140], .054, 0x9a5a2a, 0xc98a4c), pouch([-.170, .392, .066], .046, 0x7a4524, 0xa86c3c), pouch([.118, .388, .136], .046, 0x7a4524, 0xa86c3c);
  // A mantle of leaves in two rows, open at the throat; the lower one is the spell's.
  k.on("chest");
  around([-158, -122, -86, -52, 52, 86, 122, 158], (x, z, a, i) => leaf(k, [x * .085, .800, z * .075 - .01], [112, a, 0], .27, ...leaves[(i + 1) % 3]));
  // Teeth on a cord.
  band(k, STRAP, [0, .728, .020], .108, .014, 16, 4, { tilt: -.020 });
  around([-54, -32, -11, 11, 32, 54], (x, z, a, i) => k.spike(IVORY, [x * .122, .716 - z * .012, .020 + z * .122], [x * .150, .640 - z * .022 - i % 2 * .012, .024 + z * .150], .022, { tip: PALE, bend: [0, 0, .010] }));
}
function sickle(k, at) {
  k.limb(BARK, [at(.092, -.10, .034), at(.092, .10, .034)], [.018, .022], { n: 6 });
  k.limb(IVORY, [at(.092, .09, .034), at(.110, .17, .034), at(.160, .235, .034), at(.225, .235, .034), at(.268, .180, .034)], [[.022, .012], [.030, .012], [.030, .011], [.022, .009], 0], { n: 6, tip: PALE });
}

// A staff grown out of two stems twisted together, curled up like a fern at the top. The curl
// leans back, so it shows from above.
const CURL = (t, out = 1) => { const a = (-90 + t * 610) * RAD, r = (.180 - .140 * t) * out; return [.030 + Math.cos(a) * r, .820 + Math.sin(a) * r * .80, -Math.sin(a) * r * .60 - .10]; };
function staff(k, up) {
  const wood = 0x7a4a2a;
  k.on("staff").limb(c => c[1] > .85 ? 0x8f5c36 : c[1] > .4 ? wood : 0x5b3620, [[-.02, -.455, .01], [.016, -.25, .01], [-.008, 0, 0], [.014, .22, -.010], [-.030, .42, 0], [-.050, .58, .020]].map(up), [.022, .032, .025, .033, .030, .030], { n: 8, soft: 1 });
  const n = 17;
  k.limb(0x9a663c, [[-.050, .56, .018], ...Array.from({ length: n }, (_, i) => CURL(i / (n - 1)))].map(up), Array.from({ length: n + 1 }, (_, i) => .034 - .020 * i / n), { n: 7 });
  k.limb(0x57351f, Array.from({ length: 15 }, (_, i) => { const a = i * 1.15, y = -.38 + i * .070; return up([Math.cos(a) * .036 - (i > 10 ? (i - 10) * .010 : 0), y, Math.sin(a) * .036]); }), Array.from({ length: 15 }, (_, i) => i === 14 ? .006 : .015), { n: 5 });
  for (const [t, d] of [[.06, .10], [.20, .11], [.33, .10], [.45, .12]]) k.limb(wood, [CURL(t), CURL(t, 1 + d * 2.2), plus(CURL(t, 1 + d * 5), [.02, .03, 0])].map(up), [.020, .015, .003], { n: 5 });
}
function sprouts(k, up, leaves) {
  k.on("staff");
  for (const [t, a, size, i] of [[.03, 40, .16, 1], [.24, -80, .17, 0], [.40, 10, .20, 1], [.52, 60, .19, 0]]) leaf(k, up(CURL(t, 1.18)), [-34, 0, a], size, ...leaves[i]);
  leaf(k, up([.02, .47, .03]), [-20, 0, -70], .17, ...leaves[1]), leaf(k, up([-.05, .44, .03]), [-20, 0, 80], .15, ...leaves[0]);
}

function costumes(k, up) {
  // The spell burns in the curl of the staff.
  const spell = (key, glow, build) => k.gear("spell", key, () => { k.on("staff").ball(glow, up([.030, .820, -.090]), .052, { mat: GLOW }); build(glow); });
  const fan = (list, build) => { k.on("head"); around(list, (x, y, a, i) => build([x * .125, 1.045 + y * .035, -.010 - i % 2 * .035], [-30 - i % 2 * 12, 0, -a], i)); };
  const mantle = build => { k.on("chest"); around([-170, -140, -110, -80, -52, 52, 80, 110, 140, 170], (x, z, a, i) => build([x * .125, .765, z * .10 - .01], [112 + i % 2 * 8, a, 0], i)); };
  const druid = () => {
    clothes(k, DRUID), sprouts(k, up, GREEN);
    crest(k, () => beast(k));
    locks(k, (at, rot, size, i) => leaf(k, at, rot, size, ...GREEN[i % 3]));
    fan([-78, -52, -26, 0, 26, 52, 78], (at, rot, i) => leaf(k, at, rot, i % 2 ? .27 : .33, ...GREEN[i % 3]));
    mantle((at, rot, i) => leaf(k, at, rot, .37, ...GREEN[i % 3]));
  };
  k.gear("spell", null, druid);
  // War Chant: a bonnet of hawk's feathers over a leather cap, red cloth, autumn leaves, a drum.
  spell("haste", 0xffa52e, () => {
    clothes(k, DRUMMER), sprouts(k, up, AUTUMN);
    cap(k, 0x8a4526, 0xb5683a);
    band(k, CORD, [0, .952, .012], .206, .024, 20, 4, { deep: 1.03, tilt: .055 });
    k.gem(0xffa52e, [0, 1.020, .232], .036, .07);
    k.both(s => k.ball(0xa03522, [s * .100, .998, .200], .026, { detail: 1 }));
    fan([-100, -78, -56, -34, -12, 12, 34, 56, 78, 100], (at, rot, i) => feather(k, at, rot, [.42, .48][i % 2], [0xe2662a, 0xf4b13a][i % 2], [0x7c2414, 0xb5452a][i % 2]));
    locks(k, (at, rot, size, i) => feather(k, at, rot, size, [0x9c3620, 0xd98a30][i % 2], 0x5f1e12));
    mantle((at, rot, i) => leaf(k, at, rot, .37, ...AUTUMN[i % 3]));
    const drum = { n: 14, at: [-.250, .350, .060], rot: [35, 0, 30] };
    k.on("hips").loft(BARK, [[-.09, .11], [0, .128], [.09, .115]], { ...drum, tip: 0x8d683d });
    for (const y of [-.062, .062]) k.loft(CORD, [[y - .013, .130], [y + .013, .130]], drum);
    k.loft(IVORY, [[.09, .122], [.112, .11]], { ...drum, tip: PALE });
  });
  // Bone Shield: a horned helmet cut from a great skull, dark hide, plates and ribs of bone.
  spell("shield", 0x9fb8ff, glow => {
    clothes(k, BONES);
    cap(k, IVORY, PALE, { jitter: .02 });
    k.on("head").both(s => {
      k.ball(0x241814, [s * .082, 1.038, .186], [.040, .032, .030], { jitter: 0, detail: 1 });
      k.ball(glow, [s * .080, 1.038, .212], [.017, .015, .012], { mat: GLOW });
      k.limb(PALE, [[s * .010, 1.040, .222], [s * .080, 1.088, .200], [s * .165, 1.050, .125]], [.018, .024, .012], { n: 6 });
      k.plate(IVORY, [[-.034, .10], [.040, .10], [.026, -.05], [-.006, -.10], [-.030, -.03]], .022, { at: [s * .186, .880, .078], rot: [0, s * 68, 0] });
      k.limb((c, n, i) => i > 47 ? IVORY : i % 24 < 12 ? 0x8a6a44 : 0xb8985f, [[.120, 1.070, -.010], [.220, 1.115, -.030], [.330, 1.150, -.040], [.415, 1.240, -.020], [.410, 1.365, .060]].map(p => flip(p, s)), [.060, .064, .056, .040, 0], { n: 12, soft: 1 });
    });
    k.spike(PALE, [0, 1.095, .150], [0, 1.200, .200], .030);
    const hide = (at, rot, size, i) => blade(k, at, rot, size, [.10, .20, .22, .15, .19, .08, .10, 0], ...HIDE[i % 3], { fold: .1 });
    locks(k, hide), mantle((at, rot, i) => hide(at, rot, .37, i));
    k.both((s, side) => { for (const [x, y, w, a] of [[.150, .800, .092, 20], [.215, .765, .084, 42]]) k.on("chest", "arm" + side, .09).loft(IVORY, [[-.030, w * 1.08], [.010, w], [.040, w * .66], [.054, w * .1]], { n: 11, at: [s * x, y, .010], rot: [0, 0, s * -a], tip: PALE }); });
    ribs(k.on("chest"), IVORY, [[.655, .160, .130], [.590, .168, .140]], .020);
    const round = { at: [-.360, .480, .140], rot: [90, -48, 0], n: 18 };
    k.on("foreR").loft(IVORY, [[-.02, .20], [.025, .215], [.055, .12]], { ...round, tip: PALE, jitter: .03 });
    k.gem(glow, [-.410, .490, .186], .062, .1);
  });
  // Mending: the skull and the leaves, and red mushrooms growing on them.
  spell("heal", 0x8dff6a, glow => {
    druid();
    crest(k, () => k.both(s => k.ball(glow, [s * .060, .046, .032], [.014, .013, .018], { mat: GLOW })));
    const mushroom = (at, r, rot) => {
      k.loft(0xfff1d6, [[-r * 1.2, r * .34], [0, r * .30]], { n: 7, at, rot });
      k.loft(0xd9502c, [[-r * .12, r * .55], [-r * .16, r], [r * .20, r * .92], [r * .52, r * .56], [r * .64, r * .06]], { n: 12, at, rot, tip: 0xf08a4a });
      for (const [a, q] of [[20, .62], [110, .55], [200, .66], [290, .58], [0, 0]]) k.ball(PALE, plus(at, turned([Math.sin(a * RAD) * q * r, r * (.66 - q * .42), Math.cos(a * RAD) * q * r], [rot[0], 0, rot[2]])), r * .17);
    };
    mushroom([.240, .850, -.050], .165, [-6, 0, -18]), mushroom([-.245, .860, -.045], .185, [-4, 0, 20]);
    mushroom(k.on("head") && [.010, 1.130, -.120], .215, [-22, 0, -4]);
  });
  // Free Step: an owl for a hood, teal cloth, a mantle of its feathers and its wings on the staff.
  spell("ward", 0x9fe8ff, glow => {
    clothes(k, OWL);
    const owl = (at, rot, size, i) => feather(k, at, rot, size, i % 2 ? 0xf2ead2 : 0xd9e4e6, 0x6b5a42);
    cap(k, 0xd8ceb2, 0xf6f0dc);
    k.on("head").both(s => {
      k.loft(0xfff8e4, [[0, .078], [.020, .070]], { n: 14, at: [s * .076, 1.055, .176], rot: [62, s * 22, 0] });
      k.loft(0x8a6f4c, [[.018, .050], [.030, .044]], { n: 12, at: [s * .076, 1.055, .176], rot: [62, s * 22, 0] });
      k.ball(glow, [s * .084, 1.072, .205], .032, { mat: GLOW, detail: 1 });
      [[.42, -26], [.30, -58]].forEach(([size, a], i) => owl([s * .120, 1.095, .060 - i * .05], [-24, 0, s * a], size, i));
    });
    k.spike(0xe8a73a, [0, 1.058, .205], [0, .985, .262], .030, { tip: 0x9c6a1c });
    locks(k, owl), mantle((at, rot, i) => owl(at, rot, .42, i));
    k.on("staff").both(s => [24, 52, 80].forEach((a, i) => owl(up([s * .02 - .04, .60 - i * .03, -.02]), [-30, 0, s * -a], [.26, .30, .26][i], i)));
  });
}
// Spell power: river stones with a rune in the spell's colour, one more each level.
function power(k) {
  const stone = (glow, [x, y, z], size) => { k.ball(0x6f6d60, [x, y, z], [size, size * 1.25, size * .8], { tip: 0xa3a08c, detail: size > .08 ? 1 : 0 }); k.gem(glow, [x, y, z + size * .55], size * .5, size * .95); };
  for (const [spell, glow] of [["haste", 0xffb52e], ["shield", 0x9fb8ff], ["heal", 0x8dff6a], ["ward", 0x9fe8ff]]) k.gear("spell", spell, () => {
    k.gear("power", 1, () => stone(glow, [.125, .455, .185], .050));
    k.gear("power", 2, () => k.both((s, side) => stone(glow, [s * .152, .640, .200], .058)));
    k.gear("power", 3, () => k.on("halo").both(s => stone(glow, [s * .30, 1.14, -.26], .080)));
    k.gear("power", 4, () => { stone(glow, [0, 1.36, -.32], .095); k.ring(BARK, [0, 1.10, -.28], .27, .022, { rot: [12, 0, 0], tip: 0x8d683d }); });
  });
}
// Quick casting: scrolls on its back, charms on the staff, a book on the hip.
function casting(k, up) {
  k.gear("casting", 1, () => { for (const [x, y, z] of [[-.10, .790, -.250], [0, .840, -.270], [.10, .790, -.250]]) k.on("chest").limb(IVORY, [[x - .055, y - .012, z], [x + .055, y + .012, z]], [.036, .036], { n: 8, tip: PALE }).limb(REDTIP, [[x - .012, y, z], [x + .012, y, z]], [.040, .040], { n: 8 }); });
  k.gear("casting", 2, () => {
    rope(k.on("staff"), up([0, .270, 0]), .040, .020, { n: 8, rot: [92, 0, -4] });
    for (const [x, c] of [[-.05, 0xd9482a], [0, 0xf0bf3c], [.05, 0x1f62c4]]) k.plate(c, [[-.02, 0], [.02, 0], [.035, -.12], [0, -.22], [-.035, -.12]], .012, { at: up([x, .265, .045 - Math.abs(x) * .3]), rot: [-6, x * 300, x * 160] });
  });
  k.gear("casting", 3, () => k.on("hips").box(DARK, [.232, .350, .020], [.060, .200, .165], { rot: [0, -8, 14], tip: BARK }).box(IVORY, [.232, .352, .026], [.040, .180, .165], { rot: [0, -8, 14] }).box(CORD, [.258, .350, .020], [.014, .060, .060], { rot: [0, -8, 14] }));
}
// Health: steel round the forearms, steel on the shoulders, a collar of tusks.
function health(k) {
  k.gear("health", 3, () => k.both((s, side) => flesh(k.on("fore" + side), STEEL, [k.b.fore, k.b.hand], [[.30, .066], [.36, .072], [.84, .062], [.92, .066]], s, { n: 12, mat: METAL, tip: STEELTIP })));
  k.gear("health", 6, () => k.both((s, side) => k.on("arm" + side).loft(STEEL, [[-.054, .100], [-.044, .108], [-.012, .102], [.024, .074], [.050, .012]], { n: 12, at: [s * .205, .735, .010], rot: [0, 0, s * -34], mat: METAL, tip: STEELTIP })));
  k.gear("health", 9, () => { band(k.on("chest"), ROPE, [0, .755, .012], .124, .024, 14, 5, { uneven: .12 }); around([-84, -58, -32, 32, 58, 84], (x, z) => k.spike(IVORY, [x * .13, .755, z * .125], [x * .235, .645, z * .245], .034, { tip: PALE, bend: [x * .03, .03, z * .03] })); });
}
