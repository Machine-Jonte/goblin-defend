// Players for the balance runs: the game's own bot with another plan. A plan says how
// it mazes, which towers it wants (and how much), what it researches and what it sends.
const { Bot } = require("../src/rules/bot.js");
const { TOWERS, sellValue } = require("../src/rules/config.js");
const { towerUnlocked } = require("../src/rules/research.js");
const { mazeAStar, distanceField, cellIndex, FAR } = require("../src/rules/path.js");
const { START, GOAL } = require("../src/rules/config.js");

const start = cellIndex(START.c, START.r), goal = cellIndex(GOAL.c, GOAL.r);
function pathLength(blocked, checkpoints) {
  let at = start, length = 0;
  for (const next of [...checkpoints, goal]) {
    const leg = mazeAStar(blocked, at, next);
    if (!leg.length) return 0;
    length += leg.length - 1, at = next;
  }
  return length;
}
// Walls across the board every `step` rows from `first`, open at alternating ends,
// less the cells that rocks, checkpoints or the way out keep free.
function rows(obstacles, checkpoints, first, step, right) {
  const blocked = obstacles.slice(), cells = [];
  for (let r = first, n = 0; r < 14; r += step, n++) {
    const gap = (n % 2 === 0) === right ? 10 : 0;
    for (let i = 1; i < 11; i++) {
      const c = gap ? 10 - i : i, cell = cellIndex(c, r);
      if (blocked[cell] || checkpoints.includes(cell)) continue;
      blocked[cell] = 1;
      const away = distanceField(blocked);
      if (away[start] >= FAR || checkpoints.some(point => away[point] >= FAR)) blocked[cell] = 0;
      else cells.push(cell);
    }
  }
  return { cells, length: pathLength(blocked, checkpoints) };
}
const mazes = {
  // What a player gets who looks at the map first: the longest way of these.
  tight({ obstacles, checkpoints }) {
    const tried = [];
    for (const step of [2, 3]) for (const first of [1, 2, 3]) for (const right of [true, false]) tried.push(rows(obstacles, checkpoints, first, step, right));
    return tried.sort((a, b) => b.length - a.length)[0].cells;
  },
  wide: ({ obstacles, checkpoints }) => rows(obstacles, checkpoints, 3, 4, true).cells,
  open: () => [],
  // The one the game's bots build on every map.
  usual: () => null
};

class Strategist extends Bot {
  constructor(field, plan, seed) {
    super(field, { level: "hard", seed });
    this.wants = plan;
    this.lines = mazes[plan.maze || "tight"](field);
    this.how = {
      think: .6, sends: 1, trains: .4, scouts: false, answers: 1, actions: 2, slip: 0, barricades: true, swaps: 1, studies: .35, spread: 1,
      ...plan.skill, roster: Object.keys(plan.towers)
    };
  }
  get skill() { return this.how || super.skill; }
  get studies() { return this.wants.research; }
  get liking() { return { weights: this.wants.sends, spell: this.wants.spell }; }
  get walls() { return this.lines || super.walls; }
  nextResearch() {
    const { researched } = this.f;
    return this.wants.research.find(key => !researched.has(key));
  }
  worth(type, ...rest) {
    return super.worth(type, ...rest) * (this.wants.towers[type] ?? (type === "watch" ? .6 : 0));
  }
  // Without walls to swap, towers go wherever they cover most of the way.
  options(route) {
    const out = super.options(route), f = this.f;
    if (this.wants.maze !== "open" && this.wants.maze !== "wide") return out;
    const way = new Set(route.map(([c, r]) => cellIndex(c, r))), towers = [...f.towers.values()], spots = [];
    for (let r = 1; r < 14; r++) for (let c = 0; c < 11; c++) if (!way.has(cellIndex(c, r)) && !f.blocked[cellIndex(c, r)]) spots.push([c, r, this.cover(c, r, 3, route)]);
    spots.sort((a, b) => b[2] - a[2]);
    for (const [c, r] of spots.slice(0, 5)) for (const type of ["watch", ...this.how.roster]) {
      if (!towerUnlocked(f.researched, type)) continue;
      const cost = TOWERS[type].lv[0].cost, gain = this.worth(type, 0, c, r, route, towers);
      if (gain > 0) out.push({ cost, worth: gain / cost, run: () => !!f.build(c, r, type) });
    }
    return out.sort((a, b) => b.worth - a.worth);
  }
}
module.exports = { Strategist, mazes, pathLength };
