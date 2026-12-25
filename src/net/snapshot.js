// Helpers for drawing between the host's snapshots: creep interpolation.
const START_DELAY = .12, MIN_DELAY = .035, MAX_DELAY = 1, JUMP = .6, STALL = 3;
// One arena's recent positions, drawn slightly in the past so there is always a
// later one to move towards. Updates arrive unevenly (the host's 50 ms timer,
// the network), and drawing straight at the newest one froze creatures until
// the next. The delay follows the longest recent gap; the drawing clock is
// eased, never stepped, so a change of delay is not seen.
export class ArenaTrack {
  constructor() { this.entries = []; this.restart(null); }
  restart(clock) {
    this.entries.length = 0;
    this.clock = clock;
    this.delay = this.goal = START_DELAY;
    this.head = null;
    this.drawnAt = 0;
  }
  push(T, at, creeps, shots) {
    const last = this.entries.at(-1), lead = T - at;
    if (last && T === last.T) return;
    // Late by a second or two is a stalled connection: play on from there. Only
    // a different game clock starts over.
    if (last && T < last.T || this.clock === null || lead - this.clock > JUMP || this.clock - lead > STALL) this.restart(lead);
    else if (last) {
      const gap = at - last.at;
      const needed = at + this.clock - last.T + .01;
      this.clock = Math.max(lead, this.clock - .02 * gap);
      this.goal = Math.min(MAX_DELAY, Math.max(MIN_DELAY, needed, this.goal - .03 * gap));
    }
    this.entries.push({T, at, creeps, shots, creepIds: null, shotIds: null});
    if (this.entries.length > 16) this.entries.shift();
  }
  advance(now) {
    const elapsed = Math.max(0, now - this.drawnAt);
    this.drawnAt = now;
    this.delay += Math.max(-.1 * elapsed, Math.min(.5 * elapsed, this.goal - this.delay));
    const goal = now + this.clock - this.delay;
    if (this.head === null || Math.abs(goal - this.head) > STALL / 2) this.head = goal;
    else this.head += elapsed + Math.max(-.25 * elapsed, Math.min(.25 * elapsed, goal - this.head - elapsed));
    // Out of updates: wait at the newest and walk on from there.
    if (this.entries.length) this.head = Math.min(this.head, this.entries.at(-1).T);
    return this.head;
  }
  // `ends` holds deaths and escapes by creature id: where and when they happen.
  sample(ends = null) {
    let index = this.entries.length - 1;
    while (index > 0 && this.entries[index].T > this.head) index--;
    const from = this.entries[index];
    if (!from) return {creeps: [], shots: []};
    const to = this.entries[index + 1] || from;
    const alpha = to === from ? 1 : Math.max(0, Math.min(1, (this.head - from.T) / (to.T - from.T)));
    from.creepIds ||= new Map(from.creeps.map(row => [row[5], row]));
    to.creepIds ||= new Map(to.creeps.map(row => [row[5], row]));
    const creeps = [];
    for (const row of to.creeps) {
      // Just spawned: it appears when the drawing gets there, already walking.
      if (alpha < 1 && !from.creepIds.has(row[5])) continue;
      const old = from.creepIds.get(row[5]) || row, end = ends?.get(row[5]);
      const creep = creepFromSnap(row);
      if (end && this.head >= end.T) {
        if (!end.dying) continue;
        Object.assign(creep, {x: end.x, y: end.y, hp: 0, dying: true});
      } else {
        creep.x = old[0] + (row[0] - old[0]) * alpha;
        creep.y = old[1] + (row[1] - old[1]) * alpha;
        creep.dying = !!old[4] || !!row[4] && !end && alpha === 1;
        if (row[4] && !old[4]) creep.hp = old[3];
      }
      creeps.push(creep);
    }
    // Gone from the later one: walk on to the end the host reported.
    for (const row of from.creeps) if (!to.creepIds.has(row[5])) {
      const end = ends?.get(row[5]);
      if (!end || this.head >= end.T) continue;
      const part = Math.max(0, Math.min(1, (this.head - from.T) / Math.max(.001, end.T - from.T)));
      const creep = creepFromSnap(row);
      creep.x += (end.x - creep.x) * part;
      creep.y += (end.y - creep.y) * part;
      creeps.push(creep);
    }
    from.shotIds ||= new Map(from.shots.map(shot => [shot.id, shot]));
    to.shotIds ||= new Map(to.shots.map(shot => [shot.id, shot]));
    const shots = [];
    for (const shot of to.shots) {
      const known = from.shotIds.get(shot.id);
      const old = known && known.kind === shot.kind && known.type === shot.type ? known :
        Number.isFinite(shot.sx) && !known ? {x: shot.sx, y: shot.sy} : shot;
      shots.push({...shot, x: old.x + (shot.x - old.x) * alpha, y: old.y + (shot.y - old.y) * alpha});
    }
    if (to !== from) for (const shot of from.shots) if (!to.shotIds.has(shot.id) && Number.isFinite(shot.tx)) {
      shots.push({...shot, x: shot.x + (shot.tx - shot.x) * alpha, y: shot.y + (shot.ty - shot.y) * alpha});
    }
    return {creeps, shots};
  }
}
export function interpolateCreeps(r, e) {
  let t = r.cur.c || [];
  if (!r.prev) return t.map(creepFromSnap);
  let n = Math.max(0.05, r.at - r.prevAt),
    i = Math.max(0, Math.min(1, (e - r.at) / n)),
    s = previousIds(r, "c", a => a[5]);
  return t.map(a => {
    let o = s.get(a[5]),
      c = creepFromSnap(a);
    return o && !a[4] && !o[4] && (c.x = o[0] + (a[0] - o[0]) * i, c.y = o[1] + (a[1] - o[1]) * i), c;
  });
}
export function interpolateShots(snapshot, now) {
  const current = snapshot.cur.sh || [];
  if (!snapshot.prev) return current;
  const previous = previousIds(snapshot, "sh", shot => shot.id);
  const alpha = Math.max(0, Math.min(1, (now - snapshot.at) / Math.max(.05, snapshot.at - snapshot.prevAt)));
  return current.map(shot => {
    const before = previous.get(shot.id);
    return before && (before.kind === undefined || before.kind === shot.kind) &&
      (before.type === undefined || before.type === shot.type) ? {
      ...shot,
      x: before.x + (shot.x - before.x) * alpha,
      y: before.y + (shot.y - before.y) * alpha
    } : shot;
  });
}
const previousIndexes = new WeakMap();
function previousIds(snapshot, key, id) {
  let cached = previousIndexes.get(snapshot);
  if (!cached || cached.prev !== snapshot.prev) {
    cached = {prev: snapshot.prev};
    previousIndexes.set(snapshot, cached);
  }
  return cached[key] ||= new Map((snapshot.prev[key] || []).map(row => [id(row), row]));
}
const creepFromSnap = r => ({
  id: r[5],
  x: r[0],
  y: r[1],
  key: r[2],
  hp: r[3],
  dying: !!r[4],
  status: r[10] || 0,
  look: r[11] || 0
});
export const capitalize = r => r.charAt(0).toUpperCase() + r.slice(1);
const escapeText = r => String(r).replace(/[&<>"']/g, e => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
})[e]);
