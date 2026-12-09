import test from 'node:test';
import {
  assertCanonicalNineLimbLedgerReplacement,
  assertRetired63LimbModuleRemoved,
  assertRetired63LimbStubsFailClosed
} from './helpers/sphRetired63LimbContract.js';

test('retired 63-limb exact reaction placement capture/merge route fails closed in production', () => {
  assertRetired63LimbModuleRemoved('src/runtime/sph/sphExactReactionSourceGpu.js');
  assertRetired63LimbModuleRemoved('src/runtime/sph/sphExactPlacementCaptureWgsl.js');
  assertRetired63LimbModuleRemoved('src/runtime/sph/sphExactPlacementCaptureMergeWgsl.js');
  assertRetired63LimbStubsFailClosed([
    'sphExactPlacementCaptureLayout',
    'sphExactPlacementCapturePipelineDescriptors',
    'planSphExactPlacementCaptureWorkgroups',
    'sphExactPlacementCaptureMergeLayout',
    'createSphExactPlacementCaptureMergeWgsl'
  ]);
});

test('canonical 9-limb 2^-149 integer ledger replaces retired 63-limb placement source capture', () => {
  assertCanonicalNineLimbLedgerReplacement();
});
