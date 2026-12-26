// What a player spends: which purse pays, how soon the screen says so for the second
// player as for the host, and that the Training Ground holds still under a finger.
const assert = require("node:assert/strict");
const {Game} = require("../src/input/game.js");
const {Field} = require("../src/rules/field.js");
const {UNITS} = require("../src/rules/config.js");
const {SEND_KEYS, TRAINING_KEYS, trainingCost} = require("../src/rules/training.js");
const {sync} = require("../src/ui/patch.js");
const {createPeers} = require("./host-authority.cjs");

// Send gold buys units and nothing else; build gold pays for all the rest.
{
  const field = new Field(1);
  const pays = (purse, what, order) => {
    field.gold = field.sendGold = 1e5;
    assert(order(), what);
    const other = purse === "gold" ? "sendGold" : "gold";
    assert.equal(field[other], 1e5, `${what} leaves ${other} alone`);
    assert(field[purse] < 1e5, `${what} costs ${purse}`);
  };
  pays("gold", "training ground", () => field.build(9, 12, "training"));
  pays("gold", "hub", () => field.build(8, 2, "hub"));
  pays("gold", "tower", () => field.build(4, 7, "archer"));
  pays("gold", "tower upgrade", () => field.upgrade(4, 7));
  pays("gold", "research", () => field.research("mage"));
  for (const key of TRAINING_KEYS) pays("gold", key, () => field.train(key));
  for (const key of SEND_KEYS) pays("sendGold", key, () => field.queueUnit(key));
  field.sendGold = 0, field.gold = 1e5;
  assert(SEND_KEYS.every(key => field.whyNotSend(key) === "not enough send gold"));
  field.unqueueUnit("troll");
  assert.deepEqual([field.gold, field.sendGold], [1e5, UNITS.troll.cost], "Taken back, it pays into the purse it came from");
  field.sell(4, 7);
  assert(field.gold > 1e5 && field.sendGold === UNITS.troll.cost);
}

// The second player's screen, with a host that has not answered yet.
{
  const room = createPeers([1, 2]);
  room.start();
  room.play();
  const host = room.hostMatch(), guest = room.peers.get(2).match, own = host.authoritativeFields.get(2);
  const said = [], heard = [], drawn = [];
  const game = Object.assign(Object.create(Game.prototype), {
    match: guest, watch: null, popupTower: null, livesOf: () => 20, sendsTo: () => null,
    hud: {hint: text => said.push(text), update: ({field}) => drawn.push([field.gold, field.sendGold, field.outboxCount]), maps() {}, lives() {}},
    sound: {send: () => heard.push("sent"), no: () => heard.push("no"), upgrade: () => heard.push("upgrade")}
  });
  const tap = game.hudHandlers(), last = list => list.at(-1);
  const real = performance.now;
  let clock = 1000;
  performance.now = () => clock;
  try {
    own.build(9, 12, "training"), own.gold = 130, own.sendGold = 70;
    room.time += 1, host.broadcastFields(true), room.drain();
    game.frame(.016);
    assert.deepEqual(last(drawn), [130, 70, 0]);

    // The very next frame shows what was spent.
    const next = () => (clock += 16, game.frame(.016), last(drawn));
    tap.train("spell.haste");
    assert.deepEqual(next(), [90, 70, 0]);
    tap.train("shaman.power");
    assert.deepEqual(next(), [15, 70, 0]);
    tap.card("send", "shaman");
    assert.deepEqual(next(), [15, 30, 1]);
    assert.deepEqual(heard, ["upgrade", "upgrade", "sent"]);
    const frames = drawn.length;
    next();
    assert.equal(drawn.length, frames, "Nothing new to say, nothing drawn");
    game.hud.cards = new Map();
    next();
    assert.equal(drawn.length, frames + 1, "The cards of a tab just opened are locked before they can be tapped");

    // What is out of reach is refused there and then, without asking the host.
    const waiting = room.queue.length;
    tap.card("send", "goblin");
    assert.deepEqual([last(heard), last(said)], ["no", "Not enough send gold"]);
    tap.train("shaman.casting");
    assert.deepEqual([last(heard), last(said)], ["no", "Not enough gold"]);
    assert.equal(room.queue.length, waiting);

    // The host agrees: the numbers stay where they were all the way.
    const before = drawn.length;
    while (room.queue.length) {
      const packet = room.queue.shift();
      room.peers.get(packet.to).emit("message", packet.message, packet.from);
      next();
    }
    assert(drawn.slice(before).every(row => row.join() === "15,30,1"), "No jump and no way back");
    assert.deepEqual([own.gold, own.sendGold, own.outbox, own.trained], [15, 30, [["shaman", 1]], {spell: "haste", "spell.haste": 1, "shaman.power": 1}]);

    tap.unsend("shaman", 0);
    assert.deepEqual(next(), [15, 70, 0]);
    room.drain();

    // A double tap on Train buys one level; a tap on another lesson, or a later one, counts.
    own.gold = 1000, room.time += 1, host.broadcastFields(true), room.drain();
    const levels = () => (room.drain(), [own.trained["orc.health"], own.trained["orc.armor"]]);
    tap.train("orc.health"), clock += 200, tap.train("orc.health");
    assert.deepEqual(levels(), [1, undefined]);
    tap.train("orc.armor");
    assert.deepEqual(levels(), [1, 1]);
    clock += 600, tap.train("orc.health");
    assert.deepEqual(levels(), [2, 1]);
    room.drain();
  } finally { performance.now = real; }
}

// Both players train every unit at random, double taps included, 120 ms from each other,
// over a connection that loses orders, answers or updates. Each lesson is paid once at its
// own price from build gold, lands, and what a player sees never strays from that.
for (const [losing, seed] of [["", 3], ["A", 3], ["A", 77], ["P", 3], ["I", 3], ["I", 77]]) {
  let dice = seed;
  const random = () => (dice = dice * 16807 % 2147483647) / 2147483647;
  const room = createPeers([1, 2]);
  room.packed = true, room.start(), room.play();
  for (let i = 0; i < 60; i++) room.advance(.05);
  room.T = 3; // The clock stands: no round turns, so nothing but lessons moves the gold.
  const host = room.hostMatch();
  const players = [1, 2].map(id => ({match: room.peers.get(id).match, field: host.authoritativeFields.get(id), gold: 20000, trained: {}}));
  for (const {field} of players) field.gold = 1e4, field.build(9, 12, "training"), field.gold = 20000, field.sendGold = 70;
  room.advance(1), host.broadcastFields(true), room.drain();
  // Two spells swapped by a lost order cost what the order they arrive in costs.
  const lessons = TRAINING_KEYS.filter(key => losing !== "I" || !key.startsWith("spell."));
  const state = ({gold, sendGold, trained}) => [gold, sendGold, ...Object.entries(trained).map(String).sort()].join();
  const agree = () => { for (const {match, gold, trained} of players) assert.equal(state(match.field), state({gold, sendGold: 70, trained}), `Losing ${losing || "nothing"}`); };
  let wire = [], lost = 0, bought = 0;
  for (let i = 0; i < 1500; i++) {
    room.time += .02;
    if (i < 1000) for (const player of players) if (random() < .05) {
      const key = lessons[Math.floor(random() * lessons.length)];
      for (let taps = random() < .3 ? 2 : 1; taps; taps--) {
        const cost = trainingCost(player.trained, key), [unit, what] = key.split(".");
        player.match.train(key);
        if (cost === null || cost > player.gold) continue;
        player.gold -= cost, bought++;
        if (unit === "spell") player.trained.spell = what, player.trained[key] = 1; else player.trained[key] = (player.trained[key] || 0) + 1;
      }
    }
    for (const {match} of room.peers.values()) match.tick();
    for (const packet of room.queue.splice(0)) {
      if (packet.from !== packet.to && packet.message.t === losing && random() < .3) lost++;
      else wire.push({...packet, due: packet.from === packet.to ? 0 : room.time + .12});
    }
    const due = wire.filter(packet => packet.due <= room.time);
    wire = wire.filter(packet => packet.due > room.time);
    for (const packet of due) room.peers.get(packet.to).emit("message", packet.message, packet.from), agree();
    agree();
  }
  assert(bought > 50 && (!losing || lost > 5), "Enough happened to mean something");
  for (const {field, gold, trained} of players) assert.equal(state(field), state({gold, sendGold: 70, trained}), "The host holds the same");
}

// A page of nodes, as far as patching needs one.
class Node {
  constructor(nodeName, attributes = {}, ...childNodes) {
    this.nodeName = nodeName, this.childNodes = childNodes;
    if (nodeName === "#text") this.nodeValue = attributes; else this.held = attributes;
  }
  get attributes() { return this.held && Object.entries(this.held).map(([name, value]) => ({name, value})); }
  hasAttribute(name) { return name in this.held; }
  getAttribute(name) { return this.held[name] ?? null; }
  setAttribute(name, value) { this.held[name] = value; }
  removeAttribute(name) { delete this.held[name]; }
  get lastChild() { return this.childNodes.at(-1); }
  appendChild(node) { this.childNodes.push(node); }
  removeChild(node) { this.childNodes.splice(this.childNodes.indexOf(node), 1); }
  replaceChild(node, old) { this.childNodes[this.childNodes.indexOf(old)] = node; }
}
{
  const node = (...args) => new Node(...args), canvas = node("CANVAS");
  const face = node("UNIT-FACE", {look: "0"}, canvas), button = node("BUTTON", {class: "begin", disabled: ""}, node("#text", "75"));
  const panel = node("DIV", {}, face, button, node("P"));
  sync(panel, node("DIV", {}, node("UNIT-FACE", {look: "16"}), node("BUTTON", {class: "begin"}, node("#text", "160"))));
  assert.deepEqual(panel.childNodes, [face, button], "The button under the finger is still the same one");
  assert.deepEqual([button.held, button.childNodes[0].nodeValue], [{class: "begin"}, "160"]);
  assert.deepEqual([face.held, face.childNodes], [{look: "16"}, [canvas]], "A live portrait keeps its canvas");
  sync(panel, node("DIV", {}, node("P"), node("BUTTON", {class: "begin"}, node("#text", "1")), node("I")));
  assert.deepEqual(panel.childNodes.map(child => child.nodeName), ["P", "BUTTON", "I"]);
}
// The Training Ground's own panel: what is picked stays in sight when training it makes
// the text below grow, and nothing scrolls while the player looks around.
{
  const path = require("node:path"), loaded = {exports: {}};
  const {outputFiles: [{text}]} = require("esbuild").buildSync({entryPoints: [path.join(__dirname, "../src/ui/hud.js")], bundle: true, format: "cjs",
    write: false, platform: "node", loader: {".txt": "text"}, external: ["../../index.jsx"], jsx: "automatic"});
  const part = more => ({hidden: false, dataset: {}, childNodes: [], querySelectorAll: () => [], setAttribute() {}, ...more});
  const shown = [], about = part({offsetHeight: 90}), begin = part();
  const pick = key => part({closest: () => part({scrollIntoView: () => shown.push("shaman")}), scrollIntoView: () => shown.push(key)});
  const parts = {"#training .about": about, "#training .begin": begin, "#training .place": null,
    "#training .roster": part({querySelector: query => pick(query.match(/"(.*)"/)[1])})};
  const page = {createElement: () => ({content: {childNodes: []}, getContext: () => null})};
  new Function("module", "exports", "require", "document", text.replace(/function unitPicture\(.*\{/, "$& return key;"))(loaded, loaded.exports, name => name.endsWith("index.jsx") ? {} : require(name), page);
  const field = new Field(1), orders = [];
  field.gold = 1e4;
  field.build(9, 12, "training");
  const hud = Object.assign(Object.create(loaded.exports.Hud.prototype), {own: field, army: {round: 1}, trainSel: "shaman.power",
    h: {train: key => orders.push(key)}, q: query => query in parts ? parts[query] : parts[query] = part({querySelector: () => part()})});
  hud.train(field);
  assert.deepEqual(shown.splice(0), ["shaman", "shaman.power"]);
  field.gold += 5, hud.train(field);
  assert.deepEqual(shown, [], "More gold moves nothing");
  begin.onclick();
  assert.deepEqual(orders, ["shaman.power"]);
  field.train("shaman.power"), about.offsetHeight = 118, hud.train(field);
  assert.deepEqual(shown, ["shaman", "shaman.power"], "Trained, it is still in sight");
}
console.log("PASS: two purses, orders shown and refused at once for player 2, steady numbers, steady buttons, every lesson paid once over a bad connection.");
