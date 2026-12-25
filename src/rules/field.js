// One player's arena: towers, creatures, gold, lives, sends and combat. It is
// pure (no three.js, no DOM, no clock of its own), so the host runs every
// arena, clients replay snapshots of it, and tests/ drive it directly.
import { START_LIVES, START_GOLD, SETUP_GOLD, START_INCOME, TOWERS, START, GOAL, sellValue, UNITS, unitHpScale, BOUNTY_SHARE, SEND_SPACING, TICK, INCOME_PERIOD } from "./config.js";
import { distanceField, cellIndex, FAR, mazeAStar, ENTRY_POINT, EXIT_POINT } from "./path.js";
import { buildSpec, simulationCopy } from "./catalog.js";
// Events travel in every snapshot, ten times a second per arena, so they carry
// only what drawing and sound read, for only as long as either still uses it.
// Whole towers and shots kept for ~24 s once made up over 90% of each snapshot
// and filled the host's send budget by themselves.
const EVENT_FIELDS = {
  fire: ["type", "c", "r", "aim", "lvl"],
  hit: ["type", "lvl", "x", "y", "sx", "sy"],
  chain: ["from", "to"],
  kill: ["id", "unit", "model", "x", "y", "bounty"],
  leak: ["id", "unit", "model", "x", "y", "lives"],
  incoming: ["kind", "from", "n"]
};
// Combat effects are only worth sending while they can still be shown.
export const eventLifetime = kind => kind === "fire" || kind === "hit" || kind === "chain" ? .4 : 2;
export const hpPercent = (hp, maxHp) => Math.round(hp / maxHp * 1000) / 10;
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
    this.canSend = t.canSend || (() => true);
    this.id = e, this.lives = START_LIVES, this.gold = START_GOLD, this.income = START_INCOME, this.sent = 0, this.leaked = 0, this.kills = 0, this.dead = false, this.diedAt = null, this.T = 0, this.towers = new Map(), this.blocked = new Uint8Array(165), this.dist = distanceField(this.blocked), this.creeps = [], this.shots = [], this.queue = [], this.nextId = 1, this.ticks = 0, this.waves = 0, this.tv = 0, this.events = t.events || null;
    this.obstacles = new Uint8Array(165);
    this.initialObstacles = [...(t.obstacles || [])];
    // Cells every creature must reach, in this order, before the exit counts.
    this.checkpoints = [...(t.checkpoints || [])];
    this.rockRemoval = t.rockRemoval !== false;
    this.removedRocks = new Set();
    this.rockRemovals = 0;
    for (let cell of t.obstacles || []) this.obstacles[cell] = 1;
    this.blocked.set(this.obstacles);
    this.reroute();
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
    if (["fire", "hit", "chain", "kill", "leak", "income", "dead", "incoming"].includes(e)) {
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
    if (e === START.c && t === START.r || e === GOAL.c && t === GOAL.r) return "keep the gate clear";
    let i = cellIndex(e, t);
    if (this.checkpoints.includes(i)) return "keep the checkpoint clear";
    if (n === "rockRemover") {
      if (!this.rockRemoval) return "rocks stay in this game";
      if (this.rockRemovals >= 5) return "all five rock removers used";
      if (!this.obstacles[i]) return "build on an obstacle rock";
      if (this.gold < 50) return "not enough gold";
      return null;
    }
    if (this.obstacles[i]) return "a rock is there";
    if (this.canReplace(i, n)) return this.gold + sellValue(this.towers.get(i)) < buildSpec(n).lv[0].cost ? "not enough gold" : null;
    if (this.blocked[i]) return "already built";
    if (n && this.gold < buildSpec(n).lv[0].cost) return "not enough gold";
    for (let a of this.creeps) if (!a.dying && (Math.floor(a.x) === e && Math.floor(a.y) === t || a.tc === e && a.tr === t)) return "a creep is there";
    this.blocked[i] = 1;
    let s = distanceField(this.blocked);
    if (this.blocked[i] = 0, s[cellIndex(START.c, START.r)] >= FAR) return "that would block the path";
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
    if (this.canReplace(s, n)) this.gold += sellValue(this.towers.get(s));
    return this.gold -= i, this.income += TOWERS[n].lv[0].income || 0, this.towers.set(s, a), this.blocked[s] = 1, this.reroute(), this.tv++, this.emit("build", a), a;
  }
  upgradeCost(e) {
    let t = TOWERS[e.type].lv;
    return e.lvl + 1 < t.length ? t[e.lvl + 1].cost : null;
  }
  upgrade(e, t) {
    if (this.readOnly || !Number.isInteger(e) || !Number.isInteger(t) || e < 0 || e >= 11 || t < 0 || t >= 15) return false;
    let n = this.towers.get(cellIndex(e, t));
    if (!n || this.dead) return false;
    let i = this.upgradeCost(n);
    if (i === null || this.gold < i) return false;
    const oldIncome = TOWERS[n.type].lv[n.lvl].income || 0;
    this.gold -= i, n.spent += i, n.lvl++;
    this.income += (TOWERS[n.type].lv[n.lvl].income || 0) - oldIncome;
    this.tv++, this.emit("upgrade", n);
    return true;
  }
  sell(e, t) {
    if (this.readOnly || !Number.isInteger(e) || !Number.isInteger(t) || e < 0 || e >= 11 || t < 0 || t >= 15) return false;
    let n = cellIndex(e, t),
      i = this.towers.get(n);
    return !i || this.dead ? false : (this.gold += sellValue(i), this.income -= TOWERS[i.type].lv[i.lvl].income || 0, this.towers.delete(n), this.blocked[n] = 0, this.reroute(), this.tv++, this.emit("sell", i), true);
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
  whyNotSend(e) {
    if (!this.canSend()) return "build setup - sends unlock at 0:00";
    if (!Object.prototype.hasOwnProperty.call(UNITS, e)) return "unknown";
    let t = UNITS[e];
    return t ? this.dead ? "you are out" : this.gold < t.cost ? "not enough gold" : null : "unknown";
  }
  paySend(e) {
    if (this.readOnly || this.whyNotSend(e)) return false;
    let t = UNITS[e];
    return this.gold -= t.cost, this.income += t.inc, this.sent += t.n, true;
  }
  receive(e, t, n = this.T) {
    let i = UNITS[e];
    if (this.readOnly || !i || this.dead) return;
    let s = unitHpScale(n);
    for (let a = 0; a < i.n; a++) this.enqueue({
      unit: e,
      model: i.model,
      tint: i.tint,
      scale: i.scale,
      hp: Math.round(i.hp * s),
      speed: i.speed,
      armor: i.armor,
      lives: i.lives,
      bounty: Math.max(1, Math.round(i.cost * BOUNTY_SHARE / i.n)),
      from: t
    });
    this.emit("incoming", {
      kind: e,
      from: t,
      n: i.n
    });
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
      this.creeps.length = 0, this.shots.length = 0;
      return;
    }
    for (; t >= (this.ticks + 1) * INCOME_PERIOD;) this.ticks++, this.gold += this.income, this.emit("income", this.income);
    for (; this.queue.length && this.queue[0].at <= t;) this.spawn(this.queue.shift().spec);
    this.tickStatuses(e), this.moveCreeps(e), this.shoot(e), this.fly(e), this.creeps.some(n => n.gone) && (this.creeps = this.creeps.filter(n => !n.gone));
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
  moveCreeps(e) {
    for (let t of this.creeps) {
      if (t.gone) continue;
      if (t.dying) {
        t.dying += e, t.dying > 1.4 && (t.gone = true);
        continue;
      }
      const unstoppable = UNITS[t.unit]?.unstoppable;
      if (!unstoppable && this.T < (t.stunUntil || 0)) continue;
      let i = t.speed * (!unstoppable && this.T < t.slowUntil ? 1 - t.slow : 1) * e;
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
        a = t.r + 0.5,
        o = null,
        c = FAR;
      if (n.role === "Support" || n.role === "Economy" || n.role === "Wall") continue;
      const aura = this.aura(t);
      t.cd -= e * (1 + aura.speed);
      for (let h of this.creeps) {
        if (h.dying || h.gone || h.y < -0.2) continue;
        let u = h.x - s,
          d = h.y - a;
        u * u + d * d > i.range * i.range || h.left < c && (c = h.left, o = h);
      }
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
          kind: n.kind
        });
        this.emit("fire", t);
        this.emit("hit", {type: t.type, lvl: t.lvl, x: s, y: a, sx: s, sy: a});
        continue;
      }
      let l = n.kind === "rock" ? 6 : n.kind === "frost" ? 8 : 14;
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
        tx: o.x,
        ty: o.y,
        target: o.id,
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
  fly(e) {
    for (let t of this.shots) {
      if (t.done) continue;
      t.age += e;
      let n = this.creeps.find(c => c.id === t.target);
      n && !n.dying && !n.gone && (t.tx = n.x, t.ty = n.y);
      let i = t.tx - t.x,
        s = t.ty - t.y,
        a = Math.hypot(i, s),
        o = t.speed * e;
      if (a > o) {
        t.x += i / a * o, t.y += s / a * o;
        continue;
      }
      t.x = t.tx, t.y = t.ty, t.done = true;
      if (t.splash) {
        for (let c of this.creeps) {
          if (!c.dying && !c.gone && Math.hypot(c.x - t.x, c.y - t.y) <= t.splash) this.hurt(c, c.id === t.target ? t.dmg : t.dmg * 0.7, t);
        }
      } else if (n && !n.dying && !n.gone) {
        this.hurt(n, t.dmg, t);
        if (t.chainCount) {
          const visited = new Set([n.id]);
          let previous = n,
            damage = t.dmg;
          for (let hop = 1; hop < t.chainCount; hop++) {
            const next = this.creeps.filter(c => !c.dying && !c.gone && !visited.has(c.id) && Math.hypot(c.x - previous.x, c.y - previous.y) <= t.chainRange).sort((a, b) => Math.hypot(a.x - previous.x, a.y - previous.y) - Math.hypot(b.x - previous.x, b.y - previous.y))[0];
            if (!next) break;
            visited.add(next.id);
            damage *= t.attenuation;
            this.emit("chain", {
              from: {
                x: previous.x,
                y: previous.y
              },
              to: {
                x: next.x,
                y: next.y
              }
            });
            this.hurt(next, damage, t);
            previous = next;
          }
        }
      }
      this.emit("hit", t);
    }
    this.shots.some(t => t.done) && (this.shots = this.shots.filter(t => !t.done));
  }
  hurt(e, t, n) {
    if (e.dying || e.gone || UNITS[e.unit]?.unstoppable) return;
    if (n.bonus && e.hp <= e.maxHp * .3) t *= n.bonus;
    t *= this.T < (e.curseUntil || 0) ? 1 + (e.vulnerability || 0) : 1;
    let s = n.kind === "bolt" || n.kind === "frost" ? t : Math.max(t * 0.25, t - e.armor);
    for (const type of ["poison", "burn"]) if (n[type + "Dps"]) {
      e[type + "Dps"] = Math.max(this.T < (e[type + "Until"] || 0) ? e[type + "Dps"] || 0 : 0, n[type + "Dps"]);
      e[type + "Until"] = this.T + n[type + "T"];
    }
    if (n.vulnerability) {
      e.vulnerability = Math.max(this.T < (e.curseUntil || 0) ? e.vulnerability || 0 : 0, n.vulnerability);
      e.curseUntil = this.T + n.curseT;
    }
    if (n.stunT) e.stunUntil = Math.max(e.stunUntil || 0, this.T + n.stunT);
    e.hp -= s, n.slow && (e.slow = Math.max(this.T < e.slowUntil ? e.slow : 0, n.slow), e.slowUntil = this.T + n.slowT), e.hp <= 0 && (e.hp = 0, e.dying = 1e-6, this.gold += e.bounty, this.kills++, this.emit("kill", e));
  }
  aura(tower) {
    let speed = 0,
      damage = 0;
    for (const other of this.towers.values()) {
      const spec = TOWERS[other.type].lv[other.lvl];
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
      i: this.income,
      s: this.sent,
      k: this.kills,
      d: this.dead ? 1 : 0,
      tv: this.tv,
      w: this.waves
    };
    return e && (n.tw = [...this.towers.values()].map(i => [i.c, i.r, i.type, i.lvl, i.aim, i.fired, i.id, i.spent])), n.c = this.creeps.filter(i => !i.gone).map(i => [i.x, i.y, i.unit || (i.model === "skeleton" ? "wk" : "w" + i.model[0]), i.hp / i.maxHp * 100, i.dying ? 1 : 0, i.id, i.tc, i.tr, i.hp, i.maxHp]), t && (n.full = {
      gold: this.gold,
      setupGoldAwarded: !!this.setupGoldAwarded,
      ticks: this.ticks,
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
        bounty: x,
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
        bounty: x,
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
  awardSetupGold() {
    if (this.readOnly || this.setupGoldAwarded) return false;
    this.gold += SETUP_GOLD;
    this.setupGoldAwarded = true;
    return true;
  }
  restore(e) {
    if (this.readOnly || !e.full) return;
    let t = e.full;
    this.setupGoldAwarded = !!t.setupGoldAwarded;
    this.obstacles.fill(0);
    for (const cell of this.initialObstacles) this.obstacles[cell] = 1;
    this.removedRocks = new Set(e.rm || t.removedRocks || []);
    this.rockRemovals = e.rc ?? t.rockRemovals ?? this.removedRocks.size;
    for (const cell of this.removedRocks) this.obstacles[cell] = 0;
    this.T = e.T, this.lives = e.l, this.income = e.i, this.sent = e.s, this.kills = e.k, this.dead = !!e.d, this.gold = t.gold, this.ticks = t.ticks, this.waves = t.waves, this.nextId = t.nextId, this.leaked = t.leaked, this.towers.clear(), this.blocked.fill(0);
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
      }), this.blocked[i] = 1;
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
    this.queue = simulationCopy(t.queue), this.shots = simulationCopy(t.shots || []), this.diedAt = t.diedAt ?? null;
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
    this.income = s.i;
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
      for (const i of this.towers.keys()) this.blocked[i] = 1;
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
  if (action.op === "send") {
    const unit = UNITS[action.k];
    this.gold -= unit.cost;
    this.income += unit.inc;
    this.sent += unit.n;
    return true;
  }
  const i = cellIndex(action.c, action.r), tower = this.towers.get(i);
  if (action.op === "build" && action.k === "rockRemover") {
    if (!this.obstacles[i]) return false;
    this.gold -= buildSpec(action.k).lv[0].cost;
    this.rockRemovals++;
    if (this.initialObstacles.includes(i)) this.removedRocks.add(i);
    this.obstacles[i] = this.blocked[i] = 0;
  } else if (action.op === "build") {
    if (this.canReplace(i, action.k)) this.gold += sellValue(tower);
    else if (tower || this.blocked[i]) return false;
    const cost = buildSpec(action.k).lv[0].cost;
    this.gold -= cost;
    this.towers.set(i, {c: action.c, r: action.r, i, id: i, type: action.k, lvl: 0, aim: 0, fired: -9, spent: cost});
    this.blocked[i] = 1;
  } else if (action.op === "upgrade") {
    if (!tower || tower.type !== action.type || tower.lvl !== action.lvl) return false;
    const cost = this.upgradeCost(tower);
    if (cost === null) return false;
    this.gold -= cost;
    tower.spent += cost;
    tower.lvl++;
  } else if (action.op === "sell") {
    if (!tower || tower.type !== action.type) return false;
    this.gold += sellValue(tower);
    this.towers.delete(i);
    this.blocked[i] = 0;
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
    creep.unit || (creep.model === "skeleton" ? "wk" : "w" + creep.model[0]), creep.hp / creep.maxHp * 100, creep.dying ? 1 : 0, creep.id]);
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
    setupGoldAwarded: !!this.setupGoldAwarded,
    ticks: this.ticks,
    waves: this.waves,
    nextId: this.nextId,
    leaked: this.leaked,
    diedAt: this.diedAt,
    creeps: this.creeps,
    queue: this.queue,
    towers: [...this.towers.values()],
    shots: this.shots,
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
