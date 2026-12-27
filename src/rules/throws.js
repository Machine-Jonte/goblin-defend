// The Troll's throw: it stops at a tile of the way in that its player chose and throws
// goblins over the towers, to a later stretch of the way. A throw only moves them: they still
// have to visit every checkpoint, in order.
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

// The way in, tile by tile with the leg it belongs to, and the last tile a throw may land on
// in each leg: its checkpoint, or the exit.
function wayOf(field) {
  if (field.throwWay?.of === field.legDist) return field.throwWay;
  let leg = 0;
  const way = field.route().map(([c, r]) => {
    while (leg < field.checkpoints.length && field.checkpoints[leg] === cellIndex(c, r)) leg++;
    return { c, r, leg };
  });
  const ends = way.reduce((ends, { leg }, i) => (ends[leg] = Math.min(i + 1, way.length - 1), ends), []);
  return field.throwWay = { of: field.legDist, way, ends, places: null };
}
// Every throw there is from tile `i` of the way: {at, leg, to, gain, far}, cells as [c, r],
// `gain` the tiles it saves and `far` how many tiles into the way it is. A goblin lands on a
// later tile of the way, in reach, and never past the checkpoint it has yet to visit.
function throwsFrom({ way, ends }, i) {
  const at = way[i], list = [];
  for (let j = i + 1; j <= ends[at.leg]; j++) if (Math.hypot(way[j].c - at.c, way[j].r - at.r) <= THROW_REACH) list.push({ at: [at.c, at.r], leg: at.leg, to: [way[j].c, way[j].r], gain: j - i, far: i });
  return list;
}
// The throws worth making, one for each place, as far as it reaches, in walking order. The
// bots, the solo waves and the automatic pick choose from these.
export function throwPlaces(field) {
  const all = wayOf(field);
  return all.places ||= all.way.map((_, i) => throwsFrom(all, i).at(-1)).filter(place => place?.gain >= LEAST_GAIN);
}
// What a player can pick by hand: any tile of the way with one to land on, and from tile
// `at` every tile to land on.
export function throwTiles(field, at) {
  const all = wayOf(field), here = all.way.map((_, i) => throwsFrom(all, i)).filter(list => list.length);
  const tiles = at ? here.filter(([first]) => String(first.at) === String(at)).flatMap(list => list.map(({ to }) => to)) : here.map(([first]) => first.at);
  return [...new Map(tiles.map(tile => [String(tile), tile])).values()];
}
// Where a Troll told to throw at `spot` does so: the nearest place to it, as the way may
// have changed since, and of those only what is still ahead of `troll` once it is on its way.
// With `land` the player picked both ends, and it takes the throw nearest to that, however
// little it saves.
// Without a spot (a solo wave, or nothing picked) it takes the best one that goblins get to in
// time when they wait THROW_LEAD seconds.
export const THROW_LEAD = 10;
const away = ([c, r], [x, y]) => Math.hypot(c - x, r - y);
export function throwPlace(field, spot, troll, land) {
  const ahead = place => !troll || place.leg > troll.leg || place.leg === troll.leg && field.wayLeft(...place.at, place.leg) <= field.wayLeft(troll.tc, troll.tr, troll.leg);
  if (land) {
    const all = wayOf(field);
    return all.way.flatMap((_, i) => throwsFrom(all, i)).filter(ahead).reduce((best, place) => !best || nearer(place, best, spot, land) ? place : best, null);
  }
  const worth = spot ? ({ at }) => -away(at, spot) : ({ gain }) => gain;
  return throwPlaces(field).filter(place => ahead(place) && (spot || goblinWait(place) <= THROW_LEAD)).reduce((best, place) => !best || worth(place) > worth(best) ? place : best, null);
}
// Whether one throw is nearer to the picked one than another: where it is thrown from counts
// first, then where it lands, then what it saves.
function nearer(one, other, spot, land) {
  return (away(one.at, spot) - away(other.at, spot) || away(one.to, land) - away(other.to, land) || other.gain - one.gain) < 0;
}
// The throw of a Troll that stands at `place`, as the way is now.
export function throwNow(field, { at, leg, land }) {
  if (!land) return throwPlaces(field).find(place => place.leg === leg && String(place.at) === String(at));
  const all = wayOf(field), i = all.way.findIndex(cell => cell.leg === leg && cell.c === at[0] && cell.r === at[1]);
  return i < 0 ? undefined : throwsFrom(all, i).reduce((best, place) => !best || nearer(place, best, at, land) ? place : best, undefined);
}
// How long goblins that set out right after a Troll have to wait so as not to be past the
// place before it: they are twice as fast.
export const goblinWait = ({ far }) => Math.ceil(far * (1 / UNITS.troll.speed - 1 / UNITS.goblin.speed) / WAIT_STEP) * WAIT_STEP;
