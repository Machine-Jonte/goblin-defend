// The shaman: an old goblin that lives in the woods, bent and blue, with signs painted on its skin. A beast's skull on its brow, leaves for a
// hood and a mantle, pouches on its belt and a staff that has grown into a spiral. All of that
// is what the healer wears; every other spell has a hood or a helmet and clothes of its own.
import { Vector3 } from "../vendor/three/three.module.js";
import { biped, METAL, GLOW } from "./kit.js";
import { between, cross, dot, flip, hoops, minus, plus, unit } from "./cut.js";
import { band, ease, figure, fitted, flesh, palm, strap, tread, TAU, TOOTH } from "./figure.js";
import { BODY, goblinoid, head, limbs } from "./goblin.js";
import { ribs } from "./outfit.js";
import { blade, turned, leaf, feather, rope, BARK, IVORY, ROPE } from "./parts.js";

const RAD = Math.PI / 180, DARK = 0x4a2d1a, PALE = 0xfffbe8, STEEL = 0x8492a0, STEELTIP = 0xc9d6e0, REDTIP = 0xb83324, CORD = 0xf0bf3c;
const STRAP = 0x7c4526, HAIR = 0x33401f;
// Its skin, as goblin.js wants it, and the paint on it.
const TONE = { skin: 0x4f7ca4, light: 0x7aa3c0, shade: 0x2e5075, ear: 0x7c5a86, mouth: 0x14243a }, INK = 0x9fe9f5, PAINT = { mat: GLOW, fine: .024 };
const TIP = [-.02, -.455, .01], HEIGHT = 1.815;
const GREEN = [[0x3f6d2a, 0x8fb24e], [0x56822f, 0xb5cc66], [0x34592a, 0x7da048]];
const AUTUMN = [[0xb8481e, 0xf0a040], [0xd07a26, 0xf7cc62], [0x8f3218, 0xd8742e]], HIDE = [[0x4a5468, 0x8d9ab0], [0x3b4356, 0x76839b], [0x5c677c, 0xa3afc2]], DOWN = [[0x2f7180, 0x8fd0d4], [0xe6e4d6, 0xffffff], [0x3c8794, 0xa9e0e0]];
// What each spell is dressed in: tunic, sleeves, trousers, wrists, the strips on the belt, and
// the leaves (or hide, or down) that go with it.
const DRUID = { cloth: 0x6a5a2c, sleeve: 0x4d5a26, legs: 0x5f6530, wrist: 0xb0642c, strips: [0x9a5a2a, 0xc08040], leaves: GREEN };
const DRUMMER = { cloth: 0xa03522, sleeve: 0xc9862e, legs: 0x5a3622, wrist: 0x7c4526, strips: [0xd89a34, 0x8a2a1c], leaves: AUTUMN };
const BONES = { cloth: 0x39435a, sleeve: 0x2f374a, legs: 0x4a4a52, wrist: IVORY, strips: [0x596784, 0x2f374a], leaves: HIDE };
const OWL = { cloth: 0x2b6f80, sleeve: 0xd8d4c0, legs: 0x3a4a58, wrist: 0x8a6a44, strips: [0xe8e2cc, 0x2f8294], leaves: DOWN };
const around = (list, build) => list.forEach((a, i) => build(Math.sin(a * RAD), Math.cos(a * RAD), a, i));

const FORE = [.224, .532, .004], HAND = [.296, .474, .112];
export const FIST = palm(FORE, HAND, 1, [0, 1, 0]);
// `brewing`: by the camp fire it has put its staff away. It holds the spoon it stirs with, and its
// fists turn in their wrists.
export function shaman(brewing = false) {
  const b = { ...BODY, fore: FORE, hand: HAND }, k = goblinoid(b);
  const left = FIST, right = brewing ? left : palm(b.fore, b.hand, 1, [.2, .3, 1]);
  const away = build => brewing ? k.gear("camp", [0, 0], build) : build();
  const grip = left(.092, 0, .034), up = p => plus(grip, turned(p, [3, 0, -4])), tip = up(TIP), arms = [];
  k.joint("skirt", "hips", [0, .42, 0]).joint("halo", "chest", [0, .98, -.12]).joint("cape", "chest", [0, .77, -.04]).joint("crown", "head", [0, 1.10, -.02], false, [0, 1, 0]).joint("staff", "foreL", grip);
  k.both((s, side) => k.joint("toe" + side, "foot" + side, flip([b.foot[0] + .012, .024, b.foot[2] + BALL], s), false, [0, 0, 1]));
  if (brewing) k.both((s, side) => k.joint("hand" + side, "fore" + side, flip(b.hand, s)));
  const arm = (s, side) => arms.push(flesh(k, TONE.skin, [b.arm, b.fore, b.hand], [[-.42, .046], [-.17, .061], [.10, .062], [.5, .054], [.84, .044], [1.1, .043], [1.42, .053], [1.75, .047], [2.06, .036]], s, { n: 10, soft: 1 }).parts.at(-1));
  limbs(k, right, { left, dressed: true, arm, toes: true, wrists: brewing, tone: TONE });
  const chest = torso(k), { skull, nose, ears } = head(k, { lit: 0xfff6c9, hair: HAIR, grim: true, tone: TONE });
  away(() => staff(k, up)), costumes(k, up, chest, away), power(k), casting(k, up), health(k);
  if (brewing) k.gear("camp", 1, () => spoon(k));
  else for (const spell of [null, "haste", "heal", "ward"]) k.gear("spell", spell, () => {
    const at = (d, w, n) => flip(right(d, w, n), -1);
    k.gear("camp", [0, 0], () => sickle(k.on("foreR"), at)).gear("camp", 1, () => flask(k.on("foreR"), at));
  });
  hunch(k), tattoos(k, { skull, nose, ears, arms, chest });
  return k.creature("gd2-shaman", HEIGHT, gait(minus(tip, grip)));
}

// Its back is bent: above the belt the spine curls forward, with a hump behind the shoulders, and
// the head hangs in front of it. All it wears was drawn on a straight back and bends along; the
// head and the arms keep their shape and go where the neck and the shoulders go.
const BEND = 27 * RAD, LOW = .50, HIGH = .80;
function hunch(k) {
  const turn = y => BEND * ease((y - LOW) / (HIGH - LOW)), spine = y => {
    let up = Math.min(y, LOW), out = 0;
    for (let i = 0, d = Math.max(0, y - LOW) / 24; i < 24; i++) { const a = turn(LOW + (i + .5) * d); up += Math.cos(a) * d, out += Math.sin(a) * d; }
    return [up, out];
  };
  const bent = ([x, y, z]) => {
    if (y <= LOW) return [x, y, z];
    const [up, out] = spine(y), a = turn(y), hump = .040 * Math.exp(-(((y - .70) / .10) ** 2)) * ease(-z / .10) * Math.exp(-((x / .16) ** 2));
    return [x, up - (z - hump) * Math.sin(a), out + (z - hump) * Math.cos(a)];
  };
  const go = at => minus(bent(at), at), neck = plus(go(k.b.head), [0, -.012, .020]), shoulder = go(k.b.arm);
  const name = i => k.bones[i].name, rigid = n => /^(head|ear|crown|halo)/.test(n) ? neck : /^(arm|fore|staff)/.test(n) ? shoulder : null;
  for (const part of k.parts) {
    const own = rigid(name(part.chain[0])), sleeve = part.chain.some(i => /^arm/.test(name(i)));
    part.drawn = part.p.map(p => p.clone());
    for (const p of part.p) {
      const at = p.toArray(), way = own || (sleeve ? between(go(at), shoulder, ease((Math.abs(at[0]) - .09) / .08)) : go(at));
      p.set(...plus(at, way));
    }
  }
  for (const j of k.bones) j.at = plus(j.at, rigid(j.name) || go(j.at));
}

// Pale signs on its skin: painted, so they bend with it. Each is a field, below zero where the
// colour goes, over the part as it was drawn on a straight back.
const line = (x, y, width) => Math.abs(y - x) - width, saw = (x, n) => Math.abs((x * n % 1 + 1) % 1 * 2 - 1);
// Strokes through [x, y, half their width].
const strokes = list => (x, y) => Math.min(...list.flatMap(q => q.slice(1).map((b, i) => {
  const a = q[i], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) - a[2] - (b[2] - a[2]) * t;
})));
function tattoos(k, { skull, nose, ears, arms, chest }) {
  // Claws under the eyes and a mark on the chin; bars over the nose and the ears.
  const face = strokes([[[.054, .864, .004], [.070, .836, .011], [.074, .800, .003]], [[.096, .868, .004], [.112, .832, .013], [.110, .776, .003]], [[.136, .878, .004], [.150, .842, .011], [.142, .792, .003]], [[0, .770, .009], [0, .735, .004]], [[.034, .762, .007], [.026, .738, .002]]]);
  k.ink(skull, ([x, y, z]) => z > .03 ? face(Math.abs(x), y) : .1, INK, PAINT);
  k.ink(nose, ([x, , z]) => Math.min(line(.262, z + Math.abs(x) * .4, .009), line(.300, z + Math.abs(x) * .4, .008)), INK, PAINT);
  for (const ear of ears) k.ink(ear, ([x, y]) => { const u = Math.abs(x) + (y - .95) * .35; return Math.min(line(.290, u, .012), line(.350, u, .009), line(.402, u, .006)); }, INK, { ...PAINT, fine: .03 });
  // Round the arms: a zigzag, and a band with teeth.
  const { arm, fore, hand } = k.b, upper = Math.hypot(...minus(fore, arm)), lower = Math.hypot(...minus(hand, fore));
  const along = (p, a, b, long) => { const way = minus(b, a).map(v => v / long), q = minus(p, a), v = dot(q, way), off = plus(q, way, -v), side = unit(cross(way, [0, 0, 1])); return [v, Math.atan2(off[2], dot(off, side)) / TAU, Math.hypot(...off)]; };
  for (const part of arms) k.ink(part, ([x, y, z]) => {
    const p = [Math.abs(x), y, z], u = along(p, arm, fore, upper), f = along(p, fore, hand, lower), [v, turn] = u[0] < upper ? u : [upper + f[0], f[1]];
    return Math.min(line(.076 + .034 * saw(turn, 3), v, .010) * .8, Math.max(.140 - v, v - .152 - .034 * saw(turn, 4)) * .8);
  }, INK, PAINT);
  // Ribs and a spear on the chest, a chevron on the back.
  const ribs = strokes([[[0, .690, .004], [0, .600, .014], [0, .545, .004]], [[.120, .690, .004], [.080, .640, .013], [.034, .612, .004]], [[.132, .632, .004], [.086, .586, .013], [.034, .560, .004]]]);
  k.ink(chest, ([x, y, z]) => z > 0 ? ribs(Math.abs(x), y) : line(.60, y + Math.abs(x) * .4, .012), INK, PAINT);
}

// The walk: bent over, in short flat steps that hardly leave the ground, swaying from side to side
// over every four of them. The staff comes down at the second, stands while the body passes it and
// is carried on over the other two. The run takes four steps as well, so the game can go from one to
// the other at any point; both feet leave the ground in it, and the staff hangs level in the hand.
const BALL = .110, STRIDE = { speed: 1.8 / .64, step: .50, duty: .54, lift: .026 }, STAFF = { land: .25, stand: .27, from: .19, lift: .035, lean: [-15, 22] };
const ELBOW = new Vector3(.8, -.2, -.6), RUN = { step: .54, duty: .32, lift: .045 };
const sole = tread({ ...STRIDE, high: BODY.foot[1], ball: BALL, heel: -.056, land: 9, leave: 34 });
const stamp = tread({ ...RUN, high: BODY.foot[1], ball: BALL, heel: -.056, land: 5, leave: 40 });
const gait = foot => rig => {
  const { speed, step, duty } = STRIDE, round = (t, at, n = 1) => Math.cos((t - at) * n * TAU), hold = rig.at("staff").clone(), low = new Vector3(...foot);
  // Holds the staff at a tilt, the hand at `x`, `y` and `z` from where it is at rest.
  const carry = (p, rot, [x, y, z]) => rig.grasp(p, hold.clone().add(new Vector3(x, y, z).multiplyScalar(rig.scale)), rot, ["armL", "foreL", "staff"], () => ELBOW);
  // The same, but `y` and `z` are for its foot.
  const lean = (p, pitch, y = 0, z = 0) => carry(p, [pitch, 0, 0], new Vector3(0, y, z).add(low).sub(new Vector3(...turned(foot, [pitch, 0, 0]))).toArray());
  const clips = biped({
    speed, step, duty, lean: 5, idle: 2.6, look: 6, crouch: .035, death: "staff",
    arms: { R: { arm: [-16, 0, 4], fore: [-30, 0, 0] } },
    extra(p, t, wave, still) {
      p.skirt = [0, wave(t), 0], p.halo = [0, 0, wave(t) * 7, 0, wave(t, .3) * .03, 0], p.crown = [wave(t, -.2) * 1.5, 0, wave(t, .1) * 2], p.cape = [wave(t, -.1), 0, 0];
      for (const [s, side] of [[1, "L"], [-1, "R"]]) p["ear" + side] = [0, s * wave(t, .2) * 2, s * (-12 + wave(t, .5) * 2)];
      lean(p, 0);
    }
  })(rig);
  // t runs over four steps, u over two: 0 when the left foot lands, .5 when the right one does.
  clips[0] = rig.loop("Walk", 2 * step * rig.scale / (duty * speed), t => {
    const u = t * 2 % 1, drop = round(u, .10, 2), over = round(u, .30), sway = round(t, .32);
    const p = { root: [0, 0, 0, 0, 0, 0], hips: [3, -8 * round(u, .02), 3 * over, .022 * over + .012 * sway, -.050 - .014 * drop, .006 * round(u, .35, 2)] };
    p.chest = [6 + 2.5 * round(u, .16, 2), 9 * round(u, .05) + 5 * round(t, .30), -4 * over + 6 * sway, 0, 0, 0];
    p.head = [-7 - 4 * round(u, .24, 2), -6 * round(u, .07) - 5 * round(t, .34), 2 * round(u, .36) - 8 * round(t, .40), 0, 0, .008 * round(u, .30, 2)];
    for (const [s, side] of [[1, "L"], [-1, "R"]]) {
      const own = (u + (s > 0 ? 0 : .5)) % 1, f = sole(own), to = rig.at("foot" + side).clone();
      to.x -= s * .012 * rig.scale, to.y += f.y * rig.scale, to.z += f.z * rig.scale;
      rig.plant(p, side, to, f.pitch, ["leg", "shin", "foot"]);
      p["toe" + side] = [-f.toe, 0, 0];
      p["ear" + side] = [5 * round(u, .28, 2), s * 4 * round(u, .30, 2), s * (-13 + 6 * round(u, .30, 2)) - 5 * round(t, .46)];
    }
    p.armR = [-14 + 15 * round(u, .52), 0, -4 - 2 * drop + 4 * sway], p.foreR = [-32 - 8 * round(u, .62), 0, 0];
    const at = (t - STAFF.land + 1) % 1, far = 2 * step / duty, back = STAFF.from - far * STAFF.stand, [first, last] = STAFF.lean;
    if (at < STAFF.stand) lean(p, first + (last - first) * at / STAFF.stand, 0, STAFF.from - far * at);
    else { const v = (at - STAFF.stand) / (1 - STAFF.stand), e = ease(v); lean(p, last + (first - last) * e, STAFF.lift * Math.sin(Math.PI * v), back + (STAFF.from - back) * e - far * (1 - STAFF.stand) * v * (1 - v) * (1 - 2 * v) * .25); }
    p.skirt = [3 + 5 * round(u, .22, 2), 7 * round(u, .12), -3 * over - 5 * round(t, .42)];
    p.halo = [0, 0, 7 * round(t, .5), 0, .03 * round(u, .4, 2), 0];
    p.crown = [-3 + 6 * round(u, .34, 2), 0, -9 * round(t, .47)];
    p.cape = [2.5 * round(u, .26, 2), 5 * round(u, .15), -4 * round(t, .42)];
    return p;
  }, 64);
  clips.push(rig.loop("Run", 2 * RUN.step * rig.scale / (RUN.duty * speed), t => {
    // Lowest in the middle of a step, highest between two.
    const u = t * 2 % 1, up = -round(u, RUN.duty / 2, 2), over = round(u, .16), sway = round(t, .30);
    const p = { root: [0, 0, 0, 0, 0, 0], hips: [9, -11 * round(u, .02), 3 * over, .012 * over, -.046 + .036 * up, 0] };
    p.chest = [11 - 3 * up, 15 * round(u, .03), -3 * over + 3 * sway, 0, 0, 0];
    p.head = [-25 + 3 * round(u, .30, 2), -8 * round(u, .05), 2 * over - 4 * round(t, .38), 0, 0, 0];
    for (const [s, side] of [[1, "L"], [-1, "R"]]) {
      const own = (u + (s > 0 ? 0 : .5)) % 1, f = stamp(own), to = rig.at("foot" + side).clone();
      // The heel is thrown up behind before the knee comes through.
      const kick = own < RUN.duty ? 0 : Math.sin(Math.PI * Math.min(1, (own - RUN.duty) / (1 - RUN.duty) * 1.35)) ** 2;
      to.x -= s * .024 * rig.scale, to.y += (f.y + .045 * kick) * rig.scale, to.z += f.z * rig.scale;
      rig.grasp(p, to, [f.pitch + 46 * kick, 0, 0], ["leg" + side, "shin" + side, "foot" + side], line => new Vector3(s * .3, line.z, -line.y));
      p["toe" + side] = [-f.toe, 0, 0];
      p["ear" + side] = [9 * round(u, .30, 2), s * (-8 + 4 * round(u, .30, 2)), s * (-20 + 8 * round(u, .32, 2))];
    }
    p.armR = [-4 + 34 * round(u, .52), 0, -10], p.foreR = [-62 - 14 * round(u, .56), 0, 0];
    carry(p, [62 + 5 * round(u, .10) + 2 * round(u, .30, 2), 17 + 4 * round(u, .06), 0], [.012, -.085 + .012 * round(u, .26, 2), -.130 - .050 * round(u, .02)]);
    p.skirt = [10 + 8 * round(u, .24, 2), 9 * round(u, .12), -3 * over];
    p.halo = [-4, 0, 5 * round(t, .44), 0, .035 * round(u, .36, 2), 0];
    p.crown = [-7 + 7 * round(u, .32, 2), 0, -6 * round(t, .44)];
    p.cape = [9 + 5 * round(u, .28, 2), 6 * round(u, .15), -3 * round(t, .40)];
    return p;
  }, 64));
  return clips;
};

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

// The bare part of its body, above the tunic.
const torso = k => k.on("hips", "chest", .14).skin(TONE.skin, hoops([[0, .44, .010], [0, .52, .008], [0, .59, .002], [0, .67, -.006], [0, .725, -.002], [0, .765, .010]], [[.120, .110], [.126, .114], [.138, .110], [.136, .100], [.098, .082], [.064, .064]], 14, { first: [0, 1, 0], last: [0, 1, 0] }), { soft: 1 }).parts.at(-1);
function clothes(k, body, { cloth, sleeve, legs, wrist, strips, leaves }) {
  const { leg, shin, foot, arm, fore, hand } = k.b;
  k.on("hips", "chest", .14).skin((c, n, i) => i > 97 ? sleeve : cloth, hoops([[0, .36, .006], [0, .42, .010], [0, .47, .010], [0, .508, .008], [0, .524, .006]], [[.128, .120], [.142, .130], [.138, .128], [.144, .128], [.132, .114]], 14, { first: [0, 1, 0], last: [0, 1, 0] }), { soft: 1, crisp: true });
  strap(k.on("chest"), body, STRAP, [0, .60, 0], [.80, .60, 0], [-.60, .80, 0], .024);
  k.both((s, side) => {
    // Baggy trousers, bound at the ankles; a cap of cloth on the shoulders and leather on the wrists.
    flesh(k.on("hips", "leg" + side, "shin" + side, .09), legs, [leg, shin, foot], [[-.15, .070], [.3, .100], [.8, .102], [1.2, .094], [1.55, .080], [1.70, .050]], s, { n: 10, soft: 1 });
    flesh(k.on("shin" + side), wrist, [leg, shin, foot], [[1.62, .050], [1.68, .062], [1.80, .054], [1.90, .058], [1.96, .046]], s, { n: 9 });
    flesh(k.on("chest", "arm" + side, .09), sleeve, [arm, fore, hand], [[-.36, .056], [0, .078], [.22, .080], [.34, .088], [.38, .068]], s, { n: 10 });
    flesh(k.on("fore" + side), wrist, [fore, hand], [[.70, .046], [.74, .060], [.94, .060], [.98, .044]], s, { n: 10 });
    for (const t of [.84]) flesh(k, ROPE, [fore, hand], [[t - .05, .058], [t - .02, .070], [t + .02, .070], [t + .05, .058]], s, { n: 9 });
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
  around([-160, -126, -94, -62, 62, 94, 126, 160], (x, z, a, i) => leaf(k, [x * .085, .800, z * .075 - .01], [112, a, 0], .27, ...leaves[(i + 1) % 3]));
  // Teeth on a cord.
  band(k, STRAP, [0, .728, .020], .108, .014, 16, 4, { tilt: -.020 });
  around([-54, -32, -11, 11, 32, 54], (x, z, a, i) => k.spike(IVORY, [x * .122, .716 - z * .012, .020 + z * .122], [x * .150, .668 - z * .018 - i % 2 * .010, .024 + z * .150], .019, { tip: PALE, bend: [0, 0, .010] }));
}
function sickle(k, at) {
  k.limb(BARK, [at(.092, -.10, .034), at(.092, .10, .034)], [.018, .022], { n: 6 });
  k.limb(IVORY, [at(.092, .09, .034), at(.110, .17, .034), at(.160, .235, .034), at(.225, .235, .034), at(.268, .180, .034)], [[.022, .012], [.030, .012], [.030, .011], [.022, .009], 0], { n: 6, tip: PALE });
}
// What it stirs its brew with by the camp fire: a long wooden spoon, straight through the fist.
function spoon(k) {
  const { reach, across, out } = FIST, at = ([x, y, z = 0]) => plus(plus(plus(FIST(.092, 0, .034), across, y), reach, x), out, z);
  k.on("handL").limb(c => c[1] > .56 ? 0xb07a45 : 0x8a5a30, [[0, -.36], [.003, -.20], [0, -.13], [0, 0], [.003, .10], [-.002, .150], [-.002, .172]].map(at), [.018, .021, .022, .022, .021, .029, .017], { n: 8, soft: 1 });
  k.limb(0x9a6838, [[0, -.32], [0, -.36], [.006, -.41], [.004, -.46], [0, -.485]].map(at), [[.020, .018], [.052, .024], [.074, .032], [.058, .026], [.012, .010]], { n: 10, soft: 1 });
}
// What it has laid aside meanwhile: its staff, standing on its foot, and the flask it poured from.
export function laidAside() {
  const k = figure(BODY).joint("staff", "root", [0, 0, 0]), up = p => minus(p, TIP);
  staff(k, up), sprouts(k, up, GREEN);
  return k;
}
export function flask(k = figure(BODY).on("root"), at = (d, y) => [0, y + .13, 0]) {
  const up = (y, r) => [at(.092, y, .034), r];
  const [glass, neck] = [[up(-.13, 0), up(-.12, .050), up(-.06, .078), up(0, .050), up(.03, .026)], [up(.03, .026), up(.09, .024), up(.10, .036), up(.12, .034)]];
  k.limb(0x8dff5a, glass.map(g => g[0]), glass.map(g => g[1]), { n: 8, mat: GLOW }).limb(PALE, neck.map(g => g[0]), neck.map(g => g[1]), { n: 7 });
  return k;
}

// A staff grown out of two stems twisted together, curled up like a fern at the top. The curl
// leans back, so it shows from above.
const CURL = (t, out = 1) => { const a = (-90 + t * 610) * RAD, r = (.180 - .140 * t) * out; return [.030 + Math.cos(a) * r, .820 + Math.sin(a) * r * .80, -Math.sin(a) * r * .60 - .10]; };
function staff(k, up) {
  const wood = 0x7a4a2a;
  k.on("staff").limb(c => c[1] > .85 ? 0x8f5c36 : c[1] > .4 ? wood : 0x5b3620, [TIP, [.016, -.25, .01], [-.008, 0, 0], [.014, .22, -.010], [-.030, .42, 0], [-.050, .58, .020]].map(up), [.022, .032, .025, .033, .030, .030], { n: 8, soft: 1 });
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

function costumes(k, up, body, away) {
  // The spell burns in the curl of the staff.
  const spell = (key, glow, build) => k.gear("spell", key, () => { k.on("staff").ball(glow, up([.030, .820, -.090]), .052, { mat: GLOW }); build(glow); });
  const fan = (list, build) => { k.on("head", "crown", .30); around(list, (x, y, a, i) => build([x * .125, 1.045 + y * .035, -.010 - i % 2 * .035], [-30 - i % 2 * 12, 0, -a], i)); };
  const mantle = build => { k.on("cape"); around([-170, -142, -114, -87, -60, 60, 87, 114, 142, 170], (x, z, a, i) => build([x * .125, .765, z * .10 - .01], [112 + i % 2 * 8, a, 0], i)); };
  const druid = () => {
    clothes(k, body, DRUID), away(() => sprouts(k, up, GREEN));
    crest(k, () => beast(k));
    locks(k, (at, rot, size, i) => leaf(k, at, rot, size, ...GREEN[i % 3]));
    fan([-78, -52, -26, 0, 26, 52, 78], (at, rot, i) => leaf(k, at, rot, i % 2 ? .27 : .33, ...GREEN[i % 3]));
    mantle((at, rot, i) => leaf(k, at, rot, .37, ...GREEN[i % 3]));
  };
  k.gear("spell", null, druid);
  // War Chant: a bonnet of hawk's feathers over a leather cap, red cloth, autumn leaves, a drum.
  spell("haste", 0xffa52e, () => {
    clothes(k, body, DRUMMER), sprouts(k, up, AUTUMN);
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
    clothes(k, body, BONES);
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
    clothes(k, body, OWL);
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
    k.gear("power", 1, () => { k.on("hips"); stone(glow, [.125, .455, .185], .050); });
    k.gear("power", 2, () => k.on("chest").both(s => stone(glow, [s * .152, .640, .200], .058)));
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
