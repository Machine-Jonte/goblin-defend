const assert = require("node:assert/strict");
const THREE = require("../src/vendor/three/three.module.js");
const {CREATURES} = require("../src/models/creatures.js");
const {FIST} = require("../src/models/shaman.js");
const {OPEN} = require("../src/models/orc.js");
const {move} = require("../src/render/camp-moves.js");

// Plays a camp move and hands every moment of it to `look`, with a way to find a spot of the model
// (in model units, as it is built) wherever its joint has taken it.
function play(name, what, look) {
  const {root, rig} = CREATURES[name](true), mixer = new THREE.AnimationMixer(root), clip = move(name, what, rig);
  mixer.clipAction(clip).play();
  const spot = (joint, p) => root.getObjectByName(joint).localToWorld(new THREE.Vector3(...p).multiplyScalar(rig.scale).sub(rig.at(joint))).divideScalar(rig.scale);
  for (let i = 0; i < 240; i++) mixer.setTime(i / 240 * clip.duration), root.updateMatrixWorld(true), look(spot, i / 240);
}
const flip = ([x, y, z]) => [-x, y, z];

// The shaman stirs on planted feet, the spoon in its left fist and the right one on the rim of the pot.
{
  const first = {}, worst = {foot: 0, rim: 0}, bowl = new THREE.Box3();
  play("shaman", "brew", spot => {
    for (const [side, s] of [["L", 1], ["R", -1]]) for (const p of [[.115, 0, .15], [.115, 0, -.05]]) {
      const at = spot("foot" + side, [s * p[0], p[1], p[2]]), key = side + p[2];
      worst.foot = Math.max(worst.foot, at.distanceTo(first[key] ||= at));
    }
    const line = new THREE.Line3(spot("handL", FIST(.092, -.4, .034)), spot("handL", FIST(.092, .1, .034)));
    bowl.expandByPoint(spot("handL", FIST(.092, -.42 / .96, .034)));
    const fist = spot("handR", flip(FIST(.092, 0, .034)));
    worst.rim = Math.max(worst.rim, fist.distanceTo(first.rim ||= fist));
  });
  if (process.env.SHOW) console.log(worst, bowl);
  assert(worst.foot < .004, `the brewing shaman's feet slide ${worst.foot}`);
  assert(worst.rim < .012, `the shaman's right fist slides ${worst.rim} along the pot`);
  assert(bowl.min.y > .38 && bowl.max.y < .48, `the spoon leaves the brew: ${bowl.min.y} to ${bowl.max.y}`);
  assert(bowl.max.x - bowl.min.x > .12 && bowl.max.z - bowl.min.z > .1, "the spoon does not stir");
}

// The orc's palms lie on each other while it rubs them, sliding to and fro; then it holds them out.
{
  let near = 0, slid = [9, -9], wide = 0;
  play("orc", "warm", spot => {
    const [l, r] = [["L", v => v], ["R", flip]].map(([side, f]) => spot("hand" + side, f(OPEN(.066, 0, .031))));
    const gap = l.distanceTo(r);
    wide = Math.max(wide, gap);
    if (Math.abs(l.x - r.x) < .012) near++, slid = [Math.min(slid[0], l.z - r.z), Math.max(slid[1], l.z - r.z)];
  });
  if (process.env.SHOW) console.log({near, slid, wide});
  assert(near > 240 * .5, `the orc's palms meet for only ${near} of 240 moments`);
  assert(slid[1] - slid[0] > .1, "the orc's palms do not rub");
  assert(wide > .3, "the orc never holds its hands out");
}

// How close the points of the model on some joints come to those on others, in model units, over a whole move.
function gap(name, what, from, to) {
  const {root, rig, dress} = CREATURES[name](true), mixer = new THREE.AnimationMixer(root), clip = move(name, what, rig), a = new THREE.Vector3();
  let mesh, least = Infinity;
  root.traverse(o => { if (o.isSkinnedMesh) mesh = o; });
  mesh.geometry = dress({camp: 1});
  mixer.clipAction(clip).play();
  const {skinIndex, skinWeight, position} = mesh.geometry.attributes, on = joints => Array.from({length: position.count}, (_, i) => i).filter(i => [0, 1, 2, 3].some(k => skinWeight.getComponent(i, k) > .5 && joints.test(mesh.skeleton.bones[skinIndex.getComponent(i, k)].name)));
  const [near, far] = [on(from), on(to)];
  assert(near.length && far.length, `${name}: no points on ${from} or ${to}`);
  for (let i = 0; i < 50; i++) {
    mixer.setTime(i / 50 * clip.duration), root.updateMatrixWorld(true);
    const others = far.map(k => mesh.getVertexPosition(k, new THREE.Vector3()));
    for (const k of near) { mesh.getVertexPosition(k, a); for (const b of others) least = Math.min(least, a.distanceToSquared(b)); }
  }
  return Math.sqrt(least) / rig.scale;
}
// Nothing goes through anything: the shaman's stirring arm and its head, the sitting troll's fists and its feet.
for (const [name, what, from, to] of [["shaman", "brew", /^(fore|hand)L$/, /^(head|ear[LR])$/], ["troll", "play", /^handL$/, /^(leg|shin|foot)L$/], ["troll", "play", /^handR$/, /^(leg|shin|foot)R$/]]) {
  const least = gap(name, what, from, to);
  if (process.env.SHOW) console.log(name, from, least);
  assert(least > .02, `the ${name}'s ${from} comes within ${least} of its ${to}`);
}

// Only by the camp fire: in a match the shaman has its staff, and neither has wrists.
for (const name of ["shaman", "orc"]) assert(!CREATURES[name]().root.getObjectByName("handL"), `the ${name} of a match has the camp's hands`);
