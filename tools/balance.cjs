// Plays strategies against each other and prints how they do:
//   npm run balance [sends throws mazes mixes single spells training random bots solo] [games]
// Every pairing plays the same maps, each player starting from the same gold. Not part of npm test.
const { run, stop } = require("./simulate.cjs");
const { plan, MIXES, MONO, randomPlan } = require("./plans.cjs");
const { SPELL_KEYS } = require("../src/rules/training.js");

const args = process.argv.slice(2), games = Number(args.find(arg => +arg)) || 16;
const UNITS_SENT = { goblin: { goblin: 1 }, orc: { orc: 1 }, troll: { troll: 1 } };
const FOCUS = Object.values(UNITS_SENT);
const seedOf = n => 11 + n * 7;
const median = list => [...list].sort((a, b) => a - b)[list.length >> 1];
const mean = list => list.reduce((sum, x) => sum + x, 0) / list.length;
const lengths = [];
let unended = 0;

function row(name, cells) { console.log(name.padEnd(22) + cells.map(cell => String(cell).padStart(9)).join("")); }
const HEAD = ["wins", "lost", "1st leak", "fails in", "minutes"];
// What one side of its games came to: lives lost, and the rounds of the first leak and of the defeat.
function summary(sides) {
  const lost = sides.filter(side => !side.won), leaks = sides.map(side => side.leak).filter(Boolean);
  return [
    `${Math.round(100 * sides.filter(side => side.won).length / sides.length)}%`, mean(sides.map(side => side.lost)).toFixed(1),
    leaks.length ? median(leaks) : "-", lost.length ? median(lost.map(side => side.rounds)) : "-", (median(sides.map(side => side.T)) / 60).toFixed(1)
  ];
}
const sideOf = (result, i) => ({
  won: result.winner === i, lost: Math.min(20, 20 - Math.max(0, result.end[i])), leak: result.leak[i], rounds: result.rounds, T: result.T
});
// Plays `pairs` of [a, b], where make(name, game) is the plan, and changes sides every other game.
async function contest(title, names, pairs, make, matrix = true) {
  const jobs = [];
  for (const [a, b] of pairs) for (let n = 0; n < games; n++) {
    const plans = [make(a, n), make(b, n)];
    jobs.push({ seed: seedOf(n), plans: n % 2 ? plans.reverse() : plans, a, b, first: n % 2 });
  }
  const results = await run(jobs), sides = Object.fromEntries(names.map(name => [name, []])), met = {};
  results.forEach((result, k) => {
    const { a, b, first } = jobs[k];
    lengths.push(result.T), unended += !result.ended;
    sides[a].push(sideOf(result, first)), sides[b].push(sideOf(result, 1 - first));
    for (const [x, y, i] of [[a, b, first], [b, a, 1 - first]]) {
      const score = (met[x] ||= {})[y] ||= [0, 0];
      score[0] += result.winner === i, score[1]++;
    }
  });
  console.log(`\n${title}`);
  row("", [...HEAD, ...(matrix ? names.map(name => name.slice(0, 8)) : [])]);
  for (const name of names) row(name, [...summary(sides[name]), ...(matrix ? names.map(other => met[name]?.[other] ? Math.round(100 * met[name][other][0] / met[name][other][1]) : ".") : [])]);
}
const everyPair = names => names.flatMap((a, i) => names.slice(i + 1).map(b => [a, b]));
const byName = plans => Object.fromEntries(plans.map(each => [each.name, each]));

const PARTS = {
  async sends() {
    const all = { ...UNITS_SENT, "goblin+orc": { goblin: 1, orc: 1 }, "all three": { goblin: 1, orc: 1, troll: 1 } };
    await contest("Units sent", Object.keys(all), everyPair(Object.keys(all)), (name, n) => ({ ...MIXES[n % MIXES.length], sends: all[name] }));
  },
  // The same goblins and trolls, with and without the throw.
  async throws() {
    const all = { "they throw": 1, "they do not": 0 }, sends = { goblin: 1, troll: 1 };
    await contest("Trolls that throw goblins", Object.keys(all), everyPair(Object.keys(all)), (name, n) => ({ ...MIXES[n % MIXES.length], sends, skill: { throws: all[name] } }));
  },
  async mazes() {
    const all = ["tight", "wide", "open"];
    await contest("Mazes, on equal gold", all, everyPair(all), (maze, n) => ({ ...MIXES[n % MIXES.length], maze, sends: FOCUS[n % 3] }));
  },
  async mixes() {
    const all = byName(MIXES), names = Object.keys(all);
    await contest("Tower mixes", names, everyPair(names), (name, n) => ({ ...all[name], sends: FOCUS[n % 3] }));
  },
  async single() {
    const all = byName([...MONO, ...MIXES]), names = MONO.map(each => each.name);
    const pairs = names.flatMap(name => MIXES.map(mix => [name, mix.name]));
    await contest("One kind of tower against the mixes", Object.keys(all), pairs, (name, n) => ({ ...all[name], sends: FOCUS[n % 3] }), false);
  },
  async spells() {
    await contest("Shaman spells", SPELL_KEYS, everyPair(SPELL_KEYS), (spell, n) => ({ ...MIXES[n % MIXES.length], sends: FOCUS[n % 3], spell }));
  },
  async training() {
    const all = { "no training": 0, "a tenth": .1, "a fifth": .2, "three tenths": .3, "two fifths": .4 };
    await contest("Build gold put into training", Object.keys(all), everyPair(Object.keys(all)), (name, n) => ({ ...MIXES[n % MIXES.length], sends: FOCUS[n % 3], skill: { trains: all[name] } }));
  },
  // Plans drawn at random, to find a strong one nobody thought of.
  async random() {
    let seed = 77;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const all = byName(Array.from({ length: 40 }, (_, i) => randomPlan(random, `plan ${i + 1}`))), names = Object.keys(all);
    const pairs = names.flatMap((a, i) => [1, 3, 7, 12].map(step => [a, names[(i + step) % names.length]]));
    const print = console.log, lines = [];
    console.log = line => lines.push(line);
    await contest("Random plans", names, pairs, name => all[name], false);
    console.log = print;
    print(lines[0]), print(lines[1]);
    const about = name => `  ${Object.entries(all[name].towers).map(([key, share]) => key + share.toFixed(1)).join(" ")} | ${Object.entries(all[name].sends).map(([key, share]) => key + share.toFixed(1)).join(" ")} | trains ${all[name].skill.trains.toFixed(1)}`;
    const ranked = lines.slice(2).sort((a, b) => parseInt(b.slice(22)) - parseInt(a.slice(22)));
    for (const line of [...ranked.slice(0, 8), ...ranked.slice(-4)]) print(line + about(line.slice(0, 22).trim()));
  },
  async bots() {
    const all = ["easy", "normal", "hard", ...MIXES.slice(0, 3).map(mix => mix.name)], mixes = byName(MIXES);
    await contest("The game's bots", all, everyPair(all), (name, n) => mixes[name] ? { ...mixes[name], sends: FOCUS[n % 3] } : name);
  },
  async solo() {
    const mixes = byName(MIXES), all = ["easy", "normal", "hard", ...Object.keys(mixes), "open maze"];
    const plans = name => mixes[name] || (name === "open maze" ? { ...MIXES[0], maze: "open" } : name);
    const jobs = all.flatMap(name => Array.from({ length: games }, (_, n) => ({ seed: seedOf(n), plans: [plans(name)] })));
    const results = await run(jobs);
    console.log("\nSolo: the round that ends it");
    row("", ["earliest", "median", "furthest", "1st leak", "minutes"]);
    all.forEach((name, i) => {
      const mine = results.slice(i * games, (i + 1) * games), rounds = mine.map(result => result.rounds);
      unended += mine.filter(result => !result.ended).length;
      row(name, [Math.min(...rounds), median(rounds), Math.max(...rounds), median(mine.map(result => result.leak[0])), (median(mine.map(result => result.T)) / 60).toFixed(1)]);
    });
  }
};
(async () => {
  const wanted = args.filter(arg => PARTS[arg]);
  for (const part of wanted.length ? wanted : Object.keys(PARTS)) await PARTS[part]();
  lengths.sort((a, b) => a - b);
  const at = share => (lengths[Math.min(lengths.length - 1, Math.floor(share * lengths.length))] / 60).toFixed(1);
  if (lengths.length) console.log(`\n${lengths.length} matches: ${at(0)} to ${at(1)} minutes, half of them between ${at(.25)} and ${at(.75)}, median ${at(.5)}`);
  console.log(`${unended} did not end`);
  stop();
})();
