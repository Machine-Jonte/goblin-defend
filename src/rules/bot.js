// The computer opponent, and the autopilot behind a player who has left. It
// plays a Field through the same build and send calls a person's input makes.
//
// It runs on the host's main thread beside every field's simulation, so each
// decision is bounded: a few path checks (a BFS over 165 cells each) and a
// pass over the towers, at most once per think (0.6-2 s apart by level). The
// old bot walked a fixed list of cells and stopped at the first one it could
// not build - an obstacle rock, mostly - so on rocky maps it never built or
// upgraded again; this one skips what it cannot use and keeps choosing.
import { START, UNIT_KEYS, UNITS, TOWERS, sellValue } from "./config.js";
import { cellIndex } from "./path.js";
import { comboOf } from "./towers.js";

export const BOT_LEVELS = ["easy", "normal", "hard"];
export const BOT_LEVEL_NAMES = {easy: "Easy", normal: "Normal", hard: "Hard"};
// share: of each income tick, how much is saved for sends (the rest defends).
// save: how many ticks of that saving one send may cost, so a bot sends a
// few big creatures instead of a stream of Ghouls. slip: the chance a
// decision is a random affordable one rather than the best.
const LEVELS = {
  easy: {think: 2, share: 0.4, save: 1, actions: 1, slip: 0.35, barricades: false, swaps: 0.5,
    roster: ["archer", "mage", "siege", "poison"]},
  normal: {think: 1, share: 0.6, save: 2, actions: 1, slip: 0.08, barricades: true, swaps: 0.8,
    roster: ["archer", "mage", "siege", "poison", "cannon", "chain", "sniper", "flame", "curse", "drum"]},
  hard: {think: 0.6, share: 0.75, save: 3, actions: 2, slip: 0, barricades: true, swaps: 1,
    roster: ["archer", "mage", "siege", "poison", "cannon", "chain", "sniper", "flame", "curse", "drum", "totem", "quake", "executioner", "prism"]}
};
export const botLevel = level => LEVELS[level] ? level : "normal";

// The maze: walls across the board with the gap at alternating ends, so the
// creatures zig-zag the full width between rows. Rocks in a wall already wall
// it; the cell that would close a wall off is refused and skipped, which
// leaves the gap wherever the rocks put it.
const WALL_ROWS = [2, 5, 8, 11, 13];
const WALLS = (() => {
  const cells = [];
  WALL_ROWS.forEach((row, n) => {
    const gap = n % 2 === 0 ? 10 : 0, step = gap === 0 ? 1 : -1;
    for (let c = START.c; c >= 0 && c < 11; c += step) if (c !== gap) cells.push(cellIndex(c, row));
    for (let c = START.c - step; c >= 0 && c < 11; c -= step) if (c !== gap) cells.push(cellIndex(c, row));
  });
  return cells;
})();

export const Bot = class {
  constructor(field, {level = "normal", seed = 1} = {}) {
    this.f = field;
    this.level = botLevel(level);
    this.seed = seed;
    this.nextThink = 0;
    this.lastLives = field.lives;
    this.lastTick = -1;
    this.bank = 0;
    this.share = LEVELS[this.level].share;
    this.leakAt = -1e9;
    this.skip = [];
  }
  // What a checkpoint keeps, so a new host carries the same bot on.
  state() {
    const {level, seed, nextThink, lastLives, lastTick, bank, share, leakAt, skip} = this;
    return {level, seed, nextThink, lastLives, lastTick, bank, share, leakAt, skip: [...skip]};
  }
  // A checkpoint from an older version carries greed and base instead; the
  // fields it lacks keep their defaults.
  restore(saved) {
    for (const key of ["seed", "nextThink", "lastLives", "lastTick", "bank", "share", "leakAt"]) if (typeof saved[key] === "number") this[key] = saved[key];
    if (saved.level) this.level = botLevel(saved.level);
    if (Array.isArray(saved.skip)) this.skip = saved.skip.filter(Number.isInteger);
    if (typeof saved.share !== "number") this.share = LEVELS[this.level].share;
  }
  rand() {
    return this.seed = this.seed * 16807 % 2147483647, this.seed / 2147483647;
  }
  think(send) {
    const f = this.f, L = LEVELS[this.level];
    if (f.dead || f.T < this.nextThink) return;
    this.nextThink = f.T + L.think * (0.8 + this.rand() * 0.4);
    if (f.lives < this.lastLives) {
      // Losing lives: defend with the savings and send less for a while.
      this.leakAt = f.T;
      this.bank *= 0.4;
      this.share = Math.max(0.1, this.share * 0.7);
    } else if (f.T - this.leakAt > 30) this.share += (L.share - this.share) * 0.05;
    this.lastLives = f.lives;
    if (f.ticks !== this.lastTick) {
      if (this.lastTick >= 0) this.bank += f.income * this.share * (f.ticks - this.lastTick);
      this.lastTick = f.ticks;
    }
    this.bank = Math.min(this.bank, f.gold);
    const cap = Math.max(UNITS.ghoul.cost, f.income * this.share * L.save);
    let pick = null;
    for (const key of UNIT_KEYS) {
      const why = f.whyNotSend(key);
      if ((!why || why === "not enough gold") && UNITS[key].cost <= cap && (!pick || UNITS[key].cost > UNITS[pick].cost)) pick = key;
    }
    for (let n = 0; pick && n < 12 && this.bank >= UNITS[pick].cost && f.gold >= UNITS[pick].cost && send(pick); n++) this.bank -= UNITS[pick].cost;
    this.defend();
  }
  // Also called on every host frame of the setup countdown, so it returns at
  // once when nothing it could act on has changed.
  defend() {
    const f = this.f, L = LEVELS[this.level];
    if (f.dead) return;
    const second = Math.floor(f.T);
    if (f.gold === this.seenGold && f.tv === this.seenTv && second === this.seenT) return;
    const setup = f.T === 0;
    for (let n = 0; n < (setup ? 8 : L.actions); n++) if (!this.act(setup)) break;
    this.seenGold = f.gold, this.seenTv = f.tv, this.seenT = second;
  }
  spendable() {
    const f = this.f;
    return f.T - this.leakAt < 20 ? f.gold : Math.max(0, f.gold - this.bank);
  }
  act(setup) {
    const f = this.f, L = LEVELS[this.level], gold = this.spendable();
    const wall = this.buildWall(gold);
    if (wall !== null) return wall;
    if (setup) return false;
    const routeCells = this.routeCells();
    const options = this.options(routeCells);
    if (!options.length) {
      // Nothing left worth buying: what defence does not need, send.
      this.bank = Math.min(f.gold, this.bank + gold * 0.5);
      return false;
    }
    let choice = options[0];
    const affordable = options.filter(o => o.cost <= gold);
    if (affordable.length && L.slip && this.rand() < L.slip) choice = affordable[Math.floor(this.rand() * affordable.length)];
    else if (choice.cost > gold) {
      // Save up for the best option unless a nearly as good one is in reach.
      const near = affordable.find(o => o.worth >= choice.worth * 0.6);
      if (!near) return false;
      choice = near;
    }
    return choice.run();
  }
  // Next wall cell; null when the maze is complete, false when it is waiting
  // for gold or for a creep to move.
  buildWall(gold) {
    const f = this.f, L = LEVELS[this.level];
    let tries = 0;
    for (const cell of WALLS) {
      if (f.blocked[cell] || this.skip.includes(cell)) continue;
      const c = cell % 11, r = (cell - c) / 11;
      const why = f.whyNot(c, r, null);
      if (why === "a creep is there") { if (++tries >= 6) return false; continue; }
      if (why) { this.skip.push(cell); continue; }
      if (gold >= TOWERS.watch.lv[0].cost) return !!f.build(c, r, "watch");
      // A barricade is half a watchtower's price and walls as well; a tower
      // can replace it later.
      if (L.barricades && gold >= TOWERS.barricade.lv[0].cost) return !!f.build(c, r, "barricade");
      return false;
    }
    return null;
  }
  routeCells() {
    const f = this.f;
    if (this.routeTv !== f.tv) this.routeTv = f.tv, this.route = f.route();
    return this.route;
  }
  // Everything worth spending on, best value per gold first.
  options(route) {
    const f = this.f, L = LEVELS[this.level], out = [];
    const towers = [...f.towers.values()];
    const counts = {};
    for (const t of towers) counts[t.type] = (counts[t.type] || 0) + 1;
    for (const t of towers) {
      const cost = f.upgradeCost(t);
      if (cost === null || t.type === "mine") continue;
      const gain = this.worth(t.type, t.lvl + 1, t.c, t.r, route, towers) - this.worth(t.type, t.lvl, t.c, t.r, route, towers);
      if (gain > 0) out.push({cost, worth: gain / cost, run: () => f.upgrade(t.c, t.r)});
    }
    // Swap a barricade or plain watchtower in the walls for a tower: the same cell,
    // so the maze does not change. A few of the best placed ones per think.
    const watches = towers.filter(t => (t.type === "watch" || t.type === "barricade") && t.lvl === 0)
      .map(t => ({t, cover: this.cover(t.c, t.r, 3, route)})).sort((a, b) => b.cover - a.cover).slice(0, 4);
    for (const {t} of watches) for (const type of L.roster) {
      const cost = TOWERS[type].lv[0].cost - sellValue(t);
      const gain = (this.worth(type, 0, t.c, t.r, route, towers) * Math.pow(0.85, counts[type] || 0) - this.worth(t.type, 0, t.c, t.r, route, towers)) * L.swaps;
      if (gain > 0) out.push({cost, worth: gain / cost, run: () => {
        if (f.gold < TOWERS[type].lv[0].cost - sellValue(t)) return false;
        f.sell(t.c, t.r);
        return !!f.build(t.c, t.r, type) || !!f.build(t.c, t.r, "watch");
      }});
    }
    out.sort((a, b) => b.worth - a.worth);
    // A rock remover to put a tower where a rock walls a busy stretch, ahead
    // of most of the ranked list when due.
    const calm = f.T - this.leakAt > 60;
    if (calm && L.barricades && f.rockRemoval && f.rockRemovals < 5 && f.T > 120) {
      let best = null, bestCover = 7;
      for (const cell of WALLS) {
        if (!f.obstacles[cell]) continue;
        const cover = this.cover(cell % 11, Math.floor(cell / 11), 3.4, route);
        if (cover > bestCover) best = cell, bestCover = cover;
      }
      if (best !== null) {
        const c = best % 11, r = Math.floor(best / 11);
        out.splice(Math.min(out.length, 2), 0, {cost: 50 + TOWERS.archer.lv[0].cost, worth: out[0]?.worth || 1, run: () => {
          if (f.gold < 50 + TOWERS.archer.lv[0].cost || !f.build(c, r, "rockRemover")) return false;
          return !!f.build(c, r, "archer") || !!f.build(c, r, "watch");
        }});
      }
    }
    return out;
  }
  // Path cells within reach of a cell: how long the creatures are under fire.
  cover(c, r, range, route) {
    let n = 0;
    const r2 = range * range;
    for (const [x, y] of route) if ((x - c) * (x - c) + (y - r) * (y - r) <= r2) n++;
    return n;
  }
  // A rough damage-over-the-path figure for a tower of a type and level on a
  // cell: what ranks upgrades and swaps against each other, not the truth.
  worth(type, lvl, c, r, route, towers) {
    const spec = TOWERS[type].lv[lvl];
    if (!spec) return 0;
    const cover = this.cover(c, r, spec.range, route);
    let dps = spec.cd ? spec.dmg / spec.cd : 0;
    if (spec.splash) dps *= 1 + spec.splash * 0.5;
    if (spec.jump) dps *= 1 + spec.jump / (1 - spec.jump) * 0.5;
    if (spec.pierce) dps *= 2;
    if (spec.bonus) dps *= 1 + (spec.bonus - 1) * 0.3;
    if (spec.rampCap) dps *= 1 + (spec.rampCap - 1) * 0.5;
    if (type === "quake") dps *= 2;
    // Poison goes round from one creature to the next while it lasts.
    dps += (spec.poisonDps || 0) * Math.max(1, (spec.poisonT || 0) / (spec.cd || 1)) + (spec.burnDps || 0);
    // A partner in reach of the same stretch makes a combination likely.
    const combo = comboOf[type];
    if (combo && towers.some(t => t.type === combo.from && Math.hypot(t.c - c, t.r - r) <= 4)) dps *= 1 + ((combo.damage || 1.3) - 1) * 0.6;
    let help = (spec.slow || 0) * 0.6 + (spec.poisonSlow || 0) * 0.35;
    if (spec.vulnerability) help += spec.vulnerability * 0.5;
    if (spec.stunT) help += spec.stunT / spec.cd;
    help += spec.attackSpeed || 0;
    help += spec.damageBoost || 0;
    if (help) {
      // Slows, curses, stuns and auras are worth what they add to the towers
      // around them.
      let near = 0;
      for (const t of towers) {
        if (t.c === c && t.r === r || Math.hypot(t.c - c, t.r - r) > spec.range) continue;
        const s = TOWERS[t.type].lv[t.lvl];
        if (s.cd) near += s.dmg / s.cd;
      }
      dps += near * help * 0.5;
    }
    return dps * cover;
  }
};
