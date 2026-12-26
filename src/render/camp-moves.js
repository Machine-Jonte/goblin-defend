// How the clan behaves when a match is over: moves for a won fight and for a lost one, as clips on
// the units' own rigs. A pose is written as in kit.js: degrees, and model units off the rest pose.
import { Euler, Matrix4, Vector3 } from "../vendor/three/three.module.js";

const SIDES = [[1, "L"], [-1, "R"]];
const wave = (t, k = 0) => Math.sin((t + k) * Math.PI * 2);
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

const MOVES = {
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
  // A skip round the fire: the foot on the ground goes back as fast as `stride` says the body goes on.
  dance: rig => {
    const step = .34, duty = .46, T = .78, clip = rig.loop("Dance", T, t => {
      const drop = .02 + .05 * (.5 + .5 * Math.cos(t * Math.PI * 4 + .7)), p = { root: [0, 0, 0, 0, .05 * Math.abs(wave(t, .06)), 0], hips: [0, 12 * wave(t, .1), 0, .03 * wave(t), -drop, 0] };
      for (const [s, side] of SIDES) {
        rig.leg(p, side, (t + (s > 0 ? 0 : .5)) % 1, { step, lift: .2, duty, drop });
        arm(p, side, [-138 + 24 * wave(t, s * .25), 34 + 12 * wave(t), -34 + 26 * wave(t, s * .25 + .1)]);
      }
      p.chest = [2 + 5 * wave(t * 2), -16 * wave(t, .1), 13 * wave(t, .04)]; p.head = [-12 + 6 * wave(t * 2, .3), 14 * wave(t, .1), -16 * wave(t, .1)];
      return trail(p, t, 1.4);
    }, 24);
    clip.stride = step * rig.scale / (duty * T);
    return clip;
  },
  // The champion: gathers itself, throws its arms wide and roars.
  roar: rig => rig.loop("Roar", 3, t => {
    const up = ease(t, [[0, 0], [.13, -.35], [.25, 1], [.7, 1], [.86, 0], [1, 0]]), shake = up > .95 ? Math.sin(t * 190) : 0, p = stand(rig, .035 - .03 * up, { wide: 9, lean: 5 - 17 * up });
    p.chest[1] = shake * 1.6; p.head = [-6 - 22 * up + shake * 2, (1 - Math.abs(up)) * 18 * wave(t * 2, .1), shake * 1.5];
    arm(p, "R", [-34 - 24 * up, 26 + 92 * up + shake * 3, -52 + 34 * up]); arm(p, "L", [-20 - 12 * up, 28 + 84 * up - shake * 3, -70 + 44 * up]);
    return trail(p, t, .6);
  }, 48),
  // The shaman beats time with its staff and stirs the sparks with its free hand.
  chant: rig => rig.loop("Chant", 1.56, t => {
    const beat = Math.abs(wave(t)), p = stand(rig, .10 - .09 * beat, { wide: 8, lean: 8 - 16 * beat });
    p.root[4] = .09 * Math.max(0, beat - .55); p.hips[3] = .045 * wave(t, .1); p.hips[2] = 6 * wave(t, .1); p.chest[1] = 12 * wave(t, .2);
    arm(p, "L", [-46 - 26 * beat, 12, 22 + 14 * beat]); arm(p, "R", [-40 + 14 * wave(t * 2), 112 + 24 * wave(t * 2, .25), -26]);
    p.head = [4 - 24 * beat, 14 * wave(t, .2), 12 * wave(t)];
    return trail(p, t, 1.2);
  }, 28),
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
};
// Made once for each kind of creature: their rigs are alike.
const made = new Map();
export function move(creature, name, rig) {
  const key = creature + " " + name;
  if (!made.has(key)) made.set(key, MOVES[name](rig));
  return made.get(key);
}
