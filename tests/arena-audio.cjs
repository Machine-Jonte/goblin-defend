const assert = require("node:assert/strict");
const {Game} = require("../src/input/game.js");
const {Sound} = require("../src/sound.js");
const {Field} = require("../src/rules/field.js");
const {createPeers} = require("./host-authority.cjs");

function presentation(match) {
  const game = Object.create(Game.prototype);
  const sound = new Sound();
  const played = [];
  sound.tone = (...args) => played.push({seat:sound.arenaSeat, key:args[0], arena:args[7]});
  game.sound = sound;
  game.world = {camera:{},setKeepColor() {},toScreen:() => ({x:0,y:0})};
  game.view = Object.fromEntries(["clear","setColor","setRoute","frame","setObstacles",
    "syncTowers","syncCreeps","syncShots","showGhost","fired","towerEffect","impact",
    "lightning"].map(key => [key, () => {}]));
  game.hud = Object.fromEntries(["select","hint","watching","pop","banner","popup"]
    .map(key => [key, () => {}]));
  game.relayout = () => {};
  game.scratch = new Field(0);
  game.attach(match);
  match.ui = {on:(kind, value) => {
    if (["event","snap","field"].includes(kind)) game.on(kind,value);
  }};
  return {game,sound,played};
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
      field.emit("kill",{id:++id,x:5,y:7,unit:"ghoul",bounty:1});
      field.emit("leak",{id:++id,x:5,y:15,unit:"ghoul",lives:1});
      field.emit("incoming",{from:seat % 3 + 1,kind:"ghoul"});
      field.emit("income",10);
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
      assert.deepEqual(played.map(sound => sound.key),["arrow","kill","leak","horn","coin"],
        `Host/guest watching ${seat}: simultaneous events in three arenas play once`);
      assert(played.every(sound => sound.seat === seat && sound.arena),
        "Every dispatched gameplay tone belongs to the currently watched arena");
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
  field.emit("incoming",{kind:"ghoul",from:1});
  field.T += 5;
  guest.game.match.ownEventSequence = 0; // Reconnect baseline with retained event history.
  host.broadcastFields(true);
  room.drain();
  room.settle();
  guest.game.visualFrame();
  assert.equal(guest.played.length,0,"Reconnect does not sound stale own-arena events");
  field.emit("incoming",{kind:"ghoul",from:1});
  host.broadcastFields(true);
  room.drain();
  room.settle();
  guest.game.visualFrame();
  assert.deepEqual(guest.played.map(sound => sound.key),["horn"],"Fresh reconnect events sound once");
  guest.game.watch = 999;
  guest.game.syncAudioView();
  assert.equal(guest.sound.arenaSeat,2,"Removed watch target falls back to own arena");
  guest.game.match.gen++;
  guest.game.syncAudioView();
  assert.equal(guest.game.audioSequences.size,0,"New games reset per-arena replay history");

  const sound = new Sound(), voices = [];
  sound.ctx = {
    currentTime:10,
    createOscillator() {
      const voice = {frequency:{setValueAtTime() {},exponentialRampToValueAtTime() {}},
        connect() {},disconnect() {},start() {},stop() {this.stops = (this.stops || 0) + 1;}};
      voices.push(voice);
      return voice;
    },
    createGain:() => ({gain:{setValueAtTime() {},exponentialRampToValueAtTime() {}},
      connect() {},disconnect() {this.disconnected = true;}})
  };
  sound.out = {};
  sound.setArena(1);
  sound.playArena("incoming",{},1);
  sound.playArena("income",{},1);
  sound.send();
  assert.equal(sound.arenaTimers.size,1);
  const active = [...sound.arenaVoices];
  const count = voices.length;
  sound.setArena(2);
  assert(active.every(voice => voice.gain.disconnected && voice.oscillator.stops === 2),
    "Switch disconnects and stops every previous-arena tail immediately");
  assert.equal(voices.at(-1).stops,1,"Switch leaves the local UI voice alone");
  sound.playArena("incoming",{},1);
  await new Promise(resolve => setTimeout(resolve,120));
  assert.equal(voices.length,count,"Other-seat dispatch and queued coin second note are excluded");
  sound.playArena("incoming",{},2);
  assert.equal(voices.length,count + 1,"New arena is audible without old-arena throttle");
  sound.setArena(null,true);
  assert.equal(sound.arenaVoices.size,0,"Leaving/reconnecting cancels arena audio");
  for (const client of clients) client.game.attach(null);
  console.log("PASS: instrumented host and guest, three simultaneous arenas, shots/deaths/leaks/incoming, own/rival/repeated switches, replay once, reconnect freshness, fallback, generation reset, queued coins/tails and independent UI feedback.");
}
run().catch(error => {console.error(error);process.exitCode = 1;});
