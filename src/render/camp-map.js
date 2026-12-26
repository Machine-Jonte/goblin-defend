// The map on the camp's table: the arena's board in small, laid out by the game's
// own rules for the rocks and checkpoints the menu asks for. It is an example;
// every match draws a map of its own.
import { Color, Group, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, Vector3 } from "../vendor/three/three.module.js";
import { unitMaterial } from "../models/kit.js";
import { props } from "../models/props.js";
import { TOWERS } from "../models/towers.js";
import { START, GOAL } from "../rules/config.js";
import { colX, rowZ } from "../rules/grid.js";
import { cellIndex, mazeAStar, ENTRY_POINT, EXIT_POINT } from "../rules/path.js";
import { matchObstacles, matchCheckpoints, obstacleCoverageDefault, obstacleCoverageMax, checkpointsDefault, checkpointsMax, safeCheckpointCount } from "../rules/catalog.js";
import { pebble } from "./camp-props.js";
import { routeArrows, layRoute } from "./route-arrows.js";

// A seed whose rocks and checkpoints leave the towers their places.
const SEED = 11087;
const PIECES = [["archer", 2, 3], ["mage", 8, 5], ["cannon", 2, 9], ["sniper", 8, 11]], BUILT = PIECES.map(([, c, r]) => cellIndex(c, r));
const EVERY = matchObstacles(SEED, obstacleCoverageMax / 100);
const at = cell => [colX(cell % 11), rowZ(Math.floor(cell / 11))];
const up = new Vector3(0, 1, 0);

// The checkpoints keep clear of every rock there can be, so they stay where they
// are while the slider moves.
export function mapPlan(coverage = obstacleCoverageDefault, checkpointCount = checkpointsDefault) {
  const rocks = matchObstacles(SEED, coverage / 100), checkpoints = matchCheckpoints(SEED, [...EVERY, ...BUILT], safeCheckpointCount(checkpointCount));
  const blocked = new Uint8Array(165), route = [[START.c, START.r]];
  for (const cell of [...rocks, ...BUILT]) blocked[cell] = 1;
  for (const goal of [...checkpoints, cellIndex(GOAL.c, GOAL.r)]) route.push(...mazeAStar(blocked, cellIndex(...route.at(-1)), goal).slice(1));
  return { rocks, towers: BUILT, checkpoints, route };
}

// In the arena's own units; whoever shows it sets the scale.
export class CampMap {
  constructor() {
    this.root = new Group();
    this.rocks = new InstancedMesh(pebble(), unitMaterial(), EVERY.length);
    this.rocks.castShadow = this.rocks.receiveShadow = true; this.rocks.frustumCulled = false;
    this.spots = EVERY.map((cell, i) => ({ cell, turn: i * 2.4, size: 0, want: 0 }));
    const decks = props().root, paint = new MeshStandardMaterial({ vertexColors: true, roughness: .85, color: new Color(1.9, 1.9, 1.9) }); // dusk is darker than the arena
    this.decks = matchCheckpoints(SEED, [...EVERY, ...BUILT], checkpointsMax).map((cell, i) => {
      const mesh = decks.getObjectByName("checkpoint-" + (i + 1)), [x, z] = at(cell);
      mesh.position.set(x, .03, z); mesh.castShadow = mesh.receiveShadow = true;
      mesh.material = paint;
      return { mesh, size: 0, want: 0 };
    });
    this.arrows = routeArrows(); this.arrows.frustumCulled = false;
    this.root.add(this.rocks, this.arrows, ...this.decks.map(d => d.mesh));
    for (const [name, c, r] of PIECES) { const t = TOWERS[name]().root; t.position.set(colX(c), 0, rowZ(r)); this.root.add(t); }
    this.coverage = obstacleCoverageDefault; this.checkpointCount = checkpointsDefault;
    this.lay();
  }
  set({ coverage = this.coverage, checkpointCount = this.checkpointCount }) {
    if (coverage === this.coverage && checkpointCount === this.checkpointCount) return;
    this.coverage = coverage; this.checkpointCount = checkpointCount;
    this.lay();
  }
  lay() {
    const { rocks, checkpoints, route } = mapPlan(this.coverage, this.checkpointCount), way = JSON.stringify(route);
    for (const s of this.spots) s.want = rocks.includes(s.cell) ? 1 : 0;
    this.decks.forEach((d, i) => d.want = i < checkpoints.length ? 1 : 0);
    if (way === this.way) return;
    this.way = way; this.fresh = 0;
    layRoute(this.arrows, route); this.laid = this.arrows.count;
    this.line = [[colX(ENTRY_POINT.x - .5), rowZ(ENTRY_POINT.y)], ...route.map(([c, r]) => [colX(c), rowZ(r)]), [colX(EXIT_POINT.x - .5), rowZ(EXIT_POINT.y - 1)]];
  }
  // Rocks and checkpoints pop up and shrink away, and a new route runs out from the
  // entrance. True when a shadow changed.
  frame(dt) {
    const m = new Matrix4(), q = new Quaternion(), pop = s => Math.max(.0001, s.size * (1 + .6 * Math.sin(s.size * Math.PI)));
    const grow = s => s.placed && s.size === s.want ? false : (s.size += Math.sign(s.want - s.size) * Math.min(Math.abs(s.want - s.size), dt * 5), s.placed = true);
    let change = false;
    this.spots.forEach((s, i) => {
      if (!grow(s)) return;
      const [x, z] = at(s.cell);
      change = this.rocks.instanceMatrix.needsUpdate = true;
      this.rocks.setMatrixAt(i, m.compose(new Vector3(x, .06, z), q.setFromAxisAngle(up, s.turn), new Vector3().setScalar(5 * pop(s))));
    });
    for (const d of this.decks) if (grow(d)) { change = true; d.mesh.scale.setScalar(DECK * pop(d)); d.mesh.visible = d.size > 0; }
    this.fresh = Math.min(1, this.fresh + dt * 1.6);
    this.arrows.count = Math.ceil(this.laid * this.fresh);
    return change;
  }
  // Where a piece is on the route, `lane` being its share of the way ahead of the first.
  walk(time, lane) {
    const last = this.line.length - 1, d = ((time * .55 / last + lane) % 1 + 1) % 1 * last, i = Math.min(last - 1, Math.floor(d)), f = d - i;
    const [a, b, c] = [this.line[i], this.line[i + 1], this.line[Math.min(last, i + 2)]], way = (p, q) => Math.atan2(q[0] - p[0], q[1] - p[1]);
    const from = way(a, b), to = b === c ? from : way(b, c), k = Math.max(0, f - .6) / .4, bend = Math.atan2(Math.sin(to - from), Math.cos(to - from));
    return { x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, turn: from + bend * k, size: this.fresh * Math.min(1, d * 1.5, (last - d) * 1.5) };
  }
}
// A little larger than in the arena, for the numbers to be read from the camera.
const DECK = 1.65;
