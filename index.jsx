// Goblin Defend's entry: boots the SDK, loads the models and wires the menu,
// a match and the game view together.
//
// The bare imports below (grid, looks, path, snapshot, bot) bring in nothing
// this file uses. They are there so every module is evaluated in one fixed
// order, the order the game ran in when it was a single script; nothing
// depends on it today, but the list keeps it that way when imports change.
import * as models from "./src/models/models.js";
import { TOWER_KEYS, UNIT_KEYS, TOWERS } from "./src/rules/config.js";
import { loadAll } from "./src/models/models.js";
import "./src/rules/grid.js";
import { World } from "./src/render/world.js";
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
import { wrapRoom } from "./src/net/rooms.js";
import { Sound } from "./src/sound.js";
import { Menu } from "./src/ui/menu.js";
import { homepageDemo } from "./src/ui/demo.js";
const canvas = document.getElementById("c");
export const world = new World(canvas);
const sound = new Sound();
export let sdk = null;
let username = "You";
let match = null;
export let game = null;
let hud = null;
let menu = null;
addEventListener("pointerdown", () => sound.unlock(), {
  capture: true
});
addEventListener("keydown", () => sound.unlock(), {
  capture: true
});
async function boot() {
  let r = document.getElementById("loadbar");
  if (window.AppFold) try {
    let n = await Promise.race([window.AppFold.ready(), new Promise((i, s) => setTimeout(() => s(new Error("timeout")), 5e3))]);
    sdk = window.AppFold, window.__goblinDefendSdk = true, username = n && n.user && (n.user.username || n.user.name) || username;
  } catch (n) {
    console.warn("AppFold not ready", n);
  }
  await loadAll((n, i) => {
    r.style.width = n / i * 100 + "%";
  }), world.dress(SEAT_COLORS[0]);
  world.lightPortalMaterials(world.scene);
  world.portalMaterialsReady = true;
  await world.renderer.compileAsync(world.scene, world.camera);
  let e = renderThumbnails(world, {
      towers: TOWER_KEYS,
      units: UNIT_KEYS,
      portraits: SEAT_COLORS.map(n => [n, n])
    }),
    t = new ArenaView(world);
  t.setObstacles([0]);
  const warmCreeps = UNIT_KEYS.map(key => t.spawnCreep({
    key,
    x: 5.5,
    y: 7.5
  }));
  t.syncTowers(TOWER_KEYS.flatMap((type, index) => [0, 1].map(copy => ({
    type,
    c: (index * 2 + copy) % 11,
    r: 2 + Math.floor((index * 2 + copy) / 11),
    lvl: 0
  }))));
  const warmTowers = [...t.towers.values()];
  for (const tower of warmTowers) t.towerEffect(tower);
  world.lightPortalMaterials(world.scene);
  await world.renderer.compileAsync(world.scene, world.camera);
  world.renderer.shadowMap.needsUpdate = true;
  world.renderCachedScene();
  const gl = world.renderer.getContext(),
    warmFence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  if (warmFence) {
    await new Promise(resolve => {
      const poll = () => {
        if (!gl.isContextLost() && gl.clientWaitSync(warmFence, 0, 0) === gl.TIMEOUT_EXPIRED) {
          setTimeout(poll, 16);
        } else {
          gl.deleteSync(warmFence);
          resolve();
        }
      };
      poll();
    });
  }
  for (const visual of warmCreeps) t.release(visual);
  for (const tower of warmTowers) t.root.remove(tower.obj);
  t.clear();
  game = new Game({
    world: world,
    view: t,
    hud: null,
    thumbs: e,
    sound: sound
  }), hud = new Hud(e, game.hudHandlers()), game.hud = hud, hud.show(false), menu = new Menu({
    thumbs: e,
    sdk: sdk,
    handlers: {
      create: createRoom,
      join: joinRoom,
      start: () => match && match.start(),
      addBot: () => match && match.addBot(),
      removeBot: () => match && match.removeBot(),
      again: backToLobby,
      leave: leaveMatch
    }
  }), document.getElementById("loading").remove(), addEventListener("resize", () => {
    world.resize(), game.relayout();
    if (homepageDemo && homepageDemo.active) {
      world.renderer.setPixelRatio(world.pixelRatio());
      homepageDemo.pan();
    }
    renderedMenuVersion = -1;
  }), requestAnimationFrame(frame), menu.title();
}
function startMatch(r, coverage = obstacleCoverageDefault) {
  homepageDemo && homepageDemo.setActive(false);
  match && match.net.leave(), game.attach(null), match = new Match(r, {
    on: (e, t) => {
      if (e === "closed") {
        if (match && match.net === r) onMatchState();
        return;
      }
      game.on(e, t), e === "state" && onMatchState();
    }
  }, coverage), game.attach(match), game.view.root.visible = true, window.goblinDefend.match = match, onMatchState();
}
function onMatchState() {
  if (match && match.closedReason !== null) {
    game.attach(null), hud.show(false), menu.closed(match);
    return;
  }
  match && (match.phase === "lobby" ? (hud.show(false), match.net.local || menu.lobby(match)) : match.phase === "end" ? (hud.show(true), menu.end(match)) : (hud.show(true), menu.hide(), game.relayout()));
}
async function createRoom(coverage = obstacleCoverageDefault) {
  try {
    let r = await sdk.rooms.create({
      maxPlayers: MAX_SEATS,
      open: true
    });
    startMatch(wrapRoom(r), coverage);
  } catch (r) {
    menu.error(r.message || String(r));
  }
}
async function joinRoom(r) {
  try {
    let e = await sdk.rooms.join(r);
    startMatch(wrapRoom(e));
  } catch (e) {
    menu.error(e.code === "room_not_found" ? "That game is no longer available. Choose another." : e.code === "room_full" ? "That game just filled up. Choose another." : e.code === "forbidden" ? "You cannot join that game." : "Could not join the game. Try again.");
  }
}
function backToLobby() {
  if (match) {
    match.net.isHost && match.backToLobby();
  }
}
export function leaveMatch() {
  match && match.net.leave(), match = null, game.attach(null), hud.show(false), menu.title();
}
let lastFrame = performance.now();
let renderedMenuVersion = -1;
let arenaDrawPending = false;
function frame(r) {
  const elapsed = Math.max(0, (r - lastFrame) / 1e3);
  let e = Math.min(0.1, elapsed);
  lastFrame = r, !document.hidden && match && game.frame(e);
  const demoFrame = homepageDemo && homepageDemo.frame(elapsed);
  if (demoFrame || renderedMenuVersion !== (menu && menu.menuVersion)) world.needsRender = true;
  if (!document.hidden && (!menu || !menu.el.classList.contains("on"))) {
    if (!arenaDrawPending) {
      arenaDrawPending = true;
      const draw = () => {
        arenaDrawPending = false;
        if (document.hidden || menu && menu.el.classList.contains("on")) return;
        if (world.render(() => game && game.visualFrame())) renderedMenuVersion = menu ? menu.menuVersion : -1;
      };
      if (window.scheduler && scheduler.postTask) scheduler.postTask(draw, {
        priority: "user-visible"
      });else setTimeout(draw, 0);
    }
  }
  requestAnimationFrame(frame);
}
document.addEventListener("visibilitychange", () => {
  lastFrame = performance.now();
  document.hidden && match && match.handOff();
});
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
  }
};
boot().catch(r => {
  console.error(r);
  let e = document.getElementById("loading");
  e && (e.querySelector(".msg").textContent = "Could not load: " + (r.message || r));
});
export function forceMenuRender() {
  renderedMenuVersion = -1;
}