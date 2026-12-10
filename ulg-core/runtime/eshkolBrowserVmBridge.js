/**
 * @file eshkolBrowserVmBridge.js
 * @brief ULG 2.0 Browser/Node/Worker Eshkol VM & Live `.esk` -> WGSL Compiler Bridge.
 *
 * Zero DOM dependencies, zero Three.js dependencies, zero external imports.
 * Works identically in Node ESM, Browser main thread ESM, and Web Worker ESM.
 *
 * Security model (mirrors `ulg-core/security/ulg_capsule_security.c`):
 *   - Strict fail-closed pure-math `.esk` sandbox validator runs BEFORE a single
 *     byte is passed to `ulg_mpm_emitter.wasm` or the Eshkol v1.4.0 browser VM.
 *   - Rejects all 5 Eshkol parser-differential tokens (`#|`, `|#`, `|`, `~{`,
 *     `\`, `:`), NUL/control bytes, quote/quasiquote/unquote/datum-comment
 *     reader macros, unbalanced delimiters, excessive nesting depth, unbounded
 *     recursion, and any non-allowlisted identifier.
 *   - Cryptographic SHA-256 receipts (WebCrypto `crypto.subtle.digest` when
 *     available, with deterministic pure-JS FIPS 180-4 SHA-256 fallback).
 */

export const ESHKOL_BROWSER_VM_BRIDGE_SCHEMA = 'ulg2.eshkol-browser-vm-bridge.v1';

const DEFAULT_ABI_FINGERPRINT = 'ulg-world-v2:abi2h32s6a16';
const DEFAULT_MAX_BYTES = 65536;
const MAX_ALLOWED_BYTES_CAP = 16 * 1024 * 1024;
const MAX_SIGNED_INT32_BYTES = 0x7fffffff;
const DEFAULT_MAX_DEPTH = 64;
const DEFAULT_MAX_AST_NODES = 8192;
const MAX_SYMBOL_LEN = 128;

/* ============================================================================
 * UTF-8 Encoding & Deterministic FIPS 180-4 SHA-256 (Sync + WebCrypto Async)
 * ============================================================================ */

function encodeUtf8Bytes(input) {
  if (input instanceof Uint8Array) return input;
  if (ArrayBuffer.isView(input)) {
    return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  }
  if (input instanceof ArrayBuffer) return new Uint8Array(input);
  const str = String(input);
  if (typeof TextEncoder === 'function') {
    return new TextEncoder().encode(str);
  }
  const out = [];
  for (let i = 0; i < str.length; i += 1) {
    let cp = str.codePointAt(i);
    if (cp > 0xffff) i += 1;
    if (cp <= 0x7f) {
      out.push(cp);
    } else if (cp <= 0x7ff) {
      out.push(0xc0 | (cp >> 6), 0x80 | (cp & 0x3f));
    } else if (cp <= 0xffff) {
      out.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
    } else {
      out.push(
        0xf0 | (cp >> 18),
        0x80 | ((cp >> 12) & 0x3f),
        0x80 | ((cp >> 6) & 0x3f),
        0x80 | (cp & 0x3f)
      );
    }
  }
  return new Uint8Array(out);
}

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
]);

function rotr32(x, n) {
  return (x >>> n) | (x << (32 - n));
}

function bytesToHex(bytes) {
  let hex = '';
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

/**
 * Pure-JS FIPS 180-4 SHA-256 returning lowercase 64-char hex digest.
 */
export function sha256HexSync(input) {
  const bytes = encodeUtf8Bytes(input);
  const byteLen = bytes.length;
  const totalLen = ((byteLen + 9 + 63) & ~63);
  const padded = new Uint8Array(totalLen);
  padded.set(bytes, 0);
  padded[byteLen] = 0x80;

  const bitLenHi = Math.floor(byteLen / 0x20000000);
  const bitLenLo = (byteLen << 3) >>> 0;
  const view = new DataView(padded.buffer);
  view.setUint32(totalLen - 8, bitLenHi >>> 0, false);
  view.setUint32(totalLen - 4, bitLenLo >>> 0, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);
  for (let offset = 0; offset < totalLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 = rotr32(w[i - 15], 7) ^ rotr32(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr32(w[i - 2], 17) ^ rotr32(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i += 1) {
      const s1 = rotr32(e, 6) ^ rotr32(e, 11) ^ rotr32(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + s1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const s0 = rotr32(a, 2) ^ rotr32(a, 13) ^ rotr32(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (s0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + t1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  outView.setUint32(0, h0, false);
  outView.setUint32(4, h1, false);
  outView.setUint32(8, h2, false);
  outView.setUint32(12, h3, false);
  outView.setUint32(16, h4, false);
  outView.setUint32(20, h5, false);
  outView.setUint32(24, h6, false);
  outView.setUint32(28, h7, false);
  return bytesToHex(out);
}

/**
 * Async SHA-256 preferring WebCrypto `crypto.subtle.digest('SHA-256', ...)`
 * when available, falling back seamlessly to deterministic pure-JS FIPS 180-4.
 */
export async function sha256Hex(input) {
  const bytes = encodeUtf8Bytes(input);
  const subtle = globalThis.crypto?.subtle;
  if (subtle && typeof subtle.digest === 'function') {
    try {
      const digest = await subtle.digest('SHA-256', bytes);
      return bytesToHex(new Uint8Array(digest));
    } catch {
      // Fallback below when crypto.subtle is restricted (e.g., non-secure context)
    }
  }
  return sha256HexSync(bytes);
}

/* ============================================================================
 * Phase 5B Pure-Math `.esk` Sandbox Allowlist & Denied Capability Rules
 * Mirrors `ulg-core/security/ulg_capsule_security.c`.
 * ============================================================================ */

const DENIED_EXACT_SYMBOLS = new Set([
  // Host filesystem I/O
  'open-input-file', 'open-binary-input-file', 'open-input-bytevector',
  'open-output-bytevector', 'call-with-input-file', 'with-input-from-file',
  'read-file', 'file-exists?', 'directory-list', 'load', 'include',
  'include-ci', 'include-shared', 'import', 'require', 'fopen', 'fread',
  'open-output-file', 'open-binary-output-file', 'call-with-output-file',
  'with-output-to-file', 'write-file', 'delete-file', 'rename-file',
  'copy-file', 'create-directory', 'delete-directory', 'fwrite', 'unlink',
  'remove', 'chmod', 'chown', 'read', 'write', 'open-input-string',
  'open-output-string', 'current-input-port', 'current-output-port',
  'current-error-port', 'close-input-port', 'close-output-port',
  // Processes, pipes, shell
  'system', 'shell', 'popen', 'pclose', 'exec', 'execl', 'execv', 'execve',
  'process', 'open-process', 'spawn', 'fork', 'run-command', 'exit',
  'emergency-exit', 'abort',
  // Raw FFI / extern / capability bypass
  'extern', 'extern-var', 'dlopen', 'dlsym', 'dlclose', 'ffi-call',
  'c-lambda', 'foreign-lambda', 'foreign-procedure',
  // Network sockets
  'socket', 'connect', 'bind', 'listen', 'accept', 'sendto', 'recvfrom',
  'fetch', 'curl',
  // Environment, dynamic eval, macros, continuations, mutation
  'getenv', 'get-environment-variable', 'get-environment-variables',
  'setenv', 'unsetenv', 'putenv', 'eval', 'apply', 'compile',
  'define-syntax', 'syntax-rules', 'define-macro', 'dynamic-wind',
  'parameterize', 'environment', 'scheme-report-environment',
  'null-environment', 'interaction-environment', 'string->symbol',
  'datum->syntax', 'dynamic-require', 'call/cc',
  'call-with-current-continuation', 'set!', 'vector-set!', 'bytevector-u8-set!'
]);

const DENIED_PREFIX_SYMBOLS = [
  'process-', 'eshkol_capability_runtime', 'http-', 'https-', 'tcp-', 'udp-',
  'ws-', 'wss-', 'websocket-', 'unix-socket-', 'dns-', 'tls-', 'net-', 'keychain'
];

const ALLOWED_SPECIAL_FORMS = new Set([
  'define', 'let', 'let*', 'lambda', 'if', 'cond', 'and', 'or', 'begin'
]);

const ALLOWED_PURE_CONSTANTS = new Set([
  'pi', 'e', 'else', '#t', '#f', '#true', '#false'
]);

const ALLOWED_PURE_OPERATORS = new Set([
  // Arithmetic & comparisons
  '+', '-', '*', '/', '=', '<', '<=', '>', '>=',
  // Boolean & numeric predicates
  'not', 'zero?', 'positive?', 'negative?', 'even?', 'odd?',
  'finite?', 'infinite?', 'nan?', 'number?', 'real?', 'integer?', 'boolean?',
  'eq?', 'eqv?', 'equal?',
  // Pure mathematical & physics functions
  'abs', 'min', 'max', 'sqrt', 'cbrt', 'exp', 'log', 'log10', 'log2',
  'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'atan2',
  'sinh', 'cosh', 'tanh', 'asinh', 'acosh', 'atanh',
  'expt', 'pow', 'square', 'floor', 'ceiling', 'truncate', 'round',
  'modulo', 'remainder', 'quotient', 'gcd', 'lcm', 'exact', 'inexact',
  'clamp', 'lerp', 'fma', 'hypot', 'copysign', 'erf', 'erfc',
  // Pure vector/tensor/autodiff primitives from ulg_capsule_security.c
  'dot', 'cross', 'norm', 'vadd', 'vsub', 'vmul', 'vscale', 'vnorm',
  'derivative', 'gradient', 'jacobian', 'hessian', 'divergence', 'curl', 'laplacian',
  'dual', 'make-dual', 'dual-value', 'dual-deriv'
]);

function isAllowedPureValue(symLower) {
  return ALLOWED_PURE_CONSTANTS.has(symLower) || ALLOWED_PURE_OPERATORS.has(symLower);
}

function isDeniedSymbol(symLower) {
  if (DENIED_EXACT_SYMBOLS.has(symLower)) return true;
  for (let i = 0; i < DENIED_PREFIX_SYMBOLS.length; i += 1) {
    if (symLower.startsWith(DENIED_PREFIX_SYMBOLS[i])) return true;
  }
  return false;
}

function isReservedBindingName(symLower) {
  return (
    isDeniedSymbol(symLower) ||
    ALLOWED_SPECIAL_FORMS.has(symLower) ||
    ALLOWED_PURE_OPERATORS.has(symLower) ||
    ALLOWED_PURE_CONSTANTS.has(symLower) ||
    symLower === 'display' ||
    symLower === 'newline'
  );
}

function isNumericLiteral(tok) {
  return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(tok);
}

function isAsciiWhitespace(ch) {
  return ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n';
}

// Matches Eshkol's vm_parser.c bare-symbol scan stop set exactly:
// ASCII whitespace, '(', ')', and '"'.
function isBareSymbolStopChar(ch) {
  return isAsciiWhitespace(ch) || ch === '(' || ch === ')' || ch === '"';
}

/**
 * Fail-closed pure-math `.esk` sandbox validator mirroring
 * `ulg-core/security/ulg_capsule_security.c`.
 *
 * Returns `{ ok, error, reason, lawHashSha256, bytes, maxDepthObserved, astNodeCount, definedFunctions }`.
 */
export function validateEshkolLawSource(source, {
  maxBytes = DEFAULT_MAX_BYTES,
  maxDepth = DEFAULT_MAX_DEPTH,
  maxAstNodes = DEFAULT_MAX_AST_NODES
} = {}) {
  if (typeof source !== 'string') {
    return {
      ok: false,
      error: 'Eshkol law source must be a string',
      reason: 'invalid_type',
      lawHashSha256: null
    };
  }

  if (!Number.isFinite(maxBytes) || maxBytes <= 0) {
    return {
      ok: false,
      error: `Invalid maxBytes (${maxBytes})`,
      reason: 'source_too_large',
      lawHashSha256: null
    };
  }
  const effectiveMaxBytes = Math.min(Math.floor(maxBytes), MAX_ALLOWED_BYTES_CAP);
  if (!Number.isFinite(maxDepth) || maxDepth <= 0) {
    return {
      ok: false,
      error: `Invalid maxDepth (${maxDepth})`,
      reason: 'max_depth_exceeded',
      lawHashSha256: null
    };
  }
  if (!Number.isFinite(maxAstNodes) || maxAstNodes <= 0) {
    return {
      ok: false,
      error: `Invalid maxAstNodes (${maxAstNodes})`,
      reason: 'ast_limit_exceeded',
      lawHashSha256: null
    };
  }

  // Fast guard before allocating UTF-8 buffers on multi-megabyte adversarial inputs.
  if (source.length > MAX_ALLOWED_BYTES_CAP) {
    return {
      ok: false,
      error: `Eshkol law source (${source.length}+ bytes) exceeds maxBytes (${effectiveMaxBytes})`,
      reason: 'source_too_large',
      lawHashSha256: null
    };
  }

  const utf8Bytes = encodeUtf8Bytes(source);
  const bytes = utf8Bytes.byteLength;
  const lawHashSha256 = sha256HexSync(utf8Bytes);

  if (bytes === 0 || source.trim().length === 0) {
    return {
      ok: false,
      error: 'Eshkol law source must be non-empty',
      reason: 'empty_source',
      lawHashSha256
    };
  }
  if (bytes >= MAX_SIGNED_INT32_BYTES || bytes > effectiveMaxBytes) {
    return {
      ok: false,
      error: `Eshkol law source (${bytes} bytes) exceeds maxBytes (${effectiveMaxBytes})`,
      reason: 'source_too_large',
      lawHashSha256
    };
  }

  // Raw scan for embedded NUL bytes, disallowed ASCII control characters,
  // and lone UTF-16 surrogates everywhere in source.
  for (let i = 0; i < source.length; i += 1) {
    const code = source.charCodeAt(i);
    if (code === 0) {
      return {
        ok: false,
        error: `Embedded NUL byte at offset ${i} is forbidden`,
        reason: 'nul_byte',
        lawHashSha256
      };
    }
    if ((code < 0x20 && code !== 0x09 && code !== 0x0a && code !== 0x0d) || code === 0x7f) {
      return {
        ok: false,
        error: `Disallowed control character 0x${code.toString(16).padStart(2, '0')} at offset ${i}`,
        reason: 'control_char',
        lawHashSha256
      };
    }
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = i + 1 < source.length ? source.charCodeAt(i + 1) : 0;
      if (next >= 0xdc00 && next <= 0xdfff) {
        i += 1;
      } else {
        return {
          ok: false,
          error: `Lone UTF-16 high surrogate 0x${code.toString(16).padStart(4, '0')} at offset ${i} is forbidden`,
          reason: 'invalid_utf16',
          lawHashSha256
        };
      }
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      return {
        ok: false,
        error: `Lone UTF-16 low surrogate 0x${code.toString(16).padStart(4, '0')} at offset ${i} is forbidden`,
        reason: 'invalid_utf16',
        lawHashSha256
      };
    }
  }

  const len = source.length;
  const state = {
    pos: 0,
    depth: 0,
    maxDepthObserved: 0,
    astNodes: 0,
    error: null,
    reason: null,
    definedFns: new Map(), // nameLower -> { callable: boolean }
    callEdges: new Map(),  // callerLower -> Set<calleeLower>
    localStack: [],        // stack of local variable names (lowercased)
    unresolvedRefs: [],    // { name, isCallHead }
    currentFn: null
  };

  const fail = (reason, error) => {
    if (!state.error) {
      state.reason = reason;
      state.error = error;
    }
    return false;
  };

  const accountNode = () => {
    state.astNodes += 1;
    if (state.astNodes > maxAstNodes) {
      return fail('ast_limit_exceeded', `AST node count exceeded limit (${maxAstNodes})`);
    }
    return true;
  };

  const enterDepth = () => {
    state.depth += 1;
    if (state.depth > state.maxDepthObserved) state.maxDepthObserved = state.depth;
    if (state.depth > maxDepth) {
      return fail('max_depth_exceeded', `Nesting depth ${state.depth} exceeds maxDepth (${maxDepth})`);
    }
    return true;
  };

  const isLocalVar = (nameLower) => {
    for (let i = state.localStack.length - 1; i >= 0; i -= 1) {
      if (state.localStack[i] === nameLower) return true;
    }
    return false;
  };

  const recordEdge = (calleeLower) => {
    if (!state.currentFn) return;
    let set = state.callEdges.get(state.currentFn);
    if (!set) {
      set = new Set();
      state.callEdges.set(state.currentFn, set);
    }
    set.add(calleeLower);
  };

  const skipWsAndComments = () => {
    while (state.pos < len) {
      const ch = source[state.pos];
      if (isAsciiWhitespace(ch)) {
        state.pos += 1;
        continue;
      }
      if (ch === ';') {
        if (state.pos > 0) {
          const prev = source[state.pos - 1];
          if (!isAsciiWhitespace(prev) && prev !== '(' && prev !== ')') {
            return fail('parser_differential', "Line comment ';' glued to preceding token is forbidden in untrusted .esk laws");
          }
        }
        while (state.pos < len && source[state.pos] !== '\n') state.pos += 1;
        continue;
      }
      if (ch === '#' && state.pos + 1 < len && source[state.pos + 1] === '|') {
        return fail('parser_differential', 'Block comment syntax #| is forbidden in untrusted .esk laws');
      }
      if (ch === '|' && state.pos + 1 < len && source[state.pos + 1] === '#') {
        return fail('parser_differential', 'Block comment close |# is forbidden in untrusted .esk laws');
      }
      break;
    }
    return true;
  };

  const readSymbolLower = () => {
    if (state.pos >= len) {
      fail('syntax_error', 'Unexpected end of input while reading symbol');
      return null;
    }
    const start = state.pos;
    let sym = '';
    while (state.pos < len && !isBareSymbolStopChar(source[state.pos])) {
      const ch = source[state.pos];
      if (
        ch === ';' || ch === '\'' || ch === '`' || ch === ',' ||
        ch === ':' || ch === '[' || ch === ']' || ch === '\\' || ch === '|'
      ) {
        fail('parser_differential', `Parser-differential token '${ch}' inside bare symbol is forbidden`);
        return null;
      }
      if (ch === '~' && state.pos + 1 < len && source[state.pos + 1] === '{') {
        fail('parser_differential', 'Interpolation token ~{ is forbidden');
        return null;
      }
      if (ch === '#' && state.pos + 1 < len && source[state.pos + 1] === '|') {
        fail('parser_differential', 'Block comment syntax #| is forbidden');
        return null;
      }
      const code = ch.charCodeAt(0);
      if (code < 0x21 || code > 0x7e) {
        fail('parser_differential', `Non-ASCII or control character 0x${code.toString(16)} in identifier is forbidden`);
        return null;
      }
      sym += ch.toLowerCase();
      state.pos += 1;
      if (sym.length > MAX_SYMBOL_LEN) {
        fail('syntax_error', `Identifier length exceeds ${MAX_SYMBOL_LEN} chars`);
        return null;
      }
    }
    if (state.pos === start || sym.length === 0) {
      fail('syntax_error', `Expected valid symbol token at offset ${start}`);
      return null;
    }
    if (sym[0] === '#' && sym !== '#t' && sym !== '#f' && sym !== '#true' && sym !== '#false') {
      fail('parser_differential', `Unsupported # reader token '${sym}' is forbidden`);
      return null;
    }
    return sym;
  };

  const parseParamList = (pushLocals) => {
    if (!skipWsAndComments()) return false;
    if (state.pos < len && (source[state.pos] === '[' || source[state.pos] === ']')) {
      return fail('parser_differential', `Square bracket delimiter '${source[state.pos]}' is unsupported and forbidden`);
    }
    if (state.pos >= len || source[state.pos] !== '(') {
      return fail('syntax_error', "Expected '(' for parameter list");
    }
    state.pos += 1;
    if (!enterDepth() || !accountNode()) return false;
    while (true) {
      if (!skipWsAndComments()) return false;
      if (state.pos >= len) return fail('unbalanced_parens', 'Unclosed parameter list');
      if (source[state.pos] === ')') {
        state.pos += 1;
        break;
      }
      if (isBareSymbolStopChar(source[state.pos])) {
        return fail('syntax_error', 'Non-symbol parameter in signature');
      }
      const param = readSymbolLower();
      if (param === null) return false;
      if (isNumericLiteral(param)) {
        return fail('syntax_error', `Numeric literal '${param}' cannot be a parameter name`);
      }
      if (isReservedBindingName(param)) {
        return fail('capability_denied', `Forbidden parameter name '${param}'`);
      }
      if (!accountNode()) return false;
      if (pushLocals) state.localStack.push(param);
    }
    state.depth -= 1;
    return true;
  };

  const parseLetBindings = (sequential) => {
    if (!skipWsAndComments()) return false;
    if (state.pos < len && (source[state.pos] === '[' || source[state.pos] === ']')) {
      return fail('parser_differential', `Square bracket delimiter '${source[state.pos]}' is unsupported and forbidden`);
    }
    if (state.pos >= len || source[state.pos] !== '(') {
      return fail('syntax_error', "Expected '(' for let binding list");
    }
    state.pos += 1;
    if (!enterDepth() || !accountNode()) return false;
    const deferred = [];

    while (true) {
      if (!skipWsAndComments()) return false;
      if (state.pos >= len) return fail('unbalanced_parens', 'Unclosed let binding list');
      if (source[state.pos] === ')') {
        state.pos += 1;
        break;
      }
      const openCh = source[state.pos];
      if (openCh === '[' || openCh === ']') {
        return fail('parser_differential', `Square bracket delimiter '${openCh}' is unsupported and forbidden`);
      }
      if (openCh !== '(') {
        return fail('syntax_error', 'Expected binding pair (var expr) in let/let*');
      }
      const closeCh = ')';
      state.pos += 1;
      if (!enterDepth() || !accountNode()) return false;

      if (!skipWsAndComments()) return false;
      if (state.pos >= len) return fail('unbalanced_parens', 'Unclosed let binding pair');
      if (isBareSymbolStopChar(source[state.pos])) {
        return fail('syntax_error', 'Expected variable symbol in let binding');
      }
      const vname = readSymbolLower();
      if (vname === null) return false;
      if (isNumericLiteral(vname)) {
        return fail('syntax_error', `Numeric literal '${vname}' cannot be a let binding name`);
      }
      if (isReservedBindingName(vname)) {
        return fail('capability_denied', `Forbidden binding name '${vname}'`);
      }
      if (!accountNode()) return false;

      if (!skipWsAndComments()) return false;
      if (state.pos >= len || source[state.pos] === closeCh) {
        return fail('syntax_error', `Missing initializer expression for let binding '${vname}'`);
      }
      if (!parseDatum(false)) return false;

      if (!skipWsAndComments()) return false;
      if (state.pos >= len || source[state.pos] !== closeCh) {
        return fail('unbalanced_parens', `Expected closing '${closeCh}' for let binding '${vname}'`);
      }
      state.pos += 1;
      state.depth -= 1;

      if (sequential) {
        state.localStack.push(vname);
      } else {
        deferred.push(vname);
      }
    }

    for (let i = 0; i < deferred.length; i += 1) {
      state.localStack.push(deferred[i]);
    }
    state.depth -= 1;
    return true;
  };

  const parseList = (closeCh) => {
    if (!enterDepth() || !accountNode()) return false;
    if (!skipWsAndComments()) return false;
    if (state.pos >= len) {
      return fail('unbalanced_parens', 'Unclosed S-expression list');
    }
    if (source[state.pos] === closeCh) {
      return fail('syntax_error', 'Empty call expression () is forbidden');
    }

    const headChar = source[state.pos];
    if (headChar === '[' || headChar === ']') {
      return fail('parser_differential', `Square bracket delimiter '${headChar}' is unsupported and forbidden`);
    }
    if (headChar === '(') {
      return fail('unbounded_recursion', 'Anonymous/dynamic call head ((...) ...) is forbidden');
    }
    if (headChar === ':') {
      return fail('parser_differential', "Colon token ':' in operator position is forbidden");
    }
    if (headChar === '\'' || headChar === '`' || headChar === ',') {
      return fail('parser_differential', `Quote/unquote token '${headChar}' is forbidden`);
    }
    if (headChar === '"') {
      return fail('syntax_error', 'String literal is forbidden in call operator position');
    }
    if (headChar === ')') {
      return fail('unbalanced_parens', `Unexpected closing '${headChar}'`);
    }

    const headSym = readSymbolLower();
    if (headSym === null) return false;
    if (!accountNode()) return false;

    if (isNumericLiteral(headSym)) {
      return fail('syntax_error', `Numeric literal '${headSym}' is forbidden in operator position`);
    }
    if (isDeniedSymbol(headSym)) {
      return fail('capability_denied', `Forbidden host capability symbol '${headSym}'`);
    }

    const savedFn = state.currentFn;
    const savedLocalsLen = state.localStack.length;

    // Special form: (define (fn p...) body...) or (define name expr)
    if (headSym === 'define') {
      if (!skipWsAndComments()) return false;
      if (state.pos >= len || source[state.pos] === closeCh) {
        return fail('syntax_error', 'Incomplete (define ...) form');
      }
      let fnName = null;
      if (source[state.pos] === '(') {
        state.pos += 1;
        if (!enterDepth() || !accountNode()) return false;
        if (!skipWsAndComments()) return false;
        if (state.pos >= len || isBareSymbolStopChar(source[state.pos])) {
          return fail('syntax_error', 'Expected function symbol in (define (fn ...) ...)');
        }
        fnName = readSymbolLower();
        if (fnName === null) return false;
        if (isNumericLiteral(fnName)) {
          return fail('syntax_error', `Invalid numeric function name '${fnName}' in define`);
        }
        if (isReservedBindingName(fnName)) {
          return fail('capability_denied', `Forbidden function name '${fnName}' in define`);
        }
        if (!accountNode()) return false;
        state.definedFns.set(fnName, { callable: true });

        while (true) {
          if (!skipWsAndComments()) return false;
          if (state.pos >= len) return fail('unbalanced_parens', `Unclosed parameter list for '${fnName}'`);
          if (source[state.pos] === ')') {
            state.pos += 1;
            break;
          }
          if (isBareSymbolStopChar(source[state.pos])) {
            return fail('syntax_error', `Non-symbol parameter in (define (${fnName} ...))`);
          }
          const arg = readSymbolLower();
          if (arg === null) return false;
          if (isNumericLiteral(arg)) {
            return fail('syntax_error', `Numeric literal '${arg}' cannot be a parameter name`);
          }
          if (isReservedBindingName(arg)) {
            return fail('capability_denied', `Forbidden parameter name '${arg}'`);
          }
          if (!accountNode()) return false;
          state.localStack.push(arg);
        }
        state.depth -= 1;
      } else {
        if (isBareSymbolStopChar(source[state.pos])) {
          return fail('syntax_error', 'Expected identifier symbol in (define name expr)');
        }
        fnName = readSymbolLower();
        if (fnName === null) return false;
        if (isNumericLiteral(fnName)) {
          return fail('syntax_error', `Invalid numeric identifier '${fnName}' in define`);
        }
        if (isReservedBindingName(fnName)) {
          return fail('capability_denied', `Forbidden identifier '${fnName}' in define`);
        }
        if (!accountNode()) return false;
        state.definedFns.set(fnName, { callable: true });
      }

      state.currentFn = fnName;
      let bodyCount = 0;
      while (true) {
        if (!skipWsAndComments()) return false;
        if (state.pos >= len) return fail('unbalanced_parens', `Unclosed (define ${fnName} ...) form`);
        if (source[state.pos] === closeCh) {
          state.pos += 1;
          break;
        }
        if (!parseDatum(false)) return false;
        bodyCount += 1;
      }
      state.localStack.length = savedLocalsLen;
      state.currentFn = savedFn;
      state.depth -= 1;
      if (bodyCount === 0) return fail('syntax_error', `Missing body in (define ${fnName} ...)`);
      return true;
    }

    // Special form: (lambda (params...) body...)
    if (headSym === 'lambda') {
      if (!parseParamList(true)) return false;
      let bodyCount = 0;
      while (true) {
        if (!skipWsAndComments()) return false;
        if (state.pos >= len) return fail('unbalanced_parens', 'Unclosed (lambda ...) form');
        if (source[state.pos] === closeCh) {
          state.pos += 1;
          break;
        }
        if (!parseDatum(false)) return false;
        bodyCount += 1;
      }
      state.localStack.length = savedLocalsLen;
      state.depth -= 1;
      if (bodyCount === 0) return fail('syntax_error', 'Missing body in (lambda ...)');
      return true;
    }

    // Special form: (let ((v e) ...) body...) and (let* ((v e) ...) body...)
    if (headSym === 'let' || headSym === 'let*') {
      const isSeq = headSym === 'let*';
      if (!skipWsAndComments()) return false;
      if (state.pos < len && (source[state.pos] === '[' || source[state.pos] === ']')) {
        return fail('parser_differential', `Square bracket delimiter '${source[state.pos]}' is unsupported and forbidden`);
      }
      if (state.pos < len && source[state.pos] !== '(') {
        return fail('unbounded_recursion', 'Named-let recursive loops are forbidden in untrusted .esk laws');
      }
      if (!parseLetBindings(isSeq)) return false;
      let bodyCount = 0;
      while (true) {
        if (!skipWsAndComments()) return false;
        if (state.pos >= len) return fail('unbalanced_parens', `Unclosed (${headSym} ...) form`);
        if (source[state.pos] === closeCh) {
          state.pos += 1;
          break;
        }
        if (!parseDatum(false)) return false;
        bodyCount += 1;
      }
      state.localStack.length = savedLocalsLen;
      state.depth -= 1;
      if (bodyCount === 0) return fail('syntax_error', `Missing body in (${headSym} ...)`);
      return true;
    }

    // Special form: (cond (test expr...) ... (else expr...))
    if (headSym === 'cond') {
      let clauseCount = 0;
      while (true) {
        if (!skipWsAndComments()) return false;
        if (state.pos >= len) return fail('unbalanced_parens', 'Unclosed (cond ...) form');
        if (source[state.pos] === closeCh) {
          state.pos += 1;
          break;
        }
        const cOpen = source[state.pos];
        if (cOpen === '[' || cOpen === ']') {
          return fail('parser_differential', `Square bracket delimiter '${cOpen}' is unsupported and forbidden`);
        }
        if (cOpen !== '(') {
          return fail('syntax_error', 'Expected clause list in cond');
        }
        const cClose = ')';
        state.pos += 1;
        if (!enterDepth() || !accountNode()) return false;
        let elems = 0;
        while (true) {
          if (!skipWsAndComments()) return false;
          if (state.pos >= len) return fail('unbalanced_parens', 'Unclosed cond clause');
          if (source[state.pos] === cClose) {
            state.pos += 1;
            break;
          }
          if (!parseDatum(false)) return false;
          elems += 1;
        }
        state.depth -= 1;
        if (elems === 0) return fail('syntax_error', 'Empty cond clause');
        clauseCount += 1;
      }
      state.depth -= 1;
      if (clauseCount === 0) return fail('syntax_error', 'Empty cond form');
      return true;
    }

    // Pure stdout self-check forms used by canonical repo `.esk` files:
    // strictly 1-arg (display expr) and 0-arg (newline) — port-argument forms rejected!
    if (headSym === 'display' || headSym === 'newline') {
      let argCount = 0;
      while (true) {
        if (!skipWsAndComments()) return false;
        if (state.pos >= len) return fail('unbalanced_parens', `Unclosed (${headSym} ...) form`);
        if (source[state.pos] === closeCh) {
          state.pos += 1;
          break;
        }
        if (!parseDatum(false)) return false;
        argCount += 1;
      }
      state.depth -= 1;
      if (headSym === 'display' && argCount !== 1) {
        return fail('capability_denied', `(display ...) must have exactly 1 argument (got ${argCount}; port writes forbidden)`);
      }
      if (headSym === 'newline' && argCount !== 0) {
        return fail('capability_denied', `(newline) must have 0 arguments (got ${argCount}; port writes forbidden)`);
      }
      return true;
    }

    // Remaining allowed special forms: if, and, or, begin
    const isSimpleSpecial = (
      headSym === 'if' || headSym === 'and' || headSym === 'or' || headSym === 'begin'
    );
    if (!isSimpleSpecial) {
      if (isLocalVar(headSym)) {
        return fail('unbounded_recursion', `Indirect call through local variable '${headSym}' is forbidden`);
      }
      if (ALLOWED_PURE_CONSTANTS.has(headSym)) {
        return fail('syntax_error', `Constant '${headSym}' cannot be called as an operator`);
      }
      if (!ALLOWED_PURE_OPERATORS.has(headSym)) {
        state.unresolvedRefs.push({ name: headSym, isCallHead: true });
        recordEdge(headSym);
      }
    }

    while (true) {
      if (!skipWsAndComments()) return false;
      if (state.pos >= len) return fail('unbalanced_parens', 'Unclosed S-expression list');
      if (source[state.pos] === closeCh) {
        state.pos += 1;
        break;
      }
      if (!parseDatum(false)) return false;
    }

    state.depth -= 1;
    return true;
  };

  const parseDatum = (isCallHead) => {
    if (!skipWsAndComments()) return false;
    if (state.pos >= len) return true;

    const ch = source[state.pos];
    if (ch === '\'' || ch === '`' || ch === ',') {
      return fail('parser_differential', `Quote/quasiquote/unquote prefix '${ch}' is forbidden in untrusted .esk laws`);
    }
    if (ch === '#' && state.pos + 1 < len && source[state.pos + 1] === ';') {
      return fail('parser_differential', 'Datum comment #; is forbidden in untrusted .esk laws');
    }
    if (ch === '#' && state.pos + 1 < len && source[state.pos + 1] === '(') {
      return fail('parser_differential', 'Vector reader literal #( is forbidden in untrusted .esk laws');
    }
    if (ch === ':') {
      return fail('parser_differential', "Colon token ':' is forbidden in untrusted .esk laws");
    }
    if (ch === '~' && state.pos + 1 < len && source[state.pos + 1] === '{') {
      return fail('parser_differential', 'Interpolation token ~{ is forbidden in untrusted .esk laws');
    }
    if (ch === '(') {
      state.pos += 1;
      return parseList(')');
    }
    if (ch === '[' || ch === ']') {
      return fail('parser_differential', `Square bracket delimiter '${ch}' is unsupported and forbidden in untrusted .esk laws`);
    }
    if (ch === ')') {
      return fail('unbalanced_parens', `Unexpected closing delimiter '${ch}' at offset ${state.pos}`);
    }
    if (ch === '"') {
      state.pos += 1;
      while (state.pos < len && source[state.pos] !== '"') {
        const sc = source[state.pos];
        if (sc === '~' && state.pos + 1 < len && source[state.pos + 1] === '{') {
          return fail('parser_differential', 'String interpolation ~{...} is forbidden in untrusted .esk laws');
        }
        if (sc === '\\') {
          return fail('parser_differential', 'Backslash escape \\ inside string literal is forbidden');
        }
        state.pos += 1;
      }
      if (state.pos >= len || source[state.pos] !== '"') {
        return fail('syntax_error', 'Unclosed string literal');
      }
      state.pos += 1;
      return accountNode();
    }

    const sym = readSymbolLower();
    if (sym === null) return false;
    if (!accountNode()) return false;

    if (isNumericLiteral(sym)) return true;
    if (isDeniedSymbol(sym)) {
      return fail('capability_denied', `Forbidden host capability symbol '${sym}'`);
    }
    if (isCallHead) return true;

    if (!isLocalVar(sym) && !isAllowedPureValue(sym)) {
      state.unresolvedRefs.push({ name: sym, isCallHead: false });
      recordEdge(sym);
    }
    return true;
  };

  while (state.pos < len) {
    if (!skipWsAndComments()) break;
    if (state.pos >= len) break;
    if (!parseDatum(false)) break;
  }

  if (state.error) {
    return {
      ok: false,
      error: state.error,
      reason: state.reason,
      lawHashSha256
    };
  }

  if (state.astNodes === 0) {
    return {
      ok: false,
      error: 'No executable S-expressions found in .esk source',
      reason: 'empty_ast',
      lawHashSha256
    };
  }

  // Strict closed allowlist check: every referenced non-primitive symbol MUST be locally defined.
  for (let i = 0; i < state.unresolvedRefs.length; i += 1) {
    const ref = state.unresolvedRefs[i];
    const def = state.definedFns.get(ref.name);
    if (!def || (ref.isCallHead && !def.callable)) {
      return {
        ok: false,
        error: `Identifier '${ref.name}' is not in the closed pure-math allowlist or local definitions`,
        reason: 'identifier_not_allowlisted',
        lawHashSha256
      };
    }
  }

  // 3-color DFS cycle detection over local definitions (blocks direct & mutual recursion).
  const color = new Map();
  const hasCycle = (fn) => {
    color.set(fn, 1);
    const edges = state.callEdges.get(fn);
    if (edges) {
      for (const callee of edges) {
        if (!state.definedFns.has(callee)) continue;
        const c = color.get(callee) || 0;
        if (c === 1) return callee;
        if (c === 0) {
          const cyc = hasCycle(callee);
          if (cyc) return cyc;
        }
      }
    }
    color.set(fn, 2);
    return null;
  };

  for (const fnName of state.definedFns.keys()) {
    if ((color.get(fnName) || 0) === 0) {
      const offender = hasCycle(fnName);
      if (offender) {
        return {
          ok: false,
          error: `Unbounded direct or mutual recursion detected involving '${offender}'`,
          reason: 'unbounded_recursion',
          lawHashSha256
        };
      }
    }
  }

  return {
    ok: true,
    error: null,
    reason: null,
    lawHashSha256,
    bytes,
    maxDepthObserved: state.maxDepthObserved,
    astNodeCount: state.astNodes,
    definedFunctions: Array.from(state.definedFns.keys())
  };
}

/* ============================================================================
 * WGSL Module Splitter & Single-Thread Workgroup Guard
 * ============================================================================ */

const FORBIDDEN_WG1_RE = /@workgroup_size\s*\(\s*1\s*(?:u|i)?\s*(?:,\s*1\s*(?:u|i)?\s*(?:,\s*1\s*(?:u|i)?\s*)?)?\)/;

function discoverComputeEntryPoints(wgslCode) {
  const entryPoints = [];
  const re = /@compute\b[\s\S]*?fn\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(/g;
  let m;
  while ((m = re.exec(wgslCode)) !== null) {
    entryPoints.push(m[1]);
  }
  return entryPoints;
}

/**
 * Split multi-module Eshkol-emitted WGSL (`// === MODULE: name ===`) into
 * standalone per-pass WGSL shader modules sharing the emitted prelude.
 */
export function splitWgslModules(wgslText) {
  if (typeof wgslText !== 'string' || wgslText.length === 0) {
    throw new TypeError('[eshkol-browser-vm-bridge] Expected non-empty WGSL text');
  }
  const marker = '// === MODULE: ';
  const firstIdx = wgslText.indexOf(marker);
  const modules = Object.create(null);
  const entryPointToModule = Object.create(null);

  if (firstIdx < 0) {
    const eps = discoverComputeEntryPoints(wgslText);
    modules.default = { name: 'default', code: wgslText, entryPoints: eps };
    for (const ep of eps) entryPointToModule[ep] = 'default';
    return { prelude: '', modules, entryPointToModule };
  }

  const prelude = wgslText.slice(0, firstIdx);
  const parts = wgslText.slice(firstIdx).split(marker).filter(Boolean);
  for (const part of parts) {
    const nl = part.indexOf('\n');
    if (nl < 0) continue;
    const name = part.slice(0, nl).replace(/\s*===\s*$/, '').trim();
    const body = part.slice(nl + 1);
    const code = `${prelude}\n${body}`;
    const eps = discoverComputeEntryPoints(body);
    modules[name] = { name, code, entryPoints: eps };
    for (const ep of eps) entryPointToModule[ep] = name;
  }
  return { prelude, modules, entryPointToModule };
}

function makeSandboxError(validation) {
  const err = new Error(`[eshkol-sandbox] Fail-closed .esk rejection (${validation.reason}): ${validation.error}`);
  err.reason = validation.reason;
  err.validation = validation;
  return err;
}

/* ============================================================================
 * Eshkol v1.4.0 Browser VM Session Helper
 * ============================================================================ */

/**
 * Initialize an Eshkol v1.4.0 WASM VM session with UTF-8 stdout/stderr byte
 * capture, optional `EshkolWebGPU.openVm` / `attachVm` integration, and
 * `repl_init` ready for `evaluatePureMathInVm`.
 */
export async function createEshkolVmSession({
  vmFactory = null,
  webgpu = null,
  webgpuBackend = null,
  locateFile = null,
  wasmUrl = null,
  loader = null,
  eshkolFiles = {}
} = {}) {
  let outBuf = '';
  let errBuf = '';
  const makeDecoder = () => (
    typeof TextDecoder === 'function' ? new TextDecoder('utf-8', { fatal: false }) : null
  );
  let stdoutDec = makeDecoder();
  let stderrDec = makeDecoder();

  const vmArg = {
    eshkolFiles,
    stdout: (byte) => {
      if (byte == null) return;
      outBuf += stdoutDec
        ? stdoutDec.decode(Uint8Array.of(byte & 0xff), { stream: true })
        : String.fromCharCode(byte & 0xff);
    },
    stderr: (byte) => {
      if (byte == null) return;
      errBuf += stderrDec
        ? stderrDec.decode(Uint8Array.of(byte & 0xff), { stream: true })
        : String.fromCharCode(byte & 0xff);
    },
    print: (text) => { outBuf += `${text}\n`; },
    printErr: (text) => { errBuf += `${text}\n`; }
  };
  if (typeof locateFile === 'function') {
    vmArg.locateFile = locateFile;
  }

  let vm;
  const gpuHelper = webgpu || globalThis.EshkolWebGPU || null;
  if (gpuHelper && typeof gpuHelper.openVm === 'function' && (loader || wasmUrl)) {
    vm = await gpuHelper.openVm(vmArg, webgpuBackend || null, {
      loader: loader || undefined,
      wasmUrl: wasmUrl || undefined,
      factory: vmFactory || undefined
    });
  } else {
    const factory = vmFactory || globalThis.EshkolVM;
    if (typeof factory !== 'function') {
      throw new TypeError('[eshkol-browser-vm-bridge] Expected EshkolVM factory function');
    }
    if (gpuHelper && typeof gpuHelper.attachVm === 'function' && webgpuBackend) {
      gpuHelper.attachVm(vmArg, webgpuBackend, wasmUrl ? { wasmUrl } : undefined);
    }
    vm = await factory(vmArg);
  }

  if (typeof vm._repl_init === 'function') {
    vm._repl_init();
  } else if (typeof vm.ccall === 'function') {
    vm.ccall('repl_init', null, [], []);
  }

  vm.__ulgCapture = {
    reset() {
      outBuf = '';
      errBuf = '';
      stdoutDec = makeDecoder();
      stderrDec = makeDecoder();
    },
    read() {
      if (stdoutDec) {
        outBuf += stdoutDec.decode();
        stdoutDec = makeDecoder();
      }
      if (stderrDec) {
        errBuf += stderrDec.decode();
        stderrDec = makeDecoder();
      }
      return { stdout: outBuf, stderr: errBuf };
    }
  };
  vm.__ulgWebGpuStatus = vmArg.eshkolWebGPUStatus || null;
  return vm;
}

/* ============================================================================
 * Main Compiler & VM Bridge Factory
 * ============================================================================ */

export function createEshkolBrowserCompiler({
  emitterFactory = null,
  emitterMod = null,
  vmFactory = null,
  vm = null,
  webgpu = null,
  webgpuDevice = null,
  abiFingerprint = DEFAULT_ABI_FINGERPRINT
} = {}) {
  let cachedEmitterPromise = emitterMod ? Promise.resolve(emitterMod) : null;
  let cachedVmPromise = vm ? Promise.resolve(vm) : null;

  async function resolveEmitter() {
    if (!cachedEmitterPromise) {
      if (typeof emitterFactory !== 'function') {
        throw new TypeError('[eshkol-browser-vm-bridge] emitterFactory function (or emitterMod) is required');
      }
      const pending = Promise.resolve().then(() => emitterFactory());
      cachedEmitterPromise = pending;
      pending.catch(() => {
        if (cachedEmitterPromise === pending) cachedEmitterPromise = null;
      });
    }
    const mod = await cachedEmitterPromise;
    if (!mod || typeof mod._malloc !== 'function' || typeof mod._free !== 'function') {
      if (!emitterMod) cachedEmitterPromise = null;
      throw new TypeError('[eshkol-browser-vm-bridge] Initialized ulg_mpm_emitter WASM module missing _malloc/_free');
    }
    return mod;
  }

  async function resolveVm(explicitVm) {
    if (explicitVm) return explicitVm;
    if (!cachedVmPromise) {
      if (typeof vmFactory !== 'function') {
        throw new TypeError('[eshkol-browser-vm-bridge] vm instance or vmFactory is required');
      }
      const pending = createEshkolVmSession({ vmFactory, webgpu });
      cachedVmPromise = pending;
      pending.catch(() => {
        if (cachedVmPromise === pending) cachedVmPromise = null;
      });
    }
    return cachedVmPromise;
  }

  /**
   * Validate `.esk` source fail-closed, invoke `ulg_mpm_emitter.wasm` with
   * guaranteed heap cleanup in `finally`, reject any single-thread wg(1),
   * and return a cryptographic compilation receipt.
   */
  async function compileLawToWgsl(eskSource, {
    precision = 'f32',
    sse1 = true,
    maxBytes = DEFAULT_MAX_BYTES,
    maxDepth = DEFAULT_MAX_DEPTH,
    maxAstNodes = DEFAULT_MAX_AST_NODES
  } = {}) {
    // 1. Fail-closed pure-math sandbox validation BEFORE touching WASM.
    const validation = validateEshkolLawSource(eskSource, { maxBytes, maxDepth, maxAstNodes });
    if (!validation.ok) {
      throw makeSandboxError(validation);
    }

    if (precision !== 'f32' && precision !== 'sf64') {
      throw new RangeError(`[eshkol-browser-vm-bridge] Unsupported precision '${String(precision)}' (expected 'f32' | 'sf64')`);
    }
    if (typeof sse1 !== 'boolean') {
      throw new TypeError('[eshkol-browser-vm-bridge] Option sse1 must be a boolean');
    }

    const useSf64 = precision === 'sf64' ? 1 : 0;
    const exportName = sse1
      ? '_eshkol_mpm_compile_esk_to_sse1_wgsl_alloc'
      : '_eshkol_mpm_compile_esk_to_wgsl_alloc';
    const target = sse1
      ? (precision === 'sf64' ? 'mpm_sse1_sf64' : 'mpm_sse1_f32')
      : (precision === 'sf64' ? 'mpm_sf64' : 'mpm_f32');

    // 2. Invoke WASM emitter with strict heap allocation cleanup in `finally`.
    const mod = await resolveEmitter();
    const emitFn = mod[exportName];
    if (typeof emitFn !== 'function') {
      throw new Error(`[eshkol-browser-vm-bridge] WASM module missing export '${exportName}'`);
    }

    const srcByteLen = typeof mod.lengthBytesUTF8 === 'function'
      ? mod.lengthBytesUTF8(eskSource)
      : encodeUtf8Bytes(eskSource).byteLength;
    if (!Number.isInteger(srcByteLen) || srcByteLen < 0 || srcByteLen >= MAX_SIGNED_INT32_BYTES) {
      throw new RangeError(`[eshkol-browser-vm-bridge] .esk UTF-8 byte length (${srcByteLen}) exceeds safe 32-bit limit`);
    }

    let inPtr = 0;
    let outPtr = 0;
    let wgsl = '';
    try {
      inPtr = mod._malloc(srcByteLen + 1);
      if (!inPtr) {
        throw new Error('[eshkol-browser-vm-bridge] WASM _malloc failed for .esk source');
      }
      if (typeof mod.stringToUTF8 === 'function') {
        mod.stringToUTF8(eskSource, inPtr, srcByteLen + 1);
      } else {
        const srcBytes = encodeUtf8Bytes(eskSource);
        mod.HEAPU8.set(srcBytes, inPtr);
        mod.HEAPU8[inPtr + srcBytes.length] = 0;
      }

      outPtr = emitFn(inPtr, useSf64);
      if (!outPtr) {
        const err = new Error(`[eshkol-browser-vm-bridge] Fail-closed WASM emission rejected (${target})`);
        err.reason = 'wasm_emission_failed';
        throw err;
      }
      wgsl = mod.UTF8ToString(outPtr);
    } finally {
      if (outPtr) mod._free(outPtr);
      if (inPtr) mod._free(inPtr);
    }

    if (typeof wgsl !== 'string' || wgsl.length === 0) {
      const err = new Error(`[eshkol-browser-vm-bridge] Empty WGSL emitted (${target})`);
      err.reason = 'empty_wgsl';
      throw err;
    }

    // 3. Enforce ZERO single-thread wg(1) invariant fail-closed.
    if (FORBIDDEN_WG1_RE.test(wgsl)) {
      const err = new Error(`[eshkol-browser-vm-bridge] Emitted WGSL violated zero wg(1) invariant (${target})`);
      err.reason = 'forbidden_workgroup_size_1';
      throw err;
    }

    const [lawHashSha256, wgslHashSha256] = await Promise.all([
      sha256Hex(eskSource),
      sha256Hex(wgsl)
    ]);
    const wgslBytes = encodeUtf8Bytes(wgsl).byteLength;

    return {
      schema: ESHKOL_BROWSER_VM_BRIDGE_SCHEMA,
      abiFingerprint,
      target,
      lawHashSha256,
      wgslHashSha256,
      precision,
      sse1,
      wgslBytes,
      wgsl
    };
  }

  /**
   * Compile `.esk` -> WGSL, isolate the target compute shader module, verify
   * `GPUShaderModule.getCompilationInfo()` has ZERO `'error'` diagnostics,
   * create a `GPUComputePipeline`, and return `{ pipeline, shaderModule, receipt }`.
   */
  async function compileAndCreatePipeline(device, eskSource, {
    precision = 'f32',
    sse1 = true,
    entryPoint = 'p2g_scatter',
    maxBytes = DEFAULT_MAX_BYTES,
    maxDepth = DEFAULT_MAX_DEPTH,
    maxAstNodes = DEFAULT_MAX_AST_NODES,
    label = null
  } = {}) {
    const gpuDevice = device || webgpuDevice;
    if (!gpuDevice || typeof gpuDevice.createShaderModule !== 'function') {
      throw new TypeError('[eshkol-browser-vm-bridge] Valid WebGPU GPUDevice is required');
    }

    const compiled = await compileLawToWgsl(eskSource, { precision, sse1, maxBytes, maxDepth, maxAstNodes });
    const split = splitWgslModules(compiled.wgsl);

    let resolvedEntryPoint = entryPoint;
    if (
      (resolvedEntryPoint === 'p2g_scatter' || resolvedEntryPoint === 'p2g') &&
      !split.entryPointToModule[resolvedEntryPoint]
    ) {
      resolvedEntryPoint = sse1 ? 'mpm_sse1_cell_reduce_p2g' : 'mpm_cell_reduce_p2g';
    }

    let moduleName = split.entryPointToModule[resolvedEntryPoint];
    if (!moduleName && split.modules[resolvedEntryPoint]) {
      moduleName = resolvedEntryPoint;
      const eps = split.modules[moduleName].entryPoints;
      if (!Array.isArray(eps) || eps.length === 0) {
        const err = new Error(
          `[eshkol-browser-vm-bridge] Matched WGSL module '${moduleName}' has no @compute entryPoints`
        );
        err.reason = 'empty_entry_points';
        throw err;
      }
      resolvedEntryPoint = eps[0];
    }
    if (!moduleName || !split.modules[moduleName]) {
      const available = Object.keys(split.entryPointToModule);
      throw new Error(
        `[eshkol-browser-vm-bridge] Entry point '${entryPoint}' not found in ${compiled.target} WGSL ` +
        `(available: ${available.join(', ')})`
      );
    }
    const matchedEntryPoints = split.modules[moduleName].entryPoints;
    if (!Array.isArray(matchedEntryPoints) || matchedEntryPoints.length === 0) {
      const err = new Error(
        `[eshkol-browser-vm-bridge] Matched WGSL module '${moduleName}' has no @compute entryPoints`
      );
      err.reason = 'empty_entry_points';
      throw err;
    }

    const moduleWgsl = split.modules[moduleName].code;
    if (FORBIDDEN_WG1_RE.test(moduleWgsl)) {
      throw new Error(`[eshkol-browser-vm-bridge] Module '${moduleName}' violated zero wg(1) invariant`);
    }

    const shaderLabel = label || `ulg2-eshkol-${compiled.target}-${moduleName}-${compiled.lawHashSha256.slice(0, 8)}`;
    const hasErrorScope = (
      typeof gpuDevice.pushErrorScope === 'function' &&
      typeof gpuDevice.popErrorScope === 'function'
    );
    let scopePushed = false;
    let shaderModule;
    if (hasErrorScope) {
      gpuDevice.pushErrorScope('validation');
      scopePushed = true;
    }
    try {
      shaderModule = gpuDevice.createShaderModule({
        label: shaderLabel,
        code: moduleWgsl
      });
    } catch (createErr) {
      if (scopePushed) {
        scopePushed = false;
        try { await gpuDevice.popErrorScope(); } catch { /* ignore secondary error */ }
      }
      throw createErr;
    }

    let compilationWarningCount = 0;
    if (typeof shaderModule?.getCompilationInfo === 'function') {
      let info;
      try {
        info = await shaderModule.getCompilationInfo();
      } catch (infoErr) {
        if (scopePushed) {
          scopePushed = false;
          try { await gpuDevice.popErrorScope(); } catch { /* ignore secondary error */ }
        }
        const err = new Error(
          `[eshkol-browser-vm-bridge] Fail-closed WGSL getCompilationInfo() failed: ${infoErr?.message || infoErr}`
        );
        err.reason = 'wgsl_compilation_error';
        err.cause = infoErr;
        throw err;
      }
      const messages = Array.isArray(info?.messages) ? info.messages : [];
      const errors = [];
      for (const msg of messages) {
        if (msg?.type === 'error') {
          errors.push(`L${msg.lineNum ?? 0}:C${msg.linePos ?? 0} ${msg.message ?? 'WGSL error'}`);
        } else if (msg?.type === 'warning') {
          compilationWarningCount += 1;
        }
      }
      let validationErr = null;
      if (scopePushed) {
        scopePushed = false;
        try {
          validationErr = await gpuDevice.popErrorScope();
        } catch (popErr) {
          validationErr = popErr;
        }
      }
      if (errors.length > 0) {
        const err = new Error(
          `[eshkol-browser-vm-bridge] Fail-closed WGSL compilation failed (${errors.length} errors): ${errors.join(' | ')}`
        );
        err.reason = 'wgsl_compilation_error';
        err.compilationErrors = errors;
        throw err;
      }
      if (validationErr) {
        const err = new Error(
          `[eshkol-browser-vm-bridge] Fail-closed WGSL validation error: ${validationErr?.message || validationErr}`
        );
        err.reason = 'wgsl_compilation_error';
        err.compilationErrors = [String(validationErr?.message || validationErr)];
        throw err;
      }
    } else if (scopePushed) {
      scopePushed = false;
      let validationErr = null;
      try {
        validationErr = await gpuDevice.popErrorScope();
      } catch (popErr) {
        validationErr = popErr;
      }
      if (validationErr) {
        const err = new Error(
          `[eshkol-browser-vm-bridge] Fail-closed WGSL validation error: ${validationErr?.message || validationErr}`
        );
        err.reason = 'wgsl_compilation_error';
        err.compilationErrors = [String(validationErr?.message || validationErr)];
        throw err;
      }
    }

    const pipeDesc = {
      label: `${shaderLabel}-pipeline`,
      layout: 'auto',
      compute: {
        module: shaderModule,
        entryPoint: resolvedEntryPoint
      }
    };
    const pipeline = typeof gpuDevice.createComputePipelineAsync === 'function'
      ? await gpuDevice.createComputePipelineAsync(pipeDesc)
      : gpuDevice.createComputePipeline(pipeDesc);

    const moduleWgslHashSha256 = await sha256Hex(moduleWgsl);
    const moduleWgslBytes = encodeUtf8Bytes(moduleWgsl).byteLength;

    return {
      pipeline,
      shaderModule,
      entryPoint: resolvedEntryPoint,
      moduleName,
      moduleWgsl,
      receipt: {
        ...compiled,
        requestedEntryPoint: entryPoint,
        entryPoint: resolvedEntryPoint,
        moduleName,
        moduleWgslBytes,
        moduleWgslHashSha256,
        compilationErrorCount: 0,
        compilationWarningCount
      }
    };
  }

  /**
   * Validate a pure-math Eshkol expression fail-closed, evaluate it inside the
   * Eshkol v1.4.0 browser VM (serializing per VM instance), and return the
   * parsed numeric/string result together with its SHA-256 receipt.
   */
  async function evaluatePureMathInVm(vmInstance, expr, {
    maxBytes = DEFAULT_MAX_BYTES,
    maxDepth = DEFAULT_MAX_DEPTH,
    maxAstNodes = DEFAULT_MAX_AST_NODES,
    reset = false
  } = {}) {
    // 1. Fail-closed sandbox validation BEFORE touching the VM.
    const validation = validateEshkolLawSource(expr, { maxBytes, maxDepth, maxAstNodes });
    if (!validation.ok) {
      throw makeSandboxError(validation);
    }

    const targetVm = await resolveVm(vmInstance);
    const gpuHelper = webgpu || globalThis.EshkolWebGPU || null;

    const runSerialized = async () => {
      if (targetVm.__ulgCapture) targetVm.__ulgCapture.reset();

      let retStr = '';
      if (typeof targetVm.evalPureMath === 'function') {
        const r = await targetVm.evalPureMath(expr);
        retStr = r == null ? '' : String(r);
      } else if (gpuHelper && typeof gpuHelper.vmInvoke === 'function' && typeof targetVm._repl_eval === 'function') {
        if (reset && typeof targetVm._repl_reset === 'function') {
          await gpuHelper.vmInvoke(targetVm, 'repl_reset');
        }
        const r = await gpuHelper.vmInvoke(targetVm, 'repl_eval', expr);
        retStr = r == null ? '' : String(r);
      } else if (typeof targetVm._repl_eval === 'function') {
        if (reset && typeof targetVm._repl_reset === 'function') {
          await targetVm._repl_reset();
        }
        let exprPtr = 0;
        try {
          if (typeof targetVm.stringToNewUTF8 === 'function') {
            exprPtr = targetVm.stringToNewUTF8(expr);
            if (!exprPtr) {
              throw new Error('[eshkol-browser-vm-bridge] VM stringToNewUTF8 allocation failed');
            }
          } else {
            const bytes = encodeUtf8Bytes(expr);
            if (bytes.length >= MAX_SIGNED_INT32_BYTES) {
              throw new RangeError('[eshkol-browser-vm-bridge] Expression UTF-8 byte length exceeds safe 32-bit limit');
            }
            exprPtr = targetVm._malloc(bytes.length + 1);
            if (!exprPtr) throw new Error('[eshkol-browser-vm-bridge] VM _malloc failed');
            if (typeof targetVm.stringToUTF8 === 'function') {
              targetVm.stringToUTF8(expr, exprPtr, bytes.length + 1);
            } else {
              targetVm.HEAPU8.set(bytes, exprPtr);
              targetVm.HEAPU8[exprPtr + bytes.length] = 0;
            }
          }
          const outPtr = await targetVm._repl_eval(exprPtr);
          if (outPtr && typeof targetVm.UTF8ToString === 'function') {
            retStr = targetVm.UTF8ToString(outPtr);
          }
        } finally {
          if (exprPtr && typeof targetVm._free === 'function') {
            targetVm._free(exprPtr);
          }
        }
      } else if (typeof targetVm.ccall === 'function') {
        if (reset) targetVm.ccall('repl_reset', null, [], []);
        const r = targetVm.ccall('repl_eval', 'string', ['string'], [expr]);
        retStr = r == null ? '' : String(r);
      } else {
        throw new TypeError('[eshkol-browser-vm-bridge] Unsupported Eshkol VM handle');
      }

      const captured = targetVm.__ulgCapture
        ? targetVm.__ulgCapture.read()
        : { stdout: '', stderr: '' };
      const stderr = String(captured.stderr || '').trim();
      const stdout = String(captured.stdout || '').trim();
      const retTrim = String(retStr || '').trim();
      const rawOutput = stdout.length > 0 ? stdout : retTrim;

      const [exprHashSha256, resultHashSha256] = await Promise.all([
        sha256Hex(expr),
        sha256Hex(rawOutput)
      ]);
      const receipt = {
        schema: ESHKOL_BROWSER_VM_BRIDGE_SCHEMA,
        abiFingerprint,
        exprHashSha256,
        resultHashSha256,
        outputBytes: encodeUtf8Bytes(rawOutput).byteLength
      };

      const hasVmError = (
        stderr.length > 0 ||
        /^ERROR:/i.test(retTrim) ||
        /^Error during evaluation/i.test(rawOutput)
      );
      if (hasVmError) {
        const errorDetail = stderr || (/^ERROR:/i.test(retTrim) ? retTrim : rawOutput);
        return {
          ok: false,
          reason: 'vm_eval_error',
          error: `[eshkol-browser-vm-bridge] Eshkol VM evaluation error: ${errorDetail}`,
          rawOutput,
          value: null,
          numericValue: null,
          stderr,
          receipt
        };
      }

      let numericValue = null;
      const lines = rawOutput.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      const lastLine = lines.length > 0 ? lines[lines.length - 1] : '';
      if (isNumericLiteral(lastLine)) {
        const parsed = Number(lastLine);
        if (Number.isFinite(parsed)) numericValue = parsed;
      }

      return {
        ok: true,
        rawOutput,
        value: numericValue !== null ? numericValue : rawOutput,
        numericValue,
        stderr,
        receipt
      };
    };

    if (gpuHelper && typeof gpuHelper.vmSerial === 'function') {
      return gpuHelper.vmSerial(targetVm, runSerialized);
    }
    const next = (targetVm.__eshkolVmQueue || Promise.resolve()).then(runSerialized, runSerialized);
    targetVm.__eshkolVmQueue = next.catch(() => {});
    return next;
  }

  return {
    schema: ESHKOL_BROWSER_VM_BRIDGE_SCHEMA,
    abiFingerprint,
    validateLaw: validateEshkolLawSource,
    compileLawToWgsl,
    compileAndCreatePipeline,
    evaluatePureMathInVm
  };
}
