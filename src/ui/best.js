// The most rounds survived in a solo game, kept on this device.
const KEY = "goblin-defend.best.v1";
export function bestRounds() {
  try {
    const best = Number(localStorage.getItem(KEY));
    return Number.isInteger(best) && best > 0 ? best : 0;
  } catch { return 0; }
}
// Whether this beats every game before it.
export function keepBest(rounds) {
  if (rounds <= bestRounds()) return false;
  try { localStorage.setItem(KEY, String(rounds)); } catch {}
  return true;
}
