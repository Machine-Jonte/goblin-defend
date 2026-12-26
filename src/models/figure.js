// What the creatures share: a skeleton, hands, feet, ears, eyes. The left side is
// drawn and mirrored: x is left, y up, z forward.
import { GLOW } from "./kit.js";
import { Cut, corners, cross, dot, flip, hoop, hoops, minus, plus, unit } from "./cut.js";

export const TAU = Math.PI * 2, TOOTH = 0xefe3c0;

// A kit with the joints of something on two legs; b: where they are.
export function figure(b) {
  const k = new Cut();
  k.b = b;
  k.joint("root", null, [0, 0, 0]).joint("hips", "root", b.hips).joint("chest", "hips", b.chest, false, [0, 1, 0]).joint("head", "chest", b.head);
  return k.both((s, side) => {
    k.joint("arm" + side, "chest", flip(b.arm, s)).joint("fore" + side, "arm" + side, flip(b.fore, s));
    k.joint("leg" + side, "hips", flip(b.leg, s), false, [0, -1, 0]).joint("shin" + side, "leg" + side, flip(b.shin, s)).joint("foot" + side, "shin" + side, flip(b.foot, s));
  });
}
// Rings round something with a left and a right that match: [y, half of the ring from the
// middle of the front to the middle of the back, as [x, z]], drawn with `n` corners.
export const mirrored = (rows, n = 16, wide = 1) => rows.map(([y, half]) => {
  const left = half.map(([x, z]) => [x * wide, y, z]);
  return corners([...left, ...left.slice(1, -1).reverse().map(p => flip(p, -1))], n);
});
// A limb over joints: rows of [where, radius, shift], where 0 is the first of `joints`, 1 the
// next, and what lies between is between them.
export function flesh(k, color, joints, rows, s = 1, o = {}) {
  const at = t => { const i = Math.min(joints.length - 2, Math.max(0, Math.floor(t))); return plus(joints[i], minus(joints[i + 1], joints[i]), t - i); };
  return k.skin(color, hoops(rows.map(([t, , shift = [0, 0, 0]]) => plus(at(t), shift)), rows.map(r => r[1]), o.n || 8, { ref: [0, 0, 1], ...o }).map(r => r.map(p => flip(p, s))), o);
}
// A band lying round something, `thick` through; `tilt` lifts its front.
export function band(k, color, [x, y, z], r, thick, n, m, o = {}) {
  k.skin(color, Array.from({ length: n }, (_, i) => {
    const a = i / n * TAU, out = [Math.cos(a), 0, Math.sin(a) * (o.deep ?? 1)], q = plus([x, y + Math.sin(a) * (o.tilt || 0), z], out, r), t = thick * (1 + (o.uneven || 0) * (i % 2 ? 1 : -1));
    return Array.from({ length: m }, (_, j) => plus(plus(q, out, Math.cos((j + .5) / m * TAU) * t), [0, 1, 0], Math.sin((j + .5) / m * TAU) * t));
  }), { wrap: true });
}
// A bare foot, flat underneath with a ridge on top and three clawed toes; `size` is how much
// wider, higher and longer than a goblin's.
export function foot(k, s, ankle, skin, claw, size = [1, 1, 1]) {
  const put = ([x, y, z]) => [s * (ankle[0] + (x - .110) * size[0]), y * size[1], ankle[2] + (z + .022) * size[2]];
  const slice = (z, x, w, low, high) => [[x - w, low], [x - w * .96, (low + high) * .5], [x - w * .55, high * .92], [x + w * .1, high], [x + w * .7, high * .84], [x + w, (low + high) * .42], [x + w, low]].map(([x, y]) => put([x, y, z]));
  k.skin(skin, [slice(-.078, .106, .022, .010, .044), slice(-.055, .107, .034, .003, .078), slice(-.022, .109, .038, .003, .104), slice(.020, .111, .038, .003, .096), slice(.070, .116, .053, .003, .063), slice(.105, .118, .056, .004, .046)], { soft: 1 });
  for (const [x, z, l] of [[.080, .100, .050], [.122, .104, .062], [.164, .098, .046]]) {
    const toe = (z, w, h) => [[-1, .003], [-.8, h * .7], [0, h], [.8, h * .7], [1, .003]].map(([u, y]) => put([x + w * u, y, z])), tip = z + l - .012;
    k.skin(skin, [toe(z - .012, .019, .042), toe(z + l * .55, .021, .040), toe(z + l, .013, .024)]);
    if (claw != null) k.skin(claw, [[[-.011, .008], [0, .030], [.011, .008]].map(([u, y]) => put([x + u, y, tip])), [put([x, .004, tip + .042])]]);
  }
}
// A boot: the same foot in leather, with a sole and a round toe.
export function boot(k, s, ankle, color, sole, size) {
  const put = ([x, y, z]) => [s * (ankle[0] + (x - .110) * size[0]), y * size[1], ankle[2] + (z + .022) * size[2]];
  const slice = (z, x, w, high, low = .022) => [[x - w, low], [x - w, (low + high) * .52], [x - w * .55, high * .94], [x + w * .1, high], [x + w * .7, high * .86], [x + w, (low + high) * .45], [x + w, low]].map(([x, y]) => put([x, y, z]));
  k.skin(color, [slice(-.082, .108, .030, .070), slice(-.055, .108, .042, .118), slice(-.005, .110, .044, .122), slice(.050, .114, .050, .084), slice(.110, .116, .052, .070), slice(.145, .114, .034, .046)], { soft: 1 });
  k.skin(sole, [.002, .026].map(y => [[.066, -.088], [.062, .02], [.060, .10], [.082, .152], [.142, .152], [.170, .10], [.164, .02], [.152, -.088]].map(([x, z]) => put([x, y, z]))));
}
// A strap lying close to `body`, all the way round it: `along` is where it runs, `square` the
// way it is wide, both in the plane of the chest.
export function strap(k, body, color, mid, along, square, w = .022, n = 16, lift = .004) {
  return k.skin(color, Array.from({ length: n }, (_, i) => {
    const a = i / n * TAU, d = plus(along.map(v => v * Math.cos(a)), [0, 0, Math.sin(a)]), q = k.meet(body, plus(mid, d, .6), d.map(v => -v)) || plus(mid, d, .1);
    return [[-.018, -w], [.011, -w * .95], [.011, w * .95], [-.018, w]].map(([o, v]) => plus(plus(q, d, o + lift), square, v));
  }), { wrap: true });
}
// The space of a left hand: `d` along it from the wrist, `w` across its fingers (towards
// `ref`), `n` out of its palm. What it holds lies along `across`, at (.092, w, .034).
export function palm(elbow, wrist, size = 1, ref = [0, 0, 1]) {
  const reach = unit(minus(wrist, elbow)), across = unit(plus(ref, reach, -dot(ref, reach))), out = (n => n[0] > 0 ? n.map(v => -v) : n)(cross(reach, across));
  const at = (d, w, n) => plus(plus(plus(wrist, reach, d * .96 * size), across, w * .96 * size), out, n * .96 * size);
  return Object.assign(at, { reach, across, out, size });
}
// Open, or closed round something. `loose` below 1 holds the open hand flatter.
export function fingers(k, s, hand, skin, loose, claw) {
  const at = p => flip(p, s), way = v => flip(v, s), q = hand.size, by = r => r.map(v => v * q);
  k.skin(skin, [[-.012, 0, .028, .026], [.022, .002, .043, .030], [.066, .004, .049, .027], [.086, .008, .040, .020]].map(([d, n, w, h]) => hoop(at(hand(d, 0, n)), way(hand.reach), w * q, h * q, 8, way(hand.across), 0)), { soft: 1 });
  for (const w of [-.034, 0, .034]) {
    k.skin(skin, hoops((loose ? [[.074, w, .004], [.112, w * 1.2, .010 * loose], [.136, w * 1.25, .044 * loose]] : [[.074, w, .004], [.116, w, .020], [.108, w, .060], [.074, w, .068]]).map(p => at(hand(...p))), by(loose ? [.0195, .0185, .010] : [.020, .020, .019, .014]), 6, { ref: way(hand.across) }), { edge: 130 });
    if (claw != null) k.skin(claw, hoops((loose ? [[.130, w * 1.25, .036 * loose], [.140, w * 1.3, .078 * loose]] : [[.080, w, .070], [.046, w, .068]]).map(p => at(hand(...p))), [.012 * q, 0], 5, { ref: way(hand.across) }));
  }
  k.skin(skin, hoops((loose ? [[.012, .028, .010 * loose], [.044, .066, .026 * loose], [.074, .074, .052 * loose]] : [[.012, .026, .012], [.050, .058, .050], [.092, .030, .084]]).map(p => at(hand(...p))), by([.022, .020, .011]), 6, { ref: way(hand.out) }), { soft: 1 });
}
// A long ear with a hard rim round a hollow: rings of [middle, up, half height, depth], and
// its point.
export function ear(k, s, rings, tip, skin, inner) {
  const ring = (at, up, half, deep) => {
    up = unit(up);
    let front = unit(cross([.93, .21, -.30], up));
    if (front[2] < 0) front = front.map(v => -v);
    return [[1, 0], [.60, .5], [0, -.6], [-.62, .5], [-1, 0], [-.55, -1.35], [.45, -1.5]].map(([u, f]) => flip(plus(plus(at, up, half * u), front, deep * f), s));
  };
  k.skin((c, n, i) => (i % 7 === 1 || i % 7 === 2) && i < rings.length * 14 - 11 ? inner : skin, [...rings.map(r => ring(...r)), [flip(tip, s)]], { soft: 1, crisp: true });
}
export const earring = (k, s, at, r = .036, t = .010) => k.skin(TOOTH, Array.from({ length: 12 }, (_, i) => {
  const a = i / 12 * TAU, o = [Math.cos(a), Math.sin(a), -.2 * Math.cos(a)], q = plus(at, o, r);
  return [plus(q, o, t * 1.1), plus(plus(q, o, -t * .6), [.2, 0, 1], t * .9), plus(plus(q, o, -t * .6), [.2, 0, 1], -t * .9)].map(p => flip(p, s));
}), { wrap: true });
// An angry eye: ink, the lit part, and a pupil unless it is blank. `out` is where it looks.
export function eye(k, s, middle, out, size, color, o = {}) {
  out = unit(out);
  const u = (v => v[0] < 0 ? v.map(a => -a) : v)(unit(cross(out, [0, 1, 0]))), w = (v => v[1] < 0 ? v.map(a => -a) : v)(unit(cross(u, out)));
  const at = (a, b, d) => flip(plus(plus(plus(middle, u, a * size), w, b * size), out, d * size), s), ink = o.ink ?? 0x1c2312;
  const lid = o.lid || [[-.050, -.020], [-.030, .006], [.012, .027], [.036, .036], [.051, .036], [.048, .010], [.020, -.018], [-.020, -.029]];
  const almond = (size, d) => corners(lid, 16).map(([a, b]) => at(a * size, b * size * 1.06, d));
  k.skin(ink, [almond(1.20, -.035), almond(1.20, .002)], { jitter: 0 });
  k.skin(color, [almond(.88, .001), almond(.84, .007)], { mat: GLOW });
  if (!o.blank) k.skin(ink, [.004, .011].map(d => [[-.011, 0], [-.007, .018], [.003, .022], [.011, .002], [.004, -.018], [-.006, -.017]].map(([a, b]) => at(a - .006, b + .001, d))), { jitter: 0 });
}
// A fold of skin along `path`, such as under an eye.
export const fold = (k, s, color, path, r) => k.skin(color, hoops(path.map(p => flip(p, s)), path.map((_, i) => r * [.35, 1, .9, .3][i]), 5));
// A heavy brow from the nose to the temple: [x, z, y, half height, how far it stands out].
export const brow = (k, s, color, rows) => k.skin(color, rows.map(([x, z, y, h, d]) => [[x, y - h, z - .035], [x, y - h * .8, z + d], [x, y + h * .6, z + d * .7], [x, y + h, z - .035]].map(p => flip(p, s))), { edge: 110 });
// Moves what `build` adds: gear drawn for one body fits another of a different size.
export function fitted(k, at, scale, build, rot) {
  const from = k.parts.length;
  build();
  return k.placed(from, at, rot, scale);
}
// How a foot walks. It comes down on its heel, `land` degrees up at the toes, stands, and rolls off
// over the ball to `leave` degrees; what touches the ground goes back at just the pace the body goes
// forward. Gives where the ankle is, against its place at rest, at t of a cycle that starts where it
// lands. `high` is how high the ankle is; the ball and the heel are that far in front of it.
export const ease = u => (u = Math.min(1, Math.max(0, u)), u * u * (3 - 2 * u));
export function tread({ step, duty, lift, high, ball, heel, land, leave }) {
  // From 0 where it lands to 1 where it leaves.
  const stand = u => {
    const pitch = u < .2 ? -land * (1 - ease(u / .2)) : leave * ease((u - .55) / .45) * ease((u - .55) / .45), at = pitch > 0 ? ball : heel, c = Math.cos(pitch * TAU / 360), s = Math.sin(pitch * TAU / 360);
    return { y: high * c + at * s - high, z: (.5 - u) * step + at + high * s - at * c, pitch };
  };
  return t => {
    if (t < duty) { const p = stand(t / duty); return { ...p, toe: Math.max(0, p.pitch) }; }
    const u = (t - duty) / (1 - duty), a = stand(1), b = stand(0), pace = -step / duty * (1 - duty), e = ease(u);
    return {
      y: a.y + (b.y - a.y) * e + Math.sin(Math.PI * u) * lift,
      z: a.z * (1 - e) + b.z * e + pace * u * (1 - u) * (1 - 2 * u) * .8,
      pitch: a.pitch * (1 - ease(u * 1.5)) + b.pitch * ease(u * 2 - 1), toe: a.pitch * (1 - ease(u * 2.5))
    };
  };
}
