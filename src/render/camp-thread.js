// The page's side of the camp behind the menus (camp.js). It starts once a menu
// is up, sleeps while nobody can see it, and leaves nothing behind for the match.
import workerCode from "./thread-bundle.txt" with { type: "text" };
import { initialQuality } from "./quality.js";

const reduced = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
const RETRIES = 2;
export class MenuScene {
  // `drawn` when the first picture is up, `failed` when there is none for now: a lost
  // scene is started again, a few times for as long as the menus stay open.
  constructor(el, { drawn, failed }) {
    this.el = el; this.onDrawn = drawn; this.onFailed = failed; this.drawn = false; this.state = {}; this.failures = 0;
    this.broken = this.unsupported = !(globalThis.OffscreenCanvas && globalThis.Worker && HTMLCanvasElement.prototype.transferControlToOffscreen);
    // Settled once and for all: true with the first picture, false when none is coming.
    this.settled = new Promise(done => { this.settle = done; });
    document.addEventListener("visibilitychange", () => this.wake());
  }
  show(state) {
    this.state = { ...this.state, ...state }; this.resting = false;
    if (this.broken) { this.settle(false); return void this.onFailed(); }
    if (!this.worker) this.timer ||= setTimeout(() => this.start(), 60); // the buttons first
    else { this.worker.postMessage({ camp: 1, state: { ...state, ...this.size() } }); this.wake(); }
  }
  start() {
    this.timer = 0;
    try {
      this.canvas = document.createElement("canvas");
      this.canvas.className = "menu-3d";
      this.el.append(this.canvas);
      const canvas = this.canvas.transferControlToOffscreen(), url = URL.createObjectURL(new Blob([workerCode], { type: "text/javascript" })), from = performance.now();
      const worker = this.worker = new Worker(url);
      worker.onerror = event => { if (worker === this.worker) this.fail(event.message); };
      worker.onmessage = ({ data }) => {
        if (worker !== this.worker) return;
        if (data.camp === "built") { URL.revokeObjectURL(url); this.built = data.ms; }
        if (data.camp === "error") this.fail(data.error);
        if (data.camp === "skipped") console.warn("menu scene, skipped a frame:", data.error);
        if (data.camp !== "drawn") return;
        this.last = data;
        if (this.drawn) return;
        this.drawn = true; this.opened = performance.now() - from;
        this.canvas.classList.add("on"); this.onDrawn(); this.settle(true);
      };
      worker.postMessage({ camp: 1, state: { ...this.state, ...this.size() } });
      worker.postMessage({ camp: 1, canvas, quality: initialQuality(), still: !!reduced?.matches }, [canvas]);
      this.wake();
    } catch (error) { this.fail(error.message); }
  }
  // Few enough pixels for a phone to draw behind a menu without warming up.
  size() {
    const width = innerWidth, height = innerHeight, quality = initialQuality();
    const ratio = Math.min(devicePixelRatio || 1, quality === "low" ? 1 : 1.5, Math.sqrt((quality === "high" ? 2.6e6 : 9e5) / (width * height)));
    return { width, height, ratio };
  }
  resize(free) { if (this.worker) this.worker.postMessage({ camp: 1, state: { free, ...this.size() } }); this.state.free = free; }
  tell(state) { Object.assign(this.state, state); this.worker?.postMessage({ camp: 1, state }); }
  rest(resting) { this.resting = resting; this.wake(); }
  wake() { this.worker?.postMessage({ camp: 1, paused: document.hidden || !!this.resting }); }
  drop() {
    clearTimeout(this.timer); this.timer = 0;
    this.worker?.terminate(); this.canvas?.remove();
    this.worker = this.canvas = this.last = null; this.drawn = false;
  }
  stop() { this.drop(); this.state = {}; this.failures = 0; this.broken = this.unsupported; }
  fail(message) {
    console.warn("menu scene:", message); this.drop();
    if (++this.failures > RETRIES) this.broken = true;
    else this.timer = setTimeout(() => this.start(), 1000 * this.failures);
    this.onFailed();
    if (this.broken) this.settle(false);
  }
  stats() { return this.last && { ...this.last, built: this.built, opened: this.opened }; }
}
