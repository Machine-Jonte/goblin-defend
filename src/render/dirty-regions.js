import {Box3, Vector3, Matrix4} from "../vendor/three/three.module.js";

// The preserved drawing buffer keeps unchanged pixels, including their depth.
// Repaint complete scene fragments, never simplified scenery or actors.
export class DirtyRegions {
  constructor() {
    this.previous = new Set();
    this.box = new Box3();
    this.point = new Vector3();
    this.corner = new Vector3();
    this.instance = new Matrix4();
    this.tile = 32;
    this.buffers = new Map();
    this.casters = new Map();
  }
  revision(key, attribute) {
    if (!attribute) return 0;
    const previous = this.buffers.get(key);
    if (previous?.attribute === attribute && previous.version === attribute.version) return previous.revision;
    const array = attribute.array;
    const changed = !previous || array.length !== previous.array.length ||
      array.some((value, i) => value !== previous.array[i]);
    const revision = (previous?.revision || 0) + (changed ? 1 : 0);
    this.buffers.set(key, {attribute, version:attribute.version, array: changed ? array.slice() : previous.array, revision});
    return revision;
  }
  regions(scene, camera, objects, dynamic, width, height, includeAmbient = true) {
    scene.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);
    const staticState = [];
    for (const node of objects.values()) {
      if (!node.isMesh || dynamic.has(node.uuid)) continue;
      let visible = node.count !== 0;
      for (let parent = node; parent; parent = parent.parent) visible &&= parent.visible;
      if (!visible) continue;
      const materials = Array.isArray(node.material) ? node.material : [node.material];
      if (materials.some(material => "seaWave" in material.userData) ||
          node.name.includes("portal-veil") || node.name.includes("ground-light")) continue;
      staticState.push(node.uuid, node.visible, node.matrixWorld.elements, node.count,
        this.revision(node.uuid, node.instanceMatrix),
        this.revision(node.geometry.uuid, node.geometry?.attributes.position),
        materials.map(material => [material.color?.toArray(), material.emissive?.toArray(), material.opacity]));
    }
    const key = JSON.stringify([width, height, camera.projectionMatrix.elements,
      camera.matrixWorld.elements, staticState]);
    const cols = Math.ceil(width / this.tile), rows = Math.ceil(height / this.tile);
    const current = new Set();
    const casters = new Map();
    const course = [[-5.3,-7.3],[5.3,-7.3],[5.3,7.3],[-5.3,7.3]].map(([x,z]) => {
      this.point.set(x, -.02, z).project(camera);
      return [(this.point.x + 1) * width / 2, (1 - this.point.y) * height / 2];
    });
    const insideCourse = (x, y) => {
      let sign;
      for (let i = 0; i < 4; i++) {
        const a = course[i], b = course[(i + 1) % 4];
        const cross = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
        if (Math.abs(cross) < 1e-6) continue;
        if (sign !== undefined && sign !== Math.sign(cross)) return false;
        sign = Math.sign(cross);
      }
      return true;
    };
    let sun;
    for (const node of objects.values()) if (node.isDirectionalLight && node.castShadow) sun = node;
    const direction = sun ? new Vector3().subVectors(sun.target.getWorldPosition(new Vector3()),
      sun.getWorldPosition(new Vector3())) : null;
    for (const node of objects.values()) {
      if (!node.isMesh || !node.material || node.count === 0) continue;
      let visible = true;
      for (let parent = node; parent; parent = parent.parent) visible &&= parent.visible;
      if (!visible) continue;
      const materials = Array.isArray(node.material) ? node.material : [node.material];
      // Plants and flags stir all the time; their small shadows may stand still.
      const water = materials.some(material => "seaWave" in material.userData || material.userData.sway);
      if (!includeAmbient && (water || !node.castShadow)) continue;
      if (!dynamic.has(node.uuid) && !water &&
          !node.name.includes("portal-veil") && !node.name.includes("ground-light")) continue;
      if (!includeAmbient) {
        const signature = JSON.stringify([node.matrixWorld.elements,node.count,
          this.revision(node.uuid + ":caster",node.instanceMatrix),
          node.morphTargetInfluences,
          node.skeleton?.bones.map(bone => bone.matrixWorld.elements)]);
        casters.set(node.uuid,signature);
        // The stationary background is restored every frame, so even an
        // unchanged tower needs its shadow painted back over that background.
      }
      if (node.isSkinnedMesh) {
        node.computeBoundingBox();
        this.box.copy(node.boundingBox);
      } else {
        if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
        this.box.copy(node.geometry.boundingBox);
      }
      const localBox = this.box.clone();
      const count = node.isInstancedMesh ? node.count : 1;
      for (let instance = 0; instance < count; instance++) {
      this.box.copy(localBox);
      if (node.isInstancedMesh) {
        node.getMatrixAt(instance, this.instance);
        this.instance.premultiply(node.matrixWorld);
        this.box.applyMatrix4(this.instance);
      } else this.box.applyMatrix4(node.matrixWorld);
      if (this.box.isEmpty()) continue;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      const project = point => {
        this.point.copy(point).project(camera);
        const x = (this.point.x + 1) * width / 2, y = (1 - this.point.y) * height / 2;
        x0 = Math.min(x0, x); x1 = Math.max(x1, x);
        y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      };
      for (let i = 0; i < 8; i++) {
        this.corner.set(i & 1 ? this.box.max.x : this.box.min.x,
          i & 2 ? this.box.max.y : this.box.min.y, i & 4 ? this.box.max.z : this.box.min.z);
        project(this.corner);
        if (node.castShadow && direction?.y < -.001) {
          const distance = Math.max(0, (-2.6 - this.corner.y) / direction.y);
          this.corner.addScaledVector(direction, distance);
          project(this.corner);
        }
      }
      // Include antialiasing, soft-shadow taps and normal bias beyond geometry.
      const left = Math.max(0, Math.floor((x0 - 12) / this.tile));
      const right = Math.min(cols - 1, Math.floor((x1 + 12) / this.tile));
      const top = Math.max(0, Math.floor((y0 - 12) / this.tile));
      const bottom = Math.min(rows - 1, Math.floor((y1 + 12) / this.tile));
      for (let y = top; y <= bottom; y++) for (let x = left; x <= right; x++) {
        // The solid course lies above the sea; water cannot change these pixels.
        if (water && [[x,y],[x+1,y],[x+1,y+1],[x,y+1]].every(([a,b]) =>
          insideCourse(a * this.tile, b * this.tile))) continue;
        current.add(y * cols + x);
      }
      }
    }
    const repaint = new Set([...this.previous, ...current]);
    const full = this.key !== key;
    if (full && this.key) {
      let i = 0;
      while (this.key[i] === key[i] && i < key.length) i++;
      this.reason = [this.key.slice(Math.max(0,i-100),i+100), key.slice(Math.max(0,i-100),i+100)];
    }
    this.key = key;
    this.previous = current;
    if (!includeAmbient) this.casters = casters;
    if (full) return [{x:0, y:0, width, height}];
    const rectangles = [];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols;) {
        if (!repaint.has(y * cols + x)) { x++; continue; }
        const start = x++;
        while (x < cols && repaint.has(y * cols + x)) x++;
        const right = Math.min(width, x * this.tile);
        const bottom = Math.min(height, (y + 1) * this.tile);
        const rectangle = {x:start * this.tile, y:height - bottom,
          width:right - start * this.tile, height:bottom - y * this.tile};
        const previous = rectangles.find(r => r.x === rectangle.x && r.width === rectangle.width &&
          r.y === rectangle.y + rectangle.height);
        if (previous) { previous.y = rectangle.y; previous.height += rectangle.height; }
        else rectangles.push(rectangle);
      }
    }
    return rectangles;
  }
}
