# The units, sculpted in Blender

Every unit is described in code (`shapes/*.js`, the kit the game used to build them with), sculpted
over in Blender and drawn from one small file each, `assets/unit-<name>.glb`.

1. `export.mjs` runs the descriptions and writes every solid with its colour, bone and gear to
   `out/<name>.json`, with the joints and the scale (all in kit space, y up, z forward).
2. `sculpt.py` turns the solids into distance fields (OpenVDB), rounds and melts them together,
   swaps in what `units/<name>.py` sculpts by hand (heads, bodies, hands), and paints it all in
   broad strokes: light above, dark below, bright edges, dark creases.
3. `low.py` cuts that down to a low mesh for each piece, unwraps it into one atlas and bakes it.
4. `pack.mjs` writes the file: the meshes ordered by gear, bones and weights, WebP and meshopt.

The skeleton and the clips stay in code (`src/models/creatures.js`, `biped` in `kit.js`): the file
holds only the shape, the picture and which triangles belong to which training gear.
