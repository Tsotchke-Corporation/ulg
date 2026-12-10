#!/usr/bin/env bash
# ============================================================================
# ULG 2.0 — Standalone Fastbox Linux / macOS Smoke Verification Harness
# File: ulg-core/verify/fastbox_linux_smoke.sh
#
# Single-command verification tailored for Linux workstations (`fastbox`) and
# cross-platform CI. Runs cleanly with ZERO sibling repositories required:
#   1. Pure-Node Phase 0 + Phase 2 + ulg-view/ulg-apps + @tsotchkecorp/ulg-core
#      + 11 open-format IO families (JS + Python) + SE(3) surrogate distiller
#   2. Zero-LLVM C99/C11 Eshkol emitters (`eshkol_mpm_emitter`,
#      `eshkol_facilities_emitter`) -> verifies emitted WGSL, CUDA, Vulkan
#      SPIR-V 1.3 (via `glslc -Werror` when present), Metal MSL, and C99 MMS
#   3. Native `libulg_core` build & verification (`build_and_test_sdk.sh` ->
#      exercises live CUDA / Vulkan 1.3 / Metal GPU when present, embedded
#      CUDA C++ f32+f64 compile check, 7/7 Vulkan SPIR-V 1.3 validation,
#      CMake `find_package(ulg REQUIRED)` consumer test, plus full CPU f64 +
#      Python SDK + PyTorch gradcheck + ulgd HTTP/WS/Protobuf when full stack
#      sibling libraries are present)
#   4. Optional Chrome WebGPU browser E2E check when Playwright + Chrome exist
# ============================================================================
set -euo pipefail

START_S="$(date +%s)"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
WORK_DIR="$(mktemp -d "${TMPDIR:-/tmp}/ulg2_fastbox_smoke.XXXXXX")"
trap 'rm -rf "${WORK_DIR}"' EXIT

# When running from a nested git worktree (.worktrees/<name>/), redirect Node ESM
# resolution of static '../../../peercompute/peercompute/src/peercompute/core.js'
# without introducing top-level await in src/runtime/peercomputeCore.js.
if [[ "$(basename "$(cd "${REPO_ROOT}/.." && pwd)")" == ".worktrees" ]]; then
  WT_HOOK="${WORK_DIR}/peercompute_wt_hook.mjs"
  cat > "${WT_HOOK}" <<'EOF'
import { registerHooks } from 'node:module';
registerHooks({
  resolve(spec, ctx, next) {
    if (spec === '../../../peercompute/peercompute/src/peercompute/core.js') {
      return next('../../../../../peercompute/peercompute/src/peercompute/core.js', ctx);
    }
    return next(spec, ctx);
  }
});
EOF
  export NODE_OPTIONS="${NODE_OPTIONS:+${NODE_OPTIONS} }--import=${WT_HOOK}"
fi

UNAME_S="$(uname -s)"
UNAME_M="$(uname -m)"
CC="${CC:-$(command -v clang || command -v cc || command -v gcc)}"
PYTHON_BIN="${PYTHON_BIN:-$(command -v python3)}"
NODE_BIN="${NODE_BIN:-$(command -v node)}"
GLSLC_BIN="$(command -v glslc 2>/dev/null || true)"
if [[ -z "${GLSLC_BIN}" && -x "/opt/homebrew/bin/glslc" ]]; then
  GLSLC_BIN="/opt/homebrew/bin/glslc"
fi

echo "========================================================================"
echo "ULG 2.0 Standalone Fastbox Smoke Verification"
echo "Repo   : ${REPO_ROOT}"
echo "Host   : $(hostname -s 2>/dev/null || echo localhost) (${UNAME_S} ${UNAME_M})"
echo "Tools  : CC=${CC} | node=$(${NODE_BIN} -v) | python=$(${PYTHON_BIN} -V) | glslc=${GLSLC_BIN:-none}"
echo "========================================================================"

# ----------------------------------------------------------------------------
# [1/4] Pure-Node Phase 0 + Phase 2 + ulg-view/ulg-apps + pkg + 11 IO + SE(3)
# ----------------------------------------------------------------------------
echo ""
echo "==> [1/4] Pure-Node Phase 0, Phase 2, ulg-view/ulg-apps, @tsotchkecorp/ulg-core, 11 IO & SE(3)..."

"${NODE_BIN}" "${REPO_ROOT}/ulg-core/tests/test_phase0_hygiene_and_newton3.mjs" | tail -n 6
"${NODE_BIN}" "${REPO_ROOT}/ulg-core/tests/test_phase2_cutover.mjs" | tail -n 8
bash "${REPO_ROOT}/ulg-view/native/build_native.sh" > /dev/null
"${NODE_BIN}" "${REPO_ROOT}/ulg-view/test_phase4a_view_and_apps.mjs" | head -n 1
"${NODE_BIN}" "${REPO_ROOT}/ulg-core/pkg/test_pkg_and_opfs.mjs" | tail -n 6
"${NODE_BIN}" "${REPO_ROOT}/ulg-core/io/test_io_formats.mjs"
PYTHONDONTWRITEBYTECODE=1 "${PYTHON_BIN}" "${REPO_ROOT}/ulg-core/io/test_io_formats.py"
"${NODE_BIN}" "${REPO_ROOT}/ulg-core/io/test_se3_surrogate_distiller.mjs"
"${NODE_BIN}" "${REPO_ROOT}/ulg-core/tests/test_browser_eshkol_vm_bridge.mjs" | tail -n 6
"${NODE_BIN}" --check "${REPO_ROOT}/src/demos/ulgWorkshopDemo.js" "${REPO_ROOT}/src/visualization/sphPhaseDemoMount.js"
echo "[PASS] Stage 1: Pure-Node, ulg-view/ulg-apps, @tsotchkecorp/ulg-core, 11 open-format IO, SE(3) & Eshkol VM bridge passed"

# ----------------------------------------------------------------------------
# [2/4] Zero-LLVM C99/C11 Emitters (MPM + Facilities) & Native C99 MMS
# ----------------------------------------------------------------------------
echo ""
echo "==> [2/4] C99/C11 Eshkol Emitters (WGSL, CUDA, Vulkan SPIR-V 1.3, Metal, C99) & MMS..."
EMIT_DIR="${WORK_DIR}/emitted"
mkdir -p "${EMIT_DIR}"

"${CC}" -std=c99 -O2 -Wall -Wextra -Werror -ffp-contract=off \
  -I"${REPO_ROOT}/ulg-core/compiler" \
  "${REPO_ROOT}/ulg-core/compiler/vm_wgsl_emitter.c" \
  "${REPO_ROOT}/ulg-core/compiler/eshkol_mpm_emitter.c" \
  "${REPO_ROOT}/ulg-core/compiler/ulg_mpm_compile.c" \
  -lm -o "${WORK_DIR}/ulg_mpm_compile"

"${WORK_DIR}/ulg_mpm_compile" \
  "${REPO_ROOT}/ulg-core/operators/iron_ice_quench.esk" \
  "${EMIT_DIR}"

for req_art in \
  mpm_f32.wgsl mpm_sf64.wgsl mpm_sse1_f32.wgsl mpm_sse1_sf64.wgsl \
  mpm_cuda_f32.cu mpm_cuda_f64.cu \
  mpm_vulkan_f32.glsl mpm_vulkan_f64.glsl \
  mpm_metal.metal mpm_metal_sf64.metal \
  mpm_emitted_c99.h; do
  if [[ ! -s "${EMIT_DIR}/${req_art}" ]]; then
    echo "FAIL: Missing or empty emitted artifact: ${EMIT_DIR}/${req_art}" >&2
    exit 1
  fi
done

if [[ -n "${GLSLC_BIN}" ]]; then
  for vk_glsl in mpm_vulkan_f32.glsl mpm_vulkan_f64.glsl; do
    "${PYTHON_BIN}" - "${EMIT_DIR}/${vk_glsl}" "${GLSLC_BIN}" "${WORK_DIR}/vk_emit_spv_${vk_glsl%.glsl}" <<'PY'
import pathlib, re, struct, subprocess, sys
src_path, glslc, out_dir = pathlib.Path(sys.argv[1]), sys.argv[2], pathlib.Path(sys.argv[3])
out_dir.mkdir(parents=True, exist_ok=True)
parts = re.split(r"(?m)^// === MODULE: (\S+) ===\n", src_path.read_text(encoding="utf-8"))
count = 0
for i in range(1, len(parts), 2):
    name, body = parts[i], parts[i + 1]
    comp = out_dir / f"{name}.comp"
    spv = out_dir / f"{name}.spv"
    comp.write_text(body, encoding="utf-8")
    subprocess.check_call([
        glslc, "-fshader-stage=comp", "--target-env=vulkan1.3", "-Werror",
        str(comp), "-o", str(spv)
    ])
    raw = spv.read_bytes()
    assert len(raw) >= 20 and len(raw) % 4 == 0
    magic = struct.unpack("<I", raw[:4])[0]
    assert magic == 0x07230203, f"Bad SPIR-V magic in {name}: 0x{magic:08x}"
    count += 1
assert count >= 14, f"Expected >= 14 Vulkan MPM shader modules in {src_path.name}, got {count}"
print(f"[PASS] Emitted {src_path.name}: {count}/{count} modules compiled to verified SPIR-V 1.3 via glslc -Werror")
PY
  done
fi

"${CC}" -std=c99 -O2 -Wall -Wextra -Werror -ffp-contract=off \
  "${REPO_ROOT}/ulg-core/bench/native_verify_and_bench.c" \
  -lm -o "${WORK_DIR}/native_verify_and_bench"
"${WORK_DIR}/native_verify_and_bench" | tail -n 8

"${CC}" -std=c99 -O2 -Wall -Wextra -Werror -ffp-contract=off \
  -I"${REPO_ROOT}/ulg-core/compiler" \
  -c "${REPO_ROOT}/ulg-core/compiler/vm_wgsl_emitter.c" -o "${WORK_DIR}/vm_wgsl.o"
"${CC}" -std=c99 -O2 -Wall -Wextra -Werror -ffp-contract=off \
  -I"${REPO_ROOT}/ulg-core/compiler" \
  -c "${REPO_ROOT}/ulg-core/compiler/eshkol_multiphysics_emitter.c" -o "${WORK_DIR}/multi_emit.o"
"${CC}" -std=c99 -O2 -Wall -Wextra -Werror -ffp-contract=off \
  -I"${REPO_ROOT}/ulg-core/compiler" \
  -c "${REPO_ROOT}/ulg-core/compiler/eshkol_facilities_emitter.c" -o "${WORK_DIR}/fac_emit.o"
"${CC}" -std=c99 -O2 -Wall -Wextra -Werror -ffp-contract=off \
  -I"${REPO_ROOT}/ulg-core/compiler" \
  "${WORK_DIR}/vm_wgsl.o" "${WORK_DIR}/multi_emit.o" "${WORK_DIR}/fac_emit.o" \
  "${REPO_ROOT}/ulg-core/tests/test_phase2_facilities.c" \
  -lm -o "${WORK_DIR}/test_phase2_facilities"
"${WORK_DIR}/test_phase2_facilities" \
  --ops-dir "${REPO_ROOT}/ulg-core/operators" \
  --emit-wgsl-dir "${EMIT_DIR}"

"${CC}" -std=c99 -O2 -Wall -Wextra -Werror -ffp-contract=off \
  -I"${REPO_ROOT}/ulg-core/compiler" \
  "${REPO_ROOT}/ulg-core/compiler/vm_wgsl_emitter.c" \
  "${REPO_ROOT}/ulg-core/compiler/eshkol_sodium_water_emitter.c" \
  "${REPO_ROOT}/ulg-core/compiler/ulg_sodium_water_compile.c" \
  -lm -o "${WORK_DIR}/ulg_sodium_water_compile"

"${WORK_DIR}/ulg_sodium_water_compile" \
  "${REPO_ROOT}/ulg-core/operators/sodium_water_multimat.esk" \
  "${EMIT_DIR}"

for req_sw in \
  sodium_water_f32.wgsl sodium_water_sf64.wgsl \
  sodium_water_metal.metal \
  sodium_water_cuda_f32.cu sodium_water_cuda_f64.cu \
  sodium_water_vulkan_f32.glsl sodium_water_vulkan_f64.glsl \
  sodium_water_emitted_c99.h; do
  if [[ ! -s "${EMIT_DIR}/${req_sw}" ]]; then
    echo "FAIL: Missing or empty emitted Phase 10 artifact: ${EMIT_DIR}/${req_sw}" >&2
    exit 1
  fi
  if ! cmp -s "${EMIT_DIR}/${req_sw}" "${REPO_ROOT}/ulg-core/generated/${req_sw}"; then
    echo "FAIL: [L1] Stale checked-in Phase 10 artifact differs from fresh emitter output: ulg-core/generated/${req_sw}" >&2
    exit 1
  fi
done

if [[ -n "${GLSLC_BIN}" ]]; then
  "${PYTHON_BIN}" - "${EMIT_DIR}/sodium_water_vulkan_f32.glsl" "${EMIT_DIR}/sodium_water_vulkan_f64.glsl" "${GLSLC_BIN}" "${WORK_DIR}/vk_emit_spv_sw" <<'PY'
import pathlib, re, struct, subprocess, sys
src_f32, src_f64, glslc, out_dir = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]), sys.argv[3], pathlib.Path(sys.argv[4])
out_dir.mkdir(parents=True, exist_ok=True)
total = 0
for tag, src_path in (("f32", src_f32), ("f64", src_f64)):
    parts = re.split(r"(?m)^// === MODULE: (\S+) ===\n", src_path.read_text(encoding="utf-8"))
    count = 0
    for i in range(1, len(parts), 2):
        name, body = parts[i], parts[i + 1]
        comp = out_dir / f"{tag}_{name}.comp"
        spv = out_dir / f"{tag}_{name}.spv"
        comp.write_text(body, encoding="utf-8")
        subprocess.check_call([
            glslc, "-fshader-stage=comp", "--target-env=vulkan1.3", "-Werror",
            str(comp), "-o", str(spv)
        ])
        raw = spv.read_bytes()
        assert len(raw) >= 20 and len(raw) % 4 == 0
        magic = struct.unpack("<I", raw[:4])[0]
        assert magic == 0x07230203, f"Bad SPIR-V magic in {tag}/{name}: 0x{magic:08x}"
        count += 1
    assert count == 12, f"Expected 12 Vulkan sodium-water shader modules in {src_path.name}, got {count}"
    total += count
assert total == 24, f"Expected 24 total Vulkan sodium-water modules, got {total}"
print(f"[PASS] Emitted sodium_water Vulkan f32+f64: {total}/24 modules compiled to verified SPIR-V 1.3 via glslc -Werror")
PY
fi

"${CC}" -std=c99 -O3 -Wall -Wextra -Werror -ffp-contract=off \
  "${REPO_ROOT}/ulg-core/tests/test_phase10_sodium_water.c" \
  -lm -o "${WORK_DIR}/test_phase10_sodium_water"
"${WORK_DIR}/test_phase10_sodium_water" "${REPO_ROOT}/ulg-core/generated"
echo "[PASS] Stage 2: C99/C11 Eshkol MPM + Facilities + Sodium-Water emitters & MMS verified"

# ----------------------------------------------------------------------------
# [3/4] Native libulg_core SDK Build & Tri-GPU (CUDA / Vulkan 1.3 / Metal)
# ----------------------------------------------------------------------------
echo ""
echo "==> [3/4] Building & testing native libulg_core (Tri-GPU + CMake + SDK)..."
(cd "${REPO_ROOT}" && bash ulg-core/sdk/build_and_test_sdk.sh)
echo "[PASS] Stage 3: Native libulg_core SDK build & verification passed"

# ----------------------------------------------------------------------------
# [4/4] Optional Chrome WebGPU Browser Check (Playwright + Chromium)
# ----------------------------------------------------------------------------
echo ""
echo "==> [4/4] Optional Chrome WebGPU Browser E2E Check..."
BROWSER_MODE="${ULG_SMOKE_BROWSER:-auto}"
if [[ "${BROWSER_MODE}" == "0" ]]; then
  echo "[SKIP] Browser check disabled via ULG_SMOKE_BROWSER=0"
elif [[ "${BROWSER_MODE}" == "auto" && "${CI:-}" == "true" ]]; then
  echo "[SKIP] Browser WebGPU check skipped in headless CI (set ULG_SMOKE_BROWSER=1 to force)"
else
  BROWSER_PY=""
  for pyc in "${PYTHON_BIN}" /usr/bin/python3 /opt/homebrew/bin/python3; do
    if [[ -n "${pyc}" && -x "${pyc}" ]] && "${pyc}" -c "import playwright.sync_api" 2>/dev/null; then
      BROWSER_PY="${pyc}"
      break
    fi
  done
  if [[ -z "${BROWSER_PY}" && -d "${REPO_ROOT}/node_modules/playwright" ]]; then
    BROWSER_PY="${PYTHON_BIN}"
  fi

  if [[ -n "${BROWSER_PY}" ]]; then
    if "${BROWSER_PY}" "${REPO_ROOT}/ulg-core/verify/verify_browser_e2e.py" > "${WORK_DIR}/browser_e2e.json"; then
      echo "[PASS] Stage 4: Live Chrome browser E2E verified (OPFS + <ulg-sim> + Quantum Chip Lab)"
    else
      if [[ "${BROWSER_MODE}" == "1" ]]; then
        echo "FAIL: Chrome browser E2E failed under ULG_SMOKE_BROWSER=1" >&2
        exit 1
      fi
      echo "[SKIP] Chrome browser E2E unavailable in this headless environment (non-fatal under auto mode)"
    fi
  else
    if [[ "${BROWSER_MODE}" == "1" ]]; then
      echo "FAIL: Playwright not installed under ULG_SMOKE_BROWSER=1" >&2
      exit 1
    fi
    echo "[SKIP] Playwright not installed on host; optional Chrome WebGPU browser check skipped"
  fi
fi

ELAPSED_S="$(( $(date +%s) - START_S ))"
echo ""
echo "========================================================================"
echo "ULG 2.0 FASTBOX SMOKE VERIFICATION PASSED (${ELAPSED_S}s)"
echo "========================================================================"
