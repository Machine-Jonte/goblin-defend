const assert = require("node:assert/strict");

// The loop of a match: a sending phase that Ready can cut short, the wave, and the
// next sending phase once every board is clear.
const {createPeers} = require("./host-authority.cjs");
const {Match} = require("../src/net/match.js");
const {Field} = require("../src/rules/field.js");
const {soloRoom} = require("../src/net/rooms.js");
const {ROUND_SECONDS, ROUND_GROWTH, SETUP_SECONDS, unitGrowth} = require("../src/rules/config.js");
const {unitStats} = require("../src/rules/training.js");
const {RESEARCH} = require("../src/rules/research.js");

// A match draws its rocks, checkpoints and bots from one random number. The same
// one every run: on some maps rocks cover the whole row where solo() builds.
Math.random = () => .5;

// A match past its building time, with the first wave out of the way.
function playing(ids, bots = 0) {
  const room = createPeers(ids, bots);
  room.start();
  room.play();
  room.advance(.1);
  const host = room.hostMatch();
  for (const field of host.authoritativeFields.values()) clear(field);
  room.advance(.1);
  assert.equal(host.field.round, 2, "The first wave sets out at 0:00");
  assert(Math.abs(host.stage.until - ROUND_SECONDS - .2) < .11, "Every board is clear, so the next sending phase starts at once");
  return room;
}
const boards = room => room.hostMatch().authoritativeFields;
const clear = field => { field.queue = [], field.creeps = []; };
const last = (room, id) => room.results(id).at(-1).error;
function ready(room, id, value = true) {
  room.peers.get(id).match.setReady(value);
  room.drain();
}

function sendingPhase() {
  const room = playing([1, 2]), host = room.hostMatch(), guest = room.peers.get(2).match;
  assert.equal(host.route(1, "goblin"), null);
  const until = host.stage.until;
  while (room.T + .2 < until) room.advance(.1);
  assert.equal(host.field.round, 2, "The wave waits for the clock");
  assert.equal(host.field.outbox.length, 1);
  room.advance(.3);
  assert.equal(host.field.round, 3, "and sets out when it runs out");
  assert.equal(host.stage.until, null);
  assert.equal(guest.stage.until, null, "A guest knows it too");
  assert.deepEqual(guest.stage.fighting.map(board => board.name), ["Player 2"]);

  // Far past the old 30 seconds: no wave as long as a creature walks.
  for (const creep of boards(room).get(2).creeps) creep.speed = 0;
  for (let i = 0; i < 80; i++) {
    room.advance(1);
    for (const creep of boards(room).get(2).creeps) creep.speed = 0;
  }
  assert.equal(host.field.round, 3);
  assert.equal(host.stage.until, null);

  // The board that is clear sends for the next wave meanwhile, the other cannot.
  assert.equal(host.route(1, "goblin"), null);
  assert.equal(host.field.outbox.length, 1);
  assert.equal(guest.field.whyNotSend("goblin"), "clear your board first");
  assert.equal(host.applyAction(2, {op: "send", k: "goblin"}), "clear your board first");
  assert.equal(guest.build(4, 7, "watch"), null);
  room.drain();
  assert(boards(room).get(2).towers.size, "Building is open all the time");
  ready(room, 1), ready(room, 2);
  assert.equal(last(room, 1), null);
  assert.equal(last(room, 2), "clear your board first");
  room.advance(1);
  assert.equal(host.field.round, 3, "Ready does not send a wave onto a board with creatures");

  // Everyone gets the full sending phase from the moment the last board is clear.
  ready(room, 1, false);
  clear(boards(room).get(2));
  room.advance(.1);
  assert(Math.abs(host.stage.until - room.T - ROUND_SECONDS) < .01);
  assert.equal(guest.stage.until, host.stage.until);
  assert.deepEqual(guest.stage.fighting, []);
  assert.equal(guest.field.whyNotSend("goblin"), null);
}

function readyButton() {
  const room = playing([1, 2]), host = room.hostMatch(), guest = room.peers.get(2).match;
  ready(room, 1);
  room.advance(1);
  assert.equal(host.field.round, 2, "One of two is not enough");
  assert.equal(guest.stage.readyPlayers, 1);
  assert.equal(guest.stage.players, 2);
  assert.equal(guest.stage.ready, false);
  ready(room, 1, false);
  ready(room, 2);
  room.advance(1);
  assert.equal(host.field.round, 2, "Ready can be taken back");
  assert.equal(guest.stage.ready, true);
  assert.equal(guest.send("goblin"), null);
  room.drain();
  assert.equal(guest.stage.ready, true, "The wave can still change");
  assert.equal(boards(room).get(2).outbox.length, 1);
  ready(room, 1);
  room.advance(.1);
  assert.equal(host.field.round, 3, "Both are ready: off it goes");
  assert.equal(guest.stage.readyPlayers, 0, "Ready is for one wave");

  // A press that crossed the wave on its way is not one for the next.
  assert.equal(host.applyAction(1, {op: "ready", value: true, rd: 2}), "the wave has set out");
  assert.equal(host.applyAction(1, {op: "ready", value: "yes", rd: 3}), "invalid ready");
  assert.equal(host.seatOf(1).ready, false);

  // Ready before the last board is clear: the wave leaves as soon as it is.
  const quick = playing([1, 2]), other = quick.hostMatch();
  other.route(1, "goblin");
  ready(quick, 1), ready(quick, 2);
  quick.advance(.1);
  assert.equal(other.field.round, 3);
  ready(quick, 1);
  clear(boards(quick).get(2));
  ready(quick, 2);
  quick.advance(.1);
  assert.equal(other.field.round, 4, "No sending phase if nobody needs it");
}

function whoCounts() {
  // Bots are ready by themselves, but do not start a wave without a player.
  const room = playing([1], 2), host = room.hostMatch();
  room.advance(4);
  room.advance(4);
  assert(host.seats.filter(seat => seat.bot).every(seat => seat.ready), "Bots queue early in the sending phase");
  assert.equal(host.field.round, 2);
  ready(room, 1);
  room.advance(.1);
  assert.equal(host.field.round, 3);

  // Nobody waits for a lost connection to press Ready, but its board has to be clear.
  const three = playing([1, 2, 3]), first = three.hostMatch();
  first.seatOf(3).disconnected = true;
  first.route(1, "goblin");
  ready(three, 1), ready(three, 2);
  three.advance(.1);
  assert.equal(first.field.round, 3);
  assert.equal(first.stage.players, 2);
  clear(boards(three).get(2));
  ready(three, 1), ready(three, 2);
  three.advance(.1);
  assert.equal(first.field.round, 3, "Its creatures still walk");
  clear(boards(three).get(3));
  three.advance(.1);
  assert.equal(first.field.round, 4);

  // Someone who is out holds nobody up, whatever stood on the board.
  const out = playing([1, 2, 3]), lead = out.hostMatch();
  lead.route(1, "goblin");
  ready(out, 1), ready(out, 2), ready(out, 3);
  out.advance(.1);
  assert.equal(lead.field.round, 3);
  clear(boards(out).get(2));
  boards(out).get(3).dead = true;
  out.advance(.1);
  assert.equal(lead.alive(3), false);
  out.advance(.1);
  assert(lead.stage.until > out.T, "The next sending phase has started");
  assert.equal(lead.stage.players, 2);
  ready(out, 1), ready(out, 2);
  out.advance(.1);
  assert.equal(lead.field.round, 4);
}

// A new host carries on in the same phase with the same players ready.
function newHost() {
  const room = playing([1, 2, 3]);
  ready(room, 3);
  room.hostMatch().publishCheckpoint("all", true);
  room.settle();
  const {until} = room.hostMatch().stage;
  room.host = 2;
  room.remove(1);
  room.peers.get(2).net.claimHost();
  room.drain(), room.settle();
  const host = room.hostMatch();
  assert.equal(host.mySeat, 2);
  assert.equal(host.stage.until, until);
  assert.equal(host.seatOf(3).ready, true);
  const {round} = host.field;
  ready(room, 2);
  room.advance(.1);
  assert.equal(host.field.round, round + 1);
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

sendingPhase();
readyButton();
whoCounts();
newHost();
solo();
growth();
console.log("PASS: sending phase, clear boards before the next, Ready and taking it back, bots, lost players, players who are out, a new host, solo and growth by round.");
