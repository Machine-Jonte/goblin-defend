#!/bin/zsh
# The cartoon goblin, from nothing to out/toon.glb
cd ${0:h}
/Applications/Blender.app/Contents/MacOS/Blender -b --python toon.py 2>&1 | grep -E "Error|, line|toon tri|^skin"
/Applications/Blender.app/Contents/MacOS/Blender -b out/toon_low.blend --python rig.py -- toon 2>&1 | grep -E "proxy|triangles|Error|, line"
