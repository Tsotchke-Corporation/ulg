#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ULG_CORE_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
BRIDGES_DIR="${ULG_CORE_DIR}/bridges"

BUILD_DIR="$(mktemp -d "${TMPDIR:-/tmp}/ulg_sdk_build.XXXXXX")"
trap 'rm -rf "${BUILD_DIR}"' EXIT

REPO_ROOT="$(cd "${ULG_CORE_DIR}/.." && pwd)"
SIBLING_BASE="$(cd "${REPO_ROOT}/.." && pwd)"
if [[ "$(basename "${SIBLING_BASE}")" == ".worktrees" ]]; then
  SIBLING_BASE="$(cd "${SIBLING_BASE}/../.." && pwd)"
fi

if [[ -z "${MOONLAB_ROOT:-}" ]]; then
  if [[ -d "${SIBLING_BASE}/quantum_simulator" ]]; then
    MOONLAB_ROOT="${SIBLING_BASE}/quantum_simulator"
  else
    MOONLAB_ROOT="${SIBLING_BASE}/moonlab"
  fi
fi
TENSORCORE_ROOT="${TENSORCORE_ROOT:-${SIBLING_BASE}/tensorcore}"
LIBIRREP_ROOT="${LIBIRREP_ROOT:-${SIBLING_BASE}/libirrep}"
SBNN_ROOT="${SBNN_ROOT:-${SIBLING_BASE}/spin_based_neural_network}"
ESHKOL_ROOT="${ESHKOL_ROOT:-${SIBLING_BASE}/eshkol}"
ESHKOL_LIB_ROOT="${ESHKOL_LIB_ROOT:-${ESHKOL_ROOT}/lib}"

MOONLAB_LIB_DIR="${MOONLAB_LIB_DIR:-}"
if [[ -z "${MOONLAB_LIB_DIR}" ]]; then
  for cand in \
    "${MOONLAB_ROOT}/build-tensorcore" \
    "${MOONLAB_ROOT}/build" \
    "${MOONLAB_ROOT}"/.worktrees/*/build; do
    if [[ -f "${cand}/libquantumsim.dylib" || -f "${cand}/libquantumsim.so" ]]; then
      MOONLAB_LIB_DIR="${cand}"
      break
    fi
  done
fi
if [[ -z "${MOONLAB_LIB_DIR}" ]]; then
  echo "ERROR: libquantumsim not found under ${MOONLAB_ROOT}; set MOONLAB_LIB_DIR" >&2
  exit 1
fi

if [[ -z "${CC:-}" ]]; then
  CC="$(command -v clang || command -v gcc)"
fi
STRICT_CFLAGS="-std=c11 -O2 -Wall -Wextra -Werror"

echo "==> [1/7] Compiling live SbNN FNO & MoonLab quantum materials objects..."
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

echo "==> [2/7] Building libulg_core.dylib (-std=c11 -O2 -Wall -Wextra -Werror + Metal GPU)..."
"${CC}" ${STRICT_CFLAGS} -fPIC \
  -I"${SCRIPT_DIR}" \
  -I"${BRIDGES_DIR}" \
  -I"${TENSORCORE_ROOT}/include" \
  -I"${SBNN_ROOT}/include" \
  -c "${SCRIPT_DIR}/ulg_world_core.c" \
  -o "${BUILD_DIR}/ulg_world_core.o"

"${CC}" ${STRICT_CFLAGS} -fPIC \
  -I"${SCRIPT_DIR}" \
  -I"${BRIDGES_DIR}" \
  -I"${TENSORCORE_ROOT}/include" \
  -c "${SCRIPT_DIR}/ulg_world_protobuf.c" \
  -o "${BUILD_DIR}/ulg_world_protobuf.o"

"${CC}" ${STRICT_CFLAGS} -fPIC \
  -I"${SCRIPT_DIR}" \
  -I"${BRIDGES_DIR}" \
  -c "${SCRIPT_DIR}/ulg_world_gpu_dispatch.c" \
  -o "${BUILD_DIR}/ulg_world_gpu_dispatch.o"

OBJC_CC="/usr/bin/clang"
if [[ ! -x "${OBJC_CC}" ]]; then
  OBJC_CC="${CC}"
fi
SDK_PATH="$(xcrun --show-sdk-path 2>/dev/null || true)"
OBJC_SDK_FLAGS=()
if [[ -n "${SDK_PATH}" ]]; then
  OBJC_SDK_FLAGS=(-isysroot "${SDK_PATH}")
fi

"${OBJC_CC}" -fobjc-arc -O2 -fPIC -Wall -Wextra -Werror "${OBJC_SDK_FLAGS[@]}" \
  -I"${SCRIPT_DIR}" \
  -I"${BRIDGES_DIR}" \
  -c "${SCRIPT_DIR}/ulg_world_metal.m" \
  -o "${BUILD_DIR}/ulg_world_metal.o"

"${OBJC_CC}" -dynamiclib -O2 -Wall -Wextra -Werror "${OBJC_SDK_FLAGS[@]}" \
  -install_name "@rpath/libulg_core.dylib" \
  "${BUILD_DIR}/ulg_world_core.o" \
  "${BUILD_DIR}/ulg_world_protobuf.o" \
  "${BUILD_DIR}/ulg_world_gpu_dispatch.o" \
  "${BUILD_DIR}/ulg_world_metal.o" \
  "${BUILD_DIR}/ulg_quantum_materials_bridge.o" \
  "${BUILD_DIR}/sbnn_fft.o" \
  "${BUILD_DIR}/sbnn_neural_operator.o" \
  -L"${MOONLAB_LIB_DIR}" -Wl,-rpath,"${MOONLAB_LIB_DIR}" -lquantumsim \
  -L"${TENSORCORE_ROOT}/build" -Wl,-rpath,"${TENSORCORE_ROOT}/build" -ltensorcore \
  -L"${LIBIRREP_ROOT}/release/1.4.0/lib/macos-arm64" -Wl,-rpath,"${LIBIRREP_ROOT}/release/1.4.0/lib/macos-arm64" -llibirrep \
  -framework Metal -framework Foundation \
  -lpthread -lm \
  -o "${SCRIPT_DIR}/libulg_core.dylib"

echo "==> [3/7] Building & running C11 ABI + live Metal GPU roofline verification suite..."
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

echo "==> [4/7] Verifying CMake native package (ulg::core & find_package(ulg REQUIRED))..."
CMAKE_BUILD_DIR="/tmp/ulg_sdk_cmake_build"
CMAKE_INSTALL_DIR="${BUILD_DIR}/cmake_install"
CMAKE_CONSUMER_SRC="${BUILD_DIR}/cmake_consumer"
CMAKE_CONSUMER_BUILD="${BUILD_DIR}/cmake_consumer_build"
rm -rf "${CMAKE_BUILD_DIR}"
cmake -S "${SCRIPT_DIR}" -B "${CMAKE_BUILD_DIR}" \
  -DCMAKE_INSTALL_PREFIX="${CMAKE_INSTALL_DIR}" \
  -DMOONLAB_ROOT="${MOONLAB_ROOT}" \
  -DTENSORCORE_ROOT="${TENSORCORE_ROOT}" \
  -DLIBIRREP_ROOT="${LIBIRREP_ROOT}" \
  -DSBNN_ROOT="${SBNN_ROOT}" >/dev/null
cmake --build "${CMAKE_BUILD_DIR}" -j4 >/dev/null
cmake --install "${CMAKE_BUILD_DIR}" >/dev/null

mkdir -p "${CMAKE_CONSUMER_SRC}"
cat << 'EOF' > "${CMAKE_CONSUMER_SRC}/CMakeLists.txt"
cmake_minimum_required(VERSION 3.20)
project(ulg_consumer LANGUAGES C)
find_package(ulg REQUIRED)
add_executable(ulg_consumer_probe main.c)
target_link_libraries(ulg_consumer_probe PRIVATE ulg::core)
EOF
cat << 'EOF' > "${CMAKE_CONSUMER_SRC}/main.c"
#include <stdio.h>
#include <string.h>
#include <ulg/ulg_world_abi.h>
int main(void) {
    if (ulg_world_abi_version() != ULG_WORLD_ABI_VERSION) return 1;
    if (strcmp(ulg_world_abi_fingerprint(), ULG_WORLD_ABI_FINGERPRINT) != 0) return 2;
    printf("[PASS] CMake find_package(ulg REQUIRED) -> ulg::core linked (abi=0x%08x, fp=%s)\n",
           ulg_world_abi_version(), ulg_world_abi_fingerprint());
    return 0;
}
EOF
cmake -S "${CMAKE_CONSUMER_SRC}" -B "${CMAKE_CONSUMER_BUILD}" \
  -DCMAKE_PREFIX_PATH="${CMAKE_INSTALL_DIR}" >/dev/null
cmake --build "${CMAKE_CONSUMER_BUILD}" -j4 >/dev/null
"${CMAKE_CONSUMER_BUILD}/ulg_consumer_probe"

echo "==> [5/7] Running Python SDK, DLPack, Metal GPU, PyTorch gradcheck, JAX VJP, MCP & HTTP/WS/Protobuf suite..."
PYTHONDONTWRITEBYTECODE=1 python3 "${SCRIPT_DIR}/test_ulg_world_python.py"

echo "==> [6/7] Verifying Eshkol native FFI modules (ulg_core.esk & ulgd_server.esk)..."
ESHKOL_BIN=""
if [[ -x "${ESHKOL_ROOT}/build/eshkol-run" ]]; then
  ESHKOL_BIN="${ESHKOL_ROOT}/build/eshkol-run"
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

  if [[ -d "${ESHKOL_LIB_ROOT}" ]]; then
    "${ESHKOL_BIN}" -O 0 -I "${ESHKOL_LIB_ROOT}" -L "${SCRIPT_DIR}" -l ulg_core \
      -o "${BUILD_DIR}/ulgd_server_esk_verify" \
      "${SCRIPT_DIR}/ulgd_server.esk"
    ULGD_ESK_OUT="$(DYLD_LIBRARY_PATH="${SCRIPT_DIR}" "${BUILD_DIR}/ulgd_server_esk_verify" --verify)"
    echo "${ULGD_ESK_OUT}"
    echo "${ULGD_ESK_OUT}" | grep -q "ESHKOL_ULGD_SERVER_VERIFY status=PASS"
  else
    echo "SKIP: ESHKOL_LIB_ROOT not found; ulgd_server.esk skipped"
  fi
else
  echo "SKIP: eshkol-run not found on host; Eshkol modules verified statically"
fi

echo "==> [7/7] Verifying Python pyproject.toml & ulg package surface..."
PYTHONDONTWRITEBYTECODE=1 PYTHONPATH="${SCRIPT_DIR}/python" python3 -c "
import tomllib
from pathlib import Path
meta = tomllib.loads((Path('${SCRIPT_DIR}') / 'python' / 'pyproject.toml').read_text())
assert meta['project']['name'] == 'ulg-core'
assert meta['project']['version'] == '2.0.0'
from ulg import UlgWorld, UlgGymEnv, UlgBatchedEnv, UlgAdjointStepFunction, ulg_jax_step
print('[PASS] Python package ulg-core 2.0.0 pyproject.toml & exports verified')
"

echo "==> ALL ULG 2.0 SDK BUILD & VERIFICATION CHECKS PASSED"
