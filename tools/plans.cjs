// The plans the balance runs play against each other.
const { RESEARCH } = require("../src/rules/research.js");
const { SPELL_KEYS } = require("../src/rules/training.js");
const { TOWERS } = require("../src/rules/config.js");

const ATTACK = ["archer", "poison", "sniper", "executioner", "prism", "siege", "chain", "cannon", "flame", "quake", "mage", "curse"];
const SUPPORT = ["drum", "totem"];
// Everything the towers need, the first one first, with the tower levels in between.
function research(towers) {
  const list = [], add = key => {
    if (!RESEARCH[key] || list.includes(key)) return;
    if (RESEARCH[key].needs) add(RESEARCH[key].needs);
    list.push(key);
  };
  const [first, second, ...rest] = towers;
  if (first) add(first);
  add("level3");
  if (second) add(second);
  if (rest[0]) add(rest[0]);
  add("level4");
  for (const key of rest) add(key);
  add("level5");
  return list;
}
const plan = (name, towers, rest = {}) => {
  const weights = Array.isArray(towers) ? Object.fromEntries(towers.map(key => [key, 1])) : towers;
  return { name, towers: weights, research: research(Object.keys(weights)), maze: "tight", sends: { goblin: 1, orc: 1, troll: 1 }, spell: "haste", ...rest };
};
const MIXES = [
  plan("frost+cannon", ["mage", "cannon", "archer", "sniper", "drum"]),
  plan("poison+sniper", ["poison", "sniper", "siege", "drum", "archer"]),
  plan("frost+chain", ["mage", "chain", "siege", "archer", "totem"]),
  plan("poison+flame", ["poison", "flame", "sniper", "archer", "drum"]),
  plan("curse+executioner", ["poison", "curse", "executioner", "siege", "archer"]),
  plan("siege+quake", ["siege", "quake", "archer", "mage", "drum"])
];
const MONO = ["watch", ...ATTACK].map(key => plan(`only ${TOWERS[key].name}`, [key]));
const pick = (list, random) => list[Math.floor(random() * list.length)];
function randomPlan(random, name) {
  const towers = {};
  for (let n = 2 + Math.floor(random() * 4); n > 0; n--) towers[pick(ATTACK, random)] = .5 + random();
  if (random() < .6) towers[pick(SUPPORT, random)] = .5 + random();
  return plan(name, towers, randomSends(random));
}
function randomSends(random) {
  return {
    sends: { goblin: random() ** 2, orc: random() ** 2, troll: random() ** 2 }, spell: pick(SPELL_KEYS, random),
    skill: { trains: random() * .8, studies: .2 + random() * .4 }
  };
}
module.exports = { plan, research, MIXES, MONO, ATTACK, SUPPORT, randomPlan, randomSends, pick };
