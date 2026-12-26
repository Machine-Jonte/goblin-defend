const assert = require("node:assert/strict");
const {START_LIVES} = require("../src/rules/config.js");
const {PLOTS, STATES, TOLL} = require("../src/models/village.js");
const {Raid} = require("../src/render/raid.js");
const THREE = require("../src/vendor/three/three.module.js");

// The village below the board: every life lost shows, and none but those.
assert.equal(TOLL.length, START_LIVES, "Every life costs the village something");
PLOTS.forEach((_, hut) => assert.equal(TOLL.filter(at => at === hut).length, STATES - 1, "With the last life every hut is a ruin"));

const village = {toll: 0, target(ahead) { return PLOTS[TOLL[Math.min(TOLL.length - 1, this.toll + ahead)]]; }, setToll(toll) { this.toll = toll; }};
const arena = {world: {village, groundHeight: () => 0}, creeps: new Map(), puff() {}};
const raid = new Raid(arena);
const raider = (id, height = .8) => {
  const obj = new THREE.Group();
  for (const name of ["armR", "foreR", "armL"]) { const bone = new THREE.Bone(); bone.name = name; obj.add(bone); }
  obj.position.set(0, .07, 7.4);
  arena.creeps.set(id, {obj, height, speedHint: 1});
  return arena.creeps.get(id);
};
const step = dt => {
  raid.frame(dt);
  for (const [id, visual] of arena.creeps) { raid.step(visual, dt); if (visual.exitFinished) { raid.end(visual); arena.creeps.delete(id); } }
};

raid.setLives(20); step(.1);
assert.equal(village.toll, 0);
const goblin = raider(1);
raid.setLives(19); step(.1);
assert.equal(village.toll, 0, "The damage waits for the blow");
let swung = 0;
for (let t = 0; t < 5 && arena.creeps.size; t += .05) { step(.05); swung = Math.max(swung, goblin.obj.children[0].quaternion.angleTo(new THREE.Quaternion())); }
assert.equal(arena.creeps.size, 0, "A raider is soon gone");
assert.equal(village.toll, 1);
assert(swung > 1, "It swings its arm");
assert(goblin.obj.children.every(bone => bone.quaternion.angleTo(new THREE.Quaternion()) < 1e-6) && goblin.obj.rotation.x === 0, "The pooled model is put away as it was");

// A troll costs several lives, and creatures that come together share the damage.
raider(2, 2.4); raider(3);
raid.setLives(12);
for (let t = 0; t < 5; t += .05) step(.05);
assert.equal(village.toll, 8);
// Lives lost while nobody was seen to come through.
raid.setLives(5); step(.1);
assert.equal(village.toll, 8);
for (let t = 0; t < 1.5; t += .1) step(.1);
assert.equal(village.toll, 15);
// Another arena shows its own damage at once, and a new match begins whole.
raid.reset(); raid.setLives(9); step(.02);
assert.equal(village.toll, 11);
raid.setLives(20); step(.02);
assert.equal(village.toll, 0);
console.log("PASS: the village falls with the lives and with the blows.");
