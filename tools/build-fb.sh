#!/usr/bin/env bash
# Rebuilds the bundled scripts from tools/:
#   tools/fb.src.js        -> public/app/fb.js (Firebase, one small minified file)
#   tools/studio-ai.src.js -> public/studio-ai/studio-ai.js (photo background removal, loaded only in the studio)
# Run after changing either source: bash tools/build-fb.sh
set -euo pipefail
cd "$(dirname "$0")"
D="${TMPDIR:-/tmp}/nc-fb-build"
mkdir -p "$D" && cp fb.src.js studio-ai.src.js "$D/"
cd "$D" && [ -d node_modules/@mediapipe/tasks-vision ] || npm i -s firebase@11 esbuild @mediapipe/tasks-vision@1.5 >/dev/null
OUT="$OLDPWD/../public"
npx esbuild fb.src.js --bundle --minify --format=esm --target=es2020 --legal-comments=none --outfile="$OUT/app/fb.js"
npx esbuild studio-ai.src.js --bundle --minify --format=esm --target=es2020 --legal-comments=none --outfile="$OUT/studio-ai/studio-ai.js"
