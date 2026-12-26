// Shows a throw before it is made: a ring where the troll will stand, a row of dots over the
// towers, and a ring where the goblins come down.
import { InstancedMesh, Matrix4, MeshBasicMaterial, OctahedronGeometry, Quaternion, RingGeometry, Vector3 } from "../vendor/three/three.module.js";
import { colX, rowZ } from "../rules/grid.js";

const DOTS = 13, HIGH = 1.5, RED = 0xe0241a, FLAT = new Quaternion();
export class ThrowMark {
  constructor(root) {
    const paint = more => new MeshBasicMaterial({ color: RED, toneMapped: false, transparent: true, depthTest: false, depthWrite: false, ...more });
    this.dots = new InstancedMesh(new OctahedronGeometry(.12, 1), paint(), DOTS);
    this.rings = new InstancedMesh(new RingGeometry(.33, .49, 32).rotateX(-Math.PI / 2), paint(), 2);
    for (const mesh of [this.dots, this.rings]) mesh.renderOrder = 11, mesh.frustumCulled = false, mesh.visible = false, root.add(mesh);
  }
  show(place) {
    this.dots.visible = this.rings.visible = !!place;
    if (!place) return;
    const [from, to] = [place.at, place.to].map(([c, r]) => new Vector3(colX(c), .12, rowZ(r))), matrix = new Matrix4(), at = new Vector3(), size = new Vector3();
    [from, to].forEach((end, i) => this.rings.setMatrixAt(i, matrix.compose(end, FLAT, size.setScalar(i ? .75 : 1))));
    for (let i = 0; i < DOTS; i++) {
      const u = (i + .5) / DOTS;
      at.lerpVectors(from, to, u).y += .3 + 4 * u * (1 - u) * HIGH;
      this.dots.setMatrixAt(i, matrix.compose(at, FLAT, size.setScalar(1.15 - .4 * u)));
    }
    this.dots.instanceMatrix.needsUpdate = this.rings.instanceMatrix.needsUpdate = true;
  }
}
