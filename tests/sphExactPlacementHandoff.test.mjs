import test from 'node:test';
import {
  assertCanonicalNineLimbLedgerReplacement,
  assertRetired63LimbModuleRemoved,
  assertRetired63LimbStubsFailClosed
} from './helpers/sphRetired63LimbContract.js';

test('retired 63-limb exact placement handoff and history route fails closed in production', () => {
  assertRetired63LimbModuleRemoved('src/runtime/sph/sphExactReactionSourceGpu.js');
  assertRetired63LimbModuleRemoved('src/runtime/sph/sphExactResidentProductHistoryWgsl.js');
  assertRetired63LimbStubsFailClosed([
    'prepareSphExactHistoryG2p',
    'prepareSphExactHistoryP2g',
    'prepareSphExactHistoryGasViews',
    'createSphExactHistoryGasVolumeWgsl',
    'createSphExactResidentProductHistoryPackWgsl',
    'createSphExactResidentProductHistorySourceRowChecksWgsl'
  ]);
});

test('canonical 9-limb 2^-149 integer ledger replaces retired 63-limb placement handoff', () => {
  assertCanonicalNineLimbLedgerReplacement();
});
