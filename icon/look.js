// The light of the woods, who stands in them and where the camera is.
const NIGHT = { sky: 0x0b1640, low: 0x3a66a8, ridge: 0x122046, fog: 0x1a3c66, moon: 0xaebfff, moonLight: 3, above: 0x7f98ea, below: 0x3c3450, ambient: 1.15, rim: 0x9db4ff, fire: 1, fireColor: 0xff8a34, stars: .8 };
export const LOOK = {
  hour: NIGHT, fog: [3, 18], moon: [-6, 8, -5], vignette: [.5, .5, .85, .4],
  cast: [
    { name: "goblin", at: [0, -1.05], turn: 0, size: .9, y: .02, pose: { head: [-20, 0, 0] } },
    { name: "orc", at: [-.44, -2.2], turn: 14, size: 1.35, y: .02 },
    { name: "troll", at: [.62, -2.9], turn: -14, size: 1.65 },
  ],
  lamps: [{ at: [.2, .6, .7], color: 0xffc088, power: 7.5 }],
  camera: { from: [0, .9, 1.7], to: [0, 1.17, -2], fov: 22.5 },
};
