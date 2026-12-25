// The game's numbers: the board, starting lives, gold and income, and every
// tower and creature with its levels. Rules, bots and the HUD all read these,
// so balance changes happen here, and for towers in towers.js, and nowhere else.
import { TOWERS, TOWER_KEYS } from "./towers.js";
export { TOWERS, TOWER_KEYS };
export const START = {
  c: 5,
  r: 0
};
export const GOAL = {
  c: 5,
  r: 14
};
export const TICK = 1 / 30;
export const START_LIVES = 20;
export const START_GOLD = 200;
export const SETUP_GOLD = 50;
export const START_INCOME = 10;
export const INCOME_PERIOD = 10;
const WAVE_BASE_TIME = 20;
const WAVE_STEP_TIME = 20;
export const SEND_SPACING = .45;
export const SELL_REFUND = .7;
export const sellValue = tower => tower.type === "mine" ? 0 : Math.floor(tower.spent * (TOWERS[tower.type].refund ?? SELL_REFUND));
export const UNITS = {
  ghoul: {
    name: "Ghoul",
    model: "ghoul",
    cost: 10,
    inc: 1,
    hp: 110,
    speed: 1.75,
    armor: 0,
    lives: 1,
    n: 1,
    at: 15,
    tint: null,
    scale: 1
  },
  slime: {
    name: "Slimes",
    model: "slime",
    cost: 25,
    inc: 2,
    hp: 60,
    speed: 2.1,
    armor: 0,
    lives: 1,
    n: 4,
    at: 35,
    tint: null,
    scale: 1
  },
  runner: {
    name: "Runner",
    model: "ghoul",
    cost: 20,
    inc: 2,
    hp: 140,
    speed: 3,
    armor: 0,
    lives: 1,
    n: 1,
    at: 50,
    tint: 16765773,
    scale: .8
  },
  orc: {
    name: "Orc",
    model: "orc",
    cost: 45,
    inc: 4,
    hp: 520,
    speed: 1.4,
    armor: 4,
    lives: 2,
    n: 1,
    at: 85,
    tint: null,
    scale: 1
  },
  skeleton: {
    name: "Skeleton",
    model: "skeleton",
    cost: 70,
    inc: 6,
    hp: 600,
    speed: 1.8,
    armor: 9,
    lives: 2,
    n: 1,
    at: 130,
    tint: null,
    scale: 1
  },
  brute: {
    name: "Ghoul Lord",
    model: "ghoul",
    cost: 160,
    inc: 13,
    hp: 3400,
    speed: 1.12,
    armor: 5,
    lives: 5,
    n: 1,
    at: 200,
    tint: 13649992,
    scale: 1.7
  }
};
export const UNIT_KEYS = Object.keys(UNITS);
export const unitHpScale = r => 1 + r / 160;
export function waveSpec(r) {
  let e = r % 10 === 0 ? "boss" : r % 4 === 0 ? "fast" : r % 3 === 0 ? "armored" : "plain",
    t = Math.round(45 * Math.pow(1.18, r - 1)),
    n = {
      model: "ghoul",
      tint: 10134927,
      scale: .85,
      speed: 1.6,
      armor: 0,
      lives: 1,
      hp: t,
      count: 5 + Math.floor(r / 3),
      bounty: 1 + Math.floor(r / 5)
    };
  switch (e) {
    case "boss":
      return {
        ...n,
        kind: e,
        model: "orc",
        tint: 6970061,
        scale: 1.4,
        hp: t * 9,
        count: 1 + Math.floor(r / 10),
        speed: 1.05,
        lives: 5,
        armor: 3,
        bounty: 10 + r
      };
    case "fast":
      return {
        ...n,
        kind: e,
        model: "slime",
        tint: 10084474,
        scale: .9,
        hp: Math.round(t * .6),
        speed: 2.4
      };
    case "armored":
      return {
        ...n,
        kind: e,
        model: "skeleton",
        tint: 12105928,
        scale: .9,
        hp: Math.round(t * 1.1),
        armor: 2 + Math.floor(r / 4),
        speed: 1.3
      };
    default:
      return {
        ...n,
        kind: e
      };
  }
}
const waveTime = r => WAVE_BASE_TIME + (r - 1) * WAVE_STEP_TIME;
export const BOUNTY_SHARE = .3;
