// What a shaman's spell looks like on the creatures it helps, for as long as it lasts:
// a glowing disc in the spell's colour under each, and around it gold streaks (War
// Chant), a blue bubble (Bone Shield), rising green crosses (Mending) or turning white
// bands (Free Step). Also what orcs are there for: a shield over one that guards, a gold
// ring round what it guards, a plank on the back. One draw call per shape, however many
// creatures there are.
import { BufferGeometry, Color, Euler, Float32BufferAttribute, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, Vector3 } from "../vendor/three/three.module.js";
import { DUTY, STATUS } from "../rules/field.js";
import { SPELLS } from "../rules/training.js";

const TURN = Math.PI * 2, SPELL_BITS = Object.keys(SPELLS).map(key => [STATUS[key], new Color(SPELLS[key].color)]);

// Triangles whose corners are [x, y, z, alpha, how bright].
function shape(triangles) {
  const geometry = new BufferGeometry(), corners = triangles.flat();
  geometry.setAttribute("position", new Float32BufferAttribute(corners.flatMap(([x, y, z]) => [x, y, z]), 3));
  geometry.setAttribute("color", new Float32BufferAttribute(corners.flatMap(([, , , alpha, tone = 1]) => [tone, tone, tone, alpha]), 4));
  return geometry;
}
const quad = (a, b, c, d) => [[a, b, c], [a, c, d]];
// Rings of growing radius, each [radius, alpha], joined into a disc; `at` places a point of it.
function rings(steps, sides, at) {
  const triangles = [];
  for (let i = 1; i < steps.length; i++) for (let k = 0; k < sides; k++) {
    const corner = ([radius, alpha], turn) => [...at(Math.sin(turn / sides * TURN) * radius, Math.cos(turn / sides * TURN) * radius), alpha];
    triangles.push(...quad(corner(steps[i - 1], k), corner(steps[i], k), corner(steps[i], k + 1), corner(steps[i - 1], k + 1)));
  }
  return triangles;
}
const disc = () => shape(rings([[0, .35], [.72, .3], [.8, .95], [.92, .95], [1, 0]], 28, (x, z) => [x, 0, z]));
const bubble = () => shape([
  ...rings([[0, .18], [.7, .28], [.9, .55], [.95, .95], [1, .95], [1.04, 0]], 30, (x, y) => [x, y, 0]),
  // A gleam on the upper left.
  ...quad([-.62, .34, .01, .9], [-.7, .4, .01, 0], [-.36, .72, .01, 0], [-.34, .62, .01, .9])
]);
// A streak along -z from where the creature is, fading out.
const streak = () => shape([...quad([-.11, 0, 0, .95], [.11, 0, 0, .95], [.07, 0, -.5, .7], [-.07, 0, -.5, .7]), [[-.07, 0, -.5, .7], [.07, 0, -.5, .7], [0, 0, -1, 0]]]);
const cross = () => shape([[.17, .5], [.5, .17]].flatMap(([w, h]) => quad([-w, -h, 0, 1], [w, -h, 0, 1], [w, h, 0, 1], [-w, h, 0, 1])));
// Three arcs of an upright band, thinning towards their tails.
const band = () => shape([0, 1, 2].flatMap(arc => Array.from({ length: 8 }, (_, i) => {
  const corner = (step, y) => { const turn = (arc + step / 8 * .8) / 3 * TURN, thin = .15 + .85 * step / 8; return [Math.sin(turn), y * thin, Math.cos(turn), .95 * step / 8]; };
  return quad(corner(i, -.09), corner(i + 1, -.09), corner(i + 1, .09), corner(i, .09));
}).flat()));

// A shield as on a coat of arms, dark at the rim, with a boss.
const shield = () => {
  const rim = [[0, .5], [.42, .36], [.4, -.08], [.24, -.36], [0, -.56], [-.24, -.36], [-.4, -.08], [-.42, .36]], out = [];
  const fan = (size, z, tone) => rim.forEach(([x, y], i) => { const [u, v] = rim[(i + 1) % rim.length]; out.push([[0, 0, z, 1, tone], [u * size, v * size, z, 1, tone], [x * size, y * size, z, 1, tone]]); });
  fan(1.22, 0, .12), fan(1, .01, 1), fan(.4, .02, .55);
  return shape(out);
};
const ring = () => shape(rings([[.78, 0], [.84, .9], [.94, .9], [1, 0]], 28, (x, z) => [x, 0, z]));
// A board with two battens, across the back.
const board = () => {
  const box = ([x, y, z], [w, h, d], tones) => {
    const p = (i, j, k, tone) => [x + i * w / 2, y + j * h / 2, z + k * d / 2, 1, tone];
    return [[tones[0], (a, b) => [a, 1, b]], [tones[1], (a, b) => [a, b, 1]], [tones[1], (a, b) => [a, b, -1]], [tones[2], (a, b) => [1, a, b]], [tones[2], (a, b) => [-1, a, b]]]
      .flatMap(([tone, at]) => quad(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => p(...at(a, b), tone))));
  };
  return shape([...box([0, 0, 0], [1.5, .07, .34], [1, .7, .55]), ...[-.45, .45].flatMap(x => box([x, .05, 0], [.1, .05, .36], [.6, .45, .4]))]);
};

export class BuffEffects {
  constructor(root) {
    const layer = (name, geometry, count, order, depthTest = true) => {
      const mesh = new InstancedMesh(geometry, new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, depthTest, side: 2 }), count);
      mesh.name = "buff-" + name, mesh.count = 0, mesh.renderOrder = order, mesh.frustumCulled = false;
      mesh.setColorAt(0, new Color(0xffffff));
      root.add(mesh);
      return mesh;
    };
    this.disc = layer("disc", disc(), 300, 3);
    this.streak = layer("streak", streak(), 480, 4);
    this.band = layer("band", band(), 240, 5);
    this.bubble = layer("bubble", bubble(), 120, 6);
    this.cross = layer("cross", cross(), 360, 7);
    this.ring = layer("ring", ring(), 120, 3);
    this.board = layer("board", board(), 60, 5);
    this.shield = layer("shield", shield(), 60, 8);
    this.layers = [this.disc, this.streak, this.band, this.bubble, this.cross, this.ring, this.board, this.shield];
    this.pale = new Color(0xe4ffd2), this.gold = new Color(0xffd04d), this.wood = new Color(0xc98d4f);
    this.time = 0;
    this.matrix = new Matrix4(), this.at = new Vector3(), this.size = new Vector3(), this.turn = new Quaternion(), this.euler = new Euler();
  }
  put(mesh, turn, scale, color) {
    if (mesh.count >= mesh.instanceMatrix.count) return;
    mesh.setMatrixAt(mesh.count, this.matrix.compose(this.at, turn, this.size.setScalar(scale)));
    mesh.setColorAt(mesh.count++, color);
  }
  duty({ status, height: tall, face, obj }, facing) {
    const { x, y, z } = obj.position, { at } = this;
    if (status & DUTY.guarded) at.set(x, .13, z), this.put(this.ring, this.turn.identity(), (.3 + tall * .2) * 1.3, this.gold);
    if (status & DUTY.guarding) at.set(x, y + tall * 1.32, z), this.put(this.shield, facing, .3, this.gold);
    if (status & DUTY.plank) {
      at.set(x - Math.sin(face) * tall * .2, y + tall * .62, z - Math.cos(face) * tall * .2);
      this.put(this.board, this.turn.setFromEuler(this.euler.set(1.15, face, .35, "YXZ")), .62, this.wood);
    }
  }
  frame(creeps, dt, facing) {
    this.time += dt;
    const { at, time, euler } = this, had = this.layers.map(mesh => mesh.count);
    for (const mesh of this.layers) mesh.count = 0;
    let nth = 0;
    for (const creep of creeps) {
      nth++;
      if (creep.dying || creep.exiting) continue;
      if (creep.status & (DUTY.guarded | DUTY.guarding | DUTY.plank)) this.duty(creep, facing);
      if (!(creep.status & (STATUS.haste | STATUS.shield | STATUS.heal | STATUS.ward))) continue;
      const { x, y, z } = creep.obj.position, tall = creep.height, wide = .3 + tall * .2;
      SPELL_BITS.filter(([bit]) => creep.status & bit).forEach(([bit, color], i) => {
        at.set(x, .115 + i * .004, z);
        this.put(this.disc, this.turn.identity(), wide * (1.12 + i * .22), color);
        if (bit === STATUS.haste) for (let k = 0; k < 4; k++) {
          const beat = (time * 2.4 + k * .37 + nth * .21) % 1, side = [-.8, .8, -.45, .5][k] * wide, back = (.25 + beat * .5) * wide;
          at.set(x + Math.cos(creep.face) * side - Math.sin(creep.face) * back, y + tall * [.18, .3, .62, .5][k], z - Math.sin(creep.face) * side - Math.cos(creep.face) * back);
          this.put(this.streak, this.turn.setFromEuler(euler.set(0, creep.face, 0)), (.55 + .45 * tall) * (1.1 - beat * .5), color);
        } else if (bit === STATUS.shield) {
          at.set(x, y + tall * .5, z);
          this.put(this.bubble, facing, tall * (.68 + .015 * Math.sin(time * 5 + nth)), color);
        } else if (bit === STATUS.heal) for (let k = 0; k < 3; k++) {
          const rise = (time * .9 + k / 3 + nth * .17) % 1, turn = k * 2.1 + nth;
          at.set(x + Math.sin(turn) * wide * .8, y + tall * (.35 + rise * .95), z + Math.abs(Math.cos(turn)) * wide * .9);
          this.put(this.cross, facing, (.22 + tall * .16) * Math.min(1, rise * 5, (1 - rise) * 3), this.pale);
        } else for (let k = 0; k < 2; k++) {
          at.set(x, y + tall * [.24, .55][k], z);
          this.put(this.band, this.turn.setFromEuler(euler.set(.12, (k ? -1 : 1) * time * 3.2 + nth, k ? .16 : -.12)), wide * [1.15, 1][k], color);
        }
      });
    }
    this.layers.forEach((mesh, i) => {
      if (mesh.count || had[i]) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    });
  }
}
