// What a creature suffers, shown on the creature itself for as long as it lasts. In mud:
// brown clods flying off its feet.
import { Color } from "../vendor/three/three.module.js";
import { DUTY } from "../rules/field.js";
import { EffectLayers, TURN, rings, shape } from "./effect-layers.js";

const DROPS = 9;
const drop = () => shape(rings([[0, 1, 1.5], [.55, 1, 1.1], [1, 1, .7]], 7, (x, y) => [x, y, 0]));

export class Afflictions extends EffectLayers {
  constructor(root) {
    super(root, "suffers-");
    this.drop = this.layer("drop", drop(), 400, 4);
    this.mud = [new Color(0x6b3f20), new Color(0x4a2a14), new Color(0x8a5a34)];
  }
  draw(creeps, facing) {
    let nth = 0;
    for (const creep of creeps) {
      nth++;
      if (creep.dying || creep.exiting) continue;
      if (creep.status & DUTY.wading) this.wade(creep, nth, facing);
    }
  }
  wade({ obj, height: tall }, nth, facing) {
    const { x, z } = obj.position, { at, time } = this, wide = .16 + tall * .13;
    for (let k = 0; k < DROPS; k++) {
      const age = time * 1.7 + k / DROPS + nth * .37, beat = age % 1;
      // Each throw goes its own way.
      const turn = (k / DROPS + Math.floor(age) * .381) * TURN, out = wide * (.5 + beat * 1.5);
      at.set(x + Math.sin(turn) * out, .1 + (.8 + k % 3 * .35) * (.3 + tall * .32) * 4 * beat * (1 - beat), z + Math.cos(turn) * out);
      this.put(this.drop, facing, (.04 + tall * .022) * (1.25 - beat * .5) * (k % 2 ? 1.25 : .85), this.mud[k % 3]);
    }
  }
}
