// The Troll's throw: it stops at a tile of the way in that its player chose and throws
// goblins over the towers, to a later stretch of the way.
import { UNITS } from "./config.js";
import { WAIT_STEP } from "./orders.js";
import { cellIndex } from "./path.js";

// How far it throws, in tiles, how many goblins, and how long it stands there at most:
// whatever comes late or never, it then walks on, so that no round can hang on it.
export const THROW_REACH = 3.2;
export const THROWS = 4;
export const THROW_WAIT = 30;
// The time a goblin is in the air, and that between two throws.
export const FLIGHT = .9;
export const THROW_EVERY = .5;
// Fewer tiles saved than this and it does not stop at all.
const LEAST_GAIN = 4;

// Every place on the way of `field` a throw is worth it, in walking order: {at, leg, to,
// toLeg, gain, far}, cells as [c, r]; `far` tiles into the way. A goblin lands as far along the way as the throw reaches.
export function throwPlaces(field) {
  if (field.throwWay === field.legDist && field.throwList) return field.throwList;
  let leg = 0;
  const way = field.route().map(([c, r]) => {
    while (leg < field.checkpoints.length && field.checkpoints[leg] === cellIndex(c, r)) leg++;
    return { c, r, leg };
  });
  const places = [];
  way.forEach((at, i) => {
    let j = way.length - 1;
    while (j > i && Math.hypot(way[j].c - at.c, way[j].r - at.r) > THROW_REACH) j--;
    if (j - i >= LEAST_GAIN) places.push({ at: [at.c, at.r], leg: at.leg, to: [way[j].c, way[j].r], toLeg: way[j].leg, gain: j - i, far: i });
  });
  field.throwWay = field.legDist;
  return field.throwList = places;
}
// Where a Troll told to throw at `spot` does so: the nearest place to it, as the way may
// have changed since. Without a spot (a solo wave) it takes the best one that goblins get to
// in time when they wait THROW_LEAD seconds.
export const THROW_LEAD = 10;
export function throwPlace(field, spot) {
  const worth = spot ? ({ at: [c, r] }) => -Math.hypot(c - spot[0], r - spot[1]) : ({ gain }) => gain;
  return throwPlaces(field).filter(place => spot || goblinWait(place) <= THROW_LEAD).reduce((best, place) => !best || worth(place) > worth(best) ? place : best, null);
}
// How long goblins that set out right after a Troll have to wait so as not to be past the
// place before it: they are twice as fast.
export const goblinWait = ({ far }) => Math.ceil(far * (1 / UNITS.troll.speed - 1 / UNITS.goblin.speed) / WAIT_STEP) * WAIT_STEP;
