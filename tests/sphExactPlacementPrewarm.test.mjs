import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SPH_EXACT_PHYSICAL_PREPARATION_STAGES,
  SPH_EXACT_RECEIVER_PREPARATION_STAGES
} from '../src/runtime/sph/sphRetiredExactStubs.js';
import {
  assertCanonicalNineLimbLedgerReplacement,
  assertRetired63LimbModuleRemoved,
  assertRetired63LimbStubsFailClosed
} from './helpers/sphRetired63LimbContract.js';

test('retired 63-limb exact placement prewarm route fails closed with empty stage tables', () => {
  assertRetired63LimbModuleRemoved('src/runtime/sph/sphExactReactionSourceGpu.js');
  assert.deepEqual(SPH_EXACT_RECEIVER_PREPARATION_STAGES, []);
  assert.deepEqual(SPH_EXACT_PHYSICAL_PREPARATION_STAGES, []);
  assert.equal(Object.isFrozen(SPH_EXACT_RECEIVER_PREPARATION_STAGES), true);
  assert.equal(Object.isFrozen(SPH_EXACT_PHYSICAL_PREPARATION_STAGES), true);
  assertRetired63LimbStubsFailClosed([
    'sphExactPlacementEventPipelineDescriptors',
    'sphExactPlacementCapturePipelineDescriptors',
    'sphExactReactionChemistryBudgetPipelineDescriptors'
  ]);
});

test('canonical 9-limb 2^-149 integer ledger replaces retired 63-limb placement prewarm', () => {
  assertCanonicalNineLimbLedgerReplacement();
});
