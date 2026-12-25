// The Training Ground: what training costs and does, what each unit is weak and
// strong against, the shaman's four spells, and that all of it survives a snapshot.
const assert = require("node:assert/strict");
const { Field, STATUS } = require("../src/rules/field.js");
const { sendAllowance, UNITS, ROUND_SECONDS } = require("../src/rules/config.js");
const { RESEARCH_KEYS } = require("../src/rules/research.js");
const { TRAINING_KEYS, SEND_KEYS, SPELL_KEYS, SPELL_COST, trainingCost, unitStats, packSize } = require("../src/rules/training.js");

// A field with its Training Ground in a corner, out of the way.
function grounds(seat, options) {
  const field = new Field(seat, options);
  field.gold += 30;
  assert(field.build(9, 12, "training"));
  return field;
}

// Nothing costs more than the smallest allowance, so nothing is out of reach.
{
  const field = grounds(1);
  for (const key of TRAINING_KEYS) {
    field.trained = {};
    for (let cost; (cost = trainingCost(field.trained, key)) !== null;) {
      assert(cost < sendAllowance(1), `${key} at ${cost}`);
      field.sendGold = cost;
      assert.equal(field.whyNotTrain(key), null);
      assert(field.train(key));
      assert.equal(field.sendGold, 0);
    }
    assert(["fully trained", "the Shaman knows its spell already"].includes(field.whyNotTrain(key)));
  }
  assert.equal(field.whyNotTrain("orc.magic"), "unknown training");
  assert.equal(UNITS.slime.cost, UNITS.orc.cost, "Four small ones cost what a big one does");
  assert.equal(UNITS.slime.n, 4);
}

// It takes the building, which grows with what is taught in it; what was taught
// outlives it, and there is only one.
{
  const field = new Field(1);
  field.sendGold = 1e5;
  assert.equal(field.whyNotTrain("orc.health"), "build a Training Ground first");
  assert.equal(field.train("orc.health"), false);
  const building = field.build(9, 11, "training");
  assert.equal(building.lvl, 0);
  assert.equal(field.towerAt(10, 12), building, "It covers two by two tiles");
  field.gold = 1000;
  assert.equal(field.whyNot(2, 5, "training"), "you can have only one Training Ground");
  const stages = [];
  for (const key of TRAINING_KEYS) while (field.train(key)) stages.push(building.lvl);
  assert.deepEqual([stages[2], stages[3], stages[11], stages[23], stages.at(-1)], [0, 1, 2, 3, 3]);
  const taught = { ...field.trained };
  assert(field.sell(9, 11));
  assert.deepEqual(field.trained, taught);
  assert.equal(field.build(2, 5, "training").lvl, 3, "Built again, it is as it was");
}

// One spell for good, and no shaman without one.
{
  const field = grounds(1);
  field.sendGold = 1000;
  assert.equal(field.whyNotSend("shaman"), "teach the Shaman a spell first");
  assert.equal(field.whyNotSend("golem"), "unknown unit", "The old roster is out of the menu");
  assert(field.train("spell.ward"));
  assert.equal(field.sendGold, 1000 - SPELL_COST);
  for (const key of SPELL_KEYS) assert.equal(field.train(`spell.${key}`), false);
  assert.equal(field.trained.spell, "ward");
  for (const key of SEND_KEYS) assert(field.queueUnit(key));
}

// Training counts for what sets out after it, the queue included.
{
  const waves = [], field = grounds(1, { launch: (...wave) => waves.push(wave) });
  field.sendGold = 1000;
  field.queueUnit("slime");
  field.train("slime.count"), field.train("slime.health");
  assert.equal(field.outboxCount, 5);
  field.endRound();
  assert.deepEqual(waves, [[[["slime", 1]], { "slime.count": 1, "slime.health": 1 }]]);
  const rival = new Field(2);
  rival.receiveWave(waves[0][0], 1, 0, waves[0][1]);
  assert.equal(rival.queue.length, packSize("slime", waves[0][1]));
  assert.equal(rival.queue[0].spec.hp, 150);
  assert(unitStats("slime", {}, ROUND_SECONDS * 10).hp > unitStats("slime", {}, 0).hp * 3, "Later rounds bring tougher creatures");
}

// How much of a wave a defence lets through.
function leaks(towers, unit, count, trained, T = 0) {
  const field = new Field(1, { researched: RESEARCH_KEYS });
  field.gold = field.lives = 1e6;
  for (const [type, c, r, level = 0] of towers) {
    assert(field.build(c, r, type), type);
    for (let n = 0; n < level; n++) assert(field.upgrade(c, r));
  }
  field.receiveWave([[unit, count]], 2, T, trained);
  for (let n = 0; n < 30 * 60 && (field.queue.length || field.creeps.length); n++) field.step();
  return 1e6 - field.lives;
}
const row = type => [2, 4, 6, 8, 10, 12].map((r, n) => [type, n % 2 ? 4 : 6, r]);
const hits = (unit, shot, trained) => {
  const field = new Field(1), creep = { ...unitStats(unit, trained), unit, dying: 0 };
  field.spawn(creep);
  const target = field.creeps[0], hp = target.hp;
  field.hurt(target, 100, { kind: "bolt", ...shot });
  return Math.round(hp - target.hp);
};
assert.deepEqual([hits("orc", {}), hits("orc", { splash: 1 }), hits("orc", { splash: 1 }, { "orc.splash": 3 }), hits("orc", { area: true }), hits("slime", { splash: 1 })], [100, 50, 20, 50, 100]);
{
  const orcs = leaks(row("siege"), "orc", 6) / (6 * UNITS.orc.lives), slimes = leaks(row("siege"), "slime", 6) / (6 * UNITS.slime.n);
  assert(orcs > slimes, `Splash stops swarms better than orcs (${slimes} and ${orcs} got through)`);
  const orcsPastSingle = leaks(row("sniper"), "orc", 6) / (6 * UNITS.orc.lives), slimesPastSingle = leaks(row("sniper"), "slime", 6) / (6 * UNITS.slime.n);
  assert(slimesPastSingle > orcsPastSingle, `Single shots stop orcs better than swarms (${orcsPastSingle} and ${slimesPastSingle} got through)`);
}

// Slows bite a runner hardest; sure feet help.
{
  const slowed = (unit, trained) => {
    const field = new Field(1);
    field.spawn({ ...unitStats(unit, trained), unit });
    field.hurt(field.creeps[0], 1, { kind: "frost", slow: .3, slowT: 5 });
    return Math.round(field.slowOf(field.creeps[0]) * 1000) / 1000;
  };
  assert.deepEqual([slowed("orc"), slowed("runner"), slowed("runner", { "runner.footing": 3 })], [.3, .45, .315]);
}

// Each spell does its work, on its own side only, and again after its cooldown.
function party(spell, trained = {}) {
  const field = grounds(1);
  const add = (unit, from, x, y) => {
    field.spawn({ ...unitStats(unit, { spell, ...trained }), unit, from });
    return Object.assign(field.creeps.at(-1), { x, y });
  };
  return { field, shaman: add("shaman", 2, 5.5, 3), friend: add("runner", 2, 5.5, 4), stranger: add("runner", 3, 5.5, 4), far: add("runner", 2, 5.5, 8) };
}
{
  const { field, shaman, friend, stranger, far } = party("haste");
  field.castSpells();
  assert(field.has(friend, "haste") && field.has(shaman, "haste") && !field.has(stranger, "haste") && !field.has(far, "haste"));
  assert.equal(field.statusBits(friend), STATUS.haste);
  assert.equal(shaman.castAt, 6);
  assert.equal(field.eventLog.at(-1)[2], "cast");
  const from = [friend.y, stranger.y];
  field.creeps.forEach(c => { c.tc = 5, c.tr = 14; });
  field.moveCreeps(.1);
  assert(friend.y - from[0] > (stranger.y - from[1]) * 1.25);
  assert.equal(field.paceOf(shaman), friend.speed, "The shaman keeps up");
}
{
  const { field, friend } = party("shield");
  field.castSpells();
  const hp = friend.hp;
  field.hurt(friend, friend.maxHp * .2, { kind: "bolt" });
  assert.equal(friend.hp, hp);
  assert(!field.has(friend, "shield"), "A spent shield is gone");
  field.hurt(friend, 10, { kind: "bolt" });
  assert.equal(friend.hp, hp - 10);
}
{
  const { field, shaman, friend } = party("heal");
  field.castSpells();
  assert(!shaman.castAt, "Nobody hurt, nothing cast");
  friend.hp = friend.maxHp / 2;
  field.castSpells();
  assert(Math.abs(friend.hp - friend.maxHp * .62) < .01);
}
{
  const { field, shaman, friend } = party("ward");
  field.castSpells();
  assert(!shaman.castAt);
  const chill = { kind: "frost", slow: .3, slowT: 9, poisonSlow: .5, poisonDps: 1, poisonT: 9 };
  field.hurt(friend, 1, chill);
  assert(field.slowOf(friend) > 0);
  field.castSpells();
  assert.equal(field.slowOf(friend), 0);
  field.hurt(friend, 1, chill);
  assert.equal(field.slowOf(friend), 0, "Immune for a while");
  assert(field.has(friend, "poison"), "The poison itself still works");
  field.T = 3;
  field.hurt(friend, 1, chill);
  assert(field.slowOf(friend) > 0);
}

// A new host carries on with the training, the spell and what is under way.
{
  const { field, friend } = party("shield");
  field.sendGold = 1000;
  field.train("spell.shield"), field.train("shaman.power");
  field.castSpells();
  const copy = new Field(1);
  copy.restore(field.snapshot(true, true));
  assert.deepEqual(copy.trained, field.trained);
  for (const arena of [field, copy]) for (let n = 0; n < 300; n++) arena.step();
  assert.deepEqual(copy.snapshot(true, true).full, field.snapshot(true, true).full);
  const mirror = new Field(1, { readOnly: true });
  mirror.applySnapshot(field.snapshot(true));
  assert.deepEqual(mirror.trained, field.trained);
  mirror.sendGold = 100;
  assert(mirror.predict({ op: "train", k: "orc.health" }));
  assert.deepEqual([mirror.trained["orc.health"], mirror.sendGold, field.trained["orc.health"]], [1, 80, undefined]);
}
console.log("PASS: training prices and effects, splash against orcs, slows against runners, the four spells, one spell for good, restore and prediction.");
