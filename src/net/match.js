// A match over a room: seats, bots, phases and the host's tick. The host runs
// every Field and broadcasts snapshots; everyone else sends intents to the
// host and draws what comes back, so a match never disagrees with itself.
import { START_INCOME, UNITS, TOWERS, INCOME_PERIOD, START_LIVES } from "../rules/config.js";
import { obstacleCoverageDefault, safeObstacleCoverage, matchObstacles } from "../rules/catalog.js";
import { Field } from "../rules/field.js";
import { Bot } from "../rules/bot.js";
export const SEAT_COLORS = [3900150, 15680580, 2278750, 16102145];
export const MAX_SEATS = 4;
const SETUP_SECONDS = 60;
const BOT_NAMES = ["Grub", "Mossy", "Snag", "Wart", "Bramble", "Gnash"];
const BOT_GREED = [0.3, 0.45, 0.2, 0.55];
const SNAP_INTERVAL = 0.25;
export const Match = class {
  constructor(e, t, coverage = obstacleCoverageDefault) {
    this.closedReason = null;
    e.on("closed", reason => {
      if (this.closedReason !== null) return;
      this.closedReason = reason || "ended";
      if (this.phase !== "end") this.phase = "closed";
      this.ui.on("closed", this);
    });
    this.obstacles = [];
    this.obstacleCoverage = safeObstacleCoverage(coverage);
    this.obstacleSeed = null;
    this.setupDeadline = null;
    if (this.net = e, this.ui = t, this.phase = "lobby", this.seats = [], this.winner = null, this.T = 0, this.field = null, this.snaps = new Map(), this.botFields = new Map(), this.clock = {
      off: null
    }, this.lastSnap = 0, this.lastClock = 0, this.snapN = 0, this.gen = 0, e.on("message", (n, i) => this.onMessage(n, i)), e.on("join", n => {
      e.isHost && this.onJoin(n);
    }), e.on("leave", n => {
      e.isHost && this.onLeave(n);
    }), e.on("host-left", () => this.onHostLeft()), e.on("host", () => {
      e.isHost && this.becomeHost();
    }), e.isHost) {
      for (let n of e.players) this.addSeat(n.id, n.username || "Player " + n.id);
      this.publish();
    }
  }
  get mySeat() {
    let e = this.seats.find(t => t.pid === this.net.me && !t.bot);
    return e ? e.seat : null;
  }
  seatOf(e) {
    return this.seats.find(t => t.seat === e) || null;
  }
  alive(e) {
    let t = this.seatOf(e);
    return !!t && t.out === null;
  }
  now() {
    return performance.now() / 1e3;
  }
  hostT() {
    if (this.phase === "count" && this.setupDeadline !== null) return (performance.timeOrigin + performance.now() - this.setupDeadline) / 1000;
    return this.now() + this.clock.off;
  }
  setClock(e) {
    let t = e - this.now();
    this.clock.off === null || Math.abs(t - this.clock.off) > 0.6 ? this.clock.off = t : this.clock.off += (t - this.clock.off) * 0.15;
  }
  publish() {
    this.net.all({
      t: "L",
      phase: this.phase,
      gen: this.gen,
      setupDeadline: this.setupDeadline,
      obstacleCoverage: this.obstacleCoverage,
      obstacleSeed: this.obstacleSeed,
      obstacles: this.obstacles,
      seats: this.seats,
      winner: this.winner,
      T: this.phase === "lobby" ? 0 : this.hostT()
    });
  }
  addSeat(e, t, n = false) {
    if (this.seats.length >= MAX_SEATS) return null;
    let i = new Set(this.seats.map(o => o.seat)),
      s = 1;
    for (; i.has(s);) s++;
    let a = {
      seat: s,
      pid: n ? null : e,
      name: t,
      color: SEAT_COLORS[s - 1],
      bot: n,
      greed: n ? BOT_GREED[(s - 1) % 4] : 0,
      out: null,
      place: null,
      income: START_INCOME,
      sentByType: {}
    };
    return this.seats.push(a), this.seats.sort((o, c) => o.seat - c.seat), a;
  }
  addBot() {
    if (!this.net.isHost || this.phase !== "lobby") return;
    let e = new Set(this.seats.map(n => n.name)),
      t = BOT_NAMES.find(n => !e.has(n)) || "Bot";
    this.addSeat(null, t, true) && this.publish();
  }
  removeBot() {
    if (!this.net.isHost || this.phase !== "lobby") return;
    let e = [...this.seats].reverse().find(t => t.bot);
    e && (this.seats = this.seats.filter(t => t !== e), this.publish());
  }
  onJoin(e) {
    if (this.phase === "lobby" && !this.seats.some(t => t.pid === e.id)) {
      if (this.seats.length >= MAX_SEATS) {
        let t = [...this.seats].reverse().find(n => n.bot);
        t && (this.seats = this.seats.filter(n => n !== t));
      }
      this.addSeat(e.id, e.username || "Player " + e.id);
    }
    this.snapN = 0, this.publish();
  }
  onLeave(e) {
    let t = this.seats.find(n => n.pid === e.id && !n.bot);
    t && (this.phase === "lobby" || this.phase === "end" ? this.seats = this.seats.filter(n => n !== t) : t.out === null && (t.bot = true, t.greed = 0.3, t.name += " (bot)", this.adoptBot(t)), this.publish());
  }
  start() {
    if (!(!this.net.isHost || this.phase !== "lobby" || this.seats.length < 1)) {
      this.gen++, this.phase = "count", this.winner = null;
      this.setupDeadline = performance.timeOrigin + performance.now() + SETUP_SECONDS * 1000;
      this.obstacleSeed = 1 + Math.floor(Math.random() * 2147483646);
      this.obstacles = matchObstacles(this.obstacleSeed, this.obstacleCoverage / 100);
      for (let e of this.seats) e.out = null, e.place = null, e.income = START_INCOME, e.sentByType = {};
      this.clock.off = -SETUP_SECONDS - this.now(), this.botFields.clear();
      for (let e of this.seats) if (e.bot) {
        let t = new Field(e.seat, {
          obstacles: this.obstacles,
          canSend: () => this.sendsOpen()
        });
        this.botFields.set(e.seat, {
          field: t,
          bot: new Bot(t, {
            greed: e.greed,
            seed: 11 + e.seat * 7 + this.gen
          })
        });
      }
      this.publish();
    }
  }
  backToLobby() {
    if (this.net.isHost) {
      this.phase = "lobby", this.winner = null, this.seats = this.seats.filter(e => !e.name.endsWith(" (bot)"));
      for (let e of this.seats) e.out = null, e.place = null;
      for (let e of this.net.players) this.seats.some(t => t.pid === e.id) || this.addSeat(e.id, e.username || "Player " + e.id);
      this.publish();
    }
  }
  route(e, t) {
    if (this.closedReason !== null || !this.net.isHost || this.phase !== "play" || this.hostT() < 0 || !UNITS[t] || !this.alive(e)) return;
    if (!this.seats.some(seat => seat.seat !== e && this.alive(seat.seat))) return;
    const sender = this.seatOf(e),
      unit = UNITS[t];
    sender.sentByType ||= {};
    sender.sentByType[t] = (sender.sentByType[t] || 0) + unit.n;
    sender.income = (sender.income ?? START_INCOME) + unit.inc;
    let T = Math.max(0, this.hostT());
    for (let seat of this.seats) if (seat.seat !== e && this.alive(seat.seat)) {
      this.net.all({
        t: "U",
        gen: this.gen,
        from: e,
        to: seat.seat,
        k: t,
        T
      });
    }
    this.publish();
  }
  checkOut(e, t) {
    let n = this.seatOf(e);
    if (!n || n.out !== null || !t.d) return;
    let i = this.hostT();
    n.out = i, n.place = this.seats.filter(a => a.out === null).length + 1;
    let s = this.seats.filter(a => a.out === null);
    if (s.length <= 1 || this.humansIn() === 0 && this.seats.some(a => !a.bot)) {
      for (let a of s) a.place = 1;
      this.winner = s.length ? s[0].seat : e, s.length > 1 && (s.sort((a, o) => (this.snaps.get(o.seat)?.cur.l || 0) - (this.snaps.get(a.seat)?.cur.l || 0)), s.forEach((a, o) => {
        a.place = o + 1, a.out = i;
      }), this.winner = s[0].seat), this.phase = "end";
    }
    this.publish();
  }
  humansIn() {
    return this.seats.filter(e => !e.bot && e.out === null).length;
  }
  adoptBot(e) {
    let t = this.snaps.get(e.seat),
      n = new Field(e.seat, {
        obstacles: this.obstacles,
        canSend: () => this.sendsOpen()
      });
    if (t) {
      let s = t.cur,
        a = Math.max(0, this.hostT()),
        o = (t.towers || []).map(([c, l, h, u]) => ({
          c,
          r: l,
          type: h,
          lvl: u,
          spent: TOWERS[h].lv.slice(0, u + 1).reduce((d, f) => d + f.cost, 0)
        }));
      n.restore({
        T: a,
        l: s.l,
        i: s.i,
        s: s.s,
        k: s.k,
        d: s.d,
        rm: s.rm,
        rc: s.rc,
        br: s.br,
        full: {
          gold: s.g,
          ticks: Math.floor(a / INCOME_PERIOD),
          waves: s.w,
          nextId: 1,
          leaked: START_LIVES - s.l,
          creeps: [],
          queue: [],
          towers: o
        }
      });
    }
    let i = new Bot(n, {
      greed: e.greed,
      seed: 31 + e.seat
    });
    this.botFields.set(e.seat, {
      field: n,
      bot: i
    });
  }
  becomeHost() {
    if (this.clock.off === null && (this.clock.off = -this.now()), this.botFields.clear(), this.phase === "count" || this.phase === "play") for (let t of this.seats) t.bot && t.out === null && this.adoptBot(t);
    let e = new Set(this.net.players.map(t => t.id));
    for (let t of this.seats) !t.bot && !e.has(t.pid) && this.onLeave({
      id: t.pid
    });
    this.publish();
  }
  onHostLeft() {
    if (this.closedReason !== null) return;
    this.net.players.map(t => t.id).filter(t => t !== this.net.hostId).sort((t, n) => t - n)[0] === this.net.me ? this.net.claimHost() : setTimeout(() => {
      if (this.closedReason !== null) return;
      this.net.hostId || this.net.claimHost();
    }, 2500 + Math.random() * 1500);
  }
  handOff() {
    if (!this.net.isHost || this.net.local) return;
    let e = this.net.players.map(t => t.id).filter(t => t !== this.net.me).sort((t, n) => t - n)[0];
    e && this.net.handoff(e);
  }
  onMessage(e, t) {
    if (this.closedReason !== null) return;
    if (!e || typeof e != "object") return;
    let n = this.net.isHost;
    if (["L", "C", "U", "F"].includes(e.t) && t !== (n ? this.net.me : this.net.hostId)) return;
    switch (e.t) {
      case "L":
        {
          let i = this.phase,
            s = this.gen;
          this.obstacleCoverage = safeObstacleCoverage(e.obstacleCoverage);
          this.setupDeadline = e.setupDeadline ?? null;
          this.obstacleSeed = e.obstacleSeed ?? null;
          this.obstacles = e.obstacles || [];
          this.phase = e.phase, this.seats = e.seats, this.winner = e.winner, this.gen = e.gen, e.phase !== "lobby" && this.setClock(e.T), (e.phase === "count" || e.phase === "play") && (i === "lobby" || i === "end" || s !== e.gen || !this.field) && this.newField(), e.phase === "lobby" && (this.field = null, this.snaps.clear()), this.ui.on("state", this);
          return;
        }
      case "C":
        n || this.setClock(e.T);
        return;
      case "U":
        {
          if (this.phase !== "play" || e.T < 0 || this.hostT() < 0 || e.gen !== this.gen || e.to === e.from || !this.alive(e.to) || !UNITS[e.k]) return;
          if (this.field && e.to === this.mySeat && this.field.receive(e.k, e.from, e.T), n) {
            let i = this.botFields.get(e.to);
            i && i.field.receive(e.k, e.from, e.T);
          }
          this.ui.on("send", e);
          return;
        }
      case "F":
        {
          const seat = this.seatOf(e.seat);
          if (seat && Number.isFinite(e.s.i)) seat.income = e.s.i;
          if (n && this.phase === "play" && this.checkOut(e.seat, e.s), e.seat === this.mySeat && this.field) return;
          this.takeSnap(e.seat, e.s);
          return;
        }
      case "u":
        {
          if (!n || e.gen !== this.gen) return;
          let i = this.seats.find(s => s.pid === t && !s.bot);
          i && i.out === null && this.phase === "play" && this.route(i.seat, e.k);
          return;
        }
      case "f":
        {
          if (!n) return;
          let i = this.seats.find(s => s.pid === t && !s.bot);
          if (!i) return;
          this.net.all({
            t: "F",
            seat: i.seat,
            s: e.s
          });
          return;
        }
    }
  }
  takeSnap(e, t) {
    let n = this.snaps.get(e);
    n ? (n.prev = n.cur, n.prevAt = n.at, n.cur = t, n.at = this.now()) : (n = {
      cur: t,
      prev: null,
      at: this.now(),
      prevAt: 0,
      towers: null
    }, this.snaps.set(e, n)), t.tw && (n.towers = t.tw), this.ui.on("snap", e);
  }
  newField() {
    let e = this.mySeat;
    this.snaps.clear(), this.field = e ? new Field(e, {
      obstacles: this.obstacles,
      canSend: () => this.sendsOpen(),
      events: (t, n) => this.ui.on("event", [t, n])
    }) : null, this.ui.on("field", this.field);
  }
  sendsOpen() {
    return this.closedReason === null && this.phase === "play" && this.hostT() >= 0;
  }
  send(e) {
    if (this.closedReason !== null) return "game ended";
    if (this.phase === "count" || this.hostT() < 0) return "build setup - sends unlock at 0:00";
    if (this.phase !== "play" || !this.field || !this.alive(this.mySeat)) return "not now";
    if (!this.seats.some(t => t.seat !== this.mySeat && this.alive(t.seat))) return "no opponents left";
    let t = this.field.whyNotSend(e);
    return t || (this.field.paySend(e), this.net.toHost({
      t: "u",
      gen: this.gen,
      k: e
    }), null);
  }
  tick() {
    let e = this.net.isHost,
      t = this.now();
    if (this.phase !== "count" && this.phase !== "play") return;
    let n = this.T = this.hostT();
    if (e && (this.phase === "count" && n >= 0 && (this.clock.off = n - this.now(), this.phase = "play", this.publish()), t - this.lastClock > 0.5 && (this.lastClock = t, this.net.all({
      t: "C",
      T: n
    }))), n < 0) {
      if (e) for (let bot of this.botFields.values()) bot.bot.defend();
      if (this.autopilot && this.field) {
        if (!this.pilot || this.pilot.f !== this.field) this.pilot = new Bot(this.field);
        this.pilot.defend();
      }
    } else {
      if (this.field && this.field.advance(n), this.autopilot && this.field && this.phase === "play" && ((!this.pilot || this.pilot.f !== this.field) && (this.pilot = new Bot(this.field, {
        greed: typeof this.autopilot == "number" ? this.autopilot : 0.35,
        seed: 3 + this.mySeat * 13
      })), this.pilot.think(i => this.send(i) === null)), e) for (let [i, s] of this.botFields) s.field.dead || (s.field.advance(n), this.phase === "play" && this.alive(i) && s.bot.think(a => s.field.paySend(a) ? (this.route(i, a), true) : false));
    }
    if (t - this.lastSnap >= SNAP_INTERVAL) {
      this.lastSnap = t;
      let i = this.snapN++ % 12 === 0;
      if (this.field) {
        let s = this.field.tv,
          a = this.field.snapshot(i || s !== this.sentTv);
        this.sentTv = s, e ? this.net.all({
          t: "F",
          seat: this.mySeat,
          s: a
        }) : this.net.toHost({
          t: "f",
          s: a
        });
      }
      if (e) for (let [s, a] of this.botFields) {
        let o = a.field.tv,
          c = a.field.snapshot(i || o !== a.sentTv);
        a.sentTv = o, this.net.all({
          t: "F",
          seat: s,
          s: c
        });
      }
    }
  }
};