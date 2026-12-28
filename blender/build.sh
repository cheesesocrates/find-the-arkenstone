#!/bin/sh
# Rebuilds every model with Blender, then packs them for the game.
BLENDER="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"
"$BLENDER" --background --python blender/build.py -- "$@"
node tools/pack.mjs
