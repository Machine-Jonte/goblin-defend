const assert = require("node:assert/strict");

// The menu's list of hosted games: empty, after a failure, and where the app is only drawn.
const path = require("node:path");
const loaded = {exports: {}};
const {outputFiles: [{text}]} = require("esbuild").buildSync({entryPoints: [path.join(__dirname, "../src/ui/menu.js")], bundle: true, format: "cjs",
  write: false, platform: "node", loader: {".txt": "text"}, external: ["../../index.jsx"], jsx: "automatic"});
new Function("module", "exports", "require", "document", "window", text)(loaded, loaded.exports, name => name.endsWith("index.jsx") ? {} : require(name),
  {createElement: () => ({content: {childNodes: []}, getContext: () => null})}, {});
const {Menu} = loaded.exports;

const timers = new Set();
globalThis.setTimeout = run => (timers.add(run), run);
globalThis.clearTimeout = run => timers.delete(run);

function title(list) {
  timers.clear();
  const games = {innerHTML: "", querySelectorAll: () => []}, host = {disabled: false};
  const menu = Object.assign(Object.create(Menu.prototype), {mode: "title", menuVersion: 1, sdk: {rooms: {list: () => list()}},
    el: {querySelector: query => query === ".games" ? games : host}});
  return {menu, games, host};
}
const fail = (message, code) => () => Promise.reject(Object.assign(new Error(message), {code}));

(async () => {
  {
    let answer = async () => [];
    const {menu, games, host} = title(() => answer());
    await menu.poll();
    assert.match(games.innerHTML, /No games hosted right now/);
    answer = fail("bad gateway");
    await menu.poll();
    assert.match(games.innerHTML, /Could not load games/);
    assert.equal(timers.size, 1, "A failure is tried again");
    answer = async () => [];
    await menu.poll();
    assert.match(games.innerHTML, /No games hosted right now/, "The same list as before the failure takes its place");
    assert.equal(host.disabled, false);
  }
  {
    const {menu, games, host} = title(fail("This is a preview.", "preview_only"));
    await menu.poll();
    assert.match(games.innerHTML, /Open in AppFold to play with friends/);
    assert.equal(host.disabled, true, "Nor can a game be hosted there");
    assert.equal(timers.size, 0, "It is not asked again");
  }
  console.log("Hosted games: empty, back after a failure, and not asked for in a view that only draws the app");
})();
