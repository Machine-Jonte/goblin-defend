// The flag on a goblin's back keeps clear of its head, ears and hat, whatever it does or wears.
const assert = require("node:assert/strict");
const THREE = require("../src/vendor/three/three.module.js");
const { CREATURES } = require("../src/models/creatures.js");
const { Face, TEMPERS } = require("../src/render/face-rig.js");

const made = CREATURES.goblin(), v = new THREE.Vector3(), HEAD = ["head", "earL", "earR", "cap"], CLEAR = .03 * made.rig.scale;
let mesh;
made.root.traverse(o => { if (o.isSkinnedMesh) mesh = o; });
const { bones } = mesh.skeleton;
const facets = g => Array.from({ length: g.index.count / 3 }, (_, t) => [0, 1, 2].map(c => g.index.getX(t * 3 + c)));
const place = (g, facet) => facet.map(i => v.fromBufferAttribute(g.attributes.position, i).toArray().map(x => x.toFixed(4))).join();

for (const [count, look] of [[1, {}], [2, { speed: 2 }], [2, { health: 8 }], [2, { health: 10, speed: 4 }]]) {
  const bare = made.dress(look), body = new Set(facets(bare).map(f => place(bare, f))), worn = made.dress({ ...look, count });
  const flag = facets(worn).filter(f => !body.has(place(worn, f))), { skinIndex } = worn.attributes;
  assert(flag.length > 40 && flag.length <= [0, 60, 160][count], `a flag of ${flag.length} triangles`);
  const cloth = new Set(flag.flat()), head = Array.from({ length: skinIndex.count }, (_, i) => i).filter(i => !cloth.has(i) && HEAD.includes(bones[skinIndex.getX(i)].name));
  const check = when => {
    made.root.updateMatrixWorld(true);
    const at = i => mesh.getVertexPosition(i, new THREE.Vector3()), points = head.map(at), box = new THREE.Box3();
    let near = Infinity;
    const facet = new THREE.Triangle();
    for (const [a, b, c] of flag) {
      facet.set(at(a), at(b), at(c)), box.setFromPoints([facet.a, facet.b, facet.c]).expandByScalar(CLEAR);
      for (const p of points) if (box.containsPoint(p)) near = Math.min(near, facet.closestPointToPoint(p, v).distanceTo(p));
    }
    assert(near > CLEAR, `count ${count}, ${JSON.stringify(look)}: the flag is clear of the head, ${when} (${near})`);
  };
  mesh.geometry = worn;
  for (const clip of made.clips) {
    const mixer = new THREE.AnimationMixer(made.root);
    mixer.clipAction(clip).play();
    for (let i = 0; i <= 24; i++) mixer.setTime(clip.duration * i / 24.001), check(`${clip.name} ${i}/24`);
    mixer.stopAllAction();
  }
  const face = new Face(made, "goblin");
  for (let t = 0; t < TEMPERS.goblin.every; t += .3) face.pose(t), check(`portrait at ${t}`);
  face.pose(null), face.mixer.stopAllAction();
}
console.log("PASS: the goblin's flag is clear of its head in every move and in its portrait.");
