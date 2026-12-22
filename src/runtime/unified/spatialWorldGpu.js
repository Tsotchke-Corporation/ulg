// ONE Canonical GPU Spatial Authority (`src/runtime/unified/spatialWorldGpu.js`)
//
// Owns ALL resident GPU state buffers for a `SpatialWorld` in strict SI units (meters,
// seconds, kilograms, Pascals, Kelvin, Tesla, Amperes):
//   - ActiveGrid3D (Fluid/Gas/Multiphase FVM cells, EM/MHD cells, Multigroup Neutron cells)
//   - UnifiedShellMesh (64-byte UnifiedSolidNode + 80-byte UnifiedShellElem, shared with renderer!)
//   - Relativistic 6D Accelerator Beam Particles (48-byte UnifiedBeamParticle)
//   - Passively Advected Visualization Tracers (32-byte UnifiedTracer)
//   - Shared Material Closure Bank buffer (128-byte UnifiedMatRow)
//   - Shared Gate-0 `fft3dWebGpu` workspace (when periodic spectral Poisson/EM is enabled)
//
// ZERO JS lineage/authentication/retirement/receipt ceremony.
// ZERO private grids owned by individual operators: every operator receives its spatial
// views exclusively from this `SpatialWorld`.

import {
  ULG_UNIFIED_ABI_SCHEMA,
  UNIFIED_MAT_ROW_BYTES,
  UNIFIED_SOLID_NODE_BYTES,
  UNIFIED_SHELL_ELEM_BYTES,
  UNIFIED_FLUID_CELL_BYTES,
  UNIFIED_EM_CELL_BYTES,
  UNIFIED_NEUTRON_CELL_BYTES,
  UNIFIED_BEAM_PARTICLE_BYTES,
  UNIFIED_TRACER_BYTES,
  UNIFIED_MPM_PARTICLE_BYTES,
  UNIFIED_MPM_META_BYTES,
  UNIFIED_MPM_GEOM_BYTES,
  UNIFIED_MPM_BOND_BYTES,
  UNIFIED_MPM_XPBD_ACCUM_BYTES,
  UNIFIED_MPM_MELT_VOXEL_BYTES,
  UNIFIED_MPM_GRID_NODE_BYTES,
  UNIFIED_SOLID_VOXEL_BYTES,
  UNIFIED_WRENCH_BYTES,
  UNIFIED_FLUID_ABI_WGSL,
  UNIFIED_EM_ABI_WGSL,
  UNIFIED_NEUTRON_ABI_WGSL,
  GPU_BUFFER_USAGE
} from './unifiedAbi.js';
import { buildUnifiedMaterialClosureBank } from './materialClosureBank.js';
import { buildUnifiedEshkolClosureBank } from './unifiedEshkolClosures.js';
import { createFft3dWorkspaceWebGpu } from '../gpuMath/fft3dWebGpu.js';
import { LAW_SPATIAL_AUTHORITIES } from '../sph/lawAdapterContract.js';
import {
  createSchroederScaleAtlasPlan,
  createSchroederScaleChartDescriptor,
  packSchroederScaleAtlasChartTable
} from '../../../ulg-gpu-abi/src/schroederSpatialScaleAtlas.js';
import {
  createSchroederSpatialDirectoryBuilderGpu
} from '../sph/schroederSpatialDirectoryGpu.js';
import {
  createSchroederFieldTreeGpu
} from './schroederFieldTreeGpu.js';

export const ULG_SPATIAL_WORLD_SCHEMA = 'ulg.unified.spatial-world.v1';

// Exact 3D Volume-Overlap Conservative Eulerian Domain Remap (`@workgroup_size(4, 4, 4)`)
// Conserves total fluid mass/momentum/energy, neutron population/precursors, and EM fields
// across dynamic voxel-zone expansions and Galilean shifts (newly uncovered outer cells
// initialize seamlessly to exact ambient atmosphere / zero radiation).
const REMAP_DOMAIN_HEADER_WGSL = /* wgsl */ `
struct DomainRemapParams {
  dims: vec4<u32>,     // xyz = nx, ny, nz, w = eos_mode
  old_min: vec4<f32>,  // xyz = old domain min (m), w = p_amb (Pa)
  old_dx: vec4<f32>,   // xyz = old dx, dy, dz (m), w = t_amb (K)
  new_min: vec4<f32>,  // xyz = new domain min (m), w = rho_amb (kg/m^3)
  new_dx: vec4<f32>,   // xyz = new dx, dy, dz (m), w = cv_amb (J/kg/K)
};

fn r_idx(ix: u32, iy: u32, iz: u32, dims: vec3<u32>) -> u32 {
  return (iz * dims.y + iy) * dims.x + ix;
}
`;

const REMAP_FLUID_DOMAIN_WGSL = /* wgsl */ `
${UNIFIED_FLUID_ABI_WGSL}
${REMAP_DOMAIN_HEADER_WGSL}
@group(0) @binding(0) var<uniform> rp: DomainRemapParams;
@group(0) @binding(1) var<storage, read> fluid_in: array<UnifiedFluidCell>;
@group(0) @binding(2) var<storage, read_write> fluid_out: array<UnifiedFluidCell>;

@compute @workgroup_size(4, 4, 4)
fn remap_fluid_domain(@builtin(global_invocation_id) gid: vec3<u32>) {
  let dims = rp.dims.xyz;
  if (gid.x >= dims.x || gid.y >= dims.y || gid.z >= dims.z) { return; }
  let dst_idx = r_idx(gid.x, gid.y, gid.z, dims);

  let n0 = rp.new_min.xyz + vec3<f32>(f32(gid.x), f32(gid.y), f32(gid.z)) * rp.new_dx.xyz;
  let n1 = n0 + rp.new_dx.xyz;
  let inv_new_d = vec3<f32>(1.0) / max(rp.new_dx.xyz, vec3<f32>(1.0e-5));
  let inv_old_d = vec3<f32>(1.0) / max(rp.old_dx.xyz, vec3<f32>(1.0e-5));

  let ox_lo = max(0i, i32(floor((n0.x - rp.old_min.x) * inv_old_d.x)));
  let ox_hi = min(i32(dims.x) - 1i, i32(floor((n1.x - rp.old_min.x) * inv_old_d.x)));
  let oy_lo = max(0i, i32(floor((n0.y - rp.old_min.y) * inv_old_d.y)));
  let oy_hi = min(i32(dims.y) - 1i, i32(floor((n1.y - rp.old_min.y) * inv_old_d.y)));
  let oz_lo = max(0i, i32(floor((n0.z - rp.old_min.z) * inv_old_d.z)));
  let oz_hi = min(i32(dims.z) - 1i, i32(floor((n1.z - rp.old_min.z) * inv_old_d.z)));

  var sum_c0 = vec4<f32>(0.0);
  var sum_c1 = vec4<f32>(0.0);
  var sum_aux_xyw = vec3<f32>(0.0);
  var sum_prim_z = 0.0;
  var max_peak_p = rp.old_min.w;
  var w_sum = 0.0;

  if (ox_lo <= ox_hi && oy_lo <= oy_hi && oz_lo <= oz_hi) {
    let cx_end = min(ox_hi, ox_lo + 7i);
    let cy_end = min(oy_hi, oy_lo + 7i);
    let cz_end = min(oz_hi, oz_lo + 7i);
    for (var oz = oz_lo; oz <= cz_end; oz = oz + 1i) {
      let o_z0 = rp.old_min.z + f32(oz) * rp.old_dx.z;
      let wz = max(0.0, min(n1.z, o_z0 + rp.old_dx.z) - max(n0.z, o_z0)) * inv_new_d.z;
      if (wz <= 0.0) { continue; }
      for (var oy = oy_lo; oy <= cy_end; oy = oy + 1i) {
        let o_y0 = rp.old_min.y + f32(oy) * rp.old_dx.y;
        let wy = max(0.0, min(n1.y, o_y0 + rp.old_dx.y) - max(n0.y, o_y0)) * inv_new_d.y;
        if (wy <= 0.0) { continue; }
        let wyz = wy * wz;
        for (var ox = ox_lo; ox <= cx_end; ox = ox + 1i) {
          let o_x0 = rp.old_min.x + f32(ox) * rp.old_dx.x;
          let wx = max(0.0, min(n1.x, o_x0 + rp.old_dx.x) - max(n0.x, o_x0)) * inv_new_d.x;
          if (wx <= 0.0) { continue; }
          let w = wx * wyz;
          let src = fluid_in[r_idx(u32(ox), u32(oy), u32(oz), dims)];
          sum_c0 = sum_c0 + w * src.cons0;
          sum_c1 = sum_c1 + w * src.cons1;
          sum_aux_xyw = sum_aux_xyw + w * vec3<f32>(src.aux.x, src.aux.y, src.aux.w);
          sum_prim_z = sum_prim_z + w * src.prim.z;
          max_peak_p = max(max_peak_p, max(src.prim.x, src.aux.z));
          w_sum = w_sum + w;
        }
      }
    }
  }

  let p_amb = rp.old_min.w;
  let t_amb = max(200.0, rp.old_dx.w);
  let rho_amb = max(0.05, rp.new_min.w);
  let cv_amb = max(200.0, rp.new_dx.w);
  let e_amb = rho_amb * cv_amb * t_amb;
  let w_amb = clamp(1.0 - w_sum, 0.0, 1.0);
  let next_c0 = sum_c0 + w_amb * vec4<f32>(rho_amb, 0.0, 0.0, 0.0);
  let next_c1 = sum_c1 + w_amb * vec4<f32>(e_amb, 0.0, rho_amb, 0.0);
  let rho_n = max(0.05, next_c0.x);
  let ke_n = 0.5 * dot(next_c0.yzw, next_c0.yzw) / rho_n;
  let e_int_n = max(2.0e4 * rho_n, next_c1.x - ke_n);
  let t_n = clamp(e_int_n / max(1.0, rho_n * cv_amb), 200.0, 50000.0);
  let p_n = clamp(rho_n * 287.0 * t_n, 1.0e3, 2.5e8);
  let z_n = clamp(sum_prim_z + w_amb, 0.0, 1.0);

  var out_cell: UnifiedFluidCell;
  out_cell.cons0 = next_c0;
  out_cell.cons1 = next_c1;
  out_cell.prim = vec4<f32>(p_n, t_n, z_n, 1.0);
  out_cell.aux = vec4<f32>(sum_aux_xyw.x, sum_aux_xyw.y, max(p_n, max_peak_p), sum_aux_xyw.z);
  fluid_out[dst_idx] = out_cell;
}
`;

const REMAP_NEUTRON_DOMAIN_WGSL = /* wgsl */ `
${UNIFIED_NEUTRON_ABI_WGSL}
${REMAP_DOMAIN_HEADER_WGSL}
@group(0) @binding(0) var<uniform> rp_n: DomainRemapParams;
@group(0) @binding(1) var<storage, read> nuc_in: array<UnifiedNeutronCell>;
@group(0) @binding(2) var<storage, read_write> nuc_out: array<UnifiedNeutronCell>;

@compute @workgroup_size(4, 4, 4)
fn remap_neutron_domain(@builtin(global_invocation_id) gid: vec3<u32>) {
  let dims = rp_n.dims.xyz;
  if (gid.x >= dims.x || gid.y >= dims.y || gid.z >= dims.z) { return; }
  let dst_idx = r_idx(gid.x, gid.y, gid.z, dims);

  let n0 = rp_n.new_min.xyz + vec3<f32>(f32(gid.x), f32(gid.y), f32(gid.z)) * rp_n.new_dx.xyz;
  let n1 = n0 + rp_n.new_dx.xyz;
  let inv_new_d = vec3<f32>(1.0) / max(rp_n.new_dx.xyz, vec3<f32>(1.0e-5));
  let inv_old_d = vec3<f32>(1.0) / max(rp_n.old_dx.xyz, vec3<f32>(1.0e-5));

  let ox_lo = max(0i, i32(floor((n0.x - rp_n.old_min.x) * inv_old_d.x)));
  let ox_hi = min(i32(dims.x) - 1i, i32(floor((n1.x - rp_n.old_min.x) * inv_old_d.x)));
  let oy_lo = max(0i, i32(floor((n0.y - rp_n.old_min.y) * inv_old_d.y)));
  let oy_hi = min(i32(dims.y) - 1i, i32(floor((n1.y - rp_n.old_min.y) * inv_old_d.y)));
  let oz_lo = max(0i, i32(floor((n0.z - rp_n.old_min.z) * inv_old_d.z)));
  let oz_hi = min(i32(dims.z) - 1i, i32(floor((n1.z - rp_n.old_min.z) * inv_old_d.z)));

  var phi_p = vec4<f32>(0.0);
  var prec0 = vec4<f32>(0.0);
  var prec1 = vec4<f32>(0.0);
  var comp = vec4<f32>(0.0);

  if (ox_lo <= ox_hi && oy_lo <= oy_hi && oz_lo <= oz_hi) {
    let cx_end = min(ox_hi, ox_lo + 7i);
    let cy_end = min(oy_hi, oy_lo + 7i);
    let cz_end = min(oz_hi, oz_lo + 7i);
    for (var oz = oz_lo; oz <= cz_end; oz = oz + 1i) {
      let o_z0 = rp_n.old_min.z + f32(oz) * rp_n.old_dx.z;
      let wz = max(0.0, min(n1.z, o_z0 + rp_n.old_dx.z) - max(n0.z, o_z0)) * inv_new_d.z;
      if (wz <= 0.0) { continue; }
      for (var oy = oy_lo; oy <= cy_end; oy = oy + 1i) {
        let o_y0 = rp_n.old_min.y + f32(oy) * rp_n.old_dx.y;
        let wy = max(0.0, min(n1.y, o_y0 + rp_n.old_dx.y) - max(n0.y, o_y0)) * inv_new_d.y;
        if (wy <= 0.0) { continue; }
        let wyz = wy * wz;
        for (var ox = ox_lo; ox <= cx_end; ox = ox + 1i) {
          let o_x0 = rp_n.old_min.x + f32(ox) * rp_n.old_dx.x;
          let wx = max(0.0, min(n1.x, o_x0 + rp_n.old_dx.x) - max(n0.x, o_x0)) * inv_new_d.x;
          if (wx <= 0.0) { continue; }
          let w = wx * wyz;
          let src = nuc_in[r_idx(u32(ox), u32(oy), u32(oz), dims)];
          phi_p = phi_p + w * src.phi_p;
          prec0 = prec0 + w * src.prec0;
          prec1 = prec1 + w * src.prec1;
          comp = comp + w * src.comp;
        }
      }
    }
  }
  var out_n: UnifiedNeutronCell;
  out_n.phi_p = phi_p;
  out_n.prec0 = prec0;
  out_n.prec1 = prec1;
  out_n.comp = comp;
  nuc_out[dst_idx] = out_n;
}
`;

const REMAP_EM_DOMAIN_WGSL = /* wgsl */ `
${UNIFIED_EM_ABI_WGSL}
${REMAP_DOMAIN_HEADER_WGSL}
@group(0) @binding(0) var<uniform> rp_e: DomainRemapParams;
@group(0) @binding(1) var<storage, read> em_in: array<UnifiedEmCell>;
@group(0) @binding(2) var<storage, read_write> em_out: array<UnifiedEmCell>;

@compute @workgroup_size(4, 4, 4)
fn remap_em_domain(@builtin(global_invocation_id) gid: vec3<u32>) {
  let dims = rp_e.dims.xyz;
  if (gid.x >= dims.x || gid.y >= dims.y || gid.z >= dims.z) { return; }
  let dst_idx = r_idx(gid.x, gid.y, gid.z, dims);

  let n0 = rp_e.new_min.xyz + vec3<f32>(f32(gid.x), f32(gid.y), f32(gid.z)) * rp_e.new_dx.xyz;
  let n1 = n0 + rp_e.new_dx.xyz;
  let inv_new_d = vec3<f32>(1.0) / max(rp_e.new_dx.xyz, vec3<f32>(1.0e-5));
  let inv_old_d = vec3<f32>(1.0) / max(rp_e.old_dx.xyz, vec3<f32>(1.0e-5));

  let ox_lo = max(0i, i32(floor((n0.x - rp_e.old_min.x) * inv_old_d.x)));
  let ox_hi = min(i32(dims.x) - 1i, i32(floor((n1.x - rp_e.old_min.x) * inv_old_d.x)));
  let oy_lo = max(0i, i32(floor((n0.y - rp_e.old_min.y) * inv_old_d.y)));
  let oy_hi = min(i32(dims.y) - 1i, i32(floor((n1.y - rp_e.old_min.y) * inv_old_d.y)));
  let oz_lo = max(0i, i32(floor((n0.z - rp_e.old_min.z) * inv_old_d.z)));
  let oz_hi = min(i32(dims.z) - 1i, i32(floor((n1.z - rp_e.old_min.z) * inv_old_d.z)));

  var b_psi = vec4<f32>(0.0);
  var j_eta = vec4<f32>(0.0);
  var te_ti = vec4<f32>(0.0);

  if (ox_lo <= ox_hi && oy_lo <= oy_hi && oz_lo <= oz_hi) {
    let cx_end = min(ox_hi, ox_lo + 7i);
    let cy_end = min(oy_hi, oy_lo + 7i);
    let cz_end = min(oz_hi, oz_lo + 7i);
    for (var oz = oz_lo; oz <= cz_end; oz = oz + 1i) {
      let o_z0 = rp_e.old_min.z + f32(oz) * rp_e.old_dx.z;
      let wz = max(0.0, min(n1.z, o_z0 + rp_e.old_dx.z) - max(n0.z, o_z0)) * inv_new_d.z;
      if (wz <= 0.0) { continue; }
      for (var oy = oy_lo; oy <= cy_end; oy = oy + 1i) {
        let o_y0 = rp_e.old_min.y + f32(oy) * rp_e.old_dx.y;
        let wy = max(0.0, min(n1.y, o_y0 + rp_e.old_dx.y) - max(n0.y, o_y0)) * inv_new_d.y;
        if (wy <= 0.0) { continue; }
        let wyz = wy * wz;
        for (var ox = ox_lo; ox <= cx_end; ox = ox + 1i) {
          let o_x0 = rp_e.old_min.x + f32(ox) * rp_e.old_dx.x;
          let wx = max(0.0, min(n1.x, o_x0 + rp_e.old_dx.x) - max(n0.x, o_x0)) * inv_new_d.x;
          if (wx <= 0.0) { continue; }
          let w = wx * wyz;
          let src = em_in[r_idx(u32(ox), u32(oy), u32(oz), dims)];
          b_psi = b_psi + w * src.b_psi;
          j_eta = j_eta + w * src.j_eta;
          te_ti = te_ti + w * src.te_ti;
        }
      }
    }
  }
  var out_e: UnifiedEmCell;
  out_e.b_psi = b_psi;
  out_e.j_eta = j_eta;
  out_e.te_ti = te_ti;
  em_out[dst_idx] = out_e;
}
`;

const REMAP_PIPELINE_CACHE = new WeakMap();
function getDomainRemapPipelines(device) {
  let cached = REMAP_PIPELINE_CACHE.get(device);
  if (cached) return cached;
  const fMod = device.createShaderModule({ label: 'ulg-remap-fluid-wgsl', code: REMAP_FLUID_DOMAIN_WGSL });
  const nMod = device.createShaderModule({ label: 'ulg-remap-neutron-wgsl', code: REMAP_NEUTRON_DOMAIN_WGSL });
  const eMod = device.createShaderModule({ label: 'ulg-remap-em-wgsl', code: REMAP_EM_DOMAIN_WGSL });
  const bgl = device.createBindGroupLayout({
    label: 'ulg-spatial-domain-remap-bgl',
    entries: [
      { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } }
    ]
  });
  const layout = device.createPipelineLayout({ bindGroupLayouts: [bgl] });
  cached = {
    bgl,
    fluidPipe: device.createComputePipeline({ label: 'ulg-remap-fluid', layout, compute: { module: fMod, entryPoint: 'remap_fluid_domain' } }),
    nucPipe: device.createComputePipeline({ label: 'ulg-remap-neutron', layout, compute: { module: nMod, entryPoint: 'remap_neutron_domain' } }),
    emPipe: device.createComputePipeline({ label: 'ulg-remap-em', layout, compute: { module: eMod, entryPoint: 'remap_em_domain' } })
  };
  REMAP_PIPELINE_CACHE.set(device, cached);
  return cached;
}

/**
 * Create a strict-SI, GPU-resident `SpatialWorld` on the given `GPUDevice`.
 */
export function createSpatialWorldGpu(device, {
  label = 'ulg-unified-world',
  gridDims = [24, 16, 16],
  domainMinM = [-3.0, 0.0, -2.0],
  domainMaxM = [3.0, 4.0, 2.0],
  eosMode = 0, // 0 = IAPWS-97 H2O/Steam, 1 = Ideal Multi-Species Gas/Chem, 2 = FLiBe Molten Salt
  ambientPressurePa = 101325.0,
  ambientTempK = 300.0,
  gravityY = -9.81,
  enableFluid = false,
  enableSolid = false,
  enableEm = false,
  enableNeutrons = false,
  enableBeam = false,
  enableMpm = false,
  enableFftN = 0, // Power of 2 (e.g., 16 or 32) if periodic 3D FFT solver is needed
  solidNodesInit = null, // Float32Array (N * 16)
  solidElemsInit = null, // ArrayBuffer (E * 80)
  fluidCellsInit = null, // Float32Array (nx*ny*nz * 16)
  emCellsInit = null,    // Float32Array (nx*ny*nz * 12)
  neutronCellsInit = null, // Float32Array (nx*ny*nz * 16)
  beamParticlesInit = null, // Float32Array (B * 12)
  mpmParticlesInit = null, // Float32Array (M * 32)
  mpmMetaInit = null,      // Uint32Array (M * 4)
  mpmGeomInit = null,      // Optional Float32Array (M * 8: half_ext_kind, orient_rmid)
  mpmBondsInit = null,     // Optional ArrayBuffer/TypedArray (B * 32: UnifiedMpmBond)
  mpmBondCount = null,     // Optional explicit bond count (null defaults to mpmBondsInit byteLength / 32; 0 disables bonds)
  mpmCapacity = 0,         // Total MPM capacity (>= initCount, extra slots = spare pool for shell rupture/melt)
  mpmGridDims = null,      // Optional [mnx, mny, mnz] for MPM Eulerian transfer grid
  mpmMeltGridDims = null,  // Optional [nx, ny, nz] for GPU molten-phase smooth isosurface grid (default [48,48,48])
  mpmDomainMinM = null,    // Optional [x, y, z] min for MPM grid (defaults to domainMinM)
  mpmDomainMaxM = null,    // Optional [x, y, z] max for MPM grid (defaults to domainMaxM)
  customMaterialPacked = null, // Optional Float32Array of arbitrary Gate 1-2 UnifiedMatRow (32 floats/row)
  customMaterialBank = null,   // Optional metadata bank companion for customMaterialPacked
  enableSolidVoxels = false,   // Optional ActiveGrid3D-aligned UnifiedSolidVoxel field (96 B/cell)
  enableSchroederFieldTree = false, // Optional dynamic multi-level Schroeder Tree (SS) Eulerian hierarchy
  maxSchroederTreeLevels = 16,
  globalBaseLevel = 0,         // Optional 40-OOM Schroeder Scale Atlas global dyadic base level (L in [-64, +96])
  chartScaleM = 1.0,           // Optional Buckingham-Pi chart length unit (2^L meters)
  timeScaleS = 1.0,            // Optional Buckingham-Pi chart time unit (seconds)
  chartOriginM = [0, 0, 0],    // Optional floating SI f64 origin of the active chart
  solidBodyCount = 0,          // Optional rigid-body wrench accumulator count (32 B/body)
  tracerCount = 0
} = {}) {
  if (!device || typeof device.createBuffer !== 'function') {
    throw new TypeError('createSpatialWorldGpu requires a live WebGPU GPUDevice');
  }

  const nx = Math.max(2, Math.trunc(Number(gridDims[0]) || 16));
  const ny = Math.max(2, Math.trunc(Number(gridDims[1]) || 16));
  const nz = Math.max(2, Math.trunc(Number(gridDims[2]) || 16));
  const cellCount = nx * ny * nz;

  const minM = [Number(domainMinM[0]) || 0, Number(domainMinM[1]) || 0, Number(domainMinM[2]) || 0];
  const maxM = [Number(domainMaxM[0]) || 1, Number(domainMaxM[1]) || 1, Number(domainMaxM[2]) || 1];
  let dx = Math.max(1e-4, (maxM[0] - minM[0]) / nx);
  let dy = Math.max(1e-4, (maxM[1] - minM[1]) / ny);
  let dz = Math.max(1e-4, (maxM[2] - minM[2]) / nz);

  const maxBind = Number(device.limits?.maxStorageBufferBindingSize) || 128 * 1024 * 1024;
  const allocStorage = (name, byteSize, extraUsage = 0) => {
    const safeBytes = Math.min(maxBind, Math.max(64, Math.ceil(byteSize / 16) * 16));
    return device.createBuffer({
      label: `${label}-${name}`,
      size: safeBytes,
      usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST | GPU_BUFFER_USAGE.COPY_SRC | extraUsage
    });
  };

  // 1. Canonical Material Closure Bank (128 B/mat — supports arbitrary Gate 1-2 Z=1..118 + compound banks!)
  const defaultMaterialBank = customMaterialPacked ? null : buildUnifiedMaterialClosureBank();
  const materialBank = customMaterialBank || defaultMaterialBank;
  const materialPacked = customMaterialPacked || defaultMaterialBank.packed;
  const materialBuf = allocStorage('materials', materialPacked.byteLength);
  device.queue.writeBuffer(materialBuf, 0, materialPacked);

  const eshkolClosureBank = buildUnifiedEshkolClosureBank();
  const eshkolTableBuf = allocStorage('eshkol-closures', eshkolClosureBank.packed.data.byteLength);
  device.queue.writeBuffer(eshkolTableBuf, 0, eshkolClosureBank.packed.data);

  // 1b. Canonical Schroeder (SS) 48-OOM Scale Chart Descriptor & GPU Record (ADR-0003)
  // Every derived view of this SpatialWorld (Eulerian leaf grid, MPM mechanics field,
  // and SSE1 exact-near / coarse-body directories) anchors to this single Schroeder chart!
  const safeGlobalBaseLevel = Math.max(-64, Math.min(96, Math.trunc(Number(globalBaseLevel) || 0)));
  const safeChartScaleM = (Number.isFinite(Number(chartScaleM)) && Number(chartScaleM) > 0) ? Number(chartScaleM) : 1.0;
  const safeTimeScaleS = (Number.isFinite(Number(timeScaleS)) && Number(timeScaleS) > 0) ? Number(timeScaleS) : 1.0;
  let curGravityY = Number.isFinite(Number(gravityY)) ? Number(gravityY) : -9.81;
  const safeChartOriginM = [
    Number(chartOriginM?.[0]) || 0,
    Number(chartOriginM?.[1]) || 0,
    Number(chartOriginM?.[2]) || 0
  ];
  let baseSpacingM = Math.max(1e-4, Math.min(dx, dy, dz));
  let scaleChart = createSchroederScaleChartDescriptor({
    chartId: 0,
    globalBaseLevel: safeGlobalBaseLevel,
    localMinLevel: -2,
    localMaxLevel: 4,
    referenceSpacingM: baseSpacingM * safeChartScaleM,
    localBaseSpacingM: baseSpacingM * safeChartScaleM,
    originInParentUnits: [
      safeChartOriginM[0] + minM[0] * safeChartScaleM,
      safeChartOriginM[1] + minM[1] * safeChartScaleM,
      safeChartOriginM[2] + minM[2] * safeChartScaleM
    ],
    label: `${label}-ss-chart`
  });
  const scaleAtlasPlan = createSchroederScaleAtlasPlan({
    referenceSpacingM: baseSpacingM * safeChartScaleM,
    charts: [scaleChart]
  });
  const scaleChartWords = packSchroederScaleAtlasChartTable(scaleAtlasPlan);
  const scaleChartBuf = allocStorage('ss-scale-chart', scaleChartWords.byteLength);
  device.queue.writeBuffer(scaleChartBuf, 0, scaleChartWords);
  const ownedSpatialDirectories = [];

  const hasFluid = Boolean(enableFluid || fluidCellsInit);
  const hasEm = Boolean(enableEm || emCellsInit);
  const hasNeutrons = Boolean(enableNeutrons || neutronCellsInit);
  const hasSolidVoxels = Boolean(enableSolidVoxels);

  // 1c. Optional Canonical Dynamic Multi-Level Schroeder Tree (`SS`) Field Hierarchy
  const fieldTree = enableSchroederFieldTree
    ? createSchroederFieldTreeGpu(device, {
      label: `${label}-ss-tree`,
      gridDims: [nx, ny, nz],
      domainMinM: minM,
      domainMaxM: maxM,
      rootGlobalLevel: safeGlobalBaseLevel,
      chartScaleM: safeChartScaleM,
      chartOriginM: safeChartOriginM,
      eosMode,
      ambientPressurePa,
      ambientTempK,
      gravityY,
      hasFluid,
      hasNeutrons,
      hasEm,
      hasSolidVoxels,
      fluidCellsInit,
      emCellsInit,
      neutronCellsInit,
      maxResidentLevels: maxSchroederTreeLevels
    })
    : null;

  // 2. Canonical ActiveGridHeader uniform (64 bytes; delegates to Schroeder Field Tree when active)
  const gridHeaderBuf = fieldTree ? null : device.createBuffer({
    label: `${label}-grid-header`,
    size: 64,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });
  const gridHeaderAb = new ArrayBuffer(64);
  const writeGridHeader = (dtS, simTimeS, overrides = {}) => {
    if (fieldTree) {
      fieldTree.writeAllLevelHeaders(dtS, simTimeS, { gravityY: curGravityY, ...overrides });
      return;
    }
    const u32 = new Uint32Array(gridHeaderAb, 0, 4);
    const f32 = new Float32Array(gridHeaderAb, 16, 12);
    u32[0] = nx;
    u32[1] = ny;
    u32[2] = nz;
    u32[3] = cellCount;
    f32[0] = minM[0];
    f32[1] = minM[1];
    f32[2] = minM[2];
    f32[3] = Math.max(1e-9, Number(dtS) || 1e-3);
    f32[4] = dx;
    f32[5] = dy;
    f32[6] = dz;
    f32[7] = Number.isFinite(overrides.gravityY) ? overrides.gravityY : curGravityY;
    f32[8] = Number.isFinite(overrides.eosMode) ? overrides.eosMode : eosMode;
    f32[9] = Number.isFinite(overrides.ambientPressurePa) ? overrides.ambientPressurePa : ambientPressurePa;
    f32[10] = Number.isFinite(overrides.ambientTempK) ? overrides.ambientTempK : ambientTempK;
    f32[11] = Number(simTimeS) || 0;
    device.queue.writeBuffer(gridHeaderBuf, 0, gridHeaderAb);
  };
  writeGridHeader(1e-3, 0);

  // 3. Fluid/Multiphase FVM Ping-Pong Buffers (ActiveGrid3D or Schroeder Field Tree)
  const fluidBytes = hasFluid ? (cellCount * UNIFIED_FLUID_CELL_BYTES) : UNIFIED_FLUID_CELL_BYTES;
  const fluidBufA = fieldTree ? null : allocStorage('fluid-a', fluidBytes);
  const fluidBufB = fieldTree ? null : allocStorage('fluid-b', fluidBytes);
  // Boundary-condition / solid-coupling auxiliary buffer per cell (4 floats = 16 B/cell: wall_q_w, wall_px, wall_py, wall_pz)
  const fsiCellCouplingBuf = allocStorage('fsi-cell-coupling', hasFluid ? cellCount * 16 : 64);
  if (!fieldTree && fluidCellsInit) {
    device.queue.writeBuffer(fluidBufA, 0, fluidCellsInit);
    device.queue.writeBuffer(fluidBufB, 0, fluidCellsInit);
  }

  // 4. Unified Solid Shell Buffers (exact 64-byte UnifiedSolidNode + 80-byte UnifiedShellElem + 16-byte AdjElems)
  const solidNodeCount = solidNodesInit ? Math.floor(solidNodesInit.byteLength / UNIFIED_SOLID_NODE_BYTES) : 0;
  const solidElemCount = solidElemsInit ? Math.floor(solidElemsInit.byteLength / UNIFIED_SHELL_ELEM_BYTES) : 0;
  const hasSolid = Boolean(enableSolid || (solidNodeCount > 0 && solidElemCount > 0));
  const solidNodesBuf = allocStorage(
    'solid-nodes',
    Math.max(UNIFIED_SOLID_NODE_BYTES, solidNodeCount * UNIFIED_SOLID_NODE_BYTES),
    GPU_BUFFER_USAGE.VERTEX
  );
  const solidElemsBuf = allocStorage(
    'solid-elems',
    Math.max(UNIFIED_SHELL_ELEM_BYTES, solidElemCount * UNIFIED_SHELL_ELEM_BYTES)
  );
  const solidAdjElemsBuf = allocStorage(
    'solid-adj-elems',
    Math.max(16, solidElemCount * 16)
  );
  if (solidNodesInit && solidNodeCount > 0) device.queue.writeBuffer(solidNodesBuf, 0, solidNodesInit);
  if (solidElemsInit && solidElemCount > 0) {
    device.queue.writeBuffer(solidElemsBuf, 0, solidElemsInit);
    // Auto-derive exact half-edge neighbor element indices `[nb0, nb1, nb2, 0]` (`0xffffffff` on boundary)
    // so shared Kirchhoff-Love hinges release cleanly whenever EITHER adjacent triangle ruptures/melts!
    const elU32 = solidElemsInit instanceof ArrayBuffer
      ? new Uint32Array(solidElemsInit)
      : new Uint32Array(solidElemsInit.buffer, solidElemsInit.byteOffset, Math.floor(solidElemsInit.byteLength / 4));
    const edgeMap = new Map();
    for (let e = 0; e < solidElemCount; e += 1) {
      const o = e * 20;
      const n0 = elU32[o + 0], n1 = elU32[o + 1], n2 = elU32[o + 2];
      const edges = [[n0, n1], [n1, n2], [n2, n0]];
      for (let le = 0; le < 3; le += 1) {
        const a = edges[le][0], b = edges[le][1];
        const key = a < b ? `${a}:${b}` : `${b}:${a}`;
        let list = edgeMap.get(key);
        if (!list) { list = []; edgeMap.set(key, list); }
        list.push(e);
      }
    }
    const adjU32 = new Uint32Array(Math.max(1, solidElemCount) * 4);
    adjU32.fill(0xffffffff);
    for (let e = 0; e < solidElemCount; e += 1) {
      const o = e * 20;
      const n0 = elU32[o + 0], n1 = elU32[o + 1], n2 = elU32[o + 2];
      const edges = [[n0, n1], [n1, n2], [n2, n0]];
      for (let le = 0; le < 3; le += 1) {
        const a = edges[le][0], b = edges[le][1];
        const key = a < b ? `${a}:${b}` : `${b}:${a}`;
        const list = edgeMap.get(key);
        if (list) {
          for (let k = 0; k < list.length; k += 1) {
            if (list[k] !== e) { adjU32[e * 4 + le] = list[k] >>> 0; break; }
          }
        }
      }
      adjU32[e * 4 + 3] = 0;
    }
    device.queue.writeBuffer(solidAdjElemsBuf, 0, adjU32);
  }

  // 5. EM / MHD Grid Buffers (ActiveGrid3D or Schroeder Field Tree)
  const emBytes = hasEm ? (cellCount * UNIFIED_EM_CELL_BYTES) : UNIFIED_EM_CELL_BYTES;
  const emBufA = fieldTree ? null : allocStorage('em-a', emBytes);
  const emBufB = allocStorage('em-b', emBytes);
  if (!fieldTree && emCellsInit) {
    device.queue.writeBuffer(emBufA, 0, emCellsInit);
    device.queue.writeBuffer(emBufB, 0, emCellsInit);
  }

  // 6. Multigroup Neutron + Keepin Precursors + Bateman Grid Buffers (ActiveGrid3D or Schroeder Field Tree)
  const neutronBytes = hasNeutrons ? (cellCount * UNIFIED_NEUTRON_CELL_BYTES) : UNIFIED_NEUTRON_CELL_BYTES;
  const neutronBufA = fieldTree ? null : allocStorage('neutrons-a', neutronBytes);
  const neutronBufB = fieldTree ? null : allocStorage('neutrons-b', neutronBytes);
  if (!fieldTree && neutronCellsInit) {
    device.queue.writeBuffer(neutronBufA, 0, neutronCellsInit);
    device.queue.writeBuffer(neutronBufB, 0, neutronCellsInit);
  }

  // 7. Relativistic 6D Accelerator Beam Buffer
  const beamParticleCount = beamParticlesInit ? Math.floor(beamParticlesInit.byteLength / UNIFIED_BEAM_PARTICLE_BYTES) : 0;
  const hasBeam = Boolean(enableBeam || beamParticleCount > 0);
  const beamBuf = allocStorage(
    'beam-6d',
    Math.max(UNIFIED_BEAM_PARTICLE_BYTES, beamParticleCount * UNIFIED_BEAM_PARTICLE_BYTES)
  );
  if (beamParticlesInit && beamParticleCount > 0) device.queue.writeBuffer(beamBuf, 0, beamParticlesInit);

  // 8. Advected Visualization Tracers (passive streamlines / plasma guiding centers / steam wisps)
  const safeTracerCount = Math.max(0, Math.trunc(Number(tracerCount) || 0));
  const tracerBuf = allocStorage(
    'tracers',
    Math.max(UNIFIED_TRACER_BYTES, safeTracerCount * UNIFIED_TRACER_BYTES)
  );

  // 8b. Unified GPU MLS-MPM Elastoplastic / Fracturing / Stefan-Melting Continuum Buffers
  const maxMpmParticlesByLimit = Math.max(1, Math.floor(maxBind / UNIFIED_MPM_PARTICLE_BYTES));
  const rawMpmInitCount = mpmParticlesInit ? Math.floor(mpmParticlesInit.byteLength / UNIFIED_MPM_PARTICLE_BYTES) : 0;
  const safeMpmCap = Math.min(maxMpmParticlesByLimit, Math.max(rawMpmInitCount, Math.max(0, Math.trunc(Number(mpmCapacity) || 0))));
  const mpmInitCount = Math.min(safeMpmCap, rawMpmInitCount);
  const hasMpm = Boolean((enableMpm || mpmInitCount > 0) && safeMpmCap > 0);
  const mpmNx = Math.max(4, Math.trunc(Number(mpmGridDims?.[0]) || Math.max(12, nx)));
  const mpmNy = Math.max(4, Math.trunc(Number(mpmGridDims?.[1]) || Math.max(12, ny)));
  const mpmNz = Math.max(4, Math.trunc(Number(mpmGridDims?.[2]) || Math.max(12, nz)));
  const mpmGridNodeCount = mpmNx * mpmNy * mpmNz;
  if (hasMpm && mpmGridNodeCount * UNIFIED_MPM_GRID_NODE_BYTES > maxBind) {
    throw new RangeError(`SpatialWorld MPM grid (${mpmNx}x${mpmNy}x${mpmNz}) exceeds maxStorageBufferBindingSize (${maxBind})`);
  }
  const initMpmMin = [
    Number.isFinite(mpmDomainMinM?.[0]) ? mpmDomainMinM[0] : minM[0],
    Number.isFinite(mpmDomainMinM?.[1]) ? mpmDomainMinM[1] : minM[1],
    Number.isFinite(mpmDomainMinM?.[2]) ? mpmDomainMinM[2] : minM[2]
  ];
  const initMpmMax = [
    Number.isFinite(mpmDomainMaxM?.[0]) ? mpmDomainMaxM[0] : maxM[0],
    Number.isFinite(mpmDomainMaxM?.[1]) ? mpmDomainMaxM[1] : maxM[1],
    Number.isFinite(mpmDomainMaxM?.[2]) ? mpmDomainMaxM[2] : maxM[2]
  ];
  const mpmMin = [...initMpmMin];
  const mpmMax = [...initMpmMax];
  let mpmDx = Math.max(1e-3, (mpmMax[0] - mpmMin[0]) / Math.max(1, mpmNx - 1));
  let mpmDy = Math.max(1e-3, (mpmMax[1] - mpmMin[1]) / Math.max(1, mpmNy - 1));
  let mpmDz = Math.max(1e-3, (mpmMax[2] - mpmMin[2]) / Math.max(1, mpmNz - 1));
  const mpmMeltNx = Math.max(8, Math.min(48, Math.trunc(Number(mpmMeltGridDims?.[0]) || 48)));
  const mpmMeltNy = Math.max(8, Math.min(48, Math.trunc(Number(mpmMeltGridDims?.[1]) || 48)));
  const mpmMeltNz = Math.max(8, Math.min(48, Math.trunc(Number(mpmMeltGridDims?.[2]) || 48)));
  const mpmMeltVoxelCount = mpmMeltNx * mpmMeltNy * mpmMeltNz;
  let mpmMeltDx = Math.max(1e-3, (mpmMax[0] - mpmMin[0]) / mpmMeltNx);
  let mpmMeltDy = Math.max(1e-3, (mpmMax[1] - mpmMin[1]) / mpmMeltNy);
  let mpmMeltDz = Math.max(1e-3, (mpmMax[2] - mpmMin[2]) / mpmMeltNz);

  // Dynamically adapt MPM & molten-isosurface world bounds with zero GPU buffer reallocations
  // (MPM Eulerian grid & melt field are cleared every step; all continuum state lives on Lagrangian particles!)
  function adaptMpmDomain(nextMin, nextMax) {
    if (!Array.isArray(nextMin) || !Array.isArray(nextMax) || nextMin.length < 3 || nextMax.length < 3) return false;
    const x0 = Number(nextMin[0]), y0 = Number(nextMin[1]), z0 = Number(nextMin[2]);
    const x1 = Number(nextMax[0]), y1 = Number(nextMax[1]), z1 = Number(nextMax[2]);
    if (![x0, y0, z0, x1, y1, z1].every(Number.isFinite)) return false;
    if (x1 - x0 < 0.25 || y1 - y0 < 0.25 || z1 - z0 < 0.25) return false;
    mpmMin[0] = x0; mpmMin[1] = y0; mpmMin[2] = z0;
    mpmMax[0] = x1; mpmMax[1] = y1; mpmMax[2] = z1;
    mpmDx = Math.max(1e-3, (mpmMax[0] - mpmMin[0]) / Math.max(1, mpmNx - 1));
    mpmDy = Math.max(1e-3, (mpmMax[1] - mpmMin[1]) / Math.max(1, mpmNy - 1));
    mpmDz = Math.max(1e-3, (mpmMax[2] - mpmMin[2]) / Math.max(1, mpmNz - 1));
    mpmMeltDx = Math.max(1e-3, (mpmMax[0] - mpmMin[0]) / mpmMeltNx);
    mpmMeltDy = Math.max(1e-3, (mpmMax[1] - mpmMin[1]) / mpmMeltNy);
    mpmMeltDz = Math.max(1e-3, (mpmMax[2] - mpmMin[2]) / mpmMeltNz);
    return true;
  }

  function resetMpmDomain() {
    return adaptMpmDomain(initMpmMin, initMpmMax);
  }
  const rawBondCount = (mpmBondCount !== null && mpmBondCount !== undefined && Number.isFinite(Number(mpmBondCount)))
    ? Math.max(0, Math.trunc(Number(mpmBondCount)))
    : (mpmBondsInit ? Math.floor(mpmBondsInit.byteLength / UNIFIED_MPM_BOND_BYTES) : 0);
  const maxBondsByLimit = Math.max(1, Math.floor(maxBind / UNIFIED_MPM_BOND_BYTES));
  const safeMpmBondCount = hasMpm ? Math.min(maxBondsByLimit, Math.max(0, rawBondCount)) : 0;
  const mpmParticlesBuf = allocStorage(
    'mpm-particles',
    hasMpm ? (safeMpmCap * UNIFIED_MPM_PARTICLE_BYTES) : UNIFIED_MPM_PARTICLE_BYTES
  );
  const mpmMetaBuf = allocStorage(
    'mpm-meta',
    hasMpm ? (safeMpmCap * UNIFIED_MPM_META_BYTES) : UNIFIED_MPM_META_BYTES
  );
  const mpmGeomBuf = allocStorage(
    'mpm-geom',
    hasMpm ? (safeMpmCap * UNIFIED_MPM_GEOM_BYTES) : UNIFIED_MPM_GEOM_BYTES
  );
  const mpmBondsBuf = allocStorage(
    'mpm-bonds',
    safeMpmBondCount > 0 ? (safeMpmBondCount * UNIFIED_MPM_BOND_BYTES) : UNIFIED_MPM_BOND_BYTES
  );
  const mpmXpbdAccumBuf = allocStorage(
    'mpm-xpbd-accum',
    hasMpm ? (safeMpmCap * UNIFIED_MPM_XPBD_ACCUM_BYTES) : UNIFIED_MPM_XPBD_ACCUM_BYTES
  );
  const mpmMeltFieldBuf = allocStorage(
    'mpm-melt-field',
    hasMpm ? (mpmMeltVoxelCount * UNIFIED_MPM_MELT_VOXEL_BYTES) : UNIFIED_MPM_MELT_VOXEL_BYTES
  );
  const mpmGridBuf = allocStorage(
    'mpm-grid',
    hasMpm ? (mpmGridNodeCount * UNIFIED_MPM_GRID_NODE_BYTES) : UNIFIED_MPM_GRID_NODE_BYTES
  );
  const mpmHeaderBuf = allocStorage('mpm-header', 16);
  const mpmSpawnStateBuf = allocStorage('mpm-spawn-state', Math.max(16, Math.max(1, solidElemCount) * 4));
  if (hasMpm) {
    const hdrInit = new Uint32Array([mpmInitCount >>> 0, safeMpmCap >>> 0, 0, 0]);
    device.queue.writeBuffer(mpmHeaderBuf, 0, hdrInit);
    if (mpmParticlesInit && mpmInitCount > 0) {
      const pBytes = Math.min(mpmParticlesInit.byteLength, mpmInitCount * UNIFIED_MPM_PARTICLE_BYTES);
      const pView = ArrayBuffer.isView(mpmParticlesInit)
        ? new Uint8Array(mpmParticlesInit.buffer, mpmParticlesInit.byteOffset, pBytes)
        : new Uint8Array(mpmParticlesInit, 0, pBytes);
      device.queue.writeBuffer(mpmParticlesBuf, 0, pView);
    }
    if (mpmMetaInit && mpmInitCount > 0) {
      const mBytes = Math.min(mpmMetaInit.byteLength, mpmInitCount * UNIFIED_MPM_META_BYTES);
      const mView = ArrayBuffer.isView(mpmMetaInit)
        ? new Uint8Array(mpmMetaInit.buffer, mpmMetaInit.byteOffset, mBytes)
        : new Uint8Array(mpmMetaInit, 0, mBytes);
      device.queue.writeBuffer(mpmMetaBuf, 0, mView);
    }
    if (mpmGeomInit && mpmInitCount > 0) {
      const gBytes = Math.min(mpmGeomInit.byteLength, mpmInitCount * UNIFIED_MPM_GEOM_BYTES);
      const gView = ArrayBuffer.isView(mpmGeomInit)
        ? new Uint8Array(mpmGeomInit.buffer, mpmGeomInit.byteOffset, gBytes)
        : new Uint8Array(mpmGeomInit, 0, gBytes);
      device.queue.writeBuffer(mpmGeomBuf, 0, gView);
    } else if (mpmParticlesInit && mpmInitCount > 0) {
      // Synthesize crisp cubic cell geometry from particle rest volume / visual radius if caller omitted mpmGeomInit
      const pF32 = mpmParticlesInit instanceof Float32Array
        ? mpmParticlesInit
        : new Float32Array(
          ArrayBuffer.isView(mpmParticlesInit) ? mpmParticlesInit.buffer : mpmParticlesInit,
          ArrayBuffer.isView(mpmParticlesInit) ? mpmParticlesInit.byteOffset : 0,
          mpmInitCount * 32
        );
      const synthGeom = new Float32Array(mpmInitCount * 8);
      for (let i = 0; i < mpmInitCount; i += 1) {
        const vol0 = Math.max(1e-7, pF32[i * 32 + 7] || 1e-4);
        const hHalf = Math.max(0.015, 0.5 * Math.cbrt(vol0));
        const go = i * 8;
        synthGeom[go + 0] = hHalf;
        synthGeom[go + 1] = hHalf;
        synthGeom[go + 2] = hHalf;
        synthGeom[go + 3] = 0.0;
        synthGeom[go + 4] = 1.0;
        synthGeom[go + 5] = 0.0;
        synthGeom[go + 6] = 0.0;
        synthGeom[go + 7] = 0.0;
      }
      device.queue.writeBuffer(mpmGeomBuf, 0, synthGeom);
    }
    if (mpmBondsInit && safeMpmBondCount > 0) {
      const bBytes = Math.min(mpmBondsInit.byteLength, safeMpmBondCount * UNIFIED_MPM_BOND_BYTES);
      const bView = ArrayBuffer.isView(mpmBondsInit)
        ? new Uint8Array(mpmBondsInit.buffer, mpmBondsInit.byteOffset, bBytes)
        : new Uint8Array(mpmBondsInit, 0, bBytes);
      device.queue.writeBuffer(mpmBondsBuf, 0, bView);
    }
  }

  // 8c. Optional Shared ActiveGrid3D Solid-Component Voxel Field + Body Wrench Accumulators + EM Potential Buffer
  const safeSolidBodyCount = Math.max(0, Math.trunc(Number(solidBodyCount) || 0));
  const solidVoxelBuf = fieldTree ? null : allocStorage(
    'solid-voxels',
    hasSolidVoxels ? (cellCount * UNIFIED_SOLID_VOXEL_BYTES) : UNIFIED_SOLID_VOXEL_BYTES
  );
  const wrenchBuf = allocStorage(
    'body-wrenches',
    Math.max(1, safeSolidBodyCount) * UNIFIED_WRENCH_BYTES
  );
  const emPotBuf = allocStorage(
    'em-potentials',
    (hasEm && hasSolidVoxels) ? (cellCount * 16) : 64
  );
  // 16-byte GPU-to-GPU plasma/EM boundary exhaust uniform (x = wallExhaustW, y = pAlphaW, z = pRadW, w = pFusW)
  const plasmaExhaustBuf = device.createBuffer({
    label: `${label}-plasma-exhaust`,
    size: 16,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });
  device.queue.writeBuffer(plasmaExhaustBuf, 0, new Float32Array(4));

  // 9. Optional Canonical Gate-0 3D FFT Workspace
  const fftWorkspace = (enableFftN && (enableFftN & (enableFftN - 1)) === 0 && enableFftN >= 4)
    ? createFft3dWorkspaceWebGpu(device, enableFftN, { label: `${label}-fft3d` })
    : null;

  let fluidPing = 0;
  let emPing = 0;
  let neutronPing = 0;
  let simTimeS = 0;
  let stepIndex = 0;
  let disposed = false;

  const ownedBuffers = [
    materialBuf, eshkolTableBuf, scaleChartBuf, gridHeaderBuf,
    fluidBufA, fluidBufB, fsiCellCouplingBuf,
    solidNodesBuf, solidElemsBuf, solidAdjElemsBuf,
    emBufA, emBufB,
    neutronBufA, neutronBufB,
    beamBuf, tracerBuf,
    mpmParticlesBuf, mpmMetaBuf, mpmGeomBuf, mpmBondsBuf, mpmXpbdAccumBuf, mpmMeltFieldBuf,
    mpmGridBuf, mpmHeaderBuf, mpmSpawnStateBuf,
    solidVoxelBuf, wrenchBuf, emPotBuf, plasmaExhaustBuf
  ].filter(Boolean);

  const curFluidA = () => (fieldTree ? fieldTree.fluidAtlasA : fluidBufA);
  const curFluidB = () => (fieldTree ? fieldTree.fluidAtlasB : fluidBufB);
  const curNucA = () => (fieldTree ? fieldTree.neutronAtlasA : neutronBufA);
  const curNucB = () => (fieldTree ? fieldTree.neutronAtlasB : neutronBufB);
  const curEmA = () => (fieldTree ? fieldTree.emAtlasA : emBufA);
  const curSolidVox = () => (fieldTree ? fieldTree.solidVoxelAtlas : solidVoxelBuf);

  function createSpatialDirectory(opts = {}) {
    const dir = createSchroederSpatialDirectoryBuilderGpu(device, {
      label: `${label}-${opts.label || 'dir'}`,
      chart: scaleChart,
      domainMinM: opts.domainMinM || minM,
      domainMaxM: opts.domainMaxM || maxM,
      cellSizeM: opts.cellSizeM || baseSpacingM,
      ...opts
    });
    ownedSpatialDirectories.push(dir);
    return dir;
  }

  const remapParamsBuf = device.createBuffer({
    label: `${label}-remap-params`,
    size: 80,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });
  const remapParamsAb = new ArrayBuffer(80);
  let remapPipes = null;
  let remapBgEpoch = -1;
  let remapBgFluidAB = null;
  let remapBgFluidBA = null;
  let remapBgNucAB = null;
  let remapBgEmAB = null;

  function ensureRemapPipelines() {
    const curEpoch = fieldTree ? fieldTree.epoch : 0;
    if (remapPipes && remapBgEpoch === curEpoch) return remapPipes;
    remapPipes = remapPipes || getDomainRemapPipelines(device);
    const mk = (src, dst, size) => device.createBindGroup({
      layout: remapPipes.bgl,
      entries: [
        { binding: 0, resource: { buffer: remapParamsBuf } },
        { binding: 1, resource: { buffer: src, offset: 0, size } },
        { binding: 2, resource: { buffer: dst, offset: 0, size } }
      ]
    });
    if (hasFluid) {
      remapBgFluidAB = mk(curFluidA(), curFluidB(), fluidBytes);
      remapBgFluidBA = mk(curFluidB(), curFluidA(), fluidBytes);
    }
    if (hasNeutrons) remapBgNucAB = mk(curNucA(), curNucB(), neutronBytes);
    if (hasEm) remapBgEmAB = mk(curEmA(), emBufB, emBytes);
    remapBgEpoch = curEpoch;
    return remapPipes;
  }

  function adaptGridDomain(nextMin, nextMax, { encoder = null, remapFields = true, pAmbPa = ambientPressurePa, tAmbK = ambientTempK } = {}) {
    if (disposed || !Array.isArray(nextMin) || !Array.isArray(nextMax)) return false;
    const oldMin = [minM[0], minM[1], minM[2]];
    const oldDx = [dx, dy, dz];
    const nMin0 = Number.isFinite(Number(nextMin[0])) ? Number(nextMin[0]) : minM[0];
    const nMin1 = Number.isFinite(Number(nextMin[1])) ? Number(nextMin[1]) : minM[1];
    const nMin2 = Number.isFinite(Number(nextMin[2])) ? Number(nextMin[2]) : minM[2];
    const nMax0 = Number.isFinite(Number(nextMax[0])) ? Math.max(nMin0 + 0.5, Number(nextMax[0])) : (nMin0 + nx * dx);
    const nMax1 = Number.isFinite(Number(nextMax[1])) ? Math.max(nMin1 + 0.5, Number(nextMax[1])) : (nMin1 + ny * dy);
    const nMax2 = Number.isFinite(Number(nextMax[2])) ? Math.max(nMin2 + 0.5, Number(nextMax[2])) : (nMin2 + nz * dz);
    const newDx0 = Math.max(1e-4, (nMax0 - nMin0) / nx);
    const newDy0 = Math.max(1e-4, (nMax1 - nMin1) / ny);
    const newDz0 = Math.max(1e-4, (nMax2 - nMin2) / nz);

    if (remapFields && (hasFluid || hasNeutrons || hasEm)) {
      const pipes = ensureRemapPipelines();
      const safeP = Math.max(1e3, Number(pAmbPa) || ambientPressurePa);
      const safeT = Math.max(200, Number(tAmbK) || ambientTempK);
      const safeRho = Math.max(0.05, safeP / (287.0 * safeT));
      const safeCv = eosMode === 0 ? 717.5 : (287.0 / 0.34);
      const u32 = new Uint32Array(remapParamsAb, 0, 4);
      const f32 = new Float32Array(remapParamsAb, 16, 16);
      u32[0] = nx >>> 0; u32[1] = ny >>> 0; u32[2] = nz >>> 0; u32[3] = eosMode >>> 0;
      f32[0] = oldMin[0]; f32[1] = oldMin[1]; f32[2] = oldMin[2]; f32[3] = safeP;
      f32[4] = oldDx[0]; f32[5] = oldDx[1]; f32[6] = oldDx[2]; f32[7] = safeT;
      f32[8] = nMin0; f32[9] = nMin1; f32[10] = nMin2; f32[11] = safeRho;
      f32[12] = newDx0; f32[13] = newDy0; f32[14] = newDz0; f32[15] = safeCv;
      device.queue.writeBuffer(remapParamsBuf, 0, remapParamsAb);

      const ownEnc = !encoder;
      const enc = encoder || device.createCommandEncoder({ label: `${label}-adapt-domain` });
      const wgX = Math.ceil(nx / 4);
      const wgY = Math.ceil(ny / 4);
      const wgZ = Math.ceil(nz / 4);
      const pass = enc.beginComputePass({ label: `${label}-remap-eulerian` });
      if (hasFluid) {
        pass.setPipeline(pipes.fluidPipe);
        pass.setBindGroup(0, fluidPing === 0 ? remapBgFluidAB : remapBgFluidBA);
        pass.dispatchWorkgroups(wgX, wgY, wgZ);
      }
      if (hasNeutrons) {
        pass.setPipeline(pipes.nucPipe);
        pass.setBindGroup(0, remapBgNucAB);
        pass.dispatchWorkgroups(wgX, wgY, wgZ);
      }
      if (hasEm) {
        pass.setPipeline(pipes.emPipe);
        pass.setBindGroup(0, remapBgEmAB);
        pass.dispatchWorkgroups(wgX, wgY, wgZ);
      }
      pass.end();
      if (hasFluid) {
        fluidPing = 1 - fluidPing;
        const srcF = fluidPing === 0 ? curFluidA() : curFluidB();
        const dstF = fluidPing === 0 ? curFluidB() : curFluidA();
        enc.copyBufferToBuffer(srcF, 0, dstF, 0, fluidBytes);
        if (fieldTree) fluidPing = 0;
      }
      if (hasNeutrons) {
        enc.copyBufferToBuffer(curNucB(), 0, curNucA(), 0, neutronBytes);
        neutronPing = 0;
      }
      if (hasEm) {
        enc.copyBufferToBuffer(emBufB, 0, curEmA(), 0, emBytes);
        emPing = 0;
      }
      if (ownEnc) device.queue.submit([enc.finish()]);
    }

    minM[0] = nMin0; minM[1] = nMin1; minM[2] = nMin2;
    maxM[0] = nMax0; maxM[1] = nMax1; maxM[2] = nMax2;
    dx = newDx0; dy = newDy0; dz = newDz0;
    baseSpacingM = Math.max(1e-4, Math.min(dx, dy, dz));
    scaleChart = createSchroederScaleChartDescriptor({
      chartId: 0,
      globalBaseLevel: safeGlobalBaseLevel,
      localMinLevel: -2,
      localMaxLevel: 4,
      referenceSpacingM: baseSpacingM * safeChartScaleM,
      localBaseSpacingM: baseSpacingM * safeChartScaleM,
      originInParentUnits: [
        safeChartOriginM[0] + minM[0] * safeChartScaleM,
        safeChartOriginM[1] + minM[1] * safeChartScaleM,
        safeChartOriginM[2] + minM[2] * safeChartScaleM
      ],
      label: `${label}-ss-chart`
    });
    const nextPlan = createSchroederScaleAtlasPlan({
      referenceSpacingM: baseSpacingM * safeChartScaleM,
      charts: [scaleChart]
    });
    device.queue.writeBuffer(scaleChartBuf, 0, packSchroederScaleAtlasChartTable(nextPlan));
    if (fieldTree) {
      fieldTree.updateBaseDomain(minM, maxM);
    } else {
      writeGridHeader(1e-3, simTimeS);
    }
    return true;
  }

  function recenterGridOrigin(nextMin, nextMax, opts = {}) {
    return adaptGridDomain(nextMin, nextMax, { remapFields: false, ...opts });
  }

  return {
    schema: ULG_SPATIAL_WORLD_SCHEMA,
    abiSchema: ULG_UNIFIED_ABI_SCHEMA,
    spatialAuthority: LAW_SPATIAL_AUTHORITIES.CANONICAL_SS_EPOCH,
    get scaleChart() { return scaleChart; },
    get scaleChartBuf() { return fieldTree ? fieldTree.scaleChartBuf : scaleChartBuf; },
    get schroederFieldTree() { return fieldTree; },
    get hasSchroederFieldTree() { return Boolean(fieldTree); },
    get treeEpoch() { return fieldTree ? fieldTree.epoch : 0; },
    createSpatialDirectory,
    recenterGridOrigin,
    adaptGridDomain,
    adaptMpmDomain,
    resetMpmDomain,
    derivedViews: Object.freeze({
      eulerianLeafGrid: 'active-grid-leaf-tile',
      mpmMechanicsField: 'mpm-bspline-field',
      spatialDirectoryAbi: 'peercompute.ulg.schroeder-spatial-epoch.v1'
    }),
    device,
    label,
    grid: Object.freeze({
      nx, ny, nz, cellCount,
      get domainMinM() { return minM; },
      get domainMaxM() { return maxM; },
      get dx() { return dx; },
      get dy() { return dy; },
      get dz() { return dz; },
      get cellVolumeM3() { return dx * dy * dz; }
    }),
    eosMode,
    ambientPressurePa,
    ambientTempK,
    chartScaleM: safeChartScaleM,
    timeScaleS: safeTimeScaleS,
    get gravityY() { return curGravityY; },
    setGravityY(nextG) {
      if (Number.isFinite(Number(nextG))) {
        curGravityY = Number(nextG);
        writeGridHeader(1e-3, simTimeS, { gravityY: curGravityY });
      }
    },
    materialBank,
    eshkolClosureBank,
    hasFluid,
    hasSolid,
    hasEm,
    hasNeutrons,
    hasBeam,
    hasMpm,
    hasSolidVoxels,
    solidBodyCount: safeSolidBodyCount,
    solidNodeCount,
    solidElemCount,
    beamParticleCount,
    mpmInitCount,
    mpmCapacity: hasMpm ? safeMpmCap : 0,
    mpmBondCount: safeMpmBondCount,
    mpmGrid: Object.freeze({
      nx: mpmNx, ny: mpmNy, nz: mpmNz, nodeCount: mpmGridNodeCount,
      get domainMinM() { return mpmMin; },
      get domainMaxM() { return mpmMax; },
      get dx() { return mpmDx; },
      get dy() { return mpmDy; },
      get dz() { return mpmDz; }
    }),
    mpmMeltGrid: Object.freeze({
      nx: mpmMeltNx, ny: mpmMeltNy, nz: mpmMeltNz, voxelCount: mpmMeltVoxelCount,
      get domainMinM() { return mpmMin; },
      get domainMaxM() { return mpmMax; },
      get dx() { return mpmMeltDx; },
      get dy() { return mpmMeltDy; },
      get dz() { return mpmMeltDz; }
    }),
    tracerCount: safeTracerCount,
    fftWorkspace,

    // Canonical GPU buffer views (always live — ping-pong & Schroeder Field Tree tracked cleanly)
    get materialBuf() { return materialBuf; },
    get eshkolTableBuf() { return eshkolTableBuf; },
    get gridHeaderBuf() { return fieldTree ? fieldTree.gridHeaderBuf : gridHeaderBuf; },
    get fluidReadBuf() { return fluidPing === 0 ? curFluidA() : curFluidB(); },
    get fluidWriteBuf() { return fluidPing === 0 ? curFluidB() : curFluidA(); },
    get fluidBufA() { return curFluidA(); },
    get fluidBufB() { return curFluidB(); },
    get fluidPing() { return fluidPing; },
    swapFluidBuffers() { fluidPing = 1 - fluidPing; },
    get fsiCellCouplingBuf() { return fsiCellCouplingBuf; },

    get solidNodesBuf() { return solidNodesBuf; },
    get solidElemsBuf() { return solidElemsBuf; },
    get solidAdjElemsBuf() { return solidAdjElemsBuf; },

    get emReadBuf() { return emPing === 0 ? curEmA() : emBufB; },
    get emWriteBuf() { return emPing === 0 ? emBufB : curEmA(); },
    get emBufA() { return curEmA(); },
    get emBufB() { return emBufB; },
    get emPing() { return emPing; },
    swapEmBuffers() { emPing = 1 - emPing; },

    get neutronReadBuf() { return neutronPing === 0 ? curNucA() : curNucB(); },
    get neutronWriteBuf() { return neutronPing === 0 ? curNucB() : curNucA(); },
    get neutronBufA() { return curNucA(); },
    get neutronBufB() { return curNucB(); },
    get neutronPing() { return neutronPing; },
    swapNeutronBuffers() { neutronPing = 1 - neutronPing; },

    get beamBuf() { return beamBuf; },
    get tracerBuf() { return tracerBuf; },
    get mpmParticlesBuf() { return mpmParticlesBuf; },
    get mpmMetaBuf() { return mpmMetaBuf; },
    get mpmGeomBuf() { return mpmGeomBuf; },
    get mpmBondsBuf() { return mpmBondsBuf; },
    get mpmXpbdAccumBuf() { return mpmXpbdAccumBuf; },
    get mpmMeltFieldBuf() { return mpmMeltFieldBuf; },
    get mpmGridBuf() { return mpmGridBuf; },
    get mpmHeaderBuf() { return mpmHeaderBuf; },
    get mpmSpawnStateBuf() { return mpmSpawnStateBuf; },
    get solidVoxelBuf() { return curSolidVox(); },
    get wrenchBuf() { return wrenchBuf; },
    get emPotBuf() { return emPotBuf; },
    get plasmaExhaustBuf() { return plasmaExhaustBuf; },

    get simTimeS() { return simTimeS; },
    get stepIndex() { return stepIndex; },
    advanceClock(dtS) {
      simTimeS += Math.max(0, Number(dtS) || 0);
      stepIndex += 1;
    },
    resetClock() {
      simTimeS = 0;
      stepIndex = 0;
      fluidPing = 0;
      emPing = 0;
      neutronPing = 0;
    },
    writeGridHeader,

    dispose() {
      if (disposed) return;
      disposed = true;
      for (const dir of ownedSpatialDirectories) {
        try { dir.dispose(); } catch {}
      }
      ownedSpatialDirectories.length = 0;
      try { fftWorkspace?.dispose?.(); } catch {}
      try { fieldTree?.dispose?.(); } catch {}
      for (const b of ownedBuffers) {
        try { b.destroy(); } catch {}
      }
      try { remapParamsBuf.destroy(); } catch {}
    }
  };
}
