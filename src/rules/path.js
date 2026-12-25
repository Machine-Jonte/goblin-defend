// Path finding over the 11x15 board: the distance field to a cell (the
// exit or a checkpoint) and the A* that gives the way creatures walk to it.
import { START, GOAL } from "./config.js";
export const FAR = 1e9;
export const cellIndex = (r, e) => e * 11 + r;
const STEPS = [[0, 1], [1, 0], [-1, 0], [0, -1]];
export const ENTRY_POINT = {
  x: START.c + 0.5,
  y: -0.9
};
export const EXIT_POINT = {
  x: GOAL.c + 0.5,
  y: 15 + 0.9
};
export function distanceField(r, goal = cellIndex(GOAL.c, GOAL.r)) {
  let e = new Float64Array(165).fill(FAR),
    t = new Int32Array(165),
    n = 0,
    i = 0;
  for (e[goal] = 0, t[i++] = goal; n < i;) {
    let s = t[n++],
      a = s % 11,
      o = (s - a) / 11;
    for (let [c, l] of STEPS) {
      let h = a + c,
        u = o + l;
      if (h < 0 || u < 0 || h >= 11 || u >= 15) continue;
      let d = cellIndex(h, u);
      r[d] || e[d] !== FAR || (e[d] = e[s] + 1, t[i++] = d);
    }
  }
  return e;
}
export function mazeAStar(blocked, start, goal = cellIndex(GOAL.c, GOAL.r)) {
  const goalC = goal % 11, goalR = Math.floor(goal / 11);
  if (blocked[start] || blocked[goal]) return [];
  const distance = new Float64Array(165).fill(FAR);
  const parent = new Int32Array(165).fill(-1);
  const closed = new Uint8Array(165),
    open = [start];
  const heuristic = cell => Math.abs(cell % 11 - goalC) + Math.abs(Math.floor(cell / 11) - goalR);
  distance[start] = 0;
  while (open.length) {
    let best = 0;
    for (let i = 1; i < open.length; i++) {
      const a = open[i],
        b = open[best];
      const fa = distance[a] + heuristic(a),
        fb = distance[b] + heuristic(b);
      if (fa < fb || fa === fb && heuristic(a) < heuristic(b)) best = i;
    }
    const cell = open.splice(best, 1)[0];
    if (cell === goal) {
      const path = [];
      for (let at = cell; at !== -1; at = parent[at]) path.push([at % 11, Math.floor(at / 11)]);
      return path.reverse();
    }
    closed[cell] = 1;
    const c = cell % 11,
      r = Math.floor(cell / 11);
    for (const [dc, dr] of STEPS) {
      const nc = c + dc,
        nr = r + dr;
      if (nc < 0 || nc >= 11 || nr < 0 || nr >= 15) continue;
      const neighbor = cellIndex(nc, nr);
      if (blocked[neighbor] || closed[neighbor] || distance[cell] + 1 >= distance[neighbor]) continue;
      parent[neighbor] = cell, distance[neighbor] = distance[cell] + 1;
      if (!open.includes(neighbor)) open.push(neighbor);
    }
  }
  return [];
}