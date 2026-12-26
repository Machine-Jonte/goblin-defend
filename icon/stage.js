// The mini-app's icon on AppFold's home screen: the game's own creatures, posed in the menu's
// woods. Nothing in the game loads this. Run `npm run dev` and open /icon/index.html;
// a click on the picture saves it. icon.png is what AppFold has (appfold_set_app_icon).
import { Camp } from "../src/render/camp.js";
import { PointLight } from "../src/vendor/three/three.module.js";
import { LOOK } from "./look.js";

const SIZE = 1024, SAMPLES = 2, RAD = Math.PI / 180;

const canvas = document.createElement("canvas"), camp = new Camp(canvas);
await camp.build(() => {});
camp.set({ mode: "title", width: SIZE * SAMPLES, height: SIZE * SAMPLES, ratio: 1, still: true });
camp.frame(2);
for (const actor of camp.everyone) actor.root.visible = false;
for (const part of camp.centre) part.visible = false;
for (const flame of camp.flames) flame.mesh.visible = false;
for (const motes of [camp.embers, camp.flies, camp.confetti]) motes.points.visible = false;
camp.shades.visible = false;
const lamps = [0, 1, 2].map(() => { const lamp = new PointLight(0xffffff, 0, 12, 1.4); camp.scene.add(lamp); return lamp; });

function draw(look) {
  camp.light(look.hour);
  camp.fire.intensity = camp.fireGlow.value = 0;
  for (const c of look.cast) {
    const actor = camp.creature(c.name, c.at[0], c.at[1], c.turn * RAD, { size: c.size, look: c.look, y: c.y || 0, clip: c.clip || "Idle", phase: c.phase || 0 });
    actor.mixer.update(0);
    for (const [name, turn] of Object.entries(c.pose || {})) { const b = actor.bones[name]; b.rotation.order = "YXZ"; b.rotation.set(...turn.map(a => a * RAD)); }
  }
  lamps.forEach((lamp, i) => { const l = look.lamps[i]; lamp.intensity = l ? l.power : 0; if (l) lamp.color.set(l.color), lamp.position.set(...l.at); });
  const [mx, my, mz] = look.moon; camp.moon.position.set(mx, my, mz); camp.moon.target.position.set(0, 1, 0); camp.moon.target.updateMatrixWorld();
  camp.skyUniforms.sun.value.set(0, 1, 1); // its own moon out of the picture
  const c = camp.camera, { from, to, fov } = look.camera;
  c.position.set(...from); c.up.set(Math.sin((look.camera.roll || 0) * RAD), Math.cos((look.camera.roll || 0) * RAD), 0); c.lookAt(...to); c.fov = fov; c.near = .1; c.updateProjectionMatrix();
  camp.dome.position.copy(c.position);
  camp.scene.fog.near = look.fog[0]; camp.scene.fog.far = look.fog[1];
  camp.renderer.toneMappingExposure = look.exposure || 1.2;
  camp.shared.time.value = look.time ?? 2;
  camp.scene.updateMatrixWorld(true);
  camp.renderer.shadowMap.needsUpdate = true;
  camp.renderer.render(camp.scene, c);
  const out = document.createElement("canvas"), g = out.getContext("2d");
  out.width = out.height = SIZE; g.imageSmoothingQuality = "high"; g.drawImage(canvas, 0, 0, SIZE, SIZE);
  // The corners fall away a little, so that the face stays the brightest thing in the tile.
  const [vx, vy, r, dark] = look.vignette || [.5, .5, .8, .5], shade = g.createRadialGradient(vx * SIZE, vy * SIZE, r * SIZE * .45, vx * SIZE, vy * SIZE, r * SIZE);
  shade.addColorStop(0, "rgba(6,10,28,0)"); shade.addColorStop(1, `rgba(6,10,28,${dark})`);
  g.fillStyle = shade; g.fillRect(0, 0, SIZE, SIZE);
  return out;
}

const picture = draw(LOOK);
document.body.append(picture);
picture.onclick = () => { const a = document.createElement("a"); a.download = "icon.png"; a.href = picture.toDataURL("image/png"); a.click(); };
