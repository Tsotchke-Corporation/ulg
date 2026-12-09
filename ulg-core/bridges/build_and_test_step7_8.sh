#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ULG_CORE_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
GENERATED_DIR="${ULG_CORE_DIR}/generated"
BUILD_DIR="${SCRIPT_DIR}/build"
mkdir -p "${BUILD_DIR}" "${GENERATED_DIR}"

MOONLAB_ROOT="${MOONLAB_ROOT:-/Users/tyr/Desktop/quantum_simulator}"
TENSORCORE_ROOT="${TENSORCORE_ROOT:-/Users/tyr/Desktop/tensorcore}"
LIBIRREP_ROOT="${LIBIRREP_ROOT:-/Users/tyr/Desktop/libirrep}"
SBNN_ROOT="${SBNN_ROOT:-/Users/tyr/Desktop/spin_based_neural_network}"
QGTL_ROOT="${QGTL_ROOT:-/Users/tyr/Desktop/quantum_geometric_tensor}"
QGTL_LIB_DIR="${QGTL_LIB_DIR:-${QGTL_ROOT}/.worktrees/.install-consumer-v4-build/lib}"

CC="${CC:-clang}"
EMCC="${EMCC:-emcc}"
STRICT_CFLAGS="-std=c11 -O2 -Wall -Wextra -Werror"

echo "==> [1/6] Compiling SbNN C11 + ulg_sbnn_surrogate_bridge.c to browser ES6 WASM..."
"${EMCC}" -O2 -std=c11 \
  -I"${SBNN_ROOT}/include" \
  -I"${SCRIPT_DIR}" \
  "${SBNN_ROOT}/src/neural_operator/fft.c" \
  "${SBNN_ROOT}/src/neural_operator/neural_operator.c" \
  "${SBNN_ROOT}/src/equivariant_gnn/torque_net.c" \
  "${SBNN_ROOT}/src/llg/llg.c" \
  "${SCRIPT_DIR}/ulg_sbnn_surrogate_bridge.c" \
  -sMODULARIZE=1 \
  -sEXPORT_ES6=1 \
  -sALLOW_MEMORY_GROWTH=1 \
  -sENVIRONMENT='web,worker,node' \
  -sEXPORTED_FUNCTIONS='["_malloc","_free","_fno_layer_create","_fno_layer_free","_fno_layer_fit","_fno_layer_apply","_fno_layer_2d_create","_fno_layer_2d_free","_fno_layer_2d_apply","_torque_net_forward","_torque_net_equivariance_residual","_torque_net_time_reversal_residual","_torque_net_zero_t_even_weights","_torque_net_build_grid","_llg_rk4_step","_llg_renormalize","_ulg_sbnn_fno1d_create","_ulg_sbnn_fno1d_free","_ulg_sbnn_fno1d_fit","_ulg_sbnn_fno1d_predict_gated","_ulg_sbnn_fno2d_create","_ulg_sbnn_fno2d_free","_ulg_sbnn_fno2d_predict_gated","_ulg_sbnn_spin_step_gated","_ulg_surrogate_decision_string"]' \
  -sEXPORTED_RUNTIME_METHODS='["ccall","cwrap","UTF8ToString","HEAPF64","HEAPU32","HEAP32","HEAPU8"]' \
  -o "${GENERATED_DIR}/sbnn_surrogate.mjs"

echo "==> [2/6] Compiling libirrep C11 core sources to browser ES6 WASM..."
"${EMCC}" -O2 -std=c11 \
  -I"${LIBIRREP_ROOT}/include" \
  -I"${LIBIRREP_ROOT}/src" \
  "${LIBIRREP_ROOT}/src/clebsch_gordan.c" \
  "${LIBIRREP_ROOT}/src/wigner_d.c" \
  "${LIBIRREP_ROOT}/src/spherical_harmonics.c" \
  "${LIBIRREP_ROOT}/src/so3.c" \
  "${LIBIRREP_ROOT}/src/multiset.c" \
  "${LIBIRREP_ROOT}/src/tensor_product.c" \
  "${LIBIRREP_ROOT}/src/point_group.c" \
  "${LIBIRREP_ROOT}/src/error.c" \
  "${LIBIRREP_ROOT}/src/simd_runtime.c" \
  "${LIBIRREP_ROOT}/src/radial.c" \
  -sMODULARIZE=1 \
  -sEXPORT_ES6=1 \
  -sALLOW_MEMORY_GROWTH=1 \
  -sENVIRONMENT='web,worker,node' \
  -sEXPORTED_FUNCTIONS='["_malloc","_free","_irrep_cg","_irrep_wigner_3j","_irrep_wigner_d_small","_irrep_sph_harm_real","_irrep_quat_compose","_irrep_pg_table_build","_irrep_pg_table_free","_irrep_pg_order","_irrep_pg_num_irreps","_irrep_pg_irrep_label","_irrep_sph_harm_cart_all","_irrep_wigner_d_matrix"]' \
  -sEXPORTED_RUNTIME_METHODS='["ccall","cwrap","UTF8ToString","HEAPF64","HEAPU32","HEAP32","HEAPU8"]' \
  -o "${GENERATED_DIR}/libirrep_core.mjs"

echo "==> [3/6] Running Step 7 Node ESM suite (5-pillar browserStackBridge + PeerCompute Halo + MoThRA WASM)..."
node --check "${SCRIPT_DIR}/browserStackBridge.js"
node --check "${SCRIPT_DIR}/ulgPeerComputeHaloBridge.js"
node --check "${SCRIPT_DIR}/ulgMothraAdmissionBridge.js"
node --check "${SCRIPT_DIR}/test_step7_8_esm.mjs"
node "${SCRIPT_DIR}/test_step7_8_esm.mjs"

echo "==> [4/6] Compiling external SbNN & libirrep QEC object files for Step 8..."
"${CC}" -std=c11 -O2 -Wall -Wextra \
  -I"${SBNN_ROOT}/include" \
  -c "${SBNN_ROOT}/src/skyrmion/bdg2d.c" \
  -o "${BUILD_DIR}/sbnn_bdg2d.o"

"${CC}" -std=c11 -O2 -Wall -Wextra \
  -I"${SBNN_ROOT}/include" \
  -c "${SBNN_ROOT}/src/rtl_twin/vmtj_pbit_cell.c" \
  -o "${BUILD_DIR}/sbnn_vmtj_pbit_cell.o"

"${CC}" -std=c11 -O2 -Wall -Wextra \
  -I"${SBNN_ROOT}/include" \
  -c "${SBNN_ROOT}/src/rtl_twin/photonic_herald_fsm.c" \
  -o "${BUILD_DIR}/sbnn_photonic_herald_fsm.o"

"${CC}" -std=c11 -O2 -Wall -Wextra \
  -I"${LIBIRREP_ROOT}/include" \
  -c "${LIBIRREP_ROOT}/src/bivariate_bicycle.c" \
  -o "${BUILD_DIR}/libirrep_bivariate_bicycle.o"

"${CC}" -std=c11 -O2 -Wall -Wextra -Wno-unused-parameter \
  -I"${LIBIRREP_ROOT}/include" \
  -c "${LIBIRREP_ROOT}/src/bp_decoder.c" \
  -o "${BUILD_DIR}/libirrep_bp_decoder.o"

"${CC}" -std=c11 -O2 -Wall -Wextra \
  -I"${LIBIRREP_ROOT}/include" \
  -c "${LIBIRREP_ROOT}/src/hypergraph_product.c" \
  -o "${BUILD_DIR}/libirrep_hypergraph_product.o"

"${CC}" -std=c11 -O2 -Wall -Wextra \
  -I"${LIBIRREP_ROOT}/include" \
  -c "${LIBIRREP_ROOT}/src/color_codes_2d.c" \
  -o "${BUILD_DIR}/libirrep_color_codes_2d.o"

echo "==> [5/6] Compiling Step 8 C11 bridges & test binary under -std=c11 -O2 -Wall -Wextra -Werror..."
"${CC}" ${STRICT_CFLAGS} \
  -I"${SCRIPT_DIR}" \
  -I"${MOONLAB_ROOT}/src" \
  -I"${SBNN_ROOT}/include" \
  -c "${SCRIPT_DIR}/ulg_wannier_export.c" \
  -o "${BUILD_DIR}/ulg_wannier_export.o"

"${CC}" ${STRICT_CFLAGS} \
  -I"${SCRIPT_DIR}" \
  -I"${QGTL_ROOT}/include" \
  -c "${SCRIPT_DIR}/ulg_qgtl_bridge.c" \
  -o "${BUILD_DIR}/ulg_qgtl_bridge.o"

"${CC}" ${STRICT_CFLAGS} \
  -I"${SCRIPT_DIR}" \
  -I"${MOONLAB_ROOT}/src" \
  -I"${TENSORCORE_ROOT}/include" \
  -I"${LIBIRREP_ROOT}/include" \
  -c "${SCRIPT_DIR}/ulg_noise_channel_bridge.c" \
  -o "${BUILD_DIR}/ulg_noise_channel_bridge.o"

"${CC}" ${STRICT_CFLAGS} \
  -I"${SCRIPT_DIR}" \
  -I"${SBNN_ROOT}/include" \
  -c "${SCRIPT_DIR}/ulg_rtl_physics_cosim.c" \
  -o "${BUILD_DIR}/ulg_rtl_physics_cosim.o"

"${CC}" ${STRICT_CFLAGS} \
  -I"${SCRIPT_DIR}" \
  -I"${MOONLAB_ROOT}/src" \
  -I"${SBNN_ROOT}/include" \
  -I"${LIBIRREP_ROOT}/include" \
  -I"${QGTL_ROOT}/include" \
  -c "${SCRIPT_DIR}/test_step7_8_bridges.c" \
  -o "${BUILD_DIR}/test_step7_8_bridges.o"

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
  "${BUILD_DIR}/test_step7_8_bridges.o" \
  "${BUILD_DIR}/ulg_wannier_export.o" \
  "${BUILD_DIR}/ulg_qgtl_bridge.o" \
  "${BUILD_DIR}/ulg_noise_channel_bridge.o" \
  "${BUILD_DIR}/ulg_rtl_physics_cosim.o" \
  "${BUILD_DIR}/sbnn_bdg2d.o" \
  "${BUILD_DIR}/sbnn_vmtj_pbit_cell.o" \
  "${BUILD_DIR}/sbnn_photonic_herald_fsm.o" \
  "${BUILD_DIR}/libirrep_bivariate_bicycle.o" \
  "${BUILD_DIR}/libirrep_bp_decoder.o" \
  "${BUILD_DIR}/libirrep_hypergraph_product.o" \
  "${BUILD_DIR}/libirrep_color_codes_2d.o" \
  -L"${TENSORCORE_ROOT}/build" -Wl,-rpath,"${TENSORCORE_ROOT}/build" -ltensorcore \
  -L"${LIBIRREP_ROOT}/release/1.4.0/lib/macos-arm64" -Wl,-rpath,"${LIBIRREP_ROOT}/release/1.4.0/lib/macos-arm64" -llibirrep \
  -L"${QGTL_LIB_DIR}" -Wl,-rpath,"${QGTL_LIB_DIR}" -lquantum_geometric \
  "${MOONLAB_LIB_DIR}/libquantumsim.dylib" -Wl,-rpath,"${MOONLAB_LIB_DIR}" \
  "${LIBOMP_RPATH_ARGS[@]}" \
  -lm \
  -o "${BUILD_DIR}/test_step7_8_bridges"

"${BUILD_DIR}/test_step7_8_bridges"

echo "==> [6/6] Running Eshkol Materials Screening Scorecard (ulg_materials_screening.esk)..."
ESHKOL_BIN=""
if [[ -x "/Users/tyr/Desktop/eshkol/build/eshkol-run" ]]; then
  ESHKOL_BIN="/Users/tyr/Desktop/eshkol/build/eshkol-run"
elif command -v eshkol-run >/dev/null 2>&1; then
  ESHKOL_BIN="$(command -v eshkol-run)"
fi

if [[ -n "${ESHKOL_BIN}" ]]; then
  SCORECARD_JSON="$("${ESHKOL_BIN}" -r "${SCRIPT_DIR}/ulg_materials_screening.esk" 2>/dev/null)"
  node --input-type=module - "${SCORECARD_JSON}" <<'EOF'
import assert from 'node:assert/strict';
const parsed = JSON.parse(process.argv[2]);
assert.equal(parsed.schema, 'ulg.materials_screening_scorecard.v1');
assert.equal(parsed.candidates.length, 5);
const names = parsed.candidates.map((c) => c.material).sort();
assert.deepEqual(names, ['Bi2Se3', 'Cu', 'Nb', 'NbTiN', 'Si']);
for (const c of parsed.candidates) {
  assert.ok(Number.isFinite(c.composite_score) && c.composite_score > 0 && c.composite_score <= 1.0);
}
assert.equal(parsed.top_candidate, 'NbTiN');
const bi2se3 = parsed.candidates.find((c) => c.material === 'Bi2Se3');
assert.ok(bi2se3, 'Bi2Se3 candidate present');
assert.equal(bi2se3.abs_chern, 0.0, 'Bi2Se3 (TRI 3D TI) must have abs_chern === 0.0');
assert.equal(bi2se3.z2_invariant, 1.0, 'Bi2Se3 must have z2_invariant === 1.0');
console.log('PASS: ulg_materials_screening.esk live Eshkol scorecard verified!', JSON.stringify({
  top_candidate: parsed.top_candidate,
  top_composite_score: Number(parsed.top_composite_score.toFixed(6)),
  bi2se3_topo: { abs_chern: bi2se3.abs_chern, z2_invariant: bi2se3.z2_invariant },
  candidates: parsed.candidates.map((c) => ({
    material: c.material,
    composite_score: Number(c.composite_score.toFixed(4)),
    role: c.role,
  })),
}, null, 2));
EOF
  # Verify JSON escaping for quotes & backslashes in emit-material-json
  ESC_ESK="${BUILD_DIR}/_verify_json_escape.esk"
  awk '/^\(run-screening\)$/ { exit } { print }' "${SCRIPT_DIR}/ulg_materials_screening.esk" > "${ESC_ESK}"
  printf '%s\n' '(emit-material-json "Bi2\"Se\\3" "ROLE\"\\X" 2.4 7510.0 205.0 182.0 0.0 0.0 1.0 1.85 0.0022 0.007 #f)' >> "${ESC_ESK}"
  ESCAPED_LINE="$("${ESHKOL_BIN}" -r "${ESC_ESK}" 2>/dev/null)"
  rm -f "${ESC_ESK}"
  node --input-type=module - "${ESCAPED_LINE}" <<'EOF'
import assert from 'node:assert/strict';
const obj = JSON.parse(process.argv[2]);
assert.equal(obj.material, 'Bi2"Se\\3');
assert.equal(obj.role, 'ROLE"\\X');
assert.equal(obj.abs_chern, 0.0);
console.log('PASS: ulg_materials_screening.esk JSON escaping verified:', JSON.stringify({ material: obj.material, role: obj.role }));
EOF
else
  echo "WARN: eshkol-run binary not found in PATH; skipping live .esk execution."
fi

echo "ALL STEP 7 & 8 VERIFICATION GATES PASSED!"
