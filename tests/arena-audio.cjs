const assert = require("node:assert/strict");
const {Game} = require("../src/input/game.js");
const {Sound, MIX, MAX_ARENA_VOICES, cueFor} = require("../src/sound.js");
const {CLIPS} = require("../src/sound-clips.js");
const {TOWERS, UNITS} = require("../src/rules/config.js");
const {Field} = require("../src/rules/field.js");
const {createPeers} = require("./host-authority.cjs");

function presentation(match) {
  const game = Object.create(Game.prototype);
  const sound = new Sound();
  const played = [];
  sound.play = (key, arena = false) => played.push({seat:sound.arenaSeat, key, arena});
  game.sound = sound;
  game.world = {camera:{},toScreen:() => ({x:0,y:0})};
  game.view = Object.fromEntries(["clear","setColor","setRoute","frame","setObstacles","setCheckpoints",
    "syncTowers","setLives","showMarks","syncCreeps","syncShots","showGhost","fired","towerEffect","impact",
    "lightning"].map(key => [key, () => {}]));
  game.hud = Object.fromEntries(["select","hint","setSolo","watching","pop","banner","popup"]
    .map(key => [key, () => {}]));
  game.relayout = () => {};
  game.scratch = new Field(0);
  game.attach(match);
  match.ui = {on:(kind, value) => {
    if (["event","snap","field"].includes(kind)) game.on(kind,value);
  }};
  return {game,sound,played};
}

// A Sound on a pretend audio context whose clock the test moves. Voices end by themselves.
function mixer() {
  const voices = [];
  const param = () => ({value:1,setValueAtTime() {},setTargetAtTime() {},cancelScheduledValues() {}});
  const node = more => ({connect() {},disconnect() {},...more});
  const clock = {
    state:"running", now:10, destination:{},
    get currentTime() {return this.now;},
    set currentTime(now) {
      this.now = now;
      for (const voice of voices) if (!voice.ended && voice.endsAt <= now) voice.ended = true, voice.onended();
    },
    createGain:() => node({gain:param()}),
    createDynamicsCompressor:() => node({threshold:{},knee:{},ratio:{},attack:{},release:{}}),
    createBufferSource() {
      const voice = node({playbackRate:{value:1},
        start(at, offset, length) {this.offset = offset;this.endsAt = at + length / this.playbackRate.value;},
        stop(at) {this.stoppedAt = at;this.endsAt = at;}});
      voices.push(voice);
      return voice;
    }
  };
  const sound = new Sound();
  sound.ctx = clock;
  sound.connect();
  sound.buffers.effects = {};
  sound.marker = 0;
  return {sound,voices,clock};
}

async function run() {
  const room = createPeers([1,2,3]);
  room.start();
  room.play();
  const host = room.hostMatch();
  const clients = [presentation(host), presentation(room.peers.get(2).match)];
  let id = 10000;
  function events() {
    for (const [seat, field] of host.authoritativeFields) {
      field.emit("fire",{c:4,r:7,type:"watch",aim:0});
      field.emit("kill",{id:++id,x:5,y:7,unit:"goblin"});
      field.emit("leak",{id:++id,x:5,y:15,unit:"goblin",lives:1});
      field.emit("incoming",{from:seat % 3 + 1,kind:"goblin"});
      field.emit("round",{n:2});
    }
    host.broadcastFields(true);
    room.drain();
    room.settle();
    for (const {game} of clients) game.visualFrame();
  }
  for (const seat of [1,2,3,1,3,2,1]) {
    for (const client of clients) {
      client.game.hudHandlers().watch(seat);
      client.game.visualFrame();
      const before = client.played.length;
      client.game.visualFrame();
      assert.equal(client.played.length,before,"Repeated snapshots do not replay audio");
      client.played.length = 0;
    }
    events();
    for (const {game,played} of clients) {
      assert.deepEqual(played.map(sound => sound.key),["fire.watch","kill.small","leak","incoming","income"],
        `Host/guest watching ${seat}: simultaneous events in three arenas play once`);
      assert(played.every(sound => sound.seat === seat && sound.arena),
        "Every dispatched gameplay sound belongs to the currently watched arena");
      game.hudHandlers().watch(seat === 3 ? 1 : 3);
      game.visualFrame();
      const before = played.length;
      game.hudHandlers().watch(seat);
      game.visualFrame();
      assert.equal(played.length,before,"Returning to an arena never repeats heard events");
      game.sound.build();
      game.sound.sell();
      game.sound.send();
      game.on("action",{error:"not enough gold"});
      assert(played.slice(-4).every(sound => !sound.arena),"Local UI feedback remains independent");
    }
  }
  const guest = clients[1];
  guest.game.hudHandlers().watch(2);
  guest.played.length = 0;
  const field = host.authoritativeFields.get(2);
  field.emit("incoming",{kind:"goblin",from:1});
  field.T += 5;
  guest.game.match.ownEventSequence = 0; // Reconnect baseline with retained event history.
  host.broadcastFields(true);
  room.drain();
  room.settle();
  guest.game.visualFrame();
  assert.equal(guest.played.length,0,"Reconnect does not sound stale own-arena events");
  field.emit("incoming",{kind:"goblin",from:1});
  host.broadcastFields(true);
  room.drain();
  room.settle();
  guest.game.visualFrame();
  assert.deepEqual(guest.played.map(sound => sound.key),["incoming"],"Fresh reconnect events sound once");
  guest.game.watch = 999;
  guest.game.syncAudioView();
  assert.equal(guest.sound.arenaSeat,2,"Removed watch target falls back to own arena");
  guest.game.match.gen++;
  guest.game.syncAudioView();
  assert.equal(guest.game.audioSequences.size,0,"New games reset per-arena replay history");

  // Every tower that shoots, every trap and every creature has a sound, and a place in the mix.
  for (const [type, tower] of Object.entries(TOWERS)) {
    if (tower.trap) assert(CLIPS[cueFor(type === "snare" ? "snare" : "plank",{c:1,r:1})],`${tower.name} is heard`);
    else if (!["drum","totem","mine","barricade","hub","training"].includes(type)) assert(CLIPS[cueFor("fire",{type})],`${tower.name} is heard`);
  }
  for (const unit of Object.keys(UNITS)) {
    assert(CLIPS[cueFor("kill",{unit})],`${unit} is heard`);
    assert(CLIPS[cueFor("incoming",{kind:unit})],`${unit} is announced`);
  }
  assert.deepEqual(Object.keys(MIX).sort(),Object.keys(CLIPS).sort(),"Every cue has takes and a level");

  const {sound, voices, clock} = mixer();
  sound.setArena(1);
  sound.playArena("incoming",{kind:"goblin"},1);
  sound.playArena("round",{n:2},1);
  sound.send();
  const active = [...sound.voices].filter(voice => voice.arena);
  assert.equal(active.length,2);
  const count = voices.length;
  sound.setArena(2);
  assert(active.every(voice => voice.source.stoppedAt <= clock.currentTime + .03),
    "Switch stops every previous-arena tail at once");
  assert.equal(voices.at(-1).stoppedAt,undefined,"Switch leaves the local UI voice alone");
  assert.equal(sound.voices.size,1);
  sound.playArena("incoming",{kind:"goblin"},1);
  assert.equal(voices.length,count,"Other-seat dispatch is excluded");
  sound.playArena("incoming",{kind:"goblin"},2);
  assert.equal(voices.length,count + 1,"New arena is audible without old-arena throttle");
  sound.setArena(null,true);
  assert(![...sound.voices].some(voice => voice.arena),"Leaving/reconnecting cancels arena audio");

  // A big fight: hundreds of events, a bounded number of voices, no take twice
  // running, and the leak still comes through.
  sound.setArena(1);
  const towers = Object.keys(TOWERS), units = Object.keys(UNITS);
  for (let i = 0; i < 600; i++) {
    clock.currentTime += .01;
    sound.playArena("fire",{type:towers[i % towers.length]},1);
    sound.playArena("hit",{type:["siege","cannon","mage","poison"][i % 4]},1);
    sound.playArena("kill",{unit:units[i % units.length]},1);
    const heard = [...sound.voices].filter(voice => voice.arena);
    assert(heard.length <= MAX_ARENA_VOICES,"Voices stay capped in a big fight");
    for (const voice of heard) assert(heard.filter(other => other.name === voice.name).length <= MIX[voice.name].voices);
  }
  sound.playArena("leak",{unit:"goblin"},1);
  assert([...sound.voices].some(voice => voice.name === "leak"),"A leak is heard over any fight");
  const takes = [];
  for (let i = 0; i < 20; i++) {
    clock.currentTime += 1;
    sound.build();
    takes.push(voices.at(-1).offset);
  }
  assert(takes.every((take, i) => take !== takes[i - 1]),"No take plays twice in a row");
  clock.state = "suspended";
  const before = voices.length;
  sound.build();
  assert.equal(voices.length,before,"Nothing piles up while the phone holds the sound");

  // Settings: defaults, and what players saved before there was music.
  const saved = value => {
    globalThis.localStorage = {getItem:() => JSON.stringify(value),setItem() {}};
    const {muted, volume, effects, music} = new Sound();
    delete globalThis.localStorage;
    return [muted,volume,effects,music];
  };
  assert.deepEqual(saved(null),[false,80,100,35]);
  assert.deepEqual(saved({muted:true,volume:100}),[true,80,100,35],"The old default becomes the new one");
  assert.deepEqual(saved({muted:false,volume:40}),[false,40,100,35],"A chosen volume is kept");
  assert.deepEqual(saved({v:2,muted:false,volume:100,effects:50,music:0}),[false,100,50,0]);
  for (const client of clients) client.game.attach(null);
  console.log("PASS: instrumented host and guest, three simultaneous arenas, shots/deaths/leaks/incoming, own/rival/repeated switches, replay once, reconnect freshness, fallback, generation reset, tails, independent UI feedback, every cue present, voice caps in a big fight, take variation, suspended context and saved settings.");
}
run().catch(error => {console.error(error);process.exitCode = 1;});
