import test from 'node:test';
import {
  assertCanonicalNineLimbLedgerReplacement,
  assertRetired63LimbModuleRemoved,
  assertRetired63LimbStubsFailClosed
} from './helpers/sphRetired63LimbContract.js';

test('retired 63-limb exact placement tiled chemistry budget route fails closed in production', () => {
  assertRetired63LimbModuleRemoved('src/runtime/sph/sphExactReactionSourceGpu.js');
  assertRetired63LimbModuleRemoved('src/runtime/sph/sphExactReactionChemistryBudgetWgsl.js');
  assertRetired63LimbStubsFailClosed([
    'encodeSphExactReactionChemistryMetadata',
    'sphExactReactionChemistryBudgetLayout',
    'planSphExactReactionChemistryBudgetDispatch',
    'sphExactReactionChemistryBudgetPipelineDescriptors',
    'createSphExactPlacementChemistryConsumeWgsl'
  ]);
});

test('canonical 9-limb 2^-149 integer ledger replaces retired 63-limb chemistry budget tiling', () => {
  assertCanonicalNineLimbLedgerReplacement();
});
