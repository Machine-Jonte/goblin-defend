// The map on the New game screen's table keeps to the rules of a real arena.
const assert = require("node:assert/strict");
const path = require("node:path");
const {buildSync} = require("esbuild");
const built = buildSync({stdin: {contents: 'export {mapPlan} from "./render/camp-map.js"; export {Field} from "./rules/field.js"; export {START, GOAL} from "./rules/config.js";', resolveDir: path.join(__dirname, "../src")}, bundle: true, format: "cjs", write: false, platform: "node"});
const loaded = {exports: {}};
new Function("module", "exports", "require", built.outputFiles[0].text)(loaded, loaded.exports, require);
const {mapPlan, Field, START, GOAL} = loaded.exports;

const all = mapPlan(25, 4).checkpoints;
assert.equal(all.length, 4);
for (let coverage = 0; coverage <= 25; coverage++) for (let count = 0; count <= 4; count++) {
  const {rocks, towers, checkpoints, route} = mapPlan(coverage, count), what = `${coverage}% rocks, ${count} checkpoints`;
  assert.deepEqual(checkpoints, all.slice(0, count), "Checkpoints stay where they are: " + what);
  const taken = [...rocks, ...towers, ...checkpoints];
  assert.equal(new Set(taken).size, taken.length, "Nothing shares a tile: " + what);
  // The route is the one creatures would take in a match on this map.
  const field = new Field(1, {seed: 1, obstacles: [...rocks, ...towers], checkpoints});
  assert.deepEqual(route, field.route(), "The game's own route: " + what);
  assert.deepEqual([route[0], route.at(-1)], [[START.c, START.r], [GOAL.c, GOAL.r]]);
  let from = 0;
  for (const cell of checkpoints) { from = route.findIndex(([c, r], i) => i >= from && r * 11 + c === cell); assert(from >= 0, "Every checkpoint in order: " + what); }
}
console.log("camp map passed");
