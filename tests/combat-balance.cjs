const assert = require("node:assert/strict");

// The simulation modules are plain ES modules with no three.js, DOM or
// browser timing in them, so node loads the shipped rules as they are.
const {Field} = require("../src/rules/field.js");
const {TOWERS:towers, UNITS:units} = require("../src/rules/config.js");
const {matchObstacles:obstacles} = require("../src/rules/catalog.js");
const candidates = [];
for (let r = 1; r < 14; r++) for (let c = 0; c < 11; c++)
  candidates.push({c, r, score:Math.abs(c-5)*2 + Math.abs(r-7)*.08});
candidates.sort((a,b) => a.score-b.score || a.r-b.r || a.c-b.c);

function scenario(unit, type, level, budget, time, seed = 19, support = []) {
  const field = new Field(1, {obstacles:obstacles(seed, .1)});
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
  field.receive(unit,2,time);
  for (let tick = 0; tick < 5400 && (field.queue.length || field.creeps.length); tick++) field.step();
  assert.equal(field.queue.length + field.creeps.length,0,"Combat finishes");
  const hp = Math.round(units[unit].hp*(1+time/160))*units[unit].n;
  return {unit,type,level:level+1,budget,spent,count,time,seed,
    kills:field.kills,leaks:field.leaked,damage:Math.round(damage),hp};
}

function economyChecks() {
  const expected = [10,100,200,350,600,1000,1600,2500,4000,6000,8000,10000,15000,22000,32000];
  assert.deepEqual(Object.values(units).map(s => s.cost), expected);
  const first = new Field(1);
  first.gold = 9;
  assert.equal(first.paySend("ghoul"),false);
  assert.equal(first.gold,9);
  assert.equal(first.income,10);
  assert.equal(first.sent,0);
  for (let count = 1; count <= 2; count++) {
    first.gold = 10;
    assert.equal(first.paySend("ghoul"),true);
    assert.equal(first.gold,0,"Ghoul costs exactly 10 gold on every send");
    assert.equal(first.income,10+count,"Ghoul grants exactly +1 income");
    assert.equal(first.sent,count);
  }
  for (const [key,unit] of Object.entries(units)) {
    const field = new Field(1);
    field.gold = unit.cost-1;
    assert.equal(field.paySend(key),false);
    field.gold = unit.cost*2;
    assert(field.paySend(key));
    assert.equal(field.gold,unit.cost);
    assert(field.paySend(key));
    assert.equal(field.gold,0,"Repeat send has fixed price");
    assert.equal(field.income,10+unit.inc*2);
    assert.equal(field.sent,unit.n*2);
    const exceptional = {deathknight:600,brute:700,colossus:900,revenant:1100,sovereign:1280};
    assert.equal(unit.inc,exceptional[key] ?? unit.cost/10);
  }
  const locked = new Field(1,{canSend:() => false});
  locked.gold = 10000;
  for (const key of Object.keys(units)) assert.equal(locked.paySend(key),false);
  const field = new Field(1);
  assert.equal(field.gold,200);
  assert.equal(field.income,10);
  field.advance(9);
  assert.equal(field.gold,200);
  field.advance(10.04);
  assert.equal(field.gold,210);
  assert.equal(field.creeps.length+field.queue.length,0,"No automatic waves");
  field.gold = 10000;
  assert.equal(field.build(4,7,"mine"),null,"No new mines");
  assert.equal(field.gold,10000);
  assert.equal(field.income,10);
  assert.equal(field.upgrade(4,7),false);
  for (const [key,tower] of Object.entries(towers)) {
    assert.equal(tower.lv.length,tower.role === "Wall" ? 1 : 5);
    if (tower.buildable === false || tower.role === "Wall") continue;
    const field = new Field(1);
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
      for (const stat of ["income","attackSpeed","damageBoost","slow","poisonDps","burnDps","vulnerability"])
        if (prev[stat]) assert(next[stat] >= prev[stat]);
    }
  }
  const auraField = new Field(1);
  auraField.gold = 100000;
  const target = auraField.build(5,7,"sniper");
  for(let i=0;i<4;i++) assert(auraField.upgrade(5,7));
  for (const [c,r,key] of [[4,7,"drum"],[6,7,"drum"],[5,6,"totem"]]) {
    auraField.build(c,r,key);
    for(let i=0;i<4;i++) auraField.upgrade(c,r);
  }
  assert.equal(auraField.aura(target).speed,.45,"Speed aura does not stack");
  assert.equal(auraField.aura(target).damage,.5);
  const copy = new Field(1);
  copy.restore(auraField.snapshot(true,true));
  assert.deepEqual(copy.snapshot(true,true).full,auraField.snapshot(true,true).full);
  auraField.receive("golem",2,320);
  copy.receive("golem",2,320);
  for(let i=0;i<300;i++) {auraField.step();copy.step();}
  assert.deepEqual(copy.snapshot(true,true).full,auraField.snapshot(true,true).full,
    "Two simulations agree on upgraded towers, auras, damage and routing");
}

function progressionChecks() {
  const layout = new Field(1, {obstacles:obstacles(19,.1)});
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
  function fight(unit,level) {
    const field = new Field(1, {obstacles:obstacles(19,.1)});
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
    field.T=320; field.ticks=32;
    field.receive(unit,2,320);
    for (let i=0;i<6000 && (field.creeps.length || field.queue.length);i++) field.step();
    assert.equal(field.creeps.length+field.queue.length,0);
    return {unit,level:level+1,spent,kills:field.kills,leaks:field.leaked,
      damage:Math.round(damage),hp:units[unit].hp*3*units[unit].n};
  }
  const rows=["ghoul","skeleton","wraith","golem","deathknight","brute"]
    .flatMap(unit => [0,1,2,3].map(level => fight(unit,level)));
  const row=(unit,level) => rows.find(r => r.unit===unit && r.level===level);
  assert.equal(row("ghoul",1).leaks,0,"Early sends remain accessible");
  for (const [unit,needed] of [["skeleton",2],["wraith",3],["golem",4],["deathknight",4],["brute",4]]) {
    assert(row(unit,needed-1).leaks>0,`${unit} breaches stagnant defenses`);
    assert.equal(row(unit,needed).leaks,0,`${unit} is stopped by upgrading the identical maze`);
    assert(row(unit,needed).damage>row(unit,needed-1).damage);
  }
  // Armor must resist ordinary shots but not accidentally defeat magic,
  // armor-piercing bolts, or the existing minimum physical damage.
  const field=new Field(1);
  for (const [kind,amount,expected] of [["arrow",140,50],["arrow",20,5],["bolt",140,140],["frost",140,140]]) {
    const creep={hp:1000,maxHp:1000,armor:units.brute.armor};
    field.hurt(creep,amount,{kind});
    assert.equal(1000-creep.hp,expected);
  }
  console.log("Identical 16-building maze, identical 320-second send time:");
  console.table(rows);
}

function run() {
  economyChecks();
  progressionChecks();
  const rows = [];
  for (const seed of [19,37,73]) {
    const early = scenario("slime","siege",1,200,80,seed);
    const earlyBase = scenario("slime","siege",0,200,80,seed);
    assert(early.kills >= earlyBase.kills);
    rows.push(earlyBase,early);
    const mid = scenario("skeleton","archer",2,1300,160,seed);
    const midBase = scenario("skeleton","archer",0,1300,160,seed);
    assert.equal(mid.leaks,0);
    assert(mid.damage >= midBase.damage);
    rows.push(midBase,mid);
    const support = [["mage",0],["drum",0],["totem",0]];
    const lateBase = scenario("brute","sniper",0,30000,480,seed,support);
    const late = scenario("brute","sniper",4,30000,480,seed,support);
    assert(lateBase.leaks > 0 && lateBase.damage < lateBase.hp*.5);
    assert.equal(late.leaks,0);
    assert(late.spent <= 30000 && late.spent >= 29000);
    rows.push(lateBase,late);
  }
  const starter = scenario("ghoul","watch",1,50,60);
  assert.equal(starter.leaks,0);
  const imp = scenario("imp","archer",3,2600,160,19,[["mage",0]]);
  assert.equal(imp.leaks,0);
  const golem = scenario("golem","sniper",4,10500,320);
  assert.equal(golem.leaks,0);
  const knight = scenario("deathknight","sniper",4,12000,480,19,[["mage",0],["drum",0],["totem",0]]);
  const knightBase = scenario("deathknight","sniper",0,12000,480,19,[["mage",0],["drum",0],["totem",0]]);
  assert(knight.damage > knightBase.damage,"Expensive upgrades still outperform base spam against Death Knight");
  assert(knight.leaks <= knightBase.leaks);
  rows.push(starter,imp,golem,knight);
  for (const [unit,type,level,budget,time,support] of [
    ["runner","watch",1,225,60,[]],
    ["orc","archer",2,525,100,[]],
    ["wraith","sniper",2,3650,240,[["mage",0]]],
    ["troll","sniper",3,5100,240,[["mage",0]]],
    ["necromancer","sniper",3,18000,400,[["mage",0],["drum",0],["totem",0]]]
  ]) {
    const result = scenario(unit,type,level,budget,time,19,support);
    assert.equal(result.leaks,0);
    assert(result.spent <= budget);
    rows.push(result);
  }
  console.table(rows);
  console.log("PASS: combat, available upgrade paths, fixed sends, setup lock, income, mine rejection, auras, deterministic snapshot replay.");
}
if (require.main === module) run();
module.exports = {Field,towers,units,obstacles,scenario};
