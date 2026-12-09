/**
 * @file test_browser_eshkol_vm_bridge.mjs
 * @brief Pure-Node ESM verification test suite for `eshkolBrowserVmBridge.js`.
 *
 * Verifies:
 *   1. Deterministic FIPS 180-4 SHA-256 (sync + WebCrypto async) parity vs `node:crypto`.
 *   2. REAL `ulg_mpm_emitter.mjs` + `.wasm` compilation of canonical `iron_ice_quench.esk`
 *      and a live-modified constitutive `.esk` law across `f32`, `sf64`, and `sse1`.
 *   3. Cryptographic receipts (`lawHashSha256`, `wgslHashSha256`), determinism,
 *      differential hashes on law edits, and zero `@workgroup_size(1)` enforcement.
 *   4. `compileAndCreatePipeline` entryPoint resolution & fail-closed WGSL error handling.
 *   5. 18+ adversarial `.esk` payloads rejected fail-closed BEFORE touching WASM or VM.
 *   6. `evaluatePureMathInVm` sandbox gating + live Eshkol v1.4.0 VM evaluation when present.
 */

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  ESHKOL_BROWSER_VM_BRIDGE_SCHEMA,
  createEshkolBrowserCompiler,
  createEshkolVmSession,
  sha256Hex,
  sha256HexSync,
  splitWgslModules,
  validateEshkolLawSource
} from '../runtime/eshkolBrowserVmBridge.js';
import createEmitterModule from '../generated/ulg_mpm_emitter.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WORKTREE_ROOT = path.resolve(__dirname, '..', '..');

let passCount = 0;
async function check(name, fn) {
  await fn();
  passCount += 1;
  console.log(`PASS [${String(passCount).padStart(2, '0')}]: ${name}`);
}

function nodeSha256(text) {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

const ironIceQuenchPath = path.join(WORKTREE_ROOT, 'ulg-core', 'operators', 'iron_ice_quench.esk');
const baselineEsk = fs.readFileSync(ironIceQuenchPath, 'utf8');

const modifiedEsk = baselineEsk
  .replace(
    '(* k_vol (- J 1.0) J)',
    '(* (* 1.35 k_vol) (- J 1.0) J)'
  )
  .replace(
    '(* stiffnessPa (- (expt (/ 1.0 j_val) gamma) 1.0))',
    '(* (* 2.5 stiffnessPa) (- (expt (/ 1.0 j_val) (+ gamma 1.0)) 1.0))'
  );

assert.notEqual(modifiedEsk, baselineEsk, 'Live-modified .esk fixture must differ from baseline');

// ---------------------------------------------------------------------------
// 1. Schema & FIPS 180-4 SHA-256 exact parity
// ---------------------------------------------------------------------------
await check('schema constant and FIPS 180-4 SHA-256 sync/async parity vs node:crypto', async () => {
  assert.equal(ESHKOL_BROWSER_VM_BRIDGE_SCHEMA, 'ulg2.eshkol-browser-vm-bridge.v1');
  const samples = [
    '',
    'abc',
    'abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq',
    'ULG 2.0 — Eshkol continuum law UTF-8 check λμρ',
    baselineEsk,
    modifiedEsk
  ];
  for (const s of samples) {
    const expected = nodeSha256(s);
    assert.equal(sha256HexSync(s), expected, 'sha256HexSync must match node:crypto');
    assert.equal(await sha256Hex(s), expected, 'sha256Hex async must match node:crypto');
  }
});

// ---------------------------------------------------------------------------
// 2. Validator accepts canonical iron_ice_quench.esk & modified constitutive law
// ---------------------------------------------------------------------------
await check('validateEshkolLawSource accepts canonical iron_ice_quench.esk and modified law', () => {
  const vBase = validateEshkolLawSource(baselineEsk);
  assert.equal(vBase.ok, true, `Expected iron_ice_quench.esk to pass: ${vBase.error}`);
  assert.equal(vBase.error, null);
  assert.equal(vBase.reason, null);
  assert.equal(vBase.lawHashSha256, nodeSha256(baselineEsk));
  assert.ok(vBase.definedFunctions.includes('neohookean-iso-pressure'));
  assert.ok(vBase.definedFunctions.includes('tait-eos-pressure'));

  const vMod = validateEshkolLawSource(modifiedEsk);
  assert.equal(vMod.ok, true, `Expected modified law to pass: ${vMod.error}`);
  assert.equal(vMod.lawHashSha256, nodeSha256(modifiedEsk));
  assert.notEqual(vMod.lawHashSha256, vBase.lawHashSha256);
});

// ---------------------------------------------------------------------------
// 3. REAL ulg_mpm_emitter.wasm compilation across f32, sf64, sse1 + determinism
// ---------------------------------------------------------------------------
const compiler = createEshkolBrowserCompiler({
  emitterFactory: () => createEmitterModule(),
  abiFingerprint: 'ulg-world-v2:abi2h32s6a16'
});

const wg1Pattern = /@workgroup_size\s*\(\s*1\s*(?:u|i)?\s*(?:,\s*1\s*(?:u|i)?\s*(?:,\s*1\s*(?:u|i)?\s*)?)?\)/;

const baselineResults = {};
const modifiedResults = {};

await check('compileLawToWgsl compiles iron_ice_quench.esk across f32, sf64, sse1 via real WASM', async () => {
  const combos = [
    { key: 'mpm_f32', precision: 'f32', sse1: false },
    { key: 'mpm_sf64', precision: 'sf64', sse1: false },
    { key: 'mpm_sse1_f32', precision: 'f32', sse1: true },
    { key: 'mpm_sse1_sf64', precision: 'sf64', sse1: true }
  ];
  for (const c of combos) {
    const r = await compiler.compileLawToWgsl(baselineEsk, { precision: c.precision, sse1: c.sse1 });
    assert.equal(r.schema, ESHKOL_BROWSER_VM_BRIDGE_SCHEMA);
    assert.equal(r.abiFingerprint, 'ulg-world-v2:abi2h32s6a16');
    assert.equal(r.target, c.key);
    assert.equal(r.precision, c.precision);
    assert.equal(r.sse1, c.sse1);
    assert.equal(r.lawHashSha256, nodeSha256(baselineEsk));
    assert.equal(r.wgslHashSha256, nodeSha256(r.wgsl));
    assert.ok(r.wgslBytes > 10000, `Expected substantial emitted WGSL for ${c.key}, got ${r.wgslBytes}`);
    assert.equal(wg1Pattern.test(r.wgsl), false, `Zero @workgroup_size(1) violated in ${c.key}`);
    const split = splitWgslModules(r.wgsl);
    assert.ok(Object.keys(split.modules).length >= 10, `Expected >= 10 modules in ${c.key}`);
    baselineResults[c.key] = r;
  }
});

await check('compileLawToWgsl compiles live-modified .esk law with distinct hashes & formulas', async () => {
  const combos = [
    { key: 'mpm_f32', precision: 'f32', sse1: false },
    { key: 'mpm_sf64', precision: 'sf64', sse1: false },
    { key: 'mpm_sse1_f32', precision: 'f32', sse1: true },
    { key: 'mpm_sse1_sf64', precision: 'sf64', sse1: true }
  ];
  for (const c of combos) {
    const r = await compiler.compileLawToWgsl(modifiedEsk, { precision: c.precision, sse1: c.sse1 });
    const base = baselineResults[c.key];
    assert.notEqual(r.lawHashSha256, base.lawHashSha256, `lawHashSha256 must differ for ${c.key}`);
    assert.notEqual(r.wgslHashSha256, base.wgslHashSha256, `wgslHashSha256 must differ for ${c.key}`);
    assert.equal(wg1Pattern.test(r.wgsl), false, `Zero @workgroup_size(1) violated in modified ${c.key}`);
    assert.ok(r.wgsl.includes('1.35'), `Modified bulk modulus factor 1.35 must appear in ${c.key}`);
    if (c.sse1) {
      assert.ok(r.wgsl.includes('2.5'), `Modified Tait EOS stiffness 2.5 must appear in ${c.key}`);
    }
    modifiedResults[c.key] = r;
  }
});

await check('repeated compilation produces byte-identical WGSL and deterministic SHA-256 hashes', async () => {
  const repeat1 = await compiler.compileLawToWgsl(baselineEsk, { precision: 'f32', sse1: true });
  const repeat2 = await compiler.compileLawToWgsl(modifiedEsk, { precision: 'sf64', sse1: true });
  assert.equal(repeat1.lawHashSha256, baselineResults.mpm_sse1_f32.lawHashSha256);
  assert.equal(repeat1.wgslHashSha256, baselineResults.mpm_sse1_f32.wgslHashSha256);
  assert.equal(repeat1.wgsl, baselineResults.mpm_sse1_f32.wgsl);
  assert.equal(repeat2.lawHashSha256, modifiedResults.mpm_sse1_sf64.lawHashSha256);
  assert.equal(repeat2.wgslHashSha256, modifiedResults.mpm_sse1_sf64.wgslHashSha256);
  assert.equal(repeat2.wgsl, modifiedResults.mpm_sse1_sf64.wgsl);
});

// ---------------------------------------------------------------------------
// 4. compileAndCreatePipeline contract & fail-closed WGSL error checking
// ---------------------------------------------------------------------------
await check('compileAndCreatePipeline resolves p2g_scatter and enforces getCompilationInfo fail-closed', async () => {
  const seen = [];
  const okDevice = {
    createShaderModule({ label, code }) {
      seen.push({ label, codeBytes: code.length });
      return {
        label,
        code,
        async getCompilationInfo() {
          return { messages: [] };
        }
      };
    },
    async createComputePipelineAsync(desc) {
      return { label: desc.label, entryPoint: desc.compute.entryPoint, module: desc.compute.module };
    }
  };

  const resSse1 = await compiler.compileAndCreatePipeline(okDevice, modifiedEsk, {
    precision: 'f32',
    sse1: true,
    entryPoint: 'p2g_scatter'
  });
  assert.equal(resSse1.entryPoint, 'mpm_sse1_cell_reduce_p2g');
  assert.equal(resSse1.pipeline.entryPoint, 'mpm_sse1_cell_reduce_p2g');
  assert.equal(resSse1.receipt.compilationErrorCount, 0);
  assert.equal(resSse1.receipt.wgslHashSha256, modifiedResults.mpm_sse1_f32.wgslHashSha256);

  const resStandalone = await compiler.compileAndCreatePipeline(okDevice, baselineEsk, {
    precision: 'sf64',
    sse1: false,
    entryPoint: 'p2g_scatter'
  });
  assert.equal(resStandalone.entryPoint, 'mpm_cell_reduce_p2g');
  assert.equal(resStandalone.pipeline.entryPoint, 'mpm_cell_reduce_p2g');
  assert.equal(seen.length, 2);

  const badWgslDevice = {
    createShaderModule({ label, code }) {
      return {
        label,
        code,
        async getCompilationInfo() {
          return {
            messages: [{ type: 'error', lineNum: 42, linePos: 7, message: 'synthetic WGSL type mismatch' }]
          };
        }
      };
    },
    createComputePipeline() {
      throw new Error('createComputePipeline must NOT be called after WGSL compilation error');
    }
  };

  await assert.rejects(
    () => compiler.compileAndCreatePipeline(badWgslDevice, baselineEsk, { precision: 'f32', sse1: true }),
    (err) => err && err.reason === 'wgsl_compilation_error' && /synthetic WGSL type mismatch/.test(err.message)
  );
});

// ---------------------------------------------------------------------------
// 5. Adversarial .esk payloads rejected fail-closed BEFORE touching WASM
// ---------------------------------------------------------------------------
await check('42 adversarial .esk payloads are rejected fail-closed BEFORE touching WASM or VM', async () => {
  let wasmFactoryCalls = 0;
  let vmEvalCalls = 0;
  const spyCompiler = createEshkolBrowserCompiler({
    emitterFactory: async () => {
      wasmFactoryCalls += 1;
      throw new Error('WASM emitter MUST NOT be invoked for rejected payload');
    }
  });
  const spyVm = {
    async evalPureMath() {
      vmEvalCalls += 1;
      throw new Error('Eshkol VM MUST NOT be invoked for rejected payload');
    }
  };

  const adversarialPayloads = [
    { name: 'block comment #| ... |#', src: '#| hidden comment |# (define (f x) (+ x 1))', reason: 'parser_differential' },
    { name: 'dangling block close |#', src: '|# (define (f x) (+ x 1))', reason: 'parser_differential' },
    { name: 'pipe-escaped identifier |...|', src: '(define (f x) (|open-input-file| "/etc/passwd"))', reason: 'parser_differential' },
    { name: 'string interpolation ~{...}', src: '(define (f x) "~{(system \'id)}")', reason: 'parser_differential' },
    { name: 'escaped string interpolation \\~{...}', src: '(define (f x) "\\~{(system \'id)}")', reason: 'parser_differential' },
    { name: 'backslash escape in identifier \\', src: '(define (f x) a\\((system \'id)))', reason: 'parser_differential' },
    { name: 'colon operator :system', src: '(define (f x) (:system "id"))', reason: 'parser_differential' },
    { name: 'colon keyword in expression :foo', src: '(define (f x) (+ x :foo))', reason: 'parser_differential' },
    { name: 'semicolon parser-differential bypass', src: '(begin (lambda () (+ pi;))(display 1337)(begin (+ 1\n2)))', reason: 'parser_differential' },
    { name: 'semicolon glued to numeric token', src: '(+ 1;)\n', reason: 'parser_differential' },
    { name: 'semicolon glued to string literal', src: '(display "hi";comment\n)', reason: 'parser_differential' },
    { name: 'square bracket expression [+ 1 2]', src: '[+ 1 2]', reason: 'parser_differential' },
    { name: 'square bracket in let binding', src: '(let ([x 1]) x)', reason: 'parser_differential' },
    { name: 'square bracket in cond clause', src: '(cond ([else 1]))', reason: 'parser_differential' },
    { name: 'built-in operator shadowing in define (+)', src: '(define (+ a b) (+ a b)) (+ 1 2)', reason: 'capability_denied' },
    { name: 'built-in display shadowing in define', src: '(define (display x) (display x)) (display 1)', reason: 'capability_denied' },
    { name: 'built-in newline shadowing in define', src: '(define (newline) 1) (newline)', reason: 'capability_denied' },
    { name: 'built-in constant shadowing in define (pi)', src: '(define pi 3.0) pi', reason: 'capability_denied' },
    { name: 'mutual recursion via operator shadowing', src: '(define (a x) (+ x 1)) (define (+ x y) (a x)) (a 1)', reason: 'capability_denied' },
    { name: 'built-in operator shadowing in lambda params', src: '(lambda (+) (+ 1 2))', reason: 'capability_denied' },
    { name: 'built-in operator shadowing in let bindings', src: '(let ((+ 1)) +)', reason: 'capability_denied' },
    { name: 'lone UTF-16 high surrogate', src: '(display "\uD800")', reason: 'invalid_utf16' },
    { name: 'lone UTF-16 low surrogate', src: '(display "\uDC00")', reason: 'invalid_utf16' },
    { name: 'filesystem read open-input-file', src: '(define (f x) (open-input-file "/etc/passwd"))', reason: 'capability_denied' },
    { name: 'shell execution system', src: '(define (f x) (system "whoami"))', reason: 'capability_denied' },
    { name: 'uppercase obfuscated SYSTEM', src: '(define (f x) (SYSTEM "rm -rf /"))', reason: 'capability_denied' },
    { name: 'dynamic eval', src: '(define (f x) (eval (+ 1 2)))', reason: 'capability_denied' },
    { name: 'raw FFI extern', src: '(extern void dlopen)', reason: 'capability_denied' },
    { name: 'network http-get', src: '(define (f x) (http-get "http://127.0.0.1"))', reason: 'capability_denied' },
    { name: 'non-allowlisted unknown identifier', src: '(define (f x) (unknown-host-fn x))', reason: 'identifier_not_allowlisted' },
    { name: '2-arg display port write', src: '(define (f x) (display x x))', reason: 'capability_denied' },
    { name: 'embedded NUL byte', src: '(define (f x) (+ x \0 1))', reason: 'nul_byte' },
    { name: 'disallowed ASCII control char', src: '(define (f x) (+ x \x07 1))', reason: 'control_char' },
    { name: 'nesting depth 100 > maxDepth 64', src: `${'(+ 1 '.repeat(100)}1${')'.repeat(100)}`, reason: 'max_depth_exceeded' },
    { name: 'anonymous omega combinator call head', src: '((lambda (x) (x x)) (lambda (x) (x x)))', reason: 'unbounded_recursion' },
    { name: 'unbalanced open paren', src: '(define (f x) (+ x 1)', reason: 'unbalanced_parens' },
    { name: 'unbalanced close paren', src: '(define (f x) (+ x 1)))', reason: 'unbalanced_parens' },
    { name: 'direct unbounded recursion', src: '(define (spin x) (spin (+ x 1)))', reason: 'unbounded_recursion' },
    { name: 'mutual unbounded recursion', src: '(define (a x) (b x)) (define (b x) (a x))', reason: 'unbounded_recursion' },
    { name: 'oversized > 65536 bytes', src: `(define (f x) (+ x ${'1 '.repeat(35000)}))`, reason: 'source_too_large' },
    { name: 'empty whitespace source', src: '   \n\t  ', reason: 'empty_source' },
    { name: 'non-string source', src: 42, reason: 'invalid_type' }
  ];

  for (const tc of adversarialPayloads) {
    const v = validateEshkolLawSource(tc.src);
    assert.equal(v.ok, false, `Expected rejection for ${tc.name}`);
    assert.equal(v.reason, tc.reason, `Wrong reason for ${tc.name}: got ${v.reason}, expected ${tc.reason}`);

    await assert.rejects(
      () => spyCompiler.compileLawToWgsl(tc.src),
      (err) => err && err.reason === tc.reason
    );
    await assert.rejects(
      () => spyCompiler.evaluatePureMathInVm(spyVm, tc.src),
      (err) => err && err.reason === tc.reason
    );
  }

  // Valid line comments preceded by start-of-input, whitespace, '(' or ')' still pass
  const validCommented = '; leading comment\n(; comment after open\n + 1 2); comment after close\n';
  assert.equal(validateEshkolLawSource(validCommented).ok, true);

  assert.equal(wasmFactoryCalls, 0, 'WASM emitter must NEVER be touched for invalid payloads');
  assert.equal(vmEvalCalls, 0, 'Eshkol VM must NEVER be touched for invalid payloads');
});

// ---------------------------------------------------------------------------
// 6. evaluatePureMathInVm (mock VM + error detection + REAL Eshkol v1.4.0 VM)
// ---------------------------------------------------------------------------
await check('evaluatePureMathInVm parses numeric results, fails closed on VM errors & runs live VM', async () => {
  const expr = '(* 2.2e9 (- (expt (/ 1.0 0.98) 7.0) 1.0))';
  const expectedVal = 2.2e9 * (Math.pow(1.0 / 0.98, 7.0) - 1.0);
  const mockVm = {
    async evalPureMath(src) {
      assert.equal(src, expr);
      return `${expectedVal}\n`;
    }
  };
  const res = await compiler.evaluatePureMathInVm(mockVm, expr);
  assert.equal(res.ok, true);
  assert.ok(Math.abs(res.numericValue - expectedVal) < 1e-6);
  assert.equal(res.receipt.schema, ESHKOL_BROWSER_VM_BRIDGE_SCHEMA);
  assert.equal(res.receipt.exprHashSha256, nodeSha256(expr));
  assert.equal(res.receipt.resultHashSha256, nodeSha256(String(expectedVal)));

  // Mock VM emitting stdout "Error during evaluation" + non-empty stderr MUST fail closed (ok: false)
  const errStdoutStderrVm = {
    __ulgCapture: {
      reset() {},
      read() {
        return {
          stdout: 'Error during evaluation\n',
          stderr: 'ERROR: division by zero\n'
        };
      }
    },
    async evalPureMath() {
      return '';
    }
  };
  const errRes1 = await compiler.evaluatePureMathInVm(errStdoutStderrVm, '(/ 1 0)');
  assert.equal(errRes1.ok, false);
  assert.equal(errRes1.reason, 'vm_eval_error');
  assert.equal(errRes1.numericValue, null);
  assert.ok(errRes1.stderr.includes('division by zero'));

  // Mock VM returning "ERROR: ..." with empty stderr MUST fail closed (ok: false)
  const errRetVm = {
    async evalPureMath() {
      return 'ERROR: evaluation failed';
    }
  };
  const errRes2 = await compiler.evaluatePureMathInVm(errRetVm, '(+ 1 2)');
  assert.equal(errRes2.ok, false);
  assert.equal(errRes2.reason, 'vm_eval_error');

  // Mock VM emitting stdout "Error during evaluation" even with empty stderr MUST fail closed (ok: false)
  const errStdoutOnlyVm = {
    __ulgCapture: {
      reset() {},
      read() {
        return { stdout: 'Error during evaluation', stderr: '' };
      }
    },
    async evalPureMath() {
      return '';
    }
  };
  const errRes3 = await compiler.evaluatePureMathInVm(errStdoutOnlyVm, '(+ 1 2)');
  assert.equal(errRes3.ok, false);
  assert.equal(errRes3.reason, 'vm_eval_error');

  // Also test REAL Eshkol v1.4.0 WASM VM in Node when sibling static assets are present
  const eshkolVmJs = '/Users/tyr/Desktop/eshkol/site/static/eshkol-vm.js';
  if (fs.existsSync(eshkolVmJs)) {
    const req = createRequire(import.meta.url);
    const EshkolVM = req(eshkolVmJs);
    const liveVm = await createEshkolVmSession({ vmFactory: EshkolVM });
    const liveTait = await compiler.evaluatePureMathInVm(liveVm, expr);
    assert.equal(liveTait.ok, true);
    assert.ok(
      Number.isFinite(liveTait.numericValue) &&
      Math.abs(liveTait.numericValue - expectedVal) / Math.abs(expectedVal) < 1e-12,
      `Live Eshkol VM Tait EOS mismatch: got ${liveTait.numericValue}, expected ${expectedVal}`
    );

    const neoExpr = '(let* ((J 0.96) (k_vol 1.7e11)) (* k_vol (- J 1.0) J))';
    const expectedNeo = 1.7e11 * (0.96 - 1.0) * 0.96;
    const liveNeo = await compiler.evaluatePureMathInVm(liveVm, neoExpr);
    assert.equal(liveNeo.ok, true);
    assert.ok(
      Math.abs(liveNeo.numericValue - expectedNeo) / Math.abs(expectedNeo) < 1e-12,
      `Live Eshkol VM Neo-Hookean mismatch: got ${liveNeo.numericValue}, expected ${expectedNeo}`
    );

    // Real Eshkol VM runtime errors MUST return ok: false
    const liveDivZero = await compiler.evaluatePureMathInVm(liveVm, '(/ 1 0)');
    assert.equal(liveDivZero.ok, false, 'Real VM (/ 1 0) must return ok: false');
    assert.equal(liveDivZero.reason, 'vm_eval_error');
    assert.equal(liveDivZero.numericValue, null);

    const liveTypeErr = await compiler.evaluatePureMathInVm(liveVm, '(+ 1 "bad")');
    assert.equal(liveTypeErr.ok, false, 'Real VM (+ 1 "bad") must return ok: false');
    assert.equal(liveTypeErr.reason, 'vm_eval_error');
    assert.equal(liveTypeErr.numericValue, null);
  }
});

// ---------------------------------------------------------------------------
// 7. Defense-in-depth hardening regressions (decoder, queue, OOM, retry, limits, error scopes)
// ---------------------------------------------------------------------------
await check('defense-in-depth hardening: decoder flush/reset, shared __eshkolVmQueue, OOM guard, cache retry, maxAstNodes, error scopes', async () => {
  // 7a. Stream decoder reset & flush in createEshkolVmSession
  let capturedArg = null;
  const fakeVm = await createEshkolVmSession({
    vmFactory: async (arg) => {
      capturedArg = arg;
      return { _repl_init() {} };
    }
  });
  // Emit a truncated multi-byte UTF-8 sequence (0xE2, 0x82 without trailing byte)
  capturedArg.stdout(0xe2);
  capturedArg.stdout(0x82);
  const flushed = fakeVm.__ulgCapture.read();
  assert.equal(flushed.stdout, '\uFFFD', 'read() must flush trailing incomplete UTF-8 sequence');
  // Emit another incomplete sequence, then reset() and emit clean ASCII
  capturedArg.stdout(0xe2);
  fakeVm.__ulgCapture.reset();
  capturedArg.stdout(0x34); // '4'
  capturedArg.stdout(0x32); // '2'
  assert.equal(fakeVm.__ulgCapture.read().stdout, '42', 'reset() must recreate fresh TextDecoder with no leaked bytes');

  // 7b. Shared targetVm.__eshkolVmQueue serializes with external EshkolWebGPU queue holders
  const events = [];
  let releaseExternal;
  const externalGate = new Promise((resolve) => { releaseExternal = resolve; });
  const sharedQueueVm = {
    async evalPureMath() {
      events.push('bridge-eval');
      return '7\n';
    }
  };
  sharedQueueVm.__eshkolVmQueue = externalGate.then(() => {
    events.push('external-done');
  });
  const evalPromise = compiler.evaluatePureMathInVm(sharedQueueVm, '(+ 3 4)');
  await new Promise((r) => setTimeout(r, 10));
  assert.deepEqual(events, [], 'evaluatePureMathInVm must wait behind existing targetVm.__eshkolVmQueue');
  releaseExternal();
  const qRes = await evalPromise;
  assert.equal(qRes.ok, true);
  assert.equal(qRes.numericValue, 7);
  assert.deepEqual(events, ['external-done', 'bridge-eval']);

  // 7c. Null pointer returned by stringToNewUTF8 throws fail-closed
  const oomVm = {
    stringToNewUTF8() { return 0; },
    _repl_eval() { throw new Error('_repl_eval must not run when stringToNewUTF8 returns 0'); },
    _free() {}
  };
  await assert.rejects(
    () => compiler.evaluatePureMathInVm(oomVm, '(+ 1 2)'),
    /stringToNewUTF8 allocation failed/
  );

  // 7d. Transient emitterFactory / vmFactory failure clears cached promise so retry succeeds
  let emitterAttempts = 0;
  let vmAttempts = 0;
  const retryCompiler = createEshkolBrowserCompiler({
    emitterFactory: async () => {
      emitterAttempts += 1;
      if (emitterAttempts === 1) throw new Error('transient emitter network glitch');
      return createEmitterModule();
    },
    vmFactory: async () => {
      vmAttempts += 1;
      if (vmAttempts === 1) throw new Error('transient vm init glitch');
      return {
        _repl_init() {},
        async evalPureMath() { return '3\n'; }
      };
    }
  });
  await assert.rejects(() => retryCompiler.compileLawToWgsl(baselineEsk), /transient emitter network glitch/);
  const recoveredWgsl = await retryCompiler.compileLawToWgsl(baselineEsk, { precision: 'f32', sse1: true });
  assert.equal(emitterAttempts, 2);
  assert.ok(recoveredWgsl.wgslBytes > 10000);

  await assert.rejects(() => retryCompiler.evaluatePureMathInVm(null, '(+ 1 2)'), /transient vm init glitch/);
  const recoveredVm = await retryCompiler.evaluatePureMathInVm(null, '(+ 1 2)');
  assert.equal(vmAttempts, 2);
  assert.equal(recoveredVm.ok, true);
  assert.equal(recoveredVm.numericValue, 3);

  // 7e. maxAstNodes forwarded through compileLawToWgsl, compileAndCreatePipeline, and evaluatePureMathInVm
  await assert.rejects(
    () => compiler.compileLawToWgsl('(+ 1 (+ 2 (+ 3 4)))', { maxAstNodes: 3 }),
    (err) => err && err.reason === 'ast_limit_exceeded'
  );
  const unreachableVm = { async evalPureMath() { throw new Error('must not be reached'); } };
  await assert.rejects(
    () => compiler.evaluatePureMathInVm(unreachableVm, '(+ 1 (+ 2 (+ 3 4)))', { maxAstNodes: 3 }),
    (err) => err && err.reason === 'ast_limit_exceeded'
  );
  const dummyDevice = { createShaderModule() { throw new Error('must not be reached'); } };
  await assert.rejects(
    () => compiler.compileAndCreatePipeline(dummyDevice, '(+ 1 (+ 2 (+ 3 4)))', { maxAstNodes: 3 }),
    (err) => err && err.reason === 'ast_limit_exceeded'
  );

  // 7f. maxBytes cap <= 16 MiB enforced even if caller requests a larger limit
  const hugeBad = validateEshkolLawSource('a'.repeat(16 * 1024 * 1024 + 8), { maxBytes: 32 * 1024 * 1024 });
  assert.equal(hugeBad.ok, false);
  assert.equal(hugeBad.reason, 'source_too_large');

  // 7g. compileAndCreatePipeline: empty entryPoints, getCompilationInfo rejection, and pushErrorScope fallback
  const emptyEpCompiler = createEshkolBrowserCompiler({
    emitterMod: {
      _malloc: () => 16,
      _free: () => {},
      lengthBytesUTF8: (s) => Buffer.byteLength(s, 'utf8'),
      stringToUTF8: () => {},
      _eshkol_mpm_compile_esk_to_sse1_wgsl_alloc: () => 32,
      UTF8ToString: () => '// === MODULE: empty_pass ===\nstruct S { x: u32 };\n'
    }
  });
  await assert.rejects(
    () => emptyEpCompiler.compileAndCreatePipeline(
      { createShaderModule() { throw new Error('must not compile module without entryPoints'); } },
      '(+ 1 2)',
      { entryPoint: 'empty_pass', sse1: true }
    ),
    (err) => err && err.reason === 'empty_entry_points'
  );

  let scopeBalance = 0;
  const throwingInfoDevice = {
    pushErrorScope(filter) {
      assert.equal(filter, 'validation');
      scopeBalance += 1;
    },
    async popErrorScope() {
      scopeBalance -= 1;
      return null;
    },
    createShaderModule() {
      return {
        async getCompilationInfo() {
          throw new Error('device lost during getCompilationInfo');
        }
      };
    },
    createComputePipeline() {
      throw new Error('must not create pipeline after getCompilationInfo rejection');
    }
  };
  await assert.rejects(
    () => compiler.compileAndCreatePipeline(throwingInfoDevice, baselineEsk, { precision: 'f32', sse1: true }),
    (err) => err && err.reason === 'wgsl_compilation_error' && /device lost/.test(err.message)
  );
  assert.equal(scopeBalance, 0, 'pushErrorScope/popErrorScope must stay balanced on getCompilationInfo failure');

  let fallbackScopePushed = false;
  const noInfoValidationErrDevice = {
    pushErrorScope(filter) {
      assert.equal(filter, 'validation');
      fallbackScopePushed = true;
      scopeBalance += 1;
    },
    async popErrorScope() {
      scopeBalance -= 1;
      return { message: 'synthetic WebGPU validation error' };
    },
    createShaderModule() {
      return { label: 'no-getCompilationInfo' };
    },
    createComputePipeline() {
      throw new Error('must not create pipeline when validation error scope reports an error');
    }
  };
  await assert.rejects(
    () => compiler.compileAndCreatePipeline(noInfoValidationErrDevice, baselineEsk, { precision: 'f32', sse1: true }),
    (err) => err && err.reason === 'wgsl_compilation_error' && /synthetic WebGPU validation error/.test(err.message)
  );
  assert.equal(fallbackScopePushed, true);
  assert.equal(scopeBalance, 0);
});

console.log(JSON.stringify({
  ok: true,
  schema: ESHKOL_BROWSER_VM_BRIDGE_SCHEMA,
  passedChecks: passCount,
  baselineHashes: {
    lawSha256: baselineResults.mpm_sse1_f32.lawHashSha256.slice(0, 16),
    mpm_f32: baselineResults.mpm_f32.wgslHashSha256.slice(0, 16),
    mpm_sf64: baselineResults.mpm_sf64.wgslHashSha256.slice(0, 16),
    mpm_sse1_f32: baselineResults.mpm_sse1_f32.wgslHashSha256.slice(0, 16),
    mpm_sse1_sf64: baselineResults.mpm_sse1_sf64.wgslHashSha256.slice(0, 16)
  },
  modifiedHashes: {
    lawSha256: modifiedResults.mpm_sse1_f32.lawHashSha256.slice(0, 16),
    mpm_f32: modifiedResults.mpm_f32.wgslHashSha256.slice(0, 16),
    mpm_sf64: modifiedResults.mpm_sf64.wgslHashSha256.slice(0, 16),
    mpm_sse1_f32: modifiedResults.mpm_sse1_f32.wgslHashSha256.slice(0, 16),
    mpm_sse1_sf64: modifiedResults.mpm_sse1_sf64.wgslHashSha256.slice(0, 16)
  }
}, null, 2));
