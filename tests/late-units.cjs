const assert = require("node:assert/strict");
const {Field,units,obstacles} = require("./combat-balance.cjs");
const {RESEARCH_KEYS} = require("../src/rules/research.js");
const {TOWERS} = require("../src/rules/config.js");
const {UNIT_KEYS} = require("../src/rules/config.js");
const {Match} = require("../src/net/match.js");
const {interpolateCreeps} = require("../src/net/snapshot.js");
const {spec} = require("../src/models/models.js");
const {CREATURES} = require("../src/models/creatures.js");
const keys = ["colossus","revenant","sovereign"];
assert.deepEqual(UNIT_KEYS.filter(key=>["brute","shaman",...keys].includes(key)),["brute","colossus","revenant","shaman","sovereign"]);
// Each late tier is its own rigged model, not a recoloured lower tier.
for (const key of keys) {
  const model=spec("gd2-"+key);
  assert(model&&model.build===CREATURES[key]&&model.walk&&model.die&&model.idle,key+" has its own animated model");
  assert(!units[key].visualBase,key+" no longer borrows another creature's model");
}

const cells = [];
for (let r=2;r<13;r++) for (let c=0;c<11;c++) cells.push({c,r});
cells.sort((a,b)=>Math.abs(a.c-5)-Math.abs(b.c-5)||Math.abs(a.r-7)-Math.abs(b.r-7));
// Out of the send menu, still working creatures: walk, snapshot and restore.
for(const key of keys) {
  const field=new Field(1,{researched:RESEARCH_KEYS});
  field.sendGold=1e6;
  assert.equal(field.whyNotSend(key),"unknown unit");
  field.receive(key,2,17);
  field.step();
  const snapshot=field.snapshot(true,true);
  const restored=new Field(1,{researched:RESEARCH_KEYS});
  restored.restore(snapshot);
  assert.deepEqual(restored.snapshot(true,true).full,snapshot.full);
  for(let i=0;i<100;i++){field.step();restored.step();}
  assert.deepEqual(restored.snapshot(true,true).full,field.snapshot(true,true).full);
  const snap=field.snapshot(true);
  assert.equal(interpolateCreeps({cur:snap,prev:null},0)[0].key,key);
  assert(snap.c[0][0]>=0 && snap.c[0][0]<=11 && snap.c[0][1]>=0 && snap.c[0][1]<=15);
}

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

// Maximum-level damage, splash, DOT, vulnerability, slows, stuns and auras.
const defended=new Field(1,{researched:RESEARCH_KEYS,obstacles:obstacles(19,.1)});
defended.gold=10000000;
const arsenal=["mage","quake","poison","flame","curse","chain","cannon","executioner","prism","archer","sniper","siege","drum","totem"];
for(const type of arsenal) {
  assert(TOWERS[type],type);
  const cell=cells.find(({c,r})=>!defended.whyNot(c,r,type));
  assert(cell,`Room for ${type}`);
  assert(defended.build(cell.c,cell.r,type));
  for(let level=1;level<5;level++) assert(defended.upgrade(cell.c,cell.r));
}
const unopposed=new Field(1,{researched:RESEARCH_KEYS,obstacles:obstacles(19,.1)});
unopposed.restore(defended.snapshot(true,true));
unopposed.towers.clear();
defended.receive("sovereign",2,17);
unopposed.receive("sovereign",2,17);
defended.step();unopposed.step();
const boss=defended.creeps[0];
const hp=boss.hp;
assert(units.sovereign.description.includes("Unstoppable"));
defended.hurt(boss,Number.MAX_VALUE,{kind:"bolt",slow:1,slowT:999,stunT:999,poisonDps:1e9,poisonT:999,burnDps:1e9,burnT:999,vulnerability:100,curseT:999});
assert.equal(boss.hp,hp);
assert.equal(boss.slow,0);
assert(!boss.stunUntil && !boss.poisonUntil && !boss.burnUntil && !boss.curseUntil);
// Even stale control fields in a restored state must not halt its route.
boss.slow=1;boss.slowUntil=999;boss.stunUntil=999;
const resumed=new Field(1,{researched:RESEARCH_KEYS,obstacles:obstacles(19,.1)});
resumed.restore(defended.snapshot(true,true));
let hits=0,controls=0;
const hurt=defended.hurt.bind(defended);
defended.hurt=(creep,damage,shot)=>{
  hits++;
  if(shot.slow||shot.stunT) controls++;
  hurt(creep,damage,shot);
};
const initialLives=defended.lives;
let ticks=0;
while(defended.creeps.length||defended.queue.length) {
  assert(++ticks<12000,"Unstoppable creature reaches the exit");
  defended.step();unopposed.step();resumed.step();
  assert.equal(boss.hp,hp);
  assert.equal(boss.dying,0);
  if(resumed.creeps.length) {
    assert.equal(resumed.creeps[0].hp,hp);
    assert.deepEqual([resumed.creeps[0].x,resumed.creeps[0].y],[boss.x,boss.y]);
  }
  assert.deepEqual([boss.x,boss.y],[unopposed.creeps[0]?.x??boss.x,unopposed.creeps[0]?.y??boss.y]);
}
assert(hits>0&&controls>0,"Maximum-level towers actually attack and attempt control");
assert.equal(unopposed.creeps.length,0,"No delay compared with the same undefended route");
assert.equal(defended.leaked,20);
assert.equal(defended.lives,initialLives-20);
assert.equal(defended.kills,0);
assert.equal(resumed.creeps.length,0);
assert.equal(resumed.leaked,20);
assert.equal(resumed.lives,initialLives-20);
assert.equal(resumed.kills,0);
console.log(`PASS: unstoppable Sovereign escaped unharmed in ${ticks} ticks against 14 maximum-level towers, ${hits} hits and ${controls} control attempts; normal 20-life deduction and snapshot replay.`);
console.log("PASS: all-rival routing, mini-map keys and deterministic snapshot replay of the units out of the menu.");
