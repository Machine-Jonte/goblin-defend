// The troll: a hill of a back on four limbs, moss and stones on top of it. It walks on its
// knuckles as well as its feet, and its head hangs in front with the jaw first.
import { biped, GLOW, METAL } from "./kit.js";
import { addPose, fall } from "./fall.js";
import { cross, dot, flip, hoop, hoops, minus, mould, plus, unit } from "./cut.js";
import { band, ear, eye, figure, fitted, flesh, foot, mirrored, TAU, TOOTH } from "./figure.js";
import { shingles, leaf, branch, trophy, PLANKS, BARK, HEARTWOOD, ROPE, LICHEN, IVORY, MOSS } from "./parts.js";
import { Vector3 } from "../vendor/three/three.module.js";

const RAD = Math.PI / 180;
const SKIN = 0x758c48, BACK = 0x839a50, LIGHT = 0xa2b06c, PALE = 0xb4bb84, FUR = 0x54402e, TIPS = 0x8a6d4c, CORD = 0x3d2c1e, IRON = 0x77736c, LEATHER = 0x5e3324, NAIL = 0xa39a6a, HORN = 0xb39a6c, STONE = 0x74736a, WORN = 0x98957f, STAIN = 0x666a48, DIRT = 0x46351a, CRUST = 0x99964c, PALECRUST = 0xa3aa86, DAPPLE = 0x5c7639;
const JOINTS = { hips: [0, .46, -.36], chest: [0, .58, -.20], head: [0, .74, .25], arm: [.360, .740, .140], fore: [.480, .490, .040], hand: [.460, .220, .170], leg: [.165, .42, -.36], shin: [.205, .250, -.285], foot: [.200, .085, -.360] };
const both = make => [1, -1].map(make);

const TORSO = mould([[.44, -.58], [.445, -.555], [.455, -.515], [.475, -.465], [.505, -.41], [.54, -.35], [.575, -.29], [.605, -.23], [.63, -.17], [.65, -.11], [.665, -.05], [.675, .01], [.68, .07], [.68, .13], [.675, .18], [.67, .225], [.665, .25]].map(([y, z]) => [0, y, z]), 24, [
  [[0, .455, -.37], [.225, .165, .20]],
  [[0, .500, -.15], [.285, .205, .26]],
  [[0, .690, .00], [.305, .255, .27]],
  ...both(s => [[s * .10, .775, .02], [s * .34, .740, .13], .155, .140]),
  ...both(s => [[s * .125, .590, .190], [.150, .130, .110]])
], { melt: .05, ref: [0, 1, 0] });
// The right hand closes round the club, so its palm ends higher and faces the body.
const [HAND, GRIP] = [
  [[[.460, .190, .175], [.460, .140, .185], [.460, .090, .190], [.460, .045, .190]], [[.460, .220, .172], [.460, .115, .190], .134, .122]],
  [[[.462, .200, .172], [.470, .170, .170], [.478, .140, .170], [.482, .110, .170]], [[.462, .235, .168], [.482, .165, .170], .124, .088]]
].map(([end, palm]) => mould([[.27, .83, .145], [.30, .81, .143], [.34, .775, .140], [.38, .725, .130], [.415, .675, .112], [.445, .620, .090], [.468, .565, .066], [.480, .510, .050], [.482, .455, .055], [.480, .400, .075], [.476, .345, .100], [.470, .290, .130], [.464, .240, .155], ...end], 16, [
  [[.375, .720, .135], [.170, .175, .180]],
  [[.390, .690, .120], [.470, .530, .070], .120, .108],
  [[.500, .500, -.030], [.065, .085, .065]],
  [[.485, .420, .065], [.145, .135, .150]],
  [[.480, .480, .050], [.460, .240, .165], .105, .110],
  palm
], { melt: .04 }));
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

export function troll() {
  const k = figure(JOINTS), { hand, leg, shin, foot: ankle } = JOINTS;
  k.bones.find(b => b.name === "chest").way = unit([0, .35, 1]);
  k.both((s, side) => k.joint("hand" + side, "fore" + side, flip(hand, s)));
  const body = k.on("hips", "chest", .16).skin((c, n) => n[1] < -.1 ? LIGHT : n[1] > .3 && Math.sin(Math.abs(c[0]) * 21 + 1) * Math.cos(c[2] * 17) > .3 ? DAPPLE : n[1] > .7 ? BACK : SKIN, TORSO).parts.at(-1);
  k.both((s, side) => {
    k.on("chest", "arm" + side, "fore" + side, "hand" + side, .12).skin((c, n) => c[1] < .42 && n[2] > -.3 ? LIGHT : n[1] > .7 ? BACK : SKIN, (s > 0 ? HAND : GRIP).map(r => r.map(p => flip(p, s))));
    flesh(k.on("hips", "leg" + side, "shin" + side, .08), SKIN, [leg, shin, ankle], [[-.35, .095], [.10, .130], [.60, .112], [1, .092], [1.35, .088], [2, .066]], s, { n: 10, soft: 1 });
    foot(k.on("foot" + side), s, ankle, SKIN, NAIL, [1.50, 1.0, 1.30]);
  });
  fist(k), club(k);
  fitted(k, FACE, 1, () => head(k)), fur(k, body), bands(k), armour(k, body), overgrown(k, body), regrowth(k, body);
  // Health: teeth on a cord round its neck, a studded club, skulls it has taken.
  k.gear("health", 3, () => { k.on("chest"); for (const a of [-75, -45, -15, 15, 45, 75]) { const way = [Math.sin(a * RAD), Math.cos(a * RAD), 0], top = k.meet(body, plus([0, .66, .16], way), way.map(v => -v)); k.spike(IVORY, plus(top, way, .005), plus(plus(top, way, .02), [0, 0, .150]), .042, { n: 5 }); } });
  k.gear("health", 9, () => k.on("hips").both(s => trophy(k, [s * .275, .415, -.30], .085, s * 70)));
  const moves = { step: .34, duty: .66, lift: .07, arms: { duty: .66, lift: .09, lead: .75 } };
  return k.creature("gd2-troll", 1.05, rig => [...biped({
    ...moves, speed: SPEED, bob: .016, sway: .015, lean: 0, twist: 6, roll: 5, crouch: .025, nod: 4, idle: 2.8, look: 0, arms: {}, death: topple,
    extra: (p, t, wave, still) => { swagger(p, t, wave, still); fours(rig, p, t, still, moves); }
  })(rig), gallop(rig), toss(rig)]);
}
const SPEED = 1.1 / 1.45;
// It rears off its hands, its knees give and it crashes down on its belly, arms flung out in
// front of it and its cheek on the ground.
function topple(rig, p) {
  return fall(rig, [
    [0, p],
    [.24, addPose(p, { root: [-20], chest: [-12, 6, 0], head: [-18], armL: [-20, 0, 14], armR: [-34, 0, -10], legL: [16], legR: [12] }), "out"],
    [.44, addPose(p, { root: [-14, 6, 4], chest: [-2, -4, 0], head: [6, 0, 8], armL: [-44, 0, 34], armR: [-30, 0, -34], legL: [-10], shinL: [40], legR: [-4], shinR: [44] })],
    [.62, addPose(p, { root: [2, 0, 4], chest: [6], head: [10, 0, 6], armL: [-56, 0, 40], armR: [-50, 0, -44], legL: [-20, 0, 12], shinL: [96], legR: [-20, 0, -12], shinR: [96] }), "in"],
    [.92, addPose(p, { root: [30, -16, 5], chest: [6], head: [-6, 34, 16], armL: [-92, 0, 44], armR: [-64, 0, -62], legL: [30, 0, 16], shinL: [16], footL: [40], legR: [22, 0, -20], shinR: [30], footR: [40] }), "in"]
  ], { settle: .55, bounce: .02 });
}
// It stands reared up with both arms over its head, and from there hurls what it holds
// forwards and picks up the next. The clip starts and ends in the waiting pose.
function toss(rig) {
  const up = { hips: [-34, 0, 0, 0, .02, .02], chest: [-14, 0, 0], head: [30], armL: [-152, 0, 24], armR: [-152, 0, -24], foreL: [-26], foreR: [-26] };
  const out = { hips: [-6, 0, 0, 0, -.03, .07], chest: [20, 0, 0], head: [-6], armL: [-74, 0, 10], armR: [-74, 0, -10], foreL: [-4], foreR: [-4] };
  const low = { hips: [2, 0, 0, 0, -.07, .02], chest: [16, 10, 0], head: [6], armL: [-40, 0, 16], armR: [-30, 0, -16], foreL: [-20], foreR: [-20] };
  const keys = [[0, up], [.22, out], [.5, low], [1, up]];
  return rig.loop("Throw", .5, t => {
    const i = keys.findIndex(([at], n) => t < (keys[n + 1]?.[0] ?? 2)), [from, a] = keys[i], [to, b] = keys[i + 1] || keys[i], u = to > from ? (t - from) / (to - from) : 0, w = u * u * (3 - 2 * u);
    const p = Object.fromEntries(Object.keys(up).map(key => [key, Array.from({ length: 6 }, (_, n) => (a[key][n] || 0) + ((b[key][n] || 0) - (a[key][n] || 0)) * w)]));
    p.root = [0, 0, 0, 0, 0, 0];
    for (const side of ["L", "R"]) rig.plant(p, side, rig.at("foot" + side), 0, ["leg", "shin", "foot"]);
    return p;
  }, 24);
}
// The hips swing out over the leg that carries them, drop on the side of the other and turn with
// the step; the chest goes its own way in front of them.
function swagger(p, t, wave, still) {
  const x = still ? .022 * wave(t) : .062 * wave(t, -.08), roll = still ? 3 * wave(t) : 11 * wave(t, -.08), yaw = still ? 2 * wave(t, .1) : -12 * Math.cos(t * TAU), pitch = still ? 0 : 3.5 * Math.cos(t * 2 * TAU);
  p.hips = [pitch, yaw, roll, x, p.hips[4] + (still ? 0 : .012 * Math.cos(t * 2 * TAU)), 0];
  p.chest = [p.chest[0] - pitch, p.chest[1] - yaw, p.chest[2] - roll, -x * .8, 0, 0];
}
// Walks feet and fists over the ground at one pace, each fist after the foot of its own side.
function fours(rig, p, t, still, { step, duty, lift, arms }) {
  const walk = (limb, side, phase, duty, long, lift, rest, pitch) => {
    const at = phase % 1, down = still || at < duty, u = down ? at / duty : (at - duty) / (1 - duty);
    const z = still ? rest : (down ? .5 - u : -.5 + u * u * (3 - 2 * u)) * long, y = down ? 0 : Math.sin(Math.PI * u) * lift;
    rig.plant(p, side, rig.at(limb[2] + side).clone().add(new Vector3(0, y, z).multiplyScalar(rig.scale)), down ? 0 : pitch(u), limb);
  };
  for (const [s, side] of [[1, "L"], [-1, "R"]]) {
    const phase = t + (s > 0 ? 0 : .5);
    walk(["leg", "shin", "foot"], side, phase, duty, step, lift, s * .03, u => Math.sin(Math.PI * Math.min(1, u * 1.35)) * 24 * (u < .62 ? 1 : -.4));
    walk(["arm", "fore", "hand"], side, phase + arms.lead, arms.duty, step * arms.duty / duty, arms.lift, s * -.025, u => Math.sin(Math.PI * u) * (s > 0 ? 24 : -8));
  }
}
// The gallop: both hind legs shove it off, one just after the other, it throws itself on to its fists
// and rolls over them while the legs come up under it, and for a moment nothing touches the ground.
const RUN = { step: .32, duty: .42, lands: { legL: 0, legR: .10, armL: .47, armR: .57 } };
const ELBOW = { L: new Vector3(.52, .05, -.85), R: new Vector3(-.52, .05, -.85) };
function gallop(rig) {
  const { step, duty, lands } = RUN, round = (t, at, n = 1) => Math.cos((t - at) * n * TAU), pace = step / duty;
  return rig.loop("Run", pace * rig.scale / SPEED, t => {
    const rear = round(t, .40), fly = round(t, .95), thump = round(t, .20, 2);
    const p = { root: [0, 0, 0, 0, 0, 0], hips: [-7 * rear, 3 * round(t, .1), 2 * round(t, .3), 0, .014 * fly - .010 * thump - .034, .045 * round(t, .97)] };
    p.chest = [2 - 4 * round(t, .44), -7 * round(t, .44), -4 * round(t, .46), 0, -.012 * round(t, .46) - .012, .080 * round(t, .46)];
    p.head = [11 * round(t, .47) + 4 * round(t, .80, 2), 3 * round(t, .6), 3 * round(t, .8), 0, 0, 0];
    for (const [s, side] of [[1, "L"], [-1, "R"]]) for (const [first, second, end, on, lift] of [["leg", "shin", "foot", .42, .105], ["arm", "fore", "hand", .36, .110]]) {
      const own = (t - lands[first + side] + 1) % 1, down = own < on, u = down ? own / on : (own - on) / (1 - on), long = pace * on;
      const z = down ? (.5 - u) * long : (-.5 + u * u * (3 - 2 * u)) * long - pace * (1 - on) * u * (1 - u) * (1 - 2 * u) * .8, y = down ? 0 : Math.sin(Math.PI * u) ** 1.5 * lift;
      const pitch = down ? 0 : Math.sin(Math.PI * u) ** 2 * (first === "leg" ? 22 : s > 0 ? 28 : -8), to = rig.at(end + side).clone().add(new Vector3(0, y, z).multiplyScalar(rig.scale));
      rig.grasp(p, to, [pitch, 0, 0], [first + side, second + side, end + side], first === "leg" ? line => new Vector3(s * .3, line.z, -line.y) : () => ELBOW[side]);
    }
    return p;
  }, 64);
}
// Where a hand holds: `x` along the grip, away from the thumb, `y` up, `z` out of its back. The left
// one stands on its knuckles side by side, the right one is turned round the club, thumb first.
const [REST, HOLD] = [[[1, 0, 0], [0, 0, 1]], [[-.17, 0, -.985], [.985, 0, -.17]]].map(([across, out]) => ([x, y, z]) => plus(plus([JOINTS.hand[0], y, JOINTS.hand[2]], across, x), out, z));
function fist(k) {
  const left = REST, right = p => flip(HOLD(p), -1);
  for (const [i, x] of [-.099, -.033, .033, .099].entries()) {
    const back = i % 3 ? 0 : -.012;
    k.on("handL").limb(LIGHT, [[x * .86, .215, .060 + back], [x * .98, .130, .102 + back], [x, .058, .102 + back], [x, .038, .025 + back], [x * .95, .070, -.040]].map(left), [.026, .041, .044, .038, .026], { n: 8, ref: [1, 0, 0] });
    k.on("handR").limb(LIGHT, [[x * .84, .210, .072 + back], [x * .96, .140, .100 + back], [x, .070, .088 + back], [x, .034, .030], [x, .046, -.040], [x * .96, .100, -.078], [x * .92, .142, -.062]].map(right), [.026, .040, .041, .035, .034, .034, .022], { n: 7, ref: [0, 0, 1] });
  }
  k.on("handL").limb(SKIN, [[-.085, .200, -.040], [-.135, .130, .005], [-.128, .060, .045], [-.115, .035, .080]].map(left), [.036, .042, .036, .020], { n: 7, soft: 1, ref: [0, 0, 1] });
  k.on("handR").limb(SKIN, [[-.070, .225, -.020], [-.135, .195, -.045], [-.145, .125, -.085], [-.105, .082, -.108], [-.050, .078, -.112]].map(right), [.040, .043, .038, .034, .020], { n: 7, soft: 1, ref: [0, 1, 0] });
}
// The head is drawn upright, then hung in front.
const FACE = [0, -.20, .17];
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
// A shaggy hide from a cord round the hips, low under the belly and high behind: two layers in points.
function fur(k, body) {
  k.on("hips");
  const mid = [0, .475, -.335], lie = (a, out) => { const way = unit([Math.sin(a), -.38 * Math.cos(a), Math.cos(a)]); return plus(k.meet(body, plus(mid, way), way.map(v => -v)), way, out); };
  const n = 28, layer = (long, fat, color, off) => {
    const ring = (down, out, deep = 0) => Array.from({ length: n }, (_, i) => { const a = (i + off) / n * TAU, side = Math.abs(Math.sin(a)), tip = i % 2 ? deep * (.7 + .3 * Math.sin(i * 2.4)) : 0; return plus(plus(lie(a, fat), [Math.sin(a), 0, Math.cos(a) * .6], out * (.35 + side + 1.3 * Math.max(0, -Math.cos(a)))), [0, -1, 0], down * (1 - .25 * side) + tip); });
    k.skin((c, m, i) => i >= n && i < 2 * n && i % 2 ? TIPS : color, [ring(-.01, 0), ring(long * .45, .050), ring(long, .062, .075), ring(long - .01, .044, .070), ring(.01, -.02)], { edge: 60 });
  };
  layer(.185, .004, FUR, 0), layer(.095, .014, 0x634b35, .5);
  k.skin(CORD, Array.from({ length: 22 }, (_, i) => { const a = i / 22 * TAU, t = i % 2 ? .021 : .016; return [[-.6, -1], [1, -.8], [1, .8], [-.6, 1]].map(([o, u]) => plus(lie(a, .010 + o * t), [0, 1, 0], u * t)); }), { wrap: true });
}
// An iron band on the right arm, a strap with bone spikes on the left.
const along = t => plus(JOINTS.fore, minus(JOINTS.hand, JOINTS.fore), t);
// Something standing out of a forearm: how far down it, the angle from the outside to the front.
const around = (s, t, a, r) => { const way = [Math.cos(a), 0, Math.sin(a)]; return flip(plus(plus(along(t), way, r), [0, .3 * Math.sin(a) * r, 0]), s); };
function bands(k) {
  const ring = (color, rows, s, o) => flesh(k.on("fore" + (s > 0 ? "L" : "R")), color, [JOINTS.fore, JOINTS.hand], rows, s, { n: 14, ...o });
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
// A log for a club, lying through the right hand; it broke off a tree at the thin end.
function club(k) {
  const grip = flip(HOLD([0, .104, 0]), -1), way = unit(minus(flip(HOLD([-1, .175, 0]), -1), grip)), at = d => plus(grip, way, d), o = { ref: [1, 0, 0], n: 11 };
  k.on("handR").skin((c, m, i) => i % 4 === 1 ? 0x71583c : BARK, hoops([-.23, -.20, -.10, .10, .17, .24, .38, .56].map(at), [.040, .052, .046, .046, .060, .088, .100, .106], 11, o), { edge: 60 });
  for (const [color, r, d] of [[HEARTWOOD, .096, .564], [0x9c7440, .064, .568], [HEARTWOOD, .041, .572]]) k.skin(color, hoops([at(.55), at(d)], [r, r], 11, o));
  k.limb(BARK, [plus(at(.28), [-.05, .03, 0]), plus(at(.32), [-.14, .10, 0]), plus(at(.40), [-.18, .17, 0])], [.034, .024, .016], { n: 5 });
  k.gear("health", 6, () => {
    for (const d of [.27, .45]) k.limb(ROPE, [-.034, -.024, .024, .034].map(e => at(d + e)), [.080, .117, .119, .085], { n: 12, ref: [1, 0, 0] });
    for (const [a, d] of [[.2, .36], [1.2, .52], [1.9, .36], [2.9, .52], [3.4, .36], [5.6, .52]]) { const out = [Math.cos(a), Math.sin(a), 0]; k.spike(IVORY, plus(at(d), out, .08), plus(at(d + .015), out, .205), .034, { n: 5 }); }
  });
}
// Its back has lain still so long that moss and stones are part of it.
function overgrown(k, body) {
  const on = (x, z) => k.meet(body, [x, 2, z], [0, -1, 0]) || on(x * .95, z), lean = (x, z) => unit([x * 2.2, 1, (z - .02) * .9]);
  k.on("hips", "chest", .16);
  for (const [x, z, r, seed] of [[-.12, -.03, .175, 1], [.14, -.17, .150, 2], [.20, .08, .105, 3], [-.10, -.34, .115, 4], [.03, .16, .085, 5], [-.25, .10, .060, 6]]) {
    const n = 12, rag = i => r * (.92 + .13 * Math.sin(i * TAU / n * 3 + seed * 2) + .07 * Math.sin(i * 2.6 + seed)), ring = (f, h) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, u = x + Math.cos(a) * rag(i) * f, v = z + Math.sin(a) * rag(i) * f; return plus(on(u, v), lean(u, v), h); });
    k.skin((c, m, i) => i < n * 2 ? 0x3f6126 : i % 3 ? MOSS : LICHEN, [ring(1, -.010), ring(.95, .020), ring(.58, .038), [plus(on(x, z), lean(x, z), .044)]], { edge: 100, ends: [false, true] });
  }
  // Where each stone sits, its size, height and seed; how far moss hangs down it, and to which side.
  for (const [x, z, r, h, seed, hang, to] of [[.045, -.10, .125, .085, 1, .85, 4.3], [-.165, .085, .098, .068, 2, .75, 3.2], [.190, -.025, .078, .055, 3, .75, 5.6], [-.045, -.285, .090, .060, 4, .85, 3.9], [-.215, -.115, .060, .042, 5], [.115, -.290, .052, .038, 6, .70, 5], [.105, .125, .052, .036, 7]]) {
    const n = 7, up = lean(x, z), foot = on(x, z), ring = (f, d) => hoop(plus(foot, up, d * h), up, r * f, r * f * .82, n, [Math.cos(seed), 0, Math.sin(seed)]).map((p, i) => plus(p, minus(p, foot), .16 * Math.sin(i * 2.7 + seed * 1.7)));
    const rings = [ring(1.06, -.4), ring(1, .35), ring(.74, .92), ring(.36, 1.04)];
    // Dirt fills the crevice it sits in and thins out further up; some of its sides are stained.
    k.skin((c, m, i) => m[1] > .72 ? i % 3 ? WORN : STAIN : i % 3 === seed % 3 ? STAIN : STONE, rings, { edge: 22, crisp: true, ends: [false, true], paint: (px, py, pz, i) => i < n ? [DIRT, .95] : i < n * 2 ? [DIRT, .50 + .25 * Math.sin(i * 2.3 + seed)] : [STAIN, .3 + .3 * Math.sin(i * 3.1 + seed)] });
    if (hang) moss(k, rings, hang, to);
    lichen(k, rings, hang ? to + Math.PI : seed, seed < 5 ? [[0, 0, .36, .45, .60], [1, 0, .24, .6, .5], [2, 1, .36, .5, .42]] : [[0, 0, .36, .5, .55], [3, 1, .36, .5, .42]]);
  }
}
// Moss over the top of a stone, following its corners, ragged and hanging lowest on one side.
function moss(k, [, low, high, top], hang, to) {
  const n = low.length * 2, fine = ring => ring.flatMap((p, i) => [p, plus(p, minus(ring[(i + 1) % ring.length], p), .5)]), [a, b, c] = [low, high, top].map(fine);
  const middle = ring => ring.reduce((s, p) => plus(s, p, 1 / n), [0, 0, 0]), heart = middle(c), core = middle(a), out = (p, d) => plus(p, unit(minus(p, core)), d);
  const down = b.map((p, i) => { const q = minus(p, heart), side = Math.cos(Math.atan2(q[2], q[0]) - to); return side * .8 - .05 + (i % 2 ? .20 : -.14) + .10 * Math.sin(i * 2.6); });
  // On the other side it ends on top, short of the edge.
  const lip = b.map((p, i) => down[i] > 0 ? out(plus(p, minus(a[i], p), Math.min(1, down[i]) * hang), .001) : out(plus(p, minus(c[i], p), Math.min(.8, -down[i] * 1.6)), .001));
  const swell = b.map((p, i) => out(down[i] > 0 ? p : c[i], .016));
  k.skin((c, m, i) => i < n ? 0x3f6126 : i % 5 ? MOSS : LICHEN, [lip, swell, [out(heart, .03)]], { edge: 100, ends: [false, true] });
}
// Lichen on the bare side of a stone: crusts laid on its facets.
function lichen(k, [, ...rings], to, spots) {
  const n = rings[0].length, heart = rings[2].reduce((s, p) => plus(s, p, 1 / n), [0, 0, 0]), way = p => Math.atan2(p[2] - heart[2], p[0] - heart[0]);
  const turned = i => Math.cos(way(plus(rings[1][i], minus(rings[1][(i + 1) % n], rings[1][i]), .5)) - to), sides = rings[0].map((_, i) => i).sort((a, b) => turned(b) - turned(a));
  for (const [side, row, size, x, y] of spots) {
    const i = sides[side], j = (i + 1) % n, [a, b, c, d] = [rings[row][i], rings[row][j], rings[row + 1][j], rings[row + 1][i]], out = unit(cross(minus(d, b), minus(c, a)));
    const at = (u, v, lift) => plus([0, 1, 2].map(m => (a[m] * (1 - u) + b[m] * u) * (1 - v) + (d[m] * (1 - u) + c[m] * u) * v), out, lift * (dot(out, minus(a, heart)) < 0 ? -1 : 1));
    k.skin(row ? CRUST : PALECRUST, [Array.from({ length: 7 }, (_, m) => { const t = m / 7 * TAU, f = size * (.82 + .22 * Math.sin(m * 2.4 + side)); return at(x + Math.cos(t) * f, y + Math.sin(t) * f, .002); }), [at(x, y, .006)]], { edge: 100, ends: [false, true] });
  }
}
// Regrowth: more and bigger grows on it, until it glows.
function regrowth(k, body) {
  const mushroom = ([x, z, r], cap, tip, mat) => {
    const y = k.meet(body, [x, 2, z], [0, -1, 0])[1] + r * .55;
    k.on("chest").limb(0xf1e4c6, [[x, y - .1, z], [x, y + .02, z]], [r * .34, r * .26], { n: 5 });
    k.loft((c, n, i) => i > 7 && i % 5 === 1 ? 0xfff3dc : n[1] > .5 ? tip : cap, [[y - .005, r], [y + r * .45, r * .86], [y + r * .82, r * .4], [y + r * .9, r * .06]], { n: 8, at: [x, 0, z], mat });
  };
  k.gear("regrowth", 1, () => { for (const m of [[-.10, -.02, .12], [.20, -.13, .090]]) mushroom(m, 0xd1302a, 0xf4583e); });
  k.gear("regrowth", 2, () => { for (const m of [[.09, .06, .115], [-.27, .01, .080], [-.10, -.19, .075]]) mushroom(m, 0xe08a2a, 0xffc25e); });
  k.gear("regrowth", 3, () => { for (const m of [[.27, .09, .095], [-.02, .17, .085], [.13, -.21, .080]]) mushroom(m, 0x6dff7a, 0xc8ff9e, GLOW); });
}
// Armour: bark on the shoulders, logs lashed over the belly, a tree stump for a helmet,
// hollow logs on the limbs, and then it all grows branches and thorns.
function armour(k, body) {
  const { fore, hand, shin, foot: ankle } = JOINTS;
  k.gear("armor", 1, () => k.both((s, side) => {
    shingles(k.on("arm" + side), [s * .375, .715, .135], .196, [.16, .055, .36], [s * -4, s * 34, s * 70, s * 104]);
    for (const z of [.02, .25]) k.limb(ROPE, [-8, 34, 70, 108].map(a => [s * (.375 + Math.sin(a * RAD) * .230), .715 + Math.cos(a * RAD) * .230, z]), .021, { n: 4 });
  }));
  k.gear("armor", 2, () => {
    // Three broad hoops of wood round the belly and the small of the back.
    const n = 14, from = [0, .485, -.40], way = unit([0, .36, 1]), ring = (d, out) => hoop(plus(from, way, d), way, 1, 1, n, [0, 1, 0]).map(p => { const c = plus(from, way, d), dir = unit(minus(p, c)); return plus(k.meet(body, p, dir.map(v => -v)), dir, out); });
    [[.035, .130], [.140, .235], [.245, .335]].forEach(([low, high], i) => k.on("hips", "chest", .16).skin((c, m) => m[1] > .35 ? PLANKS[i][1] : PLANKS[i][0], [ring(low, 0), ring(low + .02, .064), ring(high - .02, .064), ring(high, 0)], { jitter: .06 }));
  });
  k.gear("armor", 3, () => {
    k.on("head");
    fitted(k, plus([0, .290, .162], FACE), .74, () => {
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
      for (const t of [.48, .70]) flesh(k, ROPE, [fore, hand], [[t - .02, .160], [t, .199], [t + .10, .196], [t + .12, .156]], s, { n: 9 });
      flesh(k.on("shin" + side), log, [shin, ankle], [[.02, .080], [.04, .108], [.78, .112], [.80, .080]], s, { n: 9 });
    });
  });
  k.gear("armor", 5, () => {
    k.both((s, side) => {
      k.on("arm" + side);
      branch(k, [s * .43, .90, .03], [s * .58, 1.12, -.02], .048, .17, { tip: 0x8d683d });
      for (const [z, h] of [[.12, .20], [.24, .15]]) k.limb((c, m, i) => i >= 14 ? IVORY : i % 14 < 7 ? 0x8a6a44 : HORN, [[.45, .86, z], [.55, .92, z], [.595, .96, z + .01], [.62, .92 + h, z + .02]].map(p => flip(p, s)), [.060, .050, .043, 0], { n: 7 });
      k.on("fore" + side);
      for (const a of [-.2, .8, 1.8]) k.spike(IVORY, around(s, .64, a, .16), plus(around(s, .64, a, .315), [0, .02, 0]), .040, { n: 5 });
    });
    k.on("head"); for (const [x, z, turn, size] of [[-.03, .275, 200, .17], [.03, .29, 60, .18], [0, .26, 310, .15]]) leaf(k, plus([x, 1.19, z], FACE), [40, turn, 0], size);
  });
}
