// The living goblin camp behind the menus: a fire in the dark northern woods, which
// are the arena's own (models/scenery.js) seen from the ground. One small world, a camera spot and
// a time of day for each menu. It is drawn in a worker of its own (camp-thread.js)
// that exists only while a menu is open, so a match never pays for it.
import { AdditiveBlending, AnimationMixer, BackSide, BufferAttribute, BufferGeometry, CanvasTexture, Color, DataTexture, DirectionalLight, DoubleSide, Fog, Group, HemisphereLight,
  InstancedBufferAttribute, InstancedMesh, LoopOnce, Matrix4, Mesh, MeshStandardMaterial, NeutralToneMapping, NormalBlending, PerspectiveCamera, PlaneGeometry, PointLight, Points, Quaternion, RedFormat,
  LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, Scene, ShaderMaterial, SphereGeometry, SRGBColorSpace, Vector3, WebGLRenderer } from "../vendor/three/three.module.js";
import { unitMaterial } from "../models/kit.js";
import { shadeUnits } from "../models/unit-shader.js";
import { PLANTS, SWAYS, CASTS } from "../models/scenery.js";
import { CREATURES } from "../models/creatures.js";
import { flask, laidAside } from "../models/shaman.js";
import * as props from "./camp-props.js";
import { move } from "./camp-moves.js";
import { CampMap } from "./camp-map.js";
import { blow } from "./wind.js";

const TAU = Math.PI * 2, { cell, top } = props.TABLE;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let seed = 11;
const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;

// The light of each hour. `fire` is how high the camp fire burns.
const HOURS = {
  dusk: { sky: 0x16255c, low: 0xa8708a, ridge: 0x27345f, fog: 0x34507f, near: 14, far: 46, moon: 0xaebfff, moonLight: 1.55, above: 0x7f94d8, below: 0x4b3a45, ambient: 1.05, rim: 0x9db4ff, fire: 1, fireColor: 0xff8a34, stars: .8, from: [-9, 12, -5] },
  feast: { sky: 0x0f1f55, low: 0x9c5f7c, ridge: 0x232f5c, fog: 0x2f4273, near: 14, far: 46, moon: 0xb9c4ff, moonLight: 1.7, above: 0x8292d8, below: 0x5a4038, ambient: 1.1, rim: 0xffc58a, fire: 1.15, fireColor: 0xff8c36, stars: 1, aurora: 1, from: [-8, 11, 7] },
  ash: { sky: 0x0b1020, low: 0x54262a, ridge: 0x181c2a, fog: 0x2a3040, near: 8, far: 34, moon: 0xa8bce8, moonLight: 1.5, above: 0x6c7ca6, below: 0x33282e, ambient: 1, rim: 0x9fb4e6, fire: .42, fireColor: 0xff5a28, stars: 0, from: [7, 10, 5] },
  cold: { sky: 0x0d1a2e, low: 0x4d7f8e, ridge: 0x1c3040, fog: 0x3a5a68, near: 9, far: 36, moon: 0xb5e4ff, moonLight: 1.7, above: 0x6f9ab0, below: 0x2b3a3f, ambient: 1, rim: 0xa9e6ff, fire: 0, fireColor: 0x3f9fc0, stars: .35, from: [-6, 12, -6] },
};
// Where each menu looks: a point, the direction to stand in, and how much of the
// world (width, height) has to fit in what the menu's box leaves free.
const SHOTS = {
  title: { look: [0, 1.5, -1.3], from: [.16, .17, 1], show: [6.4, 5.2], drift: [.17, .03], hour: "dusk" },
  create: { look: [6.4, 1.05, 1.85], from: [-.24, .8, 1], show: [3.1, 3.1], drift: [.13, .05], hour: "dusk" },
  lobby: { look: [0, 1.55, -6.9], from: [-.06, .13, 1], show: [7, 3.6], drift: [.1, .02], hour: "dusk" },
  victory: { look: [-13.8, 1.7, .6], from: [.06, .15, 1], show: [6.7, 4.6], drift: [.22, .03], hour: "feast" },
  defeat: { look: [15.1, 1.2, .5], from: [-.12, .26, 1], show: [6.5, 4.4], drift: [.18, .03], hour: "ash" },
  closed: { look: [0, 1, -.6], from: [-.34, .17, 1], show: [5.6, 4.4], drift: [.2, .03], hour: "cold" },
};
// Where a match ends, won and lost. The ground there is level, so that a body can lie on it.
const WON = [-14, 0], LOST = [15, 0], HEARTH = [WON[0] + 1.05, WON[1] - 1.1];
const height = (x, z) => smooth(4, 8, Math.min(Math.hypot(x - WON[0], z - WON[1]), Math.hypot(x - LOST[0], z - LOST[1]))) * hills(x, z);
const hills = (x, z) => {
  const far = smooth(9, 26, Math.hypot(x * .72, z + 2));
  return far * (1.5 + Math.sin(x * .19 + 1.3) * 1.1 + Math.cos(z * .23 + x * .07) * 1.2) * (z > 6 ? .25 : 1)
    + smooth(10, 24, -z) * .8 + Math.sin(x * .9) * Math.cos(z * .8) * .035 - smooth(3, 30, z) * .5;
};
const PATH = [[0, -3.5], [0, -9], [1.2, -13], [-1, -18], [.5, -26]];
const pathAway = (x, z) => {
  let best = 99;
  for (let i = 1; i < PATH.length; i++) {
    const [ax, az] = PATH[i - 1], [bx, bz] = PATH[i], dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
};

export class Camp {
  constructor(canvas, { quality = "high", redraw } = {}) {
    this.quality = quality;
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: quality === "high" ? "high-performance" : "low-power" });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.2;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.autoUpdate = false;
    this.redraw = redraw;
    this.scene = new Scene();
    this.camera = new PerspectiveCamera(36, 1, .3, 160);
    this.time = 0;
    this.mixers = [];
    this.actors = {};
    this.flames = [];
    this.hour = null;
    this.free = [-1, -1, 1, 1]; // what the menu asks for, and where the picture is on its way there
    this.room = null;
    this.shared = { time: { value: 0 }, rim: { value: new Color() }, fill: { value: new Color() }, tone: { value: 1 }, noise: { value: noiseTexture() } };
  }
  // In steps, so a slow phone can answer messages between them.
  async build(pause) {
    this.lights();
    this.nightMaterial();
    this.sky(); this.ground(); await pause();
    this.scenery(); await pause();
    for (const step of [() => this.camp(), () => this.table(), () => this.muster(), () => this.feast(), () => this.wreck()]) { step(); await pause(); }
    this.effects();
    this.shade();
    this.scene.updateMatrixWorld(true);
  }
  lights() {
    const s = this.scene;
    s.fog = new Fog(0, 10, 60);
    this.sky_ = new HemisphereLight(); this.moon = new DirectionalLight();
    this.fire = new PointLight(0xffffff, 0, 17, 1.35);
    this.moon.castShadow = true;
    this.moon.shadow.mapSize.setScalar(this.quality === "high" ? 2048 : 1024);
    this.moon.shadow.radius = 3; this.moon.shadow.bias = -8e-4; this.moon.shadow.normalBias = .04;
    const c = this.moon.shadow.camera; c.left = c.bottom = -11; c.right = c.top = 11; c.near = 1; c.far = 46;
    s.add(this.sky_, this.moon, this.moon.target, this.fire);
  }
  // The units' own material was tuned for the arena's noon: at night its rim and
  // its shade take the colour of the hour instead. The ground round the fire throws its light back, so
  // that what stands close to it is warm on the far side too, and turns dark bit by bit.
  nightMaterial() {
    const { rim, fill } = this.shared, night = m => {
      const before = m.onBeforeCompile;
      m.onBeforeCompile = (shader, renderer) => {
        before.call(m, shader, renderer);
        Object.assign(shader.uniforms, { campRim: rim, campFill: fill });
        shader.fragmentShader = "uniform vec3 campRim, campFill;\n" + shader.fragmentShader
          .replace("vec3(1.0, .96, .86) * unitRim", "campRim * unitRim").replace("vec3(.10, .11, .14)", "campFill")
          .replace("diffuseColor.rgb * unitSky", "diffuseColor.rgb * campRim * unitSky").replace("unitGlow * 1.1;", "unitGlow * 2.1;")
          .replace("#include <opaque_fragment>", `#if NUM_POINT_LIGHTS > 0
          vec3 toFire = pointLights[0].position + vViewPosition; float off = dot(toFire, toFire), facing = .5 + .5 * dot(normal, toFire) / sqrt(off);
          outgoingLight += diffuseColor.rgb * pointLights[0].color * (.016 + .035 * facing) / (1.0 + off * off * .3);
          #endif
          #include <opaque_fragment>`);
      };
      m.customProgramCacheKey = () => "camp-unit";
      m.needsUpdate = true;
    };
    night(unitMaterial());
    // The same for what the wind moves.
    this.plant = new MeshStandardMaterial({ vertexColors: true, roughness: .85 });
    this.plant.userData.sway = "plant";
    shadeUnits(this.plant); night(this.plant); blow(this.plant, this.shared.time);
  }
  sky() {
    const u = this.skyUniforms = { sky: { value: new Color() }, low: { value: new Color() }, ridge: { value: new Color() }, haze: { value: new Color() }, stars: { value: 0 }, aurora: { value: 0 }, sun: { value: new Vector3() }, moon: { value: new Color() }, time: this.shared.time };
    const dome = new Mesh(new SphereGeometry(120, 32, 20), new ShaderMaterial({ side: BackSide, depthWrite: false, fog: false, uniforms: u,
      vertexShader: "varying vec3 d; void main() { d = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }",
      fragmentShader: `varying vec3 d; uniform vec3 sky, low, ridge, haze, moon, sun; uniform float stars, aurora, time;
        float h1(float n) { return fract(sin(n * 91.17) * 4375.5); }
        // Straight lines between random peaks: mountains as low-poly as the rest.
        float peaks(float a, float n, float s) { float x = a * n, i = floor(x), f = x - i; return mix(h1(mod(i, n) + s), h1(mod(i + 1.0, n) + s), f); }
        void main() {
          vec3 n = normalize(d); float y = n.y, a = atan(n.x, -n.z) / 6.2831853 + .5;
          vec3 c = mix(low, sky, pow(smoothstep(-.02, .46, y), .62));
          c = mix(c, low * 1.18, exp(-abs(y - .05) * 13.0) * .45);
          vec2 g = vec2(a * 260.0, y * 95.0), cell = floor(g); float r = h1(cell.x * 1.7 + cell.y * 57.3);
          vec2 at = fract(g) - vec2(h1(r * 40.0), h1(r * 71.0)) * .7 - .15;
          c += stars * step(.952, r) * smoothstep(.13, .0, length(at)) * smoothstep(.1, .4, y) * (.65 + .35 * sin(time * 1.7 + r * 900.0));
          // Northern lights over a won match.
          if (aurora > 0.0) for (float i = 0.0; i < 2.0; i++) {
            float foot = .2 + i * .1 + sin(a * 23.0 + i * 2.0 + time * .05) * .05 + sin(a * 51.0 - time * .08) * .018, over = y - foot, fold = .55 + .45 * sin(a * 190.0 + sin(a * 60.0 + time * .1) * 4.0 + time * .25);
            c += aurora * mix(vec3(.08, .85, .5), vec3(.42, .2, .85), smoothstep(.0, .2, over)) * smoothstep(.0, .025, over) * exp(-over * 8.5) * fold * (.42 - i * .14);
          }
          // Long thin clouds, lit from below.
          float w = sin(a * 40.0 + y * 21.0 + time * .012) + sin(a * 97.0 - y * 44.0 + time * .02) * .6 + sin(a * 19.0 + 2.0) * .8;
          c = mix(c, mix(low, haze, .35) * 1.05, smoothstep(.7, 2.0, w) * smoothstep(.06, .13, y) * smoothstep(.4, .17, y) * .45);
          float m = dot(n, normalize(sun)); c += moon * (smoothstep(.9986, .9991, m) * 1.2 + pow(max(m, 0.0), 420.0) * .5 + pow(max(m, 0.0), 26.0) * .16);
          float far = .075 + peaks(a, 46.0, 3.0) * .12 + peaks(a, 131.0, 9.0) * .035, close = .015 + peaks(a, 34.0, 21.0) * .105 + peaks(a, 151.0, 5.0) * .022;
          float snow = step(far - .028 - peaks(a, 260.0, 2.0) * .022, y);
          vec3 back = mix(ridge, low, .42); back = mix(back, back * 1.22 + .03, snow); back = mix(haze, back, smoothstep(-.02, .16, y));
          c = mix(c, back, step(y, far));
          c = mix(c, mix(haze, ridge * .86, smoothstep(-.02, .1, y)), step(y, close));
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` }));
    dome.renderOrder = -5; dome.frustumCulled = false;
    this.scene.add(this.dome = dome);
  }
  ground() {
    const n = this.quality === "high" ? 120 : 84, g = new PlaneGeometry(2, 2, n, n), p = g.attributes.position, color = new Float32Array(p.count * 3);
    const grass = new Color(0x47614a), lush = new Color(0x6f8350), dirt = new Color(0x8a6646), worn = new Color(0xa98258), ash = new Color(0x4a3f3a), c = new Color(), spread = v => Math.sign(v) * Math.abs(v) ** 1.7 * 60;
    for (let i = 0; i < p.count; i++) {
      const x = spread(p.getX(i)), z = -spread(p.getY(i)), r = Math.hypot(x, z), wobble = Math.sin(x * 1.7 + z) * .3 + Math.sin(z * 2.3 - x * .7) * .25;
      p.setXYZ(i, x, height(x, z), z);
      const bare = Math.max(smooth(4.6, 2.6, r + wobble), smooth(1.7, .7, pathAway(x, z) + wobble * .5), smooth(3.2, 1.8, Math.hypot(x - 6.4, z - 1.9) + wobble), smooth(3.6, 2, Math.hypot((x) * .55, z + 7) + wobble), smooth(4.6, 2.8, Math.hypot(x - WON[0], z) + wobble));
      c.copy(grass).lerp(lush, .5 + .5 * Math.sin(x * .61 + 1) * Math.cos(z * .53)).lerp(dirt, bare).lerp(worn, bare * smooth(.2, 1, Math.sin(x * 2.1) * Math.sin(z * 1.7)));
      c.lerp(ash, Math.max(smooth(1.5, .7, r) * .45, smooth(1.9, 1, Math.hypot(x - HEARTH[0], z - HEARTH[1])) * .6, smooth(5, 1.5, Math.hypot(x - LOST[0], z)) * .9));
      color.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute("color", new BufferAttribute(color, 3)); g.computeVertexNormals(); g.computeBoundingSphere();
    const m = new MeshStandardMaterial({ vertexColors: true, roughness: 1 }), { noise } = this.shared;
    m.onBeforeCompile = shader => {
      shader.uniforms.grain = noise;
      shader.vertexShader = "varying vec2 vGround;\n" + shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vGround = position.xz;");
      shader.fragmentShader = "varying vec2 vGround; uniform sampler2D grain;\n" + shader.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
        float g1 = texture2D(grain, vGround * .21).r, g2 = texture2D(grain, vGround.yx * .83 + .3).r;
        diffuseColor.rgb *= .62 + .5 * g1 + .34 * smoothstep(.42, .6, g2);`);
    };
    const mesh = new Mesh(g, m);
    mesh.receiveShadow = true;
    this.scene.add(mesh);
  }
  // One draw call for each kind of thing the woods are made of.
  scatter(geometry, spots, { shadow = true, material = unitMaterial() } = {}) {
    const mesh = new InstancedMesh(geometry, material, spots.length), m = new Matrix4(), q = new Quaternion(), up = new Vector3(0, 1, 0);
    spots.forEach(([x, z, s, sy = s, turn = random() * TAU], i) => mesh.setMatrixAt(i, m.compose(new Vector3(x, height(x, z) - .03, z), q.setFromAxisAngle(up, turn), new Vector3(s, sy, s))));
    mesh.castShadow = shadow; mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    this.scene.add(mesh);
    return mesh;
  }
  plants(kind, spots) { return this.scatter(PLANTS[kind]().still(), spots, { shadow: CASTS.has(kind), material: SWAYS.has(kind) ? this.plant : unitMaterial() }); }
  put(object, x, z, turn = 0, size = 1, y = height(x, z)) {
    object.position.set(x, y, z); object.rotation.y = turn; object.scale.setScalar(size);
    this.scene.add(object);
    return object;
  }
  scenery() {
    const many = this.quality === "high" ? 1 : .6, fill = (list, count, place) => { for (let guard = 0; list.length < count * many && guard < 6000; guard++) { const spot = place(); if (spot) list.push(spot); } return list; };
    const near = (x, z, X, Z) => Math.hypot(x - X, z - Z);
    // Old trees close in on the fire, and the woods go on behind them until the mist has them.
    const old = [[-5.5, -3.7, 3.1], [5.3, -4.3, 3.3], [-7.9, -.9, 3.4], [-8.6, 2.6, 3.2], [-3, -8.9, 3], [3.3, -9.2, 3.2], [-6.4, -8.8, 3.5], [7.2, -8.6, 3.4], [-1.5, -11.4, 3.3], [1.7, -13.2, 3.6], [9.8, -5.2, 3.5], [-9.7, -5, 3.3]], young = [];
    const trees = [...old], room = (x, z, r) => {
      if (near(x, z, 0, 0) < 5.6 || near(x, z, 6.4, 2) < 5 || Math.abs(x) < 12 && z > -7.7 && z < -5.2 || near(x, z, -14, 3) < 6.8 || near(x, z, 15, 3) < 6.8 || z > 1.5 && Math.abs(x) < 24 || pathAway(x, z) < 1.5) return false;
      // Open behind the feast and the wreck: the trees there are set by hand, below.
      if (z < 0 && (Math.abs(x + 14.5) < 2.4 - z * .16 || Math.abs(x - 15.5) < 1.5 - z * .13)) return false;
      return !trees.some(([X, Z]) => near(x, z, X, Z) < r);
    };
    const tree = (r, small, more, deep) => () => { const x = (random() * 2 - 1) * 40, z = deep + random() * (5 - deep), s = small + random() * more; if (!room(x, z, r)) return; const spot = [x, z, s, s * (.92 + random() * .3)]; trees.push(spot); return spot; };
    fill(old, 68, tree(2.1, 2.5, 1.2, -32)); fill(young, 84, tree(1.35, 1.1, 1.5, -26));
    old.push([-16, -6.2, 3.2, 3.5, 1], [-10.4, -6.6, 3.4, 3.6, 2.2], [13.4, -6.4, 3.1, 3.4, .6], [17.2, -7.4, 3.5, 3.6, 4]);
    young.push([-17.6, -4.6, 1.5, 1.7, 3], [15.4, -9, 2, 2.2, 2], [18.6, -4.4, 1.4, 1.6, 5]);
    for (let i = 0; i < 2; i++) this.scatter(props.giant(31 + i * 17, 8 - i), old.filter((_, n) => n % 2 === i), { shadow: false }); // theirs would black out the clearing
    this.plants("tree-pine", young);
    const stumps = [[-3.5, 1.9, 1], [4.1, -2.9, 1.15], [-6.4, -2.1, .9], [10.4, 1, 1.1]];
    this.scatter(props.stump(), stumps);
    // Mossy stone: boulders among the trees, and a few by the fire.
    const rocks = [[-4.2, -2.9, 1], [4.1, -4.5, 1.5], [-3.9, 3.3, .5], [-9.2, -6.6, 2.4], [9.2, -7.6, 2.6], [-17, -2.6, 1.4], [-10, -3, 1.1], [18.4, -2, 1.5], [11.6, -2, 1.1], [-6.9, 1.2, .8], [8.9, 3.8, .7], [-5, -9.9, 1.9], [5.3, -10.4, 2.2]];
    this.plants("rock-moss", fill(rocks, 28, () => { const x = (random() * 2 - 1) * 24, z = -28 + random() * 19; return pathAway(x, z) > 2 && [x, z, .6 + random() * 1.7]; }));
    // What grows low, thicker towards the trees. Nothing on the bare ground.
    const bare = (x, z, from, r) => near(x, z, 0, 0) < from || pathAway(x, z) < .9 + r || near(x, z, 6.4, 1.9) < 2.6 + r || near(x * .5, z, 0, -6) < 2.2 + r || near(x, z, 15, 0) < 3 + r || near(x, z, -14, 0) < 2.2 + r * 5;
    const low = (from, r) => () => {
      const x = (random() * 2 - 1) * 21, z = -13 + random() * 20;
      if (bare(x, z, from, r)) return;
      return r && z > 2 && Math.abs(x) < 24 ? undefined : [x, z, .8 + random() * .7 + r];
    };
    // Bushes and ferns are as wide as the gaps between the trees: each steps aside, or grows smaller where it is
    // tight, until none of it reaches a trunk, a stump or the low boughs of a young pine. `r` is how far it spreads.
    const round = (list, wide) => list.map(([x, z, s]) => [x, z, s * wide]), wood = [...round(old, .36), ...round(young, 1.09), ...round(stumps, .42)];
    const aside = (r, from, edge, solid) => ([x, z, size]) => {
      for (const s of [size, size * .8, size * .65]) for (let d = 0; d < 4; d += .1) for (let i = 0; i < 24; i++) {
        const X = x + Math.sin(i / 24 * TAU) * d, Z = z + Math.cos(i / 24 * TAU) * d;
        if (d && bare(X, Z, from, edge) || solid.some(([a, b, wide]) => near(X, Z, a, b) < wide + s * r + .08)) continue;
        return [[X, Z, s]];
      }
      return []; // no room anywhere near
    };
    this.plants("fern", fill([[-4.6, -1.9, 1.7], [-4.9, -3, 1.5], [4.6, -3.5, 1.6], [6, -3.9, 1.7], [-5.7, -4.6, 1.5], [5, -5.2, 1.4], [-4.4, 2.2, 1.2]], 58, low(4.4, .5)).flatMap(aside(.58, 4.4, .5, wood)));
    // Bushes keep off the boulders, the feast, the lamp post and each other as well.
    const taken = [...wood, ...round(rocks, .6), [...WON, 3.6], [7.95, -.35, .4]], apart = aside(.72, 6.4, .4, taken);
    this.plants("bush", fill([[-6.3, -3.1, 1.3], [6.4, -4.9, 1.5], [-4.3, -7.75, .85], [2, -10.7, 1.1]], 16, low(6.4, .4)).flatMap(spot => { const at = apart(spot); taken.push(...round(at, .5)); return at; }));
    this.tufts = this.plants("tuft", fill([], 430, low(3.7, 0)));
    this.plants("mushrooms", [[-4.1, .9, 1.2], [-5, -4.2, 1.4], [4.6, -4.9, 1.3]]);
    this.plants("pebbles", fill([[1.7, 3, 1], [-2.6, 2.6, 1.2]], 26, low(2.6, 0)));
  }
  creature(name, x, z, turn, { clip = "Idle", size = 1, phase = random() * 3, pace = 1, y, look = {}, moves } = {}) {
    this.made ||= {};
    const made = CREATURES[name](!!look.camp), root = made.root, mixer = new AnimationMixer(root), routine = moves?.map(([what, times]) => ({ action: mixer.clipAction(move(name, what, made.rig)), times })), action = routine ? routine[0].action : mixer.clipAction(made.clips.find(c => c.name === clip));
    action.play(); action.time = phase % action.getClip().duration; action.timeScale = pace;
    root.traverse(o => { if (o.isMesh) o.castShadow = false; if (o.isSkinnedMesh && made.dress) o.geometry = made.dress(look); });
    this.put(root, x, z, turn, size, y);
    const actor = { name, root, mixer, action, made, spot: root.position, size, bones: {}, pace };
    if (routine?.length > 1) Object.assign(actor, { routine, turn: 0, left: routine[0].times * action.getClip().duration - action.time });
    root.traverse(o => { if (o.isBone) actor.bones[o.name] = o; });
    return actor;
  }
  // Sends a creature through `steps`, over and over: [walk or hop, x, z, height off the ground], or [move, the way it faces].
  seek(a, steps) {
    const actions = { walk: a.mixer.clipAction(a.made.clips.find(c => c.name === "Walk")) };
    for (const [what] of steps) actions[what] ||= a.mixer.clipAction(move(a.name, what, a.made.rig));
    a.action.stop(); a.action = actions[steps[0][0]].play(); a.action.time = 1; // already looking, should nothing move
    a.seek = { steps, actions, n: 0, time: 1, from: a.root.position.clone(), off: 0 };
  }
  group(name, make) {
    const list = this.actors[name] ||= [];
    make(a => { list.push(a); return a; });
  }
  // The middle of the camp steps aside when the camera looks past it.
  middle(object, ...where) { (this.centre ||= []).push(this.put(object, ...where)); }
  camp() {
    this.middle(props.still(props.firepit()), 0, 0, .3, 1.15);
    this.flame(0, .1, 0, 1.5, 2, "camp");
    this.middle(props.still(props.log(1.7)), LOG[0], LOG[1], 1.75); this.middle(props.still(props.log(1.5)), 3.15, .95, -.8);
    this.middle(props.still(props.log(2.6)), -3.6, -2.3, .75, 1.5);
    this.put(props.still(props.rack(0x3f7a3a)), 5, -1.2, -.8, 1.05);
    this.middle(props.still(props.pot()), ...POT, .1);
    this.middle(props.still(props.leftovers()), .45, 2.05, .5);
    this.middle(props.still(PLANTS.mushrooms()), -.75, 2.55, 0, 1.1); this.middle(props.still(PLANTS.mushrooms()), 1.35, 2.3, 2, .9);
    const face = (x, z) => Math.atan2(-x, -z);
    this.group("camp", add => {
      add(this.creature("orc", -1.5, -1.0, face(-1.5, -1.0), { size: 1.12, look: { camp: 1 }, moves: [["warm", 1]] }));
      add(this.creature("goblin", LOG[0] + .14, LOG[1], 1.65, { size: .95, y: .02, look: { camp: 1 }, moves: [["perch", 1]] }));
      const brewer = add(this.creature("shaman", 0, 0, -.55, { size: .95, look: { camp: 1 }, moves: [["brew", 1]] })), far = brewer.action.getClip().reach * brewer.size;
      brewer.root.position.set(POT[0] - Math.sin(-.55) * far, 0, POT[1] - Math.cos(-.55) * far);
      // Its staff lies across the log beside it, foot on the ground, and its flask stands next to that.
      const own = brewer.made.rig.scale * brewer.size, staff = this.put(props.still(laidAside()), 2.80, 1.29, 0, own);
      staff.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(.45, .79, -.43).normalize()); this.centre.push(staff); this.middle(props.still(flask()), 2.45, 1.05, .4, own);
      add(this.creature("troll", 1.05, -2.3, -.2, { size: 1.6, moves: [["play", 1]] }));
    });
    this.group("patrol", add => { for (const [i, n] of ["goblin", "orc", "goblin"].entries()) Object.assign(add(this.creature(n, 0, -8, 0, { clip: "Walk", size: i === 1 ? 1.25 : 1.05, look: i === 1 ? { armor: 2 } : { health: 8, count: i } })), { march: i * 1.5 }); });
    // One who lost the others looks for them round a dead fire, for as long as it takes.
    this.group("lost", add => this.seek(add(this.creature("goblin", -.15, 1.8, -.2, { size: 1.2 })), [
      ["peer", -.2], ["walk", .62, 1.62], ["stoop", 1.1], ["shrug", -.1],
      ["walk", -.9, 1.35], ["hop", ...LOG], ["peer", -.6], ["hop", -2.4, .2],
      ["walk", -1.5, -1.5], ["walk", 1.4, -1.65], ["stoop", 1.6], ["walk", .15, -1.75], ["peer", 0], ["shrug", 0],
      ["walk", -1.55, -1.45], ["walk", -2.4, .2], ["hop", ...LOG], ["hop", -.95, 1.35], ["walk", -.15, 1.8],
    ]));
  }
  table() {
    const at = new Group();
    this.put(at, 6.4, 1.9, .12);
    at.add(props.still(props.table()));
    this.lamp = this.put(props.still(props.lampPost()), 7.95, -.35, -.5);
    this.map = new CampMap();
    this.map.root.scale.setScalar(cell); this.map.root.position.y = top;
    at.add(this.map.root);
    this.group("create", add => {
      add(this.creature("goblin", 4.75, 1.55, 1.75, { size: 1 }));
      add(this.creature("orc", 8.15, 1.2, -1.45, { size: 1.12, look: { armor: 1 } }));
      add(this.creature("shaman", 6.5, -.15, .05, { size: 1.2, look: { spell: "ward" } }));
      for (let i = 0; i < 2; i++) Object.assign(add(this.creature(["goblin", "orc"][i], 6.4, 1.9, .12, { clip: ["Run", "Walk"][i], size: .14, y: top })), { lane: i / 2, table: at });
    });
  }
  muster() {
    this.seats = [];
    const kinds = ["orc", "goblin", "shaman", "troll"];
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 1.62, z = -6.9 + Math.abs(i - 1.5) * .22, turn = -x * .06;
      const pole = this.put(props.still(props.pole(2.9)), x - .5, z - .55, turn), flag = this.banner(pole, 2.7);
      (this.poles ||= []).push(pole);
      this.group("lobby", add => { const a = add(this.creature(kinds[i], x + .2, z + .1, turn, { size: [1.1, 1.05, 1.05, 1.15][i], look: { spell: "haste" } })); a.shown = a.want = 0; this.seats.push({ actor: a, flag }); });
    }
  }
  // Won: a great fire, the spoils in a heap with the champion on top, and everyone beside themselves.
  feast() {
    const [x, z] = WON, [fx, fz] = HEARTH, heap = [x - 2.25, z + .1], torches = [[x - 3.5, z - 1.5], [x + 3.7, z - .4]];
    const flags = [[heap[0] - .5, heap[1] - 1.3, 3.8, .12], [x + 2.6, z - 3.1, 3, -.2], [x - 3.9, z - 2.7, 2.7, .25]].map(([X, Z, tall, turn]) => [this.put(props.still(props.pole(tall)), X, Z, turn), tall - .2]);
    this.winnerFlag = this.banner(...flags[0], 1.35); this.banner(...flags[1], 1.05); this.banner(...flags[2], 1);
    this.honours = [...flags.map(f => f[0]), this.put(props.still(props.bonfire()), fx, fz), this.put(props.still(props.hoard()), ...heap, .1), this.put(props.still(props.torches(torches.map(([X, Z]) => [X - x, Z - z]))), x, z)];
    for (const [dx, dz, w, h, power] of [[0, 0, 3, 3.9, .74], [-.42, .3, 1.5, 2, .8], [.45, .32, 1.4, 1.6, .8]]) { this.flame(fx + dx, .1, fz + dz, w, h, "victory"); this.flames.at(-1).u.power.value = power; }
    for (const [X, Z] of torches) this.flame(X, props.TORCH - .06, Z, .55, .8, "victory");
    this.group("victory", add => {
      Object.assign(add(this.creature("orc", ...heap, .16, { size: 1.4, y: props.HOARD - .02, look: { armor: 2 }, moves: [["roar", 1], ["brandish", 2]] })), { lift: props.HOARD });
      add(this.creature("goblin", x + 2.9, z + 1.8, -.5, { size: .98, phase: .4, look: { health: 8 }, moves: [["brandish", 2], ["leap", 3]] }));
      add(this.creature("troll", x - .7, z - 3.9, .15, { size: 1.5, phase: .9, pace: .92, moves: [["pound", 1]] }));
      add(this.creature("goblin", x - .75, z + 2, .1, { size: .82, phase: .3, pace: 1.12, look: { speed: 2 }, moves: [["leap", 5], ["brandish", 1]] }));
      Object.assign(add(this.creature("shaman", fx, fz, 0, { size: 1.06, phase: 0, look: { spell: "heal" }, moves: [["circle", 1]] })), { ring: 1.1, since: 0 }); // dances round the fire
    });
  }
  // Lost: a hearth kicked apart, broken gear, and the few who are left.
  wreck() {
    const [x, z] = LOST;
    const pole = this.put(props.still(props.pole(3.3)), x + 1.15, z - 2.1, -.12);
    this.fallenFlag = this.banner(pole, 3.1, 1.15);
    this.remains = [pole, this.put(props.still(props.wreck()), x, z - .2)];
    this.flame(x, .1, z - .2, .85, .8, "defeat"); this.flames.at(-1).u.power.value = .8;
    this.group("defeat", add => {
      add(this.creature("goblin", x - 1.5, z + 1.35, -.5, { phase: 0, moves: [["kneel", 1]] }));
      add(this.creature("orc", x + 1.75, z + .75, -.5, { size: 1.12, phase: 1, look: { armor: 1 }, moves: [["slump", 1]] }));
      add(this.creature("shaman", x - 2.6, z - .9, .6, { size: 1.05, phase: 2, moves: [["mourn", 1]] }));
      add(this.creature("troll", x + 2.95, z - 2, -.5, { size: 1.45, phase: 0, moves: [["droop", 1]] }));
      const fall = (after, name, dx, dz, turn, more) => { const a = add(this.creature(name, x + dx, z + dz, turn, { clip: "Death", phase: 0, ...more })); a.action.setLoop(LoopOnce).clampWhenFinished = true; a.fallen = after; };
      fall(0, "goblin", -2.1, 2.3, 1.3); fall(0, "goblin", 2.2, 2.7, -2, { size: .9, look: { speed: 2 } });
      fall(1.6, "orc", .1, 1.85, .4, { size: 1.08 });
    });
  }
  // Cloth that hangs from a pole. All banners share one waving sheet, and it only ever
  // blows forward: a swing back past its rest would go through the pole.
  banner(pole, y, size = 1) {
    if (!this.cloth) {
      this.cloth = new PlaneGeometry(1, 1.5, 6, 9); this.cloth.translate(0, -.75, 0);
      this.clothRest = this.cloth.attributes.position.array.slice();
      this.cloth.boundingSphere = null;
    }
    const m = new MeshStandardMaterial({ map: emblem(), roughness: .9, side: DoubleSide, transparent: false, alphaTest: .5 }), mesh = new Mesh(this.cloth, m);
    mesh.position.set(0, y, .1); mesh.scale.setScalar(size); mesh.frustumCulled = false; m.color.set(0x8f2f2a);
    pole.add(mesh);
    return m.color;
  }
  flame(x, y, z, w, h, group) {
    const u = { time: this.shared.time, noise: this.shared.noise, power: { value: 1 }, offset: { value: random() * 10 }, size: { value: [w, h] } };
    const mesh = new Mesh(new PlaneGeometry(1, 1).translate(0, .5, 0), new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, blending: AdditiveBlending,
      vertexShader: "varying vec2 v; uniform vec2 size; void main() { v = uv; vec4 p = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); vec4 up = viewMatrix * vec4(0.0, 1.0, 0.0, 0.0); p.xyz += normalize(vec3(up.xy, 0.0)) * position.y * size.y + vec3(position.x * size.x, 0.0, .35); gl_Position = projectionMatrix * p; }",
      fragmentShader: `varying vec2 v; uniform sampler2D noise; uniform float time, power, offset;
        void main() {
          vec2 q = v; q.x += (texture2D(noise, vec2(q.x * .5 + offset, q.y * .55 - time * .55)).r - .5) * .55 * q.y;
          float n = texture2D(noise, vec2(q.x * .9 + offset, q.y * .5 - time * .85)).r * .6 + texture2D(noise, vec2(q.x * 1.7 - offset, q.y - time * 1.5)).r * .4;
          float wide = (.36 - .3 * pow(q.y, .8)) * smoothstep(-.02, .1, q.y), body = smoothstep(wide, wide * .15, abs(q.x - .5));
          float f = body * 1.35 - q.y * .75 + (n - .5) * 1.25 - (1.0 - power) * 1.3;
          // Three flat tones: a painted flame, not a photographed one.
          float outer = smoothstep(.16, .24, f), mid = smoothstep(.42, .5, f), core = smoothstep(.86, .94, f);
          vec3 c = vec3(.9, .17, .03) * outer; c = mix(c, vec3(1.1, .4, .05), mid); c = mix(c, vec3(1.3, .82, .24), core);
          gl_FragColor = vec4(c * smoothstep(1.0, .7, v.y), 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` }));
    mesh.position.set(x, y + height(x, z), z); mesh.frustumCulled = false; mesh.renderOrder = 4;
    this.scene.add(mesh); this.flames.push({ mesh, u, group });
  }
  // Glows and drifting mist: soft quads that always face the camera. `over` is the height above the
  // ground: a glow fades towards it, or it would end there in a straight line.
  sprites(list, blending, fragment, extra = {}) {
    const g = new PlaneGeometry(1, 1), mesh = new InstancedMesh(g, new ShaderMaterial({ transparent: true, depthWrite: false, blending, uniforms: { time: this.shared.time, noise: this.shared.noise, ...extra },
      vertexShader: "attribute vec4 look; varying vec2 v; varying vec4 k; varying float over; void main() { v = uv * 2.0 - 1.0; k = look; vec4 p = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); p.xy += position.xy * vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz)); over = instanceMatrix[3].y + dot(p.xyz - (modelViewMatrix * instanceMatrix[3]).xyz, viewMatrix[1].xyz); gl_Position = projectionMatrix * p; }",
      fragmentShader: `varying vec2 v; varying vec4 k; varying float over; uniform float time; uniform sampler2D noise; uniform vec3 haze; uniform float fire, won, lost; void main() { ${fragment}
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }), list.length), look = new Float32Array(list.length * 4), m = new Matrix4();
    list.forEach(([x, y, z, w, h, r, gg, b, a], i) => { mesh.setMatrixAt(i, m.makeScale(w, h, 1).setPosition(x, y + height(x, z), z)); look.set([r, gg, b, a], i * 4); });
    g.setAttribute("look", new InstancedBufferAttribute(look, 4));
    mesh.frustumCulled = false; mesh.renderOrder = 5;
    this.scene.add(mesh);
    return mesh;
  }
  effects() {
    const fire = this.fireGlow = { value: 1 }, haze = { value: this.scene.fog.color };
    // a < 0 marks what goes out with the camp fire; 2 and more is the feast's, 1 and more the wreck's.
    const won = this.won = { value: 0 }, lost = this.lost = { value: 0 };
    this.sprites([[0, 1, .2, 7, 6, 1, .42, .12, -.34], [HEARTH[0], 2.8, HEARTH[1] + .3, 10, 5.6, 1, .42, .12, 2.36], [WON[0] - 3.5, 2.1, WON[1] - 1.4, 2.6, 2.6, 1, .5, .16, 2.4], [WON[0] + 3.7, 2.1, WON[1] - .3, 2.6, 2.6, 1, .5, .16, 2.4], [LOST[0], 1.1, LOST[1], 4.6, 2.2, 1, .24, .06, 1.36],
[-1, 3.4, -18, 24, 13, .22, .42, .95, .3], [POT[0], .66, POT[1] + .42, 1.4, 1.1, .12, .5, .08, -.34], [7.42, 2.1, .02, 1.5, 1.5, 1, .6, .2, -.55]], AdditiveBlending,
    `float d = max(0.0, 1.0 - length(v)); float on = k.a < 0.0 ? -k.a * fire : k.a > 2.0 ? (k.a - 2.0) * won : k.a > 1.0 ? (k.a - 1.0) * lost : k.a; gl_FragColor = vec4(k.rgb * d * d * on * smoothstep(.0, 1.5, over) * (.88 + .12 * sin(time * 9.0 + k.g * 40.0) * sin(time * 5.3)), 1.0);`, { fire, won, lost, haze });
    const mist = [];
    for (const [x, z, w, a] of [[-6, -6.4, 17, .32], [7, -7, 18, .32], [0, -12.5, 26, .5], [-9, -14, 24, .45], [10, -15, 26, .45], [2, -21, 34, .55], [-15, -4.6, 17, .3], [-15, -9, 24, .4], [16, -5, 18, .42], [15, -9.5, 26, .5], [0, 3.4, 13, .1]]) mist.push([x, .7 + w * .02, z, w, 1.4 + w * .1, random(), random(), 0, a]);
    // Low over the wreck, and the smoke of its hearth: `b` is 1 for mist that lies there, 2 for smoke.
    for (const [x, z, w, a] of [[-2, 3, 10, .4], [2.6, 1.2, 9, .5], [0, -1.7, 12, .85], [-.5, -3.4, 15, .9]]) mist.push([LOST[0] + x, .42, LOST[1] + z, w, 1.9, random(), random(), 1, a]);
    mist.push([LOST[0], 3.75, LOST[1] - .3, 3.4, 6.4, .3, .6, 2, .95]);
    this.mist = this.sprites(mist, NormalBlending, `if (k.b > 1.5) {
        float y = v.y * .5 + .5, x = v.x + sin(y * 4.0 - time * .5) * .16 * y - y * .22, wide = .1 + y * .5;
        float n = texture2D(noise, vec2(x * .3, y * .5 - time * .07) + k.rg).r;
        gl_FragColor = vec4(mix(vec3(.16, .11, .11), haze * 2.1, y), smoothstep(wide, .0, abs(x)) * smoothstep(.3, .62, n) * smoothstep(.0, .12, y) * smoothstep(1.0, .45, y) * k.a * lost);
      } else { float n = texture2D(noise, v * vec2(.32, .16) + k.rg + vec2(time * .011, 0.0)).r; float d = max(0.0, 1.0 - dot(v, v)); gl_FragColor = vec4(haze, smoothstep(.22, .72, n) * d * k.a * (k.b > .5 ? lost * smoothstep(-.44, .25, v.y) : fire)); }`, { fire: this.mistAmount = { value: 1 }, won, lost, haze });
    this.embers = this.motes(150, 1); this.flies = this.motes(46, 2); this.confetti = this.motes(150, 3); this.bubbles = this.motes(10, 4); this.bubbles.u.at.value.set(POT[0], props.BREW, POT[1]);
  }
  // kind 1: sparks off a fire, 2: fireflies, 3: confetti, 4: bubbles off the shaman's pot.
  motes(count, kind) {
    const g = new BufferGeometry(), a = new Float32Array(count * 3), b = new Float32Array(count * 3);
    for (let i = 0; i < a.length; i++) a[i] = random(), b[i] = random();
    g.setAttribute("position", new BufferAttribute(a, 3)); g.setAttribute("other", new BufferAttribute(b, 3));
    const u = { time: this.shared.time, scale: { value: 1 }, at: { value: new Vector3() }, tint: { value: new Color(0xffc24d) }, amount: { value: 1 }, wide: { value: 1 }, ash: { value: 0 } };
    const move = [null, `float t = fract(time * (.16 + r.x * .2) + r.z); p = at + vec3((r.x - .5) * .8 * wide, .3 + t * 4.2, (r.y - .5) * .8 * wide) + vec3(sin(t * 7.0 + r.z * 40.0), 0.0, cos(t * 6.0 + r.x * 40.0)) * t * .7; a = sin(t * 3.14) * amount; s = .055 + r.y * .05; c = mix(vec3(1.6, .8, .2), vec3(1.3, .25, .05), t);`,
      `p = at + vec3((r.x - .5) * 15.0, .35 + r.y * 1.7, (r.z - .6) * 9.0) + vec3(sin(time * .31 + r.y * 60.0), sin(time * .53 + r.x * 50.0) * .5, cos(time * .27 + r.z * 70.0)) * .9; a = pow(max(0.0, sin(time * (.7 + o.x) + o.y * 40.0)), 3.0) * amount; s = .085; c = vec3(.75, 1.25, .35);`,
      `float t = fract(time * (.075 + o.x * .06) * (1.0 - ash * .55) + o.y); p = at + vec3((r.x - .5) * 11.0 + sin(time * 1.3 + r.y * 30.0) * .4, 7.0 - t * 7.2, (r.z - .4) * 6.0); a = smoothstep(1.0, .93, t); s = .075 * abs(sin(time * (2.0 + o.z * 4.0) + r.x * 20.0)) + .035; c = o.z < .5 ? tint * 1.1 : o.z < .75 ? vec3(1.0, .72, .2) : vec3(.95, .93, .85); c = mix(c, vec3(.2, .2, .23), ash); s *= 1.0 - ash * .5;`,
      `float t = fract(time * (.22 + o.x * .2) + r.z); p = at + vec3((r.x - .5) * .42 + sin(t * 5.0 + o.y * 40.0) * .05, t * .5 - (r.y - .5) * .12, (r.y - .5) * .42); a = smoothstep(.0, .12, t) * smoothstep(1.0, .75, t) * amount; s = .06 + o.z * .06 + t * .03; c = vec3(.3, .95, .16);`][kind];
    const points = new Points(g, new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, blending: kind === 3 ? NormalBlending : AdditiveBlending,
      vertexShader: `attribute vec3 other; uniform float time, scale, amount, wide, ash; uniform vec3 at, tint; varying vec3 vc; varying float va; void main() { vec3 r = position, o = other, p, c; float a, s; ${move} vc = c; va = a; vec4 e = viewMatrix * vec4(p, 1.0); gl_PointSize = s * scale / -e.z; gl_Position = projectionMatrix * e; }`,
      fragmentShader: `varying vec3 vc; varying float va; void main() { float d = length(gl_PointCoord - .5) * 2.0; float f = ${kind === 3 ? "1.0" : kind === 4 ? "smoothstep(1.0, .86, d) * (.42 + .5 * smoothstep(.5, .86, d)) + .5 * smoothstep(.34, .1, length(gl_PointCoord - vec2(.36, .32)) * 2.0)" : "smoothstep(1.0, .0, d)"}; if (va * f < .01) discard; gl_FragColor = ${kind === 3 ? "vec4(vc, va)" : "vec4(vc * f * f * va * 1.8, 1.0)"};
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
    points.frustumCulled = false; points.renderOrder = 6;
    this.scene.add(points);
    return { points, u };
  }
  // What stands under every creature, stretched away from the fire that lights it.
  shade() {
    const all = this.everyone = Object.entries(this.actors).flatMap(([group, list]) => list.filter(a => !a.tower).map(a => Object.assign(a, { group })));
    this.shades = new InstancedMesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
      vertexShader: "varying vec2 v; void main() { v = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }",
      fragmentShader: "varying vec2 v; void main() { float d = max(0.0, 1.0 - dot(v, v)); gl_FragColor = vec4(.03, .02, .05, d * .62); }" }), all.length);
    this.shades.frustumCulled = false; this.shades.renderOrder = 1;
    this.scene.add(this.shades);
  }

  // ---- what the menu asks for ----
  set(state) {
    const first = !this.shot, name = state.mode === undefined ? this.name || "title" : state.mode === "end" ? state.won ? "victory" : "defeat" : SHOTS[state.mode] ? state.mode : "title";
    if (state.free) this.free = state.free;
    if (state.width) { this.renderer.setPixelRatio(state.ratio); this.renderer.setSize(state.width, state.height, false); this.camera.aspect = state.width / state.height; this.pixels = state.height * state.ratio; }
    this.map.set(state);
    if (state.seats) this.seats.forEach(({ actor, flag }, i) => { const color = state.seats[i]; actor.want = color === undefined ? 0 : 1; flag.set(color ?? 0x55504a); });
    if (state.winner !== undefined) for (const flag of [this.winnerFlag, this.fallenFlag, this.confetti.u.tint.value]) flag.set(state.winner);
    if (name !== this.name) {
      this.name = name;
      const to = this.aim(name), h = HOURS[SHOTS[name].hour];
      // A short walk between neighbours; anything further is a cut.
      const near = this.shot && this.shot.look.distanceTo(to.look) < 12 && this.hourName === SHOTS[name].hour;
      this.move = near && !state.still ? { from: this.shot, at: 0 } : null;
      this.cut = !this.move; this.hourName = SHOTS[name].hour; this.light(h);
      const { x, z } = to.look, f = h.from;
      this.moon.target.position.set(x, 0, z); this.moon.position.set(x + f[0], f[1], z + f[2]); this.moon.target.updateMatrixWorld();
      this.skyUniforms.sun.value.set(...{ dusk: [.36, .43, -1], feast: [-.62, .4, -1], ash: [.4, .5, -1], cold: [-.2, .5, -1] }[SHOTS[name].hour]);
      const at = name === "create" ? [7.35, 2.35, .1] : name === "defeat" ? [LOST[0], .9, LOST[1] + .1] : name === "victory" ? [HEARTH[0] - .1, 2.5, HEARTH[1] + .9] : name === "lobby" ? [1.2, 2.6, -3.2] : [0, 1.05, .1];
      this.fireTo = new Vector3(...at); this.powerTo = name === "create" ? .3 : 1;
      if (!this.move) { this.firePlace = this.fireTo.clone(); this.power = this.powerTo; }
      const hearth = name === "create" ? [0, 0, .1] : at; this.embers.u.at.value.set(hearth[0], .1, hearth[2]);
      this.embers.u.wide.value = name === "victory" ? 2.4 : 1; this.embers.points.geometry.setDrawRange(0, name === "victory" ? 150 : name === "defeat" ? 14 : 70);
      this.won.value = +(name === "victory"); this.lost.value = this.confetti.u.ash.value = +(name === "defeat");
      this.confetti.points.geometry.setDrawRange(0, name === "defeat" ? 60 : 150);
      this.flies.u.at.value.set(x, 0, z); this.confetti.u.at.value.set(x, 0, z);
      this.embers.points.visible = name !== "closed" && name !== "lobby"; this.confetti.points.visible = name === "victory" || name === "defeat";
      this.bubbles.points.visible = name === "title" || name === "create";
      this.flies.points.visible = name !== "defeat" && name !== "victory";
      this.mistAmount.value = name === "closed" ? 1.7 : name === "defeat" ? 1.35 : name === "victory" ? .7 : 1;
      this.fireGlow.value = name === "lobby" ? 0 : h.fire;
      for (const f of this.flames) f.mesh.visible = f.group === "camp" ? name === "title" || name === "create" : f.group === name;
      for (const o of this.centre) o.visible = name !== "lobby";
      for (const o of this.poles) o.visible = name === "lobby";
      this.lamp.visible = name !== "defeat";
      for (const o of this.remains) o.visible = name === "defeat";
      for (const o of this.honours) o.visible = name === "victory"; // or they show between the trees round the fire
      this.tufts.count = name === "victory" || name === "defeat" ? 300 : 430; // pays for the crowd there
      const cast = { title: ["camp", "patrol"], create: ["camp", "create"], lobby: ["lobby"], victory: ["victory"], defeat: ["defeat"], closed: ["lost"] }[name];
      for (const a of this.everyone) a.root.visible = cast.includes(a.group);
      for (const a of this.actors.victory) if (a.ring !== undefined) a.since = this.time; // in front of the fire as the scene opens
      // One of them holds out until the scene is on. Whoever wants no movement finds them down already.
      for (const a of this.actors.defeat) if (a.fallen !== undefined) { a.wait = state.still ? 0 : a.fallen; a.action.reset().play(); a.action.time = a.wait ? 0 : a.action.getClip().duration - .01; }
      this.renderer.shadowMap.needsUpdate = true;
    } 
    if (first) for (const s of this.seats) s.actor.shown = s.actor.want;
    this.redraw?.();
  }
  light(h) {
    const u = this.skyUniforms, s = this.shared;
    u.sky.value.set(h.sky); u.low.value.set(h.low); u.ridge.value.set(h.ridge); u.haze.value.set(h.fog); u.moon.value.set(h.moon); u.stars.value = h.stars; u.aurora.value = h.aurora || 0;
    this.scene.fog.color.set(h.fog); this.scene.fog.near = h.near; this.scene.fog.far = h.far;
    this.moon.color.set(h.moon); this.moon.intensity = h.moonLight;
    this.sky_.color.set(h.above); this.sky_.groundColor.set(h.below); this.sky_.intensity = h.ambient;
    this.fire.color.set(h.fireColor); this.burn = h.fire;
    s.rim.value.set(h.rim).multiplyScalar(.8); s.fill.value.set(h.above).multiplyScalar(.13);
  }
  // Far enough back that `show` fits in the free part of the screen.
  aim(name) {
    const s = SHOTS[name], [x0, y0, x1, y1] = this.room || this.free, aspect = this.camera.aspect, fov = aspect < .8 ? 46 : 34, t = Math.tan(fov * Math.PI / 360);
    const distance = Math.max(s.show[0] / (t * aspect * (x1 - x0)), s.show[1] / (t * (y1 - y0)));
    return { look: new Vector3(...s.look), from: new Vector3(...s.from).normalize(), distance, fov, x: (x0 + x1) / 2, y: (y0 + y1) / 2, drift: s.drift };
  }
  place(dt) {
    this.room = this.room && dt && !this.cut ? this.room.map((v, i) => v + (this.free[i] - v) * (1 - Math.exp(-dt * 3.5))) : this.free.slice();
    this.cut = false;
    let s = this.aim(this.name);
    if (this.move) {
      const m = this.move, from = m.from; m.at = Math.min(1, m.at + dt / 1.5);
      const k = smooth(0, 1, m.at), l = (a, b) => a + (b - a) * k;
      s = { ...s, look: from.look.clone().lerp(s.look, k), from: from.from.clone().lerp(s.from, k).normalize(), distance: l(from.distance, s.distance), fov: l(from.fov, s.fov), x: l(from.x, s.x), y: l(from.y, s.y) };
      if (m.at === 1) this.move = null;
    }
    this.shot = s;
    const c = this.camera, a = Math.sin(this.time * .11) * s.drift[0], b = Math.sin(this.time * .083 + 1) * s.drift[1], d = s.distance * (1 - .035 * Math.sin(this.time * .07));
    const dir = s.from.clone().applyAxisAngle(up, a); dir.y += b;
    c.position.copy(s.look).addScaledVector(dir.normalize(), d);
    c.position.y = Math.max(c.position.y, height(c.position.x, c.position.z) + .5);
    c.lookAt(s.look); c.fov = s.fov; c.updateProjectionMatrix();
    // Slides the picture, not the camera, to the middle of the free part.
    c.projectionMatrix.elements[8] = -s.x; c.projectionMatrix.elements[9] = -s.y; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    this.dome.position.copy(c.position);
    const near = Math.max(0, s.distance - 9); this.scene.fog.near = HOURS[this.hourName].near + near; this.scene.fog.far = HOURS[this.hourName].far + near;
    const scale = this.pixels / (2 * Math.tan(s.fov * Math.PI / 360)); for (const m of [this.embers, this.flies, this.confetti, this.bubbles]) m.u.scale.value = scale;
  }
  frame(dt) {
    const t = this.time += dt;
    this.shared.time.value = t;
    if (!this.name) return;
    this.place(dt);
    const flicker = .86 + .09 * Math.sin(t * 11.3) + .07 * Math.sin(t * 17.9 + 1) + .05 * Math.sin(t * 4.1);
    // From the fire to the lamp over the map, as the camera goes there.
    const near = 1 - Math.exp(-dt * 3.5); this.firePlace.lerp(this.fireTo, near); this.power += (this.powerTo - this.power) * near;
    this.fire.intensity = 26 * this.burn * this.power * flicker; this.fire.position.copy(this.firePlace); this.fire.position.x += Math.sin(t * 7.1) * .05; this.fire.position.y += Math.sin(t * 9.7) * .06;
    const p = this.cloth.attributes.position, rest = this.clothRest;
    for (let i = 0; i < p.count; i++) { const x = rest[i * 3], y = rest[i * 3 + 1], loose = -y / 1.5; p.setXYZ(i, x + Math.sin(t * 1.3 + y * 2) * .03 * loose, y + .02 * loose * Math.sin(t * 2), (.15 + Math.sin(t * 2.1 + y * 3.4 + x * 1.5) * .1 + Math.sin(t * 3.7 - y * 5) * .035) * loose); }
    p.needsUpdate = true; this.cloth.computeVertexNormals();
    if (this.name === "create" && this.map.frame(dt)) this.renderer.shadowMap.needsUpdate = true;
    const shade = new Matrix4(), q = new Quaternion(), at = new Vector3(), size = new Vector3();
    this.everyone.forEach((a, i) => {
      if (a.root.visible) this.act(a, dt, t);
      if (!a.root.visible || a.lane !== undefined) { this.shades.setMatrixAt(i, shade.makeScale(0, 0, 0)); return; }
      const r = a.root.position, away = Math.atan2(r.x - this.firePlace.x, r.z - this.firePlace.z), long = this.burn && !a.lift ? 1.5 * Math.max(0, 1 - Math.hypot(r.x - this.firePlace.x, r.z - this.firePlace.z) / 9) : 0, w = .85 * a.root.scale.x;
      if (a.fallen !== undefined) { // under the body, wherever it came down
        const from = a.bones.hips.getWorldPosition(at), to = a.bones.head.getWorldPosition(size), dx = to.x - from.x, dz = to.z - from.z;
        this.shades.setMatrixAt(i, shade.compose(at.set(from.x + dx * .3, height(from.x, from.z) + .03, from.z + dz * .3), q.setFromAxisAngle(up, Math.atan2(dx, dz)), size.set(w, 1, w + Math.hypot(dx, dz) * 1.3)));
        return;
      }
      const small = a.group === "victory" ? w * (1 - Math.min(.45, a.bones.root.position.y)) : w; // off the ground
      at.set(r.x + Math.sin(away) * long * w * .55, (a.lift || height(r.x, r.z)) + .03, r.z + Math.cos(away) * long * w * .55);
      this.shades.setMatrixAt(i, shade.compose(at, q.setFromAxisAngle(up, away), size.set(small, 1, small * (1 + long))));
    });
    this.shades.instanceMatrix.needsUpdate = true;
    this.renderer.render(this.scene, this.camera);
  }
  act(a, dt, t) {
    if (a.wait > 0) a.wait -= dt; else a.mixer.update(dt);
    if (a.routine && (a.left -= dt * a.pace) < 0) { // on to the next thing it does
      const last = a.action, { action, times } = a.routine[a.turn = (a.turn + 1) % a.routine.length];
      action.reset().play().crossFadeFrom(last, .28); action.timeScale = a.pace; a.action = action; a.left += times * action.getClip().duration;
    }
    if (a.ring !== undefined) { // round and round the fire, on the circle the dance was made for
      const { round, turn } = a.action.getClip(), r = round * a.size, d = a.ring - (t - a.since) * turn;
      a.root.position.set(HEARTH[0] + Math.sin(d) * r, 0, HEARTH[1] + Math.cos(d) * r); a.root.rotation.y = d - Math.PI / 2;
    }
    if (a.seek) this.search(a, dt);
    if (a.march !== undefined) { // out of the woods, past the fire and back in
      const speed = .62, long = 23, d = ((t * speed - a.march) % long + long) % long, x = d - long / 2, z = -6.3 - .5 * Math.cos(x * .4);
      a.root.position.set(x, height(x, z), z); a.root.rotation.y = Math.PI / 2 + .2 * Math.sin(x * .4);
      a.action.timeScale = speed / ((a.made.stride || 1.4) * a.root.scale.x);
    }
    if (a.lane !== undefined) { // the pieces on the map walk the route
      const { x, z, turn, size } = this.map.walk(t, a.lane), r = a.root;
      r.position.set(x * cell, top + .012, z * cell).applyAxisAngle(up, a.table.rotation.y).add(a.table.position);
      r.rotation.y = a.table.rotation.y + turn; r.scale.setScalar(.17 * size + .0001);
    }
    if (a.want !== undefined) { // players arrive in the lobby with a jump
      a.shown += Math.sign(a.want - a.shown) * Math.min(Math.abs(a.want - a.shown), dt * 2.6);
      const k = a.shown, pop = k < 1 ? k * k * (3 - 2 * k) * (1 + .5 * Math.sin(k * Math.PI)) : 1;
      a.root.scale.setScalar(Math.max(.0001, a.size * pop)); a.root.position.y = height(a.root.position.x, a.root.position.z) + Math.sin(k * Math.PI) * .5;
    }
  }
  // One step of what `seek` asked for: it turns first, then goes or looks.
  search(a, dt) {
    const s = a.seek, r = a.root, [what, x, z, off = 0] = s.steps[s.n], going = what === "walk" || what === "hop", speed = 1.15;
    const dx = x - r.position.x, dz = z - r.position.z, facing = !going ? x : what === "hop" ? Math.atan2(x - s.from.x, z - s.from.z) : Math.atan2(dx, dz);
    const turn = Math.atan2(Math.sin(facing - r.rotation.y), Math.cos(facing - r.rotation.y)), ready = s.time > 0 || Math.abs(turn) < (what === "walk" ? .7 : .06);
    r.rotation.y += Math.sign(turn) * Math.min(Math.abs(turn), dt * 4.2);
    const next = s.actions[ready ? what : "walk"]; // it steps round on its feet
    if (next !== a.action) { next.reset().play().crossFadeFrom(a.action, .22); a.action = next; }
    s.actions.walk.timeScale = speed / (a.made.stride * a.size);
    if (!ready) return;
    s.time += dt;
    let done;
    if (what === "walk") {
      const left = Math.hypot(dx, dz), step = Math.min(left, speed * dt); done = left - step < .01;
      if (left) r.position.x += dx / left * step, r.position.z += dz / left * step;
    } else {
      const long = next.getClip().duration, u = Math.min(1, Math.max(0, (s.time / long - .28) / .44)); done = s.time >= long - (what === "hop" ? 0 : .22);
      if (what === "hop") {
        r.position.x = s.from.x + (x - s.from.x) * u; r.position.z = s.from.z + (z - s.from.z) * u;
        s.lift = s.off + (off - s.off) * u + 1.5 * u * (1 - u);
      }
    }
    if (done) { s.n = (s.n + 1) % s.steps.length; s.time = 0; s.from.copy(r.position); if (going) s.lift = s.off = off; }
    r.position.y = height(r.position.x, r.position.z) + (s.lift || 0);
  }
  dispose() { this.renderer.dispose(); this.renderer.forceContextLoss(); }
}
const up = new Vector3(0, 1, 0);
const LOG = [-1.78, .62, .40]; // the top of the log beside the fire
const POT = [1.75, .45]; // where the shaman brews

// Tiling value noise, four octaves: the grain of the ground, the fire and the mist.
function noiseTexture() {
  const n = 128, data = new Uint8Array(n * n), sum = new Float32Array(n * n);
  for (const [cells, weight] of [[8, .5], [16, .27], [32, .15], [64, .08]]) {
    const grid = Array.from({ length: cells * cells }, random), at = (x, y) => grid[y % cells * cells + x % cells];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * cells, v = y / n * cells, i = u | 0, j = v | 0, s = smooth(0, 1, u - i), t = smooth(0, 1, v - j); sum[y * n + x] += weight * ((at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t); }
  }
  for (let i = 0; i < data.length; i++) data[i] = Math.max(0, Math.min(255, ((sum[i] - .5) * 1.7 + .5) * 255));
  const t = new DataTexture(data, n, n, RedFormat); t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
// A goblin's head on a ragged cloth. White, so the material's colour dyes it.
let emblemTexture;
function emblem() {
  if (emblemTexture) return emblemTexture;
  const c = new OffscreenCanvas(128, 192), g = c.getContext("2d"), path = (fill, ...p) => { g.fillStyle = fill; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); }, both = (fill, ...p) => { path(fill, ...p); path(fill, ...p.map(([x, y]) => [128 - x, y])); };
  path("#d8d8d8", [2, 0], [126, 0], [124, 150], [108, 172], [92, 158], [78, 190], [64, 166], [46, 184], [32, 160], [16, 176], [4, 150]);
  path("#f4f4f4", [10, 8], [118, 8], [116, 142], [12, 142]); path("#cfcfcf", [14, 12], [114, 12], [112, 138], [16, 138]);
  const ink = "#2a2320";
  both(ink, [42, 62], [8, 44], [22, 72], [44, 84]); path(ink, [40, 52], [52, 40], [76, 40], [88, 52], [90, 78], [78, 100], [64, 110], [50, 100], [38, 78]);
  both("#f7e2a0", [45, 66], [60, 74], [57, 80], [47, 76]); path("#cfcfcf", [50, 92], [78, 92], [72, 99], [56, 99]); both(ink, [54, 90], [59, 90], [57, 97]);
  emblemTexture = new CanvasTexture(c); emblemTexture.colorSpace = SRGBColorSpace; emblemTexture.flipY = true;
  return emblemTexture;
}
