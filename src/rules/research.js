// What has to be found out in the Engineering Hub before it can be built. Paid
// from build gold, and known at once. A branch runs from left to right; the
// Hub's own line opens the later levels of every tower, and the Hub grows with it.
import { TOWERS } from "./towers.js";

const entry = (needs, cost, unlocks) => ({needs, cost, ...unlocks});
export const RESEARCH = {
  level3: entry(null, 120, {name: "Stonework", level: 3}),
  level4: entry("level3", 500, {name: "Steelwork", level: 4}),
  level5: entry("level4", 1500, {name: "Masterwork", level: 5}),
  mage: entry(null, 40, {tower: "mage"}),
  chain: entry("mage", 110, {tower: "chain"}),
  prism: entry("chain", 220, {tower: "prism"}),
  poison: entry(null, 45, {tower: "poison"}),
  flame: entry("poison", 80, {tower: "flame"}),
  curse: entry("flame", 150, {tower: "curse"}),
  siege: entry(null, 50, {tower: "siege"}),
  cannon: entry("siege", 100, {tower: "cannon"}),
  quake: entry("cannon", 180, {tower: "quake"}),
  sniper: entry(null, 90, {tower: "sniper"}),
  executioner: entry("sniper", 140, {tower: "executioner"}),
  drum: entry(null, 80, {tower: "drum"}),
  totem: entry("drum", 130, {tower: "totem"})
};
for (const item of Object.values(RESEARCH)) item.name ||= TOWERS[item.tower].name;
export const RESEARCH_KEYS = Object.keys(RESEARCH);
// The branches as the Hub shows them, its own line first.
export const RESEARCH_BRANCHES = RESEARCH_KEYS.filter(key => !RESEARCH[key].needs).map(key => {
  const branch = [key];
  for (let next = key; next = RESEARCH_KEYS.find(other => RESEARCH[other].needs === next);) branch.push(next);
  return branch;
});
// Every tower can be raised this far from the start.
export const FIRST_LEVELS = 2;
export const isResearch = key => Object.prototype.hasOwnProperty.call(RESEARCH, key);
export const towerUnlocked = (done, type) => !isResearch(type) || done.has(type);
// The earlier research a key still waits for, the one to start with first.
export const missingFor = (done, key) => {
  const {needs} = RESEARCH[key];
  return !needs || done.has(needs) ? [] : [...missingFor(done, needs), needs];
};
export const topLevel = done => FIRST_LEVELS + ["level3", "level4", "level5"].filter(key => done.has(key)).length;
