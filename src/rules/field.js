// One player's arena: towers, creatures, gold, lives, sends and combat. It is
// pure (no three.js, no DOM, no clock of its own), so the host runs every
// arena, clients replay snapshots of it, and tests/ drive it directly.
import { START_LIVES, TOWERS, START, GOAL, sellValue, UNITS, SEND_SPACING, TICK, WAVE_LIMIT, WAVE_SPREAD, WAVE_GAP, buildAllowance, sendAllowance } from "./config.js";
import { distanceField, cellIndex, FAR, mazeAStar, ENTRY_POINT, EXIT_POINT } from "./path.js";
import { buildSpec, simulationCopy } from "./catalog.js";
import { RESEARCH, FIRST_LEVELS, isResearch, topLevel, towerUnlocked } from "./research.js";
import { SEND_KEYS, SPELLS, SPELL_RANGE, isTraining, lookOf, packSize, trainingCost, trainingGrowth, unitStats } from "./training.js";
import { comboOf, footprint, CHAIN_MAX_JUMPS, CHAIN_JUMP_TIME } from "./towers.js";
// Events travel in every snapshot, ten times a second per arena, so they carry
// only what drawing and sound read, for only as long as either still uses it.
// Whole towers and shots kept for ~24 s once made up over 90% of each snapshot
// and filled the host's send budget by themselves.
const EVENT_FIELDS = {
  fire: ["type", "c", "r", "aim", "lvl"],
  hit: ["type", "lvl", "x", "y", "sx", "sy"],
  chain: ["from", "to", "n"],
  combo: ["key", "x", "y"],
  cast: ["spell", "x", "y"],
  kill: ["id", "unit", "model", "x", "y"],
  leak: ["id", "unit", "model", "x", "y", "lives"],
  incoming: ["kind", "from", "n"]
};
// Combat effects are only worth sending while they can still be shown.
export const eventLifetime = kind => ["fire", "hit", "chain", "combo", "cast"].includes(kind) ? .4 : 2;
// What towers and shamans have done to a creature, as bits in its snapshot row
// (which holds one byte of them).
export const STATUS = {frost: 1, poison: 2, burn: 4, curse: 8, stun: 16, haste: 32, shield: 64, ward: 128, heal: 256};
const COMBO_NOTICE = .6;
// What is left of a troll's healing while it is poisoned.
export const POISONED_REGROWTH = .5;
export const hpPercent = (hp, maxHp) => Math.round(hp / maxHp * 1000) / 10;
const place = ({x, y}) => ({x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100});
const milli = value => typeof value === "number" ? Math.round(value * 1000) / 1000 : value;
// What a client draws a shot from; its damage and effects stay on the host.
const SHOT_FIELDS = ["id", "kind", "type", "lvl", "x", "y", "sx", "sy", "tx", "ty", "done"];
function shotRow(shot) {
  const row = {};
  for (const key of SHOT_FIELDS) if (shot[key] !== undefined) row[key] = milli(shot[key]);
  return row;
}
function eventPayload(kind, value) {
  if (!EVENT_FIELDS[kind]) return value;
  const payload = {};
  for (const key of EVENT_FIELDS[kind]) if (value[key] !== undefined) {
    payload[key] = typeof value[key] === "object" ? simulationCopy(value[key]) : milli(value[key]);
  }
  return payload;
}
export const Field = class {
  constructor(e, t = {}) {
    this.pathSteps = new Map();
    this.readOnly = !!t.readOnly;
    this.eventSequence = 0;
    this.eventLog = [];
    // Takes this player's queue, [[unit, count], ...], when it sets out.
    this.launch = t.launch || null;
    this.id = e, this.lives = START_LIVES, this.gold = buildAllowance(1), this.sendGold = sendAllowance(1), this.round = 1, this.outbox = [], this.lastWave = [], this.sent = 0, this.leaked = 0, this.kills = 0, this.dead = false, this.diedAt = null, this.T = 0, this.towers = new Map(), this.blocked = new Uint8Array(165), this.dist = distanceField(this.blocked), this.creeps = [], this.shots = [], this.arcs = [], this.queue = [], this.nextId = 1, this.waves = 0, this.tv = 0, this.events = t.events || null;
    // Chance (lightning) is drawn from here, so a restored arena rolls the same.
    this.luck = (t.seed ?? e) >>> 0;
    this.comboAt = {};
    this.obstacles = new Uint8Array(165);
    this.initialObstacles = [...(t.obstacles || [])];
    // Cells every creature must reach, in this order, before the exit counts.
    this.checkpoints = [...(t.checkpoints || [])];
    this.rockRemoval = t.rockRemoval !== false;
    this.removedRocks = new Set();
    this.rockRemovals = 0;
    // What the Engineering Hub has found out, and what it is working on: [key, done at].
    this.researched = new Set(t.researched || []);
    this.researching = null;
    // What the Training Ground has taught this player's units (training.js).
    this.trained = {...t.trained};
    for (let cell of t.obstacles || []) this.obstacles[cell] = 1;
    this.blocked.set(this.obstacles);
    this.reroute();
  }
  roll() {
    this.luck = this.luck + 0x6d2b79f5 >>> 0;
    let t = Math.imul(this.luck ^ this.luck >>> 15, 1 | this.luck);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
  // Call after any change to what is blocked.
  reroute() {
    this.dist = distanceField(this.blocked);
    this.pathSteps.clear();
    this.legDist = this.checkpoints.map(cell => distanceField(this.blocked, cell));
    this.legDist.push(this.dist);
    // What is left of the route once a leg's own checkpoint is reached.
    this.legTail = new Array(this.legDist.length).fill(0);
    for (let leg = this.checkpoints.length - 1; leg >= 0; leg--) this.legTail[leg] = this.legTail[leg + 1] + this.legDist[leg + 1][this.checkpoints[leg]];
  }
  emit(e, t) {
    if (["fire", "hit", "chain", "kill", "leak", "round", "research", "train", "cast", "dead", "incoming"].includes(e)) {
      const payload = e === "dead" ? {id: this.id, lives: this.lives, T: this.T} : eventPayload(e, t);
      this.eventLog.push([++this.eventSequence, this.T, e, payload]);
      if (this.eventLog.length > 256) this.eventLog.shift();
    }
    if (e === "fire" || e === "hit") {
      this.visualEvents ||= [];
      this.visualSequence = (this.visualSequence || 0) + 1;
      this.visualEvents.push([this.visualSequence, this.T, e, t.type, e === "fire" ? t.c : t.x, e === "fire" ? t.r : t.y, t.lvl || 0, t.sx || 0, t.sy || 0]);
      if (this.visualEvents.length > 16) this.visualEvents.shift();
    }
    this.events && this.events(e, t);
  }
  whyNot(e, t, n) {
    if (!Number.isInteger(e) || !Number.isInteger(t) || e < 0 || t < 0 || e >= 11 || t >= 15) return "off the field";
    if (n && n !== "rockRemover" && !Object.prototype.hasOwnProperty.call(TOWERS, n)) return "unknown tower";
    if (TOWERS[n]?.buildable === false) return "that tower is no longer available";
    const { size = 1, single } = n && TOWERS[n] || {};
    if (e + size > 11 || t + size > 15) return "off the field";
    const cells = footprint(n, e, t);
    if (cells.includes(cellIndex(START.c, START.r)) || cells.includes(cellIndex(GOAL.c, GOAL.r))) return "keep the gate clear";
    if (n && !towerUnlocked(this.researched, n)) return "research it in the Engineering Hub first";
    if (single && this.building(n)) return `you can have only one ${TOWERS[n].name}`;
    let i = cells[0];
    if (cells.some(cell => this.checkpoints.includes(cell))) return "keep the checkpoint clear";
    if (n === "rockRemover") {
      if (!this.rockRemoval) return "rocks stay in this game";
      if (this.rockRemovals >= 5) return "all five rock removers used";
      if (!this.obstacles[i]) return "build on an obstacle rock";
      if (this.gold < 50) return "not enough gold";
      return null;
    }
    if (cells.some(cell => this.obstacles[cell])) return "a rock is there";
    // What is walled already may be built over only where a barricade stands.
    const open = cells.filter(cell => !this.canReplace(cell, n));
    if (open.some(cell => this.blocked[cell])) return "already built";
    if (n && this.gold + this.replaceValue(cells, n) < buildSpec(n).lv[0].cost) return "not enough gold";
    if (!open.length) return null;
    for (let a of this.creeps) if (!a.dying && (open.includes(cellIndex(Math.floor(a.x), Math.floor(a.y))) || open.includes(cellIndex(a.tc, a.tr)))) return "a creep is there";
    for (const cell of open) this.blocked[cell] = 1;
    let s = distanceField(this.blocked);
    for (const cell of open) this.blocked[cell] = 0;
    if (s[cellIndex(START.c, START.r)] >= FAR) return "that would block the path";
    // Walking works both ways, so whatever still reaches the exit can also be
    // reached: one distance field covers every leg of the route.
    if (this.checkpoints.some(cell => s[cell] >= FAR)) return "that would cut off a checkpoint";
    for (let a of this.creeps) if (!a.dying && a.tr >= 0 && a.tr < 15 && s[cellIndex(a.tc, a.tr)] >= FAR) return "that would trap a creep";
    return null;
  }
  // A tower may go straight onto a barricade: the maze stays as it is.
  canReplace(cell, type) {
    return !!type && type !== "rockRemover" && type !== "barricade" && this.towers.get(cell)?.type === "barricade";
  }
  replaceValue(cells, type) {
    return cells.reduce((sum, cell) => sum + (this.canReplace(cell, type) ? sellValue(this.towers.get(cell)) : 0), 0);
  }
  // How many stages a large building has gained by what was found out in it.
  growth(type) {
    return type === "hub" ? topLevel(this.researched) - FIRST_LEVELS : trainingGrowth(this.trained);
  }
  grow(type) {
    const building = this.building(type), level = this.growth(type);
    if (building && building.lvl !== level) building.lvl = level, this.tv++;
  }
  // The first building of a type, for those a player has one of.
  building(type) {
    for (const tower of this.towers.values()) if (tower.type === type) return tower;
    return null;
  }
  // Whatever stands on a cell; a large building is listed under its top left one.
  towerAt(c, r) {
    for (const [x, y] of [[c, r], [c - 1, r], [c, r - 1], [c - 1, r - 1]]) {
      const tower = x >= 0 && y >= 0 && this.towers.get(cellIndex(x, y));
      if (tower && footprint(tower.type, x, y).includes(cellIndex(c, r))) return tower;
    }
    return null;
  }
  // Puts a new building on its cells, on top of any barricades.
  place(tower) {
    const cells = footprint(tower.type, tower.c, tower.r);
    this.gold += this.replaceValue(cells, tower.type) - tower.spent;
    for (const cell of cells) this.towers.delete(cell), this.blocked[cell] = 1;
    if (TOWERS[tower.type].grows) tower.lvl = this.growth(tower.type);
    this.towers.set(tower.i, tower);
  }
  // Takes one away for its price. The Hub gives back what it had not finished.
  remove(tower) {
    this.gold += sellValue(tower);
    this.towers.delete(tower.i);
    for (const cell of footprint(tower.type, tower.c, tower.r)) this.blocked[cell] = 0;
    if (tower.type === "hub" && this.researching) this.gold += RESEARCH[this.researching[0]].cost, this.researching = null;
  }
  build(e, t, n) {
    if (this.readOnly || this.dead || this.whyNot(e, t, n) || !buildSpec(n)) return null;
    if (n === "rockRemover") {
      const cell = cellIndex(e, t);
      this.gold -= 50;
      this.rockRemovals++;
      if (this.initialObstacles.includes(cell)) this.removedRocks.add(cell);
      this.obstacles[cell] = this.blocked[cell] = 0;
      this.reroute();
      this.tv++;
      return {
        c: e,
        r: t,
        type: n
      };
    }
    let i = TOWERS[n].lv[0].cost,
      s = cellIndex(e, t),
      a = {
        id: this.nextId++,
        c: e,
        r: t,
        i: s,
        type: n,
        lvl: 0,
        cd: 0,
        spent: i,
        aim: 0,
        fired: -9
      };
    return this.place(a), this.reroute(), this.tv++, this.emit("build", a), a;
  }
  upgradeCost(e) {
    let t = TOWERS[e.type].lv;
    return !TOWERS[e.type].grows && e.lvl + 1 < t.length ? t[e.lvl + 1].cost : null;
  }
  // The research a tower's next level waits for, if any.
  upgradeNeeds(e) {
    const level = e.lvl + 2;
    return !TOWERS[e.type].grows && level > topLevel(this.researched) && level <= TOWERS[e.type].lv.length ? "level" + level : null;
  }
  whyNotUpgrade(e) {
    const cost = this.upgradeCost(e);
    if (cost === null) return "already fully upgraded";
    const needs = this.upgradeNeeds(e);
    if (needs) return `research ${RESEARCH[needs].name} first`;
    return this.gold < cost ? "not enough gold" : null;
  }
  whyNotResearch(key) {
    if (!isResearch(key)) return "unknown research";
    if (this.dead) return "you are out";
    if (this.researched.has(key)) return "already researched";
    if (!this.building("hub")) return "build an Engineering Hub first";
    if (this.researching) return "the Engineering Hub is busy";
    const { needs, cost } = RESEARCH[key];
    if (needs && !this.researched.has(needs)) return `research ${RESEARCH[needs].name} first`;
    return this.gold < cost ? "not enough gold" : null;
  }
  // `now` is the match clock, which runs below zero during the building time
  // while T stands still.
  research(key, now = this.T) {
    return !this.readOnly && !this.whyNotResearch(key) && this.beginResearch(key, now);
  }
  beginResearch(key, now) {
    this.gold -= RESEARCH[key].cost;
    this.researching = [key, now + RESEARCH[key].time];
    return true;
  }
  study(now = this.T) {
    if (!this.researching || now < this.researching[1]) return;
    const [key] = this.researching;
    this.researched.add(key);
    this.researching = null;
    this.grow("hub");
    this.emit("research", {key});
  }
  upgrade(e, t) {
    if (this.readOnly || !Number.isInteger(e) || !Number.isInteger(t) || e < 0 || e >= 11 || t < 0 || t >= 15) return false;
    let n = this.towers.get(cellIndex(e, t));
    if (!n || this.dead || this.whyNotUpgrade(n)) return false;
    let i = this.upgradeCost(n);
    this.gold -= i, n.spent += i, n.lvl++;
    this.tv++, this.emit("upgrade", n);
    return true;
  }
  sell(e, t) {
    if (this.readOnly || !Number.isInteger(e) || !Number.isInteger(t) || e < 0 || e >= 11 || t < 0 || t >= 15) return false;
    let n = cellIndex(e, t),
      i = this.towers.get(n);
    return !i || this.dead ? false : (this.remove(i), this.reroute(), this.tv++, this.emit("sell", i), true);
  }
  // The whole way in, through every checkpoint, to the exit.
  route() {
    let e = [[START.c, START.r]],
      t = START.c,
      n = START.r;
    for (let leg = 0; leg <= this.checkpoints.length; leg++) for (let a = 0; a < 165 && cellIndex(t, n) !== this.legGoal(leg); a++) {
      let o = this.next(t, n, leg);
      if (!o) return e;
      t = o[0], n = o[1];
      e.push([t, n]);
    }
    return e;
  }
  // Leg n leads to checkpoint n; the last one to the exit.
  legGoal(leg) {
    return leg < this.checkpoints.length ? this.checkpoints[leg] : cellIndex(GOAL.c, GOAL.r);
  }
  next(e, t, leg = this.checkpoints.length) {
    if (e < 0 || e >= 11 || t < 0 || t >= 15) return null;
    const start = cellIndex(e, t), key = cell => leg * 165 + cell;
    if (!this.pathSteps.has(key(start))) {
      const path = mazeAStar(this.blocked, start, this.legGoal(leg));
      for (let i = 0; i < path.length; i++) {
        const cell = key(cellIndex(...path[i]));
        if (!this.pathSteps.has(cell)) this.pathSteps.set(cell, path[i + 1] || null);
      }
      if (!path.length) this.pathSteps.set(key(start), null);
    }
    return this.pathSteps.get(key(start));
  }
  // Units wait in the outbox, paid from send gold, until the wave sets out.
  get outboxCount() {
    return this.outbox.reduce((sum, [key, count]) => sum + count * packSize(key, this.trained), 0);
  }
  // Creatures still to deal with here: those walking and those not yet through the gate.
  get left() {
    return this.readOnly ? this.mirrorLeft || 0 : this.creeps.reduce((sum, creep) => sum + (creep.dying || creep.gone ? 0 : 1), this.queue.length);
  }
  whyNotSend(key) {
    if (!SEND_KEYS.includes(key)) return "unknown unit";
    if (this.dead) return "you are out";
    if (key === "shaman" && !this.trained.spell) return "teach the Shaman a spell first";
    if (this.left) return "clear your board first";
    if (this.sendGold < UNITS[key].cost) return "not enough send gold";
    if (this.outboxCount + packSize(key, this.trained) > WAVE_LIMIT) return "this wave is full";
    return null;
  }
  whyNotTrain(key) {
    if (!isTraining(key)) return "unknown training";
    if (this.dead) return "you are out";
    if (!this.building("training")) return "build a Training Ground first";
    const cost = trainingCost(this.trained, key);
    if (cost === null) return key.startsWith("spell.") ? "the Shaman knows this spell" : "fully trained";
    return this.sendGold < cost ? "not enough send gold" : null;
  }
  // Counts for every unit that has not set out yet, those in the queue included.
  train(key) {
    if (this.readOnly || this.whyNotTrain(key)) return false;
    this.emit("train", {key});
    return this.learn(key);
  }
  learn(key) {
    this.sendGold -= trainingCost(this.trained, key);
    const [unit, what] = key.split(".");
    if (unit === "spell") this.trained.spell = what;
    else this.trained[key] = (this.trained[key] || 0) + 1;
    this.grow("training");
    return true;
  }
  // The queue keeps the order units were bought in: [unit, how many in a row].
  putInQueue(key) {
    const entry = this.outbox.at(-1);
    if (entry?.[0] === key) entry[1]++;
    else this.outbox.push([key, 1]);
    this.sendGold -= UNITS[key].cost;
    return true;
  }
  // Takes one back from the group at `index`, or from the last group of its kind.
  takeFromQueue(key, index) {
    if (this.outbox[index]?.[0] !== key) index = this.outbox.findLastIndex(([unit]) => unit === key);
    if (index < 0) return false;
    if (!--this.outbox[index][1]) {
      this.outbox.splice(index, 1);
      const before = this.outbox[index - 1], after = this.outbox[index];
      if (before && before[0] === after?.[0]) before[1] += after[1], this.outbox.splice(index, 1);
    }
    this.sendGold += UNITS[key].cost;
    return true;
  }
  // As much of the last wave again as the send gold allows.
  fillFromLastWave() {
    let added = false;
    for (const [key, count] of this.lastWave) for (let i = 0; i < count && !this.whyNotSend(key); i++) added = this.putInQueue(key);
    return added;
  }
  queueUnit(key) { return !this.readOnly && !this.whyNotSend(key) && this.putInQueue(key); }
  unqueueUnit(key, index) { return !this.readOnly && !this.dead && this.takeFromQueue(key, index); }
  repeatWave() { return !this.readOnly && !this.dead && this.fillFromLastWave(); }
  // Everything queued leaves together, and the next round pays.
  endRound() {
    this.round++;
    if (this.outbox.length) {
      this.sent += this.outboxCount;
      this.lastWave = this.outbox;
      this.outbox = [];
      this.launch?.(this.lastWave, {...this.trained});
    }
    const build = buildAllowance(this.round), send = sendAllowance(this.round);
    this.gold += build;
    this.sendGold = send;
    this.emit("round", {n: this.round, build, send});
  }
  // The creatures one unit is made of when it sets out at the end of `round`.
  unitSpecs(key, from, round, trained) {
    const unit = UNITS[key];
    return Array.from({length: packSize(key, trained)}, () => ({unit: key, model: unit.model, tint: unit.tint, scale: unit.scale, look: lookOf(key, trained), ...unitStats(key, trained, round), from}));
  }
  receive(key, from, round = this.round - 1, trained = {}) {
    if (this.readOnly || !UNITS[key] || this.dead) return;
    for (const spec of this.unitSpecs(key, from, round, trained)) this.enqueue(spec);
    this.emit("incoming", {kind: key, from, n: packSize(key, trained)});
  }
  // A whole wave from one player, in the order it was bought. Each creature gets
  // a little way ahead before the next comes out; a big wave closes up, so that it
  // is through the gate in time. Several players' waves come in between each other.
  receiveWave(units, from, round = this.round - 1, trained = {}) {
    if (this.readOnly || this.dead) return;
    const specs = units.flatMap(([key, count]) => Array.from({length: count}, () => this.unitSpecs(key, from, round, trained)).flat());
    if (!specs.length) return;
    const gaps = specs.map(spec => WAVE_GAP * (UNITS[spec.unit].close ?? 1) / spec.speed);
    const squeeze = Math.min(1, WAVE_SPREAD / gaps.reduce((sum, gap) => sum + gap, 0));
    const others = new Set(this.queue.map(({spec}) => spec.from)).size;
    let at = this.T + gaps[0] * squeeze * others / (others + 1);
    specs.forEach((spec, i) => {
      this.queue.push({at, spec});
      at += gaps[i] * squeeze;
    });
    this.queue.sort((a, b) => a.at - b.at);
    for (const [key, count] of units) this.emit("incoming", {kind: key, from, n: count * packSize(key, trained)});
  }
  enqueue(e) {
    let t = this.queue.length ? this.queue[this.queue.length - 1].at : this.T - SEND_SPACING;
    this.queue.push({
      at: Math.max(this.T, t + SEND_SPACING),
      spec: e
    });
  }
  advance(e, t = 1800 / TICK) {
    if (this.readOnly) return 0;
    let n = 0;
    for (; this.T + TICK <= e + 1e-9 && n < t;) this.step(), n++;
    return n;
  }
  step() {
    if (this.readOnly) return;
    let e = TICK;
    this.T += e;
    let t = this.T;
    if (this.dead) {
      this.creeps.length = 0, this.shots.length = 0, this.arcs.length = 0;
      return;
    }
    this.study();
    for (; this.queue.length && this.queue[0].at <= t;) this.spawn(this.queue.shift().spec);
    this.castSpells(), this.regrow(e), this.tickStatuses(e), this.moveCreeps(e), this.shoot(e), this.fly(e), this.jump(), this.creeps.some(n => n.gone) && (this.creeps = this.creeps.filter(n => !n.gone));
  }
  spawn(e) {
    if (this.readOnly) return;
    let t = {
      id: this.nextId++,
      ...e,
      maxHp: e.hp,
      x: ENTRY_POINT.x,
      y: ENTRY_POINT.y,
      tc: START.c,
      tr: START.r,
      leg: 0,
      dc: 0,
      dr: 1,
      slowUntil: 0,
      slow: 0,
      dying: 0,
      gone: false,
      left: 0,
      born: this.T
    };
    t.left = this.remaining(t), this.creeps.push(t);
  }
  // Shamans cast as soon as they can on whoever of their own is near and has a use for it.
  castSpells() {
    for (const shaman of this.creeps) {
      if (!shaman.spell || shaman.dying || shaman.gone || shaman.y < 0 || this.T < (shaman.castAt || 0)) continue;
      const {key, amount, every} = shaman.spell, near = this.companions(shaman);
      const wanted = {haste: c => !this.has(c, "haste"), shield: c => !this.has(c, "shield"), heal: c => c.hp < c.maxHp * (1 - amount / 2), ward: c => this.slowOf(c) > 0}[key];
      if (!near.some(wanted)) continue;
      shaman.castAt = this.T + every;
      for (const creep of near) this.enchant(creep, key, amount);
      this.emit("cast", {spell: key, ...place(shaman)});
    }
  }
  companions(shaman) {
    return this.creeps.filter(c => c.from === shaman.from && !c.dying && !c.gone && Math.hypot(c.x - shaman.x, c.y - shaman.y) <= SPELL_RANGE);
  }
  enchant(creep, spell, amount) {
    const until = this.T + SPELLS[spell].lasts;
    if (spell === "haste") creep.haste = Math.max(this.has(creep, "haste") ? creep.haste : 0, amount), creep.hasteUntil = until;
    else if (spell === "shield") creep.shield = Math.max(this.has(creep, "shield") ? creep.shield : 0, creep.maxHp * amount), creep.shieldUntil = until;
    else if (spell === "heal") {
      if (creep.hp < creep.maxHp) creep.mendUntil = this.T + SPELLS.heal.shows;
      creep.hp = Math.min(creep.maxHp, creep.hp + creep.maxHp * amount);
    }
    else creep.slowUntil = creep.poisonSlowUntil = 0, creep.wardUntil = this.T + amount;
  }
  // Wounds of a troll close all the time, under fire too; poison slows that down.
  regrow(e) {
    for (const creep of this.creeps) if (creep.regrowth && !creep.dying && !creep.gone && creep.hp < creep.maxHp) creep.hp = Math.min(creep.maxHp, creep.hp + creep.maxHp * creep.regrowth * (this.has(creep, "poison") ? POISONED_REGROWTH : 1) * e);
  }
  // A shaman keeps up with the fastest of its companions.
  paceOf(creep) {
    if (!creep.spell) return creep.speed;
    return this.companions(creep).reduce((pace, other) => Math.max(pace, other.speed), creep.speed);
  }
  moveCreeps(e) {
    for (let t of this.creeps) {
      if (t.gone) continue;
      if (t.dying) {
        t.dying += e, t.dying > 1.4 && (t.gone = true);
        continue;
      }
      const unstoppable = UNITS[t.unit]?.unstoppable;
      if (!unstoppable && this.T < (t.stunUntil || 0)) continue;
      let i = this.paceOf(t) * (unstoppable ? 1 : (1 - this.slowOf(t)) * (this.has(t, "haste") ? 1 + t.haste : 1)) * e;
      for (; i > 0;) {
        let s = t.tr >= 15 ? EXIT_POINT.x : t.tc + 0.5,
          a = t.tr >= 15 ? EXIT_POINT.y : t.tr + 0.5,
          o = s - t.x,
          c = a - t.y,
          l = Math.hypot(o, c);
        if (l > i) {
          t.x += o / l * i, t.y += c / l * i, t.left = this.remaining(t) + l;
          break;
        }
        if (t.x = s, t.y = a, i -= l, t.tr >= 15) {
          this.leak(t);
          break;
        }
        for (; t.leg < this.checkpoints.length && cellIndex(t.tc, t.tr) === this.checkpoints[t.leg];) t.leg++;
        if (t.leg === this.checkpoints.length && t.tc === GOAL.c && t.tr === GOAL.r) {
          t.dc = 0, t.dr = 1, t.tr = 15;
          continue;
        }
        let h = this.next(t.tc, t.tr, t.leg);
        if (!h) {
          break;
        }
        t.dc = h[0] - t.tc, t.dr = h[1] - t.tr, t.tc = h[0], t.tr = h[1];
      }
    }
  }
  // Slows do not add up: the strongest one counts. Some creatures feel them more.
  slowOf(creep) {
    const slow = Math.max(this.T < creep.slowUntil ? creep.slow : 0, this.T < (creep.poisonSlowUntil || 0) ? creep.poisonSlow : 0);
    return Math.min(Math.max(slow, .9), slow * (creep.slowed || 1));
  }
  has(creep, status) {
    const until = {frost: creep.slowUntil, poison: creep.poisonUntil, burn: creep.burnUntil, curse: creep.curseUntil, stun: creep.stunUntil,
      haste: creep.hasteUntil, shield: creep.shieldUntil, ward: creep.wardUntil, heal: creep.mendUntil}[status];
    return this.T < (until || 0);
  }
  statusBits(creep) {
    let bits = 0;
    for (const status in STATUS) if (this.has(creep, status)) bits |= STATUS[status];
    return bits;
  }
  remaining(e) {
    return e.tr >= 15 ? 0 : this.legDist[e.leg][cellIndex(e.tc, e.tr)] + this.legTail[e.leg] + 1;
  }
  leak(e) {
    e.gone = true, !this.dead && (this.lives -= e.lives, this.leaked += e.lives, this.emit("leak", e), this.lives <= 0 && !this.dead && (this.lives = 0, this.dead = true, this.diedAt = this.T, this.emit("dead", {id: this.id, lives: 0, T: this.T})));
  }
  shoot(e) {
    for (let t of this.towers.values()) {
      let n = TOWERS[t.type],
        i = n.lv[t.lvl],
        s = t.c + 0.5,
        a = t.r + 0.5;
      if (n.role === "Support" || n.role === "Economy" || n.role === "Wall") continue;
      const aura = this.aura(t);
      t.cd -= e * (1 + aura.speed);
      if (t.cd > 0 && !i.ramp) continue;
      let o = this.aimFor(n, i, s, a);
      if (i.ramp) {
        const locked = this.creeps.find(h => h.id === t.lock && !h.dying && !h.gone && h.y >= -.2 && Math.hypot(h.x - s, h.y - a) <= i.range);
        if (locked) o = locked;
        if (!o) {
          t.lock = null;
          t.lockTime = 0;
        } else if (t.lock !== o.id) {
          t.lock = o.id;
          t.lockTime = 0;
        } else t.lockTime = (t.lockTime || 0) + e;
      }
      if (!o || t.cd > 0) continue;
      t.cd = i.cd, t.fired = this.T, t.aim = Math.atan2(o.x - s, o.y - a);
      const damage = i.dmg * (1 + aura.damage) * (i.ramp ? Math.min(i.rampCap, 1 + i.ramp * (t.lockTime || 0)) : 1);
      if (t.type === "quake") {
        for (const creep of this.creeps) if (!creep.dying && !creep.gone && Math.hypot(creep.x - s, creep.y - a) <= i.range) this.hurt(creep, damage, {
          ...i,
          type: t.type,
          kind: n.kind,
          area: true
        });
        this.emit("fire", t);
        this.emit("hit", {type: t.type, lvl: t.lvl, x: s, y: a, sx: s, sy: a});
        continue;
      }
      if (i.jump) {
        this.emit("fire", t);
        this.emit("hit", {type: t.type, lvl: t.lvl, x: o.x, y: o.y, sx: s, sy: a});
        this.strike({type: t.type, kind: n.kind, dmg: damage, jump: i.jump, jumpRange: i.jumpRange, n: 0}, o);
        continue;
      }
      let l = i.pierce ? 9 : n.kind === "rock" ? 6 : n.kind === "frost" ? 8 : 14;
      const reach = i.pierce ? i.range / (Math.hypot(o.x - s, o.y - a) || 1) : 0;
      this.shots.push({
        ...i,
        type: t.type,
        lvl: t.lvl,
        poisonDps: (i.poisonDps || 0) * (1 + aura.damage),
        burnDps: (i.burnDps || 0) * (1 + aura.damage),
        id: this.nextId++,
        kind: n.kind,
        x: s,
        y: a,
        sx: s,
        sy: a,
        // A cannonball rolls on to the end of its range, whoever it meets.
        tx: i.pierce ? s + (o.x - s) * reach : o.x,
        ty: i.pierce ? a + (o.y - a) * reach : o.y,
        target: i.pierce ? null : o.id,
        struck: i.pierce ? [] : undefined,
        speed: l,
        dmg: damage,
        splash: i.splash || 0,
        slow: i.slow || 0,
        slowT: i.slowT || 0,
        from: t.id,
        done: false,
        age: 0
      }), this.emit("fire", t);
    }
  }
  // Whom a tower goes for: the creature closest to the exit. Poison and curses
  // go round to those without one first, a cannon takes the fullest line.
  aimFor(tower, level, x, y) {
    const near = [];
    for (const creep of this.creeps) {
      if (creep.dying || creep.gone || creep.y < -.2) continue;
      const dx = creep.x - x, dy = creep.y - y;
      if (dx * dx + dy * dy <= level.range * level.range) near.push(creep);
    }
    if (near.length < 2) return near[0] || null;
    let best = null, bestScore = -Infinity;
    for (const creep of near) {
      let score = -creep.left;
      if (tower.spreads && !this.has(creep, tower.spreads)) score += FAR;
      if (level.pierce) {
        const length = Math.hypot(creep.x - x, creep.y - y) || 1, ux = (creep.x - x) / length, uy = (creep.y - y) / length;
        for (const other of near) {
          const ox = other.x - x, oy = other.y - y;
          if (ox * ux + oy * uy > 0 && Math.abs(ox * uy - oy * ux) <= level.pierce) score += FAR;
        }
      }
      if (score > bestScore) bestScore = score, best = creep;
    }
    return best;
  }
  fly(e) {
    for (let t of this.shots) {
      if (t.done) continue;
      t.age += e;
      let n = t.target === null ? null : this.creeps.find(c => c.id === t.target);
      n && !n.dying && !n.gone && (t.tx = n.x, t.ty = n.y);
      let i = t.tx - t.x,
        s = t.ty - t.y,
        a = Math.hypot(i, s),
        o = t.speed * e;
      if (t.pierce) this.plough(t, a ? i / a : 0, a ? s / a : 0, Math.min(a, o));
      if (a > o) {
        t.x += i / a * o, t.y += s / a * o;
        continue;
      }
      t.x = t.tx, t.y = t.ty, t.done = true;
      if (t.splash) {
        for (let c of this.creeps) {
          if (!c.dying && !c.gone && Math.hypot(c.x - t.x, c.y - t.y) <= t.splash) this.hurt(c, c.id === t.target ? t.dmg : t.dmg * 0.7, t);
        }
      } else if (n && !n.dying && !n.gone) this.hurt(n, t.dmg, t);
      this.emit("hit", t);
    }
    this.shots.some(t => t.done) && (this.shots = this.shots.filter(t => !t.done));
  }
  // Everyone a cannonball passes on this stretch, once per ball.
  plough(shot, ux, uy, length) {
    for (const creep of this.creeps) {
      if (creep.dying || creep.gone || shot.struck.includes(creep.id)) continue;
      const dx = creep.x - shot.x, dy = creep.y - shot.y, along = Math.max(0, Math.min(length, dx * ux + dy * uy));
      if (Math.hypot(dx - ux * along, dy - uy * along) > shot.pierce) continue;
      shot.struck.push(creep.id);
      this.hurt(creep, shot.dmg, shot);
    }
  }
  // Lightning hits a creature and may leap on a moment later.
  strike(arc, creep) {
    const combo = comboOf[arc.type], chilled = combo?.jump && this.has(creep, combo.on);
    this.hurt(creep, arc.dmg, arc);
    if (arc.n < CHAIN_MAX_JUMPS && this.roll() < arc.jump + (chilled ? combo.jump : 0)) {
      this.arcs.push({...arc, n: arc.n + 1, id: creep.id, x: creep.x, y: creep.y, at: this.T + CHAIN_JUMP_TIME});
    }
  }
  // Each leap goes to any creature within reach, also one struck before.
  jump() {
    const due = this.arcs.filter(arc => arc.at <= this.T);
    if (!due.length) return;
    this.arcs = this.arcs.filter(arc => arc.at > this.T);
    for (const arc of due) {
      const near = this.creeps.filter(c => c.id !== arc.id && !c.dying && !c.gone && c.y >= -.2 && Math.hypot(c.x - arc.x, c.y - arc.y) <= arc.jumpRange);
      if (!near.length) continue;
      const next = near[Math.floor(this.roll() * near.length)];
      this.emit("chain", {from: place(arc), to: place(next), n: arc.n});
      this.strike(arc, next);
    }
  }
  // Players see that a combination works, without a flood of words.
  notice(key, creep) {
    if (this.T - (this.comboAt[key] ?? -9) < COMBO_NOTICE) return;
    this.comboAt[key] = this.T;
    this.emit("combo", {key, ...place(creep)});
  }
  hurt(e, t, n) {
    if (e.dying || e.gone || UNITS[e.unit]?.unstoppable) return;
    const combo = comboOf[n.type], matched = combo && this.has(e, combo.on) ? combo : null;
    if (matched?.damage) t *= matched.damage, this.notice(matched.key, e);
    if (n.bonus && e.hp <= e.maxHp * (matched?.threshold || n.threshold)) {
      if (matched && e.hp > e.maxHp * n.threshold) this.notice(matched.key, e);
      t *= n.bonus;
    }
    t *= this.T < (e.curseUntil || 0) ? 1 + (e.vulnerability || 0) : 1;
    if (e.resist && (n.splash || n.pierce || n.area)) t *= 1 - e.resist;
    let s = n.kind === "bolt" || n.kind === "frost" ? t : Math.max(t * 0.25, t - e.armor);
    if (matched?.radius && e.id === n.target) this.combust(e, matched);
    for (const type of ["poison", "burn"]) if (n[type + "Dps"]) {
      e[type + "Dps"] = Math.max(this.T < (e[type + "Until"] || 0) ? e[type + "Dps"] || 0 : 0, n[type + "Dps"]);
      e[type + "Until"] = this.T + n[type + "T"];
    }
    const warded = this.has(e, "ward");
    if (n.poisonSlow && !warded) {
      e.poisonSlow = Math.max(this.T < (e.poisonSlowUntil || 0) ? e.poisonSlow : 0, n.poisonSlow);
      e.poisonSlowUntil = this.T + n.poisonT;
    }
    if (n.vulnerability) {
      e.vulnerability = Math.max(this.T < (e.curseUntil || 0) ? e.vulnerability || 0 : 0, n.vulnerability);
      e.curseUntil = this.T + n.curseT;
    }
    if (n.stunT) e.stunUntil = Math.max(e.stunUntil || 0, this.T + n.stunT);
    if (e.shield && this.has(e, "shield")) {
      const taken = Math.min(e.shield, s);
      e.shield -= taken, s -= taken;
      if (!e.shield) e.shieldUntil = 0;
    }
    e.hp -= s, n.slow && !warded && (e.slow = Math.max(this.T < e.slowUntil ? e.slow : 0, n.slow), e.slowUntil = this.T + n.slowT), e.hp <= 0 && !e.dying && (e.hp = 0, e.dying = 1e-6, this.kills++, this.emit("kill", e));
  }
  // The poison still to come goes off at once, over everyone close by. The slow
  // it brought stays.
  combust(creep, combo) {
    const left = (creep.poisonDps || 0) * Math.max(0, creep.poisonUntil - this.T);
    creep.poisonUntil = 0;
    creep.poisonDps = 0;
    this.notice(combo.key, creep);
    for (const other of this.creeps) if (Math.hypot(other.x - creep.x, other.y - creep.y) <= combo.radius) this.hurt(other, left, {kind: "bolt", area: true});
  }
  aura(tower) {
    if (this.auraTv !== this.tv || this.auraSize !== this.towers.size) this.auras = new Map(), this.auraTv = this.tv, this.auraSize = this.towers.size;
    let known = this.auras.get(tower);
    if (!known) this.auras.set(tower, known = this.auraAt(tower));
    return known;
  }
  auraAt(tower) {
    let speed = 0,
      damage = 0;
    for (const other of this.towers.values()) {
      const spec = TOWERS[other.type].lv[other.lvl];
      if (!spec.attackSpeed && !spec.damageBoost) continue;
      if (Math.hypot(other.c - tower.c, other.r - tower.r) > spec.range) continue;
      speed = Math.max(speed, spec.attackSpeed || 0);
      damage = Math.max(damage, spec.damageBoost || 0);
    }
    return {
      speed,
      damage
    };
  }
  tickStatuses(dt) {
    for (const creep of this.creeps) {
      if (creep.dying || creep.gone) continue;
      for (const type of ["poison", "burn"]) {
        const duration = Math.max(0, Math.min(dt, (creep[type + "Until"] || 0) - (this.T - dt)));
        if (duration) this.hurt(creep, (creep[type + "Dps"] || 0) * duration, {
          kind: "bolt"
        });
        if (this.T >= (creep[type + "Until"] || 0)) creep[type + "Dps"] = 0;
      }
    }
  }
  snapshot(e, t = false) {
    let n = {
      T: this.T,
      l: this.lives,
      g: this.gold,
      sg: this.sendGold,
      rd: this.round,
      cl: this.left,
      q: this.outbox.map(entry => [...entry]),
      lw: this.lastWave.map(entry => [...entry]),
      rs: [...this.researched],
      rn: this.researching && [...this.researching],
      tr: {...this.trained},
      s: this.sent,
      k: this.kills,
      d: this.dead ? 1 : 0,
      tv: this.tv,
      w: this.waves
    };
    return e && (n.tw = [...this.towers.values()].map(i => [i.c, i.r, i.type, i.lvl, i.aim, i.fired, i.id, i.spent])), n.c = this.creepRows(), t && (n.full = {
      gold: this.gold,
      waves: this.waves,
      nextId: this.nextId,
      leaked: this.leaked,
      creeps: this.creeps.filter(i => !i.dying).map(({
        id: i,
        unit: s,
        wave: a,
        model: o,
        tint: c,
        scale: l,
        hp: h,
        maxHp: u,
        speed: d,
        armor: f,
        lives: g,
        from: m,
        x: p,
        y: _,
        tc: b,
        tr: v,
        dc: A,
        dr: T
      }) => ({
        id: i,
        unit: s,
        wave: a,
        model: o,
        tint: c,
        scale: l,
        hp: h,
        maxHp: u,
        speed: d,
        armor: f,
        lives: g,
        from: m,
        x: p,
        y: _,
        tc: b,
        tr: v,
        dc: A,
        dr: T
      })),
      queue: this.queue.map(i => ({
        at: i.at,
        spec: i.spec
      })),
      towers: [...this.towers.values()].map(i => ({
        c: i.c,
        r: i.r,
        type: i.type,
        lvl: i.lvl,
        spent: i.spent
      }))
    }), n;
  }
  restore(e) {
    if (this.readOnly || !e.full) return;
    let t = e.full;
    this.obstacles.fill(0);
    for (const cell of this.initialObstacles) this.obstacles[cell] = 1;
    this.removedRocks = new Set(e.rm || t.removedRocks || []);
    this.rockRemovals = e.rc ?? t.rockRemovals ?? this.removedRocks.size;
    for (const cell of this.removedRocks) this.obstacles[cell] = 0;
    this.T = e.T, this.lives = e.l, this.sendGold = e.sg, this.round = e.rd, this.outbox = simulationCopy(e.q), this.lastWave = simulationCopy(e.lw), this.researched = new Set(e.rs), this.researching = simulationCopy(e.rn ?? null), this.trained = {...e.tr}, this.sent = e.s, this.kills = e.k, this.dead = !!e.d, this.gold = t.gold, this.waves = t.waves, this.nextId = t.nextId, this.leaked = t.leaked, this.towers.clear(), this.blocked.fill(0);
    this.blocked.set(this.obstacles);
    for (let n of t.towers) {
      let i = cellIndex(n.c, n.r);
      this.towers.set(i, {
        id: n.id ?? this.nextId++,
        cd: 0,
        aim: 0,
        fired: -9,
        ...simulationCopy(n),
        i
      });
      for (const cell of footprint(n.type, n.c, n.r)) this.blocked[cell] = 1;
    }
    this.reroute(), this.creeps = t.creeps.map(n => ({
      slowUntil: 0,
      slow: 0,
      dying: 0,
      gone: false,
      left: 0,
      leg: 0,
      born: this.T,
      ...simulationCopy(n)
    }));
    for (let n of this.creeps) if (!Number.isFinite(n.left)) n.left = this.remaining(n);
    this.queue = simulationCopy(t.queue), this.shots = simulationCopy(t.shots || []), this.arcs = simulationCopy(t.arcs || []), this.luck = t.luck ?? this.luck, this.comboAt = simulationCopy(t.comboAt || {}), this.diedAt = t.diedAt ?? null;
    this.tv = e.tv ?? 0;
    this.eventSequence = t.eventSequence || 0;
    this.eventLog = simulationCopy(t.eventLog || e.ev || []);
    this.visualSequence = t.visualSequence || 0;
    this.visualEvents = simulationCopy(t.visualEvents || []);
  }
  // Mirrors only placement and display state; combat and payment stay on host.
  applySnapshot(s, towers = s.tw) {
    if (!this.readOnly || !s || s.T < this.T) return false;
    this.T = s.T;
    this.gold = s.g;
    this.lives = s.l;
    this.sendGold = s.sg;
    this.round = s.rd;
    this.mirrorLeft = s.cl;
    this.outbox = simulationCopy(s.q || []);
    this.lastWave = simulationCopy(s.lw || []);
    this.researched = new Set(s.rs);
    this.researching = simulationCopy(s.rn || null);
    this.trained = {...s.tr};
    this.dead = !!s.d;
    this.sent = s.s;
    this.kills = s.k;
    this.waves = s.w;
    this.leaked = s.le ?? START_LIVES - s.l;
    this.diedAt = s.da ?? null;
    // Transport identity and firing poses do not change the maze.
    const changed = this.tv !== s.tv || this.predicted || towers && !this.mirrorTowers;
    this.tv = s.tv;
    this.predicted = false;
    if (changed) {
      this.layout = (this.layout || 0) + 1;
      this.obstacles.fill(0);
      this.removedRocks = new Set(s.rm || []);
      this.rockRemovals = s.rc || 0;
      for (const cell of this.initialObstacles) if (!this.removedRocks.has(cell)) this.obstacles[cell] = 1;
      if (towers) {
        this.mirrorTowers = towers;
        this.towers.clear();
        for (const [c, r, type, lvl, aim = 0, fired = -9, id, spent] of towers) {
          if (!TOWERS[type]) continue;
          const i = cellIndex(c, r);
          this.towers.set(i, {c, r, type, lvl, aim, fired, id: id ?? i, i,
            spent: spent ?? TOWERS[type].lv.slice(0, lvl + 1).reduce((sum, spec) => sum + spec.cost, 0)});
        }
      }
      this.blocked.set(this.obstacles);
      for (const {type, c, r} of this.towers.values()) for (const cell of footprint(type, c, r)) this.blocked[cell] = 1;
      this.reroute();
    }
    this.creeps = (s.c || []).map(c => ({
      x: c[0], y: c[1], unit: c[2], hp: c[8] ?? c[3], maxHp: c[9] ?? 100,
      dying: c[4], id: c[5], tc: c[6] ?? Math.floor(c[0]), tr: c[7] ?? Math.floor(c[1]), gone: false
    }));
    this.shots = simulationCopy(s.sh || []);
    for (const [c, r, aim, fired] of s.ta || []) {
      const tower = this.towers.get(cellIndex(c, r));
      if (tower) Object.assign(tower, {aim, fired});
    }
    return true;
  }
};
// Shows this player's own build, upgrade, sale or send on a mirror before the host's
// answer. The next snapshot rebuilds the mirror from the host's state, so a
// refused action simply disappears again. Returns false when the snapshot
// already holds the change.
Field.prototype.predict = function (action) {
  if (!this.readOnly) return false;
  if (action.op === "send") return this.whyNotSend(action.k) ? false : this.putInQueue(action.k);
  if (action.op === "unsend") return this.takeFromQueue(action.k, action.i);
  if (action.op === "repeat") return this.fillFromLastWave();
  if (action.op === "train") return !this.whyNotTrain(action.k) && this.learn(action.k);
  if (action.op === "research") return !this.whyNotResearch(action.k) && this.beginResearch(action.k, action.now);
  const i = cellIndex(action.c, action.r), tower = this.towers.get(i);
  if (action.op === "build" && action.k === "rockRemover") {
    if (!this.obstacles[i]) return false;
    this.gold -= buildSpec(action.k).lv[0].cost;
    this.rockRemovals++;
    if (this.initialObstacles.includes(i)) this.removedRocks.add(i);
    this.obstacles[i] = this.blocked[i] = 0;
  } else if (action.op === "build") {
    if (footprint(action.k, action.c, action.r).some(cell => this.blocked[cell] && !this.canReplace(cell, action.k))) return false;
    this.place({c: action.c, r: action.r, i, id: i, type: action.k, lvl: 0, aim: 0, fired: -9, spent: buildSpec(action.k).lv[0].cost});
  } else if (action.op === "upgrade") {
    if (!tower || tower.type !== action.type || tower.lvl !== action.lvl) return false;
    const cost = this.upgradeCost(tower);
    if (cost === null) return false;
    this.gold -= cost;
    tower.spent += cost;
    tower.lvl++;
  } else if (action.op === "sell") {
    if (!tower || tower.type !== action.type) return false;
    this.remove(tower);
  } else return false;
  if (action.op !== "upgrade") {
    this.reroute();
  }
  this.predicted = true;
  this.layout = (this.layout || 0) + 1;
  return true;
};
// Equal for equal mazes and buildings, whatever produced them.
Field.prototype.layoutKey = function () {
  return "own:" + [...this.towers.values()].map(tower => [tower.i, tower.type, tower.lvl].join()).sort().join(";") +
    "/" + [...this.removedRocks].sort();
};
Field.prototype.shotRows = function () { return this.shots.map(shotRow); };
Field.prototype.creepRows = function () {
  return this.creeps.filter(creep => !creep.gone).map(creep => [creep.x, creep.y,
    creep.unit || (creep.model === "skeleton" ? "wk" : "w" + creep.model[0]), creep.hp / creep.maxHp * 100, creep.dying ? 1 : 0, creep.id, creep.tc, creep.tr, creep.hp, creep.maxHp, this.statusBits(creep), creep.look || 0]);
};
const baseFieldSnapshot = Field.prototype.snapshot;
Field.prototype.snapshot = function (towers, full = false) {
  const result = baseFieldSnapshot.call(this, towers, false);
  result.rm = [...this.removedRocks];
  result.rc = this.rockRemovals;
  result.le = this.leaked;
  result.da = this.diedAt;
  result.sh = this.shotRows();
  // Turrets turn from the fire events. Aim and firing time in here would resend
  // every tower whenever one of them fires.
  if (result.tw) for (const row of result.tw) { row[4] = 0; row[5] = -9; }
  for (const row of result.c) {
    row[0] = milli(row[0]);
    row[1] = milli(row[1]);
    // Never 0 while alive.
    row[8] = Math.ceil(row[8] * 10) / 10;
    row[3] = hpPercent(row[8], row[9]);
  }
  // Logged payloads are never changed after emit, so they need no copy here.
  result.ev = this.eventLog.filter(([, time, kind]) => this.T - time <= eventLifetime(kind));
  if (this.visualEvents?.length) result.vfx = this.visualEvents.filter(event => this.T - event[1] < 1);
  if (full) result.full = simulationCopy({
    gold: this.gold,
    waves: this.waves,
    nextId: this.nextId,
    leaked: this.leaked,
    diedAt: this.diedAt,
    creeps: this.creeps,
    queue: this.queue,
    towers: [...this.towers.values()],
    shots: this.shots,
    arcs: this.arcs,
    luck: this.luck,
    comboAt: this.comboAt,
    removedRocks: [...this.removedRocks],
    rockRemovals: this.rockRemovals,
    eventSequence: this.eventSequence,
    visualSequence: this.visualSequence || 0,
    visualEvents: this.visualEvents || []
  });
  return result;
};
function routeAhead(r, e, t) {
  let n = r.indexOf(e);
  if (n < 0) return null;
  for (let i = 1; i < r.length; i++) {
    let s = r[(n + i) % r.length];
    if (t(s)) return s === e ? null : s;
  }
  return null;
}
