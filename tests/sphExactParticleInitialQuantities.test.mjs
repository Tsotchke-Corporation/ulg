import assert from 'node:assert/strict';
import test from 'node:test';
import { createSphExactMassFormat } from '../ulg-gpu-abi/src/sphExactMassInventory.js';
import { encodeSphExactParticleInitialQuantities } from '../src/runtime/sph/sphExactParticleInitialQuantities.js';
import { RETIRED_63_LIMB_ERROR_MESSAGE } from '../src/runtime/sph/sphRetiredExactStubs.js';
import {
  assertCanonicalNineLimbLedgerReplacement,
  assertRetired63LimbModuleRemoved,
  assertRetired63LimbStubsFailClosed
} from './helpers/sphRetired63LimbContract.js';

test('retired 63-limb initial particle quantities route fails closed in production', () => {
  assertRetired63LimbModuleRemoved('src/runtime/sph/sphExactRationalQuantityWgsl.js');
  assertRetired63LimbModuleRemoved('src/runtime/sph/sphExactPlacementQuantityWgsl.js');
  assertRetired63LimbStubsFailClosed([
    'sphExactPlacementQuantityLayout',
    'prepareSphExactG2pQuantities',
    'appendSphExactG2pFinalizerWgsl'
  ]);

  const format = createSphExactMassFormat({ wordCount: 9, quantumExponent: -149 });
  const seed = {
    format,
    packed: {
      particleCount: 1,
      state: new Float32Array(8),
      thermo: new Float32Array(12),
      metadata: [{ initialPhaseReferenceMatchesMass: true, molarMassBits: 0x3f800000 }]
    },
    massesKg: [0]
  };
  assert.throws(
    () => encodeSphExactParticleInitialQuantities(seed, null),
    /Complete original cold mechanics rows required/
  );
  assert.throws(
    () => encodeSphExactParticleInitialQuantities(seed, new Float32Array(32)),
    (error) => error.message.includes(RETIRED_63_LIMB_ERROR_MESSAGE)
      && error.message.includes('sphExactPlacementQuantityLayout')
  );
});

test('canonical 9-limb 2^-149 integer ledger replaces retired 63-limb initial particle quantities', () => {
  assertCanonicalNineLimbLedgerReplacement();
});
