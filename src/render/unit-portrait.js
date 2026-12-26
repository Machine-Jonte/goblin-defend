// Pictures of the units for the HUD, drawn without WebGL: during a match the arena's
// context lives in a worker, and the pictures must follow what the player trains.
import { AnimationMixer, Matrix4, Vector3 } from "../vendor/three/three.module.js";
import { clips, loaded, make, spec } from "../models/models.js";
import { MATTE, METAL, GLOW } from "../models/kit.js";
import { readLook } from "../rules/training.js";
import { creatureModel, unitLook } from "./looks.js";
import { Face, FACES } from "./face-rig.js";

const SIZE = 112, SAMPLES = 2;
const SUN = new Vector3(-.5, .75, .65).normalize(), SHINE = new Vector3(-.25, .5, .85).normalize();
const is = (alpha, surface) => Math.abs(alpha - surface) < .1;

// `mesh` as it stands, seen a little from above, as `size` by `size` RGBA pixels: all of it,
// or what is within `half` of the point `middle`.
export function drawMesh(mesh, size = SIZE, yaw = -.45, pitch = .16, { middle, half } = {}) {
  const { position, normal, color, skinIndex } = mesh.geometry.attributes, count = position.count, index = mesh.geometry.index;
  const view = new Matrix4().makeRotationX(pitch).multiply(new Matrix4().makeRotationY(yaw));
  const bones = mesh.skeleton.bones.map((bone, i) => new Matrix4().multiplyMatrices(bone.matrixWorld, mesh.skeleton.boneInverses[i]).premultiply(view));
  const points = new Float32Array(count * 3), lit = new Float32Array(count * 3), p = new Vector3(), n = new Vector3();
  let left = Infinity, right = -Infinity, low = Infinity, high = -Infinity;
  for (let i = 0; i < count; i++) {
    const bone = bones[skinIndex.getX(i)], surface = color.getW(i);
    p.fromBufferAttribute(position, i).applyMatrix4(bone).toArray(points, i * 3);
    left = Math.min(left, p.x), right = Math.max(right, p.x), low = Math.min(low, p.y), high = Math.max(high, p.y);
    n.fromBufferAttribute(normal, i).transformDirection(bone);
    const light = is(surface, GLOW) ? 1.7 : .62 + .22 * n.y + .95 * Math.max(0, n.dot(SUN));
    const shine = surface < MATTE - .1 && !is(surface, GLOW) ? Math.max(0, n.dot(SHINE)) ** 12 * (is(surface, METAL) ? .5 : .25) : 0;
    lit[i * 3] = color.getX(i) * light + shine, lit[i * 3 + 1] = color.getY(i) * light + shine, lit[i * 3 + 2] = color.getZ(i) * light + shine;
  }
  if (middle) p.copy(middle).applyMatrix4(view), left = p.x - half * .95, right = p.x + half * .95, low = p.y - half * .95, high = p.y + half * .95;
  const wide = size * SAMPLES, scale = wide * .95 / Math.max(right - left, high - low);
  const x0 = wide / 2 - (left + right) / 2 * scale, y0 = wide / 2 + (low + high) / 2 * scale;
  const depth = new Float32Array(wide * wide).fill(-Infinity), shade = new Float32Array(wide * wide * 3);
  for (let i = 0, corners = index ? index.count : count; i < corners; i += 3) {
    const [A, B, C] = [i, i + 1, i + 2].map(corner => 3 * (index ? index.getX(corner) : corner));
    const ax = points[A] * scale + x0, ay = y0 - points[A + 1] * scale, bx = points[B] * scale + x0, by = y0 - points[B + 1] * scale, cx = points[C] * scale + x0, cy = y0 - points[C + 1] * scale;
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (area >= 0) continue;
    const y1 = Math.min(wide - 1, Math.floor(Math.max(ay, by, cy))), x1 = Math.min(wide - 1, Math.floor(Math.max(ax, bx, cx)));
    for (let y = Math.max(0, Math.ceil(Math.min(ay, by, cy) - .5)); y <= y1; y++) for (let x = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - .5)); x <= x1; x++) {
      const px = x + .5, py = y + .5;
      const a = ((bx - px) * (cy - py) - (by - py) * (cx - px)) / area, b = ((cx - px) * (ay - py) - (cy - py) * (ax - px)) / area, c = 1 - a - b;
      if (a < 0 || b < 0 || c < 0) continue;
      const z = a * points[A + 2] + b * points[B + 2] + c * points[C + 2], at = y * wide + x;
      if (z <= depth[at]) continue;
      depth[at] = z;
      for (let k = 0; k < 3; k++) shade[at * 3 + k] = a * lit[A + k] + b * lit[B + k] + c * lit[C + k];
    }
  }
  const pixels = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const sum = [0, 0, 0];
    let covered = 0;
    for (let j = 0; j < SAMPLES; j++) for (let i = 0; i < SAMPLES; i++) {
      const at = (y * SAMPLES + j) * wide + x * SAMPLES + i;
      if (depth[at] === -Infinity) continue;
      covered++;
      for (let k = 0; k < 3; k++) sum[k] += shade[at * 3 + k];
    }
    if (!covered) continue;
    const to = (y * size + x) * 4;
    for (let k = 0; k < 3; k++) pixels[to + k] = 255 * Math.min(1, sum[k] / covered) ** (1 / 2.2);
    pixels[to + 3] = 255 * covered / SAMPLES ** 2;
  }
  return pixels;
}

// A unit of a look, in the middle of a step.
export function drawUnit(key, look, size) {
  const { model } = unitLook(key), object = creatureModel(key, look), walk = clips(model).find(clip => clip.name === spec(model).walk);
  const mixer = new AnimationMixer(object);
  mixer.clipAction(walk).play(), mixer.update(.3);
  object.updateMatrixWorld(true);
  let mesh;
  object.traverse(part => { if (part.isSkinnedMesh) mesh = part; });
  return drawMesh(mesh, size);
}

const pictures = new Map();
// The picture as a URL; each look is drawn once.
export function unitPicture(key, look = 0) {
  const name = key + "." + look;
  if (!pictures.has(name)) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = SIZE;
    canvas.getContext("2d").putImageData(new ImageData(drawUnit(key, look, SIZE), SIZE), 0, 0);
    pictures.set(name, canvas.toDataURL());
  }
  return pictures.get(name);
}

const faces = new Map(), stills = new Map();
// The face alone, as it is at rest: what the live portraits (face-thread.js) begin with, and
// all there is where they cannot be drawn. A canvas, drawn once for each look.
export function drawFace(key, look, size) {
  const { model } = unitLook(key);
  if (!faces.has(key)) faces.set(key, new Face({ ...loaded.get(model), root: make(model) }, key));
  const face = faces.get(key), { yaw, pitch } = FACES[key];
  face.mesh.geometry = loaded.get(model).dress(readLook(key, look));
  return drawMesh(face.mesh, size, -yaw, pitch, face);
}
export function facePicture(key, look = 0) {
  const name = key + "." + look;
  if (!stills.has(name)) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = SIZE;
    canvas.getContext("2d").putImageData(new ImageData(drawFace(key, look, SIZE), SIZE), 0, 0);
    stills.set(name, canvas);
  }
  return stills.get(name);
}
