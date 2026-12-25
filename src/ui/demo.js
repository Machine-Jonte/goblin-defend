// The battle that plays behind the menu. A scripted fight on a local Field and ArenaView, with no room or network.
import { ArenaView } from "../render/arena.js";
import { cellIndex } from "../rules/path.js";
import { Field } from "../rules/field.js";
import { RESEARCH_KEYS } from "../rules/research.js";
import { forceMenuRender, game } from "../../index.jsx";
class HomepageBattleDemo {
  constructor(world) {
    this.world = world;
    this.view = new ArenaView(world);
    this.view.root.name = "homepage-battle-demo";
    this.view.root.visible = false;
    const puff = this.view.puff.bind(this.view);
    this.view.puff = (position, color, count) => puff(position, color, Math.min(count, 3));
    this.active = false;
    this.elapsed = 0;
    this.frames = 0;
    this.shotsFired = 0;
    this.deathsCompleted = 0;
    this.pending = 0;
    this.motion = matchMedia("(prefers-reduced-motion: reduce)");
    this.motion.addEventListener("change", () => {
      this.pending = 0;
      forceMenuRender();
    });
    const towers = [[3, 2, "watch"], [7, 4, "archer"], [3, 6, "mage"], [7, 8, "siege"], [3, 10, "archer"], [7, 12, "mage"]];
    const cells = [];
    for (let row = 2; row <= 12; row += 2) {
      for (let col = 0; col < 11; col++) {
        if (col === (row % 4 === 2 ? 9 : 1)) continue;
        if (!towers.some(([c, r]) => c === col && r === row)) cells.push(cellIndex(col, row));
      }
    }
    this.field = new Field("decorative", {
      obstacles: cells,
      researched: RESEARCH_KEYS,
      events: (event, tower) => {
        if (event === "fire") {
          this.shotsFired++;
          this.view.fired(tower.c, tower.r, tower.aim);
        }
      }
    });
    this.field.gold = 1e6;
    this.field.lives = 1e9;
    for (const [c, r, type] of towers) {
      const tower = this.field.build(c, r, type);
      if (tower) tower.lvl = 1;
    }
    this.route = this.field.route();
    this.view.setObstacles(cells);
    this.view.syncTowers([...this.field.towers.values()]);
    const release = this.view.release.bind(this.view);
    this.view.release = visual => {
      if (visual.dying && visual.deathFinished && visual.finalPoseAge >= 0.2) this.deathsCompleted++;
      release(visual);
    };
    for (let i = 0; i < 6; i++) this.spawn(i * 11);
    this.sync(0);
    this.view.frame(0, world.camera);
  }
  spawn(offset = 0) {
    if (this.field.creeps.length >= 8) return;
    this.field.spawn({
      unit: "wg",
      model: "ghoul",
      hp: 75 + this.field.nextId % 3 * 30,
      speed: 1.6,
      armor: 0,
      lives: 0
    });
    const creep = this.field.creeps[this.field.creeps.length - 1];
    if (offset === 0) return;
    const index = Math.min(offset, this.route.length - 2);
    const [c, r] = this.route[Math.max(0, index)];
    creep.x = c + 0.5;
    creep.y = r + 0.5;
    creep.tc = c;
    creep.tr = r;
    creep.left = this.field.remaining(creep);
  }
  sync(dt) {
    this.view.syncCreeps(this.field.creeps.map(creep => ({
      id: creep.id,
      x: creep.x,
      y: creep.y,
      key: "wg",
      hp: creep.hp / creep.maxHp * 100,
      dying: !!creep.dying
    })), dt);
    this.view.syncShots(this.field.shots);
  }
  setActive(active) {
    if (active === this.active) return;
    this.active = active;
    this.view.root.visible = active;
    game.view.root.visible = !active && !!game.match;
    this.pending = 0;
    if (active) {
      this.pan();
    } else {
      game.relayout();
    }
    this.world.nextShadowAt = 0;
    forceMenuRender();
  }
  pan() {
    const world = this.world,
      camera = world.camera;
    const phase = this.elapsed / 18,
      wide = world.w >= 768;
    const x = Math.sin(phase) * 2.2,
      z = Math.sin(phase * 0.7) * 3;
    camera.aspect = world.w / world.h;
    camera.clearViewOffset();
    camera.position.set(x + 9 + Math.sin(phase) * 2, wide ? 19 : 24, z + 13);
    camera.lookAt(x, 0, z);
    if (wide) camera.setViewOffset(world.w, world.h, -world.w * 0.16, 0, world.w, world.h);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  frame(dt) {
    if (!this.active || document.hidden || this.motion.matches) return false;
    this.pending += dt;
    if (this.pending < 1 / 30) return false;
    const step = Math.min(this.pending, 0.5);
    this.pending = 0;
    this.elapsed += step;
    this.frames++;
    this.spawnClock = (this.spawnClock || 0) + step;
    if (this.spawnClock >= 1.5) {
      this.spawnClock %= 1.5;
      this.spawn();
    }
    for (let remaining = step; remaining > 1e-6;) {
      const tick = Math.min(remaining, 1 / 30);
      this.field.T += tick;
      this.field.moveCreeps(tick);
      this.field.shoot(tick);
      this.field.fly(tick);
      this.field.creeps = this.field.creeps.filter(creep => !creep.gone);
      remaining -= tick;
    }
    this.sync(step);
    this.pan();
    this.view.frame(step, this.world.camera);
    return true;
  }
}
export const homepageDemo = null;