// The camp's side of the drawing worker: the same worker file is started a
// second time for the menus, so the game carries one copy of three.js for both.
import { Camp } from "./camp.js";
import { settle } from "./settle.js";

const MODEST = 1000 / 30;
let camp, state = null, running = false, last = 0, budget = 0, still = false, slow = 0, seen = 0, drawn = 0;
const next = self.requestAnimationFrame ? f => self.requestAnimationFrame(f) : f => setTimeout(() => f(performance.now()), 16);
const costs = [], PATIENCE = 30;
let bad = 0, told = false;
export async function campMessage(data) {
  try {
    if (data.canvas) {
      const from = performance.now();
      still = data.still;
      data.canvas.addEventListener("webglcontextlost", () => self.postMessage({ camp: "error", error: "context lost" }));
      const made = new Camp(data.canvas, { quality: data.quality });
      await made.build(() => new Promise(done => setTimeout(done)));
      budget = data.quality === "high" ? 0 : MODEST;
      camp = made;
      if (state) camp.set({ ...state, still: true });
      self.postMessage({ camp: "built", ms: performance.now() - from });
      if (state) draw(0);
      run();
      return;
    }
    if (data.state) { state = { ...state, ...data.state }; if (camp) { camp.set(data.state); if (!running) draw(still ? 2 : 0); } }
    if (data.paused !== undefined) { paused = data.paused; run(); }
  } catch (error) { self.postMessage({ camp: "error", error: error.stack || String(error) }); }
}
let paused = false;
function run() {
  if (running || paused || still || !camp || !state) return;
  running = true; last = performance.now(); seen = 0;
  next(tick);
}
function tick(now) {
  if (paused) { running = false; return; }
  next(tick);
  const gap = now - last;
  // A little slack, or a 60 Hz screen would settle at 20 frames instead of 30.
  if (gap < budget - 4) return;
  last = now;
  // A frame is stamped with when it was due, which can be before run() looked at
  // the clock: the scene's time must never go back, let alone below zero.
  draw(Math.max(0, Math.min(.1, gap / 1000)));
  // A phone that cannot keep up gets fewer pixels, not fewer goblins.
  if (++seen > 20 && gap > 50) slow++;
  if (seen > 110) { if (slow > 45 && state.ratio > .75) { state.ratio = Math.max(.75, state.ratio * .75); camp.set({ width: state.width, height: state.height, ratio: state.ratio }); } seen = slow = 0; }
}
function draw(dt) {
  const from = performance.now();
  // One bad frame is left out and the last picture stays up. Only when they keep
  // coming, or no other will follow, does the page hear that the scene is lost.
  try { camp.frame(dt); bad = 0; }
  catch (error) {
    if (still || ++bad >= PATIENCE) throw error;
    if (!told) self.postMessage({ camp: "skipped", error: error.stack || String(error) });
    told = true;
    return;
  }
  costs.push(performance.now() - from); if (costs.length > 120) costs.shift();
  if (!drawn) settle(camp.renderer.getContext()); // the first picture lifts the loading screen
  if (++drawn === 1 || drawn % 30 === 0) { const i = camp.renderer.info.render, sorted = [...costs].sort((a, b) => a - b); self.postMessage({ camp: "drawn", drawn, ms: sorted[sorted.length >> 1], worst: sorted[Math.floor(sorted.length * .95)], calls: i.calls, triangles: i.triangles, ratio: state.ratio }); }
}
