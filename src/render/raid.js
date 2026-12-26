// What becomes of a creature that gets through: it runs into the village, strikes
// twice at the hut whose turn it is and is gone. Only for show. How far the
// village has fallen follows from the lives, and comes down with the blows.
import { Quaternion, Vector3 } from "../vendor/three/three.module.js";
import { START_LIVES } from "../rules/config.js";
import { stepOut } from "./arena.js";

const BLOWS = [.27, .68], GONE = .86, OVER = 1.08;
const across = new Vector3(1, 0, 0), up = new Vector3(0, 1, 0), turn = new Quaternion(), spot = new Vector3();
const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
// From 0 at rest to -1 drawn back and to 1 at the moment of the blow.
function swing(time) {
  for (const blow of BLOWS) {
    if (time < blow - .09) return -smooth((time - blow + .27) / .15);
    if (time < blow) return -1 + 2 * (1 - (blow - time) / .09) ** 2;
    if (time < blow + .13) return 1 - smooth((time - blow - .03) / .1);
  }
  return 0;
}

export class Raid {
  constructor(arena) {
    this.arena = arena;
    this.reset();
  }
  // Another arena or another match: what it has suffered stands there at once.
  reset() {
    this.owed = 0;
    this.fresh = true;
    this.idle = 0;
  }
  get village() { return this.arena.world.village; }
  setLives(lives) {
    this.owed = Math.max(0, Math.min(START_LIVES, START_LIVES - lives));
  }
  raiders() {
    let n = 0;
    for (const { raid } of this.arena.creeps.values()) if (raid && !raid.paid) n++;
    return n;
  }
  // Lives that no blow has paid for are paid all the same.
  frame(dt) {
    const { village } = this;
    if (!village) return;
    this.idle = this.raiders() || this.owed === village.toll ? 0 : this.idle + dt;
    if (this.fresh || this.owed < village.toll || this.idle > 1.2) village.setToll(this.owed);
    this.fresh = false;
  }
  start(visual) {
    const plot = this.village.target(this.raiders()), { position } = visual.obj, side = Math.sign(plot.from[0]);
    const aside = Math.random() - .5, back = Math.max(0, visual.height - 1) * .3;
    // In by the gate first, along the kerb past the near huts, then up to the wall;
    // the big ones keep their distance.
    const stand = [plot.from[0] - side * back, plot.from[1] + aside * .3 - (side ? 0 : back)];
    if (!side) stand[0] += aside * 1.1;
    visual.raid = {
      plot, stand, age: 0, struck: 0, paid: false, size: visual.obj.scale.x,
      way: [[Math.max(-.85, Math.min(.85, position.x + side * .3)), 8.05], ...Math.abs(plot.from[0]) > 3 ? [[side * 2.9, 8.2]] : [], stand],
      joints: ["chest", "head", "armR", "foreR", "armL"].map(name => ({ name, bone: visual.obj.getObjectByName(name) })).filter(({ bone }) => bone).map(({ name, bone }) => ({ name, bone, rest: bone.quaternion.clone(), left: null }))
    };
    visual.raid.hand = Math.sign(visual.raid.joints.find(joint => joint.name === "armR")?.bone.position.x || 0);
  }
  // One creature's step, after its walk has moved its limbs.
  step(visual, dt) {
    const { obj } = visual, { position, rotation } = obj;
    if (!visual.raid) this.start(visual);
    const { raid } = visual, pace = Math.max(3.2, visual.speedHint * 2.2);
    let reach = pace * dt;
    while (raid.way.length && reach > 0) {
      const [x, z] = raid.way[0], dx = x - position.x, dz = z - position.z, far = Math.hypot(dx, dz);
      if (far > .01) raid.face = Math.atan2(dx, dz);
      if (far > reach) { position.x += dx / far * reach; position.z += dz / far * reach; reach = 0; }
      else { position.x = x; position.z = z; reach -= far; raid.way.shift(); }
    }
    const hurry = Math.min(2.2, pace / 1.4 / visual.speedHint);
    if (visual.run) stepOut(visual, visual.fullPace * hurry * dt, dt);
    else if (visual.walk) visual.walk.timeScale = visual.walkRate * hurry;
    if (!raid.way.length) {
      for (const action of [visual.walk, visual.run]) if (action) action.timeScale = 0;
      raid.face = Math.atan2(raid.plot.x - raid.stand[0], raid.plot.z - raid.stand[1]);
      raid.age += reach / pace;
    }
    const off = raid.face - rotation.y;
    rotation.y += Math.atan2(Math.sin(off), Math.cos(off)) * Math.min(1, dt * 16);
    position.y = Math.min(.07, this.arena.world.groundHeight(position.x, position.z) + .08);
    if (!raid.way.length) this.strike(visual, raid);
    visual.exitFinished = raid.age >= OVER;
  }
  strike(visual, raid) {
    const { obj } = visual, at = swing(raid.age);
    // Its feet stay where they are: the blow is in the arms, with a little of the chest
    // behind it. The big ones bring both down from over the head. The others' hats would
    // hide that from above, so they swing one round from the side, the head held still.
    const big = visual.height > 1.3, raised = -1.15 + at * (at < 0 ? big ? 1.35 : .6 : big ? .5 : .25), bent = .1 + at * (at < 0 ? .16 : .24);
    const share = { chest: bent, head: 0, armR: raised, foreR: raised * .25, armL: raised * (big ? 1 : .2) };
    const round = big ? 0 : -at * raid.hand, turned = { chest: round * .4, head: round * -.4, armR: round * (at < 0 ? .9 : .35) };
    const held = smooth(raid.age / .1) * smooth((GONE + .1 - raid.age) / .15);
    for (const joint of raid.joints) {
      const { bone, rest } = joint;
      // The walk does not write a limb it leaves still, so take the last swing off first.
      if (joint.left && bone.quaternion.equals(joint.left)) bone.quaternion.copy(rest);
      else rest.copy(bone.quaternion);
      bone.quaternion.premultiply(turn.setFromAxisAngle(across, share[joint.name] * held));
      if (turned[joint.name]) bone.quaternion.premultiply(turn.setFromAxisAngle(up, turned[joint.name] * held));
      joint.left = (joint.left || new Quaternion()).copy(bone.quaternion);
    }
    while (raid.struck < BLOWS.length && raid.age >= BLOWS[raid.struck]) {
      raid.struck++;
      const near = .55 / Math.max(.55, Math.hypot(raid.plot.x - obj.position.x, raid.plot.z - obj.position.z));
      spot.set(obj.position.x + (raid.plot.x - obj.position.x) * near, .15, obj.position.z + (raid.plot.z - obj.position.z) * near);
      this.arena.puff(spot, raid.struck === 1 ? 0x9a6a3c : 0xffa040, visual.height > 1.3 ? 7 : 4);
      if (raid.struck === BLOWS.length) {
        const { village } = this, due = this.owed - village.toll;
        if (due > 0) village.setToll(village.toll + Math.ceil(due / this.raiders()));
        raid.paid = true;
      }
    }
    if (raid.age > GONE) {
      if (!raid.dust) { raid.dust = true; this.arena.puff(obj.position, 0xb5a284, visual.height > 1.3 ? 8 : 5); }
      obj.scale.setScalar(raid.size * Math.max(.01, 1 - (raid.age - GONE) / (OVER - GONE)));
    }
  }
  // Before its model is put away for the next one.
  end(visual) {
    if (!visual.raid) return;
    for (const { bone, rest, left } of visual.raid.joints) if (left) bone.quaternion.copy(rest);
    visual.raid = null;
  }
}
