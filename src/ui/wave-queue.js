// The wave a player is putting together: its groups in the order they set out. Dragging a
// group moves it (on touch after holding it a moment, so that the row can still be swiped);
// tapping one opens what it can be told to do.
import { SEND_KEPT, UNITS } from "../rules/config.js";
import { GUARDED, WAIT_STEP, WAVE_WAIT, arrange, jobsOf, ordersOf, waveWait, whyNotArrange } from "../rules/orders.js";
import { goblinWait } from "../rules/throws.js";
import { spellsOf } from "../rules/marks.js";
import { SPELLS, SPELL_COST, SPELL_KEYS, lookOf, packSize } from "../rules/training.js";
import { unitFace } from "../render/face-thread.js";
import { patch } from "./patch.js";

const HOLD = 220, SLIP = 7;
const EMPTY = `<p>Pick units at any time: they walk in the order you picked, as soon as this round is over, and stay picked for the next. Up to ${SEND_KEPT} send gold you do not use is kept.</p>`;
const MANY = { shaman: "Shaman", troll: "Troll", goblin: "goblins" };
const SHIELD = job => `<svg class="job ${job}" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1l6 2v5c0 4-3 6-6 7-3-1-6-3-6-7V3z"/></svg>`;
const PLANK = '<svg class="job plank" viewBox="0 0 16 16" aria-hidden="true"><path d="M1 11L12 2l3 3L4 14z"/></svg>';
const ARC = '<svg class="job throw" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 13C3 4 11 3 13 11M9.5 9l3.7 2.5L15 7.5"/></svg>';
const STAR = '<svg class="job spells" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1l2 5 5 .4-3.9 3.3L12.3 15 8 12l-4.3 3 1.2-5.3L1 6.4 6 6z"/></svg>';
const dot = color => `<svg class="job dot" style="fill:#${color.toString(16).padStart(6, "0")}" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6"/></svg>`;
const icon = job => job === "plank" ? PLANK : job === "throw" ? ARC : SHIELD(job);
const jobName = job => !job ? "No job" : job === "plank" ? "Bring a plank" : job === "throw" ? "Throw goblins" : `Guard ${MANY[job]}`;
const JOB_HINT = {
  shaman: "Walks with a Shaman and takes the damage for it", troll: "Walks with a Troll and takes the damage for it",
  goblin: "Walks with one unit of goblins and takes the damage for them", plank: "Lays a plank over the first mud patch on the way"
};

export class WaveQueue {
  // `act` are the orders: arrange(at, unit, change), unsend(unit, at), send(unit), hint(text),
  // aim("throw"), which has the player pick a spot and calls throwFrom, aim("spells"), which has
  // them lay out circles for the picked `spell`, mark(marks) and train(key).
  constructor(row, panel, act) {
    Object.assign(this, { units: row.querySelector(".units"), panel, act, picked: null, drag: null, key: "", count: 0 });
    this.units.addEventListener("pointerdown", event => this.press(event));
    // A held group is not a swipe of the row. Only a listener that is not passive can say so.
    this.units.addEventListener("touchmove", event => this.drag?.on && event.cancelable && event.preventDefault(), { passive: false });
    this.units.addEventListener("contextmenu", event => event.preventDefault());
    this.units.addEventListener("click", event => {
      const chip = event.target.closest("button");
      if (!chip || this.dragged) return void (this.dragged = false);
      if (chip.dataset.out) this.act.send(chip.dataset.out);
      else this.pick(+chip.dataset.at === this.picked?.at ? null : { at: +chip.dataset.at, unit: chip.dataset.queued });
    });
    this.panel.addEventListener("click", event => {
      const button = event.target.closest("button");
      if (button && !button.disabled) this.give(button.dataset);
    });
  }
  pick(group) {
    this.picked = group;
    this.act.hint("");
    this.show(this.field, true);
  }
  // A change of the picked group, which may move or split by it: the panel stays with it.
  change(at, unit, change) {
    const queue = structuredClone(this.field.outbox), refused = whyNotArrange(queue, { at, unit, ...change });
    if (this.act.arrange(at, unit, change) || refused) return;
    const now = arrange(queue, { at, ...change });
    if (this.picked) this.picked = { at: now, unit };
    if (change.job) this.act.hint(change.job === "throw" ? "" : JOB_HINT[change.job] + (change.job !== "plank" && !queue.some(([key]) => key === change.job) ? ". There is none in this wave yet." : "."));
  }
  give({ to, wait, job, spell, back, done }) {
    const { at, unit } = this.picked;
    if (done) this.pick(null);
    else if (back) this.act.unsend(unit, at);
    else if (spell) this.pickSpell(spell);
    else if (job === "spells") this.act.aim("spells");
    else if (unit === "shaman" && job) this.act.mark([]) || this.act.hint("Your Shamans cast by themselves as they walk.");
    else if (job === "throw") this.act.aim("throw");
    else this.change(at, unit, to ? { to: +to } : wait ? { wait: +wait } : { job: job === "none" ? null : job });
  }
  get casting() { return this.picked?.unit === "shaman"; }
  // The spell the next circle gets. One the Shaman does not know yet is learned with the tap.
  get spell() { const known = spellsOf(this.field.trained); return known.includes(this.chosen) ? this.chosen : known.at(-1); }
  pickSpell(spell) {
    if (!this.field.trained[`spell.${spell}`]) this.act.train(`spell.${spell}`);
    if (!this.field.trained[`spell.${spell}`]) return;
    this.chosen = spell, this.show(this.field, true);
    this.act.hint(`${SPELLS[spell].name}: tap where your Shamans should cast it.`);
  }
  // Where the picked troll throws from: null when it has no spot yet, undefined when no troll
  // is picked.
  get spot() {
    const group = this.picked && this.field.outbox[this.picked.at];
    return group?.[0] === "troll" ? ordersOf(group).spot || null : undefined;
  }
  // The picked troll throws from this place, and the next goblins behind it wait so long that
  // they come to it there.
  throwFrom(place) {
    if (this.spot === undefined) return;
    const { at, unit } = this.picked, skip = `Throws from here: goblins skip ${place.gain} tiles.`;
    this.change(at, unit, { job: "throw", spot: place.at });
    const queue = this.field.outbox, troll = this.picked?.at;
    if (!ordersOf(queue[troll]).spot) return;
    const goblins = queue.findIndex(([key], i) => i > troll && key === "goblin");
    if (goblins < 0) return this.act.hint(`${skip} Put goblins behind the Troll.`);
    const between = waveWait(queue.slice(troll + 1, goblins)), now = ordersOf(queue[goblins]).wait || 0;
    const wait = Math.min(Math.max(0, goblinWait(place) - between), WAVE_WAIT - waveWait(queue) + now);
    if (wait !== now) this.act.arrange(goblins, "goblin", { wait });
    this.act.hint(`${skip}${wait ? ` The goblins behind it set out ${wait}s later, to meet it there.` : ""}`);
  }
  // Groups the player moves by hand.
  press(event) {
    const chip = event.target.closest("[data-queued]");
    this.dragged = false;
    if (!chip || event.button || this.drag) return;
    const drag = this.drag = { chip, at: +chip.dataset.at, unit: chip.dataset.queued, x: event.clientX, y: event.clientY, to: +chip.dataset.at, on: false };
    const lift = () => {
      drag.on = this.dragged = true;
      chip.classList.add("lifted");
      chip.setPointerCapture?.(event.pointerId);
    };
    const hold = event.pointerType === "mouse" ? null : setTimeout(lift, HOLD);
    const move = ({ pointerId, clientX, clientY }) => {
      if (pointerId !== event.pointerId) return;
      const x = clientX - drag.x, y = clientY - drag.y;
      if (!drag.on && Math.hypot(x, y) > SLIP) { if (hold) return end(); lift(); }
      if (!drag.on) return;
      chip.style.transform = `translate(${x}px,${y}px) scale(1.08)`;
      this.aim(clientX, clientY);
    };
    const end = up => {
      clearTimeout(hold);
      for (const [type, act] of [["pointermove", move], ["pointerup", end], ["pointercancel", end]]) removeEventListener(type, act);
      this.drag = null;
      chip.classList.remove("lifted"), chip.style.transform = "";
      for (const other of this.units.children) other.classList.remove("before", "after");
      // The group that was here may have left with a wave meanwhile.
      if (drag.on && up?.type === "pointerup" && drag.to !== drag.at) this.change(drag.at, drag.unit, { to: drag.to });
      this.show(this.field, true);
      // What comes after a drag is no tap, wherever the browser puts it.
      setTimeout(() => this.dragged = false);
    };
    addEventListener("pointermove", move), addEventListener("pointerup", end), addEventListener("pointercancel", end);
  }
  // Where the lifted group would go: in the place of the group nearest to the pointer.
  aim(x, y) {
    const { chip, at } = this.drag, box = this.units.getBoundingClientRect();
    if (x < box.left + 24) this.units.scrollLeft -= 6; else if (x > box.right - 24) this.units.scrollLeft += 6;
    let near = null, best = Infinity;
    for (const other of this.units.querySelectorAll("[data-queued]")) {
      other.classList.remove("before", "after");
      const { left, top, width, height } = other.getBoundingClientRect();
      const away = other === chip ? Infinity : Math.hypot(left + width / 2 - x, (top + height / 2 - y) * 2);
      if (away < best) best = away, near = other;
    }
    const to = near && +near.dataset.at, spot = near?.getBoundingClientRect();
    // Between two groups it lands on the side the pointer is on.
    const after = near && x > spot.left + spot.width / 2;
    this.drag.to = near ? to + (after ? 1 : 0) - (to > at ? 1 : 0) : at;
    near?.classList.add(after ? "after" : "before");
  }
  // Draws the groups again when anything about them changed.
  show(field, now) {
    this.field = field;
    if (!field || this.drag) return;
    const { outbox, leftOut, trained } = field;
    if (this.picked && outbox[this.picked.at]?.[0] !== this.picked.unit) this.picked = null;
    const key = JSON.stringify([outbox, leftOut, trained, this.picked, field.marks, this.aiming, this.casting && field.gold >= SPELL_COST]);
    if (key === this.key && !now) return;
    this.key = key;
    if (!outbox.length && !leftOut.length) this.units.innerHTML = EMPTY;
    else patch(this.units, outbox.map((entry, at) => this.chip(entry, at, outbox, trained)).join("") + leftOut.map(entry => this.missing(entry, trained)).join(""));
    // The newest is at the end; keep it in view.
    if (field.outboxCount > this.count && !this.picked) this.units.scrollLeft = this.units.scrollWidth, this.units.scrollTop = this.units.scrollHeight;
    this.count = field.outboxCount;
    this.panel.hidden = !this.picked;
    if (!this.picked) return;
    patch(this.panel, this.orders(outbox));
    const { left, right } = this.units.querySelector(`[data-queued][data-at="${this.picked.at}"]`).getBoundingClientRect(), row = this.units.getBoundingClientRect();
    this.units.scrollLeft += Math.min(0, left - row.left - 8) + Math.max(0, right - row.right + 8);
  }
  chip([unit, count, { job, wait } = {}], at, outbox, trained) {
    const n = count * packSize(unit, trained), picked = at === this.picked?.at;
    const alone = GUARDED.includes(job) && !outbox.some(([key]) => key === job);
    const says = [`${UNITS[unit].name}, ${n}`, wait && `waits ${wait} seconds`, job && jobName(job)].filter(Boolean).join(", ");
    return `<button type="button" class="unit${picked ? " picked" : ""}" data-queued="${unit}" data-at="${at}" aria-pressed="${picked}" title="Tap for orders, drag to move" aria-label="${says}. Orders.">${wait ? `<b class="wait">${wait}s</b>` : ""}${unitFace(unit, lookOf(unit, trained))}\xD7${n}${job ? `<span class="${alone ? "idle" : ""}">${icon(job)}</span>` : ""}</button>`;
  }
  missing([unit, count, why], trained) {
    const n = count * packSize(unit, trained);
    return `<button type="button" class="unit out" data-out="${unit}" title="Left out: ${why}. Tap to add." aria-label="${UNITS[unit].name}, ${n} left out of this wave: ${why}. Add.">${unitFace(unit, lookOf(unit, trained))}\xD7${n}<small>left<br>out</small></button>`;
  }
  // The picked group's place, wait and job.
  orders(outbox) {
    const { at, unit } = this.picked, { wait = 0, job } = ordersOf(outbox[at]);
    const can = change => whyNotArrange(outbox, { at, unit, ...change }) ? " disabled" : "";
    const button = (data, body, label, off = "", more = "") => `<button type="button" ${data} aria-label="${label}"${off}${more}>${body}</button>`;
    return `<div class="line">${button(`data-to="${at - 1}"`, "◀", "Set out earlier", can({ to: at - 1 }))}${button(`data-to="${at + 1}"`, "▶", "Set out later", can({ to: at + 1 }))}` +
      `<span class="waits">${button(`data-wait="${wait - WAIT_STEP}"`, "−", "Wait less", can({ wait: wait - WAIT_STEP }))}<span>Wait <b>${wait}s</b></span>${button(`data-wait="${wait + WAIT_STEP}"`, "+", "Wait longer", can({ wait: wait + WAIT_STEP }))}</span>` +
      `${button('data-back="1"', "Take one back", "Take one back")}${button('data-done="1" class="done"', "✓", "Done")}</div>` +
      (unit === "shaman" ? this.spells(button) : jobsOf(unit).length ? `<div class="line jobs">${[null, ...jobsOf(unit)].map(key => button(`data-job="${key || "none"}"`, `${key ? icon(key) : ""}${jobName(key)}`, jobName(key), "", ` aria-pressed="${(job || null) === key}"`)).join("")}</div>`
        : `<p>${at ? `Sets out after ${UNITS[outbox[at - 1][0]].name}${wait ? `, ${wait} seconds later` : ""}.` : wait ? `Sets out first, after ${wait} seconds.` : "Sets out first."} You can also drag a group to its place.</p>`);
  }
  // What the Shamans do, or while circles are laid out the spells to choose from.
  spells(button) {
    const { marks, trained, gold } = this.field, count = marks.length;
    const line = buttons => `<div class="line jobs">${buttons.join("")}</div>`;
    if (this.aiming !== "spells") return line([["none", "Cast by itself", !count], ["spells", count ? `Spells placed: ${count}` : "Place spells", !!count]].map(([key, body, on]) =>
      button(`data-job="${key}"`, `${key === "spells" ? STAR : ""}${body}`, body, "", ` aria-pressed="${on}"`)));
    return line(SPELL_KEYS.map(key => {
      const known = trained[`spell.${key}`], { name } = SPELLS[key], placed = marks.filter(([spell]) => spell === key).length;
      return button(`data-spell="${key}"`, `${dot(SPELLS[key].color)}${name}${known ? placed ? ` \xD7${placed}` : "" : `<span class="price"><span class="coin s"></span>${SPELL_COST}</span>`}`,
        known ? `${name}, ${placed} placed` : `Learn ${name} for ${SPELL_COST} build gold`, !known && gold < SPELL_COST ? " disabled" : "", ` aria-pressed="${key === this.spell}"`);
    }));
  }
}
