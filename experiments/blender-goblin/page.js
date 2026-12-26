// The goblin of the game and the one from Blender, both in the game's own World:
// its renderer, tone mapping, lights, ground and camera.
import "../../src/rules/catalog.js";
import { World } from "../../src/render/world.js";
import { loadAll, clips, loaded } from "../../src/models/models.js";
import { unitMaterial } from "../../src/models/kit.js";
import { creatureModel, unitLook } from "../../src/render/looks.js";
import { GLTFLoader } from "../../src/vendor/three/addons/loaders/GLTFLoader.js";
import { clone } from "../../src/vendor/three/addons/utils/SkeletonUtils.js";
import { BackSide, MeshToonMaterial, SkinnedMesh, AnimationMixer, Vector3, PerspectiveCamera, Mesh, PlaneGeometry, MeshBasicMaterial, DataTexture, RGBAFormat, LinearFilter } from "../../src/vendor/three/three.module.js";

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
let actors = [], made, toon, reforged, lowpoly;
const UNITS = ["orc", "troll", "shaman"];

// The rim light and the shade floor every unit of the game gets (src/models/unit-shader.js).
function gameShade(material) {
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", `
      vec3 unitUp = viewMatrix[1].xyz;
      float unitRim = 1.0 - saturate(dot(normal, normalize(vViewPosition)));
      unitRim *= unitRim * unitRim;
      outgoingLight += (diffuseColor.rgb * .75 + .05) * vec3(1.0, .96, .86) * unitRim * (.35 + .65 * saturate(dot(normal, unitUp) + .5));
      outgoingLight += diffuseColor.rgb * vec3(.10, .11, .14);
      #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => "blender-unit";
}
// Two flat tones with a hard edge, from the game's own sun; its colour warms the lit one.
const sunDir = { value: world.sun.position.clone().sub(world.sun.target.position).normalize() }, ink = { value: 1.7 }, tall = { value: 844 };
window.look = { ink, sunDir };
function cel(material) {
  const m = new MeshToonMaterial({ vertexColors: true });
  m.onBeforeCompile = shader => {
    shader.uniforms.sunDir = sunDir;
    shader.fragmentShader = "uniform vec3 sunDir;\n" + shader.fragmentShader.replace("#include <opaque_fragment>", `
      vec3 celSun = normalize((viewMatrix * vec4(sunDir, 0.0)).xyz), celUp = viewMatrix[1].xyz;
      float celLit = dot(normal, celSun), celSoft = max(fwidth(celLit), .012);
      float celDay = smoothstep(-celSoft, celSoft, celLit - .12);
      float celRim = smoothstep(.70, .74, 1.0 - saturate(dot(normal, normalize(vViewPosition)))) * celDay * step(.99, vColor.a);
      vec3 celDark = diffuseColor.rgb * vec3(.50, .50, .72);
      outgoingLight = mix(celDark, diffuseColor.rgb * vec3(1.0, .985, .94), celDay) * .90 + diffuseColor.rgb * celRim * .22;
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => "cel";
  return m;
}
// The ink line: the same mesh a little fatter, inside out. Never thinner than a set number of screen pixels.
function inked() {
  const m = new MeshToonMaterial({ vertexColors: true, side: BackSide });
  m.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { ink, tall });
    shader.vertexShader = "uniform float ink, tall;\n" + shader.vertexShader.replace("#include <project_vertex>", `
      vec4 inkAt = modelViewMatrix * vec4(transformed, 1.0);
      float inkPixel = 2.0 * -inkAt.z / (projectionMatrix[1][1] * tall) / length(modelMatrix[0].xyz);
      transformed += normalize(objectNormal) * clamp(inkPixel * ink, .0075, .024) * color.a;
      #include <project_vertex>`);
    shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", `
      if (vColor.a < .1) discard;
      outgoingLight = diffuseColor.rgb * .10 + vec3(.012, .010, .016);
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => "ink";
  return m;
}
window.ready = (async () => {
  await loadAll();
  world.dress(0x3b82f6);
  try {
    const gltf = await new GLTFLoader().loadAsync("/goblin.glb");
    made = { root: gltf.scene, clips: gltf.animations };
    made.root.traverse(o => o.isMesh && gameShade(o.material));
  } catch (e) { console.warn("no goblin.glb", e.message); }
  try {
    const gltf = await new GLTFLoader().loadAsync("/reforged.glb");
    reforged = { root: gltf.scene, clips: gltf.animations };
    reforged.root.traverse(o => o.isMesh && gameShade(o.material));
  } catch (e) { console.warn("no reforged.glb", e.message); }
  try {                                  // the same material as every unit of the game
    const gltf = await new GLTFLoader().loadAsync("/lowpoly.glb");
    lowpoly = { root: gltf.scene, clips: gltf.animations };
    lowpoly.root.traverse(o => { if (o.isMesh) o.material = unitMaterial(); });
  } catch (e) { console.warn("no lowpoly.glb", e.message); }
  const t = await new GLTFLoader().loadAsync("/toon.glb");
  toon = { root: t.scene, clips: t.animations };
  t.scene.traverse(o => { if (o.isSkinnedMesh) o.material = cel(o.material); });
  const body = t.scene.getObjectByProperty("isSkinnedMesh", true);
  const line = new SkinnedMesh(body.geometry, inked());
  line.name = "ink"; line.bind(body.skeleton, body.bindMatrix);
  body.parent.add(line);
  return Object.keys(made || {}).length;
})();
function info(root) {
  let tris = 0, verts = 0, meshes = 0, bones = 0;
  root.traverse(o => { if (o.isBone) bones++; if (o.isMesh) { meshes++; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; verts += g.attributes.position.count; } });
  return { tris, verts, meshes, bones };
}
window.numbers = () => ({ now: info(creatureModel("goblin", 0)), blender: made && info(made.root), lowpoly: lowpoly && info(lowpoly.root), toon: info(toon.root), reforged: reforged && info(reforged.root), reforgedClips: reforged?.clips.map(c => [c.name, c.duration]), units: UNITS.map(k => [k, info(creatureModel(k, 0))]), toonClips: toon.clips.map(c => [c.name, c.duration, c.tracks.length]), clip: made?.clips.map(c => [c.name, c.duration, c.tracks.length]), current: clips("gd2-goblin").map(c => [c.name, c.duration]) });
// list: [kind, x, z, turn in degrees, phase]
window.place = (list, clip = "Walk") => {
  for (const a of actors) world.scene.remove(a.obj, a.shade);
  actors = list.map(([kind, x, z, turn = 0, phase = 0]) => {
    const unit = kind === "now" ? "goblin" : UNITS.includes(kind) && kind, from = kind === "toon" ? toon : kind === "lowpoly" ? lowpoly : kind === "reforged" ? reforged : made, obj = unit ? creatureModel(unit, 0) : clone(from.root);
    obj.scale.setScalar(unit ? unitLook(unit).scale : SCALE); obj.position.set(x, .07, z); obj.rotation.y = turn * Math.PI / 180;
    obj.traverse(m => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; } });
    const shade = new Mesh(new PlaneGeometry(.9, .65).rotateX(-Math.PI / 2), shadeMat);
    shade.position.set(x, .085, z);
    if (kind !== "toon") world.lightPortalMaterials(obj);
    const mixer = new AnimationMixer(obj), all = unit ? clips("gd2-" + unit) : from.clips, c = all.find(c => c.name === clip) || all[0];
    mixer.clipAction(c).play();
    world.scene.add(obj, shade);
    return { obj, shade, mixer, phase, length: c.duration };
  });
};
// o.phase is where in the step they are, 0-1. Without o.eye it is the game's camera.
const post = async (name, c) => fetch("/" + name, { method: "POST", body: await new Promise(done => c.toBlob(done)) });
// labels: [text, middle x, y, size]
function write(g, labels = []) {
  g.textAlign = "center"; g.textBaseline = "middle";
  for (const [text, x, y, size] of labels) {
    g.font = `600 ${size}px -apple-system, Helvetica, sans-serif`;
    const w = g.measureText(text).width + size * 1.1;
    g.fillStyle = "rgba(20,24,16,.78)"; g.beginPath(); g.roundRect(x - w / 2, y - size * .85, w, size * 1.7, size * .5); g.fill();
    g.fillStyle = "#fff"; g.fillText(text, x, y + size * .04);
  }
}
// Several pictures under each other.
window.stack = async (name, list) => {
  const c = document.createElement("canvas");
  c.width = Math.max(...list.map(k => k.width)); c.height = list.reduce((n, k) => n + k.height + 8, -8);
  let y = 0;
  for (const k of list) { c.getContext("2d").drawImage(k, 0, y); y += k.height + 8; }
  await post(name, c);
};
window.move = f => { for (const a of actors) { f(a.obj); a.shade.position.x = a.obj.position.x; a.shade.position.z = a.obj.position.z; } };
window.snap = async (name, o = {}) => {
  const w = o.w || 390, h = o.h || 844, ratio = o.ratio || 2, r = world.renderer;
  world.w = w; world.h = h; world.frame = { top: 60, bottom: 150 };
  tall.value = (o.crop ? o.crop.size[1] : h) * ratio;
  r.setPixelRatio(ratio); r.setSize(w, h, false); world.fit();
  let camera = world.camera;
  if (o.eye) { camera = new PerspectiveCamera(o.fov || 24, w / h, .05, 200); camera.position.set(...o.eye); camera.lookAt(new Vector3(...o.at)); }
  if (o.crop) { const p = new Vector3(...o.crop.at).project(world.camera), full = [w, h], cx = (p.x + 1) / 2 * w, cy = (1 - p.y) / 2 * h, s = o.crop.size; r.setSize(s[0], s[1], false); const v = world.camera.view; world.camera.setViewOffset(full[0], full[1], v.offsetX + cx - s[0] / 2, v.offsetY + cy - s[1] / 2, s[0], s[1]); }
  for (const a of actors) o.time !== undefined ? a.mixer.setTime((o.time + a.phase * a.length) % a.length) : a.mixer.setTime((((o.phase || 0) + a.phase) % 1) * a.length);
  world.sun.shadow.needsUpdate = true;
  r.info.reset?.();
  r.render(world.scene, camera);
  const c = document.createElement("canvas"), [W, H] = o.size || [r.domElement.width, r.domElement.height];
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  g.imageSmoothingEnabled = !o.pixels; g.imageSmoothingQuality = "high";
  g.drawImage(r.domElement, 0, 0, W, H);
  write(g, o.labels);
  if (!name) return c;
  await post(name, c);
  return [W, H];
};
