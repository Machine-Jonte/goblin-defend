// How the clan behaves when a match is over: moves for a won fight, a lost one and a lost connection,
// as clips on the units' own rigs. A pose is written as in kit.js: degrees, and model units off the rest pose.
import { Euler, Matrix4, Quaternion, Vector3 } from "../vendor/three/three.module.js";
import { BODY } from "../models/goblin.js";
import { FIST } from "../models/shaman.js";
import { OPEN } from "../models/orc.js";

const SIDES = [[1, "L"], [-1, "R"]];
const TAU = Math.PI * 2, wave = (t, k = 0) => Math.sin((t + k) * Math.PI * 2);
// The value at `t` between keys of [time, number or list], slowing down at each.
function ease(t, keys) {
  let i = 1;
  while (i < keys.length - 1 && t > keys[i][0]) i++;
  const [a, from] = keys[i - 1], [b, to] = keys[i], u = Math.min(1, Math.max(0, (t - a) / (b - a))), k = u * u * (3 - 2 * u);
  return Array.isArray(from) ? from.map((v, n) => v + (to[n] - v) * k) : from + (to - from) * k;
}
// On both feet, `drop` lower than upright; `wide` sets the feet apart.
function stand(rig, drop = .02, { wide = 0, lean = 0, turn = 0 } = {}) {
  const p = { root: [0, 0, 0, 0, 0, 0], hips: [0, turn, 0, 0, -drop, 0], chest: [lean, 0, 0], head: [-lean * .6, 0, 0] };
  for (const [s, side] of SIDES) rig.reach(p, side, rig.at("foot" + side).z + s * .04 * rig.scale, rig.at("foot" + side).y, drop, 0, s * wide);
  return p;
}
// `out` is away from the body, whichever side the arm is on.
function arm(p, side, [up, out = 0, bend = -20], turn = 0) {
  const s = side === "L" ? 1 : -1;
  p["arm" + side] = [up, 0, out * s]; p["fore" + side] = [bend, turn * s, 0];
}
// Ears, cap and scarf come after the body. Joints a creature lacks are passed over.
function trail(p, t, k = 1, down = 0) {
  p.scarf = [-34 + wave(t) * 16 * k, wave(t, .2) * 12 * k, 0]; p.scarf2 = [-14 + wave(t, .8) * 16 * k, wave(t) * 14 * k, 0];
  p.cap = [wave(t, .3) * 9 * k, wave(t, .1) * 7 * k, 0]; p.skirt = [wave(t, .4) * 4 * k, 0, wave(t) * 4 * k];
  for (const [s, side] of SIDES) p["ear" + side] = [0, s * (6 + wave(t, .4) * 6 * k), s * (wave(t, .2) * 9 * k - down)];
  return p;
}
// Sets a kneeling body down on its legs, whatever hangs from its hands or its belt.
function rest(rig, p) {
  const m = new Matrix4(), e = new Euler(), v = new Vector3();
  let low = Infinity;
  for (const [, side] of SIDES) {
    const at = new Matrix4(); let from = new Vector3();
    for (const limb of ["leg", "shin", "foot"]) {
      const joint = rig.at(limb + side).clone(), [x, y, z] = p[limb + side].map(a => a * Math.PI / 180);
      at.multiply(m.makeRotationFromEuler(e.set(x, y, z, "YXZ")).setPosition(joint.clone().sub(from))); from = joint;
      for (const h of rig.hull[rig.joints.findIndex(k => k.name === limb + side)]) low = Math.min(low, v.copy(h).applyMatrix4(at).y);
    }
  }
  p.root[4] -= low / rig.scale;
  return p;
}
// The troll keeps its fists and feet where `hands` and `feet` say, however its body leans.
function brace(rig, p, hands) {
  for (const [s, side] of SIDES) {
    rig.plant(p, side, rig.at("foot" + side).clone().add(new Vector3(0, 0, s * .03 * rig.scale)), 0, ["leg", "shin", "foot"]);
    rig.plant(p, side, rig.at("hand" + side).clone().add(new Vector3(...hands(s)).multiplyScalar(rig.scale)));
  }
  return p;
}

// The angles that take the end of a limb to `to` and hold it level there but for `pitch`, facing `yaw`,
// however the body turns. Unlike the rig's own `plant` it is told which way the knee or the elbow goes,
// so that a limb folded up close or held on high never flips over.
const RAD = Math.PI / 180, spun = (a, q = new Quaternion()) => q.setFromEuler(new Euler((a[0] || 0) * RAD, (a[1] || 0) * RAD, (a[2] || 0) * RAD, "YXZ"));
const across = (u, w) => { const x = u.clone().normalize(), z = u.clone().cross(w).normalize(); return new Matrix4().makeBasis(x, z.clone().cross(x), z); };
function bend(rig, p, limb, to, pole, pitch, yaw, end = rig.at(limb[2]), level = spun([pitch, yaw])) {
  const [S, K, E] = [rig.at(limb[0]), rig.at(limb[1]), end], upper = K.clone().sub(S), lower = E.clone().sub(K), a = upper.length(), b = lower.length(), m = new Matrix4();
  let from = new Vector3();
  for (const name of limb[0].startsWith("leg") ? ["root", "hips"] : ["root", "hips", "chest"]) {
    const [, , , x = 0, y = 0, z = 0] = p[name];
    m.multiply(new Matrix4().compose(new Vector3(x, y, z).multiplyScalar(rig.scale).add(rig.at(name)).sub(from), spun(p[name]), new Vector3(1, 1, 1))); from = rig.at(name);
  }
  const goal = to.clone().applyMatrix4(m.clone().invert()).sub(S).add(from), far = Math.min((a + b) * .998, Math.max(Math.abs(a - b) * 1.05, goal.length())), way = goal.normalize(), cos = (a * a + far * far - b * b) / (2 * a * far);
  const joint = pole.clone().addScaledVector(way, -pole.dot(way)).normalize().multiplyScalar(a * Math.sqrt(Math.max(0, 1 - cos * cos))).addScaledVector(way, a * cos), rest = way.multiplyScalar(far).sub(joint);
  const first = new Quaternion().setFromRotationMatrix(across(joint, rest).multiply(across(upper, lower).transpose()));
  const second = new Quaternion().setFromAxisAngle(upper.clone().cross(lower).normalize(), joint.angleTo(rest) - upper.angleTo(lower));
  const last = new Quaternion().setFromRotationMatrix(m).multiply(first).multiply(second).invert().multiply(level);
  [first, second, last].forEach((q, i) => { const e = new Euler().setFromQuaternion(q, "YXZ"); p[limb[i]] = [e.x / RAD, e.y / RAD, e.z / RAD]; });
}

// A hand laid down with its wrist at `to`. A goblin's wrists are no joints of the rig: they are where its
// model has them.
function lay(rig, p, side, to, pole) {
  const s = side === "L" ? 1 : -1, v = ([x, y, z]) => new Vector3(s * x, y, z).multiplyScalar(rig.scale);
  bend(rig, p, ["arm" + side, "fore" + side, "hand" + side], v(to), v(pole), 0, 0, v(BODY.hand));
}

// A hand that turns in its wrist, for the models that have one: `inner`, a spot of the hand as `palm` has
// it, comes to `to`, the fingers pointing along `reach` and the thumb to the side of `across`.
const facing = (reach, across) => { const y = across.clone().normalize(), z = reach.clone().cross(y).normalize(); return new Matrix4().makeBasis(y.clone().cross(z), y, z); };
function hand(rig, p, side, palm, inner, to, turned, pole) {
  const s = side === "L" ? 1 : -1, wrist = rig.at("hand" + side), at = new Vector3(...palm(...inner)).multiply(new Vector3(s, 1, 1)).multiplyScalar(rig.scale).sub(wrist);
  bend(rig, p, ["arm" + side, "fore" + side, "hand" + side], to.clone().multiplyScalar(rig.scale).sub(at.applyQuaternion(turned)), pole, 0, 0, wrist, turned);
}
// How the hand is turned from its rest to point that way.
function turn(side, palm, reach, across) {
  const own = v => new Vector3(...v).multiply(new Vector3(side === "L" ? 1 : -1, 1, 1));
  return new Quaternion().setFromRotationMatrix(facing(reach, across).multiply(facing(own(palm.reach), own(palm.across)).transpose()));
}

// Which way an elbow or a knee points, for the rig's own `grasp`.
const out = s => () => new Vector3(s * .52, .05, -.85);

const MOVES = {
  // ---- round the fire ----
  // Sat on a log that is too high for it, its hands in its lap: its feet dangle, and now and then it looks round.
  perch: rig => rig.loop("Perch", 9, t => {
    const look = ease(t, [[0, 0], [.34, 0], [.42, 1], [.56, 1], [.64, 0], [1, 0]]), breath = wave(t * 3);
    const p = { root: [0, 0, 0, 0, 0, 0], hips: [-6, 0, 1.5 * wave(t), 0, 0, 0], chest: [20 + 2.2 * breath, -6 * look, 2 * wave(t, .2)], head: [-10 + 2 * wave(t * 2, .3), 4 * wave(t) - 40 * look, 5 * wave(t, .4)] };
    for (const [s, side] of SIDES) { p["leg" + side] = [-72, 0, s * 9]; p["shin" + side] = [48 + 12 * wave(t * 4, s * .25), 0, 0]; p["foot" + side] = [10 + 5 * wave(t * 4, s * .25 - .1), 0, 0]; }
    // The hands stay where they lie, one on the other, while it breathes.
    lay(rig, p, "L", [.090, .470, .165], [1, -.2, -.6]); lay(rig, p, "R", [.090, .450, .150], [1, -.2, -.6]);
    return trail(p, t * 3, .35);
  }, 108),
  // Rubs its palms together in front of its chest, each hand sliding along the other and turning in its
  // wrist, then holds them out to the flames.
  warm: rig => rig.loop("Warm", 7, t => {
    const rub = ease(t, [[0, 0], [.20, 0], [.29, 1], [.86, 1], [.95, 0], [1, 0]]), to = wave(t * 14), breath = wave(t * 2);
    const p = stand(rig, .045 + .008 * breath, { wide: 6, lean: 12 + 1.5 * breath });
    p.hips[3] = .012 * wave(t); p.chest[1] = 2.5 * to * rub; p.chest[2] = 2 * wave(t); p.head = [-4 + 9 * rub + 2 * breath, 7 * wave(t, .3) * (1 - rub), 3 * wave(t, .1)];
    for (const [s, side] of SIDES) {
      // Together: the hands cross a little, and more and less as they slide.
      const slide = s * to, tilt = (38 + s * 14 + 12 * slide) * RAD, reach = new Vector3(0, Math.sin(tilt), Math.cos(tilt)), across = new Vector3(0, Math.cos(tilt), -Math.sin(tilt));
      const flat = turn(side, OPEN, reach, across), held = turn(side, OPEN, new Vector3(s * .05, .55 + .06 * wave(t * 2, s * .1), .80), new Vector3(-s, .10, 0));
      const shut = new Vector3(0, .66, .46).addScaledVector(reach, .045 * slide), open = new Vector3(s * .21, .69 + .015 * wave(t * 2, s * .1), .62 + .02 * breath);
      hand(rig, p, side, OPEN, [.066, 0, .031], open.lerp(shut, rub), held.slerp(flat, rub), new Vector3(s * .9, -.7, -.3));
    }
    return p;
  }, 168),
  // Stirs the pot in front of it with the long spoon in its left fist, the right one on the rim. Its body
  // goes round with the spoon, its feet stay where they are. The spoon leans out to its left and turns about
  // the fist, which goes round less than the bowl does and so stays clear of its cheek and its ear.
  // `reach` tells camp.js how far off the middle of the pot is.
  brew: rig => {
    const REACH = .56, DIP = .445, LONG = .42, way = new Vector3(.70, .80, -.40).normalize(), rim = new Vector3(-.18, .575, .355);
    const clip = rig.loop("Brew", 9, t => {
      const round = t * 5 * TAU, breath = wave(t * 3);
      const p = stand(rig, .04 + .006 * breath, { lean: 10 });
      p.hips[1] = 2 * Math.sin(round); p.hips[3] = .010 * Math.sin(round); p.chest[1] = -9 + 3 * Math.sin(round); p.head = [2 + 2 * breath, 9 + 4 * Math.sin(round - .6), 4 * wave(t)];
      const u = way.clone().add(new Vector3(-.14 * Math.sin(round - .5), 0, -.14 * Math.cos(round - .5))).normalize();
      const foot = new Vector3(.01 + .08 * Math.sin(round), DIP, REACH - .05 + .08 * Math.cos(round));
      hand(rig, p, "L", FIST, [.092, 0, .034], foot.addScaledVector(u, LONG), turn("L", FIST, new Vector3(-.6, -.1, .8), u), new Vector3(.8, -.6, -.4));
      hand(rig, p, "R", FIST, [.092, 0, .034], rim, turn("R", FIST, new Vector3(.67, .15, .74), new Vector3(.74, 0, -.67)), new Vector3(-.9, .1, -.5));
      for (const [s, side] of SIDES) bend(rig, p, ["leg" + side, "shin" + side, "foot" + side], rig.at("foot" + side).clone().add(new Vector3(s * .03, 0, s * .04).multiplyScalar(rig.scale)), new Vector3(s * .25, 0, 1), 0, s * 8);
      p.skirt = [2 * wave(t * 3, .3), 0, 3 * Math.sin(round - .8)]; p.cape = [2 * breath, 0, 0]; p.halo = [0, 0, 2 * Math.sin(round)]; p.crown = [3 * breath, 0, 2 * Math.sin(round - .5)];
      for (const [s, side] of SIDES) p["ear" + side] = [0, s * (6 + 3 * breath), s * (5 * wave(t * 3, .2) - 6)];
      return p;
    }, 180);
    return Object.assign(clip, { reach: REACH * rig.scale });
  },
  // Sat on the ground with its log: knocks on the earth with it, then holds it up and turns it over. The
  // other fist stands on the ground beside its foot; both keep outside the feet.
  play: rig => rig.loop("Play", 10, t => {
    const tap = ease(t, [[0, 0], [.05, 1], [.09, 0], [.14, 0], [.19, 1], [.23, 0], [.28, 0], [.33, 1], [.37, 0], [1, 0]]), up = ease(t, [[0, 0], [.42, 0], [.54, 1], [.84, 1], [.96, 0], [1, 0]]), over = ease(t, [[0, 0], [.54, 0], [.64, 1], [.74, -1], [.84, 0], [1, 0]]), breath = wave(t * 3);
    const p = { root: [0, 0, 0, 0, 0, 0], hips: [-46, 0, 1.5 * wave(t), 0, -.25, .06], chest: [12 + 1.5 * breath - 4 * up, -6 - 4 * up, 0], head: [64 - 6 * up + 3 * tap, -12 + 4 * over, 8 * over] };
    for (const [s, side] of SIDES) bend(rig, p, ["leg" + side, "shin" + side, "foot" + side], new Vector3(s * .34, .10, .04).multiplyScalar(rig.scale), new Vector3(s * .5, 1, .1), -38, s * 24);
    const s3 = (x, y, z) => new Vector3(x, y, z).multiplyScalar(rig.scale);
    rig.grasp(p, s3(-.70, .29 + .05 * tap + .09 * up, .18 + .22 * up), [-24 * tap - 40 * up + 6, 16 * up, 75 * over], ["armR", "foreR", "handR"], out(-1));
    rig.grasp(p, s3(.66, .215, -.06), [0, 20, 0], ["armL", "foreL", "handL"], out(1));
    return p;
  }, 160),
  // ---- won ----
  // Down, off the ground with its knees up and both arms in the air, and down again.
  leap: rig => rig.loop("Leap", .92, t => {
    const u = Math.min(1, Math.max(0, (t - .28) / .44)), air = 4 * u * (1 - u);
    const p = stand(rig, ease(t, [[0, .02], [.19, .085], [.3, 0], [.7, 0], [.81, .09], [1, .02]]), { wide: 5, lean: ease(t, [[0, 6], [.2, 20], [.42, -8], [.7, 0], [.82, 16], [1, 6]]) });
    p.root[4] = air * .34;
    for (const [s, side] of SIDES) { const k = air * (s > 0 ? 1 : .7); p["leg" + side][0] -= 42 * k; p["shin" + side][0] += 66 * k; p["foot" + side][0] += 14 * k; arm(p, side, ease(t, [[0, [-60, 24, -50]], [.2, [26, 16, -34]], [.4, [-168, 20, -8]], [.68, [-150, 36, -22]], [.86, [-40, 26, -44]], [1, [-60, 24, -50]]])); }
    p.head = [ease(t, [[0, -8], [.2, 6], [.42, -26], [.7, -14], [.84, 4], [1, -8]]), wave(t) * 8, 0];
    return trail(p, t, 1.6);
  }, 26),
  // Pumps what it holds at the sky, three times, the other fist on its hip.
  brandish: rig => rig.loop("Brandish", 1.8, t => {
    const pump = t * 3 % 1, up = ease(pump, [[0, 0], [.35, 1], [.6, .85], [1, 0]]), p = stand(rig, .055 - .05 * up, { wide: 7, lean: 6 - 14 * up });
    p.hips[3] = -.025; p.chest[1] = 10 + 6 * wave(t); p.chest[2] = -5 * up;
    arm(p, "R", [-52 - 14 * up, 62 + 72 * up, -34 + 24 * up]); arm(p, "L", [16, 46, -82]);
    p.head = [-8 - 14 * up, -8 + wave(t) * 12, wave(t, .25) * 5];
    return trail(p, t * 3, 1);
  }, 30),
  // Round the fire with the sun, bent over, in toe-heel steps: the ball of the foot touches, the heel
  // stomps, and the other knee comes up. Sixteen steps: it bows low, throws its staff up, turns once
  // about itself with the staff on high and goes on. Every footprint stays where it was made, on the
  // circle, while the body goes by; `round` and `turn` tell camp.js where that circle is.
  circle: rig => {
    const STEPS = 16, BEAT = .48, STEP = .2, STAND = 17 / 12, HEEL = 5 / 12, ROUND = 1.8, R = ROUND / rig.scale, arc = STEP / R;
    const foot = rig.at("footL").clone().divideScalar(rig.scale), toe = rig.rest.has("toeL"), ball = toe ? rig.at("toeL").clone().divideScalar(rig.scale) : new Vector3(foot.x + .01, .03, foot.z + .17);
    const high = foot.y - ball.y, long = ball.z - foot.z, hunch = Math.atan2(rig.at("head").z, rig.at("head").y - rig.at("chest").y) / RAD;
    const about = (x, z, a) => [x * Math.cos(a) + z * Math.sin(a), z * Math.cos(a) - x * Math.sin(a)];
    // How far it has turned about itself, in radians, at step b.
    const facing = b => { const n = Math.floor(b / STEPS), u = Math.min(1, Math.max(0, (b - n * STEPS - 7.2) / 7)), v = Math.min(u, 1 - u), k = v < .2 ? v * v * 3.125 : (v - .1) * 1.25; return -TAU * (n + (u < .5 ? k : 1 - k)); };
    // The print of the foot that landed at step i, as the dancer sees it at step b: [x, z, heading].
    const print = (i, s, b) => {
      const mid = i + STAND / 2, own = facing(mid), on = arc * (b - mid), [x, z] = about(s * (ball.x + .012), ball.z - .03, own), [X, Z] = about(x + R, z, on);
      return [X - R, Z, own + on + s * 9 * RAD];
    };
    const clip = rig.loop("Circle", STEPS * BEAT, t => {
      const b = t * STEPS, own = facing(b), beat = b % 1, sway = Math.cos((b - .92) * Math.PI), stomp = .5 + .5 * Math.cos((beat - HEEL - .08) * TAU);
      const bow = ease(b, [[0, 0], [1.4, 0], [3, 1], [5, 1], [6.2, 0], [16, 0]]), up = ease(b, [[0, .25], [2, 0], [4.8, 0], [6.4, 1], [13.6, 1], [16, .25]]), spin = ease(b, [[0, 0], [7.6, 0], [9.4, 1], [12.4, 1], [14.2, 0], [16, 0]]), late = Math.cos((beat - HEEL - .3) * TAU);
      const lean = 19 - hunch * .55 + 13 * bow - 9 * spin;
      const p = { root: [0, own / RAD, 0], hips: [5, 7 * sway, -4 * sway, .024 * sway, -.032 - .036 * stomp - .012 * bow - .022 * spin, 0], chest: [lean + 5 * stomp, -13 * sway, 5 * sway] };
      p.head = [-lean * .75 - 8 + 9 * bow + 7 * late - 6 * up, 10 * sway - 14 * (1 - spin) * (1 - bow), -7 * sway];
      for (const [s, side] of SIDES) {
        const from = s > 0 ? 0 : 1, i = from + 2 * Math.floor((b - from) / 2), at = b - i;
        let x, z, way, y = 0, pitch;
        if (at < STAND) {
          [x, z, way] = print(i, s, b);
          pitch = ease(at, [[0, 27], [HEEL - 1 / 12, 25], [HEEL, 0], [STAND - .25, 0], [STAND, 20]]);
        } else {
          // Through the air it goes from print to print as the body sees them, or it would kick the other leg in a turn.
          const u = (at - STAND) / (2 - STAND), k = u * u * (3 - 2 * u), seen = (n, when) => { const [X, Z, a] = print(n, s, when), turned = facing(when); return [...about(X, Z, -turned), a - turned]; };
          const [a, c] = [seen(i, i + STAND), seen(i + 2, i + 2)].map((q, n) => q.map((v, m) => v * (n ? k : 1 - k))), air = Math.sin(Math.PI * u);
          [x, z] = about(a[0] + c[0], a[1] + c[1] + .10 * air, own); way = a[2] + c[2] + own;
          y = .10 * air; pitch = 20 + 7 * k + 10 * air;
        }
        const w = pitch * RAD, back = high * Math.sin(w) - long * Math.cos(w), [dx, dz] = about(0, back, way), [ox, oz] = about(s * (foot.x - ball.x), 0, way);
        const knee = (way - own) / 2 + s * .22;
        bend(rig, p, ["leg" + side, "shin" + side, "foot" + side], new Vector3(x + dx + ox, ball.y + y + high * Math.cos(w) + long * Math.sin(w), z + dz + oz).multiplyScalar(rig.scale), new Vector3(Math.sin(knee), 0, Math.cos(knee)), pitch, way / RAD);
        p["toe" + side] = [-pitch * (at < STAND ? 1 : .4), 0, 0];
      }
      // The staff goes up and down with every touch and every stomp, and rattles while it is up.
      const shake = Math.cos((beat - HEEL) * 2 * TAU), hold = ease(up, [[0, [.315, .60, .235]], [1, [.27, .85, .18]]]), [gx, gz] = about(hold[0], hold[2] + .03 * bow, own);
      bend(rig, p, ["armL", "foreL", "staff"], new Vector3(gx, hold[1] - .05 * bow - .028 * shake * (1 + up * .3), gz).multiplyScalar(rig.scale), new Vector3(.8, -.7, -.3), 9 + 14 * bow - 15 * up + (3 + 4 * up) * Math.sin(b * 3 * TAU), own / RAD);
      arm(p, "R", [-22 + 20 * sway - 14 * bow, 24 + 40 * spin + 6 * stomp, -58 + 26 * spin - 8 * late]);
      p.skirt = [4 + 8 * late, -13 * Math.cos((b - 1.2) * Math.PI) + 10 * spin, 5 * Math.cos((b - 1.3) * Math.PI), 0, 0, 0, 1 + .07 * spin, 1 - .06 * spin];
      p.halo = [0, 0, 7 * sway, 0, .03 * late, 0]; p.cape = [4 * late + 4 * spin, 7 * Math.cos((b - 1.2) * Math.PI), 0]; p.crown = [6 * late, 0, 6 * Math.cos((b - 1.25) * Math.PI)];
      for (const [s, side] of SIDES) p["ear" + side] = [4 * late, s * (6 + 7 * late), s * (9 * late - 8)];
      return p;
    }, STEPS * 24);
    return Object.assign(clip, { round: ROUND, turn: arc / BEAT });
  },
  // The champion: gathers itself, throws its arms wide and roars.
  roar: rig => rig.loop("Roar", 3, t => {
    const up = ease(t, [[0, 0], [.13, -.35], [.25, 1], [.7, 1], [.86, 0], [1, 0]]), shake = up > .95 ? Math.sin(t * 190) : 0, p = stand(rig, .035 - .03 * up, { wide: 9, lean: 5 - 17 * up });
    p.chest[1] = shake * 1.6; p.head = [-6 - 22 * up + shake * 2, (1 - Math.abs(up)) * 18 * wave(t * 2, .1), shake * 1.5];
    arm(p, "R", [-34 - 24 * up, 26 + 92 * up + shake * 3, -52 + 34 * up]); arm(p, "L", [-20 - 12 * up, 28 + 84 * up - shake * 3, -70 + 44 * up]);
    return trail(p, t, .6);
  }, 48),
  // The troll rears up on its hind legs and brings both fists down.
  pound: rig => rig.loop("Pound", 2.1, t => {
    const up = ease(t, [[0, 0], [.14, -.16], [.44, 1], [.56, 1], [.66, -.1], [.76, .03], [1, 0]]), high = Math.max(0, up);
    const p = { root: [0, 0, 0, 0, 0, 0], hips: [-44 * high, 0, 0, 0, up * .07 - .02, .10 * high], chest: [-14 * up, 5 * wave(t), 0], head: [18 * high - 8, 8 * wave(t, .2), 0] };
    return brace(rig, p, s => [s * .10 * high, 1.05 * high, .16 * high]);
  }, 36),
  // ---- lost ----
  // On both knees over the one who fell, a hand held out, shaking now and then.
  kneel: rig => rig.loop("Kneel", 5.2, t => {
    const sob = Math.max(0, wave(t, .55)) * wave(t * 9), p = { root: [0, 0, 0, 0, 0, 0], hips: [0, 0, 0, 0, 0, 0], chest: [30 + 5 * wave(t) + sob * 1.6, 5 * wave(t, .2), 0], head: [24 + 7 * wave(t, .1) + sob * 2, 9 * wave(t, .3), 5] };
    for (const [s, side] of SIDES) { p["leg" + side] = [s > 0 ? -34 : -26, 0, s * 9]; p["shin" + side] = [s > 0 ? 118 : 112, 0, 0]; p["foot" + side] = [38, 0, 0]; }
    arm(p, "R", [-62 + 7 * wave(t, .15), 4, -24]); arm(p, "L", [-34 + 4 * wave(t), 6, -46]);
    return trail(rest(rig, p), t, .25, 26);
  }, 60),
  // Sat down where it stood, its head sunk between its knees. Looks up once, and gives up.
  slump: rig => rig.loop("Slump", 7, t => {
    const hope = ease(t, [[0, 0], [.52, 0], [.62, 1], [.72, .9], [.84, 0], [1, 0]]), breath = wave(t * 2), low = rig.at("hips").y / rig.scale - .125;
    const p = { root: [0, 0, 0, 0, 0, 0], hips: [-8, 0, 0, 0, -low, -.10], chest: [38 + 3 * breath - 14 * hope, 6 * hope, 0], head: [30 + 3 * breath - 44 * hope, 24 * wave(t * 2, .3) * hope, 0] };
    for (const [s, side] of SIDES) {
      rig.reach(p, side, rig.at("leg" + side).z + (s > 0 ? .20 : .24) * rig.scale, rig.at("foot" + side).y, low, 0, s * 12);
      arm(p, side, [-52 + 10 * hope, 4, -30 - 6 * breath]);
    }
    return trail(p, t, .2, 24);
  }, 60),
  // Leans on its staff, a hand on its heart, and shakes its head.
  mourn: rig => rig.loop("Mourn", 6, t => {
    const no = ease(t, [[0, 0], [.5, 0], [.6, 1], [.8, 1], [.9, 0], [1, 0]]) * wave(t * 6), p = stand(rig, .06 + .012 * wave(t * 2), { lean: 24 + 2 * wave(t * 2) });
    p.hips[3] = .025 * wave(t); p.chest[2] = -3 + 2 * wave(t); p.head = [24 + 3 * wave(t * 2, .8), 13 * no, 4];
    arm(p, "L", [-48, 4, 24 - 2 * wave(t * 2)]); arm(p, "R", [-38, -8, -92]);
    return trail(p, t, .3, 22);
  }, 60),
  // Too tired to hold itself up: the troll's chest hangs between its arms, its chin near the ground.
  droop: rig => rig.loop("Droop", 4.6, t => {
    const breath = wave(t), p = { root: [0, 0, 0, 0, 0, 0], hips: [5, 0, 2 * wave(t, .3), 0, -.10 + .008 * breath, 0], chest: [15 - 3 * breath, 0, 0], head: [26 + 4 * wave(t, .85), 7 * wave(t, .4), 6] };
    return brace(rig, p, s => [s * .09, 0, .15]);
  }, 40),
  // ---- cut off ----
  // A hand over its eyes, it looks as far as it can to one side, then to the other, and back again: was that something?
  peer: rig => rig.loop("Peer", 4.2, t => {
    const up = ease(t, [[0, 0], [.10, 1], [.90, 1], [1, 0]]), look = ease(t, [[0, 0], [.08, 0], [.20, 1], [.40, .9], [.54, -1], [.66, -.92], [.73, .1], [.80, -1.08], [.90, -.9], [1, 0]]), far = Math.abs(look);
    const p = stand(rig, .035 + .03 * far * up, { wide: 7, lean: 10 * up });
    p.hips[1] = 14 * look; p.hips[3] = .035 * look; p.chest[1] = (look < 0 ? 44 : 34) * look; p.chest[2] = -5 * look; p.head = [-6 + 3 * wave(t * 5) * up, (look < 0 ? 16 : 30) * look, -10 * up];
    // The hand keeps to its brow as the head turns.
    const [x, out, bend, turn] = ease(look, [[-1, [43, 111, -39, 56]], [0, [26, 97, -52, 46]], [1, [-17, 90, -52, 20]]]);
    arm(p, "L", ease(up, [[0, [-14, 6, -40]], [1, [x, out, bend]]]), turn * up); arm(p, "R", [22 * up - 12, 22 * up + 4, -44]);
    trail(p, t, .7);
    for (const [s, side] of SIDES) p["ear" + side][2] += s * 14 * up;
    return p;
  }, 64),
  // Bent double to look into or under something: one side, the other side, once more from closer by.
  stoop: rig => rig.loop("Stoop", 3.4, t => {
    const low = ease(t, [[0, 0], [.16, 1], [.56, .9], [.66, 1.15], [.82, 1.1], [1, 0]]), side = ease(t, [[0, 0], [.14, 0], [.28, 1], [.42, -1], [.54, -.9], [.66, .2], [1, 0]]);
    const p = stand(rig, .10 * low, { wide: 9, lean: 50 * low });
    p.hips[5] = -.05 * low; p.hips[3] = .03 * side; p.chest[1] = 14 * side; p.head = [-24 * low, 26 * side, 20 * side];
    arm(p, "L", [-30 * low, 16, -44 + 8 * low]); arm(p, "R", [34 * low - 10, 18 + 12 * low, -46]);
    return trail(p, t, .8);
  }, 54),
  // Nothing. Both hands out, a shake of the head, and its ears and shoulders sink.
  shrug: rig => rig.loop("Shrug", 3.6, t => {
    const up = ease(t, [[0, 0], [.14, 1], [.46, .92], [.62, 0], [1, 0]]), sad = ease(t, [[0, 0], [.46, 0], [.64, 1], [.86, 1], [1, 0]]), no = up * wave(t * 5);
    const p = stand(rig, .03 + .05 * sad - .02 * up, { wide: 6, lean: 18 * sad - 7 * up });
    p.head = [12 * sad - 10 * up, 15 * no, 13 * up]; p.chest[1] = 0;
    for (const [, side] of SIDES) arm(p, side, ease(up, [[0, [-10 - 8 * sad, 0, -34 + 20 * sad]], [1, [-34, 52, -74]]]), 62 * up);
    return trail(p, t, .4, 30 * sad);
  }, 58),
  // Off the ground between .28 and .72 of the way, its knees up; camp.js carries it across.
  hop: rig => rig.loop("Hop", .62, t => {
    const u = Math.min(1, Math.max(0, (t - .28) / .44)), air = 4 * u * (1 - u), p = stand(rig, ease(t, [[0, .02], [.2, .10], [.34, 0], [.68, 0], [.82, .10], [1, .02]]), { wide: 5, lean: ease(t, [[0, 6], [.2, 28], [.5, 8], [.82, 26], [1, 6]]) });
    for (const [s, side] of SIDES) { p["leg" + side][0] -= 56 * air; p["shin" + side][0] += 74 * air; arm(p, side, [ease(t, [[0, -10], [.2, 40], [.5, -70], [.82, -20], [1, -10]]), 18 + 26 * air, -40]); }
    return trail(p, t, 1.4);
  }, 22),
};
// Made once for each kind of creature: their rigs are alike.
const made = new Map();
export function move(creature, name, rig) {
  const key = creature + " " + name;
  if (!made.has(key)) made.set(key, MOVES[name](rig));
  return made.get(key);
}
