// The 3D scene behind the menus survives an odd clock, a bad frame and a lost worker.
const assert = require("node:assert/strict");
const path = require("node:path");
const {buildSync, build} = require("esbuild");
const src = path.join(__dirname, "../src/render");
const load = (text, globals = {}) => {
  const loaded = {exports: {}};
  new Function("module", "exports", "require", ...Object.keys(globals), text)(loaded, loaded.exports, require, ...Object.values(globals));
  return loaded.exports;
};
const options = {bundle: true, format: "cjs", write: false, platform: "node", loader: {".txt": "text"}};
const {CampMap} = load(buildSync({...options, entryPoints: [path.join(src, "camp-map.js")]}).outputFiles[0].text);

const map = new CampMap();
for (const time of [0, -.002, -1e-18, -3, 1e4]) for (const lane of [0, .5]) {
  const at = map.walk(time, lane);
  assert(Object.values(at).every(Number.isFinite), `A piece is on the route at ${time} s, lane ${lane}`);
}

// The worker's side, with the scene stood in for and the clock in the test's hands.
async function worker() {
  const {outputFiles} = await build({...options, entryPoints: [path.join(src, "camp-worker.js")], plugins: [{name: "camp", setup(b) {
    b.onResolve({filter: /camp\.js$/}, () => ({path: "camp", namespace: "camp"}));
    b.onLoad({filter: /.*/, namespace: "camp"}, () => ({contents: "export const Camp = globalThis.TestCamp;"}));
  }}]});
  const w = {clock: 100, posts: [], steps: [], bad: false};
  globalThis.TestCamp = class {
    constructor() { this.renderer = {info: {render: {}}, getContext: () => ({readPixels: () => w.read = (w.read || 0) + 1})}; }
    async build() {}
    set() {}
    frame(dt) { w.steps.push(dt); if (w.bad) throw new Error("bad frame"); }
  };
  const self = {postMessage: m => w.posts.push(m), requestAnimationFrame: f => { w.next = f; }};
  const {campMessage} = load(outputFiles[0].text, {self, performance: {now: () => w.clock}});
  w.send = campMessage;
  w.frame = now => { const f = w.next; w.next = null; f(now); };
  w.kinds = () => w.posts.map(p => p.camp);
  return w;
}
const canvas = {addEventListener() {}};
const settled = scene => Promise.race([scene.settled, new Promise(done => setImmediate(done, "waiting"))]);

// The page's side.
function page() {
  const p = {workers: [], timers: [], drawn: 0, failed: 0, warnings: []};
  class Worker { constructor() { p.workers.push(this); } postMessage(m) { if (m.state) this.state = {...this.state, ...m.state}; } terminate() { this.ended = true; } }
  class Canvas { transferControlToOffscreen() { return {}; } }
  const globals = {
    document: {addEventListener() {}, createElement: () => Object.assign(new Canvas(), {classList: {add() {}}, remove() {}})},
    HTMLCanvasElement: Canvas, URL: {createObjectURL: () => "", revokeObjectURL() {}}, innerWidth: 800, innerHeight: 600, devicePixelRatio: 1,
    setTimeout: f => p.timers.push(f), clearTimeout: id => { if (id) p.timers[id - 1] = null; }, console: {warn: (...a) => p.warnings.push(a.join(" "))},
  };
  Object.assign(globalThis, {Worker, OffscreenCanvas: Canvas});
  const {MenuScene} = load(buildSync({...options, entryPoints: [path.join(src, "camp-thread.js")]}).outputFiles[0].text, globals);
  p.scene = new MenuScene({append() {}}, {drawn: () => p.drawn++, failed: () => p.failed++});
  p.run = () => { const due = p.timers.map((f, i) => (p.timers[i] = null, f)).filter(Boolean); for (const f of due) f(); return due.length; };
  return p;
}

(async () => {
  let w = await worker();
  await w.send({state: {mode: "create", ratio: 1}});
  await w.send({canvas, quality: "high"});
  w.frame(98); // due 2 ms before the scene looked at the clock
  w.frame(114);
  assert.equal(w.steps.length, 3);
  assert.equal(w.read, 1, "Only the first picture waits for the GPU");
  assert(w.steps.every(dt => dt >= 0), "The scene's time never runs backwards: " + w.steps);

  w.bad = true;
  w.frame(130); w.frame(146);
  w.bad = false;
  for (let i = 1; i <= 60; i++) w.frame(146 + i * 16);
  assert.equal(w.steps.length, 65, "It draws on after a bad frame");
  assert.deepEqual(w.kinds().filter(k => k !== "drawn"), ["built", "skipped"], "A bad frame is told once and is no failure");
  w.bad = true;
  assert.throws(() => { for (let i = 1; i <= 30; i++) w.frame(2000 + i * 16); }, /bad frame/, "A scene that only fails is given up");

  w = await worker(); w.bad = true;
  await w.send({state: {mode: "title", ratio: 1}});
  await w.send({canvas, quality: "high", still: true});
  assert.equal(w.kinds().at(-1), "error", "Without movement there is no next frame to wait for");

  let p = page();
  p.scene.show({mode: "lobby", seats: [1, 2]}); p.run();
  p.workers[0].onmessage({data: {camp: "drawn"}});
  p.workers[0].onerror({message: "lost"});
  assert(p.workers[0].ended); assert.equal(p.failed, 1, "The paintings stand in meanwhile");
  p.scene.show({mode: "lobby", seats: [1, 2, 3]});
  assert.equal(p.run(), 1); assert.equal(p.workers.length, 2, "One new worker");
  assert.deepEqual([p.workers[1].state.mode, p.workers[1].state.seats], ["lobby", [1, 2, 3]], "It shows what the menu shows now");
  p.workers[0].onerror({message: "late"}); assert(!p.workers[1].ended, "The old worker cannot stop the new one");
  p.workers[1].onmessage({data: {camp: "drawn"}}); assert.equal(p.drawn, 2);
  p.workers[1].onerror({message: "lost"}); p.run(); p.workers[2].onerror({message: "lost"});
  assert.equal(p.run(), 0, "It does not try for ever"); assert(p.scene.broken);
  p.scene.stop(); p.scene.show({mode: "title"}); p.run();
  assert.equal(p.workers.length, 4, "The next time the menus open it gets another chance");
  assert.equal(await settled(p.scene), true, "The loading screen lifts for the first picture");

  p = page();
  p.scene.show({mode: "title"}); p.run();
  p.workers[0].onerror({message: "lost"}); p.run();
  assert.equal(await settled(p.scene), "waiting", "Another try is coming");
  p.workers[1].onerror({message: "lost"}); p.run(); p.workers[2].onerror({message: "lost"});
  assert.equal(await settled(p.scene), false, "Then the paintings are all there is");
  console.log("menu scene passed");
})().catch(error => { console.error(error); process.exit(1); });
