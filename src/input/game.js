// Pointer and keyboard input for a match, the camera, and the per-frame loop
// that ticks the Match, updates the HUD and asks the views to draw.
import { Vector3 } from "../vendor/three/three.module.js";
import { TOWERS, GOAL } from "../rules/config.js";
import { COMBOS, footprint, wallCells } from "../rules/towers.js";
import { colEdge, rowEdge, colX, rowZ } from "../rules/grid.js";
import { buildSpec, arenaRockCells } from "../rules/catalog.js";
import { Field } from "../rules/field.js";
import { throwPlace } from "../rules/throws.js";
import { MARK_LIMIT, MARK_REACH } from "../rules/marks.js";
import { SPELLS } from "../rules/training.js";
import { RESEARCH } from "../rules/research.js";
import { capitalize, interpolateCreeps, interpolateShots } from "../net/snapshot.js";
// Milliseconds within which a second tap on Train is taken for part of the first.
const DOUBLE_TAP = 500;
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
    this.sound?.setArena(null, true);
    this.audioSequences = new Map();
    this.audioGeneration = undefined;
    this.closePopup();
    this.visualElapsed = 0;
    this.pendingCreatureEnds = new Map();
    this.creatureEnds = new Map();
    this.endSequences = new Map();
    this.match = e, this.watch = null, this.aiming = false, this.shown = void 0, this.shownTv = -1, this.view.clear(), this.select(null);
    this.hud?.setSolo(!!e?.solo);
  }
  on(e, t) {
    let n = this.match;
    if (e === "state") {
      this.hud.seats(n), this.hud.maps(n, this.shownSeat()), this.relayout();
    } else if (e === "field") this.shown = void 0;else if (e === "event") this.fieldEvent(...t);
    else if (e === "snap") {
      const snapshot = n.snaps.get(t)?.cur;
      let sequence = this.endSequences?.get(t) || 0;
      for (const [id, time, event, payload] of snapshot?.ev || []) {
        if (id > sequence && snapshot.T - time <= 2 && t === this.shownSeat()) this.rememberCreatureEnd(event, payload, time);
        sequence = Math.max(sequence, id);
      }
      this.endSequences?.set(t, sequence);
    }
    else if (e === "action" && t.error) {
      this.hud.hint(capitalize(t.error));
      this.sound && this.sound.no();
    }
  }
  syncAudioView() {
    const generation = this.match?.gen;
    if (generation !== this.audioGeneration) {
      this.audioSequences = new Map();
      this.audioGeneration = generation;
      this.sound?.setArena(null, true);
    }
    this.sound?.setArena(this.match ? this.shownSeat() : null);
  }
  fieldEvent(e, t, seat = this.match.mySeat, sequence, fresh = true, time) {
    this.syncAudioView();
    this.audioSequences ||= new Map();
    const previous = this.audioSequences.get(seat) || 0;
    const newAudio = sequence === undefined || sequence > previous;
    if (sequence !== undefined) this.audioSequences.set(seat, Math.max(previous, sequence));
    let n = this.match,
      i = this.shownSeat() === seat,
      s = (a, o) => this.world.toScreen(new Vector3(colEdge(a), 0.9, rowEdge(o)));
    if (!i) return;
    if (fresh && newAudio) this.sound?.playArena(e, t, seat);
    this.rememberCreatureEnd(e, t, time);
    switch (e) {
      case "fire":
        i && this.view.fired(t.c, t.r, t.aim);
        if (i && TOWERS[t.type].role) this.view.towerEffect(t);
        break;
      case "hit":
        if (i) this.view.impact(t);
        break;
      case "chain":
        if (i) {
          this.view.lightning(t.from, t.to, t.n);
          if (t.n > 2) {
            // One count per strike that moves along with it.
            const a = s(t.to.x, t.to.y);
            if (t.n > 3) this.leapCount?.remove();
            this.leapCount = this.hud.pop(a.x, a.y - 14, `\xD7${t.n}`, "#8adfff");
          }
        }
        break;
      case "cast":
        this.view.cast(t);
        break;
      case "combo":
        if (i && COMBOS[t.key]) {
          const a = s(t.x, t.y);
          this.hud.pop(a.x, a.y, COMBOS[t.key].name + "!", COMBOS[t.key].color);
        }
        break;
      case "blast":
        if (i) this.view.blast(t.x, t.y, COMBOS.combustion.radius);
        break;
      case "snare": case "plank":
        {
          const a = s(t.c + .5, t.r + .5);
          this.hud.pop(a.x, a.y, e === "snare" ? "Snared!" : "Plank down!", e === "snare" ? "#ffb08a" : "#e8c08a");
          break;
        }
      case "net":
        if (i) {
          const a = s(t.x, t.y);
          this.hud.pop(a.x, a.y, "Netted!", "#ffe08a");
        }
        break;
      case "throw":
        if (i) this.view.hurl(t);
        break;
      case "broken":
        if (i) {
          const a = s(t.x, t.y);
          this.hud.pop(a.x, a.y, "Spell broken!", "#d9b8ff"), this.view.breakSpell(t);
        }
        break;
      case "leak":
        {
          if (i) {
            let a = s(t.x, 15 - 0.3);
            this.hud.pop(a.x, a.y, "-" + t.lives + " \u2665", "#ff6b5e");
          }
          break;
        }
      case "incoming":
        {
          break;
        }
      case "research":
        if (seat === n.mySeat) this.hud.toast(RESEARCH[t.key].level ? `${RESEARCH[t.key].name}: towers can reach level ${RESEARCH[t.key].level}` : `${RESEARCH[t.key].name} can be built`);
        break;
      case "dead":
        if (seat === n.mySeat && !n.solo) this.hud.banner("You are out", "Tap a player to watch", 3e3), this.select(null);
        break;
    }
  }
  rememberCreatureEnd(event, creep, time = -Infinity) {
    if (!["kill", "leak"].includes(event) || !Number.isFinite(creep.id)) return;
    this.pendingCreatureEnds ||= new Map();
    this.creatureEnds ||= new Map();
    if (this.creatureEnds.has(creep.id) && time !== -Infinity) return;
    const end = {id: creep.id, x: creep.x, y: creep.y, T: time,
      key: creep.unit, hp: 0, dying: event === "kill", exiting: event === "leak"};
    this.pendingCreatureEnds.set(creep.id, end);
    this.creatureEnds.set(creep.id, end);
  }
  // Draws an arena from its track. Deaths and escapes wait for the drawing
  // clock too, or a creature would die ahead of where it is seen walking.
  syncTrack(track, now, elapsed) {
    const head = track.advance(now), newest = track.entries.at(-1).T;
    // A new host resumes from up to a second ago; what ended since then has not.
    for (const [id, end] of this.creatureEnds || []) if (end.T > newest + .001) {
      this.creatureEnds.delete(id);
      this.pendingCreatureEnds.delete(id);
    }
    const drawn = track.sample(this.creatureEnds);
    this.syncVisualCreeps(drawn.creeps, elapsed, head);
    this.view.syncShots(drawn.shots);
    for (const [id, end] of this.creatureEnds || []) if (head - end.T > 5) this.creatureEnds.delete(id);
  }
  syncVisualCreeps(creeps, elapsed, head = Infinity) {
    const pending = new Map([...this.pendingCreatureEnds || []].filter(([, ending]) => ending.T <= head));
    const merged = new Map(creeps.map(creep => [creep.id, creep]));
    for (const [id, ending] of pending) merged.set(id, ending);
    this.view.syncCreeps([...merged.values()], elapsed);
    for (const [id, ending] of pending) {
      const visual = this.view.creeps?.get(id);
      if (visual) { visual.missing = true; visual.exiting = ending.exiting; }
      this.pendingCreatureEnds.delete(id);
    }
  }
  hudHandlers() {
    return {
      layout: () => this.relayout(),
      closePopup: () => this.closePopup(),
      clearBuild: () => {
        if (!this.buildType) return false;
        this.select(null);
        return true;
      },
      card: (e, t) => {
        let n = this.match;
        if (e === "build") {
          this.select(this.buildType === t ? null : t);
          return;
        }
        this.waveChanged(this.order("send", {k: t}));
      },
      research: key => {
        const error = this.order("research", {k: key});
        if (error) this.hud.hint(capitalize(error)), this.sound && this.sound.no();
        else this.sound && this.sound.upgrade();
      },
      train: key => {
        // The second tap of a double tap is not meant to buy the next level.
        const now = performance.now(), last = this.lastLesson;
        if (last?.key === key && now - last.at < DOUBLE_TAP) return;
        const error = this.order("train", {k: key});
        if (error) this.hud.hint(capitalize(error)), this.sound && this.sound.no();
        else this.lastLesson = {key, at: now}, this.sound && this.sound.upgrade();
      },
      unsend: (key, at) => this.waveChanged(this.order("unsend", {k: key, i: at})),
      arrange: (at, unit, change) => {
        const error = this.order("arrange", {at, unit, ...change});
        return this.waveChanged(error), error;
      },
      aim: what => this.aim(what),
      mark: marks => { const error = this.order("mark", {marks}); return this.waveChanged(error), error; },
      repeatWave: () => this.waveChanged(this.order("repeat")),
      clearWave: () => this.waveChanged(this.order("clear")),
      ready: on => {
        const error = this.match.setReady(on);
        this.hud.hint(error ? capitalize(error) : "");
        if (error) this.sound && this.sound.no();
        else if (on) this.sound && this.sound.ready();
      },
      tab: () => {
        this.select(null), this.closePopup(), this.hud.hint("");
      },
      watch: e => {
        this.look(e === this.match.mySeat ? null : e);
        if (this.aiming) this.watch === null ? this.endAim() : this.aimHint();
      },
      upgrade: e => {
        const error = this.order("upgrade", {c: e.c, r: e.r});
        if (error) this.hud.hint(capitalize(error)), this.sound && this.sound.no();
        else this.sound && this.sound.upgrade();
      },
      sell: e => {
        const error = this.order("sell", {c: e.c, r: e.r});
        if (error) this.hud.hint(capitalize(error)), this.sound && this.sound.no();
        else this.sound && this.sound.sell(), this.closePopup();
      }
    };
  }
  // What this player's own numbers rule out is refused on the spot, for a guest as for
  // the host; the rest is the host's to decide.
  order(op, values = {}) {
    const match = this.match, error = match.field && match.actionError(match.mySeat, {op, ...values}, match.field);
    return error || match.submit(op, values);
  }
  // The player picks on the board of a rival where a troll of the wave throws goblins from
  // ("throw"), or where the shamans cast ("spells"). The queue's panel stays open and takes the
  // tile; whoever is watched meanwhile is aimed at.
  aim(what) {
    const rivals = this.sendsTo();
    if (!rivals.length) return this.hud.hint("There is no rival left.");
    const seat = rivals.includes(this.watch) ? this.watch : rivals[0];
    this.look(seat), this.aiming = this.hud.queue.aiming = what, this.aimHint();
  }
  look(seat) { this.watch = seat, this.closePopup(), this.select(null), this.syncAudioView(); }
  aimHint() {
    this.shown = void 0;
    this.hud.hint(this.aiming === "spells" ? "Pick a spell, then tap where your Shamans should cast it. Tap a circle to take it away." : "Tap the tile your Troll should throw from.");
  }
  endAim() {
    this.aiming = this.hud.queue.aiming = false, this.view.showThrow(null), this.shown = void 0;
  }
  aimAt(cell) {
    if (this.aiming === "spells") return this.markAt(cell);
    const place = cell && throwPlace(this.scratch, [cell.c, cell.r]);
    if (!place) return this.hud.hint(cell ? "No throw saves enough on this board yet. Goblins still have to visit every checkpoint." : "Tap the tile your Troll should throw from.");
    this.hud.queue.throwFrom(place);
  }
  // A circle for the picked spell on this tile, or away with the one that is there.
  markAt(cell) {
    const {spell} = this.hud.queue, marks = this.match.field.marks, away = ([, c, r]) => Math.hypot(c - cell.c, r - cell.r);
    if (!cell) return this.aimHint();
    const here = marks.filter(mark => away(mark) <= 1).sort((a, b) => away(a) - away(b)), full = marks.length >= MARK_LIMIT;
    const old = here.find(([key]) => key === spell) || full && here[0];
    if (old) return void (this.hud.queue.act.mark(marks.filter(mark => mark !== old)) || this.hud.hint(`${SPELLS[old[0]].name} taken away.`));
    if (full) return this.hud.hint(`${MARK_LIMIT} circles are the most. Tap one to take it away.`);
    if (!this.scratch.route().some(([c, r]) => Math.hypot(c - cell.c, r - cell.r) <= MARK_REACH)) return this.hud.hint("Nobody walks past there. Tap nearer to the way.");
    if (!this.hud.queue.act.mark([...marks, [spell, cell.c, cell.r]])) this.hud.hint(`Your Shamans cast ${SPELLS[spell].name} here, 50% stronger, and nothing outside your circles.`);
  }
  // The throw of the picked troll as this board would have it.
  showAim() {
    if (this.aiming === "spells") return void (this.hud.queue.casting || (this.look(null), this.endAim()));
    const spot = this.hud.queue.spot;
    if (spot === undefined) { this.look(null), this.endAim(); return; }
    this.view.showThrow(spot && throwPlace(this.scratch, spot));
  }
  waveChanged(error) {
    this.hud.hint(error ? capitalize(error) : "");
    if (error) this.sound && this.sound.no();
    else this.sound && this.sound.send();
  }
  select(e) {
    if (this.buildType = e, this.hud.select(e), this.ghostCell = null, this.view.showGhost(null), e) {
      let t = buildSpec(e);
      this.hud.hint(`${t.name}: ${t.blurb} ${this.touch ? "Tap a tile, tap again to build." : "Click a tile to build."}`), this.closePopup();
    } else this.hud.hint("");
  }
  openPopup(e) {
    // A large building opens what is done in it.
    if (TOWERS[e.type].single) return this.closePopup(), void this.hud.showBuilding(e.type);
    this.popupTower = e;
    let t = this.world.toScreen(new Vector3(colX(e.c), 1.2, rowZ(e.r)));
    this.hud.popup(t, e, this.match.field), this.view.showGhost({
      c: e.c,
      r: e.r
    }, null, true, TOWERS[e.type].lv[e.lvl].range);
  }
  closePopup() {
    if (this.popupTower) this.popupTower = null, this.view.showGhost(null);
    // Even with no tower on record: a pop-up left behind could never be closed.
    if (this.hud?.popupOpen) this.hud.popup(null);
  }
  input() {
    let e = {
        addEventListener: (n, i) => window.addEventListener(n, s => {
          s.target === (this.world.displayCanvas || this.world.renderer.domElement) && i(s);
        })
      },
      t = null;
    e.addEventListener("pointerdown", n => {
      if (n.pointerType === "mouse" && n.button !== 0) {
        t = null;
        if (n.button === 2) {
          if (this.buildType) this.select(null);
          this.closePopup();
        }
        return;
      }
      this.touch = n.pointerType !== "mouse", t = {
        x: n.clientX,
        y: n.clientY,
        t: performance.now()
      };
    }), e.addEventListener("pointermove", n => {
      n.pointerType !== "mouse" || !this.buildType || !this.mineShown() || this.hover(this.pickSpot(n));
    }), e.addEventListener("pointerout", n => {
      n.pointerType === "mouse" && this.buildType && (this.ghostCell = null, this.view.showGhost(null));
    }), e.addEventListener("pointerup", n => {
      if (n.pointerType === "mouse" && n.button !== 0) {
        t = null;
        return;
      }
      if (!t) return;
      let i = Math.hypot(n.clientX - t.x, n.clientY - t.y);
      t = null, !(i > 14) && this.tap(this.world.pick(n.clientX, n.clientY), n.pointerType === "mouse", this.pickSpot(n));
    }), e.addEventListener("contextmenu", n => n.preventDefault());
  }
  // Where the chosen building would go: a large one lies round the pointer.
  pickSpot(pointer) {
    return this.world.pick(pointer.clientX, pointer.clientY, TOWERS[this.buildType]?.size);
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
    this.view.showGhost(e, this.buildType === "rockRemover" ? null : this.buildType, !n, spec.lv[0].range), this.hud.hint(n ? capitalize(n) : `${spec.name} \xB7 ${spec.lv[0].cost} gold${this.buildType === "rockRemover" ? ` \xB7 ${5 - t.rockRemovals} of 5 left` : ""}`);
  }
  tap(e, t, spot = e) {
    let n = this.match;
    // A tap beside an open panel closes it.
    if (this.hud.panelOpen) return void this.hud.closePanels();
    if (this.aiming && n && this.watch !== null) return this.aimAt(e);
    if (!n || !this.mineShown()) return;
    let i = n.field,
      s = e && i.towerAt(e.c, e.r);
    if (s && !i.canReplace(s.i, this.buildType)) {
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
    // A second tap anywhere on what is shown builds it there.
    let a = this.ghostCell && footprint(this.buildType, this.ghostCell.c, this.ghostCell.r).includes(e.r * 11 + e.c);
    e = !t && a ? this.ghostCell : spot;
    if (!t && !a) {
      this.hover(e);
      return;
    }
    let o = i.whyNot(e.c, e.r, this.buildType);
    if (o) {
      this.hud.hint(capitalize(o)), this.sound && this.sound.no(), this.hover(e);
      return;
    }
    const error = n.build(e.c, e.r, this.buildType);
    if (error) {
      this.hud.hint(capitalize(error)), this.sound && this.sound.no();
      return;
    }
    this.sound && this.sound.build(), t ? this.hover(e) : (this.ghostCell = null, this.view.showGhost(null), this.hud.hint("Tap another tile, or the card again to stop."));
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
    this.placeHubSign();
    if (this.popupTower) this.positionPopup();
  }
  // The sign hangs on the front edge of the Hub.
  placeHubSign() {
    const hub = this.match?.field?.building("hub");
    if (hub) this.hud.placeHubSign(this.world.toScreen(new Vector3(colX(hub.c) + .5, 0, rowZ(hub.r) + 1.45)));
  }
  positionPopup() {
    const tower = this.popupTower;
    this.hud.positionPopup(this.world.toScreen(new Vector3(colX(tower.c), 1.2, rowZ(tower.r))));
  }
  visualFrame() {
    let t = this.match;
    if (!t) return;
    this.syncAudioView();
    const elapsed = this.visualElapsed || 0;
    const e = Math.min(.1, elapsed);
    this.visualElapsed = 0;
    let n = this.shownSeat();
    // The host sends the arena being watched as often as your own.
    t.watched = n;
    if (n !== this.shown) {
      if (this.shown !== undefined) { this.pendingCreatureEnds?.clear(); this.creatureEnds?.clear(); }
      this.shown = n, this.view.clear(), this.shownTv = -1, this.shownTowers = null, this.remoteVisualSequence = 0;
      this.view.setObstacles(t.obstacles);
      this.view.setCheckpoints(t.checkpoints);
      let a = t.seatOf(n);
      a && this.view.setColor(a.color), this.hud.watching(n !== t.mySeat && a ? a.name : null, this.aiming), this.relayout();
    }
    if (n === t.mySeat && t.field && t.net.isHost) {
      let a = t.field;
      a.tv !== this.shownTv && (this.shownTv = a.tv, this.view.setObstacles(arenaRockCells(t.obstacles, {
        rm: [...a.removedRocks]
      })), this.view.syncTowers([...a.towers.values()]), this.view.setRoute(a.route()), this.placeHubSign(), this.buildType && this.ghostCell && this.hover(this.ghostCell));
      const track = t.track?.(n);
      if (track?.entries.length) this.syncTrack(track, t.now(), e);
      else this.syncVisualCreeps(a.creeps.map(o => ({
        id: o.id,
        x: o.x,
        y: o.y,
        key: o.unit,
        hp: o.hp / o.maxHp * 100,
        dying: !!o.dying,
        status: a.statusBits(o),
        look: o.look
      })), e), this.view.syncShots(a.shots);
    } else if (n !== null) {
      let a = t.snaps.get(n);
      if (a) {
        // Snapshot arrays are replaced by transport; tv owns layout changes.
        // Your own arena is drawn from the mirror, which also holds what you
        // just built and the host has not answered yet.
        const own = n === t.mySeat && t.field?.layout ? t.field : null;
        // Every update rebuilds the mirror while an action is unanswered. Only a
        // real difference is drawn again: that redraws all shadows too.
        if (own && own.layout !== this.ownLayout) { this.ownLayout = own.layout; this.ownKey = own.layoutKey(); }
        const layout = own ? this.ownKey : a.cur.tv;
        if (layout !== this.shownTv) {
          this.shownTowers = a.towers;
          this.shownTv = layout;
          let o = own ? [...own.towers.values()] : (a.towers || []).map(([c, l, h, u, , , , , state]) => ({
            c,
            r: l,
            type: h,
            lvl: u,
            state
          }));
          this.view.syncTowers(o), this.scratch.blocked.fill(0);
          const rocks = arenaRockCells(t.obstacles, own ? {rm: own.removedRocks} : a.cur);
          this.view.setObstacles(rocks);
          for (let cell of rocks) this.scratch.blocked[cell] = 1;
          for (let c of o) for (const cell of wallCells(c.type, c.c, c.r)) this.scratch.blocked[cell] = 1;
          this.scratch.checkpoints = t.checkpoints, this.scratch.reroute(), this.view.setRoute(this.scratch.route());
          if (n === t.mySeat && this.buildType && this.ghostCell) this.hover(this.ghostCell);
        }
        for (const [seq, time, event, payload] of a.cur.ev || []) {
          if (seq <= this.remoteVisualSequence) continue;
          this.remoteVisualSequence = seq;
          // Finish terminal poses for actors already on screen even when a
          // slow presentation frame has outlived the normal effects window.
          const terminal = event === "kill" || event === "leak";
          if (a.cur.T - time > .8 && !(terminal && this.view.creeps?.has(payload.id))) continue;
          // Own events are dispatched by Match; watched arenas replay them here.
          if (n !== t.mySeat) this.fieldEvent(event, payload, n, seq, a.cur.T - time <= .8, time);
        }
        if (a.track?.entries.length) this.syncTrack(a.track, t.now(), e);
        else {
          this.syncVisualCreeps(interpolateCreeps(a, t.now()), e);
          this.view.syncShots(interpolateShots(a, t.now()));
        }
      } else {
        this.view.syncShots([]);
      }
    }
    if (this.aiming) this.showAim();
    this.view.showMarks(n !== t.mySeat && t.field?.marks || []);
    if (n !== null) this.view.setLives(this.livesOf(n));
    this.view.frame(e, this.world.camera, elapsed);
  }
  frame(e) {
    let t = this.match;
    if (!t) return;
    this.visualElapsed = (this.visualElapsed || 0) + e;
    let n = this.shownSeat();
    let s = t.field;
    const now = performance.now();
    // The rest of the screen can wait a moment. What a tap or the host changed shows at once,
    // and so does what new cards cost and whether they are locked.
    const money = s && [s.gold, s.sendGold, s.round, s.outboxCount, Object.values(s.trained)].join();
    if (now >= (this.nextHudAt || 0) || money !== this.shownMoney || this.hud.cards !== this.shownCards) {
      this.nextHudAt = now + 100;
      this.shownMoney = money, this.shownCards = this.hud.cards;
      this.hud.update({
        T: t.T,
        field: s,
        phase: t.phase,
        stage: t.stage
      }), this.hud.maps(t, n), this.hud.lives(t, a => this.livesOf(a), n, t.mySeat ? this.sendsTo() : null);
    }
    this.popupTower && (!s || !s.towers.has(this.popupTower.i)) && this.closePopup();
    if (this.popupTower) {
      const tower = s.towers.get(this.popupTower.i);
      // A new update brings new tower objects; only a changed tower is news.
      const needs = s.upgradeNeeds(tower);
      const same = tower.type === this.popupTower.type && tower.lvl === this.popupLevel && needs === this.popupNeeds;
      this.popupTower = tower;
      if (!same) {
        this.popupLevel = tower.lvl;
        this.popupNeeds = needs;
        this.openPopup(tower);
      }
      const next = TOWERS[this.popupTower.type].lv[this.popupTower.lvl + 1];
      const upgrade = this.hud.q("#popup .up");
      if (upgrade && next) upgrade.disabled = s.gold < next.cost;
    }
  }
};
