#!/bin/zsh
# Rig and export, then moments of the run: ./rig.sh view@phase ...
cd ${0:h}
/Applications/Blender.app/Contents/MacOS/Blender -b out/low.blend --python rig.py 2>&1 | grep -E "proxy|triangles|Error|, line|heat|Warn"
/Applications/Blender.app/Contents/MacOS/Blender -b out/rigged.blend --python look.py -- lo $@ 2>&1 | grep -E "Error|, line"
f=(); for v in $@; do f+=out/lo_$v.png; done
./sheet.sh out/run.png $f
