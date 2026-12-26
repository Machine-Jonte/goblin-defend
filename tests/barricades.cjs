const assert = require("node:assert/strict");
const {Field, towers} = require("./combat-balance.cjs");
const {matchObstacles, matchCheckpoints} = require("../src/rules/catalog.js");
const price = towers.barricade.lv[0].cost;
assert.equal(price, 4);
const at = (c, r) => r * 11 + c;
const field = new Field(1);
function rejected(f, c, r, type, reason) {
  const before = f.snapshot(true, true);
  assert.equal(f.whyNot(c, r, type), reason);
  assert.equal(f.build(c, r, type), null);
  assert.deepEqual(f.snapshot(true, true), before);
}

// Price, sale, and the rock nobody can build any more.
field.gold = price - 1;
rejected(field, 5, 7, "barricade", "not enough gold");
field.gold = 1000;
rejected(field, 5, 7, "rock", "unknown tower");
rejected(field, 5, 0, "barricade", "keep the gate clear");
const straight = field.route().length;
assert(field.build(5, 7, "barricade"));
assert.equal(field.gold, 996);
assert(field.route().length > straight, "Creatures walk round it");
assert.equal(field.upgradeCost(field.towers.get(at(5, 7))), null);
rejected(field, 5, 7, "barricade", "already built");
assert(field.sell(5, 7));
assert.equal(field.gold, 998, "Half its price comes back");
assert.equal(field.route().length, straight);

// A tower goes straight onto a barricade for its price less that half.
assert(field.build(5, 7, "barricade"));
field.receive("shaman", 2, 0);
field.step();
field.gold = 5;
rejected(field, 5, 7, "watch", "not enough gold");
field.gold = 6;
assert(field.build(5, 7, "watch"));
assert.equal(field.gold, 0);
assert.equal(field.towers.get(at(5, 7)).type, "watch");
field.gold = 100;
rejected(field, 5, 7, "archer", "already built");

// It never shoots.
const idle = new Field(1);
idle.gold = 100;
idle.build(4, 1, "barricade");
idle.receive("shaman", 2, 0);
idle.advance(3);
assert.equal(idle.shots.length, 0);
assert.equal(idle.creeps[0].hp, idle.creeps[0].maxHp);

// Checkpoints: visited in order, never built on, never cut off.
const cps = [at(1, 10), at(9, 4)];
const run = new Field(1, {checkpoints: cps});
run.gold = 1000;
const route = run.route().map(([c, r]) => at(c, r));
const first = route.indexOf(cps[0]), second = route.indexOf(cps[1], first);
assert(first > 0 && second > first, "The route goes through both in order");
assert.equal(route.at(-1), at(5, 14));
for (let i = 1; i < route.length; i++) assert.equal(Math.abs(route[i] % 11 - route[i - 1] % 11) + Math.abs(Math.floor(route[i] / 11) - Math.floor(route[i - 1] / 11)), 1);
rejected(run, 1, 10, "barricade", "keep the checkpoint clear");
for (const [c, r] of [[0, 10], [2, 10], [1, 9]]) assert(run.build(c, r, "barricade"));
rejected(run, 1, 11, "barricade", "that would cut off a checkpoint");
run.receive("shaman", 2, 0);
const seen = [];
let left = Infinity, copy = null;
while (!run.leaked && run.T < 200) {
  run.step();
  const creep = run.creeps[0];
  if (!creep) continue;
  assert(creep.left <= left + .5, "The way left only shrinks");
  left = creep.y < .5 ? Infinity : creep.left;
  const cell = at(Math.floor(creep.x), Math.floor(creep.y));
  if (cell !== seen.at(-1)) seen.push(cell);
  if (creep.leg === 1 && !copy) {
    copy = new Field(1, {checkpoints: cps});
    copy.restore(JSON.parse(JSON.stringify(run.snapshot(true, true))));
  }
}
assert.equal(run.leaked, 1);
assert(seen.indexOf(cps[0]) > 0 && seen.lastIndexOf(cps[1]) > seen.indexOf(cps[0]));
copy.advance(run.T);
assert.deepEqual(copy.snapshot(true, true).full, run.snapshot(true, true).full, "A restored creature carries on with the same checkpoint");

// Whatever map is dealt and however full it is built, the route holds.
let maps = 0;
for (let seed = 1; seed <= 250; seed++) for (const count of [1, 2, 4]) {
  const obstacles = matchObstacles(seed, (seed % 6) * .05), checkpoints = matchCheckpoints(seed, obstacles, count);
  assert.deepEqual(checkpoints, matchCheckpoints(seed, obstacles, count), "The same seed deals the same checkpoints");
  assert.equal(new Set(checkpoints).size, count);
  assert(checkpoints.every(cell => !obstacles.includes(cell)));
  const map = new Field(1, {obstacles, checkpoints});
  map.gold = 1e6;
  if (seed % 10 === 0) for (let i = 0; i < 165; i++) { const cell = i * 71 % 165; map.build(cell % 11, Math.floor(cell / 11), "barricade"); }
  const cells = map.route().map(([c, r]) => at(c, r));
  let from = 0;
  for (const cell of [...checkpoints, at(5, 14)]) assert((from = cells.indexOf(cell, from)) >= 0, `Seed ${seed}: the route misses a stop`);
  assert(cells.every(cell => !map.blocked[cell]));
  maps++;
}

// Rock removal is a setting of the game.
const kept = new Field(1, {obstacles: [at(5, 7)], rockRemoval: false});
kept.gold = 1000;
rejected(kept, 5, 7, "rockRemover", "rocks stay in this game");
console.log(`PASS: barricade price, refund, replacement and silence; checkpoint order, refusals and restore; ${maps} dealt maps keep a full route.`);
