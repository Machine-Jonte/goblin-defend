// The Training Ground: what training costs and does, what each unit is weak and
// strong against, the shaman's four spells, and that all of it survives a snapshot.
const assert = require("node:assert/strict");
const { Field, STATUS, POISONED_REGROWTH } = require("../src/rules/field.js");
const { buildAllowance, sendAllowance, UNITS } = require("../src/rules/config.js");
const { interpolateCreeps } = require("../src/net/snapshot.js");
const { RESEARCH_KEYS } = require("../src/rules/research.js");
const { TRAINING_KEYS, SEND_KEYS, SPELL_KEYS, SPELL_COST, SPELL_SWITCH_COST, SPELLS, lookOf, readLook, trainingCost, unitStats, packSize } = require("../src/rules/training.js");

// A field with its Training Ground in a corner, out of the way.
function grounds(seat, options) {
  const field = new Field(seat, options);
  field.gold += 30;
  assert(field.build(9, 12, "training"));
  return field;
}

// Lessons take build gold and leave send gold alone. The first of every kind costs no
// more than two rounds pay early on, and none more than a match has time for.
{
  const field = grounds(1);
  for (const key of TRAINING_KEYS) {
    field.trained = {};
    assert(trainingCost({}, key) <= 2 * buildAllowance(6), key);
    for (let cost; (cost = trainingCost(field.trained, key)) !== null;) {
      assert(cost <= buildAllowance(25), `${key} at ${cost}`);
      field.gold = cost - 1, field.sendGold = 1e5;
      assert.equal(field.whyNotTrain(key), "not enough gold", "Send gold does not pay for it");
      field.gold = cost, field.sendGold = 0;
      assert.equal(field.whyNotTrain(key), null);
      assert(field.train(key));
      assert.deepEqual([field.gold, field.sendGold], [0, 0]);
    }
    assert(["fully trained", "the Shaman knows this spell"].includes(field.whyNotTrain(key)));
  }
  assert.equal(field.whyNotTrain("orc.magic"), "unknown training");
  assert.deepEqual(SEND_KEYS, ["goblin", "orc", "troll", "shaman"]);
  assert(UNITS.goblin.n > 1 && UNITS.troll.hp > 1.8 * UNITS.orc.hp && UNITS.troll.speed < UNITS.orc.speed, "A pack, and a big slow one");
}

// It takes the building, which grows with what is taught in it; what was taught
// outlives it, and there is only one.
{
  const field = new Field(1);
  field.gold = 1e5;
  assert.equal(field.whyNotTrain("orc.health"), "build a Training Ground first");
  assert.equal(field.train("orc.health"), false);
  const building = field.build(9, 11, "training");
  assert.equal(building.lvl, 0);
  assert.equal(field.towerAt(10, 12), building, "It covers two by two tiles");
  assert.equal(field.whyNot(2, 5, "training"), "you can have only one Training Ground");
  const stages = [];
  for (const key of TRAINING_KEYS) while (field.train(key)) stages.push(building.lvl);
  assert.deepEqual([stages[2], stages[3], stages[11], stages[23], stages.at(-1)], [0, 1, 2, 3, 3]);
  const taught = { ...field.trained };
  assert(field.sell(9, 11));
  assert.deepEqual(field.trained, taught);
  assert.equal(field.build(2, 5, "training").lvl, 3, "Built again, it is as it was");
}

// No shaman without a spell, and another can be bought in its place.
{
  const field = grounds(1);
  field.gold = field.sendGold = 1000;
  assert.equal(field.whyNotSend("shaman"), "teach the Shaman a spell first");
  assert.equal(field.whyNotSend("golem"), "unknown unit", "Creatures the game no longer has cannot be sent");
  assert(field.train("spell.ward"));
  assert.equal(field.gold, 1000 - SPELL_COST);
  assert.equal(field.train("spell.ward"), false, "It knows that one");
  assert(field.train("spell.heal"));
  assert.equal(field.trained.spell, "heal");
  assert.deepEqual([field.gold, field.sendGold], [1000 - SPELL_COST - SPELL_SWITCH_COST, 1000]);
  // One it was taught before costs nothing, whatever the purse, and is no new lesson.
  field.gold = 0;
  const known = { ...field.trained };
  assert(field.train("spell.ward") && field.train("spell.heal"));
  assert.deepEqual([field.gold, field.trained], [0, known]);
  assert.equal(field.whyNotTrain("spell.haste"), "not enough gold");
  for (const key of SEND_KEYS) assert(field.queueUnit(key));
}

// Training counts for what sets out after it, the queue included.
{
  const waves = [], field = grounds(1, { launch: (...wave) => waves.push(wave) });
  field.gold = field.sendGold = 1000;
  field.queueUnit("goblin");
  field.train("goblin.count"), field.train("goblin.health");
  assert.equal(field.outboxCount, UNITS.goblin.n + 1);
  field.endRound();
  assert.deepEqual(waves, [[[["goblin", 1]], { "goblin.count": 1, "goblin.health": 1 }]]);
  const rival = new Field(2);
  rival.receiveWave(waves[0][0], 1, 0, waves[0][1]);
  assert.equal(rival.queue.length, packSize("goblin", waves[0][1]));
  assert.equal(rival.queue[0].spec.hp, Math.round(UNITS.goblin.hp * 1.05));
  assert(unitStats("goblin", {}, 11).hp > unitStats("goblin", {}, 1).hp * 3, "Later rounds bring tougher creatures");
}

// How much of a wave a defence lets through.
function leaks(towers, unit, count, trained) {
  const field = new Field(1, { researched: RESEARCH_KEYS });
  field.gold = field.lives = 1e6;
  for (const [type, c, r, level = 0] of towers) {
    assert(field.build(c, r, type), type);
    for (let n = 0; n < level; n++) assert(field.upgrade(c, r));
  }
  field.receiveWave([[unit, count]], 2, 1, trained);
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
assert.deepEqual([hits("orc", {}), hits("orc", { splash: 1 }), hits("orc", { splash: 1 }, { "orc.splash": 3 }), hits("orc", { area: true }), hits("goblin", { splash: 1 })], [100, 50, 35, 50, UNITS.goblin.hp]);
{
  const through = (type, unit) => leaks(row(type), unit, 10) / (10 * UNITS[unit].n * UNITS[unit].lives);
  assert(through("siege", "goblin") < through("archer", "goblin"), "Splash stops swarms better than single shots");
  assert(through("archer", "orc") < through("siege", "orc"), "Single shots stop orcs better than splash");
}

// Slows bite a goblin hardest.
{
  const slowed = (unit, trained) => {
    const field = new Field(1);
    field.spawn({ ...unitStats(unit, trained), unit });
    field.hurt(field.creeps[0], 1, { kind: "frost", slow: .3, slowT: 5 });
    return Math.round(field.slowOf(field.creeps[0]) * 1000) / 1000;
  };
  assert.deepEqual([slowed("orc"), slowed("goblin")], [.3, .45]);
}

// A troll heals all the time, under fire too, half as fast while poisoned, and never
// above its health.
{
  const field = new Field(1);
  field.spawn({ ...unitStats("troll", { "troll.regrowth": 1 }), unit: "troll", speed: 0 });
  const troll = field.creeps[0], full = troll.hp;
  field.hurt(troll, 300, { kind: "bolt" });
  const second = (each = () => {}) => {
    const from = troll.hp;
    for (let n = 0; n < 30; n++) each(), field.step();
    return Math.round((troll.hp - from) * 1000) / 1000;
  };
  const healing = Math.round(full * (UNITS.troll.regrowth + .0025) * 1000) / 1000;
  assert.equal(second(), healing, "Right after a hit");
  assert.equal(second(() => field.hurt(troll, 1, { kind: "bolt" })), Math.round((healing - 30) * 1000) / 1000, "Under constant fire");
  field.hurt(troll, 0, { kind: "bolt", poisonDps: 3, poisonT: 1 });
  assert(Math.abs(second() - (healing * POISONED_REGROWTH - 3)) < .01, "Weaker while poisoned");
  field.step();
  assert(!field.has(troll, "poison"));
  assert.equal(second(), healing, "In full again once the poison is over");
  field.hurt(troll, 0, { kind: "bolt", burnDps: 3, burnT: 1 });
  assert(Math.abs(second() - (healing - 3)) < .01, "Fire does not weaken it");
  for (let n = 0; n < 30 * 60; n++) field.step();
  assert.equal(troll.hp, full);
  field.hurt(troll, 1e6, { kind: "bolt" });
  second();
  assert.equal(troll.hp, 0, "The dead stay dead");
}

// What it is trained in shows on it, on its opponent's arena too.
{
  const trained = { "orc.health": 10, "orc.armor": 5, "orc.splash": 3, "shaman.power": 4, spell: "ward" };
  assert.deepEqual(readLook("orc", lookOf("orc", trained)), { health: 10, armor: 5, splash: 3, spell: null });
  assert.deepEqual(readLook("shaman", lookOf("shaman", trained)), { health: 0, power: 4, casting: 0, spell: "ward" });
  const field = new Field(1);
  field.receiveWave([["orc", 1]], 2, 0, trained);
  while (!field.creeps.length) field.step();
  assert.equal(interpolateCreeps({ cur: field.snapshot(false) }, 0)[0].look, lookOf("orc", trained));
}

// Each spell does its work, on its own side only, and again after its cooldown.
function party(spell, trained = {}) {
  const field = grounds(1);
  const add = (unit, from, x, y) => {
    field.spawn({ ...unitStats(unit, { spell, ...trained }), unit, from });
    return Object.assign(field.creeps.at(-1), { x, y });
  };
  return { field, shaman: add("shaman", 2, 5.5, 3), friend: add("goblin", 2, 5.5, 4), stranger: add("goblin", 3, 5.5, 4), far: add("goblin", 2, 5.5, 8) };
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
  field.hurt(friend, friend.maxHp * SPELLS.shield.amount, { kind: "bolt" });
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
  assert(Math.abs(friend.hp - friend.maxHp * (.5 + SPELLS.heal.amount)) < .01);
  assert.deepEqual([field.statusBits(friend), field.statusBits(shaman)], [STATUS.heal, 0], "Only who was healed shows it");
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
  field.T = SPELLS.ward.amount + .1;
  field.hurt(friend, 1, chill);
  assert(field.slowOf(friend) > 0);
}

// Every level of Quick casting reaches more of a crowd, with any spell and any Spell power.
for (const spell of SPELL_KEYS) for (const power of [0, 4]) {
  const reached = [0, 1, 2, 3].map(casting => {
    const { field, shaman } = party(spell, { "shaman.casting": casting, "shaman.power": power });
    for (let n = 1; n < 40; n++) {
      field.spawn({ ...unitStats("orc"), unit: "orc", from: 2 });
      Object.assign(field.creeps.at(-1), { x: shaman.x, y: shaman.y + n / 10, hp: 1, slow: .3, slowUntil: 9 });
    }
    field.castSpells();
    assert.equal(field.eventLog.at(-1)[3].reach.toFixed(3), shaman.spell.reach.toFixed(3), "The ring is drawn as wide");
    return field.creeps.filter(c => c.unit === "orc" && (spell === "heal" ? c.hp > 1 : field.has(c, spell))).length;
  });
  assert(reached.every((count, n) => !n || count > reached[n - 1]), `${spell}, power ${power}: ${reached}`);
}

// A new host carries on with the training, the spell and what is under way.
{
  const { field, friend } = party("shield");
  field.gold = 1000;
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
  mirror.gold = 100;
  assert(mirror.predict({ op: "train", k: "orc.health" }));
  assert.deepEqual([mirror.trained["orc.health"], mirror.gold, field.trained["orc.health"]], [1, 100 - trainingCost({}, "orc.health"), undefined]);
}
console.log("PASS: training prices and effects, splash against orcs, slows against goblins, the four spells, switching spells, troll regrowth, looks, restore and prediction.");
