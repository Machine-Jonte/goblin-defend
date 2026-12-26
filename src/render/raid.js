// What becomes of a creature that gets through: it runs into the village, sets
// about the hut whose turn it is and is gone. Only for show. How far the
// village has fallen follows from the lives, and comes down with the blows.
import { Quaternion, Vector3 } from "../vendor/three/three.module.js";
import { START_LIVES } from "../rules/config.js";
import { stepOut } from "./arena.js";

// Each has its own way with a hut. A thrower stands off in the street, holds the thing
// up alight, throws it once and is gone when it has burst; the troll beats the hut
// with its club. `blows`: when the arm comes down, `lead`: how long before it is drawn back.
const THROW = { blows: [.62], lead: .52, flight: .44, gone: 1.14, over: 1.36 };
const CLUB = { blows: [.46, 1.08], lead: .36, flight: 0, gone: 1.34, over: 1.58 };
const THROWN = { goblin: ["bomb", "torch"], orc: ["torch", "pot"], shaman: ["spell"] };
const SNAP = .11;
// The staff's head, in the shaman's hand.
const CURL = new Vector3(.03, .82, -.09);
const across = new Vector3(1, 0, 0), up = new Vector3(0, 1, 0), turn = new Quaternion(), spot = new Vector3();
const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
// From 0 at rest to -1 drawn back and to 1 at the moment of the blow.
function swing(time, { blows, lead }) {
  for (const blow of blows) {
    if (time < blow - SNAP) return -smooth((time - blow + lead) / .24);
    if (time < blow) return -1 + 2 * (1 - (blow - time) / SNAP) ** 2;
    if (time < blow + .26) return 1 - smooth((time - blow - .12) / .14);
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
    this.village?.missiles?.clear();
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
    village.missiles?.frame(dt);
  }
  start(visual) {
    const plot = this.village.target(this.raiders()), { position } = visual.obj, side = Math.sign(plot.from[0]);
    const aside = Math.random() - .5, back = Math.max(0, visual.height - 1) * .3;
    const thrown = THROWN[visual.key] || (visual.height > 1.3 ? null : THROWN.goblin), way = thrown ? THROW : CLUB;
    // In by the gate first and along the kerb past the near huts. Throwers stay in the
    // street beside theirs. The troll goes to the end of the ridge, where its right hand
    // brings the club down on the side of the roof that shows from above.
    const facing = side || 1, wide = plot.kind === "hall" ? 1.3 : 1;
    const stand = thrown ? [plot.x - (side || Math.sign(aside)) * (1.45 + aside * .4), 8.3 + aside * .2] : [plot.x - facing * (wide + back), plot.z + (facing < 0 ? .5 : 0)];
    visual.raid = {
      plot, aim: thrown ? null : facing * Math.PI / 2, stand, age: 0, struck: 0, thrown: thrown && thrown[Math.floor(Math.random() * thrown.length)], manner: way, paid: false, size: visual.obj.scale.x,
      way: [[Math.max(-.85, Math.min(.85, position.x + side * .3)), 8.05], ...Math.abs(plot.from[0]) > 3 ? [[side * 2.9, 8.2]] : [], stand],
      joints: ["chest", "head", "armR", "foreR", "armL", "foreL", ...thrown ? [] : ["handR"]].map(name => ({ name, bone: visual.obj.getObjectByName(name) })).filter(({ bone }) => bone).map(({ name, bone }) => ({ name, bone, rest: bone.quaternion.clone(), left: null }))
    };
    const { raid } = visual, arm = raid.joints.find(joint => joint.name === (thrown ? "armL" : "armR"));
    raid.hand = Math.sign(arm?.bone.position.x || 0);
    raid.grip = thrown && (visual.obj.getObjectByName(raid.thrown === "spell" ? "staff" : "handL") || arm?.bone);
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
      raid.face = raid.aim ?? Math.atan2(raid.plot.x - raid.stand[0], raid.plot.z - raid.stand[1]);
      raid.age += reach / pace;
    }
    const off = raid.face - rotation.y;
    rotation.y += Math.atan2(Math.sin(off), Math.cos(off)) * Math.min(1, dt * 16);
    position.y = Math.min(.07, this.arena.world.groundHeight(position.x, position.z) + .08);
    if (!raid.way.length) this.strike(visual, raid);
    visual.exitFinished = raid.age >= raid.manner.over;
  }
  strike(visual, raid) {
    const { obj } = visual, { manner, thrown } = raid, at = swing(raid.age, manner), back = Math.max(0, -at), down = Math.max(0, at);
    // Its feet stay where they are: the blow is in the arms, with a little of the chest
    // behind it. The club comes down in both hands from over the head. The others' hats
    // would hide that from above, so they throw round from the side, the head held still.
    const raised = -1.15 - back * (thrown ? .5 : 1.35) + down * (thrown ? .25 : -.8), bent = .1 - back * .16 + down * .24, round = thrown ? -at * raid.hand : 0;
    const share = thrown ? { chest: bent, armL: raised, foreL: raised * .2, armR: raised * .12 } : { chest: bent, armR: raised, foreR: raised * .25, armL: raised, handR: down * 2.05 };
    const turned = { chest: round * .4, head: round * -.4, armL: round * (at < 0 ? .9 : .35), armR: thrown ? 0 : down * raid.hand * -.3 };
    // The troll goes about on its knuckles; to reach over a roof it rears up.
    if (!thrown) obj.position.y += .8 * smooth(raid.age / .3) * smooth((manner.gone + .1 - raid.age) / .15);
    const held = smooth(raid.age / .12) * smooth((manner.gone + .1 - raid.age) / .15);
    for (const joint of raid.joints) {
      const { bone, rest } = joint;
      // The walk does not write a limb it leaves still, so take the last swing off first.
      if (joint.left && bone.quaternion.equals(joint.left)) bone.quaternion.copy(rest);
      else rest.copy(bone.quaternion);
      bone.quaternion.premultiply(turn.setFromAxisAngle(across, (share[joint.name] || 0) * held));
      if (turned[joint.name]) bone.quaternion.premultiply(turn.setFromAxisAngle(up, turned[joint.name] * held));
      joint.left = (joint.left || new Quaternion()).copy(bone.quaternion);
    }
    const { village } = this, { missiles } = village;
    if (thrown && missiles && !raid.struck) this.present(visual, raid, missiles);
    while (raid.struck < manner.blows.length && raid.age >= manner.blows[raid.struck]) {
      const late = raid.age - manner.blows[raid.struck++];
      if (!missiles) continue;
      village.roof(raid.plot, spot);
      if (thrown) missiles.throw(raid.missile, spot, manner.flight, .55, late);
      else {
        // Where the club comes down, on the near side of the roof.
        spot.x += (obj.position.x - spot.x) * .2;
        spot.z += (obj.position.z - spot.z) * .2;
        missiles.hit("club", spot, 1.15);
      }
    }
    if (!raid.paid && raid.age >= manner.blows.at(-1) + manner.flight) {
      const due = this.owed - village.toll;
      if (due > 0) village.setToll(village.toll + Math.ceil(due / this.raiders()));
      raid.paid = true;
    }
    if (raid.age > manner.gone) {
      if (!raid.dust) { raid.dust = true; this.arena.puff(obj.position, 0xb5a284, visual.height > 1.3 ? 8 : 5); }
      obj.scale.setScalar(raid.size * Math.max(.01, 1 - (raid.age - manner.gone) / (manner.over - manner.gone)));
    }
  }
  // The bomb or whatever it is, alight in the hand until it flies.
  present(visual, raid, missiles) {
    const missile = raid.missile ||= missiles.hold(raid.thrown, visual.height > 1.05 ? 1.2 : 1);
    raid.grip.updateWorldMatrix(true, false);
    if (raid.thrown === "spell" && raid.grip.name === "staff") missile.from.copy(CURL);
    else missile.from.set(0, 0, 0);
    missile.from.applyMatrix4(raid.grip.matrixWorld);
    // Held out from under the hat, or nobody would see it from above.
    const { position } = visual.obj, x = missile.from.x - position.x, z = missile.from.z - position.z, out = Math.max(1, (visual.height > 1.05 ? 0 : visual.height * .5) / Math.max(.05, Math.hypot(x, z)));
    missile.from.set(position.x + x * out, Math.max(missile.from.y + .12, visual.height > 1.05 ? 0 : visual.height * .9), position.z + z * out);
    missile.held = smooth(raid.age / .2);
  }
  // Before its model is put away for the next one.
  end(visual) {
    if (!visual.raid) return;
    for (const { bone, rest, left } of visual.raid.joints) if (left) bone.quaternion.copy(rest);
    if (visual.raid.missile?.age < 0) visual.raid.missile.busy = false;
    visual.raid = null;
  }
}
