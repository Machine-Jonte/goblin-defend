// The computer opponent, and the autopilot behind a player who has left. It
// plays a Field through the same build and send calls a person's input makes.
//
// It runs on the host's main thread beside every field's simulation, so each
// decision is bounded: a few path checks (a BFS over 165 cells each) and a
// pass over the towers, at most once per think (0.6-2 s apart by level). The
// old bot walked a fixed list of cells and stopped at the first one it could
// not build - an obstacle rock, mostly - so on rocky maps it never built or
// upgraded again; this one skips what it cannot use and keeps choosing.
import { START, UNITS, TOWERS, WAVE_LIMIT, sellValue, buildAllowance, sendAllowance } from "./config.js";
import { cellIndex } from "./path.js";
import { WAIT_STEP, WAVE_WAIT, marchTime, waveWait } from "./orders.js";
import { goodMarks, spellsOf } from "./marks.js";
import { goblinWait, throwPlaces } from "./throws.js";
import { RESEARCH, RESEARCH_KEYS, towerUnlocked } from "./research.js";
import { SPELL_KEYS, TRAINING_KEYS, packSize, trainingCost } from "./training.js";
import { comboOf } from "./towers.js";

export const BOT_LEVELS = ["easy", "normal", "hard"];
export const BOT_LEVEL_NAMES = {easy: "Easy", normal: "Normal", hard: "Hard"};
// sends: how much of a round's send gold it gets round to using. scouts: whether it answers rivals' towers. answers: how
// far it suits its towers to the units sent at it, 0-1. slip: the
// chance a decision is a random affordable one rather than the best. studies and
// trains: the most of all its build gold so far that goes into research and into the
// Training Ground. spread: how much less each
// further tower of a kind is worth to it. jobs: how often it gives its orcs something to do.
// traps: how many of each trap it lays, from round trapsFrom on. sly: whether it moves them
// about, and sends a goblin ahead into a rival's snare. throws: how often a troll of its
// throws goblins. nets: how many nets it lays once trolls throw here. marks: how often it
// picks where its shamans cast, and spells how many they learn for it. breakers: how many
// Spell Breakers it lays where spells were cast here.
const LEVELS = {
  easy: {think: 2, sends: 0.6, trains: 0.05, answers: 0, scouts: false, actions: 1, slip: 0.35, barricades: false, swaps: 0.5, studies: 0.35, spread: 0.85, jobs: .3, traps: 0, sly: false, throws: .15, nets: 0, marks: .2, spells: 1, breakers: 0,
    roster: ["archer", "mage", "siege", "poison"]},
  normal: {think: 1, sends: 0.9, trains: 0.2, answers: 0.5, scouts: false, actions: 1, slip: 0.08, barricades: true, swaps: 0.8, studies: 0.35, spread: 0.85, jobs: .7, traps: 1, trapsFrom: 4, sly: false, throws: .4, nets: 1, marks: .6, spells: 2, breakers: 1,
    roster: ["archer", "mage", "siege", "poison", "cannon", "chain", "sniper", "flame", "curse", "drum"]},
  hard: {think: 0.6, sends: 1, trains: 0.25, answers: 1, scouts: true, actions: 2, slip: 0, barricades: true, swaps: 1, studies: 0.2, spread: 0.85, jobs: 1, traps: 2, trapsFrom: 3, sly: true, throws: .7, nets: 2, marks: .9, spells: 3, breakers: 2,
    roster: ["archer", "mage", "siege", "poison", "cannon", "chain", "sniper", "flame", "curse", "drum", "totem", "quake", "executioner", "prism"]}
};
// What to research, in order; a bot settles on one of these for the match and
// takes the rest of its roster after it.
const PLANS = [
  ["mage", "siege", "level3", "cannon", "poison", "level4", "sniper", "drum", "level5"],
  ["poison", "level3", "siege", "sniper", "flame", "level4", "drum", "mage", "level5"],
  ["mage", "level3", "chain", "siege", "drum", "level4", "poison", "totem", "level5"]
];
export const botLevel = level => LEVELS[level] ? level : "normal";

// What a bot likes to send, and the spell its shamans learn first. One per match.
const SEND_STYLES = [
  {weights: {goblin: 3, orc: 1, troll: .5}, spell: "shield"},
  {weights: {goblin: 1, orc: 3, troll: .5}, spell: "heal"},
  {weights: {goblin: 1, orc: 1, troll: 2}, spell: "ward"},
  {weights: {goblin: 1, orc: 1, troll: 1}, spell: "haste"}
];
// How well towers that hit an area, and those that hit one at a time, do against a unit.
const ANSWERS = {
  area: {goblin: 1.5, orc: .4, troll: 1, shaman: 1},
  single: {goblin: .7, orc: 1.5, troll: 1.1, shaman: 1}
};
const hitsArea = (type, level) => level.splash || level.pierce || type === "quake";
// What rivals put their gold into: shares of splash, single-target and slowing towers.
function scout(rivals) {
  const spent = {splash: 0, single: 0, slows: 0};
  let all = 0;
  for (const field of rivals) for (const tower of field.towers.values()) {
    const level = TOWERS[tower.type].lv[tower.lvl];
    if (!level.dmg) continue;
    all += tower.spent;
    spent[hitsArea(tower.type, level) ? "splash" : "single"] += tower.spent;
    if (level.slow || level.poisonSlow) spent.slows += tower.spent;
  }
  for (const kind in spent) spent[kind] /= all || 1;
  return spent;
}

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
    this.sentRound = 0;
    this.facedRound = 1;
    this.leakAt = -1e9;
    this.skip = [];
    this.plan = seed % PLANS.length;
    this.style = Math.floor(this.seed / 3) % SEND_STYLES.length;
    // Build gold it has put into research and into training.
    this.studied = 0;
    this.drilled = 0;
    // The round it last saw to its traps, and those it last met each kind at a rival's.
    this.trapRound = 0;
    this.met = {snare: -1, mud: -1, net: -1, throw: -1, breaker: -1, cast: -1};
    // Where spells were cast here lately, and where rivals broke its own: [[c, r], ...].
    this.casts = [], this.breakers = [];
    // What has been sent at it, by gold; the last rounds count most.
    this.faced = {goblin: 0, orc: 0, troll: 0, shaman: 0};
  }
  // How it plays. The balance runs (tools/balance.cjs) put other plans in their place.
  get skill() { return LEVELS[this.level]; }
  get studies() { return PLANS[this.plan]; }
  get liking() { return SEND_STYLES[this.style]; }
  get walls() { return WALLS; }
  // What a checkpoint keeps, so a new host carries the same bot on.
  state() {
    const {level, seed, nextThink, lastLives, sentRound, facedRound, leakAt, skip, plan, studied, style, drilled, faced, trapRound, met, casts, breakers} = this;
    return {level, seed, nextThink, lastLives, sentRound, facedRound, leakAt, skip: [...skip], plan, studied, style, drilled, faced: {...faced}, trapRound, met: {...met}, casts: casts.map(cell => [...cell]), breakers: breakers.map(cell => [...cell])};
  }
  restore(saved) {
    for (const key of ["seed", "nextThink", "lastLives", "sentRound", "facedRound", "leakAt", "studied", "drilled", "trapRound"]) if (typeof saved[key] === "number") this[key] = saved[key];
    if (saved.level) this.level = botLevel(saved.level);
    if (PLANS[saved.plan]) this.plan = saved.plan;
    if (SEND_STYLES[saved.style]) this.style = saved.style;
    for (const unit in this.faced) if (saved.faced?.[unit] > 0) this.faced[unit] = saved.faced[unit];
    for (const type in this.met) if (typeof saved.met?.[type] === "number") this.met[type] = saved.met[type];
    for (const key of ["casts", "breakers"]) if (Array.isArray(saved[key])) this[key] = saved[key].map(cell => [...cell]);
    if (Array.isArray(saved.skip)) this.skip = saved.skip.filter(Number.isInteger);
  }
  rand() {
    return this.seed = this.seed * 16807 % 2147483647, this.seed / 2147483647;
  }
  think(send, rivals) {
    const f = this.f, L = this.skill;
    if (f.dead || f.T < this.nextThink) return;
    this.nextThink = f.T + L.think * (0.8 + this.rand() * 0.4);
    if (f.lives < this.lastLives) this.leakAt = f.T;
    this.lastLives = f.lives;
    if (L.jobs) this.watch(rivals);
    if (f.round !== this.facedRound) this.facedRound = f.round, this.look();
    this.fillWave(send, rivals);
    this.defend();
  }
  // The building time before the first round ends.
  prepare(send, now, rivals) {
    this.fillWave(send, rivals);
    this.defend(now);
  }
  // Whether its wave for this round is queued.
  get ready() { return this.sentRound === this.f.round; }
  // Once a round, as soon as it is paid: queue a wave out of the send gold, with a
  // shaman in the middle when there is one. `rivals` are the arenas the wave goes to;
  // only a bot that scouts looks at them.
  fillWave(send, rivals = []) {
    const f = this.f, L = this.skill;
    if (f.dead || this.ready) return;
    this.sentRound = f.round;
    // It thinks of a new wave every round instead of changing the last one.
    f.clearWave();
    const style = this.liking, seen = L.scouts ? scout(rivals) : null;
    const weights = seen ? {
      goblin: style.weights.goblin * Math.max(.2, 1.4 + 2 * (seen.single - seen.splash) - 2 * seen.slows),
      orc: style.weights.orc * Math.max(.2, 1 + 2 * (seen.splash - seen.single)),
      troll: style.weights.troll
    } : style.weights;
    this.lessons = {weights, spell: seen && seen.slows > .2 ? "ward" : style.spell};
    const wave = [];
    // What a weaker bot leaves out it does not catch up on with what was kept.
    let gold = L.sends < 1 ? Math.min(f.sendGold, sendAllowance(f.round) * L.sends) : f.sendGold;
    const shaman = f.trained.spell && gold >= UNITS.shaman.cost * 3;
    let room = WAVE_LIMIT;
    if (shaman) gold -= UNITS.shaman.cost, room--;
    const pack = key => packSize(key, f.trained), dearest = Math.max(...Object.keys(weights).map(key => UNITS[key].cost / pack(key)));
    for (;;) {
      let options = Object.keys(weights).filter(key => UNITS[key].cost <= gold && pack(key) <= room);
      if (!options.length) break;
      // A wave holds only so many: a big pack must leave room to spend what is left.
      const roomy = options.filter(key => gold - UNITS[key].cost <= (room - pack(key)) * dearest);
      if (roomy.length) options = roomy;
      let roll = this.rand() * options.reduce((sum, key) => sum + weights[key], 0);
      const pick = options.find(key => (roll -= weights[key]) <= 0) || options[0];
      wave.push(pick), gold -= UNITS[pick].cost, room -= pack(pick);
    }
    // The slow ones first, so that the quick ones catch up with them among the towers.
    wave.sort((a, b) => UNITS[a].speed - UNITS[b].speed);
    if (shaman) wave.splice(Math.ceil(wave.length / 2), 0, "shaman");
    const goblin = L.sly && this.lately("snare") ? wave.indexOf("goblin") : -1;
    if (goblin > 0) wave.unshift(...wave.splice(goblin, 1));
    for (const key of wave) send(key);
    if (this.rand() < L.jobs) this.command();
    if (shaman) this.markSpells(rivals);
    if (this.rand() < L.throws * (this.lately("net") ? .5 : 1)) this.aimThrow(rivals);
  }
  // Picks where its shamans cast on one rival's board, clear of the Spell Breakers it met.
  markSpells(rivals) {
    const f = this.f, L = this.skill, alive = rivals.filter(field => !field.dead), known = spellsOf(f.trained), first = this.lessons.spell;
    if (!alive.length || this.rand() >= L.marks) return void f.markSpells([]);
    known.sort((a, b) => (b === first) - (a === first));
    f.markSpells(goodMarks(alive[Math.floor(this.rand() * alive.length)], known, {rand: () => this.rand(), avoid: L.sly ? this.breakers : []}));
  }
  // Has a troll throw goblins over one rival's towers, from one of the better places: which
  // is up to chance, or a net would soon be there. The goblins go last and set out late
  // enough for it, as a wait holds back all that comes behind it.
  aimThrow(rivals) {
    const f = this.f, alive = rivals.filter(field => !field.dead), first = unit => f.outbox.findIndex(([key]) => key === unit);
    if (!alive.length || first("troll") < 0 || first("goblin") < 0) return;
    const free = WAVE_WAIT - waveWait(f.outbox);
    const place = this.pickThrow(throwPlaces(alive[Math.floor(this.rand() * alive.length)]).filter(place => goblinWait(place) <= Math.min(free, 12)));
    if (!place) return;
    f.arrangeWave({at: first("troll"), unit: "troll", to: 0, job: "throw", spot: place.at});
    const goblins = f.outbox.findLastIndex(([key]) => key === "goblin");
    const ahead = f.outbox.reduce((sum, entry, i) => sum + (i && i !== goblins ? marchTime(entry) : 0), 0);
    const wait = Math.max(0, Math.ceil((goblinWait(place) - ahead) / WAIT_STEP) * WAIT_STEP);
    f.arrangeWave({at: goblins, unit: "goblin", to: f.outbox.length - 1, wait});
  }
  pickThrow(places) {
    const most = Math.max(...places.map(({gain}) => gain)), good = places.filter(({gain}) => gain >= most * .6);
    return good[Math.floor(this.rand() * good.length)];
  }
  // Rivals' traps are secret until they have acted; it remembers those that did, and when a
  // troll last stood here to throw.
  watch(rivals = []) {
    for (const field of rivals) for (const tower of field.towers.values()) if (tower.seen) this.met[tower.type] = this.f.round;
    const f = this.f, broken = rivals.flatMap(field => [...field.towers.values()].filter(tower => tower.type === "breaker" && tower.seen).map(({c, r}) => [c, r]));
    if (broken.length) this.breakers = broken;
    if (f.creeps.some(creep => creep.place)) this.met.throw = f.round;
    // A cast is in the log for longer than it takes to think again; one counted twice does no harm.
    const casts = f.eventLog.filter(([, time, kind]) => kind === "cast" && time > f.T - this.skill.think * 1.2).map(([, , , {x, y}]) => [Math.floor(x), Math.floor(y)]);
    if (!casts.length) return;
    if (this.met.cast !== f.round) this.casts = [];
    this.met.cast = f.round, this.casts.push(...casts);
  }
  lately(what, rounds = 1) { return this.met[what] >= this.f.round - rounds; }
  // Gives its orcs their jobs: one looks after the shaman, or else a troll, and one brings
  // a plank when a rival had mud.
  command() {
    const f = this.f, sent = unit => f.outbox.some(([key]) => key === unit);
    const jobs = [sent("shaman") ? "shaman" : sent("troll") && "troll", this.lately("mud") && "plank"].filter(Boolean);
    for (const job of jobs) f.arrangeWave({at: f.outbox.findIndex(([unit, , orders]) => unit === "orc" && !orders?.job), unit: "orc", job});
  }
  // Takes in the wave that has just set out against it.
  look() {
    for (const unit in this.faced) this.faced[unit] *= .7;
    for (const {spec} of this.f.queue) if (spec.unit in this.faced) this.faced[spec.unit] += UNITS[spec.unit].cost / UNITS[spec.unit].n;
  }
  // How much more or less a tower is worth against what comes.
  answer(type, level) {
    const all = Object.values(this.faced).reduce((sum, gold) => sum + gold, 0), fit = ANSWERS[hitsArea(type, level) ? "area" : "single"];
    if (!all || !level.dmg) return 1;
    return 1 + this.skill.answers * (Object.keys(fit).reduce((sum, unit) => sum + fit[unit] * this.faced[unit], 0) / all - 1);
  }
  // All the build gold the rounds so far have paid it.
  get earned() {
    let earned = 0;
    for (let round = 1; round <= this.f.round; round++) earned += buildAllowance(round);
    return earned;
  }
  // Trains its units within its share of the build gold: the spell first, then whatever is
  // cheapest for its favourites, every seventh time for the shamans. Returns true while
  // saving up for a lesson.
  drill() {
    const f = this.f, {weights, spell} = this.lessons || this.liking;
    if (!f.building("training") || f.T - this.leakAt < 45) return false;
    for (;;) {
      const taught = Object.values(f.trained).reduce((sum, level) => sum + (+level || 0), 0);
      const heaviest = Math.max(...Object.values(weights)), favourites = Object.keys(weights).filter(key => weights[key] === heaviest);
      const cheapest = units => TRAINING_KEYS.filter(key => units.includes(key.split(".")[0]) && trainingCost(f.trained, key) !== null)
        .sort((a, b) => trainingCost(f.trained, a) - trainingCost(f.trained, b))[0];
      // The more spells its shamans know, the more they can do with their circles.
      const known = spellsOf(f.trained), another = taught >= known.length * 5 && known.length < this.skill.spells && SPELL_KEYS.find(key => !known.includes(key));
      const wish = !f.trained.spell || spell === "ward" && f.trained.spell !== spell ? `spell.${spell}` : another ? `spell.${another}` :
        taught % 7 === 6 && cheapest(["shaman"]) || cheapest(favourites);
      if (!wish) return false;
      const cost = trainingCost(f.trained, wish);
      if (this.drilled + cost > (this.earned - buildAllowance(1)) * this.skill.trains) return false;
      if (!f.train(wish)) return f.gold < cost;
      this.drilled += cost;
    }
  }
  // Also called on every host frame of the setup countdown, so it returns at
  // once when nothing it could act on has changed.
  defend(now = this.f.T) {
    const f = this.f, L = this.skill;
    if (f.dead) return;
    const second = Math.floor(f.T);
    if (f.gold === this.seenGold && f.tv === this.seenTv && second === this.seenT) return;
    const setup = f.T === 0;
    if (f.round > 1 && f.building("hub") && !f.building("training")) this.buildLarge("training");
    if (!setup) this.layTraps();
    if (this.learn(now) || this.drill()) return;
    for (let n = 0; n < (setup ? 8 : L.actions); n++) if (!this.act(setup)) break;
    this.seenGold = f.gold, this.seenTv = f.tv, this.seenT = second;
  }
  // Starts the next piece of research, or returns true while saving up for it.
  learn(now) {
    const f = this.f;
    if (f.researching) return false;
    const next = this.nextResearch();
    if (!next) return false;
    // While creatures get through, towers come first.
    if (f.T - this.leakAt < 45) return false;
    if (!f.building("hub")) return this.buildLarge("hub") && false;
    const { cost } = RESEARCH[next];
    if (this.studied + cost > this.earned * this.skill.studies) return false;
    if (f.gold < cost) return true;
    if (f.research(next, now)) this.studied += cost;
    return false;
  }
  // A large building goes half into a wall, by a side of the board and away from the wall's
  // gap: the lane beside it is two wide, so the maze keeps its length.
  buildLarge(type) {
    const f = this.f;
    if (f.gold < TOWERS[type].lv[0].cost) return false;
    for (const side of [0, 1, 2]) for (const n of [2, 1, 3, 0]) {
      const wall = WALL_ROWS[n], c = n % 2 ? 9 - side : side;
      // `lane` is what stays free of the lane it narrows; a rock there would shut it.
      for (const [r, lane] of [[wall, wall + 2], [wall - 1, wall - 2]]) {
        if ([c - 1, c, c + 1, c + 2].some(x => x >= 0 && x < 11 && f.obstacles[cellIndex(x, lane)])) continue;
        if (f.build(c, r, type)) return true;
      }
    }
    // No such place on this map: anywhere it fits.
    for (let r = 12; r > 1; r--) for (const c of [0, 9]) if (f.build(c, r, type)) return true;
    return false;
  }
  nextResearch() {
    const { researched } = this.f, { roster } = this.skill;
    return [...this.studies, ...RESEARCH_KEYS].find(key => !researched.has(key) &&
      (RESEARCH[key].level || roster.includes(key)) && (!RESEARCH[key].needs || researched.has(RESEARCH[key].needs)));
  }
  act(setup) {
    const f = this.f, L = this.skill, gold = f.gold;
    const wall = this.buildWall(gold);
    if (wall !== null) return wall;
    if (setup) return false;
    const routeCells = this.routeCells();
    const options = this.options(routeCells);
    if (!options.length) return false;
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
  // Once a round, when the maze stands: traps on the stretches with the most towers around.
  // Which of the best places it takes is up to chance, or rivals would soon know them all.
  layTraps() {
    const f = this.f, L = this.skill;
    if (!L.traps || f.round < L.trapsFrom || this.trapRound === f.round) return;
    if (this.walls.some(cell => !f.blocked[cell] && !this.skip.includes(cell))) return;
    this.trapRound = f.round;
    const laid = type => [...f.towers.values()].filter(tower => tower.type === type), guns = [...f.towers.values()].filter(tower => TOWERS[tower.type].lv[tower.lvl].cd);
    if (L.sly && this.rand() < .3) for (const type of ["snare", "mud", "net", "breaker"]) for (const trap of laid(type)) f.sell(trap.c, trap.r);
    const fire = ([c, r]) => guns.reduce((sum, {type, lvl, c: x, r: y}) => {
      const {dmg, cd, range} = TOWERS[type].lv[lvl];
      return sum + (Math.hypot(x - c, y - r) <= range ? dmg / cd : 0);
    }, 0);
    const places = this.routeCells().filter(([c, r]) => !f.whyNot(c, r, "snare") || !f.whyNot(c, r, "mud")).map(cell => ({cell, fire: fire(cell)})).sort((a, b) => b.fire - a.fire).slice(0, 10);
    for (const type of ["snare", "mud"]) while (places.length && laid(type).length < L.traps) {
      const [{cell}] = places.splice(Math.floor(this.rand() * places.length), 1);
      if (!f.build(...cell, type)) break;
    }
    if (this.lately("cast", 3)) this.layBreakers(laid);
    // Once trolls have thrown here: nets where it would have its own throw from, or the goblins land.
    if (!this.lately("throw", 3)) return;
    const spots = throwPlaces(f).flatMap(({at, to, gain}) => [{at, gain}, {at: to, gain}]).filter(({at}) => !f.whyNot(...at, "net"));
    while (spots.length && laid("net").length < L.nets) if (!f.build(...this.pickThrow(spots).at, "net")) break;
  }
  // Once shamans have cast here: Spell Breakers where most of it was, each for casts out of the
  // reach of the other.
  layBreakers(laid) {
    const f = this.f, {range} = TOWERS.breaker.lv[0], within = ([c, r]) => ([x, y]) => Math.hypot(c - x, r - y) <= range;
    while (laid("breaker").length < this.skill.breakers) {
      const open = this.casts.filter(cast => !laid("breaker").some(({c, r}) => within([c, r])(cast)));
      const [best] = this.routeCells().filter(([c, r]) => !f.whyNot(c, r, "breaker")).map(cell => ({cell, casts: open.filter(within(cell)).length})).sort((a, b) => b.casts - a.casts);
      if (!best?.casts || !f.build(...best.cell, "breaker")) return;
    }
  }
  // Next wall cell; null when the maze is complete, false when it is waiting
  // for gold or for a creep to move.
  buildWall(gold) {
    const f = this.f, L = this.skill;
    let tries = 0;
    for (const cell of this.walls) {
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
    const f = this.f, L = this.skill, out = [];
    const towers = [...f.towers.values()];
    const counts = {};
    for (const t of towers) counts[t.type] = (counts[t.type] || 0) + 1;
    for (const t of towers) {
      const cost = f.upgradeCost(t);
      if (cost === null || t.type === "mine" || f.upgradeNeeds(t)) continue;
      const gain = this.worth(t.type, t.lvl + 1, t.c, t.r, route, towers) - this.worth(t.type, t.lvl, t.c, t.r, route, towers);
      if (gain > 0) out.push({cost, worth: gain / cost, run: () => f.upgrade(t.c, t.r)});
    }
    // Swap a barricade or plain watchtower in the walls for a tower: the same cell,
    // so the maze does not change. A few of the best placed ones per think.
    const watches = towers.filter(t => (t.type === "watch" || t.type === "barricade") && t.lvl === 0)
      .map(t => ({t, cover: this.cover(t.c, t.r, 3, route)})).sort((a, b) => b.cover - a.cover).slice(0, 4);
    for (const {t} of watches) for (const type of L.roster) {
      if (!towerUnlocked(f.researched, type)) continue;
      const cost = TOWERS[type].lv[0].cost - sellValue(t);
      const gain = (this.worth(type, 0, t.c, t.r, route, towers) * Math.pow(this.skill.spread, counts[type] || 0) - this.worth(t.type, 0, t.c, t.r, route, towers)) * L.swaps;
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
      for (const cell of this.walls) {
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
    return dps * cover * this.answer(type, spec);
  }
};
