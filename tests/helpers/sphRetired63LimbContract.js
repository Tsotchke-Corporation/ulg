// Shared Node-test helper asserting fail-closed retirement of the superseded
// 63-limb exact-rational SPH route and verifying its canonical 9-limb 2^-149
// integer ledger replacement (`ulg-core/operators/exactLedgerTreeGpu.js`).

import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as retiredStubs from '../../src/runtime/sph/sphRetiredExactStubs.js';
import {
  EXACT_LEDGER_COMMIT_STATUS,
  createExactLedgerTreeOperator
} from '../../ulg-core/operators/exactLedgerTreeGpu.js';
import {
  createSphExactMassFormat,
  decodeSphExactMass,
  encodeSphExactMass,
  projectSphExactMassF32Bits
} from '../../ulg-gpu-abi/src/sphExactMassInventory.js';
import {
  decodeSphExactSignedUnits,
  encodeSphExactSigned
} from '../../ulg-gpu-abi/src/sphExactSignedLedger.js';

export function assertRetired63LimbModuleRemoved(relativeSrcPath) {
  const absolutePath = fileURLToPath(new URL(`../../${relativeSrcPath}`, import.meta.url));
  assert.equal(
    existsSync(absolutePath),
    false,
    `Retired 63-limb module must remain deleted from production src/: ${relativeSrcPath}`
  );
}

export function assertRetired63LimbStubsFailClosed(symbolNames) {
  assert.ok(Array.isArray(symbolNames) && symbolNames.length > 0);
  for (const name of symbolNames) {
    const fn = retiredStubs[name];
    assert.equal(typeof fn, 'function', `Expected retired stub export ${name} in sphRetiredExactStubs.js`);
    assert.throws(
      () => fn(),
      (error) => error instanceof Error
        && error.message.includes(retiredStubs.RETIRED_63_LIMB_ERROR_MESSAGE)
        && error.message.includes(`(${name})`),
      `Retired stub ${name} must fail closed with canonical 9-limb message`
    );
  }
}

export function assertCanonicalNineLimbLedgerReplacement() {
  assert.deepEqual(EXACT_LEDGER_COMMIT_STATUS, {
    IDLE: 0,
    COMMITTED: 1,
    ERR_EPOCH_MISMATCH: 2
  });
  assert.throws(() => createExactLedgerTreeOperator(null, { wgslSource: '// empty' }), TypeError);
  assert.throws(() => createExactLedgerTreeOperator({}, { wgslSource: '' }), TypeError);
  assert.throws(
    () => createExactLedgerTreeOperator({}, { wgslSource: '@workgroup_size(1) fn bad() {}' }),
    /Forbidden @workgroup_size\(1\)/
  );
  assert.throws(
    () => createExactLedgerTreeOperator({}, { maxWriters: 0, wgslSource: '// === MODULE: x ===\nfn x() {}' }),
    RangeError
  );

  const format = createSphExactMassFormat({ wordCount: 9, quantumExponent: -149 });
  assert.equal(format.wordCount, 9);
  assert.equal(format.quantumExponent, -149);

  // Verify 0-ULP round-trip in canonical 9-limb 2^-149 integer ledger.
  const massWords = encodeSphExactMass(0.125, format);
  assert.equal(massWords.length, 9);
  const decodedMass = decodeSphExactMass(massWords, format);
  assert.equal(decodedMass.coefficient, 1n << 146n);
  const projectedBits = projectSphExactMassF32Bits(massWords, format);
  assert.equal(projectedBits.bits, 0x3e000000);
  assert.equal(projectedBits.error, 0);

  const signedWords = encodeSphExactSigned(-0.25, format);
  assert.equal(signedWords.length, 9);
  assert.equal(decodeSphExactSignedUnits(signedWords, format), -(1n << 147n));
}
