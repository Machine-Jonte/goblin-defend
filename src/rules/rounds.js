// The loop of a match: a sending phase, the wave, and the next sending phase as soon
// as every board is clear. The match and the tools that play without a screen both
// step it.
import { ROUND_SECONDS } from "./config.js";

export class Rounds {
  // `until` is when the queued waves set out. It is null while one is fought.
  constructor(until = 0) { this.until = until; }
  // `fields` are the boards still in the game, all at time T. With `ready` nobody
  // needs the rest of the sending phase. True when the waves have just set out.
  step(T, fields, ready = false) {
    if (this.until === null && fields.every(field => !field.left)) this.until = T + ROUND_SECONDS;
    if (this.until === null || T < this.until && !ready) return false;
    this.until = null;
    for (const field of fields) field.endRound();
    return true;
  }
}
