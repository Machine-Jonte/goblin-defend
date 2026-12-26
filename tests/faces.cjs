// The live portraits: every creature's face is found and moves, whatever it wears, its
// still is its own, and the page asks for pictures only while somebody can see them.
const assert = require("node:assert/strict");
require("../src/rules/catalog.js");
const { lookOf, readLook, SPELL_KEYS, SEND_KEYS, TRAINING } = require("../src/rules/training.js");
const { CREATURES } = require("../src/models/creatures.js");
const { loaded } = require("../src/models/models.js");
const { Face, FACES, MOVES, TEMPERS, faceShape } = require("../src/render/face-rig.js");
const { drawFace } = require("../src/render/unit-portrait.js");

for (const key of SEND_KEYS) {
  assert(FACES[key] && TEMPERS[key], `${key} has a face`);
  const made = CREATURES[key](), shapeOf = faceShape(made, key), most = Object.fromEntries(Object.entries(TRAINING[key]).map(([what, { costs }]) => [`${key}.${what}`, costs.length]));
  loaded.set(`gd2-${key}`, { ...made, spec: { walk: "Walk", size: 1.3 } });
  const looks = [{}, most, ...(key === "shaman" ? SPELL_KEYS.map(spell => ({ ...most, spell })) : [])].map(trained => lookOf(key, trained));
  for (const look of looks) {
    const shape = shapeOf(readLook(key, look));
    assert.equal(shape.userData.eyes, 2, `${key} ${look}: both eyes are found`);
    shape.morphAttributes.position.forEach(({ array }, i) => {
      const far = array.reduce((far, v) => Math.max(far, Math.abs(v)), 0);
      assert(far > .003 && far < .25, `${key} ${look}: ${MOVES[i]} moves the face, and not out of it (${far})`);
    });
  }
  const stills = looks.map(look => Buffer.from(drawFace(key, look, 48)).toString("base64"));
  assert.equal(new Set(stills).size, looks.length, `${key}: gear shows on the still`);
  // Round again without a jump, and the same after any number of rounds.
  const { every, at } = TEMPERS[key], flat = t => Object.values(at(t)).flat();
  flat(0).forEach((v, i) => assert(Math.abs(v - flat(every - 1e-6)[i]) < .01, `${key}: its temper joins up`));
  const face = new Face(CREATURES[key](), key);
  face.wear(readLook(key, looks[0]));
  face.pose(1.3);
  const once = face.head.quaternion.toArray();
  for (let t = 0; t < 40; t += .7) face.pose(t);
  face.pose(1.3 + every);
  face.head.quaternion.toArray().forEach((v, i) => assert(Math.abs(v - once[i]) < 1e-4, `${key}: turning does not add up`));
}

// The page's side, with a worker that only takes notes.
(async () => {
  const sent = [], workers = [];
  let look;
  globalThis.document = { hidden: false, addEventListener: (_, run) => document.wake = run };
  globalThis.OffscreenCanvas = class { transferToImageBitmap() {} };
  globalThis.IntersectionObserver = class { constructor(run) { look = run; } observe() {} unobserve() {} disconnect() {} };
  globalThis.Worker = class { constructor() { workers.push(this); } postMessage(data) { data.faces === "draw" && sent.push(data); } terminate() { this.ended = true; } };
  URL.createObjectURL = () => "blob:", URL.revokeObjectURL = () => {};
  globalThis.devicePixelRatio = 2;
  const { outputFiles: [{ text }] } = await require("esbuild").build({ entryPoints: [`${__dirname}/../src/render/face-thread.js`], bundle: true, write: false, format: "cjs", loader: { ".txt": "text" }, logLevel: "error" });
  const thread = { exports: {} };
  new Function("module", "exports", text)(thread, thread.exports);
  const { FaceDrawer, faceSize } = thread.exports, drawer = new FaceDrawer(), later = ms => new Promise(done => setTimeout(done, ms));
  assert.deepEqual([faceSize(30, 1), faceSize(62, 2), faceSize(400, 2), faceSize(62, 2, 96)], [64, 128, 240, 96]);
  const face = unit => ({ unit, look: 0, key: unit + ".0", clientWidth: 40, painted: 0, paint() { this.painted++; }, still() { this.stood = true; } });
  const faces = [face("orc"), face("orc"), face("troll")], picture = { close() {} };
  faces.forEach(one => drawer.add(one));
  await later(30);
  assert.equal(workers.length, 0, "no worker before a face is in sight");
  look(faces.map(target => ({ target, isIntersecting: true })));
  await later(30);
  assert.deepEqual(sent.map(({ list }) => list), [[["orc", 0, 96], ["troll", 0, 96]]], "each look is drawn once");
  await later(150);
  assert.equal(sent.length, 1, "one picture is asked for at a time");
  const answer = () => workers[0].onmessage({ data: { faces: "drawn", picture, tall: 96, ms: 1 } });
  answer();
  assert.deepEqual(faces.map(one => one.painted), [1, 1, 1]);
  await later(100);
  assert.equal(sent.length, 2);
  document.hidden = true, answer();
  await later(150);
  assert.equal(sent.length, 2, "a hidden page asks for nothing");
  document.hidden = false, document.wake();
  await later(100);
  assert.equal(sent.length, 3);
  console.warn = () => {};
  workers[0].onmessage({ data: { faces: "error", error: "context lost" } });
  assert(workers[0].ended && faces.every(one => one.stood), "without WebGL the stills are put back");
  await later(100);
  assert.equal(sent.length, 3);
  const { playerPortrait } = require("../src/render/face-thread.js");
  assert.deepEqual([1, 2, 3, 4].map(seat => playerPortrait(seat).match(/unit="(\w+)"/)[1]), ["goblin", "orc", "shaman", "troll"], "each seat has a face of its own");
  console.log("PASS: four faces blink, scowl and speak at every look; pictures are asked for one at a time, and only in sight.");
  process.exit();
})();
