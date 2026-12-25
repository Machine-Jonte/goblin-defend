// Tries numbers without touching the rules: TUNE='{"goblin.hp":60,"watch.dmg":[10,40,100,440,1150],
// "siege.cost*":[1,.9,.9,.9,.9]}' npm run balance. A name with * multiplies; "training.goblin.count" is what its lessons cost.
const { UNITS, TOWERS } = require("../src/rules/config.js");
require("../src/rules/catalog.js");
const { TRAINING } = require("../src/rules/training.js");
for (const [name, value] of Object.entries(JSON.parse(process.env.TUNE || "{}"))) {
  if (name.startsWith("training.")) { const [, unit, what] = name.split("."); TRAINING[unit][what].costs = value; continue; }
  const [key, stat, times] = name.match(/^(\w+)\.(\w+)(\*?)$/).slice(1);
  const rows = UNITS[key] ? [UNITS[key]] : TOWERS[key].lv, values = [].concat(value);
  rows.forEach((row, i) => {
    const next = values[i] ?? values.at(-1);
    row[stat] = times ? Number((row[stat] * next).toPrecision(3)) : next;
  });
}
