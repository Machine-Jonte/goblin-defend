// How much a set of towers stops for its gold: the same maze, the same budget, and
// creatures made tougher until half of what they carry gets through.
const { Field } = require("../src/rules/field.js");
const { matchObstacles, matchCheckpoints } = require("../src/rules/catalog.js");
const { TOWERS, sellValue } = require("../src/rules/config.js");
const { RESEARCH_KEYS } = require("../src/rules/research.js");
const { unitStats, lookOf } = require("../src/rules/training.js");
const { UNITS } = require("../src/rules/config.js");
const { mazes } = require("./strategies.cjs");
const { Bot } = require("../src/rules/bot.js");

const WAVES = {
  goblins: [["goblin", 15]], orcs: [["orc", 5]], trolls: [["troll", 2], ["goblin", 3]],
  mixed: [["goblin", 6], ["orc", 2], ["troll", 1], ["goblin", 3]]
};
// `towers` gives each type its share of the gold; `top` is the highest level allowed.
function build(field, towers, budget, top) {
  field.gold = 1e9;
  for (const cell of mazes.tight(field)) field.build(cell % 11, Math.floor(cell / 11), "barricade");
  const judge = new Bot(field, { level: "hard", seed: 1 }), route = field.route(), spent = {};
  let gold = budget;
  const types = Object.keys(towers), full = new Set();
  while (full.size < types.length) {
    const type = types.filter(key => !full.has(key)).sort((a, b) => (spent[a] || 0) / towers[a] - (spent[b] || 0) / towers[b])[0];
    const all = [...field.towers.values()], options = [];
    for (const tower of all) {
      if (tower.type === type && tower.lvl < top) options.push([field.upgradeCost(tower), judge.worth(type, tower.lvl + 1, tower.c, tower.r, route, all) - judge.worth(type, tower.lvl, tower.c, tower.r, route, all), () => field.upgrade(tower.c, tower.r)]);
      if (tower.type === "barricade") options.push([TOWERS[type].lv[0].cost, judge.worth(type, 0, tower.c, tower.r, route, all), () => field.build(tower.c, tower.r, type)]);
    }
    const best = options.filter(([cost]) => cost <= gold).sort((a, b) => b[1] / b[0] - a[1] / a[0])[0];
    if (!best) { full.add(type); continue; }
    best[2](), gold -= best[0], spent[type] = (spent[type] || 0) + best[0];
  }
  return budget - gold;
}
function share(seed, towers, budget, top, wave, tougher) {
  const obstacles = matchObstacles(seed, .1), checkpoints = matchCheckpoints(seed, obstacles);
  const field = new Field(1, { obstacles, checkpoints, researched: RESEARCH_KEYS });
  build(field, towers, budget, top);
  field.lives = 1e9;
  field.receiveWave(WAVES[wave], 2, 0, {});
  let all = 0;
  for (const { spec } of field.queue) spec.hp = Math.round(spec.hp * tougher), spec.armor = Math.round(spec.armor * tougher), all += spec.lives;
  for (let n = 0; n < 30 * 240 && (field.queue.length || field.creeps.length); n++) field.step();
  return (1e9 - field.lives) / all;
}
// The toughness it holds, against the first round's creatures.
function strength({ seed, towers, budget, top = 4, wave = "mixed" }) {
  let low = .1, high = .2;
  while (share(seed, towers, budget, top, wave, high) < .5 && high < 5000) low = high, high *= 2;
  for (let n = 0; n < 4; n++) { const middle = Math.sqrt(low * high); if (share(seed, towers, budget, top, wave, middle) < .5) low = middle; else high = middle; }
  return Math.sqrt(low * high);
}
module.exports = { strength, build, WAVES };
