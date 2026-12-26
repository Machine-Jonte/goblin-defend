#!/bin/zsh
# The low-poly goblin, from nothing to out/lowpoly.glb
cd ${0:h}
/Applications/Blender.app/Contents/MacOS/Blender -b --python lowpoly.py 2>&1 | grep -E "Error|, line|lowpoly tri|^size"
/Applications/Blender.app/Contents/MacOS/Blender -b out/lowpoly_low.blend --python rig.py -- lowpoly 2>&1 | grep -E "proxy|triangles|Error|, line"
