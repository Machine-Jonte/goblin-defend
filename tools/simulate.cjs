// Whole matches without a screen, on the game's own rules, spread over the machine's cores.
const os = require("node:os");
const { Worker, isMainThread, parentPort } = require("node:worker_threads");
const { Field } = require("../src/rules/field.js");
const { matchObstacles, matchCheckpoints } = require("../src/rules/catalog.js");
const { Rounds } = require("../src/rules/rounds.js");
const { soloWave } = require("../src/rules/waves.js");
const { Bot } = require("../src/rules/bot.js");
require("./tune.cjs");
const { Strategist } = require("./strategies.cjs");
const { strength } = require("./defence.cjs");

const STEP = .25;
const LIMIT = 90 * 60;
const map = seed => {
  const obstacles = matchObstacles(seed, .1);
  return { obstacles, checkpoints: matchCheckpoints(seed, obstacles) };
};
const player = (field, plan, seed) => typeof plan === "string" ? new Bot(field, { level: plan, seed }) : new Strategist(field, plan, seed);

// Two players, or one plan against the solo waves when there is no second. Lives after
// each round, the round of the first leak, and who lost.
// With `rounds` nobody can lose, and it lasts that long.
function play({ seed, plans, rounds }) {
  const solo = plans.length === 1, launches = [], board = map(seed);
  const fields = plans.map((_, i) => new Field(i + 1, { ...board, launch: (units, trained) => launches.push([i, units, trained]) }));
  if (rounds) for (const field of fields) field.lives = 1e6;
  const players = fields.map((field, i) => player(field, plans[i], seed * 7 + i * 5 + 1));
  const rivals = fields.map(field => fields.filter(other => other !== field));
  const send = fields.map(field => key => !solo && field.queueUnit(key));
  for (let t = -60; t < 0; t += STEP) fields.forEach((field, i) => (field.study(t), players[i].prepare(send[i], t, rivals[i])));
  const lives = [], leak = fields.map(() => null);
  const loop = new Rounds({chained: !solo});
  let T = 0, round = 1;
  while (T < LIMIT && !(fields[0].round > rounds) && !fields.some(field => field.dead)) {
    T += STEP;
    for (const field of fields) field.advance(T);
    fields.forEach((field, i) => {
      if (field.leaked && leak[i] === null) leak[i] = field.round;
      players[i].think(send[i], rivals[i]);
    });
    if (!loop.step(T, fields.filter(field => !field.dead))) continue;
    // Nobody fights in the first round.
    if (fields[0].round > 2) lives.push(fields.map(field => field.lives));
    if (solo) { const wave = soloWave(round++); fields[0].receiveWave(wave.units, 0, undefined, wave.trained); }
    else for (const [i, units, trained] of launches.splice(0)) fields[1 - i].receiveWave(units, i + 1, undefined, trained);
  }
  const dead = fields.map(field => field.dead);
  return {
    T, lives, leak, end: fields.map(field => field.lives), rounds: fields[0].round, ended: dead.includes(true),
    winner: solo ? null : dead[0] === dead[1] ? null : dead[0] ? 1 : 0,
    // Where the build gold went.
    spent: fields.map(field => {
      const sums = {};
      for (const tower of field.towers.values()) sums[tower.type] = (sums[tower.type] || 0) + tower.spent;
      return sums;
    }),
    trained: fields.map(field => field.trained)
  };
}

let pool = null;
function run(jobs) {
  if (!pool) pool = Array.from({ length: Math.max(1, Math.floor(os.availableParallelism() * .6)) }, () => new Worker(__filename));
  return new Promise((resolve, reject) => {
    const results = Array(jobs.length);
    let next = 0, done = 0;
    if (!jobs.length) resolve(results);
    for (const worker of pool) {
      const feed = () => { if (next < jobs.length) worker.postMessage([next, jobs[next++]]); };
      worker.removeAllListeners("message"), worker.removeAllListeners("error");
      worker.on("error", reject);
      worker.on("message", ([i, result]) => {
        results[i] = result;
        if (++done === jobs.length) resolve(results); else feed();
      });
      feed();
    }
  });
}
const stop = () => { for (const worker of pool || []) worker.terminate(); pool = null; };
if (!isMainThread) parentPort.on("message", ([i, job]) => parentPort.postMessage([i, job.towers ? strength(job) : play(job)]));
module.exports = { play, run, stop };
