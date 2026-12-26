const assert = require("node:assert/strict");
const {PLOTS} = require("../src/models/village.js");
const THREE = require("../src/vendor/three/three.module.js");
const {ArenaView} = require("../src/render/arena.js");
const {loaded} = require("../src/models/models.js");
const {World} = require("../src/render/world.js");

const world = {
  scene: new THREE.Scene(),
  creaturePortalPlanes: [],
  creaturePortalMaterials: new Map(),
  entrancePortal: {position: {z: -8}},
  exitZ: 8,
  groundHeight: () => 0,
  village: {toll: 0, target: () => PLOTS[0], setToll() {}},
  lightPortalMaterials() {}
};
const root = new THREE.Group();
const mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
mesh.castShadow = true;
root.add(mesh);
loaded.set("gd2-goblin", {root, clips: [], skinned: false});
const view = new ArenaView(world);
const camera = new THREE.PerspectiveCamera();
const visual = view.spawnCreep({key: "goblin", x: 5.5, y: 7.5});
view.creeps.set(1, visual);
visual.obj.traverse(node => {
  if (node.isMesh) assert.equal(node.castShadow, false, "Animated parts must not cast stick silhouettes");
});
assert.equal(mesh.castShadow, true, "Shared source models and scenery retain their casting flags");
const shadows = view.contactShadows;
assert.equal(shadows.castShadow, false);
assert.equal(shadows.material.depthWrite, false);
assert.equal(shadows.material.clippingPlanes, world.creaturePortalPlanes);
assert.equal(shadows.material.opacity, .32, "Soft footprints remain legible at phone size");
const pixels = shadows.material.map.image.data;
assert.equal(pixels[3], 0, "Footprint corners are transparent");
assert(pixels[(15 * 32 + 15) * 4 + 3] > 240, "Footprint centre is soft but present");
const parsed = new THREE.ObjectLoader().parse(shadows.toJSON());
assert.equal(parsed.material.map.image.data.length, pixels.length,
  "The shared footprint texture survives worker serialization");
const matrix = new THREE.Matrix4();
const position = new THREE.Vector3();
view.frame(0, camera);
assert.equal(shadows.count, 1);
visual.obj.position.x += 1;
view.frame(.1, camera);
shadows.getMatrixAt(0, matrix);
position.setFromMatrixPosition(matrix);
assert.equal(position.x, visual.obj.position.x, "Footprint follows the moving creature");
assert(Math.abs(position.y - .11) < 1e-6, "Footprint stays just above the raised ground");
const floor = {scene: new THREE.Scene()};
World.prototype.plot.call(floor);
floor.tiles.geometry.computeBoundingBox();
const tileBounds = floor.tiles.geometry.boundingBox;
const corner = new THREE.Vector3();
let highestTile = -Infinity;
for (let index = 0; index < floor.tiles.count; index++) {
  floor.tiles.getMatrixAt(index, matrix);
  for (const x of [tileBounds.min.x, tileBounds.max.x])
    for (const y of [tileBounds.min.y, tileBounds.max.y])
      for (const z of [tileBounds.min.z, tileBounds.max.z])
        highestTile = Math.max(highestTile, corner.set(x, y, z).applyMatrix4(matrix).y);
}
assert(highestTile > .075, "Raised tiles occluded the previous footprint height");
assert(position.y > highestTile + .01, "Footprints clear every tilted tile with a depth margin");
view.kill(visual);
visual.missing = true;
view.frame(.4, camera);
assert.equal(shadows.count, 1, "Keep footprint through death and final pose");
view.frame(.2, camera);
assert.equal(shadows.count, 0, "Death release removes its footprint");
const reused = view.spawnCreep({key: "goblin", x: 5.5, y: 14.5});
assert.equal(reused, visual, "Reuse the existing creature pool");
view.creeps.set(2, reused);
reused.exiting = true;
view.frame(.1, camera, 8);
assert.equal(shadows.count, 1, "Keep footprint until exit presentation completes");
view.frame(.1, camera, 8);
assert.equal(shadows.count, 0, "Escape release removes its footprint");
view.clear();
assert.equal(shadows.count, 0);
const impact = new THREE.Mesh(new THREE.SphereGeometry(.1), new THREE.MeshBasicMaterial());
let disposed = 0;
impact.geometry.addEventListener("dispose", () => disposed++);
impact.material.addEventListener("dispose", () => disposed++);
view.effect(impact, .7);
view.frame(.05, camera, 1);
assert.equal(view.fx.length, 0, "Impact expiry uses elapsed time, not capped movement time");
assert.equal(impact.parent, null, "Slow presentation cannot leave an impact remnant");
assert.equal(disposed, 2, "Expired impact resources are retired");
console.log("PASS: soft shared worker-safe footprints, movement, complete death, escape cleanup and pooled reuse.");
