// Draws one Field: towers, creatures, projectiles, health bars and effects,
// interpolated between the host's snapshots.
import { OctahedronGeometry, MeshStandardMaterial, Group, Matrix4, Vector3, Color,  InstancedMesh, MeshBasicMaterial, Mesh, PlaneGeometry, RingGeometry, CircleGeometry, Quaternion, AnimationMixer, LoopOnce, IcosahedronGeometry, Box3, BufferGeometry, Float32BufferAttribute, DataTexture, RGBAFormat, LinearFilter } from "../vendor/three/three.module.js";
import { mergeGeometries } from "../vendor/three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "../vendor/three/addons/geometries/RoundedBoxGeometry.js";
import { TOWERS, UNITS } from "../rules/config.js";
import { TRAP, footprint } from "../rules/towers.js";
import { DUTY, STATUS } from "../rules/field.js";
import { FLIGHT } from "../rules/throws.js";
import { SPELLS, SPELL_RANGE } from "../rules/training.js";
import { spec, clips as modelClips, prop } from "../models/models.js";
import { colX, rowZ, colEdge, rowEdge } from "../rules/grid.js";
import { routeArrows, layRoute } from "./route-arrows.js";
import { ThrowMark } from "./throw-mark.js";
import { SpellMarks } from "./spell-marks.js";
import { BuffEffects } from "./buffs.js";
import { Afflictions, coatOf } from "./afflictions.js";
import { Raid } from "./raid.js";
import { towerModel, towerAimPivot, towerClips, unitLook, creatureModel, dressUnit, lookScale } from "./looks.js";
const TOWER_BASE_GEOMETRY = new RoundedBoxGeometry(0.9, 0.16, 0.9, 2, 0.06);
const SHOT_GEOMETRY = new OctahedronGeometry(0.07);
const SHOT_MATERIAL = new MeshStandardMaterial({
  color: 16762941,
  emissive: 7030016,
  roughness: 0.4,
  metalness: 0.4
});
// One shared soft footprint; animated limbs never project long unit shadows.
const UP = new Vector3(0, 1, 0);
const footprintPixels = new Uint8Array(32 * 32 * 4);
for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
  const fade = Math.max(0, 1 - Math.hypot((x - 15.5) / 15, (y - 15.5) / 15));
  const offset = (y * 32 + x) * 4;
  footprintPixels[offset] = footprintPixels[offset + 1] = footprintPixels[offset + 2] = 255;
  footprintPixels[offset + 3] = Math.round(255 * fade * fade * (3 - 2 * fade));
}
const FOOTPRINT_TEXTURE = new DataTexture(footprintPixels, 32, 32, RGBAFormat);
FOOTPRINT_TEXTURE.magFilter = FOOTPRINT_TEXTURE.minFilter = LinearFilter;
FOOTPRINT_TEXTURE.needsUpdate = true;
// Dots over a creature, for what cannot be seen on the creature itself.
const STATUS_LOOKS = [[STATUS.held, 0xd3dbe4], [STATUS.stun, 0xffe06b], [STATUS.curse, 0xc58bff]];
// How high a thrown goblin goes, in tiles, over the hand that throws it.
const THROW_HEIGHT = 1.6;
export const ArenaView = class {
  constructor(e) {
    this.world = e, this.raid = new Raid(this), this.root = new Group(), e.scene.add(this.root), this.towers = new Map(), this.creeps = new Map(), this.pool = new Map(), this.shots = new Map(), this.color = 3900150, this.plinthMat = new MeshStandardMaterial({
      color: 9211801,
      roughness: 0.9
    });
    e.actorView = this;
    this.towerVersion = 0;
    this.visualVersion = 0;
    this.frameMatrix = new Matrix4();
    this.framePosition = new Vector3();
    this.frameScale = new Vector3();
    this.frameColor = new Color();
    this.frameOffset = new Vector3();
    this.root.name = "arena-actors";
    this.route = routeArrows(), this.root.add(this.route), this.throwMark = new ThrowMark(this.root), this.spellMarks = new SpellMarks(this.root), this.routeCells = [], this.ghost = new Group(), this.ghostTile = new Mesh(new PlaneGeometry(0.96, 0.96).rotateX(-Math.PI / 2), new MeshBasicMaterial({
      color: 4521830,
      transparent: true,
      opacity: 0.45,
      depthWrite: false
    })), this.ghostTile.position.y = 0.09, this.ring = new Mesh(new RingGeometry(0.96, 1, 64).rotateX(-Math.PI / 2), new MeshBasicMaterial({
      color: 16777215,
      transparent: true,
      opacity: 0.8,
      depthWrite: false
    })), this.ring.position.y = 0.1, this.disc = new Mesh(new CircleGeometry(1, 64).rotateX(-Math.PI / 2), new MeshBasicMaterial({
      color: 16777215,
      transparent: true,
      opacity: 0.12,
      depthWrite: false
    })), this.disc.position.y = 0.095, this.ghost.add(this.ghostTile, this.ring, this.disc), this.ghost.visible = false, this.root.add(this.ghost), this.ghostModel = null;
    let n = new PlaneGeometry(1, 1);
    this.barBg = new InstancedMesh(n, new MeshBasicMaterial({
      color: 1710618,
      depthTest: false,
      transparent: true,
      opacity: 0.8
    }), 200), this.barFg = new InstancedMesh(n, new MeshBasicMaterial({
      color: 16777215,
      depthTest: false,
      transparent: true
    }), 200), this.barBg.count = this.barFg.count = 0, this.barBg.renderOrder = 10, this.barFg.renderOrder = 11;
    for (let i = 0; i < 200; i++) this.barFg.setColorAt(i, new Color(6217822));
    this.barBg.frustumCulled = false, this.barFg.frustumCulled = false, this.root.add(this.barBg, this.barFg), this.fx = [];
    // One dot over a creature for each thing towers have done to it.
    this.statusDots = new InstancedMesh(new CircleGeometry(.075, 12), new MeshBasicMaterial({color: 16777215, depthTest: false, transparent: true}), 400);
    this.statusDots.count = 0;
    this.statusDots.renderOrder = 12;
    this.statusDots.frustumCulled = false;
    this.statusDots.setColorAt(0, new Color(16777215));
    this.root.add(this.statusDots);
    this.contactShadows = new InstancedMesh(new PlaneGeometry(.9, .65).rotateX(-Math.PI / 2), new MeshBasicMaterial({
      color: 0x152211,
      map: FOOTPRINT_TEXTURE,
      transparent: true,
      opacity: .32,
      depthWrite: false,
      clippingPlanes: e.creaturePortalPlanes
    }), 200);
    this.contactShadows.count = 0;
    this.contactShadows.frustumCulled = false;
    this.contactRotation = new Quaternion();
    this.coats = new WeakMap();
    this.fallenRotation = new Quaternion();
    // Towers and rocks darken the ground around their feet; without it they
    // seem to float. One draw, rewritten only when the board changes.
    this.groundShade = new InstancedMesh(new PlaneGeometry(1.7, 1.7).rotateX(-Math.PI / 2), new MeshBasicMaterial({
      color: 0x3a2410,
      map: FOOTPRINT_TEXTURE,
      transparent: true,
      opacity: .5,
      depthWrite: false
    }), 165);
    this.groundShade.name = "ground-shade";
    this.groundShade.count = 0;
    this.groundShade.frustumCulled = false;
    this.root.add(this.groundShade);
    this.root.add(this.contactShadows);
    this.buffs = new BuffEffects(this.root);
    this.afflictions = new Afflictions(this.root, this.world.quality);
  }
  setColor(e) {
    this.color = e, this.plinthMat.color.set(e).lerp(new Color(10132134), 0.45);
  }
  syncTowers(e) {
    this.towerVersion++;
    this.visualVersion++;
    this.world.shadowDirty = this.world.portalMaterialsDirty = true;
    let t = new Set();
    for (let n of e) {
      let i = n.c + "," + n.r;
      t.add(i);
      let s = this.towers.get(i);
      s && (s.type !== n.type || TOWERS[n.type].grows && s.lvl !== n.lvl || (s.state === TRAP.used) !== (n.state === TRAP.used)) && (s.type === n.type && this.puff(s.obj.position, 16766814, 14), this.root.remove(s.obj), s = null), s || (s = this.makeTower(n), this.towers.set(i, s), s.pop = 0), s.lvl !== n.lvl && this.setLevel(s, n.lvl);
    }
    for (let [n, i] of this.towers) t.has(n) || (this.root.remove(i.obj), this.towers.delete(n), this.puff(i.obj.position, 14272416, 10));
    this.shadeGround();
  }
  shadeGround() {
    const matrix = new Matrix4();
    let count = 0;
    for (const tower of this.towers.values()) if (count < 165)
      for (const cell of footprint(tower.type, tower.c, tower.r))
      this.groundShade.setMatrixAt(count++, matrix.makeTranslation(colX(cell % 11), .105, rowZ(Math.floor(cell / 11))));
    for (const cell of this.obstacleCells || []) if (count < 165)
      this.groundShade.setMatrixAt(count++, matrix.makeTranslation(colX(cell % 11), .105, rowZ(Math.floor(cell / 11))));
    this.groundShade.count = count;
    this.groundShade.instanceMatrix.needsUpdate = true;
  }
  makeTower(e) {
    let t = new Group();
    t.name = "tower";
    const {size = 1, trap} = TOWERS[e.type], middle = (size - 1) / 2, flat = trap || e.type === "barricade";
    t.position.set(colX(e.c) + middle, 0.07, rowZ(e.r) + middle);
    let n = new Mesh(TOWER_BASE_GEOMETRY, this.plinthMat);
    size > 1 && n.scale.set(2.1, 1, 2.1), n.position.y = 0.08, n.castShadow = true, n.receiveShadow = true, flat || t.add(n);
    let i = towerModel(e.type, e.lvl, e.state);
    i.position.y = flat ? 0 : 0.16, t.add(i);
    let s = new Group();
    t.add(s), this.root.add(t);
    let a = {
        obj: t,
        model: i,
        pips: s,
        type: e.type,
        lvl: -1,
        state: e.state,
        kick: 0,
        mixer: null,
        fire: null,
        c: e.c,
        r: e.r,
        pulse: 0,
        aimObj: towerAimPivot(e.type, i),
        yaw: 0,
        aim: 0,
        lock: null,
        seek: 0,
        snap: 0
      },
      o = towerClips(e.type);
    if (["drum", "totem", "mine"].includes(e.type)) this.towerEffect(e);
    a.mixer = new AnimationMixer(i), a.fire = a.mixer.clipAction(o.fire), a.fire.setLoop(LoopOnce, 1), a.fire.clampWhenFinished = false;
    if (o.idle) {
      const idle = a.mixer.clipAction(o.idle);
      idle.time = Math.random() * o.idle.duration;
      idle.play();
    }
    return this.setLevel(a, e.lvl), a;
  }
  setLevel(e, t) {
    e.lvl >= 0 && t > e.lvl && this.puff(e.obj.position, 16766814, 14), e.lvl = t, e.pips.clear();
    if (TOWERS[e.type].grows) return;
    e.model.scale.setScalar(1 + t * 0.09);
    for (let n = 0; n < t; n++) {
      let i = new Mesh(SHOT_GEOMETRY, SHOT_MATERIAL);
      i.position.set(-0.32 + n * 0.16, 0.2, 0.4), e.pips.add(i);
    }
  }
  fired(e, t, aim) {
    let n = this.towers.get(e + "," + t);
    n && (n.kick = 1, n.fire && (n.fire.reset(), n.fire.play()), n.aimObj && this.aimAt(n, aim));
  }
  aimAt(tower, aim) {
    tower.snap = 0.18;
    if (aim === undefined) {
      tower.seek = 0;
      return;
    }
    tower.aim = aim;
    let best = 0.35,
      x = tower.obj.position.x,
      z = tower.obj.position.z;
    for (const [id, creep] of this.creeps) {
      if (creep.dying) continue;
      const off = Math.abs(angleDelta(aim, Math.atan2(creep.obj.position.x - x, creep.obj.position.z - z)));
      if (off < best) best = off, tower.lock = id;
    }
  }
  turnTower(tower, dt) {
    if ((tower.seek -= dt) <= 0) {
      tower.seek = 0.15;
      const stats = TOWERS[tower.type].lv[Math.max(0, tower.lvl)],
        x = tower.obj.position.x,
        z = tower.obj.position.z;
      let best = Infinity,
        pick = null,
        near = Infinity,
        next = null;
      for (const [id, creep] of this.creeps) {
        if (creep.dying) continue;
        const d = Math.hypot(creep.obj.position.x - x, creep.obj.position.z - z),
          score = creep.left ?? d;
        if (d <= stats.range && creep.obj.position.z >= -7.7) {
          if (score < best) best = score, pick = id;
        } else if (d <= stats.range + 1.5 && score < near) near = score, next = id;
      }
      if (pick === null) pick = next;
      if (pick !== null || !this.creeps.has(tower.lock)) tower.lock = pick;
    }
    const lock = tower.lock !== null && this.creeps.get(tower.lock);
    if (lock && !lock.dying) tower.aim = Math.atan2(lock.obj.position.x - tower.obj.position.x, lock.obj.position.z - tower.obj.position.z);
    const diff = angleDelta(tower.yaw, tower.aim);
    if (Math.abs(diff) < 1e-3 && tower.snap <= 0) return;
    const max = (tower.snap > 0 ? 16 : 4.5) * dt;
    tower.snap -= dt;
    tower.yaw += Math.max(-max, Math.min(max, diff * Math.min(1, dt * (tower.snap > 0 ? 30 : 8))));
    tower.aimObj.rotation.y = tower.yaw;
  }
  syncCreeps(e, t) {
    let seen = new Set();
    for (let creep of e) {
      seen.add(creep.id);
      let visual = this.creeps.get(creep.id);
      if (!visual) {
        visual = this.spawnCreep(creep);
        this.creeps.set(creep.id, visual);
      }
      visual.missing = false;
      let x = colEdge(creep.x),
        z = rowEdge(creep.y),
        dx = x - visual.obj.position.x,
        dz = z - visual.obj.position.z;
      if (dx * dx + dz * dz > 1e-6 && !creep.dying && !visual.flown) visual.face = Math.atan2(dx, dz);
      // Its feet sink into mud.
      visual.mired += ((creep.status & DUTY.wading ? .08 : 0) - visual.mired) * Math.min(1, t * 10);
      visual.obj.position.set(x, 0.07 - visual.mired, z);
      if (!visual.enteredPortal && z >= this.world.entrancePortal.position.z + .315) {
        visual.enteredPortal = true;
        this.leaveCave(visual);
      }
      if (creep.status & DUTY.flying) this.fly(visual, t);
      else if (visual.flown) visual.flown = 0, visual.obj.rotation.x = 0;
      visual.obj.rotation.y += angleDelta(visual.obj.rotation.y, visual.face) * Math.min(1, t * 12);
      visual.hp = creep.hp;
      visual.status = creep.status;
      visual.left = creep.left;
      if (creep.dying && !visual.dying) this.kill(visual);
      if (!visual.dying) this.coat(visual, coatOf(creep.status));
      if (visual.run && !visual.dying) stepOut(visual, Math.hypot(dx, dz), t);
      else if (visual.walk) visual.walk.timeScale = visual.walkRate;
      if (visual.toss && !visual.dying) this.poise(visual, creep.status & DUTY.standing, t);
    }
    for (let [id, visual] of this.creeps) if (!seen.has(id)) {
      if (visual.dying) visual.missing = true;else if (visual.obj.position.z >= this.world.exitZ - 0.5) {
        visual.exiting = true;
        this.coat(visual, 0);
      } else {
        this.release(visual);
        this.creeps.delete(id);
      }
    }
  }
  // A thrown goblin: head over heels in a high arc.
  fly(visual, dt) {
    const { obj, height } = visual, u = visual.flown = Math.min(1, (visual.flown || 0) + dt / FLIGHT), spin = u * u * (3 - 2 * u) * Math.PI * 2, half = height / 2;
    obj.rotation.order = "YXZ", obj.rotation.x = spin;
    // It turns round its middle, not round its feet.
    obj.position.y += (1 - u) * 1.1 + 4 * u * (1 - u) * THROW_HEIGHT + half * (1 - Math.cos(spin));
    obj.position.x -= Math.sin(visual.face) * Math.sin(spin) * half, obj.position.z -= Math.cos(visual.face) * Math.sin(spin) * half;
  }
  // A troll at its spot rears up and stays so between its throws.
  poise(visual, stands, dt) {
    visual.poised += ((stands || visual.toss.time && !visual.toss.paused ? 1 : 0) - visual.poised) * (1 - Math.exp(-dt / .12));
    if (visual.poised < .01 && !stands) visual.poised = 0;
    for (const action of [visual.walk, visual.run]) action.weight *= 1 - visual.poised;
    visual.toss.weight = visual.poised;
  }
  // The troll at this place throws one, and turns to where it goes.
  hurl({ x, y, to }) {
    for (const visual of this.creeps.values()) {
      const dx = colX(to[0]) - visual.obj.position.x, dz = rowZ(to[1]) - visual.obj.position.z;
      if (visual.toss && !visual.dying && Math.hypot(visual.obj.position.x - colEdge(x), visual.obj.position.z - rowEdge(y)) < .6) visual.toss.reset().play(), visual.face = Math.atan2(dx, dz);
    }
  }
  spawnCreep(e) {
    this.visualVersion++;
    let look = unitLook(e.key),
      pool = this.pool.get(e.key),
      visual = pool && pool.pop();
    if (!visual) {
      let obj = creatureModel(e.key, e.look);
      let mixer = new AnimationMixer(obj),
        metadata = spec(look.model),
        clips = modelClips(look.model);
      let walkClip = clips.find(clip => clip.name === metadata.walk),
        deathClip = clips.find(clip => clip.name === metadata.die);
      let walk = walkClip ? mixer.clipAction(walkClip) : null,
        die = deathClip ? mixer.clipAction(deathClip) : null,
        runClip = clips.find(clip => clip.name === "Run"),
        tossClip = clips.find(clip => clip.name === "Throw");
      if (die) {
        die.setLoop(LoopOnce, 1);
        die.clampWhenFinished = true;
      }
      visual = {
        obj,
        mixer,
        walk,
        run: runClip && mixer.clipAction(runClip),
        toss: tossClip && Object.assign(mixer.clipAction(tossClip), { loop: LoopOnce, clampWhenFinished: true }),
        die,
        lies: deathClip?.lies,
        key: e.key,
        look: e.look || 0
      };
      mixer.addEventListener("finished", event => {
        if (visual.dying && event.action === visual.die) visual.deathFinished = true;
      });
      obj.traverse(mesh => {
        if (!mesh.isMesh) return;
        mesh.castShadow = false;
        mesh.frustumCulled = false;
        const portalMaterial = material => {
          let clipped = this.world.creaturePortalMaterials.get(material);
          if (!clipped) {
            clipped = material.clone();
            clipped.userData.portalLight = false;
            clipped.clippingPlanes = this.world.creaturePortalPlanes;
            clipped.clipShadows = true;
            this.world.creaturePortalMaterials.set(material, clipped);
          }
          return clipped;
        };
        mesh.material = Array.isArray(mesh.material) ? mesh.material.map(portalMaterial) : portalMaterial(mesh.material);
      });
      this.world.lightPortalMaterials(obj);
      visual.skins = [];
      obj.traverse(mesh => mesh.isMesh && mesh.material.userData?.unit && visual.skins.push({mesh, bare: mesh.material}));
    }
    this.coat(visual, 0);
    if (visual.look !== (e.look || 0)) dressUnit(visual.obj, e.key, visual.look = e.look || 0);
    const size = look.scale * lookScale(e.key, visual.look);
    visual.obj.scale.setScalar(size);
    visual.height = modelHeight(visual.obj, look.model) * size;
    visual.top = modelTop(visual.obj, look.model) * size;
    visual.dying = false;
    visual.exiting = false;
    visual.exitFinished = false;
    visual.enteredPortal = rowEdge(e.y) > this.world.entrancePortal.position.z + 1;
    visual.missing = false;
    visual.deathFinished = false;
    visual.deathAge = 0;
    visual.finalPoseAge = 0;
    visual.sunk = 0;
    visual.face = 0;
    visual.hp = 100;
    visual.status = visual.mired = 0;
    visual.obj.rotation.y = 0;
    visual.obj.visible = true;
    visual.speedHint = UNITS[e.key] ? UNITS[e.key].speed / 1.4 : 1;
    const stride = spec(look.model).stride;
    visual.walkRate = UNITS[e.key] && stride ? UNITS[e.key].speed / size / stride : 1;
    visual.obj.position.set(colEdge(e.x), 0.07, rowEdge(e.y));
    if (visual.die) visual.die.stop();
    if (visual.walk) {
      visual.walk.reset();
      visual.walk.time = Math.random() * 2;
      visual.walk.play();
    }
    if (visual.run) {
      visual.pace = visual.fullPace = UNITS[e.key] ? UNITS[e.key].speed : 1.4;
      visual.run.reset();
      visual.run.time = visual.walk.time / visual.walk.getClip().duration * visual.run.getClip().duration;
      visual.run.play();
      stepOut(visual, 0, 0);
    }
    visual.flown = visual.poised = visual.obj.rotation.x = 0;
    if (visual.toss) visual.toss.reset().play(), visual.toss.paused = true, visual.toss.weight = 0;
    this.root.add(visual.obj);
    return visual;
  }
  // The look of what a creature suffers: its material in that coat, one for all that share it.
  coat(visual, coat) {
    if ((visual.coat || 0) === coat) return;
    visual.coat = coat;
    for (const {mesh, bare} of visual.skins) {
      let coats = this.coats.get(bare);
      if (!coats) this.coats.set(bare, coats = [bare]);
      if (!coats[coat]) {
        const material = coats[coat] = bare.clone();
        Object.assign(material.userData, {portalLight: false, coat: [0, 1, 2, 3].map(i => coat >> i & 1)});
        material.clippingPlanes = bare.clippingPlanes;
      }
      mesh.material = coats[coat];
      this.world.lightPortalMaterials(mesh);
    }
  }
  // Fire on goo. The picture shakes a little: only the canvas moves, nothing is drawn for it.
  blast(x, y, radius) {
    this.afflictions.blast(colEdge(x), rowEdge(y), radius);
    const canvas = this.world.displayCanvas, now = performance.now();
    if (!canvas?.animate || this.world.portalMotion?.matches || now - (this.shookAt ?? -Infinity) < 2500) return;
    this.shookAt = now;
    canvas.animate([[0, 0], [3, -4], [-4, 2], [3, 2], [-1, -1], [0, 0]].map(([x, y], i) =>
      ({transform: `translate(${x}px,${y}px) scale(${i % 5 ? 1.012 : 1})`})), {duration: 280, easing: "ease-out"});
  }
  kill(e) {
    e.dying = true;
    e.deathFinished = false;
    e.deathAge = 0;
    e.finalPoseAge = 0;
    // No two fall quite the same way.
    e.face += Math.random() * .8 - .4;
    if (e.walk) e.walk.fadeOut(0.15);
    if (e.run) e.run.fadeOut(0.15);
    if (e.toss) e.toss.fadeOut(0.15);
    if (e.die) {
      e.die.reset();
      e.die.fadeIn(0.1);
      e.die.play();
    }
    this.puff(e.obj.position, 16769162, 6);
  }
  // The middle of a falling body on the ground: `down` runs from 0 on its feet to 1 lying.
  fallenAt({ obj, lies }, down) {
    return this.framePosition.set(lies.x, 0, lies.z).multiplyScalar(obj.scale.x * down).applyAxisAngle(UP, obj.rotation.y).add(obj.position);
  }
  release(e) {
    this.raid.end(e);
    this.visualVersion++;
    this.root.remove(e.obj), e.walk && e.walk.stop(), e.run && e.run.stop(), e.toss && e.toss.stop(), e.die && e.die.stop();
    let t = this.pool.get(e.key);
    t || (t = [], this.pool.set(e.key, t)), t.length < 30 && t.push(e);
  }
  // Dust off the cave floor as one steps out.
  leaveCave(visual) {
    this.world.entrancePortal.userData.passageTime.value = performance.now() / 1000;
    if (!this.passagePool) {
      this.passagePool = Array.from({
        length: 24
      }, () => ({
        age: 1,
        from: new Vector3()
      }));
      this.passageCursor = 0;
      this.passageSparks = new InstancedMesh(new IcosahedronGeometry(.055, 4, 3), new MeshBasicMaterial({
        color: 0xa88a64
      }), 144);
      this.passageSparks.frustumCulled = false;
      this.passageSparks.count = 0;
      this.root.add(this.passageSparks);
      this.passageMatrix = new Matrix4();
      this.passageScale = new Vector3();
      this.passagePosition = new Vector3();
    }
    const effect = this.passagePool[this.passageCursor++ % 24];
    effect.age = 0;
    effect.height = Math.max(.7, visual.height);
    effect.from.copy(visual.obj.position);
  }
  framePassages(dt, camera) {
    if (!this.passagePool) return;
    let count = 0;
    const matrix = this.passageMatrix, scale = this.passageScale, position = this.passagePosition;
    for (const { from, height, age } of this.passagePool.filter(effect => (effect.age += dt) < .9)) {
      const fade = 1 - age / .9;
      // Kicked up at its feet, rolling out along the ground.
      for (let j = 0; j < 6; j++) {
        const angle = j * Math.PI / 3 + .4, out = height * .25 + (1 - fade * fade) * .55;
        position.set(from.x + Math.cos(angle) * out, from.y + .08 + age * (.15 + j % 3 * .12), from.z + Math.sin(angle) * out * .7);
        matrix.compose(position, camera.quaternion, scale.setScalar(Math.sin(Math.min(1, age * 5 + .25) * Math.PI / 2) * fade * (1.7 + j % 2 * .8) * (height > 1.6 ? 1.5 : 1)));
        this.passageSparks.setMatrixAt(count++, matrix);
      }
    }
    this.passageSparks.count = count;
    this.passageSparks.instanceMatrix.needsUpdate = true;
  }
  syncShots(e) {
    let t = new Set();
    for (let n of e) {
      if (n.done) continue;
      t.add(n.id);
      let i = this.shots.get(n.id);
      if (i && (i.userData.kind !== n.kind || i.userData.type !== n.type)) {
        this.retireShot(n.id, i, false);
        i = null;
      }
      if (!i) {
        i = this.makeShot(n);
        i.userData.type = n.type;
        this.root.add(i);
        this.shots.set(n.id, i);
      }
      if (i.userData.beam) {
        const dx = n.tx - n.sx,
          dz = n.ty - n.sy;
        i.position.set(colEdge((n.sx + n.tx) / 2), 0.95, rowEdge((n.sy + n.ty) / 2));
        i.rotation.y = -Math.atan2(dz, dx);
        i.scale.x = Math.max(0.01, Math.hypot(dx, dz));
        continue;
      }
      let s = colEdge(n.x),
        a = rowEdge(n.y),
        o = Math.hypot(n.tx - n.sx, n.ty - n.sy) || 1,
        c = Math.hypot(n.x - n.sx, n.y - n.sy),
        l = Math.min(1, c / o),
        h = n.type === "cannon" ? .8 - Math.min(1, c * 1.5) * .45 : n.kind === "rock" ? 1.2 + Math.sin(l * Math.PI) * 1.4 - l * 0.9 : 0.9 - l * 0.55;
      i.userData.last && i.lookAt(s, h, a), i.position.set(s, h, a), i.userData.last = true, n.kind === "rock" && (i.rotation.x += 0.2);
    }
    for (let [n, i] of this.shots) if (!t.has(n)) {
      this.retireShot(n, i);
    }
  }
  retireShot(id, shot, impact = true) {
    this.root.remove(shot), this.shots.delete(id);
    const kind = shot.userData.kind;
    if (impact) this.puff(shot.position, kind === "frost" ? 10217471 : kind === "rock" ? 11569754 : 16777215, shot.userData.type === "cannon" ? 5 : kind === "rock" || kind === "frost" ? 12 : 4);
    if (shot.userData.owned) {
      shot.geometry.dispose();
      shot.material.dispose();
    }
  }
  makeShot(shot) {
    const e = shot.kind;
    if (shot.type === "cannon") {
      const ball = new Mesh(new IcosahedronGeometry(.2, 1), new MeshStandardMaterial({color: 0x2f343b, roughness: .45, metalness: .5}));
      ball.userData.kind = e;
      ball.userData.owned = true;
      return ball;
    }
    if (shot.type === "prism") {
      const beam = new Mesh(new PlaneGeometry(1, .07).rotateX(-Math.PI / 2), new MeshBasicMaterial({
        color: TOWERS[shot.type].color,
        transparent: true,
        opacity: .85,
        side: 2
      }));
      beam.userData.kind = e;
      beam.userData.beam = true;
      beam.userData.owned = true;
      return beam;
    }
    if (["poison", "flame", "curse"].includes(shot.type)) {
      const orb = new Mesh(new IcosahedronGeometry(.13), new MeshStandardMaterial({
        color: TOWERS[shot.type].color,
        emissive: TOWERS[shot.type].color,
        emissiveIntensity: 1.2
      }));
      orb.userData.kind = e;
      orb.userData.owned = true;
      return orb;
    }
    let t;
    return e === "frost" ? t = new Mesh(new IcosahedronGeometry(0.12), new MeshStandardMaterial({
      color: 11463423,
      emissive: 3844351,
      emissiveIntensity: 1.5
    })) : e === "rock" ? (t = prop("weapon-ammo-boulder"), t.scale.setScalar(0.9)) : (t = prop("weapon-ammo-arrow"), t.scale.setScalar(e === "bolt" ? 1.1 : 0.8)), t.userData.kind = e, t.traverse(n => {
      n.isMesh && (n.castShadow = this.world.quality === "high" || this.world.quality === undefined);
    }), t;
  }
  setRoute(e) {
    this.routeCells = e;
    layRoute(this.route, e);
  }
  // Where the trolls of a wave would throw from and to, on the way shown, and what can be tapped.
  showThrow(aim) { this.throwMark.show(aim); }
  // The circles of the player looking at this rival's board.
  showMarks(marks) { this.spellMarks.show(marks); }
  setCheckpoints(cells) {
    if (this.checkpoints) this.root.remove(this.checkpoints);
    this.checkpoints = null;
    if (cells.length) {
      // One mesh for all of them, so a board's checkpoints are one draw.
      const marks = cells.map((cell, i) => prop("checkpoint-" + (i + 1)));
      this.checkpoints = new Mesh(mergeGeometries(marks.map((mark, i) => mark.geometry.clone().translate(colX(cells[i] % 11), .07, rowZ(Math.floor(cells[i] / 11))))), marks[0].material);
      this.checkpoints.name = "checkpoints";
      this.checkpoints.receiveShadow = true;
      this.root.add(this.checkpoints);
    }
    this.world.shadowDirty = this.world.staticDirty = true;
  }
  setObstacles(cells) {
    const signature = cells.join(",");
    if (this.obstacles?.parent === this.root && this.obstacleSignature === signature) return;
    this.obstacleSignature = signature;
    this.world.shadowDirty = this.world.staticDirty = true;
    if (this.obstacles) {
      this.obstacles.traverse(mesh => {
        if (mesh.isInstancedMesh) mesh.dispose();
      });
      this.root.remove(this.obstacles);
    }
    this.obstacles = new Group();
    this.obstacles.name = "shared-obstacles";
    for (let cell of cells) {
      let rock = prop("detail-rocks");
      rock.updateMatrixWorld(true);
      let box = new Box3().setFromObject(rock),
        size = box.getSize(new Vector3());
      rock.scale.setScalar(0.86 / Math.max(size.x, size.z));
      rock.updateMatrixWorld(true);
      box.setFromObject(rock);
      let center = box.getCenter(new Vector3());
      rock.position.set(colX(cell % 11) - center.x, 0.08 - box.min.y, rowZ(Math.floor(cell / 11)) - center.z);
      rock.traverse(mesh => {
        if (mesh.isMesh) mesh.castShadow = mesh.receiveShadow = true;
      });
      this.obstacles.add(rock);
    }
    this.root.add(this.obstacles);
    this.batchObstacles();
    this.obstacleCells = [...cells];
    this.shadeGround();
  }
  batchObstacles() {
    const root = this.obstacles,
      batches = new Map();
    root.updateWorldMatrix(true, true);
    const inverse = root.matrixWorld.clone().invert();
    root.traverse(mesh => {
      if (!mesh.isMesh) return;
      const key = mesh.geometry.uuid + ":" + (Array.isArray(mesh.material) ? mesh.material.map(material => material.uuid).join(",") : mesh.material.uuid);
      if (!batches.has(key)) batches.set(key, {
        geometry: mesh.geometry,
        material: mesh.material,
        matrices: []
      });
      batches.get(key).matrices.push(new Matrix4().multiplyMatrices(inverse, mesh.matrixWorld));
    });
    root.clear();
    for (const batch of batches.values()) {
      const instances = new InstancedMesh(batch.geometry, batch.material, batch.matrices.length);
      instances.castShadow = instances.receiveShadow = true;
      batch.matrices.forEach((matrix, i) => instances.setMatrixAt(i, matrix));
      instances.instanceMatrix.needsUpdate = true;
      root.add(instances);
    }
  }
  showGhost(e, t, n, i) {
    if (!e) {
      this.ghost.visible = false;
      return;
    }
    const size = TOWERS[t]?.size || 1, middle = (size - 1) / 2;
    this.ghost.visible = true, this.ghost.position.set(colX(e.c) + middle, 0, rowZ(e.r) + middle), this.ghostTile.scale.set(size, 1, size), this.ghostTile.material.color.set(n ? 6160250 : 16731469), this.ring.scale.setScalar(i || 0.01), this.disc.scale.setScalar(i || 0.01), this.ring.visible = this.disc.visible = !!i, this.ghostType !== t && (this.ghostModel && this.ghost.remove(this.ghostModel), this.ghostModel = null, this.ghostType = t, t && (this.ghostModel = towerModel(t), this.ghostModel.position.y = 0.16, this.ghostModel.traverse(s => {
      s.isMesh && (s.material = (Array.isArray(s.material) ? s.material[0] : s.material).clone(), s.material.transparent = true, s.material.opacity = 0.6, s.castShadow = false);
    }), this.ghost.add(this.ghostModel))), this.ghostModel && (this.ghostModel.visible = !!t);
  }
  puff(e, t, n) {
    for (let i = 0; i < Math.min(n, 96 - this.fx.length); i++) {
      let s = new Mesh(new OctahedronGeometry(0.05 + Math.random() * 0.05), new MeshBasicMaterial({
        color: t,
        transparent: true
      }));
      s.position.copy(e), s.position.y += 0.3;
      let a = Math.random() * Math.PI * 2,
        o = 0.6 + Math.random() * 1.2;
      this.fx.push({
        m: s,
        vx: Math.cos(a) * o,
        vy: 1 + Math.random() * 1.5,
        vz: Math.sin(a) * o,
        t: 0
      }), this.root.add(s);
    }
  }
  // A jagged bolt: a wide blue glow, a bright band and a white core, held for a
  // moment before it fades. Later leaps in
  // a chain stay on longer, so a lucky one draws a web.
  lightning(from, to, leap = 0) {
    const dx = to.x - from.x, dy = to.y - from.y, length = Math.hypot(dx, dy) || 1;
    const steps = Math.max(3, Math.min(8, Math.round(length * 3))), points = [];
    for (let j = 0; j <= steps; j++) {
      const offset = j && j < steps ? (j % 2 ? 1 : -1) * (.08 + Math.random() * .16) : 0;
      points.push([colEdge(from.x + dx * j / steps - dy / length * offset), rowEdge(from.y + dy * j / steps + dx / length * offset)]);
    }
    const bolt = new Group();
    for (const [width, color, opacity, y] of [[.5, 0x1f5dff, .5, .84], [.24, 0x35b8ff, 1, .85], [.1, 0xffffff, 1, .86]]) {
      const vertices = [];
      for (let j = 1; j < points.length; j++) {
        const [ax, az] = points[j - 1], [bx, bz] = points[j], long = Math.hypot(bx - ax, bz - az) || 1;
        const sx = -(bz - az) / long * width / 2, sz = (bx - ax) / long * width / 2;
        const corners = [[ax - sx, y, az - sz], [ax + sx, y, az + sz], [bx + sx, y, bz + sz], [bx - sx, y, bz - sz]];
        for (const index of [0, 1, 2, 0, 2, 3]) vertices.push(...corners[index]);
      }
      const geometry = new BufferGeometry();
      geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
      const band = new Mesh(geometry, new MeshBasicMaterial({color, transparent: true, opacity, side: 2, depthWrite: false, depthTest: false}));
      band.renderOrder = 8;
      bolt.add(band);
    }
    this.effect(bolt, Math.min(1.1, .6 + leap * .05), 0, 160, .55);
    const x = colEdge(to.x), z = rowEdge(to.y);
    this.ripple(x, z, 0xd8f6ff, .5, .3);
    this.puff(new Vector3(x, .5, z), 0xbdf0ff, 4);
  }
  effect(mesh, duration = .65, expand = 0, room = 96, hold = 0) {
    if (this.fx.length >= room) {
      mesh.traverse(child => {
        if (child.isMesh) {
          child.geometry.dispose();
          child.material.dispose();
        }
      });
      return;
    }
    mesh.traverse(child => {
      if (child.isMesh) child.userData.opacity = child.material.opacity;
    });
    this.root.add(mesh);
    this.fx.push({
      m: mesh,
      vx: 0,
      vy: 0,
      vz: 0,
      t: 0,
      stationary: true,
      duration,
      expand,
      hold
    });
  }
  ripple(x, y, color, radius, duration = .65) {
    const ring = new Mesh(new RingGeometry(.92, 1, 32).rotateX(-Math.PI / 2), new MeshBasicMaterial({
      color,
      transparent: true,
      opacity: .65,
      side: 2,
      depthWrite: false
    }));
    ring.position.set(x, .13, y);
    ring.scale.setScalar(.12);
    this.effect(ring, duration, radius);
  }
  towerEffect(tower) {
    const type = tower.type,
      x = colX(tower.c),
      z = rowZ(tower.r),
      color = TOWERS[type].color;
    tower.fire && (tower.fire.reset(), tower.fire.play());
    if (type === "quake") return this.quake(tower);
    if (["drum", "totem"].includes(type)) {
      this.ripple(x, z, color, TOWERS[type].lv[tower.lvl || 0].range, .9);
    } else if (type === "mine") {
      this.puff(new Vector3(x, .55, z), color, 2);
    } else if (type === "cannon") {
      this.puff(new Vector3(x, .65, z), 0xc9bca4, 4);
      this.ripple(x, z, 0xe0bf78, .45, .25);
    } else if (["poison", "flame", "curse"].includes(type)) {
      this.puff(new Vector3(x, .75, z), color, 2);
    } else if (["sniper", "executioner"].includes(type)) {
      this.ripple(x, z, color, .55, .25);
    } else if (type === "prism") {
      this.ripple(x, z, color, .4, .3);
    }
  }
  impact(shot) {
    if (!TOWERS[shot.type]?.role) return;
    const x = colEdge(shot.x),
      z = rowEdge(shot.y),
      color = TOWERS[shot.type].color;
    if (shot.type === "chain") {
      this.lightning({x: shot.sx, y: shot.sy}, shot);
    } else if (shot.type === "executioner" || shot.type === "sniper") {
      const slash = new Mesh(new PlaneGeometry(shot.type === "sniper" ? .45 : .7, .045), new MeshBasicMaterial({
        color,
        transparent: true,
        opacity: .85,
        side: 2,
        depthWrite: false
      }));
      slash.position.set(x, .55, z);
      slash.rotation.z = Math.PI / 4;
      this.effect(slash, .25);
    } else {
      this.ripple(x, z, color, shot.type === "flame" ? 1.1 : .45, .5);
      if (shot.type === "cannon" || shot.type === "flame") this.puff(new Vector3(x, .2, z), color, 4);
      if (shot.type === "poison") this.puff(new Vector3(x, .4, z), color, 3);
      if (shot.type === "curse") {
        const rune = new Mesh(new RingGeometry(.28, .32, 4), new MeshBasicMaterial({
          color,
          transparent: true,
          opacity: .8,
          side: 2,
          depthWrite: false
        }));
        rune.position.set(x, .65, z);
        rune.rotation.z = Math.PI / 4;
        this.effect(rune, .65);
      }
    }
  }
  // A shaman's spell: a ring as wide as it reaches, and sparks over its head.
  cast({spell, x, y, reach = SPELL_RANGE}) {
    const color = SPELLS[spell].color, at = [colEdge(x), rowEdge(y)];
    this.ripple(...at, color, reach, .7);
    this.ripple(...at, color, reach * .55, .5);
    this.puff(new Vector3(at[0], 1.2, at[1]), color, 6);
  }
  // A Spell Breaker taking a spell: a ring as wide as it reaches, and what is left of the spell.
  breakSpell({c, r, x, y}) {
    const color = 0xb27cf0;
    this.ripple(colX(c), rowZ(r), color, TOWERS.breaker.lv[0].range, .5);
    this.puff(new Vector3(colEdge(x), 1, rowEdge(y)), color, 5);
  }
  quake(tower) {
    const radius = TOWERS.quake.lv[tower.lvl].range;
    const x = colX(tower.c),
      z = rowZ(tower.r);
    this.ripple(x, z, 0xdfc68c, radius, .75);
    this.ripple(x, z, 0x92785e, radius * .75, .55);
    const vertices = [];
    for (let j = 0; j < 7; j++) {
      const angle = j * Math.PI * 2 / 7 + .15;
      for (let k = 0; k < 3; k++) {
        const d = .45 + k * .48,
          turn = angle + (k % 2 ? .16 : -.16);
        const cx = x + Math.sin(turn) * d,
          cz = z + Math.cos(turn) * d;
        const alongX = Math.sin(turn) * .29,
          alongZ = Math.cos(turn) * .29;
        const sideX = Math.cos(turn) * .0225,
          sideZ = -Math.sin(turn) * .0225;
        const corners = [[cx - alongX - sideX, .125, cz - alongZ - sideZ], [cx - alongX + sideX, .125, cz - alongZ + sideZ], [cx + alongX + sideX, .125, cz + alongZ + sideZ], [cx + alongX - sideX, .125, cz + alongZ - sideZ]];
        for (const index of [0, 1, 2, 0, 2, 3]) vertices.push(...corners[index]);
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
    const cracks = new Mesh(geometry, new MeshBasicMaterial({
      color: 0x554534,
      transparent: true,
      opacity: .7,
      side: 2,
      depthWrite: false
    }));
    this.effect(cracks, .75);
    this.puff(new Vector3(x, .1, z), 0xb5a284, 8);
  }
  frame(e, t, elapsed = e) {
    this.framePassages(elapsed, t);
    this.raid.frame(elapsed);
    let fallen = 0;
    for (const visual of this.creeps.values()) if (visual.dying) fallen++;
    // Bodies lie a moment and sink into the ground, sooner when the board is full of them.
    const hold = fallen > 24 ? .05 : .35, sink = fallen > 24 ? .3 : .5;
    for (let [id, visual] of this.creeps) {
      let finishedBeforeFrame = visual.deathFinished;
      const lifecycleElapsed = visual.dying || visual.exiting ? elapsed : e;
      // A body at rest costs nothing but its drawing.
      if (!visual.dying || !finishedBeforeFrame) visual.mixer.update(lifecycleElapsed);
      if (visual.exiting) {
        if (visual.exitFinished) {
          this.release(visual);
          this.creeps.delete(id);
        } else {
          this.raid.step(visual, lifecycleElapsed);
        }
        continue;
      }
      if (!visual.dying) continue;
      const { lies } = visual, before = visual.deathAge;
      visual.deathAge += lifecycleElapsed;
      if (lies && visual.height > 1.2 && before < lies.time && visual.deathAge >= lies.time) this.puff(this.fallenAt(visual, 1), 0xb5a284, 6);
      if (!visual.die && visual.deathAge >= 0.35) visual.deathFinished = true;
      if (finishedBeforeFrame) visual.finalPoseAge += lifecycleElapsed;
      if (lies) {
        visual.sunk = Math.min(1, Math.max(0, (visual.finalPoseAge - hold) / sink));
        visual.obj.position.y = .07 - visual.sunk ** 2 * lies.high * visual.obj.scale.y;
      }
      if (visual.missing && visual.deathFinished && (lies ? visual.sunk === 1 : visual.finalPoseAge >= 0.2)) {
        this.release(visual);
        this.creeps.delete(id);
      }
    }
    for (let l of this.towers.values()) {
      l.kick > 0 && (l.kick = Math.max(0, l.kick - e * 5), l.model.scale.y = (1 + l.lvl * 0.09) * (1 - l.kick * 0.08));
      l.mixer && l.mixer.update(e);
      l.aimObj && this.turnTower(l, e);
      if (["drum", "totem", "mine"].includes(l.type)) {
        l.pulse += e;
        if (l.pulse > 3) {
          l.pulse = 0;
          this.towerEffect(l);
        }
      }
    }
    this.buffs.frame(this.creeps.values(), elapsed, t.quaternion);
    this.afflictions.frame(this.creeps.values(), elapsed, t.quaternion);
    let n = this.frameMatrix,
      i = t.quaternion,
      s = this.framePosition,
      a = this.frameScale,
      o = 0,
      c = this.frameColor,
      shadowCount = 0,
      dots = 0;
    for (let l of this.creeps.values()) {
      if (shadowCount < 200) {
        const feet = Math.max(.7, l.height * .65);
        if (l.dying && l.lies) {
          // From under its feet to under the whole of the body, as that comes down.
          const { lies } = l, down = Math.min(1, l.deathAge / lies.time) ** 4, size = l.obj.scale.x * 1.5, left = 1 - l.sunk;
          this.fallenAt(l, down);
          a.set((feet + (lies.wide * size / .9 - feet) * down) * left, 1, (feet + (lies.long * size / .65 - feet) * down) * left);
          s.y = .11;
          n.compose(s, this.fallenRotation.setFromAxisAngle(UP, l.obj.rotation.y + lies.turn * down), a);
        } else {
          // Tiles reach .095 after their randomized elevation and tilt.
          s.copy(l.obj.position).y = l.raid ? l.obj.position.y + .04 : .11;
          n.compose(s, this.contactRotation, a.setScalar(feet));
        }
        this.contactShadows.setMatrixAt(shadowCount++, n);
      }
      if (l.status && !l.dying && dots < 395) {
        const active = STATUS_LOOKS.filter(([bit]) => l.status & bit);
        active.forEach(([, color], index) => {
          s.copy(l.obj.position), s.y += l.top + .22;
          s.add(this.frameOffset.set((index - (active.length - 1) / 2) * .18, .16, 0).applyQuaternion(i));
          n.compose(s, i, a.set(1, 1, 1)), this.statusDots.setMatrixAt(dots, n), this.statusDots.setColorAt(dots++, c.set(color));
        });
      }
      if (l.dying || l.hp >= 100 || o >= 200 || l.obj.position.z < this.world.entrancePortal.position.z || l.obj.position.z > this.world.exitZ) continue;
      s.copy(l.obj.position), s.y += l.top + 0.22, n.compose(s, i, a.set(0.56, 0.1, 1)), this.barBg.setMatrixAt(o, n);
      let h = Math.max(0, l.hp) / 100,
        u = this.frameOffset.set(-(1 - h) * 0.26, 0, 0).applyQuaternion(i);
      n.compose(s.add(u), i, a.set(0.52 * h, 0.065, 1)), this.barFg.setMatrixAt(o, n), this.barFg.setColorAt(o, c.set(h > 0.5 ? 6217822 : h > 0.25 ? 16763196 : 16734797)), o++;
    }
    this.barBg.count = this.barFg.count = o, this.barBg.instanceMatrix.needsUpdate = true, this.barFg.instanceMatrix.needsUpdate = true, this.barFg.instanceColor && (this.barFg.instanceColor.needsUpdate = true);
    if (dots || this.statusDots.count) {
      this.statusDots.count = dots, this.statusDots.instanceMatrix.needsUpdate = true;
      if (this.statusDots.instanceColor) this.statusDots.instanceColor.needsUpdate = true;
    }
    this.contactShadows.count = shadowCount;
    this.contactShadows.instanceMatrix.needsUpdate = true;
    for (let l of this.fx) {
      // Effect lifetime follows elapsed time even when movement steps are capped.
      l.t += elapsed;
      l.vy -= l.stationary ? 0 : 5 * e;
      l.m.position.x += l.vx * e;
      l.m.position.y += l.vy * e;
      l.m.position.z += l.vz * e;
      const age = l.t / (l.duration || .7),
        fade = Math.max(0, Math.min(1, (1 - age) / (1 - (l.hold || 0))));
      if (l.expand) l.m.scale.setScalar(.12 + (l.expand - .12) * Math.min(1, age));
      l.m.traverse(child => {
        if (child.isMesh) child.material.opacity = (child.userData.opacity ?? 1) * fade;
      });
      if (age > 1) {
        this.root.remove(l.m);
        l.m.traverse(child => {
          if (child.isMesh) {
            child.geometry.dispose();
            child.material.dispose();
          }
        });
      }
    }
    this.fx = this.fx.filter(l => l.t <= (l.duration || .7));
  }
  // The lives left in the arena on show: the village is as far gone as they are.
  setLives(lives) {
    this.raid.setLives(lives);
  }
  clear() {
    this.towerVersion++;
    this.visualVersion++;
    this.world.shadowDirty = true;
    this.contactShadows.count = 0;
    if (this.passagePool) {
      for (const effect of this.passagePool) effect.age = 1;
      this.passageSparks.count = 0;
    }
    for (const effect of this.fx) {
      this.root.remove(effect.m);
      effect.m.traverse(child => {
        if (child.isMesh) {
          child.geometry.dispose();
          child.material.dispose();
        }
      });
    }
    this.fx = [];
    if (this.obstacles) this.root.remove(this.obstacles);
    if (this.checkpoints) this.root.remove(this.checkpoints), this.checkpoints = null;
    for (let e of this.towers.values()) this.root.remove(e.obj);
    this.towers.clear();
    for (let e of this.creeps.values()) this.release(e);
    this.creeps.clear();
    this.raid.reset();
    for (let e of this.shots.values()) {
      this.root.remove(e);
      if (e.userData.owned) {
        e.geometry.dispose();
        e.material.dispose();
      }
    }
    this.shots.clear(), this.route.count = 0;
  }
};
// A creature with a run of its own runs at its full pace and walks when it is slowed: `moved` is how
// far it came in the last `dt`. The two clips take the same steps, so they are kept at the same
// point of them and mixed by how fast it goes; what lies between them makes the feet fit the ground.
export function stepOut(visual, moved, dt) {
  if (dt > 0 && moved < 1) visual.pace += (moved / dt - visual.pace) * (1 - Math.exp(-dt / .18));
  const { walk, run, pace } = visual, u = Math.min(1, Math.max(0, (pace / visual.fullPace - .7) / .2)), mix = u * u * (3 - 2 * u);
  const [slow, fast] = [walk, run].map(action => action.getClip().duration), rate = visual.walkRate * pace / visual.fullPace / (slow + (fast - slow) * mix);
  walk.weight = 1 - mix, run.weight = mix, walk.timeScale = rate * slow, run.timeScale = rate * fast;
}
// Up to the top of its hat, but not to the top of what sticks far out of it.
function modelTop(object, model) {
  const { size } = spec(model);
  let top = 0;
  object.traverse(mesh => { if (mesh.isSkinnedMesh && mesh.geometry.boundingBox && mesh.material.userData.unit) top = Math.max(top, mesh.geometry.boundingBox.max.y); });
  return Math.min(top || size, size * 1.25);
}
// The troll goes on all fours, but is as big as one standing up.
const modelHeight = (object, model) => Math.max(spec(model).size, modelTop(object, model));
function angleDelta(r, e) {
  return Math.atan2(Math.sin(e - r), Math.cos(e - r));
}
