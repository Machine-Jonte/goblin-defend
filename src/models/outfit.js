// What the undead, the demons and the stone ones share: skulls, bones, rocks, armour, capes,
// robes and wings. Left is drawn and mirrored, as in figure.js.
import { METAL, GLOW } from "./kit.js";
import { between, corners, cross, flip, hoops, minus, plus, unit } from "./cut.js";
import { TAU, TOOTH, brow, ear, fingers, flesh, foot, mirrored, palm } from "./figure.js";

const DARK = 0x1c1016, RAD = Math.PI / 180;

// The spot on the front of `part` at x and y, `lift` before it.
export const face = (k, part, x, y, lift = 0) => plus(k.meet(part, [x, y, .9], [0, 0, -1]) || [x, y, 0], [0, 0, lift]);
// Something flat on a face, such as a mouth: its outline in x and y, seen from the front.
export function patch(k, part, color, outline, lift = .005, o = {}) {
  const mid = outline.reduce((s, a) => [s[0] + a[0] / outline.length, s[1] + a[1] / outline.length], [0, 0]);
  const ring = (t, lift) => outline.map(([x, y]) => face(k, part, mid[0] + (x - mid[0]) * t, mid[1] + (y - mid[1]) * t, lift));
  return k.skin(color, [ring(1, -.012), ring(1, lift), ring(.6, lift), ring(.2, lift)], { jitter: 0, ends: [false, true], ...o });
}
// `n` corners of an oval round x and y, turned `turn` degrees.
export const oval = (x, y, rx, ry, turn = 0, n = 14) => Array.from({ length: n }, (_, i) => {
  const a = i / n * TAU, u = Math.cos(a) * rx, v = Math.sin(a) * ry, c = Math.cos(turn * RAD), s = Math.sin(turn * RAD);
  return [x + u * c - v * s, y + u * s + v * c];
});
// A row of teeth along the front of `part`, from -wide to wide.
export function teeth(k, part, color, n, wide, y, [w, h, d], lift = 0) {
  for (let i = 0; i < n; i++) {
    const x = ((i + .5) / n * 2 - 1) * wide, a = face(k, part, x - .006, y), b = face(k, part, x + .006, y);
    k.box(color, face(k, part, x, y, lift), [w, h, d], { rot: [0, Math.atan2(a[2] - b[2], b[0] - a[0]) / RAD, 0], chamfer: Math.min(w, h) * .3, jitter: .04 });
  }
}

const CRANIUM = mirrored([
  [.868, [[0, .218], [.046, .206], [.080, .150], [.088, .08], [.080, .00], [.050, -.06], [0, -.075]]],
  [.900, [[0, .236], [.052, .220], [.096, .156], [.120, .07], [.114, -.02], [.075, -.09], [0, -.11]]],
  [.938, [[0, .232], [.060, .216], [.150, .150], [.176, .055], [.160, -.04], [.108, -.115], [0, -.140]]],
  [.985, [[0, .238], [.066, .206], [.156, .150], [.188, .05], [.182, -.05], [.120, -.125], [0, -.150]]],
  [1.035, [[0, .258], [.084, .242], [.168, .172], [.198, .055], [.192, -.05], [.125, -.130], [0, -.152]]],
  [1.100, [[0, .232], [.080, .216], [.156, .150], [.186, .05], [.176, -.045], [.115, -.115], [0, -.135]]],
  [1.155, [[0, .165], [.054, .152], [.104, .110], [.124, .04], [.116, -.025], [.075, -.072], [0, -.085]]]
], 20);
const JAW = mirrored([
  [.796, [[0, .196], [.034, .186], [.056, .150], [.064, .11], [.058, .08], [.034, .07], [0, .07]]],
  [.814, [[0, .222], [.048, .206], [.086, .142], [.096, .08], [.086, .04], [.050, .03], [0, .03]]],
  [.842, [[0, .216], [.050, .200], [.092, .136], [.106, .06], [.096, .01], [.056, .00], [0, .00]]],
  [.858, [[0, .206], [.046, .190], [.086, .130], [.100, .06], [.090, .01], [.052, .00], [0, .00]]]
], 16);
// A skull on the head, its eyes lit from within; `at` and `size` place it.
export function skull(k, color, tooth, glow, at = [0, 0, 0], size = 1, o = {}) {
  const from = k.parts.length, dark = o.dark ?? DARK;
  k.on("head").skin(color, [...CRANIUM, [[0, 1.178, .04]]], { soft: 1 });
  const bone = k.parts.at(-1);
  k.skin(dark, [.850, .880].map(y => mirrored([[y, [[0, .196], [.044, .184], [.078, .130], [.084, .07], [.074, .01], [.044, 0], [0, 0]]]], 14)[0]), { jitter: 0 });
  k.skin(o.jaw ?? color, JAW, { soft: 1 });
  const chin = k.parts.at(-1);
  teeth(k, bone, tooth, 6, .066, .882, [.021, .036, .020]);
  teeth(k, chin, tooth, 6, .060, .846, [.019, .030, .018]);
  patch(k, bone, dark, [[0, .952], [.013, .934], [.024, .910], [.010, .906], [0, .914], [-.010, .906], [-.024, .910], [-.013, .934]]);
  k.both(s => {
    k.limb(color, [[s * .098, .834, .05], [s * .116, .88, .035], [s * .128, .94, .03]], [.022, .024, .018], { n: 7 });
    patch(k, bone, dark, corners([[.026, .968], [.036, 1.012], [.092, 1.030], [.142, 1.022], [.146, .976], [.110, .946], [.060, .944]].map(p => flip(p, s)), 16));
    patch(k, bone, glow, corners([[.046, .978], [.064, .998], [.100, 1.007], [.128, 1.003], [.118, .982], [.080, .970]].map(p => flip(p, s)), 12), .010, { mat: GLOW });
    brow(k, s, color, [[.014, .240, 1.022, .012, .014], [.050, .240, 1.030, .016, .022], [.094, .215, 1.046, .017, .022], [.140, .166, 1.054, .014, .018], [.180, .09, 1.050, .008, .006]]);
    k.limb(color, [[s * .070, .930, .196], [s * .122, .938, .168], [s * .166, .950, .110], [s * .182, .966, .04]], [.012, .019, .017, .008], { n: 6 });
  });
  k.placed(from, at, [0, 0, 0], size);
  return bone;
}
// A bone with a knob at either end.
export const bone = (k, color, a, b, r) => k.limb(color, [0, .06, .18, .5, .82, .94, 1].map(t => between(a, b, t)), [.8, 1.45, .9, .72, .86, 1.4, .8].map(v => v * r), { n: 8 });
// Ribs: rows of [height, half width, depth], from the spine round to the breastbone.
export function ribs(k, color, rows, r = .017) {
  k.both(s => rows.forEach(([y, w, d]) => k.limb(color, [[0, y + .034, -d * .72], [w * .62, y + .036, -d * .84], [w * 1.0, y + .010, -d * .12], [w * .82, y - .018, d * .66], [0, y - .006, d]].map(p => flip(p, s)), [[r, r * .7], [r * 1.1, r * .8], [r * 1.35, r * .8], [r * 1.35, r * .8], [r * 1.1, r * .8]], { n: 6, ref: [0, 1, 0], soft: 1 })));
}
export function spine(k, color, path, r) {
  const n = path.length * 4 - 3, at = i => between(path[Math.min(path.length - 2, Math.floor(i / 4))], path[Math.min(path.length - 1, Math.floor(i / 4) + 1)], i === n - 1 ? 1 : i % 4 / 4);
  k.limb(color, Array.from({ length: n }, (_, i) => at(i)), Array.from({ length: n }, (_, i) => i % 2 ? r * .72 : r * 1.1), { n: 8 });
}

// A boulder worn round: a block with soft corners, no two alike.
export function rock(k, color, at, [w, h, d], o = {}) {
  const n = o.n || 14, bumps = o.bumps ?? .07, seed = k.random() * 9, rows = o.rows || [[-.5, .55], [-.44, .80], [-.26, .97], [.02, 1], [.28, .95], [.44, .78], [.5, .52]];
  return k.skin(color, rows.map(([y, r], j) => Array.from({ length: n }, (_, i) => {
    const a = (i + .5) / n * TAU, c = Math.cos(a), s = Math.sin(a), q = (Math.abs(c) ** 2.7 + Math.abs(s) ** 2.7) ** (-1 / 2.7), k = 1 + bumps * (Math.sin(a * 2 + seed + j * .7) + .7 * Math.sin(a * 3 - seed * 2 + j)), top = 1 + ((o.top ?? 1) - 1) * (y + .5);
    return [c * q * r * k * top * w / 2, (y + bumps * .5 * Math.sin(a * 2 + seed * 3)) * h, s * q * r * k * top * d / 2];
  })), { at, rot: o.rot, mat: o.mat, jitter: o.jitter ?? .08, tip: o.tip });
}

// A cloth hung over nothing: rows of points, and how far its back lies behind them.
export function sheet(k, color, rows, back, o = {}) {
  const n = rows[0].length, m = rows.length, at = (b, i, j) => (b * m + i) * n + j, f = [];
  for (let i = 0; i < m - 1; i++) {
    for (let j = 0; j < n - 1; j++) f.push([at(0, i, j), at(0, i, j + 1), at(0, i + 1, j + 1), at(0, i + 1, j)], [at(1, i, j), at(1, i + 1, j), at(1, i + 1, j + 1), at(1, i, j + 1)]);
    f.push([at(0, i, 0), at(0, i + 1, 0), at(1, i + 1, 0), at(1, i, 0)], [at(0, i + 1, n - 1), at(0, i, n - 1), at(1, i, n - 1), at(1, i + 1, n - 1)]);
  }
  for (let j = 0; j < n - 1; j++) f.push([at(0, 0, j + 1), at(0, 0, j), at(1, 0, j), at(1, 0, j + 1)], [at(0, m - 1, j), at(0, m - 1, j + 1), at(1, m - 1, j + 1), at(1, m - 1, j)]);
  return k.add(color, [...rows.flat(), ...rows.flat().map(a => plus(a, back))], f, o);
}
// Hangs from a belt and ends ragged: `long` down from `at`, turned `turn` degrees.
export function flap(k, color, [x, y, z], turn, w, long, o = {}) {
  const n = 7, ragged = o.ragged || [.04, -.05, .02, -.10, .03, -.04, .05], a = turn * RAD, lean = o.lean ?? .16, hem = o.hem;
  sheet(k, hem == null ? color : (c, m, i) => i >= 6 * n ? hem : color, [0, .3, .6, .84, 1].map((t, r) => Array.from({ length: n }, (_, i) => {
    const u = i / (n - 1) * 2 - 1, side = u * w * (1 + (o.flare ?? .1) * t), out = lean * long * t + .014 * Math.cos(u * 5) * t - .10 * w * u * u;
    return [x + side * Math.cos(a) + out * Math.sin(a), y - long * t - (r === 4 ? ragged[i] * long : 0), z - side * Math.sin(a) + out * Math.cos(a)];
  })), [-.014 * Math.sin(a), 0, -.014 * Math.cos(a)], { edge: 80, crisp: hem != null });
}
// A cloak that bends over two hinges, so it swings without a cloth simulation.
export function cape(k, color, tip, [y, z], w, h, lining) {
  k.joint("cape", "chest", [0, y, z]).joint("cape2", "cape", [0, y - h * .5, z - .05]);
  const n = 17, hem = [0, .07, .02, .10, .01, .06, .03, .09, .02, .07, .00, .08, .03, .10, .01, .06, 0];
  k.on("cape", "cape2", .18);
  sheet(k, (c, m) => m[2] > .3 && lining != null ? lining : c[1] < y - h * .78 ? tip : color, [0, .08, .22, .38, .54, .70, .86, 1].map((t, r) => Array.from({ length: n }, (_, i) => {
    const u = i / (n - 1) * 2 - 1, wide = w * (.58 + .42 * t ** .7), fold = Math.cos(u * Math.PI * 3) * .030 * (.25 + t);
    return [u * wide, y - h * t + (r === 7 ? hem[i] * h : 0) + (r ? 0 : .03 * u * u), z - .13 * t ** 1.2 + u * u * wide * .34 + fold];
  })), [0, 0, .016], { edge: 85 });
}
export const swing = (p, t, wave, still, a = 1) => {
  p.cape = [(still ? 5 : 16 + 7 * wave(t * 2, .1)) * a + (still ? wave(t) * 2 : 0), 0, 0];
  p.cape2 = [(still ? 3 : 8 + 13 * wave(t * 2, .85)) * a + (still ? wave(t, .8) * 3 : 0), 0, still ? 0 : wave(t) * 3];
};
// A robe down to the ground in folds: rows of [height, half width, depth] from the waist to the hem.
export function robe(k, color, tip, rows, o = {}) {
  const n = 32, last = rows.length - 1, ring = ([y, x, z], i, inside = 0) => Array.from({ length: n }, (_, j) => {
    const a = j / n * TAU, r = 1 + (o.folds ?? .045) * (i / last) * Math.cos(a * 8) * (o.flat ? 1 - Math.max(0, Math.cos(a)) ** 8 : 1) - inside;
    return [Math.sin(a) * x * r, y + (i === last && !inside ? o.hem?.(j) || 0 : 0), Math.cos(a) * z * r];
  });
  k.skin((c, m) => c[1] < rows[last][0] + (rows[0][0] - rows[last][0]) * .38 ? color : tip, rows.map((r, i) => ring(r, i)), { ends: [true, false] });
  if (o.trim != null) { const [y, x, z] = rows[last]; k.skin(o.trim, [[-.004, .000], [-.006, -.030], [.050, -.034], [.054, .010]].map(([u, q]) => ring([y + u, x, z], last, q)), { wrap: true, mat: METAL, edge: 60 }); }
  k.skin(o.inside ?? DARK, [ring([rows[last][0] + .012, ...rows[last].slice(1)], last, .02), ring([rows[last][0] + .02, ...rows[last].slice(1).map(v => v * .5)], last, .02)], { jitter: 0 });
}
// A wide sleeve that bends at the elbow, with a hem round its mouth.
export function sleeve(k, s, side, [arm, fore, hand], color, trim, r = 1, o = {}) {
  const joints = [arm, fore, hand];
  flesh(k.on("chest", "arm" + side, "fore" + side, .1), color, joints, [[-.34, .070], [-.10, .092], [.2, .092], [.6, .084], [1, .080], [1.3, .092], [1.65, .114], [1.96, .134]].map(([t, v]) => [t, v * r]), s, { n: 14 });
  flesh(k.on("fore" + side), DARK, joints, [[1.6, .06 * r], [1.975, .124 * r]], s, { n: 14, jitter: 0 });
  flesh(k, trim, joints, [[1.88, .118 * r], [1.88, .137 * r], [2.0, .146 * r], [2.0, .118 * r]].map(([t, v], i) => [t + i * .002, v]), s, { n: 16, mat: o.mat });
}
// A plate over the shoulder, on the arm; it tilts `lean` degrees outwards.
export function pauldron(k, s, [x, y, z], [rx, rz], color, tip, trim, lean = 18) {
  const o = { n: 16, at: [s * x, y, z], rot: [0, 0, s * -lean], mat: METAL };
  k.loft(color, [[-.080, .90], [-.070, .98], [-.030, 1], [.010, .96], [.045, .84], [.072, .62], [.090, .34], [.096, .08]].map(([h, r]) => [h * rx / .17, rx * r, rz * r]), { ...o, tip });
  if (trim != null) k.loft(trim, [[-.092, .98], [-.088, 1.06], [-.062, 1.07], [-.054, .98]].map(([h, r]) => [h * rx / .17, rx * r, rz * r]), { ...o, edge: 60 });
}
// A crown of points, every other one with a stone at its foot.
export function crown(k, color, [x, y, z], r, h, n, gem) {
  const N = n * 4, out = (i, v) => { const a = i / N * TAU; return [x + Math.sin(a) * v, z + Math.cos(a) * v]; };
  const high = i => { const c = Math.round(i / 4) % n, t = Math.abs(i / 4 - Math.round(i / 4)) * 2; return h * (.24 + (c ? c % 2 ? .52 : .76 : 1.06) * [1, .30, 0][Math.round(t * 2)]); };
  const ring = (v, top) => Array.from({ length: N }, (_, i) => { const t = typeof top === "function" ? top(i) : top, [a, b] = out(i, v + Math.max(0, t) * .22); return [a, y + t, b]; });
  k.skin(color, [ring(r * 1.02, -.03), ring(r * 1.05, .02), ring(r * 1.04, high), ring(r * .97, high), ring(r * .93, .02), ring(r * .93, -.03)], { wrap: true, mat: METAL, edge: 50 });
  k.skin(color, Array.from({ length: 24 }, (_, i) => { const a = i / 24 * TAU; return [[1.03, -.034], [1.13, -.022], [1.13, .012], [1.03, .022]].map(([v, u]) => [x + Math.sin(a) * r * v, y + u, z + Math.cos(a) * r * v]); }), { wrap: true, mat: METAL });
  if (gem != null) for (let c = 0; c < n; c += 2) { const [a, b] = out(c * 4, r * 1.13); k.ball(gem, [a, y - .004, b], r * .13, { mat: GLOW, detail: 1 }); }
}
// The space of what a hand holds: y along it, x towards the knuckles, z out of the palm.
export function grip(hand, s) {
  const at = (x, y, z = 0) => flip(plus(plus(plus(hand(.092, 0, .034), hand.across, y), hand.reach, x), hand.out, z), s);
  return Object.assign(at, { up: flip(hand.across, s), edge: flip(hand.reach, s) });
}
// A blade in that space: its outline in x and y, thickest along its middle.
export function blade(k, color, at, outline, thick, o = {}) {
  const mid = o.middle || (([, y]) => [0, y]), inner = (p, z) => { const m = mid(p); return at(m[0] + (p[0] - m[0]) * .35, m[1] + (p[1] - m[1]) * .92, z); };
  return k.skin(color, [outline.map(p => inner(p, -thick)), outline.map(([x, y]) => at(x, y)), outline.map(p => inner(p, thick))], { mat: METAL, edge: 25, ...o });
}
// A bat's wing: skin between the fingers, from the wrist to their tips and back to the body.
export function batwing(k, s, { root, wrist, tips, body }, skin, tip, rib, claw, size = 1) {
  const mid = (a, b, bow) => plus(between(a, b, .5), [0, bow, -.02 * size]), spoke = (end, bow) => t => { const m = mid(wrist, end, bow); return between(between(wrist, m, t), between(m, end, t), t); };
  const fingers = [...tips.map((t, i) => spoke(t, .05 * size * (1 - i * .4))), spoke(body, 0), spoke(root, 0)], steps = [0, .25, .5, .75, .9, 1], rows = [];
  fingers.forEach((f, i) => {
    rows.push(steps.map(f));
    const next = fingers[i + 1];
    if (next) for (const u of [.25, .5, .75]) {
      const full = Math.sin(u * Math.PI), last = i > tips.length - 1 ? .02 : .26;
      rows.push(steps.map(t => { t *= 1 - last * full; return plus(between(f(t), next(t), u), [0, 0, -.05 * size * full * Math.sin(t * Math.PI)]); }));
    }
  });
  sheet(k, c => Math.hypot(...minus(c, wrist)) > .30 * size ? tip : skin, rows.map(r => r.map(p => flip(p, s))), [0, 0, -.010], { edge: 100 });
  const at = p => plus(flip(p, s), [0, 0, -.004]);
  for (const f of fingers.slice(0, tips.length)) k.limb(rib, [0, .33, .67, 1].map(t => at(f(t))), [.021, .017, .013, .004].map(v => v * size), { n: 6 });
  k.limb(rib, [root, mid(root, wrist, .03 * size), wrist].map(at), [.034, .027, .026].map(v => v * size), { n: 8, soft: 1 });
  k.limb(claw, [wrist, plus(wrist, [.015, .05, .01], size), plus(wrist, [.055, .10, .02], size)].map(at), [.020, .016, 0].map(v => v * size), { n: 6, soft: 1 });
}
// Arms and legs of flesh, down to the hands and feet, in the goblin's build; `arm`, `leg` and
// `hand` are how much stouter. `loose` is which hands hang open.
export function limbs(k, color, claw, { arm = 1, leg = 1, hand = 1, foot: f = [1, 1, 1], loose = () => true, n = 12, ref, toes = claw, tip = color, feet = true } = {}) {
  const { arm: a, fore, hand: h, leg: l, shin, foot: ankle } = k.b, by = (rows, q) => rows.map(([t, r, shift]) => [t, [r].flat().map(v => v * q), shift]);
  return k.both((s, side) => {
    flesh(k.on("chest", "arm" + side, "fore" + side, .1), color, [a, fore, h], by([[-.42, .050], [-.15, .064], [.10, .066], [.5, .057], [.84, .046], [1.1, .045], [1.42, .056], [1.75, .049], [2.06, .038]], arm), s, { n, soft: 1 });
    flesh(k.on("hips", "leg" + side, "shin" + side, .1), color, [l, shin, ankle], by([[-.20, [.076, .074]], [.32, [.080, .075]], [.72, [.066, .062]], [.98, [.055, .053]], [1.34, [.063, .057], [0, 0, -.026 * leg]], [1.68, [.050, .046], [0, 0, -.012 * leg]], [2, [.038, .038]]], leg), s, { n, soft: 1 });
    if (feet) foot(k.on("foot" + side), s, ankle, tip, toes, f);
    fingers(k.on("fore" + side), s, palm(fore, h, hand, ref), tip, loose(s), claw);
  });
}
// Rings of flesh from the hips to the neck: [height, half width, depth, how far forward].
export const trunk = (k, color, rows, n = 18) => {
  k.on("hips", "chest", .16).skin(color, hoops(rows.map(([y, , , z]) => [0, y, z || 0]), rows.map(([, x, z]) => [x, z]), n, { first: [0, 1, 0], last: [0, 1, 0] }), { soft: 1 });
  return k.parts.at(-1);
};
// Everything `build` adds, in metal.
export function forged(k, build, tip) {
  const from = k.parts.length;
  build();
  for (const part of k.parts.slice(from)) part.mat = METAL, part.edge = Math.cos(50 * RAD), part.tip ??= tip;
  return k;
}
// A cord, a crack or a rim lying on the front of `part`, through points in x and y.
export const line = (k, part, color, path, r, o = {}) => k.limb(color, path.map(([x, y]) => face(k, part, x, y, o.lift || 0)), path.map((_, i) => o.taper && (!i || i === path.length - 1) ? r * .3 : r), { n: 6, soft: 1, ...o });
// A plate hanging from [x, y, z], turned `turn` about the body and `lean` out from it.
export function tasset(k, color, [x, y, z], turn, lean, w, l, o = {}) {
  const c = Math.cos(turn * RAD), v = Math.sin(turn * RAD), at = (u, t, d) => { const out = lean * t * l + d - .22 * w * u * u; return [x + u * w * c + out * v, y - t * l, z - u * w * v + out * c]; };
  const half = [[1, 0], [1.08, .35], [1.04, .72], [.55, .90]], outline = corners([[0, 0], ...half, [0, 1.08], ...half.slice().reverse().map(([u, t]) => [-u, t])], 16);
  k.skin(color, [[.94, -.010], [1, .002], [.93, .013], [.45, .022]].map(([q, d]) => outline.map(([u, t]) => at(u * q, .5 + (t - .5) * q, d))), { mat: METAL, edge: 60, ...o });
}
export const crystal = (k, color, a, b, r, o = {}) => k.limb(color, [between(a, b, -.1), between(a, b, .62), b], [r * .78, r, 0], { n: 6, mat: GLOW, jitter: .12, edge: 30, ...o });
export const horn = (k, color, path, r, tip) => k.limb(color, path, path.map((_, i) => i === path.length - 1 ? 0 : r * (1 - .75 * (i / (path.length - 1)) ** 1.3)), { n: 9, soft: 1, tip });
// A greave from the knee to the ankle with a cop over the knee, and a shoe of plates.
export function greave(k, s, side, color, tip, cop, r, [w, h, l], edge = color, o = {}) {
  const { leg, shin, foot: ankle } = k.b, at = p => flip(p, s);
  forged(k, () => {
    flesh(k.on("shin" + side), color, [leg, shin, ankle], [[.94, .92], [1.0, 1.02], [1.3, 1.06], [1.7, .88], [1.98, .92], [2.0, .78]].map(([t, q]) => [t, r * q]), s, { n: 14 });
    k.limb(cop, [plus(at(shin), [0, .012, r * .62]), plus(at(shin), [0, .012, r * 1.0]), plus(at(shin), [0, .012, r * 1.22])], [r * .78, r * .62, r * .16], { n: 10, tip: cop });
    k.on("foot" + side);
    const [x, , z] = at(ankle), slice = (d, wide, high) => Array.from({ length: 14 }, (_, i) => { const a = i / 14 * TAU, c = Math.cos(a), v = Math.sin(a); return [x + Math.sign(c) * Math.abs(c) ** .8 * w * wide / 2, Math.max(.004, h * high * (.5 + .5 * v) * 1.08), z + d * l]; });
    k.skin(color, [slice(-.36, .55, .7), slice(-.30, .82, 1), slice(-.08, .92, 1.25), slice(.06, .96, 1.05)], { edge: 60 });
    k.skin(edge, [slice(.02, 1.0, 1.04), slice(.05, 1.06, 1.04), slice(.22, 1.08, .84), slice(.24, 1.0, .78)], { edge: 60 });
    k.skin(color, [slice(.20, .98, .80), slice(.36, 1.0, .66), slice(.50, .86, .52), slice(.60, .54, .36), slice(.63, .2, .2)], { edge: 60 });
    if (o.spike) k.limb(edge, [[x, h * .28, z + l * .52], [x, h * .34, z + l * .66], [x, h * .62, z + l * .92]], [w * .30, w * .22, 0], { n: 8, soft: 1 });
  }, tip);
}
// A cape over the shoulders: rows of [height, half width, depth] from its hem to the neck.
export function mantle(k, color, tip, rows, o = {}) {
  const n = 28, ring = ([y, x, z], q = 0, hem) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, t = 1 - q + .02 * Math.cos(a * 7) * (hem ? 1 : 0); return [Math.sin(a) * x * t, y + (o.dip || 0) * Math.cos(a) * (hem ? 1 : 0), (o.z || 0) + Math.cos(a) * z * t]; });
  k.on("chest").skin(color, [...rows.map((r, i) => ring(r, 0, !i)), ring(rows.at(-1), .1), ring(rows[1], .1), ring(rows[0], .06, true)], { wrap: true, tip, edge: 100 });
  if (o.trim != null) k.skin(o.trim, [[-.016, .0], [-.018, -.055], [.024, -.050], [.026, .015]].map(([u, q]) => ring([rows[0][0] + u, rows[0][1], rows[0][2]], q - .0, true)), { wrap: true, mat: METAL, edge: 60 });
}
// A skull no bigger than a fist, for staffs and brooches.
export function littleSkull(k, color, glow, at, size, dark = DARK) {
  const from = k.parts.length;
  k.skin(color, [...CRANIUM.map(r => corners(r, 14)), [[0, 1.178, .04]]]);
  const bone = k.parts.at(-1);
  k.box(color, [0, .845, .10], [.13, .055, .15], { chamfer: .02 });
  for (const x of [-.045, -.015, .015, .045]) k.box(dark, [x, .866, .205], [.010, .050, .03], { chamfer: 0, jitter: 0 });
  patch(k, bone, dark, [[0, .955], [.028, .905], [-.028, .905]], .012);
  k.both(s => { patch(k, bone, dark, oval(s * .090, .995, .058, .044, s * 12, 9), .010); k.ball(glow, face(k, bone, s * .090, .993, .010), [.034, .026, .016], { mat: GLOW, detail: 1 }); });
  return k.placed(from, plus(at, [0, -1.0 * size, -.05 * size]), [0, 0, 0], size);
}
// A long ear of the goblins' kind with its root at `at`, `q` times the Ghoul's.
const EAR = [[[0, 0, 0], [0, 1, -.25], .046, .018], [[.054, .020, -.012], [-.12, 1, -.52], .076, .022], [[.114, .042, -.028], [-.22, 1, -.75], .094, .023], [[.180, .075, -.048], [-.24, 1, -.78], .084, .021], [[.250, .118, -.072], [-.25, 1, -.80], .058, .016], [[.319, .164, -.098], [-.25, 1, -.80], .028, .009]];
export const longEar = (k, s, at, q, skin, inner) => ear(k, s, EAR.map(([p, up, h, d]) => [plus(at, p, q), up, h * q, d * q]), plus(at, [.386, .206, -.124], q), skin, inner);
// A mouth open across the front of `part`: `teeth` are [where from -1 to 1, half width, height],
// which hang down where the height is below nought.
export function mouth(k, part, { y, wide, bend, up, down, color, lip, teeth, tooth = TOOTH, r = .013 }) {
  const steps = [-1, -.75, -.5, -.25, 0, .25, .5, .75, 1], fall = u => 1 - Math.abs(u) ** 2.6, at = (u, h) => [u * wide, y + bend * u * u + h * fall(u)];
  patch(k, part, color, [...steps.map(u => at(u, up)), ...steps.slice(1, -1).reverse().map(u => at(u, -down))], .004);
  if (lip != null) k.limb(lip, steps.map(u => face(k, part, ...at(u * .98, -down - .004), .001)), steps.map(u => r * (1 - .54 * u * u)), { n: 6 });
  for (const [u, w, h] of teeth) {
    const [x, v] = at(u, h > 0 ? -down : up);
    k.limb(tooth, [face(k, part, x, v, .004), face(k, part, x, v + h * .5, .013), face(k, part, x, v + h, .014)], [w, w * .8, 0], { n: 5, jitter: .02 });
  }
}
