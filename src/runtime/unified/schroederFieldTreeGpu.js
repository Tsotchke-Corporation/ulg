// Canonical Dynamic Multi-Level Schroeder Tree (`SS`) Eulerian Field Hierarchy
// (`src/runtime/unified/schroederFieldTreeGpu.js`).
//
// Strictly dogfoods ULG's canonical `SchroederScaleAtlas` (`ulg-gpu-abi/src/schroederSpatialScaleAtlas.js`)
// and `createDynamicSchroederScaleAtlasRuntime` + `createDynamicHierarchyLodController`
// (`src/runtime/sph/schroederSpatialScaleAtlasRuntime.js`) to provide an unbounded,
// dynamically expanding and locally refining 2:1 nested GPU Schroeder Tree of Eulerian fields
// (Fluid, 2-Group Neutronics, EM, and Rasterized Solid Voxels):
//   - Base core level `L0` stays permanently resident in physical GPU slot 0 (preserving crisp
//     resolution around active assemblies and 100% backward compatibility with `SpatialWorld`!).
//   - Outer coarse dyadic Schroeder levels (`L1, L2, L3, ..., L_k`, 2^k span) spawn dynamically
//     on demand whenever shockwaves, radiation, EM fields, or flying bodies approach the outermost
//     level boundary — ZERO hardcoded 14 m domain wall!
//   - Inner refined fine levels (`L_-1`, 0.5x dx) spawn dynamically around GPU-detected steep
//     pressure/thermal/fission hotspots when resolution demand and step-budget headroom permit.
//   - Empty outer levels and cooled fine patches retire cleanly with hysteresis via `atlasRuntime`.
//   - Decoupled `(orderIdx -> slotIdx)` physical storage means spawning or retiring ANY level
//     requires zero slot-shifting copies, and single-level assemblies allocate ONLY 1 level (~5 MiB).
//   - Exact 2:1 conservative Fine -> Coarse restriction and trilinear Coarse -> Fine ghost-collar
//     prolongation run in-pass (`@workgroup_size(4, 4, 4)`, <= 2 storage buffers, zero buffer aliasing,
//     strictly clamped to `device.limits.maxStorageBufferBindingSize`, Apple Metal & Vulkan safe).

import {
  SCHROEDER_SPATIAL_MAX_CONTIGUOUS_CHAIN_LEVELS,
  packSchroederScaleAtlasChartTable
} from '../../../ulg-gpu-abi/src/schroederSpatialScaleAtlas.js';
import {
  createDynamicHierarchyLodController,
  createDynamicSchroederScaleAtlasRuntime
} from '../sph/schroederSpatialScaleAtlasRuntime.js';
import { LAW_SPATIAL_AUTHORITIES } from '../sph/lawAdapterContract.js';
import {
  UNIFIED_EM_ABI_WGSL,
  UNIFIED_EM_CELL_BYTES,
  UNIFIED_FLUID_ABI_WGSL,
  UNIFIED_FLUID_CELL_BYTES,
  UNIFIED_NEUTRON_ABI_WGSL,
  UNIFIED_NEUTRON_CELL_BYTES,
  UNIFIED_SOLID_VOXEL_BYTES,
  GPU_BUFFER_USAGE
} from './unifiedAbi.js';
import { UNIFIED_EOS_AND_CLOSURES_WGSL } from './materialClosureBank.js';

export const ULG_SCHROEDER_FIELD_TREE_SCHEMA = 'peercompute.ulg.schroeder-field-tree-gpu.v1';
export const MAX_SCHROEDER_TREE_LEVELS = SCHROEDER_SPATIAL_MAX_CONTIGUOUS_CHAIN_LEVELS; // 16
export const SCHROEDER_TREE_META_BYTES = 1600; // 48 + 16 * 96 = 1584 -> 1600 (16-byte aligned)
export const SCHROEDER_GRID_HEADER_STRIDE_BYTES = 256; // WebGPU minUniformBufferOffsetAlignment

const COUPLE_PARAM_STRIDE_BYTES = 256;
const COUPLE_PARAM_SLOTS = 64;
const COUPLE_SLOT_RESTRICT_INT = 0;   // 0..14
const COUPLE_SLOT_PROLONG_BND = 16;   // 16..30
const COUPLE_SLOT_RESTRICT_FULL = 32; // 32..46
const COUPLE_SLOT_PROLONG_FULL = 48;  // 48..62
const COUPLE_SLOT_INIT_AMBIENT = 63;

// Shared single-source-of-truth WGSL ABI for `SchroederTreeMeta` (imported by coupling,
// telemetry reduction, and multi-level volumetric raymarcher).
export const SCHROEDER_TREE_META_WGSL = /* wgsl */ `
struct SchroederLevelDesc {
  domain_min: vec4<f32>, // xyz = minM, w = f32(global_level)
  domain_max: vec4<f32>, // xyz = maxM, w = min(dx, dy, dz)
  inv_span: vec4<f32>,   // xyz = 1 / max(1e-4, maxM - minM), w = f32(slot_idx)
  spacing: vec4<f32>,    // xyz = dx, dy, dz, w = has_parent (1.0/0.0)
  child_min: vec4<f32>,  // xyz = inner child exclusion minM (or +1e9), w = has_child (1.0/0.0)
  child_max: vec4<f32>,  // xyz = inner child exclusion maxM (or -1e9), w = f32(order_idx)
};

struct SchroederTreeMeta {
  dims: vec4<u32>,       // x = nx, y = ny, z = nz, w = level_stride_cells
  counts: vec4<u32>,     // x = active_levels (1..16), y = base_slot (0), z = coarsest_slot, w = eos_mode
  ambient: vec4<f32>,    // x = p_amb, y = t_amb, z = rho_amb, w = cv_amb
  levels: array<SchroederLevelDesc, 16>,
};
`;

const SCHROEDER_TREE_COUPLE_WGSL = /* wgsl */ `
${UNIFIED_FLUID_ABI_WGSL}
${UNIFIED_EM_ABI_WGSL}
${UNIFIED_NEUTRON_ABI_WGSL}
${UNIFIED_EOS_AND_CLOSURES_WGSL}

struct CoupleParams {
  u0: vec4<u32>,      // x = nx, y = ny, z = nz, w = level_stride_cells
  u1: vec4<u32>,      // x = src_slot, y = dst_slot, z = mode (0=restrict_int, 1=restrict_full, 2=prolong_bnd, 3=prolong_full, 4=init_amb), w = eos_mode
  src_min: vec4<f32>, // xyz = src domain_min, w = p_amb
  src_dx: vec4<f32>,  // xyz = src dx,dy,dz, w = t_amb
  dst_min: vec4<f32>, // xyz = dst domain_min, w = rho_amb
  dst_dx: vec4<f32>,  // xyz = dst dx,dy,dz, w = cv_amb
};

@group(0) @binding(0) var<uniform> cp: CoupleParams;
@group(0) @binding(1) var<storage, read_write> fluid_atlas: array<UnifiedFluidCell>;
@group(0) @binding(2) var<storage, read_write> nuc_atlas: array<UnifiedNeutronCell>;
@group(0) @binding(3) var<storage, read_write> em_atlas: array<UnifiedEmCell>;

fn sc_idx(slot: u32, ix: u32, iy: u32, iz: u32) -> u32 {
  return slot * cp.u0.w + (iz * cp.u0.y + iy) * cp.u0.x + ix;
}

fn sc_recompute_prim(cons0: vec4<f32>, cons1: vec4<f32>, prim_avg: vec4<f32>) -> vec4<f32> {
  let rho = max(0.05, cons0.x);
  let u = cons0.yzw / rho;
  let ke = 0.5 * rho * dot(u, u);
  let e_int = max(2.0e4, (cons1.x - ke) / rho);
  let eos_mode = cp.u1.w;
  let has_hydrocarbon = (cons1.y > 1.0e-4 || cons1.w > 1.0e-4) && eos_mode != 0u;
  if (eos_mode == 0u && !has_hydrocarbon) {
    // Strictly dogfood the exact canonical IAPWS-97 / Dalton EOS used by FVM so restriction & prolongation
    // produce ZERO pressure/temperature EOS discontinuity across Schroeder levels!
    let rho_nc = max(0.0, cons1.z);
    let rho_h2 = max(0.0, cons1.w);
    let rho_h2o = max(0.0, rho - rho_nc - rho_h2);
    let prim = eval_unified_h2o_dalton_eos(rho_h2o, rho_nc, rho_h2, 0.0, max(500.0, rho * e_int));
    return vec4<f32>(prim.x, prim.y, prim.z, 1.0);
  }
  let cv = 287.0 / 0.34;
  let t_k = clamp(e_int / cv, 220.0, 4000.0);
  let p_pa = clamp(rho * 287.0 * t_k, 1.0e4, 3.5e7);
  let z_f = clamp(cons1.w / rho, 0.0, 1.0);
  return vec4<f32>(p_pa, t_k, z_f, 1.0);
}

@compute @workgroup_size(4, 4, 4)
fn schroeder_init_level_ambient(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = cp.u0.x; let ny = cp.u0.y; let nz = cp.u0.z;
  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) { return; }
  let dst = sc_idx(cp.u1.y, gid.x, gid.y, gid.z);
  let p_amb = cp.src_min.w;
  let t_amb = cp.src_dx.w;
  let rho_amb = cp.dst_min.w;
  let cv_amb = cp.dst_dx.w;
  let e_amb = rho_amb * cv_amb * t_amb;

  var fc: UnifiedFluidCell;
  fc.cons0 = vec4<f32>(rho_amb, 0.0, 0.0, 0.0);
  fc.cons1 = vec4<f32>(e_amb, 0.0, rho_amb, 0.0);
  fc.prim = vec4<f32>(p_amb, t_amb, 0.0, 1.0);
  fc.aux = vec4<f32>(1.0, 0.0, p_amb, 0.0);
  fluid_atlas[dst] = fc;

  var nc: UnifiedNeutronCell;
  nc.phi_p = vec4<f32>(0.0);
  nc.prec0 = vec4<f32>(0.0);
  nc.prec1 = vec4<f32>(0.0);
  nc.comp = vec4<f32>(0.0);
  nuc_atlas[dst] = nc;

  var ec: UnifiedEmCell;
  ec.b_psi = vec4<f32>(0.0);
  ec.j_eta = vec4<f32>(0.0, 0.0, 0.0, 1.0e6);
  ec.te_ti = vec4<f32>(0.0);
  em_atlas[dst] = ec;
}

// Conservative volume-overlap Fine -> Coarse restriction for Fluid (exact 1/8 average when 2:1 aligned!)
@compute @workgroup_size(4, 4, 4)
fn schroeder_restrict_fluid(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = cp.u0.x; let ny = cp.u0.y; let nz = cp.u0.z;
  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) { return; }
  let src_slot = cp.u1.x;
  let dst_slot = cp.u1.y;
  let is_full = cp.u1.z == 1u;
  // Exact Berger-Colella 2-cell fine inset (1 coarse buffer cell between fine->coarse restriction
  // and coarse->fine ghost prolongation) guarantees strict energy/mass conservation with ZERO boundary self-echo!
  let inset_xz = select(2i, 0i, is_full);
  let inset_top = select(2i, 0i, is_full);

  let d0 = cp.dst_min.xyz + vec3<f32>(f32(gid.x), f32(gid.y), f32(gid.z)) * cp.dst_dx.xyz;
  let d1 = d0 + cp.dst_dx.xyz;
  let dst_vol = max(1.0e-12, cp.dst_dx.x * cp.dst_dx.y * cp.dst_dx.z);

  let s_min_i = vec3<i32>(inset_xz, 0i, inset_xz);
  let s_max_i = vec3<i32>(i32(nx) - 1i - inset_xz, i32(ny) - 1i - inset_top, i32(nz) - 1i - inset_xz);
  let i0 = max(s_min_i, vec3<i32>(floor((d0 - cp.src_min.xyz) / cp.src_dx.xyz)));
  let i1 = min(s_max_i, vec3<i32>(ceil((d1 - cp.src_min.xyz) / cp.src_dx.xyz)) - vec3<i32>(1i));
  if (i0.x > i1.x || i0.y > i1.y || i0.z > i1.z) { return; }

  var w_tot = 0.0;
  var w_open = 0.0;
  var c0_acc = vec4<f32>(0.0);
  var c1_acc = vec4<f32>(0.0);
  var p_acc = vec4<f32>(0.0);
  var aux_x_acc = 0.0;
  var aux_y_acc = 0.0;
  var aux_z_max = cp.src_min.w;
  var aux_w_acc = 0.0;

  for (var sz = i0.z; sz <= i1.z; sz = sz + 1i) {
    let oz = max(0.0, min(d1.z, cp.src_min.z + f32(sz + 1i) * cp.src_dx.z) - max(d0.z, cp.src_min.z + f32(sz) * cp.src_dx.z));
    if (oz <= 0.0) { continue; }
    for (var sy = i0.y; sy <= i1.y; sy = sy + 1i) {
      let oy = max(0.0, min(d1.y, cp.src_min.y + f32(sy + 1i) * cp.src_dx.y) - max(d0.y, cp.src_min.y + f32(sy) * cp.src_dx.y));
      if (oy <= 0.0) { continue; }
      for (var sx = i0.x; sx <= i1.x; sx = sx + 1i) {
        let ox = max(0.0, min(d1.x, cp.src_min.x + f32(sx + 1i) * cp.src_dx.x) - max(d0.x, cp.src_min.x + f32(sx) * cp.src_dx.x));
        let ov = ox * oy * oz;
        if (ov <= 0.0) { continue; }
        w_tot = w_tot + ov;
        let fc = fluid_atlas[sc_idx(src_slot, u32(sx), u32(sy), u32(sz))];
        if (fc.prim.w > 0.5) {
          w_open = w_open + ov;
          c0_acc = c0_acc + fc.cons0 * ov;
          c1_acc = c1_acc + fc.cons1 * ov;
          p_acc = p_acc + fc.prim * ov;
          aux_x_acc = aux_x_acc + fc.aux.x * ov;
          aux_y_acc = aux_y_acc + max(0.0, fc.aux.y) * ov;
          aux_z_max = max(aux_z_max, fc.aux.z);
          aux_w_acc = aux_w_acc + fc.aux.w * ov;
        }
      }
    }
  }

  let cov = w_tot / dst_vol;
  // Strictly restrict full 2x2x2 covered interior coarse cells (cov >= 0.85) so the 1-cell coarse buffer
  // ring stays disjoint from the fine ghost collar (strict Berger-Colella energy/mass conservation!).
  if (cov < select(0.85, 0.25, is_full)) { return; }
  let dst_idx = sc_idx(dst_slot, gid.x, gid.y, gid.z);
  var out_c = fluid_atlas[dst_idx];
  if (w_open > 1.0e-12) {
    let inv_w = 1.0 / w_open;
    let c0_new = c0_acc * inv_w;
    let c1_new = c1_acc * inv_w;
    let p_avg = p_acc * inv_w;
    out_c.cons0 = c0_new;
    out_c.cons1 = c1_new;
    out_c.prim = sc_recompute_prim(c0_new, c1_new, p_avg);
    out_c.aux = vec4<f32>(aux_x_acc * inv_w, aux_y_acc * inv_w, max(out_c.prim.x, aux_z_max), aux_w_acc * inv_w);
    fluid_atlas[dst_idx] = out_c;
  } else if (is_full && cov >= 0.85) {
    out_c.prim.w = 0.0;
    fluid_atlas[dst_idx] = out_c;
  }
}

// Conservative trilinear Coarse -> Fine prolongation for Fluid (boundary collar OR full-grid refinement init)
@compute @workgroup_size(4, 4, 4)
fn schroeder_prolongate_fluid(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = cp.u0.x; let ny = cp.u0.y; let nz = cp.u0.z;
  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) { return; }
  let is_full = cp.u1.z == 3u;
  if (!is_full) {
    // Exact 2-fine-cell (= 1 coarse parent cell) Berger-Colella ghost collar matching inset=2 restriction:
    // ZERO unrestricted gap cells between fine interior (2..nx-3, 0..ny-3, 2..nz-3) and parent buffer ring!
    let on_collar = (gid.x <= 1u || gid.x + 2u >= nx || gid.y + 2u >= ny || gid.z <= 1u || gid.z + 2u >= nz);
    if (!on_collar) { return; }
  }
  let src_slot = cp.u1.x;
  let dst_slot = cp.u1.y;
  let dst_idx = sc_idx(dst_slot, gid.x, gid.y, gid.z);
  let existing = fluid_atlas[dst_idx];
  if (!is_full && existing.prim.w < 0.5) { return; }

  let p_w = cp.dst_min.xyz + (vec3<f32>(f32(gid.x), f32(gid.y), f32(gid.z)) + 0.5) * cp.dst_dx.xyz;
  let s_coord = (p_w - cp.src_min.xyz) / cp.src_dx.xyz - vec3<f32>(0.5);
  let i0 = clamp(vec3<i32>(floor(s_coord)), vec3<i32>(0i), vec3<i32>(i32(nx) - 1i, i32(ny) - 1i, i32(nz) - 1i));
  let i1 = min(i0 + vec3<i32>(1i), vec3<i32>(i32(nx) - 1i, i32(ny) - 1i, i32(nz) - 1i));
  let f = clamp(s_coord - vec3<f32>(i0), vec3<f32>(0.0), vec3<f32>(1.0));

  var w_sum = 0.0;
  var c0_acc = vec4<f32>(0.0);
  var c1_acc = vec4<f32>(0.0);
  var p_acc = vec4<f32>(0.0);
  var aux_x = 0.0;
  var aux_y = 0.0;
  var aux_z = cp.src_min.w;
  var aux_w = 0.0;
  for (var dz = 0u; dz < 2u; dz = dz + 1u) {
    let wz = select(1.0 - f.z, f.z, dz == 1u);
    let cz = select(u32(i0.z), u32(i1.z), dz == 1u);
    for (var dy = 0u; dy < 2u; dy = dy + 1u) {
      let wy = select(1.0 - f.y, f.y, dy == 1u);
      let cy = select(u32(i0.y), u32(i1.y), dy == 1u);
      for (var dx = 0u; dx < 2u; dx = dx + 1u) {
        let wx = select(1.0 - f.x, f.x, dx == 1u);
        let cx = select(u32(i0.x), u32(i1.x), dx == 1u);
        let wt = wx * wy * wz;
        let sc = fluid_atlas[sc_idx(src_slot, cx, cy, cz)];
        if (sc.prim.w > 0.5) {
          w_sum = w_sum + wt;
          c0_acc = c0_acc + sc.cons0 * wt;
          c1_acc = c1_acc + sc.cons1 * wt;
          p_acc = p_acc + sc.prim * wt;
          aux_x = aux_x + sc.aux.x * wt;
          aux_y = aux_y + max(0.0, sc.aux.y) * wt;
          aux_z = max(aux_z, sc.aux.z);
          aux_w = aux_w + sc.aux.w * wt;
        }
      }
    }
  }
  if (w_sum <= 1.0e-6) { return; }
  let inv_w = 1.0 / w_sum;
  let c0_new = c0_acc * inv_w;
  let c1_new = c1_acc * inv_w;
  let prim_new = sc_recompute_prim(c0_new, c1_new, p_acc * inv_w);
  var out_c = existing;
  if (is_full) {
    out_c.cons0 = c0_new;
    out_c.cons1 = c1_new;
    out_c.prim = prim_new;
    out_c.aux = vec4<f32>(aux_x * inv_w, aux_y * inv_w, max(prim_new.x, aux_z), aux_w * inv_w);
  } else {
    // Exact Berger-Colella coarse-to-fine ghost collar Dirichlet copy: eliminates stale collar pressure/heat ratchets!
    out_c.cons0 = c0_new;
    out_c.cons1 = c1_new;
    out_c.prim = prim_new;
    out_c.aux.y = aux_y * inv_w;
    out_c.aux.z = max(prim_new.x, aux_z);
  }
  fluid_atlas[dst_idx] = out_c;
}

// Conservative Fine -> Coarse restriction for 2-Group Neutronics
@compute @workgroup_size(4, 4, 4)
fn schroeder_restrict_neutron(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = cp.u0.x; let ny = cp.u0.y; let nz = cp.u0.z;
  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) { return; }
  let src_slot = cp.u1.x;
  let dst_slot = cp.u1.y;
  let is_full = cp.u1.z == 1u;
  // Exact Berger-Colella 2-cell fine inset (1 coarse buffer cell between fine->coarse restriction
  // and coarse->fine ghost prolongation) guarantees strict energy/mass conservation with ZERO boundary self-echo!
  let inset_xz = select(2i, 0i, is_full);
  let inset_top = select(2i, 0i, is_full);

  let d0 = cp.dst_min.xyz + vec3<f32>(f32(gid.x), f32(gid.y), f32(gid.z)) * cp.dst_dx.xyz;
  let d1 = d0 + cp.dst_dx.xyz;
  let dst_vol = max(1.0e-12, cp.dst_dx.x * cp.dst_dx.y * cp.dst_dx.z);

  let s_min_i = vec3<i32>(inset_xz, 0i, inset_xz);
  let s_max_i = vec3<i32>(i32(nx) - 1i - inset_xz, i32(ny) - 1i - inset_top, i32(nz) - 1i - inset_xz);
  let i0 = max(s_min_i, vec3<i32>(floor((d0 - cp.src_min.xyz) / cp.src_dx.xyz)));
  let i1 = min(s_max_i, vec3<i32>(ceil((d1 - cp.src_min.xyz) / cp.src_dx.xyz)) - vec3<i32>(1i));
  if (i0.x > i1.x || i0.y > i1.y || i0.z > i1.z) { return; }

  var w_tot = 0.0;
  var phi_acc = vec3<f32>(0.0);
  var keff_max = 0.0;
  var prec0_acc = vec4<f32>(0.0);
  var prec1_acc = vec2<f32>(0.0);
  for (var sz = i0.z; sz <= i1.z; sz = sz + 1i) {
    let oz = max(0.0, min(d1.z, cp.src_min.z + f32(sz + 1i) * cp.src_dx.z) - max(d0.z, cp.src_min.z + f32(sz) * cp.src_dx.z));
    if (oz <= 0.0) { continue; }
    for (var sy = i0.y; sy <= i1.y; sy = sy + 1i) {
      let oy = max(0.0, min(d1.y, cp.src_min.y + f32(sy + 1i) * cp.src_dx.y) - max(d0.y, cp.src_min.y + f32(sy) * cp.src_dx.y));
      if (oy <= 0.0) { continue; }
      for (var sx = i0.x; sx <= i1.x; sx = sx + 1i) {
        let ox = max(0.0, min(d1.x, cp.src_min.x + f32(sx + 1i) * cp.src_dx.x) - max(d0.x, cp.src_min.x + f32(sx) * cp.src_dx.x));
        let ov = ox * oy * oz;
        if (ov <= 0.0) { continue; }
        w_tot = w_tot + ov;
        let nc = nuc_atlas[sc_idx(src_slot, u32(sx), u32(sy), u32(sz))];
        phi_acc = phi_acc + nc.phi_p.xyz * ov;
        keff_max = max(keff_max, nc.phi_p.w);
        prec0_acc = prec0_acc + nc.prec0 * ov;
        prec1_acc = prec1_acc + nc.prec1.xy * ov;
      }
    }
  }
  if (w_tot / dst_vol < select(0.85, 0.25, is_full)) { return; }
  let inv_w = 1.0 / max(1.0e-12, w_tot);
  let dst_idx = sc_idx(dst_slot, gid.x, gid.y, gid.z);
  var out_n = nuc_atlas[dst_idx];
  out_n.phi_p = vec4<f32>(phi_acc * inv_w, keff_max);
  out_n.prec0 = prec0_acc * inv_w;
  out_n.prec1 = vec4<f32>(prec1_acc * inv_w, out_n.prec1.z, out_n.prec1.w);
  nuc_atlas[dst_idx] = out_n;
}

// Coarse -> Fine trilinear prolongation for 2-Group Neutronics (outer ghost shell OR full fine init)
@compute @workgroup_size(4, 4, 4)
fn schroeder_prolongate_neutron(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = cp.u0.x; let ny = cp.u0.y; let nz = cp.u0.z;
  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) { return; }
  let is_full = cp.u1.z == 3u;
  if (!is_full) {
    // Exact 2-fine-cell (= 1 coarse parent cell) Berger-Colella ghost collar matching inset=2 restriction:
    // ZERO unrestricted gap cells between fine interior (2..nx-3, 0..ny-3, 2..nz-3) and parent buffer ring!
    let on_collar = (gid.x <= 1u || gid.x + 2u >= nx || gid.y + 2u >= ny || gid.z <= 1u || gid.z + 2u >= nz);
    if (!on_collar) { return; }
  }
  let src_slot = cp.u1.x;
  let dst_slot = cp.u1.y;
  let p_w = cp.dst_min.xyz + (vec3<f32>(f32(gid.x), f32(gid.y), f32(gid.z)) + 0.5) * cp.dst_dx.xyz;
  let s_coord = (p_w - cp.src_min.xyz) / cp.src_dx.xyz - vec3<f32>(0.5);
  let i0 = clamp(vec3<i32>(floor(s_coord)), vec3<i32>(0i), vec3<i32>(i32(nx) - 1i, i32(ny) - 1i, i32(nz) - 1i));
  let i1 = min(i0 + vec3<i32>(1i), vec3<i32>(i32(nx) - 1i, i32(ny) - 1i, i32(nz) - 1i));
  let f = clamp(s_coord - vec3<f32>(i0), vec3<f32>(0.0), vec3<f32>(1.0));

  var phi_acc = vec3<f32>(0.0);
  var prec0_acc = vec4<f32>(0.0);
  for (var dz = 0u; dz < 2u; dz = dz + 1u) {
    let wz = select(1.0 - f.z, f.z, dz == 1u);
    let cz = select(u32(i0.z), u32(i1.z), dz == 1u);
    for (var dy = 0u; dy < 2u; dy = dy + 1u) {
      let wy = select(1.0 - f.y, f.y, dy == 1u);
      let cy = select(u32(i0.y), u32(i1.y), dy == 1u);
      for (var dx = 0u; dx < 2u; dx = dx + 1u) {
        let wx = select(1.0 - f.x, f.x, dx == 1u);
        let cx = select(u32(i0.x), u32(i1.x), dx == 1u);
        let wt = wx * wy * wz;
        let sc = nuc_atlas[sc_idx(src_slot, cx, cy, cz)];
        phi_acc = phi_acc + sc.phi_p.xyz * wt;
        prec0_acc = prec0_acc + sc.prec0 * wt;
      }
    }
  }
  let dst_idx = sc_idx(dst_slot, gid.x, gid.y, gid.z);
  var out_n = nuc_atlas[dst_idx];
  out_n.phi_p = vec4<f32>(phi_acc.x, phi_acc.y, select(out_n.phi_p.z, phi_acc.z, is_full), out_n.phi_p.w);
  if (is_full) {
    out_n.prec0 = prec0_acc;
  }
  nuc_atlas[dst_idx] = out_n;
}

// Conservative Fine -> Coarse restriction for EM (B, J, Plasma)
@compute @workgroup_size(4, 4, 4)
fn schroeder_restrict_em(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = cp.u0.x; let ny = cp.u0.y; let nz = cp.u0.z;
  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) { return; }
  let src_slot = cp.u1.x;
  let dst_slot = cp.u1.y;

  let d0 = cp.dst_min.xyz + vec3<f32>(f32(gid.x), f32(gid.y), f32(gid.z)) * cp.dst_dx.xyz;
  let d1 = d0 + cp.dst_dx.xyz;
  let dst_vol = max(1.0e-12, cp.dst_dx.x * cp.dst_dx.y * cp.dst_dx.z);
  let i0 = max(vec3<i32>(0i), vec3<i32>(floor((d0 - cp.src_min.xyz) / cp.src_dx.xyz)));
  let i1 = min(vec3<i32>(i32(nx) - 1i, i32(ny) - 1i, i32(nz) - 1i), vec3<i32>(ceil((d1 - cp.src_min.xyz) / cp.src_dx.xyz)) - vec3<i32>(1i));
  if (i0.x > i1.x || i0.y > i1.y || i0.z > i1.z) { return; }

  var w_tot = 0.0;
  var b_acc = vec4<f32>(0.0);
  var j_acc = vec4<f32>(0.0);
  var t_acc = vec3<f32>(0.0);
  var best_ne = 0.0;
  var best_fuel_code = 0.0;
  for (var sz = i0.z; sz <= i1.z; sz = sz + 1i) {
    let oz = max(0.0, min(d1.z, cp.src_min.z + f32(sz + 1i) * cp.src_dx.z) - max(d0.z, cp.src_min.z + f32(sz) * cp.src_dx.z));
    if (oz <= 0.0) { continue; }
    for (var sy = i0.y; sy <= i1.y; sy = sy + 1i) {
      let oy = max(0.0, min(d1.y, cp.src_min.y + f32(sy + 1i) * cp.src_dx.y) - max(d0.y, cp.src_min.y + f32(sy) * cp.src_dx.y));
      if (oy <= 0.0) { continue; }
      for (var sx = i0.x; sx <= i1.x; sx = sx + 1i) {
        let ox = max(0.0, min(d1.x, cp.src_min.x + f32(sx + 1i) * cp.src_dx.x) - max(d0.x, cp.src_min.x + f32(sx) * cp.src_dx.x));
        let ov = ox * oy * oz;
        if (ov <= 0.0) { continue; }
        w_tot = w_tot + ov;
        let ec = em_atlas[sc_idx(src_slot, u32(sx), u32(sy), u32(sz))];
        b_acc = b_acc + ec.b_psi * ov;
        j_acc = j_acc + ec.j_eta * ov;
        t_acc = t_acc + ec.te_ti.xyz * ov;
        if (ec.te_ti.z > best_ne) {
          best_ne = ec.te_ti.z;
          best_fuel_code = ec.te_ti.w;
        }
      }
    }
  }
  if (w_tot / dst_vol < 0.5) { return; }
  let inv_w = 1.0 / max(1.0e-12, w_tot);
  let dst_idx = sc_idx(dst_slot, gid.x, gid.y, gid.z);
  var out_e: UnifiedEmCell;
  out_e.b_psi = b_acc * inv_w;
  out_e.j_eta = j_acc * inv_w;
  out_e.te_ti = vec4<f32>(t_acc * inv_w, best_fuel_code);
  em_atlas[dst_idx] = out_e;
}

// Coarse -> Fine full trilinear prolongation for EM (on fine-level refinement init)
@compute @workgroup_size(4, 4, 4)
fn schroeder_prolongate_em(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = cp.u0.x; let ny = cp.u0.y; let nz = cp.u0.z;
  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) { return; }
  let src_slot = cp.u1.x;
  let dst_slot = cp.u1.y;
  let p_w = cp.dst_min.xyz + (vec3<f32>(f32(gid.x), f32(gid.y), f32(gid.z)) + 0.5) * cp.dst_dx.xyz;
  let s_coord = (p_w - cp.src_min.xyz) / cp.src_dx.xyz - vec3<f32>(0.5);
  let i0 = clamp(vec3<i32>(floor(s_coord)), vec3<i32>(0i), vec3<i32>(i32(nx) - 1i, i32(ny) - 1i, i32(nz) - 1i));
  let i1 = min(i0 + vec3<i32>(1i), vec3<i32>(i32(nx) - 1i, i32(ny) - 1i, i32(nz) - 1i));
  let f = clamp(s_coord - vec3<f32>(i0), vec3<f32>(0.0), vec3<f32>(1.0));

  var b_acc = vec4<f32>(0.0);
  var j_acc = vec4<f32>(0.0);
  var t_acc = vec4<f32>(0.0);
  for (var dz = 0u; dz < 2u; dz = dz + 1u) {
    let wz = select(1.0 - f.z, f.z, dz == 1u);
    let cz = select(u32(i0.z), u32(i1.z), dz == 1u);
    for (var dy = 0u; dy < 2u; dy = dy + 1u) {
      let wy = select(1.0 - f.y, f.y, dy == 1u);
      let cy = select(u32(i0.y), u32(i1.y), dy == 1u);
      for (var dx = 0u; dx < 2u; dx = dx + 1u) {
        let wx = select(1.0 - f.x, f.x, dx == 1u);
        let cx = select(u32(i0.x), u32(i1.x), dx == 1u);
        let wt = wx * wy * wz;
        let sc = em_atlas[sc_idx(src_slot, cx, cy, cz)];
        b_acc = b_acc + sc.b_psi * wt;
        j_acc = j_acc + sc.j_eta * wt;
        t_acc = t_acc + sc.te_ti * wt;
      }
    }
  }
  let dst_idx = sc_idx(dst_slot, gid.x, gid.y, gid.z);
  var out_e: UnifiedEmCell;
  out_e.b_psi = b_acc;
  out_e.j_eta = j_acc;
  out_e.te_ti = t_acc;
  em_atlas[dst_idx] = out_e;
}
`;

const COUPLE_PIPELINE_CACHE = new WeakMap();

function getCouplePipelines(device) {
  let cached = COUPLE_PIPELINE_CACHE.get(device);
  if (cached) return cached;
  const mod = device.createShaderModule({ label: 'ulg-ss-tree-couple-wgsl', code: SCHROEDER_TREE_COUPLE_WGSL });
  const bgl = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform', hasDynamicOffset: true, minBindingSize: 96 } },
      { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
      { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
      { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } }
    ]
  });
  const pl = device.createPipelineLayout({ bindGroupLayouts: [bgl] });
  const mk = (entryPoint) => device.createComputePipeline({
    label: `ulg-ss-tree-${entryPoint}`,
    layout: pl,
    compute: { module: mod, entryPoint }
  });
  cached = {
    bgl,
    initAmb: mk('schroeder_init_level_ambient'),
    restrictFluid: mk('schroeder_restrict_fluid'),
    prolongateFluid: mk('schroeder_prolongate_fluid'),
    restrictNeutron: mk('schroeder_restrict_neutron'),
    prolongateNeutron: mk('schroeder_prolongate_neutron'),
    restrictEm: mk('schroeder_restrict_em'),
    prolongateEm: mk('schroeder_prolongate_em')
  };
  COUPLE_PIPELINE_CACHE.set(device, cached);
  return cached;
}

export function createSchroederFieldTreeGpu(device, {
  label = 'ulg-ss-tree',
  gridDims = [24, 22, 24],
  domainMinM = [-1.75, 0.0, -1.75],
  domainMaxM = [1.75, 2.5, 1.75],
  rootGlobalLevel = 0,
  chartScaleM = 1.0,
  chartOriginM = [0, 0, 0],
  eosMode = 0,
  ambientPressurePa = 101325.0,
  ambientTempK = 300.0,
  gravityY = -9.81,
  hasFluid = true,
  hasNeutrons = true,
  hasEm = true,
  hasSolidVoxels = true,
  fluidCellsInit = null,
  emCellsInit = null,
  neutronCellsInit = null,
  maxResidentLevels = MAX_SCHROEDER_TREE_LEVELS
} = {}) {
  const safeRootGlobalLevel = Math.max(-64, Math.min(96, Math.trunc(Number(rootGlobalLevel) || 0)));
  const safeChartScaleM = (Number.isFinite(Number(chartScaleM)) && Number(chartScaleM) > 0) ? Number(chartScaleM) : 1.0;
  const safeChartOriginM = [
    Number(chartOriginM?.[0]) || 0,
    Number(chartOriginM?.[1]) || 0,
    Number(chartOriginM?.[2]) || 0
  ];
  const nx = Math.max(4, Math.trunc(Number(gridDims[0]) || 24));
  const ny = Math.max(4, Math.trunc(Number(gridDims[1]) || 22));
  const nz = Math.max(4, Math.trunc(Number(gridDims[2]) || 24));
  const cellCount = nx * ny * nz;
  // Align per-level stride to 16 cells so byte offsets are exact multiples of 256 B across ALL struct sizes (48, 64, 96 B)!
  const levelStrideCells = Math.ceil(cellCount / 16) * 16;
  const levelFluidBytes = cellCount * UNIFIED_FLUID_CELL_BYTES;
  const levelFluidStrideBytes = levelStrideCells * UNIFIED_FLUID_CELL_BYTES;
  const levelNeutronBytes = cellCount * UNIFIED_NEUTRON_CELL_BYTES;
  const levelNeutronStrideBytes = levelStrideCells * UNIFIED_NEUTRON_CELL_BYTES;
  const levelEmBytes = cellCount * UNIFIED_EM_CELL_BYTES;
  const levelEmStrideBytes = levelStrideCells * UNIFIED_EM_CELL_BYTES;
  const levelSolidVoxelBytes = cellCount * UNIFIED_SOLID_VOXEL_BYTES;
  const levelSolidVoxelStrideBytes = levelStrideCells * UNIFIED_SOLID_VOXEL_BYTES;

  const maxStorageBytes = Number(device.limits?.maxStorageBufferBindingSize) || (128 * 1024 * 1024);
  const largestStrideBytes = Math.max(levelFluidStrideBytes, levelNeutronStrideBytes, levelEmStrideBytes, levelSolidVoxelStrideBytes);
  const hwMaxLevels = Math.max(1, Math.min(MAX_SCHROEDER_TREE_LEVELS, Math.floor(Math.min(maxStorageBytes, 64 * 1024 * 1024) / largestStrideBytes)));
  const maxLevelsCap = Math.max(1, Math.min(hwMaxLevels, Math.trunc(Number(maxResidentLevels) || MAX_SCHROEDER_TREE_LEVELS)));

  const RW_STORAGE = GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST | GPU_BUFFER_USAGE.COPY_SRC;
  const allocStorage = (name, sizeBytes) => {
    const aligned = Math.max(256, Math.ceil(sizeBytes / 256) * 256);
    if (aligned > maxStorageBytes) {
      throw new RangeError(`SchroederFieldTree buffer ${name} (${aligned} B) exceeds maxStorageBufferBindingSize (${maxStorageBytes} B)`);
    }
    return device.createBuffer({ label: `${label}-${name}`, size: aligned, usage: RW_STORAGE });
  };

  let allocatedCapacity = 1; // Starts at 1 level (~5 MiB): zero waste on quiescent single-level assemblies!
  let epoch = 0;
  let disposed = false;
  const retiredBuffers = [];

  let fluidAtlasA = allocStorage('fluid-atlas-a', hasFluid ? levelFluidStrideBytes * allocatedCapacity : 256);
  let fluidAtlasB = allocStorage('fluid-atlas-b', hasFluid ? levelFluidStrideBytes * allocatedCapacity : 256);
  let neutronAtlasA = allocStorage('neutron-atlas-a', hasNeutrons ? levelNeutronStrideBytes * allocatedCapacity : 256);
  let neutronAtlasB = allocStorage('neutron-atlas-b', hasNeutrons ? levelNeutronStrideBytes * allocatedCapacity : 256);
  let emAtlasA = allocStorage('em-atlas-a', hasEm ? levelEmStrideBytes * allocatedCapacity : 256);
  let solidVoxelAtlas = allocStorage('solid-vox-atlas', hasSolidVoxels ? levelSolidVoxelStrideBytes * allocatedCapacity : 256);

  // Per-level uniform ActiveGridHeader ring (maxLevelsCap slots x 256 B) + TreeMeta + ScaleChartTable + CoupleParams
  const gridHeaderBuf = device.createBuffer({
    label: `${label}-grid-headers`,
    size: MAX_SCHROEDER_TREE_LEVELS * SCHROEDER_GRID_HEADER_STRIDE_BYTES,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });
  const treeMetaBuf = device.createBuffer({
    label: `${label}-meta`,
    size: SCHROEDER_TREE_META_BYTES,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });
  const scaleChartBuf = device.createBuffer({
    label: `${label}-scale-charts`,
    size: 64 * 64, // up to 64 SchroederScaleChartRecords (64 B each)
    usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST | GPU_BUFFER_USAGE.COPY_SRC
  });
  const coupleParamsBuf = device.createBuffer({
    label: `${label}-couple-params`,
    size: COUPLE_PARAM_SLOTS * COUPLE_PARAM_STRIDE_BYTES,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });

  // Upload initial Level 0 fields into slot 0
  const uploadSlot0 = (buf, src, expectedBytes) => {
    if (!src) return;
    const bytes = Math.min(src.byteLength, expectedBytes);
    const view = ArrayBuffer.isView(src)
      ? new Uint8Array(src.buffer, src.byteOffset, bytes)
      : new Uint8Array(src, 0, bytes);
    device.queue.writeBuffer(buf, 0, view);
  };
  if (hasFluid && fluidCellsInit) {
    uploadSlot0(fluidAtlasA, fluidCellsInit, levelFluidBytes);
    uploadSlot0(fluidAtlasB, fluidCellsInit, levelFluidBytes);
  }
  if (hasEm && emCellsInit) {
    uploadSlot0(emAtlasA, emCellsInit, levelEmBytes);
  }
  if (hasNeutrons && neutronCellsInit) {
    uploadSlot0(neutronAtlasA, neutronCellsInit, levelNeutronBytes);
    uploadSlot0(neutronAtlasB, neutronCellsInit, levelNeutronBytes);
  }

  const baseMin0 = [Number(domainMinM[0]) || 0, Number(domainMinM[1]) || 0, Number(domainMinM[2]) || 0];
  const baseMax0 = [Number(domainMaxM[0]) || 1, Number(domainMaxM[1]) || 1, Number(domainMaxM[2]) || 1];
  const makeLevelEntry = (slotIdx, chartId, globalLevel, minM, maxM) => {
    const dx = Math.max(1e-4, (maxM[0] - minM[0]) / nx);
    const dy = Math.max(1e-4, (maxM[1] - minM[1]) / ny);
    const dz = Math.max(1e-4, (maxM[2] - minM[2]) / nz);
    return {
      slotIdx,
      chartId,
      globalLevel,
      domainMinM: [minM[0], minM[1], minM[2]],
      domainMaxM: [maxM[0], maxM[1], maxM[2]],
      dx,
      dy,
      dz,
      childMinM: [1e9, 1e9, 1e9],
      childMaxM: [-1e9, -1e9, -1e9],
      idleEpochs: 0,
      liveMaxWaveSpeedMs: 0,
      liveMaxWindSpeedMs: 0
    };
  };

  let baseSpacingM = Math.max(1e-4, Math.min(
    (baseMax0[0] - baseMin0[0]) / nx,
    (baseMax0[1] - baseMin0[1]) / ny,
    (baseMax0[2] - baseMin0[2]) / nz
  ));

  let atlasRuntime = createDynamicSchroederScaleAtlasRuntime({
    referenceSpacingM: baseSpacingM * safeChartScaleM,
    rootGlobalBaseLevel: safeRootGlobalLevel,
    rootLocalMinLevel: 0,
    rootLocalMaxLevel: 0,
    maxActiveCharts: 64,
    minIdleEpochsBeforeRetire: 12
  });
  atlasRuntime.setChartOccupancy(0, cellCount);

  const lodController = createDynamicHierarchyLodController({
    initialActiveLevelCount: 1,
    minActiveLevelCount: 1,
    maxActiveLevelCount: maxLevelsCap,
    targetSyncHz: 30,
    stepsPerSchedule: 1,
    refineHoldSchedules: 2,
    coarsenHoldSchedules: 8
  });

  // Active Schroeder levels sorted strictly finest (index 0) -> coarsest (index M-1)
  let levels = [makeLevelEntry(0, 0, safeRootGlobalLevel, baseMin0, baseMax0)];
  let expansionCount = 0;
  let refinementCount = 0;
  let retirementCount = 0;
  let peakLevelCountSeen = 1;
  let peakOuterSpanM = baseMax0[0] - baseMin0[0];
  let simTimeLast = 0;
  let dtLast = 1 / 60;
  let curPAmb = ambientPressurePa;
  let curTAmb = ambientTempK;
  let curGravityY = gravityY;

  const couplePipes = getCouplePipelines(device);
  let coupleBg = null;
  let coupleBgEpoch = -1;
  function getCoupleBg() {
    if (coupleBg && coupleBgEpoch === epoch) return coupleBg;
    coupleBg = device.createBindGroup({
      layout: couplePipes.bgl,
      entries: [
        { binding: 0, resource: { buffer: coupleParamsBuf, offset: 0, size: 96 } },
        { binding: 1, resource: { buffer: fluidAtlasA } },
        { binding: 2, resource: { buffer: neutronAtlasA } },
        { binding: 3, resource: { buffer: emAtlasA } }
      ]
    });
    coupleBgEpoch = epoch;
    return coupleBg;
  }

  function refreshHierarchyMetadata() {
    levels.sort((a, b) => a.globalLevel - b.globalLevel);
    for (let i = 0; i < levels.length; i += 1) {
      const lv = levels[i];
      if (i > 0) {
        const ch = levels[i - 1];
        lv.childMinM = [ch.domainMinM[0], ch.domainMinM[1], ch.domainMinM[2]];
        lv.childMaxM = [ch.domainMaxM[0], ch.domainMaxM[1], ch.domainMaxM[2]];
      } else {
        lv.childMinM = [1e9, 1e9, 1e9];
        lv.childMaxM = [-1e9, -1e9, -1e9];
      }
    }
    const outer = levels[levels.length - 1];
    const outerSpan = Math.max(outer.domainMaxM[0] - outer.domainMinM[0], outer.domainMaxM[2] - outer.domainMinM[2]);
    if (levels.length > peakLevelCountSeen) peakLevelCountSeen = levels.length;
    if (outerSpan > peakOuterSpanM) peakOuterSpanM = outerSpan;

    // Sync canonical GPU SchroederScaleAtlas chart table!
    const snap = atlasRuntime.snapshotAtlas();
    const packedCharts = packSchroederScaleAtlasChartTable(snap);
    const copyBytes = Math.min(packedCharts.byteLength, 64 * 64);
    device.queue.writeBuffer(scaleChartBuf, 0, packedCharts.buffer, packedCharts.byteOffset, copyBytes);

    writeAllLevelHeaders(dtLast, simTimeLast);
    writeCouplingStepParams();
  }

  const headerScratch = new ArrayBuffer(64);
  const headerU32 = new Uint32Array(headerScratch, 0, 4);
  const headerF32 = new Float32Array(headerScratch, 16, 12);
  const metaScratch = new ArrayBuffer(SCHROEDER_TREE_META_BYTES);
  const metaU32 = new Uint32Array(metaScratch);
  const metaF32 = new Float32Array(metaScratch);

  function writeAllLevelHeaders(dtS = dtLast, simTimeS = simTimeLast, envOverride = null) {
    if (disposed) return;
    dtLast = Math.max(1e-6, Number(dtS) || (1 / 60));
    simTimeLast = Number(simTimeS) || 0;
    if (envOverride) {
      if (Number.isFinite(Number(envOverride.ambientPressurePa))) curPAmb = Number(envOverride.ambientPressurePa);
      if (Number.isFinite(Number(envOverride.ambientTempK))) curTAmb = Number(envOverride.ambientTempK);
      if (Number.isFinite(Number(envOverride.gravityY))) curGravityY = Number(envOverride.gravityY);
    }

    for (let i = 0; i < levels.length; i += 1) {
      const lv = levels[i];
      headerU32[0] = nx >>> 0;
      headerU32[1] = ny >>> 0;
      headerU32[2] = nz >>> 0;
      headerU32[3] = cellCount >>> 0;
      headerF32[0] = lv.domainMinM[0];
      headerF32[1] = lv.domainMinM[1];
      headerF32[2] = lv.domainMinM[2];
      headerF32[3] = dtLast;
      headerF32[4] = lv.dx;
      headerF32[5] = lv.dy;
      headerF32[6] = lv.dz;
      headerF32[7] = curGravityY;
      headerF32[8] = eosMode;
      headerF32[9] = curPAmb;
      headerF32[10] = curTAmb;
      headerF32[11] = simTimeLast;
      device.queue.writeBuffer(gridHeaderBuf, lv.slotIdx * SCHROEDER_GRID_HEADER_STRIDE_BYTES, headerScratch);
    }

    const safeP = Math.max(1e3, curPAmb);
    const safeT = Math.max(200, curTAmb);
    const safeRho = Math.max(0.05, safeP / (287.0 * safeT));
    const safeCv = eosMode === 0 ? 717.5 : (287.0 / 0.34);

    metaU32.fill(0);
    metaU32[0] = nx >>> 0;
    metaU32[1] = ny >>> 0;
    metaU32[2] = nz >>> 0;
    metaU32[3] = levelStrideCells >>> 0;
    metaU32[4] = levels.length >>> 0;
    metaU32[5] = 0; // base level L0 is always in physical slot 0
    metaU32[6] = levels[levels.length - 1].slotIdx >>> 0;
    metaU32[7] = eosMode >>> 0;
    metaF32[8] = safeP;
    metaF32[9] = safeT;
    metaF32[10] = safeRho;
    metaF32[11] = safeCv;

    for (let i = 0; i < levels.length && i < MAX_SCHROEDER_TREE_LEVELS; i += 1) {
      const lv = levels[i];
      const o = 12 + i * 24; // 48 bytes / 4 = 12 floats; 96 bytes / 4 = 24 floats
      const spX = Math.max(1e-4, lv.domainMaxM[0] - lv.domainMinM[0]);
      const spY = Math.max(1e-4, lv.domainMaxM[1] - lv.domainMinM[1]);
      const spZ = Math.max(1e-4, lv.domainMaxM[2] - lv.domainMinM[2]);
      metaF32[o + 0] = lv.domainMinM[0];
      metaF32[o + 1] = lv.domainMinM[1];
      metaF32[o + 2] = lv.domainMinM[2];
      metaF32[o + 3] = lv.globalLevel;
      metaF32[o + 4] = lv.domainMaxM[0];
      metaF32[o + 5] = lv.domainMaxM[1];
      metaF32[o + 6] = lv.domainMaxM[2];
      metaF32[o + 7] = Math.min(lv.dx, lv.dy, lv.dz);
      metaF32[o + 8] = 1.0 / spX;
      metaF32[o + 9] = 1.0 / spY;
      metaF32[o + 10] = 1.0 / spZ;
      metaF32[o + 11] = lv.slotIdx;
      metaF32[o + 12] = lv.dx;
      metaF32[o + 13] = lv.dy;
      metaF32[o + 14] = lv.dz;
      metaF32[o + 15] = i + 1 < levels.length ? 1.0 : 0.0;
      metaF32[o + 16] = lv.childMinM[0];
      metaF32[o + 17] = lv.childMinM[1];
      metaF32[o + 18] = lv.childMinM[2];
      metaF32[o + 19] = i > 0 ? 1.0 : 0.0;
      metaF32[o + 20] = lv.childMaxM[0];
      metaF32[o + 21] = lv.childMaxM[1];
      metaF32[o + 22] = lv.childMaxM[2];
      metaF32[o + 23] = i;
    }
    device.queue.writeBuffer(treeMetaBuf, 0, metaScratch);
  }

  const coupleScratch = new ArrayBuffer(96);
  const coupleU32 = new Uint32Array(coupleScratch, 0, 8);
  const coupleF32 = new Float32Array(coupleScratch, 32, 16);

  function writeCoupleSlot(slotIndex, srcLv, dstLv, mode) {
    const safeP = Math.max(1e3, curPAmb);
    const safeT = Math.max(200, curTAmb);
    const safeRho = Math.max(0.05, safeP / (287.0 * safeT));
    const safeCv = eosMode === 0 ? 717.5 : (287.0 / 0.34);
    coupleU32[0] = nx >>> 0;
    coupleU32[1] = ny >>> 0;
    coupleU32[2] = nz >>> 0;
    coupleU32[3] = levelStrideCells >>> 0;
    coupleU32[4] = (srcLv ? srcLv.slotIdx : 0) >>> 0;
    coupleU32[5] = (dstLv ? dstLv.slotIdx : 0) >>> 0;
    coupleU32[6] = mode >>> 0;
    coupleU32[7] = eosMode >>> 0;
    coupleF32[0] = srcLv ? srcLv.domainMinM[0] : 0;
    coupleF32[1] = srcLv ? srcLv.domainMinM[1] : 0;
    coupleF32[2] = srcLv ? srcLv.domainMinM[2] : 0;
    coupleF32[3] = safeP;
    coupleF32[4] = srcLv ? srcLv.dx : 1;
    coupleF32[5] = srcLv ? srcLv.dy : 1;
    coupleF32[6] = srcLv ? srcLv.dz : 1;
    coupleF32[7] = safeT;
    coupleF32[8] = dstLv ? dstLv.domainMinM[0] : 0;
    coupleF32[9] = dstLv ? dstLv.domainMinM[1] : 0;
    coupleF32[10] = dstLv ? dstLv.domainMinM[2] : 0;
    coupleF32[11] = safeRho;
    coupleF32[12] = dstLv ? dstLv.dx : 1;
    coupleF32[13] = dstLv ? dstLv.dy : 1;
    coupleF32[14] = dstLv ? dstLv.dz : 1;
    coupleF32[15] = safeCv;
    device.queue.writeBuffer(coupleParamsBuf, slotIndex * COUPLE_PARAM_STRIDE_BYTES, coupleScratch);
  }

  function writeCouplingStepParams() {
    for (let i = 0; i + 1 < levels.length; i += 1) {
      writeCoupleSlot(COUPLE_SLOT_RESTRICT_INT + i, levels[i], levels[i + 1], 0);
      writeCoupleSlot(COUPLE_SLOT_PROLONG_BND + i, levels[i + 1], levels[i], 2);
      writeCoupleSlot(COUPLE_SLOT_RESTRICT_FULL + i, levels[i], levels[i + 1], 1);
      writeCoupleSlot(COUPLE_SLOT_PROLONG_FULL + i, levels[i + 1], levels[i], 3);
    }
  }

  function growAtlasCapacity(targetCap, enc) {
    const nextCap = Math.min(maxLevelsCap, Math.max(targetCap, allocatedCapacity * 2));
    if (nextCap <= allocatedCapacity) return false;
    const oldCap = allocatedCapacity;
    const oldBufs = [fluidAtlasA, fluidAtlasB, neutronAtlasA, neutronAtlasB, emAtlasA, solidVoxelAtlas];

    const newFluidA = allocStorage(`fluid-atlas-a-c${nextCap}`, hasFluid ? levelFluidStrideBytes * nextCap : 256);
    const newFluidB = allocStorage(`fluid-atlas-b-c${nextCap}`, hasFluid ? levelFluidStrideBytes * nextCap : 256);
    const newNucA = allocStorage(`neutron-atlas-a-c${nextCap}`, hasNeutrons ? levelNeutronStrideBytes * nextCap : 256);
    const newNucB = allocStorage(`neutron-atlas-b-c${nextCap}`, hasNeutrons ? levelNeutronStrideBytes * nextCap : 256);
    const newEmA = allocStorage(`em-atlas-a-c${nextCap}`, hasEm ? levelEmStrideBytes * nextCap : 256);
    const newSolid = allocStorage(`solid-vox-atlas-c${nextCap}`, hasSolidVoxels ? levelSolidVoxelStrideBytes * nextCap : 256);

    if (hasFluid) {
      enc.copyBufferToBuffer(fluidAtlasA, 0, newFluidA, 0, levelFluidStrideBytes * oldCap);
      enc.copyBufferToBuffer(fluidAtlasB, 0, newFluidB, 0, levelFluidStrideBytes * oldCap);
    }
    if (hasNeutrons) {
      enc.copyBufferToBuffer(neutronAtlasA, 0, newNucA, 0, levelNeutronStrideBytes * oldCap);
      enc.copyBufferToBuffer(neutronAtlasB, 0, newNucB, 0, levelNeutronStrideBytes * oldCap);
    }
    if (hasEm) {
      enc.copyBufferToBuffer(emAtlasA, 0, newEmA, 0, levelEmStrideBytes * oldCap);
    }
    if (hasSolidVoxels) {
      enc.copyBufferToBuffer(solidVoxelAtlas, 0, newSolid, 0, levelSolidVoxelStrideBytes * oldCap);
    }

    fluidAtlasA = newFluidA;
    fluidAtlasB = newFluidB;
    neutronAtlasA = newNucA;
    neutronAtlasB = newNucB;
    emAtlasA = newEmA;
    solidVoxelAtlas = newSolid;
    allocatedCapacity = nextCap;
    epoch += 1;

    // Defer destruction of replaced buffers until GPU work completes (zero use-after-destroy!)
    if (typeof device.queue?.onSubmittedWorkDone === 'function') {
      device.queue.onSubmittedWorkDone().then(() => {
        for (const b of oldBufs) { try { b.destroy(); } catch {} }
      }).catch(() => {
        retiredBuffers.push(...oldBufs);
      });
    } else {
      retiredBuffers.push(...oldBufs);
    }
    return true;
  }

  function allocateSlot(enc) {
    const used = new Set(levels.map((l) => l.slotIdx));
    for (let s = 1; s < allocatedCapacity; s += 1) {
      if (!used.has(s)) return s;
    }
    if (allocatedCapacity < maxLevelsCap) {
      growAtlasCapacity(allocatedCapacity + 1, enc);
      for (let s = 1; s < allocatedCapacity; s += 1) {
        if (!used.has(s)) return s;
      }
    }
    // Unbounded 48-OOM sliding window fallback: if all maxLevelsCap resident slots are filled
    // (> 2^15 = 32,768x linear span!), recycle the quietest non-base intermediate slot!
    let victimIdx = -1;
    for (let i = 1; i < levels.length - 1; i += 1) {
      if (levels[i].slotIdx !== 0) {
        victimIdx = i;
        break;
      }
    }
    if (victimIdx >= 0) {
      const [victim] = levels.splice(victimIdx, 1);
      try { atlasRuntime.setChartOccupancy(victim.chartId, 0); } catch {}
      return victim.slotIdx;
    }
    return -1;
  }

  const wgX = Math.ceil(nx / 4);
  const wgY = Math.ceil(ny / 4);
  const wgZ = Math.ceil(nz / 4);

  function spawnCoarserLevel({ pAmbPa = curPAmb, tAmbK = curTAmb } = {}) {
    if (disposed) return null;
    curPAmb = pAmbPa;
    curTAmb = tAmbK;
    const prevCoarsest = levels[levels.length - 1];
    const nextGlobalLevel = prevCoarsest.globalLevel + 1;
    // Exact 2x dyadic Schroeder expansion grounded at physical floor y = 0!
    const prevSpanX = prevCoarsest.domainMaxM[0] - prevCoarsest.domainMinM[0];
    const prevSpanY = prevCoarsest.domainMaxM[1] - prevCoarsest.domainMinM[1];
    const prevSpanZ = prevCoarsest.domainMaxM[2] - prevCoarsest.domainMinM[2];
    const midX = 0.5 * (prevCoarsest.domainMinM[0] + prevCoarsest.domainMaxM[0]);
    const midZ = 0.5 * (prevCoarsest.domainMinM[2] + prevCoarsest.domainMaxM[2]);
    const prevMinY = prevCoarsest.domainMinM[1];
    const midY = 0.5 * (prevMinY + prevCoarsest.domainMaxM[1]);
    const nextMinY = prevMinY <= 1e-4 ? 0.0 : Math.max(0.0, midY - prevSpanY);
    const nextMaxY = nextMinY + prevSpanY * 2.0;
    const nextMin = [midX - prevSpanX, nextMinY, midZ - prevSpanZ];
    const nextMax = [midX + prevSpanX, nextMaxY, midZ + prevSpanZ];

    const enc = device.createCommandEncoder({ label: `${label}-spawn-L${nextGlobalLevel}` });
    const slotIdx = allocateSlot(enc);
    if (slotIdx < 0) return null;

    let chartId = 0;
    try {
      const res = atlasRuntime.ensureChartForScaleLevel({
        targetGlobalLevel: nextGlobalLevel,
        label: `${label}-L${nextGlobalLevel}`,
        originInParentUnits: nextMin
      });
      chartId = res.chartId;
      atlasRuntime.setChartOccupancy(chartId, cellCount);
    } catch {
      chartId = 0;
    }

    const newLv = makeLevelEntry(slotIdx, chartId, nextGlobalLevel, nextMin, nextMax);
    levels.push(newLv);
    expansionCount += 1;
    refreshHierarchyMetadata();

    // Initialize new coarse level to ambient, then restrict full prevCoarsest -> newLv conservatively!
    writeCoupleSlot(COUPLE_SLOT_INIT_AMBIENT, null, newLv, 4);
    const pairIdx = levels.length - 2;
    writeCoupleSlot(COUPLE_SLOT_RESTRICT_FULL + pairIdx, prevCoarsest, newLv, 1);

    const bg = getCoupleBg();
    const pass = enc.beginComputePass({ label: `${label}-init-restrict-L${nextGlobalLevel}` });
    pass.setPipeline(couplePipes.initAmb);
    pass.setBindGroup(0, bg, [COUPLE_SLOT_INIT_AMBIENT * COUPLE_PARAM_STRIDE_BYTES]);
    pass.dispatchWorkgroups(wgX, wgY, wgZ);

    const rOff = (COUPLE_SLOT_RESTRICT_FULL + pairIdx) * COUPLE_PARAM_STRIDE_BYTES;
    if (hasFluid) {
      pass.setPipeline(couplePipes.restrictFluid);
      pass.setBindGroup(0, bg, [rOff]);
      pass.dispatchWorkgroups(wgX, wgY, wgZ);
    }
    if (hasNeutrons) {
      pass.setPipeline(couplePipes.restrictNeutron);
      pass.setBindGroup(0, bg, [rOff]);
      pass.dispatchWorkgroups(wgX, wgY, wgZ);
    }
    if (hasEm) {
      pass.setPipeline(couplePipes.restrictEm);
      pass.setBindGroup(0, bg, [rOff]);
      pass.dispatchWorkgroups(wgX, wgY, wgZ);
    }
    pass.end();
    if (hasFluid) {
      enc.copyBufferToBuffer(fluidAtlasA, slotIdx * levelFluidStrideBytes, fluidAtlasB, slotIdx * levelFluidStrideBytes, levelFluidBytes);
    }
    if (hasNeutrons) {
      enc.copyBufferToBuffer(neutronAtlasA, slotIdx * levelNeutronStrideBytes, neutronAtlasB, slotIdx * levelNeutronStrideBytes, levelNeutronBytes);
    }
    device.queue.submit([enc.finish()]);
    return newLv;
  }

  function computeSnappedFinerDomain(parentLv, hotspotPos) {
    const halfSpanX = 0.5 * (parentLv.domainMaxM[0] - parentLv.domainMinM[0]);
    const halfSpanY = 0.5 * (parentLv.domainMaxM[1] - parentLv.domainMinM[1]);
    const halfSpanZ = 0.5 * (parentLv.domainMaxM[2] - parentLv.domainMinM[2]);
    // Snap fine patch origin strictly onto integer parent cells (exact 2:1 cell nesting!)
    const rawMinX = (Number(hotspotPos?.[0]) || 0) - 0.5 * halfSpanX;
    const rawMinY = Math.max(0.0, (Number(hotspotPos?.[1]) || 0) - 0.5 * halfSpanY);
    const rawMinZ = (Number(hotspotPos?.[2]) || 0) - 0.5 * halfSpanZ;
    const maxCellX = Math.max(0, Math.floor(nx / 2));
    const maxCellY = Math.max(0, Math.floor(ny / 2));
    const maxCellZ = Math.max(0, Math.floor(nz / 2));
    const ox = Math.max(0, Math.min(maxCellX, Math.round((rawMinX - parentLv.domainMinM[0]) / parentLv.dx)));
    const oy = Math.max(0, Math.min(maxCellY, Math.round((rawMinY - parentLv.domainMinM[1]) / parentLv.dy)));
    const oz = Math.max(0, Math.min(maxCellZ, Math.round((rawMinZ - parentLv.domainMinM[2]) / parentLv.dz)));
    const minM = [
      parentLv.domainMinM[0] + ox * parentLv.dx,
      parentLv.domainMinM[1] + oy * parentLv.dy,
      parentLv.domainMinM[2] + oz * parentLv.dz
    ];
    const maxM = [minM[0] + halfSpanX, minM[1] + halfSpanY, minM[2] + halfSpanZ];
    return { minM, maxM };
  }

  function spawnFinerLevel(hotspotPos, { pAmbPa = curPAmb, tAmbK = curTAmb } = {}) {
    if (disposed) return null;
    curPAmb = pAmbPa;
    curTAmb = tAmbK;
    const parentLv = levels[0];
    if (parentLv.globalLevel <= safeRootGlobalLevel - 1) return null; // Cap local refinement to 1 level finer than base level (0.5x dx)
    const nextGlobalLevel = parentLv.globalLevel - 1;
    const { minM, maxM } = computeSnappedFinerDomain(parentLv, hotspotPos);

    const enc = device.createCommandEncoder({ label: `${label}-refine-L${nextGlobalLevel}` });
    const slotIdx = allocateSlot(enc);
    if (slotIdx < 0) return null;

    let chartId = 0;
    try {
      const res = atlasRuntime.ensureChartForScaleLevel({
        targetGlobalLevel: nextGlobalLevel,
        label: `${label}-refine-L${nextGlobalLevel}`,
        originInParentUnits: minM
      });
      chartId = res.chartId;
      atlasRuntime.setChartOccupancy(chartId, cellCount);
    } catch {
      chartId = 0;
    }

    const fineLv = makeLevelEntry(slotIdx, chartId, nextGlobalLevel, minM, maxM);
    levels.unshift(fineLv);
    refinementCount += 1;
    refreshHierarchyMetadata();

    // Full trilinear prolongation from parent L0 -> fine L_-1!
    writeCoupleSlot(COUPLE_SLOT_PROLONG_FULL + 0, parentLv, fineLv, 3);
    const bg = getCoupleBg();
    const pass = enc.beginComputePass({ label: `${label}-init-prolong-L${nextGlobalLevel}` });
    const pOff = (COUPLE_SLOT_PROLONG_FULL + 0) * COUPLE_PARAM_STRIDE_BYTES;
    if (hasFluid) {
      pass.setPipeline(couplePipes.prolongateFluid);
      pass.setBindGroup(0, bg, [pOff]);
      pass.dispatchWorkgroups(wgX, wgY, wgZ);
    }
    if (hasNeutrons) {
      pass.setPipeline(couplePipes.prolongateNeutron);
      pass.setBindGroup(0, bg, [pOff]);
      pass.dispatchWorkgroups(wgX, wgY, wgZ);
    }
    if (hasEm) {
      pass.setPipeline(couplePipes.prolongateEm);
      pass.setBindGroup(0, bg, [pOff]);
      pass.dispatchWorkgroups(wgX, wgY, wgZ);
    }
    pass.end();
    if (hasFluid) {
      enc.copyBufferToBuffer(fluidAtlasA, slotIdx * levelFluidStrideBytes, fluidAtlasB, slotIdx * levelFluidStrideBytes, levelFluidBytes);
    }
    if (hasNeutrons) {
      enc.copyBufferToBuffer(neutronAtlasA, slotIdx * levelNeutronStrideBytes, neutronAtlasB, slotIdx * levelNeutronStrideBytes, levelNeutronBytes);
    }
    device.queue.submit([enc.finish()]);
    return fineLv;
  }

  function retireCoarsestLevel() {
    if (disposed || levels.length <= 1) return false;
    const outer = levels[levels.length - 1];
    if (outer.slotIdx === 0 || outer.globalLevel <= safeRootGlobalLevel) return false;
    levels.pop();
    retirementCount += 1;
    try {
      atlasRuntime.setChartOccupancy(outer.chartId, 0);
      atlasRuntime.advanceEpochAndRetireEmptyCharts({ keepRoot: true });
    } catch {}
    refreshHierarchyMetadata();
    return true;
  }

  function retireFinestRefinedLevel() {
    if (disposed || levels.length <= 1) return false;
    const finest = levels[0];
    if (finest.slotIdx === 0 || finest.globalLevel >= safeRootGlobalLevel) return false;
    const parentLv = levels[1];
    // Conservatively restrict fine interior back into parent L0 before retiring!
    writeCoupleSlot(COUPLE_SLOT_RESTRICT_FULL + 0, finest, parentLv, 1);
    const enc = device.createCommandEncoder({ label: `${label}-retire-L${finest.globalLevel}` });
    const bg = getCoupleBg();
    const pass = enc.beginComputePass({ label: `${label}-retire-restrict` });
    const rOff = (COUPLE_SLOT_RESTRICT_FULL + 0) * COUPLE_PARAM_STRIDE_BYTES;
    if (hasFluid) {
      pass.setPipeline(couplePipes.restrictFluid);
      pass.setBindGroup(0, bg, [rOff]);
      pass.dispatchWorkgroups(wgX, wgY, wgZ);
    }
    if (hasNeutrons) {
      pass.setPipeline(couplePipes.restrictNeutron);
      pass.setBindGroup(0, bg, [rOff]);
      pass.dispatchWorkgroups(wgX, wgY, wgZ);
    }
    pass.end();
    if (hasFluid) {
      enc.copyBufferToBuffer(fluidAtlasA, parentLv.slotIdx * levelFluidStrideBytes, fluidAtlasB, parentLv.slotIdx * levelFluidStrideBytes, levelFluidBytes);
    }
    device.queue.submit([enc.finish()]);

    levels.shift();
    retirementCount += 1;
    try {
      atlasRuntime.setChartOccupancy(finest.chartId, 0);
      atlasRuntime.advanceEpochAndRetireEmptyCharts({ keepRoot: true });
    } catch {}
    refreshHierarchyMetadata();
    return true;
  }

  function encodeRestrictAllInPass(pass, { includeFluid = true, includeNeutron = false, includeEm = false, fullDomain = false } = {}) {
    if (levels.length <= 1) return;
    const bg = getCoupleBg();
    const slotBase = fullDomain ? COUPLE_SLOT_RESTRICT_FULL : COUPLE_SLOT_RESTRICT_INT;
    for (let i = 0; i + 1 < levels.length; i += 1) {
      const off = (slotBase + i) * COUPLE_PARAM_STRIDE_BYTES;
      if (includeFluid && hasFluid) {
        pass.setPipeline(couplePipes.restrictFluid);
        pass.setBindGroup(0, bg, [off]);
        pass.dispatchWorkgroups(wgX, wgY, wgZ);
      }
      if (includeNeutron && hasNeutrons) {
        pass.setPipeline(couplePipes.restrictNeutron);
        pass.setBindGroup(0, bg, [off]);
        pass.dispatchWorkgroups(wgX, wgY, wgZ);
      }
      if (includeEm && hasEm) {
        pass.setPipeline(couplePipes.restrictEm);
        pass.setBindGroup(0, bg, [off]);
        pass.dispatchWorkgroups(wgX, wgY, wgZ);
      }
    }
  }

  function encodeProlongatePairInPass(pass, childOrderIdx, { includeFluid = true, includeNeutron = false } = {}) {
    if (levels.length <= 1 || childOrderIdx < 0 || childOrderIdx + 1 >= levels.length) return;
    const bg = getCoupleBg();
    const off = (COUPLE_SLOT_PROLONG_BND + childOrderIdx) * COUPLE_PARAM_STRIDE_BYTES;
    if (includeFluid && hasFluid) {
      pass.setPipeline(couplePipes.prolongateFluid);
      pass.setBindGroup(0, bg, [off]);
      pass.dispatchWorkgroups(wgX, wgY, wgZ);
    }
    if (includeNeutron && hasNeutrons) {
      pass.setPipeline(couplePipes.prolongateNeutron);
      pass.setBindGroup(0, bg, [off]);
      pass.dispatchWorkgroups(wgX, wgY, wgZ);
    }
  }

  function encodeProlongateAllInPass(pass, { includeFluid = true, includeNeutron = false } = {}) {
    if (levels.length <= 1) return;
    const bg = getCoupleBg();
    for (let i = levels.length - 2; i >= 0; i -= 1) {
      const off = (COUPLE_SLOT_PROLONG_BND + i) * COUPLE_PARAM_STRIDE_BYTES;
      if (includeFluid && hasFluid) {
        pass.setPipeline(couplePipes.prolongateFluid);
        pass.setBindGroup(0, bg, [off]);
        pass.dispatchWorkgroups(wgX, wgY, wgZ);
      }
      if (includeNeutron && hasNeutrons) {
        pass.setPipeline(couplePipes.prolongateNeutron);
        pass.setBindGroup(0, bg, [off]);
        pass.dispatchWorkgroups(wgX, wgY, wgZ);
      }
    }
  }

  function updateBaseDomain(nextMin, nextMax) {
    const baseLv = levels.find((l) => l.slotIdx === 0);
    if (!baseLv) return;
    baseLv.domainMinM = [nextMin[0], nextMin[1], nextMin[2]];
    baseLv.domainMaxM = [nextMax[0], nextMax[1], nextMax[2]];
    baseLv.dx = Math.max(1e-4, (nextMax[0] - nextMin[0]) / nx);
    baseLv.dy = Math.max(1e-4, (nextMax[1] - nextMin[1]) / ny);
    baseLv.dz = Math.max(1e-4, (nextMax[2] - nextMin[2]) / nz);
    baseSpacingM = Math.min(baseLv.dx, baseLv.dy, baseLv.dz);
    refreshHierarchyMetadata();
  }

  function resetToBaseLevel(minM = baseMin0, maxM = baseMax0) {
    if (disposed) return;
    const nextMin = [Number(minM[0]) || 0, Number(minM[1]) || 0, Number(minM[2]) || 0];
    const nextMax = [Number(maxM[0]) || 1, Number(maxM[1]) || 1, Number(maxM[2]) || 1];
    baseSpacingM = Math.max(1e-4, Math.min(
      (nextMax[0] - nextMin[0]) / nx,
      (nextMax[1] - nextMin[1]) / ny,
      (nextMax[2] - nextMin[2]) / nz
    ));
    atlasRuntime = createDynamicSchroederScaleAtlasRuntime({
      referenceSpacingM: baseSpacingM * safeChartScaleM,
      rootGlobalBaseLevel: safeRootGlobalLevel,
      rootLocalMinLevel: 0,
      rootLocalMaxLevel: 0,
      maxActiveCharts: 64,
      minIdleEpochsBeforeRetire: 12
    });
    atlasRuntime.setChartOccupancy(0, cellCount);
    levels = [makeLevelEntry(0, 0, safeRootGlobalLevel, nextMin, nextMax)];
    expansionCount = 0;
    refinementCount = 0;
    retirementCount = 0;
    peakLevelCountSeen = 1;
    peakOuterSpanM = nextMax[0] - nextMin[0];
    refreshHierarchyMetadata();
  }

  function getSummary() {
    const finest = levels[0];
    const coarsest = levels[levels.length - 1];
    const outerSpanChart = Math.max(
      coarsest.domainMaxM[0] - coarsest.domainMinM[0],
      coarsest.domainMaxM[2] - coarsest.domainMinM[2]
    );
    return {
      schema: ULG_SCHROEDER_FIELD_TREE_SCHEMA,
      activeLevelCount: levels.length,
      allocatedCapacity,
      maxResidentLevels: maxLevelsCap,
      rootGlobalLevel: safeRootGlobalLevel,
      chartScaleM: safeChartScaleM,
      chartOriginM: [...safeChartOriginM],
      minGlobalLevel: finest.globalLevel,
      maxGlobalLevel: coarsest.globalLevel,
      finestDxM: Math.min(finest.dx, finest.dy, finest.dz),
      coarsestDxM: Math.max(coarsest.dx, coarsest.dy, coarsest.dz),
      finestDxSiM: Math.min(finest.dx, finest.dy, finest.dz) * safeChartScaleM,
      coarsestDxSiM: Math.max(coarsest.dx, coarsest.dy, coarsest.dz) * safeChartScaleM,
      outerDomainMinM: [...coarsest.domainMinM],
      outerDomainMaxM: [...coarsest.domainMaxM],
      outerDomainMinSiM: [
        safeChartOriginM[0] + coarsest.domainMinM[0] * safeChartScaleM,
        safeChartOriginM[1] + coarsest.domainMinM[1] * safeChartScaleM,
        safeChartOriginM[2] + coarsest.domainMinM[2] * safeChartScaleM
      ],
      outerDomainMaxSiM: [
        safeChartOriginM[0] + coarsest.domainMaxM[0] * safeChartScaleM,
        safeChartOriginM[1] + coarsest.domainMaxM[1] * safeChartScaleM,
        safeChartOriginM[2] + coarsest.domainMaxM[2] * safeChartScaleM
      ],
      outerSpanM: outerSpanChart,
      outerSpanSiM: outerSpanChart * safeChartScaleM,
      expansionCount,
      refinementCount,
      retirementCount,
      peakLevelCountSeen,
      peakOuterSpanM,
      levels: levels.map((lv, orderIdx) => ({
        orderIdx,
        slotIdx: lv.slotIdx,
        globalLevel: lv.globalLevel,
        dx: lv.dx,
        dy: lv.dy,
        dz: lv.dz,
        domainMinM: [...lv.domainMinM],
        domainMaxM: [...lv.domainMaxM]
      }))
    };
  }

  // Publish initial L0 headers, treeMetaBuf, and canonical scaleChartBuf
  refreshHierarchyMetadata();

  return {
    schema: ULG_SCHROEDER_FIELD_TREE_SCHEMA,
    spatialAuthority: LAW_SPATIAL_AUTHORITIES.CANONICAL_SS_EPOCH,
    nx,
    ny,
    nz,
    cellCount,
    levelStrideCells,
    levelFluidBytes,
    levelFluidStrideBytes,
    levelNeutronBytes,
    levelNeutronStrideBytes,
    levelEmBytes,
    levelEmStrideBytes,
    levelSolidVoxelBytes,
    levelSolidVoxelStrideBytes,
    maxResidentLevels: maxLevelsCap,
    get epoch() { return epoch; },
    get allocatedCapacity() { return allocatedCapacity; },
    get levels() { return levels; },
    get activeLevelCount() { return levels.length; },
    get baseLevel() { return levels.find((l) => l.slotIdx === 0) || levels[0]; },
    get finestLevel() { return levels[0]; },
    get coarsestLevel() { return levels[levels.length - 1]; },
    get expansionCount() { return expansionCount; },
    get refinementCount() { return refinementCount; },
    get retirementCount() { return retirementCount; },
    get atlasRuntime() { return atlasRuntime; },
    get lodController() { return lodController; },
    get scaleChartBuf() { return scaleChartBuf; },
    get gridHeaderBuf() { return gridHeaderBuf; },
    get treeMetaBuf() { return treeMetaBuf; },
    get fluidAtlasA() { return fluidAtlasA; },
    get fluidAtlasB() { return fluidAtlasB; },
    get neutronAtlasA() { return neutronAtlasA; },
    get neutronAtlasB() { return neutronAtlasB; },
    get emAtlasA() { return emAtlasA; },
    get solidVoxelAtlas() { return solidVoxelAtlas; },
    getLevelHeaderBinding(slotIdx) {
      return { buffer: gridHeaderBuf, offset: slotIdx * SCHROEDER_GRID_HEADER_STRIDE_BYTES, size: 64 };
    },
    getLevelFluidBinding(slotIdx, ping = 0) {
      return {
        buffer: ping === 0 ? fluidAtlasA : fluidAtlasB,
        offset: slotIdx * levelFluidStrideBytes,
        size: levelFluidBytes
      };
    },
    getLevelNeutronBinding(slotIdx, which = 'A') {
      return {
        buffer: which === 'A' ? neutronAtlasA : neutronAtlasB,
        offset: slotIdx * levelNeutronStrideBytes,
        size: levelNeutronBytes
      };
    },
    getLevelEmBinding(slotIdx) {
      return {
        buffer: emAtlasA,
        offset: slotIdx * levelEmStrideBytes,
        size: levelEmBytes
      };
    },
    getLevelSolidVoxelBinding(slotIdx) {
      return {
        buffer: solidVoxelAtlas,
        offset: slotIdx * levelSolidVoxelStrideBytes,
        size: levelSolidVoxelBytes
      };
    },
    writeAllLevelHeaders,
    writeCouplingStepParams,
    spawnCoarserLevel,
    spawnFinerLevel,
    retireCoarsestLevel,
    retireFinestRefinedLevel,
    encodeRestrictAllInPass,
    encodeProlongatePairInPass,
    encodeProlongateAllInPass,
    updateBaseDomain,
    resetToBaseLevel,
    getSummary,
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const b of [
        fluidAtlasA, fluidAtlasB, neutronAtlasA, neutronAtlasB, emAtlasA, solidVoxelAtlas,
        gridHeaderBuf, treeMetaBuf, scaleChartBuf, coupleParamsBuf, ...retiredBuffers
      ]) {
        try { b.destroy(); } catch {}
      }
      retiredBuffers.length = 0;
    }
  };
}
