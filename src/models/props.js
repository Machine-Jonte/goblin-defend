// The rocks on the board and what the towers shoot, by the names the arena asks for.
import { Group, Mesh } from "../vendor/three/three.module.js";
import { Kit, unitMaterial, METAL, through } from "./kit.js";
import { mix, BARK, HEARTWOOD, ROPE, MOSS, LICHEN } from "./parts.js";

// A deck of rough planks pegged to two logs, low enough to walk over, with a stake
// lashed to each corner and its number daubed on in pale paint. The number is geometry,
// as every prop shares one material: brush strokes, cut where a gap runs between planks.
const STROKES = {
  1: [[[-.17, -.17], [-.06, -.25], [.03, -.35]], [[.03, -.35], [.035, 0], [.02, .33]], [[-.17, .33], [.21, .31]]],
  2: [[[-.23, -.18], [-.15, -.29], [.01, -.33], [.17, -.27], [.21, -.13], [.13, .02], [-.03, .16], [-.21, .31]], [[-.25, .32], [.26, .3]]],
  3: [[[-.23, -.25], [-.1, -.32], [.06, -.33], [.18, -.25], [.18, -.12], [.07, -.04], [-.08, -.03]], [[-.08, -.03], [.1, -.01], [.21, .09], [.2, .23], [.07, .32], [-.1, .33], [-.24, .26]]],
  4: [[[.06, -.35], [-.1, -.11], [-.26, .12]], [[-.28, .12], [.28, .1]], [[.12, -.13], [.11, .35]]]
};
const PAINT = 0xfff3d2, DECK = 5, DEEP = .184, BRUSH = .064;
// Darker than the sand, so the paint stands out from as far as a phone shows it.
const BOARDS = [[0x54351d, 0x7d5530], [0x452a18, 0x6b4727], [0x603f24, 0x8a6138]];
// The side of a flat outline, in x/z, where `inside` is above 0.
const cut = (outline, inside) => outline.flatMap((a, i) => {
  const b = outline[(i + 1) % outline.length], p = inside(a), q = inside(b);
  return [...(p >= 0 ? [a] : []), ...(p * q < 0 ? [mix(a, b, p / (p - q))] : [])];
});
function checkpoint(number) {
  const k = new Kit(), wobble = size => (k.random() - .5) * size, paint = { p: [], f: [] }, marks = { p: [], f: [] };
  k.seed = 90 + number * 17;
  // Faces up, whichever way round the outline goes.
  const flat = (on, y, outline) => {
    if (outline.reduce((sum, [x, z], i) => { const [u, v] = outline[(i + 1) % outline.length]; return sum + x * v - u * z; }, 0) > 0) outline.reverse();
    on.f.push(outline.map((_, i) => on.p.length + i));
    for (const [x, z] of outline) on.p.push([x, y, z]);
  };
  for (const x of [-.3, .3]) k.tube(BARK, [[x, .02, -.485], [x + wobble(.03), .02, .485]], .036, { n: 5, tip: HEARTWOOD });
  const strokes = STROKES[number].flatMap(points => {
    const path = through(points);
    const sides = path.map((at, i) => {
      const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], x = b[0] - a[0], z = b[1] - a[1], long = Math.hypot(x, z), w = BRUSH + wobble(.022);
      return [[at[0] - z / long * w, at[1] + x / long * w], [at[0] + z / long * w, at[1] - x / long * w]];
    });
    return sides.slice(1).map(([c, d], i) => [sides[i][0], c, d, sides[i][1]]);
  });
  for (let i = 0; i < DECK; i++) {
    const z = (i - (DECK - 1) / 2) * DEEP, half = DEEP / 2 - .007, top = .074 + wobble(.006), left = -.455 + wobble(.04), right = .455 + wobble(.04), [color, tip] = BOARDS[(i * 2 + number) % 3];
    // Ends split by the axe; the upper edge is worn round.
    const outline = [[left, z - half], [right - .015, z - half], [right, z - wobble(.06)], [right - .025, z + half], [left + .02, z + half], [left - .012, z + wobble(.08)]], n = outline.length;
    const rings = [[.03, 0], [top - .014, 0], [top, .012]].map(([y, worn]) => outline.map(([x, d]) => [x - Math.sign(x) * worn, y, d - Math.sign(d - z) * worn]));
    k.add(color, rings.flat(), [rings[0].map((_, j) => 2 * n + j), ...[0, n].flatMap(r => outline.map((_, j) => [r + j, r + (j + 1) % n, r + n + (j + 1) % n, r + n + j]))], { tip, jitter: .07 });
    for (const x of [-.3, .3]) flat(marks, .0785, [[x - .014, z - .014], [x + .014, z - .014], [x + .014, z + .014], [x - .014, z + .014]]);
    for (const side of [-1, 1]) { const x = side * (.16 + wobble(.2)), d = z + side * half * .45; flat(marks, .0785, [[x - .15, d], [x, d - .008], [x + .13, d + .004], [x, d + .006]]); }
    for (const stroke of strokes) {
      const piece = cut(cut(stroke, a => a[1] - z + half - .002), a => z + half - .002 - a[1]);
      if (piece.length > 2) flat(paint, .082, piece);
    }
  }
  // Spatter off the brush.
  for (const [x, z] of [[.34, -.27], [-.35, .06], [.33, .2], [-.31, -.29]]) { const r = .012 + k.random() * .014; flat(paint, .082, [[x - r, z], [x, z - r], [x + r * 1.4, z], [x, z + r]]); }
  k.add(0x2a190e, marks.p, marks.f, { jitter: 0 });
  k.add(PAINT, paint.p, paint.f, { jitter: .03 });
  k.both(s => {
    for (const z of [-.44, .44]) {
      const h = .15 + k.random() * .07, lean = [s * .455 + wobble(.03), h, z + wobble(.03)];
      k.tube(BARK, [[s * .44, 0, z], lean], [.042, .034], { n: 5, tip: HEARTWOOD });
      k.tube(ROPE, [mix([s * .44, 0, z], lean, .42), mix([s * .44, 0, z], lean, .68)], .05, { n: 5, tip: 0xdcc796 });
    }
  });
  k.ball(MOSS, [-.4, .07, .36], [.075, .03, .07], { rough: .4, tip: LICHEN, detail: 0 });
  k.ball(MOSS, [.41, .07, -.32], [.06, .028, .08], { rough: .4, tip: LICHEN, detail: 0 });
  return k;
}
const PROPS = {
  // The arena fits its footprint to a cell.
  "detail-rocks"() {
    const k = new Kit();
    k.seed = 41;
    k.ball(0x6f6b72, [-.04, .2, -.04], [.56, .5, .5], { rough: .3, tip: 0xaaa5a3, jitter: .09 });
    k.ball(0x625e66, [.4, .12, .2], [.34, .32, .3], { rough: .34, tip: 0x9c9795, jitter: .09 });
    k.ball(0x77726f, [-.42, .1, .28], [.28, .25, .26], { rough: .34, tip: 0xb3ada6, jitter: .09 });
    k.ball(0x5d5961, [.2, .08, .48], [.18, .16, .16], { rough: .3, tip: 0x98938f });
    k.ball(0x5c8a3b, [-.1, .6, -.08], [.33, .1, .28], { rough: .4, tip: 0x93bd58, detail: 1 });
    k.ball(0x5c8a3b, [.42, .4, .18], [.17, .07, .15], { rough: .4, tip: 0x93bd58, detail: 0 });
    for (const [x, z] of [[-.5, -.28], [.52, -.2], [-.12, .56]]) for (let i = 0; i < 4; i++) k.spike(0x4a7a34, [x, -.02, z], [x + (i - 1.5) * .09, .2 + i % 2 * .07, z + (i % 2 - .5) * .14], .03, { n: 3, tip: 0x9cc95f });
    return k;
  },
  "checkpoint-1": () => checkpoint(1),
  "checkpoint-2": () => checkpoint(2),
  "checkpoint-3": () => checkpoint(3),
  "checkpoint-4": () => checkpoint(4),
  // Flies with lookAt, so the tip is at +z.
  "weapon-ammo-arrow"() {
    const k = new Kit();
    k.tube(0x8a6238, [[0, 0, -.24], [0, 0, .2]], .026, { n: 5, tip: 0xb98a54 });
    k.spike(0xb9c4d0, [0, 0, .16], [0, 0, .34], .062, { n: 4, mat: METAL });
    for (const a of [0, 90]) k.plate(0xc0493b, [[-.09, -.04], [.09, -.04], [.09, .02], [0, .1], [-.09, .02]], .012, { at: [0, 0, -.18], rot: [-90, 0, a], tip: 0xe8705c });
    return k;
  },
  "weapon-ammo-boulder"() {
    const k = new Kit();
    k.ball(0x6f6a66, [0, 0, 0], [.28, .26, .25], { rough: .26, tip: 0xa39c93, jitter: .1 });
    k.ball(0x5a5553, [.1, .13, .08], [.13, .1, .11], { rough: .3, tip: 0x8d867f });
    return k;
  }
};
export function props() {
  const root = new Group();
  for (const [name, build] of Object.entries(PROPS)) {
    const k = build(), mesh = new Mesh(k.geometry(k.bake(null, name === "detail-rocks")), unitMaterial());
    mesh.name = name;
    root.add(mesh);
  }
  return { root, clips: [], skinned: false };
}
