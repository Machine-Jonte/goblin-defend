const assert = require("node:assert/strict");
const THREE = require("../src/vendor/three/three.module.js");
const {CREATURES} = require("../src/models/creatures.js");
const {stepOut} = require("../src/render/arena.js");

// Every creature a player can send, with its full pace.
for (const [name, pace] of [["shaman", 1.8], ["goblin", 2.2], ["orc", 1.4], ["troll", 1.1]]) {
  const {root, clips, stride} = CREATURES[name](), mixer = new THREE.AnimationMixer(root);
  const [walk, run] = ["Walk", "Run"].map(name => clips.find(clip => clip.name === name));
  const bone = name => root.getObjectByName(name), at = (object, x = 0, y = 0, z = 0) => object.localToWorld(new THREE.Vector3(x, y, z));

  // Its arms and legs, and the staff if it has one, never jump, all the way round and over the seam.
  for (const clip of [walk, run]) {
    mixer.stopAllAction(), mixer.clipAction(clip).reset().play();
    const steps = 128, seen = {};
    for (let i = 0; i <= steps; i++) {
      mixer.setTime(i / steps * clip.duration), root.updateMatrixWorld(true);
      for (const name of ["armL", "foreL", "staff", "armR", "foreR", "legL", "shinL", "footL", "legR", "shinR", "footR"]) {
        if (!bone(name)) continue;
        const turn = bone(name).quaternion.clone(), place = at(bone(name));
        if (seen[name]) {
          const angle = seen[name].turn.angleTo(turn) * 180 / Math.PI, moved = seen[name].place.distanceTo(place);
          assert(angle < (/^(arm|fore|staff)/.test(name) ? 9 : 25) && moved < .06, `${root.name} ${clip.name}: ${name} jumps ${angle} degrees and ${moved} at ${i}`);
        }
        seen[name] = {turn, place};
      }
    }
  }

  // It runs at full pace, walks when slowed, and the two stay in step while one turns into the other.
  {
    mixer.stopAllAction();
    const visual = {walk: mixer.clipAction(walk).reset().play(), run: mixer.clipAction(run).reset().play(), pace, fullPace: pace, walkRate: pace / stride};
    const go = (speed, seconds) => { for (let t = 0; t < seconds; t += 1 / 60) stepOut(visual, speed / 60, 1 / 60), mixer.update(1 / 60); };
    const apart = () => { const d = Math.abs(visual.walk.time / walk.duration - visual.run.time / run.duration); return Math.min(d, 1 - d); };
    go(pace, 1);
    assert(visual.run.weight === 1 && visual.walk.weight === 0, "It runs at full pace");
    go(pace * .6, .06);
    assert(visual.run.weight > 0 && apart() < 1e-6, "It does not change over at once");
    go(pace * .6, 1);
    assert(visual.run.weight === 0 && visual.walk.weight === 1, "It walks when slowed");
    assert(Math.abs(visual.walk.timeScale * stride - pace * .6) < .01, "The feet go as fast as the ground");
    go(pace * 1.6, 2);
    assert(visual.run.weight === 1 && Math.abs(visual.run.timeScale * stride - pace * 1.6) < .01 && apart() < 1e-6, "Hasted, it runs faster");
    go(0, 2);
    assert(visual.walk.weight === 1 && visual.walk.timeScale < 1e-3, "It stands still when stunned");
  }
}
console.log("gaits: ok");
