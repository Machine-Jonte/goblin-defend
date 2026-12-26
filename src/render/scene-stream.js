import {BufferGeometry} from "../vendor/three/three.module.js";

const kinds = ["geometries", "materials", "textures", "images", "shapes", "skeletons", "animations", "nodes"];
const empty = () => Object.fromEntries(kinds.map(kind => [kind, {}]));

// Observe topology at mutation time, never rediscover it on a draw.
export class SceneStream {
  constructor(scene) {
    this.nodes = new Map();
    this.materials = new Map();
    this.pending = new Set([scene]);
    this.removed = new Set();
    // Nodes that got another material since the last events.
    this.dressed = new Set();
    this.resources = empty();
    this.sent = new Set();
    this.nextId = 1;
    this.versions = new Map();
    this.buffers = new Map();
    this.materialVersions = new Map();
    this.register(scene);
  }
  register(root) {
    root.traverse(node => {
      if (this.nodes.has(node.uuid)) return;
      const record = {node, id: this.nextId++};
      record.add = event => { this.register(event.child); this.pending.add(event.child); };
      record.remove = event => {
        event.child.traverse(child => {
          const old = this.nodes.get(child.uuid);
          if (!old) return;
          child.removeEventListener("childadded", old.add);
          child.removeEventListener("childremoved", old.remove);
          this.nodes.delete(child.uuid);
          this.pending.delete(child);
          this.removed.add(child.uuid);
          this.versions.delete(child.uuid);
          for (const key of this.buffers.keys()) if (key.startsWith(child.uuid + ":")) this.buffers.delete(key);
        });
      };
      node.addEventListener("childadded", record.add);
      node.addEventListener("childremoved", record.remove);
      this.nodes.set(node.uuid, record);
      for (const material of Array.isArray(node.material) ? node.material : node.material ? [node.material] : [])
        this.materials.set(material.uuid, material);
    });
  }
  async events() {
    if (!this.pending.size && !this.removed.size && !this.dressed.size)
      return {spawns: [], removes: [], resources: {}, transfers: []};
    const roots = [...this.pending].filter(node => {
      for (let parent = node.parent; parent; parent = parent.parent) if (this.pending.has(parent)) return false;
      return this.nodes.has(node.uuid);
    });
    this.pending.clear();
    const dressed = [...this.dressed].filter(node => this.nodes.has(node.uuid));
    this.dressed.clear();
    const transfers = [];
    for (const root of [...roots, ...dressed]) {
      const textures = new Set();
      root.traverse(node => {
        if (node.geometry && !this.resources.geometries[node.geometry.uuid]) {
          const geometry = new BufferGeometry().copy(node.geometry);
          geometry.uuid = node.geometry.uuid;
          this.resources.geometries[geometry.uuid] = geometry.toJSON();
        }
        for (const material of Array.isArray(node.material) ? node.material : node.material ? [node.material] : []) {
          for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
          for (const uniform of Object.values(material.uniforms || {})) if (uniform.value?.isTexture) textures.add(uniform.value);
        }
      });
      for (const texture of textures) {
        const source = texture.source, image = source.data;
        if (!image || this.resources.images[source.uuid]) continue;
        if (image.data) this.resources.images[source.uuid] = {uuid: source.uuid, pixels: image};
        else {
          const bitmap = await createImageBitmap(image);
          this.resources.images[source.uuid] = {uuid: source.uuid, bitmap};
          transfers.push(bitmap);
        }
      }
    }
    for (const node of dressed) for (const material of [node.material].flat()) this.resource("materials", material);
    const spawns = roots.map(root => ({
      parent: root.parent?.uuid, object: this.describe(root),
      ids: (() => { const ids = []; root.traverse(node => ids.push([node.uuid, this.nodes.get(node.uuid)?.id])); return ids; })()
    }));
    const resources = Object.fromEntries(kinds.filter(kind => kind !== "nodes").map(kind => {
      const records = Object.values(this.resources[kind]).filter(record => !this.sent.has(kind + record.uuid));
      for (const record of records) this.sent.add(kind + record.uuid);
      return [kind, records];
    }));
    const removes = [...this.removed];
    this.removed.clear();
    return {spawns, removes, resources, transfers};
  }
  resource(kind, value) {
    if (!this.resources[kind][value.uuid]) {
      const record = value.toJSON(this.resources);
      if (kind === "materials" && value.clippingPlanes) {
        record.clippingPlanes = value.clippingPlanes.map(p => [...p.normal.toArray(), p.constant]);
        record.clipIntersection = value.clipIntersection;
        record.clipShadows = value.clipShadows;
      }
      this.resources[kind][value.uuid] = record;
    }
    return value.uuid;
  }
  describe(node) {
    const object = {uuid: node.uuid, type: node.type, name: node.name, matrix: node.matrix.elements.slice(),
      up: node.up.toArray(), layers: node.layers.mask, visible: node.visible, castShadow: node.castShadow,
      receiveShadow: node.receiveShadow, frustumCulled: node.frustumCulled, renderOrder: node.renderOrder,
      matrixAutoUpdate: node.matrixAutoUpdate, userData: {...node.userData}};
    if (node.geometry) object.geometry = node.geometry.uuid;
    if (node.material) object.material = Array.isArray(node.material)
      ? node.material.map(m => this.resource("materials", m)) : this.resource("materials", node.material);
    if (node.isScene && node.background?.isColor) object.background = node.background.getHex();
    if (node.isSkinnedMesh) {
      object.bindMode = node.bindMode;
      object.bindMatrix = node.bindMatrix.toArray();
      if (node.skeleton) object.skeleton = this.resource("skeletons", node.skeleton);
    }
    if (node.isInstancedMesh) {
      object.type = "InstancedMesh"; object.count = node.count;
      const attribute = a => ({itemSize: a.itemSize, type: a.array.constructor.name, array: Array.from(a.array), normalized: a.normalized});
      object.instanceMatrix = attribute(node.instanceMatrix);
      if (node.instanceColor) object.instanceColor = attribute(node.instanceColor);
    }
    if (node.isLight) {
      object.color = node.color.getHex(); object.intensity = node.intensity;
      if (node.groundColor) object.groundColor = node.groundColor.getHex();
      if (node.target) object.target = node.target.uuid;
      for (const name of ["distance", "decay", "angle", "penumbra"]) if (node[name] !== undefined) object[name] = node[name];
      if (node.shadow) object.shadow = node.shadow.toJSON();
    }
    if (node.children.length) object.children = node.children.map(child => this.describe(child));
    return object;
  }
  copy(key, attribute) {
    let array = this.buffers.get(key);
    if (!array || array.length !== attribute.array.length) array = new attribute.array.constructor(attribute.array.length);
    array.set(attribute.array);
    this.buffers.delete(key);
    return array;
  }
  recycle(extras = []) {
    for (const extra of extras) {
      if (!this.nodes.has(extra.id)) continue;
      for (const name of ["instanceMatrix", "instanceColor"]) if (extra[name]) this.buffers.set(extra.id + ":" + name, extra[name]);
      for (const [name, array] of Object.entries(extra.attributes || {})) this.buffers.set(extra.id + ":attribute:" + name, array);
    }
  }
  forget(retired = []) {
    for (const [kind, id] of retired) {
      delete this.resources[kind]?.[id];
      this.sent.delete(kind + id);
    }
  }
  dispose() {
    for (const {node, add, remove} of this.nodes.values()) {
      node.removeEventListener("childadded", add);
      node.removeEventListener("childremoved", remove);
    }
    this.nodes.clear();
    this.buffers.clear();
  }
  capture(buffer, world) {
    const capacity = this.nodes.size * 18;
    if (!buffer || buffer.byteLength < capacity * 4) buffer = new ArrayBuffer(Math.max(1024, capacity * 4));
    const transforms = new Float32Array(buffer);
    let count = 0;
    const extras = [], dynamic = this.pending.size || this.removed.size ? [] : undefined, liveMaterials = new Set();
    for (const {node, id} of this.nodes.values()) {
      node.updateMatrix();
      const matrix = node.matrix.elements;
      const previous = this.versions.get(node.uuid);
      const changed = !previous || previous.visible !== node.visible || matrix.some((value, i) => value !== previous.matrix[i]);
      if (changed) {
        const at = count++ * 18;
        transforms[at] = id;
        transforms[at + 1] = node.visible ? 1 : 0;
        transforms.set(matrix, at + 2);
      }
      const revision = previous || {matrix: new Float64Array(16), attributes: {}};
      revision.matrix.set(matrix);
      revision.visible = node.visible;
      this.versions.set(node.uuid, revision);
      const extra = {id: node.uuid};
      for (const name of ["instanceMatrix", "instanceColor"]) {
        const attribute = node[name];
        if (attribute && revision[name] !== attribute.version) {
          extra[name] = this.copy(node.uuid + ":" + name, attribute);
          revision[name] = attribute.version;
        }
      }
      if (node.isInstancedMesh && (changed || revision.count !== node.count || extra.instanceMatrix || extra.instanceColor)) {
        extra.count = node.count;
        extra.visible = node.visible;
        revision.count = node.count;
      }
      if (revision.material !== node.material) {
        if (previous) {
          const materials = [node.material].flat();
          extra.material = Array.isArray(node.material) ? materials.map(m => m.uuid) : node.material.uuid;
          for (const material of materials) this.materials.set(material.uuid, material);
          this.dressed.add(node);
        }
        revision.material = node.material;
      }
      if (node.morphTargetInfluences) extra.morph = node.morphTargetInfluences.slice();
      if (node.isLight && node.shadow) extra.shadowUpdate = node.shadow.needsUpdate;
      if (node.geometry) {
        const attributes = {};
        for (const [name, attribute] of Object.entries(node.geometry.attributes)) {
          if (revision.attributes[name] !== attribute.version) {
            if (previous) attributes[name] = this.copy(node.uuid + ":attribute:" + name, attribute);
            revision.attributes[name] = attribute.version;
          }
        }
        if (Object.keys(attributes).length) extra.attributes = attributes;
        const range = node.geometry.drawRange;
        if (!previous || revision.start !== range.start || revision.end !== range.count) {
          extra.drawRange = {...range};
          revision.start = range.start; revision.end = range.count;
        }
      }
      if (Object.keys(extra).length > 1) extras.push(extra);
      if (revision.dynamic === undefined) {
        revision.dynamic = false;
        for (let parent = node; parent; parent = parent.parent) {
          if (parent.name === "shared-obstacles") break;
          if (parent === world.actorView?.root) { revision.dynamic = true; break; }
        }
      }
      if (revision.dynamic && dynamic) dynamic.push(node.uuid);
      for (const material of Array.isArray(node.material) ? node.material : node.material ? [node.material] : []) liveMaterials.add(material.uuid);
    }
    if (dynamic) for (const batch of world.towerBatches || []) dynamic.push(batch.mesh.uuid);
    const materials = [];
    for (const [id, material] of this.materials) {
      if (!liveMaterials.has(id)) { this.materials.delete(id); this.materialVersions.delete(id); continue; }
      const state = {id, color: material.color?.toArray(), emissive: material.emissive?.toArray(), opacity: material.opacity,
        uniforms: Object.fromEntries(Object.entries(material.uniforms || {}).filter(([, uniform]) => !uniform.value?.isTexture)
          .map(([name, uniform]) => [name, uniform.value?.toArray ? uniform.value.toArray() : uniform.value]))};
      const signature = JSON.stringify(state);
      if (this.materialVersions.get(id) !== signature) {
        materials.push(state);
        this.materialVersions.set(id, signature);
      }
    }
    return {buffer, count, extras, materials, dynamic};
  }
}
