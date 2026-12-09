/**
 * @file gpuHandles.js
 * @brief Synchronous opaque integer GPU handle table (`ulg_gpu_*`) bridging
 *        Eshkol WASM/VM orchestration and WebGPU / PeerCompute GPUHubManager
 *        with zero JSPI suspension and zero `mapAsync` in hot physics loops.
 */

const MAX_ALLOC_BYTES = 256 * 1024 * 1024; // 256 MiB Apple Metal safe cap

export function createUlgGpuHandleRuntime(device, { hub = null } = {}) {
  if (!device) {
    throw new TypeError('[ulg_gpu] Expected a live GPUDevice');
  }
  const buffers = new Map();
  const pipelines = new Map();
  const bindGroups = new Map();
  const encoders = new Map();
  let nextHandle = 1;

  function allocHandle(map, obj) {
    const h = nextHandle++;
    map.set(h, obj);
    return h;
  }

  return {
    device,
    hub,

    ulg_gpu_arena_alloc(byteLength, usage, label = 'ulg-arena') {
      if (typeof byteLength !== 'number' || !Number.isFinite(byteLength) || byteLength < 0 || byteLength > MAX_ALLOC_BYTES) {
        throw new RangeError(`[ulg_gpu] Invalid arena byteLength ${byteLength} (max ${MAX_ALLOC_BYTES})`);
      }
      const aligned = Math.max(16, Math.ceil(byteLength / 16) * 16);
      const buf = device.createBuffer({ label, size: aligned, usage });
      return allocHandle(buffers, buf);
    },

    ulg_gpu_arena_wrap(existingBuffer, label = 'wrapped') {
      if (!existingBuffer || typeof existingBuffer !== 'object') {
        throw new TypeError(`[ulg_gpu] Invalid external GPUBuffer for ${label}`);
      }
      return allocHandle(buffers, existingBuffer);
    },

    ulg_gpu_arena_get(handle) {
      const buf = buffers.get(handle);
      if (!buf) throw new RangeError(`[ulg_gpu] Invalid buffer handle ${handle}`);
      return buf;
    },

    ulg_gpu_arena_write(handle, data, offsetBytes = 0) {
      device.queue.writeBuffer(this.ulg_gpu_arena_get(handle), offsetBytes, data);
    },

    ulg_gpu_pipeline_compile(code, entryPoint, label = entryPoint) {
      const module = device.createShaderModule({ label, code });
      const pipe = device.createComputePipeline({
        label,
        layout: 'auto',
        compute: { module, entryPoint }
      });
      return allocHandle(pipelines, pipe);
    },

    ulg_gpu_pipeline_get(handle) {
      const pipe = pipelines.get(handle);
      if (!pipe) throw new RangeError(`[ulg_gpu] Invalid pipeline handle ${handle}`);
      return pipe;
    },

    ulg_gpu_bind_group_create(pipeHandle, entries) {
      const pipe = this.ulg_gpu_pipeline_get(pipeHandle);
      const bg = device.createBindGroup({
        layout: pipe.getBindGroupLayout(0),
        entries: entries.map(([binding, bufHandle]) => ({
          binding,
          resource: { buffer: this.ulg_gpu_arena_get(bufHandle) }
        }))
      });
      return allocHandle(bindGroups, bg);
    },

    ulg_gpu_bind_group_get(handle) {
      const bg = bindGroups.get(handle);
      if (!bg) throw new RangeError(`[ulg_gpu] Invalid bind group handle ${handle}`);
      return bg;
    },

    ulg_gpu_encoder_begin(label = 'ulg-batch') {
      const enc = device.createCommandEncoder({ label });
      return allocHandle(encoders, enc);
    },

    ulg_gpu_encoder_wrap(existingEncoder) {
      if (!existingEncoder) throw new TypeError('[ulg_gpu] Invalid GPUCommandEncoder');
      return allocHandle(encoders, existingEncoder);
    },

    ulg_gpu_encoder_release(encHandle) {
      encoders.delete(encHandle);
    },

    ulg_gpu_dispatch_pass(encHandle, dispatches, label = 'ulg-compute-pass') {
      const enc = encoders.get(encHandle);
      if (!enc) throw new RangeError(`[ulg_gpu] Invalid encoder handle ${encHandle}`);
      const pass = enc.beginComputePass({ label });
      for (let i = 0; i < dispatches.length; i += 1) {
        const item = dispatches[i];
        if (Array.isArray(item)) {
          const [pipeH, bgH, wx, wy = 1, wz = 1] = item;
          pass.setPipeline(this.ulg_gpu_pipeline_get(pipeH));
          pass.setBindGroup(0, this.ulg_gpu_bind_group_get(bgH));
          pass.dispatchWorkgroups(wx, wy, wz);
        } else if (item && item.indirect) {
          pass.setPipeline(this.ulg_gpu_pipeline_get(item.pipeH));
          pass.setBindGroup(0, this.ulg_gpu_bind_group_get(item.bgH));
          pass.dispatchWorkgroupsIndirect(
            this.ulg_gpu_arena_get(item.indirectBufH),
            item.offsetBytes || 0
          );
        } else {
          throw new TypeError(`[ulg_gpu] Malformed dispatch descriptor at index ${i}`);
        }
      }
      pass.end();
    },

    ulg_gpu_submit(encHandle) {
      const enc = encoders.get(encHandle);
      if (!enc) throw new RangeError(`[ulg_gpu] Invalid encoder handle ${encHandle}`);
      encoders.delete(encHandle);
      device.queue.submit([enc.finish()]);
    },

    ulg_gpu_destroy_owned(ownedHandles) {
      for (const h of ownedHandles) {
        const b = buffers.get(h);
        if (b) {
          try { b.destroy(); } catch {}
          buffers.delete(h);
        }
      }
      buffers.clear();
      pipelines.clear();
      bindGroups.clear();
      encoders.clear();
    }
  };
}
