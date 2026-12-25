// What can be built where: obstacle layouts for a seed, rock and build specs,
// and the plain copy of a field the bot plans against.
import { START, GOAL, UNITS, UNIT_KEYS, TOWERS } from "./config.js";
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
    description: "Quick and frail. Slows bite it harder than anyone.",
    model: "ghoul",
    cost: 20,
    hp: 130,
    speed: 3,
    armor: 0,
    lives: 1,
    n: 1,
    tint: 0xffd34d,
    scale: .8,
    slowed: 1.5
  },
  slime: {
    name: "Slime Swarm",
    description: "Many small ones: towers that shoot one creature at a time cannot keep up. Splash stops them.",
    model: "slime",
    cost: 40,
    hp: 120,
    speed: 2,
    armor: 0,
    lives: 1,
    n: 4,
    close: .6,
    tint: null,
    scale: .62
  },
  orc: {
    name: "Orc",
    description: "Big and tough. Splash hardly hurts it; strong single shots do.",
    model: "orc",
    cost: 40,
    hp: 360,
    speed: 1.4,
    armor: 2,
    lives: 3,
    n: 1,
    tint: null,
    scale: 1,
    resist: 0.5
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
    hp: 155000,
    speed: 1.7,
    armor: 170,
    lives: 15,
    n: 1,
    tint: 0x81e5ed,
    scale: 1.85
  },
  shaman: {
    name: "Shaman",
    description: "Walks with your other creatures and casts its one spell on them.",
    model: "ghoul",
    cost: 40,
    hp: 220,
    speed: 1.8,
    armor: 0,
    lives: 1,
    n: 1,
    tint: null,
    scale: 1
  },
  sovereign: {
    name: "Abyss Sovereign",
    unstoppable: true,
    description: "Unstoppable: immune to all damage, slows and stuns. Follows the maze and costs 20 lives on escape.",
    model: "ghoul",
    cost: 32000,
    hp: 240000,
    speed: 1.9,
    armor: 220,
    lives: 20,
    n: 1,
    tint: 0xb14edd,
    scale: 1.95
  }
};
// Only the units of the Training Ground (training.js) are in the send menu. The
// others are kept here with their models, ready to come back.
Object.assign(UNITS, sendingRoster);
UNIT_KEYS.push(...Object.keys(sendingRoster));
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
