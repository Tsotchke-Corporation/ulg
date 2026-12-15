/**
 * @file studioSse1Adapter.js
 * @brief ULG 2.0 Path A Converged Opt-In Studio Mechanics Worker -> Canonical
 *        ADR-0003 Eshkol `SSE1`/`SST1` MLS-MPM + Gate 1-2 Material/Polytope
 *        Atlas + General Gate 2 Reaction Engine Adapter.
 *
 * Bridges Studio's split GPU-resident particle buffer family:
 *   - sphParticleUpload.stateBuffer        (8 x f32 = 32 B / particle)
 *   - sphParticleUpload.thermoBuffer       (12 x f32 = 48 B / particle)
 *   - sphParticleUpload.identityBuffer     (1 x u32 = 4 B / particle)
 *   - mlsMpmParticleUpload.mechanicsBuffer (32 x f32 = 128 B / particle)
 *
 * directly into `createCanonicalEshkolMpmOperator` (`ironIceQuenchEshkolGpu.js`
 * `SSE1`/`SST1`) + `createSse1Gate2ReactionOperator` (`sse1Gate2ReactionGpu.js`)
 * inside a SINGLE `GPUComputePassEncoder` & SINGLE `queue.submit()` with:
 *   - ZERO hardcoded material/reaction tables (100% Gate 1-2 derived via
 *     `sse1Gate12Bridge.js`, `elements.json`, `compounds.json`, and
 *     `foundation-polytope-atlas.json`),
 *   - Exact Studio `stableOpticalMaterialId` lookup (zero modulo collisions),
 *   - Live `nextThermoBuffer` GPU writeback (materialId, GPU_PHASE_IDS 1/2/3,
 *     temperatureK, restDensity, phaseFractions) so Studio's GGX PBR refractive
 *     isosurface + volumetric gas renderer displays every melt/boil/reaction,
 *   - Persistent per-device GPU arena cache (zero operator/workspace buffer
 *     allocations on steady-state bursts),
 *   - Strictly `<= 6` storage buffers per adapter stage (Metal & Vulkan safe),
 *   - ZERO CPU particle readback in steady-state (`mapAsyncCount === 0`,
 *     `readbackBytes === 0`, `hostQueueFenceCount === 0`).
 *
 * Strictly DEFAULT-OFF: only invoked when `eshkolSse1Engine === true` or
 * `backend === 'eshkol-sse1'`.
 */

import {
  ULG_MLS_MPM_GPU_RESIDENT_STEPS_EXECUTION_SCHEMA
} from '../../ulg-gpu-abi/src/index.js';
import {
  tagWebGpuBufferDevice
} from '../../src/runtime/sph/sphGpuDeviceIdentity.js';
import {
  createCanonicalEshkolMpmOperator,
  compileEskLawModule
} from './canonicalMpmEngine.js';
import {
  buildSse1Gate12Bundle,
  buildGate12IronIceMaterialBankFloat32
} from './sse1Gate12Bridge.js';
import {
  createSse1Gate2ReactionOperator
} from './sse1Gate2ReactionGpu.js';
import {
  resolveSphWallReservoirAuthority
} from '../../src/runtime/thermalEnvironmentAuthority.js';

export const STUDIO_ESHKOL_SSE1_ADAPTER_SCHEMA = 'ulg2.studio-eshkol-sse1-adapter.v2';
export const STUDIO_SUBMITTED_CLEANUP_SCHEMA = 'peercompute.ulg.mls-mpm-fused-submitted-cleanup-registration.v0';
const MAX_SSE1_SUBSTEPS_PER_ENCODE = 64;
const MAX_CACHED_ARENAS_PER_DEVICE = 8;

const GPU_USAGE = {
  COPY_SRC: 0x0004,
  COPY_DST: 0x0008,
  UNIFORM: 0x0040,
  STORAGE: 0x0080
};

const SHARED_ADAPTER_STRUCTS_WGSL = /* wgsl */ `
struct AdapterParams {
  counts: vec4<u32>, // [particle_count, material_count, sync_mode, 0]
  cfg: vec4<f32>,    // [default_cp_j_kgk, default_radius_m, 0, 0]
};

struct UnifiedMatRow {
  mech: vec4<f32>,   // [rho0, k_bulk, mu_shear, yield_pa]
  thermo: vec4<f32>, // [t_melt_k, t_boil_k, cp_active, k_thermal]
  phase: vec4<f32>,  // [l_fus_j_kg, l_vap_j_kg, visc_pa_s, solid_flag]
  em: vec4<f32>,     // [rho_solid, rho_liq, rho_gas, cp_solid]
  nuc: vec4<f32>,    // [molar_mass, r_spec_gas, cp_liq, cp_gas]
  nuc2: vec4<f32>,   // [optical_material_id, default_phase_id, polytope_avail, 0]
  pbr0: vec4<f32>,   // [albedo.xyz, metallic]
  pbr1: vec4<f32>,   // [f0.xyz, roughness]
};

struct UnifiedMpmMeta {
  mat_id: u32,
  body_id: u32,
  flags: u32,
  source_elem_idx: u32,
};
`;

// Stage 1: Pack Studio split buffers directly into canonical 9-plane p_soa + unified_meta.
// 6 storage buffers (<= 7 Metal/Vulkan safe), zero AoS bounce, exact opticalMaterialId match.
const STUDIO_PACK_TO_SOA_WGSL = /* wgsl */ `
${SHARED_ADAPTER_STRUCTS_WGSL}

@group(0) @binding(0) var<uniform> ap: AdapterParams;
@group(0) @binding(1) var<storage, read> src_state: array<f32>;
@group(0) @binding(2) var<storage, read> src_thermo: array<f32>;
@group(0) @binding(3) var<storage, read> src_mech: array<f32>;
@group(0) @binding(4) var<storage, read> mat_bank: array<UnifiedMatRow>;
@group(0) @binding(5) var<storage, read_write> p_soa: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read_write> unified_meta: array<UnifiedMpmMeta>;

fn resolve_mat_index(raw_mat: f32, mat_count: u32) -> u32 {
  let n = max(1u, mat_count);
  for (var k: u32 = 0u; k < n; k = k + 1u) {
    let opt_id = mat_bank[k].nuc2.x;
    if (opt_id > 0.5 && abs(raw_mat - opt_id) < 0.5) {
      return k;
    }
  }
  let u = u32(max(0.0, floor(raw_mat + 0.5)));
  if (u < n) {
    return u;
  }
  return u % n;
}

@compute @workgroup_size(64)
fn studio_pack_to_soa(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  let cap = ap.counts.x;
  if (i >= cap) { return; }
  let sb = i * 8u;
  let tb = i * 12u;
  let mb = i * 32u;

  let px = src_state[sb + 0u];
  let py = src_state[sb + 1u];
  let pz = src_state[sb + 2u];
  let mass = src_state[sb + 3u];
  let vx = src_state[sb + 4u];
  let vy = src_state[sb + 5u];
  let vz = src_state[sb + 6u];

  let n_mats = max(1u, arrayLength(&mat_bank));
  if (ap.counts.z != 0u) {
    if (!(mass > 0.0)) {
      p_soa[0u * cap + i] = vec4<f32>(px, py, pz, 0.0);
      return;
    }
    let old_pos_m = p_soa[0u * cap + i];
    if (old_pos_m.w > 0.0) {
      // Coupled solid-lane repack for an already-active particle: pick up
      // exact two-way solid-fluid contact kinematics + exact first-law thermal
      // coupling enthalpy delta dh = u_now - h_prev while preserving F/C/J/dmg/eq_pl.
      let old_vel_v0 = p_soa[1u * cap + i];
      let old_sth = p_soa[2u * cap + i];
      let old_c0 = p_soa[6u * cap + i];
      let old_m = unified_meta[i];
      let row_s = mat_bank[min(old_m.mat_id, n_mats - 1u)];
      let cp_s = select(ap.cfg.x, row_s.thermo.z, row_s.thermo.z > 1.0);
      let l_fus_s = max(0.0, row_s.phase.x);
      let l_vap_s = max(0.0, row_s.phase.y);
      let tm_s = max(4.0, row_s.thermo.x);
      let tb_s = max(tm_s + 4.0, row_s.thermo.y);
      var mf_s = clamp(old_sth.x, 0.0, 1.0);
      var vf_s = clamp(old_c0.w, 0.0, 1.0);
      var tp_s = max(1.9, old_sth.w);
      let h_prev = max(0.0, tp_s * cp_s + mf_s * l_fus_s + vf_s * l_vap_s);
      let h_now = max(0.0, src_state[sb + 7u]);
      let dh = h_now - h_prev;
      if (abs(dh) > 1.0e-3) {
        let h_cur = max(cp_s * 1.9, h_prev + dh);
        let h_sol = cp_s * tm_s;
        let h_liq_lo = h_sol + l_fus_s;
        let h_boil_lo = h_liq_lo + cp_s * (tb_s - tm_s);
        let h_boil_hi = h_boil_lo + l_vap_s;
        if (h_cur <= h_sol) {
          tp_s = h_cur / cp_s; mf_s = 0.0; vf_s = 0.0;
        } else if (h_cur <= h_liq_lo && l_fus_s > 1.0) {
          tp_s = tm_s; mf_s = clamp((h_cur - h_sol) / l_fus_s, 0.0, 1.0); vf_s = 0.0;
        } else if (h_cur <= h_boil_lo) {
          tp_s = tm_s + (h_cur - h_liq_lo) / cp_s; mf_s = 1.0; vf_s = 0.0;
        } else if (h_cur <= h_boil_hi && l_vap_s > 1.0) {
          tp_s = tb_s; mf_s = 1.0; vf_s = clamp((h_cur - h_boil_lo) / l_vap_s, 0.0, 1.0);
        } else {
          tp_s = tb_s + (h_cur - h_boil_hi) / cp_s; mf_s = 1.0; vf_s = 1.0;
        }
        tp_s = clamp(tp_s, 1.9, 10000.0);
      }
      p_soa[0u * cap + i] = vec4<f32>(px, py, pz, mass);
      p_soa[1u * cap + i] = vec4<f32>(vx, vy, vz, old_vel_v0.w);
      p_soa[2u * cap + i] = vec4<f32>(mf_s, old_sth.y, old_sth.z, tp_s);
      p_soa[6u * cap + i] = vec4<f32>(old_c0.xyz, vf_s);
      return;
    }
    // Newly activated particle (e.g., melted rigid-body member released by
    // schroederSolidReleaseGpu): fall through to full cold initialization.
  }

  let raw_mat = src_thermo[tb + 0u];
  let mat_u = resolve_mat_index(raw_mat, ap.counts.y);
  let row = mat_bank[min(mat_u, n_mats - 1u)];

  let temp_k = max(1.9, src_thermo[tb + 2u]);
  let phase_id = src_thermo[tb + 1u];
  let liq_in = clamp(src_thermo[tb + 5u], 0.0, 1.0);
  let gas_in = clamp(src_thermo[tb + 6u], 0.0, 1.0);
  let is_gas_init = (gas_in > 0.05) || (phase_id >= 2.5) || (row.nuc2.y >= 2.5 && temp_k >= row.thermo.y);
  let is_liq_init = !is_gas_init && ((liq_in > 0.05) || (phase_id >= 1.5 && phase_id < 2.5));
  let melt_f = select(select(liq_in, max(liq_in, 1.0), is_liq_init), 1.0, is_gas_init);
  let vap_f = select(gas_in, max(gas_in, 1.0), is_gas_init);
  let eq_pl = 0.0;
  let dmg = 0.0;
  let vis_r = select(ap.cfg.y, src_thermo[tb + 11u], src_thermo[tb + 11u] > 1e-6);
  let rep_w = max(1.0, src_thermo[tb + 9u]);

  let j_val = select(1.0, src_mech[mb + 18u], src_mech[mb + 18u] > 1e-4);
  let v0 = select(1e-6, src_mech[mb + 19u], src_mech[mb + 19u] > 1e-12);
  let pinned_flag = select(0u, 1u, src_thermo[tb + 10u] < -0.5);

  p_soa[0u * cap + i] = vec4<f32>(px, py, pz, mass);
  p_soa[1u * cap + i] = vec4<f32>(vx, vy, vz, v0);
  p_soa[2u * cap + i] = vec4<f32>(melt_f, dmg, eq_pl, temp_k);
  p_soa[3u * cap + i] = vec4<f32>(src_mech[mb + 0u], src_mech[mb + 1u], src_mech[mb + 2u], j_val);
  p_soa[4u * cap + i] = vec4<f32>(src_mech[mb + 3u], src_mech[mb + 4u], src_mech[mb + 5u], vis_r);
  p_soa[5u * cap + i] = vec4<f32>(src_mech[mb + 6u], src_mech[mb + 7u], src_mech[mb + 8u], rep_w);
  p_soa[6u * cap + i] = vec4<f32>(src_mech[mb + 9u], src_mech[mb + 10u], src_mech[mb + 11u], vap_f);
  p_soa[7u * cap + i] = vec4<f32>(src_mech[mb + 12u], src_mech[mb + 13u], src_mech[mb + 14u], 0.0);
  p_soa[8u * cap + i] = vec4<f32>(src_mech[mb + 15u], src_mech[mb + 16u], src_mech[mb + 17u], 0.0);

  var m: UnifiedMpmMeta;
  m.mat_id = mat_u;
  m.body_id = 0u;
  m.flags = pinned_flag;
  m.source_elem_idx = 0xffffffffu;
  unified_meta[i] = m;
}
`;

// Stage 2: Unpack canonical 9-plane p_soa -> Studio stateBuffer & mechanicsBuffer.
// 6 storage buffers (<= 7 Metal/Vulkan safe).
const STUDIO_UNPACK_STATE_MECH_WGSL = /* wgsl */ `
${SHARED_ADAPTER_STRUCTS_WGSL}

@group(0) @binding(0) var<uniform> ap: AdapterParams;
@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> unified_meta: array<UnifiedMpmMeta>;
@group(0) @binding(3) var<storage, read> src_mech: array<f32>;
@group(0) @binding(4) var<storage, read> mat_bank: array<UnifiedMatRow>;
@group(0) @binding(5) var<storage, read_write> dst_state: array<f32>;
@group(0) @binding(6) var<storage, read_write> dst_mech: array<f32>;

@compute @workgroup_size(64)
fn studio_unpack_state_mech(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  let cap = ap.counts.x;
  if (i >= cap) { return; }
  let sb = i * 8u;
  let mb = i * 32u;

  let pos_m = p_soa[0u * cap + i];
  let vel_v0 = p_soa[1u * cap + i];
  let sth = p_soa[2u * cap + i];
  let f0_j = p_soa[3u * cap + i];
  let f1_r = p_soa[4u * cap + i];
  let f2_p = p_soa[5u * cap + i];
  let c0_v = p_soa[6u * cap + i];
  let c1_0 = p_soa[7u * cap + i];
  let c2_0 = p_soa[8u * cap + i];

  let m = unified_meta[i];
  let mat_idx = min(m.mat_id, max(1u, arrayLength(&mat_bank)) - 1u);
  let row = mat_bank[mat_idx];
  let cp_mat = select(ap.cfg.x, row.thermo.z, row.thermo.z > 1.0);
  let l_fus = max(0.0, row.phase.x);
  let l_vap = max(0.0, row.phase.y);
  let melt_f = clamp(sth.x, 0.0, 1.0);
  let temp_k = max(1.9, sth.w);
  let vap_f = clamp(c0_v.w, 0.0, 1.0);

  dst_state[sb + 0u] = pos_m.x;
  dst_state[sb + 1u] = pos_m.y;
  dst_state[sb + 2u] = pos_m.z;
  dst_state[sb + 3u] = pos_m.w;
  dst_state[sb + 4u] = vel_v0.x;
  dst_state[sb + 5u] = vel_v0.y;
  dst_state[sb + 6u] = vel_v0.z;
  dst_state[sb + 7u] = max(0.0, temp_k * cp_mat + melt_f * l_fus + vap_f * l_vap);

  // Preserve ALL Studio mechanics tail slots [20..31] verbatim (including
  // resolvedAbsolutePressurePa [28], dynamicViscosityPaS [29],
  // surfaceTensionNPerM [30], and phaseVolumeReferenceMassKg [31]).
  for (var k: u32 = 20u; k < 32u; k = k + 1u) {
    dst_mech[mb + k] = src_mech[mb + k];
  }
  dst_mech[mb + 0u] = f0_j.x;
  dst_mech[mb + 1u] = f0_j.y;
  dst_mech[mb + 2u] = f0_j.z;
  dst_mech[mb + 3u] = f1_r.x;
  dst_mech[mb + 4u] = f1_r.y;
  dst_mech[mb + 5u] = f1_r.z;
  dst_mech[mb + 6u] = f2_p.x;
  dst_mech[mb + 7u] = f2_p.y;
  dst_mech[mb + 8u] = f2_p.z;
  dst_mech[mb + 9u] = c0_v.x;
  dst_mech[mb + 10u] = c0_v.y;
  dst_mech[mb + 11u] = c0_v.z;
  dst_mech[mb + 12u] = c1_0.x;
  dst_mech[mb + 13u] = c1_0.y;
  dst_mech[mb + 14u] = c1_0.z;
  dst_mech[mb + 15u] = c2_0.x;
  dst_mech[mb + 16u] = c2_0.y;
  dst_mech[mb + 17u] = c2_0.z;
  dst_mech[mb + 18u] = f0_j.w;
  dst_mech[mb + 19u] = vel_v0.w;
}
`;

// Stage 3: Live writeback of evolved materialId, GPU_PHASE_IDS (1=solid,2=liquid,3=gas),
// temperatureK, blended restDensity, and phase fractions into Studio's nextThermoBuffer
// so Studio's GGX PBR refractive isosurface + steam renderer reflects every phase change & reaction.
// 5 storage buffers (<= 7 Metal/Vulkan safe).
const STUDIO_UNPACK_THERMO_WGSL = /* wgsl */ `
${SHARED_ADAPTER_STRUCTS_WGSL}

@group(0) @binding(0) var<uniform> ap: AdapterParams;
@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> unified_meta: array<UnifiedMpmMeta>;
@group(0) @binding(3) var<storage, read> src_thermo: array<f32>;
@group(0) @binding(4) var<storage, read> mat_bank: array<UnifiedMatRow>;
@group(0) @binding(5) var<storage, read_write> dst_thermo: array<f32>;

@compute @workgroup_size(64)
fn studio_unpack_thermo(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  let cap = ap.counts.x;
  if (i >= cap) { return; }
  let tb = i * 12u;

  let pos_m = p_soa[0u * cap + i];
  if (!(pos_m.w > 0.0)) {
    for (var k: u32 = 0u; k < 12u; k = k + 1u) {
      dst_thermo[tb + k] = src_thermo[tb + k];
    }
    return;
  }
  let sth = p_soa[2u * cap + i];
  let f1_r = p_soa[4u * cap + i];
  let f2_p = p_soa[5u * cap + i];
  let c0_v = p_soa[6u * cap + i];
  let m = unified_meta[i];
  let mat_idx = min(m.mat_id, max(1u, arrayLength(&mat_bank)) - 1u);
  let row = mat_bank[mat_idx];

  let temp_k = max(1.9, sth.w);
  let t_melt = max(4.0, row.thermo.x);
  let t_boil = max(t_melt + 4.0, row.thermo.y);
  var melt_f = clamp(sth.x, 0.0, 1.0);
  var vap_f = clamp(c0_v.w, 0.0, 1.0);
  if (row.nuc2.y >= 2.5 && temp_k >= t_boil) {
    melt_f = 1.0;
    vap_f = 1.0;
  }

  let f_gas = clamp(vap_f, 0.0, 1.0);
  let f_liq = clamp(melt_f * (1.0 - f_gas), 0.0, 1.0);
  let f_sol = clamp(1.0 - f_liq - f_gas, 0.0, 1.0);

  // GPU_PHASE_IDS: 1 = solid, 2 = liquid, 3 = gas
  var phase_id = 1.0;
  if (f_gas >= 0.5) {
    phase_id = 3.0;
  } else if (f_liq >= 0.5) {
    phase_id = 2.0;
  }

  let rho_sol = select(row.mech.x, row.em.x, row.em.x > 0.0);
  let rho_liq = select(row.mech.x, row.em.y, row.em.y > 0.0);
  let rho_gas = select(max(0.1, row.mech.x * 1e-3), row.em.z, row.em.z > 0.0);
  let rho_eff = max(0.05, f_sol * rho_sol + f_liq * rho_liq + f_gas * rho_gas);

  let opt_id = select(src_thermo[tb + 0u], row.nuc2.x, row.nuc2.x > 0.5);

  dst_thermo[tb + 0u] = opt_id;
  dst_thermo[tb + 1u] = phase_id;
  dst_thermo[tb + 2u] = temp_k;
  dst_thermo[tb + 3u] = rho_eff;
  dst_thermo[tb + 4u] = f_sol;
  dst_thermo[tb + 5u] = f_liq;
  dst_thermo[tb + 6u] = f_gas;
  dst_thermo[tb + 7u] = 0.0;
  dst_thermo[tb + 8u] = src_thermo[tb + 8u];
  dst_thermo[tb + 9u] = select(src_thermo[tb + 9u], f2_p.w, f2_p.w > 0.0);
  dst_thermo[tb + 10u] = src_thermo[tb + 10u];
  dst_thermo[tb + 11u] = select(f1_r.w, src_thermo[tb + 11u], src_thermo[tb + 11u] > 1e-6);
}
`;

const DEVICE_PIPELINES_CACHE_SYM = Symbol.for('ulg2.studioSse1DevicePipelinesCache.v2');
const DEVICE_ARENA_CACHE_SYM = Symbol.for('ulg2.studioSse1DeviceArenaCache.v2');
const DEFAULT_WGSL_CACHE_SYM = Symbol.for('ulg2.studioSse1DefaultWgslCache.v2');
const devicePipelinesCache = (globalThis[DEVICE_PIPELINES_CACHE_SYM] ??= new WeakMap());
const deviceArenaCache = (globalThis[DEVICE_ARENA_CACHE_SYM] ??= new WeakMap());
const defaultWgslCache = (globalThis[DEFAULT_WGSL_CACHE_SYM] ??= new Map());

function hashStringFast32(str) {
  let h = 2166136261 >>> 0;
  const s = String(str || '');
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

export async function loadDefaultSse1WgslSource(precision = 'f32') {
  const key = precision === 'sf64' ? 'sf64' : 'f32';
  if (defaultWgslCache.has(key)) return defaultWgslCache.get(key);
  const promise = (async () => {
    const url = key === 'sf64'
      ? new URL('../generated/mpm_sse1_sf64.wgsl', import.meta.url)
      : new URL('../generated/mpm_sse1_f32.wgsl', import.meta.url);
    if (url.protocol === 'file:' && typeof process !== 'undefined' && process.versions?.node) {
      const fs = await import('node:fs/promises');
      return fs.readFile(url, 'utf8');
    }
    const resp = await fetch(url);
    if (!resp.ok) {
      throw new Error(`[ulg2-studio-sse1] Failed to fetch default SSE1 WGSL (${url}): HTTP ${resp.status}`);
    }
    return resp.text();
  })();
  defaultWgslCache.set(key, promise);
  try {
    return await promise;
  } catch (err) {
    defaultWgslCache.delete(key);
    throw err;
  }
}

function getAdapterPipelines(device) {
  let cached = devicePipelinesCache.get(device);
  if (cached) return cached;

  const packMod = device.createShaderModule({
    label: 'ulg2-studio-sse1-pack-soa-wgsl',
    code: STUDIO_PACK_TO_SOA_WGSL
  });
  const packBgl = device.createBindGroupLayout({
    label: 'ulg2-studio-sse1-pack-soa-bgl',
    entries: [
      { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 4, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 5, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
      { binding: 6, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } }
    ]
  });
  const packPipeline = device.createComputePipeline({
    label: 'ulg2-studio-pack-to-soa',
    layout: device.createPipelineLayout({ bindGroupLayouts: [packBgl] }),
    compute: { module: packMod, entryPoint: 'studio_pack_to_soa' }
  });

  const unpackSmMod = device.createShaderModule({
    label: 'ulg2-studio-sse1-unpack-sm-wgsl',
    code: STUDIO_UNPACK_STATE_MECH_WGSL
  });
  const unpackSmBgl = device.createBindGroupLayout({
    label: 'ulg2-studio-sse1-unpack-sm-bgl',
    entries: [
      { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 4, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 5, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
      { binding: 6, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } }
    ]
  });
  const unpackSmPipeline = device.createComputePipeline({
    label: 'ulg2-studio-unpack-state-mech',
    layout: device.createPipelineLayout({ bindGroupLayouts: [unpackSmBgl] }),
    compute: { module: unpackSmMod, entryPoint: 'studio_unpack_state_mech' }
  });

  const unpackThMod = device.createShaderModule({
    label: 'ulg2-studio-sse1-unpack-thermo-wgsl',
    code: STUDIO_UNPACK_THERMO_WGSL
  });
  const unpackThBgl = device.createBindGroupLayout({
    label: 'ulg2-studio-sse1-unpack-thermo-bgl',
    entries: [
      { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 4, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 5, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } }
    ]
  });
  const unpackThPipeline = device.createComputePipeline({
    label: 'ulg2-studio-unpack-thermo',
    layout: device.createPipelineLayout({ bindGroupLayouts: [unpackThBgl] }),
    compute: { module: unpackThMod, entryPoint: 'studio_unpack_thermo' }
  });

  cached = {
    packBgl,
    packPipeline,
    unpackSmBgl,
    unpackSmPipeline,
    unpackThBgl,
    unpackThPipeline
  };
  devicePipelinesCache.set(device, cached);
  return cached;
}

function getDeviceArenaStore(device) {
  let store = deviceArenaCache.get(device);
  if (store) return store;
  store = {
    entries: new Map(),
    allocCount: 0,
    hitCount: 0,
    missCount: 0
  };
  deviceArenaCache.set(device, store);
  if (device.lost && typeof device.lost.then === 'function') {
    device.lost.then(() => {
      disposeStudioSse1ResidentCaches(device);
    }, () => {
      disposeStudioSse1ResidentCaches(device);
    });
  }
  return store;
}

function disposeArenaEntry(entry) {
  if (!entry || entry.disposed) return;
  entry.disposed = true;
  try { entry.gate2Op?.dispose?.(); } catch { /* noop */ }
  try { entry.op?.dispose?.(); } catch { /* noop */ }
  try { entry.unifiedMetaBuf?.destroy?.(); } catch { /* noop */ }
  try { entry.adapterParamsBuf?.destroy?.(); } catch { /* noop */ }
  try { entry.adapterParamsSyncBuf?.destroy?.(); } catch { /* noop */ }
  if (entry.ownMatBuf) {
    try { entry.materialBuf?.destroy?.(); } catch { /* noop */ }
  }
}

export function disposeStudioSse1ResidentCaches(device) {
  const store = deviceArenaCache.get(device);
  if (!store) return;
  for (const entry of store.entries.values()) {
    disposeArenaEntry(entry);
  }
  store.entries.clear();
}

export function getStudioSse1CacheStats(device) {
  const store = deviceArenaCache.get(device);
  if (!store) {
    return { entries: 0, allocCount: 0, hitCount: 0, missCount: 0 };
  }
  return {
    entries: store.entries.size,
    allocCount: store.allocCount,
    hitCount: store.hitCount,
    missCount: store.missCount
  };
}

/**
 * Build a 2-material Iron + H2O Ice `UnifiedMatRow` bank (2 x 128 B) strictly
 * derived from ULG Gate 1-2 (`elements.json` + `compounds.json`, zero hardcoded
 * material constants). Preserves the exported helper name for existing callers.
 */
export function buildDefaultIronIceMaterialBankFloat32() {
  return buildGate12IronIceMaterialBankFloat32({ refTempK: 250.0 });
}

function buildGridSpecFromArgs(args) {
  const opts = args.eshkolSse1Options || {};
  if (opts.mpmGrid) return opts.mpmGrid;
  const box = Array.isArray(args.boxDimsM) && args.boxDimsM.length === 3
    ? args.boxDimsM.map((v) => Math.max(0.05, Number(v) || 1.0))
    : [1.0, 1.0, 1.0];
  const rawDx = Number(opts.dx ?? args.gridSpacingM);
  const baseDx = Number(args.baseGridSpacingM);
  const smoothingDx = Number(args.sphParticleState?.smoothingLengthM);
  // In single-level quadratic B-spline MLS-MPM, cell spacing dx must not drop
  // below the physical particle support pitch (otherwise multi-level air3 fine
  // dx isolates continuum particles across empty cells and breaks contact faces).
  const candidateDx = Math.max(
    Number.isFinite(rawDx) && rawDx > 0 ? rawDx : 0,
    Number.isFinite(baseDx) && baseDx > 0 ? baseDx : 0,
    Number.isFinite(smoothingDx) && smoothingDx > 0 ? smoothingDx * 0.85 : 0
  );
  const maxBox = Math.max(box[0], box[1], box[2]);
  const dx = candidateDx > 0
    ? Math.max(candidateDx, maxBox / 58)
    : maxBox / 24;
  // Studio internal simulation coordinates are [0, boxX] x [0, boxY] x [0, boxZ]
  // (see containerBoundsForFrame(..., 'internal')). Pad by 4 cells so physical walls
  // [0, box] align with mpm_sse1_f32's [origin + 1.15*dx, origin + (n - 2.15)*dx].
  const nx = Math.max(8, Math.min(64, Math.ceil(box[0] / dx) + 4));
  const ny = Math.max(8, Math.min(64, Math.ceil(box[1] / dx) + 4));
  const nz = Math.max(8, Math.min(64, Math.ceil(box[2] / dx) + 4));
  const originX = Number.isFinite(Number(opts.domainOriginM?.[0])) ? Number(opts.domainOriginM[0]) : 0.0;
  const floorY = Number.isFinite(Number(opts.floorYM)) ? Number(opts.floorYM) : 0.0;
  const originZ = Number.isFinite(Number(opts.domainOriginM?.[2])) ? Number(opts.domainOriginM[2]) : 0.0;
  const domainMinM = Array.isArray(opts.domainMinM)
    ? opts.domainMinM
    : [
      originX - 1.15 * dx,
      floorY - 1.15 * dx,
      originZ - 1.15 * dx
    ];
  return { nx, ny, nz, dx, dy: dx, dz: dx, domainMinM };
}

function advanceLineage(sourceUpload, sourceState, stepCount) {
  const pickWord = (field, fallback = 0) => (
    Number.isSafeInteger(sourceUpload?.[field])
      ? sourceUpload[field]
      : (Number.isSafeInteger(sourceState?.[field]) ? sourceState[field] : fallback)
  );
  const prevTick = pickWord('physicsTick', Number(sourceState?.step) || 0);
  const prevGen = pickWord('storageGeneration', 0);
  const prevPosEpoch = Number.isSafeInteger(sourceUpload?.positionEpoch)
    ? sourceUpload.positionEpoch
    : (Number.isSafeInteger(sourceState?.positionEpoch)
      ? sourceState.positionEpoch
      : pickWord('committedPositionEpoch', 0));
  const prevCommittedEpoch = Number.isSafeInteger(sourceUpload?.committedPositionEpoch)
    ? sourceUpload.committedPositionEpoch
    : (Number.isSafeInteger(sourceState?.committedPositionEpoch)
      ? sourceState.committedPositionEpoch
      : prevPosEpoch);
  return {
    physicsTick: prevTick + stepCount,
    physicsSubstep: 0,
    storageGeneration: prevGen + 1,
    bufferFamilyGeneration: prevGen + 1,
    positionEpoch: prevPosEpoch + 1,
    committedPositionEpoch: prevCommittedEpoch + 1,
    topologyEpoch: pickWord('topologyEpoch', 0),
    chartEpoch: pickWord('chartEpoch', 0),
    levelEpoch: pickWord('levelEpoch', 0),
    supportEpoch: pickWord('supportEpoch', 0),
    ...(sourceUpload?.familyId !== undefined ? { familyId: sourceUpload.familyId } : {}),
    ...(sourceUpload?.laneId !== undefined ? { laneId: sourceUpload.laneId } : {})
  };
}

function resolveWallBoundaryForArgs(args, sseOpts, mpmGrid) {
  const thermalOpts = args.thermalStepOptions || {};
  const rawAuth = thermalOpts.wallReservoirAuthority ?? args.wallReservoirAuthority ?? sseOpts.wallReservoirAuthority ?? null;
  const rawTemps = thermalOpts.wallTemperaturesK ?? args.wallTemperaturesK ?? sseOpts.wallTemperaturesK ?? undefined;
  const rawModel = thermalOpts.wallModel ?? args.wallModel ?? sseOpts.wallModel ?? undefined;
  const hasExplicitBox = Array.isArray(args.boxDimsM) && args.boxDimsM.length === 3;
  const hasThermalWallSpec = rawAuth != null || rawTemps !== undefined || rawModel !== undefined;
  if (!hasThermalWallSpec && !hasExplicitBox) {
    return null;
  }
  let wallAuth = null;
  if (hasThermalWallSpec) {
    try {
      wallAuth = resolveSphWallReservoirAuthority({
        wallReservoirAuthority: rawAuth,
        wallTemperaturesK: rawTemps,
        wallModel: rawModel
      });
    } catch {
      wallAuth = null;
    }
  }
  const box = hasExplicitBox
    ? args.boxDimsM.map((v) => Math.max(0.05, Number(v) || 1.0))
    : [mpmGrid.nx * mpmGrid.dx, mpmGrid.ny * mpmGrid.dx, mpmGrid.nz * mpmGrid.dx];
  const originX = Number.isFinite(Number(sseOpts.domainOriginM?.[0])) ? Number(sseOpts.domainOriginM[0]) : 0.0;
  const floorY = Number.isFinite(Number(sseOpts.floorYM))
    ? Number(sseOpts.floorYM)
    : (Array.isArray(sseOpts.mpmGrid?.domainMinM) ? sseOpts.mpmGrid.domainMinM[1] + 1.15 * mpmGrid.dx : 0.0);
  const originZ = Number.isFinite(Number(sseOpts.domainOriginM?.[2])) ? Number(sseOpts.domainOriginM[2]) : 0.0;
  return {
    exchangeEnabled: wallAuth?.exchangeEnabled === true,
    faces: wallAuth?.faces || null,
    boxMin: [originX, floorY, originZ],
    boxMax: [originX + box[0], floorY + box[1], originZ + box[2]],
    wallLayerM: Math.max(mpmGrid.dx * 1.5, Number(thermalOpts.wallLayerM ?? args.sphParticleState?.smoothingLengthM) || 0),
    wallRateScale: Number.isFinite(Number(sseOpts.wallRateScale)) ? Number(sseOpts.wallRateScale) : 1.0
  };
}

function resolveGate12BundleForArgs(args, sseOpts) {
  if (sseOpts.gate12Bundle && sseOpts.gate12Bundle.materialBankFloat32) {
    return sseOpts.gate12Bundle;
  }
  const hasStudioTables = Boolean(
    args.mechanicsMaterialTable?.metadata?.length
    || args.thermalMaterialTable?.metadata?.length
    || (Array.isArray(sseOpts.materialKeys) && sseOpts.materialKeys.length > 0)
  );
  const enableReactions = sseOpts.enableGate2Reactions !== false
    && (args.reactionTable == null || Number(args.reactionTable?.reactionCount) > 0 || sseOpts.enableGate2Reactions === true);
  if (hasStudioTables) {
    return buildSse1Gate12Bundle({
      materialKeys: sseOpts.materialKeys || null,
      mechanicsMaterialTable: args.mechanicsMaterialTable || null,
      thermalMaterialTable: args.thermalMaterialTable || null,
      enableReactions,
      refTempK: Number.isFinite(Number(sseOpts.ambientTempK)) ? Number(sseOpts.ambientTempK) : 293.15
    });
  }
  return buildSse1Gate12Bundle({
    materialKeys: ['Fe', 'H2O'],
    enableReactions: false,
    refTempK: 250.0
  });
}

/**
 * Run an opt-in Studio resident sequence backed by the canonical ULG 2.0
 * Eshkol SSE1/SST1 MLS-MPM engine + Gate 1-2 Material/Polytope Atlas +
 * General Gate 2 Reactions inside a single compute pass and single submit.
 */
export async function runStudioEshkolSse1ResidentSequenceWebGpu(args = {}) {
  const device = args.device || args.deviceResult?.device || null;
  if (!device || typeof device.createBuffer !== 'function') {
    throw new TypeError('[ulg2-studio-sse1] Valid WebGPU GPUDevice is required');
  }
  const sourceSphUpload = args.sphParticleUpload;
  const sourceMlsUpload = args.mlsMpmParticleUpload;
  if (!sourceSphUpload?.stateBuffer || !sourceSphUpload?.thermoBuffer || !sourceMlsUpload?.mechanicsBuffer) {
    throw new TypeError('[ulg2-studio-sse1] sphParticleUpload and mlsMpmParticleUpload GPU buffers are required');
  }

  const sseOpts = args.eshkolSse1Options || {};
  const stepCount = Math.max(1, Math.trunc(Number(args.stepCount) || 1));
  if (stepCount > MAX_SSE1_SUBSTEPS_PER_ENCODE) {
    throw new RangeError(
      `[ulg2-studio-sse1] stepCount=${stepCount} exceeds single-encode SSE1 limit (${MAX_SSE1_SUBSTEPS_PER_ENCODE}); split into <= 64-substep chunks`
    );
  }

  const particleCount = Math.max(
    1,
    Math.trunc(
      Number(
        sourceSphUpload.particleCount
        ?? args.sphParticleState?.particleCount
        ?? Math.floor(sourceSphUpload.stateBuffer.size / 32)
      ) || 1
    )
  );
  if (sourceSphUpload.stateBuffer.size < particleCount * 32) {
    throw new RangeError(
      `[ulg2-studio-sse1] stateBuffer (${sourceSphUpload.stateBuffer.size} B) < particleCount*32 (${particleCount * 32} B)`
    );
  }
  if (sourceSphUpload.thermoBuffer.size < particleCount * 48) {
    throw new RangeError(
      `[ulg2-studio-sse1] thermoBuffer (${sourceSphUpload.thermoBuffer.size} B) < particleCount*48 (${particleCount * 48} B)`
    );
  }
  if (sourceMlsUpload.mechanicsBuffer.size < particleCount * 128) {
    throw new RangeError(
      `[ulg2-studio-sse1] mechanicsBuffer (${sourceMlsUpload.mechanicsBuffer.size} B) < particleCount*128 (${particleCount * 128} B)`
    );
  }

  const precision = sseOpts.precision === 'sf64' ? 'sf64' : 'f32';
  let wgslSource = sseOpts.wgslSource
    || (sseOpts.emitterMod && sseOpts.eskSource
      ? compileEskLawModule(sseOpts.emitterMod, sseOpts.eskSource, {
          target: 'sse1',
          precision
        })
      : null);
  if (!wgslSource) {
    wgslSource = await loadDefaultSse1WgslSource(precision);
  }

  const gate12Bundle = resolveGate12BundleForArgs(args, sseOpts);
  const mpmGrid = buildGridSpecFromArgs(args);
  const wallBoundary = resolveWallBoundaryForArgs(args, sseOpts, mpmGrid);
  const dt = Number.isFinite(Number(args.dt)) && Number(args.dt) > 0 ? Number(args.dt) : (1 / 240);
  const readbackMode = args.readbackMode || 'no-full-readback';
  const gravityY = Array.isArray(args.gravityMPerS2) && Number.isFinite(Number(args.gravityMPerS2[1]))
    ? Number(args.gravityMPerS2[1])
    : (Number.isFinite(Number(sseOpts.gravityY)) ? Number(sseOpts.gravityY) : -9.81);
  const ambientTempK = Number.isFinite(Number(sseOpts.ambientTempK)) ? Number(sseOpts.ambientTempK) : 293.15;
  const floorYM = Number.isFinite(Number(sseOpts.floorYM))
    ? Number(sseOpts.floorYM)
    : (Array.isArray(sseOpts.mpmGrid?.domainMinM) ? sseOpts.mpmGrid.domainMinM[1] : 0.0);
  const muFriction = Number.isFinite(Number(sseOpts.muFriction)) ? Number(sseOpts.muFriction) : 0.35;

  // Live thermoBuffer update is ON whenever explicitly requested OR when real Studio Gate 1-2
  // material tables / materialKeys / gate12Bundle are supplied (unless preserveThermoBuffer: true).
  const hasExplicitGate12Context = Boolean(
    sseOpts.gate12Bundle
    || args.mechanicsMaterialTable?.metadata?.length
    || (Array.isArray(sseOpts.materialKeys) && sseOpts.materialKeys.length > 0)
  );
  const updateThermoBuffer = sseOpts.preserveThermoBuffer === true
    ? false
    : (sseOpts.updateThermoBuffer === true || hasExplicitGate12Context);
  const enableGate2Op = sseOpts.enableGate2Operator !== false
    && (updateThermoBuffer || sseOpts.readPolytopeAudit === true || gate12Bundle.reactionCount > 0);
  const readPolytopeAudit = sseOpts.readPolytopeAudit === true;
  const persistResidentArena = sseOpts.persistResidentArena !== false
    && !sseOpts.retainOperator
    && !sseOpts.materialBuf
    && !sseOpts.materialBankFloat32
    && (sseOpts.persistResidentArena === true || updateThermoBuffer);

  const stateBytes = Math.max(32, sourceSphUpload.stateBuffer.size);
  const thermoBytes = Math.max(48, sourceSphUpload.thermoBuffer.size);
  const mechBytes = Math.max(128, sourceMlsUpload.mechanicsBuffer.size);

  let nextStateBuffer = null;
  let nextThermoBuffer = null;
  let nextMechanicsBuffer = null;
  let arena = null;
  let arenaFromCache = false;
  let submitWallMs = 0;
  let auditReadbackFn = null;

  try {
    nextStateBuffer = device.createBuffer({
      label: 'ulg2-studio-sse1-next-state',
      size: stateBytes,
      usage: GPU_USAGE.STORAGE | GPU_USAGE.COPY_SRC | GPU_USAGE.COPY_DST
    });
    nextMechanicsBuffer = device.createBuffer({
      label: 'ulg2-studio-sse1-next-mechanics',
      size: mechBytes,
      usage: GPU_USAGE.STORAGE | GPU_USAGE.COPY_SRC | GPU_USAGE.COPY_DST
    });
    tagWebGpuBufferDevice(nextStateBuffer, device);
    tagWebGpuBufferDevice(nextMechanicsBuffer, device);

    if (updateThermoBuffer) {
      nextThermoBuffer = device.createBuffer({
        label: 'ulg2-studio-sse1-next-thermo',
        size: thermoBytes,
        usage: GPU_USAGE.STORAGE | GPU_USAGE.COPY_SRC | GPU_USAGE.COPY_DST
      });
      tagWebGpuBufferDevice(nextThermoBuffer, device);
    }

    const cacheKey = [
      String(sseOpts.laneId || sourceSphUpload.laneId || 'default'),
      particleCount,
      `${mpmGrid.nx}x${mpmGrid.ny}x${mpmGrid.nz}`,
      Number(mpmGrid.dx).toFixed(6),
      mpmGrid.domainMinM.map((v) => Number(v).toFixed(4)).join(','),
      gate12Bundle.fingerprint,
      precision,
      enableGate2Op ? 'g2' : 'g0',
      hashStringFast32(wgslSource)
    ].join('|');

    const store = persistResidentArena ? getDeviceArenaStore(device) : null;
    if (store && store.entries.has(cacheKey)) {
      arena = store.entries.get(cacheKey);
      // LRU touch
      store.entries.delete(cacheKey);
      store.entries.set(cacheKey, arena);
      store.hitCount += 1;
      arenaFromCache = true;
    } else {
      if (store) {
        store.missCount += 1;
        store.allocCount += 1;
        while (store.entries.size >= MAX_CACHED_ARENAS_PER_DEVICE) {
          const oldestKey = store.entries.keys().next().value;
          const oldest = store.entries.get(oldestKey);
          store.entries.delete(oldestKey);
          disposeArenaEntry(oldest);
        }
      }

      const unifiedMetaBuf = device.createBuffer({
        label: 'ulg2-studio-sse1-unified-meta',
        size: particleCount * 16,
        usage: GPU_USAGE.STORAGE | GPU_USAGE.COPY_SRC | GPU_USAGE.COPY_DST
      });

      let materialBuf = sseOpts.materialBuf || null;
      let ownMatBuf = false;
      let materialCount = Math.max(1, Math.trunc(Number(sseOpts.materialCount) || gate12Bundle.materialCount));
      if (!materialBuf) {
        const matData = sseOpts.materialBankFloat32 || gate12Bundle.materialBankFloat32;
        materialCount = Math.max(1, Math.floor(matData.length / 32));
        materialBuf = device.createBuffer({
          label: 'ulg2-studio-sse1-materials',
          size: matData.byteLength,
          usage: GPU_USAGE.STORAGE | GPU_USAGE.COPY_DST
        });
        device.queue.writeBuffer(materialBuf, 0, matData);
        ownMatBuf = true;
      }

      const adapterParamsBuf = device.createBuffer({
        label: 'ulg2-studio-sse1-adapter-params',
        size: 32,
        usage: GPU_USAGE.UNIFORM | GPU_USAGE.COPY_DST
      });
      const adapterParamsSyncBuf = device.createBuffer({
        label: 'ulg2-studio-sse1-adapter-params-sync',
        size: 32,
        usage: GPU_USAGE.UNIFORM | GPU_USAGE.COPY_DST
      });
      const apData = new ArrayBuffer(32);
      const apU32 = new Uint32Array(apData);
      const apF32 = new Float32Array(apData);
      apU32[0] = particleCount;
      apU32[1] = materialCount;
      apU32[2] = 0;
      apU32[3] = 0;
      apF32[4] = Number(sseOpts.defaultCpJKgK) || (gate12Bundle.materials[0]?.cpActive || 449.0);
      apF32[5] = Math.max(1e-4, Number(sseOpts.defaultRadiusM) || (mpmGrid.dx * 0.45));
      apF32[6] = 0;
      apF32[7] = 0;
      device.queue.writeBuffer(adapterParamsBuf, 0, apData);
      apU32[2] = 1;
      device.queue.writeBuffer(adapterParamsSyncBuf, 0, apData);

      const world = {
        device,
        label: sseOpts.label || 'studio-sse1',
        mpmCapacity: particleCount,
        mpmGrid,
        materialBuf,
        mpmMetaBuf: unifiedMetaBuf,
        mpmParticlesBuf: null, // Direct p_soa pack/unpack (0 AoS buffer, lossless vap_f!)
        gravityY,
        hasMpm: true
      };

      const op = createCanonicalEshkolMpmOperator(world, {
        mode: 'sse1',
        wgslSource,
        substeps: stepCount,
        precision,
        repWeight: Number(sseOpts.repWeight) || 1.0,
        preloadedSoa: true,
        syncAosEachStep: false,
        enableSparseBrickAtlas: sseOpts.enableSparseBrickAtlas !== false,
        ambientTempK,
        floorYM,
        muFriction,
        createSurfaceExtractor: sseOpts.createSurfaceExtractor || null,
        createSparseBrickVolumeDescriptor: sseOpts.createSparseBrickVolumeDescriptor || null,
        hub: sseOpts.hub || null
      });

      const pSoaBuf = op.handles.rt.ulg_gpu_arena_get(op.handles.pSoaH);
      const activeMetaBuf = op.handles.rt.ulg_gpu_arena_get(op.handles.activeMetaH);
      const ssDirBuf = op.handles.ssDir.directoryBuf;

      const gate2Op = enableGate2Op
        ? createSse1Gate2ReactionOperator(device, {
          cap: particleCount,
          mpmGrid,
          ssDirBuf,
          activeMetaBuf,
          pSoaBuf,
          mpmMetaBuf: unifiedMetaBuf,
          materialBuf,
          gate12Bundle,
          ambientPressurePa: Number(sseOpts.ambientPressurePa) || 101325.0,
          reactionRateScale: Number(sseOpts.reactionRateScale) || 1.0,
          maxGasPressurePa: Number(sseOpts.maxGasPressurePa) || 3.5e5,
          wallBoundary
        })
        : null;

      arena = {
        disposed: false,
        world,
        op,
        gate2Op,
        pSoaBuf,
        unifiedMetaBuf,
        adapterParamsBuf,
        adapterParamsSyncBuf,
        materialBuf,
        ownMatBuf,
        lastNextStateBuffer: null,
        lastNextThermoBuffer: null,
        needsSolidRepack: false
      };
      if (store) {
        store.entries.set(cacheKey, arena);
      }
    }

    const hasPostFluidChunk = typeof args.onPostFluidChunk === 'function';
    let chunkSteps = stepCount;
    if (hasPostFluidChunk) {
      const requestedChunk = Math.max(
        1,
        Math.min(stepCount, Math.trunc(Number(sseOpts.solidCouplingChunkSubsteps) || 2))
      );
      chunkSteps = 1;
      for (let d = requestedChunk; d >= 1; d -= 1) {
        if (stepCount % d === 0) {
          chunkSteps = d;
          break;
        }
      }
    }
    const numChunks = Math.max(1, Math.trunc(stepCount / chunkSteps));

    // Update dynamic per-burst operator params when reusing a cached arena
    arena.world.gravityY = gravityY;
    arena.op.setParams({
      substeps: chunkSteps,
      repWeight: Number(sseOpts.repWeight) || 1.0,
      ambientTempK,
      floorYM,
      muFriction
    });

    const bufferIdentityChanged = !arenaFromCache
      || sourceSphUpload.stateBuffer !== arena.lastNextStateBuffer
      || (updateThermoBuffer && sourceSphUpload.thermoBuffer !== arena.lastNextThermoBuffer);
    const useSolidSyncOnFirstChunk = !bufferIdentityChanged && arena.needsSolidRepack === true;
    const needsInitialPack = bufferIdentityChanged || useSolidSyncOnFirstChunk || sseOpts.forceRepackFromUpload === true;

    if (bufferIdentityChanged && arena.gate2Op) {
      arena.gate2Op.resetState();
    }
    if (arena.gate2Op) {
      arena.gate2Op.prepareSubstep(dt, wallBoundary);
    }

    const {
      packBgl,
      packPipeline,
      unpackSmBgl,
      unpackSmPipeline,
      unpackThBgl,
      unpackThPipeline
    } = getAdapterPipelines(device);

    const packBg = needsInitialPack
      ? device.createBindGroup({
        label: 'ulg2-studio-sse1-pack-bg',
        layout: packBgl,
        entries: [
          { binding: 0, resource: { buffer: useSolidSyncOnFirstChunk ? arena.adapterParamsSyncBuf : arena.adapterParamsBuf } },
          { binding: 1, resource: { buffer: sourceSphUpload.stateBuffer } },
          { binding: 2, resource: { buffer: sourceSphUpload.thermoBuffer } },
          { binding: 3, resource: { buffer: sourceMlsUpload.mechanicsBuffer } },
          { binding: 4, resource: { buffer: arena.materialBuf } },
          { binding: 5, resource: { buffer: arena.pSoaBuf } },
          { binding: 6, resource: { buffer: arena.unifiedMetaBuf } }
        ]
      })
      : null;

    const chunkRepackBg = (hasPostFluidChunk && numChunks > 1)
      ? device.createBindGroup({
        label: 'ulg2-studio-sse1-chunk-repack-bg',
        layout: packBgl,
        entries: [
          { binding: 0, resource: { buffer: arena.adapterParamsSyncBuf } },
          { binding: 1, resource: { buffer: nextStateBuffer } },
          { binding: 2, resource: { buffer: nextThermoBuffer || sourceSphUpload.thermoBuffer } },
          { binding: 3, resource: { buffer: nextMechanicsBuffer } },
          { binding: 4, resource: { buffer: arena.materialBuf } },
          { binding: 5, resource: { buffer: arena.pSoaBuf } },
          { binding: 6, resource: { buffer: arena.unifiedMetaBuf } }
        ]
      })
      : null;

    const unpackSmBg = device.createBindGroup({
      label: 'ulg2-studio-sse1-unpack-sm-bg',
      layout: unpackSmBgl,
      entries: [
        { binding: 0, resource: { buffer: arena.adapterParamsBuf } },
        { binding: 1, resource: { buffer: arena.pSoaBuf } },
        { binding: 2, resource: { buffer: arena.unifiedMetaBuf } },
        { binding: 3, resource: { buffer: sourceMlsUpload.mechanicsBuffer } },
        { binding: 4, resource: { buffer: arena.materialBuf } },
        { binding: 5, resource: { buffer: nextStateBuffer } },
        { binding: 6, resource: { buffer: nextMechanicsBuffer } }
      ]
    });

    const unpackThBg = updateThermoBuffer
      ? device.createBindGroup({
        label: 'ulg2-studio-sse1-unpack-th-bg',
        layout: unpackThBgl,
        entries: [
          { binding: 0, resource: { buffer: arena.adapterParamsBuf } },
          { binding: 1, resource: { buffer: arena.pSoaBuf } },
          { binding: 2, resource: { buffer: arena.unifiedMetaBuf } },
          { binding: 3, resource: { buffer: sourceSphUpload.thermoBuffer } },
          { binding: 4, resource: { buffer: arena.materialBuf } },
          { binding: 5, resource: { buffer: nextThermoBuffer } }
        ]
      })
      : null;

    const wgP = Math.ceil(particleCount / 64);
    const t0 = performance.now();
    const encoder = device.createCommandEncoder({ label: 'ulg2-studio-sse1-resident-encoder' });

    // ONE GPUCommandEncoder & ONE queue.submit() for pack + K substeps
    // (optionally tightly interleaved with solid-lane contact/thermal/release chunks) + Audit + Unpack!
    for (let c = 0; c < numChunks; c += 1) {
      const isLastChunk = c === numChunks - 1;
      const activePackBg = c === 0 ? packBg : chunkRepackBg;
      arena.op.encode(encoder, arena.world, dt * chunkSteps, {
        readTelemetry: false,
        extractSurface: isLastChunk && sseOpts.extractSurface === true,
        preBurstHook: activePackBg
          ? (pass) => {
            pass.setPipeline(packPipeline);
            pass.setBindGroup(0, activePackBg);
            pass.dispatchWorkgroups(wgP);
          }
          : null,
        preP2gSubstepHook: arena.gate2Op
          ? (pass) => {
            arena.gate2Op.encodeInPass(pass);
          }
          : null,
        postBurstHook: (pass) => {
          if (isLastChunk && arena.gate2Op && readPolytopeAudit) {
            arena.gate2Op.encodeAuditInPass(pass);
          }
          pass.setPipeline(unpackSmPipeline);
          pass.setBindGroup(0, unpackSmBg);
          pass.dispatchWorkgroups(wgP);
          if (unpackThBg) {
            pass.setPipeline(unpackThPipeline);
            pass.setBindGroup(0, unpackThBg);
            pass.dispatchWorkgroups(wgP);
          }
        }
      });

      if (hasPostFluidChunk) {
        args.onPostFluidChunk({
          encoder,
          stepCount: chunkSteps,
          dtSeconds: dt,
          chunkIndex: c,
          totalChunks: numChunks,
          skipPrepareWrite: c > 0,
          stateBuffer: nextStateBuffer,
          thermoBuffer: nextThermoBuffer || sourceSphUpload.thermoBuffer,
          mechanicsBuffer: nextMechanicsBuffer,
          particleCount
        });
      }
    }

    if (arena.gate2Op && readPolytopeAudit) {
      auditReadbackFn = arena.gate2Op.scheduleAuditReadback(encoder);
    }

    device.queue.submit([encoder.finish()]);
    submitWallMs = performance.now() - t0;

    arena.lastNextStateBuffer = nextStateBuffer;
    arena.lastNextThermoBuffer = nextThermoBuffer || sourceSphUpload.thermoBuffer;
    arena.needsSolidRepack = hasPostFluidChunk;
  } catch (err) {
    if (!arenaFromCache && !persistResidentArena) {
      disposeArenaEntry(arena);
    }
    try { nextStateBuffer?.destroy?.(); } catch { /* noop */ }
    try { nextThermoBuffer?.destroy?.(); } catch { /* noop */ }
    try { nextMechanicsBuffer?.destroy?.(); } catch { /* noop */ }
    throw err;
  }

  let polytopeAuditReceipt = null;
  if (typeof auditReadbackFn === 'function') {
    polytopeAuditReceipt = await auditReadbackFn();
  }

  const bcx = Math.ceil(mpmGrid.nx / 8);
  const bcy = Math.ceil(mpmGrid.ny / 8);
  const bcz = Math.ceil(mpmGrid.nz / 8);
  const sparseBrickDescriptor = (sseOpts.retainOperator && arena.op.handles?.rt)
    ? {
      brickSize: 8,
      brickDims: [bcx, bcy, bcz],
      totalBricks: bcx * bcy * bcz,
      brickDirBuf: arena.op.handles.rt.ulg_gpu_arena_get(arena.op.handles.brickDirH),
      activeBrickRowsBuf: arena.op.handles.rt.ulg_gpu_arena_get(arena.op.handles.activeBrickRowsH),
      atlasBuf: arena.op.handles.rt.ulg_gpu_arena_get(arena.op.handles.atlasH),
      candVoxelsBuf: arena.op.handles.rt.ulg_gpu_arena_get(arena.op.handles.candVoxelsH),
      candIndirectBuf: arena.op.handles.rt.ulg_gpu_arena_get(arena.op.handles.candIndirectH)
    }
    : null;

  let submittedCleanupOwnership = 'self-on-submitted-work-done';
  let submittedCleanupRegistrationCount = 0;
  if (!sseOpts.retainOperator) {
    let cleanedUp = false;
    const cleanup = () => {
      if (cleanedUp) return;
      cleanedUp = true;
      if (!persistResidentArena) {
        disposeArenaEntry(arena);
      }
    };
    if (typeof args.registerFusedSubmittedCleanup === 'function') {
      const regResult = args.registerFusedSubmittedCleanup({
        schema: STUDIO_SUBMITTED_CLEANUP_SCHEMA,
        device,
        scope: 'fused-resident-sequence-temporaries',
        cleanup
      });
      if (regResult === true || regResult?.accepted === true) {
        submittedCleanupOwnership = 'caller-terminal-fence';
        submittedCleanupRegistrationCount = 1;
      } else {
        device.queue.onSubmittedWorkDone().then(cleanup, cleanup);
      }
    } else if (!persistResidentArena) {
      device.queue.onSubmittedWorkDone().then(cleanup, cleanup);
    }
  }

  const terminalLineage = advanceLineage(sourceSphUpload, args.sphParticleState, stepCount);
  const phaseCarrierPlan =
    sourceSphUpload.phaseCarrierPlan
    ?? args.sphParticleState?.phaseCarrierPlan
    ?? sourceMlsUpload.phaseCarrierPlan
    ?? args.mlsMpmParticleState?.phaseCarrierPlan
    ?? null;
  const deferIdentityTransfer = Boolean(
    args.deferContinuationOwnershipTransfer === true && sourceSphUpload.identityBuffer
  );

  const prevSimTimeS = Number.isFinite(Number(sourceSphUpload?.time))
    ? Number(sourceSphUpload.time)
    : (Number.isFinite(Number(args.sphParticleState?.time))
      ? Number(args.sphParticleState.time)
      : (Number.isFinite(Number(args.sphParticleState?.simTimeS)) ? Number(args.sphParticleState.simTimeS) : 0));
  const nextSimTimeS = prevSimTimeS + dt * stepCount;

  const nextSphUpload = {
    ...sourceSphUpload,
    ...terminalLineage,
    time: nextSimTimeS,
    stateBuffer: nextStateBuffer,
    thermoBuffer: nextThermoBuffer || sourceSphUpload.thermoBuffer,
    ...(nextThermoBuffer ? { ownsThermoBuffer: true } : {}),
    ...(sourceSphUpload.dispersedMediumOptics != null || sourceSphUpload.ownsDispersedMediumOpticsBuffer === true
      ? { ownsDispersedMediumOpticsBuffer: false }
      : {}),
    identityBuffer: sourceSphUpload.identityBuffer,
    ...(deferIdentityTransfer
      ? {
        ownsIdentityBuffer: false,
        identityOwnership: 'deferred-source-to-continuation-transfer'
      }
      : {}),
    ...(phaseCarrierPlan ? { phaseCarrierPlan } : {})
  };
  delete nextSphUpload.exactMassInventory;
  delete nextSphUpload.exactMassInventoryRange;
  const nextMlsUpload = {
    ...sourceMlsUpload,
    ...terminalLineage,
    time: nextSimTimeS,
    mechanicsBuffer: nextMechanicsBuffer,
    ...(phaseCarrierPlan ? { phaseCarrierPlan } : {})
  };
  const nextParticleUploads = {
    sphParticleUpload: nextSphUpload,
    mlsMpmParticleUpload: nextMlsUpload
  };

  const nextSphParticleState = {
    ...(args.sphParticleState || {}),
    ...terminalLineage,
    step: terminalLineage.physicsTick,
    time: nextSimTimeS,
    simTimeS: nextSimTimeS,
    particleCount,
    ...(phaseCarrierPlan ? { phaseCarrierPlan } : {})
  };
  const nextMlsMpmParticleState = {
    ...(args.mlsMpmParticleState || {}),
    ...terminalLineage,
    step: terminalLineage.physicsTick,
    time: nextSimTimeS,
    simTimeS: nextSimTimeS,
    particleCount,
    ...(phaseCarrierPlan ? { phaseCarrierPlan } : {})
  };

  const fusedResidentSequence = {
    schema: 'peercompute.ulg.mls-mpm-fused-resident-sequence.v0',
    status: 'fused-resident-sequence-executed',
    engineBackend: 'eshkol-sse1',
    adapterSchema: STUDIO_ESHKOL_SSE1_ADAPTER_SCHEMA,
    multiLawSse1: Boolean(updateThermoBuffer || arena.gate2Op),
    thermoBufferUpdated: Boolean(nextThermoBuffer),
    residentArenaReused: arenaFromCache,
    gate2ReactionCount: gate12Bundle.reactionCount,
    gate12BundleFingerprint: gate12Bundle.fingerprint,
    precision,
    repWeight: Number(sseOpts.repWeight) || 1.0,
    stepCount,
    internalPositionSubstepCount: stepCount,
    storageGenerationDelta: 1,
    committedPositionEpochDelta: 1,
    physicsTickDelta: stepCount,
    submissionMode: 'single-terminal-submission',
    commandSubmissionCount: 1,
    submissionStepCounts: [stepCount],
    maxSubstepsPerSubmission: null,
    presentationBoundaryCount: 0,
    presentationBoundaryCompletedCount: 0,
    presentationBoundaryFailureCount: 0,
    presentationQosHostQueueFenceCount: 0,
    logicalAuthorityPublicationCount: 1,
    intermediateAuthorityPublicationCount: 0,
    continuationOwnershipTransferDeferred: deferIdentityTransfer,
    submittedCleanupOwnership,
    submittedCleanupRegistrationCount,
    terminalLineageIdentity: terminalLineage
  };

  const fusedResidentSequencePreflight = {
    schema: 'peercompute.ulg.mls-mpm-fused-resident-sequence-preflight.v0',
    status: 'fused-resident-sequence-preflight-ready',
    sequenceRunnable: true,
    exactTerminalLineageReady: true,
    blockers: [],
    sidecarBlockers: [],
    engineBackend: 'eshkol-sse1'
  };

  const finalStep = {
    backend: 'eshkol-sse1',
    stepCount,
    nextParticleUploads,
    nextParticleBufferMode: 'resident-gpu-only',
    readbackMode,
    fullParticleReadbackPerformed: false,
    fullParticleReadbackFree: true,
    residentContinuationReady: true,
    mapAsyncCount: readPolytopeAudit ? 1 : 0,
    readbackBytes: readPolytopeAudit ? 96 : 0,
    hostQueueFenceCount: 0,
    submitWallMs,
    fusedResidentSequence,
    ...(polytopeAuditReceipt ? { polytopeAuditReceipt } : {}),
    ...(sseOpts.retainOperator ? { eshkolSse1Operator: arena.op, sparseBrickDescriptor } : {})
  };

  return {
    schema: ULG_MLS_MPM_GPU_RESIDENT_STEPS_EXECUTION_SCHEMA,
    backend: 'eshkol-sse1',
    engineBackend: 'eshkol-sse1',
    status: 'resident-steps-executed',
    stageGpuMs: null,
    gpuTimestampProfile: { status: 'not-requested' },
    stepCount,
    completedStepCount: stepCount,
    compactSummaryMode: args.compactSummaryMode || 'none',
    compactSummaryScope: args.compactSummaryScope || 'full',
    activeGridDispatchPlanRefreshMode: args.activeGridDispatchPlanRefreshMode || 'none',
    retainIntermediateSteps: Boolean(args.retainIntermediateSteps),
    retainedIntermediateStepCount: 0,
    retainedSteps: [],
    finalStep,
    stepSummaries: [],
    nextSphParticleState,
    nextMlsMpmParticleState,
    nextParticleUploads,
    nextResidentProductMass: null,
    nextParticleBufferMode: 'resident-gpu-only',
    readbackMode,
    fullParticleReadbackPerformed: false,
    fullParticleReadbackFree: true,
    residentContinuationReady: true,
    mapAsyncCount: readPolytopeAudit ? 1 : 0,
    readbackBytes: readPolytopeAudit ? 96 : 0,
    hostQueueFenceCount: 0,
    renderStateReadbackAvailable: false,
    fusedResidentSequence,
    fusedResidentSequencePreflight,
    gpuAuthoritativeState: true,
    gate12Bundle,
    ...(polytopeAuditReceipt ? { polytopeAuditReceipt } : {}),
    ...(sseOpts.retainOperator ? { eshkolSse1Operator: arena.op, sparseBrickDescriptor } : {})
  };
}
