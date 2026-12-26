#!/bin/zsh
# Sculpts a unit roughly and shows it: ./look.sh <name> <voxel, or low for the low mesh> view[:gear=level] ... -> out/look.png
cd ${0:h}
n=$1 v=$2; shift 2
if [[ $v == low ]]; then f=out/${n}_low.blend; else f=out/${n}_high.blend; /Applications/Blender.app/Contents/MacOS/Blender -b --python sculpt.py -- $n $v 2>&1 | grep -E "Error|line [0-9]|saved" | grep -v Deprec; fi
/Applications/Blender.app/Contents/MacOS/Blender -b $f --python look.py -- $n $PWD/out/look.png $@ 2>&1 | grep -E "Error|line [0-9]" | grep -v Deprec
