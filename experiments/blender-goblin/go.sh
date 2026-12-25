#!/bin/zsh
# Sculpts and takes quick looks: ./go.sh voxel view view ...
cd ${0:h}
/Applications/Blender.app/Contents/MacOS/Blender -b --python sculpt.py -- $1 2>&1 | grep -E "Error|error|, line|saved"
shift
/Applications/Blender.app/Contents/MacOS/Blender -b out/high.blend --python look.py -- hi $@ 2>&1 | grep -E "Error|, line"
f=(); for v in $@; do f+=out/hi_$v.png; done
./sheet.sh out/hi.png $f
