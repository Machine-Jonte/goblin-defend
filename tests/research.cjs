const assert = require("node:assert/strict");

// Research in the Engineering Hub: what it opens, what it costs, and that it carries
// over to guests and to a new host.
const {Field} = require("../src/rules/field.js");
const {TOWERS, TOWER_KEYS} = require("../src/rules/config.js");
const {RESEARCH, RESEARCH_KEYS, RESEARCH_BRANCHES, missingFor} = require("../src/rules/research.js");
const {createPeers} = require("./host-authority.cjs");

{
  // Every tower can be built from the start or found out, and every branch adds up.
  assert.deepEqual(TOWER_KEYS.filter(key => !RESEARCH[key]).sort(), ["archer", "barricade", "breaker", "hub", "mud", "net", "snare", "training", "watch"]);
  assert.deepEqual(RESEARCH_BRANCHES.flat().sort(), [...RESEARCH_KEYS].sort());
  for (const branch of RESEARCH_BRANCHES) for (let i = 1; i < branch.length; i++) {
    assert(RESEARCH[branch[i]].cost > RESEARCH[branch[i - 1]].cost && RESEARCH[branch[i]].time > RESEARCH[branch[i - 1]].time);
  }
}
{
  const events = [], field = new Field(1, {events: (event, value) => event === "research" && events.push(value.key)});
  field.gold = 1e5;
  assert.equal(field.whyNot(3, 3, "mage"), "research it in the Engineering Hub first");
  assert.equal(field.build(3, 3, "mage"), null);
  assert.equal(field.whyNotResearch("mage"), "build an Engineering Hub first");
  const hub = field.build(8, 2, "hub");
  field.gold = 1e5;
  assert.equal(field.research("chain"), false, "Frost comes before lightning");
  assert.equal(field.research("toString"), false);
  // During the building time the match clock runs up to zero.
  assert(field.research("mage", -40));
  assert.equal(field.gold, 1e5 - RESEARCH.mage.cost);
  assert.equal(field.research("siege", -39), false, "One thing at a time");
  field.study(-26);
  assert(!field.researched.has("mage"));
  field.study(-25);
  assert.deepEqual(events, ["mage"]);
  assert(field.build(3, 3, "mage"));
  assert.equal(field.research("mage"), false, "Only once");
  // While the clock runs, time does it.
  field.advance(1);
  assert(field.research("level3"));
  const tower = field.build(5, 5, "archer");
  assert(field.upgrade(5, 5));
  assert.equal(field.upgrade(5, 5), false);
  assert.equal(field.whyNotUpgrade(tower), "research Stonework first");
  field.advance(1 + RESEARCH.level3.time - .1);
  assert(!field.researched.has("level3"));
  field.advance(1 + RESEARCH.level3.time + .1);
  assert(field.upgrade(5, 5) && !field.upgrade(5, 5));
  for (const key of ["level4", "level5"]) {
    assert(field.research(key));
    field.advance(field.T + RESEARCH[key].time + .1);
    assert(field.upgrade(5, 5));
  }
  assert.equal(field.whyNotUpgrade(tower), "already fully upgraded");
  assert.equal(hub.lvl, 3, "The Hub grows with every level found out");
  assert.equal(field.upgradeCost(hub), null);
  // Too poor.
  field.gold = RESEARCH.poison.cost - 1;
  assert.equal(field.research("poison"), false);
  field.gold++;
  assert(field.research("poison"));
  assert.equal(field.gold, 0);
  // A later host carries on where this one stopped.
  const copy = new Field(1);
  copy.restore(JSON.parse(JSON.stringify(field.snapshot(true, true))));
  assert.deepEqual([[...copy.researched], copy.researching], [[...field.researched], field.researching]);
  copy.advance(copy.T + RESEARCH.poison.time + .1);
  assert(copy.researched.has("poison") && !copy.researching);
}
{
  // A guest sees its research start at once, and the host decides.
  const room = createPeers([1, 2]);
  room.start();
  room.play();
  const host = room.hostMatch(), guest = room.peers.get(2).match, field = host.authoritativeFields.get(2);
  guest.submit("build", {c: 8, r: 2, k: "hub"});
  room.drain();
  room.now += 1, host.broadcastFields(false), room.drain();
  assert.equal(guest.field.building("hub").c, 8);
  assert.equal(guest.submit("research", {k: "siege"}), null);
  assert.equal(guest.field.researching[0], "siege", "Shown before the host answers");
  const gold = field.gold;
  room.drain();
  assert.equal(field.researching[0], "siege");
  assert.equal(field.gold, gold - RESEARCH.siege.cost);
  guest.submit("research", {k: "poison"});
  room.drain();
  assert.equal(room.results(2).at(-1).error, "the Engineering Hub is busy");
  guest.submit("build", {c: 4, r: 7, k: "siege"});
  room.drain();
  assert.equal(room.results(2).at(-1).error, "research it in the Engineering Hub first");
  field.study(field.researching[1]);
  room.now += 1, host.broadcastFields(false), room.drain();
  assert(guest.field.researched.has("siege") && !guest.field.researching);
}
{
  // Executioner, from an empty board to a tower that stands: Sniper opens it, and
  // until then the reason is Sniper, also while the Hub is at work on it.
  const room = createPeers([1, 2]);
  room.start();
  room.play();
  const host = room.hostMatch(), guest = room.peers.get(2).match, field = host.authoritativeFields.get(2);
  const act = (op, action) => {
    guest.submit(op, action);
    room.drain();
    room.now += 1, host.broadcastFields(false), room.drain();
    return room.results(2).at(-1).error;
  };
  field.gold = 1e4;
  host.broadcastFields(false), room.drain();
  assert.equal(act("build", {c: 8, r: 2, k: "hub"}), null);
  assert.deepEqual(missingFor(guest.field.researched, "executioner"), ["sniper"]);
  assert.equal(guest.field.whyNotResearch("executioner"), "research Sniper first");
  assert.equal(act("research", {k: "executioner"}), "research Sniper first");
  assert.equal(act("research", {k: "sniper"}), null);
  assert.equal(guest.field.whyNotResearch("executioner"), "research Sniper first");
  field.study(field.researching[1]);
  room.now += 1, host.broadcastFields(false), room.drain();
  assert.deepEqual(missingFor(guest.field.researched, "executioner"), []);
  assert.equal(guest.field.whyNotResearch("executioner"), null);
  assert.equal(act("research", {k: "executioner"}), null);
  assert.equal(field.researching[0], "executioner");
  field.study(field.researching[1]);
  room.now += 1, host.broadcastFields(false), room.drain();
  assert(guest.field.researched.has("executioner"));
  assert.equal(act("build", {c: 4, r: 7, k: "executioner"}), null);
  assert.equal(field.towers.get(7 * 11 + 4).type, "executioner");
}
{
  // Whatever is locked names all that is missing, and the first of it can be started.
  const field = new Field(1);
  field.gold = 1e5;
  field.build(8, 2, "hub");
  assert.deepEqual(missingFor(field.researched, "prism"), ["mage", "chain"]);
  for (const key of RESEARCH_KEYS) assert.equal(field.whyNotResearch(missingFor(field.researched, key)[0] || key), null);
}
