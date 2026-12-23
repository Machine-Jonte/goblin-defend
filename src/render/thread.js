import workerCode from "./thread-bundle.txt" with { type: "text" };
import {SceneStream} from "./scene-stream.js";

export class RenderThread {
  constructor(canvas) { this.canvas = canvas; this.busy = false; }
  start(world) {
    if (this.worker) return;
    this.world = world;
    this.canvas.width = Math.round(world.w * world.pixelRatio());
    this.canvas.height = Math.round(world.h * world.pixelRatio());
    const url = URL.createObjectURL(new Blob([workerCode], {type: "text/javascript"}));
    this.worker = new Worker(url);
    this.worker.onerror = event => { this.error = event.message; this.fallback(); };
    this.stream = new SceneStream(world.scene);
    this.frames = 0;
    this.worker.onmessage = event => {
      const data = event.data;
      if (data.capabilities) { this.capabilities = data.capabilities; return; }
      if (data.progress) { this.progress = data; return; }
      if (data.profile) { (this.profileDraws ||= []).push(data.profile); return; }
      if (data.ready) { URL.revokeObjectURL(url); clearTimeout(this.startupTimer); this.ready = true; return; }
      clearTimeout(this.watchdog);
      this.busy = false;
      if (data.buffer) this.buffer = data.buffer;
      this.stream.recycle(data.extras);
      this.stream.forget(data.retired);
      if (data.width) this.size = {width: data.width, height: data.height};
      this.lastDrawMs = data.ms;
      this.timing = data.timing;
      this.calls = data.calls;
      this.triangles = data.triangles;
      if (data.error) { this.error = data.error; this.fallback(); }
      else { this.frames++; this.error = undefined; }
    };
    try {
      const surface = this.canvas.transferControlToOffscreen();
      this.transferred = true;
      this.worker.postMessage({canvas: surface, width: world.w, height: world.h, ratio: world.pixelRatio(),
        quality: world.quality, profileGraphics: globalThis.__profileArenaGraphics === true,
        profileReference: globalThis.__profileArenaReference === true}, [surface]);
      this.startupTimer = setTimeout(() => { if (!this.ready) { this.error = "Render worker startup timed out"; this.fallback(); } }, 15000);
    } catch (error) { this.error = String(error); this.fallback(); }
  }
  fallback() {
    this.world.renderFallbackReason = this.error || "Render worker stopped";
    console.warn("Arena renderer fallback:", this.world.renderFallbackReason);
    clearTimeout(this.startupTimer);
    clearTimeout(this.watchdog);
    this.worker?.terminate();
    this.busy = false;
    const world = this.world;
    if (!world) return;
    // A transferred canvas cannot acquire a page context again.
    const canvas = this.canvas.cloneNode(false);
    this.canvas.replaceWith(canvas);
    world.displayCanvas = world.renderSurface = canvas;
    world.renderThread = null;
    world.workerDrawing = false;
    world._renderer = null;
    this.stream?.dispose();
    world.resize();
    world.needsRender = true;
  }
  resize(world) {
    if (!this.transferred) {
      this.canvas.width = Math.round(world.w * world.pixelRatio());
      this.canvas.height = Math.round(world.h * world.pixelRatio());
    }
    this.size = undefined;
  }
  async render(world) {
    if (this.busy || !this.ready) return false;
    this.busy = true;
    try {
      const state = this.stream.capture(this.buffer, world);
      this.buffer = null;
      const events = await this.stream.events();
      const transfers = [state.buffer, ...events.transfers];
      for (const extra of state.extras) {
        for (const name of ["instanceMatrix", "instanceColor"]) if (extra[name]) transfers.push(extra[name].buffer);
        for (const array of Object.values(extra.attributes || {})) transfers.push(array.buffer);
      }
      this.worker.postMessage({...events, transfers: undefined, ...state,
        camera: {matrix: world.camera.matrix.elements, projection: world.camera.projectionMatrix.elements,
          near: world.camera.near, far: world.camera.far},
        width: world.w, height: world.h, ratio: world.pixelRatio(), quality: world.quality,
        seaTime: world.seaTime?.value, windTime: world.portalTime?.value, exitZ: world.exitPortal.position.z + .7}, transfers);
      this.watchdog = setTimeout(() => { if (this.busy) { this.error = "Render worker draw timed out"; this.fallback(); } }, 15000);
      return true;
    } catch (error) { this.error = String(error); this.fallback(); return false; }
  }
}
