// Lays out the forest round the board: what grows where, the floor's litter,
// the mist, and the sparks and fireflies in the air. The shapes come from
// models/scenery.js.
import { BufferAttribute, BufferGeometry, Color, DataTexture, Euler, Group, InstancedMesh, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, PlaneGeometry, Quaternion, RepeatWrapping, ShaderMaterial, SRGBColorSpace, Vector3 } from "../vendor/three/three.module.js";
import { loaded } from "../models/models.js";
import { CASTS, SWAYS, FIRES, taken } from "../models/scenery.js";
import { cliffFoot, cliffHeight } from "../models/cliff.js";
import { seededRandom } from "../rules/grid.js";
import { blow } from "./wind.js";

// What the woods fade into, and so what lies past the last tree.
export const MIST = 0x4b6e6c;
// How far a piece reaches at size 1, so that nothing grows into the board or a gate.
const REACH = { "tree-pine": 1, "tree-fir": 1.05, "tree-far": 1.05, stump: .5, log: 1.05, bush: .55, fern: .45, tuft: .26, mushrooms: .32, "rock-moss": .65, pebbles: .26 };
// The edge of the woods, by hand: young pines down the sides, set back so that no
// crown or shadow falls on the board, and what lies between them.
const EDGE = [
  ["tree-pine", -7.5, -6.6, .8], ["tree-pine", -7.6, -3.2, .74], ["tree-pine", -7.7, .7, .82], ["tree-pine", -7.55, 4.3, .72], ["tree-pine", -7.7, 7.2, .85],
  ["tree-pine", 8.1, -6, .85], ["tree-pine", 7.9, -2.3, .72], ["tree-pine", 8.2, 1.9, .86], ["tree-pine", 7.9, 5.6, .74], ["tree-pine", 7.9, 8.4, .82],
  ["tree-pine", -7.1, 10.9, .8], ["tree-pine", 7.3, 10.9, .84],
  // Along the top of the cliff.
  ["tree-pine", -8.3, -10.5, .8], ["tree-pine", -6.6, -10.75, .9], ["tree-fir", -5, -11.4, .9], ["tree-pine", -3.4, -11.1, .8], ["tree-fir", -1.5, -11.9, .9], ["tree-pine", .6, -11.5, .75], ["tree-fir", 2.4, -11.9, 1], ["tree-pine", 4.2, -11, .85], ["tree-fir", 5.8, -11.3, .9], ["tree-pine", 7.3, -10.6, .85], ["tree-pine", 9.1, -10.5, .8],
  // Young ones at its very edge, leaning out into the picture.
  ...[[-12.6, .8], [-10.9, .62], [-9.5, .75], [-7.6, .6], [-5.7, .72], [-4.3, .5], [4.9, .6], [6.3, .75], [8.2, .6], [9.9, .78], [11.6, .62], [13.4, .8]].map(([x, size]) => ["tree-pine", x, cliffFoot(x) - 1.05, size, x, cliffHeight(x) - .45]),
  ["fern", -4.3, -10.9, 1], ["fern", -2.4, -10.95, 1.1], ["fern", -.4, -11, 1], ["fern", 1.6, -11, 1.1], ["fern", 3.2, -10.9, .9], ["fern", 4.9, -10.9, 1.1],
  ["stump", -7.05, -1.2, .9], ["log", -7.4, 2.5, .72, 1.45], ["stump", 7.1, 3.8, 1], ["log", 7.35, -4.3, .75, 1.75], ["stump", 6.9, -7.9, .85], ["log", -7.3, 9.1, .7, .5], ["rock-moss", 7, -.4, .9], ["rock-moss", -7, 6, .85], ["rock-moss", 6.95, 7.2, .8], ["rock-moss", -6.9, -5, .8]
];
// Low plants: how many, and how deep in the forest each starts, in cells from the kerb.
const UNDERGROWTH = [["rock-moss", 12, 1], ["bush", 26, .9], ["fern", 64, .45], ["mushrooms", 7, .5], ["pebbles", 14, .2], ["tuft", 300, .1]];
const SHADE = new Color(0x7f9c94);
const between = (from, to, v) => Math.max(0, Math.min(1, (v - from) / (to - from)));
// How far outside the kerb a point lies.
const depth = (x, z) => Math.max(Math.abs(x) - 5.95, Math.abs(z) - 7.95);

// Too near the edge of the cliff, on top or below, for something that reaches `r`.
const onCliff = (x, z, r) => { const back = cliffFoot(x) - z; return back > -r - .7 && back < 1.75 + r * .3; };

export function surroundings(world) {
  const random = seededRandom(71), scenery = new Group(), library = loaded.get("gd2scenery").root, spots = new Map();
  scenery.name = "forest-surroundings";
  const add = (kind, x, z, size, turn = random() * Math.PI * 2, y = world.groundHeight(x, z) - .03) => (spots.get(kind) || spots.set(kind, []).get(kind)).push([x, y, z, size, turn]);
  const clear = (x, z, r) => !(Math.abs(x) < 5.95 + r && Math.abs(z) < 7.95 + r) && Math.abs(x) > 1.45 + r;
  for (const [kind, x, z, size, turn, y] of EDGE) add(kind, x, z, size, turn, y);
  // The woods behind them, old and close together, to the edge of the widest screen.
  const FAR = world.quality === "high" ? 34 : 24, stems = EDGE.filter(([kind]) => kind.startsWith("tree")).map(([, x, z]) => [x, z]);
  for (let i = 0; i < 9000; i++) {
    const x = (random() * 2 - 1) * FAR, z = random() * 35 - 20, out = depth(x, z), size = .95 + random() * .5 + between(2, 9, out) * .55;
    // A crown leans away from the board on the screen, but its shadow falls west and north.
    if (out < 2.6 + (size - 1) * 1.6 + (x > 6 ? .8 : 0) || (z < 0 && onCliff(x, z, size)) || (Math.abs(x) < 3 && z > 0 && z < 12.4)) continue;
    if (stems.some(([X, Z]) => Math.hypot(X - x, Z - z) < 1 + size * .5)) continue;
    stems.push([x, z]);
    add(out < 4.2 ? "tree-fir" : "tree-far", x, z, size);
  }
  for (const [kind, count, from] of UNDERGROWTH) {
    // A phone sees narrow strips of this, small: it does with fewer.
    let left = Math.round(count * (world.quality === "high" ? 1 : .5));
    for (let i = 0; i < count * 14 && left; i++) {
      // Thicker the deeper in, so the ground beside the board stays quiet.
      const x = (random() * 2 - 1) * 10.5, z = (random() * 2 - 1) * 12, size = .72 + random() * .5, r = REACH[kind] * size;
      if (random() > between(from, from + .9, depth(x, z) - r * .5) || !clear(x, z, r) || onCliff(x, z, r * .5)) continue;
      if (taken.some(b => x > b[0] - r * .6 && x < b[2] + r * .6 && z > b[1] - r * .6 && z < b[3] + r * .6)) continue;
      const apart = kind === "tuft" ? .2 : .4;
      if ([...spots.values()].some(list => list.some(([X, , Z]) => Math.hypot(X - x, Z - z) < apart))) continue;
      add(kind, x, z, size); left--;
    }
  }
  const place = new Matrix4(), turn = new Quaternion(), angles = new Euler(), tint = new Color();
  const plant = library.getObjectByName("tuft").material.clone();
  plant.name = "unit-plant";
  plant.userData.sway = "plant";
  blow(plant, world.portalTime);
  const grow = (kind, list, side = "") => {
    const mesh = new InstancedMesh(library.getObjectByName(kind).geometry, SWAYS.has(kind) ? plant : library.getObjectByName(kind).material, list.length);
    list.forEach(([x, y, z, size, way], i) => {
      turn.setFromEuler(angles.set(0, way, 0));
      mesh.setMatrixAt(i, place.compose(new Vector3(x, y, z), turn, new Vector3(size, size * (.92 + random() * .16), size)));
      mesh.setColorAt(i, tint.setScalar(.9 + random() * .18).lerp(SHADE, between(.6, 3.4, depth(x, z)) * .8));
    });
    mesh.name = "forest-" + kind + side;
    mesh.castShadow = CASTS.has(kind), mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    scenery.add(mesh);
  };
  // The far woods in four parts, so that a phone skips those off its screen.
  const sides = { "-west": ([x]) => x < -9, "-east": ([x]) => x > 9, "-north": ([x, , z]) => Math.abs(x) <= 9 && z < 0, "-south": ([x, , z]) => Math.abs(x) <= 9 && z >= 0 };
  for (const [kind, list] of spots) {
    if (kind !== "tree-far") grow(kind, list);
    else for (const side in sides) { const part = list.filter(sides[side]); if (part.length) grow(kind, part, side); }
  }
  for (const name of ["landmarks", "kerb"]) {
    const mesh = library.getObjectByName(name).clone();
    mesh.name = "forest-" + name;
    mesh.castShadow = mesh.receiveShadow = true;
    scenery.add(mesh);
  }
  scenery.add(motes(world.portalTime, random), mist(world.portalTime, false), mist(world.portalTime, true));
  return scenery;
}

// The litter of the forest floor, as light and dark over the ground's own colour:
// needles and twigs, moss in soft clumps, a few fallen leaves. It repeats without a seam.
export function forestFloor() {
  const n = 512, random = seededRandom(29), tone = new Float32Array(n * n * 3).fill(.8), data = new Uint8Array(n * n * 4);
  const dab = (x, y, rgb, a) => { const i = (((y | 0) + n) % n * n + ((x | 0) + n) % n) * 3; for (let c = 0; c < 3; c++) tone[i + c] += (rgb[c] - tone[i + c]) * a; };
  const blob = (x, y, r, rgb, a) => { for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) { const d = Math.hypot(u, v) / r; if (d < 1) dab(x + u, y + v, rgb, a * (1 - d * d)); } };
  const line = (x, y, way, long, rgb, a) => { for (let t = 0; t < long; t++) dab(x + Math.cos(way) * t, y + Math.sin(way) * t, rgb, a); };
  const at = () => random() * n;
  for (let i = 0; i < 90; i++) blob(at(), at(), 14 + random() * 26 | 0, i % 2 ? [.62, .68, .6] : [.9, .93, .78], .45);
  for (let i = 0; i < 1500; i++) blob(at(), at(), 2 + random() * 3 | 0, i % 2 ? [.6, .72, .5] : [.86, 1, .68], .4);
  for (let i = 0; i < 3800; i++) line(at(), at(), random() * 7, 6 + random() * 9, i % 3 ? [.98, .88, .72] : [.5, .46, .42], .45);
  for (let i = 0; i < 60; i++) line(at(), at(), random() * 7, 22 + random() * 22, [.5, .42, .36], .8);
  for (let i = 0; i < 130; i++) { const x = at(), y = at(), way = random() * 7; for (let t = -4; t <= 4; t++) for (let w = -2; w <= 2; w++) if (Math.abs(w) < 2.4 - Math.abs(t) * .5) dab(x + Math.cos(way) * t - Math.sin(way) * w, y + Math.sin(way) * t + Math.cos(way) * w, i % 2 ? [1, .8, .52] : [.84, .62, .44], .75); }
  for (let i = 0; i < n * n; i++) { for (let c = 0; c < 3; c++) data[i * 4 + c] = Math.min(255, tone[i * 3 + c] * 255); data[i * 4 + 3] = 255; }
  const map = new DataTexture(data, n, n);
  map.colorSpace = SRGBColorSpace; map.wrapS = map.wrapT = RepeatWrapping; map.magFilter = LinearFilter; map.minFilter = LinearMipmapLinearFilter;
  map.generateMipmaps = true; map.anisotropy = 4; map.needsUpdate = true;
  return map;
}

// Mist, never over the board: a low sheet drifting between the trunks, and one
// over everything that swallows the woods towards the edge of the screen.
function mist(time, over) {
  const sheet = new PlaneGeometry(120, 90, 12, 12).rotateX(-Math.PI / 2), index = [], at = sheet.attributes.position;
  // Nothing to blend over the board: leave the middle out.
  for (let i = 0; i < sheet.index.count; i += 3) {
    const corners = [0, 1, 2].map(j => sheet.index.getX(i + j));
    if (corners.some(j => Math.abs(at.getX(j)) > 1 || Math.abs(at.getZ(j)) > 8)) index.push(...corners);
  }
  sheet.setIndex(index);
  const mesh = new Mesh(sheet, new ShaderMaterial({
    uniforms: { portalTime: time, tone: { value: new Color(MIST) } },
    transparent: true, depthWrite: false, depthTest: !over,
    vertexShader: `varying vec2 at;
      void main() { at=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `uniform float portalTime; uniform vec3 tone; varying vec2 at;
      void main() {
        vec2 away=max(abs(at)-vec2(6.0,8.0),0.0);
        float d=length(away);
        if (d<=0.6) discard;
        ${over ? "float a=smoothstep(3.5,18.0,d)*0.97;" : `vec2 p=at*0.34+vec2(portalTime*0.05,portalTime*0.02);
        float drift=sin(p.x+sin(p.y*1.3+portalTime*0.07)*1.6)*sin(p.y*0.9+sin(p.x*0.8)*1.3)+0.5*sin(p.x*2.3-p.y*1.7+portalTime*0.11);
        float a=smoothstep(0.6,4.5,d)*clamp(0.2+drift*0.2,0.0,0.45);`}
        gl_FragColor=vec4(tone${over ? "" : "*1.35"},a);
        #include <colorspace_fragment>
      }`
  }));
  mesh.name = over ? "forest-mist-far" : "forest-mist";
  mesh.position.y = over ? 0 : .7;
  mesh.renderOrder = over ? 7 : 6;
  return mesh;
}

// Every spark, puff and firefly is one quad of a single mesh, on a loop of
// its own: born at `position`, carried by `drift` and `fall`, gone at the end.
function motes(time, random) {
  const list = [], spread = r => (random() * 2 - 1) * r;
  // colours: from, to; solid: 0 adds light, 1 covers what is behind it
  const add = (at, drift, fall, from, to, speed, sizes, wobble, solid) => list.push({ at, drift, fall, from: new Color(from), to: new Color(to), life: [random(), speed * (.8 + random() * .4), ...sizes], wobble, solid });
  for (const [x, y, z, s] of FIRES) {
    for (let i = 0; i < 6; i++) add([x + spread(.14 * s), y, z + spread(.12 * s)], [spread(.1), .85 * s, spread(.08)], 0, 0xffa030, 0xe02a08, 1.5, [.27 * s, .05], .05, .15);
    for (let i = 0; i < 2; i++) add([x + spread(.15), y + .2, z], [spread(.5), 1.7, spread(.4)], 0, 0xffd060, 0xff3a0a, .6, [.04, .02], .2, 0);
    add([x, y + .5 * s, z], [.35, 1.6, -.15], 0, 0x4a4048, 0x7d7480, .32, [.12, .42], .1, .5);
  }
  // Dust hanging in the torchlight at the mouth of the cave.
  for (let i = 0; i < 14; i++) add([spread(1.3), .1 + random() * 1.2, -8.1 + random() * .7], [spread(.4), .25 + random() * .3, .3 + random() * .5], 0, 0xffd9a0, 0xb07a48, .2, [.03 + random() * .02, .02], .2, .1);
  for (let i = 0; i < 26; i++) add([(i % 2 ? 1 : -1) * (6.2 + random() * 1.8), .05 + random() * .6, -3 + random() * 11], [spread(.8), .4 + random() * .4, spread(.8)], 0, 0xfff3b0, 0xffd870, .13, [.03, .035], .3, .2);
  const count = list.length, sizes = { position: 3, drift: 3, from: 3, to: 3, life: 4, corner: 4, fall: 1 }, data = {}, geometry = new BufferGeometry(), index = [];
  for (const name in sizes) geometry.setAttribute(name, new BufferAttribute(data[name] = new Float32Array(count * 4 * sizes[name]), sizes[name]));
  list.forEach((m, i) => {
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach((corner, j) => {
      const v = i * 4 + j;
      data.position.set(m.at, v * 3); data.drift.set(m.drift, v * 3); data.from.set(m.from.toArray(), v * 3); data.to.set(m.to.toArray(), v * 3);
      data.life.set(m.life, v * 4); data.corner.set([...corner, m.wobble, m.solid], v * 4); data.fall[v] = m.fall;
    });
    index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  geometry.setIndex(index);
  const mesh = new Mesh(geometry, new ShaderMaterial({
    uniforms: { portalTime: time },
    transparent: true, premultipliedAlpha: true, depthWrite: false,
    vertexShader: `uniform float portalTime; attribute vec3 drift; attribute vec3 from; attribute vec3 to; attribute vec4 life; attribute vec4 corner; attribute float fall;
      varying vec2 spot; varying vec3 hue; varying vec2 power;
      void main() {
        float t=fract(portalTime*life.y+life.x);
        vec3 at=position+drift*t+vec3(0.0,fall*t*t,0.0);
        at.xz+=vec2(sin(t*9.0+life.x*40.0),cos(t*7.0+life.x*60.0))*corner.z*t;
        vec4 eye=modelViewMatrix*vec4(at,1.0);
        eye.xy+=corner.xy*mix(life.z,life.w,t);
        gl_Position=projectionMatrix*eye;
        spot=corner.xy;
        float fade=smoothstep(0.0,0.12,t)*(1.0-smoothstep(0.55,1.0,t));
        hue=mix(from,to,t);
        power=vec2(fade,corner.w*fade);
      }`,
    fragmentShader: `varying vec2 spot; varying vec3 hue; varying vec2 power;
      void main() {
        float a=smoothstep(1.0,0.25,length(spot));
        gl_FragColor=vec4(hue,1.0);
        #include <colorspace_fragment>
        gl_FragColor=vec4(gl_FragColor.rgb*power.x,power.y)*a;
      }`
  }));
  mesh.name = "forest-motes";
  mesh.renderOrder = 8;
  mesh.frustumCulled = false;
  return mesh;
}
