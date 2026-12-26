// The orc: a yoke of shoulders on short bowed legs, its head hung in front of them. A brow like
// a shelf, a jaw that juts past it, hides and hammered iron, and an axe with bites out of its edge.
import { biped, METAL } from "./kit.js";
import { flip, hoop, minus, mould, plus, unit } from "./cut.js";
import { band, boot, ear, earring, eye, figure, fingers, fitted, flesh, palm, strap, tread, TAU, TOOTH } from "./figure.js";
import { add, turned, trophy, PLANKS, BARK, HEARTWOOD, ROPE, IVORY } from "./parts.js";
import { Vector3 } from "../vendor/three/three.module.js";

const RAD = Math.PI / 180, SKIN = 0x7e9064, LIGHT = 0xa5ac84, SHADE = 0x62734e, LEATHER = 0x5d3a24, TAN = 0x8a5a38, UMBER = 0x33211a, HIDE = 0x5a4636, FUR = 0x6d543c, TIPS = 0xa08258;
const IRON = 0x5f6266, WORN = 0x8e9194, RUST = 0x7b4e33, EDGE = 0xc9ccca, HAIR = 0x241d1c, PAINT = 0xa83222, MANE = [0x2a1210, 0x47170f, 0x642318];
const JOINTS = { hips: [0, .45, -.03], chest: [0, .57, -.05], head: [0, .95, .09], arm: [.345, .835, 0], fore: [.465, .575, -.015], hand: [.462, .355, .085], leg: [.135, .45, -.03], shin: [.195, .265, .030], foot: [.195, .085, -.045] };
const both = make => [1, -1].map(make);

const TORSO = mould([[.36, -.02], [.40, -.02], [.44, -.025], [.48, -.03], [.52, -.035], [.56, -.04], [.60, -.045], [.64, -.05], [.68, -.05], [.72, -.045], [.76, -.035], [.80, -.02], [.84, 0], [.88, .025], [.915, .055], [.945, .09]].map(([y, z]) => [0, y, z]), 26, [
  [[0, .455, -.02], [.205, .115, .160]],
  [[0, .565, .000], [.222, .130, .188]],
  [[0, .740, -.045], [.262, .170, .200]],
  [[0, .870, -.090], [.250, .125, .150]],
  [[0, .860, .020], [0, .960, .110], .135, .115],
  ...both(s => [[s * .06, .895, -.030], [s * .27, .850, -.010], .125, .115]),
  ...both(s => [[s * .115, .755, .085], [.130, .080, .080]])
], { melt: .06 });
const ARM = mould([[.20, .845, -.01], [.26, .855, -.005], [.315, .850, 0], [.360, .825, 0], [.395, .785, 0], [.422, .740, 0], [.440, .695, -.005], [.454, .650, -.01], [.462, .605, -.013], [.466, .565, -.012], [.468, .525, .002], [.468, .485, .020], [.467, .445, .040], [.465, .405, .060], [.463, .370, .078]], 16, [
  [[.345, .845, 0], [.148, .130, .150]],
  [[.375, .790, 0], [.462, .590, -.012], .100, .082],
  [[.425, .690, .050], [.072, .095, .062]],
  [[.435, .700, -.055], [.072, .105, .062]],
  [[.468, .540, 0], [.463, .370, .078], .092, .066],
  [[.478, .505, .012], [.094, .085, .094]]
], { melt: .035 });
const SKULL = mould([[.885, .22], [.905, .215], [.925, .21], [.945, .205], [.965, .20], [.985, .19], [1.005, .185], [1.025, .175], [1.045, .165], [1.065, .155], [1.090, .145], [1.115, .135], [1.140, .125]].map(([y, z]) => [0, y, z]), 28, [
  [[0, 1.055, .125], [.142, .118, .150]],
  [[0, .990, .070], [.135, .120, .110]],
  [[0, .930, .215], [.158, .062, .150]],
  ...both(s => [[s * .115, .935, .150], [s * .070, .915, .315], .062, .056]),
  [[0, .985, .285], [.092, .055, .072]],
  ...both(s => [[s * .108, 1.005, .225], [.054, .046, .062]]),
  [[-.095, 1.072, .245], [.095, 1.072, .245], .040],
], { melt: .035 });

export const OPEN = palm(JOINTS.fore, JOINTS.hand, 1.62);
// `resting`: by the camp fire it has put the axe down, and its open hands turn in their wrists.
export function orc(resting = false) {
  const k = figure(JOINTS), { fore, hand, leg, shin, foot } = JOINTS, open = OPEN;
  k.bones.find(b => b.name === "head").way = unit([0, .6, .8]);
  // What hangs loose swings after the rest.
  k.joint("flap", "hips", [0, .450, .150]).joint("tail", "hips", [0, .450, -.190]).joint("knot", "head", [0, 1.150, .060]);
  k.both((s, side) => k.joint("toe" + side, "foot" + side, flip([foot[0] + .016, .030, foot[2] + BALL], s), false, [0, 0, 1]));
  const body = k.on("hips", "chest", .16).skin((c, n) => n[2] > .55 && c[1] > .46 && c[1] < .70 ? LIGHT : n[1] > .25 && c[2] < -.02 && Math.sin(Math.abs(c[0]) * 24 + 1) * Math.cos(c[1] * 31) > .25 ? SHADE : SKIN, TORSO).parts.at(-1);
  k.both((s, side) => {
    k.on("chest", "arm" + side, "fore" + side, .1).skin(SKIN, ARM.map(r => r.map(p => flip(p, s))));
    if (resting) fingers(k.joint("hand" + side, "fore" + side, flip(hand, s)).on("fore" + side, "hand" + side, .06), s, open, SKIN, .3, UMBER);
    else if (s > 0) fingers(k.on("fore" + side), s, open, SKIN, true, UMBER);
    flesh(k.on("hips", "leg" + side, "shin" + side, .1), HIDE, [leg, shin, foot], [[-.25, .110], [.05, .128], [.45, .124], [.85, .102], [1.1, .096], [1.4, .092], [1.75, .078]], s, { n: 12, soft: 1 });
    shoe(k, s, side);
  });
  if (!resting) {
    k.gear("camp", [0, 0], () => { fingers(k.on("foreR"), -1, open, SKIN, false, UMBER); axe(k, open); });
    k.gear("camp", 1, () => fingers(k.on("foreR"), -1, open, SKIN, true, UMBER));
  }
  belts(k, body), head(k), armour(k, body), shield(k), health(k, body);
  return k.creature("gd2-orc", 1.3, march);
}

// The walk; the weight falls on every step. The run is a heavy jog that barely leaves the ground,
// the axe kept close to the body and the free arm pumping.
const BALL = .135, STRIDE = { speed: 1.4, step: .54, duty: .58, lift: .060 }, RUN = { step: .44, duty: .38, lift: .075 };
const sole = tread({ ...STRIDE, high: JOINTS.foot[1], ball: BALL, heel: -.080, land: 20, leave: 44 });
const stamp = tread({ ...RUN, high: JOINTS.foot[1], ball: BALL, heel: -.080, land: 8, leave: 42 });
function march(rig) {
  const { speed, step, duty } = STRIDE, round = (t, at, n = 1) => Math.cos((t - at) * n * TAU);
  const clips = biped({
    speed, step, duty, crouch: .02, lean: 6, look: 0, idle: 2.6, death: "front", arms: HOLD,
    extra: (p, t, wave) => { p.flap = [2 * wave(t, -.2), 0, 0]; p.tail = [-2 * wave(t, -.2), 0, 0]; p.knot = [3 * wave(t, -.3), 0, 0]; }
  })(rig);
  // t: 0 when the left foot lands, .5 when the right one does.
  clips[0] = rig.loop("Walk", step * rig.scale / (duty * speed), t => {
    // Down fast after a foot has landed, up slowly over the standing leg.
    const drop = .5 + .5 * Math.cos((t - .10) * 2 * TAU + .45 * Math.sin((t - .10) * 2 * TAU)), over = round(t, .30), turn = round(t, .02);
    const p = { root: [0, 0, 0, 0, 0, 0], hips: [2, -10 * turn, 4.5 * over, .040 * over, -.012 - .048 * drop, .012 * round(t, .35, 2)] };
    p.chest = [9 + 4 * round(t, .14, 2), 25 * round(t, .05), -12.5 * round(t, .33), 0, 0, 0];
    p.head = [-9 - 3 * round(t, .20, 2), -13 * round(t, .07), 6.5 * round(t, .35), 0, 0, 0];
    for (const [s, side] of [[1, "L"], [-1, "R"]]) {
      const own = (t + (s > 0 ? 0 : .5)) % 1, f = sole(own);
      const out = own < duty ? -.018 : -.018 + .034 * Math.sin((own - duty) / (1 - duty) * Math.PI);
      const to = rig.at("foot" + side).clone();
      to.x += s * out * rig.scale, to.y += f.y * rig.scale, to.z += f.z * rig.scale;
      rig.plant(p, side, to, f.pitch, ["leg", "shin", "foot"]);
      p["toe" + side] = [-f.toe, 0, 0];
      // The arms hang and swing against the legs, the elbow a little after the shoulder; a step shakes them.
      const h = HOLD[side], shake = round(t, .16, 2);
      p["arm" + side] = [h.arm[0] + h.swing * round(own, .06), h.arm[1] * s, (h.arm[2] + 2.5 * shake) * s];
      p["fore" + side] = [h.fore[0] - h.swing * .5 * (1 - round(own, .14)) - 2.5 * shake, h.fore[1] * s, h.fore[2] * s];
    }
    p.flap = [Math.min(p.legL[0], p.legR[0], 0) * .55 + 5 * round(t, .2, 2), 0, -5 * round(t, .4)];
    p.tail = [Math.max(p.legL[0], p.legR[0], 0) * .45 - 4 * round(t, .2, 2), 0, -6 * round(t, .4)];
    p.knot = [-7 + 9 * round(t, .24, 2), 0, 12 * round(t, .45)];
    return p;
  }, 32);
  clips.push(rig.loop("Run", RUN.step * rig.scale / (RUN.duty * speed), t => {
    // Lowest in the middle of a step, highest between two.
    const up = -round(t, RUN.duty / 2 + .01, 2), over = round(t, .18), turn = round(t, .02);
    const p = { root: [0, 0, 0, 0, 0, 0], hips: [7, -13 * turn, 4 * over, .026 * over, -.046 + .034 * up, 0] };
    p.chest = [15 - 5 * up, 24 * round(t, .04), -8 * over, 0, 0, 0];
    p.head = [-19 + 5 * round(t, .32, 2), -10 * round(t, .06), 4 * round(t, .22), 0, 0, 0];
    for (const [s, side] of [[1, "L"], [-1, "R"]]) {
      const own = (t + (s > 0 ? 0 : .5)) % 1, f = stamp(own), to = rig.at("foot" + side).clone(), h = HOLD[side];
      // The heel comes up behind before the knee comes through.
      const kick = own < RUN.duty ? 0 : Math.sin(Math.PI * Math.min(1, (own - RUN.duty) / (1 - RUN.duty) * 1.35)) ** 2;
      to.x -= s * .030 * rig.scale, to.y += (f.y + .060 * kick) * rig.scale, to.z += f.z * rig.scale;
      rig.grasp(p, to, [f.pitch + 40 * kick, 0, 0], ["leg" + side, "shin" + side, "foot" + side], line => new Vector3(s * .3, line.z, -line.y));
      p["toe" + side] = [-f.toe, 0, 0];
      p["arm" + side] = [(s > 0 ? 6 : -2) + (s > 0 ? 35 : 20) * round(own, .05), h.arm[1] * s, (h.arm[2] + 4 - 3 * up) * s];
      p["fore" + side] = [(s > 0 ? -72 : -66) - (s > 0 ? 16 : 8) * round(own, .55) + 4 * up, h.fore[1] * s, h.fore[2] * s];
    }
    p.flap = [Math.min(p.legL[0], p.legR[0], 0) * .6 + 9 * round(t, .26, 2), 0, -6 * round(t, .3)];
    p.tail = [Math.max(p.legL[0], p.legR[0], 0) * .5 + 8 - 8 * round(t, .26, 2), 0, -7 * round(t, .3)];
    p.knot = [12 + 14 * round(t, .30, 2), 0, 12 * round(t, .35)];
    return p;
  }, 32));
  return clips;
}
const HOLD = { L: { arm: [4, 0, -2], fore: [-20, 0, 0], swing: 25 }, R: { arm: [8, 0, 2], fore: [-40, 0, 0], swing: 13 } };

// Hammered iron, or anything thin that lies over something else: `at(u, v)` gives a point of it and
// the way out of it there, for u and v from 0 to 1.
function plate(k, color, at, [nu, nv], thick, o = {}) {
  const row = (u, d) => Array.from({ length: nv + 1 }, (_, j) => { const [p, out] = at(u, j / nv); return plus(p, out, d); });
  return k.skin(color, Array.from({ length: nu + 1 }, (_, i) => [...row(i / nu, thick), ...row(i / nu, 0).reverse()]), { mat: METAL, edge: 50, jitter: .08, ...o });
}
// Dark, bare where it rubs, and rust in some places.
const iron = (seed = 0) => (c, n, i) => { const w = Math.sin(c[0] * 31 + seed) * Math.cos(c[1] * 37 + c[2] * 23 + seed); return w > .55 ? RUST : w < -.6 ? WORN : IRON; };
const rivet = (k, p, r = .013) => k.ball(WORN, p, r, { mat: METAL, detail: 0 });
// Over a ball: from angle a0 to a1, 0 is up and 90 to its left; `wide` degrees to the front and back.
const dome = (at, r, [a0, a1], wide, s) => (u, v) => { const a = (a0 + (a1 - a0) * u) * RAD, f = (v - .5) * 2 * wide * RAD, out = [Math.sin(a) * Math.cos(f), Math.cos(a) * Math.cos(f), Math.sin(f)]; return [plus(at, out, r), out].map(p => flip(p, s)); };
// Round the body: `a` degrees from the front to its left, and up and down.
const round = (k, body, [a0, a1], [y0, y1], lift) => (u, v) => {
  const a = a0 + (a1 - a0) * v, [low, high] = [y0, y1].map(y => typeof y === "function" ? y(a) : y), y = low + (high - low) * u, out = [Math.sin(a * RAD), 0, Math.cos(a * RAD)];
  return [plus(k.meet(body, plus([0, y, -.03], out, 2), out.map(v => -v)), out, lift), out];
};

function shoe(k, s, side) {
  const { shin, foot } = JOINTS;
  // The toes point outwards, turned about the ankle.
  const splay = 11 * s, at = flip(foot, s), [x, , z] = turned([at[0], 0, at[2]], [0, splay, 0]);
  fitted(k, [at[0] - x, 0, at[2] - z], 1, () => {
    boot(k.on("foot" + side, "toe" + side, .06), s, foot, LEATHER, UMBER, [1.62, 1.02, 1.24]);
    plate(k.on("toe" + side), iron(2), (u, v) => { const a = (v - .5) * 150 * RAD, w = [.074, .080, .058][Math.round(u * 2)], h = [.080, .070, .046][Math.round(u * 2)], z = foot[2] + [.150, .185, .212][Math.round(u * 2)]; return [[foot[0] + .008 + Math.sin(a) * w, .012 + Math.cos(a) * h, z], [Math.sin(a), Math.cos(a), .3]].map(p => flip(p, s)); }, [2, 5], .010);
  }, [0, splay, 0]);
  // Hide round the shin, tied, with the fur out at the top.
  const way = [shin, foot];
  k.on("shin" + side);
  flesh(k, (c, m) => m[1] > .4 ? TAN : LEATHER, way, [[.18, .085], [.22, .108], [.60, .104], [1.02, .078]], s, { n: 12 });
  ruff(k, flip(plus(shin, minus(foot, shin), .20), s), [.112, .112], 10, .075);
  k.gear("armor", [0, 3], () => { for (const t of [.45, .70]) flesh(k, ROPE, way, [[t - .04, .094], [t - .03, .112], [t + .03, .111], [t + .04, .092]], s, { n: 10 }); });
}
// Tufts of fur hanging all round something.
function ruff(k, at, [rx, rz], n, long, colors = [FUR, TIPS], up = 0) {
  const ring = (d, out, rag) => Array.from({ length: n * 2 }, (_, i) => { const a = i / n / 2 * TAU, tip = i % 2 ? 0 : rag * (.8 + .3 * Math.sin(i * 2.3)); return plus(at, [Math.sin(a) * (rx + out), d - tip, Math.cos(a) * (rz + out)]); });
  k.skin((c, m, i) => i < n * 2 ? TIPS : i < n * 6 ? colors[0] : UMBER, [ring(-long * .45, .012, long * .55), ring(-long * .30, .022, long * .15), ring(up, .006, 0), ring(up - .01, -.02, 0)], { edge: 80 });
}
function belts(k, body) {
  k.gear("armor", [0, 1], () => {
    strap(k.on("hips", "chest", .16), body, LEATHER, [0, .700, -.02], unit([.70, .72, 0]), unit([-.72, .70, 0]), .034, 30, .008);
    const p = k.meet(body, [.0, .700, 2], [0, 0, -1]);
    k.ring(IRON, plus(p, [0, 0, .022]), .036, .010, { mat: METAL, n: 12, rot: [-8, 0, 0] });
  });
  // A broad belt with an iron boss.
  const waist = (y, lift) => Array.from({ length: 24 }, (_, i) => round(k, body, [0, 360], [y, y], lift)(0, i / 24)[0]);
  k.on("hips").skin(LEATHER, [waist(.430, -.01), waist(.432, .022), waist(.490, .022), waist(.492, -.01)], { edge: 50 });
  k.skin(UMBER, [waist(.476, 0), waist(.478, .029), waist(.494, .029), waist(.496, 0)], { edge: 50 });
  const boss = round(k, body, [0, 0], [.460, .460], .018)(0, 0)[0];
  k.loft(iron(4), [[0, .060], [.014, .056], [.024, .030], [.034, .012]], { n: 9, at: boss, rot: [90, 0, 0], mat: METAL });
  // Hide and fur under it, ragged; the front and the back of it swing.
  const rag = (color, at, rot, w, l, seed) => k.plate(color, [[-w, 0], [w, 0], [w * 1.05, -l * .62], [w * .62, -l * (.95 + .08 * Math.sin(seed))], [w * .20, -l * .78], [-w * .22, -l * 1.08], [-w * .55, -l * .82], [-w * .95, -l * (.92 + .08 * Math.cos(seed))]], .022, { at, rot });
  k.on("flap"), rag(FUR, [0, .455, .150], [-6, 0, 0], .105, .250, 1), rag(PAINT, [0, .458, .172], [-6, 0, 0], .070, .215, 2);
  k.on("tail"), rag(HIDE, [0, .455, -.182], [6, 180, 0], .125, .255, 3), rag(FUR, [.01, .458, -.198], [6, 180, 0], .085, .170, 4);
  k.on("hips").both(s => { for (const [a, l, w] of [[52, .150, .070], [92, .165, .080], [132, .160, .070]]) { const [p] = round(k, body, [a, a], [.450, .450], .004)(0, 0); rag(a === 92 ? HIDE : FUR, flip(p, s), [-13, a * s, 0], w, l, a); } });
}
function axe(k, open) {
  const right = v => flip(v, -1), roll = 24 * RAD, down = plus(open.reach.map(v => v * Math.cos(roll)), open.out, -Math.sin(roll)), flat = plus(open.out.map(v => v * Math.cos(roll)), open.reach, Math.sin(roll));
  const at = (x, y, z = 0) => right(plus(plus(plus(open(.092, 0, .034), open.across, y), down, -x), flat, z)), side = right(down);
  k.on("foreR").limb(0x4a2e1c, [-.30, -.22, -.08, .10, .30, .52].map((y, i) => at(i % 2 * .008, y)), [.024, .030, .027, .028, .030, .034], { n: 7, ref: side });
  k.limb(IRON, [-.33, -.31, -.25, -.24].map(y => at(0, y)), [.020, .038, .038, .026], { n: 7, ref: side, mat: METAL });
  for (const y of [-.07, .15, .20]) k.limb(UMBER, [at(0, y - .022), at(0, y - .014), at(0, y + .014), at(0, y + .022)], [.024, .036, .036, .024], { n: 7, ref: side });
  // A slab of iron, ground bright along the edge and bitten into where it has hit.
  const rim = [[.085, .300], [.120, .400], [.085, .490], [-.050, .485], [-.140, .540], [-.225, .640], [-.305, .590], [-.345, .505], [-.318, .478], [-.362, .440], [-.368, .350], [-.350, .262], [-.316, .246], [-.332, .190], [-.262, .085], [-.165, .200], [-.050, .310]], mid = [-.17, .385], n = rim.length;
  const face = ([x, y]) => x > -.04 ? [x * .8, mid[1] + (y - mid[1]) * .85] : [mid[0] + (x - mid[0]) * .74, mid[1] + (y - mid[1]) * .80];
  k.skin((c, m, i) => { const row = Math.floor(i / n), j = i % n; return row % 3 && j > 4 && j < 14 ? EDGE : row % 3 ? WORN : iron(3)(c, m, i); }, [
    [at(...mid, -.030)], rim.map(p => at(...face(p), -.028)), rim.map(p => at(...p)), rim.map(p => at(...face(p), .028)), [at(...mid, .030)]], { mat: METAL, edge: 24, crisp: true });
  for (const y of [.335, .455]) k.skin(IRON, [-.020, .020].map(d => [[-.050, -.046], [.048, -.046], [.048, .046], [-.050, .046]].map(([x, z]) => at(x, y + d, z))), { mat: METAL });
}
function head(k) {
  const skull = k.on("chest", "head", .1).skin((c, n) => c[1] < .955 && n[2] > .1 ? LIGHT : n[1] > .5 && Math.sin(c[0] * 40) * Math.sin(c[2] * 46) > .3 ? SHADE : SKIN, SKULL).parts.at(-1);
  const face = (x, y, lift = 0) => plus(k.meet(skull, [x, y, .9], [0, 0, -1]), [0, 0, lift]);
  k.on("head");
  // The lower lip stands out past the upper one, and turns down at the corners.
  const lip = u => face(u * .112, .957 - .026 * u * u, .002), steps = [-1, -.72, -.36, 0, .36, .72, 1];
  k.limb(0x2b1512, steps.map(u => plus(lip(u), [0, .012, .004])), steps.map(u => Math.abs(u) === 1 ? .004 : .013), { n: 6, ref: [0, 1, 0], jitter: 0 });
  k.limb(LIGHT, steps.map(u => plus(lip(u), [0, -.012, .010])), steps.map(u => [.008, .019, .023, .024][Math.round((1 - Math.abs(u)) * 3)]), { n: 8, ref: [0, 1, 0] });
  // A flat nose, broken once, with wide nostrils.
  k.limb(SKIN, [face(0, 1.070, -.02), face(.006, 1.045, .012), face(.004, 1.018, .032), face(0, .996, .040), face(0, .982, .012)], [[.022, .020], [.026, .026], [.034, .030], [.036, .026], .020], { n: 10, soft: 1 });
  k.both(s => {
    k.ball(SKIN, plus(face(0, .996, .028), [s * .036, -.004, -.006]), [.026, .021, .026], { detail: 1 });
    k.ball(0x2b1512, plus(face(0, .996, .044), [s * .030, -.012, .002]), [.011, .008, .008], { detail: 0 });
    // Tusks from the lower jaw; the right one has lost its point.
    const [a, b] = [flip(face(s * .092, .940, .006), s), flip(face(s * .100, .965, .016), s)], tusk = [a, b, plus(b, [.018, .042, .010]), plus(b, [.022, .090, -.006])], put = p => flip(p, s);
    s > 0 ? k.limb(TOOTH, tusk.map(put), [.026, .031, .024, 0], { n: 8, soft: 1 }) : k.limb(TOOTH, tusk.slice(0, 3).map(put), [.026, .031, .024], { n: 8, soft: 1 });
    if (s > 0) k.limb(IRON, [plus(b, [.007, .014, .004]), plus(b, [.010, .022, .006]), plus(b, [.014, .036, .009])].map(put), [.036, .037, .034], { n: 8, mat: METAL });
    k.limb(TOOTH, [face(s * .040, .950, .010), face(s * .040, .962, .014), plus(face(s * .042, .962, .014), [0, .026, 0])], [.013, .013, 0], { n: 5 });
    // Small eyes, deep under a brow that meets over the nose.
    eye(k, s, flip(face(s * .070, 1.032, .004), s), [.36, -.02, 1], .74, 0xffb428);
    k.limb((c, n) => n[1] > .5 ? SKIN : SHADE, [[.004, 1.052, .008], [.040, 1.054, .016], [.082, 1.072, .012], [.112, 1.082, .000], [.124, 1.070, -.022]].map(([x, y, d]) => face(s * x, y, d)), [[.016, .018], [.022, .026], [.023, .027], [.019, .022], .008], { n: 9, soft: 1, ref: [0, 1, 0] });
    // A torn ear.
    ear(k, s, [[[.128, 1.010, .130], [0, 1, -.25], .032, .015], [[.175, 1.024, .108], [-.12, 1, -.5], .048, .018], [[.215, 1.040, .086], [-.2, 1, -.7], s > 0 ? .040 : .022, .015], [[.250, 1.058, .060], [-.25, 1, -.8], .024, .010]], [.292, 1.082, .026], SKIN, 0x86684a);
  });
  earring(k, 1, [.205, .985, .090], .026);
  // A scar down over the right eye.
  k.limb(0xa5a27c, [[-.082, 1.108], [-.078, 1.090], [-.090, 1.004], [-.098, .985]].map(([x, y]) => face(x, y, .001)), [.003, .008, .008, .002], { n: 5 });
  // Its hair, black and greasy, pulled up through a bone and hanging down behind.
  k.gear("armor", [0, 2], () => {
    k.on("head").limb(HAIR, [[0, 1.130, .085], [0, 1.165, .070], [0, 1.190, .055]], [.075, .042, .034], { n: 9, soft: 1 });
    k.limb(IVORY, [[0, 1.178, .064], [0, 1.184, .060], [0, 1.208, .046], [0, 1.214, .042]], [.030, .046, .044, .030], { n: 9 });
    k.on("knot");
    for (const [x, y, z, r] of [[0, .085, -.115, .040], [.040, .060, -.120, .030], [-.042, .066, -.112, .030], [.014, .035, -.130, .032]])
      k.limb(HAIR, [[x * .2, 1.200, .050], [x * .7, 1.200 + y * .9, .050 + z * .35], [x * 1.3, 1.195 + y * .55, .050 + z * 1.05], [x * 1.7, 1.120 + y * .2, .040 + z * 1.45]], [r * .8, r, r * .85, 0], { n: 7, soft: 1 });
  });
}
// A guard over a shoulder: plates that lap over each other, riveted at the ends.
function pauldron(k, s, plates, wide = 52) {
  plates.forEach(([a0, a1, r], i) => {
    const at = dome(JOINTS.arm, r, [a0, a1], wide, s);
    plate(k, iron(i * 2 + s), at, [3, 6], .016);
    for (const v of [.12, .88]) { const [p, out] = at(.80, v); rivet(k, plus(p, out, .018), .014); }
  });
}
// Over the helmet: `way` is a direction out from its middle, `from` where that starts.
const over = (k, pot, from, way, lift) => { const out = unit(way), at = plus([0, 1.090, .130], from); return [plus(k.meet(pot, plus(at, out, 1), minus([0, 0, 0], out)), out, lift), out]; };
// A brush of coarse horsehair over the helmet from front to back, on a short iron holder: a rounded
// top, every strand a little longer or shorter than the next, and longest where it hangs behind.
function crest(k, pot) {
  const N = 34, noise = i => Math.sin(i * 12.99) * 43758.5 % 1, spine = (t, lift) => { const a = (56 - 140 * t) * RAD; return over(k, pot, [0, 0, 0], [0, Math.cos(a), Math.sin(a)], lift); };
  plate(k, IRON, (u, v) => { const [p, out] = spine(v, .012); return [plus(p, [(u - .5) * .044, 0, 0]), out]; }, [1, 9], .022);
  const lock = i => {
    const t = i / N, [p, out] = spine(t, .026), long = (.092 + .030 * t) * Math.min(1, .50 + 4 * t, .66 + 3 * (1 - t)), wide = Math.min(1, .55 + 5 * t, .6 + 5 * (1 - t)) * (i % 2 ? .86 : 1.08);
    return [[-.016, 0], [-.030, .50], [-.034, .80], [-.020, .97], [0, 1.03], [.020, .97], [.034, .80], [.030, .50], [.016, 0]].map(([x, h], j) => plus(plus(p, out, h * long * (1 + (h > .6 ? .06 : .02) * noise(i * 9 + j) - (h > .6 && i % 2 ? .04 : 0))), [x * wide * (1 + .12 * noise(i + j * 31)), 0, 0]));
  };
  k.skin((c, n, i) => { const w = noise((i / 9 | 0) * 7 + 3); return w > .35 ? MANE[2] : w < -.3 ? MANE[0] : MANE[1]; }, Array.from({ length: N + 1 }, (_, i) => lock(i)), { edge: 65 });
}
// Armour goes on piece by piece, all of it hammered out of scrap and none of it with horns or
// spikes: both shoulders, a breastplate, a plain pot of a helmet with a brush of horsehair, bracers and greaves, and then
// a second layer: straps, bands and fur.
function armour(k, body) {
  const { arm, fore, hand, shin, foot } = JOINTS;
  let helmet;
  // One shoulder and one wrist, until there is something better.
  k.gear("armor", [0, 0], () => pauldron(k.on("armL"), 1, [[62, 104, .160], [28, 72, .170], [-14, 38, .180]], 50));
  k.gear("armor", 1, () => k.both((s, side) => {
    k.on("arm" + side), pauldron(k, s, [[78, 118, .164], [42, 86, .178], [4, 50, .192], [-26, 14, .204]], 58);
  }));
  k.gear("armor", [0, 3], () => {
    flesh(k.on("foreR"), iron(1), [fore, hand], [[.30, .090], [.30, .114], [.34, .116], [.80, .096], [.84, .094], [.84, .070]], -1, { n: 14, mat: METAL, edge: 50 });
    for (const t of [.30, .52, .74]) flesh(k.on("foreL"), t === .52 ? TAN : LEATHER, [fore, hand], [[t, .080], [t + .02, .110 - t * .02], [t + .18, .106 - t * .02], [t + .20, .070]], 1, { n: 14, edge: 50 });
  });
  k.gear("armor", 2, () => {
    k.on("hips", "chest", .16);
    // Two plates in front, one behind, on straps over the sides.
    const top = a => .845 - .06 * Math.abs(Math.sin(a * RAD)) - .02 * Math.cos(a * RAD), low = .560;
    for (const [a0, a1, seed] of [[-58, 5, 1], [-5, 58, 2]]) plate(k, iron(seed), round(k, body, [a0, a1], [low + (seed - 1) * .012, top], .008 + seed * .006), [4, 6], .018);
    plate(k, iron(5), round(k, body, [118, 242], [.575, .880], .010), [4, 9], .018);
    for (const y of [.620, .740]) k.both(s => plate(k, LEATHER, round(k, body, [s * 50, s * 126], [y - .024, y + .024], .012), [1, 5], .014, { mat: undefined }));
    for (const y of [.600, .700, .800]) for (const a of [-50, 0, 50]) rivet(k, round(k, body, [a, a], [y, y], .036)(0, 0)[0], .014);
  });
  k.gear("armor", 3, () => {
    // A pot of a helmet, a bar over the nose, a dent on one side and a patch on the other.
    const pot = (r, y, n = 14) => hoop([0, y, .130], [0, 1, 0], r, r * 1.10, n);
    const dented = ring => ring.map(p => { const d = Math.hypot(p[0] + .105, p[1] - 1.165, p[2] - .245), w = Math.max(0, 1 - d / .075); return plus(p, [.040, -.016, -.034], w); });
    helmet = k.on("head").skin(iron(6), [pot(.150, 1.085, 16), pot(.172, 1.080, 16), pot(.172, 1.110, 16), pot(.164, 1.142, 16), pot(.148, 1.172, 16), pot(.122, 1.198, 16), pot(.086, 1.217, 16), pot(.045, 1.228, 16), [[0, 1.232, .125]]].map(dented), { mat: METAL, edge: 50 }).parts.at(-1);
    const patch = (u, v) => { const a = (22 + 42 * v) * RAD, up = (24 + 26 * u) * RAD; return over(k, helmet, [0, 0, 0], [Math.sin(a) * Math.cos(up), Math.sin(up), Math.cos(a) * Math.cos(up)], .004); };
    plate(k, WORN, patch, [2, 2], .010);
    for (const u of [.14, .86]) for (const v of [.12, .88]) { const [p, out] = patch(u, v); rivet(k, plus(p, out, .011), .009); }
    k.skin(WORN, [pot(.160, 1.078), pot(.186, 1.076), pot(.184, 1.106), pot(.160, 1.110)], { mat: METAL, edge: 50 });
    k.box(IRON, [0, 1.055, .332], [.036, .125, .024], { rot: [-6, 0, 0], mat: METAL });
    for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU; rivet(k, [Math.sin(a) * .186, 1.091, .130 + Math.cos(a) * .204], .012); }
    crest(k, helmet);
  });
  k.gear("armor", 4, () => {
    k.both((s, side) => {
      flesh(k.on("fore" + side), iron(s), [fore, hand], [[.12, .096], [.12, .130], [.18, .132], [.80, .108], [.88, .118], [.88, .076]], s, { n: 14, mat: METAL, edge: 50 });
      for (const t of [.28, .66]) flesh(k, WORN, [fore, hand], [[t, .110], [t + .01, .146 - t * .03], [t + .08, .144 - t * .03], [t + .09, .108]], s, { n: 14, mat: METAL, edge: 50 });
      flesh(k.on("shin" + side), iron(s + 3), [shin, foot], [[.30, .096], [.30, .120], [.86, .108], [.92, .114], [.92, .080]], s, { n: 12, mat: METAL, edge: 50 });
      k.ball(iron(3), plus(flip(shin, s), [0, .010, .072]), [.070, .070, .045], { mat: METAL, detail: 1 });
      for (const [a, w] of [[38, .30], [78, .34]]) plate(k.on("hips"), iron(a), (u, v) => { const [p, out] = round(k, body, [s * a - w * 50, s * a + w * 50], [.450, .450], .022)(0, v); return [plus(p, [out[0] * .050, -.150, out[2] * .050], 1 - u), out]; }, [2, 3], .014);
    });
  });
  k.gear("armor", 5, () => {
    k.both((s, side) => {
      // A heavy cap on top of each shoulder, with a rim, and fur from under the lowest plate.
      k.on("arm" + side);
      plate(k, iron(s + 4), dome(arm, .212, [-20, 44], 40, s), [2, 5], .018);
      plate(k, WORN, dome(arm, .222, [36, 47], 42, s), [1, 5], .018);
      for (const v of [.12, .50, .88]) { const [p, out] = dome(arm, .242, [41, 41], 42, s)(0, v); rivet(k, p, .014); }
      ruff(k, flip([.400, .770, 0], s), [.140, .150], 11, .110);
    });
    // Two riveted bands crossed over the helmet.
    k.on("head");
    for (const [side, long] of [[0, 1], [1, 0]]) {
      const strap = (u, v) => { const a = (v - .5) * 136 * RAD, x = (u - .5) * .048; return over(k, helmet, [x * long, 0, x * side], [Math.sin(a) * side, Math.cos(a), Math.sin(a) * long], long ? .009 : .002); };
      plate(k, WORN, strap, [1, 8], .010);
      for (const v of long ? [] : [.08, .27, .73, .92]) { const [p, out] = strap(.5, v); rivet(k, plus(p, out, .012), .011); }
    }
    // Two straps crossed over the breastplate, with a boss where they meet.
    k.on("hips", "chest", .16);
    for (const s of [1, -1]) plate(k, LEATHER, (u, v) => { const y = .590 + .180 * v + (u - .5) * .050; return round(k, body, [s * (39 - 78 * v), s * (39 - 78 * v)], [y, y], .034 + s * .004)(0, 0); }, [1, 6], .012, { mat: undefined });
    const [boss] = round(k, body, [0, 0], [.680, .680], .058)(0, 0);
    k.ball(WORN, boss, [.058, .058, .026], { mat: METAL, detail: 1 }), rivet(k, plus(boss, [0, 0, .026]), .016);
  });
}
// Against splash, a shield on the back that grows: hide, planks, and a slice of a great tree
// with its rings. Seen best from above.
function shield(k) {
  const lying = { at: [0, .775, -.310], rot: [-66, 0, 0] }, spot = p => add(lying.at, turned(p, lying.rot));
  const disc = (rings, r, n = 12) => rings.forEach(([color, size, tip], i) => k.on("chest").loft(color, [[-.02 + i * .010, r * size], [.03 + i * .010, r * size * .97]], { n, ...lying, jitter: .06, tip }));
  k.gear("splash", [1, 1], () => disc([[UMBER, 1.06, BARK], [LEATHER, .92, 0xa87443], [0x9a6b3c, .42]], .25, 10));
  k.gear("splash", [2, 2], () => {
    disc([[BARK, 1], [ROPE, .96]], .32);
    for (const [x, h, i] of [[-.2, .36, 0], [-.07, .52, 1], [.07, .53, 2], [.2, .38, 0]]) k.box(PLANKS[i][0], spot([x, .045, 0]), [.125, .034, h], { rot: lying.rot, tip: PLANKS[i][1] });
    k.loft(IRON, [[.05, .085], [.085, .070], [.105, .03]], { n: 8, ...lying, tip: 0x9a9184, mat: METAL });
  });
  k.gear("splash", 3, () => {
    disc([[BARK, 1, 0x7a5a3a], [HEARTWOOD, .88], [0x9c7440, .66], [HEARTWOOD, .56], [0x9c7440, .32], [HEARTWOOD, .2]], .38);
    // An iron hoop holds it together.
    k.loft(IRON, [[-.008, .396], [.022, .396]], { n: 12, ...lying, mat: METAL });
    for (let i = 0; i < 12; i += 2) { const a = (i + .5) / 6 * Math.PI; rivet(k, spot([Math.sin(a) * .392, .007, Math.cos(a) * .392]), .018); }
  });
}
// Health: a fur collar, war paint, trophies.
function health(k, body) {
  const { arm, fore } = JOINTS;
  k.gear("health", 3, () => { k.on("chest"), ruff(k, [0, .905, .030], [.235, .205], 15, .150), ruff(k, [0, .950, .045], [.185, .175], 12, .110, [0x84684a, TIPS]); });
  k.gear("health", 6, () => k.both((s, side) => {
    flesh(k.on("arm" + side), PAINT, [arm, fore], [[.50, .092], [.51, .132], [.66, .128], [.67, .090]], s, { n: 14 });
    // A hand's breadth of red across the chest.
    for (const [y, a0, a1] of [[.745, 14, 50], [.705, 12, 46], [.665, 10, 40]]) plate(k.on("chest"), PAINT, round(k, body, [s * a0, s * a1], [y - .010, y + .010], -.002), [1, 4], .006, { mat: undefined });
  }));
  k.gear("health", 9, () => k.on("hips").both(s => trophy(k, flip(round(k, body, [58, 58], [.400, .400], .075)(0, 0)[0], s), .078, s * 50)));
}
