// The units sculpted in Blender (blender/units): how each moves. Their shape, their gear and
// their joints come from assets/unit-<name>.glb.
import { BufferAttribute } from "../vendor/three/three.module.js";
import { biped, skinned, unitMaterial } from "./kit.js";

export const UNITS = {
  goblin: biped({
    speed: 2.6 / .74, step: .62, duty: .42, lift: .2, bob: .05, sway: .012, lean: 24, twist: 13, swing: 46, crouch: .03, nod: 4, idle: 1.3,
    arms: { both: { arm: [10, 0, 12], fore: [-62, 0, 0] } },
    extra(p, t, wave, still) {
      p.scarf = [still ? -50 + wave(t) * 5 : -12 + wave(t * 2) * 12, wave(t, .2) * 12, 0];
      p.scarf2 = [still ? -24 + wave(t, .8) * 8 : wave(t * 2, .75) * 22, wave(t, 0) * 16, 0];
    }
  }),
  orc: biped({
    speed: 1.4, step: .36, duty: .62, lift: .09, bob: .03, sway: .035, lean: 7, twist: 8, roll: 5, swing: 20, death: "front", idle: 2.2,
    arms: { R: { arm: [4, 0, 10], fore: [-26, 0, 0] } }
  }),
  shaman: biped({
    speed: 1.8 / 1.1, step: .32, duty: .58, lift: .1, bob: .035, sway: .025, lean: 9, twist: 8, roll: 5, swing: 14, crouch: .02, idle: 2.2, look: 12,
    arms: { L: { arm: [-24, 0, 14], fore: [-34, 0, 0] }, R: { arm: [-8, 0, 6], fore: [4, 0, 0] } },
    extra(p, t, wave, still) {
      p.skirt = [still ? 0 : 3 + wave(t * 2) * 4, wave(t) * (still ? 1 : 6), 0];
      p.halo = [0, 0, wave(t) * 7, 0, wave(t, .3) * .03, 0];
    }
  }),
  troll: biped({
    speed: 1.1 / 1.45, step: .38, duty: .64, lift: .1, bob: .035, sway: .05, lean: 10, twist: 9, roll: 7, swing: 17, heavy: 1.25, death: "front", idle: 2.8, look: 10,
    arms: { both: { arm: [2, 0, 6], fore: [-10, 0, 0] } }
  })
};

// A unit from its file: one mesh with a picture, its triangles sorted by gear.
export function unitFrom(scene, name, motion) {
  const mesh = scene.getObjectByProperty("isMesh", true), { joints, low, scale, gears } = mesh.userData, whole = mesh.geometry, map = mesh.material.map;
  // The file has whole numbers, sized by the mesh and the picture's transform.
  const at = whole.attributes.position, uv = whole.attributes.uv;
  whole.setAttribute("position", new BufferAttribute(Float32Array.from(at.array, v => v * mesh.scale.x), 3));
  whole.setAttribute("uv", new BufferAttribute(Uint16Array.from(uv.array, v => Math.round(v * map.repeat.x * 65535)), 2, true));
  map.repeat.set(1, 1);
  map.anisotropy = 4;
  const gear = gears.flatMap(([, count], i) => Array(count).fill(i));
  return skinned({ name, joints, low, scale, whole, gears: gears.slice(1).map(([rule]) => rule), gear, corner: whole.index.array, owner: whole.attributes.skinIndex.array.filter((_, i) => i % 4 === 0), material: unitMaterial(map), motion });
}
