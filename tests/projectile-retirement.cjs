const assert = require("node:assert/strict");
require("../src/rules/catalog.js");
const THREE = require("../src/vendor/three/three.module.js");
const {ArenaView} = require("../src/render/arena.js");
const {World} = require("../src/render/world.js");
const {SceneStream} = require("../src/render/scene-stream.js");
const {interpolateShots, interpolateCreeps} = require("../src/net/snapshot.js");

(async () => {
  const view = Object.create(ArenaView.prototype);
  view.world = {quality:"high"};
  view.root = new THREE.Group();
  view.shots = new Map();
  let impacts = 0;
  view.puff = () => impacts++;
  const world = Object.create(World.prototype);
  world.quality = "high";
  world.sun = {shadow:{}};
  world.actorView = view;
  view.towers = new Map();
  view.creeps = new Map();
  view.visualVersion = 1;
  const scene = new THREE.Scene();
  scene.add(view.root);
  const stream = new SceneStream(scene);
  const shot = {id:1,kind:"frost",type:"mage",x:4,y:5,sx:4,sy:4,tx:5,ty:7};
  view.syncShots([shot]);
  const first = view.shots.get(1);
  assert(first.castShadow);
  world.updateShadows();
  assert(world.sun.shadow.needsUpdate);
  world.updateShadows();
  assert.equal(world.sun.shadow.needsUpdate, false);
  view.syncShots([{...shot,y:6}]);
  world.updateShadows();
  assert(world.sun.shadow.needsUpdate, "Moving projectiles invalidate direct shadow depth without creatures");
  stream.capture(null, world);
  await stream.events();
  view.syncShots([]);
  world.updateShadows();
  assert(world.sun.shadow.needsUpdate, "The final projectile removal clears the shadow map");
  world.updateShadows();
  assert.equal(world.sun.shadow.needsUpdate, false, "Empty unchanged shadow map stays cached");
  assert.equal(first.parent, null);
  let packet = await stream.events();
  assert(packet.removes.includes(first.uuid), "Worker retires the departed mesh");
  for (let i = 0; i < 50; i++) {
    view.syncShots([shot]);
    const mesh = view.shots.get(1);
    view.syncShots([{...shot,done:true}]);
    assert.equal(view.shots.size, 0);
    assert.equal(mesh.parent, null);
  }
  assert.equal(impacts, 51, "Exactly one retirement effect per projectile");
  view.syncShots([{...shot,type:"prism"}]);
  const beam = view.shots.get(1);
  let disposed = 0;
  beam.geometry.addEventListener("dispose", () => disposed++);
  beam.material.addEventListener("dispose", () => disposed++);
  view.syncShots([shot]);
  assert.notEqual(view.shots.get(1), beam, "Reused IDs cannot retain an old beam model");
  assert.equal(beam.parent, null);
  assert.equal(disposed, 2);
  assert.equal(impacts, 51, "Model replacement is not an impact");
  view.syncShots([]);
  view.world.quality = "low";
  view.syncShots([shot]);
  assert.equal(view.shots.get(1).castShadow, false, "New phone shots cannot bypass static-only shadow policy");
  assert.equal(view.visualVersion, 1, "Shot churn never rebuilds actor batches");

  // The same pooled UUID removed and re-added in one packet gets a new stream ID.
  stream.capture(null, world);
  await stream.events();
  const pooled = view.shots.get(1), oldId = stream.nodes.get(pooled.uuid).id;
  view.root.remove(pooled);
  view.root.add(pooled);
  const state = stream.capture(null, world);
  packet = await stream.events();
  assert(packet.removes.includes(pooled.uuid));
  assert(packet.spawns.some(spawn => spawn.object.uuid === pooled.uuid));
  assert(stream.nodes.get(pooled.uuid).id > oldId);
  assert(state.dynamic.includes(pooled.uuid));

  let indexes = 0;
  const oldShots = [{...shot}], oldCreeps = [[1,2,"goblin",100,0,3]];
  for (const rows of [oldShots, oldCreeps]) {
    const map = rows.map;
    rows.map = function (...args) { indexes++; return map.apply(this,args); };
  }
  const snapshot = {prev:{sh:oldShots,c:oldCreeps},
    cur:{sh:[{...shot,x:5}],c:[[2,3,"goblin",100,0,3]]},at:1,prevAt:.9};
  for (let i = 0; i < 100; i++) {
    interpolateShots(snapshot,1.05);
    interpolateCreeps(snapshot,1.05);
  }
  assert.equal(indexes, 2, "Two previous-ID maps per snapshot pair, not 200 per 100 draw frames");
  snapshot.cur.sh = [{...shot,kind:"rock",x:8}];
  assert.equal(interpolateShots(snapshot,1.05)[0].x, 8, "A reused ID with a different kind starts at its own position");
  snapshot.prev = {sh:[],c:[]};
  assert.equal(interpolateShots(snapshot,1.05)[0].x, 8, "New baselines invalidate cached IDs");
  stream.dispose();
  console.log("PASS: shot motion/final shadow clearing, 50 ID reuses, done filtering, beam disposal, phone policy, pooled worker IDs and 198 interpolation-map builds eliminated.");
})().catch(error => { console.error(error); process.exitCode = 1; });
