// The most rounds survived in a solo game, kept on this device: AppFold's store
// where there is one, since a game in AppFold Games has no localStorage.
const KEY = "goblin-defend.best.v1";
let store = null, best = 0;
const rounds = value => Number.isInteger(Number(value)) && Number(value) > 0 ? Number(value) : 0;
function here() {
  try { return rounds(localStorage.getItem(KEY)); } catch { return 0; }
}
export async function loadBest(kv) {
  store = kv;
  try { best = Math.max(best, rounds(await kv?.get(KEY))); } catch (error) { console.warn("Could not load the best score", error); }
}
export const bestRounds = () => Math.max(best, here());
// Whether this beats every game before it.
export function keepBest(count) {
  if (count <= bestRounds()) return false;
  best = count;
  try { localStorage.setItem(KEY, String(count)); } catch {}
  store?.set(KEY, count).catch(error => console.warn("Could not save the best score", error));
  return true;
}
