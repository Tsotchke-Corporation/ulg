// Browser Eshkol S-Expression & Law-IR JSON Authoring Frontend
// (`src/runtime/material/eshkolLawIrFrontend.js`).
//
// Parses restricted GPU-safe Eshkol S-expressions (matching `../eshkol/lib/backend/vm_symbolic_ad.c`
// & `ulg-gpu-abi/src/lawIrWgslCompiler.js`) or `peercompute.ulg.law-ir.v1` JSON directly in the browser,
// computes exact compile-time symbolic AD (`differentiateLawIrExpr`), validates Law Adapter Contracts,
// compiles to WGSL via `compileDeclarativeLawIrToWgsl`, and provides live curve evaluation for UI plots.
//
// Fails closed on any non-GPU construct (lambda/closure/alloc/eval/io/recurse).

import {
  LAW_IR_FORBIDDEN_OPS,
  ULG_LAW_IR_SCHEMA,
  differentiateLawIrExpr,
  irBin,
  irConst,
  irParam,
  irUnary,
  irVar,
  simplifyLawIrExpr
} from '../../../ulg-gpu-abi/src/lawIrWgslCompiler.js';
import { compileDeclarativeLawIrToWgsl } from './eshkolHigherOrderLawCompiler.js';

export const ULG_ESHKOL_LAW_FRONTEND_SCHEMA = 'peercompute.ulg.eshkol-law-ir-frontend.v1';

const FORBIDDEN_SET = new Set([
  ...LAW_IR_FORBIDDEN_OPS,
  'set!', 'define-macro', 'call/cc', 'malloc', 'free', 'display', 'read'
]);

const KNOWN_VARS = new Set(['j', 'j_checked', 'j_raw', 'k0', 'eos_model', 'solid_flag', 'p_old']);

export const ESHKOL_LAW_IR_PRESETS = Object.freeze([
  Object.freeze({
    id: 'tait-eos-cavitation',
    name: 'Tait Liquid EOS (Zero-Gauge Cavitation)',
    summary: 'Canonical weakly-compressible liquid EOS with exact physical P >= 0 cavitation floor (γ = 7).',
    gamma: 7.0,
    source: `; Eshkol Law-IR: Canonical Tait EOS + Zero-Gauge Cavitation Floor
(define-law per-particle-tait-custom
  (params (gamma 7.0))
  (domain (j 0.25 4.0))
  (expr
    (max 0.0
      (* (/ k0 gamma)
         (- (pow (/ 1.0 j) gamma) 1.0)))))`
  }),
  Object.freeze({
    id: 'mie-gruneisen-shock',
    name: 'Mie–Grüneisen Rankine–Hugoniot Shock EOS',
    summary: 'Nonlinear shock-wave EOS (U_s = c_0 + s u_p, s = 1.45) stiffening strongly under compression.',
    gamma: 1.45,
    source: `; Eshkol Law-IR: Stiff Mie-Gruneisen Rankine-Hugoniot Shock EOS
; eta = 1 - j (compression), s = gamma param (1.45 Hugoniot slope)
(define-law per-particle-mie-gruneisen-shock
  (params (gamma 1.45))
  (domain (j 0.25 4.0))
  (expr
    (let ((eta (clamp (- 1.0 j) 0.0 0.42))
          (denom (max 0.18 (- 1.0 (* gamma (clamp (- 1.0 j) 0.0 0.42))))))
      (max 0.0
        (/ (* k0 eta) (* denom denom))))))`
  }),
  Object.freeze({
    id: 'stiffened-gas-liquid',
    name: 'Noble–Abel Stiffened-Gas EOS',
    summary: 'High-pressure industrial liquid EOS (γ = 4.4) with smooth acoustic modulus scaling.',
    gamma: 4.4,
    source: `; Eshkol Law-IR: Stiffened-Gas Condensed EOS (gamma = 4.4)
(define-law per-particle-stiffened-gas
  (params (gamma 4.4))
  (domain (j 0.25 4.0))
  (expr
    (max 0.0
      (* (/ k0 gamma)
         (- (pow (/ 1.0 j) gamma) 1.0)))))`
  }),
  Object.freeze({
    id: 'polytropic-fluid',
    name: 'Isentropic Polytropic Soft-Fluid EOS',
    summary: 'Softer compressible fluid EOS (γ = 3.0) with gentler acoustic shock impedance.',
    gamma: 3.0,
    source: `; Eshkol Law-IR: Isentropic Polytropic Fluid EOS (gamma = 3.0)
(define-law per-particle-polytropic-eos
  (params (gamma 3.0))
  (domain (j 0.25 4.0))
  (expr
    (max 0.0
      (* (/ k0 gamma)
         (- (pow (/ 1.0 j) gamma) 1.0)))))`
  })
]);

// ---- S-Expression Tokenizer & Recursive-Descent Parser ----

function tokenizeSexpr(source) {
  const tokens = [];
  let i = 0;
  const n = source.length;
  while (i < n) {
    const ch = source[i];
    if (/\s/.test(ch)) { i += 1; continue; }
    if (ch === ';') {
      while (i < n && source[i] !== '\n') i += 1;
      continue;
    }
    if (ch === '(' || ch === ')') {
      tokens.push(ch);
      i += 1;
      continue;
    }
    let start = i;
    while (i < n && !/\s|[();]/.test(source[i])) i += 1;
    tokens.push(source.slice(start, i));
  }
  return tokens;
}

export function parseSexpr(source) {
  const tokens = tokenizeSexpr(String(source ?? ''));
  if (tokens.length === 0) {
    throw new SyntaxError('Empty Eshkol Law-IR source');
  }
  let pos = 0;
  function parseOne() {
    if (pos >= tokens.length) throw new SyntaxError('Unexpected end of Eshkol expression');
    const tok = tokens[pos];
    pos += 1;
    if (tok === '(') {
      const list = [];
      while (pos < tokens.length && tokens[pos] !== ')') {
        list.push(parseOne());
      }
      if (pos >= tokens.length || tokens[pos] !== ')') {
        throw new SyntaxError('Unclosed "(" in Eshkol expression');
      }
      pos += 1;
      return list;
    }
    if (tok === ')') {
      throw new SyntaxError('Unexpected ")" in Eshkol expression');
    }
    if (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(tok)) {
      const num = Number(tok);
      if (Number.isFinite(num)) return num;
    }
    return tok;
  }
  const ast = parseOne();
  if (pos < tokens.length) {
    throw new SyntaxError(`Unexpected trailing token "${tokens[pos]}" in Eshkol source`);
  }
  return ast;
}

function lowerSexprToLawIrExpr(node, envBindings, paramNames) {
  if (typeof node === 'number') {
    return irConst(node);
  }
  if (typeof node === 'string') {
    if (FORBIDDEN_SET.has(node)) {
      const err = new Error(`Law-IR rejected forbidden non-GPU symbol "${node}"`);
      err.code = 'ERR_LAW_IR_UNSAFE_GPU_OP';
      throw err;
    }
    if (envBindings.has(node)) return envBindings.get(node);
    if (node === 'j') return irVar('j_checked');
    if (KNOWN_VARS.has(node)) return irVar(node);
    if (paramNames.has(node)) return irParam(node);
    throw new SyntaxError(`Unknown identifier "${node}" in Eshkol Law-IR expression (allowed: j, k0, ${[...paramNames].join(', ')})`);
  }
  if (!Array.isArray(node) || node.length === 0) {
    throw new SyntaxError('Empty S-expression "()" is not valid Law-IR');
  }
  const head = String(node[0]);
  if (FORBIDDEN_SET.has(head)) {
    const err = new Error(`Law-IR rejected forbidden non-GPU op "${head}"`);
    err.code = 'ERR_LAW_IR_UNSAFE_GPU_OP';
    throw err;
  }

  if (head === 'let') {
    if (!Array.isArray(node[1]) || node.length !== 3) {
      throw new SyntaxError('(let ((name expr) ...) body) syntax expected');
    }
    const childEnv = new Map(envBindings);
    for (const pair of node[1]) {
      if (!Array.isArray(pair) || pair.length !== 2 || typeof pair[0] !== 'string') {
        throw new SyntaxError('Invalid let binding pair');
      }
      childEnv.set(pair[0], lowerSexprToLawIrExpr(pair[1], childEnv, paramNames));
    }
    return lowerSexprToLawIrExpr(node[2], childEnv, paramNames);
  }

  const args = node.slice(1).map((a) => lowerSexprToLawIrExpr(a, envBindings, paramNames));

  if (head === '+' || head === 'add') {
    if (args.length < 2) throw new SyntaxError('(+ a b ...) requires at least 2 arguments');
    return args.reduce((acc, x) => irBin('add', acc, x));
  }
  if (head === '*' || head === 'mul') {
    if (args.length < 2) throw new SyntaxError('(* a b ...) requires at least 2 arguments');
    return args.reduce((acc, x) => irBin('mul', acc, x));
  }
  if (head === '-' || head === 'sub') {
    if (args.length === 1) return irUnary('neg', args[0]);
    if (args.length === 2) return irBin('sub', args[0], args[1]);
    throw new SyntaxError('(- a b) requires 1 or 2 arguments');
  }
  if (head === '/' || head === 'div') {
    if (args.length !== 2) throw new SyntaxError('(/ a b) requires 2 arguments');
    return irBin('div', args[0], args[1]);
  }
  if (['pow', 'min', 'max'].includes(head)) {
    if (args.length !== 2) throw new SyntaxError(`(${head} a b) requires 2 arguments`);
    return irBin(head, args[0], args[1]);
  }
  if (['sqrt', 'exp', 'log', 'sin', 'cos', 'abs', 'neg'].includes(head)) {
    if (args.length !== 1) throw new SyntaxError(`(${head} x) requires 1 argument`);
    return irUnary(head, args[0]);
  }
  if (head === 'clamp') {
    if (args.length !== 3) throw new SyntaxError('(clamp x lo hi) requires 3 arguments');
    return Object.freeze({ op: 'clamp', arg: args[0], lo: args[1], hi: args[2] });
  }
  if (head === 'select' || head === 'if') {
    if (args.length !== 3) throw new SyntaxError(`(${head} cond whenTrue whenFalse) requires 3 arguments`);
    return Object.freeze({ op: 'select', cond: args[0], whenTrue: args[1], whenFalse: args[2] });
  }
  const cmpMap = { '>': 'gt', '<': 'lt', '>=': 'ge', '<=': 'le', '=': 'eq', and: 'and', or: 'or', gt: 'gt', lt: 'lt', ge: 'ge', le: 'le', eq: 'eq' };
  if (cmpMap[head]) {
    if (args.length !== 2) throw new SyntaxError(`(${head} a b) requires 2 arguments`);
    return irBin(cmpMap[head], args[0], args[1]);
  }
  throw new SyntaxError(`Unsupported Law-IR operator "${head}"`);
}

/**
 * Format a Law-IR AST expression back into a readable Eshkol S-expression string
 * (ideal for displaying exact compile-time symbolic AD derivatives `dP/dJ` in the UI!).
 */
export function formatLawIrExprToSexpr(node) {
  if (!node || typeof node !== 'object') return '0.0';
  if (node.op === 'const') return Number.isInteger(node.value) ? `${node.value}.0` : String(Number(node.value.toFixed(6)));
  if (node.op === 'var') return node.name === 'j_checked' ? 'j' : node.name;
  if (node.op === 'param') return node.name;
  if (node.op === 'neg') return `(- ${formatLawIrExprToSexpr(node.arg)})`;
  if (['sqrt', 'exp', 'log', 'sin', 'cos', 'abs'].includes(node.op)) {
    return `(${node.op} ${formatLawIrExprToSexpr(node.arg)})`;
  }
  if (node.op === 'clamp') {
    return `(clamp ${formatLawIrExprToSexpr(node.arg)} ${formatLawIrExprToSexpr(node.lo)} ${formatLawIrExprToSexpr(node.hi)})`;
  }
  if (node.op === 'select') {
    return `(select ${formatLawIrExprToSexpr(node.cond)} ${formatLawIrExprToSexpr(node.whenTrue)} ${formatLawIrExprToSexpr(node.whenFalse)})`;
  }
  const symMap = { add: '+', sub: '-', mul: '*', div: '/', gt: '>', lt: '<', ge: '>=', le: '<=', eq: '=' };
  const opStr = symMap[node.op] || node.op;
  return `(${opStr} ${formatLawIrExprToSexpr(node.left)} ${formatLawIrExprToSexpr(node.right)})`;
}

/**
 * Fast JS evaluator for previewing `P(J)` and `dP/dJ` curves inside the workbench UI
 * before invoking the GPU Invariant Gate.
 */
export function evaluateLawIrExprJs(node, env = {}) {
  if (!node || typeof node !== 'object') return 0;
  switch (node.op) {
    case 'const': return Number(node.value);
    case 'var': return Number(env[node.name] ?? (node.name === 'j_checked' ? env.j : 0));
    case 'param': return Number(env[node.name] ?? env.gamma ?? 7.0);
    case 'neg': return -evaluateLawIrExprJs(node.arg, env);
    case 'sqrt': return Math.sqrt(Math.max(0, evaluateLawIrExprJs(node.arg, env)));
    case 'exp': return Math.exp(evaluateLawIrExprJs(node.arg, env));
    case 'log': return Math.log(Math.max(1e-12, evaluateLawIrExprJs(node.arg, env)));
    case 'sin': return Math.sin(evaluateLawIrExprJs(node.arg, env));
    case 'cos': return Math.cos(evaluateLawIrExprJs(node.arg, env));
    case 'abs': return Math.abs(evaluateLawIrExprJs(node.arg, env));
    case 'add': return evaluateLawIrExprJs(node.left, env) + evaluateLawIrExprJs(node.right, env);
    case 'sub': return evaluateLawIrExprJs(node.left, env) - evaluateLawIrExprJs(node.right, env);
    case 'mul': return evaluateLawIrExprJs(node.left, env) * evaluateLawIrExprJs(node.right, env);
    case 'div': return evaluateLawIrExprJs(node.left, env) / evaluateLawIrExprJs(node.right, env);
    case 'pow': return Math.pow(evaluateLawIrExprJs(node.left, env), evaluateLawIrExprJs(node.right, env));
    case 'min': return Math.min(evaluateLawIrExprJs(node.left, env), evaluateLawIrExprJs(node.right, env));
    case 'max': return Math.max(evaluateLawIrExprJs(node.left, env), evaluateLawIrExprJs(node.right, env));
    case 'clamp': {
      const v = evaluateLawIrExprJs(node.arg, env);
      return Math.max(evaluateLawIrExprJs(node.lo, env), Math.min(evaluateLawIrExprJs(node.hi, env), v));
    }
    case 'gt': return evaluateLawIrExprJs(node.left, env) > evaluateLawIrExprJs(node.right, env) ? 1 : 0;
    case 'lt': return evaluateLawIrExprJs(node.left, env) < evaluateLawIrExprJs(node.right, env) ? 1 : 0;
    case 'ge': return evaluateLawIrExprJs(node.left, env) >= evaluateLawIrExprJs(node.right, env) ? 1 : 0;
    case 'le': return evaluateLawIrExprJs(node.left, env) <= evaluateLawIrExprJs(node.right, env) ? 1 : 0;
    case 'eq': return evaluateLawIrExprJs(node.left, env) === evaluateLawIrExprJs(node.right, env) ? 1 : 0;
    case 'select': {
      return evaluateLawIrExprJs(node.cond, env) > 0.5
        ? evaluateLawIrExprJs(node.whenTrue, env)
        : evaluateLawIrExprJs(node.whenFalse, env);
    }
    default: return 0;
  }
}

/**
 * Parse an Eshkol S-expression OR `peercompute.ulg.law-ir.v1` JSON string into a
 * complete, ABI-verified, WGSL-compiled Law-IR bundle with exact symbolic AD `dP/dJ`!
 */
export function compileEshkolOrJsonLawIr(sourceText, {
  workgroupSize = 64,
  includeEnvelopeWatch = true
} = {}) {
  const trimmed = String(sourceText ?? '').trim();
  if (!trimmed) {
    throw new SyntaxError('Law-IR source cannot be empty');
  }

  // Path A: Raw peercompute.ulg.law-ir.v1 JSON document
  if (trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed);
    if (parsed?.schema !== ULG_LAW_IR_SCHEMA) {
      throw new TypeError(`JSON Law-IR requires schema "${ULG_LAW_IR_SCHEMA}"`);
    }
    const compiled = compileDeclarativeLawIrToWgsl(parsed, {
      workgroupSize,
      includeEnvelopeWatch,
      requireExtendedDescriptor: true
    });
    return Object.freeze({
      schema: ULG_ESHKOL_LAW_FRONTEND_SCHEMA,
      inputKind: 'law-ir-json',
      lawId: compiled.lawId,
      defaultGamma: 7.0,
      jMin: Number(parsed.descriptor?.validityDomain?.jMin) || 0.25,
      jMax: Number(parsed.descriptor?.validityDomain?.jMax) || 4.0,
      lawIr: parsed,
      compiled,
      pressureAst: null,
      derivativeAst: null,
      derivativeSexpr: '(symbolic-ad-embedded-in-ir)'
    });
  }

  // Path B: Eshkol S-expression (`(define-law id (params ...) (domain ...) (expr ...))` or bare expr)
  const sexpr = parseSexpr(trimmed);
  let lawId = 'custom-eshkol-eos-law';
  let defaultGamma = 7.0;
  let jMin = 0.25;
  let jMax = 4.0;
  let exprForm = sexpr;
  const paramNames = new Set(['gamma']);

  if (Array.isArray(sexpr) && sexpr[0] === 'define-law') {
    if (typeof sexpr[1] !== 'string') {
      throw new SyntaxError('(define-law <id> ...) requires a law identifier');
    }
    lawId = sexpr[1].replace(/[^a-zA-Z0-9_-]/g, '-');
    exprForm = null;
    for (let k = 2; k < sexpr.length; k += 1) {
      const clause = sexpr[k];
      if (!Array.isArray(clause) || clause.length < 2) continue;
      if (clause[0] === 'params') {
        for (const pDecl of clause.slice(1)) {
          if (Array.isArray(pDecl) && typeof pDecl[0] === 'string') {
            paramNames.add(pDecl[0]);
            if (pDecl[0] === 'gamma' && Number.isFinite(Number(pDecl[1]))) {
              defaultGamma = Number(pDecl[1]);
            }
          } else if (typeof pDecl === 'string') {
            paramNames.add(pDecl);
          }
        }
      } else if (clause[0] === 'domain') {
        for (const dDecl of clause.slice(1)) {
          if (Array.isArray(dDecl) && dDecl[0] === 'j' && dDecl.length >= 3) {
            jMin = Math.max(0.05, Number(dDecl[1]) || 0.25);
            jMax = Math.max(jMin + 0.1, Number(dDecl[2]) || 4.0);
          }
        }
      } else if (clause[0] === 'expr') {
        exprForm = clause[1];
      }
    }
    if (exprForm == null) {
      throw new SyntaxError('(define-law ...) is missing an (expr ...) body');
    }
  }

  const rawPressureAst = lowerSexprToLawIrExpr(exprForm, new Map(), paramNames);
  const pressureAst = simplifyLawIrExpr(rawPressureAst);
  const derivativeAst = simplifyLawIrExpr(differentiateLawIrExpr(pressureAst, 'j_checked'));
  const derivativeSexpr = formatLawIrExprToSexpr(derivativeAst);

  // Wrap inside canonical multi-material per-particle Law-IR envelope matching compiledLawIrLiveRuntime ABI!
  const safeEntry = `eval_${lawId.replace(/[^a-zA-Z0-9_]/g, '_')}`;
  const lawIr = Object.freeze({
    schema: ULG_LAW_IR_SCHEMA,
    id: lawId,
    entryPoint: safeEntry,
    params: Object.freeze(['gamma']),
    uniformBinding: 0,
    resourceBindingTable: Object.freeze({ 'mls-mpm-mechanics': 1 }),
    receiptBinding: 2,
    descriptor: Object.freeze({
      id: lawId,
      adapterMode: 'cell-local',
      spatialAuthority: 'canonical-ss-epoch',
      reads: Object.freeze(['mls-mpm-mechanics']),
      writes: Object.freeze(['mls-mpm-mechanics']),
      accumulates: Object.freeze([]),
      pairedVolumeState: Object.freeze({
        v0Lane: 'mls-mpm-mechanics.restVolumeM3',
        jLane: 'mls-mpm-mechanics.volumeRatioJ'
      }),
      conservedQuantities: Object.freeze(['linear-momentum']),
      validityDomain: Object.freeze({ jMin, jMax, cavitationFloorGaugePa: 0.0 }),
      fallbackPolicy: 'strict'
    }),
    body: Object.freeze([
      { op: 'letRepresentedVolume', name: 'vol', mode: 'fromMechanics' },
      { op: 'let', name: 'j_raw', expr: { op: 'representedVolumeField', varName: 'vol', prop: 'j' } },
      { op: 'let', name: 'eos_model', expr: { op: 'laneRead', resource: 'mls-mpm-mechanics', field: 'eosModelId' } },
      { op: 'let', name: 'solid_flag', expr: { op: 'laneRead', resource: 'mls-mpm-mechanics', field: 'solidFlag' } },
      { op: 'let', name: 'k0', expr: { op: 'laneRead', resource: 'mls-mpm-mechanics', field: 'effectiveBulkModulusPa' } },
      { op: 'let', name: 'p_old', expr: { op: 'laneRead', resource: 'mls-mpm-mechanics', field: 'resolvedAbsolutePressurePa' } },
      {
        op: 'let',
        name: 'is_tait_liquid',
        expr: Object.freeze({
          op: 'select',
          cond: irBin(
            'and',
            irBin('and', irBin('gt', irVar('eos_model'), irConst(0.5)), irBin('lt', irVar('eos_model'), irConst(1.5))),
            irBin('and', irBin('lt', irVar('solid_flag'), irConst(0.5)), irBin('gt', irVar('k0'), irConst(0)))
          ),
          whenTrue: irConst(1),
          whenFalse: irConst(0)
        })
      },
      {
        op: 'let',
        name: 'j_checked',
        expr: Object.freeze({
          op: 'select',
          cond: irBin('gt', irVar('is_tait_liquid'), irConst(0.5)),
          whenTrue: irVar('j_raw'),
          whenFalse: irConst(1)
        })
      },
      { op: 'envelopeCheck', expr: irVar('j_checked'), min: jMin, max: jMax, policy: 'strict' },
      { op: 'let', name: 'p_raw', expr: pressureAst },
      { op: 'letDerivative', name: 'dp_dj', ofVar: 'p_raw', wrtVar: 'j_checked' },
      { op: 'let', name: 'p_gauge', expr: irBin('max', irConst(0), irVar('p_raw')) },
      { op: 'let', name: 'p_abs_out', expr: irBin('add', irVar('p_gauge'), irConst(101325)) },
      {
        op: 'let',
        name: 'p_out',
        expr: Object.freeze({
          op: 'select',
          cond: irBin('gt', irVar('is_tait_liquid'), irConst(0.5)),
          whenTrue: irVar('p_abs_out'),
          whenFalse: irVar('p_old')
        })
      },
      { op: 'laneWrite', resource: 'mls-mpm-mechanics', field: 'resolvedAbsolutePressurePa', expr: irVar('p_out') }
    ])
  });

  const compiled = compileDeclarativeLawIrToWgsl(lawIr, {
    workgroupSize,
    includeEnvelopeWatch,
    requireExtendedDescriptor: true
  });

  return Object.freeze({
    schema: ULG_ESHKOL_LAW_FRONTEND_SCHEMA,
    inputKind: 'eshkol-sexpr',
    lawId,
    defaultGamma,
    jMin,
    jMax,
    lawIr,
    compiled,
    pressureAst,
    derivativeAst,
    derivativeSexpr
  });
}

/**
 * Sample a compiled Eshkol Law-IR expression across J in [0.70 .. 1.30] for live UI curve inspection.
 */
export function sampleLawIrPressureCurve(compiledFrontend, {
  k0Pa = 2.2e9,
  gamma = null,
  samples = 49
} = {}) {
  const gVal = (gamma !== null && gamma !== undefined && Number.isFinite(Number(gamma)))
    ? Number(gamma)
    : (compiledFrontend?.defaultGamma ?? 7.0);
  const pts = [];
  for (let i = 0; i < samples; i += 1) {
    const j = 0.72 + (i / Math.max(1, samples - 1)) * 0.56;
    const env = { j, j_checked: j, k0: k0Pa, gamma: gVal };
    const pRaw = compiledFrontend?.pressureAst ? evaluateLawIrExprJs(compiledFrontend.pressureAst, env) : 0;
    const pGauge = Math.max(0, Number.isFinite(pRaw) ? pRaw : 0);
    const dpDj = compiledFrontend?.derivativeAst ? evaluateLawIrExprJs(compiledFrontend.derivativeAst, env) : 0;
    pts.push({ j: Number(j.toFixed(4)), pGaugePa: pGauge, dpDjPa: Number.isFinite(dpDj) ? dpDj : 0 });
  }
  return pts;
}
