// The host owns every arena. Guests submit actions and keep read-only mirrors.
import { ArenaTrack } from "./snapshot.js";
import { snapshotDelta, applyDelta } from "./delta.js";
import { packArena, unpackArena, packText, unpackText } from "./compact.js";
import { SETUP_SECONDS, UNITS, TOWERS } from "../rules/config.js";
import { packSize } from "../rules/training.js";
import { Rounds } from "../rules/rounds.js";
import { obstacleCoverageDefault, safeObstacleCoverage, matchObstacles, checkpointsDefault, safeCheckpointCount, matchCheckpoints, buildSpec, simulationCopy } from "../rules/catalog.js";
import { soloWave } from "../rules/waves.js";
import { Field, publicSnapshot } from "../rules/field.js";
import { Bot, BOT_LEVELS, botLevel } from "../rules/bot.js";
import { VERSION } from "../version.js";
export const SEAT_COLORS = [3900150, 15680580, 2278750, 16102145];
export const MAX_SEATS = 4;
const BOT_NAMES = ["Grub", "Mossy", "Snag", "Wart", "Bramble", "Gnash"];
// Every second step of the 33 ms timer in index.jsx: 15 updates a second.
const SNAP_INTERVAL = 0.045;
const CHECKPOINT_INTERVAL = 1;
const BASELINE_INTERVAL = 2;
const RETRY_INTERVAL = 1.1;
// A guest repeats who it is until the host confirms its seat: the relay drops
// what is said while the host's own line is down.
const IDENTIFY_INTERVAL = 2;
const UNANSWERED_SECONDS = 15;
// In AppFold Games a host's phone in the background stops the match for everyone.
const AWAY_SECONDS = 3;
// How long the host waits for the last updates to go out before it says who won.
const FINISH_SECONDS = 3;
// An arena nobody here is looking at: its minimap and seat card.
const AWAY_INTERVAL = 0.25;
const MAX_UPDATE_INTERVAL = 0.25;
// An update and its share of a recovery copy fit one network packet: every
// further packet is another chance of a loss that holds up the rest.
const PACKET = 1300;
const RECOVERY_PART = [250, 1100];
const RECOVERY_INTERVAL = 2;
const SHOWN_EVENTS = new Set(["fire", "hit", "chain", "combo", "blast"]);
// Leave room for the relay's JSON envelope, including addressed messages.
const MAX_MESSAGE = 7000;
const HOST_BYTES = 768 * 1024;
const GUEST_BYTES = 48 * 1024;
const encoder = new TextEncoder();
const bytes = value => encoder.encode(typeof value === "string" ? value : JSON.stringify(value)).length;
const known = (catalog, key) => typeof key === "string" && Object.prototype.hasOwnProperty.call(catalog, key);
const MAX_PENDING = 60;
const hostMessages = new Set(["L", "C", "F", "D", "P", "K", "A", "U", "X", "Z"]);
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Split by Unicode code point, budgeting the escaped JSON string, not JS length.
function chunks(text, envelope) {
  const parts = [];
  let part = "", size = 0;
  const budget = MAX_MESSAGE - bytes({...envelope, part: 1023, total: 1024, data: ""});
  for (const char of text) {
    const cost = bytes(JSON.stringify(char)) - 2;
    if (cost > budget) return [];
    if (size + cost > budget) { parts.push(part); part = ""; size = 0; }
    part += char;
    size += cost;
  }
  if (part) parts.push(part);
  return parts.length <= 1024 ? parts : [];
}

export const Match = class {
  constructor(net, ui, coverage = obstacleCoverageDefault, {checkpointCount = checkpointsDefault, rockRemoval = false, solo = false} = {}) {
    this.net = net;
    this.ui = ui;
    // Alone against the waves of waves.js, for as many rounds as the player holds.
    this.solo = solo;
    this.soloRound = 1;
    this.pausedAt = null;
    this.closedReason = null;
    this.finished = false;
    this.endedAt = null;
    this.lastTick = null;
    this.phase = "lobby";
    this.seats = [];
    this.winner = null;
    this.T = 0;
    this.field = null;
    this.snaps = new Map();
    this.authoritativeFields = new Map();
    this.botFields = new Map();
    this.pilots = new Map();
    this.launches = [];
    this.rounds = new Rounds({chained: !this.solo});
    this.autopilot = false;
    this.obstacles = [];
    this.obstacleCoverage = safeObstacleCoverage(coverage);
    this.checkpoints = [];
    this.checkpointCount = safeCheckpointCount(checkpointCount);
    this.rockRemoval = !!rockRemoval;
    this.obstacleSeed = null;
    this.setupDeadline = null;
    this.clock = {off: null};
    this.gen = 0;
    this.epoch = 0;
    this.revision = 0;
    this.lastRevision = -1;
    this.sequence = 0;
    this.lastSnap = -Infinity;
    this.lastClock = -Infinity;
    this.lastClockSequence = -1;
    this.lastCheckpoint = -Infinity;
    this.snapN = 0;
    this.sentTv = new Map();
    this.intentId = 0;
    this.pendingIntents = new Map();
    this.predictions = new Map();
    this.ownTrack = new ArenaTrack();
    this.lastIntent = new Map();
    // Orders that never arrived though later ones did, by player: only their retry may still count.
    this.missedIntents = new Map();
    this.ownEventSequence = 0;
    this.checkpoint = null;
    this.checkpointSequence = -1;
    this.checkpointAcknowledgements = new Map();
    this.assemblies = new Map();
    this.receivedStreams = new Map();
    this.outbox = [];
    this.transmitted = [];
    this.transmittedBytes = [];
    this.recentGroups = [];
    this.snapshotBases = new Map();
    this.displayBases = new Map();
    // Guests that read packed updates, by player id.
    this.peers = new Map();
    this.watched = null;
    this.intentReplies = new Map();
    this.intentRetries = new Map();
    this.pendingReplies = new Map();
    this.needsResync = !net.isHost;
    this.resyncActive = false;
    this.lastResync = -Infinity;
    this.retryAt = -Infinity;
    this.transportResync = false;
    this.metrics = {bytes: 0, messages: 0, rateLimited: 0, budgetWaits: 0, queueDrops: 0,
      resyncs: 0, missingBaselines: 0, expiredChunks: 0, fullSnapshots: 0, deltas: 0, deltaBytesSaved: 0,
      lastError: null, lastRateLimitedAt: null, windowBytes: 0, windowMessages: 0};
    this.transportId = 0;
    this.incomingRates = new Map();
    this.version = VERSION;
    this.seatClaims = new Map();
    this.transportReady = true;
    this.connectionReady = true;
    // Whether the host has answered since this line came up, and has ever given a seat.
    this.confirmed = net.isHost || !net.identity;
    this.seated = false;
    this.identifiedAt = -Infinity;
    this.waitingSince = null;
    net.on("message", (message, sender) => this.onMessage(message, sender));
    net.on("join", player => { if (net.isHost) this.onJoin(player); });
    net.on("leave", player => { if (net.isHost) this.onLeave(player); });
    net.on("host-left", () => this.onHostLeft());
    net.on("host", () => {
      if (net.isHost) this.becomeHost();
      else if (net.games) this.identify();
      else if (!this.confirmed && this.connectionReady) this.identify();
    });
    net.on("error", error => this.onTransportError(error));
    net.on("reconnecting", () => {
      this.transportReady = false;
      this.connectionReady = false;
      this.confirmed = net.isHost || !net.identity;
      this.waitingSince ??= this.now();
      this.outbox.length = 0;
      this.recentGroups.length = 0;
      this.forgetBases();
      this.displayBases.clear();
      this.assemblies.clear();
      this.needsResync = !net.isHost;
    });
    net.on("reconnected", () => {
      if (this.closedReason !== null) return;
      this.connectionReady = true;
      this.transportReady = !net.identity;
      this.pendingIntents.clear();
      this.predictions.clear();
      this.pendingReplies.clear();
      this.intentRetries.clear();
      this.forgetBases();
      this.displayBases.clear();
      if (net.isHost) { this.transportReady = true; this.publishBaseline(); }
      else { this.needsResync = true; this.lastResync = -Infinity; this.identify(); }
      if (this.transportReady) this.waitingSince = null;
    });
    // A match of AppFold Games may close its room once it is over: the result stays.
    net.on("closed", reason => { if (!net.games || this.phase !== "end") this.close(reason); });
    // The host's word that it is over: news only to a player whose match had not ended.
    net.on("finished", reason => { if (this.phase !== "end") this.close(reason === "finished" ? "host-gone" : reason); });
    if (net.isHost) {
      for (const player of net.players) this.addSeat(player.id, player.username || "Player " + player.id);
      const own = net.players.find(player => player.id === net.me);
      if (net.identity && own?.userId) this.seatClaims.set(this.mySeat, {userId: own.userId});
      this.publish();
    }
  }
  close(reason) {
    if (this.closedReason !== null) return;
    this.closedReason = reason || "ended";
    if (this.phase !== "end") this.phase = "closed";
    this.pendingIntents.clear();
    this.predictions.clear();
    this.pendingReplies.clear();
    this.outbox.length = 0;
    this.assemblies.clear();
    this.recentGroups.length = 0;
    this.ui.on("closed", this);
  }
  get mySeat() { return this.seats.find(seat => seat.pid === this.net.me && !seat.bot)?.seat ?? null; }
  seatOf(seat) { return this.seats.find(player => player.seat === seat) || null; }
  alive(seat) { return this.seatOf(seat)?.out === null; }
  now() { return performance.now() / 1000; }
  hostT() {
    if (this.phase === "count" && this.setupDeadline !== null) return (performance.timeOrigin + performance.now() - this.setupDeadline) / 1000;
    return this.now() + (this.clock.off ?? -this.now());
  }
  setClock(T) {
    if (!Number.isFinite(T)) return;
    const off = T - this.now();
    if (this.clock.off === null || Math.abs(off - this.clock.off) > 0.6) this.clock.off = off;
    else this.clock.off += (off - this.clock.off) * 0.15;
  }
  // A solo game waits while nobody can see it.
  pause(on) {
    if (!this.solo || on === (this.pausedAt !== null)) return;
    if (on) return void (this.pausedAt = this.now());
    const gap = this.now() - this.pausedAt;
    this.pausedAt = null;
    this.stopClock(gap);
  }
  stopClock(gap) {
    if (this.setupDeadline !== null) this.setupDeadline += gap * 1000;
    if (this.clock.off !== null) this.clock.off -= gap;
  }
  // The rounds a solo player has come through: all but the one running.
  get roundsSurvived() { return this.soloRound - 1; }
  resetGeneration() {
    this.rounds = new Rounds({chained: !this.solo});
    this.soloRound = 1;
    this.pendingIntents.clear();
    this.predictions.clear();
    this.lastIntent.clear();
    this.missedIntents.clear();
    this.intentId = 0;
    this.ownEventSequence = 0;
    this.snaps.clear();
    this.authoritativeFields.clear();
    this.launches = [];
    this.botFields.clear();
    this.pilots.clear();
    this.sentTv.clear();
    this.forgetBases();
    this.displayBases.clear();
    this.intentReplies.clear();
    this.intentRetries.clear();
    this.pendingReplies.clear();
    this.resyncActive = false;
    this.recentGroups.length = 0;
    this.checkpoint = null;
    this.checkpointSequence = -1;
    this.checkpointAcknowledgements.clear();
    this.assemblies.clear();
    this.receivedStreams.clear();
    this.outbox.length = 0;
    this.lastSnap = this.lastCheckpoint = -Infinity;
    this.lastClockSequence = -1;
    this.field = null;
    this.sentPilot = undefined;
  }
  forgetBases() {
    this.snapshotBases.clear();
    for (const id of this.peers.keys()) this.restartPeer(id);
  }
  // The next update to this player holds whole arenas again.
  restartPeer(id) {
    this.peers.set(id, {bases: new Map(), sentAt: new Map(), awayAt: -Infinity, nextAt: -Infinity,
      trips: [], best: null, interval: SNAP_INTERVAL, watched: this.peers.get(id)?.watched ?? null, copy: null, copyAt: -Infinity, held: 0});
  }
  wire(message, target = "all", key = null) {
    if (this.closedReason !== null) return false;
    const text = JSON.stringify(message);
    const envelope = {t: "X", gen: this.gen, epoch: this.epoch, id: ++this.transportId, stream: key || message.t};
    const packets = bytes(text) <= MAX_MESSAGE ? [JSON.parse(text)] :
      chunks(text, envelope).map((data, part, all) => ({...envelope, part, total: all.length, data}));
    if (!packets.length || packets.some(packet => bytes(packet) > MAX_MESSAGE)) { this.metrics.queueDrops++; return false; }
    // Only coalesce unsent updates; never interrupt a partly transmitted group.
    if (key) this.outbox = this.outbox.filter(group => group.key !== key || group.target !== target || group.offset);
    if (this.outbox.length >= 256) { this.metrics.queueDrops++; return false; }
    this.outbox.push({packets, target, key, type: message.t, offset: 0});
    this.lastPacketCount = packets.length;
    this.flush();
    return true;
  }
  flush() {
    if (this.closedReason !== null || this.flushing || !this.connectionReady) return;
    const now = this.now();
    if (now < this.retryAt) return;
    if (this.transportResync) {
      this.flushing = true;
      try { this.recoverTransport(); } finally { this.flushing = false; }
    }
    this.transmitted = this.transmitted.filter(time => now - time < 1);
    this.transmittedBytes = this.transmittedBytes.filter(entry => now - entry.at < 1);
    this.recentGroups = this.recentGroups.filter(group => now - group.at < RETRY_INTERVAL);
    const limit = this.net.isHost ? 216 : 54, byteLimit = this.net.isHost ? HOST_BYTES : GUEST_BYTES;
    let used = this.transmittedBytes.reduce((sum, entry) => sum + entry.bytes, 0);
    this.flushing = true;
    try {
      while (this.outbox.length && this.transmitted.length < limit) {
        const group = this.outbox[0], packet = group.packets[group.offset];
        const recipients = this.net.local ? 0 : group.target === "all" ?
          this.net.players.filter(player => player.id !== this.net.me).length :
          group.target === this.net.me || group.target === "host" && this.net.isHost ? 0 : 1;
        const cost = bytes(packet) * recipients;
        const packetCount = Math.max(1, recipients);
        if (used + cost > byteLimit || this.transmitted.length + packetCount > limit) { this.metrics.budgetWaits++; break; }
        if (group.target !== "all" && group.target !== "host" && group.target !== this.net.me &&
          !this.net.players.some(player => player.id === group.target)) { this.outbox.shift(); continue; }
        for (let i = 0; i < packetCount; i++) this.transmitted.push(now);
        this.transmittedBytes.push({at: now, bytes: cost});
        used += cost;
        this.metrics.bytes += cost;
        this.metrics.messages += recipients;
        try {
          if (group.target === "all") this.net.all(packet);
          else if (group.target === "host") this.net.toHost(packet);
          else this.net.to(group.target, packet);
        } catch (error) { this.onTransportError(error); break; }
        group.offset++;
        if (group.offset === group.packets.length) {
          this.outbox.shift();
          this.recentGroups.push({...group, at: now});
        }
        if (this.transportResync || now < this.retryAt) break;
      }
    } finally {
      this.flushing = false;
      this.metrics.windowBytes = used;
      this.metrics.windowMessages = this.transmitted.length;
    }
  }
  onTransportError(error) {
    this.metrics.lastError = error?.code || error?.message || "transport_error";
    if (error?.code !== "rate_limited" || this.closedReason !== null) return;
    this.metrics.rateLimited++;
    this.metrics.lastRateLimitedAt = this.now();
    this.retryAt = this.now() + RETRY_INTERVAL;
    this.transportResync = true;
  }
  recoverTransport() {
    this.transportResync = false;
    const reliable = new Set(this.net.isHost ? ["L", "K", "A", "Z"] : ["H", "R", "Q", "B", "V"]);
    const replay = this.recentGroups.filter(group => reliable.has(group.type)).map(group => ({...group, offset: 0}));
    this.outbox = replay.concat(this.outbox.filter(group => group.type !== "D" && group.type !== "P").map(group => ({...group, offset: 0})));
    this.recentGroups.length = 0;
    this.forgetBases();
    this.displayBases.clear();
    this.metrics.resyncs++;
    if (this.net.isHost) this.publishBaseline();
    else { this.needsResync = true; this.resyncActive = false; this.lastResync = -Infinity; }
  }
  requestBaseline() {
    this.needsResync = true;
    if (!this.net.isHost && !this.resyncActive) { this.displayBases.clear(); this.resyncActive = true; }
    if (!this.connectionReady || this.net.isHost || this.now() < this.retryAt || this.now() - this.lastResync < RETRY_INTERVAL) return;
    if (this.wire({t: "R", gen: this.gen, p: 1}, "host", "R")) {
      this.lastResync = this.now();
      this.metrics.resyncs++;
    }
  }
  expireChunks() {
    for (const [key, assembly] of this.assemblies) if (this.now() - assembly.at > 10) {
      this.assemblies.delete(key);
      this.metrics.expiredChunks++;
      if (!this.net.isHost) this.needsResync = true;
    }
  }
  publish() {
    if (!this.net.isHost || this.closedReason !== null) return;
    this.wire({
      t: "L", phase: this.phase, gen: this.gen, epoch: this.epoch, v: ++this.revision,
      setupDeadline: this.setupDeadline, obstacleCoverage: this.obstacleCoverage,
      obstacleSeed: this.obstacleSeed, obstacles: this.obstacles,
      checkpointCount: this.checkpointCount, checkpoints: this.checkpoints, rockRemoval: this.rockRemoval,
      seats: simulationCopy(this.seats), winner: this.winner, until: this.rounds.until,
      T: this.phase === "lobby" ? 0 : this.hostT()
    }, "all", "L");
    this.ui.on("state", this);
  }
  addSeat(pid, name, bot = false) {
    if (this.seats.length >= MAX_SEATS) return null;
    const used = new Set(this.seats.map(player => player.seat));
    let seat = 1;
    while (used.has(seat)) seat++;
    const player = {seat, pid: bot ? null : pid, name, color: SEAT_COLORS[seat - 1], bot,
      level: bot ? "normal" : null, out: null, place: null, sentByType: {}};
    this.seats.push(player);
    this.seats.sort((a, b) => a.seat - b.seat);
    return player;
  }
  addBot() {
    if (!this.net.isHost || this.phase !== "lobby") return;
    const names = new Set(this.seats.map(player => player.name));
    if (this.addSeat(null, BOT_NAMES.find(name => !names.has(name)) || "Bot", true)) this.publish();
  }
  // A bot's difficulty, set by the host in the lobby: Easy, Normal, Hard.
  cycleBot(seatNo) {
    if (!this.net.isHost || this.phase !== "lobby") return;
    const seat = this.seats.find(player => player.seat === seatNo && player.bot);
    if (!seat) return;
    seat.level = BOT_LEVELS[(BOT_LEVELS.indexOf(botLevel(seat.level)) + 1) % BOT_LEVELS.length];
    this.publish();
  }
  // The host's choices on the setup card of AppFold Games.
  setRules({coverage, checkpointCount, rockRemoval, solo}) {
    if (!this.net.isHost || this.phase !== "lobby") return;
    if (coverage !== undefined) this.obstacleCoverage = safeObstacleCoverage(coverage);
    if (checkpointCount !== undefined) this.checkpointCount = safeCheckpointCount(checkpointCount);
    if (rockRemoval !== undefined) this.rockRemoval = !!rockRemoval;
    if (solo !== undefined) this.solo = !!solo;
    this.publish();
  }
  removeBot() {
    if (!this.net.isHost || this.phase !== "lobby") return;
    const player = [...this.seats].reverse().find(seat => seat.bot);
    if (player) { this.seats = this.seats.filter(seat => seat !== player); this.publish(); }
  }
  onJoin(player) {
    const existing = this.seats.find(seat => seat.pid === player.id);
    if (!this.net.secureSeats && existing && existing.disconnected) {
      if (existing.bot) existing.ready = false;
      existing.bot = false;
      existing.disconnected = false;
      existing.name = player.username || existing.name.replace(/ \(bot\)$/, "");
      this.botFields.delete(existing.seat);
      this.pilots.delete(existing.seat);
      this.syncOwnField();
    } else if (this.phase === "lobby" && !existing && !this.claimedSeat(player.userId)) {
      if (this.seats.length >= MAX_SEATS) {
        const bot = [...this.seats].reverse().find(seat => seat.bot);
        if (bot) this.seats = this.seats.filter(seat => seat !== bot);
      }
      this.addSeat(player.id, player.username || "Player " + player.id);
    }
    this.publishBaseline(player.id);
  }
  identify(resume = this.seated || this.net.identity?.resume) {
    this.identifiedAt = this.now();
    if (this.net.identity) this.wire({t: "H", token: this.net.identity.token, resume: !!resume, version: this.version, ...this.net.games && this.gen > 0 && {playing: true}}, "host", "H");
    else this.wire({t: "R", gen: this.gen}, "host");
  }
  // Goes with every whole copy of the game, so a player whose question was lost
  // still hears that the seat is theirs. The relay vouches for the player number.
  confirmSeats(target) {
    if (!this.net.secureSeats) return;
    for (const player of this.net.players) {
      if (player.id === this.net.me || target !== "all" && player.id !== target) continue;
      const seat = this.seats.find(seat => seat.pid === player.id && !seat.bot);
      if (!seat || this.seatClaims.get(seat.seat)?.userId !== player.userId) continue;
      // Asked by the player itself, so its line is back.
      if (target !== "all") seat.disconnected = false;
      if (seat.disconnected) continue;
      this.wire({t: "Z", error: null, seat: seat.seat, lastIntent: this.lastIntent.get(player.id) || 0}, player.id, "Z");
    }
  }
  // A seat goes by its player's AppFold account, which the relay vouches for: the
  // same account has it again from any tab or device, under any player number.
  claimedSeat(userId) {
    const claim = userId && [...this.seatClaims].find(([, claim]) => claim.userId === userId);
    return claim ? this.seatOf(claim[0]) : null;
  }
  receiveIdentity(message, sender) {
    const player = this.net.players.find(player => player.id === sender);
    if (!player?.userId || this.closedReason !== null) return;
    // This page opened again after the match began, and the arenas went with the old one.
    if (message.playing && this.phase === "lobby") {
      this.net.finish([]);
      this.close("host-gone");
      return;
    }
    let seat = this.claimedSeat(player.userId);
    const returning = !!seat;
    let error = null;
    if (!seat) {
      seat = this.seats.find(other => other.pid === sender && !other.bot);
      if (seat && this.seatClaims.has(seat.seat)) {
        // The number passed to somebody else. The seat waits for its own player.
        seat.pid = null;
        seat.disconnected = true;
        seat = null;
        this.publish();
      }
      // A line that dropped in the lobby gave its seat up.
      if (!seat && this.phase === "lobby") {
        this.onJoin(player);
        seat = this.seats.find(other => other.pid === sender && !other.bot);
      }
    }
    if (message.resume && (!seat || !["lobby", "count", "play"].includes(this.phase))) error = "Your previous game has ended or your seat is no longer available.";
    // Tabs from before the check send no version. Whoever is playing already stays.
    else if (!returning && (Number(message.version) || 0) < this.version) error = "Your game is an older version than the host's. Reload the page, then join again.";
    if (!error && seat) {
      const oldPid = seat.pid;
      this.seatClaims.set(seat.seat, {userId: player.userId});
      seat.pid = sender;
      if (seat.bot) seat.ready = false;
      seat.bot = false;
      seat.disconnected = false;
      seat.exited = false;
      seat.name = player.username || seat.name.replace(/ \(bot\)$/, "");
      this.botFields.delete(seat.seat);
      this.pilots.delete(seat.seat);
      if (oldPid !== sender) {
        this.lastIntent.delete(sender), this.missedIntents.delete(sender);
        // A host whose own seat moved goes on hosting, and watches.
        if (oldPid !== this.net.me && this.net.players.some(other => other.id === oldPid && other.userId === player.userId))
          this.wire({t: "Z", error: "You went on playing in another tab or on another device. Press Reconnect to play here.", moved: true, seat: null, lastIntent: 0}, oldPid);
      }
      this.syncOwnField();
      this.publishBaseline(sender);
      return;
    }
    this.wire({t: "Z", error, seat: null, lastIntent: this.lastIntent.get(sender) || 0}, sender);
  }
  onLeave(player) {
    this.snapshotBases.delete(player.id);
    this.peers.delete(player.id);
    const seat = this.seats.find(seat => seat.pid === player.id && !seat.bot);
    if (!seat) return;
    if (this.phase === "lobby" || this.phase === "end") {
      this.seats = this.seats.filter(other => other !== seat);
      this.seatClaims.delete(seat.seat);
    }
    else if (seat.out === null) {
      seat.disconnected = true;
      this.pilots.delete(seat.seat);
      this.botFields.delete(seat.seat);
      if (seat.exited) {
        seat.bot = true;
        seat.level = "normal";
        seat.name += " (bot)";
        this.adoptBot(seat);
      }
    }
    this.publish();
    this.publishCheckpoint();
  }
  makeField(seat, readOnly = false) {
    const field = new Field(seat, {seed: this.obstacleSeed + seat, obstacles: this.obstacles, checkpoints: this.checkpoints, rockRemoval: this.rockRemoval, readOnly, launch: readOnly ? null : (units, trained) => this.launches.push([seat, units, trained]),
      events: readOnly ? null : (event, payload) => {
        if (this.net.isHost && seat === this.mySeat) this.ui.on("event", [event, payload, seat, field.eventSequence, true, field.T]);
      }});
    return field;
  }
  syncOwnField() {
    const previous = this.field, seat = this.mySeat;
    if (this.net.isHost) this.field = this.authoritativeFields.get(seat) || null;
    else if (seat === null) this.field = null;
    else if (!this.field || this.field.id !== seat || !this.field.readOnly) this.field = this.makeField(seat, true);
    if (this.field !== previous) this.ui.on("field", this.field);
  }
  newField() { this.syncOwnField(); }
  start() {
    if (!this.net.isHost || this.phase !== "lobby" || !this.seats.length || this.closedReason !== null) return;
    this.gen++;
    this.resetGeneration();
    this.phase = "count";
    this.winner = null;
    this.setupDeadline = performance.timeOrigin + performance.now() + SETUP_SECONDS * 1000;
    this.obstacleSeed = 1 + Math.floor(Math.random() * 2147483646);
    this.obstacles = matchObstacles(this.obstacleSeed, this.obstacleCoverage / 100);
    this.checkpoints = matchCheckpoints(this.obstacleSeed, this.obstacles, this.checkpointCount);
    this.clock.off = -SETUP_SECONDS - this.now();
    for (const seat of this.seats) {
      seat.out = seat.place = null;
      seat.ready = false;
      seat.sentByType = {};
      this.authoritativeFields.set(seat.seat, this.makeField(seat.seat));
      if (seat.bot) this.adoptBot(seat);
    }
    this.syncOwnField();
    this.publishBaseline();
  }
  backToLobby() {
    if (!this.net.isHost || this.closedReason !== null) return;
    this.phase = "lobby";
    this.winner = null;
    this.setupDeadline = null;
    this.resetGeneration();
    this.ui.on("field", null);
    this.seats = this.seats.filter(seat => !seat.name.endsWith(" (bot)"));
    for (const seat of this.seatClaims.keys()) if (!this.seatOf(seat)) this.seatClaims.delete(seat);
    for (const seat of this.seats) seat.out = seat.place = null;
    for (const player of this.net.players) {
      if (this.seats.some(seat => seat.pid === player.id) || this.claimedSeat(player.userId)) continue;
      const seat = this.addSeat(player.id, player.username || "Player " + player.id);
      if (seat && player.userId) this.seatClaims.set(seat.seat, {userId: player.userId});
    }
    this.publish();
  }
  // Everyone is ready before the building time is over: the clock jumps to 0:00.
  skipSetup() { this.setupDeadline += this.hostT() * 1000; }
  validCell(c, r) { return Number.isInteger(c) && Number.isInteger(r) && c >= 0 && c < 11 && r >= 0 && r < 15; }
  actionError(seat, action, field = this.authoritativeFields.get(seat)) {
    if (this.closedReason !== null) return "game ended";
    if (this.handingOff) return "host changing";
    if (!["count", "play"].includes(this.phase)) return "not now";
    if (!this.alive(seat)) return "you are out";
    if (!field || field.dead) return "you are out";
    if (action.op === "send") {
      if (!known(UNITS, action.k)) return "unknown unit";
      if (!this.seats.some(other => other.seat !== seat && this.alive(other.seat) && !this.authoritativeFields.get(other.seat)?.dead)) return "no opponents left";
      return field.whyNotSend(action.k);
    }
    if (action.op === "unsend") return field.outbox.some(([key]) => key === action.k) ? null : "not in the wave";
    if (action.op === "arrange") return field.whyNotArrange(action);
    if (action.op === "mark") return field.whyNotMark(action.marks);
    if (action.op === "clear") return field.outbox.length ? null : "no wave to clear";
    if (action.op === "repeat") return field.lastWave.length ? field.lastWave.every(([key]) => field.whyNotSend(key)) ? field.whyNotSend(field.lastWave[0][0]) : null : "no wave sent yet";
    if (action.op === "train") return field.whyNotTrain(action.k);
    if (action.op === "research") return field.whyNotResearch(action.k);
    if (action.op === "ready") return typeof action.value !== "boolean" ? "invalid ready" : action.rd !== field.round ? "the wave has set out" : !this.solo && field.round > 1 ? "the next wave comes by itself" : field.left ? "clear your board first" : null;
    if (action.op === "pilot") return typeof action.value === "boolean" || typeof action.value === "number" && Number.isFinite(action.value) && action.value >= 0 && action.value <= 1 ? null : "invalid autopilot";
    if (!["build", "upgrade", "sell"].includes(action.op)) return "unknown action";
    if (!this.validCell(action.c, action.r)) return "off the field";
    if (action.op === "build") {
      if (!known(TOWERS, action.k) && action.k !== "rockRemover") return "unknown tower";
      if (!buildSpec(action.k)) return "unknown tower";
      return field.whyNot(action.c, action.r, action.k);
    }
    const tower = field.towers.get(action.r * 11 + action.c);
    if (!tower) return "no tower there";
    return action.op === "upgrade" ? field.whyNotUpgrade(tower) : null;
  }
  applyAction(seat, action) {
    const error = this.actionError(seat, action);
    if (error) return error;
    const field = this.authoritativeFields.get(seat);
    if (action.op === "send") field.queueUnit(action.k);
    else if (action.op === "unsend") field.unqueueUnit(action.k, action.i);
    else if (action.op === "arrange") field.arrangeWave(action);
    else if (action.op === "mark") field.markSpells(action.marks);
    else if (action.op === "repeat") field.repeatWave();
    else if (action.op === "clear") field.clearWave();
    else if (action.op === "train") field.train(action.k);
    else if (action.op === "research") field.research(action.k);
    else if (action.op === "build") field.build(action.c, action.r, action.k);
    else if (action.op === "upgrade") field.upgrade(action.c, action.r);
    else if (action.op === "sell") field.sell(action.c, action.r);
    else if (action.op === "ready") this.seatOf(seat).ready = action.value;
    else if (action.op === "pilot") {
      if (!action.value) this.pilots.delete(seat), this.seatOf(seat).ready = false;
      else this.pilots.set(seat, new Bot(field, {level: "normal", seed: 3 + seat * 13}));
    }
    return null;
  }
  // The boards that count for the round: everyone still in the game.
  get living() { return this.seats.filter(seat => seat.out === null && this.authoritativeFields.get(seat.seat)?.dead === false); }
  // Bots and players who lost their connection hold nobody up, but only a player who
  // is there can call the wave early.
  everyoneReady(living) {
    return living.every(seat => seat.ready || seat.disconnected) &&
      living.some(seat => seat.ready && !seat.bot && !seat.disconnected && !this.pilots.has(seat.seat));
  }
  stepRounds(T) {
    // After the building time only a solo player calls the waves.
    const living = this.living, until = this.rounds.until, calls = this.solo || T < 0;
    let changed = false;
    if (calls) for (const seat of living) {
      const bot = this.controller(seat);
      if (bot && !!seat.ready !== bot.ready) seat.ready = bot.ready, changed = true;
    }
    if (this.rounds.step(T, living.map(seat => this.authoritativeFields.get(seat.seat)), calls && this.everyoneReady(living))) {
      for (const seat of living) seat.ready = false;
      this.deliverWaves();
      this.broadcastFields(false);
    }
    if (changed || this.rounds.until !== until) this.publish();
  }
  controller(seat) { return seat.disconnected && !seat.exited ? null : this.botFields.get(seat.seat)?.bot || this.pilots.get(seat.seat); }
  // Where the round stands, for the screen: when the wave sets out (null while one is
  // fought), who is ready, and the boards that are not clear yet.
  get stage() {
    const left = seat => (this.net.isHost ? this.authoritativeFields.get(seat)?.left : this.snaps.get(seat)?.cur.cl) || 0;
    const living = this.seats.filter(seat => seat.out === null), here = living.filter(seat => !seat.disconnected);
    return {until: this.rounds.until, ready: !!this.seatOf(this.mySeat)?.ready, playing: this.alive(this.mySeat),
      players: here.length, readyPlayers: here.filter(seat => seat.ready).length,
      fighting: living.map(seat => ({name: seat.name, left: left(seat.seat)})).filter(board => board.left)};
  }
  // Waves whose round has ended walk to everyone else still in the game. All
  // arenas have reached the same moment when this runs.
  deliverWaves() {
    for (const [seat, units, trained] of this.launches.splice(0)) {
      const sentByType = this.seatOf(seat).sentByType ||= {};
      for (const [key, count] of units) sentByType[key] = (sentByType[key] || 0) + count * packSize(key, trained);
      for (const other of this.seats) if (other.seat !== seat && this.alive(other.seat)) this.authoritativeFields.get(other.seat)?.receiveWave(units, seat, undefined, trained);
    }
    const field = this.solo && this.authoritativeFields.get(this.mySeat);
    while (field && this.soloRound < field.round) {
      const {units, trained} = soloWave(this.soloRound++);
      field.receiveWave(units, 0, undefined, trained);
    }
  }
  route(seat, key) {
    if (!this.net.isHost) return "not host";
    const error = this.applyAction(seat, {op: "send", k: key});
    if (!error) this.broadcastFields(false);
    return error;
  }
  submit(op, values) {
    if (this.closedReason !== null) return "game ended";
    if (!this.transportReady) {
      if (!(this.now() - this.waitingSince >= UNANSWERED_SECONDS)) return "reconnecting - please wait";
      return this.connectionReady ? "the host is not answering - reload the page, then press Reconnect" : "your connection is down - check your internet";
    }
    if (!["count", "play"].includes(this.phase) || !this.field || !this.alive(this.mySeat)) return "not now";
    if (this.pendingIntents.size >= MAX_PENDING) return "too many pending actions";
    const action = {t: "I", gen: this.gen, id: ++this.intentId, seat: this.mySeat, op, ...values};
    if (this.net.isHost) return this.receiveIntent(action, this.net.me);
    this.pendingIntents.set(action.id, action);
    this.intentRetries.set(action.id, this.now());
    if (!this.wire(action, "host", "I:" + action.id)) { this.pendingIntents.delete(action.id); this.intentRetries.delete(action.id); return "too many pending actions"; }
    this.predict(action);
    return null;
  }
  // What you build or send shows at once, when the host's rules allow it on what this
  // player last saw. The host still decides.
  predict(action) {
    if (!["build", "upgrade", "sell", "send", "unsend", "arrange", "mark", "repeat", "clear", "train", "research"].includes(action.op) || !this.field?.readOnly) return;
    if (this.actionError(this.mySeat, action, this.field)) return;
    const tower = this.field.towers.get(action.r * 11 + action.c);
    const prediction = {...action, type: tower?.type, lvl: tower?.lvl, since: this.now(), T: null};
    if (this.field.predict(prediction)) this.predictions.set(action.id, prediction);
  }
  // The snapshot holding the result normally comes just before the answer; until
  // it is here, the action stays predicted.
  settlePrediction(message) {
    const prediction = this.predictions.get(message.id);
    if (!prediction) return;
    if (message.error) this.predictions.delete(message.id);
    else { prediction.T = message.T; prediction.after = message.n ?? null; prediction.since = this.now(); }
    this.mirrorOwn();
  }
  mirrorOwn() {
    const stored = this.snaps.get(this.mySeat);
    if (!stored || !this.field?.readOnly) return;
    this.field.applySnapshot(stored.cur, stored.towers);
    for (const [id, prediction] of this.predictions) {
      if (prediction.T !== null && (prediction.after === null ? stored.cur.T >= prediction.T : stored.seq > prediction.after) || !this.pendingIntents.has(id) && this.now() - prediction.since > 8) this.predictions.delete(id);
      else this.field.predict(prediction);
    }
  }
  // Recent positions of an arena for smooth drawing. The host records its own
  // at every simulation step; everything else is known from snapshots.
  track(seat) {
    return this.net.isHost && seat === this.mySeat ? this.ownTrack : this.snaps.get(seat)?.track;
  }
  recordOwn() {
    if (this.field && !this.field.readOnly) this.ownTrack.push(this.field.T, this.now(), this.field.creepRows(), this.field.shotRows());
  }
  build(c, r, k) { return this.submit("build", {c, r, k}); }
  upgrade(c, r) { return this.submit("upgrade", {c, r}); }
  research(k) { return this.submit("research", {k}); }
  train(k) { return this.submit("train", {k}); }
  sell(c, r) { return this.submit("sell", {c, r}); }
  send(k) { return this.submit("send", {k}); }
  unsend(k, i) { return this.submit("unsend", {k, i}); }
  arrangeWave(at, unit, change) { return this.submit("arrange", {...change, at, unit}); }
  markSpells(marks) { return this.submit("mark", {marks}); }
  repeatWave() { return this.submit("repeat", {}); }
  clearWave() { return this.submit("clear", {}); }
  setReady(value) { return this.submit("ready", {value, rd: this.field?.round}); }
  receiveIntent(action, sender) {
    const cached = this.intentReplies.get(sender)?.get(action.id);
    if (action.retry && cached && cached.epoch === this.epoch && action.gen === this.gen && action.seat === cached.seat) {
      this.wire(cached, sender);
      return cached.error;
    }
    let error = null, consumed = false;
    const last = this.lastIntent.get(sender) || 0, missed = this.missedIntents.get(sender) || new Set();
    const seat = this.seats.find(seat => seat.pid === sender && !seat.bot);
    if (action.gen !== this.gen) error = "stale generation";
    else if (!Number.isSafeInteger(action.id) || action.id < 1) error = "invalid action id";
    else if (!seat || seat.disconnected || action.seat !== seat.seat || this.net.secureSeats && this.claimedSeat(this.net.players.find(player => player.id === sender)?.userId) !== seat) error = "not your seat";
    else if (action.id <= last && !(action.retry && missed.delete(action.id))) error = "duplicate or stale action";
    else {
      // Invalid actions consume their id too; they can never be replayed later.
      this.lastIntent.set(sender, Math.max(last, action.id));
      for (let id = Math.max(last + 1, action.id - MAX_PENDING); id < action.id; id++) missed.add(id);
      while (missed.size > MAX_PENDING) missed.delete(missed.values().next().value);
      this.missedIntents.set(sender, missed);
      consumed = true;
      error = this.applyAction(seat.seat, action);
    }
    // An action sends only what changed. Its recovery state follows in the next
    // periodic checkpoint: a full copy of every arena per build, upgrade and
    // send blocked the queue, and the acknowledgement behind it. Losing the host
    // within that second undoes the action and its cost together.
    const before = this.sequence;
    // `n`: every update numbered above it holds the result.
    const result = {t: "A", gen: this.gen, epoch: this.epoch, id: action.id, seat: seat?.seat ?? null,
      op: action.op, error, T: this.hostT(), n: before, checkpoint: null};
    if (consumed) {
      const replies = this.intentReplies.get(sender) || new Map();
      replies.set(action.id, result);
      if (replies.size > 120) replies.delete(replies.keys().next().value);
      this.intentReplies.set(sender, replies);
    }
    if (sender === this.net.me) this.ui.on("action", result);
    else this.wire(result, sender);
    // The answer goes first, so the player knows which update holds the result.
    if (!error) { this.broadcastFields(false); this.publish(); }
    if (error && sender !== this.net.me && seat) this.broadcastFields(true, sender);
    return error;
  }
  checkOut(seat, snapshot) {
    const player = this.seatOf(seat);
    if (!player || player.out !== null || !snapshot.d) return;
    const T = this.authoritativeFields.get(seat)?.diedAt ?? this.hostT();
    player.out = T;
    player.place = this.seats.filter(seat => seat.out === null).length + 1;
    const living = this.seats.filter(seat => seat.out === null);
    if (living.length <= 1 || this.humansIn() === 0 && this.seats.some(seat => !seat.bot)) {
      living.sort((a, b) => (this.authoritativeFields.get(b.seat)?.lives || 0) - (this.authoritativeFields.get(a.seat)?.lives || 0));
      for (const [index, seat] of living.entries()) {
        seat.place = index + 1;
        if (living.length > 1) seat.out = T;
      }
      this.winner = this.solo ? null : living[0]?.seat ?? seat;
      this.phase = "end";
      this.pendingIntents.clear();
      this.predictions.clear();
    }
    this.publish();
    this.broadcastFields(true);
    this.publishCheckpoint();
  }
  // One update for one player: what changed since the last one in the arenas they
  // see. The transport is ordered and reliable, so what was sent will arrive,
  // or a missing update shows as a gap and the player asks for a whole one.
  // Queueing more than the connection carries only makes everything later, so
  // the answers decide how often to send. `arenas` holds each arena twice: as its own
  // player sees it, and as everyone else does.
  updatePeer(id, arenas, complete = false) {
    const now = this.now(), peer = this.peers.get(id);
    if (!complete && (now < peer.nextAt - .005 || this.outbox.some(group => group.target === id && group.type === "P"))) return;
    const oldest = peer.sentAt.values().next().value;
    if (!complete && oldest !== undefined) {
      if (now - oldest > 4) this.restartPeer(id);
      else if (now - oldest > (peer.best ?? .3) + .6) return;
    }
    const {bases, copy, copyDue} = this.peers.get(id);
    const own = this.seats.find(seat => seat.pid === id && !seat.bot)?.seat;
    const away = complete || now - peer.awayAt >= AWAY_INTERVAL;
    const sequence = ++this.sequence, updates = [], next = new Map(bases);
    for (const [seat, views] of arenas) {
      const snapshot = seat === own ? views.own : views.others;
      const seen = seat === own || seat === (peer.watched ?? own) || own === undefined;
      const base = bases.get(seat);
      if (!seen && !away && base) continue;
      const shown = seen ? snapshot : {...snapshot, sh: [], ev: (snapshot.ev || []).filter(event => !SHOWN_EVENTS.has(event[2]))};
      const packed = packArena(base?.s, shown);
      updates.push([seat, base?.seq || 0, packed]);
      // Exactly what the player will hold, rounding included.
      next.set(seat, {seq: sequence, s: unpackArena(base?.s, packed)});
    }
    const message = {t: "P", gen: this.gen, epoch: this.epoch, seq: sequence, b: updates};
    // Which orders this update holds, in case the answer to one is lost.
    if (this.lastIntent.has(id)) message.i = [this.lastIntent.get(id), ...this.missedIntents.get(id) || []];
    const part = this.nextRecoveryPart(this.peers.get(id), now, PACKET - bytes(message));
    if (part) message.k = part;
    if (!updates.length && !part) return;
    if (!this.wire(message, id)) { this.restartPeer(id); return; }
    const sent = this.peers.get(id);
    // Sending can fail at once and restart this player's updates.
    if (sent.bases !== bases) return;
    sent.bases = next;
    sent.sentAt.set(sequence, now);
    sent.nextAt = Math.max(now, Math.min(now, sent.nextAt) + sent.interval);
    if (away) sent.awayAt = now;
    this.metrics.deltas++;
  }
  // The recovery copy goes along in small parts, so it never holds up play.
  nextRecoveryPart(peer, now, room) {
    if (!peer.copy && peer.copyDue && (now - peer.copyAt >= RECOVERY_INTERVAL || this.checkpoint?.phase !== peer.copyPhase) && this.checkpoint?.fields.length && this.checkpoint.epoch === this.epoch) {
      peer.copyDue = false;
      peer.copyAt = now;
      peer.copyPhase = this.checkpoint.phase;
      peer.copy = {seq: this.checkpoint.seq, text: packText(this.slimCheckpoint()), at: 0};
    }
    const copy = peer.copy;
    if (!copy) return null;
    // Play goes first on a connection that is full.
    if (peer.interval > SNAP_INTERVAL && ++peer.held % 4) return null;
    const size = Math.max(RECOVERY_PART[0], Math.min(RECOVERY_PART[1], room));
    const part = [copy.seq, copy.at, copy.text.length, copy.text.slice(copy.at, copy.at + size)];
    copy.at += size;
    if (copy.at >= copy.text.length) peer.copy = null;
    return part;
  }
  receivedUpdate(id, message) {
    const peer = this.peers.get(id), at = peer?.sentAt.get(message.seq);
    if (at === undefined) return;
    if (message.w === null || Number.isInteger(message.w)) peer.watched = message.w;
    for (const sequence of peer.sentAt.keys()) if (sequence <= message.seq) peer.sentAt.delete(sequence);
    const trip = this.now() - at;
    // The best trip creeps up, so a connection that became slower is learnt.
    peer.best = Math.min(trip, (peer.best ?? trip) + .001);
    // A lost packet holds up a few updates. Only when none of the last ones came
    // through quickly is more being sent than the connection carries.
    peer.trips.push(trip);
    if (peer.trips.length > 10) peer.trips.shift();
    peer.interval = Math.min(...peer.trips) > peer.best + .1 ? Math.min(MAX_UPDATE_INTERVAL, peer.interval * 1.06) : Math.max(SNAP_INTERVAL, peer.interval * .97);
  }
  humansIn() { return this.seats.filter(seat => !seat.bot && seat.out === null).length; }
  adoptBot(seat, saved = null) {
    const field = this.authoritativeFields.get(seat.seat);
    if (!field) return;
    const bot = new Bot(field, {level: seat.level, seed: 11 + seat.seat * 7 + this.gen});
    if (saved) bot.restore(saved);
    this.botFields.set(seat.seat, {field, bot});
  }
  controllerState(bot) {
    return bot.state();
  }
  publishCheckpoint(target = "all", actionBarrier = false) {
    if (!this.net.isHost || this.closedReason !== null || !this.authoritativeFields.size) return;
    const checkpoint = {
      t: "K", gen: this.gen, epoch: this.epoch, seq: ++this.sequence, T: this.hostT(),
      phase: this.phase, winner: this.winner, seats: simulationCopy(this.seats), until: this.rounds.until, since: this.rounds.since,
      setupDeadline: this.setupDeadline, obstacleSeed: this.obstacleSeed,
      obstacleCoverage: this.obstacleCoverage, obstacles: this.obstacles,
      checkpointCount: this.checkpointCount, checkpoints: this.checkpoints, rockRemoval: this.rockRemoval,
      fields: [...this.authoritativeFields].map(([seat, field]) => [seat, field.snapshot(true, true)]),
      intents: [...this.lastIntent],
      bots: [...this.botFields].map(([seat, controller]) => [seat, this.controllerState(controller.bot)]),
      pilots: [...this.pilots].map(([seat, bot]) => [seat, this.controllerState(bot)]),
      claims: [...this.seatClaims]
    };
    this.checkpoint = checkpoint;
    this.checkpointSequence = checkpoint.seq;
    this.lastCheckpoint = this.now();
    const others = this.net.players.filter(player => player.id !== this.net.me && (target === "all" || player.id === target));
    // While handing over there is nothing left to keep fluent: send it whole.
    const packed = this.handingOff ? [] : others.filter(player => this.peers.has(player.id));
    for (const {id} of packed) this.peers.get(id).copyDue = true;
    if (this.handingOff) for (const {id} of others.filter(player => this.peers.has(player.id))) {
      this.wire({t: "K", gen: this.gen, epoch: this.epoch, seq: checkpoint.seq, z: packText(this.slimCheckpoint())}, id, "K");
    }
    const older = others.filter(player => !this.peers.has(player.id));
    if (!older.length) return;
    // An acknowledgement must never overtake its covering recovery state when
    // periodic updates are coalesced behind a busy transport.
    if (older.length === others.length) this.wire(checkpoint, target, actionBarrier ? null : "K");
    else for (const {id} of older) this.wire(checkpoint, id, actionBarrier ? null : "K");
  }
  // Recovery reads the arena from `full`; the rest of a snapshot is for drawing.
  slimCheckpoint() {
    const {fields, t, ...others} = this.checkpoint;
    return {...others, fields: fields.map(([seat, {tw, c, sh, ev, vfx, full, ...snapshot}]) =>
      [seat, {...snapshot, full: {...full, visualEvents: []}}])};
  }
  publishBaseline(target = "all") {
    if (target === "all") this.forgetBases();
    else {
      this.snapshotBases.delete(target);
      if (this.peers.has(target)) this.restartPeer(target);
    }
    this.confirmSeats(target);
    this.publish();
    this.broadcastFields(true, target);
    this.publishCheckpoint();
  }
  broadcastFields(complete = false, target = "all") {
    if (!this.net.isHost || this.closedReason !== null) return;
    let cost = 0;
    const everyone = this.net.players.filter(player => player.id !== this.net.me && (target === "all" || player.id === target));
    const recipients = everyone.filter(player => !this.peers.has(player.id)), arenas = new Map();
    for (const [seat, field] of this.authoritativeFields) {
      const own = field.snapshot(true), others = publicSnapshot(own);
      this.takeSnap(seat, seat === this.mySeat ? own : others, ++this.sequence);
      arenas.set(seat, {own, others});
      for (const recipient of recipients) {
        const snapshot = this.seatOf(seat)?.pid === recipient.id ? own : others;
        const full = {t: "F", gen: this.gen, epoch: this.epoch, seq: this.sequence, seat, s: snapshot};
        let bases = this.snapshotBases.get(recipient.id);
        if (!bases) { bases = new Map(); this.snapshotBases.set(recipient.id, bases); }
        const base = bases.get(seat), key = "F:" + seat;
        if (!base || !base.ack || this.now() - base.at >= BASELINE_INTERVAL) {
          if (!complete && base && !base.ack && (this.now() - base.at < RETRY_INTERVAL ||
            this.outbox.some(group => group.target === recipient.id && group.key === key))) continue;
          if (this.wire(full, recipient.id, key)) {
            bases.set(seat, {seq: full.seq, s: simulationCopy(snapshot), at: this.now(), ack: false});
            this.metrics.fullSnapshots++;
            cost += this.lastPacketCount;
          }
        } else {
          const delta = {t: "D", gen: this.gen, epoch: this.epoch, seq: this.sequence, seat, base: base.seq,
            ...snapshotDelta(base.s, snapshot)};
          if (!complete && bytes(delta) < bytes(full)) {
            if (this.wire(delta, recipient.id, key)) {
              this.metrics.deltas++;
              this.metrics.deltaBytesSaved += bytes(full) - bytes(delta);
              cost += this.lastPacketCount;
            }
          } else if (this.wire({...full, baseline: false}, recipient.id, key)) {
            this.metrics.fullSnapshots++;
            cost += this.lastPacketCount;
          }
        }
      }
    }
    this.snapshotInterval = Math.max(SNAP_INTERVAL, cost / 120);
    for (const {id} of everyone) if (this.peers.has(id)) this.updatePeer(id, arenas, complete);
  }
  becomeHost() {
    if (this.closedReason !== null) return;
    // Nobody is left to ask for this seat.
    this.confirmed = true;
    this.transportReady = this.connectionReady;
    if (this.transportReady) this.waitingSince = null;
    const checkpoint = this.checkpoint;
    this.pendingIntents.clear();
    this.predictions.clear();
    this.pendingReplies.clear();
    this.outbox.length = 0;
    this.assemblies.clear();
    this.incomingRates.clear();
    this.forgetBases();
    this.displayBases.clear();
    this.recentGroups.length = 0;
    if (!this.authoritativeFields.size && ["count", "play", "end"].includes(this.phase)) {
      if (!checkpoint || checkpoint.gen !== this.gen) {
        // Never invent empty arenas from compact display snapshots.
        return;
      }
      this.phase = checkpoint.phase;
      this.seats = simulationCopy(checkpoint.seats);
      this.winner = checkpoint.winner;
      this.rounds.until = checkpoint.until ?? null;
      this.rounds.since = checkpoint.since ?? 0;
      this.setupDeadline = checkpoint.setupDeadline;
      this.obstacles = checkpoint.obstacles || [];
      this.obstacleSeed = checkpoint.obstacleSeed;
      this.obstacleCoverage = safeObstacleCoverage(checkpoint.obstacleCoverage);
      this.checkpointCount = safeCheckpointCount(checkpoint.checkpointCount);
      this.checkpoints = checkpoint.checkpoints || [];
      this.rockRemoval = !!checkpoint.rockRemoval;
      if (this.clock.off === null) this.setClock(checkpoint.T);
      this.lastIntent = new Map(checkpoint.intents || []);
      this.missedIntents.clear();
      this.seatClaims = new Map(checkpoint.claims || []);
      for (const [seat, snapshot] of checkpoint.fields) {
        const field = this.makeField(seat);
        field.restore(snapshot);
        this.authoritativeFields.set(seat, field);
      }
      for (const seat of this.seats) if (seat.bot) this.adoptBot(seat, new Map(checkpoint.bots || []).get(seat.seat));
      for (const [seat, saved] of checkpoint.pilots || []) {
        const bot = new Bot(this.authoritativeFields.get(seat));
        bot.restore(saved);
        this.pilots.set(seat, bot);
      }
    }
    this.epoch = Math.max(this.epoch, checkpoint?.epoch || 0) + 1;
    this.sequence = Math.max(this.sequence, checkpoint?.seq || 0);
    this.revision = Math.max(this.revision, this.lastRevision);
    // A new authority may restore an older checkpoint. Old display sequences
    // and timestamps must not reject its baseline until simulation catches up.
    this.snaps.clear();
    this.sentTv.clear();
    this.receivedStreams.clear();
    this.syncOwnField();
    const own = this.seatOf(this.mySeat);
    if (own) own.disconnected = false;
    const present = new Set(this.net.players.map(player => player.id));
    for (const seat of this.seats) if (!seat.bot && !present.has(seat.pid)) this.onLeave({id: seat.pid});
    this.publishBaseline();
  }
  onHostLeft() {
    if (this.closedReason !== null) return;
    this.pendingIntents.clear();
    this.predictions.clear();
    this.pendingReplies.clear();
    this.outbox.length = 0;
    this.forgetBases();
    this.displayBases.clear();
    this.recentGroups.length = 0;
    if (this.net.games) {
      // Nobody takes over: the match waits for its host, or the relay closes it.
      this.confirmed = this.transportReady = false;
      this.needsResync = true;
      this.waitingSince ??= this.now();
      return;
    }
    const candidate = this.net.players.map(player => player.id).filter(id => id !== this.net.hostId).sort((a, b) => String(a).localeCompare(String(b), undefined, {numeric: true}))[0];
    if (candidate === this.net.me) this.net.claimHost();
    else setTimeout(() => {
      if (this.closedReason === null && !this.net.hostId) this.net.claimHost();
    }, 2500 + Math.random() * 1500);
  }
  async handOff() {
    if (!this.net.isHost || this.net.local || this.net.games || this.closedReason !== null) return;
    const next = this.net.players.map(player => player.id).filter(id => id !== this.net.me).sort((a, b) => String(a).localeCompare(String(b), undefined, {numeric: true}))[0];
    if (next === undefined || this.handingOff) return;
    this.handingOff = true;
    this.publishBaseline();
    // Finish the fresh checkpoint before changing the SDK's host.
    const fresh = this.checkpointSequence;
    const deadline = this.now() + 10;
    let retry = this.now() + 3;
    while ((this.outbox.length || (this.checkpointAcknowledgements.get(next) || -1) < fresh) && this.closedReason === null && this.net.isHost) {
      if (this.now() >= deadline || !this.net.players.some(player => player.id === next)) {
        this.handingOff = false;
        return;
      }
      await new Promise(resolve => setTimeout(resolve, 25));
      this.flush();
      if (this.now() >= retry && !this.outbox.length) {
        this.publishCheckpoint(next);
        retry = this.now() + 3;
      }
    }
    if (this.closedReason === null && this.net.isHost) this.net.handoff(next);
    this.handingOff = false;
  }
  receiveChunk(message, sender) {
    const now = this.now();
    this.expireChunks();
    if ((!Number.isSafeInteger(message.gen) || message.gen < this.gen || message.gen > this.gen && message.stream !== "L") ||
      message.epoch < this.epoch || !Number.isSafeInteger(message.id) || message.id < 1 ||
      !Number.isInteger(message.part) || !Number.isInteger(message.total) || message.part < 0 ||
      message.part >= message.total || message.total > 1024 || typeof message.data !== "string" ||
      bytes(message) > MAX_MESSAGE || typeof message.stream !== "string") return;
    const stream = sender + ":" + message.gen + ":" + message.epoch + ":" + message.stream;
    if (message.id <= (this.receivedStreams.get(stream) || 0)) return;
    const key = stream + ":" + message.id;
    let assembly = this.assemblies.get(key);
    if (!assembly) {
      if (this.assemblies.size >= 16) return;
      assembly = {at: now, total: message.total, parts: new Map(), size: 0};
      this.assemblies.set(key, assembly);
    }
    if (assembly.total !== message.total || assembly.parts.has(message.part)) return;
    assembly.parts.set(message.part, message.data);
    assembly.size += bytes(message.data);
    if (assembly.size > 4 * 1024 * 1024) { this.assemblies.delete(key); return; }
    if (assembly.parts.size !== assembly.total) return;
    this.assemblies.delete(key);
    const text = Array.from({length: assembly.total}, (_, index) => assembly.parts.get(index)).join("");
    try {
      const payload = JSON.parse(text);
      if (payload.gen !== message.gen || (payload.epoch ?? 0) !== message.epoch || !["F", "D", "P", "K", "L"].includes(payload.t)) return;
      this.receivedStreams.set(stream, message.id);
      for (const other of this.assemblies.keys()) if (other.startsWith(stream + ":")) this.assemblies.delete(other);
      this.onMessage(payload, sender, true);
    } catch {}
  }
  onMessage(message, sender, assembled = false) {
    if (this.closedReason !== null || !message || typeof message !== "object") return;
    const host = this.net.isHost;
    if (hostMessages.has(message.t) && sender !== (host ? this.net.me : this.net.hostId)) return;
    // A host's SDK echo must never replace any authoritative arena or clock.
    if (host && hostMessages.has(message.t)) return;
    if (!assembled && bytes(message) > MAX_MESSAGE) return;
    if (!host && ["F", "D", "P", "K", "C", "X"].includes(message.t) && !(message.t === "X" && message.stream === "L") &&
      Number.isSafeInteger(message.gen) && (message.gen > this.gen || message.gen === this.gen && message.epoch > this.epoch)) {
      this.requestBaseline();
      return;
    }
    if (host && sender !== this.net.me) {
      const times = (this.incomingRates.get(sender) || []).filter(time => this.now() - time < 1);
      if (times.length >= 60) return;
      times.push(this.now());
      this.incomingRates.set(sender, times);
    }
    if (message.t === "I") { if (host) this.receiveIntent(message, sender); return; }
    if (message.t === "H") { if (host && this.net.secureSeats) this.receiveIdentity(message, sender); return; }
    if (message.t === "Q") {
      if (host) {
        const seat = this.seats.find(other => other.pid === sender);
        if (seat) { seat.exited = true; this.publishCheckpoint(); }
      }
      return;
    }
    if (message.t === "Z") {
      this.transportReady = !message.error;
      this.confirmed = true;
      this.waitingSince = null;
      if (!message.error && message.seat !== null) this.seated = true;
      this.intentId = Math.max(this.intentId, message.lastIntent || 0);
      this.ui.on("identity", message);
      return;
    }
    if (message.t === "B") {
      if (host && message.gen === this.gen && message.epoch === this.epoch && Number.isSafeInteger(message.seq) && message.seq <= this.checkpointSequence &&
        this.net.players.some(player => player.id === sender)) {
        this.checkpointAcknowledgements.set(sender, Math.max(this.checkpointAcknowledgements.get(sender) || -1, message.seq));
      }
      return;
    }
    if (message.t === "S") {
      if (host && message.gen === this.gen && message.epoch === this.epoch) this.receivedUpdate(sender, message);
      return;
    }
    if (message.t === "V") {
      if (host && message.p === 1 && message.gen === this.gen && message.epoch === this.epoch && !this.peers.has(sender) &&
        this.net.players.some(player => player.id === sender)) this.restartPeer(sender);
      const base = this.snapshotBases.get(sender)?.get(message.seat);
      if (host && message.gen === this.gen && message.epoch === this.epoch && base?.seq === message.seq) base.ack = true;
      return;
    }
    if (message.t === "R") {
      if (host && this.net.players.some(player => player.id === sender)) {
        if (message.p === 1) this.restartPeer(sender); else this.peers.delete(sender);
        this.publishBaseline(sender);
      }
      return;
    }
    // Legacy client f snapshots, u sends and U receipts are not authoritative.
    if (message.t === "f" || message.t === "u" || message.t === "U") return;
    if (message.t === "X") { this.receiveChunk(message, sender); return; }
    if (message.t === "L") {
      // The host's page opened again without this match: say so.
      if (this.net.games && message.phase === "lobby" && this.gen > 0) return this.identify();
      if (!Number.isSafeInteger(message.gen) || message.gen < this.gen || (message.epoch ?? 0) < this.epoch) return;
      const changed = message.gen !== this.gen;
      const changedHost = (message.epoch ?? 0) !== this.epoch;
      if (!changed && (message.epoch ?? 0) === this.epoch && (message.v ?? 0) <= this.lastRevision) return;
      if (changed || message.phase === "lobby" && this.phase !== "lobby") this.resetGeneration();
      if (changedHost) {
        this.pendingIntents.clear();
        this.predictions.clear();
        this.pendingReplies.clear();
        this.resyncActive = false;
        this.assemblies.clear();
        this.receivedStreams.clear();
        this.lastClockSequence = -1;
        this.snaps.clear();
        this.displayBases.clear();
        this.forgetBases();
        this.recentGroups.length = 0;
        this.field = null;
        this.ownEventSequence = new Map(this.checkpoint?.fields || []).get(this.mySeat)?.full?.eventSequence || 0;
        this.ui.on("field", null);
      }
      if (this.authoritativeFields.size) {
        this.ownEventSequence = this.field?.eventSequence || 0;
        this.authoritativeFields.clear();
        this.botFields.clear();
        this.pilots.clear();
      }
      this.gen = message.gen;
      this.epoch = message.epoch ?? 0;
      this.lastRevision = message.v ?? 0;
      this.obstacleCoverage = safeObstacleCoverage(message.obstacleCoverage);
      this.checkpointCount = safeCheckpointCount(message.checkpointCount);
      this.checkpoints = message.checkpoints || [];
      this.rockRemoval = !!message.rockRemoval;
      this.setupDeadline = message.setupDeadline ?? null;
      this.obstacleSeed = message.obstacleSeed ?? null;
      this.obstacles = message.obstacles || [];
      this.phase = message.phase;
      this.seats = simulationCopy(message.seats);
      this.winner = message.winner;
      this.rounds.until = message.until ?? null;
      if (!["count", "play"].includes(this.phase) || this.mySeat !== null && !this.alive(this.mySeat)) {
        this.pendingIntents.clear();
        this.predictions.clear();
        this.outbox = this.outbox.filter(group => group.packets[0]?.t !== "I");
      }
      if (this.phase !== "lobby") this.setClock(message.T);
      if (["count", "play", "end"].includes(this.phase)) this.syncOwnField();
      else if (this.field) { this.field = null; this.ui.on("field", null); }
      this.intentId = Math.max(this.intentId, new Map(this.checkpoint?.intents || []).get(this.net.me) || 0);
      this.ui.on("state", this);
      if (this.phase === "lobby") this.resyncActive = false;
      this.needsResync = this.resyncActive || ["count", "play", "end"].includes(this.phase) &&
        this.seats.some(seat => !this.displayBases.has(seat.seat));
      return;
    }
    if (message.gen !== this.gen || (message.epoch ?? 0) !== this.epoch) return;
    if (message.t === "C") {
      if ((message.seq ?? 0) <= this.lastClockSequence) return;
      this.lastClockSequence = message.seq ?? 0;
      this.setClock(message.T);
      return;
    }
    if (message.t === "A") {
      if (message.seat !== this.mySeat) return;
      if (!message.error && Number.isSafeInteger(message.checkpoint) && message.checkpoint > this.checkpointSequence) {
        this.pendingReplies.set(message.id, message);
        this.requestBaseline();
        return;
      }
      this.pendingReplies.delete(message.id);
      this.pendingIntents.delete(message.id);
      this.intentRetries.delete(message.id);
      this.settlePrediction(message);
      this.ui.on("action", message);
      return;
    }
    if (message.t === "F") {
      if (!this.seatOf(message.seat) || !message.s || !Number.isFinite(message.s.T) ||
        !Number.isSafeInteger(message.seq) || message.seq < 1) return;
      if (message.baseline !== false) {
        const previous = this.displayBases.get(message.seat);
        if (!previous || message.seq > previous.seq) this.displayBases.set(message.seat, {seq: message.seq, s: simulationCopy(message.s)});
        if ((this.displayBases.get(message.seat)?.seq) === message.seq) {
          this.wire({t: "V", gen: this.gen, epoch: this.epoch, seat: message.seat, seq: message.seq, p: 1}, "host", "V:" + message.seat);
        }
      }
      this.needsResync = this.seats.some(seat => !this.displayBases.has(seat.seat));
      if (!this.needsResync) this.resyncActive = false;
      this.takeSnap(message.seat, message.s, message.seq ?? 0);
      return;
    }
    if (message.t === "P") {
      this.receiveUpdate(message, sender);
      return;
    }
    if (message.t === "D") {
      if (!this.seatOf(message.seat) || !Number.isSafeInteger(message.seq) || message.seq <= (this.snaps.get(message.seat)?.seq || 0)) return;
      const base = this.displayBases.get(message.seat);
      if (!base || base.seq !== message.base || message.seq <= message.base) {
        this.metrics.missingBaselines++;
        this.displayBases.delete(message.seat);
        this.requestBaseline();
        return;
      }
      try {
        const snapshot = applyDelta(base.s, message);
        if (!Number.isFinite(snapshot.T)) throw new Error("Invalid delta time");
        this.takeSnap(message.seat, snapshot, message.seq);
      } catch {
        this.metrics.missingBaselines++;
        this.displayBases.delete(message.seat);
        this.requestBaseline();
      }
      return;
    }
    if (message.t === "K") {
      if (typeof message.z === "string") {
        try { message = {...unpackText(message.z), t: "K", packed: true}; } catch { return; }
        if (message.gen !== this.gen || message.epoch !== this.epoch) return;
      }
      if (!Number.isSafeInteger(message.seq) || message.seq <= this.checkpointSequence || !Array.isArray(message.fields)) return;
      if (message.fields.some(([, snapshot]) => !snapshot.full)) return;
      this.checkpoint = simulationCopy(message);
      this.seatClaims = new Map(message.claims || []);
      this.checkpointSequence = message.seq;
      this.intentId = Math.max(this.intentId, new Map(message.intents || []).get(this.net.me) || 0);
      this.wire({t: "B", gen: this.gen, epoch: this.epoch, seq: message.seq}, "host", "B");
      for (const reply of [...this.pendingReplies.values()]) if (reply.checkpoint <= message.seq) this.onMessage(reply, sender, true);
      if (this.seats.some(seat => !this.displayBases.has(seat.seat))) this.requestBaseline();
      else if (message.phase === "end" && !message.packed && message.fields.some(([seat, {full, ...snapshot}]) => !equal(this.snaps.get(seat)?.cur, seat === this.mySeat ? snapshot : publicSnapshot(snapshot)))) this.requestBaseline();
    }
  }
  receiveUpdate(message, sender) {
    if (!Number.isSafeInteger(message.seq) || !Array.isArray(message.b)) return;
    // Answered before anything else: this is what the host measures.
    this.wire({t: "S", gen: this.gen, epoch: this.epoch, seq: message.seq, w: this.watched}, "host", "S");
    const [answered = 0, ...missed] = Array.isArray(message.i) ? message.i : [];
    for (const [id, prediction] of this.predictions) {
      if (prediction.T === null && id <= answered && !missed.includes(id)) prediction.T = 0, prediction.after = message.seq - 1;
    }
    let missing = false;
    for (const [seat, from, packed] of message.b) {
      if (!this.seatOf(seat)) continue;
      const base = this.displayBases.get(seat);
      if (message.seq <= (this.snaps.get(seat)?.seq || 0)) continue;
      try {
        if (from && base?.seq !== from) throw new Error("Missing update");
        const snapshot = unpackArena(from ? base.s : null, packed);
        this.displayBases.set(seat, {seq: message.seq, s: snapshot});
        this.takeSnap(seat, snapshot, message.seq);
      } catch {
        missing = true;
        this.metrics.missingBaselines++;
        this.displayBases.delete(seat);
      }
    }
    this.needsResync = this.seats.some(seat => !this.displayBases.has(seat.seat));
    if (!this.needsResync) this.resyncActive = false;
    if (missing) this.requestBaseline();
    if (Array.isArray(message.k)) this.receiveRecoveryPart(message.k, sender);
  }
  receiveRecoveryPart([sequence, at, total, text], sender) {
    if (!Number.isSafeInteger(sequence) || typeof text !== "string" || !(total <= 4 * 1024 * 1024)) return;
    if (at === 0) this.recovery = {sequence, text: ""};
    const copy = this.recovery;
    // A part went missing; the next copy starts over.
    if (!copy || copy.sequence !== sequence || copy.text.length !== at) { this.recovery = null; return; }
    copy.text += text;
    if (copy.text.length < total) return;
    this.recovery = null;
    this.onMessage({t: "K", gen: this.gen, epoch: this.epoch, z: copy.text}, sender, true);
  }
  takeSnap(seat, snapshot, sequence = 0) {
    let stored = this.snaps.get(seat);
    if (stored && (snapshot.T < stored.cur.T || sequence <= stored.seq && sequence !== 0)) return;
    if (stored) {
      stored.prev = stored.cur;
      stored.prevAt = stored.at;
      stored.cur = snapshot;
      stored.at = this.now();
      stored.seq = sequence;
    } else {
      stored = {cur: snapshot, prev: null, at: this.now(), prevAt: 0, towers: null, seq: sequence, track: new ArenaTrack()};
      this.snaps.set(seat, stored);
    }
    if (snapshot.tw) stored.towers = snapshot.tw;
    stored.track.push(snapshot.T, this.now(), snapshot.c || [], snapshot.sh || []);
    const player = this.seatOf(seat);
    if (!this.net.isHost && seat === this.mySeat) {
      this.syncOwnField();
      this.mirrorOwn();
      for (const [id, time, event, payload] of snapshot.ev || []) if (id > this.ownEventSequence) {
        this.ownEventSequence = id;
        this.ui.on("event", [event, payload, seat, id, snapshot.T - time <= .8, time]);
        if (event === "incoming") this.ui.on("send", {to: seat, from: payload.from, k: payload.kind, T: snapshot.T, gen: this.gen});
      }
    }
    this.ui.on("snap", seat);
  }
  // Every arena stands still while the host's own page did.
  waitForHost() {
    const now = this.now(), gap = now - (this.lastTick ?? now);
    this.lastTick = now;
    if (!this.net.games || !this.net.isHost || gap < AWAY_SECONDS || !["count", "play"].includes(this.phase)) return;
    this.stopClock(gap);
    this.publish();
  }
  // Once, after everyone has been sent how it ended.
  sayFinished() {
    if (!this.net.games || this.finished) return;
    this.endedAt ??= this.now();
    if (!this.connectionReady || this.outbox.length && this.now() - this.endedAt < FINISH_SECONDS) return;
    const winner = this.seatOf(this.winner);
    this.finished = this.net.finish(winner && !winner.bot ? [winner.pid] : []);
  }
  tick() {
    if (this.closedReason !== null || this.pausedAt !== null) return;
    this.waitForHost();
    this.expireChunks();
    this.flush();
    if (!this.net.isHost) {
      if (!this.confirmed && this.connectionReady && this.now() - this.identifiedAt >= IDENTIFY_INTERVAL) this.identify();
      if (this.needsResync || this.pendingReplies.size || ["count", "play", "end"].includes(this.phase) &&
        this.seats.some(seat => !this.displayBases.has(seat.seat))) this.requestBaseline();
      if (this.transportReady && this.connectionReady && this.now() >= this.retryAt) for (const [id, action] of this.pendingIntents) {
        if (this.now() - (this.intentRetries.get(id) ?? -Infinity) >= RETRY_INTERVAL &&
          !this.outbox.some(group => group.key === "I:" + id)) {
          if (this.wire({...action, retry: true}, "host", "I:" + id)) this.intentRetries.set(id, this.now());
        }
      }
    }
    if (this.net.isHost && this.phase === "end") {
      for (const player of this.net.players) if (this.peers.get(player.id)?.copy || this.peers.get(player.id)?.copyDue) this.updatePeer(player.id, new Map());
      this.sayFinished();
    }
    if (!["count", "play"].includes(this.phase)) return;
    if (!this.net.isHost) {
      this.T = this.hostT();
      // Autopilot is a host controller, never a guest simulation.
      if (this.field && this.autopilot !== this.sentPilot) {
        const previous = this.sentPilot;
        this.sentPilot = this.autopilot;
        if (this.autopilot || previous) this.submit("pilot", {value: this.autopilot});
      }
      return;
    }
    if (this.handingOff) return;
    if (this.phase === "count" && this.hostT() < 0 && this.everyoneReady(this.living)) this.skipSetup();
    const now = this.now(), T = this.T = this.hostT();
    if (this.phase === "count" && T >= 0) {
      this.clock.off = T - now;
      this.phase = "play";
      this.broadcastFields(true);
      this.publish();
      this.publishCheckpoint("all", true);
    }
    if (now - this.lastClock >= 0.5) {
      this.lastClock = now;
      this.wire({t: "C", gen: this.gen, epoch: this.epoch, seq: ++this.sequence, T}, "all", "C");
    }
    if (this.field && this.autopilot !== this.sentPilot) {
      this.sentPilot = this.autopilot;
      this.applyAction(this.mySeat, {op: "pilot", value: this.autopilot});
    }
    for (const [seat, field] of this.authoritativeFields) {
      if (!this.alive(seat) || field.dead) {
        if (field.dead && this.phase === "play") this.checkOut(seat, {d: 1});
        continue;
      }
      if (T >= 0) field.advance(T);
      if (field.dead) { this.checkOut(seat, {d: 1}); continue; }
      const player = this.seatOf(seat);
      const bot = this.controller(player);
      if (bot) {
        const send = key => this.applyAction(seat, {op: "send", k: key}) === null;
        const rivals = [...this.authoritativeFields.values()].filter(other => other !== field && !other.dead);
        if (T < 0) bot.prepare(send, rivals);
        else if (this.phase === "play") bot.think(send, rivals);
      }
    }
    if (this.phase !== "end") this.stepRounds(T);
    this.recordOwn();
    if (now - this.lastSnap >= (this.snapshotInterval || SNAP_INTERVAL) || this.phase === "end") {
      this.lastSnap = now;
      this.snapN++;
      this.broadcastFields(false);
    }
    if (now - this.lastCheckpoint >= CHECKPOINT_INTERVAL || this.phase === "end") this.publishCheckpoint();
  }
};
