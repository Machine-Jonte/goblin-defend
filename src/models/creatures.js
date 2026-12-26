// Every creature built in code, by the name models.js knows it by.
import { goblin } from "./goblin.js";
import { orc } from "./orc.js";
import { troll } from "./troll.js";
import { shaman } from "./shaman.js";
import * as small from "./creatures-small.js";
import { golem, necromancer, deathknight } from "./creatures-large.js";
import * as boss from "./creatures-boss.js";
export const CREATURES = { goblin, orc, troll, shaman, ...small, golem, necromancer, deathknight, ...boss };
