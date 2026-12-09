import test from 'node:test';
import {
  assertCanonicalNineLimbLedgerReplacement,
  assertRetired63LimbModuleRemoved,
  assertRetired63LimbStubsFailClosed
} from './helpers/sphRetired63LimbContract.js';

test('retired 63-limb exact rational quantity WGSL route fails closed in production', () => {
  assertRetired63LimbModuleRemoved('src/runtime/sph/sphExactRationalQuantityWgsl.js');
  assertRetired63LimbStubsFailClosed([
    'sphExactPlacementQuantityLayout',
    'sphExactAerosolQuantityLayout',
    'encodeSphExactAerosolInitialQuantities'
  ]);
});

test('canonical 9-limb 2^-149 integer ledger replaces retired 63-limb exact rational quantities', () => {
  assertCanonicalNineLimbLedgerReplacement();
});
