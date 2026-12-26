// Bones worn as gear.
import { flip } from "./cut.js";

// Ribs: rows of [height, half width, depth], from the spine round to the breastbone.
export function ribs(k, color, rows, r = .017) {
  k.both(s => rows.forEach(([y, w, d]) => k.limb(color, [[0, y + .034, -d * .72], [w * .62, y + .036, -d * .84], [w * 1.0, y + .010, -d * .12], [w * .82, y - .018, d * .66], [0, y - .006, d]].map(p => flip(p, s)), [[r, r * .7], [r * 1.1, r * .8], [r * 1.35, r * .8], [r * 1.35, r * .8], [r * 1.1, r * .8]], { n: 6, ref: [0, 1, 0], soft: 1 })));
}
