// The loop of a match. With several players the waves follow each other: the next sets
// out as soon as every board is clear, but never within ROUND_SECONDS of the last. Alone,
// a sending phase of that length lies between them. The match and the tools that play
// without a screen both step it.
import { ROUND_SECONDS, WAVE_PAUSE } from "./config.js";

export class Rounds {
  // `until` is when the queued waves set out, null while one is fought; `since` is when
  // the last ones did.
  constructor({chained = false} = {}) { this.until = this.since = 0, this.chained = chained; }
  // `fields` are the boards still in the game, all at time T. With `ready` nobody
  // needs the rest of the sending phase. True when the waves have just set out.
  step(T, fields, ready = false) {
    if (this.until === null && fields.every(field => !field.left))
      this.until = this.chained ? Math.max(T + WAVE_PAUSE, this.since + ROUND_SECONDS) : T + ROUND_SECONDS;
    if (this.until === null || T < this.until && !ready) return false;
    this.until = null, this.since = T;
    for (const field of fields) field.endRound();
    return true;
  }
}
