const assert = require("node:assert/strict");
// Creatures the game no longer has (deleted with their models): an old snapshot that names one
// still loads, plays on and draws, and nothing else can bring one in.
const {Field} = require("../src/rules/field.js");
const {RESEARCH_KEYS} = require("../src/rules/research.js");
const {TOWERS, UNITS} = require("../src/rules/config.js");
const {SEND_KEYS} = require("../src/rules/training.js");
const {Match} = require("../src/net/match.js");
const {Bot} = require("../src/rules/bot.js");
const {CREATURES} = require("../src/models/creatures.js");
const {interpolateCreeps} = require("../src/net/snapshot.js");
const {unitLook, lookScale} = require("../src/render/looks.js");
const {cueFor} = require("../src/sound.js");
const {CLIPS} = require("../src/sound-clips.js");
const units = UNITS, keys = Object.keys(UNITS).sort();
assert.deepEqual(keys,Object.keys(CREATURES).sort());
assert.deepEqual(keys,[...SEND_KEYS].sort());

const retired = ["ghoul","skeleton","imp","wraith","golem","necromancer","deathknight","brute","colossus","revenant","sovereign"];
for (const key of retired) {
  const field = new Field(1,{researched:RESEARCH_KEYS});
  field.sendGold = 1e6;
  assert.equal(field.whyNotSend(key),"unknown unit");
  field.receive(key,2,3);
  field.receiveWave([[key,2]],2,3);
  assert.equal(field.queue.length,0);
  field.build(4,7,"archer");
  field.queueUnit("orc");
  field.receive("orc",2,3);
  field.receive("orc",2,3);
  field.step();
  // As the versions before wrote it: the stats travel with each creature.
  const old = field.snapshot(true,true), stats = {unit:key,model:"skeleton",tint:0x80d8e6,scale:1.1,hp:300,maxHp:300,armor:4,lives:2,speed:1.8};
  Object.assign(old.full.creeps[0],stats);
  Object.assign(old.full.queue[0].spec,stats);
  old.q = [[key,1],...old.q];
  old.lw = [[key,2],["orc",1]];
  const restored = new Field(1,{researched:RESEARCH_KEYS});
  restored.restore(old);
  assert.deepEqual([restored.outbox,restored.lastWave],[[["orc",1]],[["orc",1]]]);
  assert.equal(restored.outboxCount,1);
  const mirror = new Field(1,{researched:RESEARCH_KEYS,readOnly:true});
  assert(mirror.applySnapshot(old));
  assert.equal(mirror.outboxCount,1);
  new Bot(restored,"hard",1).look();
  restored.repeatWave();
  restored.endRound();
  const drawn = interpolateCreeps({cur:restored.snapshot(true),prev:null},0)[0].key;
  assert.equal(drawn,key);
  assert.deepEqual(unitLook(drawn),unitLook("goblin"));
  assert.equal(lookScale(drawn,0),1);
  assert(CLIPS[cueFor("kill",{unit:key})]&&CLIPS[cueFor("incoming",{kind:key})]);
  for (let i=0;i<3000&&(restored.creeps.length||restored.queue.length);i++) restored.step();
  assert.equal(restored.creeps.length+restored.queue.length,0);
  assert(restored.kills+restored.leaked>0);
}
console.log("PASS: old snapshots with retired creatures load, play on and draw.");

// The shipped host router sends each unit to every living rival, not self.
const sent=["goblin","orc","shaman"];
const routed=[];
const match=Object.create(Match.prototype);
match.net={isHost:true};
match.closedReason=null;match.phase="play";match.gen=1;
match.hostT=()=>480;
match.seats=[1,2,3,4].map(seat=>({seat,out:seat===4?10:null,sentByType:{}}));
match.authoritativeFields=new Map(match.seats.map(({seat})=>[seat,new Field(seat,{researched:RESEARCH_KEYS})]));
match.launches=[];
match.authoritativeFields.get(1).trained={spell:"heal"};
match.authoritativeFields.get(1).launch=(units,trained)=>match.launches.push([1,units,trained]);
match.authoritativeFields.get(1).sendGold=100000;
match.broadcastFields=()=>{};
for(const [seat,field] of match.authoritativeFields) {
  const receive=field.receiveWave.bind(field);
  field.receiveWave=(units,from,round,trained)=>{for(const [k] of units)routed.push({k,to:seat});receive(units,from,round,trained);};
}
for(const key of sent) assert.equal(match.route(1,key),null);
assert.equal(match.authoritativeFields.get(1).sendGold,100000-sent.reduce((sum,key)=>sum+units[key].cost,0));
assert.deepEqual(routed,[]);
match.authoritativeFields.get(1).endRound();
match.deliverWaves();
assert.deepEqual(routed.map(({k,to})=>[k,to]),
  [2,3].flatMap(seat=>sent.map(key=>[key,seat])));
assert.deepEqual(match.seats[0].sentByType,{goblin:units.goblin.n,orc:1,shaman:1});
console.log("PASS: all-rival routing.");
