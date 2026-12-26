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
// A match runs in rounds (rounds.js). Everything queued walks out together, which pays
// everyone for the next wave, and that one sets out once every board is clear. With several
// players that is WAVE_PAUSE later, so that a last pick still reaches the host, but never
// within ROUND_SECONDS of the wave before; alone, always ROUND_SECONDS later. Round 1 is the
// building time before the clock reaches 0:00.
export const SETUP_SECONDS = 60;
export const ROUND_SECONDS = 30;
export const WAVE_PAUSE = 2;
// What a round pays into the two purses. Build gold is kept, and pays for towers, research
// and training; send gold pays for units alone, and only change is kept of it.
const allowance = (first, growth) => round => {
  const gold = first * growth ** (round - 1);
  return gold < 200 ? Math.round(gold / 5) * 5 : gold < 2000 ? Math.round(gold / 10) * 10 : Math.round(gold / 100) * 100;
};
const laterBuild = allowance(70, 1.1);
export const buildAllowance = round => round <= 1 ? 400 : laterBuild(round);
// Every unit costs a multiple of SEND_STEP and so does what a round pays, so it can always
// be spent to the last coin. Up to SEND_KEPT, the price of the dearest unit, waits for the
// next round; keeping more would make saving up for one huge wave the best plan.
export const SEND_STEP = 40;
export const SEND_KEPT = 80;
// One unit more every round.
export const sendAllowance = round => 120 + SEND_STEP * (round - 1);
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
// Creatures come tougher every round, for everyone alike: health and armour. From LATE_ROUND
// on they grow faster still, so that an even match does not drag on.
export const ROUND_GROWTH = 1.18;
export const LATE_ROUND = 8;
export const LATE_GROWTH = 1.2;
export const unitGrowth = round => ROUND_GROWTH ** Math.max(0, round - 1) * LATE_GROWTH ** Math.max(0, round - LATE_ROUND);
