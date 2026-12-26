// The units as the game shows them: its World, lights, ground, camera, gear and clips.
import "../../../src/rules/catalog.js";
import { World } from "../../../src/render/world.js";
import { loadAll, clips } from "../../../src/models/models.js";
import { creatureModel, unitLook, lookScale } from "../../../src/render/looks.js";
import { unitPicture } from "../../../src/render/unit-portrait.js";
import { lookOf, TRAINING } from "../../../src/rules/training.js";
import { AnimationMixer, Vector3, PerspectiveCamera } from "../../../src/vendor/three/three.module.js";

const world = new World(document.getElementById("c"));
let actors = [];
window.ready = loadAll().then(() => (world.dress(0x3b82f6), "ready"));
window.looks = (key, trained) => lookOf(key, Object.fromEntries(Object.entries(trained || {}).map(([k, v]) => [k === "spell" ? k : `${key}.${k}`, v])));
window.training = key => Object.fromEntries(Object.entries(TRAINING[key] || {}).map(([k, v]) => [k, v.costs.length]));
// list: {unit, x, z, turn in degrees, phase, trained: {health: 5, ...}, clip}
window.place = list => {
  for (const a of actors) world.scene.remove(a.obj);
  actors = list.map(({ unit, x = 0, z = 0, turn = 0, phase = 0, trained, clip = "Walk" }) => {
    const look = window.looks(unit, trained), obj = creatureModel(unit, look);
    obj.scale.setScalar(unitLook(unit).scale * lookScale(unit, look)); obj.position.set(x, .07, z); obj.rotation.y = turn * Math.PI / 180;
    obj.traverse(m => { if (m.isMesh) m.frustumCulled = false; });
    world.lightPortalMaterials(obj);
    const mixer = new AnimationMixer(obj), all = clips(unitLook(unit).model), c = all.find(c => c.name === clip) || all[0];
    mixer.clipAction(c).play();
    world.scene.add(obj);
    return { obj, mixer, phase, length: c.duration };
  });
  let tris = 0;
  for (const a of actors) a.obj.traverse(o => { if (o.isSkinnedMesh) tris += (o.geometry.index || o.geometry.attributes.position).count / 3; });
  return tris;
};
const save = (name, c) => new Promise(done => c.toBlob(done)).then(body => fetch("/" + name, { method: "POST", body }));
// Without o.eye it is the game's camera.
window.snap = async (name, o = {}) => {
  const w = o.w || 390, h = o.h || 844, r = world.renderer;
  world.w = w; world.h = h; world.frame = { top: 60, bottom: 150 };
  r.setPixelRatio(o.ratio || 2); r.setSize(w, h, false); world.fit();
  let camera = world.camera;
  if (o.eye) { camera = new PerspectiveCamera(o.fov || 24, w / h, .05, 200); camera.position.set(...o.eye); camera.lookAt(new Vector3(...o.at)); }
  for (const a of actors) a.mixer.setTime((((o.phase || 0) + a.phase) % 1) * a.length);
  world.sun.shadow.needsUpdate = true;
  r.render(world.scene, camera);
  const c = document.createElement("canvas");
  c.width = r.domElement.width; c.height = r.domElement.height;
  c.getContext("2d").drawImage(r.domElement, 0, 0);
  await save(name, c);
};
// The menus' pictures side by side: [[unit, trained], ...]
window.faces = async (name, list) => {
  const c = document.createElement("canvas");
  c.width = 224 * list.length; c.height = 224;
  for (const [i, [unit, trained]] of list.entries()) {
    const im = new Image();
    im.src = unitPicture(unit, window.looks(unit, trained));
    await im.decode();
    c.getContext("2d").drawImage(im, i * 224, 0, 224, 224);
  }
  await save(name, c);
};
