const assert = require("node:assert/strict");

// What the two sides plan against each other: the order, the waits and the orcs' jobs of a
// wave, and the traps that wait for it on the path.
const {Field, STATUS, DUTY, GUARD_REACH, publicSnapshot} = require("../src/rules/field.js");
const {TOWERS, UNITS, TICK, WAVE_SPREAD, sendAllowance} = require("../src/rules/config.js");
const {TRAP} = require("../src/rules/towers.js");
const {WAIT_STEP, WAVE_WAIT, waveWait} = require("../src/rules/orders.js");
const {START} = require("../src/rules/config.js");

const open = options => Object.assign(new Field(1, options), {gold: 1e5, sendGold: 1e5});
const run = (field, seconds, each) => { for (let i = 0; i < seconds / TICK; i++) field.step(), each?.(); };
const finish = (field, limit = 120) => { let t = 0; for (; (field.queue.length || field.creeps.length) && t < limit; t += TICK) field.step(); return t; };
const only = (field, unit) => field.creeps.filter(c => c.unit === unit);

{
  // The queue: groups can be moved, given a wait and a job, and taken back.
  const field = open();
  field.trained = {spell: "haste"};
  for (const key of ["goblin", "goblin", "shaman", "orc", "goblin"]) assert(field.queueUnit(key));
  assert.deepEqual(field.outbox, [["goblin", 2], ["shaman", 1], ["orc", 1], ["goblin", 1]]);
  assert(field.arrangeWave({at: 2, unit: "orc", to: 0}));
  assert.deepEqual(field.outbox, [["orc", 1], ["goblin", 2], ["shaman", 1], ["goblin", 1]]);
  assert(field.arrangeWave({at: 0, unit: "orc", job: "shaman"}));
  assert(field.arrangeWave({at: 2, unit: "shaman", wait: 6}));
  assert.deepEqual(field.outbox, [["orc", 1, {job: "shaman"}], ["goblin", 2], ["shaman", 1, {wait: 6}], ["goblin", 1]]);
  for (const [order, why] of [
    [{at: 1, unit: "orc"}, "not in the wave"], [{at: 9, unit: "orc"}, "not in the wave"], [{at: "0", unit: "orc"}, "not in the wave"],
    [{at: 0, unit: "orc", to: 4}, "no such place in the wave"], [{at: 0, unit: "orc", to: .5}, "no such place in the wave"],
    [{at: 0, unit: "orc", job: "orc"}, "it cannot do that"], [{at: 1, unit: "goblin", job: "plank"}, "it cannot do that"],
    [{at: 0, unit: "orc", wait: 1}, "invalid wait"], [{at: 0, unit: "orc", wait: -WAIT_STEP}, "invalid wait"],
    [{at: 0, unit: "orc", wait: WAVE_WAIT}, `a wave can wait ${WAVE_WAIT}s in all`]
  ]) assert.equal(field.whyNotArrange(order), why), assert.equal(field.arrangeWave(order), false);
  // The same units side by side are one group, unless the later one waits.
  assert(field.arrangeWave({at: 3, unit: "goblin", to: 2}));
  assert.deepEqual(field.outbox, [["orc", 1, {job: "shaman"}], ["goblin", 3], ["shaman", 1, {wait: 6}]]);
  assert(field.queueUnit("orc"));
  assert(field.arrangeWave({at: 3, unit: "orc", to: 0}));
  assert.equal(field.outbox.length, 4, "An orc with a job stays apart from one without");
  assert(field.arrangeWave({at: 1, unit: "orc", job: null}));
  assert.deepEqual(field.outbox[0], ["orc", 2]);
  // A job is for one orc, and the next one bought has none.
  assert(field.arrangeWave({at: 0, unit: "orc", job: "plank", wait: 2}));
  assert.deepEqual(field.outbox.slice(0, 2), [["orc", 1, {job: "plank", wait: 2}], ["orc", 1]]);
  assert(field.arrangeWave({at: 1, unit: "orc", job: "plank"}));
  assert.deepEqual(field.outbox[0], ["orc", 2, {job: "plank", wait: 2}]);
  assert(field.arrangeWave({at: 0, unit: "orc", job: null}) && field.arrangeWave({at: 1, unit: "orc", job: null}) && field.arrangeWave({at: 0, unit: "orc", wait: 0}));
  assert.deepEqual(field.outbox[0], ["orc", 2]);
  const gold = field.sendGold;
  assert(field.unqueueUnit("shaman", 2));
  assert.equal(field.sendGold, gold + UNITS.shaman.cost);
  assert.deepEqual(field.outbox, [["orc", 2], ["goblin", 3]]);
}
{
  // Sent again, a wave keeps its orders, and never waits longer than a wave may.
  const field = open(), waves = [];
  field.launch = wave => waves.push(wave);
  field.queueUnit("goblin"), field.queueUnit("orc");
  field.arrangeWave({at: 1, unit: "orc", job: "goblin", wait: 12});
  const wave = structuredClone(field.outbox);
  field.endRound();
  assert.deepEqual(waves[0], wave);
  assert.deepEqual([field.outbox, field.leftOut], [wave, []], "The whole plan carries over");
  field.clearWave(), field.sendGold = 1e5;
  assert(field.repeatWave());
  assert.deepEqual(field.outbox, wave);
  assert(field.repeatWave());
  assert(waveWait(field.outbox) <= WAVE_WAIT);
}
{
  // What the next round cannot pay for is left out by name, until it is bought after all.
  const field = open();
  field.sendGold = 1000;
  for (const unit of ["orc", "troll", "goblin", "troll", "troll"]) field.queueUnit(unit);
  field.arrangeWave({at: 0, unit: "orc", job: "troll", wait: 4});
  field.sendGold = 0, field.endRound();
  assert.equal(sendAllowance(2), 120);
  assert.deepEqual(field.outbox, [["orc", 1, {job: "troll", wait: 4}], ["troll", 1]]);
  assert.deepEqual(field.leftOut, [["goblin", 1, "not enough send gold"], ["troll", 2, "not enough send gold"]]);
  const copy = new Field(1);
  copy.restore(JSON.parse(JSON.stringify(field.snapshot(true, true))));
  assert.deepEqual(copy.leftOut, field.leftOut);
  field.sendGold = 80, field.queueUnit("troll");
  assert.deepEqual(field.leftOut, [["goblin", 1, "not enough send gold"], ["troll", 1, "not enough send gold"]]);
  field.endRound();
  assert.deepEqual(field.leftOut, [["troll", 1, "not enough send gold"]], "Told anew every round");
}
{
  // Groups come out in the order chosen, a wait on top of the way between them.
  const born = wave => {
    const field = open();
    field.receiveWave(wave, 2);
    const seen = new Map();
    run(field, 60, () => { for (const c of field.creeps) if (!seen.has(c.id)) seen.set(c.id, [c.unit, field.T]); });
    return [...seen.values()];
  };
  const plain = born([["troll", 1], ["goblin", 1]]), waited = born([["troll", 1], ["goblin", 1, {wait: 6}]]);
  assert.deepEqual(plain.map(([unit]) => unit), ["troll", "goblin", "goblin", "goblin", "goblin"]);
  assert(Math.abs(waited[1][1] - plain[1][1] - 6) < .1, "The goblins wait 6 seconds more");
  const big = born([["orc", 38], ["troll", 1, {wait: WAVE_WAIT}]]);
  assert(big.at(-1)[1] < WAVE_SPREAD + WAVE_WAIT + 1, "Even the longest wave is through the gate in time");
}
{
  // A guard walks with its unit and takes the damage for it; what else a hit does stays.
  const field = open();
  field.receiveWave([["goblin", 1], ["orc", 1, {job: "shaman"}], ["shaman", 1]], 2, 1, {spell: "haste"});
  run(field, 9);
  const [orc] = only(field, "orc"), [shaman] = only(field, "shaman");
  assert(orc && shaman && field.guardOf(shaman) === orc && field.wardOf(orc) === shaman);
  assert(orc.left < shaman.left, "The guard walks in front");
  assert.equal(only(field, "goblin").some(c => field.guardOf(c)), false);
  field.hurt(shaman, 50, {kind: "frost", slow: .3, slowT: 2, stunT: .2});
  assert.equal(shaman.hp, shaman.maxHp);
  assert.equal(orc.hp, orc.maxHp - 50);
  assert(field.has(shaman, "frost") && field.has(shaman, "stun") && !field.has(orc, "frost"));
  assert(field.statusBits(shaman) & DUTY.guarded && field.statusBits(orc) & DUTY.guarding);
  field.hurt(shaman, 100, {kind: "bolt", splash: 1});
  assert.equal(orc.hp, orc.maxHp - 50 - 100 * (1 - orc.resist), "The guard's own armour counts");
  field.hurt(shaman, 1e6, {kind: "bolt"});
  assert(orc.dying && !shaman.dying);
  field.hurt(shaman, 20, {kind: "bolt"});
  assert.equal(shaman.hp, shaman.maxHp - 20, "Without its guard it is on its own");
}
{
  // One guard for each unit: a spare one walks by itself, a pack of goblins is one unit.
  const field = open();
  field.receiveWave([["orc", 2, {job: "goblin"}], ["goblin", 1], ["orc", 1, {job: "troll"}]], 2);
  const guards = field.queue.filter(({spec}) => spec.guards), wards = field.queue.filter(({spec}) => spec.ward);
  assert.equal(guards.length, 1), assert.equal(wards.length, UNITS.goblin.n);
  assert.equal(field.queue.length, 3 + UNITS.goblin.n);
}
{
  // A pair stays together all the way through a maze, whoever is slowed, held or stunned,
  // and always gets to the end.
  for (const unit of ["goblin", "troll", "shaman"]) for (const slowed of ["orc", unit]) {
    const field = open();
    for (let c = 0; c < 10; c++) field.build(c, 4, "barricade"), field.build(c + 1, 8, "barricade");
    field.receiveWave([[unit, 1], ["orc", 1, {job: unit}]], 2, 1, {spell: "heal"});
    let together = 0, walked = 0;
    const t = (() => { let s = 0; for (; (field.queue.length || field.creeps.length) && s < 200; s += TICK) {
      field.step();
      for (const c of only(field, slowed)) c.slow = .5, c.slowUntil = field.T + 1;
      if (field.T > 20 && field.T < 20.1) for (const c of only(field, slowed)) c.stunUntil = field.T + .65;
      if (!field.queue.length && field.creeps.length > 1) walked++, together += only(field, unit).some(c => field.guardOf(c));
    } return s; })();
    assert(t < 150, `${unit} and its guard arrive`);
    assert(together / walked > .8, `${unit}: together ${together} of ${walked}, ${slowed} slowed`);
  }
  // Held for longer, the guard is left behind: that is how to get at whoever it covers.
  const field = open();
  field.receiveWave([["goblin", 1], ["orc", 1, {job: "goblin"}]], 2);
  run(field, 6);
  only(field, "orc")[0].heldUntil = field.T + TOWERS.snare.lv[0].hold;
  run(field, TOWERS.snare.lv[0].hold);
  assert(only(field, "goblin").every(c => !field.guardOf(c) && c.left < only(field, "orc")[0].left - GUARD_REACH));
  assert(finish(field) < 60);
}
{
  // Traps: on the path, two of a kind, no wall, and the full price back.
  const field = open(), {c} = START, before = JSON.stringify(field.next(c, 5));
  for (const type of ["snare", "mud"]) assert(TOWERS[type].trap);
  assert(field.build(c, 6, "snare"));
  assert.equal(JSON.stringify(field.next(c, 5)), before, "Creatures walk over it");
  assert.equal(field.whyNot(c, 6, "mud"), "a trap is there");
  assert.equal(field.whyNot(c, 6, "watch"), "a trap is there");
  assert.equal(field.whyNot(START.c, START.r, "snare"), "keep the gate clear");
  assert(field.build(c + 1, 6, "barricade"));
  assert.equal(field.whyNot(c + 1, 6, "snare"), "already built");
  assert(field.build(c, 8, "snare"));
  assert.equal(field.whyNot(c, 9, "snare"), "you can have only 2 Snares");
  const gold = field.gold;
  assert(field.sell(c, 8));
  assert.equal(field.gold, gold + TOWERS.snare.lv[0].cost);
  for (let x = 0; x < 11; x++) field.build(x, 10, "barricade");
  assert.equal(field.layoutKey().includes("snare"), true);
}
{
  // A snare holds the first creature to step on it, once a wave, from the next wave on.
  const field = open(), {c} = START;
  field.build(c, 4, "snare");
  field.receiveWave([["orc", 1]], 2);
  finish(field);
  const snare = field.towers.get(4 * 11 + c);
  assert.equal(snare.state, TRAP.waiting, "Not before the next wave");
  field.endRound();
  assert.equal(snare.state, TRAP.set);
  field.receiveWave([["orc", 2]], 2);
  let held = new Set(), seconds = 0;
  for (let t = 0; t < 60; t += TICK) {
    field.step();
    const now = field.creeps.filter(creep => field.has(creep, "held"));
    if (now.length) seconds += TICK, assert(field.statusBits(now[0]) & STATUS.held);
    for (const creep of now) held.add(creep.id);
  }
  assert.equal(held.size, 1);
  assert(Math.abs(seconds - TOWERS.snare.lv[0].hold) < .1);
  assert.equal(snare.state, TRAP.used);
  field.endRound();
  assert(snare.state === TRAP.set && !snare.seen);
}
{
  // Mud slows everyone who walks through, until an orc lays its plank over it.
  const time = (wave, trained, mud = true) => {
    const field = open();
    if (mud) field.build(START.c, 6, "mud");
    field.endRound(), field.receiveWave(wave, 2, 1, trained);
    return {t: finish(field), field};
  };
  const dry = time([["orc", 1]], {}, false).t, wet = time([["orc", 1]]).t, bridged = time([["orc", 1, {job: "plank"}]]);
  assert(wet > dry + .5, `${wet} against ${dry}`);
  assert(Math.abs(bridged.t - dry) < .1);
  assert.equal(bridged.field.towers.get(6 * 11 + START.c).state, TRAP.used);
  // Whoever is in it is seen to be, and nobody else.
  const wade = open();
  wade.build(START.c, 6, "mud"), wade.endRound(), wade.receiveWave([["orc", 1]], 2);
  const seen = {in: 0, out: 0};
  run(wade, 12, () => { for (const creep of wade.creeps) if (!creep.gone) {
    const near = Math.hypot(START.c + .5 - creep.x, 6.5 - creep.y) <= 1;
    assert.equal(!!(wade.statusBits(creep) & DUTY.wading), near);
    seen[near ? "in" : "out"]++;
  } });
  assert(seen.in && seen.out);
  // Two patches of mud take two planks.
  const field = open();
  field.build(START.c, 5, "mud"), field.build(START.c, 9, "mud");
  field.endRound(), field.receiveWave([["orc", 1, {job: "plank"}]], 2);
  finish(field);
  assert.deepEqual([...field.towers.values()].map(trap => trap.state).sort(), [TRAP.set, TRAP.used]);
}
{
  // Rivals see a trap only after it has acted, and never a plan; the owner sees it all.
  const field = open();
  field.build(START.c, 4, "snare"), field.build(START.c + 2, 4, "watch"), field.queueUnit("orc");
  field.emit("train", {key: "x"});
  field.endRound(), field.queueUnit("goblin");
  const hidden = publicSnapshot(field.snapshot(true));
  for (const key of ["g", "sg", "q", "lw", "tr", "rs", "rn"]) assert.equal(key in hidden, false, key);
  assert.deepEqual(hidden.tw.map(row => row[2]), ["watch"]);
  assert.equal(hidden.ev.some(([, , kind]) => kind === "train"), false);
  assert.equal(field.snapshot(true).tw.length, 2, "The snapshot itself is left as it was");
  field.receiveWave([["orc", 1]], 2);
  run(field, 8);
  assert.deepEqual(publicSnapshot(field.snapshot(true)).tw.map(row => row[2]).sort(), ["snare", "watch"]);
  field.endRound();
  assert.deepEqual(publicSnapshot(field.snapshot(true)).tw.map(row => row[2]), ["watch"]);
}
{
  // A mirror and a new host know as much as the old one.
  const field = open(), mirror = new Field(1, {readOnly: true});
  field.build(START.c, 4, "snare"), field.build(START.c, 9, "mud"), field.queueUnit("orc");
  field.endRound(), field.receiveWave([["goblin", 1], ["orc", 1, {job: "goblin"}], ["orc", 1, {job: "plank"}]], 2);
  run(field, 7);
  const saved = structuredClone(field.snapshot(true, true));
  mirror.applySnapshot(saved);
  assert.equal(mirror.layoutKey(), field.layoutKey());
  assert(!mirror.blocked[4 * 11 + START.c]);
  mirror.outbox = [["orc", 1]];
  assert(mirror.predict({op: "arrange", at: 0, unit: "orc", job: "plank"}));
  assert.deepEqual(mirror.outbox, [["orc", 1, {job: "plank"}]]);
  assert.equal(mirror.predict({op: "build", k: "watch", c: START.c, r: 4}), false);
  const next = new Field(1);
  next.restore(saved);
  assert(!next.blocked[4 * 11 + START.c]);
  for (let i = 0; i < 900; i++) field.step(), next.step();
  assert.deepEqual(next.creepRows(), field.creepRows());
  assert.deepEqual([...next.towers.values()].map(trap => trap.state), [...field.towers.values()].map(trap => trap.state));
}
console.log("Queue orders, guards, planks and traps passed");
