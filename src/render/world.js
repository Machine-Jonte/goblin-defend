// The three.js renderer, camera, lights and the shared scene every arena view
// draws into, plus instanced batching of towers and creatures.
import { MeshStandardMaterial, Scene, Color, PerspectiveCamera, HemisphereLight, DirectionalLight, Matrix4, Vector3, PlaneGeometry, Float32BufferAttribute, Mesh, BufferGeometry, InstancedMesh, Quaternion, Euler, Plane, DoubleSide, Group, ShaderMaterial, ShaderChunk, WebGLRenderer, SRGBColorSpace, NeutralToneMapping, Vector2, Raycaster } from "../vendor/three/three.module.js";
import { RoundedBoxGeometry } from "../vendor/three/addons/geometries/RoundedBoxGeometry.js";
import { START, GOAL } from "../rules/config.js";
import { loaded } from "../models/models.js";
import { shadeUnits } from "../models/unit-shader.js";
import { surroundings, forestFloor, MIST } from "./surroundings.js";
import {initialQuality, qualityRatio, shadowSize, QualityMonitor} from "./quality.js";
import { seededRandom, colX, rowZ } from "../rules/grid.js";
class ForestMaterial extends MeshStandardMaterial {
  constructor() {
    super();
    this.diffuseOnly();
  }
  diffuseOnly() {
    this.isMeshStandardMaterial = false;
    this.isMeshLambertMaterial = true;
    this.type = "MeshLambertMaterial";
    this.defines = {};
  }
  copy(source) {
    super.copy(source);
    this.diffuseOnly();
    return this;
  }
}
// How far behind the entrance the creatures are first drawn, in the dark of the cave.
const CAVE = .75;
export const World = class {
  constructor(e, workerDrawing = false) {
    this.workerDrawing = workerDrawing;
    this.renderSurface = e;
    this.rebuilds = 0, this.scene = new Scene(), this.scene.background = new Color(4028972), this.camera = new PerspectiveCamera(30, 1, 1, 200), this.pitch = 74 * Math.PI / 180, this.frame = {
      top: 0,
      bottom: 0
    };
    let t = new HemisphereLight(0xeaf3ff, 0xc4b98c, 0.9);
    this.scene.add(t);
    let n = this.sun = new DirectionalLight(0xffe9c6, 2.75);
    // The sun stands on the player's side of the board, so the faces the camera
    // sees are lit and shadows fall away from the player.
    n.position.set(8, 13.5, 7), n.castShadow = true;
    // A cool light from behind draws an edge on heads and roofs.
    const fill = new DirectionalLight(0xbfd8ff, 0.7);
    fill.position.set(-8, 7, -9), this.scene.add(fill);
    n.shadow.bias = -5e-4, n.shadow.normalBias = 0.025, n.shadow.radius = 3, this.scene.add(n, n.target);
    this.quality = this.startQuality();
    if (!workerDrawing) this.renderer.setPixelRatio(this.pixelRatio());
    this.portalTime = { value: 0 };
    this.portalMotion = matchMedia("(prefers-reduced-motion: reduce)");
    this.fitShadow(), this.ground(), this.plot(), this.resize();
  }
  get renderer() {
    return this._renderer || (this._renderer = this.makeRenderer(this.renderSurface));
  }
  set renderer(value) {
    this._renderer = value;
  }
  startQuality() {
    this.qualityMonitor = new QualityMonitor();
    return initialQuality();
  }
  observeFrame(ms, now) {
    const next = this.qualityMonitor.sample(ms, now, this.quality);
    if (next === this.quality) return;
    this.quality = next;
    this.fitShadow();
    this._renderer?.setPixelRatio(this.pixelRatio());
    this.shadowDirty = this.staticDirty = true;
    this.needsRender = true;
  }
  phoneMaterials() {
    if (this.quality === "high" || this.phoneVersion === this.actorView?.visualVersion && this.phoneQuality === this.quality) return;
    this.phoneVersion = this.actorView?.visualVersion;
    this.phoneQuality = this.quality;
    const replacements = new Map();
    this.scene.traverse(node => {
      if (!node.material) return;
      const cheap = material => {
        if (!material.isMeshPhysicalMaterial) return material;
        if (replacements.has(material)) return replacements.get(material);
        const simple = new MeshStandardMaterial();
        for (const name of ["color", "emissive"]) simple[name].copy(material[name]);
        for (const name of ["map", "normalMap", "roughnessMap", "metalnessMap", "emissiveMap", "roughness", "metalness",
          "opacity", "transparent", "alphaTest", "side", "depthWrite", "depthTest", "clippingPlanes", "clipShadows", "vertexColors"])
          simple[name] = material[name];
        simple.userData = {...material.userData};
        replacements.set(material, simple);
        return simple;
      };
      node.material = Array.isArray(node.material) ? node.material.map(cheap) : cheap(node.material);
      for (let parent = node; parent; parent = parent.parent) {
        if (parent.name === "shared-obstacles" || parent.name === "tower") break;
        if (parent === this.actorView?.root) { node.castShadow = false; break; }
      }
    });
  }
  fitShadow() {
    const sun = this.sun,
      camera = sun.shadow.camera,
      size = shadowSize(this.quality);
    if (sun.shadow.mapSize.x !== size) {
      sun.shadow.mapSize.set(size, size);
      sun.shadow.map && (sun.shadow.map.dispose(), sun.shadow.map = null);
    }
    sun.updateMatrixWorld(), sun.target.updateMatrixWorld();
    const view = new Matrix4().lookAt(sun.position, sun.target.position, new Vector3(0, 1, 0));
    view.setPosition(sun.position), view.invert();
    let x0 = Infinity,
      x1 = -Infinity,
      y0 = Infinity,
      y1 = -Infinity,
      z0 = Infinity,
      z1 = -Infinity;
    for (const x of [-10, 10]) for (const y of [-.6, 5.4]) for (const z of [-12.5, 12.5]) {
      const p = new Vector3(x, y, z).applyMatrix4(view);
      x0 = Math.min(x0, p.x), x1 = Math.max(x1, p.x), y0 = Math.min(y0, p.y), y1 = Math.max(y1, p.y);
      z0 = Math.min(z0, p.z), z1 = Math.max(z1, p.z);
    }
    camera.left = x0, camera.right = x1, camera.bottom = y0, camera.top = y1;
    camera.near = Math.max(0.5, -z1 - 1), camera.far = -z0 + 1;
    camera.updateProjectionMatrix();
  }
  pixelRatio() {
    return qualityRatio(this.quality, window.devicePixelRatio);
  }
  // Level round the board, then hummocks, and the hillside the cave is cut into.
  groundHeight(x, z) {
    const smooth = (from, to, v) => { const t = Math.max(0, Math.min(1, (v - from) / (to - from))); return t * t * (3 - 2 * t); };
    const out = Math.max(Math.abs(x) - 5.95, Math.abs(z) - 7.95), far = smooth(1.5, 7, out);
    const hill = smooth(8.9, 11.4, -z) * smooth(7.5, 2.5, Math.abs(x + Math.sin(z) * .4)) * 2.9;
    return -0.32 + Math.sin(x * 1.7) * Math.sin(z * 1.3) * 0.03 * Math.max(0, Math.min(1, out)) +
      far * (.5 + Math.sin(x * .5 + 1) * Math.cos(z * .43) * .45) + hill;
  }
  // The forest floor, out past the edge of any screen, where the mist has it.
  ground() {
    this.scene.background = new Color(MIST);
    const n = this.quality === "high" ? 72 : 52, floor = new PlaneGeometry(2, 2, n, n), at = floor.attributes.position, uv = floor.attributes.uv;
    const colors = [], color = new Color(), moss = new Color(0x4e6a3c), dark = new Color(0x34502f), needles = new Color(0x71583a), earth = new Color(0x8a6c48), deep = new Color(0x1f3a37);
    // Fine beside the board, coarse far out.
    const spread = (v, near, far) => Math.sign(v) * (Math.abs(v) < .6 ? Math.abs(v) / .6 * near : near + ((Math.abs(v) - .6) / .4) ** 1.6 * (far - near));
    for (let i = 0; i < at.count; i++) {
      const x = spread(at.getX(i), 10, 46), z = -spread(at.getY(i), 13, 38), out = Math.max(Math.abs(x) - 5.8, Math.abs(z) - 7.8);
      at.setXYZ(i, x, this.groundHeight(x, z), z);
      uv.setXY(i, x / 5, z / 5);
      const g = Math.sin(x * .45 + Math.sin(z * .3) * 2) * .5 + Math.sin(z * .52 - x * .2) * .5, speck = Math.sin(x * 3.1 + Math.sin(z * 2.3) * 1.7) * Math.sin(z * 2.7 + x * .6);
      color.copy(moss).lerp(g > 0 ? needles : dark, Math.min(1, Math.abs(g) * 1.3 + speck * .15));
      // Trodden bare beside the board, most of all at its two ends.
      const mouth = Math.max(0, 1 - Math.hypot(x * .5, Math.abs(z) - 8.3) / 2.2);
      color.lerp(earth, Math.max(mouth, Math.max(0, Math.min(1, 1 - out / 1.1)) * .55));
      // The woods let less light through the deeper in.
      color.lerp(deep, Math.max(0, Math.min(1, (out - .5) / 3.4)) * .72);
      colors.push(color.r, color.g, color.b);
    }
    floor.setAttribute("color", new Float32BufferAttribute(colors, 3));
    floor.computeVertexNormals();
    // The opaque board covers this interior at every camera angle.
    const seen = [];
    for (let i = 0; i < floor.index.count; i += 3) {
      const triangle = [0, 1, 2].map(j => floor.index.getX(i + j));
      if (!triangle.every(j => Math.abs(at.getX(j)) < 5.5 && Math.abs(at.getZ(j)) < 7.5)) seen.push(...triangle);
    }
    floor.setIndex(seen);
    const land = new Mesh(floor, new MeshStandardMaterial({ vertexColors: true, roughness: 1, map: forestFloor() }));
    land.name = "forest-floor";
    land.renderOrder = 3;
    land.receiveShadow = true;
    this.scene.add(land);
  }
  plot() {
    let e = seededRandom(5),
      t = 11,
      n = 15,
      i = new Mesh(new RoundedBoxGeometry(t + 0.5, 0.5, n + 0.5, 1, 0.18), new MeshStandardMaterial({
        color: 0xb08a63,
        roughness: 1
      }));
    i.name = "course-base";
    i.renderOrder = 2;
    i.position.y = -0.27, i.receiveShadow = true, i.castShadow = true, this.scene.add(i);
    let s = new RoundedBoxGeometry(0.94, 0.14, 0.94, 1, 0.05),
      a = this.tiles = new InstancedMesh(s, new MeshStandardMaterial({
        color: 16777215,
        roughness: 0.95
      }), t * n),
      o = new Matrix4(),
      c = new Quaternion(),
      l = new Euler(),
      h = [0xefcb90, 0xeac184, 0xf2d39d, 0xe5ba7a].map(m => new Color(m)),
      u = 0;
    for (let m = 0; m < n; m++) for (let p = 0; p < t; p++) l.set((e() - 0.5) * 0.03, (e() - 0.5) * 0.06, (e() - 0.5) * 0.03), c.setFromEuler(l), o.compose(new Vector3(colX(p), 0 + (e() - 0.5) * 0.02, rowZ(m)), c, new Vector3(1, 1, 1)), a.setMatrixAt(u, o), a.setColorAt(u, h[Math.floor(e() * h.length)]), u++;
    a.name = "course-tiles";
    a.renderOrder = 1, a.receiveShadow = true, this.scene.add(a);
  }
  dress(e) {
    let n = this.entrancePortal = this.caveMouth();
    n.position.set(colX(START.c), -0.18, rowZ(START.r) - 0.85), this.scene.add(n);
    this.exitPortal = this.makePortal("exit", 0x1f7dff, 0x06205e, 0x9fe8ff);
    this.exitPortal.position.set(colX(GOAL.c), -0.15, rowZ(GOAL.r) + 0.85);
    this.scene.add(this.exitPortal);
    this.creaturePortalPlanes = [new Plane(new Vector3(0, 0, 1), -n.position.z + CAVE), new Plane(new Vector3(0, 0, -1), this.exitPortal.position.z + 0.52)];
    this.creaturePortalMaterials = new WeakMap();
    this.scene.add(surroundings(this));
  }
  makePortal(kind, color, deep, hot) {
    const portal = new Group(), stand = new Group();
    portal.name = kind + "-portal";
    portal.add(stand);
    // The exit fills the opening in the kerb from stone to stone.
    stand.position.z = .2, stand.scale.setScalar(1.3);
    // gate-exit (models/portals.js) is built round this opening.
    const gate = loaded.get("gd2portals").root.getObjectByName("gate-" + kind).clone();
    gate.name = kind + "-stone-arch";
    gate.traverse(mesh => mesh.castShadow = mesh.name === "gate-shadow", mesh.receiveShadow = true);
    stand.add(gate);
    // Between the boughs the magic runs on into the wood and the ground, so no gap shows round it.
    const wide = 0.95, reach = 1.04, foot = -0.14;
    const boundary = [[-reach, foot], [reach, foot]];
    for (let j = 0; j <= 24; j++) {
      const angle = j / 24 * Math.PI;
      boundary.push([Math.cos(angle) * reach, 1.62 + Math.sin(angle) * reach]);
    }
    const vertices = [];
    for (let j = 0; j < boundary.length; j++) {
      const a = boundary[j],
        b = boundary[(j + 1) % boundary.length];
      vertices.push(0, 1.2, 0, a[0], a[1], 0, b[0], b[1], 0);
    }
    const opening = new BufferGeometry();
    opening.setAttribute("position", new Float32BufferAttribute(vertices, 3));
    const time = this.portalTime;
    const energy = new ShaderMaterial({
      uniforms: {
        portalTime: time,
        passageTime: {
          value: -100
        },
        portalColor: {
          value: new Color(color)
        },
        portalDeep: {
          value: new Color(deep)
        },
        portalHot: {
          value: new Color(hot)
        },
        portalWide: {
          value: wide
        }
      },
      side: DoubleSide,
      depthWrite: true,
      forceSinglePass: true,
      vertexShader: `varying vec2 gatePosition;
        void main() { gatePosition=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `uniform float portalTime; uniform float passageTime; uniform vec3 portalColor; uniform vec3 portalDeep; uniform vec3 portalHot; uniform float portalWide; varying vec2 gatePosition;
        void main() {
          // Seen from high above, so the middle sits low and height counts for less.
          vec2 p=vec2(gatePosition.x,(gatePosition.y-1.2)*0.72);
          float r=length(p), a=atan(p.y,p.x), time=portalTime*0.65;
          // Broad arms winding inwards. Only low frequencies: thin threads
          // turn to noise at the few dozen pixels a gate gets on a phone.
          float wind=a+log(r+0.06)*2.1+time*1.3;
          float sway=sin(a*2.0-time*0.9+r*5.0);
          float arms=0.5+0.5*sin(wind*3.0+sway*0.7);
          float veins=0.5+0.5*sin(wind*5.0-r*7.0-time*0.8+sway);
          float body=smoothstep(0.1,0.95,arms*0.75+veins*0.35);
          float crest=smoothstep(0.72,1.0,arms)*smoothstep(0.35,0.9,veins);
          float edge=min(portalWide-abs(p.x),gatePosition.y-0.03);
          edge=min(edge,portalWide-length(vec2(p.x,max(0.0,gatePosition.y-1.62))));
          float rim=1.0-smoothstep(0.0,0.17,edge);
          float heart=exp(-r*r*26.0)*(0.85+0.15*sin(time*3.0));
          vec3 light=mix(portalDeep,portalColor,body*(0.35+0.65*smoothstep(0.85,0.15,r)));
          light+=portalHot*(crest*0.55+heart*1.1);
          light+=mix(portalColor,portalHot,0.35)*rim*rim*0.9;
          // Stars drift in it.
          vec2 sky=vec2(gatePosition.x,gatePosition.y-portalTime*0.12)*5.0, cell=floor(sky);
          float chance=fract(sin(dot(cell,vec2(12.99,78.23)))*43758.5);
          float star=smoothstep(0.32,0.0,length(fract(sky)-0.5-(fract(chance*vec2(17.0,31.0))-0.5)*0.5))*step(0.62,chance)*(0.5+0.5*sin(portalTime*2.6+chance*40.0));
          light+=portalHot*star*1.1;
          float age=portalTime-passageTime;
          float ripple=(1.0-smoothstep(0.03,0.16,abs(r-age*1.6)))*max(0.0,1.0-age);
          light+=portalHot*ripple*0.9;
          gl_FragColor=vec4(light,1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    const veil = new Mesh(opening, energy);
    veil.position.z = 0.25;
    veil.name = kind + "-portal-veil";
    stand.add(veil);
    portal.userData.passageTime = energy.uniforms.passageTime;
    const glow = new Mesh(new PlaneGeometry(4.2, 4.2).rotateX(-Math.PI / 2), new ShaderMaterial({
      uniforms: {
        portalTime: time,
        passageTime: energy.uniforms.passageTime,
        color: {
          value: new Color(color).lerp(new Color(hot), 0.5)
        }
      },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      // A breathing pool of light, and a ring that runs out when somebody passes.
      fragmentShader: `uniform vec3 color; uniform float portalTime; uniform float passageTime; varying vec2 vUv; void main(){
        vec2 p=(vUv-.5)*2.0; float r=length(p), fade=max(0.0,1.0-r), age=portalTime-passageTime;
        float ray=0.5+0.5*sin(atan(p.y,p.x)*9.0+portalTime*0.5);
        float a=fade*fade*(.34+.07*sin(portalTime*1.7))+fade*ray*smoothstep(0.1,0.45,r)*.1;
        a+=(1.0-smoothstep(0.0,0.1,abs(r-age*0.9)))*max(0.0,1.0-age)*.5*fade;
        gl_FragColor=vec4(color,a);}`
    }));
    glow.position.set(0, .24, .9);
    glow.name = kind + "-ground-light";
    portal.add(glow);
    return portal;
  }
  // The cave the creatures walk out of: the rock from models/portals.js, the dark
  // inside it with a fire somewhere far down, and the torchlight on the ground before it.
  caveMouth() {
    const portal = new Group(), cave = loaded.get("gd2portals").root.getObjectByName("gate-entrance").clone(), passageTime = { value: -100 }, portalTime = this.portalTime;
    portal.name = "entrance-portal";
    cave.name = "entrance-cave";
    cave.traverse(mesh => mesh.castShadow = mesh.receiveShadow = true);
    const dark = new Mesh(new PlaneGeometry(3.2, 3.2), new ShaderMaterial({
      uniforms: { portalTime, passageTime },
      vertexShader: `varying vec2 at; void main(){at=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      fragmentShader: `uniform float portalTime; uniform float passageTime; varying vec2 at; void main(){
        float flicker=0.85+0.1*sin(portalTime*5.3)+0.05*sin(portalTime*11.7), age=portalTime-passageTime, flare=step(0.0,age)*exp(-max(0.0,age)*2.6);
        float deep=exp(-dot(at-vec2(0.0,-0.5),(at-vec2(0.0,-0.5))*vec2(2.6,1.7)))*smoothstep(-1.35,-0.6,at.y);
        gl_FragColor=vec4(vec3(0.007,0.006,0.008)+vec3(0.5,0.16,0.035)*deep*(flicker*0.42+flare*0.8),1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
    }));
    dark.position.set(0, 1.3, -1.15);
    dark.name = "entrance-portal-veil";
    portal.add(cave, dark);
    const light = new Mesh(new PlaneGeometry(7, 4.4).rotateX(-Math.PI / 2), new ShaderMaterial({
      uniforms: { portalTime, passageTime },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 at; void main(){at=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      // A pool under each torch, flaring when somebody comes out.
      fragmentShader: `uniform float portalTime; uniform float passageTime; varying vec2 at; void main(){
        float flicker=0.9+0.07*sin(portalTime*6.1)+0.05*sin(portalTime*9.7+1.0), age=portalTime-passageTime, flare=step(0.0,age)*exp(-max(0.0,age)*2.6);
        vec2 left=(at-vec2(-2.05,-0.7))/vec2(1.5,1.5), right=(at-vec2(2.05,-0.7))/vec2(1.5,1.5), front=(at-vec2(0.0,-0.2))/vec2(2.6,1.7);
        float pools=max(0.0,1.0-length(left))+max(0.0,1.0-length(right)), out_=max(0.0,1.0-length(front));
        float a=pools*pools*0.36*flicker+out_*out_*(0.14*flicker+0.4*flare);
        gl_FragColor=vec4(1.0,0.6,0.24,a);}`
    }));
    light.position.set(0, .24, .5);
    light.name = "entrance-ground-light";
    portal.add(light);
    portal.userData.passageTime = passageTime;
    return portal;
  }
  lightPortalMaterials(root) {
    root.traverse(mesh => {
      if (!mesh.isMesh) return;
      for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        shadeUnits(material);
        if (!material.isMeshStandardMaterial && !material.isMeshLambertMaterial || material.userData.portalLight) continue;
        material.userData.portalLight = true;
        const previous = material.onBeforeCompile;
        const previousKey = material.customProgramCacheKey.call(material);
        material.onBeforeCompile = (shader, renderer) => {
          previous.call(material, shader, renderer);
          shader.vertexShader = "varying vec3 portalBounce;\nvarying float caveDark;\n" + shader.vertexShader;
          shader.vertexShader = shader.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
            vec4 portalVertex=vec4(transformed,1.0);
            #ifdef USE_INSTANCING
              portalVertex=instanceMatrix*portalVertex;
            #endif
            vec3 portalWorld=(modelMatrix*portalVertex).xyz;
            float entryLight=max(0.0,1.0-distance(portalWorld,vec3(0.0,1.0,-7.2))/2.6);
            float exitLight=max(0.0,1.0-distance(portalWorld,vec3(0.0,1.0,${this.exitPortal.position.z + 0.7}))/2.6);
            portalBounce=vec3(1.0,.42,.1)*entryLight*entryLight*.22+vec3(.02,.35,1.0)*exitLight*exitLight*.35;
            // Whatever stands in the mouth of the cave comes out of black.
            caveDark=mix(1.0,smoothstep(-8.5,-7.55,portalWorld.z),step(abs(portalWorld.x),1.75)*step(-9.4,portalWorld.z)*(1.0-smoothstep(2.3,2.8,portalWorld.y))*smoothstep(1.75,1.2,abs(portalWorld.x)));`);
          shader.fragmentShader = "varying vec3 portalBounce;\nvarying float caveDark;\n" + shader.fragmentShader;
          shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", "outgoingLight = (outgoingLight + portalBounce) * caveDark;\n#include <opaque_fragment>");
        };
        material.customProgramCacheKey = () => previousKey + "-portal-vertex-light-v5";
        material.needsUpdate = true;
      }
    });
  }
  resize() {
    let e = window.innerWidth,
      t = window.innerHeight;
    this.nextRenderAt = 0;
    this.needsRender = true;
    if (!this.renderThread && !this.workerDrawing) this.renderer.setSize(e, t, false);
    this.w = e, this.h = t, this.fit();
    if (this.renderThread) this.renderThread.resize(this);
  }
  fit() {
    let {
        w: e,
        h: t
      } = this,
      n = this.camera,
      i = this.frame.top,
      s = this.frame.bottom,
      a = Math.max(100, t - i - s);
    const left = this.frame.left || 0;
    const availableWidth = Math.max(100, e - left - (this.frame.right || 0));
    n.aspect = e / t, n.clearViewOffset(), n.updateProjectionMatrix();
    let o = new Vector3(0, 0, 0.4),
      c = new Vector3(0, Math.sin(this.pitch), Math.cos(this.pitch)),
      l = [],
      h = 11 / 2 + 0.35,
      u = 15 / 2 + 0.35;
    for (let p of [-h, h]) for (let _ of [-u - 0.9, u + 1.6]) l.push(new Vector3(p, 0, _));
    let d = 5,
      f = 120,
      g = null;
    for (let p = 0; p < 30; p++) {
      let _ = (d + f) / 2;
      n.position.copy(o).addScaledVector(c, _), n.lookAt(o), n.updateMatrixWorld(), g = screenBounds(l, n, e, t), g.w <= availableWidth * 0.97 && g.h <= a * 0.98 ? f = _ : d = _;
    }
    n.position.copy(o).addScaledVector(c, f), n.lookAt(o), n.updateMatrixWorld(), g = screenBounds(l, n, e, t);
    let x = i + a / 2,
      m = (g.y0 + g.y1) / 2;
    n.setViewOffset(e, t, (g.x0 + g.x1) / 2 - left - availableWidth / 2, m - x, e, t), n.updateProjectionMatrix();
  }
  makeRenderer(e) {
    let t = new WebGLRenderer({
      canvas: e,
      antialias: this.pixelRatio() <= 1.5,
      stencil: true,
      preserveDrawingBuffer: false,
      powerPreference: "high-performance"
    });
    t.debug.checkShaderErrors = false;
    t.localClippingEnabled = true;
    return t.setPixelRatio(this.pixelRatio()), t.outputColorSpace = SRGBColorSpace, t.toneMapping = NeutralToneMapping, t.toneMappingExposure = 1.15, t.shadowMap.enabled = true, t.shadowMap.autoUpdate = true, t.shadowMap.type = 2, this.lostAt = 0, e.addEventListener("webglcontextlost", () => {
      this.lostAt = performance.now();
    }), e.addEventListener("webglcontextrestored", () => {
      this.lostAt = 0;
      this.staticTarget = this.displayTarget = null;
      this.drawFence = null;
      this.nextRenderAt = 0;
      this.staticDirty = true;
      this.shadowReady = false;
    }), t;
  }
  renderCachedScene() {
    this.renderer.setRenderTarget(null);
    this.drawActors();
  }
  updateShadows() {
    const view = this.actorView;
    if (this.quality !== "high" && this.quality !== undefined) {
      this.sun.shadow.autoUpdate = false;
      this.sun.shadow.needsUpdate = this.shadowDirty || !this.shadowReady || this.shadowView !== view || this.shadowVersion !== view?.towerVersion;
      this.shadowReady = true;
      this.shadowView = view;
      // Creatures cast nothing here, so only a tower change redraws the map.
      this.shadowVersion = view?.towerVersion;
      this.shadowDirty = false;
      return;
    }
    let changed = this.shadowDirty || !this.shadowReady || this.shadowView !== view;
    const pose = [];
    if (view) {
      view.root.updateMatrixWorld(true);
      // Skinned creatures change their silhouette even at a fixed position.
      if (view.creeps.size) changed = true;
      for (const tower of view.towers.values()) tower.obj.traverse(mesh => {
        if (!mesh.castShadow) return;
        if (mesh.isSkinnedMesh) changed = true;
        pose.push(mesh.visible, ...mesh.matrixWorld.elements);
      });
      for (const shot of view.shots?.values() || []) shot.traverse(mesh => {
        if (mesh.castShadow) pose.push(mesh.uuid, mesh.visible, ...mesh.matrixWorld.elements);
      });
      changed ||= this.shadowVersion !== view.visualVersion;
    }
    const previous = this.shadowPose || [];
    changed ||= pose.length !== previous.length || pose.some((value, index) => value !== previous[index]);
    this.sun.shadow.autoUpdate = false;
    this.sun.shadow.needsUpdate = !!changed;
    this.shadowPose = pose;
    this.shadowView = view;
    this.shadowVersion = view?.visualVersion;
    this.shadowReady = true;
    this.shadowDirty = false;
  }
  drawActors(draw) {
    const view = this.actorView;
    if (!view) {
      if (draw) draw();
      else this.renderer.render(this.scene, this.camera);
      return;
    }
    if (this.batchVersion !== view.visualVersion || this.batchView !== view) {
      if (this.batchView !== view && this.towerBatches) for (const batch of this.towerBatches) {
        this.scene.remove(batch.mesh);
        batch.mesh.dispose();
      }
      if (this.batchView !== view) this.actorBatchPool = new Map();
      const inTower = node => {
        while (node && node.name !== "tower") node = node.parent;
        return !!node;
      };
      const groups = new Map();
      const collect = mesh => {
        if (!mesh.isMesh || mesh.isSkinnedMesh || Array.isArray(mesh.material) || mesh.material.transparent) return;
        const key = mesh.geometry.uuid + ":" + mesh.material.uuid;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(mesh);
      };
      for (const tower of view.towers.values()) tower.obj.traverse(collect);
      for (const creature of view.creeps.values()) {
        let skinned = false;
        creature.obj.traverse(mesh => {
          if (mesh.isSkinnedMesh) skinned = true;
        });
        if (!skinned) creature.obj.traverse(collect);
      }
      for (const batch of this.actorBatchPool.values()) batch.sources = [];
      this.towerBatches = [];
      for (const [key, sources] of groups) {
        let batch = this.actorBatchPool.get(key);
        if (!batch || batch.mesh.instanceMatrix.count < sources.length) {
          if (batch) {
            this.scene.remove(batch.mesh);
            batch.mesh.dispose();
          }
          const first = sources[0],
            capacity = Math.max(16, 2 ** Math.ceil(Math.log2(sources.length)));
          const mesh = new InstancedMesh(first.geometry, first.material, capacity);
          // Phones keep the shadows of towers only, so the drawing worker tells them apart by name.
          mesh.name = sources.some(inTower) ? "tower-actors" : "arena-actors";
          mesh.frustumCulled = false;
          mesh.receiveShadow = first.receiveShadow;
          mesh.castShadow = sources.some(source => source.castShadow);
          mesh.visible = false;
          this.scene.add(mesh);
          batch = {
            mesh,
            sources,
            hidden: []
          };
          this.actorBatchPool.set(key, batch);
        }
        batch.sources = sources;
        batch.mesh.castShadow = sources.some(source => source.castShadow);
        this.towerBatches.push(batch);
      }
      this.batchVersion = view.visualVersion;
      this.batchView = view;
    }
    view.root.updateMatrixWorld(true);
    for (const batch of this.towerBatches) {
      let count = 0;
      batch.hidden.length = 0;
      for (const source of batch.sources) {
        if (!source.visible) continue;
        batch.mesh.setMatrixAt(count++, source.matrixWorld);
        source.visible = false;
        batch.hidden.push(source);
      }
      batch.mesh.count = count;
      batch.mesh.instanceMatrix.needsUpdate = true;
      batch.mesh.visible = view.root.visible;
    }
    try {
      if (draw) draw();
      else this.renderer.render(this.scene, this.camera);
    } finally {
      for (const batch of this.towerBatches) {
        for (const source of batch.hidden) source.visible = true;
        batch.mesh.visible = false;
      }
    }
  }
  render(prepare) {
    if (this.renderThread) {
      if (this.renderThread.busy) return false;
      if (prepare) prepare();
      this.updateShadows();
      const now = this.lastFrame = performance.now();
      if (this.portalTime) this.portalTime.value = this.portalMotion.matches ? 0 : now / 1e3;
      if (this.portalMaterialsDirty) {
        this.lightPortalMaterials(this.scene);
        this.portalMaterialsDirty = false;
      }
      this.drawActors(() => this.renderThread.render(this));
      this.needsRender = false;
      return true;
    }
    if (this.lostAt) {
      if (performance.now() - this.lostAt > 3e3 && this.rebuilds < 3) {
        this.rebuilds++;
        let e = this.renderer.domElement,
          t = e.cloneNode(false);
        e.replaceWith(t), this.renderer = this.makeRenderer(t), this.renderer.setSize(this.w, this.h, false);
        this.staticTarget = this.displayTarget = null;
        this.drawFence = null;
        this.nextRenderAt = 0;
      }
      return false;
    }
    const gl = this.renderer.getContext();
    if (gl.isContextLost()) return false;
    if (navigator.scheduling && navigator.scheduling.isInputPending({
      includeContinuous: true
    })) return false;
    if (prepare) prepare();
    this.phoneMaterials();
    const now = performance.now();
    this.lastFrame = now;
    if (this.portalTime) this.portalTime.value = this.portalMotion.matches ? 0 : now / 1e3;
    this.updateShadows();
    if (!this.portalMaterialsReady || this.portalMaterialsDirty) {
      this.lightPortalMaterials(this.scene);
      this.portalMaterialsReady = true;
      this.portalMaterialsDirty = false;
    }
    this.drawStartedAt = now;
    this.renderCachedScene();
    this.needsRender = false;
    return true;
  }
  // The cell under a point; for something larger, its top left cell when the
  // point is its middle.
  pick(e, t, size = 1) {
    let n = new Vector2(e / this.w * 2 - 1, -(t / this.h) * 2 + 1),
      i = new Raycaster();
    i.setFromCamera(n, this.camera);
    let s = new Vector3();
    if (!i.ray.intersectPlane(new Plane(new Vector3(0, 1, 0), -0.07), s)) return null;
    let a = Math.floor(s.x + 11 / 2),
      o = Math.floor(s.z + 15 / 2);
    if (a < 0 || o < 0 || a >= 11 || o >= 15) return null;
    if (size === 1) return { c: a, r: o };
    const from = (at, cells) => Math.max(0, Math.min(cells - size, Math.round(at + cells / 2 - size / 2)));
    return { c: from(s.x, 11), r: from(s.z, 15) };
  }
  toScreen(e) {
    let t = e.clone().project(this.camera);
    return {
      x: (t.x + 1) / 2 * this.w,
      y: (1 - t.y) / 2 * this.h
    };
  }
};
function screenBounds(r, e, t, n) {
  let i = 1 / 0,
    s = -1 / 0,
    a = 1 / 0,
    o = -1 / 0;
  for (let c of r) {
    let l = c.clone().project(e),
      h = (l.x + 1) / 2 * t,
      u = (1 - l.y) / 2 * n;
    i = Math.min(i, h), s = Math.max(s, h), a = Math.min(a, u), o = Math.max(o, u);
  }
  return {
    x0: i,
    x1: s,
    y0: a,
    y1: o,
    w: s - i,
    h: o - a
  };
}
