const assert = require("node:assert/strict");
const {existsSync} = require("node:fs");
const {join} = require("node:path");
const {Sound} = require("../src/sound.js");
const {MUSIC} = require("../src/music-tracks.js");

// A pretend audio context that writes down what is started, faded and stopped.
function setup() {
  const sources = [], reads = [], waiting = [];
  const node = more => ({connect() {}, disconnect() {}, ...more});
  const param = () => ({value:1, to:null, setValueAtTime() {}, cancelScheduledValues() {}, setTargetAtTime(to) {this.to = to;}});
  const sound = new Sound();
  sound.ctx = {
    state:"running", currentTime:0, destination:{},
    createGain:() => node({gain:param()}),
    createDynamicsCompressor:() => node({threshold:{}, knee:{}, ratio:{}, attack:{}, release:{}}),
    createBufferSource() {
      const source = node({start(at, offset) {this.offset = offset;}, stop(at) {this.stoppedAt = at;}});
      sources.push(source);
      return source;
    },
    decodeAudioData(bytes, resolve) {waiting.push(() => resolve({getChannelData:() => new Float32Array(9)}));},
    suspend() {this.state = "suspended"; return Promise.resolve();},
    resume() {this.state = "running"; return Promise.resolve();}
  };
  sound.connect();
  sound.effectsSettled = true;
  sound.read = async name => (reads.push(name), new ArrayBuffer(8));
  const flush = async () => {
    for (let i = 0; i < 5; i++) {
      await new Promise(resolve => setImmediate(resolve));
      waiting.splice(0).forEach(done => done());
    }
    await new Promise(resolve => setImmediate(resolve));
  };
  return {sound, sources, reads, flush};
}

async function run() {
  for (const {file, loop} of Object.values(MUSIC)) {
    assert(existsSync(join(__dirname, "../assets", file)), file + " is there");
    assert(loop[1] > loop[0]);
  }

  const {sound, sources, reads, flush} = setup();
  sound.loadMusic();
  await flush();
  assert.equal(sound.playing.name, "menu");
  assert.equal(sources[0].offset, MUSIC.menu.loop[0]);
  for (let i = 0; i < 3; i++) sound.setMusic("menu"), sound.applySettings();
  await flush();
  assert.equal(sources.length, 1, "Going from menu to menu never restarts the track");

  const menu = sound.playing;
  sound.setMusic("match");
  assert.equal(menu.source.stoppedAt, undefined, "The menu track plays on until the other is ready");
  await flush();
  assert.equal(sound.playing.name, "match");
  assert.equal(sound.playing.gain.gain.to, 1);
  assert.equal(menu.gain.gain.to, 0);
  assert(menu.source.stoppedAt >= 1.5, "The menu track fades before it stops");
  sound.setMusic("menu");
  await flush();
  assert.equal(sound.playing.name, "menu");
  assert.deepEqual(reads, [MUSIC.menu.file, MUSIC.match.file], "Each file is fetched once");

  sound.setMusic("match"), sound.setMusic("menu"), sound.setMusic("match"), sound.setMusic("menu");
  await flush();
  assert.equal(sources.length, 3, "Changing back before the other is ready changes nothing");
  sound.setMusic("match"), sound.setMusic("menu"), sound.setMusic("match");
  await flush();
  assert.equal(sources.length, 4, "Asked for twice, a track starts once");

  sound.setHidden(true);
  assert.equal(sound.ctx.state, "suspended", "A hidden game is silent");
  sound.setHidden(false);
  assert.equal(sound.ctx.state, "running");

  const quiet = setup();
  quiet.sound.muted = true;
  quiet.sound.loadMusic();
  await quiet.flush();
  assert.equal(quiet.reads.length, 0, "Muted, no music is fetched");
  quiet.sound.setMuted(false);
  await quiet.flush();
  assert.equal(quiet.sound.playing.name, "menu");
  console.log("music: ok");
}

globalThis.document ??= {hidden:false};
run().catch(error => {
  console.error(error);
  process.exit(1);
});
