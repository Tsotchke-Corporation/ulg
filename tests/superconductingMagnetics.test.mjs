import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SC_FIELD_NPHI,
  SC_FIELD_NR,
  SC_FIELD_NZ,
  SC_FIELD_VOXELS,
  ULG_SUPERCONDUCTING_MAGNETICS_SCHEMA,
  buildSuperconductingCoilAssembly,
  evaluateRawBiotSavartHost,
  invertSymmetricMatrix,
  registerSuperconductingMagneticsModule
} from '../src/runtime/em/superconductingMagneticsGpu.js';
import { createSimulationModuleRegistry } from '../src/runtime/simulationModuleRegistry.js';

test('Neumann mutual-inductance matrix inversion is exact to <1e-10', () => {
  const M = new Float64Array([
    4.0, 1.2, 0.3,
    1.2, 3.5, 0.8,
    0.3, 0.8, 2.8
  ]);
  const inv = invertSymmetricMatrix(M, 3);
  for (let i = 0; i < 3; i += 1) {
    for (let j = 0; j < 3; j += 1) {
      let s = 0;
      for (let k = 0; k < 3; k += 1) s += M[i * 3 + k] * inv[k * 3 + j];
      assert.ok(Math.abs(s - (i === j ? 1 : 0)) < 1e-10, `M * M^-1 [${i},${j}] = ${s}`);
    }
  }
});

test('Zero-rescale raw Biot-Savart hits 5.3 T ITER, 3.0 T W7-X & 8.2 T LHC strictly from N_turns * I (scale == 1.0)', () => {
  // 1. ITER Tokamak: 18 D-shaped TF coils (134 turns * 68 kA) + 6 PF coils
  const tok = buildSuperconductingCoilAssembly({ facility: 'tokamak', geom: { R0: 6.2, a: 2.0, kappa: 1.7, delta: 0.33, B0: 5.3, Ip: 15.0 } });
  assert.equal(tok.schema, ULG_SUPERCONDUCTING_MAGNETICS_SCHEMA);
  assert.ok(tok.circuitCount >= 24, `Tokamak must build 18 TF + 6 PF circuits, got ${tok.circuitCount}`);
  assert.ok(tok.rawInitialProbeB.Bmag > 4.95 && tok.rawInitialProbeB.Bmag < 5.75,
    `Raw ITER Biot-Savart (scale=1.0) must hit ~5.3 T, got ${tok.rawInitialProbeB.Bmag.toFixed(3)} T`);
  // Linearity check: halving all coil currents must halve raw B exactly!
  const halfCurr = tok.circuits.map((c) => c.nominalI * 0.5);
  const bHalf = evaluateRawBiotSavartHost(tok.segData, tok.segCount, tok.probePos, halfCurr);
  assert.ok(Math.abs(bHalf.Bmag / tok.rawInitialProbeB.Bmag - 0.5) < 1e-4, 'Raw Biot-Savart must be strictly linear in I');

  // 2. W7-X Stellarator: 40 modular TF + 4 balanced (+I,-I,+I,-I) l=2 helical windings (exact 0 net toroidal current!)
  const stel = buildSuperconductingCoilAssembly({ facility: 'stellarator', geom: { R0: 5.5, a: 0.85, kappa: 1.95, fieldPeriods: 5, B0: 3.0 } });
  const helSum = stel.circuits.filter((c) => c.role === 1).reduce((a, c) => a + c.nominalI, 0);
  assert.ok(Math.abs(helSum) < 1e-6, `Balanced helical windings must sum to exact 0 net toroidal current, got ${helSum}`);
  assert.ok(stel.rawInitialProbeB.Bmag > 2.75 && stel.rawInitialProbeB.Bmag < 3.35,
    `Raw W7-X Biot-Savart (scale=1.0) must hit ~3.0 T, got ${stel.rawInitialProbeB.Bmag.toFixed(3)} T`);

  // 3. LHC Accelerator: cos(theta) dipoles + cos(2*theta) normal FODO quadrupoles
  const lhc = buildSuperconductingCoilAssembly({ facility: 'accelerator', geom: { ringR: 8.2, pipeR: 0.72, dipoleFieldT: 8.33, quadGradientTM: 220.0 } });
  assert.ok(lhc.rawInitialProbeB.By > 7.5 && lhc.rawInitialProbeB.By < 8.9,
    `Raw LHC cos(theta) dipole Biot-Savart (scale=1.0) must hit ~8.2 T vertical B_y, got ${lhc.rawInitialProbeB.By.toFixed(3)} T`);

  // Verify FODO alternating-gradient quadrupole polarity flips across adjacent sectors strictly from coil currents!
  const phi0 = Math.PI / 12; // Midpoint of sector 0 (+quad)
  const phi1 = (3 * Math.PI) / 12; // Midpoint of sector 1 (-quad)
  const gradAt = (phi) => {
    const bC = evaluateRawBiotSavartHost(lhc.segData, lhc.segCount, [8.2 * Math.cos(phi), 0, 8.2 * Math.sin(phi)]);
    const bR = evaluateRawBiotSavartHost(lhc.segData, lhc.segCount, [8.32 * Math.cos(phi), 0, 8.32 * Math.sin(phi)]);
    return (bR.By - bC.By) / 0.12;
  };
  const g0 = gradAt(phi0);
  const g1 = gradAt(phi1);
  assert.ok(g0 * g1 < -1.0, `Adjacent LHC FODO cos(2*theta) quadrupole sectors must have opposite-sign strong focusing gradients (g0=${g0.toFixed(2)}, g1=${g1.toFixed(2)} T/m)`);

  // Module registration check
  const reg = createSimulationModuleRegistry();
  registerSuperconductingMagneticsModule(reg);
  assert.equal(reg.hasModule('superconducting-magnetics-gpu@1'), true);
  assert.equal(SC_FIELD_VOXELS, SC_FIELD_NPHI * SC_FIELD_NR * SC_FIELD_NZ);
});
