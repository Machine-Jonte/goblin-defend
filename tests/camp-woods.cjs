// The camp behind the menus is planted partly by hand and partly by chance: no bush or fern may grow through a tree.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {build} = require("esbuild");
const src = path.join(__dirname, "../src/render");

// The real camp, without the graphics card it draws with.
class Renderer { shadowMap = {}; }
const pen = new Proxy({}, {get: () => () => {}, set: () => true});
class Canvas { getContext() { return pen; } }

async function camp() {
  const {outputFiles} = await build({
    bundle: true, format: "cjs", write: false, platform: "node", loader: {".txt": "text"},
    stdin: {contents: 'export {Camp} from "./camp.js"; export * as THREE from "../vendor/three/three.module.js";', resolveDir: src},
    plugins: [{name: "no-gpu", setup(b) {
      b.onLoad({filter: /render[\\/]camp\.js$/}, ({path: file}) => ({contents: fs.readFileSync(file, "utf8").replace("new WebGLRenderer(", "new TestRenderer("), resolveDir: src, loader: "js"}));
    }}],
  });
  const loaded = {exports: {}};
  new Function("module", "exports", "require", "TestRenderer", "OffscreenCanvas", outputFiles[0].text)(loaded, loaded.exports, require, Renderer, Canvas);
  return loaded.exports;
}

// Every plant of an instanced mesh as triangles in the world, each with the box round it.
function grown(THREE, mesh) {
  const {position} = mesh.geometry.attributes, index = mesh.geometry.index?.array, count = index?.length ?? position.count, m = new THREE.Matrix4();
  return Array.from({length: mesh.count}, (_, n) => {
    mesh.getMatrixAt(n, m);
    const points = Array.from({length: position.count}, (_, i) => new THREE.Vector3().fromBufferAttribute(position, i).applyMatrix4(m)), faces = [];
    for (let i = 0; i < count; i += 3) { const at = [0, 1, 2].map(k => points[index ? index[i + k] : i + k]); faces.push({at, box: new THREE.Box3().setFromPoints(at)}); }
    return {faces, box: new THREE.Box3().setFromPoints(points), at: new THREE.Vector3().setFromMatrixPosition(m)};
  });
}
function crosses(THREE, a, b) {
  const ray = new THREE.Ray(), hit = new THREE.Vector3();
  const edge = (from, to, face) => {
    const way = to.clone().sub(from), length = way.length();
    return length > 0 && !!ray.set(from, way.divideScalar(length)).intersectTriangle(...face, false, hit) && hit.distanceTo(from) <= length;
  };
  const near = b.faces.filter(f => f.box.intersectsBox(a.box));
  return a.faces.some(f => near.some(g => f.box.intersectsBox(g.box) && [0, 1, 2].some(i => edge(f.at[i], f.at[(i + 1) % 3], g.at) || edge(g.at[i], g.at[(i + 1) % 3], f.at))));
}

(async () => {
  for (const quality of ["high", "low"]) {
    const {Camp, THREE} = await camp(), kinds = {trees: []};
    class Watched extends Camp {
      plants(kind, spots) { return kinds[kind] = super.plants(kind, spots); }
      scatter(...all) { const mesh = super.scatter(...all); kinds.trees.push(mesh); return mesh; }
    }
    const it = new Watched(new Canvas(), {quality});
    await it.build(async () => {});
    // What is scattered but is no plant of the arena's is a giant or a stump.
    const wood = [...kinds.trees.filter(mesh => !Object.entries(kinds).some(([kind, m]) => kind !== "trees" && m === mesh)), kinds["tree-pine"]];
    assert(wood.length === 4, `${wood.length} kinds of tree`);
    const trees = wood.flatMap(mesh => grown(THREE, mesh));
    for (const [kind, least] of [["bush", 9], ["fern", 30]]) {
      const plants = grown(THREE, kinds[kind]);
      assert(plants.length >= least, `only ${plants.length} of kind ${kind} found room`);
      for (const plant of plants) for (const tree of trees) if (plant.box.intersectsBox(tree.box))
        assert(!crosses(THREE, plant, tree), `${quality}: the ${kind} at ${plant.at.x.toFixed(1)}, ${plant.at.z.toFixed(1)} grows through the tree at ${tree.at.x.toFixed(1)}, ${tree.at.z.toFixed(1)}`);
    }
  }
  console.log("No bush or fern of the camp grows through a tree");
})().catch(error => { console.error(error); process.exitCode = 1; });
