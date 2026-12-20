// The computer opponent, and the autopilot behind a player who has left. It
// plays a Field through the same build and send calls a person's input makes.
import { START, UNIT_KEYS, UNITS, TOWERS } from "./config.js";
const BOT_OPENING_ROWS = [2, 5, 8, 11, 13];
const BOT_TOWER_ORDER = ["watch", "watch", "archer", "watch", "mage", "watch", "watch", "siege", "watch", "archer"];
function botOpening() {
  let r = [];
  return BOT_OPENING_ROWS.forEach((e, t) => {
    let n = t % 2 === 0 ? 10 : 0,
      i = [],
      s = n === 0 ? 1 : -1;
    for (let a = START.c; a >= 0 && a < 11; a += s) i.push(a);
    for (let a = START.c - s; a >= 0 && a < 11; a -= s) a !== n && i.push(a);
    for (let a of i) r.push({
      c: a,
      r: e
    });
  }), r.map((e, t) => ({
    ...e,
    type: BOT_TOWER_ORDER[t % BOT_TOWER_ORDER.length]
  }));
}
const BOT_OPENING = botOpening();
export const Bot = class {
  constructor(e, {
    greed: t = 0.35,
    seed: n = 1
  } = {}) {
    this.f = e, this.greed = t, this.base = t, this.seed = n, this.nextThink = 0, this.lastLives = e.lives, this.lastTick = -1;
  }
  rand() {
    return this.seed = this.seed * 16807 % 2147483647, this.seed / 2147483647;
  }
  think(e) {
    let t = this.f;
    if (!(t.dead || t.T < this.nextThink)) {
      if (this.nextThink = t.T + 0.7 + this.rand() * 0.5, t.lives < this.lastLives ? this.greed = Math.max(0.05, this.greed * 0.6) : this.greed += (this.base - this.greed) * 0.02, this.lastLives = t.lives, t.ticks !== this.lastTick) {
        this.lastTick = t.ticks;
        let n = t.gold * this.greed,
          i = UNIT_KEYS.filter(s => !t.whyNotSend(s) || t.whyNotSend(s) === "not enough gold").sort((s, a) => UNITS[a].cost - UNITS[s].cost);
        for (let s of i) for (; UNITS[s].cost <= n && t.gold >= UNITS[s].cost && this.rand() < 0.85 && e(s);) n -= UNITS[s].cost;
      }
      this.defend();
    }
  }
  defend() {
    let e = this.f;
    for (let t = 0; t < 4; t++) {
      let n = BOT_OPENING.find(a => !e.towers.has(a.r * 11 + a.c));
      if (n) {
        let a = TOWERS[n.type].lv[0].cost;
        if (e.gold < a) return;
        if (e.build(n.c, n.r, n.type)) continue;
        return;
      }
      let i = null,
        s = 1 / 0;
      for (let a of e.towers.values()) {
        let o = e.upgradeCost(a);
        if (o === null) continue;
        let c = o / (a.type === "watch" ? 1 : 1.6);
        c < s && (s = c, i = a);
      }
      if (!i || e.gold < e.upgradeCost(i)) return;
      e.upgrade(i.c, i.r);
    }
  }
};