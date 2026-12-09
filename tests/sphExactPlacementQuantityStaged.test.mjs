import test from 'node:test';
import {
  assertCanonicalNineLimbLedgerReplacement,
  assertRetired63LimbModuleRemoved,
  assertRetired63LimbStubsFailClosed
} from './helpers/sphRetired63LimbContract.js';

test('retired 63-limb staged placement quantities route fails closed in production', () => {
  assertRetired63LimbModuleRemoved('src/runtime/sph/sphExactPlacementQuantityStagedGpu.js');
  assertRetired63LimbModuleRemoved('src/runtime/sph/sphExactPlacementQuantityStagedWgsl.js');
  assertRetired63LimbStubsFailClosed([
    'prepareSphExactThermalQuantities',
    'appendSphExactThermalQuantityWgsl',
    'prepareSphExactVaporAerosolQuantities',
    'prepareSphExactVaporAerosolEndpoints'
  ]);
});

test('canonical 9-limb 2^-149 integer ledger replaces retired 63-limb staged placement quantities', () => {
  assertCanonicalNineLimbLedgerReplacement();
});
