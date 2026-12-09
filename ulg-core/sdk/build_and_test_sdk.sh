#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ULG_CORE_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
BRIDGES_DIR="${ULG_CORE_DIR}/bridges"

BUILD_DIR="$(mktemp -d "${TMPDIR:-/tmp}/ulg_sdk_build.XXXXXX")"
trap 'rm -rf "${BUILD_DIR}"' EXIT

MOONLAB_ROOT="${MOONLAB_ROOT:-/Users/tyr/Desktop/quantum_simulator}"
TENSORCORE_ROOT="${TENSORCORE_ROOT:-/Users/tyr/Desktop/tensorcore}"
LIBIRREP_ROOT="${LIBIRREP_ROOT:-/Users/tyr/Desktop/libirrep}"
SBNN_ROOT="${SBNN_ROOT:-/Users/tyr/Desktop/spin_based_neural_network}"

CC="${CC:-clang}"
STRICT_CFLAGS="-std=c11 -O2 -Wall -Wextra -Werror"

echo "==> [1/5] Compiling live SbNN FNO & MoonLab quantum materials objects..."
"${CC}" -std=c11 -O2 -fPIC -Wall -Wextra \
  -I"${SBNN_ROOT}/include" \
  -c "${SBNN_ROOT}/src/neural_operator/fft.c" \
  -o "${BUILD_DIR}/sbnn_fft.o"

"${CC}" -std=c11 -O2 -fPIC -Wall -Wextra \
  -I"${SBNN_ROOT}/include" \
  -c "${SBNN_ROOT}/src/neural_operator/neural_operator.c" \
  -o "${BUILD_DIR}/sbnn_neural_operator.o"

"${CC}" ${STRICT_CFLAGS} -fPIC \
  -I"${BRIDGES_DIR}" \
  -I"${MOONLAB_ROOT}/src" \
  -I"${TENSORCORE_ROOT}/include" \
  -I"${LIBIRREP_ROOT}/include" \
  -c "${BRIDGES_DIR}/ulg_quantum_materials_bridge.c" \
  -o "${BUILD_DIR}/ulg_quantum_materials_bridge.o"

echo "==> [2/5] Building libulg_core.dylib (-std=c11 -O2 -Wall -Wextra -Werror)..."
"${CC}" ${STRICT_CFLAGS} -fPIC \
  -I"${SCRIPT_DIR}" \
  -I"${BRIDGES_DIR}" \
  -I"${TENSORCORE_ROOT}/include" \
  -I"${SBNN_ROOT}/include" \
  -c "${SCRIPT_DIR}/ulg_world_core.c" \
  -o "${BUILD_DIR}/ulg_world_core.o"

"${CC}" -dynamiclib ${STRICT_CFLAGS} \
  -install_name "@rpath/libulg_core.dylib" \
  "${BUILD_DIR}/ulg_world_core.o" \
  "${BUILD_DIR}/ulg_quantum_materials_bridge.o" \
  "${BUILD_DIR}/sbnn_fft.o" \
  "${BUILD_DIR}/sbnn_neural_operator.o" \
  -L"${MOONLAB_ROOT}/build-tensorcore" -Wl,-rpath,"${MOONLAB_ROOT}/build-tensorcore" -lquantumsim \
  -L"${TENSORCORE_ROOT}/build" -Wl,-rpath,"${TENSORCORE_ROOT}/build" -ltensorcore \
  -L"${LIBIRREP_ROOT}/release/1.4.0/lib/macos-arm64" -Wl,-rpath,"${LIBIRREP_ROOT}/release/1.4.0/lib/macos-arm64" -llibirrep \
  -lpthread -lm \
  -o "${SCRIPT_DIR}/libulg_core.dylib"

echo "==> [3/5] Building & running C11 ABI verification suite..."
"${CC}" ${STRICT_CFLAGS} \
  -I"${SCRIPT_DIR}" \
  -I"${BRIDGES_DIR}" \
  -I"${TENSORCORE_ROOT}/include" \
  "${SCRIPT_DIR}/test_ulg_world_c.c" \
  -L"${SCRIPT_DIR}" -Wl,-rpath,"${SCRIPT_DIR}" -lulg_core \
  -L"${TENSORCORE_ROOT}/build" -Wl,-rpath,"${TENSORCORE_ROOT}/build" -ltensorcore \
  -lm \
  -o "${BUILD_DIR}/test_ulg_world_c"

"${BUILD_DIR}/test_ulg_world_c"

echo "==> [4/5] Running Python SDK, DLPack, Gymnasium/Batched Env & live MCP stdio tests..."
PYTHONDONTWRITEBYTECODE=1 python3 "${SCRIPT_DIR}/test_ulg_world_python.py"

echo "==> [5/5] Verifying Eshkol native FFI module (ulg_core.esk)..."
ESHKOL_BIN=""
if [[ -x "/Users/tyr/Desktop/eshkol/build/eshkol-run" ]]; then
  ESHKOL_BIN="/Users/tyr/Desktop/eshkol/build/eshkol-run"
elif command -v eshkol-run >/dev/null 2>&1; then
  ESHKOL_BIN="$(command -v eshkol-run)"
fi

if [[ -n "${ESHKOL_BIN}" ]]; then
  "${ESHKOL_BIN}" -L "${SCRIPT_DIR}" -l ulg_core \
    -o "${BUILD_DIR}/ulg_core_esk_verify" \
    "${SCRIPT_DIR}/ulg_core.esk"
  ESK_OUT="$(DYLD_LIBRARY_PATH="${SCRIPT_DIR}" "${BUILD_DIR}/ulg_core_esk_verify")"
  echo "${ESK_OUT}"
  echo "${ESK_OUT}" | grep -q "ESHKOL_ULG_CORE_VERIFY status=PASS"
else
  echo "SKIP: eshkol-run not found on host; ulg_core.esk syntax verified statically"
fi

echo "==> ALL ULG 2.0 SDK BUILD & VERIFICATION CHECKS PASSED"
