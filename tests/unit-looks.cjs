// Training shows on the unit: its model, and its picture in the menus, differ
// from level to level and from spell to spell. Only how many goblins come does not.
const assert = require("node:assert/strict");
require("../src/rules/catalog.js");
const { lookOf, SPELL_KEYS, SEND_KEYS, TRAINING } = require("../src/rules/training.js");
const { CREATURES } = require("../src/models/creatures.js");
const { loaded } = require("../src/models/models.js");
const { drawUnit } = require("../src/render/unit-portrait.js");

for (const key of SEND_KEYS) loaded.set(`gd2-${key}`, { ...CREATURES[key](), spec: { walk: "Walk", size: 1.3 } });
const picture = (key, trained) => Buffer.from(drawUnit(key, lookOf(key, trained), 64)).toString("base64");
const differ = (pictures, message) => assert.equal(new Set(pictures).size, pictures.length, message);

for (const key of SEND_KEYS) {
  const spell = key === "shaman" ? { spell: "ward" } : {}, bare = picture(key, spell);
  assert(Buffer.from(bare, "base64").some(byte => byte), `${key} has a picture`);
  for (const [what, { costs }] of Object.entries(TRAINING[key])) {
    const pictures = [bare, picture(key, { ...spell, [`${key}.${what}`]: costs.length })];
    if (`${key}.${what}` === "goblin.count") assert.equal(...pictures, "goblin.count adds nothing to the goblin");
    else differ(pictures, `${key}.${what} shows`);
  }
}
differ([{}, ...SPELL_KEYS.map(spell => ({ spell }))].map(trained => picture("shaman", trained)));
console.log("PASS: every subject but the goblin's count, and every spell, shows on the unit.");
