// Every creature built in code, by the name models.js knows it by.
import * as small from "./creatures-small.js";
import { goblin } from "./goblin.js";
import { shaman } from "./shaman.js";
import { orc } from "./orc.js";
import * as large from "./creatures-large.js";
const named = (m, list) => Object.fromEntries(list.map(n => [n, m[n]]));
import * as boss from "./creatures-boss.js";
export const CREATURES = { ...small, goblin, orc, shaman, ...named(large, ["troll", "golem", "necromancer", "deathknight"]), ...boss };
