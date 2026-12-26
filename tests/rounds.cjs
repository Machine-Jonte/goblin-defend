const assert = require("node:assert/strict");

// Rounds: what they pay, how waves are queued and set out, and building while
// creatures walk.
const {Field} = require("../src/rules/field.js");
const {UNITS, ROUND_SECONDS, WAVE_LIMIT, WAVE_SPREAD, WAVE_GAP, SEND_KEPT, buildAllowance, sendAllowance} = require("../src/rules/config.js");

{
  const waves = [];
  const field = new Field(1, {launch: units => waves.push([field.T, units])});
  assert.deepEqual([field.round, field.gold, field.sendGold], [1, buildAllowance(1), sendAllowance(1)]);
  for (let r = 1; r < 40; r++) assert(buildAllowance(r + 1) > (r > 1 ? buildAllowance(r) : 0) && sendAllowance(r + 1) >= sendAllowance(r) && sendAllowance(r + 3) > sendAllowance(r), "Rounds pay more and more");
  for (const {cost} of Object.values(UNITS)) assert.equal(cost % UNITS.goblin.cost, 0);
  for (let r = 1; r < 40; r++) assert.equal(sendAllowance(r) % UNITS.goblin.cost, 0, "Send gold can be spent to the last coin");
  // The queue sets out when the round ends, and not by the field's own clock.
  field.sendGold += UNITS.goblin.cost;
  assert(field.queueUnit("goblin") && field.queueUnit("goblin"));
  assert(field.unqueueUnit("goblin"));
  assert.equal(field.unqueueUnit("orc"), false);
  assert.equal(field.sendGold, sendAllowance(1), "Taking a unit back returns its gold");
  const saved = field.gold;
  field.advance(1);
  assert.equal(field.round, 1);
  field.endRound();
  assert.deepEqual(waves.map(([, units]) => units), [[["goblin", 1]]]);
  assert.equal(field.round, 2);
  assert.equal(field.gold, saved + buildAllowance(2), "Build gold carries over");
  assert.deepEqual(field.outbox, [["goblin", 1]], "The wave just sent is the plan for the next one");
  assert.equal(field.sendGold, sendAllowance(2) + SEND_KEPT - UNITS.goblin.cost, "Of send gold the price of a Troll carries over");
  assert(field.clearWave());
  assert.deepEqual([field.outbox, field.sendGold], [[], sendAllowance(2) + SEND_KEPT]);
  assert.equal(SEND_KEPT, Math.max(...Object.values(UNITS).map(unit => unit.cost)));
  // An empty queue sends nothing, stays empty and keeps the last wave for repeating.
  field.endRound();
  assert.equal(field.round, 3);
  assert.equal(waves.length, 1);
  assert.deepEqual(field.outbox, []);
  assert(field.repeatWave());
  assert.deepEqual(field.outbox, [["goblin", 1]]);
  field.endRound();
  assert.equal(waves.length, 2);
  // A wave has a limit.
  field.sendGold = 1e6, field.clearWave();
  for (let i = 0; i < 100; i++) field.queueUnit("troll");
  assert.equal(field.outboxCount, WAVE_LIMIT);
  assert.equal(field.whyNotSend("goblin"), "this wave is full");
  // A later host carries on with the same queue and round.
  const copy = new Field(1);
  copy.restore(JSON.parse(JSON.stringify(field.snapshot(true, true))));
  assert.deepEqual([copy.round, copy.sendGold, copy.outbox, copy.lastWave], [field.round, field.sendGold, field.outbox, field.lastWave]);
}
{
  // The order bought is the order they come out, one after the other.
  const waves = [], sender = new Field(1, {launch: units => waves.push(units)}), field = new Field(2);
  sender.sendGold = field.lives = 1e6;
  sender.trained = {spell: "haste"};
  for (const key of ["orc", "goblin", "goblin", "troll", "orc", "shaman"]) assert(sender.queueUnit(key));
  assert.deepEqual(sender.outbox, [["orc", 1], ["goblin", 2], ["troll", 1], ["orc", 1], ["shaman", 1]]);
  sender.unqueueUnit("orc", 0), sender.queueUnit("orc");
  assert.deepEqual(sender.outbox, [["goblin", 2], ["troll", 1], ["orc", 1], ["shaman", 1], ["orc", 1]], "Taken back from the tapped group");
  sender.unqueueUnit("shaman");
  assert.deepEqual(sender.outbox, [["goblin", 2], ["troll", 1], ["orc", 2]], "Neighbours of a kind join up");
  sender.queueUnit("goblin");
  sender.endRound(), field.advance(1);
  field.receiveWave(waves[0], 1);
  const order = [["goblin", 2], ["troll", 1], ["orc", 2], ["goblin", 1]].flatMap(([key, count]) => Array(count * UNITS[key].n).fill(key));
  assert.deepEqual(field.queue.map(({spec}) => spec.unit), order);
  field.queue.forEach(({at, spec}, i, queue) => i && assert(Math.abs((at - queue[i - 1].at) * queue[i - 1].spec.speed - WAVE_GAP * (UNITS[queue[i - 1].spec.unit].close || 1)) < 1e-9, "Room between creatures"));
}
{
  // Whole waves come through the gate before the next one is due, from several
  // players at once.
  const field = new Field(1);
  field.lives = 1e6;
  field.advance(1);
  const start = field.T;
  for (const from of [2, 3, 4]) field.receiveWave([["goblin", 10], ["orc", 10]], from);
  assert.equal(field.queue.length, 3 * 10 * (UNITS.goblin.n + UNITS.orc.n));
  field.advance(start + WAVE_SPREAD + 1);
  assert.equal(field.queue.length, 0);
  assert(WAVE_SPREAD + 1 < ROUND_SECONDS);
}
{
  // Building and selling stay open while a wave walks. Whatever gets built,
  // every creature can still reach the exit.
  const field = new Field(1, {checkpoints: [5 * 11 + 2, 10 * 11 + 8]});
  field.gold = field.lives = 1e6;
  field.advance(1);
  let seed = 7, built = 0, sold = 0, refused = 0;
  const random = n => (seed = seed * 16807 % 2147483647) % n;
  field.receiveWave([["goblin", 7], ["shaman", 9]], 2);
  for (const creep of field.queue) creep.spec.hp = 1e9;
  while (field.queue.length || field.creeps.length) {
    assert(field.T < 600, "Every creature gets out");
    field.step();
    const c = random(11), r = random(15), tower = field.towers.get(r * 11 + c);
    if (tower && random(12) === 0) field.sell(c, r), sold++;
    else if (!tower) {
      const why = field.whyNot(c, r, "barricade");
      if (why) refused++;
      else field.build(c, r, "barricade"), built++;
    }
  }
  assert.equal(field.leaked, 7 * UNITS.goblin.n + 9);
  assert(built > 40 && sold > 10 && refused > 40);
}
console.log("PASS: round allowances, queue/undo/repeat, wave limit and spacing, restored queue, building and selling while a wave walks.");
