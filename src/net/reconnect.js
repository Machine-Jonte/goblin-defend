// Only a private random token is durable; gameplay always comes from the host.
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
export async function tokenHash(token) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, "0")).join("");
}
export async function seatIdentity(record = null) {
  const token = record?.token || [...crypto.getRandomValues(new Uint8Array(32))]
    .map(byte => byte.toString(16).padStart(2, "0")).join("");
  return {token, hash: await tokenHash(token), resume: !!record};
}
