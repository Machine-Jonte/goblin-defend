// Adapts an AppFold SDK room (or a local one for solo play) to the small net
// interface Match talks to, so Match never touches the SDK itself.
function emitter() {
  let r = {};
  return {
    on(e, t) {
      (r[e] || (r[e] = [])).push(t);
    },
    emit(e, ...t) {
      for (let n of (r[e] || []).slice()) try {
        n(...t);
      } catch (i) {
        setTimeout(() => {
          throw i;
        });
      }
    }
  };
}
// A game of one, with no other player to talk to.
export function soloRoom(r) {
  let e = emitter();
  return {
    me: 1,
    isHost: true,
    players: [{
      id: 1,
      username: r
    }],
    code: null,
    local: true,
    on: e.on,
    toHost(n) {
      queueMicrotask(() => e.emit("message", n, 1));
    },
    all(n) {
      queueMicrotask(() => e.emit("message", n, 1));
    },
    to(n, i) {
      n === 1 && queueMicrotask(() => e.emit("message", i, 1));
    },
    claimHost() {},
    handoff() {},
    leave() {}
  };
}
// The match AppFold Games opened this page for. Its lobby seats the players and the
// match ends with its host, so the role never moves; the host says how it ended.
export function gamesRoom(r, identity) {
  // Who is in before the host is not told who that is, but only the host's messages reach the others.
  let host = null;
  r.on("message", (_, from) => host = from);
  r.on("host-left", () => host = null);
  const net = wrapRoom(r, identity), heard = net.on, listeners = {};
  let said = -Infinity;
  const emit = (event, ...args) => { for (const fn of listeners[event] || []) fn(...args); };
  heard("host-left", info => {
    // A dropped line has a minute to come back.
    if (info?.reason === "left") emit("closed", "host-left"); else emit("host-left", info);
  });
  r.on("finished", result => emit("finished", result?.reason));
  return Object.defineProperties(net, Object.getOwnPropertyDescriptors({
    games: true,
    get hostId() { return r.hostId ?? host; },
    on(event, fn) {
      if (event === "host-left" || event === "finished") (listeners[event] ||= []).push(fn);
      else {
        if (event === "closed") (listeners.closed ||= []).push(fn);
        heard(event, fn);
      }
    },
    all(message) {
      // Alone there is nobody to tell, but a silent room is closed after ten minutes.
      if (r.players.length > 1 || performance.now() - said > 60e3) said = performance.now(), r.host.broadcast(message);
    },
    // False while the line is down: ask again.
    finish: winners => r.isHost && r.host.finish({winners}) !== false,
    claimHost() {},
    handoff() {}
  }));
}
export function wrapRoom(r, identity = null) {
  let e = emitter(),
    metrics = {rateLimited: 0, lastError: null, lastRateLimitedAt: null},
    t = i => queueMicrotask(() => e.emit("message", i, r.me)),
    n = {
      identity,
      metrics,
      secureSeats: !!identity,
      id: r.id,
      get me() {
        return r.me;
      },
      get isHost() {
        return r.isHost;
      },
      get players() {
        return r.players;
      },
      get hostId() {
        return r.hostId;
      },
      code: r.code,
      local: false,
      room: r,
      on: e.on,
      toHost(i) {
        r.isHost ? t(i) : r.send(i);
      },
      all(i) {
        r.isHost && (r.host.broadcast(i), t(i));
      },
      to(i, s) {
        i === r.me ? t(s) : r.isHost && r.host.send(i, s);
      },
      claimHost() {
        return r.claimHost();
      },
      handoff(i) {
        try {
          r.host.handoff(i);
        } catch {}
      },
      leave() {
        try {
          r.leave();
        } catch {}
      }
    };
  return r.on("message", (i, s) => e.emit("message", i, s)), r.on("join", i => e.emit("join", i)), r.on("leave", (i, s) => e.emit("leave", i, s)), r.on("host", (i, s) => e.emit("host", i, s)), r.on("host-left", i => e.emit("host-left", i)), r.on("closed", i => e.emit("closed", i)), r.on("reconnecting", () => e.emit("reconnecting")), r.on("reconnected", () => e.emit("reconnected")), r.on("error", i => {
    metrics.lastError = i?.code || i?.message || "transport_error";
    if (i?.code === "rate_limited") { metrics.rateLimited++; metrics.lastRateLimitedAt = performance.now() / 1000; }
    e.emit("error", i);
  }), n;
}
