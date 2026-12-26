// The modelling kit: every creature and every tower is built
// here in code when the game loads, so there is no model file to fetch.
// Parts are closed low-poly shapes in one shared vertex-coloured material:
// a creature is one skinned mesh and so one draw call, whatever it wears.
import { AnimationClip, BufferAttribute, BufferGeometry, Bone, Box3, Color, Euler, Group, IcosahedronGeometry, Matrix4, Mesh, MeshStandardMaterial, Quaternion, QuaternionKeyframeTrack, ShapeUtils, Skeleton, SkinnedMesh, TorusGeometry, Vector2, Vector3, VectorKeyframeTrack } from "../vendor/three/three.module.js";
import { shadeUnits } from "./unit-shader.js";

// What a surface is made of travels in the colour's alpha (unit-shader.js reads it).
export const MATTE = 1, METAL = .75, GLOSS = .5, GLOW = .25;
const RAD = Math.PI / 180, UP = new Vector3(0, 1, 0);
const v3 = (a) => new Vector3(a[0], a[1], a[2]);
const clamp = (x, low, high) => Math.min(high, Math.max(low, x));
// Sides of something round of this radius, on a creature that is drawn fine.
const sides = r => clamp(Math.round(4.5 + r * 42), 5, 16);
// A smooth curve through points of any size, with one more between each two.
export function through(points) {
  if (points.length < 3) return points;
  const out = [], apart = (a, b) => Math.max(1e-4, Math.sqrt(Math.hypot(...a.map((v, i) => v - b[i]))));
  points.forEach((b, i) => {
    out.push(b);
    const c = points[i + 1];
    if (!c) return;
    const a = points[i - 1] || b.map((v, k) => 2 * v - c[k]), d = points[i + 2] || c.map((v, k) => 2 * v - b[k]), p = apart(a, b), q = apart(b, c), r = apart(c, d);
    out.push(b.map((v, k) => {
      const into = ((v - a[k]) / p - (c[k] - a[k]) / (p + q) + (c[k] - v) / q) * q, away = ((c[k] - v) / q - (d[k] - v) / (q + r) + (d[k] - c[k]) / r) * q;
      return (v + c[k]) / 2 + (into - away) / 8;
    }));
  });
  return out;
}

let material;
export function unitMaterial() {
  if (!material) {
    material = new MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: 0 });
    material.name = "unit";
    material.userData.unit = true;
    shadeUnits(material);
  }
  return material;
}

export class Kit {
  constructor() {
    this.bones = [];
    this.parts = [];
    this.bone = 0;
    this.seed = 7;
    this.worn = [];
    this.gears = [];
    // Set for the units players send: round parts get as many sides as their size asks
    // for and are shaded smooth, but for edges sharper than CREASE. The rest is faceted.
    this.fine = false;
  }
  // What `build` adds is only worn at some looks: gear("armor", 2, ...) from the second
  // level of armour on, gear("armor", [0, 2], ...) up to it, gear("spell", "ward", ...)
  // with that spell. Gear inside gear needs both.
  gear(what, when, build) {
    this.worn.push([what, when]);
    this.gears.push([...this.worn]);
    const outer = this.wearing;
    this.wearing = this.gears.length;
    build();
    this.wearing = outer;
    this.worn.pop();
    return this;
  }
  random() {
    this.seed = this.seed * 16807 % 2147483647;
    return this.seed / 2147483647;
  }
  // Rest positions are in model space and no bone has a rest rotation, so
  // every pose below turns about the model's own axes.
  joint(name, parent, at, light = false) {
    this.bones.push({ name, parent, at, light });
    return this;
  }
  on(name) {
    this.bone = this.bones.findIndex(b => b.name === name);
    if (this.bone < 0) throw new Error("no bone " + name);
    return this;
  }
  both(build) {
    build(1, "L");
    build(-1, "R");
    return this;
  }
  // points: flat xyz; faces: index lists of three or more, any winding.
  // o.paint(x, y, z, i) gives [colour, how much of it] for a point, before it is placed.
  add(color, points, faces, o = {}) {
    const m = new Matrix4().compose(v3(o.at || [0, 0, 0]),
      new Quaternion().setFromEuler(new Euler(...(o.rot || [0, 0, 0]).map(a => a * RAD), "YXZ")),
      typeof o.scale === "number" ? new Vector3(o.scale, o.scale, o.scale) : v3(o.scale || [1, 1, 1]));
    const p = points.map(a => v3(a).applyMatrix4(m));
    const tris = [];
    for (const f of faces) for (let i = 2; i < f.length; i++) tris.push([f[0], f[i - 1], f[i]]);
    let volume = 0;
    const middle = p.reduce((s, a) => s.add(a), new Vector3()).divideScalar(p.length), a = new Vector3(), b = new Vector3(), c = new Vector3();
    for (const t of tris) volume += a.subVectors(p[t[0]], middle).dot(b.subVectors(p[t[1]], middle).cross(c.subVectors(p[t[2]], middle)));
    // Something flat has no inside: it keeps the winding it came with.
    if (volume < -1e-9) for (const t of tris) t.reverse();
    this.parts.push({ color, tip: o.tip, mat: o.mat ?? MATTE, bone: this.bone, p, tris, middle, flat: o.flat, jitter: o.jitter ?? .05, gear: this.wearing || 0, smooth: this.fine && !o.facets, paint: o.paint && points.map((a, i) => o.paint(...a, i)) });
    return this;
  }
  // Rings stacked up the y axis: [y, half width, half depth, x, z].
  loft(color, rings, o = {}) {
    const wide = this.fine && !o.facets ? Math.max(...rings.map(r => Math.max(r[1], r[2] ?? r[1]))) : 0;
    if (wide > .055 && !o.edgy) rings = through(rings.map(([y, rx, rz = rx, x = 0, z = 0]) => [y, rx, rz, x, z])).map(r => [r[0], Math.max(.002, r[1]), Math.max(.002, r[2]), r[3], r[4]]);
    const n = wide ? o.sides || sides(wide) : o.n || 8, square = o.square ?? 1, turn = o.turn ?? .5, p = [], f = [];
    for (const [y, rx, rz = rx, x = 0, z = 0] of rings) for (let i = 0; i < n; i++) {
      const a = (i + turn) / n * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), pow = w => Math.sign(w) * Math.abs(w) ** square;
      p.push([x + rx * pow(s), y, z + rz * pow(c)]);
    }
    for (let r = 1; r < rings.length; r++) for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, k = r * n;
      f.push([k - n + i, k - n + j, k + j], [k - n + i, k + j, k + i]);
    }
    f.push([...Array(n).keys()].reverse(), [...Array(n).keys()].map(i => i + (rings.length - 1) * n));
    return this.add(color, p, f, o);
  }
  // A limb, horn or tail along a path; a radius of 0 closes to a point.
  tube(color, path, radii, o = {}) {
    const thick = this.fine && !o.facets ? Math.max(...[radii].flat()) : 0;
    if (thick > .015 && path.length > 2 && !o.edgy) {
      const way = through(path.map((a, i) => [...a, Array.isArray(radii) ? radii[i] : radii]));
      path = way.map(a => a.slice(0, 3)), radii = way.map(a => Math.max(0, a[3]));
    }
    const n = thick ? o.sides || sides(thick) : o.n || 6, pts = path.map(v3), p = [], f = [], wide = o.wide || 1;
    let side = null;
    pts.forEach((at, r) => {
      const d = new Vector3().subVectors(pts[Math.min(r + 1, pts.length - 1)], pts[Math.max(r - 1, 0)]).normalize();
      if (!side) side = o.side ? v3(o.side) : Math.abs(d.x) > .9 ? new Vector3(0, 0, 1) : new Vector3(1, 0, 0);
      side = side.clone().addScaledVector(d, -side.dot(d)).normalize();
      const up = new Vector3().crossVectors(d, side), R = Math.max(1e-4, Array.isArray(radii) ? radii[r] : radii);
      for (let i = 0; i < n; i++) {
        const a = (i + .5) / n * Math.PI * 2;
        p.push(at.clone().addScaledVector(side, Math.cos(a) * R * wide).addScaledVector(up, Math.sin(a) * R).toArray());
      }
    });
    for (let r = 1; r < pts.length; r++) for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, k = r * n;
      f.push([k - n + i, k - n + j, k + j], [k - n + i, k + j, k + i]);
    }
    f.push([...Array(n).keys()].reverse(), [...Array(n).keys()].map(i => i + (pts.length - 1) * n));
    return this.add(color, p, f, o);
  }
  spike(color, from, to, r, o = {}) {
    if (!o.bend) return this.tube(color, [from, to], [r, 0], { n: 5, ...o });
    const mid = from.map((a, i) => (a + to[i]) / 2 + o.bend[i]);
    return this.tube(color, [from, mid, to], [r, r * .62, 0], { n: 5, ...o });
  }
  ball(color, at, size, o = {}) {
    const big = Math.max(...[size].flat()), fine = big < .024 ? 0 : big < .07 ? 1 : big < .15 ? 2 : 3;
    const [points, faces] = sphere(this.fine && !o.facets ? o.fine ?? fine : o.detail ?? 1), rough = o.rough || 0;
    return this.add(color, points.map(a => { const k = 1 + (this.random() - .5) * rough; return a.map(v => v * k); }), faces, { ...o, at, scale: size });
  }
  // A block with worn edges; o.top scales its upper end.
  box(color, at, [w, h, d], o = {}) {
    const c = o.chamfer ?? Math.min(w, h, d) * .16, t = o.top || [1, 1], x = w / 2, z = d / 2, p = [], f = [];
    const ring = (y, ax, az, b) => { for (const [i, j] of [[1, -1], [1, 1], [-1, 1], [-1, -1]]) { const e = i * j > 0; p.push(...(e ? [[i * ax, y, j * (az - b)], [i * (ax - b), y, j * az]] : [[i * (ax - b), y, j * az], [i * ax, y, j * (az - b)]])); } };
    ring(-h / 2, x - c, z - c, c * .5); ring(-h / 2 + c, x, z, c); ring(h / 2 - c, x * t[0], z * t[1], c); ring(h / 2, x * t[0] - c, z * t[1] - c, c * .5);
    for (let r = 1; r < 4; r++) for (let i = 0; i < 8; i++) f.push([(r - 1) * 8 + i, (r - 1) * 8 + (i + 1) % 8, r * 8 + (i + 1) % 8, r * 8 + i]);
    f.push([0, 1, 2, 3, 4, 5, 6, 7].reverse(), [24, 25, 26, 27, 28, 29, 30, 31]);
    return this.add(color, p, f, { ...o, at });
  }
  // A flat outline in x/y given thickness in z. o.puff raises the middle into a
  // ridge (outline must be star-shaped then), which is what makes a blade or ear.
  plate(color, outline, thick, o = {}) {
    const n = outline.length, p = [], f = [], h = thick / 2, puff = o.puff || 0;
    for (const s of [1, -1]) for (const [x, y] of outline) p.push([x, y, s * h]);
    if (puff) {
      const c = o.centre || outline.reduce((s, a) => [s[0] + a[0] / n, s[1] + a[1] / n], [0, 0]);
      p.push([...c, h + puff], [...c, -h - (o.back ?? puff)]);
      for (let i = 0; i < n; i++) f.push([i, (i + 1) % n, 2 * n], [(i + 1) % n + n, i + n, 2 * n + 1]);
    } else for (const [a, b, c] of ShapeUtils.triangulateShape(outline.map(a => new Vector2(...a)), [])) f.push([a, b, c], [c + n, b + n, a + n]);
    // triangulateShape keeps the outline's own direction; the rim has to agree with it.
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push([j, i, i + n], [j, i + n, j + n]); }
    return this.add(color, p, f, o);
  }
  ring(color, at, R, r, o = {}) {
    const fine = this.fine && !o.facets;
    const g = new TorusGeometry(R, r, o.m || (fine ? r < .03 ? 4 : 6 : 5), fine ? o.sides || clamp(Math.round(9 + R * 40), 10, 20) : o.n || 12, o.arc ?? Math.PI * 2), q = g.attributes.position, p = [], f = [];
    for (let i = 0; i < q.count; i++) p.push([q.getX(i), q.getY(i), q.getZ(i)]);
    for (let i = 0; i < g.index.count; i += 3) f.push([g.index.getX(i), g.index.getX(i + 1), g.index.getX(i + 2)]);
    return this.add(color, p, f, { rot: [90, 0, 0], ...o, at });
  }
  gem(color, at, r, h, o = {}) {
    return this.loft(color, [[-h * .42, r * .12], [-h * .08, r], [h * .12, r * .9], [h * .58, r * .06]], { n: 6, mat: GLOW, facets: true, ...o, at });
  }

  // Colour, a vertical gradient, light from above and contact shade from the
  // neighbouring parts, all baked into the vertices: phones pay nothing for it.
  bake(ids = null, ground = true) {
    const parts = ids ? this.parts.filter(p => ids.includes(p.bone)) : this.parts, balls = [];
    // What is not always there casts no shade on what is.
    for (const part of this.parts) if (!part.gear) {
      const q = part.p, m = part.middle, axis = new Vector3();
      let far = 0;
      for (const a of q) { const d = a.distanceToSquared(m); if (d > far) far = d, axis.subVectors(a, m); }
      const long = Math.sqrt(far);
      axis.normalize();
      let wide = 0;
      for (const a of q) { const d = a.clone().sub(m); wide += d.addScaledVector(axis, -d.dot(axis)).length() / q.length; }
      wide = Math.max(wide, .008);
      const count = Math.min(5, Math.max(1, Math.round(long / wide)));
      if (part.mat !== GLOW) for (let i = 0; i < count; i++) balls.push({ part, r: wide * .95, at: m.clone().addScaledVector(axis, count === 1 ? 0 : (i / (count - 1) * 2 - 1) * (long - wide * .8)) });
    }
    const total = parts.reduce((s, p) => s + p.tris.length, 0);
    const corner = new Uint32Array(total * 3), position = new Float32Array(total * 9), normal = new Float32Array(total * 9), color = new Float32Array(total * 12), bone = new Uint8Array(total * 3), gear = new Uint8Array(total);
    const n = new Vector3(), e = new Vector3(), base = new Color(), tip = new Color(), shade = new Color(), cool = new Color(0x26345e), warm = new Color(0xfff0c8), box = new Box3();
    let at = 0, points = 0;
    for (const part of parts) {
      let low = Infinity, high = -Infinity;
      for (const a of part.p) low = Math.min(low, a.y), high = Math.max(high, a.y);
      base.set(part.color); tip.set(part.tip ?? part.color);
      box.setFromPoints(part.p);
      const near = new Float64Array(balls.flatMap(b => b.part !== part && (part.smooth ? box.distanceToPoint(b.at) < b.r * 3.5 : b.at.distanceTo(part.middle) < b.r * 4 + (high - low) + .3) ? [b.at.x, b.at.y, b.at.z, b.r] : []));
      const round = part.smooth && smoothed(part), tones = round && part.p.map(() => 1 + (this.random() - .5) * 2 * part.jitter), done = new Map();
      for (const [face, t] of part.tris.entries()) {
        n.subVectors(part.p[t[2]], part.p[t[1]]).cross(e.subVectors(part.p[t[0]], part.p[t[1]])).normalize();
        const tone = round ? 1 : 1 + (this.random() - .5) * 2 * part.jitter;
        for (const [side, i] of t.entries()) {
          if (round) {
            // Corners with the same place and normal are one point of the mesh.
            n.fromArray(round.normals, (face * 3 + side) * 3);
            const key = ((round.same[i] * 101 + Math.round(n.x * 50) + 50) * 101 + Math.round(n.y * 50) + 50) * 101 + Math.round(n.z * 50) + 50, twin = done.get(key);
            if (twin !== undefined) {
              for (let v = 0; v < 3; v++) position[at * 3 + v] = position[twin * 3 + v], normal[at * 3 + v] = normal[twin * 3 + v];
              for (let v = 0; v < 4; v++) color[at * 4 + v] = color[twin * 4 + v];
              bone[at] = part.bone, corner[at++] = corner[twin];
              continue;
            }
            done.set(key, at);
          }
          corner[at] = points++;
          const a = part.p[i], up = high - low > 1e-5 ? (a.y - low) / (high - low) : 1;
          const j = at * 3, c = at * 4;
          position[j] = a.x; position[j + 1] = a.y; position[j + 2] = a.z;
          normal[j] = n.x; normal[j + 1] = n.y; normal[j + 2] = n.z;
          shade.copy(base).lerp(tip, part.tip != null ? up : 0);
          if (part.paint?.[i]) shade.lerp(tipShade.set(part.paint[i][0]), part.paint[i][1]);
          if (part.mat !== GLOW) {
            let hidden = 0;
            for (let b = 0; b < near.length; b += 4) {
              const x = near[b] - a.x, y = near[b + 1] - a.y, z = near[b + 2] - a.z, r = near[b + 3], facing = n.x * x + n.y * y + n.z * z;
              const far = Math.max(Math.sqrt(x * x + y * y + z * z), r * .8), k = r / far;
              hidden += Math.max(0, facing / far + .15) * k * k;
            }
            if (ground) hidden += Math.max(0, .5 - n.y * .5) * Math.max(0, 1 - a.y / .35) * .4;
            hidden = Math.min(.62, hidden * .5);
            const light = (round ? tones[round.same[i]] : tone) * (.9 + .16 * up + .08 * n.y);
            shade.multiplyScalar(light);
            if (n.y > 0) shade.lerp(warm, n.y * .07);
            shade.lerp(tipShade.copy(shade).multiply(cool), hidden * .55).multiplyScalar(1 - hidden * .55);
          }
          color[c] = shade.r; color[c + 1] = shade.g; color[c + 2] = shade.b; color[c + 3] = part.mat;
          bone[at] = part.bone;
          at++;
        }
        gear[at / 3 - 1] = part.gear;
      }
    }
    return { position, normal, color, bone, gear, corner, count: at };
  }
  // Everything built so far as one still shape, or as one for each bone.
  still(ground = true) {
    const b = this.bake(null, ground), g = this.geometry(b);
    return this.fine ? pick(g, [...b.gear.keys()], b.corner) : g;
  }
  stills() {
    const b = this.bake(), g = this.geometry(b), faces = [...b.gear.keys()];
    return this.bones.map((_, bone) => pick(g, faces.filter(i => b.bone[i * 3] === bone), this.fine && b.corner));
  }
  // Moves the parts added since `from`: for pieces made of many shapes.
  placed(from, at, [rx, ry, rz] = [0, 0, 0], scale = 1) {
    const m = new Matrix4().compose(v3(at), new Quaternion().setFromEuler(new Euler(rx * RAD, ry * RAD, rz * RAD, "YXZ")), new Vector3(scale, scale, scale));
    for (const part of this.parts.slice(from)) { for (const p of part.p) p.applyMatrix4(m); part.middle.applyMatrix4(m); }
    return this;
  }
  geometry(b, scale = 1, shift = [0, 0, 0]) {
    const g = new BufferGeometry();
    for (let i = 0; i < b.position.length; i++) b.position[i] = b.position[i] * scale + shift[i % 3];
    g.setAttribute("position", new BufferAttribute(b.position, 3));
    g.setAttribute("normal", new BufferAttribute(b.normal, 3));
    g.setAttribute("color", new BufferAttribute(b.color, 4));
    return g;
  }

  // A tower: one still mesh, and one small mesh for each joint that moves.
  // moves: {Fire: {seconds, joint: {t|r|s: [[time, x, y, z], ...]}}, Idle: ...};
  // turns in degrees, everything added to (or, for s, times) the joint's rest.
  tower(name, moves) {
    const root = new Group(), nodes = [], clips = [];
    let triangles = 0;
    root.name = name;
    this.bones.forEach((j, i) => {
      const mine = this.parts.some(p => p.bone === i), parent = this.bones.findIndex(b => b.name === j.parent);
      let node;
      if (mine) {
        const b = this.bake([i]);
        node = new Mesh(this.geometry(b, 1, j.at.map(a => -a)), unitMaterial());
        // Whatever never stops moving stays out of the shadow map, or it would redraw every frame.
        node.castShadow = !j.light; node.receiveShadow = true;
        triangles += b.count / 3;
      } else node = new Group();
      node.name = j.name;
      node.position.set(...j.at);
      if (parent >= 0) node.position.sub(v3(this.bones[parent].at));
      nodes.push(node);
      (parent >= 0 ? nodes[parent] : root).add(node);
    });
    for (const [clip, { seconds, ...parts }] of Object.entries(moves)) {
      const tracks = [], q = new Quaternion();
      for (const [joint, move] of Object.entries(parts)) {
        const rest = nodes[this.bones.findIndex(b => b.name === joint)].position, times = k => move[k].map(a => a[0]);
        if (move.t) tracks.push(new VectorKeyframeTrack(joint + ".position", times("t"), move.t.flatMap(([, x, y, z]) => [rest.x + x, rest.y + y, rest.z + z])));
        if (move.r) tracks.push(new QuaternionKeyframeTrack(joint + ".quaternion", times("r"), move.r.flatMap(([, x, y, z]) => turn([x, y, z], q).toArray())));
        if (move.s) tracks.push(new VectorKeyframeTrack(joint + ".scale", times("s"), move.s.flatMap(([, x, y = x, z = x]) => [x, y, z])));
      }
      clips.push(new AnimationClip(name + "|" + clip, seconds, tracks));
    }
    return { root, clips, skinned: false, triangles };
  }

  // One skinned mesh standing on the ground, `height` tall, with its clips.
  // With gear it stands there bare; dress(levels) gives the shape of another look.
  creature(name, height, motion) {
    const b = this.bake(), bare = this.wears({});
    let low = Infinity, high = -Infinity;
    for (let i = 1; i < b.position.length; i += 3) if (bare[b.gear[Math.floor(i / 9)]]) low = Math.min(low, b.position[i]), high = Math.max(high, b.position[i]);
    const scale = height / (high - low), g = this.geometry(b, scale, [0, -low * scale, 0]);
    if (b.bone) {
      const index = new Uint16Array(b.count * 4), weight = new Float32Array(b.count * 4);
      for (let i = 0; i < b.count; i++) index[i * 4] = b.bone[i], weight[i * 4] = 1;
      g.setAttribute("skinIndex", new BufferAttribute(index, 4));
      g.setAttribute("skinWeight", new BufferAttribute(weight, 4));
    }
    const rest = new Map(this.bones.map(j => [j.name, new Vector3(j.at[0], j.at[1] - low, j.at[2]).multiplyScalar(scale)]));
    const made = this.bones.map(j => {
      const bone = new Bone();
      bone.name = j.name;
      bone.position.copy(rest.get(j.name));
      if (j.parent) bone.position.sub(rest.get(j.parent));
      return bone;
    });
    this.bones.forEach((j, i) => j.parent && made[this.bones.findIndex(k => k.name === j.parent)].add(made[i]));
    const dress = this.gears.length || this.shares ? this.wardrobe(g, b.gear, (this.fine || this.shares) && b.corner) : null, shape = dress ? dress({}) : g;
    const mesh = new SkinnedMesh(shape, unitMaterial()), root = new Group(), rig = new Group();
    mesh.name = name; rig.name = name + "_rig"; root.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    rig.add(made[0], mesh); root.add(rig);
    root.updateMatrixWorld(true);
    mesh.bind(new Skeleton(made));
    const body = new Rig(this.bones, made, rest, scale, shape, dress ? shape.attributes.skinIndex.array.filter((_, i) => i % 4 === 0) : b.bone);
    return { root, clips: motion(body), stride: body.stride, skinned: true, dress, triangles: (shape.index || shape.attributes.position).count / 3 };
  }
  // Which gear is worn at a look; 0 is the body itself.
  wears(levels) {
    const fits = ([what, when]) => what === "spell" ? (levels.spell || null) === when :
      Array.isArray(when) ? (levels[what] || 0) >= when[0] && (levels[what] || 0) <= when[1] : (levels[what] || 0) >= when;
    return [true, ...this.gears.map(all => all.every(fits))];
  }
  // One shape for each look asked for; the least used go when there are many.
  // `corner` numbers the points that triangles share, which a phone then works out only once.
  wardrobe(whole, gear, corner) {
    const made = new Map();
    return levels => {
      const worn = this.wears(levels), key = worn.map(Number).join("");
      let g = made.get(key);
      if (!g) {
        const keep = [];
        gear.forEach((id, i) => worn[id] && keep.push(i));
        g = pick(whole, keep, corner);
        g.computeBoundingBox();
      }
      made.delete(key), made.set(key, g);
      if (made.size > WARDROBE) { const [oldest, shape] = made.entries().next().value; made.delete(oldest), shape.dispose(); }
      return g;
    };
  }
}
// The points and faces of a ball, worked out once for each level of detail.
const spheres = [];
function sphere(detail) {
  if (spheres[detail]) return spheres[detail];
  const q = new IcosahedronGeometry(1, detail).attributes.position, points = [], faces = [], seen = new Map();
  for (let i = 0; i < q.count; i++) {
    const at = [q.getX(i), q.getY(i), q.getZ(i)], key = at.map(a => a.toFixed(3)).join();
    if (!seen.has(key)) seen.set(key, points.push(at) - 1);
    if (i % 3 === 0) faces.push([]);
    faces[faces.length - 1].push(seen.get(key));
  }
  return spheres[detail] = [points, faces];
}
// The triangles in `keep` as a shape of their own.
function pick(whole, keep, corner) {
  const g = new BufferGeometry();
  if (corner) {
    const point = new Int32Array(corner.length).fill(-1), index = [], first = [];
    for (const i of keep) for (let c = i * 3; c < i * 3 + 3; c++) {
      if (point[corner[c]] < 0) point[corner[c]] = first.push(c) - 1;
      index.push(point[corner[c]]);
    }
    keep = first;
    g.setIndex(new BufferAttribute(new Uint16Array(index), 1));
  }
  for (const [name, a] of Object.entries(whole.attributes)) {
    const n = a.itemSize * (corner ? 1 : 3), out = new a.array.constructor(keep.length * n);
    keep.forEach((from, to) => { for (let i = 0; i < n; i++) out[to * n + i] = a.array[from * n + i]; });
    g.setAttribute(name, new BufferAttribute(out, a.itemSize, a.normalized));
  }
  return g;
}
const tipShade = new Color(), WARDROBE = 24, CREASE = Math.cos(50 * RAD);
// The normal at each corner of a part's triangles: the big faces around it count most, so
// a worn edge rounds off while the flat of a plank stays flat.
function smoothed({ p, tris }) {
  const places = new Map(), spot = v => Math.round(v * 1e4) + 1e5, around = p.map(() => []);
  const same = p.map((a, i) => { const key = (spot(a.x) * 2e5 + spot(a.y)) * 2e5 + spot(a.z); return places.has(key) ? places.get(key) : (places.set(key, i), i); });
  const faces = new Float64Array(tris.length * 3), units = new Float64Array(tris.length * 3), normals = new Float64Array(tris.length * 9), n = new Vector3(), e = new Vector3();
  tris.forEach((t, f) => {
    n.subVectors(p[t[2]], p[t[1]]).cross(e.subVectors(p[t[0]], p[t[1]]));
    faces[f * 3] = n.x, faces[f * 3 + 1] = n.y, faces[f * 3 + 2] = n.z;
    n.normalize();
    units[f * 3] = n.x, units[f * 3 + 1] = n.y, units[f * 3 + 2] = n.z;
    for (const i of t) around[same[i]].push(f * 3);
  });
  tris.forEach((t, face) => t.forEach((i, side) => {
    const f = face * 3, x = units[f], y = units[f + 1], z = units[f + 2];
    n.set(0, 0, 0);
    for (const o of around[same[i]]) if (x * units[o] + y * units[o + 1] + z * units[o + 2] > CREASE) n.x += faces[o], n.y += faces[o + 1], n.z += faces[o + 2];
    n.lengthSq() ? n.normalize() : n.set(x, y, z);
    const at = (f + side) * 3;
    normals[at] = n.x, normals[at + 1] = n.y, normals[at + 2] = n.z;
  }));
  return { same, normals };
}

// Turns pose functions into clips. A pose is {bone: [rx, ry, rz, px, py, pz, s]}
// in degrees and model units, added to the rest pose.
export class Rig {
  constructor(joints, bones, rest, scale, geometry, owner) {
    Object.assign(this, { joints, bones, rest, scale });
    // The outermost points of each bone, enough to set a falling body down on the ground.
    this.hull = joints.map(() => []);
    const p = geometry.attributes.position, ways = [];
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) if (x || y || z) ways.push([x, y, z]);
    const best = joints.map(() => ways.map(() => [-Infinity, 0]));
    for (let i = 0; i < p.count; i++) ways.forEach((w, k) => {
      const d = p.getX(i) * w[0] + p.getY(i) * w[1] + p.getZ(i) * w[2], b = best[owner[i]][k];
      if (d > b[0]) b[0] = d, b[1] = i;
    });
    best.forEach((list, j) => {
      for (const i of new Set(list.filter(b => b[0] > -Infinity).map(b => b[1]))) this.hull[j].push(new Vector3().fromBufferAttribute(p, i).sub(rest.get(joints[j].name)));
    });
  }
  at(name) { return this.rest.get(name); }
  lowest(pose) {
    const world = [], q = new Quaternion(), m = new Matrix4(), v = new Vector3();
    let low = Infinity;
    this.joints.forEach((j, i) => {
      const a = pose[j.name] || [], own = this.rest.get(j.name).clone();
      if (j.parent) own.sub(this.rest.get(j.parent));
      own.add(v.set(a[3] || 0, a[4] || 0, a[5] || 0).multiplyScalar(this.scale));
      const s = a[6] ?? 1;
      m.compose(own, turn(a, q), new Vector3(s, a[7] ?? s, s));
      world[i] = j.parent ? world[this.joints.findIndex(k => k.name === j.parent)].clone().multiply(m) : m.clone();
      for (const h of this.hull[i]) low = Math.min(low, v.copy(h).applyMatrix4(world[i]).y);
    });
    return low;
  }
  clip(name, times, poses) {
    const tracks = [], q = new Quaternion(), used = new Set(poses.flatMap(p => Object.keys(p)));
    for (const j of this.joints) if (used.has(j.name)) {
      const base = this.rest.get(j.name).clone(), turns = [], moves = [], sizes = [];
      if (j.parent) base.sub(this.rest.get(j.parent));
      let moved = false, sized = false;
      for (const pose of poses) {
        const a = pose[j.name] || [];
        turns.push(...turn(a, q).toArray());
        moves.push(base.x + (a[3] || 0) * this.scale, base.y + (a[4] || 0) * this.scale, base.z + (a[5] || 0) * this.scale);
        const s = a[6] ?? 1;
        sizes.push(s, a[7] ?? s, s);
        moved ||= !!(a[3] || a[4] || a[5]); sized ||= s !== 1 || a[7] !== undefined;
      }
      tracks.push(new QuaternionKeyframeTrack(j.name + ".quaternion", times, turns));
      // Every clip carries what another clip of the same rig may have moved.
      if (moved || !j.parent || j.name === "hips") tracks.push(new VectorKeyframeTrack(j.name + ".position", times, moves));
      if (sized) tracks.push(new VectorKeyframeTrack(j.name + ".scale", times, sizes));
    }
    return new AnimationClip(name, times[times.length - 1], tracks);
  }
  loop(name, seconds, pose, steps = 16) {
    const times = [], poses = [];
    for (let i = 0; i <= steps; i++) times.push(i / steps * seconds), poses.push(pose(i % steps / steps));
    return this.clip(name, times, poses);
  }
  // Two-bone legs whose planted foot travels backwards at exactly the pace the
  // body goes forwards, so nothing slides. t is the leg's own phase.
  leg(pose, side, t, { step, lift, duty, drop = 0, toe = 24, x = 0 }) {
    const H = this.at("leg" + side), K = this.at("shin" + side), A = this.at("foot" + side), s = this.scale;
    const stand = t < duty, u = stand ? t / duty : (t - duty) / (1 - duty), ease = u * u * (3 - 2 * u);
    const z = (stand ? .5 - u : -.5 + ease) * step * s, y = stand ? 0 : Math.sin(Math.PI * u) * lift * s;
    this.reach(pose, side, A.z + z, A.y + y, drop, stand ? 0 : Math.sin(Math.PI * Math.min(1, u * 1.35)) * toe * (u < .62 ? 1 : -.4), x);
  }
  reach(pose, side, footZ, footY, drop = 0, pitch = 0, splay = 0) {
    const H = this.at("leg" + side), K = this.at("shin" + side), A = this.at("foot" + side);
    const a = Math.hypot(K.y - H.y, K.z - H.z), b = Math.hypot(A.y - K.y, A.z - K.z);
    const y = footY - (H.y - drop * this.scale), z = footZ - H.z, D = Math.min(Math.hypot(y, z), (a + b) * .999);
    const aim = Math.atan2(z, -y), bend = Math.acos(Math.min(1, Math.max(-1, (a * a + D * D - b * b) / (2 * a * D))));
    const thigh = aim + bend, ky = -Math.cos(thigh) * a, kz = Math.sin(thigh) * a, ty = -Math.cos(aim) * D, tz = Math.sin(aim) * D;
    const shin = Math.atan2(tz - kz, -(ty - ky)), rest = (P, Q) => Math.atan2(Q.z - P.z, -(Q.y - P.y));
    const r1 = -(thigh - rest(H, K)) / RAD, r2 = -(shin - rest(K, A)) / RAD - r1;
    pose["leg" + side] = [r1, 0, splay]; pose["shin" + side] = [r2, 0, 0]; pose["foot" + side] = [-r1 - r2 + pitch, 0, -splay];
  }
  // Arms that walk too, and legs under hips that move: turns the first two joints of `limb` until
  // the third is at `to`, however the body leans, and holds that one level but for `pitch`.
  plant(pose, side, to, pitch = 0, limb = ["arm", "fore", "hand"]) {
    const [first, second, end] = limb.map(name => name + side), S = this.at(first), upper = this.at(second).clone().sub(S), lower = this.at(end).clone().sub(this.at(second));
    const m = new Matrix4(), a = new Quaternion(), b = new Quaternion(), v = new Vector3(), r = [0, 0, 0];
    let at = new Vector3();
    for (const name of limb[0] === "leg" ? ["root", "hips"] : ["root", "hips", "chest"]) {
      const p = pose[name] || [], own = this.at(name).clone().sub(at);
      at = this.at(name);
      m.multiply(new Matrix4().compose(own.add(v.set(p[3] || 0, p[4] || 0, p[5] || 0).multiplyScalar(this.scale)), turn(p, a), v.set(1, 1, 1)));
    }
    const goal = to.clone().applyMatrix4(m.clone().invert()).sub(S.clone().sub(at)), long = upper.length() + lower.length();
    goal.clampLength(0, long * .995);
    const miss = ([x, z, bend]) => lower.clone().applyQuaternion(turn([bend, 0, 0], b)).add(upper).applyQuaternion(turn([x, 0, z], a)).sub(goal);
    for (let i = 0; i < 12; i++) {
      const e = miss(r), [x, z, bend] = [0, 1, 2].map(k => miss(r.map((w, j) => w + (j === k ? .5 : 0))).sub(e).multiplyScalar(2)), det = x.dot(v.crossVectors(z, bend));
      if (e.length() < 1e-4 * long || Math.abs(det) < 1e-12) break;
      const step = [e.dot(v.crossVectors(z, bend)), e.dot(v.crossVectors(bend, x)), e.dot(v.crossVectors(x, z))];
      step.forEach((d, k) => r[k] -= Math.max(-25, Math.min(25, d / det)));
    }
    const level = new Quaternion().setFromRotationMatrix(m).multiply(turn([r[0], 0, r[1]], a)).multiply(turn([r[2], 0, 0], b)).invert().multiply(turn([pitch, 0, 0], a));
    const e = new Euler().setFromQuaternion(level, "YXZ");
    pose[first] = [r[0], 0, r[1]]; pose[second] = [r[2], 0, 0]; pose[end] = [e.x / RAD, e.y / RAD, e.z / RAD];
  }
  // Holds the lowest point of every key at the ground while `root` tumbles.
  settle(keys, float = 0) {
    for (const [, pose] of keys) {
      const r = pose.root ||= [0, 0, 0, 0, 0, 0];
      while (r.length < 6) r.push(0);
      const gap = this.lowest(pose) / this.scale;
      r[4] -= gap - float - (pose.hop || 0);
      delete pose.hop;
    }
    return this.clip("Death", keys.map(k => k[0]), keys.map(k => k[1]));
  }
}
const euler = new Euler();
function turn(a, q) {
  return q.setFromEuler(euler.set((a[0] || 0) * RAD, (a[1] || 0) * RAD, (a[2] || 0) * RAD, "YXZ"));
}

// Walk, idle and death for anything with two legs. `speed` is how fast it has
// to cover ground at its own scale; the step length then sets the rhythm.
export function biped(o) {
  return rig => {
    const { speed, step = .5, duty = .6, lift = .1, bob = .025, sway = .02, lean = 6, twist = 7, roll = 3, swing = 26, arms = {}, crouch = .02, nod = 3, look = 12, extra, idle = 2.4, death = "back" } = o;
    // The ground speed its feet are made for; the game plays the walk faster or slower to match.
    rig.stride = speed;
    const T = step * rig.scale / (duty * speed), wave = (t, k = 0) => Math.sin((t + k) * Math.PI * 2);
    const hold = side => ({ arm: [0, 0, 0], fore: [-18, 0, 0], swing: 1, ...(arms.both || {}), ...(arms[side] || {}) });
    const has = new Set(rig.joints.map(j => j.name));
    const pose = (t, k, still) => {
      const p = {}, drop = crouch + (still ? .006 * (1 + wave(t)) : bob * (.5 + .5 * Math.cos(t * Math.PI * 4 + .5)));
      p.root = [0, 0, 0, 0, 0, 0];
      p.hips = [0, 0, 0, still ? 0 : -sway * wave(t, .05), -drop, 0];
      for (const [s, side] of [[1, "L"], [-1, "R"]]) {
        const phase = (t + (s > 0 ? 0 : .5)) % 1;
        if (still) rig.reach(p, side, rig.at("foot" + side).z + (s > 0 ? .03 : -.03) * rig.scale, rig.at("foot" + side).y, drop);
        else rig.leg(p, side, phase, { step, lift, duty, drop });
        const h = hold(side), w = still ? wave(t, .1 * s) * 2.5 : Math.sin((phase + duty / 2 - .5) * Math.PI * 2 + 1.57) * swing * h.swing * k;
        p["arm" + side] = [h.arm[0] + w, h.arm[1], (h.arm[2] + (still ? wave(t) * 1.5 : 0)) * s];
        if (has.has("fore" + side)) p["fore" + side] = [h.fore[0] - Math.max(0, -w) * .5, h.fore[1] * s, h.fore[2] * s];
      }
      p.chest = [lean + (still ? wave(t) * 1.4 : Math.cos(t * Math.PI * 4) * 1.6), still ? 0 : -twist * Math.cos(t * Math.PI * 2 - .4), still ? 0 : roll * wave(t, .05)];
      p.head = [-lean * .7 - look + (still ? wave(t, -.12) * 2 : Math.cos(t * Math.PI * 4 - .9) * nod), still ? wave(t, .3) * 7 : twist * .7 * Math.cos(t * Math.PI * 2 - .4), still ? 0 : -roll * .7 * wave(t, .05)];
      extra?.(p, t, wave, still);
      return p;
    };
    return [rig.loop("Walk", T, t => pose(t, 1, false)), rig.loop("Idle", idle, t => pose(t, 0, true), 12), (DEATHS[death] || death)(rig, pose(0, 0, true), o)];
  };
}
// The legless: drifts on the spot in Idle, leans into it in Walk, and in Death
// sinks into its own cloth.
export function floater({ seconds = 1.6, idle = 2.6, lean = 14, extra, arms = {}, look = 8, high = .05 }) {
  return rig => {
    const wave = (t, k = 0) => Math.sin((t + k) * Math.PI * 2);
    const pose = (t, still) => {
      const p = { root: [0, 0, 0, 0, high + wave(t) * .03, 0], hips: [still ? 0 : lean * .4, 0, wave(t, .25) * 2], chest: [still ? 2 : lean, wave(t, .1) * 4, 0], head: [(still ? 0 : -lean) - look + wave(t, .3) * 3, wave(t, .55) * 6, 0] };
      for (const [s, side] of [[1, "L"], [-1, "R"]]) {
        const h = { arm: [0, 0, 0], fore: [-20, 0, 0], ...(arms[side] || arms.both || {}) };
        p["arm" + side] = [h.arm[0] + wave(t, .2 * s) * 7, h.arm[1] * s, (h.arm[2] + wave(t, .1) * 3) * s];
        p["fore" + side] = [h.fore[0] + wave(t, .35 + .1 * s) * 6, h.fore[1] * s, h.fore[2] * s];
      }
      extra?.(p, t, wave, still);
      return p;
    };
    const p = pose(0, true);
    return [rig.loop("Walk", seconds, t => pose(t, false)), rig.loop("Idle", idle, t => pose(t, true), 12), rig.settle([
      [0, add(p, {})],
      [.16, add(p, { root: [-10, 0, 0], chest: [-14, 0, 0], head: [-22, 0, 0], armL: [-60, 0, 50], armR: [-60, 0, -50], hop: .16 })],
      [.42, add(p, { root: [-14, 30, 0], hips: [0, 0, 0, 0, 0, 0, 1.12, .8], chest: [10, 0, 0], head: [20, 0, 0], armL: [-40, 0, 80], armR: [-40, 0, -80], hop: .08 })],
      [.7, add(p, { root: [10, 60, 0], hips: [0, 0, 0, 0, 0, 0, 1.3, .3], chest: [24, 0, 0], head: [16, 10, 0], armL: [-20, 0, 60], armR: [-20, 0, -60] })],
      [.95, add(p, { root: [10, 64, 0], hips: [0, 0, 0, 0, 0, 0, 1.4, .14], chest: [26, 0, 0], head: [16, 12, 0], armL: [-14, 0, 60], armR: [-14, 0, -60] })]
    ])];
  };
}
const add = (p, more) => {
  const out = {};
  for (const k of new Set([...Object.keys(p), ...Object.keys(more)])) {
    if (k === "hop") { out.hop = more.hop; continue; }
    const a = p[k] || [], b = more[k] || [];
    out[k] = Array.from({ length: Math.max(a.length, b.length) }, (_, i) => i > 5 ? b[i] ?? a[i] ?? 1 : (a[i] || 0) + (b[i] || 0));
  }
  return out;
};
export { add as addPose };
const DEATHS = {
  // Knocked back off its feet, one small bounce, limbs come to rest apart.
  back(rig, p, { heavy = 1, rest = {} }) {
    const flat = { legL: [-12, 0, 7], legR: [-4, 0, -9], shinL: [20, 0, 0], shinR: [8, 0, 0], armL: [6, 0, 62], armR: [12, 0, -56], head: [-6, 24, 0], chest: [-8, 0, 0], ...rest };
    const k = heavy;
    return rig.settle([
      [0, add(p, {})],
      [.12 * k, add(p, { chest: [-16, 8, 0], head: [-14, 0, 0], armL: [-34, 0, 24], armR: [-26, 0, -30], root: [-6, 0, 0, 0, 0, -.02] })],
      [.3 * k, add(p, { root: [-34, 4, 0, 0, 0, .06], chest: [-8, 0, 0], armL: [-70, 0, 40], armR: [-60, 0, -44], legL: [-26, 0, 0], shinL: [30, 0, 0], head: [16, 0, 0], hop: .05 })],
      [.48 * k, add(p, { ...flat, root: [-86, 6, 0, 0, 0, .3], head: [-14, 10, 0], armL: [-30, 0, 70], armR: [-24, 0, -66], legL: [-34, 0, 4], legR: [-22, 0, -4] })],
      [.58 * k, add(p, { ...flat, root: [-84, 6, 0, 0, 0, .32], hop: .05 / k, legL: [-26, 0, 6] })],
      [.7 * k, add(p, { ...flat, root: [-90, 7, 0, 0, 0, .33] })],
      [.95 * k, add(p, { ...flat, root: [-90, 7, 0, 0, 0, .33] })]
    ]);
  },
  // Knees go first, then the whole weight comes down on its front.
  front(rig, p, { heavy = 1, rest = {} }) {
    const kneel = { legL: [-52, 0, 4], shinL: [112, 0, 0], footL: [20, 0, 0], legR: [-44, 0, -4], shinR: [104, 0, 0], footR: [20, 0, 0] };
    const flat = { legL: [6, 0, 8], legR: [4, 0, -10], shinL: [10, 0, 0], shinR: [22, 0, 0], armL: [-96, 0, 34], armR: [-70, 0, -40], head: [-10, 30, 0], ...rest };
    const k = heavy;
    return rig.settle([
      [0, add(p, {})],
      [.14 * k, add(p, { chest: [-10, -6, 0], head: [-16, 0, 0], armL: [-10, 0, 16], armR: [-10, 0, -16] })],
      [.36 * k, add(p, { ...kneel, chest: [14, 0, 0], head: [22, 0, 0], armL: [-8, 0, 12], armR: [-4, 0, -12] })],
      [.5 * k, add(p, { ...kneel, root: [18, 0, 0], chest: [16, 0, 0], head: [16, 0, 0], armL: [-40, 0, 20], armR: [-30, 0, -20] })],
      [.7 * k, add(p, { ...flat, root: [84, -4, 0, 0, 0, -.34] })],
      [.79 * k, add(p, { ...flat, root: [83, -4, 0, 0, 0, -.35], hop: .035 / k })],
      [.88 * k, add(p, { ...flat, root: [88, -4, 0, 0, 0, -.36] })],
      [1.1 * k, add(p, { ...flat, root: [88, -4, 0, 0, 0, -.36] })]
    ]);
  }
};
