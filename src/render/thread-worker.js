import {WebGLRenderer, ObjectLoader, Object3D, Plane, Vector3, Source, PerspectiveCamera, MeshStandardMaterial,
  SRGBColorSpace, NeutralToneMapping, ShaderChunk} from "../vendor/three/three.module.js";
import {World} from "./world.js";
import {blow} from "./wind.js";
import {ShadowCache} from "./shadow-cache.js";
import {DirtyRegions} from "./dirty-regions.js";
import {SceneryCache} from "./scenery-cache.js";
import {shadowSize} from "./quality.js";
import {shareViewLookup} from "./physical-shader.js";
import {campMessage} from "./camp-worker.js";

let renderer, scene, camera = new PerspectiveCamera(), size, quality;
const objects = new Map(), ids = new Map();
const loader = new ObjectLoader();
const libraries = {geometries: {}, materials: {}, textures: {}, images: {}, shapes: {}, skeletons: {}, animations: {}};
const skeletonRecords = new Map();
const waterWorld = {seaTime: {value: 0}, windTime: {value: 0}};
let shadowCache, sceneryCache, profileReference;
let floatLinear;
let dynamic = new Set();

function resize(data) {
  size = {width: data.width, height: data.height, ratio: data.ratio};
  if (renderer.getPixelRatio() !== data.ratio) renderer.setPixelRatio(data.ratio);
  renderer.setSize(data.width, data.height, false);
}
function applyCamera(data) {
  if (data.uuid) { camera = loader.parseObject(data); return; }
  camera.matrix.fromArray(data.matrix);
  camera.matrix.decompose(camera.position, camera.quaternion, camera.scale);
  camera.projectionMatrix.fromArray(data.projection);
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  camera.near = data.near; camera.far = data.far;
  camera.updateMatrixWorld(true);
}
function simplify(material) {
  if (!material.isMeshPhysicalMaterial) return material;
  const simple = new MeshStandardMaterial();
  for (const name of ["color", "emissive"]) simple[name].copy(material[name]);
  for (const name of ["map", "normalMap", "roughnessMap", "metalnessMap", "emissiveMap",
    "roughness", "metalness", "opacity", "transparent", "alphaTest", "side", "depthWrite",
    "depthTest", "clippingPlanes", "clipShadows", "vertexColors"]) simple[name] = material[name];
  simple.uuid = material.uuid;
  simple.userData = {...material.userData};
  return simple;
}
function configureMaterial(material) {
  delete material.userData.portalLight;
  if ("seaWave" in material.userData && quality === "high")
    World.prototype.seaWaves.call(waterWorld, material, material.userData.seaWave ? {setAttribute() {}} : null, []);
  blow(material, waterWorld.windTime);
  if (material.isMeshStandardMaterial && !material.isMeshPhysicalMaterial && !material.roughnessMap && !material.metalnessMap) {
    const previous = material.onBeforeCompile, key = material.customProgramCacheKey(), fullyRough = material.roughness === 1;
    material.onBeforeCompile = (shader, renderer) => {
      previous.call(material, shader, renderer);
      if (fullyRough) {
        shader.fragmentShader = shader.fragmentShader.replace("uniform float roughness;", "const float roughness = 1.0;");
        shader.fragmentShader = shader.fragmentShader.replace("#include <lights_physical_fragment>",
          ShaderChunk.lights_physical_fragment
            .replace("vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );", "")
            .replace("float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );", "float geometryRoughness = 0.0;"));
      }
      shareViewLookup(shader, floatLinear);
    };
    material.customProgramCacheKey = () => key + `-shared-view-${fullyRough}`;
  }
}
function standsStill(node) {
  for (; node; node = node.parent) if (node.name === "tower" || node.name === "tower-actors") return true;
  return false;
}
function applyTier(next, dynamic) {
  if (next !== quality) {
    quality = next;
    for (const [id, material] of Object.entries(libraries.materials)) {
      if (quality !== "high") {
        const simple = simplify(material);
        if (simple !== material) {
          libraries.materials[id] = simple;
          for (const node of objects.values()) if (node.material) node.material = Array.isArray(node.material)
            ? node.material.map(m => m === material ? simple : m) : node.material === material ? simple : node.material;
          material.dispose();
        }
        if ("seaWave" in material.userData) {
          const m = libraries.materials[id];
          m.onBeforeCompile = () => {};
          m.customProgramCacheKey = () => "phone-water";
          m.needsUpdate = true;
          delete m.userData.portalLight;
        }
      }
    }
    sceneryCache.key = null;
  }
  for (const node of objects.values()) {
    if (node.isLight && node.shadow) {
      const size = shadowSize(quality);
      if (node.shadow.mapSize.x !== size) {
        node.shadow.map?.dispose(); node.shadow.map = null;
        node.shadow.mapSize.set(size, size); node.shadow.needsUpdate = true;
      }
    }
    // Creatures retain their soft contact footprints; phone maps are static,
    // so of everything on the board only rocks and towers cast into them.
    if (quality !== "high" && dynamic.has(node.uuid) && !standsStill(node)) node.castShadow = false;
  }
}
function prune() {
  const retired = [];
  const used = {geometries: new Set(), materials: new Set(), textures: new Set(), images: new Set(), skeletons: new Set()};
  for (const node of objects.values()) {
    if (node.geometry) used.geometries.add(node.geometry.uuid);
    if (node.skeleton?.uuid) used.skeletons.add(node.skeleton.uuid);
    for (const material of Array.isArray(node.material) ? node.material : node.material ? [node.material] : []) {
      used.materials.add(material.uuid);
      for (const value of [...Object.values(material), ...Object.values(material.uniforms || {}).map(u => u.value)])
        if (value?.isTexture) { used.textures.add(value.uuid); used.images.add(value.source.uuid); }
    }
  }
  for (const [kind, keep] of Object.entries(used)) for (const [id, resource] of Object.entries(libraries[kind])) {
    if (!keep.has(id)) {
      resource.dispose?.();
      if (kind === "images") resource.data?.close?.();
      delete libraries[kind][id];
      retired.push([kind, id]);
    }
  }
  for (const id of skeletonRecords.keys()) if (!used.skeletons.has(id)) skeletonRecords.delete(id);
  for (const cache of [shadowCache, sceneryCache.regions]) {
    for (const key of cache.buffers.keys()) {
      const uuid = key.split(":")[0];
      if (!objects.has(uuid) && !used.geometries.has(uuid)) cache.buffers.delete(key);
    }
  }
  return retired;
}
self.onmessage = event => {
  const data = event.data;
  if (data.camp) return void campMessage(data);
  try {
    if (data.canvas) {
      quality = data.quality || "high";
      renderer = new WebGLRenderer({canvas: data.canvas, antialias: data.ratio <= 1.5,
        stencil: true, preserveDrawingBuffer: false, powerPreference: "high-performance"});
      renderer.debug.checkShaderErrors = data.shaderDiagnostics === true;
      renderer.outputColorSpace = SRGBColorSpace;
      renderer.toneMapping = NeutralToneMapping;
      renderer.toneMappingExposure = 1.15;
      renderer.localClippingEnabled = true;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = 2;
      renderer.setOpaqueSort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || a.z - b.z || a.id - b.id);
      const gl = renderer.getContext(), debug = gl.getExtension("WEBGL_debug_renderer_info");
      floatLinear = !!gl.getExtension("OES_texture_float_linear");
      self.postMessage({capabilities: {renderer: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
        floatLinear}});
      shadowCache = new ShadowCache(renderer);
      sceneryCache = new SceneryCache(renderer, shadowCache, new DirtyRegions());
      profileReference = data.profileGraphics && data.profileReference;
      resize(data);
      self.postMessage({ready: true});
      return;
    }
    const started = performance.now();
    const resources = data.resources || {};
    for (const image of resources.images || []) {
      const source = new Source(image.bitmap || image.pixels);
      source.uuid = image.uuid;
      libraries.images[image.uuid] = source;
    }
    Object.assign(libraries.shapes, loader.parseShapes(resources.shapes || []));
    Object.assign(libraries.geometries, loader.parseGeometries(resources.geometries || [], libraries.shapes));
    Object.assign(libraries.textures, loader.parseTextures(resources.textures || [], libraries.images));
    const materials = loader.parseMaterials(resources.materials || [], libraries.textures);
    for (const record of resources.materials || []) if (record.clippingPlanes) {
      const material = materials[record.uuid];
      material.clippingPlanes = record.clippingPlanes.map(p => new Plane(new Vector3().fromArray(p), p[3]));
      material.clipIntersection = record.clipIntersection;
      material.clipShadows = record.clipShadows;
    }
    for (const [id, material] of Object.entries(materials)) {
      materials[id] = quality === "high" ? material : simplify(material);
      configureMaterial(materials[id]);
    }
    Object.assign(libraries.materials, materials);
    Object.assign(libraries.animations, loader.parseAnimations(resources.animations || []));
    for (const record of resources.skeletons || []) skeletonRecords.set(record.uuid, record);
    for (const id of data.removes || []) {
      const node = objects.get(id);
      if (!node) continue;
      node.removeFromParent();
      node.traverse(child => { objects.delete(child.uuid); ids.delete(child.userData.streamId); });
    }
    const spawns = data.spawns || (data.object ? [{object: data.object, ids: []}] : []);
    for (const spawn of spawns) {
      const root = loader.parseObject(spawn.object, libraries.geometries, libraries.materials, libraries.textures, libraries.animations);
      if (root.isScene) { scene = root; objects.clear(); ids.clear(); }
      else objects.get(spawn.parent)?.add(root);
      root.traverse(node => {
        if (node.isInstancedMesh && node.count === 0) node.visible = false;
        objects.set(node.uuid, node);
      });
      for (const [uuid, id] of spawn.ids) {
        const node = objects.get(uuid);
        if (node) { ids.set(id, node); node.userData.streamId = id; }
      }
    }
    if (spawns.length) {
      const needed = new Set();
      for (const node of objects.values()) if (node.isSkinnedMesh && typeof node.skeleton === "string") needed.add(node.skeleton);
      Object.assign(libraries.skeletons, loader.parseSkeletons([...needed].map(id => skeletonRecords.get(id)).filter(Boolean), scene));
      for (const node of objects.values()) {
        if (node.isSkinnedMesh && typeof node.skeleton === "string") {
          const skeleton = libraries.skeletons[node.skeleton];
          if (skeleton) node.bind(skeleton, node.bindMatrix);
        }
        if ((node.isDirectionalLight || node.isSpotLight) && typeof node.target === "string")
          node.target = objects.get(node.target) || new Object3D();
      }
    }
    if (data.buffer) {
      const transforms = new Float32Array(data.buffer);
      for (let i = 0; i < data.count; i++) {
        const at = i * 18, node = ids.get(transforms[at]);
        if (!node) continue;
        node.matrix.fromArray(transforms, at + 2);
        node.matrix.decompose(node.position, node.quaternion, node.scale);
        node.visible = !!transforms[at + 1];
      }
    }
    for (const state of data.extras || data.states || []) {
      const node = objects.get(state.id);
      if (!node) continue;
      if (state.matrix) { node.matrix.fromArray(state.matrix); node.matrix.decompose(node.position, node.quaternion, node.scale); node.visible = state.visible; }
      if (state.morph) node.morphTargetInfluences = state.morph;
      for (const name of ["instanceMatrix", "instanceColor"]) if (state[name] && node[name]) {
        node[name].array.set(state[name]); node[name].needsUpdate = true;
      }
      if (state.count !== undefined) { node.count = state.count; node.visible = (state.visible ?? node.visible) && state.count !== 0; }
      for (const [name, array] of Object.entries(state.attributes || {})) {
        const attribute = node.geometry?.attributes[name];
        if (attribute && attribute.array.length === array.length) { attribute.array.set(array); attribute.needsUpdate = true; }
      }
      if (state.drawRange) node.geometry.setDrawRange(state.drawRange.start, state.drawRange.count);
      if (node.isLight && node.shadow) { node.shadow.autoUpdate = false; node.shadow.needsUpdate = !node.shadow.map || state.shadowUpdate; }
    }
    for (const state of data.materials || []) {
      const material = libraries.materials[state.id];
      if (!material) continue;
      if (state.color) material.color.fromArray(state.color);
      if (state.emissive) material.emissive.fromArray(state.emissive);
      material.opacity = state.opacity;
      for (const [name, value] of Object.entries(state.uniforms || {})) {
        const uniform = material.uniforms?.[name];
        if (!uniform) continue;
        if (uniform.value?.fromArray) uniform.value.fromArray(value); else uniform.value = value;
      }
    }
    if (data.camera) applyCamera(data.camera);
    waterWorld.seaTime.value = data.seaTime || 0;
    waterWorld.windTime.value = data.windTime || 0;
    if (size.width !== data.width || size.height !== data.height || size.ratio !== data.ratio) resize(data);
    if (data.dynamic) dynamic = new Set(data.dynamic);
    if (data.quality !== quality || spawns.length || data.removes?.length)
      applyTier(data.quality || quality, dynamic);
    let retired;
    if (spawns.length || data.removes?.length) {
      World.prototype.lightPortalMaterials.call({exitPortal: {position: {z: data.exitZ - .7}}}, scene);
      retired = prune();
      // DirtyRegions already invalidates stationary topology, not actor spawns.
    }
    const update = performance.now() - started;
    // Submit and yield; never read pixels or wait for GPU completion.
    if (quality !== "high") renderer.render(scene, camera);
    else if (profileReference) shadowCache.render(scene, camera, objects, dynamic);
    else sceneryCache.render(scene, camera, objects, dynamic, data.width, data.height, data.ratio);
    const timing = {update, render: performance.now() - started - update, reason: "state-stream"};
    const reply = {ms: performance.now() - started, timing, calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles, width: data.width, height: data.height, buffer: data.buffer, extras: data.extras, retired};
    const transfers = data.buffer ? [data.buffer] : [];
    for (const extra of data.extras || []) {
      for (const name of ["instanceMatrix", "instanceColor"]) if (extra[name]) transfers.push(extra[name].buffer);
      for (const array of Object.values(extra.attributes || {})) transfers.push(array.buffer);
    }
    self.postMessage(reply, transfers);
  } catch (error) { self.postMessage({error: error.stack || String(error), buffer: data.buffer}, data.buffer ? [data.buffer] : []); }
};
