#!/bin/sh
# Cuts Noto Serif TC down to the Han glyphs the app draws (assets/fonts/han-glyphs.json): the ten
# stems, the twelve branches and the Tử Vi chart title. The full fonts are about 9.5 MB per weight.
# Needs pyftsubset (pip install fonttools) and the devDependency @expo-google-fonts/noto-serif-tc.
# Run again after adding a Han glyph to the app: `npm run fonts:han`.
set -eu
cd "$(dirname "$0")/.."
SRC=node_modules/@expo-google-fonts/noto-serif-tc
GLYPHS=$(node -p "require('./assets/fonts/han-glyphs.json').glyphs")
for cut in 400Regular 700Bold; do
  pyftsubset "$SRC/$cut/NotoSerifTC_$cut.ttf" \
    --text="$GLYPHS" \
    --layout-features='*' \
    --output-file="assets/fonts/NotoSerifTC-Han_$cut.ttf"
done
cp "$SRC/LICENSE_FONT" assets/fonts/NotoSerifTC-OFL.txt
ls -l assets/fonts/*.ttf
