const assert = require("node:assert/strict");
const {createPeers} = require("./host-authority.cjs");
const {UNITS} = require("../src/rules/config.js");
const {publicSnapshot} = require("../src/rules/field.js");
const size = value => Buffer.byteLength(JSON.stringify(value), "utf8");

const room = createPeers([1, 2, 3]);
room.start();
room.play();
const host = room.hostMatch(), guest = room.peers.get(2).match;
const field = host.authoritativeFields.get(2);
field.gold = 10000;
for (const [c, r] of [[4, 7], [4, 8], [4, 9]]) field.build(c, r, "watch");
for (let i = 0; i < 125; i++) field.spawn({...UNITS.shaman, unit: "shaman", from: 1});
for (let i = 0; i < 100; i++) field.emit("round", i);
field.shots.push({id: 5000, x: 1, y: 2, sx: 1, sy: 2, tx: 5, ty: 6, type: "watch", kind: "arrow", target: 1000, age: 0});
host.publishBaseline();
room.drain();
room.settle();
const baseline = guest.displayBases.get(2), savedBase = JSON.stringify(baseline.s);
const originalCheckpoint = guest.checkpoint;

field.T = .1;
field.gold--;
field.creeps.forEach((creep, index) => { creep.x += .01 * index; creep.y += .05; creep.hp--; });
field.creeps[3].gone = true;
field.spawn({...UNITS.goblin, unit: "goblin", from: 3});
field.shots[0].x += .5;
field.shots[0].age += .1;
field.shots.push({...field.shots[0], id: 5001, x: 3});
field.towers.get(81).aim = .5;
field.towers.get(81).fired = .1;
field.emit("incoming", {from: 3, kind: "goblin", n: 1});
const start = room.sent.length;
host.broadcastFields(false);
room.drain();
room.settle();
const delta = room.sent.slice(start).find(packet => packet.to === 2 && packet.message.t === "D" && packet.message.seat === 2)?.message;
assert(delta, "A crowded arena uses a compact delta");
assert.equal(delta.base, baseline.seq, "The delta names its acknowledged full baseline");
const full = {t: "F", gen: host.gen, epoch: host.epoch, seq: delta.seq, seat: 2, s: field.snapshot(true)};
assert(size(delta) < size(full) * .75, `Delta ${size(delta)} must be <75% of full ${size(full)}`);
assert.deepEqual(guest.snaps.get(2).cur, field.snapshot(true), "Moves, HP, insertion/removal, projectiles, towers and events are exact");
assert.equal(JSON.stringify(baseline.s), savedBase, "Reconstruction never mutates the baseline");
assert.equal(guest.checkpoint, originalCheckpoint, "Deltas never replace authoritative recovery state");
assert.equal(room.peers.get(2).events.filter(([kind, event]) => kind === "event" && event[0] === "incoming").length, 1);

// A dropped delta is not a missing baseline: the next delta stands alone.
const resyncs = guest.metrics.resyncs;
field.T = .2;
field.creeps[0].x += .3;
host.broadcastFields(false);
room.queue = room.queue.filter(packet => !(packet.to === 2 && packet.message.t === "D" && packet.message.seat === 2));
room.drain();
field.T = .3;
field.creeps[0].x += .4;
field.shots.shift();
host.broadcastFields(false);
room.drain();
room.settle();
assert.deepEqual(guest.snaps.get(2).cur, field.snapshot(true));
assert.equal(guest.metrics.resyncs, resyncs);
assert.equal(room.peers.get(2).events.filter(([kind, event]) => kind === "event" && event[0] === "incoming").length, 1, "Repeated delta events are deduplicated");

// Coalescing is safe because queued deltas all reference the same full state.
host.transmitted = Array(240).fill(room.time);
for (let i = 0; i < 3; i++) {
  field.T += .1;
  field.creeps[0].x += .1;
  host.broadcastFields(false);
}
assert.equal(host.outbox.filter(group => group.target === 2 && group.key === "F:2").length, 1);
room.settle();
assert.deepEqual(guest.snaps.get(2).cur, field.snapshot(true));

// Request loss is recovered on a later tick, without applying an invalid delta.
host.publishBaseline();
room.drain();
room.settle();
guest.displayBases.delete(2);
const send = guest.net.toHost;
let droppedRequest = false;
guest.net.toHost = message => {
  if (message.t === "R" && !droppedRequest) { droppedRequest = true; return; }
  send(message);
};
const previous = guest.snaps.get(2).cur;
field.T += .1;
field.gold--;
host.broadcastFields(false);
room.drain();
assert(droppedRequest);
assert.equal(guest.snaps.get(2).cur, previous, "Missing baseline cannot alter the mirror");
assert(guest.needsResync);
room.advance(1.11, false);
guest.tick();
room.drain();
room.settle();
assert.deepEqual(guest.snaps.get(2).cur, field.snapshot(true));
assert(guest.displayBases.has(2));
assert(!guest.needsResync);
guest.net.toHost = send;

// Joining one spectator must not reset another recipient's baseline.
host.publishBaseline();
room.drain();
room.settle();
const beforeJoin = guest.displayBases.get(2).seq;
const spectator = room.add(4, "Late viewer");
room.settle();
assert.equal(guest.displayBases.get(2).seq, beforeJoin);
assert(spectator.displayBases.get(2).seq > beforeJoin);
field.T += .1;
field.gold--;
const joinedStart = room.sent.length;
host.broadcastFields(false);
room.drain();
room.settle();
const joined = room.sent.slice(joinedStart).filter(packet => packet.message.t === "D" && packet.message.seat === 2);
assert.equal(joined.find(packet => packet.to === 2).message.base, beforeJoin);
assert.equal(joined.find(packet => packet.to === 4).message.base, spectator.displayBases.get(2).seq);
assert.deepEqual(spectator.snaps.get(2).cur, publicSnapshot(field.snapshot(true)));

// Every part of a chunked baseline can be lost; lack of its ACK forces retry.
const drop = host.net.to;
let dropping = true;
host.net.to = (to, message) => {
  if (dropping && to === 2 && (message.t === "F" || message.t === "X" && message.stream.startsWith("F:"))) return;
  drop(to, message);
};
host.publishBaseline(2);
room.drain();
room.settle();
assert(!host.snapshotBases.get(2).get(2).ack);
dropping = false;
room.advance(1.11, false);
host.broadcastFields(false);
room.drain();
room.settle();
assert(host.snapshotBases.get(2).get(2).ack);
assert.deepEqual(guest.snaps.get(2).cur, field.snapshot(true));
host.net.to = drop;

// Expiry is checked even when no later chunk arrives.
guest.assemblies.set("lost", {at: room.time - 11, total: 2, parts: new Map(), size: 0});
guest.tick();
room.drain();
room.settle();
assert.equal(guest.metrics.expiredChunks, 1);
assert(!guest.assemblies.has("lost"));

const current = guest.snaps.get(2).cur;
guest.onMessage({...delta, seq: guest.snaps.get(2).seq + 1000, s: {T: 999, g: 1e9}}, 3);
guest.onMessage({...delta, gen: host.gen - 1, seq: guest.snaps.get(2).seq + 1000}, 1);
assert.equal(guest.snaps.get(2).cur, current, "Forged and stale deltas cannot mutate state");
room.peers.get(2).emit("reconnecting");
assert.equal(guest.displayBases.size, 0);
assert.equal(guest.transportReady, false);
room.peers.get(2).emit("reconnected");
room.drain();
room.settle();
assert.equal(guest.transportReady, true);
assert.deepEqual(guest.snaps.get(2).cur, field.snapshot(true));

const large = createPeers([1, 2]);
large.start();
large.play();
const largeHost = large.hostMatch(), largeGuest = large.peers.get(2).match;
const crowded = largeHost.authoritativeFields.get(2);
for (let i = 0; i < 400; i++) crowded.spawn({...UNITS.shaman, unit: "shaman", from: 1});
largeHost.publishBaseline();
large.drain();
large.settle();
const move = () => {
  crowded.T += .1;
  crowded.creeps.forEach((creep, i) => { creep.x += .0123456 * i; creep.y += .0234567; creep.hp--; });
  largeHost.broadcastFields(false);
};
move();
const parts = large.queue.filter(packet => packet.to === 2 && packet.message.t === "X" && packet.message.stream === "F:2");
assert(parts.length > 1, "Large deltas use the existing chunk transport");
const payload = JSON.parse(parts.map(packet => packet.message.data).join(""));
assert.equal(payload.t, "D");
large.queue = large.queue.filter(packet => !parts.includes(packet));
for (const packet of parts.reverse()) largeGuest.onMessage(packet.message, 1);
large.drain();
large.settle();
assert.deepEqual(largeGuest.snaps.get(2).cur, crowded.snapshot(true), "Chunked deltas assemble backwards");
move();
const lost = large.queue.findIndex(packet => packet.to === 2 && packet.message.t === "X" && packet.message.stream === "F:2");
assert(lost >= 0);
large.queue.splice(lost, 1);
large.drain();
const baseBeforeDrop = largeGuest.displayBases.get(2).seq;
move();
large.drain();
large.settle();
assert.equal(largeGuest.displayBases.get(2).seq, baseBeforeDrop);
assert.deepEqual(largeGuest.snaps.get(2).cur, crowded.snapshot(true), "A later independent delta supersedes an incomplete chunk group");

const acknowledgements = largeGuest.net.toHost;
let loseAck = true;
largeGuest.net.toHost = message => {
  if (loseAck && message.t === "V") return;
  acknowledgements(message);
};
largeHost.publishBaseline(2);
large.drain();
large.settle();
assert(!largeHost.snapshotBases.get(2).get(2).ack);
loseAck = false;
large.advance(1.11, false);
largeHost.broadcastFields(false);
large.drain();
large.settle();
assert(largeHost.snapshotBases.get(2).get(2).ack, "Loss of a baseline acknowledgement forces another complete baseline");
assert.deepEqual(largeGuest.snaps.get(2).cur, crowded.snapshot(true));

// With no next live tick, the final checkpoint detects a dropped last display.
const finalTo = largeHost.net.to;
largeHost.net.to = (id, message) => {
  if (id === 2 && (message.t === "D" || message.t === "F" || message.t === "X" && message.stream === "F:2")) return;
  finalTo(id, message);
};
crowded.gold += 10;
largeHost.phase = "end";
largeHost.publish();
largeHost.broadcastFields(false);
largeHost.publishCheckpoint();
large.drain();
assert(largeGuest.needsResync);
largeHost.net.to = finalTo;
large.advance(1.11, false);
largeGuest.tick();
large.drain();
large.settle();
assert.deepEqual(largeGuest.snaps.get(2).cur, crowded.snapshot(true), "Final display loss is repaired without advancing combat");
assert(!largeGuest.needsResync);

const generation = createPeers([1, 2]);
const generationHost = generation.hostMatch(), generationGuest = generation.peers.get(2).match;
const generationAll = generationHost.net.all;
let loseGeneration = true;
generationHost.net.all = message => {
  if (loseGeneration && (message.t === "L" || message.t === "X" && message.stream === "L")) return;
  generationAll(message);
};
generation.start();
assert.equal(generationGuest.gen, 0);
assert(generationGuest.needsResync, "Future-generation state detects a lost generation announcement");
loseGeneration = false;
generation.advance(1.11, false);
generationGuest.tick();
generation.drain();
generation.settle();
assert.equal(generationGuest.gen, generationHost.gen);
assert.equal(generationGuest.phase, "count");
assert.equal(generationGuest.displayBases.size, 2);
assert(!generationGuest.needsResync);

console.log(`PASS: exact baseline deltas ${size(delta)}/${size(full)} bytes, independent drops/coalescing, events, missing-baseline/request-loss retry, per-recipient join, full/ACK/generation loss, chunk reordering/partial loss/expiry, authority, reconnect and final-state recovery.`);
