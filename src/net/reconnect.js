// Only which game it was is durable; gameplay always comes from the host.
const KEY = "goblin-defend.reconnect.v1";
export function savedGame() {
  try {
    const record = JSON.parse(localStorage.getItem(KEY));
    return record && typeof record.id === "string" && /^[a-f0-9]{64}$/.test(record.token) ? record : null;
  } catch { return null; }
}
export function rememberGame(record) {
  try { localStorage.setItem(KEY, JSON.stringify(record)); } catch {}
}
export function forgetGame(id) {
  try {
    if (!id || savedGame()?.id === id) localStorage.removeItem(KEY);
  } catch {}
}
// The host goes by the player's account. The token is for hosts on v1.59 and older.
export function seatIdentity(record = null) {
  const token = record?.token || [...crypto.getRandomValues(new Uint8Array(32))]
    .map(byte => byte.toString(16).padStart(2, "0")).join("");
  return {token, resume: !!record};
}
