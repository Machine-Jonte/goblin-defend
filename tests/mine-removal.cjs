const assert = require("node:assert/strict");
const {Field} = require("../src/rules/field.js");
const {TOWERS, TOWER_KEYS} = require("../src/rules/config.js");
const {Bot} = require("../src/rules/bot.js");

assert(TOWERS.mine, "Legacy mine definition remains available to restoration");
assert(!TOWER_KEYS.includes("mine"), "Mine is absent from available builds");
const field = new Field(1);
field.gold = 10000;
const before = field.snapshot(true, true);
assert.equal(field.whyNot(4, 7, "mine"), "that tower is no longer available");
assert.equal(field.build(4, 7, "mine"), null);
assert.deepEqual(field.snapshot(true, true), before, "Rejected mines change no gold, income or state");

// Construct the state an older game saved, without allowing a new build.
const legacy = new Field(1);
legacy.towers.set(81, {id: 1, c: 4, r: 7, i: 81, type: "mine",
  lvl: 0, cd: 0, spent: 120, aim: 0, fired: -9});
legacy.blocked[81] = 1;
legacy.income += TOWERS.mine.lv[0].income;
legacy.nextId = 2;
const saved = legacy.snapshot(true, true);
const restored = new Field(1);
restored.restore(saved);
assert.deepEqual(restored.snapshot(true, true).full, saved.full);
assert.equal(restored.towers.get(81).type, "mine");
assert.equal(restored.income, legacy.income);
assert.equal(restored.build(3, 7, "mine"), null);
assert(restored.sell(4, 7), "Legacy mine can still be removed safely");
assert.equal(restored.income, 10);

const botField = new Field(2);
botField.gold = 100000;
const bot = new Bot(botField);
for (let i = 0; i < 100; i++) bot.defend();
assert([...botField.towers.values()].every(tower => tower.type !== "mine"));
console.log("PASS: no available/new mines or new mine income; legacy reconnect/selling preserved; bot builds exclude mines.");
