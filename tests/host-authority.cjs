const assert = require("node:assert/strict");
const {Match} = require("../src/net/match.js");
const {Field} = require("../src/rules/field.js");
const {UNITS, TOWERS, START_LIVES, ROUND_SECONDS, buildAllowance, sendAllowance, SEND_KEPT} = require("../src/rules/config.js");
const {interpolateCreeps} = require("../src/net/snapshot.js");
const {RESEARCH_KEYS} = require("../src/rules/research.js");

// These checks read the plain updates that tabs from before packed updates
// still get, so guests here do not say they can read the packed ones.
// packed-updates.cjs covers those.
const PACKED = process.env.PACKED === "1";
function createPeers(ids = [1, 2], bots = 0, coverage = 0, rules = {checkpointCount: 0, rockRemoval: true}) {
  const state = {packed: PACKED, time: 100, T: -60, host: ids[0], queue: [], sent: [], peers: new Map()};
  const clone = value => JSON.parse(JSON.stringify(value));
  function queue(from, to, message) {
    assert(Buffer.byteLength(JSON.stringify({type:"room_message",roomId:"00000000-0000-0000-0000-000000000000",
      from,to,data:message}), "utf8") <= 8192, "Every SDK message fits with its transport envelope");
    state.sent.push({from, to, message: clone(message), at: state.time});
    state.queue.push({from, to, message: clone(message)});
  }
  function add(id, name = "Player " + id) {
    const listeners = new Map();
    const net = {
      me: id, local: false,
      get hostId() { return state.host; },
      get isHost() { return id === state.host; },
      get players() { return [...state.peers.keys()].map(id => ({id, username: state.peers.get(id).name})); },
      on(event, fn) { const all = listeners.get(event) || []; all.push(fn); listeners.set(event, all); },
      all(message) { for (const to of state.peers.keys()) queue(id, to, message); },
      to(to, message) { queue(id, to, message); },
      toHost(message) {
        const {p, ...older} = message;
        queue(id, state.host, state.packed ? message : older);
      },
      handoff(to) { state.host = to; state.peers.get(to).emit("host"); },
      claimHost() { state.host = id; state.peers.get(id).emit("host"); }
    };
    const events = [];
    const peer = {net, name, events, emit(event, ...args) { for (const fn of listeners.get(event) || []) fn(...args); }};
    state.peers.set(id, peer);
    peer.match = new Match(net, {on: (...args) => events.push(args)}, coverage, rules);
    peer.match.now = () => state.time;
    peer.match.hostT = () => state.T;
    return peer.match;
  }
  state.drain = () => {
    let processed = 0;
    while (state.queue.length) {
      assert(++processed < 50000, "Network settles");
      const packet = state.queue.shift();
      state.peers.get(packet.to)?.emit("message", packet.message, packet.from);
    }
  };
  for (const id of ids) add(id);
  state.drain();
  for (const id of ids.slice(1)) state.peers.get(state.host).emit("join", {id, username: "Player " + id});
  state.drain();
  state.add = (id, name) => {
    const match = add(id, name);
    state.peers.get(state.host).emit("join", {id, username: name});
    state.drain();
    return match;
  };
  state.advance = (dt, tick = true) => {
    state.time += dt;
    state.T += dt;
    if (tick) for (const peer of state.peers.values()) peer.match.tick();
    else for (const peer of state.peers.values()) peer.match.flush();
    state.drain();
  };
  state.settle = () => {
    for (let i = 0; i < 100 && ([...state.peers.values()].some(peer => peer.match.outbox.length) || state.queue.length); i++) state.advance(1.01, false);
    assert([...state.peers.values()].every(peer => !peer.match.outbox.length), "All packet groups drained");
    state.drain();
  };
  state.remove = id => {
    state.peers.delete(id);
    state.peers.get(state.host)?.emit("leave", {id});
    state.drain();
  };
  state.hostMatch = () => state.peers.get(state.host).match;
  for (let i = 0; i < bots; i++) state.hostMatch().addBot();
  state.drain();
  state.start = () => { state.hostMatch().start(); state.drain(); state.settle(); };
  state.play = () => { state.T = 0; state.hostMatch().phase = "play"; state.hostMatch().publish(); state.drain(); };
  state.results = id => state.peers.get(id).events.filter(([kind]) => kind === "action").map(([, result]) => result);
  return state;
}

function authorityChecks() {
  const room = createPeers([1, 2, 3], 1);
  room.start();
  const host = room.hostMatch(), guest = room.peers.get(2).match;
  assert.equal(host.authoritativeFields.size, 4);
  assert.equal(host.field, host.authoritativeFields.get(1));
  assert.equal(host.botFields.get(4).field, host.authoritativeFields.get(4));
  assert.equal(guest.field.readOnly, true);
  assert.equal(guest.authoritativeFields.size, 0);
  assert.equal(guest.field.advance(50), 0);
  guest.field.step();
  assert.equal(guest.field.T, 0);
  assert.equal(guest.field.queueUnit("goblin"), false);
  assert.equal(guest.field.build(4, 7, "watch"), null);
  assert.equal(guest.build(4, 7, "watch"), null);
  assert.equal(guest.field.towers.get(81).type, "watch", "Your own build shows before the host answers");
  assert.equal(guest.field.gold, buildAllowance(1) - TOWERS.watch.lv[0].cost);
  assert.equal(host.authoritativeFields.get(2).towers.size, 0, "Only the host's answer makes it real");
  room.drain();
  assert.equal(guest.predictions.size, 0);
  const authoritative = host.authoritativeFields.get(2);
  const tower = authoritative.towers.get(81);
  assert(tower);
  assert.equal(guest.field.towers.get(81).type, "watch");
  assert.equal(authoritative.gold, buildAllowance(1) - TOWERS.watch.lv[0].cost);
  assert.equal(guest.field.gold, authoritative.gold);
  assert.equal(room.results(2).at(-1).error, null);
  const tv = guest.field.tv, before = guest.field.gold;
  guest.field.upgrade(4, 7);
  assert.equal(guest.field.tv, tv);
  assert.equal(guest.upgrade(4, 7), null);
  assert.equal(guest.field.towers.get(81).lvl, 1);
  assert.equal(guest.field.gold, before - TOWERS.watch.lv[1].cost);
  // An older snapshot must not take the pending upgrade back.
  guest.mirrorOwn();
  assert.equal(guest.field.towers.get(81).lvl, 1);
  assert.equal(guest.field.gold, before - TOWERS.watch.lv[1].cost);
  room.drain();
  assert.equal(guest.predictions.size, 0);
  assert.equal(authoritative.towers.get(81).lvl, 1);
  assert.equal(guest.field.towers.get(81).lvl, 1);
  assert.equal(guest.sell(4, 7), null);
  room.drain();
  assert.equal(authoritative.towers.size, 0);
  assert.equal(guest.field.towers.size, 0);
  assert.equal(guest.field.gold, authoritative.gold);
  // The host refuses what the guest believed possible: nothing is left of it.
  const purse = authoritative.gold;
  authoritative.gold = 0;
  assert.equal(guest.build(4, 7, "watch"), null);
  assert.equal(guest.field.towers.size, 1);
  assert.equal(guest.field.blocked[81], 1);
  room.drain();
  assert(room.results(2).at(-1).error);
  assert.equal(guest.predictions.size, 0);
  assert.equal(guest.field.towers.size, 0);
  assert.equal(guest.field.blocked[81], 0);
  authoritative.gold = purse;
  host.broadcastFields(false);
  host.publish();
  room.drain();
  assert.equal(guest.field.gold, purse);
  const mirrored = guest.field.snapshot(true);
  guest.autopilot = false;
  guest.tick();
  assert.equal(guest.T, room.T, "Guest setup clock follows the host without advancing combat");
  assert.deepEqual(guest.field.snapshot(true), mirrored, "Guest tick is not combat");
  room.play();
  room.T = .25;
  guest.tick();
  assert.equal(guest.T, room.T, "Guest live clock follows the host");
  room.T = 0;
  host.botFields.clear();
  for (const field of host.authoritativeFields.values()) field.gold = field.sendGold = 1000, field.outbox = [];
  const sentBefore = room.sent.length;
  assert.equal(guest.send("goblin"), null);
  assert.equal(guest.send("orc"), null);
  assert.equal(guest.unsend("orc"), null);
  assert.equal(authoritative.sendGold, 1000, "Guest send cannot charge locally");
  assert.equal(host.send("orc"), null);
  room.drain();
  assert.equal(authoritative.sendGold, 1000 - UNITS.goblin.cost);
  assert.equal(authoritative.gold, 1000, "Units never cost build gold");
  assert.deepEqual(authoritative.outbox, [["goblin", 1]]);
  assert.equal(guest.unsend("orc"), null);
  room.drain();
  assert.equal(room.results(2).at(-1).error, "not in the wave");
  assert.deepEqual(guest.field.outbox, [["goblin", 1]]);
  assert.equal(host.field.sendGold, 1000 - UNITS.orc.cost);
  assert.equal(host.authoritativeFields.get(3).queue.length, 0, "Nobody walks before the round ends");
  for (const field of host.authoritativeFields.values()) field.endRound();
  host.deliverWaves();
  host.broadcastFields(false);
  room.drain();
  assert.equal(authoritative.sent, UNITS.goblin.n);
  assert.equal(host.field.sent, UNITS.orc.n);
  assert.equal(authoritative.sendGold, sendAllowance(2) + SEND_KEPT - UNITS.goblin.cost, "Little send gold carries over, and the same wave is queued out of it");
  assert.deepEqual(guest.field.outbox, [["goblin", 1]], "Nobody has to put a wave together anew every round");
  assert.equal(guest.clearWave(), null);
  room.drain();
  assert.deepEqual([authoritative.outbox, authoritative.sendGold], [[], sendAllowance(2) + SEND_KEPT]);
  assert.equal(authoritative.gold, 1000 + buildAllowance(2), "Build gold carries over");
  assert.equal(host.authoritativeFields.get(2).queue.length, UNITS.orc.n);
  assert.equal(guest.repeatWave(), null);
  room.drain();
  assert.equal(room.results(2).at(-1).error, null, "The next wave can be queued in the fight");
  assert.equal(guest.unsend("goblin"), null);
  room.drain();
  const facing = authoritative.queue;
  authoritative.queue = [];
  assert.equal(guest.repeatWave(), null);
  room.drain();
  assert.deepEqual(authoritative.outbox, [["goblin", 1]]);
  authoritative.queue = facing;
  assert.equal(host.authoritativeFields.get(1).queue.length, UNITS.goblin.n);
  assert.equal(host.authoritativeFields.get(3).queue.length, UNITS.goblin.n + UNITS.orc.n);
  assert.equal(host.authoritativeFields.get(4).queue.length, UNITS.goblin.n + UNITS.orc.n);
  assert.equal(room.sent.slice(sentBefore).filter(packet => packet.message.t === "U").length, 0);
  assert.deepEqual(host.seatOf(2).sentByType, {goblin: UNITS.goblin.n});
  assert.equal(room.peers.get(2).events.filter(([event, payload]) => event === "event" && payload[0] === "incoming").length, 1);
  host.broadcastFields(true);
  room.drain();
  assert.equal(room.peers.get(2).events.filter(([event, payload]) => event === "event" && payload[0] === "incoming").length, 1, "Repeated F events are deduplicated");
  assert.equal(host.authoritativeFields.get(3).sent, 0);
  const guestBefore = guest.field.snapshot(true);
  const originalAdvance = guest.field.advance;
  guest.field.advance = () => { throw new Error("guest advanced combat"); };
  guest.tick();
  guest.field.advance = originalAdvance;
  assert.deepEqual(guest.field.snapshot(true), guestBefore);
  const echoed = host.field;
  host.onMessage({t: "F", gen: host.gen, epoch: host.epoch, seq: 99999, seat: 1, s: {T: 900, g: 1e9}}, 1);
  assert.equal(host.field, echoed);
  assert.equal(host.field.gold, 1000 + buildAllowance(2));
  room.advance(.1);
  assert(host.authoritativeFields.get(3).T > 0, "Host advances every human arena");
  assert(guest.field.creeps.length > 0, "Own guest arena receives creatures as snapshots");
  assert.equal(guest.field.T, authoritative.T);
  const botSent = host.authoritativeFields.get(4).sent;
  host.authoritativeFields.get(4).queue = [], host.authoritativeFields.get(4).creeps = [];
  assert.equal(host.route(4, "goblin"), null, "Bots use the same queue");
  room.drain();
  assert.deepEqual(host.authoritativeFields.get(4).outbox, [["goblin", 1]]);
  assert.equal(host.authoritativeFields.get(4).sent, botSent);
  return room;
}

function pathAndPilotChecks() {
  const room = createPeers([1, 2]);
  room.start();
  room.play();
  const host = room.hostMatch(), guest = room.peers.get(2).match;
  const field = host.authoritativeFields.get(2);
  field.gold = 10000;
  for (const [c, r] of [[8, 7], [9, 6], [9, 8], [10, 6]]) {
    guest.build(c, r, "barricade");
    room.drain();
  }
  field.spawn({...UNITS.goblin, unit: "goblin", from: 1});
  Object.assign(field.creeps[0], {x: 9.5, y: 7.5, tc: 9, tr: 7});
  guest.build(10, 7, "barricade");
  room.drain();
  assert.equal(room.results(2).at(-1).error, "that would trap a creep");
  assert.equal(field.obstacles[87], 0);
  const tv = guest.field.tv, T = guest.field.T;
  guest.autopilot = .3;
  guest.tick();
  assert.equal(guest.field.T, T);
  assert.equal(guest.field.tv, tv);
  room.drain();
  assert.equal(host.pilots.get(2).f, field, "Guest autopilot installs a host-side controller");
  room.advance(.1);
  assert(field.towers.size > 0, "Only the host runs the requested autopilot");
  guest.autopilot = false;
  guest.tick();
  room.drain();
  assert.equal(host.pilots.has(2), false);
}

function combatEventChecks() {
  for (const [type, spec] of Object.entries(TOWERS)) {
    if (!spec.lv[0].dmg || spec.role === "Support" || spec.role === "Economy") continue;
    const field = new Field(1, {researched: RESEARCH_KEYS});
    field.gold = 10000;
    const tower = field.build(4, 7, type);
    assert(tower, type);
    for (let index = 0; index < 3; index++) {
      field.spawn({...UNITS.goblin, hp: 1e9, speed: 0, unit: "goblin", from: 2});
      Object.assign(field.creeps[index], {x: 5.5 + index * .1, y: 7.5, tc: 5, tr: 7, left: 1});
    }
    field.advance(2);
    const snapshot = field.snapshot(true, true);
    assert(field.eventLog.some(([, , event, payload]) => event === "fire" && payload.type === type), `${type} produces fire events`);
    assert(field.eventLog.some(([, , event, payload]) => event === "hit" && payload.type === type), `${type} produces hit events`);
    assert(Number.isFinite(tower.aim));
    assert(tower.fired > 0);
    if (type === "chain") assert(field.eventLog.some(event => event[2] === "chain"), "Real lightning hops produce sequenced chain events");
    assert(snapshot.ev.every(([, time]) => field.T - time <= 2), "Snapshots repeat only recent events");
    assert(!("eventLog" in snapshot.full), "Checkpoints do not carry the events twice");
    const clone = new Field(1);
    clone.restore(snapshot);
    for (let step = 0; step < 25; step++) { field.step(); clone.step(); }
    assert.deepEqual(clone.snapshot(true, true), field.snapshot(true, true), `${type} combat survives a full checkpoint`);
    for (let index = 0; index < 300; index++) field.emit("round", index);
    assert.equal(field.snapshot().ev.length, 256);
    assert(field.snapshot().ev[0][0] > 1);
  }
}

function invalidChecks() {
  const room = createPeers([1, 2]);
  room.start();
  room.play();
  const host = room.hostMatch(), guest = room.peers.get(2).match;
  const field = host.authoritativeFields.get(2);
  function rejected(op, values, reason) {
    const before = field.snapshot(true, true);
    assert.equal(guest.submit(op, values), null);
    room.drain();
    assert.equal(room.results(2).at(-1).error, reason);
    assert.deepEqual(field.snapshot(true, true), before);
  }
  for (const [c, r] of [[-1, 4], [11, 4], [2, 15], [2.5, 4], [2, NaN], ["2", 4]]) rejected("build", {c, r, k: "watch"}, "off the field");
  for (const key of ["missing", "toString", "__proto__"]) rejected("build", {c: 4, r: 7, k: key}, "unknown tower");
  rejected("send", {k: "toString"}, "unknown unit");
  rejected("build", {c: 5, r: 0, k: "watch"}, "keep the gate clear");
  rejected("upgrade", {c: 4, r: 7}, "no tower there");
  rejected("sell", {c: 4, r: 7}, "no tower there");
  field.gold = 0;
  rejected("build", {c: 4, r: 7, k: "watch"}, "not enough gold");
  field.sendGold = 0;
  rejected("send", {k: "goblin"}, "not enough send gold");
  field.gold = 1000;
  assert.equal(guest.build(4, 7, "watch"), null);
  room.drain();
  field.gold = 0;
  rejected("upgrade", {c: 4, r: 7}, "not enough gold");
  field.gold = 100000;
  guest.upgrade(4, 7), room.drain();
  rejected("upgrade", {c: 4, r: 7}, "research Stonework first");
  rejected("research", {k: "toString"}, "unknown research");
  rejected("research", {k: "level3"}, "build an Engineering Hub first");
  guest.build(8, 2, "hub"), room.drain();
  rejected("research", {k: "level4"}, "research Stonework first");
  for (const key of ["level3", "level4", "level5"]) field.researched.add(key);
  for (let level = 1; level < 4; level++) { guest.upgrade(4, 7); room.drain(); }
  rejected("upgrade", {c: 4, r: 7}, "already fully upgraded");
  guest.sell(4, 7);
  room.drain();
  for (let c = 0; c < 10; c++) { guest.build(c, 7, "barricade"); room.drain(); }
  rejected("build", {c: 10, r: 7, k: "barricade"}, "that would block the path");
  const before = field.snapshot(true, true);
  const lastId = host.lastIntent.get(2);
  const attack = action => { room.advance(1.01, false); host.onMessage(action, 2); room.drain(); };
  attack({t: "I", gen: host.gen, id: lastId, seat: 2, op: "send", k: "goblin"});
  assert.equal(room.results(2).at(-1).error, "duplicate or stale action");
  attack({t: "I", gen: host.gen - 1, id: lastId + 1, seat: 2, op: "send", k: "goblin"});
  assert.equal(room.results(2).at(-1).error, "stale generation");
  attack({t: "I", gen: host.gen, id: lastId + 1, seat: 1, op: "send", k: "goblin"});
  assert.equal(room.results(2).at(-1).error, "not your seat");
  attack({t: "I", gen: host.gen, id: -1, seat: 2, op: "send", k: "goblin"});
  assert.equal(room.results(2).at(-1).error, "invalid action id");
  host.onMessage({t: "f", seat: 2, s: {g: 1e12, i: 1e12, d: 0}}, 2);
  host.onMessage({t: "F", gen: host.gen, epoch: host.epoch, seat: 2, s: {T: 900, g: 1e12}}, 2);
  assert.deepEqual(field.snapshot(true, true), before, "Forged fields cannot change host state");
  room.advance(1.01, false);
  field.sendGold = 1000;
  const id = lastId + 1;
  const send = {t: "I", gen: host.gen, id, seat: 2, op: "send", k: "goblin"};
  host.onMessage(send, 2);
  const gold = field.sendGold, count = field.outboxCount;
  host.onMessage(send, 2);
  room.drain();
  assert.equal(field.sendGold, gold);
  assert.equal(field.outboxCount, count);
  assert.equal(count, UNITS.goblin.n);
  const outBefore = field.snapshot(true, true);
  host.seatOf(2).out = 4;
  host.onMessage({...send, id: id + 1}, 2);
  room.drain();
  assert.equal(room.results(2).at(-1).error, "you are out");
  assert.deepEqual(field.snapshot(true, true), outBefore);
}

function snapshotChecks() {
  const room = createPeers([1, 2], 0, 10);
  room.start();
  room.play();
  const host = room.hostMatch(), guest = room.peers.get(2).match;
  const field = host.authoritativeFields.get(2);
  field.gold = 10000;
  field.nextId = 2000;
  const rock = host.obstacles[0];
  guest.build(rock % 11, Math.floor(rock / 11), "rockRemover");
  room.drain();
  assert.equal(guest.field.obstacles[rock], 0);
  assert.equal(guest.field.rockRemovals, 1);
  const cell = Array.from({length: 165}, (_, i) => i).find(i => !field.whyNot(i % 11, Math.floor(i / 11), "chain"));
  guest.build(cell % 11, Math.floor(cell / 11), "chain");
  room.drain();
  for (let n = 0; n < 125; n++) field.spawn({...UNITS.goblin, unit: "goblin", from: 1});
  field.creeps.forEach((creep, index) => {
    creep.x = 5.123456 + index / 10000;
    creep.y = 1.234567;
    creep.hp = 33.3333;
    creep.poisonUntil = 99;
    creep.poisonDps = 4;
    creep.slowUntil = 88;
    creep.slow = .4;
  });
  field.shots.push({id: 9999, type: "watch", kind: "arrow", x: 1.23456, y: 2.34567,
    sx: 1, sy: 2, tx: 5, ty: 1, target: field.creeps[0].id, speed: 14, dmg: 3, age: .1, done: false});
  field.receive("goblin", 1, 0);
  field.emit("chain", {from: {x: 1, y: 2}, to: {x: 3, y: 4}});
  field.emit("fire", {c: 1, r: 2, type: "watch", lvl: 0, aim: .123});
  field.emit("hit", {x: 3, y: 4, type: "watch", lvl: 0});
  const snap = field.snapshot(true, true);
  assert.equal(snap.c.length, 125);
  assert.equal(new Set(snap.c.map(creep => creep[5])).size, 125);
  assert(snap.c.every(creep => creep[5] > 1000));
  // Drawing rows are rounded and carry no damage; recovery keeps everything.
  assert.equal(snap.c[0][0], 5.123);
  assert.equal(snap.c[0][8], 33.4);
  assert.equal(snap.sh[0].x, 1.235);
  assert.equal(snap.sh[0].dmg, undefined);
  assert.equal(snap.full.creeps[0].x, 5.123456);
  assert.equal(snap.full.creeps[0].hp, 33.3333);
  assert.equal(snap.full.shots[0].x, 1.23456);
  assert.equal(snap.full.shots[0].dmg, 3);
  const copy = new Field(2, {obstacles: host.obstacles});
  copy.restore(snap);
  assert.deepEqual(copy.snapshot(true, true), snap, "Checkpoint retains statuses, queue, shots, events and ids");
  host.broadcastFields(true);
  room.drain();
  room.settle();
  assert.equal(guest.snaps.get(2).cur.c.length, 125);
  assert.equal(interpolateCreeps(guest.snaps.get(2), room.time).length, 125);
  assert.equal(guest.field.creeps.length, 125);
  assert.equal(guest.field.shots.length, 1);
  assert.deepEqual(guest.field.route(), field.route());
  assert.equal(guest.field.whyNot(5, 1, "watch"), field.whyNot(5, 1, "watch"), "Mirror includes creep target occupancy");
  const tv = guest.field.tv;
  host.broadcastFields(false);
  room.drain();
  room.settle();
  assert.equal(guest.field.tv, tv, "Applying ordinary F cannot manufacture tower versions");
  assert(guest.snaps.get(2).cur.ev.some(event => event[2] === "chain"));
  assert(guest.snaps.get(2).cur.vfx.some(event => event[3] === "watch"), "Legacy towers retain effects too");
  const previous = guest.snaps.get(2).cur;
  guest.onMessage({t: "F", gen: host.gen - 1, epoch: host.epoch, seq: 1e9, seat: 2, s: {...previous, T: 900}}, 1);
  guest.onMessage({t: "F", gen: host.gen, epoch: host.epoch, seq: 1, seat: 2, s: {...previous, T: 0}}, 1);
  assert.equal(guest.snaps.get(2).cur, previous);
  host.publishCheckpoint();
  room.drain();
  room.settle();
  const checkpoint = guest.checkpoint;
  field.gold += 1;
  host.broadcastFields(false);
  room.drain();
  room.settle();
  assert.equal(guest.checkpoint, checkpoint, "Compact snapshots cannot replace a full migration checkpoint");
  assert(room.sent.some(packet => packet.message.t === "X"));
  return room;
}

function economyDeathChecks() {
  const room = createPeers([1, 2, 3], 1);
  room.start();
  room.play();
  const host = room.hostMatch(), guest = room.peers.get(2).match;
  host.botFields.clear();
  // Out goes the empty first wave, the next sending time starts, and it runs out.
  for (const dt of [.2, .2, ROUND_SECONDS]) room.advance(dt);
  assert.equal(guest.field.round, 3);
  assert.equal(guest.field.gold, buildAllowance(1) + buildAllowance(2) + buildAllowance(3));
  assert.equal(guest.field.sendGold, sendAllowance(3) + SEND_KEPT);
  assert(room.peers.get(2).events.some(([kind, event]) => kind === "event" && event[0] === "round"));
  const field = host.authoritativeFields.get(2);
  field.spawn({...UNITS.goblin, unit: "goblin", from: 1});
  field.hurt(field.creeps[0], 1e9, {kind: "bolt"});
  assert.equal(field.kills, 1);
  field.leak({id: 9000, unit: "goblin", lives: 1, x: 5.5, y: 16});
  assert.equal(field.leaked, 1);
  assert.equal(field.lives, START_LIVES - 1);
  host.broadcastFields(true);
  room.drain();
  assert.equal(guest.field.kills, 1);
  assert.equal(guest.field.lives, START_LIVES - 1);
  assert.equal(guest.field.leaked, 1);
  field.leak({id: 9001, unit: "troll", lives: 100, x: 5.5, y: 16});
  host.tick();
  room.drain();
  assert.equal(host.seatOf(2).place, 4);
  assert.equal(guest.field.dead, true);
  assert.equal(guest.field.lives, 0);
  assert.doesNotThrow(() => JSON.stringify(field.snapshot(true, true)));
  assert(field.snapshot().ev.some(([, , kind, payload]) => kind === "dead" && payload.id === 2 && !payload.towers));
  assert.equal(guest.send("goblin"), "not now");
  host.authoritativeFields.get(3).dead = true;
  host.tick();
  host.authoritativeFields.get(4).dead = true;
  host.tick();
  room.drain();
  assert.equal(host.phase, "end");
  assert.equal(host.winner, 1);
  assert.equal(host.seatOf(1).place, 1);
}

async function migrationChecks() {
  const room = snapshotChecks();
  const oldHost = room.hostMatch(), guest = room.peers.get(2).match;
  oldHost.publishCheckpoint();
  room.drain();
  room.settle();
  const before = [...oldHost.authoritativeFields].map(([seat, field]) => [seat, field.snapshot(true, true)]);
  const pending = oldHost.handOff();
  room.drain();
  room.settle();
  await pending;
  room.drain();
  room.settle();
  assert.equal(room.host, 2);
  assert.equal(guest.authoritativeFields.size, 2);
  assert.equal(guest.field.readOnly, false);
  assert.equal(guest.field, guest.authoritativeFields.get(2));
  for (const [seat, snapshot] of before) assert.deepEqual(guest.authoritativeFields.get(seat).snapshot(true, true), snapshot);
  assert.equal(oldHost.authoritativeFields.size, 0, "Demoted host cannot retain stale authoritative fields");
  assert.equal(oldHost.field.readOnly, true);
  const field = guest.field;
  const gold = field.gold;
  guest.onMessage({t: "F", gen: guest.gen, epoch: guest.epoch, seq: 1e12, seat: 2, s: {T: 999, g: 1e12}}, 2);
  assert.equal(field.gold, gold, "New host ignores its own F echo");
  assert.equal(oldHost.send("goblin"), null);
  room.drain();
  room.settle();
  assert.equal(guest.authoritativeFields.get(1).outboxCount, UNITS.goblin.n, "Demoted host submits intents to the new host");
  const checkpoint = oldHost.checkpoint;
  oldHost.onMessage({...checkpoint, seq: checkpoint.seq - 1}, 2);
  assert.equal(oldHost.checkpoint, checkpoint);
  const automatic = createPeers([1, 2, 3], 1);
  automatic.start();
  automatic.play();
  const prior = automatic.hostMatch(), candidate = automatic.peers.get(2).match;
  prior.authoritativeFields.get(3).receive("goblin", 1, 0);
  prior.authoritativeFields.get(3).step();
  prior.authoritativeFields.get(4).gold = 5432;
  prior.publishCheckpoint();
  automatic.drain();
  automatic.settle();
  const saved = prior.authoritativeFields.get(3).snapshot(true, true);
  automatic.peers.delete(1);
  automatic.peers.get(2).emit("host-left");
  automatic.drain();
  automatic.settle();
  assert.equal(automatic.host, 2);
  assert.equal(candidate.authoritativeFields.size, 4);
  assert.deepEqual(candidate.authoritativeFields.get(3).snapshot(true, true), saved);
  assert.equal(candidate.authoritativeFields.get(4).gold, 5432);
  assert.equal(candidate.botFields.has(1), false, "Departed human host is not controlled by a bot");
  assert.equal(candidate.seatOf(1).disconnected, true);

  const rollback = createPeers([1, 2, 3]);
  rollback.start();
  rollback.play();
  const original = rollback.hostMatch(), successor = rollback.peers.get(2).match;
  const observer = rollback.peers.get(3).match;
  original.publishCheckpoint();
  rollback.drain();
  const savedT = successor.checkpoint.fields.find(([seat]) => seat === 3)[1].T;
  rollback.advance(.5);
  assert(observer.field.T > savedT);
  const oldMirror = observer.field;
  rollback.peers.delete(1);
  rollback.peers.get(2).emit("host-left");
  rollback.drain();
  assert.equal(rollback.host, 2);
  assert.notEqual(observer.field, oldMirror, "New host replaces the old read-only mirror");
  assert.equal(observer.field.T, savedT, "An older checkpoint baseline is accepted immediately");
  assert.equal(observer.snaps.get(3).cur.T, savedT, "Old interpolation timestamps cannot reject the new host");
  assert.equal(successor.snaps.get(3).cur.T, savedT, "Successor also discards its old display snapshots");
  rollback.advance(.1);
  assert.equal(observer.field.T, successor.authoritativeFields.get(3).T);
}

function chunkOrderingChecks() {
  const room = createPeers([1, 2]);
  const host = room.hostMatch(), guest = room.peers.get(2).match;
  host.seatOf(1).name = "\u{1f3f0}\u00e9".repeat(3000);
  room.sent.length = 0;
  room.start();
  assert.equal(guest.gen, 1, "An oversized L can establish a new generation");
  assert.equal(guest.seatOf(1).name, host.seatOf(1).name);
  room.play();
  for (let index = 0; index < 125; index++) host.field.spawn({...UNITS.goblin, unit: "goblin", from: 2});
  host.broadcastFields(true);
  const groups = room.queue.filter(packet => packet.to === 2 && packet.message.t === "X" && packet.message.stream === "F:1");
  room.queue = room.queue.filter(packet => !groups.includes(packet));
  for (const packet of groups.reverse()) guest.onMessage(packet.message, 1);
  room.drain();
  room.settle();
  assert.equal(guest.snaps.get(1).cur.c.length, 125, "Chunks assemble when parts arrive backwards");
  const stored = guest.snaps.get(1).cur;
  for (const packet of groups) guest.onMessage(packet.message, 1);
  assert.equal(guest.snaps.get(1).cur, stored, "Replayed chunk groups cannot replace newer snapshots");
  const C = {t: "C", gen: host.gen, epoch: host.epoch, seq: 9999, T: 5};
  guest.onMessage(C, 1);
  const off = guest.clock.off;
  guest.onMessage({...C, seq: 9998, T: 1000}, 1);
  assert.equal(guest.clock.off, off, "Old clocks cannot move simulation time");
  for (const packet of room.sent.filter(packet => packet.message.t === "X")) assert(!/[\uD800-\uDBFF]$/.test(packet.message.data), "Chunks never split a surrogate pair");
}

function rateAndCloseChecks() {
  const room = createPeers([1, 2]);
  room.start();
  room.play();
  const host = room.hostMatch(), guest = room.peers.get(2).match;
  host.field.gold = 100000;
  host.authoritativeFields.get(2).gold = 100000;
  for (let i = 0; i < 100; i++) guest.send("goblin");
  room.drain();
  room.settle();
  for (const peer of room.peers.values()) {
    const times = room.sent.filter(packet => packet.from === peer.net.me && (peer.net.isHost ? packet.to === 1 : true)).map(packet => packet.at);
    for (const time of times) assert(times.filter(other => other > time - 1 && other <= time).length <= (peer.net.isHost ? 240 : 60), "Rolling SDK packet rate is bounded");
  }
  guest.assemblies.set("old", {at: room.time - 20});
  const fake = {t: "X", gen: guest.gen, epoch: guest.epoch, id: 10000, stream: "F:2", part: 0, total: 2000, data: "x"};
  guest.onMessage(fake, 1);
  assert.equal(guest.assemblies.size, 0, "Invalid chunks are rejected and expired assemblies removed");
  const before = host.field.snapshot(true, true);
  room.peers.get(1).emit("closed", "release");
  room.peers.get(2).emit("closed", "release");
  assert.equal(host.phase, "closed");
  assert.equal(guest.phase, "closed");
  assert.equal(host.send("goblin"), "game ended");
  assert.equal(guest.build(4, 7, "watch"), "game ended");
  assert.equal(guest.pendingIntents.size, 0);
  host.tick();
  host.onHostLeft();
  host.onMessage({t: "I", gen: host.gen, id: 999, seat: 1, op: "send", k: "goblin"}, 1);
  assert.deepEqual(host.field.snapshot(true, true), before);
  assert.equal(room.host, 1, "Closed rooms do not claim another host");
}

async function run() {
  authorityChecks();
  pathAndPilotChecks();
  invalidChecks();
  combatEventChecks();
  economyDeathChecks();
  await migrationChecks();
  chunkOrderingChecks();
  rateAndCloseChecks();
  console.log("PASS: host authority, mutual/all-rival sends, no client mutation, setup/build/upgrade/sell, forged/stale/duplicate rejection, >80 units and >1000 ids, exact snapshots/statuses/shots/events, stats/income/deaths, migration, rate/chunk bounds and closure.");
}
if (require.main === module) run().catch(error => { console.error(error); process.exitCode = 1; });
module.exports = {createPeers};
