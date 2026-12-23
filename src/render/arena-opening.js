// Keep the menu visible until a draw of the newly attached arena is acknowledged.
export class ArenaOpening {
  constructor(match, world) {
    this.match = match;
    this.thread = world.renderThread;
    this.frames = this.thread ? this.thread.frames + (this.thread.busy ? 1 : 0) : 0;
  }
  completed(world, drawn) {
    const thread = world.renderThread;
    if (thread) return thread === this.thread && thread.frames > this.frames;
    // Worker fallback must draw into its replacement canvas before opening.
    return drawn;
  }
}
