// The small tower thumbnails the HUD shows, rendered once offscreen; the units are drawn in
// unit-portrait.js, and the faces of units and players in face-thread.js.
import { Vector2, Scene, HemisphereLight, DirectionalLight, PerspectiveCamera, Group, Box3, Vector3, MathUtils, Color } from "../vendor/three/three.module.js";
import { towerModel } from "./looks.js";
import renderedThumbnails from "./thumbnail-data.json";
const THUMB_SIZE = 160;
const THUMB_CACHE = "goblin-defend.thumbnails.v4";
export function renderThumbnails(r, {
  towers: e
}) {
  const signature = JSON.stringify(e);
  if (renderedThumbnails.signature === signature) return renderedThumbnails.value;
  try {
    const cached = JSON.parse(sessionStorage.getItem(THUMB_CACHE));
    if (cached?.signature === signature && e.map(key => cached.value?.towers?.[key])
      .every(image => typeof image === "string" && image.startsWith("data:image/png;base64,"))) return cached.value;
  } catch {}
  let i = r.renderer,
    s = i.getSize(new Vector2()),
    a = i.getPixelRatio(),
    o = i.toneMappingExposure;
  i.setPixelRatio(1), i.setSize(THUMB_SIZE, THUMB_SIZE, false), i.toneMappingExposure = 1.15;
  let c = new Scene();
  c.add(new HemisphereLight(16777215, 6715204, 2.2));
  let l = new DirectionalLight(16773853, 2.4);
  l.position.set(-2, 4, 3), c.add(l);
  let h = new PerspectiveCamera(30, 1, 0.05, 50),
    u = {
      towers: {}
    },
    d = (f, {
      pitch: g = 0.35,
      pad: x = 1.12,
      yaw: m = -0.5,
      focus: p = 0.5,
      bg: _ = null
    } = {}) => {
      let b = new Group();
      b.add(f), b.rotation.y = m, c.add(b), b.updateMatrixWorld(true);
      let v = new Box3().setFromObject(b, true),
        A = v.getSize(new Vector3()),
        T = v.getCenter(new Vector3());
      T.y = v.min.y + A.y * p;
      let D = Math.max(A.x, A.y, A.z) * 0.5 * x / Math.tan(MathUtils.degToRad(h.fov / 2));
      h.position.set(T.x, T.y + Math.sin(g) * D, T.z + Math.cos(g) * D), h.lookAt(T), c.background = _ === null ? null : new Color(_), i.setClearColor(0, 0), i.render(c, h);
      let w = i.domElement.toDataURL("image/png");
      return c.remove(b), w;
    };
  for (let f of e) u.towers[f] = d(towerModel(f), {
    pitch: 0.42,
    pad: 1,
    focus: 0.5
  });
  i.setPixelRatio(a), i.setSize(s.x, s.y, false), i.toneMappingExposure = o;
  try { sessionStorage.setItem(THUMB_CACHE, JSON.stringify({signature, value:u})); } catch {}
  return u;
}
