#!/usr/bin/env bash
# Rebuilds public/app/fb.js from tools/fb.src.js: one small minified file instead of the full Firebase SDK.
# Run after changing tools/fb.src.js: bash tools/build-fb.sh
set -euo pipefail
cd "$(dirname "$0")"
D="${TMPDIR:-/tmp}/nc-fb-build"
mkdir -p "$D" && cp fb.src.js "$D/"
cd "$D" && [ -d node_modules/firebase ] || npm i -s firebase@11 esbuild >/dev/null
npx esbuild fb.src.js --bundle --minify --format=esm --target=es2020 --legal-comments=none --outfile="$OLDPWD/../public/app/fb.js"
