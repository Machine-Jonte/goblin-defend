// What a player orders for the wave they are putting together: which group walks where,
// how long one waits before it sets out, and what an orc or a troll is there for. The queue
// is a list of groups [unit, count, orders]; orders ({job, wait, spot, land}) are left out when
// there are none.
import { UNITS, WAVE_GAP } from "./config.js";

// A group can wait this much longer at a time, and all of a wave together no more than
// WAVE_WAIT, so that no round drags on.
export const WAIT_STEP = 2;
export const WAVE_WAIT = 20;
// An orc walks by itself, guards one unit of the wave and takes the damage for it, or brings
// a plank to lay over mud.
export const GUARDED = ["shaman", "troll", "goblin"];
export const JOBS = [...GUARDED, "plank"];
// A troll walks by itself or throws goblins over the towers (throws.js), from `spot` [c, r] to
// `land`. Without them it finds the best throw itself.
export const jobsOf = unit => unit === "orc" ? JOBS : unit === "troll" ? ["throw"] : [];
// How close together, in tiles, a guard and its unit set out.
const PAIR_GAP = .45;

export const ordersOf = entry => entry?.[2] || {};
export const waveWait = queue => queue.reduce((sum, entry) => sum + (ordersOf(entry).wait || 0), 0);
export const queueEntry = (unit, count, { job, wait, spot, land } = {}) =>
  job || wait ? [unit, count, { ...(job && { job }), ...(wait && { wait }), ...(job === "throw" && spot && { spot: [...spot], ...(land && { land: [...land] }) }) }] : [unit, count];
const sameJob = (one, other) => one.job === other.job && String([one.spot, one.land]) === String([other.spot, other.land]);
const isSpot = spot => Array.isArray(spot) && spot.length === 2 && spot.every(Number.isInteger) && spot[0] >= 0 && spot[0] < 11 && spot[1] >= 0 && spot[1] < 15;

// Neighbours of a kind with the same job become one group, unless the later one waits.
// Tells where the group at `at` is afterwards.
export function joinGroups(queue, at = 0) {
  for (let i = queue.length - 1; i > 0; i--) {
    const [before, group] = [queue[i - 1], queue[i]];
    if (before[0] !== group[0] || !sameJob(ordersOf(before), ordersOf(group)) || ordersOf(group).wait) continue;
    before[1] += group[1];
    queue.splice(i, 1);
    if (i <= at) at--;
  }
  return at;
}
// `at` is a group's place and `unit` what is expected there; `to` is where it should go
// instead, `job` (with `spot` and `land`) and `wait` what it should do. Only what is given changes. Jobs
// are given to one orc or troll at a time: it leaves its group, which walks on behind it. `arrange` returns the
// place of the group afterwards.
export function whyNotArrange(queue, { at, unit, to, job, wait, spot, land }) {
  if (!Number.isInteger(at) || queue[at]?.[0] !== unit) return "not in the wave";
  if (to !== undefined && !(Number.isInteger(to) && to >= 0 && to < queue.length)) return "no such place in the wave";
  if (job !== undefined && job !== null && !jobsOf(unit).includes(job)) return "it cannot do that";
  if (spot !== undefined && spot !== null && !(job === "throw" && isSpot(spot))) return "it cannot throw there";
  if (land !== undefined && land !== null && !(spot && isSpot(land))) return "it cannot throw there";
  if (wait !== undefined) {
    if (!Number.isInteger(wait) || wait < 0 || wait % WAIT_STEP) return "invalid wait";
    if (waveWait(queue) - (ordersOf(queue[at]).wait || 0) + wait > WAVE_WAIT) return `a wave can wait ${WAVE_WAIT}s in all`;
  }
  return null;
}
export function arrange(queue, { at, to = at, job, wait, spot, land }) {
  let [[unit, count, now = {}]] = queue.splice(at, 1);
  if (job !== undefined && count > 1 && !sameJob({ job: job || undefined, spot: spot || undefined, land: land || undefined }, now)) queue.splice(at, 0, queueEntry(unit, count - 1, { job: now.job, spot: now.spot, land: now.land })), count = 1;
  queue.splice(to, 0, queueEntry(unit, count, { ...now, ...(job !== undefined && { job, spot, land }), ...(wait !== undefined && { wait }) }));
  return joinGroups(queue, to);
}

// About how many seconds a group needs to come out, its wait included.
export const marchTime = ([unit, count, { wait = 0 } = {}]) => wait + count * UNITS[unit].n * WAVE_GAP * (UNITS[unit].close ?? 1) / UNITS[unit].speed;

// Everything in the queue in the order it comes out: [{spec, gap, wait}], where `gap` is how
// many seconds it needs to get out of the way and `wait` what comes before it on top.
// `specsOf(unit)` are the creatures of one unit bought. Each guard joins the first unit of
// its kind that has none, walks out with it, and one left over walks by itself.
export function marchingOrder(queue, specsOf, nextPair) {
  const bought = queue.flatMap(([unit, count, { job, wait = 0, spot, land, marks } = {}]) =>
    Array.from({ length: count }, (_, n) => ({ unit, job, spot, land, marks: unit === "shaman" && marks, wait: n ? 0 : wait, specs: specsOf(unit) })));
  const guards = new Set();
  for (const one of bought) {
    if (one.job === "plank") one.specs[0].plank = true;
    if (one.marks) one.specs[0].spell.marks = one.marks;
    if (one.job === "throw") one.specs[0].throwAt = one.spot || "best";
    if (one.job === "throw" && one.land) one.specs[0].landAt = one.land;
    const ward = GUARDED.includes(one.job) && bought.find(other => other.unit === one.job && !other.guard);
    if (ward) ward.guard = one, ward.wait += one.wait, guards.add(one);
  }
  return bought.filter(one => !guards.has(one)).flatMap(({ unit, wait, specs, guard }) => {
    const room = WAVE_GAP * (UNITS[unit].close ?? 1);
    if (!guard) return specs.map((spec, i) => ({ spec, gap: room / spec.speed, wait: i ? 0 : wait }));
    const pair = nextPair(), pace = Math.min(specs[0].speed, guard.specs[0].speed);
    const group = specs.map(spec => ({ ...spec, ward: pair }));
    // In front of one creature, in the middle of a pack.
    group.splice(group.length >> 1, 0, { ...guard.specs[0], guards: pair });
    return group.map((spec, i) => ({ spec, gap: (i < group.length - 1 ? PAIR_GAP : room) / pace, wait: i ? 0 : wait }));
  });
}
