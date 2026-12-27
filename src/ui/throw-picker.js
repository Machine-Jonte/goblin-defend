// The player's part of a throw: where each throwing Troll of the wave stands and where its
// goblins come down, picked on the board of a rival. Until something is picked the Troll finds
// the best throw itself.
import { WAVE_WAIT, ordersOf, waveWait } from "../rules/orders.js";
import { goblinWait, throwPlace, throwTiles } from "../rules/throws.js";

// How far beside a lit tile a tap still counts for it, in tiles.
const NEAR = 1.5;
const throwing = entry => ordersOf(entry).job === "throw";
// Which throwing group of the wave this is, from 1, or 0 for one that does not throw.
export const throwNumber = (outbox, at) => throwing(outbox[at]) ? outbox.slice(0, at + 1).filter(throwing).length : 0;

export class ThrowPicker {
  // `step` is what a tap on the board picks: "from", "land" or nothing. `news` waits for the
  // next frame, when the board that is looked at is there: "fit" also sets the goblins' wait.
  constructor(queue) { this.queue = queue, this.step = null, this.news = null; }
  get entry() { const { picked, field } = this.queue; return picked && field.outbox[picked.at]; }
  get on() { return !!this.entry && throwing(this.entry); }
  placeOf(entry, board) { const { spot, land } = ordersOf(entry); return throwPlace(board, spot, null, land); }
  start(step = this.on ? "from" : null, news = "tell") { this.step = step, this.news = news; }
  give(spot, land) {
    const { at, unit } = this.queue.picked;
    this.queue.change(at, unit, { job: "throw", spot, land });
    this.queue.show(this.queue.field, true);
  }
  // One of the panel's buttons.
  press(what) {
    if (what === "auto") this.give(), this.start(null, "fit");
    else this.start(what);
    this.queue.show(this.queue.field, true);
  }
  tiles(board) {
    if (!this.on || !this.step) return [];
    const place = this.step === "land" && this.placeOf(this.entry, board);
    if (place === null) this.step = "from";
    return throwTiles(board, place?.at);
  }
  tap(cell, board) {
    const { act } = this.queue;
    if (!this.on) return act.hint("Tap Throw goblins first: this Troll only walks.");
    if (!this.step) return act.hint("Tap From or Landing to change this throw.");
    const away = ([c, r]) => cell ? Math.hypot(c - cell.c, r - cell.r) : Infinity;
    const tile = this.tiles(board).reduce((best, one) => away(one) < Math.min(NEAR + .01, best ? away(best) : Infinity) ? one : best, null);
    if (!tile) return act.hint(this.step === "land" ? "Tap a lit tile: on the way, in reach, and not past the next checkpoint." : "Tap a lit tile on the way.");
    if (this.step === "land") {
      const { at, to } = throwPlace(board, this.placeOf(this.entry, board).at, null, tile);
      this.give(at, to), this.start(null, "fit");
    } else {
      // As far as it reaches, until a landing is picked.
      const far = throwTiles(board, tile).map(land => throwPlace(board, tile, null, land)).reduce((best, place) => place.gain > best.gain ? place : best);
      this.give(far.at, far.to), this.start("land", "fit");
    }
    this.queue.show(this.queue.field, true);
  }
  // What to draw on the board, once a frame: every throw of the wave and the tiles to tap.
  drawn(board) {
    const { field: { outbox }, picked } = this.queue;
    if (this.news && this.on) this.tell(board, this.news === "fit" && this.fit(board));
    this.news = null;
    const throws = outbox.flatMap((entry, at) => {
      const place = throwing(entry) && this.placeOf(entry, board);
      return place ? [{ at: place.at, to: place.to, n: throwNumber(outbox, at), on: at === picked?.at }] : [];
    });
    return { throws, tiles: this.tiles(board), step: this.step };
  }
  // The next goblins behind the picked Troll wait so long that they come to every Troll that
  // throws in front of them once it stands there. Tells how long, if there are any.
  fit(board) {
    const { field: { outbox }, picked, act } = this.queue;
    const goblins = outbox.findIndex(([unit], i) => i > picked.at && unit === "goblin");
    if (goblins < 0) return null;
    const now = ordersOf(outbox[goblins]).wait || 0;
    const needs = outbox.slice(0, goblins).map((entry, i) => {
      const place = throwing(entry) && this.placeOf(entry, board);
      return place ? goblinWait(place) - waveWait(outbox.slice(i + 1, goblins)) : 0;
    });
    const wait = Math.min(Math.max(0, ...needs), WAVE_WAIT - waveWait(outbox) + now);
    if (wait !== now) act.arrange(goblins, "goblin", { wait });
    return wait;
  }
  tell(board, wait) {
    const { field: { outbox }, picked, act } = this.queue, place = this.placeOf(this.entry, board), auto = !ordersOf(this.entry).spot;
    const next = this.step === "from" ? " Tap a lit tile to throw from there." : this.step === "land" ? " Tap a lit tile to land there." : "";
    if (!place) return act.hint(`No throw saves enough here for the Troll to stop by itself.${next}`);
    const behind = outbox.some(([unit], i) => i > picked.at && unit === "goblin");
    act.hint(`${auto ? "Auto: goblins" : "Goblins"} skip ${place.gain} tile${place.gain > 1 ? "s" : ""}.${next || (!behind ? " Put goblins behind the Troll." : wait ? ` They set out ${wait}s later, to meet it there.` : "")}`);
  }
}
