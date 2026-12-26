const assert = require("node:assert/strict");

// The pop-ups of a match: every way to close one, and presses that are not meant for them.
const path = require("node:path");
const bundle = (entry, page) => {
  const loaded = {exports: {}};
  const {outputFiles: [{text}]} = require("esbuild").buildSync({entryPoints: [path.join(__dirname, entry)], bundle: true, format: "cjs",
    write: false, platform: "node", loader: {".txt": "text"}, external: ["../../index.jsx"], jsx: "automatic"});
  new Function("module", "exports", "require", "document", "window", text)(loaded, loaded.exports, name => name.endsWith("index.jsx") ? {} : require(name), page, {});
  return loaded.exports;
};
const page = {createElement: () => ({content: {childNodes: []}, getContext: () => null})};
const {Hud} = bundle("../src/ui/hud.js", page), {Game} = bundle("../src/input/game.js", page);

// Where a press lands: the names of what it is inside of.
const on = (...inside) => ({inside, closest: query => query.split(", ").some(part => inside.includes(part)) || null});
{
  const closed = [], clicks = [], sound = {click: () => clicks.push(1)};
  const hud = Object.assign(Object.create(Hud.prototype), {root: {contains: target => target.inside.includes("#hud")},
    h: {closePopup: () => closed.push("popup")}, closePanels: () => closed.push("panels")});
  const press = (target, button = 0) => {
    closed.length = 0, hud.press({target, button}, sound);
    return [closed.length > 0, hud.strayClick];
  };
  assert.deepEqual(press(on("#hud", "#popup", "#hud .cross")), [true, true], "A cross closes at once, and its click hits nothing below");
  assert.deepEqual(closed, ["panels", "popup"]);
  assert.equal(clicks.length, 1);
  assert.deepEqual(press(on("#hud", "#popup")), [false, false], "The rest of the pop-up works as before");
  assert.deepEqual(press(on("#hud", ".study")), [false, false]);
  assert.deepEqual(press(on("#hud", ".card")), [false, false], "A card decides for itself");
  assert.deepEqual(press(on("#hud")), [true, false], "The HUD beside it closes it, and its button still works");
  assert.deepEqual(press(on()), [false, true], "The board is the game's; its click is not for a panel that comes up");
  assert.deepEqual(press(on("#hud", "#popup", "#hud .cross"), 2), [false, true], "Only the main button");
}
{
  const calls = [];
  const hud = {popupOpen: false, popup: at => (hud.popupOpen = !!at, calls.push(at ? "open" : "close")), showBuilding: type => calls.push(type)};
  const game = Object.assign(Object.create(Game.prototype), {hud, popupTower: null, match: {field: {}},
    world: {toScreen: () => ({x: 1, y: 1})}, view: {showGhost() {}}});
  game.openPopup({type: "watch", lvl: 0, c: 1, r: 1});
  // The Hub opened straight from a tower's pop-up used to leave that one behind, with a dead cross.
  game.openPopup({type: "hub", lvl: 0, c: 5, r: 5});
  assert.deepEqual(calls, ["open", "close", "hub"]);
  assert.equal(game.popupTower, null);
  hud.popupOpen = true, game.closePopup();
  assert.equal(hud.popupOpen, false, "Closed even with no tower on record");
}
console.log("PASS: crosses close as they are pressed, no pop-up is left behind, stray clicks hit nothing.");
