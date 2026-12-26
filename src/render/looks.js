// Which model, colours and pose each tower level and creature uses.
import { Group } from "../vendor/three/three.module.js";
import { TOWERS, UNITS } from "../rules/config.js";
import { TRAP } from "../rules/towers.js";
import { readLook } from "../rules/training.js";
import { clips, dress, make } from "../models/models.js";
// A large building carries the look of every stage; those still to come go. A trap has one
// for when it is set and one for when a creature has been at it.
export function towerModel(type, stage = 0, state = TRAP.set) {
  const model = make("gd2-tower-" + type);
  if (TOWERS[type]?.grows) for (let i = stage + 1; i < TOWERS[type].lv.length; i++) model.getObjectByName("stage" + i).removeFromParent();
  if (TOWERS[type]?.trap) model.getObjectByName(state === TRAP.used ? "set" : "used").removeFromParent();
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
// The shot, and for towers with something burning or floating, a loop.
export function towerClips(type) {
  const named = name => clips("gd2-tower-" + type).find(clip => clip.name === type + "|" + name);
  return { fire: named("Fire"), idle: named("Idle") };
}
// A creature the game no longer has, in an old snapshot, looks like a goblin.
export function unitLook(r) {
  const key = UNITS[r] ? r : "goblin";
  return { model: "gd2-" + key, scale: UNITS[key].scale };
}
// `look` is the number that travels with a creature: how it is trained (rules/training.js).
export function creatureModel(key, look = 0) {
  return dressUnit(make(unitLook(key).model), key, look);
}
export const dressUnit = (object, key, look) => dress(object, unitLook(key).model, readLook(key, look));
// Training for health makes a creature bigger too.
export const lookScale = (key, look) => 1 + .02 * (readLook(key, look).health || 0);
