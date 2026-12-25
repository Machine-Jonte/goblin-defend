// The goblin of the game and the one from Blender, both in the game's own World:
// its renderer, tone mapping, lights, ground and camera.
import "../../src/rules/catalog.js";
import { World } from "../../src/render/world.js";
import { loadAll, clips, loaded } from "../../src/models/models.js";
import { creatureModel, unitLook } from "../../src/render/looks.js";
import { GLTFLoader } from "../../src/vendor/three/addons/loaders/GLTFLoader.js";
import { clone } from "../../src/vendor/three/addons/utils/SkeletonUtils.js";
import { AnimationMixer, Vector3, PerspectiveCamera, Mesh, PlaneGeometry, MeshBasicMaterial, DataTexture, RGBAFormat, LinearFilter } from "../../src/vendor/three/three.module.js";

const world = new World(document.getElementById("c"));
const SCALE = unitLook("goblin").scale;
const fade = new Uint8Array(32 * 32 * 4);
for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
  const f = Math.max(0, 1 - Math.hypot((x - 15.5) / 15, (y - 15.5) / 15));
  fade.set([255, 255, 255, 255 * f * f * (3 - 2 * f)], (y * 32 + x) * 4);
}
const print = new DataTexture(fade, 32, 32, RGBAFormat);
print.magFilter = print.minFilter = LinearFilter; print.needsUpdate = true;
const shadeMat = new MeshBasicMaterial({ color: 0x152211, map: print, transparent: true, opacity: .32, depthWrite: false });
let actors = [], made;

window.ready = (async () => {
  await loadAll();
  world.dress(0x3b82f6);
  try {
    const gltf = await new GLTFLoader().loadAsync("/goblin.glb");
    made = { root: gltf.scene, clips: gltf.animations };
  } catch (e) { console.warn("no goblin.glb", e.message); }
  return Object.keys(made || {}).length;
})();
function info(root) {
  let tris = 0, verts = 0, meshes = 0, bones = 0;
  root.traverse(o => { if (o.isBone) bones++; if (o.isMesh) { meshes++; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; verts += g.attributes.position.count; } });
  return { tris, verts, meshes, bones };
}
window.numbers = () => ({ now: info(creatureModel("goblin", 0)), blender: made && info(made.root), clip: made?.clips.map(c => [c.name, c.duration, c.tracks.length]), current: clips("gd2-goblin").map(c => [c.name, c.duration]) });
// list: [kind, x, z, turn in degrees, phase]
window.place = (list, clip = "Walk") => {
  for (const a of actors) world.scene.remove(a.obj, a.shade);
  actors = list.map(([kind, x, z, turn = 0, phase = 0]) => {
    const now = kind === "now", obj = now ? creatureModel("goblin", 0) : clone(made.root);
    obj.scale.setScalar(SCALE); obj.position.set(x, .07, z); obj.rotation.y = turn * Math.PI / 180;
    obj.traverse(m => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; } });
    const shade = new Mesh(new PlaneGeometry(.9, .65).rotateX(-Math.PI / 2), shadeMat);
    shade.position.set(x, .085, z);
    world.lightPortalMaterials(obj);
    const mixer = new AnimationMixer(obj), all = now ? clips("gd2-goblin") : made.clips, c = all.find(c => c.name === clip) || all[0];
    mixer.clipAction(c).play();
    world.scene.add(obj, shade);
    return { obj, shade, mixer, phase, length: c.duration };
  });
};
// o.phase is where in the step they are, 0-1. Without o.eye it is the game's camera.
window.snap = async (name, o = {}) => {
  const w = o.w || 390, h = o.h || 844, ratio = o.ratio || 2, r = world.renderer;
  world.w = w; world.h = h; world.frame = { top: 60, bottom: 150 };
  r.setPixelRatio(ratio); r.setSize(w, h, false); world.fit();
  let camera = world.camera;
  if (o.eye) { camera = new PerspectiveCamera(o.fov || 24, w / h, .05, 200); camera.position.set(...o.eye); camera.lookAt(new Vector3(...o.at)); }
  if (o.crop) { const p = new Vector3(...o.crop.at).project(world.camera), full = [w, h], cx = (p.x + 1) / 2 * w, cy = (1 - p.y) / 2 * h, s = o.crop.size; r.setSize(s[0], s[1], false); const v = world.camera.view; world.camera.setViewOffset(full[0], full[1], v.offsetX + cx - s[0] / 2, v.offsetY + cy - s[1] / 2, s[0], s[1]); }
  for (const a of actors) a.mixer.setTime((((o.phase || 0) + a.phase) % 1) * a.length);
  world.sun.shadow.needsUpdate = true;
  r.info.reset?.();
  r.render(world.scene, camera);
  const blob = await new Promise(done => r.domElement.toBlob(done));
  await fetch("/" + name, { method: "POST", body: blob });
  return [r.domElement.width, r.domElement.height];
};
