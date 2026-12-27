const assert = require("node:assert/strict");
const {Field, obstacles} = require("./combat-balance.cjs");
const {Bot, BOT_LEVELS} = require("../src/rules/bot.js");
const {UNITS} = require("../src/rules/config.js");
const {Rounds} = require("../src/rules/rounds.js");
const {createPeers} = require("./host-authority.cjs");

// Headless bot matches on rocky maps, the way the host runs them: a minute
// of setup with the clock held at 0, then think() beside each field's step.
// The old bot stopped at the first rock in its plan and never built again.
function match(levels, seed, end = 60) {
  const rocks = obstacles(1000 + seed);
  const fields = levels.map((_, i) => new Field(i + 1, {obstacles: rocks}));
  const bots = fields.map((field, i) => new Bot(field, {level: levels[i], seed: 11 + i * 7 + seed * 31}));
  const sent = fields.map(() => 0), launches = [];
  fields.forEach((field, i) => field.launch = (...wave) => launches.push([i, ...wave]));
  const queue = i => key => fields[i].queueUnit(key) && (sent[i] += UNITS[key].cost, true);
  const rivals = i => fields.filter((field, j) => j !== i && !field.dead);
  let cpu = 0;
  for (let t = -60; t < 0; t += .25) bots.forEach((bot, i) => bot.prepare(queue(i), rivals(i)));
  const setupTowers = fields.map(field => field.towers.size);
  const rounds = new Rounds({chained: true});
  let T = 0;
  for (; fields.every(field => field.round <= end) && fields.filter(field => !field.dead).length > 1; T += .25) fields.forEach((field, i) => {
    if (field.dead) return;
    field.advance(T);
    if (field.dead) return;
    const started = performance.now();
    bots[i].think(queue(i), rivals(i));
    cpu += performance.now() - started;
  }), rounds.step(T, fields.filter(field => !field.dead)) && launches.splice(0).forEach(([from, units, trained]) =>
    fields.forEach((other, j) => j !== from && !other.dead && other.receiveWave(units, from + 1, undefined, trained)));
  return {fields, bots, sent, setupTowers, T, cpu};
}

for (const seed of [1, 2, 3]) {
  const {fields, sent, setupTowers, T} = match(["easy", "hard"], seed);
  for (const [i, field] of fields.entries()) {
    assert(setupTowers[i] >= 8, `seed ${seed}: the ${["easy", "hard"][i]} bot walls its maze during setup`);
    assert([...field.towers.values()].some(tower => tower.lvl > 0), `seed ${seed}: the bot upgrades`);
    assert(sent[i] > 500, `seed ${seed}: the bot sends`);
  }
  assert(T > 180, `seed ${seed}: Easy still holds the first three minutes`);
}
{
  const wins = Array.from({length: 20}, (_, i) => i + 1).filter(seed => match(["easy", "hard"], seed).fields[0].dead).length;
  assert(wins >= 17, `Hard nearly always beats Easy: ${wins} of 20`);
}
{
  const wins = Array.from({length: 40}, (_, i) => i + 1).filter(seed => match(["normal", "hard"], seed).fields[0].dead).length;
  assert(wins >= 24, `Hard mostly beats Normal: ${wins} of 40`);
}
{
  // An even game opens with few losses, trains on the way, and ends.
  const {fields, cpu, T} = match(["normal", "normal"], 1, 5);
  assert(fields.every(field => field.lives >= 12), "Few losses in the first four waves of an even game");
  // Lessons share the build gold with towers and research, so they come one at a time: first
  // for the favourites, then a spell for the shamans.
  const trained = match(["normal", "normal"], 1, 12).fields.map(field => field.trained);
  assert(trained.every(lessons => Object.keys(lessons).some(key => /^(goblin|orc|troll)\./.test(key))), "Both train their units");
  assert(trained.some(({spell}) => spell), "A spell follows");
  assert.equal(match(["normal", "normal"], 1).fields.filter(field => field.dead).length, 1, "Upgraded waves outgrow the towers within sixty rounds");
  assert(cpu < T * 4, `Bots stay cheap on the host: ${cpu.toFixed(0)} ms over ${T} s of two bots`);
}

// A checkpoint carries the bot over to a new host; one from before levels
// (greed and base) restores as Normal.
{
  const field = new Field(1, {obstacles: obstacles(1001)});
  const bot = new Bot(field, {level: "hard", seed: 5});
  bot.sentRound = 42, bot.skip = [3, 4];
  const copy = new Bot(field);
  copy.restore(JSON.parse(JSON.stringify(bot.state())));
  assert.deepEqual(copy.state(), bot.state());
  const old = new Bot(field);
  old.restore({greed: .3, base: .3, seed: 9, nextThink: 4, lastLives: 20, lastTick: 2});
  assert.equal(old.level, "normal");
  assert.equal(old.seed, 9);
  assert.equal(old.share, new Bot(field).share);
}

// The host sets each bot's level in the lobby; a guest cannot.
{
  const room = createPeers([1, 2], 1);
  const host = room.hostMatch(), guest = room.peers.get(2).match;
  const botSeat = host.seats.find(seat => seat.bot).seat;
  assert.equal(host.seats.find(seat => seat.bot).level, "normal");
  host.cycleBot(botSeat);
  room.drain();
  assert.equal(guest.seats.find(seat => seat.bot).level, "hard");
  guest.cycleBot(botSeat);
  room.drain();
  assert.equal(host.seats.find(seat => seat.bot).level, "hard");
  host.cycleBot(botSeat);
  room.drain();
  assert.equal(guest.seats.find(seat => seat.bot).level, BOT_LEVELS[0]);
  room.start();
  assert.equal(host.botFields.get(botSeat).bot.level, "easy");
}
console.log("bots ok");
