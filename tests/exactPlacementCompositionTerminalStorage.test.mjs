import test from 'node:test';
import {
  assertCanonicalNineLimbLedgerReplacement,
  assertRetired63LimbModuleRemoved,
  assertRetired63LimbStubsFailClosed
} from './helpers/sphRetired63LimbContract.js';

test('retired 63-limb exact placement terminal storage route fails closed in production', () => {
  assertRetired63LimbModuleRemoved('src/runtime/sph/sphExactReactionSourceGpu.js');
  assertRetired63LimbModuleRemoved('src/runtime/sph/sphExactPlacementTerminalWgsl.js');
  assertRetired63LimbStubsFailClosed([
    'createSphExactPlacementPhysicalTerminalWgsl',
    'createSphExactPlacementQuantityTerminalWgsl',
    'createSphExactPlacementMassTerminalWgsl',
    'createSphExactPlacementResidualPhysicalTerminalWgsl',
    'createSphExactPlacementLedgerTerminalWgsl',
    'planSphExactPlacementTerminalWorkgroups'
  ]);
});

test('canonical 9-limb 2^-149 integer ledger replaces retired 63-limb placement terminal storage', () => {
  assertCanonicalNineLimbLedgerReplacement();
});
