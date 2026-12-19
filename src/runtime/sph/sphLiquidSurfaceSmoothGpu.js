import {
  computeBufferBinding,
  createCachedExplicitBindGroup,
  createCachedExplicitComputePipeline,
  unwrapWebGpuCacheDevice
} from '../webgpuComputeLayout.js';

// Canonical GPU smooth liquid isosurface reconstruction pass.
//
// Raw 1/r^2 metaball density fields carry an unbounded pole at every particle
// center (d -> 1e5 >> isolation), which forces marching-cubes linear edge
// interpolation toward outer voxel corners and corrupts finite-difference
// normals into radial single-particle spikes ("gnocchi" bumps/flutes on sparse
// or spreading liquid sheets).
//
// For every ordinary liquid surface slice (phaseId === 2, opticalStateId === 0,
// strictly material-agnostic), this pass:
//   1. Analytically inverts d(r) = (iso + sub)*R^2/r^2 - sub into an exact,
//      bounded, singularity-free linear signed distance field psi in [0, 2*iso]
//      satisfying psi(iso) = iso and antisymmetric across flat free surfaces.
//   2. Applies SO(3)-isotropic Euclidean morphological closing (dilate ->
//      separable 5-tap Gaussian curvature smoothing -> dual erode) plus a light
//      3-tap separable polish pass to fuse inter-particle gnocchi grooves and
//      pinched saddles into smooth continuous liquid sheets while preserving
//      flat-pool height, isolated droplet volume, and neighbor thermal glow.
//
// Runs strictly inside presentation command encoders (zero physics-step pass
// overhead, <= 3 bindings/stage, @workgroup_size(64), cached device buffers).

const GPU_BUFFER_USAGE = Object.freeze({
  STORAGE: globalThis.GPUBufferUsage?.STORAGE ?? 0x80,
  UNIFORM: globalThis.GPUBufferUsage?.UNIFORM ?? 0x40,
  COPY_DST: globalThis.GPUBufferUsage?.COPY_DST ?? 0x08
});

const PARAMS_BYTES = 32;
const PING_PONG_FLOATS_PER_CELL = 2; // vec2<f32>(psi, temperature_k)
const PASS_SLOTS_PER_SURFACE = 9;
const deviceStateCache = new WeakMap();

function getDeviceSmoothState(device) {
  const keyDev = unwrapWebGpuCacheDevice(device);
  let state = deviceStateCache.get(keyDev);
  if (!state) {
    state = {
      scratchA: null,
      scratchB: null,
      scratchCapacityCells: 0,
      paramsByKey: new Map(),
      pipelines: null
    };
    deviceStateCache.set(keyDev, state);
  }
  return state;
}

function ensureScratchBuffers(device, state, cellCount) {
  const requiredBytes = cellCount * PING_PONG_FLOATS_PER_CELL * Float32Array.BYTES_PER_ELEMENT;
  const maxBindingBytes = Number(device.limits?.maxStorageBufferBindingSize);
  if (Number.isFinite(maxBindingBytes) && maxBindingBytes > 0 && requiredBytes > maxBindingBytes) {
    return false;
  }
  if (state.scratchA && state.scratchB && state.scratchCapacityCells >= cellCount) {
    return true;
  }
  const nextCells = Math.max(cellCount, state.scratchCapacityCells * 2, 4096);
  const nextBytes = nextCells * PING_PONG_FLOATS_PER_CELL * Float32Array.BYTES_PER_ELEMENT;
  const clampedBytes = (Number.isFinite(maxBindingBytes) && maxBindingBytes > 0)
    ? Math.min(nextBytes, maxBindingBytes)
    : nextBytes;
  if (clampedBytes < requiredBytes) return false;
  const oldA = state.scratchA;
  const oldB = state.scratchB;
  state.scratchA = device.createBuffer({
    label: 'ulg-liquid-surface-smooth-scratch-a',
    size: clampedBytes,
    usage: GPU_BUFFER_USAGE.STORAGE
  });
  state.scratchB = device.createBuffer({
    label: 'ulg-liquid-surface-smooth-scratch-b',
    size: clampedBytes,
    usage: GPU_BUFFER_USAGE.STORAGE
  });
  state.scratchCapacityCells = Math.floor(
    clampedBytes / (PING_PONG_FLOATS_PER_CELL * Float32Array.BYTES_PER_ELEMENT)
  );
  if (oldA || oldB) {
    const retire = () => {
      try { oldA?.destroy?.(); } catch {}
      try { oldB?.destroy?.(); } catch {}
    };
    if (typeof device.queue?.onSubmittedWorkDone === 'function') {
      void device.queue.onSubmittedWorkDone().then(retire, retire);
    } else {
      retire();
    }
  }
  return true;
}

function getCachedParamsBuffer(device, state, key) {
  let buf = state.paramsByKey.get(key);
  if (!buf) {
    buf = device.createBuffer({
      label: `ulg-liquid-surface-smooth-params-${key}`,
      size: PARAMS_BYTES,
      usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
    });
    state.paramsByKey.set(key, buf);
  }
  return buf;
}

export const sphLiquidSurfaceSmoothWgsl = /* wgsl */ `
struct LiquidSmoothParams {
  resolution: u32,
  field_offset: u32,
  axis: u32,
  mode: u32,
  isolation: f32,
  subtract: f32,
  edge_penalty: f32,
  corner_penalty: f32,
};

const CELL_FLOATS: u32 = 8u;

fn cell_idx(x: i32, y: i32, z: i32, res: i32) -> u32 {
  let cx = clamp(x, 0, res - 1);
  let cy = clamp(y, 0, res - 1);
  let cz = clamp(z, 0, res - 1);
  return u32((cz * res + cy) * res + cx);
}

fn finite_nonneg(value: f32) -> f32 {
  let ok = value == value && abs(value) < 1.0e30 && value > 0.0;
  return select(0.0, value, ok);
}
`;

export const sphLiquidSurfaceSdfRemapWgsl = /* wgsl */ `
${sphLiquidSurfaceSmoothWgsl}

@group(0) @binding(0) var<uniform> params: LiquidSmoothParams;
@group(0) @binding(1) var<storage, read> field_rows: array<f32>;
@group(0) @binding(2) var<storage, read_write> dst_buf: array<vec2<f32>>;

@compute @workgroup_size(64)
fn sdf_remap(@builtin(global_invocation_id) id: vec3<u32>) {
  let res = params.resolution;
  let total = res * res * res;
  let cell = id.x;
  if (cell >= total) { return; }
  let row = (params.field_offset + cell) * CELL_FLOATS;
  let d = finite_nonneg(field_rows[row]);
  let t_k = finite_nonneg(field_rows[row + 4u]);
  let iso = max(params.isolation, 1.0e-6);
  let sub = max(params.subtract, 1.0e-6);
  let r_norm = sqrt((iso + sub) / (d + sub));
  let psi = iso * clamp(2.0 - r_norm, 0.0, 2.0);
  dst_buf[cell] = vec2<f32>(psi, select(0.0, t_k, d > 0.0));
}
`;

export const sphLiquidSurfaceMorphWgsl = /* wgsl */ `
${sphLiquidSurfaceSmoothWgsl}

@group(0) @binding(0) var<uniform> params: LiquidSmoothParams;
@group(0) @binding(1) var<storage, read> src_buf: array<vec2<f32>>;
@group(0) @binding(2) var<storage, read_write> dst_buf: array<vec2<f32>>;

@compute @workgroup_size(64)
fn morph_step(@builtin(global_invocation_id) id: vec3<u32>) {
  let res_u = params.resolution;
  let total = res_u * res_u * res_u;
  let cell = id.x;
  if (cell >= total) { return; }
  let xy = res_u * res_u;
  let z = i32(cell / xy);
  let rem = cell - u32(z) * xy;
  let y = i32(rem / res_u);
  let x = i32(rem - u32(y) * res_u);
  let res = i32(res_u);
  let iso = max(params.isolation, 1.0e-6);
  let max_psi = 2.0 * iso;
  let center = src_buf[cell];
  let is_erode = params.mode != 0u;
  var best_psi = center.x;
  var temp_sum = 0.0;
  var temp_w = 0.0;
  for (var dz: i32 = -1; dz <= 1; dz = dz + 1) {
    for (var dy: i32 = -1; dy <= 1; dy = dy + 1) {
      for (var dx: i32 = -1; dx <= 1; dx = dx + 1) {
        let manhattan = abs(dx) + abs(dy) + abs(dz);
        if (manhattan == 0) { continue; }
        let sample = src_buf[cell_idx(x + dx, y + dy, z + dz, res)];
        let pen = select(
          select(params.corner_penalty, params.edge_penalty, manhattan == 2),
          0.0,
          manhattan == 1
        );
        if (is_erode) {
          best_psi = min(best_psi, sample.x + pen);
        } else {
          best_psi = max(best_psi, sample.x - pen);
        }
        if (sample.y > 0.0 && sample.x > 0.0) {
          let w = sample.x / f32(manhattan);
          temp_sum += sample.y * w;
          temp_w += w;
        }
      }
    }
  }
  let out_psi = clamp(best_psi, 0.0, max_psi);
  let out_temp = select(
    select(0.0, temp_sum / max(temp_w, 1.0e-6), temp_w > 1.0e-6 && out_psi > 0.0),
    center.y,
    center.y > 0.0
  );
  dst_buf[cell] = vec2<f32>(out_psi, out_temp);
}
`;

export const sphLiquidSurfaceGaussian1dWgsl = /* wgsl */ `
${sphLiquidSurfaceSmoothWgsl}

@group(0) @binding(0) var<uniform> params: LiquidSmoothParams;
@group(0) @binding(1) var<storage, read> src_buf: array<vec2<f32>>;
@group(0) @binding(2) var<storage, read_write> dst_buf: array<vec2<f32>>;

fn sample_axis(x: i32, y: i32, z: i32, offset: i32, res: i32) -> vec2<f32> {
  if (params.axis == 0u) {
    return src_buf[cell_idx(x + offset, y, z, res)];
  }
  if (params.axis == 1u) {
    return src_buf[cell_idx(x, y + offset, z, res)];
  }
  return src_buf[cell_idx(x, y, z + offset, res)];
}

@compute @workgroup_size(64)
fn gaussian_1d(@builtin(global_invocation_id) id: vec3<u32>) {
  let res_u = params.resolution;
  let total = res_u * res_u * res_u;
  let cell = id.x;
  if (cell >= total) { return; }
  let xy = res_u * res_u;
  let z = i32(cell / xy);
  let rem = cell - u32(z) * xy;
  let y = i32(rem / res_u);
  let x = i32(rem - u32(y) * res_u);
  let res = i32(res_u);
  let s0 = sample_axis(x, y, z, 0, res);
  let sm1 = sample_axis(x, y, z, -1, res);
  let sp1 = sample_axis(x, y, z, 1, res);
  var out_psi = 0.0;
  var temp_sum = 0.0;
  var temp_w = 0.0;
  if (params.mode == 0u) {
    let sm2 = sample_axis(x, y, z, -2, res);
    let sp2 = sample_axis(x, y, z, 2, res);
    out_psi = 0.06136 * (sm2.x + sp2.x) + 0.24477 * (sm1.x + sp1.x) + 0.38774 * s0.x;
    if (sm2.y > 0.0) { let w = 0.06136 * max(sm2.x, 1.0e-4); temp_sum += sm2.y * w; temp_w += w; }
    if (sm1.y > 0.0) { let w = 0.24477 * max(sm1.x, 1.0e-4); temp_sum += sm1.y * w; temp_w += w; }
    if (s0.y > 0.0)  { let w = 0.38774 * max(s0.x, 1.0e-4);  temp_sum += s0.y * w;  temp_w += w; }
    if (sp1.y > 0.0) { let w = 0.24477 * max(sp1.x, 1.0e-4); temp_sum += sp1.y * w; temp_w += w; }
    if (sp2.y > 0.0) { let w = 0.06136 * max(sp2.x, 1.0e-4); temp_sum += sp2.y * w; temp_w += w; }
  } else {
    out_psi = 0.25 * (sm1.x + sp1.x) + 0.50 * s0.x;
    if (sm1.y > 0.0) { let w = 0.25 * max(sm1.x, 1.0e-4); temp_sum += sm1.y * w; temp_w += w; }
    if (s0.y > 0.0)  { let w = 0.50 * max(s0.x, 1.0e-4);  temp_sum += s0.y * w;  temp_w += w; }
    if (sp1.y > 0.0) { let w = 0.25 * max(sp1.x, 1.0e-4); temp_sum += sp1.y * w; temp_w += w; }
  }
  let out_temp = select(
    0.0,
    temp_sum / max(temp_w, 1.0e-6),
    temp_w > 1.0e-6 && out_psi > 1.0e-5
  );
  dst_buf[cell] = vec2<f32>(out_psi, out_temp);
}
`;

export const sphLiquidSurfaceWritebackWgsl = /* wgsl */ `
${sphLiquidSurfaceSmoothWgsl}

@group(0) @binding(0) var<uniform> params: LiquidSmoothParams;
@group(0) @binding(1) var<storage, read> src_buf: array<vec2<f32>>;
@group(0) @binding(2) var<storage, read_write> field_rows: array<f32>;

@compute @workgroup_size(64)
fn polish_z_writeback(@builtin(global_invocation_id) id: vec3<u32>) {
  let res_u = params.resolution;
  let total = res_u * res_u * res_u;
  let cell = id.x;
  if (cell >= total) { return; }
  let xy = res_u * res_u;
  let z = i32(cell / xy);
  let rem = cell - u32(z) * xy;
  let y = i32(rem / res_u);
  let x = i32(rem - u32(y) * res_u);
  let res = i32(res_u);
  let s0 = src_buf[cell_idx(x, y, z, res)];
  let sm1 = src_buf[cell_idx(x, y, z - 1, res)];
  let sp1 = src_buf[cell_idx(x, y, z + 1, res)];
  let out_psi = 0.25 * (sm1.x + sp1.x) + 0.50 * s0.x;
  let row = (params.field_offset + cell) * CELL_FLOATS;
  field_rows[row] = select(0.0, out_psi, out_psi > 1.0e-5);
  if (out_psi > 1.0e-5) {
    let orig_temp = finite_nonneg(field_rows[row + 4u]);
    if (orig_temp <= 0.0) {
      var temp_sum = 0.0;
      var temp_w = 0.0;
      if (sm1.y > 0.0) { let w = 0.25 * max(sm1.x, 1.0e-4); temp_sum += sm1.y * w; temp_w += w; }
      if (s0.y > 0.0)  { let w = 0.50 * max(s0.x, 1.0e-4);  temp_sum += s0.y * w;  temp_w += w; }
      if (sp1.y > 0.0) { let w = 0.25 * max(sp1.x, 1.0e-4); temp_sum += sp1.y * w; temp_w += w; }
      if (temp_w > 1.0e-6) {
        field_rows[row + 4u] = temp_sum / temp_w;
      }
    }
  }
}
`;

function ensurePipelines(device, state) {
  if (state.pipelines) return state.pipelines;
  const bindings = [
    computeBufferBinding(0, 'uniform'),
    computeBufferBinding(1, 'read-only-storage'),
    computeBufferBinding(2, 'storage')
  ];
  state.pipelines = Object.freeze({
    remap: createCachedExplicitComputePipeline(device, {
      cacheKey: 'ulg-liquid-surface-smooth-remap.v1',
      label: 'ulg-liquid-surface-smooth-remap',
      code: sphLiquidSurfaceSdfRemapWgsl,
      entryPoint: 'sdf_remap',
      bindings
    }),
    morph: createCachedExplicitComputePipeline(device, {
      cacheKey: 'ulg-liquid-surface-smooth-morph.v1',
      label: 'ulg-liquid-surface-smooth-morph',
      code: sphLiquidSurfaceMorphWgsl,
      entryPoint: 'morph_step',
      bindings
    }),
    gauss1d: createCachedExplicitComputePipeline(device, {
      cacheKey: 'ulg-liquid-surface-smooth-gauss1d.v1',
      label: 'ulg-liquid-surface-smooth-gauss1d',
      code: sphLiquidSurfaceGaussian1dWgsl,
      entryPoint: 'gaussian_1d',
      bindings
    }),
    writeback: createCachedExplicitComputePipeline(device, {
      cacheKey: 'ulg-liquid-surface-smooth-writeback.v1',
      label: 'ulg-liquid-surface-smooth-writeback',
      code: sphLiquidSurfaceWritebackWgsl,
      entryPoint: 'polish_z_writeback',
      bindings
    })
  });
  return state.pipelines;
}

function writeParams(device, buffer, {
  resolution,
  fieldOffset,
  axis = 0,
  mode = 0,
  isolation,
  subtract
}) {
  const words = new ArrayBuffer(PARAMS_BYTES);
  const u = new Uint32Array(words);
  const f = new Float32Array(words);
  u[0] = resolution >>> 0;
  u[1] = fieldOffset >>> 0;
  u[2] = axis >>> 0;
  u[3] = mode >>> 0;
  f[4] = isolation;
  f[5] = subtract;
  f[6] = 0.18 * isolation;
  f[7] = 0.32 * isolation;
  device.queue.writeBuffer(buffer, 0, words);
}

export function encodeSphLiquidIsosurfaceSmoothWebGpu({
  device,
  encoder,
  renderField
} = {}) {
  if (
    !device
    || !encoder
    || typeof device.createComputePipeline !== 'function'
    || typeof device.createBindGroupLayout !== 'function'
    || typeof device.createPipelineLayout !== 'function'
    || typeof device.createShaderModule !== 'function'
    || typeof device.createBuffer !== 'function'
    || typeof device.createBindGroup !== 'function'
    || typeof device.queue?.writeBuffer !== 'function'
    || typeof encoder.beginComputePass !== 'function'
    || !renderField?.fieldRowsBuffer
    || !Array.isArray(renderField?.surfaceTable?.metadata)
  ) {
    return null;
  }

  const liquidSurfaces = [];
  let maxCells = 0;
  for (let surfaceIndex = 0; surfaceIndex < renderField.surfaceTable.metadata.length; surfaceIndex += 1) {
    const entry = renderField.surfaceTable.metadata[surfaceIndex];
    if (
      Number(entry?.phaseId) !== 2
      || Number(entry?.opticalStateId || 0) !== 0
    ) {
      continue;
    }
    const resolution = Math.floor(Number(entry.resolution) || 0);
    const fieldOffset = Math.floor(Number(entry.fieldOffset) || 0);
    const isolation = Number(entry.isolation);
    const subtract = Number(entry.subtract);
    if (
      resolution < 4
      || fieldOffset < 0
      || !(isolation > 0)
      || !(subtract > 0)
    ) {
      continue;
    }
    const cells = resolution * resolution * resolution;
    maxCells = Math.max(maxCells, cells);
    liquidSurfaces.push({ surfaceIndex, resolution, fieldOffset, isolation, subtract, cells });
  }
  if (liquidSurfaces.length === 0) return null;

  const state = getDeviceSmoothState(device);
  if (!ensureScratchBuffers(device, state, maxCells)) return null;
  const pipelines = ensurePipelines(device, state);
  const fieldBuf = renderField.fieldRowsBuffer;
  const bufA = state.scratchA;
  const bufB = state.scratchB;

  const dispatchStep = (label, pipeObj, paramsBuf, srcBuf, dstBuf, workgroups) => {
    const bindGroup = createCachedExplicitBindGroup(device, {
      label: `${label}-bg`,
      layout: pipeObj.bindGroupLayout,
      entries: [
        { binding: 0, resource: { buffer: paramsBuf } },
        { binding: 1, resource: { buffer: srcBuf } },
        { binding: 2, resource: { buffer: dstBuf } }
      ]
    });
    const pass = encoder.beginComputePass({ label });
    pass.setPipeline(pipeObj.pipeline);
    pass.setBindGroup(0, bindGroup);
    pass.dispatchWorkgroups(workgroups);
    pass.end();
  };

  for (const surface of liquidSurfaces) {
    const wg = Math.ceil(surface.cells / 64);
    const baseKey = surface.surfaceIndex * PASS_SLOTS_PER_SURFACE;
    const stepConfigs = [
      { slot: 0, pipe: pipelines.remap, src: fieldBuf, dst: bufA, axis: 0, mode: 0, label: 'remap' },
      { slot: 1, pipe: pipelines.morph, src: bufA, dst: bufB, axis: 0, mode: 0, label: 'dilate' },
      { slot: 2, pipe: pipelines.gauss1d, src: bufB, dst: bufA, axis: 0, mode: 0, label: 'gauss-x' },
      { slot: 3, pipe: pipelines.gauss1d, src: bufA, dst: bufB, axis: 1, mode: 0, label: 'gauss-y' },
      { slot: 4, pipe: pipelines.gauss1d, src: bufB, dst: bufA, axis: 2, mode: 0, label: 'gauss-z' },
      { slot: 5, pipe: pipelines.morph, src: bufA, dst: bufB, axis: 0, mode: 1, label: 'erode' },
      { slot: 6, pipe: pipelines.gauss1d, src: bufB, dst: bufA, axis: 0, mode: 1, label: 'polish-x' },
      { slot: 7, pipe: pipelines.gauss1d, src: bufA, dst: bufB, axis: 1, mode: 1, label: 'polish-y' },
      { slot: 8, pipe: pipelines.writeback, src: bufB, dst: fieldBuf, axis: 2, mode: 1, label: 'writeback' }
    ];
    for (const step of stepConfigs) {
      const pBuf = getCachedParamsBuffer(device, state, baseKey + step.slot);
      writeParams(device, pBuf, {
        resolution: surface.resolution,
        fieldOffset: surface.fieldOffset,
        axis: step.axis,
        mode: step.mode,
        isolation: surface.isolation,
        subtract: surface.subtract
      });
      dispatchStep(
        `ulg-liquid-surface-smooth-${surface.surfaceIndex}-${step.label}`,
        step.pipe,
        pBuf,
        step.src,
        step.dst,
        wg
      );
    }
  }

  return Object.freeze({
    surfaceCount: liquidSurfaces.length,
    destroy() {}
  });
}
