// Every creature built in code, by the name models.js knows it by.
import * as small from "./creatures-small.js";
import * as large from "./creatures-large.js";
import * as boss from "./creatures-boss.js";
const named = (m, list) => Object.fromEntries(list.map(n => [n, m[n]]));
export const CREATURES = { ...small, ...named(large, ["golem", "necromancer", "deathknight"]), ...boss };
