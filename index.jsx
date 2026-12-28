// Goblin Defend's entry: boots the SDK, loads the models and wires the menu,
// a match and the game view together.
//
// The bare imports below (grid, looks, path, snapshot, bot) bring in nothing
// this file uses. They are there so every module is evaluated in one fixed
// order, the order the game ran in when it was a single script; nothing
// depends on it today, but the list keeps it that way when imports change.
import * as models from "./src/models/models.js";
import { TOWER_KEYS, TOWERS } from "./src/rules/config.js";
import { loadAll } from "./src/models/models.js";
import "./src/rules/grid.js";
import { World } from "./src/render/world.js";
import { RenderThread } from "./src/render/thread.js";
import { ArenaOpening } from "./src/render/arena-opening.js";
import "./src/render/looks.js";
import { ArenaView } from "./src/render/arena.js";
import { renderThumbnails } from "./src/render/portraits.js";
import { Hud } from "./src/ui/hud.js";
import "./src/rules/path.js";
import { obstacleCoverageDefault } from "./src/rules/catalog.js";
import { Field } from "./src/rules/field.js";
import { Game } from "./src/input/game.js";
import "./src/net/snapshot.js";
import "./src/rules/bot.js";
import { SEAT_COLORS, Match, MAX_SEATS } from "./src/net/match.js";
import { wrapRoom, gamesRoom, soloRoom } from "./src/net/rooms.js";
import { savedGame, rememberGame, forgetGame, seatIdentity } from "./src/net/reconnect.js";
import { Sound } from "./src/sound.js";
import { Menu } from "./src/ui/menu.js";
import { loadBest } from "./src/ui/best.js";
import { LoadingScreen } from "./src/ui/loading.js";
const canvas = document.getElementById("c");
const threadedDrawing = typeof Worker !== "undefined" && !!canvas.transferControlToOffscreen;
export const world = new World(threadedDrawing ? document.createElement("canvas") : canvas, threadedDrawing);
world.displayCanvas = canvas;
if (threadedDrawing) world.renderThread = new RenderThread(canvas);
const sound = new Sound();
export let sdk = null;
let username = "You";
let match = null;
export let game = null;
let hud = null;
let menu = null;
let arenaOpening = null;
const loading = new LoadingScreen(document.getElementById("loading"));
// Which of these counts as the player's go-ahead for sound differs by browser:
// iOS wants the end of a touch, not its start.
for (const kind of ["pointerdown", "pointerup", "touchend", "click", "keydown"]) addEventListener(kind, () => sound.unlock(), {
  capture: true
});
addEventListener("click", e => {
  // Once the button has done its work, which may have a sound of its own.
  if (e.target.closest?.("button, summary, label")) setTimeout(() => sound.click());
}, {
  capture: true
});
async function boot() {
  if (window.AppFold) try {
    let n = await Promise.race([window.AppFold.ready(), new Promise((i, s) => setTimeout(() => s(new Error("timeout")), 5e3))]);
    sdk = window.AppFold, window.__goblinDefendSdk = true, username = n && n.user && (n.user.username || n.user.name) || username;
  } catch (n) {
    console.warn("AppFold not ready", n);
  }
  await Promise.all([loadAll(), sound.loadSettings(sdk?.kv), loadBest(sdk?.kv)]);
  world.dress(SEAT_COLORS[0]);
  world.lightPortalMaterials(world.scene);
  world.portalMaterialsReady = true;
  let e = renderThumbnails(world, {
      towers: TOWER_KEYS
    }),
    t = new ArenaView(world);
  if (world.renderThread) {
    // Thumbnails are complete. Keeping their unused GPU context competes with
    // the arena worker for texture and framebuffer memory on every device.
    if (world._renderer) {
      world._renderer.dispose();
      world._renderer.forceContextLoss();
    }
    world.renderThread.start(world);
  }
  game = new Game({
    world: world,
    view: t,
    hud: null,
    thumbs: e,
    sound: sound
  }), hud = new Hud(e, game.hudHandlers(), sound), game.hud = hud, hud.show(false), menu = new Menu({
    thumbs: e,
    sdk: sdk,
    sound,
    handlers: {
      create: createRoom,
      join: joinRoom,
      solo: startSolo,
      reconnect: reconnectRoom,
      savedGame,
      start: startSetUp,
      rules: rules => match && match.setRules(rules),
      addBot: () => match && match.addBot(),
      removeBot: () => match && match.removeBot(),
      cycleBot: seat => match && match.cycleBot(seat),
      again: backToLobby,
      leave: leaveMatch
    }
  }), addEventListener("resize", () => {
    world.resize(), game.relayout();
    renderedMenuVersion = -1;
  }), requestAnimationFrame(frame);
  sound.load(models.readAsset);
  await enter();
  // The camp behind the menu takes most of the start. Where it cannot be drawn, the
  // menu has its paintings.
  if (!await menu.scene.settled) await menu.paintings;
  if (!arenaOpening) loading.reveal();
}
// Through the match AppFold Games opened the game for, or the title anywhere else.
async function enter() {
  let room;
  const here = loading.waitFor("Waiting for the others to load.");
  try {
    room = await sdk?.rooms.match?.();
  } catch (error) {
    console.warn("No match", error);
    menu.notice("The match did not open", "It may have ended before it began.", enter);
    return;
  } finally {
    here();
  }
  if (!room) return menu.title();
  menu.el.classList.add("games"), hud.root.classList.add("games");
  startMatch(gamesRoom(room, seatIdentity()));
}
// The match went elsewhere before its arena was up.
function dropOpening() {
  if (arenaOpening) loading.reveal();
  arenaOpening = null;
}
function startMatch(r, coverage = obstacleCoverageDefault, rules = {}) {
  dropOpening();
  match && match.net.leave(), game.attach(null), match = new Match(r, {
    on: (e, t) => {
      if (e === "identity") {
        if (!match || match.net !== r) return;
        if (r.games) {
          if (!t.error) return;
          r.leave(), match = null, soundPhase(), game.attach(null), hud.show(false);
          return menu.notice("Cannot join", t.error);
        }
        if (t.error) {
          if (!t.moved) forgetGame(r.id);
          r.leave();
          match = null;
          soundPhase();
          game.attach(null);
          hud.show(false);
          menu.title();
          menu.error(t.error);
        } else if (t.seat !== null) rememberGame({id: r.id, token: r.identity.token});
        return;
      }
      if (e === "closed") {
        if (!r.games && t.closedReason !== "disconnected") forgetGame(r.id);
        if (match && match.net === r) onMatchState();
        return;
      }
      if (!game.match || game.match.net !== r) return;
      game.on(e, t), e === "state" && onMatchState();
    }
  }, coverage, rules), game.attach(match), game.on("state", match), game.view.root.visible = true, window.goblinDefend.match = match, onMatchState();
  if (r.local) return;
  if (r.games) return void (r.isHost || match.identify());
  if (r.isHost && r.identity) rememberGame({id: r.id, token: r.identity.token});
  else match.identify();
}
let heardMatch = null;
let heardPhase = null;
function soundPhase() {
  const phase = match && match.closedReason === null ? match.phase : null;
  sound.setMusic(phase === "count" || phase === "play" ? "match" : "menu");
  const before = heardMatch === match ? heardPhase : null;
  heardMatch = match, heardPhase = phase;
  // Joining halfway is not the start of anything.
  if (before === null || before === phase) return;
  if (phase === "count") sound.ready();
  else if (phase === "play" && before === "count") sound.begin();
  else if (phase === "end" && match.mySeat !== null) sound.end(match.winner === match.mySeat);
}
function onMatchState() {
  soundPhase();
  if (match && match.closedReason !== null) {
    dropOpening();
    game.attach(null), hud.show(false), menu.closed(match);
    return;
  }
  if (!match) return;
  if (match.phase === "lobby") {
    dropOpening();
    hud.show(false), match.net.local || (match.net.games ? menu.setup(match) : menu.lobby(match));
  } else if (match.phase === "end") {
    dropOpening();
    match.net.local || match.net.games || forgetGame(match.net.id), hud.show(true), menu.end(match);
  } else {
    hud.show(true), game.relayout();
    if (menu.el.classList.contains("on")) {
      if (!arenaOpening) {
        arenaOpening = new ArenaOpening(match, world);
        loading.cover();
      }
      menu.opening();
      const start = menu.el.querySelector("#bGo");
      if (start) start.disabled = true;
    }
  }
}
// Alone in AppFold Games, without a bot, it is the solo game.
function startSetUp() {
  if (!match) return;
  if (match.net.games && match.seats.length === 1) match.setRules({solo: true}), game.attach(match);
  match.start();
}
function startSolo() {
  startMatch(soloRoom(username), undefined, {solo: true});
  match.start();
}
async function createRoom(coverage = obstacleCoverageDefault, rules = {}) {
  try {
    const identity = seatIdentity();
    let r = await sdk.rooms.create({
      maxPlayers: MAX_SEATS,
      open: true
    });
    startMatch(wrapRoom(r, identity), coverage, rules);
  } catch (r) {
    menu.error(r.message || String(r));
  }
}
async function joinRoom(r, record = null) {
  try {
    const identity = seatIdentity(record);
    let e = await sdk.rooms.join(r);
    startMatch(wrapRoom(e, identity));
  } catch (e) {
    if (record && e.code === "room_not_found") {
      forgetGame(record.id);
      menu.title();
      menu.error("Your previous game has closed. You can host or join another game.");
      return;
    }
    menu.error(e.code === "room_not_found" ? "That game is no longer available. Choose another." : e.code === "room_full" ? "That game just filled up. Choose another." : e.code === "forbidden" ? "You cannot join that game." : "Could not join the game. Try again.");
  }
}
async function reconnectRoom() {
  const record = savedGame();
  if (record) await joinRoom({id: record.id}, record);
}
function backToLobby() {
  if (match) {
    match.net.isHost && match.backToLobby();
    match.solo && match.start();
  }
}
export function leaveMatch(keepReconnect = false) {
  dropOpening();
  if (match && !match.net.local && !keepReconnect) {
    forgetGame(match.net.id);
    match.wire({t: "Q"}, "host");
  }
  match && match.net.leave(), match = null, soundPhase(), game.attach(null), hud.show(false), menu.title();
}
let lastFrame = performance.now();
let renderedMenuVersion = -1;
let arenaDrawPending = false;
function frame(r) {
  const elapsed = Math.max(0, (r - lastFrame) / 1e3);
  if (!document.hidden && match && !menu.el.classList.contains("on")) world.observeFrame(elapsed * 1000, r);
  lastFrame = r, !document.hidden && match && game.frame(elapsed);
  if (renderedMenuVersion !== (menu && menu.menuVersion)) world.needsRender = true;
  if (!document.hidden && (arenaOpening || !menu || !menu.el.classList.contains("on"))) {
    if (!arenaDrawPending) {
      arenaDrawPending = true;
      const draw = () => {
        arenaDrawPending = false;
        if (document.hidden || !arenaOpening && menu && menu.el.classList.contains("on")) return;
        let drawn;
        try {
          drawn = world.render(() => game && game.visualFrame());
        } catch (error) {
          if (arenaOpening) loading.fail(error);
          throw error;
        }
        if (arenaOpening && arenaOpening.match === match && loading.covered && arenaOpening.completed(world, drawn)) {
          arenaOpening = null;
          menu.hide();
          game.relayout();
          loading.reveal();
        }
        if (drawn) renderedMenuVersion = menu ? menu.menuVersion : -1;
      };
      if (window.scheduler && scheduler.postTask) scheduler.postTask(draw, {
        priority: world.lastFrame ? "background" : "user-visible"
      });else setTimeout(draw, 0);
    }
  }
  requestAnimationFrame(frame);
}
document.addEventListener("visibilitychange", () => {
  lastFrame = performance.now();
  sound.setHidden(document.hidden);
  match && match.pause(document.hidden);
  document.hidden && match && match.handOff();
});
// Room simulation must also progress when the browser delays animation frames
// behind GPU compositing, and while an original host is reloading.
const tick = () => {
  if (match && !match.closedReason) match.tick();
};
setInterval(tick, 1000 / 30);
// A hidden page's own timers slow to one a second, a worker's keep time. On
// AppFold Games the host stays the host, and the others play on meanwhile.
try {
  const beat = new Worker(URL.createObjectURL(new Blob(["setInterval(() => postMessage(0), 1000 / 30)"], {type: "text/javascript"})));
  beat.onmessage = () => document.hidden && tick();
} catch {}
window.goblinDefend = {
  Field: Field,
  towerTypes: TOWERS,
  towerKeys: TOWER_KEYS,
  world: world,
  M: models,
  get game() {
    return game;
  },
  get hud() {
    return hud;
  },
  get menuScene() {
    return menu?.scene;
  }
};
boot().catch(r => {
  console.error(r);
  loading.fail(r);
});
