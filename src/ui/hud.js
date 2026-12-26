// The in-match HUD: build and send bars, the other players' arenas, gold,
// lives and the end screen.
import { START, GOAL, UNITS, TOWER_KEYS, TOWERS, ROUND_SECONDS, SEND_KEPT, SETUP_SECONDS, buildAllowance, sendAllowance, sellValue } from "../rules/config.js";
import { playerPortrait, unitFace } from "../render/face-thread.js";
import { unitPicture } from "../render/unit-portrait.js";
import { arenaRockCells, buildSpec } from "../rules/catalog.js";
import { TRAP, towerFacts, towerCombos } from "../rules/towers.js";
import { SEND_KEYS, SPELLS, SPELL_KEYS, SPELL_COST, TRAINING, lookOf, packSize, spellAmount, trainedLevel, trainingCost, unitStats } from "../rules/training.js";
import { soloWave, waveCounts } from "../rules/waves.js";
import { RESEARCH, RESEARCH_BRANCHES, missingFor, towerUnlocked } from "../rules/research.js";
import { interpolateCreeps } from "../net/snapshot.js";
import { leaveMatch } from "../../index.jsx";
import { patch } from "./patch.js";
import { WaveQueue } from "./wave-queue.js";
import { soundSettings, bindSoundSettings } from "./sound-settings.js";
const HUD_CSS = `
#hud { position:fixed; inset:0; pointer-events:none; font-family:var(--plain); color:#fff; user-select:none; -webkit-user-select:none; }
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
.seat .pf { position:relative; width:min(44px, calc(100% - 2px)); aspect-ratio:1; border-radius:9px; border:3px solid #7d524c; background: var(--c);
  box-shadow: 0 0 0 2px var(--ink), 0 4px 0 1px #0006; overflow:hidden; }
.player-portrait { position:relative; overflow:hidden; background:var(--c,#385342); }
.seat .hp { position:relative; width:calc(100% - 4px); height:15px; margin-top:-4px; border-radius:8px; background:var(--plum2); border:2px solid var(--ink); overflow:hidden; box-shadow: 0 2px 0 #0006; }
.seat .hp i { position:absolute; left:0; top:0; bottom:0; background: linear-gradient(#b9d674, #6f9a35); transition: width .3s; }
.seat .hp b { position:absolute; inset:0; font-size:10px; line-height:11px; text-align:center; font-weight:900; text-shadow:0 1px 0 #000; }
.seat .nm { width:100%; font-size:10px; line-height:12px; text-align:center; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:1px; }
.seat.out { filter: grayscale(1) brightness(.7); }
.seat.watch .pf { box-shadow: 0 0 0 2px var(--ink), 0 0 0 5px var(--gold), 0 0 12px 5px #ffd04d99; }
.seat .tag { position:relative; z-index:1; order:-1; width:100%; height:12px; font-size:7px; line-height:10px; text-align:center; padding:0; border-radius:4px; background:#b9333d; border:1px solid var(--ink); white-space:nowrap; }
.seat:has(.tag) { padding-top:0; }
.seat:not(:has(.tag)) { padding-top:12px; }
.seat .tag.you { background:#5f8434; }
#clock { min-width:0; display:flex; flex-direction:column; align-items:center; gap:4px; }
#clock .t { width:100%; }
#clock .t.sign { padding:3px 0 4px; border-width:5px 4px; border-image-width:8px 12px; font-size:18px; font-variant-numeric:tabular-nums; }
#clock .w { width:100%; font-size:9px; line-height:12px; text-align:center; padding:1px; border-radius:5px; background:#291823d9; white-space:nowrap; }
#clock .w:empty { display:none; }
#game-menu { position:relative; z-index:6; width:100%; }
#game-menu summary, #exit-game, #maps-toggle { display:flex; align-items:center; justify-content:center; gap:7px; width:100%; min-height:48px; padding:0 0 2px; font-size:18px; white-space:nowrap; touch-action:manipulation; }
#game-menu summary { flex-direction:column; gap:0; border-width:6px 4px; border-image-width:14px 24px; font-size:12px; line-height:13px; list-style:none; }
#game-menu summary::-webkit-details-marker { display:none; }
#game-menu summary::before { content:"\\2630"; font:900 17px/18px var(--plain); }
#game-menu[open] summary::before { content:"\\2715"; }
#game-menu .menu-actions { position:absolute; top:calc(100% + 6px); left:0; width:260px; max-width:calc(100vw - 16px); max-height:calc(100dvh - 100px); overflow-y:auto; overscroll-behavior:contain; touch-action:pan-y; display:grid; gap:6px; padding:4px; }
#game-menu:not([open]) .menu-actions { display:none; }
/* The match goes on behind its menu: dimmed, never blurred, and still open to taps. */
#game-menu[open]::before { content:""; position:fixed; inset:0; z-index:-1; pointer-events:none; background:radial-gradient(ellipse 90% 70% at 60% 45%,#1b12174d,#1b1217a6); }
#exit-confirm { width:calc(100% - 32px); max-width:380px; max-height:calc(100dvh - 32px); overflow:visible; padding:26px 12px 8px; color:var(--cream); font:inherit; pointer-events:auto; }
#exit-confirm::backdrop { background:radial-gradient(ellipse at 50% 45%,#1b121740,#1b1217c0); -webkit-backdrop-filter:blur(5px); backdrop-filter:blur(5px); }
#exit-confirm h2 { position:absolute; top:-36px; left:14px; right:14px; min-height:50px; display:flex; align-items:center; justify-content:center; font-size:24px; }
#exit-confirm p { margin:4px 0 16px; font-size:16px; line-height:1.4; text-align:center; }
#exit-confirm .actions { display:flex; gap:10px; }
#exit-confirm button { flex:1; min-width:0; min-height:50px; padding:0 0 3px; font-size:19px; touch-action:manipulation; }
#exit-confirm .vine.top { top:-38px; left:-24px; width:80px; height:59px; } #exit-confirm .vine.side { right:-20px; bottom:-14px; }
#exit-game .exit-symbol { font:900 19px/1 var(--plain); }
.seat .tag .target-icon { display:none; }
@media (min-width:600px) {
  #top { grid-template-columns:64px minmax(0,1fr) 64px minmax(0,1fr); gap:8px; }
  #clock .t { font-size:18px; }
  .seat .tag { font-size:8px; }
}

/* ---- banner / toasts ---- */
#banner { position:absolute; left:8px; right:8px; top:32%; text-align:center; font-family:var(--title); font-weight:400; font-size:38px; line-height:1.1; color:var(--cream); text-shadow:0 3px 0 var(--ink), 0 0 4px var(--ink), 0 0 2px var(--ink); overflow-wrap:anywhere; opacity:0; transform: scale(.8); transition: opacity .25s, transform .25s; }
#banner.on { opacity:1; transform: scale(1); }
#banner small { display:block; font-family:var(--plain); font-weight:900; font-size:14px; margin-top:4px; }
#feed { position:absolute; left:8px; right:8px; display:flex; flex-direction:column; align-items:center; gap:4px; }
#feed div { max-width:100%; overflow-wrap:anywhere; text-align:center; font-size:12px; padding:3px 10px; border-radius:7px; color:var(--cream); background:#38222fe6; border:2px solid var(--ink); animation: fd 3.2s forwards; }
@keyframes fd { 0%{opacity:0; transform:translateY(6px)} 8%{opacity:1; transform:none} 80%{opacity:1} 100%{opacity:0} }
.pop { position:absolute; font-size:13px; font-weight:900; animation: up 1s forwards; text-shadow:0 1px 0 #000, 0 0 3px #000; }
@keyframes up { from{ transform:translate(-50%,0); opacity:1 } to{ transform:translate(-50%,-34px); opacity:0 } }

/* ---- tray ---- */
#tray { position:absolute; left:0; right:0; bottom:0; padding-top:0; padding: 0 3px calc(env(safe-area-inset-bottom, 0px) + 3px); }
#tray .frame { position:relative; border-width:14px 11px 10px; border-image-width:18px 15px 15px; border-image-outset:0; padding:5px 5px 0; }
#tray .frame > .vine { z-index:1; } #tray .vine.top { top:-26px; right:-9px; width:88px; height:65px; transform:scaleX(-1); }
.row1 { display:flex; align-items:center; gap:8px; padding: 0 2px 6px; }
.coin { width:20px; height:20px; border-radius:50%; flex:none; background: radial-gradient(circle at 35% 30%, #fff6b0, #ffd04d 40%, #c98a12 75%); border:2px solid #7a4a00; box-shadow: 0 1px 0 #0008; }
.coin.s { width:13px; height:13px; border-width:1.5px; }
.round { flex:1; min-width:0; font-size:12px; line-height:15px; display:flex; align-items:center; gap:6px; }
.round .state { flex:1; min-width:0; }
.round .lbl span,.round .lbl b { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
#ready { flex:none; min-width:52px; min-height:34px; padding:2px 7px; font-size:13px; }
#ready[aria-pressed="true"] { border-image-source:var(--green); }
#ready[hidden] { display:none; }
.round .lbl b { display:block; color:#c6e07f; font-variant-numeric:tabular-nums; }
.round .lbl span { display:block; }
.round .bar { height:9px; margin-top:2px; border-radius:6px; background:#0006; border:1.5px solid var(--ink); overflow:hidden; }
.round .bar i { display:block; height:100%; background:linear-gradient(#b9d674, #6f9a35); }
.round.fight .bar { display:none; }
.round.fight .lbl span { white-space:normal; display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; }
.round.soon .bar i { background:linear-gradient(#ffc46b, #d9622b); }
@media (max-width:360px) {
  .row1 { gap:5px; }
  .tab { padding:0 0 1px; }
}
.tabs { display:flex; flex-shrink:0; gap:4px; }
.tab { font-size:14px; min-height:36px; padding:0 4px 1px; border-width:5px 9px; border-image-width:10px 18px; border-image-source:var(--dark); color:#cdb092; }
.tab.on { border-image-source:var(--green); color:var(--cream); }
.tab[data-tab] { position:relative; min-width:86px; min-height:46px; text-align:center; line-height:15px; }
@media (max-width:430px) { .tab[data-tab] { min-width:0; width:74px; padding-inline:0; white-space:normal; } }
.tab .purse { display:flex; align-items:center; justify-content:center; gap:3px; font-size:15px; color:#fff; font-variant-numeric:tabular-nums; }
.tab .count { position:absolute; left:-10px; top:-11px; z-index:1; min-width:20px; padding:0 4px; font-size:12px; line-height:18px; border-radius:11px; color:#fff; background:#b3372c; border:2px solid var(--ink); }
.tab .count[hidden] { display:none; }
.tab.paid .purse { animation:paid .9s ease-out; }
.solo [data-tab="send"] .purse, .solo #maps-toggle { display:none; }
.solo [data-tab="send"] { padding-left:14px; }
.solo .card.send { cursor:help; }
@keyframes paid { 25% { transform:scale(1.3); color:var(--gold); } }
@media (prefers-reduced-motion:reduce) { .tab.paid .purse { animation:none; } }
.wave { display:flex; align-items:center; gap:6px; padding:0 2px 2px; height:42px; }
.wave[hidden] { display:none; }
.wave .units { flex:1; min-width:0; display:flex; gap:5px; overflow-x:auto; scrollbar-width:none; touch-action:pan-x; }
.wave .units::-webkit-scrollbar { display:none; }
.wave .units p { margin:0; font-size:12px; line-height:13px; white-space:normal; color:var(--cream); }
.wave .unit { flex:none; display:flex; align-items:center; gap:2px; height:36px; padding:0 7px 0 2px; font:inherit; font-size:14px; color:#fff; cursor:pointer; border-radius:9px; background:var(--plum2); border:2px solid #8b5d52; box-shadow:0 0 0 1.5px var(--ink); }
.wave .unit unit-face { width:30px; height:30px; flex:none; border-width:1px; }
.wave .unit { position:relative; user-select:none; -webkit-user-select:none; -webkit-touch-callout:none; }
.wave .unit.picked { border-color:var(--gold); }
.wave .unit.lifted { z-index:3; opacity:.9; pointer-events:none; }
.wave .unit.before::before, .wave .unit.after::after { content:""; position:absolute; top:-1px; bottom:-1px; width:4px; border-radius:2px; background:var(--gold); }
.wave .unit.before::before { left:-6px; } .wave .unit.after::after { right:-6px; }
.wave .unit.out { opacity:.65; border-style:dashed; }
.wave .unit small { margin-left:3px; font-size:10px; line-height:10px; color:#ff9a86; }
.wave .unit .wait { margin:0 3px 0 5px; font-size:12px; color:var(--gold); }
.wave .unit span { display:flex; margin-left:3px; } .wave .unit .idle { opacity:.4; }
.job { width:17px; height:17px; fill:#fff; stroke:var(--ink); stroke-width:1.2; stroke-linejoin:round; flex:none; }
.job.goblin { fill:#e0a24e; } .job.shaman { fill:#9c84e8; } .job.troll { fill:#5fb3b4; } .job.plank { fill:#c98d4f; } .job.spells { fill:#b27cf0; } .job.dot { stroke-width:1.6; } .job.throw { fill:none; stroke:#ffd04d; stroke-width:2.4; stroke-linecap:round; }
.orders { height:112px; padding:4px 2px 8px; display:flex; flex-direction:column; justify-content:center; gap:8px; box-sizing:border-box; }
.orders[hidden], .orders:not([hidden]) + .cards { display:none; }
.orders .line { display:flex; gap:5px; align-items:center; }
.orders p { margin:0; font-size:13px; line-height:16px; white-space:normal; color:var(--cream); text-align:center; }
.orders button { flex:1 1 auto; min-width:40px; height:44px; padding:0 5px; font:inherit; font-size:12px; line-height:13px; white-space:normal; color:#fff; cursor:pointer; border-radius:9px; background:var(--plum2); border:2px solid #8b5d52; box-shadow:0 0 0 1.5px var(--ink); }
.orders button:disabled { opacity:.4; cursor:default; } .orders button[aria-pressed=true], .orders .done { border-color:var(--gold); }
.orders button:focus-visible, .wave .unit:focus-visible { outline:3px solid #fff; outline-offset:1px; }
.orders .waits { display:flex; align-items:center; gap:5px; font-size:13px; white-space:nowrap; } .orders .waits button { font-size:18px; }
.orders .waits b { display:inline-block; min-width:26px; color:var(--gold); }
.orders .jobs button { flex:1 1 0; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:1px; font-size:11px; line-height:11px; }
.wave .again { flex:none; font-size:13px; min-height:36px; padding:0 4px 1px; border-width:5px 9px; border-image-width:10px 18px; }
.wave .again[hidden] { display:none; }
.wave .again:disabled { opacity:.5; cursor:default; }
/* A creature's face, alive in its frame (render/face-thread.js). */
unit-face { --tone:#5d5a3a; position:relative; display:block; box-sizing:border-box; overflow:hidden; border:2px solid var(--ink); border-radius:9px; background:radial-gradient(circle at 50% 38%, var(--tone), #2a1a26 100%); }
unit-face[unit=goblin] { --tone:#a3703a; } unit-face[unit=orc] { --tone:#8a3f30; } unit-face[unit=shaman] { --tone:#5b4a8c; } unit-face[unit=troll] { --tone:#3f7072; }
unit-face canvas { position:absolute; inset:0; width:100%; height:100%; }
.player-portrait unit-face[unit] { --tone:var(--c); position:absolute; inset:-13%; width:auto; height:auto; border:0; border-radius:0; }
#card-tip unit-face { align-self:center; width:104px; height:104px; flex:none; }
.cards { display:flex; gap:6px; padding: 6px 2px 10px; }
.tower-groups { display:flex; align-items:center; gap:2px; height:42px; padding:0 2px 2px; overflow-x:auto; scrollbar-width:none; touch-action:pan-x; }
.tower-groups::-webkit-scrollbar { display:none; }
.tower-groups[hidden] { display:none; }
.tower-groups button { flex:1 0 auto; font-size:13px; border-left-width:5px; border-right-width:5px; padding:0; white-space:nowrap; }
/* All of a group stand side by side, on the narrowest phone too. */
.card:not(.send) { flex:1 1 0; min-width:0; max-width:88px; height:100px; }
.card:not(.send) .nm { font-size:10px; line-height:12px; height:26px; bottom:17px; display:flex; align-items:center; justify-content:center; }
.card:not(.send):focus-visible { outline:3px solid #fff; outline-offset:2px; }
.cards { touch-action:manipulation; }
.card { -webkit-touch-callout:none; }
.card { position:relative; flex:1 0 74px; max-width:96px; height:96px; padding:0; font:inherit; color:var(--paper-ink); cursor:pointer; background:none; border:2px solid transparent; border-image:var(--sheet) 14 fill / 13px / 1px stretch; overflow:visible; transition: transform .1s; }
.card.txt { text-shadow:none; }
.card::before { content:""; position:absolute; z-index:1; left:50%; top:-6px; width:38px; height:12px; margin-left:-19px; background:#f0e2b8d9; box-shadow:0 1px 1px #0005; transform:rotate(-3deg); clip-path:polygon(0 0,4% 25%,0 50%,4% 75%,0 100%,100% 100%,96% 75%,100% 50%,96% 25%,100% 0); }
.card:nth-child(even)::before { transform:rotate(4deg); }
.card.send { flex:1 1 0; min-width:56px; max-width:104px; height:104px; border-image-source:var(--sheet-red); }
.card img { position:absolute; left:2px; right:2px; top:0; bottom:16px; width:calc(100% - 4px); height:calc(100% - 16px); object-fit:contain; pointer-events:none; }
.card .nm { position:absolute; left:0; right:0; bottom:16px; font-size:10px; text-align:center; white-space:normal; line-height:12px; min-height:24px; padding:0 5px; }
.card.send .nm { overflow-wrap:normal; height:26px; display:flex; align-items:center; justify-content:center; }
.card.send .cost { font-size:12px; white-space:nowrap; }
.card img { bottom:40px; height:calc(100% - 40px); }
.card .cost { position:absolute; left:50%; bottom:-7px; transform:translateX(-50%); display:flex; align-items:center; gap:3px; padding: 1px 8px 1px 3px; border-radius:11px; background:var(--plum2); border:2px solid #8b5d52; box-shadow:0 0 0 1.5px var(--ink); color:#fff; font-size:13px; }
.card .n { position:absolute; z-index:2; left:-4px; top:-6px; font-size:10px; padding:1px 5px; border-radius:8px; color:#fff; background:var(--plum); border:2px solid var(--ink); }
.card.on { transform:translateY(-5px); filter:brightness(1.08) drop-shadow(0 0 3px var(--gold)) drop-shadow(0 0 5px var(--gold)); }
.card.poor .cost { color:#ff7b6b; }
.card unit-face { position:absolute; left:50%; top:2px; bottom:37px; aspect-ratio:1; transform:translateX(-50%); pointer-events:none; }
.card.poor img, .card.poor unit-face { filter: saturate(.5) brightness(.8); }
.card .uses { position:absolute; top:4px; left:2px; right:2px; font-size:11px; line-height:15px; text-align:center; }
.card .remover-icon { position:absolute; top:25px; left:0; right:0; font-size:25px; line-height:30px; text-align:center; }
.hint { position:absolute; left:10px; right:10px; bottom:100%; margin-bottom:6px; font-size:12px; text-align:center; pointer-events:none; }
.hint:empty { display:none; }
.hint span { display:inline-block; padding:3px 10px; border-radius:7px; color:var(--cream); background:#38222fe6; border:2px solid var(--ink); }

/* The four units and the Training Ground fit side by side. */
.card.send.train { border-image-source:var(--sheet); }
.card.locked :is(img, unit-face) { filter:grayscale(1) brightness(.62); opacity:.75; }
.card.locked .cost { color:#e9d9c3; font-size:11px; padding:1px 8px; }
.lock { display:inline-block; position:relative; width:11px; height:9px; margin:5px 2px 0 0; border-radius:2px; background:var(--gold); box-shadow:0 0 0 1px var(--ink); vertical-align:-1px; }
.lock::before { content:""; position:absolute; left:1.5px; top:-6px; width:8px; height:7px; box-sizing:border-box; border:2px solid var(--gold); border-bottom:0; border-radius:5px 5px 0 0; }

/* ---- research in the Engineering Hub ---- */
#hub-sign { position:absolute; z-index:1; transform:translate(-50%,-50%); padding:0; border-width:2px; font-size:11px; text-align:center; line-height:1.15; pointer-events:none; }
#hub-sign[hidden], .study[hidden] { display:none; }
#hub-sign.ready { filter:drop-shadow(0 0 5px var(--gold)); }
#hub-sign .bar, #research .bar { display:block; height:6px; margin-top:2px; border-radius:3px; overflow:hidden; background:#1c0f16; }
#hub-sign .bar { width:40px; margin:1px 0 0; }
#hub-sign .bar i, #research .bar i { display:block; height:100%; background:#9ac23f; }
/* The two panels: research and the Training Ground. */
.study { position:absolute; z-index:4; display:flex; flex-direction:column; gap:7px; width:min(480px, calc(100% - 12px)); transform:translateX(-50%) scale(var(--fit,1)); transform-origin:top; padding:4px 4px 2px; color:var(--cream); touch-action:manipulation; }
.study .sign { align-self:center; margin-top:-22px; font-size:21px; min-width:190px; }
.study > .cross { position:absolute; z-index:2; top:-20px; right:-18px; }
/* Selling stands across from the way out. */
.study > .sell { position:absolute; z-index:2; top:-20px; left:-6px; min-height:40px; min-width:64px; padding:0 2px 2px; font-size:12px; }
.study > .sell[hidden] { display:none; }
#research .tree { display:grid; grid-template-columns:repeat(5,minmax(0,1fr)); gap:4px 6px; align-items:start; padding:3px; }
#research .line { display:contents; }
#research .levels { grid-column:1 / -1; display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:16px; padding-bottom:7px; border-bottom:2px solid #6b4543; margin-bottom:3px; }
#research .branch { grid-row:2; display:grid; gap:13px; }
#research .node { position:relative; display:flex; flex-direction:column; align-items:center; justify-content:flex-end; width:100%; height:72px; min-width:0; padding:2px 1px 4px; border:2px solid var(--ink); border-radius:8px; background:#d9b48a; color:var(--paper-ink); font:800 10px/1.1 var(--plain); cursor:pointer; box-shadow:inset 0 0 0 2px #fff2; }
#research .node img { flex:1; min-height:0; width:100%; object-fit:contain; pointer-events:none; }
#research .levels .node { flex-direction:row; justify-content:center; gap:7px; height:44px; font-size:12px; text-align:left; }
#research .levels .node b { flex:none; font:400 21px/1 var(--title); }
/* What leads to what: a link up to the one before, or left along the levels. */
#research .node.after::before { content:""; position:absolute; left:50%; top:-13px; width:4px; height:11px; margin-left:-2px; background:#8b5d52; }
#research .levels .node.after::before { left:-16px; top:50%; width:14px; height:4px; margin:-2px 0 0; }
#research .node.linked::before { background:#9ac23f !important; }
#research .node.done { background:#a9c66d; }
#research .node.wait { background:#6f5450; color:#eadbc8; } #research .node.wait img { filter:grayscale(1) brightness(.7); }
#research .node.busy { background:#f0cf74; }
#research .node.on { outline:3px solid var(--gold); outline-offset:1px; }
#research .node:focus-visible { outline:3px solid #fff; outline-offset:1px; }
#research .node .bar { position:absolute; left:4px; right:4px; bottom:-4px; border:1px solid var(--ink); }
#research .node span { max-width:100%; letter-spacing:-.2px; }
@media (max-width:370px) { #research .branch .node { font-size:9px; } #research .levels .node { gap:4px; font-size:11px; } }
#training > .purse { flex:none; margin:0; display:flex; align-items:center; justify-content:center; gap:4px; font:800 12px/1.2 var(--plain); }
#training > .purse .g { font:400 15px/1 var(--title); font-variant-numeric:tabular-nums; }
#training .roster { display:grid; gap:6px; padding:3px 3px 5px; }
#training .troop { display:grid; grid-template-columns:104px minmax(0,1fr); gap:6px; align-items:center; padding-bottom:6px; border-bottom:2px solid #6b4543; }
#training .troop:last-child { border-bottom:0; padding-bottom:0; }
#training .who { position:relative; height:50px; padding-left:48px; display:flex; flex-direction:column; justify-content:center; color:var(--cream); font:800 10px/1.25 var(--plain); }
#training .who unit-face { position:absolute; left:0; top:3px; width:44px; height:44px; }
#training .who b { font:400 14px/1.05 var(--title); }
#training .skills { display:flex; gap:6px; }
#training .skill { position:relative; flex:1 1 0; min-width:0; height:50px; padding:2px 1px 3px; display:flex; flex-direction:column; align-items:center; justify-content:space-between; font:800 11px/1.1 var(--plain); color:var(--paper-ink); cursor:pointer; background:#e8cfa0; border:2px solid var(--ink); border-radius:8px; box-shadow:inset 0 -3px 0 #0002; }
#training .spells + .skills { grid-column:1 / -1; }
#training .spells .skill { height:84px; }
#training .skill unit-face { width:36px; height:36px; flex:none; }
#training .looks { grid-row:1 / span 3; display:flex; align-items:center; gap:3px; }
#training .looks img { width:52px; height:58px; object-fit:contain; }
#training .looks i { border:6px solid transparent; border-left-color:var(--gold); border-right:0; }
#training .about { grid-template-columns:auto minmax(0,1fr) auto; }
#training .about p, #training .about h3 { grid-column:2; }
#training .about .slab { grid-column:3; min-width:92px; }
@media (max-width:430px) { #training .about { column-gap:7px; } #training .about .slab { min-width:80px; } #training .looks img { width:38px; height:50px; } #training .looks i { border-width:5px; border-right-width:0; } }
#training .skill span { flex:1; display:flex; align-items:center; text-align:center; letter-spacing:-.2px; }
#training .skill em { display:flex; align-items:center; gap:3px; font:400 13px/1 var(--title); }
#training .skill .coin { transform:scale(.8); margin:-2px; }
#training .skill.full { background:#a9c66d; }
#training .skill.poor em { color:#a3271c; }
#training .skill.on { outline:3px solid var(--gold); outline-offset:1px; }
#training .skill:focus-visible { outline:3px solid #fff; outline-offset:1px; }
#training .pips { display:flex; gap:1.5px; width:calc(100% - 8px); max-width:76px; height:5px; margin-bottom:3px; }
#training .pips i { flex:1; border-radius:1.5px; background:#0003; }
#training .pips i.has { background:#5d8a1e; }
@media (max-width:370px) { #training .troop { grid-template-columns:90px minmax(0,1fr); gap:4px; } #training .who { padding-left:40px; } #training .who unit-face { top:6px; width:37px; height:37px; } #training .who b { font-size:12.5px; } #training .skills { gap:4px; } #training .skill { font-size:10px; } #training .spells .skill { font-size:9px; } }
#research .node .mark { position:absolute; right:3px; top:3px; }
#research .levels .node .mark { right:-5px; top:-5px; }
#research .levels .node .mark.tick { right:-3px; top:-4px; }
#research .node .mark.tick { width:12px; height:6px; margin-top:3px; border:solid #2f4d10; border-width:0 0 4px 4px; transform:rotate(-45deg); }
.study .about { flex:none; padding:0 4px; display:grid; grid-template-columns:minmax(0,1fr) auto; gap:1px 10px; align-items:center; min-height:62px; }
.study .about h3 { margin:0; font:400 17px/1.15 var(--title); }
.study .about p { margin:0; grid-column:1; font-size:12px; line-height:1.3; }
.study .about .slab { grid-column:2; grid-row:1 / span 3; min-width:112px; min-height:46px; font-size:15px; }
.study .about .locked { color:var(--gold); } .study .about .lock { margin-right:5px; }
.study .about .price { display:flex; align-items:center; justify-content:center; gap:4px; }
.study .about .slab small { display:block; font:800 11px/1.2 var(--plain); letter-spacing:0; }
/* A phone on its side: what is picked stands beside the tree, and the roster in two columns. */
@media (max-height:500px) and (min-width:600px) {
  .study { width:min(720px, calc(100% - 12px)); }
  #research:not([hidden]) { display:grid; grid-template-columns:minmax(0,1fr) 220px; }
  #research .sign { grid-column:1 / -1; justify-self:center; }
  #research .about { grid-template-columns:minmax(0,1fr); align-content:center; }
  #research .about .slab { grid-column:1; grid-row:auto; margin-top:6px; }
  #research .node { height:50px; } #research .levels .node { height:36px; }
  #training .roster { grid-template-columns:repeat(2,minmax(0,1fr)); gap:6px 16px; align-items:start; }
}
/* The way to the large buildings, until they stand. */
[data-group].call { box-shadow:0 0 0 2px var(--gold), 0 0 9px var(--gold); }

/* ---- tower popup ---- */
#popup { position:absolute; z-index:3; transform:translate(-50%,-100%) scale(var(--fit,1)); transform-origin:bottom; display:none; flex-direction:column; align-items:stretch; gap:5px; padding:4px 6px 5px; width:248px; min-width:0; max-width:calc(100% - 12px); overflow-wrap:anywhere; touch-action:manipulation; filter:drop-shadow(0 4px 6px #0008); }
#popup.on { display:flex; }
#popup .h, #card-tip .h { font-family:var(--title); font-weight:400; font-size:19px; line-height:1.15; text-align:center; text-shadow:none; }
#popup .h { padding:0 26px; }
#popup .cross { position:absolute; z-index:1; top:-9px; right:-9px; width:48px; height:48px; background-size:29px; }
#popup .st, #card-tip .st { font-size:12px; line-height:1.3; text-align:center; color:#5b3a35; }
.facts { display:grid; grid-template-columns:1fr auto; gap:1px 10px; margin:0; font-size:12px; line-height:1.35; }
.facts dt { color:#6b463c; white-space:nowrap; } .facts dd { margin:0; text-align:right; font-weight:800; font-variant-numeric:tabular-nums; }
.facts dd i { font-style:normal; color:#3f6413; }
.combos { display:grid; gap:4px; font-size:12px; line-height:1.3; border-top:2px dashed #3a202855; padding-top:5px; }
.combos b { color:color-mix(in srgb, var(--combo) 28%, #2b1015); }
#card-tip { position:absolute; z-index:6; display:none; flex-direction:column; gap:6px; width:min(250px, calc(100% - 12px)); max-height:calc(100% - 12px); padding:4px 7px 6px; pointer-events:none; filter:drop-shadow(0 5px 7px #0009); }
#card-tip::before { content:""; position:absolute; left:50%; top:-15px; width:64px; height:16px; margin-left:-32px; background:#f0e2b8e0; box-shadow:0 1px 1px #0005; transform:rotate(-2deg); }
#card-tip.on { display:flex; }
#popup .acts { display:flex; gap:5px; }
#popup .slab { flex:1 1 0; min-width:0; font-size:16px; line-height:1.1; min-height:46px; padding:0 0 2px; }
#popup .needs { flex-grow:2; font-size:14px; }
#tray .orders .price { display:inline-flex; align-items:center; gap:3px; }
#popup .price { display:flex; align-items:center; justify-content:center; gap:4px; }

/* ---- spectate ---- */
#watching { position:absolute; left:50%; transform:translateX(-50%); display:none; width:max-content; max-width:calc(100% - 16px); overflow-wrap:anywhere; text-align:center; font-size:12px; padding:4px 12px; border-radius:7px; color:var(--cream); background:#38222fe6; border:2px solid var(--ink); cursor:pointer; }
#watching.on { display:block; }

/* Reserve a side strip only while the live maps are open. */
.player-map:focus-visible { outline:3px solid var(--gold); outline-offset:2px; }
#player-maps { position:absolute; right:8px; width:90px; display:grid; gap:6px; grid-template-columns:minmax(0,1fr); align-content:start; padding:4px; overflow-y:auto; overscroll-behavior:contain; touch-action:pan-y; background:linear-gradient(var(--plum),var(--plum2)); border:3px solid #6b4543; border-radius:7px; box-shadow:0 0 0 2px var(--ink); pointer-events:auto; }
#player-maps[hidden] { display:none; }
.player-map { display:flex; flex-direction:column; align-items:center; min-width:0; padding:3px 2px; border:2px solid var(--ink); border-radius:5px; color:var(--paper-ink); background:var(--paper); font:inherit; cursor:pointer; touch-action:pan-y; }
.player-map.active { box-shadow:0 0 0 2px var(--gold); }
.player-map .map-name { width:100%; height:36px; font-size:10px; line-height:12px; font-weight:900; overflow:hidden; overflow-wrap:anywhere; text-align:center; }
.player-map .map-name { height:auto; min-height:24px; flex:1; overflow:visible; }
.player-map canvas { position:static; inset:auto; display:block; flex:none; width:55px; height:75px; max-width:100%; background:#bdab7e; pointer-events:none; }
.player-map .map-count { width:100%; height:12px; line-height:12px; font-size:9px; white-space:nowrap; text-align:center; }
#watching { left:152px; right:8px; width:auto; max-width:none; transform:none; padding:5px 7px; font-size:10px; line-height:13px; }
@media (min-width:600px) {
  .player-map canvas { width:55px; height:75px; }
  .player-map .map-name { font-size:11px; }
}
@media (min-width:1000px) {
  #top { left:8px; right:8px; padding:calc(env(safe-area-inset-top,0px) + 4px) max(8px,calc(var(--appfold-menu-inset-right,0px) + 8px)) 4px 232px; grid-template-columns:minmax(0,1fr) 64px minmax(0,1fr); gap:8px; }
  #top .seat { flex:0 1 66px; }
  #top .seat .pf { width:36px; }
  #top .seat .tag { height:10px; line-height:8px; }
  #top .seat:not(:has(.tag)) { padding-top:10px; }
  #game-menu { width:64px; }
  #top #game-menu { position:absolute; left:0; top:calc(env(safe-area-inset-top,0px) + 12px); }
  #tray { left:8px; right:auto; top:var(--arena-top,79px); bottom:8px; width:216px; padding:0; }
  #tray .frame { height:100%; display:flex; flex-direction:column; border-width:16px 13px; border-image-width:20px 18px; padding:8px 5px; }
  #tray .row1 { flex-wrap:wrap; gap:8px; flex:none; }
  #tray .round { flex-basis:100%; }
  #tray .wave { height:auto; padding-bottom:8px; flex-direction:column; align-items:stretch; flex:none; }
  #tray .wave .units { flex-wrap:wrap; max-height:122px; overflow:hidden auto; touch-action:pan-y; }
  #tray .orders { height:auto; padding:0 0 10px; flex:none; } #tray .orders:not([hidden]) + .cards { display:none; }
  #tray .orders .line { flex-wrap:wrap; } #tray .orders .waits { flex:1 0 100%; order:-1; justify-content:space-between; } #tray .orders .jobs button { flex:1 0 40%; }
  #tray .tabs { width:100%; }
  #tray .tab[data-tab] { flex:1; text-align:center; min-height:36px; }
  #tray .tower-groups { height:auto; flex-wrap:wrap; overflow:visible; flex:none; padding:2px 0 8px; }
  #tray .tower-groups button { flex:1 0 30%; min-width:0; }
  #tray .cards { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); grid-auto-rows:minmax(0,104px); gap:16px 10px; align-content:start; min-height:0; padding:10px 5px 14px; }
  #tray .card, #tray .card:not(.send), #tray .card.send { width:100%; max-width:none; min-width:0; height:100%; }
  #tray .hint { position:fixed; top:var(--arena-top,79px); bottom:auto; left:232px; right:12px; margin-bottom:0; }
}
/* On an upright phone or in a low window the picture stands beside the name and price, so six towers fit. */
@media (max-width:599px), (min-width:1000px) and (max-height:690px) {
  .cards:has(> .card:not(.send)) { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); grid-template-rows:repeat(2,48px); gap:6px; padding:4px 2px 6px; }
  .card:not(.send) { max-width:none; height:48px; }
  .card:not(.send)::before { display:none; }
  .card:not(.send) :is(img, .remover-icon) { left:3px; right:auto; top:3px; bottom:auto; width:32px; height:38px; }
  .card:not(.send) .remover-icon { font-size:20px; line-height:38px; }
  .card:not(.send) .nm { left:34px; right:2px; bottom:19px; height:24px; min-height:0; padding:0; line-height:11px; }
  .card:not(.send) .cost { left:calc(50% + 16px); bottom:2px; font-size:11px; line-height:13px; padding:0 6px 0 2px; border-width:1px; }
  .card:not(.send).locked .cost { font-size:10px; padding:0 5px; }
  .card:not(.send) .uses { left:34px; top:1px; }
}
@media (max-width:340px), (min-width:1000px) and (max-height:690px) {
  .card:not(.send) img { left:0; width:28px; }
  .card:not(.send) .nm { left:26px; right:0; font-size:9px; }
  .card:not(.send) .cost { left:calc(50% + 9px); }
}
@media (min-width:1000px) and (max-height:690px) {
  #tray .cards:has(> .card:not(.send)) { grid-template-rows:none; grid-auto-rows:48px; gap:6px; }
  #tray .cards:has(> .send) { grid-template-columns:repeat(3,minmax(0,1fr)); gap:16px 5px; }
}
`;
const el = (r, e, t) => {
  let n = document.createElement(r);
  return e && (n.className = e), t !== void 0 && (n.innerHTML = t), n;
};
const clock = r => (r = Math.max(0, Math.floor(r)), `${Math.floor(r / 60)}:${String(r % 60).padStart(2, "0")}`);
// 950, 1.2k, 34k: always rounded down, so it never promises more than there is.
const shortNumber = n => n < 1e3 ? String(Math.floor(n)) : n < 1e4 ? (Math.floor(n / 100) / 10) + "k" : n < 1e6 ? Math.floor(n / 1e3) + "k" : (Math.floor(n / 1e5) / 10) + "M";
const hexColor = r => "#" + r.toString(16).padStart(6, "0");
export const Hud = class {
  constructor(e, t, sound) {
    this.thumbs = e, this.h = t;
    let n = el("style");
    n.textContent = HUD_CSS, document.head.appendChild(n);
    let i = this.root = el("div");
    i.id = "hud", i.innerHTML = `
      <div id="top"><details id="game-menu" class="hx"><summary class="slab">Menu</summary><div class="menu-actions wood-frame"><button id="maps-toggle" type="button" class="slab" aria-controls="player-maps" aria-expanded="false">Maps</button>${soundSettings("sound")}<button id="exit-game" type="button" class="slab red"><span class="exit-symbol" aria-hidden="true">&larr;</span>Exit Game</button></div></details><div class="seats l"></div><div id="clock"><div class="t sign">0:00</div><div class="w txt"></div></div><div class="seats r"></div></div>
      <dialog id="exit-confirm" class="wood-frame" aria-labelledby="exit-confirm-title"><h2 id="exit-confirm-title" class="sign">Leave the game?</h2><i class="vine top"></i><i class="vine side"></i><p class="txt">Are you sure you want to exit the game?</p><div class="actions"><button id="exit-confirm-cancel" class="slab" type="button" autofocus>Cancel</button><button id="exit-confirm-yes" class="slab red" type="button">Exit Game</button></div></dialog>
      <div id="player-maps" aria-label="Live player maps" hidden></div>
      <div id="feed"></div>
      <div id="banner" class="txt"></div>
      <div id="watching" class="hx txt"></div>
      <div id="hub-sign" class="hx slab" hidden></div>
      <section id="research" class="study hx wood-frame" aria-label="Research" hidden><h2 class="sign">Engineering Hub</h2><button type="button" class="cross" aria-label="Close"></button><button type="button" class="slab red sell" hidden></button><div class="tree"></div><div class="about"></div></section>
      <section id="training" class="study hx wood-frame" aria-label="Training Ground" hidden><h2 class="sign">Training Ground</h2><button type="button" class="cross" aria-label="Close"></button><button type="button" class="slab red sell" hidden></button><p class="purse">Paid from <b>Build</b> gold: <span class="coin s"></span><span class="g">0</span></p><div class="roster"></div><div class="about"></div></section>
      <div id="popup" class="hx paper"></div><div id="card-tip" class="paper" role="tooltip"></div>
      <div id="tray"><div class="frame wood-frame hx"><i class="vine top"></i>
        <div class="row1">
          <div class="round txt"><div class="state"><div class="lbl"><span></span><b></b></div><div class="bar"><i></i></div></div><button type="button" id="ready" class="slab" aria-pressed="false">Ready</button></div>
          <div class="tabs"><div class="tab slab on" data-tab="build" title="Build gold, for towers, research and training: what you do not spend is kept">Build<span class="purse"><span class="coin s"></span><span class="g">0</span></span></div><div class="tab slab" data-tab="send" title="Send gold, for units only: up to ${SEND_KEPT} you do not spend is kept for the next round"><span class="to">Send</span><span class="purse"><span class="coin s"></span><span class="g">0</span></span><span class="count" hidden></span></div></div>
        </div>
        <div class="tower-groups" aria-label="Tower category">
          <button type="button" class="tab slab on" data-group="Damage" aria-pressed="true">Damage</button>
          <button type="button" class="tab slab" data-group="Splash" aria-pressed="false">Splash</button>
          <button type="button" class="tab slab" data-group="Control" aria-pressed="false">Control</button>
          <button type="button" class="tab slab" data-group="Support" aria-pressed="false">Support</button>
          <button type="button" class="tab slab" data-group="Traps" aria-pressed="false">Traps</button>
          <button type="button" class="tab slab" data-group="Base" aria-pressed="false">Base</button>
        </div>
        <div class="wave txt" hidden><div class="units"></div><button type="button" class="again slab">Same again</button></div>
        <div class="orders txt" hidden></div>
        <div class="cards"></div>
      </div><div class="hint txt"></div></div>`, document.body.appendChild(i), this.q = a => i.querySelector(a), this.tab = "build", this.sel = null;
    this.towerGroup = "Damage";
    for (let a of i.querySelectorAll("[data-tab]")) a.onclick = () => this.setTab(a.dataset.tab);
    for (let a of i.querySelectorAll("[data-group]")) a.onclick = () => {
      this.towerGroup = a.dataset.group;
      this.showGroup();
      this.select(null);
      this.h.tab && this.h.tab(this.tab);
      this.makeCards();
    };
    this.queue = new WaveQueue(this.q(".wave"), this.q(".orders"), {
      arrange: (at, unit, change) => this.h.arrange(at, unit, change), unsend: (unit, at) => this.h.unsend(unit, at),
      send: unit => this.h.card("send", unit), hint: text => this.hint(text),
      aim: what => this.h.aim(what), mark: marks => this.h.mark(marks), train: key => this.h.train(key)
    });
    this.q(".wave .again").onclick = () => this.queue.count ? this.h.clearWave() : this.h.repeatWave();
    this.q("#ready").onclick = () => this.h.ready(this.q("#ready").getAttribute("aria-pressed") !== "true");
    this.q("#watching").onclick = () => this.h.watch(null), this.makeCards(), this.seatEls = new Map();
    this.studySel = "mage";
    this.trainSel = "goblin.count";
    this.makeTree();
    this.q("#research > .cross").onclick = () => this.showResearch(false);
    this.q("#training > .cross").onclick = () => this.showTraining(false);
    this.q("#maps-toggle").onclick = () => {
      this.q("#game-menu").open = false;
      this.showMaps(this.q("#player-maps").hidden);
      this.q("#game-menu summary").focus();
    };
    const gameMenu = this.q("#game-menu"),
      exitDialog = this.q("#exit-confirm");
    bindSoundSettings(gameMenu, sound);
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
      this.press(event, sound);
    }, {
      capture: true
    });
    document.addEventListener("click", event => {
      const stray = this.strayClick && event.detail > 0 && i.contains(event.target);
      this.strayClick = false;
      if (stray) event.stopPropagation(), event.preventDefault();
    }, {
      capture: true
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && this.root.style.display !== "none") {
        if (exitDialog.open) return;
        if (gameMenu.open) {
          gameMenu.open = false;
          gameMenu.querySelector("summary").focus();
        } else if (this.panelOpen) {
          this.closePanels();
        } else if (this.popupOpen) {
          this.h.closePopup();
        } else if (this.h.clearBuild()) {
          event.preventDefault();
        } else if (!this.q("#player-maps").hidden) this.showMaps(false);
      }
    });
    this.mapEls = new Map();
    this.mapNextDraw = 0;
  }
  // A cross works as the finger lands on it: a click would be lost when the finger slides,
  // or when the panel is drawn anew under it. So does a press on the HUD beside a panel; one
  // on the board is the game's to judge. The click that ends a press on a cross or on the
  // board may land on what has come up under the finger, and is not meant for it.
  press({ target, button }, sound) {
    const cross = target.closest("#hud .cross");
    this.strayClick = !!cross || !this.root.contains(target);
    if (button || !cross && (this.strayClick || target.closest("#popup, .study, .card"))) return;
    if (cross) sound?.click();
    this.closePanels();
    this.h.closePopup();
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
      ctx.font = "bold 9px sans-serif";
      ctx.textAlign = "center";
      match.checkpoints.forEach((cell, i) => {
        const x = cell % 11 * 10, y = Math.floor(cell / 11) * 10;
        ctx.fillStyle = "#12776e";
        ctx.fillRect(x, y, 10, 10);
        ctx.fillStyle = "#ffffff";
        ctx.fillText(i + 1, x + 5, y + 8.2);
      });
      for (const tower of towers) {
        ctx.fillStyle = tower.type === "barricade" ? "#8a5632" : tower.type === "mud" ? "#7a4a2a" : tower.type === "snare" ? "#aab4c0" : tower.type === "net" ? "#e2c88e" : tower.type === "breaker" ? "#b27cf0" : tower.type === "mine" ? "#e4ab27" : ["drum", "totem"].includes(tower.type) ? "#8861b1" : tower.type === "hub" ? "#3fa7b8" : tower.type === "training" ? "#d4573a" : "#286bb5";
        const side = (TOWERS[tower.type]?.size || 1) * 10 - 2;
        ctx.fillRect(tower.c * 10 + 1, tower.r * 10 + 1, side, side);
        ctx.strokeStyle = "#173954";
        ctx.lineWidth = 1;
        ctx.strokeRect(tower.c * 10 + 1, tower.r * 10 + 1, side, side);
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
  showMaps(open) {
    this.q("#player-maps").hidden = !open;
    this.q("#maps-toggle").setAttribute("aria-expanded", String(open));
    this.q("#maps-toggle").textContent = open ? "Hide maps" : "Maps";
    this.mapNextDraw = 0;
    if (!open) this.q("#game-menu summary").focus();
    this.h.layout && this.h.layout();
  }
  bounds() {
    const maps = this.q("#player-maps");
    const header = this.q("#top").getBoundingClientRect(),
      watching = this.q("#watching");
    const wide = window.innerWidth >= 1000,
      left = wide ? this.q("#tray").getBoundingClientRect().right + 8 : 0;
    this.root.style.setProperty("--header-height", header.bottom + "px");
    this.root.style.setProperty("--arena-top", header.bottom + 6 + "px");
    watching.style.top = header.bottom + 6 + "px";
    watching.style.left = left + 8 + "px";
    const top = Math.max(header.bottom, watching.classList.contains("on") ? watching.getBoundingClientRect().bottom : 0) + 6;
    const bottom = wide ? 8 : window.innerHeight - this.q("#tray").getBoundingClientRect().top;
    const right = maps.hidden ? 0 : 104;
    for (const panel of this.root.querySelectorAll(".study")) {
      panel.style.top = top + 18 + "px";
      panel.style.left = (left + window.innerWidth - right) / 2 + "px";
      this.fit(panel);
    }
    maps.style.top = top + "px";
    maps.style.bottom = bottom + 8 + "px";
    return {
      top,
      bottom,
      left,
      right
    };
  }
  // A panel shows all it has, over the build menu too: one too tall for the screen is drawn
  // smaller instead of scrolling. While it is open it only shrinks, so that nothing jumps
  // about as its text changes.
  fit(panel) {
    if (panel.hidden) return void (panel.fitted = null);
    const room = window.innerHeight - panel.offsetTop - 8, size = `${window.innerWidth} ${room}`;
    const scale = Math.min(panel.fitted?.size === size ? panel.fitted.scale : 1, room / panel.offsetHeight);
    panel.fitted = { size, scale };
    panel.style.setProperty("--fit", scale);
  }
  show(e) {
    this.root.style.display = e ? "" : "none";
    if (!e) {
      this.q("#game-menu").open = false;
      this.q("#exit-confirm").close();
      this.closePanels();
      this.showMaps(false);
    }
  }
  setTab(e) {
    this.tab = e;
    for (let t of this.root.querySelectorAll("[data-tab]")) t.classList.toggle("on", t.dataset.tab === e);
    this.select(null), this.makeCards(), this.h.tab && this.h.tab(e);
    this.h.layout && this.h.layout();
  }
  // Alone there is nobody to send to: that tab shows the wave coming at you.
  setSolo(solo) {
    if (solo === !!this.solo) return;
    this.solo = solo;
    this.root.classList.toggle("solo", solo);
    const tab = this.q('[data-tab="send"]');
    this.sendTitle ||= tab.title;
    tab.title = solo ? "What sets out next" : this.sendTitle;
    tab.querySelector(".to").textContent = solo ? "Next wave" : "Send";
    this.setTab("build");
  }
  showGroup() {
    for (const button of this.root.querySelectorAll("[data-group]")) {
      const active = button.dataset.group === this.towerGroup;
      button.classList.toggle("on", active);
      button.setAttribute("aria-pressed", String(active));
    }
  }
  makeCards() {
    let e = this.q(".cards");
    this.q(".tower-groups").hidden = this.tab !== "build";
    this.q(".wave").hidden = this.tab !== "send";
    this.queue.picked = null, this.q(".orders").hidden = true;
    e.innerHTML = "", this.cards = new Map();
    e.scrollLeft = 0;
    let t = this.tab === "build" ? TOWER_KEYS.filter(key => TOWERS[key].category === this.towerGroup) : this.solo ? SEND_KEYS : [...SEND_KEYS, "training"];
    if (this.solo) t = t.filter(key => key !== "training");
    if (this.tab === "build" && this.towerGroup === "Base") t = [...t, "rockRemover"];
    for (let n of t) {
      let i = el("button", "card txt" + (this.tab === "send" ? " send" : ""));
      i.type = "button";
      i.dataset.unit = n;
      if (this.tab === "build") {
        let s = buildSpec(n);
        i.setAttribute("aria-label", `${s.name}, ${s.lv[0].cost} gold. ${s.blurb}`);
        i.innerHTML = `${n === "rockRemover" ? '<div class="uses">5 of 5 left</div><div class="remover-icon" aria-hidden="true">&#9935;</div>' : `<img src="${this.thumbs.towers[n]}">`}<div class="nm">${s.name}</div><div class="cost"></div>`;
      } else if (n === "training") {
        i.classList.add("train");
        i.innerHTML = `<img src="${this.thumbs.towers.training}"><div class="nm">Training Ground</div><div class="cost"></div>`;
      } else if (this.solo) {
        i.innerHTML = `${unitFace(n, 0)}<div class="nm">${UNITS[n].name}</div><div class="cost"></div><div class="n"></div>`;
      } else {
        let s = UNITS[n];
        i.setAttribute("aria-label", `${s.name}: ${s.cost} send gold. ${s.description}`);
        i.innerHTML = `${unitFace(n, 0)}<div class="nm">${s.name}</div><div class="cost"><span class="coin s"></span>${s.cost}</div><div class="n"></div>`;
      }
      if (n !== "training") this.bindTip(i, n);
      i.onclick = s => {
        s.stopPropagation();
        if (this.tipHeld) return void (this.tipHeld = false);
        this.showTip(null);
        if (this.solo && this.tab === "send") return i.focus(), this.showTip(i, n);
        if (n === "training" && this.tab === "send") this.showTraining(!this.trainingOpen);
        else if (i.classList.contains("locked")) this.tab === "send" ? this.showTraining(true, "spell.haste") : this.showResearch(true, n);
        else if (i.dataset.built === "true") this.showBuilding(n);
        else this.h.card(this.tab, n);
      }, e.appendChild(i), this.cards.set(n, i);
    }
  }
  // Hovering a card explains it; on touch, holding it does, and letting go
  // after that does not pick the card.
  bindTip(card, key) {
    let timer = 0, from = null;
    const stop = () => {
      clearTimeout(timer), this.showTip(null);
    };
    card.addEventListener("pointerenter", event => event.pointerType === "mouse" && this.showTip(card, key));
    card.addEventListener("pointerdown", event => {
      this.tipHeld = false;
      if (event.pointerType === "mouse") return;
      from = event, clearTimeout(timer);
      timer = setTimeout(() => {
        this.tipHeld = true, this.showTip(card, key);
      }, 350);
    });
    card.addEventListener("pointermove", event => {
      if (event.pointerType !== "mouse" && from && Math.hypot(event.clientX - from.clientX, event.clientY - from.clientY) > 10) stop();
    });
    for (const type of ["pointerup", "pointerleave", "pointercancel"]) card.addEventListener(type, stop);
    card.addEventListener("focus", () => card.matches(":focus-visible") && this.showTip(card, key));
    card.addEventListener("blur", stop);
    card.addEventListener("contextmenu", event => event.preventDefault());
  }
  showTip(card, key) {
    const tip = this.q("#card-tip");
    tip.classList.toggle("on", !!card);
    if (!card) return;
    tip.innerHTML = this.tab === "build" ? buildTip(key) : unitTip(key, this.army.trained, this.army.round);
    const box = card.getBoundingClientRect(), width = tip.offsetWidth, height = tip.offsetHeight;
    let left = box.left + box.width / 2 - width / 2, top = box.top - height - 10;
    // The tray stands at the side on wide screens: go beside it there.
    const tray = this.q("#tray").getBoundingClientRect();
    if (tray.height > tray.width) {
      top = box.top;
      left = tray.left < innerWidth / 2 ? tray.right + 8 : tray.left - width - 8;
    }
    tip.style.left = Math.max(6, Math.min(innerWidth - width - 6, left)) + "px";
    tip.style.top = Math.max(6, Math.min(innerHeight - height - 6, top)) + "px";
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
    phase: n,
    stage
  }) {
    let i = this.q("#clock .t");
    if (i.textContent = n === "count" ? clock(Math.ceil(Math.max(0, -e))) : clock(e), t) {
      this.own = t;
      this.purses(t);
      this.wave(t);
      this.stage(t, stage, e, n === "count");
      this.army = { trained: this.solo ? soloWave(t.round).trained : t.trained, round: t.round };
      this.study(t, e);
      this.train(t);
      for (let [d, f] of this.cards) if (this.tab === "build") {
        const locked = !towerUnlocked(t.researched, d), { name, blurb, single, lv: [{ cost }] } = buildSpec(d);
        if (f.dataset.locked !== String(locked)) {
          f.dataset.locked = locked;
          f.classList.toggle("locked", locked);
          f.querySelector(".cost").innerHTML = locked ? '<i class="lock"></i>Research' : `<span class="coin s"></span>${cost}`;
          f.setAttribute("aria-label", locked ? `${name}: research it in the Engineering Hub first. ${blurb}` : `${name}, ${cost} gold. ${blurb}`);
        }
        // The Hub's card opens it once it stands.
        const built = !!single && !!t.building(d);
        if (single && f.dataset.built !== String(built)) {
          f.dataset.built = built;
          f.querySelector(".cost").innerHTML = built ? "Open" : `<span class="coin s"></span>${cost}`;
          f.setAttribute("aria-label", built ? `${name}: open it` : `${name}, ${cost} gold. ${blurb}`);
        }
        f.classList.toggle("poor", !locked && !built && t.gold < cost);
        if (d === "rockRemover") {
          f.hidden = !t.rockRemoval;
          const left = Math.max(0, 5 - t.rockRemovals);
          f.querySelector(".uses").textContent = `${left} of 5 left`;
          f.setAttribute("aria-label", `Rock Remover, 50 gold, ${left} of 5 uses left. Removes only the rock you build on.`);
          f.setAttribute("aria-disabled", String(!left || t.gold < 50 || t.dead));
          f.classList.toggle("poor", !left || t.gold < 50);
        }
      } else if (this.solo) this.waveCard(d, f, t.round);
      else if (d === "training") {
        const text = t.building(d) ? "Open" : "Build";
        if (f.dataset.text !== text) f.dataset.text = f.querySelector(".cost").textContent = text;
      } else {
        wear(f, d, t.trained);
        const locked = d === "shaman" && !t.trained.spell, count = packSize(d, t.trained);
        f.classList.toggle("locked", locked);
        f.classList.toggle("poor", !locked && t.sendGold < UNITS[d].cost);
        const cost = locked ? '<i class="lock"></i>Teach' : `<span class="coin s"></span>${UNITS[d].cost}`;
        if (f.dataset.cost !== cost) f.querySelector(".cost").innerHTML = f.dataset.cost = cost;
        const pack = f.querySelector(".n");
        pack.hidden = count < 2, pack.textContent = "\xD7" + count;
        // A locked card still opens the Training Ground.
        f.setAttribute("aria-disabled", String(!locked && !!t.whyNotSend(d)));
      }
      this.q("#clock .w").textContent = n === "count" ? "Setup" : this.roundName(t.round);
      this.q("#clock").title = n === "count" ? "Building time: the first waves set out when it ends" : "Game time";
    }
  }
  // With several players a round is named after the wave that is fought in it. Alone it
  // is the one the sending phase leads up to.
  roundName(round) { return `Round ${this.solo ? round : Math.max(1, round - 1)}`; }
  // The countdown to the wave, or whose creatures it still waits for, and the Ready button.
  stage(field, { until, ready, playing, players, readyPlayers, fighting }, T, setup) {
    const box = this.q(".round"), button = this.q("#ready"), left = until === null ? null : Math.max(0, until - T);
    let title = setup ? "Building time" : this.roundName(field.round), text = "Wave on its way";
    if (left !== null) {
      text = `Wave in ${Math.ceil(left)}s`;
      if (setup && players > 1) title = `${readyPlayers}/${players} ready`;
    } else if (field.left) title = "Your board", text = `${field.left} left`;
    else if (fighting.length) {
      title = `Waiting for ${fighting.length > 1 ? fighting.length + " players" : fighting[0].name}`;
      text = `${fighting.reduce((sum, board) => sum + board.left, 0)} left`;
    }
    const span = box.querySelector(".lbl span");
    if (span.textContent !== title) span.textContent = span.title = title;
    box.querySelector(".lbl b").textContent = text;
    // The time between two waves differs, so the bar runs from where it was first seen.
    if (until !== this.waveAt) this.waveAt = until, this.waveWait = left || 1;
    box.querySelector(".bar i").style.width = left === null ? 0 : Math.min(100, 100 - left / (setup ? SETUP_SECONDS : this.solo ? ROUND_SECONDS : this.waveWait) * 100) + "%";
    box.classList.toggle("fight", left === null);
    box.classList.toggle("soon", left !== null && left <= 5);
    button.hidden = !playing || !this.solo && !setup;
    button.disabled = field.left > 0;
    button.setAttribute("aria-pressed", String(ready));
    button.title = field.left ? "Clear your board first" : ready ? "Not ready after all" : "The wave sets out once every board is clear and everyone is ready";
  }
  waveCard(unit, card, round) {
    if (card.dataset.round === String(round)) return;
    card.dataset.round = round;
    wear(card, unit, this.army.trained);
    const count = waveCounts(soloWave(round)).get(unit), health = shortNumber(unitStats(unit, this.army.trained, this.army.round).hp);
    card.hidden = !count;
    card.querySelector(".n").textContent = "\xD7" + count;
    card.querySelector(".cost").textContent = `${health} health`;
    card.setAttribute("aria-label", `${count || 0} ${UNITS[unit].name}, ${health} health each`);
  }
  makeTree() {
    const [levels, ...branches] = RESEARCH_BRANCHES;
    const node = (key, i) => {
      const { tower, level, name } = RESEARCH[key];
      return `<button type="button" class="node${i ? " after" : ""}" data-study="${key}">${tower ? `<img src="${this.thumbs.towers[tower]}" alt="">` : `<b>${level}</b>`}<span>${name}</span></button>`;
    };
    this.q("#research .tree").innerHTML = `<div class="levels">${levels.map(node).join("")}</div>` +
      branches.map((branch, i) => `<div class="branch" style="grid-column:${i + 1}">${branch.map(node).join("")}</div>`).join("");
    for (const button of this.root.querySelectorAll("[data-study]")) button.onclick = () => {
      this.studySel = button.dataset.study;
      this.studyKey = null;
    };
  }
  // The Hub's research, opened from the building, its sign or a locked card.
  showResearch(on, key) {
    const panel = this.q("#research");
    if (key) this.studySel = key;
    this.studyKey = null;
    if (on) this.closePanels(), this.h.closePopup(), this.h.clearBuild();
    panel.hidden = !on;
    this.bounds();
  }
  // What a large building is for, opened by tapping it or its card.
  showBuilding(type) {
    type === "hub" ? this.showResearch(true) : this.showTraining(true);
  }
  // Picks the card of a large building, ready to be placed.
  pickBuilding(type) {
    this.closePanels();
    this.towerGroup = TOWERS[type].category;
    this.setTab("build");
    this.showGroup();
    this.h.card("build", type);
  }
  // The button that leads to a building still missing, and the one that sells it.
  placeButton(type, field) {
    const { name, lv: [{ cost }] } = TOWERS[type], poor = field.gold < cost;
    return `<p><b>Build ${/^[AEIOU]/.test(name) ? "an" : "a"} ${name} first.</b></p><button type="button" class="slab green place"${poor ? " disabled" : ""}><span class="price"><span class="coin s"></span>${cost}</span><small>${poor ? "Not enough gold" : "Place it"}</small></button>`;
  }
  bindBuilding(panel, type, field) {
    const place = this.q(panel + " .place"), sell = this.q(panel + " > .sell"), building = field.building(type);
    if (place) place.onclick = () => this.pickBuilding(type);
    sell.hidden = !building;
    if (!building) return;
    sell.innerHTML = `Sell +${sellValue(building)}`;
    sell.setAttribute("aria-label", `Sell the ${TOWERS[type].name} for ${sellValue(building)} gold`);
    sell.onclick = () => (this.closePanels(), this.h.sell(building));
  }
  // The Training Ground, opened from its card or that of a shaman without a spell.
  showTraining(on, key) {
    if (key) this.trainSel = key;
    this.trainKey = null;
    if (on) this.closePanels(), this.h.closePopup(), this.h.clearBuild();
    this.q("#training").hidden = !on;
    this.bounds();
    if (on && this.own) this.train(this.own);
  }
  get trainingOpen() { return !this.q("#training").hidden; }
  get panelOpen() { return this.researchOpen || this.trainingOpen; }
  get popupOpen() { return this.q("#popup").classList.contains("on"); }
  closePanels() {
    if (this.researchOpen) this.showResearch(false);
    if (this.trainingOpen) this.showTraining(false);
  }
  train(field) {
    if (!this.trainingOpen) return;
    const { trained, gold } = field, round = this.army.round;
    const key = JSON.stringify([trained, gold, field.dead, field.round, this.trainSel, !!field.building("training")]);
    if (key === this.trainKey) return;
    this.trainKey = key;
    this.q("#training > .purse .g").textContent = gold < 1e5 ? Math.floor(gold) : shortNumber(gold);
    const face = (unit, change) => unitFace(unit, lookOf(unit, { ...trained, ...change }));
    // What a step of training adds may be on its feet: those are shown whole.
    const wearing = (unit, change) => `<img src="${unitPicture(unit, lookOf(unit, { ...trained, ...change }))}" alt="">`;
    const skill = (id, name, level, most, image = "") => {
      const cost = trainingCost(trained, id), full = cost === null;
      return `<button type="button" class="skill${full ? " full" : gold < cost ? " poor" : ""}${id === this.trainSel ? " on" : ""}" data-train="${id}" aria-label="${name}, ${most ? `level ${level} of ${most}` : "spell"}, ${full ? most ? "fully trained" : "known" : cost ? cost + " build gold" : "known, free to switch to"}">${image}<span>${name}</span>` +
        (most ? `<div class="pips">${'<i class="has"></i>'.repeat(level)}${"<i></i>".repeat(most - level)}</div>` : "") +
        `<em>${full ? most ? "Full" : "Known" : cost ? `<span class="coin s"></span>${cost}` : "Free"}</em></button>`;
    };
    const roster = this.q("#training .roster");
    patch(roster, SEND_KEYS.map(unit => {
      const { hp } = unitStats(unit, trained, round);
      const about = unit === "shaman" ? trained.spell ? SPELLS[trained.spell].name : "Needs a spell" : `${packSize(unit, trained) > 1 ? packSize(unit, trained) + " \xD7 " : ""}${shortNumber(hp)} health`;
      return `<div class="troop"><div class="who">${face(unit)}<b>${UNITS[unit].name}</b>${about}</div>` +
        (unit === "shaman" ? `<div class="skills spells">${SPELL_KEYS.map(spell => skill(`spell.${spell}`, SPELLS[spell].name, 0, 0, face(unit, { spell }))).join("")}</div>` : "") +
        `<div class="skills">${Object.entries(TRAINING[unit]).map(([what, { name, costs }]) => skill(`${unit}.${what}`, name, trainedLevel(trained, `${unit}.${what}`), costs.length)).join("")}</div></div>`;
    }).join(""));
    for (const button of roster.querySelectorAll("[data-train]")) button.onclick = () => {
      this.trainSel = button.dataset.train;
      this.trainKey = null;
      this.train(this.own);
    };
    const [unit, what] = this.trainSel.split("."), spell = unit === "spell", level = trainedLevel(trained, this.trainSel);
    const cost = trainingCost(trained, this.trainSel), why = field.whyNotTrain(this.trainSel);
    const { name, text } = spell ? SPELLS[what] : TRAINING[unit][what];
    const say = words => escapeHtml(words[0].toUpperCase() + words.slice(1));
    // The unit as it looks now, and as it will.
    const looks = spell ? wearing("shaman", { spell: what }) : wearing(unit) + (cost === null ? "" : `<i></i>${wearing(unit, { [this.trainSel]: level + 1 })}`);
    const about = this.q("#training .about");
    patch(about, `<div class="looks">${looks}</div><h3>${spell ? name : `${UNITS[unit].name}: ${name}`}</h3>` +
      (spell ? `<p>${escapeHtml(SPELLS[what].blurb(spellAmount(trained, what)))}${trained.spell && cost !== null ? ` Without spells placed, your next Shamans cast it instead of ${SPELLS[trained.spell].name}.${cost ? " A spell once learned stays yours." : ""}` : ""}</p>` :
        `${level ? `<p>Now: ${escapeHtml(text(level))}.</p>` : ""}${cost === null ? "" : `<p>${level ? "Next: " + escapeHtml(text(level + 1)) : say(text(1))}.</p>`}`) +
      (cost === null ? `<p><b>${spell ? "Your Shamans know it." : "Fully trained."}</b></p>` : !field.building("training") ? this.placeButton("training", field) : `<button type="button" class="slab green begin"${why ? " disabled" : ""}><span class="price">${cost ? `<span class="coin s"></span>${cost}` : "Free"}</span><small>${why === "not enough gold" ? "Not enough gold" : spell ? cost ? "Teach" : "Switch" : "Train"}</small></button>`));
    this.bindBuilding("#training", "training", field);
    const begin = this.q("#training .begin");
    if (begin) begin.onclick = () => this.h.train(this.trainSel);
    this.fit(this.q("#training"));
  }
  get researchOpen() { return !this.q("#research").hidden; }
  placeHubSign(point) {
    const sign = this.q("#hub-sign");
    sign.style.left = point.x + "px", sign.style.top = point.y + "px";
  }
  // `now` is the match clock, below zero during the building time.
  study(field, now) {
    const busy = field.researching, { tower, level, name, cost, time } = RESEARCH[this.studySel];
    const left = busy ? Math.max(0, Math.ceil(busy[1] - now)) : 0;
    const why = field.whyNotResearch(this.studySel);
    const ready = !busy && RESEARCH_BRANCHES.flat().some(key => !field.whyNotResearch(key));
    const sign = this.q("#hub-sign");
    const hub = field.building("hub");
    this.q(`[data-group="${TOWERS.hub.category}"]`).classList.toggle("call", !field.dead && !(hub && (this.solo || field.building("training"))));
    sign.hidden = !hub || !busy && !ready || field.dead || !this.ownArena || this.panelOpen;
    const key = JSON.stringify([[...field.researched], busy, left, why, ready, !!hub, !hub && field.gold < TOWERS.hub.lv[0].cost, this.studySel]);
    if (key === this.studyKey) return this.studyBars(busy, now);
    this.studyKey = key;
    sign.classList.toggle("ready", ready);
    sign.innerHTML = busy ? `${left}s<span class="bar"><i></i></span>` : "Research";
    for (const button of this.root.querySelectorAll("[data-study]")) {
      const id = button.dataset.study, { needs, name } = RESEARCH[id];
      const state = field.researched.has(id) ? "done" : busy?.[0] === id ? "busy" : needs && !field.researched.has(needs) ? "wait" : "open";
      for (const other of ["done", "busy", "wait", "open"]) button.classList.toggle(other, other === state);
      button.classList.toggle("linked", !!needs && field.researched.has(needs));
      button.classList.toggle("on", id === this.studySel);
      button.setAttribute("aria-label", `${name}, ${{ done: "researched", busy: "in progress", wait: "locked", open: "can be researched" }[state]}`);
      button.querySelector(".mark, .bar")?.remove();
      if (state !== "open") button.append(state === "busy" ? el("span", "bar", "<i></i>") : el("i", state === "done" ? "mark tick" : "mark lock"));
    }
    const done = field.researched.has(this.studySel), active = busy?.[0] === this.studySel;
    const missing = missingFor(field.researched, this.studySel);
    // What is missing is said in full; there is nothing to press while it is on its way.
    const coming = missing[0] && busy?.[0] === missing[0], names = missing.map(id => RESEARCH[id].name);
    const say = words => `<p><b>${escapeHtml(words)}.</b></p>`;
    const about = `<h3>${name}</h3><p>${escapeHtml(tower ? TOWERS[tower].blurb : `Every tower can be raised to level ${level}. The Hub grows with it.`)}</p>` +
      (done ? say("Researched") : !hub ? this.placeButton("hub", field) : active ? say(`Ready in ${left}s`) :
        missing.length ? `<p class="locked"><i class="lock"></i><b>Locked. ${coming ? `${names[0]} is ready in ${left}s${names[1] ? `, then research ${names[1]}` : ""}` : `Research ${names.join(", then ")} first`}.</b></p>` +
          (coming ? "" : `<button type="button" class="slab green go">Go to ${names[0]}</button>`) :
        `${busy ? say(`The Hub is busy. ${RESEARCH[busy[0]].name} is ready in ${left}s`) : why && why !== "not enough gold" ? say(why[0].toUpperCase() + why.slice(1)) : ""}<button type="button" class="slab green begin"${why ? " disabled" : ""}><span class="price"><span class="coin s"></span>${cost}</span><small>${why === "not enough gold" ? "Not enough gold" : `Research, ${time}s`}</small></button>`);
    if (about !== this.studyAbout) patch(this.q("#research .about"), this.studyAbout = about);
    this.bindBuilding("#research", "hub", field);
    const begin = this.q("#research .begin");
    if (begin) begin.onclick = () => this.h.research(this.studySel);
    const go = this.q("#research .go");
    if (go) go.onclick = () => this.showResearch(true, missing[0]);
    this.fit(this.q("#research"));
    this.studyBars(busy, now);
  }
  studyBars(busy, now) {
    if (!busy) return;
    const done = Math.max(0, Math.min(100, 100 - (busy[1] - now) / RESEARCH[busy[0]].time * 100));
    for (const bar of this.root.querySelectorAll("#hub-sign .bar i, #research .node .bar i")) bar.style.width = done + "%";
  }
  // Each tab carries the gold it spends.
  purses(field) {
    for (const [tab, gold] of [["build", field.gold], ["send", field.sendGold]]) {
      const element = this.q(`[data-tab="${tab}"]`);
      element.querySelector(".g").textContent = gold < 1e5 ? Math.floor(gold) : shortNumber(gold);
      if (this.paidRound && field.round > this.paidRound) element.classList.add("paid"), setTimeout(() => element.classList.remove("paid"), 1000);
    }
    if (!this.solo && this.paidRound && field.round > this.paidRound) this.banner(this.roundName(field.round), `+${shortNumber(buildAllowance(field.round))} build gold, +${shortNumber(sendAllowance(field.round))} send gold`);
    this.paidRound = field.round;
    const count = this.q('[data-tab="send"] .count'), waiting = this.solo ? [...waveCounts(soloWave(field.round)).values()].reduce((sum, n) => sum + n) : field.outboxCount;
    count.hidden = !waiting;
    count.textContent = waiting;
  }
  // What is queued for the next wave (wave-queue.js).
  wave(field) {
    if (this.tab !== "send") return;
    if (this.solo) return this.soloNote(field.round);
    const again = this.q(".wave .again"), empty = !field.outbox.length;
    again.hidden = empty && !field.lastWave.length;
    again.textContent = empty ? "Same again" : "Clear";
    again.disabled = field.dead || empty && !field.lastWave.some(([key]) => !field.whyNotSend(key));
    this.queue.show(field);
  }
  soloNote(round) {
    const { name, tip } = soloWave(round), key = "solo" + round;
    if (key === this.waveKey) return;
    this.waveKey = key;
    this.q(".wave .again").hidden = true;
    this.q(".wave .units").innerHTML = `<p><b>${name}</b><br>${tip}</p>`;
  }
  seats(e) {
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
        d.innerHTML = playerPortrait(l.seat) + '<div class="hp"><i></i><b></b></div><div class="nm txt"></div>';
        d.onclick = () => this.h.watch(l.seat);
        this.seatEls.set(l.seat, d);
      }
      d.style.setProperty("--c", hexColor(l.color));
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
  watching(e, aiming) {
    let t = this.q("#watching");
    this.ownArena = !e;
    if (e) this.showResearch(false);
    t.classList.toggle("on", !!e), e && (t.textContent = aiming ? `${aiming === "spells" ? "Tap where your Shamans cast on" : "Tap where your Troll throws at"} ${e} \xB7 tap here when done` : `Watching ${e} \xB7 tap to go back`);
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
    return s;
  }
  popup(e, t, n) {
    let i = this.q("#popup");
    if (!t) {
      i.classList.remove("on");
      this.positionFeed();
      return;
    }
    let s = TOWERS[t.type],
      o = s.lv[t.lvl + 1],
      c = sellValue(t);
    i.innerHTML = `<button class="cross" aria-label="Close"></button><div class="h txt">${s.name}${s.lv.length > 1 ? ` \xB7 Lv ${t.lvl + 1}` : ""}</div>${t.type === "barricade" ? '<div class="st">Only blocks. Pick a tower and tap here to build on it.</div>' : (s.trap ? `<div class="st">${TRAP_SAYS[t.state]}</div>` : "") + factsHtml(t.type, t.lvl, !!o) + combosHtml(t.type)}` + `<div class="acts">` + (n.upgradeNeeds(t) ? `<button class="needs slab"><i class="lock"></i> Needs ${RESEARCH[n.upgradeNeeds(t)].name}</button>` : o ? `<button class="up slab green"${n.gold < o.cost ? " disabled" : ""}>Upgrade<span class="price"><span class="coin s"></span>${o.cost}</span></button>` : "") + `<button class="sell slab red">${t.type === "mine" ? "Remove mine" : `Sell<span class="price"><span class="coin s"></span>${c}</span>`}</button></div>`;
    const needs = n.upgradeNeeds(t), research = i.querySelector(".needs");
    if (research) research.onclick = f => {
      f.stopPropagation(), this.showResearch(true, needs);
    };
    let l = i.querySelector(".up");
    l && (l.onclick = f => {
      f.stopPropagation(), this.h.upgrade(t);
    }), i.querySelector(".cross").onclick = f => {
      f.stopPropagation(), this.h.closePopup();
    }, i.querySelector(".sell").onclick = f => {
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
    const left = bounds.left + 6;
    popup.style.width = Math.max(100, Math.min(248, right - left)) + "px";
    // On a short screen it lies over the build menu, and is drawn smaller if even that is not enough.
    let bottom = window.innerHeight - bounds.bottom - 8;
    if (popup.offsetHeight > bottom - top) bottom = window.innerHeight - 8;
    const scale = Math.min(1, (bottom - top) / popup.offsetHeight);
    popup.style.setProperty("--fit", scale);
    const width = popup.offsetWidth * scale,
      height = popup.offsetHeight * scale;
    popup.style.left = Math.max(left + width / 2, Math.min(right - width / 2, e.x)) + "px";
    popup.style.top = Math.max(top + height, Math.min(bottom, e.y - 10 - height >= top ? e.y - 10 : e.y + 70 + height)) + "px";
  }
};
// The numbers of one level; with `next`, what the upgrade makes of them.
function factsHtml(type, lvl, next = false) {
  const after = new Map(next ? towerFacts(type, lvl + 1) : []);
  return `<dl class="facts">${towerFacts(type, lvl).map(([label, value]) =>
    `<dt>${label}</dt><dd>${value}${next && after.get(label) !== value ? ` <i>\u2192 ${after.get(label)}</i>` : ""}</dd>`).join("")}</dl>`;
}
function combosHtml(type) {
  const combos = towerCombos(type);
  return combos.length ? `<div class="combos">${combos.map(combo =>
    `<div><b style="--combo:${combo.color}">${combo.name}</b> with ${combo.other}: ${combo.text.replace(`${combo.other}: `, "")}</div>`).join("")}</div>` : "";
}
const TRAP_SAYS = { [TRAP.set]: "Set. Rivals see it once a creature steps on it.", [TRAP.waiting]: "Works from the next wave on.", [TRAP.used]: "Done for this wave. Set again for the next." };
function buildTip(key) {
  const spec = buildSpec(key);
  return `<div class="h txt">${spec.name}</div><div class="st">${escapeHtml(spec.blurb)}</div>` + (key === "rockRemover" ? "" : factsHtml(key, 0) + combosHtml(key));
}
// A unit as it would set out now, training and round included.
function unitTip(key, trained, round) {
  const unit = UNITS[key], { hp, speed, armor, lives, resist, slowed, regrowth, spell } = unitStats(key, trained, round), count = packSize(key, trained);
  const facts = [["Health", shortNumber(hp)], ["Speed", +speed.toFixed(2)], ["Armour", armor], ["Lives per escape", lives]];
  if (count > 1) facts.unshift(["Count", count]);
  if (resist) facts.push(["Splash damage", `\u2212${Math.round(resist * 100)}%`]);
  if (slowed) facts.push(["Slows on it", `+${Math.round((slowed - 1) * 100)}%`]);
  if (regrowth) facts.push(["Heals", `${+(regrowth * 100).toFixed(2)}% a second`]);
  if (spell) facts.push(["Casts", `every ${spell.every.toFixed(1)}s`], ["Reach", `${spell.reach.toFixed(1)} tiles`]);
  const words = [unit.description, spell && `${SPELLS[spell.key].name}: ${SPELLS[spell.key].blurb(spell.amount)}`].filter(Boolean);
  return `${unitFace(key, lookOf(key, trained))}<div class="h txt">${unit.name}</div>${words.map(line => `<div class="st">${escapeHtml(line)}</div>`).join("")}<dl class="facts">${facts.map(([label, value]) => `<dt>${label}</dt><dd>${value}</dd>`).join("")}</dl>`;
}
// A unit in what its training gives it to wear.
function wear(card, unit, trained) {
  const face = card.querySelector("unit-face"), look = String(lookOf(unit, trained));
  if (face.getAttribute("look") !== look) face.setAttribute("look", look);
}
export function escapeHtml(r) {
  return String(r).replace(/[&<>"']/g, e => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[e]);
}
