// The room server behind dev/appfold-sdk.js: a SharedWorker every tab of the
// game in this browser connects to. It keeps the rooms, numbers the players,
// relays messages between them and the host, and tells everyone about joins,
// leaves and host changes - the parts of AppFold's real-time rooms the game
// relies on. Nothing leaves the browser.
const rooms = new Map();
const clients = new Map(); // port -> { user, seen, room, me }
let nextRoom = 1;

const view = (room) => ({
  id: room.id, code: room.code, hostId: room.hostId, maxPlayers: room.maxPlayers,
  players: room.players.map(({ id, userId, username, name }) => ({ id, userId, username, name })),
});
const player = (room, id) => view(room).players.find((p) => p.id === id) || { id };
const emit = (room, event, args, except) => {
  for (const p of room.players) if (p.id !== except) p.port.postMessage({ event, args, room: view(room) });
};

function leave(port, reason = "left") {
  const c = clients.get(port);
  const room = c && c.room && rooms.get(c.room);
  if (!room) return;
  const gone = player(room, c.me);
  room.players = room.players.filter((p) => p.id !== c.me);
  c.room = null;
  if (!room.players.length) return rooms.delete(room.id);
  emit(room, "leave", [gone, reason]);
  if (room.hostId === gone.id) {
    room.hostId = null;
    emit(room, "host-left", [{ previous: gone, reason, graceMs: 60000 }]);
  }
}

function handle(port, msg) {
  const c = clients.get(port);
  c.seen = Date.now();
  const room = c.room && rooms.get(c.room);
  const host = room && room.hostId === c.me;
  switch (msg.op) {
    case "hello": c.user = msg.user; return;
    case "ping": return;
    case "list":
      return [...rooms.values()].filter((r) => r.open).map((r) => ({
        id: r.id, code: r.code, players: r.players.length, maxPlayers: r.maxPlayers,
        host: (r.players.find((p) => p.id === r.hostId) || r.players[0] || {}).username,
      }));
    case "create": {
      leave(port);
      const id = "room-" + nextRoom++;
      const r = { id, code: Math.random().toString(36).slice(2, 7).toUpperCase(), maxPlayers: msg.maxPlayers || 4, open: msg.open !== false, players: [], hostId: 1, nextId: 1 };
      rooms.set(id, r);
      return enter(port, r);
    }
    case "join": {
      const r = rooms.get(msg.id) || [...rooms.values()].find((x) => x.code === msg.code);
      if (!r) throw Object.assign(new Error("That room is gone."), { code: "room_not_found" });
      if (r.players.length >= r.maxPlayers) throw Object.assign(new Error("That room is full."), { code: "room_full" });
      leave(port);
      return enter(port, r);
    }
    // The match of AppFold Games, for tabs opened with ?match=<players>: numbers go by
    // person, the first is the host and has its place back when its page reloads.
    case "match": {
      const id = "match-" + msg.size;
      const r = rooms.get(id) || { id, code: null, maxPlayers: msg.size, open: false, players: [], hostId: 1, nextId: 1, seats: new Map(), begun: false };
      rooms.set(id, r);
      if (!r.seats.has(c.user.id)) r.seats.set(c.user.id, r.nextId++);
      const me = r.seats.get(c.user.id);
      if (me > msg.size) throw new Error("The match is full.");
      const entered = enter(port, r, me);
      if (me === 1 && r.hostId === null) {
        r.hostId = 1;
        emit(r, "host", [player(r, 1), { previous: null, reason: "returned" }], 1);
      }
      if (r.players.length === r.maxPlayers) r.begun = true;
      if (r.begun) emit(r, "begin", []);
      return { ...entered, begun: r.begun, room: view(r) };
    }
    case "finish":
      if (host) emit(room, "finished", [{ winners: msg.winners, reason: "finished" }]);
      return;
    case "send": // to the host
      return room && room.hostId && deliver(room, room.hostId, msg.data, c.me);
    case "broadcast":
      if (host) for (const p of room.players) if (p.id !== c.me) p.port.postMessage({ event: "message", args: [msg.data, c.me], room: view(room) });
      return;
    case "sendTo":
      return host && deliver(room, msg.to, msg.data, c.me);
    case "handoff":
      if (host && room.players.some((p) => p.id === msg.to)) {
        const previous = player(room, c.me);
        room.hostId = msg.to;
        emit(room, "host", [player(room, msg.to), { previous, reason: "handoff" }]);
      }
      return;
    case "claimHost":
      if (!room || room.hostId) return false;
      room.hostId = c.me;
      emit(room, "host", [player(room, c.me), { previous: null, reason: "claimed" }]);
      return true;
    case "leave": return leave(port, msg.reason);
  }
}

function enter(port, room, me = room.nextId++) {
  const c = clients.get(port);
  const { id, username, name } = c.user;
  room.players.push({ id: me, userId: id, username, name, port });
  c.room = room.id;
  c.me = me;
  emit(room, "join", [player(room, me)], me);
  return { me, room: view(room) };
}

function deliver(room, to, data, from) {
  const p = room.players.find((x) => x.id === to);
  if (p) p.port.postMessage({ event: "message", args: [data, from], room: view(room) });
}

onconnect = (e) => {
  const port = e.ports[0];
  clients.set(port, { seen: Date.now() });
  port.onmessage = ({ data }) => {
    try {
      const result = handle(port, data);
      if (data.req) port.postMessage({ req: data.req, result });
    } catch (err) {
      if (data.req) port.postMessage({ req: data.req, error: { message: err.message, code: err.code } });
    }
  };
  port.start();
};

// A closed tab says goodbye on pagehide; one that crashed or was killed just
// stops pinging, and is dropped like a lost connection.
setInterval(() => {
  // Known still: a page busy loading may only have been slow to ping.
  for (const [port, c] of clients) if (Date.now() - c.seen > 15000) leave(port, "disconnected");
}, 2000);
