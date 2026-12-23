// The in-match HUD: build and send bars, the other players' arenas, gold,
// lives and the end screen.
import { START, GOAL, START_INCOME, UNIT_KEYS, UNITS, TOWER_KEYS, TOWERS, INCOME_PERIOD } from "../rules/config.js";
import { playerPortrait } from "../render/portraits.js";
import { arenaRockCells, buildSpec, towerLevelLabel } from "../rules/catalog.js";
import { interpolateCreeps } from "../net/snapshot.js";
import { leaveMatch } from "../../index.jsx";
const HUD_CSS = `
:root { --gold:#ffd04d; --gold2:#c98a12; --ink:#2b1a0c; --panel:#3b2716; --panel2:#24170c; }
#hud { position:fixed; inset:0; pointer-events:none; font-family: ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Trebuchet MS", system-ui, sans-serif; color:#fff; user-select:none; -webkit-user-select:none; }
#hud * { box-sizing:border-box; }
#hud::before { content:""; position:absolute; inset:0 0 auto; height:var(--header-height,100px); background:linear-gradient(#1d3b1688,#1d3b1600); }
.hx { pointer-events:auto; }
.txt { font-weight:900; text-shadow: 0 2px 0 rgba(0,0,0,.55), 0 0 2px rgba(0,0,0,.7); letter-spacing:0; }

/* ---- top ---- */
/* One row reserves the shell's trailing menu space without wrapping seats. */
#top { position:absolute; left:0; right:0; top:0; padding: calc(env(safe-area-inset-top, 0px) + 6px) max(8px, calc(var(--appfold-menu-inset-right, 0px) + 2px)) 8px 8px; display:grid; grid-template-columns:52px minmax(0,1fr) 48px minmax(0,1fr); align-items:center; gap:4px;
  background:none; }
.seats { display:flex; gap:4px; flex:1; min-width:0; }
.seats.l { justify-content:flex-end; } .seats.r { justify-content:flex-start; }
.seat { position:relative; display:flex; flex-direction:column; align-items:center; flex:0 1 66px; min-width:0; cursor:pointer; }
.seat .pf { position:relative; width:min(44px, calc(100% - 2px)); aspect-ratio:1; border-radius:10px; border:2px solid var(--gold); background: var(--c);
  box-shadow: 0 3px 0 #0006, inset 0 0 0 2px #0004; overflow:hidden; }
.seat .pf img { width:100%; height:100%; object-fit:cover; display:block; transform: scale(1.1) translateY(3%); }
.player-portrait { position:relative; overflow:hidden; background:var(--c,#385342); }
.player-portrait::before { content:""; position:absolute; width:31%; height:31%; left:34.5%; top:15%; border-radius:50%; background:#e8ce8e; opacity:.75; }
.player-portrait::after { content:""; position:absolute; width:66%; height:52%; left:17%; top:52%; border-radius:45% 45% 0 0; background:#c9ac69; opacity:.7; }
.player-portrait[data-portrait-state="ready"]::before,.player-portrait[data-portrait-state="ready"]::after { display:none; }
.seat .hp { position:relative; width:calc(100% - 4px); height:15px; margin-top:-5px; border-radius:8px; background:#1a0d06; border:2px solid #000; overflow:hidden; box-shadow: 0 2px 0 #0006; }
.seat .hp i { position:absolute; left:0; top:0; bottom:0; background: linear-gradient(#8ff07a, #2fae33); transition: width .3s; }
.seat .hp b { position:absolute; inset:0; font-size:10px; line-height:11px; text-align:center; font-weight:900; text-shadow:0 1px 0 #000; }
.seat .nm { width:100%; font-size:10px; line-height:12px; text-align:center; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:1px; }
.seat.out { filter: grayscale(1) brightness(.7); }
.seat.watch .pf { box-shadow: 0 0 0 3px #fff, 0 0 12px 3px #fffa; }
.seat .tag { order:-1; width:100%; height:12px; font-size:7px; line-height:10px; text-align:center; padding:0; border-radius:4px; background:#c0261b; border:1px solid #000; white-space:nowrap; }
.seat:has(.tag) { padding-top:0; }
.seat:not(:has(.tag)) { padding-top:12px; }
.seat .tag.you { background:#1f6fe0; }
#clock { min-width:0; display:flex; flex-direction:column; align-items:center; gap:4px; }
#clock .t { width:100%; text-align:center; padding:4px 1px; font-size:16px; font-variant-numeric:tabular-nums; border-radius:8px; background: linear-gradient(#5b3a1d, #2d1b0c); border:2px solid var(--gold); box-shadow: 0 3px 0 #0007; }
#clock .w { width:100%; font-size:9px; line-height:12px; text-align:center; padding:1px; border-radius:4px; background:#000a; white-space:nowrap; }
#clock .w:empty { display:none; }
#game-menu { position:relative; z-index:6; width:100%; }
#game-menu summary { flex-direction:column; gap:0 !important; padding:3px 1px !important; font-size:10px !important; }
#game-menu summary, #exit-game, #maps-toggle { display:flex; align-items:center; justify-content:center; gap:7px; min-height:44px; width:100%; padding:8px 10px; border:2px solid #c6a363; border-radius:6px; color:#fff1ce; background:linear-gradient(#43504a,#202d28); box-shadow:inset 0 0 0 1px #101c16, inset 0 2px 0 #ffffff20, 0 3px 6px #0006; font:inherit; font-size:12px; font-weight:900; white-space:nowrap; cursor:pointer; touch-action:manipulation; }
#game-menu .menu-actions { position:absolute; top:calc(100% + 4px); left:0; width:220px; max-width:calc(100vw - 24px); max-height:calc(100dvh - 100px); overflow-y:auto; overscroll-behavior:contain; touch-action:pan-y; padding:4px; border:1px solid #c6a363; border-radius:6px; background:#202d28; box-shadow:0 4px 10px #0007; }
#sound-settings { margin:8px 0 4px; padding:8px; border:0; border-top:1px solid #c6a363; color:#fff1ce; font-size:13px; line-height:18px; }
#sound-settings legend { padding:0 4px; font-weight:900; }
#sound-settings .sound-mute { display:flex; align-items:center; gap:8px; min-height:44px; cursor:pointer; }
#sound-muted { width:20px; height:20px; margin:0; flex:none; accent-color:var(--gold); }
#sound-settings .sound-volume-label { display:flex; align-items:center; justify-content:space-between; gap:8px; }
#sound-settings output { min-width:4ch; text-align:right; font-variant-numeric:tabular-nums; }
#sound-settings .sound-level { display:block; width:100%; height:44px; margin:0; accent-color:var(--gold); cursor:pointer; touch-action:pan-y; }
#sound-settings input:focus-visible { outline:2px solid #fff1ce; outline-offset:2px; }
#game-menu:not([open]) .menu-actions { display:none; }
/* The match goes on behind its menu: dimmed, never blurred, and still open to taps. */
#game-menu[open]::before { content:""; position:fixed; inset:0; z-index:-1; pointer-events:none; background:radial-gradient(ellipse 90% 70% at 60% 45%,#07140d59,#07140da6); }
#game-menu summary { list-style:none; }
#game-menu summary::-webkit-details-marker { display:none; }
#game-menu summary::before { content:"\\2630"; font-size:18px; color:#f0ce82; }
#game-menu[open] summary { border-color:var(--gold); }
#exit-game { margin-top:4px; }
#game-menu summary:hover { background:linear-gradient(#586653,#2b3d30); }
#game-menu summary:focus-visible { outline:3px solid #fff1ce; outline-offset:3px; }
#exit-confirm { width:calc(100% - 32px); max-width:360px; max-height:calc(100dvh - 32px); overflow:auto; padding:20px; border:2px solid #c6a363; border-radius:8px; background:linear-gradient(#43504a,#202d28); color:#fff1ce; box-shadow:inset 0 0 0 1px #101c16, 0 8px 30px #0009; font:inherit; pointer-events:auto; }
#exit-confirm::backdrop { background:radial-gradient(ellipse at 50% 45%,#07140d40,#07140dc0); -webkit-backdrop-filter:blur(5px); backdrop-filter:blur(5px); }
#exit-confirm h2 { margin:0 0 20px; font-size:20px; line-height:1.4; }
#exit-confirm .actions { display:flex; gap:10px; }
#exit-confirm button { flex:1; min-width:0; min-height:44px; padding:8px; border:2px solid #c6a363; border-radius:6px; background:#293b30; color:#fff1ce; font:inherit; font-weight:900; cursor:pointer; touch-action:manipulation; }
#exit-confirm #exit-confirm-yes { background:linear-gradient(#8b4234,#58271f); }
#exit-confirm button:focus-visible { outline:3px solid #fff1ce; outline-offset:2px; }
#exit-game .exit-symbol { font-size:21px; line-height:1; color:#f0ce82; }
#exit-game:hover { background:linear-gradient(#586653,#2b3d30); }
#exit-game:active { box-shadow:inset 0 2px 4px #0006; }
#exit-game:focus-visible { outline:3px solid #fff1ce; outline-offset:3px; }
.seat .tag .target-icon { display:none; }
@media (min-width:600px) {
  #top { grid-template-columns:64px minmax(0,1fr) 64px minmax(0,1fr); gap:8px; }
  #clock .t { font-size:18px; }
  .seat .tag { font-size:8px; }
}

/* ---- banner / toasts ---- */
#banner { position:absolute; left:8px; right:8px; top:32%; text-align:center; font-size:30px; overflow-wrap:anywhere; opacity:0; transform: scale(.8); transition: opacity .25s, transform .25s; }
#banner.on { opacity:1; transform: scale(1); }
#banner small { display:block; font-size:14px; margin-top:2px; }
#feed { position:absolute; left:8px; right:8px; display:flex; flex-direction:column; align-items:center; gap:4px; }
#feed div { max-width:100%; overflow-wrap:anywhere; text-align:center; font-size:12px; padding:3px 10px; border-radius:10px; background:#000b; border:2px solid #0008; animation: fd 3.2s forwards; }
@keyframes fd { 0%{opacity:0; transform:translateY(6px)} 8%{opacity:1; transform:none} 80%{opacity:1} 100%{opacity:0} }
.pop { position:absolute; font-size:13px; font-weight:900; animation: up 1s forwards; text-shadow:0 1px 0 #000, 0 0 3px #000; }
@keyframes up { from{ transform:translate(-50%,0); opacity:1 } to{ transform:translate(-50%,-34px); opacity:0 } }

/* ---- tray ---- */
#tray { position:absolute; left:0; right:0; bottom:0; padding-top:0; padding: 0 6px calc(env(safe-area-inset-bottom, 0px) + 6px); }
.frame { border-radius:18px 18px 14px 14px; background: linear-gradient(#5a3b1f, #2c1a0b); border:3px solid #120802; box-shadow: inset 0 2px 0 #ffffff22, inset 0 0 0 2px #8a5a2a, 0 -3px 10px #0005; padding: 6px 6px 6px; }
.row1 { display:flex; align-items:center; gap:8px; padding: 0 2px 6px; }
.goldb { display:flex; align-items:center; gap:4px; padding: 2px 10px 2px 3px; border-radius:14px; background:#120802; border:2px solid var(--gold2); font-size:18px; min-width:82px; }
.coin { width:20px; height:20px; border-radius:50%; flex:none; background: radial-gradient(circle at 35% 30%, #fff6b0, #ffd04d 40%, #c98a12 75%); border:2px solid #7a4a00; box-shadow: 0 1px 0 #0008; }
.coin.s { width:13px; height:13px; border-width:1.5px; }
.pips { flex:1; display:flex; flex-direction:column; gap:2px; min-width:0; }
.pips .row { display:flex; gap:2px; }
.pips .p { flex:1; height:12px; border-radius:50%; max-width:14px; background:#0006; border:1.5px solid #0009; }
.pips .p.on { background: radial-gradient(circle at 35% 30%, #fff6b0, #ffd04d 45%, #c98a12 80%); border-color:#7a4a00; }
.pips .lbl { font-size:10px; opacity:.95; white-space:normal; }
.pips .lbl b { color:#9dff7a; }
@media (max-width:360px) {
  .row1 { gap:5px; }
  .tab { padding:5px 7px; }
}
.goldb { flex-shrink:0; }
@media (max-width:400px) {
  .row1:has(.g[data-large]) { flex-wrap:wrap; }
  .row1:has(.g[data-large]) .pips { flex-basis:100%; order:1; }
  .row1:has(.g[data-large]) .tabs { margin-left:auto; }
}
.tabs { display:flex; flex-shrink:0; gap:4px; }
.tab { font-size:12px; padding:5px 10px; border-radius:10px; background:#1a0e05; border:2px solid #000; color:#d9c3a0; cursor:pointer; }
.tab.on { background: linear-gradient(#ffcf4a, #d18a12); color:#2b1a0c; text-shadow:none; border-color:#5a3200; }
.cards { display:flex; gap:6px; overflow-x:auto; scrollbar-width:none; padding: 6px 2px 10px; }
.cards::-webkit-scrollbar { display:none; }
.tower-groups { display:flex; gap:4px; padding:0 2px 2px; overflow-x:auto; scrollbar-width:none; touch-action:pan-x; }
.tower-groups::-webkit-scrollbar { display:none; }
.tower-groups[hidden] { display:none; }
.tower-groups button { flex:1 0 auto; min-height:36px; padding:5px 3px; font:inherit; font-size:11px; white-space:nowrap; }
.card:not(.send) { flex:0 0 88px; max-width:88px; height:100px; color:#fff; font:inherit; }
.card:not(.send) .nm { font-size:10px; line-height:12px; height:26px; bottom:17px; display:flex; align-items:center; justify-content:center; }
.card:not(.send):focus-visible { outline:3px solid #fff; outline-offset:2px; }
.cards { touch-action:pan-x; overscroll-behavior-x:contain; }
.card { position:relative; flex: 1 0 74px; max-width:96px; height:96px; border-radius:12px; cursor:pointer; padding:0; color:#fff; font:inherit;
  background: linear-gradient(#7fc6ff, #3f7fd1 60%, #2b5ea8); border:3px solid #10284a; box-shadow: inset 0 2px 0 #fff6, 0 3px 0 #0008; overflow:visible; transition: transform .1s; }
.card.send { flex:0 0 104px; max-width:104px; height:104px; background: linear-gradient(#ff9a7a, #d1503a 60%, #9e3424); border-color:#4a1308; }
.card img { position:absolute; left:2px; right:2px; top:0; bottom:16px; width:calc(100% - 4px); height:calc(100% - 16px); object-fit:contain; pointer-events:none; }
.card .nm { position:absolute; left:0; right:0; bottom:16px; font-size:10px; text-align:center; white-space:normal; line-height:12px; min-height:24px; padding:0 2px; }
.card.send .nm { overflow-wrap:normal; height:26px; display:flex; align-items:center; justify-content:center; }
.card.send .cost { font-size:12px; white-space:nowrap; }
.card.send .inc { min-width:34px; text-align:center; font-variant-numeric:tabular-nums; }
.card img { bottom:40px; height:calc(100% - 40px); }
.card .cost { position:absolute; left:50%; bottom:-7px; transform:translateX(-50%); display:flex; align-items:center; gap:3px; padding: 1px 8px 1px 3px; border-radius:11px; background:#1a0e05; border:2px solid var(--gold2); font-size:13px; }
.card .inc { position:absolute; right:-4px; top:-6px; font-size:10px; padding:1px 5px; border-radius:8px; background:#2fae33; border:2px solid #0a3d0c; }
.card .n { position:absolute; left:-4px; top:-6px; font-size:10px; padding:1px 5px; border-radius:8px; background:#333; border:2px solid #000; }
.card.on { transform: translateY(-5px); box-shadow: 0 0 0 3px #fff, 0 0 14px 4px #fff8, 0 5px 0 #0008; }
.card.poor .cost { color:#ff7b6b; }
.card.poor img { filter: saturate(.5) brightness(.8); }
.card .uses { position:absolute; top:4px; left:2px; right:2px; font-size:11px; line-height:15px; text-align:center; color:#fff4cd; }
.card .remover-icon { position:absolute; top:25px; left:0; right:0; font-size:25px; line-height:30px; text-align:center; }
.hint { position:absolute; left:10px; right:10px; bottom:100%; margin-bottom:6px; font-size:12px; text-align:center; pointer-events:none; }
.hint:empty { display:none; }
.hint span { display:inline-block; padding:3px 10px; border-radius:10px; background:#000b; }

/* ---- tower popup ---- */
#popup { position:absolute; transform: translate(-50%, -100%); display:none; flex-direction:column; align-items:stretch; gap:4px; padding:7px; border-radius:12px; width:190px; min-width:0; max-width:calc(100% - 12px); overflow-wrap:anywhere; overflow-y:auto; overscroll-behavior:contain; touch-action:pan-y;
  background: linear-gradient(#5a3b1f, #2c1a0b); border:3px solid #120802; box-shadow: inset 0 0 0 2px #8a5a2a, 0 4px 10px #0008; }
#popup.on { display:flex; }
#popup .h { font-size:13px; text-align:center; }
#popup .st { font-size:10px; text-align:center; color:#f3dfb8; }
#popup button { font: inherit; font-size:13px; font-weight:900; color:#fff; padding:6px 8px; min-height:44px; flex-shrink:0; border-radius:10px; border:2px solid #000; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:4px; text-shadow:0 1px 0 #000; }
#popup button:focus-visible { outline:3px solid #fff1ce; outline-offset:1px; }
#popup .up { background: linear-gradient(#64d85a, #2a8f2a); }
#popup .up[disabled] { filter: grayscale(.7) brightness(.8); }
#popup .sell { background: linear-gradient(#e2584a, #9a2a1f); }

/* ---- spectate ---- */
#watching { position:absolute; left:50%; transform:translateX(-50%); display:none; width:max-content; max-width:calc(100% - 16px); overflow-wrap:anywhere; text-align:center; font-size:12px; padding:4px 12px; border-radius:12px; background:#000b; border:2px solid #fff6; cursor:pointer; }
#watching.on { display:block; }

/* ---- player stats ---- */
#stats-toggle { display:block; width:100%; min-height:44px; margin-top:4px; font:inherit; font-size:12px; padding:8px 10px; color:#fff1ce; background:linear-gradient(#43504a,#202d28); border:2px solid #c6a363; border-radius:6px; cursor:pointer; }
#stats-shell { display:none; position:fixed; inset:0; padding:16px 12px; background:#0009; align-items:center; justify-content:center; z-index:7; }
#stats-shell.open { display:flex; }
#stats-panel { width:100%; max-width:420px; max-height:100%; overflow:auto; overscroll-behavior:contain; touch-action:pan-y; padding:14px; background:linear-gradient(#5a3b1f,#2c1a0b); border:3px solid #120802; border-radius:14px; box-shadow:inset 0 0 0 2px #8a5a2a; }
.stats-heading { display:flex; align-items:center; justify-content:space-between; gap:12px; margin-bottom:12px; }
.stats-heading h2 { margin:0; font-size:20px; }
#stats-close { font:inherit; font-size:14px; color:#fff; background:#684829; border:2px solid #000; border-radius:8px; padding:7px 10px; cursor:pointer; }
#stats-web-toggle { display:none; }
.stats-player { padding:10px 0; border-top:1px solid #b38b5a; }
.stats-player h3 { font-size:15px; margin:0 0 6px; overflow-wrap:anywhere; color:var(--gold); }
.stats-income { font-size:13px; margin-bottom:8px; }
.stats-counts { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:6px 12px; font-size:12px; }
.stats-counts div { display:flex; justify-content:space-between; align-items:flex-start; gap:6px; min-width:0; }
.stats-counts span { min-width:0; overflow-wrap:anywhere; }
.stats-counts b { flex:none; font-variant-numeric:tabular-nums; }
.card.setup-locked { filter:saturate(.55); }
/* Reserve a side strip only while the live maps are open. */
#maps-toggle:hover { background:linear-gradient(#586653,#2b3d30); }
#maps-toggle:focus-visible, .player-map:focus-visible { outline:3px solid #fff1ce; outline-offset:2px; }
#maps-toggle[aria-expanded="true"] { border-color:var(--gold); }
#player-maps { position:absolute; right:8px; width:90px; display:grid; gap:6px; grid-template-columns:minmax(0,1fr); align-content:start; padding:4px; overflow-y:auto; overscroll-behavior:contain; touch-action:pan-y; background:linear-gradient(#43504a,#202d28); border:2px solid #c6a363; border-radius:6px; pointer-events:auto; }
#player-maps[hidden] { display:none; }
.player-map { display:flex; flex-direction:column; align-items:center; min-width:0; padding:3px 2px; border:1px solid #a68a58; border-radius:4px; color:#fff1ce; background:#1a2926ed; font:inherit; cursor:pointer; touch-action:pan-y; }
.player-map.active { border-color:#ffe27a; box-shadow:inset 0 0 0 1px #ffe27a; }
.player-map .map-name { width:100%; height:36px; font-size:10px; line-height:12px; font-weight:900; overflow:hidden; overflow-wrap:anywhere; text-align:center; }
.player-map .map-name { height:auto; min-height:24px; flex:1; overflow:visible; }
.player-map canvas { position:static; inset:auto; display:block; flex:none; width:55px; height:75px; max-width:100%; background:#bdab7e; pointer-events:none; }
.player-map .map-count { width:100%; height:12px; line-height:12px; font-size:9px; white-space:nowrap; text-align:center; }
#watching { left:152px; right:8px; width:auto; max-width:none; transform:none; padding:5px 7px; font-size:10px; line-height:13px; border-radius:4px; }
@media (min-width:600px) {
  .player-map canvas { width:55px; height:75px; }
  .player-map .map-name { font-size:11px; }
}
@media (min-width:1000px) {
  #hud { --stats-space:280px; }
  #hud.web-stats-hidden { --stats-space:0px; }
  #top { left:8px; right:8px; padding:calc(env(safe-area-inset-top,0px) + 4px) max(112px,calc(var(--appfold-menu-inset-right,0px) + 112px)) 4px 72px; grid-template-columns:minmax(0,1fr) 64px minmax(0,1fr); gap:8px; }
  #top .seat { flex:0 1 66px; }
  #top .seat .pf { width:36px; }
  #top .seat .tag { height:10px; line-height:8px; }
  #top .seat:not(:has(.tag)) { padding-top:10px; }
  #game-menu { width:64px; }
  #top #game-menu { position:absolute; left:0; top:calc(env(safe-area-inset-top,0px) + 12px); }
  #tray { left:8px; right:auto; top:var(--arena-top,79px); bottom:8px; width:216px; padding:0; }
  #tray .frame { height:100%; display:flex; flex-direction:column; border-radius:8px; padding:10px; }
  #tray .row1 { flex-wrap:wrap; gap:8px; flex:none; }
  #tray .goldb { font-size:16px; }
  #tray .pips { flex-basis:80px; }
  #tray .tabs { width:100%; }
  #tray .tab[data-tab] { flex:1; text-align:center; min-height:36px; }
  #tray .tower-groups { flex-wrap:wrap; overflow:visible; flex:none; padding:2px 0 8px; }
  #tray .tower-groups button { flex:1 0 30%; min-width:0; }
  #tray .cards { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:16px 10px; align-content:start; overflow:auto; padding:10px 5px 14px; touch-action:pan-y; scrollbar-width:thin; overscroll-behavior:contain; }
  #tray .card, #tray .card:not(.send), #tray .card.send { width:100%; max-width:none; min-width:0; height:104px; border-radius:8px; }
  #tray .hint { position:fixed; top:var(--arena-top,79px); bottom:auto; left:232px; right:calc(var(--stats-space) + 12px); margin-bottom:0; }
  #player-maps { right:calc(var(--stats-space) + 8px); }
  #watching { right:calc(var(--stats-space) + 8px); }
  #stats-web-toggle { display:block; position:absolute; right:max(12px,calc(var(--appfold-menu-inset-right,0px) + 8px)); top:calc(env(safe-area-inset-top,0px) + 12px); min-height:44px; padding:8px 12px; font:inherit; font-size:12px; color:#fff1ce; background:linear-gradient(#43504a,#202d28); border:2px solid #c6a363; border-radius:6px; cursor:pointer; }
  #stats-web-toggle:focus-visible { outline:3px solid #fff1ce; outline-offset:2px; }
  #stats-close { min-height:44px; }
  #stats-shell { display:flex; inset:var(--arena-top,79px) 10px 8px auto; width:260px; padding:0; background:none; align-items:stretch; }
  #hud.web-stats-hidden #stats-shell { display:none; }
  #stats-panel { max-width:none; }
  .stats-heading { gap:6px; }
  .stats-heading h2 { font-size:18px; }
  #stats-panel { padding:10px; border-radius:8px; }
}
`;
const el = (r, e, t) => {
  let n = document.createElement(r);
  return e && (n.className = e), t !== void 0 && (n.innerHTML = t), n;
};
const clock = r => (r = Math.max(0, Math.floor(r)), `${Math.floor(r / 60)}:${String(r % 60).padStart(2, "0")}`);
const hexColor = r => "#" + r.toString(16).padStart(6, "0");
export const Hud = class {
  constructor(e, t, sound) {
    this.thumbs = e, this.h = t;
    let n = el("style");
    n.textContent = HUD_CSS, document.head.appendChild(n);
    let i = this.root = el("div");
    i.id = "hud", i.innerHTML = `
      <div id="top"><details id="game-menu" class="hx"><summary class="txt">Menu</summary><div class="menu-actions"><button id="maps-toggle" type="button" class="txt" aria-controls="player-maps" aria-expanded="false">Maps</button><button id="stats-toggle" type="button" class="txt" aria-controls="stats-shell" aria-expanded="false">Stats</button><fieldset id="sound-settings"><legend>Sound</legend><label class="sound-mute" for="sound-muted"><input id="sound-muted" type="checkbox">Mute sounds</label><div class="sound-volume-label"><label for="sound-volume">Volume</label><output id="sound-volume-value" for="sound-volume"></output></div><input id="sound-volume" class="sound-level" type="range" min="0" max="100" step="1"><div class="sound-volume-label"><label for="sound-effects">Effects</label><output id="sound-effects-value" for="sound-effects"></output></div><input id="sound-effects" class="sound-level" type="range" min="0" max="100" step="1"><div class="sound-volume-label"><label for="sound-music">Music</label><output id="sound-music-value" for="sound-music"></output></div><input id="sound-music" class="sound-level" type="range" min="0" max="100" step="1"></fieldset><button id="exit-game" type="button" class="txt"><span class="exit-symbol" aria-hidden="true">&larr;</span>Exit Game</button></div></details><div class="seats l"></div><div id="clock"><div class="t txt">0:00</div><div class="w txt"></div></div><div class="seats r"></div></div>
      <button id="stats-web-toggle" type="button" class="hx txt" aria-controls="stats-shell" aria-expanded="true">Hide Stats</button>
      <dialog id="exit-confirm" aria-labelledby="exit-confirm-title"><h2 id="exit-confirm-title" class="txt">Are you sure you want to exit the game?</h2><div class="actions"><button id="exit-confirm-cancel" type="button" autofocus>Cancel</button><button id="exit-confirm-yes" type="button">Exit Game</button></div></dialog>
      <div id="player-maps" aria-label="Live player maps" hidden></div>
      <div id="stats-shell" class="hx"><section id="stats-panel" aria-label="Game stats"><div class="stats-heading"><h2 class="txt">Game stats</h2><button id="stats-close" class="txt">Hide</button></div><div id="stats-content"></div></section></div>
      <div id="feed"></div>
      <div id="banner" class="txt"></div>
      <div id="watching" class="hx txt"></div>
      <div id="popup" class="hx"></div>
      <div id="tray"><div class="frame hx">
        <div class="row1">
          <div class="goldb txt"><span class="coin"></span><span class="g">0</span></div>
          <div class="pips"><div class="row"></div><div class="lbl txt"></div></div>
          <div class="tabs"><div class="tab txt on" data-tab="build">Build</div><div class="tab txt" data-tab="send">Send</div></div>
        </div>
        <div class="tower-groups" aria-label="Tower category">
          <button type="button" class="tab txt on" data-group="Damage" aria-pressed="true">Damage</button>
          <button type="button" class="tab txt" data-group="Splash" aria-pressed="false">Splash</button>
          <button type="button" class="tab txt" data-group="Control" aria-pressed="false">Control</button>
          <button type="button" class="tab txt" data-group="Support" aria-pressed="false">Support</button>
          <button type="button" class="tab txt" data-group="Rocks" aria-pressed="false">Rocks</button>
        </div>
        <div class="cards"></div>
      </div><div class="hint txt"></div></div>`, document.body.appendChild(i), this.q = a => i.querySelector(a), this.tab = "build", this.sel = null;
    this.towerGroup = "Damage";
    for (let a of i.querySelectorAll("[data-tab]")) a.onclick = () => this.setTab(a.dataset.tab);
    for (let a of i.querySelectorAll("[data-group]")) a.onclick = () => {
      this.towerGroup = a.dataset.group;
      for (const button of i.querySelectorAll("[data-group]")) {
        const active = button === a;
        button.classList.toggle("on", active);
        button.setAttribute("aria-pressed", String(active));
      }
      this.select(null);
      this.h.tab && this.h.tab(this.tab);
      this.makeCards();
    };
    let s = this.q(".pips .row");
    for (let a = 0; a < 10; a++) s.appendChild(el("div", "p"));
    this.q("#watching").onclick = () => this.h.watch(null), this.makeCards(), this.seatEls = new Map();
    this.q("#stats-toggle").onclick = () => {
      this.q("#game-menu").open = false;
      this.showStats(window.innerWidth >= 1000 ? this.root.classList.contains("web-stats-hidden") : true);
    };
    this.q("#stats-web-toggle").onclick = () => this.showStats(this.root.classList.contains("web-stats-hidden"));
    this.q("#maps-toggle").onclick = () => {
      this.q("#game-menu").open = false;
      this.showMaps(this.q("#player-maps").hidden);
      this.q("#game-menu summary").focus();
    };
    const gameMenu = this.q("#game-menu"),
      exitDialog = this.q("#exit-confirm");
    const mute = this.q("#sound-muted"),
      levels = ["volume", "effects", "music"].map(part => [part, this.q(`#sound-${part}`), this.q(`#sound-${part}-value`)]);
    const refreshSound = () => {
      mute.checked = sound.muted;
      for (const [part, input, output] of levels) {
        input.value = String(sound[part]);
        output.value = `${sound[part]}%`;
        input.setAttribute("aria-valuetext", `${sound[part]}%`);
      }
    };
    refreshSound();
    mute.onchange = () => {
      sound.setMuted(mute.checked);
      refreshSound();
    };
    for (const [part, input] of levels) input.oninput = () => {
      sound.setLevel(part, Number(input.value));
      refreshSound();
    };
    this.q("#exit-game").onclick = () => {
      gameMenu.open = false;
      if (!exitDialog.open) exitDialog.showModal();
    };
    this.q("#exit-confirm-cancel").onclick = () => exitDialog.close();
    this.q("#exit-confirm-yes").onclick = () => {
      if (!exitDialog.open) return;
      exitDialog.close();
      leaveMatch();
    };
    exitDialog.addEventListener("close", () => {
      if (this.root.style.display !== "none") gameMenu.querySelector("summary").focus();
    });
    exitDialog.addEventListener("click", event => {
      const rect = exitDialog.getBoundingClientRect();
      if (event.target === exitDialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) exitDialog.close();
    });
    document.addEventListener("pointerdown", event => {
      if (gameMenu.open && !gameMenu.contains(event.target)) gameMenu.open = false;
    }, {
      capture: true
    });
    this.q("#stats-close").onclick = () => this.showStats(false);
    this.q("#stats-shell").onclick = event => {
      if (event.target === this.q("#stats-shell")) this.showStats(false);
    };
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && this.root.style.display !== "none") {
        if (exitDialog.open) return;
        if (gameMenu.open) {
          gameMenu.open = false;
          gameMenu.querySelector("summary").focus();
        } else if (this.h.clearBuild()) {
          event.preventDefault();
        } else if (!this.q("#player-maps").hidden) this.showMaps(false);else this.showStats(false);
      }
    });
    this.mapEls = new Map();
    this.mapNextDraw = 0;
  }
  maps(match, shownSeat) {
    const container = this.q("#player-maps");
    if (container.hidden) return;
    const rivals = match.seats.filter(seat => seat.seat !== match.mySeat);
    const signature = JSON.stringify(rivals.map(seat => [seat.seat, seat.name, seat.color, seat.out]));
    if (signature !== this.mapSignature) {
      this.mapSignature = signature;
      this.mapEls.clear();
      container.replaceChildren();
      for (const seat of rivals) {
        const button = el("button", "player-map");
        button.type = "button";
        button.dataset.seat = seat.seat;
        const name = el("span", "map-name");
        name.textContent = seat.name;
        const canvas = document.createElement("canvas");
        canvas.width = 110;
        canvas.height = 150;
        canvas.setAttribute("aria-hidden", "true");
        const count = el("span", "map-count");
        button.append(name, canvas, count);
        button.onclick = () => this.h.watch(seat.seat);
        container.append(button);
        this.mapEls.set(seat.seat, {
          button,
          canvas,
          count,
          ctx: canvas.getContext("2d")
        });
      }
      this.mapNextDraw = 0;
    }
    const now = performance.now();
    for (const [seat, map] of this.mapEls) {
      const active = seat === shownSeat;
      map.button.classList.toggle("active", active);
      map.button.setAttribute("aria-pressed", String(active));
    }
    if (now < this.mapNextDraw) return;
    this.mapNextDraw = now + 100;
    for (const seat of rivals) {
      const map = this.mapEls.get(seat.seat),
        ctx = map.ctx;
      const snap = match.snaps.get(seat.seat);
      const towers = (snap?.towers || []).map(([c, r, type, lvl]) => ({
        c,
        r,
        type,
        lvl
      }));
      const creeps = snap ? interpolateCreeps(snap, match.now()) : [];
      ctx.fillStyle = "#c7b786";
      ctx.fillRect(0, 0, 110, 150);
      ctx.strokeStyle = "#ae9b70";
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      for (let c = 1; c < 11; c++) {
        ctx.moveTo(c * 10, 0);
        ctx.lineTo(c * 10, 150);
      }
      for (let r = 1; r < 15; r++) {
        ctx.moveTo(0, r * 10);
        ctx.lineTo(110, r * 10);
      }
      ctx.stroke();
      ctx.fillStyle = "#687268";
      const removed = new Set(snap?.cur.rm || []);
      for (const cell of arenaRockCells(match.obstacles, snap?.cur)) ctx.fillRect(cell % 11 * 10 + 1, Math.floor(cell / 11) * 10 + 1, 8, 8);
      for (const tower of towers) {
        ctx.fillStyle = tower.type === "mine" ? "#e4ab27" : ["drum", "totem"].includes(tower.type) ? "#8861b1" : "#286bb5";
        ctx.fillRect(tower.c * 10 + 1, tower.r * 10 + 1, 8, 8);
        ctx.strokeStyle = "#173954";
        ctx.lineWidth = 1;
        ctx.strokeRect(tower.c * 10 + 1, tower.r * 10 + 1, 8, 8);
      }
      ctx.fillStyle = "#4d9553";
      ctx.fillRect(START.c * 10, 0, 10, 3);
      ctx.fillStyle = "#f6edbe";
      ctx.fillRect(GOAL.c * 10, 147, 10, 3);
      for (const creep of creeps) {
        ctx.beginPath();
        ctx.arc(Math.max(3.2, Math.min(106.8, creep.x * 10)), Math.max(3.2, Math.min(146.8, creep.y * 10)), 3.2, 0, Math.PI * 2);
        ctx.fillStyle = creep.dying ? "#777777" : "#ee442e";
        ctx.fill();
        ctx.strokeStyle = "#fff3d4";
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      const live = creeps.filter(creep => !creep.dying).length;
      map.count.textContent = seat.out !== null ? "Out" : live + (live === 1 ? " creep" : " creeps");
      const description = seat.name + ": " + towers.length + " buildings, " + live + " creatures";
      map.button.title = description;
      map.button.setAttribute("aria-label", description + ". Watch player.");
      map.button.dataset.buildings = towers.length;
      map.button.dataset.creatures = live;
    }
  }
  showStats(open) {
    if (window.innerWidth >= 1000) {
      this.root.classList.toggle("web-stats-hidden", !open);
      this.q("#stats-web-toggle").textContent = open ? "Hide Stats" : "Show Stats";
      this.q("#stats-web-toggle").setAttribute("aria-expanded", String(open));
      this.q("#stats-toggle").textContent = open ? "Hide Stats" : "Stats";
      this.h.layout && this.h.layout();
    } else this.q("#stats-shell").classList.toggle("open", open);
    this.q("#stats-toggle").setAttribute("aria-expanded", String(open));
    (open ? this.q("#stats-close") : this.q(window.innerWidth >= 1000 ? "#stats-web-toggle" : "#game-menu summary")).focus();
  }
  showMaps(open) {
    this.q("#player-maps").hidden = !open;
    this.q("#maps-toggle").setAttribute("aria-expanded", String(open));
    this.q("#maps-toggle").textContent = open ? "Hide maps" : "Maps";
    this.mapNextDraw = 0;
    if (!open) this.q("#game-menu summary").focus();
    this.h.layout && this.h.layout();
  }
  stats(match) {
    const html = match.seats.map(seat => `<section class="stats-player"><h3 class="txt">${escapeHtml(seat.name)}${seat.seat === match.mySeat ? " (you)" : ""}</h3><div class="stats-income txt">Income +${seat.seat === match.mySeat && match.field ? match.field.income : seat.income ?? START_INCOME}</div><div class="stats-income txt">Creatures sent</div><div class="stats-counts txt">${UNIT_KEYS.map(key => `<div><span>${escapeHtml(UNITS[key].name)}</span><b>${seat.sentByType?.[key] || 0}</b></div>`).join("")}</div></section>`).join("");
    if (html !== this.statsHtml) {
      this.statsHtml = html;
      this.q("#stats-content").innerHTML = html;
    }
  }
  bounds() {
    const maps = this.q("#player-maps");
    const header = this.q("#top").getBoundingClientRect(),
      watching = this.q("#watching");
    const wide = window.innerWidth >= 1000,
      left = wide ? this.q("#tray").getBoundingClientRect().right + 8 : 0;
    const statsRight = wide && !this.root.classList.contains("web-stats-hidden") ? window.innerWidth - this.q("#stats-shell").getBoundingClientRect().left + 10 : 0;
    this.q("#stats-close").textContent = wide ? "Hide" : "Close";
    this.q("#stats-toggle").setAttribute("aria-expanded", String(wide ? !this.root.classList.contains("web-stats-hidden") : this.q("#stats-shell").classList.contains("open")));
    this.root.style.setProperty("--header-height", header.bottom + "px");
    this.root.style.setProperty("--arena-top", header.bottom + 6 + "px");
    watching.style.top = header.bottom + 6 + "px";
    watching.style.left = left + 8 + "px";
    const top = Math.max(header.bottom, watching.classList.contains("on") ? watching.getBoundingClientRect().bottom : 0) + 6;
    const bottom = wide ? 8 : window.innerHeight - this.q("#tray").getBoundingClientRect().top;
    maps.style.top = top + "px";
    maps.style.bottom = bottom + 8 + "px";
    return {
      top,
      bottom,
      left,
      right: statsRight + (maps.hidden ? 0 : 104)
    };
  }
  show(e) {
    this.root.style.display = e ? "" : "none";
    if (!e) {
      this.q("#game-menu").open = false;
      this.q("#exit-confirm").close();
      this.q("#stats-shell").classList.remove("open");
      this.root.classList.remove("web-stats-hidden");
      this.q("#stats-web-toggle").textContent = "Hide Stats";
      this.q("#stats-web-toggle").setAttribute("aria-expanded", "true");
      this.q("#stats-toggle").textContent = "Stats";
      this.q("#stats-toggle").setAttribute("aria-expanded", "false");
      this.showMaps(false);
    }
  }
  setTab(e) {
    this.tab = e;
    for (let t of this.root.querySelectorAll("[data-tab]")) t.classList.toggle("on", t.dataset.tab === e);
    this.select(null), this.makeCards(), this.h.tab && this.h.tab(e);
    this.h.layout && this.h.layout();
  }
  makeCards() {
    let e = this.q(".cards");
    this.q(".tower-groups").hidden = this.tab !== "build";
    e.innerHTML = "", this.cards = new Map();
    e.scrollLeft = 0;
    let t = this.tab === "build" ? TOWER_KEYS.filter(key => TOWERS[key].category === this.towerGroup) : UNIT_KEYS;
    if (this.tab === "build" && this.towerGroup === "Rocks") t = ["rock", "rockRemover"];
    for (let n of t) {
      let i = el("button", "card txt" + (this.tab === "send" ? " send" : ""));
      i.type = "button";
      i.dataset.unit = n;
      if (this.tab === "build") {
        let s = buildSpec(n);
        i.title = `${s.name}: ${s.blurb}`;
        i.setAttribute("aria-label", `${s.name}, ${s.lv[0].cost} gold. ${s.blurb}`);
        i.innerHTML = `${n === "rockRemover" ? '<div class="uses">5 of 5 left</div><div class="remover-icon" aria-hidden="true">&#9935;</div>' : n === "rock" ? '<div class="remover-icon" aria-hidden="true">&#129704;</div>' : `<img src="${this.thumbs.towers[n]}">`}<div class="nm">${s.name}</div><div class="cost"><span class="coin s"></span>${s.lv[0].cost}</div>`;
      } else {
        let s = UNITS[n];
        i.title = `${s.name}: ${s.cost} gold, +${s.inc} income. ${s.hp} health, ${s.speed} speed, ${s.armor} armour, ${s.lives} lives per escape.${s.description ? " " + s.description : ""}${s.inc < s.cost / 10 ? " Exceptional power; reduced income return." : ""}`;
        i.setAttribute("aria-label", i.title);
        i.innerHTML = `<img src="${this.thumbs.units[n]}"><div class="nm">${s.name}</div><div class="cost"><span class="coin s"></span>${s.cost}</div><div class="inc">+${s.inc}</div>${s.n > 1 ? `<div class="n">\xD7${s.n}</div>` : ""}`;
      }
      i.onclick = s => {
        s.stopPropagation(), this.h.card(this.tab, n);
      }, e.appendChild(i), this.cards.set(n, i);
    }
  }
  select(e) {
    this.sel = e;
    for (let [t, n] of this.cards) n.classList.toggle("on", t === e);
  }
  hint(e) {
    this.q(".hint").innerHTML = e ? `<span>${escapeHtml(e)}</span>` : "";
  }
  update({
    T: e,
    field: t,
    phase: n
  }) {
    let i = this.q("#clock .t");
    if (i.textContent = n === "count" ? clock(Math.ceil(Math.max(0, -e))) : clock(e), t) {
      this.q(".goldb .g").textContent = Math.floor(t.gold);
      this.q(".goldb .g").toggleAttribute("data-large", String(Math.floor(t.gold)).length > 4);
      let s = n === "play" ? e % INCOME_PERIOD / INCOME_PERIOD : 0,
        a = Math.floor(s * 10 + 1e-6),
        o = this.q(".pips .row").children;
      for (let d = 0; d < 10; d++) o[d].classList.toggle("on", d < a);
      this.q(".pips .lbl").innerHTML = n === "count" ? `Income <b>+${t.income}</b>` : `Income <b>+${t.income}</b> in ${Math.ceil(INCOME_PERIOD - e % INCOME_PERIOD)}s`;
      for (let [d, f] of this.cards) if (this.tab === "build") {
        f.classList.toggle("poor", t.gold < buildSpec(d).lv[0].cost);
        if (d === "rockRemover") {
          const left = Math.max(0, 5 - t.rockRemovals);
          f.querySelector(".uses").textContent = `${left} of 5 left`;
          f.setAttribute("aria-label", `Rock Remover, 50 gold, ${left} of 5 uses left. Removes only the rock you build on.`);
          f.setAttribute("aria-disabled", String(!left || t.gold < 50 || t.dead));
          f.classList.toggle("poor", !left || t.gold < 50);
        }
      } else {
        let g = UNITS[d];
        f.classList.toggle("poor", t.gold < g.cost);
        f.classList.toggle("setup-locked", n === "count");
        f.setAttribute("aria-disabled", String(n !== "play" || t.gold < g.cost || t.dead));
      }
      this.q("#clock .w").textContent = n === "count" ? "Setup" : "Live";
      this.q("#clock").title = n === "count" ? "Building setup: sends locked until the countdown ends" : "Game time";
    }
  }
  seats(e, t) {
    let n = e.mySeat,
      i = [...e.seats];
    if (n) {
      let l = i.findIndex(h => h.seat === n);
      i.push(...i.splice(0, l));
    }
    let s = e.seats.map(l => l.seat),
      a = this.q(".seats.l"),
      o = this.q(".seats.r");
    const present = new Set(s);
    for (const [seat, element] of this.seatEls) if (!present.has(seat)) {
      element.remove();
      this.seatEls.delete(seat);
    }
    let c = Math.ceil(i.length / 2);
    const positions = new Map([[a, 0], [o, 0]]);
    i.forEach((l, h) => {
      const parent = h >= c ? o : a;
      let d = this.seatEls.get(l.seat);
      if (!d) {
        d = el("div", "seat hx");
        d.innerHTML = '<div class="pf player-portrait" role="img" aria-label="Player portrait"></div><div class="hp"><i></i><b></b></div><div class="nm txt"></div>';
        d.onclick = () => this.h.watch(l.seat);
        this.seatEls.set(l.seat, d);
      }
      d.style.setProperty("--c", hexColor(l.color));
      playerPortrait(d.querySelector(".pf"), t[l.seat] || "");
      const name = d.querySelector(".nm");
      if (name.textContent !== l.name) name.textContent = l.name;
      d.title = l.name;
      d.setAttribute("aria-label", "Watch " + l.name);
      const position = positions.get(parent);
      if (parent.children[position] !== d) parent.insertBefore(d, parent.children[position] || null);
      positions.set(parent, position + 1);
    }), this.ringIds = s;
  }
  lives(e, t, n, i) {
    for (let [s, a] of this.seatEls) {
      let o = e.seatOf(s),
        c = t(s);
      a.querySelector(".hp i").style.width = Math.max(0, c / 20 * 100) + "%", a.querySelector(".hp b").textContent = c, a.classList.toggle("out", !!o && o.out !== null), a.classList.toggle("watch", s === n);
      let l = a.querySelector(".tag"),
        h = s === e.mySeat ? "you" : i && i.includes(s) ? "target" : null;
      if (!h) {
        l && l.remove();
        continue;
      }
      l || (l = el("div", "tag txt"), a.appendChild(l)), l.className = "tag txt " + h, l.innerHTML = h === "you" ? "YOU" : '<span class="target-icon">\u2694 </span>TARGET';
    }
  }
  watching(e) {
    let t = this.q("#watching");
    t.classList.toggle("on", !!e), e && (t.textContent = `Watching ${e} \xB7 tap to go back`);
  }
  banner(e, t, n = 1800) {
    let i = this.q("#banner");
    i.innerHTML = escapeHtml(e) + (t ? `<small>${escapeHtml(t)}</small>` : ""), i.classList.add("on"), clearTimeout(this.bt), this.bt = setTimeout(() => i.classList.remove("on"), n);
  }
  toast(e) {
    let t = this.q("#feed");
    this.positionFeed();
    let n = t.lastElementChild;
    if (n && n.dataset.html === e) {
      let s = (+n.dataset.n || 1) + 1;
      n.dataset.n = s, n.innerHTML = e + ` \xD7${s}`, n.style.animation = "none", n.offsetWidth, n.style.animation = "", clearTimeout(n._t), n._t = setTimeout(() => n.remove(), 3300);
      this.positionFeed();
      return;
    }
    let i = el("div", "txt", e);
    for (i.dataset.html = e, i._t = setTimeout(() => i.remove(), 3300), t.appendChild(i); t.children.length > 3;) t.firstChild.remove();
    this.positionFeed();
  }
  positionFeed() {
    let feed = this.q("#feed"),
      popup = this.q("#popup");
    let top = this.bounds().top + 6;
    if (popup.classList.contains("on")) {
      let r = popup.getBoundingClientRect();
      top = r.bottom + 6 + feed.offsetHeight <= window.innerHeight - this.bounds().bottom - 6 ? Math.max(top, r.bottom + 6) : Math.max(top, r.top - feed.offsetHeight - 6);
    }
    feed.style.top = top + "px";
  }
  pop(e, t, n, i) {
    let s = el("div", "pop", escapeHtml(n));
    s.style.left = e + "px", s.style.top = t + "px", s.style.color = i || "#ffd04d", this.root.appendChild(s), setTimeout(() => s.remove(), 1e3);
  }
  popup(e, t, n) {
    let i = this.q("#popup");
    if (!t) {
      i.classList.remove("on");
      this.positionFeed();
      return;
    }
    let s = TOWERS[t.type],
      a = s.lv[t.lvl],
      o = s.lv[t.lvl + 1],
      c = t.type === "mine" ? 0 : Math.floor(t.spent * 0.7);
    i.innerHTML = `<div class="h txt">${s.name} \xB7 Lv ${t.lvl + 1}</div><div class="st txt">${escapeHtml(towerLevelLabel(a))}</div>` + (o ? `<div class="st txt">Next: ${escapeHtml(towerLevelLabel(o))}</div><button class="up"${n.gold < o.cost ? " disabled" : ""}>Upgrade <span class="coin s"></span>${o.cost}</button>` : '') + `<button class="sell">${t.type === "mine" ? `Remove mine (-${a.income} income)` : `Sell +${c}`}</button>`;
    let l = i.querySelector(".up");
    l && (l.onclick = f => {
      f.stopPropagation(), this.h.upgrade(t);
    }), i.querySelector(".sell").onclick = f => {
      f.stopPropagation(), this.h.sell(t);
    }, i.classList.add("on");
    this.positionPopup(e);
    this.positionFeed();
  }
  positionPopup(e) {
    const popup = this.q("#popup");
    if (!popup.classList.contains("on")) return;
    const bounds = this.bounds();
    const right = window.innerWidth - bounds.right - 6;
    const top = bounds.top + 4;
    const bottom = window.innerHeight - bounds.bottom - 8;
    const left = bounds.left + 6;
    popup.style.width = Math.max(100, Math.min(190, right - left)) + "px";
    popup.style.maxHeight = Math.max(44, bottom - top) + "px";
    const width = popup.offsetWidth,
      height = popup.offsetHeight;
    popup.style.left = Math.max(left + width / 2, Math.min(right - width / 2, e.x)) + "px";
    popup.style.top = Math.max(top + height, Math.min(bottom, e.y - 10 - height >= top ? e.y - 10 : e.y + 70 + height)) + "px";
  }
};
export function escapeHtml(r) {
  return String(r).replace(/[&<>"']/g, e => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[e]);
}
