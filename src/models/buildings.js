// The large buildings: two cells by two, one of each to a player. They share a
// paved yard, timbered stone walls and shingled gables, and each has a colour
// of its own. The stage joints are what a building gains as its research grows.
import { Kit, METAL, GLOSS, GLOW } from "./kit.js";
import { round } from "./towers-stone.js";

const STONE = 0xa79f97, LIGHT = 0xd2cabd, DARK = 0x8f8881, TIMBER = 0x7a4c38, BEAM = 0xb07a52, GOLD = 0xf2c14a, GOLDTIP = 0xffe9a0, STEEL = 0x8795a5, STEELTIP = 0xdbe6ee, LAMP = 0xffc65c;
export const STAGES = 3;
// The yard itself, with its kerb in the building's colour and a lamp by the way in.
function yard(color, tip) {
  const k = new Kit();
  k.seed = 53;
  k.joint("body", null, [0, 0, 0]).on("body");
  k.box(0xb9a98d, [0, .03, 0], [1.78, .07, 1.78], { chamfer: .02, tip: 0xd8c8a4 });
  for (let i = 0; i < 18; i++) k.box(i % 3 ? 0xc9b896 : 0xa89879, [-.72 + i % 6 * .29, .066, .28 + Math.floor(i / 6) * .24], [.25, .02, .2], { chamfer: .008, rot: [0, k.random() * 10 - 5, 0], jitter: .1 });
  for (const s of [-1, 1]) {
    k.box(color, [s * .87, .07, 0], [.08, .09, 1.8], { chamfer: .02, tip });
    k.box(color, [s * .56, .07, .87], [.62, .09, .08], { chamfer: .02, tip });
    k.box(LIGHT, [s * .24, .1, .87], [.13, .17, .13], { chamfer: .025, tip: 0xeae3d6 });
    k.ball(LAMP, [s * .24, .24, .87], .06, { mat: GLOW, detail: 0, jitter: 0 });
  }
  k.box(color, [0, .07, -.87], [1.8, .09, .08], { chamfer: .02, tip });
  return k;
}
// A stone hall with timber corners under a gable whose ridge runs along x.
function hall(k, x, z, w, h, d, rise, color, tip) {
  k.box(DARK, [x, .12, z], [w + .08, .16, d + .08], { chamfer: .025, tip: STONE });
  k.box(STONE, [x, .06 + h / 2, z], [w, h, d], { chamfer: .02, tip: LIGHT, jitter: .06 });
  for (let i = 0; i < 9; i++) k.box(i % 2 ? 0xc3bab0 : DARK, [x + (k.random() - .5) * w * .8, .22 + k.random() * (h - .3), z + d / 2], [.13, .07, .04], { chamfer: .012, jitter: .1 });
  for (const s of [-1, 1]) for (const e of [-1, 1]) k.box(TIMBER, [x + s * w / 2, .06 + h / 2, z + e * d / 2], [.09, h, .09], { chamfer: .015, tip: BEAM });
  k.box(TIMBER, [x, h, z + d / 2 + .01], [w + .06, .08, .07], { chamfer: .015, tip: BEAM });
  const rows = 4, over = d * .66;
  for (let i = 0; i < rows; i++) {
    const depth = n => over * 2 * (1 - n / rows) + .05;
    k.box(i % 2 ? color : tip, [x, .06 + h + (i + .5) * rise / rows, z], [w + .22 - i * .015, rise / rows + .02, depth(i)], { chamfer: .012, top: [1, depth(i + 1) / depth(i)], tip, jitter: .1 });
  }
  k.box(TIMBER, [x, h + rise + .07, z], [w + .28, .07, .09], { chamfer: .02, tip: BEAM });
  for (const s of [-1, 1]) k.ball(GOLD, [x + s * (w / 2 + .14), h + rise + .08, z], .055, { mat: METAL, detail: 0, tip: GOLDTIP });
}
// A cog lying flat, so that its teeth show from above.
function cog(k, r, teeth, color, tip) {
  k.ring(color, [0, 0, 0], r * .8, r * .17, { n: 20, m: 6, rot: [90, 0, 0], mat: METAL, tip });
  round(teeth, r * 1.02, (x, z, a) => k.box(color, [x, 0, z], [r * .27, .085, r * .25], { rot: [0, a, 0], chamfer: .012, top: [.75, .9], mat: METAL, tip }));
  for (const a of [0, 60, 120]) k.box(color, [0, 0, 0], [r * 1.5, .06, r * .16], { rot: [0, a, 0], chamfer: .012, mat: METAL, tip });
  k.loft(TIMBER, [[-.05, r * .28], [.06, r * .25]], { n: 8, tip: BEAM });
  k.gem(0x7fe8ff, [0, .1, 0], r * .17, .13);
}
const spin = (seconds, by) => ({ r: [[0, 0, 0, 0], [seconds / 3, 0, by / 3, 0], [seconds * 2 / 3, 0, by * 2 / 3, 0], [seconds, 0, by, 0]] });

export function hub() {
  const TEAL = 0x2583a4, TEALTIP = 0x74cde0, k = yard(TEAL, TEALTIP);
  hall(k, -.16, -.34, 1.1, .56, .72, .44, TEAL, TEALTIP);
  // The door, a round window over it, and the forge with its chimney.
  k.box(TIMBER, [-.34, .25, .03], [.27, .38, .05], { chamfer: .015, tip: BEAM }); k.box(LAMP, [-.34, .27, .055], [.15, .24, .03], { mat: GLOW, jitter: 0 });
  for (const x of [-.02, .22]) { k.box(TIMBER, [x, .36, .03], [.17, .2, .05], { chamfer: .012, tip: BEAM }); k.box(LAMP, [x, .36, .055], [.1, .13, .03], { mat: GLOW, jitter: 0 }); }
  k.loft(DARK, [[.5, .15], [1.02, .12], [1.12, .16], [1.18, .15]], { at: [-.5, 0, -.52], n: 8, tip: LIGHT, jitter: .1 }); k.ball(0xff8a2e, [-.5, 1.18, -.52], [.1, .05, .1], { mat: GLOW, detail: 0 });
  // The drawing table: a blueprint, held down at its corners.
  for (const [x, z] of [[-.72, .42], [-.28, .42], [-.72, .7], [-.28, .7]]) k.box(TIMBER, [x, .15, z], [.05, .2, .05], { chamfer: .01 });
  k.box(BEAM, [-.5, .27, .56], [.58, .05, .42], { chamfer: .015, rot: [10, 0, 0], tip: 0xd9a878 });
  k.box(0x2f6fc4, [-.5, .302, .56], [.47, .02, .32], { chamfer: .005, rot: [10, 0, 0], tip: 0x4d8fe0 });
  for (const [x, z, w, d] of [[-.5, .47, .32, .018], [-.5, .64, .32, .018], [-.65, .555, .018, .17], [-.35, .555, .018, .17], [-.5, .555, .018, .17]]) k.box(0xeaf6ff, [x, .316 + (.56 - z) * .17, z], [w, .012, d], { chamfer: .003, rot: [10, 0, 0], jitter: 0 });
  // Two cogs on posts in the yard, turning into each other.
  k.tube(TIMBER, [[.42, .06, .42], [.42, .25, .42]], .07, { n: 7, tip: BEAM }); k.tube(TIMBER, [[.74, .06, .13], [.74, .25, .13]], .05, { n: 7, tip: BEAM });
  k.joint("hub_gear", "body", [.42, .3, .42], true).on("hub_gear"); let from = k.parts.length;
  cog(k, .29, 10, 0xd99a3c, 0xffd884); k.placed(from, [.42, .3, .42]);
  k.joint("hub_pinion", "body", [.74, .3, .13], true).on("hub_pinion"); from = k.parts.length;
  cog(k, .16, 6, STEEL, STEELTIP); k.placed(from, [.74, .3, .13]);

  // Stonework: a round tower at the corner, with a mason's block hanging by it.
  k.joint("stage1", "body", [0, 0, 0]).on("stage1");
  k.loft(DARK, [[.06, .27], [.3, .23], [1.05, .205]], { at: [.62, 0, -.56], n: 10, tip: LIGHT, jitter: .1 });
  k.loft(TIMBER, [[1.02, .27], [1.06, .3], [1.18, .29]], { at: [.62, 0, -.56], n: 10, tip: BEAM });
  for (let i = 0; i < 4; i++) k.loft(i % 2 ? TEAL : TEALTIP, [[1.16 + i * .13, .33 - i * .08], [1.18 + i * .13, .34 - i * .08], [1.32 + i * .13, .25 - i * .08]], { at: [.62, 0, -.56], n: 10, turn: i * .5, tip: TEALTIP, jitter: .1 });
  k.ball(GOLD, [.62, 1.72, -.56], .06, { mat: METAL, tip: GOLDTIP }); k.box(LAMP, [.62, .74, -.34], [.1, .18, .04], { mat: GLOW, jitter: 0 });
  // Steelwork: a riveted boiler on the roof's far side and a crane over the yard.
  k.joint("stage2", "body", [0, 0, 0]).on("stage2");
  k.tube(STEEL, [[-.8, .06, .12], [-.8, 1.12, .12]], .055, { n: 6, mat: METAL, tip: STEELTIP });
  k.tube(STEEL, [[-.8, 1.1, .12], [.02, 1.26, .5]], .045, { n: 5, mat: METAL, tip: STEELTIP }); k.tube(STEEL, [[-.8, .78, .12], [-.42, 1.17, .29]], .03, { n: 5, mat: METAL, tip: STEELTIP });
  k.tube(0x4b4550, [[.0, 1.25, .49], [.0, .78, .49]], .012, { n: 4 }); k.box(0xd2562e, [0, .7, .49], [.17, .15, .17], { chamfer: .025, tip: 0xff9a5c }); k.ring(GOLD, [0, .81, .49], .04, .013, { n: 8, m: 4, mat: METAL });
  k.loft(STEEL, [[-.2, .1], [-.16, .15], [.16, .15], [.2, .1]], { at: [.02, .9, -.1], rot: [0, 0, 90], n: 10, mat: METAL, tip: STEELTIP }); for (const x of [-.1, .02, .14]) k.ring(GOLD, [x, .9, -.1], .152, .014, { n: 14, m: 4, rot: [0, 90, 0], mat: METAL, tip: GOLDTIP });
  // Masterwork: a gilded observatory on the ridge, its glass to the sky.
  k.joint("stage3", "body", [0, 0, 0]).on("stage3");
  k.loft(STONE, [[.8, .3], [1.12, .27]], { at: [-.14, 0, -.36], n: 12, tip: LIGHT }); k.loft(GOLD, [[1.1, .33], [1.16, .33], [1.3, .29], [1.42, .19], [1.48, .05]], { at: [-.14, 0, -.36], n: 14, mat: METAL, tip: GOLDTIP });
  k.tube(0xb5562a, [[-.14, 1.28, -.34], [-.02, 1.62, .06]], [.1, .075], { n: 8, mat: METAL, tip: 0xffa86a }); k.ball(0x7fe8ff, [-.015, 1.635, .075], [.065, .065, .03], { mat: GLOW, jitter: 0 }); k.ring(GOLD, [-.055, 1.52, -.05], .09, .018, { n: 12, m: 4, rot: [-50, 15, 0], mat: METAL, tip: GOLDTIP });
  k.tube(TIMBER, [[-.62, 1.0, -.34], [-.62, 1.62, -.34]], .02, { n: 5 }); k.plate(0xd8414f, [[0, .11], [.34, .06], [.24, 0], [.34, -.08], [0, -.11]], .025, { at: [-.61, 1.5, -.34], rot: [-24, 0, 0], tip: 0xff8a8a, mat: GLOSS });
  return k.tower("hub", { Fire: { seconds: .4 }, Idle: { seconds: 6, hub_gear: spin(6, 180), hub_pinion: spin(6, -300) } });
}

// The Training Ground: a barracks, and a ring of sand to spar in.
export function training() {
  const RED = 0xb23a35, REDTIP = 0xf08a62, STRAW = 0xdcb45c, STRAWTIP = 0xf8e09a, k = yard(RED, REDTIP);
  hall(k, .22, -.4, .98, .5, .62, .4, RED, REDTIP);
  k.box(TIMBER, [.22, .25, -.08], [.34, .38, .05], { chamfer: .015, tip: BEAM }); k.box(LAMP, [.22, .24, -.055], [.22, .28, .03], { mat: GLOW, jitter: 0 });
  // Crossed swords on a shield over the door.
  k.loft(RED, [[-.02, .15], [.03, .13]], { at: [.22, .6, -.06], rot: [72, 0, 0], n: 8, mat: GLOSS, tip: REDTIP });
  for (const s of [-1, 1]) k.box(STEEL, [.22, .62, -.02], [.035, .4, .025], { rot: [-18, 0, s * 48], chamfer: .008, mat: METAL, tip: STEELTIP });
  // The ring: sand inside a round of posts and rope.
  k.loft(0xe6c983, [[.05, .42], [.095, .4]], { at: [-.3, 0, .36], n: 18, tip: 0xf7e2ad });
  round(8, .42, (x, z) => { k.tube(TIMBER, [[x - .3, .06, z + .36], [x - .3, .25, z + .36]], .032, { n: 6, tip: BEAM }); k.ball(RED, [x - .3, .27, z + .36], .04, { detail: 0, tip: REDTIP }); });
  k.ring(0xe9dcc0, [-.3, .2, .36], .42, .014, { n: 24, m: 4, rot: [90, 0, 0], tip: 0xffffff });
  // A straw man to hit, turning on its post.
  k.joint("training_dummy", "body", [-.3, .1, .34], true).on("training_dummy"); const from = k.parts.length;
  k.tube(TIMBER, [[0, 0, 0], [0, .66, 0]], .032, { n: 6, tip: BEAM }); k.tube(TIMBER, [[-.27, .43, 0], [.27, .43, 0]], .03, { n: 6, tip: BEAM });
  k.loft(STRAW, [[.2, .1], [.3, .145], [.48, .13], [.54, .06]], { n: 9, tip: STRAWTIP, jitter: .14 }); k.ball(STRAW, [0, .66, 0], .105, { tip: STRAWTIP, jitter: .12 });
  k.ring(RED, [0, .36, 0], .14, .022, { n: 12, m: 4, rot: [90, 0, 0], tip: REDTIP }); k.loft(STEEL, [[.7, .115], [.76, .1], [.82, .03]], { n: 9, mat: METAL, tip: STEELTIP });
  k.loft(RED, [[-.025, .12], [.03, .1]], { at: [-.25, .43, .05], rot: [70, 0, 0], n: 10, mat: GLOSS, tip: REDTIP }); k.box(TIMBER, [.27, .5, .05], [.035, .32, .03], { rot: [25, 0, 0], chamfer: .008, tip: BEAM });
  k.placed(from, [-.3, .1, .34]).on("body");
  // A target, leaning back with arrows in it, and a rack of spears.
  for (const s of [-1, 1]) k.tube(TIMBER, [[.55 + s * .15, .06, .6], [.55 + s * .03, .56, .38]], .022, { n: 5, tip: BEAM });
  for (const [r, y, color, tip] of [[.21, 0, 0xf2e6cf, 0xffffff], [.15, .02, RED, 0xe8604a], [.085, .04, 0xf2e6cf, 0xffffff], [.04, .06, GOLD, GOLDTIP]]) k.loft(color, [[y - .03, r], [y + .015, r * .97]], { at: [.55, .37, .54], rot: [52, 0, 0], n: 14, tip, jitter: 0 });
  for (const [x, y] of [[.51, .42], [.62, .35]]) { k.tube(BEAM, [[x, y, .58], [x + .05, y + .19, .78]], .012, { n: 4 }); k.box(0xf5f0e4, [x + .05, y + .19, .78], [.05, .05, .02], { chamfer: .004 }); }

  // The first stage: a drill bell in a frame of its own by the barracks.
  k.joint("stage1", "body", [0, 0, 0]).on("stage1");
  k.loft(DARK, [[.06, .25], [.28, .22], [.86, .2]], { at: [-.6, 0, -.56], n: 8, tip: LIGHT, jitter: .1 });
  k.loft(TIMBER, [[.84, .26], [.92, .27], [.95, .24]], { at: [-.6, 0, -.56], n: 8, tip: BEAM });
  round(4, .19, (x, z) => k.tube(TIMBER, [[x - .6, .92, z - .56], [x - .6, 1.26, z - .56]], .025, { n: 5, tip: BEAM }));
  k.loft(GOLD, [[1.0, .13], [1.04, .11], [1.16, .07], [1.2, .02]], { at: [-.6, 0, -.56], n: 10, mat: METAL, tip: GOLDTIP });
  for (let i = 0; i < 3; i++) k.loft(i % 2 ? REDTIP : RED, [[1.24 + i * .12, .31 - i * .09], [1.26 + i * .12, .32 - i * .09], [1.39 + i * .12, .22 - i * .09]], { at: [-.6, 0, -.56], n: 8, turn: i * .4, tip: REDTIP, jitter: .1 });
  // The second: a rack of steel weapons, and war banners on the ridge.
  k.joint("stage2", "body", [0, 0, 0]).on("stage2");
  for (const x of [-.18, .62]) {
    k.tube(TIMBER, [[x, .9, -.4], [x, 1.52, -.4]], .022, { n: 5, tip: BEAM }); k.ball(GOLD, [x, 1.54, -.4], .04, { mat: METAL, detail: 0, tip: GOLDTIP });
    k.plate(x < 0 ? 0xf0b43c : 0xd8414f, [[0, .13], [.34, .08], [.24, 0], [.34, -.08], [0, -.13]], .025, { at: [x + .01, 1.38, -.4], rot: [-30, 0, 0], tip: 0xffd0a0, mat: GLOSS });
  }
  k.box(TIMBER, [.74, .3, .12], [.06, .06, .52], { chamfer: .015, tip: BEAM }); for (const z of [-.12, .36]) k.box(TIMBER, [.74, .18, z], [.06, .26, .06], { chamfer: .015, tip: BEAM });
  for (const z of [-.04, .1, .24]) { k.box(STEEL, [.7, .4, z], [.035, .5, .06], { rot: [0, 0, 16], chamfer: .01, mat: METAL, tip: STEELTIP }); k.box(GOLD, [.77, .2, z], [.04, .035, .12], { rot: [0, 0, 16], chamfer: .008, mat: METAL, tip: GOLDTIP }); }
  // The third: a champion's gilded helmet, crowning the roof.
  k.joint("stage3", "body", [0, 0, 0]).on("stage3");
  k.loft(STONE, [[.84, .2], [.98, .17]], { at: [.22, 0, -.36], n: 8, tip: LIGHT });
  k.loft(GOLD, [[.96, .2], [1.02, .235], [1.2, .23], [1.34, .16], [1.4, .05]], { at: [.22, 0, -.36], n: 14, mat: METAL, tip: GOLDTIP });
  k.box(0x3a2028, [.22, 1.12, -.135], [.26, .055, .05], { chamfer: .01 }); k.box(GOLD, [.22, 1.08, -.12], [.05, .2, .05], { chamfer: .012, mat: METAL, tip: GOLDTIP });
  for (let i = 0; i < 6; i++) k.ball(RED, [.22, 1.42 + .07 * Math.sin(i * .62), -.2 - i * .075], [.05, .1, .07], { detail: 1, tip: REDTIP });
  for (const s of [-1, 1]) k.tube(LIGHT, [[.22 + s * .2, 1.16, -.36], [.22 + s * .36, 1.2, -.36], [.22 + s * .42, 1.4, -.34]], [.055, .045, .01], { tip: 0xffffff });
  return k.tower("training", { Fire: { seconds: .4 }, Idle: { seconds: 5, training_dummy: { r: [[0, 0, 0, 0], [1.2, 0, 50, 0], [1.6, 0, 42, 0], [3.2, 0, -40, 0], [3.6, 0, -32, 0], [5, 0, 0, 0]] } } });
}
