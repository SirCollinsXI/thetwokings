#!/bin/sh
# From this folder, with Godot 4.8 and the official non-threaded Web template.
set -eu
dest="$(cd ../../prototypes/gezeitenbruch-mobile/motor3d && pwd)"
out="$(mktemp -d)"
trap 'rm -rf "$out"' EXIT
godot --headless --path . --export-release Web "$out/thann.html"
cp "$out/thann.js" "$out/thann.pck" "$out/"*.worklet.js "$dest/"
gzip -9 -nc "$out/thann.wasm" > "$dest/thann-4.8.bin"
VFR_LICENSE="$dest/LICENSE.txt" godot --headless --script license.gd
