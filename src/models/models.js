// Loads the GLB models from the app's assets (meshopt-compressed), builds the
// units that are made in code, and hands out clones and animation clips by name.
import { TextureLoader, Box3, Vector3, Group, Color } from "../vendor/three/three.module.js";
import { MeshoptDecoder } from "../vendor/three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "../vendor/three/addons/loaders/GLTFLoader.js";
import { clone } from "../vendor/three/addons/utils/SkeletonUtils.js";
import { CREATURES } from "./creatures.js";
import { UNITS, unitFrom } from "./units.js";
import { TOWERS } from "./towers.js";
import { props } from "./props.js";
import { scenery } from "./scenery.js";
import { portals } from "./portals.js";
const MODELS = {
  "gd2-ghoul": {
    file: "gd2-ghoul-2.glb",
    // Ground speed the walk clip is made for, so the feet don't slide; the others assume 1.4.
    stride: 1.88,
    fit: "h",
    size: 1.3,
    walk: "Walk",
    die: "Death",
    idle: "Idle"
  },
  gd2props: {
    build: props
  },
  gd2scenery: {
    build: scenery
  },
  gd2portals: {
    build: portals
  }
};
for (const name in CREATURES) MODELS["gd2-" + name] = {
  build: CREATURES[name],
  // Its height for the health bar and the portals.
  size: 1.3,
  walk: "Walk",
  die: "Death",
  idle: "Idle"
};
for (const name in UNITS) MODELS["gd2-" + name] = {
  file: "unit-" + name + ".glb",
  unit: UNITS[name],
  size: 1.3,
  walk: "Walk",
  die: "Death",
  idle: "Idle"
};
for (const name in TOWERS) MODELS["gd2-tower-" + name] = { build: TOWERS[name] };
const gltfLoader = new GLTFLoader();
gltfLoader.setMeshoptDecoder(MeshoptDecoder);
gltfLoader.register(r => (r.textureLoader = new TextureLoader(r.options.manager), {
  name: "goblinDefend_img_textures"
}));
export const loaded = new Map();
export async function readAsset(r) {
  if (window.AppFold && window.__goblinDefendSdk) return (await window.AppFold.assets.read(r)).arrayBuffer();
  let e = await fetch("assets/" + r);
  if (!e.ok) throw new Error(r + ": " + e.status);
  return e.arrayBuffer();
}
function hideParts(r, e) {
  let t = [];
  r.traverse(n => {
    e.hide && e.hide.includes(n.name) && t.push(n);
  });
  for (let n of t) n.removeFromParent();
  r.traverse(n => {
    if (!n.isMesh) return;
    n.castShadow = !0, n.receiveShadow = !0;
    let i = Array.isArray(n.material) ? n.material : [n.material];
    for (let s of i) "roughness" in s && (s.roughness = Math.max(.75, s.roughness)), "metalness" in s && (s.metalness = Math.min(.1, s.metalness)), s.map && (s.map.anisotropy = 4), e.glow && s.map && (s.emissive.set(16777215), s.emissiveMap = s.map, s.emissiveIntensity = e.glow);
  });
}
// A few models a turn, so the loading bar keeps moving while the files come in.
async function buildAll(names, done) {
  let since = 0;
  for (const name of names) {
    if (performance.now() - since > 24) {
      await new Promise(next => setTimeout(next));
      since = performance.now();
    }
    const spec = MODELS[name], made = spec.build();
    if (made.stride) spec.stride = made.stride;
    loaded.set(name, { ...made, spec });
    done();
  }
}
export async function loadAll(r) {
  let e = Object.keys(MODELS),
    t = 0;
  await Promise.all([buildAll(e.filter(n => MODELS[n].build), () => r && r(++t, e.length)), ...e.filter(n => MODELS[n].file).map(async n => {
    let i = MODELS[n],
      s = await readAsset(i.file),
      a = await new Promise((h, u) => gltfLoader.parse(s, "", h, u)),
      o = a.scene;
    if (i.unit) {
      const made = unitFrom(o, n, i.unit);
      i.stride = made.stride;
      loaded.set(n, { ...made, spec: i });
      return r && r(++t, e.length);
    }
    hideParts(o, i);
    let c = i.walk && a.animations.find(h => h.name === i.walk);
    c && stripRootMotion(c);
    let l = 1;
    if (i.fit) {
      o.updateMatrixWorld(!0);
      let u = new Box3().setFromObject(o, !0).getSize(new Vector3());
      l = i.fit === "w" ? i.size / Math.max(u.x, u.z) : i.size / u.y;
      let d = new Group();
      d.add(o), o.scale.multiplyScalar(l), o.updateMatrixWorld(!0);
      let f = new Box3().setFromObject(o, !0),
        g = f.getCenter(new Vector3());
      o.position.x -= g.x, o.position.z -= g.z, o.position.y -= f.min.y, i.turn && (d.rotation.y = i.turn), loaded.set(n, {
        root: d,
        clips: a.animations,
        skinned: hasSkin(o),
        spec: i
      });
    } else loaded.set(n, {
      root: o,
      clips: a.animations,
      skinned: !1,
      spec: i
    });
    r && r(++t, e.length);
  })]);
}
function stripRootMotion(r) {
  for (let e of r.tracks) {
    if (!e.name.endsWith(".position")) continue;
    let t = e.times,
      n = e.values,
      i = t.length,
      s = t[i - 1] - t[0];
    if (!(i < 2 || !s)) for (let a = 0; a < 3; a++) {
      let o = n[(i - 1) * 3 + a] - n[a];
      for (let c = 0; c < i; c++) n[c * 3 + a] -= o * (t[c] - t[0]) / s;
    }
  }
}
function hasSkin(r) {
  let e = !1;
  return r.traverse(t => {
    t.isSkinnedMesh && (e = !0);
  }), e;
}
function has(r) {
  return loaded.has(r);
}
export function clips(r) {
  return loaded.get(r).clips;
}
export function spec(r) {
  return MODELS[r];
}
export function make(r) {
  let e = loaded.get(r);
  return e.skinned ? clone(e.root) : e.root.clone(!0);
}
export function prop(r) {
  let n = loaded.get("gd2props").root.getObjectByName(r).clone(!0);
  return n.position.set(0, 0, 0), n;
}
// Puts the gear of a look on a made creature; `levels` as readLook gives them.
export function dress(object, name, levels) {
  const shape = loaded.get(name).dress?.(levels);
  if (shape) object.traverse(mesh => { if (mesh.isSkinnedMesh) mesh.geometry = shape; });
  return object;
}
function tint(r, e, t = .6) {
  if (e == null) return;
  let n = new Color(e);
  r.traverse(i => {
    if (!i.isMesh) return;
    let s = a => {
      let o = a.clone();
      return o.color = o.color.clone().lerp(n, t).multiply(new Color(1, 1, 1).lerp(n, t * .5)), o.emissiveMap && (o.emissive = n.clone()), o;
    };
    i.material = Array.isArray(i.material) ? i.material.map(s) : s(i.material);
  });
}