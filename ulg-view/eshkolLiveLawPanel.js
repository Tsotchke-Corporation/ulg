/**
 * @file eshkolLiveLawPanel.js
 * @brief Live Browser `.esk` Law Editor, WASM->WGSL Compiler, & Eshkol v1.4.0 VM Panel.
 *
 * ADR-0006 Boundary Compliance:
 *   - Imports ONLY from `ulg-core/runtime/eshkolBrowserVmBridge.js` (read-only compiler
 *     & pure-math VM bridge). ZERO imports from `src/` or `ulg-apps/`.
 *   - Pure-Node ESM import-safe: never references `document`, `window`, or `navigator`
 *     at module evaluation time.
 *   - 100% XSS-safe DOM construction via `document.createElement` and `textContent`
 *     (ZERO `innerHTML`, `outerHTML`, `insertAdjacentHTML`, inline event handlers,
 *     or external CDN fonts/scripts).
 */

import {
  validateEshkolLawSource,
  createEshkolBrowserCompiler,
  createEshkolVmSession,
} from '../ulg-core/runtime/eshkolBrowserVmBridge.js';

export const ESHKOL_LIVE_LAW_PANEL_SCHEMA = 'ulg2.view.eshkol-live-law-panel.v1';

const DEFAULT_EMITTER_REL_PATH = '../ulg-core/generated/ulg_mpm_emitter.mjs';
const DEFAULT_VM_BASE_URL = '/eshkol-vm';
const STYLE_ELEMENT_ID = 'ulg-esk-live-law-panel-styles';

/* Static, zero-interpolation dark-mode styles injected idempotently via textContent */
const PANEL_STATIC_CSS = `
.ulg-esk-panel {
  background: #0b1220;
  color: #e6eefb;
  border: 1px solid #1f3150;
  border-radius: 9px;
  padding: 12px 14px;
  font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  font-size: 13px;
  line-height: 1.4;
}
.ulg-esk-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
}
.ulg-esk-title {
  font-size: 0.84rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: #38bdf8;
}
.ulg-esk-badge {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.72rem;
  font-weight: 700;
  padding: 3px 9px;
  border-radius: 999px;
  border: 1px solid #2b4269;
  background: #131e33;
  color: #93c5fd;
}
.ulg-esk-badge[data-ulg-esk-status="compiled"],
.ulg-esk-badge[data-ulg-esk-vm-status="ok"] {
  color: #34d399;
  border-color: rgba(52, 211, 153, 0.5);
  background: rgba(16, 185, 129, 0.12);
}
.ulg-esk-badge[data-ulg-esk-status="sandbox_rejected"],
.ulg-esk-badge[data-ulg-esk-vm-status="sandbox_rejected"],
.ulg-esk-badge[data-ulg-esk-status="error"],
.ulg-esk-badge[data-ulg-esk-vm-status="error"] {
  color: #fb7185;
  border-color: rgba(251, 113, 133, 0.55);
  background: rgba(244, 63, 94, 0.12);
}
.ulg-esk-badge[data-ulg-esk-status="compiling"],
.ulg-esk-badge[data-ulg-esk-vm-status="evaluating"] {
  color: #f59e0b;
  border-color: rgba(245, 158, 11, 0.5);
}
.ulg-esk-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}
.ulg-esk-label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 0.76rem;
  color: #9bb1d4;
}
.ulg-esk-select,
.ulg-esk-input {
  background: #131e33;
  color: #e6eefb;
  border: 1px solid #24395c;
  border-radius: 6px;
  padding: 5px 8px;
  font-size: 0.78rem;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}
.ulg-esk-input {
  flex: 1 1 280px;
  min-width: 180px;
}
.ulg-esk-btn {
  background: #152540;
  color: #e6eefb;
  border: 1px solid #2b4570;
  border-radius: 6px;
  padding: 6px 11px;
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
}
.ulg-esk-btn:hover {
  border-color: #38bdf8;
}
.ulg-esk-btn-primary {
  background: linear-gradient(135deg, #0284c7, #0ea5e9);
  border-color: #38bdf8;
  color: #03111f;
  font-weight: 700;
}
.ulg-esk-textarea {
  width: 100%;
  box-sizing: border-box;
  min-height: 175px;
  resize: vertical;
  background: #050912;
  color: #cfe4ff;
  border: 1px solid #223556;
  border-radius: 7px;
  padding: 9px 10px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.75rem;
  line-height: 1.42;
}
.ulg-esk-receipt-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 6px;
  margin-top: 8px;
}
.ulg-esk-receipt-cell {
  background: #070d1a;
  border: 1px solid #1b2c49;
  border-radius: 6px;
  padding: 6px 8px;
}
.ulg-esk-receipt-key {
  font-size: 0.66rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #849bc0;
}
.ulg-esk-receipt-val {
  margin-top: 2px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.74rem;
  color: #e6eefb;
  word-break: break-all;
}
.ulg-esk-message {
  margin-top: 7px;
  padding: 6px 9px;
  border-radius: 6px;
  background: #070d1a;
  border: 1px solid #1b2c49;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.72rem;
  color: #9bb1d4;
}
.ulg-esk-vm-section {
  margin-top: 11px;
  padding-top: 10px;
  border-top: 1px solid #1f3150;
}
.ulg-esk-vm-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 6px;
}
.ulg-esk-vm-out {
  margin-top: 7px;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.74rem;
  color: #cbd5e1;
}
`;

export const DEFAULT_VM_MATH_PRESETS = Object.freeze([
  Object.freeze({
    id: 'tait-eos-h2o',
    name: 'Tait EOS Pressure (H2O, J=0.98)',
    expression: '(* 2.2e9 (- (expt (/ 1.0 0.98) 7.0) 1.0))',
  }),
  Object.freeze({
    id: 'neohookean-fe-stress',
    name: 'Neo-Hookean Isotropic Pressure (Fe, J=0.96)',
    expression: '(let* ((J 0.96) (k_vol 1.7e11)) (* k_vol (- J 1.0) J))',
  }),
  Object.freeze({
    id: 'qec-lindblad-t2',
    name: 'QEC Thermal Lindblad T2 Coherence (s)',
    expression: '(let* ((gamma1 (/ 1.0 120.0e-6)) (gamma_phi (/ 1.0 180.0e-6)) (n_th 0.0025)) (/ 1.0 (+ (* 0.5 gamma1 (+ 1.0 (* 2.0 n_th))) gamma_phi)))',
  }),
  Object.freeze({
    id: 'bose-einstein-cryo',
    name: 'Bose-Einstein Cryo Occupation (5 GHz, 15 mK)',
    expression: '(let* ((f_ghz 5.0) (t_mk 15.0) (x (/ (* 47.99243 f_ghz) t_mk))) (/ 1.0 (- (exp x) 1.0)))',
  }),
]);

export const DEFAULT_LIVE_ESK_PRESETS = Object.freeze([
  Object.freeze({
    id: 'iron-ice-quench-default',
    name: 'Iron-Ice Quench (Canonical Default)',
    description: 'Canonical Neo-Hookean Fe + Tait EOS H2O + Stefan latent melt + Fourier conduction',
    defaultBulkModulusFactor: 1.0,
    defaultThermalAlphaFactor: 1.0,
    vmExpression: '(* 2.2e9 (- (expt (/ 1.0 0.98) 7.0) 1.0))',
    source: [
      ';; ULG 2.0 Canonical Iron-Ice Quench Constitutive Law',
      '(define (neohookean-iso-pressure J k_vol)',
      '  (* k_vol (- J 1.0) J))',
      '',
      '(define (tait-eos-pressure j_val stiffnessPa gamma)',
      '  (* stiffnessPa (- (expt (/ 1.0 j_val) gamma) 1.0)))',
      '',
      '(define (stefan-melt-fraction h_spec h_sol dh_fus)',
      '  (min 1.0 (max 0.0 (/ (- h_spec h_sol) dh_fus))))',
      '',
      '(define (fourier-cond-alpha k_th rho0 cp_mat dt dx_min)',
      '  (min 0.20 (max 0.0 (* 2.0 (/ (* (/ k_th (* rho0 cp_mat)) dt) (* dx_min dx_min))))))',
      '',
      '(define (representative-mass-scale mass_phys rep_count)',
      '  (* mass_phys (max 1.0 rep_count)))',
    ].join('\n'),
  }),
  Object.freeze({
    id: 'high-stiffness-titanium-quench',
    name: 'High-Stiffness Ti-6Al-4V / Cryo Quench',
    description: '1.65x Neo-Hookean bulk stiffness, 2.20x stiffened Tait EOS, enhanced Fourier diffusivity',
    defaultBulkModulusFactor: 1.65,
    defaultThermalAlphaFactor: 1.2,
    vmExpression: '(let* ((gamma1 (/ 1.0 120.0e-6)) (gamma_phi (/ 1.0 180.0e-6)) (n_th 0.0025)) (/ 1.0 (+ (* 0.5 gamma1 (+ 1.0 (* 2.0 n_th))) gamma_phi)))',
    source: [
      ';; ULG 2.0 High-Stiffness Titanium / Cryo Quench Constitutive Law',
      '(define (neohookean-iso-pressure J k_vol)',
      '  (* (* 1.65 k_vol) (- J 1.0) J))',
      '',
      '(define (tait-eos-pressure j_val stiffnessPa gamma)',
      '  (* (* 2.20 stiffnessPa) (- (expt (/ 1.0 j_val) (+ gamma 0.5)) 1.0)))',
      '',
      '(define (stefan-melt-fraction h_spec h_sol dh_fus)',
      '  (min 1.0 (max 0.0 (/ (- h_spec h_sol) (* 1.15 dh_fus)))))',
      '',
      '(define (fourier-cond-alpha k_th rho0 cp_mat dt dx_min)',
      '  (min 0.22 (max 0.0 (* 2.4 (/ (* (/ k_th (* rho0 cp_mat)) dt) (* dx_min dx_min))))))',
      '',
      '(define (representative-mass-scale mass_phys rep_count)',
      '  (* mass_phys (max 1.0 rep_count)))',
    ].join('\n'),
  }),
  Object.freeze({
    id: 'soft-elastomer-quench',
    name: 'Soft Elastomer / Cryo Damper Quench',
    description: '0.45x compliant elastomer bulk modulus, damped Tait EOS (gamma - 2), insulated conduction',
    defaultBulkModulusFactor: 0.45,
    defaultThermalAlphaFactor: 0.625,
    vmExpression: '(let* ((f_ghz 5.0) (t_mk 15.0) (x (/ (* 47.99243 f_ghz) t_mk))) (/ 1.0 (- (exp x) 1.0)))',
    source: [
      ';; ULG 2.0 Soft Elastomer / Cryo Damper Constitutive Law',
      '(define (neohookean-iso-pressure J k_vol)',
      '  (* (* 0.45 k_vol) (- J 1.0) J))',
      '',
      '(define (tait-eos-pressure j_val stiffnessPa gamma)',
      '  (* (* 0.55 stiffnessPa) (- (expt (/ 1.0 j_val) (- gamma 2.0)) 1.0)))',
      '',
      '(define (stefan-melt-fraction h_spec h_sol dh_fus)',
      '  (min 1.0 (max 0.0 (/ (- h_spec h_sol) (* 0.85 dh_fus)))))',
      '',
      '(define (fourier-cond-alpha k_th rho0 cp_mat dt dx_min)',
      '  (min 0.14 (max 0.0 (* 1.25 (/ (* (/ k_th (* rho0 cp_mat)) dt) (* dx_min dx_min))))))',
      '',
      '(define (representative-mass-scale mass_phys rep_count)',
      '  (* mass_phys (max 1.0 rep_count)))',
    ].join('\n'),
  }),
]);

function nowMs() {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
}

function clampFinite(val, lo, hi, fallback) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return num < lo ? lo : (num > hi ? hi : num);
}

const ANY_NUM_RE = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
const POS_NUM_RE = /^\+?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;

function parsePositiveFiniteNumber(tok) {
  if (typeof tok !== 'string' || !POS_NUM_RE.test(tok)) return null;
  const num = Number(tok);
  return Number.isFinite(num) && num > 0 ? num : null;
}

function isNumericToken(tok) {
  return typeof tok === 'string' && ANY_NUM_RE.test(tok);
}

/**
 * Strip Scheme/Eshkol `;` line comments while preserving `"..."` string literals
 * (including escaped `\"` and `\\`) and newline structure.
 */
export function stripEshkolComments(source) {
  if (typeof source !== 'string' || source.length === 0) return '';
  let out = '';
  let inStr = false;
  let inComment = false;
  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    if (inComment) {
      if (ch === '\n') {
        inComment = false;
        out += '\n';
      } else if (ch === '\r') {
        out += '\r';
      }
      continue;
    }
    if (inStr) {
      out += ch;
      if (ch === '\\' && i + 1 < source.length) {
        out += source[i + 1];
        i += 1;
      } else if (ch === '"') {
        inStr = false;
      }
      continue;
    }
    if (ch === ';') {
      inComment = true;
      continue;
    }
    if (ch === '"') {
      inStr = true;
      out += ch;
      continue;
    }
    out += ch;
  }
  return out;
}

function isIndexInsideString(text, targetIndex) {
  let inStr = false;
  for (let i = 0; i < targetIndex && i < text.length; i += 1) {
    const ch = text[i];
    if (inStr) {
      if (ch === '\\' && i + 1 < text.length) {
        i += 1;
      } else if (ch === '"') {
        inStr = false;
      }
    } else if (ch === '"') {
      inStr = true;
    }
  }
  return inStr;
}

function extractBalancedDefine(source, fnName) {
  const stripped = stripEshkolComments(source);
  const escapedFn = fnName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`\\(\\s*define\\s+\\(\\s*${escapedFn}(?=[\\s)])`, 'gi');
  let m;
  let matchIndex = -1;
  while ((m = re.exec(stripped)) !== null) {
    if (!isIndexInsideString(stripped, m.index)) {
      matchIndex = m.index;
      break;
    }
  }
  if (matchIndex < 0) return '';
  let depth = 0;
  let inStr = false;
  for (let i = matchIndex; i < stripped.length; i += 1) {
    const ch = stripped[i];
    if (inStr) {
      if (ch === '\\' && i + 1 < stripped.length) {
        i += 1;
      } else if (ch === '"') {
        inStr = false;
      }
      continue;
    }
    if (ch === '"') {
      inStr = true;
      continue;
    }
    if (ch === '(') depth += 1;
    else if (ch === ')') {
      depth -= 1;
      if (depth === 0) return stripped.slice(matchIndex, i + 1);
    }
  }
  return '';
}

function parseSexprList(text) {
  const tokens = [];
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
      i += 1;
      continue;
    }
    if (ch === '(' || ch === ')') {
      tokens.push(ch);
      i += 1;
      continue;
    }
    if (ch === '"') {
      let s = '"';
      i += 1;
      while (i < text.length) {
        const c = text[i];
        s += c;
        i += 1;
        if (c === '\\' && i < text.length) {
          s += text[i];
          i += 1;
        } else if (c === '"') {
          break;
        }
      }
      tokens.push(s);
      continue;
    }
    const start = i;
    while (
      i < text.length &&
      text[i] !== ' ' && text[i] !== '\t' && text[i] !== '\r' && text[i] !== '\n' &&
      text[i] !== '(' && text[i] !== ')' && text[i] !== '"'
    ) {
      i += 1;
    }
    tokens.push(text.slice(start, i));
  }

  let idx = 0;
  function readNode() {
    if (idx >= tokens.length) return null;
    const tok = tokens[idx++];
    if (tok === '(') {
      const list = [];
      while (idx < tokens.length && tokens[idx] !== ')') {
        list.push(readNode());
      }
      if (tokens[idx] === ')') idx += 1;
      return list;
    }
    return tok;
  }

  const forms = [];
  while (idx < tokens.length) {
    if (tokens[idx] === ')') {
      idx += 1;
      continue;
    }
    const form = readNode();
    if (form !== null) forms.push(form);
  }
  return forms;
}

function astContainsSymbol(node, symLower) {
  if (typeof node === 'string') return node.toLowerCase() === symLower;
  if (!Array.isArray(node)) return false;
  return node.some((child) => astContainsSymbol(child, symLower));
}

function evalPurePositiveMul(node) {
  const direct = parsePositiveFiniteNumber(node);
  if (direct !== null) return { valid: true, invalidNumeric: false, value: direct };
  if (isNumericToken(node)) return { valid: false, invalidNumeric: true, value: null };
  if (Array.isArray(node) && node.length >= 2 && node[0] === '*') {
    let prod = 1.0;
    let hasAny = false;
    for (let i = 1; i < node.length; i += 1) {
      const sub = evalPurePositiveMul(node[i]);
      if (!sub.valid) {
        return { valid: false, invalidNumeric: sub.invalidNumeric, value: null };
      }
      prod *= sub.value;
      hasAny = true;
    }
    if (hasAny && Number.isFinite(prod) && prod > 0) {
      return { valid: true, invalidNumeric: false, value: prod };
    }
    return { valid: false, invalidNumeric: true, value: null };
  }
  return { valid: false, invalidNumeric: false, value: null };
}

/**
 * Find the product of strictly-positive numeric factors multiplying `targetSymLower`
 * within a `(* ...)` chain (supports nested `(* (* 1.5 sym) ...)` / `(* (* sym 1.5) ...)`
 * AND flat n-ary `(* 1.5 sym ...)` / `(* sym 1.5 ...)`).
 */
function findProductFactorForSymbol(rootNode, targetSymLower) {
  function collectMulChain(node) {
    if (typeof node === 'string') {
      if (node.toLowerCase() === targetSymLower) {
        return { found: true, hasNum: false, invalidNum: false, factor: 1.0 };
      }
      return { found: false, hasNum: false, invalidNum: false, factor: 1.0 };
    }
    if (!Array.isArray(node) || node.length < 2 || node[0] !== '*') {
      return { found: false, hasNum: false, invalidNum: false, factor: 1.0 };
    }
    let found = false;
    let hasNum = false;
    let invalidNum = false;
    let factor = 1.0;
    for (let i = 1; i < node.length; i += 1) {
      const arg = node[i];
      const sub = collectMulChain(arg);
      if (sub.found) {
        found = true;
        if (sub.invalidNum) invalidNum = true;
        if (sub.hasNum) {
          hasNum = true;
          factor *= sub.factor;
        }
        continue;
      }
      const numEval = evalPurePositiveMul(arg);
      if (numEval.valid) {
        hasNum = true;
        factor *= numEval.value;
      } else if (numEval.invalidNumeric) {
        invalidNum = true;
      }
    }
    if (!found) return { found: false, hasNum: false, invalidNum: false, factor: 1.0 };
    return { found: true, hasNum, invalidNum, factor };
  }

  function search(node) {
    if (!Array.isArray(node) || node.length === 0) return null;
    if (node[0] === '*') {
      const chain = collectMulChain(node);
      if (chain.found) return chain;
    }
    const startIdx = (typeof node[0] === 'string' && node[0].toLowerCase() === 'define' && Array.isArray(node[1]))
      ? 2
      : 1;
    for (let i = startIdx; i < node.length; i += 1) {
      const res = search(node[i]);
      if (res) return res;
    }
    return null;
  }

  return search(rootNode);
}

/**
 * Find the numeric multiplier on a `(* ... (/ ... <sym> ...) ...)` diffusivity term
 * (supports nested, reversed, and flat n-ary forms).
 */
function findQuotientMultiplierForSymbol(rootNode, targetSymLower) {
  function search(node) {
    if (!Array.isArray(node) || node.length === 0) return null;
    if (node[0] === '*') {
      const hasDivWithSym = node.slice(1).some(
        (arg) => Array.isArray(arg) && arg[0] === '/' && astContainsSymbol(arg, targetSymLower)
      );
      if (hasDivWithSym) {
        let hasNum = false;
        let invalidNum = false;
        let factor = 1.0;
        for (let i = 1; i < node.length; i += 1) {
          const arg = node[i];
          if (Array.isArray(arg) && arg[0] === '/' && astContainsSymbol(arg, targetSymLower)) {
            continue;
          }
          const numEval = evalPurePositiveMul(arg);
          if (numEval.valid) {
            hasNum = true;
            factor *= numEval.value;
          } else if (numEval.invalidNumeric) {
            invalidNum = true;
          }
        }
        return { found: true, hasNum, invalidNum, factor };
      }
    }
    const startIdx = (typeof node[0] === 'string' && node[0].toLowerCase() === 'define' && Array.isArray(node[1]))
      ? 2
      : 1;
    for (let i = startIdx; i < node.length; i += 1) {
      const res = search(node[i]);
      if (res) return res;
    }
    return null;
  }

  return search(rootNode);
}

/**
 * Pure static readout extraction for workbench coupling (no eval/code execution).
 * Extracts multiplicative bulk-modulus and Fourier thermal-diffusivity scale factors
 * from comment-stripped balanced `.esk` law definitions (supporting both nested and
 * flat n-ary multiplication), clamping strictly positive finite values to `[0.1, 10.0]`
 * and falling back cleanly to preset defaults when no valid numeric multiplier exists.
 */
export function extractEskLawCoupling(source, fallback = {}) {
  const text = typeof source === 'string' ? source : '';
  let bulkModulusFactor = clampFinite(fallback.defaultBulkModulusFactor, 0.1, 10.0, 1.0);
  let thermalAlphaFactor = clampFinite(fallback.defaultThermalAlphaFactor, 0.1, 10.0, 1.0);

  const neoDef = extractBalancedDefine(text, 'neohookean-iso-pressure');
  if (neoDef) {
    const neoForms = parseSexprList(neoDef);
    const neoAst = neoForms[0] || null;
    const neoChain = neoAst ? findProductFactorForSymbol(neoAst, 'k_vol') : null;
    if (neoChain && !neoChain.invalidNum && neoChain.hasNum && Number.isFinite(neoChain.factor) && neoChain.factor > 0) {
      bulkModulusFactor = clampFinite(neoChain.factor, 0.1, 10.0, bulkModulusFactor);
    } else if (
      neoChain &&
      !neoChain.invalidNum &&
      !neoChain.hasNum &&
      /\(\s*\*\s+k_vol\s+\(\s*-\s+J\s+1(?:\.0)?\s*\)\s+J\s*\)/i.test(neoDef)
    ) {
      bulkModulusFactor = 1.0;
    }
  }

  const fourierDef = extractBalancedDefine(text, 'fourier-cond-alpha');
  if (fourierDef) {
    const fourierForms = parseSexprList(fourierDef);
    const fourierAst = fourierForms[0] || null;
    if (fourierAst) {
      const alphaChain = findProductFactorForSymbol(fourierAst, 'alpha_th');
      if (alphaChain && !alphaChain.invalidNum && alphaChain.hasNum && Number.isFinite(alphaChain.factor) && alphaChain.factor > 0) {
        thermalAlphaFactor = clampFinite(alphaChain.factor, 0.1, 10.0, thermalAlphaFactor);
      } else {
        const quotMul = findQuotientMultiplierForSymbol(fourierAst, 'k_th');
        const kthChain = findProductFactorForSymbol(fourierAst, 'k_th');
        const quotValid = Boolean(quotMul && !quotMul.invalidNum && quotMul.hasNum && Number.isFinite(quotMul.factor) && quotMul.factor > 0);
        const kthValid = Boolean(kthChain && !kthChain.invalidNum && kthChain.hasNum && Number.isFinite(kthChain.factor) && kthChain.factor > 0);
        if (quotValid && kthValid) {
          thermalAlphaFactor = clampFinite((quotMul.factor / 2.0) * kthChain.factor, 0.1, 10.0, thermalAlphaFactor);
        } else if (quotValid && !(kthChain && kthChain.invalidNum)) {
          thermalAlphaFactor = clampFinite(quotMul.factor / 2.0, 0.1, 10.0, thermalAlphaFactor);
        } else if (kthValid && !(quotMul && quotMul.invalidNum)) {
          thermalAlphaFactor = clampFinite(kthChain.factor, 0.1, 10.0, thermalAlphaFactor);
        }
      }
    }
  } else {
    const strippedForms = parseSexprList(stripEshkolComments(text));
    for (const form of strippedForms) {
      const alphaChain = findProductFactorForSymbol(form, 'alpha_th');
      if (alphaChain && !alphaChain.invalidNum && alphaChain.hasNum && Number.isFinite(alphaChain.factor) && alphaChain.factor > 0) {
        thermalAlphaFactor = clampFinite(alphaChain.factor, 0.1, 10.0, thermalAlphaFactor);
        break;
      }
    }
  }

  return Object.freeze({
    bulkModulusFactor,
    thermalAlphaFactor,
  });
}

function getPresetById(presetId) {
  if (!presetId) return DEFAULT_LIVE_ESK_PRESETS[0];
  return DEFAULT_LIVE_ESK_PRESETS.find((p) => p.id === presetId) || DEFAULT_LIVE_ESK_PRESETS[0];
}

function ensureStylesInjected(doc) {
  if (!doc || !doc.head) return;
  if (doc.getElementById(STYLE_ELEMENT_ID)) return;
  const styleEl = doc.createElement('style');
  styleEl.id = STYLE_ELEMENT_ID;
  styleEl.textContent = PANEL_STATIC_CSS;
  doc.head.appendChild(styleEl);
}

export function resolveSameOriginUrl(rawUrl, fallbackHref) {
  const loc = typeof window !== 'undefined' ? window.location : null;
  const hasNonOpaqueWindowOrigin = Boolean(
    loc &&
    typeof loc.origin === 'string' &&
    loc.origin.length > 0 &&
    loc.origin !== 'null' &&
    typeof loc.href === 'string' &&
    loc.href.length > 0
  );
  const trustedBaseHref = hasNonOpaqueWindowOrigin ? loc.href : import.meta.url;

  const hasRaw = rawUrl !== null && rawUrl !== undefined && String(rawUrl).trim() !== '';
  const candidate = hasRaw ? String(rawUrl).trim() : String(fallbackHref ?? '').trim();
  if (!candidate) {
    throw new Error('[eshkol-live-law-panel] Empty asset URL is forbidden');
  }
  if (/[\u0000-\u001f\u007f]/.test(candidate)) {
    throw new Error('[eshkol-live-law-panel] Control characters in asset URL are forbidden');
  }
  if (/^(?:javascript|data|vbscript|blob):/i.test(candidate)) {
    throw new Error(`[eshkol-live-law-panel] Refusing disallowed URL scheme: ${candidate.split(':', 1)[0]}:`);
  }

  const baseUrl = hasRaw ? new URL(trustedBaseHref) : new URL(import.meta.url);
  let target;
  try {
    target = new URL(candidate, baseUrl);
  } catch (err) {
    throw new Error(`[eshkol-live-law-panel] Invalid asset URL: ${err?.message || err}`);
  }

  const isHttp = target.protocol === 'http:' || target.protocol === 'https:';
  const isSameFileBase = target.protocol === 'file:' && baseUrl.protocol === 'file:';
  if (!isHttp && !isSameFileBase) {
    throw new Error(`[eshkol-live-law-panel] Refusing disallowed protocol: ${target.protocol}`);
  }

  if (baseUrl.origin !== 'null') {
    if (target.origin !== baseUrl.origin) {
      throw new Error(`[eshkol-live-law-panel] Refusing cross-origin asset URL: ${target.origin}`);
    }
  } else {
    if (target.protocol !== baseUrl.protocol) {
      throw new Error(
        `[eshkol-live-law-panel] Refusing scheme mismatch under opaque origin: ${target.protocol} vs ${baseUrl.protocol}`
      );
    }
    if (target.host !== baseUrl.host) {
      throw new Error(
        `[eshkol-live-law-panel] Refusing host mismatch under opaque origin: ${target.host}`
      );
    }
    if (target.protocol === 'file:' && hasRaw) {
      const baseDir = baseUrl.pathname.replace(/\/[^/]*$/, '/');
      if (!target.pathname.startsWith(baseDir)) {
        throw new Error(
          `[eshkol-live-law-panel] Refusing file: URL outside trusted base directory: ${target.pathname}`
        );
      }
    }
  }

  return target.href;
}

const loadedScriptPromises = new Map();

function loadSameOriginClassicScript(doc, scriptUrl) {
  const resolved = resolveSameOriginUrl(scriptUrl, scriptUrl);
  if (loadedScriptPromises.has(resolved)) {
    return loadedScriptPromises.get(resolved);
  }
  const promise = new Promise((resolve, reject) => {
    const script = doc.createElement('script');
    script.src = resolved;
    script.async = true;
    script.addEventListener('load', () => resolve(), { once: true });
    script.addEventListener('error', () => {
      loadedScriptPromises.delete(resolved);
      reject(new Error(`[eshkol-live-law-panel] Failed to load same-origin script: ${resolved}`));
    }, { once: true });
    (doc.head || doc.documentElement).appendChild(script);
  });
  loadedScriptPromises.set(resolved, promise);
  return promise;
}

function shortHash(hex) {
  if (!hex || typeof hex !== 'string') return '—';
  return hex.length > 16 ? `${hex.slice(0, 16)}…` : hex;
}

/**
 * Mount the interactive Live Eshkol Law Panel into a DOM container.
 *
 * @param {HTMLElement} container
 * @param {object} [options]
 * @param {string} [options.emitterUrl] URL to `ulg_mpm_emitter.mjs`
 * @param {string} [options.vmBaseUrl] Base URL directory hosting `eshkol-vm.js` + `.wasm`
 * @param {GPUDevice|null} [options.device] Optional externally owned WebGPU GPUDevice
 * @param {GPUDevice|null} [options.gpuDevice] Optional alias for externally owned WebGPU GPUDevice
 * @param {(() => Promise<GPUDevice|null>|GPUDevice|null)|null} [options.getGpuDevice] Optional async callback providing a shared externally owned GPUDevice
 * @param {Function|null} [options.emitterFactory] Optional custom WASM emitter factory
 * @param {object|null} [options.emitterMod] Optional pre-initialized WASM emitter module
 * @param {Function|null} [options.vmFactory] Optional EshkolVM factory override
 * @param {object|null} [options.vm] Optional pre-initialized Eshkol VM instance
 * @param {(receipt: object) => void|null} [options.onCompiled] Callback on compile completion
 * @param {(result: object) => void|null} [options.onVmResult] Callback on VM eval completion
 * @param {string} [options.defaultPresetId] Initial preset ID
 */
export function mountEshkolLiveLawPanel(container, {
  emitterUrl = null,
  vmBaseUrl = DEFAULT_VM_BASE_URL,
  device = null,
  gpuDevice = null,
  getGpuDevice = null,
  emitterFactory = null,
  emitterMod = null,
  vmFactory = null,
  vm = null,
  onCompiled = null,
  onVmResult = null,
  defaultPresetId = DEFAULT_LIVE_ESK_PRESETS[0].id,
} = {}) {
  const doc = container?.ownerDocument || (typeof document !== 'undefined' ? document : null);
  if (!doc || !container || typeof container.appendChild !== 'function') {
    throw new TypeError('[eshkol-live-law-panel] Valid DOM container element is required');
  }

  ensureStylesInjected(doc);

  const initialPreset = getPresetById(defaultPresetId);
  let activePreset = initialPreset;
  let destroyed = false;
  let compileSeq = 0;
  let vmSeq = 0;
  let lastReceipt = null;
  let lastVmResult = null;

  const externalDevice = gpuDevice || device || null;
  let resolvedEmitterPromise = emitterMod ? Promise.resolve(emitterMod) : null;
  let resolvedVmPromise = vm ? Promise.resolve(vm) : null;
  let resolvedDevicePromise = externalDevice ? Promise.resolve(externalDevice) : null;
  let ownedGpuDevice = null;
  let trackedDevice = null;
  let gpuErrorCount = 0;
  const gpuErrors = [];

  const onDeviceUncapturedError = (ev) => {
    gpuErrorCount += 1;
    const msg = String(ev?.error?.message || ev?.error || 'unknown WebGPU error');
    if (gpuErrors.length < 16) gpuErrors.push(msg);
  };

  function attachDeviceErrorListener(dev) {
    if (!dev || trackedDevice === dev) return;
    if (trackedDevice && typeof trackedDevice.removeEventListener === 'function') {
      trackedDevice.removeEventListener('uncapturederror', onDeviceUncapturedError);
    }
    trackedDevice = dev;
    if (typeof dev.addEventListener === 'function') {
      dev.addEventListener('uncapturederror', onDeviceUncapturedError);
    }
  }

  if (externalDevice) {
    attachDeviceErrorListener(externalDevice);
  }

  async function resolveGpuDevice() {
    if (destroyed) return null;
    if (typeof getGpuDevice === 'function') {
      const sharedDev = await getGpuDevice();
      if (destroyed || !sharedDev) return null;
      // Externally owned by caller (e.g. Studio): attach listener only, never set ownedGpuDevice.
      attachDeviceErrorListener(sharedDev);
      return sharedDev;
    }
    if (resolvedDevicePromise) return resolvedDevicePromise;
    const gpuApi = typeof navigator !== 'undefined' ? navigator.gpu : null;
    if (!gpuApi || typeof gpuApi.requestAdapter !== 'function') {
      return null;
    }
    resolvedDevicePromise = (async () => {
      let adapter = await gpuApi.requestAdapter();
      if (!adapter) {
        await new Promise((r) => setTimeout(r, 120));
        adapter = await gpuApi.requestAdapter();
      }
      if (!adapter) return null;
      const dev = await adapter.requestDevice();
      if (destroyed) {
        try { dev.destroy?.(); } catch {}
        return null;
      }
      ownedGpuDevice = dev;
      attachDeviceErrorListener(dev);
      return dev;
    })();
    resolvedDevicePromise.catch(() => {
      resolvedDevicePromise = null;
    });
    return resolvedDevicePromise;
  }

  async function resolveEmitterModule() {
    if (resolvedEmitterPromise) return resolvedEmitterPromise;
    resolvedEmitterPromise = (async () => {
      if (typeof emitterFactory === 'function') {
        return emitterFactory();
      }
      const href = resolveSameOriginUrl(emitterUrl, DEFAULT_EMITTER_REL_PATH);
      const ns = await import(/* @vite-ignore */ href);
      const factory = ns?.default || ns?.Module;
      if (typeof factory !== 'function') {
        throw new Error(`[eshkol-live-law-panel] Module at ${href} did not export an Emscripten factory`);
      }
      return factory();
    })();
    resolvedEmitterPromise.catch(() => {
      resolvedEmitterPromise = null;
    });
    return resolvedEmitterPromise;
  }

  async function resolveVmInstance() {
    if (resolvedVmPromise) return resolvedVmPromise;
    resolvedVmPromise = (async () => {
      const normalizedBase = String(vmBaseUrl || DEFAULT_VM_BASE_URL).replace(/\/+$/, '');
      let factory = typeof vmFactory === 'function' ? vmFactory : globalThis.EshkolVM;
      if (typeof factory !== 'function') {
        const vmScriptHref = `${normalizedBase}/eshkol-vm.js`;
        await loadSameOriginClassicScript(doc, vmScriptHref);
        factory = globalThis.EshkolVM;
      }
      if (typeof factory !== 'function') {
        throw new Error('[eshkol-live-law-panel] EshkolVM factory unavailable after loading eshkol-vm.js');
      }
      const baseResolved = resolveSameOriginUrl(`${normalizedBase}/`, `${normalizedBase}/`);
      return createEshkolVmSession({
        vmFactory: factory,
        webgpu: globalThis.EshkolWebGPU || null,
        wasmUrl: `${baseResolved}eshkol-vm.wasm`,
        locateFile: (file) => `${baseResolved}${file}`,
      });
    })();
    resolvedVmPromise.catch(() => {
      resolvedVmPromise = null;
    });
    return resolvedVmPromise;
  }

  const compiler = createEshkolBrowserCompiler({
    emitterFactory: () => resolveEmitterModule(),
    vmFactory: () => resolveVmInstance(),
  });

  /* ========================================================================
   * Pure createElement / textContent DOM Tree (ZERO innerHTML!)
   * ======================================================================== */
  const root = doc.createElement('div');
  root.className = 'ulg-esk-panel';
  root.setAttribute('data-ulg-esk-panel', '1');
  root.setAttribute('data-schema', ESHKOL_LIVE_LAW_PANEL_SCHEMA);

  const head = doc.createElement('div');
  head.className = 'ulg-esk-head';

  const titleEl = doc.createElement('div');
  titleEl.className = 'ulg-esk-title';
  titleEl.textContent = 'Live Eshkol Law Compiler (.esk -> WASM -> WebGPU WGSL)';

  const statusBadge = doc.createElement('span');
  statusBadge.className = 'ulg-esk-badge';
  statusBadge.setAttribute('data-ulg-esk-status', 'ready');
  statusBadge.textContent = 'READY';

  head.append(titleEl, statusBadge);

  /* Toolbar */
  const toolbar = doc.createElement('div');
  toolbar.className = 'ulg-esk-toolbar';

  const presetLabel = doc.createElement('label');
  presetLabel.className = 'ulg-esk-label';
  const presetCaption = doc.createElement('span');
  presetCaption.textContent = 'Law Preset:';
  const presetSelect = doc.createElement('select');
  presetSelect.className = 'ulg-esk-select';
  presetSelect.setAttribute('data-ulg-esk-preset', '1');
  presetSelect.setAttribute('aria-label', 'Eshkol Law Preset');
  for (const preset of DEFAULT_LIVE_ESK_PRESETS) {
    const opt = doc.createElement('option');
    opt.value = preset.id;
    opt.textContent = preset.name;
    if (preset.id === initialPreset.id) opt.selected = true;
    presetSelect.appendChild(opt);
  }
  presetLabel.append(presetCaption, presetSelect);

  const precLabel = doc.createElement('label');
  precLabel.className = 'ulg-esk-label';
  const precCaption = doc.createElement('span');
  precCaption.textContent = 'Precision:';
  const precSelect = doc.createElement('select');
  precSelect.className = 'ulg-esk-select';
  precSelect.setAttribute('data-ulg-esk-precision', '1');
  precSelect.setAttribute('aria-label', 'WGSL Precision');
  for (const [val, txt] of [['f32', 'f32 (Fast GPU)'], ['sf64', 'sf64 (53-bit IEEE-754)']]) {
    const opt = doc.createElement('option');
    opt.value = val;
    opt.textContent = txt;
    precSelect.appendChild(opt);
  }
  precLabel.append(precCaption, precSelect);

  const sse1Label = doc.createElement('label');
  sse1Label.className = 'ulg-esk-label';
  const sse1Checkbox = doc.createElement('input');
  sse1Checkbox.type = 'checkbox';
  sse1Checkbox.checked = true;
  sse1Checkbox.setAttribute('data-ulg-esk-sse1', '1');
  const sse1Caption = doc.createElement('span');
  sse1Caption.textContent = 'SSE1 Spatial Dir';
  sse1Label.append(sse1Checkbox, sse1Caption);

  const compileBtn = doc.createElement('button');
  compileBtn.type = 'button';
  compileBtn.className = 'ulg-esk-btn ulg-esk-btn-primary';
  compileBtn.setAttribute('data-ulg-esk-compile', '1');
  compileBtn.textContent = 'Validate & Compile to WebGPU WGSL';

  toolbar.append(presetLabel, precLabel, sse1Label, compileBtn);

  /* Source textarea */
  const textarea = doc.createElement('textarea');
  textarea.className = 'ulg-esk-textarea';
  textarea.setAttribute('data-ulg-esk-source', '1');
  textarea.setAttribute('aria-label', 'Eshkol .esk Law Source');
  textarea.spellcheck = false;
  textarea.rows = 10;
  textarea.value = initialPreset.source;

  /* Receipt grid */
  const receiptGrid = doc.createElement('div');
  receiptGrid.className = 'ulg-esk-receipt-grid';

  function makeReceiptCell(labelText, dataAttr, initialText = '—') {
    const cell = doc.createElement('div');
    cell.className = 'ulg-esk-receipt-cell';
    const kEl = doc.createElement('div');
    kEl.className = 'ulg-esk-receipt-key';
    kEl.textContent = labelText;
    const vEl = doc.createElement('div');
    vEl.className = 'ulg-esk-receipt-val';
    vEl.setAttribute(dataAttr, '1');
    vEl.textContent = initialText;
    cell.append(kEl, vEl);
    receiptGrid.appendChild(cell);
    return vEl;
  }

  const latencyValEl = makeReceiptCell('Compile Latency', 'data-ulg-esk-latency');
  const lawHashValEl = makeReceiptCell('Law SHA-256', 'data-ulg-esk-law-hash');
  const wgslHashValEl = makeReceiptCell('WGSL SHA-256', 'data-ulg-esk-wgsl-hash');
  const bytesValEl = makeReceiptCell('Emitted WGSL', 'data-ulg-esk-bytes');
  const errorsValEl = makeReceiptCell('WGSL / GPU Errors', 'data-ulg-esk-wgsl-errors');

  const msgBox = doc.createElement('div');
  msgBox.className = 'ulg-esk-message';
  msgBox.setAttribute('data-ulg-esk-message', '1');
  msgBox.textContent = `Preset loaded: ${initialPreset.name} — ${initialPreset.description}`;

  /* Eshkol v1.4.0 Pure-Math VM Section */
  const vmSection = doc.createElement('div');
  vmSection.className = 'ulg-esk-vm-section';

  const vmHead = doc.createElement('div');
  vmHead.className = 'ulg-esk-head';
  const vmTitle = doc.createElement('div');
  vmTitle.className = 'ulg-esk-title';
  vmTitle.textContent = 'Eshkol v1.4.0 Pure-Math VM Evaluator';
  const vmBadge = doc.createElement('span');
  vmBadge.className = 'ulg-esk-badge';
  vmBadge.setAttribute('data-ulg-esk-vm-status', 'ready');
  vmBadge.textContent = 'VM READY';
  vmHead.append(vmTitle, vmBadge);

  const vmPresetRow = doc.createElement('div');
  vmPresetRow.className = 'ulg-esk-vm-row';
  const vmPresetLabel = doc.createElement('label');
  vmPresetLabel.className = 'ulg-esk-label';
  const vmPresetCaption = doc.createElement('span');
  vmPresetCaption.textContent = 'Math Preset:';
  const vmPresetSelect = doc.createElement('select');
  vmPresetSelect.className = 'ulg-esk-select';
  vmPresetSelect.setAttribute('data-ulg-esk-vm-preset', '1');
  vmPresetSelect.setAttribute('aria-label', 'VM Math Preset');
  for (const vp of DEFAULT_VM_MATH_PRESETS) {
    const opt = doc.createElement('option');
    opt.value = vp.id;
    opt.textContent = vp.name;
    vmPresetSelect.appendChild(opt);
  }
  vmPresetLabel.append(vmPresetCaption, vmPresetSelect);
  vmPresetRow.appendChild(vmPresetLabel);

  const vmRow = doc.createElement('div');
  vmRow.className = 'ulg-esk-vm-row';
  const vmInput = doc.createElement('input');
  vmInput.type = 'text';
  vmInput.className = 'ulg-esk-input';
  vmInput.setAttribute('data-ulg-esk-vm-input', '1');
  vmInput.setAttribute('aria-label', 'Eshkol Pure-Math Expression');
  vmInput.spellcheck = false;
  vmInput.value = initialPreset.vmExpression;

  const vmEvalBtn = doc.createElement('button');
  vmEvalBtn.type = 'button';
  vmEvalBtn.className = 'ulg-esk-btn';
  vmEvalBtn.setAttribute('data-ulg-esk-vm-eval', '1');
  vmEvalBtn.textContent = 'Eval in Eshkol v1.4.0 VM';

  vmRow.append(vmInput, vmEvalBtn);

  const vmOut = doc.createElement('div');
  vmOut.className = 'ulg-esk-vm-out';
  const vmResLabel = doc.createElement('span');
  vmResLabel.textContent = 'Result: ';
  const vmResultEl = doc.createElement('strong');
  vmResultEl.setAttribute('data-ulg-esk-vm-result', '1');
  vmResultEl.textContent = '—';
  const vmHashLabel = doc.createElement('span');
  vmHashLabel.textContent = 'Receipt SHA-256: ';
  const vmHashEl = doc.createElement('span');
  vmHashEl.setAttribute('data-ulg-esk-vm-hash', '1');
  vmHashEl.textContent = '—';
  vmOut.append(vmResLabel, vmResultEl, vmHashLabel, vmHashEl);

  vmSection.append(vmHead, vmPresetRow, vmRow, vmOut);
  root.append(head, toolbar, textarea, receiptGrid, msgBox, vmSection);
  container.appendChild(root);

  function setStatusBadge(kind, text) {
    statusBadge.setAttribute('data-ulg-esk-status', kind);
    statusBadge.textContent = text;
  }

  function setVmBadge(kind, text) {
    vmBadge.setAttribute('data-ulg-esk-vm-status', kind);
    vmBadge.textContent = text;
  }

  async function compileCurrent() {
    if (destroyed) return lastReceipt;
    const seq = ++compileSeq;
    const t0 = nowMs();
    const source = textarea.value;
    const precision = precSelect.value === 'sf64' ? 'sf64' : 'f32';
    const sse1 = Boolean(sse1Checkbox.checked);

    // 1. Fail-closed pure-math sandbox validation BEFORE touching WASM or WebGPU.
    const validation = validateEshkolLawSource(source);
    if (!validation.ok) {
      const compileMs = Number((nowMs() - t0).toFixed(2));
      const rejectedReceipt = Object.freeze({
        schema: ESHKOL_LIVE_LAW_PANEL_SCHEMA,
        ok: false,
        status: 'SANDBOX_REJECTED',
        reason: validation.reason,
        error: validation.error,
        compileMs,
        precision,
        sse1,
        target: null,
        lawHashSha256: validation.lawHashSha256,
        wgslHashSha256: null,
        wgslBytes: 0,
        wgslErrors: 0,
        gpuValidated: false,
        gpuErrorCount,
        coupling: extractEskLawCoupling('', activePreset),
        wgsl: null,
      });
      if (!destroyed && seq === compileSeq) {
        lastReceipt = rejectedReceipt;
        setStatusBadge('sandbox_rejected', `SANDBOX_REJECTED: ${validation.reason}`);
        latencyValEl.textContent = `${compileMs.toFixed(2)} ms`;
        lawHashValEl.textContent = shortHash(validation.lawHashSha256);
        wgslHashValEl.textContent = '—';
        bytesValEl.textContent = '0 B (blocked)';
        errorsValEl.textContent = `0 / ${gpuErrorCount}`;
        msgBox.textContent = `SANDBOX_REJECTED (${validation.reason}): ${validation.error}`;
      }
      return rejectedReceipt;
    }

    setStatusBadge('compiling', 'COMPILING...');
    msgBox.textContent = `Compiling .esk -> ulg_mpm_emitter.wasm (${precision}, sse1=${sse1})...`;

    try {
      const gpuDev = await resolveGpuDevice();
      const gpuErrBefore = gpuErrorCount;
      let compiledReceipt;
      let gpuValidated = false;
      let entryPoint = null;

      if (gpuDev) {
        const pipeRes = await compiler.compileAndCreatePipeline(gpuDev, source, {
          precision,
          sse1,
          entryPoint: 'p2g_scatter',
        });
        compiledReceipt = pipeRes.receipt;
        entryPoint = pipeRes.entryPoint;
        gpuValidated = true;
      } else {
        compiledReceipt = await compiler.compileLawToWgsl(source, { precision, sse1 });
      }

      const compileMs = Number((nowMs() - t0).toFixed(2));
      const coupling = extractEskLawCoupling(source, activePreset);
      const wgslErrors = Number(compiledReceipt.compilationErrorCount ?? 0);
      const compileGpuErrors = Math.max(0, gpuErrorCount - gpuErrBefore);

      if (compileGpuErrors > 0) {
        const recentGpuErr = gpuErrors.length > 0 ? gpuErrors[gpuErrors.length - 1] : 'WebGPU uncaptured error';
        const gpuErrorReceipt = Object.freeze({
          schema: ESHKOL_LIVE_LAW_PANEL_SCHEMA,
          bridgeSchema: compiledReceipt.schema,
          abiFingerprint: compiledReceipt.abiFingerprint,
          ok: false,
          status: 'GPU_ERROR',
          reason: 'gpu_error',
          error: `WebGPU uncaptured error during pipeline compilation (${compileGpuErrors}): ${recentGpuErr}`,
          presetId: activePreset.id,
          compileMs,
          precision,
          sse1,
          target: compiledReceipt.target,
          entryPoint,
          lawHashSha256: compiledReceipt.lawHashSha256,
          wgslHashSha256: compiledReceipt.wgslHashSha256,
          wgslBytes: compiledReceipt.wgslBytes,
          wgslErrors,
          gpuValidated: false,
          gpuErrorCount: compileGpuErrors,
          totalGpuErrorCount: gpuErrorCount,
          definedFunctions: Object.freeze([...(validation.definedFunctions || [])]),
          coupling,
          wgsl: null,
        });
        if (!destroyed && seq === compileSeq) {
          lastReceipt = gpuErrorReceipt;
          setStatusBadge('error', `GPU_ERROR (${compileGpuErrors})`);
          latencyValEl.textContent = `${compileMs.toFixed(2)} ms`;
          lawHashValEl.textContent = shortHash(gpuErrorReceipt.lawHashSha256);
          lawHashValEl.title = gpuErrorReceipt.lawHashSha256;
          wgslHashValEl.textContent = '—';
          wgslHashValEl.title = '';
          bytesValEl.textContent = '0 B (GPU error)';
          errorsValEl.textContent = `${wgslErrors} / ${compileGpuErrors}`;
          msgBox.textContent = `GPU_ERROR: ${gpuErrorReceipt.error}`;
        }
        return gpuErrorReceipt;
      }

      const receipt = Object.freeze({
        schema: ESHKOL_LIVE_LAW_PANEL_SCHEMA,
        bridgeSchema: compiledReceipt.schema,
        abiFingerprint: compiledReceipt.abiFingerprint,
        ok: true,
        status: 'COMPILED',
        reason: null,
        error: null,
        presetId: activePreset.id,
        compileMs,
        precision,
        sse1,
        target: compiledReceipt.target,
        entryPoint,
        lawHashSha256: compiledReceipt.lawHashSha256,
        wgslHashSha256: compiledReceipt.wgslHashSha256,
        wgslBytes: compiledReceipt.wgslBytes,
        wgslErrors,
        gpuValidated,
        gpuErrorCount: compileGpuErrors,
        totalGpuErrorCount: gpuErrorCount,
        definedFunctions: Object.freeze([...(validation.definedFunctions || [])]),
        coupling,
        wgsl: compiledReceipt.wgsl,
      });

      if (!destroyed && seq === compileSeq) {
        lastReceipt = receipt;
        setStatusBadge('compiled', gpuValidated ? 'COMPILED (WebGPU)' : 'COMPILED (WGSL)');
        latencyValEl.textContent = `${compileMs.toFixed(2)} ms`;
        lawHashValEl.textContent = shortHash(receipt.lawHashSha256);
        lawHashValEl.title = receipt.lawHashSha256;
        wgslHashValEl.textContent = shortHash(receipt.wgslHashSha256);
        wgslHashValEl.title = receipt.wgslHashSha256;
        bytesValEl.textContent = `${receipt.wgslBytes.toLocaleString()} B (${receipt.target})`;
        errorsValEl.textContent = `${wgslErrors} / ${receipt.gpuErrorCount}`;
        msgBox.textContent =
          `COMPILED ${receipt.target} in ${compileMs.toFixed(2)} ms | ` +
          `k_eff=${coupling.bulkModulusFactor.toFixed(2)}x | alpha=${coupling.thermalAlphaFactor.toFixed(2)}x | ` +
          `webgpu=${gpuValidated ? `pipeline:${entryPoint}` : 'wgsl-only'}`;
        if (typeof onCompiled === 'function') {
          try {
            onCompiled(receipt);
          } catch {
            /* isolate consumer callback errors */
          }
        }
      }
      return receipt;
    } catch (err) {
      const compileMs = Number((nowMs() - t0).toFixed(2));
      const reason = String(err?.reason || 'compile_error');
      const isSandbox = Boolean(err?.validation && err.validation.ok === false);
      const statusText = isSandbox ? `SANDBOX_REJECTED: ${reason}` : `ERROR: ${reason}`;
      const failedReceipt = Object.freeze({
        schema: ESHKOL_LIVE_LAW_PANEL_SCHEMA,
        ok: false,
        status: isSandbox ? 'SANDBOX_REJECTED' : 'ERROR',
        reason,
        error: String(err?.message || err),
        compileMs,
        precision,
        sse1,
        target: null,
        lawHashSha256: validation.lawHashSha256,
        wgslHashSha256: null,
        wgslBytes: 0,
        wgslErrors: Array.isArray(err?.compilationErrors) ? err.compilationErrors.length : 1,
        gpuValidated: false,
        gpuErrorCount,
        coupling: extractEskLawCoupling('', activePreset),
        wgsl: null,
      });

      if (!destroyed && seq === compileSeq) {
        lastReceipt = failedReceipt;
        setStatusBadge(isSandbox ? 'sandbox_rejected' : 'error', statusText);
        latencyValEl.textContent = `${compileMs.toFixed(2)} ms`;
        lawHashValEl.textContent = shortHash(validation.lawHashSha256);
        wgslHashValEl.textContent = '—';
        bytesValEl.textContent = '0 B';
        errorsValEl.textContent = `${failedReceipt.wgslErrors} / ${gpuErrorCount}`;
        msgBox.textContent = `${statusText} — ${failedReceipt.error}`;
      }
      return failedReceipt;
    }
  }

  async function evaluateExpression(exprOverride) {
    if (destroyed) return lastVmResult;
    const seq = ++vmSeq;
    const t0 = nowMs();
    const expr = exprOverride !== undefined ? String(exprOverride) : vmInput.value;
    if (exprOverride !== undefined) {
      vmInput.value = expr;
    }

    // 1. Fail-closed sandbox validation BEFORE loading or invoking Eshkol VM.
    const validation = validateEshkolLawSource(expr);
    if (!validation.ok) {
      const evalMs = Number((nowMs() - t0).toFixed(2));
      const rejRes = Object.freeze({
        schema: ESHKOL_LIVE_LAW_PANEL_SCHEMA,
        ok: false,
        status: 'SANDBOX_REJECTED',
        reason: validation.reason,
        error: validation.error,
        evalMs,
        numericValue: null,
        rawOutput: '',
        exprHashSha256: validation.lawHashSha256,
        resultHashSha256: null,
      });
      if (!destroyed && seq === vmSeq) {
        lastVmResult = rejRes;
        setVmBadge('sandbox_rejected', `SANDBOX_REJECTED: ${validation.reason}`);
        vmResultEl.textContent = validation.error;
        vmHashEl.textContent = shortHash(validation.lawHashSha256);
      }
      return rejRes;
    }

    setVmBadge('evaluating', 'EVALUATING...');
    try {
      const vmInst = await resolveVmInstance();
      const evalOut = await compiler.evaluatePureMathInVm(vmInst, expr);
      const evalMs = Number((nowMs() - t0).toFixed(2));
      const resObj = Object.freeze({
        schema: ESHKOL_LIVE_LAW_PANEL_SCHEMA,
        ok: Boolean(evalOut.ok),
        status: evalOut.ok ? 'OK' : 'ERROR',
        reason: evalOut.ok ? null : (evalOut.reason || 'vm_eval_error'),
        error: evalOut.ok ? null : (evalOut.error || 'VM evaluation failed'),
        evalMs,
        value: evalOut.value,
        numericValue: evalOut.numericValue,
        rawOutput: evalOut.rawOutput,
        exprHashSha256: evalOut.receipt?.exprHashSha256 || validation.lawHashSha256,
        resultHashSha256: evalOut.receipt?.resultHashSha256 || null,
        receipt: evalOut.receipt || null,
      });
      if (!destroyed && seq === vmSeq) {
        lastVmResult = resObj;
        if (resObj.ok) {
          setVmBadge('ok', `VM OK (${evalMs.toFixed(1)} ms)`);
          vmResultEl.textContent = resObj.numericValue !== null
            ? String(resObj.numericValue)
            : String(resObj.rawOutput);
          vmHashEl.textContent = shortHash(resObj.resultHashSha256);
          vmHashEl.title = `expr=${resObj.exprHashSha256} result=${resObj.resultHashSha256}`;
          if (typeof onVmResult === 'function') {
            try {
              onVmResult(resObj);
            } catch {
              /* isolate consumer callback errors */
            }
          }
        } else {
          setVmBadge('error', `ERROR: ${resObj.reason}`);
          vmResultEl.textContent = String(resObj.error);
          vmHashEl.textContent = shortHash(resObj.exprHashSha256);
        }
      }
      return resObj;
    } catch (err) {
      const evalMs = Number((nowMs() - t0).toFixed(2));
      const reason = String(err?.reason || 'vm_error');
      const isSandbox = Boolean(err?.validation && err.validation.ok === false);
      const errRes = Object.freeze({
        schema: ESHKOL_LIVE_LAW_PANEL_SCHEMA,
        ok: false,
        status: isSandbox ? 'SANDBOX_REJECTED' : 'ERROR',
        reason,
        error: String(err?.message || err),
        evalMs,
        numericValue: null,
        rawOutput: '',
        exprHashSha256: validation.lawHashSha256,
        resultHashSha256: null,
      });
      if (!destroyed && seq === vmSeq) {
        lastVmResult = errRes;
        setVmBadge(
          isSandbox ? 'sandbox_rejected' : 'error',
          isSandbox ? `SANDBOX_REJECTED: ${reason}` : `ERROR: ${reason}`
        );
        vmResultEl.textContent = errRes.error;
        vmHashEl.textContent = shortHash(validation.lawHashSha256);
      }
      return errRes;
    }
  }

  function selectPreset(presetId) {
    const found = getPresetById(presetId);
    compileSeq += 1;
    activePreset = found;
    lastReceipt = null;
    presetSelect.value = found.id;
    textarea.value = found.source;
    vmInput.value = found.vmExpression;
    setStatusBadge('ready', 'PRESET LOADED (UNCOMPILED)');
    latencyValEl.textContent = '—';
    lawHashValEl.textContent = '—';
    lawHashValEl.title = '';
    wgslHashValEl.textContent = '—';
    wgslHashValEl.title = '';
    bytesValEl.textContent = '—';
    errorsValEl.textContent = '—';
    msgBox.textContent = `PRESET LOADED (UNCOMPILED): ${found.name} — ${found.description}`;
    return found;
  }

  function setSource(src) {
    textarea.value = String(src ?? '');
  }

  const onPresetChange = () => {
    selectPreset(presetSelect.value);
  };
  const onVmPresetChange = () => {
    const vp = DEFAULT_VM_MATH_PRESETS.find((p) => p.id === vmPresetSelect.value);
    if (vp) vmInput.value = vp.expression;
  };
  const onCompileClick = () => {
    void compileCurrent();
  };
  const onVmEvalClick = () => {
    void evaluateExpression();
  };

  presetSelect.addEventListener('change', onPresetChange);
  vmPresetSelect.addEventListener('change', onVmPresetChange);
  compileBtn.addEventListener('click', onCompileClick);
  vmEvalBtn.addEventListener('click', onVmEvalClick);

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    presetSelect.removeEventListener('change', onPresetChange);
    vmPresetSelect.removeEventListener('change', onVmPresetChange);
    compileBtn.removeEventListener('click', onCompileClick);
    vmEvalBtn.removeEventListener('click', onVmEvalClick);
    if (trackedDevice && typeof trackedDevice.removeEventListener === 'function') {
      trackedDevice.removeEventListener('uncapturederror', onDeviceUncapturedError);
    }
    trackedDevice = null;
    if (ownedGpuDevice) {
      try { ownedGpuDevice.destroy?.(); } catch {}
      ownedGpuDevice = null;
    }
    root.remove();
  }

  return Object.freeze({
    schema: ESHKOL_LIVE_LAW_PANEL_SCHEMA,
    root,
    destroy,
    dispose: destroy,
    getLastReceipt: () => lastReceipt,
    getLastVmResult: () => lastVmResult,
    compileCurrent,
    evaluateExpression,
    setSource,
    getSource: () => textarea.value,
    selectPreset,
  });
}
