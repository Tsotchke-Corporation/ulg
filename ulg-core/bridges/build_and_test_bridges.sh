#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ULG_CORE_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
BUILD_DIR="${SCRIPT_DIR}/build"
mkdir -p "${BUILD_DIR}"

MOONLAB_ROOT="${MOONLAB_ROOT:-/Users/tyr/Desktop/quantum_simulator}"
TENSORCORE_ROOT="${TENSORCORE_ROOT:-/Users/tyr/Desktop/tensorcore}"
LIBIRREP_ROOT="${LIBIRREP_ROOT:-/Users/tyr/Desktop/libirrep}"
SBNN_ROOT="${SBNN_ROOT:-/Users/tyr/Desktop/spin_based_neural_network}"

CC="${CC:-clang}"
STRICT_CFLAGS="-std=c11 -O2 -Wall -Wextra -Werror"

echo "==> [1/4] Compiling external SbNN C11 & ULG Eshkol emitter object files..."
"${CC}" -std=c11 -O2 -Wall -Wextra \
  -I"${SBNN_ROOT}/include" \
  -c "${SBNN_ROOT}/src/neural_operator/fft.c" \
  -o "${BUILD_DIR}/sbnn_fft.o"

"${CC}" -std=c11 -O2 -Wall -Wextra \
  -I"${SBNN_ROOT}/include" \
  -c "${SBNN_ROOT}/src/neural_operator/neural_operator.c" \
  -o "${BUILD_DIR}/sbnn_neural_operator.o"

"${CC}" -std=c11 -O2 -Wall -Wextra \
  -I"${SBNN_ROOT}/include" \
  -c "${SBNN_ROOT}/src/equivariant_gnn/torque_net.c" \
  -o "${BUILD_DIR}/sbnn_torque_net.o"

"${CC}" -std=c11 -O2 -Wall -Wextra \
  -I"${SBNN_ROOT}/include" \
  -c "${SBNN_ROOT}/src/llg/llg.c" \
  -o "${BUILD_DIR}/sbnn_llg.o"

"${CC}" -std=c99 -O2 -Wall -Wextra \
  -I"${ULG_CORE_DIR}/compiler" \
  -c "${ULG_CORE_DIR}/compiler/vm_wgsl_emitter.c" \
  -o "${BUILD_DIR}/vm_wgsl_emitter.o"

"${CC}" -std=c99 -O2 -Wall -Wextra \
  -I"${ULG_CORE_DIR}/compiler" \
  -c "${ULG_CORE_DIR}/compiler/eshkol_mpm_emitter.c" \
  -o "${BUILD_DIR}/eshkol_mpm_emitter.o"

echo "==> [2/4] Compiling Phase 4 bridges & test suite with -Wall -Wextra -Werror..."
"${CC}" ${STRICT_CFLAGS} \
  -I"${SCRIPT_DIR}" \
  -I"${MOONLAB_ROOT}/src" \
  -I"${TENSORCORE_ROOT}/include" \
  -I"${LIBIRREP_ROOT}/include" \
  -c "${SCRIPT_DIR}/ulg_quantum_materials_bridge.c" \
  -o "${BUILD_DIR}/ulg_quantum_materials_bridge.o"

"${CC}" ${STRICT_CFLAGS} \
  -I"${SCRIPT_DIR}" \
  -I"${SBNN_ROOT}/include" \
  -c "${SCRIPT_DIR}/ulg_sbnn_surrogate_bridge.c" \
  -o "${BUILD_DIR}/ulg_sbnn_surrogate_bridge.o"

"${CC}" ${STRICT_CFLAGS} \
  -I"${SCRIPT_DIR}" \
  -I"${ULG_CORE_DIR}/compiler" \
  -I"${SBNN_ROOT}/include" \
  -c "${SCRIPT_DIR}/test_tsotchke_stack_bridges.c" \
  -o "${BUILD_DIR}/test_tsotchke_stack_bridges.o"

MOONLAB_LIB_DIR="${MOONLAB_LIB_DIR:-}"
if [[ -z "${MOONLAB_LIB_DIR}" ]]; then
  for cand in \
    "${MOONLAB_ROOT}/build-tensorcore" \
    "${MOONLAB_ROOT}/build" \
    "/usr/local/lib" \
    "/opt/homebrew/lib"; do
    if [[ -f "${cand}/libquantumsim.dylib" || -f "${cand}/libquantumsim.so" ]]; then
      MOONLAB_LIB_DIR="${cand}"
      break
    fi
  done
fi
if [[ -z "${MOONLAB_LIB_DIR}" ]]; then
  echo "ERROR: libquantumsim not found under ${MOONLAB_ROOT} or /usr/local/lib" >&2
  exit 1
fi

LIBOMP_RPATH_ARGS=()
if [[ -d "/opt/homebrew/opt/libomp/lib" ]]; then
  LIBOMP_RPATH_ARGS=(-Wl,-rpath,"/opt/homebrew/opt/libomp/lib")
fi

"${CC}" ${STRICT_CFLAGS} \
  "${BUILD_DIR}/test_tsotchke_stack_bridges.o" \
  "${BUILD_DIR}/ulg_quantum_materials_bridge.o" \
  "${BUILD_DIR}/ulg_sbnn_surrogate_bridge.o" \
  "${BUILD_DIR}/sbnn_fft.o" \
  "${BUILD_DIR}/sbnn_neural_operator.o" \
  "${BUILD_DIR}/sbnn_torque_net.o" \
  "${BUILD_DIR}/sbnn_llg.o" \
  "${BUILD_DIR}/vm_wgsl_emitter.o" \
  "${BUILD_DIR}/eshkol_mpm_emitter.o" \
  -L"${TENSORCORE_ROOT}/build" -Wl,-rpath,"${TENSORCORE_ROOT}/build" -ltensorcore \
  -L"${LIBIRREP_ROOT}/release/1.4.0/lib/macos-arm64" -Wl,-rpath,"${LIBIRREP_ROOT}/release/1.4.0/lib/macos-arm64" -llibirrep \
  "${MOONLAB_LIB_DIR}/libquantumsim.dylib" -Wl,-rpath,"${MOONLAB_LIB_DIR}" \
  "${LIBOMP_RPATH_ARGS[@]}" \
  -lm \
  -o "${BUILD_DIR}/test_tsotchke_stack_bridges"

echo "==> [3/4] Running live C11 Tsotchke stack integration test binary..."
"${BUILD_DIR}/test_tsotchke_stack_bridges"

echo "==> [4/4] Checking & smoke-testing ES6 browserStackBridge.js in Node..."
node --check "${SCRIPT_DIR}/browserStackBridge.js"
node --input-type=module - "${SCRIPT_DIR}/browserStackBridge.js" <<'EOF'
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

const bridgeUrl = pathToFileURL(process.argv[2]).href;
const {
  UNIFIED_MAT_ROW_BYTES,
  UNIFIED_MAT_ROW_FLOATS,
  packUnifiedMatRowFloat32,
  generateEskClosureFromQuantumMaterial,
  createBrowserStackBridge,
} = await import(bridgeUrl);

assert.equal(UNIFIED_MAT_ROW_FLOATS, 32);
assert.equal(UNIFIED_MAT_ROW_BYTES, 128);

/* 1. Direct synchronous unit check on packUnifiedMatRowFloat32 + generateEskClosureFromQuantumMaterial */
const syntheticClosure = {
  dmftQuasiparticleZ: 0.72,
  dmftIsMottInsulator: false,
  dmftSpectralDosFermi: 0.14,
  qwzChernInt: -1,
  z2Invariant: 1,
  superfluidWeightGeomEv: 0.042,
};
const rowDirect = packUnifiedMatRowFloat32(syntheticClosure);
assert.ok(rowDirect instanceof Float32Array);
assert.equal(rowDirect.length, 32);
assert.equal(rowDirect.byteLength, 128);
for (let i = 0; i < 32; i++) assert.ok(Number.isFinite(rowDirect[i]), `lane ${i} finite`);
const eskDirect = generateEskClosureFromQuantumMaterial(syntheticClosure);
assert.ok(eskDirect.includes('(define (neohookean-iso-pressure J k_vol)'));
assert.ok(eskDirect.includes('(define (tait-eos-pressure j_val stiffnessPa gamma)'));

/* 2. Full live browser/Node stack bridge: PeerCompute moonlab.wasm + tensorcore-webgpu + ulg_mpm_emitter.wasm */
const stack = await createBrowserStackBridge();
try {
  const caps = stack.capabilities();
  assert.equal(caps.moonlabWasmLoaded, true);
  assert.equal(caps.ulgMpmEmitterLoaded, true);
  assert.equal(caps.unifiedMatRowBytes, 128);

  const derived = await stack.deriveQuantumMaterial({
    hubbardUEv: 1.2,
    hoppingTEv: 1.0,
    invTempBetaInvEv: 20.0,
    qwzMassM: -1.0,
    pairingDeltaEv: 0.05,
    bzNkGrid: 32,
  });

  assert.equal(derived.matRowFloat32.byteLength, 128);
  assert.ok(derived.closure.dmftQuasiparticleZ > 0.3 && derived.closure.dmftQuasiparticleZ <= 1.0);
  assert.equal(Math.abs(derived.closure.qwzChernInt), 1);
  assert.ok(derived.closure.superfluidWeightGeomEv + 1e-9 >= derived.closure.superfluidTopoBoundEv);
  assert.ok(typeof derived.wgslSource === 'string' && derived.wgslSource.length > 20000);
  assert.ok(derived.wgslSource.includes('struct UnifiedMatRow'));
  assert.ok(derived.wgslSource.includes('fn eshkol_iso_pressure'));

  /* Live sf64 compilation check through ulg_mpm_emitter.wasm */
  const sf64 = await stack.compileClosureToWgsl(derived.closure, { precision: 'sf64' });
  assert.equal(sf64.precision, 'sf64');
  assert.ok(sf64.byteLength > 25000);

  /* Live @tsotchke/tensorcore-webgpu GEMM + Poincare distance check */
  const A = new Float32Array([1, 2, 3, 4]);
  const B = new Float32Array([5, 6, 7, 8]);
  const C = await stack.gemm(A, B, 2, 2, 2);
  assert.ok(Math.abs(C[0] - 19) < 1e-4 && Math.abs(C[1] - 22) < 1e-4);
  assert.ok(Math.abs(C[2] - 43) < 1e-4 && Math.abs(C[3] - 50) < 1e-4);
  const dH = await stack.poincareDistance(new Float32Array([0.1, 0.2]), new Float32Array([-0.2, 0.3]), 1, 2, 1.0);
  assert.ok(Number.isFinite(dH[0]) && dH[0] > 0.5);

  console.log('PASS: browserStackBridge.js live Node smoke test succeeded!');
  console.log(JSON.stringify({
    capabilities: caps,
    moonlabWasm: {
      Z: Number(derived.closure.dmftQuasiparticleZ.toFixed(6)),
      isMott: derived.closure.dmftIsMottInsulator,
      qwzChern: derived.closure.qwzChernInt,
      z2: derived.closure.z2Invariant,
      Ds_geom_eV: Number(derived.closure.superfluidWeightGeomEv.toFixed(6)),
      topoBound_eV: Number(derived.closure.superfluidTopoBoundEv.toFixed(6)),
    },
    matRowBytes: derived.matRowFloat32.byteLength,
    emittedWgslF32Bytes: derived.wgslSource.length,
    emittedWgslSf64Bytes: sf64.byteLength,
    tensorcoreGemm2x2: Array.from(C),
    tensorcorePoincareDist: Number(dH[0].toFixed(6)),
  }, null, 2));
} finally {
  stack.destroy();
}
EOF
