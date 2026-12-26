// What a player plans stays theirs: neither guests nor the host's own screen get a rival's
// purse, queue, lessons or unsprung traps, in the packed updates and in the older ones.
const assert = require("node:assert/strict");
const {createPeers} = require("./host-authority.cjs");
const SECRET = ["g", "sg", "q", "lw", "lo", "tr", "rs", "rn"];

for (const packed of [true, false]) {
  const room = createPeers([]);
  room.packed = packed, room.host = 1;
  for (const id of [1, 2, 3]) room.add(id, "Player " + id);
  room.start(), room.play();
  const host = room.hostMatch(), match = id => room.peers.get(id).match;
  for (const id of [1, 2, 3]) {
    host.authoritativeFields.get(match(id).mySeat).gold = 1000;
    match(id).build(5, 10, "snare"), match(id).build(5, 12, "puddle"), match(id).build(2, 6, "watch"), match(id).send("orc");
    room.drain();
    match(id).arrangeWave(0, "orc", {job: "plank"});
    room.drain();
  }
  for (let i = 0; i < 45; i++) room.advance(1 / 30);
  room.settle();
  for (const id of [1, 2, 3]) {
    const {snaps, mySeat, field} = match(id);
    assert.deepEqual(field.outbox, [["orc", 1, {job: "plank"}]], "The own plan is there");
    assert.equal(field.towers.size, 3);
    const rivals = [...snaps].filter(([seat]) => seat !== mySeat);
    assert.equal(rivals.length, 2);
    for (const [seat, {cur}] of rivals) {
      for (const key of SECRET) assert.equal(cur[key], undefined, `Player ${id} knows ${key} of ${seat}`);
      assert.deepEqual(cur.tw.map(row => row[2]), ["watch"], "A trap is seen only once it has acted");
    }
  }
}
console.log("Hidden plans passed: purses, queues, lessons and unsprung traps never reach a rival's updates");
