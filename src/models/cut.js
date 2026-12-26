// The kit for creatures: bold shapes from as few corners as they need, shaded smooth but for
// real edges. How much sky each spot sees is worked out once, here, and darkens its colour.
// Skin laid over several bones bends with them, so elbows and necks do not come apart.
import { BufferAttribute, BufferGeometry, Color, Matrix4, Quaternion, Euler, Vector3 } from "../vendor/three/three.module.js";
import { Kit, MATTE, METAL, GLOW } from "./kit.js";

const tint = new Color(), RAD = Math.PI / 180, TAU = Math.PI * 2, clamp = (x, low, high) => Math.min(high, Math.max(low, x));
export const plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const between = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const flip = (p, s) => [p[0] * s, p[1], p[2]];

// `n` corners round `at`, across `way`; `ru` along `ref`, `rw` square to it.
export function hoop(at, way, ru, rw, n, ref = [1, 0, 0], turn = .5) {
  const t = unit(way), u = unit(plus(ref, t, -dot(ref, t))), w = cross(t, u);
  return Array.from({ length: n }, (_, i) => { const a = (i + turn) / n * TAU; return plus(plus(at, u, ru * Math.cos(a)), w, rw * Math.sin(a)); });
}
// Hoops along a path. A radius is a number, or two: along `ref` and across it; 0 is a point.
export function hoops(path, radii, n, o = {}) {
  const last = path.length - 1;
  return path.map((p, i) => {
    const [ru, rw] = [radii[i]].flat().concat(radii[i]);
    if (!ru) return [p];
    let way = i < last ? unit(minus(path[i + 1], p)) : [0, 0, 0];
    if (i) way = plus(way, unit(minus(p, path[i - 1])));
    if (!i && o.first) way = o.first;
    if (i === last && o.last) way = o.last;
    return hoop(p, way, ru, rw, n, o.ref, o.turn);
  });
}

// A curve through `p`, closed or not, at `at` steps along it.
export function curve(p, at, closed = false) {
  const n = p.length, get = i => closed ? p[(i % n + n) % n] : p[clamp(i, 0, n - 1)], i = Math.floor(at), t = at - i;
  const [a, b, c, d] = [get(i - 1), get(i), get(i + 1), get(i + 2)];
  return b.map((v, k) => v + .5 * t * (c[k] - a[k] + t * (2 * a[k] - 5 * v + 4 * c[k] - d[k] + t * (3 * (v - c[k]) + d[k] - a[k]))));
}
// The same ring with `n` corners, and rings laid between rings at the steps in `at`.
export const corners = (ring, n) => Array.from({ length: n }, (_, i) => curve(ring, i * ring.length / n, true));
export const levels = (rings, at) => at.map(t => rings[0].map((_, k) => curve(rings.map(r => r[k]), t)));
// Rings with `m` more between each two, on a curve through all of them, so that a silhouette is round.
export const soft = (rings, m = 1) => {
  const n = Math.max(...rings.map(r => r.length)), all = rings.map(r => r.length === n ? r : Array.from({ length: n }, (_, i) => r[i % r.length]));
  return rings.flatMap((r, i) => i && r.length === n && rings[i - 1].length === n ? [...Array.from({ length: m }, (_, j) => all[i].map((_, c) => curve(all.map(a => a[c]), i - 1 + (j + 1) / (m + 1)))), r] : [r]);
};

// Rings along a path, every corner moved in or out to where a body of blobs melted together
// ends, and a tip at both ends: for muscles that run into each other. A blob is an ellipsoid,
// [middle, radii], or a limb, [from, to, radius, radius at its end]; `melt` is how softly they
// join. Nothing of the body may lie in the shade of another part of it, seen from the path.
export function mould(path, n, blobs, o = {}) {
  const melt = o.melt ?? .06, way = (i, j) => unit(minus(path[j], path[i])), last = path.length - 1;
  const far = (p, [at, r, wide, end]) => {
    if (wide === undefined) { const q = minus(p, at).map((v, i) => v / r[i]), g = Math.hypot(...q.map((v, i) => v / r[i])); return g ? Math.hypot(...q) * (Math.hypot(...q) - 1) / g : -Math.min(...r); }
    const a = minus(p, at), b = minus(r, at), t = clamp(dot(a, b) / dot(b, b), 0, 1);
    return Math.hypot(...minus(a, b.map(v => v * t))) - wide - ((end ?? wide) - wide) * t;
  };
  const out = (from, dir) => {
    let at = 1;
    for (let i = 0; i < 60; i++) {
      const p = plus(from, dir, at), d = blobs.reduce((d, b) => { const e = far(p, b), h = Math.max(0, melt - Math.abs(d - e)); return Math.min(d, e) - h * h / melt / 4; }, 9);
      at = Math.max(.004, at - d * .9);
      if (Math.abs(d) < 5e-4) break;
    }
    return plus(from, dir, at);
  };
  return [[out(path[0], way(1, 0))], ...hoops(path, path.map(() => 1), n, { ref: [0, 0, 1], turn: 0, ...o }).map((ring, i) => ring.map(p => out(path[i], unit(minus(p, path[i]))))), [out(path[last], way(last - 1, last))]];
}

// Enough sides for a radius: a finger has 5, a barrel 14.
const sides = r => clamp(Math.round(5 + r * 28), 5, 14);
// Directions all round, evenly spread, and how far along them something may stand in the light.
const SKY = Array.from({ length: 32 }, (_, i) => { const y = 1 - (i + .5) / 16, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [r * Math.cos(a), y, r * Math.sin(a)]; });
const CELL = .022, REACH = .3, STEPS = [.012, .034, .058, .086, .118, .156, .2, .25, .3];
const SHADE = [.50, .53, .58], LIFT = 1.24;

export class Cut extends Kit {
  constructor() {
    super();
    this.shares = true;
    this.chain = [0];
  }
  joint(name, parent, at, light = false, way = null) {
    super.joint(name, parent, at, light);
    this.bones[this.bones.length - 1].way = way;
    return this;
  }
  // One bone, or a chain of them that the next parts bend over; `bend` is how soft.
  on(...names) {
    this.bend = typeof names[names.length - 1] === "number" ? names.pop() : .1;
    this.chain = names.map(name => { super.on(name); return this.bone; });
    this.bone = this.chain[0];
    return this;
  }
  // `color` can also be a function of a facet's middle, its normal and its number.
  add(color, points, faces, o = {}) {
    const m = new Matrix4().compose(new Vector3(...(o.at || [0, 0, 0])), new Quaternion().setFromEuler(new Euler(...(o.rot || [0, 0, 0]).map(a => a * RAD), "YXZ")),
      typeof o.scale === "number" ? new Vector3(o.scale, o.scale, o.scale) : new Vector3(...(o.scale || [1, 1, 1])));
    const p = points.map(a => new Vector3(...a).applyMatrix4(m)), tris = [], face = [];
    faces.forEach((f, id) => {
      // A quad folds along its shorter diagonal.
      const q = f.length === 4 && p[f[1]].distanceToSquared(p[f[3]]) < p[f[0]].distanceToSquared(p[f[2]]) ? [f[1], f[2], f[3], f[0]] : f;
      for (let i = 2; i < q.length; i++) tris.push([q[0], q[i - 1], q[i]]), face.push(id);
    });
    let volume = 0;
    const middle = p.reduce((s, a) => s.add(a), new Vector3()).divideScalar(p.length), a = new Vector3(), b = new Vector3(), c = new Vector3();
    for (const t of tris) volume += a.subVectors(p[t[0]], middle).dot(b.subVectors(p[t[1]], middle).cross(c.subVectors(p[t[2]], middle)));
    if (o.open ? o.back : volume < -1e-10) for (const t of tris) t.reverse();
    this.parts.push({ color, tip: o.tip, mat: o.mat ?? MATTE, chain: this.chain, bend: this.bend, bone: this.bone, p, tris, face, faces: faces.length, middle, edge: Math.cos((o.edge ?? (o.wrap ? 130 : o.mat === METAL ? 40 : 75)) * RAD), blend: typeof color === "function" && !o.crisp, jitter: o.jitter ?? .05, gear: this.wearing || 0, paint: o.paint && points.map((a, i) => o.paint(...a, i)) });
    return this;
  }
  // Skin over rings of corners. A ring of one corner is a tip; o.wrap closes the last to the
  // first; o.ends says which ends are closed; o.soft lays that many rings between each two.
  // Facets at more than o.edge degrees keep an edge; o.crisp keeps colours apart.
  skin(color, rings, o = {}) {
    if (o.soft) rings = soft(rings, o.soft);
    const p = rings.flat(), start = [], f = [];
    let at = 0;
    for (const r of rings) start.push(at), at += r.length;
    for (let i = 0; i < rings.length - (o.wrap ? 0 : 1); i++) {
      const j = (i + 1) % rings.length, na = rings[i].length, nb = rings[j].length, n = Math.max(na, nb);
      for (let k = 0; k < n; k++) {
        const l = (k + 1) % n, q = [start[i] + k % na, start[i] + l % na, start[j] + l % nb, start[j] + k % nb];
        f.push(q.filter((v, m) => q.indexOf(v) === m));
      }
    }
    if (!o.wrap) for (const [i, on] of [[0, o.ends?.[0] ?? true], [rings.length - 1, o.ends?.[1] ?? true]])
      if (on && rings[i].length > 2) { const q = rings[i].map((_, k) => start[i] + k); f.push(i ? q : q.reverse()); }
    return this.add(color, p, f, o);
  }
  limb(color, path, radii, o = {}) {
    return this.skin(color, hoops(path, radii, o.n || sides(Math.max(...radii.flat())), o), o);
  }
  loft(color, rings, o = {}) {
    return super.loft(color, rings, { ...o, n: o.n || sides(Math.max(...rings.map(r => Math.max(r[1], r[2] ?? r[1])))) });
  }
  tube(color, path, radii, o = {}) {
    return super.tube(color, path, radii, { ...o, n: o.n || clamp(sides(Math.max(...[radii].flat()) * 1.2) - 1, 5, 9) });
  }
  spike(color, from, to, r, o = {}) {
    return super.spike(color, from, to, r, { n: r < .06 ? 5 : 6, ...o });
  }
  ball(color, at, size, o = {}) {
    const big = Math.max(...[size].flat());
    return super.ball(color, at, size, { ...o, detail: o.detail ?? (big < .06 ? 0 : 1) });
  }
  ring(color, at, R, r, o = {}) {
    return super.ring(color, at, R, r, { ...o, m: o.m || 4, edge: 130, n: o.n || clamp(Math.round(9 + R * 32), 8, 20) });
  }
  // A block: four sides, its ends a little smaller; what is thin has plain edges.
  box(color, at, [w, h, d], o = {}) {
    const c = o.chamfer ?? Math.min(w, h, d) * .2, t = o.top || [1, 1], ring = (y, x, z) => [[-x, y, -z], [x, y, -z], [x, y, z], [-x, y, z]];
    const rings = c < .007 ? [ring(-h / 2, w / 2, d / 2), ring(h / 2, w / 2 * t[0], d / 2 * t[1])] :
      [ring(-h / 2, w / 2 - c, d / 2 - c), ring(-h / 2 + c * 1.4, w / 2, d / 2), ring(h / 2 - c * 1.4, w / 2 * t[0], d / 2 * t[1]), ring(h / 2, w / 2 * t[0] - c, d / 2 * t[1] - c)];
    return this.skin(color, rings, { ...o, at });
  }

  // Where a line from outside first meets a part.
  meet({ p, tris }, from, way) {
    let near = Infinity;
    for (const t of tris) {
      const a = p[t[0]].toArray(), u = minus(p[t[1]].toArray(), a), v = minus(p[t[2]].toArray(), a), h = cross(way, v), det = dot(u, h);
      if (Math.abs(det) < 1e-12) continue;
      const q = minus(from, a), x = dot(q, h) / det, r = cross(q, u), y = dot(way, r) / det, far = dot(v, r) / det;
      if (x >= -1e-6 && y >= -1e-6 && x + y <= 1 + 1e-6 && far > 0) near = Math.min(near, far);
    }
    return near < Infinity ? plus(from, way, near) : null;
  }
  // Paints a part where `field` is below zero, with a sharp edge: a facet the edge runs through is cut
  // in two along it, and keeps the light it had. `field` gets a point as it was drawn (part.drawn, if
  // the part has been moved since) and should be about the distance to the edge; nothing finer than
  // `fine` is looked for.
  ink(part, field, color, { fine = .016, mat = part.mat } = {}) {
    const p = part.p, drawn = (part.drawn || p).map(a => a.toArray()), light = p.map(() => new Vector3()), a = new Vector3(), b = new Vector3(), value = drawn.map(field);
    for (const t of part.tris) { a.subVectors(p[t[1]], p[t[0]]).cross(b.subVectors(p[t[2]], p[t[0]])); for (const v of t) light[v].add(a); }
    light.forEach(n => n.normalize());
    let tris = part.tris.map((t, i) => [...t, part.face[i]]), cuts = new Map();
    const key = (i, j) => i < j ? i * 65536 + j : j * 65536 + i;
    const cut = (i, j, t, v) => { cuts.set(key(i, j), p.length), drawn.push(between(drawn[i], drawn[j], t)), value.push(v ?? field(drawn.at(-1))), light.push(light[i].clone().lerp(light[j], t).normalize()), p.push(p[i].clone().lerp(p[j], t)); };
    // Both facets at a side ask the same of it, so no gap opens between them.
    const split = () => {
      tris = tris.flatMap(([i, j, k, id]) => {
        for (let turn = 0; turn < 3; turn++, [i, j, k] = [j, k, i]) {
          const x = cuts.get(key(i, j)), y = cuts.get(key(j, k)), z = cuts.get(key(k, i));
          if (x && y && z) return [[i, x, z, id], [x, j, y, id], [z, y, k, id], [x, y, z, id]];
          if (x && y) return [[x, j, y, id], [i, x, y, id], [i, y, k, id]];
          if (x && !y && !z) return [[i, x, k, id], [x, j, k, id]];
        }
        return [[i, j, k, id]];
      });
      cuts = new Map();
    };
    const sides = see => { const seen = new Set(); for (const [i, j, k] of tris) for (const [u, v] of [[i, j], [j, k], [k, i]]) if (!seen.has(key(u, v))) seen.add(key(u, v)), u < v ? see(u, v) : see(v, u); };
    // Halves a side until what lies between its ends is as they say, give or take a hair.
    for (let round = 0; round < 5; round++) {
      sides((i, j) => {
        if (p[i].distanceTo(p[j]) > fine && [.2, .35, .5, .65, .8].some(t => { const is = field(between(drawn[i], drawn[j], t)), said = value[i] + (value[j] - value[i]) * t; return is < 0 !== said < 0 && Math.abs(is - said) > fine * .25; })) cut(i, j, .5);
      });
      split();
    }
    sides((i, j) => { if (value[i] * value[j] < 0) { const t = value[i] / (value[i] - value[j]); if (t < .2) value[i] = 0; else if (t > .8) value[j] = 0; } });
    sides((i, j) => { if (value[i] * value[j] < 0) cut(i, j, value[i] / (value[i] - value[j]), 0); });
    split();
    const from = [], inked = [];
    part.tris = [], part.face = [];
    for (const [i, j, k, id] of tris) {
      const sum = value[i] + value[j] + value[k], on = sum ? sum < 0 : field(between(between(drawn[i], drawn[j], .5), drawn[k], 1 / 3)) < 0;
      from.push(id), inked.push(on), part.tris.push([i, j, k]), part.face.push(from.length - 1);
    }
    return Object.assign(part, { faces: from.length, from, light, ink: { on: inked, color, mat } });
  }
  // How far each point follows which bone: down the chain, each joint hands over to the next.
  follow(part, at, bones, weights, i) {
    const chain = part.chain;
    let left = 1, best = [];
    for (let k = chain.length - 1; k > 0; k--) {
      const joint = this.bones[chain[k]], next = this.bones[chain[k + 1]], from = this.bones[chain[k - 1]];
      const way = unit(joint.way || (next ? minus(next.at, joint.at) : minus(joint.at, from.at)));
      const t = clamp(((at.x - joint.at[0]) * way[0] + (at.y - joint.at[1]) * way[1] + (at.z - joint.at[2]) * way[2]) / part.bend + .5, 0, 1), s = t * t * (3 - 2 * t) * left;
      if (s > .004) best.push([chain[k], s]);
      left -= s;
    }
    if (left > .004) best.push([chain[0], left]);
    best.sort((a, b) => b[1] - a[1]);
    best = best.slice(0, 4);
    const sum = best.reduce((n, b) => n + b[1], 0);
    let rest = 255;
    best.forEach(([bone, w], k) => { const share = k ? Math.round(w / sum * 255) : 0; bones[i * 4 + k] = bone; weights[i * 4 + k] = share; rest -= share; });
    weights[i * 4] = rest;
  }
  // Which cells of space something stands in, so that a facet can look for the sky. What is
  // not always there keeps the light only from itself.
  cells() {
    const low = [Infinity, 0, Infinity], high = [-Infinity, -Infinity, -Infinity];
    for (const part of this.parts) for (const a of part.p) { low[0] = Math.min(low[0], a.x), low[2] = Math.min(low[2], a.z), low[1] = Math.min(low[1], a.y); high[0] = Math.max(high[0], a.x), high[1] = Math.max(high[1], a.y), high[2] = Math.max(high[2], a.z); }
    const nx = Math.ceil((high[0] - low[0]) / CELL) + 1, ny = Math.ceil((high[1] - low[1]) / CELL) + 1, nz = Math.ceil((high[2] - low[2]) / CELL) + 1;
    const body = new Uint8Array(nx * ny * nz), gear = new Uint8Array(nx * ny * nz);
    for (const part of this.parts) for (const t of part.tris) {
      const [a, b, c] = t.map(i => part.p[i]), n = Math.ceil(Math.max(a.distanceTo(b), a.distanceTo(c), b.distanceTo(c)) / CELL * 1.1) + 1;
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
        const u = i / n, v = j / n, w = 1 - u - v;
        const x = (a.x * w + b.x * u + c.x * v - low[0]) / CELL | 0, y = (a.y * w + b.y * u + c.y * v - low[1]) / CELL | 0, z = (a.z * w + b.z * u + c.z * v - low[2]) / CELL | 0;
        if (part.gear) gear[(z * ny + y) * nx + x] = part.gear; else body[(z * ny + y) * nx + x] = 1;
      }
    }
    return (x0, y0, z0, n, id) => {
      let open = 0, all = 0;
      x0 += n.x * CELL * 1.5, y0 += n.y * CELL * 1.5, z0 += n.z * CELL * 1.5;
      for (const [dx, dy, dz] of SKY) {
        const facing = dx * n.x + dy * n.y + dz * n.z;
        if (facing < .08) continue;
        all += facing;
        let free = y0 + dy * REACH > 0 ? 1 : .45;
        for (const s of STEPS) {
          const x = (x0 + dx * s - low[0]) / CELL | 0, y = (y0 + dy * s - low[1]) / CELL | 0, z = (z0 + dz * s - low[2]) / CELL | 0;
          if (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz) break;
          const cell = (z * ny + y) * nx + x;
          if (body[cell] || id && gear[cell] === id) { free = (s / REACH) ** 1.5 * .8; break; }
        }
        open += free * facing;
      }
      return open / all;
    };
  }
  bake() {
    const total = this.parts.reduce((s, p) => s + p.tris.length, 0), sky = this.cells();
    const position = new Float32Array(total * 9), normal = new Int8Array(total * 12), color = new Uint16Array(total * 12), bones = new Uint8Array(total * 12), weights = new Uint8Array(total * 12);
    const corner = new Uint32Array(total * 3), gear = new Uint8Array(total);
    const e = new Vector3(), own = new Vector3(), base = new Color(), other = new Color();
    let tri = 0, points = 0;
    for (const part of this.parts) {
      let low = Infinity, high = -Infinity;
      for (const a of part.p) low = Math.min(low, a.y), high = Math.max(high, a.y);
      const facets = [], round = part.p.map(() => []), tone = 1 + (this.random() - .5) * part.jitter;
      for (let i = 0, next; i < part.tris.length; i = next) {
        const n = new Vector3(), mid = new Vector3(), tris = [], spots = [];
        for (next = i; next < part.tris.length && part.face[next] === part.face[i]; next++) {
          const t = part.tris[next], a = part.p[t[0]];
          own.subVectors(part.p[t[1]], a).cross(e.subVectors(part.p[t[2]], a));
          if (own.lengthSq() < 1e-14) continue;
          n.add(own), tris.push(t);
          for (const v of t) if (!spots.includes(v)) spots.push(v), mid.add(part.p[v]);
        }
        const size = n.length();
        if (size < 1e-7) continue;
        n.multiplyScalar(1 / size), mid.multiplyScalar(1 / spots.length);
        const ink = part.ink?.on[part.face[i]] ? part.ink : null, mat = ink ? ink.mat : part.mat;
        base.set(ink ? ink.color : typeof part.color === "function" ? part.color(mid.toArray(), n.toArray(), part.from ? part.from[part.face[i]] : part.face[i]) : part.color);
        const facet = { ink, mat, x: n.x, y: n.y, z: n.z, tris, size, r: base.r, g: base.g, b: base.b, lr: size, lg: size, lb: size };
        if (mat !== GLOW) {
          const seen = Math.min(1, sky(mid.x, mid.y, mid.z, n, part.gear) * LIFT), k = tone * (1 + .1 * Math.max(0, n.y)) * size;
          facet.lr = (SHADE[0] + (1 - SHADE[0]) * seen) * k, facet.lg = (SHADE[1] + (1 - SHADE[1]) * seen) * k, facet.lb = (SHADE[2] + (1 - SHADE[2]) * seen) * k;
        }
        facets.push(facet);
        for (const v of spots) round[v].push(facet);
      }
      // A corner shares its normal, light and colour with the facets around it, but for those
      // over an edge or of another colour. Only a point's first corner is filled in: `corner`
      // leads the others to it.
      const known = part.p.map(() => []);
      for (const f of facets) for (const [i, t] of f.tris.entries()) {
        const height = f.mat === GLOW ? 0 : .1;
        for (let side = 0; side < 3; side++) {
          const at = tri * 3 + side, v = t[side], a = part.p[v], met = i ? f.tris[0].indexOf(v) : -1;
          let twin = met < 0 ? -1 : (tri - i) * 3 + met;
          if (twin < 0) {
            let x = 0, y = 0, z = 0, r = 0, g = 0, b = 0, lr = 0, lg = 0, lb = 0, all = 0, alike = 0;
            for (const o of round[v]) {
              if (o !== f && o.x * f.x + o.y * f.y + o.z * f.z <= part.edge) continue;
              x += o.x * o.size, y += o.y * o.size, z += o.z * o.size;
              if (o.ink !== f.ink) continue;
              all += o.size, lr += o.lr, lg += o.lg, lb += o.lb;
              if (part.blend || Math.abs(o.r - f.r) + Math.abs(o.g - f.g) + Math.abs(o.b - f.b) < .06) alike++, r += o.r, g += o.g, b += o.b;
            }
            if (part.light) ({ x, y, z } = part.light[v]);
            base.setRGB(r / alike, g / alike, b / alike);
            if (part.tip != null) base.lerp(other.set(part.tip), high - low > 1e-5 ? (a.y - low) / (high - low) : 1);
            if (part.paint?.[v]) base.lerp(tint.set(part.paint[v][0]), part.paint[v][1]);
            const long = 127 / Math.hypot(x, y, z), k = (height ? .93 + height * Math.min(1, a.y / .9) : 1) / all;
            position[at * 3] = a.x, position[at * 3 + 1] = a.y, position[at * 3 + 2] = a.z;
            normal[at * 4] = Math.round(x * long), normal[at * 4 + 1] = Math.round(y * long), normal[at * 4 + 2] = Math.round(z * long);
            color[at * 4] = clamp(base.r * lr * k, 0, 1) * 65535, color[at * 4 + 1] = clamp(base.g * lg * k, 0, 1) * 65535, color[at * 4 + 2] = clamp(base.b * lb * k, 0, 1) * 65535, color[at * 4 + 3] = f.mat * 65535;
            twin = known[v].find(k => normal[k * 4] === normal[at * 4] && normal[k * 4 + 1] === normal[at * 4 + 1] && normal[k * 4 + 2] === normal[at * 4 + 2]
              && Math.abs(color[k * 4] - color[at * 4]) + Math.abs(color[k * 4 + 1] - color[at * 4 + 1]) + Math.abs(color[k * 4 + 2] - color[at * 4 + 2]) < 300) ?? -1;
            if (twin < 0) {
              known[v].push(at), corner[at] = points++;
              this.follow(part, a, bones, weights, at);
              continue;
            }
          }
          corner[at] = corner[twin];
        }
        gear[tri++] = part.gear;
      }
    }
    return { position: position.subarray(0, tri * 9), normal, color, bones, weights, corner: corner.subarray(0, tri * 3), gear: gear.subarray(0, tri), count: tri * 3 };
  }
  geometry(b, scale = 1, shift = [0, 0, 0]) {
    const g = new BufferGeometry(), n = b.count * 4;
    for (let i = 0; i < b.position.length; i++) b.position[i] = b.position[i] * scale + shift[i % 3];
    g.setAttribute("position", new BufferAttribute(b.position, 3));
    g.setAttribute("normal", new BufferAttribute(b.normal.subarray(0, n), 4, true));
    g.setAttribute("color", new BufferAttribute(b.color.subarray(0, n), 4, true));
    g.setAttribute("skinIndex", new BufferAttribute(b.bones.subarray(0, n), 4));
    g.setAttribute("skinWeight", new BufferAttribute(b.weights.subarray(0, n), 4, true));
    return g;
  }
}
