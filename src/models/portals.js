// The two gates: the horned skull the goblins come out of, and the gate
// of the castle they must not reach. Both are built round the same opening, which
// stays clear: .84 to each side, straight to 1.62 and a half circle above that.
import { Group, Mesh, MeshStandardMaterial } from "../vendor/three/three.module.js";
import { Kit, unitMaterial, METAL, GLOSS, GLOW } from "./kit.js";
import { mix, add, rope, trophy, horn, ROPE, MOSS, IVORY } from "./parts.js";
import { group, skull } from "./scenery.js";

const TAU = Math.PI * 2, DEG = 180 / Math.PI, mean = (a, b) => (a + b) / 2;
const BONE = 0xe9dcbb, BONEDARK = 0x7a5a45, LAVA = 0xff5a1c, HOT = 0xffb84a, BASALT = 0x34283f, BASALTTIP = 0x6d5878;
const GOLD = 0xe8b13c, GOLDTIP = 0xffe08a;

export function skullGate() {
  const k = new Kit();
  k.seed = 19;
  // Rough basalt legs, and seven leaning stones over the opening with fire between them.
  k.both(s => {
    k.loft(BASALT, [[-.25, .62, .56], [.35, .5, .44], [1, .46, .42], [1.72, .47, .42]], { at: [s * 1.35, 0, 0], n: 7, turn: s * .3, tip: BASALTTIP, jitter: .13 });
    k.ball(BASALT, [s * 1.72, .12, .12], [.4, .42, .4], { rough: .35, tip: BASALTTIP, jitter: .12 });
    k.ball(0x2a2034, [s * 1.5, .2, -.42], [.46, .62, .4], { rough: .35, tip: BASALTTIP, jitter: .12 });
    // Cracks down the legs.
    k.tube(LAVA, [[s * 1.5, .1, .5], [s * 1.36, .5, .46], [s * 1.5, .86, .44], [s * 1.34, 1.3, .43], [s * 1.42, 1.66, .42]], [.05, .035, .045, .03, .012], { n: 4, mat: GLOW, jitter: 0, tip: HOT });
    k.tube(LAVA, [[s * 1.36, .5, .46], [s * 1.18, .74, .44], [s * 1.1, .98, .42]], [.028, .024, 0], { n: 4, mat: GLOW, jitter: 0 });
  });
  for (let i = 0; i < 7; i++) {
    const a = (i + .5) / 7 * Math.PI, R = 1.23 + (i % 2) * .05, tilt = (k.random() - .5) * 9;
    k.box(i % 2 ? BASALT : 0x3d2f49, [Math.cos(a) * R, 1.62 + Math.sin(a) * R, -.02], [.56, .7, .82 + k.random() * .16], { rot: [0, tilt * .4, a * DEG - 90 + tilt], top: [1.12, .92], chamfer: .1, tip: BASALTTIP, jitter: .12 });
  }
  for (let i = 1; i < 7; i++) { const a = i / 7 * Math.PI; k.box(i % 2 ? LAVA : 0xff7a26, [Math.cos(a) * 1.2, 1.62 + Math.sin(a) * 1.2, -.02], [.09, .66, .76], { rot: [0, 0, a * DEG - 90], mat: GLOW, jitter: 0, chamfer: .01 }); }
  // The glowing lip of the opening.
  const lip = [[-.9, 0, .36], [-.9, 1.62, .36]];
  for (let i = 1; i < 10; i++) { const a = Math.PI - i / 10 * Math.PI; lip.push([Math.cos(a) * .9, 1.62 + Math.sin(a) * .9, .36]); }
  lip.push([.9, 1.62, .36], [.9, 0, .36]);
  k.tube(HOT, lip, .045, { n: 4, mat: GLOW, jitter: 0 });
  // Obsidian behind, like a crown of thorns.
  for (let i = 0; i < 11; i++) {
    const a = (i + .5) / 11 * Math.PI, L = 1 + (i % 2) * .4 + k.random() * .2, x = Math.cos(a), y = Math.sin(a);
    k.spike(0x2c1f38, [x * 1.35, 1.35 + y * 1.25, -.3], [x * (1.45 + L * .7), 1.4 + y * (1.3 + L * .45), -.55 - L * .55], .17, { n: 5, bend: [x * .1, .12, 0], tip: i % 2 ? 0xa8323c : 0x7d4a8c, jitter: .1 });
  }
  // The beast's skull over the arch, tipped back so it faces the player.
  skull(k, [0, 2.72, .3], .62, { tilt: -34, eyes: 0xff4a18, jaw: false });
  // Its horns sweep out over the legs and forward: the gate's outline from above.
  k.both(s => {
    const path = [[s * .4, 2.95, .02], [s * .98, 3.2, -.12], [s * 1.7, 3.2, -.08], [s * 2.34, 3.0, .18], [s * 2.66, 2.86, .62], [s * 2.6, 2.86, 1.06]];
    k.tube(BONE, path, [.27, .29, .25, .19, .11, 0], { n: 8, tip: 0xfff3d6, jitter: .06 });
    k.tube(BONEDARK, path.slice(3).map(([x, y, z], i) => [x, y + .012, z]), [.2, .122, 0], { n: 8, tip: 0x4a3230, jitter: .06 });
    for (let i = 0; i < 6; i++) {
      const t = i / 6 * 2.7, j = Math.floor(t), f = t - j, at = path[j].map((v, n) => v + (path[j + 1][n] - v) * f), way = [path[j + 1][0] - path[j][0], path[j + 1][2] - path[j][2]];
      k.ring(i % 2 ? 0xc9b48c : 0xb39a72, at, .275 - i * .012, .035, { rot: [0, Math.atan2(way[0], way[1]) * DEG, 0], n: 9, m: 4 });
    }
    k.ring(GOLD, [s * .8, 3.13, -.06], .31, .055, { rot: [0, 90, 0], n: 9, m: 4, mat: METAL });
  });
  // Offerings: crystals, small skulls and candles at its feet.
  k.both(s => {
    for (const [x, z, r, h, turn] of [[2.0, .2, .15, .95, 14], [2.22, .02, .1, .62, 30], [1.86, -.1, .12, .72, -4]]) k.gem(0xff3d2a, [s * x, h * .3, z], r, h, { rot: [8, 0, -s * turn], tip: 0xffa07a, jitter: .1 });
    skull(k, [s * 1.36, .14, .62], .17, { tilt: -20, turn: s * 14 }); skull(k, [s * 1.7, .1, .66], .14, { tilt: -10, turn: s * 40 }); skull(k, [s * 1.53, .36, .56], .13, { tilt: -30, turn: -s * 20 });
    for (const [x, z, h] of [[1.1, .58, .2], [1.95, .52, .16]]) { k.tube(0xe8d8b0, [[s * x, -.1, z], [s * x, h, z]], [.065, .055], { n: 6, tip: 0xfff1cc }); k.gem(HOT, [s * x, h + .07, z], .035, .15); }
  });
  return k;
}

// The castle at the exit, as goblins build one: logs, hide, rope, bone and moss. The arch
// is its gate. `glow` holds what shines in the colour of its owner.
const LOGS = [[0x5b4029, 0x86623c], [0x6b4a2a, 0x9a7242], [0x7a5330, 0xa87c48], [0x64432a, 0x8d683d]], CUT = 0xe0bd84, STRAW = 0xa8843e, STRAWTIP = 0xd9b765, HIDE = 0x8a5128, HIDETIP = 0xc08a52, LAMP = 0xffc65c;
export function castle() {
  const k = new Kit(), glow = new Kit();
  k.seed = 23;
  k.fine = glow.fine = true;
  const cord = (at, R, r, o) => rope(k, at, R, r, { m: 4, ...o });
  // The parts it is made of. A stake: an upright log, its point cut white.
  let logs = 0;
  const stake = (from, to, r, o = {}) => {
    const [color, tip] = LOGS[logs++ * 7 % 4], cut = Math.min(.45, r * 2.3 / Math.hypot(...to.map((v, i) => v - from[i]))), neck = mix(to, from, cut), n = o.sides || (r > .1 ? 8 : 6);
    k.tube(color, [from, neck, mix(neck, to, .01), to], [r * 1.04, r, r * .97, r * .1], { edgy: true, sides: n, tip, jitter: .1, paint: (x, y, z, i) => i >= n * 2 ? [CUT, .95] : [0x3f2814, i % 3 ? 0 : .3] });
  };
  // A log on its side, sawn off at both ends.
  const beam = (from, to, r) => {
    const [color, tip] = LOGS[logs++ * 7 % 4], n = r > .1 ? 9 : 7, way = to.map((v, i) => v - from[i]), L = Math.hypot(...way), out = way.map(v => v / L * .012);
    k.tube(color, [from, to], r, { sides: n, tip, jitter: .1, paint: (x, y, z, i) => [0x3f2814, i % 3 ? 0 : .35] });
    k.tube(CUT, [to, add(to, out)], [r * .84, r * .8], { sides: n, jitter: .03 }); k.tube(CUT, [from, from.map((v, i) => v - out[i])], [r * .84, r * .8], { sides: n, jitter: .03 });
  };
  const moss = (at, r, flat = .4) => k.ball(MOSS, at, [r, r * flat, r * .85], { rough: .3, fine: 1, tip: 0x9cc04f, jitter: .12 });
  const toadstool = ([x, y, z], r) => { k.tube(0xf1e4c6, [[x, y - .06, z], [x, y + r * .9, z]], [r * .36, r * .28], { sides: 6 }); k.loft(0xb8392a, [[y + r * .7, r * 1.02], [y + r * .95, r], [y + r * 1.5, r * .6], [y + r * 1.7, r * .1]], { at: [x, 0, z], sides: 10, edgy: true, tip: 0xe0684a }); for (const a of [.5, 2.6, 4.6]) k.ball(0xfff3dc, [x + Math.sin(a) * r * .62, y + r * 1.38, z + Math.cos(a) * r * .62], r * .17, { fine: 0 }); };
  // A roof of straw in layers, each with a ragged hem.
  const thatch = (x, z, y, R, high, rows = 3) => {
    const n = 22;
    for (let row = 0; row < rows; row++) {
      const t = row / rows, u = Math.min(1, t + 1.25 / rows), wide = R * (1 - t * .92), slim = Math.max(.02, R * (1 - u * .92)), p = [], f = [];
      for (let i = 0; i < n; i++) { const a = (i + row * .5) / n * TAU, w = wide * (i % 2 ? .93 : 1.04 + k.random() * .05), drop = i % 2 ? .02 : -.05 - k.random() * .05; p.push([Math.sin(a) * w, t * high + drop, Math.cos(a) * w], [Math.sin(a) * mean(wide, slim), mean(t, u) * high + high * .05, Math.cos(a) * mean(wide, slim)], [Math.sin(a) * slim, u * high, Math.cos(a) * slim]); }
      p.push([0, t * high + .03, 0], [0, u * high, 0]);
      for (let i = 0; i < n; i++) { const a = i * 3, b = (i + 1) % n * 3; f.push([a, b, b + 1, a + 1], [a + 1, b + 1, b + 2, a + 2], [b, a, n * 3], [a + 2, b + 2, n * 3 + 1]); }
      k.add(row % 2 ? 0xb8934a : STRAW, p, f, { at: [x, y, z], tip: STRAWTIP, jitter: .09, paint: (X, Y, Z, i) => [0x6b4c20, i < n * 3 && (i / 3 | 0) % 2 ? .4 : 0] });
    }
    // The poles it hangs on stick out at the top, tied together.
    for (const a of [.4, 2.5, 4.6]) k.tube(LOGS[1][0], [[x - Math.sin(a) * .03, y + high * .86, z - Math.cos(a) * .03], [x + Math.sin(a) * .13, y + high * 1.24, z + Math.cos(a) * .13]], [.032, .024], { sides: 5, tip: CUT });
    cord( [x, y + high * .99, z], .065, .03, { sides: 10 });
  };
  // A round tower of stakes: tied twice, with a deck on top, and a roof or a fire on that.
  const tower = (x, z, r, h, { roof = 0, flag = false, lights = [0], stakes = 11 } = {}) => {
    const out = (a, R, y) => [x + Math.sin(a) * R, y, z + Math.cos(a) * R], thick = r * Math.PI / stakes * 1.12;
    for (let i = 0; i < stakes; i++) { const a = i / stakes * TAU; stake(out(a, r * 1.08, -.15), out(a, r * .95, h + (i % 3) * .05), thick); }
    for (const t of [.3, .8]) cord( [x, h * t, z], r + thick * .72, .032, { sides: 18 });
    for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * TAU; k.tube(LOGS[3][0], [out(a, r * .98, h - .34), out(a, r * 1.32, h + .02)], [.045, .05], { sides: 5, tip: LOGS[3][1] }); }
    k.loft(LOGS[1][0], [[h, r * 1.34], [h + .09, r * 1.38], [h + .1, r * 1.34]], { at: [x, 0, z], sides: 16, edgy: true, tip: LOGS[2][1], paint: (X, y, Z, i) => [0x3f2814, i % 2 ? .4 : 0] });
    for (const a of lights) {
      const at = out(a, r * .98 + thick * .8, h * .56), rot = [0, a * DEG, 0];
      k.plate(0x3a2314, [[-.13, -.17], [.13, -.17], [.12, .12], [0, .24], [-.12, .12]], .06, { at, rot }); k.plate(LAMP, [[-.075, -.11], [.075, -.11], [.07, .08], [0, .15], [-.07, .08]], .09, { at, rot, mat: GLOW, jitter: 0 });
    }
    if (!roof) {
      for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * TAU; stake(out(a, r * 1.24, h + .02), out(a, r * 1.42, h + .4 + i % 2 * .07), .068); }
      cord( [x, h + .2, z], r * 1.36, .026, { sides: 18 });
      // A fire in a clay bowl.
      k.loft(0x5a4334, [[h + .09, .12], [h + .2, .22], [h + .3, .25], [h + .3, .2], [h + .22, .16]], { at: [x, 0, z], edgy: true, sides: 12, tip: 0x9a7352 });
      for (let i = 0; i < 5; i++) k.ball(i % 2 ? 0x3a2a24 : 0xff6a1e, [x + Math.sin(i * 1.3) * .1, h + .27, z + Math.cos(i * 1.3) * .1], .065, { fine: 0, mat: i % 2 ? 1 : GLOW });
      for (const [a, s] of [[0, 1], [2.2, .7], [4.2, .6]]) k.gem(0xffa02e, [x + Math.sin(a) * .06, h + .4, z + Math.cos(a) * .06], .1 * s, .42 * s, { tip: 0xffe08a });
      return;
    }
    for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * TAU; k.tube(LOGS[0][0], [out(a, r * 1.12, h), out(a, r * 1.12, h + .4)], .045, { sides: 5, tip: LOGS[0][1] }); }
    const top = h + .3, R = r * 1.72, high = roof;
    thatch(x, z, top, R, high, flag ? 4 : 3);
    moss([x - R * .5, top + high * .36, z + R * .25], R * .3, .5); moss([x + R * .34, top + high * .56, z + R * .1], R * .2, .5);
    // Strips of cloth in the owner's colour, tied on at the peak.
    for (let i = 0; i < 5; i++) { const a = (i - 2) * .62, W = R * .11, at = (t, side, up = .045) => { const w = R * (1 - t * .92) * 1.03 + up; return [x + Math.sin(a) * w + Math.cos(a) * side, top + t * high + up, z + Math.cos(a) * w - Math.sin(a) * side]; }, p = [at(.88, -W * .4), at(.88, W * .4), at(.5, -W * .8, .075), at(.5, W * .8, .075), at(.18, -W, .09), at(.18, W, .09), at(.05, 0, .1)]; p.push(...p.map(([X, Y, Z]) => [X, Y - .025, Z])); glow.add(0xffffff, p, [[0, 1, 3, 2], [2, 3, 5, 4], [4, 5, 6], [8, 7, 9, 10], [10, 9, 11, 12], [12, 11, 13], ...[[0, 2], [2, 4], [4, 6], [6, 5], [5, 3], [3, 1], [1, 0]].map(([a, b]) => [a, b, b + 7, a + 7])], { jitter: 0 }); }
    if (flag) {
      k.tube(LOGS[1][0], [[x, top + high * .9, z], [x, top + high + .85, z]], [.04, .03], { sides: 6 });
      trophy(k, [x, top + high + .9, z], .1);
      glow.plate(0xffffff, [[0, .2], [.36, .15], [.68, .2], [.56, .06], [.7, -.08], [.44, -.1], [.36, -.2], [.2, -.12], [0, -.17]], .04, { at: [x + .03, top + high + .56, z], rot: [-24, 0, 0], jitter: 0 });
    }
  };
  // The arch: two great trunks with their roots, and boughs bent over them, tied together.
  k.both(s => {
    k.loft(LOGS[0][0], [[-.2, .34, .42, s * .07], [.1, .28, .35, s * .03], [.45, .23, .3], [1.1, .22, .28], [1.7, .235, .3]], { at: [s * 1.14, 0, 0], sides: 14, tip: 0x8d683d, jitter: .08, paint: (x, y, z, i) => [0x3a2413, i % 3 === 0 ? .5 : 0] });
    for (const [x, z] of [[.45, .35], [.5, -.25], [.12, .62]]) k.tube(LOGS[0][0], [[s * 1.2, .34, z * .3], [s * (1.16 + x * .6), .12, z * .7], [s * (1.16 + x), -.06, z]], [.15, .1, .04], { sides: 7, tip: 0x7a5836 });
    for (const y of [.62, 1.5]) for (const d of [-.035, .035]) cord( [s * 1.14, y + d, 0], .29, .038, { sides: 14, scale: [.86, 1.08, 1] });
    moss([s * 1.3, 1.02, .24], .13, 1.2); moss([s * 1.2, .16, .42], .17, .6);
    toadstool([s * 1.52, .06, .5], .11); toadstool([s * 1.34, .04, .62], .075);
    tower(s * 1.98, .02, .46, 1.7, { lights: [0, -s * .9] });
    // A shield of planks in a hide rim on each, its face in the owner's colour.
    const shield = R => Array.from({ length: 14 }, (_, i) => [Math.sin(i / 14 * TAU) * R, Math.cos(i / 14 * TAU) * R * 1.08]);
    k.plate(HIDE, shield(.31), .07, { at: [s * 1.98, .5, .6], rot: [-14, 0, 0], tip: HIDETIP });
    glow.plate(0xffffff, shield(.23), .07, { at: [s * 1.98, .5, .625], rot: [-14, 0, 0], jitter: 0 });
    trophy(k, [s * 1.98, .52, .685], .1);
    for (const [y, z, r] of [[1.28, .3, .15], [.98, .36, .11], [.12, .4, .2]]) moss([s * 2.4, y, z], r, .8);
  });
  for (const z of [.17, -.19]) k.tube(LOGS[z > 0 ? 1 : 3][0], Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (1 - i / 8), R = 1.085; return [Math.cos(a) * R, 1.6 + Math.sin(a) * R, z]; }), .165, { sides: 9, edgy: true, tip: LOGS[2][1], jitter: .08, paint: (x, y, z, i) => [0x3a2413, i % 3 === 0 ? .45 : 0] });
  for (const a of [22, 58, 90, 122, 158]) { const x = Math.cos(a / DEG), y = Math.sin(a / DEG); for (const d of [-2.4, 2.4]) cord( [Math.cos((a + d) / DEG) * 1.085, 1.6 + Math.sin((a + d) / DEG) * 1.085, -.01], .27, .036, { sides: 14, rot: [0, 90, a - 90], scale: [1.32, .72, 1] }); moss([x * 1.27, 1.62 + y * 1.27, .1], .1 + a % 4 * .015, .6); }
  // Two rows of stakes run back to the hall, with trodden earth between them.
  k.both(s => {
    for (let i = 0; i < 7; i++) stake([s * 1.9, -.2, .42 + i * .19], [s * (1.86 + i % 2 * .03), 1.24 + (i * 5 % 3) * .09, .42 + i * .19], .105);
    for (const y of [.42, .98]) beam([s * 1.74, y, .34], [s * 1.74, y, 1.7], .055);
    for (const z of [.62, 1.16]) for (const y of [.42, .98]) k.box(ROPE, [s * 1.76, y, z], [.15, .15, .07], { chamfer: .03 });
    moss([s * 1.88, 1.18, .8], .12); moss([s * 1.72, .02, 1.3], .2);
  });
  k.box(0x7d5c38, [0, -.12, 1.2], [3.5, .16, 1.9], { chamfer: .04, tip: 0xa98652 });
  for (let i = 0; i < 6; i++) k.box(LOGS[i % 4][0], [(i % 2 - .5) * .06, -.03, .42 + i * .2], [1.1, .07, .15], { rot: [0, (k.random() - .5) * 9, 0], tip: LOGS[i % 4][1] });
  // The crest is a mesh of its own, so that the board need not lie in its shade.
  k.joint("gate", null, [0, 0, 0]).joint("crest", "gate", [0, 0, 0]).on("crest");
  // The walk over the gate: logs side by side, stakes along both edges, two great tusks.
  for (let i = 0; i < 5; i++) beam([-1.3 - i % 2 * .08, 2.84, -.27 + i * .17], [1.3 + (i + 1) % 2 * .08, 2.84, -.27 + i * .17], .095);
  for (const x of [-1.05, -.38, .38, 1.05]) for (const d of [-.04, .04]) k.tube(ROPE, [[x + d, 2.78, .52], [x + d, 2.945, .48], [x + d, 2.955, .07], [x + d, 2.945, -.34], [x + d, 2.78, -.38]], .026, { sides: 5, edgy: true });
  for (const z of [.5, -.36]) for (let i = 0; i < 11; i++) if (z < 0 || Math.abs(i - 5) > 1) { const x = -1.15 + i * .23; stake([x, 2.7, z], [x + (k.random() - .5) * .04, 3.2 + i % 2 * .1, z + Math.sign(z) * .06], .082); }
  k.both(s => {
    k.tube(0xb39a6c, [[s * 1.24, 2.76, .5], [s * 1.52, 2.96, .7], [s * 1.6, 3.3, .82], [s * 1.38, 3.66, .8]], [.13, .115, .08, .004], { sides: 10, tip: 0xfff6dc, paint: horn });
    cord( [s * 1.27, 2.79, .52], .13, .034, { sides: 12, rot: [40, 60, 0] });
    moss([s * .72, 2.94, .2], .17); moss([s * 1.1, 2.95, -.1], .13);
  });
  // The banner hangs from the walk, a horned skull over it.
  glow.plate(0xffffff, [[-.32, .42], [.32, .42], [.33, -.2], [.22, -.42], [.13, -.28], [0, -.55], [-.12, -.3], [-.21, -.45], [-.33, -.22]], .05, { at: [0, 2.56, .66], rot: [-8, 0, 0], jitter: 0 });
  beam([-.44, 2.98, .62], [.44, 2.98, .62], .055);
  trophy(k, [0, 3.06, .68], .2);
  k.both(s => k.tube(0x8a6a44, [[s * .15, 3.12, .62], [s * .32, 3.12, .62], [s * .42, 3.3, .68]], [.06, .05, .004], { sides: 7, tip: IVORY, paint: horn }));
  // The hall leans well back: the board is seen from above, and a
  // fort that stood straight would be nothing but roofs.
  const mine = k.parts.length, lit = glow.parts.length;
  for (let i = 0; i < 20; i++) { const a = (i + .5) / 20 * TAU, x = Math.sin(a), z = Math.cos(a); stake([x * 1.02, -.2, 1.5 + z * .74], [x * .96, 1.95 + i % 3 * .1, 1.5 + z * .7], .165); }
  for (const y of [.75, 1.62]) for (const d of [-.035, .035]) cord( [0, y + d, 1.5], 1.11, .04, { sides: 22, scale: [1, .75, 1] });
  k.loft(LOGS[1][0], [[1.72, .95, .68], [1.8, .95, .68]], { at: [0, 0, 1.5], sides: 16, edgy: true, tip: LOGS[2][1] });
  tower(0, 1.36, .56, 2.6, { roof: 1.2, flag: true, lights: [-.5, .5] });
  k.both(s => { tower(s * 1.86, 1.86, .38, 1.5, { roof: .95, stakes: 9 }); for (const [y, r] of [[1.4, .16], [1.1, .13], [.2, .2]]) moss([s * 1.26, y, 2.1], r, .8); toadstool([s * 1.2, .1, 2.36], .13); });
  // Its door is a hide between two tusks, with a lamp on either side and a skull above.
  k.plate(0x2c1a10, [[-.34, -.46], [.34, -.46], [.33, .22], [0, .5], [-.33, .22]], .08, { at: [0, .44, 2.36] });
  k.plate(HIDE, [[-.3, .3], [.28, .34], [.1, 0], [.2, -.4], [.04, -.34], [-.1, -.43], [-.2, -.36], [-.3, -.42]], .05, { at: [0, .44, 2.42], tip: HIDETIP });
  k.both(s => {
    k.tube(0xb39a6c, [[s * .42, -.04, 2.42], [s * .5, .5, 2.5], [s * .32, .95, 2.52], [s * .06, 1.08, 2.5]], [.09, .085, .055, .004], { sides: 9, tip: 0xfff6dc, paint: horn });
    k.loft(LAMP, [[.62, .05], [.7, .09], [.82, .07]], { at: [s * .74, 0, 2.42], sides: 7, mat: GLOW, jitter: 0 }); k.spike(HIDE, [s * .74, .82, 2.42], [s * .74, 1.0, 2.42], .12, { sides: 7 });
  });
  trophy(k, [0, 1.3, 2.34], .19);
  const lean = (kit, from) => kit.placed(from, [0, -.5, 1.95], [-46, 0, 0], .8);
  lean(k, mine), lean(glow, lit);
  k.on("gate");
  for (let i = 0; i < 3; i++) k.box(LOGS[i][0], [(i - 1) * .04, -.14, 2.26 + i * .2], [1.3, .1, .17], { rot: [0, i * 3 - 3, 0], tip: LOGS[i][1] });
  return { k, glow };
}

export function portals() {
  const root = new Group();
  const entrance = group("gate-entrance", new Mesh(skullGate().still(), unitMaterial()));
  const { k, glow } = castle();
  const lamp = new MeshStandardMaterial({ color: 0x1a2030, emissive: 0x1f7dff, roughness: .35 });
  const shine = new Mesh(glow.still(), lamp);
  shine.name = "gate-exit-glow";
  const [arch, crest] = k.stills().map(shape => new Mesh(shape, unitMaterial()));
  crest.name = "gate-exit-crest";
  root.add(entrance, group("gate-exit", arch, crest, shine));
  return { root, clips: [], skinned: false };
}
