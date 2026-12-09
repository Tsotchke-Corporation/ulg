/**
 * @file browserStackBridge.js
 * @brief Clean ES6 browser & Node.js bridge unifying:
 *   1. PeerCompute's bundled `moonlab.wasm`
 *      (`/Users/tyr/Desktop/peercompute/peercompute/src/peercompute/inference/moonlab/vendor/dist/index.mjs`)
 *   2. `@tsotchke/tensorcore-webgpu` v0.2.0
 *      (`/Users/tyr/Desktop/tensorcore/bindings/webgpu/src/tensorcore_webgpu.js`)
 *   3. ULG's zero-LLVM Eshkol MPM emitter WASM (`../generated/ulg_mpm_emitter.mjs`)
 *
 * Provides exact 128-byte (32-float) `packUnifiedMatRowFloat32(closure)` matching
 * `UlgUnifiedMatRow` (`ulg_material_abi.h`) and `UNIFIED_MAT_ROW_WGSL`
 * (`src/runtime/unified/unifiedAbi.js`), plus `generateEskClosureFromQuantumMaterial(closure)`
 * and live `.esk` -> WGSL compilation through `ulg_mpm_emitter.wasm`.
 */

export const UNIFIED_MAT_ROW_FLOATS = 32;
export const UNIFIED_MAT_ROW_BYTES = 128;

export const DEFAULT_STACK_MODULE_URLS = Object.freeze({
  moonlab: new URL(
    '../../../../../peercompute/peercompute/src/peercompute/inference/moonlab/vendor/dist/index.mjs',
    import.meta.url
  ).href,
  tensorcoreWebgpu: new URL(
    '../../../../../tensorcore/bindings/webgpu/src/tensorcore_webgpu.js',
    import.meta.url
  ).href,
  ulgMpmEmitter: new URL(
    '../generated/ulg_mpm_emitter.mjs',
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
  const mottGapEv = closure.dmftSpectralGapEv
    ?? Math.max(0.0, hubbardU - 2.0 * halfBandwidthD * Math.sqrt(Z));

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
  const mod = await import(url);
  if (!mod.TensorCoreWebGPU || typeof mod.TensorCoreWebGPU.create !== 'function') {
    throw new Error(`[browserStackBridge] Invalid tensorcore-webgpu module at ${url}`);
  }
  return mod.TensorCoreWebGPU.create({
    powerPreference: options.powerPreference || 'high-performance',
    fallbackToCpu: options.fallbackToCpu !== false,
  });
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

/**
 * Create a unified browser/Node Tsotchke stack handle combining MoonLab WASM,
 * `@tsotchke/tensorcore-webgpu` v0.2.0, and `ulg_mpm_emitter.wasm`.
 */
export async function createBrowserStackBridge(options = {}) {
  let loadedTensorcore = null;
  let moonlab, tensorcore, emitter;
  try {
    [moonlab, tensorcore, emitter] = await Promise.all([
      loadMoonLabWasm(options),
      loadTensorCoreWebGPU(options).then((tc) => { loadedTensorcore = tc; return tc; }),
      loadUlgMpmEmitterWasm(options),
    ]);
  } catch (err) {
    try { loadedTensorcore?.destroy?.(); } catch {}
    throw err;
  }

  return {
    moonlab,
    tensorcore,
    emitter,

    capabilities() {
      return {
        moonlabWasmLoaded: Boolean(moonlab && typeof moonlab.dmftHubbardBethe === 'function'),
        tensorcoreBackend: tensorcore.backend,
        tensorcoreIsGPU: tensorcore.isGPU,
        tensorcoreAdapter: tensorcore.adapterInfo,
        ulgMpmEmitterLoaded: Boolean(emitter && typeof emitter._eshkol_mpm_compile_esk_to_wgsl_alloc === 'function'),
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

    packUnifiedMatRowFloat32,
    generateEskClosureFromQuantumMaterial,

    gemm(A, B, M, N, K, opts) {
      return tensorcore.gemm(A, B, M, N, K, opts);
    },

    poincareDistance(X, Y, N, D, c = 1.0) {
      return tensorcore.poincareDistance(X, Y, N, D, c);
    },

    destroy() {
      if (tensorcore && typeof tensorcore.destroy === 'function') {
        tensorcore.destroy();
      }
    },
  };
}
