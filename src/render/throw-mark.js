// Shows the throws of a wave before they are made: for each a ring where the troll will stand,
// a row of dots over the towers and a ring where the goblins come down, both with its number.
// The one being changed is bright, and the tiles that can be tapped for it are lit.
import { Color, DataTexture, Group, LinearFilter, InstancedMesh, Matrix4, MeshBasicMaterial, OctahedronGeometry, PlaneGeometry, Quaternion, RingGeometry, SRGBColorSpace, Sprite, SpriteMaterial, Vector3 } from "../vendor/three/three.module.js";
import { colX, rowZ } from "../rules/grid.js";

const DOTS = 13, HIGH = 1.5, RED = 0xe0241a, FLAT = new Quaternion(), TILES = 11 * 15;
const LIT = { from: 0x59e03c, land: 0x35c4ff };
const DOT = new OctahedronGeometry(.12, 1), RING = new RingGeometry(.33, .49, 32).rotateX(-Math.PI / 2);
const paint = more => ({ toneMapped: false, transparent: true, depthTest: false, depthWrite: false, ...more });
const faces = new Map();
// The number on a round red plate.
function plate(n) {
  if (faces.has(n)) return faces.get(n);
  const canvas = document.createElement("canvas"), g = canvas.getContext("2d");
  canvas.width = canvas.height = 64;
  // The first row of a texture is its lowest.
  g.translate(0, 64), g.scale(1, -1);
  g.beginPath(), g.arc(32, 32, 29, 0, 7), g.fillStyle = "#e0241a", g.fill(), g.lineWidth = 5, g.strokeStyle = "#fff", g.stroke();
  g.fillStyle = "#fff", g.font = "bold 42px sans-serif", g.textAlign = "center", g.textBaseline = "middle", g.fillText(n, 32, 34);
  const face = new DataTexture(g.getImageData(0, 0, 64, 64).data, 64, 64);
  face.colorSpace = SRGBColorSpace, face.magFilter = face.minFilter = LinearFilter, face.needsUpdate = true;
  faces.set(n, face);
  return face;
}
class Arc {
  constructor(root) {
    const material = new MeshBasicMaterial(paint({ color: RED }));
    this.group = new Group();
    this.dots = new InstancedMesh(DOT, material, DOTS), this.rings = new InstancedMesh(RING, material, 2);
    this.plates = [0, 1].map(() => new Sprite(new SpriteMaterial(paint({}))));
    for (const mesh of [this.dots, this.rings, ...this.plates]) mesh.frustumCulled = false, this.group.add(mesh);
    root.add(this.group);
  }
  show({ at: here, to: there, n, on }) {
    const [from, to] = [here, there].map(([c, r]) => new Vector3(colX(c), .12, rowZ(r))), matrix = new Matrix4(), at = new Vector3(), size = new Vector3();
    [from, to].forEach((end, i) => {
      this.rings.setMatrixAt(i, matrix.compose(end, FLAT, size.setScalar(1)));
      const { material, position, scale } = this.plates[i];
      material.map = plate(n), material.needsUpdate = true, position.copy(end), scale.setScalar(i ? .85 : .95);
    });
    for (let i = 0; i < DOTS; i++) {
      const u = (i + .5) / DOTS;
      at.lerpVectors(from, to, u).y += .3 + 4 * u * (1 - u) * HIGH;
      this.dots.setMatrixAt(i, matrix.compose(at, FLAT, size.setScalar(1.15 - .4 * u)));
    }
    this.dots.instanceMatrix.needsUpdate = this.rings.instanceMatrix.needsUpdate = true;
    for (const mesh of this.group.children) mesh.material.opacity = on ? 1 : .55, mesh.renderOrder = (on ? 13 : 11) + (mesh.isSprite ? 1 : 0);
  }
}
export class ThrowMark {
  constructor(root) {
    this.root = root, this.arcs = [], this.key = "";
    this.lit = new InstancedMesh(new PlaneGeometry(.84, .84).rotateX(-Math.PI / 2), new MeshBasicMaterial(paint({ opacity: .6 })), TILES);
    this.lit.renderOrder = 10, this.lit.frustumCulled = false, this.lit.visible = false, root.add(this.lit);
  }
  // `throws` are {at, to, n, on}, `tiles` what a tap can pick for `step`. Null shows nothing.
  show(aim) {
    const key = JSON.stringify(aim);
    if (key === this.key) return;
    this.key = key;
    const { throws = [], tiles = [], step } = aim || {}, matrix = new Matrix4();
    while (this.arcs.length < throws.length) this.arcs.push(new Arc(this.root));
    this.arcs.forEach((arc, i) => (arc.group.visible = i < throws.length) && arc.show(throws[i]));
    this.lit.visible = tiles.length > 0, this.lit.count = tiles.length;
    if (!tiles.length) return;
    this.lit.material.color = new Color(LIT[step]);
    tiles.forEach(([c, r], i) => this.lit.setMatrixAt(i, matrix.makeTranslation(colX(c), .1, rowZ(r))));
    this.lit.instanceMatrix.needsUpdate = true;
  }
}
