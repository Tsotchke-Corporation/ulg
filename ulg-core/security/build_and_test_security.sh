#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BUILD_DIR="${SCRIPT_DIR}/build"
mkdir -p "${BUILD_DIR}"

REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
SIBLING_BASE="$(cd "${REPO_ROOT}/.." && pwd)"
if [[ "$(basename "${SIBLING_BASE}")" == ".worktrees" ]]; then
  SIBLING_BASE="$(cd "${SIBLING_BASE}/../.." && pwd)"
fi

ESHKOL_ROOT="${ESHKOL_ROOT:-${SIBLING_BASE}/eshkol}"
TENSORCORE_ROOT="${TENSORCORE_ROOT:-${SIBLING_BASE}/tensorcore}"
if [[ -z "${MOONLAB_ROOT:-}" ]]; then
  if [[ -d "${SIBLING_BASE}/quantum_simulator" ]]; then
    MOONLAB_ROOT="${SIBLING_BASE}/quantum_simulator"
  else
    MOONLAB_ROOT="${SIBLING_BASE}/moonlab"
  fi
fi
SBNN_ROOT="${SBNN_ROOT:-${SIBLING_BASE}/spin_based_neural_network}"

if [[ -z "${CC:-}" ]]; then
  CC="$(command -v clang || command -v gcc)"
fi
if [[ -z "${CXX:-}" ]]; then
  CXX="$(command -v clang++ || command -v g++)"
fi
STRICT_CFLAGS="-std=c11 -O2 -Wall -Wextra -Werror"

echo "==> [1/4] Compiling Eshkol process-local capability_policy.cpp..."
"${CXX}" -std=c++17 -O2 -fPIC -Wall -Wextra \
  -c "${ESHKOL_ROOT}/lib/core/capability_policy.cpp" \
  -o "${BUILD_DIR}/capability_policy.o"

echo "==> [2/4] Compiling ulg_capsule_security.c (-std=c11 -Wall -Wextra -Werror)..."
"${CC}" ${STRICT_CFLAGS} -fPIC \
  -I"${SCRIPT_DIR}" \
  -I"${TENSORCORE_ROOT}/include" \
  -I"${MOONLAB_ROOT}/src" \
  -c "${SCRIPT_DIR}/ulg_capsule_security.c" \
  -o "${BUILD_DIR}/ulg_capsule_security.o"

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

if [[ "$(uname -s)" == "Darwin" ]]; then
  echo "==> [3/4] Linking libulg_capsule_security.dylib against MoonLab libquantumsim (${MOONLAB_LIB_DIR}) + Eshkol capability_policy..."
  "${CXX}" -dynamiclib \
    -install_name "@rpath/libulg_capsule_security.dylib" \
    "${BUILD_DIR}/ulg_capsule_security.o" \
    "${BUILD_DIR}/capability_policy.o" \
    -L"${MOONLAB_LIB_DIR}" \
    -Wl,-rpath,"${MOONLAB_LIB_DIR}" \
    -lquantumsim \
    -o "${SCRIPT_DIR}/libulg_capsule_security.dylib"
else
  echo "==> [3/4] Linking libulg_capsule_security.so against MoonLab libquantumsim (${MOONLAB_LIB_DIR}) + Eshkol capability_policy..."
  "${CXX}" -shared \
    "${BUILD_DIR}/ulg_capsule_security.o" \
    "${BUILD_DIR}/capability_policy.o" \
    -L"${MOONLAB_LIB_DIR}" \
    -Wl,-rpath,"${MOONLAB_LIB_DIR}" \
    -lquantumsim \
    -o "${SCRIPT_DIR}/libulg_capsule_security.so"
fi

echo "==> [4/4] Building & running test_capsule_security (-std=c11 -Wall -Wextra -Werror)..."
"${CC}" ${STRICT_CFLAGS} \
  -I"${SCRIPT_DIR}" \
  -I"${TENSORCORE_ROOT}/include" \
  -I"${MOONLAB_ROOT}/src" \
  "${SCRIPT_DIR}/test_capsule_security.c" \
  -L"${SCRIPT_DIR}" -Wl,-rpath,"${SCRIPT_DIR}" -lulg_capsule_security \
  -L"${MOONLAB_LIB_DIR}" -Wl,-rpath,"${MOONLAB_LIB_DIR}" -lquantumsim \
  -o "${SCRIPT_DIR}/test_capsule_security"

"${SCRIPT_DIR}/test_capsule_security"
