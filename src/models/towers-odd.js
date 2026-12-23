// Mine, poison, chain, flame, curse, quake, executioner and prism.
import { METAL, GLOSS, GLOW } from "./kit.js";
import { base, round, moving, battlement, wall } from "./towers-stone.js";

const spin = (seconds, by, to = 0) => ({ r: [[0, 0, 0, 0], [seconds / 3, 0, by / 3, 0], [seconds * 2 / 3, 0, by * 2 / 3, 0], [seconds, 0, by, 0]] });
const float = (seconds, h) => [[0, 0, 0, 0], [seconds / 4, 0, h, 0], [seconds / 2, 0, 0, 0], [seconds * 3 / 4, 0, -h, 0], [seconds, 0, 0, 0]];

export function mine() {
  const k = base(0xd8a62e, { mat: METAL }), rock = 0x6f6a66, light = 0xaaa39a, gold = 0xffc23a, wood = 0x8a5632;
  for (const [x, y, z, r] of [[-.05, .3, -.1, .3], [.17, .26, -.02, .2], [-.2, .24, 0, .19], [.02, .52, -.12, .2]]) k.ball(rock, [x, y, z], [r, r * .92, r], { rough: .22, tip: light, jitter: .1 });
  for (const [x, y, z, r] of [[-.17, .48, .06, .06], [.2, .43, .08, .055], [.1, .66, -.06, .07], [-.1, .66, -.18, .06], [-.3, .3, .1, .05], [.3, .22, -.14, .055], [.0, .72, -.17, .05]]) k.ball(gold, [x, y, z], r, { mat: METAL, detail: 0, rough: .2, tip: 0xffe38a });
  k.box(0x17110f, [0, .24, .22], [.2, .26, .05], { jitter: 0 }); k.both(s => k.box(wood, [s * .13, .24, .24], [.06, .3, .08], { tip: 0xb87a45, chamfer: .012 })); k.box(wood, [0, .4, .25], [.38, .07, .1], { tip: 0xb87a45, chamfer: .015 }); k.ball(0xffd76a, [.13, .34, .31], .03, { detail: 0, mat: GLOW });
  k.both(s => k.box(0x59636f, [s * .055, .108, .33], [.018, .018, .22], { mat: METAL, chamfer: .004 }));
  k.loft(0x4a5260, [[.13, .06, .05], [.22, .09, .075]], { n: 6, at: [0, 0, .37], mat: METAL }); for (const [x, z] of [[-.03, .36], [.04, .38], [0, .4]]) k.ball(gold, [x, .235, z], .036, { mat: METAL, detail: 0, tip: 0xffe38a });
  moving(k, "mine_crane", [.24, .3, -.1]); k.tube(wood, [[.24, .3, -.1], [.24, .92, -.1]], .034, { n: 5, tip: 0xb87a45 }); k.tube(wood, [[.26, .9, -.12], [.02, .93, .16]], .028, { n: 5, tip: 0xb87a45 }); k.tube(0xe6d8b8, [[.04, .92, .14], [.04, .7, .14]], .008, { n: 3 }); k.loft(0x59636f, [[.62, .05], [.7, .065]], { n: 6, at: [.04, 0, .14], mat: METAL }); k.ball(gold, [.04, .715, .14], [.05, .03, .05], { mat: METAL, detail: 0 });
  return k.tower("mine", { Fire: { seconds: .67, mine_crane: { r: [[0, 0, 0, 0], [.2, 0, -28, 0], [.45, 0, 10, 0], [.67, 0, 0, 0]] } } });
}

export function poison() {
  const k = base(0x4c9a2a), iron = 0x3a4048, shine = 0x6d7783, goo = 0x7fe03a, light = 0xd8ff7a, wood = 0x7a4a28;
  round(3, .19, (x, z) => k.tube(iron, [[x, .3, z], [x * 1.35, .09, z * 1.35]], [.04, .03], { n: 5, mat: METAL })); round(5, .13, (x, z, a) => k.tube(0x5a3520, [[x, .115, z], [-x * .3, .2, -z * .3]], .028, { n: 5 })); k.ball(0xff8a2a, [0, .17, 0], [.13, .07, .13], { mat: GLOW, detail: 0 });
  k.loft(iron, [[.22, .14], [.3, .27], [.44, .335], [.58, .31], [.63, .285]], { n: 12, mat: METAL, tip: shine }); k.ring(shine, [0, .645, 0], .3, .038, { mat: METAL, n: 14, m: 5 });
  k.loft(0x3f8a1c, [[.6, .27], [.65, .275]], { n: 12, mat: GLOSS, tip: goo }); k.loft(goo, [[.645, .2], [.66, .19]], { n: 10, mat: GLOW, tip: light });
  // It has boiled over.
  for (const [a, l] of [[.5, .24], [2.2, .17], [3.9, .28], [5.3, .14]]) { const s = Math.sin(a), c = Math.cos(a); k.tube(goo, [[s * .25, .665, c * .25], [s * .345, .65, c * .345], [s * .36, .65 - l * .6, c * .36], [s * .345, .65 - l, c * .345]], [.05, .05, .038, .03], { n: 5, mat: GLOSS, tip: light }); }
  k.both(s => { k.ring(0xe8b03e, [s * .35, .5, 0], .06, .016, { mat: METAL, n: 8, m: 4, rot: [0, 90, 0] }); });
  for (const [x, z, r] of [[-.3, .24, .1], [.33, -.2, .085]]) { k.loft(wood, [[.08, r * .85], [.17, r], [.27, r * .85]], { n: 8, at: [x, 0, z], tip: 0xa9703d }); k.loft(goo, [[.268, r * .7], [.28, r * .65]], { n: 8, at: [x, 0, z], mat: GLOW }); k.ring(iron, [x, .17, z], r, .012, { mat: METAL, n: 8, m: 4 }); }
  k.ball(0xf5e6c2, [.24, .15, .3], [.065, .06, .065]); k.both(s => k.ball(0x231512, [.25 + s * .024, .155, .358], .015, { detail: 0 }));
  k.tube(wood, [[.1, .62, -.05], [.27, .98, -.17]], .024, { n: 5, tip: 0xa9703d });
  moving(k, "poison_puff", [0, .68, 0], "body", true); moving(k, "poison_bubbles", [0, .68, 0], "poison_puff", true); for (const [x, y, z, r] of [[-.09, .7, .06, .085], [.07, .695, .1, .06], [0, .73, -.08, .07], [-.15, .69, -.06, .045], [.14, .68, -.02, .04]]) k.ball(0xa8f04e, [x, y, z], r, { mat: GLOSS, tip: 0xeaffb0 });
  return k.tower("poison", { Fire: { seconds: .47, poison_puff: { t: [[0, 0, 0, 0], [.1, 0, .14, .05], [.47, 0, 0, 0]], s: [[0, 1], [.1, 1.5], [.47, 1]] } }, Idle: { seconds: 1.8, poison_bubbles: { t: float(1.8, .02), s: [[0, 1], [.45, 1.08, .8, 1.08], [.9, .94, 1.15, .94], [1.35, 1.06, .9, 1.06], [1.8, 1]] } } });
}

export function chain() {
  const k = base(0x2f7f9c), copper = 0xc8743a, light = 0xf0a868, dark = 0x353b4a, glow = 0x86e4ff;
  k.loft(dark, [[.09, .22], [.2, .2], [.26, .13]], { n: 8, mat: METAL, tip: 0x5d6880 }); k.tube(dark, [[0, .2, 0], [0, .96, 0]], [.075, .05], { n: 8, mat: METAL, tip: 0x5d6880 });
  for (let i = 0; i < 6; i++) k.ring(i % 2 ? light : copper, [0, .3 + i * .105, 0], .215 - i * .021, .036, { mat: METAL, n: 14, m: 5 });
  k.loft(0xf2f0e6, [[.9, .07], [.93, .1], [.96, .06]], { n: 8 });
  round(3, .29, (x, z) => { k.loft(dark, [[.08, .06], [.2, .045]], { n: 6, at: [x, 0, z], mat: METAL }); for (const y of [.24, .3, .36]) k.loft(0xf2f0e6, [[y - .022, .04], [y, .062], [y + .022, .04]], { n: 7, at: [x, 0, z] }); k.gem(glow, [x, .47, z], .05, .15, { tip: 0xf0fdff }); k.tube(copper, [[x, .4, z], [x * .8, .6, z * .8], [x * .4, .62, z * .4]], .013, { n: 4, mat: METAL }); }, .5);
  moving(k, "chain_kick", [0, 1.06, 0], "body", true); k.ball(0xb8f0ff, [0, 1.07, 0], .135, { mat: GLOW, detail: 1, tip: 0xffffff });
  moving(k, "chain_arcs", [0, 1.07, 0], "chain_kick", true); round(3, 1, (x, z) => k.tube(glow, [[x * .13, 1.07, z * .13], [x * .21 + z * .04, 1.14, z * .21 - x * .04], [x * .24 - z * .03, 1.05, z * .24 + x * .03], [x * .36, 1.12, z * .36]], [.022, .02, .018, 0], { n: 4, mat: GLOW }));
  return k.tower("chain", { Fire: { seconds: .47, chain_kick: { s: [[0, 1], [.07, 1.55], [.16, 1.1], [.22, 1.35], [.47, 1]] } }, Idle: { seconds: 1.2, chain_arcs: { r: [[0, 0, 0, 0], [.29, 0, 0, 0], [.3, 14, 47, 0], [.59, 14, 47, 0], [.6, -10, 80, 8], [.89, -10, 80, 8], [.9, 8, 20, -10], [1.19, 8, 20, -10], [1.2, 0, 0, 0]], s: [[0, 1], [.15, .8], [.3, 1.1], [.45, .85], [.6, 1], [.75, .75], [.9, 1.12], [1.05, .85], [1.2, 1]] } } });
}

export function flame() {
  const k = base(0xb4401e), brick = 0x7a3a2c, light = 0xb5624a, iron = 0x363c47, shine = 0x68727f, fire = 0xff6a18, hot = 0xffc23a;
  k.loft(brick, [[.09, .42], [.3, .4], [.52, .385]], { n: 4, turn: 0, rot: [0, 45, 0], tip: light, jitter: .08 });
  for (let i = 0; i < 14; i++) { const side = i % 4, x = (k.random() - .5) * .42, y = .16 + k.random() * .3, z = .288; const [X, Z] = [[x, z], [z, x], [x, -z], [-z, x]][side]; if (side === 0 && Math.abs(x) < .16) continue; k.box(i % 3 ? light : 0x5d2a22, [X, y, Z], [.12, .05, .03], { rot: [0, side * 90, 0], chamfer: .01 }); }
  k.box(iron, [0, .28, .285], [.33, .28, .05], { mat: METAL, tip: shine, chamfer: .02 }); k.box(fire, [0, .275, .305], [.24, .19, .03], { mat: GLOW, tip: hot }); for (const x of [-.08, 0, .08]) k.box(iron, [x, .275, .33], [.022, .21, .02], { mat: METAL, chamfer: .005 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(iron, [x * .29, .32, z * .29], [.075, .46, .075], { mat: METAL, tip: shine });
  k.box(iron, [0, .565, 0], [.72, .08, .72], { mat: METAL, tip: shine, chamfer: .02 }); k.box(fire, [0, .612, .04], [.5, .03, .46], { mat: GLOW, tip: hot, chamfer: .005 }); for (const x of [-.2, -.1, 0, .1, .2]) k.box(iron, [x, .635, .04], [.034, .03, .5], { mat: METAL, chamfer: .008, tip: shine });
  for (const [x, z] of [[-.13, .16], [.05, .08], [.15, .2]]) k.ball(0x3a2018, [x, .625, z], .045, { rough: .3, detail: 0 });
  k.loft(brick, [[.58, .13], [.78, .11], [.9, .1]], { n: 8, at: [0, 0, -.2], tip: light, jitter: .1 }); k.loft(iron, [[.88, .135], [.95, .145]], { n: 8, at: [0, 0, -.2], mat: METAL, tip: shine }); k.loft(0x140c0a, [[.94, .1], [.955, .1]], { n: 8, at: [0, 0, -.2], jitter: 0 });
  k.both(s => { k.spike(0xe6d8b8, [s * .34, .58, .3], [s * .46, .74, .36], .045, { n: 5, bend: [s * .03, -.02, .01] }); });
  moving(k, "flame_flame", [0, .94, -.2], "body", true); moving(k, "flame_lick", [0, .94, -.2], "flame_flame", true);
  k.loft(fire, [[.92, .06], [1.0, .125], [1.12, .1], [1.26, .045, .045, .02, 0], [1.38, .004, .004, -.02, 0]], { n: 7, at: [0, 0, -.2], mat: GLOW, tip: hot }); k.loft(0xffe89a, [[.95, .04], [1.02, .075], [1.12, .05], [1.22, .004]], { n: 6, at: [0, .02, -.13], mat: GLOW }); k.both(s => k.loft(fire, [[.94, .03], [1.0, .06], [1.14, .004, .004, s * .04, 0]], { n: 5, at: [s * .1, 0, -.18], mat: GLOW, tip: hot }));
  moving(k, "flame_grill", [0, .63, .04], "body", true); for (const [x, z, h] of [[-.17, .1, .13], [.0, .2, .16], [.16, .06, .14], [-.05, -.02, .1], [.09, .22, .1]]) k.loft(fire, [[.63, .045], [.66, .05], [.63 + h, .004]], { n: 5, at: [x, 0, z], mat: GLOW, tip: hot });
  return k.tower("flame", { Fire: { seconds: .5, flame_flame: { s: [[0, 1], [.1, 1.5, 1.7, 1.5], [.5, 1]] } }, Idle: { seconds: .9, flame_lick: { s: [[0, 1], [.15, .9, 1.16, .9], [.3, 1.08, .92, 1.08], [.5, .94, 1.1, .94], [.7, 1.06, .95, 1.06], [.9, 1]], r: [[0, 0, 0, 0], [.3, 4, 30, 5], [.6, -4, -20, -5], [.9, 0, 0, 0]] }, flame_grill: { s: [[0, 1], [.2, 1, 1.35, 1], [.4, 1, .75, 1], [.65, 1, 1.25, 1], [.9, 1]] } } });
}

export function curse() {
  const k = base(0x6a2f9c, { floor: 0x3b3148 }), stone = 0x3a2f4e, light = 0x6f5c92, glow = 0xb86bff, bone_ = 0xeadfc0;
  k.loft(stone, [[.09, .25], [.2, .23], [.22, .19]], { n: 8, tip: light }); k.ring(glow, [0, .108, 0], .27, .014, { mat: GLOW, n: 16, m: 4 }); round(6, .27, (x, z, a) => k.box(glow, [x, .11, z], [.025, .015, .075], { rot: [0, a + 30, 0], mat: GLOW, chamfer: .004 }));
  // Four horns of stone close over the orb like a claw.
  round(4, 1, (x, z, a) => { k.tube(stone, [[x * .26, .1, z * .26], [x * .37, .42, z * .37], [x * .35, .74, z * .35], [x * .2, 1.0, z * .2]], [.075, .072, .055, .006], { n: 6, tip: 0x9a83c4 }); k.box(glow, [x * .41, .42, z * .41], [.03, .13, .04], { rot: [0, a, 0], mat: GLOW, chamfer: .008 }); k.ring(0xe8b03e, [x * .36, .6, z * .36], .072, .015, { mat: METAL, n: 7, m: 4 }); }, .5);
  k.loft(stone, [[.2, .12], [.42, .085], [.5, .14], [.54, .15]], { n: 8, tip: light }); k.loft(glow, [[.535, .1], [.55, .09]], { n: 8, mat: GLOW });
  k.ball(bone_, [0, .3, .2], [.095, .1, .09], { tip: 0xfff6dc }); k.box(bone_, [0, .22, .235], [.09, .06, .07]); k.both(s => { k.ball(glow, [s * .036, .31, .28], .024, { detail: 0, mat: GLOW }); k.spike(0x6d5a48, [s * .07, .36, .19], [s * .2, .47, .24], .032, { n: 5, bend: [s * .03, -.03, 0] }); });
  round(3, .34, (x, z) => { k.tube(bone_, [[x, .08, z], [x, .15, z]], .028, { n: 6 }); k.spike(0xe6a0ff, [x, .15, z], [x, .22, z], .02, { n: 4, mat: GLOW }); }, .16);
  moving(k, "curse_kick", [0, .84, 0], "body", true); moving(k, "curse_orb", [0, .84, 0], "curse_kick", true).ball(0xa855ff, [0, .84, 0], .145, { mat: GLOW, tip: 0xecc8ff }); k.ring(0xe8b03e, [0, .84, 0], .2, .016, { mat: METAL, n: 14, m: 4, rot: [70, 0, 20] }); round(4, .24, (x, z, a, i) => k.gem(0xd79bff, [x, .84 + (i % 2 ? .05 : -.05), z], .03, .1));
  return k.tower("curse", { Fire: { seconds: .5, curse_kick: { s: [[0, 1], [.06, .75], [.14, 1.45], [.5, 1]] } }, Idle: { seconds: 4, curse_orb: { ...spin(4, 360), t: float(4, .03) } } });
}

export function quake() {
  const k = base(0xc98a2a, { floor: 0x75695a }), wood = 0x7a4a28, light = 0xb07842, iron = 0x515b69, shine = 0x98a4b3, gold = 0xe8b03e;
  k.loft(iron, [[.09, .2], [.17, .19], [.2, .15]], { n: 8, mat: METAL, tip: shine }); round(5, .28, (x, z, a) => k.tube(0xff8a2a, [[x * .75, .106, z * .75], [x * .95 + z * .15, .106, z * .95 - x * .15], [x * 1.2, .098, z * 1.2]], [.02, .016, .008], { n: 4, mat: GLOW }), .2);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { k.box(wood, [x * .29, .58, z * .24], [.085, 1.0, .085], { tip: light, chamfer: .018 }); k.box(iron, [x * .29, .14, z * .24], [.12, .1, .12], { mat: METAL }); k.box(gold, [x * .29, 1.1, z * .24], [.11, .07, .11], { mat: METAL, chamfer: .02 }); }
  for (const s of [-1, 1]) { k.box(light, [s * .29, 1.02, 0], [.07, .08, .5], { chamfer: .015 }); k.box(wood, [s * .29, .4, 0], [.05, .05, .44], { chamfer: .01, rot: [s * 30, 0, 0] }); k.box(light, [0, 1.02, s * .24], [.6, .08, .07], { chamfer: .015 }); }
  k.tube(iron, [[-.33, 1.09, 0], [.33, 1.09, 0]], .035, { n: 6, mat: METAL }); k.both(s => { k.loft(gold, [[-.02, .085], [.02, .085]], { n: 9, at: [s * .12, 1.09, 0], rot: [0, 0, 90], mat: METAL }); });
  moving(k, "quake_hammer", [0, .72, 0]); k.box(iron, [0, .74, 0], [.4, .26, .32], { mat: METAL, tip: shine, chamfer: .045 }); k.box(gold, [0, .63, 0], [.43, .06, .35], { mat: METAL, chamfer: .02 }); k.box(gold, [0, .85, 0], [.42, .045, .34], { mat: METAL, chamfer: .015 }); k.box(0x2e3440, [0, .58, 0], [.34, .07, .27], { mat: METAL });
  k.plate(0xff8a2a, [[-.09, -.05], [0, .02], [.09, -.05], [.09, .0], [0, .075], [-.09, .0]], .02, { at: [0, .73, .165], mat: GLOW }); k.box(0xff8a2a, [0, .877, 0], [.16, .012, .16], { rot: [0, 45, 0], mat: GLOW, chamfer: .003 }); k.both(s => k.tube(0xd4b483, [[s * .12, .86, 0], [s * .12, 1.06, 0]], .016, { n: 4 }));
  return k.tower("quake", { Fire: { seconds: .67, quake_hammer: { t: [[0, 0, 0, 0], [.05, 0, .06, 0], [.13, 0, -.34, 0], [.22, 0, -.33, 0], [.67, 0, 0, 0]], s: [[0, 1], [.12, 1], [.14, 1.08, .86, 1.08], [.24, 1], [.67, 1]] } } });
}

export function executioner() {
  const k = base(0xa0202c, { floor: 0x5a4a48 }), wood = 0x5a3022, light = 0x8f5636, iron = 0x4a505c, shine = 0xd7e0ea, red = 0xb3202e, gold = 0xe8b03e;
  k.box(wood, [0, .15, .02], [.56, .1, .5], { tip: light, chamfer: .02 }); for (const z of [-.14, .02, .18]) k.box(light, [0, .205, z], [.54, .018, .14], { chamfer: .004, jitter: .16 });
  k.both(s => { k.box(wood, [s * .26, .64, -.06], [.1, .98, .13], { tip: light, chamfer: .02 }); k.box(iron, [s * .26, .24, -.06], [.13, .1, .16], { mat: METAL }); k.box(iron, [s * .26, .93, -.06], [.125, .06, .155], { mat: METAL }); k.tube(light, [[s * .3, .2, .22], [s * .28, .62, -.02]], .028, { n: 4 }); k.spike(shine, [s * .31, 1.14, -.06], [s * .42, 1.38, -.06], .05, { n: 5, mat: METAL, bend: [s * .02, -.03, 0] }); });
  k.box(wood, [0, 1.13, -.06], [.72, .12, .17], { tip: light, chamfer: .025 }); k.box(red, [0, 1.2, -.05], [.24, .035, .22], { tip: 0xe04a4c, chamfer: .01 }); k.plate(red, [[-.11, 0], [.11, 0], [.11, -.2], [0, -.13], [-.11, -.2]], .018, { at: [0, 1.2, .066], rot: [-4, 0, 0], tip: 0xe04a4c }); k.ball(0xf5e6c2, [0, 1.16, .075], [.055, .06, .035]); k.both(s => k.ball(0x231512, [s * .02, 1.17, .102], .012, { detail: 0 }));
  k.box(light, [0, .29, .1], [.32, .15, .16], { chamfer: .02 }); k.loft(0x231512, [[-.09, .055], [.09, .055]], { n: 8, at: [0, .355, .1], rot: [90, 0, 0] });
  k.loft(light, [[.1, .1], [.2, .11], [.21, .09]], { n: 8, at: [.12, .1, .34], jitter: .12 }); k.ball(0xf5e6c2, [-.27, .15, .31], [.065, .06, .065]); k.both(s => k.ball(0x231512, [-.27 + s * .023, .155, .368], .014, { detail: 0 }));
  moving(k, "executioner_blade", [0, .86, -.04]); k.box(iron, [0, .95, -.04], [.42, .1, .1], { mat: METAL, tip: 0x7d8796 }); k.plate(shine, [[-.2, .1], [.2, .1], [.2, -.04], [-.2, -.2]], .03, { at: [0, .82, -.04], mat: METAL, tip: 0xf4f8fc }); k.plate(0xffffff, [[-.2, -.165], [.2, -.005], [.2, -.05], [-.2, -.215]], .036, { at: [0, .82, -.04], mat: METAL }); k.box(gold, [0, .95, .02], [.12, .07, .03], { mat: METAL }); k.tube(0xd4b483, [[0, 1.0, -.04], [0, 1.1, -.04]], .016, { n: 4 });
  return k.tower("executioner", { Fire: { seconds: .6, executioner_blade: { t: [[0, 0, 0, 0], [.04, 0, .05, 0], [.12, 0, -.36, 0], [.24, 0, -.36, 0], [.6, 0, 0, 0]] } } });
}

export function prism() {
  const k = base(0x2aa294), stone = 0xb9b2a2, light = 0xf2ecdc, gold = 0xeeb84a, glow = 0x5cf5dc;
  k.loft(stone, [[.09, .24], [.16, .235], [.2, .17]], { n: 6, tip: light }); k.loft(stone, [[.19, .15], [.5, .1], [.66, .085]], { n: 6, tip: light, jitter: .06 }); for (const y of [.24, .62]) k.loft(gold, [[y - .022, y < .5 ? .16 : .115], [y + .022, y < .5 ? .15 : .115]], { n: 6, mat: METAL });
  round(3, 1, (x, z, a) => k.box(glow, [x * .117, .42, z * .117], [.035, .2, .03], { rot: [-8, a, 0], mat: GLOW, chamfer: .008 }));
  // Arms that hold the light without touching it.
  round(3, 1, (x, z) => { k.tube(gold, [[x * .08, .64, z * .08], [x * .25, .72, z * .25], [x * .29, .92, z * .29], [x * .2, 1.12, z * .2]], [.034, .036, .03, .004], { n: 5, mat: METAL, tip: 0xffe39a }); k.ball(glow, [x * .285, .82, z * .285], .034, { detail: 0, mat: GLOW }); }, .5);
  round(5, .31, (x, z, a, i) => { k.spike(glow, [x, .08, z], [x * 1.12, .24 + i % 3 * .06, z * 1.12], .045, { n: 5, mat: GLOW, tip: 0xe0fff8 }); k.spike(0x35cdb8, [x * .85, .09, z * 1.0 + .02], [x * .8, .2, z * 1.02], .03, { n: 5, mat: GLOW }); }, .2);
  moving(k, "prism_kick", [0, .95, 0], "body", true); moving(k, "prism_crystal", [0, .95, 0], "prism_kick", true);
  k.loft(glow, [[-.26, .012], [-.04, .12], [.06, .12], [.3, .012]], { n: 6, at: [0, .95, 0], mat: GLOW, tip: 0xeafffb }); 
  moving(k, "prism_ring", [0, .95, 0], "prism_kick", true).ring(gold, [0, .95, 0], .215, .02, { mat: METAL, n: 16, m: 4, rot: [78, 0, 14] }); round(3, .215, (x, z) => k.gem(0xbffff2, [x, .95 + x * .22, z], .032, .09));
  return k.tower("prism", { Fire: { seconds: .5, prism_kick: { s: [[0, 1], [.08, 1.4], [.5, 1]], r: [[0, 0, 0, 0], [.25, 0, 90, 0], [.5, 0, 120, 0]] } }, Idle: { seconds: 5, prism_crystal: { ...spin(5, 120), t: float(5, .025) }, prism_ring: spin(5, -360) } });
}
