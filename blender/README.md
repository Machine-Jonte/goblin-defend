# The models

Every model in `assets/` is built by these scripts; nothing is drawn by hand.
`gdlib.py` has the shapes, colours, painting and export they share.

    B=/Applications/Blender.app/Contents/MacOS/Blender
    $B -b --python blender/creatures.py    # one gd2-<name>.glb per creature
    $B -b --python blender/towers.py
    $B -b --python blender/props.py
    $B -b --python blender/scenery.py      # -- --render also draws a preview
    $B -b --python blender/portals.py      # the two gates; same preview flag

They write to `blender/out/`. Pack each file before it goes into `assets/`:

    npx gltfpack -i blender/out/X.glb -o assets/X.glb -cc -kn -vp 12 -vn 7 -vc 7 -at 12 -ar 11

`gd2-towers.glb` is named `gd2-towers-2.glb` in `assets/`.

`-kn` matters: the game finds towers and scenery by node name.

Keep a creature near 1,500 triangles and one mesh, since a wave puts dozens of
them on a phone at once.
