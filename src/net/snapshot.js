// Helpers for drawing between the host's snapshots: creep interpolation.
export function interpolateCreeps(r, e) {
  let t = r.cur.c || [];
  if (!r.prev) return t.map(creepFromSnap);
  let n = Math.max(0.05, r.at - r.prevAt),
    i = Math.min(1, (e - r.at) / n),
    s = new Map((r.prev.c || []).map(a => [a[5], a]));
  return t.map(a => {
    let o = s.get(a[5]),
      c = creepFromSnap(a);
    return o && !a[4] && (c.x = o[0] + (a[0] - o[0]) * i, c.y = o[1] + (a[1] - o[1]) * i), c;
  });
}
const creepFromSnap = r => ({
  id: r[5],
  x: r[0],
  y: r[1],
  key: r[2],
  hp: r[3],
  dying: !!r[4]
});
export const capitalize = r => r.charAt(0).toUpperCase() + r.slice(1);
const escapeText = r => String(r).replace(/[&<>"']/g, e => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
})[e]);