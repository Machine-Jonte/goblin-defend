// The quick and cheap creatures: goblin, orc, shaman, skeleton, imp, wraith.
import { Kit, biped, floater, METAL, GLOW } from "./kit.js";
import { body, legs, arms, eyes, sword, held, bone, wing, blade, rope } from "./parts.js";

// Gear of the sendable units is wood, hide, rope, bone and moss; no METAL but on the old ones.

const RAD45 = Math.PI / 4;
export function skeleton() {
  const k = body({ hips: [0, .42, 0], chest: [0, .56, 0], head: [0, .84, .05], arm: [.2, .77, 0], fore: [.29, .58, -.01], hand: [.31, .4, .08], leg: [.095, .42, 0], shin: [.11, .23, .03], foot: [.115, .06, 0] });
  const ivory = 0xd9cfae, pale = 0xf5eccd, iron = 0x7c8894, rust = 0xa7502a, cloth = 0x9c2a2e;
  k.both((s, side) => {
    const { leg, shin, foot } = k.b, at = p => [p[0] * s, p[1], p[2]];
    k.on("leg" + side); bone(k, ivory, at(leg), at(shin), .034, { tip: pale });
    k.on("shin" + side); bone(k, ivory, at(shin), at(foot), .03); k.ball(pale, at([shin[0], shin[1], shin[2] + .015]), .045, { detail: 0 });
    k.on("foot" + side).box(ivory, [s * .118, .032, .06], [.095, .06, .21], { top: [.8, .7], chamfer: .018 });
    for (const x of [-.028, .028]) k.box(pale, [s * .118 + x, .02, .175], [.035, .035, .05], { chamfer: .01 });
    k.on("arm" + side); bone(k, ivory, at([.2, .77, 0]), at([.29, .58, -.01]), .032, { tip: pale });
    k.on("fore" + side); bone(k, ivory, at([.29, .58, -.01]), at([.31, .4, .08]), .028); k.box(pale, [s * .312, .375, .095], [.08, .08, .08]);
    k.on("arm" + side).ball(iron, [s * .225, .81, 0], [.105, .075, .105], { mat: METAL, tip: 0xaab5bf });
    k.ring(rust, [s * .23, .78, 0], .095, .015, { n: 8, m: 4, rot: [90, 0, s * -20], mat: METAL });
  });
  k.on("hips").loft(ivory, [[.38, .07, .06], [.43, .15, .1], [.47, .1, .08]], { n: 8 });
  k.ring(0x5a3620, [0, .455, 0], .135, .026, { n: 9, m: 4, scale: [1, .8, 1] });
  k.plate(cloth, [[-.1, 0], [.1, 0], [.085, -.17], [.03, -.13], [-.01, -.22], [-.075, -.15]], .02, { at: [0, .45, .11], rot: [-6, 0, 0], tip: 0xc5443c });
  k.plate(cloth, [[-.1, 0], [.1, 0], [.08, -.19], [0, -.14], [-.08, -.2]], .02, { at: [0, .45, -.1], rot: [8, 0, 0] });
  k.on("chest").tube(ivory, [[0, .44, 0], [0, .6, -.035], [0, .82, 0]], .04, { n: 5 });
  k.loft(0x33262b, [[.54, .1, .07], [.68, .135, .09], [.77, .1, .07]], { n: 7, jitter: 0 });
  [[.555, .128, .098], [.62, .155, .118], [.685, .17, .126], [.75, .155, .112]].forEach(([y, r, d]) => k.ring(pale, [0, y, .005], r, .022, { n: 10, m: 4, scale: [1, d / r, 1.15], rot: [96, 0, 0] }));
  k.box(pale, [0, .665, .135], [.05, .22, .03]);
  k.tube(ivory, [[-.21, .8, 0], [0, .82, .03], [.21, .8, 0]], .03, { n: 5 });
  k.on("foreL");
  shield(k, [.4, .46, .11], .215, 0xa0602f, iron, rust);
  k.on("foreR"); sword(k, [-.315, .37, .11], held([68, -6, 0]), .46, .09, { blade: 0xb8c2c8, guard: rust, shape: (L, w, y) => [[-w * .5, y], [w * .5, y], [w * .55, y + L * .4], [w * .3, y + L * .47], [w * .55, y + L * .55], [w * .3, y + L * .9], [-w * .1, y + L], [-w * .55, y + L * .75]] });
  k.on("head").ball(ivory, [0, .995, .06], [.205, .185, .21], { tip: pale, rough: .04 });
  k.box(pale, [0, .895, .17], [.215, .1, .14], { chamfer: .03, top: [1.1, 1.1] });
  k.box(ivory, [0, .828, .155], [.18, .05, .13], { chamfer: .015 });
  k.box(0x1f1418, [0, .86, .165], [.19, .022, .13], { jitter: 0 });
  for (const x of [-.07, -.035, 0, .035, .07]) k.box(0xfff8e0, [x, .862, .232], [.026, .036, .018], { chamfer: .004, jitter: .1 });
  k.spike(0x241619, [0, .905, .25], [0, .96, .235], .026, { n: 3 });
  eyes(k, 0xff5a3c, [.082, .985, .225], .05, { blank: true, squint: .7, socket: 0x1a0d10 });
  k.loft(iron, [[1.045, .275, .275, 0, .05], [1.065, .265, .265, 0, .05], [1.09, .205, .205, 0, .05], [1.17, .165, .165, 0, .05], [1.225, .07, .07, 0, .05]], { n: 10, mat: METAL, tip: 0xa3afba });
  k.tube(rust, [[0, 1.075, .28], [0, 1.18, .19], [0, 1.24, .05], [0, 1.18, -.1], [0, 1.075, -.18]], .024, { n: 4, wide: 1.3, mat: METAL });
  k.ring(rust, [0, 1.055, .05], .27, .018, { n: 12, m: 4, mat: METAL });
  return k.creature("gd2-skeleton", 1.3, biped({
    speed: 1.8, step: .44, duty: .56, lift: .12, bob: .03, sway: .025, lean: 5, twist: 9, roll: 6, swing: 26, nod: 6, idle: 1.9,
    arms: { L: { arm: [-10, 0, 12], fore: [-40, 0, 0], swing: .5 }, R: { arm: [2, 0, 12], fore: [-30, 0, 0] } },
    rest: { head: [-10, 60, 0], armL: [0, 0, 84], armR: [10, 0, -70], legL: [-4, 0, 16], legR: [0, 0, -20], shinL: [4, 0, 0], shinR: [2, 0, 0] }
  }));
}

function shield(k, at, r, wood, rim, boss) {
  const rot = [0, 62, 0], face = z => [at[0] + Math.sin(62 * Math.PI / 180) * z, at[1], at[2] + Math.cos(62 * Math.PI / 180) * z];
  k.loft(wood, [[-.02, r * .98], [.02, r], [.045, r * .55]], { n: 12, at, rot: [90, 62, 0], tip: wood, jitter: .12 });
  k.ring(rim, face(.015), r, r * .13, { mat: METAL, n: 12, m: 5, rot });
  k.ball(boss, face(.045), [r * .32, r * .32, r * .26], { mat: METAL, rot });
  k.plate(rim, [[-r * .08, -r * .9], [r * .08, -r * .9], [r * .08, r * .9], [-r * .08, r * .9]], .03, { mat: METAL, at: face(.035), rot });
}

export function imp() {
  const k = body({ hips: [0, .38, 0], chest: [0, .52, 0], head: [0, .8, .06], arm: [.2, .73, .02], fore: [.31, .57, 0], hand: [.33, .43, .1], leg: [.11, .38, 0], shin: [.13, .23, .06], foot: [.13, .06, -.02] });
  const red = 0xb51d22, light = 0xe8473a, dark = 0x6d1420, bone_ = 0xf2dfb6;
  k.joint("wingL", "chest", [.09, .74, -.11]).joint("wingR", "chest", [-.09, .74, -.11]).joint("tail", "hips", [0, .4, -.1]).joint("tail2", "tail", [0, .33, -.32]);
  legs(k, red, [.095, .068, .05], [.13, .08, .2], { foot: 0x4a1218, tip: light, claws: 0x2a0d12 });
  k.on("hips").loft(red, [[.3, .13, .12], [.4, .16, .14], [.46, .14, .12]], { n: 8 });
  k.on("chest").loft(red, [[.42, .13, .12], [.54, .175, .155, 0, .01], [.7, .2, .14], [.8, .1, .1, 0, .02]], { n: 8, tip: light });
  k.ball(0xf7a25a, [0, .57, .1], [.125, .13, .085], { jitter: .03 });
  for (const [y, z] of [[.79, -.1], [.68, -.15], [.56, -.15]]) k.spike(dark, [0, y, z], [0, y + .06, z - .12], .045, { n: 4 });
  arms(k, red, [.07, .055, .045, .07], { tip: light, claws: 0x2a0d12 });
  k.both((s, side) => { k.on("wing" + side); wing(k, side, [s * .08, .75, -.1], .74, 0x5c1230, 0x8a1626, { tip: 0xa3223a, tilt: -58, sweep: 14, lift: 4 }); });
  k.on("tail").tube(red, [[0, .4, -.08], [0, .34, -.22], [0, .33, -.33]], [.05, .038, .03], { n: 5 });
  k.on("tail2").tube(red, [[0, .33, -.31], [0, .4, -.42], [0, .52, -.46]], [.03, .025, .018], { n: 5 });
  k.plate(dark, [[-.02, -.03], [.02, -.03], [.085, -.01], [0, .13], [-.085, -.01]], .02, { puff: .015, at: [0, .53, -.465], rot: [-10, 0, 0], tip: light });
  k.on("head").ball(red, [0, .96, .09], [.235, .2, .22], { tip: light, rough: .05 });
  k.box(light, [0, .865, .2], [.23, .11, .17], { chamfer: .04, tip: red });
  k.ball(0x9c2018, [0, .94, .305], [.04, .035, .04], { detail: 0 });
  k.box(0x35090f, [0, .872, .285], [.17, .038, .02], { jitter: 0 });
  for (const x of [-.06, -.02, .02, .06]) k.spike(0xfff1cf, [x, .89, .292], [x, .85, .3], .017, { n: 4 });
  eyes(k, 0xffe45a, [.1, 1.0, .275], .058, { brow: dark, angry: 26 });
  k.both(s => {
    k.spike(bone_, [s * .12, 1.09, .1], [s * .22, 1.36, .06], .06, { n: 6, bend: [s * .075, -.02, .02], tip: 0x5a2a20 });
    k.plate(red, [[0, -.05], [.13, -.07], [.32, .07], [.1, .07]], .03, { puff: .02, tip: light, at: [s * .2, .97, .05], rot: [-26, s > 0 ? 22 : 158, 6] });
  });
  k.spike(dark, [0, 1.13, .06], [0, 1.2, -.06], .06, { n: 4 });
  return k.creature("gd2-imp", 1.3, biped({
    speed: 2.8 / .85, step: .54, duty: .44, lift: .17, bob: .07, sway: .012, lean: 18, twist: 8, swing: 30, nod: 4, idle: 1.5,
    arms: { both: { arm: [-6, 0, 16], fore: [-52, 0, 0] } },
    extra(p, t, wave, still) {
      const beat = still ? wave(t * 2) * 13 - 4 : wave(t * 2, .1) * 30;
      p.wingL = [0, 0, beat]; p.wingR = [0, 0, -beat];
      p.tail = [wave(t, .3) * 6, wave(t) * 16, 0]; p.tail2 = [wave(t, .1) * 10, wave(t, .75) * 24, 0];
    },
    rest: { wingL: [0, 20, -24], wingR: [0, -20, 24], tail: [40, 0, 0] }
  }));
}

export function wraith() {
  const k = new Kit(), cloth = 0x1f4d63, light = 0x3f87a0, dark = 0x12303f, ghost = 0x8ff4ff;
  k.joint("root", null, [0, 0, 0]).joint("hips", "root", [0, .42, 0]).joint("chest", "hips", [0, .58, 0]).joint("head", "chest", [0, .84, .04]);
  k.both((s, side) => k.joint("arm" + side, "chest", [s * .18, .77, .03]).joint("fore" + side, "arm" + side, [s * .31, .62, .06]));
  // Torn strips round the hem, each on its own hinge.
  const N = 7, strips = Array.from({ length: N }, (_, i) => i / N * Math.PI * 2 + .45);
  strips.forEach((a, i) => k.joint("rag" + i, "hips", [Math.sin(a) * .15, .4, Math.cos(a) * .15]));
  k.on("hips").loft(cloth, [[.2, .17, .16], [.36, .2, .19], [.5, .165, .15]], { n: 9, tip: light });
  strips.forEach((a, i) => {
    const l = .36 + (i * 37 % 5) * .035, w = .1;
    k.on("rag" + i).plate(i % 2 ? cloth : dark, [[-w, 0], [w, 0], [w * .9, -l * .5], [w * .35, -l * .62], [w * .3, -l], [-w * .3, -l * .7], [-w * .8, -l * .86]], .022, { at: [Math.sin(a) * .165, .43, Math.cos(a) * .155], rot: [-14, a * 180 / Math.PI, 0], tip: light });
  });
  k.on("chest").loft(cloth, [[.46, .17, .15], [.62, .2, .16], [.78, .235, .165], [.86, .12, .12]], { n: 9, tip: light });
  k.loft(dark, [[.7, .275, .21], [.79, .24, .18], [.88, .13, .13]], { n: 9, tip: light, jitter: .1 });
  for (let i = 0; i < 9; i++) { const a = (i + .5) / 9 * Math.PI * 2; k.plate(dark, [[-.08, 0], [.08, 0], [.02, -.13 - i % 3 * .03]], .02, { at: [Math.sin(a) * .262, .72, Math.cos(a) * .2], rot: [-12, a * 180 / Math.PI, 0], tip: cloth }); }
  k.ring(0x8d9aa3, [0, .72, .015], .255, .017, { mat: METAL, n: 12, m: 4, scale: [1, .82, 1], rot: [97, 0, 0] });
  k.gem(ghost, [0, .69, .23], .042, .11);
  k.both((s, side) => {
    k.on("arm" + side).tube(cloth, [[s * .17, .78, .02], [s * .25, .7, .04], [s * .33, .61, .07]], [.085, .08, .1], { tip: light });
    k.on("fore" + side).tube(cloth, [[s * .3, .64, .05], [s * .35, .55, .13], [s * .38, .48, .2]], [.075, .1, .135], { tip: light });
    k.plate(dark, [[-.09, 0], [.09, 0], [.05, -.13], [-.01, -.08], [-.06, -.2]], .02, { at: [s * .37, .47, .15], rot: [10, s * 15, 0] });
    k.tube(ghost, [[s * .37, .5, .18], [s * .4, .45, .27]], [.05, .045], { mat: GLOW });
    for (const x of [-.05, 0, .05]) k.tube(ghost, [[s * .4 + x * .7, .455, .26], [s * .405 + x * 1.3, .47, .345], [s * .405 + x * 1.5, .4, .41]], [.022, .018, 0], { n: 4, mat: GLOW });
    k.spike(ghost, [s * .36, .46, .24], [s * .31, .45, .33], .02, { n: 4, mat: GLOW });
  });
  // The hood: a shell whose mouth is darkness, its tail trailing behind.
  k.on("head").tube(cloth, [[0, .97, .25], [0, 1.0, .13], [0, 1.03, -.03], [0, 1.08, -.2], [0, 1.05, -.36], [0, .95, -.47]], [.2, .235, .215, .13, .065, .012], { n: 9, tip: light, wide: .98 });
  k.ring(dark, [0, .97, .25], .195, .032, { n: 9, m: 5, rot: [0, 0, 20], tip: light, scale: [1, 1.03, 1] });
  k.ball(0x05090d, [0, .965, .245], [.17, .172, .035], { jitter: 0 });
  k.both(s => k.plate(ghost, [[-.05, -.012], [-.02, -.034], [.05, .012], [.045, .04]].map(([x, y]) => [x * s, y]), .02, { at: [s * .07, 1.0, .285], mat: GLOW, jitter: 0 }));
  for (const x of [-.045, 0, .045]) k.spike(ghost, [x, .905, .28], [x, .862, .285], .014, { n: 4, mat: GLOW });
  k.plate(dark, [[-.21, 0], [.21, 0], [.1, -.2], [0, -.14], [-.09, -.22]], .025, { at: [0, .87, -.1], rot: [14, 0, 0], tip: cloth });
  return k.creature("gd2-wraith", 1.3, floater({
    lean: 16, arms: { both: { arm: [-26, 0, 12], fore: [-18, 0, 0] } },
    extra(p, t, wave, still) { strips.forEach((a, i) => { const back = Math.cos(a); p["rag" + i] = [(still ? 0 : 20) + wave(t, i * .29) * (still ? 7 : 13) * (back < 0 ? 1.2 : 1), 0, wave(t, i * .41) * 5]; }); }
  }));
}
