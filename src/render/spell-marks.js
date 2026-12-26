// The circles a player's Shamans cast in, on a rival's board: a ring in the colour of its
// spell, and a faint fill that lets the towers show through.
import { CircleGeometry, Color, Group, Mesh, MeshBasicMaterial, RingGeometry } from "../vendor/three/three.module.js";
import { colX, rowZ } from "../rules/grid.js";
import { MARK_LIMIT, MARK_REACH } from "../rules/marks.js";
import { SPELLS } from "../rules/training.js";

const RIM = .14;
export class SpellMarks {
  constructor(root) {
    const paint = opacity => new MeshBasicMaterial({ toneMapped: false, transparent: true, opacity, depthTest: false, depthWrite: false });
    const flat = geometry => geometry.rotateX(-Math.PI / 2), fill = flat(new CircleGeometry(MARK_REACH, 48)), rim = flat(new RingGeometry(MARK_REACH - RIM, MARK_REACH, 48));
    this.circles = Array.from({ length: MARK_LIMIT }, () => {
      const circle = new Group();
      circle.add(new Mesh(fill, paint(.2)), new Mesh(rim, paint(.95)));
      for (const mesh of circle.children) mesh.renderOrder = 10;
      circle.visible = false, root.add(circle);
      return circle;
    });
    this.key = "";
  }
  show(marks) {
    const key = JSON.stringify(marks);
    if (key === this.key) return;
    this.key = key;
    this.circles.forEach((circle, i) => {
      const mark = marks[i];
      circle.visible = !!mark;
      if (!mark) return;
      const [spell, c, r] = mark, below = marks.slice(0, i).filter(([, x, y]) => x === c && y === r).length;
      circle.position.set(colX(c), .11, rowZ(r));
      // Those on the same tile lie inside each other.
      circle.scale.setScalar(1 - below * .16);
      for (const mesh of circle.children) mesh.material.color = new Color(SPELLS[spell].color);
    });
  }
}
