import test from 'node:test';
import assert from 'node:assert/strict';
import { referenceDyadic53Packet as round } from './fixtures/sphTransferPacketReference.js';
import {
  assertCanonicalNineLimbLedgerReplacement,
  assertRetired63LimbModuleRemoved,
  assertRetired63LimbStubsFailClosed
} from './helpers/sphRetired63LimbContract.js';

test('packet oracle rounds halfway cases to even and carries without losing the exponent', () => {
  assert.deepEqual(round({ n: (1n << 53n) + 1n, d: 1n, e: -53 }), { n: 1n, d: 1n, e: 0 });
  assert.deepEqual(round({ n: (1n << 53n) + 3n, d: 1n, e: -53 }), { n: (1n << 51n) + 1n, d: 1n, e: -51 });
  assert.deepEqual(round({ n: (1n << 54n) - 1n, d: 1n, e: -53 }), { n: 1n, d: 1n, e: 1 });
  assert.deepEqual(round({ n: -((1n << 53n) + 1n), d: 1n, e: -53 }), { n: -1n, d: 1n, e: 0 });
});

test('retired 63-limb conservative transfer packet route fails closed in favor of canonical 9-limb ledger', () => {
  assertRetired63LimbModuleRemoved('src/runtime/sph/sphExactRationalQuantityWgsl.js');
  assertRetired63LimbStubsFailClosed(['sphExactPlacementQuantityLayout']);
  assertCanonicalNineLimbLedgerReplacement();
});
