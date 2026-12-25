// The Training Ground: what each unit of the send menu can be trained in, and
// the one spell a shaman learns. Paid from the send gold. Every price is below
// what even the first round pays, so nothing here ever has to be saved for.
import { UNITS, unitGrowth } from "./config.js";

const percent = value => Math.round(value * 100) + "%";
const step = (name, costs, text) => ({ name, costs, text });
const health = step("Health", [20, 25, 30, 35, 40, 45, 50, 55, 60, 65], level => `+${percent(level * HEALTH_STEP)} health`);
const HEALTH_STEP = .25;
const ARMOR_STEP = .5;
const SWARM_SPEED = .08;
const RUNNER_SPEED = .1;
const RESIST_STEP = .1;
const FOOTING_STEP = .15;
const HASTE_CASTING = .15;

// Each text says what the unit has at that level.
export const TRAINING = {
  slime: {
    health,
    count: step("Count", [60, 75], level => `${UNITS.slime.n + level} for the price of ${UNITS.slime.n}`),
    speed: step("Speed", [35, 50, 65], level => `+${percent(level * SWARM_SPEED)} speed`)
  },
  orc: {
    health,
    armor: step("Armour", [30, 40, 50, 60, 70], level => `+${percent(level * ARMOR_STEP)} armour`),
    splash: step("Splash resistance", [45, 60, 75], level => `takes ${percent(UNITS.orc.resist + level * RESIST_STEP)} less from splash`)
  },
  runner: {
    health,
    speed: step("Speed", [35, 45, 55, 65], level => `+${percent(level * RUNNER_SPEED)} speed`),
    footing: step("Sure feet", [45, 60, 75], level => `slows are ${percent(UNITS.runner.slowed - 1 - level * FOOTING_STEP)} stronger on it`)
  },
  shaman: {
    health,
    power: step("Spell power", [40, 50, 60, 70], level => `spell +${percent(level * .25)} stronger`),
    casting: step("Quick casting", [40, 55, 70], level => `casts every ${castEvery(level).toFixed(1)}s`)
  }
};
const castEvery = level => 6 * (1 - level * HASTE_CASTING);

// A shaman knows one spell for the whole match. It casts by itself on its
// player's own creatures within SPELL_RANGE tiles, itself included.
export const SPELL_COST = 40;
export const SPELL_RANGE = 2.6;
export const SPELLS = {
  haste: { name: "War Chant", amount: .3, lasts: 3, color: 0xffc83d, blurb: amount => `Everyone near walks ${percent(amount)} faster for 3s.` },
  shield: { name: "Bone Shield", amount: .2, lasts: 4, color: 0x9fb8ff, blurb: amount => `A shield on everyone near takes damage up to ${percent(amount)} of their health, for 4s.` },
  heal: { name: "Mending", amount: .12, lasts: 0, color: 0x8dff6a, blurb: amount => `Gives everyone near ${percent(amount)} of their health back.` },
  ward: { name: "Free Step", amount: 2.4, lasts: 0, color: 0xf3fbff, blurb: amount => `Frees everyone near from slows, and none can slow them for ${amount.toFixed(1)}s.` }
};
export const SPELL_KEYS = Object.keys(SPELLS);

export const SEND_KEYS = Object.keys(TRAINING);
// What a player can order in the Training Ground: "orc.armor" or "spell.haste".
export const TRAINING_KEYS = [...SEND_KEYS.flatMap(unit => Object.keys(TRAINING[unit]).map(what => `${unit}.${what}`)), ...SPELL_KEYS.map(key => `spell.${key}`)];
export const isTraining = key => TRAINING_KEYS.includes(key);
// `trained` holds a level for each thing trained, and the shaman's spell as "spell".
export const trainedLevel = (trained, key) => trained[key] || 0;
// How far the Training Ground itself has grown: a stage at each of these many lessons.
const GROWTH = [4, 12, 24];
export function trainingGrowth({ spell, ...levels }) {
  const lessons = Object.values(levels).reduce((sum, level) => sum + level, spell ? 1 : 0);
  return GROWTH.filter(needed => lessons >= needed).length;
}
export function trainingCost(trained, key) {
  const [unit, what] = key.split(".");
  if (unit === "spell") return trained.spell ? null : SPELL_COST;
  return TRAINING[unit][what].costs[trainedLevel(trained, key)] ?? null;
}
export const spellAmount = (trained, spell = trained.spell) => SPELLS[spell].amount * (1 + .25 * trainedLevel(trained, "shaman.power"));
export const packSize = (key, trained = {}) => UNITS[key].n + (key === "slime" ? trainedLevel(trained, "slime.count") : 0);

// One creature of a unit as it sets out at match time T.
export function unitStats(key, trained = {}, T = 0) {
  const unit = UNITS[key], level = what => trainedLevel(trained, `${key}.${what}`), grown = unitGrowth(T);
  const stats = {
    hp: Math.round(unit.hp * grown * (1 + HEALTH_STEP * level("health"))),
    speed: unit.speed * (1 + level("speed") * (key === "runner" ? RUNNER_SPEED : SWARM_SPEED)),
    armor: Math.round(unit.armor * grown * (1 + ARMOR_STEP * level("armor"))),
    lives: unit.lives
  };
  if (unit.resist) stats.resist = unit.resist + RESIST_STEP * level("splash");
  if (unit.slowed) stats.slowed = unit.slowed - FOOTING_STEP * level("footing");
  if (key === "shaman" && trained.spell) stats.spell = { key: trained.spell, amount: spellAmount(trained), every: castEvery(level("casting")) };
  return stats;
}
