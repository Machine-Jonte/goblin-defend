#!/bin/zsh
# Low mesh and bake, then quick looks: ./lo.sh view view ...
cd ${0:h}
/Applications/Blender.app/Contents/MacOS/Blender -b out/high.blend --python low.py 2>&1 | grep -E "charts|packed|Error|, line|triangles"
/Applications/Blender.app/Contents/MacOS/Blender -b out/low.blend --python look.py -- lo $@ 2>&1 | grep -E "Error|, line"
f=(); for v in $@; do f+=out/lo_$v.png; done
./sheet.sh out/lo.png $f
sips -Z 760 out/colour.png --out out/c.png >/dev/null; sips -Z 760 out/normal.png --out out/n.png >/dev/null; ./sheet.sh out/tex.png out/c.png out/n.png
