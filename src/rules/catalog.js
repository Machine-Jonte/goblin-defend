// What can be built where: obstacle layouts for a seed, rock and build specs,
// and the plain copy of a field the bot plans against.
import { START, GOAL, UNITS, UNIT_KEYS, TOWERS, TOWER_KEYS } from "./config.js";
import { seededRandom } from "./grid.js";
import { cellIndex, distanceField, FAR } from "./path.js";
export const obstacleCoverageDefault = 10;
export const obstacleCoverageMax = 25;
export function safeObstacleCoverage(value) {
  return Number.isFinite(value) ? Math.max(0, Math.min(obstacleCoverageMax, Math.round(value))) : obstacleCoverageDefault;
}
export function matchObstacles(seed, ratio = obstacleCoverageDefault / 100) {
  const count = Math.round(165 * safeObstacleCoverage(ratio * 100) / 100);
  if (!count) return [];
  let rng = seededRandom(seed),
    blocked = new Uint8Array(165),
    cells = [],
    candidates = [];
  for (let r = 1; r < 14; r++) for (let c = 0; c < 11; c++) candidates.push(cellIndex(c, r));
  for (let i = candidates.length - 1; i > 0; i--) {
    let j = Math.floor(rng() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  for (let cell of candidates) {
    blocked[cell] = 1;
    let dist = distanceField(blocked);
    if (dist[cellIndex(START.c, START.r)] >= FAR || dist.some((d, i) => !blocked[i] && d >= FAR)) blocked[cell] = 0;else cells.push(cell);
    if (cells.length === count) break;
  }
  return cells.sort((a, b) => a - b);
}
export const checkpointsDefault = 2;
export const checkpointsMax = 4;
export function safeCheckpointCount(value) {
  return Number.isFinite(value) ? Math.max(0, Math.min(checkpointsMax, Math.round(value))) : checkpointsDefault;
}
// The cells creatures must visit, in order, before the exit. matchObstacles
// leaves every open cell connected, so any open cell is reachable; the spacing
// keeps them apart and off the gates, and gives way when a map is too full.
export function matchCheckpoints(seed, obstacles, count = checkpointsDefault) {
  count = safeCheckpointCount(count);
  const rng = seededRandom((seed * 31 + 7) % 2147483647),
    blocked = new Set(obstacles),
    open = [];
  for (let r = 2; r < 13; r++) for (let c = 0; c < 11; c++) if (!blocked.has(cellIndex(c, r))) open.push([c, r]);
  for (let i = open.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [open[i], open[j]] = [open[j], open[i]];
  }
  const ways = ([c, r]) => [[0, 1], [1, 0], [-1, 0], [0, -1]].filter(([dc, dr]) => c + dc >= 0 && c + dc < 11 && !blocked.has(cellIndex(c + dc, r + dr))).length;
  for (let gap = 5; gap >= 0; gap--) {
    const chosen = [];
    for (const cell of open) {
      if (chosen.length === count) break;
      if (gap && ways(cell) < 2) continue;
      const near = [START, GOAL].some(gate => Math.abs(gate.c - cell[0]) + Math.abs(gate.r - cell[1]) < Math.min(gap, 3)) ||
        chosen.some(other => Math.abs(other[0] - cell[0]) + Math.abs(other[1] - cell[1]) < gap);
      if (!near) chosen.push(cell);
    }
    if (chosen.length === count) return chosen.map(([c, r]) => cellIndex(c, r));
  }
  return [];
}
const sendingRoster = {
  ghoul: {
    name: "Ghoul",
    model: "ghoul",
    cost: 10,
    hp: 160,
    speed: 1.75,
    armor: 0,
    lives: 1,
    n: 1,
    tint: null,
    scale: 1
  },
  runner: {
    name: "Runner",
    model: "ghoul",
    cost: 100,
    hp: 360,
    speed: 3,
    armor: 0,
    lives: 1,
    n: 1,
    tint: 0xffd34d,
    scale: .8
  },
  slime: {
    name: "Slime Swarm",
    model: "slime",
    cost: 200,
    hp: 200,
    speed: 2.1,
    armor: 0,
    lives: 1,
    n: 4,
    tint: null,
    scale: 1
  },
  orc: {
    name: "Orc",
    model: "orc",
    cost: 350,
    hp: 1400,
    speed: 1.4,
    armor: 8,
    lives: 2,
    n: 1,
    tint: null,
    scale: 1
  },
  skeleton: {
    name: "Skeleton",
    model: "skeleton",
    cost: 600,
    hp: 2400,
    speed: 1.8,
    armor: 16,
    lives: 2,
    n: 1,
    tint: null,
    scale: 1
  },
  imp: {
    name: "Imp",
    model: "ghoul",
    cost: 1000,
    hp: 4000,
    speed: 2.8,
    armor: 8,
    lives: 3,
    n: 1,
    tint: 0xe05743,
    scale: .85
  },
  wraith: {
    name: "Wraith",
    model: "skeleton",
    cost: 1600,
    hp: 6500,
    speed: 2.4,
    armor: 24,
    lives: 3,
    n: 1,
    tint: 0x80d8e6,
    scale: 1.1
  },
  troll: {
    name: "Forest Troll",
    model: "orc",
    cost: 2500,
    hp: 12000,
    speed: 1.3,
    armor: 28,
    lives: 4,
    n: 1,
    tint: 0x749646,
    scale: 1.35
  },
  golem: {
    name: "Stone Golem",
    model: "orc",
    cost: 4000,
    hp: 22000,
    speed: 1.05,
    armor: 50,
    lives: 5,
    n: 1,
    tint: 0x849892,
    scale: 1.5
  },
  necromancer: {
    name: "Necromancer",
    model: "skeleton",
    cost: 6000,
    hp: 32000,
    speed: 1.65,
    armor: 40,
    lives: 6,
    n: 1,
    tint: 0x9853b7,
    scale: 1.3
  },
  deathknight: {
    name: "Death Knight",
    model: "skeleton",
    cost: 8000,
    inc: 600,
    hp: 42000,
    speed: 1.8,
    armor: 80,
    lives: 8,
    n: 1,
    tint: 0x5c758f,
    scale: 1.5
  },
  brute: {
    name: "Ghoul Lord",
    model: "ghoul",
    cost: 10000,
    inc: 700,
    hp: 62000,
    speed: 1.4,
    armor: 90,
    lives: 10,
    n: 1,
    tint: 0xb85567,
    scale: 1.7
  },
  colossus: {
    name: "Infernal Colossus",
    model: "orc",
    cost: 15000,
    inc: 900,
    hp: 130000,
    speed: 1.5,
    armor: 130,
    lives: 12,
    n: 1,
    tint: 0xc74c24,
    scale: 1.8
  },
  revenant: {
    name: "Frost Revenant",
    model: "skeleton",
    cost: 22000,
    inc: 1100,
    hp: 155000,
    speed: 1.7,
    armor: 170,
    lives: 15,
    n: 1,
    tint: 0x81e5ed,
    scale: 1.85
  },
  sovereign: {
    name: "Abyss Sovereign",
    unstoppable: true,
    description: "Unstoppable: immune to all damage, slows and stuns. Follows the maze and costs 20 lives on escape.",
    model: "ghoul",
    cost: 32000,
    inc: 1280,
    hp: 240000,
    speed: 1.9,
    armor: 220,
    lives: 20,
    n: 1,
    tint: 0xb14edd,
    scale: 1.95
  }
};
Object.keys(UNITS).forEach(key => delete UNITS[key]);
Object.entries(sendingRoster).forEach(([key, unit]) => {
  UNITS[key] = {
    ...unit,
    inc: unit.inc ?? unit.cost / 10
  };
});
UNIT_KEYS.splice(0, UNIT_KEYS.length, ...Object.keys(sendingRoster));
const newTowerDefinitions = {
  drum: ["War Drum", 65, 3, 0, 0, null, "Support", {
    attackSpeed: .25
  }, "25% faster attacks within 3 tiles."],
  totem: ["Power Totem", 75, 3, 0, 0, null, "Support", {
    damageBoost: .25
  }, "25% more damage within 3 tiles."],
  mine: ["Gold Mine", 120, 0, 0, 0, null, "Economy", {
    income: 8
  }, "+8 ongoing income while built. No resale value."],
  poison: ["Poison Tower", 45, 3, 8, 1, null, "Attack", {
    poisonDps: 10,
    poisonT: 4
  }, "8 damage, 10 poison damage/s for 4s."],
  chain: ["Chain Lightning", 70, 3, 32, 1.4, null, "Attack", {
    chainCount: 3,
    chainRange: 1.8,
    attenuation: .75
  }, "32 damage, 3 targets, 1.8-tile hops at 75%."],
  cannon: ["Cannon", 85, 3.5, 100, 3, null, "Attack", {
    splash: 1.3
  }, "100 damage every 3s, 1.3-tile splash."],
  sniper: ["Sniper", 90, 6, 140, 2.5, null, "Attack", {}, "140 damage every 2.5s, range 6."],
  flame: ["Flame", 60, 1.8, 6, .6, null, "Attack", {
    splash: 1.5,
    burnDps: 12,
    burnT: 2
  }, "6 damage, 1.5 splash, 12 burn/s for 2s."],
  curse: ["Curse", 55, 3, 5, 1.2, null, "Attack", {
    vulnerability: .3,
    curseT: 3
  }, "5 damage; 30% vulnerability for 3s."],
  quake: ["Earthquake", 95, 2.5, 45, 3, null, "Attack", {
    stunT: .45
  }, "45 damage to all within 2.5; stun 0.45s."],
  executioner: ["Executioner", 80, 3, 45, 1.2, null, "Attack", {
    bonus: 2.5
  }, "45 damage; 2.5x at 30% health or below."],
  prism: ["Prism", 100, 3.5, 12, .25, null, "Attack", {
    ramp: .25,
    rampCap: 3
  }, "12 damage every 0.25s; +25%/s up to 3x."]
};
Object.assign(TOWERS, Object.fromEntries(Object.entries(newTowerDefinitions).map(([key, v]) => [key, {
  name: v[0],
  asset: v[5],
  role: v[6],
  color: {
    drum: 0xe3ba4f,
    totem: 0xe981ad,
    mine: 0xf2d35e,
    poison: 0x71da57,
    chain: 0x8adfff,
    cannon: 0x9ba1a8,
    sniper: 0xa6d6a9,
    flame: 0xff7845,
    curse: 0xb87ae0,
    quake: 0xbca36c,
    executioner: 0xee6565,
    prism: 0x7ef5eb
  }[key],
  kind: key === "cannon" ? "rock" : ["sniper", "executioner"].includes(key) ? "arrow" : "bolt",
  blurb: v[8],
  lv: [{
    cost: v[1],
    range: v[2],
    dmg: v[3],
    cd: v[4],
    ...v[7]
  }]
}])));
// Retain the mine definition for existing-game restoration, not new builds.
TOWERS.mine.buildable = false;
TOWER_KEYS.push(...Object.keys(newTowerDefinitions).filter(key => key !== "mine"));
const towerCategories = {
  Damage: ["watch", "archer", "poison", "sniper", "executioner", "prism"],
  Splash: ["siege", "chain", "cannon", "flame", "quake"],
  Control: ["mage", "curse"],
  Support: ["drum", "totem"]
};
for (const [category, keys] of Object.entries(towerCategories)) for (const key of keys) TOWERS[key].category = category;
const towerUpgradePaths = {
  watch: [{
    cost: 20,
    dmg: 42,
    range: 2.6,
    cd: .85
  }, {
    cost: 45,
    dmg: 105,
    range: 2.8,
    cd: .8
  }, {
    cost: 300,
    dmg: 260,
    range: 3,
    cd: .65
  }, {
    cost: 900,
    dmg: 650,
    range: 3.2,
    cd: .5
  }],
  archer: [{
    cost: 50,
    dmg: 150,
    range: 3.6,
    cd: 1.4
  }, {
    cost: 110,
    dmg: 400,
    range: 3.9,
    cd: 1.3
  }, {
    cost: 650,
    dmg: 1450,
    range: 4.2,
    cd: 1.1
  }, {
    cost: 1700,
    dmg: 4200,
    range: 4.5,
    cd: .9
  }],
  mage: [{
    cost: 55,
    dmg: 35,
    range: 2.8,
    cd: .95,
    slow: .52,
    slowT: 1.8,
    splash: 1
  }, {
    cost: 100,
    dmg: 100,
    range: 3,
    cd: .9,
    slow: .6,
    slowT: 2,
    splash: 1.1
  }, {
    cost: 450,
    dmg: 260,
    range: 3.2,
    cd: .85,
    slow: .62,
    slowT: 2,
    splash: 1.3
  }, {
    cost: 1200,
    dmg: 650,
    range: 3.5,
    cd: .8,
    slow: .65,
    slowT: 2,
    splash: 1.5
  }],
  siege: [{
    cost: 80,
    dmg: 160,
    range: 4,
    cd: 2.3,
    splash: 1.4
  }, {
    cost: 150,
    dmg: 450,
    range: 4.3,
    cd: 2.2,
    splash: 1.5
  }, {
    cost: 700,
    dmg: 1550,
    range: 4.5,
    cd: 2,
    splash: 1.7
  }, {
    cost: 1900,
    dmg: 4600,
    range: 4.8,
    cd: 1.8,
    splash: 2
  }],
  poison: [{
    cost: 70,
    dmg: 25,
    poisonDps: 40,
    range: 3.2
  }, {
    cost: 180,
    dmg: 80,
    poisonDps: 130,
    range: 3.4
  }, {
    cost: 650,
    dmg: 260,
    poisonDps: 400,
    range: 3.6
  }, {
    cost: 1600,
    dmg: 700,
    poisonDps: 1100,
    range: 4
  }],
  chain: [{
    cost: 100,
    dmg: 100,
    chainCount: 4
  }, {
    cost: 240,
    dmg: 300,
    chainCount: 5
  }, {
    cost: 700,
    dmg: 950,
    chainCount: 6,
    range: 3.5
  }, {
    cost: 1800,
    dmg: 2800,
    chainCount: 7,
    range: 4,
    cd: 1.2
  }],
  cannon: [{
    cost: 120,
    dmg: 320,
    splash: 1.4
  }, {
    cost: 280,
    dmg: 1000,
    splash: 1.5
  }, {
    cost: 800,
    dmg: 3200,
    splash: 1.7,
    cd: 2.8
  }, {
    cost: 2100,
    dmg: 9500,
    splash: 1.9,
    cd: 2.5
  }],
  sniper: [{
    cost: 120,
    dmg: 450
  }, {
    cost: 300,
    dmg: 1350,
    cd: 2.3
  }, {
    cost: 800,
    dmg: 3500,
    cd: 2
  }, {
    cost: 1900,
    dmg: 8500,
    cd: 1.8
  }],
  flame: [{
    cost: 90,
    dmg: 30,
    burnDps: 40
  }, {
    cost: 200,
    dmg: 100,
    burnDps: 120,
    range: 2
  }, {
    cost: 650,
    dmg: 350,
    burnDps: 350,
    range: 2.2
  }, {
    cost: 1700,
    dmg: 1000,
    burnDps: 1000,
    range: 2.5
  }],
  curse: [{
    cost: 90,
    dmg: 20,
    vulnerability: .38
  }, {
    cost: 200,
    dmg: 65,
    vulnerability: .45,
    range: 3.3
  }, {
    cost: 600,
    dmg: 180,
    vulnerability: .52,
    range: 3.6
  }, {
    cost: 1500,
    dmg: 500,
    vulnerability: .6,
    range: 4
  }],
  quake: [{
    cost: 130,
    dmg: 160,
    stunT: .5
  }, {
    cost: 300,
    dmg: 500,
    stunT: .55,
    range: 2.8
  }, {
    cost: 800,
    dmg: 1500,
    stunT: .6,
    range: 3
  }, {
    cost: 2000,
    dmg: 4500,
    stunT: .65,
    range: 3.5,
    cd: 2.5
  }],
  executioner: [{
    cost: 110,
    dmg: 150
  }, {
    cost: 260,
    dmg: 500,
    bonus: 2.75
  }, {
    cost: 750,
    dmg: 1500,
    range: 3.5
  }, {
    cost: 1800,
    dmg: 4500,
    range: 4,
    bonus: 3
  }],
  prism: [{
    cost: 140,
    dmg: 40
  }, {
    cost: 320,
    dmg: 110,
    ramp: .3,
    rampCap: 3.5
  }, {
    cost: 850,
    dmg: 260,
    ramp: .35,
    rampCap: 4,
    range: 4
  }, {
    cost: 2100,
    dmg: 650,
    ramp: .4,
    rampCap: 4.5,
    range: 4.5
  }],
  drum: [{
    cost: 100,
    attackSpeed: .32
  }, {
    cost: 240,
    attackSpeed: .4,
    range: 3.3
  }, {
    cost: 650,
    attackSpeed: .46,
    range: 3.6
  }, {
    cost: 1500,
    attackSpeed: .5,
    range: 4
  }],
  totem: [{
    cost: 110,
    damageBoost: .32
  }, {
    cost: 260,
    damageBoost: .4,
    range: 3.3
  }, {
    cost: 700,
    damageBoost: .5,
    range: 3.6
  }, {
    cost: 1600,
    damageBoost: .6,
    range: 4
  }],
  mine: [{
    cost: 240,
    income: 24
  }, {
    cost: 600,
    income: 64
  }, {
    cost: 1500,
    income: 164
  }, {
    cost: 3600,
    income: 404
  }]
};
for (const [type, upgrades] of Object.entries(towerUpgradePaths)) {
  TOWERS[type].lv = [TOWERS[type].lv[0]];
  for (const upgrade of upgrades) TOWERS[type].lv.push({
    ...TOWERS[type].lv.at(-1),
    ...upgrade
  });
}
// Area attacks trade lone-target efficiency for coverage; utility is unchanged.
const areaDamageScale = {mage: .5, siege: .45, cannon: .4, flame: .4, quake: .45, chain: .4};
const areaBlurbs = {
  siege: "Boulders damage groups; pair with single-target towers.",
  cannon: "Explosive shells spread damage across clustered creatures.",
  flame: "Burns groups at short range; weaker against lone creatures.",
  quake: "Damages and briefly stuns every creature in range.",
  chain: "Lightning jumps between creatures with diminishing damage."
};
for (const [type, tower] of Object.entries(TOWERS)) {
  if (areaBlurbs[type]) tower.blurb = areaBlurbs[type];
  const scale = areaDamageScale[type] || 1;
  for (const level of tower.lv) {
    if (level.dmg) level.dmg = Math.max(1, Math.round(level.dmg * scale));
    if (level.burnDps) level.burnDps = Math.max(1, Math.round(level.burnDps * scale));
  }
  const base = tower.lv[0];
  const dps = level => (level.dmg || 0) / (level.cd || 1) +
    (level.poisonDps || 0) + (level.burnDps || 0);
  for (let i = 1; i < tower.lv.length; i++) {
    const level = tower.lv[i], previous = tower.lv[i - 1];
    level.cost = Math.ceil(level.cost * 1.5);
    // Buying an upgrade adds at least 5% more sustained damage per gold
    // than buying this tower's base level. Auras remain strongest-only.
    if (level.dmg) {
      const minimum = dps(previous) + dps(base) / base.cost * level.cost * 1.05;
      if (dps(level) < minimum) level.dmg = Math.ceil(
        (minimum - (level.poisonDps || 0) - (level.burnDps || 0)) * level.cd);
    }
    if (level.income) level.income = Math.max(level.income,
      previous.income + Math.ceil(base.income / base.cost * level.cost * 1.05));
  }
}
export function towerLevelLabel(level) {
  if (level.income) return `+${level.income} income`;
  if (!level.range) return "Only blocks. Pick a tower and tap here to build on it.";
  const parts = [];
  if (level.dmg) parts.push(`${level.dmg} dmg / ${level.cd}s`);
  if (level.attackSpeed) parts.push(`+${Math.round(level.attackSpeed * 100)}% attack speed`);
  if (level.damageBoost) parts.push(`+${Math.round(level.damageBoost * 100)}% damage`);
  if (level.slow) parts.push(`${Math.round(level.slow * 100)}% slow`);
  if (level.splash) parts.push(`${level.splash} splash`);
  if (level.poisonDps) parts.push(`${level.poisonDps}/s poison`);
  if (level.burnDps) parts.push(`${level.burnDps}/s burn`);
  if (level.chainCount) parts.push(`${level.chainCount} targets`);
  if (level.vulnerability) parts.push(`+${Math.round(level.vulnerability * 100)}% vulnerability`);
  if (level.stunT) parts.push(`${level.stunT}s stun`);
  if (level.bonus) parts.push(`${level.bonus}x below 30% HP`);
  if (level.ramp) parts.push(`ramps to ${level.rampCap}x`);
  parts.push(`range ${level.range}`);
  return parts.join(" · ");
}
export const simulationCopy = value => JSON.parse(JSON.stringify(value));
const rockRemoverSpec = {
  name: "Rock Remover",
  blurb: "Removes only the rock you build on. Five uses per game.",
  lv: [{
    cost: 50,
    range: 0
  }]
};
export const buildSpec = type => type === "rockRemover" ? rockRemoverSpec : TOWERS[type];
export function arenaRockCells(initial, snapshot) {
  const removed = new Set(snapshot?.rm || []);
  return initial.filter(cell => !removed.has(cell));
}
