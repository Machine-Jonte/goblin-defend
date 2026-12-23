# The models

The scenery, props and portals in `assets/` are built by these scripts; nothing
is drawn by hand. `gdlib.py` has the shapes, colours, painting and export they
share.

Since v1.44 the game builds its towers and all creatures but the Ghoul in code
(`src/models/`). `creatures.py`, `roster.py` and `towers.py` are earlier Blender
versions of those, kept for reference: their files in `assets/` are older and the
game does not load them. The Ghoul it does load, `gd2-ghoul-2.glb`, is a later
one that `creatures.py` does not make.

    B=/Applications/Blender.app/Contents/MacOS/Blender
    $B -b --python blender/creatures.py    # one gd2-<name>.glb per creature
    $B -b --python blender/towers.py
    $B -b --python blender/props.py
    $B -b --python blender/scenery.py      # -- --render also draws a preview
    $B -b --python blender/portals.py      # the two gates; same preview flag

They write to `blender/out/`. Pack each file before it goes into `assets/`:

    npx gltfpack@0.22 -i blender/out/X.glb -o assets/X.glb -cc -kn -vp 12 -vn 7 -vc 7 -at 12 -ar 11

`-kn` matters: the game finds scenery, props and portals by node name.

Keep a creature near 1,500 triangles and one mesh, since a wave puts dozens of
them on a phone at once.
