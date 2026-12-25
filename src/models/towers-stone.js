// Watch, archer, mage, sniper, cannon, siege, drum and totem.
import { Kit, METAL, GLOSS, GLOW } from "./kit.js";
import { mix } from "./parts.js";

const TAU = Math.PI * 2, DEG = 180 / Math.PI;
export const round = (n, r, fn, turn = 0) => { for (let i = 0; i < n; i++) { const a = (i + turn) / n * TAU; fn(Math.sin(a) * r, Math.cos(a) * r, a * DEG, i); } };
// Every tower stands on the same kerb of rough stones, with its colour laid in it.
export function base(color, o = {}) {
  const k = new Kit();
  k.joint("body", null, [0, 0, 0]).on("body");
  k.loft(0x8d8578, [[0, .4], [.05, .405], [.075, .385]], { n: 10, tip: 0xc4baa5, jitter: .1 });
  k.loft(color, [[.06, .345], [.092, .335]], { n: 10, mat: o.mat, jitter: .04 });
  k.loft(o.floor ?? 0x6f675c, [[.07, .285], [.105, .275]], { n: 10, tip: 0x9a9081, jitter: .1 });
  round(5, .385, (x, z, a, i) => k.box(i % 2 ? 0xb8ad98 : 0xa39884, [x, .055, z], [.13, .1 + i % 3 * .015, .09], { chamfer: .022, rot: [0, a, 0], jitter: .08 }), .3);
  return k;
}
export const moving = (k, name, at, parent = "body", light = false) => k.joint(name, parent, at, light).on(name);
// A wall that is a stack of courses, with a few stones standing proud.
export function wall(k, color, tip, y0, y1, r0, r1, o = {}) {
  const rows = o.rows ?? 4, n = o.n ?? 9;
  k.loft(color, Array.from({ length: rows + 1 }, (_, i) => { const t = i / rows; return [y0 + (y1 - y0) * t, (r0 + (r1 - r0) * t) * (i % 2 ? .985 : 1)]; }), { n, tip, jitter: .09 });
  for (let i = 0; i < (o.stones ?? 9); i++) { const t = .1 + k.random() * .75, a = k.random() * TAU, r = r0 + (r1 - r0) * t; k.box(i % 3 ? color : tip, [Math.sin(a) * r * .97, y0 + (y1 - y0) * t, Math.cos(a) * r * .97], [.1, .055, .035], { rot: [0, a * DEG, 0], chamfer: .012, jitter: .15 }); }
}
export function battlement(k, color, tip, y, r, n, o = {}) {
  k.loft(color, [[y - .09, r * .84], [y - .02, r], [y + .03, r]], { n: 12, tip, jitter: .07 });
  round(n, r * .92, (x, z, a) => k.box(tip, [x, y + .075, z], [r * .36, .12, .09], { rot: [0, a, 0], chamfer: .02, jitter: .09 }), o.turn ?? .5);
}
const plank = (k, color, a, b, r, o) => k.tube(color, [a, b], r, { n: 4, jitter: .12, ...o });
// A square roof of overlapping shingle courses with ridge poles.
function roof(k, y, w, h, color, tip, ridge) {
  for (let i = 0; i < 4; i++) { const t = i / 4, s = w * (1 - t * .8), e = w * (1 - (i + 1) / 4 * .8) + .012; k.loft(i % 2 ? color : tip, [[y + h * t - .018, s * 1.414], [y + h * t + .012, s * 1.414], [y + h * (t + .25), e * 1.35]], { n: 4, turn: 0, rot: [0, 45, 0], at: [0, 0, 0], tip, jitter: .1 }); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.tube(ridge, [[x * w * 1.02, y + .005, z * w * 1.02], [x * w * .2, y + h * .92, z * w * .2]], [.026, .02], { n: 4 });
  k.gem(0xf2c14a, [0, y + h + .035, 0], .055, .16, { mat: METAL });
}
// A crossbow lying along +z: `L` long, `w` wide.
function bow(k, y, z, L, w, wood, iron, o = {}) {
  k.box(wood, [0, y, z + L * .32], [.07, .06, L], { chamfer: .012, tip: o.tip });
  k.box(iron, [0, y + .035, z + L * .3], [.03, .02, L * .9], { mat: METAL, chamfer: .005 });
  const Z = z + L * .68;
  k.tube(iron, [[-w, y + .02, Z - w * .42], [-w * .55, y + .02, Z - w * .08], [0, y + .02, Z + .02], [w * .55, y + .02, Z - w * .08], [w, y + .02, Z - w * .42]], [.014, .028, .036, .028, .014], { n: 5, mat: METAL });
  k.tube(0xf3e7c8, [[-w, y + .03, Z - w * .42], [0, y + .03, Z - w * .72], [w, y + .03, Z - w * .42]], .008, { n: 3 });
  k.tube(0xd8b483, [[0, y + .055, Z - w * .7], [0, y + .055, z + L * .93]], .013, { n: 4 }); k.spike(0xe8eef4, [0, y + .055, z + L * .9], [0, y + .055, z + L * 1.06], .036, { n: 4, mat: METAL });
}
const recoil = (z, seconds, y = 0) => ({ t: [[0, 0, 0, 0], [seconds * .16, 0, y, -z], [seconds * .4, 0, 0, z * .18], [seconds, 0, 0, 0]] });

// Sharpened logs lashed to a rail, braced on both sides: low, and as wide as
// its cell, so a row of them reads as one wall from above.
export function barricade() {
  const k = new Kit(), wood = 0x7a4a28, light = 0xa9703d, cut = 0xe0b27a, rope = 0xd8c08e;
  k.joint("body", null, [0, 0, 0]).on("body");
  for (let i = 0; i < 6; i++) { const x = -.375 + i * .15, h = .5 + i % 2 * .08 + (i % 3) * .03, z = i % 2 ? .03 : -.03; k.tube(i % 2 ? wood : 0x8a5632, [[x, 0, z], [x, h, z]], .078, { n: 6, tip: light, jitter: .12 }); k.spike(cut, [x, h - .01, z], [x, h + .19, z], .078, { n: 6, jitter: .08 }); }
  for (const s of [-1, 1]) {
    k.tube(light, [[-.47, .3, s * .13], [.47, .33, s * .13]], .045, { n: 5, jitter: .1 });
    for (const x of [-.27, .27]) { plank(k, wood, [x, .42, s * .1], [x * 1.1, .03, s * .4], .045, { tip: light }); k.spike(cut, [x * 1.1, .1, s * .36], [x * 1.3, .3, s * .5], .05, { n: 5 }); }
    for (const x of [-.38, 0, .38]) k.ring(rope, [x, .31, s * .02], .115, .018, { n: 8, m: 4, rot: [0, 90, 0] });
    for (const [x, r] of [[-.02, .12], [.17, .1]]) k.ball(0xb39a68, [x, .07, s * .33], [r, .07, .09], { tip: 0xdcc796, jitter: .1 });
  }
  return k.tower("barricade", { Fire: { seconds: .4 } });
}
export function watch() {
  const k = base(0xb8402c), wood = 0x7a4a28, light = 0xa9703d, W = .235;
  for (const x of [-1, 1]) for (const z of [-1, 1]) plank(k, wood, [x * W * 1.18, .08, z * W * 1.18], [x * W, 1.42, z * W], .036, { tip: light });
  for (const a of [0, 90, 180, 270]) for (const [y0, y1, s] of [[.16, .52, 1], [.52, .84, -1]]) { const A = a / DEG, at = (x, y) => [Math.sin(A) * W * 1.1 + Math.cos(A) * x, y, Math.cos(A) * W * 1.1 - Math.sin(A) * x]; plank(k, light, at(-W * s, y0), at(W * s, y1), .02); }
  k.box(wood, [0, .88, 0], [.68, .06, .68], { chamfer: .015, tip: light }); for (const x of [-.24, -.08, .08, .24]) k.box(light, [x, .918, 0], [.14, .025, .66], { chamfer: .006, jitter: .16 });
  for (const s of [-1, 1]) { k.box(light, [s * .32, 1.05, 0], [.045, .06, .68], { chamfer: .01 }); k.box(light, [0, 1.05, -.32], [.68, .06, .045], { chamfer: .01 }); for (const z of [-.3, 0, .3]) k.box(wood, [s * .32, .98, z], [.05, .16, .05], { chamfer: .01 }); }
  k.box(0xb8402c, [-.345, .93, .05], [.03, .2, .26], { chamfer: .008, tip: 0xe0604a }); k.box(0xf2c14a, [-.363, .94, .05], [.015, .09, .09], { rot: [45, 0, 0], mat: METAL });
  k.ball(0xffd76a, [.27, 1.19, .27], [.045, .06, .045], { mat: GLOW, detail: 0 }); k.box(0x3a3f4a, [.27, 1.255, .27], [.08, .025, .08], { mat: METAL, chamfer: .008 });
  roof(k, 1.38, .37, .36, 0xb8402c, 0xe0604a, 0x7a2a20);
  k.tube(wood, [[0, 1.75, 0], [0, 2.02, 0]], .014, { n: 4 });
  moving(k, "watch_flag", [0, 1.97, 0], "body", true).plate(0xffc93f, [[0, -.075], [.13, -.055], [.3, -.09], [.23, 0], [.3, .07], [.13, .055], [0, .075]], .016, { at: [0, 1.93, 0], tip: 0xffe27a });
  moving(k, "watch_bow", [0, 1.12, 0]); bow(k, 1.12, .02, .62, .34, 0x8d5630, 0x5e6673);
  return k.tower("watch", { Fire: { seconds: .47, watch_bow: recoil(.13, .47) }, Idle: { seconds: 2.4, watch_flag: { r: [[0, 0, -8, 0], [.6, 0, 20, 4], [1.2, 0, -4, 0], [1.8, 0, 14, -4], [2.4, 0, -8, 0]] } } });
}

export function archer() {
  const k = base(0xa23a2c), stone = 0x9d9384, light = 0xd6cbb5;
  wall(k, stone, light, .09, .74, .31, .27); battlement(k, stone, light, .78, .36, 9);
  k.loft(0x9a5a30, [[.8, .3], [.815, .3]], { n: 12, tip: 0xc07c46 }); round(4, .15, (x, z, a) => k.box(0x7c4526, [x, .82, z], [.02, .012, .28], { rot: [0, a + 90, 0], chamfer: .003 }));
  k.box(0x5a3520, [0, .22, .295], [.17, .25, .05], { chamfer: .02, tip: 0x8a5632 }); k.box(light, [0, .37, .3], [.23, .055, .06], { chamfer: .015 }); k.ball(0xf2c14a, [.05, .22, .33], .014, { detail: 0, mat: METAL });
  for (const a of [70, -70, 180]) { const A = a / DEG, at = (r, y) => [Math.sin(A) * r, y, Math.cos(A) * r]; k.plate(0xb8402c, [[-.075, 0], [.075, 0], [.07, -.27], [0, -.34], [-.07, -.27]], .02, { at: at(.315, .68), rot: [-4, a, 0], tip: 0xe0604a }); k.box(0xf2c14a, at(.33, .54), [.06, .06, .02], { rot: [0, a, 45], mat: METAL }); }
  k.loft(0x6a7079, [[.81, .12], [.86, .1], [.9, .075]], { n: 8, mat: METAL });
  moving(k, "archer_rail", [0, .94, 0]).box(0x8d5630, [0, .93, .07], [.13, .09, .66], { chamfer: .02, tip: 0xb87a45 });
  for (const s of [-1, 1]) k.box(0xf2c14a, [s * .068, .94, .07], [.02, .05, .6], { mat: METAL, chamfer: .006 });
  k.box(0x5e6673, [0, .99, -.2], [.16, .06, .08], { mat: METAL }); k.tube(0x7c4526, [[-.13, .99, -.22], [.13, .99, -.22]], .02, { n: 5 });
  k.tube(0xe2c08d, [[0, .995, -.14], [0, .995, .42]], .02, { n: 5 }); k.spike(0xe8eef4, [0, .995, .38], [0, .995, .58], .055, { n: 4, mat: METAL }); k.both(s => k.plate(0xe0604a, [[0, 0], [.05, -.04], [.05, .06], [0, .1]], .01, { at: [0, .995, -.15], rot: [90, s > 0 ? 0 : 180, 0] }));
  moving(k, "archer_arms", [0, .97, .26]);
  k.both(s => { k.tube(0xb87a45, [[s * .05, .975, .28], [s * .22, .975, .28], [s * .4, .975, .14]], [.045, .038, .022], { n: 5, tip: 0xd89a60 }); k.ring(0xf2c14a, [s * .14, .975, .285], .044, .012, { mat: METAL, n: 7, m: 4, rot: [0, 90, 0] }); k.ball(0x5e6673, [s * .4, .975, .14], .03, { mat: METAL, detail: 0 }); k.tube(0xf3e7c8, [[s * .4, .98, .14], [0, .985, -.12]], .009, { n: 3 }); });
  k.box(0x5e6673, [0, .97, .28], [.2, .1, .08], { mat: METAL });
  return k.tower("archer", { Fire: { seconds: .4, archer_rail: recoil(.07, .4), archer_arms: { s: [[0, 1], [.05, 1.08, 1, .55], [.18, .96, 1, 1.12], [.4, 1]] } } });
}

export function mage() {
  const k = base(0x2f6fb0), stone = 0x5d6f94, light = 0xa7b9d8, roofBlue = 0x23539c, roofTip = 0x4f93e0, glow = 0x7fdcff;
  wall(k, stone, light, .09, .84, .3, .255, { rows: 5 }); battlement(k, stone, light, .9, .345, 8);
  k.loft(0x2b3f78, [[.915, .285], [.93, .285]], { n: 12, tip: 0x3d5aa6 }); k.ring(glow, [0, .938, 0], .2, .017, { mat: GLOW, n: 14, m: 4 }); round(6, .245, (x, z, a) => k.box(glow, [x, .937, z], [.022, .012, .06], { rot: [0, a, 0], mat: GLOW, chamfer: .003 }));
  k.loft(0xd9a93e, [[.93, .12], [.99, .085], [1.03, .13], [1.06, .15]], { n: 8, mat: METAL });
  round(4, .36, (x, z) => { k.loft(stone, [[.6, .035], [.72, .085], [1.02, .08]], { n: 7, at: [x, 0, z], tip: light }); k.loft(roofBlue, [[1.0, .125], [1.03, .12], [1.2, .055], [1.36, .006]], { n: 7, at: [x, 0, z], tip: roofTip }); k.ball(0xf2c14a, [x, 1.375, z], .025, { detail: 0, mat: METAL }); k.box(glow, [x * 1.21, .9, z * 1.21], [.05, .09, .05], { mat: GLOW, rot: [0, 45, 0] }); }, .5);
  for (const a of [-60, 60, 180]) { const A = a / DEG; k.box(light, [Math.sin(A) * .285, .5, Math.cos(A) * .285], [.12, .2, .04], { rot: [0, a, 0] }); k.box(glow, [Math.sin(A) * .3, .5, Math.cos(A) * .3], [.065, .14, .04], { rot: [0, a, 0], mat: GLOW }); }
  k.box(0x4a3524, [0, .22, .285], [.16, .24, .05], { tip: 0x7a5636 }); k.box(0xf2c14a, [0, .36, .29], [.2, .035, .055], { mat: METAL });
  moving(k, "mage_kick", [0, 1.3, 0], "body", true); moving(k, "mage_crystal", [0, 1.3, 0], "mage_kick", true).gem(glow, [0, 1.29, 0], .115, .42, { tip: 0xe6fbff });
  moving(k, "mage_shards", [0, 1.26, 0], "mage_kick", true); round(3, .21, (x, z, a, i) => k.gem(0x57b8ff, [x, 1.24 + i * .035, z], .034, .13, { tip: 0xe6fbff }));
  return k.tower("mage", {
    Fire: { seconds: .5, mage_kick: { t: [[0, 0, 0, 0], [.09, 0, .12, .05], [.5, 0, 0, 0]], s: [[0, 1], [.09, 1.4], [.5, 1]] } },
    Idle: { seconds: 4, mage_crystal: { t: [[0, 0, 0, 0], [1, 0, .035, 0], [2, 0, 0, 0], [3, 0, -.02, 0], [4, 0, 0, 0]], r: [[0, 0, 0, 0], [2, 0, 60, 0], [4, 0, 120, 0]] }, mage_shards: { r: [[0, 0, 0, 0], [1.33, 0, -120, 0], [2.67, 0, -240, 0], [4, 0, -360, 0]] } }
  });
}

export function sniper() {
  const k = base(0x3c8a45), wood = 0x6d4a2c, light = 0x9d7245, W = .19;
  for (const x of [-1, 1]) for (const z of [-1, 1]) plank(k, wood, [x * W * 1.4, .08, z * W * 1.4], [x * W, 1.72, z * W], .036, { tip: light });
  for (const a of [0, 90, 180, 270]) for (let i = 0; i < 3; i++) { const A = a / DEG, y0 = .14 + i * .36, r = W * (1.32 - i * .1), s = i % 2 ? 1 : -1, at = (x, y) => [Math.sin(A) * r + Math.cos(A) * x, y, Math.cos(A) * r - Math.sin(A) * x]; plank(k, light, at(-r * s, y0), at(r * s, y0 + .34), .019); }
  k.box(wood, [0, 1.24, 0], [.62, .06, .62], { tip: light, chamfer: .015 }); for (const x of [-.2, 0, .2]) k.box(light, [x, 1.277, 0], [.18, .02, .6], { chamfer: .006, jitter: .16 });
  for (const s of [-1, 1]) { k.box(light, [s * .29, 1.4, 0], [.04, .055, .6], { chamfer: .01 }); k.box(light, [0, 1.4, -.29], [.6, .055, .04], { chamfer: .01 }); }
  k.plate(0x3c8a45, [[-.1, 0], [.1, 0], [.1, -.34], [0, -.26], [-.1, -.34]], .02, { at: [-.13, 1.22, .325], tip: 0x74c96a }); k.ring(0xf2f0d8, [-.13, 1.07, .34], .05, .014, { n: 8, m: 4, rot: [0, 0, 0] }); k.ball(0xd4382c, [-.13, 1.07, .342], .022, { detail: 0 });
  for (let i = 0; i < 6; i++) k.box(light, [.0, .22 + i * .165, W * 1.36 - i * .008], [.15, .025, .025], { chamfer: .006 });
  roof(k, 1.72, .33, .34, 0x2f7a3d, 0x5fb557, 0x1f5530);
  moving(k, "sniper_bow", [0, 1.47, 0]); bow(k, 1.47, .02, .84, .27, 0x3b4a40, 0x9aa7b5, { tip: 0x5c7060 });
  k.tube(0x2b2f38, [[0, 1.56, -.02], [0, 1.56, .3]], .036, { n: 7, mat: METAL }); k.ring(0xf2c14a, [0, 1.56, .3], .04, .012, { n: 8, m: 4, mat: METAL, rot: [0, 0, 0] }); k.ball(0xff5a4a, [0, 1.56, .312], [.026, .026, .012], { detail: 0, mat: GLOW });
  return k.tower("sniper", { Fire: { seconds: .47, sniper_bow: recoil(.17, .47, .01) } });
}

export function cannon() {
  const k = base(0x4c5c76, { floor: 0x7a7164 }), wood = 0x8a3f24, light = 0xc0643a, iron = 0x3c4350, shine = 0x7c8799, gold = 0xe8b03e;
  for (const s of [-1, 1]) { k.plate(wood, [[-.3, .1], [.2, .1], [.24, .2], [.16, .4], [.02, .42], [-.1, .28], [-.3, .24]], .07, { rot: [0, 90, 0], at: [s * .15, 0, 0].map((v, i) => i === 2 ? .03 : v), scale: [-1, 1, 1], tip: light });
    for (const z of [.17, -.2]) { const r = z > 0 ? .125 : .095; k.loft(0x5a3520, [[-.03, r], [.03, r]], { n: 10, rot: [0, 0, 90], at: [s * .225, r + .08, z], tip: 0x8a5632 }); k.ring(iron, [s * .225, r + .08, z], r, .022, { mat: METAL, n: 10, m: 4, rot: [0, 90, 0] }); k.ball(gold, [s * .262, r + .08, z], .035, { mat: METAL, detail: 0 }); } }
  k.tube(iron, [[-.24, .34, .06], [.24, .34, .06]], .035, { n: 6, mat: METAL });
  for (const [x, y, z] of [[-.31, .13, -.13], [-.33, .13, .01], [-.29, .215, -.06], [.33, .13, .06]]) k.ball(0x2e3440, [x, y, z], .062, { mat: METAL, tip: shine });
  k.loft(0x7a4a28, [[0, .065], [.08, .085], [.16, .065]], { n: 8, at: [.32, .09, -.14], tip: 0xa9703d }); k.ring(iron, [.32, .17, -.14], .083, .012, { mat: METAL, n: 8, m: 4 });
  moving(k, "cannon_barrel", [0, .38, .02]);
  const at = z => [0, .42 + z * .22, z];
  k.tube(iron, [at(-.3), at(-.24), at(-.1), at(.16), at(.44), at(.5)], [.09, .15, .16, .13, .105, .125], { n: 10, mat: METAL, tip: shine });
  k.ball(gold, at(-.34), .05, { mat: METAL }); for (const [z, r] of [[-.16, .16], [.08, .142], [.3, .122]]) k.tube(gold, [at(z - .022), at(z + .022)], r + .012, { n: 10, mat: METAL });
  k.tube(gold, [at(.47), at(.53)], [.14, .135], { n: 10, mat: METAL }); k.tube(0x0c0d12, [at(.53), at(.536)], .09, { n: 10, jitter: 0 });
  k.tube(0xe6d8b8, [[0, .52, -.18], [0, .61, -.2], [.03, .65, -.23]], .014, { n: 4 }); k.ball(0xffb03a, [.035, .665, -.235], .028, { detail: 0, mat: GLOW });
  return k.tower("cannon", { Fire: { seconds: .4, cannon_barrel: { t: [[0, 0, 0, 0], [.05, 0, .015, -.15], [.16, 0, 0, -.1], [.4, 0, 0, 0]], s: [[0, 1], [.05, 1.12, 1.12, .9], [.2, 1], [.4, 1]] } } });
}

export function siege() {
  const k = base(0x8a6a3c, { floor: 0x857055 }), wood = 0x7a4a28, light = 0xb07842, iron = 0x59636f, gold = 0xe8b03e;
  for (const s of [-1, 1]) {
    k.box(wood, [s * .2, .19, 0], [.085, .1, .78], { tip: light, chamfer: .02 }); plank(k, light, [s * .2, .2, -.24], [s * .19, .64, .08], .036); plank(k, wood, [s * .2, .2, .3], [s * .19, .64, .08], .036, { tip: light });
    for (const z of [-.26, .26]) { k.loft(0x5a3520, [[-.032, .13], [.032, .13]], { n: 10, rot: [0, 0, 90], at: [s * .285, .2, z], tip: light }); k.ring(iron, [s * .285, .2, z], .13, .024, { mat: METAL, n: 10, m: 4, rot: [0, 90, 0] }); k.ball(gold, [s * .325, .2, z], .036, { mat: METAL, detail: 0 }); }
    k.box(iron, [s * .19, .645, .08], [.1, .085, .13], { mat: METAL }); k.spike(gold, [s * .2, .69, .08], [s * .2, .78, .08], .03, { n: 4, mat: METAL });
  }
  for (const z of [-.33, .33]) k.box(wood, [0, .2, z], [.42, .08, .08], { tip: light, chamfer: .015 });
  k.tube(light, [[-.24, .63, .1], [.24, .63, .1]], .05, { n: 6 }); k.tube(0xe6d8b8, [[-.12, .63, .1], [.12, .63, .1]], .062, { n: 7, jitter: .2 }); k.tube(0xd4b483, [[-.21, .3, 0], [.21, .3, 0]], .062, { n: 7, jitter: .2 });
  k.box(0xb8402c, [0, .52, .165], [.2, .16, .02], { tip: 0xe0604a, chamfer: .005 }); k.box(gold, [0, .52, .178], [.07, .07, .015], { rot: [0, 0, 45], mat: METAL });
  for (const [x, z] of [[-.33, .02], [.36, 0]]) k.ball(0x8d8a82, [x, .13, z], .075, { rough: .25, tip: 0xbdb8ab });
  moving(k, "siege_arm", [0, .3, 0]);
  k.tube(light, [[0, .3, 0], [0, .4, -.2], [0, .47, -.4]], [.05, .045, .04], { n: 5, tip: 0xd09a5c }); for (const t of [.25, .6]) k.tube(iron, [mix([0, .3, 0], [0, .47, -.4], t), mix([0, .3, 0], [0, .47, -.4], t + .1)], .056, { n: 6, mat: METAL });
  k.loft(iron, [[-.03, .07], [.02, .135], [.06, .15]], { n: 8, at: [0, .47, -.42], rot: [-12, 0, 0], mat: METAL }); k.ball(0x7d7a74, [0, .555, -.42], .115, { rough: .2, tip: 0xb8b3a6 }); k.ball(0xff8a2a, [.05, .62, -.38], [.04, .03, .04], { mat: GLOW, detail: 0 }); k.ball(0xff8a2a, [-.06, .6, -.45], [.03, .03, .03], { mat: GLOW, detail: 0 });
  return k.tower("siege", { Fire: { seconds: .67, siege_arm: { r: [[0, 0, 0, 0], [.05, -8, 0, 0], [.14, 96, 0, 0], [.24, 84, 0, 0], [.67, 0, 0, 0]] } } });
}

export function drum() {
  const k = base(0xc79a34, { mat: METAL }), red = 0x9c2a26, gold = 0xe8b03e, hide = 0xf0dfb8;
  for (const [x, z] of [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]]) plank(k, 0x5a3520, [x * 1.25, .08, z * 1.25], [x * .9, .34, z * .9], .045, { tip: 0x8a5632 });
  k.loft(red, [[.24, .27], [.36, .335], [.5, .355], [.64, .34], [.74, .3]], { n: 12, tip: 0xc8463a, jitter: .06 });
  for (const y of [.27, .725]) k.loft(gold, [[y - .03, y > .5 ? .328 : .3], [y + .03, y > .5 ? .325 : .315]], { n: 12, mat: METAL });
  round(12, .345, (x, z, a, i) => { const b = (i + .5) / 12 * TAU, up = i % 2; k.tube(hide, [[x, up ? .7 : .3, z].map((v, j) => j === 1 ? v : v * (up ? .96 : .92)), [Math.sin(b) * .37, .5, Math.cos(b) * .37], [Math.sin(b + TAU / 24) * .345 * (up ? .92 : .96), up ? .3 : .7, Math.cos(b + TAU / 24) * .345 * (up ? .92 : .96)]], .011, { n: 3 }); });
  k.loft(hide, [[.735, .3], [.765, .295], [.77, .28]], { n: 14, tip: 0xfff3d2, jitter: .02 });
  // A sun painted on the skin: this is what a player sees of it.
  k.loft(red, [[.768, .11], [.776, .108]], { n: 10, jitter: 0 }); round(8, .185, (x, z, a) => k.plate(red, [[-.042, -.045], [.042, -.045], [0, .055]], .008, { at: [x, .776, z], rot: [90, a, 0], jitter: 0 })); k.loft(gold, [[.77, .06], [.782, .058]], { n: 8, mat: METAL });
  k.both(s => { k.tube(0x5a3520, [[s * .32, .1, -.24], [s * .33, 1.12, -.25]], .02, { n: 5 }); k.ball(gold, [s * .33, 1.14, -.25], .034, { mat: METAL, detail: 0 }); });
  moving(k, "drum_flags", [0, 1.0, -.25], "body", true); k.both(s => k.plate(s > 0 ? 0xe0604a : 0xffc93f, [[0, .09], [.24, .07], [.17, 0], [.24, -.08], [0, -.09]], .014, { at: [s * .335, 1.01, -.25], rot: [0, s > 0 ? 10 : 170, 0] }));
  k.on("body").ball(0xf5e6c2, [0, .5, .37], [.075, .085, .05]); k.both(s => { k.ball(0x231512, [s * .028, .515, .41], .018, { detail: 0 }); k.spike(0xe0cda6, [s * .05, .55, .36], [s * .15, .63, .38], .025, { n: 4 }); });
  k.both((s, side) => { moving(k, "drum_stick" + side, [s * .34, .92, .05]); k.tube(0xb07842, [[s * .36, .94, .06], [s * .09, .83, .0]], [.02, .018], { n: 5 }); k.ball(0xf7ecd0, [s * .08, .828, -.002], .052, { rough: .08 }); });
  return k.tower("drum", { Fire: { seconds: .47, drum_stickL: { r: [[0, 0, 0, 0], [.05, 0, 0, -28], [.12, 0, 0, 12], [.2, 0, 0, 0], [.47, 0, 0, 0]] }, drum_stickR: { r: [[0, 0, 0, 0], [.12, 0, 0, 0], [.18, 0, 0, 28], [.25, 0, 0, -12], [.33, 0, 0, 0], [.47, 0, 0, 0]] } },
    Idle: { seconds: 2, drum_flags: { r: [[0, 0, 0, -1.5], [1, 0, 0, 1.5], [2, 0, 0, -1.5]] } } });
}

export function totem() {
  const k = base(0xc2478f), wood = 0x8a4a34, pink = 0xe065a8, pale = 0xffb8de, gold = 0xeeb23c, dark = 0x4a2430;
  const face = (y, w, h, color, tip, turn, angry) => {
    k.box(color, [0, y, 0], [w, h, w * .92], { chamfer: .045, tip, rot: [0, turn, 0], jitter: .07 });
    const z = w * .46, q = (x, yy, zz) => { const a = turn / DEG; return [x * Math.cos(a) + zz * Math.sin(a), y + yy, -x * Math.sin(a) + zz * Math.cos(a)]; };
    for (const s of [-1, 1]) { k.box(0xffe07a, q(s * w * .22, h * .1, z), [w * .24, h * .2, .04], { rot: [0, turn, s * angry], mat: GLOW, chamfer: .008 }); k.box(dark, q(s * w * .22, h * .3, z + .012), [w * .36, h * .13, .06], { rot: [0, turn, s * angry], chamfer: .012 }); }
    k.box(gold, q(0, -.01, z + .02), [w * .16, h * .32, .09], { rot: [0, turn, 0], chamfer: .02, mat: METAL }); k.box(dark, q(0, -h * .3, z), [w * .6, h * .16, .03], { rot: [0, turn, 0], chamfer: .008 }); for (const x of [-.2, 0, .2]) k.box(0xfff3dc, q(x * w, -h * .27, z + .012), [w * .1, h * .1, .025], { rot: [0, turn, 0], chamfer: .006 });
  };
  face(.27, .44, .32, wood, 0xb86e4a, -4, 12); face(.56, .38, .27, 0xa83c7c, pink, 5, -10); face(.83, .35, .26, wood, 0xc07c55, -2, 16);
  for (const y of [.43, .695]) k.loft(gold, [[y - .018, .235], [y + .018, .235]], { n: 8, mat: METAL });
  // Painted wings, spread flat enough to be read from above.
  k.both(s => { for (let i = 0; i < 4; i++) k.plate([pink, pale, 0xc2478f, gold][i], [[0, -.045], [.2, -.06], [.36 - i * .05, -.01], [.2, .05], [0, .05]], .022, { puff: .012, at: [s * .15, .9 - i * .055, -.02 + i * .03], rot: [-58, s > 0 ? 6 - i * 16 : 174 + i * 16, 12 - i * 12] }); });
  k.loft(gold, [[.95, .2], [.99, .21], [1.03, .15]], { n: 8, mat: METAL }); round(6, .17, (x, z) => k.spike(gold, [x, 1.0, z], [x * 1.5, 1.14, z * 1.5], .04, { n: 4, mat: METAL }));
  moving(k, "totem_kick", [0, 1.22, 0], "body", true); moving(k, "totem_crystal", [0, 1.22, 0], "totem_kick", true).gem(0xff7cc8, [0, 1.2, 0], .1, .34, { tip: 0xffe2f3 }); round(3, .17, (x, z) => k.ball(0xffb8de, [x, 1.16, z], .026, { detail: 0, mat: GLOW }));
  return k.tower("totem", { Fire: { seconds: .47, totem_kick: { s: [[0, 1], [.08, 1.45], [.47, 1]] } }, Idle: { seconds: 3, totem_crystal: { r: [[0, 0, 0, 0], [1.5, 0, 60, 0], [3, 0, 120, 0]], t: [[0, 0, 0, 0], [.75, 0, .025, 0], [1.5, 0, 0, 0], [2.25, 0, -.02, 0], [3, 0, 0, 0]] } } });
}
