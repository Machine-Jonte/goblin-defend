const assert = require("node:assert/strict");
const {interpolateCreeps, interpolateShots} = require("../src/net/snapshot.js");
const snapshot = {
  prev: {c: [[1, 2, "goblin", 80, 0, 1001]], sh: [{id: 2001, x: 1, y: 2}]},
  cur: {c: [[2, 4, "goblin", 40, 0, 1001]], sh: [{id: 2001, x: 3, y: 4, kind: "arrow"}]},
  prevAt: 10,
  at: 10.1
};
const halfway = interpolateCreeps(snapshot, 10.15)[0];
assert(Math.abs(halfway.x - 1.5) < 1e-9);
assert(Math.abs(halfway.y - 3) < 1e-9);
assert.equal(halfway.hp, 40, "Health always comes from the current authoritative state");
assert.equal(halfway.id, 1001, "Stable IDs are not truncated");
assert.equal(interpolateCreeps(snapshot, 9)[0].x, 1, "Never extrapolate backwards");
assert.equal(interpolateCreeps(snapshot, 11)[0].x, 2, "Never extrapolate beyond the host");
snapshot.cur.c[0][4] = 1;
assert.equal(interpolateCreeps(snapshot, 10.15)[0].x, 2, "Deaths stay at their authoritative position");
assert.equal(interpolateCreeps(snapshot, 10.15)[0].dying, true);
const shot = interpolateShots(snapshot, 10.15)[0];
assert(Math.abs(shot.x - 2) < 1e-9);
assert(Math.abs(shot.y - 3) < 1e-9);
assert.equal(shot.kind, "arrow");
assert.equal(snapshot.cur.sh[0].x, 3, "Interpolation does not mutate authority");
assert.equal(interpolateShots({cur: {}}, 0).length, 0);
assert.equal(interpolateCreeps({cur: {c: Array.from({length: 120}, (_, id) => [1, 2, "goblin", 100, 0, id + 1000])}}, 0).length, 120);
console.log("PASS: bounded creature/projectile interpolation, authoritative health and deaths, stable IDs and crowded arenas.");
