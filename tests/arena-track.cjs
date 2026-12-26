// Smooth playback of an arena between uneven updates.
const assert = require("node:assert/strict");
const path = require("node:path");
const {buildSync} = require("esbuild");
const built = buildSync({entryPoints: [path.join(__dirname, "../src/net/snapshot.js")], bundle: true, format: "cjs", write: false, platform: "node"});
const loaded = {exports: {}};
new Function("module", "exports", "require", built.outputFiles[0].text)(loaded, loaded.exports, require);
const {ArenaTrack} = loaded.exports;
const row = (id, x, dying = 0) => [x, 3, "orc", 100, dying, id];

// A creature walking one tile a second, reported 10 times a second with up to
// 60 ms of jitter, must move on every 60 Hz frame and never go backwards.
{
  const track = new ArenaTrack();
  let next = 0, last = null, still = 0, frames = 0, seed = 7;
  const jitter = () => ((seed = seed * 16807 % 2147483647) / 2147483647) * .06;
  let due = jitter();
  for (let now = 0; now < 20; now += 1 / 60) {
    while (due <= now) { track.push(next, now, [row(1, next)], []); next = Math.round((next + .1) * 10) / 10; due = next + jitter(); }
    if (!track.entries.length) continue;
    track.advance(now);
    const [creep] = track.sample().creeps;
    if (last !== null && now > 1) {
      frames++;
      assert(creep.x >= last - 1e-9, "Never backwards");
      assert(creep.x - last < .05, "Never a jump");
      if (creep.x - last < 1e-6) still++;
      assert(now - creep.x < .3, "Stays close to the host");
    }
    last = creep.x;
  }
  assert(frames > 1000);
  assert(still / frames < .01, `Stood still on ${still} of ${frames} frames`);
}
// A death waits until the drawing reaches it, then shows where it happened.
{
  const track = new ArenaTrack();
  track.push(1, 1, [row(5, 1)], []);
  track.push(1.1, 1.1, [], []);
  const ends = new Map([[5, {T: 1.05, x: 1.05, y: 3, dying: true}]]);
  track.head = 1.02;
  let [creep] = track.sample(ends).creeps;
  assert(!creep.dying && creep.x > 1 && creep.x < 1.05);
  track.head = 1.06;
  assert.deepEqual(track.sample(ends).creeps, []);
  const corpse = new ArenaTrack();
  corpse.push(1, 1, [row(5, 1)], []);
  corpse.push(1.1, 1.1, [row(5, 1.05, 1)], []);
  corpse.head = 1.02;
  assert.equal(corpse.sample(ends).creeps[0].dying, false);
  corpse.head = 1.06;
  [creep] = corpse.sample(ends).creeps;
  assert.equal(creep.dying, true);
  assert.equal(creep.x, 1.05);
}
// A new match restarts the clock instead of easing across it.
{
  const track = new ArenaTrack();
  track.push(50, 1, [row(1, 1)], []);
  track.push(0, 2, [row(1, 4)], []);
  assert.equal(track.entries.length, 1);
  track.advance(2);
  assert.equal(track.sample().creeps[0].x, 4);
}
console.log("arena track passed");
