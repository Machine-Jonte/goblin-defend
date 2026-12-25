// The small form of an arena update, and of a recovery copy. A late wave has a
// hundred creatures that all move in every update; as JSON rows they alone fill
// a poor mobile connection. Here a walking creature costs about five bytes.
import { snapshotDelta, applyDelta } from "./delta.js";
import { eventLifetime, hpPercent } from "../rules/field.js";

// A drawn shot, see field.js.
const SHOT_KEYS = ["id", "kind", "type", "lvl", "x", "y", "sx", "sy", "tx", "ty", "done"];
// Shots, firing and impacts name the tower instead of repeating its type,
// level and place, as long as it still stands there unchanged.
const towersByCell = snapshot => new Map((snapshot.tw || []).map(([c, r, type, lvl]) => [r * 11 + c, {c, r, type, lvl}]));
function towerCell(towers, {type, lvl}, x, y) {
  const cell = Math.floor(y) * 11 + Math.floor(x), tower = towers.get(cell);
  return tower && tower.type === type && tower.lvl === lvl && tower.c + .5 === x && tower.r + .5 === y ? cell : null;
}

class Writer {
  constructor() { this.text = ""; }
  byte(value) { this.text += String.fromCharCode(value); }
  // Signed whole numbers: one byte to 63, two to 8191.
  int(value) {
    let rest = value < 0 ? -value * 2 - 1 : value * 2;
    while (rest > 127) { this.byte(rest % 128 | 128); rest = Math.floor(rest / 128); }
    this.byte(rest);
  }
  done() { return btoa(this.text); }
}
class Reader {
  constructor(text) { this.text = atob(text); this.at = 0; }
  byte() {
    if (this.at >= this.text.length) throw new Error("Short update");
    return this.text.charCodeAt(this.at++);
  }
  more() { return this.at < this.text.length; }
  int() {
    let value = 0, scale = 1, part;
    do { part = this.byte(); value += (part & 127) * scale; scale *= 128; } while (part & 128);
    return value % 2 ? -(value + 1) / 2 : value / 2;
  }
}
const GONE = 128;
const whole = (value, scale) => Math.round(value * scale);
// A creature row is [x, y, unit, hp%, dying, id, tileC, tileR, hp, maxHp, status, look].

function packCreeps(before, rows) {
  const now = new Map(rows.map(row => [row[5], row])), out = new Writer();
  for (const old of before) {
    const row = now.get(old[5]);
    if (!row || row[2] !== old[2] || row[9] !== old[9]) { out.byte(GONE); continue; }
    now.delete(old[5]);
    const dx = whole(row[0], 1000) - whole(old[0], 1000), dy = whole(row[1], 1000) - whole(old[1], 1000);
    const hp = whole(row[8], 10) - whole(old[8], 10), tile = row[6] !== old[6] || row[7] !== old[7];
    out.byte((dx ? 1 : 0) | (dy ? 2 : 0) | (hp ? 4 : 0) | (tile ? 8 : 0) | (row[4] ? 16 : 0) | (row[10] !== old[10] ? 32 : 0));
    if (dx) out.int(dx);
    if (dy) out.int(dy);
    if (hp) out.int(hp);
    if (tile) { out.int(row[6] - old[6]); out.int(row[7] - old[7]); }
    if (row[10] !== old[10]) out.int(row[10] || 0);
  }
  // The percentage follows from the last two.
  return [out.done(), [...now.values()].map(([x, y, unit, , dying, id, c, r, hp, maxHp, status = 0, look = 0]) => [x, y, unit, dying, id, c, r, hp, maxHp, status, look])];
}
function unpackCreeps(before, [text, added]) {
  const input = new Reader(text), rows = [];
  for (const old of before) {
    const flags = input.byte();
    if (flags & GONE) continue;
    const row = old.slice();
    if (flags & 1) row[0] = (whole(old[0], 1000) + input.int()) / 1000;
    if (flags & 2) row[1] = (whole(old[1], 1000) + input.int()) / 1000;
    if (flags & 4) { row[8] = (whole(old[8], 10) + input.int()) / 10; row[3] = hpPercent(row[8], row[9]); }
    if (flags & 8) { row[6] += input.int(); row[7] += input.int(); }
    row[4] = flags & 16 ? 1 : 0;
    if (flags & 32) row[10] = input.int();
    rows.push(row);
  }
  for (const [x, y, unit, dying, id, c, r, hp, maxHp, status = 0, look = 0] of added) rows.push([x, y, unit, hpPercent(hp, maxHp), dying, id, c, r, hp, maxHp, status, look]);
  return rows;
}
const cut = value => typeof value === "number" ? Math.round(value * 100) / 100 : value ?? null;
// Where a shot is and, while it follows a creature, where it is going.
const SHOT_MOVES = ["x", "y", "tx", "ty"], SHOT_FIXED = SHOT_KEYS.filter(key => !SHOT_MOVES.includes(key));
function packShots(before, shots, towers) {
  const now = new Map(shots.map(shot => [shot.id, shot])), out = new Writer();
  for (const old of before) {
    const shot = now.get(old.id);
    if (!shot || SHOT_FIXED.some(key => cut(shot[key]) !== cut(old[key])) ||
      SHOT_MOVES.some(key => !Number.isFinite(shot[key]) || !Number.isFinite(old[key]))) { out.byte(GONE); continue; }
    now.delete(old.id);
    const steps = SHOT_MOVES.map(key => whole(shot[key], 100) - whole(old[key], 100));
    out.byte(steps.reduce((flags, step, index) => step ? flags | 1 << index : flags, 0));
    for (const step of steps) if (step) out.int(step);
  }
  return [out.done(), [...now.values()].map(shot => {
    const cell = shot.done === false ? towerCell(towers, shot, shot.sx, shot.sy) : null;
    return cell === null ? SHOT_KEYS.map(key => cut(shot[key])) : [shot.id, shot.kind, cell, ...SHOT_MOVES.map(key => cut(shot[key]))];
  })];
}
function unpackShots(before, [text, added], towers) {
  const input = new Reader(text), shots = [];
  for (const old of before) {
    const flags = input.byte();
    if (flags & GONE) continue;
    const shot = {...old};
    SHOT_MOVES.forEach((key, index) => { if (flags & 1 << index) shot[key] = (whole(old[key], 100) + input.int()) / 100; });
    shots.push(shot);
  }
  for (const values of added) {
    const shot = {};
    if (values.length < SHOT_KEYS.length) {
      const [id, kind, cell, x, y, tx, ty] = values, {type, lvl, c, r} = towers.get(cell);
      shots.push({id, kind, type, lvl, x, y, sx: c + .5, sy: r + .5, tx, ty, done: false});
      continue;
    }
    SHOT_KEYS.forEach((key, index) => { if (values[index] !== null) shot[key] = values[index]; });
    shots.push(shot);
  }
  return shots;
}
// Everything arrives and in order, so an event is sent once and the receiver
// keeps it for as long as the host would have repeated it. A full arena fires
// some hundred times a second: those are packed.
function packEvents(before, events, T, towers) {
  const last = before.length ? before.at(-1)[0] : 0, out = new Writer(), others = [];
  let previous = last;
  for (const [id, time, kind, payload] of events) {
    if (id <= last) continue;
    const age = whole(T - time, 1000);
    const cell = kind === "fire" ? towerCell(towers, payload, payload.c + .5, payload.r + .5) :
      kind === "hit" ? towerCell(towers, payload, payload.sx, payload.sy) : null;
    if (cell === null) { others.push([id, age, kind, payload]); continue; }
    out.int(id - previous);
    previous = id;
    out.int(age);
    out.int(kind === "fire" ? -cell - 1 : cell);
    if (kind === "fire") out.int(whole(payload.aim, 100));
    else { out.int(whole(payload.x, 100)); out.int(whole(payload.y, 100)); }
  }
  return [last, out.done(), others];
}
function unpackEvents(before, [last, text, others], T, towers) {
  const added = others.map(([id, age, kind, payload]) => [id, age, kind, payload]), input = new Reader(text);
  for (let id = last; input.more();) {
    id += input.int();
    const age = input.int(), code = input.int(), cell = code < 0 ? -code - 1 : code;
    const {type, lvl, c, r} = towers.get(cell);
    added.push(code < 0 ? [id, age, "fire", {type, c, r, aim: input.int() / 100, lvl}] :
      [id, age, "hit", {type, lvl, x: input.int() / 100, y: input.int() / 100, sx: c + .5, sy: r + .5}]);
  }
  added.sort((a, b) => a[0] - b[0]);
  return before.filter(([, time, kind]) => T - time <= eventLifetime(kind))
    .concat(added.map(([id, age, ...event]) => [id, Math.round(T * 1000 - age) / 1000, ...event]));
}
const rest = ({c, sh, ev, vfx, ...others}) => others;

// `base` is what the receiver already has of this arena, or null.
export function packArena(base, snapshot) {
  // Rounded up: a player may hold the exact time from a plain update already,
  // and never goes back.
  const before = base || {}, T = Math.ceil(snapshot.T * 1000 - 1e-6) / 1000, towers = towersByCell(snapshot);
  const packed = snapshotDelta(rest(before), {...rest(snapshot), T});
  packed.c = packCreeps(before.c || [], snapshot.c || []);
  packed.h = packShots(before.sh || [], snapshot.sh || [], towers);
  packed.e = packEvents(before.ev || [], snapshot.ev || [], T, towers);
  return packed;
}
export function unpackArena(base, packed) {
  const before = base || {}, snapshot = applyDelta(rest(before), packed);
  if (!Number.isFinite(snapshot.T)) throw new Error("Invalid update time");
  const towers = towersByCell(snapshot);
  snapshot.c = unpackCreeps(before.c || [], packed.c);
  snapshot.sh = unpackShots(before.sh || [], packed.h, towers);
  snapshot.ev = unpackEvents(before.ev || [], packed.e, snapshot.T, towers);
  return snapshot;
}

// Plain data, smaller: lists of like objects by column, repeats counted,
// numbers to four decimals. Readable JSON, nothing binary.
const ABSENT = "~";
const plain = value => value !== null && typeof value === "object" && !Array.isArray(value);
export function packData(value) {
  if (typeof value === "number") return Number.isInteger(value) ? value : Math.round(value * 1e4) / 1e4;
  if (Array.isArray(value)) {
    if (value.length > 1 && value.every(plain)) {
      const keys = [...new Set(value.flatMap(row => Object.keys(row)))];
      return {"$": keys, n: value.length, c: keys.map(key => packData(value.map(row => row[key] === undefined ? ABSENT : row[key])))};
    }
    const items = value.map(packData);
    if (items.length < 3) return items;
    const texts = items.map(item => JSON.stringify(item)), runs = [];
    for (let i = 0; i < items.length; i++) if (i && texts[i] === texts[i - 1]) runs[runs.length - 1]++; else runs.push(items[i], 1);
    return runs.length < items.length ? {"=": runs} : items;
  }
  if (!plain(value)) return value;
  return Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined).map(([key, item]) => [key, packData(item)]));
}
export function unpackData(value) {
  if (Array.isArray(value)) return value.map(unpackData);
  if (!plain(value)) return value;
  if (value["="]) {
    const items = [];
    for (let i = 0; i < value["="].length; i += 2) {
      if (value["="][i + 1] > 1e5) throw new Error("Invalid count");
      for (let n = 0; n < value["="][i + 1]; n++) items.push(unpackData(value["="][i]));
    }
    return items;
  }
  if (value.$) {
    if (!(value.n <= 1e5)) throw new Error("Invalid count");
    const columns = value.c.map(unpackData);
    return Array.from({length: value.n}, (_, index) => {
      const row = {};
      value.$.forEach((key, column) => { if (columns[column][index] !== ABSENT) row[key] = columns[column][index]; });
      return row;
    });
  }
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, unpackData(item)]));
}
// Text that travels inside a JSON string: quotes swapped, so none need escaping.
const swapQuotes = text => text.replace(/["']/g, quote => quote === "\"" ? "'" : "\"");
export const packText = value => swapQuotes(JSON.stringify(packData(value)));
export const unpackText = text => unpackData(JSON.parse(swapQuotes(text)));
