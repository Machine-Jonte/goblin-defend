const assert = require("node:assert/strict");
const { play } = require("../tools/simulate.cjs");
const { MIXES } = require("../tools/plans.cjs");

// Every match ends by itself, however well both sides build, and not in a moment. The
// strategies and the full tables are in tools/ (npm run balance).
const minutes = [];
for (const [n, mix] of MIXES.entries()) {
  const result = play({ seed: 21 + n * 7, plans: [mix, MIXES[(n + 1) % MIXES.length]] });
  assert(result.ended, `${mix.name} never ends`);
  // A weak set of towers against the strongest may fall early, but not in the first rounds.
  assert(result.T > 2.5 * 60, `${mix.name} ends after ${result.T} s`);
  minutes.push(result.T / 60);
}
// Alone against the waves too, for the best builders there are.
for (const mix of MIXES.slice(0, 3)) {
  const { ended, rounds } = play({ seed: 5, plans: [mix] });
  assert(ended && rounds >= 8, `${mix.name} alone: round ${rounds}`);
}
// The same towers in a tight maze beat those round an open path.
let wins = 0;
for (let n = 0; n < 9; n++) {
  const plans = [{ ...MIXES[n % MIXES.length], maze: "tight" }, { ...MIXES[n % MIXES.length], maze: "open" }];
  wins += play({ seed: 40 + n * 7, plans: n % 2 ? plans.reverse() : plans }).winner === n % 2;
}
assert(wins >= 6, `A tight maze beats an open one: ${wins} of 9`);
console.log(`PASS: matches end (${minutes.map(m => m.toFixed(0)).join(", ")} min), solo games too, and a tight maze won ${wins} of 9.`);
