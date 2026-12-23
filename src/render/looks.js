// Which model, colours and pose each tower level and creature uses.
import { Group } from "../vendor/three/three.module.js";
import { UNITS, waveSpec } from "../rules/config.js";
import { clips, make } from "../models/models.js";
const UNIT_FALLBACK_MODEL = {
  wg: "ghoul",
  ws: "slime",
  wo: "orc",
  wk: "skeleton"
};
export function towerModel(type) {
  return make("gd2-tower-" + type);
}
const TOWER_AIM = {
  watch: ["watch_bow"],
  archer: ["archer_rail", "archer_arms"],
  sniper: ["sniper_bow"],
  cannon: [],
  siege: []
};
export function towerAimPivot(type, model) {
  const parts = TOWER_AIM[type];
  if (!parts) return null;
  if (!parts.length) return model;
  const pivot = new Group();
  model.add(pivot);
  for (const name of parts) {
    const part = model.getObjectByName(name);
    part && pivot.add(part);
  }
  return pivot;
}
// The shot, and for towers with something burning or floating, a loop.
export function towerClips(type) {
  const named = name => clips("gd2-tower-" + type).find(clip => clip.name === type + "|" + name);
  return { fire: named("Fire"), idle: named("Idle") };
}
export function unitLook(r) {
  const look = baseLook(r);
  return {
    model: "gd2-" + (UNITS[r] ? r : look.model),
    tint: null,
    scale: look.scale
  };
}
function baseLook(r) {
  if (UNITS[r]) return {
    model: UNITS[r].model,
    tint: UNITS[r].tint,
    scale: UNITS[r].scale
  };
  let e = UNIT_FALLBACK_MODEL[r] || "ghoul";
  for (let t = 1; t <= 10; t++) {
    let n = waveSpec(t);
    if (n.model === e) return {
      model: e,
      tint: n.tint,
      scale: n.scale
    };
  }
  return {
    model: e,
    tint: null,
    scale: 1
  };
}
export function creatureModel(key, look = unitLook(key)) {
  return make(look.model);
}
