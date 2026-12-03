import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rhf, diatomicCurve, reactionEnergyHa } from '../src/runtime/electronicStructure/molecularHartreeFock.js';

test('H2 RHF/STO-3G energy and bond length match the known reference', () => {
  const { equilibriumRBohr, minEnergyHa } = diatomicCurve(1, 1, [1.0, 1.2, 1.3, 1.39, 1.5, 1.8, 2.5]);
  assert.ok(Math.abs(minEnergyHa - (-1.1167)) < 5e-3, `E ${minEnergyHa}`);
  assert.ok(equilibriumRBohr > 1.2 && equilibriumRBohr < 1.6, `R ${equilibriumRBohr}`);
  // Bonding really emerges: a finite-R minimum below both compressed and separated geometries.
  const short = rhf([{ Z: 1, position: [0, 0, 0] }, { Z: 1, position: [0, 0, 1.0] }]).totalEnergyHa;
  const longR = rhf([{ Z: 1, position: [0, 0, 0] }, { Z: 1, position: [0, 0, 2.5] }]).totalEnergyHa;
  assert.ok(minEnergyHa < short && minEnergyHa < longR);
});

test('water (O 2p orbitals) matches the known RHF/STO-3G total energy', () => {
  const e = rhf([
    { Z: 8, position: [0, 0, 0] },
    { Z: 1, position: [1.43, 0, 1.108] },
    { Z: 1, position: [-1.43, 0, 1.108] }
  ]);
  assert.equal(e.nBasis, 7);
  assert.equal(e.nElectrons, 10);
  assert.ok(Math.abs(e.totalEnergyHa - (-74.96)) < 0.02, `E ${e.totalEnergyHa}`);
});

test('CO binds at a sensible bond length with the known energy', () => {
  const { equilibriumRBohr, minEnergyHa } = diatomicCurve(6, 8, [1.8, 2.0, 2.13, 2.2, 2.4, 2.8]);
  assert.ok(equilibriumRBohr > 2.0 && equilibriumRBohr < 2.4, `R ${equilibriumRBohr}`);
  assert.ok(Math.abs(minEnergyHa - (-111.22)) < 0.02, `E ${minEnergyHa}`);
});

test('reaction energy is computed from first principles and conserves nuclei', () => {
  // Water-gas shift: CO + H2O -> CO2 + H2 (all closed-shell).
  const CO = [{ Z: 6, position: [0, 0, 0] }, { Z: 8, position: [0, 0, 2.13] }];
  const H2O = [{ Z: 8, position: [0, 0, 0] }, { Z: 1, position: [1.43, 0, 1.108] }, { Z: 1, position: [-1.43, 0, 1.108] }];
  const CO2 = [{ Z: 6, position: [0, 0, 0] }, { Z: 8, position: [0, 0, 2.2] }, { Z: 8, position: [0, 0, -2.2] }];
  const H2 = [{ Z: 1, position: [0, 0, 0] }, { Z: 1, position: [0, 0, 1.39] }];
  const dE = reactionEnergyHa([CO, H2O], [CO2, H2]);
  assert.ok(Number.isFinite(dE));
  // Nucleus conservation is enforced.
  assert.throws(() => reactionEnergyHa([CO], [H2]), /not balanced/);
});

import { uhf, atomEnergyHa, atomizationEnergyHa } from '../src/runtime/electronicStructure/molecularHartreeFock.js';

test('UHF atom energies match STO-3G HF references and reduce to RHF for closed shells', () => {
  assert.ok(Math.abs(atomEnergyHa(1) - (-0.4666)) < 5e-3); // H
  assert.ok(Math.abs(atomEnergyHa(8) - (-73.804)) < 0.02); // O (triplet)
  const o = uhf([{ Z: 8, position: [0, 0, 0] }], { multiplicity: 3 });
  assert.equal(o.nAlpha, 5);
  assert.equal(o.nBeta, 3);
  // Closed-shell H2: UHF == RHF.
  const u = uhf([{ Z: 1, position: [0, 0, 0] }, { Z: 1, position: [0, 0, 1.39] }], { multiplicity: 1 });
  assert.ok(Math.abs(u.totalEnergyHa - rhf([{ Z: 1, position: [0, 0, 0] }, { Z: 1, position: [0, 0, 1.39] }]).totalEnergyHa) < 1e-4);
});

test('atomization energy is derived, bound, and the right order of magnitude', () => {
  const HA_EV = 27.211386;
  const h2 = atomizationEnergyHa([{ Z: 1, position: [0, 0, 0] }, { Z: 1, position: [0, 0, 1.39] }]);
  const eV = h2.atomizationEnergyHa * HA_EV;
  assert.ok(eV > 0, 'H2 must be bound'); // Σ atoms above the molecule
  assert.ok(eV > 3 && eV < 7, `H2 atomization ${eV.toFixed(2)} eV (exp 4.75; HF/STO-3G qualitative)`);
});

import { mp2 } from '../src/runtime/electronicStructure/molecularHartreeFock.js';

test('MP2 adds the correlation energy HF misses (H2 correlation is exact for STO-3G)', () => {
  const r = mp2([{ Z: 1, position: [0, 0, 0] }, { Z: 1, position: [0, 0, 1.4] }]);
  assert.ok(r.mp2CorrelationHa < 0, 'correlation must lower the energy');
  assert.ok(Math.abs(r.mp2CorrelationHa - (-0.0131)) < 1e-3, `H2 Ecorr ${r.mp2CorrelationHa}`);
  assert.ok(r.totalEnergyHa < r.hfEnergyHa);
  // Water: all-electron MP2 correlation is a few ×10^-2 Ha and lowers the energy.
  const w = mp2([{ Z: 8, position: [0, 0, 0] }, { Z: 1, position: [1.43, 0, 1.108] }, { Z: 1, position: [-1.43, 0, 1.108] }]);
  assert.ok(w.mp2CorrelationHa < -0.01 && w.mp2CorrelationHa > -0.1);
  assert.ok(w.totalEnergyHa < w.hfEnergyHa);
});

import { optimizeGeometry, bondLength, bondAngle } from '../src/runtime/electronicStructure/molecularHartreeFock.js';

test('geometry optimization predicts molecular structure from first principles', () => {
  // H2 relaxes from a stretched guess to near the STO-3G equilibrium (~1.39 bohr).
  const h2 = optimizeGeometry([{ Z: 1, position: [0, 0, 0] }, { Z: 1, position: [0, 0, 1.7] }]);
  const r = bondLength(h2.atoms, 0, 1);
  assert.ok(r > 1.25 && r < 1.45, `H2 R ${r.toFixed(3)} bohr`);
  // Water: bond length ~0.99 A (1.87 bohr) and angle ~100 deg come out of the energy.
  const w = optimizeGeometry([{ Z: 8, position: [0, 0, 0] }, { Z: 1, position: [1.7, 0, 0.9] }, { Z: 1, position: [-1.6, 0, 1.0] }]);
  const oh = bondLength(w.atoms, 0, 1);
  const angle = bondAngle(w.atoms, 1, 0, 2);
  assert.ok(oh > 1.7 && oh < 2.0, `OH ${oh.toFixed(3)} bohr`);
  assert.ok(angle > 95 && angle < 112, `HOH angle ${angle.toFixed(1)} deg`);
});

import { populationAnalysis } from '../src/runtime/electronicStructure/molecularHartreeFock.js';

test('population analysis reads bonding off the wavefunction (charges + bond orders)', () => {
  const h2mol = [{ Z: 1, position: [0, 0, 0] }, { Z: 1, position: [0, 0, 1.39] }];
  const h2 = populationAnalysis(rhf(h2mol), h2mol);
  assert.ok(Math.abs(h2.bondOrders[0][1] - 1) < 0.05, `H2 bond order ${h2.bondOrders[0][1]}`);
  assert.ok(Math.abs(h2.charges[0]) < 1e-2);

  const wmol = [{ Z: 8, position: [0, 0, 0] }, { Z: 1, position: [1.43, 0, 1.108] }, { Z: 1, position: [-1.43, 0, 1.108] }];
  const w = populationAnalysis(rhf(wmol), wmol);
  assert.ok(w.charges[0] < -0.2, 'O should be negative'); // polar O-H
  assert.ok(w.charges[1] > 0.1 && w.charges[2] > 0.1, 'H should be positive');
  assert.ok(Math.abs(w.charges[0] + w.charges[1] + w.charges[2]) < 1e-6, 'charge conserved');
  assert.ok(w.bondOrders[0][1] > 0.8 && w.bondOrders[0][1] < 1.2, 'O-H ~ single bond');

  // Multiple bonds show up as bond order > 2.
  const n2mol = [{ Z: 7, position: [0, 0, 0] }, { Z: 7, position: [0, 0, 2.07] }];
  assert.ok(populationAnalysis(rhf(n2mol), n2mol).bondOrders[0][1] > 2, 'N2 multiple bond');
});

import { vibrationalFrequencies } from '../src/runtime/electronicStructure/molecularHartreeFock.js';

test('vibrational analysis: H2 has one real stretch mode (HF/STO-3G overestimates)', () => {
  const opt = optimizeGeometry([{ Z: 1, position: [0, 0, 0] }, { Z: 1, position: [0, 0, 1.39] }]);
  const { vibrationsCm1 } = vibrationalFrequencies(opt.atoms);
  assert.equal(vibrationsCm1.length, 1); // 3N-5 = 1 for a diatomic
  assert.ok(vibrationsCm1[0] > 4000 && vibrationsCm1[0] < 6500, `H2 stretch ${vibrationsCm1[0].toFixed(0)} cm-1 (exp 4401; HF/STO-3G high)`);
});

import { bornOppenheimerMD } from '../src/runtime/electronicStructure/molecularHartreeFock.js';

test('Born-Oppenheimer MD: H2 oscillates on the PES with conserved energy', () => {
  const md = bornOppenheimerMD([{ Z: 1, position: [0, 0, 0] }, { Z: 1, position: [0, 0, 1.6] }], { dtAu: 8, steps: 80 });
  const Rs = md.trajectory.map((s) => bondLength(s.positions.map((p) => ({ position: p })), 0, 1));
  const minR = Math.min(...Rs);
  const maxR = Math.max(...Rs);
  assert.ok(maxR - minR > 0.2, 'bond should oscillate'); // released from a stretched geometry
  assert.ok(minR < 1.5, 'compresses past equilibrium');
  // Velocity Verlet conserves total energy to a small fraction.
  const drift = md.energyDriftHa / Math.abs(md.trajectory[0].totalHa);
  assert.ok(drift < 5e-3, `energy drift ${(drift * 100).toFixed(3)}%`);
});

test('extended STO-3G basis (period 2-3) matches published atomic energies', () => {
  // Closed-shell atoms: total RHF/STO-3G energy should match the literature values for these Z.
  const cases = [[4, -14.35188], [10, -126.60453], [12, -197.00735], [18, -521.22288]];
  for (const [Z, ref] of cases) {
    const e = rhf([{ Z, position: [0, 0, 0] }]).totalEnergyHa;
    assert.ok(Math.abs(e - ref) < 0.02, `Z=${Z}: ${e} vs ${ref}`);
  }
});

test('RHF/UHF cold-start cache isolates basis centers from caller in-place mutations and keeps NEB deterministic', async () => {
  const { rhfAnalyticGradient, climbingImageNEB } = await import('../src/runtime/electronicStructure/molecularHartreeFock.js');
  const posB = [0, 0, 1.4];
  const mol = [{ Z: 1, position: [0, 0, 0] }, { Z: 1, position: posB }];
  const r1 = rhf(mol);
  assert.deepEqual(r1.basis[1].center, [0, 0, 1.4]);
  // In-place mutation of caller position array must NOT poison rhfColdCache.
  posB[2] = 99.0;
  const freshMol = [{ Z: 1, position: [0, 0, 0] }, { Z: 1, position: [0, 0, 1.4] }];
  const r2 = rhf(freshMol);
  assert.deepEqual(r2.basis[1].center, [0, 0, 1.4]);
  const gCached = rhfAnalyticGradient(freshMol);
  const gClean = rhfAnalyticGradient([{ Z: 1, position: [0, 0, 0] }, { Z: 1, position: [0, 0, 1.40000001] }]);
  assert.ok(
    Math.abs(gCached.gradientHaPerBohr[0][2] - gClean.gradientHaPerBohr[0][2]) < 1e-4,
    `analytic gradient must not be poisoned by caller mutation: ${gCached.gradientHaPerBohr[0][2]} vs ${gClean.gradientHaPerBohr[0][2]}`
  );

  // Same isolation for UHF cold cache + Float64Array coordinates.
  const uPosB = new Float64Array([0, 0, 1.5]);
  uhf([{ Z: 1, position: new Float64Array([0, 0, 0]) }, { Z: 1, position: uPosB }], { multiplicity: 1 });
  uPosB[2] = -42.0;
  const u2 = uhf([{ Z: 1, position: [0, 0, 0] }, { Z: 1, position: [0, 0, 1.5] }], { multiplicity: 1 });
  assert.deepEqual(u2.basis[1].center, [0, 0, 1.5]);

  // Two consecutive climbingImageNEB runs on identical inputs must be bit-exact deterministic.
  const run1 = climbingImageNEB(
    [{ Z: 1, position: [0, 0, 0] }, { Z: 1, position: [0, 0, 1.2] }],
    [{ Z: 1, position: [0, 0, 0] }, { Z: 1, position: [0, 0, 2.0] }],
    { nImages: 3, maxSteps: 5 }
  );
  const run2 = climbingImageNEB(
    [{ Z: 1, position: [0, 0, 0] }, { Z: 1, position: [0, 0, 1.2] }],
    [{ Z: 1, position: [0, 0, 0] }, { Z: 1, position: [0, 0, 2.0] }],
    { nImages: 3, maxSteps: 5 }
  );
  assert.deepEqual(run1.energiesHa, run2.energiesHa);
  assert.equal(run1.maxForceHaPerBohr, run2.maxForceHaPerBohr);
  assert.deepEqual(run1.transitionStateAtoms, run2.transitionStateAtoms);
});
