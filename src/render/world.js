// The three.js renderer, camera, lights and the shared scene every arena view
// draws into, plus instanced batching of towers and creatures.
import { MeshStandardMaterial, Scene, Color, PerspectiveCamera, HemisphereLight, DirectionalLight, Matrix4, Vector3, PlaneGeometry, Float32BufferAttribute, Mesh, BufferGeometry, InstancedMesh, Quaternion, Euler, Plane, DoubleSide, Group, ShaderMaterial, ShaderChunk, WebGLRenderer, SRGBColorSpace, NeutralToneMapping, Vector2, Raycaster } from "../vendor/three/three.module.js";
import { RoundedBoxGeometry } from "../vendor/three/addons/geometries/RoundedBoxGeometry.js";
import { START, GOAL } from "../rules/config.js";
import { loaded } from "../models/models.js";
import { shadeUnits } from "../models/unit-shader.js";
import { surroundings } from "./surroundings.js";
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
      for (const m of Array.isArray(node.material) ? node.material : [node.material]) if ("seaWave" in m.userData) {
        m.onBeforeCompile = () => {};
        m.customProgramCacheKey = () => "phone-water";
        m.needsUpdate = true;
      }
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
    for (const x of [-10, 10]) for (const y of [-2.4, 4.2]) for (const z of [-12.5, 12.5]) {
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
  islandContour(angle) {
    return 1 + 0.018 * Math.sin(angle * 3 + 0.6) + 0.012 * Math.sin(angle * 7 - 0.4);
  }
  islandRho(x, z) {
    const angle = Math.atan2(z / 11.4, x / 8.6);
    return Math.pow(Math.pow(Math.abs(x) / 8.6, 6) + Math.pow(Math.abs(z) / 11.4, 6), 1 / 6) / this.islandContour(angle);
  }
  islandRim() {
    if (this.rim) return this.rim;
    const samples = [],
      lengths = [0],
      rim = [],
      count = 128;
    for (let j = 0; j <= 1024; j++) {
      const angle = j / 1024 * Math.PI * 2,
        cos = Math.cos(angle),
        sin = Math.sin(angle);
      const shape = Math.pow(Math.pow(Math.abs(cos), 6) + Math.pow(Math.abs(sin), 6), -1 / 6) * this.islandContour(angle);
      samples.push([cos * shape * 8.6, sin * shape * 11.4]);
      j && lengths.push(lengths[j - 1] + Math.hypot(samples[j][0] - samples[j - 1][0], samples[j][1] - samples[j - 1][1]));
    }
    for (let i = 0, k = 0; i < count; i++) {
      const target = i / count * lengths[1024];
      while (lengths[k + 1] < target) k++;
      const f = (target - lengths[k]) / (lengths[k + 1] - lengths[k]);
      rim.push({
        x: samples[k][0] + (samples[k + 1][0] - samples[k][0]) * f,
        z: samples[k][1] + (samples[k + 1][1] - samples[k][1]) * f
      });
    }
    rim.forEach((point, i) => {
      const next = rim[(i + 1) % count],
        previous = rim[(i + count - 1) % count];
      const tx = next.x - previous.x,
        tz = next.z - previous.z,
        length = Math.hypot(tx, tz);
      point.nx = tz / length, point.nz = -tx / length;
    });
    return this.rim = rim;
  }
  groundHeight(x, z) {
    const rho = this.islandRho(x, z);
    if (rho > 1) return -2.35;
    return -0.32 + Math.sin(x * 1.7) * Math.sin(z * 1.3) * 0.03 * Math.max(0, Math.min(1, (0.92 - rho) / 0.1));
  }
  ground() {
    const rim = this.islandRim(),
      count = rim.length,
      sea = -2.35;
    const deep = new Color(0x4aa3b4),
      shallow = new Color(0x86d4cf),
      color = new Color();
    const near = new PlaneGeometry(32, 38, 40, 40),
      nearColors = [];
    for (let j = 0; j < near.attributes.position.count; j++) {
      const rho = this.islandRho(near.attributes.position.getX(j), -near.attributes.position.getY(j));
      color.copy(shallow).lerp(deep, Math.max(0, Math.min(1, (rho - 1.02) / 0.7)));
      nearColors.push(color.r, color.g, color.b);
    }
    near.setAttribute("color", new Float32BufferAttribute(nearColors, 3));
    // The island completely covers these triangles. Avoid shading underwater
    // pixels without changing any visible coastline or moving surface.
    const exposed = [];
    for (let i = 0; i < near.index.count; i += 3) {
      const triangle = [0,1,2].map(j => near.index.getX(i+j));
      if (triangle.every(j => this.islandRho(near.attributes.position.getX(j),
        -near.attributes.position.getY(j)) < .94)) continue;
      exposed.push(...triangle);
    }
    near.setIndex(exposed);
    const water = new Mesh(near, new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9
    }));
    water.name = "island-water";
    water.renderOrder = 4;
    water.rotation.x = -Math.PI / 2, water.position.y = sea, water.receiveShadow = true;
    // Near water fully covers this rectangle. A ring avoids lighting the same
    // sea twice, without changing the visible surface or shoreline.
    const farGeometry = new BufferGeometry();
    const farVertices = [];
    for (const [x0,y0,x1,y1] of [
      [-1000,-1000,1000,-19],[-1000,19,1000,1000],
      [-1000,-19,-16,19],[16,-19,1000,19]
    ]) farVertices.push(x0,y0,0,x1,y0,0,x1,y1,0,x0,y0,0,x1,y1,0,x0,y1,0);
    farGeometry.setAttribute("position",new Float32BufferAttribute(farVertices,3));
    farGeometry.computeVertexNormals();
    const far = new Mesh(farGeometry, new MeshStandardMaterial({
      color: deep,
      roughness: 0.9
    }));
    far.name = "island-water-far";
    far.renderOrder = 5;
    far.rotation.x = -Math.PI / 2, far.position.y = sea - 0.03;
    this.scene.add(water, far);
    this.scene.background = new Color(0x8fd0da);
    this.seaWaves(water.material);
    const top = [0, this.groundHeight(0, 0), 0],
      topColors = [],
      faces = [],
      rings = 18;
    const grass = new Color(0x9fd37a),
      dark = new Color(0x86c066),
      light = new Color(0xb9e394),
      earth = new Color(0xc9b184),
      ash = new Color(0x8d7a86),
      cinder = new Color(0x74616f);
    const paint = (x, z) => {
      const g = Math.sin(x * 0.45 + Math.sin(z * 0.3) * 2) * 0.5 + Math.sin(z * 0.52 - x * 0.2) * 0.5;
      color.copy(grass).lerp(g > 0 ? light : dark, Math.min(1, Math.abs(g)) * 0.8);
      // Burnt and grey where the goblins come from, brightest by the keep.
      const speck = Math.sin(x * 3.1 + Math.sin(z * 2.3) * 1.7) * Math.sin(z * 2.7 + x * 0.6);
      const burnt = Math.max(0, Math.min(1, (-z - 6.1 + g * 0.7 + speck * 0.35) / 2.4));
      color.lerp(light, Math.max(0, z - 6) * 0.07).multiplyScalar(1 + speck * 0.05);
      color.lerp(speck > 0.1 ? cinder : ash, burnt * 0.88);
      const edge = Math.max(Math.abs(x) - 5.8, Math.abs(z) - 7.8);
      if (edge > 0 && edge < 1.2) color.lerp(earth, (1 - edge / 1.2) * 0.45 * (1 - burnt * 0.7));
      topColors.push(color.r, color.g, color.b);
    };
    paint(0, 0);
    for (let k = 1; k <= rings; k++) for (let i = 0; i < count; i++) {
      const x = rim[i].x * k / rings,
        z = rim[i].z * k / rings;
      top.push(x, k === rings ? -0.32 : this.groundHeight(x, z), z), paint(x, z);
    }
    for (let i = 0; i < count; i++) faces.push(0, 1 + (i + 1) % count, 1 + i);
    for (let k = 1; k < rings; k++) for (let i = 0; i < count; i++) {
      const a = 1 + (k - 1) * count + i,
        b = 1 + (k - 1) * count + (i + 1) % count;
      faces.push(a, b, a + count, b, b + count, a + count);
    }
    const plateau = new BufferGeometry();
    // The opaque board covers this interior at every camera angle.
    const exposedLand = [];
    for (let i = 0; i < faces.length; i += 3) {
      const triangle = faces.slice(i, i + 3);
      if (triangle.every(j => Math.abs(top[j * 3]) < 5.5 &&
          Math.abs(top[j * 3 + 2]) < 7.5)) continue;
      exposedLand.push(...triangle);
    }
    plateau.setAttribute("position", new Float32BufferAttribute(top, 3)), plateau.setAttribute("color", new Float32BufferAttribute(topColors, 3));
    plateau.setIndex(faces), plateau.computeVertexNormals();
    plateau.setIndex(exposedLand);
    const land = new Mesh(plateau, new MeshStandardMaterial({
      vertexColors: true,
      roughness: 1
    }));
    land.name = "island-terrain";
    land.renderOrder = 3;
    land.receiveShadow = true, this.scene.add(land);
    const rows = [0, 0.1, 0.3, 0.52, 0.787, 1],
      lean = [0, 0.06, 0.26, 0.4, 0.58, 0.72];
    const hash = (i, r) => {
      const v = Math.sin(i * 12.9898 + r * 78.233) * 43758.5453;
      return v - Math.floor(v);
    };
    const corner = (i, r) => {
      i %= count;
      const wobble = r > 0 && r < 4 ? (hash(i, r) - 0.5) * (r === 1 ? 0.14 : 0.32) : 0;
      const out = lean[r] + wobble,
        drop = rows[r] * 2.58 + (r > 0 && r < 4 ? (hash(i + 0.5, r) - 0.5) * 0.16 : 0);
      return [rim[i].x + rim[i].nx * out, -0.32 - drop, rim[i].z + rim[i].nz * out];
    };
    const lip = [new Color(0x86c066), new Color(0x7cb85a)],
      soil = [new Color(0x9c7a55), new Color(0xa98760)];
    const strata = [new Color(0xcfc3a8), new Color(0xb9ab8e), new Color(0xd9cfb6)],
      wet = new Color(0x8f8670);
    const cliff = [],
      cliffColors = [];
    const facet = (a, b, c, i, r, half) => {
      cliff.push(...a, ...b, ...c);
      const y = (a[1] + b[1] + c[1]) / 3,
        depth = -0.32 - y,
        h = hash(i + half * 0.37, r + 3);
      if (depth < 0.22) color.copy(h < 0.72 ? lip[half] : soil[0]);else if (depth < 0.6) color.copy(h < 0.8 ? soil[half] : strata[1]);else if (y < sea + 0.3) color.copy(wet);else color.copy(strata[Math.floor((depth + 0.2 * Math.sin(i * 0.31)) / 0.45) % 3]).multiplyScalar(0.96 + h * 0.08);
      if (depth < 0.6) color.lerp(ash, Math.max(0, Math.min(1, (-a[2] - 6.5) / 2.5)) * 0.8);
      for (let v = 0; v < 3; v++) cliffColors.push(color.r, color.g, color.b);
    };
    for (let i = 0; i < count; i++) for (let r = 0; r < rows.length - 1; r++) {
      const a = corner(i, r),
        b = corner(i + 1, r),
        c = corner(i, r + 1),
        d = corner(i + 1, r + 1);
      facet(a, b, c, i, r, 0), facet(b, d, c, i, r, 1);
    }
    const walls = new BufferGeometry();
    walls.setAttribute("position", new Float32BufferAttribute(cliff, 3)), walls.setAttribute("color", new Float32BufferAttribute(cliffColors, 3));
    walls.computeVertexNormals();
    const cliffs = new Mesh(walls, new MeshStandardMaterial({
      vertexColors: true,
      roughness: 1,
      flatShading: true
    }));
    cliffs.name = "island-cliffs";
    cliffs.renderOrder = 3;
    cliffs.castShadow = true, cliffs.receiveShadow = true, this.scene.add(cliffs);
    const foam = [],
      foamColors = [],
      foamFaces = [],
      white = new Color(0xe4f6f1);
    for (let i = 0; i < count; i++) for (const [out, tone] of [[0.5, white], [0.82 + hash(i, 9) * 0.25, white], [1.35, shallow]]) {
      foam.push(rim[i].x + rim[i].nx * out, sea + 0.015, rim[i].z + rim[i].nz * out), foamColors.push(tone.r, tone.g, tone.b);
    }
    for (let i = 0; i < count; i++) for (let r = 0; r < 2; r++) {
      const a = i * 3 + r,
        b = (i + 1) % count * 3 + r;
      foamFaces.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const surf = new BufferGeometry();
    surf.setAttribute("position", new Float32BufferAttribute(foam, 3)), surf.setAttribute("color", new Float32BufferAttribute(foamColors, 3));
    surf.setIndex(foamFaces), surf.computeVertexNormals();
    const shore = new Mesh(surf, new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9
    }));
    shore.name = "island-foam";
    shore.renderOrder = 4;
    this.seaWaves(shore.material, surf, rim);
    shore.receiveShadow = true, this.scene.add(shore);
  }
  seaWaves(material, foam, rim) {
    material.userData.seaWave = !!foam;
    material.roughness = 0.7;
    const time = this.seaTime || (this.seaTime = {
      value: 0
    });
    if (foam) {
      const sway = [];
      for (let i = 0; i < rim.length; i++) for (const weight of [0, 1, 0.7]) sway.push(rim[i].nx, rim[i].nz, weight, i * 0.21);
      foam.setAttribute("foamSway", new Float32BufferAttribute(sway, 4));
    }
    material.customProgramCacheKey = () => foam ? "sea-foam-constant-surface" : "sea-constant-surface";
    material.onBeforeCompile = shader => {
      shader.uniforms.seaTime = time;
      shader.vertexShader = "attribute vec4 foamSway;\nvarying vec3 vSeaWave;\n" + shader.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
        ${foam ? "transformed.xz += foamSway.xy * foamSway.z * (0.5 + 0.5 * sin(seaTime * 0.9 + foamSway.w)) * 0.22;" : ""}
        vec2 seaXZ = (modelMatrix * vec4(transformed, 1.0)).xz;
        vec2 d1 = vec2(0.94, 0.33), d2 = vec2(-0.51, 0.86), d3 = vec2(0.2, -0.98);
        float a1 = dot(d1, seaXZ) * 0.9 - seaTime * 0.7, a2 = dot(d2, seaXZ) * 1.4 - seaTime * 0.95, a3 = dot(d3, seaXZ) * 2.3 - seaTime * 1.3;
        vec2 slope = d1 * cos(a1) * 0.2 + d2 * cos(a2) * 0.13 + d3 * cos(a3) * 0.07;
        vSeaWave = vec3(slope, (sin(a1) * 0.6 + sin(a2) * 0.4) * 0.06);`).replace("void main() {", "uniform float seaTime;\nvoid main() {");
      shader.fragmentShader = "varying vec3 vSeaWave;\n" + shader.fragmentShader.replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        normal = normalize((viewMatrix * vec4(-vSeaWave.x, 1.0, -vSeaWave.y, 0.0)).xyz);
        diffuseColor.rgb *= 1.0 + vSeaWave.z;`);
      // Both water and foam remain planar: waves change their shading normals,
      // not their geometric normals. Their material parameters are fixed.
      shader.fragmentShader = shader.fragmentShader
        .replace("uniform float roughness;", "const float roughness = 0.7;")
        .replace("uniform float metalness;", "const float metalness = 0.0;")
        .replace("#include <lights_physical_fragment>", ShaderChunk.lights_physical_fragment
          .replace("vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );", "")
          .replace("float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );", "float geometryRoughness = 0.0;"));
    };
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
    let n = this.entrancePortal = this.makePortal("entrance", 0xff3a1c, 0x3a0410, 0xffb04a);
    n.position.set(colX(START.c), -0.18, rowZ(START.r) - 0.85), this.scene.add(n);
    this.exitPortal = this.makePortal("exit", 0x1f7dff, 0x06205e, 0x9fe8ff);
    this.exitPortal.position.set(colX(GOAL.c), -0.15, rowZ(GOAL.r) + 0.85);
    this.scene.add(this.exitPortal);
    this.creaturePortalPlanes = [new Plane(new Vector3(0, 0, 1), -n.position.z - 0.315), new Plane(new Vector3(0, 0, -1), this.exitPortal.position.z + 0.315)];
    this.creaturePortalMaterials = new WeakMap();
    this.scene.add(surroundings(this));
  }
  makePortal(kind, color, deep, hot) {
    const portal = new Group();
    portal.name = kind + "-portal";
    // gate-entrance and gate-exit (models/portals.js) are built round this opening.
    const gate = loaded.get("gd2portals").root.getObjectByName("gate-" + kind).clone();
    gate.name = kind + "-stone-arch";
    gate.traverse(mesh => {
      mesh.receiveShadow = true;
      mesh.castShadow = mesh.name !== "gate-exit-crest";
    });
    // The crest and windows of the exit shine in the colour of the keep's owner.
    if (kind === "exit") gate.traverse(mesh => {
      if (mesh.isMesh && mesh.material.emissive?.getHex()) this.exitGlowMaterial = mesh.material;
    });
    portal.add(gate);
    const boundary = [[-0.84, 0.03], [0.84, 0.03]];
    for (let j = 0; j <= 24; j++) {
      const angle = j / 24 * Math.PI;
      boundary.push([Math.cos(angle) * 0.84, 1.62 + Math.sin(angle) * 0.84]);
    }
    const vertices = [];
    for (let j = 0; j < boundary.length; j++) {
      const a = boundary[j],
        b = boundary[(j + 1) % boundary.length];
      vertices.push(0, 1.2, 0, a[0], a[1], 0, b[0], b[1], 0);
    }
    const opening = new BufferGeometry();
    opening.setAttribute("position", new Float32BufferAttribute(vertices, 3));
    const time = this.portalTime || (this.portalTime = {
      value: 0
    });
    this.portalMotion = this.portalMotion || matchMedia("(prefers-reduced-motion: reduce)");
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
        portalFire: {
          value: kind === "entrance" ? 1 : 0
        }
      },
      side: DoubleSide,
      depthWrite: true,
      forceSinglePass: true,
      vertexShader: `varying vec2 gatePosition;
        void main() { gatePosition=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `uniform float portalTime; uniform float passageTime; uniform vec3 portalColor; uniform vec3 portalDeep; uniform vec3 portalHot; uniform float portalFire; varying vec2 gatePosition;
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
          float edge=min(0.84-abs(p.x),gatePosition.y-0.03);
          edge=min(edge,0.84-length(vec2(p.x,max(0.0,gatePosition.y-1.62))));
          float rim=1.0-smoothstep(0.0,0.17,edge);
          float heart=exp(-r*r*26.0)*(0.85+0.15*sin(time*3.0));
          vec3 light=mix(portalDeep,portalColor,body*(0.35+0.65*smoothstep(0.85,0.15,r)));
          light+=portalHot*(crest*0.55+heart*1.1);
          light+=mix(portalColor,portalHot,0.35)*rim*rim*0.9;
          // Tongues of flame climb out of the skull's gate; stars drift in the keep's.
          float lick=sin(p.x*9.0+sin(gatePosition.y*4.0-portalTime*3.0)*1.4)*0.5+0.5;
          float flame=smoothstep(0.75,0.0,gatePosition.y/(0.35+1.1*lick*(0.75+0.25*sin(portalTime*4.3+p.x*6.0))));
          light+=mix(portalColor,portalHot,flame)*flame*0.8*portalFire;
          vec2 sky=vec2(gatePosition.x,gatePosition.y-portalTime*0.12)*5.0, cell=floor(sky);
          float chance=fract(sin(dot(cell,vec2(12.99,78.23)))*43758.5);
          float star=smoothstep(0.32,0.0,length(fract(sky)-0.5))*step(0.62,chance)*(0.5+0.5*sin(portalTime*2.6+chance*40.0));
          light+=portalHot*star*1.1*(1.0-portalFire);
          float age=portalTime-passageTime;
          float ripple=(1.0-smoothstep(0.03,0.16,abs(r-age*1.6)))*max(0.0,1.0-age);
          light+=portalHot*ripple*0.9;
          gl_FragColor=vec4(light,1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    const veil = new Mesh(opening, energy);
    veil.position.z = 0.315;
    veil.name = kind + "-portal-veil";
    portal.add(veil);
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
    glow.position.set(0, .24, .6);
    glow.name = kind + "-ground-light";
    portal.add(glow);
    return portal;
  }
  // The Stronghold grows with its own research: how many stages stand.
  setKeepLevel(level) {
    this.keepStages ||= this.exitPortal.getObjectByName("exit-stone-arch").children.filter(node => node.name === "keep-stage");
    this.keepStages.forEach((stage, i) => stage.visible = i < level);
  }
  setKeepColor(e) {
    this.exitGlowMaterial?.emissive.set(e).multiplyScalar(0.9);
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
          shader.vertexShader = "varying vec3 portalBounce;\n" + shader.vertexShader;
          shader.vertexShader = shader.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
            vec4 portalVertex=vec4(transformed,1.0);
            #ifdef USE_INSTANCING
              portalVertex=instanceMatrix*portalVertex;
            #endif
            vec3 portalWorld=(modelMatrix*portalVertex).xyz;
            float entryLight=max(0.0,1.0-distance(portalWorld,vec3(0.0,1.0,-7.2))/2.6);
            float exitLight=max(0.0,1.0-distance(portalWorld,vec3(0.0,1.0,${this.exitPortal.position.z + 0.7}))/2.6);
            portalBounce=vec3(1.0,.055,.02)*entryLight*entryLight*.35+vec3(.02,.35,1.0)*exitLight*exitLight*.35;`);
          shader.fragmentShader = "varying vec3 portalBounce;\n" + shader.fragmentShader;
          shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", "outgoingLight += portalBounce;\n#include <opaque_fragment>");
        };
        material.customProgramCacheKey = () => previousKey + "-portal-vertex-light-v4";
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
      if (this.seaTime) this.seaTime.value = now / 1e3;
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
    this.seaTime && (this.seaTime.value = now / 1e3);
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
  pick(e, t) {
    let n = new Vector2(e / this.w * 2 - 1, -(t / this.h) * 2 + 1),
      i = new Raycaster();
    i.setFromCamera(n, this.camera);
    let s = new Vector3();
    if (!i.ray.intersectPlane(new Plane(new Vector3(0, 1, 0), -0.07), s)) return null;
    let a = Math.floor(s.x + 11 / 2),
      o = Math.floor(s.z + 15 / 2);
    return a < 0 || o < 0 || a >= 11 || o >= 15 ? null : {
      c: a,
      r: o
    };
  }
  // Whether a point on screen is on the Stronghold, behind the exit.
  onKeep(x, y) {
    const corner = (dx, dz) => this.toScreen(new Vector3(this.exitPortal.position.x + dx, 0, this.exitPortal.position.z + dz));
    const a = corner(-2.6, -.35), b = corner(2.6, 3.4);
    return x >= a.x && x <= b.x && y >= a.y && y <= b.y;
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
