// The portraits' side of the drawing worker, started once more for the live faces in the HUD.
// It draws only when the page asks for a picture: every face that is in sight goes side by
// side on one small canvas, and the page cuts them apart (face-thread.js).
import { Color, DirectionalLight, HemisphereLight, MeshStandardMaterial, NeutralToneMapping, PerspectiveCamera, Scene, WebGLRenderer } from "../vendor/three/three.module.js";
import { CREATURES } from "../models/creatures.js";
import { shadeUnits } from "../models/unit-shader.js";
import { readLook } from "../rules/training.js";
import { Face, FACES } from "./face-rig.js";

const SHAPES = 12, FOV = 24;
const RIMS = { goblin: 0xffc27a, orc: 0xff9a66, shaman: 0x8fd0ff, troll: 0xbfe6a0 };
let renderer, camera, canvas;
const stages = new Map(), shapes = new Map();

// A creature with its own light and its own glow, built when it is first seen.
function stage(name) {
  let on = stages.get(name);
  if (on) return on;
  const face = new Face(CREATURES[name](), name), scene = new Scene(), glow = { value: 1 };
  const material = face.mesh.material = new MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: 0 });
  material.userData.unit = true;
  shadeUnits(material);
  const shade = material.onBeforeCompile;
  material.onBeforeCompile = (shader, by) => {
    shade(shader, by);
    shader.uniforms.faceGlow = glow;
    shader.fragmentShader = "uniform float faceGlow;\n" + shader.fragmentShader.replace("unitGlow * 1.1", "unitGlow * 1.1 * faceGlow");
  };
  material.customProgramCacheKey = () => "face-v1";
  face.mesh.castShadow = face.mesh.receiveShadow = false;
  // Warm from above on the side it looks to, cool from the ground, and a rim from behind.
  const side = Math.sign(FACES[name].yaw), light = (color, power, x, y, z) => { const sun = new DirectionalLight(color, power); sun.position.set(x, y, z); scene.add(sun); };
  scene.add(face.root, new HemisphereLight(0xdfe8ff, 0x5a4334, 1.25));
  light(0xffe9c8, 2.7, side * -.5, .8, .9), light(RIMS[name], 2.4, side * 1.1, .55, -.8), light(RIMS[name], .9, side * -1, .2, -.6);
  stages.set(name, on = { face, scene, glow });
  return on;
}
function shapeOf(face, name, look) {
  const key = name + "." + look;
  let shape = shapes.get(key);
  shape ? (face.mesh.geometry = shape, face.mesh.updateMorphTargets()) : shape = face.wear(readLook(name, look));
  shapes.delete(key), shapes.set(key, shape);
  if (shapes.size > SHAPES) { const [oldest, old] = shapes.entries().next().value; shapes.delete(oldest), old.dispose(); }
}
function start({ quality }) {
  canvas = new OffscreenCanvas(64, 64);
  canvas.addEventListener("webglcontextlost", () => self.postMessage({ faces: "error", error: "context lost" }));
  renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: quality === "high" ? "default" : "low-power" });
  renderer.toneMapping = NeutralToneMapping, renderer.toneMappingExposure = 1.15;
  renderer.autoClear = false;
  renderer.setClearColor(new Color(0), 0);
  camera = new PerspectiveCamera(FOV, 1, .1, 20);
}
// `list`: [creature, look, size in pixels] for each face, `t` the time in seconds.
function draw(list, t) {
  const from = performance.now(), width = list.reduce((sum, [, , size]) => sum + size, 0), height = Math.max(...list.map(([, , size]) => size));
  // The canvas only grows: a new size would throw its buffers away.
  if (width > canvas.width || height > canvas.height) renderer.setSize(Math.max(width, canvas.width), Math.max(height, canvas.height), false);
  renderer.setScissorTest(false), renderer.clear(), renderer.setScissorTest(true);
  let x = 0, triangles = 0;
  for (const [name, look, size] of list) {
    const { face, scene, glow } = stage(name), { yaw, pitch } = FACES[name];
    shapeOf(face, name, look);
    glow.value = face.pose(t);
    const away = face.half / Math.tan(FOV / 2 * Math.PI / 180);
    camera.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(away).add(face.middle);
    camera.near = away * .4, camera.far = away * 2.5, camera.updateProjectionMatrix();
    camera.lookAt(face.middle);
    renderer.setViewport(x, 0, size, size), renderer.setScissor(x, 0, size, size);
    renderer.render(scene, camera);
    triangles += renderer.info.render.triangles;
    x += size;
  }
  const picture = canvas.transferToImageBitmap();
  self.postMessage({ faces: "drawn", picture, tall: picture.height, ms: performance.now() - from, triangles }, [picture]);
}
export function faceMessage(data) {
  try {
    if (data.faces === "start") start(data);
    if (data.faces === "draw") draw(data.list, data.t);
  } catch (error) { self.postMessage({ faces: "error", error: error.stack || String(error) }); }
}
