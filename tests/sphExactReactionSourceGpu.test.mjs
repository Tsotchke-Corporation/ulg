import test from 'node:test';
import {
  assertCanonicalNineLimbLedgerReplacement,
  assertRetired63LimbModuleRemoved,
  assertRetired63LimbStubsFailClosed
} from './helpers/sphRetired63LimbContract.js';

test('retired 63-limb exact reaction source selection route fails closed in production', () => {
  assertRetired63LimbModuleRemoved('src/runtime/sph/sphExactReactionSourceGpu.js');
  assertRetired63LimbStubsFailClosed([
    'acquireSphExactReactionSourceSelectionRead',
    'runSphExactReactionOutputCandidateWebGpu',
    'runSphExactReactionSourceSelectionWebGpu'
  ]);
});

test('canonical 9-limb 2^-149 integer ledger replaces retired 63-limb reaction source selection', () => {
  assertCanonicalNineLimbLedgerReplacement();
});
