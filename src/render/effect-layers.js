// Instanced effects on creatures: one draw call per shape, however many creatures there are.
import { BufferGeometry, Color, Euler, Float32BufferAttribute, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, Vector3 } from "../vendor/three/three.module.js";

export const TURN = Math.PI * 2;

// Triangles whose corners are [x, y, z, alpha, how bright].
export function shape(triangles) {
  const geometry = new BufferGeometry(), corners = triangles.flat();
  geometry.setAttribute("position", new Float32BufferAttribute(corners.flatMap(([x, y, z]) => [x, y, z]), 3));
  geometry.setAttribute("color", new Float32BufferAttribute(corners.flatMap(([, , , alpha, tone = 1]) => [tone, tone, tone, alpha]), 4));
  return geometry;
}
export const quad = (a, b, c, d) => [[a, b, c], [a, c, d]];
// Rings of growing radius, each [radius, alpha, how bright], joined into a disc; `at` places a point of it.
export function rings(steps, sides, at) {
  const triangles = [];
  for (let i = 1; i < steps.length; i++) for (let k = 0; k < sides; k++) {
    const corner = ([radius, ...look], turn) => [...at(Math.sin(turn / sides * TURN) * radius, Math.cos(turn / sides * TURN) * radius), ...look];
    triangles.push(...quad(corner(steps[i - 1], k), corner(steps[i], k), corner(steps[i], k + 1), corner(steps[i - 1], k + 1)));
  }
  return triangles;
}

// A set of layers. Every frame `draw` puts each instance where it is, at `this.at`.
export class EffectLayers {
  constructor(root, prefix) {
    Object.assign(this, { root, prefix, layers: [], time: 0 });
    this.matrix = new Matrix4(), this.at = new Vector3(), this.size = new Vector3(), this.turn = new Quaternion(), this.euler = new Euler();
  }
  layer(name, geometry, count, order, depthTest = true) {
    const mesh = new InstancedMesh(geometry, new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, depthTest, side: 2 }), count);
    mesh.name = this.prefix + name, mesh.count = 0, mesh.renderOrder = order, mesh.frustumCulled = false;
    mesh.setColorAt(0, new Color(0xffffff));
    this.root.add(mesh);
    this.layers.push(mesh);
    return mesh;
  }
  put(mesh, turn, scale, color) {
    if (mesh.count >= mesh.instanceMatrix.count) return;
    mesh.setMatrixAt(mesh.count, this.matrix.compose(this.at, turn, this.size.setScalar(scale)));
    mesh.setColorAt(mesh.count++, color);
  }
  frame(creeps, dt, facing) {
    this.time += dt;
    const had = this.layers.map(mesh => mesh.count);
    for (const mesh of this.layers) mesh.count = 0;
    this.draw(creeps, facing);
    this.layers.forEach((mesh, i) => {
      if (mesh.count || had[i]) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    });
  }
}
