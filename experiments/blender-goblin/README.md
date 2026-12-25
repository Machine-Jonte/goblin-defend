# A goblin runner from Blender

An experiment, not part of the game: does a goblin sculpted in Blender look better than the one the game builds in code?

    ./go.sh .0028 front face     # sculpt and paint (out/high.blend)
    ./lo.sh front face           # low mesh, unwrap, bake (out/low.blend)
    ./rig.sh front@.4 left@.1    # rig, run and idle, export (out/goblin.glb)
    /Applications/Blender.app/Contents/MacOS/Blender -b out/rigged.blend --python beauty.py -- out.png 1600 2000 256 .4
    ./toon.sh                    # the cartoon goblin, all steps (out/toon.glb)
    PORT=5120 node serve.mjs     # both goblins in the game's own renderer

| | Now | Blender, realistic | Blender, cartoon |
|---|---|---|---|
| Triangles | 6080 | 8348 | 9479, drawn twice for the outline (18,958) |
| Bones | 16 | 29 | 29 |
| Textures | none | 1024² colour and normal map | none (vertex colours) |
| Download | none (built in code) | 970 KB; 280 KB with 512² textures and meshopt | 423 KB; 112 KB with meshopt |
| Clips | Walk, Idle, Death | Walk, Idle | Walk, Idle |
