const assert = require("node:assert/strict");
const THREE = require("../src/vendor/three/three.module.js");
const {CREATURES} = require("../src/models/creatures.js");
const {ArenaView} = require("../src/render/arena.js");
const {loaded} = require("../src/models/models.js");

// Every creature comes down on the ground and stays on it: never on the tip of an ear, never under it.
const v = new THREE.Vector3();
for (const [name, make] of Object.entries(CREATURES)) {
  const {root, clips} = make(), mixer = new THREE.AnimationMixer(root), clip = clips.find(c => c.name === "Death");
  let mesh;
  root.traverse(o => { if (o.isSkinnedMesh) mesh = o; });
  mixer.clipAction(clip).play();
  const heights = time => {
    mixer.setTime(time);
    root.updateMatrixWorld(true);
    return Array.from({length: Math.floor(mesh.geometry.attributes.position.count / 7)}, (_, i) => mesh.getVertexPosition(i * 7, v).y).sort((a, b) => a - b);
  };
  const standing = heights(0), tall = standing.at(-1), middle = list => list[list.length >> 1];
  for (let time = .1; time < clip.duration; time += .07) {
    const low = heights(time)[0] / tall;
    assert(low > -.16 && low < .15, `${name} keeps to the ground while it falls: ${low} at ${time}`);
  }
  const lying = heights(clip.duration - 1e-4);
  assert(lying[0] < .005 * tall && lying[0] > -.12 * tall, `${name} touches the ground: ${lying[0]}`);
  assert(middle(lying) < .3 * tall && middle(lying) < .72 * middle(standing), `${name} lies down: ${middle(lying)} of ${tall}`);
  const {x, z, long, wide, high, time} = clip.lies;
  assert([x, z, long, wide, high].every(Number.isFinite) && long >= wide && Math.hypot(x, z) < .45 * tall, `${name} falls near where it stood`);
  assert(Math.abs(high - lying.at(-1)) < .15 * tall && time < clip.duration);
}

// The shaman's staff leaves the hand and lies flat beside the body; walking again, it is back in the hand.
{
  const {root, clips} = CREATURES.shaman(), mixer = new THREE.AnimationMixer(root), staff = root.getObjectByName("staff"), hand = new THREE.Vector3();
  const [walk, death] = ["Walk", "Death"].map(name => clips.find(c => c.name === name)), held = staff.position.clone();
  const up = () => { root.updateMatrixWorld(true); return new THREE.Vector3(0, 1, 0).transformDirection(staff.matrixWorld).y; };
  const action = mixer.clipAction(death).play();
  mixer.setTime(0);
  assert(up() > .8 && staff.position.distanceTo(held) < 1e-3, "It starts in the hand");
  mixer.setTime(death.duration - 1e-4);
  assert(Math.abs(up()) < .35, `It lies flat: ${up()}`);
  assert(staff.getWorldPosition(v).distanceTo(staff.parent.getWorldPosition(hand)) > .3, "It is out of the hand");
  mixer.clipAction(walk).play();
  action.enabled = false;
  mixer.update(.1);
  assert(staff.position.distanceTo(held) < 1e-3, "It is back in the hand");
}

// The arena lays its shadow under the body, whatever its size, and lets it sink before it goes.
const view = new ArenaView({
  scene: new THREE.Scene(), creaturePortalPlanes: [], creaturePortalMaterials: new Map(),
  entrancePortal: {position: {z: -8}}, exitPortal: {position: {z: 8}}, lightPortalMaterials() {}
});
const camera = new THREE.PerspectiveCamera(), matrix = new THREE.Matrix4(), {root, clips} = CREATURES.troll();
const {unitLook} = require("../src/render/looks.js");
const key = "wt";
loaded.set(unitLook(key).model, {root, clips, skinned: true});
const body = view.spawnCreep({key, x: 5.5, y: 7.5});
view.creeps.set(1, body);
body.obj.scale.setScalar(1.7);
view.kill(body);
body.missing = true;
let updates = 0;
const update = body.mixer.update;
body.mixer.update = function(dt) { updates++; return update.call(this, dt); };
const step = () => view.frame(1 / 30, camera);
while (!body.deathFinished) step();
const {lies} = body, at = new THREE.Vector3(lies.x, 0, lies.z).multiplyScalar(1.7).applyAxisAngle(new THREE.Vector3(0, 1, 0), body.obj.rotation.y).add(body.obj.position);
view.contactShadows.getMatrixAt(0, matrix);
v.setFromMatrixPosition(matrix);
assert(Math.hypot(v.x - at.x, v.z - at.z) < 1e-4, "The shadow is under the body, not where the feet were");
assert.equal(body.obj.position.y, .07, "It lies there for a moment");
const before = updates;
let last = 0;
while (view.creeps.size) { last = body.obj.position.y; step(); }
assert.equal(updates, before, "A body at rest is no longer animated");
assert(body.obj.position.y < .07 - lies.high * 1.7 * .99 && last < 0, "Gone from sight before it is taken away");
const again = view.spawnCreep({key, x: 5.5, y: 7.5});
assert(again === body && again.obj.position.y === .07 && again.sunk === 0, "The next one from the pool stands on the ground");
console.log("PASS: every creature falls and rests on the ground, shadow under the body, sinks before it is released.");
