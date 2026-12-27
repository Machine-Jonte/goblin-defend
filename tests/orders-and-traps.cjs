const assert = require("node:assert/strict");

// What the two sides plan against each other: the order, the waits and the orcs' jobs of a
// wave, and the traps that wait for it on the path.
const {Field, STATUS, DUTY, GUARD_REACH, publicSnapshot} = require("../src/rules/field.js");
const {TOWERS, UNITS, TICK, WAVE_SPREAD, sendAllowance} = require("../src/rules/config.js");
const {TRAP} = require("../src/rules/towers.js");
const {WAIT_STEP, WAVE_WAIT, waveWait} = require("../src/rules/orders.js");
const {START} = require("../src/rules/config.js");
const {THROWS, THROW_WAIT, THROW_REACH, goblinWait, throwPlace, throwPlaces, throwTiles} = require("../src/rules/throws.js");

const {ThrowPicker} = require("../src/ui/throw-picker.js");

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
  for (const unit of ["orc", "troll", "goblin", "goblin", "troll", "troll"]) field.queueUnit(unit);
  field.arrangeWave({at: 0, unit: "orc", job: "troll", wait: 4});
  field.sendGold = 0, field.endRound();
  assert.equal(sendAllowance(2), 160);
  assert.deepEqual(field.outbox, [["orc", 1, {job: "troll", wait: 4}], ["troll", 1], ["goblin", 1]]);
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
// A board with a way to and fro, so that there is something to throw over.
const winding = options => {
  const field = open(options);
  for (const [r, gap] of [[3, 10], [6, 0], [9, 10]]) for (let c = 0; c < 11; c++) if (c !== gap) assert(field.build(c, r, "barricade"));
  return field;
};
const heard = (field, counts = {}) => {
  const emit = field.emit.bind(field);
  field.emit = (kind, value) => { counts[kind] = (counts[kind] || 0) + 1; return emit(kind, value); };
  return counts;
};
{
  // Where a throw is worth it: over the towers, to a later stretch of the way, never far.
  const field = winding(), places = throwPlaces(field), way = field.route().map(String);
  assert(places.length > 10);
  for (const {at, to, gain, far} of places) {
    assert.equal(way[far], String(at)), assert.equal(way[far + gain], String(to));
    assert(Math.hypot(at[0] - to[0], at[1] - to[1]) <= THROW_REACH);
  }
  assert(Math.max(...places.map(({gain}) => gain)) >= 12);
  assert.deepEqual(throwPlaces(open()), [], "A straight way has nothing to throw over");
  // The nearest place to the mark; without one the best.
  assert.deepEqual(throwPlace(field, places[4].at), places[4]);
  assert.equal(throwPlace(field, null).gain, Math.max(...places.map(({gain}) => gain)));
  // It follows the maze.
  field.sell(5, 6), field.reroute();
  assert.notDeepEqual(throwPlaces(field), places);
}
// Checkpoints on both sides of the walls, and the tiles of them a creature has stood on.
const POINTS = [[5, 4], [2, 8], [8, 11]].map(([c, r]) => r * 11 + c);
const visits = (field, seen = new Map()) => () => {
  for (const c of field.creeps) {
    if (!seen.has(c.id)) seen.set(c.id, []);
    const list = seen.get(c.id), point = POINTS.findIndex(cell => Math.hypot(c.x - cell % 11 - .5, c.y - Math.floor(cell / 11) - .5) < .1);
    if (!c.flight && point >= 0 && list.at(-1) !== point) list.push(point);
  }
  return seen;
};
{
  // A throw is worth what is left of the way through the checkpoints, and never lands past the next one.
  const field = winding({checkpoints: POINTS}), places = throwPlaces(field), plain = throwPlaces(winding()), way = field.route().map(String);
  assert.deepEqual([...new Set(places.map(({leg}) => leg))], [0, 1, 2, 3]);
  for (const {at, to, leg, gain, far} of places) {
    assert(gain >= 4), assert.equal(field.wayLeft(...at, leg) - field.wayLeft(...to, leg), gain);
    if (leg < POINTS.length) assert(far + gain <= way.indexOf(String([POINTS[leg] % 11, Math.floor(POINTS[leg] / 11)])), "Not past the checkpoint");
  }
  // Worth it without checkpoints, but the next one is too near now.
  const near = plain.filter(({at}) => !places.some(place => String(place.at) === String(at)) && way.includes(String(at)));
  assert(near.length, "Spots that no longer save enough are gone");
  // Whatever the spot, thrown goblins keep their leg and visit 1, 2 and 3 in order.
  for (const spot of places.filter(({far}, i) => i % 3 === 0 && far < 60)) {
    const field = winding({checkpoints: POINTS}), counts = heard(field), track = visits(field), legs = new Map(), wait = Math.min(goblinWait(spot), WAVE_WAIT);
    field.receiveWave([["troll", 1, {job: "throw", spot: spot.at}], ["goblin", 1, {wait}]], 2);
    for (let t = 0; (field.queue.length || field.creeps.length) && t < 120; t += TICK) {
      field.step(), track();
      for (const c of field.creeps) {
        if (c.flight) assert.equal(c.leg, legs.get(c.id), "A throw does not visit a checkpoint");
        legs.set(c.id, c.leg);
      }
    }
    assert.equal(field.creeps.length, 0), assert(counts.throw > 0, `Nothing thrown at ${spot.at}`);
    for (const list of track().values()) assert.deepEqual(list, [0, 1, 2], `Thrown from ${spot.at}`);
  }
}
{
  // The way changes while the troll walks: it throws from the nearest place still ahead of it.
  const field = winding({checkpoints: POINTS}), counts = heard(field), track = visits(field), spot = throwPlace(field, [9, 5]);
  field.receiveWave([["troll", 1, {job: "throw", spot: spot.at}], ["goblin", 1, {wait: 10}]], 2);
  while (!field.creeps.some(c => c.tr >= 1)) field.step(), track();
  field.sell(8, 3), field.reroute();
  assert(!throwPlaces(field).some(({at, leg}) => leg === spot.leg && String(at) === String(spot.at)), "The spot is gone");
  const [troll] = only(field, "troll"), next = throwPlace(field, spot.at, troll);
  let stood = null;
  for (let t = 0; (field.queue.length || field.creeps.length) && t < 120; t += TICK) field.step(), track(), troll.standUntil && (stood = [troll.tc, troll.tr]);
  assert.deepEqual(stood, next.at), assert(counts.throw > 0);
  for (const list of track().values()) assert.deepEqual(list, [0, 1, 2]);
  // What lies behind it is no choice any more.
  const board = winding({checkpoints: POINTS}), first = throwPlaces(board)[0], late = throwPlaces(board).at(-1);
  assert.deepEqual(throwPlace(board, first.at), first);
  const left = throwPlace(board, first.at, {leg: late.leg, tc: late.at[0], tr: late.at[1]});
  assert.deepEqual(left, late);
}
{
  // The troll walks to the spot, waits for its goblins, throws them over and walks on.
  const field = winding(), spot = throwPlace(field, null), counts = heard(field), wait = goblinWait(spot);
  field.receiveWave([["troll", 1, {job: "throw", spot: spot.at}], ["goblin", 1, {wait}]], 2);
  let stood = 0, flew = 0, before = new Map();
  run(field, 40, () => {
    const [troll] = only(field, "troll");
    if (troll && field.statusBits(troll) & DUTY.standing) stood += TICK, assert.deepEqual([troll.x, troll.y], spot.at.map(v => v + .5));
    for (const goblin of only(field, "goblin")) {
      if (field.statusBits(goblin) & DUTY.flying) flew++;
      const last = before.get(goblin.id);
      if (last) assert(Math.hypot(goblin.x - last[0], goblin.y - last[1]) < .25, "It flies, it does not jump");
      before.set(goblin.id, [goblin.x, goblin.y]);
    }
  });
  assert.equal(counts.throw, UNITS.goblin.n);
  assert.equal(field.eventLog.filter(([, , kind]) => kind === "throw").length, UNITS.goblin.n);
  assert(field.eventLog.filter(([, , kind]) => kind === "throw").every(([, , , {to}]) => to.length === 2), "They see where to, as the troll turns that way");
  assert(flew && stood > .5 && stood < THROW_WAIT, String(stood));
  // The goblins save the way they are thrown over.
  const time = queue => { const other = winding(); other.receiveWave(queue, 2); let t = 0; for (; other.queue.length || only(other, "goblin").length; t += TICK) other.step(); return t; };
  assert(time([["troll", 1], ["goblin", 1, {wait}]]) - time([["troll", 1, {job: "throw", spot: spot.at}], ["goblin", 1, {wait}]]) > 4);
}
{
  // It never throws more than it can, and nobody else's goblins.
  const field = winding(), spot = throwPlace(field, null).at, counts = heard(field);
  field.receiveWave([["troll", 1, {job: "throw", spot}], ["goblin", 3, {wait: 10}]], 2), field.receiveWave([["goblin", 4]], 3);
  let theirs = 0;
  run(field, 60, () => theirs += only(field, "goblin").filter(c => c.from === 3 && c.flight).length);
  assert.equal(counts.throw, THROWS), assert.equal(theirs, 0);
}
{
  // Nothing waits forever: whatever goes wrong, a wave is over in good time.
  const walk = (() => { const field = winding(); field.receiveWave([["troll", 1]], 2); return finish(field); })();
  const over = (queue, each) => {
    const field = winding(), counts = heard(field);
    field.receiveWave(queue(throwPlace(field, null).at), 2);
    let t = 0;
    for (; (field.queue.length || field.creeps.length) && t < 200; t += TICK) field.step(), each?.(field);
    return {t, counts, field};
  };
  // No goblin comes at all: it does not even wait.
  const alone = over(spot => [["troll", 1, {job: "throw", spot}]]);
  assert(alone.t < walk + 1, `${alone.t} against ${walk}`);
  // The goblins ran ahead of it.
  const late = over(spot => [["goblin", 1], ["troll", 1, {job: "throw", spot}]]);
  assert(late.t < walk + 3 && !late.counts.throw);
  // The goblins are held for good on their way: it waits for its time and no longer.
  let stood = 0;
  const held = over(spot => [["troll", 1, {job: "throw", spot}], ["goblin", 1, {wait: 20}]], field => {
    const [troll] = only(field, "troll");
    if (troll?.standUntil) stood += TICK;
    for (const goblin of only(field, "goblin")) if (troll && goblin.left < 40) goblin.heldUntil = field.T + 1;
  });
  assert(!held.counts.throw && Math.abs(stood - THROW_WAIT) < .2, String(stood));
  assert(held.t < walk + THROW_WAIT + 30, String(held.t));
  // The goblins die on the way, or the troll does.
  assert(over(spot => [["troll", 1, {job: "throw", spot}], ["goblin", 1, {wait: 10}]], field => { for (const c of only(field, "goblin")) if (!c.dying && c.left < 30) field.hurt(c, 1e6, {kind: "bolt"}); }).t < walk + 25);
  const fallen = over(spot => [["troll", 1, {job: "throw", spot}], ["goblin", 1, {wait: 10}]], field => { for (const c of only(field, "troll")) if (c.standUntil && !c.dying) field.hurt(c, 1e6, {kind: "bolt"}); });
  assert(!fallen.counts.throw && fallen.t < walk + 25);
  // An orc that guards the troll waits with it, and no longer than it.
  const guarded = over(spot => [["orc", 1, {job: "troll"}], ["troll", 1, {job: "throw", spot}], ["goblin", 1, {wait: 14}]], field => {
    const [troll] = only(field, "troll"), [orc] = only(field, "orc");
    if (troll?.standUntil && field.T > troll.standUntil - THROW_WAIT + 2 && orc) assert(Math.hypot(orc.x - troll.x, orc.y - troll.y) < GUARD_REACH);
  });
  assert.equal(guarded.counts.throw, UNITS.goblin.n), assert(guarded.t < walk + 30);
}
{
  // A net at the spot, or where the goblins would land, stops the throw. It is hidden
  // until then, and lies there again for the next wave.
  for (const end of ["at", "to"]) {
    const field = winding(), place = throwPlace(field, null), counts = heard(field), [c, r] = place[end];
    assert(field.build(c, r, "net")), field.endRound();
    field.receiveWave([["troll", 1, {job: "throw", spot: place.at}], ["goblin", 1, {wait: 10}]], 2);
    const nets = () => publicSnapshot(field.snapshot(true)).tw.filter(row => row[2] === "net").length;
    assert.equal(nets(), 0);
    const t = finish(field);
    assert.deepEqual([counts.throw, counts.net], [undefined, 1]), assert(t < 60);
    assert(field.eventLog.some(([, , kind]) => kind === "net"), "The other players see it too");
    assert.equal(nets(), 1);
    field.endRound(), assert.equal(nets(), 0);
  }
  // One further off does not, and there can be two.
  const field = winding(), place = throwPlace(field, null), counts = heard(field);
  const off = field.route().filter(([c, r]) => [place.at, place.to].every(([x, y]) => Math.hypot(c - x, r - y) > TOWERS.net.lv[0].range + .1));
  assert(field.build(...off[1], "net")), assert(field.build(...off.at(-3), "net"));
  assert.equal(field.build(...off[3], "net"), null);
  field.endRound(), field.receiveWave([["troll", 1, {job: "throw", spot: place.at}], ["goblin", 1, {wait: goblinWait(place)}]], 2), finish(field);
  assert.equal(counts.throw, UNITS.goblin.n), assert.equal(counts.net, undefined);
}
{
  // The order itself: one troll at a time, a spot of its own, kept for the next wave.
  const field = winding();
  for (const key of ["troll", "troll", "troll", "goblin"]) field.queueUnit(key);
  assert.deepEqual(field.outbox, [["troll", 3], ["goblin", 1]]);
  assert(field.arrangeWave({at: 0, unit: "troll", job: "throw", spot: [4, 4]}));
  assert.deepEqual(field.outbox, [["troll", 1, {job: "throw", spot: [4, 4]}], ["troll", 2], ["goblin", 1]]);
  assert(field.arrangeWave({at: 1, unit: "troll", job: "throw", spot: [7, 7]}));
  assert.equal(field.outbox.length, 4, "Two spots are two groups");
  assert(field.arrangeWave({at: 1, unit: "troll", wait: 4}));
  assert.deepEqual(field.outbox[1], ["troll", 1, {job: "throw", wait: 4, spot: [7, 7]}]);
  for (const spot of [[11, 0], [0, 15], [-1, 2], [1.5, 2], [1], "4,4", [1, 2, 3]]) assert.equal(field.whyNotArrange({at: 0, unit: "troll", job: "throw", spot}), "it cannot throw there");
  assert.equal(field.whyNotArrange({at: 2, unit: "troll", spot: [1, 2]}), "it cannot throw there");
  assert.equal(field.whyNotArrange({at: 3, unit: "goblin", job: "throw", spot: [1, 2]}), "it cannot do that");
  const plan = structuredClone(field.outbox);
  field.gold = field.sendGold = 1e5, field.endRound();
  assert.deepEqual(field.lastWave, plan);
  assert.deepEqual(field.outbox.slice(0, 2), plan.slice(0, 2));
  assert(field.arrangeWave({at: 1, unit: "troll", job: null}));
  assert.equal(field.outbox.flatMap(entry => entry[2]?.spot ? [entry[2].spot] : []).length, 1);
  // Everyone but its owner is kept from the plan.
  assert.equal(JSON.stringify(publicSnapshot(field.snapshot(true))).includes("throw"), false);
}
{
  // A new host takes over in the middle of a throw.
  const field = winding(), spot = throwPlace(field, null);
  field.receiveWave([["troll", 1, {job: "throw", spot: spot.at}], ["goblin", 1, {wait: goblinWait(spot)}]], 2);
  while (!field.creeps.some(c => c.flight)) field.step();
  const next = new Field(1);
  next.restore(structuredClone(field.snapshot(true, true)));
  for (let i = 0; i < 900; i++) field.step(), next.step();
  assert.deepEqual(next.creepRows(), field.creepRows());
}
{
  // A throw picked by hand: from any tile of the way to any later one in reach, however little
  // it saves, and never past the next checkpoint.
  for (const options of [undefined, {checkpoints: POINTS}]) {
    const field = winding(options), way = field.route().map(String), points = (options?.checkpoints || []).map(cell => way.indexOf(String([cell % 11, Math.floor(cell / 11)])));
    assert(throwTiles(field).length > throwPlaces(field).length);
    for (const tile of throwTiles(field)) {
      assert(way.includes(String(tile)));
      for (const land of throwTiles(field, tile)) {
        const {at, to, gain, far} = throwPlace(field, tile, null, land);
        assert.deepEqual([at, to], [tile, land], "Both ends as picked");
        assert(gain > 0 && Math.hypot(at[0] - to[0], at[1] - to[1]) <= THROW_REACH), assert.equal(way[far], String(at)), assert.equal(way[far + gain], String(to));
        assert(!points.some(point => far < point && far + gain > point), "Not past a checkpoint");
      }
    }
    assert.deepEqual(throwTiles(field, [5, 3]), [], "Nothing from a wall");
  }
  assert(throwTiles(winding({checkpoints: POINTS})).some(tile => throwTiles(winding({checkpoints: POINTS}), tile).some(land => String(land) === "5,4")), "Landing on the checkpoint is fine");
}
{
  // Two trolls, each with a pair of its own: the goblins of both come down where it was picked.
  const field = winding(), pairs = [[[2, 5], [2, 8]], [[8, 8], [10, 10]]], landed = [];
  const emit = field.emit.bind(field);
  field.emit = (kind, value) => { if (kind === "throw") landed.push(String(value.to)); return emit(kind, value); };
  field.receiveWave([...pairs.map(([spot, land]) => ["troll", 1, {job: "throw", spot, land}]), ["goblin", 2, {wait: 18}]], 2), finish(field);
  const places = pairs.map(([spot, land]) => throwPlace(field, spot, null, land));
  assert.deepEqual(places.map(({at, to}) => [at, to]), pairs);
  assert.deepEqual([...new Set(landed)].sort(), places.map(({to}) => String(to)).sort());
}
{
  // The board changed since: the nearest place, and from there the nearest landing.
  const field = winding(), [spot, land] = [[2, 5], [2, 8]];
  assert.equal(throwPlace(field, spot, null, land).gain > 2, true);
  assert(field.build(5, 5, "barricade"));
  const other = throwPlace(field, [5, 5], null, land);
  assert(Math.hypot(other.at[0] - 5, other.at[1] - 5) <= Math.SQRT2), assert(throwTiles(field, other.at).some(tile => String(tile) === String(other.to)));
  for (const tile of throwTiles(field, other.at)) assert(Math.hypot(tile[0] - 2, tile[1] - 8) >= Math.hypot(other.to[0] - 2, other.to[1] - 8));
  // A picked landing is not left while the troll stands: a new host carries on with it too.
  const first = winding();
  first.receiveWave([["troll", 1, {job: "throw", spot, land}], ["goblin", 1, {wait: 10}]], 2);
  while (!first.creeps.some(c => c.standUntil)) first.step();
  const next = new Field(1), to = [];
  next.restore(structuredClone(first.snapshot(true, true)));
  const emit = next.emit.bind(next);
  next.emit = (kind, value) => { if (kind === "throw") to.push(String(value.to)); return emit(kind, value); };
  finish(next);
  assert.deepEqual([...new Set(to)], [String(land)]);
}
{
  // The order with a landing: it belongs to a spot, is a tile, and is kept for the next wave.
  const field = winding();
  for (const key of ["troll", "troll", "goblin"]) field.queueUnit(key);
  const order = {at: 0, unit: "troll", job: "throw"};
  assert(field.arrangeWave({...order, spot: [2, 5], land: [2, 8]}));
  assert.deepEqual(field.outbox, [["troll", 1, {job: "throw", spot: [2, 5], land: [2, 8]}], ["troll", 1], ["goblin", 1]]);
  assert(field.arrangeWave({...order, at: 1, spot: [2, 5], land: [3, 8]}));
  assert.equal(field.outbox.length, 3, "Two landings are two groups");
  assert.equal(field.whyNotArrange({...order, land: [2, 8]}), "it cannot throw there");
  for (const land of [[11, 0], [1.5, 2], "4,4", [1]]) assert.equal(field.whyNotArrange({...order, spot: [2, 5], land}), "it cannot throw there");
  const plan = structuredClone(field.outbox);
  field.gold = field.sendGold = 1e5, field.endRound();
  assert.deepEqual(field.lastWave, plan), assert.deepEqual(field.outbox, plan);
  assert(field.arrangeWave(order));
  assert.deepEqual(field.outbox[0], ["troll", 1, {job: "throw"}], "Back to the best throw");
}
{
  // Picking on a rival's board: from, then landing, for one troll after the other.
  const field = open(), board = winding();
  for (const key of ["troll", "troll", "goblin"]) field.queueUnit(key);
  let said = "";
  const act = {hint: text => said = text, arrange: (at, unit, change) => { assert(field.arrangeWave({at, unit, ...change})); }};
  const queue = {field, act, picked: {at: 0, unit: "troll"}, show() {}, change(at, unit, change) { act.arrange(at, unit, change); }};
  const picker = new ThrowPicker(queue), orders = at => field.outbox[at][2] || {};
  queue.change(0, "troll", {job: "throw"}), picker.start("from", "fit");
  let seen = picker.drawn(board);
  assert.deepEqual([seen.throws.length, seen.throws[0].n, seen.step], [1, 1, "from"]), assert.deepEqual(seen.tiles, throwTiles(board));
  assert.match(said, /^Auto: goblins skip \d+ tiles/), assert.equal(orders(2).wait, goblinWait(throwPlace(board, null)));
  // A wall is no place, a tile beside the way counts for it.
  picker.tap({c: 2, r: 13}, open()), picker.tap(null, board), assert.match(said, /lit tile/);
  picker.start("from"), picker.tap({c: 2, r: 5}, board);
  assert.deepEqual(orders(0).spot, [2, 5]), assert(orders(0).land, "As far as it reaches until a landing is picked");
  seen = picker.drawn(board), assert.equal(seen.step, "land"), assert.deepEqual(seen.tiles, throwTiles(board, [2, 5]));
  picker.tap({c: 2, r: 8}, board), seen = picker.drawn(board);
  assert.deepEqual([orders(0).spot, orders(0).land, seen.step, seen.tiles], [[2, 5], [2, 8], null, []]);
  assert.match(said, /skip \d+ tiles\. They set out \d+s later/);
  // The second one leaves the first as it is, and the goblins wait for the one further on.
  const wait = orders(2).wait;
  queue.picked = {at: 1, unit: "troll"}, picker.start();
  picker.tap({c: 8, r: 8}, board), assert.match(said, /first/);
  queue.change(1, "troll", {job: "throw"}), picker.start("from", "fit"), picker.tap({c: 8, r: 8}, board), picker.tap({c: 10, r: 10}, board), seen = picker.drawn(board);
  assert.deepEqual(seen.throws.map(({at, to, n, on}) => [at, to, n, on]), [[[2, 5], [2, 8], 1, false], [[8, 8], [10, 10], 2, true]]);
  assert(orders(2).wait > wait), assert(waveWait(field.outbox) <= WAVE_WAIT);
  picker.press("auto"), picker.drawn(board);
  assert.deepEqual([orders(1), orders(0).spot], [{job: "throw"}, [2, 5]]);
}
console.log("Queue orders, guards, planks, throws and traps passed");
