// Player portraits and the small tower/creature thumbnails the HUD shows,
// rendered once offscreen.
import { Vector2, Scene, HemisphereLight, DirectionalLight, PerspectiveCamera, Group, Box3, Vector3, MathUtils, Color, AnimationMixer } from "../vendor/three/three.module.js";
import { clips, spec } from "../models/models.js";
import { towerModel, unitLook, creatureModel } from "./looks.js";
import { escapeHtml } from "../ui/hud.js";
import { sdk as appSdk } from "../../index.jsx";
import renderedThumbnails from "./thumbnail-data.json";
const THUMB_SIZE = 160;
const THUMB_CACHE = "goblin-defend.thumbnails.v2";
export function renderThumbnails(r, {
  towers: e,
  units: t,
  portraits: n
}) {
  const signature = JSON.stringify([e, t, n]);
  if (renderedThumbnails.signature === signature) return renderedThumbnails.value;
  try {
    const cached = JSON.parse(sessionStorage.getItem(THUMB_CACHE));
    if (cached?.signature === signature && [...e.map(key => cached.value?.towers?.[key]), ...t.map(key => cached.value?.units?.[key])]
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
      towers: {},
      units: {},
      portraits: {}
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
  for (let f of t) {
    let g = unitLook(f),
      x = creatureModel(f, g);
    let m = clips(g.model).find(p => p.name === spec(g.model).walk);
    if (m) {
      let p = new AnimationMixer(x);
      p.clipAction(m).play(), p.update(0.3);
    }
    u.units[f] = d(x, {
      pitch: 0.2,
      pad: 1.05,
      focus: 0.5,
      yaw: -0.45
    });
  }
  const portraitAssets = ["player-blue.webp", "player-red.webp", "player-teal.webp", "player-gold.webp"];
  n.forEach(([color], slot) => {
    u.portraits[color] = "_assets/" + portraitAssets[slot];
  });
  i.setPixelRatio(a), i.setSize(s.x, s.y, false), i.toneMappingExposure = o;
  try { sessionStorage.setItem(THUMB_CACHE, JSON.stringify({signature, value:u})); } catch {}
  return u;
}
const playerPortraitCache = new Map();
export function playerPortrait(box, source, sdk = appSdk) {
  if (box.dataset.portraitSource === source) return;
  box.dataset.portraitSource = source;
  box.dataset.portraitState = "loading";
  box.replaceChildren();
  let record = playerPortraitCache.get(source);
  if (!record) {
    record = {
      image: null,
      failed: false
    };
    playerPortraitCache.set(source, record);
    record.ready = (async () => {
      try {
        if (!source) throw new Error("No portrait");
        const url = source.startsWith("_assets/") && sdk ? await sdk.assets.url(source.slice(8), {
          size: "original"
        }) : source;
        const image = new Image();
        image.alt = "";
        image.src = url;
        await image.decode();
        if (!image.naturalWidth) throw new Error("Empty portrait");
        record.image = image;
      } catch {
        record.failed = true;
      }
    })();
  }
  const paint = async () => {
    if (box.dataset.portraitSource !== source) return;
    if (record.failed) {
      box.dataset.portraitState = "fallback";
      return;
    }
    const image = record.image.cloneNode();
    image.style.visibility = "hidden";
    box.replaceChildren(image);
    try {
      if (!image.complete || !image.naturalWidth) await image.decode();
      if (box.dataset.portraitSource !== source || box.firstChild !== image) return;
      image.style.visibility = "visible";
      box.dataset.portraitState = "ready";
    } catch {
      if (box.firstChild === image) {
        box.replaceChildren();
        box.dataset.portraitState = "fallback";
      }
    }
  };
  if (record.image || record.failed) paint();else record.ready.then(paint);
}
export function playerPortraitMarkup(source) {
  return `<div class="pf player-portrait" data-portrait="${escapeHtml(source)}" role="img" aria-label="Player portrait"></div>`;
}
