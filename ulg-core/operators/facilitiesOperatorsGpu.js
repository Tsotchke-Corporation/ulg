/**
 * @file facilitiesOperatorsGpu.js
 * @brief ULG 2.0 Phase 2 — WebGPU Runtimes for the 4 Eshkol-Emitted Facility
 *        Operators (emitted by `eshkol_facilities_emitter.c` from `facilities_laws.esk`):
 *   1. Compressible Multiphase FVM (HLLC Riemann + MUSCL-Hancock van Leer TVD)
 *   2. 6-Group Discrete-Ordinates (S_N / P1) Neutronics + 6 Delayed Precursors
 *   3. Stiff Chemical Kinetics (Rosenbrock-2 L-stable + Exact Analytical Jacobian)
 *   4. Relativistic Accelerator Optics (Vay / Boris Symplectic Lorentz Pusher)
 *
 * Guarantees: ZERO @workgroup_size(1) kernels, <= 7 storage buffers/stage.
 */

import { createUlgGpuHandleRuntime } from '../runtime/gpuHandles.js';

export const ULG2_FACILITIES_OPERATORS_SCHEMA = 'ulg2.eshkol-facilities-operators.v2';

const GPU_USAGE = {
  MAP_READ: 0x0001,
  COPY_SRC: 0x0004,
  COPY_DST: 0x0008,
  UNIFORM: 0x0040,
  STORAGE: 0x0080
};

function assertValidWgsl(wgslSource, tag) {
  if (typeof wgslSource !== 'string' || !wgslSource.length) {
    throw new TypeError(`[${tag}] Eshkol-emitted wgslSource required`);
  }
  if (/@workgroup_size\s*\(\s*1\s*(?:,\s*1\s*(?:,\s*1\s*)?)?\)/.test(wgslSource)) {
    throw new Error(`[${tag}] Forbidden single-thread workgroup kernel detected`);
  }
}

async function readFloat32(device, rt, srcH, dstReadH, byteLength) {
  const enc = device.createCommandEncoder();
  enc.copyBufferToBuffer(rt.ulg_gpu_arena_get(srcH), 0, rt.ulg_gpu_arena_get(dstReadH), 0, byteLength);
  device.queue.submit([enc.finish()]);
  const rb = rt.ulg_gpu_arena_get(dstReadH);
  await rb.mapAsync(GPUMapMode.READ);
  const out = new Float32Array(rb.getMappedRange().slice(0));
  rb.unmap();
  return out;
}

// ============================================================================
// 1. Compressible Multiphase FVM (HLLC + MUSCL-Hancock TVD)
// ============================================================================

export function createHllcMultiphaseFvmOperator(device, {
  nCells = 256,
  dx = 1.0 / 256,
  gamma = 1.4,
  bcMode = 0,
  rhoFloor = 1e-6,
  pFloor = 1e-6,
  wgslSource
} = {}) {
  if (!device) throw new TypeError('[ulg2-fvm-hllc] GPUDevice required');
  assertValidWgsl(wgslSource, 'ulg2-fvm-hllc');

  const rt = createUlgGpuHandleRuntime(device);
  const owned = [];
  const RW = GPU_USAGE.STORAGE | GPU_USAGE.COPY_SRC | GPU_USAGE.COPY_DST;
  const UNI = GPU_USAGE.UNIFORM | GPU_USAGE.COPY_DST;
  const alloc = (bytes, usage, label) => {
    const h = rt.ulg_gpu_arena_alloc(bytes, usage, label);
    owned.push(h);
    return h;
  };

  const wg = Math.max(1, Math.ceil(nCells / 64));
  const pStep = rt.ulg_gpu_pipeline_compile(wgslSource, 'fvm_hllc_muscl_step');
  const pRed1 = rt.ulg_gpu_pipeline_compile(wgslSource, 'fvm_conserved_reduce_pass1');
  const pRed2 = rt.ulg_gpu_pipeline_compile(wgslSource, 'fvm_conserved_reduce_pass2');

  const paramH = alloc(48, UNI, 'fvm-params');
  const uAH = alloc(nCells * 16, RW, 'fvm-uA');
  const uBH = alloc(nCells * 16, RW, 'fvm-uB');
  const partH = alloc(wg * 16, RW, 'fvm-partials');
  const uReadH = alloc(nCells * 16, GPU_USAGE.MAP_READ | GPU_USAGE.COPY_DST, 'fvm-u-read');
  const mReadH = alloc(16, GPU_USAGE.MAP_READ | GPU_USAGE.COPY_DST, 'fvm-m-read');

  const bgAB = rt.ulg_gpu_bind_group_create(pStep, [[0, paramH], [1, uAH], [2, uBH]]);
  const bgBA = rt.ulg_gpu_bind_group_create(pStep, [[0, paramH], [1, uBH], [2, uAH]]);
  const bgRed1A = rt.ulg_gpu_bind_group_create(pRed1, [[0, paramH], [1, uAH], [3, partH]]);
  const bgRed1B = rt.ulg_gpu_bind_group_create(pRed1, [[0, paramH], [1, uBH], [3, partH]]);
  const bgRed2 = rt.ulg_gpu_bind_group_create(pRed2, [[0, paramH], [3, partH]]);

  let ping = 0;

  function packParams(dt) {
    const ab = new ArrayBuffer(48);
    const u32 = new Uint32Array(ab);
    const f32 = new Float32Array(ab);
    u32[0] = nCells >>> 0;
    u32[1] = wg >>> 0;
    u32[2] = bcMode >>> 0;
    u32[3] = 0;
    f32[4] = dt;
    f32[5] = dx;
    f32[6] = gamma;
    f32[7] = rhoFloor;
    f32[8] = pFloor;
    return new Uint8Array(ab);
  }

  function uploadState(uConsF32) {
    ping = 0;
    rt.ulg_gpu_arena_write(uAH, uConsF32);
  }

  async function step({ dt = 0.001, steps = 1, readState = true } = {}) {
    rt.ulg_gpu_arena_write(paramH, packParams(dt));
    const dispatches = [];
    for (let s = 0; s < steps; s++) {
      dispatches.push([pStep, ping === 0 ? bgAB : bgBA, wg, 1, 1]);
      ping = 1 - ping;
    }
    dispatches.push([pRed1, ping === 0 ? bgRed1A : bgRed1B, wg, 1, 1]);
    dispatches.push([pRed2, bgRed2, 1, 1, 1]);

    const encH = rt.ulg_gpu_encoder_begin('fvm-hllc-step');
    rt.ulg_gpu_dispatch_pass(encH, dispatches, 'fvm-hllc-pass');
    rt.ulg_gpu_submit(encH);

    const metrics = await readFloat32(device, rt, partH, mReadH, 16);
    const state = readState ? await readFloat32(device, rt, ping === 0 ? uAH : uBH, uReadH, nCells * 16) : null;
    return {
      totalMass: metrics[0],
      totalMomentum: metrics[1],
      totalEnergy: metrics[2],
      minPressure: metrics[3],
      state,
      hasWorkgroupSize1: false
    };
  }

  return {
    schema: ULG2_FACILITIES_OPERATORS_SCHEMA,
    operatorId: 'fvm-hllc-muscl',
    nCells,
    uploadState,
    step,
    destroy() { rt.ulg_gpu_destroy_owned(owned); }
  };
}

// ============================================================================
// 2. 6-Group Discrete-Ordinates (S_N / P1) Multigroup Neutronics
// ============================================================================

export const DEFAULT_6GROUP_U235_XS = Object.freeze({
  D: [1.80, 1.35, 1.05, 0.85, 0.55, 0.35],
  sigT: [0.16, 0.22, 0.28, 0.34, 0.45, 0.62],
  nuSigF: [0.012, 0.008, 0.015, 0.032, 0.075, 0.195],
  chi: [0.58, 0.32, 0.08, 0.02, 0.00, 0.00],
  beta: [0.000215, 0.001424, 0.001274, 0.002568, 0.000748, 0.000273],
  lambda: [0.0124, 0.0305, 0.111, 0.301, 1.14, 3.01],
  invV: [5e-10, 2e-9, 1e-8, 5e-8, 2e-7, 4.5e-6]
});

export function packSixGroupXsTable(xs = DEFAULT_6GROUP_U235_XS) {
  const arr = new Float32Array(78);
  for (let g = 0; g < 6; g++) {
    arr[g * 4 + 0] = xs.D[g];
    arr[g * 4 + 1] = xs.sigT[g];
    arr[g * 4 + 2] = xs.nuSigF[g];
    arr[g * 4 + 3] = xs.chi[g];
    arr[24 + g * 6 + g] = xs.sigT[g] * 0.55;
    if (g + 1 < 6) arr[24 + g * 6 + (g + 1)] = xs.sigT[g] * 0.38;
    arr[60 + g] = xs.beta[g];
    arr[66 + g] = xs.lambda[g];
    arr[72 + g] = xs.invV[g];
  }
  return arr;
}

export function createSixGroupNeutronicsOperator(device, {
  nCells = 64,
  dx = 5.0,
  bcMode = 0,
  xs = DEFAULT_6GROUP_U235_XS,
  wgslSource
} = {}) {
  if (!device) throw new TypeError('[ulg2-nuc-6g] GPUDevice required');
  assertValidWgsl(wgslSource, 'ulg2-nuc-6g');

  const rt = createUlgGpuHandleRuntime(device);
  const owned = [];
  const RW = GPU_USAGE.STORAGE | GPU_USAGE.COPY_SRC | GPU_USAGE.COPY_DST;
  const UNI = GPU_USAGE.UNIFORM | GPU_USAGE.COPY_DST;
  const alloc = (bytes, usage, label) => {
    const h = rt.ulg_gpu_arena_alloc(bytes, usage, label);
    owned.push(h);
    return h;
  };

  const wg = Math.max(1, Math.ceil(nCells / 64));
  const pInit = rt.ulg_gpu_pipeline_compile(wgslSource, 'neutronics_init_outer_state');
  const pStep = rt.ulg_gpu_pipeline_compile(wgslSource, 'neutronics_6group_sn_step');
  const pOuter = rt.ulg_gpu_pipeline_compile(wgslSource, 'neutronics_update_outer_state');
  const pRed1 = rt.ulg_gpu_pipeline_compile(wgslSource, 'neutronics_fission_reduce_pass1');
  const pRed2 = rt.ulg_gpu_pipeline_compile(wgslSource, 'neutronics_fission_reduce_pass2');

  const paramH = alloc(32, UNI, 'nuc6-params');
  const xsH = alloc(80 * 4, RW, 'nuc6-xs');
  const phiAH = alloc(nCells * 6 * 4, RW, 'nuc6-phiA');
  const phiBH = alloc(nCells * 6 * 4, RW, 'nuc6-phiB');
  const precH = alloc(nCells * 6 * 4, RW, 'nuc6-prec');
  const fissH = alloc(nCells * 4, RW, 'nuc6-fiss');
  // Extra slot at index `wg` stores live k_eff / outer fission norm across power iterations
  const partH = alloc((wg + 1) * 16, RW, 'nuc6-part');
  const mReadH = alloc(16, GPU_USAGE.MAP_READ | GPU_USAGE.COPY_DST, 'nuc6-m-read');

  const xsPacked = new Float32Array(80);
  xsPacked.set(packSixGroupXsTable(xs));
  rt.ulg_gpu_arena_write(xsH, xsPacked);
  const betaTot = xs.beta.reduce((a, b) => a + b, 0);

  const bgInitA = rt.ulg_gpu_bind_group_create(pInit, [
    [0, paramH], [1, xsH], [2, phiAH], [5, fissH], [6, partH]
  ]);
  const bgInitB = rt.ulg_gpu_bind_group_create(pInit, [
    [0, paramH], [1, xsH], [2, phiBH], [5, fissH], [6, partH]
  ]);
  const bgStepAB = rt.ulg_gpu_bind_group_create(pStep, [
    [0, paramH], [1, xsH], [2, phiAH], [3, phiBH], [4, precH], [5, fissH], [6, partH]
  ]);
  const bgStepBA = rt.ulg_gpu_bind_group_create(pStep, [
    [0, paramH], [1, xsH], [2, phiBH], [3, phiAH], [4, precH], [5, fissH], [6, partH]
  ]);
  const bgOuterA = rt.ulg_gpu_bind_group_create(pOuter, [
    [0, paramH], [1, xsH], [3, phiAH], [4, precH], [5, fissH], [6, partH]
  ]);
  const bgOuterB = rt.ulg_gpu_bind_group_create(pOuter, [
    [0, paramH], [1, xsH], [3, phiBH], [4, precH], [5, fissH], [6, partH]
  ]);
  // pRed1 reads POST-SWEEP phi_out at @binding(3)
  const bgRed1A = rt.ulg_gpu_bind_group_create(pRed1, [
    [0, paramH], [1, xsH], [3, phiAH], [4, precH], [5, fissH], [6, partH]
  ]);
  const bgRed1B = rt.ulg_gpu_bind_group_create(pRed1, [
    [0, paramH], [1, xsH], [3, phiBH], [4, precH], [5, fissH], [6, partH]
  ]);
  const bgRed2 = rt.ulg_gpu_bind_group_create(pRed2, [[0, paramH], [6, partH]]);

  let ping = 0;

  function packParams({ dt = 0.01, kEff = 1.0, transientMode = 0 } = {}) {
    const ab = new ArrayBuffer(32);
    const u32 = new Uint32Array(ab);
    const f32 = new Float32Array(ab);
    u32[0] = nCells >>> 0;
    u32[1] = wg >>> 0;
    u32[2] = bcMode >>> 0;
    u32[3] = transientMode >>> 0;
    f32[4] = dx;
    f32[5] = dt;
    f32[6] = kEff;
    f32[7] = betaTot;
    return new Uint8Array(ab);
  }

  function uploadState({ phiInit, precursorsInit = null } = {}) {
    ping = 0;
    rt.ulg_gpu_arena_write(phiAH, phiInit);
    rt.ulg_gpu_arena_write(precH, precursorsInit || new Float32Array(nCells * 6));
  }

  async function step({
    sweeps = 12,
    outerIters = null,
    innerSweeps = null,
    dt = 0.01,
    kEff = 1.0,
    transientMode = 0
  } = {}) {
    rt.ulg_gpu_arena_write(paramH, packParams({ dt, kEff, transientMode }));
    const dispatches = [];
    // Snapshot initial outer fission source & seed live k_eff in partH[wg]
    dispatches.push([pInit, ping === 0 ? bgInitA : bgInitB, wg, 1, 1]);

    if (transientMode === 0) {
      // Eigenvalue power iteration: inner spatial sweeps hold outer fission source fixed,
      // then post-sweep reduction updates k_eff and outer pass normalizes phi & fiss_cell.
      const nInner = Math.max(1, innerSweeps != null ? innerSweeps : Math.min(4, Math.max(1, sweeps)));
      const nOuter = Math.max(1, outerIters != null ? outerIters : Math.max(1, Math.floor(sweeps / nInner)));
      for (let o = 0; o < nOuter; o++) {
        for (let s = 0; s < nInner; s++) {
          dispatches.push([pStep, ping === 0 ? bgStepAB : bgStepBA, wg, 1, 1]);
          ping = 1 - ping;
        }
        // ping now selects the latest POST-SWEEP phi_out buffer
        dispatches.push([pRed1, ping === 0 ? bgRed1A : bgRed1B, wg, 1, 1]);
        dispatches.push([pRed2, bgRed2, 1, 1, 1]);
        dispatches.push([pOuter, ping === 0 ? bgOuterA : bgOuterB, wg, 1, 1]);
      }
    } else {
      // Transient time step: run `sweeps` inner spatial sweeps with fixed precursors/fission source,
      // then advance delayed precursors ONCE by `dt` via pOuter, then reduce post-sweep state.
      const nInner = Math.max(1, sweeps);
      for (let s = 0; s < nInner; s++) {
        dispatches.push([pStep, ping === 0 ? bgStepAB : bgStepBA, wg, 1, 1]);
        ping = 1 - ping;
      }
      dispatches.push([pOuter, ping === 0 ? bgOuterA : bgOuterB, wg, 1, 1]);
      dispatches.push([pRed1, ping === 0 ? bgRed1A : bgRed1B, wg, 1, 1]);
      dispatches.push([pRed2, bgRed2, 1, 1, 1]);
    }

    const encH = rt.ulg_gpu_encoder_begin('nuc-6g-step');
    rt.ulg_gpu_dispatch_pass(encH, dispatches, 'nuc-6g-pass');
    rt.ulg_gpu_submit(encH);

    const m = await readFloat32(device, rt, partH, mReadH, 16);
    return {
      totalFissionRate: m[0],
      kEff: m[1],
      totalFlux: m[2],
      totalPrecursors: m[3],
      hasWorkgroupSize1: false
    };
  }

  return {
    schema: ULG2_FACILITIES_OPERATORS_SCHEMA,
    operatorId: 'neutronics-6group-sn',
    nCells,
    uploadState,
    step,
    destroy() { rt.ulg_gpu_destroy_owned(owned); }
  };
}

// ============================================================================
// 3. Stiff Chemical Kinetics (Rosenbrock-2 + Exact Analytical Jacobian)
// ============================================================================

export function createStiffRosenbrockChemistryOperator(device, {
  nCells = 64,
  wgslSource
} = {}) {
  if (!device) throw new TypeError('[ulg2-chem-ros2] GPUDevice required');
  assertValidWgsl(wgslSource, 'ulg2-chem-ros2');

  const rt = createUlgGpuHandleRuntime(device);
  const owned = [];
  const RW = GPU_USAGE.STORAGE | GPU_USAGE.COPY_SRC | GPU_USAGE.COPY_DST;
  const UNI = GPU_USAGE.UNIFORM | GPU_USAGE.COPY_DST;
  const alloc = (bytes, usage, label) => {
    const h = rt.ulg_gpu_arena_alloc(bytes, usage, label);
    owned.push(h);
    return h;
  };

  const wg = Math.max(1, Math.ceil(nCells / 64));
  const pStep = rt.ulg_gpu_pipeline_compile(wgslSource, 'chem_rosenbrock2_step');

  const paramH = alloc(80, UNI, 'chem-params');
  const spec0H = alloc(nCells * 16, RW, 'chem-spec0');
  const spec1H = alloc(nCells * 16, RW, 'chem-spec1');
  const elemH = alloc(nCells * 16, RW, 'chem-elem');
  const s0ReadH = alloc(nCells * 16, GPU_USAGE.MAP_READ | GPU_USAGE.COPY_DST, 'chem-s0-read');
  const s1ReadH = alloc(nCells * 16, GPU_USAGE.MAP_READ | GPU_USAGE.COPY_DST, 'chem-s1-read');
  const elReadH = alloc(nCells * 16, GPU_USAGE.MAP_READ | GPU_USAGE.COPY_DST, 'chem-el-read');

  const bgStep = rt.ulg_gpu_bind_group_create(pStep, [
    [0, paramH], [1, spec0H], [2, spec1H], [3, elemH]
  ]);

  function uploadSpecies(spec0F32, spec1F32) {
    rt.ulg_gpu_arena_write(spec0H, spec0F32);
    rt.ulg_gpu_arena_write(spec1H, spec1F32);
  }

  async function step({
    dt = 0.05,
    nSubsteps = 50,
    tempK = 1400.0,
    r0 = [1e8, 0.5, 15000.0, 1e-4],
    r1 = [5e9, 0.0, 12000.0, 2e-3],
    r2 = [2e7, 0.5, 16000.0, 0.25]
  } = {}) {
    const ab = new ArrayBuffer(80);
    const u32 = new Uint32Array(ab);
    const f32 = new Float32Array(ab);
    u32[0] = nCells >>> 0;
    u32[1] = nSubsteps >>> 0;
    f32[4] = dt;
    f32[5] = tempK;
    f32.set(r0, 8);
    f32.set(r1, 12);
    f32.set(r2, 16);
    rt.ulg_gpu_arena_write(paramH, new Uint8Array(ab));

    const encH = rt.ulg_gpu_encoder_begin('chem-ros2-step');
    rt.ulg_gpu_dispatch_pass(encH, [[pStep, bgStep, wg, 1, 1]], 'chem-ros2-pass');
    rt.ulg_gpu_submit(encH);

    const spec0 = await readFloat32(device, rt, spec0H, s0ReadH, nCells * 16);
    const spec1 = await readFloat32(device, rt, spec1H, s1ReadH, nCells * 16);
    const elements = await readFloat32(device, rt, elemH, elReadH, nCells * 16);
    return { spec0, spec1, elements, hasWorkgroupSize1: false };
  }

  return {
    schema: ULG2_FACILITIES_OPERATORS_SCHEMA,
    operatorId: 'chem-rosenbrock2',
    nCells,
    uploadSpecies,
    step,
    destroy() { rt.ulg_gpu_destroy_owned(owned); }
  };
}

// ============================================================================
// 4. Relativistic Accelerator Optics (Vay / Boris Symplectic Pusher)
// ============================================================================

export function createRelativisticVayBorisOperator(device, {
  nParticles = 256,
  wgslSource
} = {}) {
  if (!device) throw new TypeError('[ulg2-accel-vb] GPUDevice required');
  assertValidWgsl(wgslSource, 'ulg2-accel-vb');

  const rt = createUlgGpuHandleRuntime(device);
  const owned = [];
  const RW = GPU_USAGE.STORAGE | GPU_USAGE.COPY_SRC | GPU_USAGE.COPY_DST;
  const UNI = GPU_USAGE.UNIFORM | GPU_USAGE.COPY_DST;
  const alloc = (bytes, usage, label) => {
    const h = rt.ulg_gpu_arena_alloc(bytes, usage, label);
    owned.push(h);
    return h;
  };

  const wg = Math.max(1, Math.ceil(nParticles / 64));
  const pStep = rt.ulg_gpu_pipeline_compile(wgslSource, 'accel_vay_boris_step');
  const pRed1 = rt.ulg_gpu_pipeline_compile(wgslSource, 'accel_beam_reduce_pass1');
  const pRed2 = rt.ulg_gpu_pipeline_compile(wgslSource, 'accel_beam_reduce_pass2');

  const paramH = alloc(64, UNI, 'accel-params');
  const posH = alloc(nParticles * 16, RW, 'accel-pos');
  const uGamH = alloc(nParticles * 16, RW, 'accel-ugam');
  const partH = alloc(wg * 16, RW, 'accel-part');
  const uReadH = alloc(nParticles * 16, GPU_USAGE.MAP_READ | GPU_USAGE.COPY_DST, 'accel-u-read');
  const mReadH = alloc(16, GPU_USAGE.MAP_READ | GPU_USAGE.COPY_DST, 'accel-m-read');

  const bgStep = rt.ulg_gpu_bind_group_create(pStep, [[0, paramH], [1, posH], [2, uGamH]]);
  const bgRed1 = rt.ulg_gpu_bind_group_create(pRed1, [[0, paramH], [1, posH], [2, uGamH], [3, partH]]);
  const bgRed2 = rt.ulg_gpu_bind_group_create(pRed2, [[0, paramH], [3, partH]]);

  function uploadBeam(posQmF32, uGammaF32) {
    rt.ulg_gpu_arena_write(posH, posQmF32);
    rt.ulg_gpu_arena_write(uGamH, uGammaF32);
  }

  async function step({
    dt = 1e-8,
    nSubsteps = 200,
    pusherMode = 0, // 0 = Vay, 1 = Boris
    eField = [0, 0, 0],
    bField = [0, 0, 8.33],
    cLight = 2.99792458e8
  } = {}) {
    if (!(Number.isFinite(cLight) && cLight > 0)) {
      throw new RangeError('[ulg2-accel-vb] cLight must be finite and > 0');
    }
    const ab = new ArrayBuffer(64);
    const u32 = new Uint32Array(ab);
    const f32 = new Float32Array(ab);
    u32[0] = nParticles >>> 0;
    u32[1] = wg >>> 0;
    u32[2] = pusherMode >>> 0;
    u32[3] = nSubsteps >>> 0;
    f32[4] = dt;
    f32[5] = cLight;
    f32[6] = 1.0 / (cLight * cLight);
    f32[7] = 0.0;
    f32[8] = eField[0]; f32[9] = eField[1]; f32[10] = eField[2]; f32[11] = 0.0;
    f32[12] = bField[0]; f32[13] = bField[1]; f32[14] = bField[2]; f32[15] = 0.0;
    rt.ulg_gpu_arena_write(paramH, new Uint8Array(ab));

    const encH = rt.ulg_gpu_encoder_begin('accel-vb-step');
    rt.ulg_gpu_dispatch_pass(encH, [
      [pStep, bgStep, wg, 1, 1],
      [pRed1, bgRed1, wg, 1, 1],
      [pRed2, bgRed2, 1, 1, 1]
    ], 'accel-vb-pass');
    rt.ulg_gpu_submit(encH);

    const m = await readFloat32(device, rt, partH, mReadH, 16);
    const uGamma = await readFloat32(device, rt, uGamH, uReadH, nParticles * 16);
    const count = Math.max(1, m[3]);
    const invC2F64 = 1.0 / (cLight * cLight);
    let sumGamM1 = 0.0;
    for (let i = 0; i < nParticles; i++) {
      const ux = uGamma[4 * i + 0];
      const uy = uGamma[4 * i + 1];
      const uz = uGamma[4 * i + 2];
      const u2c2 = (ux * ux + uy * uy + uz * uz) * invC2F64;
      sumGamM1 += u2c2 / (1.0 + Math.sqrt(1.0 + u2c2));
    }
    return {
      meanGamma: m[0] / count,
      meanGammaMinus1: sumGamM1 / Math.max(1, nParticles),
      meanR2: m[1] / count,
      meanUMag: m[2] / count,
      uGamma,
      hasWorkgroupSize1: false
    };
  }

  return {
    schema: ULG2_FACILITIES_OPERATORS_SCHEMA,
    operatorId: 'accel-vay-boris',
    nParticles,
    uploadBeam,
    step,
    destroy() { rt.ulg_gpu_destroy_owned(owned); }
  };
}
