// Lays out the island round the board: what grows where, and the sparks,
// smoke and petals in the air. The shapes come from models/scenery.js.
import { BufferAttribute, BufferGeometry, Color, Euler, Group, InstancedMesh, Matrix4, Mesh, Quaternion, ShaderMaterial, Vector3 } from "../vendor/three/three.module.js";
import { loaded } from "../models/models.js";
import { CASTS, SWAYS, FIRES, FOUNTAIN, CAULDRON, taken } from "../models/scenery.js";
import { seededRandom } from "../rules/grid.js";
import { blow } from "./wind.js";

// How far a piece reaches at size 1, so that nothing grows into the board or a gate.
const REACH = { "tree-oak": 1.1, "tree-autumn": 1.1, "tree-blossom": 1.1, "tree-pine": 1, "tree-dead": .9, bush: .55, "bush-rose": .5, bramble: .6, fern: .45, tuft: .26, daisies: .28, tulips: .3, mushrooms: .32, "rock-moss": .65, "rock-dark": .65, pebbles: .26 };
const TREES = [
  ["tree-pine", -7.55, -9.6, 1.05], ["tree-pine", -6.9, -10.5, .8], ["tree-dead", -3.2, -10.7, .8], ["tree-pine", -8, -7.6, .7],
  ["tree-pine", 7.5, -9.5, 1.05], ["tree-pine", 6.6, -10.7, .8], ["tree-dead", 3.1, -10.75, .75], ["tree-dead", 7.75, -6.3, .75], ["tree-pine", 7.7, -5.2, .62], ["tree-dead", -7.75, -5, .6],
  ["tree-oak", -7.65, -.9, .78], ["tree-autumn", 7.65, -1.1, .74], ["tree-oak", 7.75, 3.6, .8], ["tree-autumn", -7.75, 6.3, .74], ["tree-blossom", 7.7, 6.1, .74],
  ["tree-blossom", -7.3, 9.3, .95], ["tree-blossom", 7.3, 9.4, .95], ["tree-oak", -5.6, 10.6, .7], ["tree-oak", 5.7, 10.6, .7], ["tree-blossom", 3.1, 11.0, .5], ["tree-blossom", -3.1, 11.0, .5]
];
// Low plants: how many, and how likely each is as you go from north (-1) to south (1).
const UNDERGROWTH = [
  ["bramble", 26, z => 1 - grown(z)], ["bush", 14, z => grown(z)], ["bush-rose", 15, z => Math.max(0, z)], ["fern", 26, z => .9 - Math.abs(z)],
  ["daisies", 64, z => grown(z) * .9], ["tulips", 60, z => Math.max(0, z * 1.1 + .35)], ["mushrooms", 12, z => .75 - z * .6], ["pebbles", 26, () => .8], ["rock-dark", 12, z => 1 - grown(z)], ["rock-moss", 7, z => grown(z)],
  ["tuft", 340, z => .2 + .8 * grown(z)]
];
const SOOT = new Color(0x9a86a4);
const grown = z => Math.max(0, Math.min(1, (z + .72) / .5));

export function surroundings(world) {
  const random = seededRandom(71), scenery = new Group(), library = loaded.get("gd2scenery").root, spots = new Map();
  scenery.name = "meadow-surroundings";
  const add = (kind, x, z, size, y = world.groundHeight(x, z) - .03) => (spots.get(kind) || spots.set(kind, []).get(kind)).push([x, y, z, size]);
  const clear = (x, z, r) => !(Math.abs(x) < 5.95 + r && Math.abs(z) < 7.95 + r) && Math.abs(x) > 1.45 + r;
  for (const [kind, x, z, size] of TREES) add(kind, x, z, size);
  for (const [kind, count, likely] of UNDERGROWTH) {
    // A phone sees narrow strips of this, small: it does with fewer.
    let left = Math.round(count * (world.quality === "high" ? 1 : .4));
    for (let i = 0; i < count * 14 && left; i++) {
      // Thickest along the kerb, where a phone shows the island at all.
      const x = (random() * 2 - 1) * 8.4, z = (random() * 2 - 1) * 11.1, size = .72 + random() * .5, r = REACH[kind] * size;
      if (random() > likely(z / 11.1) || !clear(x, z, r) || world.islandRho(x, z) > .95) continue;
      if (taken.some(b => x > b[0] - r * .6 && x < b[2] + r * .6 && z > b[1] - r * .6 && z < b[3] + r * .6)) continue;
      const apart = kind === "tuft" ? .2 : .4;
      if ([...spots.values()].some(list => list.some(([X, , Z]) => Math.hypot(X - x, Z - z) < apart))) continue;
      add(kind, x, z, size); left--;
    }
  }
  // Boulders along the edge of the island and out in the surf.
  const rim = world.islandRim(), stone = z => z < -4.5 ? "rock-dark" : "rock-moss";
  rim.forEach((point, i) => {
    if (point.z > 0 && Math.abs(point.x) < 1.9) return;
    if (i % 5 === 1) add(stone(point.z), point.x - point.nx * .3, point.z - point.nz * .3, .42 + random() * .3);
    if (i % 5 === 3) add("pebbles", point.x - point.nx * .35, point.z - point.nz * .35, 1.2 + random() * .8);
    if (i % 9 === 4) add(stone(point.z), point.x + point.nx * (1 + random() * .5), point.z + point.nz * (1 + random() * .5), .75 + random() * .6, -2.6);
    if (i % 16 === 6 && point.z > -6) add("bush", point.x + point.nx * .12, point.z + point.nz * .12, .6, -.6);
  });
  const place = new Matrix4(), turn = new Quaternion(), angles = new Euler(), tint = new Color();
  const plant = library.getObjectByName("tuft").material.clone();
  plant.name = "unit-plant";
  plant.userData.sway = "plant";
  blow(plant, world.portalTime);
  for (const [kind, list] of spots) {
    const mesh = new InstancedMesh(library.getObjectByName(kind).geometry, SWAYS.has(kind) ? plant : library.getObjectByName(kind).material, list.length);
    list.forEach(([x, y, z, size], i) => {
      turn.setFromEuler(angles.set(0, random() * Math.PI * 2, 0));
      mesh.setMatrixAt(i, place.compose(new Vector3(x, y, z), turn, new Vector3(size, size * (.92 + random() * .16), size)));
      mesh.setColorAt(i, tint.setScalar(.92 + random() * .14).lerp(SOOT, z < -6.5 ? .55 : 0));
    });
    mesh.name = "meadow-" + kind;
    mesh.castShadow = CASTS.has(kind), mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    scenery.add(mesh);
  }
  for (const name of ["landmarks", "kerb"]) {
    const mesh = library.getObjectByName(name).clone();
    mesh.name = "meadow-" + name;
    mesh.castShadow = mesh.receiveShadow = true;
    scenery.add(mesh);
  }
  const living = library.getObjectByName("living").clone();
  living.material = living.material.clone();
  living.material.name = "unit-living";
  living.material.userData.sway = "life";
  blow(living.material, world.portalTime);
  living.name = "meadow-living";
  // The shader carries gulls and flags away from where their points say they are.
  living.frustumCulled = false;
  scenery.add(living, motes(world.portalTime, random));
  return scenery;
}

// Every spark, puff, petal and drop is one quad of a single mesh, on a loop of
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
  for (let i = 0; i < 26; i++) add([spread(1.1), .1 + random() * 1.6, -7.45 + random() * .3], [spread(.7), .7 + random(), .5 + random() * .9], -.2, i % 3 ? 0xff9a30 : 0xffe08a, 0xd02008, .45, [.055 + random() * .03, .015], .16, 0);
  for (let i = 0; i < 5; i++) add([spread(1.5), 2.2, -8.1], [spread(.5), 1.3, -.4], 0, 0x3c2c40, 0x6d5a70, .22, [.25, .7], .14, .45);
  for (let i = 0; i < 24; i++) { const a = random() * Math.PI * 2; add([Math.cos(a) * 1.05, .1 + random() * 2.2, 7.4], [Math.cos(a) * .35, .5 + random() * .5, -.2 - random() * .5], 0, i % 3 ? 0x7fc4ff : 0xffe6a0, 0x2f6fff, .36, [.06, .02], .12, 0); }
  for (let i = 0; i < 8; i++) add([CAULDRON[0] + spread(.22), CAULDRON[1], CAULDRON[2] + spread(.2)], [spread(.15), .5 + random() * .6, spread(.1)], 0, 0xa6ff5a, 0x3fae2a, .5, [.05, .13], .06, .25);
  for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; add([FOUNTAIN[0], FOUNTAIN[1], FOUNTAIN[2]], [Math.cos(a) * .62, .85, Math.sin(a) * .62], -1.55, 0xffffff, 0xa6e4ff, .85, [.045, .06], 0, .7); }
  for (const [x, z] of [[-7.3, 9.3], [7.3, 9.4], [7.7, 6.1]]) for (let i = 0; i < 7; i++) add([x + spread(1), 1.3 + random() * .7, z + spread(1)], [-1.3 - random(), -1.5, .3 + spread(.6)], 0, 0xffd3e2, 0xffa6c4, .16, [.055, .045], .3, 1);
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
      varying vec2 spot; varying vec4 tone;
      void main() {
        float t=fract(portalTime*life.y+life.x);
        vec3 at=position+drift*t+vec3(0.0,fall*t*t,0.0);
        at.xz+=vec2(sin(t*9.0+life.x*40.0),cos(t*7.0+life.x*60.0))*corner.z*t;
        vec4 eye=modelViewMatrix*vec4(at,1.0);
        eye.xy+=corner.xy*mix(life.z,life.w,t);
        gl_Position=projectionMatrix*eye;
        spot=corner.xy;
        float fade=smoothstep(0.0,0.12,t)*(1.0-smoothstep(0.55,1.0,t));
        tone=vec4(mix(from,to,t)*fade,corner.w*fade);
      }`,
    fragmentShader: `varying vec2 spot; varying vec4 tone;
      void main() {
        float a=smoothstep(1.0,0.25,length(spot));
        gl_FragColor=vec4(tone.rgb*a,tone.a*a);
        #include <colorspace_fragment>
      }`
  }));
  mesh.name = "meadow-motes";
  mesh.renderOrder = 8;
  mesh.frustumCulled = false;
  return mesh;
}
