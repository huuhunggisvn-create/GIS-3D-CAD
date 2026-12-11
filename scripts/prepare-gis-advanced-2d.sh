#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
cp -r "$ROOT/scripts/gis-advanced-2d/." "$TMP/"
cd "$TMP"
npm install --ignore-scripts
mkdir -p public/assets public/fonts
cp node_modules/@mlightcad/libredwg-converter/dist/libredwg-parser-worker.js public/assets/
cp node_modules/@mlightcad/libredwg-converter/dist/libredwg-web.wasm public/assets/
cp node_modules/@mlightcad/cad-simple-viewer/dist/mtext-renderer-worker.js public/assets/
# Redistributable OFL Korean/Latin substitute; do not copy unlicensed commercial SHX.
FONTROOT="https://raw.githubusercontent.com/notofonts/noto-cjk/f8d157532fbfaeda587e826d4cd5b21a49186f7c/Sans"
curl --fail --location --retry 3 --silent --show-error "$FONTROOT/OTF/Korean/NotoSansCJKkr-Regular.otf" -o public/fonts/NotoSansCJKkr-Regular.otf
curl --fail --location --retry 3 --silent --show-error "$FONTROOT/LICENSE" -o public/fonts/OFL.txt
# Independent static TrueType face for PDF text. Preserve the existing CAD vector font.
PDF_FONT_ROOT="https://raw.githubusercontent.com/google/fonts/4efc2774c63917927efe769ca845def6bd6debae/ofl/notosanskr"
curl --fail --location --retry 3 --silent --show-error "$PDF_FONT_ROOT/NotoSansKR%5Bwght%5D.ttf" -o "$TMP/pdf-variable.ttf"
curl --fail --location --retry 3 --silent --show-error "$PDF_FONT_ROOT/OFL.txt" -o public/fonts/OFL-PDF.txt
python3 -m venv "$TMP/font-venv"
"$TMP/font-venv/bin/pip" install fonttools==4.61.1
"$TMP/font-venv/bin/python" - "$TMP/pdf-variable.ttf" public/fonts/NotoSansKR-PDF-Regular.ttf <<'PY'
import sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
font=instantiateVariableFont(TTFont(sys.argv[1]), {"wght":400}, inplace=True)
assert "glyf" in font and "fvar" not in font and "CFF " not in font
cmap=font.getBestCmap()
for c in "Tiếng Việt Đường kính Dung sai 한국어 가공 도면 Ø ±":
    if c != " ": assert ord(c) in cmap, repr(c)
font.save(sys.argv[2])
PY
node -e 'const fs=require("fs");fs.writeFileSync("public/fonts/fonts.json",JSON.stringify([{file:"NotoSansCJKkr-Regular.otf",name:["Noto Sans CJK KR","NotoSansCJKkr-Regular.otf","Noto Sans KR","Arial","arial","simplex","txt","romans","simsun","hztxt","amgdt","standard","Malgun Gothic","Malgun Gothic Light","malgunsl","malgunsl.ttf","GOTHIC","gothic.shx","romand","romand.shx","Gulim","gulim","Batang","batang"],type:"mesh"}]))'
cp package-lock.json public/dependency-lock.json
./node_modules/.bin/vite build --base ./ --outDir "$ROOT/public/gis-2d"
curl --fail --location --retry 3 --silent --show-error "https://raw.githubusercontent.com/mlightcad/libredwg-web/a171f6ac09b6c5704cbb9f7fc4df7ed660c721af/bindings/javascript/test/fixtures/leader_2007.dwg" -o "$TMP/fixture.dwg"
curl --fail --location --retry 3 --silent --show-error "https://raw.githubusercontent.com/LibreDWG/libredwg/69d63b790c951c2501da08a2c5e221c92b6550c8/test/test-data/2007/Line.dwg" -o "$TMP/valid.dwg"
node smoke.mjs "$ROOT/public/gis-2d" "$TMP/fixture.dwg" "$TMP/valid.dwg"
