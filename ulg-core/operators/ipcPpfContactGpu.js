/**
 * @file ipcPpfContactGpu.js
 * @brief ULG 2.0 Step 5 — Unified Eshkol IPC-PPF Contact Solver Operator.
 *
 * Replaces legacy CAS-spin `ppfContactSolverGpu.js` with:
 *   - Smooth C^2 IPC log-barrier + symbolic AD b'(d), b''(d) from `ipc_ppf_contact.esk`
 *   - ZERO CAS spin loops (`atomicCompareExchangeWeak` strictly forbidden!)
 *   - Deterministic O(1) edge-colored Gauss-Seidel + deterministic CSR gather
 *   - Explicit fail-closed `ERR_CAPACITY_BIT` (bit 0) on pair buffer overflow
 *   - Exact linear & angular momentum conserving symmetric Delassus impulse
 */

import { createUlgGpuHandleRuntime } from '../runtime/gpuHandles.js';

export const IPC_STATUS_BITS = Object.freeze({
  ERR_CAPACITY: 1,
  ERR_INTERPENETRATION: 2,
  ERR_NONFINITE: 4
});

const GPU_USAGE = {
  MAP_READ: 0x0001,
  COPY_SRC: 0x0004,
  COPY_DST: 0x0008,
  UNIFORM: 0x0040,
  STORAGE: 0x0080
};

function splitModules(wgslText) {
  const marker = '// === MODULE: ';
  const firstIdx = wgslText.indexOf(marker);
  if (firstIdx < 0) throw new Error('[ulg2-ipc] Emitted WGSL missing module markers');
  const prelude = wgslText.slice(0, firstIdx);
  const parts = wgslText.slice(firstIdx).split(marker).filter(Boolean);
  const modules = Object.create(null);
  for (const part of parts) {
    const nl = part.indexOf('\n');
    const name = part.slice(0, nl).replace(/\s*===\s*$/, '').trim();
    modules[name] = `${prelude}\n${part.slice(nl + 1)}`;
  }
  return modules;
}

function packIpcParams({
  bodyCount, maxPairs, activeColor, numColors, dt, dHat, kappa,
  restitution, muFriction, broadMargin, totalCandidatePairs
}) {
  const buf = new ArrayBuffer(48);
  const u32 = new Uint32Array(buf);
  const f32 = new Float32Array(buf);
  u32[0] = bodyCount >>> 0;
  u32[1] = maxPairs >>> 0;
  u32[2] = activeColor >>> 0;
  u32[3] = numColors >>> 0;
  f32[4] = dt;
  f32[5] = dHat;
  f32[6] = kappa;
  f32[7] = restitution;
  f32[8] = muFriction;
  f32[9] = broadMargin;
  u32[10] = totalCandidatePairs >>> 0;
  u32[11] = 0;
  return new Uint8Array(buf);
}

/**
 * Compute exact total linear momentum P and angular momentum L = sum(x x m v + I w)
 * plus minimum pairwise surface gap d_min across all bodies on host for receipts.
 */
export function computeRigidSystemInvariants(bodiesF32, bodyCount) {
  let px = 0, py = 0, pz = 0;
  let lx = 0, ly = 0, lz = 0;
  let ke = 0;
  let dMin = Infinity;
  for (let i = 0; i < bodyCount; i++) {
    const o = i * 16;
    const x = bodiesF32[o + 0], y = bodiesF32[o + 1], z = bodiesF32[o + 2], rad = bodiesF32[o + 3];
    const vx = bodiesF32[o + 4], vy = bodiesF32[o + 5], vz = bodiesF32[o + 6], w = bodiesF32[o + 7];
    const wx = bodiesF32[o + 8], wy = bodiesF32[o + 9], wz = bodiesF32[o + 10], iinv = bodiesF32[o + 11];
    if (w > 0) {
      const m = bodiesF32[o + 15] > 0 ? bodiesF32[o + 15] : (1.0 / w);
      const inert = iinv > 0 ? 1.0 / iinv : 0.0;
      const mvx = m * vx, mvy = m * vy, mvz = m * vz;
      px += mvx; py += mvy; pz += mvz;
      lx += (y * mvz - z * mvy) + inert * wx;
      ly += (z * mvx - x * mvz) + inert * wy;
      lz += (x * mvy - y * mvx) + inert * wz;
      ke += 0.5 * m * (vx * vx + vy * vy + vz * vz) + 0.5 * inert * (wx * wx + wy * wy + wz * wz);
    }
    for (let j = i + 1; j < bodyCount; j++) {
      const oj = j * 16;
      const dx = x - bodiesF32[oj + 0];
      const dy = y - bodiesF32[oj + 1];
      const dz = z - bodiesF32[oj + 2];
      const gap = Math.hypot(dx, dy, dz) - (rad + bodiesF32[oj + 3]);
      if (gap < dMin) dMin = gap;
    }
  }
  return { P: [px, py, pz], L: [lx, ly, lz], ke, dMin };
}

export function createIpcPpfContactOperator(device, {
  bodyCount,
  maxPairs = Math.max(1, (bodyCount * (bodyCount - 1)) >> 1),
  wgslSource
} = {}) {
  if (!device) throw new TypeError('[ulg2-ipc] GPUDevice required');
  if (typeof wgslSource !== 'string' || !wgslSource.length) {
    throw new TypeError('[ulg2-ipc] Eshkol-emitted wgslSource required');
  }
  // Fail-closed architectural gates: ZERO CAS spin loops and ZERO serial wg(1) kernels
  if (wgslSource.includes('atomicCompareExchangeWeak')) {
    throw new Error('[ulg2-ipc] Forbidden atomicCompareExchangeWeak CAS spin loop detected');
  }
  if (wgslSource.includes('@workgroup_size(1)')) {
    throw new Error('[ulg2-ipc] Forbidden @workgroup_size(1) kernel detected');
  }
  if (!Number.isInteger(bodyCount) || bodyCount < 2) {
    throw new RangeError('[ulg2-ipc] bodyCount >= 2 required');
  }

  const rt = createUlgGpuHandleRuntime(device);
  const mods = splitModules(wgslSource);
  const owned = [];
  const RW = GPU_USAGE.STORAGE | GPU_USAGE.COPY_SRC | GPU_USAGE.COPY_DST;
  const UNI = GPU_USAGE.UNIFORM | GPU_USAGE.COPY_DST;
  const alloc = (bytes, usage, label) => {
    const h = rt.ulg_gpu_arena_alloc(bytes, usage, label);
    owned.push(h);
    return h;
  };

  const numColors = (bodyCount & 1) === 0 ? bodyCount - 1 : bodyCount;
  const totalCandidatePairs = (bodyCount * (bodyCount - 1)) / 2;

  const pClearErrors = rt.ulg_gpu_pipeline_compile(mods.ipc_broadphase, 'ipc_clear_error_flags');
  const pClearStep = rt.ulg_gpu_pipeline_compile(mods.ipc_broadphase, 'ipc_clear_step_counters');
  const pDetect = rt.ulg_gpu_pipeline_compile(mods.ipc_broadphase, 'ipc_detect_pairs');
  const pFinalize = rt.ulg_gpu_pipeline_compile(mods.ipc_broadphase, 'ipc_finalize_pairs');
  const pSolveColor = rt.ulg_gpu_pipeline_compile(mods.ipc_colored_solve, 'ipc_colored_gs_pass');
  const pIntegrate = rt.ulg_gpu_pipeline_compile(mods.ipc_colored_solve, 'ipc_integrate_bodies');
  const pCsrGather = rt.ulg_gpu_pipeline_compile(mods.ipc_csr_gather, 'ipc_csr_barrier_gather');

  const bodiesBytes = bodyCount * 64;
  const bodiesH = alloc(bodiesBytes, RW, 'ipc-bodies');
  const bodiesAltH = alloc(bodiesBytes, RW, 'ipc-bodies-alt');
  const pairsH = alloc(Math.max(1, maxPairs) * 16, RW, 'ipc-pairs');
  const statusH = alloc(16, RW, 'ipc-status');
  const bodiesReadH = alloc(bodiesBytes, GPU_USAGE.MAP_READ | GPU_USAGE.COPY_DST, 'ipc-bodies-read');
  const statusReadH = alloc(16, GPU_USAGE.MAP_READ | GPU_USAGE.COPY_DST, 'ipc-status-read');

  // Dedicated per-color uniform buffers so all color passes execute in a single command batch
  const colorParamHs = [];
  const colorSolveBgs = [];
  for (let c = 0; c < numColors; c++) {
    const uh = alloc(48, UNI, `ipc-color-u-${c}`);
    colorParamHs.push(uh);
    colorSolveBgs.push(rt.ulg_gpu_bind_group_create(pSolveColor, [
      [0, uh], [1, bodiesH], [2, pairsH], [3, statusH]
    ]));
  }
  const baseParamH = colorParamHs[0];
  const bgClearErrors = rt.ulg_gpu_bind_group_create(pClearErrors, [[3, statusH]]);
  const bgClearStep = rt.ulg_gpu_bind_group_create(pClearStep, [[3, statusH]]);
  const bgDetect = rt.ulg_gpu_bind_group_create(pDetect, [
    [0, baseParamH], [1, bodiesH], [2, pairsH], [3, statusH]
  ]);
  const bgFinalize = rt.ulg_gpu_bind_group_create(pFinalize, [[0, baseParamH], [3, statusH]]);
  const bgIntegrate = rt.ulg_gpu_bind_group_create(pIntegrate, [[0, baseParamH], [1, bodiesH]]);

  // Cached reusable CSR buffers/bind group (zero per-call GPU leaks)
  let csrOffBuf = null;
  let csrOffCap = 0;
  let csrNbBuf = null;
  let csrNbCap = 0;
  let csrBg = null;

  function writeBodies(bodiesF32) {
    if (bodiesF32.length !== bodyCount * 16) {
      throw new RangeError(`[ulg2-ipc] Expected ${bodyCount * 16} floats, got ${bodiesF32.length}`);
    }
    rt.ulg_gpu_arena_write(bodiesH, bodiesF32);
  }

  function stepSubsteps({
    numSubsteps = 1,
    dt = 0.002,
    dHat = 0.04,
    kappa = 2.0e3,
    restitution = 0.85,
    muFriction = 0.35,
    broadMargin = 0.02
  } = {}) {
    for (let c = 0; c < numColors; c++) {
      rt.ulg_gpu_arena_write(colorParamHs[c], packIpcParams({
        bodyCount,
        maxPairs,
        activeColor: c,
        numColors,
        dt,
        dHat,
        kappa,
        restitution,
        muFriction,
        broadMargin,
        totalCandidatePairs
      }));
    }

    const wgDetect2d = Math.max(1, Math.ceil(bodyCount / 8));
    const wgPairs = Math.max(1, Math.ceil(maxPairs / 64));
    const wgBodies = Math.max(1, Math.ceil(bodyCount / 64));

    const encH = rt.ulg_gpu_encoder_begin('ipc-step');
    const dispatches = [
      // Clear sticky error flags & impulse count ONLY before substep 0
      [pClearErrors, bgClearErrors, 1, 1, 1]
    ];
    for (let s = 0; s < numSubsteps; s++) {
      if (s > 0) {
        // Clear only per-substep pair counters [1..2], preserving sticky error flags [0] and impulse count [3]
        dispatches.push([pClearStep, bgClearStep, 1, 1, 1]);
      }
      dispatches.push([pDetect, bgDetect, wgDetect2d, wgDetect2d, 1]);
      dispatches.push([pFinalize, bgFinalize, 1, 1, 1]);
      for (let c = 0; c < numColors; c++) {
        dispatches.push([pSolveColor, colorSolveBgs[c], wgPairs, 1, 1]);
      }
      dispatches.push([pIntegrate, bgIntegrate, wgBodies, 1, 1]);
    }
    rt.ulg_gpu_dispatch_pass(encH, dispatches, 'ipc-colored-gs-substeps');
    rt.ulg_gpu_submit(encH);
  }

  async function runCsrGatherPass({
    csrOffsets,
    csrNeighbors,
    dt = 0.002,
    dHat = 0.04,
    kappa = 2.0e3
  }) {
    const needOff = Math.max(16, Math.ceil(csrOffsets.byteLength / 16) * 16);
    const needNb = Math.max(16, Math.ceil(csrNeighbors.byteLength / 16) * 16);
    if (!csrOffBuf || needOff > csrOffCap || !csrNbBuf || needNb > csrNbCap) {
      if (csrOffBuf || csrNbBuf) {
        await device.queue.onSubmittedWorkDone();
      }
      if (!csrOffBuf || needOff > csrOffCap) {
        try { csrOffBuf?.destroy(); } catch {}
        csrOffCap = needOff;
        csrOffBuf = device.createBuffer({ label: 'ipc-csr-off', size: csrOffCap, usage: RW });
      }
      if (!csrNbBuf || needNb > csrNbCap) {
        try { csrNbBuf?.destroy(); } catch {}
        csrNbCap = needNb;
        csrNbBuf = device.createBuffer({ label: 'ipc-csr-nb', size: csrNbCap, usage: RW });
      }
      csrBg = device.createBindGroup({
        layout: rt.ulg_gpu_pipeline_get(pCsrGather).getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: rt.ulg_gpu_arena_get(baseParamH) } },
          { binding: 1, resource: { buffer: rt.ulg_gpu_arena_get(bodiesH) } },
          { binding: 2, resource: { buffer: rt.ulg_gpu_arena_get(bodiesAltH) } },
          { binding: 3, resource: { buffer: csrOffBuf } },
          { binding: 4, resource: { buffer: csrNbBuf } }
        ]
      });
    }
    device.queue.writeBuffer(csrOffBuf, 0, csrOffsets);
    device.queue.writeBuffer(csrNbBuf, 0, csrNeighbors);
    rt.ulg_gpu_arena_write(baseParamH, packIpcParams({
      bodyCount, maxPairs, activeColor: 0, numColors,
      dt, dHat, kappa, restitution: 0, muFriction: 0, broadMargin: 0, totalCandidatePairs
    }));
    const enc = device.createCommandEncoder({ label: 'ipc-csr-gather' });
    const pass = enc.beginComputePass({ label: 'ipc-csr-gather-pass' });
    pass.setPipeline(rt.ulg_gpu_pipeline_get(pCsrGather));
    pass.setBindGroup(0, csrBg);
    pass.dispatchWorkgroups(Math.ceil(bodyCount / 64), 1, 1);
    pass.end();
    enc.copyBufferToBuffer(rt.ulg_gpu_arena_get(bodiesAltH), 0, rt.ulg_gpu_arena_get(bodiesH), 0, bodiesBytes);
    device.queue.submit([enc.finish()]);
  }

  async function readState() {
    const enc = device.createCommandEncoder();
    enc.copyBufferToBuffer(rt.ulg_gpu_arena_get(bodiesH), 0, rt.ulg_gpu_arena_get(bodiesReadH), 0, bodiesBytes);
    enc.copyBufferToBuffer(rt.ulg_gpu_arena_get(statusH), 0, rt.ulg_gpu_arena_get(statusReadH), 0, 16);
    device.queue.submit([enc.finish()]);

    const br = rt.ulg_gpu_arena_get(bodiesReadH);
    const sr = rt.ulg_gpu_arena_get(statusReadH);
    await Promise.all([br.mapAsync(GPUMapMode.READ), sr.mapAsync(GPUMapMode.READ)]);
    const bodies = new Float32Array(br.getMappedRange().slice(0));
    const st = new Uint32Array(sr.getMappedRange().slice(0));
    br.unmap();
    sr.unmap();

    return {
      bodies,
      status: {
        errorMask: st[0],
        errCapacity: (st[0] & IPC_STATUS_BITS.ERR_CAPACITY) !== 0,
        errInterpenetration: (st[0] & IPC_STATUS_BITS.ERR_INTERPENETRATION) !== 0,
        rawPairCount: st[1],
        activePairCount: st[2],
        impulseCount: st[3]
      },
      invariants: computeRigidSystemInvariants(bodies, bodyCount)
    };
  }

  return {
    bodyCount,
    maxPairs,
    numColors,
    hasCasSpinLoop: false,
    writeBodies,
    stepSubsteps,
    runCsrGatherPass,
    readState,
    destroy() {
      try { csrOffBuf?.destroy(); } catch {}
      try { csrNbBuf?.destroy(); } catch {}
      csrOffBuf = null;
      csrNbBuf = null;
      csrBg = null;
      rt.ulg_gpu_destroy_owned(owned);
    }
  };
}
