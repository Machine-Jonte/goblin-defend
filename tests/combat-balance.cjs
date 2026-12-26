const assert = require("node:assert/strict");

// The simulation modules are plain ES modules with no three.js, DOM or
// browser timing in them, so node loads the shipped rules as they are.
const {Field} = require("../src/rules/field.js");
const {RESEARCH_KEYS} = require("../src/rules/research.js");
const {TOWERS:towers, UNITS:units} = require("../src/rules/config.js");
const {SEND_KEYS, unitStats} = require("../src/rules/training.js");
const {matchObstacles:obstacles} = require("../src/rules/catalog.js");
const candidates = [];
for (let r = 1; r < 14; r++) for (let c = 0; c < 11; c++)
  candidates.push({c, r, score:Math.abs(c-5)*2 + Math.abs(r-7)*.08});
candidates.sort((a,b) => a.score-b.score || a.r-b.r || a.c-b.c);

function scenario(unit, type, level, budget, time, seed = 19, support = []) {
  const field = new Field(1, {researched: RESEARCH_KEYS, obstacles:obstacles(seed, .1)});
  field.gold = budget;
  const price = (key, tier) => towers[key].lv.slice(0,tier+1).reduce((sum,s) => sum+s.cost, 0);
  function buy(key, tier, limit = Infinity) {
    let count = 0;
    for (const {c,r} of candidates) {
      if (field.gold < price(key,tier) || field.whyNot(c,r,key)) continue;
      const tower = field.build(c,r,key);
      for (let i = 0; i < tier; i++) assert(field.upgrade(c,r));
      assert.equal(tower.lvl,tier);
      if (++count === limit) break;
    }
    return count;
  }
  for (const [key,tier] of support) buy(key,tier,1);
  const count = buy(type,level);
  if (level) buy(type,0);
  const spent = budget-field.gold;
  let damage = 0;
  const hurt = field.hurt.bind(field);
  field.hurt = (creep,amount,shot) => {
    const hp = creep.hp;
    hurt(creep,amount,shot);
    damage += hp-creep.hp;
  };
  const round = 1+Math.floor(time/30);
  field.receive(unit,2,round);
  for (let tick = 0; tick < 5400 && (field.queue.length || field.creeps.length); tick++) field.step();
  assert.equal(field.queue.length + field.creeps.length,0,"Combat finishes");
  const hp = unitStats(unit,{},round).hp*units[unit].n;
  return {unit,type,level:level+1,budget,spent,count,time,seed,
    kills:field.kills,leaks:field.leaked,damage:Math.round(damage),hp};
}

function economyChecks() {
  for (const key of SEND_KEYS) {
    const unit = units[key];
    const field = new Field(1, {researched: RESEARCH_KEYS}), gold = field.gold;
    field.trained = {spell:"haste"};
    field.sendGold = unit.cost-1;
    assert.equal(field.queueUnit(key),false);
    field.sendGold = unit.cost*2;
    assert(field.queueUnit(key));
    assert.equal(field.sendGold,unit.cost);
    assert(field.queueUnit(key));
    assert.equal(field.sendGold,0,"Repeat send has fixed price");
    assert.equal(field.gold,gold,"Units never cost build gold");
    assert.deepEqual(field.outbox,[[key,2]]);
  }
  const field = new Field(1, {researched: RESEARCH_KEYS});
  field.gold = 10000;
  assert.equal(field.build(4,7,"mine"),null,"No new mines");
  assert.equal(field.gold,10000);
  assert.equal(field.upgrade(4,7),false);
  for (const [key,tower] of Object.entries(towers)) {
    assert.equal(tower.lv.length,tower.grows ? 4 : tower.role === "Wall" || tower.trap ? 1 : 5);
    if (tower.buildable === false || tower.grows || tower.role === "Wall" || tower.trap) continue;
    const field = new Field(1, {researched: RESEARCH_KEYS});
    field.gold = 100000;
    const built = field.build(4,7,key);
    for (let i = 1; i < tower.lv.length; i++) {
      field.gold = tower.lv[i].cost-1;
      assert.equal(field.upgrade(4,7),false);
      assert.equal(built.lvl,i-1);
      field.gold++;
      assert(field.upgrade(4,7));
      assert.equal(field.gold,0);
      const prev = tower.lv[i-1], next = tower.lv[i];
      if (prev.dmg) assert(next.dmg/next.cd > prev.dmg/prev.cd);
      for (const stat of ["attackSpeed","damageBoost","slow","poisonDps","burnDps","vulnerability"])
        if (prev[stat]) assert(next[stat] >= prev[stat]);
    }
  }
  const auraField = new Field(1, {researched: RESEARCH_KEYS});
  auraField.gold = 100000;
  const target = auraField.build(5,7,"sniper");
  for(let i=0;i<4;i++) assert(auraField.upgrade(5,7));
  for (const [c,r,key] of [[4,7,"drum"],[6,7,"drum"],[5,6,"totem"]]) {
    auraField.build(c,r,key);
    for(let i=0;i<4;i++) auraField.upgrade(c,r);
  }
  assert.equal(auraField.aura(target).speed,.45,"Speed aura does not stack");
  assert.equal(auraField.aura(target).damage,.5);
  const copy = new Field(1, {researched: RESEARCH_KEYS});
  copy.restore(auraField.snapshot(true,true));
  assert.deepEqual(copy.snapshot(true,true).full,auraField.snapshot(true,true).full);
  auraField.receive("troll",2,11);
  copy.receive("troll",2,11);
  for(let i=0;i<300;i++) {auraField.step();copy.step();}
  assert.deepEqual(copy.snapshot(true,true).full,auraField.snapshot(true,true).full,
    "Two simulations agree on upgraded towers, auras, damage and routing");
}

function progressionChecks() {
  const layout = new Field(1, {researched: RESEARCH_KEYS, obstacles:obstacles(19,.1)});
  layout.gold = 100000;
  const maze = [];
  const cells = [];
  for (let r=2;r<13;r++) for (let c=0;c<11;c++) cells.push({c,r});
  cells.sort((a,b) => Math.abs(a.c-5)-Math.abs(b.c-5) || Math.abs(a.r-7)-Math.abs(b.r-7));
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
  function fight(round,level) {
    const field = new Field(1, {researched: RESEARCH_KEYS, obstacles:obstacles(19,.1)});
    field.gold=100000;
    for (const {c,r,type} of maze) {
      assert(field.build(c,r,type));
      for (let i=0;i<level;i++) assert(field.upgrade(c,r));
    }
    const spent=100000-field.gold;
    let damage=0;
    const hurt=field.hurt.bind(field);
    field.hurt=(creep,amount,shot) => {
      const hp=creep.hp;
      hurt(creep,amount,shot);
      damage+=hp-creep.hp;
    };
    field.T=(round-1)*30; field.round=round;
    field.receiveWave([["orc",4],["goblin",4]],2,round);
    for (let i=0;i<6000 && (field.creeps.length || field.queue.length);i++) field.step();
    assert.equal(field.creeps.length+field.queue.length,0);
    return {round,level:level+1,spent,kills:field.kills,leaks:field.leaked,damage:Math.round(damage)};
  }
  const rows=[1,6,11,16,21,26].flatMap(round => [0,1,2,3].map(level => fight(round,level)));
  const leaks=(round,level) => rows.find(r => r.round===round && r.level===level).leaks;
  // A wave that costs the same grows with the rounds: a maze that stands still
  // is overrun, the same maze upgraded holds.
  for (const [round,level] of [[6,1],[16,2],[26,3]]) {
    assert(leaks(round,level)>0,`Round ${round} breaches a level ${level} maze`);
    assert.equal(leaks(round,level+1),0,`Round ${round} is stopped one level up`);
  }
  // Armor must resist ordinary shots but not accidentally defeat magic,
  // armor-piercing bolts, or the existing minimum physical damage.
  const field=new Field(1, {researched: RESEARCH_KEYS});
  for (const [kind,amount,expected] of [["arrow",140,50],["arrow",20,5],["bolt",140,140],["frost",140,140]]) {
    const creep={hp:1000,maxHp:1000,armor:90};
    field.hurt(creep,amount,{kind});
    assert.equal(1000-creep.hp,expected);
  }
  console.log("Identical 16-building maze, the same wave rounds later:");
  console.table(rows);
}

function run() {
  economyChecks();
  progressionChecks();
  const rows = [];
  for (const seed of [19,37,73]) {
    const early = scenario("goblin","siege",1,250,80,seed);
    const earlyBase = scenario("goblin","siege",0,250,80,seed);
    assert(early.kills >= earlyBase.kills);
    rows.push(earlyBase,early);
    const mid = scenario("orc","archer",2,1600,540,seed);
    const midBase = scenario("orc","archer",0,1600,540,seed);
    assert.equal(mid.leaks,0);
    assert(midBase.leaks > 0 && mid.damage > midBase.damage);
    rows.push(midBase,mid);
    const support = [["mage",0],["drum",0],["totem",0]];
    const lateBase = scenario("troll","sniper",0,30000,900,seed,support);
    const late = scenario("troll","sniper",4,30000,900,seed,support);
    assert(lateBase.leaks > 0 && lateBase.damage < lateBase.hp*.5);
    assert.equal(late.leaks,0);
    assert(late.spent <= 30000 && late.spent >= 29000);
    rows.push(lateBase,late);
  }
  const starter = scenario("shaman","watch",1,60,0);
  assert.equal(starter.leaks,0);
  const pack = scenario("goblin","archer",3,5000,750,19,[["mage",0]]);
  assert.equal(pack.leaks,0);
  const troll = scenario("troll","sniper",4,10500,900);
  assert.equal(troll.leaks,0);
  const orc = scenario("orc","sniper",4,12000,900,19,[["mage",0],["drum",0],["totem",0]]);
  const orcBase = scenario("orc","sniper",0,12000,900,19,[["mage",0],["drum",0],["totem",0]]);
  assert(orc.damage > orcBase.damage,"Expensive upgrades still outperform base spam against a late Orc");
  assert(orc.leaks <= orcBase.leaks);
  rows.push(starter,pack,troll,orc);
  for (const [unit,type,level,budget,time,support] of [
    ["goblin","watch",1,225,60,[]],
    ["orc","archer",2,525,100,[]],
    ["shaman","sniper",2,3650,800,[["mage",0]]],
    ["troll","sniper",3,5100,180,[["mage",0]]],
    ["troll","sniper",3,18000,900,[["mage",0],["drum",0],["totem",0]]]
  ]) {
    const result = scenario(unit,type,level,budget,time,19,support);
    assert.equal(result.leaks,0);
    assert(result.spent <= budget);
    rows.push(result);
  }
  console.table(rows);
  console.log("PASS: combat, available upgrade paths, fixed sends, mine rejection, auras, deterministic snapshot replay.");
}
if (require.main === module) run();
module.exports = {Field,towers,units,obstacles,scenario};
