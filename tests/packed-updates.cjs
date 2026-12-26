const assert = require("node:assert/strict");
const {createPeers} = require("./host-authority.cjs");
const {packArena, unpackArena, packText, unpackText, unpackData} = require("../src/net/compact.js");
const {Bot} = require("../src/rules/bot.js");
const {UNITS} = require("../src/rules/config.js");

const STEP = 1 / 30;
const plain = value => JSON.parse(JSON.stringify(value));
const near = (a, b, by, what) => assert(Math.abs(a - b) <= by, `${what}: ${a} and ${b}`);
const packedRoom = (ids = [1, 2], bots = 0) => {
  // The option is read when someone joins, so nobody joins before it is set.
  const room = createPeers([]);
  room.packed = true;
  room.host = ids[0];
  room.add(ids[0]);
  for (const id of ids.slice(1)) room.add(id, "Player " + id);
  for (let i = 0; i < bots; i++) room.hostMatch().addBot();
  room.drain();
  return room;
};
const crowd = (host, seat, rounds = 4) => {
  const field = host.authoritativeFields.get(seat), other = host.seats.find(player => player.seat !== seat).seat;
  field.lives = 5000;
  for (let i = 0; i < rounds; i++) for (const unit of Object.keys(UNITS)) field.receive(unit, other, 1 + Math.floor(field.T / 30));
};
const furnish = field => {
  field.gold = 1e6;
  const bot = new Bot(field, {level: "hard", seed: 3});
  for (let i = 0; i < 400; i++) bot.act(false);
};

function chain() {
  const room = packedRoom([1, 2]);
  room.start(); room.play();
  const host = room.hostMatch(), field = host.authoritativeFields.get(2);
  furnish(field);
  field.T = 900;
  crowd(host, 2, 12);
  let held = null, most = 0, size = 0, count = 0, shots = 0, events = 0, killed = field.kills;
  for (let step = 0; step < 30 * 40; step++) {
    field.step();
    // Uneven steps: a slow connection skips some.
    if (step % (step % 7 ? 2 : 11)) continue;
    const snapshot = field.snapshot(true), packed = plain(packArena(held, snapshot)), next = unpackArena(held, packed);
    if (held) { size += JSON.stringify(packed).length; count++; }
    assert.equal(next.c.length, snapshot.c.length);
    for (const row of next.c) {
      const real = snapshot.c.find(other => other[5] === row[5]);
      near(row[0], real[0], .0011, "x"); near(row[1], real[1], .0011, "y"); near(row[8], real[8], .06, "health");
      assert.deepEqual([row[2], row[4], row[6], row[7], row[9]], [real[2], real[4], real[6], real[7], real[9]]);
    }
    assert.deepEqual(next.sh.map(shot => shot.id).sort((a, b) => a - b), snapshot.sh.map(shot => shot.id).sort((a, b) => a - b));
    for (const shot of next.sh) {
      const real = snapshot.sh.find(other => other.id === shot.id);
      for (const key of ["x", "y", "tx", "ty", "sx", "sy"]) near(shot[key], real[key], .0051, "shot " + key);
      assert.deepEqual([shot.type, shot.lvl, shot.kind], [real.type, real.lvl, real.kind]);
    }
    if (held) {
      const had = held.ev.length ? held.ev.at(-1)[0] : 0;
      const news = snapshot.ev.filter(event => event[0] > had);
      assert.deepEqual(next.ev.filter(event => event[0] > had).map(event => [event[0], event[2]]), news.map(event => [event[0], event[2]]));
      events += news.length;
    }
    for (const key of ["g", "l", "i", "s", "k", "w", "tw", "rm"]) assert.deepEqual(plain(next[key] ?? null), plain(snapshot[key] ?? null), key);
    most = Math.max(most, next.c.length); shots = Math.max(shots, next.sh.length);
    held = next;
  }
  assert(field.towers.size >= 10 && most >= 40 && shots >= 5 && events > 100 && field.kills > killed, `A real fight: ${field.towers.size} towers, ${most} creatures, ${shots} shots, ${events} events`);
  assert(size / count < 2200, `Small updates: ${size / count}`);
  assert.throws(() => unpackArena(held, {...packArena(held, field.snapshot(true)), c: ["", []]}), /Short update/);
  return `${most} creatures, ${field.towers.size} towers, ${Math.round(size / count)} bytes an update`;
}

function text() {
  const value = {a: [{x: 1, y: "it's \"so\""}, {x: 2}, {x: 2, z: null}], b: [0, 0, 0, 0, 5], c: [[], {}, "~x"], d: false};
  assert.deepEqual(unpackText(packText(value)), value);
  assert.throws(() => unpackData({$: [], n: 1e9, c: []}), /Invalid count/);
}

const run = (room, seconds) => { for (let i = 0; i < seconds / STEP; i++) room.advance(STEP); };
const same = (match, host, seat) => {
  const shown = match.snaps.get(seat).cur, real = host.authoritativeFields.get(seat);
  // Lives and creatures of everyone, gold only of the player's own arena.
  assert.equal(shown.g, seat === match.mySeat ? real.snapshot(true).g : undefined);
  assert.equal(shown.l, real.lives);
  assert.equal(shown.tw.length, real.towers.size);
};

function play() {
  const room = packedRoom([1, 2, 3]);
  // The third player has a tab from before this version.
  const third = room.peers.get(3).net.toHost;
  room.peers.get(3).net.toHost = message => { const {p, ...older} = message; third(older); };
  room.hostMatch().onMessage({t: "L", gen: -1}, 3);
  room.hostMatch().peers.delete(3);
  room.start(); room.play();
  const host = room.hostMatch(), guest = room.peers.get(2).match, older = room.peers.get(3).match;
  assert(host.peers.has(2), "Packed updates for a player who can read them");
  assert(!host.peers.has(3), "Plain updates for a player who cannot");
  crowd(host, 1); crowd(host, 2); crowd(host, 3);
  room.sent.length = 0;
  run(room, 4);
  const to = id => new Set(room.sent.filter(packet => packet.to === id).map(packet => packet.message.t));
  assert(to(2).has("P") && !to(2).has("F") && !to(2).has("D"));
  assert(!to(3).has("P") && (to(3).has("D") || to(3).has("F") || to(3).has("X")));
  const updates = room.sent.filter(packet => packet.to === 2 && packet.message.t === "P").length;
  assert(updates >= 50 && updates <= 66, `About fifteen updates a second: ${updates / 4}`);
  for (const match of [guest, older]) for (const seat of [1, 2, 3]) same(match, host, seat);

  // Shots only for the arena on screen.
  const shotsOf = seat => room.sent.some(packet => packet.to === 2 && packet.message.t === "P" &&
    packet.message.b.some(([other, , packed]) => other === seat && (packed.h[1].length || packed.e[1])));
  furnish(host.authoritativeFields.get(1));
  room.sent.length = 0; run(room, 2);
  assert(!shotsOf(1));
  guest.watched = 1;
  room.sent.length = 0; run(room, 2);
  assert(shotsOf(1), "A watched arena comes with its shots");
  guest.watched = 2;

  // Every own action shows before the host has heard of it.
  const own = host.authoritativeFields.get(2);
  own.gold = 5000; own.sendGold = 100; own.queue = []; own.creeps = []; run(room, .2);
  const gold = guest.field.gold;
  const free = [];
  for (let r = 1; r < 14; r++) for (let c = 0; c < 11; c++) if (!own.whyNot(c, r, "archer")) free.push([c, r]);
  const [[c, r]] = free;
  const before = guest.field.layoutKey();
  assert.equal(guest.build(c, r, "archer"), null);
  assert.equal(guest.field.towers.get(r * 11 + c).type, "archer");
  assert.notEqual(guest.field.layoutKey(), before);
  assert(!own.towers.has(r * 11 + c));
  assert.equal(guest.send("goblin"), null);
  assert.equal(guest.field.sendGold, 100 - UNITS.goblin.cost);
  assert.deepEqual(guest.field.outbox, [["goblin", 1]]);
  assert(guest.field.gold < gold);
  const shown = guest.field.layoutKey(), spent = guest.field.gold;
  room.drain();
  assert.equal(guest.field.layoutKey(), shown, "The answer changes nothing on screen");
  run(room, .3);
  assert.equal(guest.predictions.size, 0);
  assert.equal(guest.field.layoutKey(), shown);
  assert.equal(guest.field.sendGold, own.sendGold);
  assert.deepEqual(guest.field.outbox, own.outbox);
  assert.equal(guest.field.gold, own.snapshot(true).g);
  assert(spent <= guest.field.gold, "Nothing was taken twice");
  const wall = free.find(([a, b]) => (a !== c || b !== r) && !own.whyNot(a, b, "barricade")), cell = wall[1] * 11 + wall[0];
  assert.equal(guest.build(...wall, "barricade"), null);
  assert.equal(guest.field.towers.get(cell).type, "barricade", "A barricade shows at once");
  run(room, .3);
  assert.equal(own.towers.get(cell).type, "barricade");
  own.gold += 100;
  run(room, .3);
  const purse = own.gold;
  assert.equal(guest.build(...wall, "watch"), null);
  assert.equal(guest.field.towers.get(cell).type, "watch", "A tower takes its place at once");
  run(room, .3);
  assert.equal(own.towers.get(cell).type, "watch");
  assert.equal(guest.field.gold, own.snapshot(true).g);
  assert(own.gold >= purse - 8 + 2);

  // A missing update: the player asks, and gets whole arenas.
  const peer = room.peers.get(2), emit = peer.emit;
  let lost = 0;
  peer.emit = (event, ...args) => { if (event === "message" && args[0].t === "P" && lost < 1) { lost++; return; } return emit(event, ...args); };
  run(room, .2);
  assert.equal(lost, 1);
  run(room, 3);
  assert.equal(guest.needsResync, false);
  same(guest, host, 2);
}

function slow() {
  const room = packedRoom([1, 2]);
  room.start(); room.play();
  const host = room.hostMatch(), net = room.peers.get(1).net, send = net.to, late = [];
  crowd(host, 2);
  // Half a second each way and 12 updates a second at most.
  let free = 0;
  net.to = (to, message) => { free = Math.max(free, room.time) + 1 / 12; late.push([free + .5, to, message]); };
  let most = 0, sent = 0;
  for (let i = 0; i < 30 / STEP; i++) {
    room.advance(STEP);
    while (late.length && late[0][0] <= room.time) { const [, to, message] = late.shift(); send(to, message); }
    room.drain();
    if (i > 10 / STEP) most = Math.max(most, late.length);
    if (i > 20 / STEP) sent = Math.max(sent, host.peers.get(2).interval);
  }
  assert(sent > 1 / 15, "Updates slow down to what the connection carries");
  assert(most < 24, `No growing queue: ${most}`);
  const guest = room.peers.get(2).match;
  assert(host.T - guest.snaps.get(2).cur.T < 1.8, "Not far behind");
}

async function recovery() {
  const room = packedRoom([1, 2, 3], 1);
  room.start(); room.play();
  const host = room.hostMatch(), guest = room.peers.get(2).match;
  furnish(host.authoritativeFields.get(2));
  crowd(host, 1); crowd(host, 2);
  run(room, 9);
  assert(guest.checkpoint?.fields.length === 4 && guest.checkpoint.packed, "The recovery copy arrives in parts");
  const age = room.T - guest.checkpoint.T;
  assert(age < 4, `Recent: ${age}`);
  const saved = guest.checkpoint.fields.find(([seat]) => seat === 2)[1];
  const towers = host.authoritativeFields.get(2).towers.size;
  // The host is gone. The next one goes on from its copy.
  room.host = 2;
  room.remove(1);
  room.peers.get(2).emit("host");
  await new Promise(resolve => setTimeout(resolve, 20));
  room.drain();
  run(room, 2);
  const next = room.hostMatch();
  assert.equal(next.net.me, 2);
  assert.equal(next.authoritativeFields.size, 4);
  const field = next.authoritativeFields.get(2);
  assert(!field.readOnly && field.towers.size === towers, "All buildings are there");
  assert(field.T >= saved.T, "Time goes on");
  assert(field.creeps.length > 0);
  // A kill between two updates is not shown yet: compare at the same moment.
  const third = room.peers.get(3).match;
  for (let i = 0; i < 1 / STEP && third.snaps.get(2).cur.l !== field.lives; i++) room.advance(STEP);
  same(third, next, 2);
  run(room, 3);
  assert(next.peers.has(3), "The other player goes on with packed updates");
}

(async () => {
  const summary = chain();
  text();
  play();
  slow();
  await recovery();
  console.log(`PASS: packed updates (${summary}), older tab beside a new one, watched arena, instant actions, lost update, slow connection, takeover from the recovery copy.`);
})().catch(error => { console.error(error); process.exitCode = 1; });
