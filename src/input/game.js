// Pointer and keyboard input for a match, the camera, and the per-frame loop
// that ticks the Match, updates the HUD and asks the views to draw.
import { Vector3 } from "three";
import { TOWERS } from "../rules/config.js";
import { colEdge, rowEdge, colX, rowZ } from "../rules/grid.js";
import { unitIcon } from "../render/arena.js";
import { distanceField } from "../rules/path.js";
import { buildSpec, arenaRockCells } from "../rules/catalog.js";
import { Field } from "../rules/field.js";
import { capitalize, interpolateCreeps } from "../net/snapshot.js";
const hexColor = r => "#" + r.toString(16).padStart(6, "0");
export const Game = class {
  constructor({
    world: e,
    view: t,
    hud: n,
    thumbs: i,
    sound: s
  }) {
    this.world = e, this.view = t, this.hud = n, this.thumbs = i, this.sound = s, this.match = null, this.watch = null, this.shown = void 0, this.shownTv = -1, this.shownTowers = null, this.buildType = null, this.ghostCell = null, this.popupTower = null, this.scratch = new Field(0), this.portraits = {}, this.input();
  }
  attach(e) {
    this.closePopup();
    this.visualElapsed = 0;
    this.match = e, this.watch = null, this.shown = void 0, this.shownTv = -1, this.view.clear(), this.select(null);
  }
  on(e, t) {
    let n = this.match;
    if (e === "state") {
      this.portraits = {};
      for (let i of n.seats) this.portraits[i.seat] = this.thumbs.portraits[i.color];
      this.hud.seats(n, this.portraits), this.hud.maps(n, this.shownSeat()), this.relayout();
    } else if (e === "field") this.shown = void 0;else if (e === "event") this.fieldEvent(t[0], t[1]);
  }
  fieldEvent(e, t) {
    let n = this.match,
      i = this.shownSeat() === n.mySeat,
      s = (a, o) => this.world.toScreen(new Vector3(colEdge(a), 0.9, rowEdge(o)));
    switch (e) {
      case "fire":
        i && this.view.fired(t.c, t.r, t.aim), this.sound && this.sound.fire(TOWERS[t.type].kind);
        if (i && TOWERS[t.type].role) this.view.towerEffect(t);
        break;
      case "hit":
        if (i) this.view.impact(t);
        break;
      case "chain":
        if (i) this.view.lightning(t.from, t.to);
        break;
      case "kill":
        if (i) {
          let a = s(t.x, t.y);
          this.hud.pop(a.x, a.y, "+" + t.bounty);
        }
        this.sound && this.sound.kill();
        break;
      case "leak":
        {
          if (i) {
            let a = s(t.x, 15 - 0.3);
            this.hud.pop(a.x, a.y, "-" + t.lives + " \u2665", "#ff6b5e");
          }
          this.sound && this.sound.leak();
          break;
        }
      case "income":
        this.sound && this.sound.coin();
        break;
      case "wave":
        {
          let a = {
            boss: "Boss wave!",
            fast: "Fast wave",
            armored: "Armoured wave",
            plain: "Wave"
          };
          this.hud.banner(`${a[t.kind]} ${t.kind === "plain" ? t.n : ""}`.trim(), t.kind === "boss" ? "Big and tough - costs 5 lives" : null, 1400);
          break;
        }
      case "incoming":
        {
          this.sound && this.sound.horn();
          break;
        }
      case "dead":
        this.hud.banner("You are out", "Tap a player to watch", 3e3), this.select(null);
        break;
    }
  }
  hudHandlers() {
    return {
      layout: () => this.relayout(),
      card: (e, t) => {
        let n = this.match;
        if (e === "build") {
          this.select(this.buildType === t ? null : t);
          return;
        }
        let i = n.send(t);
        if (i) {
          this.hud.hint(capitalize(i)), this.sound && this.sound.no();
          return;
        }
        this.sound && this.sound.send();
      },
      tab: () => {
        this.select(null), this.closePopup(), this.hud.hint("");
      },
      watch: e => {
        let t = this.match;
        this.watch = e === t.mySeat ? null : e, this.closePopup(), this.select(null);
      },
      upgrade: e => {
        let t = this.match.field;
        t.upgrade(e.c, e.r) ? (this.sound && this.sound.build(), this.openPopup(t.towers.get(e.i))) : this.sound && this.sound.no();
      },
      sell: e => {
        this.match.field.sell(e.c, e.r) && this.sound && this.sound.sell(), this.closePopup();
      }
    };
  }
  select(e) {
    if (this.buildType = e, this.hud.select(e), this.ghostCell = null, this.view.showGhost(null), e) {
      let t = buildSpec(e);
      this.hud.hint(`${t.name}: ${t.blurb} ${this.touch ? "Tap a tile, tap again to build." : "Click a tile to build."}`), this.closePopup();
    } else this.hud.hint("");
  }
  openPopup(e) {
    this.popupTower = e;
    let t = this.world.toScreen(new Vector3(colX(e.c), 1.2, rowZ(e.r)));
    this.hud.popup(t, e, this.match.field), this.view.showGhost({
      c: e.c,
      r: e.r
    }, null, true, TOWERS[e.type].lv[e.lvl].range);
  }
  closePopup() {
    this.popupTower && (this.popupTower = null, this.hud.popup(null), this.view.showGhost(null));
  }
  input() {
    let e = {
        addEventListener: (n, i) => window.addEventListener(n, s => {
          s.target === this.world.renderer.domElement && i(s);
        })
      },
      t = null;
    e.addEventListener("pointerdown", n => {
      this.touch = n.pointerType !== "mouse", t = {
        x: n.clientX,
        y: n.clientY,
        t: performance.now()
      };
    }), e.addEventListener("pointermove", n => {
      n.pointerType !== "mouse" || !this.buildType || !this.mineShown() || this.hover(this.world.pick(n.clientX, n.clientY));
    }), e.addEventListener("pointerout", n => {
      n.pointerType === "mouse" && this.buildType && (this.ghostCell = null, this.view.showGhost(null));
    }), e.addEventListener("pointerup", n => {
      if (!t) return;
      let i = Math.hypot(n.clientX - t.x, n.clientY - t.y);
      t = null, !(i > 14) && this.tap(this.world.pick(n.clientX, n.clientY), n.pointerType === "mouse");
    });
  }
  mineShown() {
    let e = this.match;
    return e && e.field && !e.field.dead && this.shownSeat() === e.mySeat;
  }
  hover(e) {
    let t = this.match.field;
    if (this.ghostCell = e, !e) {
      this.view.showGhost(null);
      return;
    }
    let n = t.whyNot(e.c, e.r, this.buildType);
    const spec = buildSpec(this.buildType);
    this.view.showGhost(e, ["rockRemover", "rock"].includes(this.buildType) ? null : this.buildType, !n, spec.lv[0].range), this.hud.hint(n ? capitalize(n) : `${spec.name} \xB7 ${spec.lv[0].cost} gold${this.buildType === "rockRemover" ? ` \xB7 ${5 - t.rockRemovals} of 5 left` : ""}`);
  }
  tap(e, t) {
    let n = this.match;
    if (!n || !this.mineShown()) return;
    let i = n.field,
      s = e && i.towers.get(e.r * 11 + e.c);
    if (s) {
      this.select(null), this.openPopup(s);
      return;
    }
    if (this.popupTower) {
      this.closePopup();
      return;
    }
    if (!this.buildType || !e) {
      e || this.select(null);
      return;
    }
    let a = this.ghostCell && this.ghostCell.c === e.c && this.ghostCell.r === e.r;
    if (!t && !a) {
      this.hover(e);
      return;
    }
    let o = i.whyNot(e.c, e.r, this.buildType);
    if (o) {
      this.hud.hint(capitalize(o)), this.sound && this.sound.no(), this.hover(e);
      return;
    }
    i.build(e.c, e.r, this.buildType), this.sound && this.sound.build(), t ? this.hover(e) : (this.ghostCell = null, this.view.showGhost(null), this.hud.hint(this.buildType === "rockRemover" ? `Rock removed. ${5 - i.rockRemovals} of 5 uses left.` : "Built. Tap another tile, or the card again to stop."));
  }
  shownSeat() {
    let e = this.match;
    if (this.watch !== null && e.seatOf(this.watch)) return this.watch;
    if (e.mySeat && e.field) return e.mySeat;
    let t = e.seats.find(n => n.out === null) || e.seats[0];
    return t ? t.seat : null;
  }
  sendsTo() {
    let e = this.match;
    return e.seats.filter(t => t.seat !== e.mySeat && e.alive(t.seat)).map(t => t.seat);
  }
  livesOf(e) {
    let t = this.match;
    if (e === t.mySeat && t.field) return t.field.lives;
    let n = t.snaps.get(e);
    return n ? n.cur.l : 20;
  }
  relayout() {
    let e = this.hud.bounds();
    this.world.frame.right = e.right;
    this.world.frame.left = e.left;
    this.world.frame.top = e.top + 4, this.world.frame.bottom = e.bottom + 4, this.world.fit();
    if (this.popupTower) this.positionPopup();
  }
  positionPopup() {
    const tower = this.popupTower;
    this.hud.positionPopup(this.world.toScreen(new Vector3(colX(tower.c), 1.2, rowZ(tower.r))));
  }
  visualFrame() {
    let t = this.match;
    if (!t) return;
    const e = this.visualElapsed || 0;
    this.visualElapsed = 0;
    let n = this.shownSeat();
    if (n !== this.shown) {
      this.shown = n, this.view.clear(), this.shownTv = -1, this.shownTowers = null, this.remoteVisualSequence = 0;
      this.view.setObstacles(t.obstacles);
      let a = t.seatOf(n);
      a && (this.view.setColor(a.color), this.world.setKeepColor(a.color)), this.hud.watching(n !== t.mySeat && a ? a.name : null), this.relayout();
    }
    if (n === t.mySeat && t.field) {
      let a = t.field;
      a.tv !== this.shownTv && (this.shownTv = a.tv, this.view.setObstacles(arenaRockCells(t.obstacles, {
        rm: [...a.removedRocks],
        br: [...a.builtRocks]
      })), this.view.syncTowers([...a.towers.values()]), this.view.setRoute(a.route()), this.buildType && this.ghostCell && this.hover(this.ghostCell)), this.view.syncCreeps(a.creeps.map(o => ({
        id: o.id,
        x: o.x,
        y: o.y,
        key: unitIcon(o),
        hp: o.hp / o.maxHp * 100,
        dying: !!o.dying
      })), e), this.view.syncShots(a.shots);
    } else if (n !== null) {
      let a = t.snaps.get(n);
      if (a) {
        if (a.towers !== this.shownTowers) {
          this.shownTowers = a.towers;
          let o = (a.towers || []).map(([c, l, h, u]) => ({
            c,
            r: l,
            type: h,
            lvl: u
          }));
          this.view.syncTowers(o), this.scratch.blocked.fill(0);
          const removed = new Set(a.cur.rm || []);
          const rocks = arenaRockCells(t.obstacles, a.cur);
          this.view.setObstacles(rocks);
          for (let cell of rocks) this.scratch.blocked[cell] = 1;
          for (let c of o) this.scratch.blocked[c.r * 11 + c.c] = 1;
          this.scratch.dist = distanceField(this.scratch.blocked), this.scratch.pathSteps.clear(), this.view.setRoute(this.scratch.route());
        }
        this.view.syncCreeps(interpolateCreeps(a, t.now()), e);
        for (const [seq, time, event, type, x, y, lvl, sx, sy] of a.cur.vfx || []) {
          if (seq <= this.remoteVisualSequence) continue;
          this.remoteVisualSequence = seq;
          if (a.cur.T - time > .8) continue;
          if (event === "fire") {
            this.view.fired(x, y);
            this.view.towerEffect({
              type,
              c: x,
              r: y,
              lvl
            });
          } else this.view.impact({
            type,
            x,
            y,
            sx,
            sy
          });
        }
      }
      this.view.syncShots([]);
    }
    this.view.frame(e, this.world.camera);
  }
  frame(e) {
    let t = this.match;
    if (!t) return;
    t.tick();
    this.visualElapsed = (this.visualElapsed || 0) + e;
    let n = this.shownSeat();
    let s = t.field;
    const now = performance.now();
    if (now >= (this.nextHudAt || 0)) {
      this.nextHudAt = now + 100;
      this.hud.update({
        T: t.T,
        field: s,
        phase: t.phase
      }), this.hud.stats(t), this.hud.maps(t, n), this.hud.lives(t, a => this.livesOf(a), n, t.mySeat ? this.sendsTo() : null);
    }
    this.popupTower && (!s || !s.towers.has(this.popupTower.i)) && this.closePopup();
    if (this.popupTower) {
      const next = TOWERS[this.popupTower.type].lv[this.popupTower.lvl + 1];
      const upgrade = this.hud.q("#popup .up");
      if (upgrade && next) upgrade.disabled = s.gold < next.cost;
    }
  }
};