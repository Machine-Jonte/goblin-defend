// The game's numbers: the board, starting lives, the rounds and what they pay, and every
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
// A match runs in rounds (rounds.js). Players build and queue units until the sending
// phase is over, then everything queued walks out together and the next round pays.
// Its sending phase starts once every board is clear. Round 1 is the building time
// before the clock reaches 0:00.
export const SETUP_SECONDS = 60;
export const ROUND_SECONDS = 30;
// What a round pays into the two purses. Build gold is kept; send gold not used by
// the end of its round is lost.
const allowance = (first, growth) => round => {
  const gold = first * growth ** (round - 1);
  return gold < 200 ? Math.round(gold / 5) * 5 : gold < 2000 ? Math.round(gold / 10) * 10 : Math.round(gold / 100) * 100;
};
const laterBuild = allowance(60, 1.1);
export const buildAllowance = round => round <= 1 ? 240 : laterBuild(round);
export const sendAllowance = round => 70 + 20 * (round - 1);
// The first round whose send gold covers a price.
export const roundThatPays = cost => Math.max(1, Math.ceil((cost - 70) / 20) + 1);
// The most creatures one player can have in a wave, and how long a wave may
// take to come through the gate.
export const WAVE_LIMIT = 40;
export const WAVE_SPREAD = 22;
// How far, in tiles, a creature of a wave walks before the next one comes out.
export const WAVE_GAP = 1.4;
export const SEND_SPACING = .45;
export const SELL_REFUND = .7;
export const sellValue = tower => tower.type === "mine" ? 0 : Math.floor(tower.spent * (TOWERS[tower.type].refund ?? SELL_REFUND));
// Filled in by catalog.js.
export const UNITS = {};
export const UNIT_KEYS = [];
// Creatures come tougher every round, for everyone alike: health and armour.
export const ROUND_GROWTH = 1.15;
export const unitGrowth = round => ROUND_GROWTH ** Math.max(0, round - 1);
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
      count: 5 + Math.floor(r / 3)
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
        armor: 3
      };
    case "fast":
      return {
        ...n,
        kind: e,
        model: "ghoul",
        tint: 10084474,
        scale: .7,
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
