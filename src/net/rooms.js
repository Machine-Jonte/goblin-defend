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
function soloRoom(r) {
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
export function wrapRoom(r) {
  let e = emitter(),
    t = i => queueMicrotask(() => e.emit("message", i, r.me)),
    n = {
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
  return r.on("message", (i, s) => e.emit("message", i, s)), r.on("join", i => e.emit("join", i)), r.on("leave", (i, s) => e.emit("leave", i, s)), r.on("host", (i, s) => e.emit("host", i, s)), r.on("host-left", i => e.emit("host-left", i)), r.on("closed", i => e.emit("closed", i)), r.on("reconnecting", () => e.emit("reconnecting")), r.on("reconnected", () => e.emit("reconnected")), r.on("error", i => e.emit("error", i)), n;
}