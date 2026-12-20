// Which model, colours and pose each tower level and creature uses.
import { Group } from "three";
import { UNITS, waveSpec } from "../rules/config.js";
import { loaded, clips, make } from "../models/models.js";
const UNIT_FALLBACK_MODEL = {
  wg: "ghoul",
  ws: "slime",
  wo: "orc",
  wk: "skeleton"
};
export function towerModel(type) {
  const model = loaded.get("gd2towers").root.getObjectByName(type).clone(true);
  model.position.set(0, 0, 0);
  return model;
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
export function towerClips(type) {
  return clips("gd2towers").filter(clip => clip.name === type + "|Fire");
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