const assert = require("node:assert/strict");

// Where shamans cast: the circles a player lays out on the rivals' boards, and the Spell
// Breaker that answers them.
const {Field, STATUS, publicSnapshot} = require("../src/rules/field.js");
const {TOWERS, TICK, START} = require("../src/rules/config.js");
const {TRAP} = require("../src/rules/towers.js");
const {MARK_LIMIT, MARK_POWER, MARK_REACH, goodMarks, inMark, whyNotMark} = require("../src/rules/marks.js");
const {SPELLS, SPELL_KEYS, unitStats} = require("../src/rules/training.js");
const {soloWave} = require("../src/rules/waves.js");
const {Bot} = require("../src/rules/bot.js");
const {createPeers} = require("./host-authority.cjs");

const open = options => Object.assign(new Field(1, options), {gold: 1e5, sendGold: 1e5});
const ALL = {spell: "haste", ...Object.fromEntries(SPELL_KEYS.map(key => [`spell.${key}`, 1]))};
const wave = marks => [["goblin", 1], ["shaman", 1, {marks}], ["goblin", 1]];
// Runs the wave to its end and tells what was cast, [spell, x, y], and broken.
const casts = (field, each) => {
  const heard = {cast: [], broken: []}, emit = field.emit.bind(field);
  field.emit = (kind, value) => { heard[kind]?.push(kind === "cast" ? [value.spell, value.x, value.y] : value); return emit(kind, value); };
  for (let t = 0; (field.queue.length || field.creeps.length) && t < 120; t += TICK) field.step(), each?.();
  return heard;
};
{
  // What a player may lay out.
  const field = open(), mark = ["haste", 5, 6];
  assert.equal(field.whyNotMark([mark]), "teach the Shaman this spell first");
  field.trained = {spell: "haste", "spell.haste": 1};
  for (const [marks, why] of [
    [[mark], null], [[], null], [[mark, mark, mark, mark], `a Shaman has only ${MARK_LIMIT} circles`], ["x", `a Shaman has only ${MARK_LIMIT} circles`],
    [[["heal", 5, 6]], "teach the Shaman this spell first"], [[["fire", 5, 6]], "unknown spell"], [[["constructor", 5, 6]], "unknown spell"],
    [[["haste", 11, 6]], "off the field"], [[["haste", 5.5, 6]], "off the field"], [[["haste", 5]], "unknown spell"], [[null], "unknown spell"]
  ]) assert.equal(whyNotMark(field.trained, marks), why, JSON.stringify(marks)), assert.equal(field.markSpells(marks), !why);
}
{
  // They go with every wave and stay until they are changed; shamans alone carry them.
  const waves = [], field = open({launch: units => waves.push(units)}), marks = [["haste", 5, 3], ["heal", 5, 9]];
  field.trained = {...ALL};
  assert(field.markSpells(marks));
  field.queueUnit("goblin"), field.queueUnit("shaman"), field.endRound(), field.endRound();
  assert.deepEqual(waves[0], [["goblin", 1], ["shaman", 1, {marks}]]);
  assert.deepEqual(waves[1], waves[0]);
  assert.deepEqual(field.lastWave, [["goblin", 1], ["shaman", 1]], "The plan is kept apart from the queue");
  assert(field.markSpells([])), field.endRound();
  assert.deepEqual(waves[2], [["goblin", 1], ["shaman", 1]]);
}
{
  // Each circle gets its own spell, stronger than in passing, and there is none outside.
  const marks = [["haste", START.c, 3], ["shield", START.c, 10]], field = open();
  field.receiveWave(wave(marks), 2, 1, ALL);
  let most = 0;
  const {cast} = casts(field, () => { for (const {shield = 0, maxHp} of field.creeps) most = Math.max(most, shield / maxHp); });
  assert.deepEqual(cast.map(([spell]) => spell), ["haste", "shield"]);
  cast.forEach(([, x, y], i) => assert(inMark(marks[i], {x, y}), "It casts as soon as it is inside"));
  assert(Math.abs(most - SPELLS.shield.amount * MARK_POWER) < 1e-6);
  // By itself it goes on casting the one spell it knows best.
  const alone = open();
  for (const [r, gap] of [[3, 10], [6, 0], [9, 10]]) for (let c = 0; c < 11; c++) if (c !== gap) assert(alone.build(c, r, "barricade"));
  alone.receiveWave(wave(), 2, 1, ALL);
  const {cast: free} = casts(alone);
  assert(free.length > 2 && free.every(([spell]) => spell === "haste"));
}
{
  // Two circles on one spot give both spells at once.
  const field = open(), both = STATUS.haste | STATUS.ward;
  field.receiveWave(wave([["haste", START.c, 5], ["ward", START.c, 5]]), 2, 1, ALL);
  let seen = 0;
  casts(field, () => { for (const creep of field.creeps) if ((field.statusBits(creep) & both) === both) seen++; });
  assert(seen);
}
{
  // A Spell Breaker takes what is cast near it and ends what is on whoever comes near.
  const field = open(), {range} = TOWERS.breaker.lv[0], at = [START.c, 8];
  field.receiveWave(wave([["haste", START.c, 8]]), 2, 1, ALL);
  assert(field.build(...at, "breaker"));
  assert(!field.blocked[8 * 11 + START.c], "It blocks nothing");
  assert(casts(field).cast.length, "One just laid works from the next wave on");
  field.endRound();
  const hidden = () => publicSnapshot(field.snapshot(true)).tw.length === 0;
  assert(hidden());
  field.receiveWave(wave([["haste", START.c, 8], ["shield", START.c, 5]]), 2, 1, ALL);
  const near = (creep, edge = 0) => Math.hypot(creep.x - at[0] - .5, creep.y - at[1] - .5) <= range - edge;
  let shielded = 0;
  const {cast, broken} = casts(field, () => {
    // Whoever has just stepped near it still has theirs until the next step.
    for (const creep of field.creeps) if (field.has(creep, "shield")) shielded++, assert(creep.dying || !near(creep, .2));
  });
  assert(shielded), assert(broken.length), assert(!hidden(), "Everyone sees it once it has worked");
  assert.deepEqual(cast.map(([spell]) => spell), ["shield"]);
  field.endRound(), assert(hidden(), "It is set again for the next wave, unseen");
  // It takes a spell from a shaman that casts by itself as well.
  assert.equal([...field.towers.values()][0].state, TRAP.set);
  field.receiveWave(wave(), 2, 1, ALL);
  assert(casts(field).cast.every(([, x, y]) => !near({x, y})));
}
{
  // At most two, for what they cost.
  const field = open();
  assert(field.build(1, 5, "breaker") && field.build(3, 5, "breaker"));
  assert.equal(field.build(5, 5, "breaker"), null);
  field.sell(1, 5), field.sell(3, 5);
  assert.equal(field.gold, 1e5);
}
{
  // Rivals never see the circles; the owner's mirror does, at once, and a new host carries on.
  const field = open(), marks = [["haste", 5, 6], ["heal", 2, 3]];
  field.trained = {...ALL}, field.markSpells(marks);
  const row = field.snapshot(true, true);
  assert.deepEqual(row.mk, marks);
  assert(!("mk" in publicSnapshot(row)));
  const mirror = new Field(1, {readOnly: true});
  mirror.applySnapshot(row);
  assert(mirror.predict({op: "mark", marks: [marks[1]]}));
  assert.deepEqual(mirror.marks, [marks[1]]);
  assert.equal(mirror.predict({op: "mark", marks: [["fire", 1, 1]]}), false);
  const next = new Field(1);
  next.restore(JSON.parse(JSON.stringify(row)));
  assert.deepEqual(next.marks, marks);
  // In the middle of a wave, too.
  field.build(START.c, 9, "breaker"), field.endRound(), field.receiveWave(wave([["haste", START.c, 3], ["shield", START.c, 9]]), 2, 1, ALL);
  for (let i = 0; i < 200; i++) field.step();
  next.restore(JSON.parse(JSON.stringify(field.snapshot(true, true))));
  for (let i = 0; i < 900; i++) field.step(), next.step();
  assert.deepEqual(next.creepRows(), field.creepRows());
}
{
  // Circles nobody picked lie where the towers are, apart from each other and from breakers.
  const field = open({researched: ["mage"]});
  assert.deepEqual(goodMarks(field, ["haste"]), [], "Nothing to cast for yet");
  for (const r of [4, 5, 6]) assert(field.build(START.c + 1, r, "archer")), assert(field.build(START.c - 1, r, "mage"));
  const marks = goodMarks(field, SPELL_KEYS);
  assert.equal(whyNotMark(ALL, marks), null), assert(marks.length > 1);
  for (const [, , r] of marks) assert(r >= 1 && r <= 12);
  const [[, c, r]] = marks, away = goodMarks(field, SPELL_KEYS, {avoid: [[c, r]]});
  assert(away.every(([, x, y]) => Math.hypot(x - c, y - r) > TOWERS.breaker.lv[0].range + MARK_REACH));
  // The shaman of a later solo wave does so on the board it comes to.
  const {units, trained} = soloWave(13);
  assert.equal(units.find(([unit]) => unit === "shaman")[2].marks, "best");
  field.receiveWave(units, 0, 13, trained);
  const specs = field.queue.filter(({spec}) => spec.unit === "shaman").map(({spec}) => spec.spell.marks);
  assert(specs.length && specs.every(list => whyNotMark(trained, list) === null));
  const empty = open();
  empty.receiveWave(units, 0, 13, trained);
  assert(empty.queue.every(({spec}) => !spec.spell?.marks), "Without towers it casts by itself");
  assert(unitStats("shaman", ALL).spell.power === 1);
}
{
  // A hard bot lays Spell Breakers where spells were cast, once they were.
  const field = open(), bot = new Bot(field, {level: "hard", seed: 5});
  Object.defineProperty(bot, "walls", {value: []});
  field.round = 6, bot.layTraps();
  const laid = () => [...field.towers.values()].filter(tower => tower.type === "breaker");
  assert.equal(laid().length, 0);
  field.receiveWave(wave([["haste", START.c, 8]]), 2, 1, ALL);
  casts(field, () => bot.watch([]));
  field.endRound(), bot.layTraps();
  assert.equal(laid().length, 1, "One is enough for one circle");
  assert(Math.hypot(laid()[0].c - START.c, laid()[0].r - 8) <= TOWERS.breaker.lv[0].range + MARK_REACH);
  assert.deepEqual(new Bot(field, {level: "hard"}).casts, []);
  const heir = new Bot(field, {level: "hard"});
  heir.restore(JSON.parse(JSON.stringify(bot.state())));
  assert.deepEqual([heir.casts, heir.met], [bot.casts, bot.met]);
}
{
  // A guest sees its circles before the host answers, so a quick second tap adds to the first.
  const room = createPeers([1, 2]);
  room.start();
  const host = room.hostMatch(), guest = room.peers.get(2).match, theirs = host.authoritativeFields.get(2);
  const first = ["haste", START.c, 4], second = ["shield", START.c, 9];
  Object.assign(theirs.trained, ALL);
  host.broadcastFields(false), host.publish(), room.drain();
  assert.equal(guest.markSpells([...guest.field.marks, first]), null);
  assert.deepEqual(guest.field.marks, [first]);
  assert.equal(guest.markSpells([...guest.field.marks, second]), null);
  // An older snapshot must not take them back.
  guest.mirrorOwn();
  assert.deepEqual(guest.field.marks, [first, second]);
  assert.deepEqual(theirs.marks, [], "Only the host's answer makes them real");
  room.drain();
  assert.equal(guest.predictions.size, 0);
  assert.deepEqual([guest.field.marks, theirs.marks], [[first, second], [first, second]]);
  // Taking one away shows at once as well, and what the host refuses goes back.
  assert.equal(guest.markSpells([second]), null);
  assert.deepEqual(guest.field.marks, [second]);
  room.drain();
  delete theirs.trained["spell.haste"];
  assert.equal(guest.markSpells([first]), null);
  assert.deepEqual(guest.field.marks, [first]);
  room.drain();
  assert.equal(guest.predictions.size, 0);
  assert.deepEqual([guest.field.marks, theirs.marks], [[second], [second]]);
}
console.log("Shamans cast in the circles laid out for them, and a Spell Breaker stops them");
