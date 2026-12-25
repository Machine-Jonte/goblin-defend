const assert = require("node:assert/strict");
const {Game} = require("../src/input/game.js");
const {Field} = require("../src/rules/field.js");
const game = Object.create(Game.prototype);
const towers = [[4, 2, "watch", 0]];
const snapshot = {
  cur: {T:1, tv:1, c:[[5.5,2,"ghoul",75,0,1001]], tw:towers, rm:[], br:[], sh:[{id:2001,x:5,y:2,kind:"arrow"}]},
  towers, at:1, prevAt:0, prev:null
};
const replica = new Field(1);
Object.defineProperty(replica, "creeps", {get() { throw new Error("Renderer used client combat"); }});
Object.defineProperty(replica, "shots", {get() { throw new Error("Renderer used client projectiles"); }});
game.match = {
  mySeat:1, field:replica, net:{isHost:false}, obstacles:[80], checkpoints:[],
  snaps:new Map([[1,snapshot],[2,snapshot]]),
  seatOf:seat => ({seat,name:"Player",color:1}), now:() => 1
};
game.watch = null;
game.shown = undefined;
game.visualElapsed = .1;
game.scratch = new Field(0);
game.world = {camera:{},setKeepColor() {},setKeepLevel() {}};
game.hud = {watching() {}};
game.relayout = () => {};
let displayed, shots, rocks, syncs = 0;
game.view = {
  clear() {}, setColor() {}, setRoute() {}, setCheckpoints() {}, frame() {},
  setObstacles:next => { rocks = next; },
  syncTowers() { syncs++; },
  syncCreeps:next => { displayed = next; },
  syncShots:next => { shots = next; }
};
game.visualFrame();
assert.equal(displayed[0].id, 1001);
assert.equal(displayed[0].hp, 75);
assert.equal(shots[0].id, 2001, "Own guest view retains host projectile effects");
const route = game.scratch.dist;
for (let i = 0; i < 100; i++) {
  snapshot.towers = snapshot.towers.map(row => [...row]);
  snapshot.cur = {...snapshot.cur, T: 1 + i / 10};
  game.visualFrame();
}
assert.equal(syncs, 1, "100 unchanged host snapshots cause zero extra tower/maze rebuilds");
assert.equal(game.scratch.dist, route, "Pathfinding storage is retained");
const mirror = new Field(1, {readOnly:true});
mirror.applySnapshot(snapshot.cur, snapshot.towers);
const mirroredRoute = mirror.dist, mirroredTower = mirror.towers.get(26);
for (let i = 0; i < 100; i++) mirror.applySnapshot(snapshot.cur, snapshot.towers.map(row => [...row]));
assert.equal(mirror.dist, mirroredRoute, "Read-only mirrors also avoid redundant pathfinding");
assert.equal(mirror.towers.get(26), mirroredTower, "Read-only tower identity survives unchanged snapshots");
snapshot.cur = {...snapshot.cur,T:1,tv:2,rm:[80]};
game.visualFrame();
assert(!rocks.includes(80), "Rock-only revisions refresh geometry even with the same tower list");
assert.equal(syncs, 2);
const events = [];
game.fieldEvent = (...event) => events.push(event);
game.watch = 2;
snapshot.cur = {...snapshot.cur, ev:[[1,1,"fire",{c:4,r:2,type:"watch",aim:1}],[2,1,"chain",{from:{x:4,y:2},to:{x:5,y:2}}]]};
game.visualFrame();
game.visualFrame();
assert.deepEqual(events.map(event => event[0]), ["fire","chain"], "Watched effects replay once, including classic shots and chain lightning");
assert(events.every(event => event[2] === 2));
game.view.creeps = new Map([[1001, {id:1001}]]);
const order = [];
game.fieldEvent = event => order.push(event);
game.view.syncCreeps = () => order.push("sync");
snapshot.cur = {...snapshot.cur, T:10, c:[], ev:[
  [3,1,"kill",{id:1001}], [4,1,"leak",{id:9999}], [5,1,"fire",{c:4,r:2,type:"watch"}]
]};
game.visualFrame();
assert.deepEqual(order, ["kill","sync"],
  "An already displayed creature finishes its old terminal event before synchronization; unrelated old events stay skipped");
console.log("PASS: own guest uses authority, projectiles remain visible, rock-only revisions refresh, watched effects replay once.");
