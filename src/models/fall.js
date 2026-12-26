// How creatures die: struck, down on the ground, at rest. A style (DEATHS) gives the
// few poses that make a death its own, up to one that lies roughly as it should; the
// rest is worked out here from the creature's own shape, so it fits any of them.
import { Euler, Matrix4, Quaternion, Vector3 } from "../vendor/three/three.module.js";

const RAD = Math.PI / 180, RATE = 30;
// How hard the ground is. A back or a pair of feet rests on it; the tip of an ear, a horn
// or a staff digs in, where it would otherwise hold up the whole body.
const GROUND = 10;
const clamp = (x, low, high) => Math.min(high, Math.max(low, x));

// Two poses on top of each other; sizes are replaced.
export const addPose = (p, more) => {
  const out = {};
  for (const k of new Set([...Object.keys(p), ...Object.keys(more)])) {
    if (k === "hop") { out.hop = more.hop; continue; }
    const a = p[k] || [], b = more[k] || [];
    out[k] = Array.from({ length: Math.max(a.length, b.length) }, (_, i) => i > 5 ? b[i] ?? a[i] ?? 1 : (a[i] || 0) + (b[i] || 0));
  }
  return out;
};

// How far a joint gives way when the body comes to rest: how stiffly each turn holds on to
// the pose, and between what angles it stays. What isn't named (ears, wings, capes) is limp.
const JOINTS = {
  root: { hold: [.03, 0, .03] },
  hips: { hold: [0, 0, 0] },
  chest: { hold: [.12, .16, .12] },
  head: { hold: [.03, .03, .03], x: [-60, 60], y: [-80, 80], z: [-45, 45] },
  arm: { hold: [.008, .012, .008] },
  fore: { hold: [.008, .012, .02], x: [-140, 4], z: [-50, 50] },
  hand: { hold: [.012, .012, .012], x: [-70, 70], y: [-60, 60], z: [-50, 50] },
  leg: { hold: [.02, .04, .02], x: [-125, 60], z: [-60, 60] },
  shin: { hold: [.012, 0, 0], x: [0, 150] },
  foot: { hold: [.008, 0, .02], x: [-30, 60], z: [-30, 30] },
  robe: { hold: [.3, 0, .3] }, skirt: { hold: [.3, 0, .3] },
  limp: { hold: [.006, .006, .006], x: [-75, 75], y: [-75, 75], z: [-75, 75] }
};
const kind = name => JOINTS[name] || JOINTS[name.replace(/[LR]$/, "")] || JOINTS.limp;

// A creature as its bones and the outermost points of each: enough to weigh it and to know
// where it touches the ground. Poses are eight numbers a joint, like those of a clip.
class Body {
  constructor(rig) {
    const { joints, rest, scale } = rig, n = joints.length;
    // A staff is let go of: it neither holds the body up nor adds to where that lies.
    const staff = joints.findIndex(j => j.name === "staff"), hull = rig.hull.map((list, j) => j === staff ? [] : list);
    this.staff = staff < 0 ? null : staff;
    Object.assign(this, { rig, joints, scale, n });
    this.parent = joints.map(j => joints.findIndex(k => k.name === j.parent));
    this.off = joints.flatMap(j => { const at = rest.get(j.name).clone(); if (j.parent) at.sub(rest.get(j.parent)); return at.toArray(); });
    this.first = [0];
    const points = [], weight = [], firm = [];
    hull.forEach((list, j) => {
      // Ears, wings and cloth weigh little and don't hold a body up.
      const limp = kind(joints[j].name) === JOINTS.limp ? .2 : 1;
      const size = [0, 1, 2].map(k => list.length ? Math.max(...list.map(h => h.getComponent(k))) - Math.min(...list.map(h => h.getComponent(k))) : 0);
      for (const h of list) points.push(h.x, h.y, h.z), weight.push(limp * Math.cbrt(size[0] * size[1] * size[2]) / list.length), firm.push(limp);
      this.first.push(weight.length);
    });
    const all = weight.reduce((a, b) => a + b, 0);
    this.points = new Float64Array(points); this.weight = new Float64Array(weight.map(w => w / all));
    this.firm = new Float64Array(firm);
    this.world = new Float64Array(n * 12); this.high = new Float64Array(weight.length);
    this.place(this.read({}));
    this.tall = Math.max(...this.high); this.ground = GROUND / this.tall;
  }
  read(pose) {
    const x = new Float64Array(this.n * 8);
    this.joints.forEach((j, i) => { const a = pose[j.name] || []; for (let k = 0; k < 6; k++) x[i * 8 + k] = a[k] || 0; x[i * 8 + 6] = a[6] ?? 1; x[i * 8 + 7] = a[7] ?? x[i * 8 + 6]; });
    return x;
  }
  write(x) { return Object.fromEntries(this.joints.map((j, i) => [j.name, Array.from(x.subarray(i * 8, i * 8 + 8))])); }
  // Works out every joint and the height of every point, as if the body hung in the air.
  place(x) {
    const { world: w, off, points, high } = this;
    for (let j = 0; j < this.n; j++) {
      const at = j * 8, a = x[at] * RAD, b = x[at + 1] * RAD, c = x[at + 2] * RAD, s = x[at + 6], sy = x[at + 7];
      const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
      // Turned about y, then x, then z, as the clips are.
      const m0 = (cb * cc + sb * sa * sc) * s, m1 = (sb * sa * cc - cb * sc) * sy, m2 = sb * ca * s;
      const m3 = ca * sc * s, m4 = ca * cc * sy, m5 = -sa * s;
      const m6 = (cb * sa * sc - sb * cc) * s, m7 = (sb * sc + cb * sa * cc) * sy, m8 = cb * ca * s;
      const px = off[j * 3] + x[at + 3] * this.scale, py = off[j * 3 + 1] + (j ? x[at + 4] * this.scale : 0), pz = off[j * 3 + 2] + x[at + 5] * this.scale;
      const o = j * 12, p = this.parent[j] * 12;
      if (p < 0) w[o] = m0, w[o + 1] = m1, w[o + 2] = m2, w[o + 3] = px, w[o + 4] = m3, w[o + 5] = m4, w[o + 6] = m5, w[o + 7] = py, w[o + 8] = m6, w[o + 9] = m7, w[o + 10] = m8, w[o + 11] = pz;
      else for (let r = 0; r < 12; r += 4) {
        const q0 = w[p + r], q1 = w[p + r + 1], q2 = w[p + r + 2];
        w[o + r] = q0 * m0 + q1 * m3 + q2 * m6; w[o + r + 1] = q0 * m1 + q1 * m4 + q2 * m7; w[o + r + 2] = q0 * m2 + q1 * m5 + q2 * m8;
        w[o + r + 3] = q0 * px + q1 * py + q2 * pz + w[p + r + 3];
      }
      for (let i = this.first[j]; i < this.first[j + 1]; i++) high[i] = w[o + 4] * points[i * 3] + w[o + 5] * points[i * 3 + 1] + w[o + 6] * points[i * 3 + 2] + w[o + 7];
    }
  }
  // Lets the placed body down until the ground carries it, and returns how far that is and
  // how much height is left in it: the lower, the more it is at rest.
  land() {
    const { high, weight, firm, ground } = this;
    let low = Infinity, tall = 0, deep = 0;
    for (let i = 0; i < high.length; i++) { if (high[i] < low) low = high[i]; tall += weight[i] * high[i]; }
    let y = -low - 5 / ground;
    for (let turn = 0; turn < 8; turn++) {
      let n = 0, sum = 0;
      for (let i = 0; i < high.length; i++) if (high[i] + y < 0) n += firm[i], sum += firm[i] * high[i];
      const next = -(1 / ground + sum) / n;
      if (Math.abs(next - y) < 1e-5) break;
      y = next;
    }
    for (let i = 0; i < high.length; i++) if (high[i] + y < 0) deep += firm[i] * (high[i] + y) ** 2;
    return { y, tall: tall + y + ground / 2 * deep };
  }
  // Gives way joint by joint until nothing sinks further: arms drop, a head rolls to the side,
  // a staff lies flat. `loose` names parts that have come off and move on their own. With `arms`
  // only those give way.
  relax(pose, { loose = [], arms = false } = {}) {
    const x = this.read(pose), start = x.slice(), ways = [];
    this.joints.forEach((j, i) => {
      if (arms && ![JOINTS.arm, JOINTS.fore, JOINTS.hand].includes(kind(j.name))) return;
      const { hold, ...limits } = kind(j.name);
      ["x", "y", "z"].forEach((axis, k) => {
        const [low, high] = limits[axis] || [-Infinity, Infinity], at = i * 8 + k;
        if (hold[k]) ways.push({ at, step: 1, hold: hold[k] * RAD * RAD, low: Math.min(low, start[at]), high: Math.max(high, start[at]) });
      });
      if (loose.includes(j.name)) for (const k of [3, 4, 5]) ways.push({ at: i * 8 + k, step: .012 / this.scale, hold: k === 4 ? .01 : .4, low: -Infinity, high: Infinity });
    });
    // Everything counts in heights of the creature, so big and small ones come to rest alike.
    const cost = () => { this.place(x); return this.land().tall / this.tall; };
    let best = cost();
    for (const step of [16, 16, 8, 8, 4, 4, 2, 1]) for (const { at, step: size, hold, low, high } of ways) {
      const was = x[at], held = hold * (was - start[at]) ** 2;
      for (const way of [step * size, -step * size]) {
        const to = clamp(was + way, low, high);
        if (to === was) continue;
        x[at] = to;
        const now = cost();
        if (now + hold * (to - start[at]) ** 2 < best + held - 1e-6) { best = now; break; }
        x[at] = was;
      }
    }
    return this.write(x);
  }
  // Where the body that was placed last lies: its middle, which way it is longest, how wide,
  // long and high it is. The arena puts its shadow there.
  lies() {
    const { points, weight, world: w } = this, at = [];
    for (let j = 0; j < this.n; j++) for (let i = this.first[j], o = j * 12; i < this.first[j + 1]; i++) {
      const [x, y, z] = [0, 4, 8].map(r => w[o + r] * points[i * 3] + w[o + r + 1] * points[i * 3 + 1] + w[o + r + 2] * points[i * 3 + 2] + w[o + r + 3]);
      at.push([x, y, z, weight[i]]);
    }
    const mean = k => at.reduce((sum, p) => sum + p[k] * p[3], 0), x = mean(0), z = mean(2);
    let xx = 0, zz = 0, xz = 0;
    for (const p of at) xx += p[3] * (p[0] - x) ** 2, zz += p[3] * (p[2] - z) ** 2, xz += p[3] * (p[0] - x) * (p[2] - z);
    const turn = Math.atan2(2 * xz, zz - xx) / 2, spread = (a, b) => 2 * Math.sqrt(3 * at.reduce((sum, p) => sum + p[3] * ((p[0] - x) * a + (p[2] - z) * b) ** 2, 0));
    return { x, z, turn, high: Math.max(...at.map(p => p[1])), wide: spread(Math.cos(turn), -Math.sin(turn)), long: spread(Math.sin(turn), Math.cos(turn)) };
  }
}

// A staff that slips out of the hand: its foot drops to the ground, it tips over away from the
// body, knocks once and lies flat. It hangs on the arm like everything else, so what is worked
// out here in the open is written down as seen from there.
class Dropped {
  constructor(body, at, time) {
    Object.assign(this, { body, at, let: time, down: time + .62, points: body.rig.hull[at], parent: new Matrix4(), world: new Matrix4() });
    // It is as long as the two points furthest from each other.
    let far = 0;
    for (const a of this.points) for (const b of this.points) if (a.distanceTo(b) > far) far = a.distanceTo(b), this.ends = [a, b];
  }
  joint(j, up, m) {
    const w = this.body.world.subarray(j * 12, j * 12 + 12);
    return m.set(w[0], w[1], w[2], w[3], w[4], w[5], w[6], w[7] + up, w[8], w[9], w[10], w[11], 0, 0, 0, 1);
  }
  lowest(q, points = this.points) { return Math.min(...points.map(p => p.clone().applyQuaternion(q).y)); }
  release(up) {
    const { ends, points } = this, from = this.from = new Quaternion(), at = new Vector3();
    this.joint(this.at, up, this.world).decompose(at, from, new Vector3());
    let [foot, tip] = ends;
    if (tip.clone().applyQuaternion(from).y < foot.clone().applyQuaternion(from).y) [foot, tip] = [tip, foot];
    this.foot = foot;
    this.spot = foot.clone().applyQuaternion(from).add(at);
    this.gap = Math.max(0, this.lowest(from) + at.y);
    this.away = new Vector3(Math.sign(at.x) * .8, 0, .6);
    const along = tip.clone().sub(foot).normalize(), side = new Vector3(this.away.z, 0, -this.away.x);
    const lie = new Quaternion().setFromUnitVectors(along.clone().applyQuaternion(from), this.away).multiply(from);
    const middle = foot.clone().add(tip).multiplyScalar(.5), half = way => points.filter(p => p.clone().sub(middle).dot(along) * way > 0);
    const [top, end] = [half(1), half(-1)], q = new Quaternion(), tilt = new Quaternion();
    // Turned about its length and tilted until both ends touch, as flat as it goes.
    let best = Infinity;
    for (let roll = -100; roll <= 100; roll += 10) {
      const turned = new Quaternion().setFromAxisAngle(this.away, roll * RAD).multiply(lie);
      let low = -40, high = 40;
      for (let i = 0; i < 16; i++) {
        const a = (low + high) / 2;
        q.copy(tilt.setFromAxisAngle(side, a * RAD)).multiply(turned);
        this.lowest(q, top) > this.lowest(q, end) ? low = a : high = a;
      }
      const tall = Math.max(...points.map(p => p.clone().applyQuaternion(q).y)) - this.lowest(q) + Math.abs(roll) * 1e-4 * this.body.tall;
      if (tall < best) best = tall, this.to = q.clone();
    }
  }
  move(t, x) {
    if (t < this.let - 1e-6) return;
    const { body, at } = this, { tall } = body, { scale } = body.rig, up = x[4] * scale;
    if (!this.from) this.release(up);
    const u = clamp((t - this.let) / (this.down - this.let), 0, 1), v = clamp((t - this.down) / .2, 0, 1);
    const q = this.from.clone().slerp(this.to, u ** 2.4 - .09 * Math.sin(Math.PI * v) * (1 - v));
    const foot = this.foot.clone().applyQuaternion(q), spot = this.spot.clone().addScaledVector(this.away, .05 * tall * EASE.out(u));
    const low = Math.max(0, this.gap - 5 * tall * (t - this.let) ** 2) - .008 * tall * u;
    const place = new Vector3(spot.x - foot.x, low - this.lowest(q), spot.z - foot.z), turn = new Quaternion();
    this.joint(body.parent[at], up, this.parent).invert().multiply(this.world.compose(place, q, new Vector3(1, 1, 1))).decompose(place, turn, new Vector3());
    const e = new Euler().setFromQuaternion(turn, "YXZ");
    x.set([e.x / RAD, e.y / RAD, e.z / RAD, ...place.toArray().map((p, k) => (p - body.off[at * 3 + k]) / scale)], at * 8);
  }
}

const EASE = { in: t => t * t, out: t => t * (2 - t), both: t => t * t * (3 - 2 * t) };
// What trails behind the body and swings on when it stops: how fast it swings.
const SWING = { chest: 34, head: 24, arm: 26, fore: 30, hand: 30, limp: 19, skirt: 15 };
const swing = name => { const k = kind(name); return SWING[Object.keys(SWING).find(n => JOINTS[n] === k)]; };

// The death clip. Keys are [seconds, pose, ease, slack]; with `slack` the arms hang, so that long
// ones don't hold it up when its knees are to carry it. The last is the moment it hits
// the ground, after which it takes `settle` seconds to come to rest. `hop` in a pose lifts it off the ground;
// otherwise the ground carries it at every moment, whatever part of it is lowest.
// A bone called "staff" is let go of at `drop`.
export function fall(rig, keys, { settle = .4, bounce = .03, loose = [], keep = .4, drop = .05 } = {}) {
  const body = new Body(rig), [hit, lying] = keys[keys.length - 1], rest = body.relax(lying, { loose });
  const half = Object.fromEntries(Object.entries(rest).map(([name, a]) => [name, a.map((v, i) => i > 5 ? v : v + ((lying[name]?.[i] || 0) - v) * .45)]));
  const falling = keys.slice(0, -1).map(([time, pose, ease, slack]) => [time, slack ? body.relax(pose, { arms: true }) : pose, ease]);
  const all = [...falling, [hit, half, keys[keys.length - 1][2]], [hit + settle * .35, { ...half, hop: bounce }, "out"], [hit + settle * .75, rest, "in"], [hit + settle, rest]].map(([time, pose, ease = "both"]) => ({ time, x: body.read(pose), hop: pose.hop || 0, ease: EASE[ease] }));
  // It starts exactly where the clip before it left it, on its feet or in the air.
  const land = x => { body.place(x); return body.land().y / rig.scale; };
  all[0].hop = (keys[0][1].root?.[4] || 0) - land(all[0].x);
  // A fall carries the body away from where it stood; it slides back most of that way.
  const end = all[all.length - 1];
  land(end.x);
  const natural = body.lies(), back = [natural.x, natural.z].map(v => v * (keep - 1) / rig.scale);
  const length = end.time, steps = Math.round(length * RATE), times = [], poses = [];
  const staff = body.staff === null ? null : new Dropped(body, body.staff, drop);
  const loops = rig.joints.map(j => swing(j.name)), now = all[0].x.slice(), speed = new Float64Array(now.length);
  for (let i = 0, k = 0; i <= steps; i++) {
    const t = i / steps * length;
    while (k < all.length - 2 && t > all[k + 1].time) k++;
    const from = all[k], to = all[k + 1], u = to.ease((t - from.time) / (to.time - from.time)), aim = from.x.map((v, n) => v + (to.x[n] - v) * u);
    const calm = EASE.both(clamp((t - hit) / settle, 0, 1)), x = aim.slice(), dt = length / steps / 4;
    loops.forEach((w, j) => {
      if (w) for (let n = j * 8; n < j * 8 + 3; n++) {
        for (let turn = 0; turn < 4; turn++) speed[n] += ((aim[n] - now[n]) * w * w - speed[n] * .9 * w) * dt, now[n] += speed[n] * dt;
        x[n] = now[n] + (aim[n] - now[n]) * calm;
      }
    });
    const slide = EASE.both(clamp(t / hit, 0, 1));
    x[3] += back[0] * slide; x[5] += back[1] * slide;
    x[4] = land(x) + from.hop + (to.hop - from.hop) * u;
    staff?.move(t, x);
    times.push(t); poses.push(body.write(x));
  }
  const clip = rig.clip("Death", times, poses);
  const lies = body.lies();
  clip.lies = { ...lies, high: lies.high + body.land().y, time: hit };
  return clip;
}

const both = (name, a) => ({ [name + "L"]: a, [name + "R"]: [a[0], -(a[1] || 0), -(a[2] || 0)] });
const struck = { chest: [-16, 8, 0], head: [-16, 0, 0], armL: [-34, 0, 24], armR: [-26, 0, -30], root: [-6] };
const kneel = { ...both("leg", [-40, 0, 6]), ...both("shin", [118]), ...both("foot", [14]) };
// Heavy ones fall slower and bounce less.
export const DEATHS = {
  // Knocked back off its feet, limbs come to rest apart.
  back(rig, p, { heavy: k = 1, rest = {} }) {
    return fall(rig, [
      [0, p],
      [.12 * k, addPose(p, struck), "out"],
      [.3 * k, addPose(p, { root: [-38, 4, 3], chest: [-6], head: [18], armL: [-70, 0, 40], armR: [-60, 0, -44], legL: [-34, 0, 0], shinL: [34], legR: [-10], shinR: [14], hop: .07 }), "both"],
      [.5 * k, addPose(p, { root: [-88, 8, 5], chest: [-4], head: [-8, 30, 0], armL: [-20, 0, 72], armR: [-34, 0, -58], legL: [-34, 0, 9], shinL: [48], legR: [-2, 0, -14], shinR: [10], ...rest }), "in"]
    ], { settle: .42 * k, bounce: .05 / k });
  },
  // Its knees give, it folds up and tips over on its side.
  crumple(rig, p, { heavy: k = 1, rest = {} }) {
    return fall(rig, [
      [0, p],
      [.1 * k, addPose(p, struck), "out"],
      [.32 * k, addPose(p, { ...kneel, root: [6, 8, 4], chest: [20, 6, 0], head: [24, 0, 8], armL: [-6, 0, 20], armR: [6, 0, -14] }), "in", true],
      [.42 * k, addPose(p, { ...kneel, root: [16, 14, 22], chest: [26, 8, 6], head: [16, 0, 16], armL: [-30, 0, 20], armR: [6, 0, -10] }), "out", true],
      [.62 * k, addPose(p, { root: [14, 30, 84], chest: [16, 0, 4], head: [6, 10, 14], armL: [-64, 0, 16], armR: [-20, 0, -34], legL: [-46, 0, 4], shinL: [74], legR: [-18, 0, -8], shinR: [58], ...rest }), "in"]
    ], { settle: .36 * k, bounce: .03 / k });
  },
  // Knees go first, then the whole weight comes down on its front.
  front(rig, p, { heavy: k = 1, rest = {} }) {
    return fall(rig, [
      [0, p],
      [.14 * k, addPose(p, { chest: [-12, -8, 0], head: [-18, 0, 0], armL: [-14, 0, 20], armR: [-10, 0, -18], root: [-4] }), "out"],
      [.36 * k, addPose(p, { ...kneel, root: [2], chest: [16, 0, 0], head: [22, 0, 0], armL: [-8, 0, 12], armR: [-4, 0, -12] }), "in", true],
      [.52 * k, addPose(p, { ...kneel, root: [16, 3, 4], chest: [10, 0, 0], head: [6, 0, 0], armL: [-24, 0, 20], armR: [-14, 0, -20] }), "out", true],
      [.74 * k, addPose(p, { root: [86, 6, 4], head: [-10, 34, 0], armL: [-110, 0, 34], armR: [-50, 0, -40], legL: [6, 0, 8], legR: [-6, 0, -12], shinL: [12], shinR: [30], ...rest }), "in"]
    ], { settle: .4 * k, bounce: .025 / k });
  },
  // An old one: flung open by the blow, it loses hold of its staff, totters back a step, sits
  // down and keels over on its back with its arms out.
  staff(rig, p, { heavy: k = 1, rest = {} }) {
    return fall(rig, [
      [0, p],
      [.12 * k, addPose(p, { root: [-8], chest: [-20, 10, 0], head: [-20, 0, 0], armL: [-26, 0, 50], armR: [-34, 0, -44], foreL: [-20], foreR: [-20], legR: [16], shinR: [10] }), "out"],
      [.32 * k, addPose(p, { root: [-4, 6, 3], chest: [14, -6, 0], head: [22, 0, 6], armL: [-30, 0, 40], armR: [-10, 0, -34], legL: [-34], shinL: [44], legR: [12], shinR: [34] })],
      [.52 * k, addPose(p, { root: [-20, 18, 4], ...both("leg", [-78, 0, 12]), ...both("shin", [70]), chest: [22, 0, 0], head: [20, 0, 4], armL: [-34, 0, 40], armR: [-30, 0, -40] }), "in"],
      [.80 * k, addPose(p, { root: [-86, 36, 8], chest: [-4], head: [6, 36, 0], armL: [-30, 0, 74], armR: [-20, 0, -62], legL: [-40, 0, 12], shinL: [60], legR: [-6, 0, -16], shinR: [12], ...rest }), "in"]
    ], { settle: .42 * k, bounce: .035 / k, drop: .05 * k });
  },
  // Nothing holds its bones together: straight down, and the skull rolls off.
  heap(rig, p, { heavy: k = 1, rest = {} }) {
    return fall(rig, [
      [0, p],
      [.1 * k, addPose(p, struck), "out"],
      [.34 * k, addPose(p, { ...kneel, root: [0, 6, 4], chest: [30, 8, 6], head: [34, 0, 14], armL: [10, 0, 14], armR: [10, 0, -14] }), "in", true],
      [.56 * k, addPose(p, { root: [70, 24, 26], chest: [14, 12, 8], head: [20, 30, 16], armL: [-60, 0, 50], armR: [-20, 0, -40], legL: [-50, 0, 22], shinL: [96], legR: [-30, 0, -26], shinR: [70], ...rest }), "in"]
    ], { settle: .5 * k, bounce: .03, loose: ["head"] });
  }
};
