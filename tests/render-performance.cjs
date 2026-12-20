const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const path = require("node:path");

// The renderer's methods are lifted out of the shipped modules and run with
// stand-ins for three.js, so these budgets need no GPU.
const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const worldSource = read("src/render/world.js");
const batches = worldSource.slice(worldSource.indexOf("  drawActors() {"), worldSource.indexOf("  render(prepare) {"));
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
  stats() {}, maps() {}, lives() {}
};
game.view = {frame:() => visualUpdates++};
game.frame(.02);
game.frame(.03);
assert.equal(ticks, 2, "Simulation continues even when no GPU draw is ready");
assert.equal(hudUpdates, 1, "HUD updates are throttled independently");
assert.equal(visualUpdates, 0, "Do not animate invisible intermediate GPU frames");
assert.equal(game.visualElapsed, .05, "Accumulate elapsed time for the next actual draw");

const arenaSource = read("src/render/arena.js");
const visualStart = arenaSource.indexOf("  frame(e, t) {");
const visualEnd = arenaSource.indexOf("  clear() {", visualStart);
assert(visualStart >= 0 && visualEnd > visualStart);
vm.runInContext(`globalThis.View = class {${arenaSource.slice(visualStart, visualEnd)}};`, context);
const deathView = new context.View();
const dying = {
  dying:true, missing:true, die:{}, deathAge:0, finalPoseAge:0,
  obj:{position:{x:0,y:0,z:0}}, height:1
};
dying.mixer = {update() { dying.deathFinished = true; }};
deathView.creeps = new Map([[1,dying]]);
deathView.towers = new Map();
deathView.fx = [];
deathView.framePassages = () => {};
deathView.frameMatrix = {compose() {}};
deathView.framePosition = {copy() { return this; }};
deathView.frameScale = {setScalar() { return this; }};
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

const cacheStart = worldSource.indexOf("  renderCachedScene() {");
const cacheEnd = worldSource.indexOf("  drawActors() {", cacheStart);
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
const source = ["index.jsx", ...fs.readdirSync(path.join(__dirname, "../src"), {recursive:true}).filter(f => f.endsWith(".js")).map(f => "src/" + f)]
  .map(read).join("\n");
const app = worldSource;
assert(/stencil: true,\s+preserveDrawingBuffer: true/.test(app), "Canvas depth/stencil matches copy target");
assert(!source.includes("this.renderScale ="), "Combat load must not soften resolution");
assert(app.includes("antialias: true"));
assert(/camera = sun\.shadow\.camera,\s+size = 2048/.test(app));
assert(app.includes("shadowMap.autoUpdate = true, t.shadowMap.type = 2"));
assert(app.includes("Math.min(window.devicePixelRatio || 1, 2)"));
assert(!source.includes("lowerQuality"), "No automatic graphics downgrade");
assert(!source.includes("blitFramebuffer"), "No driver-sensitive scenery copy");
assert(!source.includes("RE_ForestDiffuse"), "Keep physically based material shading");
assert(!source.includes("new ForestMaterial"), "Keep original standard materials");
assert(!source.includes("inputQuietUntil"), "No artificial post-input draw delay");
console.log("PASS: batching, shadow casting, buffer reuse, failure cleanup, independent timing, complete deaths, direct full-scene rendering, antialiasing, 2048 soft shadows, crisp resolution, and no quality downgrade.");
