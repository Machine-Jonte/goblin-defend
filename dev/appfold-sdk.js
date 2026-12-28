// A local stand-in for the AppFold SDK, served at /appfold-sdk.js by
// dev/serve.mjs. On AppFold the real SDK gives the game the signed-in user,
// the app's uploaded files and real-time rooms over the network; here the
// user is a made-up goblin name (or ?name=...), files come from assets/ and
// rooms live in a SharedWorker, so two tabs of one browser can play each other.
(() => {
  const params = new URLSearchParams(location.search);
  const names = ["Snag", "Grizzle", "Moss", "Krag", "Nettle", "Bogwart", "Skrit", "Fen"];
  let username = params.get("name") || sessionStorage.getItem("gd-dev-name");
  if (!username) username = names[Math.floor(Math.random() * names.length)] + Math.floor(Math.random() * 90 + 10);
  sessionStorage.setItem("gd-dev-name", username);
  // How many tabs with ?match= make up one match of AppFold Games.
  const matchSize = Number(params.get("match")) || 0;
  let match = null;
  const user = { id: "local-" + username, username, name: username };

  const worker = new SharedWorker("/appfold-rooms-worker.js", { name: "goblin-defend-rooms" });
  const port = worker.port;
  const pending = new Map();
  let nextReq = 1;
  let current = null;
  const call = (op, args = {}) => new Promise((resolve, reject) => {
    const req = nextReq++;
    pending.set(req, { resolve, reject });
    port.postMessage({ op, req, ...args });
  });
  port.onmessage = ({ data }) => {
    if (data.req) {
      const p = pending.get(data.req);
      pending.delete(data.req);
      if (data.error) p.reject(Object.assign(new Error(data.error.message), { code: data.error.code }));
      else p.resolve(data.result);
    } else if (current) {
      current._event(data);
    }
  };
  port.start();
  port.postMessage({ op: "hello", user });
  setInterval(() => port.postMessage({ op: "ping" }), 2000);
  addEventListener("pagehide", () => port.postMessage({ op: "leave", reason: matchSize ? "disconnected" : "left" }));

  function makeRoom({ me, room }) {
    const listeners = {};
    let state = room;
    let open = true;
    const r = {
      get me() { return me; },
      get id() { return state.id; },
      get code() { return state.code; },
      get hostId() { return state.hostId; },
      get isHost() { return state.hostId === me; },
      get players() { return state.players; },
      on(name, fn) {
        (listeners[name] ||= new Set()).add(fn);
        return () => listeners[name].delete(fn);
      },
      send(data) { port.postMessage({ op: "send", data }); },
      host: {
        broadcast(data) { port.postMessage({ op: "broadcast", data }); },
        send(to, data) { port.postMessage({ op: "sendTo", to, data }); },
        handoff(to) { port.postMessage({ op: "handoff", to }); },
        finish({ winners }) { port.postMessage({ op: "finish", winners }); },
      },
      claimHost() { return call("claimHost"); },
      leave() {
        if (!open) return;
        open = false;
        port.postMessage({ op: "leave" });
        if (current === r) current = null;
      },
      _event({ event, args, room }) {
        state = room;
        for (const fn of listeners[event] || []) fn(...args);
      },
    };
    current = r;
    return r;
  }

  const kv = {
    get: async (key) => JSON.parse(localStorage.getItem("gd-dev-kv." + key)),
    set: async (key, value) => localStorage.setItem("gd-dev-kv." + key, JSON.stringify(value)),
  };

  window.AppFold = {
    kv,
    ready: async () => ({ user }),
    openUrl: (url) => window.open(url, "_blank", "noopener"),
    assets: {
      read: (name) => fetch("assets/" + name).then((res) => (res.ok ? res : Promise.reject(new Error(name + ": " + res.status)))),
      // The game asks AppFold for a URL to the menu art;
      // here they are the files in _assets/.
      url: async (name) => {
        const local = { "workshop-interior": "_assets/workshop-interior.webp",
          "forest-campfire": "_assets/forest-campfire.webp" };
        if (local[name]) return local[name];
        throw new Error(name + ": not in this repo");
      },
    },
    rooms: {
      match: () => match ||= !matchSize ? Promise.resolve(null) : new Promise((resolve, reject) => {
        // Its room is there before the word that everyone is in it.
        call("match", { size: matchSize }).then((entered) => {
          const room = makeRoom(entered);
          if (entered.room.players.length === matchSize || entered.begun) resolve(room);
          else room.on("begin", () => resolve(room));
        }, reject);
      }),
      list: () => call("list"),
      create: async (opts = {}) => makeRoom(await call("create", opts)),
      join: async ({ id, code } = {}) => makeRoom(await call("join", { id, code })),
    },
  };
})();
