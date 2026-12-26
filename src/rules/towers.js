// Every tower with its levels, and the combinations between them. Each row of
// a tower's table is one stat over levels 1-5; `cost` is what that level adds.
// Fighting, bots and the tooltips all read these numbers, and only these.
const LEVELS = 5;
const tower = (name, category, color, blurb, stats, rest = {}) => ({
  name, category, color, blurb, kind: "bolt", asset: null, ...rest,
  lv: Array.from({length: rest.levels || LEVELS}, (_, i) => Object.fromEntries(
    Object.entries(stats).map(([key, value]) => [key, Array.isArray(value) ? value[i] : value])))
});
export const TOWERS = {
  // Only blocks: no attack, no upgrades. It replaced the rock players could build.
  barricade: tower("Barricade", "Base", 0x9b6a3c, "Only blocks. Build a tower on it later.", {
    cost: [4], dmg: 0, range: 0
  }, {kind: "none", role: "Wall", refund: .5, levels: 1}),
  // Where research is done: two tiles by two, one each. It is never upgraded by
  // hand; its four looks follow the levels it has found out (`grows`).
  hub: tower("Engineering Hub", "Base", 0x4fa3c7, "Build it to research new towers and tower levels. You can have one.", {
    cost: [30, 0, 0, 0], dmg: 0, range: 0
  }, {kind: "none", role: "Research", levels: 4, size: 2, single: true, grows: true}),
  // Where units are trained; as large as the Hub, and likewise.
  training: tower("Training Ground", "Base", 0xd4573a, "Build it to upgrade the units you send. You can have one.", {
    cost: [30, 0, 0, 0], dmg: 0, range: 0
  }, {kind: "none", role: "Training", levels: 4, size: 2, single: true, grows: true}),
  watch: tower("Watchtower", "Damage", 0xd9593c, "Cheap arrows. Weak against armour.", {
    cost: [8, 30, 68, 450, 1350], dmg: [10, 38, 87, 380, 980], cd: [.9, .85, .8, .65, .5], range: [2.4, 2.6, 2.8, 3, 3.2]
  }, {kind: "arrow"}),
  archer: tower("Crossbow", "Damage", 0xc98a4b, "Heavy bolts go straight through armour.", {
    cost: [30, 75, 165, 975, 2550], dmg: [27, 92, 240, 890, 2500], cd: [1.5, 1.4, 1.3, 1.1, .9], range: [3.4, 3.6, 3.9, 4.2, 4.5]
  }),
  poison: tower("Poison Tower", "Damage", 0x71da57, "Poisons one creature at a time: steady damage, a very heavy slow, and trolls heal half as fast.", {
    cost: [45, 105, 270, 975, 2400], dmg: [3, 13, 36, 130, 350], cd: 1.5, range: [3, 3.2, 3.4, 3.6, 4],
    poisonDps: [6, 19, 50, 160, 440], poisonT: 3, poisonSlow: [.55, .58, .62, .66, .7]
  }, {role: "Attack", spreads: "poison"}),
  sniper: tower("Sniper", "Damage", 0xa6d6a9, "One hard shot across half the board.", {
    cost: [90, 180, 450, 1200, 2850], dmg: [95, 300, 900, 2350, 5700], cd: [2.5, 2.5, 2.3, 2, 1.8], range: 6
  }, {role: "Attack", kind: "arrow"}),
  executioner: tower("Executioner", "Damage", 0xee6565, "Hits far harder when a creature is nearly dead.", {
    cost: [80, 165, 390, 1125, 2700], dmg: [40, 135, 430, 1300, 3800], cd: 1.2, range: [3, 3, 3, 3.5, 4],
    bonus: [2.5, 2.5, 2.75, 2.75, 3], threshold: .3
  }, {role: "Attack", kind: "arrow"}),
  prism: tower("Prism", "Damage", 0x7ef5eb, "A beam that grows stronger the longer it holds one creature.", {
    cost: [100, 210, 480, 1275, 3150], dmg: [9, 31, 85, 215, 530], cd: .25, range: [3.5, 3.5, 3.5, 4, 4.5],
    ramp: [.25, .25, .3, .35, .4], rampCap: [3, 3, 3.5, 4, 4.5]
  }, {role: "Attack"}),
  siege: tower("Siege Tower", "Splash", 0xb08a52, "Boulders hit a whole group.", {
    cost: [60, 120, 225, 1050, 2850], dmg: [26, 84, 215, 700, 1950], cd: [2.4, 2.3, 2.2, 2, 1.8], range: [3.8, 4, 4.3, 4.5, 4.8],
    splash: [1.3, 1.4, 1.5, 1.7, 2]
  }, {kind: "rock"}),
  chain: tower("Chain Lightning", "Splash", 0x8adfff, "Slow and mighty. Each strike may jump on to another creature, and on, and on.", {
    cost: [70, 150, 360, 1050, 2700], dmg: [60, 195, 520, 1500, 4200], cd: 4, range: [3, 3, 3.2, 3.5, 4],
    jump: [.7, .72, .75, .77, .8], jumpRange: [1.8, 1.9, 2, 2.2, 2.5]
  }, {role: "Attack"}),
  cannon: tower("Cannon", "Splash", 0x9ba1a8, "The ball rolls through every creature in its line. Aim it down a corridor.", {
    cost: [85, 180, 420, 1200, 3150], dmg: [75, 240, 640, 1800, 5000], cd: [3, 3, 3, 2.8, 2.5], range: [3.5, 3.5, 4, 4.5, 5],
    pierce: .42
  }, {role: "Attack", kind: "rock"}),
  flame: tower("Flame", "Splash", 0xff7845, "Burns everything close by.", {
    cost: [60, 135, 300, 975, 2550], dmg: [2, 7, 24, 85, 240], cd: .6, range: [1.8, 1.8, 2, 2.2, 2.5], splash: 1.5,
    burnDps: [4, 13, 35, 118, 330], burnT: 2
  }, {role: "Attack"}),
  quake: tower("Earthquake", "Splash", 0xbca36c, "Shakes and briefly stuns every creature around it.", {
    cost: [95, 195, 450, 1200, 3000], dmg: [22, 72, 200, 590, 1700], cd: [3, 3, 3, 3, 2.5], range: [2.5, 2.5, 2.8, 3, 3.5],
    stunT: [.45, .5, .55, .6, .65]
  }, {role: "Attack"}),
  mage: tower("Frost Keep", "Control", 0x8fd0ff, "Chills a whole group: a light slow for everyone it touches.", {
    cost: [40, 83, 150, 675, 1800], dmg: [4, 13, 34, 93, 240], cd: [1, .95, .9, .85, .8], range: [2.6, 2.8, 3, 3.2, 3.5],
    splash: [.9, 1, 1.1, 1.3, 1.5], slow: [.25, .29, .33, .37, .4], slowT: [1.6, 1.8, 2, 2, 2]
  }, {kind: "frost"}),
  curse: tower("Curse", "Control", 0xb87ae0, "Cursed creatures take more damage from everything.", {
    cost: [55, 135, 300, 900, 2250], dmg: [4, 15, 44, 123, 340], cd: 1.2, range: [3, 3, 3.3, 3.6, 4],
    vulnerability: [.25, .3, .35, .4, .45], curseT: 3
  }, {role: "Attack", spreads: "curse"}),
  drum: tower("War Drum", "Support", 0xe3ba4f, "Towers around it attack faster. The strongest drum counts.", {
    cost: [65, 150, 360, 975, 2250], dmg: 0, cd: 0, range: [3, 3, 3.3, 3.6, 4], attackSpeed: [.25, .3, .35, .4, .45]
  }, {role: "Support"}),
  totem: tower("Power Totem", "Support", 0xe981ad, "Towers around it hit harder. The strongest totem counts.", {
    cost: [75, 165, 390, 1050, 2400], dmg: 0, cd: 0, range: [3, 3, 3.3, 3.6, 4], damageBoost: [.25, .3, .35, .42, .5]
  }, {role: "Support"}),
  // Traps lie on the path and are walked over. Rivals do not see one until a creature has
  // stepped on it. Each is set again for every wave, a new one from the next wave on, and
  // sells for what it cost, so it can be moved between waves. Those that `lasts` go on working
// for the whole wave once they have shown themselves.
  snare: tower("Snare", "Traps", 0xc9b27a, "Holds the first creature to step on it. Rivals cannot see it.", {
    cost: [25], dmg: 0, range: 0, hold: 3
  }, {kind: "none", role: "Trap", trap: true, limit: 2, refund: 1, levels: 1}),
  mud: tower("Mud", "Traps", 0x8a5a34, "Everyone wades through it slowly. Rivals cannot see it; an orc with a plank bridges it.", {
    cost: [30], dmg: 0, range: 1, mire: .4
  }, {kind: "none", role: "Trap", trap: true, limit: 2, refund: 1, levels: 1}),
  net: tower("Net", "Traps", 0xd8c08a, "No Troll can throw goblins from or to a tile near it. Rivals cannot see it until it has stopped one.", {
    cost: [30], dmg: 0, range: 1.5
  }, {kind: "none", role: "Trap", trap: true, lasts: true, limit: 2, refund: 1, levels: 1}),
  breaker: tower("Spell Breaker", "Traps", 0xb27cf0, "No spell works near it, and those already on a creature end there. Rivals cannot see it until it has broken one.", {
    cost: [60], dmg: 0, range: 2
  }, {kind: "none", role: "Trap", trap: true, lasts: true, limit: 2, refund: 1, levels: 1}),
  // Kept so that games saved with a mine still load; it cannot be built.
  mine: tower("Gold Mine", "Economy", 0xf2d35e, "From older games. No resale value.", {
    cost: [120, 360, 900, 2250, 5400], dmg: 0, cd: 0, range: 0
  }, {role: "Economy", buildable: false})
};
// The cells a building stands on; c and r are its top left one.
export function footprint(type, c, r) {
  const size = type && TOWERS[type]?.size || 1, cells = [];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) cells.push((r + y) * 11 + c + x);
  return cells;
}
// The cells it blocks: none for a trap.
export const wallCells = (type, c, r) => TOWERS[type]?.trap ? [] : footprint(type, c, r);
// What a trap is doing: ready for the next creature, waiting for the next wave, or used
// up in this one (a sprung snare, bridged mud).
export const TRAP = {set: 0, waiting: 1, used: 2};
export const TOWER_KEYS = Object.keys(TOWERS).filter(key => TOWERS[key].buildable !== false);

// A chain never runs longer than this many jumps, however lucky.
export const CHAIN_MAX_JUMPS = 200;
export const CHAIN_JUMP_TIME = .07;
// Two towers that do more together. `tower` lands the hit, `on` is what another
// tower (`from`) has done to the creature. Each hit has one tower, so it can
// never collect two of these. Combustion is the one that lies in wait: it goes off as soon
// as a creature has both, whichever tower came last.
export const COMBOS = {
  shatter: {name: "Shatter", tower: "cannon", from: "mage", on: "frost", damage: 1.5, color: "#bfeaff",
    text: "+50% damage to chilled creatures"},
  conduction: {name: "Conduction", tower: "chain", from: "mage", on: "frost", damage: 1.25, jump: .15, color: "#8adfff",
    text: "+25% damage to chilled creatures, and it jumps on more often"},
  combustion: {name: "Combustion", tower: "flame", from: "poison", on: "poison", radius: 1.2, burst: 1.5, color: "#c8ff5e",
    text: "fire and poison on one creature blow up: all the poison left, half as much again, over everyone around"},
  steady: {name: "Steady Aim", tower: "sniper", from: "poison", on: "poison", damage: 1.6, color: "#a6f0a9",
    text: "+60% damage to poisoned creatures"},
  aftershock: {name: "Aftershock", tower: "siege", from: "quake", on: "stun", damage: 1.4, color: "#ffd98a",
    text: "+40% damage to stunned creatures"},
  cull: {name: "Cull", tower: "executioner", from: "curse", on: "curse", threshold: .5, color: "#e0a0ff",
    text: "finishes cursed creatures from 50% health"}
};
export const comboOf = Object.fromEntries(Object.entries(COMBOS).map(([key, combo]) => [combo.tower, {key, ...combo}]));

const percent = value => `${Math.round(value * 100)}%`;
const number = value => String(Math.round(value * 100) / 100);
const seconds = value => `${number(value)}s`;
// What a tooltip lists for one level: [label, text] in reading order.
export function towerFacts(type, lvl = 0) {
  const level = TOWERS[type].lv[lvl], { size } = TOWERS[type], facts = [];
  if (size) facts.push(["Size", `${size} by ${size} tiles`]);
  if (level.dmg) facts.push(["Damage", number(level.dmg)]);
  if (level.hold) facts.push(["Holds for", seconds(level.hold)]);
  if (level.mire) facts.push(["Slow", percent(level.mire)]);
  if (TOWERS[type].limit) facts.push(["At most", String(TOWERS[type].limit)]);
  if (level.cd) facts.push(["Fires every", seconds(level.cd)]);
  if (level.range) facts.push(["Range", `${number(level.range)} tiles`]);
  if (level.splash) facts.push(["Splash", `${number(level.splash)} tiles`]);
  if (level.pierce) facts.push(["Pierces", "all in line"]);
  if (level.jump) facts.push(["Jumps on", percent(level.jump)]);
  if (level.poisonDps) facts.push(["Poison", `${number(level.poisonDps)}/s, ${seconds(level.poisonT)}`]);
  if (level.burnDps) facts.push(["Burn", `${number(level.burnDps)}/s, ${seconds(level.burnT)}`]);
  if (level.poisonSlow) facts.push(["Slow", percent(level.poisonSlow)]);
  if (level.slow) facts.push(["Slow", `${percent(level.slow)}, ${seconds(level.slowT)}`]);
  if (level.stunT) facts.push(["Stun", seconds(level.stunT)]);
  if (level.vulnerability) facts.push(["Damage taken", `+${percent(level.vulnerability)}`]);
  if (level.bonus) facts.push([`Below ${percent(level.threshold)}`, `${number(level.bonus)}x damage`]);
  if (level.ramp) facts.push(["Grows to", `${number(level.rampCap)}x`]);
  if (level.attackSpeed) facts.push(["Attack speed", `+${percent(level.attackSpeed)}`]);
  if (level.damageBoost) facts.push(["Tower damage", `+${percent(level.damageBoost)}`]);
  return facts;
}
// The combinations a tower takes part in, from either side.
export function towerCombos(type) {
  return Object.values(COMBOS).filter(combo => combo.tower === type || combo.from === type).map(combo => ({
    name: combo.name, color: combo.color, other: TOWERS[combo.tower === type ? combo.from : combo.tower].name,
    text: combo.tower === type ? combo.text : `${TOWERS[combo.tower].name}: ${combo.text}`
  }));
}
