/**
 * @file browserStackBridge.js
 * @brief Clean ES6 browser & Node.js bridge unifying all 5 Tsotchke stack pillars:
 *   1. MoonLab quantum simulator (`@tsotchkecorp/moonlab` / sibling
 *      `moonlab/bindings/javascript/packages/core/dist/index.mjs`; once
 *      `tsotchke/moonlab#51` merges, pair with `@tsotchkecorp/moonlab/peercompute`)
 *   2. `@tsotchke/tensorcore-webgpu` v0.2.0
 *      (`/Users/tyr/Desktop/tensorcore/bindings/webgpu/src/tensorcore_webgpu.js`)
 *   3. ULG's zero-LLVM Eshkol MPM emitter WASM (`../generated/ulg_mpm_emitter.mjs`)
 *   4. SbNN C11 FNO + TorqueNet + LLG conservation-gated surrogate WASM
 *      (`../generated/sbnn_surrogate.mjs`)
 *   5. `libirrep` C11 SO(3)/O(3) Clebsch-Gordan, Wigner-3j/d, spherical harmonics,
 *      quaternions, and point-group character-table WASM (`../generated/libirrep_core.mjs`)
 *
 * Provides exact 128-byte (32-float) `packUnifiedMatRowFloat32(closure)` matching
 * `UlgUnifiedMatRow` (`ulg_material_abi.h`) and `UNIFIED_MAT_ROW_WGSL`
 * (`src/runtime/unified/unifiedAbi.js`), plus `generateEskClosureFromQuantumMaterial(closure)`
 * and live `.esk` -> WGSL compilation through `ulg_mpm_emitter.wasm`.
 */

export const UNIFIED_MAT_ROW_FLOATS = 32;
export const UNIFIED_MAT_ROW_BYTES = 128;

export const LIBIRREP_POINT_GROUPS = Object.freeze({
  C4v: 0,
  D6: 1,
  C3v: 2,
  D3: 3,
  Td: 4,
  Oh: 5,
  O: 6,
});

const resolveSiblingModuleUrl = (relPath) => new URL(relPath, import.meta.url).href;

export const DEFAULT_STACK_MODULE_URLS = Object.freeze({
  moonlab: resolveSiblingModuleUrl(
    '../../../moonlab/bindings/javascript/packages/core/dist/index.mjs'
  ),
  tensorcoreWebgpu: resolveSiblingModuleUrl(
    '../../../../../tensorcore/bindings/webgpu/src/tensorcore_webgpu.js'
  ),
  ulgMpmEmitter: new URL(
    '../generated/ulg_mpm_emitter.mjs',
    import.meta.url
  ).href,
  sbnnSurrogate: new URL(
    '../generated/sbnn_surrogate.mjs',
    import.meta.url
  ).href,
  libirrepCore: new URL(
    '../generated/libirrep_core.mjs',
    import.meta.url
  ).href,
});

/* Exact CODATA 2018 SI physical constants synchronized with ulg_quantum_materials_bridge.c */
const ULG_QE_C       = 1.602176634e-19;
const ULG_H_JS       = 6.62607015e-34;
const ULG_HBAR_JS    = 1.054571817646e-34;
const ULG_EV_TO_K    = 11604.51812155008;
const ULG_LORENZ_NUM = 2.44300455e-8;
const ULG_PHI0_WB    = 2.067833848e-15;

function clamp(x, lo, hi) {
  return x < lo ? lo : (x > hi ? hi : x);
}

function assertFinite(name, value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new RangeError(`[browserStackBridge] Non-finite value for ${name}: ${value}`);
  }
  return value;
}

/**
 * Default correlated-material specification matching `ulg_quantum_material_spec_default()`
 * in `ulg_material_abi.h`.
 */
export function defaultQuantumMaterialSpec(overrides = {}) {
  return {
    hubbardUEv: 1.2,
    hoppingTEv: 1.0,
    invTempBetaInvEv: 20.0,
    nMatsubara: 64,
    dmftMaxIters: 80,
    qwzMassM: -1.0,
    pairingDeltaEv: 0.05,
    bzNkGrid: 32,
    kaneMeleTEv: 1.0,
    kaneMeleLambdaSoEv: 0.2,
    kaneMeleLambdaREv: 0.05,
    kaneMeleLambdaVEv: 0.1,
    z2NkGrid: 12,
    rho0KgM3: 8960.0,
    bulkModulusBarePa: 1.40e11,
    shearModulusBarePa: 4.80e10,
    yieldBarePa: 2.20e8,
    tMeltK: 1358.0,
    tBoilK: 2835.0,
    cpBareJKgK: 385.0,
    kThBareWMK: 35.0,
    dhFusJKg: 2.05e5,
    dhVapJKg: 4.73e6,
    alphaThInvK: 1.65e-5,
    molarMassKgMol: 0.063546,
    sigmaEBareSM: 2.5e7,
    nAtomM3: 8.49e28,
    latticeConstM: 3.61e-10,
    ...overrides,
  };
}

/**
 * Compute continuum physical material properties from a quantum material closure
 * (synchronized equation-for-equation with `ulg_qm_derive_correlated_material` in C11).
 */
export function resolveClosureMaterialFields(closure) {
  if (!closure || typeof closure !== 'object') {
    throw new TypeError('[browserStackBridge] closure object is required');
  }

  /* Fast path: caller passed pre-structured UnifiedMatRow lanes directly */
  if (closure.mech && closure.thermo && closure.phase && closure.em && closure.pbr0 && closure.pbr1) {
    return {
      mech: closure.mech,
      thermo: closure.thermo,
      phase: closure.phase,
      em: closure.em,
      nuc: closure.nuc || [0, 0, 0, 0],
      nuc2: closure.nuc2 || [0, 0, 0, 8.49e28],
      pbr0: closure.pbr0,
      pbr1: closure.pbr1,
    };
  }

  const spec = defaultQuantumMaterialSpec(closure.spec || {});
  const Zraw = closure.dmftQuasiparticleZ ?? closure.quasiparticleWeightZ ?? closure.Z;
  assertFinite('dmftQuasiparticleZ', Zraw);
  const Z = clamp(Zraw, 0.0, 1.0);

  const hubbardU = assertFinite('hubbardUEv', closure.hubbardUEv ?? spec.hubbardUEv);
  const hoppingT = assertFinite('hoppingTEv', closure.hoppingTEv ?? spec.hoppingTEv);
  const halfBandwidthD = assertFinite('halfBandwidthD', closure.halfBandwidthD ?? (2.0 * hoppingT));
  if (halfBandwidthD <= 0.0) {
    throw new RangeError(`[browserStackBridge] halfBandwidthD must be > 0 (got ${halfBandwidthD})`);
  }
  const beta = assertFinite('invTempBetaInvEv', closure.invTempBetaInvEv ?? spec.invTempBetaInvEv);
  const isMott = Boolean(
    closure.dmftIsMottInsulator ?? closure.isMottInsulator ?? (Z < 0.15)
  );
  const dosFermi = assertFinite(
    'dmftSpectralDosFermi',
    closure.dmftSpectralDosFermi ?? closure.spectralDosFermi ?? (Z / (Math.PI * halfBandwidthD))
  );
  const mottGapEv = assertFinite(
    'dmftSpectralGapEv',
    closure.dmftSpectralGapEv ?? Math.max(0.0, hubbardU - 2.0 * halfBandwidthD * Math.sqrt(Z))
  );

  const chernInt = Math.round(
    assertFinite('qwzChernInt', closure.qwzChernInt ?? closure.chernNumber ?? 0)
  );
  const z2Val = closure.z2Invariant ?? -1;
  const dsGeomEv = assertFinite(
    'superfluidWeightGeomEv',
    closure.superfluidWeightGeomEv ?? closure.superfluidWeightGeom ?? 0.0
  );
  const pairingDeltaEv = assertFinite('pairingDeltaEv', closure.pairingDeltaEv ?? spec.pairingDeltaEv);

  const tempK = clamp(ULG_EV_TO_K / beta, 1.0, 1.0e5);
  const uRatio = hubbardU / (hubbardU + 2.0 * halfBandwidthD + 1e-12);

  const kEff = spec.bulkModulusBarePa * (1.0 + 0.15 * (1.0 - Z) * uRatio);
  const gEff = spec.shearModulusBarePa * (1.0 + 0.08 * (1.0 - Z) * uRatio);
  const syEff = spec.yieldBarePa * (1.0 + 0.20 * (1.0 - Z) * uRatio);

  const dosNorm = clamp(Math.PI * halfBandwidthD * dosFermi, 0.02, 2.0);
  const edgeSigma = Math.abs(chernInt) * (ULG_QE_C * ULG_QE_C / ULG_H_JS) / spec.latticeConstM;
  let sigmaE;
  if (!isMott) {
    sigmaE = spec.sigmaEBareSM * Z * dosNorm + 1e-4 * edgeSigma;
  } else {
    const arrhenius = Math.exp(-0.5 * mottGapEv * beta);
    sigmaE = spec.sigmaEBareSM * Math.max(1e-10, arrhenius) + 1e-4 * edgeSigma;
  }
  sigmaE = clamp(sigmaE, 1e-6, 1e9);

  const scSupp = isMott ? clamp(Z / 0.15, 0.0, 1.0) : 1.0;
  const dsEffEv = dsGeomEv * scSupp;
  const tcScK = clamp((Math.PI / 8.0) * dsEffEv * ULG_EV_TO_K, 0.0, 450.0);

  let bC2T = 0.0;
  let jC0Am2 = 0.0;
  if (tcScK > 1e-3 && pairingDeltaEv > 0.0) {
    let xi0 = spec.latticeConstM * Math.sqrt(halfBandwidthD / Math.max(pairingDeltaEv, 1e-4));
    xi0 = Math.max(xi0, 2.0 * spec.latticeConstM);
    bC2T = clamp(ULG_PHI0_WB / (2.0 * Math.PI * xi0 * xi0), 0.0, 250.0);
    const dsJ = dsEffEv * ULG_QE_C;
    jC0Am2 = clamp(
      (ULG_QE_C * dsJ) / (ULG_HBAR_JS * spec.latticeConstM * spec.latticeConstM) * 1e-4,
      0.0,
      1.0e13
    );
  }

  const sommerfeldBoost = 1.0 + 0.08 * (1.0 / Math.max(Z, 0.15) - 1.0) * (isMott ? 0.0 : 1.0);
  const cpEff = clamp(spec.cpBareJKgK * sommerfeldBoost, 120.0, 2.0e4);
  const kThElec = ULG_LORENZ_NUM * tempK * sigmaE * 1e-2;
  const kThEff = clamp(spec.kThBareWMK + kThElec, 0.1, 5000.0);

  const metallic = clamp(isMott ? (0.05 + 0.4 * Z) : (0.35 + 0.65 * Z), 0.0, 1.0);
  const roughness = clamp(isMott ? 0.58 : (0.18 + 0.25 * (1.0 - Z)), 0.08, 0.92);
  const topoTint = (chernInt !== 0 || z2Val === 1) ? 0.18 : 0.0;

  return {
    mech: [spec.rho0KgM3, kEff, gEff, syEff],
    thermo: [spec.tMeltK, spec.tBoilK, cpEff, kThEff],
    phase: [spec.dhFusJKg, spec.dhVapJKg, spec.alphaThInvK, spec.molarMassKgMol],
    em: [sigmaE, tcScK, bC2T, jC0Am2],
    nuc: [0.0, 0.0, 0.0, 0.0],
    nuc2: [0.0, 0.0, 0.0, spec.nAtomM3],
    pbr0: [
      isMott ? 0.24 : (0.62 - topoTint),
      isMott ? 0.20 : (0.66 + 0.5 * topoTint),
      isMott ? 0.28 : (0.72 + topoTint),
      metallic,
    ],
    pbr1: [
      0.04 + 0.65 * metallic,
      0.04 + 0.68 * metallic,
      0.04 + 0.72 * metallic,
      roughness,
    ],
  };
}

/**
 * Pack a quantum material closure into ULG's exact 32-float / 128-byte
 * `UnifiedMatRow` Float32Array matching `UlgUnifiedMatRow` (`ulg_material_abi.h`)
 * and `UNIFIED_MAT_ROW_WGSL` (`src/runtime/unified/unifiedAbi.js`).
 *
 * Fail-closed: throws RangeError if any packed float is non-finite.
 */
export function packUnifiedMatRowFloat32(closure) {
  const fields = resolveClosureMaterialFields(closure);
  const lanes = [
    fields.mech,
    fields.thermo,
    fields.phase,
    fields.em,
    fields.nuc,
    fields.nuc2,
    fields.pbr0,
    fields.pbr1,
  ];
  const out = new Float32Array(UNIFIED_MAT_ROW_FLOATS);
  for (let g = 0; g < 8; g++) {
    const vec = lanes[g];
    if (!vec || vec.length !== 4) {
      throw new RangeError(`[browserStackBridge] Lane ${g} must have length 4`);
    }
    for (let k = 0; k < 4; k++) {
      const v = assertFinite(`UnifiedMatRow[${g * 4 + k}]`, Number(vec[k]));
      out[g * 4 + k] = v;
      if (!Number.isFinite(out[g * 4 + k])) {
        throw new RangeError(`[browserStackBridge] Float32 overflow at lane ${g * 4 + k}`);
      }
    }
  }
  return out;
}

/**
 * Emit a pure, GPU-safe Eshkol `.esk` constitutive-law override string from a
 * quantum material closure. Accepted directly by `eshkol_mpm_emitter.c` and
 * `ulg_mpm_emitter.wasm` (`eshkol_mpm_compile_esk_to_wgsl_alloc`).
 */
export function generateEskClosureFromQuantumMaterial(closure) {
  if (!closure || typeof closure !== 'object') {
    throw new TypeError('[browserStackBridge] closure object is required');
  }
  const spec = defaultQuantumMaterialSpec(closure.spec || {});
  const Z = clamp(
    assertFinite('dmftQuasiparticleZ', closure.dmftQuasiparticleZ ?? closure.quasiparticleWeightZ ?? 1.0),
    0.0,
    1.0
  );
  const hubbardU = assertFinite('hubbardUEv', closure.hubbardUEv ?? spec.hubbardUEv);
  const hoppingT = assertFinite('hoppingTEv', closure.hoppingTEv ?? spec.hoppingTEv);
  const D = assertFinite('halfBandwidthD', closure.halfBandwidthD ?? (2.0 * hoppingT));
  if (D <= 0.0) {
    throw new RangeError(`[browserStackBridge] halfBandwidthD must be > 0 (got ${D})`);
  }
  const isMott = Boolean(closure.dmftIsMottInsulator ?? closure.isMottInsulator ?? (Z < 0.15));
  const mottGapEv = assertFinite(
    'dmftSpectralGapEv',
    closure.dmftSpectralGapEv ?? Math.max(0.0, hubbardU - 2.0 * D * Math.sqrt(Z))
  );
  const chernInt = Math.round(
    assertFinite('qwzChernInt', closure.qwzChernInt ?? closure.chernNumber ?? 0)
  );
  const dsGeomEv = assertFinite(
    'superfluidWeightGeomEv',
    closure.superfluidWeightGeomEv ?? closure.superfluidWeightGeom ?? 0.0
  );

  const uRatio = hubbardU / (hubbardU + 2.0 * D + 1e-12);
  const cCorr = 0.05 * (1.0 - Z) * uRatio;
  const cLin = 1.0 + 0.05 * (1.0 - Z) * uRatio;
  const taitGammaScale = 1.0 + 0.04 * (1.0 - Z);

  const cLinStr = cLin.toFixed(9);
  const cCorrStr = cCorr.toFixed(9);
  const taitStr = taitGammaScale.toFixed(9);

  return (
    `;; Auto-derived from MoonLab DMFT (Z=${Z.toFixed(6)}, mott=${isMott ? 1 : 0}, ` +
    `E_g=${mottGapEv.toFixed(6)} eV) + QWZ (C=${chernInt}, Ds=${dsGeomEv.toFixed(6)} eV)\n` +
    `(define (neohookean-iso-pressure J k_vol)\n` +
    `  (* k_vol (+ (* ${cLinStr} (* (- J 1.0) J))\n` +
    `              (* ${cCorrStr} (- (* J J) 1.0)))))\n\n` +
    `(define (tait-eos-pressure j_val stiffnessPa gamma)\n` +
    `  (* stiffnessPa (- (expt (/ 1.0 j_val) (* ${taitStr} gamma)) 1.0)))\n`
  );
}

/* ---- Lazy WASM & WebGPU Stack Module Loaders ---- */

let cachedEmitterPromise = null;
let cachedMoonLabPromise = null;
let cachedSbnnPromise = null;
let cachedLibirrepPromise = null;
let cachedTensorcorePromise = null;
let cachedTensorcoreInstance = null;

export async function loadUlgMpmEmitterWasm(options = {}) {
  const url = options.emitterUrl || DEFAULT_STACK_MODULE_URLS.ulgMpmEmitter;
  if (!options.emitterUrl && cachedEmitterPromise) {
    return cachedEmitterPromise;
  }
  const load = async () => {
    const imported = await import(url);
    const createModule = imported.default || imported.Module;
    if (typeof createModule !== 'function') {
      throw new Error(`[browserStackBridge] Invalid ulg_mpm_emitter module at ${url}`);
    }
    return createModule(options.moduleArg || {});
  };
  const promise = load().catch((err) => {
    if (!options.emitterUrl && cachedEmitterPromise === promise) cachedEmitterPromise = null;
    throw err;
  });
  if (!options.emitterUrl) cachedEmitterPromise = promise;
  return promise;
}

export async function loadSbnnSurrogateWasm(options = {}) {
  const url = options.sbnnUrl || DEFAULT_STACK_MODULE_URLS.sbnnSurrogate;
  if (!options.sbnnUrl && cachedSbnnPromise) {
    return cachedSbnnPromise;
  }
  const load = async () => {
    const imported = await import(url);
    const createModule = imported.default || imported.Module;
    if (typeof createModule !== 'function') {
      throw new Error(`[browserStackBridge] Invalid sbnn_surrogate module at ${url}`);
    }
    return createModule(options.sbnnModuleArg || {});
  };
  const promise = load().catch((err) => {
    if (!options.sbnnUrl && cachedSbnnPromise === promise) cachedSbnnPromise = null;
    throw err;
  });
  if (!options.sbnnUrl) cachedSbnnPromise = promise;
  return promise;
}

export async function loadLibirrepCoreWasm(options = {}) {
  const url = options.libirrepUrl || DEFAULT_STACK_MODULE_URLS.libirrepCore;
  if (!options.libirrepUrl && cachedLibirrepPromise) {
    return cachedLibirrepPromise;
  }
  const load = async () => {
    const imported = await import(url);
    const createModule = imported.default || imported.Module;
    if (typeof createModule !== 'function') {
      throw new Error(`[browserStackBridge] Invalid libirrep_core module at ${url}`);
    }
    return createModule(options.libirrepModuleArg || {});
  };
  const promise = load().catch((err) => {
    if (!options.libirrepUrl && cachedLibirrepPromise === promise) cachedLibirrepPromise = null;
    throw err;
  });
  if (!options.libirrepUrl) cachedLibirrepPromise = promise;
  return promise;
}

export async function loadMoonLabWasm(options = {}) {
  const url = options.moonlabUrl || DEFAULT_STACK_MODULE_URLS.moonlab;
  if (!options.moonlabUrl && cachedMoonLabPromise) {
    return cachedMoonLabPromise;
  }
  const load = async () => {
    const mod = await import(url);
    if (typeof mod.preload === 'function') {
      await mod.preload(options.moonlabLoadOptions);
    }
    return mod;
  };
  const promise = load().catch((err) => {
    if (!options.moonlabUrl && cachedMoonLabPromise === promise) cachedMoonLabPromise = null;
    throw err;
  });
  if (!options.moonlabUrl) cachedMoonLabPromise = promise;
  return promise;
}

export async function loadTensorCoreWebGPU(options = {}) {
  const url = options.tensorcoreUrl || DEFAULT_STACK_MODULE_URLS.tensorcoreWebgpu;
  const useDefaultCache =
    !options.tensorcoreUrl &&
    options.powerPreference === undefined &&
    options.fallbackToCpu === undefined;
  if (useDefaultCache && cachedTensorcorePromise) {
    return cachedTensorcorePromise;
  }
  const load = async () => {
    const mod = await import(url);
    if (!mod.TensorCoreWebGPU || typeof mod.TensorCoreWebGPU.create !== 'function') {
      throw new Error(`[browserStackBridge] Invalid tensorcore-webgpu module at ${url}`);
    }
    const inst = await mod.TensorCoreWebGPU.create({
      powerPreference: options.powerPreference || 'high-performance',
      fallbackToCpu: options.fallbackToCpu !== false,
    });
    if (useDefaultCache) {
      cachedTensorcoreInstance = inst;
    }
    return inst;
  };
  const promise = load().catch((err) => {
    if (useDefaultCache && cachedTensorcorePromise === promise) {
      cachedTensorcorePromise = null;
      cachedTensorcoreInstance = null;
    }
    throw err;
  });
  if (useDefaultCache) {
    cachedTensorcorePromise = promise;
  }
  return promise;
}

/**
 * Compile pure Eshkol `.esk` constitutive-law source into live WebGPU WGSL
 * (or Metal MSL) using our compiled `ulg_mpm_emitter.wasm` module.
 * Frees the WASM-allocated C string immediately (zero heap leaks).
 */
export async function compileEskToWgsl(eskSource, options = {}) {
  if (typeof eskSource !== 'string' || eskSource.trim().length === 0) {
    throw new TypeError('[browserStackBridge] Non-empty eskSource string is required');
  }
  const useSf64 = options.precision === 'sf64' || options.useSf64 === true;
  const emitter = options.emitter || (await loadUlgMpmEmitterWasm(options));
  const ptr = emitter.ccall(
    'eshkol_mpm_compile_esk_to_wgsl_alloc',
    'number',
    ['string', 'number'],
    [eskSource, useSf64 ? 1 : 0]
  );
  if (!ptr) {
    throw new Error('[browserStackBridge] eshkol_mpm_emitter.wasm rejected .esk source (fail-closed)');
  }
  try {
    const wgslSource = emitter.UTF8ToString(ptr);
    return {
      eskSource,
      wgslSource,
      precision: useSf64 ? 'sf64' : 'f32',
      byteLength: wgslSource.length,
    };
  } finally {
    emitter._free(ptr);
  }
}

/**
 * Generate `.esk` constitutive laws from a quantum material closure and compile
 * them live through `ulg_mpm_emitter.wasm` into WebGPU WGSL.
 */
export async function compileQuantumClosureToWgsl(closure, options = {}) {
  const eskSource = generateEskClosureFromQuantumMaterial(closure);
  return compileEskToWgsl(eskSource, options);
}

/**
 * End-to-end browser/Node derivation using PeerCompute's bundled `moonlab.wasm`:
 * DMFT Hubbard + Peotta-Torma flat-band superfluid + QWZ Chern (+ optional Kane-Mele Z2)
 * -> exact 128-byte `Float32Array` UnifiedMatRow -> `.esk` -> optional live WGSL compilation.
 */
export async function deriveQuantumMaterialFromMoonLab(specOverrides = {}, options = {}) {
  const spec = defaultQuantumMaterialSpec(specOverrides);
  const moonlab = options.moonlab || (await loadMoonLabWasm(options));

  const dmft = await moonlab.dmftHubbardBethe(
    spec.hubbardUEv,
    spec.hoppingTEv,
    spec.invTempBetaInvEv,
    spec.nMatsubara,
    spec.dmftMaxIters,
    options.moonlabLoadOptions
  );
  const flatband = await moonlab.materialsFlatbandSuperfluid(
    spec.qwzMassM,
    spec.pairingDeltaEv,
    spec.bzNkGrid,
    options.moonlabLoadOptions
  );
  const qwzChernInt = await moonlab.qwzChern({
    m: spec.qwzMassM,
    n: spec.bzNkGrid,
  });

  let z2Invariant = -1;
  if (spec.z2NkGrid >= 8 && (spec.z2NkGrid % 2) === 0 && typeof moonlab.kaneMeleZ2 === 'function') {
    z2Invariant = await moonlab.kaneMeleZ2({
      t: spec.kaneMeleTEv,
      lambdaSo: spec.kaneMeleLambdaSoEv,
      lambdaR: spec.kaneMeleLambdaREv,
      lambdaV: spec.kaneMeleLambdaVEv,
      n: spec.z2NkGrid,
    });
  }

  if (
    !Number.isFinite(flatband.superfluidWeightGeom) ||
    !Number.isFinite(flatband.topologicalLowerBound) ||
    flatband.superfluidWeightGeom + 1e-9 < flatband.topologicalLowerBound
  ) {
    throw new Error(
      `[browserStackBridge] Peotta-Torma bound violated or non-finite: Ds=${flatband.superfluidWeightGeom}, bound=${flatband.topologicalLowerBound}`
    );
  }
  assertFinite('dmft.quasiparticleWeightZ', dmft.quasiparticleWeightZ);
  assertFinite('dmft.halfBandwidthD', dmft.halfBandwidthD);
  if (dmft.halfBandwidthD <= 0.0) {
    throw new RangeError(`[browserStackBridge] dmft.halfBandwidthD must be > 0 (got ${dmft.halfBandwidthD})`);
  }

  const Z = clamp(dmft.quasiparticleWeightZ, 0.0, 1.0);
  const mottGapEv = Math.max(0.0, spec.hubbardUEv - 2.0 * dmft.halfBandwidthD * Math.sqrt(Z));

  const closure = {
    spec,
    hubbardUEv: dmft.hubbardU,
    hoppingTEv: spec.hoppingTEv,
    halfBandwidthD: dmft.halfBandwidthD,
    invTempBetaInvEv: spec.invTempBetaInvEv,
    dmftQuasiparticleZ: dmft.quasiparticleWeightZ,
    dmftDoubleOccupancy: dmft.doubleOccupancy,
    dmftSpectralDosFermi: dmft.spectralDosFermi,
    dmftSpectralGapEv: mottGapEv,
    dmftSelfConsistencyErr: dmft.selfConsistencyErr,
    dmftItersUsed: dmft.itersUsed,
    dmftIsMottInsulator: dmft.isMottInsulator,
    flatbandChernRaw: flatband.chernNumber,
    qwzChernInt,
    z2Invariant,
    flatbandIntegratedMetric: flatband.integratedMetric,
    superfluidWeightGeomEv: flatband.superfluidWeightGeom,
    superfluidTopoBoundEv: flatband.topologicalLowerBound,
    pairingDeltaEv: spec.pairingDeltaEv,
  };

  const matRowFloat32 = packUnifiedMatRowFloat32(closure);
  const eskSource = generateEskClosureFromQuantumMaterial(closure);
  const compiled = options.compileWgsl === false
    ? null
    : await compileEskToWgsl(eskSource, options);

  return {
    closure,
    matRowFloat32,
    eskSource,
    wgslSource: compiled ? compiled.wgslSource : null,
    precision: compiled ? compiled.precision : null,
  };
}

/* ---- SbNN Conservation-Gated Surrogate & TorqueNet WASM Helpers ---- */

function sbnnAllocFloat64(sbnn, values) {
  if (values == null || typeof values[Symbol.iterator] !== 'function') {
    throw new RangeError('[browserStackBridge] sbnnAllocFloat64 requires a non-empty iterable or TypedArray');
  }
  const arr = values instanceof Float64Array ? values : Float64Array.from(values);
  if (arr.length === 0) {
    throw new RangeError('[browserStackBridge] sbnnAllocFloat64 rejects empty Float64 input');
  }
  const ptr = sbnn._malloc(arr.byteLength);
  if (!ptr) throw new Error('[browserStackBridge] sbnn_surrogate WASM malloc failed');
  sbnn.HEAPF64.set(arr, ptr >> 3);
  return { ptr, length: arr.length };
}

function readGateReportFromWasm(sbnn, repPtr) {
  const i32 = sbnn.HEAP32;
  const u32 = sbnn.HEAPU32;
  const f64 = sbnn.HEAPF64;
  const decision = i32[repPtr >> 2];
  const rejectFlags = u32[(repPtr + 4) >> 2];
  const decStrPtr = sbnn._ulg_surrogate_decision_string(decision);
  return {
    decision,
    decisionString: sbnn.UTF8ToString(decStrPtr),
    accepted: decision === 0,
    rejectFlags,
    massBefore: f64[(repPtr + 8) >> 3],
    massRawPred: f64[(repPtr + 16) >> 3],
    massAfter: f64[(repPtr + 24) >> 3],
    relMassErr: f64[(repPtr + 32) >> 3],
    momBefore: f64[(repPtr + 40) >> 3],
    momRawPred: f64[(repPtr + 48) >> 3],
    momAfter: f64[(repPtr + 56) >> 3],
    relMomErr: f64[(repPtr + 64) >> 3],
    energyRef: f64[(repPtr + 72) >> 3],
    energyAfter: f64[(repPtr + 80) >> 3],
    relEnergyErr: f64[(repPtr + 88) >> 3],
    sampleRelL2Err: f64[(repPtr + 96) >> 3],
    samplesChecked: u32[(repPtr + 104) >> 2],
  };
}

/**
 * Fit a live SbNN 1D FNO surrogate and run the fail-closed conservation-projection
 * gate (`ulg_sbnn_fno1d_predict_gated`) directly inside `sbnn_surrogate.wasm`.
 */
export async function runSbnnConservationGatedSurrogate(params, options = {}) {
  if (!params || typeof params !== 'object') {
    throw new TypeError('[browserStackBridge] params object is required');
  }
  const n = params.n ?? params.rhoCurr?.length;
  if (!Number.isInteger(n) || n <= 0) {
    throw new RangeError(`[browserStackBridge] Invalid grid size n for SbNN FNO: ${n}`);
  }
  const numModes = params.numModes ?? Math.max(2, Math.floor(n / 4));
  if (!Number.isInteger(numModes) || numModes <= 0) {
    throw new RangeError(`[browserStackBridge] Invalid numModes for SbNN FNO: ${numModes}`);
  }
  const numPairs = params.numPairs ?? Math.floor((params.rhoInBatch?.length ?? 0) / n);
  if (!Number.isInteger(numPairs) || numPairs <= 0) {
    throw new RangeError(`[browserStackBridge] Invalid training pair count numPairs for SbNN FNO: ${numPairs}`);
  }

  const expectedBatchLen = numPairs * n;
  if (!Number.isSafeInteger(expectedBatchLen) || expectedBatchLen <= 0) {
    throw new RangeError('[browserStackBridge] numPairs * n exceeds safe integer bounds');
  }
  const checkExactLen = (name, arr, expected) => {
    if (!arr || typeof arr.length !== 'number' || arr.length !== expected) {
      throw new RangeError(
        `[browserStackBridge] ${name} must have exact length ${expected} (got ${arr?.length})`
      );
    }
  };
  checkExactLen('rhoCurr', params.rhoCurr, n);
  checkExactLen('momCurr', params.momCurr, n);
  checkExactLen('rhoInBatch', params.rhoInBatch, expectedBatchLen);
  checkExactLen('rhoOutBatch', params.rhoOutBatch, expectedBatchLen);
  checkExactLen('momInBatch', params.momInBatch, expectedBatchLen);
  checkExactLen('momOutBatch', params.momOutBatch, expectedBatchLen);

  const hasExactRho = params.exactSampleRho !== undefined && params.exactSampleRho !== null;
  const hasExactMom = params.exactSampleMom !== undefined && params.exactSampleMom !== null;
  if (hasExactRho !== hasExactMom) {
    throw new RangeError('[browserStackBridge] exactSampleRho and exactSampleMom must both be provided or both omitted');
  }
  if (hasExactRho && hasExactMom) {
    checkExactLen('exactSampleRho', params.exactSampleRho, n);
    checkExactLen('exactSampleMom', params.exactSampleMom, n);
  }

  const reg = assertFinite('reg', params.reg ?? 1e-8);
  const epsEnergy = assertFinite('epsEnergy', params.epsEnergy ?? 1e-2);
  const epsSample = assertFinite('epsSample', params.epsSample ?? 5e-2);
  const soundSpeed = assertFinite('soundSpeed', params.soundSpeed ?? 1.0);
  const rhoRef = assertFinite('rhoRef', params.rhoRef ?? 1.0);
  const energyExactRef = assertFinite('energyExactRef', params.energyExactRef ?? 0.0);
  const sampleStride = params.sampleStride ?? (hasExactRho ? 4 : 0);
  if (!Number.isInteger(sampleStride) || sampleStride < 0 || sampleStride > 0xFFFFFFFF) {
    throw new RangeError(`[browserStackBridge] Invalid sampleStride: ${sampleStride}`);
  }

  const sbnn = options.sbnn || (await loadSbnnSurrogateWasm(options));

  const allocs = [];
  const track = (ptr) => {
    if (ptr) allocs.push(ptr);
    return ptr;
  };
  const mustAlloc = (bytes, label) => {
    const ptr = sbnn._malloc(bytes);
    if (!ptr) {
      throw new Error(`[browserStackBridge] sbnn_surrogate WASM malloc failed (${label})`);
    }
    allocs.push(ptr);
    return ptr;
  };
  let surrogatePtr = 0;

  try {
    surrogatePtr = sbnn._ulg_sbnn_fno1d_create(n, numModes);
    if (!surrogatePtr) {
      throw new Error('[browserStackBridge] ulg_sbnn_fno1d_create returned NULL');
    }

    const rhoIn = sbnnAllocFloat64(sbnn, params.rhoInBatch);
    track(rhoIn.ptr);
    const rhoOutBatch = sbnnAllocFloat64(sbnn, params.rhoOutBatch);
    track(rhoOutBatch.ptr);
    const momIn = sbnnAllocFloat64(sbnn, params.momInBatch);
    track(momIn.ptr);
    const momOutBatch = sbnnAllocFloat64(sbnn, params.momOutBatch);
    track(momOutBatch.ptr);

    const fitRc = sbnn._ulg_sbnn_fno1d_fit(
      surrogatePtr,
      rhoIn.ptr,
      rhoOutBatch.ptr,
      momIn.ptr,
      momOutBatch.ptr,
      numPairs,
      reg
    );
    if (fitRc !== 0) {
      throw new Error(`[browserStackBridge] ulg_sbnn_fno1d_fit failed with rc=${fitRc}`);
    }

    const rhoCurr = sbnnAllocFloat64(sbnn, params.rhoCurr);
    track(rhoCurr.ptr);
    const momCurr = sbnnAllocFloat64(sbnn, params.momCurr);
    track(momCurr.ptr);

    let exactRhoPtr = 0;
    let exactMomPtr = 0;
    if (params.exactSampleRho && params.exactSampleMom) {
      exactRhoPtr = track(sbnnAllocFloat64(sbnn, params.exactSampleRho).ptr);
      exactMomPtr = track(sbnnAllocFloat64(sbnn, params.exactSampleMom).ptr);
    }

    const rhoOutPtr = mustAlloc(n * 8, 'rhoOut');
    const momOutPtr = mustAlloc(n * 8, 'momOut');
    const cfgPtr = mustAlloc(48, 'cfg');
    const repPtr = mustAlloc(112, 'rep');

    sbnn.HEAPU8.fill(0, rhoOutPtr, rhoOutPtr + n * 8);
    sbnn.HEAPU8.fill(0, momOutPtr, momOutPtr + n * 8);
    sbnn.HEAPU8.fill(0, cfgPtr, cfgPtr + 48);
    sbnn.HEAPU8.fill(0, repPtr, repPtr + 112);

    /* Exact wasm32 offsets for UlgSurrogateGateConfig (size=48) */
    sbnn.HEAPF64[(cfgPtr + 0) >> 3] = epsEnergy;
    sbnn.HEAPF64[(cfgPtr + 8) >> 3] = epsSample;
    sbnn.HEAPF64[(cfgPtr + 16) >> 3] = soundSpeed;
    sbnn.HEAPF64[(cfgPtr + 24) >> 3] = rhoRef;
    sbnn.HEAPF64[(cfgPtr + 32) >> 3] = energyExactRef;
    sbnn.HEAPU32[(cfgPtr + 40) >> 2] = sampleStride >>> 0;

    const decision = sbnn._ulg_sbnn_fno1d_predict_gated(
      surrogatePtr,
      rhoCurr.ptr,
      momCurr.ptr,
      exactRhoPtr,
      exactMomPtr,
      cfgPtr,
      rhoOutPtr,
      momOutPtr,
      repPtr
    );

    const report = readGateReportFromWasm(sbnn, repPtr);
    const rhoOut = new Float64Array(sbnn.HEAPF64.subarray(rhoOutPtr >> 3, (rhoOutPtr >> 3) + n));
    const momOut = new Float64Array(sbnn.HEAPF64.subarray(momOutPtr >> 3, (momOutPtr >> 3) + n));

    return {
      decision,
      decisionString: report.decisionString,
      accepted: decision === 0,
      rejectFlags: report.rejectFlags,
      rhoOut,
      momOut,
      report,
    };
  } finally {
    if (surrogatePtr) sbnn._ulg_sbnn_fno1d_free(surrogatePtr);
    for (let i = allocs.length - 1; i >= 0; i--) {
      sbnn._free(allocs[i]);
    }
  }
}

/**
 * Audit 9-term SO(3) covariance (`torque_net_equivariance_residual`) and
 * time-reversal parity (`torque_net_time_reversal_residual`) plus forward torque
 * evaluation (`torque_net_forward`) live in `sbnn_surrogate.wasm`.
 */
export async function checkTorqueNetEquivariance(params = {}, options = {}) {
  const Lx = params.Lx ?? 4;
  const Ly = params.Ly ?? 4;
  if (!Number.isInteger(Lx) || Lx <= 0 || Lx > 1024) {
    throw new RangeError(`[browserStackBridge] Lx must be an integer in [1, 1024] (got ${Lx})`);
  }
  if (!Number.isInteger(Ly) || Ly <= 0 || Ly > 1024) {
    throw new RangeError(`[browserStackBridge] Ly must be an integer in [1, 1024] (got ${Ly})`);
  }
  const sbnn = options.sbnn || (await loadSbnnSurrogateWasm(options));
  const periodic = params.periodic === false ? 0 : 1;
  const numNodes = Lx * Ly;

  const spins = params.spins
    ? Float64Array.from(params.spins)
    : (() => {
        const s = new Float64Array(3 * numNodes);
        for (let i = 0; i < numNodes; i++) {
          const theta = 0.4 + 0.13 * (i % Lx) + 0.09 * Math.floor(i / Lx);
          const phi = 0.7 * i;
          s[3 * i + 0] = Math.sin(theta) * Math.cos(phi);
          s[3 * i + 1] = Math.sin(theta) * Math.sin(phi);
          s[3 * i + 2] = Math.cos(theta);
        }
        return s;
      })();

  if (spins.length !== 3 * numNodes) {
    throw new RangeError(`[browserStackBridge] spins must have length ${3 * numNodes}`);
  }

  /* Default SO(3) rotation: 0.73 rad about normalized (1, -2, 3) */
  const rotMat = params.rotationMatrix
    ? Float64Array.from(params.rotationMatrix)
    : (() => {
        const inv = 1.0 / Math.sqrt(14.0);
        const ax = 1.0 * inv;
        const ay = -2.0 * inv;
        const az = 3.0 * inv;
        const th = 0.73;
        const c = Math.cos(th);
        const s = Math.sin(th);
        const v = 1.0 - c;
        return new Float64Array([
          c + ax * ax * v, ax * ay * v - az * s, ax * az * v + ay * s,
          ay * ax * v + az * s, c + ay * ay * v, ay * az * v - ax * s,
          az * ax * v - ay * s, az * ay * v + ax * s, c + az * az * v,
        ]);
      })();

  if (rotMat.length !== 9) {
    throw new RangeError('[browserStackBridge] rotationMatrix must have length 9');
  }

  const w = params.weights || {};
  const weights = new Float64Array([
    w.w0 ?? 0.0,
    w.w1 ?? 0.35,
    w.w2 ?? 0.0,
    w.w3 ?? -0.12,
    w.w4 ?? 1.25,
    w.w5 ?? 0.0,
    w.w6 ?? 0.08,
    w.w7 ?? 0.0,
    w.w8 ?? -0.05,
    params.rCut ?? 1.5,
    params.radialOrder ?? 2.0,
  ]);

  const allocs = [];
  const track = (ptr) => {
    if (ptr) allocs.push(ptr);
    return ptr;
  };
  const mustAlloc = (bytes, label) => {
    const ptr = sbnn._malloc(bytes);
    if (!ptr) {
      throw new Error(`[browserStackBridge] sbnn_surrogate WASM malloc failed (${label})`);
    }
    allocs.push(ptr);
    return ptr;
  };
  let edgeSrcPtr = 0;
  let edgeDstPtr = 0;
  let edgeVecPtr = 0;

  try {
    const outSrcPtrPtr = mustAlloc(4, 'outSrcPtrPtr');
    const outDstPtrPtr = mustAlloc(4, 'outDstPtrPtr');
    const outVecPtrPtr = mustAlloc(4, 'outVecPtrPtr');
    const outNumEdgesPtr = mustAlloc(4, 'outNumEdgesPtr');
    const rc = sbnn._torque_net_build_grid(
      Lx,
      Ly,
      periodic,
      outSrcPtrPtr,
      outDstPtrPtr,
      outVecPtrPtr,
      outNumEdgesPtr
    );
    if (rc !== 0) {
      throw new Error(`[browserStackBridge] torque_net_build_grid failed with rc=${rc}`);
    }

    edgeSrcPtr = sbnn.HEAPU32[outSrcPtrPtr >> 2];
    edgeDstPtr = sbnn.HEAPU32[outDstPtrPtr >> 2];
    edgeVecPtr = sbnn.HEAPU32[outVecPtrPtr >> 2];
    const numEdges = sbnn.HEAP32[outNumEdgesPtr >> 2];

    const graphPtr = mustAlloc(20, 'graphPtr');
    sbnn.HEAP32[(graphPtr + 0) >> 2] = numNodes;
    sbnn.HEAP32[(graphPtr + 4) >> 2] = numEdges;
    sbnn.HEAPU32[(graphPtr + 8) >> 2] = edgeSrcPtr;
    sbnn.HEAPU32[(graphPtr + 12) >> 2] = edgeDstPtr;
    sbnn.HEAPU32[(graphPtr + 16) >> 2] = edgeVecPtr;

    const paramsPtr = track(sbnnAllocFloat64(sbnn, weights).ptr);
    if (params.enforceTOdd === true) {
      sbnn._torque_net_zero_t_even_weights(paramsPtr);
    }
    const spinsPtr = track(sbnnAllocFloat64(sbnn, spins).ptr);
    const rotPtr = track(sbnnAllocFloat64(sbnn, rotMat).ptr);
    const torqueOutPtr = mustAlloc(3 * numNodes * 8, 'torqueOutPtr');

    const fwdRc = sbnn._torque_net_forward(graphPtr, spinsPtr, paramsPtr, torqueOutPtr);
    if (fwdRc !== 0) {
      throw new Error(`[browserStackBridge] torque_net_forward failed with rc=${fwdRc}`);
    }

    const equivarianceResidual = sbnn._torque_net_equivariance_residual(
      graphPtr,
      spinsPtr,
      paramsPtr,
      rotPtr
    );
    const timeReversalResidual = sbnn._torque_net_time_reversal_residual(
      graphPtr,
      spinsPtr,
      paramsPtr
    );
    const torque = new Float64Array(
      sbnn.HEAPF64.subarray(torqueOutPtr >> 3, (torqueOutPtr >> 3) + 3 * numNodes)
    );

    return {
      numNodes,
      numEdges,
      torque,
      equivarianceResidual,
      timeReversalResidual,
    };
  } finally {
    if (edgeSrcPtr) sbnn._free(edgeSrcPtr);
    if (edgeDstPtr) sbnn._free(edgeDstPtr);
    if (edgeVecPtr) sbnn._free(edgeVecPtr);
    for (let i = allocs.length - 1; i >= 0; i--) {
      sbnn._free(allocs[i]);
    }
  }
}

/* ---- libirrep SO(3)/O(3) Representation Theory WASM Helpers ---- */

function resolvePointGroupId(group) {
  if (typeof group === 'number' && Number.isInteger(group) && group >= 0 && group <= 6) {
    return group;
  }
  if (typeof group === 'string') {
    const key = group.trim();
    if (Object.hasOwn(LIBIRREP_POINT_GROUPS, key)) {
      return LIBIRREP_POINT_GROUPS[key];
    }
    const lower = key.toLowerCase();
    for (const [name, id] of Object.entries(LIBIRREP_POINT_GROUPS)) {
      if (name.toLowerCase() === lower) return id;
    }
  }
  throw new RangeError(`[browserStackBridge] Unknown libirrep point group: ${group}`);
}

function pointGroupInfoSync(libirrep, group) {
  const groupId = resolvePointGroupId(group);
  const tablePtr = libirrep._irrep_pg_table_build(groupId);
  if (!tablePtr) {
    throw new Error(`[browserStackBridge] irrep_pg_table_build failed for group=${group}`);
  }
  try {
    const order = libirrep._irrep_pg_order(tablePtr);
    const numIrreps = libirrep._irrep_pg_num_irreps(tablePtr);
    const irrepLabels = [];
    if (typeof libirrep._irrep_pg_irrep_label === 'function') {
      for (let mu = 0; mu < numIrreps; mu++) {
        const ptr = libirrep._irrep_pg_irrep_label(tablePtr, mu);
        irrepLabels.push(ptr ? libirrep.UTF8ToString(ptr) : '');
      }
    }
    return { groupId, order, numIrreps, irrepLabels };
  } finally {
    libirrep._irrep_pg_table_free(tablePtr);
  }
}

function quatComposeSync(libirrep, qA, qB) {
  if (!qA || qA.length !== 4 || !qB || qB.length !== 4) {
    throw new RangeError('[browserStackBridge] Quaternions must be length-4 [x, y, z, w]');
  }
  const pOut = libirrep._malloc(32);
  const pA = libirrep._malloc(32);
  const pB = libirrep._malloc(32);
  if (!pOut || !pA || !pB) {
    if (pB) libirrep._free(pB);
    if (pA) libirrep._free(pA);
    if (pOut) libirrep._free(pOut);
    throw new Error('[browserStackBridge] libirrep_core WASM malloc failed');
  }
  try {
    libirrep.HEAPF64.set(qA, pA >> 3);
    libirrep.HEAPF64.set(qB, pB >> 3);
    libirrep._irrep_quat_compose(pOut, pA, pB);
    return new Float64Array(libirrep.HEAPF64.subarray(pOut >> 3, (pOut >> 3) + 4));
  } finally {
    libirrep._free(pB);
    libirrep._free(pA);
    libirrep._free(pOut);
  }
}

export async function clebschGordan(j1, m1, j2, m2, J, M, options = {}) {
  const libirrep = options.libirrep || (await loadLibirrepCoreWasm(options));
  return libirrep._irrep_cg(j1, m1, j2, m2, J, M);
}

export async function wigner3j(j1, m1, j2, m2, j3, m3, options = {}) {
  const libirrep = options.libirrep || (await loadLibirrepCoreWasm(options));
  return libirrep._irrep_wigner_3j(j1, m1, j2, m2, j3, m3);
}

export async function wignerDSmall(j, mp, m, beta, options = {}) {
  const libirrep = options.libirrep || (await loadLibirrepCoreWasm(options));
  return libirrep._irrep_wigner_d_small(j, mp, m, beta);
}

export async function sphericalHarmonicReal(l, m, theta, phi, options = {}) {
  const libirrep = options.libirrep || (await loadLibirrepCoreWasm(options));
  return libirrep._irrep_sph_harm_real(l, m, theta, phi);
}

export async function quatCompose(qA, qB, options = {}) {
  const libirrep = options.libirrep || (await loadLibirrepCoreWasm(options));
  return quatComposeSync(libirrep, qA, qB);
}

export async function pointGroupOrder(group, options = {}) {
  const libirrep = options.libirrep || (await loadLibirrepCoreWasm(options));
  return pointGroupInfoSync(libirrep, group).order;
}

export async function pointGroupInfo(group, options = {}) {
  const libirrep = options.libirrep || (await loadLibirrepCoreWasm(options));
  return pointGroupInfoSync(libirrep, group);
}

/**
 * Create a unified 5-pillar browser/Node Tsotchke stack handle combining:
 *   1. MoonLab WASM (`moonlab.wasm`)
 *   2. `@tsotchke/tensorcore-webgpu` v0.2.0
 *   3. `ulg_mpm_emitter.wasm` (Eshkol zero-LLVM GPU law emitter)
 *   4. `sbnn_surrogate.wasm` (SbNN FNO + TorqueNet + LLG conservation-gated surrogate)
 *   5. `libirrep_core.wasm` (SO(3)/O(3) CG, Wigner-3j/d, SH, quaternions, point groups)
 */
export async function createBrowserStackBridge(options = {}) {
  let loadedTensorcore = null;
  let moonlab, tensorcore, emitter, sbnn, libirrep;
  try {
    [moonlab, tensorcore, emitter, sbnn, libirrep] = await Promise.all([
      loadMoonLabWasm(options),
      loadTensorCoreWebGPU(options).then((tc) => { loadedTensorcore = tc; return tc; }),
      loadUlgMpmEmitterWasm(options),
      loadSbnnSurrogateWasm(options),
      loadLibirrepCoreWasm(options),
    ]);
  } catch (err) {
    if (loadedTensorcore) {
      if (loadedTensorcore === cachedTensorcoreInstance) {
        cachedTensorcorePromise = null;
        cachedTensorcoreInstance = null;
      }
      try { loadedTensorcore.destroy?.(); } catch {}
    }
    throw err;
  }

  return {
    moonlab,
    tensorcore,
    emitter,
    sbnn,
    libirrep,

    capabilities() {
      const moonlabWasmLoaded = Boolean(moonlab && typeof moonlab.dmftHubbardBethe === 'function');
      const ulgMpmEmitterLoaded = Boolean(emitter && typeof emitter._eshkol_mpm_compile_esk_to_wgsl_alloc === 'function');
      const sbnnWasmLoaded = Boolean(
        sbnn &&
        typeof sbnn._ulg_sbnn_fno1d_predict_gated === 'function' &&
        typeof sbnn._torque_net_equivariance_residual === 'function'
      );
      const libirrepWasmLoaded = Boolean(
        libirrep &&
        typeof libirrep._irrep_cg === 'function' &&
        typeof libirrep._irrep_pg_table_build === 'function'
      );
      return {
        moonlabWasmLoaded,
        tensorcoreBackend: tensorcore.backend,
        tensorcoreIsGPU: tensorcore.isGPU,
        tensorcoreAdapter: tensorcore.adapterInfo,
        ulgMpmEmitterLoaded,
        sbnnWasmLoaded,
        libirrepWasmLoaded,
        fivePillarParity: Boolean(
          moonlabWasmLoaded &&
          tensorcore &&
          ulgMpmEmitterLoaded &&
          sbnnWasmLoaded &&
          libirrepWasmLoaded
        ),
        unifiedMatRowBytes: UNIFIED_MAT_ROW_BYTES,
      };
    },

    deriveQuantumMaterial(specOverrides = {}, deriveOpts = {}) {
      return deriveQuantumMaterialFromMoonLab(specOverrides, {
        ...options,
        ...deriveOpts,
        moonlab,
        emitter,
      });
    },

    compileClosureToWgsl(closure, compileOpts = {}) {
      return compileQuantumClosureToWgsl(closure, {
        ...options,
        ...compileOpts,
        emitter,
      });
    },

    runSbnnConservationGatedSurrogate(params, sbnnOpts = {}) {
      return runSbnnConservationGatedSurrogate(params, {
        ...options,
        ...sbnnOpts,
        sbnn,
      });
    },

    checkTorqueNetEquivariance(params = {}, sbnnOpts = {}) {
      return checkTorqueNetEquivariance(params, {
        ...options,
        ...sbnnOpts,
        sbnn,
      });
    },

    clebschGordan(j1, m1, j2, m2, J, M) {
      return libirrep._irrep_cg(j1, m1, j2, m2, J, M);
    },

    wigner3j(j1, m1, j2, m2, j3, m3) {
      return libirrep._irrep_wigner_3j(j1, m1, j2, m2, j3, m3);
    },

    wignerDSmall(j, mp, m, beta) {
      return libirrep._irrep_wigner_d_small(j, mp, m, beta);
    },

    sphericalHarmonicReal(l, m, theta, phi) {
      return libirrep._irrep_sph_harm_real(l, m, theta, phi);
    },

    quatCompose(qA, qB) {
      return quatComposeSync(libirrep, qA, qB);
    },

    pointGroupOrder(group) {
      return pointGroupInfoSync(libirrep, group).order;
    },

    pointGroupInfo(group) {
      return pointGroupInfoSync(libirrep, group);
    },

    packUnifiedMatRowFloat32,
    generateEskClosureFromQuantumMaterial,

    gemm(A, B, M, N, K, opts) {
      return tensorcore.gemm(A, B, M, N, K, opts);
    },

    poincareDistance(X, Y, N, D, c = 1.0) {
      return tensorcore.poincareDistance(X, Y, N, D, c);
    },

    destroy() {
      if (tensorcore === cachedTensorcoreInstance) {
        cachedTensorcorePromise = null;
        cachedTensorcoreInstance = null;
      }
      if (tensorcore && typeof tensorcore.destroy === 'function') {
        tensorcore.destroy();
      }
    },
  };
}
