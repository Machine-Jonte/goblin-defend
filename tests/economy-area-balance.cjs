const assert = require("node:assert/strict");
const {Field} = require("../src/rules/field.js");
const {RESEARCH_KEYS} = require("../src/rules/research.js");
const {TOWERS, UNITS, TICK, buildAllowance, sendAllowance, SEND_KEPT} = require("../src/rules/config.js");
const {towerFacts} = require("../src/rules/towers.js");
const {createPeers} = require("./host-authority.cjs");

const originalPrices = {
  watch: [8,20,45,300,900], archer: [30,50,110,650,1700],
  mage: [40,55,100,450,1200], siege: [60,80,150,700,1900],
  poison: [45,70,180,650,1600], chain: [70,100,240,700,1800],
  cannon: [85,120,280,800,2100], sniper: [90,120,300,800,1900],
  flame: [60,90,200,650,1700], curse: [55,90,200,600,1500],
  quake: [95,130,300,800,2000], executioner: [80,110,260,750,1800],
  prism: [100,140,320,850,2100], drum: [65,100,240,650,1500],
  totem: [75,110,260,700,1600], mine: [120,240,600,1500,3600]
};
const dps = level => (level.dmg || 0)/(level.cd || 1) +
  (level.burnDps || 0) + (level.poisonDps || 0);
for (const [type, prices] of Object.entries(originalPrices)) {
  const levels = TOWERS[type].lv, field = new Field(1, {researched: RESEARCH_KEYS});
  assert.equal(levels[0].cost, prices[0], type + " base price unchanged");
  if (TOWERS[type].buildable === false) {
    assert.equal(field.build(4,7,type), null, type + " is legacy-only");
    continue;
  }
  field.gold = levels[0].cost;
  const tower = field.build(4,7,type);
  assert(tower);
  for (let i = 1; i < levels.length; i++) {
    const level = levels[i], previous = levels[i-1];
    assert.equal(level.cost, Math.ceil(prices[i]*1.5));
    field.gold = level.cost-1;
    assert.equal(field.upgrade(4,7), false);
    assert.equal(tower.lvl, i-1);
    field.gold++;
    assert(field.upgrade(4,7));
    assert.equal(field.gold, 0);
    assert.equal(tower.spent, levels.slice(0,i+1).reduce((sum,l) => sum+l.cost,0));
    if (level.dmg) {
      assert((dps(level)-dps(previous))/level.cost >= dps(levels[0])/levels[0].cost*({watch: .65, poison: .95}[type] || 1.03)-1e-9,
        type + " marginal upgrade damage beats an extra base tower");
      assert.deepEqual(towerFacts(type, i)[0], ["Damage", String(level.dmg)]);
    }
  }
}

// Immobile, high-health targets with the armour of their stage remove routing and kills
// from the measurement; all damage, DOT, splash and chains use real rules.
function damage(type, tier, count, seconds = 60) {
  const field = new Field(1, {researched: RESEARCH_KEYS});
  field.gold = 1e7;
  field.build(4,7,type);
  for (let i=0;i<tier;i++) assert(field.upgrade(4,7));
  for (let i=0;i<count;i++) {
    field.spawn({...UNITS.shaman, unit:"shaman", hp:1e9, armor:[20,60,120,220,320][tier], speed:0});
    Object.assign(field.creeps.at(-1), {x:5.5+i*.03,y:7.5,left:10});
  }
  for (let i=0;i<seconds/TICK;i++) field.step();
  return field.creeps.reduce((sum,c) => sum+1e9-c.hp,0);
}
const rows = [];
const originalAreaDamage = {
  mage: [12,35,100,260,650], siege: [48,160,450,1550,4600],
  cannon: [100,320,1000,3200,9500], flame: [6,30,100,350,1000],
  quake: [45,160,500,1500,4500]
};
for (const [type, damageByTier] of Object.entries(originalAreaDamage)) {
  for (let i=0;i<5;i++) assert(TOWERS[type].lv[i].dmg < damageByTier[i],
    type + " damage reduced at every tier, including value corrections");
}
for (const [i,burn] of [12,40,120,350,1000].entries())
  assert(TOWERS.flame.lv[i].burnDps < burn,"Flame burn reduced at every tier");
for (const tier of [0,2,4]) {
  const single = damage("sniper",tier,1);
  const singleCost = TOWERS.sniper.lv.slice(0,tier+1).reduce((s,l) => s+l.cost,0);
  for (const type of ["mage","siege","cannon","flame","quake","chain"]) {
    const cost = TOWERS[type].lv.slice(0,tier+1).reduce((s,l) => s+l.cost,0);
    const lone = damage(type,tier,1), group = damage(type,tier,8);
    const ratio = (lone/cost)/(single/singleCost);
    assert(ratio < .7, `${type} tier ${tier+1} loses clearly to equal-gold Sniper: ${ratio}`);
    assert(group > lone*2, type + " retains group damage");
    rows.push({type,tier:tier+1,cost,lone:Math.round(lone),group:Math.round(group),
      loneVsSniper:Math.round(ratio*100)+"%",groupVsLone:(group/lone).toFixed(1)+"x"});
  }
}

async function rewardChecks() {
  const room = createPeers([1,2],1);
  room.start();
  let host = room.hostMatch();
  for (const entry of host.botFields.values()) {
    entry.bot.defend = () => {};
    entry.bot.think = () => {};
  }
  for (const field of host.authoritativeFields.values()) {
    assert.equal(field.gold,buildAllowance(1));
    assert(field.build(4,7,"watch"));
    field.gold = 0; // All setup money spent.
  }
  room.T = -.01;
  host.tick();
  assert([...host.authoritativeFields.values()].every(f => f.gold === 0));
  room.T = .1;
  host.tick();
  room.drain();
  room.settle();
  assert.equal(host.phase,"play");
  for (const field of host.authoritativeFields.values()) {
    assert.equal(field.gold,buildAllowance(2),"Each human and bot gets the round's build gold once");
    assert.equal(field.round,2);
  }
  host.broadcastFields(false);
  room.drain();
  room.settle();
  const guest = room.peers.get(2).match;
  // Whatever a bot sent is gone already.
  host.authoritativeFields.get(2).queue = [], host.authoritativeFields.get(2).creeps = [];
  host.broadcastFields(false);
  room.drain();
  assert.equal(guest.field.gold,buildAllowance(2),"Allowance reaches guest HUD snapshot");
  assert.equal(guest.send("goblin"),null);
  room.drain();
  room.settle();
  assert.equal(host.authoritativeFields.get(2).sendGold,sendAllowance(2)+SEND_KEPT-UNITS.goblin.cost);
  const gold = [...host.authoritativeFields].map(([id,f]) => [id,f.gold,f.sendGold,f.outbox]);
  const pending = host.handOff();
  room.drain();
  room.settle();
  await pending;
  room.drain();
  room.settle();
  host = room.hostMatch();
  for (const entry of host.botFields.values()) {
    entry.bot.defend = () => {};
    entry.bot.think = () => {};
  }
  for (const [id,amount,sendGold,outbox] of gold) {
    const field = host.authoritativeFields.get(id);
    assert.equal(field.gold,amount);
    assert.equal(field.sendGold,sendGold);
    assert.deepEqual(field.outbox,outbox,"The queue moves to the new host");
  }
  host.phase = "count"; // Even a repeated transition cannot pay again.
  room.T = .5;
  host.tick();
  room.drain();
  room.settle();
  for (const [id,amount] of gold) assert.equal(host.authoritativeFields.get(id).gold,amount);

  for (const afterReward of [false,true]) {
    const recovery = createPeers([1,2,3]);
    recovery.start();
    const prior = recovery.hostMatch();
    prior.field.build(4,7,"watch");
    if (afterReward) {
      recovery.T = .1;
      prior.tick();
      recovery.drain();
      recovery.settle();
    }
    prior.publishCheckpoint();
    recovery.drain();
    recovery.settle();
    recovery.peers.delete(1);
    recovery.peers.get(2).emit("host-left");
    recovery.drain();
    recovery.settle();
    assert.equal(recovery.host,2);
    const successor = recovery.hostMatch();
    recovery.T = .2;
    successor.tick();
    recovery.drain();
    recovery.settle();
    for (const [id,field] of successor.authoritativeFields) {
      assert.equal(field.gold,buildAllowance(1) - (id === 1 ? TOWERS.watch.lv[0].cost : 0) + buildAllowance(2),"Abrupt host recovery pays a round once");
    }
    assert.equal(successor.authoritativeFields.get(1).towers.size,1);
  }
}
rewardChecks().then(() => {
  console.table(rows);
  console.log("PASS: +50% prices, unchanged base costs, exact charges/rejection, marginal value, lone/group combat at tiers 1/3/5, all-seat round allowance and checkpoint replay.");
}).catch(error => {console.error(error);process.exitCode=1;});
