// A creature's head as a portrait: where to look at it from, and what its face can do. The
// models have no jaw, eyelids or brows of their own, so those moves are worked out here from
// the finished shape. The live portraits (face-worker.js) and their stills
// (unit-portrait.js) both use it.
import { AnimationMixer, BufferGeometry, Float32BufferAttribute, Matrix4, Vector3 } from "../vendor/three/three.module.js";
import { GLOW } from "../models/kit.js";

// Lengths are in the model's own units, from its head joint: x left, y up, z forward.
// `at` is the middle of the picture and `half` half its width; `yaw` and `pitch` are where it
// is seen from. `mouth`: the line between the lips at the middle, how much it rises at the
// corners, half its width, and how far it opens. `own` is a jaw that is a part by itself.
export const FACES = {
  goblin: { at: [0, .175, .02], half: .375, yaw: .30, pitch: .02, mouth: { y: .057, bend: .046, half: .112, open: 13 } },
  orc: { at: [0, .075, .10], half: .30, yaw: -.32, pitch: -.03, mouth: { y: .019, bend: -.026, half: .114, open: 15 } },
  shaman: { at: [0, .215, .02], half: .39, yaw: -.26, pitch: .03, mouth: { y: .055, bend: -.034, half: .098, open: 11 } },
  troll: { at: [0, .000, .24], half: .31, yaw: .34, pitch: .03, mouth: { y: -.020, bend: 0, half: .150, open: 22, own: true } }
};
export const MOVES = ["blink", "gaze", "jaw", "brow", "lip"];
const RAD = Math.PI / 180;
const step = (from, to, x) => { const t = Math.min(1, Math.max(0, (x - from) / (to - from))); return t * t * (3 - 2 * t); };
const glows = alpha => Math.abs(alpha - GLOW) < .1;

// The parts a shape was put together from: points that share a triangle, in head units.
function partsOf(geometry, point) {
  const { position, color } = geometry.attributes, index = geometry.index, ids = new Map(), of = new Int32Array(position.count), up = [], first = [];
  const top = a => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; };
  for (let i = 0; i < position.count; i++) {
    const key = Math.round(position.getX(i) * 2e4) + "," + Math.round(position.getY(i) * 2e4) + "," + Math.round(position.getZ(i) * 2e4);
    if (!ids.has(key)) ids.set(key, up.length), up.push(up.length), first.push(i);
    of[i] = ids.get(key);
  }
  for (let i = 0, n = index ? index.count : position.count; i < n; i += 3) {
    const [a, b, c] = [i, i + 1, i + 2].map(k => top(of[index ? index.getX(k) : k]));
    up[b] = a, up[top(c)] = a;
  }
  const parts = new Map();
  for (let i = 0; i < position.count; i++) {
    const id = top(of[i]);
    if (!parts.has(id)) parts.set(id, { all: [], size: 0, low: [9, 9, 9], high: [-9, -9, -9], sum: [0, 0, 0], glow: glows(color.getW(i)) });
    const part = parts.get(id);
    part.all.push(i);
    if (first[of[i]] !== i) continue;
    part.size++;
    point(i).forEach((v, k) => { part.low[k] = Math.min(part.low[k], v), part.high[k] = Math.max(part.high[k], v), part.sum[k] += v; });
  }
  return [...parts.values()].map(part => ({ ...part, middle: part.sum.map(v => v / part.size) }));
}
const around = (out, inner) => out !== inner && out.low.every((v, k) => v <= inner.low[k] + .003) && out.high.every((v, k) => v >= inner.high[k] - .012);
// An eye as eye() in models/figure.js draws it: a lit almond of 32 points on a dark one, and
// a pupil of 12. Tattoos and charms glow too, but have no such dark almond behind them.
function eyesOf(parts) {
  return parts.filter(part => part.glow && part.size === 32).map(lit => ({
    lit, ink: parts.find(part => part.size === 32 && !part.glow && around(part, lit)),
    pupil: parts.find(part => part.size === 12 && !part.glow && Math.hypot(...part.middle.map((v, k) => v - lit.middle[k])) < .03)
  })).filter(eye => eye.ink && Math.abs(eye.lit.middle[0]) < .13);
}

// The shape of a look with the moves of its face added as morph targets.
export function faceShape(made, name) {
  return levels => {
    let bare;
    made.root.traverse(part => { if (part.isSkinnedMesh) bare = part; });
    const whole = made.dress ? made.dress(levels) : bare.geometry, { position, color, skinIndex, skinWeight } = whole.attributes;
    const bones = bare.skeleton.bones, head = bones.findIndex(bone => bone.name === "head"), scale = made.rig.scale;
    const joint = new Vector3().setFromMatrixPosition(new Matrix4().copy(bare.skeleton.boneInverses[head]).invert());
    const point = i => [(position.getX(i) - joint.x) / scale, (position.getY(i) - joint.y) / scale, (position.getZ(i) - joint.z) / scale];
    const held = i => { let sum = 0; for (let k = 0; k < 4; k++) if (skinIndex.array[i * 4 + k] === head) sum += skinWeight.getComponent(i, k); return sum; };
    const moves = MOVES.map(() => new Float32Array(position.count * 3)), [blink, gaze, jaw, brow, lip] = moves;
    const push = (move, i, x, y, z) => { move[i * 3] += x * scale, move[i * 3 + 1] += y * scale, move[i * 3 + 2] += z * scale; };
    const parts = partsOf(whole, point), eyes = eyesOf(parts), { mouth } = FACES[name];

    // Shut, an eye is a dark line along its lower lid; the lit part sinks in behind it.
    for (const { lit, ink, pupil } of eyes) {
      const line = ink.low[1] + (ink.high[1] - ink.low[1]) * .30, side = Math.sign(lit.middle[0]);
      for (const i of ink.all) push(blink, i, 0, (line - point(i)[1]) * .74, 0);
      for (const part of [lit, pupil]) for (const i of part?.all || []) push(blink, i, 0, (line - point(i)[1]) * .92, -.022);
      for (const i of pupil?.all || []) push(gaze, i, .013, 0, side * -.005);
    }
    const eye = eyes[0]?.lit.middle || [0, 0, 0];
    const line = x => mouth.y + mouth.bend * Math.min(1, x * x / mouth.half ** 2);
    const [cos, sin] = [Math.cos(mouth.open * RAD), Math.sin(mouth.open * RAD)];
    // The jaw turns about a hinge under the ears; a straight line is near enough to its arc.
    const hinge = [mouth.y + .03, .0], drop = (i, y, z, w) => { const v = y - hinge[0], d = z - hinge[1]; push(jaw, i, 0, (v * cos - d * sin - v) * w, (d * cos + v * sin - d) * w); };
    // Behind a jaw that is a part by itself the skull is plain skin: that becomes the throat.
    const paint = mouth.own ? color.clone() : color;
    for (const part of parts) {
      if (eyes.some(e => e.lit === part || e.ink === part || e.pupil === part)) continue;
      const { low, high, middle, size, all } = part, { x: r, y: g, z: b } = new Vector3().fromBufferAttribute(color, all[0]);
      const front = middle[2] > eye[2] - .06 && Math.abs(middle[0]) < mouth.half * 1.4 && low[1] < line(middle[0]) + .02 && high[1] > mouth.y - .08;
      const tooth = front && size < 60 && high[0] - low[0] < .10 && (r > g && g > b && g > r * .75 && b > r * .4 || color.getW(all[0]) < .9);
      if (tooth) {
        // A tooth is thick at its root, and goes with the jaw that is in.
        if (high[1] > line(middle[0]) + .03 || middle[1] <= (low[1] + high[1]) / 2) for (const i of all) { const [, y, z] = point(i); drop(i, y, z, 1); }
        else for (const i of all) push(lip, i, 0, .008, 0);
        continue;
      }
      const jawbone = mouth.own && high[0] - low[0] > .3 && high[1] < mouth.y + .03 && low[1] < mouth.y - .1;
      // A long nose hangs over the mouth, but stays out of it.
      const nose = high[1] > eye[1] - .06 && low[1] < eye[1] && high[2] > eye[2] + .06 && high[0] < .11 && low[0] > -.11;
      for (const i of all) {
        const [x, y, z] = point(i), own = held(i), u = Math.min(1, Math.abs(x) / mouth.half);
        if (own < .2) continue;
        if (jawbone) { drop(i, y, z, 1); continue; }
        if (mouth.own && size > 100 && y < mouth.y - .03 && z > .14 && Math.abs(x) < mouth.half * 1.1) paint.setXYZ(i, .035, .008, .006);
        if (z < 0 || size > 60 && high[1] > eye[1] + .3) continue;
        const under = line(x) - y, face = step(.02, .11, z) * own;
        if (!mouth.own && !nose && Math.abs(x) < .24) {
          // Right under the lips the corners stay where they are; the chin moves as one.
          drop(i, y, z, step(-.003, .004, under) * face * (1 - u * u * Math.exp(-Math.max(0, under) / .035)));
        }
        const above = -under;
        // Up go the corners of the mouth, or the lip over the tusks and the nose with it.
        if (mouth.bend > 0) push(lip, i, Math.sign(x) * .010 * step(.4, 1, u) * face, .020 * step(.35, 1, u) * Math.exp(-((above / .04) ** 2)) * face, 0);
        else push(lip, i, 0, .015 * step(-.002, .010, above) * (1 - step(.03, .075, above)) * (1 - step(.6, 1.3, Math.abs(x) / mouth.half)) * face, .004 * step(0, .01, above) * (1 - step(.03, .075, above)) * face);
        // The brows: parts lying over the eyes, down and together when it scowls.
        if (size < 100 && size > 12 && high[1] > eye[1] + .02 && low[1] > eye[1] - .012 && low[2] > -.02 && high[0] < .24 && low[0] > -.24) push(brow, i, -Math.sign(x) * .006, -.016 * (1 - .5 * step(.05, .16, Math.abs(x))), .004);
      }
    }
    const shape = new BufferGeometry();
    for (const key in whole.attributes) shape.setAttribute(key, whole.attributes[key]);
    shape.setAttribute("color", paint);
    shape.setIndex(whole.index);
    shape.morphAttributes.position = moves.map(move => new Float32BufferAttribute(move, 3));
    shape.morphTargetsRelative = true;
    shape.boundingBox = whole.boundingBox, shape.boundingSphere = whole.boundingSphere;
    shape.userData.eyes = eyes.length;
    return shape;
  };
}

// A bump of height 1 that begins at `from`, takes `rise` to go up, stays for `stay` and takes
// `fall` to come down.
const bump = (t, from, rise, stay, fall) => step(from, from + rise, t) * (1 - step(from + rise + stay, from + rise + stay + fall, t));
const wink = (t, from, length = .16) => bump(t, from, length * .4, length * .15, length * .6);
const sway = (t, every, late = 0) => Math.sin((t / every + late) * Math.PI * 2);
// What each does with itself, over and over: degrees for the head and chest, and how far the
// moves of the face go. Every part of it fits in `every` seconds, so there is no jump.
export const TEMPERS = {
  // Cannot keep still: it glances about, tilts its head and grins at what it thinks of.
  goblin: { every: 9, at(t) {
    const left = bump(t, .9, .16, 1.0, .18), right = bump(t, 2.5, .14, .7, .2), sly = bump(t, 4.6, .35, 2.0, .45), up = bump(t, 7.7, .15, .4, .25);
    return { head: [3 * sly - 7 * up + 1.2 * sway(t, 1.5), 17 * left - 19 * right + 5 * sly, 9 * sly - 5 * right], chest: [0, 4 * left - 4 * right, 0], ears: 16 * bump(t, 1.0, .07, .02, .12) + 14 * bump(t, 1.35, .07, .02, .12) - 10 * sly + 12 * up, tilt: 13 * bump(t, 6.2, .08, .02, .15),
      blink: Math.max(wink(t, .8), wink(t, 2.4), wink(t, 4.4), wink(t, 7.5), .28 * sly), gaze: left - right + .4 * sly, jaw: .45 * sly + .18 * sly * sway(t, .28) + .25 * up, brow: .9 * sly - .8 * up, lip: 1.0 * sly + .25 * left };
  } },
  // Stares, breathes hard, and now and then shows what its tusks are for.
  orc: { every: 10, at(t) {
    const look = bump(t, 1.2, .7, 1.2, .8), snarl = bump(t, 5.0, .28, 1.5, .5), huff = bump(t, 7.9, .2, .1, .5);
    return { head: [2 * sway(t, 2.5) - 6 * snarl + 6 * huff, 16 * look - 6 * snarl + 2.5 * snarl * sway(t, .19), -3 * look + 5 * snarl], chest: [1.5 * sway(t, 2.5, .1) - 3 * snarl, 3 * look, 0],
      blink: Math.max(wink(t, 1.1, .22), wink(t, 4.2, .24), wink(t, 8.7, .22), .08 * snarl), gaze: .9 * look - .3 * snarl, jaw: .10 + .06 * sway(t, 2.5) + .85 * snarl + .1 * snarl * sway(t, .15) + .25 * huff, brow: .15 + .35 * snarl - .35 * look, lip: snarl + .5 * huff };
  } },
  // Half elsewhere: it sways and mutters, and what is painted or bound on it glows in time.
  shaman: { every: 10, at(t) {
    const chant = bump(t, 2.6, .7, 3.4, .8), back = bump(t, 7.6, .5, .6, .6);
    return { head: [4 * sway(t, 5) - 8 * chant + 3 * chant * sway(t, .5) + 5 * back, 9 * sway(t, 10, .1) - 10 * back, 6 * sway(t, 5, .25)], chest: [0, 0, 2 * sway(t, 5, .2)], ears: 6 * sway(t, 5, .4) + 6 * chant, tilt: 0,
      blink: Math.max(wink(t, 1.6, .3), .94 * chant, wink(t, 7.4, .26), wink(t, 9.0, .22)), gaze: .5 * sway(t, 10, .1) * (1 - chant) - .7 * back, jaw: chant * (.40 + .34 * sway(t, .5) + .16 * sway(t, 10 / 31)), brow: -.6 * chant + .7 * back, lip: .3 * chant,
      glow: .85 + .45 * sway(t, 2.5) + 1.1 * chant * (.7 + .3 * sway(t, .5)) };
  } },
  // Slow: it breathes through its mouth, one eye shuts after the other, and it roars.
  troll: { every: 12, at(t) {
    const left = bump(t, 1.0, 1.1, 1.0, 1.2), roar = bump(t, 6.4, .5, 1.3, .8), sniff = bump(t, 9.6, .15, .06, .16) + bump(t, 10.05, .15, .06, .2);
    return { head: [2.5 * sway(t, 4) + 3 * roar - 4 * sniff, -15 * left + 3 * roar * sway(t, .24), 6 * left - 3 * roar], chest: [2 * sway(t, 4, .1) - 3 * roar, -3 * left, 0], ears: 0, tilt: 0,
      blink: Math.max(wink(t, .8, .34), wink(t, 5.4, .4), wink(t, 9.1, .34), 0), gaze: -.9 * left, jaw: .12 + .08 * sway(t, 4) + .95 * roar, brow: -.5 * roar - .6 * left - .3 * sniff, lip: .8 * roar + .9 * sniff };
  } }
};

const turn = (bone, [x, y, z]) => { bone.rotation.x += x * RAD, bone.rotation.y += y * RAD, bone.rotation.z += z * RAD; };
// A portrait of a made creature (its root, clips and the rest, as models/creatures.js gives them).
export class Face {
  constructor(made, name) {
    this.root = made.root, this.name = name, this.scale = made.rig.scale, this.shapeOf = faceShape(made, name);
    this.root.traverse(part => { if (part.isSkinnedMesh) this.mesh = part; });
    this.mesh.frustumCulled = false;
    const bone = part => this.mesh.skeleton.bones.find(b => b.name === part);
    this.head = bone("head"), this.chest = bone("chest"), this.ears = [bone("earL"), bone("earR")];
    this.turned = [this.head, this.chest, ...this.ears].filter(Boolean).map(b => [b, b.quaternion.clone()]);
    this.mixer = new AnimationMixer(this.root);
    const idle = made.clips.find(clip => clip.name.endsWith("Idle"));
    this.length = idle.duration;
    this.mixer.clipAction(idle).play();
    this.pose(null);
    this.middle = this.head.localToWorld(new Vector3(...FACES[name].at).multiplyScalar(this.scale));
    this.rest = this.middle.clone(), this.from = new Vector3().setFromMatrixPosition(this.head.matrixWorld), this.now = new Vector3();
    this.half = FACES[name].half * this.scale;
  }
  wear(levels) {
    this.mesh.geometry = this.shapeOf(levels);
    this.mesh.updateMorphTargets();
    return this.mesh.geometry;
  }
  // As it is `t` seconds into its temper; null is at rest. Gives how brightly it glows.
  pose(t) {
    // The idle breath is fitted into the temper a whole number of times.
    const { every, at } = TEMPERS[this.name], breaths = Math.max(1, Math.round(every / this.length)), now = t === null ? 0 : t % every;
    // Back to how the clip left them: the mixer only writes what has changed since.
    for (const [bone, was] of this.turned) bone.quaternion.copy(was);
    this.mixer.setTime(now / every * breaths % 1 * this.length);
    for (const [bone, was] of this.turned) was.copy(bone.quaternion);
    const does = t === null ? null : at(now);
    if (does) {
      turn(this.head, does.head), turn(this.chest, does.chest);
      this.ears.forEach((ear, i) => ear && does.ears !== undefined && turn(ear, [0, 0, (i ? -1 : 1) * (does.ears + (i ? 0 : does.tilt))]));
      const { morphTargetInfluences: influences } = this.mesh;
      MOVES.forEach((move, i) => { if (influences) influences[i] = does[move]; });
    }
    this.root.updateMatrixWorld(true);
    // The picture goes along with most of what the body does, and none of what the head does.
    if (this.rest) this.middle.copy(this.rest).addScaledVector(this.now.setFromMatrixPosition(this.head.matrixWorld).sub(this.from), .8);
    return does?.glow ?? 1;
  }
}
