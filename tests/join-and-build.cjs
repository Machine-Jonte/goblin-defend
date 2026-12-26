// Two real clients of a match, a host and a guest, over a stand-in for AppFold's
// rooms: it numbers the players, relays to and from the host, and loses whatever
// is said while a line is down, as AppFold does.
const assert = require("node:assert/strict");
const {Match} = require("../src/net/match.js");
const {wrapRoom} = require("../src/net/rooms.js");
const {seatIdentity} = require("../src/net/reconnect.js");

let time = 1000;
performance.now = () => time * 1000;

function relay() {
  const lines = new Map();
  const relay = {hostId: 1, lines, lose: () => false};
  const players = () => [...lines.values()].filter(line => line.listed).map(({id, userId, username}) => ({id, userId, username}));
  const deliver = (from, to, data) => {
    const line = lines.get(to);
    if (!lines.get(from).up || !line?.up || relay.lose(data, from, to)) return;
    const copy = JSON.parse(JSON.stringify(data));
    queueMicrotask(() => line.up && line.emit("message", copy, from));
  };
  relay.enter = username => {
    const id = lines.size + 1, listeners = {};
    const line = {id, userId: "user-" + username, username, up: true, listed: true,
      emit: (event, ...args) => { for (const fn of listeners[event] || []) fn(...args); }};
    lines.set(id, line);
    line.room = {
      id: "room", code: "ABCDE", me: id,
      get hostId() { return relay.hostId; },
      get isHost() { return relay.hostId === id; },
      get players() { return players(); },
      on: (event, fn) => (listeners[event] ||= []).push(fn),
      send: data => deliver(id, relay.hostId, data),
      host: {
        broadcast: data => { for (const other of players()) if (other.id !== id) deliver(id, other.id, data); },
        send: (to, data) => deliver(id, to, data),
        handoff: to => relay.host(to)
      },
      claimHost: () => { if (!relay.hostId) relay.host(id); },
      leave() {}
    };
    for (const other of lines.values()) if (other !== line) other.emit("join", {id, userId: line.userId, username});
    return line;
  };
  relay.host = id => { relay.hostId = id; for (const line of lines.values()) if (line.up) line.emit("host", {id}); };
  relay.drop = line => { line.up = false; line.emit("reconnecting"); };
  relay.back = line => { line.up = true; line.emit("reconnected"); };
  return relay;
}

async function client(room, username) {
  const line = room.enter(username), identity = await seatIdentity(), heard = [];
  const match = new Match(wrapRoom(line.room, identity), {on: (...args) => heard.push(args)}, 0, {checkpointCount: 0});
  if (!line.room.isHost) match.identify();
  return {line, match, heard, identity};
}

async function game() {
  const room = relay(), all = [];
  const run = async seconds => {
    for (let i = 0; i < seconds * 20; i++) {
      time += .05;
      for (const {match} of all) match.tick();
      await new Promise(resolve => setImmediate(resolve));
    }
  };
  all.push(await client(room, "Grub"));
  all.push(await client(room, "Snag"));
  return {room, run, host: all[0], guest: all[1]};
}

async function builds({run, host, guest}, c, r, why) {
  assert.equal(guest.match.build(c, r, "watch"), null, why);
  await run(1);
  const seat = guest.match.mySeat, cell = r * 11 + c;
  if (host.line.room.isHost) assert.equal(host.match.authoritativeFields.get(seat).towers.get(cell)?.type, "watch", why + ": the host has the tower");
  assert.equal(guest.match.field.towers.get(cell)?.type, "watch", why + ": the guest has the tower");
  assert.equal(guest.match.pendingIntents.size, 0, why + ": answered");
}

async function started(lose) {
  const play = await game();
  if (lose) play.room.lose = lose;
  await play.run(3);
  play.host.match.start();
  await play.run(1);
  assert.equal(play.guest.match.mySeat, 2);
  return play;
}

(async () => {
  let play = await started();
  await builds(play, 4, 7, "A joining player builds");
  play.room.drop(play.guest.line);
  await play.run(1);
  assert.equal(play.guest.match.build(2, 7, "watch"), "reconnecting - please wait");
  play.room.back(play.guest.line);
  await play.run(1);
  await builds(play, 2, 7, "After the guest's line drops");

  // AppFold's own line drops for everyone. The guest is back first and nobody
  // hears it say who it is.
  play.room.drop(play.host.line);
  play.room.drop(play.guest.line);
  play.room.back(play.guest.line);
  await play.run(.5);
  play.room.back(play.host.line);
  await play.run(3);
  await builds(play, 6, 7, "After both lines drop and the guest is back first");

  let lost = 0;
  play.room.lose = data => data.t === "Z" && ++lost <= 2;
  play.room.drop(play.guest.line);
  play.room.back(play.guest.line);
  await play.run(6);
  assert(lost > 2);
  await builds(play, 8, 7, "After the host's answer is lost");

  let first = true;
  play = await started(data => data.t === "H" && first && !(first = false));
  await builds(play, 4, 7, "After the first hello of a joining player is lost");

  // A tab from before this fix says who it is once, and only asks for the arenas.
  play = await started();
  play.guest.match.identify = () => {};
  play.room.drop(play.guest.line);
  play.host.match.onLeave({id: 2});
  play.room.back(play.guest.line);
  await play.run(2);
  assert(!play.host.match.seatOf(2).disconnected);
  await builds(play, 4, 7, "An older tab whose only hello was lost");

  play = await started();
  await play.run(2);
  play.room.lose = data => data.t === "H" || data.t === "Z";
  play.room.drop(play.guest.line);
  play.room.back(play.guest.line);
  await play.run(20);
  assert.match(play.guest.match.build(4, 7, "watch"), /host is not answering - reload the page/, "Never an endless wait");
  play.host.line.up = play.host.line.listed = false;
  play.room.host(2);
  await play.run(1);
  await builds(play, 4, 7, "A waiting guest that becomes the host");

  // Somebody else with a copied token gets a plain no, not a seat.
  play = await started();
  play.guest.line.userId = "someone-else";
  play.guest.match.transportReady = false;
  play.guest.match.identify(true);
  await play.run(1);
  assert(play.guest.heard.some(([event, message]) => event === "identity" && message.error));
  assert.equal(play.guest.match.transportReady, false);

  // A tab left open since an older release is told to reload; one from before the
  // check sends no version. The same version and a newer one get in.
  for (const [version, told] of [[undefined, true], [100, true], [200, false], [300, false]]) {
    play = await game();
    play.host.match.version = 200;
    play.guest.match.version = version;
    play.guest.match.identify();
    await play.run(1);
    const answers = play.guest.heard.filter(([event]) => event === "identity").map(([, message]) => message.error);
    assert.equal(answers.some(error => /older version than the host's\. Reload the page/.test(error)), told, "Version " + version);
    assert.equal(play.host.match.seatClaims.has(2), !told);
    if (told) continue;
    play.host.match.start();
    await play.run(1);
    await builds(play, 4, 7, "Version " + version);
  }

  // Nobody is sent away from a match they are in, whoever hosts it.
  play = await started();
  play.host.match.version = 200;
  play.room.drop(play.guest.line);
  play.room.back(play.guest.line);
  await play.run(1);
  await builds(play, 4, 7, "An older player whose line dropped mid-match");
  console.log("PASS: a player on an older version is told to reload; a joining player builds, and again after lost lines, a lost hello, a lost answer, an older tab and a host change; an endless wait says what to do.");
  process.exit(0);
})().catch(error => { console.error(error); process.exit(1); });
