// What a creature suffers, shown on the creature itself for as long as it lasts, on top of
// the coat its body gets (unit-shader.js). Frozen: icicles hang off it. Burning: flames
// all over it. Poisoned: goo dripping off it. In mud: brown clods flying off its feet. And
// Combustion, when fire gets to the goo: a blast.
import { Color, Vector3 } from "../vendor/three/three.module.js";
import { DUTY, STATUS } from "../rules/field.js";
import { EffectLayers, TURN, quad, rings, shape } from "./effect-layers.js";
import { Missiles } from "./missiles.js";

const DROPS = 9, FLAMES = 8, ICICLES = 9, DRIPS = 5, BLOBS = 14;
const BLAST = .8;
// The bits that coat a body, in the order the shader has them: ice, fire, goo, mud.
const COATS = [STATUS.frost, STATUS.burn, STATUS.poison, DUTY.wading];
export const coatOf = status => COATS.reduce((coat, bit, i) => coat | (status & bit ? 1 << i : 0), 0);

const drop = () => shape(rings([[0, 1, 1.5], [.55, 1, 1.1], [1, 1, .7]], 7, (x, y) => [x, y, 0]));
// A bead with a tail above it, light on the upper left.
const drip = () => shape([
  ...rings([[0, 1, 1.3], [.6, 1, 1.1], [1, 1, .75]], 9, (x, y) => [x, y, 0]),
  [[-.8, .5, 0, 1, .85], [.8, .5, 0, 1, .75], [0, 2.6, 0, .8, 1]], ...quad([-.5, .1, .01, 1, 3], [-.15, .1, .01, 1, 3], [-.15, .55, .01, 1, 3], [-.5, .55, .01, 1, 3])
]);
// A tongue of fire, from its foot up.
const flame = () => {
  const edge = [[0, .3], [.14, .46], [.32, .5], [.52, .38], [.74, .2], [1, 0]], out = [];
  for (let i = 1; i < edge.length; i++) {
    const [low, wide] = edge[i - 1], [high, thin] = edge[i];
    out.push(...quad([-wide, low, 0, .95 - low * .5], [wide, low, 0, .95 - low * .5], [thin, high, 0, .95 - high * .5], [-thin, high, 0, .95 - high * .5]));
  }
  return shape(out);
};
// Three sides and a point that hangs down, each lit differently.
const icicle = () => shape([0, 1, 2].map(i => {
  const [a, b] = [i, i + 1].map(k => [Math.sin(k / 3 * TURN) * .17, 0, Math.cos(k / 3 * TURN) * .17, .9, [.62, 1, .8][i]]);
  return [a, b, [0, -1, 0, .95, 1.25]];
}));
// A ragged burst, as in a comic.
const star = () => {
  const tips = 11, corner = i => { const far = i % 2 ? .52 : [1, .8, .92, .74][(i >> 1) % 4], turn = i / tips / 2 * TURN; return [Math.sin(turn) * far, Math.cos(turn) * far, 0, 1, 1]; };
  return shape(Array.from({ length: tips * 2 }, (_, i) => [[0, 0, 0, 1, 1], corner(i), corner((i + 1) % (tips * 2))]));
};
const ring = () => shape(rings([[.55, 0], [.86, .75], [.95, 1], [1, 0]], 32, (x, z) => [x, 0, z]));

export class Afflictions extends EffectLayers {
  constructor(root, quality) {
    super(root, "suffers-");
    this.icicle = this.layer("icicle", icicle(), 540, 3);
    this.drop = this.layer("drop", drop(), 400, 4);
    this.drip = this.layer("drip", drip(), 300, 4);
    this.flame = this.layer("flame", flame(), 640, 5);
    this.ring = this.layer("ring", ring(), 12, 3);
    this.star = this.layer("star", star(), 48, 10);
    this.bangs = [[1.12, 0xff4a08, 1], [.88, 0xff9a12, .84], [.64, 0xffe14a, .66], [.36, 0xffffff, .4]].map(([size, color, lasts]) => [size, new Color(color), lasts]);
    this.mud = [new Color(0x6b3f20), new Color(0x4a2a14), new Color(0x8a5a34)];
    this.goo = [new Color(0x9fd21c), new Color(0x7db80f), new Color(0xc6ea3a)];
    this.fire = [new Color(0xff5a0a), new Color(0xff7c12)], this.core = new Color(0xffe06a);
    this.ice = [new Color(0xd2f0ff), new Color(0xb0e0fa)], this.shock = new Color(0xe9ff9a);
    this.blasts = [], this.up = new Vector3(0, 0, 1);
    this.bursts = new Missiles(quality);
    this.bursts.name = "combustion";
    root.add(this.bursts);
  }
  // Fire has got to the goo at x, z: flash, fireball, sparks and smoke, a ring over the
  // ground as wide as it hurts, and burning goo thrown all about.
  blast(x, z, radius) {
    if (this.blasts.length >= 12) this.blasts.shift();
    this.blasts.push({ x, z, radius, age: 0, lean: Math.random() * TURN });
    this.at.set(x, .45, z);
    this.bursts.hit("goo", this.at, radius * 1.15);
  }
  frame(creeps, dt, facing) {
    for (const blast of this.blasts) blast.age += dt / BLAST;
    this.blasts = this.blasts.filter(({ age }) => age < 1);
    this.bursts.frame(dt);
    super.frame(creeps, dt, facing);
  }
  draw(creeps, facing) {
    let nth = 0;
    for (const creep of creeps) {
      nth++;
      if (creep.dying || creep.exiting) continue;
      if (creep.status & STATUS.frost) this.freeze(creep);
      if (creep.status & STATUS.poison) this.ooze(creep, nth, facing);
      if (creep.status & STATUS.burn) this.burn(creep, nth, facing);
      if (creep.status & DUTY.wading) this.wade(creep, nth, facing);
    }
    for (const blast of this.blasts) this.throwGoo(blast, facing);
  }
  // Along its shoulders, arms and chest, long and short, as from the edge of a roof. They hang
  // on the side the player sees, a little towards the eye, or from above none would show.
  freeze({ obj, height: tall }) {
    const { x, y, z } = obj.position, { at } = this, wide = .1 + tall * .24;
    for (let k = 0; k < ICICLES; k++) {
      const turn = (k / (ICICLES - 1) - .5) * 3.9, long = (.08 + tall * .27) * [.7, 1, .6, 1.1, .7, 1.2, .65, 1.05, .75][k];
      at.set(x + Math.sin(turn) * wide, y + tall * (k % 2 ? .74 : .66), z + Math.cos(turn) * wide * .8);
      this.put(this.icicle, this.turn.setFromEuler(this.euler.set(-.55, 0, 0)), long, this.ice[k % 2]);
    }
  }
  // The player looks down on them: flames and goo stand out from the body towards the eye.
  burn({ obj, height: tall }, nth, facing) {
    const { x, y, z } = obj.position, { at, time } = this, wide = .08 + tall * .28;
    for (let k = 0; k < FLAMES; k++) {
      const beat = (time * (1.3 + k % 3 * .22) + k * .377 + nth * .29) % 1, turn = k * 2.4 + nth, out = wide * [.95, .5, .8, .2, 1, .65, .35, .85][k];
      const size = (.17 + tall * .3) * [1, .8, 1.15, .9][k % 4] * Math.min(1, beat * 5) * (1 - beat * .7);
      at.set(x + Math.sin(turn) * out + Math.sin(time * 7 + k * 2) * .02, y + tall * (.95 + beat * .1), z + Math.cos(turn) * out * .9 + tall * (.12 - beat * .16));
      this.put(this.flame, facing, size, this.fire[k % 2]);
      at.y += .03;
      this.put(this.flame, facing, size * .58, this.core);
    }
  }
  ooze({ obj, height: tall }, nth, facing) {
    const { x, y, z } = obj.position, { at, time } = this, wide = .1 + tall * .25;
    for (let k = 0; k < DRIPS; k++) {
      // It swells, lets go, falls and lies there a moment.
      const age = time * .75 + k / DRIPS + nth * .23, beat = age % 1, turn = (k / DRIPS + Math.floor(age) * .27) * TURN, fall = Math.min(1, Math.max(0, beat - .35) / .35);
      const size = Math.min(.055, .03 + tall * .03), from = tall * .8;
      at.set(x + Math.sin(turn) * wide, y + from * (1 - fall * fall) + .06, z + Math.cos(turn) * wide * .8 + .05);
      if (fall < 1) this.put(this.drip, facing, size * Math.min(1, beat * 4), this.goo[k % 3]);
      else this.put(this.drop, facing, size * (2.1 - (beat - .7) * 4), this.goo[k % 3]);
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
  throwGoo({ x, z, radius, age, lean }, facing) {
    const { at } = this, open = 1 - (1 - Math.min(1, age * 2.6)) ** 3;
    if (age < .38) at.set(x, .13, z), this.put(this.ring, this.turn.identity(), radius * (.25 + .75 * open), this.shock);
    // It jumps open, and the white heart goes first.
    this.bangs.forEach(([size, color, lasts], i) => {
      const left = 1 - age / (.55 * lasts);
      if (left <= 0) return;
      at.set(x, .6 + i * .03, z);
      this.put(this.star, this.turn.setFromAxisAngle(this.up, lean + i * .3 + age * .5).premultiply(facing), radius * size * Math.min(1, .45 + age * 7) * Math.min(1, left * 2.2) ** .7, color);
    });
    for (let k = 0; k < BLOBS; k++) {
      const turn = lean + k * 2.4, far = radius * (.55 + k * 5 % BLOBS / BLOBS * .7), out = far * (1 - (1 - age) ** 2);
      at.set(x + Math.sin(turn) * out, .12 + (.7 + k % 4 * .3) * 4 * age * (1 - age) + .3 * (1 - age), z + Math.cos(turn) * out);
      this.put(this.drop, facing, (.12 - .02 * (k % 3)) * (1 - age * .6), k % 3 ? this.goo[k % 3] : this.fire[1]);
    }
  }
}
