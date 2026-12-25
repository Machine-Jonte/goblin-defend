// The waves of a solo game: wave n is what one opponent could send in round n,
// out of the same send gold. Every solo game gets the same waves, so scores compare.
import { UNITS, WAVE_LIMIT, sendAllowance } from "./config.js";
import { SPELL_COST, TRAINING_KEYS, trainedLevel, trainingCost, packSize } from "./training.js";

// They take turns. `units` are bought over and over in this order, and what is
// left buys runners; `trains` is what the wave's training goes into. A shaman
// walks in the middle.
const THEMES = [
  { name: "Slime swarm", tip: "Splash stops them.", units: ["slime"], trains: ["slime"] },
  { name: "Orcs", tip: "Strong single shots stop them.", units: ["orc"], trains: ["orc"] },
  { name: "Runners", tip: "Slow them down.", units: ["runner"], trains: ["runner"] },
  { name: "Runners and orcs", tip: "The quick ones come first.", units: ["runner", "runner", "orc"], trains: ["runner", "orc"] },
  { name: "Slimes and runners", tip: "Splash and slows together.", units: ["slime", "runner"], trains: ["spell", "slime", "runner"] },
  { name: "The whole camp", tip: "All its gold went into creatures.", units: ["slime", "runner", "orc", "runner"], shaman: true, trains: [] },
  { name: "Orcs with a shaman", tip: "Bring down the shaman.", units: ["orc"], shaman: true, trains: ["orc"] },
  { name: "A crowd around a shaman", tip: "Bring down the shaman.", units: ["slime", "orc"], shaman: true, trains: ["shaman", "slime", "orc"] }
];
const SPELL = "shield";
const FIRST_TRAINING = 3;
const TRAINING_SHARE = .3;

const waves = [];
function train(trained, units, gold) {
  let spent = 0;
  if (units.includes("spell") && !trained.spell) trained.spell = SPELL, spent += SPELL_COST;
  // The cheapest first, which keeps the levels of a unit close together.
  for (;;) {
    let best = null;
    for (const key of TRAINING_KEYS) {
      const cost = trainingCost(trained, key);
      if (!key.startsWith("spell.") && units.includes(key.split(".")[0]) && cost !== null && cost <= gold - spent && (!best || cost < best.cost)) best = { key, cost };
    }
    if (!best) return spent;
    trained[best.key] = trainedLevel(trained, best.key) + 1, spent += best.cost;
  }
}
function nextWave(round, before) {
  const { name, tip, units, shaman, trains } = THEMES[(round - 1) % THEMES.length], trained = {...before};
  let gold = sendAllowance(round);
  if (round >= FIRST_TRAINING) gold -= train(trained, trains, gold * TRAINING_SHARE);
  if (shaman) gold -= UNITS.shaman.cost;
  const order = [];
  let creatures = shaman ? 1 : 0;
  const buy = unit => {
    const pack = packSize(unit, trained);
    if (UNITS[unit].cost > gold || creatures + pack > WAVE_LIMIT) return false;
    order.push(unit), gold -= UNITS[unit].cost, creatures += pack;
    return true;
  };
  for (let i = 0, missed = 0; missed < units.length; i++) missed = buy(units[i % units.length]) ? 0 : missed + 1;
  while (buy("runner"));
  if (shaman) order.splice(Math.ceil(order.length / 2), 0, "shaman");
  const groups = [];
  for (const unit of order) {
    if (groups.at(-1)?.[0] === unit) groups.at(-1)[1]++;
    else groups.push([unit, 1]);
  }
  return { name, tip, units: groups, trained };
}
// The wave that sets out when round `round` ends: `units` as [unit, how many] in
// walking order, `trained` as a Training Ground would have it.
export function soloWave(round) {
  while (waves.length < round) waves.push(nextWave(waves.length + 1, waves.at(-1)?.trained || {}));
  return waves[round - 1];
}
// How many creatures of each unit are in it.
export function waveCounts({ units, trained }) {
  const counts = new Map();
  for (const [unit, count] of units) counts.set(unit, (counts.get(unit) || 0) + count * packSize(unit, trained));
  return counts;
}
