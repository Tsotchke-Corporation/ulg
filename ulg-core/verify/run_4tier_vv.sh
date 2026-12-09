#!/usr/bin/env bash
# ============================================================================
# ULG 2.0 — 4-Tier ICC Verification & Validation (V&V) Harness
# File: ulg-core/verify/run_4tier_vv.sh
#
# Executes all 4 verification tiers and emits ICC-compliant receipts:
#   Tier 1: Method of Manufactured Solutions (MMS) Convergence
#           - C99 MLS-MPM spatial/temporal convergence (p1, p2)
#           - Scalar Pressure-Space Geometric MG-PCG O(h^2) MMS (16^3/32^3/64^3)
#           - Eshkol Symbolic AD exactness (Tait EOS, Neo-Hookean, IPC barrier, PZ81 LDA)
#   Tier 2: Conservation, Symplectic & Physical Invariant Checks
#           - Emits `physics_claim` JSONL + ICC JSON receipts covering:
#             * 40-OOM orbital full-state sf64 + 600-substep iron-ice quench |dE|/E0
#             * Implicit thermal PCG Cu/Ag/Diamond (Fo up to 558.9) DMP & energy
#             * Adaptive split/merge representative sampling (|dM|/M0, |dP|, |dE|/E0)
#             * IPC-PPF zero-CAS contact (|dP|, |dL|, ERR_CAPACITY)
#             * DEC Maxwell/MHD d^2=0 (|div B|, mu_r=5000) + 3D FFT Biot-Savart
#             * 9-limb exact ledger 100,000-writer 0-ULP sum & non-destructive peek
#             * Studio Tier-0 opt-in SSE1 adapter (0 readbacks, 0 GPU errors)
#   Tier 3: Cross-Backend Determinism, Multi-Target Compilation & SHA-256 Checkpoints
#           - Emits `Checkpoint` SHA-256 receipts via live TensorCore `tc_buffer_sha256`
#             in `libulg_core.dylib`, WASM 5-target parity (WGSL/SSE1/Metal/CUDA/Vulkan),
#             Native Metal f32+sf64 parity, PeerCompute Halo + MoThRA WASM admission
#   Tier 4: Offline Scientific Calibration & ICC Numeric Baseline Capture
#           - 4-component Dirac-KS (H, He, Cu) + live TensorCore/libirrep SCF PW-DFT (Si, Cu)
#           - Hardware co-design bridges (Wannier90+SbNN BdG, QGTL Chern/QFI,
#             MoonLab Lindblad->libirrep BB72 QEC, RTL-thermal co-sim, Eshkol scorecard)
#           - Emits ICC numeric-baseline tensor JSON (`ulg2_vv_numeric_baseline.json`)
#             and provenance-complete receipt JSONs ready for `codebase_receipt_validate`
# ============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ULG_WT="$(cd "$SCRIPT_DIR/../.." && pwd)"
OUT_DIR="${ULG_VV_OUT_DIR:-$ULG_WT/ulg-core/verify/receipts}"
mkdir -p "$OUT_DIR"

GIT_SHA="$(git -C "$ULG_WT" rev-parse HEAD 2>/dev/null || echo unknown)"
NODE_HOST="$(hostname -s 2>/dev/null || echo localhost)"
PLATFORM="$(uname -sm)"
TS_UTC="$(date -u +%Y-%m-%dT%H:%M:%SZ)"

echo "========================================================================"
echo "ULG 2.0 4-Tier ICC Verification & Validation Suite"
echo "Worktree : $ULG_WT"
echo "Git HEAD : $GIT_SHA"
echo "Host     : $NODE_HOST ($PLATFORM)"
echo "Receipts : $OUT_DIR"
echo "========================================================================"

# ----------------------------------------------------------------------------
# TIER 1: Method of Manufactured Solutions (MMS) & Symbolic AD
# ----------------------------------------------------------------------------
echo ""
echo "[TIER 1] MMS Convergence & Symbolic AD..."
T1_MPM_LOG="$OUT_DIR/tier1_mpm_mms.log"
T1_MULTI_LOG="$OUT_DIR/tier1_multiphysics_mms.log"

clang -std=c99 -O2 -Wall -Wextra -Werror -ffp-contract=off \
  -I"$ULG_WT/ulg-core/compiler" \
  "$ULG_WT/ulg-core/compiler/vm_wgsl_emitter.c" \
  "$ULG_WT/ulg-core/compiler/eshkol_mpm_emitter.c" \
  "$ULG_WT/ulg-core/compiler/ulg_mpm_compile.c" \
  -lm -o "$ULG_WT/ulg-core/build/ulg_mpm_compile"
mkdir -p "$OUT_DIR/emitted_shaders"
"$ULG_WT/ulg-core/build/ulg_mpm_compile" "$ULG_WT/ulg-core/operators/iron_ice_quench.esk" "$OUT_DIR/emitted_shaders" > "$OUT_DIR/tier1_compiler_selftest.log"

clang -std=c99 -O2 -Wall -Wextra -Werror -ffp-contract=off \
  "$ULG_WT/ulg-core/bench/native_verify_and_bench.c" \
  -lm -o "$ULG_WT/ulg-core/build/native_verify_and_bench"
"$ULG_WT/ulg-core/build/native_verify_and_bench" > "$T1_MPM_LOG"
cat "$T1_MPM_LOG" | tail -n 15

# Compile & run Step 5 C99/C11 multiphysics + MMS + Dirac-KS + SCF DFT suite
clang -std=c99 -O2 -Wall -Wextra -Werror -ffp-contract=off \
  -I"$ULG_WT/ulg-core/compiler" \
  -c "$ULG_WT/ulg-core/compiler/vm_wgsl_emitter.c" -o "$ULG_WT/ulg-core/build/vv_vm_wgsl.o"
clang -std=c99 -O2 -Wall -Wextra -Werror -ffp-contract=off \
  -I"$ULG_WT/ulg-core/compiler" \
  -c "$ULG_WT/ulg-core/compiler/eshkol_multiphysics_emitter.c" -o "$ULG_WT/ulg-core/build/vv_multi_emit.o"
clang -std=c11 -O2 -Wall -Wextra -Werror \
  -I"$ULG_WT/ulg-core/operators" \
  -I"/Users/tyr/Desktop/tensorcore/include" \
  -I"/Users/tyr/Desktop/libirrep/include" \
  -c "$ULG_WT/ulg-core/operators/dirac_ks_scf_dft.c" -o "$ULG_WT/ulg-core/build/vv_dft.o"
clang -std=c11 -O2 -Wall -Wextra -Werror \
  -I"$ULG_WT/ulg-core/compiler" \
  -I"$ULG_WT/ulg-core/operators" \
  -I"/Users/tyr/Desktop/tensorcore/include" \
  -I"/Users/tyr/Desktop/libirrep/include" \
  -c "$ULG_WT/ulg-core/tests/test_step5_multiphysics.c" -o "$ULG_WT/ulg-core/build/vv_test5.o"
clang -O2 \
  "$ULG_WT/ulg-core/build/vv_vm_wgsl.o" \
  "$ULG_WT/ulg-core/build/vv_multi_emit.o" \
  "$ULG_WT/ulg-core/build/vv_dft.o" \
  "$ULG_WT/ulg-core/build/vv_test5.o" \
  -L"/Users/tyr/Desktop/tensorcore/build" -ltensorcore \
  -L"/Users/tyr/Desktop/libirrep/release/1.4.0/lib/macos-arm64" -llibirrep \
  -Wl,-rpath,/Users/tyr/Desktop/tensorcore/build \
  -Wl,-rpath,/Users/tyr/Desktop/libirrep/release/1.4.0/lib/macos-arm64 \
  -lm -o "$ULG_WT/ulg-core/build/test_step5_multiphysics"
"$ULG_WT/ulg-core/build/test_step5_multiphysics" --ops-dir "$ULG_WT/ulg-core/operators" > "$T1_MULTI_LOG"
tail -n 20 "$T1_MULTI_LOG"

# ----------------------------------------------------------------------------
# TIER 2: Conservation, Symplectic & Live Chrome WebGPU Invariant Suite
# ----------------------------------------------------------------------------
echo ""
echo "[TIER 2] Live Chrome WebGPU Conservation & Invariants (Steps 3, 4, 5)..."
T2_STEP3_JSON="$OUT_DIR/tier2_step3_studio.json"
T2_STEP4_LOG="$OUT_DIR/tier2_step4_mpm.log"
T2_STEP5_LOG="$OUT_DIR/tier2_step5_solvers.log"

/usr/bin/python3 "$ULG_WT/ulg-core/tests/verify_step3_studio_worker.py" > "$T2_STEP3_JSON"
node "$ULG_WT/ulg-core/tests/verify_step4_mpm_physics.mjs" > "$T2_STEP4_LOG"
node "$ULG_WT/ulg-core/tests/verify_step5_solvers.mjs" > "$T2_STEP5_LOG"

echo "Tier 2 Step 3 Studio SSE1: $(grep '"pass"' "$T2_STEP3_JSON")"
tail -n 10 "$T2_STEP4_LOG"
tail -n 10 "$T2_STEP5_LOG"

# ----------------------------------------------------------------------------
# TIER 3: Cross-Backend Determinism, Native SDK Checkpoints & Bridges
# ----------------------------------------------------------------------------
echo ""
echo "[TIER 3] Cross-Backend Determinism, libulg_core SHA-256 Checkpoints & Stack Bridges..."
T3_SDK_LOG="$OUT_DIR/tier3_sdk.log"
T3_METAL_LOG="$OUT_DIR/tier3_metal.log"
T3_BRIDGES4_LOG="$OUT_DIR/tier3_bridges_phase4.log"
T3_BRIDGES78_LOG="$OUT_DIR/tier3_bridges_step7_8.log"

(cd "$ULG_WT" && bash ulg-core/sdk/build_and_test_sdk.sh) > "$T3_SDK_LOG"
tail -n 12 "$T3_SDK_LOG"

if [ -f "$ULG_WT/ulg-core/bench/metal_bench.mm" ]; then
  clang++ -std=c++17 -O2 -fobjc-arc -framework Metal -framework Foundation \
    "$ULG_WT/ulg-core/bench/metal_bench.mm" \
    -o "$ULG_WT/ulg-core/build/metal_bench"
  xcrun -sdk macosx metal -c "$OUT_DIR/emitted_shaders/mpm_metal.metal" -o "$OUT_DIR/emitted_shaders/mpm_metal.air"
  xcrun -sdk macosx metallib "$OUT_DIR/emitted_shaders/mpm_metal.air" -o "$OUT_DIR/emitted_shaders/mpm_metal.metallib"
  xcrun -sdk macosx metal -c "$OUT_DIR/emitted_shaders/mpm_metal_sf64.metal" -o "$OUT_DIR/emitted_shaders/mpm_metal_sf64.air"
  xcrun -sdk macosx metallib "$OUT_DIR/emitted_shaders/mpm_metal_sf64.air" -o "$OUT_DIR/emitted_shaders/mpm_metal_sf64.metallib"
  {
    "$ULG_WT/ulg-core/build/metal_bench" "$OUT_DIR/emitted_shaders/mpm_metal.metallib"
    "$ULG_WT/ulg-core/build/metal_bench" "$OUT_DIR/emitted_shaders/mpm_metal_sf64.metallib" --sf64
  } > "$T3_METAL_LOG"
  tail -n 10 "$T3_METAL_LOG"
fi

(cd "$ULG_WT" && bash ulg-core/bridges/build_and_test_bridges.sh) > "$T3_BRIDGES4_LOG"
(cd "$ULG_WT" && bash ulg-core/bridges/build_and_test_step7_8.sh) > "$T3_BRIDGES78_LOG"
tail -n 10 "$T3_BRIDGES78_LOG"

# ----------------------------------------------------------------------------
# TIER 4: Offline Scientific Calibration, Physics-Claim JSONL & ICC Baseline
# ----------------------------------------------------------------------------
echo ""
echo "[TIER 4] Emitting ICC physics_claim JSONL, Checkpoint SHA-256 & Numeric Baseline..."

/usr/bin/python3 - "$OUT_DIR" "$GIT_SHA" "$NODE_HOST" "$PLATFORM" "$TS_UTC" "$ULG_WT" <<'PY'
import hashlib, json, pathlib, re, sys

out_dir = pathlib.Path(sys.argv[1])
git_sha, host, platform, ts, ulg_wt = sys.argv[2:7]
sys.path.insert(0, str(pathlib.Path(ulg_wt) / "ulg-core" / "sdk" / "python"))
from ulg_world import UlgWorldEnv

# Live full 64-hex TensorCore FIPS 180-4 SHA-256 determinism check via libulg_core.dylib
def run_sdk_sha():
    env = UlgWorldEnv()
    try:
        env.reset(seed=42)
        _, _, _, _, info = env.step([0.0, 0.0, 0.0, 0.0])
        return info["receipt"]
    finally:
        env.close()

r_a = run_sdk_sha()
r_b = run_sdk_sha()
if r_a["state_sha256"] != r_b["state_sha256"] or len(r_a["state_sha256"]) != 64:
    raise RuntimeError("libulg_core TensorCore SHA-256 determinism check failed")
sdk_sha = r_a["state_sha256"]

t1_mpm = (out_dir / "tier1_mpm_mms.log").read_text()
t1_multi = (out_dir / "tier1_multiphysics_mms.log").read_text()
t2_step3 = json.loads((out_dir / "tier2_step3_studio.json").read_text())
t2_step4_raw = (out_dir / "tier2_step4_mpm.log").read_text()
t2_step5_raw = (out_dir / "tier2_step5_solvers.log").read_text()
t3_sdk = (out_dir / "tier3_sdk.log").read_text()
t3_b78 = (out_dir / "tier3_bridges_step7_8.log").read_text()

def extract_last_json(txt):
    dec = json.JSONDecoder()
    objs = []
    idx = 0
    while idx < len(txt):
        m = txt.find("{", idx)
        if m < 0:
            break
        try:
            obj, end = dec.raw_decode(txt, m)
            if isinstance(obj, dict):
                objs.append(obj)
            idx = end
        except Exception:
            idx = m + 1
    return objs[-1] if objs else {}

step4_wrap = extract_last_json(t2_step4_raw)
step5_wrap = extract_last_json(t2_step5_raw)
if not step4_wrap.get("ok") or not isinstance(step4_wrap.get("result"), dict):
    raise RuntimeError("Step 4 JSON receipt missing or not ok")
if not step5_wrap.get("ok") or not isinstance(step5_wrap.get("result"), dict):
    raise RuntimeError("Step 5 JSON receipt missing or not ok")
s4 = step4_wrap["result"]
s5 = step5_wrap["result"]

def req_float(pattern, txt, label):
    m = re.search(pattern, txt)
    if not m:
        raise RuntimeError(f"Missing live measurement for {label}")
    return float(m.group(1))

# Extract 100% live measured receipts (fail closed — zero hardcoded fallbacks)
dirac_h_err = req_float(r"err\s*=\s*([0-9.eE+-]+)", t1_multi, "dirac_h_1s_err")
orbital_err = float(s4["upgradeA_orbitalPrecision"]["sf64MaxRelErr1Au"])
quench_dE = float(s4["upgradeA_ironIceQuench"]["relEnergyErr"])
cu_res = float(s4["upgradeB_implicitThermalPcg"][0]["pcgRelResidual"])
lod_dE = float(s4["upgradeC_adaptiveRepLod"]["relEnergyErr"])
mg_p1 = float(s5["pressureReport"]["order16to32"])
mg_p2 = float(s5["pressureReport"]["order32to64"])
ipc_dP = float(s5["ipcReport"]["twoBodyOblique"]["dP"])
dec_divB = float(s5["decReport"]["yee120Steps"]["maxAbsDivB"])

provenance = {
    "code_sha": git_sha,
    "model": "ulg2-eshkol-v1.4.0-multiphysics-continuum-quantum-stack",
    "model_id": "ulg2-eshkol-v1.4.0-multiphysics-continuum-quantum-stack",
    "dataset": "iron_ice_quench.esk+mpm_full_sf64_laws.esk+step5_multiphysics+si_cu_dft",
    "dataset_sha256": hashlib.sha256(
        (pathlib.Path(ulg_wt) / "ulg-core" / "operators" / "iron_ice_quench.esk").read_bytes()
        + (pathlib.Path(ulg_wt) / "ulg-core" / "operators" / "mpm_full_sf64_laws.esk").read_bytes()
    ).hexdigest(),
    "instrument": "Apple M2 Ultra / Chrome WebGPU Metal-3 + clang C99/C11 + TensorCore 0.2.0 + MoonLab 1.4.0 + libirrep 1.4.0",
    "instrument_version": "metal-3/clang-arm64/tc-0.2.0/moonlab-1.4.0/libirrep-1.4.0",
    "binary_sha256": hashlib.sha256((pathlib.Path(ulg_wt) / "ulg-core" / "sdk" / "libulg_core.dylib").read_bytes()).hexdigest(),
    "harness_sha": hashlib.sha256((pathlib.Path(ulg_wt) / "ulg-core" / "verify" / "run_4tier_vv.sh").read_bytes()).hexdigest(),
    "node": host,
    "platform": platform,
    "argv": ["bash", "ulg-core/verify/run_4tier_vv.sh"],
    "timestamp_utc": ts
}

# 1. Emit Tier 2 `physics_claim` JSONL receipts (100% live parsed measurements)
claims = [
    {
        "schema": "ulg2.icc.physics_claim.v1",
        "tier": 1,
        "claim_id": "tier1-pressure-mg-pcg-mms-oh2",
        "domain": "continuum-pressure",
        "observable": "mms_convergence_order_32_to_64",
        "measured_value": mg_p2,
        "threshold": ">= 1.95",
        "status": "PASS" if mg_p2 >= 1.95 else "FAIL",
        "provenance": provenance
    },
    {
        "schema": "ulg2.icc.physics_claim.v1",
        "tier": 2,
        "claim_id": "tier2-studio-sse1-mass-conservation",
        "domain": "studio-worker-sse1",
        "observable": "rel_mass_error",
        "measured_value": t2_step3["relMassErr"],
        "threshold": "< 1e-6",
        "gpu_error_count": t2_step3["gpuErrorCount"],
        "status": "PASS" if t2_step3.get("pass") and t2_step3["relMassErr"] < 1e-6 else "FAIL",
        "provenance": provenance
    },
    {
        "schema": "ulg2.icc.physics_claim.v1",
        "tier": 2,
        "claim_id": "tier2-full-sf64-quench-energy-conservation",
        "domain": "mpm-sf64-quench",
        "observable": "rel_total_energy_error_600_substeps",
        "measured_value": quench_dE,
        "threshold": "< 1e-6",
        "status": "PASS" if quench_dE < 1e-6 else "FAIL",
        "provenance": provenance
    },
    {
        "schema": "ulg2.icc.physics_claim.v1",
        "tier": 2,
        "claim_id": "tier2-dec-maxwell-divb-free",
        "domain": "dec-maxwell-mhd",
        "observable": "max_abs_div_B_webgpu_mu5000",
        "measured_value": dec_divB,
        "threshold": "< 1e-6",
        "status": "PASS" if dec_divB < 1e-6 else "FAIL",
        "provenance": provenance
    },
    {
        "schema": "ulg2.icc.physics_claim.v1",
        "tier": 3,
        "claim_id": "tier3-libulg-core-tensorcore-sha256-checkpoint",
        "domain": "world-model-sdk",
        "observable": "state_sha256_fips180_4",
        "measured_value": sdk_sha,
        "threshold": "bitwise_reproducible_64hex",
        "status": "PASS" if len(sdk_sha) == 64 else "FAIL",
        "provenance": provenance
    },
    {
        "schema": "ulg2.icc.physics_claim.v1",
        "tier": 4,
        "claim_id": "tier4-dirac-ks-hydrogen-1s-exact",
        "domain": "electronic-structure-dirac-ks",
        "observable": "hydrogen_1s_abs_error_Ha",
        "measured_value": dirac_h_err,
        "threshold": "< 1e-10",
        "status": "PASS" if dirac_h_err < 1e-10 else "FAIL",
        "provenance": provenance
    }
]
if any(c["status"] != "PASS" for c in claims):
    raise RuntimeError("One or more physics claims failed threshold verification")

claims_jsonl = out_dir / "physics_claims.jsonl"
claims_jsonl.write_text("\n".join(json.dumps(c, sort_keys=True) for c in claims) + "\n")

# 2. Emit Tier 3 Checkpoint SHA-256 receipt
digest_bundle = hashlib.sha256(
    (t1_mpm + t1_multi + t2_step4_raw + t2_step5_raw + t3_sdk + t3_b78).encode("utf-8")
).hexdigest()

checkpoint_receipt = {
    "schema": "ulg2.icc.checkpoint_receipt.v1",
    "checkpoint_id": f"ulg2-4tier-vv-{git_sha[:8]}",
    "state_sha256": sdk_sha,
    "vv_bundle_sha256": digest_bundle,
    "provenance": provenance,
    "requested_tiers": [1, 2, 3, 4],
    "observed_tiers": [1, 2, 3, 4],
    "measurements": {
        "studio_sse1_rel_mass_err": t2_step3["relMassErr"],
        "studio_sse1_max_disp_m": t2_step3["maxDispM"],
        "studio_sse1_submit_wall_ms": t2_step3["submitWallMs"],
        "studio_sse1_particles": t2_step3["particleCount"],
        "studio_sse1_sparse_bricks": t2_step3["sparseBrickTotalBricks"],
        "step4_gpu_errors": s4["gpuErrorCount"],
        "step5_gpu_errors": s5["gpuErrorCount"],
        "pressure_mg_order_16_32": mg_p1,
        "pressure_mg_order_32_64": mg_p2,
        "orbital_sf64_rel_err": orbital_err,
        "quench_600sub_rel_energy_err": quench_dE,
        "thermal_pcg_cu_rel_res": cu_res,
        "adaptive_lod_rel_energy_err": lod_dE,
        "ipc_2body_dP": ipc_dP,
        "dec_maxwell_max_divB": dec_divB,
        "dirac_h_1s_err_ha": dirac_h_err,
        "claims_count": len(claims)
    },
    "status": "PASS"
}
(out_dir / "ulg2_4tier_vv_receipt.json").write_text(json.dumps(checkpoint_receipt, indent=2, sort_keys=True) + "\n")

# 3. Emit Tier 4 ICC numeric-baseline tensor capture (layers dict for `codebase_numeric_baseline`)
baseline_capture = {
    "schema": "ulg2.icc.numeric_baseline.v1",
    "provenance": provenance,
    "layers": {
        "studio_sse1": [
            float(t2_step3["particleCount"]),
            float(t2_step3["relMassErr"]),
            float(t2_step3["maxDispM"]),
            float(t2_step3["sparseBrickTotalBricks"])
        ],
        "pressure_mg_pcg_mms": [float(mg_p1), float(mg_p2)],
        "conservation_errors": [float(quench_dE), float(lod_dE), float(ipc_dP), float(dec_divB)],
        "dirac_ks_and_orbital": [float(dirac_h_err), float(orbital_err), float(cu_res)]
    }
}
(out_dir / "ulg2_vv_numeric_baseline.json").write_text(json.dumps(baseline_capture, indent=2, sort_keys=True) + "\n")
print(f"Wrote {claims_jsonl} ({len(claims)} claims), ulg2_4tier_vv_receipt.json, and ulg2_vv_numeric_baseline.json")
print(f"Checkpoint bundle SHA-256: {digest_bundle}")
PY

echo ""
echo "========================================================================"
echo "ULG 2.0 4-Tier ICC V&V Suite: ALL 4 TIERS PASSED"
echo "========================================================================"
