const NIGHT = { sky: 0x0b1640, low: 0x3a66a8, ridge: 0x122046, fog: 0x1a3c66, moon: 0xaebfff, moonLight: 3, above: 0x7f98ea, below: 0x3c3450, ambient: 1.15, rim: 0x9db4ff, fire: 1, fireColor: 0xff8a34, stars: .8 };
export const LOOKS = {
  torch: {
    hour: NIGHT, fog: [4, 20], moon: [-6, 8, -5], vignette: [.5, .5, .85, .4],
    cast: [{ name: "goblin", at: [0, -2], turn: 8, size: 1, pose: { armL: [-60, 0, 66], foreL: [-75, 0, 0], head: [-22, 0, 5] }, torch: { turn: [150, 0, -14], size: .9, flame: [.40, .5], off: [-.02, -.09, 0] } }],
    lamps: [{ at: [.8, 1.5, -1.0], color: 0xff9238, power: 2.6 }, { at: [-.5, 1.1, .6], color: 0xffeedd, power: 3.6 }],
    camera: { from: [0, .88, .75], to: [.035, 1.03, -2], fov: 23.5 },
  },
  clan: {
    hour: NIGHT, fog: [3, 18], moon: [-6, 8, -5], vignette: [.5, .5, .85, .4],
    cast: [
      { name: "goblin", at: [0, -1.05], turn: 0, size: .9, y: .02, pose: { head: [-20, 0, 0] } },
      { name: "orc", at: [-.44, -2.2], turn: 14, size: 1.35, y: .02 },
      { name: "troll", at: [.62, -2.9], turn: -14, size: 1.65 },
    ],
    lamps: [{ at: [.2, .6, .7], color: 0xffc088, power: 7.5 }],
    camera: { from: [0, .9, 1.7], to: [0, 1.17, -2], fov: 22.5 },
  },
  moon: {
    hour: NIGHT, fog: [6, 30], moon: [2, 6, -8], disc: { at: [.12, 2.35, -10.5], r: 1.5, color: 0xf6e7b4 }, vignette: [.5, .5, .85, .4],
    cast: [{ name: "goblin", at: [0, -2], turn: -25, size: 1, clip: "Run", phase: .1, y: .1 }],
    lamps: [{ at: [-1.2, .8, .4], color: 0xffd0a0, power: 5.5 }],
    camera: { from: [0, .5, 1.2], to: [.02, .88, -2], fov: 20 },
  },
};
