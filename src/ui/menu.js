// The main menu: solo, create and join rooms, the lobby and seat picking.
import { playerPortrait } from "../render/face-thread.js";
import { escapeHtml } from "./hud.js";
import { MAX_SEATS } from "../net/match.js";
import { bestRounds, keepBest } from "./best.js";
import { checkpointsDefault, checkpointsMax, obstacleCoverageDefault, obstacleCoverageMax, safeObstacleCoverage } from "../rules/catalog.js";
import { BOT_LEVEL_NAMES, botLevel } from "../rules/bot.js";
import { THEME_CSS } from "./theme.js";
import { SOUND_CSS, soundSettings, bindSoundSettings } from "./sound-settings.js";
import { MenuScene } from "../render/camp-thread.js";
import { world } from "../../index.jsx";
const MENU_CSS = `${SOUND_CSS}
#menu { position:fixed; inset:0; display:none; align-items:center; justify-content:center; padding: calc(env(safe-area-inset-top,0px) + 34px) 14px calc(env(safe-area-inset-bottom,0px) + 14px);
  background:#101913; font-family:var(--plain); color:var(--cream); z-index:5; isolation:isolate; contain:layout paint; transform:translateZ(0); }
#menu.on { display:flex; }
#menu .txt { font-weight:900; text-shadow:0 2px 0 #0008, 0 0 2px #000a; }
#menu .paper .txt, #menu .paper.txt { text-shadow:none; }
/* The panel: a frame of planks, its title nailed over the top, vines round it. */
#menu .box { position:relative; display:flex; flex-direction:column; width:100%; max-width:400px; max-height:100%; box-sizing:border-box; filter:drop-shadow(0 10px 14px #0007); }
#menu .box-in { flex:1; min-height:0; overflow:auto; overscroll-behavior:contain; padding:24px 14px 10px; scrollbar-width:thin; scrollbar-color:#8b5d52 transparent; }
#menu .box-title { position:absolute; z-index:1; top:-38px; left:12px; right:12px; min-height:52px; box-sizing:border-box; display:flex; align-items:center; justify-content:center; font-size:27px; }
#menu .box-title.painted { font-size:31px; }
#menu .box > .cross { position:absolute; z-index:2; top:-32px; right:20px; }
#menu .box > .vine.top { top:-38px; left:-24px; width:80px; height:59px; z-index:2; }
#menu .box > .vine.side { right:-19px; bottom:-12px; }
#menu .box > .vine.top.right { left:auto; right:-24px; transform:scaleX(-1); }
#menu .box > .potion { left:-10px; top:104px; z-index:3; --drop:64px; animation:potion-sway 4.6s ease-in-out infinite alternate; transform-origin:50% -60px; }
@keyframes potion-sway { from { transform:rotate(-3deg); } to { transform:rotate(3deg); } }
#menu .sub { text-align:center; font-size:13px; line-height:1.45; color:#ecd5b4; margin-bottom:12px; overflow-wrap:anywhere; }
#menu .btn { display:block; width:100%; margin:8px 0; min-height:54px; padding:4px 12px 6px; font-size:21px; line-height:1.1; }
#menu .btn.g { min-height:48px; font-size:18px; }
#menu .btn small { display:block; font-family:var(--plain); font-size:12px; font-weight:700; opacity:.85; }
#menu .score { display:flex; align-items:baseline; justify-content:center; gap:9px; margin:2px 0 12px; padding:10px 12px 12px; font-size:18px; }
#menu .score b { font-family:var(--title); font-weight:400; font-size:54px; line-height:1; }
#menu .row { display:flex; gap:8px; align-items:center; }
#menu .row .btn { flex:1; min-width:0; width:auto; }
#menu .rules { margin:0 0 12px; padding:6px 8px 4px; }
#menu .coverage-heading { display:flex; align-items:center; justify-content:space-between; gap:12px; font-size:16px; }
#menu .coverage-heading label { min-width:0; }
#menu .coverage-heading output { flex:none; font-family:var(--title); font-weight:400; font-size:23px; font-variant-numeric:tabular-nums; }
#menu .coverage-bounds { display:flex; justify-content:space-between; font-size:12px; margin-bottom:8px; }
#menu .choice { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:4px 8px; margin:0 0 4px; font-size:16px; }
#menu .switch > button { min-height:36px; }
#menu .switch.numbers > button { min-width:34px; font-size:17px; }
#menu .err { color:#ff9c8c; text-align:center; font-size:13px; min-height:16px; overflow-wrap:anywhere; }
#menu .err:empty { min-height:0; }
#menu .seat { display:flex; flex-direction:row; align-items:center; gap:9px; padding:0 4px; margin:5px 0; }
#menu .seat .pf { flex:none; width:40px; height:40px; box-sizing:border-box; border-radius:7px; border:3px solid var(--ink); background:var(--c); }
#menu .seat .n { flex:1; min-width:0; overflow-wrap:anywhere; font-size:16px; }
#menu .seat .lvl { flex:0 0 auto; min-width:88px; min-height:40px; padding:0 4px 2px; font-size:15px; }
#menu .seat .k { flex:0 0 auto; max-width:90px; text-align:right; overflow-wrap:anywhere; font-size:12px; color:#6b3f38; }
#menu .seat:has(.place) { display:grid; grid-template-columns:22px 40px minmax(0,1fr); column-gap:8px; row-gap:2px; }
#menu .seat:has(.place) .place, #menu .seat:has(.place) .pf { grid-row:1 / 3; }
#menu .seat:has(.place) .n, #menu .seat:has(.place) .k { grid-column:3; }
#menu .seat:has(.place) .k { max-width:none; text-align:left; }
#menu .place { flex:none; width:22px; font-family:var(--title); font-size:24px; text-align:center; color:#a72a36; }
/* The games to join stand on a shelf of their own. */
#menu .games-heading { display:flex; align-items:center; gap:10px; margin:14px 0 8px; font-family:var(--title); font-weight:400 !important; font-size:19px; line-height:20px; color:var(--cream); }
#menu .games-heading::before, #menu .games-heading::after { content:""; flex:1; height:10px; background:var(--rope) left center / 24px 10px repeat-x; border-radius:5px; }
#menu .games { display:grid; gap:6px; }
#menu .game { display:flex; align-items:center; gap:10px; width:100%; min-height:52px; box-sizing:border-box; padding:2px 6px; text-align:left; font:inherit; background:none; cursor:pointer; transition:transform .08s, filter .08s; }
#menu .game:active:not([disabled]) { transform:translateY(2px); }
#menu .game:hover:not([disabled]) { filter:brightness(1.07); }
#menu .game:focus-visible { outline:3px solid var(--gold); outline-offset:1px; }
#menu .game[disabled] { cursor:default; opacity:.65; }
#menu .game-name { flex:1; min-width:0; overflow-wrap:anywhere; font-size:15px; }
#menu .game-status { flex:none; text-align:right; font-size:12px; line-height:1.4; color:#6b3f38; }
#menu .games-note { display:flex; align-items:center; justify-content:center; min-height:48px; box-sizing:border-box; margin:0; padding:2px 8px; text-align:center; font-size:14px; line-height:1.4; }
#menu-sound { position:absolute; z-index:4; top:calc(env(safe-area-inset-top,0px) + 14px); right:max(14px,calc(var(--appfold-menu-inset-right,0px) + 8px)); }
#menu-sound summary { display:grid; place-items:center; width:52px; height:48px; box-sizing:border-box; margin-left:auto; padding:0; list-style:none; }
#menu-sound summary::-webkit-details-marker { display:none; }
#menu-sound svg { width:28px; height:28px; fill:var(--cream); stroke:var(--cream); stroke-width:2; stroke-linecap:round; stroke-linejoin:round; }
#menu-sound svg .on, #menu-sound svg .off { fill:none; }
#menu-sound:has(.sound-on input:checked) svg .off, #menu-sound:not(:has(.sound-on input:checked)) svg .on { display:none; }
#menu-sound .sound-settings { position:absolute; top:52px; right:0; width:250px; box-sizing:border-box; margin:0; }
#menu > .menu-scenery { position:absolute; inset:0; z-index:-1; overflow:hidden; pointer-events:none; }
#menu.over-battle { background:none; transition:background .6s; }
#menu.over-battle .scene-sky { opacity:.55; }
#menu .scene-paint { position:absolute; background-size:100% 100%; }
/* The camp's colours, blurred: what shows in the second before it is drawn. */
#menu .scene-sky { position:absolute; inset:0; background:radial-gradient(ellipse 60% 22% at 50% 42%,#e8803a,#8a4a3a66 55%,transparent),linear-gradient(#1b2a5e,#4a4470 22%,#5a3f3a 45%,#24332e 70%,#1a2a2a); }
#menu[data-hour="feast"] .scene-sky { background:radial-gradient(ellipse 60% 30% at 60% 45%,#e8862e,transparent),linear-gradient(#16245a,#4a4a6e 30%,#3a3a34 55%,#2c2a20); }
#menu[data-hour="ash"] .scene-sky { background:radial-gradient(ellipse 40% 18% at 50% 60%,#8a3a1e,transparent),linear-gradient(#0b1020,#2a2a38 40%,#23262c 65%,#17181a); }
#menu[data-hour="cold"] .scene-sky { background:linear-gradient(#1c3a4c,#24484e 40%,#1c4236); }
#menu .menu-3d { position:absolute; inset:0; width:100%; height:100%; opacity:0; transition:opacity .7s; }
#menu .menu-3d.on { opacity:1; }
#menu .scene-paint { display:none; }
#menu.painted .scene-paint { display:block; }
#menu .scene-shade { position:absolute; inset:0; background:linear-gradient(90deg,#080d0bd9,transparent 70%),linear-gradient(0deg,#080d0b99,transparent 45%); }
#menu .firelight { position:absolute; width:18%; height:28%; left:59%; top:37%; border-radius:50%; background:radial-gradient(ellipse,#ffb13270,#ff6b1625 45%,transparent 70%); mix-blend-mode:screen; animation:forge-breathe 2.7s ease-in-out infinite alternate; }
#menu.camp-scene .firelight { left:63%; top:57%; }
#menu .ember { position:absolute; left:68%; top:54%; width:4px; height:4px; border-radius:50%; background:#ffcf67; animation:ember-rise 3s linear infinite; animation-delay:var(--delay); }
#menu.camp-scene .ember { left:72%; top:72%; }
#menu .gear { position:absolute; left:81%; top:9%; width:64px; height:64px; border:7px dashed #9b7546; border-radius:50%; box-shadow:inset 0 0 0 3px #211a13; animation:gear-turn 35s linear infinite; }
#menu .gear::after { content:""; position:absolute; inset:21px; background:#bc9360; border-radius:50%; }
#menu.camp-scene .gear { display:none; }
@keyframes forge-breathe { from { opacity:.45; transform:scale(.9); } to { opacity:.9; transform:scale(1.06); } }
@keyframes ember-rise { 0% { opacity:0; transform:translate(0,0); } 15% { opacity:.9; } 100% { opacity:0; transform:translate(var(--drift),-80px); } }
@keyframes gear-turn { to { transform:rotate(360deg); } }
#menu:not(.painted) .scene-shade { background:linear-gradient(0deg,#080d0bb0,transparent 40%); }
@media (min-width:768px) { #menu:not(.painted) .scene-shade { background:linear-gradient(90deg,#080d0bb0,transparent 48%); } }
@media (max-width:767px) {
  #menu { align-items:flex-end; }
  #menu.demo-home > .box { max-height:50vh; }
  #menu:not(.demo-home) > .box { max-height:68vh; }
  #menu:is([data-mode="lobby"],[data-mode="setup"]) > .box { max-height:76vh; }
  #menu:is([data-mode="lobby"],[data-mode="setup"]) .sub { margin-bottom:8px; font-size:12px; }
  #menu:is([data-mode="lobby"],[data-mode="setup"]) .seat { margin:3px 0; }
  #menu:is([data-mode="lobby"],[data-mode="setup"]) .seat .pf { width:36px; height:36px; }
}
/* AppFold Games lays its way back to the lobby over the bottom of the last screen. */
#menu[data-mode="setup"] #bGo { position:sticky; bottom:0; z-index:2; }
#menu.games:is([data-mode="end"],[data-mode="closed"]) { padding-bottom:calc(env(safe-area-inset-bottom,0px) + 96px); }
@media (min-width:768px) {
  #menu { justify-content:flex-start; padding-left:5%; }
}
@media (prefers-reduced-motion:reduce) {
  #menu .firelight, #menu .ember, #menu .gear, #menu .potion { animation:none; }
}
`;
const hexColor = r => "#" + r.toString(16).padStart(6, "0");
const gamesNote = text => `<p class="games-note paper txt" role="status">${text}</p>`;
const notPlayable = "Open in AppFold to play with friends.";
const clock = r => (r = Math.max(0, Math.floor(r)), `${Math.floor(r / 60)}:${String(r % 60).padStart(2, "0")}`);
export const Menu = class {
  constructor({
    thumbs: e,
    sdk: t,
    sound,
    handlers: n
  }) {
    this.thumbs = e, this.sdk = t, this.h = n;
    let i = document.createElement("style");
    i.textContent = THEME_CSS + MENU_CSS, document.head.appendChild(i), this.el = document.createElement("div"), this.el.id = "menu", document.body.appendChild(this.el), this.pollT = null;
    this.sceneryUrls = {};
    this.scenery = document.createElement("div");
    this.scenery.className = "menu-scenery";
    this.scenery.setAttribute("aria-hidden", "true");
    this.scenery.innerHTML = `<div class="scene-sky"></div><div class="scene-paint"><div class="firelight"></div>${Array.from({
      length: 6
    }, (_, i) => `<i class="ember" style="--delay:-${i * .53}s;--drift:${(i - 3) * 9}px"></i>`).join("")}</div><div class="scene-3d"></div><div class="scene-shade"></div>`;
    // Before the scenery, so it stays, open or not, from one menu to the next.
    this.el.insertAdjacentHTML("beforeend", `<details id="menu-sound"><summary class="slab" aria-label="Sound"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9z"/><path class="on" d="M15 9a4 4 0 0 1 0 6M17.5 6.5a8 8 0 0 1 0 11"/><path class="off" d="M15.5 9.5l5 5M20.5 9.5l-5 5"/></svg></summary>${soundSettings("menu-sound")}</details>`);
    const soundMenu = this.el.lastChild;
    bindSoundSettings(soundMenu, sound);
    addEventListener("pointerdown", e => {
      if (!soundMenu.contains(e.target)) soundMenu.open = false;
    });
    this.el.append(this.scenery);
    this.scene = new MenuScene(this.scenery.querySelector(".scene-3d"), {
      drawn: () => {
        this.el.classList.remove("painted");
        this.sceneReady();
      },
      failed: () => this.paint()
    });
    this.boxWatch = globalThis.ResizeObserver && new ResizeObserver(() => this.frameScene());
    addEventListener("resize", () => {
      this.layoutScenery();
      this.frameScene(true);
    });
  }
  // Without WebGL in a worker, or until a lost scene is back, the menus keep the
  // two paintings they had.
  paint() {
    this.el.classList.add("painted");
    this.sceneReady();
    if (this.painted) return;
    this.painted = true;
    this.paintings = Promise.all(["workshop-interior", "forest-campfire"].map(name =>
      this.sdk && this.sdk.assets.url(name, {
        size: "original"
      }).then(async url => {
        const image = new Image();
        image.src = url;
        await image.decode();
        this.sceneryUrls[name] = url;
        this.layoutScenery();
      }).catch(() => {})));
  }
  sceneReady() {
    if (!this.mode) return;
    this.el.classList.remove("over-battle");
    (world.displayCanvas || world.renderSurface).style.visibility = "hidden";
  }
  // The part of the screen the menu leaves free, from -1 to 1 each way.
  freeSpace() {
    const box = this.el.querySelector(".box")?.getBoundingClientRect(),
      w = innerWidth,
      h = innerHeight;
    if (!box) return [-1, -1, 1, 1];
    if (w >= 768) return [Math.min(.35, box.right / w * 2 - .96), -.92, .97, .92];
    const top = 1 - 26 / h * 2;
    return [-1, Math.min(top - .5, 1 - box.top / h * 2 + .02), 1, top];
  }
  frameScene(resized) {
    if (!this.mode) return;
    const free = this.freeSpace();
    if (resized !== true && this.framed && free.every((v, i) => Math.abs(v - this.framed[i]) < .02)) return;
    this.framed = free;
    this.scene.resize(free);
  }
  // The match is loading behind the loading screen: every frame is its own now.
  opening() {
    this.scene.rest(true);
  }
  layoutScenery() {
    const paint = this.el.querySelector(".scene-paint");
    if (!paint) return;
    const camp = this.mode !== "title",
      w = innerWidth,
      h = innerHeight;
    const iw = Math.max(w, h * 1.5),
      ih = iw / 1.5;
    paint.style.width = iw + "px";
    paint.style.height = ih + "px";
    paint.style.left = Math.round((w - iw) * .7) + "px";
    paint.style.top = Math.round(w < 768 ? h * (camp ? .32 : .38) - ih * (camp ? .72 : .54) : (h - ih) * .5) + "px";
    const url = this.sceneryUrls[camp ? "forest-campfire" : "workshop-interior"];
    if (url) paint.style.backgroundImage = `url("${url}")`;
  }
  // close: the id of the wooden cross on the title, where a screen has a way back.
  show(title, e, { close, painted, ...scene } = {}) {
    // The last sight of the battle stays, dimmed, until the next scene is drawn.
    const overBattle = this.mode === "end" && !this.scene.drawn && !this.scene.broken;
    this.el.classList.toggle("over-battle", overBattle);
    if (!overBattle) (world.displayCanvas || world.renderSurface).style.visibility = "hidden";
    this.el.dataset.hour = this.mode === "end" ? scene.won ? "feast" : "ash" : this.mode === "closed" ? "cold" : "dusk";
    this.el.dataset.mode = this.mode;
    this.el.classList.toggle("demo-home", this.mode === "title");
    this.el.classList.toggle("camp-scene", this.mode !== "title");
    clearTimeout(this.pollT), this.menuVersion = (this.menuVersion || 0) + 1;
    while (this.el.lastChild !== this.scenery) this.el.lastChild.remove();
    this.el.insertAdjacentHTML("beforeend", `<div class="box wood-frame"><h1 class="box-title sign${painted ? " painted" : ""}">${title}</h1>${close ? `<button class="cross" id="${close}" aria-label="Back"></button>` : '<i class="vine top right"></i>'}<i class="vine top"></i><i class="vine side"></i><i class="potion ${this.mode === "title" ? "lime" : ["lobby", "setup"].includes(this.mode) ? "blue" : this.mode === "end" ? "amber" : "rosy"}"></i><div class="box-in">${e}</div></div>`);
    this.layoutScenery();
    this.el.classList.add("on");
    this.boxWatch?.disconnect();
    this.boxWatch?.observe(this.el.querySelector(".box"));
    this.framed = this.freeSpace();
    this.scene.show({
      mode: this.mode === "setup" ? "lobby" : this.mode,
      free: this.framed,
      ...scene
    });
    return (n, i) => {
      let s = this.el.querySelector("#" + n);
      s && (s.onclick = i);
    };
  }
  hide() {
    (world.displayCanvas || world.renderSurface).style.visibility = "visible";
    world.needsRender = true;
    this.el.classList.remove("demo-home");
    clearTimeout(this.pollT), this.menuVersion = (this.menuVersion || 0) + 1, this.el.classList.remove("on"), this.mode = null, this.boxWatch?.disconnect(), this.scene.stop();
  }
  error(e) {
    let t = this.el.querySelector(".err");
    t && (t.textContent = e);
  }
  title() {
    this.mode = "title";
    let e = !!this.sdk,
      saved = e && this.h.savedGame?.(),
      best = bestRounds(),
      t = this.show("Goblin Defend", `
      ${saved ? '<button class="btn slab slimy" id="bReconnect">Reconnect to your game</button>' : ""}
      <button class="btn slab ${saved ? "g" : "slimy"}" id="bCr" ${e ? "" : "disabled"}>Host a game</button>
      <button class="btn slab g solo" id="bSolo">Play solo<small>${best ? `Best: ${best} round${best === 1 ? "" : "s"}` : "Hold out against wave after wave"}</small></button>
      <h2 class="games-heading">Hosted games</h2>
      <div class="games" aria-label="Hosted games">${gamesNote(e ? "Finding games..." : notPlayable)}</div>
      <div class="err txt" role="status"></div>`, { painted: true });
    t("bCr", () => this.create()), t("bSolo", () => this.h.solo()), e && this.poll();
    if (this.el.querySelector("#bReconnect")) t("bReconnect", async () => {
      const button = this.el.querySelector("#bReconnect");
      button.disabled = true;
      button.textContent = "Reconnecting...";
      await this.h.reconnect();
      if (button.isConnected) {
        button.disabled = false;
        button.textContent = "Reconnect to your game";
      }
    });
  }
  create() {
    this.mode = "create";
    const rules = {coverage: obstacleCoverageDefault, checkpointCount: checkpointsDefault, rockRemoval: false};
    const bind = this.show("New game", `
      ${this.rulesHtml(rules)}
      <div class="sub txt">Creatures visit every checkpoint, in order.<br>Every player gets the same map.</div>
      <button class="btn slab slimy" id="bCreateGame">Host game</button>
      <div class="err txt"></div>`, { close: "bBack" });
    this.bindRules(rules);
    bind("bCreateGame", async () => {
      const button = this.el.querySelector("#bCreateGame");
      button.disabled = true;
      await this.h.create(rules.coverage, rules);
      button.disabled = false;
    });
    bind("bBack", () => this.title());
  }
  rulesHtml({coverage, checkpointCount, rockRemoval}) {
    return `<div class="rules paper"><div class="coverage">
        <div class="coverage-heading txt"><label for="obstacleCoverage">Obstacle coverage</label><output id="coverageValue" for="obstacleCoverage">${coverage}%</output></div>
        <input id="obstacleCoverage" class="rope" type="range" min="0" max="${obstacleCoverageMax}" step="1" value="${coverage}" aria-describedby="coverageBounds">
        <div class="coverage-bounds txt" id="coverageBounds"><span>0% · No rocks</span><span>${obstacleCoverageMax}% · More rocks</span></div>
      </div>
      <div class="choice txt" role="group" aria-label="Checkpoints"><span>Checkpoints</span><div class="switch numbers" data-choice="checkpointCount">${Array.from({length: checkpointsMax + 1}, (_, n) => `<button type="button" value="${n}" class="${n === checkpointCount ? "lit" : ""}" aria-pressed="${n === checkpointCount}">${n}</button>`).join("")}</div></div>
      <div class="choice txt" role="group" aria-label="Rock removal"><span>Rock removal</span><div class="switch" data-choice="rockRemoval"><button type="button" value="1" class="${rockRemoval ? "lit" : ""}" aria-pressed="${rockRemoval}">On</button><button type="button" value="0" class="${rockRemoval ? "" : "lit off"}" aria-pressed="${!rockRemoval}">Off</button></div></div></div>`;
  }
  // Keeps `rules` as the controls show it, and tells of every choice made.
  bindRules(rules, changed) {
    const slider = this.el.querySelector("#obstacleCoverage");
    slider.oninput = () => {
      const coverage = rules.coverage = safeObstacleCoverage(Number(slider.value));
      this.scene.tell({
        coverage
      });
      this.el.querySelector("#coverageValue").textContent = coverage + "%";
      slider.setAttribute("aria-valuetext", coverage + " percent");
    };
    slider.oninput();
    slider.onchange = () => changed?.();
    this.scene.tell({ checkpointCount: rules.checkpointCount });
    for (const group of this.el.querySelectorAll("[data-choice]")) for (const button of group.children) button.onclick = () => {
      for (const other of group.children) {
        other.setAttribute("aria-pressed", String(other === button));
        other.className = other !== button ? "" : other.textContent === "Off" ? "lit off" : "lit";
      }
      rules[group.dataset.choice] = group.dataset.choice === "rockRemoval" ? button.value === "1" : Number(button.value);
      this.scene.tell({ checkpointCount: rules.checkpointCount });
      changed?.();
    };
  }
  async poll() {
    if (this.mode !== "title") return;
    const version = this.menuVersion;
    clearTimeout(this.pollT);
    try {
      const games = await this.sdk.rooms.list();
      if (this.mode !== "title" || this.menuVersion !== version) return;
      const container = this.el.querySelector(".games");
      if (!this.joining) {
        const html = games.length ? games.map((game, index) => {
          const host = typeof game.host === "string" ? game.host : game.host && (game.host.username || game.host.name);
          const name = host ? `${host}'s game` : `Hosted game ${index + 1}`;
          const full = game.players >= game.maxPlayers;
          return `<button class="game paper txt" data-game-id="${escapeHtml(game.id)}" ${full ? "disabled" : ""}><span class="game-name">${escapeHtml(name)}</span><span class="game-status">${Number(game.players)}/${Number(game.maxPlayers)} players<br>${full ? "Full" : "Join"}</span></button>`;
        }).join("") : gamesNote("No games hosted right now.");
        if (this.showGames(html)) {
          for (const button of container.querySelectorAll("[data-game-id]")) button.onclick = () => this.joinGame(button);
        }
      }
    } catch (error) {
      if (this.mode === "title" && this.menuVersion === version && !this.joining) {
        // AppFold's live view in a chat only draws the app: it has no rooms, however often it is asked.
        if (error?.code === "preview_only") {
          this.showGames(gamesNote(notPlayable));
          this.el.querySelector("#bCr").disabled = true;
          return;
        }
        this.showGames(gamesNote("Could not load games. Retrying..."));
      }
    }
    if (this.mode === "title" && this.menuVersion === version) this.pollT = setTimeout(() => this.poll(), 4e3);
  }
  // Whether that was a change: a list that stays the same keeps its buttons.
  showGames(html) {
    const container = this.el.querySelector(".games");
    if (container._gamesHtml === html) return false;
    container.innerHTML = html;
    container._gamesHtml = html;
    return true;
  }
  async joinGame(button) {
    if (this.joining) return;
    const version = this.menuVersion;
    this.joining = true;
    this.error("");
    for (const row of this.el.querySelectorAll(".game")) row.disabled = true;
    button.querySelector(".game-status").textContent = "Joining...";
    try {
      await this.h.join({
        id: button.dataset.gameId
      });
    } finally {
      this.joining = false;
      if (this.mode === "title" && this.menuVersion === version) {
        this.el.querySelector(".games")._gamesHtml = null;
        this.poll();
      }
    }
  }
  seatRows(match) {
    const host = match.net.isHost;
    return match.seats.map(a => `<div class="seat paper" style="--c:${hexColor(a.color)}">${playerPortrait(a.seat)}<div class="n txt">${escapeHtml(a.name)}${a.pid === match.net.me && !a.bot ? " (you)" : ""}</div>${a.bot && host ? `<button class="lvl slab" data-bot="${a.seat}" aria-label="Bot difficulty: ${BOT_LEVEL_NAMES[botLevel(a.level)]}. Tap to change.">${BOT_LEVEL_NAMES[botLevel(a.level)]}</button>` : `<div class="k txt">${a.bot ? "bot " + BOT_LEVEL_NAMES[botLevel(a.level)].toLowerCase() : a.pid === match.net.hostId || host && a.pid === match.net.me ? "host" : ""}</div>`}</div>`).join("");
  }
  // The lobby of AppFold Games has seated everyone already. Its host makes the
  // last choices here, and the others see them.
  setup(match) {
    const host = match.net.isHost, alone = match.seats.length < 2, bots = match.seats.filter(seat => seat.bot).length,
      top = this.mode === "setup" ? this.el.querySelector(".box-in").scrollTop : 0,
      rules = {coverage: match.obstacleCoverage, checkpointCount: match.checkpointCount, rockRemoval: match.rockRemoval};
    this.mode = "setup";
    const free = MAX_SEATS - match.seats.length, bind = this.show(host ? "New game" : "Get ready", `
      ${host ? alone ? '<div class="sub txt">Alone you hold out against wave after wave.<br>Add a bot to fight a rival instead.</div>' : this.rulesHtml(rules)
        : `<div class="sub txt" role="status">The host is setting up the game\u2026</div>
      <div class="sub txt">Rocks ${rules.coverage}% \xB7 ${rules.checkpointCount} checkpoint${rules.checkpointCount === 1 ? "" : "s"} \xB7 Rock removal ${rules.rockRemoval ? "on" : "off"}</div>`}
      ${this.seatRows(match)}
      ${host ? `<div class="row"><button class="btn g slab" id="bAdd" ${free > 0 ? "" : "disabled"}>+ Bot</button><button class="btn g slab" id="bRem" ${bots ? "" : "disabled"}>\u2212 Bot</button></div>
      <button class="btn slab slimy" id="bGo">${alone ? "Start the waves" : "Start"}</button>` : ""}`, { seats: match.seats.map(seat => seat.color) });
    this.el.querySelector(".box-in").scrollTop = top;
    if (!host) return;
    if (!alone) this.bindRules(rules, () => this.h.rules(rules));
    bind("bAdd", () => this.h.addBot()), bind("bRem", () => this.h.removeBot()), bind("bGo", () => this.h.start());
    for (const button of this.el.querySelectorAll("[data-bot]")) button.onclick = () => this.h.cycleBot(+button.dataset.bot);
  }
  lobby(e) {
    this.mode = "lobby";
    let t = e.net.isHost,
      n = this.seatRows(e),
      i = 4 - e.seats.length,
      s = this.show("Game lobby", `
      <div class="sub txt">Friends select this game from the main menu.<br>2 to 4 seats; bots fill in.</div>
      <div class="sub txt">Rocks ${e.obstacleCoverage}% · ${e.checkpointCount} checkpoint${e.checkpointCount === 1 ? "" : "s"} · Rock removal ${e.rockRemoval ? "on" : "off"}</div>
      ${n}${i > 0 ? `<div class="sub txt">${i} seat${i > 1 ? "s" : ""} free</div>` : ""}
      ${t ? `<div class="row"><button class="btn g slab" id="bAdd" ${i > 0 ? "" : "disabled"}>+ Bot</button><button class="btn g slab" id="bRem" ${e.seats.some(a => a.bot) ? "" : "disabled"}>\u2212 Bot</button></div>
      <button class="btn slab slimy" id="bGo" ${e.seats.length >= 2 ? "" : "disabled"}>Start</button>` : '<div class="sub txt">Waiting for the host to start\u2026</div>'}
      <div class="err txt"></div>
      <button class="btn g slab" id="bLeave">Leave</button>`, {
        seats: e.seats.map(a => a.color)
      });
    s("bAdd", () => this.h.addBot()), s("bRem", () => this.h.removeBot()), s("bGo", () => this.h.start()), s("bLeave", () => this.h.leave());
    for (const button of this.el.querySelectorAll("[data-bot]")) button.onclick = () => this.h.cycleBot(+button.dataset.bot);
  }
  end(e) {
    if (this.mode === "end" && this.endGen === e.gen && (this.endClosed === e.closedReason || e.net.games)) return;
    this.mode = "end", this.endGen = e.gen, this.endClosed = e.closedReason;
    if (e.solo) return this.soloEnd(e);
    let t = e.mySeat,
      n = t && e.winner === t,
      i = [...e.seats].sort((c, l) => (c.place || 9) - (l.place || 9)).map(c => `<div class="seat paper" style="--c:${hexColor(c.color)}"><div class="place txt">${c.place || "-"}</div>${playerPortrait(c.seat)}<div class="n txt">${escapeHtml(c.name)}</div><div class="k txt">${c.place === 1 ? "winner" : c.out !== null ? "out at " + clock(c.out) : ""}</div></div>`).join(""),
      s = e.net.local || e.net.isHost,
      a = Math.max(e.T, ...e.seats.map(c => c.out || 0)),
      o = this.show(n ? "Victory!" : t ? "Defeat" : "Game over", `
      <div class="sub txt">${clock(a)} played</div>
      ${i}
      ${e.net.games ? "" : `${e.closedReason !== null ? `<div class="sub txt" role="status"><b>Game ended.</b> ${this.closureText(e.closedReason)}</div>` : s ? '<button class="btn slab slimy" id="bAgain">Play again</button>' : '<div class="sub txt">The host can start another round.</div>'}
      <button class="btn slab ${e.closedReason !== null ? "slimy" : "g"}" id="bLeave">${e.closedReason !== null ? "Return to main menu" : "Back to the title"}</button>`}`, {
        painted: n,
        won: !!n || !t,
        winner: e.seats.find(c => c.seat === e.winner)?.color
      });
    o("bAgain", () => this.h.again()), o("bLeave", () => this.h.leave());
  }
  soloEnd(match) {
    const rounds = match.roundsSurvived, before = bestRounds(), record = keepBest(rounds);
    const bind = this.show(record ? "New best!" : "Overrun!", `
      <div class="score paper txt"><b>${rounds}</b><span>round${rounds === 1 ? "" : "s"} survived</span></div>
      <div class="sub txt">${clock(match.T)} played \xB7 ${match.field.kills} creatures stopped<br>${record ? before ? `Your best was ${before}` : "Your first score to beat" : `Your best: ${before}`}</div>
      ${match.net.games ? "" : `<button class="btn slab slimy" id="bAgain">Play again</button>
      <button class="btn slab g" id="bLeave">Back to the title</button>`}`, { painted: record, won: record });
    bind("bAgain", () => this.h.again()), bind("bLeave", () => this.h.leave());
  }
  closureText(reason) {
    return {
      "host-left": "The host left, and the game ended with them.",
      "host-gone": "The host is no longer available and this game has closed.",
      idle: "This game closed after being inactive.",
      restart: "The game service restarted and this game has closed.",
      ended: "This hosted game has been closed."
    }[reason] || "This hosted game has been closed.";
  }
  // In AppFold Games the way on is the page's own, around the game.
  notice(title, text, again) {
    this.mode = "closed";
    this.show(title, `
      <div class="sub txt" role="status">${escapeHtml(text)}</div>
      ${again ? '<button class="btn slab slimy" id="bRetry">Try again</button>' : ""}`)("bRetry", again);
  }
  closed(e) {
    if (e.phase === "end") return this.end(e);
    if (e.net.games) return this.notice("Game ended", this.closureText(e.closedReason));
    this.mode = "closed";
    const disconnected = e.closedReason === "disconnected";
    const bind = this.show(disconnected ? "Connection lost" : "Game ended", `
      <div class="sub txt" role="status">${disconnected ? "Return to the main menu to reconnect to your ongoing game." : this.closureText(e.closedReason)}</div>
      <button class="btn slab slimy" id="bLeave">Return to main menu</button>`);
    bind("bLeave", () => this.h.leave(disconnected));
  }
};
