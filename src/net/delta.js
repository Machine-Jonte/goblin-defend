// What changed between two snapshots of an arena, as JSON.
const collections = new Set(["c", "tw", "sh", "ev", "vfx"]);
const rowId = (key, row) => key === "sh" ? row.id : key === "c" ? row[5] : key === "tw" ? row[6] ?? row[1] * 11 + row[0] : row[0];
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const bytes = value => new TextEncoder().encode(JSON.stringify(value)).length;

// Fixed, acknowledged baselines make each delta independent of other deltas.
export function snapshotDelta(base, snapshot) {
  const s = {}, a = {}, r = [];
  for (const key of Object.keys(base)) if (!Object.prototype.hasOwnProperty.call(snapshot, key)) r.push(key);
  for (const [key, value] of Object.entries(snapshot)) {
    if (equal(value, base[key])) continue;
    if (!collections.has(key) || !Array.isArray(base[key]) || !Array.isArray(value)) { s[key] = value; continue; }
    const previous = new Map(base[key].map(row => [rowId(key, row), row]));
    const current = new Map(value.map(row => [rowId(key, row), row]));
    const removed = [...previous.keys()].filter(id => !current.has(id)), updates = [], added = [];
    for (const row of value) {
      const id = rowId(key, row), old = previous.get(id);
      if (!old) { added.push(row); continue; }
      if (equal(row, old)) continue;
      if (Array.isArray(row)) {
        if (row.length !== old.length || row.length > 30) { s[key] = value; break; }
        let mask = 0;
        const values = [];
        for (let i = 0; i < row.length; i++) if (!equal(row[i], old[i])) { mask |= 1 << i; values.push(row[i]); }
        updates.push([id, mask, ...values]);
      } else {
        const set = {}, deleted = Object.keys(old).filter(name => !Object.prototype.hasOwnProperty.call(row, name));
        for (const [name, item] of Object.entries(row)) if (!equal(item, old[name])) set[name] = item;
        updates.push(deleted.length ? [id, set, deleted] : [id, set]);
      }
    }
    if (Object.prototype.hasOwnProperty.call(s, key)) continue;
    const order = value.map(row => rowId(key, row));
    const implied = [...previous.keys()].filter(id => current.has(id)).concat(added.map(row => rowId(key, row)));
    const patch = equal(order, implied) ? [removed, updates, added] : [removed, updates, added, order];
    if (previous.size === base[key].length && current.size === value.length && bytes(patch) < bytes(value)) a[key] = patch;
    else s[key] = value;
  }
  return {s, ...(Object.keys(a).length ? {a} : {}), ...(r.length ? {r} : {})};
}

export function applyDelta(base, message) {
  const snapshot = {...base, ...message.s};
  for (const key of message.r || []) delete snapshot[key];
  for (const [key, [removed, updates, added, order]] of Object.entries(message.a || {})) {
    if (!collections.has(key) || !Array.isArray(base[key])) throw new Error("Invalid delta collection");
    const rows = new Map(base[key].map(row => [rowId(key, row), row]));
    for (const id of removed) rows.delete(id);
    for (const [id, patch, ...values] of updates) {
      const old = rows.get(id);
      if (!old) throw new Error("Missing delta row");
      if (Array.isArray(old)) {
        const row = old.slice();
        let index = 0;
        for (let i = 0; i < row.length; i++) if (patch & (1 << i)) row[i] = values[index++];
        rows.set(id, row);
      } else {
        const row = {...old, ...patch};
        for (const name of values[0] || []) delete row[name];
        rows.set(id, row);
      }
    }
    for (const row of added) rows.set(rowId(key, row), row);
    snapshot[key] = order ? order.map(id => {
      if (!rows.has(id)) throw new Error("Missing delta order");
      return rows.get(id);
    }) : [...rows.values()];
  }
  return snapshot;
}
