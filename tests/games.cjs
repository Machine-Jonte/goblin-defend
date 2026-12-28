// The match AppFold Games opens the game for: seats from its lobby, the host's setup,
// one word on how it ended, and a host who stays the host.
const assert = require("node:assert/strict");
const {Match} = require("../src/net/match.js");
const {gamesRoom} = require("../src/net/rooms.js");
const {loadBest, bestRounds, keepBest} = require("../src/ui/best.js");

let time = 1000;
performance.now = () => time * 1000;

// The relay's side of a match: who is in, and messages in the order they were sent.
function lobby(names, late = false) {
  const queue = [], pages = new Map(), finishes = [];
  let hostId = 1;
  const relay = {
    finishes, pages,
    drain() { while (queue.length) queue.shift()(); },
    emit(event, ...args) { for (const page of pages.values()) page.emit(event, ...args); },
    advance(seconds, step = .05) {
      for (let left = seconds; left > 0; left -= step) {
        time += step;
        for (const page of pages.values()) page.match.tick();
        relay.drain();
      }
    },
    open(id) {
      const listeners = {}, events = [];
      const post = (to, data) => {
        data = JSON.parse(JSON.stringify(data));
        assert(Buffer.byteLength(JSON.stringify(data)) <= 8192, "A message fits the relay");
        queue.push(() => pages.get(to)?.emit("message", data, id));
      };
      const never = () => assert.fail("The host never moves");
      const room = {
        me: id, id: "m", code: "X",
        // Whoever is in before the host is not told who that is.
        get hostId() { return late && id !== 1 ? null : hostId; },
        get isHost() { return hostId === id; },
        get players() { return [...pages.keys()].sort().map(n => ({id: n, userId: "u" + n, username: names[n - 1]})); },
        on(event, fn) { (listeners[event] ||= []).push(fn); },
        send(data) { if (hostId) post(hostId, data); },
        host: {
          broadcast(data) { for (const to of pages.keys()) if (to !== id) post(to, data); },
          send: post, handoff: never,
          finish({winners}) { finishes.push(winners); queue.push(() => { relay.emit("finished", {winners, reason: "finished"}), relay.emit("closed", "finished"); }); }
        },
        claimHost: never, leave() {}
      };
      pages.set(id, {room, events, emit: (event, ...args) => { for (const fn of listeners[event] || []) fn(...args); }});
      return room;
    },
    play(id) {
      const page = pages.get(id);
      page.match = new Match(gamesRoom(page.room, {token: "t", resume: false}), {on: (...args) => page.events.push(args)});
      if (!page.room.isHost) page.match.identify();
      return page.match;
    },
    lose(id, reason) {
      pages.delete(id);
      relay.emit("leave", {id}, reason);
      if (id === hostId) hostId = null, relay.emit("host-left", {previous: id, reason});
    },
    back(id) {
      relay.open(id);
      if (id === 1 && !hostId) {
        hostId = 1;
        for (const [n, page] of pages) if (n !== 1) page.emit("host", {id: 1}, {reason: "returned"});
      }
    }
  };
  names.forEach((_, i) => relay.open(i + 1));
  names.forEach((_, i) => relay.play(i + 1));
  relay.drain();
  return relay;
}
const begin = relay => {
  relay.pages.get(1).match.start();
  relay.drain();
  relay.advance(1);
};

{
  const relay = lobby(["User 1", "User 2"]), host = relay.pages.get(1).match, guest = relay.pages.get(2).match;
  assert.deepEqual(host.seats.map(seat => seat.name), ["User 1", "User 2"], "The lobby's people are seated");
  host.setRules({coverage: 20, checkpointCount: 1, rockRemoval: true});
  host.addBot();
  relay.drain();
  assert.deepEqual([guest.obstacleCoverage, guest.checkpointCount, guest.rockRemoval, guest.seats.length], [20, 1, true, 3], "The others see the setup");
  guest.setRules({coverage: 0});
  assert.equal(guest.obstacleCoverage, 20, "Only the host sets it");
  begin(relay);
  assert.equal(guest.phase, "count");
  assert.equal(guest.mySeat, 2);
  host.setRules({coverage: 0});
  assert.equal(host.obstacleCoverage, 20, "Not once it has begun");
  relay.pages.get(1).match.handOff();

  // The last one standing wins, and it is said once.
  for (const seat of [1, 3]) host.checkOut(seat, {d: 1});
  relay.advance(5);
  assert.equal(host.phase, "end"), assert.equal(guest.phase, "end");
  assert.deepEqual(relay.finishes, [[2]]);
  assert.equal(guest.closedReason, null, "The result stays");
}
{ // The host's page loads last.
  const relay = lobby(["User 1", "User 2"], true), guest = relay.pages.get(2).match;
  begin(relay);
  assert.equal(guest.phase, "count", "Who speaks to it is the host");
}
{ // A bot that wins is nobody's win.
  const relay = lobby(["User 1"]), host = relay.pages.get(1).match;
  host.addBot();
  begin(relay);
  host.checkOut(1, {d: 1});
  relay.advance(1);
  assert.deepEqual(relay.finishes, [[]]);
}
{ // Alone: the solo waves.
  const relay = lobby(["User 1"]), host = relay.pages.get(1).match;
  host.setRules({solo: true});
  begin(relay);
  assert(!host.rounds.chained);
  host.checkOut(1, {d: 1});
  relay.advance(1);
  assert.equal(host.phase, "end");
  assert.deepEqual(relay.finishes, [[]]);
}
{ // The host leaves: over at once.
  const relay = lobby(["User 1", "User 2", "User 3"]);
  begin(relay);
  relay.lose(1, "left");
  for (const id of [2, 3]) assert.equal(relay.pages.get(id).match.closedReason, "host-left");
}
{ // The host's line drops and comes back: the same match, and the clock stood still.
  const relay = lobby(["User 1", "User 2"]), page = relay.pages.get(1), host = page.match, guest = relay.pages.get(2).match;
  host.setRules({coverage: 0}); // No rock where it builds.
  begin(relay);
  const before = host.hostT();
  relay.lose(1, "disconnected");
  assert.equal(guest.closedReason, null);
  assert.match(guest.build(4, 7, "watch"), /reconnecting/);
  time += 30;
  guest.tick();
  relay.back(1);
  relay.pages.get(1).emit = page.emit, relay.pages.get(1).match = host;
  for (const event of ["reconnecting", "reconnected"]) page.emit(event);
  relay.advance(2);
  assert(host.hostT() - before < 3, "Thirty seconds away are not played");
  assert(Math.abs(guest.hostT() - host.hostT()) < .5);
  assert.equal(guest.build(4, 7, "watch"), null);
  relay.advance(1);
  assert.equal(host.authoritativeFields.get(2).towers.size, 1);
}
{ // A guest's page opens again: the same seat.
  const relay = lobby(["User 1", "User 2"]);
  begin(relay);
  relay.lose(2, "disconnected");
  relay.advance(1);
  relay.back(2);
  const again = relay.play(2);
  relay.advance(2);
  assert.equal(again.phase, "count"), assert.equal(again.mySeat, 2);
  assert(again.field);
}
{ // The host's page opens again, without the match: it ends for everyone.
  const relay = lobby(["User 1", "User 2"]), guest = relay.pages.get(2).match;
  begin(relay);
  relay.lose(1, "disconnected");
  relay.back(1);
  const again = relay.play(1);
  relay.drain();
  assert.equal(again.closedReason, "host-gone");
  assert.equal(guest.closedReason, "host-gone");
  assert.deepEqual(relay.finishes, [[]]);
}
{ // The relay ends it for a host who never came back.
  const relay = lobby(["User 1", "User 2"]), guest = relay.pages.get(2).match;
  begin(relay);
  relay.lose(1, "disconnected");
  relay.emit("finished", {winners: [], reason: "host-gone"});
  assert.equal(guest.closedReason, "host-gone");
}
// The best score lives in AppFold's store where there is no localStorage.
(async () => {
  const kept = new Map(), kv = {get: async key => kept.get(key), set: async (key, value) => void kept.set(key, value)};
  await loadBest(kv);
  assert.equal(bestRounds(), 0);
  assert(keepBest(7)), assert(!keepBest(7)), assert(!keepBest(3));
  assert.deepEqual([...kept.values()], [7]);
  console.log("AppFold Games: seats, setup, result, host away and best score ok");
})();
