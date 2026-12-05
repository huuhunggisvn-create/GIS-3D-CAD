#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
cd "$TMP"
npm init -y >/dev/null
npm install --save-exact @mlightcad/libredwg-web@0.9.8 esbuild@0.25.12 playwright-core@1.56.1
mkdir -p "$ROOT/public/dwg-engine"
cp "$ROOT/scripts/gis-dwg-worker.mjs" ./worker.mjs
./node_modules/.bin/esbuild worker.mjs --bundle --format=esm --platform=browser --target=es2022 --external:node:* --external:fs --external:path --external:module --outfile="$ROOT/public/dwg-engine/worker.js"
WASM="$(find node_modules/@mlightcad/libredwg-web -name libredwg-web.wasm -print -quit)"
test -n "$WASM"
test -s "$WASM"
node -e 'const fs=require("fs");const b=fs.readFileSync(process.argv[1]);if(!WebAssembly.validate(b))throw Error("Invalid LibreDWG WASM");console.log("LibreDWG WASM:",b.length,"bytes")' "$WASM"
cp "$WASM" "$ROOT/public/dwg-engine/libredwg-web.wasm"
# Real public upstream DWG regression fixture, pinned to an immutable revision.
curl --fail --location --retry 3 --silent --show-error "https://raw.githubusercontent.com/mlightcad/libredwg-web/a171f6ac09b6c5704cbb9f7fc4df7ed660c721af/bindings/javascript/test/fixtures/leader_2007.dwg" -o "$TMP/fixture.dwg"
cp "$ROOT/scripts/test-gis-dwg-browser.mjs" "$TMP/test-gis-dwg-browser.mjs"
node "$TMP/test-gis-dwg-browser.mjs" "$ROOT/public/dwg-engine" "$TMP/fixture.dwg"
cp package-lock.json "$ROOT/public/dwg-engine/dependency-lock.json"
find node_modules/@mlightcad/libredwg-web -maxdepth 1 -iname '*license*' -exec cp {} "$ROOT/public/dwg-engine/" \;
