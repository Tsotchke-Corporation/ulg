/**
 * @file exactLedgerTreeGpu.js
 * @brief ULG 2.0 Step 5 — 9-Limb (288-Bit Signed, 2^-149 Quantum) Exact Ledger
 *        Workgroup Tree-Reduction Operator.
 *
 * Replaces legacy 16-bit chunk atomic scatter (which wraps u32 at 65,537
 * simultaneous writers) with a multi-level 64-wide workgroup SRAM tree
 * reduction supporting >100,000 simultaneous writers with ZERO u32 wrap,
 * 0-ULP 288-bit signed exactness matching `sphExactMassInventory.js`, and
 * statically read-only non-destructive `peekLedger` + epoch-fenced
 * `commitClearLedger`.
 */

import { createUlgGpuHandleRuntime } from '../runtime/gpuHandles.js';
import { createSphExactMassFormat } from '../../ulg-gpu-abi/src/sphExactMassInventory.js';
import { decodeSphExactSignedUnits } from '../../ulg-gpu-abi/src/sphExactSignedLedger.js';

export const EXACT_LEDGER_COMMIT_STATUS = Object.freeze({
  IDLE: 0,
  COMMITTED: 1,
  ERR_EPOCH_MISMATCH: 2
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
  if (firstIdx < 0) throw new Error('[ulg2-ledger] Emitted WGSL missing module markers');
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

function packLedgerParams({ count = 0, numGroups = 1, expectedEpoch = 0, mode = 0 }) {
  return new Uint32Array([count >>> 0, numGroups >>> 0, expectedEpoch >>> 0, mode >>> 0, 0, 0, 0, 0]);
}

function f32FromBits(bits) {
  const buf = new ArrayBuffer(4);
  new Uint32Array(buf)[0] = bits >>> 0;
  return new Float32Array(buf)[0];
}

export function createExactLedgerTreeOperator(device, {
  maxWriters = 262144,
  wgslSource
} = {}) {
  if (!device) throw new TypeError('[ulg2-ledger] GPUDevice required');
  if (typeof wgslSource !== 'string' || !wgslSource.length) {
    throw new TypeError('[ulg2-ledger] Eshkol-emitted wgslSource required');
  }
  if (wgslSource.includes('@workgroup_size(1)')) {
    throw new Error('[ulg2-ledger] Forbidden @workgroup_size(1) kernel detected');
  }
  if (!Number.isInteger(maxWriters) || maxWriters < 1) {
    throw new RangeError('[ulg2-ledger] maxWriters >= 1 required');
  }

  const format = createSphExactMassFormat({ wordCount: 9, quantumExponent: -149 });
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

  const pRedF32 = rt.ulg_gpu_pipeline_compile(mods.ledger_reduce_f32, 'exact_ledger_reduce_f32_pass1');
  const pRedLimbs = rt.ulg_gpu_pipeline_compile(mods.ledger_reduce_limbs, 'exact_ledger_reduce_limbs_pass');
  const pPeek = rt.ulg_gpu_pipeline_compile(mods.ledger_peek, 'exact_ledger_peek');
  const pAccum = rt.ulg_gpu_pipeline_compile(mods.ledger_commit, 'exact_ledger_accumulate');
  const pCommitClear = rt.ulg_gpu_pipeline_compile(mods.ledger_commit, 'exact_ledger_commit_clear');

  const maxGroups1 = Math.max(1, Math.ceil(maxWriters / 64));
  const inputBitsH = alloc(maxWriters * 4, RW, 'ledger-input-bits');
  const partialsAH = alloc(maxGroups1 * 10 * 4, RW, 'ledger-partials-a');
  const partialsBH = alloc(Math.max(1, Math.ceil(maxGroups1 / 64)) * 10 * 4, RW, 'ledger-partials-b');
  const stateH = alloc(64, RW, 'ledger-state');
  const peekOutH = alloc(64, RW, 'ledger-peek-out');
  const drainedOutH = alloc(64, RW, 'ledger-drained-out');
  const readH = alloc(64, GPU_USAGE.MAP_READ | GPU_USAGE.COPY_DST, 'ledger-readback');

  // Pre-allocate up to 4 stage uniform buffers (supports up to 64^4 = 16,777,216 writers)
  const stageParamHs = [0, 1, 2, 3].map((i) => alloc(32, UNI, `ledger-stage-u-${i}`));
  const accumParamH = alloc(32, UNI, 'ledger-accum-u');
  const peekParamH = alloc(32, UNI, 'ledger-peek-u');
  const clearParamH = alloc(32, UNI, 'ledger-clear-u');

  // Zero persistent ledger state initially
  rt.ulg_gpu_arena_write(stateH, new Uint32Array(16));

  const bgRedF32 = rt.ulg_gpu_bind_group_create(pRedF32, [
    [0, stageParamHs[0]], [1, inputBitsH], [2, partialsAH]
  ]);
  const bgRedAtoB1 = rt.ulg_gpu_bind_group_create(pRedLimbs, [
    [0, stageParamHs[1]], [1, partialsAH], [2, partialsBH]
  ]);
  const bgRedBtoA2 = rt.ulg_gpu_bind_group_create(pRedLimbs, [
    [0, stageParamHs[2]], [1, partialsBH], [2, partialsAH]
  ]);
  const bgRedAtoB3 = rt.ulg_gpu_bind_group_create(pRedLimbs, [
    [0, stageParamHs[3]], [1, partialsAH], [2, partialsBH]
  ]);

  const bgAccumA = rt.ulg_gpu_bind_group_create(pAccum, [
    [0, accumParamH], [1, partialsAH], [2, stateH]
  ]);
  const bgAccumB = rt.ulg_gpu_bind_group_create(pAccum, [
    [0, accumParamH], [1, partialsBH], [2, stateH]
  ]);
  const bgPeek = rt.ulg_gpu_bind_group_create(pPeek, [
    [1, stateH], [2, peekOutH]
  ]);
  const bgClear = rt.ulg_gpu_bind_group_create(pCommitClear, [
    [0, clearParamH], [2, stateH], [3, drainedOutH]
  ]);

  function decodeSnapshot(words) {
    const limbs = new Uint32Array(words.slice(0, 9));
    const exactUnits = decodeSphExactSignedUnits(limbs, format);
    return {
      limbs,
      exactUnits,
      epoch: words[9],
      writerCount: words[10],
      errorFlags: words[11],
      commitStatus: words[12],
      projectedF32Bits: words[13],
      projectedF32: f32FromBits(words[13])
    };
  }

  async function read16Words(bufH) {
    const enc = device.createCommandEncoder();
    enc.copyBufferToBuffer(rt.ulg_gpu_arena_get(bufH), 0, rt.ulg_gpu_arena_get(readH), 0, 64);
    device.queue.submit([enc.finish()]);
    const rb = rt.ulg_gpu_arena_get(readH);
    await rb.mapAsync(GPUMapMode.READ);
    const words = new Uint32Array(rb.getMappedRange().slice(0));
    rb.unmap();
    return words;
  }

  /**
   * Accumulate an arbitrary Float32Array (e.g., 100,000+ simultaneous writers)
   * into the persistent 288-bit signed exact ledger via multi-level 64-wide
   * workgroup tree reduction with ZERO atomics and ZERO u32 wrap.
   */
  function accumulateF32Array(f32Array) {
    if (!(f32Array instanceof Float32Array)) {
      throw new TypeError('[ulg2-ledger] accumulateF32Array requires a Float32Array');
    }
    const count = f32Array.length;
    if (count === 0) return;
    if (count > maxWriters) {
      throw new RangeError(`[ulg2-ledger] Writer count ${count} exceeds maxWriters ${maxWriters}`);
    }
    const bitsView = new Uint32Array(f32Array.buffer, f32Array.byteOffset, count);
    rt.ulg_gpu_arena_write(inputBitsH, bitsView);

    const g1 = Math.ceil(count / 64);
    rt.ulg_gpu_arena_write(stageParamHs[0], packLedgerParams({ count, numGroups: g1 }));
    const dispatches = [[pRedF32, bgRedF32, g1, 1, 1]];

    let rem = g1;
    let inA = true;
    let stageIdx = 1;
    while (rem > 1) {
      if (stageIdx >= stageParamHs.length) {
        throw new RangeError('[ulg2-ledger] Reduction depth exceeded');
      }
      const nextGroups = Math.ceil(rem / 64);
      rt.ulg_gpu_arena_write(stageParamHs[stageIdx], packLedgerParams({ count: rem, numGroups: nextGroups }));
      const bg = stageIdx === 1 ? bgRedAtoB1 : (stageIdx === 2 ? bgRedBtoA2 : bgRedAtoB3);
      dispatches.push([pRedLimbs, bg, nextGroups, 1, 1]);
      rem = nextGroups;
      inA = !inA;
      stageIdx++;
    }

    rt.ulg_gpu_arena_write(accumParamH, packLedgerParams({ count }));
    dispatches.push([pAccum, inA ? bgAccumA : bgAccumB, 1, 1, 1]);

    const encH = rt.ulg_gpu_encoder_begin('ledger-accum');
    rt.ulg_gpu_dispatch_pass(encH, dispatches, 'ledger-tree-reduce-accum');
    rt.ulg_gpu_submit(encH);
  }

  /** Non-destructive read-only peek: NEVER mutates persistent ledger state. */
  async function peekLedger() {
    rt.ulg_gpu_arena_write(peekParamH, packLedgerParams({}));
    const encH = rt.ulg_gpu_encoder_begin('ledger-peek');
    rt.ulg_gpu_dispatch_pass(encH, [[pPeek, bgPeek, 1, 1, 1]], 'ledger-peek-pass');
    rt.ulg_gpu_submit(encH);
    return decodeSnapshot(await read16Words(peekOutH));
  }

  /**
   * Epoch-fenced commit-clear drain: clears ledger ONLY if current epoch matches
   * `expectedEpoch`. Fails closed with `ERR_EPOCH_MISMATCH` otherwise, preserving
   * any newer in-flight totals.
   */
  async function commitClearLedger(expectedEpoch) {
    rt.ulg_gpu_arena_write(clearParamH, packLedgerParams({ expectedEpoch }));
    const encH = rt.ulg_gpu_encoder_begin('ledger-commit-clear');
    rt.ulg_gpu_dispatch_pass(encH, [[pCommitClear, bgClear, 1, 1, 1]], 'ledger-clear-pass');
    rt.ulg_gpu_submit(encH);
    const snap = decodeSnapshot(await read16Words(drainedOutH));
    return {
      ...snap,
      committed: snap.commitStatus === EXACT_LEDGER_COMMIT_STATUS.COMMITTED
    };
  }

  return {
    format,
    maxWriters,
    accumulateF32Array,
    peekLedger,
    commitClearLedger,
    destroy() {
      rt.ulg_gpu_destroy_owned(owned);
    }
  };
}
