#!/usr/bin/env node
/**
 * @file test_pkg_and_opfs.mjs
 * @brief Live verification suite for `@tsotchkecorp/ulg-core`, `<ulg-sim>` Web Component,
 *        `ULGMB01` compact binary material bank, lazy chunked OPFS loader, SHA-256
 *        tamper rejection, and package footprint budget (< 10 MB).
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import * as pkgRoot from './index.js';
import { UlgSimElement, registerUlgSimElement } from './ulg-sim-element.js';
import {
  OpfsMaterialBank,
  ULGMB01_FLOATS_PER_RECORD,
  ULGMB01_HEADER_BYTES,
  parseUlgmb01Header
} from './opfsMaterialBank.js';
import {
  eshkolIsoPressure,
  eshkolIsoPressureDerivJ,
  stefanTemperature
} from './operators.js';
import { buildMaterialBankArtifact } from './build_material_bank.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** Spec-compliant in-process OPFS FileSystemDirectoryHandle mock to test real slice paging. */
function createMockOpfsRoot() {
  const files = new Map();
  let sliceReads = 0;

  return {
    get sliceReads() {
      return sliceReads;
    },
    async getFileHandle(name, { create = false } = {}) {
      if (!files.has(name)) {
        if (!create) throw new Error(`File not found in OPFS: ${name}`);
        files.set(name, new Uint8Array(0));
      }
      return {
        async createWritable() {
          let buf = new Uint8Array(0);
          return {
            async write(data) {
              buf = new Uint8Array(data);
            },
            async close() {
              files.set(name, buf);
            }
          };
        },
        async getFile() {
          const data = files.get(name);
          return {
            size: data.byteLength,
            slice(start, end) {
              const sub = data.slice(start, end);
              return {
                async arrayBuffer() {
                  sliceReads += 1;
                  return sub.buffer.slice(sub.byteOffset, sub.byteOffset + sub.byteLength);
                }
              };
            }
          };
        }
      };
    }
  };
}

async function runTests() {
  console.log('=== @tsotchkecorp/ulg-core Package, <ulg-sim> & OPFS ULGMB01 Verification ===');

  // 1. Package manifest & ESM exports check
  const pkgJson = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8'));
  assert.equal(pkgJson.name, '@tsotchkecorp/ulg-core');
  assert.equal(pkgJson.version, '2.0.0');
  for (const exp of ['.', './web-component', './material-bank', './operators']) {
    assert.ok(pkgJson.exports[exp], `Missing package.json export ${exp}`);
  }
  assert.equal(typeof pkgRoot.UlgSimElement, 'function');
  assert.equal(typeof pkgRoot.OpfsMaterialBank, 'function');
  assert.equal(typeof pkgRoot.createContinuumOperator, 'function');
  assert.ok(Math.abs(eshkolIsoPressure(1.02, 1.4e11) - 1.4e11 * 0.02 * 1.02) < 1e-3);
  assert.ok(Math.abs(eshkolIsoPressureDerivJ(1.02, 1.4e11) - 1.4e11 * 1.04) < 1e-3);
  assert.equal(stefanTemperature(449.0 * 1811.0 + 1.0e5), 1811.0);
  console.log('[PASS] 1. Package exports (., ./web-component, ./material-bank, ./operators) verified');

  // 2. Build real ULGMB01 binary material bank from periodic table + unified closure bank
  const built = await buildMaterialBankArtifact();
  assert.equal(built.elementCount, 118, 'Expected all 118 periodic-table elements');
  assert.ok(built.engineeringCount >= 20, 'Expected unified engineering material rows');
  assert.ok(
    built.compressionRatio > 5.0,
    `Expected >5x compression vs JSON, got ${built.compressionRatio.toFixed(2)}x`
  );
  const rawBytes = new Uint8Array(fs.readFileSync(built.outputPath));
  const hdr = parseUlgmb01Header(rawBytes.subarray(0, 64));
  assert.equal(hdr.recordCount, built.recordCount);
  assert.equal(hdr.sha256Hex, built.sha256Hex);
  console.log(
    `[PASS] 2. ULGMB01 encoded ${built.recordCount} real ULG materials: ` +
    `JSON=${built.sourceJsonBytes} B -> binary=${built.binaryBytes} B ` +
    `(${built.compressionRatio.toFixed(2)}x reduction, >5x target)`
  );

  // 3. Lazy chunked OPFS loading + round-trip verification
  const mockOpfs = createMockOpfsRoot();
  const opfsBank = await OpfsMaterialBank.open({
    bytes: rawBytes,
    filename: 'materials.ulgmb01',
    opfsRoot: mockOpfs,
    expectedSha256Hex: built.sha256Hex
  });
  assert.equal(opfsBank.storageMode, 'opfs');
  assert.equal(opfsBank.recordCount, built.recordCount);
  assert.equal(opfsBank.getLoadedChunkCount(), 0, 'Chunks must stay unloaded until accessed lazily');

  const fe = await opfsBank.getElementByZ(26);
  assert.equal(fe.symbol, 'Fe');
  assert.equal(fe.name, 'Iron');
  assert.ok(Math.abs(fe.rho0 - 7874.0) < 1.0, `Unexpected Fe density: ${fe.rho0}`);
  assert.ok(Math.abs(fe.tMelt - 1811.0) < 1.0, `Unexpected Fe T_melt: ${fe.tMelt}`);
  assert.equal(opfsBank.getLoadedChunkCount(), 1, 'Reading Z=26 should load exactly chunk 0');

  const au = await opfsBank.getElementByZ(79);
  assert.equal(au.symbol, 'Au');
  assert.ok(au.rho0 > 18000 && au.rho0 < 21000, `Unexpected Au density: ${au.rho0}`);
  assert.equal(opfsBank.getLoadedChunkCount(), 2, 'Reading Z=79 should lazily load chunk 2');

  const gpuRow = await opfsBank.getGpuRowFloat32('Fe');
  assert.ok(gpuRow instanceof Float32Array && gpuRow.length === ULGMB01_FLOATS_PER_RECORD);
  assert.equal(gpuRow[0], fe.rho0);

  // Verify engineering material row from unified closure bank
  const symbols = opfsBank.listSymbols();
  const engSym = symbols[built.elementCount];
  const engMat = await opfsBank.getMaterial(engSym);
  assert.ok(engMat.rho0 > 0 && Number.isFinite(engMat.cp));
  assert.ok(mockOpfs.sliceReads >= 5, 'Expected lazy OPFS slice reads');
  console.log(
    `[PASS] 3. Lazy chunked OPFS loader verified (mode=${opfsBank.storageMode}, ` +
    `Fe rho0=${fe.rho0} kg/m^3, Au rho0=${au.rho0} kg/m^3, eng=${engSym}, ` +
    `chunksLoaded=${opfsBank.getLoadedChunkCount()}, sliceReads=${mockOpfs.sliceReads})`
  );

  // 4. Automatic in-memory fallback in Node without OPFS
  const memBank = await OpfsMaterialBank.open({
    bytes: rawBytes,
    expectedSha256Hex: built.sha256Hex
  });
  assert.equal(memBank.storageMode, 'memory');
  const cu = await memBank.getMaterial('Cu');
  assert.equal(cu.atomicNumber, 29);
  assert.ok(cu.rho0 > 8000 && cu.rho0 < 9500);
  console.log(`[PASS] 4. Node/private-browsing in-memory fallback verified (Cu Z=29 rho0=${cu.rho0})`);

  // 5. Fail-closed SHA-256 tamper rejection
  const tamperedPayload = rawBytes.slice();
  tamperedPayload[128] ^= 0x01;
  await assert.rejects(
    () => OpfsMaterialBank.open({ bytes: tamperedPayload }),
    /SHA-256 integrity verification failed/
  );
  const tamperedHeader = rawBytes.slice();
  tamperedHeader[0] = 0x58; // corrupt magic
  await assert.rejects(
    () => OpfsMaterialBank.open({ bytes: tamperedHeader }),
    /Invalid ULGMB01 magic header/
  );
  await assert.rejects(
    () => OpfsMaterialBank.open({ bytes: rawBytes, expectedSha256Hex: '0'.repeat(64) }),
    /does not match expected pin/
  );
  await assert.rejects(
    () => OpfsMaterialBank.open({ bytes: rawBytes, expectedSha256Hex: '' }),
    /does not match expected pin/
  );

  // TOCTOU protection: mutating backing bytes after open() MUST be rejected by per-chunk SHA-256
  const toctouBank = await OpfsMaterialBank.open({ bytes: rawBytes, expectedSha256Hex: built.sha256Hex });
  toctouBank._backing.bytes[ULGMB01_HEADER_BYTES + 4] ^= 0xff;
  await assert.rejects(
    () => toctouBank.getMaterial('Fe'),
    /integrity verification failed/
  );

  // Operator material guards (cp > 0, rho0 > 0) & latent heat dhFus preservation when tempI >= tMelt
  assert.throws(() => pkgRoot.createContinuumOperator({ material: { cp: 0 } }), /cp must be finite and > 0/);
  assert.throws(() => pkgRoot.createContinuumOperator({ material: { rho0: -1 } }), /rho0 must be finite and > 0/);
  const hotOp = pkgRoot.createContinuumOperator({
    scenario: 'iron-ice-quench',
    particles: 4,
    material: { tMelt: 600.0, dhFus: 2.0e5, cp: 450.0, rho0: 7874.0 }
  });
  const hotState = hotOp.getStateView();
  // Hot half is initialized at 950K >= tMelt (600K) -> stefanTemperature(enthalpy[0]) MUST remain 950K (no step-1 drop!)
  assert.ok(
    Math.abs(stefanTemperature(hotState.enthalpy[0], { tMelt: 600.0, dhFus: 2.0e5, cp: 450.0 }) - 950.0) < 1e-9,
    'Initial enthalpy for tempI >= tMelt must include dhFus'
  );

  // Verify package.json declares sideEffects for custom element registration
  assert.deepEqual(pkgJson.sideEffects, ['./ulg-sim-element.js']);
  console.log('[PASS] 5. Fail-closed ULGMB01 SHA-256 tamper, empty pin, TOCTOU, operator & sideEffects checks passed');

  // 6. <ulg-sim> Web Component lifecycle in Node + event dispatching + material binding
  assert.equal(registerUlgSimElement(null), false);
  const sim = new UlgSimElement();
  assert.equal(sim._operator, null, 'Operator rebuild must be deferred until connectedCallback() / first access');
  sim.setAttribute('scenario', 'iron-ice-quench');
  sim.setAttribute('engine', 'eshkol-sse1');
  sim.setAttribute('particles', '32');
  sim.setMaterial(fe);
  assert.equal(sim._operator, null, 'Attribute/material setup before connection avoids redundant rebuilds');
  sim.connectedCallback();
  assert.ok(sim._operator !== null, 'connectedCallback() initializes operator once');

  const frames = [];
  const receipts = [];
  sim.addEventListener('ulg-frame', (e) => frames.push(e.detail));
  sim.addEventListener('ulg-receipt', (e) => receipts.push(e.detail));

  const r0 = sim.reset();
  assert.equal(r0.step, 0);
  assert.equal(r0.particleCount, 32);
  assert.equal(r0.engine, 'eshkol-sse1');
  assert.equal(r0.rlvrPass, true);

  for (let k = 0; k < 5; k += 1) {
    const out = sim.step(1e-4, 2);
    assert.equal(out.receipt.step, k + 1);
    assert.equal(out.receipt.rlvrPass, true);
    assert.ok(out.receipt.conservationDriftRel < 1e-12);
  }
  assert.equal(frames.length, 5);
  assert.equal(receipts.length, 6); // 1 from reset + 5 from step
  const rFinal = sim.getReceipt();
  assert.equal(rFinal.step, 5);
  assert.notEqual(rFinal.stateHash, r0.stateHash);

  sim.engine = 'legacy';
  assert.equal(sim.engine, 'legacy');
  assert.equal(sim.getReceipt().step, 0, 'Changing engine rebuilds operator cleanly');
  assert.throws(() => { sim.engine = 'unknown'; }, /invalid engine/);
  console.log(
    `[PASS] 6. <ulg-sim> lifecycle verified (events: ${frames.length} frames, ${receipts.length} receipts, ` +
    `drift=${rFinal.conservationDriftRel.toExponential(2)}, hash=${rFinal.stateHash})`
  );

  // 7. Total @tsotchkecorp/ulg-core package byte budget (< 10 MB)
  let totalPkgBytes = 0;
  for (const fname of pkgJson.files) {
    const st = fs.statSync(path.join(__dirname, fname));
    totalPkgBytes += st.size;
  }
  totalPkgBytes += fs.statSync(path.join(__dirname, 'package.json')).size;
  const maxBudgetBytes = 10 * 1024 * 1024;
  assert.ok(
    totalPkgBytes < maxBudgetBytes,
    `Package footprint ${totalPkgBytes} exceeded 10 MB budget`
  );
  console.log(
    `[PASS] 7. @tsotchkecorp/ulg-core package footprint = ${totalPkgBytes} bytes ` +
    `(${(totalPkgBytes / 1024).toFixed(2)} KiB << 10 MiB limit)`
  );
  console.log('=== ALL @tsotchkecorp/ulg-core & OPFS ULGMB01 TESTS PASSED ===');
}

await runTests();
