const assert = require("node:assert/strict");

// The Engineering Hub: two cells by two, one to a player.
const {Field} = require("../src/rules/field.js");
const {RESEARCH} = require("../src/rules/research.js");
const {TOWERS, sellValue} = require("../src/rules/config.js");
const {createPeers} = require("./host-authority.cjs");
const cells = (c, r) => [r * 11 + c, r * 11 + c + 1, (r + 1) * 11 + c, (r + 1) * 11 + c + 1];

{
  const field = new Field(1, {obstacles: [5 * 11 + 3], checkpoints: [7 * 11 + 8]});
  field.gold = 1000;
  // Every cell of it has to fit and be free.
  for (const [c, r] of [[10, 4], [4, 14]]) assert.equal(field.whyNot(c, r, "hub"), "off the field");
  for (const [c, r] of [[4, 0], [5, 0], [4, 13], [5, 13]]) assert.equal(field.whyNot(c, r, "hub"), "keep the gate clear");
  for (const [c, r] of [[2, 4], [3, 4], [2, 5], [3, 5]]) assert.equal(field.whyNot(c, r, "hub"), "a rock is there");
  for (const [c, r] of [[7, 6], [8, 7]]) assert.equal(field.whyNot(c, r, "hub"), "keep the checkpoint clear");
  field.build(1, 10, "watch");
  assert.equal(field.whyNot(0, 9, "hub"), "already built");
  // Barricades under it are paid back.
  field.build(5, 9, "barricade"), field.build(6, 10, "barricade");
  const back = 2 * sellValue(field.towers.get(9 * 11 + 5)), gold = field.gold;
  const hub = field.build(5, 9, "hub");
  assert.equal(field.gold, gold + back - TOWERS.hub.lv[0].cost);
  assert.equal(field.towers.size, 2);
  for (const cell of cells(5, 9)) {
    assert(field.blocked[cell]);
    assert.equal(field.towerAt(cell % 11, Math.floor(cell / 11)), hub);
    assert.equal(field.whyNot(cell % 11, Math.floor(cell / 11), "watch"), "already built");
  }
  assert.equal(field.towerAt(7, 9), null);
  assert(!field.route().some(({c, r}) => cells(5, 9).includes(r * 11 + c)), "Creatures walk round it");
  assert.equal(field.whyNot(0, 2, "hub"), "you can have only one Engineering Hub");
  // A copy knows the ground it takes.
  const copy = new Field(1, {obstacles: [5 * 11 + 3], checkpoints: [7 * 11 + 8]});
  copy.restore(JSON.parse(JSON.stringify(field.snapshot(true, true))));
  assert.deepEqual([...copy.blocked], [...field.blocked]);
  // Sold, it gives back the research it was busy with; what it found out stays.
  field.researched.add("level3");
  const before = field.gold;
  assert(field.research("mage"));
  assert(field.sell(5, 9));
  assert.equal(field.gold, before + sellValue(hub));
  assert.equal(field.researching, null);
  assert(cells(5, 9).every(cell => !field.blocked[cell]));
  assert.equal(field.whyNotResearch("mage"), "build an Engineering Hub first");
  assert.equal(field.build(0, 2, "hub").lvl, 1, "A new one starts as grown as the last");
  field.gold = RESEARCH.level4.cost;
  assert(field.research("level4"));
  field.advance(RESEARCH.level4.time + .1);
  assert.equal(field.building("hub").lvl, 2);
}
{
  // It cannot close the only way through.
  const field = new Field(1, {obstacles: [...Array(11).keys()].filter(c => c !== 2 && c !== 3).map(c => 6 * 11 + c)});
  field.gold = 1000;
  assert.equal(field.whyNot(2, 5, "hub"), "that would block the path");
  assert(cells(2, 5).every(cell => !field.blocked[cell]));
  assert.equal(field.whyNot(3, 5, "hub"), "a rock is there");
}
{
  // A guest sees it stand at once on all its cells, and the host agrees.
  const room = createPeers([1, 2]);
  room.start();
  room.play();
  const host = room.hostMatch(), guest = room.peers.get(2).match, field = host.authoritativeFields.get(2);
  guest.submit("build", {c: 8, r: 2, k: "hub"});
  assert(cells(8, 2).every(cell => guest.field.blocked[cell]), "Shown before the host answers");
  room.drain();
  assert(cells(8, 2).every(cell => field.blocked[cell]));
  room.now += 1, host.broadcastFields(false), room.drain();
  assert.deepEqual([...guest.field.blocked], [...field.blocked]);
  guest.submit("sell", {c: 8, r: 2});
  assert(!guest.field.building("hub"));
  room.drain();
  assert(!field.building("hub"));
}
console.log("PASS: the Engineering Hub");
