// What every sound is made of. A cue has a few takes, a take is a few layers:
// a clip from one of the CC0 packs ("pack/clip", see LICENSES.md) or a sound
// drawn by synth.mjs. Per layer: g gain in dB, r playback rate, at start in
// ms, len length in ms, hp and lp filters in Hz.
import { twang, whoosh, zap, thud, chime, horn } from "./synth.mjs";

const bow = (freq, seed) => [[twang(freq, 0.22, seed)], [whoosh(2600, 0.12, seed), { g: -9, at: 8 }]];
const drum = (at = 0, g = 0) => [thud(120, 48, 0.3), { at, g }];

export const packs = {
  creature: "80-CC0-creature-SFX_0.zip",
  rpg: "80-CC0-RPG-SFX_0.zip",
  sfx: "100-CC0-SFX_0.zip",
  wood: "100-CC0-wood-metal-SFX.zip",
  fall: "sfx_breaking_and_falling.zip",
  water: "water-splash-slime-sfx.zip",
};

// The two music loops. To swap one, name another seamless loop here, add it to
// LICENSES.md and run: node sounds/build.mjs <folder> music
export const music = {
  menu: "Loop_The_Bards_Tale.wav",
  match: "Loop_The_Old_Tower_Inn.wav",
};

export const cues = {
  // Towers firing
  "fire.watch": [bow(196, 1), bow(220, 2), bow(185, 3), bow(208, 4)],
  "fire.archer": [
    [["wood/wood_hit_07"], [twang(110, 0.2, 5), { g: -3 }], [whoosh(1800, 0.14, 5), { g: -10, at: 10 }]],
    [["wood/wood_hit_03"], [twang(123, 0.2, 6), { g: -3 }], [whoosh(2000, 0.14, 6), { g: -10, at: 10 }]],
    [["wood/wood_hit_07", { r: 0.88 }], [twang(104, 0.2, 7), { g: -3 }], [whoosh(1700, 0.14, 7), { g: -10, at: 10 }]],
  ],
  "fire.mage": [
    [["rpg/spell_02", { r: 1.25, len: 260 }], [whoosh(4200, 0.2, 8), { g: -10 }]],
    [["sfx/glass_02", { r: 0.9 }], [whoosh(3800, 0.22, 9), { g: -6 }]],
    [["sfx/glass_04", { r: 0.8, len: 260 }], [whoosh(4000, 0.2, 10), { g: -7 }]],
  ],
  "fire.siege": [
    [["wood/wood_slam_02"], ["wood/wood_squeak_01", { g: -8 }], [whoosh(500, 0.3, 11), { g: -6, at: 60 }]],
    [["wood/wood_slam_04", { g: -1 }], ["wood/wood_squeak_02", { g: -8, r: 0.85 }], [whoosh(450, 0.3, 12), { g: -6, at: 60 }]],
  ],
  "fire.poison": [
    [["water/slime_16"], ["creature/spit_03", { g: -8 }]],
    [["water/slime_04", { r: 1.15, len: 220 }]],
    [["sfx/plop_02", { r: 0.8 }], ["water/slime_12", { g: -6, at: 20 }]],
  ],
  "fire.chain": [[[zap(0.2, 13)]], [[zap(0.24, 14)]], [[zap(0.17, 15)]]],
  "fire.cannon": [
    [["sfx/explosion"], [thud(150, 45, 0.28), { g: -2 }]],
    [["sfx/explosion", { r: 0.86 }], [thud(135, 42, 0.3), { g: -2 }]],
    [["sfx/explosion", { r: 1.1 }], ["sfx/slam_04", { g: -6 }], [thud(145, 45, 0.28), { g: -4 }]],
  ],
  "fire.sniper": [
    [["sfx/shot_01", { r: 0.8 }], ["wood/wood_hit_01", { g: -5 }], [thud(170, 60, 0.12), { g: -4 }]],
    [["sfx/shot_01", { r: 0.92 }], ["wood/wood_hit_02", { g: -5 }], [thud(180, 60, 0.12), { g: -4 }]],
  ],
  "fire.flame": [
    [["rpg/spell_fire_06", { len: 420 }], [whoosh(700, 0.35, 16), { g: -5 }]],
    [["rpg/spell_fire_01", { len: 480, r: 1.2 }], [whoosh(620, 0.35, 17), { g: -5 }]],
    [["rpg/spell_fire_02", { len: 480, r: 1.2 }], [whoosh(780, 0.35, 18), { g: -5 }]],
  ],
  "fire.curse": [
    [["rpg/spell_01", { r: 0.72 }], ["creature/weird_04", { g: -8, r: 0.8 }]],
    [["rpg/spell_01", { r: 0.62, len: 520 }], ["creature/breath", { g: -8, r: 0.8 }]],
  ],
  "fire.quake": [
    [["sfx/slam_04", { r: 0.8 }], ["fall/bfh1_rock_breaking_03", { g: -7 }], [thud(90, 36, 0.4)]],
    [["sfx/slam_02", { r: 0.85 }], ["fall/bfh1_rock_falling_08", { g: -7 }], [thud(84, 34, 0.4)]],
  ],
  "fire.executioner": [
    [["rpg/blade_02"], ["wood/wood_slam_01", { at: 150, g: 2 }]],
    [["rpg/blade_01", { r: 0.9 }], ["wood/wood_hit_08", { at: 95 }]],
    [["rpg/blade_03", { r: 0.92 }], ["wood/wood_slam_01", { at: 60, r: 0.9, g: 2 }]],
  ],
  "fire.prism": [[[chime([880, 1760], 0.2)]], [[chime([988, 1976], 0.2)]], [[chime([1175, 2350], 0.2)]]],

  // What lands
  "hit.siege": [
    [["fall/bfh1_rock_breaking_03"], ["sfx/slam_04", { g: -2 }], [thud(110, 40, 0.3), { g: -2 }]],
    [["fall/bfh1_rock_falling_08"], ["sfx/slam_02", { g: -2, r: 0.95 }], [thud(100, 38, 0.32), { g: -2 }]],
    [["fall/bfh1_rock_breaking_01", { len: 380 }], ["sfx/slam_07", { g: -3 }], [thud(105, 40, 0.3), { g: -2 }]],
  ],
  "hit.cannon": [
    [["sfx/explosion", { r: 0.68 }], ["fall/bfh1_rock_breaking_01", { g: -9, at: 25 }]],
    [["sfx/explosion", { r: 0.6 }], ["fall/bfh1_rock_falling_09", { g: -10, at: 25 }]],
  ],
  "hit.mage": [
    [["fall/bfh1_glass_breaking_02", { len: 220 }]],
    [["fall/bfh1_glass_breaking_05", { len: 220 }]],
    [["fall/bfh1_glass_breaking_01", { len: 220 }]],
  ],
  "hit.poison": [[["water/splash_09"], ["water/slime_07", { g: -4 }]], [["water/slime_13", { len: 260 }]]],

  // Deaths, by what the creature is made of
  "kill.small": [
    [["creature/hurt_03"]], [["creature/hurt_05", { r: 1.15 }]], [["creature/grunt_05", { r: 1.3 }]], [["creature/hurt_01", { r: 1.05 }]],
  ],
  "kill.bony": [
    [["wood/wood_falling_02"], ["wood/wood_falling_06", { g: -6, at: 40 }]],
    [["wood/wood_falling_04"], ["wood/wood_misc_01", { g: -5, at: 60 }]],
    [["wood/wood_falling_03", { r: 1.2 }], ["wood/wood_cracking_04", { g: -5 }]],
  ],
  "kill.slimy": [[["water/slime_15"]], [["water/slime_13"]], [["rpg/creature_slime_01"]]],
  "kill.ghostly": [
    [["creature/howl", { r: 1.25, hp: 300 }], ["creature/breath", { g: -6 }]],
    [["creature/howl", { r: 1.08, hp: 300 }], [whoosh(1500, 0.35, 19), { g: -8 }]],
  ],
  "kill.stone": [
    [["fall/bfh1_rock_breaking_02", { len: 700 }], [thud(90, 38, 0.35), { at: 380 }]],
    [["fall/bfh1_rock_falling_09"], ["sfx/slam_04", { r: 0.85, g: -1 }]],
  ],
  "kill.big": [
    [["creature/troll_03", { r: 0.85 }], [thud(100, 45, 0.22), { at: 240, g: -4 }]],
    [["creature/troll_02", { r: 0.85 }], [thud(95, 45, 0.22), { at: 280, g: -4 }]],
    [["creature/hurt_04", { r: 0.75 }], [thud(100, 42, 0.22), { at: 260, g: -4 }]],
  ],
  "kill.brute": [
    [["creature/roar_02", { r: 0.85 }], [thud(85, 34, 0.5), { at: 560 }], ["sfx/slam_04", { at: 560, r: 0.8 }]],
  ],
  "kill.colossus": [
    [["creature/monster_07", { r: 0.8, len: 900 }], ["fall/bfh1_rock_breaking_02", { r: 0.75, g: -2, at: 200 }], [thud(80, 30, 0.6), { at: 800 }]],
  ],
  "kill.revenant": [
    [["creature/howl", { r: 0.7 }], ["fall/bfh1_glass_breaking_04", { g: -6, at: 250, r: 0.85 }]],
  ],

  // The four giants announce themselves
  "arrive.brute": [[["rpg/creature_roar_03", { r: 0.9 }], drum(0, -2), drum(320, -4)]],
  "arrive.colossus": [
    [["creature/monster_04", { r: 1.1 }], ["fall/bfh1_rock_falling_03", { g: -7, at: 150 }], [thud(80, 30, 0.6)], [thud(80, 30, 0.6), { at: 520 }]],
  ],
  "arrive.revenant": [
    [["creature/scream_02", { r: 0.62, lp: 3500 }], ["fall/bfh1_glass_breaking_04", { g: -9, at: 120, r: 0.7 }]],
  ],
  "arrive.sovereign": [
    [["sfx/gong_01", { r: 0.55 }], ["rpg/creature_roar_02", { r: 0.75, at: 180 }], [horn([[98, 0.25, 1.1], [147, 0.25, 1.1]]), { g: -5 }]],
  ],

  // The match
  incoming: [[[horn([[196, 0, 0.16], [262, 0.17, 0.4]])]], [[horn([[196, 0, 0.16], [247, 0.17, 0.4]])]]],
  income: [[["rpg/item_coins_01"]], [["rpg/item_coins_02", { len: 380 }]], [["rpg/item_coins_03"]]],
  leak: [
    [["sfx/gong_02"], ["creature/roar_03", { g: -5 }], [thud(130, 42, 0.4), { g: -2 }]],
    [["sfx/gong_02", { r: 0.9 }], ["creature/troll_01", { g: -5 }], [thud(120, 40, 0.4), { g: -2 }]],
  ],
  out: [[["sfx/gong_01", { r: 0.65 }], ["wood/wood_breaking_02", { r: 0.8, g: -3 }], [thud(90, 30, 0.7)]]],
  ready: [[drum(0), drum(180, -3), drum(360, 1)]],
  begin: [
    [[horn([[147, 0, 0.3], [196, 0.3, 0.3], [294, 0.6, 0.9], [196, 0.6, 0.9]])], drum(0, -2), drum(300, -2), drum(600)],
  ],
  win: [
    [[horn([[196, 0, 0.18], [262, 0.18, 0.18], [330, 0.36, 0.18], [392, 0.54, 1.2], [262, 0.54, 1.2], [330, 0.54, 1.2]])],
      ["rpg/item_coins_04", { at: 600, g: -6 }], drum(540)],
  ],
  lose: [[[horn([[220, 0, 0.35], [208, 0.35, 0.35], [165, 0.7, 1.1], [110, 0.7, 1.1]], 900)], drum(0, -4), drum(700, -1)]],

  // The player's own actions
  build: [
    [["wood/wood_hammer_01"], ["wood/wood_hammer_02", { at: 130 }], ["rpg/item_stone_01", { g: -8, at: 40 }]],
    [["wood/wood_hammer_02"], ["wood/wood_hammer_01", { at: 120, r: 1.06 }], ["rpg/stones_04", { g: -8, at: 60 }]],
    [["wood/wood_hammer_01", { r: 0.93 }], ["wood/wood_hit_07", { at: 135 }]],
  ],
  upgrade: [
    [["wood/hammer_01", { g: -3 }], ["wood/hammer_04", { at: 130, g: -3 }], [chime([523, 784], 0.4), { at: 220 }]],
    [["wood/hammer_02", { g: -3 }], ["wood/hammer_01", { at: 130, g: -3, r: 1.05 }], [chime([587, 880], 0.4), { at: 220 }]],
  ],
  sell: [
    [["rpg/item_coins_02"], ["wood/wood_falling_05", { g: -8 }]],
    [["rpg/item_coins_03"], ["wood/wood_falling_01", { g: -9 }]],
  ],
  send: [[["creature/grunt_04"], drum(0, -2)], [["creature/grunt_05"], drum(0, -2)], [["rpg/creature_hurt_02"], drum(0, -2)]],
  refuse: [[["wood/wood_hit_08", { r: 0.85 }], ["wood/wood_hit_08", { at: 110, r: 0.75 }]]],
  click: [[["sfx/switch_02"]], [["sfx/switch_01"]], [["wood/wood_hit_05"]]],
};
