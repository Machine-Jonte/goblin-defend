// The black screen with the ember: it lifts for a drawn scene only, never in the
// middle of covering one, and says so when nothing will come.
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const {LoadingScreen} = require("../src/ui/loading.js");

const html = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
assert(html.indexOf("background: #000") < html.indexOf("<script"), "Black before anything is fetched");
assert(html.indexOf('id="loading"') < html.indexOf("<script"), "The ember does not wait for a script");

function screen(hidden) {
  const s = {frames: [], fades: [], why: {}};
  const classes = new Set();
  s.el = {hidden, style: {opacity: hidden ? 0 : 1}, querySelector: () => s.why,
    classList: {add: c => classes.add(c), remove: c => classes.delete(c), contains: c => classes.has(c)},
    animate({opacity}) {
      const fade = {to: opacity[1]};
      fade.finished = new Promise((done, cancelled) => { fade.done = done; fade.cancel = () => cancelled(new Error("cancelled")); });
      s.fades.push(fade);
      return fade;
    }};
  globalThis.getComputedStyle = el => el.style;
  globalThis.requestAnimationFrame = f => s.frames.push(f);
  s.rest = () => new Promise(done => setImmediate(done));
  s.drawn = async () => { for (let i = 0; i < 2; i++) { s.frames.splice(0).forEach(f => f()); await s.rest(); } };
  s.over = () => classes.has("over");
  s.loading = new LoadingScreen(s.el);
  return s;
}
(async () => {
  let s = screen(false);
  assert(s.loading.covered, "It is up from the first frame");
  s.loading.reveal(); await s.rest();
  assert.equal(s.fades.length, 0, "The page takes the picture over first");
  await s.drawn();
  assert.equal(s.fades.at(-1).to, 0); assert(!s.el.hidden); assert.equal(s.el.style.pointerEvents, "none", "The menu can be used at once");
  s.fades.at(-1).done(); await s.rest();
  assert(s.el.hidden);

  s.loading.cover();
  assert(!s.el.hidden); assert(!s.loading.covered, "Not black yet: the menu still shows"); assert.equal(s.el.style.pointerEvents, "");
  s.fades.at(-1).done(); await s.rest();
  assert(s.loading.covered);

  s.loading.reveal(); await s.drawn();
  s.loading.cover(); await s.rest();
  assert(!s.el.hidden, "Covering again wins over the fade it interrupts");
  s.fades.at(-1).done(); await s.rest();
  assert(s.loading.covered && !s.el.hidden);

  s.loading.fail(new Error("no graphics")); await s.rest();
  assert(s.over()); assert.equal(s.why.textContent, "no graphics"); assert(!s.el.hidden);
  s.loading.fail(new Error("again")); assert.equal(s.why.textContent, "no graphics", "The first reason stays");
  console.log("loading screen passed");
})().catch(error => { console.error(error); process.exit(1); });
