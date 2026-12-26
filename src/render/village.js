// The village at the foot of the board. How far it has fallen follows from the
// lives lost alone, so everybody who looks at an arena sees the same ruins.
import { BufferAttribute, BufferGeometry, Color, Group, Mesh, ShaderMaterial } from "../vendor/three/three.module.js";
import { loaded } from "../models/models.js";
import { PLOTS, STATES, TOLL } from "../models/village.js";
import { seededRandom } from "../rules/grid.js";
import { Missiles } from "./missiles.js";

// How hard a hut burns in each state, and how high above the ground.
const HEAT = [0, .3, 1, .8, .42], HEIGHT = [1, 1, 1, .45, .22];

export class Village extends Group {
  constructor(world) {
    super();
    this.name = "village";
    this.world = world;
    const library = loaded.get("gd2village").root;
    this.huts = PLOTS.map(({ kind, x, z, turn }) => Array.from({ length: STATES }, (_, state) => {
      const mesh = library.getObjectByName(`${kind}-${state}`).clone();
      mesh.position.set(x, world.groundHeight(x, z) + .02, z);
      mesh.rotation.y = turn * Math.PI / 180;
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.visible = !state;
      this.add(mesh);
      return mesh;
    }));
    this.fires = fires(world);
    this.missiles = new Missiles(world.quality);
    this.add(this.fires, this.missiles);
    this.states = PLOTS.map(() => 0);
    this.toll = 0;
  }
  // Which hut the coming blow falls on, with `ahead` others on their way.
  target(ahead = 0) {
    return PLOTS[TOLL[Math.min(TOLL.length - 1, this.toll + ahead)]];
  }
  // Where a thing thrown at that hut comes down: on the roof, or on what is left of it.
  roof(plot, at) {
    return at.set(plot.x, .25 + HEIGHT[this.states[PLOTS.indexOf(plot)]] * .85, plot.z + .1);
  }
  // `toll`: how many lives have been paid, from 0 to 20.
  setToll(toll) {
    if (toll === this.toll) return;
    this.toll = toll;
    const states = this.states = PLOTS.map(() => 0), burning = this.fires.material.uniforms.burning;
    for (const hut of TOLL.slice(0, toll)) states[hut]++;
    this.huts.forEach((meshes, hut) => meshes.forEach((mesh, state) => mesh.visible = state === states[hut]));
    // At first only every other hut is alight; the rest smoulder.
    burning.value = [...states.map((state, hut) => state === 1 && hut % 2 ? .16 : HEAT[state]), ...states.map(state => HEIGHT[state])];
    this.fires.visible = toll > 0;
    this.world.shadowDirty = this.world.staticDirty = this.world.needsRender = true;
  }
}

// Every flame, spark and puff of smoke in the village: a fixed number of quads in
// one mesh, as the motes of the forest are, each lit only while its hut burns enough.
function fires(world) {
  const random = seededRandom(83), list = [], spread = r => (random() * 2 - 1) * r;
  const add = (hut, need, at, drift, from, to, speed, sizes, wobble, solid) => list.push({ hut, need, at, drift, from: new Color(from), to: new Color(to), life: [random(), speed * (.8 + random() * .4), ...sizes], wobble, solid });
  // A phone gets by with fewer.
  const flames = world.quality === "high" ? 16 : 10;
  PLOTS.forEach(({ x, z, kind }, hut) => {
    const wide = kind === "hall" ? .8 : .5;
    // The glow on everything round it.
    add(hut, .2, [x, .9, z], [0, 0, 0], 0xff7a20, 0xff7a20, .9, [1.25, 1.35], 0, 0);
    for (let i = 0; i < flames; i++) {
      const s = .75 + random() * .5;
      add(hut, i / flames * .92, [x + (i ? spread(wide) : .2), .75 + random() * .55, z + (i ? spread(.4) : .3)], [spread(.12), .75 * s, spread(.08)], 0xffa030, 0xe02a08, 1.3, [.24 * s, .07], .07, 1);
    }
    for (let i = 0; i < 4; i++) add(hut, .3 + i * .12, [x + spread(wide), 1, z + spread(.3)], [spread(.6), 1.7, spread(.4)], 0xffd060, 0xff3a0a, .5, [.04, .02], .25, 0);
    for (let i = 0; i < 5; i++) add(hut, .05 + i * .09, [x + spread(wide * .6), 1.35, z + .1], [.45 + spread(.2), 1.25, .25], 0x1c181a, 0x55504f, .24, [.24, .8], .12, .6);
  });
  const count = list.length, sizes = { position: 3, drift: 3, from: 3, to: 3, life: 4, corner: 4, fuel: 2 }, data = {}, geometry = new BufferGeometry(), index = [];
  for (const name in sizes) geometry.setAttribute(name, new BufferAttribute(data[name] = new Float32Array(count * 4 * sizes[name]), sizes[name]));
  list.forEach((m, i) => {
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach((corner, j) => {
      const v = i * 4 + j;
      data.position.set(m.at, v * 3); data.drift.set(m.drift, v * 3); data.from.set(m.from.toArray(), v * 3); data.to.set(m.to.toArray(), v * 3);
      data.life.set(m.life, v * 4); data.corner.set([...corner, m.wobble, m.solid], v * 4); data.fuel.set([m.hut, m.need], v * 2);
    });
    index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  geometry.setIndex(index);
  const mesh = new Mesh(geometry, new ShaderMaterial({
    uniforms: { portalTime: world.portalTime, burning: { value: Array(PLOTS.length * 2).fill(0) } },
    transparent: true, premultipliedAlpha: true, depthWrite: false,
    vertexShader: `uniform float portalTime; uniform float burning[${PLOTS.length * 2}];
      attribute vec3 drift; attribute vec3 from; attribute vec3 to; attribute vec4 life; attribute vec4 corner; attribute vec2 fuel;
      varying vec2 spot; varying vec3 hue; varying vec2 power;
      void main() {
        int hut=int(fuel.x+0.5);
        float heat=burning[hut], t=fract(portalTime*life.y+life.x);
        vec3 at=vec3(position.x,position.y*burning[hut+${PLOTS.length}],position.z)+drift*t;
        at.xz+=vec2(sin(t*9.0+life.x*40.0),cos(t*7.0+life.x*60.0))*corner.z*t;
        vec4 eye=modelViewMatrix*vec4(at,1.0);
        eye.xy+=corner.xy*(corner.w==1.0?vec2(1.0,1.6):vec2(1.0))*mix(life.z,life.w,t)*step(fuel.y+0.001,heat)*(0.65+0.35*heat);
        gl_Position=projectionMatrix*eye;
        spot=corner.xy;
        // The glow has no beginning and no end: it breathes.
        float glow=step(1.0,life.z), fade=mix(smoothstep(0.0,0.12,t)*(1.0-smoothstep(0.55,1.0,t)),(0.2+0.04*sin(portalTime*7.0+fuel.x*2.0))*heat,glow);
        hue=mix(from,to,t);
        power=vec2(fade,corner.w);
      }`,
    fragmentShader: `varying vec2 spot; varying vec3 hue; varying vec2 power;
      void main() {
        // A flame runs to a point and is yellow at its heart.
        float flame=step(0.9,power.y);
        vec2 at=vec2(spot.x*(1.0+flame*(0.35+max(-0.35,spot.y*1.4))),spot.y);
        float a=smoothstep(1.0,mix(0.1,0.45,flame),length(at))*power.x;
        gl_FragColor=vec4(mix(hue,vec3(1.0,0.55,0.08),flame*smoothstep(0.55,0.0,length(at-vec2(0.0,-0.35)))),1.0);
        #include <colorspace_fragment>
        gl_FragColor=vec4(gl_FragColor.rgb*a*min(1.0,power.y+step(power.y,0.0)),a*power.y);
      }`
  }));
  mesh.name = "village-fires";
  mesh.renderOrder = 8;
  mesh.frustumCulled = false;
  mesh.visible = false;
  return mesh;
}
