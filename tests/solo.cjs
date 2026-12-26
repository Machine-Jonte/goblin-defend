const assert = require("node:assert/strict");

// The solo game: waves made from a player's own gold, one seat, and rounds
// survived as the score.
const {soloWave, waveCounts} = require("../src/rules/waves.js");
const {UNITS, WAVE_LIMIT, SETUP_SECONDS, buildAllowance, sendAllowance} = require("../src/rules/config.js");
const {TRAINING_KEYS, trainingCost} = require("../src/rules/training.js");
const {Bot} = require("../src/rules/bot.js");
const {Match} = require("../src/net/match.js");
const {soloRoom} = require("../src/net/rooms.js");

// What it costs to train from one state to a later one.
function lessons(before, after) {
  let cost = 0;
  const state = {...before};
  for (const key of TRAINING_KEYS) for (;;) {
    const [unit, what] = key.split("."), spell = unit === "spell";
    if (spell ? state.spell === after.spell || after.spell !== what : (state[key] || 0) >= (after[key] || 0)) break;
    cost += trainingCost(state, key);
    if (spell) state.spell = what, state[key] = 1; else state[key] = (state[key] || 0) + 1;
  }
  assert.deepEqual(state, after);
  return cost;
}
{
  let trained = {}, taught = 0, paid = 0;
  const seen = new Set();
  for (let round = 1; round <= 60; round++) {
    const wave = soloWave(round), counts = waveCounts(wave);
    const spent = wave.units.reduce((sum, [unit, count]) => sum + UNITS[unit].cost * count, 0);
    assert(spent <= sendAllowance(round), `Round ${round} spends what a player gets`);
    taught += lessons(trained, wave.trained), paid += buildAllowance(round);
    assert(taught <= paid * .3, `Training stays within its share of the build gold (round ${round})`);
    if ([...counts.values()].reduce((sum, n) => sum + n) < WAVE_LIMIT - 4) assert(spent > sendAllowance(round) - UNITS.goblin.cost, `and all of it (round ${round})`);
    assert([...counts.values()].reduce((sum, n) => sum + n) <= WAVE_LIMIT);
    assert(!counts.has("shaman") || wave.trained.spell, "A shaman knows a spell");
    if (round > 1) assert.notDeepEqual([...counts.keys()], [...waveCounts(soloWave(round - 1)).keys()], "The next wave asks for something else");
    for (const unit of counts.keys()) seen.add(unit);
    trained = wave.trained;
  }
  assert.equal(seen.size, 4, "Every unit comes");
}

let clock = 1000;
performance.now = () => clock * 1000;
function play(level) {
  const match = new Match(soloRoom("Grub"), {on() {}}, undefined, {solo: true});
  match.start();
  assert.equal(match.phase, "count");
  assert.equal(match.seats.length, 1);
  const field = match.field, arrived = [];
  const receive = field.receiveWave.bind(field);
  field.receiveWave = (units, ...rest) => (arrived.push([field.round, units]), receive(units, ...rest));
  const bot = level && new Bot(field, {level, seed: 5});
  // Nothing moves while the page is hidden.
  clock += 10, match.tick();
  assert(Math.abs(match.T - (10 - SETUP_SECONDS)) < .01);
  match.pause(true), clock += 500, match.tick(), match.pause(false), match.tick();
  assert(Math.abs(match.T - (10 - SETUP_SECONDS)) < .01, "Setup waits");
  let paused = false;
  for (let i = 0; i < 40000 && match.phase !== "end"; i++) {
    clock += .1, match.tick();
    if (match.T > 40 && !paused) {
      const T = match.T;
      paused = true;
      match.pause(true), clock += 500, match.tick(), match.pause(false), match.tick();
      assert(Math.abs(match.T - T) < .01, "So does the game");
    }
    if (bot) match.T < 0 ? bot.prepare(() => false, match.T, []) : bot.think(() => false, []);
  }
  assert.equal(match.phase, "end", "It ends");
  assert.equal(match.winner, null, "Nobody wins alone");
  assert.equal(match.roundsSurvived, field.round - 1);
  arrived.forEach(([round, units], i) => {
    assert.equal(round, i + 2);
    assert.deepEqual(units, soloWave(i + 1).units);
  });
  assert(arrived.length >= match.roundsSurvived - 1, "A wave every round");
  const survived = match.roundsSurvived;
  match.backToLobby(), match.start();
  assert.deepEqual([match.phase, match.roundsSurvived], ["count", 0], "Again starts over");
  return survived;
}
const idle = play(null), easy = play("easy"), hard = play("hard");
assert(idle < easy && idle < hard, `Building lasts longer than not: ${[idle, easy, hard]}`);
console.log(`PASS: solo waves and game; survived: idle ${idle}, easy bot ${easy}, hard bot ${hard}.`);
