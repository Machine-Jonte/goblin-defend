// Puts a unit in one file for the game: node pack.mjs <name> ... -> assets/unit-<name>.glb
// One mesh, its triangles sorted by gear. The extras say how many belong to which, and carry
// the joints, the scale and the floor; skeleton and clips are made in the game (units.js).
import { readFileSync, writeFileSync } from "node:fs";
import { Document, NodeIO, Accessor } from "@gltf-transform/core";
import { EXTMeshoptCompression, EXTTextureWebP, KHRMeshQuantization, KHRTextureTransform } from "@gltf-transform/extensions";
import { MeshoptEncoder, MeshoptDecoder } from "meshoptimizer";

// As fine as a phone can show and no finer: small whole numbers pack smaller.
const FINE = 4095;
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, EXTTextureWebP, KHRMeshQuantization, KHRTextureTransform]).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
for (const name of process.argv.slice(2)) {
  const unit = JSON.parse(readFileSync(new URL(`out/${name}_mesh.json`, import.meta.url)));
  const piles = new Map();
  for (const piece of unit.pieces) {
    const key = JSON.stringify(piece.rule);
    piles.set(key, [...piles.get(key) || [], piece]);
  }
  const index = [], points = { position: [], normal: [], uv: [], joints: [], weights: [], kind: [] }, gears = [];
  let count = 0;
  for (const [rule, pieces] of [...piles].sort(([a], [b]) => a.length > 2 ? b.length > 2 ? 0 : 1 : -1)) {
    const own = [], from = count;
    for (const p of pieces) {
      for (const i of p.index) own.push(i + count - from);
      count += p.position.length / 3;
      for (const k in points) if (k !== "kind") points[k].push(...p[k]);
      for (let i = 0; i < p.position.length / 3; i++) points.kind.push(p.kind);
    }
    // Neighbours after each other: smaller, and quicker to draw.
    const order = new Uint32Array(own), [remap, unique] = MeshoptEncoder.reorderMesh(order, true, true);
    if (unique !== count - from) throw new Error(name + ": loose points");
    for (const [k, size] of [["position", 3], ["normal", 3], ["uv", 2], ["joints", 4], ["weights", 4], ["kind", 1]]) {
      const mine = points[k].slice(from * size);
      for (let i = 0; i < unique; i++) for (let j = 0; j < size; j++) points[k][(from + remap[i]) * size + j] = mine[i * size + j];
    }
    for (const i of order) index.push(i + from);
    gears.push([JSON.parse(rule), order.length / 3]);
  }
  const reach = points.position.reduce((a, v) => Math.max(a, Math.abs(v)), 0);
  // Whole weights: they must still add up to one.
  const weights = [];
  for (let i = 0; i < count; i++) {
    const w = points.weights.slice(i * 4, i * 4 + 4).map(v => Math.round(v * 15) * 17);
    w[0] += 255 - w[0] - w[1] - w[2] - w[3];
    weights.push(...w);
  }
  const doc = new Document(), buffer = doc.createBuffer();
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  doc.createExtension(EXTTextureWebP).setRequired(true);
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const accessor = (type, array, normalized) => doc.createAccessor().setType(type).setArray(array).setNormalized(normalized).setBuffer(buffer);
  const { VEC2, VEC3, VEC4, SCALAR } = Accessor.Type;
  const texture = doc.createTexture(name).setMimeType("image/webp").setImage(readFileSync(new URL(`out/${name}.webp`, import.meta.url)));
  const primitive = doc.createPrimitive()
    .setIndices(accessor(SCALAR, new Uint16Array(index), false))
    .setAttribute("POSITION", accessor(VEC3, new Int16Array(points.position.map(v => Math.round(v / reach * FINE))), false))
    .setAttribute("NORMAL", accessor(VEC3, new Int8Array(points.normal.map(v => Math.round(v * 127))), true))
    .setAttribute("TEXCOORD_0", accessor(VEC2, new Uint16Array(points.uv.map(v => Math.round(Math.min(1, Math.max(0, v)) * FINE))), false))
    .setAttribute("COLOR_0", accessor(VEC4, new Uint8Array(points.kind.flatMap(k => [255, 255, 255, Math.round(k * 255)])), true))
    .setAttribute("JOINTS_0", accessor(VEC4, new Uint8Array(points.joints), false))
    .setAttribute("WEIGHTS_0", accessor(VEC4, new Uint8Array(weights), true))
    .setMaterial(doc.createMaterial(name).setBaseColorTexture(texture).setRoughnessFactor(.85).setMetallicFactor(0));
  const place = doc.createExtension(KHRTextureTransform).setRequired(true).createTransform().setScale([1 / FINE, 1 / FINE]);
  primitive.getMaterial().getBaseColorTextureInfo().setExtension("KHR_texture_transform", place);
  const mesh = doc.createMesh(name).addPrimitive(primitive);
  doc.createScene(name).addChild(doc.createNode(name).setMesh(mesh).setScale(Array(3).fill(reach / FINE)).setExtras({
    scale: unit.scale, low: unit.low, joints: unit.bones.map(({ name, parent, at }) => ({ name, parent, at: at.map(v => Math.round(v * 1e4) / 1e4) })), gears
  }));
  const file = await io.writeBinary(doc);
  writeFileSync(new URL(`../../assets/unit-${name}.glb`, import.meta.url), file);
  console.log(`unit-${name}.glb`, Math.round(file.length / 1024), "KB,", gears[0][1], "triangles bare,", index.length / 3, "with all gear,", count, "points, picture", Math.round(texture.getImage().length / 1024), "KB");
}
