// The main menu: solo, create and join rooms, the lobby and seat picking.
import { playerPortrait, playerPortraitMarkup } from "../render/portraits.js";
import { escapeHtml } from "./hud.js";
import { checkpointsDefault, checkpointsMax, obstacleCoverageDefault, obstacleCoverageMax, safeObstacleCoverage } from "../rules/catalog.js";
import { BOT_LEVEL_NAMES, botLevel } from "../rules/bot.js";
import { homepageDemo } from "./demo.js";
import { SOUND_CSS, soundSettings, bindSoundSettings } from "./sound-settings.js";
import { MenuScene } from "../render/camp-thread.js";
import { world } from "../../index.jsx";
const MENU_CSS = `${SOUND_CSS}
#menu { position:fixed; inset:0; display:none; align-items:center; justify-content:center; padding: calc(env(safe-area-inset-top,0px) + 16px) 14px calc(env(safe-area-inset-bottom,0px) + 16px);
  background: radial-gradient(ellipse at 50% 30%, #2d6a2088, #0f2a0bdd); font-family: ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Trebuchet MS", system-ui, sans-serif; color:#fff; z-index:5; }
#menu.on { display:flex; }
#menu { isolation:isolate; contain:layout paint; transform:translateZ(0); }
/* The live scene is the title; its name is still there for screen readers. */
#menu .home-title { position:absolute; width:1px; height:1px; margin:0; overflow:hidden; clip-path:inset(50%); white-space:nowrap; }
#menu .box { width:100%; max-width:380px; max-height:100%; overflow:auto; border-radius:20px; padding:16px 14px; background: linear-gradient(#5a3b1f, #2c1a0b);
  border:3px solid #120802; box-shadow: inset 0 0 0 2px #8a5a2a, 0 8px 30px #000a; }
#menu .txt { font-weight:900; text-shadow: 0 2px 0 rgba(0,0,0,.55), 0 0 2px rgba(0,0,0,.7); }
#menu h1 { margin: 0 0 2px; text-align:center; font-size:40px; letter-spacing:0; color:#ffd04d; text-shadow: 0 3px 0 #7a3d00, 0 5px 0 #0008; }
#menu h2 { margin: 0 0 10px; text-align:center; font-size:22px; }
#menu .sub { text-align:center; font-size:13px; color:#f3dfb8; margin-bottom:14px; }
#menu .btn { display:block; width:100%; margin: 8px 0; padding: 12px; font: inherit; font-size:17px; font-weight:900; color:#fff; border-radius:14px; border:3px solid #000;
  background: linear-gradient(#64d85a, #2a8f2a); box-shadow: inset 0 2px 0 #fff5, 0 4px 0 #0008; cursor:pointer; text-shadow: 0 2px 0 #0008; }
#menu .btn.b { background: linear-gradient(#6fb4ff, #2f6fd1); }
#menu .btn.g { background: linear-gradient(#8a6a4a, #5a3e22); font-size:15px; padding:9px; }
#menu .btn[disabled] { filter: grayscale(1) brightness(.7); cursor:default; }
#menu .row { display:flex; gap:8px; align-items:center; }
#menu .row .btn { flex:1; min-width:0; width:auto; }
#menu input { flex:1; min-width:0; width:100%; font: inherit; font-size:20px; font-weight:900; text-transform:uppercase; letter-spacing:0; text-align:center; padding:10px; border-radius:12px; border:3px solid #000; background:#f6e7c8; color:#2b1a0c; }
#menu .coverage { margin:18px 0 10px; }
#menu .coverage-heading { display:flex; align-items:center; justify-content:space-between; gap:12px; font-size:16px; }
#menu .coverage-heading label { min-width:0; }
#menu .coverage-heading output { flex:none; color:#ffd04d; font-size:22px; font-variant-numeric:tabular-nums; }
#menu input[type="range"] { display:block; box-sizing:border-box; width:100%; height:44px; margin:4px 0; padding:0; border:0; border-radius:0; background:transparent; accent-color:#ffd04d; cursor:pointer; }
#menu input[type="range"]:focus-visible { outline:2px solid #ffd04d; outline-offset:2px; }
#menu .choice { display:flex; align-items:center; justify-content:space-between; gap:12px; margin:0 0 10px; font-size:16px; }
#menu .options { display:flex; gap:4px; }
#menu .options button { min-width:44px; min-height:44px; padding:4px 8px; font:inherit; color:#f3dfb8; background:#3a2a1c; border:2px solid #6d4d2c; border-radius:8px; }
#menu .options button[aria-pressed="true"] { color:#3a2408; background:#ffd04d; border-color:#fff0a8; }
#menu .coverage-bounds { display:flex; justify-content:space-between; font-size:13px; color:#f3dfb8; }
#menu .err { color:#ff8a7a; text-align:center; font-size:13px; min-height:16px; }
#menu .code { text-align:center; font-size:36px; letter-spacing:0; color:#ffd04d; margin: 4px 0 2px; overflow-wrap:anywhere; }
#menu .seat { display:flex; flex-direction:row; align-items:center; gap:8px; padding:6px 8px; margin:6px 0; border-radius:12px; background:#0005; border:2px solid #0008; }
#menu .seat .pf { flex:none; width:40px; height:40px; border-radius:10px; border:3px solid #ffd04d; background:var(--c); }
#menu .seat .pf img { width:100%; height:100%; object-fit:cover; display:block; transform:none; }
#menu .seat .n { flex:1; min-width:0; overflow-wrap:anywhere; font-size:16px; }
#menu .seat .lvl { flex:0 0 auto; min-width:76px; min-height:36px; padding:6px 10px; font:inherit; font-size:13px; font-weight:900; color:#fff; border-radius:4px; border:2px solid #141c12; background:linear-gradient(#7a5a34,#4e3720); box-shadow:inset 0 0 0 1px #b08a58,0 3px 0 #10160e; cursor:pointer; }
#menu .seat .k { flex:0 0 auto; max-width:90px; text-align:right; overflow-wrap:anywhere; font-size:12px; color:#f3dfb8; }
#menu .seat:has(.place) { display:grid; grid-template-columns:20px 40px minmax(0,1fr); column-gap:8px; row-gap:2px; }
#menu .seat:has(.place) .place, #menu .seat:has(.place) img { grid-row:1 / 3; }
#menu .seat:has(.place) .n, #menu .seat:has(.place) .k { grid-column:3; }
#menu .seat:has(.place) .k { max-width:none; text-align:left; }
#menu .sub, #menu .err { overflow-wrap:anywhere; }
#menu .games-heading { margin:16px 0 8px; text-align:left; font-size:17px; color:#ffd04d; }
#menu .games { display:grid; gap:6px; }
#menu .game { display:flex; align-items:center; gap:10px; width:100%; box-sizing:border-box; padding:12px 10px; text-align:left; font:inherit; color:#fff; background:#0005; border:2px solid #0008; border-radius:12px; cursor:pointer; }
#menu .game:focus-visible { outline:2px solid #ffd04d; outline-offset:2px; }
#menu .game[disabled] { cursor:default; opacity:.65; }
#menu .game-name { flex:1; min-width:0; overflow-wrap:anywhere; font-size:15px; }
#menu .game-status { flex:none; text-align:right; font-size:12px; line-height:1.5; color:#f3dfb8; }
#menu .games-note { margin:4px 0; text-align:left; font-size:13px; line-height:1.5; color:#f3dfb8; }
@media (min-width:768px) {
  #menu .box:has(.games) { max-width:960px; display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:0 14px; padding:24px; }
  #menu .box:has(.games) > h1, #menu .box:has(.games) > .btn, #menu .box:has(.games) > .sub, #menu .box:has(.games) > .games-heading, #menu .box:has(.games) > .games, #menu .box:has(.games) > .err, #menu .box:has(.games) > .row { grid-column:1 / -1; }
  #menu .games { grid-template-columns:repeat(2,minmax(0,1fr)); }
  #menu .games-note { grid-column:1 / -1; }
}
#menu-sound { position:absolute; z-index:2; top:calc(env(safe-area-inset-top,0px) + 14px); right:max(14px,calc(var(--appfold-menu-inset-right,0px) + 8px)); }
#menu-sound summary { display:grid; place-items:center; width:44px; height:44px; box-sizing:border-box; margin-left:auto; list-style:none; cursor:pointer; border:2px solid #c6a363; border-radius:6px; background:linear-gradient(#43504a,#202d28); box-shadow:inset 0 0 0 1px #101c16,0 3px 0 #0007; }
#menu-sound summary::-webkit-details-marker { display:none; }
#menu-sound summary:focus-visible { outline:3px solid #fff1ce; outline-offset:3px; }
#menu-sound svg { width:26px; height:26px; fill:#f0ce82; stroke:#f0ce82; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; }
#menu-sound svg .on, #menu-sound svg .off { fill:none; }
#menu-sound:not(:has(.sound-mute input:checked)) .off, #menu-sound:has(.sound-mute input:checked) .on { display:none; }
#menu-sound .sound-settings { position:absolute; top:48px; right:0; width:220px; box-sizing:border-box; margin:0; border:1px solid #c6a363; border-radius:6px; background:#202d28; box-shadow:0 4px 10px #0007; }
#menu-sound legend { float:left; width:100%; box-sizing:border-box; }
#menu-sound legend + * { clear:both; }
#menu .place { flex:none; width:20px; font-size:20px; text-align:center; color:#ffd04d; }
#menu { background:#101913; }
#menu.over-battle { background:none; transition:background .6s; }
#menu.over-battle .scene-sky { opacity:.55; }
#menu > .menu-scenery { position:absolute; inset:0; z-index:-1; overflow:hidden; pointer-events:none; }
#menu .scene-paint { position:absolute; background-size:100% 100%; }
/* The camp's colours, blurred: what shows in the second before it is drawn. */
#menu .scene-sky { position:absolute; inset:0; background:radial-gradient(ellipse 60% 22% at 50% 42%,#e8803a,#8a4a3a66 55%,transparent),linear-gradient(#1b2a5e,#4a4470 22%,#5a3f3a 45%,#24332e 70%,#1a2a2a); }
#menu[data-hour="dawn"] .scene-sky { background:linear-gradient(#e0b48a,#a89a62 25%,#6a7238 50%,#4a5424); }
#menu[data-hour="ash"] .scene-sky { background:radial-gradient(ellipse 60% 25% at 55% 25%,#d8602a,transparent),linear-gradient(#5a2a34,#6a3a2a 35%,#3a2614 70%,#241a10); }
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
#menu .box { box-sizing:border-box; border-radius:6px; border:8px solid #493522; background:repeating-linear-gradient(0deg,#221d16f5 0px,#221d16f5 35px,#2e261cf5 36px,#2e261cf5 38px); box-shadow:inset 0 0 0 2px #88704b,0 0 0 2px #141710,0 14px 32px #0008; position:relative; padding:20px; }
#menu .box::before { content:""; position:absolute; inset:4px; pointer-events:none; background:radial-gradient(circle at 3px 3px,#b2ad99 0 2px,#31362c 3px,transparent 4px),radial-gradient(circle at calc(100% - 3px) 3px,#b2ad99 0 2px,#31362c 3px,transparent 4px); }
#menu .btn, #menu .btn.b, #menu .btn.g { border-radius:4px; border:2px solid #141c12; background:linear-gradient(#547341,#344f2b); box-shadow:inset 0 0 0 1px #8c9d69,inset 0 3px 0 #c2d49730,0 4px 0 #10160e; position:relative; padding-left:18px; padding-right:18px; transition:transform .08s,filter .08s; }
#menu .btn.g { background:linear-gradient(#55594c,#343b31); box-shadow:inset 0 0 0 1px #8a8c76,0 4px 0 #10160e; }
#menu .btn::before, #menu .btn::after { content:""; position:absolute; top:50%; width:4px; height:4px; margin-top:-2px; border-radius:50%; background:#b2ad99; box-shadow:0 1px 1px #000; }
#menu .btn::before { left:7px; } #menu .btn::after { right:7px; }
#menu .btn:active:not([disabled]), #menu .game:active:not([disabled]) { transform:translateY(3px); filter:brightness(1.15); }
#menu .btn:focus-visible { outline:3px solid #e7c779; outline-offset:4px; }
#menu .seat, #menu .game { border-radius:4px; }
#menu h1 { color:#f1d288; }
/* Home: the main button, then the games to join on a shelf of their own. */
#menu.demo-home .box { padding:14px 16px 16px; }
#menu.demo-home .btn { margin:0 0 12px; padding-top:14px; padding-bottom:14px; font-size:18px; }
#menu.demo-home .games-heading { display:flex; align-items:center; gap:10px; margin:18px 0 10px; font-size:15px; line-height:18px; color:#f1d288; }
#menu.demo-home .games-heading::before, #menu.demo-home .games-heading::after { content:""; flex:1; height:1px; background:#88704b; }
#menu.demo-home .games-note { display:flex; align-items:center; justify-content:center; min-height:48px; box-sizing:border-box; margin:0; padding:8px 12px; text-align:center; background:#0004; border:1px dashed #88704b99; border-radius:4px; }
#menu.demo-home .err { margin-top:8px; }
#menu.demo-home .err:empty { display:none; }
@media (max-width:767px) {
  #menu { align-items:flex-end; }
  #menu.demo-home .box { max-height:48vh; }
  #menu:not(.demo-home) > .box { max-height:65vh; }
  #menu[data-mode="lobby"] > .box { max-height:72vh; padding:12px; }
  #menu[data-mode="lobby"] .sub { margin-bottom:8px; font-size:12px; }
  #menu[data-mode="lobby"] .seat { margin:4px 0; padding:4px 6px; }
  #menu[data-mode="lobby"] .seat .pf { width:36px; height:36px; }
  #menu[data-mode="lobby"] .err:empty { display:none; }
}
@media (min-width:768px) {
  #menu { justify-content:flex-start; padding-left:5%; }
  #menu.demo-home .box { display:block; max-width:420px; }
  #menu.demo-home .games { grid-template-columns:minmax(0,1fr); }
}
@media (prefers-reduced-motion:reduce) {
  #menu .firelight, #menu .ember, #menu .gear { animation:none; }
}
`;
const hexColor = r => "#" + r.toString(16).padStart(6, "0");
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
    i.textContent = MENU_CSS, document.head.appendChild(i), this.el = document.createElement("div"), this.el.id = "menu", document.body.appendChild(this.el), this.pollT = null;
    this.sceneryUrls = {};
    this.scenery = document.createElement("div");
    this.scenery.className = "menu-scenery";
    this.scenery.setAttribute("aria-hidden", "true");
    this.scenery.innerHTML = `<div class="scene-sky"></div><div class="scene-paint"><div class="firelight"></div>${Array.from({
      length: 6
    }, (_, i) => `<i class="ember" style="--delay:-${i * .53}s;--drift:${(i - 3) * 9}px"></i>`).join("")}</div><div class="scene-3d"></div><div class="scene-shade"></div>`;
    // Before the scenery, so it stays, open or not, from one menu to the next.
    this.el.insertAdjacentHTML("beforeend", `<details id="menu-sound"><summary aria-label="Sound"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9z"/><path class="on" d="M15 9a4 4 0 0 1 0 6M17.5 6.5a8 8 0 0 1 0 11"/><path class="off" d="M15.5 9.5l5 5M20.5 9.5l-5 5"/></svg></summary>${soundSettings("menu-sound")}</details>`);
    const soundMenu = this.el.lastChild;
    bindSoundSettings(soundMenu, sound);
    addEventListener("pointerdown", e => {
      if (!soundMenu.contains(e.target)) soundMenu.open = false;
    });
    this.el.append(this.scenery);
    this.scene = new MenuScene(this.scenery.querySelector(".scene-3d"), {
      drawn: () => this.sceneReady(),
      failed: () => this.paint()
    });
    this.boxWatch = globalThis.ResizeObserver && new ResizeObserver(() => this.frameScene());
    addEventListener("resize", () => {
      this.layoutScenery();
      this.frameScene(true);
    });
  }
  // Without WebGL in a worker the menus keep the two paintings they had.
  paint() {
    this.el.classList.add("painted");
    this.sceneReady();
    if (this.painted) return;
    this.painted = true;
    for (const name of ["workshop-interior", "forest-campfire"]) {
      this.sdk && this.sdk.assets.url(name, {
        size: "original"
      }).then(async url => {
        const image = new Image();
        image.src = url;
        await image.decode();
        this.sceneryUrls[name] = url;
        this.layoutScenery();
      }).catch(() => {});
    }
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
  // The match is loading behind the menu: every frame is its own now.
  opening() {
    this.error("Opening arena...");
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
  show(e, scene = {}) {
    if (homepageDemo) homepageDemo.setActive(false);
    // The last sight of the battle stays, dimmed, until the next scene is drawn.
    const overBattle = this.mode === "end" && !this.scene.drawn && !this.scene.broken;
    this.el.classList.toggle("over-battle", overBattle);
    if (!overBattle) (world.displayCanvas || world.renderSurface).style.visibility = "hidden";
    this.el.dataset.hour = this.mode === "end" ? scene.won ? "dawn" : "ash" : this.mode === "closed" ? "cold" : "dusk";
    this.el.dataset.mode = this.mode;
    this.el.classList.toggle("demo-home", this.mode === "title");
    this.el.classList.toggle("camp-scene", this.mode !== "title");
    clearTimeout(this.pollT), this.menuVersion = (this.menuVersion || 0) + 1;
    const portraits = new Map();
    for (const box of this.el.querySelectorAll("[data-portrait]")) {
      const source = box.dataset.portrait;
      if (!portraits.has(source)) portraits.set(source, []);
      portraits.get(source).push(box);
    }
    while (this.el.lastChild !== this.scenery) this.el.lastChild.remove();
    this.el.insertAdjacentHTML("beforeend", (this.mode === "title" ? '<h1 class="home-title">Goblin Defend</h1>' : "") + `<div class="box">${e}</div>`);
    for (const box of this.el.querySelectorAll("[data-portrait]")) {
      const source = box.dataset.portrait,
        retained = portraits.get(source)?.shift();
      if (retained) box.replaceWith(retained);else playerPortrait(box, source, this.sdk);
    }
    this.layoutScenery();
    this.el.classList.add("on");
    this.boxWatch?.disconnect();
    this.boxWatch?.observe(this.el.querySelector(".box"));
    this.framed = this.freeSpace();
    this.scene.show({
      mode: this.mode,
      free: this.framed,
      ...scene
    });
    return (n, i) => {
      let s = this.el.querySelector("#" + n);
      s && (s.onclick = i);
    };
  }
  hide() {
    if (homepageDemo) homepageDemo.setActive(false);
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
      t = this.show(`
      ${saved ? '<button class="btn b txt" id="bReconnect">Reconnect to your game</button>' : ""}
      <button class="btn ${saved ? "g" : "b"} txt" id="bCr" ${e ? "" : "disabled"}>Host a game</button>
      <h2 class="games-heading txt">Hosted games</h2>
      <div class="games" aria-label="Hosted games"><p class="games-note txt" role="status">${e ? "Finding games..." : "Open in AppFold to play with friends."}</p></div>
      <div class="err txt" role="status"></div>`);
    t("bCr", () => this.create()), e && this.poll();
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
    const bind = this.show(`
      <h2 class="txt">New game</h2>
      <div class="coverage">
        <div class="coverage-heading txt"><label for="obstacleCoverage">Obstacle coverage</label><output id="coverageValue" for="obstacleCoverage">${obstacleCoverageDefault}%</output></div>
        <input id="obstacleCoverage" type="range" min="0" max="${obstacleCoverageMax}" step="1" value="${obstacleCoverageDefault}" aria-describedby="coverageBounds">
        <div class="coverage-bounds txt" id="coverageBounds"><span>0% · No rocks</span><span>${obstacleCoverageMax}% · More rocks</span></div>
      </div>
      <div class="choice txt" role="group" aria-label="Checkpoints"><span>Checkpoints</span><div class="options" data-choice="checkpointCount">${Array.from({length: checkpointsMax + 1}, (_, n) => `<button type="button" value="${n}" aria-pressed="${n === checkpointsDefault}">${n}</button>`).join("")}</div></div>
      <div class="choice txt" role="group" aria-label="Rock removal"><span>Rock removal</span><div class="options" data-choice="rockRemoval"><button type="button" value="0" aria-pressed="true">Off</button><button type="button" value="1" aria-pressed="false">On</button></div></div>
      <div class="sub txt">Creatures visit every checkpoint, in order.<br>Every player gets the same map.</div>
      <button class="btn b txt" id="bCreateGame">Host game</button>
      <div class="err txt"></div>
      <button class="btn g txt" id="bBack">Back</button>`);
    const slider = this.el.querySelector("#obstacleCoverage");
    slider.oninput = () => {
      const coverage = safeObstacleCoverage(Number(slider.value));
      this.scene.tell({
        coverage
      });
      this.el.querySelector("#coverageValue").textContent = coverage + "%";
      slider.setAttribute("aria-valuetext", coverage + " percent");
    };
    slider.oninput();
    const rules = {checkpointCount: checkpointsDefault, rockRemoval: false};
    for (const group of this.el.querySelectorAll("[data-choice]")) for (const button of group.children) button.onclick = () => {
      for (const other of group.children) other.setAttribute("aria-pressed", String(other === button));
      rules[group.dataset.choice] = group.dataset.choice === "rockRemoval" ? button.value === "1" : Number(button.value);
    };
    bind("bCreateGame", async () => {
      const button = this.el.querySelector("#bCreateGame");
      button.disabled = true;
      await this.h.create(safeObstacleCoverage(Number(slider.value)), rules);
      button.disabled = false;
    });
    bind("bBack", () => this.title());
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
          return `<button class="game txt" data-game-id="${escapeHtml(game.id)}" ${full ? "disabled" : ""}><span class="game-name">${escapeHtml(name)}</span><span class="game-status">${Number(game.players)}/${Number(game.maxPlayers)} players<br>${full ? "Full" : "Join"}</span></button>`;
        }).join("") : '<p class="games-note txt" role="status">No games hosted right now.</p>';
        if (container._gamesHtml !== html) {
          container.innerHTML = html;
          container._gamesHtml = html;
          for (const button of container.querySelectorAll("[data-game-id]")) button.onclick = () => this.joinGame(button);
        }
      }
    } catch {
      if (this.mode === "title" && this.menuVersion === version && !this.joining) {
        this.el.querySelector(".games").innerHTML = '<p class="games-note txt" role="status">Could not load games. Retrying...</p>';
      }
    }
    if (this.mode === "title" && this.menuVersion === version) this.pollT = setTimeout(() => this.poll(), 4e3);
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
  lobby(e) {
    this.mode = "lobby";
    let t = e.net.isHost,
      n = e.seats.map(a => `<div class="seat" style="--c:${hexColor(a.color)}">${playerPortraitMarkup(this.thumbs.portraits[a.color])}<div class="n txt">${escapeHtml(a.name)}${a.pid === e.net.me && !a.bot ? " (you)" : ""}</div>${a.bot && t ? `<button class="lvl txt" data-bot="${a.seat}" aria-label="Bot difficulty: ${BOT_LEVEL_NAMES[botLevel(a.level)]}. Tap to change.">${BOT_LEVEL_NAMES[botLevel(a.level)]}</button>` : `<div class="k txt">${a.bot ? "bot " + BOT_LEVEL_NAMES[botLevel(a.level)].toLowerCase() : a.pid === e.net.hostId || t && a.pid === e.net.me ? "host" : ""}</div>`}</div>`).join(""),
      i = 4 - e.seats.length,
      s = this.show(`
      <h2 class="txt">Game lobby</h2>
      <div class="sub txt">Friends select this game from the main menu.<br>2 to 4 seats; bots fill in.</div>
      <div class="sub txt">Rocks ${e.obstacleCoverage}% · ${e.checkpointCount} checkpoint${e.checkpointCount === 1 ? "" : "s"} · Rock removal ${e.rockRemoval ? "on" : "off"}</div>
      ${n}${i > 0 ? `<div class="sub txt">${i} seat${i > 1 ? "s" : ""} free</div>` : ""}
      ${t ? `<div class="row"><button class="btn g txt" id="bAdd" ${i > 0 ? "" : "disabled"}>+ Bot</button><button class="btn g txt" id="bRem" ${e.seats.some(a => a.bot) ? "" : "disabled"}>\u2212 Bot</button></div>
      <button class="btn txt" id="bGo" ${e.seats.length >= 2 ? "" : "disabled"}>Start</button>` : '<div class="sub txt">Waiting for the host to start\u2026</div>'}
      <div class="err txt"></div>
      <button class="btn g txt" id="bLeave">Leave</button>`, {
        seats: e.seats.map(a => a.color)
      });
    s("bAdd", () => this.h.addBot()), s("bRem", () => this.h.removeBot()), s("bGo", () => this.h.start()), s("bLeave", () => this.h.leave());
    for (const button of this.el.querySelectorAll("[data-bot]")) button.onclick = () => this.h.cycleBot(+button.dataset.bot);
  }
  end(e) {
    if (this.mode === "end" && this.endGen === e.gen && this.endClosed === e.closedReason) return;
    this.mode = "end", this.endGen = e.gen, this.endClosed = e.closedReason;
    let t = e.mySeat,
      n = t && e.winner === t,
      i = [...e.seats].sort((c, l) => (c.place || 9) - (l.place || 9)).map(c => `<div class="seat" style="--c:${hexColor(c.color)}"><div class="place txt">${c.place || "-"}</div>${playerPortraitMarkup(this.thumbs.portraits[c.color])}<div class="n txt">${escapeHtml(c.name)}</div><div class="k txt">${c.place === 1 ? "winner" : c.out !== null ? "out at " + clock(c.out) : ""}</div></div>`).join(""),
      s = e.net.local || e.net.isHost,
      a = Math.max(e.T, ...e.seats.map(c => c.out || 0)),
      o = this.show(`
      <h1 class="txt">${n ? "VICTORY" : t ? "DEFEAT" : "GAME OVER"}</h1>
      <div class="sub txt">${clock(a)} played</div>
      ${i}
      ${e.closedReason !== null ? `<div class="sub txt" role="status"><b>Game ended.</b> ${this.closureText(e.closedReason)}</div>` : s ? '<button class="btn txt" id="bAgain">Play again</button>' : '<div class="sub txt">The host can start another round.</div>'}
      <button class="btn ${e.closedReason !== null ? "b" : "g"} txt" id="bLeave">${e.closedReason !== null ? "Return to main menu" : "Back to the title"}</button>`, {
        won: !!n || !t,
        winner: e.seats.find(c => c.seat === e.winner)?.color
      });
    o("bAgain", () => this.h.again()), o("bLeave", () => this.h.leave());
  }
  closureText(reason) {
    return {
      "host-gone": "The host is no longer available and this game has closed.",
      idle: "This game closed after being inactive.",
      restart: "The game service restarted and this game has closed.",
      ended: "This hosted game has been closed."
    }[reason] || "This hosted game has been closed.";
  }
  closed(e) {
    if (e.phase === "end") return this.end(e);
    this.mode = "closed";
    const disconnected = e.closedReason === "disconnected";
    const bind = this.show(`
      <h2 class="txt">${disconnected ? "Connection lost" : "Game ended"}</h2>
      <div class="sub txt" role="status">${disconnected ? "Return to the main menu to reconnect to your ongoing game." : this.closureText(e.closedReason)}</div>
      <button class="btn b txt" id="bLeave">Return to main menu</button>`);
    bind("bLeave", () => this.h.leave(disconnected));
  }
};
