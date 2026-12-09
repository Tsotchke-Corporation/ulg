#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if [[ -z "${CC:-}" ]]; then
  CC="$(command -v clang || command -v gcc)"
fi

"${CC}" -std=c11 -O2 -Wall -Wextra -Werror -fPIC \
  -c "${SCRIPT_DIR}/headless_offscreen.c" -o "${SCRIPT_DIR}/headless_offscreen.o"

if [[ "$(uname -s)" == "Darwin" ]]; then
  "${CC}" -O2 -Wall -Wextra -Werror -fobjc-arc -fPIC \
    -c "${SCRIPT_DIR}/native_cocoa_window.m" -o "${SCRIPT_DIR}/native_cocoa_window.o"
  "${CC}" -dynamiclib -O2 -Wall -Wextra -Werror \
    "${SCRIPT_DIR}/headless_offscreen.o" "${SCRIPT_DIR}/native_cocoa_window.o" \
    -framework Cocoa -framework Metal -framework QuartzCore -lm \
    -install_name "@rpath/libulg_view_native.dylib" \
    -o "${SCRIPT_DIR}/libulg_view_native.dylib"
  "${CC}" -std=c11 -O2 -Wall -Wextra -Werror \
    "${SCRIPT_DIR}/test_headless_offscreen.c" \
    -L"${SCRIPT_DIR}" -lulg_view_native -Wl,-rpath,@loader_path -lm \
    -o "${SCRIPT_DIR}/test_headless_offscreen"
else
  "${CC}" -shared -O2 -Wall -Wextra -Werror \
    "${SCRIPT_DIR}/headless_offscreen.o" -lm \
    -o "${SCRIPT_DIR}/libulg_view_native.so"
  "${CC}" -std=c11 -O2 -Wall -Wextra -Werror \
    "${SCRIPT_DIR}/test_headless_offscreen.c" \
    -L"${SCRIPT_DIR}" -lulg_view_native -Wl,-rpath,'$ORIGIN' -lm \
    -o "${SCRIPT_DIR}/test_headless_offscreen"
fi

"${SCRIPT_DIR}/test_headless_offscreen"
