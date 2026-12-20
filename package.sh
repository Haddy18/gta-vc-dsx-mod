#!/usr/bin/env bash
# Build the release zip in dist/ with the CLEO mod folder and docs.
set -e
cd "$(dirname "$0")"

VERSION="${1:-0.1.0}"
DIST="dist"
NAME="gta-vc-dsx-$VERSION"
OUT="$DIST/$NAME.zip"
STAGE="$DIST/$NAME"
MOD="cleo/gta-vc-dsx-mod"

if [ ! -f "$MOD/gta_dsx_bridge.dll" ] || [ ! -f "$MOD/gta-vc-dsxhelper.exe" ]; then
  echo "run ./build.sh first" >&2
  exit 1
fi

rm -rf "$STAGE" "$OUT"
mkdir -p "$STAGE/$MOD"
cp "$MOD/mod.json" "$MOD/index.js" "$MOD/effects.mjs" "$MOD/state.mjs" "$MOD/config.json" \
   "$MOD/gta_dsx_bridge.dll" "$MOD/gta-vc-dsxhelper.exe" "$STAGE/$MOD/"
cp README.md LICENSE "$STAGE/"

# Source zip for Nexus Mods: it quarantines archives with Windows executables.
SRC_STAGE="$DIST/$NAME-source"
SRC_OUT="$DIST/$NAME-source.zip"
rm -rf "$SRC_STAGE"
mkdir -p "$SRC_STAGE/$MOD" "$SRC_STAGE/bridge" "$SRC_STAGE/tests"
cp README.md LICENSE build.sh package.sh "$SRC_STAGE/"
cp "$MOD/mod.json" "$MOD/index.js" "$MOD/effects.mjs" "$MOD/state.mjs" "$MOD/config.json" \
   "$SRC_STAGE/$MOD/"
cp bridge/gta_dsx_bridge.c bridge/gta-vc-dsxhelper.c bridge/gta_dsx_queue.h "$SRC_STAGE/bridge/"
cp tests/effects.test.mjs "$SRC_STAGE/tests/"

python - "$STAGE" "$OUT" "$SRC_STAGE" "$SRC_OUT" <<'PY'
import os, sys, zipfile
for stage, out in zip(sys.argv[1::2], sys.argv[2::2]):
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        for root, _, files in os.walk(stage):
            for f in sorted(files):
                full = os.path.join(root, f)
                z.write(full, os.path.relpath(full, stage))
    print("built", out)
PY
