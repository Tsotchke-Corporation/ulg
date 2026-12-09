/**
 * @file canonicalMpmEngine.js
 * @brief ULG 2.0 Unified Canonical Eshkol Continuum Engine Facade.
 *
 * Collapses the split MLS-MPM dispatch paths (`unifiedMlsMpmContinuumGpu.js`
 * + Studio `sphMlsMpmGpuStep.js`) behind ONE canonical ADR-0003 `SSE1`/`SST1`
 * Eshkol-compiled runtime with:
 *   - Live browser WASM `.esk` dynamic law compilation (`ulg_mpm_emitter.wasm`)
 *     cached by source key
 *   - Unified `f32` fast + 53-bit IEEE-754 `sf64` exact tiers
 *   - Conservative Representative Sampling (`repWeight >= 1.0`)
 *   - Zero-readback Sparse-Brick `webgpu-marching-cubes` passthrough
 *   - Native PeerCompute `GPUHubManager` & `UnifiedLawGraph` registration
 */

import { createSse1EshkolMpmOperator, createPeerComputeSse1MpmStage } from './ironIceQuenchEshkolGpu.js';
import { createUnifiedMlsMpmEshkolV2Operator, createPeerComputeEshkolMpmStage } from './unifiedMlsMpmEshkolV2Gpu.js';

const wgslCache = new Map();

/**
 * Compile Eshkol `.esk` constitutive/thermodynamic law source live via WASM
 * with deterministic caching across targets (`sse1` | `standalone`) and
 * precisions (`f32` | `sf64`). Throws fail-closed on forbidden GPU ops.
 */
export function compileEskLawModule(emitterMod, eskSource, {
  target = 'sse1',
  precision = 'f32'
} = {}) {
  if (!emitterMod || typeof emitterMod.ccall !== 'function') {
    throw new TypeError('[ulg2-canonical-mpm] Expected initialized ulg_mpm_emitter WASM module');
  }
  if (typeof eskSource !== 'string' || eskSource.trim().length === 0) {
    throw new TypeError('[ulg2-canonical-mpm] Non-empty .esk source is required');
  }
  const useSf64 = precision === 'sf64' ? 1 : 0;
  const fnName = target === 'standalone'
    ? 'eshkol_mpm_compile_esk_to_wgsl_alloc'
    : 'eshkol_mpm_compile_esk_to_sse1_wgsl_alloc';
  const cacheKey = `${fnName}:${useSf64}:${eskSource}`;
  const cached = wgslCache.get(cacheKey);
  if (cached) return cached;

  const ptr = emitterMod.ccall(fnName, 'number', ['string', 'number'], [eskSource, useSf64]);
  if (!ptr) {
    throw new Error(`[ulg2-canonical-mpm] Fail-closed .esk compilation rejected (${fnName}, sf64=${useSf64})`);
  }
  let wgsl;
  try {
    wgsl = emitterMod.UTF8ToString(ptr);
  } finally {
    emitterMod._free(ptr);
  }
  wgslCache.set(cacheKey, wgsl);
  return wgsl;
}

/**
 * Create ONE canonical Eshkol-compiled MLS-MPM operator compatible with BOTH
 * ADR-0003 `UnifiedLawGraph` (`CANONICAL_SS_EPOCH`) and PeerCompute `GPUHubManager`.
 */
export function createCanonicalEshkolMpmOperator(world, options = {}) {
  const mode = options.mode === 'standalone' ? 'standalone' : 'sse1';
  const wgslSource = options.wgslSource
    || (options.emitterMod && options.eskSource
      ? compileEskLawModule(options.emitterMod, options.eskSource, {
          target: mode,
          precision: options.precision === 'sf64' ? 'sf64' : 'f32'
        })
      : null);
  if (!wgslSource) {
    throw new TypeError('[ulg2-canonical-mpm] Supply either wgslSource or { emitterMod, eskSource }');
  }
  if (mode === 'standalone') {
    if (options.repWeight !== undefined && Number(options.repWeight) > 1.0) {
      throw new RangeError('[ulg2-canonical-mpm] standalone mode does not support repWeight > 1; use mode="sse1"');
    }
    return options.hub
      ? createPeerComputeEshkolMpmStage({ hub: options.hub, world, wgslSource, options }).operator
      : createUnifiedMlsMpmEshkolV2Operator(world, { ...options, wgslSource });
  }
  return options.hub
    ? createPeerComputeSse1MpmStage({ hub: options.hub, world, wgslSource, options }).operator
    : createSse1EshkolMpmOperator(world, { ...options, wgslSource });
}

export function clearCompiledEskCache() {
  wgslCache.clear();
}
