// What can be built where: obstacle layouts for a seed, rock and build specs,
// and the plain copy of a field the bot plans against.
import { START, GOAL, UNITS, TOWERS } from "./config.js";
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
  goblin: {
    name: "Goblin",
    description: "A quick, frail pack. Towers that shoot one at a time cannot keep up; splash stops it, and slows bite it harder than anyone.",
    cost: 40,
    hp: 105,
    speed: 2.2,
    armor: 0,
    lives: 1,
    n: 4,
    close: .6,
    scale: .61,
    slowed: 1.5
  },
  orc: {
    name: "Orc",
    description: "Big and tough. Splash hardly hurts it; strong single shots do.",
    cost: 40,
    hp: 290,
    speed: 1.4,
    armor: 2,
    lives: 3,
    n: 1,
    scale: 1,
    resist: 0.5
  },
  troll: {
    name: "Troll",
    description: "Huge, slow and dear. Its wounds close all the time, even under fire: hit it hard, or poison it to halve its healing.",
    cost: 80,
    hp: 590,
    speed: 1.1,
    armor: 2,
    lives: 5,
    n: 1,
    scale: 1.3,
    regrowth: .01
  },
  shaman: {
    name: "Shaman",
    description: "Walks with your other creatures and casts its one spell on them.",
    cost: 40,
    hp: 220,
    speed: 1.8,
    armor: 0,
    lives: 1,
    n: 1,
    scale: .58
  }
};
Object.assign(UNITS, sendingRoster);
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
