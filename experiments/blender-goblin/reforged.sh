#!/bin/zsh
# The Reforged-style goblin, from nothing to out/reforged.glb: ./reforged.sh
# While sculpting: ./reforged.sh clay .006 view view ... for quick looks at the clay only.
cd ${0:h}
if [[ $1 == clay ]]; then
  /Applications/Blender.app/Contents/MacOS/Blender -b --python reforged.py -- $2 2>&1 | grep -E "Error|error|, line|saved"
  shift 2
  /Applications/Blender.app/Contents/MacOS/Blender -b out/reforged_high.blend --python look.py -- rh $@ 2>&1 | grep -E "Error|, line"
  f=(); for v in $@; do f+=out/rh_$v.png; done
  ./sheet.sh out/rh.png $f
  exit
fi
/Applications/Blender.app/Contents/MacOS/Blender -b --python reforged.py -- .0035 2>&1 | grep -E "Error|error|, line|saved"
/Applications/Blender.app/Contents/MacOS/Blender -b out/reforged_high.blend --python low.py -- 1024 reforged 2>&1 | grep -E "bad [1-9]|packed|Error|, line|triangles"
/Applications/Blender.app/Contents/MacOS/Blender -b out/reforged_low.blend --python rig.py -- reforged 2>&1 | grep -E "proxy|triangles|Error|, line"
