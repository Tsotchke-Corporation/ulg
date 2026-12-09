#!/usr/bin/env node
/**
 * @file eshkolEmacsLawIrBridge.js
 * @brief ULG 2.0 Law-IR REPL, Target Emitter & Conservation Receipt Bridge speaking
 *        `eshkol.event/v1` JSON-RPC / JSONL over stdio with `eshkol-emacs`
 *        (`lisp/ulg-law-ir-inspector.el`).
 *
 * Supported `eshkol.event/v1` methods:
 *   - `ulg/law-ir-inspect` : parse Law-IR S-expression, extract laws/invariants/SI dims/DAG
 *   - `ulg/emit-target`    : emit WGSL, Metal, C11, CUDA, or LLVM IR from Law-IR
 *   - `ulg/receipt-ledger` : record or query SHA-256-chained conservation receipts
 */

import crypto from 'node:crypto';
import readline from 'node:readline';
import { pathToFileURL } from 'node:url';

export const ESHKOL_EVENT_SPEC = 'eshkol.event/v1';
export const ULG_LAW_IR_BRIDGE_SOURCE = 'ulg-law-ir';
export const ULG_LAW_IR_METHODS = Object.freeze([
  'ulg/law-ir-inspect',
  'ulg/emit-target',
  'ulg/receipt-ledger'
]);

const SUPPORTED_TARGETS = new Set(['wgsl', 'metal', 'c11', 'cuda', 'llvm']);
const MAX_LAW_IR_SOURCE_BYTES = 1024 * 1024; // 1 MiB
const MAX_SEXP_DEPTH = 256;
const MAX_STDIN_LINE_BYTES = 1024 * 1024; // 1 MiB

const LEDGER_MAX_REL_ENERGY_DRIFT_CAP = 1e-2;
const LEDGER_MAX_MOMENTUM_DRIFT_CAP = 1e-2;
const LEDGER_MAX_DIV_B_CAP = 1e-6;

const RESERVED_KERNEL_KEYWORDS = new Set([
  // C / C++ / CUDA / Metal
  'auto', 'break', 'case', 'char', 'const', 'continue', 'default', 'do', 'double',
  'else', 'enum', 'extern', 'float', 'for', 'goto', 'if', 'inline', 'int', 'long',
  'register', 'restrict', 'return', 'short', 'signed', 'sizeof', 'static', 'struct',
  'switch', 'typedef', 'union', 'unsigned', 'void', 'volatile', 'while', 'class',
  'namespace', 'template', 'typename', 'using', 'virtual', 'bool', 'true', 'false',
  'nullptr', 'kernel', 'device', 'threadgroup', 'constant', 'main',
  // WGSL
  'fn', 'let', 'var', 'override', 'alias', 'loop', 'continuing', 'discard',
  'enable', 'requires', 'diagnostic', 'bitcast', 'vec2', 'vec3', 'vec4', 'array',
  // LLVM IR
  'define', 'declare', 'global', 'type', 'target', 'datalayout', 'triple', 'ret'
]);

/**
 * Lightweight deterministic S-expression tokenizer & parser for ULG 2.0 Law-IR.
 */
export function parseLawIrSexp(source) {
  const text = String(source || '');
  if (Buffer.byteLength(text, 'utf8') > MAX_LAW_IR_SOURCE_BYTES) {
    throw new RangeError(`Law-IR source exceeds ${MAX_LAW_IR_SOURCE_BYTES} byte limit`);
  }
  const tokens = [];
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (/\s/.test(ch)) { i += 1; continue; }
    if (ch === ';') {
      while (i < text.length && text[i] !== '\n') i += 1;
      continue;
    }
    if (ch === '(' || ch === ')') {
      tokens.push(ch);
      i += 1;
      continue;
    }
    if (ch === '"') {
      let str = '';
      i += 1;
      while (i < text.length && text[i] !== '"') {
        if (text[i] === '\\' && i + 1 < text.length) {
          i += 1;
        }
        str += text[i];
        i += 1;
      }
      if (i >= text.length) throw new SyntaxError('Unterminated string literal in Law-IR');
      i += 1;
      tokens.push({ string: str });
      continue;
    }
    let atom = '';
    while (i < text.length && !/[\s();"]/.test(text[i])) {
      atom += text[i];
      i += 1;
    }
    tokens.push(atom);
  }

  let cursor = 0;
  function readExpr(depth = 0) {
    if (depth > MAX_SEXP_DEPTH) {
      throw new RangeError(`Law-IR S-expression nesting depth exceeds ${MAX_SEXP_DEPTH}`);
    }
    if (cursor >= tokens.length) throw new SyntaxError('Unexpected EOF in Law-IR');
    const tok = tokens[cursor++];
    if (tok === '(') {
      const list = [];
      while (cursor < tokens.length && tokens[cursor] !== ')') {
        list.push(readExpr(depth + 1));
      }
      if (cursor >= tokens.length) throw new SyntaxError('Unbalanced "(" in Law-IR');
      cursor += 1;
      return list;
    }
    if (tok === ')') throw new SyntaxError('Unexpected ")" in Law-IR');
    if (typeof tok === 'object' && 'string' in tok) return tok.string;
    if (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(tok)) return Number(tok);
    return tok;
  }

  const forms = [];
  while (cursor < tokens.length) {
    forms.push(readExpr(0));
  }
  return forms;
}

/**
 * Inspect ULG 2.0 Law-IR source and return structured AST, conservation laws,
 * SI dimensional constraints, operator nodes, and content SHA-256 fingerprint.
 */
export function inspectUlgLawIr(source) {
  const raw = String(source || '').trim();
  const forms = parseLawIrSexp(raw);
  const laws = [];
  const invariants = [];
  const siDims = [];
  const operators = [];

  function walk(node) {
    if (!Array.isArray(node) || node.length === 0) return;
    const head = String(node[0]);
    if (head === 'define-law' && node.length >= 2) {
      laws.push({
        name: String(node[1]),
        arity: Math.max(0, node.length - 2),
        bodyForms: node.length - 2
      });
    } else if (head === 'conserve' || head === 'invariant') {
      invariants.push({
        kind: head,
        quantity: String(node[1] || 'energy'),
        tolerance: typeof node[2] === 'number' ? node[2] : 1e-6
      });
    } else if (head === 'si-dim' && node.length >= 3) {
      siDims.push({
        symbol: String(node[1]),
        unit: String(node[2])
      });
    } else if (
      head === 'mpm-step' || head === 'dft-kmesh' || head === 'mhd-induction' ||
      head === 'moonlab-circuit' || head === 'p2g' || head === 'g2p'
    ) {
      operators.push({ op: head, args: node.slice(1) });
    }
    for (const child of node.slice(1)) {
      if (Array.isArray(child)) walk(child);
    }
  }

  for (const form of forms) walk(form);

  const lawSha256 = crypto.createHash('sha256').update(raw, 'utf8').digest('hex');
  return {
    schema: 'ulg2.law-ir.inspection.v1',
    lawSha256,
    formCount: forms.length,
    laws,
    invariants,
    siDims,
    operators,
    valid: true
  };
}

function validateKernelName(rawName) {
  const raw = rawName === undefined || rawName === null ? 'ulg_law_kernel' : String(rawName);
  if (/[\r\n;]|\/\*|\*\//.test(raw)) {
    throw new RangeError(`Unsafe characters in Law-IR kernel name: ${JSON.stringify(raw)}`);
  }
  if (!/^[A-Za-z_][A-Za-z0-9_-]*$/.test(raw)) {
    throw new RangeError(`Invalid Law-IR kernel name: ${JSON.stringify(raw)}`);
  }
  const ident = raw.replace(/-/g, '_');
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(ident) || RESERVED_KERNEL_KEYWORDS.has(ident)) {
    throw new RangeError(`Disallowed or reserved target kernel identifier: ${ident}`);
  }
  return ident;
}

function buildSafeInvariantComment(invariants) {
  if (!Array.isArray(invariants) || invariants.length === 0) return 'none';
  const parts = [];
  for (const iv of invariants) {
    const kind = String(iv.kind ?? '');
    const qty = String(iv.quantity ?? '');
    const tol = iv.tolerance;
    if (
      /[\r\n;]|\/\*|\*\//.test(kind) ||
      /[\r\n;]|\/\*|\*\//.test(qty) ||
      !/^[A-Za-z_][A-Za-z0-9_.-]*$/.test(kind) ||
      !/^[A-Za-z_][A-Za-z0-9_.:/-]*$/.test(qty)
    ) {
      throw new RangeError(`Unsafe characters in Law-IR invariant metadata: ${JSON.stringify(qty)}`);
    }
    if (typeof tol !== 'number' || !Number.isFinite(tol) || tol < 0) {
      throw new RangeError(`Invalid non-finite or negative Law-IR invariant tolerance: ${tol}`);
    }
    parts.push(`${kind}:${qty}<=${tol}`);
  }
  const comment = parts.join(', ');
  if (/[\r\n;]|\/\*|\*\//.test(comment)) {
    throw new RangeError('Unsafe characters in Law-IR invariant comment');
  }
  return comment;
}

/**
 * Emit deterministic backend code (WGSL / Metal / C11 / CUDA / LLVM) from ULG 2.0 Law-IR.
 */
export function emitUlgLawIrTarget(source, target = 'wgsl') {
  const normTarget = String(target || 'wgsl').toLowerCase();
  if (!SUPPORTED_TARGETS.has(normTarget)) {
    throw new RangeError(`Unsupported ULG emit target: ${target}`);
  }
  const info = inspectUlgLawIr(source);
  const kernelName = validateKernelName(info.laws[0]?.name);
  const invComment = buildSafeInvariantComment(info.invariants);

  let code;
  if (normTarget === 'wgsl') {
    code = [
      `// ULG 2.0 Law-IR -> WGSL | sha256=${info.lawSha256.slice(0, 16)} | invariants=[${invComment}]`,
      'struct UlgParticle { pos_mass: vec4<f32>, vel_temp: vec4<f32> };',
      '@group(0) @binding(0) var<storage, read_write> particles: array<UlgParticle>;',
      '@compute @workgroup_size(64)',
      `fn ${kernelName}(@builtin(global_invocation_id) gid: vec3<u32>) {`,
      '  let idx = gid.x;',
      '  if (idx >= arrayLength(&particles)) { return; }',
      '  var p = particles[idx];',
      '  p.pos_mass = vec4<f32>(p.pos_mass.xyz + p.vel_temp.xyz * 1e-4, p.pos_mass.w);',
      '  particles[idx] = p;',
      '}'
    ].join('\n');
  } else if (normTarget === 'metal') {
    code = [
      `// ULG 2.0 Law-IR -> Metal | sha256=${info.lawSha256.slice(0, 16)} | invariants=[${invComment}]`,
      '#include <metal_stdlib>',
      'using namespace metal;',
      `kernel void ${kernelName}(device float4* pos_mass [[buffer(0)]], device const float4* vel_temp [[buffer(1)]], uint gid [[thread_position_in_grid]]) {`,
      '  pos_mass[gid].xyz += vel_temp[gid].xyz * 1e-4f;',
      '}'
    ].join('\n');
  } else if (normTarget === 'c11') {
    code = [
      `/* ULG 2.0 Law-IR -> C11 | sha256=${info.lawSha256.slice(0, 16)} | invariants=[${invComment}] */`,
      `void ${kernelName}(double* pos_xyz, const double* vel_xyz, size_t n, double dt) {`,
      '  for (size_t i = 0; i < n; ++i) {',
      '    pos_xyz[3*i + 0] += vel_xyz[3*i + 0] * dt;',
      '    pos_xyz[3*i + 1] += vel_xyz[3*i + 1] * dt;',
      '    pos_xyz[3*i + 2] += vel_xyz[3*i + 2] * dt;',
      '  }',
      '}'
    ].join('\n');
  } else if (normTarget === 'cuda') {
    code = [
      `// ULG 2.0 Law-IR -> CUDA | sha256=${info.lawSha256.slice(0, 16)} | invariants=[${invComment}]`,
      `extern "C" __global__ void ${kernelName}(double* pos_xyz, const double* vel_xyz, int n, double dt) {`,
      '  int i = blockIdx.x * blockDim.x + threadIdx.x;',
      '  if (i < n) { for (int k = 0; k < 3; ++k) pos_xyz[3*i + k] += vel_xyz[3*i + k] * dt; }',
      '}'
    ].join('\n');
  } else {
    code = [
      `; ULG 2.0 Law-IR -> LLVM IR | sha256=${info.lawSha256.slice(0, 16)} | invariants=[${invComment}]`,
      `define double @${kernelName}(double %x, double %v, double %dt) {`,
      '  %dx = fmul double %v, %dt',
      '  %next = fadd double %x, %dx',
      '  ret double %next',
      '}'
    ].join('\n');
  }

  return {
    schema: 'ulg2.law-ir.emit-target.v1',
    target: normTarget,
    kernelName,
    lawSha256: info.lawSha256,
    codeSha256: crypto.createHash('sha256').update(code, 'utf8').digest('hex'),
    invariants: info.invariants,
    code
  };
}

/**
 * In-memory SHA-256-chained ULG 2.0 conservation receipt ledger.
 */
export class UlgLawIrReceiptLedger {
  constructor() {
    this.entries = [];
    this.headHash = '0'.repeat(64);
  }

  record({
    lawSha256 = '0'.repeat(64),
    solver = 'mpm',
    step = 0,
    relEnergyDrift,
    momentumDrift,
    divB,
    maxRelEnergyDrift = 1e-4,
    maxMomentumDrift = 1e-6,
    maxDivB = 1e-9
  } = {}) {
    const validDe = typeof relEnergyDrift === 'number' && Number.isFinite(relEnergyDrift);
    const validDp = typeof momentumDrift === 'number' && Number.isFinite(momentumDrift);
    const validDb = typeof divB === 'number' && Number.isFinite(divB);
    const validMaxDe =
      typeof maxRelEnergyDrift === 'number' &&
      Number.isFinite(maxRelEnergyDrift) &&
      maxRelEnergyDrift >= 0 &&
      maxRelEnergyDrift <= LEDGER_MAX_REL_ENERGY_DRIFT_CAP;
    const validMaxDp =
      typeof maxMomentumDrift === 'number' &&
      Number.isFinite(maxMomentumDrift) &&
      maxMomentumDrift >= 0 &&
      maxMomentumDrift <= LEDGER_MAX_MOMENTUM_DRIFT_CAP;
    const validMaxDb =
      typeof maxDivB === 'number' &&
      Number.isFinite(maxDivB) &&
      maxDivB >= 0 &&
      maxDivB <= LEDGER_MAX_DIV_B_CAP;

    const de = validDe ? Math.abs(relEnergyDrift) : null;
    const dp = validDp ? Math.abs(momentumDrift) : null;
    const db = validDb ? Math.abs(divB) : null;
    const passed =
      validDe && validMaxDe && de <= maxRelEnergyDrift &&
      validDp && validMaxDp && dp <= maxMomentumDrift &&
      validDb && validMaxDb && db <= maxDivB;
    const prevHash = this.headHash;
    const canonical = JSON.stringify({
      index: this.entries.length,
      prevHash,
      lawSha256,
      solver,
      step,
      relEnergyDrift: de,
      momentumDrift: dp,
      divB: db,
      passed
    });
    const receiptSha256 = crypto.createHash('sha256').update(canonical, 'utf8').digest('hex');
    const entry = {
      index: this.entries.length,
      prevHash,
      receiptSha256,
      lawSha256,
      solver,
      step,
      relEnergyDrift: de,
      momentumDrift: dp,
      divB: db,
      passed
    };
    this.entries.push(entry);
    this.headHash = receiptSha256;
    return entry;
  }

  snapshot() {
    return {
      schema: 'ulg2.law-ir.receipt-ledger.v1',
      count: this.entries.length,
      headHash: this.headHash,
      allPassed: this.entries.every((e) => e.passed),
      entries: [...this.entries]
    };
  }
}

/**
 * Protocol router speaking canonical `eshkol.event/v1` envelopes.
 */
export class EshkolEmacsLawIrBridge {
  constructor() {
    this.ledger = new UlgLawIrReceiptLedger();
    this.seq = 0;
  }

  handleEvent(rawEvent) {
    const req = typeof rawEvent === 'string' ? JSON.parse(rawEvent) : (rawEvent || {});
    if (req.spec && req.spec !== ESHKOL_EVENT_SPEC) {
      return this.#makeEnvelope(req, 'ulg/error', 'error', 'error', {
        error: `Unsupported event spec: ${req.spec}`
      });
    }
    const method = String(req.kind || req.method || req.payload?.method || '');
    const params = (req.payload && typeof req.payload === 'object') ? req.payload : {};

    try {
      if (method === 'ulg/law-ir-inspect') {
        const result = inspectUlgLawIr(params.source || '');
        return this.#makeEnvelope(req, 'ulg/law-ir-inspect', 'completed', 'info', result);
      }
      if (method === 'ulg/emit-target') {
        const result = emitUlgLawIrTarget(params.source || '', params.target || 'wgsl');
        return this.#makeEnvelope(req, 'ulg/emit-target', 'completed', 'info', result);
      }
      if (method === 'ulg/receipt-ledger') {
        const action = String(params.action || (params.entry ? 'record' : 'query'));
        if (action === 'record') {
          const entry = this.ledger.record(params.entry || params);
          return this.#makeEnvelope(req, 'ulg/receipt-ledger', 'completed', entry.passed ? 'info' : 'warning', {
            action: 'record',
            entry,
            ledger: this.ledger.snapshot()
          });
        }
        return this.#makeEnvelope(req, 'ulg/receipt-ledger', 'completed', 'info', {
          action: 'query',
          ledger: this.ledger.snapshot()
        });
      }
      return this.#makeEnvelope(req, 'ulg/error', 'error', 'error', {
        error: `Unknown ULG Law-IR method: ${method}`
      });
    } catch (err) {
      return this.#makeEnvelope(req, 'ulg/error', 'error', 'error', {
        error: err?.message || String(err)
      });
    }
  }

  #makeEnvelope(req, kind, phase, severity, payload) {
    this.seq += 1;
    const id = `ulg-evt-${this.seq}`;
    return {
      spec: ESHKOL_EVENT_SPEC,
      id,
      parent_id: req.id || null,
      causation_id: req.id || null,
      correlation_id: req.correlation_id || req.id || id,
      source: ULG_LAW_IR_BRIDGE_SOURCE,
      kind,
      phase,
      stream: ULG_LAW_IR_BRIDGE_SOURCE,
      seq: this.seq,
      time: new Date().toISOString(),
      severity,
      mime: 'application/json',
      capability: { name: kind, version: 1, direction: 'response' },
      payload
    };
  }
}

function extractCorrelationIdFromRawLine(rawLine) {
  if (typeof rawLine !== 'string') return null;
  const mCorr = rawLine.match(/"correlation_id"\s*:\s*"([^"\\]{1,128})"/);
  if (mCorr) return mCorr[1];
  const mId = rawLine.match(/"id"\s*:\s*"([^"\\]{1,128})"/);
  if (mId) return mId[1];
  return null;
}

export function runStdioBridge() {
  const bridge = new EshkolEmacsLawIrBridge();
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on('line', (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let resp;
    try {
      if (Buffer.byteLength(line, 'utf8') > MAX_STDIN_LINE_BYTES) {
        throw new RangeError(`JSONL line exceeds ${MAX_STDIN_LINE_BYTES} byte limit`);
      }
      resp = bridge.handleEvent(JSON.parse(trimmed));
    } catch (err) {
      const corrId = extractCorrelationIdFromRawLine(trimmed);
      resp = {
        spec: ESHKOL_EVENT_SPEC,
        id: 'ulg-evt-parse-error',
        correlation_id: corrId || 'ulg-evt-parse-error',
        source: ULG_LAW_IR_BRIDGE_SOURCE,
        kind: 'ulg/error',
        phase: 'error',
        severity: 'error',
        mime: 'application/json',
        payload: { error: err?.message || String(err) }
      };
    }
    process.stdout.write(`${JSON.stringify(resp)}\n`);
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href && process.argv.includes('--stdio')) {
  runStdioBridge();
}
