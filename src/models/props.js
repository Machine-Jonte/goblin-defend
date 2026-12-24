// The rocks on the board and what the towers shoot, by the names the arena asks for.
import { Group, Mesh } from "../vendor/three/three.module.js";
import { Kit, unitMaterial, METAL } from "./kit.js";

const PROPS = {
  // The arena fits its footprint to a cell.
  "detail-rocks"() {
    const k = new Kit();
    k.seed = 41;
    k.ball(0x6f6b72, [-.04, .2, -.04], [.56, .5, .5], { rough: .3, tip: 0xaaa5a3, jitter: .09 });
    k.ball(0x625e66, [.4, .12, .2], [.34, .32, .3], { rough: .34, tip: 0x9c9795, jitter: .09 });
    k.ball(0x77726f, [-.42, .1, .28], [.28, .25, .26], { rough: .34, tip: 0xb3ada6, jitter: .09 });
    k.ball(0x5d5961, [.2, .08, .48], [.18, .16, .16], { rough: .3, tip: 0x98938f });
    k.ball(0x5c8a3b, [-.1, .6, -.08], [.33, .1, .28], { rough: .4, tip: 0x93bd58, detail: 1 });
    k.ball(0x5c8a3b, [.42, .4, .18], [.17, .07, .15], { rough: .4, tip: 0x93bd58, detail: 0 });
    for (const [x, z] of [[-.5, -.28], [.52, -.2], [-.12, .56]]) for (let i = 0; i < 4; i++) k.spike(0x4a7a34, [x, -.02, z], [x + (i - 1.5) * .09, .2 + i % 2 * .07, z + (i % 2 - .5) * .14], .03, { n: 3, tip: 0x9cc95f });
    return k;
  },
  // Flies with lookAt, so the tip is at +z.
  "weapon-ammo-arrow"() {
    const k = new Kit();
    k.tube(0x8a6238, [[0, 0, -.24], [0, 0, .2]], .026, { n: 5, tip: 0xb98a54 });
    k.spike(0xb9c4d0, [0, 0, .16], [0, 0, .34], .062, { n: 4, mat: METAL });
    for (const a of [0, 90]) k.plate(0xc0493b, [[-.09, -.04], [.09, -.04], [.09, .02], [0, .1], [-.09, .02]], .012, { at: [0, 0, -.18], rot: [-90, 0, a], tip: 0xe8705c });
    return k;
  },
  "weapon-ammo-boulder"() {
    const k = new Kit();
    k.ball(0x6f6a66, [0, 0, 0], [.28, .26, .25], { rough: .26, tip: 0xa39c93, jitter: .1 });
    k.ball(0x5a5553, [.1, .13, .08], [.13, .1, .11], { rough: .3, tip: 0x8d867f });
    return k;
  }
};
export function props() {
  const root = new Group();
  for (const [name, build] of Object.entries(PROPS)) {
    const k = build(), mesh = new Mesh(k.geometry(k.bake(null, name === "detail-rocks")), unitMaterial());
    mesh.name = name;
    root.add(mesh);
  }
  return { root, clips: [], skinned: false };
}
