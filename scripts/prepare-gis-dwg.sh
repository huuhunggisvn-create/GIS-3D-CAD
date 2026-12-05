#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
cd "$TMP"
npm init -y >/dev/null
npm install --save-exact @mlightcad/libredwg-web@0.9.8 esbuild@0.25.12
mkdir -p "$ROOT/public/dwg-engine"
cp "$ROOT/scripts/gis-dwg-worker.mjs" ./worker.mjs
./node_modules/.bin/esbuild worker.mjs --bundle --format=esm --platform=browser --target=es2022 --external:node:* --external:fs --external:path --external:module --outfile="$ROOT/public/dwg-engine/worker.js"
WASM="$(find node_modules/@mlightcad/libredwg-web -name libredwg-web.wasm -print -quit)"
test -n "$WASM"
cp "$WASM" "$ROOT/public/dwg-engine/libredwg-web.wasm"
cp package-lock.json "$ROOT/public/dwg-engine/dependency-lock.json"
find node_modules/@mlightcad/libredwg-web -maxdepth 1 -iname '*license*' -exec cp {} "$ROOT/public/dwg-engine/" \;
