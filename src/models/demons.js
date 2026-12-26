// The red ones: imp, Ghoul Lord and sovereign.
import { GLOW, METAL, biped } from "./kit.js";
import { between, corners, flip, hoop, levels, plus } from "./cut.js";
import { TAU, band, boot, brow, earring, eye, figure, fingers, flesh, fold, foot, palm, strap } from "./figure.js";
import { batwing, cape, crown, face, flap, forged, grip, horn, limbs, line, longEar, mouth, pauldron, robe, sheet, sleeve, swing, trunk } from "./outfit.js";
import { GHOUL } from "./undead.js";

// The Ghoul's face with a temper: built round its neck and then put on the shoulders, `o.size`
// times as large.
function mug(k, { skin, pale, dark, nose, snout, bite, eyes, eyeSize = 1.1, blank, inner, ears, jaw = 1, at, size, squint = 1 }) {
  const from = k.on("head").parts.length, narrow = ([x, y, z]) => [x * (y < .94 ? jaw + (1 - jaw) * Math.max(0, (y - .79) / .15) : 1), y, z];
  k.skin((c, n) => c[1] < .87 && n[2] > .5 ? pale : skin, [[[0, .775, .02]], ...levels(GHOUL, [0, .5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7]).map(r => corners(r, 24).map(narrow)), [[0, 1.158, .005]]]);
  const skull = k.parts.at(-1);
  k.limb((c, n) => n[1] > .1 && c[2] > .29 ? pale : nose, ...snout, { n: 12, ref: [1, 0, 0], soft: 1 });
  mouth(k, skull, bite);
  k.both(s => {
    eye(k, s, [.094, .994, .186], [.40, .05, 1], eyeSize, eyes, { blank, ink: 0x1c0a10, lid: [[-.050, -.022], [-.034, .008], [.008, .022 * squint], [.036, .034 * squint], [.053, .036 * squint], [.050, .008], [.020, -.020], [-.022, -.030]] });
    brow(k, s, dark, [[.010, .242, .998, .016, .024], [.048, .238, 1.014, .023, .036], [.092, .220, 1.038, .027, .038], [.144, .174, 1.064, .024, .030], [.204, .094, 1.088, .008, .008]]);
    fold(k, s, dark, [[.044, .960, .208], [.086, .952, .208], [.130, .962, .186], [.168, .984, .148]], .010);
    longEar(k, s, [.186, .985, .000], ears, skin, inner);
  });
  return k.placed(from, at, [0, 0, 0], size);
}

export function imp() {
  const k = figure({ hips: [0, .38, 0], chest: [0, .52, 0], head: [0, .8, .06], arm: [.2, .73, .02], fore: [.31, .57, 0], hand: [.33, .43, .1], leg: [.11, .38, 0], shin: [.13, .23, .06], foot: [.13, .06, -.02] });
  const red = 0xb51d22, light = 0xe8473a, dark = 0x6d1420, claw = 0x2a0d12, belly = 0xf7a25a, ivory = 0xf2dfb6;
  k.joint("wingL", "chest", [.09, .74, -.11]).joint("wingR", "chest", [-.09, .74, -.11]).joint("tail", "hips", [0, .4, -.1]).joint("tail2", "tail", [0, .33, -.32]);
  limbs(k, red, claw, { arm: 1.10, leg: 1.12, hand: 1.0, feet: false });
  k.both((s, side) => foot(k.on("foot" + side), s, k.b.foot, 0x4a1218, claw, [1.02, .95, .98]));
  trunk(k, (c, n) => n[2] > .72 && c[1] > .42 && c[1] < .70 ? belly : n[1] > .45 ? light : red, [[.325, .115, .105], [.37, .152, .140, .010], [.44, .176, .172, .026], [.52, .182, .176, .032], [.60, .176, .156, .020], [.68, .170, .132, .006], [.735, .128, .104, .004], [.78, .088, .084, .010], [.85, .078, .076, .024]], 22);
  k.on("hips", "chest", .16);
  for (const [y, z, r] of [[.780, -.080, .030], [.690, -.115, .040], [.590, -.125, .042], [.490, -.130, .036]]) horn(k, dark, [[0, y, z + .02], [0, y + .015, z - .045], [0, y + .060, z - .105]], r, 0x3a0a14);
  k.on("tail", "tail2", .12).limb(red, [[0, .405, -.070], [0, .355, -.200], [0, .330, -.315], [0, .365, -.410], [0, .440, -.455], [0, .540, -.465]], [.052, .040, .031, .026, .021, .016], { n: 9, soft: 1, ref: [1, 0, 0] });
  k.on("tail2").plate(dark, [[-.018, -.040], [.018, -.040], [.040, -.020], [.095, -.030], [.050, .060], [0, .140], [-.050, .060], [-.095, -.030], [-.040, -.020]], .024, { puff: .018, at: [0, .550, -.465], rot: [-10, 0, 0], tip: light });
  k.both((s, side) => batwing(k.on("wing" + side), s, { root: [.075, .755, -.105], wrist: [.350, .905, -.380], tips: [[.780, .800, -.570], [.700, .670, -.350], [.470, .580, -.170]], body: [.085, .610, -.130] }, 0x5c1230, 0x8a1626, 0x9c2036, ivory, .85));
  mug(k, {
    skin: red, pale: light, dark, nose: red, inner: 0x5e1020, ears: .74, eyes: 0xffe45a, eyeSize: 1.12, at: [0, -.055, .065], size: 1.05,
    snout: [[[0, 1.012, .195], [0, .998, .240], [0, .975, .282], [0, .950, .300], [0, .932, .290]], [[.026, .024], [.034, .030], [.042, .034], [.036, .026], 0]],
    bite: { y: .868, wide: .138, bend: .052, up: .024, down: .026, color: 0x35090f, lip: dark, teeth: [[-.74, .012, -.038], [-.40, .011, -.030], [-.13, .010, -.024], [.13, .010, -.024], [.40, .011, -.030], [.74, .012, -.038], [-.56, .010, .024], [.56, .010, .024]] }
  });
  k.both(s => {
    horn(k, ivory, [[.115, 1.080, .100], [.180, 1.160, .100], [.222, 1.250, .085], [.225, 1.325, .060], [.205, 1.385, .040]].map(p => flip(p, s)), .054, 0x5a2a20);
    k.limb(dark, [[.112, 1.076, .100], [.136, 1.108, .100], [.148, 1.122, .100]].map(p => flip(p, s)), [.066, .066, .050], { n: 10 });
  });
  for (const [z, y, h] of [[.150, 1.130, .050], [.080, 1.158, .070], [-.005, 1.140, .070], [-.080, 1.080, .060]]) horn(k, dark, [[0, y - .02, z], [0, y + h * .5, z - .018], [0, y + h, z - .065]], .034, 0x3a0a14);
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

export function brute() {
  const k = figure({ hips: [0, .36, 0], chest: [0, .52, 0], head: [0, .84, .12], arm: [.32, .81, .02], fore: [.45, .59, .02], hand: [.46, .37, .13], leg: [.145, .36, 0], shin: [.165, .21, .04], foot: [.17, .06, -.02] });
  const skin = 0xa8283a, light = 0xe0584e, dark = 0x6d1424, gold = 0xeeb23c, cloth = 0x4b1f5c, bright = 0x7d3796, leather = 0x54301f, iron = 0x6f7885, ivory = 0xf5e6c2, gem = 0x67f0a0, ref = [.05, .46, .9];
  cape(k, cloth, bright, [.89, -.23], .44, .74, 0x341440);
  limbs(k, skin, ivory, { arm: 1.90, leg: 1.75, hand: 1.55, foot: [1.75, 1.35, 1.40], ref, loose: s => s > 0 });
  const body = trunk(k, (c, n) => n[2] > .66 && c[1] > .42 && c[1] < .80 ? light : skin, [[.245, .180, .160], [.30, .240, .205], [.39, .268, .238, .014], [.49, .300, .268, .028], [.59, .322, .262, .022], [.70, .334, .236, .012], [.78, .305, .204, .006], [.85, .215, .165, .020], [.92, .150, .140, .045]], 22);
  // A belt with a loincloth of its own.
  const round = (y, r, high, n, o) => k.skin(o.color, [[-high, .97], [-high * .8, 1.05], [high * .8, 1.05], [high, .97]].map(([u, q]) => hoop([0, y + u, .014], [0, 1, 0], .272 * r * q, .242 * r * q, n, [1, 0, 0])), { ends: [false, false], edge: 60, ...o });
  k.on("hips"); round(.392, 1, .052, 26, { color: leather, tip: 0x855132 }); round(.425, 1.05, .020, 26, { color: gold, mat: METAL }); round(.352, 1.03, .012, 26, { color: gold, mat: METAL });
  const buckle = z => [0, .400, .262 + z];
  k.limb(gold, [buckle(0), buckle(.034), buckle(.046)], [.080, .080, .064], { n: 8, mat: METAL, ref: [0, 1, 0], edge: 40 }).limb(gem, [buckle(.03), buckle(.058), buckle(.070)], [.052, .046, .022], { n: 6, mat: GLOW, ref: [0, 1, 0], turn: 0, edge: 25 });
  flap(k, cloth, [0, .360, .262], 0, .118, .275, { lean: .10, flare: -.05, hem: gold, ragged: [-.24, -.12, 0, .08, 0, -.12, -.24] });
  k.both(s => { flap(k, leather, [s * .215, .365, .150], s * 55, .078, .185, { lean: .22 }); flap(k, leather, [s * .180, .365, -.165], s * 135, .085, .185, { lean: .22 }); });
  k.on("hips", "chest", .16); strap(k, body, leather, [0, .665, 0], [.76, -.65, 0], [.65, .76, 0], .034, 22);
  k.on("chest");
  const stud = face(k, body, .02, .660, .012), to = z => plus(stud, [0, .1 * z, z]);
  k.limb(gold, [to(-.01), to(.022), to(.032)], [.072, .070, .054], { n: 14, mat: METAL }).limb(gem, [to(.02), to(.044), to(.054)], [.044, .038, .018], { n: 6, mat: GLOW, edge: 25 });
  // Fur on the collar.
  for (let i = 0; i < 13; i++) { const a = (i - 6) * .30 + Math.PI, S = Math.sin(a), C = Math.cos(a), q = i % 2 ? 1 : .86; k.limb(0xe9dcc3, [[S * .150, .850, C * .140 + .01], [S * .235, .900, C * .205], [S * .300 * q, .915, C * .265 * q], [S * .350 * q, .880, C * .315 * q]], [.050, .062, .042, 0], { n: 7, soft: 1, tip: 0xffffff }); }
  k.both((s, side) => {
    const joints = [k.b.arm, k.b.fore, k.b.hand];
    k.on("fore" + side);
    flesh(k, leather, joints, [[1.24, .100], [1.26, .118], [1.76, .108], [1.78, .090]], s, { n: 16 });
    for (const [a, r] of [[1.24, .126], [1.68, .118]]) flesh(k, gold, joints, [[a, r - .02], [a + .01, r], [a + .11, r], [a + .12, r - .02]], s, { n: 16, mat: METAL, edge: 60 });
    pauldron(k.on("arm" + side), s, [.375, .865, .015], [.205, .215], iron, 0xaab4c0, gold, 20);
    for (const [x, z, l] of [[.385, -.095, .19], [.420, .010, .23], [.395, .115, .19]]) horn(k, ivory, [[x, .900, z], [x + .050, .955 + l * .2, z * 1.1], [x + .095, .955 + l * .65, z * 1.2], [x + .110, .955 + l, z * 1.3]].map(p => flip(p, s)), .046, 0xb09a78);
  });
  // The hammer: an iron block with gold at both ends.
  const at = grip(palm(k.b.fore, k.b.hand, 1.55, ref), -1);
  k.on("foreR").limb(leather, [-.26, -.1, .1, .3, .56].map(y => at(0, y)), .036, { n: 10, ref: at.edge });
  for (const y of [-.23, .24, .34]) k.limb(gold, [-.022, -.014, .014, .022].map(d => at(0, y + d)), [.036, .046, .046, .036], { n: 12, mat: METAL });
  const slab = (z, q) => Array.from({ length: 20 }, (_, i) => { const a = (i + .5) / 20 * TAU, c = Math.cos(a), v = Math.sin(a), r = (Math.abs(c) ** 5 + Math.abs(v) ** 5) ** -.2; return at(c * r * q, .56 + v * r * q, z); });
  const block = (color, rows, o) => k.skin(color, rows.map(([z, q]) => slab(z, q)), { mat: METAL, edge: 45, ...o });
  block(iron, [[-.205, .118], [-.150, .118], [-.120, .108], [0, .104], [.120, .108], [.150, .118], [.205, .118]], { tip: 0x9aa5b1 });
  for (const d of [-1, 1]) {
    block(gold, [[.150, .118], [.156, .136], [.212, .136], [.232, .118], [.234, .060]].map(([z, q]) => [z * d, q]).sort((a, b) => a[0] - b[0]));
    k.limb(gem, [.226, .244, .254].map(z => at(0, .56, z * d)), [.056, .048, .022], { n: 6, mat: GLOW, edge: 25 });
  }
  k.limb(gold, [-.25, -.29, -.35].map(y => at(0, y)), [.036, .050, 0], { n: 10, mat: METAL });
  mug(k, {
    skin, pale: light, dark, nose: 0xc23a42, inner: 0x5e1730, ears: .92, eyes: 0xfff07a, eyeSize: 1.02, squint: .86, at: [0, -.125, .125], size: 1.14,
    snout: [[[0, 1.020, .195], [0, 1.010, .255], [0, .986, .312], [0, .952, .342], [0, .924, .326]], [[.034, .032], [.046, .042], [.062, .050], [.056, .040], 0]],
    bite: { y: .862, wide: .165, bend: .046, up: .028, down: .030, color: 0x33090f, lip: dark, r: .016, tooth: ivory, teeth: [[-.46, .015, .040], [-.18, .013, .034], [.18, .013, .034], [.46, .015, .040], [-.32, .011, -.026], [0, .011, -.024], [.32, .011, -.026]] }
  });
  k.both(s => {
    horn(k, ivory, [[.128, .858, .335], [.150, .890, .372], [.168, .945, .388], [.166, 1.005, .380]].map(p => flip(p, s)), .036, 0xffffff);
    k.limb(dark, [[.122, .848, .325], [.134, .864, .350], [.140, .872, .358]].map(p => flip(p, s)), [.044, .045, .034], { n: 9 });
    earring(k, s, [.445, .985, .015], .042, .012);
  });
  crown(k, gold, [0, 1.150, .115], .196, .17, 8, gem);
  k.ball(cloth, [0, 1.165, .115], [.176, .090, .176], { tip: bright, detail: 1 });
  return k.creature("gd2-brute", 1.34, biped({
    speed: 1.4 / 1.7, step: .36, duty: .64, lift: .09, bob: .03, sway: .045, lean: 9, twist: 8, roll: 6, swing: 17, heavy: 1.3, death: "front", idle: 2.8, look: 13,
    arms: { L: { arm: [2, 0, 8], fore: [-20, 0, 0] }, R: { arm: [2, 0, 12], fore: [-18, 0, 0], swing: .7 } }, extra: swing
  }));
}

export function sovereign() {
  const k = figure({ hips: [0, .44, 0], chest: [0, .6, 0], head: [0, .9, .07], arm: [.26, .85, .01], fore: [.38, .67, .03], hand: [.4, .53, .15], leg: [.11, .42, 0], shin: [.12, .24, .03], foot: [.13, .06, 0] });
  const cloth = 0x43206e, light = 0x7c46b8, skin = 0x9c3568, pale = 0xd9688f, gold = 0xf0b440, glow = 0xd08bff, dark = 0x22103c, black = 0x35202f, wine = 0x6a1f49, rose = 0xa03a63;
  k.joint("robe", "hips", [0, .44, 0]).joint("wingL", "chest", [.1, .84, -.14]).joint("wingR", "chest", [-.1, .84, -.14]);
  forged(k, () => k.both((s, side) => boot(k.on("foot" + side), s, k.b.foot, gold, 0x7a4a18, [1.05, .9, 1.15])));
  robe(k.on("robe"), light, cloth, [[.500, .168, .148], [.420, .196, .178], [.320, .236, .216], [.210, .276, .262], [.110, .304, .296], [.055, .312, .306]], { trim: gold, folds: .032, flat: true });
  flap(k, wine, [0, .490, .158], 0, .058, .400, { lean: .400, flare: .55, hem: rose, ragged: [0, 0, 0, 0, 0, 0, 0] });
  k.both(s => k.limb(gold, [[.058, .490, .166], [.070, .360, .220], [.082, .220, .278], [.090, .092, .326]].map(p => flip(p, s)), [.012, .014, .015, .015], { n: 7, mat: METAL }));
  for (const [y, z] of [[.175, .304], [.275, .263], [.370, .225]]) k.limb(glow, [[0, y, z - .02], [0, y + .004, z + .014], [0, y + .006, z + .024]], [.034, .030, .014], { n: 6, mat: GLOW, ref: [0, 1, 0], turn: 0, edge: 25 });
  k.on("hips").skin(gold, [[-.032, .98], [-.024, 1.07], [.024, 1.07], [.032, .98]].map(([y, q]) => hoop([0, .500 + y, 0], [0, 1, 0], .176 * q, .156 * q, 26, [1, 0, 0])), { ends: [false, false], mat: METAL });
  k.limb(gold, [[0, .500, .150], [0, .500, .180], [0, .500, .190]], [.050, .050, .038], { n: 12, mat: METAL }).limb(glow, [[0, .500, .180], [0, .500, .198], [0, .500, .206]], [.032, .027, .012], { n: 6, mat: GLOW, ref: [0, 1, 0], turn: 0, edge: 25 });
  const body = trunk(k, (c, n) => n[1] > .3 ? light : cloth, [[.465, .164, .144], [.54, .176, .154, .004], [.64, .212, .176, .010], [.74, .242, .184, .008], [.82, .238, .166, .004], [.88, .160, .128, .006], [.94, .100, .100, .020]], 20);
  // A gold breastplate, and a stone in it.
  k.on("chest");
  const outline = [[0, .775], [.075, .810], [.165, .855], [.185, .800], [.160, .705], [.085, .610], [0, .555]], all = [...outline, ...outline.slice(1, -1).reverse().map(([x, y]) => [-x, y])], mid = [0, .715];
  k.skin(gold, [[1, .000], [1, .016], [.90, .026], [.50, .036]].map(([q, lift]) => all.map(([x, y]) => face(k, body, mid[0] + x * q, mid[1] + (y - mid[1]) * q, lift))), { mat: METAL, tip: 0xffdf85, edge: 50 });
  const stone = plus(face(k, body, 0, .715, 0), [0, 0, .030]), up = z => plus(stone, [0, 0, z]);
  k.limb(0xc98a2a, [up(-.01), up(.016), up(.024)], [.062, .062, .050], { n: 6, mat: METAL, ref: [0, 1, 0], turn: 0, edge: 40 }).limb(glow, [up(.012), up(.034), up(.046)], [.046, .040, .018], { n: 6, mat: GLOW, ref: [0, 1, 0], turn: 0, edge: 25 });
  // A high collar behind the head, in points.
  const n = 25;
  sheet(k, (c, m, i) => c[1] > 1.06 ? 0xa86ae0 : c[2] > -.02 || m[2] > 0 ? wine : cloth, [0, .3, .6, .85, 1].map((t, r) => Array.from({ length: n }, (_, i) => {
    const u = i / (n - 1) * 2 - 1, a = u * 1.62 + Math.PI, point = (Math.abs((i % 4) - 2) / 2), high = (.300 - .10 * u * u) * (1 - (r === 4 ? .20 * (1 - point) : 0)), q = .150 + .110 * t ** 1.4;
    return [Math.sin(a) * q * 1.08, .880 + high * t, Math.cos(a) * q + .010];
  })), [0, -.004, .012], { edge: 100 });
  const hold = palm(plus(k.b.hand, [-.01, .02, -.1]), plus(k.b.hand, [0, -.014, .02]), 1.05, [.09, 1, .16]);
  k.both((s, side) => {
    const { arm, fore, hand } = k.b;
    sleeve(k, s, side, [arm, fore, hand], cloth, gold, .98, { mat: METAL });
    fingers(k.on("fore" + side), s, s > 0 ? palm(plus(hand, [-.02, -.05, -.08]), plus(hand, [0, -.01, .02]), 1.08, [1, .2, 0]) : hold, skin, s > 0, black);
    pauldron(k.on("arm" + side), s, [.315, .885, 0], [.182, .190], gold, 0xffdf85, 0xc98a2a, 18);
    k.ball(glow, [s * .352, .985, .015], [.050, .034, .050], { mat: GLOW, detail: 1 });
    horn(forged(k, () => {}), gold, [[.400, .935, -.03], [.475, .985, -.035], [.530, 1.055, -.045], [.545, 1.140, -.060]].map(p => flip(p, s)), .052);
    k.parts.at(-1).mat = METAL;
    batwing(k.on("wing" + side), s, { root: [.080, .855, -.130], wrist: [.390, 1.050, -.450], tips: [[.900, .960, -.620], [.820, .790, -.410], [.560, .670, -.240]], body: [.090, .660, -.150] }, 0x341349, 0x8a4aa0, 0x6a2a7c, gold, 1.0);
  });
  // A sceptre with a moon in its claws.
  const at = grip(hold, -1);
  k.on("foreR").limb(gold, [-.47, -.2, .1, .35, .52].map(y => at(0, y)), [.022, .024, .023, .024, .026], { n: 10, mat: METAL });
  for (const y of [-.42, .20, .48]) k.limb(gold, [-.026, -.014, .014, .026].map(d => at(0, y + d)), [.024, .040, .040, .024], { n: 12, mat: METAL });
  k.limb(gold, [-.46, -.49, -.56].map(y => at(0, y)), [.024, .038, 0], { n: 8, mat: METAL });
  for (const d of [-1, 1]) for (const o of [0, 1]) { const w = (v, y) => o ? at(v * d, y) : at(0, y, v * d); k.limb(gold, [w(0, .500), w(.062, .560), w(.106, .650), w(.096, .750), w(.030, .850)], [.024, .027, .025, .018, 0], { n: 7, soft: 1, mat: METAL }); }
  k.ball(0xe4b8ff, at(0, .670), .076, { mat: GLOW, detail: 2 });
  mug(k, {
    skin, pale, dark: 0x5c1c40, nose: skin, inner: 0x5a1838, ears: .72, eyes: 0xffe066, eyeSize: .98, squint: .80, jaw: .74, at: [0, .105, .078], size: .96,
    snout: [[[0, 1.022, .200], [0, 1.006, .242], [0, .976, .284], [0, .946, .304], [0, .930, .282]], [[.020, .022], [.026, .026], [.032, .028], [.026, .022], 0]],
    bite: { y: .876, wide: .084, bend: .022, up: .014, down: .016, color: 0x260716, lip: 0x5c1c40, r: .010, tooth: 0xfff1cf, teeth: [[-.52, .011, -.046], [.52, .011, -.046]] }
  });
  k.limb(black, [[0, .905, .270], [0, .872, .292], [0, .820, .305], [0, .745, .322]], [[.034, .020], [.042, .026], [.028, .020], 0], { n: 9, ref: [1, 0, 0], soft: 1 });
  k.both(s => horn(k, black, [[.125, 1.130, .085], [.225, 1.175, .065], [.315, 1.240, .060], [.365, 1.330, .085], [.355, 1.425, .130], [.320, 1.490, .170]].map(p => flip(p, s)), .064, 0x8a5a78));
  crown(k, gold, [0, 1.180, .085], .168, .18, 8, glow);
  k.ball(wine, [0, 1.190, .085], [.152, .080, .152], { tip: rose, detail: 1 });
  return k.creature("gd2-sovereign", 1.42, biped({
    speed: 1.9 / 1.95, step: .32, duty: .6, lift: .07, bob: .022, sway: .025, lean: 7, twist: 6, roll: 4, swing: 6, crouch: .01, heavy: 1.2, death: "staff", idle: 3, look: 13,
    arms: { L: { arm: [-10, 0, 14], fore: [-14, 0, 0] }, R: { arm: [-8, 0, 10], fore: [6, 0, 0] } },
    extra(p, t, wave, still) { const beat = still ? wave(t) * 7 : wave(t * 2, .1) * 14; p.wingL = [0, 0, beat]; p.wingR = [0, 0, -beat]; p.robe = [still ? 0 : 5 + wave(t * 2) * 3, wave(t) * (still ? 1 : 5), 0]; },
    rest: { wingL: [0, 22, -20], wingR: [0, -22, 20], robe: [-6, 0, 0] }
  }));
}
