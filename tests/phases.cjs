const assert = require("node:assert/strict");

// The loop of a match. With several players the next wave follows as soon as every board
// is clear; alone, a sending phase that Ready can cut short lies in between.
const {createPeers} = require("./host-authority.cjs");
const {Match} = require("../src/net/match.js");
const {Field} = require("../src/rules/field.js");
const {soloRoom} = require("../src/net/rooms.js");
const {ROUND_SECONDS, WAVE_PAUSE, ROUND_GROWTH, SETUP_SECONDS, SEND_KEPT, sendAllowance, unitGrowth} = require("../src/rules/config.js");
const {unitStats, packSize} = require("../src/rules/training.js");
const {RESEARCH} = require("../src/rules/research.js");

// A match draws its rocks, checkpoints and bots from one random number. The same
// one every run: on some maps rocks cover the whole row where solo() builds.
Math.random = () => .5;

// A match past its building time, in the quiet first round: nobody has sent a thing.
function playing(ids, bots = 0) {
  const room = createPeers(ids, bots);
  room.start();
  room.play();
  room.advance(.1);
  const host = room.hostMatch();
  assert.equal(host.field.round, 2, "The first wave sets out at 0:00");
  return room;
}
const boards = room => room.hostMatch().authoritativeFields;
const clear = field => { field.queue = [], field.creeps = []; };
const last = (room, id) => room.results(id).at(-1).error;
const near = (a, b) => assert(Math.abs(a - b) < .21, `${a} is not ${b}`);
function ready(room, id, value = true) {
  room.peers.get(id).match.setReady(value);
  room.drain();
}
// Steps until `round` starts and returns how long that took.
function until(room, round, limit = 60) {
  const from = room.T;
  while (room.hostMatch().field.round < round) {
    assert(room.T - from < limit, `Round ${round} never starts`);
    room.advance(.1);
  }
  return room.T - from;
}

function chain() {
  const room = playing([1, 2]), host = room.hostMatch(), guest = room.peers.get(2).match;
  assert.equal(host.route(1, "goblin"), null);
  near(until(room, 3), ROUND_SECONDS);
  assert.equal(host.stage.until, null);
  assert.equal(guest.stage.until, null, "A guest knows it too");
  assert.deepEqual(guest.stage.fighting.map(board => board.name), ["Player 2"]);
  assert.equal(boards(room).get(2).sendGold, sendAllowance(3) + SEND_KEPT, "Paid as the wave sets out");

  // No wave as long as a creature walks, on whichever board.
  for (let i = 0; i < 80; i++) {
    for (const creep of boards(room).get(2).creeps) creep.speed = 0;
    room.advance(1);
  }
  assert.equal(host.field.round, 3);

  // Both can queue and build meanwhile, also the one who is under attack.
  assert(guest.field.left > 0);
  assert.equal(host.route(1, "goblin"), null);
  assert.equal(guest.field.whyNotSend("goblin"), null);
  assert.equal(guest.send("goblin"), null);
  assert.equal(guest.build(4, 7, "watch"), null);
  room.drain();
  assert.equal(last(room, 2), null);
  assert.equal(boards(room).get(2).outbox.length, 1);
  assert(boards(room).get(2).towers.size);

  // The last creature is gone: the next wave follows, and nobody has to press a thing.
  clear(boards(room).get(2));
  room.advance(.1);
  near(host.stage.until, room.T + WAVE_PAUSE);
  assert.equal(guest.stage.until, host.stage.until);
  assert.equal(guest.send("goblin"), null, "A last pick still goes along");
  room.drain();
  near(until(room, 4), WAVE_PAUSE);
  // One goblin first, then the same again with one more.
  assert.equal(host.field.sent, 3 * packSize("goblin", {}));
  assert.equal(boards(room).get(2).sent, 2 * packSize("goblin", {}));
  assert(host.field.left && boards(room).get(2).left, "Both waves walk");
}

// A round lasts 30 seconds at least, also when nobody sends or the boards clear at once.
function shortRounds() {
  const room = playing([1, 2]), host = room.hostMatch();
  room.advance(.1);
  near(host.stage.until, room.T + ROUND_SECONDS - .1);
  until(room, 3);
  near(until(room, 4), ROUND_SECONDS);
  host.route(1, "goblin");
  until(room, 5);
  room.advance(1), clear(boards(room).get(2)), room.advance(.1);
  near(host.stage.until, room.T + ROUND_SECONDS - 1.1);
  near(until(room, 6), ROUND_SECONDS - 1.1);
}

// Ready ends the building time. Afterwards the waves come by themselves.
function readyButton() {
  const room = createPeers([1, 2]);
  room.start();
  const host = room.hostMatch(), guest = room.peers.get(2).match;
  ready(room, 1);
  assert.equal(last(room, 1), null);
  assert.equal(guest.stage.readyPlayers, 1);
  assert.equal(guest.stage.players, 2);
  assert.equal(guest.stage.ready, false);
  ready(room, 1, false);
  assert.equal(host.seatOf(1).ready, false, "Ready can be taken back");
  assert.equal(host.applyAction(1, {op: "ready", value: "yes", rd: 1}), "invalid ready");
  room.play();
  room.advance(.1);
  // A press that crossed the wave on its way is not one for the next.
  assert.equal(host.applyAction(1, {op: "ready", value: true, rd: 1}), "the wave has set out");
  ready(room, 1), ready(room, 2);
  assert.equal(last(room, 2), "the next wave comes by itself");
  room.advance(1);
  assert.equal(host.field.round, 2);
}

function whoCounts() {
  // Bots keep up: they queue while creatures still walk on their own board.
  const room = playing([1], 2), host = room.hostMatch();
  for (const field of boards(room).values()) field.lives = 1e6;
  until(room, 4);
  for (let i = 0; i < 60; i++) {
    room.advance(.1);
    const bots = host.seats.filter(seat => seat.bot).map(seat => boards(room).get(seat.seat));
    if (host.field.round === 4 && bots.every(bot => bot.left && bot.outbox.length)) break;
    assert(i < 59, "Both bots have queued with creatures on their boards");
  }

  // Nobody waits for a lost connection, but its board has to be clear.
  const three = playing([1, 2, 3]), first = three.hostMatch();
  first.seatOf(3).disconnected = true;
  first.route(1, "goblin");
  until(three, 3);
  assert.equal(first.stage.players, 2);
  clear(boards(three).get(2));
  three.advance(1), three.advance(1), three.advance(1);
  for (const creep of boards(three).get(3).creeps) creep.speed = 0;
  for (let i = 0; i < 40; i++) three.advance(1);
  assert.equal(first.field.round, 3, "Its creatures still walk");
  clear(boards(three).get(3));
  near(until(three, 4), WAVE_PAUSE);

  // Someone who is out holds nobody up, whatever stood on the board.
  const out = playing([1, 2, 3]), lead = out.hostMatch();
  lead.route(1, "goblin");
  until(out, 3);
  clear(boards(out).get(2));
  boards(out).get(3).dead = true;
  out.advance(.1);
  assert.equal(lead.alive(3), false);
  out.advance(.1);
  assert(lead.stage.until > out.T, "The next wave is on its way");
  assert.equal(lead.stage.players, 2);
  near(until(out, 4), ROUND_SECONDS - .2);
}

// A new host carries on at the same point, in the pause as in the fight.
function newHost() {
  for (const fighting of [false, true]) {
    const room = playing([1, 2, 3]);
    room.hostMatch().route(1, "goblin");
    until(room, 3);
    if (!fighting) clear(boards(room).get(2)), clear(boards(room).get(3));
    room.advance(.1);
    room.hostMatch().publishCheckpoint("all", true);
    room.settle();
    const {until: due} = room.hostMatch().stage;
    assert.equal(due === null, fighting);
    room.host = 2;
    room.remove(1);
    room.peers.get(2).net.claimHost();
    room.drain(), room.settle();
    const host = room.hostMatch();
    assert.equal(host.mySeat, 2);
    assert.equal(host.stage.until, due);
    assert.equal(host.field.round, 3);
    if (fighting) for (const field of boards(room).values()) clear(field);
    const past = room.T - host.rounds.since;
    assert(past < 5);
    near(until(room, 4), ROUND_SECONDS - past);
  }
}

// Alone, and with the real clock: Ready ends the building time as well.
function solo() {
  let clock = 1000;
  const real = performance.now;
  performance.now = () => clock * 1000;
  const match = new Match(soloRoom("Grub"), {on() {}}, undefined, {solo: true});
  match.start();
  const run = seconds => { for (let i = 0; i < seconds * 10; i++) clock += .1, match.tick(); };
  run(5);
  const [key] = Object.keys(RESEARCH);
  match.field.gold = 1e5;
  assert.equal(match.build(5, 9, "hub"), null);
  assert.equal(match.research(key), null);
  const left = match.field.researching[1] - match.T;
  assert.equal(match.phase, "count");
  match.setReady(true);
  run(.1);
  assert.equal(match.phase, "play");
  assert(match.T >= 0 && match.T < .3, "The clock starts at 0:00, " + (SETUP_SECONDS - 5) + " seconds early");
  assert(Math.abs(match.field.researching[1] - match.T - left) < .3, "Research takes as long as before");
  run(.2);
  assert.equal(match.field.round, 2);
  assert(match.field.left > 0);
  assert.equal(match.setReady(true), "clear your board first");
  for (let i = 0; i < 300 && match.field.left; i++) run(1);
  run(.2);
  assert(match.stage.until - match.T > ROUND_SECONDS - 2);
  assert.equal(match.setReady(true), null);
  run(.1);
  assert.equal(match.field.round, 3, "The next wave comes when it is called");
  performance.now = real;
}

// Creatures grow with the wave, however long the fights took.
function growth() {
  assert.equal(unitGrowth(1), 1);
  assert(Math.abs(unitGrowth(4) - ROUND_GROWTH ** 3) < 1e-9);
  const late = new Field({id: 1, seat: 1}), early = new Field({id: 1, seat: 1});
  late.advance(400);
  for (const field of [late, early]) field.round = 5, field.receiveWave([["goblin", 1]], 2);
  assert.equal(late.queue[0].spec.hp, early.queue[0].spec.hp);
  assert(Math.abs(late.queue[0].spec.hp - unitStats("goblin", {}, 4).hp) < 1e-9);
}

chain();
shortRounds();
readyButton();
whoCounts();
newHost();
solo();
growth();
console.log("PASS: waves that follow each other, queueing in a fight, 30 seconds at least, Ready in the building time, bots, lost players, players who are out, a new host, solo and growth by round.");
