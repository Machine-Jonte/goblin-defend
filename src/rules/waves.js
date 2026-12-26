// The waves of a solo game: wave n is what one opponent could send in round n,
// out of the same gold. Every solo game gets the same waves, so scores compare.
import { UNITS, WAVE_LIMIT, buildAllowance, sendAllowance } from "./config.js";
import { arrange } from "./orders.js";
import { THROW_LEAD } from "./throws.js";
import { SPELL_COST, TRAINING_KEYS, teach, trainingCost, packSize } from "./training.js";

// They take turns. `units` are bought over and over in this order, and what is
// left buys goblins; `trains` is what is trained before it. A shaman
// walks in the middle, and one orc guards the unit of `guards`. With `throws` a troll goes
// first and throws the first goblins over the towers.
const THEMES = [
  { name: "Goblins", tip: "Splash and slows stop them.", units: ["goblin"], trains: ["goblin"] },
  { name: "Orcs", tip: "Strong single shots stop them.", units: ["orc"], trains: ["orc"] },
  { name: "Goblins and orcs", tip: "The quick ones come first.", units: ["goblin", "goblin", "orc"], trains: ["goblin", "orc"] },
  { name: "Trolls", tip: "They heal all the time; poison halves it.", units: ["troll"], trains: ["troll"] },
  { name: "Goblins around a shaman", tip: "Bring down the shaman.", units: ["goblin"], shaman: true, trains: ["spell", "goblin"] },
  { name: "The whole camp", tip: "An orc takes the damage for a troll.", units: ["goblin", "orc", "troll"], guards: "troll", trains: ["shaman"] },
  { name: "Orcs with a shaman", tip: "Bring down the shaman's guard first.", units: ["orc"], shaman: true, guards: "shaman", trains: ["orc"] },
  { name: "Trolls with a shaman", tip: "A troll throws goblins ahead. A net stops it.", units: ["troll", "goblin"], shaman: true, throws: true, trains: ["shaman", "troll"] }
];
// The shaman of each turn through the themes knows another spell.
const SPELLS_IN_TURN = ["shield", "haste", "heal", "ward"];
const FIRST_TRAINING = 3;
// How much of the build gold is training. What a wave leaves of it is kept for the next.
const TRAINING_SHARE = .3;

const waves = [];
function train(trained, units, gold, round) {
  let spent = 0;
  const spell = SPELLS_IN_TURN[Math.floor((round - 1) / THEMES.length) % SPELLS_IN_TURN.length];
  if (units.includes("spell") && trained.spell !== spell) spent += trainingCost(trained, `spell.${spell}`), teach(trained, `spell.${spell}`);
  // The first spell has to be paid for when its turn comes.
  if (!trained.spell) gold -= SPELL_COST;
  // The cheapest first, which keeps the levels of a unit close together.
  for (;;) {
    let best = null;
    for (const key of TRAINING_KEYS) {
      const cost = trainingCost(trained, key);
      if (!key.startsWith("spell.") && units.includes(key.split(".")[0]) && cost !== null && cost <= gold - spent && (!best || cost < best.cost)) best = { key, cost };
    }
    if (!best) return spent;
    teach(trained, best.key), spent += best.cost;
  }
}
function nextWave(round, { trained: before, purse } = { trained: {}, purse: 0 }) {
  const { name, tip, units, shaman, guards, throws, trains } = THEMES[(round - 1) % THEMES.length], trained = {...before};
  let gold = sendAllowance(round);
  if (shaman) gold -= UNITS.shaman.cost;
  purse += buildAllowance(round) * TRAINING_SHARE;
  if (round >= FIRST_TRAINING) purse -= train(trained, trains, purse, round);
  const order = [];
  let creatures = shaman ? 1 : 0;
  const buy = unit => {
    const pack = packSize(unit, trained);
    if (UNITS[unit].cost > gold || creatures + pack > WAVE_LIMIT) return false;
    order.push(unit), gold -= UNITS[unit].cost, creatures += pack;
    return true;
  };
  for (let i = 0, missed = 0; missed < units.length; i++) missed = buy(units[i % units.length]) ? 0 : missed + 1;
  while (buy("goblin"));
  if (shaman) order.splice(Math.ceil(order.length / 2), 0, "shaman");
  const groups = [];
  for (const unit of order) {
    if (groups.at(-1)?.[0] === unit) groups.at(-1)[1]++;
    else groups.push([unit, 1]);
  }
  const at = groups.findIndex(([unit]) => unit === "orc");
  if (guards && at >= 0) arrange(groups, { at, job: guards });
  // The Shamans of the later waves have learned to choose where they cast.
  if (shaman && round > THEMES.length) groups.find(([unit]) => unit === "shaman").push({ marks: "best" });
  if (throws) {
    const first = unit => groups.findIndex(([key]) => key === unit);
    arrange(groups, { at: first("troll"), to: 0, job: "throw" });
    if (first("goblin") > 0) arrange(groups, { at: first("goblin"), wait: THROW_LEAD });
  }
  return { name, tip, units: groups, trained, purse };
}
// The wave that sets out when round `round` ends: `units` as [unit, how many] in
// walking order, `trained` as a Training Ground would have it.
export function soloWave(round) {
  while (waves.length < round) waves.push(nextWave(waves.length + 1, waves.at(-1)));
  return waves[round - 1];
}
// How many creatures of each unit are in it.
export function waveCounts({ units, trained }) {
  const counts = new Map();
  for (const [unit, count] of units) counts.set(unit, (counts.get(unit) || 0) + count * packSize(unit, trained));
  return counts;
}
