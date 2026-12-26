// The mini-app's icon on AppFold's home screen: the game's own creatures, posed in the menu's
// woods. Nothing in the game loads this. Run `npm run dev` and open /icon/index.html?look=torch;
// a click on the picture saves it.
import { Camp } from "../src/render/camp.js";
import { BODY } from "../src/models/goblin.js";
import { Kit, GLOW, METAL } from "../src/models/kit.js";
import { still } from "../src/render/camp-props.js";
import { CircleGeometry, Mesh, MeshBasicMaterial, NormalBlending, PointLight, Vector3 } from "../src/vendor/three/three.module.js";
import { LOOKS } from "./looks.js";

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

function torch() {
  const k = new Kit();
  k.tube(0x4a2d18, [[0, -.30, 0], [.008, 0, 0], [0, .26, 0]], [.026, .030, .038], { n: 8, tip: 0x8c6844 });
  k.loft(0x4b5058, [[.20, .046], [.27, .082], [.33, .076]], { n: 9, mat: METAL });
  k.ball(0xffa63a, [0, .33, 0], [.062, .05, .062], { mat: GLOW });
  return still(k, false);
}

const made = [];
function draw(look) {
  for (const thing of made.splice(0)) thing.removeFromParent();
  const spot = new Vector3();
  let glow = null;
  // The menu adds a flame's light to what is behind it. Over so much blue that turns grey, so here it covers.
  const flame = ([x, y, z], [w, h], offset = 3) => {
    camp.flame(0, 0, 0, w, h, "icon");
    const { mesh, u } = camp.flames.pop(), m = mesh.material;
    m.blending = NormalBlending; m.fragmentShader = m.fragmentShader.replace("gl_FragColor = vec4(c * smoothstep(1.0, .7, v.y), 1.0);", "gl_FragColor = vec4(min(c, 1.0), outer * smoothstep(1.0, .9, v.y));").replace("#include <tonemapping_fragment>", "");
    mesh.position.set(x, y, z); mesh.renderOrder = 7; u.offset.value = offset; made.push(mesh);
  };
  camp.light({ ...camp.hours, ...look.hour });
  camp.fire.intensity = camp.fireGlow.value = 0;
  for (const c of look.cast) {
    const actor = camp.creature(c.name, c.at[0], c.at[1], c.turn * RAD, { size: c.size, look: c.look, y: c.y || 0, clip: c.clip || "Idle", phase: c.phase || 0 });
    made.push(actor.root);
    actor.mixer.update(0);
    for (const [name, turn] of Object.entries(c.pose || {})) { const b = actor.bones[name]; b.rotation.order = "YXZ"; b.rotation.set(...turn.map(a => a * RAD)); }
    if (c.torch) {
      const { scale } = actor.made.rig, held = torch(), [x, y, z] = BODY.hand.map((v, i) => (v - BODY.fore[i]) * scale);
      held.position.set(x * 1.25 + (c.torch.shift?.[0] || 0), y * 1.25 + (c.torch.shift?.[1] || 0), z * 1.25 + (c.torch.shift?.[2] || 0));
      held.rotation.set(...c.torch.turn.map(a => a * RAD)); held.scale.setScalar(c.torch.size || 1);
      actor.bones.foreL.add(held); actor.root.updateMatrixWorld(true);
      const [dx, dy, dz] = c.torch.off || [0, 0, 0];
      held.localToWorld(spot.set(0, .30, 0)); flame([spot.x + dx, spot.y + dy, spot.z + dz], c.torch.flame, c.torch.offset);
      glow = spot.clone().add(new Vector3(dx, dy + .12, dz));
    }
  }
  if (look.disc) {
    const { at, r, color } = look.disc, disc = new Mesh(new CircleGeometry(r, 64), new MeshBasicMaterial({ color, fog: false }));
    disc.position.set(...at); camp.scene.add(disc); made.push(disc);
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
  if (glow) {
    glow.project(c);
    const x = (glow.x + 1) / 2 * SIZE, y = (1 - glow.y) / 2 * SIZE, haze = g.createRadialGradient(x, y, 0, x, y, SIZE * .42);
    haze.addColorStop(0, "rgba(255,140,40,.6)"); haze.addColorStop(.35, "rgba(255,110,30,.26)"); haze.addColorStop(1, "rgba(255,90,20,0)");
    g.globalCompositeOperation = "screen"; g.fillStyle = haze; g.fillRect(0, 0, SIZE, SIZE); g.globalCompositeOperation = "source-over";
  }
  // The corners fall away a little, so that the face stays the brightest thing in the tile.
  const [vx, vy, r, dark] = look.vignette || [.5, .5, .8, .5], shade = g.createRadialGradient(vx * SIZE, vy * SIZE, r * SIZE * .45, vx * SIZE, vy * SIZE, r * SIZE);
  shade.addColorStop(0, "rgba(6,10,28,0)"); shade.addColorStop(1, `rgba(6,10,28,${dark})`);
  g.fillStyle = shade; g.fillRect(0, 0, SIZE, SIZE);
  return out;
}

const name = new URLSearchParams(location.search).get("look") || Object.keys(LOOKS)[0], picture = draw(LOOKS[name]);
document.body.append(picture);
picture.onclick = () => { const a = document.createElement("a"); a.download = `icon-${name}.png`; a.href = picture.toDataURL("image/png"); a.click(); };
window.stage = { draw, LOOKS, picture, camp };
