// Where the Shamans of a player cast: circles on the rivals' boards, each with its spell, that
// the player lays out beforehand. They count on every rival's board alike and stay until they
// are changed. With none, a Shaman casts by itself as it walks.
import { TOWERS } from "./config.js";
import { SPELLS, SPELL_KEYS } from "./training.js";

export const MARK_LIMIT = 3;
// How far from the middle of its tile a circle reaches, in tiles.
export const MARK_REACH = 1.5;
// A spell kept for its circle is this much stronger than one cast in passing.
export const MARK_POWER = 1.5;
// Two circles for the same board are laid out no nearer than this when nobody picks them.
const MARKS_APART = 3;

const onBoard = (c, r) => Number.isInteger(c) && Number.isInteger(r) && c >= 0 && c < 11 && r >= 0 && r < 15;
// `marks` is a list of [spell, c, r].
export function whyNotMark(trained, marks) {
  if (!Array.isArray(marks) || marks.length > MARK_LIMIT) return `a Shaman has only ${MARK_LIMIT} circles`;
  for (const mark of marks) {
    if (!Array.isArray(mark) || mark.length !== 3 || !Object.hasOwn(SPELLS, mark[0])) return "unknown spell";
    if (!onBoard(mark[1], mark[2])) return "off the field";
    if (!trained[`spell.${mark[0]}`]) return "teach the Shaman this spell first";
  }
  return null;
}
export const spellsOf = trained => SPELL_KEYS.filter(spell => trained[`spell.${spell}`]);
export const inMark = ([, c, r], { x, y }) => Math.hypot(c + .5 - x, r + .5 - y) <= MARK_REACH;

// What the tiles of the way are like for creatures: how hard the towers around hit there, and
// how much they slow. Hidden traps are left out, as whoever asks may be a rival.
function dangers(field) {
  const towers = [...field.towers.values()].map(({ type, lvl, c, r }) => ({ c, r, ...TOWERS[type].lv[lvl] })).filter(level => level.dmg);
  const seen = new Set();
  return field.route().filter(([c, r]) => !seen.has(r * 11 + c) && seen.add(r * 11 + c)).map(([c, r], i) => {
    const near = towers.filter(tower => Math.hypot(tower.c - c, tower.r - r) <= tower.range);
    return { c, r, i, fire: near.reduce((sum, { dmg, cd }) => sum + dmg / (cd || 1), 0), slows: near.filter(({ slow, poisonSlow }) => slow || poisonSlow).length };
  });
}
// Good circles for these spells on this board: haste and shields where it hits hardest, the
// Free Step where it slows, Mending just behind the worst of it. `rand` keeps two players from
// always coming to the same ones; `avoid` are Spell Breakers they know of, as [c, r].
export function goodMarks(field, spells, { count = MARK_LIMIT, rand = () => 0, avoid = [] } = {}) {
  const way = dangers(field), marks = [];
  if (!way.some(({ fire }) => fire) || !spells.length) return marks;
  const around = (cell, value) => way.reduce((sum, other) => sum + (Math.hypot(other.c - cell.c, other.r - cell.r) <= MARK_REACH ? value(other) : 0), 0);
  const most = way.map(cell => ({ ...cell, hits: around(cell, ({ fire }) => fire), slowed: around(cell, ({ slows }) => slows) }));
  const behind = cell => most[Math.max(0, cell.i - 4)].hits;
  const worth = { haste: cell => cell.hits, shield: cell => cell.hits, heal: cell => behind(cell) + cell.hits * .5, ward: cell => cell.slowed ? cell.hits * .2 + cell.slowed : 0 };
  for (let n = 0; n < count; n++) {
    const spell = spells[n % spells.length];
    const free = most.filter(cell => worth[spell](cell) > 0 && marks.every(([, c, r]) => Math.hypot(c - cell.c, r - cell.r) >= MARKS_APART) &&
      avoid.every(([c, r]) => Math.hypot(c - cell.c, r - cell.r) > TOWERS.breaker.lv[0].range + MARK_REACH));
    const best = free.sort((a, b) => worth[spell](b) - worth[spell](a))[Math.floor(rand() * Math.min(4, free.length))];
    if (best) marks.push([spell, best.c, best.r]);
  }
  return marks;
}
