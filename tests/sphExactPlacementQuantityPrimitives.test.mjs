import test from 'node:test';
import {
  assertCanonicalNineLimbLedgerReplacement,
  assertRetired63LimbModuleRemoved,
  assertRetired63LimbStubsFailClosed
} from './helpers/sphRetired63LimbContract.js';

test('retired 63-limb placement quantity primitives route fails closed in production', () => {
  assertRetired63LimbModuleRemoved('src/runtime/sph/sphExactPlacementQuantityPrimitivesGpu.js');
  assertRetired63LimbModuleRemoved('src/runtime/sph/sphExactPlacementQuantityPrimitivesWgsl.js');
  assertRetired63LimbStubsFailClosed([
    'createSphExactPlacementPrivateCompanionRecoveryWgsl',
    'sphExactPlacementQuantityLayout'
  ]);
});

test('canonical 9-limb 2^-149 integer ledger replaces retired 63-limb placement quantity primitives', () => {
  assertCanonicalNineLimbLedgerReplacement();
});
