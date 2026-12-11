/**
 * @file sodiumWaterGpuEngine.js
 * @brief Zero-Readback, Zero-Fence, Single-Pass WebGPU Runtime Engine for
 *        ULG 2.0 Phase 10 Multi-Material Reacting Sodium-Water Continuum Solver.
 *
 * Drives Track 10A's Eshkol-emitted WGSL compute shaders (`sodium_water_f32.wgsl`,
 * `sodium_water_sf64.wgsl`, or live-compiled WGSL from `ulg_sodium_water_emitter.wasm`)
 * with strict ADR-0006 separation (zero DOM, zero Three.js, zero view imports):
 *   - Unified 12-plane SoA particle arena (`192 B/particle`, `48 MiB` at 262,144)
 *   - Every GPUBuffer strictly < 64 MiB up to 262,144 reacting particles
 *   - Exact 128 B `SwParams` uniform ABI with dirty-tracked upload (1 upload/burst)
 *   - Single `GPUCommandEncoder` + single `GPUComputePassEncoder` covering all
 *     substeps of a step or multi-step burst (0 inner-loop GPU fences, 0 per-frame
 *     buffer or bind-group allocations)
 *   - Direct zero-readback `getParticleSoaBuffer()` handoff to WebGPU 3D renderers
 *   - Optional 64-byte GPU-reduced telemetry readback (`readTelemetry()`) that
 *     never reads back `p_soa`
 *   - Fail-closed live `.esk -> WASM -> WGSL` recompile + atomic pipeline hot-swap
 */

export const SODIUM_WATER_GPU_ENGINE_SCHEMA = 'ulg2.sodium-water-gpu-engine.v1';

export const SW_CONSTANTS = Object.freeze({
  GN: 32,
  N_GRID: 32 * 32 * 32,
  DOMAIN_M: 3.0,
  DT_S: 0.001,
  SUBSTEPS_DEFAULT: 20,
  PARAMS_BYTES: 128,
  TELEMETRY_BYTES: 64,
  SOA_PLANES: 12,
  SOA_FLOATS_PER_PARTICLE: 12 * 4,
  SOA_BYTES_PER_PARTICLE: 12 * 4 * 4,
  MAX_BUFFER_BYTES_LIMIT: 64 * 1024 * 1024,
  MAX_SUPPORTED_CAP: 262144,
  MAX_ESK_SOURCE_BYTES: 65536,
  MAX_ESK_PAREN_DEPTH: 64,
  MAX_ESK_LET_BINDINGS: 64,
  // NIST-JANAF SRD 69 molar masses & atomic weights (kg/mol)
  M_NA: 0.02298977,
  M_H2O: 0.01801528,
  M_NAOH: 0.03999711,
  M_H2: 0.00201588,
  A_NA: 0.02298977,
  A_H: 0.00100794,
  A_O: 0.01599940,
  CP_NA: 1230.0,
  CP_H2O: 4184.0,
  CP_NAOH: 1490.0,
  CP_H2: 14304.0,
  RHO_NA: 968.0,
  RHO_H2O: 1000.0,
  WATER_TOP_Y_M: 1.0,
  FLAG_H2_FLARE: 1,
  FLAG_THERMAL_COND: 2,
  FLAG_ARRHENIUS_RXN: 4,
  FLAGS_ALL: 7,
});

export const SW_REQUIRED_MODULES = Object.freeze([
  'sw_cell_clear',
  'sw_cell_count',
  'sw_scan_blocks',
  'sw_scan_tops',
  'sw_scatter_sort',
  'sw_overflow_sort',
  'sw_cell_reduce_p2g_react',
  'sw_cell_face_react',
  'sw_node_collect',
  'sw_grid_update_thermal',
  'sw_g2p_chem_update',
  'sw_telemetry_reduce',
]);

const GPU_USAGE = Object.freeze({
  MAP_READ: 0x0001,
  COPY_SRC: 0x0004,
  COPY_DST: 0x0008,
  UNIFORM: 0x0040,
  STORAGE: 0x0080,
  INDIRECT: 0x0100,
});

const MAP_MODE_READ = 0x0001;

function clampNum(x, lo, hi) {
  return x < lo ? lo : (x > hi ? hi : x);
}

function hashStringFnv1a64(str) {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < str.length; i += 1) {
    const c = str.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= c ^ (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

function stripWgslComments(src) {
  let out = '';
  let i = 0;
  const n = src.length;
  let depth = 0;
  while (i < n) {
    const ch = src[i];
    const next = i + 1 < n ? src[i + 1] : '';
    if (depth === 0 && ch === '/' && next === '/') {
      i += 2;
      while (i < n && src[i] !== '\n') i += 1;
      continue;
    }
    if (ch === '/' && next === '*') {
      depth += 1;
      i += 2;
      continue;
    }
    if (depth > 0 && ch === '*' && next === '/') {
      depth -= 1;
      i += 2;
      continue;
    }
    if (depth === 0) out += ch;
    i += 1;
  }
  return depth === 0 ? out : null;
}

/**
 * Fail-closed WGSL workgroup hygiene check rejecting scalar 1-lane compute shaders.
 */
export function hasInvalidScalarWorkgroup(wgslText) {
  if (typeof wgslText !== 'string' || !wgslText.trim()) return true;
  const clean = stripWgslComments(wgslText);
  if (clean === null) return true;
  const attrRe = /@\s*workgroup_size\s*\(([^)]*)\)/g;
  let match;
  let found = 0;
  while ((match = attrRe.exec(clean)) !== null) {
    found += 1;
    const parts = match[1]
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    if (parts.length === 0 || parts.length > 3) return true;
    let prod = 1;
    for (const part of parts) {
      let val = NaN;
      if (/^0[xX][0-9a-fA-F]+[uUiI]?$/.test(part)) {
        val = parseInt(part.replace(/[uUiI]$/, ''), 16);
      } else if (/^\d+[uUiI]?$/.test(part)) {
        val = parseInt(part.replace(/[uUiI]$/, ''), 10);
      }
      if (!Number.isSafeInteger(val) || val <= 0) return true;
      prod *= val;
    }
    if (prod <= 1) return true;
  }
  return found === 0;
}

/**
 * Split combined Eshkol-emitted sodium-water WGSL (`// === MODULE: name ===`)
 * into `{ [moduleName]: prelude + body }` for per-pipeline compilation.
 */
export function splitSodiumWaterWgslModules(wgslText) {
  if (typeof wgslText !== 'string' || wgslText.length === 0) {
    throw new TypeError('[ulg2-sw] Emitted WGSL source must be a non-empty string');
  }
  const marker = '// === MODULE: ';
  const firstIdx = wgslText.indexOf(marker);
  if (firstIdx < 0) {
    throw new Error('[ulg2-sw] Emitted WGSL missing module markers');
  }
  const prelude = wgslText.slice(0, firstIdx);
  const rest = wgslText.slice(firstIdx);
  const parts = rest.split(marker).filter(Boolean);
  const modules = Object.create(null);
  for (const part of parts) {
    const nl = part.indexOf('\n');
    if (nl < 0) continue;
    const header = part.slice(0, nl);
    const name = header.replace(/\s*===\s*$/, '').trim();
    const body = part.slice(nl + 1);
    modules[name] = `${prelude}\n${body}`;
  }
  for (const req of SW_REQUIRED_MODULES) {
    if (!modules[req]) {
      throw new Error(`[ulg2-sw] Emitted WGSL missing required module: ${req}`);
    }
  }
  return modules;
}

/**
 * Compute UTF-8 byte length accurately in both browser and Node runtimes.
 */
function utf8ByteLength(str) {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(str).byteLength;
  }
  let bytes = 0;
  for (let i = 0; i < str.length; i += 1) {
    const code = str.charCodeAt(i);
    if (code <= 0x7f) {
      bytes += 1;
    } else if (code <= 0x7ff) {
      bytes += 2;
    } else if (code >= 0xd800 && code <= 0xdbff) {
      bytes += 4;
      i += 1;
    } else {
      bytes += 3;
    }
  }
  return bytes;
}

/**
 * Fail-closed pre-WASM input guard for `.esk` physics law sources.
 * Prevents Emscripten `stringToUTF8OnStack` stack overflow (> 64 KiB),
 * NUL/control-byte injection, unbalanced/deeply nested S-expressions, and
 * excessive `let`/`let*` bindings before crossing the WASM ABI boundary.
 */
export function validateEskSourcePreWasm(eskSource) {
  if (typeof eskSource !== 'string' || eskSource.trim().length === 0) {
    throw new Error('[ulg2-sw] Eshkol .esk source must be non-empty');
  }
  if (eskSource.length > SW_CONSTANTS.MAX_ESK_SOURCE_BYTES) {
    throw new RangeError(
      `[ulg2-sw] Eshkol .esk source exceeds ${SW_CONSTANTS.MAX_ESK_SOURCE_BYTES}-byte safety limit`
    );
  }
  const byteLen = utf8ByteLength(eskSource);
  if (byteLen > SW_CONSTANTS.MAX_ESK_SOURCE_BYTES) {
    throw new RangeError(
      `[ulg2-sw] Eshkol .esk UTF-8 payload (${byteLen} B) exceeds ${SW_CONSTANTS.MAX_ESK_SOURCE_BYTES}-byte safety limit`
    );
  }

  for (let i = 0; i < eskSource.length; i += 1) {
    const code = eskSource.charCodeAt(i);
    if (code === 0) {
      throw new Error('[ulg2-sw] Eshkol .esk source contains forbidden NUL byte');
    }
    if (code < 0x20 && code !== 0x09 && code !== 0x0a && code !== 0x0d) {
      throw new Error(`[ulg2-sw] Eshkol .esk source contains forbidden control character (0x${code.toString(16)})`);
    }
  }

  const stack = [];
  let inString = false;
  let inComment = false;
  let totalLetBindings = 0;
  let maxDepth = 0;

  let i = 0;
  const n = eskSource.length;
  while (i < n) {
    const ch = eskSource[i];
    if (inComment) {
      if (ch === '\n' || ch === '\r') inComment = false;
      i += 1;
      continue;
    }
    if (inString) {
      if (ch === '\\') {
        i += 2;
        continue;
      }
      if (ch === '"') {
        inString = false;
      }
      i += 1;
      continue;
    }
    if (ch === ';') {
      inComment = true;
      i += 1;
      continue;
    }
    if (ch === '"') {
      if (stack.length > 0) {
        stack[stack.length - 1].expectingFormHead = false;
      }
      inString = true;
      i += 1;
      continue;
    }
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
      i += 1;
      continue;
    }
    if (ch === '(') {
      const nextDepth = stack.length + 1;
      if (nextDepth > SW_CONSTANTS.MAX_ESK_PAREN_DEPTH) {
        throw new Error(
          `[ulg2-sw] Eshkol .esk parenthesis nesting depth exceeds limit (${SW_CONSTANTS.MAX_ESK_PAREN_DEPTH})`
        );
      }
      if (nextDepth > maxDepth) maxDepth = nextDepth;
      const parent = stack.length > 0 ? stack[stack.length - 1] : null;
      if (parent) parent.expectingFormHead = false;
      if (parent && parent.kind === 'let-form' && parent.awaitingBindingList) {
        parent.awaitingBindingList = false;
        stack.push({ kind: 'let-bindings', expectingFormHead: false, awaitingBindingList: false });
      } else if (parent && parent.kind === 'let-bindings') {
        totalLetBindings += 1;
        if (totalLetBindings > SW_CONSTANTS.MAX_ESK_LET_BINDINGS) {
          throw new Error(
            `[ulg2-sw] Eshkol .esk let/let* binding count exceeds limit (${SW_CONSTANTS.MAX_ESK_LET_BINDINGS})`
          );
        }
        stack.push({ kind: 'let-binding', expectingFormHead: false, awaitingBindingList: false });
      } else {
        stack.push({ kind: 'normal', expectingFormHead: true, awaitingBindingList: false });
      }
      i += 1;
      continue;
    }
    if (ch === ')') {
      if (stack.length === 0) {
        throw new Error('[ulg2-sw] Eshkol .esk has unbalanced closing parenthesis');
      }
      stack.pop();
      i += 1;
      continue;
    }

    // Read contiguous Scheme atom token
    const start = i;
    while (i < n) {
      const c = eskSource[i];
      if (c === ' ' || c === '\t' || c === '\n' || c === '\r' || c === '(' || c === ')' || c === ';' || c === '"') {
        break;
      }
      i += 1;
    }
    const token = eskSource.slice(start, i);
    const top = stack.length > 0 ? stack[stack.length - 1] : null;
    if (top && top.expectingFormHead) {
      top.expectingFormHead = false;
      if (token === 'let' || token === 'let*' || token === 'letrec') {
        top.kind = 'let-form';
        top.awaitingBindingList = true;
      }
    }
  }

  if (inString) {
    throw new Error('[ulg2-sw] Eshkol .esk has unterminated string literal');
  }
  if (stack.length !== 0) {
    throw new Error('[ulg2-sw] Eshkol .esk has unbalanced parentheses');
  }
  return { byteLen, maxDepth, totalLetBindings };
}

/**
 * Choose exact flat-layer lattice dimensions `(nxW, nyW, nzW)` + `(nxNa, nyNa, nzNa)`
 * so the liquid H2O basin has 100% complete flat horizontal layers (zero partial top
 * step row!) and exact total active particle count === `cap`.
 */
function solveFlatWaterAndNaLattice(cap, waterHeight, waterXZSpan) {
  const aspect = waterHeight / Math.max(0.1, waterXZSpan);
  const naTarget = cap * 0.125;
  const naSide0 = Math.max(2, Math.round(Math.cbrt(naTarget)));
  const naRange = Math.max(4, Math.round(naSide0 * 0.28));

  let best = null;
  for (let nax = Math.max(2, naSide0 - naRange); nax <= naSide0 + naRange; nax += 1) {
    for (let nay = Math.max(2, nax - 1); nay <= nax + 1; nay += 1) {
      for (let naz = Math.max(2, nax - 1); naz <= nax + 1; naz += 1) {
        const nNa = nax * nay * naz;
        if (nNa < 8 || nNa >= cap * 0.30 || nNa < cap * 0.06) continue;
        const nWater = cap - nNa;
        const nyIdeal = Math.max(2, Math.round(Math.cbrt(nWater * aspect * aspect)));
        for (let ny = Math.max(2, nyIdeal - 5); ny <= nyIdeal + 5; ny += 1) {
          if (nWater % ny !== 0) continue;
          const layer = nWater / ny;
          const s0 = Math.round(Math.sqrt(layer));
          const xRange = Math.max(4, Math.round(s0 * 0.12));
          for (let nx = Math.max(2, s0 - xRange); nx <= s0 + xRange; nx += 1) {
            if (layer % nx !== 0) continue;
            const nz = layer / nx;
            if (Math.abs(nx - nz) > Math.max(4, Math.round(s0 * 0.15))) continue;
            const score =
              Math.abs(nx - nz) * 8.0 +
              Math.abs(ny - nyIdeal) * 2.0 +
              (Math.abs(nax - nay) + Math.abs(nax - naz) + Math.abs(nay - naz)) * 3.0 +
              (Math.abs(nNa - naTarget) / Math.max(1, naTarget)) * 12.0;
            if (!best || score < best.score) {
              best = {
                exact: true,
                nxNa: nax,
                nyNa: nay,
                nzNa: naz,
                nNa,
                nxW: nx,
                nyW: ny,
                nzW: nz,
                nWater,
                score,
              };
            }
          }
        }
      }
    }
  }
  if (best) return best;

  // General fallback for arbitrary/prime capacities: exact Na cube + 100% full flat
  // top water layer + evenly distributed subsurface flat horizontal water layers.
  let nNaSide = Math.max(2, Math.floor(Math.cbrt(naTarget) + 0.5));
  let nNa = nNaSide * nNaSide * nNaSide;
  if (nNa >= (cap >>> 1)) {
    nNaSide = Math.max(2, Math.floor(Math.cbrt(cap * 0.25)));
    nNa = nNaSide * nNaSide * nNaSide;
  }
  const nWater = cap - nNa;
  const nyW = Math.max(2, Math.round(Math.cbrt(nWater * aspect * aspect)));
  const maxTopLayer = Math.max(4, nWater - (nyW - 1));
  const nxW = Math.max(2, Math.min(Math.floor(Math.sqrt(maxTopLayer)), Math.round(Math.sqrt(nWater / nyW))));
  const nzW = nxW;
  return {
    exact: false,
    nxNa: nNaSide,
    nyNa: nNaSide,
    nzNa: nNaSide,
    nNa,
    nxW,
    nyW,
    nzW,
    nWater,
  };
}

/**
 * Build deterministic initial 12-plane SoA particle state matching Track 10A's
 * canonical 3 m x 3 m x 3 m sodium-water basin geometry:
 *   - Liquid H2O basin: flat basin slab [0.20, 2.80] x [0.18, 1.00] x [0.20, 2.80],
 *     100% complete flat horizontal top water layer (y <= 1.00 m), T = 293.15 K
 *   - Solid Na cube:    [1.20, 1.80] x [1.22, 1.82] x [1.20, 1.80] (0.22 m air gap),
 *     vy = -1.8 m/s, T = 300.0 K
 * Guarantees clean air gap above water so CP1 pre-contact has exact 0.0 reaction.
 */
export function buildSodiumWaterInitialState(capInput, opts = {}) {
  const cap = Math.trunc(Number(capInput));
  if (!Number.isSafeInteger(cap) || cap < 64 || cap > SW_CONSTANTS.MAX_SUPPORTED_CAP) {
    throw new RangeError(
      `[ulg2-sw] Particle capacity must be in [64, ${SW_CONSTANTS.MAX_SUPPORTED_CAP}], got ${capInput}`
    );
  }

  const waterYMin = Number.isFinite(opts.waterYMin) ? opts.waterYMin : 0.18;
  const waterYMax = Number.isFinite(opts.waterYMax) ? opts.waterYMax : 1.00;
  const waterXZMin = Number.isFinite(opts.waterXZMin) ? opts.waterXZMin : 0.20;
  const waterXZSpan = Number.isFinite(opts.waterXZSpan) ? opts.waterXZSpan : 2.60;
  const naSize = Number.isFinite(opts.naSize) ? opts.naSize : 0.60;
  const naXMin = Number.isFinite(opts.naXMin) ? opts.naXMin : 1.20;
  const naYMin = Number.isFinite(opts.naYMin) ? opts.naYMin : 1.22;
  const naZMin = Number.isFinite(opts.naZMin) ? opts.naZMin : 1.20;
  const naVy = Number.isFinite(opts.naVy) ? opts.naVy : -1.8;
  const tWaterK = Number.isFinite(opts.tWaterK) ? opts.tWaterK : 293.15;
  const tNaK = Number.isFinite(opts.tNaK) ? opts.tNaK : 300.0;

  const waterHeight = Math.max(0.1, waterYMax - waterYMin);
  const soa = new Float32Array(SW_CONSTANTS.SOA_FLOATS_PER_PARTICLE * cap);

  const layout = solveFlatWaterAndNaLattice(cap, waterHeight, waterXZSpan);
  const { nxNa, nyNa, nzNa, nNa, nxW, nyW, nzW, nWater } = layout;

  const volWaterTot = waterXZSpan * waterHeight * waterXZSpan;
  const volNaTot = naSize * naSize * naSize;
  const v0Water = volWaterTot / nWater;
  const mWater = SW_CONSTANTS.RHO_H2O * v0Water;
  const v0Na = volNaTot / nNa;
  const mNa = SW_CONSTANTS.RHO_NA * v0Na;

  const mWaterF32 = Math.fround(mWater);
  const v0WaterF32 = Math.fround(v0Water);
  const hWaterF32 = Math.fround(mWater * SW_CONSTANTS.CP_H2O * tWaterK);
  const tWaterF32 = Math.fround(tWaterK);

  function writeWaterParticle(i, x, y, z) {
    const o0 = 4 * i;
    const o1 = 4 * (cap + i);
    const o2 = 4 * (2 * cap + i);
    const o3 = 4 * (3 * cap + i);
    const o4 = 4 * (4 * cap + i);
    const o5 = 4 * (5 * cap + i);
    const o6 = 4 * (6 * cap + i);
    const o10 = 4 * (10 * cap + i);
    const o11 = 4 * (11 * cap + i);

    soa[o0 + 0] = Math.fround(x);
    soa[o0 + 1] = Math.fround(Math.min(waterYMax, y));
    soa[o0 + 2] = Math.fround(z);
    soa[o0 + 3] = mWaterF32;

    soa[o1 + 3] = tWaterF32;
    soa[o2 + 1] = mWaterF32;
    soa[o3 + 2] = hWaterF32;

    soa[o4 + 0] = 1.0;
    soa[o4 + 3] = 1.0;
    soa[o5 + 1] = 1.0;
    soa[o6 + 2] = 1.0;
    soa[o6 + 3] = v0WaterF32;

    soa[o10 + 0] = 0.08;
    soa[o10 + 1] = 0.42;
    soa[o10 + 2] = 0.78;
    soa[o10 + 3] = 0.0;

    soa[o11 + 0] = 0.0;
  }

  if (layout.exact) {
    let idx = 0;
    for (let iy = 0; iy < nyW; iy += 1) {
      const y = waterYMin + waterHeight * ((iy + 0.5) / nyW);
      for (let iz = 0; iz < nzW; iz += 1) {
        const z = waterXZMin + waterXZSpan * ((iz + 0.5) / nzW);
        for (let ix = 0; ix < nxW; ix += 1) {
          const x = waterXZMin + waterXZSpan * ((ix + 0.5) / nxW);
          writeWaterParticle(idx, x, y, z);
          idx += 1;
        }
      }
    }
  } else {
    // Subsurface layers (0 .. nyW - 2) evenly absorb any prime remainder, keeping
    // the top layer (iy = nyW - 1) a 100% full uniform nxW x nzW flat surface!
    const topCount = nxW * nzW;
    const subCount = nWater - topCount;
    const subLayers = Math.max(1, nyW - 1);
    const basePerSub = Math.floor(subCount / subLayers);
    const extraSubs = subCount - basePerSub * subLayers;
    let idx = 0;
    for (let iy = 0; iy < subLayers; iy += 1) {
      const count = basePerSub + (iy < extraSubs ? 1 : 0);
      const y = waterYMin + waterHeight * ((iy + 0.5) / nyW);
      const cols = Math.max(1, Math.round(Math.sqrt(count)));
      const rows = Math.max(1, Math.ceil(count / cols));
      let placed = 0;
      for (let r = 0; r < rows && placed < count; r += 1) {
        const remaining = count - placed;
        const rowsLeft = rows - r;
        const rowCols = Math.ceil(remaining / rowsLeft);
        const z = waterXZMin + waterXZSpan * ((r + 0.5) / rows);
        for (let c = 0; c < rowCols && placed < count; c += 1) {
          const x = waterXZMin + waterXZSpan * ((c + 0.5) / rowCols);
          writeWaterParticle(idx, x, y, z);
          idx += 1;
          placed += 1;
        }
      }
    }
    const yTop = waterYMin + waterHeight * ((nyW - 0.5) / nyW);
    for (let iz = 0; iz < nzW; iz += 1) {
      const z = waterXZMin + waterXZSpan * ((iz + 0.5) / nzW);
      for (let ix = 0; ix < nxW; ix += 1) {
        const x = waterXZMin + waterXZSpan * ((ix + 0.5) / nxW);
        writeWaterParticle(idx, x, yTop, z);
        idx += 1;
      }
    }
  }

  const mNaF32 = Math.fround(mNa);
  const v0NaF32 = Math.fround(v0Na);
  const hNaF32 = Math.fround(mNa * SW_CONSTANTS.CP_NA * tNaK);
  const tNaF32 = Math.fround(tNaK);
  const naVyF32 = Math.fround(naVy);

  for (let k = 0; k < nNa; k += 1) {
    const i = nWater + k;
    const ix = k % nxNa;
    const iy = Math.floor(k / nxNa) % nyNa;
    const iz = Math.floor(k / (nxNa * nyNa));
    const x = Math.fround(naXMin + naSize * ((ix + 0.5) / nxNa));
    const y = Math.fround(naYMin + naSize * ((iy + 0.5) / nyNa));
    const z = Math.fround(naZMin + naSize * ((iz + 0.5) / nzNa));

    const o0 = 4 * i;
    const o1 = 4 * (cap + i);
    const o2 = 4 * (2 * cap + i);
    const o3 = 4 * (3 * cap + i);
    const o4 = 4 * (4 * cap + i);
    const o5 = 4 * (5 * cap + i);
    const o6 = 4 * (6 * cap + i);
    const o10 = 4 * (10 * cap + i);
    const o11 = 4 * (11 * cap + i);

    soa[o0 + 0] = x;
    soa[o0 + 1] = y;
    soa[o0 + 2] = z;
    soa[o0 + 3] = mNaF32;

    soa[o1 + 1] = naVyF32;
    soa[o1 + 3] = tNaF32;
    soa[o2 + 0] = mNaF32;
    soa[o3 + 2] = hNaF32;

    soa[o4 + 0] = 1.0;
    soa[o4 + 3] = 1.0;
    soa[o5 + 1] = 1.0;
    soa[o6 + 2] = 1.0;
    soa[o6 + 3] = v0NaF32;

    soa[o10 + 0] = 0.84;
    soa[o10 + 1] = 0.86;
    soa[o10 + 2] = 0.90;
    soa[o10 + 3] = 0.0;

    soa[o11 + 0] = 1.0;
    soa[o11 + 2] = 1.0;
  }

  const initialStats = analyzeSodiumWaterSoa(cap, soa);
  return {
    soa,
    cap,
    nWater,
    nSodium: nNa,
    waterDims: { nx: nxW, ny: nyW, nz: nzW, exact: layout.exact },
    naDims: { nx: nxNa, ny: nyNa, nz: nzNa },
    initialStats,
  };
}

/**
 * Full f64 CPU conservation & finite-value analysis on a 12-plane `p_soa` snapshot.
 * Used for initial reference stats and benchmark/verification checkpoints only
 * (never called during interactive 3D rendering).
 */
export function analyzeSodiumWaterSoa(cap, soa) {
  let mTot = 0.0;
  let mNa = 0.0;
  let mH2o = 0.0;
  let mNaoh = 0.0;
  let mH2 = 0.0;
  let mSteam = 0.0;
  let tMax = 0.0;
  let yH2Max = 0.0;
  let xiTot = 0.0;
  let eKin = 0.0;
  let eTherm = 0.0;
  let qTot = 0.0;
  let nanCount = 0;

  const totalF = SW_CONSTANTS.SOA_FLOATS_PER_PARTICLE * cap;
  for (let k = 0; k < totalF; k += 1) {
    if (!Number.isFinite(soa[k])) nanCount += 1;
  }

  for (let i = 0; i < cap; i += 1) {
    const o0 = 4 * i;
    const o1 = 4 * (cap + i);
    const o2 = 4 * (2 * cap + i);
    const o3 = 4 * (3 * cap + i);
    const o11 = 4 * (11 * cap + i);
    const m = soa[o0 + 3];
    if (m > 0.0 && Number.isFinite(m)) {
      const sp0 = soa[o2 + 0];
      const sp1 = soa[o2 + 1];
      const sp2 = soa[o2 + 2];
      const sp3 = soa[o2 + 3];
      const av = clampNum(soa[o3 + 1], 0.0, 1.0);
      const t = soa[o1 + 3];
      const vx = soa[o1 + 0];
      const vy = soa[o1 + 1];
      const vz = soa[o1 + 2];

      mTot += m;
      mNa += sp0;
      mH2o += sp1;
      mNaoh += sp2;
      mH2 += sp3;
      mSteam += sp1 * av;
      if (t > tMax) tMax = t;
      if (sp3 > 1.0e-7 && soa[o0 + 1] > yH2Max) yH2Max = soa[o0 + 1];
      xiTot += soa[o11 + 1];
      eKin += 0.5 * m * (vx * vx + vy * vy + vz * vz);
      eTherm += soa[o3 + 2];
      qTot += soa[o3 + 3];
    }
  }

  const elemNa = mNa + mNaoh * (SW_CONSTANTS.A_NA / SW_CONSTANTS.M_NAOH);
  const elemH =
    mH2o * ((2.0 * SW_CONSTANTS.A_H) / SW_CONSTANTS.M_H2O) +
    mNaoh * (SW_CONSTANTS.A_H / SW_CONSTANTS.M_NAOH) +
    mH2;
  const elemO =
    mH2o * (SW_CONSTANTS.A_O / SW_CONSTANTS.M_H2O) +
    mNaoh * (SW_CONSTANTS.A_O / SW_CONSTANTS.M_NAOH);

  return {
    mTot,
    mSpeciesSum: mNa + mH2o + mNaoh + mH2,
    mNa,
    mH2o,
    mNaoh,
    mH2,
    mSteam,
    tMax,
    yH2Max,
    plumeRiseM: yH2Max > 0 ? yH2Max - SW_CONSTANTS.WATER_TOP_Y_M : 0.0,
    xiTot,
    eKin,
    eTherm,
    qTot,
    elemNa,
    elemH,
    elemO,
    nanCount,
  };
}

/**
 * Unpack the 64-byte (`16 x u32`) GPU-reduced telemetry buffer from `sw_telemetry_reduce`.
 */
export function unpackTelemetryBuffer(arrayBuffer, initialStats = null) {
  const f32 = new Float32Array(arrayBuffer, 0, 16);
  const u32 = new Uint32Array(arrayBuffer, 0, 16);

  const mTot = f32[0];
  const mNa = f32[1];
  const mH2o = f32[2];
  const mNaoh = f32[3];
  const mH2 = f32[4];
  const mSteam = f32[5];
  const tMax = f32[6];
  const yH2Max = f32[7];
  const xiTot = f32[8];
  const eKin = f32[9];
  const eTherm = f32[10];
  const qTot = f32[11];
  const nanCount = u32[12];
  const hashLo = u32[13];
  const hashHi = u32[14];
  const activeParticles = u32[15];

  const mSpeciesSum = mNa + mH2o + mNaoh + mH2;
  const elemNa = mNa + mNaoh * (SW_CONSTANTS.A_NA / SW_CONSTANTS.M_NAOH);
  const elemH =
    mH2o * ((2.0 * SW_CONSTANTS.A_H) / SW_CONSTANTS.M_H2O) +
    mNaoh * (SW_CONSTANTS.A_H / SW_CONSTANTS.M_NAOH) +
    mH2;
  const elemO =
    mH2o * (SW_CONSTANTS.A_O / SW_CONSTANTS.M_H2O) +
    mNaoh * (SW_CONSTANTS.A_O / SW_CONSTANTS.M_NAOH);

  let relMassErr = 0.0;
  let relElemNaErr = 0.0;
  let relElemHErr = 0.0;
  let relElemOErr = 0.0;
  if (initialStats && initialStats.mTot > 0) {
    relMassErr = Math.abs(mSpeciesSum - initialStats.mTot) / initialStats.mTot;
    relElemNaErr = initialStats.elemNa > 0 ? Math.abs(elemNa - initialStats.elemNa) / initialStats.elemNa : 0;
    relElemHErr = initialStats.elemH > 0 ? Math.abs(elemH - initialStats.elemH) / initialStats.elemH : 0;
    relElemOErr = initialStats.elemO > 0 ? Math.abs(elemO - initialStats.elemO) / initialStats.elemO : 0;
  }

  return {
    mTot,
    mSpeciesSum,
    mNa,
    mH2o,
    mNaoh,
    mH2,
    mSteam,
    tMax,
    yH2Max,
    plumeRiseM: yH2Max > 0 ? yH2Max - SW_CONSTANTS.WATER_TOP_Y_M : 0.0,
    xiTot,
    eKin,
    eTherm,
    qTot,
    elemNa,
    elemH,
    elemO,
    relMassErr,
    relElemNaErr,
    relElemHErr,
    relElemOErr,
    nanCount,
    hashLo,
    hashHi,
    gpuHashHex: `${(hashHi >>> 0).toString(16).padStart(8, '0')}${(hashLo >>> 0).toString(16).padStart(8, '0')}`,
    activeParticles,
  };
}

/**
 * Compile Eshkol `.esk` source into WebGPU WGSL (`f32` or 53-bit `sf64`) using
 * the Track 10A Emscripten WASM emitter (`ulg_sodium_water_emitter.wasm`).
 */
export function compileEskWithWasm(emitterMod, eskSource, precision = 'f32') {
  if (!emitterMod || typeof emitterMod.ccall !== 'function') {
    throw new TypeError('[ulg2-sw] Invalid ulg_sodium_water_emitter WASM module');
  }
  validateEskSourcePreWasm(eskSource);
  const useSf64 = precision === 'sf64' ? 1 : 0;
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const ptr = emitterMod.ccall(
    'eshkol_sw_compile_esk_to_wgsl_alloc',
    'number',
    ['string', 'number'],
    [eskSource, useSf64]
  );
  if (!ptr) {
    throw new Error(
      '[ulg2-sw] Eshkol compiler rejected .esk source (syntax error, invalid signature, or forbidden GPU operation)'
    );
  }
  let wgsl = '';
  try {
    wgsl = emitterMod.UTF8ToString(ptr);
  } finally {
    if (typeof emitterMod._free === 'function') {
      emitterMod._free(ptr);
    }
  }
  const compileMs = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;
  if (!wgsl || wgsl.length < 512) {
    throw new Error('[ulg2-sw] Eshkol compiler produced empty/truncated WGSL');
  }
  if (hasInvalidScalarWorkgroup(wgsl)) {
    throw new Error('[ulg2-sw] Emitted WGSL failed workgroup hygiene validation');
  }
  const abiVersion =
    typeof emitterMod._ulg_sw_emitter_abi_version === 'function'
      ? (emitterMod._ulg_sw_emitter_abi_version() >>> 0)
      : 0x000a0001;
  return {
    wgsl,
    compileMs,
    wgslBytes: wgsl.length,
    wgslHash: hashStringFnv1a64(wgsl),
    precision: useSf64 ? 'sf64' : 'f32',
    abiVersion,
  };
}

async function computeSha256Hex(uint8Bytes) {
  if (globalThis.crypto && globalThis.crypto.subtle && typeof globalThis.crypto.subtle.digest === 'function') {
    const digest = await globalThis.crypto.subtle.digest('SHA-256', uint8Bytes);
    const arr = new Uint8Array(digest);
    let hex = '';
    for (let i = 0; i < arr.length; i += 1) {
      hex += arr[i].toString(16).padStart(2, '0');
    }
    return hex;
  }
  // Fallback deterministic 64-bit FNV-1a hex if SubtleCrypto unavailable
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < uint8Bytes.length; i += 1) {
    const b = uint8Bytes[i];
    h1 ^= b;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= b ^ (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

/**
 * Create a live zero-readback WebGPU Sodium-Water compute engine bound to `device`.
 */
export async function createSodiumWaterGpuEngine(device, options = {}) {
  if (!device || typeof device.createBuffer !== 'function' || typeof device.createComputePipeline !== 'function') {
    throw new TypeError('[ulg2-sw] Valid WebGPU GPUDevice is required');
  }

  const cap = Math.trunc(Number(options.cap ?? 10000));
  if (!Number.isSafeInteger(cap) || cap < 64 || cap > SW_CONSTANTS.MAX_SUPPORTED_CAP) {
    throw new RangeError(`[ulg2-sw] cap must be in [64, ${SW_CONSTANTS.MAX_SUPPORTED_CAP}], got ${options.cap}`);
  }

  const gn = SW_CONSTANTS.GN;
  const nGrid = SW_CONSTANTS.N_GRID;
  const maxActive = Math.min(nGrid, cap);
  const nClearWg = Math.ceil(Math.max(cap, nGrid) / 64);
  const nPartWg = Math.ceil(cap / 64);
  const nScanWg = Math.ceil(nGrid / 512);
  const nOvfWg = Math.ceil(nGrid / 64);
  const nFaceWg = Math.ceil(maxActive / 64);
  const nGrid3dWg = Math.ceil(gn / 4);

  let emitterModulePromise = options.emitterModule ? Promise.resolve(options.emitterModule) : null;
  const emitterUrl =
    options.emitterUrl || new URL('../generated/ulg_sodium_water_emitter.mjs', import.meta.url).href;

  async function ensureEmitterModule() {
    if (!emitterModulePromise) {
      emitterModulePromise = (async () => {
        const modNs = await import(/* @vite-ignore */ emitterUrl);
        const factory = modNs.default || modNs;
        if (typeof factory !== 'function') {
          throw new Error(`[ulg2-sw] Emitter module at ${emitterUrl} did not export a factory`);
        }
        return factory();
      })().catch((err) => {
        emitterModulePromise = null;
        throw err;
      });
    }
    return emitterModulePromise;
  }

  // Resolve initial WGSL source: explicit wgslSource, or compile live from eskSource via WASM
  let precision = options.precision === 'sf64' ? 'sf64' : 'f32';
  let initialWgsl = options.wgslSource || '';
  if (!initialWgsl) {
    if (options.eskSource) {
      const mod = await ensureEmitterModule();
      const compiled = compileEskWithWasm(mod, options.eskSource, precision);
      initialWgsl = compiled.wgsl;
    } else {
      throw new TypeError('[ulg2-sw] Either options.wgslSource or options.eskSource is required');
    }
  }

  // Pre-allocate ALL GPU buffers once upfront with strict < 64 MiB limit guard
  const ownedBuffers = [];
  let maxBufferBytes = 0;
  let totalGpuBytes = 0;

  function destroyOwnedBuffers() {
    for (const b of ownedBuffers) {
      try {
        b.destroy();
      } catch (_ignore) {
        // Ignore cleanup failure
      }
    }
    ownedBuffers.length = 0;
  }

  function allocChecked(bytes, usage, label) {
    const aligned = Math.max(16, Math.ceil(bytes / 16) * 16);
    if (aligned >= SW_CONSTANTS.MAX_BUFFER_BYTES_LIMIT) {
      destroyOwnedBuffers();
      throw new RangeError(
        `[ulg2-sw] Buffer "${label}" (${aligned} B) exceeds 64 MiB architectural limit`
      );
    }
    const maxStorage = Number(device.limits?.maxStorageBufferBindingSize);
    if (
      (usage & GPU_USAGE.STORAGE) !== 0 &&
      Number.isFinite(maxStorage) &&
      maxStorage > 0 &&
      aligned > maxStorage
    ) {
      destroyOwnedBuffers();
      throw new RangeError(
        `[ulg2-sw] Storage buffer "${label}" (${aligned} B) exceeds device maxStorageBufferBindingSize (${maxStorage} B)`
      );
    }
    try {
      const buf = device.createBuffer({ size: aligned, usage, label });
      ownedBuffers.push(buf);
      if (aligned > maxBufferBytes) maxBufferBytes = aligned;
      totalGpuBytes += aligned;
      return buf;
    } catch (err) {
      destroyOwnedBuffers();
      throw err;
    }
  }

  const RW = GPU_USAGE.STORAGE | GPU_USAGE.COPY_SRC | GPU_USAGE.COPY_DST;

  const paramsBuf = allocChecked(
    SW_CONSTANTS.PARAMS_BYTES,
    GPU_USAGE.UNIFORM | GPU_USAGE.COPY_DST,
    'sw-params'
  );
  const pSoaBuf = allocChecked(
    SW_CONSTANTS.SOA_BYTES_PER_PARTICLE * cap,
    RW,
    'sw-p-soa'
  );
  const cellCountsBuf = allocChecked(nGrid * 4, RW, 'sw-cell-counts');
  const cellOffsetsBuf = allocChecked(nGrid * 4, RW, 'sw-cell-offsets');
  const cellCursorsBuf = allocChecked(nGrid * 4, RW, 'sw-cell-cursors');
  const blockSumsBuf = allocChecked(256 * 4, RW, 'sw-block-sums');
  const activeMetaBuf = allocChecked(16, RW | GPU_USAGE.INDIRECT, 'sw-active-meta');
  const activeCidsBuf = allocChecked(nGrid * 4, RW, 'sw-active-cids');
  const cellActiveIdBuf = allocChecked(nGrid * 4, RW, 'sw-cell-active-id');
  const sortedPidxBuf = allocChecked(cap * 4, RW, 'sw-sorted-pidx');
  // Allocate 48 B/corner (3 x vec4) so both f32 (32 B/corner) and sf64 (48 B/corner)
  // can hot-swap live with ZERO buffer reallocation while staying <= 40.5 MiB (< 64 MiB).
  const cellCornersBuf = allocChecked(maxActive * 27 * 48, RW, 'sw-cell-corners');
  const cellChemBuf = allocChecked(maxActive * 16, RW, 'sw-cell-chem');
  const cellRxnBuf = allocChecked(maxActive * 16, RW, 'sw-cell-rxn');
  const gridABuf = allocChecked(2 * nGrid * 16, RW, 'sw-grid-a');
  const gridBBuf = allocChecked(2 * nGrid * 16, RW, 'sw-grid-b');
  const telemetryBuf = allocChecked(
    SW_CONSTANTS.TELEMETRY_BYTES,
    GPU_USAGE.STORAGE | GPU_USAGE.COPY_SRC,
    'sw-telemetry'
  );
  const telemetryReadBuf = allocChecked(
    SW_CONSTANTS.TELEMETRY_BYTES,
    GPU_USAGE.MAP_READ | GPU_USAGE.COPY_DST,
    'sw-telemetry-read'
  );

  function buildBindGroupsForPipelines(pipes) {
    const bg = (pipe, buffers, label) =>
      device.createBindGroup({
        label,
        layout: pipe.getBindGroupLayout(0),
        entries: buffers.map((buffer, binding) => ({ binding, resource: { buffer } })),
      });
    return {
      clear: bg(pipes.sw_cell_clear, [paramsBuf, cellCountsBuf, activeMetaBuf, cellActiveIdBuf, sortedPidxBuf], 'bg-sw-clear'),
      count: bg(pipes.sw_cell_count, [paramsBuf, pSoaBuf, cellCountsBuf, activeMetaBuf], 'bg-sw-count'),
      scanB: bg(pipes.sw_scan_blocks, [paramsBuf, cellCountsBuf, cellOffsetsBuf, cellActiveIdBuf, blockSumsBuf], 'bg-sw-scan-b'),
      scanT: bg(pipes.sw_scan_tops, [paramsBuf, cellCountsBuf, blockSumsBuf, cellOffsetsBuf, cellCursorsBuf, cellActiveIdBuf, activeCidsBuf, activeMetaBuf], 'bg-sw-scan-t'),
      scatter: bg(pipes.sw_scatter_sort, [paramsBuf, pSoaBuf, cellCursorsBuf, sortedPidxBuf], 'bg-sw-scatter'),
      ovf: bg(pipes.sw_overflow_sort, [paramsBuf, activeMetaBuf, activeCidsBuf, cellOffsetsBuf, cellCountsBuf, sortedPidxBuf], 'bg-sw-ovf'),
      cellRed: bg(pipes.sw_cell_reduce_p2g_react, [paramsBuf, activeCidsBuf, cellOffsetsBuf, cellCountsBuf, sortedPidxBuf, pSoaBuf, cellCornersBuf, cellChemBuf], 'bg-sw-cell-red'),
      cellFace: bg(pipes.sw_cell_face_react, [paramsBuf, activeMetaBuf, activeCidsBuf, cellActiveIdBuf, cellChemBuf, cellRxnBuf], 'bg-sw-cell-face'),
      nodeCol: bg(pipes.sw_node_collect, [paramsBuf, cellActiveIdBuf, cellCornersBuf, gridABuf], 'bg-sw-node-col'),
      gridUpd: bg(pipes.sw_grid_update_thermal, [paramsBuf, gridABuf, gridBBuf], 'bg-sw-grid-upd'),
      g2p: bg(pipes.sw_g2p_chem_update, [paramsBuf, gridBBuf, cellActiveIdBuf, cellRxnBuf, sortedPidxBuf, pSoaBuf], 'bg-sw-g2p'),
      tele: bg(pipes.sw_telemetry_reduce, [paramsBuf, pSoaBuf, telemetryBuf], 'bg-sw-tele'),
    };
  }

  // Exact 128-byte SwParams shadow buffer (matching Track 10A ABI)
  const paramsRaw = new ArrayBuffer(SW_CONSTANTS.PARAMS_BYTES);
  const paramsU32 = new Uint32Array(paramsRaw);
  const paramsF32 = new Float32Array(paramsRaw);

  const state = {
    cap,
    gn,
    nGrid,
    maxActive,
    precision,
    substeps: Math.max(1, Math.min(64, Math.trunc(Number(options.substeps ?? SW_CONSTANTS.SUBSTEPS_DEFAULT)))),
    flags: Math.trunc(Number(options.flags ?? SW_CONSTANTS.FLAGS_ALL)) >>> 0,
    dt: Number.isFinite(options.dt) ? options.dt : SW_CONSTANTS.DT_S,
    gravityY: Number.isFinite(options.gravityY) ? options.gravityY : -9.81,
    reactionRateScale: Number.isFinite(options.reactionRateScale) ? Math.max(0, options.reactionRateScale) : 1.0,
    eaR: Number.isFinite(options.eaR) ? options.eaR : 2900.0,
    dHRxn: Number.isFinite(options.dHRxn) ? options.dHRxn : 280200.0,
    kNa: Number.isFinite(options.kNa) ? options.kNa : 4.0e5,
    muNa: Number.isFinite(options.muNa) ? options.muNa : 1.5e5,
    kWater: Number.isFinite(options.kWater) ? options.kWater : 1.5e5,
    rH2: Number.isFinite(options.rH2) ? options.rH2 : 4124.2,
    rSteam: Number.isFinite(options.rSteam) ? options.rSteam : 461.5,
    thermalCondScale: Number.isFinite(options.thermalCondScale) ? Math.max(0, options.thermalCondScale) : 1.0,
    tMeltNa: Number.isFinite(options.tMeltNa) ? options.tMeltNa : 370.95,
    lFusNa: Number.isFinite(options.lFusNa) ? options.lFusNa : 113000.0,
    tBoilW: Number.isFinite(options.tBoilW) ? options.tBoilW : 373.15,
    lVapW: Number.isFinite(options.lVapW) ? options.lVapW : 2257000.0,
    tAmbient: Number.isFinite(options.tAmbient) ? options.tAmbient : 293.15,
    tauYNa: Number.isFinite(options.tauYNa) ? options.tauYNa : 2.5e4,
    aRxn: Number.isFinite(options.aRxn) ? options.aRxn : 1.8e5,
    drag: Number.isFinite(options.drag) ? Math.max(0, options.drag) : 0.15,
    paramsDirty: true,
    simTimeS: 0.0,
    totalSubsteps: 0,
    stepCount: 0,
    computePassesEncoded: 0,
    innerLoopFences: 0,
    perFrameAllocations: 0,
    paramUploads: 0,
    pSoaReadbacks: 0,
    telemetryReadbacks: 0,
    disposed: false,
  };

  // Serialize all GPU pipeline compilation / error-scope operations on this device
  // so pushErrorScope('validation') and popErrorScope() never interleave.
  let pipelineOpQueue = Promise.resolve();
  function enqueuePipelineOp(fn) {
    const run = pipelineOpQueue.then(fn, fn);
    pipelineOpQueue = run.catch(() => {});
    return run;
  }

  async function buildAndValidatePipelinesUnlocked(wgslSource) {
    if (state.disposed) {
      throw new Error('[ulg2-sw] Engine has been disposed');
    }
    if (hasInvalidScalarWorkgroup(wgslSource)) {
      throw new Error('[ulg2-sw] WGSL failed scalar workgroup hygiene validation');
    }
    const mods = splitSodiumWaterWgslModules(wgslSource);
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const hasScopes = typeof device.pushErrorScope === 'function' && typeof device.popErrorScope === 'function';
    let scopePushed = false;
    if (hasScopes) {
      device.pushErrorScope('validation');
      scopePushed = true;
    }
    try {
      const pipes = Object.create(null);
      const shaderModules = [];
      for (const entryPoint of SW_REQUIRED_MODULES) {
        const mod = device.createShaderModule({
          code: mods[entryPoint],
          label: `${entryPoint}-mod`,
        });
        shaderModules.push({ entryPoint, mod });
      }
      // Validate compilation info across all 12 modules fail-closed
      const infos = await Promise.all(
        shaderModules.map(async ({ entryPoint, mod }) => {
          const info = typeof mod.getCompilationInfo === 'function' ? await mod.getCompilationInfo() : { messages: [] };
          const errs = (info.messages || []).filter((m) => m.type === 'error');
          return { entryPoint, errs };
        })
      );
      if (state.disposed) {
        throw new Error('[ulg2-sw] Engine has been disposed');
      }
      const allErrs = [];
      for (const { entryPoint, errs } of infos) {
        for (const e of errs) {
          allErrs.push(`${entryPoint}:${e.lineNum}:${e.linePos}: ${e.message}`);
        }
      }
      if (allErrs.length > 0) {
        throw new Error(`[ulg2-sw] WGSL compilation error(s): ${allErrs.slice(0, 4).join(' | ')}`);
      }
      for (const { entryPoint, mod } of shaderModules) {
        if (state.disposed) {
          throw new Error('[ulg2-sw] Engine has been disposed');
        }
        pipes[entryPoint] =
          typeof device.createComputePipelineAsync === 'function'
            ? await device.createComputePipelineAsync({
                label: entryPoint,
                layout: 'auto',
                compute: { module: mod, entryPoint },
              })
            : device.createComputePipeline({
                label: entryPoint,
                layout: 'auto',
                compute: { module: mod, entryPoint },
              });
        if (state.disposed) {
          throw new Error('[ulg2-sw] Engine has been disposed');
        }
      }
      const bindGroups = buildBindGroupsForPipelines(pipes);
      let validationErr = null;
      if (scopePushed) {
        scopePushed = false;
        validationErr = await device.popErrorScope();
      }
      if (state.disposed) {
        throw new Error('[ulg2-sw] Engine has been disposed');
      }
      if (validationErr) {
        throw new Error(`[ulg2-sw] WebGPU pipeline validation error: ${validationErr.message || validationErr}`);
      }
      const pipelineMs = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;
      return {
        pipes,
        bindGroups,
        pipelineMs,
        wgslHash: hashStringFnv1a64(wgslSource),
        wgslBytes: wgslSource.length,
      };
    } catch (err) {
      if (scopePushed) {
        scopePushed = false;
        try {
          await device.popErrorScope();
        } catch (_ignore) {
          // Scope may already have been cleared on device loss
        }
      }
      throw err;
    }
  }

  let activeBundle;
  try {
    activeBundle = await enqueuePipelineOp(() => buildAndValidatePipelinesUnlocked(initialWgsl));
  } catch (err) {
    for (const b of ownedBuffers) {
      try {
        b.destroy();
      } catch (_ignore) {
        // Ignore cleanup failure
      }
    }
    throw err;
  }

  function syncParamsShadow() {
    const dx = SW_CONSTANTS.DOMAIN_M / gn;
    const invDx = gn / SW_CONSTANTS.DOMAIN_M;
    paramsU32[0] = cap;
    paramsU32[1] = state.substeps;
    paramsU32[2] = gn;
    paramsU32[3] = state.flags;

    paramsF32[4] = state.dt;
    paramsF32[5] = dx;
    paramsF32[6] = invDx;
    paramsF32[7] = state.gravityY;

    paramsF32[8] = SW_CONSTANTS.DOMAIN_M;
    paramsF32[9] = SW_CONSTANTS.DOMAIN_M;
    paramsF32[10] = SW_CONSTANTS.DOMAIN_M;
    paramsF32[11] = state.reactionRateScale;

    paramsF32[12] = state.eaR;
    paramsF32[13] = state.dHRxn;
    paramsF32[14] = state.kNa;
    paramsF32[15] = state.muNa;

    paramsF32[16] = state.kWater;
    paramsF32[17] = state.rH2;
    paramsF32[18] = state.rSteam;
    paramsF32[19] = state.thermalCondScale;

    paramsF32[20] = state.tMeltNa;
    paramsF32[21] = state.lFusNa;
    paramsF32[22] = state.tBoilW;
    paramsF32[23] = state.lVapW;

    paramsF32[24] = state.tAmbient;
    paramsF32[25] = state.tauYNa;
    paramsF32[26] = state.aRxn;
    paramsF32[27] = state.drag;

    paramsU32[28] = 0;
    paramsU32[29] = 0;
    paramsU32[30] = maxActive;
    paramsU32[31] = 0;
  }

  function flushParams() {
    if (!state.paramsDirty) return false;
    syncParamsShadow();
    device.queue.writeBuffer(paramsBuf, 0, paramsRaw);
    state.paramsDirty = false;
    state.paramUploads += 1;
    return true;
  }

  let initialStats = null;
  let nWater = 0;
  let nSodium = 0;
  let telemetryEpoch = 0;
  let telemetryInFlightPromise = null;
  let lastTelemetry = null;

  function reset(seedOpts = {}) {
    if (state.disposed) throw new Error('[ulg2-sw] Engine has been disposed');
    telemetryEpoch += 1;
    const init = buildSodiumWaterInitialState(cap, seedOpts);
    initialStats = init.initialStats;
    nWater = init.nWater;
    nSodium = init.nSodium;
    device.queue.writeBuffer(pSoaBuf, 0, init.soa);
    state.simTimeS = 0.0;
    state.totalSubsteps = 0;
    state.stepCount = 0;
    state.paramsDirty = true;
    flushParams();
    lastTelemetry = {
      ...initialStats,
      simTimeS: 0.0,
      totalSubsteps: 0,
      relMassErr: 0.0,
      relElemNaErr: 0.0,
      relElemHErr: 0.0,
      relElemOErr: 0.0,
      hashLo: 0,
      hashHi: 0,
      gpuHashHex: '0000000000000000',
      activeParticles: cap,
      pSoaReadbacks: 0,
    };
    return init;
  }

  // Seed initial sodium-water basin immediately unless caller requests skip
  if (options.autoSeed !== false) {
    reset(options.seedOpts || {});
  } else {
    flushParams();
  }

  function setParams(partial = {}) {
    if (state.disposed) return;
    let changed = false;
    const setNum = (key, minVal = -Infinity, maxVal = Infinity) => {
      if (partial[key] !== undefined && Number.isFinite(Number(partial[key]))) {
        const next = clampNum(Number(partial[key]), minVal, maxVal);
        if (state[key] !== next) {
          state[key] = next;
          changed = true;
        }
      }
    };
    setNum('dt', 1e-5, 0.01);
    setNum('gravityY', -100, 100);
    setNum('reactionRateScale', 0.0, 20.0);
    setNum('thermalCondScale', 0.0, 20.0);
    setNum('drag', 0.0, 20.0);
    setNum('aRxn', 0.0, 1e8);
    setNum('eaR', 100.0, 50000.0);
    if (partial.substeps !== undefined && Number.isFinite(Number(partial.substeps))) {
      const nextSub = Math.max(1, Math.min(64, Math.trunc(Number(partial.substeps))));
      if (state.substeps !== nextSub) {
        state.substeps = nextSub;
        changed = true;
      }
    }
    if (partial.flags !== undefined) {
      const nextFlags = Math.trunc(Number(partial.flags)) >>> 0;
      if (state.flags !== nextFlags) {
        state.flags = nextFlags;
        changed = true;
      }
    }
    if (changed) state.paramsDirty = true;
  }

  function encodeSubstepsIntoPass(pass, totalSubsteps, includeTelemetry) {
    const p = activeBundle.pipes;
    const b = activeBundle.bindGroups;
    for (let s = 0; s < totalSubsteps; s += 1) {
      // 0. sw_cell_clear
      pass.setPipeline(p.sw_cell_clear);
      pass.setBindGroup(0, b.clear);
      pass.dispatchWorkgroups(nClearWg, 1, 1);

      // 1. sw_cell_count
      pass.setPipeline(p.sw_cell_count);
      pass.setBindGroup(0, b.count);
      pass.dispatchWorkgroups(nPartWg, 1, 1);

      // 2. sw_scan_blocks
      pass.setPipeline(p.sw_scan_blocks);
      pass.setBindGroup(0, b.scanB);
      pass.dispatchWorkgroups(nScanWg, 1, 1);

      // 3. sw_scan_tops (writes indirect dispatch args to activeMetaBuf)
      pass.setPipeline(p.sw_scan_tops);
      pass.setBindGroup(0, b.scanT);
      pass.dispatchWorkgroups(nScanWg, 1, 1);

      // 4. sw_scatter_sort + sw_overflow_sort
      pass.setPipeline(p.sw_scatter_sort);
      pass.setBindGroup(0, b.scatter);
      pass.dispatchWorkgroups(nPartWg, 1, 1);

      pass.setPipeline(p.sw_overflow_sort);
      pass.setBindGroup(0, b.ovf);
      pass.dispatchWorkgroups(nOvfWg, 1, 1);

      // 5. sw_cell_reduce_p2g_react (indirect active-cell dispatch, wg=32)
      pass.setPipeline(p.sw_cell_reduce_p2g_react);
      pass.setBindGroup(0, b.cellRed);
      pass.dispatchWorkgroupsIndirect(activeMetaBuf, 0);

      // 5b. sw_cell_face_react (per-active-cell symmetric intra + 6-neighbor contact reaction, wg=64)
      pass.setPipeline(p.sw_cell_face_react);
      pass.setBindGroup(0, b.cellFace);
      pass.dispatchWorkgroups(nFaceWg, 1, 1);

      // 6. sw_node_collect (4x4x4 -> 8x8x8)
      pass.setPipeline(p.sw_node_collect);
      pass.setBindGroup(0, b.nodeCol);
      pass.dispatchWorkgroups(nGrid3dWg, nGrid3dWg, nGrid3dWg);

      // 7. sw_grid_update_thermal (4x4x4 -> 8x8x8)
      pass.setPipeline(p.sw_grid_update_thermal);
      pass.setBindGroup(0, b.gridUpd);
      pass.dispatchWorkgroups(nGrid3dWg, nGrid3dWg, nGrid3dWg);

      // 8. sw_g2p_chem_update
      pass.setPipeline(p.sw_g2p_chem_update);
      pass.setBindGroup(0, b.g2p);
      pass.dispatchWorkgroups(nPartWg, 1, 1);
    }

    if (includeTelemetry) {
      pass.setPipeline(p.sw_telemetry_reduce);
      pass.setBindGroup(0, b.tele);
      pass.dispatchWorkgroups(1, 1, 1);
    }
  }

  /**
   * Encode `substeps` of reacting sodium-water physics into an existing
   * `GPUCommandEncoder` inside ONE compute pass (0 fences, 0 buffer allocations).
   */
  function encodeStep(encoder, substeps = state.substeps, opts = {}) {
    if (state.disposed) throw new Error('[ulg2-sw] Engine has been disposed');
    const nSub = Math.max(0, Math.trunc(Number(substeps)));
    const includeTelemetry = Boolean(opts.includeTelemetry);
    const copyTelemetry = Boolean(opts.copyTelemetry) && !telemetryInFlightPromise;
    if (nSub === 0 && !includeTelemetry) {
      return { simTimeS: state.simTimeS, totalSubsteps: state.totalSubsteps, telemetryCopied: false };
    }
    flushParams();
    const pass = encoder.beginComputePass({ label: 'sw-step-pass' });
    encodeSubstepsIntoPass(pass, nSub, includeTelemetry);
    pass.end();
    if (copyTelemetry && includeTelemetry) {
      encoder.copyBufferToBuffer(telemetryBuf, 0, telemetryReadBuf, 0, SW_CONSTANTS.TELEMETRY_BYTES);
    }
    state.simTimeS += nSub * state.dt;
    state.totalSubsteps += nSub;
    state.stepCount += 1;
    state.computePassesEncoded += 1;
    return {
      simTimeS: state.simTimeS,
      totalSubsteps: state.totalSubsteps,
      telemetryCopied: copyTelemetry && includeTelemetry,
    };
  }

  /**
   * Execute `nSteps * substeps` in a single batched command encoder & single
   * compute pass (0 inner-loop GPU fences, 0 per-frame allocations, <= 1 uniform upload).
   */
  async function stepBurst(nSteps = 1, substeps = state.substeps, opts = {}) {
    if (state.disposed) throw new Error('[ulg2-sw] Engine has been disposed');
    const steps = Math.max(1, Math.trunc(Number(nSteps)));
    const nSub = Math.max(1, Math.trunc(Number(substeps)));
    const totalSub = steps * nSub;
    const includeTelemetry = Boolean(opts.includeTelemetry);
    const waitCompletion = opts.waitCompletion !== false;

    flushParams();
    const encoder = device.createCommandEncoder({ label: 'sw-burst-enc' });
    const pass = encoder.beginComputePass({ label: 'sw-burst-pass' });
    encodeSubstepsIntoPass(pass, totalSub, includeTelemetry);
    pass.end();
    device.queue.submit([encoder.finish()]);

    state.simTimeS += totalSub * state.dt;
    state.totalSubsteps += totalSub;
    state.stepCount += steps;
    state.computePassesEncoded += 1;

    if (waitCompletion && typeof device.queue.onSubmittedWorkDone === 'function') {
      await device.queue.onSubmittedWorkDone();
    }
    return {
      simTimeS: state.simTimeS,
      totalSubsteps: state.totalSubsteps,
      steps,
      substepsPerStep: nSub,
    };
  }

  async function drain() {
    if (state.disposed) return;
    if (typeof device.queue.onSubmittedWorkDone === 'function') {
      await device.queue.onSubmittedWorkDone();
    }
  }

  /**
   * Read ONLY the 64-byte GPU-reduced telemetry buffer (never reads back `p_soa`).
   * Safe to invoke periodically from interactive UI at 5-10 Hz.
   */
  async function readTelemetry({ alreadyCopied = false, waitIfInFlight = false, runReduce } = {}) {
    if (state.disposed) return lastTelemetry;
    if (telemetryInFlightPromise) {
      if (!waitIfInFlight) {
        return lastTelemetry;
      }
      while (telemetryInFlightPromise) {
        try {
          await telemetryInFlightPromise;
        } catch (_ignore) {
          // Prior readback was cancelled by dispose/reset
        }
        if (state.disposed) return lastTelemetry;
      }
    }
    const epoch = telemetryEpoch;
    const runPromise = (async () => {
      const shouldRunReduce = runReduce !== false && !alreadyCopied;
      if (!alreadyCopied) {
        flushParams();
        const encoder = device.createCommandEncoder({ label: 'sw-tele-enc' });
        if (shouldRunReduce) {
          const pass = encoder.beginComputePass({ label: 'sw-tele-pass' });
          pass.setPipeline(activeBundle.pipes.sw_telemetry_reduce);
          pass.setBindGroup(0, activeBundle.bindGroups.tele);
          pass.dispatchWorkgroups(1, 1, 1);
          pass.end();
        }
        encoder.copyBufferToBuffer(telemetryBuf, 0, telemetryReadBuf, 0, SW_CONSTANTS.TELEMETRY_BYTES);
        device.queue.submit([encoder.finish()]);
      }
      let mapped = false;
      try {
        await telemetryReadBuf.mapAsync(MAP_MODE_READ, 0, SW_CONSTANTS.TELEMETRY_BYTES);
        mapped = true;
        if (state.disposed) {
          return lastTelemetry;
        }
        const copy = telemetryReadBuf.getMappedRange(0, SW_CONSTANTS.TELEMETRY_BYTES).slice(0);
        telemetryReadBuf.unmap();
        mapped = false;
        if (state.disposed || epoch !== telemetryEpoch) {
          return lastTelemetry;
        }
        state.telemetryReadbacks += 1;
        const unpacked = unpackTelemetryBuffer(copy, initialStats);
        lastTelemetry = {
          ...unpacked,
          simTimeS: state.simTimeS,
          totalSubsteps: state.totalSubsteps,
          pSoaReadbacks: state.pSoaReadbacks,
        };
        return lastTelemetry;
      } catch (err) {
        if (state.disposed || epoch !== telemetryEpoch) {
          return lastTelemetry;
        }
        throw err;
      } finally {
        if (mapped && !state.disposed) {
          try {
            telemetryReadBuf.unmap();
          } catch (_ignore) {
            // Buffer may already be unmapped or destroyed
          }
        }
      }
    })();
    telemetryInFlightPromise = runPromise;
    try {
      return await runPromise;
    } finally {
      if (telemetryInFlightPromise === runPromise) {
        telemetryInFlightPromise = null;
      }
    }
  }

  /**
   * Benchmark & scientific-checkpoint-only full SoA readback + f64 conservation
   * + SHA-256 bitwise determinism digest. NEVER called by the interactive 3D app.
   */
  async function readbackConservationAndHash(opts = {}) {
    if (state.disposed) throw new Error('[ulg2-sw] Engine has been disposed');
    while (telemetryInFlightPromise) {
      try {
        await telemetryInFlightPromise;
      } catch (_ignore) {
        // Ignore prior cancelled telemetry read
      }
      if (state.disposed) throw new Error('[ulg2-sw] Engine has been disposed');
    }
    const computeSha256 = opts.computeSha256 !== false;
    const soaBytes = SW_CONSTANTS.SOA_BYTES_PER_PARTICLE * cap;
    const stagingSoa = device.createBuffer({
      size: soaBytes,
      usage: GPU_USAGE.MAP_READ | GPU_USAGE.COPY_DST,
      label: 'sw-bench-soa-read',
    });
    const stagingMeta = device.createBuffer({
      size: 16,
      usage: GPU_USAGE.MAP_READ | GPU_USAGE.COPY_DST,
      label: 'sw-bench-meta-read',
    });
    let releaseTelemetryLock;
    const lockPromise = new Promise((resolve) => {
      releaseTelemetryLock = resolve;
    });
    telemetryInFlightPromise = lockPromise;
    let teleMapped = false;
    try {
      flushParams();
      const encoder = device.createCommandEncoder({ label: 'sw-bench-read-enc' });
      const pass = encoder.beginComputePass({ label: 'sw-bench-tele-pass' });
      pass.setPipeline(activeBundle.pipes.sw_telemetry_reduce);
      pass.setBindGroup(0, activeBundle.bindGroups.tele);
      pass.dispatchWorkgroups(1, 1, 1);
      pass.end();
      encoder.copyBufferToBuffer(pSoaBuf, 0, stagingSoa, 0, soaBytes);
      encoder.copyBufferToBuffer(activeMetaBuf, 0, stagingMeta, 0, 16);
      encoder.copyBufferToBuffer(telemetryBuf, 0, telemetryReadBuf, 0, SW_CONSTANTS.TELEMETRY_BYTES);
      device.queue.submit([encoder.finish()]);

      await Promise.all([
        stagingSoa.mapAsync(MAP_MODE_READ, 0, soaBytes),
        stagingMeta.mapAsync(MAP_MODE_READ, 0, 16),
        telemetryReadBuf.mapAsync(MAP_MODE_READ, 0, SW_CONSTANTS.TELEMETRY_BYTES).then(() => {
          teleMapped = true;
        }),
      ]);

      if (state.disposed) {
        throw new Error('[ulg2-sw] Engine has been disposed');
      }

      const soaCopy = stagingSoa.getMappedRange(0, soaBytes).slice(0);
      const metaCopy = stagingMeta.getMappedRange(0, 16).slice(0);
      const teleCopy = telemetryReadBuf.getMappedRange(0, SW_CONSTANTS.TELEMETRY_BYTES).slice(0);

      stagingSoa.unmap();
      stagingMeta.unmap();
      telemetryReadBuf.unmap();
      teleMapped = false;

      state.pSoaReadbacks += 1;
      state.telemetryReadbacks += 1;

      const soaF32 = new Float32Array(soaCopy);
      const metaU32 = new Uint32Array(metaCopy);
      const hostStats = analyzeSodiumWaterSoa(cap, soaF32);
      const gpuTele = unpackTelemetryBuffer(teleCopy, initialStats);
      const sha256 = computeSha256 ? await computeSha256Hex(new Uint8Array(soaCopy)) : null;

      let relMassErr = 0.0;
      let relElemNaErr = 0.0;
      let relElemHErr = 0.0;
      let relElemOErr = 0.0;
      if (initialStats && initialStats.mTot > 0) {
        relMassErr = Math.abs(hostStats.mSpeciesSum - initialStats.mTot) / initialStats.mTot;
        relElemNaErr = Math.abs(hostStats.elemNa - initialStats.elemNa) / initialStats.elemNa;
        relElemHErr = Math.abs(hostStats.elemH - initialStats.elemH) / initialStats.elemH;
        relElemOErr = Math.abs(hostStats.elemO - initialStats.elemO) / initialStats.elemO;
      }

      return {
        simTimeS: state.simTimeS,
        totalSubsteps: state.totalSubsteps,
        activeCells: metaU32[0],
        overflowFlag: metaU32[3],
        host: {
          ...hostStats,
          relMassErr,
          relElemNaErr,
          relElemHErr,
          relElemOErr,
        },
        gpu: gpuTele,
        sha256,
      };
    } finally {
      if (teleMapped && !state.disposed) {
        try {
          telemetryReadBuf.unmap();
        } catch (_ignore) {
          // Ignore unmap cleanup failure
        }
      }
      if (telemetryInFlightPromise === lockPromise) {
        telemetryInFlightPromise = null;
      }
      releaseTelemetryLock();
      try {
        stagingSoa.destroy();
      } catch (_ignore) {
        // Ignore cleanup failure
      }
      try {
        stagingMeta.destroy();
      } catch (_ignore) {
        // Ignore cleanup failure
      }
    }
  }

  /**
   * Live `.esk -> ulg_sodium_water_emitter.wasm -> WGSL` recompile & fail-closed
   * atomic compute-pipeline hot-swap (preserves prior working pipelines on error).
   */
  async function recompileEskSource(eskSource, nextPrecision = state.precision) {
    return enqueuePipelineOp(async () => {
      if (state.disposed) {
        return { ok: false, error: 'Engine has been disposed' };
      }
      const targetPrec = nextPrecision === 'sf64' ? 'sf64' : 'f32';
      const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
      try {
        validateEskSourcePreWasm(eskSource);
        const mod = await ensureEmitterModule();
        if (state.disposed) {
          return { ok: false, precision: state.precision, error: 'Engine has been disposed' };
        }
        const compiled = compileEskWithWasm(mod, eskSource, targetPrec);
        const nextBundle = await buildAndValidatePipelinesUnlocked(compiled.wgsl);
        if (state.disposed) {
          return { ok: false, precision: state.precision, error: 'Engine has been disposed' };
        }
        // Atomic hot-swap only after all 11 modules & pipelines validate cleanly
        activeBundle = nextBundle;
        state.precision = targetPrec;
        const totalMs = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;
        return {
          ok: true,
          precision: targetPrec,
          compileMs: compiled.compileMs,
          pipelineMs: nextBundle.pipelineMs,
          totalMs,
          wgslBytes: compiled.wgslBytes,
          wgslHash: compiled.wgslHash,
          abiVersion: compiled.abiVersion,
        };
      } catch (err) {
        return {
          ok: false,
          precision: state.precision,
          error: String(err && err.message ? err.message : err),
          totalMs: (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0,
        };
      }
    });
  }

  /**
   * Hot-swap pre-emitted WGSL directly (e.g., switching prebuilt `f32` <-> `sf64`
   * without waiting for WASM compile) with full fail-closed validation.
   */
  async function swapWgslSource(wgslSource, nextPrecision = state.precision) {
    return enqueuePipelineOp(async () => {
      if (state.disposed) {
        return { ok: false, error: 'Engine has been disposed' };
      }
      const targetPrec = nextPrecision === 'sf64' ? 'sf64' : 'f32';
      try {
        const nextBundle = await buildAndValidatePipelinesUnlocked(wgslSource);
        if (state.disposed) {
          return { ok: false, precision: state.precision, error: 'Engine has been disposed' };
        }
        activeBundle = nextBundle;
        state.precision = targetPrec;
        return {
          ok: true,
          precision: targetPrec,
          pipelineMs: nextBundle.pipelineMs,
          wgslBytes: nextBundle.wgslBytes,
          wgslHash: nextBundle.wgslHash,
        };
      } catch (err) {
        return {
          ok: false,
          precision: state.precision,
          error: String(err && err.message ? err.message : err),
        };
      }
    });
  }

  function dispose() {
    if (state.disposed) return;
    state.disposed = true;
    telemetryEpoch += 1;
    try {
      telemetryReadBuf.unmap();
    } catch (_ignore) {
      // Buffer may not be mapped
    }
    for (const buf of ownedBuffers) {
      try {
        buf.destroy();
      } catch (_ignore) {
        // Ignore already-destroyed buffers
      }
    }
    ownedBuffers.length = 0;
    activeBundle = null;
  }

  return {
    schema: SODIUM_WATER_GPU_ENGINE_SCHEMA,
    cap,
    getParticleSoaBuffer: () => pSoaBuf,
    getParamsBuffer: () => paramsBuf,
    getTelemetryBuffer: () => telemetryBuf,
    getInitialStats: () => initialStats,
    getLastTelemetry: () => lastTelemetry,
    getParams: () => ({
      dt: state.dt,
      substeps: state.substeps,
      reactionRateScale: state.reactionRateScale,
      thermalCondScale: state.thermalCondScale,
      flags: state.flags,
      gravityY: state.gravityY,
      drag: state.drag,
      precision: state.precision,
    }),
    setParams,
    reset,
    encodeStep,
    stepBurst,
    drain,
    readTelemetry,
    readbackConservationAndHash,
    recompileEskSource,
    swapWgslSource,
    getStats: () => ({
      schema: SODIUM_WATER_GPU_ENGINE_SCHEMA,
      cap: state.cap,
      nWater,
      nSodium,
      precision: state.precision,
      gn: state.gn,
      nGrid: state.nGrid,
      maxActive: state.maxActive,
      maxBufferBytes,
      maxBufferMiB: +(maxBufferBytes / (1024 * 1024)).toFixed(2),
      totalGpuBytes,
      totalGpuMiB: +(totalGpuBytes / (1024 * 1024)).toFixed(2),
      simTimeS: state.simTimeS,
      totalSubsteps: state.totalSubsteps,
      stepCount: state.stepCount,
      computePassesEncoded: state.computePassesEncoded,
      innerLoopFences: state.innerLoopFences,
      perFrameAllocations: state.perFrameAllocations,
      paramUploads: state.paramUploads,
      pSoaReadbacks: state.pSoaReadbacks,
      telemetryReadbacks: state.telemetryReadbacks,
      activeWgslHash: activeBundle ? activeBundle.wgslHash : null,
      disposed: state.disposed,
    }),
    dispose,
  };
}
