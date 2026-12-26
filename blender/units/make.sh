#!/bin/zsh
# Units from their shapes to the game's files: ./make.sh goblin orc ...
cd ${0:h}
node --no-warnings export.mjs $@ || exit
for n in $@; do
  /Applications/Blender.app/Contents/MacOS/Blender -b --python sculpt.py -- $n 2>&1 | grep -E "Error|line [0-9]|saved" | grep -v Deprec
  /Applications/Blender.app/Contents/MacOS/Blender -b out/${n}_high.blend --python low.py -- $n 2>&1 | grep -E "Error|line [0-9]|packed|s saved" | grep -v Deprec
done
node pack.mjs $@
