// The Training Ground: what each unit of the send menu can be trained in, and
// the spell of the shamans. Paid from build gold, like towers and research: send gold
// buys units and nothing else. First lessons are a bargain, last ones hardly pay, so that
// neither training everything nor nothing is best.
import { UNITS, unitGrowth } from "./config.js";

const percent = value => Math.round(value * 100) + "%";
const step = (name, costs, text) => ({ name, costs, text });
const HEALTH_STEP = { goblin: .05, orc: .07, troll: .07, shaman: .1 };
const health = unit => step("Health", [30, 65, 110, 165, 220, 285, 350, 420, 485, 550], level => `+${percent(level * HEALTH_STEP[unit])} health`);
const ARMOR_STEP = .15;
const SPEED_STEP = .04;
const RESIST_STEP = .05;
const REGROWTH_STEP = .0025;
const HASTE_CASTING = .1;
const CASTING_REACH = .4;
const POWER_STEP = .15;
const armor = step("Armour", [75, 165, 275, 400, 550], level => `+${percent(level * ARMOR_STEP)} armour`);

// Each text says what the unit has at that level.
export const TRAINING = {
  goblin: {
    health: health("goblin"),
    count: step("Count", [180, 380], level => `${UNITS.goblin.n + level} for the price of ${UNITS.goblin.n}`),
    speed: step("Speed", [75, 160, 270, 390], level => `+${percent(level * SPEED_STEP)} speed`)
  },
  orc: {
    health: health("orc"),
    armor,
    splash: step("Splash resistance", [110, 245, 395], level => `takes ${percent(UNITS.orc.resist + level * RESIST_STEP)} less from splash`)
  },
  troll: {
    health: health("troll"),
    armor,
    regrowth: step("Regrowth", [110, 245, 395], level => `heals ${+(100 * (UNITS.troll.regrowth + level * REGROWTH_STEP)).toFixed(2)}% of its health a second`)
  },
  shaman: {
    health: health("shaman"),
    power: step("Spell power", [75, 160, 270, 390], level => `spell +${percent(level * POWER_STEP)} stronger`),
    casting: step("Quick casting", [80, 180, 320], level => `casts every ${castEvery(level).toFixed(1)}s, ${(level * CASTING_REACH).toFixed(1)} tiles further`)
  }
};
const castEvery = level => 6 * (1 - level * HASTE_CASTING);
// Casting sooner is no use to a spell that has not run out yet; reaching further always is.
const castReach = level => SPELL_RANGE + level * CASTING_REACH;

// A player's shamans know one spell at a time; another can be bought in its place, for
// those yet to set out, and going back to one bought before is free. They cast by themselves on their player's own creatures within
// SPELL_RANGE tiles (more with Quick casting), themselves included. `shows` is how long a spell with nothing left
// to run stays visible.
export const SPELL_COST = 40;
export const SPELL_SWITCH_COST = 60;
export const SPELL_RANGE = 2.6;
export const SPELLS = {
  haste: { name: "War Chant", amount: .6, lasts: 5, color: 0xff7a1f, blurb: amount => `Everyone near walks ${percent(amount)} faster for 5s.` },
  shield: { name: "Bone Shield", amount: .15, lasts: 4, color: 0x9fb8ff, blurb: amount => `A shield on everyone near takes damage up to ${percent(amount)} of their health, for 4s.` },
  heal: { name: "Mending", amount: .1, lasts: 0, shows: 1.5, color: 0x8dff6a, blurb: amount => `Gives everyone near ${percent(amount)} of their health back.` },
  ward: { name: "Free Step", amount: 4, lasts: 0, color: 0xf3fbff, blurb: amount => `Frees everyone near from slows, and none can slow them for ${amount.toFixed(1)}s.` }
};
export const SPELL_KEYS = Object.keys(SPELLS);

export const SEND_KEYS = Object.keys(TRAINING);
// What a player can order in the Training Ground: "orc.armor" or "spell.haste".
export const TRAINING_KEYS = [...SEND_KEYS.flatMap(unit => Object.keys(TRAINING[unit]).map(what => `${unit}.${what}`)), ...SPELL_KEYS.map(key => `spell.${key}`)];
export const isTraining = key => TRAINING_KEYS.includes(key);
// `trained` holds a level for each thing trained, 1 for a spell taught, and the spell the
// shamans cast now as "spell".
export const trainedLevel = (trained, key) => trained[key] || 0;
// How far the Training Ground itself has grown: a stage at each of these many lessons.
const GROWTH = [4, 12, 24];
export function trainingGrowth({ spell, ...levels }) {
  const lessons = Object.values(levels).reduce((sum, level) => sum + level, 0);
  return GROWTH.filter(needed => lessons >= needed).length;
}
export function trainingCost(trained, key) {
  const [unit, what] = key.split(".");
  if (unit === "spell") return trained.spell === what ? null : trained[key] ? 0 : trained.spell ? SPELL_SWITCH_COST : SPELL_COST;
  return TRAINING[unit][what].costs[trainedLevel(trained, key)] ?? null;
}
export function teach(trained, key) {
  const [unit, what] = key.split(".");
  if (unit === "spell") trained.spell = what, trained[key] = 1;
  else trained[key] = trainedLevel(trained, key) + 1;
}
export const spellAmount = (trained, spell = trained.spell) => SPELLS[spell].amount * (1 + POWER_STEP * trainedLevel(trained, "shaman.power"));
export const packSize = (key, trained = {}) => UNITS[key].n + trainedLevel(trained, key + ".count");

// What can be seen of a creature's training, as one number that travels with it: the
// levels of its three subjects, four bits each, and above them its spell.
export function lookOf(key, trained = {}) {
  const levels = Object.keys(TRAINING[key] || {}).reduce((look, what, i) => look | trainedLevel(trained, `${key}.${what}`) << 4 * i, 0);
  return levels | (key === "shaman" ? SPELL_KEYS.indexOf(trained.spell) + 1 : 0) << 12;
}
// The same as {health: 2, armor: 1, ..., spell: "ward"}.
export function readLook(key, look = 0) {
  const seen = Object.fromEntries(Object.keys(TRAINING[key] || {}).map((what, i) => [what, look >> 4 * i & 15]));
  return { ...seen, spell: SPELL_KEYS[(look >> 12) - 1] || null };
}

// One creature of a unit as it sets out at the end of a round.
export function unitStats(key, trained = {}, round = 1) {
  const unit = UNITS[key], level = what => trainedLevel(trained, `${key}.${what}`), grown = unitGrowth(round);
  const stats = {
    hp: Math.round(unit.hp * grown * (1 + (HEALTH_STEP[key] || 0) * level("health"))),
    speed: unit.speed * (1 + SPEED_STEP * level("speed")),
    armor: Math.round(unit.armor * grown * (1 + ARMOR_STEP * level("armor"))),
    lives: unit.lives
  };
  if (unit.resist) stats.resist = unit.resist + RESIST_STEP * level("splash");
  if (unit.slowed) stats.slowed = unit.slowed;
  if (unit.regrowth) stats.regrowth = unit.regrowth + REGROWTH_STEP * level("regrowth");
  if (key === "shaman" && trained.spell) stats.spell = { key: trained.spell, amount: spellAmount(trained), every: castEvery(level("casting")), reach: castReach(level("casting")) };
  return stats;
}
