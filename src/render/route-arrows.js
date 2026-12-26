// The arrows that show the way creatures walk, on the arena's floor and on the
// map in the menus' camp.
import { InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, Shape, ShapeGeometry, Vector2, Vector3 } from "../vendor/three/three.module.js";
import { colX, rowZ } from "../rules/grid.js";

const MOST = 165 * 5, UP = new Vector3(0, 1, 0), ONE = new Vector3(1, 1, 1);
export function routeArrows() {
  const shape = new ShapeGeometry(new Shape([new Vector2(-.16, -.08), new Vector2(0, .1), new Vector2(.16, -.08), new Vector2(.16, -.16), new Vector2(0, -.02), new Vector2(-.16, -.16)]));
  shape.rotateX(-Math.PI / 2);
  const mesh = new InstancedMesh(shape, new MeshBasicMaterial({ color: 0xfff4d6, transparent: true, opacity: .85, depthWrite: false }), MOST);
  mesh.count = 0; mesh.renderOrder = 2;
  return mesh;
}
export function layRoute(mesh, cells) {
  const m = new Matrix4(), q = new Quaternion();
  // A route through checkpoints can walk a stretch twice: once is drawn, and
  // both ways of a two-way stretch keep to their own side.
  const key = (a, b) => (cells[a][1] * 11 + cells[a][0]) * 165 + cells[b][1] * 11 + cells[b][0], ways = new Set(), drawn = new Set();
  for (let i = 0; i < cells.length - 1; i++) ways.add(key(i, i + 1));
  let count = 0;
  for (let i = 0; i < cells.length - 1; i++) {
    if (drawn.has(key(i, i + 1))) continue;
    drawn.add(key(i, i + 1));
    const [c, r] = cells[i], [nc, nr] = cells[i + 1], side = ways.has(key(i + 1, i)) ? .2 : 0;
    q.setFromAxisAngle(UP, Math.atan2(c - nc, r - nr));
    mesh.setMatrixAt(count++, m.compose(new Vector3((colX(c) + colX(nc)) / 2 - (nr - r) * side, .085, (rowZ(r) + rowZ(nr)) / 2 + (nc - c) * side), q, ONE));
  }
  mesh.count = count; mesh.instanceMatrix.needsUpdate = true;
}
