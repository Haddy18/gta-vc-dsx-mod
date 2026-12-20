#!/usr/bin/env bash
# Build the GTA Vice City DSX bridge DLL and its helper with MinGW-w64.
set -e
cd "$(dirname "$0")"

find_tool() {
  local name="$1"
  if command -v "$name" >/dev/null 2>&1; then command -v "$name"; return; fi
  find /c/Users/"$USER"/AppData/Local/Microsoft/WinGet/Packages \
       -maxdepth 6 -name "${name}.exe" 2>/dev/null | head -1
}

if [ -n "$CC" ] && [ -x "$CC" ]; then
  :
else
  CC=$(find_tool x86_64-w64-mingw32-gcc)
fi
if [ -z "$CC" ] || [ ! -x "$CC" ]; then
  echo "MinGW-w64 gcc not found; set CC=/path/to/x86_64-w64-mingw32-gcc" >&2
  exit 1
fi

OUT="cleo/gta-vc-dsx-mod"
"$CC" -O2 -Wall -Wextra -shared -static -o "$OUT/gta_dsx_bridge.dll" \
  bridge/gta_dsx_bridge.c -Wl,--enable-stdcall-fixup
"$CC" -O2 -Wall -Wextra -static -mwindows -o "$OUT/gta-vc-dsxhelper.exe" \
  bridge/gta-vc-dsxhelper.c -lws2_32
echo "built $OUT/gta_dsx_bridge.dll and $OUT/gta-vc-dsxhelper.exe"
