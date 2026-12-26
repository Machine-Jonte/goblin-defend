const assert = require("node:assert/strict");
const {Field, STATUS} = require("../src/rules/field.js");
const {RESEARCH_KEYS} = require("../src/rules/research.js");
const {TOWERS, TOWER_KEYS, COMBOS, comboOf, towerFacts, towerCombos, CHAIN_MAX_JUMPS} = require("../src/rules/towers.js");
const {UNITS, TICK} = require("../src/rules/config.js");

function stage(seed = 1) {
  const field = new Field(1, {researched: RESEARCH_KEYS, seed});
  field.gold = 1e7;
  return field;
}
function place(field, spots, extra = {}) {
  return spots.map(([x, y], index) => {
    field.spawn({...UNITS.shaman, unit: "shaman", hp: 1e6, armor: 0, speed: 0});
    return Object.assign(field.creeps.at(-1), {x, y, left: 10 + index, ...extra});
  });
}
const run = (field, seconds) => { for (let i = 0; i < seconds / TICK; i++) field.step(); };
const lost = creep => 1e6 - creep.hp;

// Poison: one creature, damage over time and a much heavier slow than frost.
{
  const field = stage();
  field.build(4, 7, "poison");
  const [a, b] = place(field, [[5.5, 7.5], [5.7, 7.5]]);
  run(field, 1.4);
  assert(lost(a) > 0 && lost(b) === 0, "Only one creature is poisoned by one shot");
  assert.equal(field.slowOf(a), TOWERS.poison.lv[0].poisonSlow);
  run(field, 1.6);
  assert(field.has(a, "poison") && field.has(b, "poison"), "The next shot goes to someone without poison");
  const ice = stage();
  ice.build(4, 7, "mage");
  const cold = place(ice, [[5.5, 7.5], [5.7, 7.5], [5.5, 7.9]]);
  run(ice, .8);
  assert(cold.every(creep => ice.slowOf(creep) === TOWERS.mage.lv[0].slow), "Frost slows the whole group");
  for (let i = 0; i < 5; i++) assert(TOWERS.poison.lv[i].poisonSlow > TOWERS.mage.lv[i].slow * 1.7);
}

// Cannon: everyone on its line once, nobody beside it.
{
  const field = stage();
  field.build(2, 7, "cannon");
  const line = place(field, [[3.5, 7.5], [4.3, 7.5], [5.4, 7.5]]), [beside] = place(field, [[4.3, 8.6]]);
  run(field, 2.5);
  for (const creep of line) assert.equal(lost(creep), TOWERS.cannon.lv[0].dmg);
  assert.equal(lost(beside), 0);
}

// Chain lightning: random, the same again from a checkpoint, never endless.
{
  const crowd = Array.from({length: 12}, (_, i) => [4.5 + i % 4 * .6, 6.5 + Math.floor(i / 4) * .6]);
  const strikes = field => {
    const leaps = [];
    const emit = field.emit.bind(field);
    field.emit = (type, payload) => { if (type === "chain") leaps.push(payload.n); return emit(type, payload); };
    return leaps;
  };
  const field = stage(7);
  field.build(4, 9, "chain");
  place(field, crowd);
  run(field, 4.2);
  const twin = stage(99);
  twin.restore(field.snapshot(true, true));
  const one = strikes(field), two = strikes(twin);
  run(field, 40), run(twin, 40);
  assert.deepEqual(one, two, "A restored field throws the same dice");
  assert.deepEqual(field.creeps.map(c => c.hp), twin.creeps.map(c => c.hp));
  const casts = one.filter(n => n === 1).length;
  assert(one.length > casts && Math.max(...one) > 3, "Some strikes run on");
  assert(casts < 11, "It fires very slowly");
  const lucky = stage();
  lucky.roll = () => 0;
  lucky.build(4, 9, "chain");
  place(lucky, crowd);
  const endless = strikes(lucky);
  run(lucky, 3.9);
  assert(endless.length > 30);
  run(lucky, 40);
  assert(Math.max(...endless) <= CHAIN_MAX_JUMPS);
}

// Combos: one bonus per hit, only on creatures the other tower touched.
{
  const until = {frost: {slow: .3, slowUntil: 99}, poison: {poisonDps: 10, poisonUntil: 99, poisonSlow: .6, poisonSlowUntil: 99},
    stun: {stunUntil: 99}, curse: {curseUntil: 99, vulnerability: 0}};
  const hit = (type, extra) => {
    const field = stage(), level = TOWERS[type].lv[0], [creep] = place(field, [[5.5, 7.5]], extra);
    const events = [];
    field.emit = (name, payload) => { if (name === "combo") events.push(payload.key); };
    field.hurt(creep, 100, {type, kind: "bolt", target: creep.id, bonus: level.bonus, threshold: level.threshold, burnDps: level.burnDps, burnT: level.burnT});
    return {field, creep, events, damage: extra?.hp ? extra.hp - creep.hp : lost(creep)};
  };
  for (const [key, combo] of Object.entries(COMBOS)) {
    assert.equal(comboOf[combo.tower].key, key);
    assert(TOWERS[combo.from] && towerCombos(combo.tower).some(c => c.name === combo.name) && towerCombos(combo.from).some(c => c.name === combo.name));
    const plain = hit(combo.tower), both = hit(combo.tower, {...until[combo.on]});
    assert.deepEqual(plain.events, []);
    if (combo.damage) assert(Math.abs(both.damage - plain.damage * combo.damage) < 1e-6, key);
    if (combo.damage || combo.radius) assert.deepEqual(both.events, [key]);
  }
  const low = {hp: 4e5};
  assert.equal(hit("executioner", low).damage, 100, "Above its own threshold");
  assert.equal(hit("executioner", {...low, ...until.curse}).damage, 100 * TOWERS.executioner.lv[0].bonus);
  // Combustion spends the poison, hurts the neighbours and leaves the slow and the fire. It
  // goes off whichever of the two came last, and every time is told, to guests as well.
  const flame = {type: "flame", kind: "bolt", burnDps: 4, burnT: 2}, poison = {type: "poison", kind: "bolt", poisonDps: 10, poisonT: 3, poisonSlow: .6};
  for (const [first, last] of [[flame, poison], [poison, flame]]) {
    const field = stage(), [a, b, far] = place(field, [[5.5, 7.5], [6.6, 7.5], [8.5, 7.5]]);
    field.hurt(a, 0, first);
    assert.equal(lost(b), 0);
    field.hurt(a, 0, last);
    assert(Math.abs(lost(b) - 45) < 1e-6 && Math.abs(lost(a) - 45) < 1e-6 && lost(far) === 0);
    assert(!field.has(a, "poison") && field.has(a, "burn") && field.slowOf(a) === .6);
    field.hurt(a, 0, poison);
    const told = field.snapshot(true).ev.map(([, , kind]) => kind);
    assert.deepEqual(told, ["combo", "blast", "blast"], "The word once, the blast each time");
  }
}

// What the screen shows of a creature travels in its row.
{
  const field = stage();
  const [a] = place(field, [[5.5, 7.5]], {slow: .3, slowUntil: 99, stunUntil: 99});
  assert.equal(field.snapshot(true).c[0][10], STATUS.frost | STATUS.stun);
  assert.equal(field.statusBits(a), STATUS.frost | STATUS.stun);
}

// Every tower explains itself with numbers from its own table.
for (const key of TOWER_KEYS) for (let i = 0; i < TOWERS[key].lv.length; i++) {
  if (!["barricade", "hub", "training"].includes(key)) assert(towerFacts(key, i).length > 1, key);
  for (const [label, value] of towerFacts(key, i)) assert(label && !/undefined|NaN/.test(value), `${key} ${label}`);
}
console.log("PASS: poison and frost slows, cannon line, lightning leaps and replay, every combo, status rows, tooltips.");
