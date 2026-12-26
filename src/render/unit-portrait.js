// Pictures of the units for the HUD, drawn without WebGL: during a match the arena's
// context lives in a worker, and the pictures must follow what the player trains.
import { AnimationMixer, Matrix4, Vector3 } from "../vendor/three/three.module.js";
import { clips, spec } from "../models/models.js";
import { MATTE, METAL, GLOW } from "../models/kit.js";
import { creatureModel, unitLook } from "./looks.js";

const SIZE = 112, SAMPLES = 2;
const SUN = new Vector3(-.5, .75, .65).normalize(), SHINE = new Vector3(-.25, .5, .85).normalize();
const is = (alpha, surface) => Math.abs(alpha - surface) < .1;

// A painted unit's picture in linear colours, at half its size: about what a portrait shows of it.
const paints = new WeakMap();
function paintOf({ image }) {
  let paint = paints.get(image);
  if (!paint) {
    let { data, width, height } = image;
    if (!data) {
      const canvas = document.createElement("canvas"), context = canvas.getContext("2d", { willReadFrequently: true });
      canvas.width = width /= 2, canvas.height = height /= 2;
      context.drawImage(image, 0, 0, width, height);
      data = context.getImageData(0, 0, width, height).data;
    }
    paints.set(image, paint = { width, height, data: Float32Array.from(data, v => (v / 255) ** 2.2) });
  }
  return paint;
}

// `mesh` as it stands, seen a little from above, as `size` by `size` RGBA pixels.
export function drawMesh(mesh, size = SIZE, yaw = -.45, pitch = .16) {
  const { position, normal, color, skinIndex, skinWeight, uv } = mesh.geometry.attributes, paint = mesh.material.map && paintOf(mesh.material.map), count = position.count, index = mesh.geometry.index;
  const view = new Matrix4().makeRotationX(pitch).multiply(new Matrix4().makeRotationY(yaw));
  const bones = mesh.skeleton.bones.map((bone, i) => new Matrix4().multiplyMatrices(bone.matrixWorld, mesh.skeleton.boneInverses[i]).premultiply(view));
  const points = new Float32Array(count * 3), lit = new Float32Array(count * 3), glint = new Float32Array(count), p = new Vector3(), n = new Vector3(), bone = new Matrix4();
  let left = Infinity, right = -Infinity, low = Infinity, high = -Infinity;
  for (let i = 0; i < count; i++) {
    const surface = color.getW(i);
    bone.elements.fill(0);
    for (let k = 0; k < 4; k++) {
      const weight = skinWeight.getComponent(i, k), from = bones[skinIndex.getComponent(i, k)].elements;
      if (weight) for (let e = 0; e < 16; e++) bone.elements[e] += from[e] * weight;
    }
    p.fromBufferAttribute(position, i).applyMatrix4(bone).toArray(points, i * 3);
    left = Math.min(left, p.x), right = Math.max(right, p.x), low = Math.min(low, p.y), high = Math.max(high, p.y);
    n.fromBufferAttribute(normal, i).transformDirection(bone);
    const light = is(surface, GLOW) ? 1.7 : .62 + .22 * n.y + .95 * Math.max(0, n.dot(SUN));
    glint[i] = surface < MATTE - .1 && !is(surface, GLOW) ? Math.max(0, n.dot(SHINE)) ** 12 * (is(surface, METAL) ? .5 : .25) : 0;
    lit[i * 3] = color.getX(i) * light, lit[i * 3 + 1] = color.getY(i) * light, lit[i * 3 + 2] = color.getZ(i) * light;
  }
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
      const shine = a * glint[A / 3] + b * glint[B / 3] + c * glint[C / 3];
      let texel = -1;
      if (paint) {
        const u = a * uv.getX(A / 3) + b * uv.getX(B / 3) + c * uv.getX(C / 3), v = a * uv.getY(A / 3) + b * uv.getY(B / 3) + c * uv.getY(C / 3);
        texel = 4 * (Math.min(paint.height - 1, Math.floor(v * paint.height)) * paint.width + Math.min(paint.width - 1, Math.floor(u * paint.width)));
      }
      for (let k = 0; k < 3; k++) shade[at * 3 + k] = (a * lit[A + k] + b * lit[B + k] + c * lit[C + k]) * (paint ? paint.data[texel + k] : 1) + shine;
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
