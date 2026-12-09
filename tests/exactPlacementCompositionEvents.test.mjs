import test from 'node:test';
import {
  assertCanonicalNineLimbLedgerReplacement,
  assertRetired63LimbModuleRemoved,
  assertRetired63LimbStubsFailClosed
} from './helpers/sphRetired63LimbContract.js';

test('retired 63-limb exact placement composition events route fails closed in production', () => {
  assertRetired63LimbModuleRemoved('src/runtime/sph/sphExactReactionSourceGpu.js');
  assertRetired63LimbModuleRemoved('src/runtime/sph/sphExactPlacementEventDispositionWgsl.js');
  assertRetired63LimbStubsFailClosed([
    'sphExactPlacementEventDispositionLayout',
    'sphExactPlacementEventPipelineDescriptors',
    'sphExactPlacementPhysicalEvidenceLayout',
    'planSphExactPlacementPhysicalEvidenceDispatch',
    'createSphExactPlacementPhysicalEvidenceWgsl'
  ]);
});

test('canonical 9-limb 2^-149 integer ledger replaces retired 63-limb placement events', () => {
  assertCanonicalNineLimbLedgerReplacement();
});
