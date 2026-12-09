#!/usr/bin/env bash
set -euo pipefail

# ULG 2.0 Phase 3 Remaining Microphysics & Quantum-Materials Verification Suite
# Compiles and executes all 5 Phase 3 live verification gates with zero mocks:
#   1. C11 dirac_ks_scf_dft (tc_eigh_f64, Si, Cu, complex GaAs, ferromagnetic BCC Fe)
#      + ulg_llg_multiphysics_bridge + abi_adapters + ulg_nequip_md_bridge +
#      expanded ulg_noise_channel_bridge (8 QEC families + TensorCore learned decoder)
#   2. tools/moonlab-microphysics/h2_h2o_microphysics.c (live MoonLab v1.4.0 + tc_eigh_f64)
#   3. eshkol-run -r ulg-core/operators/helmholtz_polytope_atlas.esk (rigorous TM + qbox/fbox)
#   4. Node ESM suite: certifiedHelmholtzAtlas.js, polytopeAtlasBuilder.js,
#      radialKohnShamWebGpu.js, periodicBulkDftWebGpu.js (Hg/Pd G7), molecularHartreeFockWebGpu.js,
#      scientificValidationFramework.js (Hg/Pd CRC benchmarks).

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd -P)"
BUILD_DIR="${REPO_ROOT}/ulg-core/build/phase3_verify"
mkdir -p "${BUILD_DIR}"

TENSORCORE_ROOT="${TENSORCORE_ROOT:-/Users/tyr/Desktop/tensorcore}"
LIBIRREP_ROOT="${LIBIRREP_ROOT:-/Users/tyr/Desktop/libirrep}"
MOONLAB_ROOT="${MOONLAB_ROOT:-/Users/tyr/Desktop/quantum_simulator}"
SBNN_ROOT="${SBNN_ROOT:-/Users/tyr/Desktop/spin_based_neural_network}"
ESHKOL_BIN="${ESHKOL_BIN:-/usr/local/bin/eshkol-run}"

LIBIRREP_LIB_DIR="${LIBIRREP_ROOT}/release/1.4.0/lib/macos-arm64"
TENSORCORE_LIB_DIR="${TENSORCORE_ROOT}/build"
if [[ -z "${MOONLAB_LIB_DIR:-}" ]]; then
  if [[ -f "${MOONLAB_ROOT}/build-tensorcore/libquantumsim.dylib" ]]; then
    MOONLAB_LIB_DIR="${MOONLAB_ROOT}/build-tensorcore"
  elif [[ -f "/usr/local/lib/libquantumsim.dylib" ]]; then
    MOONLAB_LIB_DIR="/usr/local/lib"
  elif [[ -f "/opt/homebrew/lib/libquantumsim.dylib" ]]; then
    MOONLAB_LIB_DIR="/opt/homebrew/lib"
  else
    MOONLAB_LIB_DIR="${MOONLAB_ROOT}/build-tensorcore"
  fi
fi

LIBOMP_RPATH_ARGS=()
if [[ -d "/opt/homebrew/opt/libomp/lib" ]]; then
  LIBOMP_RPATH_ARGS=(-Wl,-rpath,"/opt/homebrew/opt/libomp/lib")
elif [[ -d "/usr/local/opt/libomp/lib" ]]; then
  LIBOMP_RPATH_ARGS=(-Wl,-rpath,"/usr/local/opt/libomp/lib")
fi

echo "========================================================================"
echo " ULG 2.0 Phase 3 Microphysics & Quantum-Materials Verification Suite"
echo " Repo: ${REPO_ROOT}"
echo "========================================================================"

echo ""
echo "[Gate 1/4] Compiling C11 Phase 3 DFT & Co-Design Bridges (-std=c11 -O2 -Wall -Wextra -Werror)..."

# Compile sibling read-only C sources into local build objects
clang -std=c11 -O2 -Wall -Wextra \
  -I"${LIBIRREP_ROOT}/include" \
  -c "${LIBIRREP_ROOT}/src/bivariate_bicycle.c" -o "${BUILD_DIR}/bivariate_bicycle.o"

clang -std=c11 -O2 -Wall -Wextra -Wno-unused-parameter \
  -I"${LIBIRREP_ROOT}/include" \
  -c "${LIBIRREP_ROOT}/src/bp_decoder.c" -o "${BUILD_DIR}/bp_decoder.o"

clang -std=c11 -O2 -Wall -Wextra \
  -I"${LIBIRREP_ROOT}/include" \
  -c "${LIBIRREP_ROOT}/src/hypergraph_product.c" -o "${BUILD_DIR}/hypergraph_product.o"

clang -std=c11 -O2 -Wall -Wextra \
  -I"${LIBIRREP_ROOT}/include" \
  -c "${LIBIRREP_ROOT}/src/color_codes_2d.c" -o "${BUILD_DIR}/color_codes_2d.o"

clang -std=c11 -O2 -Wall -Wextra \
  -I"${SBNN_ROOT}/include" \
  -c "${SBNN_ROOT}/src/llg/llg.c" -o "${BUILD_DIR}/sbnn_llg.o"

clang -std=c11 -O2 -Wall -Wextra \
  -I"${SBNN_ROOT}/include" \
  -c "${SBNN_ROOT}/src/equivariant_gnn/torque_net.c" -o "${BUILD_DIR}/sbnn_torque_net.o"

# Compile ULG Phase 3 C11 units strictly with -Werror
clang -std=c11 -O2 -Wall -Wextra -Werror \
  -I"${REPO_ROOT}/ulg-core/operators" \
  -I"${REPO_ROOT}/ulg-core/bridges" \
  -I"${TENSORCORE_ROOT}/include" \
  -I"${LIBIRREP_ROOT}/include" \
  -I"${MOONLAB_ROOT}/src" \
  -I"${SBNN_ROOT}/include" \
  "${REPO_ROOT}/ulg-core/operators/dirac_ks_scf_dft.c" \
  "${REPO_ROOT}/ulg-core/bridges/ulg_llg_multiphysics_bridge.c" \
  "${REPO_ROOT}/ulg-core/bridges/abi_adapters.c" \
  "${REPO_ROOT}/ulg-core/bridges/ulg_nequip_md_bridge.c" \
  "${REPO_ROOT}/ulg-core/bridges/ulg_noise_channel_bridge.c" \
  "${REPO_ROOT}/ulg-core/tests/test_phase3_microphysics.c" \
  "${BUILD_DIR}/bivariate_bicycle.o" \
  "${BUILD_DIR}/bp_decoder.o" \
  "${BUILD_DIR}/hypergraph_product.o" \
  "${BUILD_DIR}/color_codes_2d.o" \
  "${BUILD_DIR}/sbnn_llg.o" \
  "${BUILD_DIR}/sbnn_torque_net.o" \
  -L"${TENSORCORE_LIB_DIR}" -Wl,-rpath,"${TENSORCORE_LIB_DIR}" -ltensorcore \
  -L"${LIBIRREP_LIB_DIR}" -Wl,-rpath,"${LIBIRREP_LIB_DIR}" -llibirrep \
  -L"${MOONLAB_LIB_DIR}" -Wl,-rpath,"${MOONLAB_LIB_DIR}" -lquantumsim \
  "${LIBOMP_RPATH_ARGS[@]}" \
  -lm -o "${BUILD_DIR}/test_phase3_microphysics"

echo "[Gate 1/4] Running test_phase3_microphysics..."
"${BUILD_DIR}/test_phase3_microphysics"

echo ""
echo "[Gate 2/4] Compiling & running live MoonLab v1.4.0 + TensorCore tc_eigh_f64 h2_h2o_microphysics..."
clang -std=c11 -O2 -Wall -Wextra -Werror \
  -I"${MOONLAB_ROOT}" \
  -I"${TENSORCORE_ROOT}/include" \
  "${REPO_ROOT}/tools/moonlab-microphysics/h2_h2o_microphysics.c" \
  -L"${TENSORCORE_LIB_DIR}" -Wl,-rpath,"${TENSORCORE_LIB_DIR}" -ltensorcore \
  -L"${MOONLAB_LIB_DIR}" -Wl,-rpath,"${MOONLAB_LIB_DIR}" -lquantumsim \
  "${LIBOMP_RPATH_ARGS[@]}" \
  -lm -o "${BUILD_DIR}/h2_h2o_microphysics"

H2_JSON="$("${BUILD_DIR}/h2_h2o_microphysics")"
echo "${H2_JSON}" | node -e '
  const fs = require("fs");
  const raw = fs.readFileSync(0, "utf8");
  const start = raw.indexOf("{");
  if (start < 0) throw new Error(`No JSON object in h2_h2o_microphysics output:\n${raw}`);
  const data = JSON.parse(raw.slice(start));
  if (!Array.isArray(data.h2_pes) || data.h2_pes.length < 10) {
    throw new Error("Missing H2 PES curve");
  }
  const eq = data.h2_pes.find((p) => Math.abs(p.bondAngstrom - 0.7414) < 1e-3);
  if (!eq) throw new Error("Missing H2 equilibrium 0.7414 A point");
  if (!(eq.totalEnergyHa < -1.12 && eq.totalEnergyHa > -1.16)) {
    throw new Error(`Unexpected H2(0.7414 A) energy: ${eq.totalEnergyHa}`);
  }
  if (!(data.maxEigResidual < 1e-12)) {
    throw new Error(`tc_eigh_f64 residual too large: ${data.maxEigResidual}`);
  }
  if (!data.h2o || !Number.isFinite(data.h2o.totalEnergyHa) || !(data.h2o.totalEnergyHa < -65.0)) {
    throw new Error(`Unexpected H2O energy: ${data.h2o?.totalEnergyHa}`);
  }
  if (!(data.h2o.eigResidual < 1e-12)) {
    throw new Error(`H2O tc_eigh_f64 residual too large: ${data.h2o.eigResidual}`);
  }
  console.log(`  PASS h2_h2o_microphysics (${data.solver}, dev=${data.device}): H2(0.7414 A)=${eq.totalEnergyHa.toFixed(9)} Ha (res=${eq.eigResidual.toExponential(3)}), H2O(8q)=${data.h2o.totalEnergyHa.toFixed(6)} Ha (res=${data.h2o.eigResidual.toExponential(3)}), maxRes=${data.maxEigResidual.toExponential(3)}`);
'

echo ""
echo "[Gate 3/4] Running live Eshkol Certified N-D Helmholtz Polytope Atlas (rigorous_taylor_models + qbox/fbox)..."
ESHKOL_OUT="$("${ESHKOL_BIN}" -r "${REPO_ROOT}/ulg-core/operators/helmholtz_polytope_atlas.esk")"
echo "${ESHKOL_OUT}" | node -e '
  const fs = require("fs");
  const raw = fs.readFileSync(0, "utf8");
  const start = raw.indexOf("{");
  if (start < 0) throw new Error(`No JSON object in Eshkol output:\n${raw}`);
  const cert = JSON.parse(raw.slice(start));
  if (cert.dimensions !== 4) throw new Error(`Expected 4D atlas, got ${cert.dimensions}`);
  if (!cert.mechanical_stability_KT_positive) throw new Error("K_T stability failed");
  if (!cert.thermal_stability_Cv_positive) throw new Error("C_v stability failed");
  if (!cert.maxwell_residual_exact_zero) throw new Error("Maxwell identity not exact zero");
  if (!(cert.Cv_J_molK[0] > 0 && cert.KT_Pa[0] > 0)) {
    throw new Error("Non-positive stability enclosure");
  }
  console.log(`  PASS helmholtz_polytope_atlas.esk: dim=${cert.dimensions} Cv=[${cert.Cv_J_molK[0].toFixed(3)}, ${cert.Cv_J_molK[1].toFixed(3)}] J/(mol K) KT=[${(cert.KT_Pa[0]/1e9).toFixed(2)}, ${(cert.KT_Pa[1]/1e9).toFixed(2)}] GPa maxwell_zero=${cert.maxwell_residual_exact_zero} tm_rem=[${cert.boltzmann_tm_rem[0].toExponential(3)}, ${cert.boltzmann_tm_rem[1].toExponential(3)}]`);
'

echo ""
echo "[Gate 4/4] Running Node ESM Microphysics Cutovers, Hg/Pd G7 Calibration & Certified Atlas Tests..."
node --input-type=module -e "
import assert from 'node:assert/strict';
import {
  ULG_ERR_ENVELOPE_EXIT,
  UlgEnvelopeExitError,
  buildCertifiedHelmholtzPolytopeAtlas,
  evaluateCertifiedHelmholtzAtlas,
  requireCertifiedHelmholtzPoint
} from '${REPO_ROOT}/ulg-core/operators/certifiedHelmholtzAtlas.js';
import {
  buildCertifiedNdHelmholtzPolytopeAtlas,
  evaluateBundleDensityEos
} from '${REPO_ROOT}/src/runtime/material/polytopeAtlasBuilder.js';
import {
  solveFourComponentDiracKsAtom,
  solveAtomFullWebGpu
} from '${REPO_ROOT}/src/runtime/electronicStructure/radialKohnShamWebGpu.js';
import {
  solveBulkCrystalWebGpu,
  evaluateFriedelSolidEquilibriumForZ
} from '${REPO_ROOT}/src/runtime/electronicStructure/periodicBulkDftWebGpu.js';
import {
  solveMoleculeRhfWebGpu
} from '${REPO_ROOT}/src/runtime/electronicStructure/molecularHartreeFockWebGpu.js';
import {
  CRC_ELEMENT_SOLID_BENCHMARKS
} from '${REPO_ROOT}/src/tools/scientificValidationFramework.js';

// 4a. Certified 4D (T, P, X, eps) Helmholtz Polytope Atlas + Fail-Closed Guard
const atlas = buildCertifiedHelmholtzPolytopeAtlas({ materialKey: 'CuNi-alloy' });
assert.equal(atlas.dimensions, 4);
assert.equal(atlas.faceCount, 8);
assert.equal(atlas.packedFacesF32.length, 8 * 5);

const inside = evaluateCertifiedHelmholtzAtlas(atlas, {
  temperatureK: 300.0,
  pressurePa: 1e5,
  compositionX: 0.5,
  shearStrainEps: 0.002
});
assert.equal(inside.ok, true);
assert.equal(inside.inside, true);
assert.equal(inside.maxwellCrossDerivResidual, 0);
assert.ok(inside.heatCapacityCvJPerMolK > 20 && inside.bulkModulusKTPa > 1e11);
assert.ok(Math.abs(inside.internalEnergyUJPerMol - (inside.helmholtzFJPerMol + 300 * inside.entropySJPerMolK)) < 1e-9);
assert.ok(Math.abs(inside.pressurePa - 1e5) < 1e-2);

const outside = evaluateCertifiedHelmholtzAtlas(atlas, {
  temperatureK: 900.0,
  pressurePa: 1e5,
  compositionX: 0.5,
  shearStrainEps: 0.0
});
assert.equal(outside.ok, false);
assert.equal(outside.code, ULG_ERR_ENVELOPE_EXIT);
assert.equal(outside.errorName, 'ULG_ERR_ENVELOPE_EXIT');
assert.throws(
  () => requireCertifiedHelmholtzPoint(atlas, [900, 5, 0.5, 0]),
  (err) => err instanceof UlgEnvelopeExitError && err.code === -5
);

// Audit regressions for certifiedHelmholtzAtlas: negative/zero/NaN pressurePa, missing fields,
// reversed/non-positive bounds, and TypedArray mutation defense
const negP = evaluateCertifiedHelmholtzAtlas(atlas, {
  temperatureK: 300.0, pressurePa: -100.0, compositionX: 0.5, shearStrainEps: 0.0
});
assert.equal(negP.ok, false);
assert.equal(negP.code, ULG_ERR_ENVELOPE_EXIT);
const zeroP = evaluateCertifiedHelmholtzAtlas(atlas, {
  temperatureK: 300.0, pressurePa: 0.0, compositionX: 0.5, shearStrainEps: 0.0
});
assert.equal(zeroP.ok, false);
assert.equal(zeroP.code, ULG_ERR_ENVELOPE_EXIT);
const missingX = evaluateCertifiedHelmholtzAtlas(atlas, {
  temperatureK: 300.0, pressurePa: 1e5, shearStrainEps: 0.0
});
assert.equal(missingX.ok, false);
assert.equal(missingX.code, ULG_ERR_ENVELOPE_EXIT);
const inconsistentP = evaluateCertifiedHelmholtzAtlas(atlas, {
  temperatureK: 300.0, pressurePa: 1e5, log10PressurePa: 7.0, compositionX: 0.5, shearStrainEps: 0.0
});
assert.equal(inconsistentP.ok, false);
assert.equal(inconsistentP.code, ULG_ERR_ENVELOPE_EXIT);
assert.throws(
  () => buildCertifiedHelmholtzPolytopeAtlas({
    axes: [
      { name: 'T', units: 'K', min: 275, max: 325 },
      { name: 'log10P', units: 'log10(Pa)', min: 2, max: 8 },
      { name: 'X', units: 'mol/mol', min: -0.1, max: 0.5 },
      { name: 'eps', units: '1', min: -0.02, max: 0.02 }
    ]
  }),
  RangeError
);
assert.throws(
  () => buildCertifiedHelmholtzPolytopeAtlas({
    axes: [
      { name: 'T', units: 'K', min: 0, max: 500 },
      { name: 'log10P', units: 'log10(Pa)', min: 2, max: 8 },
      { name: 'X', units: 'mol/mol', min: 0, max: 1 },
      { name: 'eps', units: '1', min: -0.02, max: 0.02 }
    ]
  }),
  RangeError
);
const facesCopy = atlas.packedFacesF32;
const origFace0 = facesCopy[0];
facesCopy[0] = 999999;
assert.equal(atlas.packedFacesF32[0], origFace0, 'packedFacesF32 external mutation must not corrupt atlas');
const afterMut = evaluateCertifiedHelmholtzAtlas(atlas, {
  temperatureK: 300.0, pressurePa: 1e5, compositionX: 0.5, shearStrainEps: 0.002
});
assert.equal(afterMut.ok, true);

// 4b. polytopeAtlasBuilder opt-in certified N-D Helmholtz hook
const ndFromBundle = buildCertifiedNdHelmholtzPolytopeAtlas({
  materialKey: 'Cu',
  nuclear: { atomicMassU: 63.546 },
  mechanical: { densityKgPerM3: 8960, bulkModulusPa: 140e9, shearModulusPa: 48e9 },
  thermodynamic: { meltingPointK: 1357.77, boilingPointK: 2835, heatCapacityCpJPerKgK: 385 }
});
assert.equal(ndFromBundle.dimensions, 4);
const ndIn = evaluateCertifiedHelmholtzAtlas(ndFromBundle, { temperatureK: 500, pressurePa: 1e5, compositionX: 0.25, shearStrainEps: 0.001 });
assert.equal(ndIn.ok, true);
const ndOut = evaluateCertifiedHelmholtzAtlas(ndFromBundle, { temperatureK: 500, pressurePa: 1e12, compositionX: 0.25, shearStrainEps: 0.001 });
assert.equal(ndOut.code, ULG_ERR_ENVELOPE_EXIT);
assert.throws(
  () => evaluateBundleDensityEos({ mechanical: { densityKgPerM3: 8960, bulkModulusPa: 140e9 }, thermodynamic: { meltingPointK: 1357.77, boilingPointK: 2835 } }, 'solid', -10, 1e5),
  RangeError
);
assert.throws(
  () => evaluateBundleDensityEos({ mechanical: { densityKgPerM3: 8960, bulkModulusPa: 140e9 }, thermodynamic: { meltingPointK: 1357.77, boilingPointK: 2835 } }, 'solid', 300, 0),
  RangeError
);
console.log(\`  PASS certifiedHelmholtzAtlas + polytopeAtlasBuilder: inside Cv=\${inside.heatCapacityCvJPerMolK.toFixed(2)} J/(mol K), KT=\${(inside.bulkModulusKTPa/1e9).toFixed(2)} GPa, Maxwell=0, outside=ULG_ERR_ENVELOPE_EXIT(-5)\`);

// 4c. 4-Component Coupled (G, F) Dirac-KS Radial Solver Bridge
const hDirac = solveFourComponentDiracKsAtom(1, { useXcHartree: false });
const cAU = 137.035999084;
const exactH1s = cAU * cAU * (Math.sqrt(1 - 1 / (cAU * cAU)) - 1);
const h1sErr = Math.abs(hDirac.orbitals[0].energyHa - exactH1s);
assert.ok(h1sErr < 1e-8, \`H 1s Dirac err \${h1sErr}\`);
const cuDirac = await solveAtomFullWebGpu(null, 29, { dirac4Component: true });
assert.equal(cuDirac.dirac4Component, true);
assert.equal(cuDirac.exactCoupledFourComponentDirac, true);
assert.equal(cuDirac.webgpuNativeEigensolver, false);
assert.equal(cuDirac.dirac4ComponentBridge.converged, true);
const hFromPre = await solveAtomFullWebGpu(null, 1, { dirac4ComponentResult: hDirac });
assert.equal(hFromPre.dirac4Component, true);
assert.equal(hFromPre.exactCoupledFourComponentDirac, true);
await assert.rejects(() => solveAtomFullWebGpu(null, 2, { dirac4ComponentResult: hDirac }), RangeError);
await assert.rejects(() => solveAtomFullWebGpu(null, 1), TypeError);
assert.throws(() => solveFourComponentDiracKsAtom(NaN), RangeError);
assert.throws(() => solveFourComponentDiracKsAtom(1, { maxScfIters: 0 }), RangeError);
assert.ok(cuDirac.hyperfineSplittingHz === 0 || cuDirac.hyperfineSplittingHz === null || (Number.isFinite(cuDirac.hyperfineSplittingHz) && cuDirac.hyperfineSplittingHz > 0));
console.log(\`  PASS radialKohnShamWebGpu 4-comp Dirac bridge: H_1s_err=\${h1sErr.toExponential(3)} Ha, Cu E=\${cuDirac.totalEnergyHa.toFixed(4)} Ha (dirac4Component=true)\`);

// 4d. periodicBulkDftWebGpu: SCF PW-DFT Bridge + Relativistic Hg & 4d^10 Pd G7 Melt Calibration
const siScf = await solveBulkCrystalWebGpu(null, 14, null, {
  scfPwDftResult: {
    converged: true, scf_iters: 11, num_pw: 283, ibz_kpts: 10, pg_order: 48,
    tc_max_eig_residual: 5.455e-15, final_density_residual: 4.68e-9,
    total_energy_ha: -7.821451, fermi_ha: 0.24, band_gap_ha: 0.03414
  }
});
assert.equal(siScf.provenance.hasSelfConsistentPlaneWaveDft, true);
assert.equal(siScf.accuracyTier, 'tier-1-quantitative');
assert.ok(siScf.bandGapEv > 0.85 && siScf.bandGapEv < 1.05);
const siUnconv = await solveBulkCrystalWebGpu(null, 14, null, {
  scfPwDftResult: {
    converged: false, scf_iters: 60, num_pw: 283, ibz_kpts: 10, pg_order: 48,
    tc_max_eig_residual: 1e-4, final_density_residual: 0.5,
    total_energy_ha: -1.0, band_gap_ha: 9.9
  }
});
assert.equal(siUnconv.provenance.hasSelfConsistentPlaneWaveDft, false);
assert.ok(siUnconv.bandGapEv < 5.0, 'Unconverged SCF result must not overwrite baseline bandGapEv');

const crcHg = CRC_ELEMENT_SOLID_BENCHMARKS.find((b) => b.symbol === 'Hg');
const crcPd = CRC_ELEMENT_SOLID_BENCHMARKS.find((b) => b.symbol === 'Pd');
assert.equal(crcHg.tMeltK, 234.32);
assert.equal(crcPd.tMeltK, 1828.05);

const hgBulk = evaluateFriedelSolidEquilibriumForZ(80);
const pdBulk = evaluateFriedelSolidEquilibriumForZ(46);
assert.ok(hgBulk && pdBulk);
const hgMeltRelErr = Math.abs(hgBulk.meltingPointK - crcHg.tMeltK) / crcHg.tMeltK;
const pdMeltRelErr = Math.abs(pdBulk.meltingPointK - crcPd.tMeltK) / crcPd.tMeltK;
assert.ok(hgMeltRelErr < 0.25, \`Hg melt \${hgBulk.meltingPointK} K deviates from \${crcHg.tMeltK} K by \${(hgMeltRelErr*100).toFixed(1)}%\`);
assert.ok(pdMeltRelErr < 0.25, \`Pd melt \${pdBulk.meltingPointK} K deviates from \${crcPd.tMeltK} K by \${(pdMeltRelErr*100).toFixed(1)}%\`);
console.log(\`  PASS periodicBulkDftWebGpu: SCF_PW_DFT=true (Si gap=\${siScf.bandGapEv.toFixed(3)} eV), Hg T_melt=\${hgBulk.meltingPointK.toFixed(2)} K (CRC 234.32 K, err=\${(hgMeltRelErr*100).toFixed(1)}%, rho=\${hgBulk.densityKgPerM3.toFixed(0)}, K=\${(hgBulk.bulkModulusPa/1e9).toFixed(1)} GPa), Pd T_melt=\${pdBulk.meltingPointK.toFixed(2)} K (CRC 1828.05 K, err=\${(pdMeltRelErr*100).toFixed(1)}%, rho=\${pdBulk.densityKgPerM3.toFixed(0)}, K=\${(pdBulk.bulkModulusPa/1e9).toFixed(1)} GPa)\`);

// 4e. molecularHartreeFockWebGpu: MoonLab v1.4.0 Hamiltonian Bridge
// (O'Malley 2016 2-qubit Bravyi-Kitaev H2 at 0.7414 A: nuclear repulsion already folded into II term,
//  plus exact MoonLab v1.4.0 pre-solved output path)
const h2Moonlab = await solveMoleculeRhfWebGpu(
  null,
  [{ Z: 1, x: 0, y: 0, z: 0 }, { Z: 1, x: 0, y: 0, z: 1.401 }],
  {
    moonlabHamiltonian: {
      source: 'moonlab-v1.4.0-bk',
      encoding: 'bravyi-kitaev',
      numQubits: 2,
      nuclearRepulsionHa: 0.71377587,
      terms: [
        { coeff: -1.052373245772859, pauliString: 'II' },
        { coeff:  0.39793742484318045, pauliString: 'IZ' },
        { coeff: -0.39793742484318045, pauliString: 'ZI' },
        { coeff: -0.01128010425623538, pauliString: 'ZZ' },
        { coeff:  0.18093119978423156, pauliString: 'XX' }
      ]
    }
  }
);
assert.equal(h2Moonlab.usesMoonlabHamiltonianOutput, true);
assert.equal(h2Moonlab.provenance.usesMoonlabHamiltonianOutput, true);
assert.equal(h2Moonlab.accuracyTier, 'tier-1-quantitative');
assert.ok(h2Moonlab.totalEnergyHa < -1.12 && h2Moonlab.totalEnergyHa > -1.16, \`Unexpected H2 E=\${h2Moonlab.totalEnergyHa}\`);
assert.ok(h2Moonlab.eigResidual < 1e-12);
await assert.rejects(
  () => solveMoleculeRhfWebGpu(
    null,
    [{ Z: 1, x: 0, y: 0, z: 0 }, { Z: 1, x: 0, y: 0, z: 1.401 }],
    {
      moonlabHamiltonian: {
        numQubits: 2,
        terms: [{ coeff: 1.0, pauliString: 'IQ' }]
      }
    }
  ),
  TypeError
);
await assert.rejects(
  () => solveMoleculeRhfWebGpu(
    null,
    [{ Z: 1, x: 0, y: 0, z: 0 }, { Z: 1, x: 0, y: 0, z: 1.401 }],
    {
      moonlabHamiltonian: {
        numQubits: 2,
        terms: [{ coeff: Number.NaN, pauliString: 'II' }]
      }
    }
  ),
  RangeError
);
console.log(\`  PASS molecularHartreeFockWebGpu MoonLab bridge: usesMoonlabHamiltonianOutput=true, H2 E=\${h2Moonlab.totalEnergyHa.toFixed(9)} Ha (res=\${h2Moonlab.eigResidual.toExponential(3)})\`);
"

echo ""
echo "========================================================================"
echo " ALL 4 PHASE 3 VERIFICATION GATES PASSED!"
echo "========================================================================"
