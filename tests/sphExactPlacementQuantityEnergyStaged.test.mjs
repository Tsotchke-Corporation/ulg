import test from 'node:test';
import {
  assertCanonicalNineLimbLedgerReplacement,
  assertRetired63LimbModuleRemoved,
  assertRetired63LimbStubsFailClosed
} from './helpers/sphRetired63LimbContract.js';

test('retired 63-limb staged placement caloric/energy route fails closed in production', () => {
  assertRetired63LimbModuleRemoved('src/runtime/sph/sphExactPlacementQuantityEnergyStagedGpu.js');
  assertRetired63LimbStubsFailClosed([
    'encodeSphExactPlacementCaloricMetadata',
    'sphExactPlacementReceiverCaloricLayout',
    'encodeSphExactPlacementReceiverCaloricParams',
    'createSphExactPlacementReceiverCaloricWgsl'
  ]);
});

test('canonical 9-limb 2^-149 integer ledger replaces retired 63-limb staged caloric energy', () => {
  assertCanonicalNineLimbLedgerReplacement();
});
