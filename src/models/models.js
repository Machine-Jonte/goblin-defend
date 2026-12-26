// Builds the models, all of them made in code, and hands out clones and animation
// clips by name. Also reads the app's other assets.
import { clone } from "../vendor/three/addons/utils/SkeletonUtils.js";
import { CREATURES } from "./creatures.js";
import { TOWERS } from "./towers.js";
import { props } from "./props.js";
import { scenery } from "./scenery.js";
import { portals } from "./portals.js";
import { village } from "./village.js";
const MODELS = {
  gd2props: {
    build: props
  },
  gd2scenery: {
    build: scenery
  },
  gd2portals: {
    build: portals
  },
  gd2village: {
    build: village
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
for (const name in TOWERS) MODELS["gd2-tower-" + name] = { build: TOWERS[name] };
export const loaded = new Map();
export async function readAsset(r) {
  if (window.AppFold && window.__goblinDefendSdk) return (await window.AppFold.assets.read(r)).arrayBuffer();
  let e = await fetch("assets/" + r);
  if (!e.ok) throw new Error(r + ": " + e.status);
  return e.arrayBuffer();
}
// A few models a turn, so the loading bar keeps moving.
export async function loadAll(progress) {
  const names = Object.keys(MODELS);
  let since = 0, done = 0;
  for (const name of names) {
    if (performance.now() - since > 24) {
      await new Promise(next => setTimeout(next));
      since = performance.now();
    }
    const spec = MODELS[name], made = spec.build();
    // Ground speed the walk clip is made for, so the feet don't slide; without it, 1.4.
    if (made.stride) spec.stride = made.stride;
    loaded.set(name, { ...made, spec });
    progress && progress(++done, names.length);
  }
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
