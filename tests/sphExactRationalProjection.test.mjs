import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createSphExactMassFormat,
  encodeSphExactMassUnits,
  projectSphExactMassF32Bits
} from '../ulg-gpu-abi/src/sphExactMassInventory.js';
import {
  assertCanonicalNineLimbLedgerReplacement,
  assertRetired63LimbModuleRemoved,
  assertRetired63LimbStubsFailClosed
} from './helpers/sphRetired63LimbContract.js';

test('retired 63-limb exact rational projection route fails closed while canonical 9-limb f32 projection passes', () => {
  assertRetired63LimbModuleRemoved('src/runtime/sph/sphExactRationalProjectionWgsl.js');
  assertRetired63LimbStubsFailClosed(['sphExactPlacementQuantityLayout']);
  assertCanonicalNineLimbLedgerReplacement();

  const format = createSphExactMassFormat({ wordCount: 9, quantumExponent: -149 });
  const oneWords = encodeSphExactMassUnits(1n << 149n, format);
  const zeroWords = encodeSphExactMassUnits(0n, format);
  const minSubnormalWords = encodeSphExactMassUnits(1n, format);
  assert.equal(oneWords.length, 9);
  assert.equal(projectSphExactMassF32Bits(oneWords, format).bits, 0x3f800000);
  assert.equal(projectSphExactMassF32Bits(zeroWords, format).bits, 0);
  assert.equal(projectSphExactMassF32Bits(minSubnormalWords, format).bits, 1);
});
