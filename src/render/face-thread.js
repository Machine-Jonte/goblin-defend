// The page's side of the live portraits: <unit-face unit="orc" look="0">, wherever the HUD
// shows a creature's face. One worker draws all that are in sight (face-worker.js). It is
// asked for one picture at a time, so nothing piles up on a slow phone, and not at all while
// no face is in sight. Without a worker or WebGL, or with reduced motion, a still stays.
import workerCode from "./thread-bundle.txt" with { type: "text" };
import { FACES } from "./face-rig.js";
import { facePicture } from "./unit-portrait.js";
import { initialQuality } from "./quality.js";

const RATE = { high: 18, medium: 15, low: 10 }, SIZES = [64, 96, 128, 176, 240], MOST = 12, IDLE = 20000;
// The size a face is drawn at: the next one up from the pixels it takes on the screen.
export const faceSize = (css, ratio, most = 240) => Math.min(most, SIZES.find(size => size >= css * ratio - 6) || SIZES.at(-1));

export class FaceDrawer {
  constructor() {
    this.faces = new Set(); this.pending = 0; this.timer = 0;
    this.quality = initialQuality(); this.gap = 1000 / RATE[this.quality]; this.most = this.quality === "low" ? 128 : 240;
    this.costs = []; this.slow = 0; this.drawn = 0;
    this.reduced = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
    this.broken = !(globalThis.Worker && globalThis.OffscreenCanvas?.prototype.transferToImageBitmap && globalThis.IntersectionObserver);
    if (this.broken) return;
    this.sight = new IntersectionObserver(seen => { for (const { target, isIntersecting } of seen) target.seen = isIntersecting; this.wake(); });
    document.addEventListener("visibilitychange", () => this.wake());
    this.reduced?.addEventListener?.("change", () => this.wake());
  }
  add(face) { if (!this.broken) this.faces.add(face), this.sight.observe(face); }
  remove(face) { if (!this.broken && this.faces.delete(face)) face.seen = false, this.sight.unobserve(face), this.wake(); }
  wake() {
    if (this.pending || this.timer || this.broken) return;
    if (document.hidden || this.reduced?.matches || ![...this.faces].some(face => face.seen)) {
      // Nobody looks: after a while the worker and its memory go too.
      this.rest ||= setTimeout(() => { this.rest = 0; this.stop(); }, IDLE);
      return;
    }
    clearTimeout(this.rest), this.rest = 0;
    this.timer = setTimeout(() => { this.timer = 0; this.ask(); }, Math.max(0, (this.due || 0) - performance.now()));
  }
  start() {
    const url = URL.createObjectURL(new Blob([workerCode], { type: "text/javascript" })), worker = this.worker = new Worker(url);
    worker.onerror = event => this.fail(event.message);
    worker.onmessage = ({ data }) => {
      if (worker !== this.worker) return data.picture?.close();
      if (this.url) URL.revokeObjectURL(this.url), this.url = "";
      data.faces === "drawn" ? this.show(data) : this.fail(data.error);
    };
    this.url = url;
    worker.postMessage({ faces: "start", quality: this.quality });
  }
  ask() {
    const now = performance.now(), wanted = new Map();
    for (const face of this.faces) {
      if (!face.seen) continue;
      const key = face.key, size = faceSize(face.clientWidth, Math.min(2, devicePixelRatio || 1), this.most);
      if (wanted.has(key) ? wanted.get(key)[2] < size : wanted.size < MOST) wanted.set(key, [face.unit, face.look, size]);
    }
    if (document.hidden || !wanted.size) return this.wake();
    this.list = [...wanted.values()], this.pending = now, this.due = now + this.gap;
    try { if (!this.worker) this.start(); } catch (error) { return this.fail(error.message); }
    this.worker.postMessage({ faces: "draw", list: this.list, t: now / 1000 });
  }
  show({ picture, tall, ms, triangles }) {
    const from = performance.now(), tiles = new Map();
    let x = 0;
    for (const [unit, look, size] of this.list) tiles.set(unit + "." + look, [x, tall - size, size]), x += size;
    for (const face of this.faces) if (face.seen && tiles.has(face.key)) face.paint(picture, ...tiles.get(face.key));
    // Kept for a face that is put up anew, as the HUD does when training changes.
    this.picture?.close(), this.picture = picture, this.tiles = tiles;
    const took = from - this.pending;
    this.pending = 0, this.drawn++;
    this.costs.push([ms, took, performance.now() - from]);
    if (this.costs.length > 120) this.costs.shift();
    this.triangles = triangles;
    // A device that needs long for a picture gets fewer of them, and then smaller ones.
    if (this.drawn > 10) this.slow = took > 45 ? this.slow + 1 : Math.max(0, this.slow - .25);
    if (this.slow > 12) this.slow = 0, this.gap < 160 ? this.gap *= 1.4 : this.most = 96;
    this.wake();
  }
  // What was last seen of a look, so that a new element does not begin with an older picture.
  again(face) {
    const tile = this.tiles?.get(face.key);
    if (tile) face.paint(this.picture, ...tile);
    return !!tile;
  }
  stop() {
    this.worker?.terminate(), this.picture?.close();
    this.worker = this.picture = this.tiles = null, this.pending = 0;
  }
  fail(message) {
    console.warn("live portraits:", message);
    clearTimeout(this.timer), clearTimeout(this.rest), this.timer = this.rest = 0;
    this.stop(), this.broken = true, this.sight.disconnect();
    for (const face of this.faces) face.still();
  }
  // Milliseconds in the worker, there and back, and on the page: the middle and the slow end.
  stats() {
    const at = (k, part) => +([...this.costs].map(cost => cost[k]).sort((a, b) => a - b)[Math.floor(this.costs.length * part)] || 0).toFixed(2);
    return { drawn: this.drawn, faces: this.list?.length, sizes: this.list?.map(face => face[2]), triangles: this.triangles, fps: +(1000 / this.gap).toFixed(1), worker: [at(0, .5), at(0, .95)], trip: [at(1, .5), at(1, .95)], page: [at(2, .5), at(2, .95)], broken: this.broken };
  }
}

let drawer;
export const faceDrawer = () => drawer ||= new FaceDrawer();
// The tests read the HUD without a page around.
if (globalThis.customElements && !customElements.get("unit-face")) customElements.define("unit-face", class extends HTMLElement {
  static observedAttributes = ["unit", "look"];
  get unit() { return this.getAttribute("unit"); }
  get look() { return +this.getAttribute("look") || 0; }
  get key() { return this.unit + "." + this.look; }
  get drawer() { return faceDrawer(); }
  connectedCallback() {
    if (!this.canvas) this.canvas = document.createElement("canvas"), this.canvas.setAttribute("aria-hidden", "true"), this.append(this.canvas);
    this.begin();
    faceDrawer().add(this);
  }
  disconnectedCallback() { faceDrawer().remove(this); }
  attributeChangedCallback() { if (this.isConnected && this.canvas) this.begin(); }
  begin() { if (FACES[this.unit] && !faceDrawer().again(this)) this.still(); }
  still() { const picture = facePicture(this.unit, this.look); this.paint(picture, 0, 0, picture.width); }
  paint(from, x, y, size) {
    const { canvas } = this, pen = this.pen ||= canvas.getContext("2d");
    if (canvas.width !== size) canvas.width = canvas.height = size;
    else pen.clearRect(0, 0, size, size);
    pen.drawImage(from, x, y, size, size, 0, 0, size, size);
  }
});
export const unitFace = (unit, look) => `<unit-face unit="${unit}" look="${look}"></unit-face>`;
// Who a player is, by seat: one of the four, before the player's own color.
export const PLAYERS = ["goblin", "orc", "shaman", "troll"];
export const playerPortrait = seat => `<div class="pf player-portrait" role="img" aria-label="Player portrait">${unitFace(PLAYERS[(seat - 1) % 4], 0)}</div>`;
