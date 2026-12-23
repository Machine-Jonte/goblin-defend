const assert = require("node:assert/strict");
const {createPeers} = require("./host-authority.cjs");
const {wrapRoom} = require("../src/net/rooms.js");
const size = value => Buffer.byteLength(JSON.stringify(value), "utf8");

const room = createPeers([1, 2, 3, 4]);
const host = room.hostMatch(), guest = room.peers.get(2).match;
room.sent.length = 0;
for (const peer of room.peers.values()) {
  peer.match.transmitted = [];
  peer.match.transmittedBytes = [];
  peer.match.metrics.bytes = 0;
  peer.match.metrics.messages = 0;
}
const text = "\u{1f3f0}\u00e9\"\\\n".repeat(450);
for (let i = 0; i < 90; i++) host.wire({t: "P", gen: host.gen, epoch: host.epoch, i, text}, "all");
for (let i = 0; i < 40; i++) guest.wire({t: "P", gen: guest.gen, epoch: guest.epoch, i, text}, "host");
assert(host.outbox.length && guest.outbox.length, "Byte budgets defer oversized bursts");
assert(host.metrics.budgetWaits > 0 && guest.metrics.budgetWaits > 0);
room.settle();

const remote = room.sent.filter(packet => packet.from !== packet.to);
for (const from of [1, 2]) {
  const sent = remote.filter(packet => packet.from === from);
  for (const at of [...new Set(sent.map(packet => packet.at))]) {
    const window = sent.filter(packet => packet.at > at - 1 && packet.at <= at);
    const total = window.reduce((sum, packet) => sum + size(packet.message), 0);
    assert(total <= (from === 1 ? 768 * 1024 : 48 * 1024), `Rolling recipient bytes ${total}`);
    assert(window.length <= (from === 1 ? 216 : 54), "Relay rate keeps 10% message headroom");
    assert(total <= (from === 1 ? 1024 * 1024 : 64 * 1024), "Hard SDK byte ceiling");
  }
}
assert.equal(host.metrics.bytes, remote.filter(packet => packet.from === 1).reduce((sum, packet) => sum + size(packet.message), 0), "Broadcast bytes count once per remote recipient, never the host's local echo");
assert.equal(guest.metrics.bytes, remote.filter(packet => packet.from === 2).reduce((sum, packet) => sum + size(packet.message), 0));

const chunkStart = room.sent.length;
host.wire({t: "P", gen: host.gen, epoch: host.epoch, text: text.repeat(10)}, "all", "\"\\\u00e9".repeat(250));
room.settle();
const chunks = room.sent.slice(chunkStart);
assert(chunks.some(packet => packet.message.t === "X"));
for (const packet of chunks) {
  assert(size(packet.message) <= 7000, "Exact UTF-8 JSON chunk budget includes escaped metadata");
  assert(size({type: "room_message", roomId: "00000000-0000-0000-0000-000000000000", from: packet.from, to: packet.to, data: packet.message}) <= 8192);
  assert(!/[\uD800-\uDBFF]$/.test(packet.message.data), "A chunk cannot split a Unicode code point");
}
assert.equal(host.wire({t: "P", text}, "all", "x".repeat(8000)), true, "Small packets do not need their coalescing key on the wire");
assert.equal(host.wire({t: "P", text: text.repeat(10)}, "all", "x".repeat(8000)), false, "Oversized chunk metadata is rejected, never emitted");

// A dropped action is retried with its original id after the guest's notice.
const actions = createPeers([1, 2]);
actions.start();
actions.play();
const authority = actions.hostMatch(), player = actions.peers.get(2).match;
const notices = actions.peers.get(2).events.length;
player.build(4, 7, "watch");
actions.queue = actions.queue.filter(packet => packet.message.t !== "I");
actions.peers.get(2).emit("error", {code: "rate_limited"});
assert.equal(player.metrics.rateLimited, 1);
assert.equal(player.metrics.lastError, "rate_limited");
assert.equal(player.metrics.lastRateLimitedAt, actions.time);
assert.equal(actions.peers.get(2).events.length, notices, "Transport metrics do not notify the sender");
player.tick();
assert.equal(authority.authoritativeFields.get(2).towers.size, 0, "Cooldown does not retry immediately");
actions.advance(1.11, false);
player.tick();
actions.drain();
actions.settle();
assert.equal(authority.authoritativeFields.get(2).towers.size, 1);
assert.equal(player.pendingIntents.size, 0);
assert.equal(actions.results(2).at(-1).error, null);

// Lost acknowledgements retry idempotently, preserving a covering checkpoint.
const to = authority.net.to;
let dropped = false;
authority.net.to = (id, message) => {
  if (message.t === "A" && !dropped) { dropped = true; return; }
  to(id, message);
};
player.upgrade(4, 7);
actions.drain();
assert(dropped && player.pendingIntents.size === 1);
const gold = authority.authoritativeFields.get(2).gold;
actions.advance(1.11, false);
player.tick();
actions.drain();
actions.settle();
assert.equal(authority.authoritativeFields.get(2).gold, gold, "A retry cannot spend twice");
assert.equal(authority.authoritativeFields.get(2).towers.get(81).lvl, 1);
assert.equal(actions.results(2).at(-1).error, null, "Retry returns the original result, not a stale-action failure");
assert(player.checkpointSequence >= actions.results(2).at(-1).checkpoint);
authority.net.to = to;

// The SDK's async notice cannot identify a dropped packet; replay reliable
// groups and replace uncertain delta baselines after a bounded cooldown.
const hostTo = authority.net.to;
let loseReply = true;
authority.net.to = (id, message) => {
  if (loseReply && message.t === "A") return;
  hostTo(id, message);
};
player.sell(4, 7);
actions.drain();
assert.equal(player.pendingIntents.size, 1);
const hostEvents = actions.peers.get(1).events.length;
actions.peers.get(1).emit("error", {code: "rate_limited"});
assert.equal(authority.metrics.rateLimited, 1);
assert.equal(actions.peers.get(1).events.length, hostEvents);
loseReply = false;
actions.advance(1.11, false);
actions.drain();
actions.settle();
assert.equal(player.pendingIntents.size, 0);
assert.equal(player.field.towers.size, 0);
assert(authority.metrics.resyncs > 0);
assert(authority.snapshotBases.get(2).get(2).ack);

const covering = createPeers([1, 2]);
covering.start();
covering.play();
const coveringHost = covering.hostMatch(), coveringGuest = covering.peers.get(2).match;
const coveringAll = coveringHost.net.all, coveringTo = coveringHost.net.to;
let loseCheckpoint = true;
const checkpoint = message => message.t === "K" || message.t === "X" && message.stream === "K";
coveringHost.net.all = message => { if (!loseCheckpoint || !checkpoint(message)) coveringAll(message); };
coveringHost.net.to = (id, message) => { if (!loseCheckpoint || !checkpoint(message)) coveringTo(id, message); };
coveringGuest.build(4, 7, "watch");
covering.drain();
assert.equal(coveringHost.authoritativeFields.get(2).towers.size, 1);
assert.equal(covering.results(2).at(-1).error, null, "A success needs no full checkpoint to arrive first");
assert.equal(coveringGuest.pendingReplies.size, 0);
loseCheckpoint = false;
covering.advance(1.11, false);
coveringGuest.tick();
covering.drain();
covering.settle();
coveringHost.publishCheckpoint();
covering.drain();
covering.settle();
assert.equal(coveringGuest.pendingReplies.size, 0);
assert.equal(covering.results(2).at(-1).error, null);
assert.equal(coveringGuest.checkpoint.fields.find(([seat]) => seat === 2)[1].tw.length, 1);

const synchronous = createPeers([1, 2]);
synchronous.start();
const synchronousHost = synchronous.hostMatch(), synchronousGuest = synchronous.peers.get(2).match;
const synchronousTo = synchronousHost.net.to;
let synchronousDrop = true;
synchronousHost.net.to = (id, message) => {
  if (synchronousDrop && message.t === "F") {
    synchronousDrop = false;
    synchronous.peers.get(1).emit("error", {code: "rate_limited"});
    return;
  }
  synchronousTo(id, message);
};
synchronousHost.publishBaseline(2);
synchronous.drain();
assert.equal(synchronousHost.metrics.rateLimited, 1);
assert(synchronousHost.transportResync);
synchronous.advance(1.11, false);
synchronous.settle();
assert(!synchronousHost.transportResync);
assert(synchronousHost.snapshotBases.get(2).get(1).ack);
assert(synchronousHost.snapshotBases.get(2).get(2).ack);
assert.deepEqual(synchronousGuest.snaps.get(2).cur, synchronousHost.authoritativeFields.get(2).snapshot(true));

const listeners = new Map();
const sdkRoom = {id: "sdk-room", me: 2, isHost: false, hostId: 1, players: [{id: 1}, {id: 2}],
  on(event, fn) { listeners.set(event, fn); }, send() {}};
const wrapped = wrapRoom(sdkRoom);
let forwarded;
wrapped.on("error", error => { forwarded = error; });
listeners.get("error")({code: "rate_limited"});
assert.equal(wrapped.metrics.rateLimited, 1);
assert.equal(wrapped.metrics.lastError, "rate_limited");
assert(Number.isFinite(wrapped.metrics.lastRateLimitedAt));
assert.equal(forwarded.code, "rate_limited");
listeners.get("error")({code: "offline"});
assert.equal(wrapped.metrics.rateLimited, 1, "Other SDK errors do not inflate rate metrics");
assert.equal(wrapped.metrics.lastError, "offline");
console.log("PASS: UTF-8/envelope bounds, recipient accounting, rolling host/guest byte and message headroom, escaped chunk metadata, cooldown metrics, dropped-input retry, idempotent lost-ACK recovery, async/sync SDK notices, host checkpoint replay, dropped-checkpoint acknowledgement gate and SDK error forwarding.");
