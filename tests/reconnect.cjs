const assert = require("node:assert/strict");
const {createPeers} = require("./host-authority.cjs");
const {seatIdentity, savedGame, rememberGame, forgetGame} = require("../src/net/reconnect.js");
const {buildAllowance} = require("../src/rules/config.js");

(async () => {
  const records = new Map();
  global.localStorage = {
    getItem: key => records.get(key) || null,
    setItem: (key, value) => records.set(key, value),
    removeItem: key => records.delete(key)
  };
  const identity = seatIdentity();
  rememberGame({id:"room", token:identity.token});
  assert.equal(seatIdentity(savedGame()).token, identity.token);
  const room = createPeers([1, 2]);
  const users = new Map([[1,"host-user"], [2,"guest-user"], [5,"guest-user"], [6,"intruder"]]);
  const secure = match => {
    match.net.secureSeats = true;
    Object.defineProperty(match.net, "players", {configurable:true, get:() =>
      [...room.peers].map(([id, peer]) => ({id, username:peer.name, userId:users.get(id)}))});
  };
  const host = room.hostMatch();
  secure(host);
  host.receiveIdentity({token:identity.token}, 2);
  room.drain();
  assert.equal(host.seatClaims.get(2).userId, "guest-user");
  room.start();
  room.T = .1;
  host.tick();
  room.drain();
  room.settle();
  assert.equal(host.authoritativeFields.get(2).gold,buildAllowance(1)+buildAllowance(2));
  const original = host.authoritativeFields.get(2);
  original.build(4, 7, "watch");
  original.gold = 456;
  original.receive("shaman", 1, 0);
  original.step();
  room.remove(2);
  assert(host.seatOf(2).disconnected);
  assert.equal(host.botFields.has(2), false);
  const returned = room.add(5);
  secure(returned);
  assert.equal(returned.mySeat, null);
  host.receiveIdentity({token:identity.token, resume:true}, 5);
  room.drain();
  room.settle();
  assert.equal(returned.mySeat, 2);
  assert.equal(host.authoritativeFields.get(2), original);
  assert.equal(original.gold, 456);
  assert.equal(returned.field.gold, 456);
  assert.equal(original.gold,456);
  assert.equal(returned.field.creeps.length, original.creeps.length);
  assert.equal(returned.field.towers.size, 1);
  assert.equal(host.botFields.has(2), false);
  returned.upgrade(4, 7);
  room.drain();
  assert.equal(original.towers.get(81).lvl, 1);
  const intruder = room.add(6);
  secure(intruder);
  host.receiveIdentity({token:identity.token, resume:true}, 6);
  room.drain();
  assert.equal(intruder.mySeat, null, "Even a copied token cannot claim another account's seat");
  host.receiveIdentity({token:seatIdentity().token, resume:true}, 6);
  room.drain();
  assert.equal(intruder.mySeat, null);
  assert.equal(host.seatOf(2).pid, 5);
  host.publishCheckpoint();
  room.drain();
  room.settle();
  assert.deepEqual(returned.checkpoint.claims, [...host.seatClaims]);
  assert(!JSON.stringify(returned.checkpoint).includes(identity.token), "The token is not passed on");
  host.onMessage({t:"Q"}, 5);
  room.drain();
  assert.equal(host.seatClaims.get(2).userId, "guest-user", "Whoever exits can come back to their seat");
  forgetGame("room");
  assert.equal(savedGame(), null, "Intentional exit clears the menu entry");
  console.log("PASS: same-account new room ID restores the original live arena, actions resume, other accounts rejected, claims survive a host change and intentional exit.");
})().catch(error => {console.error(error); process.exitCode = 1;});
