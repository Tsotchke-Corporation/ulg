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
  adoptSphGpuParticleDispersedMediumOpticsSidecar,
  ensureSphGpuParticleBufferSetBorrowLifecycle
} from '../../src/runtime/sph/sphGpuBuffers.js';
import {
  createSphDispersedMediumOpticsProducerWebGpuEncoderStage,
  issueSphDispersedMediumOpticsProducerAdoptionClaim
} from '../../src/runtime/sph/sphDispersedMediumOpticsProducerGpu.js';
import {
  registerFreshDispersedMediumOpticsReplacement,
  sphDispersedMediumOpticsMatchesParticleUpload,
  transferTopologyStableSphDispersedMediumOpticsOwnership
} from '../../src/runtime/sph/sphMlsMpmOpticsAndContinuation.js';
import {
  createGpuReadbackTelemetry
} from '../../src/runtime/sph/sphGpuReadbackTelemetry.js';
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
  cfg: vec4<f32>,    // [default_cp_j_kgk, default_radius_m, ambient_pressure_pa, 0]
};

struct UnifiedMatRow {
  mech: vec4<f32>,   // [rho0, k_bulk, mu_shear, yield_pa]
  thermo: vec4<f32>, // [t_melt_k, t_boil_k, cp_active, k_thermal]
  phase: vec4<f32>,  // [l_fus_j_kg, l_vap_j_kg, visc_pa_s, solid_flag]
  em: vec4<f32>,     // [rho_solid, rho_liq, rho_gas, cp_solid]
  nuc: vec4<f32>,    // [molar_mass, r_spec_gas, cp_liq, cp_gas]
  nuc2: vec4<f32>,   // [optical_material_id, default_phase_id, polytope_avail, surface_tension_n_m]
  pbr0: vec4<f32>,   // [albedo.xyz, metallic]
  pbr1: vec4<f32>,   // [f0.xyz, roughness]
};

struct UnifiedMpmMeta {
  mat_id: u32,
  body_id: u32,
  flags: u32,
  source_elem_idx: u32,
};

fn ad_cp_triplet(mat: UnifiedMatRow, def_cp: f32) -> vec3<f32> {
  let cp_base = select(def_cp, mat.thermo.z, mat.thermo.z > 1.0);
  let cp_s = max(120.0, select(cp_base, mat.em.w, mat.em.w > 1.0));
  let cp_l = max(120.0, select(cp_s * 1.08, mat.nuc.z, mat.nuc.z > 1.0));
  let cp_g = max(120.0, select(cp_base, mat.nuc.w, mat.nuc.w > 1.0));
  return vec3<f32>(cp_s, cp_l, cp_g);
}

fn ad_phase_bounds(mat: UnifiedMatRow, p_amb_in: f32) -> vec4<f32> {
  let tm = max(4.0, mat.thermo.x);
  let tb_1atm = max(4.0, mat.thermo.y);
  let dh_f = max(0.0, mat.phase.x);
  let dh_v = max(0.0, mat.phase.y);
  let r_spec = select(287.0, max(10.0, mat.nuc.y), mat.nuc.y > 1.0);
  let p_amb = max(1.0, p_amb_in);
  let subl_1atm = tb_1atm < tm;
  var tb_p = tb_1atm;
  let dh_cc = select(dh_v, dh_v + dh_f, subl_1atm);
  if (dh_cc > 1.0e4 && abs(p_amb - 101325.0) > 100.0) {
    let inv_tb = (1.0 / tb_1atm) - (r_spec / dh_cc) * log(clamp(p_amb / 101325.0, 1.0e-5, 1.0e4));
    tb_p = clamp(1.0 / max(inv_tb, 1.0 / max(tb_1atm * 2.8, tm + 10.0)), 4.0, max(tb_1atm * 2.8, tm + 10.0));
  }
  let is_subl = select(0.0, 1.0, tb_p <= tm + 0.5);
  let t_crit = max(max(tb_1atm, tm) * 1.65, tm + 80.0);
  let watson = pow(clamp((t_crit - tb_p) / max(t_crit - tb_1atm, 20.0), 0.0, 1.0), 0.38);
  let dh_v_base = select(dh_v * watson, dh_v, tb_p <= tb_1atm);
  let dh_v_eff = select(dh_v_base, dh_f + dh_v_base, is_subl > 0.5);
  return vec4<f32>(tm, tb_p, dh_v_eff, is_subl);
}

fn ad_h_from_state(mat: UnifiedMatRow, def_cp: f32, t_k: f32, melt_f: f32, vap_f: f32, p_amb: f32) -> f32 {
  let cps = ad_cp_triplet(mat, def_cp);
  let pb = ad_phase_bounds(mat, p_amb);
  let tm = pb.x;
  let tb = pb.y;
  let dh_f = max(0.0, mat.phase.x);
  let dh_v = pb.z;
  let mf = clamp(melt_f, 0.0, 1.0);
  let vf = clamp(vap_f, 0.0, 1.0);
  let tc = clamp(t_k, 1.9, 10000.0);
  if (pb.w > 0.5) {
    if (vf >= 1.0) { return cps.x * tb + dh_v + cps.z * max(0.0, tc - tb); }
    if (vf > 0.0) { return cps.x * tb + vf * dh_v; }
    if (mf > 0.5 && tc > tm) {
      return cps.x * tm + dh_f + cps.y * (tc - tm);
    }
    return cps.x * tc;
  }
  let h_sol = cps.x * tm;
  let h_liq0 = h_sol + dh_f;
  let h_boil0 = h_liq0 + cps.y * max(0.0, tb - tm);
  let h_boil1 = h_boil0 + dh_v;
  if (vf >= 1.0) { return h_boil1 + cps.z * max(0.0, tc - tb); }
  if (vf > 0.0) { return h_boil0 + vf * dh_v; }
  if (mf >= 1.0) { return h_liq0 + cps.y * max(0.0, tc - tm); }
  if (mf > 0.0) { return h_sol + mf * dh_f; }
  return cps.x * tc;
}

fn ad_state_from_h(mat: UnifiedMatRow, def_cp: f32, h_in: f32, p_amb: f32) -> vec3<f32> {
  let cps = ad_cp_triplet(mat, def_cp);
  let pb = ad_phase_bounds(mat, p_amb);
  let tm = pb.x;
  let tb = pb.y;
  let dh_f = max(0.0, mat.phase.x);
  let dh_v = pb.z;
  let h = max(cps.x * 1.9, h_in);
  if (pb.w > 0.5) {
    let h_sub0 = cps.x * tb;
    let h_sub1 = h_sub0 + dh_v;
    if (h <= h_sub0) {
      return vec3<f32>(clamp(h / cps.x, 1.9, 10000.0), 0.0, 0.0);
    }
    if (h <= h_sub1 && dh_v > 1.0) {
      let vf = clamp((h - h_sub0) / dh_v, 0.0, 1.0);
      return vec3<f32>(clamp(tb, 1.9, 10000.0), vf, vf);
    }
    return vec3<f32>(clamp(tb + (h - h_sub1) / cps.z, 1.9, 10000.0), 1.0, 1.0);
  }
  let h_sol = cps.x * tm;
  let h_liq0 = h_sol + dh_f;
  let h_boil0 = h_liq0 + cps.y * max(0.0, tb - tm);
  let h_boil1 = h_boil0 + dh_v;
  if (h <= h_sol) {
    return vec3<f32>(clamp(h / cps.x, 1.9, 10000.0), 0.0, 0.0);
  }
  if (h <= h_liq0 && dh_f > 1.0) {
    return vec3<f32>(clamp(tm, 1.9, 10000.0), clamp((h - h_sol) / dh_f, 0.0, 1.0), 0.0);
  }
  if (h <= h_boil0) {
    return vec3<f32>(clamp(tm + (h - h_liq0) / cps.y, 1.9, 10000.0), 1.0, 0.0);
  }
  if (h <= h_boil1 && dh_v > 1.0) {
    return vec3<f32>(clamp(tb, 1.9, 10000.0), 1.0, clamp((h - h_boil0) / dh_v, 0.0, 1.0));
  }
  return vec3<f32>(clamp(tb + (h - h_boil1) / cps.z, 1.9, 10000.0), 1.0, 1.0);
}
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
      var mf_s = clamp(old_sth.x, 0.0, 1.0);
      var vf_s = clamp(old_c0.w, 0.0, 1.0);
      var tp_s = max(1.9, old_sth.w);
      let h_prev = max(0.0, ad_h_from_state(row_s, ap.cfg.x, tp_s, mf_s, vf_s, ap.cfg.z));
      let h_now = max(0.0, src_state[sb + 7u]);
      let dh = h_now - h_prev;
      if (abs(dh) > 1.0e-3) {
        let st_s = ad_state_from_h(row_s, ap.cfg.x, h_prev + dh, ap.cfg.z);
        tp_s = st_s.x;
        mf_s = st_s.y;
        vf_s = st_s.z;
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
  let is_gas_init = (gas_in > 0.5) || (phase_id >= 2.5) || (row.nuc2.y >= 2.5 && temp_k >= row.thermo.y);
  let is_liq_init = !is_gas_init && ((liq_in > 1.0e-5) || (gas_in > 1.0e-4) || (phase_id >= 1.5 && phase_id < 2.5));
  let melt_f = select(select(liq_in, select(liq_in, 1.0, liq_in <= 1.0e-5 || gas_in > 1.0e-4), is_liq_init), 1.0, is_gas_init);
  let vap_f = select(gas_in, select(gas_in, 1.0, gas_in <= 1.0e-5), is_gas_init);
  let eq_pl = 0.0;
  let dmg = 0.0;
  let vis_r = select(ap.cfg.y, src_thermo[tb + 11u], src_thermo[tb + 11u] > 1e-6);
  let rep_w = max(1.0, src_thermo[tb + 9u]);

  let j_val = select(1.0, src_mech[mb + 18u], src_mech[mb + 18u] > 1e-4);
  let v0 = select(1e-6, src_mech[mb + 19u], src_mech[mb + 19u] > 1e-12);
  let pinned_flag = select(0u, 1u, src_thermo[tb + 10u] < -0.5);

  // Studio mechanicsBuffer stores F (0..8) and C (9..17) in ROW-MAJOR order
  // (ulg-gpu-abi/src/index.js: F00,F01,F02, F10,F11,F12, F20,F21,F22), whereas
  // mpm_sse1 loads mat3x3<f32>(p_soa[3], p_soa[4], p_soa[5]) in WGSL COLUMN-MAJOR
  // order -> transpose explicitly on pack/unpack so rotations & vorticity round-trip bit-exact!
  let f_norm_sq = src_mech[mb + 0u] * src_mech[mb + 0u] + src_mech[mb + 4u] * src_mech[mb + 4u] + src_mech[mb + 8u] * src_mech[mb + 8u];
  let has_valid_f = f_norm_sq > 1.0e-6;
  p_soa[0u * cap + i] = vec4<f32>(px, py, pz, mass);
  p_soa[1u * cap + i] = vec4<f32>(vx, vy, vz, v0);
  p_soa[2u * cap + i] = vec4<f32>(melt_f, dmg, eq_pl, temp_k);
  p_soa[3u * cap + i] = vec4<f32>(select(1.0, src_mech[mb + 0u], has_valid_f), select(0.0, src_mech[mb + 3u], has_valid_f), select(0.0, src_mech[mb + 6u], has_valid_f), j_val);
  p_soa[4u * cap + i] = vec4<f32>(select(0.0, src_mech[mb + 1u], has_valid_f), select(1.0, src_mech[mb + 4u], has_valid_f), select(0.0, src_mech[mb + 7u], has_valid_f), vis_r);
  p_soa[5u * cap + i] = vec4<f32>(select(0.0, src_mech[mb + 2u], has_valid_f), select(0.0, src_mech[mb + 5u], has_valid_f), select(1.0, src_mech[mb + 8u], has_valid_f), rep_w);
  p_soa[6u * cap + i] = vec4<f32>(src_mech[mb + 9u], src_mech[mb + 12u], src_mech[mb + 15u], vap_f);
  p_soa[7u * cap + i] = vec4<f32>(src_mech[mb + 10u], src_mech[mb + 13u], src_mech[mb + 16u], 0.0);
  p_soa[8u * cap + i] = vec4<f32>(src_mech[mb + 11u], src_mech[mb + 14u], src_mech[mb + 17u], 0.0);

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
  dst_state[sb + 7u] = max(0.0, ad_h_from_state(row, ap.cfg.x, temp_k, melt_f, vap_f, ap.cfg.z));

  // Preserve Studio mechanics tail slots [20..31], then refresh live derived
  // dynamicViscosityPaS [29] and surfaceTensionNPerM [30] from temperature & phase.
  for (var k: u32 = 20u; k < 32u; k = k + 1u) {
    dst_mech[mb + k] = src_mech[mb + k];
  }
  if (pos_m.w > 0.0) {
    let pb_u = ad_phase_bounds(row, ap.cfg.z);
    let t_melt_u = pb_u.x;
    let t_boil_u = pb_u.y;
    let is_gas_u = (row.nuc2.y >= 2.5) || (vap_f > 0.5);
    let mu_ref_u = max(1.0e-5, row.phase.z);
    var mu_live = mu_ref_u;
    if (is_gas_u) {
      mu_live = mu_ref_u * pow(clamp(temp_k / max(t_boil_u, 293.15), 0.1, 20.0), 0.75);
    } else if (melt_f > 0.02) {
      let molar_u = select(0.029, max(0.001, row.nuc.x), row.nuc.x > 1.0e-4);
      let ea_r_u = clamp(0.45 * (max(1.0e3, row.phase.x) * molar_u / 8.3144626) + 2.4 * t_melt_u, 1.8 * t_melt_u, 8.5 * t_melt_u);
      let t_ref_u = select(t_melt_u * 1.04, max(t_melt_u * 1.04, 293.15), row.nuc2.y >= 1.5 && row.nuc2.y < 2.5);
      let expo_u = clamp(ea_r_u * (1.0 / max(temp_k, 0.85 * t_melt_u) - 1.0 / t_ref_u), -6.0, 10.0);
      let phi_su = clamp(1.0 - melt_f, 0.0, 1.0);
      let kd_u = min(120.0, pow(max(0.06, 1.0 - min(phi_su, 0.61) / 0.65), -2.5));
      mu_live = mu_ref_u * exp(expo_u) * kd_u;
    } else {
      mu_live = 0.0;
    }
    let sigma_ref_u = max(0.0, row.nuc2.w);
    var sigma_live = 0.0;
    if (!is_gas_u && pb_u.w < 0.5 && melt_f > 0.15 && sigma_ref_u > 1.0e-5) {
      let t_crit_u = max(t_boil_u * 1.65, t_melt_u + 100.0);
      let t_ref_su = select(t_melt_u * 1.04, max(t_melt_u * 1.04, 293.15), row.nuc2.y >= 1.5 && row.nuc2.y < 2.5);
      let f_ref_u = max(0.05, 1.0 - min(t_ref_su / t_crit_u, 0.95));
      let f_cur_u = max(0.0, 1.0 - min(temp_k / t_crit_u, 1.0));
      sigma_live = sigma_ref_u * select(0.0, pow(f_cur_u / f_ref_u, 1.22), f_cur_u > 1.0e-5) * melt_f;
    }
    dst_mech[mb + 20u] = select(0.0, 1.0, !is_gas_u && melt_f < 0.5);
    dst_mech[mb + 29u] = mu_live;
    dst_mech[mb + 30u] = sigma_live;
  }
  // Transpose WGSL column-major (f0=col0, f1=col1, f2=col2) back to Studio ROW-MAJOR ABI
  dst_mech[mb + 0u] = f0_j.x;
  dst_mech[mb + 1u] = f1_r.x;
  dst_mech[mb + 2u] = f2_p.x;
  dst_mech[mb + 3u] = f0_j.y;
  dst_mech[mb + 4u] = f1_r.y;
  dst_mech[mb + 5u] = f2_p.y;
  dst_mech[mb + 6u] = f0_j.z;
  dst_mech[mb + 7u] = f1_r.z;
  dst_mech[mb + 8u] = f2_p.z;
  dst_mech[mb + 9u] = c0_v.x;
  dst_mech[mb + 10u] = c1_0.x;
  dst_mech[mb + 11u] = c2_0.x;
  dst_mech[mb + 12u] = c0_v.y;
  dst_mech[mb + 13u] = c1_0.y;
  dst_mech[mb + 14u] = c2_0.y;
  dst_mech[mb + 15u] = c0_v.z;
  dst_mech[mb + 16u] = c1_0.z;
  dst_mech[mb + 17u] = c2_0.z;
  let is_gas_mech = (pos_m.w > 0.0) && ((row.nuc2.y >= 2.5) || (vap_f > 0.5));
  let pb_mech = ad_phase_bounds(row, ap.cfg.z);
  let r_base_mech = max(1.0e-5, f1_r.w);
  let v_ref_sphere = (4.0 / 3.0) * 3.14159265 * r_base_mech * r_base_mech * r_base_mech;
  let v0_init_mech = select(v_ref_sphere, src_mech[mb + 19u], src_mech[mb + 19u] > 1.0e-12);
  // Sub-boiling unexpanded ambient humidity (e.g. 50% RH room air displaced by a cold splash)
  // must not trigger adiabatic Wilson expansion mist from transient incompressible air-wake J wiggle.
  // Boiling steam (vel_v0.w >> v0_init_mech or temp_k >= t_boil) and cold-ceiling condensation
  // (vap_f < 1.0 -> equilibrium_condensate > 0) remain 100% active.
  let is_sub_boil_unexp = (row.nuc2.y < 2.5) && (vel_v0.w <= 1.05 * v0_init_mech) && (temp_k < pb_mech.y - 5.0);
  let v_live_mech = max(1.0e-12, vel_v0.w * select(max(f0_j.w, 0.25), 1.0, is_sub_boil_unexp));
  let j_exp_mech = clamp(v_live_mech / max(v0_init_mech, 1.0e-12), 0.25, 64.0);
  // Anchor gas expansion ratio J_exp to immutable initial rest volume v0_init_mech so
  // quiescent 50% RH ambient humidity stays J=1.0 (clear air) while boiling steam and
  // reaction-born gases expand smoothly J: 1 -> 64 with V0 * J == V_live conserved.
  dst_mech[mb + 18u] = select(f0_j.w, j_exp_mech, is_gas_mech);
  dst_mech[mb + 19u] = select(vel_v0.w, v0_init_mech, is_gas_mech);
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
  let pb_t = ad_phase_bounds(row, ap.cfg.z);
  let t_boil = pb_t.y;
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

  let rho_sol = max(10.0, select(row.mech.x, row.em.x, row.em.x > 0.0));
  let rho_liq = max(10.0, select(row.mech.x, row.em.y, row.em.y > 0.0));
  let rho_gas_ref = max(0.05, select(max(0.1, row.mech.x * 1e-3), row.em.z, row.em.z > 0.0));
  let r_spec_t = select(287.0, max(10.0, row.nuc.y), row.nuc.y > 1.0);
  let rho_gas_t = select(
    rho_gas_ref,
    clamp(ap.cfg.z / max(r_spec_t * temp_k, 1.0), 0.01, 500.0),
    ap.cfg.z > 100.0
  );
  // Amagat volume-additive mixture density: 1/rho_eff = f_sol/rho_sol + f_liq/rho_liq + f_gas/rho_gas(T, P)
  let v_spec_mix = (f_sol / rho_sol) + (f_liq / rho_liq) + (f_gas / rho_gas_t);
  let rho_eff = max(0.01, 1.0 / max(v_spec_mix, 1.0e-6));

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
  let r_base = select(f1_r.w, src_thermo[tb + 11u], src_thermo[tb + 11u] > 1e-6);
  let rho_cond_r = max(10.0, mix(rho_sol, rho_liq, melt_f));
  let r_cond = pow((3.0 * max(1.0e-12, pos_m.w)) / (4.0 * 3.14159265 * rho_cond_r), 1.0 / 3.0);
  // Conserve physical parcel radius across condensation (29 g humidity shrinks to ~1.5 cm droplet)
  // while keeping rest r_base on gas rows so render rows combine volume(r_base) * J_exp cleanly.
  var r_out = r_base;
  if (f_gas < 0.5 && r_cond < r_base * 0.85) {
    r_out = min(r_base, r_cond * 1.15);
  }
  dst_thermo[tb + 11u] = r_out;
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
    ? args.boxDimsM.map((v) => Math.max(1e-3, Number(v) || 1.0))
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

function resolveLawEnvelopeForArgs(args, sseOpts) {
  const lawGroups = args.physicalLawGroups || sseOpts.physicalLawGroups || null;
  const env = args.environment || sseOpts.environment || null;
  const thermalEnabled = sseOpts.enableThermal !== undefined
    ? Boolean(sseOpts.enableThermal)
    : (lawGroups?.thermal !== undefined ? Boolean(lawGroups.thermal) : true);
  const viscosityEnabled = sseOpts.enableViscosity !== undefined
    ? Boolean(sseOpts.enableViscosity)
    : (lawGroups?.viscosity !== undefined
      ? Boolean(lawGroups.viscosity)
      : (args.mechanicsMaterialTable?.viscosityEnabled !== undefined
        ? Boolean(args.mechanicsMaterialTable.viscosityEnabled)
        : true));
  const surfaceTensionEnabled = sseOpts.enableSurfaceTension !== undefined
    ? Boolean(sseOpts.enableSurfaceTension)
    : (lawGroups?.surfaceTension !== undefined
      ? Boolean(lawGroups.surfaceTension)
      : (args.mechanicsMaterialTable?.surfaceTensionEnabled !== undefined
        ? Boolean(args.mechanicsMaterialTable.surfaceTensionEnabled)
        : true));
  const cohesiveFractureEnabled = sseOpts.enableCohesiveFracture !== undefined
    ? Boolean(sseOpts.enableCohesiveFracture)
    : (lawGroups?.cohesiveFracture !== undefined
      ? Boolean(lawGroups.cohesiveFracture)
      : (sseOpts.solidFractureEnabled !== undefined
        ? Boolean(sseOpts.solidFractureEnabled)
        : (args.solidFractureEnabled !== undefined
          ? Boolean(args.solidFractureEnabled)
          : (args.sphParticleState?.rigidBodies?.fractureEnabled !== undefined
            ? Boolean(args.sphParticleState.rigidBodies.fractureEnabled)
            : true))));
  const reactionsEnabled = sseOpts.enableGate2Reactions !== undefined
    ? Boolean(sseOpts.enableGate2Reactions)
    : (lawGroups?.reactions !== undefined
      ? Boolean(lawGroups.reactions)
      : (args.reactionTable == null || Number(args.reactionTable?.reactionCount) > 0));
  const envMode = String(env?.mode ?? sseOpts.environmentMode ?? 'vacuum').trim().toLowerCase();
  const ambientAirEnabled = envMode === 'air';
  const ambientTempK = Number.isFinite(Number(env?.temperatureK)) && Number(env.temperatureK) >= 1.9
    ? Number(env.temperatureK)
    : (Number.isFinite(Number(args.thermalStepOptions?.ambientTemperatureK)) && Number(args.thermalStepOptions.ambientTemperatureK) >= 1.9
      ? Number(args.thermalStepOptions.ambientTemperatureK)
      : (Number.isFinite(Number(sseOpts.ambientTempK)) && Number(sseOpts.ambientTempK) >= 1.9
        ? Number(sseOpts.ambientTempK)
        : 293.15));
  const rawAmbPressurePa = [
    sseOpts.ambientPressurePa,
    args.ambientPressurePa,
    env?.pressurePa,
    env?.totalPressurePa
  ].filter((v) => v !== undefined && v !== null && String(v).trim() !== '')
    .map((v) => Number(v))
    .find((v) => Number.isFinite(v) && v >= 0);
  const eosEnabled = sseOpts.enableEos !== undefined
    ? Boolean(sseOpts.enableEos)
    : ((lawGroups?.eos !== false) && (args.internalPressureScale !== 0));
  const pressureEnabled = sseOpts.enablePressure !== undefined
    ? Boolean(sseOpts.enablePressure)
    : ((lawGroups?.pressure !== false) && (args.internalPressureScale !== 0));
  const ambientPressurePa = rawAmbPressurePa != null
    ? ((rawAmbPressurePa === 0 && !thermalEnabled && !pressureEnabled) ? 101325.0 : Math.max(0.0, rawAmbPressurePa))
    : 101325.0;
  const ambientAirRhoKgM3 = ambientAirEnabled && ambientPressurePa > 0
    ? Math.max(0.0, Math.min(20.0, ambientPressurePa / (287.05 * Math.max(50.0, ambientTempK))))
    : 0.0;
  const rawRh = Number(env?.relativeHumidity ?? sseOpts.ambientHumidity ?? (Number.isFinite(Number(env?.humidityPercent)) ? Number(env.humidityPercent) / 100 : NaN));
  const ambientHumidity = ambientAirEnabled && Number.isFinite(rawRh) ? Math.max(0, Math.min(1, rawRh)) : 0.0;
  const rawNuclei = Number(env?.nucleiPerCm3 ?? sseOpts.nucleiPerCm3);
  const ambientNucleiNorm = ambientAirEnabled && Number.isFinite(rawNuclei) && rawNuclei > 0
    ? Math.max(0, Math.min(2.0, rawNuclei / 500.0))
    : (ambientAirEnabled ? 0.5 : 0.0);
  const radiationEnabled = thermalEnabled
    && (sseOpts.enableRadiation !== false)
    && (lawGroups?.radiation !== false);
  const mechEnabled = (sseOpts.enableMechanics !== false)
    && (lawGroups?.mechanics !== false);
  const thermalExpansionEnabled = thermalEnabled && eosEnabled && pressureEnabled;
  const lawFlagsMask = (
    0x80000000
    | (thermalEnabled ? 1 : 0)
    | (viscosityEnabled ? 2 : 0)
    | (surfaceTensionEnabled ? 4 : 0)
    | (cohesiveFractureEnabled ? 8 : 0)
    | (ambientAirEnabled ? 16 : 0)
    | (thermalExpansionEnabled ? 32 : 0)
    | (eosEnabled ? 64 : 0)
    | (pressureEnabled ? 128 : 0)
    | (radiationEnabled ? 256 : 0)
    | (mechEnabled ? 512 : 0)
  ) >>> 0;
  return {
    thermalEnabled,
    viscosityEnabled,
    surfaceTensionEnabled,
    cohesiveFractureEnabled,
    reactionsEnabled,
    eosEnabled,
    pressureEnabled,
    radiationEnabled,
    mechEnabled,
    ambientAirEnabled,
    ambientTempK,
    ambientPressurePa,
    ambientAirRhoKgM3,
    ambientHumidity,
    ambientNucleiNorm,
    ambientRadiationEnabled: radiationEnabled ? 1.0 : 0.0,
    lawFlagsMask
  };
}

function resolveGate12BundleForArgs(args, sseOpts, lawEnv) {
  if (sseOpts.gate12Bundle && sseOpts.gate12Bundle.materialBankFloat32) {
    return sseOpts.gate12Bundle;
  }
  const hasStudioTables = Boolean(
    args.mechanicsMaterialTable?.metadata?.length
    || args.thermalMaterialTable?.metadata?.length
    || (Array.isArray(sseOpts.materialKeys) && sseOpts.materialKeys.length > 0)
  );
  const enableReactions = Boolean(lawEnv.reactionsEnabled);
  if (hasStudioTables) {
    return buildSse1Gate12Bundle({
      materialKeys: sseOpts.materialKeys || null,
      mechanicsMaterialTable: args.mechanicsMaterialTable || null,
      thermalMaterialTable: args.thermalMaterialTable || null,
      enableReactions,
      refTempK: lawEnv.ambientTempK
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

  const lawEnv = resolveLawEnvelopeForArgs(args, sseOpts);
  const gate12Bundle = resolveGate12BundleForArgs(args, sseOpts, lawEnv);
  const mpmGrid = buildGridSpecFromArgs(args);
  const wallBoundary = resolveWallBoundaryForArgs(args, sseOpts, mpmGrid);
  const dt = Number.isFinite(Number(args.dt)) && Number(args.dt) >= 0
    ? Number(args.dt)
    : (1 / 240);
  const readbackMode = args.readbackMode || 'no-full-readback';
  const gravityVec = Array.isArray(args.gravityMPerS2) && args.gravityMPerS2.length >= 3
    ? [
      Number.isFinite(Number(args.gravityMPerS2[0])) ? Number(args.gravityMPerS2[0]) : 0.0,
      Number.isFinite(Number(args.gravityMPerS2[1])) ? Number(args.gravityMPerS2[1]) : -9.81,
      Number.isFinite(Number(args.gravityMPerS2[2])) ? Number(args.gravityMPerS2[2]) : 0.0
    ]
    : [
      0.0,
      Number.isFinite(Number(sseOpts.gravityY)) ? Number(sseOpts.gravityY) : -9.81,
      0.0
    ];
  const gravityY = gravityVec[1];
  // First-principles acoustic-hydrostatic Mach CFL internal substepping:
  // Explicit MLS-MPM caps numerical sound speed at c_s = 0.29 * dx / dt_sub. When a caller
  // requests a large implicit-sized timestep (e.g. dt = 8 ms on a 6 m tank where gravity-wave
  // speed v_grav = sqrt(g * H/2) = 5.4 m/s approaches c_s = 7.25 m/s, Ma = 0.75), subdivide
  // internally inside the SAME single GPUCommandEncoder & queue.submit() so Ma <= 0.22
  // (keeping hydrostatic compression < 4%) while preserving logical stepCount & simTimeS!
  const domainHeightM = Array.isArray(args.boxDimsM) && Number(args.boxDimsM[1]) > 0
    ? Number(args.boxDimsM[1])
    : (mpmGrid.ny * mpmGrid.dy);
  const gMag = Math.hypot(gravityVec[0], gravityVec[1], gravityVec[2]);
  const vGrav = Math.sqrt(gMag * 0.5 * Math.max(mpmGrid.dy, domainHeightM));
  const dxMin = Math.min(mpmGrid.dx, mpmGrid.dy, mpmGrid.dz);
  const cSoundAtDt = dt > 0 ? (0.29 * dxMin / Math.max(1e-6, dt)) : Infinity;
  const explicitSubstepsOverride = Number.isFinite(Number(sseOpts.internalSubstepsPerStep)) && Number(sseOpts.internalSubstepsPerStep) >= 1
    ? Math.max(1, Math.min(8, Math.trunc(Number(sseOpts.internalSubstepsPerStep))))
    : null;
  const internalSubstepsPerStep = explicitSubstepsOverride ?? (
    (lawEnv.mechEnabled && lawEnv.eosEnabled && dt > 0 && vGrav > 1.0 && cSoundAtDt < 3.5 * vGrav)
      ? Math.max(1, Math.min(8, Math.ceil((4.5 * vGrav) / Math.max(1e-6, cSoundAtDt))))
      : 1
  );
  const effectiveSubDt = dt / internalSubstepsPerStep;
  const maxLogicalStepsPerChunk = Math.max(1, Math.floor(MAX_SSE1_SUBSTEPS_PER_ENCODE / internalSubstepsPerStep));
  const ambientTempK = lawEnv.ambientTempK;
  const ambientPressurePa = lawEnv.ambientPressurePa;
  const ambientAirRhoKgM3 = lawEnv.ambientAirRhoKgM3;
  const ambientHumidity = lawEnv.ambientHumidity;
  const ambientNucleiNorm = lawEnv.ambientNucleiNorm;
  // When enclosed by active 6-face thermal walls, wall-to-particle radiation in
  // sse1Gate2ReactionGpu handles radiative boundary exchange (avoid double-counting
  // free-space cooling to 293 K through solid container walls!).
  const ambientRadiationEnabled = (wallBoundary?.exchangeEnabled === true && sseOpts.ambientRadiationEnabled === undefined)
    ? false
    : Boolean(lawEnv.ambientRadiationEnabled);
  const lawFlagsMask = lawEnv.lawFlagsMask;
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
  let dispersedOpticsStage = null;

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
  const hasLiveSourceDispersedOptics = Boolean(
    sourceSphUpload?.dispersedMediumOptics
    && sphDispersedMediumOpticsMatchesParticleUpload(sourceSphUpload)
  );
  const resolvedDispersedSeedRows =
    args.dispersedMediumOpticsSeedRows?.rows
    ?? args.dispersedMediumOpticsSeedRows
    ?? null;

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
      apF32[6] = ambientPressurePa;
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
        gravityVec,
        hasMpm: true
      };

      const op = createCanonicalEshkolMpmOperator(world, {
        mode: 'sse1',
        wgslSource,
        substeps: Math.min(MAX_SSE1_SUBSTEPS_PER_ENCODE, stepCount * internalSubstepsPerStep),
        precision,
        repWeight: Number(sseOpts.repWeight) || 1.0,
        preloadedSoa: true,
        syncAosEachStep: false,
        enableSparseBrickAtlas: sseOpts.enableSparseBrickAtlas !== false,
        ambientTempK,
        ambientPressurePa,
        ambientAirRhoKgM3,
        ambientHumidity,
        ambientNucleiNorm,
        ambientRadiationEnabled,
        gravityVec,
        lawFlagsMask,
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
          ambientPressurePa,
          reactionRateScale: Number(sseOpts.reactionRateScale) || 1.0,
          maxGasPressurePa: Number(sseOpts.maxGasPressurePa) || 5.0e6,
          wallBoundary
        })
        : null;

      arena = {
        disposed: false,
        world,
        op,
        gate2Op,
        pSoaBuf,
        ssDirBuf,
        unifiedMetaBuf,
        adapterParamsBuf,
        adapterParamsSyncBuf,
        materialCount,
        defaultCpJKgK: apF32[4],
        defaultRadiusM: apF32[5],
        lastAmbientPressurePa: ambientPressurePa,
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
    const chunkSchedule = [];
    if (hasPostFluidChunk) {
      // Strict 1:1 lockstep interleaved fluid <-> rigid coupling by default so rigid bodies
      // never double-step against frozen fluid positions inside a single chunk.
      const requestedChunk = Math.max(
        1,
        Math.min(stepCount, maxLogicalStepsPerChunk, Math.trunc(Number(sseOpts.solidCouplingChunkSubsteps) || 1))
      );
      let chunkSteps = 1;
      for (let d = requestedChunk; d >= 1; d -= 1) {
        if (stepCount % d === 0) {
          chunkSteps = d;
          break;
        }
      }
      const nC = Math.max(1, Math.trunc(stepCount / chunkSteps));
      for (let c = 0; c < nC; c += 1) chunkSchedule.push(chunkSteps);
    } else if (stepCount <= maxLogicalStepsPerChunk) {
      chunkSchedule.push(stepCount);
    } else {
      let rem = stepCount;
      while (rem > 0) {
        const take = Math.min(maxLogicalStepsPerChunk, rem);
        chunkSchedule.push(take);
        rem -= take;
      }
    }
    const numChunks = chunkSchedule.length;
    const uniformChunkSize = chunkSchedule.every((s) => s === chunkSchedule[0]);

    if (arena.lastAmbientPressurePa !== ambientPressurePa) {
      const apUp = new ArrayBuffer(32);
      const apU = new Uint32Array(apUp);
      const apF = new Float32Array(apUp);
      apU[0] = particleCount;
      apU[1] = arena.materialCount;
      apU[2] = 0;
      apU[3] = 0;
      apF[4] = arena.defaultCpJKgK;
      apF[5] = arena.defaultRadiusM;
      apF[6] = ambientPressurePa;
      apF[7] = 0;
      device.queue.writeBuffer(arena.adapterParamsBuf, 0, apUp);
      apU[2] = 1;
      device.queue.writeBuffer(arena.adapterParamsSyncBuf, 0, apUp);
      arena.lastAmbientPressurePa = ambientPressurePa;
    }

    // Update dynamic per-burst operator params when reusing a cached arena
    arena.world.gravityY = gravityY;
    arena.world.gravityVec = gravityVec;
    arena.op.setParams({
      substeps: chunkSchedule[0] * internalSubstepsPerStep,
      repWeight: Number(sseOpts.repWeight) || 1.0,
      ambientTempK,
      ambientPressurePa,
      ambientAirRhoKgM3,
      ambientHumidity,
      ambientNucleiNorm,
      ambientRadiationEnabled,
      gravityVec,
      lawFlagsMask,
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
      arena.gate2Op.prepareSubstep(effectiveSubDt, wallBoundary, {
        ambientPressurePa,
        ambientTempK,
        ambientHumidity,
        ambientAirEnabled: lawEnv.ambientAirEnabled,
        thermalEnabled: lawEnv.thermalEnabled,
        reactionsEnabled: lawEnv.reactionsEnabled,
        pressureEnabled: lawEnv.pressureEnabled,
        mechEnabled: lawEnv.mechEnabled,
        radiationEnabled: lawEnv.radiationEnabled,
        gravityVec
      });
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

    // ONE GPUCommandEncoder & ONE queue.submit() whenever chunks share uniform size (all stepCount <= 64
    // and divisible > 64 bursts); non-divisible > 64 remainder chunks submit cleanly in sequence.
    if (uniformChunkSize) {
      const encoder = device.createCommandEncoder({ label: 'ulg2-studio-sse1-resident-encoder' });
      for (let c = 0; c < numChunks; c += 1) {
        const thisChunkSteps = chunkSchedule[c];
        const isLastChunk = c === numChunks - 1;
        const activePackBg = c === 0 ? packBg : chunkRepackBg;
        const doUnpack = isLastChunk || hasPostFluidChunk;
        arena.op.encode(encoder, arena.world, dt * thisChunkSteps, {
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
          postBurstHook: doUnpack
            ? (pass) => {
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
            : null
        });

        if (hasPostFluidChunk) {
          args.onPostFluidChunk({
            encoder,
            stepCount: thisChunkSteps,
            dtSeconds: dt,
            chunkIndex: c,
            totalChunks: numChunks,
            skipPrepareWrite: c > 0,
            stateBuffer: nextStateBuffer,
            thermoBuffer: nextThermoBuffer || sourceSphUpload.thermoBuffer,
            mechanicsBuffer: nextMechanicsBuffer,
            particleCount,
            ssDirBuf: arena.ssDirBuf,
            mpmGrid
          });
        }
      }
      if (arena.gate2Op && readPolytopeAudit) {
        auditReadbackFn = arena.gate2Op.scheduleAuditReadback(encoder);
      }
      if (
        !hasLiveSourceDispersedOptics
        && phaseCarrierPlan?.phaseLaneCount === 4
        && nextThermoBuffer
        && sourceSphUpload.identityBuffer
        && typeof sourceSphUpload.identityRevision === 'string'
        && sourceSphUpload.identityRevision.length > 0
        && args.dispersedMediumOpticalClosureTable
        && resolvedDispersedSeedRows
      ) {
        dispersedOpticsStage = createSphDispersedMediumOpticsProducerWebGpuEncoderStage({
          device,
          phaseCarrierPlan,
          particleCount,
          particleLineage: {
            particleCount,
            topologyEpoch: terminalLineage.topologyEpoch,
            identityRevision: sourceSphUpload.identityRevision,
            identityBuffer: sourceSphUpload.identityBuffer
          },
          preTransferStateBuffer: sourceSphUpload.stateBuffer,
          preTransferThermoBuffer: sourceSphUpload.thermoBuffer,
          postTransferStateBuffer: nextStateBuffer,
          postTransferThermoBuffer: nextThermoBuffer,
          priorOptics: null,
          seedOpticsRows: resolvedDispersedSeedRows,
          opticalClosureTable: args.dispersedMediumOpticalClosureTable,
          opticalClosureGpuTable: args.dispersedMediumOpticalClosureGpuTable ?? null,
          label: 'ulg2-studio-sse1-dispersed-medium-optics'
        });
        dispersedOpticsStage.encode(encoder);
      }
      device.queue.submit([encoder.finish()]);
      if (dispersedOpticsStage) {
        dispersedOpticsStage.markSubmittedWork({
          commandSubmissionCount: 1,
          owningCommandSubmissionOrdinal: 1,
          submittedStepCount: stepCount
        });
      }
    } else {
      for (let c = 0; c < numChunks; c += 1) {
        const thisChunkSteps = chunkSchedule[c];
        const isLastChunk = c === numChunks - 1;
        const activePackBg = c === 0 ? packBg : chunkRepackBg;
        const doUnpack = isLastChunk || hasPostFluidChunk;
        arena.op.setParams({ substeps: thisChunkSteps * internalSubstepsPerStep });
        const encoder = device.createCommandEncoder({ label: `ulg2-studio-sse1-chunk-${c}` });
        arena.op.encode(encoder, arena.world, dt * thisChunkSteps, {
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
          postBurstHook: doUnpack
            ? (pass) => {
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
            : null
        });
        if (hasPostFluidChunk) {
          args.onPostFluidChunk({
            encoder,
            stepCount: thisChunkSteps,
            dtSeconds: dt,
            chunkIndex: c,
            totalChunks: numChunks,
            skipPrepareWrite: c > 0,
            stateBuffer: nextStateBuffer,
            thermoBuffer: nextThermoBuffer || sourceSphUpload.thermoBuffer,
            mechanicsBuffer: nextMechanicsBuffer,
            particleCount,
            ssDirBuf: arena.ssDirBuf,
            mpmGrid
          });
        }
        if (isLastChunk && arena.gate2Op && readPolytopeAudit) {
          auditReadbackFn = arena.gate2Op.scheduleAuditReadback(encoder);
        }
        if (
          isLastChunk
          && !hasLiveSourceDispersedOptics
          && phaseCarrierPlan?.phaseLaneCount === 4
          && nextThermoBuffer
          && sourceSphUpload.identityBuffer
          && typeof sourceSphUpload.identityRevision === 'string'
          && sourceSphUpload.identityRevision.length > 0
          && args.dispersedMediumOpticalClosureTable
          && resolvedDispersedSeedRows
        ) {
          dispersedOpticsStage = createSphDispersedMediumOpticsProducerWebGpuEncoderStage({
            device,
            phaseCarrierPlan,
            particleCount,
            particleLineage: {
              particleCount,
              topologyEpoch: terminalLineage.topologyEpoch,
              identityRevision: sourceSphUpload.identityRevision,
              identityBuffer: sourceSphUpload.identityBuffer
            },
            preTransferStateBuffer: sourceSphUpload.stateBuffer,
            preTransferThermoBuffer: sourceSphUpload.thermoBuffer,
            postTransferStateBuffer: nextStateBuffer,
            postTransferThermoBuffer: nextThermoBuffer,
            priorOptics: null,
            seedOpticsRows: resolvedDispersedSeedRows,
            opticalClosureTable: args.dispersedMediumOpticalClosureTable,
            opticalClosureGpuTable: args.dispersedMediumOpticalClosureGpuTable ?? null,
            label: 'ulg2-studio-sse1-dispersed-medium-optics'
          });
          dispersedOpticsStage.encode(encoder);
        }
        device.queue.submit([encoder.finish()]);
        if (isLastChunk && dispersedOpticsStage) {
          dispersedOpticsStage.markSubmittedWork({
            commandSubmissionCount: numChunks,
            owningCommandSubmissionOrdinal: numChunks,
            submittedStepCount: stepCount
          });
        }
      }
    }
    submitWallMs = performance.now() - t0;

    arena.lastNextStateBuffer = nextStateBuffer;
    arena.lastNextThermoBuffer = nextThermoBuffer || sourceSphUpload.thermoBuffer;
    arena.needsSolidRepack = hasPostFluidChunk || sseOpts.hasNuclearSources === true || args.hasNuclearSources === true;
  } catch (err) {
    try { dispersedOpticsStage?.cleanupConstructionFailure?.(); } catch { /* noop */ }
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
      try { dispersedOpticsStage?.cleanupSubmittedWork?.(); } catch { /* noop */ }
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
    } else if (!persistResidentArena || dispersedOpticsStage) {
      device.queue.onSubmittedWorkDone().then(cleanup, cleanup);
    }
  }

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
    ownsStateBuffer: true,
    thermoBuffer: nextThermoBuffer || sourceSphUpload.thermoBuffer,
    ownsThermoBuffer: Boolean(nextThermoBuffer),
    identityBuffer: sourceSphUpload.identityBuffer,
    ownsIdentityBuffer: false,
    ...(deferIdentityTransfer
      ? {
        identityOwnership: 'deferred-source-to-continuation-transfer'
      }
      : {}),
    ...(sourceSphUpload.materialPropertyBankWarmInputBuffer
      ? { ownsMaterialPropertyBankWarmInputBuffer: false }
      : {}),
    ...(sourceSphUpload.materialPropertyBankParticleSizeBuffer
      ? { ownsMaterialPropertyBankParticleSizeBuffer: false }
      : {}),
    ...(phaseCarrierPlan ? { phaseCarrierPlan } : {})
  };
  delete nextSphUpload.exactMassInventory;
  delete nextSphUpload.exactMassInventoryRange;
  delete nextSphUpload.exactMassBuffer;
  delete nextSphUpload.exactMassLedger;
  delete nextSphUpload.exactEnergyRows;
  if (dispersedOpticsStage) {
    delete nextSphUpload.dispersedMediumOptics;
    delete nextSphUpload.ownsDispersedMediumOpticsBuffer;
    delete nextSphUpload.dispersedMediumOpticsBuffer;
    delete nextSphUpload.dispersedMediumOpticsAuthority;
    delete nextSphUpload.dispersedMediumOpticsRowCount;
    delete nextSphUpload.dispersedMediumOpticsRowStrideFloats;
    delete nextSphUpload.dispersedMediumOpticsBufferByteLength;
    delete nextSphUpload.dispersedMediumOpticsSidecar;
    ensureSphGpuParticleBufferSetBorrowLifecycle(nextSphUpload);
    const producerClaim = issueSphDispersedMediumOpticsProducerAdoptionClaim(dispersedOpticsStage.result);
    adoptSphGpuParticleDispersedMediumOpticsSidecar(
      device,
      producerClaim,
      dispersedOpticsStage.outputBuffer,
      { sourceSphUpload: nextSphUpload }
    );
  } else if (hasLiveSourceDispersedOptics) {
    nextSphUpload.dispersedMediumOptics = sourceSphUpload.dispersedMediumOptics;
    nextSphUpload.dispersedMediumOpticsAuthority = sourceSphUpload.dispersedMediumOpticsAuthority;
    nextSphUpload.dispersedMediumOpticsBuffer = sourceSphUpload.dispersedMediumOpticsBuffer;
    nextSphUpload.dispersedMediumOpticsRowCount = sourceSphUpload.dispersedMediumOpticsRowCount;
    nextSphUpload.dispersedMediumOpticsRowStrideFloats = sourceSphUpload.dispersedMediumOpticsRowStrideFloats;
    nextSphUpload.dispersedMediumOpticsBufferByteLength = sourceSphUpload.dispersedMediumOpticsBufferByteLength;
    nextSphUpload.ownsDispersedMediumOpticsBuffer = false;
    delete nextSphUpload.dispersedMediumOpticsSidecar;
    ensureSphGpuParticleBufferSetBorrowLifecycle(nextSphUpload);
    if (!deferIdentityTransfer) {
      transferTopologyStableSphDispersedMediumOpticsOwnership({
        sourceSphUpload,
        targetSphUpload: nextSphUpload
      });
    }
  } else {
    delete nextSphUpload.dispersedMediumOptics;
    delete nextSphUpload.ownsDispersedMediumOpticsBuffer;
    delete nextSphUpload.dispersedMediumOpticsBuffer;
    delete nextSphUpload.dispersedMediumOpticsAuthority;
    delete nextSphUpload.dispersedMediumOpticsRowCount;
    delete nextSphUpload.dispersedMediumOpticsRowStrideFloats;
    delete nextSphUpload.dispersedMediumOpticsBufferByteLength;
    delete nextSphUpload.dispersedMediumOpticsSidecar;
    ensureSphGpuParticleBufferSetBorrowLifecycle(nextSphUpload);
  }
  const nextMlsUpload = {
    ...sourceMlsUpload,
    ...terminalLineage,
    time: nextSimTimeS,
    mechanicsBuffer: nextMechanicsBuffer,
    ownsMechanicsBuffer: true,
    ...(sourceMlsUpload.materialPropertyBankWarmInputBuffer
      ? { ownsMaterialPropertyBankWarmInputBuffer: false }
      : {}),
    ...(sourceMlsUpload.materialPropertyBankParticleSizeBuffer
      ? { ownsMaterialPropertyBankParticleSizeBuffer: false }
      : {}),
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
    acousticSubstepsPerStep: internalSubstepsPerStep,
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

  const readbackTelemetry = createGpuReadbackTelemetry({
    scope: 'eshkol-sse1-fused-resident-steps',
    mapAsyncCount: readPolytopeAudit ? 1 : 0,
    readbackBytes: readPolytopeAudit ? 96 : 0,
    hostQueueFenceCount: 0,
    finalDiagnosticMapAsyncCount: readPolytopeAudit ? 1 : 0,
    finalDiagnosticReadbackBytes: readPolytopeAudit ? 96 : 0,
    complete: true
  });

  const finalStep = {
    backend: 'eshkol-sse1',
    engineBackend: 'eshkol-sse1',
    stepCount,
    nextSphParticleState,
    nextMlsMpmParticleState,
    nextParticleUploads,
    nextParticleBufferMode: 'resident-gpu-only',
    readbackMode,
    fullParticleReadbackPerformed: false,
    fullParticleReadbackFree: true,
    residentContinuationReady: true,
    continuationAvailable: true,
    ...readbackTelemetry,
    mapAsyncCount: readPolytopeAudit ? 1 : 0,
    readbackBytes: readPolytopeAudit ? 96 : 0,
    hostQueueFenceCount: 0,
    submitWallMs,
    fusedResidentSequence,
    ...(dispersedOpticsStage ? { dispersedMediumOpticsProducerStep: dispersedOpticsStage.result } : {}),
    ...(polytopeAuditReceipt ? { polytopeAuditReceipt } : {}),
    ...(sseOpts.retainOperator ? { eshkolSse1Operator: arena.op, sparseBrickDescriptor } : {})
  };

  if (dispersedOpticsStage && deferIdentityTransfer) {
    registerFreshDispersedMediumOpticsReplacement({
      finalStep,
      sourceSphUpload,
      targetSphUpload: nextSphUpload,
      sourceOptics: null,
      intermediateUploads: [],
      sourceFamilyTransitions: []
    });
    finalStep.dispersedMediumOpticsReplacementStatus =
      'fresh-dispersed-medium-optics-pending-outer-acceptance';
  }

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
    continuationAvailable: true,
    ...readbackTelemetry,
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
