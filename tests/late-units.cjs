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
assert.deepEqual(UNIT_KEYS.slice(-4),["brute",...keys]);
// Each late tier is its own rigged model, not a recoloured lower tier.
for (const key of keys) {
  const model=spec("gd2-"+key);
  assert(model&&model.build===CREATURES[key]&&model.walk&&model.die&&model.idle,key+" has its own animated model");
  assert(!units[key].visualBase,key+" no longer borrows another creature's model");
}

// Identical sixteen-building maze and send time: only upgrades change.
const layout = new Field(1,{researched:RESEARCH_KEYS,obstacles:obstacles(19,.1)});
layout.gold = 1000000;
const cells = [];
for (let r=2;r<13;r++) for (let c=0;c<11;c++) cells.push({c,r});
cells.sort((a,b)=>Math.abs(a.c-5)-Math.abs(b.c-5)||Math.abs(a.r-7)-Math.abs(b.r-7));
const maze = [];
for (const [type,count] of [["archer",8],["sniper",4],["mage",2],["drum",1],["totem",1]]) {
  let built=0;
  for (const {c,r} of cells) {
    if (layout.whyNot(c,r,type)) continue;
    layout.build(c,r,type);
    maze.push({c,r,type});
    if (++built===count) break;
  }
  assert.equal(built,count);
}
function fight(unit,top) {
  const field = new Field(1,{researched:RESEARCH_KEYS,obstacles:obstacles(19,.1)});
  field.gold=1000000;
  maze.forEach(({c,r,type},index)=>{
    assert(field.build(c,r,type));
    for(let i=0;i<3+(index<top);i++) assert(field.upgrade(c,r));
  });
  const spent=1000000-field.gold;
  field.T=480;field.round=17;
  let damage=0;
  const hurt=field.hurt.bind(field);
  field.hurt=(creep,amount,shot)=>{
    const before=creep.hp;
    hurt(creep,amount,shot);
    damage+=before-creep.hp;
  };
  field.receive(unit,2,480);
  for(let i=0;i<12000&&(field.creeps.length||field.queue.length);i++) field.step();
  assert.equal(field.creeps.length+field.queue.length,0);
  return {unit,top,spent,kills:field.kills,leaks:field.leaked,damage:Math.round(damage),hp:units[unit].hp*4};
}
const rows=["brute",...keys].flatMap(key=>[0,1,2,4,6,8,16].map(top=>fight(key,top)));
console.table(rows);

for(const key of keys) {
  const unit=units[key];
  const previous=units[UNIT_KEYS[UNIT_KEYS.indexOf(key)-1]];
  assert(unit.cost>previous.cost && unit.hp>previous.hp && unit.armor>previous.armor && unit.lives>previous.lives);
  const field=new Field(1,{researched:RESEARCH_KEYS});
  field.sendGold=unit.cost*2;
  assert(field.queueUnit(key));assert(field.queueUnit(key));
  assert.equal(field.sendGold,0);
  field.receive(key,2,480);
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

// The shipped host router sends each tier to every living rival, not self.
const routed=[];
const match=Object.create(Match.prototype);
match.net={isHost:true};
match.closedReason=null;match.phase="play";match.gen=1;
match.hostT=()=>480;
match.seats=[1,2,3,4].map(seat=>({seat,out:seat===4?10:null,sentByType:{}}));
match.authoritativeFields=new Map(match.seats.map(({seat})=>[seat,new Field(seat,{researched:RESEARCH_KEYS})]));
match.launches=[];
match.authoritativeFields.get(1).launch=units=>match.launches.push([1,units]);
match.authoritativeFields.get(1).sendGold=100000;
match.broadcastFields=()=>{};
for(const [seat,field] of match.authoritativeFields) {
  const receive=field.receiveWave.bind(field);
  field.receiveWave=(units,from,T)=>{for(const [k] of units)routed.push({k,to:seat});receive(units,from,T);};
}
for(const key of keys) assert.equal(match.route(1,key),null);
assert.equal(match.authoritativeFields.get(1).sendGold,100000-keys.reduce((sum,key)=>sum+units[key].cost,0));
assert.deepEqual(routed,[]);
match.authoritativeFields.get(1).endRound();
match.deliverWaves();
assert.deepEqual(routed.map(({k,to})=>[k,to]),
  [2,3].flatMap(seat=>keys.map(key=>[key,seat])));
assert.deepEqual(match.seats[0].sentByType,{colossus:1,revenant:1,sovereign:1});
assert(keys.every(key=>rows.find(row=>row.unit===key&&row.top===0).leaks>0));
assert(keys.slice(0,2).every(key=>rows.find(row=>row.unit===key&&row.top===16).leaks===0));
assert(rows.filter(row=>row.unit==="sovereign").every(row=>row.leaks===20&&row.kills===0&&row.damage===0));
for (const [unit,needed] of [["brute",1],["colossus",16],["revenant",16]]) {
  assert(rows.find(row=>row.unit===unit&&row.top===needed).kills===1);
  const weaker=rows.filter(row=>row.unit===unit&&row.top<needed);
  assert(weaker.every(row=>row.leaks===units[unit].lives),`${unit} requires additional upgrades`);
}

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
defended.receive("sovereign",2,480);
unopposed.receive("sovereign",2,480);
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
console.log("PASS: late-tier economy, setup lock, all-rival routing, stats, mini-map keys, deterministic snapshot replay and upgraded counters.");
