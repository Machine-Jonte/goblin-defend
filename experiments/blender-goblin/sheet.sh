#!/bin/zsh
# Puts pictures side by side: ./sheet.sh out.png a.png b.png ...
o=$1; shift; a=(); for f in $@; do a+=(-i $f); done
ffmpeg -v error -y $a -filter_complex "hstack=inputs=$#" $o
