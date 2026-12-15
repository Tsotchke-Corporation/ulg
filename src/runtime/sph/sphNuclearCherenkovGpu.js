/**
 * GPU-Native Phase 8 Nuclear Decay Thermal Deposition & 3D World-Space
 * Dielectric Volumetric Frank-Tamm Cherenkov Radiation Runtime.
 *
 * Strictly Star Spec aligned:
 *  - ZERO overhead when dormant (`sources.length === 0`: 0 buffers, 0 compute passes, 0 draws).
 *  - ZERO material-name hardcoding: dielectric refractive index n is read directly
 *    from ULG's GPU `optical_records` table for ANY transparent dielectric surface
 *    (`metalness < 0.1`, `transmission > 0.01`, `ior > 1.000001`).
 *  - ZERO screen-space overlays: Cherenkov volumetric emission is ray-integrated in
 *    true 3D world space along the refracted ray chord inside the surrounding
 *    transparent dielectric around LIVE GPU-reduced radioactive particle centroids.
 *  - Opaque conductors (like solid Co-60 metal) never glow blue; only the
 *    irradiated transparent dielectric volume where beta > 1 / n emits light.
 *  - Decay heat is deposited directly on GPU into `state_rows[i].specificInternalEnergyJPerKg`
 *    (and updates ULG's exact `2^-149` energy ledger when bound).
 */

import {
  computeBufferBinding,
  createCachedExplicitBindGroup,
  createCachedExplicitComputePipeline,
  unwrapWebGpuCacheDevice
} from '../webgpuComputeLayout.js';
import { createSphExactMassWgsl } from './sphExactMassWgsl.js';
import { createSphExactLedgerWgsl } from './sphExactLedgerWgsl.js';
import {
  SPH_EXACT_THERMAL_ENERGY_CONTROL_WORDS,
  SPH_EXACT_THERMAL_ENERGY_ERROR,
  SPH_EXACT_THERMAL_ENERGY_FORMAT,
  SPH_EXACT_THERMAL_ENERGY_STATUS_MECHANICS_HEAT,
  SPH_EXACT_THERMAL_ENERGY_WORDS,
  sphExactMechanicsHeatPacketWgsl
} from './sphExactThermalEnergyWgsl.js';
import {
  ULG_NATIVE_REFRACTION_TRANSPORT_WGSL
} from '../../visualization/nativeRefractionTransportWgsl.js';
import {
  ISOSURFACE_MOTION_WGSL
} from '../../visualization/isosurfaceMotionWgsl.js';
import {
  WORKER_NATIVE_SURFACE_UNIFORM_BYTES
} from '../../services/workerOwnedNativeSurfaceMaterial.js';
import {
  WORKER_NATIVE_SURFACE_MOTION_UNIFORM_BYTES
} from '../../visualization/workerNativeSurfaceMotionWgsl.js';
import {
  NUCLEAR_DECAY_CHANNELS,
  deriveNuclearDecayChain,
  evaluateCherenkovClosure,
  resolveNuclearDecayChannel,
  stepIsotopeInventoryLedger
} from '../material/nuclearCherenkovClosure.js';

export const SPH_NUCLEAR_CHERENKOV_GPU_SCHEMA =
  'peercompute.ulg.sph-nuclear-cherenkov-gpu.v1';

export const SPH_NUCLEAR_CHERENKOV_MAX_SOURCES = 16;
const MEV_TO_JOULE = 1.602176634e-13;
const GPU_BUFFER_USAGE = Object.freeze({
  COPY_SRC: globalThis.GPUBufferUsage?.COPY_SRC ?? 0x04,
  COPY_DST: globalThis.GPUBufferUsage?.COPY_DST ?? 0x08,
  UNIFORM: globalThis.GPUBufferUsage?.UNIFORM ?? 0x40,
  STORAGE: globalThis.GPUBufferUsage?.STORAGE ?? 0x80
});
const SHADER_STAGE = Object.freeze({
  VERTEX: globalThis.GPUShaderStage?.VERTEX ?? 0x01,
  FRAGMENT: globalThis.GPUShaderStage?.FRAGMENT ?? 0x02,
  COMPUTE: globalThis.GPUShaderStage?.COMPUTE ?? 0x04
});

// Layout of `cherenkov_sources` GPU storage buffer:
//   vec4[0]: [source_count_f32, n_650, n_550, n_450]
//   for s in 0..15:
//     vec4[1 + s * 2]: [center_x_m, center_y_m, center_z_m, radius_m]
//     vec4[2 + s * 2]: [beta, attenuation_range_m, radiance_scale, active_flag]
const CHERENKOV_SOURCES_VEC4_COUNT = 1 + SPH_NUCLEAR_CHERENKOV_MAX_SOURCES * 2;
const CHERENKOV_SOURCES_BYTES = CHERENKOV_SOURCES_VEC4_COUNT * 16;

// Layout of `source_specs` input storage buffer (per source: 3 vec4s = 48 bytes):
//   vec4[s * 3 + 0]: [domain_id_f32, delta_specific_energy_j_per_kg, fallback_radius_m, beta]
//   vec4[s * 3 + 1]: [attenuation_range_m, radiance_scale, active_flag, rigid_body_index_or_neg1]
//   vec4[s * 3 + 2]: [nonlocal_dose_prefactor_jm2_per_kg, nonlocal_energy_j, 0.0, 0.0]
const SOURCE_SPECS_FLOATS_PER_SOURCE = 12;
const SOURCE_SPECS_BYTES = SPH_NUCLEAR_CHERENKOV_MAX_SOURCES * SOURCE_SPECS_FLOATS_PER_SOURCE * 4;

// Layout of `centroid_accum` atomic<u32> buffer (per source: 6 atomic<u32>):
//   [mass_f32_bits, mx_f32_bits, my_f32_bits, mz_f32_bits, overflow_flag_u32, particle_count_u32]
//   IEEE-754 +0.0 == 0u, accumulated via workgroup SRAM reduction + atomic f32 CAS
//   (scale-invariant across 10^-35..10^+35 kg and arbitrary 3D translations; zero i32 wraparound).
const CENTROID_ACCUM_BYTES = SPH_NUCLEAR_CHERENKOV_MAX_SOURCES * 6 * 4;

// Exact 2^-149 signed energy ledger format for bit-exact U/S synchronization
const EXACT_ENERGY_FORMAT = SPH_EXACT_THERMAL_ENERGY_FORMAT;
const EXACT_ENERGY_WORDS = SPH_EXACT_THERMAL_ENERGY_WORDS;
const EXACT_ENERGY_CONTROL_WORDS = SPH_EXACT_THERMAL_ENERGY_CONTROL_WORDS;

export const sphNuclearDecayAndCentroidWgsl = /* wgsl */ `
${createSphExactMassWgsl(EXACT_ENERGY_FORMAT)}
${createSphExactLedgerWgsl(EXACT_ENERGY_FORMAT)}
${sphExactMechanicsHeatPacketWgsl()}

struct NuclearTickParams {
  particle_count: u32,
  source_count: u32,
  apply_thermal_heat: u32,
  exact_energy_enabled: u32,
  rigid_body_count: u32,
  n_650: f32,
  n_550: f32,
  n_450: f32,
};

struct SourceSpec {
  meta0: vec4<f32>, // [domain_id, delta_u_j_per_kg, fallback_radius_m, beta]
  meta1: vec4<f32>, // [attenuation_range_m, radiance_scale, active_flag, rigid_body_index_or_neg1]
  meta2: vec4<f32>, // [nonlocal_dose_prefactor_jm2_per_kg, nonlocal_energy_j, 0, 0]
};

@group(0) @binding(0) var<uniform> params: NuclearTickParams;
@group(0) @binding(1) var<storage, read> source_specs: array<SourceSpec>;
@group(0) @binding(2) var<storage, read_write> state_rows: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> identity_rows: array<u32>;
@group(0) @binding(4) var<storage, read_write> centroid_accum: array<atomic<u32>>;
@group(0) @binding(5) var<storage, read_write> cherenkov_sources: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read_write> exact_energy_rows: array<atomic<u32>>;
@group(0) @binding(7) var<storage, read> rigid_frames: array<vec4<f32>>;

var<workgroup> wg_src_idx: array<u32, 64>;
var<workgroup> wg_mom_mass: array<vec4<f32>, 64>;

fn snc_finite_f32(v: f32) -> bool {
  return (v == v) && (abs(v) <= 3.4028234e38);
}

fn snc_finite_vec3(v: vec3<f32>) -> bool {
  return snc_finite_f32(v.x) && snc_finite_f32(v.y) && snc_finite_f32(v.z);
}

fn snc_atomic_add_f32(slot: u32, overflow_slot: u32, delta: f32) {
  if (!snc_finite_f32(delta)) {
    atomicOr(&centroid_accum[overflow_slot], 1u);
    return;
  }
  if (delta == 0.0) { return; }
  var old_bits = atomicLoad(&centroid_accum[slot]);
  loop {
    let old_val = bitcast<f32>(old_bits);
    let next_val = old_val + delta;
    if (!snc_finite_f32(next_val)) {
      atomicOr(&centroid_accum[overflow_slot], 1u);
      break;
    }
    let next_bits = bitcast<u32>(next_val);
    let res = atomicCompareExchangeWeak(&centroid_accum[slot], old_bits, next_bits);
    if (res.exchanged) { break; }
    old_bits = res.old_value;
  }
}

@compute @workgroup_size(16)
fn snc_clear(@builtin(global_invocation_id) gid: vec3<u32>) {
  let s = gid.x;
  if (s >= ${SPH_NUCLEAR_CHERENKOV_MAX_SOURCES}u) { return; }
  let base = s * 6u;
  atomicStore(&centroid_accum[base + 0u], 0u);
  atomicStore(&centroid_accum[base + 1u], 0u);
  atomicStore(&centroid_accum[base + 2u], 0u);
  atomicStore(&centroid_accum[base + 3u], 0u);
  atomicStore(&centroid_accum[base + 4u], 0u);
  atomicStore(&centroid_accum[base + 5u], 0u);
  if (s == 0u) {
    cherenkov_sources[0u] = vec4<f32>(f32(params.source_count), params.n_650, params.n_550, params.n_450);
  }
}

fn snc_energy_load(word: u32) -> ExactMass {
  var value: ExactMass;
  for (var w = 0u; w < EM_WORDS; w = w + 1u) {
    value.words[w] = atomicLoad(&exact_energy_rows[word + w]);
  }
  return value;
}

fn snc_energy_store(word: u32, value: ExactMass) {
  for (var w = 0u; w < EM_WORDS; w = w + 1u) {
    atomicStore(&exact_energy_rows[word + w], value.words[w]);
  }
}

@compute @workgroup_size(64)
fn snc_deposit_and_reduce(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid_v: vec3<u32>
) {
  let idx = gid.x;
  let lid = lid_v.x;
  let scount = min(params.source_count, ${SPH_NUCLEAR_CHERENKOV_MAX_SOURCES}u);

  var my_src = 0xffffffffu;
  var my_mom_mass = vec4<f32>(0.0);

  if (
    idx < params.particle_count
    && idx < arrayLength(&identity_rows)
    && (idx * 2u + 1u) < arrayLength(&state_rows)
  ) {
    let pos_mass = state_rows[idx * 2u];
    let m = pos_mass.w;
    let domain_id = identity_rows[idx];
    if (domain_id != 0u && snc_finite_f32(m) && m > 0.0) {
      for (var s = 0u; s < scount; s = s + 1u) {
        let spec = source_specs[s];
        let domain_f = spec.meta0.x;
        if (!snc_finite_f32(domain_f) || domain_f < 0.5 || domain_f > 4294967040.0) { continue; }
        let src_domain = u32(round(domain_f));
        if (domain_id != src_domain) { continue; }

        // 1. Deposit exact nuclear decay specific internal energy directly into GPU particle state
        let delta_u = spec.meta0.y;
        if ((params.apply_thermal_heat & 1u) != 0u && snc_finite_f32(delta_u) && delta_u > 0.0) {
          var vel_u = state_rows[idx * 2u + 1u];
          if (params.exact_energy_enabled != 0u) {
            // Keep exact 2^-149 energy ledger (both U and S source limbs) bit-invariant:
            // reconcile any prior unbooked mechanics/phase heat packet first, then add exact_du
            // to both U and S. Fail closed (never mutate state_rows out of sync) on any ledger error.
            let required_words = 2u * params.particle_count * EM_WORDS;
            let ctrl_word = required_words;
            let has_ledger_capacity = arrayLength(&exact_energy_rows) >= (required_words + ${EXACT_ENERGY_CONTROL_WORDS}u);
            let du_extensive = m * delta_u;
            if (has_ledger_capacity && snc_finite_f32(du_extensive) && snc_finite_f32(vel_u.w)) {
              let u_word = idx * EM_WORDS;
              let s_word = params.particle_count * EM_WORDS + u_word;
              let ledger_u = snc_energy_load(u_word);
              let ledger_s = snc_energy_load(s_word);
              let heat = mechanics_heat_packet(ledger_u, m, vel_u.w);
              let exact_du = el_from_f32_bits(bitcast<u32>(du_extensive));
              let with_heat_u = el_add(ledger_u, heat.value);
              let with_heat_s = el_add(ledger_s, heat.value);
              let sum_u = el_add(with_heat_u.value, exact_du.value);
              let sum_s = el_add(with_heat_s.value, exact_du.value);
              let proj = el_project_f32_bits(sum_u.value);
              let projected_u = bitcast<f32>(proj.bits) / m;
              let err = heat.error | exact_du.error | with_heat_u.error | with_heat_s.error | sum_u.error | sum_s.error | proj.error;
              if (err == 0u && snc_finite_f32(projected_u)) {
                if (heat.recorded != 0u) {
                  atomicOr(&exact_energy_rows[ctrl_word + 1u], ${SPH_EXACT_THERMAL_ENERGY_STATUS_MECHANICS_HEAT}u);
                }
                snc_energy_store(u_word, sum_u.value);
                snc_energy_store(s_word, sum_s.value);
                vel_u.w = projected_u;
                state_rows[idx * 2u + 1u] = vel_u;
              } else {
                atomicOr(&exact_energy_rows[ctrl_word], ${SPH_EXACT_THERMAL_ENERGY_ERROR.ARITHMETIC}u);
              }
            } else if (ctrl_word < arrayLength(&exact_energy_rows)) {
              atomicOr(&exact_energy_rows[ctrl_word], ${SPH_EXACT_THERMAL_ENERGY_ERROR.ARITHMETIC}u);
            }
          } else {
            let next_u = vel_u.w + delta_u;
            if (snc_finite_f32(next_u)) {
              vel_u.w = next_u;
              state_rows[idx * 2u + 1u] = vel_u;
            }
          }
        }

        // 2. Stage finite mass-weighted 3D position for workgroup SRAM reduction
        if (snc_finite_vec3(pos_mass.xyz)) {
          let mom = pos_mass.xyz * m;
          if (snc_finite_vec3(mom)) {
            my_src = s;
            my_mom_mass = vec4<f32>(mom, m);
          } else {
            atomicOr(&centroid_accum[s * 6u + 4u], 1u);
          }
        }
        break;
      }
    }
  }

  wg_src_idx[lid] = my_src;
  wg_mom_mass[lid] = my_mom_mass;
  workgroupBarrier();

  // Reduce per-source sums inside workgroup SRAM (1 thread per active source -> <= 1 atomic CAS per workgroup).
  // Any non-finite overflow sets centroid_accum[base + 4u] so snc_finalize fails closed (never publishes biased COM).
  if (lid < scount) {
    var sum_mom = vec3<f32>(0.0);
    var sum_m = 0.0;
    var sum_cnt = 0u;
    for (var k = 0u; k < 64u; k = k + 1u) {
      if (wg_src_idx[k] == lid) {
        let v = wg_mom_mass[k];
        sum_mom = sum_mom + v.xyz;
        sum_m = sum_m + v.w;
        sum_cnt = sum_cnt + 1u;
      }
    }
    if (sum_cnt > 0u) {
      let base = lid * 6u;
      let overflow_slot = base + 4u;
      if (snc_finite_f32(sum_m) && sum_m > 0.0 && snc_finite_vec3(sum_mom)) {
        snc_atomic_add_f32(base + 0u, overflow_slot, sum_m);
        snc_atomic_add_f32(base + 1u, overflow_slot, sum_mom.x);
        snc_atomic_add_f32(base + 2u, overflow_slot, sum_mom.y);
        snc_atomic_add_f32(base + 3u, overflow_slot, sum_mom.z);
        atomicAdd(&centroid_accum[base + 5u], sum_cnt);
      } else {
        atomicOr(&centroid_accum[overflow_slot], 1u);
      }
    }
  }
}

@compute @workgroup_size(16)
fn snc_finalize(@builtin(global_invocation_id) gid: vec3<u32>) {
  let s = gid.x;
  let scount = min(params.source_count, ${SPH_NUCLEAR_CHERENKOV_MAX_SOURCES}u);
  if (s >= ${SPH_NUCLEAR_CHERENKOV_MAX_SOURCES}u) { return; }
  let out_pos_idx = 1u + s * 2u;
  let out_phys_idx = 2u + s * 2u;
  if (s >= scount) {
    cherenkov_sources[out_pos_idx] = vec4<f32>(0.0);
    cherenkov_sources[out_phys_idx] = vec4<f32>(0.0);
    return;
  }
  let spec = source_specs[s];
  let base = s * 6u;
  var accum_overflow = atomicLoad(&centroid_accum[base + 4u]) != 0u;
  var total_m = bitcast<f32>(atomicLoad(&centroid_accum[base + 0u]));
  var total_mom = vec3<f32>(
    bitcast<f32>(atomicLoad(&centroid_accum[base + 1u])),
    bitcast<f32>(atomicLoad(&centroid_accum[base + 2u])),
    bitcast<f32>(atomicLoad(&centroid_accum[base + 3u]))
  );
  let p_cnt = atomicLoad(&centroid_accum[base + 5u]);
  if (accum_overflow || !(snc_finite_f32(total_m) && total_m > 0.0 && snc_finite_vec3(total_mom) && p_cnt > 0u)) {
    total_m = 0.0;
    total_mom = vec3<f32>(0.0);
  }

  // Combine with live GPU A5 rigid-body center-of-mass when this radioactive source
  // is carried by ULG's coherent rigid-solid lane (zero CPU readback!).
  let rigid_idx_f = spec.meta1.w;
  if (
    !accum_overflow
    && snc_finite_f32(rigid_idx_f)
    && rigid_idx_f >= 0.0
    && params.rigid_body_count > 0u
    && rigid_idx_f < f32(params.rigid_body_count)
  ) {
    let ridx = u32(round(rigid_idx_f));
    if (ridx < params.rigid_body_count && (ridx * 8u) < arrayLength(&rigid_frames)) {
      let frame0 = rigid_frames[ridx * 8u];
      if (snc_finite_f32(frame0.w) && frame0.w > 0.0 && snc_finite_vec3(frame0.xyz)) {
        let next_m = total_m + frame0.w;
        let next_mom = total_mom + frame0.xyz * frame0.w;
        if (snc_finite_f32(next_m) && snc_finite_vec3(next_mom)) {
          total_m = next_m;
          total_mom = next_mom;
        } else {
          accum_overflow = true;
        }
      }
    }
  }

  let cpos = select(vec3<f32>(0.0), total_mom / total_m, !accum_overflow && snc_finite_f32(total_m) && total_m > 0.0);
  if (!accum_overflow && snc_finite_f32(total_m) && total_m > 0.0 && snc_finite_vec3(cpos)) {
    cherenkov_sources[out_pos_idx] = vec4<f32>(cpos, max(0.02, spec.meta0.z));
    cherenkov_sources[out_phys_idx] = vec4<f32>(
      spec.meta0.w, // beta
      max(0.02, spec.meta1.x), // attenuation_range_m
      max(0.0, spec.meta1.y), // radiance_scale
      spec.meta1.z // active_flag
    );
  } else {
    // Fail closed cleanly if no valid finite live source mass exists
    let prev_pos = cherenkov_sources[out_pos_idx];
    let safe_prev = select(vec3<f32>(0.0), prev_pos.xyz, snc_finite_vec3(prev_pos.xyz));
    cherenkov_sources[out_pos_idx] = vec4<f32>(safe_prev, max(0.02, spec.meta0.z));
    cherenkov_sources[out_phys_idx] = vec4<f32>(
      spec.meta0.w,
      max(0.02, spec.meta1.x),
      max(0.0, spec.meta1.y),
      0.0
    );
  }
}

@compute @workgroup_size(64)
fn snc_deposit_radial_gamma(@builtin(global_invocation_id) gid: vec3<u32>) {
  if ((params.apply_thermal_heat & 2u) == 0u) { return; }
  let idx = gid.x;
  if (
    idx >= params.particle_count
    || idx >= arrayLength(&identity_rows)
    || (idx * 2u + 1u) >= arrayLength(&state_rows)
  ) {
    return;
  }
  let pos_mass = state_rows[idx * 2u];
  let m = pos_mass.w;
  if (!snc_finite_f32(m) || !(m > 0.0) || !snc_finite_vec3(pos_mass.xyz)) { return; }
  let domain_id = identity_rows[idx];
  let scount = min(params.source_count, ${SPH_NUCLEAR_CHERENKOV_MAX_SOURCES}u);
  var total_du = 0.0;
  for (var s = 0u; s < scount; s = s + 1u) {
    let spec = source_specs[s];
    let prefactor = spec.meta2.x;
    let e_nonlocal = spec.meta2.y;
    if (!snc_finite_f32(prefactor) || !(prefactor > 0.0) || !(e_nonlocal > 0.0)) { continue; }
    let domain_f = spec.meta0.x;
    if (snc_finite_f32(domain_f) && domain_f >= 0.5 && domain_f <= 4294967040.0) {
      if (domain_id == u32(round(domain_f))) { continue; }
    }
    let src_pos_r = cherenkov_sources[1u + s * 2u];
    let src_phys = cherenkov_sources[2u + s * 2u];
    let r0 = max(0.02, src_pos_r.w);
    let atten = max(0.02, src_phys.y);
    let dist = length(pos_mass.xyz - src_pos_r.xyz);
    if (!snc_finite_f32(dist) || dist > r0 + 5.0 * atten) { continue; }
    let r_eff = max(dist, r0);
    let dose_u = (prefactor / (r_eff * r_eff)) * exp(-max(0.0, dist - r0) / atten);
    let capped_u = min(dose_u, e_nonlocal / max(m, 1.0e-6));
    if (snc_finite_f32(capped_u) && capped_u > 0.0) {
      total_du = total_du + capped_u;
    }
  }
  if (!(total_du > 0.0)) { return; }
  var vel_u = state_rows[idx * 2u + 1u];
  if (params.exact_energy_enabled != 0u) {
    let required_words = 2u * params.particle_count * EM_WORDS;
    let ctrl_word = required_words;
    let has_ledger_capacity = arrayLength(&exact_energy_rows) >= (required_words + ${EXACT_ENERGY_CONTROL_WORDS}u);
    let du_extensive = m * total_du;
    if (has_ledger_capacity && snc_finite_f32(du_extensive) && snc_finite_f32(vel_u.w)) {
      let u_word = idx * EM_WORDS;
      let s_word = params.particle_count * EM_WORDS + u_word;
      let ledger_u = snc_energy_load(u_word);
      let ledger_s = snc_energy_load(s_word);
      let heat = mechanics_heat_packet(ledger_u, m, vel_u.w);
      let exact_du = el_from_f32_bits(bitcast<u32>(du_extensive));
      let with_heat_u = el_add(ledger_u, heat.value);
      let with_heat_s = el_add(ledger_s, heat.value);
      let sum_u = el_add(with_heat_u.value, exact_du.value);
      let sum_s = el_add(with_heat_s.value, exact_du.value);
      let proj = el_project_f32_bits(sum_u.value);
      let projected_u = bitcast<f32>(proj.bits) / m;
      let err = heat.error | exact_du.error | with_heat_u.error | with_heat_s.error | sum_u.error | sum_s.error | proj.error;
      if (err == 0u && snc_finite_f32(projected_u)) {
        if (heat.recorded != 0u) {
          atomicOr(&exact_energy_rows[ctrl_word + 1u], ${SPH_EXACT_THERMAL_ENERGY_STATUS_MECHANICS_HEAT}u);
        }
        snc_energy_store(u_word, sum_u.value);
        snc_energy_store(s_word, sum_s.value);
        vel_u.w = projected_u;
        state_rows[idx * 2u + 1u] = vel_u;
      } else {
        atomicOr(&exact_energy_rows[ctrl_word], ${SPH_EXACT_THERMAL_ENERGY_ERROR.ARITHMETIC}u);
      }
    }
  } else {
    let next_u = vel_u.w + total_du;
    if (snc_finite_f32(next_u)) {
      vel_u.w = next_u;
      state_rows[idx * 2u + 1u] = vel_u;
    }
  }
}
`;

const RIGID_NUCLEAR_PARAMS_BYTES = 64;

export const sphNuclearRigidDepositWgsl = /* wgsl */ `
struct RigidNuclearParams {
  counts: vec4<u32>,  // [member_count, source_count, 0, 0]
  solid: vec4<f32>,   // [refT, refU, cv, energyMax]
  liquid: vec4<f32>,  // [refT, refU, cv, energyMin]
  melt: vec4<f32>,    // [meltT, 0, 0, 0]
};

struct SourceSpec {
  meta0: vec4<f32>, // [domain_id, delta_u_j_per_kg, fallback_radius_m, beta]
  meta1: vec4<f32>, // [attenuation_range_m, radiance_scale, active_flag, rigid_body_index_or_neg1]
  meta2: vec4<f32>, // [nonlocal_dose_prefactor_jm2_per_kg, nonlocal_energy_j, 0, 0]
};

@group(0) @binding(0) var<uniform> rparams: RigidNuclearParams;
@group(0) @binding(1) var<storage, read> source_specs: array<SourceSpec>;
@group(0) @binding(2) var<storage, read> rigid_members: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> member_thermo: array<vec4<f32>>;

fn rigid_caloric(u: f32) -> vec2<f32> {
  if (u <= rparams.solid.w) {
    return vec2<f32>(rparams.solid.x + (u - rparams.solid.y) / max(1.0, rparams.solid.z), 0.0);
  }
  if (u < rparams.liquid.w) {
    let denom = max(1.0, rparams.liquid.w - rparams.solid.w);
    return vec2<f32>(rparams.melt.x, clamp((u - rparams.solid.w) / denom, 0.0, 1.0));
  }
  return vec2<f32>(rparams.liquid.x + (u - rparams.liquid.y) / max(1.0, rparams.liquid.z), 1.0);
}

@compute @workgroup_size(64)
fn snc_deposit_rigid_members(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= rparams.counts.x || i >= arrayLength(&member_thermo) || (i * 2u + 1u) >= arrayLength(&rigid_members)) {
    return;
  }
  let state = member_thermo[i];
  if (state.w == 0.0) { return; }
  let body_idx = bitcast<u32>(rigid_members[i * 2u + 1u].x);
  let scount = min(rparams.counts.y, ${SPH_NUCLEAR_CHERENKOV_MAX_SOURCES}u);
  var delta_u = 0.0;
  for (var s = 0u; s < scount; s = s + 1u) {
    let spec = source_specs[s];
    let ridx_f = spec.meta1.w;
    if (ridx_f >= 0.0 && u32(round(ridx_f)) == body_idx && spec.meta0.y > 0.0) {
      delta_u = delta_u + spec.meta0.y;
    }
  }
  if (!(delta_u > 0.0)) { return; }
  let u_next = state.x + delta_u;
  if (u_next == u_next && abs(u_next) <= 3.4028234e38) {
    let cal = rigid_caloric(u_next);
    member_thermo[i] = vec4<f32>(u_next, cal.x, cal.y, state.w);
  }
}
`;

/**
 * 3D World-Space Dielectric Volumetric Frank-Tamm Cherenkov Shader (WGSL).
 *
 * Renders inside the refractive dielectric front pass (0 extra render passes!):
 *  - Evaluates the exact relativistic threshold `beta > 1 / optical.ior` using
 *    THIS surface's closure-derived refractive index from `optical_records`
 *    (zero material-name hardcoding!).
 *  - Fails closed (`discard`) for opaque conductors (`metalness >= 0.1`),
 *    non-transmissive bodies, vacuum (`ior <= 1.000001`), or sub-threshold
 *    isotopes (`beta <= 1 / ior`).
 *  - Integrates volumetric Frank-Tamm CIE-1931 Cherenkov emission along the
 *    true 3D world-space ray chord `[entry_world, exit_world]` inside the
 *    dielectric volume around LIVE GPU radioactive particle centroids.
 */
export const SPH_CHERENKOV_DIELECTRIC_VOLUME_WGSL = /* wgsl */ `
struct WorkerSurfaceMotionUniform {
  grid: vec4<u32>,
  motion: vec4<f32>,
};

struct CameraUniform {
  view_projection: mat4x4<f32>,
  vertex_count: u32,
  source_stride_floats: u32,
  surface_index: u32,
  triangle_count: u32,
  material_id: f32,
  phase_id: f32,
  optical_state_id: f32,
  density: f32,
  isolation: f32,
  source_voxel_base: f32,
  transparency_class_id: f32,
  depth_write_flag: f32,
  render_order: f32,
  fallback_normal_x: f32,
  fallback_normal_y: f32,
  fallback_normal_z: f32,
  position_scale_m: f32,
  position_origin_x_m: f32,
  position_origin_y_m: f32,
  position_origin_z_m: f32,
  position_grid_bias: f32,
  position_transform_enabled: f32,
  ambient_light_suppression: f32,
  direct_light_suppression: f32,
  position_clamp_min_x_m: f32,
  position_clamp_min_y_m: f32,
  position_clamp_min_z_m: f32,
  position_clamp_max_x_m: f32,
  position_clamp_max_y_m: f32,
  position_clamp_max_z_m: f32,
  position_clamp_enabled: f32,
  environment_light_suppression: f32,
  bounds_center_x_m: f32,
  bounds_center_y_m: f32,
  bounds_center_z_m: f32,
  bounds_radius_m: f32,
  field_dim_x: u32,
  field_dim_y: u32,
  field_dim_z: u32,
  field_stride_x: u32,
  field_stride_y: u32,
  field_stride_z: u32,
  field_offset: u32,
  field_gradient_enabled: f32,
  camera_position_x_m: f32,
  camera_position_y_m: f32,
  camera_position_z_m: f32,
  emissive_temperature_k: f32,
  inverse_view_projection: mat4x4<f32>,
};

@group(0) @binding(0) var<storage, read> compact_position_rows: array<f32>;
@group(0) @binding(1) var<uniform> camera_data: CameraUniform;
@group(0) @binding(2) var<storage, read> optical_records: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> compact_packed_normals: array<u32>;
@group(0) @binding(4) var<storage, read> isosurface_motion_rows: array<vec4<f32>>;
@group(0) @binding(5) var<uniform> surface_motion: WorkerSurfaceMotionUniform;

@group(1) @binding(0) var refractive_back_depth: texture_depth_2d;
@group(1) @binding(1) var<storage, read> cherenkov_sources: array<vec4<f32>>;

${ISOSURFACE_MOTION_WGSL}
${ULG_NATIVE_REFRACTION_TRANSPORT_WGSL}

struct VertexOut {
  @builtin(position) position: vec4<f32>,
  @location(0) normal: vec3<f32>,
  @location(1) world_position: vec3<f32>,
  @location(2) @interpolate(flat) material_id: f32,
  @location(3) @interpolate(flat) phase_id: f32,
  @location(4) @interpolate(flat) optical_state_id: f32,
};

fn compact_position(vertex_index: u32) -> vec3<f32> {
  let offset = vertex_index * camera_data.source_stride_floats;
  return vec3<f32>(
    compact_position_rows[offset + 0u],
    compact_position_rows[offset + 1u],
    compact_position_rows[offset + 2u]
  );
}

fn compact_world_position(vertex_index: u32) -> vec3<f32> {
  var p = compact_position(vertex_index);
  if (camera_data.position_transform_enabled > 0.5) {
    p = vec3<f32>(
      camera_data.position_origin_x_m,
      camera_data.position_origin_y_m,
      camera_data.position_origin_z_m
    ) + (p + vec3<f32>(camera_data.position_grid_bias)) * camera_data.position_scale_m;
  }
  if (camera_data.position_clamp_enabled > 0.5) {
    p = clamp(
      p,
      vec3<f32>(
        camera_data.position_clamp_min_x_m,
        camera_data.position_clamp_min_y_m,
        camera_data.position_clamp_min_z_m
      ),
      vec3<f32>(
        camera_data.position_clamp_max_x_m,
        camera_data.position_clamp_max_y_m,
        camera_data.position_clamp_max_z_m
      )
    );
  }
  return p;
}

fn compact_normal(vertex_index: u32) -> vec3<f32> {
  let triangle_base = vertex_index - (vertex_index % 3u);
  let p0 = compact_world_position(triangle_base + 0u);
  let p1 = compact_world_position(triangle_base + 1u);
  let p2 = compact_world_position(triangle_base + 2u);
  let n = cross(p1 - p0, p2 - p0);
  if (length(n) <= 1.0e-12) {
    return normalize(vec3<f32>(0.0, 1.0, 0.0));
  }
  return normalize(n);
}

fn octahedral_sign_not_zero(v: vec2<f32>) -> vec2<f32> {
  return select(vec2<f32>(-1.0), vec2<f32>(1.0), v >= vec2<f32>(0.0));
}

fn compact_packed_normal(vertex_index: u32) -> vec3<f32> {
  if (vertex_index >= arrayLength(&compact_packed_normals)) {
    return vec3<f32>(0.0);
  }
  let packed = compact_packed_normals[vertex_index];
  if (packed == 0x80008000u) {
    return vec3<f32>(0.0);
  }
  let oct = unpack2x16snorm(packed);
  var normal = vec3<f32>(oct, 1.0 - abs(oct.x) - abs(oct.y));
  if (normal.z < 0.0) {
    normal = vec3<f32>(
      (vec2<f32>(1.0) - abs(normal.yx)) * octahedral_sign_not_zero(normal.xy),
      normal.z
    );
  }
  let l2 = dot(normal, normal);
  if (l2 <= 1.0e-12) { return vec3<f32>(0.0); }
  return normal / sqrt(l2);
}

@vertex
fn vs_main(@builtin(vertex_index) vertex_index: u32) -> VertexOut {
  var normal = compact_normal(vertex_index);
  let smooth_normal = compact_packed_normal(vertex_index);
  if (dot(smooth_normal, smooth_normal) > 0.25) {
    normal = smooth_normal;
  }
  let motion = sample_isosurface_motion(
    compact_position(vertex_index) + vec3<f32>(camera_data.position_grid_bias),
    camera_data.position_scale_m, normal, surface_motion.motion.x, surface_motion.motion.y,
    surface_motion.grid.x, surface_motion.grid.y, surface_motion.grid.z
  );
  let position_m = compact_world_position(vertex_index) + motion.displacement;
  var out: VertexOut;
  var clip = camera_data.view_projection * vec4<f32>(position_m, 1.0);
  clip.z = clip.z * 0.5 + clip.w * 0.5;
  if (clip.w <= 0.0) {
    clip = vec4<f32>(2.0, 2.0, 1.0, 1.0);
  }
  out.position = clip;
  out.world_position = position_m;
  out.normal = motion.normal;
  out.material_id = camera_data.material_id;
  out.phase_id = camera_data.phase_id;
  out.optical_state_id = camera_data.optical_state_id;
  return out;
}

fn cvol_finite_f32(v: f32) -> bool {
  return (v == v) && (abs(v) <= 3.4028234e38);
}

fn cvol_finite_vec3(v: vec3<f32>) -> bool {
  return cvol_finite_f32(v.x) && cvol_finite_f32(v.y) && cvol_finite_f32(v.z);
}

fn id_equal(a: f32, b: f32) -> bool {
  return cvol_finite_f32(a) && cvol_finite_f32(b) && abs(round(a) - round(b)) < 0.5;
}

struct DielectricOptical {
  ior: f32,
  transmission: f32,
  metalness: f32,
  attenuation_linear: vec3<f32>,
  attenuation_distance_m: f32,
  valid: f32,
};

fn lookup_dielectric_optical(material_id: f32, phase_id: f32, optical_state_id: f32) -> DielectricOptical {
  let count = arrayLength(&optical_records) / 6u;
  for (var i = 0u; i < count; i = i + 1u) {
    let row0 = optical_records[i * 6u + 0u];
    let row5 = optical_records[i * 6u + 5u];
    if (id_equal(row0.x, material_id) && id_equal(row0.y, phase_id) && id_equal(row5.w, optical_state_id)) {
      let row1 = optical_records[i * 6u + 1u];
      let row2 = optical_records[i * 6u + 2u];
      let row3 = optical_records[i * 6u + 3u];
      let fields_finite = cvol_finite_f32(row1.w)
        && cvol_finite_f32(row2.y)
        && cvol_finite_f32(row2.w)
        && cvol_finite_vec3(row3.xyz)
        && cvol_finite_f32(row3.w)
        && cvol_finite_f32(row5.y)
        && cvol_finite_f32(row5.z);
      let blocked = !fields_finite || row5.y > 0.5 || abs(row5.z - 255.0) < 0.5;
      if (blocked) {
        return DielectricOptical(1.0, 0.0, 1.0, vec3<f32>(1.0), 1.0, 0.0);
      }
      return DielectricOptical(
        max(row2.w, 1.0),
        clamp(row2.y, 0.0, 1.0),
        clamp(row1.w, 0.0, 1.0),
        clamp(row3.xyz, vec3<f32>(1.0e-5), vec3<f32>(1.0)),
        max(row3.w, 1.0e-5),
        1.0
      );
    }
  }
  return DielectricOptical(1.0, 0.0, 1.0, vec3<f32>(1.0), 1.0, 0.0);
}

fn wyman_gauss(x: f32, mu: f32, s1: f32, s2: f32) -> f32 {
  let inv = select(1.0 / s2, 1.0 / s1, x < mu);
  let t = (x - mu) * inv;
  return exp(-0.5 * t * t);
}

// First-principles spectral Frank-Tamm radiant energy d^2E / (dx dlambda) ~ lambda^-3 * sin^2(theta_c)
// multiplied by in-medium Rayleigh volumetric scattering (sigma_R ~ lambda^-4 -> net lambda^-7) into
// the observer's line of sight, with live Cauchy chromatic dispersion n(lambda) gated strictly on
// same-medium match (abs(n_rgb.y - ior) < 0.05), and van Norren & Vos ocular/camera UV-cut +
// macular absorption below ~445 nm, integrated against Wyman 2013 CIE 1931 -> vec4(linear_rgb, mean_sin2).
// Beer-Lambert dielectric attenuation is applied strictly ONCE along the true physical ray chord.
fn frank_tamm_spectrum_rgb_sin2(
  beta: f32,
  ior: f32,
  n_rgb: vec3<f32>
) -> vec4<f32> {
  if (!(cvol_finite_f32(beta) && beta > 0.0 && beta <= 1.0 && cvol_finite_f32(ior) && ior > 1.000001 && ior < 100.0)) {
    return vec4<f32>(0.0);
  }
  // Apply scene-wide Cauchy dispersion ONLY when its 550 nm anchor matches THIS dielectric surface's IOR
  let has_disp = cvol_finite_vec3(n_rgb)
    && n_rgb.x > 1.0001 && n_rgb.y > 1.0001 && n_rgb.z > 1.0001
    && abs(n_rgb.y - ior) < 0.05;
  let inv_l2_450 = 1.0 / (450.0 * 450.0);
  let inv_l2_550 = 1.0 / (550.0 * 550.0);
  let inv_l2_650 = 1.0 / (650.0 * 650.0);
  let cauchy_b = select(0.0, clamp((n_rgb.z - n_rgb.x) / (inv_l2_450 - inv_l2_650), -2.5e4, 2.5e4), has_disp);
  let n_380 = max(1.0, ior + cauchy_b * (1.0 / (380.0 * 380.0) - inv_l2_550));
  let n_780 = max(1.0, ior + cauchy_b * (1.0 / (780.0 * 780.0) - inv_l2_550));
  let n_max = max(ior, max(n_380, n_780));
  if (!(1.0 - 1.0 / max(1.0e-6, beta * beta * n_max * n_max) > 0.0)) {
    return vec4<f32>(0.0);
  }
  var cx = 0.0;
  var cy = 0.0;
  var cz = 0.0;
  var norm = 0.0;
  var sin2_weighted = 0.0;
  var weight_sum = 0.0;
  // 10 nm CIE 1931 spectral quadrature of volumetric Frank-Tamm emission scattered in the dielectric
  for (var k = 0u; k < 41u; k = k + 1u) {
    let nm = 380.0 + f32(k) * 10.0;
    let n_nm = max(1.0, ior + cauchy_b * (1.0 / (nm * nm) - inv_l2_550));
    let sin2_nm = max(0.0, 1.0 - 1.0 / max(1.0e-6, beta * beta * n_nm * n_nm));
    let lens_t = 1.0 / (1.0 + exp(-(nm - 445.0) * 0.125));
    let rel_inv = 450.0 / nm;
    let rel_inv2 = rel_inv * rel_inv;
    let rel_inv4 = rel_inv2 * rel_inv2;
    let base_w = (rel_inv4 * rel_inv2 * rel_inv) * lens_t;
    weight_sum += base_w;
    if (sin2_nm <= 0.0) { continue; }
    let spec = base_w * sin2_nm;
    sin2_weighted += spec;
    let wx = 1.056 * wyman_gauss(nm, 599.8, 37.9, 31.0)
      + 0.362 * wyman_gauss(nm, 442.0, 16.0, 26.7)
      - 0.065 * wyman_gauss(nm, 501.1, 20.4, 26.2);
    let wy = 0.821 * wyman_gauss(nm, 568.8, 46.9, 40.5)
      + 0.286 * wyman_gauss(nm, 530.9, 16.3, 31.1);
    let wz = 1.217 * wyman_gauss(nm, 437.0, 11.8, 36.0)
      + 0.681 * wyman_gauss(nm, 459.0, 26.0, 13.8);
    cx += spec * wx;
    cy += spec * wy;
    cz += spec * wz;
    norm += wy;
  }
  if (!(norm > 0.0 && sin2_weighted > 0.0 && weight_sum > 0.0)) { return vec4<f32>(0.0); }
  cx /= norm; cy /= norm; cz /= norm;
  // Exact XYZ -> linear sRGB matrix (IEC 61966-2-1), preserving true Frank-Tamm chromaticity
  let lin = vec3<f32>(
    max(0.0, 3.2406 * cx - 1.5372 * cy - 0.4986 * cz),
    max(0.0, -0.9689 * cx + 1.8758 * cy + 0.0415 * cz),
    max(0.0, 0.0557 * cx - 0.2040 * cy + 1.0570 * cz)
  );
  let max_c = max(max(lin.r, lin.g), max(lin.b, 1.0e-5));
  let mean_sin2 = sin2_weighted / weight_sum;
  return vec4<f32>(lin / max_c, mean_sin2);
}

@fragment
fn fs_main(in: VertexOut) -> @location(0) vec4<f32> {
  let source_buf_len = arrayLength(&cherenkov_sources);
  if (source_buf_len < 3u) {
    discard;
  }
  let raw_sc = cherenkov_sources[0u].x;
  if (!cvol_finite_f32(raw_sc)) {
    discard;
  }
  let max_buf_sources = (source_buf_len - 1u) / 2u;
  let max_sources_u = min(${SPH_NUCLEAR_CHERENKOV_MAX_SOURCES}u, max_buf_sources);
  let source_count = u32(clamp(round(raw_sc), 0.0, f32(max_sources_u)));
  if (source_count == 0u) {
    discard;
  }
  let opt = lookup_dielectric_optical(in.material_id, in.phase_id, in.optical_state_id);
  // Strictly fail closed (negated-positive predicates reject NaN/Inf!) for opaque conductors,
  // vacuum, or non-transmissive media!
  if (
    !(opt.valid > 0.5)
    || !(opt.metalness < 0.1)
    || !(opt.transmission > 0.01)
    || !(opt.ior > 1.000001 && opt.ior < 100.0)
  ) {
    discard;
  }

  let dimensions = textureDimensions(refractive_back_depth);
  let surface_pixel = refraction_surface_pixel(in.position.xy, dimensions);
  if (!(surface_pixel.valid > 0.5)) {
    discard;
  }
  let back_depth = textureLoad(refractive_back_depth, surface_pixel.pixel, 0);
  if (!(back_depth >= 0.0 && back_depth < 0.999999 && back_depth > in.position.z + 1.0e-5)) {
    discard;
  }
  let back_point = refraction_unproject_uv_depth(
    surface_pixel.uv,
    back_depth,
    camera_data.inverse_view_projection
  );
  if (!(back_point.valid > 0.5) || !cvol_finite_vec3(back_point.world_position)) {
    discard;
  }
  let entry_world = in.world_position;
  let cam_pos = vec3<f32>(
    camera_data.camera_position_x_m,
    camera_data.camera_position_y_m,
    camera_data.camera_position_z_m
  );
  if (!cvol_finite_vec3(entry_world) || !cvol_finite_vec3(cam_pos) || !cvol_finite_vec3(in.normal)) {
    discard;
  }
  let view_vec = cam_pos - entry_world;
  let view_len = length(view_vec);
  let norm_len = length(in.normal);
  if (!(view_len > 1.0e-6) || !(norm_len > 1.0e-6)) {
    discard;
  }
  let view_dir = view_vec / view_len;
  let normal = in.normal / norm_len;
  let max_chord = max(0.01, select(2.0 * camera_data.bounds_radius_m, 2.5, !(camera_data.bounds_radius_m > 1.0e-5)));
  let rear_valid = refraction_rear_surface_admitted(
    in.position.z,
    back_depth,
    entry_world,
    back_point.world_position,
    normal,
    view_dir,
    max_chord
  );
  if (!(rear_valid > 0.5)) {
    discard;
  }
  let refracted_dir = refract(-view_dir, normal, 1.0 / opt.ior);
  let snell_path = refracted_path_to_back_plane(
    entry_world,
    back_point.world_position,
    rear_valid,
    refracted_dir,
    camera_data.view_projection,
    max_chord
  );
  var exit_world = back_point.world_position;
  var raw_chord = length(exit_world - entry_world);
  if (snell_path.valid > 0.5 && snell_path.path_m > 1.0e-4 && cvol_finite_vec3(snell_path.exit_world)) {
    exit_world = snell_path.exit_world;
    raw_chord = snell_path.path_m;
  }
  if (!(raw_chord > 1.0e-4 && cvol_finite_f32(raw_chord))) {
    discard;
  }
  let path_m = min(raw_chord, max_chord);
  let ray_dir = (exit_world - entry_world) / raw_chord;
  let clamped_exit = entry_world + ray_dir * path_m;
  let ndotv = clamp(dot(normal, view_dir), 0.0, 1.0);
  let f0_r = (opt.ior - 1.0) / (opt.ior + 1.0);
  let f0 = f0_r * f0_r;
  let fresnel = clamp(f0 + (1.0 - f0) * pow(max(0.0, 1.0 - ndotv), 5.0), 0.0, 1.0);

  let sigma_abs = -log(opt.attenuation_linear) / opt.attenuation_distance_m;
  var volume_radiance = vec3<f32>(0.0);

  let header_disp = cherenkov_sources[0u].yzw;
  for (var s = 0u; s < source_count; s = s + 1u) {
    let pos_rad = cherenkov_sources[1u + s * 2u];
    let phys = cherenkov_sources[2u + s * 2u];
    if (
      !cvol_finite_vec3(pos_rad.xyz)
      || !cvol_finite_f32(pos_rad.w)
      || !cvol_finite_f32(phys.x)
      || !cvol_finite_f32(phys.y)
      || !cvol_finite_f32(phys.z)
      || !cvol_finite_f32(phys.w)
    ) {
      continue;
    }
    let beta = phys.x;
    let range_m = phys.y;
    let scale = phys.z;
    let active_flag = phys.w;
    if (!(active_flag > 0.5 && scale > 0.0 && beta > 0.0 && beta <= 1.0 && range_m > 0.0 && pos_rad.w > 0.0)) {
      continue;
    }
    let spec_sin2 = frank_tamm_spectrum_rgb_sin2(beta, opt.ior, header_disp);
    let spec_rgb = spec_sin2.rgb;
    let sin2_theta = spec_sin2.w;
    if (!(sin2_theta > 0.0) || dot(spec_rgb, spec_rgb) <= 1.0e-8) {
      continue;
    }
    let src_center = pos_rad.xyz;
    let src_radius = max(0.02, pos_rad.w);
    let r_eff = max(0.08, src_radius * 1.15);
    let safe_range = max(0.02, range_m);

    // 12-point midpoint volumetric integral along the true 3D ray chord inside the dielectric
    var integral = vec3<f32>(0.0);
    let steps = 12u;
    let ds = path_m / f32(steps);
    for (var k = 0u; k < steps; k = k + 1u) {
      let t = (f32(k) + 0.5) / f32(steps);
      let sample_pos = mix(entry_world, clamped_exit, t);
      let dist = length(sample_pos - src_center);
      if (!cvol_finite_f32(dist)) { continue; }
      let d_surface = max(0.0, dist - src_radius);
      let u_r = d_surface / r_eff;
      let geom = exp(-d_surface / safe_range) / ((1.0 + u_r) * (1.0 + u_r));
      let beer_lambert = exp(-sigma_abs * (t * path_m));
      integral += spec_rgb * beer_lambert * (geom * ds);
    }
    volume_radiance += integral * (sin2_theta * scale);
  }

  let transmitted_radiance = volume_radiance * (1.0 - fresnel) * opt.transmission;
  let peak_rad = max(transmitted_radiance.r, max(transmitted_radiance.g, transmitted_radiance.b));
  if (!cvol_finite_vec3(transmitted_radiance) || !(peak_rad > 1.0e-4)) {
    discard;
  }
  // Strictly monotonic energy-conserving screen-additive volumetric emission:
  // linear CIE-1931 Frank-Tamm emission is display-encoded (gamma 1/2.2 on non-sRGB targets,
  // matching nativeSurfaceMaterialWgsl.js) with smooth physical depth-graded core incandescence
  // so Cherenkov light grades naturally from an intense luminous electric-blue core around the
  // submerged source out into deep sapphire-blue water without flat-clamping to a uniform patch.
  let norm_rgb = transmitted_radiance / max(peak_rad, 1.0e-5);
  let core_bloom = clamp((peak_rad - 1.2) / (peak_rad + 4.5), 0.0, 0.56);
  let linear_hue = clamp(
    norm_rgb + vec3<f32>(core_bloom) * (vec3<f32>(1.0) - norm_rgb),
    vec3<f32>(0.0),
    vec3<f32>(1.0)
  );
  let emit_strength = clamp(1.0 - exp(-peak_rad * 1.15), 0.0, 0.94);
  let emitted_linear = clamp(linear_hue * emit_strength, vec3<f32>(0.0), vec3<f32>(1.0));
  let emitted_display = pow(emitted_linear, vec3<f32>(1.0 / 2.2));
  return vec4<f32>(emitted_display, 1.0);
}
`;

const deviceStateCache = new WeakMap();

function ensureNuclearGpuState(device) {
  const keyDevice = unwrapWebGpuCacheDevice(device);
  let state = deviceStateCache.get(keyDevice);
  if (!state) {
    const bindings = [
      computeBufferBinding(0, 'uniform'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'storage'),
      computeBufferBinding(3, 'read-only-storage'),
      computeBufferBinding(4, 'storage'),
      computeBufferBinding(5, 'storage'),
      computeBufferBinding(6, 'storage'),
      computeBufferBinding(7, 'read-only-storage')
    ];
    const mk = (entryPoint) => createCachedExplicitComputePipeline(keyDevice, {
      cacheKey: `ulg-sph-nuclear-cherenkov-${entryPoint}.v6`,
      label: `ulg-sph-nuclear-cherenkov-${entryPoint}`,
      code: sphNuclearDecayAndCentroidWgsl,
      entryPoint,
      bindings
    });
    const rigidBindings = [
      computeBufferBinding(0, 'uniform'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'read-only-storage'),
      computeBufferBinding(3, 'storage')
    ];
    const rigidDepositPipe = createCachedExplicitComputePipeline(keyDevice, {
      cacheKey: 'ulg-sph-nuclear-cherenkov-snc_deposit_rigid_members.v1',
      label: 'ulg-sph-nuclear-cherenkov-snc_deposit_rigid_members',
      code: sphNuclearRigidDepositWgsl,
      entryPoint: 'snc_deposit_rigid_members',
      bindings: rigidBindings
    });
    const paramsBuffer = keyDevice.createBuffer({
      label: 'ulg-sph-nuclear-params',
      size: 32,
      usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
    });
    const rigidParamsBuffer = keyDevice.createBuffer({
      label: 'ulg-sph-nuclear-rigid-params',
      size: RIGID_NUCLEAR_PARAMS_BYTES,
      usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
    });
    const sourceSpecsBuffer = keyDevice.createBuffer({
      label: 'ulg-sph-nuclear-source-specs',
      size: SOURCE_SPECS_BYTES,
      usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST
    });
    const centroidAccumBuffer = keyDevice.createBuffer({
      label: 'ulg-sph-nuclear-centroid-accum',
      size: CENTROID_ACCUM_BYTES,
      usage: GPU_BUFFER_USAGE.STORAGE
    });
    const cherenkovSourcesBuffer = keyDevice.createBuffer({
      label: 'ulg-sph-nuclear-cherenkov-sources',
      size: CHERENKOV_SOURCES_BYTES,
      usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST | GPU_BUFFER_USAGE.COPY_SRC
    });
    const dummyExactEnergyBuffer = keyDevice.createBuffer({
      label: 'ulg-sph-nuclear-dummy-exact-energy',
      size: Math.max(64, (2 * EXACT_ENERGY_WORDS + 4) * 4),
      usage: GPU_BUFFER_USAGE.STORAGE
    });
    const dummyRigidFramesBuffer = keyDevice.createBuffer({
      label: 'ulg-sph-nuclear-dummy-rigid-frames',
      size: 128,
      usage: GPU_BUFFER_USAGE.STORAGE
    });
    state = {
      device: keyDevice,
      pipes: {
        clear: mk('snc_clear'),
        deposit: mk('snc_deposit_and_reduce'),
        finalize: mk('snc_finalize'),
        radialGamma: mk('snc_deposit_radial_gamma'),
        rigidDeposit: rigidDepositPipe
      },
      paramsBuffer,
      rigidParamsBuffer,
      sourceSpecsBuffer,
      centroidAccumBuffer,
      cherenkovSourcesBuffer,
      dummyExactEnergyBuffer,
      dummyRigidFramesBuffer,
      activeSourceCount: 0,
      sources: [],
      elapsedS: 0,
      totalDecays: 0,
      totalDepositedThermalEnergyJ: 0,
      thermalPowerW: 0,
      maxNucleonRelError: 0,
      medium: 'vacuum',
      refractiveIndex: 1.0,
      descriptorSignature: null,
      remainingAtomsByKey: new Map(),
      inventoryByKey: new Map(),
      mergedChannels: { ...NUCLEAR_DECAY_CHANNELS },
      lastSnapshot: null
    };
    deviceStateCache.set(keyDevice, state);
  }
  return state;
}

function parseLocalDepositionFraction(raw) {
  if (
    raw == null
    || typeof raw === 'boolean'
    || (typeof raw === 'string' && raw.trim() === '')
    || (typeof raw !== 'number' && typeof raw !== 'string')
  ) {
    return 0.5;
  }
  const n = Number(raw);
  return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0.5;
}

export function nuclearCherenkovDescriptorSignature(nuclearDescriptor) {
  const sources = Array.isArray(nuclearDescriptor?.sources) ? nuclearDescriptor.sources : [];
  if (sources.length === 0) return '';
  const nRgb = Array.isArray(nuclearDescriptor?.refractiveIndexRgb)
    ? nuclearDescriptor.refractiveIndexRgb.slice(0, 3).map((v) => Number(v || 0).toFixed(5)).join(',')
    : '';
  const srcSig = sources.slice(0, SPH_NUCLEAR_CHERENKOV_MAX_SOURCES).map((s) => {
    const c = Array.isArray(s?.centerM) ? s.centerM : [0, 0, 0];
    const depFrac = parseLocalDepositionFraction(s?.localDepositionFraction);
    return [
      String(s?.bodyId ?? ''),
      Number(s?.domainId) || 0,
      String(s?.material ?? ''),
      String(s?.isotope ?? ''),
      Number(s?.massKg || 0).toPrecision(6),
      Number(s?.initialAtomCount || 0).toPrecision(6),
      Number(s?.lambdaPerS || 0).toPrecision(6),
      Number(s?.qValueMeV || 0).toPrecision(6),
      depFrac.toFixed(4),
      Number(s?.beta || 0).toFixed(5),
      Number(s?.radiusM || 0).toFixed(4),
      Number(s?.attenuationRangeM || 0).toFixed(4),
      `${Number(c[0] || 0).toFixed(4)},${Number(c[1] || 0).toFixed(4)},${Number(c[2] || 0).toFixed(4)}`
    ].join(':');
  }).join('|');
  return `${String(nuclearDescriptor?.medium || 'vacuum')}|${Number(nuclearDescriptor?.refractiveIndex || 1).toFixed(5)}|${nRgb}|${srcSig}`;
}

export function latestSphNuclearCherenkovState(device) {
  if (!device) return null;
  return deviceStateCache.get(unwrapWebGpuCacheDevice(device)) || null;
}

export function clearSphNuclearCherenkovState(device) {
  if (!device) return false;
  const keyDevice = unwrapWebGpuCacheDevice(device);
  const state = deviceStateCache.get(keyDevice);
  if (!state) return false;
  state.activeSourceCount = 0;
  state.sources = [];
  state.elapsedS = 0;
  state.totalDecays = 0;
  state.totalDepositedThermalEnergyJ = 0;
  state.thermalPowerW = 0;
  state.maxNucleonRelError = 0;
  state.medium = 'vacuum';
  state.refractiveIndex = 1.0;
  state.descriptorSignature = null;
  state.remainingAtomsByKey.clear();
  state.inventoryByKey?.clear?.();
  state.lastSnapshot = null;
  const zeros = new Float32Array(CHERENKOV_SOURCES_VEC4_COUNT * 4);
  keyDevice.queue.writeBuffer(state.cherenkovSourcesBuffer, 0, zeros);
  return true;
}

export function destroySphNuclearCherenkovGpuResources(device) {
  if (!device) return false;
  const keyDevice = unwrapWebGpuCacheDevice(device);
  const state = deviceStateCache.get(keyDevice);
  if (!state) return false;
  state.paramsBuffer?.destroy?.();
  state.rigidParamsBuffer?.destroy?.();
  state.sourceSpecsBuffer?.destroy?.();
  state.centroidAccumBuffer?.destroy?.();
  state.cherenkovSourcesBuffer?.destroy?.();
  state.dummyExactEnergyBuffer?.destroy?.();
  state.dummyRigidFramesBuffer?.destroy?.();
  deviceStateCache.delete(keyDevice);
  return true;
}

function buildLiveRuntimeSnapshot(state) {
  let anyActive = false;
  let peakPhotons = 0;
  let dominant = null;
  const perSource = [];
  for (const src of state.sources) {
    const ch = evaluateCherenkovClosure({
      beta: src.beta,
      refractiveIndex: state.refractiveIndex,
      chargeZ: 1
    });
    const rec = {
      bodyId: src.bodyId,
      domainId: src.domainId,
      material: src.material,
      materialId: src.materialId,
      isotope: src.isotope,
      daughterIsotope: src.daughterIsotope,
      mode: src.mode,
      centerM: [...src.centerM],
      radiusM: src.radiusM,
      attenuationRangeM: src.attenuationRangeM,
      secondaryElectronMeV: src.secondaryElectronMeV,
      beta: src.beta,
      thresholdBeta: ch.thresholdBeta,
      refractiveIndex: state.refractiveIndex,
      active: ch.active,
      cherenkovAngleDeg: ch.cherenkovAngleDeg,
      photonsPerMeter: ch.photonsPerMeter,
      srgb: [...ch.srgb]
    };
    perSource.push(rec);
    if (ch.active) {
      anyActive = true;
      if (ch.photonsPerMeter >= peakPhotons) {
        peakPhotons = ch.photonsPerMeter;
        dominant = rec;
      }
    }
  }
  return Object.freeze({
    schema: SPH_NUCLEAR_CHERENKOV_GPU_SCHEMA,
    enabled: state.activeSourceCount > 0,
    backend: 'webgpu',
    medium: state.medium,
    refractiveIndex: state.refractiveIndex,
    elapsedS: state.elapsedS,
    sourceCount: state.activeSourceCount,
    isotopes: Object.freeze(state.sources.map((s) => s.isotope)),
    totalDecays: state.totalDecays,
    totalDepositedThermalEnergyJ: state.totalDepositedThermalEnergyJ,
    thermalPowerW: state.thermalPowerW,
    nucleonConservationRelError: state.maxNucleonRelError,
    cherenkovActive: anyActive,
    cherenkovBeta: dominant?.beta ?? (perSource[0]?.beta ?? 0),
    cherenkovThresholdBeta: dominant?.thresholdBeta ?? (1 / Math.max(1, state.refractiveIndex)),
    cherenkovAngleDeg: dominant?.cherenkovAngleDeg ?? 0,
    cherenkovPhotonsPerMeter: dominant?.photonsPerMeter ?? 0,
    cherenkovSrgb: Object.freeze(dominant ? [...dominant.srgb] : [0, 0, 0]),
    sources: Object.freeze(perSource),
    closureBacked: true,
    validation: Object.freeze({
      scientificValidation: false,
      nuclearBenchmarkValidated: false,
      opticalValidation: false
    })
  });
}

/**
 * Seed initial radioactive source positions into GPU buffers (so even paused frame 0
 * renders true 3D volumetric Cherenkov light around live particle positions).
 * Dormant (`sources.length === 0`): performs zero allocations and clears any prior state.
 */
export function seedSphNuclearCherenkovSources(device, {
  nuclearDescriptor = null,
  stateBuffer = null,
  identityBuffer = null,
  rigidFamily = null,
  particleCount = 0
} = {}) {
  const sources = Array.isArray(nuclearDescriptor?.sources) ? nuclearDescriptor.sources : [];
  if (!device || sources.length === 0) {
    clearSphNuclearCherenkovState(device);
    return null;
  }
  const state = ensureNuclearGpuState(device);
  const clamped = sources.slice(0, SPH_NUCLEAR_CHERENKOV_MAX_SOURCES);
  state.activeSourceCount = clamped.length;
  state.sources = clamped.map((s) => ({ ...s, centerM: [...(s.centerM || [0, 0, 0])] }));
  state.medium = nuclearDescriptor.medium || 'vacuum';
  state.refractiveIndex = Number(nuclearDescriptor.refractiveIndex) || 1.0;
  state.descriptorSignature = nuclearCherenkovDescriptorSignature(nuclearDescriptor);
  state.elapsedS = 0;
  state.totalDecays = 0;
  state.totalDepositedThermalEnergyJ = 0;
  state.thermalPowerW = 0;
  state.maxNucleonRelError = 0;
  state.remainingAtomsByKey.clear();
  state.inventoryByKey.clear();
  state.mergedChannels = { ...NUCLEAR_DECAY_CHANNELS };

  const initBuf = new Float32Array(CHERENKOV_SOURCES_VEC4_COUNT * 4);
  const nRgbInit = Array.isArray(nuclearDescriptor?.refractiveIndexRgb) && nuclearDescriptor.refractiveIndexRgb.length >= 3
    ? nuclearDescriptor.refractiveIndexRgb
    : [state.refractiveIndex, state.refractiveIndex, state.refractiveIndex];
  initBuf[0] = clamped.length;
  initBuf[1] = Number(nRgbInit[0]) || 0;
  initBuf[2] = Number(nRgbInit[1]) || 0;
  initBuf[3] = Number(nRgbInit[2]) || 0;
  for (let i = 0; i < clamped.length; i += 1) {
    const s = clamped[i];
    const key = `${i}:${s.bodyId ?? ''}:${s.domainId ?? 0}:${s.isotope ?? ''}`;
    const initAtoms = Number(s.initialAtomCount) || 0;
    state.remainingAtomsByKey.set(key, initAtoms);
    if (s.isotope) {
      const ch0 = resolveNuclearDecayChannel(s.isotope, null, { channels: state.mergedChannels });
      if (ch0 && ch0.mode !== 'stable') {
        state.mergedChannels[ch0.isotope] = ch0;
        const chain = deriveNuclearDecayChain(ch0.Z, ch0.A, { maxDepth: 16, channels: state.mergedChannels });
        for (const stepCh of chain.steps) {
          state.mergedChannels[stepCh.isotope] = stepCh;
        }
        state.inventoryByKey.set(key, [{ isotope: ch0.isotope, A: ch0.A, atomCount: initAtoms }]);
      }
    }
    const base = (1 + i * 2) * 4;
    initBuf[base + 0] = Number(s.centerM?.[0]) || 0;
    initBuf[base + 1] = Number(s.centerM?.[1]) || 0;
    initBuf[base + 2] = Number(s.centerM?.[2]) || 0;
    initBuf[base + 3] = Math.max(0.02, Number(s.radiusM) || 0.12);
    // Volumetric radiance scale derived monotonically from relativistic activity
    const activityBq = (Number(s.initialAtomCount) || 0) * (Number(s.lambdaPerS) || 0);
    const radianceScale = activityBq > 0
      ? Math.min(24.0, Math.max(1.5, Math.log10(Math.max(10, activityBq)) * 1.15))
      : 0;
    initBuf[base + 4] = Number(s.beta) || 0;
    initBuf[base + 5] = Math.max(0.02, Number(s.attenuationRangeM) || 0.18);
    initBuf[base + 6] = radianceScale;
    initBuf[base + 7] = s.beta > 0 && activityBq > 0 ? 1.0 : 0.0;
  }
  state.device.queue.writeBuffer(state.cherenkovSourcesBuffer, 0, initBuf);

  // Immediately reduce live centroids from the GPU particle / rigid-body buffers if available (0 thermal heat applied at t=0)
  if (stateBuffer && identityBuffer && particleCount > 0) {
    const enc = state.device.createCommandEncoder({ label: 'ulg-sph-nuclear-seed-centroids' });
    encodeSphNuclearDecayAndCherenkovTick(state.device, enc, {
      stateBuffer,
      identityBuffer,
      rigidFamily,
      particleCount,
      dtS: 0,
      nuclearDescriptor
    });
    state.device.queue.submit([enc.finish()]);
  }
  state.lastSnapshot = buildLiveRuntimeSnapshot(state);
  return state.lastSnapshot;
}

function resolveRigidBodyIndexForSource(src, rigidFamily, usedRigidIndices) {
  if (!rigidFamily || rigidFamily.destroyed || !(rigidFamily.bodyCount > 0)) return -1;
  const sourceIds = Array.isArray(rigidFamily.sourceBodyIds) ? rigidFamily.sourceBodyIds : [];
  const mats = Array.isArray(rigidFamily.materials) ? rigidFamily.materials : [];
  const wantId = String(src?.bodyId || '').trim();
  if (wantId) {
    for (let r = 0; r < rigidFamily.bodyCount; r += 1) {
      if (usedRigidIndices.has(r)) continue;
      if (String(sourceIds[r] || '').trim() === wantId) {
        usedRigidIndices.add(r);
        return r;
      }
    }
  }
  const wantMat = String(src?.material || '').trim().toLowerCase();
  if (wantMat) {
    for (let r = 0; r < rigidFamily.bodyCount; r += 1) {
      if (usedRigidIndices.has(r)) continue;
      if (String(mats[r] || '').trim().toLowerCase() === wantMat) {
        usedRigidIndices.add(r);
        return r;
      }
    }
  }
  return -1;
}

/**
 * Encode ONE single coalesced GPU compute pass for nuclear decay thermal energy
 * deposition into live resident particle states (and exact 2^-149 energy ledger
 * when present) plus live 3D centroid reduction (across BOTH fluid particles AND
 * A5 coherent rigid bodies) for volumetric Cherenkov rendering.
 *
 * Returns `null` with ZERO GPU work when no radioactive sources exist.
 */
export function encodeSphNuclearDecayAndCherenkovTick(device, encoder, {
  stateBuffer,
  identityBuffer,
  exactEnergyBuffer = null,
  rigidFamily = null,
  particleCount = 0,
  dtS = 0,
  nuclearDescriptor = null
} = {}) {
  const sources = Array.isArray(nuclearDescriptor?.sources) ? nuclearDescriptor.sources : [];
  if (!device || !encoder || !stateBuffer || !identityBuffer || !(particleCount > 0) || sources.length === 0) {
    return null;
  }
  const state = ensureNuclearGpuState(device);
  const clamped = sources.slice(0, SPH_NUCLEAR_CHERENKOV_MAX_SOURCES);
  const dt = Math.max(0, Number(dtS) || 0);
  const wantSig = nuclearCherenkovDescriptorSignature(nuclearDescriptor);
  if (state.descriptorSignature && wantSig && state.descriptorSignature !== wantSig) {
    state.elapsedS = 0;
    state.totalDecays = 0;
    state.totalDepositedThermalEnergyJ = 0;
    state.thermalPowerW = 0;
    state.maxNucleonRelError = 0;
    state.medium = 'vacuum';
    state.refractiveIndex = 1.0;
    state.remainingAtomsByKey.clear();
    state.inventoryByKey.clear();
    state.mergedChannels = { ...NUCLEAR_DECAY_CHANNELS };
    state.sources = clamped.map((s) => ({ ...s, centerM: [...(s.centerM || [0, 0, 0])] }));
  } else if (state.sources.length !== clamped.length || !state.descriptorSignature) {
    if (!state.descriptorSignature) {
      state.medium = 'vacuum';
      state.refractiveIndex = 1.0;
    }
    state.sources = clamped.map((s) => ({ ...s, centerM: [...(s.centerM || [0, 0, 0])] }));
  }
  state.descriptorSignature = wantSig;
  state.activeSourceCount = clamped.length;
  state.medium = nuclearDescriptor.medium || state.medium;
  state.refractiveIndex = Number(nuclearDescriptor.refractiveIndex) || state.refractiveIndex;

  const validRigid = rigidFamily && !rigidFamily.destroyed && rigidFamily.frameBuffer && rigidFamily.bodyCount > 0
    ? rigidFamily
    : null;
  const usedRigidIndices = new Set();

  const mediumDensityKgM3 = Number(nuclearDescriptor?.mediumDensityKgPerM3) > 0
    ? Number(nuclearDescriptor.mediumDensityKgPerM3)
    : 0;
  const enableRadialGamma = dt > 0 && mediumDensityKgM3 > 0 && nuclearDescriptor?.radialGammaHeating !== false;
  let anyRigidHeated = false;

  const specs = new Float32Array(SPH_NUCLEAR_CHERENKOV_MAX_SOURCES * SOURCE_SPECS_FLOATS_PER_SOURCE);
  let stepDecays = 0;
  let stepDepositedJ = 0;
  let stepPowerW = 0;

  for (let i = 0; i < clamped.length; i += 1) {
    const src = clamped[i];
    const key = `${i}:${src.bodyId ?? ''}:${src.domainId ?? 0}:${src.isotope ?? ''}`;
    let decayed = 0;
    let remaining = 0;
    let energyReleasedJ = 0;
    let depositedJ = 0;
    let activityBq = 0;

    // Multi-step Bateman daughter decay chain tracking via stepIsotopeInventoryLedger when
    // channel metadata matches; preserves exact single-source override parameters when passed.
    const lambda = Math.max(0, Number(src.lambdaPerS) || 0);
    const qMeV = Math.max(0, Number(src.qValueMeV) || 0);
    const depFrac = parseLocalDepositionFraction(src.localDepositionFraction);
    if (src.isotope && !state.inventoryByKey.has(key)) {
      const chInit = resolveNuclearDecayChannel(src.isotope, null, { channels: state.mergedChannels });
      if (chInit && chInit.mode !== 'stable') {
        state.mergedChannels[chInit.isotope] = chInit;
        const chain = deriveNuclearDecayChain(chInit.Z, chInit.A, { maxDepth: 16, channels: state.mergedChannels });
        for (const stepCh of chain.steps) {
          state.mergedChannels[stepCh.isotope] = stepCh;
        }
        state.inventoryByKey.set(key, [{ isotope: chInit.isotope, A: chInit.A, atomCount: Number(src.initialAtomCount) || 0 }]);
      }
    }
    const existingInv = state.inventoryByKey.get(key);
    const chParent = existingInv ? state.mergedChannels[src.isotope] : null;
    const customParentOverride = Boolean(
      chParent
      && ((lambda > 0 && Math.abs(lambda - (Math.LN2 / chParent.halfLifeS)) > 1e-3 * lambda)
        || (qMeV > 0 && Math.abs(qMeV - chParent.qValueMeV) > 1e-3 * qMeV)
        || Math.abs(depFrac - parseLocalDepositionFraction(chParent.localDepositionFraction)) > 1e-3)
    );
    if (existingInv && chParent && !customParentOverride) {
      const ledger = stepIsotopeInventoryLedger(existingInv, dt, { channels: state.mergedChannels });
      state.inventoryByKey.set(key, ledger.nextInventory.map((item) => ({ ...item })));
      decayed = ledger.totalDecays;
      energyReleasedJ = ledger.totalReleasedEnergyJ;
      depositedJ = ledger.depositedThermalEnergyJ;
      if (ledger.nucleonConservationRelError > state.maxNucleonRelError) {
        state.maxNucleonRelError = ledger.nucleonConservationRelError;
      }
      for (const item of ledger.nextInventory) {
        const chItem = state.mergedChannels[item.isotope];
        if (chItem && chItem.mode !== 'stable' && chItem.halfLifeS > 0) {
          activityBq += item.atomCount * (Math.LN2 / chItem.halfLifeS);
          if (item.isotope === src.isotope) remaining = item.atomCount;
        }
      }
      state.remainingAtomsByKey.set(key, remaining);
    } else {
      const prevAtoms = state.remainingAtomsByKey.has(key)
        ? state.remainingAtomsByKey.get(key)
        : (Number(src.initialAtomCount) || 0);
      decayed = dt > 0 && lambda > 0 && prevAtoms > 0
        ? prevAtoms * (-Math.expm1(-lambda * dt))
        : 0;
      remaining = Math.max(0, prevAtoms - decayed);
      const nucleonErr = prevAtoms > 0
        ? Math.abs((remaining + decayed) - prevAtoms) / prevAtoms
        : 0;
      if (nucleonErr > state.maxNucleonRelError) state.maxNucleonRelError = nucleonErr;
      state.remainingAtomsByKey.set(key, remaining);
      energyReleasedJ = decayed * qMeV * MEV_TO_JOULE;
      depositedJ = energyReleasedJ * depFrac;
      activityBq = remaining * lambda;
    }

    const nonlocalEnergyJ = Math.max(0, energyReleasedJ - depositedJ);
    const attenRangeM = Math.max(0.02, Number(src.attenuationRangeM) || 0.18);
    const nonlocalPrefactor = enableRadialGamma && nonlocalEnergyJ > 0
      ? nonlocalEnergyJ / (4.0 * Math.PI * mediumDensityKgM3 * attenRangeM)
      : 0;

    const massKg = Math.max(1e-12, Number(src.massKg) || 1);
    const deltaSpecificEnergyJPerKg = depositedJ / massKg;
    stepDecays += decayed;
    stepDepositedJ += depositedJ + (enableRadialGamma ? nonlocalEnergyJ : 0);
    if (dt > 0) stepPowerW += (depositedJ + (enableRadialGamma ? nonlocalEnergyJ : 0)) / dt;

    const radianceScale = activityBq > 0
      ? Math.min(24.0, Math.max(1.5, Math.log10(Math.max(10, activityBq)) * 1.15))
      : 0;
    const rigidIdx = resolveRigidBodyIndexForSource(src, validRigid, usedRigidIndices);
    if (rigidIdx >= 0 && deltaSpecificEnergyJPerKg > 0) {
      anyRigidHeated = true;
    }

    const b = i * SOURCE_SPECS_FLOATS_PER_SOURCE;
    const rawDomainId = Number(src.domainId);
    specs[b + 0] = Number.isFinite(rawDomainId) && rawDomainId >= 0.5 && rawDomainId <= 4294967040
      ? Math.round(rawDomainId)
      : 0;
    specs[b + 1] = deltaSpecificEnergyJPerKg;
    specs[b + 2] = Math.max(0.02, Number(src.radiusM) || 0.12);
    specs[b + 3] = Number(src.beta) || 0;
    specs[b + 4] = attenRangeM;
    specs[b + 5] = radianceScale;
    specs[b + 6] = src.beta > 0 && activityBq > 0 ? 1.0 : 0.0;
    specs[b + 7] = rigidIdx;
    specs[b + 8] = nonlocalPrefactor;
    specs[b + 9] = nonlocalEnergyJ;
    specs[b + 10] = 0;
    specs[b + 11] = 0;
  }

  state.elapsedS += dt;
  state.totalDecays += stepDecays;
  state.totalDepositedThermalEnergyJ += stepDepositedJ;
  if (dt > 0) state.thermalPowerW = stepPowerW;

  const nRgbTick = Array.isArray(nuclearDescriptor?.refractiveIndexRgb) && nuclearDescriptor.refractiveIndexRgb.length >= 3
    ? nuclearDescriptor.refractiveIndexRgb
    : [state.refractiveIndex, state.refractiveIndex, state.refractiveIndex];
  const heatMask = (dt > 0 ? 1 : 0) | (enableRadialGamma ? 2 : 0);
  const pAb = new ArrayBuffer(32);
  new Uint32Array(pAb, 0, 5).set([
    particleCount >>> 0,
    clamped.length >>> 0,
    heatMask >>> 0,
    exactEnergyBuffer ? 1 : 0,
    validRigid ? (validRigid.bodyCount >>> 0) : 0
  ]);
  new Float32Array(pAb, 20, 3).set([
    Number(nRgbTick[0]) || 0,
    Number(nRgbTick[1]) || 0,
    Number(nRgbTick[2]) || 0
  ]);
  state.device.queue.writeBuffer(state.paramsBuffer, 0, pAb);
  state.device.queue.writeBuffer(state.sourceSpecsBuffer, 0, specs);

  const exactBuf = exactEnergyBuffer || state.dummyExactEnergyBuffer;
  const rigidBuf = validRigid ? validRigid.frameBuffer : state.dummyRigidFramesBuffer;
  const bg = createCachedExplicitBindGroup(state.device, {
    label: 'ulg-sph-nuclear-cherenkov-bg',
    layout: state.pipes.deposit.bindGroupLayout,
    entries: [
      { binding: 0, resource: { buffer: state.paramsBuffer } },
      { binding: 1, resource: { buffer: state.sourceSpecsBuffer } },
      { binding: 2, resource: { buffer: stateBuffer } },
      { binding: 3, resource: { buffer: identityBuffer } },
      { binding: 4, resource: { buffer: state.centroidAccumBuffer } },
      { binding: 5, resource: { buffer: state.cherenkovSourcesBuffer } },
      { binding: 6, resource: { buffer: exactBuf } },
      { binding: 7, resource: { buffer: rigidBuf } }
    ]
  });

  // Prepare rigid-body member decay heating inside the SAME compute pass when a rigid source is radioactive
  let rigidBg = null;
  let rigidMemberCount = 0;
  if (
    anyRigidHeated
    && dt > 0
    && validRigid?.thermalStage?.thermoBuffer
    && validRigid?.memberBuffer
    && validRigid.memberCount > 0
  ) {
    rigidMemberCount = validRigid.memberCount >>> 0;
    const sb = validRigid.thermal?.solidBranch ?? {
      referenceTemperatureK: 293.15,
      referenceInternalEnergyJPerKg: 0,
      cvJPerKgK: 450,
      energyMaxJPerKg: 3.4e38
    };
    const lb = validRigid.thermal?.liquidBranch ?? {
      referenceTemperatureK: Number(validRigid.thermal?.meltTemperatureK) || 1768,
      referenceInternalEnergyJPerKg: sb.energyMaxJPerKg,
      cvJPerKgK: sb.cvJPerKgK || 450,
      energyMinJPerKg: sb.energyMaxJPerKg
    };
    const rAb = new ArrayBuffer(RIGID_NUCLEAR_PARAMS_BYTES);
    new Uint32Array(rAb, 0, 4).set([rigidMemberCount, clamped.length >>> 0, 0, 0]);
    new Float32Array(rAb, 16, 12).set([
      Number(sb.referenceTemperatureK) || 293.15,
      Number(sb.referenceInternalEnergyJPerKg) || 0,
      Math.max(1, Number(sb.cvJPerKgK) || 450),
      Number(sb.energyMaxJPerKg) || 3.4e38,
      Number(lb.referenceTemperatureK) || 1768,
      Number(lb.referenceInternalEnergyJPerKg) || 0,
      Math.max(1, Number(lb.cvJPerKgK) || 450),
      Number(lb.energyMinJPerKg) || 3.4e38,
      Number(validRigid.thermal?.meltTemperatureK) || 1768,
      0, 0, 0
    ]);
    state.device.queue.writeBuffer(state.rigidParamsBuffer, 0, rAb);
    rigidBg = createCachedExplicitBindGroup(state.device, {
      label: 'ulg-sph-nuclear-rigid-deposit-bg',
      layout: state.pipes.rigidDeposit.bindGroupLayout,
      entries: [
        { binding: 0, resource: { buffer: state.rigidParamsBuffer } },
        { binding: 1, resource: { buffer: state.sourceSpecsBuffer } },
        { binding: 2, resource: { buffer: validRigid.memberBuffer } },
        { binding: 3, resource: { buffer: validRigid.thermalStage.thermoBuffer } }
      ]
    });
  }

  const pass = encoder.beginComputePass({ label: 'ulg-sph-nuclear-decay-and-cherenkov-pass' });
  pass.setPipeline(state.pipes.clear.pipeline);
  pass.setBindGroup(0, bg);
  pass.dispatchWorkgroups(1);

  pass.setPipeline(state.pipes.deposit.pipeline);
  pass.setBindGroup(0, bg);
  pass.dispatchWorkgroups(Math.max(1, Math.ceil(particleCount / 64)));

  pass.setPipeline(state.pipes.finalize.pipeline);
  pass.setBindGroup(0, bg);
  pass.dispatchWorkgroups(1);

  if (enableRadialGamma) {
    pass.setPipeline(state.pipes.radialGamma.pipeline);
    pass.setBindGroup(0, bg);
    pass.dispatchWorkgroups(Math.max(1, Math.ceil(particleCount / 64)));
  }

  if (rigidBg && rigidMemberCount > 0) {
    pass.setPipeline(state.pipes.rigidDeposit.pipeline);
    pass.setBindGroup(0, rigidBg);
    pass.dispatchWorkgroups(Math.max(1, Math.ceil(rigidMemberCount / 64)));
  }
  pass.end();

  state.lastSnapshot = buildLiveRuntimeSnapshot(state);
  return state.lastSnapshot;
}

/**
 * Create the GPU 3D world-space volumetric Cherenkov renderer that draws inside
 * ULG's existing refractive dielectric front pass (0 extra render passes!).
 */
export function createSphCherenkovVolumetricRenderer(device, {
  colorFormat,
  depthFormat = 'depth24plus'
} = {}) {
  const keyDevice = unwrapWebGpuCacheDevice(device);
  const isSrgbTarget = String(colorFormat || '').toLowerCase().endsWith('-srgb');
  const shaderCode = isSrgbTarget
    ? SPH_CHERENKOV_DIELECTRIC_VOLUME_WGSL.replace(
        'let emitted_display = pow(emitted_linear, vec3<f32>(1.0 / 2.2));',
        'let emitted_display = emitted_linear;'
      )
    : SPH_CHERENKOV_DIELECTRIC_VOLUME_WGSL;
  const shader = keyDevice.createShaderModule({
    label: 'ulg-sph-cherenkov-dielectric-volume',
    code: shaderCode
  });
  const dataLayout = keyDevice.createBindGroupLayout({
    label: 'ulg-sph-cherenkov-vol-data-layout',
    entries: [
      { binding: 0, visibility: SHADER_STAGE.VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 1, visibility: SHADER_STAGE.VERTEX | SHADER_STAGE.FRAGMENT, buffer: { type: 'uniform', minBindingSize: WORKER_NATIVE_SURFACE_UNIFORM_BYTES } },
      { binding: 2, visibility: SHADER_STAGE.FRAGMENT, buffer: { type: 'read-only-storage' } },
      { binding: 3, visibility: SHADER_STAGE.VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 4, visibility: SHADER_STAGE.VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 5, visibility: SHADER_STAGE.VERTEX, buffer: { type: 'uniform', minBindingSize: WORKER_NATIVE_SURFACE_MOTION_UNIFORM_BYTES } }
    ]
  });
  const volLayout = keyDevice.createBindGroupLayout({
    label: 'ulg-sph-cherenkov-vol-sources-layout',
    entries: [
      { binding: 0, visibility: SHADER_STAGE.FRAGMENT, texture: { sampleType: 'depth' } },
      { binding: 1, visibility: SHADER_STAGE.FRAGMENT, buffer: { type: 'read-only-storage' } }
    ]
  });
  const pipeline = keyDevice.createRenderPipeline({
    label: 'ulg-sph-cherenkov-dielectric-volume-pipeline',
    layout: keyDevice.createPipelineLayout({ bindGroupLayouts: [dataLayout, volLayout] }),
    vertex: { module: shader, entryPoint: 'vs_main' },
    fragment: {
      module: shader,
      entryPoint: 'fs_main',
      targets: [{
        format: colorFormat,
        // Strictly monotonic energy-conserving screen-additive volumetric emission inside 3D dielectric pixels only
        blend: {
          color: { srcFactor: 'one', dstFactor: 'one-minus-src', operation: 'add' },
          alpha: { srcFactor: 'zero', dstFactor: 'one', operation: 'add' }
        }
      }]
    },
    primitive: { topology: 'triangle-list', cullMode: 'back' },
    depthStencil: {
      format: depthFormat,
      depthWriteEnabled: false,
      depthCompare: 'less-equal'
    }
  });

  const emptyMotion = keyDevice.createBuffer({
    label: 'ulg-sph-cherenkov-empty-motion',
    size: 16,
    usage: GPU_BUFFER_USAGE.STORAGE
  });
  // Initialize via mappedAtCreation so renderer construction issues ZERO queue.writeBuffer calls
  // (preserves strict transactional staging isolation before candidate admission).
  const emptyPackedNormals = keyDevice.createBuffer({
    label: 'ulg-sph-cherenkov-empty-packed-normals',
    size: 16,
    usage: GPU_BUFFER_USAGE.STORAGE,
    mappedAtCreation: true
  });
  new Uint32Array(emptyPackedNormals.getMappedRange()).set([
    0x80008000, 0x80008000, 0x80008000, 0x80008000
  ]);
  emptyPackedNormals.unmap();
  const zeroMotionUniform = keyDevice.createBuffer({
    label: 'ulg-sph-cherenkov-zero-motion-uniform',
    size: WORKER_NATIVE_SURFACE_MOTION_UNIFORM_BYTES,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });
  let disposed = false;
  let cachedBg1 = null;
  let cachedBg1BackDepthView = null;
  let cachedBg1SourcesBuffer = null;

  function draw(pass, {
    compactPositionRowsBuffer,
    compactNormalRowsBuffer = null,
    drawIndirectRowsBuffer,
    drawIndirectOffsetBytes = 0,
    cameraUniformBuffer,
    opticalRecordsBuffer,
    motionFieldBuffer = null,
    motionUniformBuffer = null,
    backDepthView,
    cherenkovSourcesBuffer,
    cacheBg1 = true
  }) {
    if (
      drawIndirectOffsetBytes == null
      || typeof drawIndirectOffsetBytes === 'boolean'
      || (typeof drawIndirectOffsetBytes === 'string' && drawIndirectOffsetBytes.trim() === '')
      || (typeof drawIndirectOffsetBytes !== 'number' && typeof drawIndirectOffsetBytes !== 'string')
    ) {
      return false;
    }
    const indirectOffset = Number(drawIndirectOffsetBytes);
    const indirectBufferSize = typeof drawIndirectRowsBuffer?.size === 'number'
      ? drawIndirectRowsBuffer.size
      : null;
    if (
      disposed
      || !compactPositionRowsBuffer
      || !drawIndirectRowsBuffer
      || !cameraUniformBuffer
      || !opticalRecordsBuffer
      || !backDepthView
      || !cherenkovSourcesBuffer
      || !Number.isInteger(indirectOffset)
      || indirectOffset < 0
      || (indirectOffset % 4) !== 0
      || (indirectBufferSize !== null && (indirectOffset + 16) > indirectBufferSize)
    ) {
      return false;
    }
    const bg0 = createCachedExplicitBindGroup(keyDevice, {
      label: 'ulg-sph-cherenkov-vol-bg0',
      layout: dataLayout,
      entries: [
        { binding: 0, resource: { buffer: compactPositionRowsBuffer } },
        { binding: 1, resource: { buffer: cameraUniformBuffer } },
        { binding: 2, resource: { buffer: opticalRecordsBuffer } },
        { binding: 3, resource: { buffer: compactNormalRowsBuffer || emptyPackedNormals } },
        { binding: 4, resource: { buffer: motionFieldBuffer || emptyMotion } },
        { binding: 5, resource: { buffer: motionUniformBuffer || zeroMotionUniform } }
      ]
    });
    let bg1 = null;
    if (cacheBg1) {
      if (
        !cachedBg1
        || cachedBg1BackDepthView !== backDepthView
        || cachedBg1SourcesBuffer !== cherenkovSourcesBuffer
      ) {
        cachedBg1 = keyDevice.createBindGroup({
          label: 'ulg-sph-cherenkov-vol-bg1',
          layout: volLayout,
          entries: [
            { binding: 0, resource: backDepthView },
            { binding: 1, resource: { buffer: cherenkovSourcesBuffer } }
          ]
        });
        cachedBg1BackDepthView = backDepthView;
        cachedBg1SourcesBuffer = cherenkovSourcesBuffer;
      }
      bg1 = cachedBg1;
    } else {
      bg1 = keyDevice.createBindGroup({
        label: 'ulg-sph-cherenkov-vol-bg1-ephemeral',
        layout: volLayout,
        entries: [
          { binding: 0, resource: backDepthView },
          { binding: 1, resource: { buffer: cherenkovSourcesBuffer } }
        ]
      });
    }
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, bg0);
    pass.setBindGroup(1, bg1);
    pass.drawIndirect(drawIndirectRowsBuffer, indirectOffset);
    return true;
  }

  return {
    draw,
    dispose() {
      if (disposed) return;
      disposed = true;
      cachedBg1 = null;
      cachedBg1BackDepthView = null;
      cachedBg1SourcesBuffer = null;
      emptyMotion.destroy();
      emptyPackedNormals.destroy();
      zeroMotionUniform.destroy();
    }
  };
}
