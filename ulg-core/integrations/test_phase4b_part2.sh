#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ULG_CORE_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
SDK_DIR="${ULG_CORE_DIR}/sdk"
ULG_LIB="${ULG_CORE_LIB:-${SDK_DIR}/libulg_core.dylib}"
ESHKOL_RUN="${ESHKOL_RUN:-/usr/local/bin/eshkol-run}"

SELENE_PARENT="/Users/tyr/Desktop/Selene"
NOESIS_PARENT="/Users/tyr/Desktop/noesis"
PLEKTOS_PARENT="/Users/tyr/Desktop/plektos"

TMP_DIR="$(mktemp -d "${TMPDIR:-/tmp}/ulg2_phase4b_part2.XXXXXX")"
trap 'rm -rf "${TMP_DIR}"' EXIT

# Resolve each sibling cleanly: prefer landed main checkout, then active worktree,
# or read-only ephemeral git archive of landed master branch (never touching parent checkout).
resolve_sibling_root() {
  local env_val="$1" parent="$2" wt="$3" probe="$4" archive_branch="${5:-}"
  if [[ -n "${env_val}" && -f "${env_val}/${probe}" ]]; then
    echo "${env_val}"
    return 0
  fi
  if [[ -f "${parent}/${probe}" ]]; then
    echo "${parent}"
    return 0
  fi
  if [[ -f "${wt}/${probe}" ]]; then
    echo "${wt}"
    return 0
  fi
  if [[ -n "${archive_branch}" ]] && git -C "${parent}" cat-file -e "${archive_branch}:${probe}" 2>/dev/null; then
    local dest="${TMP_DIR}/$(basename "${parent}")_${archive_branch}"
    mkdir -p "${dest}"
    git -C "${parent}" archive "${archive_branch}" | tar -x -C "${dest}"
    echo "${dest}"
    return 0
  fi
  echo "${wt}"
}

SELENE_WT="$(resolve_sibling_root "${SELENE_WORLD_MODEL_ROOT:-}" "${SELENE_PARENT}" "${SELENE_PARENT}/.worktrees/feat-ulg2-world-model" "src/world_model/ulg2_active_inference_bridge.py" "master")"
NOESIS_WT="$(resolve_sibling_root "${NOESIS_VERIFIER_WORKTREE:-}" "${NOESIS_PARENT}" "${NOESIS_PARENT}/.worktrees/feat-ulg2-verifier-farm" "src/daemon/ulg_verifier_oracle.c" "master")"
PLEKTOS_WT="$(resolve_sibling_root "${PLEKTOS_CROSSPROOF_WORKTREE:-}" "${PLEKTOS_PARENT}" "${PLEKTOS_PARENT}/.worktrees/feat-ulg2-helmholtz-crossproof" "campaigns/ulg2-helmholtz-eos-crossproof/helmholtz_qbox_crossproof.esk" "main")"

echo "========================================================================"
echo "ULG 2.0 Phase 4B Part 2 — Live Cross-Repo Integration Test Suite"
echo "  libulg_core: ${ULG_LIB}"
echo "  Selene root: ${SELENE_WT}"
echo "  Noesis root: ${NOESIS_WT}"
echo "  Plektos root:${PLEKTOS_WT}"
echo "========================================================================"

# Augment DYLD_LIBRARY_PATH if sibling libquantumsim.1.dylib lives in a worktree build dir
if [[ ! -f "/Users/tyr/Desktop/quantum_simulator/build-tensorcore/libquantumsim.1.dylib" ]]; then
  for qdir in /Users/tyr/Desktop/quantum_simulator/build /Users/tyr/Desktop/quantum_simulator/.worktrees/*/build*; do
    if [[ -f "${qdir}/libquantumsim.1.dylib" ]]; then
      export DYLD_LIBRARY_PATH="${SDK_DIR}:${qdir}${DYLD_LIBRARY_PATH:+:${DYLD_LIBRARY_PATH}}"
      break
    fi
  done
fi

if [[ ! -f "${ULG_LIB}" ]]; then
  echo "FAIL: libulg_core.dylib not found at ${ULG_LIB}" >&2
  exit 1
fi
if [[ ! -x "${ESHKOL_RUN}" ]]; then
  echo "FAIL: eshkol-run not found at ${ESHKOL_RUN}" >&2
  exit 1
fi

# Snapshot parent checkout status hashes BEFORE running any test
SELENE_HASH_BEFORE="$(git -C "${SELENE_PARENT}" status --porcelain | shasum -a 256 | awk '{print $1}')"
NOESIS_HASH_BEFORE="$(git -C "${NOESIS_PARENT}" status --porcelain | shasum -a 256 | awk '{print $1}')"
PLEKTOS_HASH_BEFORE="$(git -C "${PLEKTOS_PARENT}" status --porcelain | shasum -a 256 | awk '{print $1}')"

echo ""
echo "==> [1/4] Selene C99 ABI Gate + Layers 3-6 Active-Inference WorldModelEpisode (CPU f64 + Metal GPU)"
ULG_CORE_LIB="${ULG_LIB}" SELENE_WORLD_MODEL_ROOT="${SELENE_WT}" \
  PYTHONDONTWRITEBYTECODE=1 python3 "${SCRIPT_DIR}/selene_active_inference_bridge.py" \
  > "${TMP_DIR}/selene_receipt.json"
python3 - "${TMP_DIR}/selene_receipt.json" "${SELENE_WT}" <<'PYEOF'
import json, sys, os
d = json.load(open(sys.argv[1]))
selene_root = sys.argv[2]
assert d["ok"] is True, "Selene integration receipt not ok"
gate = d["c99_abi_gate"]
assert gate["ok"] is True and gate["passed"] == gate["total"] and gate["total"] >= 14
assert gate["ulg2_probe"] and gate["ulg2_probe"]["ok"] is True
wm = d["world_model_episode"]
assert wm["ok"] is True
cpu = wm["cpu_adjoint_opt"]
metal = wm["metal_adjoint_opt"]
assert cpu["grad_fd_rel_error"] < 1e-5
assert cpu["monotonically_decreased"] is True and cpu["final_delta_f"] < cpu["initial_delta_f"] * 0.5
print(f"  [PASS] Selene C99 ABI gate: {gate['passed']}/{gate['total']} ({gate['ulg2_probe']['output_tail']})")
# MED-13 Selene NaN fail-closed check
import math, importlib.util
spec = importlib.util.spec_from_file_location("selene_ai_mod", os.path.join(selene_root, "src/world_model/ulg2_active_inference_bridge.py"))
smod = importlib.util.module_from_spec(spec); sys.modules[spec.name] = smod; spec.loader.exec_module(smod)
for bad_fn in (
    lambda: smod.GoalPrior(precision_pos=math.nan),
    lambda: smod._kl_1d_gaussian(math.nan, 0.0, 0.0, 1.0),
    lambda: smod._kl_1d_gaussian(0.0, math.nan, 0.0, 1.0),
):
    try:
        bad_fn()
        raise AssertionError("Expected ValueError for NaN Selene input")
    except ValueError:
        pass
print(f"  [PASS] Selene CPU f64 WorldModelEpisode: delta_F {cpu['initial_delta_f']:.4f} -> {cpu['final_delta_f']:.4f}, FD rel err={cpu['grad_fd_rel_error']:.3e}, |dP|={cpu['final_conservation']['abs_momentum_drift']:.3e}")
if metal is not None:
    assert metal["monotonically_decreased"] is True and metal["final_delta_f"] < metal["initial_delta_f"] * 0.5
    print(f"  [PASS] Selene Metal GPU ({metal['device_name']}) WorldModelEpisode: delta_F {metal['initial_delta_f']:.4f} -> {metal['final_delta_f']:.4f}, |dE|/E0={metal['final_conservation']['rel_energy_drift']:.3e}")
PYEOF

echo ""
echo "==> [2/4] Noesis C11 Verifier Farm Daemon (ULG_PHYSICS, ULG_INVARIANT, HMAC-SHA256) + Eshkol Sigma Faculty"
ULG_CORE_LIB="${ULG_LIB}" NOESIS_VERIFIER_WORKTREE="${NOESIS_WT}" ESHKOL_RUN="${ESHKOL_RUN}" \
  PYTHONDONTWRITEBYTECODE=1 python3 "${SCRIPT_DIR}/noesis_verifier_bridge.py" \
  > "${TMP_DIR}/noesis_receipt.json"
python3 - "${TMP_DIR}/noesis_receipt.json" <<'PYEOF'
import json, sys
d = json.load(open(sys.argv[1]))
assert d["ok"] is True, "Noesis integration receipt not ok"
df = d["daemon_verifier_farm"]
assert df["ok"] is True and df["cases_passed"] == df["cases_total"] and df["cases_total"] >= 12
fac = d["eshkol_sigma_faculty"]
assert fac["ok"] is True
print(f"  [PASS] Noesis C11 Verifier Farm: {df['cases_passed']}/{df['cases_total']} PASS (ULG_PHYSICS CPU+Metal, ULG_INVARIANT, HMAC-SHA256, fail-closed rejections)")
print(f"  [PASS] Noesis Eshkol Sigma Faculty: {fac['receipt_line']}")
PYEOF

echo ""
echo "==> [3/4] Plektos Outward-Rounded qbox/fbox Cross-Proof of ULG 4D Helmholtz EOS"
"${ESHKOL_RUN}" -r "${ULG_CORE_DIR}/operators/helmholtz_polytope_atlas.esk" \
  > "${TMP_DIR}/ulg_helmholtz.json"
"${ESHKOL_RUN}" -r "${PLEKTOS_WT}/campaigns/ulg2-helmholtz-eos-crossproof/helmholtz_qbox_crossproof.esk" \
  > "${TMP_DIR}/plektos_crossproof.json"
ESHKOL_PATH="${PLEKTOS_PARENT}/campaigns/ulg2-helmholtz-eos-crossproof:${PLEKTOS_WT}/campaigns/ulg2-helmholtz-eos-crossproof${ESHKOL_PATH:+:${ESHKOL_PATH}}" \
  "${ESHKOL_RUN}" -r "${SCRIPT_DIR}/plektos_helmholtz_crossproof.esk" \
  > "${TMP_DIR}/ulg_plektos_bridge.out"

python3 - "${TMP_DIR}/ulg_helmholtz.json" "${TMP_DIR}/plektos_crossproof.json" "${TMP_DIR}/ulg_plektos_bridge.out" <<'PYEOF'
import json, sys
ulg = json.load(open(sys.argv[1]))
plek = json.load(open(sys.argv[2]))
bridge_out = open(sys.argv[3]).read()

assert plek["ok"] is True
assert plek["thermal_stability_Cv_positive"] is True
assert plek["mechanical_stability_KT_positive"] is True
assert plek["maxwell_qbox_exact_zero"] is True
assert plek["maxwell_fbox_within_1e_12"] is True
assert plek["spinodal_violation_rejected"] is True
assert plek["thermal_instability_rejected"] is True
assert "ULG_PLEKTOS_CROSSPROOF status=PASS" in bridge_out

pairs = [
    ("Cv_J_molK",  "plektos_fbox_Cv_J_molK"),
    ("KT_Pa",      "plektos_fbox_KT_Pa"),
    ("F_4d_J_mol", "plektos_fbox_F_4d_J_mol"),
    ("P_4d_Pa",    "plektos_fbox_P_4d_Pa"),
    ("S_4d_J_molK","plektos_fbox_S_4d_J_molK"),
    ("U_4d_J_mol", "plektos_fbox_U_4d_J_mol"),
]
for ulg_k, plek_k in pairs:
    u_lo, u_hi = ulg[ulg_k]
    p_lo, p_hi = plek[plek_k]
    assert p_lo <= u_lo <= u_hi <= p_hi, (
        f"Containment failed for {ulg_k}: Plektos [{p_lo}, {p_hi}] vs ULG [{u_lo}, {u_hi}]"
    )

print(f"  [PASS] Plektos C_V fbox {plek['plektos_fbox_Cv_J_molK']} > 0 contains ULG {ulg['Cv_J_molK']}")
print(f"  [PASS] Plektos K_T fbox {plek['plektos_fbox_KT_Pa']} > 0 contains ULG {ulg['KT_Pa']}")
print(f"  [PASS] Plektos Maxwell residual exact={plek['plektos_fbox_maxwell_exact']} norm={plek['plektos_fbox_maxwell_norm']} subset [-1e-12, 1e-12]")
print(f"  [PASS] Plektos spinodal box K_T={plek['spinodal_box_KT_Pa']} < 0 rejected fail-closed")
PYEOF

echo ""
echo "==> [4/4] Parent Checkout Isolation & Worktree Branch Audit"
SELENE_HASH_AFTER="$(git -C "${SELENE_PARENT}" status --porcelain | shasum -a 256 | awk '{print $1}')"
NOESIS_HASH_AFTER="$(git -C "${NOESIS_PARENT}" status --porcelain | shasum -a 256 | awk '{print $1}')"
PLEKTOS_HASH_AFTER="$(git -C "${PLEKTOS_PARENT}" status --porcelain | shasum -a 256 | awk '{print $1}')"

if [[ "${SELENE_HASH_BEFORE}" != "${SELENE_HASH_AFTER}" ]]; then
  echo "FAIL: Selene parent checkout modified during test!" >&2
  exit 1
fi
if [[ "${NOESIS_HASH_BEFORE}" != "${NOESIS_HASH_AFTER}" ]]; then
  echo "FAIL: Noesis parent checkout modified during test!" >&2
  exit 1
fi
if [[ "${PLEKTOS_HASH_BEFORE}" != "${PLEKTOS_HASH_AFTER}" ]]; then
  echo "FAIL: Plektos parent checkout modified during test!" >&2
  exit 1
fi

echo "  [PASS] Parent checkouts untouched during test run (Selene=${SELENE_HASH_AFTER:0:12}, Noesis=${NOESIS_HASH_AFTER:0:12}, Plektos=${PLEKTOS_HASH_AFTER:0:12})"
echo "  [PASS] Resolved roots: Selene=${SELENE_WT}, Noesis=${NOESIS_WT}, Plektos=${PLEKTOS_WT}"
echo ""
echo "==> ALL ULG 2.0 PHASE 4B PART 2 LIVE CROSS-REPO INTEGRATIONS PASSED"
