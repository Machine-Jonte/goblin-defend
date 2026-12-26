const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const path = require("node:path");

// The renderer's methods are lifted out of the shipped modules and run with
// stand-ins for three.js, so these budgets need no GPU.
const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const worldSource = read("src/render/world.js");
const batches = worldSource.slice(worldSource.indexOf("  drawActors(draw) {"), worldSource.indexOf("  render(prepare) {"));
assert(batches.includes("actorBatchPool"), "Load the shipped batching method");
class Instance {
  constructor(geometry, material, capacity) {
    this.geometry = geometry;
    this.material = material;
    this.instanceMatrix = {count:capacity};
    this.matrices = [];
  }
  setMatrixAt(index, matrix) { this.matrices[index] = matrix; }
  dispose() { this.disposed = true; }
}
const context = vm.createContext({InstancedMesh:Instance, performance:{now:() => 100}});
vm.runInContext(`globalThis.World = class {${batches}};`, context);
const world = new context.World();
const geometry = {uuid:"tower"};
const material = {uuid:"wood", transparent:false};
const mesh = (matrix, extra = {}) => ({
  isMesh:true, geometry, material, visible:true, matrixWorld:matrix, ...extra
});
const first = mesh("first", {castShadow:true, receiveShadow:true}), second = mesh("second");
const skinned = mesh("skinned", {isSkinnedMesh:true});
const glass = mesh("glass", {material:{uuid:"glass", transparent:true}});
const view = {
  visualVersion:1,
  root:{visible:true, updateMatrixWorld() {}},
  towers:new Map([["tower",{obj:{traverse:visit => [first, second, glass].forEach(visit)}}]]),
  creeps:new Map([["creep",{obj:{traverse:visit => visit(skinned)}}]])
};
world.actorView = view;
const sceneMeshes = new Set();
world.scene = {add:mesh => sceneMeshes.add(mesh), remove:mesh => sceneMeshes.delete(mesh)};
world.renderer = {render() {
  assert.equal(first.visible, false);
  assert.equal(second.visible, false);
  assert.equal(skinned.visible, true, "Skinned actors retain their individual draws");
  assert.equal(glass.visible, true, "Transparent pieces retain their sorting");
  assert.equal(world.towerBatches.length, 1);
  assert.deepEqual(world.towerBatches[0].mesh.matrices, ["first", "second"]);
  assert.equal(world.towerBatches[0].mesh.count, 2);
  assert.equal(world.towerBatches[0].mesh.castShadow, true, "Batched pieces retain dynamic shadows");
  assert.equal(world.towerBatches[0].mesh.receiveShadow, true);
}};
world.drawActors();
assert(first.visible && second.visible, "Sources restored after the color pass");
const reusable = world.towerBatches[0].mesh;
assert.equal(reusable.visible, false, "Batches are visible only during full-scene rendering");
view.visualVersion++;
world.drawActors();
assert.equal(world.towerBatches[0].mesh, reusable, "Reuse instance buffers");
const originalTraverse = view.towers.get("tower").obj.traverse;
view.towers.get("tower").obj.traverse = visit => visit(first);
view.visualVersion++;
world.renderer.render = () => {
  assert.equal(world.towerBatches.length, 1, "A first tower uses the warmed instanced shader");
  assert.equal(world.towerBatches[0].mesh.count, 1);
  assert.equal(world.towerBatches[0].mesh.matrices[0], "first");
  assert.equal(first.visible, false);
};
world.drawActors();
assert.equal(world.towerBatches[0].mesh, reusable, "A singleton reuses the same GPU buffers");
assert.equal(first.visible, true);
view.towers.get("tower").obj.traverse = originalTraverse;
view.visualVersion++;
world.renderer.render = () => { throw new Error("draw failed"); };
assert.throws(() => world.drawActors(), /draw failed/);
assert(first.visible && second.visible, "Sources restored even if rendering fails");
assert.equal(reusable.visible, false);
world.renderer.render = () => {};
view.towers.clear();
view.visualVersion++;
world.drawActors();
assert.equal(world.towerBatches.length, 0, "Removed towers cannot leave visible instances");

const gameSource = read("src/input/game.js");
const frameStart = gameSource.indexOf("  frame(e) {");
const frameEnd = gameSource.indexOf("\n}", frameStart);
assert(frameStart >= 0 && frameEnd > frameStart);
vm.runInContext(`globalThis.Game = class {${gameSource.slice(frameStart, frameEnd)}};`, context);
const game = new context.Game();
let ticks = 0, hudUpdates = 0, visualUpdates = 0;
game.match = {tick:() => ticks++, field:null};
game.shownSeat = () => 1;
game.hud = {
  update:() => hudUpdates++,
  maps() {}, lives() {}
};
game.view = {frame:() => visualUpdates++};
game.frame(.02);
game.frame(.03);
assert.equal(ticks, 0, "Rendering never drives a second simulation loop");
assert(read("index.jsx").includes("if (match && !match.closedReason) match.tick();"), "The independent 50ms driver remains");
assert.equal(hudUpdates, 1, "HUD updates are throttled independently");
assert.equal(visualUpdates, 0, "Do not animate invisible intermediate GPU frames");
assert.equal(game.visualElapsed, .05, "Accumulate elapsed time for the next actual draw");
assert(read("index.jsx").includes("game.frame(elapsed)"),
  "The page must preserve real elapsed time for death and escape presentation");

const arenaSource = read("src/render/arena.js");
const visualStart = arenaSource.indexOf("  frame(e, t, elapsed = e) {");
const visualEnd = arenaSource.indexOf("  clear() {", visualStart);
assert(visualStart >= 0 && visualEnd > visualStart);
vm.runInContext(`globalThis.View = class {${arenaSource.slice(visualStart, visualEnd)}};`, context);
const deathView = new context.View();
const dying = {
  dying:true, missing:true, die:{}, deathAge:0, finalPoseAge:0,
  obj:{position:{x:0,y:0,z:0}}, height:1
};
dying.mixer = {update() { dying.deathFinished = true; }};
deathView.raid = {frame() {}};
deathView.creeps = new Map([[1,dying]]);
deathView.towers = new Map();
deathView.fx = [];
deathView.framePassages = () => {};
deathView.frameMatrix = {compose() {}};
deathView.framePosition = {copy() { return this; }};
deathView.frameScale = {setScalar() { return this; }};
deathView.statusDots = {count:0};
deathView.buffs = deathView.afflictions = {frame() {}};
deathView.contactShadows = {setMatrixAt() {}, instanceMatrix:{}};
deathView.barBg = {instanceMatrix:{}};
deathView.barFg = {instanceMatrix:{}};
let releases = 0;
deathView.release = visual => {
  assert(visual.deathFinished && visual.finalPoseAge >= .2);
  releases++;
};
deathView.frame(1, {quaternion:{}});
assert.equal(releases, 0, "A long draw interval cannot remove the final death pose immediately");
deathView.frame(.1, {quaternion:{}});
assert.equal(releases, 0, "Retain the completed pose for its hold interval");
deathView.frame(.1, {quaternion:{}});
assert.equal(releases, 1);
assert.equal(deathView.creeps.size, 0);
const slowDeath = {...dying, deathFinished:false, deathAge:0, finalPoseAge:0};
slowDeath.mixer = {update() { slowDeath.deathFinished = true; }};
deathView.creeps.set(2, slowDeath);
deathView.frame(.1, {quaternion:{}}, 8);
assert.equal(deathView.creeps.size, 1, "A slow frame still presents the final death pose");
deathView.frame(.1, {quaternion:{}}, 8);
assert.equal(deathView.creeps.size, 0, "Slow drawing cannot stretch completed deaths indefinitely");
const escaped = {exiting:true, height:1, speedHint:1, mixer:{update(){}},
  obj:{position:{x:0,y:0,z:8}, rotation:{}}};
deathView.world = {entrancePortal:{position:{z:-8}}, exitZ:8};
deathView.raid = {frame() {}, step(visual, elapsed) { assert.equal(elapsed, 8, "What a creature does past the last row uses elapsed time, not the capped effects step"); visual.obj.position.z = 9; visual.exitFinished = true; }};
deathView.creeps.set(3, escaped);
deathView.release = visual => { assert(visual.exitFinished); };
deathView.frame(.1, {quaternion:{}}, 8);
assert.equal(deathView.creeps.size, 1, "Present the completed exit before releasing its model");
deathView.frame(.1, {quaternion:{}}, 8);
assert.equal(deathView.creeps.size, 0);

const cacheStart = worldSource.indexOf("  renderCachedScene() {");
const cacheEnd = worldSource.indexOf("  drawActors(draw) {", cacheStart);
vm.runInContext(`globalThis.CachedWorld = class {${worldSource.slice(cacheStart, cacheEnd)}};`, context);
const cachedWorld = new context.CachedWorld();
let actorDraws = 0;
const targets = [];
cachedWorld.drawActors = () => actorDraws++;
cachedWorld.renderer = {
  setRenderTarget(target) { targets.push(target); }
};
cachedWorld.renderCachedScene();
cachedWorld.renderCachedScene();
assert.deepEqual(targets, [null,null], "Always render the complete arena directly into the canvas");
assert.equal(actorDraws, 2);
cachedWorld.drawActors = () => { throw new Error("actor failed"); };
assert.throws(() => cachedWorld.renderCachedScene(), /actor failed/);
const shadowsStart = worldSource.indexOf("  updateShadows() {");
const shadowsEnd = worldSource.indexOf("  drawActors(draw) {", shadowsStart);
vm.runInContext(`globalThis.ShadowWorld = class {${worldSource.slice(shadowsStart, shadowsEnd)}};`, context);
const shadowWorld = new context.ShadowWorld();
shadowWorld.sun = {shadow:{}};
const caster = {castShadow:true, visible:true, matrixWorld:{elements:[1,0,0,1]}};
shadowWorld.actorView = {
  root:{updateMatrixWorld() {}}, visualVersion:1, creeps:new Map(),
  towers:new Map([[1,{obj:{traverse:visit => visit(caster)}}]])
};
shadowWorld.updateShadows();
assert(shadowWorld.sun.shadow.needsUpdate, "Draw initial full-quality shadows");
shadowWorld.updateShadows();
assert.equal(shadowWorld.sun.shadow.needsUpdate, false, "Reuse identical stationary shadows");
caster.matrixWorld.elements[3] = 2;
shadowWorld.updateShadows();
assert(shadowWorld.sun.shadow.needsUpdate, "Moved tower parts invalidate shadows");
shadowWorld.actorView.creeps.set(1, {});
shadowWorld.updateShadows();
assert(shadowWorld.sun.shadow.needsUpdate, "Creature animation always redraws shadows");
shadowWorld.actorView.creeps.clear();
shadowWorld.actorView.visualVersion++;
shadowWorld.updateShadows();
assert(shadowWorld.sun.shadow.needsUpdate, "Building removal invalidates shadows");
const source = ["index.jsx", ...fs.readdirSync(path.join(__dirname, "../src"), {recursive:true}).filter(f => f.endsWith(".js") && !f.startsWith("vendor")).map(f => "src/" + f)]
  .map(read).join("\n");
const app = worldSource;
assert(/stencil: true,\s+preserveDrawingBuffer: false/.test(app), "Complete scene draws need no retained drawing-buffer copy");
assert(/preserveDrawingBuffer: false/.test(
  require("node:fs").readFileSync("src/render/thread-worker.js","utf8")),
  "Do not retain redundant worker drawing-buffer copies");
assert(!source.includes("this.renderScale ="), "Combat load must not soften resolution");
assert(app.includes("antialias: this.pixelRatio() <= 1.5"));
assert(/camera = sun\.shadow\.camera,\s+size = shadowSize/.test(app));
assert(app.includes("shadowMap.autoUpdate = true, t.shadowMap.type = 2"));
assert(app.includes("qualityRatio(this.quality, window.devicePixelRatio)"));
assert(!source.includes("lowerQuality"), "No automatic graphics downgrade");
assert(!worldSource.includes("blitFramebuffer"), "No scenery or canvas readback copies");
assert(read("src/render/shadow-cache.js").includes("gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT"),
  "Stationary shadows retain both exact packed depth and the depth buffer");
assert(!source.includes("RE_ForestDiffuse"), "Keep physically based material shading");
assert(!source.includes("new ForestMaterial"), "Keep original standard materials");
assert(!source.includes("inputQuietUntil"), "No artificial post-input draw delay");
assert(!read("src/render/thread-worker.js").includes("readPixels"));
assert(!read("src/render/thread-worker.js").includes("fenceSync"));
assert(!worldSource.includes("clientWaitSync"));
console.log("PASS: batching, buffer reuse, independent simulation, 10Hz HUD, complete deaths, tiered resolution/soft shadows and no GPU waits.");
