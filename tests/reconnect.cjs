const assert = require("node:assert/strict");
const {createPeers} = require("./host-authority.cjs");
const {seatIdentity, savedGame, rememberGame, forgetGame} = require("../src/net/reconnect.js");

(async () => {
  const records = new Map();
  global.localStorage = {
    getItem: key => records.get(key) || null,
    setItem: (key, value) => records.set(key, value),
    removeItem: key => records.delete(key)
  };
  const identity = await seatIdentity();
  rememberGame({id:"room", token:identity.token});
  assert.equal((await seatIdentity(savedGame())).hash, identity.hash);
  const room = createPeers([1, 2]);
  const users = new Map([[1,"host-user"], [2,"guest-user"], [5,"guest-user"], [6,"intruder"]]);
  const secure = match => {
    match.net.secureSeats = true;
    Object.defineProperty(match.net, "players", {configurable:true, get:() =>
      [...room.peers].map(([id, peer]) => ({id, username:peer.name, userId:users.get(id)}))});
  };
  const host = room.hostMatch();
  secure(host);
  await host.receiveIdentity({token:identity.token}, 2);
  room.drain();
  assert.equal(host.seatClaims.get(2).hash, identity.hash);
  room.start();
  room.T = 0;
  host.tick();
  room.drain();
  room.settle();
  assert.equal(host.authoritativeFields.get(2).gold,250);
  const original = host.authoritativeFields.get(2);
  original.build(4, 7, "watch");
  original.gold = 456;
  original.receive("ghoul", 1, 0);
  original.step();
  room.remove(2);
  assert(host.seatOf(2).disconnected);
  assert.equal(host.botFields.has(2), false);
  const returned = room.add(5);
  secure(returned);
  assert.equal(returned.mySeat, null);
  await host.receiveIdentity({token:identity.token, resume:true}, 5);
  room.drain();
  room.settle();
  assert.equal(returned.mySeat, 2);
  assert.equal(host.authoritativeFields.get(2), original);
  assert.equal(original.gold, 456);
  assert.equal(returned.field.gold, 456);
  assert.equal(original.setupGoldAwarded,true);
  assert.equal(original.awardSetupGold(),false,"Reconnect cannot repeat setup reward");
  assert.equal(original.gold,456);
  assert.equal(returned.field.creeps.length, original.creeps.length);
  assert.equal(returned.field.towers.size, 1);
  assert.equal(host.botFields.has(2), false);
  returned.upgrade(4, 7);
  room.drain();
  assert.equal(original.towers.get(81).lvl, 1);
  const intruder = room.add(6);
  secure(intruder);
  await host.receiveIdentity({token:identity.token, resume:true}, 6);
  room.drain();
  assert.equal(intruder.mySeat, null, "Even a copied token cannot claim another account's seat");
  await host.receiveIdentity({token:(await seatIdentity()).token, resume:true}, 6);
  room.drain();
  assert.equal(intruder.mySeat, null);
  assert.equal(host.seatOf(2).pid, 5);
  host.publishCheckpoint();
  room.drain();
  room.settle();
  assert.deepEqual(returned.checkpoint.claims, [...host.seatClaims]);
  assert(!JSON.stringify(returned.checkpoint).includes(identity.token), "Only the hash is broadcast");
  host.onMessage({t:"Q"}, 5);
  room.drain();
  assert.equal(host.seatClaims.has(2), false);
  forgetGame("room");
  assert.equal(savedGame(), null, "Intentional exit clears the menu entry");
  console.log("PASS: private durable identity, same-account new room ID restores the original live arena, actions resume, forged identities rejected, hashed migration claims and intentional exit.");
})().catch(error => {console.error(error); process.exitCode = 1;});
