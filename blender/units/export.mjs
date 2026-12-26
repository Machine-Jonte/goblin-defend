// Writes what the shapes describe for Blender: node export.mjs [name ...]
// Every solid with its flat colours, its bone and its gear; the joints; the scale.
import { mkdirSync, writeFileSync } from "node:fs";
import { Kit, wears } from "../../src/models/kit.js";
import { Color } from "../../src/vendor/three/three.module.js";
import { PLANKS, BARK, HEARTWOOD, ROPE, MOSS, LICHEN, IVORY } from "../../src/models/parts.js";
import * as players from "./shapes/players.js";

const out = new URL("out/", import.meta.url), wanted = process.argv.slice(2);
// What a solid is made of, by its colour; the rest is hide or cloth.
const STUFF = new Map([...PLANKS.map(p => [p[0], "wood"]), [BARK, "wood"], [HEARTWOOD, "wood"], [ROPE, "rope"], [MOSS, "moss"], [LICHEN, "moss"], [IVORY, "bone"]]);
const round = v => Math.round(v * 1e5) / 1e5;
Kit.prototype.creature = function (name, height) {
  const bare = this.parts.filter(p => wears(this.gears, {})[p.gear]), ys = bare.flatMap(p => p.p.map(a => a.y));
  const low = Math.min(...ys), scale = height / (Math.max(...ys) - low);
  const base = new Color(), tip = new Color(), mix = new Color();
  const parts = this.parts.map(part => {
    const y = part.p.map(a => a.y), from = Math.min(...y), to = Math.max(...y);
    base.set(part.color), tip.set(part.tip ?? part.color);
    return {
      bone: part.bone, gear: part.gear, mat: part.mat, hex: part.color, stuff: STUFF.get(part.color) || null, tris: part.tris.flat(),
      at: part.p.flatMap(a => [a.x, a.y, a.z].map(round)),
      // Linear, as Blender wants it; .5 of the tip's colour at half height, plus what the shape paints.
      color: part.p.flatMap((a, i) => {
        mix.copy(base).lerp(tip, part.tip != null && to - from > 1e-5 ? (a.y - from) / (to - from) : 0);
        if (part.paint?.[i]) mix.lerp(new Color(part.paint[i][0]), part.paint[i][1]);
        return mix.toArray().map(round);
      })
    };
  });
  return { name: name.replace("gd2-", ""), height, scale, low, bones: this.bones, gears: this.gears, parts };
};
// Rounder than the game ever drew them: the clay has no triangles to save. What is
// meant to have edges (facets, four or five sides) keeps them.
const { loft, tube, ball, ring } = Kit.prototype;
const more = (o, n) => o.facets || o.edgy || (o.sides ?? o.n ?? 8) < 6 ? o : { ...o, sides: n };
Kit.prototype.loft = function (c, rings, o = {}) { return loft.call(this, c, rings, more(o, 36)); };
Kit.prototype.tube = function (c, path, r, o = {}) { return tube.call(this, c, path, r, more(o, 20)); };
Kit.prototype.ball = function (c, at, size, o = {}) { return ball.call(this, c, at, size, o.facets || o.rough ? o : { ...o, fine: Math.max(3, o.fine ?? 3) }); };
Kit.prototype.ring = function (c, at, R, r, o = {}) { return ring.call(this, c, at, R, r, o.facets ? o : { ...o, m: 10, sides: 32 }); };
Object.defineProperty(Kit.prototype, "fine", { get: () => true, set() {} });
mkdirSync(out, { recursive: true });
for (const [name, build] of Object.entries(players)) {
  if (wanted.length && !wanted.includes(name)) continue;
  const unit = build();
  writeFileSync(new URL(name + ".json", out), JSON.stringify(unit));
  console.log(name, unit.parts.length, "solids", unit.bones.length, "bones", unit.gears.length, "gears, scale", unit.scale.toFixed(3), "low", unit.low.toFixed(3));
}
