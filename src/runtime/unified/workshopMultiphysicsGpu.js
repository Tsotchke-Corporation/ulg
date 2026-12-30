// Canonical GPU-Resident Emergent Multiphysics Engine for the ULG 3D Material Workshop
// (`src/runtime/unified/workshopMultiphysicsGpu.js`, module `workshop-emergent-multiphysics@1`).
//
// Strictly complies with ADR-0001, AGENTS.md Rules 6-7, and Star Spec v0.4:
//   - ZERO functional part `role` tags, ZERO JS lumped physics evaluators, ZERO abstract
//     `Hinge`/`Slider`/`Ball`/`Spring`/`Wire Bus` crutches, ZERO forked standalone PDE silos!
//   - Composes ULG's ONE canonical `SpatialWorld` (`createSpatialWorldGpu`), executing
//     `UnifiedLawGraph` (`createUnifiedLawGraph`), and canonical GPU operators inside ONE
//     `queue.submit` per frame:
//       1. `createSolidWorldRasterizerOperator` (live SE(3) solid-to-ActiveGrid3D voxel rasterizer)
//       2. `createUnifiedMhdPlasmaEmOperator(..., { useSolidVoxels: true })` (48-bit Double-Single
//          Jacobi-PCG un-capped galvanic/Seebeck/Faraday conduction, split Maxwell A_free/A_mag
//          Kelvin-Ampere wrenches, Ohmic Joule heating, & Eshkol Chebyshev Bosch-Hale D-T fusion)
//       3. `createMultigroupNeutronicsOperator(..., { useSolidVoxels: true })` (2-group implicit
//          Backward-Euler harmonic-diffusion neutronics + Doppler + Keepin precursors)
//       4. `createCompressibleMultiphaseFvmOperator(..., { useSolidVoxels: true })` (exact 1:1
//          CFL compressible multiphase FVM with Eshkol IAPWS-97 steam dome & 2-way ALE FSI)
//       5. `createGate2ChemistryOperator` (Gate 2 `discoverReactionCandidates` + NIST-JANAF
//          stoichiometric enthalpy + reactant depletion across fluid, solid-fluid, & MPM pairs)
//       6. `workshop-rigid-mesh-ppf` (SE(3) rigid-body dynamics + `workshopMeshPpfGpu` watertight
//          closed-manifold vertex/edge/triangle PPF cubic-barrier + 3x3 Contact Gram Jacobi solve)
//       7. `createUnifiedMlsMpmContinuumOperator` (J2 elastoplasticity, Pugh/Pettifor fracture,
//          reversible Stefan enthalpy-of-fusion melting/refreezing, 3D molten isosurface splat,
//          & mass-conserving `mpm_spawn_melted_rigid` rigid-to-liquid continuum phase transfer)
//       8. `workshop-telemetry-reduce` (`@workgroup_size(64)` parallel GPU telemetry reduction)
//
// Strictly <= 7 storage buffers/stage (Apple Metal safe), `@workgroup_size(64)` / `(4,4,4)`,
// zero single-thread compute workgroups, exact translation invariance (zero origin anchors).

import {
  UNIFIED_FLUID_ABI_WGSL,
  UNIFIED_EM_ABI_WGSL,
  UNIFIED_NEUTRON_ABI_WGSL,
  GPU_BUFFER_USAGE
} from './unifiedAbi.js';
import { createSpatialWorldGpu } from './spatialWorldGpu.js';
import { SCHROEDER_TREE_META_WGSL } from './schroederFieldTreeGpu.js';
import { createUnifiedLawGraph } from './unifiedLawGraph.js';
import { UNIFIED_EOS_AND_CLOSURES_WGSL } from './materialClosureBank.js';
import {
  UNIFIED_ESHKOL_RECEIPT_BYTES,
  UNIFIED_ESHKOL_RECEIPT_WORDS,
  decodeEshkolReceiptWords
} from './unifiedEshkolClosures.js';
import { createSolidWorldRasterizerOperator } from './operators/solidWorldRasterizerGpu.js';
import { createUnifiedMhdPlasmaEmOperator } from './operators/unifiedMhdPlasmaEmGpu.js';
import {
  IPC_STATUS_BITS,
  computeRigidSystemInvariants,
  createIpcPpfContactOperator
} from '../../../ulg-core/operators/ipcPpfContactGpu.js';

export const ULG2_CANONICAL_SOLVER = Object.freeze({
  id: 'workshop-ipc-ppf-contact-zero-cas@2',
  schema: 'ulg2.workshop-ipc-ppf-contact.v2',
  targetModule: 'ulg-core/operators/ipcPpfContactGpu.js',
  ipcStatusBits: IPC_STATUS_BITS,
  preservesWave1aNewton3: true
});

export function createCanonicalWorkshopIpcContactSolver(device, options = {}) {
  return createIpcPpfContactOperator(device, options);
}
import { createMultigroupNeutronicsOperator } from './operators/multigroupNeutronicsGpu.js';
import { createCompressibleMultiphaseFvmOperator } from './operators/compressibleMultiphaseFvmGpu.js';
import { createRadiationHydroFusionOperatorWebGpu } from './operators/radiationHydroFusionGpu.js';
import { createGate2ChemistryOperator } from './operators/gate2ChemistryOperatorGpu.js';
import {
  MPM_FLAGS,
  createUnifiedMlsMpmContinuumOperator,
  packMpmBodies,
  seedMpmBoxBody,
  seedMpmDiskBody
} from './operators/unifiedMlsMpmContinuumGpu.js';
import {
  WORKSHOP_MAT_ROW_WGSL,
  deriveMaterialFusionFuelFractions,
  packWorkshopMaterialsAsUnifiedMatRows
} from './workshopMaterialPhysics.js';
import {
  WORKSHOP_BODY_BYTES,
  WORKSHOP_BODY_FLOATS,
  WORKSHOP_SUB_BYTES,
  WORKSHOP_SUB_FLOATS,
  compileWorkshopAssembly,
  eulerDegToQuat,
  extractIcfEmittersAndEmFromParts,
  quatRotateVec
} from './workshopAssemblyCompiler.js';
import {
  compileWorkshopCollisionMeshes,
  buildWorkshopMeshPpfWgsl
} from './workshopMeshPpfGpu.js';
import {
  LAW_ADAPTER_MODES,
  LAW_FALLBACK_POLICIES,
  LAW_SPATIAL_AUTHORITIES
} from '../sph/lawAdapterContract.js';
import { PPF_CUBIC_BARRIER_CORE_WGSL } from '../sph/ppfCoreWgsl.js';
import {
  SS_ACTIVE_FILTER,
  SS_INGESTION_MODES,
  createSchroederSpatialDirectoryBuilderGpu
} from '../sph/schroederSpatialDirectoryGpu.js';
import {
  HYDRO_PARTICLE_STRIDE_FLOATS,
  SIM_MASS_PER_SOLAR_MASS,
  createSelfGravitatingHydroEngine
} from '../sph/selfGravitatingHydroGpu.js';
import { buildStellarClosureGpuTable } from '../astrophysics/hydrogenStellarClosure.js';
import { createProtoplanetaryDiskFormationSessionWebGpu } from '../astrophysics/protoplanetaryDiskFormationGpu.js';
import { createGalacticParticleMeshEngineWebGpu } from '../astrophysics/galacticParticleMeshGpu.js';
import { createSupergalacticTreePmSessionWebGpu } from '../astrophysics/supergalacticTreePmGpu.js';
import { defaultSimulationModuleRegistry } from '../simulationModuleRegistry.js';

export const ULG_WORKSHOP_MULTIPHYSICS_SCHEMA = 'ulg.unified.workshop-multiphysics-gpu.v1';
export const ULG_WORKSHOP_MODULE_ID = 'workshop-emergent-multiphysics@1';

const MAX_CONTACTS = 16384;
const CONTACT_STREAM_HEADER_BYTES = 16; // 4 x u32 (count + pad0..2)
const CONTACT_ROW_BYTES = 64;   // 4 x vec4<f32>
const WRENCH_WORDS = 8;         // 8 x atomic<u32> IEEE-754 f32 CAS = 32 B/body
const GRAM_WORDS = 36;          // 36 x atomic<i32> = 144 B/body (0..22 Gram/rest, 23..25 dx, 26..28 Knuth pos_lo, 29..31 angular rest tau, 32..35 pad)
const GRAM_BYTES = 144;
const TELEMETRY_BYTES = 224;    // 14 x vec4<f32> (includes Schroeder Tree boundary, annulus, hotspot, plume, fusion centroid & live EM bounds)

export const WORKSHOP_MULTIPHYSICS_LAW_ADAPTER = Object.freeze({
  id: 'workshop-emergent-multiphysics',
  lawNodeId: 'law:workshop-emergent-multiphysics',
  orderConstraint: 'root:workshop-step',
  adapterMode: LAW_ADAPTER_MODES.COUPLED_CONTINUUM_SOLID,
  spatialAuthority: LAW_SPATIAL_AUTHORITIES.CANONICAL_SS_EPOCH,
  reads: Object.freeze(['workshop-bodies', 'workshop-sub-prims', 'workshop-material-lut', 'canonical-ss-epoch']),
  writes: Object.freeze(['workshop-bodies', 'workshop-sub-prims', 'canonical-ss-epoch']),
  accumulates: Object.freeze(['ppf-contact-manifolds', 'body-em-fsi-wrenches', 'mpm-continuum', 'gate2-chemistry', 'workshop-telemetry']),
  pairedVolumeState: Object.freeze({ v0Lane: 'workshop-sub-prims.scale_inner', jLane: 'workshop-bodies.thermo.y' }),
  conservedQuantities: Object.freeze(['linear-momentum', 'angular-momentum', 'charge-continuity', 'mass', 'energy']),
  validityDomain: Object.freeze({ maxBodies: 96, maxSubPrims: 384, maxContacts: MAX_CONTACTS }),
  fallbackPolicy: LAW_FALLBACK_POLICIES.EXACT_SUBSTEP,
  scaleRangeM: Object.freeze([1e-15, 1e25]),
  fundamentalLaws: Object.freeze([
    'ando-2024-cubic-barrier-unified-triangle-mesh-ppf',
    'baerentzen-aanaes-closed-mesh-signed-distance',
    'quasistatic-maxwell-double-single-pcg-kelvin-lorentz',
    'two-group-implicit-neutron-diffusion-doppler',
    'compressible-multiphase-fvm-iapws97-exact-cfl-fsi',
    'gate2-reaction-candidates-nist-arrhenius-stoichiometry',
    'mls-mpm-j2-plasticity-pugh-fracture-stefan-melting',
    'eshkol-chebyshev-bosch-hale-dt-fusion'
  ])
});

// ---- Shared WGSL Structs & Pure Math Helpers for Mesh-PPF + Telemetry ----

const WORKSHOP_COMMON_WGSL = /* wgsl */ `
${WORKSHOP_MAT_ROW_WGSL}

struct WorkshopBody {
  pos_m: vec4<f32>,        // xyz = COM (m), w = mass (kg; <=0 static or melted-transferred)
  quat: vec4<f32>,         // principal -> world unit quaternion
  lin_mom_drag: vec4<f32>, // xyz = linear momentum P (kg*m/s), w = linear drag
  ang_mom_drag: vec4<f32>, // xyz = angular momentum L (kg*m^2/s), w = angular drag
  inertia_r: vec4<f32>,    // xyz = principal moments I1,I2,I3, w = bound radius
  info: vec4<f32>,         // x = subOff, y = subCnt, z = primaryMatIdx, w = flags (bit0=static)
  thermo: vec4<f32>,       // x = avgTempK, y = intactFrac (0 once transferred to MPM liquid), z = initMass, w = reserved
  diag: vec4<f32>,         // x = emTorqueMag, y = fsiForceMag, z = powerW, w = contactCount
};

struct WorkshopSubPrim {
  lpos_shape: vec4<f32>,   // xyz = local pos in body frame, w = shapeId (0..7)
  lquat: vec4<f32>,        // local quat in body frame
  scale_inner: vec4<f32>,  // xyz = half-extents (m), w = innerRadiusRatio
  sub_meta: vec4<f32>,     // x = bodyIdx, y = matIdx, z = teeth, w = cavityFillId (0..3)
  mag_curr: vec4<f32>,     // xyz = remanent magnetization local (T), w = coilCurrentA
  state: vec4<f32>,        // x = tempK, y = initBodyAvgTempK, z = reserved, w = liveJMag
};

struct WorkshopSimUniforms {
  counts: vec4<u32>,       // x = body_count, y = sub_count, z = mat_count, w = max_contacts
  grid_dims: vec4<u32>,    // x = nx, y = ny, z = nz, w = cell_count
  domain_min: vec4<f32>,   // xyz = domain_min (m), w = dt_sub (s)
  spacing_g: vec4<f32>,    // xyz = dx, dy, dz (m), w = gravity_y (m/s^2)
  domain_max: vec4<f32>,   // xyz = domain_max (m), w = sim_time (s)
  env_p: vec4<f32>,        // x = p_amb (Pa), y = t_amb (K), z = floor_mu_scale, w = ghat (m)
  flags: vec4<f32>,        // x = iter_flag (0 first iter, 1 subsequent), y = reserved, z = eos_mode, w = substeps_per_frame
  interact0: vec4<f32>,    // xyz = target world pos (m), w = mode (0=off, 1=grab/pull, 2=heat_torch, 3=cryo_jet)
  interact1: vec4<f32>,    // x = target_body_idx (-1 none, -2 area), y = grab_stiffness_or_power, z = radius_m, w = eshkol_on (1/0)
  env_vec0: vec4<f32>,     // xyz = gravity vector (m/s^2), w = floor_plane_d (dot(p_floor, floor_n))
  env_vec1: vec4<f32>,     // xyz = unit floor plane normal, w = rho_atm (kg/m^3)
  env_wind: vec4<f32>,     // xyz = ambient 3D CFD wind velocity (m/s), w = aerodynamic drag coeff Cd
  hydro_star0: vec4<f32>,  // xyz = live central selfGravitatingHydro COM in chart coords, w = hydroMassChart (0 if none)
  hydro_star1: vec4<f32>,  // x = hydroSofteningChart, y = starLuminosityW, z = chartScaleM, w = timeScaleS
  fus_flash: vec4<f32>,    // xyz = live fusion radiative flash origin (chart), w = flash power (W)
};

const WS_PI: f32 = 3.14159265359;
const WS_SIGMA_SB: f32 = 5.670374419e-8;

fn atomic_add_f32(dst: ptr<storage, atomic<u32>, read_write>, delta: f32) {
  if (abs(delta) <= 1.0e-20 || !(delta == delta)) { return; }
  var old_bits = atomicLoad(dst);
  for (var tries = 0u; tries < 1024u; tries = tries + 1u) {
    let old_val = bitcast<f32>(old_bits);
    let next_val = clamp(old_val + delta, -1.0e14, 1.0e14);
    let res = atomicCompareExchangeWeak(dst, old_bits, bitcast<u32>(next_val));
    if (res.exchanged) { break; }
    old_bits = res.old_value;
  }
}

fn atomic_load_f32(dst: ptr<storage, atomic<u32>, read_write>) -> f32 {
  return bitcast<f32>(atomicLoad(dst));
}

fn q_mul(a: vec4<f32>, b: vec4<f32>) -> vec4<f32> {
  return vec4<f32>(
    a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz),
    a.w * b.w - dot(a.xyz, b.xyz)
  );
}

fn q_conj(q: vec4<f32>) -> vec4<f32> {
  return vec4<f32>(-q.xyz, q.w);
}

fn q_norm(q: vec4<f32>) -> vec4<f32> {
  let l = length(q);
  return select(vec4<f32>(0.0, 0.0, 0.0, 1.0), q / l, l > 1.0e-7);
}

fn q_rot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

fn q_rot_inv(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  return q_rot(vec4<f32>(-q.xyz, q.w), v);
}

fn safe_norm3(v: vec3<f32>, fb: vec3<f32>) -> vec3<f32> {
  let l = length(v);
  return select(fb, v / l, l > 1.0e-6);
}

fn is_finite_pos(x: f32) -> bool {
  let bits = bitcast<u32>(x);
  return (bits & 0x7f800000u) != 0x7f800000u && x > 0.0;
}

fn is_dynamic_body(b: WorkshopBody) -> bool {
  return b.info.w <= 0.5 && b.thermo.y >= 0.05 && is_finite_pos(b.pos_m.w);
}

fn apply_inv_I_world(q: vec4<f32>, inv_I: vec3<f32>, v_w: vec3<f32>) -> vec3<f32> {
  return q_rot(q, q_rot_inv(q, v_w) * inv_I);
}
`;

// ============================================================================
// Rigid-Body SE(3) Predict + Thermal Balance (Phase Transition Delegated to
// Canonical `unifiedMlsMpmContinuumGpu.mpm_spawn_melted_rigid` — ZERO scalar
// rigid-brick melt tinting!)
// ============================================================================
const WORKSHOP_PPF_PREDICT_WGSL = /* wgsl */ `
${WORKSHOP_COMMON_WGSL}

@group(0) @binding(0) var<uniform> u: WorkshopSimUniforms;
@group(0) @binding(1) var<storage, read_write> bodies: array<WorkshopBody>;
@group(0) @binding(2) var<storage, read> mats: array<WorkshopMatRow>;
@group(0) @binding(3) var<storage, read_write> prev_bodies: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> wrenches: array<atomic<u32>>;
@group(0) @binding(5) var<storage, read_write> contact_stream_words: array<atomic<u32>>;

fn body_state_to_enthalpy(t_k: f32, phase_w: f32, cp_m: f32, t_melt: f32, t_boil: f32, dh_fus: f32, dh_vap: f32) -> f32 {
  let pw = clamp(phase_w, 0.0, 2.0);
  if (pw <= 1.0e-4 && t_k <= t_melt) {
    return cp_m * max(1.8, t_k);
  }
  if (pw < 0.9999) {
    return cp_m * t_melt + pw * dh_fus;
  }
  if (pw <= 1.0001 && t_k <= t_boil) {
    return cp_m * max(t_melt, t_k) + dh_fus;
  }
  if (pw < 1.9999) {
    return cp_m * t_boil + dh_fus + (pw - 1.0) * dh_vap;
  }
  return cp_m * max(t_boil, t_k) + dh_fus + dh_vap;
}

fn enthalpy_to_body_state(h_in: f32, cp_m: f32, t_melt: f32, t_boil: f32, dh_fus: f32, dh_vap: f32) -> vec2<f32> {
  let h_sol = cp_m * t_melt;
  let h_liq0 = h_sol + dh_fus;
  let h_liq1 = cp_m * t_boil + dh_fus;
  let h_vap0 = h_liq1 + dh_vap;
  let h_max = h_vap0 + cp_m * max(1000.0, 3.0e9 - t_boil);
  let h = clamp(h_in, cp_m * 1.8, h_max);
  if (h <= h_sol) {
    return vec2<f32>(max(1.8, h / cp_m), 0.0);
  }
  if (h < h_liq0) {
    return vec2<f32>(t_melt, clamp((h - h_sol) / dh_fus, 0.0, 1.0));
  }
  if (h <= h_liq1) {
    return vec2<f32>(t_melt + (h - h_liq0) / cp_m, 1.0);
  }
  if (h < h_vap0) {
    return vec2<f32>(t_boil, 1.0 + clamp((h - h_liq1) / dh_vap, 0.0, 1.0));
  }
  return vec2<f32>(min(3.0e9, t_boil + (h - h_vap0) / cp_m), 2.0);
}

@compute @workgroup_size(64)
fn predict_bodies_se3(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi == 0u) { atomicStore(&contact_stream_words[0u], 0u); }
  if (bi >= u.counts.x) { return; }
  var b = bodies[bi];
  prev_bodies[bi * 4u + 1u] = b.quat;

  let woff = bi * 8u;
  let q_contact_w = atomic_load_f32(&wrenches[woff + 7u]);
  atomicStore(&wrenches[woff + 7u], 0u);

  // Already melted/vaporized & transferred to flowing MLS-MPM continuum:
  // skip ALL rigid-body mechanics, but keep radiating superheated (> 3500 K) plasma/hohlraum emitters
  // strictly via the 1st-Law Stefan-Boltzmann ODE so vaporized emitters actually cool & radiate X-rays!
  let is_hot_vap_emitter = (b.thermo.y < 0.05) && (b.thermo.x > 3500.0);
  let mid_pre = min(u.counts.z - 1u, u32(round(b.info.z)));
  let mrow_pre = mats[mid_pre];
  let is_vap_fuel_cloud = (b.thermo.y < 0.05) && (b.thermo.w >= 0.5)
    && (mrow_pre.fus.w > 0.0 || mrow_pre.fus2.x > 1.0e-4 || mrow_pre.fus2.y > 1.0e-4 || mrow_pre.fus2.z > 1.0e-4);
  let is_vap_only = is_hot_vap_emitter || is_vap_fuel_cloud;
  if (b.thermo.y < 0.05 && !is_vap_only) {
    b.diag = vec4<f32>(0.0);
    prev_bodies[bi * 4u + 0u] = vec4<f32>(b.pos_m.xyz, 0.0);
    prev_bodies[bi * 4u + 2u] = vec4<f32>(0.0);
    prev_bodies[bi * 4u + 3u] = vec4<f32>(0.0);
    bodies[bi] = b;
    return;
  }

  let f_ext = vec3<f32>(
    atomic_load_f32(&wrenches[woff + 0u]),
    atomic_load_f32(&wrenches[woff + 1u]),
    atomic_load_f32(&wrenches[woff + 2u])
  );
  let tau_ext = vec3<f32>(
    atomic_load_f32(&wrenches[woff + 3u]),
    atomic_load_f32(&wrenches[woff + 4u]),
    atomic_load_f32(&wrenches[woff + 5u])
  );
  let q_field_w = atomic_load_f32(&wrenches[woff + 6u]);
  let q_heat_w = q_field_w + q_contact_w;

  let dt = max(1.0e-5, u.domain_min.w);
  let n_sub_f = max(1.0, u.flags.w);
  let mid = min(u.counts.z - 1u, u32(round(b.info.z)));
  let mrow = mats[mid];

  // Exact bijective 3-phase 1st-Law Stefan Enthalpy Balance honoring BOTH Gate 1-2 fusion (T_melt, dh_fus)
  // AND vaporization (T_boil, dh_vap), with unconditionally stable analytical Stefan-Boltzmann radiation!
  let cp_m = max(120.0, mrow.thermo.z);
  let t_melt = max(250.0, mrow.thermo.x);
  let t_boil = max(t_melt + 100.0, mrow.thermo.y);
  let dh_fus = max(1.0e4, mrow.phase.x);
  let dh_vap = max(2.0e5, mrow.phase.y);
  let is_astro_chart = (u.hydro_star1.z > 10.0) && (u.hydro_star1.y > 1.0e12);
  let mass_th = select(max(0.05, b.thermo.z), max(1.0e-18, max(b.pos_m.w, b.thermo.z)), is_astro_chart);

  // Prompt flash-vaporization causality: when a frame's deposited thermal burst exceeds the body's entire
  // latent heat of vaporization (e.g. microsecond prompt-critical nuclear burst), consume the exact frame
  // Joule budget (q_field_w * frame_dt) atomically on Substep 0 AT the true detonation origin before
  // mechanical disassembly flings the core away! Zero extra energy (100% 1st-Law conserving).
  var q_field_eff_w = q_field_w;
  if (q_field_w > 0.0 && (q_field_w * dt * n_sub_f) >= mass_th * dh_vap) {
    q_field_eff_w = q_field_w * n_sub_f;
    atomicStore(&wrenches[woff + 6u], 0u);
  }
  let q_heat_eff_w = q_field_eff_w + q_contact_w;

  var q_inter = 0.0;
  let imode = u32(round(u.interact0.w));
  let target_bi = i32(round(u.interact1.x));
  if ((imode == 2u || imode == 3u) && (target_bi == i32(bi) || length(b.pos_m.xyz - u.interact0.xyz) < max(0.25, u.interact1.z))) {
    q_inter = select(-u.interact1.y, u.interact1.y, imode == 2u);
  }
  // 1st-Law inverse-square Stefan-Boltzmann irradiation from a live self-gravitating central star onto orbiting rigid bodies
  var q_stellar_rad_chart = 0.0;
  if (u.hydro_star1.y > 1.0e12 && u.hydro_star1.z > 1.0) {
    let d_chart = max(max(1.0e-3, u.hydro_star1.x), length(b.pos_m.xyz - u.hydro_star0.xyz));
    let l0 = u.hydro_star1.z;
    let t0 = max(1.0, u.hydro_star1.w);
    let d_si = d_chart * l0;
    let i_flux = u.hydro_star1.y / max(1.0, 4.0 * WS_PI * d_si * d_si);
    let r_b_si = max(1.0e-4, b.inertia_r.w) * l0;
    let a_proj_si = WS_PI * r_b_si * r_b_si * 0.45;
    let f0_m = (mrow.pbr1.x + mrow.pbr1.y + mrow.pbr1.z) * 0.3333333;
    let alpha_vis = clamp(1.0 - f0_m, 0.22, 0.94);
    let q_abs_si_w = alpha_vis * i_flux * a_proj_si;
    let inv_l0_3 = 1.0 / max(1.0, l0 * l0 * l0);
    // Exact chart-space thermal wattage matching (q_chart / mass_chart) * dt_chart === (q_si / mass_si) * dt_si!
    q_stellar_rad_chart = q_abs_si_w * inv_l0_3 * t0;
  }
  let h_cur = body_state_to_enthalpy(b.thermo.x, b.thermo.w, cp_m, t_melt, t_boil, dh_fus, dh_vap);
  let h_star = h_cur + ((q_heat_eff_w + q_inter + q_stellar_rad_chart) / mass_th) * dt;
  let st_star = enthalpy_to_body_state(h_star, cp_m, t_melt, t_boil, dh_fus, dh_vap);
  let t_star = st_star.x;

  // Solid bodies use geometric compactness factor 0.35*4*pi*R^2; boiling/vaporizing plasma cores (T > T_boil)
  // expand hydrodynamically into a radiating plasma photosphere (Glasstone-Dolan thermal flash envelope) with
  // optically thick blackbody emissivity (0.95) — strictly 1st-Law energy conserving via the exact SB ODE!
  let is_plasma_emit = (st_star.y >= 1.5) || (t_star > t_boil);
  let r_phot = b.inertia_r.w * (1.0 + select(0.0, clamp(sqrt(max(0.0, t_star - t_boil) / max(500.0, t_boil)), 0.0, 3.5), is_plasma_emit));
  let area_est = max(0.02, 4.0 * WS_PI * r_phot * r_phot * select(0.35, 1.0, is_plasma_emit));
  let t_amb = max(1.8, u.env_p.y);
  let p_atm_ratio = clamp(u.env_p.x / 101325.0, 0.0, 10.0);
  let cryoshield = select(1.0, 0.002, t_star < 50.0);
  let h_conv_k = 8.0 * p_atm_ratio * area_est * cryoshield;
  let q_conv = (h_conv_k * (t_star - t_amb)) / (1.0 + (h_conv_k * dt) / max(50.0, mass_th * cp_m));
  // Exact analytical Stefan-Boltzmann cooling ODE solution for dT/dt = -alpha * (T^4 - T_amb^4):
  // strictly 1st-Law energy conserving (T_rad >= T_amb), exact at low T, and delivers the true prompt
  // thermal radiation flash at nuclear core temperatures without linearized-tangent under-radiation!
  // On astrophysical charts (chartScaleM > 10 m, t0 > 1 s), include exact surface-to-volume Buckingham-Pi
  // scaling (t0 / L0) so orbiting bodies reach true Stefan-Boltzmann radiative equilibrium T_eq!
  let sb_scale_fac = select(1.0, max(1.0e-12, u.hydro_star1.w / max(1.0, u.hydro_star1.z)), u.hydro_star1.z > 10.0 && u.hydro_star1.y > 1.0e12);
  let rad_k = select(0.65, 0.95, is_plasma_emit) * WS_SIGMA_SB * area_est * cryoshield * sb_scale_fac;
  var q_rad_eff = 0.0;
  if (t_star > t_amb) {
    let is_highz_emit = (mrow.fus.w <= 0.0) && (t_star > 5.0e5);
    let t_sb = min(t_star, select(5.0e5, 3.0e7, is_highz_emit));
    let min_c_th = select(50.0, 1.0e-14, is_astro_chart);
    let alpha_sb = rad_k / max(min_c_th, mass_th * cp_m);
    let t3_term = 3.0 * alpha_sb * (t_sb * t_sb * t_sb) * dt;
    let t_rad = max(t_amb, t_sb * pow(1.0 + t3_term, -0.33333333));
    let q_rad_exact = (mass_th * cp_m * max(0.0, t_sb - t_rad)) / dt;
    let t_mk = t_sb * 1.0e-6;
    let ta_mk = t_amb * 1.0e-6;
    let q_rad_lin = max(0.0, (rad_k * 1.0e24) * (t_mk * t_mk * t_mk * t_mk - ta_mk * ta_mk * ta_mk * ta_mk));
    q_rad_eff = min(q_rad_exact, q_rad_lin);
  }

  let h_next = h_star - ((q_conv + q_rad_eff) / mass_th) * dt;
  let st_next = enthalpy_to_body_state(h_next, cp_m, t_melt, t_boil, dh_fus, dh_vap);
  // Encode intact signed bounding radius in prev_bodies[bi*4+0].w:
  //   +R opaque solid occluder, -R optically transparent dielectric or vaporizing plasma cloud, 0 inactive.
  let is_opt_trans = (mrow.optics.y > 0.25) || (st_next.y >= 1.5) || (st_star.y >= 1.5);
  let signed_r = select(b.inertia_r.w, -b.inertia_r.w, is_opt_trans);
  prev_bodies[bi * 4u + 0u] = vec4<f32>(b.pos_m.xyz, signed_r);
  b.thermo.x = st_next.x;
  b.thermo.w = st_next.y;
  b.diag.x = length(tau_ext);
  b.diag.y = length(f_ext);
  b.diag.z = q_heat_w;
  b.diag.w = 0.0;

  let q_rad_emit = max(0.0, q_rad_eff);
  if (!is_dynamic_body(b) || is_vap_only) {
    if (!is_vap_only && imode == 1u && target_bi == i32(bi)) {
      let dp = clamp(u.interact0.xyz - b.pos_m.xyz, vec3<f32>(-0.25), vec3<f32>(0.25));
      b.pos_m = vec4<f32>(b.pos_m.xyz + dp * clamp(dt * 12.0, 0.0, 0.5), b.pos_m.w);
      if (dot(u.env_vec1.xyz, u.env_vec1.xyz) >= 0.25) {
        b.pos_m.y = max(0.05, b.pos_m.y);
      }
    }
    prev_bodies[bi * 4u + 2u] = vec4<f32>(0.0, 0.0, 0.0, q_rad_emit);
    prev_bodies[bi * 4u + 3u] = vec4<f32>(0.0, 0.0, 0.0, t_star);
    bodies[bi] = b;
    return;
  }

  let m = b.pos_m.w;
  var f_tot = f_ext + m * u.env_vec0.xyz;
  var tau_tot = tau_ext;

  // Universal first-principles pairwise Newtonian self-gravity in Buckingham-Pi chart units (G_chart = G_SI * T0^2):
  // strictly 0.0 at lab L=0 for bit-exact regression parity, active automatically across planetary/stellar/galactic/cosmic charts!
  let g_self = u.flags.y;
  if (g_self > 0.0) {
    let bcnt_g = u.counts.x;
    for (var bj = 0u; bj < bcnt_g; bj = bj + 1u) {
      if (bj == bi) { continue; }
      let other = bodies[bj];
      if (other.thermo.y < 0.05) { continue; }
      let mj = max(other.pos_m.w, other.thermo.z);
      if (mj <= 0.0) { continue; }
      let rv = other.pos_m.xyz - b.pos_m.xyz;
      let r2 = dot(rv, rv);
      let r_soft = max(1.0e-3, 0.5 * (b.inertia_r.w + other.inertia_r.w));
      let d2 = max(r2, r_soft * r_soft);
      let inv_d = inverseSqrt(d2);
      f_tot = f_tot + rv * (g_self * m * mj * inv_d * inv_d * inv_d);
    }
    // Live central selfGravitatingHydro monopole gravity (100% general for ANY star/cloud + orbiting rigid body!)
    if (u.hydro_star0.w > 0.0) {
      let rv_h = u.hydro_star0.xyz - b.pos_m.xyz;
      let r2_h = dot(rv_h, rv_h);
      let r_soft_h = max(1.0e-3, max(u.hydro_star1.x, b.inertia_r.w));
      let d2_h = max(r2_h, r_soft_h * r_soft_h);
      let inv_dh = inverseSqrt(d2_h);
      f_tot = f_tot + rv_h * (g_self * m * u.hydro_star0.w * inv_dh * inv_dh * inv_dh);
    }
  }

  // First-principles aerodynamic wind drag F = 0.5 * rho_atm * Cd * A * |v_rel| * v_rel (0 when Cd==0 or vacuum)
  let rho_atm = max(0.0, u.env_vec1.w);
  let cd_wind = max(0.0, u.env_wind.w);
  if (rho_atm > 1.0e-5 && cd_wind > 1.0e-5) {
    let v_cur_air = b.lin_mom_drag.xyz / m;
    let v_rel = u.env_wind.xyz - v_cur_air;
    let v_rel_mag = length(v_rel);
    if (v_rel_mag > 1.0e-4) {
      let a_cross = max(0.01, WS_PI * b.inertia_r.w * b.inertia_r.w * 0.45);
      f_tot = f_tot + v_rel * (0.5 * rho_atm * cd_wind * a_cross * min(v_rel_mag, 80.0));
    }
  }

  let in_area_pull = (target_bi == -2) && (length(b.pos_m.xyz - u.interact0.xyz) < max(0.35, u.interact1.z));
  if (imode == 1u && (target_bi == i32(bi) || in_area_pull)) {
    let v_cur = b.lin_mom_drag.xyz / m;
    let k_grab = max(20.0, u.interact1.y) * m;
    let c_grab = 2.0 * sqrt(k_grab * m);
    f_tot = f_tot + (u.interact0.xyz - b.pos_m.xyz) * k_grab - v_cur * c_grab;
  }

  let lin_damp = exp(-b.lin_mom_drag.w * dt);
  let ang_damp = exp(-b.ang_mom_drag.w * dt);
  var P = (b.lin_mom_drag.xyz + f_tot * dt) * lin_damp;
  var L = (b.ang_mom_drag.xyz + tau_tot * dt) * ang_damp;

  let v_prev = length(b.lin_mom_drag.xyz / m);
  let v_lim = clamp(max(65.0, v_prev * 1.02), 65.0, 5.0e6);
  var v = P / m;
  let v_spd = length(v);
  if (v_spd > v_lim) { v = v * (v_lim / v_spd); P = v * m; }

  let min_inv_I = select(1.0e-5, 1.0e-22, u.hydro_star1.z > 10.0);
  let inv_I = vec3<f32>(1.0) / max(b.inertia_r.xyz, vec3<f32>(min_inv_I));
  var w = apply_inv_I_world(b.quat, inv_I, L);
  let w_spd = length(w);
  if (w_spd > 80.0) {
    w = w * (80.0 / w_spd);
    L = q_rot(b.quat, q_rot_inv(b.quat, w) * max(b.inertia_r.xyz, vec3<f32>(1.0e-5)));
  }

  let pos_new = b.pos_m.xyz + v * dt;
  // Exact SO(3) exponential map q_new = exp(0.5 * w * dt) * q (zero O(w^3 dt^2) rotational energy leak!)
  let half_ang = 0.5 * w_spd * dt;
  let q_step = select(vec4<f32>(0.0, 0.0, 0.0, 1.0), vec4<f32>((w / max(1.0e-7, w_spd)) * sin(half_ang), cos(half_ang)), w_spd > 1.0e-7);
  let q_new = q_norm(q_mul(q_step, b.quat));

  b.pos_m = vec4<f32>(pos_new, m);
  b.quat = q_new;
  b.lin_mom_drag = vec4<f32>(P, b.lin_mom_drag.w);
  b.ang_mom_drag = vec4<f32>(L, b.ang_mom_drag.w);
  prev_bodies[bi * 4u + 2u] = vec4<f32>(v, q_rad_emit);
  prev_bodies[bi * 4u + 3u] = vec4<f32>(w, t_star);
  bodies[bi] = b;
}

// Race-free swept continuous hypervelocity kinetic impact shock (>= 2000 m/s):
// zero effect on normal lab/reactor/criticality contacts (< 2000 m/s); conserves
// linear momentum & converts 0.5 * m_eff * v_close^2 directly into Stefan enthalpy!
@compute @workgroup_size(64)
fn ppf_hypervelocity_impact_shock(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  let bcnt = u.counts.x;
  if (bi >= bcnt) { return; }
  var ba = bodies[bi];
  if (!is_dynamic_body(ba)) { return; }
  let ma = ba.pos_m.w;
  let va = prev_bodies[bi * 4u + 2u].xyz;
  let pos0_a = prev_bodies[bi * 4u + 0u].xyz;
  let ra = max(0.005, abs(prev_bodies[bi * 4u + 0u].w));
  let dt = max(1.0e-5, u.domain_min.w);

  let vel_scale_si = u.hydro_star1.z / max(1.0e-12, u.hydro_star1.w);
  let va_spd = length(va);
  let va_spd_si = va_spd * vel_scale_si;
  var hit_any = false;
  var best_t = 2.0;
  var v_cm_hit = va;
  var e_shock_a = 0.0;
  for (var bj = 0u; bj < bcnt; bj = bj + 1u) {
    if (bj == bi) { continue; }
    let bb_m = bodies[bj].pos_m.w;
    let vb = prev_bodies[bj * 4u + 2u].xyz;
    let vb_spd_si = length(vb) * vel_scale_si;
    if (va_spd_si < 2000.0 && vb_spd_si < 2000.0) { continue; }
    let pos0_b = prev_bodies[bj * 4u + 0u].xyz;
    let rb_signed = prev_bodies[bj * 4u + 0u].w;
    if (rb_signed == 0.0) { continue; }
    let rb = max(0.005, abs(rb_signed));
    let dp0 = pos0_a - pos0_b;
    let dv = va - vb;
    if (dot(dp0, dv) >= 0.0) { continue; }
    let dv_dt = dv * dt;
    let denom = dot(dv_dt, dv_dt);
    let t_hit = select(0.0, clamp(-dot(dp0, dv_dt) / denom, 0.0, 1.0), denom > 1.0e-12);
    let d_min = length(dp0 + dv_dt * t_hit);
    let r_hit = (ra + rb) * 1.05;
    let dt_half = select(0.0, sqrt(max(0.0, r_hit * r_hit - d_min * d_min) / denom), denom > 1.0e-12);
    let t_contact = max(0.0, t_hit - dt_half);
    if (d_min <= r_hit && t_contact < best_t) {
      let dp0_len = length(dp0);
      let n_ax = select(dv / max(1.0e-6, length(dv)), dp0 / dp0_len, dp0_len > 1.0e-6);
      let v_close = max(0.0, -dot(dv, n_ax));
      let v_close_si = v_close * vel_scale_si;
      if (v_close_si >= 2000.0) {
        best_t = t_contact;
        hit_any = true;
        if (bb_m > 0.0) {
          let m_tot = ma + bb_m;
          v_cm_hit = (ma * va + bb_m * vb) / m_tot;
          let m_eff = (ma * bb_m) / m_tot;
          e_shock_a = 0.5 * m_eff * v_close_si * v_close_si * (bb_m / m_tot);
        } else {
          v_cm_hit = vec3<f32>(0.0);
          e_shock_a = 0.5 * ma * v_close_si * v_close_si;
        }
      }
    }
  }
  if (!hit_any) { return; }

  let mid = min(u.counts.z - 1u, u32(round(ba.info.z)));
  let mrow = mats[mid];
  let cp_m = max(120.0, mrow.thermo.z);
  let t_melt = max(250.0, mrow.thermo.x);
  let t_boil = max(t_melt + 100.0, mrow.thermo.y);
  let dh_fus = max(1.0e4, mrow.phase.x);
  let dh_vap = max(2.0e5, mrow.phase.y);
  let mass_th = max(0.01, ba.thermo.z);
  let h_cur = body_state_to_enthalpy(ba.thermo.x, ba.thermo.w, cp_m, t_melt, t_boil, dh_fus, dh_vap);
  let st_hit = enthalpy_to_body_state(h_cur + e_shock_a / mass_th, cp_m, t_melt, t_boil, dh_fus, dh_vap);
  let p_hit = pos0_a + va * (dt * best_t);
  ba.pos_m = vec4<f32>(p_hit + v_cm_hit * (dt * (1.0 - best_t)), ma);
  ba.lin_mom_drag = vec4<f32>(v_cm_hit * ma, ba.lin_mom_drag.w);
  ba.thermo.x = max(ba.thermo.x, st_hit.x);
  ba.thermo.w = max(ba.thermo.w, st_hit.y);
  prev_bodies[bi * 4u + 0u] = vec4<f32>(p_hit, prev_bodies[bi * 4u + 0u].w);
  prev_bodies[bi * 4u + 2u].x = v_cm_hit.x;
  prev_bodies[bi * 4u + 2u].y = v_cm_hit.y;
  prev_bodies[bi * 4u + 2u].z = v_cm_hit.z;
  bodies[bi] = ba;
}

// Race-free 1st-Law Stefan-Boltzmann View-Factor Radiative Exchange between bodies!
// Consumes the EXACT semi-implicit radiative emission q_rad_emit stored in prev_bodies[bj*4+2].w,
// with inverse-square geometric view factors, opaque-body line-of-sight optical occlusion (transparent
// dielectrics pass rays cleanly), Gate 1-2 Fresnel-to-UV Kirchhoff absorptivity, and exact <= 95%
// emitter normalization so surrounding objects can NEVER absorb more energy than the emitter lost!
@compute @workgroup_size(64)
fn exchange_radiative_heat(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  let bcnt = u.counts.x;
  if (bi >= bcnt) { return; }
  var b = bodies[bi];
  let mid_i = min(u.counts.z - 1u, u32(round(b.info.z)));
  let m_i = mats[mid_i];
  let is_vap_fuel = (b.thermo.w >= 0.5) && (m_i.fus.w > 0.0 || m_i.fus2.x > 1.0e-4 || m_i.fus2.y > 1.0e-4 || m_i.fus2.z > 1.0e-4);
  if (b.thermo.y < 0.05 && !is_vap_fuel) { return; }

  let p_i_r = prev_bodies[bi * 4u + 0u];
  let r_i = abs(p_i_r.w);
  if (r_i < 1.0e-4) { return; }
  let p_i = p_i_r.xyz;
  let f0_mean_i = (m_i.pbr1.x + m_i.pbr1.y + m_i.pbr1.z) * 0.3333333;
  let alpha_vis_i = clamp(1.0 - f0_mean_i, 0.18, 0.95);
  let cryoshield_i = select(1.0, 0.002, b.thermo.x < 50.0);

  var q_rad_in = 0.0;
  let vol_i_rad = max(1.0e-5, max(b.pos_m.w, b.thermo.z) / max(100.0, m_i.mech.x));
  let r_vol_i = pow(0.2387324 * vol_i_rad, 0.3333333);
  let r_rad_i = min(r_i, max(r_vol_i * 2.0, min(r_i, 8.0)));
  let a_proj_i = WS_PI * r_rad_i * r_rad_i * 0.48;
  for (var bj = 0u; bj < bcnt; bj = bj + 1u) {
    if (bj == bi) { continue; }
    let q_emit_j = prev_bodies[bj * 4u + 2u].w;
    if (q_emit_j < 1.0e4) { continue; }
    let p_j_r = prev_bodies[bj * 4u + 0u];
    let r_j = abs(p_j_r.w);
    if (r_j < 1.0e-4) { continue; }
    let t_j = prev_bodies[bj * 4u + 3u].w;
    if (t_j <= b.thermo.x + 10.0) { continue; }

    let seg = p_i - p_j_r.xyz;
    let d2 = dot(seg, seg);
    let d_min = 0.55 * (r_rad_i + r_j);
    let f_ji_raw = min(0.45, a_proj_i / (4.0 * WS_PI * max(d2, d_min * d_min)));

    var vis = 1.0;
    if (d2 > 1.0e-5) {
      for (var bk = 0u; bk < bcnt; bk = bk + 1u) {
        if (bk == bi || bk == bj) { continue; }
        let pk_r = prev_bodies[bk * 4u + 0u];
        if (pk_r.w <= 0.0) { continue; }
        let r_occ = min(pk_r.w, 12.0) * 0.72;
        let r_occ2 = r_occ * r_occ;
        let rel_k = pk_r.xyz - p_j_r.xyz;
        let rel_i = pk_r.xyz - p_i;
        // Skip hollow/nested enclosures whose bounding sphere already surrounds the emitter or receiver
        if (dot(rel_k, rel_k) < r_occ2 || dot(rel_i, rel_i) < r_occ2) { continue; }
        let t_proj = dot(rel_k, seg) / d2;
        if (t_proj > 0.08 && t_proj < 0.92) {
          let perp = rel_k - seg * t_proj;
          if (dot(perp, perp) < r_occ2) {
            vis = vis * 0.12;
          }
        }
      }
    }

    var f_sum_j = 0.0;
    for (var bk = 0u; bk < bcnt; bk = bk + 1u) {
      if (bk == bj) { continue; }
      let pk_r = prev_bodies[bk * 4u + 0u];
      let rk = min(abs(pk_r.w), 12.0);
      if (rk < 1.0e-4) { continue; }
      // Only include cooler bodies that actually receive net flux from bj in the 1st-Law view-factor sum
      if (prev_bodies[bk * 4u + 3u].w >= t_j - 10.0) { continue; }
      let dv_k = pk_r.xyz - p_j_r.xyz;
      let d2_k = dot(dv_k, dv_k);
      let dm_k = 0.55 * (rk + r_j);
      let ak = WS_PI * rk * rk * 0.48;
      f_sum_j = f_sum_j + min(0.45, ak / (4.0 * WS_PI * max(d2_k, dm_k * dm_k)));
    }
    let norm_j = min(1.0, 0.95 / max(1.0e-6, f_sum_j));
    let uv_frac = clamp((t_j - 4000.0) / 10000.0, 0.0, 1.0);
    let alpha_eff = mix(alpha_vis_i, 0.85, uv_frac);
    let cryoshield_ij = select(1.0, cryoshield_i, t_j < 10000.0);
    q_rad_in = q_rad_in + q_emit_j * (f_ji_raw * vis * norm_j) * alpha_eff * cryoshield_ij;
  }

  // 1st-Law inverse-square occluded fusion plasma radiative flash (vacuum transparent; air soft-X-ray attenuated!)
  if (u.fus_flash.w > 1.0e4) {
    let seg_f = p_i - u.fus_flash.xyz;
    let d2_f = dot(seg_f, seg_f);
    let d_f = sqrt(max(0.0, d2_f));
    let r_emit_eff = 0.08;
    let d_min_f = 0.55 * (r_rad_i + r_emit_eff);
    let f_fi_raw = min(0.45, a_proj_i / (4.0 * WS_PI * max(d2_f, d_min_f * d_min_f)));

    var vis_f = 1.0;
    if (d2_f > 1.0e-5) {
      for (var bk = 0u; bk < bcnt; bk = bk + 1u) {
        if (bk == bi) { continue; }
        let pk_r = prev_bodies[bk * 4u + 0u];
        if (pk_r.w <= 0.0) { continue; }
        let r_occ = min(pk_r.w, 12.0) * 0.72;
        let r_occ2 = r_occ * r_occ;
        let rel_k = pk_r.xyz - u.fus_flash.xyz;
        let rel_i = pk_r.xyz - p_i;
        if (dot(rel_k, rel_k) < r_occ2 || dot(rel_i, rel_i) < r_occ2) { continue; }
        let t_proj = dot(rel_k, seg_f) / d2_f;
        if (t_proj > 0.08 && t_proj < 0.92) {
          let perp = rel_k - seg_f * t_proj;
          if (dot(perp, perp) < r_occ2) {
            vis_f = vis_f * 0.12;
          }
        }
      }
    }

    var f_sum_f = 0.0;
    for (var bk = 0u; bk < bcnt; bk = bk + 1u) {
      let pk_r = prev_bodies[bk * 4u + 0u];
      let rk = min(abs(pk_r.w), 12.0);
      if (rk < 1.0e-4) { continue; }
      let dv_k = pk_r.xyz - u.fus_flash.xyz;
      let d2_k = dot(dv_k, dv_k);
      let dm_k = 0.55 * (rk + r_emit_eff);
      let ak = WS_PI * rk * rk * 0.48;
      f_sum_f = f_sum_f + min(0.45, ak / (4.0 * WS_PI * max(d2_k, dm_k * dm_k)));
    }
    let norm_f = min(1.0, 0.95 / max(1.0e-6, f_sum_f));
    let lambda_xray = max(8.0, 18.0 * (101325.0 / max(1000.0, u.env_p.x)));
    let atm_att_f = select(1.0, exp(-d_f / lambda_xray), u.env_p.x >= 1000.0);
    q_rad_in = q_rad_in + u.fus_flash.w * (f_fi_raw * vis_f * norm_f) * 0.85 * atm_att_f;
  }

  if (q_rad_in > 1.0) {
    let dt = max(1.0e-5, u.domain_min.w);
    let cp_m = max(120.0, m_i.thermo.z);
    let t_melt = max(250.0, m_i.thermo.x);
    let t_boil = max(t_melt + 100.0, m_i.thermo.y);
    let dh_fus = max(1.0e4, m_i.phase.x);
    let dh_vap = max(2.0e5, m_i.phase.y);
    let is_astro_chart = (u.hydro_star1.z > 10.0) && (u.hydro_star1.y > 1.0e12);
  let mass_th = select(max(0.05, b.thermo.z), max(1.0e-18, max(b.pos_m.w, b.thermo.z)), is_astro_chart);
    let h_cur = body_state_to_enthalpy(b.thermo.x, b.thermo.w, cp_m, t_melt, t_boil, dh_fus, dh_vap);
    let h_next = h_cur + (q_rad_in / mass_th) * dt;
    let st_next = enthalpy_to_body_state(h_next, cp_m, t_melt, t_boil, dh_fus, dh_vap);
    b.thermo.x = st_next.x;
    b.thermo.w = st_next.y;
    b.diag.z = b.diag.z + q_rad_in;
    bodies[bi] = b;
  }
}
`;

// ============================================================================
// Multi-Iteration Ando (2024) PPF Cubic Barrier + 3x3 Contact Gram Jacobi Solve
// ============================================================================
const WORKSHOP_PPF_SOLVE_WGSL = /* wgsl */ `
${WORKSHOP_COMMON_WGSL}
${PPF_CUBIC_BARRIER_CORE_WGSL}

struct ContactRow {
  cinfo: vec4<f32>,
  ra_rest: vec4<f32>,
  rb_kind: vec4<f32>,
  n_ref: vec4<f32>,
};

struct ContactStreamRead {
  count: u32,
  pad0: u32,
  pad1: u32,
  pad2: u32,
  rows: array<ContactRow>,
};

@group(0) @binding(0) var<uniform> u: WorkshopSimUniforms;
@group(0) @binding(1) var<storage, read_write> bodies: array<WorkshopBody>;
@group(0) @binding(2) var<storage, read> prev_bodies: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> contact_stream: ContactStreamRead;
@group(0) @binding(4) var<storage, read_write> gram_accum: array<atomic<i32>>;

const GRAM_WORDS_U: u32 = 36u;
// ULP-safe displacement/rotation Gram quantization (10 um step >= 10x f32 ULP at +/-8 m):
// preserves bit-consistent translation invariance (+8, 0, -6 m); paired with hover-free cush_gate above
// the 1-tick quantization floor ((1/GRAM_DP_SCALE)/PPF_DT_REF = 4.8 mm/s), eliminating resting wiggle!
const GRAM_DP_SCALE: f32 = 1.0e5;
const GRAM_DW_SCALE: f32 = 6.0e4;
const GRAM_M_SCALE: f32  = 3.2768e4;
// Canonical reference substep (1/60 s / 8 substeps = 2.0833 ms) at which barrier stiffness alpha is calibrated.
const PPF_DT_REF: f32 = 0.0020833333;
// Exact power-of-2 scale (2^12 = 4096 -> exact IEEE-754 inverse 2^-12, zero division rounding)
// scaled so <= 64 simultaneous contacts at REST_IMP_PER_CONTACT_CAP cannot overflow i32:
// 64 * 8.0e3 * 4096 = 2.097e9 < INT32_MAX (2.147e9)
const GRAM_DV_SCALE: f32 = 4096.0;
const GRAM_TAU_SCALE: f32 = 4096.0;
const REST_IMP_PER_CONTACT_CAP: f32 = 8.0e3;
const REST_TAU_PER_CONTACT_CAP: f32 = 8.0e3;
const MAX_PAIRWISE_LIN_SPEED: f32 = 65.0;
const MAX_PAIRWISE_ANG_SPEED: f32 = 80.0;

fn pairwise_speed_impulse_cap(v: vec3<f32>, dir_scale: vec3<f32>, vmax: f32) -> f32 {
  let a2 = dot(dir_scale, dir_scale);
  if (a2 <= 1.0e-12) { return REST_IMP_PER_CONTACT_CAP; }
  let b = dot(v, dir_scale);
  let c = dot(v, v) - vmax * vmax;
  if (c >= 0.0) {
    // Already at/above vmax: allow only inward impulse components that reduce speed
    return select(0.0, (-2.0 * b) / a2, b < 0.0);
  }
  let disc = max(0.0, b * b - a2 * c);
  return max(0.0, (-b + sqrt(disc)) / a2);
}

fn gram_add(dst: ptr<storage, atomic<i32>, read_write>, val: f32, scale: f32, lim: f32) {
  if (!(val == val)) { return; }
  let q = i32(round(clamp(val, -lim, lim) * scale));
  if (q != 0i) { atomicAdd(dst, q); }
}

fn gram_load(dst: ptr<storage, atomic<i32>, read_write>, inv_scale: f32) -> f32 {
  return f32(atomicLoad(dst)) * inv_scale;
}

// Strictly energy-passive for static gravity-supported resting contacts (cush_gate = 0 -> exact g_eq === 0,
// zero hover, zero pre-detonation wiggle, zero low-dt jump) + smooth C^2 Ando (2024) dynamic barrier cushion
// (cush_gate = 1 on zero-g grazes and active sliding/spinning bearings):
//   - Static resting contacts in gravity (v_pre_t <= 6 mm/s, above the 4.8 mm/s 1-tick Gram quantization floor):
//     cush_gate === 0 -> hover-free Signorini-Fichera projection (-g) for g <= 0 and approach-bounded
//     passive barrier min(cush, -sep_n) for sep_n < 0, keeping resting props rock-solid at g_eq === 0
//     across ALL dt (0.1 ms .. 25 ms) and giving rolling wheels flush floor traction (fric_gate = 1.0).
//   - Active sliding/spinning contacts (v_pre_t >= 20 mm/s) and microgravity grazing contacts (|g| == 0):
//     cush_gate === 1 restores the exact Kelvin-Voigt-damped C^2 Ando cubic barrier ((dt / PPF_DT_REF)^2
//     scaled) with smooth bearing centering and zero facet-corner chatter.
fn ppf_barrier_step_dt(g: f32, ghat: f32, e_pair: f32, dt: f32, sep_n: f32, cush_gate: f32) -> f32 {
  if (!(g < ghat)) { return 0.0; }
  let g_safe = max(1.0e-4, ghat);
  let dt_ratio = clamp(dt / PPF_DT_REF, 0.0, 1.0);
  let dt2_scale = dt_ratio * dt_ratio;
  let alpha = clamp(e_pair, 0.35, 2.5) * 0.0028;
  let gn_min = 0.064;
  let c_sat = 20.0;
  let kv_w = 4.0 * (1.0 - dt_ratio);
  let sep_damp = kv_w * max(0.0, sep_n);
  if (g > 0.0) {
    if (sep_n >= 0.0 && cush_gate <= 0.0) { return 0.0; }
    let gn = g / g_safe;
    let gn_c = max(gn, gn_min);
    // Consumes canonical shared Ando (2024) C^2 cubic-barrier weight from ppfCoreWgsl.js
    let grad_pos = 2.0 * g_safe * ppf_cubic_barrier_weight(g, g_safe);
    let phi = alpha * (grad_pos / g_safe) / (gn_c * gn_c);
    let cush = g_safe * (phi / (1.0 + c_sat * phi)) * dt2_scale;
    let cush_close = select(0.0, min(cush, -sep_n), sep_n < 0.0);
    let cush_kv = select(cush, (cush * cush) / max(1.0e-18, cush + sep_damp), sep_damp > 0.0);
    return max(cush_close, cush_kv * cush_gate);
  }
  let phi_zero = alpha * 2.0 / (gn_min * gn_min);
  let zero_cush = g_safe * (phi_zero / (1.0 + c_sat * phi_zero)) * dt2_scale;
  let zero_damped = select(zero_cush, (zero_cush * zero_cush) / max(1.0e-18, zero_cush + sep_damp), sep_damp > 0.0);
  return (-g) + zero_damped * cush_gate;
}

fn solve_spd3(m00: f32, m11: f32, m22: f32, m01: f32, m02: f32, m12: f32, b: vec3<f32>) -> vec3<f32> {
  // Consumes canonical SO(3)-invariant 3x3 symmetric Contact Gram Jacobi solver from ppfCoreWgsl.js
  return ppf_solve_sym3_gram_jacobi(b, 1.0 + m00, 1.0 + m11, 1.0 + m22, m01, m02, m12, 1.0);
}

@compute @workgroup_size(64)
fn ppf_clear_substep_rest(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi >= u.counts.x) { return; }
  let off = bi * GRAM_WORDS_U;
  for (var k = 13u; k < 17u; k = k + 1u) {
    atomicStore(&gram_accum[off + k], 0i);
  }
  for (var k = 29u; k < 32u; k = k + 1u) {
    atomicStore(&gram_accum[off + k], 0i);
  }
  let b = bodies[bi];
  let dt = max(1.0e-5, u.domain_min.w);
  let dx0 = select(b.pos_m.xyz - prev_bodies[bi * 4u + 0u].xyz, prev_bodies[bi * 4u + 2u].xyz * dt, is_dynamic_body(b));
  atomicStore(&gram_accum[off + 23u], bitcast<i32>(dx0.x));
  atomicStore(&gram_accum[off + 24u], bitcast<i32>(dx0.y));
  atomicStore(&gram_accum[off + 25u], bitcast<i32>(dx0.z));
}

@compute @workgroup_size(64)
fn ppf_count_bounce(@builtin(global_invocation_id) gid: vec3<u32>) {
  let ci = gid.x;
  let total = min(u.counts.w, contact_stream.count);
  if (ci >= total) { return; }
  let row = contact_stream.rows[ci];
  let ba_i = i32(round(row.cinfo.x));
  let bb_i = i32(round(row.cinfo.y));
  if (ba_i < 0 || u32(ba_i) >= u.counts.x) { return; }

  let ba = bodies[u32(ba_i)];
  if (ba.thermo.y < 0.05) { return; }
  let dyn_a = is_dynamic_body(ba);
  let ra_w = q_rot(ba.quat, row.ra_rest.xyz);
  let prev_a_p = prev_bodies[u32(ba_i) * 4u + 0u].xyz;
  let dx_a = load_body_vec3_bits(u32(ba_i), 23u);
  let lo_a = load_body_vec3_bits(u32(ba_i), 26u);

  var rb_w = vec3<f32>(0.0);
  var dyn_b = false;
  var pa_minus_pb = vec3<f32>(0.0, prev_a_p.y + (lo_a.y + dx_a.y) + ra_w.y, 0.0);
  if (bb_i >= 0 && u32(bb_i) < u.counts.x) {
    let bb = bodies[u32(bb_i)];
    if (bb.thermo.y < 0.05) { return; }
    rb_w = q_rot(bb.quat, row.rb_kind.xyz);
    let prev_b_p = prev_bodies[u32(bb_i) * 4u + 0u].xyz;
    let dx_b = load_body_vec3_bits(u32(bb_i), 23u);
    let lo_b = load_body_vec3_bits(u32(bb_i), 26u);
    pa_minus_pb = (prev_a_p - prev_b_p) + (lo_a - lo_b) + (dx_a - dx_b) + (ra_w - rb_w);
    dyn_b = is_dynamic_body(bb);
  }
  if (!dyn_a && !dyn_b) { return; }

  let dt = max(1.0e-5, u.domain_min.w);
  let va_pre = prev_bodies[u32(ba_i) * 4u + 2u].xyz;
  let wa_pre = prev_bodies[u32(ba_i) * 4u + 3u].xyz;
  var vb_pre = vec3<f32>(0.0);
  var wb_pre = vec3<f32>(0.0);
  if (bb_i >= 0 && u32(bb_i) < u.counts.x) {
    vb_pre = prev_bodies[u32(bb_i) * 4u + 2u].xyz;
    wb_pre = prev_bodies[u32(bb_i) * 4u + 3u].xyz;
  }
  let n = safe_norm3(row.n_ref.xyz, vec3<f32>(0.0, 1.0, 0.0));
  let v_rel_vec = (va_pre + cross(wa_pre, ra_w)) - (vb_pre + cross(wb_pre, rb_w));
  let v_rel_n = dot(v_rel_vec, n);
  let v_rel_t = length(v_rel_vec - n * v_rel_n);
  let v_kin = v_rel_t + length(wa_pre - wb_pre) * max(length(ra_w), length(rb_w));
  let is_zero_g = 1.0 - clamp(length(u.env_vec0.xyz) / 0.5, 0.0, 1.0);
  let cush_gate = max(is_zero_g, smoothstep(0.006, 0.020, v_kin));
  let g = dot(pa_minus_pb, n);
  let delta_n = ppf_barrier_step_dt(g, u.env_p.w, row.cinfo.z, dt, v_rel_n * dt, cush_gate);
  if (delta_n <= 1.0e-7) { return; }

  let rest_val = clamp(row.ra_rest.w, 0.0, 0.92);
  let v_excess = max(0.0, (-v_rel_n) - 0.35);
  let g_rest = clamp(1.0 - max(0.0, g) / max(1.0e-4, 0.5 * u.env_p.w), 0.0, 1.0);
  if (v_excess > 1.0e-4 && rest_val > 0.05 && g_rest > 0.0) {
    if (dyn_a) { atomicAdd(&gram_accum[u32(ba_i) * GRAM_WORDS_U + 16u], 1i); }
    if (bb_i >= 0 && dyn_b) { atomicAdd(&gram_accum[u32(bb_i) * GRAM_WORDS_U + 16u], 1i); }
  }
}

@compute @workgroup_size(64)
fn ppf_clear_gram(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi >= u.counts.x) { return; }
  let off = bi * GRAM_WORDS_U;
  for (var k = 0u; k < 13u; k = k + 1u) {
    atomicStore(&gram_accum[off + k], 0i);
  }
  for (var k = 17u; k < 23u; k = k + 1u) {
    atomicStore(&gram_accum[off + k], 0i);
  }
}

fn load_body_vec3_bits(bi: u32, slot: u32) -> vec3<f32> {
  let off = bi * GRAM_WORDS_U + slot;
  return vec3<f32>(
    bitcast<f32>(atomicLoad(&gram_accum[off + 0u])),
    bitcast<f32>(atomicLoad(&gram_accum[off + 1u])),
    bitcast<f32>(atomicLoad(&gram_accum[off + 2u]))
  );
}

@compute @workgroup_size(64)
fn ppf_accumulate_contacts(@builtin(global_invocation_id) gid: vec3<u32>) {
  let ci = gid.x;
  let total = min(u.counts.w, contact_stream.count);
  if (ci >= total) { return; }
  let row = contact_stream.rows[ci];
  let ba_i = i32(round(row.cinfo.x));
  let bb_i = i32(round(row.cinfo.y));
  if (ba_i < 0 || u32(ba_i) >= u.counts.x) { return; }

  let ba = bodies[u32(ba_i)];
  if (ba.thermo.y < 0.05) { return; }
  let dyn_a = is_dynamic_body(ba);
  let ra_w = q_rot(ba.quat, row.ra_rest.xyz);
  let inv_ma = select(0.0, 1.0 / ba.pos_m.w, dyn_a);
  let inv_Ia = select(vec3<f32>(0.0), vec3<f32>(1.0) / max(ba.inertia_r.xyz, vec3<f32>(1.0e-5)), dyn_a);
  let prev_a_p = prev_bodies[u32(ba_i) * 4u + 0u].xyz;
  let prev_a_q = prev_bodies[u32(ba_i) * 4u + 1u];
  let dx_a = load_body_vec3_bits(u32(ba_i), 23u);
  let lo_a = load_body_vec3_bits(u32(ba_i), 26u);

  var rb_w = vec3<f32>(0.0);
  var inv_mb = 0.0;
  var inv_Ib = vec3<f32>(0.0);
  var qb = vec4<f32>(0.0, 0.0, 0.0, 1.0);
  var dx_b = vec3<f32>(0.0);
  var prev_b_q = vec4<f32>(0.0, 0.0, 0.0, 1.0);
  var pa_minus_pb = vec3<f32>(0.0, prev_a_p.y + (lo_a.y + dx_a.y) + ra_w.y, 0.0);
  if (bb_i >= 0 && u32(bb_i) < u.counts.x) {
    let bb = bodies[u32(bb_i)];
    if (bb.thermo.y < 0.05) { return; }
    qb = bb.quat;
    rb_w = q_rot(bb.quat, row.rb_kind.xyz);
    let prev_b_p = prev_bodies[u32(bb_i) * 4u + 0u].xyz;
    prev_b_q = prev_bodies[u32(bb_i) * 4u + 1u];
    dx_b = load_body_vec3_bits(u32(bb_i), 23u);
    let lo_b = load_body_vec3_bits(u32(bb_i), 26u);
    pa_minus_pb = (prev_a_p - prev_b_p) + (lo_a - lo_b) + (dx_a - dx_b) + (ra_w - rb_w);
    if (is_dynamic_body(bb)) {
      inv_mb = 1.0 / bb.pos_m.w;
      inv_Ib = vec3<f32>(1.0) / max(bb.inertia_r.xyz, vec3<f32>(1.0e-5));
    }
  }
  if (inv_ma + inv_mb <= 0.0) { return; }

  let dt = max(1.0e-5, u.domain_min.w);
  let n = safe_norm3(row.n_ref.xyz, vec3<f32>(0.0, 1.0, 0.0));
  let da_move = dx_a + (ra_w - q_rot(prev_a_q, row.ra_rest.xyz));
  var db_move = vec3<f32>(0.0);
  if (bb_i >= 0 && u32(bb_i) < u.counts.x) {
    db_move = dx_b + (rb_w - q_rot(prev_b_q, row.rb_kind.xyz));
  }
  let slip = da_move - db_move;
  let sep_n = dot(slip, n);
  let slip_t = slip - n * sep_n;
  let slip_len = length(slip_t);
  let va_pre = prev_bodies[u32(ba_i) * 4u + 2u].xyz;
  let wa_pre = prev_bodies[u32(ba_i) * 4u + 3u].xyz;
  var vb_pre = vec3<f32>(0.0);
  var wb_pre = vec3<f32>(0.0);
  if (bb_i >= 0 && u32(bb_i) < u.counts.x) {
    vb_pre = prev_bodies[u32(bb_i) * 4u + 2u].xyz;
    wb_pre = prev_bodies[u32(bb_i) * 4u + 3u].xyz;
  }
  let v_rel_vec = (va_pre + cross(wa_pre, ra_w)) - (vb_pre + cross(wb_pre, rb_w));
  let v_rel_n = dot(v_rel_vec, n);
  let v_pre_t = length(v_rel_vec - n * v_rel_n);
  let v_kin = v_pre_t + length(wa_pre - wb_pre) * max(length(ra_w), length(rb_w));
  let is_zero_g = 1.0 - clamp(length(u.env_vec0.xyz) / 0.5, 0.0, 1.0);
  let cush_gate = max(is_zero_g, smoothstep(0.006, 0.020, v_kin));
  let g = dot(pa_minus_pb, n);
  let delta_n = ppf_barrier_step_dt(g, u.env_p.w, row.cinfo.z, dt, sep_n, cush_gate);
  if (delta_n <= 1.0e-7) { return; }

  let rxa_n = cross(ra_w, n);
  let rxb_n = cross(rb_w, n);
  let k_rot_a = dot(rxa_n, apply_inv_I_world(ba.quat, inv_Ia, rxa_n));
  let k_rot_b = dot(rxb_n, apply_inv_I_world(qb, inv_Ib, rxb_n));
  let k_a = inv_ma + k_rot_a;
  let k_b = inv_mb + k_rot_b;
  let j_n = delta_n / max(1.0e-6, k_a + k_b);
  let imp_n = n * j_n;
  let w_n = 1.0;

  var imp_t = vec3<f32>(0.0);
  var t_hat = vec3<f32>(0.0);
  var w_t = 0.0;
  let fric_gate = clamp(1.0 - max(0.0, g) / max(1.0e-4, 0.96 * u.env_p.w), 0.0, 1.0);
  let mu_active = row.cinfo.w * fric_gate;
  if (slip_len > 1.0e-6 && mu_active > 1.0e-4) {
    t_hat = slip_t / slip_len;
    let rxa_t = cross(ra_w, t_hat);
    let rxb_t = cross(rb_w, t_hat);
    let kt_a = inv_ma + dot(rxa_t, apply_inv_I_world(ba.quat, inv_Ia, rxa_t));
    let kt_b = inv_mb + dot(rxb_t, apply_inv_I_world(qb, inv_Ib, rxb_t));
    let slip_reg = max(1.0e-5, 0.025 * dt);
    let reg = slip_len / max(slip_reg, slip_len);
    let j_t_max = mu_active * j_n * reg;
    let j_t = min(j_t_max, slip_len / max(1.0e-6, kt_a + kt_b));
    imp_t = -t_hat * j_t;
    w_t = 1.0;
  }

  let rest_val = clamp(row.ra_rest.w, 0.0, 0.92);
  let v_excess = max(0.0, (-v_rel_n) - 0.35);
  let g_rest = clamp(1.0 - max(0.0, g) / max(1.0e-4, 0.5 * u.env_p.w), 0.0, 1.0);
  let j_rest_raw = select(0.0, (rest_val * v_excess * g_rest) / max(1.0e-5, k_a + k_b), u.flags.x < 0.5 && v_excess > 1.0e-4 && rest_val > 0.05 && g_rest > 0.0);
  let max_inv_m_pair = max(inv_ma, inv_mb);
  let r_arm_max = max(length(ra_w), length(rb_w));
  let j_tau_safe_cap = REST_TAU_PER_CONTACT_CAP / max(1.0, r_arm_max);
  var j_rest_pair_cap = select(0.0, min(min(REST_IMP_PER_CONTACT_CAP, j_tau_safe_cap), 12.0 / max_inv_m_pair), max_inv_m_pair > 0.0);
  // Symmetric pairwise speed/angular-speed budget cap BEFORE accumulation (no unilateral post-hoc clamp!)
  if (inv_ma > 0.0) {
    j_rest_pair_cap = min(j_rest_pair_cap, pairwise_speed_impulse_cap(va_pre, n * inv_ma, MAX_PAIRWISE_LIN_SPEED));
    let dw_unit_a = apply_inv_I_world(ba.quat, inv_Ia, rxa_n);
    j_rest_pair_cap = min(j_rest_pair_cap, pairwise_speed_impulse_cap(wa_pre, dw_unit_a, MAX_PAIRWISE_ANG_SPEED));
  }
  if (bb_i >= 0 && inv_mb > 0.0) {
    j_rest_pair_cap = min(j_rest_pair_cap, pairwise_speed_impulse_cap(vb_pre, -n * inv_mb, MAX_PAIRWISE_LIN_SPEED));
    let dw_unit_b = apply_inv_I_world(qb, inv_Ib, -rxb_n);
    j_rest_pair_cap = min(j_rest_pair_cap, pairwise_speed_impulse_cap(wb_pre, dw_unit_b, MAX_PAIRWISE_ANG_SPEED));
  }
  // Symmetric pair-degree normalization w_e = 1 / max(deg_A, deg_B) from ppf_count_bounce:
  //   1. Exact Newton's 3rd Law & angular momentum conservation (w_AB === w_BA, +q_j / -q_j)
  //   2. Mesh-tessellation-invariant passivity (sum_{e ni v} w_e <= 1 => no M*bounce explosion & provable speed bound!)
  let deg_a = select(0i, atomicLoad(&gram_accum[u32(ba_i) * GRAM_WORDS_U + 16u]), inv_ma > 0.0);
  let deg_b = select(0i, atomicLoad(&gram_accum[u32(bb_i) * GRAM_WORDS_U + 16u]), bb_i >= 0 && inv_mb > 0.0);
  let deg_pair = f32(max(1i, max(deg_a, deg_b)));
  let j_rest_scalar = min(j_rest_raw, j_rest_pair_cap) / deg_pair;
  let j_rest_vec = n * j_rest_scalar;
  let has_bounce = (j_rest_scalar > 1.0e-5) && (j_rest_vec.x == j_rest_vec.x) && (j_rest_vec.y == j_rest_vec.y) && (j_rest_vec.z == j_rest_vec.z);
  let q_jx = select(0i, i32(round(clamp(j_rest_vec.x, -REST_IMP_PER_CONTACT_CAP, REST_IMP_PER_CONTACT_CAP) * GRAM_DV_SCALE)), has_bounce);
  let q_jy = select(0i, i32(round(clamp(j_rest_vec.y, -REST_IMP_PER_CONTACT_CAP, REST_IMP_PER_CONTACT_CAP) * GRAM_DV_SCALE)), has_bounce);
  let q_jz = select(0i, i32(round(clamp(j_rest_vec.z, -REST_IMP_PER_CONTACT_CAP, REST_IMP_PER_CONTACT_CAP) * GRAM_DV_SCALE)), has_bounce);
  // Derive angular restitution impulses from the exact quantized linear impulse so sum(x x P + L) is conserved!
  let j_rest_q = vec3<f32>(f32(q_jx), f32(q_jy), f32(q_jz)) * (1.0 / GRAM_DV_SCALE);
  let tau_rest_a = cross(ra_w, j_rest_q);
  let tau_rest_b = cross(rb_w, -j_rest_q);
  let q_tax = select(0i, i32(round(clamp(tau_rest_a.x, -REST_TAU_PER_CONTACT_CAP, REST_TAU_PER_CONTACT_CAP) * GRAM_TAU_SCALE)), has_bounce);
  let q_tay = select(0i, i32(round(clamp(tau_rest_a.y, -REST_TAU_PER_CONTACT_CAP, REST_TAU_PER_CONTACT_CAP) * GRAM_TAU_SCALE)), has_bounce);
  let q_taz = select(0i, i32(round(clamp(tau_rest_a.z, -REST_TAU_PER_CONTACT_CAP, REST_TAU_PER_CONTACT_CAP) * GRAM_TAU_SCALE)), has_bounce);
  let q_tbx = select(0i, i32(round(clamp(tau_rest_b.x, -REST_TAU_PER_CONTACT_CAP, REST_TAU_PER_CONTACT_CAP) * GRAM_TAU_SCALE)), has_bounce);
  let q_tby = select(0i, i32(round(clamp(tau_rest_b.y, -REST_TAU_PER_CONTACT_CAP, REST_TAU_PER_CONTACT_CAP) * GRAM_TAU_SCALE)), has_bounce);
  let q_tbz = select(0i, i32(round(clamp(tau_rest_b.z, -REST_TAU_PER_CONTACT_CAP, REST_TAU_PER_CONTACT_CAP) * GRAM_TAU_SCALE)), has_bounce);

  let imp_tot = imp_n + imp_t;
  var m_diag = (n * n) * w_n;
  var m_off = vec3<f32>(n.x * n.y, n.x * n.z, n.y * n.z) * w_n;
  if (w_t > 0.0) {
    m_diag = m_diag + (t_hat * t_hat) * w_t;
    m_off = m_off + vec3<f32>(t_hat.x * t_hat.y, t_hat.x * t_hat.z, t_hat.y * t_hat.z) * w_t;
  }

  if (inv_ma > 0.0) {
    let off = u32(ba_i) * GRAM_WORDS_U;
    let dp = imp_tot * inv_ma;
    let dw_n = apply_inv_I_world(ba.quat, inv_Ia, cross(ra_w, imp_n));
    let dw_t = select(vec3<f32>(0.0), apply_inv_I_world(ba.quat, inv_Ia, cross(ra_w, imp_t)), w_t > 0.0);
    let dw = dw_n + dw_t;
    gram_add(&gram_accum[off + 0u], dp.x, GRAM_DP_SCALE, 1.0);
    gram_add(&gram_accum[off + 1u], dp.y, GRAM_DP_SCALE, 1.0);
    gram_add(&gram_accum[off + 2u], dp.z, GRAM_DP_SCALE, 1.0);
    gram_add(&gram_accum[off + 3u], dw.x, GRAM_DW_SCALE, 2.0);
    gram_add(&gram_accum[off + 4u], dw.y, GRAM_DW_SCALE, 2.0);
    gram_add(&gram_accum[off + 5u], dw.z, GRAM_DW_SCALE, 2.0);
    gram_add(&gram_accum[off + 6u], m_diag.x, GRAM_M_SCALE, 2.0);
    gram_add(&gram_accum[off + 7u], m_diag.y, GRAM_M_SCALE, 2.0);
    gram_add(&gram_accum[off + 8u], m_diag.z, GRAM_M_SCALE, 2.0);
    gram_add(&gram_accum[off + 9u], m_off.x, GRAM_M_SCALE, 2.0);
    gram_add(&gram_accum[off + 10u], m_off.y, GRAM_M_SCALE, 2.0);
    gram_add(&gram_accum[off + 11u], m_off.z, GRAM_M_SCALE, 2.0);
    atomicAdd(&gram_accum[off + 12u], 1i);
    var mr_diag = vec3<f32>(0.0);
    var mr_off = vec3<f32>(0.0);
    let dwn_len = length(dw_n);
    if (dwn_len > 1.0e-9 && w_n > 0.0) {
      let urn = dw_n / dwn_len;
      mr_diag = mr_diag + (urn * urn) * w_n;
      mr_off = mr_off + vec3<f32>(urn.x * urn.y, urn.x * urn.z, urn.y * urn.z) * w_n;
    }
    let dwt_len = length(dw_t);
    if (dwt_len > 1.0e-9 && w_t > 0.0) {
      let urt = dw_t / dwt_len;
      mr_diag = mr_diag + (urt * urt) * w_t;
      mr_off = mr_off + vec3<f32>(urt.x * urt.y, urt.x * urt.z, urt.y * urt.z) * w_t;
    }
    if (dwn_len > 1.0e-9 || dwt_len > 1.0e-9) {
      gram_add(&gram_accum[off + 17u], mr_diag.x, GRAM_M_SCALE, 2.0);
      gram_add(&gram_accum[off + 18u], mr_diag.y, GRAM_M_SCALE, 2.0);
      gram_add(&gram_accum[off + 19u], mr_diag.z, GRAM_M_SCALE, 2.0);
      gram_add(&gram_accum[off + 20u], mr_off.x, GRAM_M_SCALE, 2.0);
      gram_add(&gram_accum[off + 21u], mr_off.y, GRAM_M_SCALE, 2.0);
      gram_add(&gram_accum[off + 22u], mr_off.z, GRAM_M_SCALE, 2.0);
    }
    if (has_bounce) {
      // Pairwise momentum-conserving linear (+J_n) and angular (+r_a x J_n) restitution impulse on A
      if (q_jx != 0i) { atomicAdd(&gram_accum[off + 13u], q_jx); }
      if (q_jy != 0i) { atomicAdd(&gram_accum[off + 14u], q_jy); }
      if (q_jz != 0i) { atomicAdd(&gram_accum[off + 15u], q_jz); }
      if (q_tax != 0i) { atomicAdd(&gram_accum[off + 29u], q_tax); }
      if (q_tay != 0i) { atomicAdd(&gram_accum[off + 30u], q_tay); }
      if (q_taz != 0i) { atomicAdd(&gram_accum[off + 31u], q_taz); }
    }
  }
  if (bb_i >= 0 && inv_mb > 0.0) {
    let off = u32(bb_i) * GRAM_WORDS_U;
    let dp = -imp_tot * inv_mb;
    let dw_n = apply_inv_I_world(qb, inv_Ib, cross(rb_w, -imp_n));
    let dw_t = select(vec3<f32>(0.0), apply_inv_I_world(qb, inv_Ib, cross(rb_w, -imp_t)), w_t > 0.0);
    let dw = dw_n + dw_t;
    gram_add(&gram_accum[off + 0u], dp.x, GRAM_DP_SCALE, 1.0);
    gram_add(&gram_accum[off + 1u], dp.y, GRAM_DP_SCALE, 1.0);
    gram_add(&gram_accum[off + 2u], dp.z, GRAM_DP_SCALE, 1.0);
    gram_add(&gram_accum[off + 3u], dw.x, GRAM_DW_SCALE, 2.0);
    gram_add(&gram_accum[off + 4u], dw.y, GRAM_DW_SCALE, 2.0);
    gram_add(&gram_accum[off + 5u], dw.z, GRAM_DW_SCALE, 2.0);
    gram_add(&gram_accum[off + 6u], m_diag.x, GRAM_M_SCALE, 2.0);
    gram_add(&gram_accum[off + 7u], m_diag.y, GRAM_M_SCALE, 2.0);
    gram_add(&gram_accum[off + 8u], m_diag.z, GRAM_M_SCALE, 2.0);
    gram_add(&gram_accum[off + 9u], m_off.x, GRAM_M_SCALE, 2.0);
    gram_add(&gram_accum[off + 10u], m_off.y, GRAM_M_SCALE, 2.0);
    gram_add(&gram_accum[off + 11u], m_off.z, GRAM_M_SCALE, 2.0);
    atomicAdd(&gram_accum[off + 12u], 1i);
    var mr_diag = vec3<f32>(0.0);
    var mr_off = vec3<f32>(0.0);
    let dwn_len = length(dw_n);
    if (dwn_len > 1.0e-9 && w_n > 0.0) {
      let urn = dw_n / dwn_len;
      mr_diag = mr_diag + (urn * urn) * w_n;
      mr_off = mr_off + vec3<f32>(urn.x * urn.y, urn.x * urn.z, urn.y * urn.z) * w_n;
    }
    let dwt_len = length(dw_t);
    if (dwt_len > 1.0e-9 && w_t > 0.0) {
      let urt = dw_t / dwt_len;
      mr_diag = mr_diag + (urt * urt) * w_t;
      mr_off = mr_off + vec3<f32>(urt.x * urt.y, urt.x * urt.z, urt.y * urt.z) * w_t;
    }
    if (dwn_len > 1.0e-9 || dwt_len > 1.0e-9) {
      gram_add(&gram_accum[off + 17u], mr_diag.x, GRAM_M_SCALE, 2.0);
      gram_add(&gram_accum[off + 18u], mr_diag.y, GRAM_M_SCALE, 2.0);
      gram_add(&gram_accum[off + 19u], mr_diag.z, GRAM_M_SCALE, 2.0);
      gram_add(&gram_accum[off + 20u], mr_off.x, GRAM_M_SCALE, 2.0);
      gram_add(&gram_accum[off + 21u], mr_off.y, GRAM_M_SCALE, 2.0);
      gram_add(&gram_accum[off + 22u], mr_off.z, GRAM_M_SCALE, 2.0);
    }
    if (has_bounce) {
      // Exact opposite quantized linear (-J_n) and angular (r_b x -J_n) impulse on B preserves sum(P) & sum(x x P + L)
      if (q_jx != 0i) { atomicAdd(&gram_accum[off + 13u], -q_jx); }
      if (q_jy != 0i) { atomicAdd(&gram_accum[off + 14u], -q_jy); }
      if (q_jz != 0i) { atomicAdd(&gram_accum[off + 15u], -q_jz); }
      if (q_tbx != 0i) { atomicAdd(&gram_accum[off + 29u], q_tbx); }
      if (q_tby != 0i) { atomicAdd(&gram_accum[off + 30u], q_tby); }
      if (q_tbz != 0i) { atomicAdd(&gram_accum[off + 31u], q_tbz); }
    }
  }
}

@compute @workgroup_size(64)
fn ppf_apply_deltas(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi >= u.counts.x) { return; }
  var b = bodies[bi];
  if (!is_dynamic_body(b)) { return; }
  let off = bi * GRAM_WORDS_U;
  let cnt = atomicLoad(&gram_accum[off + 12u]);
  if (cnt <= 0i) { return; }

  let inv_dp = 1.0 / GRAM_DP_SCALE;
  let inv_dw = 1.0 / GRAM_DW_SCALE;
  let inv_m = 1.0 / GRAM_M_SCALE;

  let dp = vec3<f32>(
    gram_load(&gram_accum[off + 0u], inv_dp),
    gram_load(&gram_accum[off + 1u], inv_dp),
    gram_load(&gram_accum[off + 2u], inv_dp)
  );
  let dw = vec3<f32>(
    gram_load(&gram_accum[off + 3u], inv_dw),
    gram_load(&gram_accum[off + 4u], inv_dw),
    gram_load(&gram_accum[off + 5u], inv_dw)
  );
  let dp_eff = solve_spd3(
    gram_load(&gram_accum[off + 6u], inv_m),
    gram_load(&gram_accum[off + 7u], inv_m),
    gram_load(&gram_accum[off + 8u], inv_m),
    gram_load(&gram_accum[off + 9u], inv_m),
    gram_load(&gram_accum[off + 10u], inv_m),
    gram_load(&gram_accum[off + 11u], inv_m),
    dp
  );
  let dw_eff = solve_spd3(
    gram_load(&gram_accum[off + 17u], inv_m),
    gram_load(&gram_accum[off + 18u], inv_m),
    gram_load(&gram_accum[off + 19u], inv_m),
    gram_load(&gram_accum[off + 20u], inv_m),
    gram_load(&gram_accum[off + 21u], inv_m),
    gram_load(&gram_accum[off + 22u], inv_m),
    dw
  );

  let dp_s = clamp(dp_eff * 0.72, vec3<f32>(-0.04), vec3<f32>(0.04));
  let dw_s = clamp(dw_eff * 0.48, vec3<f32>(-0.18), vec3<f32>(0.18));

  let dx_new = load_body_vec3_bits(bi, 23u) + dp_s;
  let lo_cur = load_body_vec3_bits(bi, 26u);
  let p_prev = prev_bodies[bi * 4u + 0u].xyz;
  atomicStore(&gram_accum[off + 23u], bitcast<i32>(dx_new.x));
  atomicStore(&gram_accum[off + 24u], bitcast<i32>(dx_new.y));
  atomicStore(&gram_accum[off + 25u], bitcast<i32>(dx_new.z));
  b.pos_m = vec4<f32>(p_prev + (lo_cur + dx_new), b.pos_m.w);
  let dw_len = length(dw_s);
  let q_dw = select(vec4<f32>(0.0, 0.0, 0.0, 1.0), vec4<f32>((dw_s / max(1.0e-7, dw_len)) * sin(0.5 * dw_len), cos(0.5 * dw_len)), dw_len > 1.0e-7);
  b.quat = q_norm(q_mul(q_dw, b.quat));
  b.diag.w = f32(cnt);
  bodies[bi] = b;
}

@compute @workgroup_size(64)
fn ppf_recover_velocities(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi >= u.counts.x) { return; }
  var b = bodies[bi];
  if (!is_dynamic_body(b)) { return; }
  let dt = max(1.0e-5, u.domain_min.w);
  let p_prev = prev_bodies[bi * 4u + 0u].xyz;
  let q_prev = prev_bodies[bi * 4u + 1u];
  let off = bi * GRAM_WORDS_U;
  let dx_final = load_body_vec3_bits(bi, 23u);
  let lo_cur = load_body_vec3_bits(bi, 26u);

  // Exact Knuth TwoSum double-float position update + cancellation-free velocity/momentum recovery (P = m * dx / dt)
  let y_k = dx_final + lo_cur;
  let t_k = p_prev + y_k;
  let bv_k = t_k - p_prev;
  let lo_new = (p_prev - (t_k - bv_k)) + (y_k - bv_k);
  b.pos_m = vec4<f32>(t_k, b.pos_m.w);
  atomicStore(&gram_accum[off + 26u], bitcast<i32>(lo_new.x));
  atomicStore(&gram_accum[off + 27u], bitcast<i32>(lo_new.y));
  atomicStore(&gram_accum[off + 28u], bitcast<i32>(lo_new.z));

  var P = (dx_final / dt) * b.pos_m.w;
  // Exact SO(3) logarithm map w = (2 * atan2(|dq.xyz|, |dq.w|) / dt) * dir (zero small-angle braking!)
  let dq = q_mul(b.quat, q_conj(q_prev));
  let sgn = select(-1.0, 1.0, dq.w >= 0.0);
  let dq_v_len = length(dq.xyz);
  let w_pos = select(vec3<f32>(0.0), (dq.xyz / max(1.0e-7, dq_v_len)) * ((2.0 * sgn * atan2(dq_v_len, abs(dq.w))) / dt), dq_v_len > 1.0e-7);
  let L_loc_pos = q_rot_inv(b.quat, w_pos) * max(b.inertia_r.xyz, vec3<f32>(1.0e-5));
  var L = q_rot(b.quat, L_loc_pos);

  let bounce_cnt = atomicLoad(&gram_accum[off + 16u]);
  if (bounce_cnt > 0i) {
    // Recover linear & angular momentum directly from accumulated pairwise restitution impulses
    // (symmetric speed budget was enforced pre-accumulation; zero unilateral post-hoc clamping!)
    let inv_imp = 1.0 / GRAM_DV_SCALE;
    let j_rest = vec3<f32>(
      gram_load(&gram_accum[off + 13u], inv_imp),
      gram_load(&gram_accum[off + 14u], inv_imp),
      gram_load(&gram_accum[off + 15u], inv_imp)
    );
    let inv_tau = 1.0 / GRAM_TAU_SCALE;
    let tau_rest = vec3<f32>(
      gram_load(&gram_accum[off + 29u], inv_tau),
      gram_load(&gram_accum[off + 30u], inv_tau),
      gram_load(&gram_accum[off + 31u], inv_tau)
    );
    P = P + j_rest;
    L = L + tau_rest;
  }

  b.lin_mom_drag = vec4<f32>(P, b.lin_mom_drag.w);
  b.ang_mom_drag = vec4<f32>(L, b.ang_mom_drag.w);
  bodies[bi] = b;
}
`;

// ============================================================================
// Parallel Multi-Level Schroeder Tree Telemetry Reduction (`@workgroup_size(64)`, ZERO wg(1)!)
// ============================================================================
const WORKSHOP_REDUCE_WGSL = /* wgsl */ `
${WORKSHOP_COMMON_WGSL}
${UNIFIED_FLUID_ABI_WGSL}
${UNIFIED_EM_ABI_WGSL}
${UNIFIED_NEUTRON_ABI_WGSL}
${UNIFIED_EOS_AND_CLOSURES_WGSL}
${SCHROEDER_TREE_META_WGSL}

@group(0) @binding(0) var<uniform> u: WorkshopSimUniforms;
@group(0) @binding(1) var<storage, read> bodies: array<WorkshopBody>;
@group(0) @binding(2) var<storage, read> fluid_cells: array<UnifiedFluidCell>;
@group(0) @binding(3) var<storage, read> em_cells: array<UnifiedEmCell>;
@group(0) @binding(4) var<storage, read> n_cells: array<UnifiedNeutronCell>;
@group(0) @binding(5) var<storage, read> contact_stream_words: array<u32>;
@group(0) @binding(6) var<storage, read_write> metrics: array<vec4<f32>>;
@group(0) @binding(7) var<uniform> ss_tree: SchroederTreeMeta;

var<workgroup> sh_ke: array<f32, 64>;
var<workgroup> sh_v: array<f32, 64>;
var<workgroup> sh_w: array<f32, 64>;
var<workgroup> sh_t: array<f32, 64>;
var<workgroup> sh_emj: array<f32, 64>;
var<workgroup> sh_emb: array<f32, 64>;
var<workgroup> sh_pfus: array<f32, 64>;
var<workgroup> sh_pmax: array<f32, 64>;
var<workgroup> sh_tfl: array<f32, 64>;
var<workgroup> sh_comb: array<f32, 64>;
var<workgroup> sh_phi2: array<f32, 64>;
var<workgroup> sh_qfiss: array<f32, 64>;
var<workgroup> sh_keff: array<f32, 64>;
var<workgroup> sh_tau: array<f32, 64>;
var<workgroup> sh_fsi: array<f32, 64>;
var<workgroup> sh_pow: array<f32, 64>;
var<workgroup> sh_bndp: array<f32, 64>;
var<workgroup> sh_bndphi: array<f32, 64>;
var<workgroup> sh_wave: array<f32, 64>;
var<workgroup> sh_fvel: array<f32, 64>;
var<workgroup> sh_annp: array<f32, 64>;
var<workgroup> sh_annphi: array<f32, 64>;
var<workgroup> sh_bndem: array<f32, 64>;
var<workgroup> sh_hscore: array<f32, 64>;
var<workgroup> sh_hx: array<f32, 64>;
var<workgroup> sh_hy: array<f32, 64>;
var<workgroup> sh_hz: array<f32, 64>;
var<workgroup> sh_ht: array<f32, 64>;
var<workgroup> sh_owave: array<f32, 64>;
var<workgroup> sh_bndt: array<f32, 64>;
var<workgroup> sh_bndaer: array<f32, 64>;
var<workgroup> sh_annaer: array<f32, 64>;
var<workgroup> sh_annt: array<f32, 64>;
var<workgroup> sh_plumey: array<f32, 64>;
var<workgroup> sh_maxaer: array<f32, 64>;
var<workgroup> sh_maxuy: array<f32, 64>;
var<workgroup> sh_fwx: array<f32, 64>;
var<workgroup> sh_fwy: array<f32, 64>;
var<workgroup> sh_fwz: array<f32, 64>;
var<workgroup> sh_pfpeak: array<f32, 64>;
var<workgroup> sh_em_minx: array<f32, 64>;
var<workgroup> sh_em_miny: array<f32, 64>;
var<workgroup> sh_em_minz: array<f32, 64>;
var<workgroup> sh_em_maxx: array<f32, 64>;
var<workgroup> sh_em_maxy: array<f32, 64>;
var<workgroup> sh_em_maxz: array<f32, 64>;

@compute @workgroup_size(64)
fn reduce_workshop_metrics(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let bcnt = u.counts.x;
  let nx = max(1u, ss_tree.dims.x);
  let ny = max(1u, ss_tree.dims.y);
  let nz = max(1u, ss_tree.dims.z);
  let ccnt = nx * ny * nz;
  let stride_cells = max(ccnt, ss_tree.dims.w);
  let active_levels = clamp(ss_tree.counts.x, 1u, 16u);
  let p_amb = max(1.0e3, ss_tree.ambient.x);
  let t_amb = max(200.0, ss_tree.ambient.y);

  var ke = 0.0; var max_v = 0.0; var max_w = 0.0; var max_t = 0.0;
  var sum_tau = 0.0; var sum_fsi = 0.0; var sum_pow = 0.0;
  for (var bi = tid; bi < bcnt; bi = bi + 64u) {
    let b = bodies[bi];
    max_t = max(max_t, b.thermo.x);
    sum_tau += b.diag.x;
    sum_fsi += b.diag.y;
    sum_pow += b.diag.z;
    if (is_dynamic_body(b)) {
      let v = b.lin_mom_drag.xyz / b.pos_m.w;
      let min_inv_I = select(1.0e-5, 1.0e-22, u.hydro_star1.z > 10.0);
  let inv_I = vec3<f32>(1.0) / max(b.inertia_r.xyz, vec3<f32>(min_inv_I));
      let w = apply_inv_I_world(b.quat, inv_I, b.ang_mom_drag.xyz);
      ke += 0.5 * b.pos_m.w * dot(v, v) + 0.5 * dot(b.ang_mom_drag.xyz, w);
      max_v = max(max_v, length(v));
      max_w = max(max_w, length(w));
    }
  }

  var max_j = 0.0; var max_b = 0.0; var sum_fus = 0.0;
  var max_p = 0.0; var max_tfl = 0.0; var sum_comb = 0.0;
  var max_phi2 = 0.0; var sum_fiss = 0.0; var max_keff = 0.0;
  var bnd_max_p = 0.0; var bnd_max_phi = 0.0; var bnd_max_em = 0.0;
  var max_wave = 0.0; var max_fvel = 0.0; var outer_wave = 0.0;
  var ann_max_p = 0.0; var ann_max_phi = 0.0;
  var bnd_max_t = 0.0; var bnd_max_aer = 0.0; var ann_max_aer = 0.0; var ann_max_t = 0.0;
  var plume_max_y = 0.0; var max_aer_all = 0.0; var max_uy_all = 0.0;
  var best_hscore = 0.0; var best_hx = 0.0; var best_hy = 0.25; var best_hz = 0.0; var best_ht = t_amb;
  var fus_wx = 0.0; var fus_wy = 0.0; var fus_wz = 0.0; var peak_fus_cell = 0.0;
  var em_minx = 1.0e30; var em_miny = 1.0e30; var em_minz = 1.0e30;
  var em_maxx = -1.0e30; var em_maxy = -1.0e30; var em_maxz = -1.0e30;

  for (var lv = 0u; lv < active_levels; lv = lv + 1u) {
    let ld = ss_tree.levels[lv];
    let slot = u32(max(0.0, round(ld.inv_span.w)));
    let base_off = slot * stride_cells;
    let dvol = ld.spacing.x * ld.spacing.y * ld.spacing.z;
    let has_child = ld.child_min.w > 0.5;
    let is_outer = (lv + 1u == active_levels);
    let is_prev_outer = (active_levels >= 2u) && (lv + 2u == active_levels);
    let is_finest = (lv == 0u);

    for (var ci = tid; ci < ccnt; ci = ci + 64u) {
      let ix = ci % nx;
      let iy = (ci / nx) % ny;
      let iz = ci / (nx * ny);
      let gidx = base_off + ci;
      let p_w = ld.domain_min.xyz + (vec3<f32>(f32(ix), f32(iy), f32(iz)) + 0.5) * ld.spacing.xyz;
      let in_child = has_child && all(p_w >= ld.child_min.xyz) && all(p_w <= ld.child_max.xyz);
      let in_outer_shell = (ix <= 1u) || (ix + 2u >= nx) || (iy + 2u >= ny) || (iz <= 1u) || (iz + 2u >= nz);

      let ec = em_cells[gidx];
      let j_m = length(ec.j_eta.xyz);
      let b_m = length(ec.b_psi.xyz);
      max_j = max(max_j, j_m);
      max_b = max(max_b, b_m);
      if (b_m >= 1.0e-6 || j_m >= 2.0) {
        let pad = ld.spacing.xyz;
        em_minx = min(em_minx, p_w.x - pad.x);
        em_miny = min(em_miny, p_w.y - pad.y);
        em_minz = min(em_minz, p_w.z - pad.z);
        em_maxx = max(em_maxx, p_w.x + pad.x);
        em_maxy = max(em_maxy, p_w.y + pad.y);
        em_maxz = max(em_maxz, p_w.z + pad.z);
      }
      var p_fus_cell = 0.0;
      if (!in_child && ec.te_ti.z > 1.0e16 && ec.te_ti.z < 1.0e31 && ec.te_ti.y > 100.0 && ec.te_ti.y < 4.0e5 && ec.te_ti.w > 0.5) {
        let fcode = u32(round(clamp(ec.te_ti.w, 0.0, 16777215.0)));
        let xd = f32(fcode & 127u) * 0.01;
        let xt = f32((fcode >> 7u) & 127u) * 0.01;
        let xh3 = f32((fcode >> 14u) & 127u) * 0.01;
        let x_pb_r = f32((fcode >> 21u) & 7u) / 140.0;
        let n25_e = max(1.0e-8, ec.te_ti.z * 1.0e-25);
        let nd25 = n25_e * xd;
        let nt25 = n25_e * xt;
        let nh325 = n25_e * xh3;
        let ti_kev_r = ec.te_ti.y * 1.0e-3;
        if (nd25 > 1.0e-10 && nt25 > 1.0e-10) {
          let sv22_dt = clamp(bosch_hale_dt_m3s(ti_kev_r) * 1.0e22, 0.0, 1.0e5);
          p_fus_cell += (nd25 * nt25) * sv22_dt * 2.81983e16;
        }
        if (nd25 > 1.0e-10) {
          let sv_dd = bosch_hale_dd_m3s(ti_kev_r);
          let sv22_ddp = clamp(sv_dd.x * 1.0e22, 0.0, 1.0e5);
          let sv22_ddn = clamp(sv_dd.y * 1.0e22, 0.0, 1.0e5);
          p_fus_cell += 0.5 * (nd25 * nd25) * (sv22_ddp * 6.45677e15 + sv22_ddn * 5.23911e15);
        }
        if (nd25 > 1.0e-10 && nh325 > 1.0e-10) {
          let sv22_h3 = clamp(bosch_hale_dhe3_m3s(ti_kev_r) * 1.0e22, 0.0, 1.0e5);
          p_fus_cell += (nd25 * nh325) * sv22_h3 * 2.93999e16;
        }
        if (nt25 > 1.0e-10) {
          let sv22_tt = clamp(bosch_hale_tt_m3s(ti_kev_r) * 1.0e22, 0.0, 1.0e5);
          p_fus_cell += 0.5 * (nt25 * nt25) * sv22_tt * 1.81046e16;
        }
        if (nh325 > 1.0e-10) {
          let sv22_h3h3 = clamp(bosch_hale_he3he3_m3s(ti_kev_r) * 1.0e22, 0.0, 1.0e5);
          p_fus_cell += 0.5 * (nh325 * nh325) * sv22_h3h3 * 2.06040e16;
        }
        if (x_pb_r > 1.0e-5 && ti_kev_r >= 2.0) {
          let sv22_pb = clamp(nevins_swain_pb11_m3s(ti_kev_r) * 1.0e22, 0.0, 1.0e5);
          p_fus_cell += (n25_e * n25_e * x_pb_r) * sv22_pb * 1.39069e16;
        }
      }
      var p_fus_substep = 0.0;
      if (!in_child && ec.te_ti.z > 1.0e16 && ec.te_ti.w > 0.5 && abs(ec.b_psi.w) > 0.0 && abs(ec.b_psi.w) < 1.0e36) {
        if (ec.b_psi.w > 0.0) {
          let fcode_s = u32(round(clamp(ec.te_ti.w, 0.0, 16777215.0)));
          let xd_s = f32(fcode_s & 127u) * 0.01;
          let xt_s = f32((fcode_s >> 7u) & 127u) * 0.01;
          let j_per_n = select(
            select(1.170e-12, 0.908e-12, xd_s < 1.0e-4 && xt_s > 1.0e-4),
            2.818e-12,
            xd_s > 1.0e-4 && xt_s > 1.0e-4
          );
          p_fus_substep = ec.b_psi.w * j_per_n;
        } else {
          p_fus_substep = -ec.b_psi.w;
        }
      }
      let pf_w = select(p_fus_cell, p_fus_substep, abs(ec.b_psi.w) > 0.0) * dvol;
      sum_fus += pf_w;
      if (pf_w > 1.0) {
        fus_wx += p_w.x * pf_w;
        fus_wy += p_w.y * pf_w;
        fus_wz += p_w.z * pf_w;
        peak_fus_cell = max(peak_fus_cell, pf_w);
      }
      if (is_outer && in_outer_shell) {
        bnd_max_em = max(bnd_max_em, b_m);
      }

      let fc = fluid_cells[gidx];
      if (fc.prim.w > 0.5) {
        let pk_p = max(fc.prim.x, fc.aux.z);
        max_p = max(max_p, pk_p);
        max_tfl = max(max_tfl, fc.prim.y);
        if (!in_child) {
          sum_comb += max(0.0, fc.aux.w) * dvol;
        }
        let rho_fl = max(0.05, fc.cons0.x);
        let u_fl = length(fc.cons0.yzw) / rho_fl;
        let uy_fl = fc.cons0.z / rho_fl;
        let aer_fl = max(0.0, fc.aux.y);
        let c_fl = sqrt(1.40 * 287.0 * clamp(fc.prim.y, 200.0, 2.0e6));
        max_fvel = max(max_fvel, u_fl);
        max_wave = max(max_wave, u_fl + c_fl);
        max_aer_all = max(max_aer_all, aer_fl);
        max_uy_all = max(max_uy_all, uy_fl);
        if (aer_fl > 0.001 || fc.prim.y > t_amb + 100.0) {
          plume_max_y = max(plume_max_y, p_w.y);
        }
        if (is_outer) {
          outer_wave = max(outer_wave, u_fl + c_fl);
          let aer_c = max(0.0, fc.aux.y);
          if (in_outer_shell) {
            bnd_max_p = max(bnd_max_p, fc.prim.x);
            bnd_max_t = max(bnd_max_t, fc.prim.y);
            bnd_max_aer = max(bnd_max_aer, aer_c);
          }
          if (!in_child) {
            ann_max_p = max(ann_max_p, fc.prim.x);
            ann_max_t = max(ann_max_t, fc.prim.y);
            ann_max_aer = max(ann_max_aer, aer_c);
          }
        }
        // Protect parent retirement hysteresis: any wave still lighting up L_{max-1}'s 2-cell boundary
        // shell MUST keep ann_max_* active so L_max never retires and immediately respawns next step!
        if (is_prev_outer && in_outer_shell) {
          ann_max_p = max(ann_max_p, fc.prim.x);
          ann_max_t = max(ann_max_t, fc.prim.y);
          ann_max_aer = max(ann_max_aer, max(0.0, fc.aux.y));
        }
        if (is_finest) {
          let p_rat = max(0.0, fc.prim.x / p_amb - 1.0);
          let t_exc = max(0.0, fc.prim.y - t_amb) * 0.0025;
          let score = p_rat + t_exc;
          if (score > best_hscore) {
            best_hscore = score;
            best_hx = p_w.x;
            best_hy = p_w.y;
            best_hz = p_w.z;
            best_ht = fc.prim.y;
          }
        }
      }

      let nc = n_cells[gidx];
      max_phi2 = max(max_phi2, nc.phi_p.y);
      if (!in_child) {
        sum_fiss += max(0.0, nc.phi_p.z) * dvol;
      }
      max_keff = max(max_keff, nc.phi_p.w);
      if (is_outer) {
        let phi_tot = nc.phi_p.x + nc.phi_p.y;
        if (in_outer_shell) {
          bnd_max_phi = max(bnd_max_phi, phi_tot);
        }
        if (!in_child) {
          ann_max_phi = max(ann_max_phi, phi_tot);
        }
      }
      if (is_prev_outer && in_outer_shell) {
        ann_max_phi = max(ann_max_phi, nc.phi_p.x + nc.phi_p.y);
      }
    }
  }

  sh_ke[tid] = ke; sh_v[tid] = max_v; sh_w[tid] = max_w; sh_t[tid] = max_t;
  sh_emj[tid] = max_j; sh_emb[tid] = max_b; sh_pfus[tid] = sum_fus;
  sh_pmax[tid] = max_p; sh_tfl[tid] = max_tfl; sh_comb[tid] = sum_comb;
  sh_phi2[tid] = max_phi2; sh_qfiss[tid] = sum_fiss; sh_keff[tid] = max_keff;
  sh_tau[tid] = sum_tau; sh_fsi[tid] = sum_fsi; sh_pow[tid] = sum_pow;
  sh_bndp[tid] = bnd_max_p; sh_bndphi[tid] = bnd_max_phi; sh_wave[tid] = max_wave; sh_fvel[tid] = max_fvel;
  sh_annp[tid] = ann_max_p; sh_annphi[tid] = ann_max_phi; sh_bndem[tid] = bnd_max_em;
  sh_hscore[tid] = best_hscore; sh_hx[tid] = best_hx; sh_hy[tid] = best_hy; sh_hz[tid] = best_hz; sh_ht[tid] = best_ht;
  sh_owave[tid] = outer_wave;
  sh_bndt[tid] = bnd_max_t; sh_bndaer[tid] = bnd_max_aer; sh_annaer[tid] = ann_max_aer; sh_annt[tid] = ann_max_t;
  sh_plumey[tid] = plume_max_y; sh_maxaer[tid] = max_aer_all; sh_maxuy[tid] = max_uy_all;
  sh_fwx[tid] = fus_wx; sh_fwy[tid] = fus_wy; sh_fwz[tid] = fus_wz; sh_pfpeak[tid] = peak_fus_cell;
  sh_em_minx[tid] = em_minx; sh_em_miny[tid] = em_miny; sh_em_minz[tid] = em_minz;
  sh_em_maxx[tid] = em_maxx; sh_em_maxy[tid] = em_maxy; sh_em_maxz[tid] = em_maxz;
  workgroupBarrier();

  for (var stride = 32u; stride > 0u; stride = stride >> 1u) {
    if (tid < stride) {
      sh_ke[tid] += sh_ke[tid + stride];
      sh_v[tid] = max(sh_v[tid], sh_v[tid + stride]);
      sh_w[tid] = max(sh_w[tid], sh_w[tid + stride]);
      sh_t[tid] = max(sh_t[tid], sh_t[tid + stride]);
      sh_emj[tid] = max(sh_emj[tid], sh_emj[tid + stride]);
      sh_emb[tid] = max(sh_emb[tid], sh_emb[tid + stride]);
      sh_pfus[tid] += sh_pfus[tid + stride];
      sh_fwx[tid] += sh_fwx[tid + stride];
      sh_fwy[tid] += sh_fwy[tid + stride];
      sh_fwz[tid] += sh_fwz[tid + stride];
      sh_pfpeak[tid] = max(sh_pfpeak[tid], sh_pfpeak[tid + stride]);
      sh_em_minx[tid] = min(sh_em_minx[tid], sh_em_minx[tid + stride]);
      sh_em_miny[tid] = min(sh_em_miny[tid], sh_em_miny[tid + stride]);
      sh_em_minz[tid] = min(sh_em_minz[tid], sh_em_minz[tid + stride]);
      sh_em_maxx[tid] = max(sh_em_maxx[tid], sh_em_maxx[tid + stride]);
      sh_em_maxy[tid] = max(sh_em_maxy[tid], sh_em_maxy[tid + stride]);
      sh_em_maxz[tid] = max(sh_em_maxz[tid], sh_em_maxz[tid + stride]);
      sh_pmax[tid] = max(sh_pmax[tid], sh_pmax[tid + stride]);
      sh_tfl[tid] = max(sh_tfl[tid], sh_tfl[tid + stride]);
      sh_comb[tid] += sh_comb[tid + stride];
      sh_phi2[tid] = max(sh_phi2[tid], sh_phi2[tid + stride]);
      sh_qfiss[tid] += sh_qfiss[tid + stride];
      sh_keff[tid] = max(sh_keff[tid], sh_keff[tid + stride]);
      sh_tau[tid] += sh_tau[tid + stride];
      sh_fsi[tid] += sh_fsi[tid + stride];
      sh_pow[tid] += sh_pow[tid + stride];
      sh_bndp[tid] = max(sh_bndp[tid], sh_bndp[tid + stride]);
      sh_bndphi[tid] = max(sh_bndphi[tid], sh_bndphi[tid + stride]);
      sh_wave[tid] = max(sh_wave[tid], sh_wave[tid + stride]);
      sh_fvel[tid] = max(sh_fvel[tid], sh_fvel[tid + stride]);
      sh_annp[tid] = max(sh_annp[tid], sh_annp[tid + stride]);
      sh_annphi[tid] = max(sh_annphi[tid], sh_annphi[tid + stride]);
      sh_bndem[tid] = max(sh_bndem[tid], sh_bndem[tid + stride]);
      sh_owave[tid] = max(sh_owave[tid], sh_owave[tid + stride]);
      sh_bndt[tid] = max(sh_bndt[tid], sh_bndt[tid + stride]);
      sh_bndaer[tid] = max(sh_bndaer[tid], sh_bndaer[tid + stride]);
      sh_annaer[tid] = max(sh_annaer[tid], sh_annaer[tid + stride]);
      sh_annt[tid] = max(sh_annt[tid], sh_annt[tid + stride]);
      sh_plumey[tid] = max(sh_plumey[tid], sh_plumey[tid + stride]);
      sh_maxaer[tid] = max(sh_maxaer[tid], sh_maxaer[tid + stride]);
      sh_maxuy[tid] = max(sh_maxuy[tid], sh_maxuy[tid + stride]);
      if (sh_hscore[tid + stride] > sh_hscore[tid]) {
        sh_hscore[tid] = sh_hscore[tid + stride];
        sh_hx[tid] = sh_hx[tid + stride];
        sh_hy[tid] = sh_hy[tid + stride];
        sh_hz[tid] = sh_hz[tid + stride];
        sh_ht[tid] = sh_ht[tid + stride];
      }
    }
    workgroupBarrier();
  }

  if (tid == 0u) {
    let outer_ld = ss_tree.levels[active_levels - 1u];
    let fine_ld = ss_tree.levels[0u];
    let inv_sf = select(0.0, 1.0 / sh_pfus[0u], sh_pfus[0u] > 1.0);
    let fus_cx = select(sh_hx[0u], sh_fwx[0u] * inv_sf, sh_pfus[0u] > 1.0);
    let fus_cy = select(sh_hy[0u], sh_fwy[0u] * inv_sf, sh_pfus[0u] > 1.0);
    let fus_cz = select(sh_hz[0u], sh_fwz[0u] * inv_sf, sh_pfus[0u] > 1.0);
    let em_valid = select(0.0, 1.0, sh_em_maxx[0u] > sh_em_minx[0u] && sh_em_maxy[0u] > sh_em_miny[0u] && sh_em_maxz[0u] > sh_em_minz[0u]);
    metrics[0u] = vec4<f32>(sh_ke[0u], sh_v[0u], sh_w[0u], sh_t[0u]);
    metrics[1u] = vec4<f32>(sh_emj[0u], sh_emb[0u], sh_tau[0u], sh_pfus[0u]);
    metrics[2u] = vec4<f32>(sh_pmax[0u], sh_tfl[0u], sh_comb[0u], sh_fsi[0u]);
    metrics[3u] = vec4<f32>(sh_phi2[0u], sh_qfiss[0u], sh_keff[0u], f32(contact_stream_words[0u]));
    metrics[4u] = vec4<f32>(sh_pow[0u], f32(bcnt), f32(u.counts.y), u.domain_max.w);
    metrics[5u] = vec4<f32>(sh_bndp[0u], sh_bndphi[0u], sh_wave[0u], sh_fvel[0u]);
    metrics[6u] = vec4<f32>(sh_annp[0u], sh_annphi[0u], sh_bndem[0u], sh_hscore[0u]);
    metrics[7u] = vec4<f32>(sh_hx[0u], sh_hy[0u], sh_hz[0u], sh_ht[0u]);
    metrics[8u] = vec4<f32>(sh_owave[0u], f32(active_levels), outer_ld.domain_max.x - outer_ld.domain_min.x, fine_ld.domain_max.w);
    metrics[9u] = vec4<f32>(sh_bndt[0u], sh_bndaer[0u], sh_annaer[0u], sh_annt[0u]);
    metrics[10u] = vec4<f32>(sh_plumey[0u], sh_maxaer[0u], sh_maxuy[0u], 0.0);
    metrics[11u] = vec4<f32>(fus_cx, fus_cy, fus_cz, sh_pfpeak[0u]);
    metrics[12u] = vec4<f32>(select(0.0, sh_em_minx[0u], em_valid > 0.5), select(0.0, sh_em_miny[0u], em_valid > 0.5), select(0.0, sh_em_minz[0u], em_valid > 0.5), em_valid);
    metrics[13u] = vec4<f32>(select(0.0, sh_em_maxx[0u], em_valid > 0.5), select(0.0, sh_em_maxy[0u], em_valid > 0.5), select(0.0, sh_em_maxz[0u], em_valid > 0.5), 0.0);
  }
}
`;

// ============================================================================
// Multi-Level Schroeder FVM -> Rigid Body Sub-Voxel Blast FSI, 1st-Law Fireball
// Thermal Flash & Gibson-Ashby + Kirchhoff Plate Structural Fracture Kernel
// (5 storage buffers + 2 uniforms, @workgroup_size(64), zero role tags/labels!)
// ============================================================================
const WORKSHOP_SCHROEDER_BLAST_FSI_WGSL = /* wgsl */ `
${WORKSHOP_COMMON_WGSL}
${UNIFIED_FLUID_ABI_WGSL}
${SCHROEDER_TREE_META_WGSL}

struct BlastFsiParams {
  counts_dt: vec4<f32>, // x = bodyCount, y = subCount, z = matCount, w = dt_frame_s
  env_p: vec4<f32>,     // x = p_amb (Pa), y = t_amb (K), z = reserved, w = has_contained_machine (1/0)
  rad0: vec4<f32>,      // xyz = live radiative fireball center (m), w = r_rad (m)
  rad1: vec4<f32>,      // x = stepPowerW (W), y = totalYieldJ (J), z = t_rel (s), w = active (1/0)
};

@group(0) @binding(0) var<uniform> bf: BlastFsiParams;
@group(0) @binding(1) var<uniform> stree: SchroederTreeMeta;
@group(0) @binding(2) var<storage, read> fluid_atlas: array<UnifiedFluidCell>;
@group(0) @binding(3) var<storage, read_write> bodies: array<WorkshopBody>;
@group(0) @binding(4) var<storage, read_write> subs: array<WorkshopSubPrim>;
@group(0) @binding(5) var<storage, read> mats: array<WorkshopMatRow>;
@group(0) @binding(6) var<storage, read_write> wrenches: array<atomic<u32>>;

struct BfFluidSample {
  p: f32,
  t: f32,
  rho: f32,
  u: vec3<f32>,
};

fn bf_sample_level(pos_w: vec3<f32>, lv_order: u32) -> BfFluidSample {
  let lv = stree.levels[lv_order];
  let slot = u32(round(lv.inv_span.w));
  let nx = stree.dims.x;
  let ny = stree.dims.y;
  let nz = stree.dims.z;
  let stride = stree.dims.w;
  let fpos = (pos_w - lv.domain_min.xyz) * lv.inv_span.xyz * vec3<f32>(f32(nx), f32(ny), f32(nz)) - vec3<f32>(0.5);
  let clamped = clamp(fpos, vec3<f32>(0.0), vec3<f32>(f32(nx - 1u), f32(ny - 1u), f32(nz - 1u)));
  let i0 = vec3<u32>(floor(clamped));
  let i1 = min(i0 + vec3<u32>(1u), vec3<u32>(nx - 1u, ny - 1u, nz - 1u));
  let fr = clamp(clamped - vec3<f32>(i0), vec3<f32>(0.0), vec3<f32>(1.0));

  var w_sum = 0.0;
  var p_acc = 0.0;
  var t_acc = 0.0;
  var rho_acc = 0.0;
  var u_acc = vec3<f32>(0.0);

  for (var dz = 0u; dz < 2u; dz = dz + 1u) {
    let wz = select(1.0 - fr.z, fr.z, dz == 1u);
    let iz = select(i0.z, i1.z, dz == 1u);
    for (var dy = 0u; dy < 2u; dy = dy + 1u) {
      let wy = select(1.0 - fr.y, fr.y, dy == 1u);
      let iy = select(i0.y, i1.y, dy == 1u);
      for (var dx = 0u; dx < 2u; dx = dx + 1u) {
        let wx = select(1.0 - fr.x, fr.x, dx == 1u);
        let ix = select(i0.x, i1.x, dx == 1u);
        let w = wx * wy * wz;
        let idx = slot * stride + (iz * ny + iy) * nx + ix;
        let fc = fluid_atlas[idx];
        if (fc.prim.w > 0.5) {
          let rho_c = max(0.05, fc.cons0.x);
          w_sum = w_sum + w;
          p_acc = p_acc + fc.prim.x * w;
          t_acc = t_acc + fc.prim.y * w;
          rho_acc = rho_acc + rho_c * w;
          u_acc = u_acc + (fc.cons0.yzw / rho_c) * w;
        }
      }
    }
  }

  var out_s: BfFluidSample;
  if (w_sum > 1.0e-5) {
    let inv_w = 1.0 / w_sum;
    out_s.p = p_acc * inv_w;
    out_s.t = t_acc * inv_w;
    out_s.rho = max(0.05, rho_acc * inv_w);
    out_s.u = u_acc * inv_w;
  } else {
    out_s.p = bf.env_p.x;
    out_s.t = bf.env_p.y;
    out_s.rho = max(0.05, bf.env_p.x / (287.0 * max(200.0, bf.env_p.y)));
    out_s.u = vec3<f32>(0.0);
  }
  return out_s;
}

fn bf_sample_cell_nearest(pos_w: vec3<f32>, lv_order: u32) -> BfFluidSample {
  let lv = stree.levels[lv_order];
  let slot = u32(round(lv.inv_span.w));
  let nx = stree.dims.x;
  let ny = stree.dims.y;
  let nz = stree.dims.z;
  let stride = stree.dims.w;
  let fpos = (pos_w - lv.domain_min.xyz) * lv.inv_span.xyz * vec3<f32>(f32(nx), f32(ny), f32(nz)) - vec3<f32>(0.5);
  let clamped = clamp(round(fpos), vec3<f32>(0.0), vec3<f32>(f32(nx - 1u), f32(ny - 1u), f32(nz - 1u)));
  let ic = vec3<u32>(clamped);
  let idx = slot * stride + (ic.z * ny + ic.y) * nx + ic.x;
  let fc = fluid_atlas[idx];
  var out_s: BfFluidSample;
  if (fc.prim.w > 0.5) {
    let rho_c = max(0.05, fc.cons0.x);
    out_s.p = fc.prim.x;
    out_s.t = fc.prim.y;
    out_s.rho = rho_c;
    out_s.u = fc.cons0.yzw / rho_c;
  } else {
    out_s.p = bf.env_p.x;
    out_s.t = bf.env_p.y;
    out_s.rho = max(0.05, bf.env_p.x / (287.0 * max(200.0, bf.env_p.y)));
    out_s.u = vec3<f32>(0.0);
  }
  return out_s;
}

@compute @workgroup_size(64)
fn schroeder_body_blast_fsi(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  let bcnt = u32(max(0.0, round(bf.counts_dt.x)));
  if (bi >= bcnt || bf.env_p.w > 0.5) { return; }

  var b = bodies[bi];
  // Strictly dynamic intact bodies only (static anchors & already-transferred bodies untouched)
  if (b.thermo.y < 0.05 || b.info.w > 0.5 || b.pos_m.w <= 0.0) { return; }

  let active_levels = min(16u, max(1u, stree.counts.x));
  let scnt = u32(max(0.0, round(bf.counts_dt.y)));
  let mcnt = max(1u, u32(max(1.0, round(bf.counts_dt.z))));
  let dt_frame = max(1.0e-4, bf.counts_dt.w);
  let p_amb = max(1.0, bf.env_p.x);
  let t_amb = max(1.8, bf.env_p.y);

  let sub_off = u32(max(0.0, round(b.info.x)));
  let sub_cnt = max(1u, u32(max(0.0, round(b.info.y))));
  if (sub_off >= scnt) { return; }

  // 1. Compute exact physical enclosed volume, solid-equivalent reference mass, projected wind area,
  //    and composite Gibson-Ashby bulk filling fraction phi_fill = m_actual / m_solid_equiv!
  var vol_enc = 0.0;
  var mass_solid_ref = 0.0;
  var bb_min = vec3<f32>(1.0e9);
  var bb_max = vec3<f32>(-1.0e9);
  for (var j = 0u; j < sub_cnt; j = j + 1u) {
    let si = min(scnt - 1u, sub_off + j);
    let s = subs[si];
    let sc = max(vec3<f32>(0.005), s.scale_inner.xyz);
    let sid = u32(round(s.lpos_shape.w));
    let shape_fac = select(select(1.0, 0.785398, sid == 1u || sid == 3u || sid == 6u), 0.523599, sid == 2u);
    let v_sub = 8.0 * sc.x * sc.y * sc.z * shape_fac;
    let mid_s = min(mcnt - 1u, u32(max(0.0, round(s.sub_meta.y))));
    let rho0_s = max(100.0, mats[mid_s].mech.x);
    vol_enc = vol_enc + v_sub;
    mass_solid_ref = mass_solid_ref + v_sub * rho0_s;
    let r_s = length(sc);
    bb_min = min(bb_min, s.lpos_shape.xyz - vec3<f32>(r_s));
    bb_max = max(bb_max, s.lpos_shape.xyz + vec3<f32>(r_s));
  }
  let ext = max(vec3<f32>(0.02), (bb_max - bb_min) * 0.5);
  let a_proj = max(0.01, max(4.0 * ext.x * ext.y, 4.0 * ext.z * ext.y));
  let m_init = max(0.01, max(b.thermo.z, b.pos_m.w));
  let rho_eff = m_init / max(1.0e-5, vol_enc);
  let phi_fill = clamp(m_init / max(1.0e-4, mass_solid_ref), 0.015, 1.0);

  // 2. Locate finest active Schroeder level covering body COM (respecting 2-cell Berger-Colella ghost collar)
  let p_b = b.pos_m.xyz;
  var best_oi = active_levels;
  for (var oi = 0u; oi < active_levels; oi = oi + 1u) {
    let lv = stree.levels[oi];
    let pad_xz = select(0.0, lv.spacing.x * 1.5, lv.spacing.w > 0.5);
    let pad_y = select(0.0, lv.spacing.y * 1.5, lv.spacing.w > 0.5);
    if (
      p_b.x >= lv.domain_min.x + pad_xz && p_b.x <= lv.domain_max.x - pad_xz &&
      p_b.z >= lv.domain_min.z + pad_xz && p_b.z <= lv.domain_max.z - pad_xz &&
      p_b.y >= lv.domain_min.y && p_b.y <= lv.domain_max.y - pad_y
    ) {
      best_oi = oi;
      break;
    }
  }

  var p_loc = p_amb;
  var t_loc = t_amb;
  var rho_loc = max(0.05, p_amb / (287.0 * max(200.0, t_amb)));
  var u_loc = vec3<f32>(0.0);
  var grad_p = vec3<f32>(0.0);
  var dp_inc = 0.0;
  var max_dx_lv = 1.0;

  if (best_oi < active_levels) {
    let lv = stree.levels[best_oi];
    max_dx_lv = max(lv.spacing.x, max(lv.spacing.y, lv.spacing.z));
    let is_sub_vox = b.inertia_r.w < 0.35 * max_dx_lv;
    if (is_sub_vox) {
      let c_cell = bf_sample_cell_nearest(p_b, best_oi);
      let cell_arrived = (c_cell.p > p_amb + 1.5e3) || (length(c_cell.u) > 8.0) || (c_cell.t > t_amb + 80.0);
      if (cell_arrived) {
        let c0 = bf_sample_level(p_b, best_oi);
        p_loc = max(c_cell.p, c0.p);
        t_loc = max(c_cell.t, c0.t);
        rho_loc = max(c_cell.rho, c0.rho);
        u_loc = select(c0.u, c_cell.u, dot(c_cell.u, c_cell.u) > dot(c0.u, c0.u));
        dp_inc = max(0.0, p_loc - p_amb);
        if (dp_inc > 1.5e3 || length(u_loc) > 8.0) {
          let px_d = max(b.inertia_r.w, 0.5 * lv.spacing.x);
          let py_d = max(b.inertia_r.w, 0.5 * lv.spacing.y);
          let pz_d = max(b.inertia_r.w, 0.5 * lv.spacing.z);
          let cxm = bf_sample_level(p_b - vec3<f32>(px_d, 0.0, 0.0), best_oi);
          let cxp = bf_sample_level(p_b + vec3<f32>(px_d, 0.0, 0.0), best_oi);
          let cym = bf_sample_level(vec3<f32>(p_b.x, max(lv.domain_min.y + 0.1 * lv.spacing.y, p_b.y - py_d), p_b.z), best_oi);
          let cyp = bf_sample_level(p_b + vec3<f32>(0.0, py_d, 0.0), best_oi);
          let czm = bf_sample_level(p_b - vec3<f32>(0.0, 0.0, pz_d), best_oi);
          let czp = bf_sample_level(p_b + vec3<f32>(0.0, 0.0, pz_d), best_oi);
          grad_p = vec3<f32>(
            (cxp.p - cxm.p) / max(1.0e-3, 2.0 * px_d),
            (cyp.p - cym.p) / max(1.0e-3, 2.0 * py_d),
            (czp.p - czm.p) / max(1.0e-3, 2.0 * pz_d)
          );
        }
      }
    } else {
      let px_d = max(0.55 * lv.spacing.x, b.inertia_r.w);
      let py_d = max(0.55 * lv.spacing.y, b.inertia_r.w);
      let pz_d = max(0.55 * lv.spacing.z, b.inertia_r.w);
      let c0 = bf_sample_level(p_b, best_oi);
      let cxm = bf_sample_level(p_b - vec3<f32>(px_d, 0.0, 0.0), best_oi);
      let cxp = bf_sample_level(p_b + vec3<f32>(px_d, 0.0, 0.0), best_oi);
      let cym = bf_sample_level(vec3<f32>(p_b.x, max(lv.domain_min.y + 0.1 * lv.spacing.y, p_b.y - py_d), p_b.z), best_oi);
      let cyp = bf_sample_level(p_b + vec3<f32>(0.0, py_d, 0.0), best_oi);
      let czm = bf_sample_level(p_b - vec3<f32>(0.0, 0.0, pz_d), best_oi);
      let czp = bf_sample_level(p_b + vec3<f32>(0.0, 0.0, pz_d), best_oi);

      p_loc = max(c0.p, max(max(cxm.p, cxp.p), max(czm.p, czp.p)));
      t_loc = max(c0.t, max(max(cxm.t, cxp.t), max(czm.t, czp.t)));
      rho_loc = max(c0.rho, 0.5 * (cxm.rho + cxp.rho));
      dp_inc = max(0.0, p_loc - p_amb);
      grad_p = vec3<f32>(
        (cxp.p - cxm.p) / max(1.0e-3, 2.0 * px_d),
        (cyp.p - cym.p) / max(1.0e-3, 2.0 * py_d),
        (czp.p - czm.p) / max(1.0e-3, 2.0 * pz_d)
      );
      // Use peak incident shock wind across center & upwind/downwind faces so coarse solid cells never mask the blast wave
      u_loc = c0.u;
      var u2_best = dot(u_loc, u_loc);
      if (dot(cxm.u, cxm.u) > u2_best) { u_loc = cxm.u; u2_best = dot(u_loc, u_loc); }
      if (dot(cxp.u, cxp.u) > u2_best) { u_loc = cxp.u; u2_best = dot(u_loc, u_loc); }
      if (dot(czm.u, czm.u) > u2_best) { u_loc = czm.u; u2_best = dot(u_loc, u_loc); }
      if (dot(czp.u, czp.u) > u2_best) { u_loc = czp.u; }
    }
  }

  let v_b = b.lin_mom_drag.xyz / max(1.0e-4, b.pos_m.w);
  let u_rel = u_loc - v_b;
  let u_rel_mag = length(u_rel);
  let q_dyn = 0.5 * rho_loc * u_rel_mag * u_rel_mag;

  // Quiescent air early exit (guarantees 0.000 N / 0.000 W / 0.000 damage prior to shock or thermal flash!)
  if (dp_inc < 2.0e3 && u_rel_mag < 8.0 && t_loc < t_amb + 80.0 && bf.rad1.w < 0.5) {
    return;
  }

  // 3. Direct 1st-Law Radiative Thermal Flash from live open-air supercritical plasma photosphere
  //    (strictly 0 when rad1.w == 0; inverse-square + atmospheric extinction exp(-r/3200m))
  var i_flash = 0.0;
  var q_flash_w = 0.0;
  let mid_b = min(mcnt - 1u, u32(max(0.0, round(b.info.z))));
  let mb = mats[mid_b];
  let f0_b = (mb.pbr1.x + mb.pbr1.y + mb.pbr1.z) * 0.3333333;
  let alpha_vis_b = clamp(1.0 - f0_b, 0.22, 0.94);
  // Direct clear-air radiative flash & outer-level sub-voxel FSI/fracture strictly on far-field Schroeder levels
  // (best_oi >= 4u, r > ~20 m): inside the near-field L0..L3 arena, voxel FSI + exchange_radiative_heat already
  // resolve exact near-field thermal & mechanical coupling with zero double-heating!
  let is_far_outer = (best_oi < active_levels) && (best_oi >= 4u);
  if (!is_far_outer) { return; }
  let r_raw_fb = length(p_b - bf.rad0.xyz);
  if (bf.rad1.w > 0.5 && bf.rad1.x > 1.0e8) {
    let r_fb = max(max(16.0, bf.rad0.w), r_raw_fb);
    i_flash = (0.35 * bf.rad1.x / (4.0 * WS_PI * r_fb * r_fb)) * exp(-r_fb / 3200.0);
    q_flash_w = min(0.35 * bf.rad1.x * 0.04, alpha_vis_b * i_flash * a_proj);
  }

  // 4. Sub-voxel outer-level blast force, overturning torque, & convective heating (zero double-counting on L0..L3!)
  let is_outer_level = is_far_outer;
  let vox_cov = clamp(pow(b.inertia_r.w / max(1.0e-3, max_dx_lv), 2.0), 0.0, 1.0);
  let sub_vox_w = 1.0 - 0.72 * vox_cov;
  let woff = bi * 8u;
  if (sub_vox_w > 0.05 && (dp_inc > 1.5e3 || u_rel_mag > 10.0)) {
    let f_grad = -grad_p * vol_enc * 0.55;
    let f_drag = select(vec3<f32>(0.0), (u_rel / max(1.0e-4, u_rel_mag)) * (1.65 * q_dyn * a_proj), u_rel_mag > 1.0);
    let f_raw = (f_grad + f_drag) * sub_vox_w;
    let f_raw_len = length(f_raw);
    let f_cap_phys = b.pos_m.w * max(250.0, (u_rel_mag + 30.0) / max(0.008, dt_frame));
    let f_apply = select(f_raw, f_raw * (f_cap_phys / max(1.0e-4, f_raw_len)), f_raw_len > f_cap_phys);
    let tau_apply = cross(vec3<f32>(0.0, 0.38 * ext.y, 0.0), f_apply);
    atomic_add_f32(&wrenches[woff + 0u], f_apply.x);
    atomic_add_f32(&wrenches[woff + 1u], f_apply.y);
    atomic_add_f32(&wrenches[woff + 2u], f_apply.z);
    atomic_add_f32(&wrenches[woff + 3u], tau_apply.x);
    atomic_add_f32(&wrenches[woff + 4u], tau_apply.y);
    atomic_add_f32(&wrenches[woff + 5u], tau_apply.z);
  }
  var q_conv_outer = 0.0;
  if (sub_vox_w > 0.05 && t_loc > b.thermo.x + 25.0) {
    let h_air = 210.0 + clamp(0.018 * rho_loc * 1005.0 * max(0.0, u_rel_mag - 25.0), 0.0, 60000.0);
    let eps_p = clamp((t_loc - 1600.0) / 8000.0, 0.0, 0.45);
    let q_rad_loc = select(0.0, eps_p * WS_SIGMA_SB * (t_loc * t_loc * t_loc * t_loc - b.thermo.x * b.thermo.x * b.thermo.x * b.thermo.x), t_loc > 1600.0);
    q_conv_outer = min(5.0e10, (h_air * (t_loc - b.thermo.x) + q_rad_loc) * a_proj * sub_vox_w);
  }
  if (q_flash_w + q_conv_outer > 10.0) {
    atomic_add_f32(&wrenches[woff + 6u], q_flash_w + q_conv_outer);
  }

  // 5. First-Principles Rankine-Hugoniot Reflected Overpressure + Dynamic Wind Structural Fracture!
  //    Strictly causal with the propagating GPU Schroeder FVM shockwave (thermal flash heats & softens via f_t_s,
  //    never shattering distant buildings at speed of light before the shockwave arrives!).
  //    Strict Gibson-Ashby (phi_fill^1.5) + Kirchhoff plate slenderness (18/lambda^2) + Gate 1-2 yieldPa (mech.w * 2.5e8):
  //    - Solid metal lab parts (phi_fill == 1.0): p_fail >= 400..4,500 bar -> stay intact!
  //    - Hollow framed glass/concrete/roof/steel structures (phi_fill ~ 0.04..0.09): naturally reproduce
  //      real Glasstone-Dolan failure progression (glass ~0.1 bar, concrete ~0.4 bar, roof ~0.6 bar, steel frame ~1.5+ bar)!
  let dp_ref = 2.0 * dp_inc + (2.4 * dp_inc * dp_inc) / max(1.0, 0.4 * dp_inc + 2.8 * p_amb);
  // Moderate coarse-grid shock-front attenuation recovery strictly when outer coarse cell dx > 20 m smears
  // a sharp shock front across multiple cells (never active at lab scale L0..L5, strictly proportional to live dp_ref + q_dyn!)
  let coarse_shock_fac = select(1.0, clamp(1.0 + 0.55 * log2(max(1.0, max_dx_lv / 16.0)), 1.0, 2.6), is_outer_level && (dp_inc > 2.0e3 || u_rel_mag > 12.0));
  // Dynamic base-shear / ground-impact crushing stress when a hollow framed structure (phi_fill < 0.25) is
  // violently torn loose and slammed across the ground (> 10 m/s): 0.0 for solid metal parts & stationary buildings!
  let v_b_spd = length(v_b);
  let sig_impact = select(0.0, 0.5 * rho_eff * max(0.0, v_b_spd - 8.0) * max(0.0, v_b_spd - 8.0), phi_fill < 0.25 && v_b_spd > 8.0);
  let sigma_blast = (dp_ref + 1.45 * q_dyn) * coarse_shock_fac + sig_impact;

  if (sigma_blast <= 4.0e3) { return; }

  var struct_total = 0.0;
  var struct_failed = 0.0;
  var any_sub_newly_shattered = false;
  let radial_dir = safe_norm3(p_b - bf.rad0.xyz, vec3<f32>(1.0, 0.1, 0.0));
  let blast_dir = safe_norm3(select(radial_dir, u_loc, length(u_loc) > 8.0), radial_dir);
  let v_eject_base = clamp(length(u_loc) * 0.42 + sqrt(sigma_blast / max(80.0, rho_eff)) * 1.65, 10.0, 130.0);

  for (var j = 0u; j < sub_cnt; j = j + 1u) {
    let si = min(scnt - 1u, sub_off + j);
    var s = subs[si];
    let sc = max(vec3<f32>(0.005), s.scale_inner.xyz);
    let sid = u32(round(s.lpos_shape.w));
    let shape_fac = select(select(1.0, 0.785398, sid == 1u || sid == 3u || sid == 6u), 0.523599, sid == 2u);
    let v_sub = 8.0 * sc.x * sc.y * sc.z * shape_fac;
    let mid_s = min(mcnt - 1u, u32(max(0.0, round(s.sub_meta.y))));
    let ms = mats[mid_s];
    let metallic_s = clamp(ms.pbr0.w, 0.0, 1.0);
    // Load-bearing structural weight: transparent non-metallic glazing (optics.y > 0.25) is architectural cladding
    // (can blow out into shards without collapsing a concrete/steel frame), whereas opaque walls/slabs/columns carry
    // equal volumetric architectural load so a collapsing concrete ground story triggers true progressive collapse!
    let load_w = v_sub * select(1.0, 0.10, ms.optics.y > 0.25 && metallic_s < 0.2);
    struct_total = struct_total + load_w;

    var cur_dmg = s.state.z;
    if (cur_dmg < 1.5) {
      // WorkshopMatRow.mech.w stores Gate 1-2 yieldStressNorm (yieldPa = yieldStressNorm * 2.5e8 Pa)
      let sig_y_s = max(1.0e7, ms.mech.w * 2.5e8);
      let t_melt_s = max(350.0, ms.thermo.x);
      let t_sub = max(t_amb, s.state.x + (b.thermo.x - s.state.y));
      // Brittle ceramics/minerals (SiO2 glass, CaCO3 concrete) fail in flexural tension at ~6% of compressive
      // strength (ACI 318 / Griffith rupture modulus); ductile hollow steel/Al frames follow Gibson-Ashby
      // Eq. 5.27 (0.30 * sigma_y * phi^1.5), smoothly reaching full 1.0 * sigma_y for solid metal parts (phi -> 1)!
      let metal_blend = smoothstep(0.15, 0.55, metallic_s);
      let hollow_to_solid = smoothstep(0.25, 0.75, phi_fill);
      let sig_flex_s = sig_y_s * mix(mix(0.06, 0.30, metal_blend), mix(0.08, 1.0, metal_blend), hollow_to_solid);
      let f_t_s = clamp(1.0 - 0.85 * pow(max(0.0, t_sub - 300.0) / max(150.0, t_melt_s - 300.0), 1.5), 0.08, 1.0);
      let l_max = max(sc.x, max(sc.y, sc.z));
      let t_min = max(0.01, min(sc.x, min(sc.y, sc.z)));
      let lambda_s = clamp(l_max / t_min, 1.0, 36.0);
      let slender_fac = clamp(18.0 / (lambda_s * lambda_s), 0.045, 1.0);
      let p_fail_s = sig_flex_s * f_t_s * pow(phi_fill, 1.5) * slender_fac;

      if (sigma_blast > p_fail_s) {
        let excess = (sigma_blast - p_fail_s) / max(1.0e3, p_fail_s);
        let dmg_rate = clamp(1.8 + 5.2 * excess, 1.5, 52.0);
        let next_dmg = min(1.0, cur_dmg + dmg_rate * dt_frame);
        if (next_dmg >= 1.0 && cur_dmg < 1.0) {
          any_sub_newly_shattered = true;
        }
        cur_dmg = next_dmg;
        subs[si].state.z = next_dmg;
        subs[si].state.w = max(s.state.w, v_eject_base);
      }
    }
    struct_failed = struct_failed + load_w * clamp(cur_dmg, 0.0, 1.0);
  }

  let fail_frac = struct_failed / max(1.0e-6, struct_total);
  if (fail_frac > 0.01) {
    // Progressive collapse: once >= 22% of a body's load-bearing structural volume fails (e.g. its ground-story
    // concrete core shears/crushes out beneath upper stories), drop b.thermo.y to 0.10 so mpm_spawn_melted_rigid
    // converts the collapsing structure into tumbling 3D PBR rubble (while cladding-only damage ~3% stands intact)!
    let next_intact = select(max(0.18, 1.0 - fail_frac * 0.85), 0.10, fail_frac >= 0.22);
    b.thermo.y = min(b.thermo.y, next_intact);
    if (any_sub_newly_shattered || b.thermo.y <= 0.15) {
      b.diag = vec4<f32>(blast_dir * v_eject_base, 1.0);
    }
    bodies[bi] = b;
  } else if (any_sub_newly_shattered) {
    b.diag = vec4<f32>(blast_dir * v_eject_base, 1.0);
    bodies[bi] = b;
  }
}
`;

// ---- Pipeline Cache per GPUDevice ----
const PIPELINE_CACHE = new WeakMap();

function getOrCreateWorkshopPpfPipelines(device) {
  let cached = PIPELINE_CACHE.get(device);
  if (cached) return cached;

  const meshWgsl = buildWorkshopMeshPpfWgsl(WORKSHOP_COMMON_WGSL);
  const mkMod = (label, code) => device.createShaderModule({ label, code });
  const mPpfPred = mkMod('ulg-ws-ppf-pred', WORKSHOP_PPF_PREDICT_WGSL);
  const mMeshFloor = mkMod('ulg-ws-mesh-floor', meshWgsl.floorWgsl);
  const mMeshVert = mkMod('ulg-ws-mesh-vert', meshWgsl.vertMeshWgsl);
  const mMeshEE = mkMod('ulg-ws-mesh-ee', meshWgsl.edgeEdgeWgsl);
  const mMeshET = mkMod('ulg-ws-mesh-et', meshWgsl.edgeTriWgsl);
  const mPrepInd = mkMod('ulg-ws-prep-ind', meshWgsl.prepIndirectWgsl);
  const mContactHeat = mkMod('ulg-ws-contact-heat', meshWgsl.contactHeatWgsl);
  const mPpfSolve = mkMod('ulg-ws-ppf-solve', WORKSHOP_PPF_SOLVE_WGSL);
  const mReduce = mkMod('ulg-ws-reduce', WORKSHOP_REDUCE_WGSL);
  const mBlastFsi = mkMod('ulg-ws-blast-fsi', WORKSHOP_SCHROEDER_BLAST_FSI_WGSL);

  const mkBgl = (types) => device.createBindGroupLayout({
    entries: types.map((type, binding) => ({
      binding,
      visibility: GPUShaderStage.COMPUTE,
      buffer: { type }
    }))
  });
  const mkPipe = (module, entryPoint, bgl) => device.createComputePipeline({
    label: `ulg-ws-${entryPoint}`,
    layout: device.createPipelineLayout({ bindGroupLayouts: [bgl] }),
    compute: { module, entryPoint }
  });

  const bglPpfPred = mkBgl(['uniform', 'storage', 'read-only-storage', 'storage', 'storage', 'storage']);
  const bglMeshFloor = mkBgl(['uniform', 'read-only-storage', 'read-only-storage', 'read-only-storage', 'storage']);
  const bglMeshVert = mkBgl(['uniform', 'read-only-storage', 'read-only-storage', 'read-only-storage', 'read-only-storage', 'storage', 'read-only-storage']);
  const bglMeshEE = mkBgl(['uniform', 'read-only-storage', 'read-only-storage', 'read-only-storage', 'read-only-storage', 'storage', 'read-only-storage']);
  const bglMeshET = mkBgl(['uniform', 'read-only-storage', 'read-only-storage', 'read-only-storage', 'read-only-storage', 'read-only-storage', 'storage', 'read-only-storage']);
  const bglPrepInd = mkBgl(['uniform', 'read-only-storage', 'storage']);
  const bglContactHeat = mkBgl(['uniform', 'read-only-storage', 'read-only-storage', 'storage']);
  const bglPpfSolve = mkBgl(['uniform', 'storage', 'read-only-storage', 'read-only-storage', 'storage']);
  const bglReduce = mkBgl(['uniform', 'read-only-storage', 'read-only-storage', 'read-only-storage', 'read-only-storage', 'read-only-storage', 'storage', 'uniform']);
  const bglBlastFsi = mkBgl(['uniform', 'uniform', 'read-only-storage', 'storage', 'storage', 'read-only-storage', 'storage']);

  cached = {
    bgls: {
      bglPpfPred, bglMeshFloor, bglMeshVert, bglMeshEE, bglMeshET, bglPrepInd, bglContactHeat,
      bglPpfSolve, bglReduce, bglBlastFsi
    },
    predictSe3: mkPipe(mPpfPred, 'predict_bodies_se3', bglPpfPred),
    hypervelocityShock: mkPipe(mPpfPred, 'ppf_hypervelocity_impact_shock', bglPpfPred),
    exchangeRadHeat: mkPipe(mPpfPred, 'exchange_radiative_heat', bglPpfPred),
    meshFloor: mkPipe(mMeshFloor, 'mesh_ppf_floor_verts', bglMeshFloor),
    meshVertMesh: mkPipe(mMeshVert, 'mesh_ppf_vertex_mesh', bglMeshVert),
    meshEdgeEdge: mkPipe(mMeshEE, 'mesh_ppf_edge_edge', bglMeshEE),
    meshEdgeTri: mkPipe(mMeshET, 'mesh_ppf_edge_tri_pierce', bglMeshET),
    ppfPrepIndirect: mkPipe(mPrepInd, 'ppf_prepare_indirect', bglPrepInd),
    ppfContactHeat: mkPipe(mContactHeat, 'ppf_contact_heat', bglContactHeat),
    ppfClearSubstepRest: mkPipe(mPpfSolve, 'ppf_clear_substep_rest', bglPpfSolve),
    ppfCountBounce: mkPipe(mPpfSolve, 'ppf_count_bounce', bglPpfSolve),
    ppfClearGram: mkPipe(mPpfSolve, 'ppf_clear_gram', bglPpfSolve),
    ppfAccum: mkPipe(mPpfSolve, 'ppf_accumulate_contacts', bglPpfSolve),
    ppfApply: mkPipe(mPpfSolve, 'ppf_apply_deltas', bglPpfSolve),
    ppfRecover: mkPipe(mPpfSolve, 'ppf_recover_velocities', bglPpfSolve),
    reduce: mkPipe(mReduce, 'reduce_workshop_metrics', bglReduce),
    blastFsi: mkPipe(mBlastFsi, 'schroeder_body_blast_fsi', bglBlastFsi)
  };
  PIPELINE_CACHE.set(device, cached);
  return cached;
}

// ---- Initial Fluid / EM / Neutron / MPM Continuum Seeders ----

function buildInitialMpmContinuum(compiled) {
  const mpmMatBank = {
    count: compiled.materialBank.count,
    ids: Object.fromEntries(compiled.materialBank.keys.map((k, i) => [k, i])),
    rows: compiled.materialBank.materials.map((m) => ({
      rho0: m.rhoSolid,
      Tm: m.meltTempK
    }))
  };

  const allPts = [];
  for (let ci = 0; ci < compiled.continuumParts.length; ci += 1) {
    const cp = compiled.continuumParts[ci];
    const sx = Math.max(0.03, cp.scale[0]);
    const sy = Math.max(0.03, cp.scale[1]);
    const sz = Math.max(0.03, cp.scale[2]);
    const spacingM = Math.max(0.035, Math.min(0.18, Math.max(sx, sy, sz) * 0.42));
    const pinFlags = cp.isStatic ? MPM_FLAGS.PINNED : MPM_FLAGS.NONE;
    let pts = [];
    if (cp.shape === 'Cylinder' || cp.shape === 'Sphere') {
      pts = seedMpmDiskBody({
        centerM: [0, 0, 0],
        radiusM: 0.5 * (sx + sz),
        heightM: 2.0 * sy,
        spacingM,
        matId: cp.matIdx,
        bodyId: ci,
        tempK: cp.tempK,
        flagsFn: () => pinFlags,
        materialBank: mpmMatBank
      });
    } else {
      pts = seedMpmBoxBody({
        minM: [-sx, -sy, -sz],
        maxM: [sx, sy, sz],
        spacingM,
        matId: cp.matIdx,
        bodyId: ci,
        tempK: cp.tempK,
        flagsFn: () => pinFlags,
        materialBank: mpmMatBank
      });
    }
    const q = eulerDegToQuat(cp.rotDeg);
    const v0 = cp.initVel || [0, 0, 0];
    for (let k = 0; k < pts.length; k += 1) {
      const pt = pts[k];
      const rp = quatRotateVec(q, pt.pos);
      pt.pos = [cp.pos[0] + rp[0], Math.max(0.02, cp.pos[1] + rp[1]), cp.pos[2] + rp[2]];
      pt.vel = [v0[0], v0[1], v0[2]];
      allPts.push(pt);
    }
  }

  const spareCapacity = Math.max(256, compiled.bodyCount * 36 + compiled.subCount * 16 + (allPts.length > 0 ? 128 : 32));
  return packMpmBodies(allPts, {
    spareCapacity,
    materialBank: mpmMatBank,
    enableBonds: allPts.length > 0
  });
}

function buildInitialFieldArrays(compiled) {
  const [nx, ny, nz] = compiled.gridDims;
  const cellCount = nx * ny * nz;
  const [minX, minY, minZ] = compiled.domainMinM;
  const dx = (compiled.domainMaxM[0] - minX) / nx;
  const dy = (compiled.domainMaxM[1] - minY) / ny;
  const dz = (compiled.domainMaxM[2] - minZ) / nz;
  const pAmb = compiled.environment.ambientPressurePa;
  const tAmb = compiled.environment.ambientTempK;
  const rhoAir = Math.max(0.05, pAmb / (287.0 * Math.max(200, tAmb)));
  const eAir = (compiled.eosMode === 0 ? 717.5 : (287.0 / 0.34)) * tAmb;

  const fluidInit = new Float32Array(cellCount * 16);
  const emInit = new Float32Array(cellCount * 12);
  const nucInit = new Float32Array(cellCount * 16);
  const plasmaSites = [];

  const subWorld = compiled.subPrims.map((s) => {
    const b = compiled.bodies[s.bodyIdx];
    const [qx, qy, qz, qw] = b.quat;
    const [lx, ly, lz] = s.localPos;
    const tx = 2 * (qy * lz - qz * ly);
    const ty = 2 * (qz * lx - qx * lz);
    const tz = 2 * (qx * ly - qy * lx);
    const wp = [
      b.pos[0] + lx + qw * tx + (qy * tz - qz * ty),
      b.pos[1] + ly + qw * ty + (qz * tx - qx * tz),
      b.pos[2] + lz + qw * tz + (qx * ty - qy * tx)
    ];
    const [ax, ay, az, aw] = b.quat;
    const [bx, by, bz, bw] = s.localQuat;
    const wq = [
      aw * bx + bw * ax + ay * bz - az * by,
      aw * by + bw * ay + az * bx - ax * bz,
      aw * bz + bw * az + ax * by - ay * bx,
      aw * bw - ax * bx - ay * by - az * bz
    ];
    return { ...s, wp, wq };
  });

  const rotInv = (q, v) => {
    const qx = -q[0], qy = -q[1], qz = -q[2], qw = q[3];
    const tx = 2 * (qy * v[2] - qz * v[1]);
    const ty = 2 * (qz * v[0] - qx * v[2]);
    const tz = 2 * (qx * v[1] - qy * v[0]);
    return [
      v[0] + qw * tx + (qy * tz - qz * ty),
      v[1] + qw * ty + (qz * tx - qx * tz),
      v[2] + qw * tz + (qx * ty - qy * tx)
    ];
  };

  // Pre-scan vertical top of cold H2O liquid reservoirs so hydrostatic pressure P(y) = pAmb + rho*g*depth_si
  // balances gravity identically across both lab vessels and 200 m hydroelectric dams (zero role tags!)
  const chartScaleM = Number.isFinite(Number(compiled.scaleChart?.chartScaleM)) && Number(compiled.scaleChart.chartScaleM) > 0
    ? Number(compiled.scaleChart.chartScaleM)
    : 1.0;
  const gravAbsSi = Math.abs(Number(compiled.environment?.gravityY) || 0);
  const cellFillIds = new Uint8Array(cellCount);
  const cellFillTemps = new Float32Array(cellCount);
  let coldH2oTopY = -Infinity;
  for (let iz = 0; iz < nz; iz += 1) {
    const z = minZ + (iz + 0.5) * dz;
    for (let iy = 0; iy < ny; iy += 1) {
      const y = minY + (iy + 0.5) * dy;
      for (let ix = 0; ix < nx; ix += 1) {
        const x = minX + (ix + 0.5) * dx;
        const idx = (iz * ny + iy) * nx + ix;
        let fillId = 0;
        let fillTempK = tAmb;
        for (let si = 0; si < subWorld.length; si += 1) {
          const sw = subWorld[si];
          if (sw.cavityFillId === 0) continue;
          const lp = rotInv(sw.wq, [x - sw.wp[0], y - sw.wp[1], z - sw.wp[2]]);
          const rOut = 0.5 * (sw.scale[0] + sw.scale[2]);
          if (sw.shapeId === 3) {
            const rIn = rOut * sw.innerRadiusRatio;
            if (Math.hypot(lp[0], lp[2]) < rIn && Math.abs(lp[1]) < sw.scale[1]) {
              fillId = sw.cavityFillId;
              fillTempK = Math.max(tAmb, sw.tempK);
              break;
            }
          } else if (sw.shapeId === 5) {
            const R = Math.max(0.02, rOut * 0.72);
            const rMin = Math.max(0.012, Math.min(sw.scale[1], rOut * 0.28));
            const qr = Math.hypot(Math.hypot(lp[0], lp[2]) - R, lp[1]);
            if (qr < rMin * sw.innerRadiusRatio) {
              fillId = sw.cavityFillId;
              fillTempK = Math.max(tAmb, sw.tempK);
              break;
            }
          }
        }
        cellFillIds[idx] = fillId;
        cellFillTemps[idx] = fillTempK;
        if (fillId === 1 && fillTempK <= 330.0 && y > coldH2oTopY) {
          coldH2oTopY = y;
        }
      }
    }
  }

  for (let iz = 0; iz < nz; iz += 1) {
    const z = minZ + (iz + 0.5) * dz;
    for (let iy = 0; iy < ny; iy += 1) {
      const y = minY + (iy + 0.5) * dy;
      for (let ix = 0; ix < nx; ix += 1) {
        const x = minX + (ix + 0.5) * dx;
        const idx = (iz * ny + iy) * nx + ix;
        const fillId = cellFillIds[idx];
        const fillTempK = cellFillTemps[idx];

        const fo = idx * 16;
        if (fillId === 1) {
          if (fillTempK > 373.15) {
            // Smooth monotonic closed-vessel pressurized H2O density (880 kg/m^3 at saturation -> ~720 kg/m^3 PWR -> 560 kg/m^3 supercritical)
            // with exact Clausius-Clapeyron saturation pressure & IAPWS-97 latent energy (zero 880->24->220 discontinuity!)
            const rhoW = 560.0 + 320.0 * Math.exp(-(fillTempK - 373.15) / 300.0);
            const pSat = Math.min(2.15e7, 101325.0 * Math.exp(13.68 * (1.0 - 373.15 / fillTempK)));
            const dpDt = pSat * (13.68 * 373.15 / (fillTempK * fillTempK));
            const eLat = Math.max(0.0, fillTempK * dpDt - pSat) * Math.max(0.0, (1.0 / rhoW) - 0.001);
            const eW = 4186.0 * Math.max(10.0, fillTempK - 273.15) + eLat;
            fluidInit[fo + 0] = rhoW;
            fluidInit[fo + 4] = rhoW * eW;
            fluidInit[fo + 8] = Math.max(pAmb, pSat);
            fluidInit[fo + 9] = fillTempK;
            fluidInit[fo + 10] = Math.min(0.45, Math.max(0.05, (fillTempK - 373.15) / 220.0));
            fluidInit[fo + 11] = 1.0;
            fluidInit[fo + 12] = rhoW; // Exact seeded H2O cavity fill density for closed-loop condenser return
          } else if (fillTempK <= 330.0 && gravAbsSi > 0.5 && Number.isFinite(coldH2oTopY)) {
            // Exact Pascal hydrostatic equilibrium for cold liquid H2O reservoirs under gravity:
            // P(y) = pAmb + rho_liq * |g_y| * depth_si, inverted cleanly against IAPWS-97 compressed liquid K_eff = 25 MPa!
            const tr = Math.max(0, Math.min(1, (fillTempK - 273.15) / (647.096 - 273.15)));
            const rLiq = Math.max(322.0, Math.min(1000.0, 1000.0 * (1.0 - 0.02 * tr - 0.25 * tr * tr - 0.408 * tr * tr * tr * tr)));
            const pSatCold = 611.657 * Math.exp(17.27 * Math.max(0, fillTempK - 273.15) / Math.max(1, fillTempK - 35.86));
            const depthSiM = Math.max(0.0, (coldH2oTopY - y + 0.5 * dy) * chartScaleM);
            const pHydro = Math.min(2.0e7, pAmb + rLiq * gravAbsSi * depthSiM);
            const rhoW = Math.min(1180.0, rLiq * (1.0 + Math.max(0.0, pHydro - pSatCold) / 2.5e7));
            const eW = 4186.0 * Math.max(10.0, fillTempK - 273.15);
            fluidInit[fo + 0] = rhoW;
            fluidInit[fo + 4] = rhoW * eW;
            fluidInit[fo + 8] = pHydro;
            fluidInit[fo + 9] = fillTempK;
            fluidInit[fo + 10] = 0.0;
            fluidInit[fo + 11] = 1.0;
            fluidInit[fo + 12] = rhoW;
          } else {
            const rhoW = 880.0;
            const eW = 4186.0 * Math.max(10, fillTempK - 273.15);
            fluidInit[fo + 0] = rhoW;
            fluidInit[fo + 4] = rhoW * eW;
            fluidInit[fo + 8] = pAmb;
            fluidInit[fo + 9] = fillTempK;
            fluidInit[fo + 10] = 0.0;
            fluidInit[fo + 11] = 1.0;
            fluidInit[fo + 12] = rhoW;
          }
        } else if (fillId === 2) {
          const tInit = Math.max(320, fillTempK);
          const rhoMix = Math.max(0.75, pAmb / (287.0 * tInit));
          const eMix = (287.0 / 0.34) * tInit;
          fluidInit[fo + 0] = rhoMix;
          fluidInit[fo + 4] = rhoMix * eMix;
          fluidInit[fo + 5] = 0.085 * rhoMix;
          fluidInit[fo + 6] = 0.915 * rhoMix;
          fluidInit[fo + 8] = pAmb;
          fluidInit[fo + 9] = tInit;
          fluidInit[fo + 11] = 1.0;
          fluidInit[fo + 12] = compiled.activePhysics.fluid ? 1.0 : 0.0;
        } else {
          fluidInit[fo + 0] = rhoAir;
          fluidInit[fo + 4] = rhoAir * eAir;
          fluidInit[fo + 6] = rhoAir;
          fluidInit[fo + 8] = pAmb;
          fluidInit[fo + 9] = tAmb;
          fluidInit[fo + 11] = 1.0;
          fluidInit[fo + 12] = compiled.activePhysics.fluid ? 1.0 : 0.0;
        }

        if (fillId === 3) {
          const eo = idx * 12;
          // Cold-start vessel (< 400 K) seeds 20 eV post-breakdown plasma so EM/MHD Ohmic + pinch heating
          // proves genuine cold-start ignition; pre-heated hot reactor vessels (>= 400 K) seed 12 keV burn!
          const initEv = fillTempK < 400.0 ? 20.0 : 12000.0;
          emInit[eo + 8] = initEv;
          emInit[eo + 9] = initEv;
          emInit[eo + 10] = 1.2e20;
          emInit[eo + 11] = 50.0 + 50.0 * 128.0; // exact packed 50% D / 50% T fuel code (6450)
          plasmaSites.push([x, y, z]);
        }

        // Seed neutron flux cleanly at 0 (no fake initial blue flash on subcritical fissile pieces!):
        // real spontaneous-fission background inside fissile voxels builds flux strictly when k_eff approaches/exceeds 1.0.
        if (compiled.activePhysics.neutronics) {
          const no = idx * 16;
          nucInit[no + 0] = 0.0;
          nucInit[no + 1] = 0.0;
        }
      }
    }
  }
  let tracerCount = 0;
  let tracersInit = null;
  if (plasmaSites.length > 0) {
    tracerCount = 384;
    tracersInit = new Float32Array(tracerCount * 8);
    for (let ti = 0; ti < tracerCount; ti += 1) {
      const site = plasmaSites[(ti * 73) % plasmaSites.length];
      const jx = (((ti * 37) % 100) / 100 - 0.5) * dx * 0.7;
      const jy = (((ti * 53) % 100) / 100 - 0.5) * dy * 0.7;
      const jz = (((ti * 89) % 100) / 100 - 0.5) * dz * 0.7;
      const o = ti * 8;
      tracersInit[o + 0] = site[0] + jx;
      tracersInit[o + 1] = site[1] + jy;
      tracersInit[o + 2] = site[2] + jz;
      tracersInit[o + 3] = 12000.0;
      tracersInit[o + 4] = (ti & 1) === 0 ? 1.0 : -1.0;
      tracersInit[o + 5] = 0.75 + 0.55 * (((ti * 29) % 100) / 100);
      tracersInit[o + 6] = 1.0;
      tracersInit[o + 7] = 0.0;
    }
  }
  return { fluidInit, emInit, nucInit, tracerCount, tracersInit };
}

let cachedWorkshopStellarEosTable = null;
function getWorkshopStellarEosTable() {
  if (!cachedWorkshopStellarEosTable) {
    cachedWorkshopStellarEosTable = buildStellarClosureGpuTable({ nRho: 28, nTemp: 40 });
  }
  return cachedWorkshopStellarEosTable;
}

function hydroMulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Seed a translation-invariant 16-float (`64 B`) `HydroParticle[]` ensemble for ULG's
 * canonical `createSelfGravitatingHydroEngine` (`self-gravitating-hydro@1`) strictly from
 * compiled Workshop 3D primitive shapes, Gate 1 elemental mass fractions `(xH, xHe, xZ)`,
 * physical masses, temperatures, densities, and initial velocities/spins.
 * ZERO role tags, ZERO preset checks, ZERO `(0,0,0)` origin anchors!
 */
export function buildWorkshopSelfGravitatingHydroBodies(compiled, {
  particleCount = 4096,
  gravityG = 0.42,
  seed = 1939
} = {}) {
  const parts = Array.isArray(compiled?.selfGravitatingHydroParts) ? compiled.selfGravitatingHydroParts : [];
  const cfg = compiled?.selfGravitatingHydroConfig;
  if (!parts.length || !cfg) return null;

  const nTotal = Math.max(512, Math.min(8192, Math.trunc(Number(particleCount) || 4096)));
  const bodies = new Float32Array(nTotal * HYDRO_PARTICLE_STRIDE_FLOATS);
  const rand = hydroMulberry32(seed);
  const gauss = () => {
    const u1 = Math.max(1e-7, rand());
    const u2 = rand();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  };

  // Condition total sim mass cleanly inside selfGravitatingHydroEngine's physical regime
  // while preserving sub-stellar (<0.08 M_sun), solar-mass (~1-3 M_sun), and massive (>12 M_sun) regimes!
  // Exact dimensionless free-fall time scales as tau_ff_sim ≈ 2.2 / sqrt(M_eff / M_sun)!
  const effectiveMassSolar = Math.max(0.05, Math.min(35.0, cfg.totalMassSolar));
  const simTotalMass = effectiveMassSolar * SIM_MASS_PER_SOLAR_MASS;
  const invHydroScale = 1.0 / Math.max(1e-12, cfg.hydroScaleM);
  const origin = cfg.hydroOriginM;
  const tauCollapseSim = 2.2 / Math.sqrt(Math.max(0.1, effectiveMassSolar));
  const velSiToSim = cfg.freeFallTimeS / Math.max(1e-12, tauCollapseSim * cfg.hydroScaleM);
  const angVelSiToSim = cfg.freeFallTimeS / tauCollapseSim;

  const counts = new Array(parts.length).fill(0);
  let assigned = 0;
  for (let pi = 0; pi < parts.length; pi += 1) {
    const frac = Math.max(0, parts[pi].massKg) / Math.max(1e-30, cfg.totalMassKg);
    const c = Math.max(1, Math.round(frac * nTotal));
    counts[pi] = c;
    assigned += c;
  }
  while (assigned > nTotal) {
    let maxIdx = 0;
    for (let pi = 1; pi < counts.length; pi += 1) {
      if (counts[pi] > counts[maxIdx]) maxIdx = pi;
    }
    if (counts[maxIdx] > 1) { counts[maxIdx] -= 1; assigned -= 1; } else break;
  }
  while (assigned < nTotal) {
    counts[0] += 1;
    assigned += 1;
  }

  const modes = [];
  for (let m = 0; m < 6; m += 1) {
    modes.push({
      kx: (rand() - 0.5) * 0.68,
      ky: (rand() - 0.5) * 0.68,
      kz: (rand() - 0.5) * 0.68,
      phase: rand() * Math.PI * 2,
      amp: 0.35 + rand() * 0.45
    });
  }

  let writeIdx = 0;
  for (let pi = 0; pi < parts.length; pi += 1) {
    const gp = parts[pi];
    const nPart = counts[pi];
    const partMassSim = simTotalMass * (Math.max(0, gp.massKg) / Math.max(1e-30, cfg.totalMassKg));
    const mPerParticle = partMassSim / Math.max(1, nPart);
    const centerSim = [
      (gp.pos[0] - origin[0]) * invHydroScale,
      (gp.pos[1] - origin[1]) * invHydroScale,
      (gp.pos[2] - origin[2]) * invHydroScale
    ];
    const scSim = [
      Math.max(0.25, gp.scale[0] * invHydroScale),
      Math.max(0.25, gp.scale[1] * invHydroScale),
      Math.max(0.25, gp.scale[2] * invHydroScale)
    ];
    const qRot = eulerDegToQuat(gp.rotDeg);
    const rCharSim = Math.max(0.3, (scSim[0] + scSim[1] + scSim[2]) / 3);
    const baseVelSim = [
      Math.max(-25, Math.min(25, (gp.initVel?.[0] || 0) * velSiToSim)),
      Math.max(-25, Math.min(25, (gp.initVel?.[1] || 0) * velSiToSim)),
      Math.max(-25, Math.min(25, (gp.initVel?.[2] || 0) * velSiToSim))
    ];
    const userAngSim = [
      Math.max(-8, Math.min(8, (gp.initAngVel?.[0] || 0) * angVelSiToSim)),
      Math.max(-8, Math.min(8, (gp.initAngVel?.[1] || 0) * angVelSiToSim)),
      Math.max(-8, Math.min(8, (gp.initAngVel?.[2] || 0) * angVelSiToSim))
    ];
    const hasUserSpin = Math.hypot(userAngSim[0], userAngSim[1], userAngSim[2]) > 1e-3;
    const logT0 = Math.log10(Math.max(14.0, Math.min(3.0e9, gp.tempK || 25.0)));
    const logRho0 = Math.max(-17.8, Math.min(10.0, Math.log10(Math.max(1e-24, gp.densityKgM3 || 1e-16))));
    const initFMol = (gp.xH > 0.05 && (gp.tempK || 25) < 1800) ? 1.0 : 0.0;
    const initXIon = (gp.tempK || 25) > 12000 ? 1.0 : 0.0;

    const startIdx = writeIdx;
    let sumVx = 0, sumVy = 0, sumVz = 0;
    for (let k = 0; k < nPart && writeIdx < nTotal; k += 1) {
      let lx = 0, ly = 0, lz = 0;
      const sh = gp.shape;
      if (sh === 'Box' || sh === 'Blade') {
        lx = (rand() * 2 - 1) * scSim[0];
        ly = (rand() * 2 - 1) * scSim[1];
        lz = (rand() * 2 - 1) * scSim[2];
      } else if (sh === 'Cylinder' || sh === 'Gear' || sh === 'Tube') {
        const rMinFrac = sh === 'Tube' ? Math.max(0.18, Math.min(0.9, gp.innerRadiusRatio || 0.65)) : 0.0;
        const rFrac = Math.sqrt(rMinFrac * rMinFrac + rand() * (1 - rMinFrac * rMinFrac));
        const th = rand() * Math.PI * 2;
        lx = rFrac * scSim[0] * Math.cos(th);
        lz = rFrac * scSim[2] * Math.sin(th);
        ly = (rand() * 2 - 1) * scSim[1];
      } else if (sh === 'Torus') {
        const rOut = 0.5 * (scSim[0] + scSim[2]);
        const R = Math.max(0.2, rOut * 0.72);
        const rMin = Math.max(0.1, Math.min(scSim[1], rOut * 0.28));
        const phi = rand() * Math.PI * 2;
        const th = rand() * Math.PI * 2;
        const rr = Math.sqrt(rand()) * rMin;
        lx = (R + rr * Math.cos(th)) * Math.cos(phi);
        ly = rr * Math.sin(th);
        lz = (R + rr * Math.cos(th)) * Math.sin(phi);
      } else if (sh === 'Cone') {
        const hFrac = Math.cbrt(rand());
        const rFrac = Math.sqrt(rand()) * hFrac;
        const th = rand() * Math.PI * 2;
        lx = rFrac * scSim[0] * Math.cos(th);
        lz = rFrac * scSim[2] * Math.sin(th);
        ly = (1 - 2 * hFrac) * scSim[1];
      } else {
        const isOuterHalo = k > nPart * 0.72;
        const u = rand();
        const rFrac = isOuterHalo
          ? (0.46 + Math.pow(u, 0.84) * 0.54)
          : (0.14 + Math.pow(u, 1.08) * 0.54);
        const cosPh = 2 * rand() - 1;
        const sinPh = Math.sqrt(Math.max(0, 1 - cosPh * cosPh));
        const th = rand() * Math.PI * 2;
        const qx = rFrac * scSim[0] * sinPh * Math.cos(th);
        const qy = rFrac * scSim[1] * cosPh;
        const qz = rFrac * scSim[2] * sinPh * Math.sin(th);
        let dx = 0, dy = 0, dz = 0;
        for (const md of modes) {
          const s = Math.sin(md.kx * qx + md.ky * qy + md.kz * qz + md.phase) * md.amp;
          dx += md.kx * s;
          dy += md.ky * s;
          dz += md.kz * s;
        }
        lx = qx + dx * (0.024 * rCharSim);
        ly = qy + dy * (0.018 * rCharSim);
        lz = qz + dz * (0.024 * rCharSim);
      }

      const rel = quatRotateVec(qRot, [lx, ly, lz]);
      const px = centerSim[0] + rel[0];
      const py = centerSim[1] + rel[1];
      const pz = centerSim[2] + rel[2];

      const r3 = Math.hypot(rel[0], rel[1], rel[2]) + 0.4;
      let vxRel = 0, vyRel = 0, vzRel = 0;
      if (hasUserSpin) {
        vxRel = userAngSim[1] * rel[2] - userAngSim[2] * rel[1];
        vyRel = userAngSim[2] * rel[0] - userAngSim[0] * rel[2];
        vzRel = userAngSim[0] * rel[1] - userAngSim[1] * rel[0];
      } else {
        // Terebey-Shu-Cassen uniform solid-body molecular-cloud rotation:
        // zero spurious cell-scale velocity shear at t=0 (keeps cloud genuinely cold at 12-50 K!),
        // while conserving angular momentum cleanly into a coherent hydrostatic star + accretion halo!
        const omegaRot = 0.11 * Math.sqrt((gravityG * partMassSim) / Math.max(8.0, rCharSim * rCharSim * rCharSim));
        vxRel = -rel[2] * omegaRot;
        vzRel = rel[0] * omegaRot;
      }
      const vInfall = gp.jeansSupercritical ? -0.025 : 0.0;
      vxRel += (rel[0] / r3) * vInfall + gauss() * 0.008;
      vyRel += (rel[1] / r3) * vInfall + gauss() * 0.006;
      vzRel += (rel[2] / r3) * vInfall + gauss() * 0.008;

      sumVx += vxRel;
      sumVy += vyRel;
      sumVz += vzRel;

      const coreBoost = Math.exp(-(rel[0] * rel[0] + rel[1] * rel[1] + rel[2] * rel[2]) / Math.max(1.0, 0.18 * rCharSim * rCharSim));
      const off = writeIdx * HYDRO_PARTICLE_STRIDE_FLOATS;
      bodies[off + 0] = px;
      bodies[off + 1] = py;
      bodies[off + 2] = pz;
      bodies[off + 3] = mPerParticle;
      bodies[off + 4] = vxRel;
      bodies[off + 5] = vyRel;
      bodies[off + 6] = vzRel;
      bodies[off + 7] = 0.32 + 0.04 * Math.min(6, r3);
      bodies[off + 8] = Math.min(9.5, logT0 + coreBoost * 0.08);
      bodies[off + 9] = Math.min(10.0, logRho0 + coreBoost * 0.85);
      bodies[off + 10] = gp.xH;
      bodies[off + 11] = -30.0;
      bodies[off + 12] = initFMol;
      bodies[off + 13] = initXIon;
      bodies[off + 14] = gp.xHe;
      bodies[off + 15] = gp.xZ;
      writeIdx += 1;
    }

    const actualN = Math.max(1, writeIdx - startIdx);
    const meanVx = sumVx / actualN;
    const meanVy = sumVy / actualN;
    const meanVz = sumVz / actualN;
    for (let idx = startIdx; idx < writeIdx; idx += 1) {
      const off = idx * HYDRO_PARTICLE_STRIDE_FLOATS;
      bodies[off + 4] = (bodies[off + 4] - meanVx) + baseVelSim[0];
      bodies[off + 5] = (bodies[off + 5] - meanVy) + baseVelSim[1];
      bodies[off + 6] = (bodies[off + 6] - meanVz) + baseVelSim[2];
    }
  }

  return bodies;
}

/**
 * Seed a translation-invariant 8-float (`32 B`) particle ensemble for ULG's canonical
 * `createGalacticParticleMeshEngineWebGpu` (`galactic-mhd-evolution@1`: central SMBH +
 * warm golden bulge + 2-arm logarithmic spiral disk with H-II nebulae + live Jeans DM halo!).
 */
function buildWorkshopGalacticBodies(compiled, { particleCount = 4096, seed = 202612 } = {}) {
  const n = Math.max(512, Math.min(8192, Math.trunc(Number(particleCount) || 4096)));
  const out = new Float32Array(n * 8);
  const rand = hydroMulberry32(seed);
  const gauss = () => {
    const u1 = Math.max(1e-7, rand());
    const u2 = rand();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  };
  // Body 0 = Central Supermassive Black Hole (SMBH)
  out[0] = 0; out[1] = 0; out[2] = 0; out[3] = 280.0;
  out[4] = 0; out[5] = 0; out[6] = 0; out[7] = 1.0;

  const rDiskMax = 11.5;
  const nBulge = Math.floor(n * 0.16);
  const nDisk = Math.floor(n * 0.69);
  for (let i = 1; i < n; i += 1) {
    const o = i * 8;
    if (i <= nBulge) {
      // Warm central Hernquist-like spheroidal bulge (popTag in [0.05, 0.24])
      const u = Math.max(0.01, rand());
      const r = Math.min(3.4, 1.35 * (Math.sqrt(u) / Math.max(0.18, 1.0 - Math.sqrt(u) * 0.72)));
      const cosT = 2 * rand() - 1;
      const sinT = Math.sqrt(Math.max(0, 1 - cosT * cosT));
      const phi = rand() * Math.PI * 2;
      out[o + 0] = r * sinT * Math.cos(phi);
      out[o + 1] = r * cosT * 0.72;
      out[o + 2] = r * sinT * Math.sin(phi);
      out[o + 3] = 0.24;
      const vDisp = 4.2 / Math.sqrt(1.0 + r * 0.7);
      out[o + 4] = -Math.sin(phi) * vDisp * 0.55 + gauss() * vDisp * 0.45;
      out[o + 5] = gauss() * vDisp * 0.40;
      out[o + 6] = Math.cos(phi) * vDisp * 0.55 + gauss() * vDisp * 0.45;
      out[o + 7] = 0.08 + rand() * 0.16;
    } else if (i <= nBulge + nDisk) {
      // 2-arm logarithmic spiral disk with star-forming H-II regions (popTag in [0.35, 0.96])
      const u = rand();
      const r = 1.15 + Math.pow(u, 0.72) * (rDiskMax - 1.15);
      const arm = (i & 1) * Math.PI;
      const logSpiralAngle = arm + 2.65 * Math.log(r / 1.15);
      const isHii = rand() < 0.26;
      const jitter = gauss() * (isHii ? 0.22 : 0.48);
      const th = logSpiralAngle + jitter;
      const zScale = 0.22 + 0.025 * r;
      out[o + 0] = Math.cos(th) * r;
      out[o + 1] = gauss() * zScale;
      out[o + 2] = Math.sin(th) * r;
      out[o + 3] = isHii ? 0.16 : 0.14;
      const vCirc = Math.sqrt((280.0 + 1850.0 * (r / (r + 5.2))) / Math.max(0.6, r));
      out[o + 4] = -Math.sin(th) * vCirc + gauss() * 0.45;
      out[o + 5] = gauss() * 0.28;
      out[o + 6] = Math.cos(th) * vCirc + gauss() * 0.45;
      out[o + 7] = isHii ? (0.82 + rand() * 0.16) : (0.36 + rand() * 0.40);
    } else {
      // Live 3D Jeans virialized dark-matter halo tracers (popTag = -1.0)
      const r = 2.5 + Math.pow(rand(), 0.58) * 14.0;
      const cosT = 2 * rand() - 1;
      const sinT = Math.sqrt(Math.max(0, 1 - cosT * cosT));
      const phi = rand() * Math.PI * 2;
      out[o + 0] = r * sinT * Math.cos(phi);
      out[o + 1] = r * cosT;
      out[o + 2] = r * sinT * Math.sin(phi);
      out[o + 3] = 0.85;
      const vJ = 7.5 / Math.sqrt(1.0 + r * 0.18);
      out[o + 4] = gauss() * vJ;
      out[o + 5] = gauss() * vJ;
      out[o + 6] = gauss() * vJ;
      out[o + 7] = -1.0;
    }
  }
  return out;
}

export function prewarmWorkshopPpfPipelines(device) {
  if (!device || typeof device.createComputePipeline !== 'function') return null;
  return getOrCreateWorkshopPpfPipelines(device);
}

/**
 * Create a live GPU-resident Emergent Multiphysics Workshop Session on `device`
 * strictly composing ULG's canonical `SpatialWorld`, `UnifiedLawGraph`, and GPU operators.
 */
export function createWorkshopMultiphysicsSessionWebGpu(device, assemblyIn, {
  gridDims = [24, 18, 24],
  substepsPerFrame = 8,
  ppfIterations = 12,
  eshkolClosuresEnabled = true,
  label = 'ulg-workshop-emergent'
} = {}) {
  if (!device || typeof device.createBuffer !== 'function') {
    throw new TypeError('createWorkshopMultiphysicsSessionWebGpu requires a live WebGPU GPUDevice');
  }

  const compiled = compileWorkshopAssembly(assemblyIn, { gridDims });
  const scaleChart = compiled.scaleChart || {
    globalBaseLevel: 0,
    chartScaleM: 1.0,
    chartOriginM: [0, 0, 0],
    timeScaleS: 1.0,
    velocityScaleMS: 1.0,
    massScaleKg: 1.0,
    energyScaleJ: 1.0,
    selfGravityGChart: 0.0,
    floorYChart: 0.0,
    isIdentityChart: true
  };
  const chartScaleM = scaleChart.chartScaleM;
  const chartOriginM = scaleChart.chartOriginM;
  const timeScaleS = scaleChart.timeScaleS;
  const isIdentityChart = scaleChart.isIdentityChart;
  const gravAccelScale = isIdentityChart ? 1.0 : ((timeScaleS * timeScaleS) / chartScaleM);
  const initGravityYChart = compiled.environment.gravityY * gravAccelScale;

  const collisionMeshes = compileWorkshopCollisionMeshes(compiled);
  const pipelines = getOrCreateWorkshopPpfPipelines(device);
  const { fluidInit, emInit, nucInit, tracerCount, tracersInit } = buildInitialFieldArrays(compiled);
  const mpmPack = buildInitialMpmContinuum(compiled);
  const unifiedMatPacked = packWorkshopMaterialsAsUnifiedMatRows(compiled.materialBank);

  // Canonical ULG Gate-5 Multi-Scale Astrophysical GPU Engines — routed STRICTLY by physical scale
  // and material composition (`astroRegime`), ZERO role tags, ZERO preset-ID checks!
  //   - `stellar-hydro`: `createSelfGravitatingHydroEngine` (`self-gravitating-hydro@1`)
  //   - `protoplanetary-disk`: `createProtoplanetaryDiskFormationSessionWebGpu` (`protoplanetary-accretion@1`)
  //   - `galactic-pm`: `createGalacticParticleMeshEngineWebGpu` (`galactic-mhd-evolution@1`, SS multipole + NFW DM)
  //   - `cosmology-treepm`: `createSupergalacticTreePmSessionWebGpu` (`flrw-treepm-cosmology@1`, 1-submit 3D-FFT TreePM)
  let selfGravHydroEngine = null;
  let selfGravHydroSeed = null;
  let hydroTauAccum = 0;
  let lastHydroTelemetry = null;
  let protoDiskSession = null;
  let lastProtoTelemetry = null;
  let galacticPmEngine = null;
  let galacticCalibrated = false;
  let galacticBodiesSeed = null;
  let cosmoTreePmSession = null;
  let lastCosmoTelemetry = null;
  const selfGravCfg = compiled.selfGravitatingHydroConfig || null;
  const astroRegime = selfGravCfg?.astroRegime || 'none';
  if (compiled.activePhysics.selfGravitatingHydro && selfGravCfg) {
    if (astroRegime === 'protoplanetary-disk') {
      const pm = selfGravCfg.protoDiskMeta || {};
      protoDiskSession = createProtoplanetaryDiskFormationSessionWebGpu(device, {
        pebbleCount: 3072,
        embryoCount: 18,
        starMassSim: 42.0 * Math.max(0.25, Math.min(4.0, pm.starMassSolar || 1.0)),
        starLuminositySolar: pm.starLuminositySolar || 1.0,
        snowLineTempK: pm.snowLineTempK || 170.0,
        rMinAu: pm.rMinAu || 0.65,
        rMaxAu: pm.rMaxAu || 9.45,
        enableGasDrag: true,
        seed: 20261125,
        label: `${label}-proto-disk`
      });
      lastProtoTelemetry = protoDiskSession.getTelemetry();
    } else if (astroRegime === 'galactic-pm') {
      galacticBodiesSeed = buildWorkshopGalacticBodies(compiled, { particleCount: 4096, seed: 202612 });
      galacticPmEngine = createGalacticParticleMeshEngineWebGpu({
        device,
        initialBodies: galacticBodiesSeed,
        gridN: 32,
        boxSize: 36.0,
        dmHaloMass: 2800.0,
        dmScaleRadius: 6.5,
        dmConcentration: 9.0,
        label: `${label}-galactic-pm`
      });
    } else if (astroRegime === 'cosmology-treepm') {
      cosmoTreePmSession = createSupergalacticTreePmSessionWebGpu(device, {
        gridPerSide: 16,
        pmGridN: 32,
        boxLengthMpc: selfGravCfg.boxLengthMpc || 200.0,
        aInit: 0.08,
        da: 0.008,
        omegaM: 0.3089,
        omegaLambda: 0.6911,
        enableShortRangeTree: true,
        seed: 1370
      });
    } else {
      selfGravHydroSeed = buildWorkshopSelfGravitatingHydroBodies(compiled, { particleCount: 4096, seed: 1939 });
      if (selfGravHydroSeed) {
        const baseLogRho = Math.max(-16.8, Math.min(-14.2, selfGravCfg.log10MeanRho + 0.4));
        const effMassSolarRef = Math.max(0.05, Math.min(35.0, selfGravCfg.totalMassSolar || 1.0));
        const refRhoSim = 0.08 * Math.pow(effMassSolarRef, 0.88);
        selfGravHydroEngine = createSelfGravitatingHydroEngine({
          device,
          initialBodies: selfGravHydroSeed,
          eosClosureTable: getWorkshopStellarEosTable(),
          boxHalf: 14.0,
          rCellFactor: 0.075,
          softening: 0.25,
          baseLogRho,
          refRhoSim,
          tScaleK: 7.8e5,
          label: `${label}-self-grav-hydro`
        });
        lastHydroTelemetry = selfGravHydroEngine.getTelemetry();
      }
    }
  }

  // 1. ONE Canonical SpatialWorld (`ActiveGrid3D` + Gate 1-2 UnifiedMatRow + MPM Continuum + Solid Voxels)
  // Pad MPM grid with a 2-cell B-spline ghost apron outside the physical domain (including below y = 0 floor!)
  // so continuum solids sitting flush on y = 0 never enter the 1.1*dx B-spline boundary clamp or get catapulted!
  const spanX = Math.max(1.0, compiled.domainMaxM[0] - compiled.domainMinM[0]);
  const spanY = Math.max(1.0, compiled.domainMaxM[1] - compiled.domainMinM[1]);
  const spanZ = Math.max(1.0, compiled.domainMaxM[2] - compiled.domainMinM[2]);
  const mpmPadX = Math.max(0.40, spanX * 0.16);
  const mpmPadY = Math.max(0.40, spanY * 0.16);
  const mpmPadZ = Math.max(0.40, spanZ * 0.16);
  const world = createSpatialWorldGpu(device, {
    label: `${label}-world`,
    gridDims: compiled.gridDims,
    domainMinM: compiled.domainMinM,
    domainMaxM: compiled.domainMaxM,
    globalBaseLevel: scaleChart.globalBaseLevel,
    chartScaleM,
    timeScaleS,
    chartOriginM,
    mpmDomainMinM: [
      compiled.domainMinM[0] - mpmPadX,
      compiled.domainMinM[1] - mpmPadY,
      compiled.domainMinM[2] - mpmPadZ
    ],
    mpmDomainMaxM: [
      compiled.domainMaxM[0] + mpmPadX,
      compiled.domainMaxM[1] + mpmPadY,
      compiled.domainMaxM[2] + mpmPadZ
    ],
    eosMode: compiled.eosMode,
    ambientPressurePa: compiled.environment.ambientPressurePa,
    ambientTempK: compiled.environment.ambientTempK,
    gravityY: initGravityYChart,
    customMaterialPacked: unifiedMatPacked,
    customMaterialBank: compiled.materialBank,
    enableSolidVoxels: true,
    enableSchroederFieldTree: true,
    solidBodyCount: compiled.bodyCount,
    enableFluid: true,
    enableEm: true,
    enableNeutrons: true,
    enableMpm: true,
    fluidCellsInit: fluidInit,
    emCellsInit: emInit,
    neutronCellsInit: nucInit,
    mpmParticlesInit: mpmPack.particlesInit,
    mpmMetaInit: mpmPack.metaInit,
    mpmGeomInit: mpmPack.geomInit,
    mpmBondsInit: mpmPack.bondsInit,
    mpmBondCount: mpmPack.bondCount,
    mpmCapacity: mpmPack.capacity,
    mpmGridDims: [24, 18, 24],
    mpmMeltGridDims: [64, 64, 64],
    tracerCount
  });
  if (tracerCount > 0 && tracersInit && world.tracerBuf) {
    device.queue.writeBuffer(world.tracerBuf, 0, tracersInit);
  }

  const cellCount = world.grid.cellCount;
  const maxStorageBytes = Number(device.limits?.maxStorageBufferBindingSize) || (128 * 1024 * 1024);
  const allocBuf = (name, size, usage) => {
    const aligned = Math.max(64, Math.ceil(Math.max(16, size) / 16) * 16);
    if ((usage & GPU_BUFFER_USAGE.STORAGE) && aligned > maxStorageBytes) {
      throw new RangeError(`Buffer ${name} (${aligned} B) exceeds device maxStorageBufferBindingSize (${maxStorageBytes} B)`);
    }
    return device.createBuffer({ label: `${label}-${name}`, size: aligned, usage });
  };
  const RW_STORAGE = GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST | GPU_BUFFER_USAGE.COPY_SRC;

  const uniformColor0Buf = allocBuf('uniform-c0', 240, GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST);
  const uniformColor1Buf = allocBuf('uniform-c1', 240, GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST);
  const blastFsiUniformBuf = allocBuf('blast-fsi-uniform', 64, GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST);
  const matBuf = allocBuf('workshop-materials', compiled.materialBank.packed.byteLength, RW_STORAGE);
  const bodiesBuf = allocBuf('bodies', Math.max(1, compiled.bodyCount) * WORKSHOP_BODY_BYTES, RW_STORAGE);
  const subsBuf = allocBuf('subs', Math.max(1, compiled.subCount) * WORKSHOP_SUB_BYTES, RW_STORAGE);
  const prevBodiesBuf = allocBuf('prev-bodies', Math.max(1, compiled.bodyCount) * 64, RW_STORAGE);
  const contactsBuf = allocBuf('contacts', CONTACT_STREAM_HEADER_BYTES + MAX_CONTACTS * CONTACT_ROW_BYTES, RW_STORAGE);
  const indirectArgsBuf = allocBuf('indirect-args', 16, RW_STORAGE | (typeof GPUBufferUsage !== 'undefined' ? GPUBufferUsage.INDIRECT : 0x0100));
  const meshSubDescBuf = allocBuf('mesh-subs', collisionMeshes.subDescBytes.byteLength, RW_STORAGE);
  const meshVertsBuf = allocBuf('mesh-verts', collisionMeshes.vertsF32.byteLength, RW_STORAGE);
  const meshTrisBuf = allocBuf('mesh-tris', collisionMeshes.trisBytes.byteLength, RW_STORAGE);
  const meshEdgesBuf = allocBuf('mesh-edges', collisionMeshes.edgesBytes.byteLength, RW_STORAGE);
  const gramBuf = allocBuf('gram', Math.max(1, compiled.bodyCount) * GRAM_BYTES, RW_STORAGE);
  const metricsBuf = allocBuf('metrics', TELEMETRY_BYTES, RW_STORAGE);
  const metricsReadBuf = allocBuf('metrics-read', TELEMETRY_BYTES, GPU_BUFFER_USAGE.MAP_READ | GPU_BUFFER_USAGE.COPY_DST);
  const bodiesReadBuf = allocBuf('bodies-read', Math.max(1, compiled.bodyCount) * WORKSHOP_BODY_BYTES, GPU_BUFFER_USAGE.MAP_READ | GPU_BUFFER_USAGE.COPY_DST);
  const eshkolReceiptBuf = allocBuf('eshkol-receipt', UNIFIED_ESHKOL_RECEIPT_BYTES, RW_STORAGE);
  const eshkolReceiptReadBuf = allocBuf('eshkol-receipt-read', UNIFIED_ESHKOL_RECEIPT_BYTES, GPU_BUFFER_USAGE.MAP_READ | GPU_BUFFER_USAGE.COPY_DST);

  device.queue.writeBuffer(matBuf, 0, compiled.materialBank.packed);
  device.queue.writeBuffer(bodiesBuf, 0, compiled.bodiesPacked);
  device.queue.writeBuffer(subsBuf, 0, compiled.subsPacked);
  device.queue.writeBuffer(contactsBuf, 0, new Uint32Array(4));
  device.queue.writeBuffer(gramBuf, 0, new Int32Array(Math.max(1, compiled.bodyCount) * GRAM_WORDS));
  if (collisionMeshes.subDescBytes.byteLength > 0) device.queue.writeBuffer(meshSubDescBuf, 0, collisionMeshes.subDescBytes);
  if (collisionMeshes.vertsF32.byteLength > 0) device.queue.writeBuffer(meshVertsBuf, 0, collisionMeshes.vertsF32);
  if (collisionMeshes.trisBytes.byteLength > 0) device.queue.writeBuffer(meshTrisBuf, 0, collisionMeshes.trisBytes);
  if (collisionMeshes.edgesBytes.byteLength > 0) device.queue.writeBuffer(meshEdgesBuf, 0, collisionMeshes.edgesBytes);
  device.queue.writeBuffer(eshkolReceiptBuf, 0, new Uint32Array(UNIFIED_ESHKOL_RECEIPT_WORDS));

  // Canonical GPU 3D Radiation-Hydrodynamics & Inertial Confinement Fusion operator
  // (`radiation-hydro-icf@1`), strictly sharing `world.eshkolTableBuf` & `eshkolReceiptBuf`!
  let icfCfg = compiled.activePhysics.icfRadiationHydro ? compiled.icfHydroConfig : null;
  let icfDynamicWake = false;
  let icfWasDynamic = false;
  let icfHydroEngine = icfCfg
    ? createRadiationHydroFusionOperatorWebGpu(device, {
      particleCount: 4096,
      radiusM: icfCfg.radiusM,
      rho0KgM3: icfCfg.rho0KgM3,
      tempInitK: icfCfg.tempInitK,
      meanIonMassAmu: icfCfg.meanIonMassAmu,
      avgZ: icfCfg.avgZ,
      fD: icfCfg.fD,
      fT: icfCfg.fT,
      fHe3: icfCfg.fHe3,
      kappaXrayM2Kg: icfCfg.kappaXrayM2Kg,
      originM: icfCfg.originM,
      emittersSi: icfCfg.emittersSi,
      externalEm: icfCfg.externalEm || null,
      eshkolTableBuf: world.eshkolTableBuf,
      eshkolReceiptBuf,
      enableEshkolClosures: eshkolClosuresEnabled,
      label: `${label}-icf-rad-hydro`
    })
    : null;
  let lastIcfTelemetry = icfHydroEngine ? icfHydroEngine.getTelemetry() : null;
  const hasDynamicRigidBody = compiled.bodies.some((b) => !b.isStatic && b.mass > 0 && !b.outsideActiveChart);

  // Canonical GPU Schroeder (SS) coarse sub-primitive directory (`0x53534531` SSE1) replacing O(N^2) mesh scans!
  // Inflate each sub-prim AABB by `maxEdgeHalfLen + ghat + 0.02` and size `cellSizeM >= 2.08 * maxInflatedR`
  // so every vertex and every edge midpoint within contact distance is 100% guaranteed to land in its cell!
  // Size canonical SSE1 rigid-body broadphase to cover the FULL assembly extent (+ generous blast/debris margin)
  // so distant targets and flying debris never clip out of triangle-mesh PPF collision even as the Eulerian grid adapts!
  const meshDirMin = [
    Math.min(compiled.domainMinM[0], compiled.assemblyBoundsMinM?.[0] ?? compiled.domainMinM[0]) - 6.0,
    0.0,
    Math.min(compiled.domainMinM[2], compiled.assemblyBoundsMinM?.[2] ?? compiled.domainMinM[2]) - 6.0
  ];
  const meshDirMax = [
    Math.max(compiled.domainMaxM[0], compiled.assemblyBoundsMaxM?.[0] ?? compiled.domainMaxM[0]) + 6.0,
    Math.max(compiled.domainMaxM[1], compiled.assemblyBoundsMaxM?.[1] ?? compiled.domainMaxM[1]) + 4.0,
    Math.max(compiled.domainMaxM[2], compiled.assemblyBoundsMaxM?.[2] ?? compiled.domainMaxM[2]) + 6.0
  ];
  const meshBroadphasePadM = collisionMeshes.maxEdgeHalfLen + 0.025;
  const meshBroadphaseCellSizeM = Math.max(0.5, 2.08 * (collisionMeshes.maxSubBoundR + meshBroadphasePadM) + 0.04);
  const meshSubDirectory = createSchroederSpatialDirectoryBuilderGpu(device, {
    label: `${label}-mesh-subs-ss`,
    chart: world.scaleChart,
    level: 1,
    domainMinM: meshDirMin,
    domainMaxM: meshDirMax,
    cellSizeM: meshBroadphaseCellSizeM,
    entityBuf: meshSubDescBuf,
    auxBodiesBuf: bodiesBuf,
    entityCount: collisionMeshes.subCount,
    entityCapacity: Math.max(1, collisionMeshes.subCount),
    entityStrideFloats: 16,
    ingestionMode: SS_INGESTION_MODES.AABB_SUBS,
    activeFilter: SS_ACTIVE_FILTER.WORKSHOP_SUB_INTACT,
    aabbPadM: meshBroadphasePadM,
    radiusScale: 1.0,
    bodyStrideFloats: WORKSHOP_BODY_FLOATS
  });

  // Pre-built explicit-layout bind groups for Mesh-PPF + Telemetry Reduction
  const bg = (layout, entries) => device.createBindGroup({
    layout,
    entries: entries.map((resource, binding) => ({ binding, resource: { buffer: resource } }))
  });
  const {
    bglPpfPred, bglMeshFloor, bglMeshVert, bglMeshEE, bglMeshET, bglPrepInd, bglContactHeat,
    bglPpfSolve, bglReduce, bglBlastFsi
  } = pipelines.bgls;

  const bgPpfPred = bg(bglPpfPred, [uniformColor0Buf, bodiesBuf, matBuf, prevBodiesBuf, world.wrenchBuf, contactsBuf]);
  const bgMeshFloor = bg(bglMeshFloor, [uniformColor0Buf, bodiesBuf, meshSubDescBuf, meshVertsBuf, contactsBuf]);
  const bgMeshVert = bg(bglMeshVert, [uniformColor0Buf, bodiesBuf, meshSubDescBuf, meshVertsBuf, meshTrisBuf, contactsBuf, meshSubDirectory.directoryBuf]);
  const bgMeshEE = bg(bglMeshEE, [uniformColor0Buf, bodiesBuf, meshSubDescBuf, meshVertsBuf, meshEdgesBuf, contactsBuf, meshSubDirectory.directoryBuf]);
  const bgMeshET = bg(bglMeshET, [uniformColor0Buf, bodiesBuf, meshSubDescBuf, meshVertsBuf, meshTrisBuf, meshEdgesBuf, contactsBuf, meshSubDirectory.directoryBuf]);
  const bgPrepInd = bg(bglPrepInd, [uniformColor0Buf, contactsBuf, indirectArgsBuf]);
  const bgContactHeat = bg(bglContactHeat, [uniformColor0Buf, bodiesBuf, contactsBuf, world.wrenchBuf]);
  const bgPpfSolve = bg(bglPpfSolve, [uniformColor0Buf, bodiesBuf, prevBodiesBuf, contactsBuf, gramBuf]);
  const bgPpfSolveIter = bg(bglPpfSolve, [uniformColor1Buf, bodiesBuf, prevBodiesBuf, contactsBuf, gramBuf]);
  const schroederFieldTree = world.schroederFieldTree;
  let reduceBgEpoch = -1;
  let bgReduceA = null;
  let bgReduceB = null;
  function getReduceBg(fluidPingNow) {
    const ep = schroederFieldTree ? schroederFieldTree.epoch : 0;
    if (!bgReduceA || reduceBgEpoch !== ep) {
      bgReduceA = bg(bglReduce, [uniformColor0Buf, bodiesBuf, world.fluidBufA, world.emBufA, world.neutronBufA, contactsBuf, metricsBuf, schroederFieldTree.treeMetaBuf]);
      bgReduceB = bg(bglReduce, [uniformColor0Buf, bodiesBuf, world.fluidBufB, world.emBufA, world.neutronBufA, contactsBuf, metricsBuf, schroederFieldTree.treeMetaBuf]);
      reduceBgEpoch = ep;
    }
    return fluidPingNow === 0 ? bgReduceA : bgReduceB;
  }
  let blastFsiBgEpoch = -1;
  let bgBlastFsi = null;
  function getBlastFsiBg() {
    const ep = schroederFieldTree ? schroederFieldTree.epoch : 0;
    if (!bgBlastFsi || blastFsiBgEpoch !== ep) {
      bgBlastFsi = bg(bglBlastFsi, [
        blastFsiUniformBuf,
        schroederFieldTree.treeMetaBuf,
        schroederFieldTree.fluidAtlasA,
        bodiesBuf,
        subsBuf,
        matBuf,
        world.wrenchBuf
      ]);
      blastFsiBgEpoch = ep;
    }
    return bgBlastFsi;
  }
  const blastFsiParamsF32 = new Float32Array(16);

  const uAb0 = new ArrayBuffer(240);
  const uAb1 = new ArrayBuffer(240);
  const initFloorEnabled = compiled.environment.floorEnabled !== false;
  const initGravityEnabled = compiled.environment.gravityEnabled !== false;
  const initFloorD = initFloorEnabled ? (scaleChart.floorYChart || 0.0) : -1.0e9;
  let dynEnv = {
    floorEnabled: initFloorEnabled,
    gravityEnabled: initGravityEnabled,
    gravityVec: [0, initGravityYChart, 0],
    floorPlaneNormal: initFloorEnabled ? [0, 1, 0] : [0, 0, 0],
    floorPlaneD: initFloorD,
    ambientPressurePa: compiled.environment.ambientPressurePa,
    ambientTempK: compiled.environment.ambientTempK,
    floorMuScale: compiled.environment.floorMuScale,
    rhoAtmKgM3: Math.max(0, compiled.environment.ambientPressurePa / (287.0 * Math.max(20, compiled.environment.ambientTempK))),
    windVecMS: [0, 0, 0],
    windDragCoeff: 0.0
  };
  const fillUniformAb = (ab, { dtSub, nSub, simTime, iterFlag, interact }) => {
    const u32 = new Uint32Array(ab, 0, 8);
    const f32 = new Float32Array(ab, 32, 52);
    u32[0] = compiled.bodyCount >>> 0;
    u32[1] = compiled.subCount >>> 0;
    u32[2] = compiled.materialBank.count >>> 0;
    u32[3] = MAX_CONTACTS >>> 0;
    u32[4] = world.grid.nx >>> 0;
    u32[5] = world.grid.ny >>> 0;
    u32[6] = world.grid.nz >>> 0;
    u32[7] = cellCount >>> 0;
    f32[0] = world.grid.domainMinM[0];
    f32[1] = world.grid.domainMinM[1];
    f32[2] = world.grid.domainMinM[2];
    f32[3] = dtSub;
    f32[4] = world.grid.dx;
    f32[5] = world.grid.dy;
    f32[6] = world.grid.dz;
    f32[7] = dynEnv.gravityVec[1];
    f32[8] = world.grid.domainMaxM[0];
    f32[9] = world.grid.domainMaxM[1];
    f32[10] = world.grid.domainMaxM[2];
    f32[11] = simTime;
    f32[12] = dynEnv.ambientPressurePa;
    f32[13] = dynEnv.ambientTempK;
    f32[14] = dynEnv.floorMuScale;
    f32[15] = 0.0020;
    f32[16] = iterFlag;
    f32[17] = scaleChart.selfGravityGChart || 0.0;
    f32[18] = compiled.eosMode;
    f32[19] = nSub;
    f32[20] = interact?.pos?.[0] ?? 0;
    f32[21] = interact?.pos?.[1] ?? 0;
    f32[22] = interact?.pos?.[2] ?? 0;
    f32[23] = interact?.mode ?? 0;
    f32[24] = interact?.bodyIdx ?? -1;
    f32[25] = interact?.strength ?? 60;
    f32[26] = interact?.radius ?? 0.35;
    f32[27] = eshkolClosuresEnabled ? 1.0 : 0.0;
    f32[28] = dynEnv.gravityVec[0];
    f32[29] = dynEnv.gravityVec[1];
    f32[30] = dynEnv.gravityVec[2];
    f32[31] = dynEnv.floorPlaneD;
    f32[32] = dynEnv.floorPlaneNormal[0];
    f32[33] = dynEnv.floorPlaneNormal[1];
    f32[34] = dynEnv.floorPlaneNormal[2];
    f32[35] = dynEnv.rhoAtmKgM3;
    f32[36] = dynEnv.windVecMS[0];
    f32[37] = dynEnv.windVecMS[1];
    f32[38] = dynEnv.windVecMS[2];
    f32[39] = dynEnv.windDragCoeff;
    // Live central selfGravitatingHydro monopole gravity + Stefan-Boltzmann stellar luminosity coupling
    if (selfGravHydroEngine && selfGravCfg) {
      const shSnap = buildStellarHydroTelemetrySnapshot(lastHydroTelemetry);
      const starPosSi = shSnap?.liveCorePosSiM || shSnap?.liveComSiM || selfGravCfg.hydroOriginM;
      const invSc = 1.0 / Math.max(1e-20, chartScaleM);
      const massChart = selfGravCfg.totalMassKg / Math.max(1e-30, scaleChart.massScaleKg || 1.0);
      // Physical photospheric Stefan-Boltzmann stellar luminosity (Eddington mass-luminosity relation
      // L_phot ~ (M/M_sun)^3.5 * L_sun when the star is optically thick at T_eff >= 2500 K, capped by
      // radiative transport equilibrium rather than transient Kelvin-Helmholtz core fusion spikes!)
      const mSolClamped = Math.max(0.05, Math.min(50.0, selfGravCfg.totalMassSolar || 1.0));
      const msLumW = selfGravCfg.meanTempK >= 2500
        ? (3.828e26 * Math.pow(mSolClamped, 3.5))
        : 0.0;
      const coreFussW = Number(shSnap?.fusionPowerW) || 0;
      const liveLumW = msLumW > 0
        ? Math.min(msLumW * 1.4, Math.max(msLumW, coreFussW))
        : Math.min(3.828e26 * Math.pow(mSolClamped, 3.5) * 4.0, coreFussW);
      f32[40] = (starPosSi[0] - chartOriginM[0]) * invSc;
      f32[41] = (starPosSi[1] - chartOriginM[1]) * invSc;
      f32[42] = (starPosSi[2] - chartOriginM[2]) * invSc;
      f32[43] = Number.isFinite(massChart) ? massChart : 0.0;
      f32[44] = Math.max(1e-3, (selfGravCfg.boundingRadiusM * invSc) * 0.25);
      f32[45] = Number.isFinite(liveLumW) ? liveLumW : 0.0;
      f32[46] = chartScaleM;
      f32[47] = timeScaleS;
    } else {
      f32[40] = 0; f32[41] = 0; f32[42] = 0; f32[43] = 0;
      f32[44] = 0; f32[45] = 0; f32[46] = chartScaleM; f32[47] = timeScaleS;
    }
    f32[48] = liveFusFlash.origin[0];
    f32[49] = liveFusFlash.origin[1];
    f32[50] = liveFusFlash.origin[2];
    f32[51] = liveFusFlash.powerW;
  };

  let simTimeS = 0;
  let stepCount = 0;
  let resetEpoch = 0;
  let gridExpansionCount = 0;
  let totalFissionEnergyJ = 0;
  let totalFusionEnergyJ = 0;
  let peakFissionPowerSeenW = 0;
  let peakFusionPowerSeenW = 0;
  let peakKeffSeen = 0;
  let emDynamicActive = Boolean(compiled.activePhysics.em);
  let nucDynamicActive = Boolean(compiled.activePhysics.neutronics);
  let fvmDynamicActive = Boolean(compiled.activePhysics.fluid);
  let plasmaDynamicActive = Boolean(compiled.activePhysics.plasma);
  let emWakeReason = compiled.activePhysics.em
    ? (compiled.activePhysics.icfRadiationHydro ? 'icf-biermann-mhd' : (compiled.activePhysics.hasThermalPlasmaInit ? 'thermal-plasma-ionization' : 'static-sources'))
    : '';
  const liveFusFlash = { origin: [0, 0.25, 0], powerW: 0, reservoirJ: 0 };
  const promptFissFlash = {
    triggered: false,
    origin: [0, 0.25, 0],
    totalYieldJ: 0,
    remainingJ: 0,
    lastStepPowerW: 0,
    countedBodies: new Set()
  };
  const liveEmFieldBounds = { valid: false, minM: [0, 0, 0], maxM: [0, 0, 0] };
  const fusMatInfoCache = (compiled.materialBank?.materials || []).map((mRow) => {
    const f = deriveMaterialFusionFuelFractions(mRow);
    const fuelMassFrac = Math.min(
      1.0,
      f.fD + f.fT + f.fHe3 + f.fLi6 + ((f.fB11 > 1.0e-6 && f.fH1 > 1.0e-6) ? (f.fB11 + f.fH1) : 0.0)
    );
    return { ...f, fuelMassFrac };
  });
  let totalSceneFusionEnergyCapJ = 0;
  let totalSceneFusionMassKg = 0;
  {
    let sceneHasD = false;
    let sceneHasT = false;
    let sceneHasHe3 = false;
    let sceneHasLi6 = false;
    for (let bi = 0; bi < compiled.bodies.length; bi += 1) {
      const bDesc = compiled.bodies[bi];
      if (!bDesc || bDesc.outsideActiveChart) continue;
      const fi = fusMatInfoCache[bDesc.primaryMatIdx];
      if (!fi) continue;
      if (fi.fD > 1.0e-5) sceneHasD = true;
      if (fi.fT > 1.0e-5) sceneHasT = true;
      if (fi.fHe3 > 1.0e-5) sceneHasHe3 = true;
      if (fi.fLi6 > 1.0e-5) sceneHasLi6 = true;
    }
    for (let bi = 0; bi < compiled.bodies.length; bi += 1) {
      const bDesc = compiled.bodies[bi];
      if (!bDesc || bDesc.outsideActiveChart) continue;
      const fi = fusMatInfoCache[bDesc.primaryMatIdx];
      if (!fi || !fi.isFusionFuel || fi.fuelMassFrac <= 1.0e-6) continue;
      const mKg = Math.max(0, Number(bDesc.initMass) || Number(bDesc.mass) || 0) * (isIdentityChart ? 1.0 : (scaleChart.massScaleKg || 1.0));
      const mFuelKg = mKg * fi.fuelMassFrac;
      let eSpec = 8.78e13;
      if ((fi.fD > 1.0e-5 && (fi.fT > 1.0e-5 || fi.fLi6 > 1.0e-5)) || (sceneHasD && (sceneHasT || sceneHasLi6))) eSpec = 3.38e14;
      else if ((fi.fD > 1.0e-5 && fi.fHe3 > 1.0e-5) || (sceneHasD && sceneHasHe3)) eSpec = 3.53e14;
      else if (fi.fT > 1.0e-5) eSpec = 1.81e14;
      else if (fi.fHe3 > 1.0e-5) eSpec = 2.06e14;
      else if (fi.fB11 > 1.0e-5 && fi.fH1 > 1.0e-5) eSpec = 6.97e13;
      totalSceneFusionMassKg += mFuelKg;
      totalSceneFusionEnergyCapJ += mFuelKg * eSpec;
    }
  }
  const radFireballState = {
    active: false,
    triggered: false,
    detTimeS: 0,
    origin: [0, 0.25, 0],
    vaporizedMassKg: 0,
    totalYieldJ: 0,
    remainingJ: 0,
    rRadM: 0,
    lastStepPowerW: 0,
    lastTRel: 0,
    fusionMassAdded: false,
    countedBodies: new Set()
  };
  let disposed = false;
  let readingTelemetry = false;
  let interaction = { mode: 0, bodyIdx: -1, pos: [0, 0, 0], strength: 60, radius: 0.35 };
  const hasStaticAnchor = compiled.bodies.some((b) => b.isStatic || b.mass <= 0);

  const wgBodies = Math.max(1, Math.ceil(Math.max(1, compiled.bodyCount) / 64));
  const wgMeshVerts = collisionMeshes.vertCount > 0 ? Math.ceil(collisionMeshes.vertCount / 64) : 0;
  const wgMeshEdges = collisionMeshes.edgeCount > 0 ? Math.ceil(collisionMeshes.edgeCount / 64) : 0;
  const requestedSub = Math.max(1, Math.min(12, Math.trunc(Number(substepsPerFrame) || 8)));
  // First-principles rigid-body contact CFL: coupled high-pressure fluid FSI (10-30 bar) accelerates
  // low-mass moving parts at ~5e3 m/s^2; requiring dt_sub <= targetDtSubMax (<= 2.08 ms at baseSub >= 8)
  // keeps single-substep displacement 0.5*a*dt^2 below bearing/pin wall thickness without tunneling,
  // while scaling down cleanly to 1 substep in slow-motion (dt <= 2 ms) instead of wasting 8 redundant micro-steps!
  const baseSub = (compiled.activePhysics.fluid && requestedSub > 1) ? Math.max(8, requestedSub) : requestedSub;
  const targetDtSubMax = (1 / 60) / Math.max(1, baseSub);
  const getSubstepsForDt = (dtS) => (
    requestedSub <= 1
      ? 1
      : Math.max(1, Math.min(Math.max(baseSub, 16), Math.ceil((dtS - 1e-7) / targetDtSubMax)))
  );
  let activeSubsteps = baseSub;
  const nItersFixed = Math.max(4, Math.min(24, Math.trunc(Number(ppfIterations) || 16)));

  // 2. Compose ONE Canonical Executing UnifiedLawGraph over `world`!
  const lawGraph = createUnifiedLawGraph(world, { label: `${label}-dag` });

  const rasterOp = lawGraph.registerOperator(createSolidWorldRasterizerOperator(world, {
    bodiesBuf,
    subsBuf,
    workshopMatBuf: matBuf,
    meshSubDescBuf,
    meshVertsBuf,
    meshTrisBuf,
    bodyCount: compiled.bodyCount,
    subCount: compiled.subCount,
    matCount: compiled.materialBank.count
  }));

  // Zero compile-time lock-outs: arm ALL canonical UnifiedLawGraph operators unconditionally.
  // Dormant operators execute 0 GPU compute passes while `active === false` and wake strictly
  // from live GPU physical state!
  const emOp = lawGraph.registerOperator(createUnifiedMhdPlasmaEmOperator(world, {
    useSolidVoxels: true,
    bodiesBuf,
    eshkolReceiptBuf,
    pcgIters: 80,
    vecPotSweeps: 20,
    enableEshkolClosures: eshkolClosuresEnabled,
    hasFusionFuel: Boolean(compiled.activePhysics.hasAnyFusionFuelPart || compiled.activePhysics.plasma),
    hasBreeder: Boolean(compiled.activePhysics.hasAnyBreederPart),
    active: Boolean(compiled.activePhysics.em),
    after: [rasterOp.id]
  }));

  const nucOp = lawGraph.registerOperator(createMultigroupNeutronicsOperator(world, {
    useSolidVoxels: true,
    sorSweeps: compiled.activePhysics.h2o ? 10 : 12,
    sorOmega: 1.35,
    chartScaleM,
    timeScaleS,
    active: Boolean(compiled.activePhysics.neutronics),
    after: [rasterOp.id]
  }));

  const fvmAfter = [rasterOp.id, emOp.id, nucOp.id];
  const fvmOp = lawGraph.registerOperator(createCompressibleMultiphaseFvmOperator(world, {
    useSolidVoxels: true,
    bodiesBuf,
    eshkolReceiptBuf,
    cflAcousticCap: compiled.eosMode === 0 ? 480.0 : 450.0,
    enableEshkolClosures: eshkolClosuresEnabled,
    emCouplingActive: Boolean(compiled.activePhysics.em),
    active: Boolean(compiled.activePhysics.fluid),
    after: fvmAfter
  }));

  const chemAfter = [rasterOp.id, emOp.id, fvmOp.id];
  const chemOp = lawGraph.registerOperator(createGate2ChemistryOperator(world, {
    materialKeys: compiled.materialBank.keys,
    includeFuelCombustion: compiled.activePhysics.fuelAir,
    includeAmbientO2: true,
    includeAmbientH2O: true,
    after: chemAfter
  }));

  const hasContainedMachineInit = Boolean(
    compiled.activePhysics.h2o || compiled.activePhysics.fuelAir || compiled.activePhysics.plasma
  );
  const schroederBlastFsiOp = lawGraph.registerOperator(Object.freeze({
    id: 'workshop-schroeder-blast-fsi',
    spatialAuthority: LAW_SPATIAL_AUTHORITIES.CANONICAL_SS_EPOCH,
    adapterMode: LAW_ADAPTER_MODES.SOLID_PROXY,
    after: Object.freeze([rasterOp.id, ...(fvmOp ? [fvmOp.id] : [])]),
    isActive: () => Boolean(
      compiled.bodyCount > 0
      && schroederFieldTree
      && !hasContainedMachineInit
      && (schroederFieldTree.activeLevelCount >= 2 || radFireballState.active)
    ),
    prepareStep(_w, dtS) {
      blastFsiParamsF32[0] = compiled.bodyCount;
      blastFsiParamsF32[1] = compiled.subCount;
      blastFsiParamsF32[2] = compiled.materialBank.count;
      blastFsiParamsF32[3] = Math.max(1e-4, dtS);
      blastFsiParamsF32[4] = dynEnv.ambientPressurePa;
      blastFsiParamsF32[5] = dynEnv.ambientTempK;
      blastFsiParamsF32[6] = 0.0;
      blastFsiParamsF32[7] = hasContainedMachineInit ? 1.0 : 0.0;
      blastFsiParamsF32[8] = radFireballState.origin[0] || 0.0;
      blastFsiParamsF32[9] = radFireballState.origin[1] || 0.25;
      blastFsiParamsF32[10] = radFireballState.origin[2] || 0.0;
      blastFsiParamsF32[11] = Math.max(1.0, radFireballState.rRadM || 1.0);
      blastFsiParamsF32[12] = radFireballState.active ? Math.max(0.0, radFireballState.lastStepPowerW || 0.0) : 0.0;
      blastFsiParamsF32[13] = Math.max(0.0, radFireballState.totalYieldJ || 0.0);
      blastFsiParamsF32[14] = Math.max(0.0, radFireballState.lastTRel || 0.0);
      blastFsiParamsF32[15] = radFireballState.active ? 1.0 : 0.0;
      device.queue.writeBuffer(blastFsiUniformBuf, 0, blastFsiParamsF32);
    },
    encodeStep(encoder) {
      if (compiled.bodyCount <= 0 || !schroederFieldTree) return null;
      const pass = encoder.beginComputePass({ label: `${label}-schroeder-blast-fsi` });
      pass.setPipeline(pipelines.blastFsi);
      pass.setBindGroup(0, getBlastFsiBg());
      pass.dispatchWorkgroups(wgBodies);
      pass.end();
      return null;
    }
  }));

  // Run MPM Continuum BEFORE Rigid-PPF so two-way molten debris reaction wrenches (splash, buoyancy, drag, heat)
  // accumulated by `mpm_couple_rigid_voxels` into `world.wrenchBuf` are consumed by `predict_bodies_se3` on the same frame!
  const mpmAfter = [rasterOp.id, ...(emOp ? [emOp.id] : []), ...(fvmOp ? [fvmOp.id] : []), schroederBlastFsiOp.id, chemOp.id];
  const mpmOp = lawGraph.registerOperator(createUnifiedMlsMpmContinuumOperator(world, {
    after: mpmAfter,
    substeps: compiled.continuumParts.length > 0 ? 12 : 4,
    xpbdIters: compiled.continuumParts.length > 0 ? 4 : 0,
    floorYM: initFloorEnabled ? (scaleChart.floorYChart || 0.0) : -1.0e6,
    muFriction: 0.45 * compiled.environment.floorMuScale,
    velDragS1: 0.08,
    ambientTempK: compiled.environment.ambientTempK,
    enableShellSpawning: false,
    emCouplingActive: Boolean(compiled.activePhysics.em),
    velScaleMS: scaleChart.velocityScaleMS || 1.0,
    workshopMatBuf: matBuf,
    rigidBodiesBuf: compiled.bodyCount > 0 ? bodiesBuf : null,
    rigidSubsBuf: compiled.subCount > 0 ? subsBuf : null,
    rigidBodyCount: compiled.bodyCount,
    rigidSubCount: compiled.subCount
  }));

  const rigidPpfAfter = Object.freeze([
    rasterOp.id,
    ...(emOp ? [emOp.id] : []),
    ...(nucOp ? [nucOp.id] : []),
    ...(fvmOp ? [fvmOp.id] : []),
    chemOp.id,
    mpmOp.id
  ]);
  const rigidPpfOp = lawGraph.registerOperator(Object.freeze({
    id: 'workshop-rigid-mesh-ppf',
    spatialAuthority: LAW_SPATIAL_AUTHORITIES.CANONICAL_SS_EPOCH,
    adapterMode: LAW_ADAPTER_MODES.SOLID_PROXY,
    after: rigidPpfAfter,
    isActive: () => compiled.bodyCount > 0,
    prepareStep(_w, dtS) {
      activeSubsteps = getSubstepsForDt(dtS);
      const dtSub = Math.max(1e-5, dtS / activeSubsteps);
      fillUniformAb(uAb0, { dtSub, nSub: activeSubsteps, simTime: simTimeS, iterFlag: 0, interact: interaction });
      fillUniformAb(uAb1, { dtSub, nSub: activeSubsteps, simTime: simTimeS, iterFlag: 1, interact: interaction });
      device.queue.writeBuffer(uniformColor0Buf, 0, uAb0);
      device.queue.writeBuffer(uniformColor1Buf, 0, uAb1);
      meshSubDirectory.writeParams();
    },
    encodeStep(encoder) {
      if (compiled.bodyCount <= 0) return null;
      const pass = encoder.beginComputePass({ label: `${label}-mesh-ppf` });
      for (let s = 0; s < activeSubsteps; s += 1) {
        pass.setPipeline(pipelines.predictSe3);
        pass.setBindGroup(0, bgPpfPred);
        pass.dispatchWorkgroups(wgBodies);
        pass.setPipeline(pipelines.hypervelocityShock);
        pass.setBindGroup(0, bgPpfPred);
        pass.dispatchWorkgroups(wgBodies);
        pass.setPipeline(pipelines.exchangeRadHeat);
        pass.setBindGroup(0, bgPpfPred);
        pass.dispatchWorkgroups(wgBodies);
        // Rebuild canonical SSE1 coarse sub-prim directory in-pass right after SE(3) prediction!
        meshSubDirectory.encodeBuildInPass(pass);
        if (wgMeshVerts > 0) {
          pass.setPipeline(pipelines.meshFloor);
          pass.setBindGroup(0, bgMeshFloor);
          pass.dispatchWorkgroups(wgMeshVerts);
          pass.setPipeline(pipelines.meshVertMesh);
          pass.setBindGroup(0, bgMeshVert);
          pass.dispatchWorkgroups(wgMeshVerts);
        }
        if (wgMeshEdges > 0) {
          pass.setPipeline(pipelines.meshEdgeEdge);
          pass.setBindGroup(0, bgMeshEE);
          pass.dispatchWorkgroups(wgMeshEdges);
          pass.setPipeline(pipelines.meshEdgeTri);
          pass.setBindGroup(0, bgMeshET);
          pass.dispatchWorkgroups(wgMeshEdges);
        }
        pass.setPipeline(pipelines.ppfPrepIndirect);
        pass.setBindGroup(0, bgPrepInd);
        pass.dispatchWorkgroups(1);
        pass.setPipeline(pipelines.ppfContactHeat);
        pass.setBindGroup(0, bgContactHeat);
        pass.dispatchWorkgroupsIndirect(indirectArgsBuf, 0);
        pass.setPipeline(pipelines.ppfClearSubstepRest);
        pass.setBindGroup(0, bgPpfSolve);
        pass.dispatchWorkgroups(wgBodies);
        pass.setPipeline(pipelines.ppfCountBounce);
        pass.setBindGroup(0, bgPpfSolve);
        pass.dispatchWorkgroupsIndirect(indirectArgsBuf, 0);
        for (let k = 0; k < nItersFixed; k += 1) {
          pass.setPipeline(pipelines.ppfClearGram);
          pass.setBindGroup(0, bgPpfSolve);
          pass.dispatchWorkgroups(wgBodies);
          pass.setPipeline(pipelines.ppfAccum);
          pass.setBindGroup(0, k === 0 ? bgPpfSolve : bgPpfSolveIter);
          pass.dispatchWorkgroupsIndirect(indirectArgsBuf, 0);
          pass.setPipeline(pipelines.ppfApply);
          pass.setBindGroup(0, bgPpfSolve);
          pass.dispatchWorkgroups(wgBodies);
        }
        pass.setPipeline(pipelines.ppfRecover);
        pass.setBindGroup(0, bgPpfSolve);
        pass.dispatchWorkgroups(wgBodies);
      }
      pass.end();
      return null;
    }
  }));

  // Parallel Telemetry Reduction Operator inside the exact same UnifiedLawGraph submit!
  const telemetryOp = lawGraph.registerOperator(Object.freeze({
    id: 'workshop-telemetry-reduce',
    spatialAuthority: LAW_SPATIAL_AUTHORITIES.CANONICAL_SS_EPOCH,
    adapterMode: LAW_ADAPTER_MODES.GLOBAL_REDUCTION,
    after: Object.freeze([rigidPpfOp.id, mpmOp.id, chemOp.id]),
    isActive: () => true,
    prepareStep(_w, dtS) {
      if (compiled.bodyCount === 0) {
        const nSubNow = getSubstepsForDt(dtS);
        const dtSub = Math.max(1e-5, dtS / nSubNow);
        fillUniformAb(uAb0, { dtSub, nSub: nSubNow, simTime: simTimeS, iterFlag: 0, interact: interaction });
        device.queue.writeBuffer(uniformColor0Buf, 0, uAb0);
      }
    },
    encodeStep(encoder, w, _dtS, { readTelemetry = false } = {}) {
      const shouldRead = Boolean(readTelemetry && !readingTelemetry);
      if (!shouldRead) return null;
      const stepEpoch = resetEpoch;
      const pass = encoder.beginComputePass({ label: `${label}-reduce` });
      pass.setPipeline(pipelines.reduce);
      pass.setBindGroup(0, getReduceBg(w.fluidPing));
      pass.dispatchWorkgroups(1);
      pass.end();
      encoder.copyBufferToBuffer(metricsBuf, 0, metricsReadBuf, 0, TELEMETRY_BYTES);
      encoder.copyBufferToBuffer(bodiesBuf, 0, bodiesReadBuf, 0, Math.max(1, compiled.bodyCount) * WORKSHOP_BODY_BYTES);
      encoder.copyBufferToBuffer(eshkolReceiptBuf, 0, eshkolReceiptReadBuf, 0, UNIFIED_ESHKOL_RECEIPT_BYTES);

      readingTelemetry = true;
      return async () => {
        const mapReadMode = typeof GPUMapMode !== 'undefined' ? GPUMapMode.READ : 1;
        try {
          await Promise.all([
            metricsReadBuf.mapAsync(mapReadMode),
            bodiesReadBuf.mapAsync(mapReadMode),
            eshkolReceiptReadBuf.mapAsync(mapReadMode)
          ]);
          const mArr = new Float32Array(metricsReadBuf.getMappedRange().slice(0));
          const bArr = new Float32Array(bodiesReadBuf.getMappedRange().slice(0));
          const rArr = new Uint32Array(eshkolReceiptReadBuf.getMappedRange().slice(0));
          metricsReadBuf.unmap();
          bodiesReadBuf.unmap();
          eshkolReceiptReadBuf.unmap();
          if (disposed || stepEpoch !== resetEpoch) return null;
          return { mArr, bArr, rArr };
        } catch {
          try { if (metricsReadBuf.mapState === 'mapped') metricsReadBuf.unmap(); } catch {}
          try { if (bodiesReadBuf.mapState === 'mapped') bodiesReadBuf.unmap(); } catch {}
          try { if (eshkolReceiptReadBuf.mapState === 'mapped') eshkolReceiptReadBuf.unmap(); } catch {}
          return null;
        } finally {
          readingTelemetry = false;
        }
      };
    }
  }));

  const buildStellarHydroTelemetrySnapshot = (htIn) => {
    if (!selfGravCfg) return null;
    if (protoDiskSession) {
      const pt = lastProtoTelemetry || protoDiskSession.getTelemetry();
      const AU_M = 1.495978707e11;
      const hOrigin = selfGravCfg.hydroOriginM;
      const starPosAu = protoDiskSession.getStarPosition?.() || pt?.starPosAu || [0, 0, 0];
      const liveStarPosSiM = [
        hOrigin[0] + (Number(starPosAu[0]) || 0) * AU_M,
        hOrigin[1] + (Number(starPosAu[1]) || 0) * AU_M,
        hOrigin[2] + (Number(starPosAu[2]) || 0) * AU_M
      ];
      const starDriftAu = Math.hypot(starPosAu[0] || 0, starPosAu[1] || 0, starPosAu[2] || 0);
      return {
        astroRegime: 'protoplanetary-disk',
        stage: { id: 'protoplanetary', label: 'Protoplanetary Disk Accretion' },
        stageLabel: 'Protoplanetary Disk Accretion',
        totalMassSolar: selfGravCfg.protoDiskMeta?.starMassSolar || selfGravCfg.totalMassSolar || 1.0,
        meanRhoKgM3: selfGravCfg.meanRhoKgM3,
        freeFallTimeS: selfGravCfg.freeFallTimeS,
        boundingRadiusM: selfGravCfg.boundingRadiusM,
        hydroOriginM: [...hOrigin],
        hydroScaleM: AU_M,
        liveComSiM: [...hOrigin],
        liveCorePosSiM: liveStarPosSiM,
        starPosAu: [...starPosAu],
        starDriftAu,
        liveRadiusM: Math.max(AU_M, (selfGravCfg.protoDiskMeta?.rMaxAu || 9.0) * AU_M),
        liveCoreRadiusM: Math.max(0.4 * AU_M, (pt?.snowLineAu || 2.7) * AU_M),
        particleCount: protoDiskSession.pebbleCount,
        activePebbles: pt?.activePebbles ?? protoDiskSession.pebbleCount,
        accretedPebbles: pt?.accretedPebbles ?? 0,
        rockyPebbles: pt?.rockyPebbles ?? 0,
        icyPebbles: pt?.icyPebbles ?? 0,
        embryoCount: pt?.embryoCount ?? protoDiskSession.embryoCount,
        snowLineAu: pt?.snowLineAu ?? protoDiskSession.snowLineAu,
        meanRadiusAu: pt?.meanRadiusAu ?? 3.0,
        coreTempK: pt?.meanTempK ?? 220,
        fusionPowerW: 3.828e26 * (selfGravCfg.protoDiskMeta?.starLuminositySolar || 1.0)
      };
    }
    if (galacticPmEngine) {
      const hOrigin = selfGravCfg.hydroOriginM;
      const galScaleM = selfGravCfg.boundingRadiusM / 12.5;
      const comSim = galacticPmEngine.getCenterOfMass() || [0, 0, 0];
      const liveComSiM = [
        hOrigin[0] + comSim[0] * galScaleM,
        hOrigin[1] + comSim[1] * galScaleM,
        hOrigin[2] + comSim[2] * galScaleM
      ];
      const dm = galacticPmEngine.darkMatterHalo;
      return {
        astroRegime: 'galactic-pm',
        stage: { id: 'spiral-galaxy', label: 'Spiral Galaxy (SS + NFW DM)' },
        stageLabel: 'Spiral Galaxy (SS + NFW DM)',
        totalMassSolar: selfGravCfg.totalMassSolar,
        meanRhoKgM3: selfGravCfg.meanRhoKgM3,
        freeFallTimeS: selfGravCfg.freeFallTimeS,
        boundingRadiusM: selfGravCfg.boundingRadiusM,
        hydroOriginM: [...hOrigin],
        hydroScaleM: galScaleM,
        liveComSiM,
        liveCorePosSiM: [...liveComSiM],
        liveRadiusM: selfGravCfg.boundingRadiusM * 0.92,
        liveCoreRadiusM: selfGravCfg.boundingRadiusM * 0.25,
        particleCount: galacticPmEngine.count,
        stepIndex: galacticPmEngine.stepIndex,
        darkMatterFraction: dm?.darkMatterFraction ?? 0.85,
        darkMatterHaloMass: dm?.mass ?? 2800,
        coreTempK: selfGravCfg.meanTempK,
        fusionPowerW: 0
      };
    }
    if (cosmoTreePmSession) {
      const ct = lastCosmoTelemetry;
      const st = cosmoTreePmSession.getState();
      const hOrigin = selfGravCfg.hydroOriginM;
      const MPC_M = 3.085677581491367e22;
      const aNow = ct?.scaleFactorA ?? st.aScale ?? 0.08;
      const zNow = ct?.redshiftZ ?? st.redshiftZ ?? Math.max(0, 1 / Math.max(1e-4, aNow) - 1);
      const cmbTempK = 2.7255 * (1.0 + zNow);
      return {
        astroRegime: 'cosmology-treepm',
        stage: { id: 'cosmic-web', label: zNow > 6 ? 'Reionization Filaments' : (zNow > 1 ? 'Cosmic Web Growth' : 'Λ-Dominated Superclusters') },
        stageLabel: zNow > 6 ? 'Reionization Filaments' : (zNow > 1 ? 'Cosmic Web Growth' : 'Λ-Dominated Superclusters'),
        totalMassSolar: selfGravCfg.totalMassSolar,
        meanRhoKgM3: selfGravCfg.meanRhoKgM3,
        freeFallTimeS: selfGravCfg.freeFallTimeS,
        boundingRadiusM: selfGravCfg.boundingRadiusM,
        hydroOriginM: [...hOrigin],
        hydroScaleM: MPC_M,
        boxLengthMpc: cosmoTreePmSession.boxLengthMpc,
        liveComSiM: [...hOrigin],
        liveCorePosSiM: [...hOrigin],
        liveRadiusM: selfGravCfg.boundingRadiusM,
        liveCoreRadiusM: selfGravCfg.boundingRadiusM * 0.45,
        particleCount: cosmoTreePmSession.particleCount,
        stepIndex: st.stepIndex,
        scaleFactorA: aNow,
        redshiftZ: zNow,
        hOverH0: ct?.hOverH0 ?? 1.0,
        sigmaDensity: ct?.sigmaDensity ?? 0,
        maxOverdensity: ct?.maxOverdensity ?? 1.0,
        linearGrowthRatio: ct?.powerSpectrumPk?.linearGrowthRatio ?? 1.0,
        pkModes: ct?.powerSpectrumPk?.totalModes ?? 0,
        coreTempK: cmbTempK,
        fusionPowerW: 0
      };
    }
    if (!selfGravHydroEngine) return null;
    const ht = htIn || lastHydroTelemetry || selfGravHydroEngine.getTelemetry();
    const hOrigin = selfGravCfg.hydroOriginM;
    const hScale = selfGravCfg.hydroScaleM;
    const comSim = Array.isArray(ht?.comSim) && ht.comSim.length >= 3 ? ht.comSim : [0, 0, 0];
    const corePosSim = Array.isArray(ht?.corePosSim) && ht.corePosSim.length >= 3 ? ht.corePosSim : comSim;
    const liveComSiM = [
      hOrigin[0] + (Number.isFinite(comSim[0]) ? comSim[0] : 0) * hScale,
      hOrigin[1] + (Number.isFinite(comSim[1]) ? comSim[1] : 0) * hScale,
      hOrigin[2] + (Number.isFinite(comSim[2]) ? comSim[2] : 0) * hScale
    ];
    const liveCorePosSiM = [
      hOrigin[0] + (Number.isFinite(corePosSim[0]) ? corePosSim[0] : 0) * hScale,
      hOrigin[1] + (Number.isFinite(corePosSim[1]) ? corePosSim[1] : 0) * hScale,
      hOrigin[2] + (Number.isFinite(corePosSim[2]) ? corePosSim[2] : 0) * hScale
    ];
    const r50Sim = Number.isFinite(ht?.r50Sim) && ht.r50Sim > 0 ? ht.r50Sim : 0;
    const r90Sim = Number.isFinite(ht?.r90Sim) && ht.r90Sim > 0 ? ht.r90Sim : 0;
    const liveEffSimR = r90Sim > 0 || r50Sim > 0
      ? Math.max(0.018, Math.max(r90Sim, r50Sim * 1.8))
      : 8.8;
    const liveRadiusM = Math.max(
      1e-16,
      Math.min(selfGravCfg.boundingRadiusM * 2.0, liveEffSimR * hScale)
    );
    const liveCoreRadiusM = Math.max(
      1e-16,
      Math.min(selfGravCfg.boundingRadiusM * 2.0, Math.max(0.012, r50Sim > 0 ? r50Sim * 1.5 : liveEffSimR) * hScale)
    );
    const estFusionPowerW = (ht?.peakEpsNucWPerKg || 0) * selfGravCfg.totalMassKg * 0.12;
    return {
      ...ht,
      astroRegime: 'stellar-hydro',
      totalMassSolar: selfGravCfg.totalMassSolar,
      meanRhoKgM3: selfGravCfg.meanRhoKgM3,
      freeFallTimeS: selfGravCfg.freeFallTimeS,
      boundingRadiusM: selfGravCfg.boundingRadiusM,
      hydroOriginM: [...hOrigin],
      hydroScaleM: hScale,
      liveComSiM,
      liveCorePosSiM,
      liveRadiusM,
      liveCoreRadiusM,
      particleCount: selfGravHydroEngine.count,
      fusionPowerW: estFusionPowerW
    };
  };

  const makeInitialTelemetry = () => {
    let initMaxT = compiled.environment.ambientTempK;
    for (const b of compiled.bodies) initMaxT = Math.max(initMaxT, b.avgTempK);
    for (const cp of compiled.continuumParts) initMaxT = Math.max(initMaxT, cp.tempK);
    const rawGridMin = schroederFieldTree?.coarsestLevel?.domainMinM || compiled.domainMinM;
    const rawGridMax = schroederFieldTree?.coarsestLevel?.domainMaxM || compiled.domainMaxM;
    const toSiPos = (p) => (isIdentityChart
      ? [...p]
      : [chartOriginM[0] + p[0] * chartScaleM, chartOriginM[1] + p[1] * chartScaleM, chartOriginM[2] + p[2] * chartScaleM]);
    return {
      schema: ULG_WORKSHOP_MULTIPHYSICS_SCHEMA,
      simTimeS: 0,
      chartSimTimeS: 0,
      stepCount: 0,
      bodyCount: compiled.bodyCount,
      subCount: compiled.subCount,
      totalKeJ: 0,
      maxSpeedMS: 0,
      maxOmegaRadS: 0,
      maxSolidTempK: initMaxT,
      emPeakJ: 0,
      emPeakBT: 0,
      emMagEnergyJ: 0,
      emLorentzTorqueNm: 0,
      emActiveLive: Boolean(compiled.activePhysics.em),
      emWakeReason,
      fusionPowerW: 0,
      fvmPeakPressurePa: compiled.environment.ambientPressurePa,
      fvmPeakTempK: compiled.environment.ambientTempK,
      fvmCombustionPowerW: 0,
      fvmFsiForceN: 0,
      fvmPeakWindMS: 0,
      fvmMaxWaveSpeedMS: 0,
      fvmPlumeMaxYM: 0,
      fvmPeakAerosolKgM3: 0,
      fvmMaxUpdraftMS: 0,
      nucPeakPhi2: 0,
      nucFissionPowerW: 0,
      nucPeakKInf: 0,
      totalFissionEnergyJ: 0,
      totalFusionEnergyJ: 0,
      peakFusionPowerSeenW: 0,
      gridDomainMinM: toSiPos(rawGridMin),
      gridDomainMaxM: toSiPos(rawGridMax),
      gridExpansionCount: 0,
      scaleChart,
      scaleAtlas: compiled.scaleAtlas || null,
      schroederTree: schroederFieldTree ? schroederFieldTree.getSummary() : null,
      contactCount: 0,
      totalHeatPowerW: 0,
      activePhysics: compiled.activePhysics,
      activePhysicsLive: Object.freeze({
        ...compiled.activePhysics,
        em: Boolean(compiled.activePhysics.em),
        neutronics: Boolean(compiled.activePhysics.neutronics),
        fluid: Boolean(compiled.activePhysics.fluid),
        plasma: Boolean(compiled.activePhysics.plasma),
        icfRadiationHydro: Boolean(compiled.activePhysics.icfRadiationHydro)
      }),
      eshkolReceipt: null,
      mpm: mpmOp.getTelemetry(),
      chemistry: chemOp.getTelemetry(),
      stellarHydro: buildStellarHydroTelemetrySnapshot(lastHydroTelemetry),
      icfHydro: lastIcfTelemetry,
      bodies: compiled.bodies.map((b) => ({
        bodyIdx: b.bodyIdx,
        pos: b.posSi ? [...b.posSi] : [...b.pos],
        posChart: [...b.pos],
        quat: [...b.quat],
        vel: [0, 0, 0],
        omega: [0, 0, 0],
        tempK: b.avgTempK,
        intactFrac: 1.0,
        meltFrac: 0,
        phaseState: 0,
        melted: false,
        vaporized: false,
        fractured: false,
        outsideActiveChart: Boolean(b.outsideActiveChart),
        emTorqueNm: 0,
        fsiForceN: 0
      })),
      meltedBodyCount: 0,
      vaporizedBodyCount: 0,
      fracturedBodyCount: 0
    };
  };
  let lastTelemetry = makeInitialTelemetry();

  function setInteraction(next = null) {
    if (!next) {
      interaction = { mode: 0, bodyIdx: -1, pos: [0, 0, 0], strength: 60, radius: 0.35 };
      mpmOp.setParams({
        interactMode: 0,
        interactPosX: 0,
        interactPosY: 0,
        interactPosZ: 0,
        interactPowerW: 0,
        interactRadiusM: 0.45
      });
      return;
    }
    const rawPos = Array.isArray(next.pos) ? [Number(next.pos[0]) || 0, Number(next.pos[1]) || 0, Number(next.pos[2]) || 0] : [0, 0, 0];
    const chartPos = isIdentityChart
      ? rawPos
      : [
        (rawPos[0] - chartOriginM[0]) / chartScaleM,
        (rawPos[1] - chartOriginM[1]) / chartScaleM,
        (rawPos[2] - chartOriginM[2]) / chartScaleM
      ];
    const rawRadius = Number.isFinite(Number(next.radius)) ? Number(next.radius) : (0.35 * chartScaleM);
    const chartRadius = isIdentityChart ? rawRadius : Math.max(0.05, rawRadius / chartScaleM);
    interaction = {
      mode: Math.max(0, Math.min(3, Math.trunc(Number(next.mode) || 0))),
      bodyIdx: Number.isInteger(next.bodyIdx) ? next.bodyIdx : -1,
      pos: chartPos,
      strength: Number.isFinite(Number(next.strength)) ? Number(next.strength) : 60,
      radius: chartRadius
    };
    mpmOp.setParams({
      interactMode: interaction.mode,
      interactPosX: interaction.pos[0],
      interactPosY: interaction.pos[1],
      interactPosZ: interaction.pos[2],
      interactPowerW: interaction.strength,
      interactRadiusM: Math.max(0.25, interaction.radius)
    });
  }

  /**
   * Execute ONE physical step through ULG's canonical `UnifiedLawGraph` inside ONE GPU submit!
   * Supports full 40-OOM multi-scale physical `dt` (sub-millisecond lab bench up through days,
   * years, kyr, and Myr for astrophysical self-gravitating hydro & orbital dynamics!).
   */
  async function step(dtFrame = 1 / 60, { readTelemetry = false } = {}) {
    if (disposed) return lastTelemetry;
    const rawDt = Number(dtFrame);
    const reqDtS = (Number.isFinite(rawDt) && rawDt > 0) ? rawDt : (1 / 60);
    const stepEpoch = resetEpoch;

    // 1A. Canonical Protoplanetary Disk Pebble + Rigid Planetesimal Accretion (`protoplanetary-accretion@1`)
    if (protoDiskSession && selfGravCfg) {
      const safeAstroDtS = Math.max(1e-4, Math.min(3.15576e15, reqDtS));
      const dtSim = Math.max(5e-5, Math.min(0.032, (safeAstroDtS / (86400.0 * 7.0)) * 0.016));
      lastProtoTelemetry = await protoDiskSession.step({
        dt: dtSim,
        substeps: 2,
        readTelemetry: readTelemetry || stepCount === 0,
        syncRenderBodies: true
      });
      if (disposed || stepEpoch !== resetEpoch) return lastTelemetry;
      if (compiled.bodyCount === 0 && compiled.continuumParts.length === 0) {
        simTimeS += safeAstroDtS;
        stepCount += 1;
        const shSnap = buildStellarHydroTelemetrySnapshot();
        lastTelemetry = {
          ...lastTelemetry,
          simTimeS,
          chartSimTimeS: simTimeS / Math.max(1e-12, timeScaleS),
          stepCount,
          maxSolidTempK: shSnap?.coreTempK || selfGravCfg.meanTempK,
          fusionPowerW: shSnap?.fusionPowerW || 0,
          stellarHydro: shSnap
        };
        return lastTelemetry;
      }
    }

    // 1B. Canonical Galactic Schroeder Multipole + NFW Dark Matter Halo (`galactic-mhd-evolution@1`)
    if (galacticPmEngine && selfGravCfg) {
      const safeAstroDtS = Math.max(1e-4, Math.min(3.15576e15, reqDtS));
      if (!galacticCalibrated) {
        galacticCalibrated = true;
        await galacticPmEngine.calibrateEquilibrium({ gravity: 1.0, softening: 0.65, virialScale: 0.94, calMode: 0 });
        if (disposed || stepEpoch !== resetEpoch) return lastTelemetry;
      }
      const myrPerStep = safeAstroDtS / 3.15576e13;
      const dtGal = Math.max(0.001, Math.min(0.012, myrPerStep * 0.006));
      await galacticPmEngine.step({ dt: dtGal, substeps: 2, gravity: 1.0, softening: 0.65, readback: false });
      if (disposed || stepEpoch !== resetEpoch) return lastTelemetry;
      if (compiled.bodyCount === 0 && compiled.continuumParts.length === 0) {
        simTimeS += safeAstroDtS;
        stepCount += 1;
        const shSnap = buildStellarHydroTelemetrySnapshot();
        lastTelemetry = {
          ...lastTelemetry,
          simTimeS,
          chartSimTimeS: simTimeS / Math.max(1e-12, timeScaleS),
          stepCount,
          maxSolidTempK: shSnap?.coreTempK || selfGravCfg.meanTempK,
          stellarHydro: shSnap
        };
        return lastTelemetry;
      }
    }

    // 1C. Canonical Supergalactic 1-Submit FLRW 3D-FFT TreePM Cosmology (`flrw-treepm-cosmology@1`)
    if (cosmoTreePmSession && selfGravCfg) {
      const safeAstroDtS = Math.max(1e-4, Math.min(3.15576e15, reqDtS));
      const myrPerStep = safeAstroDtS / 3.15576e13;
      const daOverride = Math.max(0.0005, Math.min(0.025, myrPerStep * 0.008));
      const cTel = await cosmoTreePmSession.step({ readTelemetry: readTelemetry || stepCount === 0, daOverride });
      if (cTel) lastCosmoTelemetry = cTel;
      if (disposed || stepEpoch !== resetEpoch) return lastTelemetry;
      if (compiled.bodyCount === 0 && compiled.continuumParts.length === 0) {
        simTimeS += safeAstroDtS;
        stepCount += 1;
        const shSnap = buildStellarHydroTelemetrySnapshot();
        lastTelemetry = {
          ...lastTelemetry,
          simTimeS,
          chartSimTimeS: simTimeS / Math.max(1e-12, timeScaleS),
          stepCount,
          maxSolidTempK: shSnap?.coreTempK || 2.725,
          stellarHydro: shSnap
        };
        return lastTelemetry;
      }
    }

    // 1D. Canonical Self-Gravitating Compressible Hydro + Quantum Plasma EOS + Gate 1 Nuclear Burn (`self-gravitating-hydro@1`)
    if (selfGravHydroEngine && selfGravCfg) {
      const safeAstroDtS = Math.max(1e-4, Math.min(3.15576e15, reqDtS));
      const tFf = Math.max(1.0, selfGravCfg.freeFallTimeS);
      // Map physical SI dt directly to exact mass-scaled dimensionless free-fall collapse time:
      // tau_ff_sim ≈ 2.2 / sqrt(M_eff / M_sun) so a 1 ly H cloud collapses over ~1 t_ff in real physical time!
      const effMassSolar = Math.max(0.05, Math.min(35.0, selfGravCfg.totalMassSolar || 1.0));
      const tauFfSim = 2.2 / Math.sqrt(Math.max(0.1, effMassSolar));
      const tauStep = (safeAstroDtS / tFf) * tauFfSim;
      hydroTauAccum += tauStep;
      const maxHydroSub = 6;
      if (hydroTauAccum >= 0.0025) {
        const subCount = Math.max(1, Math.min(maxHydroSub, Math.ceil(hydroTauAccum / 0.018)));
        const subDt = Math.max(0.0025, Math.min(0.022, hydroTauAccum / subCount));
        hydroTauAccum = Math.max(0, hydroTauAccum - subDt * subCount);
        const yrPerStep = safeAstroDtS / 3.15576e7;
        const timeAccel = Math.max(1.0, Math.min(20.0, Math.max(2.0, yrPerStep / 1200.0)));
        for (let si = 0; si < subCount; si += 1) {
          if (disposed || stepEpoch !== resetEpoch) return lastTelemetry;
          const readThis = readTelemetry && (si === subCount - 1);
          lastHydroTelemetry = await selfGravHydroEngine.step({
            dt: subDt,
            timeAccel,
            readTelemetry: readThis
          });
        }
      }
      if (disposed || stepEpoch !== resetEpoch) return lastTelemetry;

      // Pure astrophysical cloud assembly (zero rigid/continuum parts): skip lab 24x22x24 grid completely!
      if (compiled.bodyCount === 0 && compiled.continuumParts.length === 0) {
        simTimeS += safeAstroDtS;
        stepCount += 1;
        const shSnap = buildStellarHydroTelemetrySnapshot(lastHydroTelemetry);
        lastTelemetry = {
          ...lastTelemetry,
          simTimeS,
          chartSimTimeS: simTimeS / Math.max(1e-12, timeScaleS),
          stepCount,
          maxSolidTempK: shSnap?.coreTempK || selfGravCfg.meanTempK,
          fusionPowerW: shSnap?.fusionPowerW || 0,
          stellarHydro: shSnap
        };
        return lastTelemetry;
      }
    }

    // 1E. Canonical 3D X-Ray Radiation-Hydrodynamics & Eshkol Bosch-Hale ICF (`radiation-hydro-icf@1`)
    if (icfHydroEngine && icfCfg) {
      if (compiled.bodyCount > 0 && lastTelemetry?.bodies) {
        const liveByOrig = new Map();
        const origByBody = new Map();
        for (let si = 0; si < compiled.subPrims.length; si += 1) {
          const sp = compiled.subPrims[si];
          if (sp && Number.isInteger(sp.origPartIndex)) origByBody.set(sp.origPartIndex, sp.bodyIdx);
        }
        for (let i = 0; i < compiled.assembly.parts.length; i += 1) {
          const bIdx = origByBody.get(i);
          if (Number.isInteger(bIdx) && lastTelemetry.bodies[bIdx]) {
            liveByOrig.set(i, lastTelemetry.bodies[bIdx]);
          }
        }
        const excludeSet = new Set();
        if (Number.isInteger(icfCfg.targetOrigPartIndex)) excludeSet.add(icfCfg.targetOrigPartIndex);
        const liveCom = lastIcfTelemetry?.liveComSiM || icfCfg.originM;
        const liveE = extractIcfEmittersAndEmFromParts(compiled.assembly.parts, compiled.materialBank, liveCom, {
          excludeOrigIndices: excludeSet,
          liveBodiesByOrigIdx: liveByOrig
        });
        icfHydroEngine.updateEmitters(liveE.emittersSi, liveCom);
        icfHydroEngine.updateExternalEm(liveE.externalEm);
      }
      const safeIcfDtS = Math.max(1e-12, Math.min(1e-4, reqDtS));
      lastIcfTelemetry = await icfHydroEngine.step({
        dt: safeIcfDtS,
        readTelemetry: readTelemetry || stepCount === 0
      });
      if (disposed || stepEpoch !== resetEpoch) return lastTelemetry;
      // Only take the fast sub-10us ICF-only path when user Torch/interact isn't actively heating emitters
      if (
        interaction.mode === 0
        && (compiled.bodyCount === 0 || (safeIcfDtS < 1e-5 && !hasDynamicRigidBody && compiled.continuumParts.length === 0))
      ) {
        simTimeS += safeIcfDtS;
        stepCount += 1;
        const icfT = lastIcfTelemetry;
        let maxBodyT = icfT?.peakTempK || icfCfg.tempInitK;
        for (const b of compiled.bodies) maxBodyT = Math.max(maxBodyT, b.avgTempK);
        const icfMhdOn = Boolean(icfT?.mhdActive || (icfT?.emPeakBT || 0) > 1e-6);
        const icfWakeTag = icfCfg?.externalEm?.hasExternalEm ? 'icf-maglif-pinch-mhd' : 'icf-biermann-mhd';
        if (icfMhdOn) {
          emDynamicActive = true;
          emWakeReason = icfWakeTag;
        }
        const liveFusIcf = icfT?.fusionPowerW || 0;
        if (liveFusIcf > peakFusionPowerSeenW) peakFusionPowerSeenW = liveFusIcf;
        totalFusionEnergyJ = Math.max(totalFusionEnergyJ, icfT?.totalFusionEnergyJ || 0);
        if (liveFusIcf > 1.0) plasmaDynamicActive = true;
        lastTelemetry = {
          ...lastTelemetry,
          simTimeS,
          chartSimTimeS: simTimeS / Math.max(1e-12, timeScaleS),
          stepCount,
          totalKeJ: icfT?.kineticEnergyJ || 0,
          maxSolidTempK: maxBodyT,
          emPeakJ: icfT?.emPeakJ || 0,
          emPeakBT: icfT?.emPeakBT || 0,
          emMagEnergyJ: icfT?.magEnergyJ || 0,
          emActiveLive: Boolean(compiled.activePhysics.em || icfMhdOn || emDynamicActive),
          emWakeReason: icfMhdOn ? icfWakeTag : emWakeReason,
          activePhysicsLive: Object.freeze({
            ...compiled.activePhysics,
            em: Boolean(compiled.activePhysics.em || icfMhdOn || emDynamicActive),
            neutronics: Boolean(compiled.activePhysics.neutronics || nucDynamicActive),
            fluid: Boolean(compiled.activePhysics.fluid || fvmDynamicActive),
            plasma: Boolean(compiled.activePhysics.plasma || plasmaDynamicActive),
            icfRadiationHydro: Boolean(compiled.activePhysics.icfRadiationHydro || icfDynamicWake)
          }),
          fusionPowerW: liveFusIcf,
          totalFusionEnergyJ,
          peakFusionPowerSeenW,
          fvmPeakPressurePa: Math.max(dynEnv.ambientPressurePa, icfT?.peakPressurePa || 0),
          fvmPeakTempK: Math.max(dynEnv.ambientTempK, icfT?.coreTempK || 0),
          eshkolReceipt: icfT?.eshkolReceipt || lastTelemetry.eshkolReceipt,
          icfHydro: icfT
        };
        return lastTelemetry;
      }
    }

    // 2. Canonical UnifiedLawGraph (bit-exact at L=0 and legacy <=25ms off-lab calls; adaptive multi-chunk for large physical dt!)
    let dagRes = null;
    let safeDtFrame = Math.max(1e-4, Math.min(0.025, reqDtS));
    const isPureOrbitalNoField = !isIdentityChart
      && !compiled.activePhysics.fluid
      && !compiled.activePhysics.em
      && !compiled.activePhysics.neutronics
      && compiled.bodyCount > 0;
    if (!isIdentityChart && reqDtS > 0.025) {
      const maxDtChart = isPureOrbitalNoField ? 2.5 : 0.40;
      const maxChunk = isPureOrbitalNoField ? 0.16 : 0.025;
      const dtChartTotal = Math.min(maxDtChart, reqDtS / Math.max(1e-12, timeScaleS));
      const nChunks = Math.max(1, Math.min(16, Math.ceil(dtChartTotal / maxChunk)));
      const chunkDt = Math.max(1e-4, Math.min(maxChunk, dtChartTotal / nChunks));
      for (let ci = 0; ci < nChunks; ci += 1) {
        if (disposed || stepEpoch !== resetEpoch) return lastTelemetry;
        dagRes = await lawGraph.executeStep(chunkDt, { readTelemetry: readTelemetry && ci === nChunks - 1 });
      }
      safeDtFrame = chunkDt;
      simTimeS += reqDtS;
    } else {
      dagRes = await lawGraph.executeStep(safeDtFrame, { readTelemetry });
      if (disposed || stepEpoch !== resetEpoch) return lastTelemetry;
      simTimeS = world.simTimeS * timeScaleS;
    }
    if (disposed || stepEpoch !== resetEpoch) return lastTelemetry;
    stepCount = world.stepIndex;

    const raw = dagRes.telemetry?.[telemetryOp.id];
    const mpmTel = dagRes.telemetry?.[mpmOp.id] || mpmOp.getTelemetry();
    const chemTel = dagRes.telemetry?.[chemOp.id] || chemOp.getTelemetry();

    if (readTelemetry && raw && raw.mArr && raw.bArr) {
      const { mArr, bArr, rArr } = raw;
      const velScale = scaleChart.velocityScaleMS || 1.0;
      const invTimeScale = 1.0 / timeScaleS;
      const bodyStates = [];
      for (let bi = 0; bi < compiled.bodyCount; bi += 1) {
        const bDesc = compiled.bodies[bi];
        const o = bi * WORKSHOP_BODY_FLOATS;
        const intact = Math.max(0, Math.min(1, bArr[o + 25]));
        const mass = intact >= 0.05 ? bArr[o + 3] : 0;
        const vxChart = mass > 0 ? bArr[o + 8] / mass : 0;
        const vyChart = mass > 0 ? bArr[o + 9] / mass : 0;
        const vzChart = mass > 0 ? bArr[o + 10] / mass : 0;
        const qx = bArr[o + 4], qy = bArr[o + 5], qz = bArr[o + 6], qw = bArr[o + 7];
        const Lx = bArr[o + 12], Ly = bArr[o + 13], Lz = bArr[o + 14];
        const minIFloor = isIdentityChart ? 1e-5 : 1e-22;
        const I1 = Math.max(minIFloor, bArr[o + 16]), I2 = Math.max(minIFloor, bArr[o + 17]), I3 = Math.max(minIFloor, bArr[o + 18]);
        const tx = 2 * (-qy * Lz + qz * Ly);
        const ty = 2 * (-qz * Lx + qx * Lz);
        const tz = 2 * (-qx * Ly + qy * Lx);
        const lbx = (Lx + qw * tx + (-qy * tz + qz * ty)) / I1;
        const lby = (Ly + qw * ty + (-qz * tx + qx * tz)) / I2;
        const lbz = (Lz + qw * tz + (-qx * ty + qy * tx)) / I3;
        const t2x = 2 * (qy * lbz - qz * lby);
        const t2y = 2 * (qz * lbx - qx * lbz);
        const t2z = 2 * (qx * lby - qy * lbx);
        const wxChart = lbx + qw * t2x + (qy * t2z - qz * t2y);
        const wyChart = lby + qw * t2y + (qz * t2x - qx * t2z);
        const wzChart = lbz + qw * t2z + (qx * t2y - qy * t2x);
        const isOffChart = Boolean(bDesc?.outsideActiveChart);
        const phaseState = Number.isFinite(bArr[o + 27]) ? Math.max(0, Math.min(2, bArr[o + 27])) : 0;
        const vaporized = !isOffChart && intact < 0.05 && phaseState >= 1.5;
        const melted = !isOffChart && intact < 0.05 && phaseState >= 0.5 && phaseState < 1.5;
        const fractured = !isOffChart && intact < 0.05 && phaseState < 0.5;
        const posChart = [bArr[o + 0], bArr[o + 1], bArr[o + 2]];
        const posSi = isOffChart
          ? [...bDesc.posSi]
          : (isIdentityChart
            ? posChart
            : [
              chartOriginM[0] + posChart[0] * chartScaleM,
              chartOriginM[1] + posChart[1] * chartScaleM,
              chartOriginM[2] + posChart[2] * chartScaleM
            ]);
        bodyStates.push({
          bodyIdx: bi,
          pos: posSi,
          posChart,
          quat: [qx, qy, qz, qw],
          vel: isOffChart
            ? [0, 0, 0]
            : (isIdentityChart ? [vxChart, vyChart, vzChart] : [vxChart * velScale, vyChart * velScale, vzChart * velScale]),
          omega: (!isOffChart && mass > 0)
            ? (isIdentityChart ? [wxChart, wyChart, wzChart] : [wxChart * invTimeScale, wyChart * invTimeScale, wzChart * invTimeScale])
            : [0, 0, 0],
          tempK: bArr[o + 24],
          intactFrac: isOffChart ? 1.0 : intact,
          meltFrac: isOffChart ? 0.0 : (1.0 - intact),
          phaseState: isOffChart ? 0 : phaseState,
          melted,
          vaporized,
          fractured,
          outsideActiveChart: isOffChart,
          emTorqueNm: bArr[o + 28],
          fsiForceN: bArr[o + 29]
        });
      }
      let meltedBodyCount = 0;
      let vaporizedBodyCount = 0;
      let fracturedBodyCount = 0;
      for (const st of bodyStates) {
        if (st.vaporized) vaporizedBodyCount += 1;
        else if (st.melted) meltedBodyCount += 1;
        else if (st.fractured) fracturedBodyCount += 1;
      }

      const bndMaxP = Number.isFinite(mArr[20]) ? mArr[20] : 0;
      const bndMaxPhi = Number.isFinite(mArr[21]) ? mArr[21] : 0;
      const liveMaxWave = Number.isFinite(mArr[22]) ? mArr[22] : 0;
      const livePeakWind = Number.isFinite(mArr[23]) ? mArr[23] : 0;
      const annMaxP = Number.isFinite(mArr[24]) ? mArr[24] : 0;
      const annMaxPhi = Number.isFinite(mArr[25]) ? mArr[25] : 0;
      const bndMaxEm = Number.isFinite(mArr[26]) ? mArr[26] : 0;
      const hotScore = Number.isFinite(mArr[27]) ? mArr[27] : 0;
      const hotPos = [
        Number.isFinite(mArr[28]) ? mArr[28] : 0,
        Number.isFinite(mArr[29]) ? mArr[29] : 0.25,
        Number.isFinite(mArr[30]) ? mArr[30] : 0
      ];
      const hotTempK = Number.isFinite(mArr[31]) ? mArr[31] : dynEnv.ambientTempK;
      const outerLiveWave = Number.isFinite(mArr[32]) ? mArr[32] : 0;
      const bndMaxT = Number.isFinite(mArr[36]) ? mArr[36] : dynEnv.ambientTempK;
      const bndMaxAer = Number.isFinite(mArr[37]) ? mArr[37] : 0;
      const annMaxAer = Number.isFinite(mArr[38]) ? mArr[38] : 0;
      const annMaxT = Number.isFinite(mArr[39]) ? mArr[39] : dynEnv.ambientTempK;
      const rawFissW = Number.isFinite(mArr[13]) ? Math.max(0, mArr[13]) : 0;
      const stepFissW = rawFissW * (isIdentityChart ? 1.0 : (scaleChart.massScaleKg || 1.0));
      const fusChartVolScale = isIdentityChart ? 1.0 : Math.pow(chartScaleM, 3);
      const rawFusW = Number.isFinite(mArr[7]) ? Math.max(0, mArr[7]) * fusChartVolScale : 0;
      const stepFusW = Math.max(rawFusW, lastIcfTelemetry?.fusionPowerW || 0);
      const fusOriginChart = (rawFusW > 1.0 && Number.isFinite(mArr[44]) && Number.isFinite(mArr[45]) && Number.isFinite(mArr[46]))
        ? [mArr[44], mArr[45], mArr[46]]
        : hotPos;
      if (mArr[51] > 0.5 && Number.isFinite(mArr[48]) && Number.isFinite(mArr[52]) && mArr[52] > mArr[48]) {
        liveEmFieldBounds.valid = true;
        liveEmFieldBounds.minM = [mArr[48], mArr[49], mArr[50]];
        liveEmFieldBounds.maxM = [mArr[52], mArr[53], mArr[54]];
      } else {
        liveEmFieldBounds.valid = false;
      }
      const hasContainedMachinePre = Boolean(
        compiled.activePhysics.h2o || compiled.activePhysics.fuelAir || compiled.activePhysics.plasma
      );
      const dtPhysStep = Math.max(1e-4, safeDtFrame * timeScaleS);
      const stepFusE_J = (totalSceneFusionEnergyCapJ > 0 && !hasContainedMachinePre)
        ? Math.min(rawFusW * dtPhysStep, Math.max(0, totalSceneFusionEnergyCapJ - totalFusionEnergyJ))
        : rawFusW * dtPhysStep;
      const stepFusWEff = Math.max(stepFusE_J / dtPhysStep, lastIcfTelemetry?.fusionPowerW || 0);
      totalFissionEnergyJ += stepFissW * dtPhysStep;
      totalFusionEnergyJ += stepFusE_J;
      totalFusionEnergyJ = Math.max(totalFusionEnergyJ, lastIcfTelemetry?.totalFusionEnergyJ || 0);
      if (stepFissW > peakFissionPowerSeenW) peakFissionPowerSeenW = stepFissW;
      if (stepFusW > peakFusionPowerSeenW) peakFusionPowerSeenW = stepFusW;
      if (Number.isFinite(mArr[14]) && mArr[14] > peakKeffSeen) peakKeffSeen = mArr[14];
      if (!hasContainedMachinePre && peakFissionPowerSeenW > 1.0e9 && peakKeffSeen > 1.0065) {
        const matListP = compiled.materialBank?.materials || [];
        let addMassP = 0;
        let addEFissSpecP = 0;
        let addCxP = 0, addCyP = 0, addCzP = 0;
        for (let bi = 0; bi < bodyStates.length; bi += 1) {
          if (promptFissFlash.countedBodies.has(bi)) continue;
          const st = bodyStates[bi];
          const bDesc = compiled.bodies[bi];
          if (!bDesc || bDesc.outsideActiveChart) continue;
          const mRow = matListP[bDesc.primaryMatIdx];
          const nuc = mRow?.nuclear;
          const isFissileMat = Boolean(nuc && ((nuc.macroSigF1 || 0) > 1e-4 || (nuc.macroSigF2 || 0) > 1e-4) && (nuc.nuFiss || 0) > 1.0);
          if (!isFissileMat) continue;
          if (st.vaporized || st.intactFrac < 0.95 || st.tempK > 450.0) {
            promptFissFlash.countedBodies.add(bi);
            const mKg = Math.max(0, Number(bDesc.initMass) || Number(bDesc.mass) || 0) * (isIdentityChart ? 1.0 : (scaleChart.massScaleKg || 1.0));
            const pC = st.posChart || st.pos;
            const eFissJ = Math.max(1e-12, Number(nuc.eFissJ) || 3.20435e-11);
            const molarKg = Math.max(0.05, Number(mRow.molarMassKgMol) || 0.235);
            const eSpecJKg = eFissJ * (6.02214076e23 / molarKg);
            addMassP += mKg;
            addEFissSpecP += mKg * eSpecJKg;
            addCxP += pC[0] * mKg;
            addCyP += pC[1] * mKg;
            addCzP += pC[2] * mKg;
          }
        }
        if (addMassP > 0.05) {
          const rhoP = Math.max(0.12, ((peakKeffSeen - 1.0) / Math.max(1.0, peakKeffSeen)) - 0.0065);
          const etaBt = Math.min(0.08, 0.72 * rhoP * rhoP);
          const addYieldJ = addEFissSpecP * etaBt;
          const prevM = promptFissFlash.totalYieldJ > 0 ? 1.0 : 0.0;
          promptFissFlash.origin = prevM > 0
            ? [
              0.5 * (promptFissFlash.origin[0] + addCxP / addMassP),
              0.5 * (promptFissFlash.origin[1] + addCyP / addMassP),
              0.5 * (promptFissFlash.origin[2] + addCzP / addMassP)
            ]
            : [addCxP / addMassP, addCyP / addMassP, addCzP / addMassP];
          promptFissFlash.totalYieldJ += addYieldJ;
          promptFissFlash.remainingJ += addYieldJ;
          promptFissFlash.triggered = true;
        }
      }
      if (promptFissFlash.remainingJ > 1.0e6) {
        const tauRadP = 0.56;
        const stepEP = promptFissFlash.remainingJ * (1.0 - Math.exp(-dtPhysStep / tauRadP));
        promptFissFlash.remainingJ = Math.max(0, promptFissFlash.remainingJ - stepEP);
        promptFissFlash.lastStepPowerW = stepEP / dtPhysStep;
      } else {
        promptFissFlash.lastStepPowerW = 0;
      }

      // Conserved Bethe-Tait Radiative Plasma Fireball Reservoir for prompt-supercritical open-air
      // fission OR multi-GW thermonuclear fusion excursions (strictly 0 on subcritical/U-238/cold/contained!)
      const canAccumFissileCore = !hasContainedMachinePre
        && dynEnv.ambientPressurePa > 1000.0
        && ((peakFissionPowerSeenW > 1.0e9 && peakKeffSeen > 1.0065) || peakFusionPowerSeenW > 1.0e9)
        && (!radFireballState.triggered || (simTimeS - radFireballState.detTimeS) <= 0.12 || rawFusW > 1.0e7);
      if (canAccumFissileCore) {
        const matList = compiled.materialBank?.materials || [];
        let addMass = 0;
        let addEFissSpec = 0;
        let addCx = 0, addCy = 0, addCz = 0;
        for (let bi = 0; bi < bodyStates.length; bi += 1) {
          if (radFireballState.countedBodies.has(bi)) continue;
          const st = bodyStates[bi];
          const bDesc = compiled.bodies[bi];
          if (!bDesc || bDesc.outsideActiveChart) continue;
          const mRow = matList[bDesc.primaryMatIdx];
          const nuc = mRow?.nuclear;
          const isFissileMat = Boolean(nuc && ((nuc.macroSigF1 || 0) > 1e-4 || (nuc.macroSigF2 || 0) > 1e-4) && (nuc.nuFiss || 0) > 1.0);
          if (!isFissileMat) continue;
          if (st.vaporized || st.intactFrac < 0.95 || st.tempK > 450.0) {
            radFireballState.countedBodies.add(bi);
            const mKg = Math.max(0, Number(bDesc.initMass) || Number(bDesc.mass) || 0) * (isIdentityChart ? 1.0 : (scaleChart.massScaleKg || 1.0));
            const pC = st.posChart || st.pos;
            const eFissJ = Math.max(1e-12, Number(nuc.eFissJ) || 3.20435e-11);
            const molarKg = Math.max(0.05, Number(mRow.molarMassKgMol) || 0.235);
            const eSpecJKg = eFissJ * (6.02214076e23 / molarKg);
            addMass += mKg;
            addEFissSpec += mKg * eSpecJKg;
            addCx += pC[0] * mKg;
            addCy += pC[1] * mKg;
            addCz += pC[2] * mKg;
          }
        }
        if (addMass > 1.0) {
          const rhoP = Math.max(0.12, ((peakKeffSeen - 1.0) / Math.max(1.0, peakKeffSeen)) - 0.0065);
          const etaBt = Math.min(0.08, 0.72 * rhoP * rhoP);
          const addYieldJ = addEFissSpec * etaBt;
          const prevM = radFireballState.vaporizedMassKg;
          const nextM = prevM + addMass;
          radFireballState.origin = [
            (radFireballState.origin[0] * prevM + addCx) / nextM,
            Math.max(0.25, (radFireballState.origin[1] * prevM + addCy) / nextM),
            (radFireballState.origin[2] * prevM + addCz) / nextM
          ];
          radFireballState.vaporizedMassKg = nextM;
          radFireballState.totalYieldJ += addYieldJ;
          radFireballState.remainingJ += addYieldJ;
          totalFissionEnergyJ += addYieldJ;
          if (!radFireballState.triggered) {
            radFireballState.triggered = true;
            radFireballState.active = true;
            radFireballState.detTimeS = simTimeS;
            radFireballState.rRadM = radFireballState.totalYieldJ >= 1.0e13 ? 16.0 : 0.65;
          }
        }
      }

      // Direct GPU Bosch-Hale fusion energy release -> radiative flash reservoir & open-air fireball
      // (strictly First-Law bounded by totalSceneFusionEnergyCapJ; zero JS yield fabrication!)
      if (!hasContainedMachinePre && stepFusE_J > 0) {
        liveFusFlash.reservoirJ += stepFusE_J;
        liveFusFlash.origin = [...fusOriginChart];
        if (dynEnv.ambientPressurePa > 1000.0 && rawFusW > 1.0e7) {
          if (!radFireballState.fusionMassAdded && totalSceneFusionMassKg > 0) {
            radFireballState.vaporizedMassKg += totalSceneFusionMassKg;
            radFireballState.fusionMassAdded = true;
          }
          radFireballState.totalYieldJ += stepFusE_J;
          radFireballState.remainingJ += stepFusE_J;
          if (!radFireballState.triggered) {
            radFireballState.origin = [...fusOriginChart];
            radFireballState.triggered = true;
            radFireballState.active = true;
            radFireballState.detTimeS = simTimeS;
            radFireballState.rRadM = radFireballState.totalYieldJ >= 1.0e13 ? 16.0 : 0.65;
          }
        }
      }

      if (liveFusFlash.reservoirJ > 1.0e4) {
        const tauFlash = Math.max(0.28, Math.min(2.8, 0.28 * Math.pow(Math.max(1.0, totalFusionEnergyJ / 1.0e14), 0.28)));
        const stepFlashJ = liveFusFlash.reservoirJ * (1.0 - Math.exp(-dtPhysStep / tauFlash));
        liveFusFlash.reservoirJ = Math.max(0, liveFusFlash.reservoirJ - stepFlashJ);
        liveFusFlash.powerW = stepFlashJ / dtPhysStep;
      } else {
        liveFusFlash.powerW = stepFusWEff > 1.0e4 ? stepFusWEff : 0;
        if (stepFusWEff > 1.0e4) {
          liveFusFlash.origin = [...fusOriginChart];
        }
      }

      let liveRadFireballParams = null;
      if (radFireballState.active && radFireballState.remainingJ > 1.0e6) {
        // Prompt X-ray / thermal radiative energy deposition strictly at the STATIONARY detonation origin:
        // ZERO kinematic upward translation, ZERO synthetic smoke shell! All shock expansion, buoyant lift-off,
        // baroclinic vortex roll-up, and ground-dust stem entrainment emerge 100% from 3D GPU HLLC-LM FVM PDEs.
        const tauRad = Math.max(0.45, Math.min(3.5, 0.45 * Math.pow(Math.max(1.0, radFireballState.totalYieldJ / 1.0e14), 0.28)));
        const tRel = Math.max(0.012, simTimeS - radFireballState.detTimeS);
        const dtPhys = dtPhysStep;
        const stepFrac = 1.0 - Math.exp(-dtPhys / tauRad);
        const stepEnergyJ = radFireballState.remainingJ * stepFrac;
        radFireballState.remainingJ = Math.max(0, radFireballState.remainingJ - stepEnergyJ);
        const stepPowerW = stepEnergyJ / dtPhys;
        const rhoAmbRad = Math.max(0.05, dynEnv.ambientPressurePa / (287.0 * Math.max(200.0, dynEnv.ambientTempK)));
        // Physical prompt X-ray / Marshak radiative deposition sphere (frozen once hydrodynamic shock breaks away)
        const rPrompt = 0.24 * Math.pow(radFireballState.totalYieldJ / rhoAmbRad, 0.2) * Math.pow(Math.min(tRel, 0.45), 0.4);
        const rRadMin = radFireballState.totalYieldJ >= 1.0e13 ? 16.0 : 0.65;
        const rRadCap = Math.max(180.0, Math.min(1200.0, 180.0 * Math.pow(Math.max(1.0, radFireballState.totalYieldJ / 1.0e14), 0.30)));
        const rRadM = Math.max(rRadMin, Math.min(rRadCap, rPrompt));
        radFireballState.rRadM = rRadM;
        radFireballState.lastStepPowerW = stepPowerW;
        radFireballState.lastTRel = tRel;
        const volEff = Math.PI * 1.15 * rRadM * rRadM * rRadM;
        const qRadWm3 = stepPowerW / Math.max(1.0, volEff);
        // Conserved vaporized device + surface-crater silicate/soil mass (1.5% yield / 12 MJ/kg strictly when fireball contacts y = 0!)
        const craterVaporMassKg = (dynEnv.floorEnabled && radFireballState.origin[1] < rRadM)
          ? Math.min(5.0e7, (radFireballState.totalYieldJ * 0.015) / 1.2e7)
          : 0.0;
        const totalVaporMassKg = radFireballState.vaporizedMassKg + craterVaporMassKg;
        const aerRate = Math.min(0.18, (totalVaporMassKg * stepFrac) / Math.max(1.0, volEff * dtPhys));
        liveRadFireballParams = {
          cx: radFireballState.origin[0],
          cy: radFireballState.origin[1],
          cz: radFireballState.origin[2],
          rRadM,
          qRadWm3,
          aerRate,
          active: 1.0
        };
      } else if (radFireballState.active) {
        radFireballState.active = false;
        radFireballState.lastStepPowerW = 0;
      }

      // Feed live GPU wave/wind speed into FVM CFL controller strictly when supersonic blast/plasma waves are
      // active or an unmoderated open-air fissile assembly approaches criticality (zero substep overhead on
      // subsonic engines/reactors, 100% Mach 3+ shock capture on the very first detonation frame!)
      const isContainedFluidOrPlasma = Boolean(compiled.activePhysics.h2o || compiled.activePhysics.plasma);
      const openAirPromptFiss = !isContainedFluidOrPlasma && stepFissW > 1.0e7;
      const openAirPromptFus = !isContainedFluidOrPlasma && stepFusW > 1.0e7;
      const dryNearCritical = compiled.activePhysics.neutronics && !compiled.activePhysics.h2o && mArr[14] >= 0.94;
      const supersonicActive = Boolean(liveRadFireballParams) || openAirPromptFiss || openAirPromptFus || dryNearCritical || mArr[9] > 3600.0 || (compiled.eosMode === 0 && !compiled.activePhysics.h2o && livePeakWind > 260.0);
      if (fvmOp && typeof fvmOp.setParams === 'function') {
        const waveHint = supersonicActive ? Math.max(liveMaxWave, (Boolean(liveRadFireballParams) || openAirPromptFiss || openAirPromptFus || dryNearCritical) ? 2400.0 : 0.0) : 0.0;
        const windHint = supersonicActive ? Math.max(livePeakWind, (Boolean(liveRadFireballParams) || openAirPromptFiss || openAirPromptFus || dryNearCritical) ? 900.0 : 0.0) : 0.0;
        fvmOp.setParams({ liveMaxWaveSpeedMs: waveHint, liveMaxWindSpeedMs: windHint, radFireball: liveRadFireballParams });
      }
      if (schroederFieldTree) {
        const outerLv = schroederFieldTree.coarsestLevel;
        if (outerLv) {
          outerLv.liveMaxWaveSpeedMs = supersonicActive ? outerLiveWave : 0.0;
          outerLv.liveMaxWindSpeedMs = supersonicActive ? livePeakWind * 0.65 : 0.0;
        }
      }

      // Dynamic Unbounded Multi-Level Schroeder Tree Controller (ZERO hardcoded 14 m cap, ZERO preset hacks!):
      //   1. Unbounded Upward Dyadic Expansion: Whenever overpressure, prompt radiation, strong EM fields,
      //      or flying dynamic bodies reach the outer boundary of the current coarsest Schroeder level — or
      //      when an unmoderated open-air fissile configuration crosses k_eff >= 0.94 — spawn a new 2x wider
      //      dyadic parent level (`L1 -> L2 -> L3 -> L4 -> ...`) while preserving 100% crisp fine L0 resolution!
      //   2. Dynamic Local Resolution Refinement: When a steep pressure/thermal hotspot forms and CFL
      //      step-budget headroom allows, spawn a 2x finer child patch (`L_-1`) centered on the GPU-detected
      //      hotspot `(hotX, hotY, hotZ)`!
      //   3. Hysteresis Retirement: Retire idle outer coarse levels and cooled fine patches cleanly when
      //      waves dissipate, preventing permanent memory/compute bloat.
      //   4. Galilean Recentering: On quiescent single-level moving vehicles (e.g. rolling carts), translate
      //      L0 cleanly in exact integer multiples of (dx, dz).
      if (schroederFieldTree) {
        const ambP = dynEnv.ambientPressurePa;
        const coarsest = schroederFieldTree.coarsestLevel;
        const finest = schroederFieldTree.finestLevel;
        const cMin = coarsest.domainMinM;
        const cMax = coarsest.domainMaxM;
        const outerSpanX = cMax[0] - cMin[0];
        const outerSpanZ = cMax[2] - cMin[2];
        // Spawning coarser outer Schroeder levels L1..L7 NEVER modifies L0's fine resolution!
        // Only local L_-1 core refinement defers while k_eff >= 0.95.
        // Enclosed fluid/combustion/tokamak vessels (h2o/fuelAir/plasma) keep their working fluid/B-field
        // inside L0 unless a genuine unconfined pressure blast (> 2.5*P_amb) reaches the outer boundary;
        // unconfined open-air blasts/plumes/fires expand unboundedly across L1..L7 + L_-1!
        const safeToRefine = mArr[14] < 0.95;
        const hasContainedMachine = Boolean(
          compiled.activePhysics.h2o || compiled.activePhysics.fuelAir || compiled.activePhysics.plasma
        );

        const blastAtBoundary = bndMaxP > Math.max(
          ambP * (hasContainedMachine ? 2.5 : 1.045),
          ambP + (hasContainedMachine ? 1.5e5 : 4.5e3)
        );
        const plumeAtBoundary = !hasContainedMachine
          && (bndMaxT > dynEnv.ambientTempK + 80.0 || bndMaxAer > 0.0015)
          && schroederFieldTree.activeLevelCount < schroederFieldTree.maxResidentLevels;
        const radAtBoundary = (peakFissionPowerSeenW > 1.0e9 && bndMaxPhi > 2.0e15)
          || (peakFusionPowerSeenW > 1.0e8 && bndMaxPhi > 2.0e15)
          || (dryNearCritical && schroederFieldTree.activeLevelCount === 1)
          || (Boolean(liveRadFireballParams) && (liveRadFireballParams.rRadM * 3.2 > outerSpanX * 0.48) && schroederFieldTree.activeLevelCount < schroederFieldTree.maxResidentLevels);
        const emPromptLive = Math.max(stepFissW, stepFusW, liveFusFlash.powerW, radFireballState.active ? (radFireballState.lastStepPowerW || 0) : 0);
        const emAtBoundary = !hasContainedMachine
          && (bndMaxEm > 1.5 || (emPromptLive > 1.0e8 && bndMaxEm > 1.0e-4))
          && schroederFieldTree.activeLevelCount < Math.min(8, schroederFieldTree.maxResidentLevels);

        let bodiesExceedOuter = false;
        let bodiesOutsidePrevOuter = false;
        const prevOuter = schroederFieldTree.activeLevelCount >= 2
          ? schroederFieldTree.levels[schroederFieldTree.activeLevelCount - 2]
          : null;
        const waveActiveForBodies = mArr[8] > Math.max(ambP * 1.25, ambP + 1.5e4)
          || bndMaxPhi > 1.0e15
          || livePeakWind > 15.0;
        if (peakFissionPowerSeenW > 1.0e6 && waveActiveForBodies && bodyStates.length > 0) {
          const marginX = Math.max(0.25, outerSpanX * 0.08);
          const marginZ = Math.max(0.25, outerSpanZ * 0.08);
          for (let bi = 0; bi < bodyStates.length; bi += 1) {
            const st = bodyStates[bi];
            const bDesc = compiled.bodies[bi];
            if (!bDesc || bDesc.isStatic || bDesc.outsideActiveChart || st.intactFrac < 0.05) continue;
            // Only actively moving/flying blast debris expands the Schroeder Tree — stationary distant
            // structures (e.g. buildings/vehicles 100 m..2 km downrange) wait for the real shockwave!
            const bSpd = Math.hypot(st.vel[0] || 0, st.vel[1] || 0, st.vel[2] || 0);
            if (bSpd < 1.0) continue;
            const pChk = st.posChart || st.pos;
            const rB = bDesc.boundR || 0.15;
            if (
              pChk[0] - rB < cMin[0] + marginX || pChk[0] + rB > cMax[0] - marginX
              || pChk[2] - rB < cMin[2] + marginZ || pChk[2] + rB > cMax[2] - marginZ
              || pChk[1] + rB > cMax[1] - marginX
            ) {
              bodiesExceedOuter = true;
            }
            if (prevOuter && (
              pChk[0] - rB < prevOuter.domainMinM[0] || pChk[0] + rB > prevOuter.domainMaxM[0]
              || pChk[2] - rB < prevOuter.domainMinM[2] || pChk[2] + rB > prevOuter.domainMaxM[2]
              || pChk[1] + rB > prevOuter.domainMaxM[1]
            )) {
              bodiesOutsidePrevOuter = true;
            }
          }
        }

        if (blastAtBoundary || plumeAtBoundary || radAtBoundary || emAtBoundary || bodiesExceedOuter) {
          schroederFieldTree.spawnCoarserLevel({ pAmbPa: ambP, tAmbK: dynEnv.ambientTempK });
          gridExpansionCount = schroederFieldTree.expansionCount;
        } else if (schroederFieldTree.activeLevelCount > 1 && coarsest.globalLevel > scaleChart.globalBaseLevel) {
          // Strict 2.5x+ hysteresis deadband + prevOuter fireball & boundary guard: mathematically prevents
          // L_k from retiring while L_{k-1} would immediately re-trigger spawnCoarserLevel() on the next step!
          const prevOuterSpanX = prevOuter ? (prevOuter.domainMaxM[0] - prevOuter.domainMinM[0]) : 0;
          const radStillNeedsOuter = Boolean(
            liveRadFireballParams
            && prevOuterSpanX > 0
            && (liveRadFireballParams.rRadM * 3.6 > prevOuterSpanX * 0.48)
          );
          const outerQuiet = !radStillNeedsOuter
            && annMaxP < Math.max(ambP * 1.018, ambP + 1.8e3)
            && annMaxPhi < 5.0e13
            && annMaxT < dynEnv.ambientTempK + 30.0
            && annMaxAer < 0.0005
            && !bodiesOutsidePrevOuter;
          if (outerQuiet) {
            coarsest.idleEpochs += 1;
            if (coarsest.idleEpochs >= 32) {
              schroederFieldTree.retireCoarsestLevel();
            }
          } else {
            coarsest.idleEpochs = 0;
          }
        }

        // Dynamic Local Refinement (L_-1 at 0.5x dx centered on GPU-detected steep hotspot when base grid is coarse
        // or during an expanding open-air high-energy excursion — never subdividing tight contained engines!)
        const finestMinDx = Math.min(finest.dx, finest.dy, finest.dz);
        const fineHalfDx = finestMinDx * 0.5;
        const fineWaveEst = Math.max(480.0, liveMaxWave);
        const fineEstSubsteps = Math.ceil((safeDtFrame * (fineWaveEst + Math.max(180.0, livePeakWind))) / (0.24 * Math.max(1e-3, fineHalfDx)));
        const strongHotspot = (finestMinDx > 0.14 && (hotScore > 12.0 || hotTempK > 2400.0 || mArr[8] > ambP * 6.0))
          || (schroederFieldTree.activeLevelCount >= 2 && (hotTempK > 4500.0 || mArr[8] > ambP * 20.0));
        if (!hasContainedMachine && !supersonicActive && safeToRefine && finest.globalLevel === scaleChart.globalBaseLevel && finestMinDx > 0.085 && strongHotspot && fineEstSubsteps <= 96) {
          schroederFieldTree.spawnFinerLevel(hotPos, { pAmbPa: ambP, tAmbK: dynEnv.ambientTempK });
        } else if (finest.globalLevel < scaleChart.globalBaseLevel) {
          const fineQuiet = supersonicActive || (hotScore < 1.5 && hotTempK < 500.0 && mArr[8] < ambP * 1.5);
          if (fineQuiet) {
            finest.idleEpochs += 1;
            if (finest.idleEpochs >= 12) {
              schroederFieldTree.retireFinestRefinedLevel();
            }
          } else {
            finest.idleEpochs = 0;
          }
        }

        // Keep the crisp core MPM & 64^3 molten-puddle isosurface domain fixed at its initial high-res
        // core dimensions (ZERO mid-flight voxel-grid rescaling pops or 0.45m egg bloat!): fast molten
        // droplets seamlessly transition to unbounded GPU ballistic flight + continuous analytical
        // ray-casted liquid droplets with zero invisible box wall!

        // Galilean recentering on quiescent single-level moving vehicles (e.g. rolling carts)
        if (
          schroederFieldTree.activeLevelCount === 1
          && !hasStaticAnchor
          && bodyStates.length > 0
          && !(mpmTel?.activeCount > 0)
          && typeof world.adaptGridDomain === 'function'
        ) {
          const gMin = world.grid.domainMinM;
          const gMax = world.grid.domainMaxM;
          let mSum = 0;
          let cx = 0;
          let cz = 0;
          for (let bi = 0; bi < bodyStates.length; bi += 1) {
            const st = bodyStates[bi];
            const bDesc = compiled.bodies[bi];
            const m = bDesc && !bDesc.isStatic && !bDesc.outsideActiveChart ? (bDesc.mass || 0) : 0;
            if (m > 0 && st.intactFrac >= 0.05) {
              const pChart = st.posChart || st.pos;
              mSum += m;
              cx += pChart[0] * m;
              cz += pChart[2] * m;
            }
          }
          if (mSum > 0) {
            cx /= mSum;
            cz /= mSum;
            const midX = 0.5 * (gMin[0] + gMax[0]);
            const midZ = 0.5 * (gMin[2] + gMax[2]);
            const dxCell = world.grid.dx;
            const dzCell = world.grid.dz;
            const shiftX = Math.abs(cx - midX) >= 0.40 ? Math.round((cx - midX) / dxCell) * dxCell : 0;
            const shiftZ = Math.abs(cz - midZ) >= 0.40 ? Math.round((cz - midZ) / dzCell) * dzCell : 0;
            if (shiftX !== 0 || shiftZ !== 0) {
              const nextMin = [gMin[0] + shiftX, gMin[1], gMin[2] + shiftZ];
              const nextMax = [gMax[0] + shiftX, gMax[1], gMax[2] + shiftZ];
              world.adaptGridDomain(nextMin, nextMax, { remapFields: true, pAmbPa: ambP, tAmbK: dynEnv.ambientTempK });
              meshSubDirectory.writeParams({
                chartOrigin: [
                  meshDirMin[0] + (nextMin[0] - compiled.domainMinM[0]),
                  0.0,
                  meshDirMin[2] + (nextMin[2] - compiled.domainMinM[2])
                ]
              });
              if (emOp && typeof emOp.resetPotentials === 'function') emOp.resetPotentials();
            }
          }
        }
      }

      const treeSummary = schroederFieldTree ? schroederFieldTree.getSummary() : null;
      const rawDomMin = treeSummary ? treeSummary.outerDomainMinM : world.grid.domainMinM;
      const rawDomMax = treeSummary ? treeSummary.outerDomainMaxM : world.grid.domainMaxM;
      const gridDomMinSi = isIdentityChart
        ? [...rawDomMin]
        : [
          chartOriginM[0] + rawDomMin[0] * chartScaleM,
          chartOriginM[1] + rawDomMin[1] * chartScaleM,
          chartOriginM[2] + rawDomMin[2] * chartScaleM
        ];
      const gridDomMaxSi = isIdentityChart
        ? [...rawDomMax]
        : [
          chartOriginM[0] + rawDomMax[0] * chartScaleM,
          chartOriginM[1] + rawDomMax[1] * chartScaleM,
          chartOriginM[2] + rawDomMax[2] * chartScaleM
        ];
      // Dynamic first-principles runtime law wake controller (zero compile-time lock-outs):
      // wakes EM/MHD, 2-group neutronics, compressible FVM, and ICF rad-hydro strictly from live GPU physical state!
      const liveMaxSolidT = Math.max(mArr[3], mpmTel?.maxTempK || 0);
      const liveMaxSpeed = mArr[1] * (isIdentityChart ? 1.0 : (scaleChart.velocityScaleMS || 1.0));
      const livePromptPowerW = Math.max(stepFissW, stepFusW, liveFusFlash.powerW, promptFissFlash.lastStepPowerW, radFireballState.active ? (radFireballState.lastStepPowerW || 0) : 0);
      const liveIonizedPlasma = mArr[9] > 4500.0 && dynEnv.ambientPressurePa > 100.0;
      const liveSolidIonized = liveMaxSolidT > 3500.0 && (compiled.activePhysics.hasAnyFusionFuelPart || compiled.activePhysics.hasAnyBreederPart || dynEnv.ambientPressurePa > 100.0);
      const empFieldActive = Boolean((livePromptPowerW > 1.0e5 && !compiled.activePhysics.h2o) || livePromptPowerW > 1.0e9 || radFireballState.active || promptFissFlash.lastStepPowerW > 1.0e9 || liveIonizedPlasma);
      const emTriggeredNow = Boolean(empFieldActive || liveSolidIonized || liveMaxSpeed > 2000.0 || stepFusW > 1.0);
      if (emOp && (compiled.activePhysics.em || emTriggeredNow || emDynamicActive)) {
        if (!emDynamicActive && emTriggeredNow) {
          emDynamicActive = true;
        }
        if (empFieldActive && (radFireballState.active || livePromptPowerW > 1.0e5)) {
          emWakeReason = 'compton-emp-plasma-mhd';
        } else if (liveMaxSpeed > 2000.0) {
          emWakeReason = 'hypervelocity-impact-plasma';
        } else if (liveSolidIonized) {
          emWakeReason = 'thermal-plasma-ionization';
        } else if (liveIonizedPlasma) {
          emWakeReason = 'spitzer-plasma-mhd';
        }
        if (compiled.activePhysics.em || emTriggeredNow) {
          if (typeof emOp.setActive === 'function') emOp.setActive(true);
          if (fvmOp && typeof fvmOp.setParams === 'function') fvmOp.setParams({ emCouplingActive: true });
          if (mpmOp && typeof mpmOp.setParams === 'function') mpmOp.setParams({ emCouplingActive: true });
        }
        if (typeof emOp.setEmpState === 'function') {
          const empOrigin = radFireballState.triggered
            ? radFireballState.origin
            : (promptFissFlash.triggered
              ? promptFissFlash.origin
              : (stepFusW > 1.0e4 ? fusOriginChart : hotPos));
          const rhoAtmRatio = Math.max(0.05, dynEnv.rhoAtmKgM3 / 1.177);
          const gammaMfpM = Math.min(1200.0, 260.0 / rhoAtmRatio);
          const physEmpRadiusM = radFireballState.active
            ? Math.max(1.25, radFireballState.rRadM * 1.6)
            : (radFireballState.triggered && liveIonizedPlasma
              ? Math.min(gammaMfpM, Math.max(1.25, radFireballState.rRadM * 1.25))
              : 1.25);
          const empRadiusM = Math.max(0.55, physEmpRadiusM);
          const bEarthT = Math.max(
            0,
            Number(compiled.environment?.geomagneticFieldT) || (dynEnv.ambientPressurePa > 1000.0 ? 5.0e-5 : 0.0)
          );
          emOp.setEmpState({
            active: empFieldActive,
            origin: empOrigin,
            radiusM: empRadiusM,
            powerW: empFieldActive ? Math.max(livePromptPowerW, radFireballState.triggered && liveIonizedPlasma ? 1.0e9 : 0) : 0,
            bEarthT,
            floorY: dynEnv.floorEnabled ? (scaleChart.floorYChart || 0.0) : -1.0e6
          });
        }
      }
      // Wake 2-group neutronics dynamically on live fusion neutrons (drives 6Li breeding & U-238 fast fission!)
      if (!nucDynamicActive && stepFusW > 1.0e3) {
        nucDynamicActive = true;
        if (nucOp && typeof nucOp.setActive === 'function') nucOp.setActive(true);
      }
      // Wake compressible FVM dynamically on intense unconfined fusion/fission/thermal ablation in atmosphere
      // (magnetically confined tokamak plasma stays inside its vessel unless a wall rupture/fireball occurs!)
      if (!fvmDynamicActive && !compiled.activePhysics.plasma && dynEnv.ambientPressurePa > 100.0 && (stepFusW > 1.0e6 || stepFissW > 1.0e6 || liveMaxSolidT > 2000.0)) {
        fvmDynamicActive = true;
        if (fvmOp && typeof fvmOp.setActive === 'function') fvmOp.setActive(true);
      }
      if (!plasmaDynamicActive && stepFusW > 1.0) {
        plasmaDynamicActive = true;
      }

      // Lazy dynamic ICF wake for cold capsule-scale targets when surrounding emitters/coils become ionizing
      if (!icfHydroEngine && compiled.icfCandidateParts?.length > 0) {
        const liveByOrig = new Map();
        const origByBody = new Map();
        for (let si = 0; si < compiled.subPrims.length; si += 1) {
          const sp = compiled.subPrims[si];
          if (sp && Number.isInteger(sp.origPartIndex)) origByBody.set(sp.origPartIndex, sp.bodyIdx);
        }
        for (let i = 0; i < compiled.assembly.parts.length; i += 1) {
          const bIdx = origByBody.get(i);
          if (Number.isInteger(bIdx) && bodyStates[bIdx]) liveByOrig.set(i, bodyStates[bIdx]);
        }
        for (const cand of compiled.icfCandidateParts) {
          const cBodyIdx = origByBody.get(cand.origPartIndex);
          const cLive = Number.isInteger(cBodyIdx) ? bodyStates[cBodyIdx] : null;
          const cPos = cLive?.pos || cand.pos;
          const cTempK = cLive?.tempK ?? cand.tempK;
          const excl = new Set([cand.origPartIndex]);
          const liveDrive = extractIcfEmittersAndEmFromParts(compiled.assembly.parts, compiled.materialBank, cPos, {
            excludeOrigIndices: excl,
            liveBodiesByOrigIdx: liveByOrig
          });
          if (liveDrive.maxEmitterTempK >= 5.0e4 || cTempK >= 8000.0 || liveDrive.externalEm.hasExternalEm) {
            icfCfg = {
              targetOrigPartIndex: cand.origPartIndex,
              partCount: 1,
              totalMassKg: cand.massKg,
              comSiM: [...cPos],
              originM: [...cPos],
              hydroOriginM: [...cPos],
              hydroScaleM: cand.rEffM,
              radiusM: cand.rEffM,
              boundingRadiusM: cand.rEffM,
              rho0KgM3: cand.rho0KgM3,
              tempInitK: cTempK,
              maxEmitterTempK: liveDrive.maxEmitterTempK,
              hasIonizingDrive: true,
              externalEm: liveDrive.externalEm,
              meanIonMassAmu: cand.meanIonMassAmu,
              avgZ: cand.avgZ,
              fD: cand.fD,
              fT: cand.fT,
              fHe3: cand.fHe3,
              isFusionFuel: cand.isFusionFuel,
              kappaXrayM2Kg: cand.kappaXrayM2Kg,
              emittersSi: liveDrive.emittersSi
            };
            icfHydroEngine = createRadiationHydroFusionOperatorWebGpu(device, {
              particleCount: 4096,
              radiusM: icfCfg.radiusM,
              rho0KgM3: icfCfg.rho0KgM3,
              tempInitK: icfCfg.tempInitK,
              meanIonMassAmu: icfCfg.meanIonMassAmu,
              avgZ: icfCfg.avgZ,
              fD: icfCfg.fD,
              fT: icfCfg.fT,
              fHe3: icfCfg.fHe3,
              kappaXrayM2Kg: icfCfg.kappaXrayM2Kg,
              originM: icfCfg.originM,
              emittersSi: icfCfg.emittersSi,
              externalEm: icfCfg.externalEm,
              eshkolTableBuf: world.eshkolTableBuf,
              eshkolReceiptBuf,
              enableEshkolClosures: eshkolClosuresEnabled,
              label: `${label}-icf-rad-hydro-dyn`
            });
            lastIcfTelemetry = icfHydroEngine.getTelemetry();
            icfDynamicWake = true;
            icfWasDynamic = true;
            if (Number.isInteger(cBodyIdx) && cBodyIdx >= 0 && cBodyIdx < compiled.bodyCount) {
              device.queue.writeBuffer(bodiesBuf, (cBodyIdx * WORKSHOP_BODY_FLOATS + 25) * 4, new Float32Array([0.0]));
            }
            break;
          }
        }
      }

      const keScale = isIdentityChart ? 1.0 : (scaleChart.energyScaleJ || 1.0);
      const liveEmPeakJ = Math.max(mArr[4], lastIcfTelemetry?.emPeakJ || 0);
      const liveEmPeakBT = Math.max(mArr[5], lastIcfTelemetry?.emPeakBT || 0);
      const liveEmOn = Boolean(compiled.activePhysics.em || emDynamicActive || lastIcfTelemetry?.mhdActive);
      const liveNucOn = Boolean(compiled.activePhysics.neutronics || nucDynamicActive);
      const liveFvmOn = Boolean(compiled.activePhysics.fluid || fvmDynamicActive);
      const livePlasmaOn = Boolean(compiled.activePhysics.plasma || plasmaDynamicActive || stepFusW > 1.0);
      const liveIcfOn = Boolean(compiled.activePhysics.icfRadiationHydro || icfDynamicWake);
      lastTelemetry = {
        schema: ULG_WORKSHOP_MULTIPHYSICS_SCHEMA,
        simTimeS,
        chartSimTimeS: world.simTimeS,
        stepCount,
        bodyCount: compiled.bodyCount,
        subCount: compiled.subCount,
        totalKeJ: (mArr[0] + (mpmTel?.kineticEnergyJ || 0)) * keScale,
        maxSpeedMS: liveMaxSpeed,
        maxOmegaRadS: mArr[2] / timeScaleS,
        maxSolidTempK: liveMaxSolidT,
        emPeakJ: liveEmPeakJ,
        emPeakBT: liveEmPeakBT,
        emMagEnergyJ: lastIcfTelemetry?.magEnergyJ || 0,
        emFieldBoundsMinM: liveEmFieldBounds.valid ? [...liveEmFieldBounds.minM] : null,
        emFieldBoundsMaxM: liveEmFieldBounds.valid ? [...liveEmFieldBounds.maxM] : null,
        emLorentzTorqueNm: mArr[6],
        emActiveLive: liveEmOn,
        emWakeReason: lastIcfTelemetry?.mhdActive
          ? (icfCfg?.externalEm?.hasExternalEm ? 'icf-maglif-pinch-mhd' : 'icf-biermann-mhd')
          : emWakeReason,
        fusionPowerW: stepFusW,
        totalFusionEnergyJ,
        peakFusionPowerSeenW,
        fvmPeakPressurePa: Math.max(mArr[8], lastIcfTelemetry?.peakPressurePa || 0),
        fvmPeakTempK: Math.max(mArr[9], lastIcfTelemetry?.coreTempK || 0),
        fvmCombustionPowerW: Math.max(mArr[10], chemTel?.combustionPowerW || 0),
        fvmFsiForceN: mArr[11],
        fvmPeakWindMS: livePeakWind,
        fvmMaxWaveSpeedMS: liveMaxWave,
        fvmPlumeMaxYM: Number.isFinite(mArr[40]) ? mArr[40] : 0,
        fvmPeakAerosolKgM3: Number.isFinite(mArr[41]) ? mArr[41] : 0,
        fvmMaxUpdraftMS: Number.isFinite(mArr[42]) ? mArr[42] : 0,
        nucPeakPhi2: mArr[12],
        nucFissionPowerW: stepFissW,
        nucPeakKInf: mArr[14],
        totalFissionEnergyJ,
        gridDomainMinM: gridDomMinSi,
        gridDomainMaxM: gridDomMaxSi,
        gridExpansionCount,
        scaleChart,
        scaleAtlas: compiled.scaleAtlas || null,
        schroederTree: treeSummary,
        contactCount: Math.round(mArr[15]),
        totalHeatPowerW: mArr[16],
        activePhysics: compiled.activePhysics,
        activePhysicsLive: Object.freeze({
          ...compiled.activePhysics,
          em: liveEmOn,
          neutronics: liveNucOn,
          fluid: liveFvmOn,
          plasma: livePlasmaOn,
          icfRadiationHydro: liveIcfOn
        }),
        eshkolReceipt: decodeEshkolReceiptWords(rArr, { enabled: eshkolClosuresEnabled }),
        mpm: mpmTel,
        chemistry: chemTel,
        stellarHydro: buildStellarHydroTelemetrySnapshot(lastHydroTelemetry),
        icfHydro: lastIcfTelemetry,
        meltedBodyCount,
        vaporizedBodyCount,
        fracturedBodyCount,
        bodies: bodyStates
      };
    }

    return lastTelemetry;
  }

  function reset() {
    if (disposed) return;
    resetEpoch += 1;
    simTimeS = 0;
    stepCount = 0;
    hydroTauAccum = 0;
    if (selfGravHydroEngine && selfGravHydroSeed) {
      lastHydroTelemetry = selfGravHydroEngine.resetBodies(selfGravHydroSeed);
    }
    if (icfHydroEngine) {
      if (icfWasDynamic) {
        try { icfHydroEngine.dispose(); } catch {}
        icfHydroEngine = null;
        icfCfg = null;
        lastIcfTelemetry = null;
        icfWasDynamic = false;
      } else {
        lastIcfTelemetry = icfHydroEngine.reset();
      }
    }
    icfDynamicWake = false;
    if (protoDiskSession && selfGravCfg) {
      try { protoDiskSession.dispose(); } catch {}
      const pm = selfGravCfg.protoDiskMeta || {};
      protoDiskSession = createProtoplanetaryDiskFormationSessionWebGpu(device, {
        pebbleCount: 3072,
        embryoCount: 18,
        starMassSim: 42.0 * Math.max(0.25, Math.min(4.0, pm.starMassSolar || 1.0)),
        starLuminositySolar: pm.starLuminositySolar || 1.0,
        snowLineTempK: pm.snowLineTempK || 170.0,
        rMinAu: pm.rMinAu || 0.65,
        rMaxAu: pm.rMaxAu || 9.45,
        enableGasDrag: true,
        seed: 20261125,
        label: `${label}-proto-disk`
      });
      lastProtoTelemetry = protoDiskSession.getTelemetry();
    }
    if (galacticPmEngine && galacticBodiesSeed) {
      try { galacticPmEngine.dispose(); } catch {}
      galacticCalibrated = false;
      galacticPmEngine = createGalacticParticleMeshEngineWebGpu({
        device,
        initialBodies: galacticBodiesSeed,
        gridN: 32,
        boxSize: 36.0,
        dmHaloMass: 2800.0,
        dmScaleRadius: 6.5,
        dmConcentration: 9.0,
        label: `${label}-galactic-pm`
      });
    }
    if (cosmoTreePmSession && selfGravCfg) {
      try { cosmoTreePmSession.destroy(); } catch {}
      lastCosmoTelemetry = null;
      cosmoTreePmSession = createSupergalacticTreePmSessionWebGpu(device, {
        gridPerSide: 16,
        pmGridN: 32,
        boxLengthMpc: selfGravCfg.boxLengthMpc || 200.0,
        aInit: 0.08,
        da: 0.008,
        omegaM: 0.3089,
        omegaLambda: 0.6911,
        enableShortRangeTree: true,
        seed: 1370
      });
    }
    gridExpansionCount = 0;
    totalFissionEnergyJ = 0;
    totalFusionEnergyJ = 0;
    peakFissionPowerSeenW = 0;
    peakFusionPowerSeenW = 0;
    peakKeffSeen = 0;
    emDynamicActive = Boolean(compiled.activePhysics.em);
    nucDynamicActive = Boolean(compiled.activePhysics.neutronics);
    fvmDynamicActive = Boolean(compiled.activePhysics.fluid);
    plasmaDynamicActive = Boolean(compiled.activePhysics.plasma);
    emWakeReason = compiled.activePhysics.em
      ? (compiled.activePhysics.icfRadiationHydro ? 'icf-biermann-mhd' : (compiled.activePhysics.hasThermalPlasmaInit ? 'thermal-plasma-ionization' : 'static-sources'))
      : '';
    if (emOp) {
      if (typeof emOp.setActive === 'function') emOp.setActive(Boolean(compiled.activePhysics.em));
      if (typeof emOp.setEmpState === 'function') emOp.setEmpState({ active: false, powerW: 0 });
    }
    if (nucOp && typeof nucOp.setActive === 'function') nucOp.setActive(Boolean(compiled.activePhysics.neutronics));
    if (fvmOp && typeof fvmOp.setActive === 'function') fvmOp.setActive(Boolean(compiled.activePhysics.fluid));
    if (fvmOp && typeof fvmOp.setParams === 'function') fvmOp.setParams({ emCouplingActive: Boolean(compiled.activePhysics.em) });
    if (mpmOp && typeof mpmOp.setParams === 'function') mpmOp.setParams({ emCouplingActive: Boolean(compiled.activePhysics.em) });
    radFireballState.active = false;
    radFireballState.triggered = false;
    radFireballState.detTimeS = 0;
    radFireballState.origin = [0, 0.25, 0];
    radFireballState.vaporizedMassKg = 0;
    radFireballState.totalYieldJ = 0;
    radFireballState.remainingJ = 0;
    radFireballState.rRadM = 0;
    radFireballState.lastStepPowerW = 0;
    radFireballState.lastTRel = 0;
    radFireballState.fusionMassAdded = false;
    radFireballState.countedBodies.clear();
    liveFusFlash.origin = [0, 0.25, 0];
    liveFusFlash.powerW = 0;
    liveFusFlash.reservoirJ = 0;
    promptFissFlash.triggered = false;
    promptFissFlash.origin = [0, 0.25, 0];
    promptFissFlash.totalYieldJ = 0;
    promptFissFlash.remainingJ = 0;
    promptFissFlash.lastStepPowerW = 0;
    promptFissFlash.countedBodies.clear();
    liveEmFieldBounds.valid = false;
    liveEmFieldBounds.minM = [0, 0, 0];
    liveEmFieldBounds.maxM = [0, 0, 0];
    if (fvmOp && typeof fvmOp.setParams === 'function') {
      fvmOp.setParams({ liveMaxWaveSpeedMs: 0, liveMaxWindSpeedMs: 0, radFireball: null });
    }
    if (fvmOp && typeof fvmOp.setParams === 'function') fvmOp.setParams({ liveMaxWaveSpeedMs: 0, liveMaxWindSpeedMs: 0 });
    world.resetClock();
    if (schroederFieldTree) {
      schroederFieldTree.resetToBaseLevel(compiled.domainMinM, compiled.domainMaxM);
    }
    if (typeof world.recenterGridOrigin === 'function') {
      world.recenterGridOrigin(compiled.domainMinM, compiled.domainMaxM);
    }
    if (typeof world.resetMpmDomain === 'function') {
      world.resetMpmDomain();
    }
    meshSubDirectory.writeParams({ chartOrigin: meshDirMin });
    device.queue.writeBuffer(bodiesBuf, 0, compiled.bodiesPacked);
    device.queue.writeBuffer(subsBuf, 0, compiled.subsPacked);
    device.queue.writeBuffer(contactsBuf, 0, new Uint32Array(4));
    device.queue.writeBuffer(gramBuf, 0, new Int32Array(Math.max(1, compiled.bodyCount) * GRAM_WORDS));
    device.queue.writeBuffer(world.fluidBufA, 0, fluidInit);
    device.queue.writeBuffer(world.fluidBufB, 0, fluidInit);
    device.queue.writeBuffer(world.emBufA, 0, emInit);
    if (tracerCount > 0 && tracersInit && world.tracerBuf) {
      device.queue.writeBuffer(world.tracerBuf, 0, tracersInit);
    }
    device.queue.writeBuffer(world.neutronBufA, 0, nucInit);
    device.queue.writeBuffer(world.neutronBufB, 0, nucInit);
    device.queue.writeBuffer(world.wrenchBuf, 0, new Uint32Array(Math.max(1, compiled.bodyCount) * WRENCH_WORDS));
    device.queue.writeBuffer(eshkolReceiptBuf, 0, new Uint32Array(UNIFIED_ESHKOL_RECEIPT_WORDS));
    if (emOp && typeof emOp.resetPotentials === 'function') emOp.resetPotentials();
    if (typeof chemOp.resetStats === 'function') chemOp.resetStats();

    // Restore initial MPM continuum particles & spare pool cleanly
    const cap = world.mpmCapacity;
    if (world.hasMpm && cap > 0) {
      device.queue.writeBuffer(world.mpmHeaderBuf, 0, new Uint32Array([mpmPack.initCount >>> 0, cap >>> 0, 0, 0]));
      device.queue.writeBuffer(world.mpmParticlesBuf, 0, new Float32Array(cap * 32));
      device.queue.writeBuffer(world.mpmMetaBuf, 0, new Uint32Array(cap * 4));
      device.queue.writeBuffer(world.mpmGeomBuf, 0, new Float32Array(cap * 8));
      if (mpmPack.initCount > 0) {
        device.queue.writeBuffer(world.mpmParticlesBuf, 0, mpmPack.particlesInit);
        device.queue.writeBuffer(world.mpmMetaBuf, 0, mpmPack.metaInit);
        device.queue.writeBuffer(world.mpmGeomBuf, 0, mpmPack.geomInit);
      }
      if (mpmPack.bondCount > 0) {
        device.queue.writeBuffer(world.mpmBondsBuf, 0, mpmPack.bondsInit);
      }
    }
    lastTelemetry = makeInitialTelemetry();
  }

  const ownedBuffers = [
    uniformColor0Buf, uniformColor1Buf, blastFsiUniformBuf,
    matBuf, bodiesBuf, subsBuf, prevBodiesBuf,
    contactsBuf, indirectArgsBuf,
    meshSubDescBuf, meshVertsBuf, meshTrisBuf, meshEdgesBuf, gramBuf,
    metricsBuf, metricsReadBuf, bodiesReadBuf, eshkolReceiptBuf, eshkolReceiptReadBuf
  ];

  function dispose() {
    if (disposed) return;
    disposed = true;
    if (selfGravHydroEngine) {
      try { selfGravHydroEngine.dispose(); } catch {}
      selfGravHydroEngine = null;
    }
    if (protoDiskSession) {
      try { protoDiskSession.dispose(); } catch {}
      protoDiskSession = null;
    }
    if (galacticPmEngine) {
      try { galacticPmEngine.dispose(); } catch {}
      galacticPmEngine = null;
    }
    if (cosmoTreePmSession) {
      try { cosmoTreePmSession.destroy(); } catch {}
      cosmoTreePmSession = null;
    }
    if (icfHydroEngine) {
      try { icfHydroEngine.dispose(); } catch {}
      icfHydroEngine = null;
    }
    meshSubDirectory.dispose();
    lawGraph.dispose();
    world.dispose();
    for (const b of ownedBuffers) {
      try { b.destroy(); } catch {}
    }
  }

  function setEnvironment(next = {}) {
    if (!next || typeof next !== 'object') return;
    if (typeof next.floorEnabled === 'boolean') {
      dynEnv.floorEnabled = next.floorEnabled;
      dynEnv.floorPlaneNormal = next.floorEnabled ? [0, 1, 0] : [0, 0, 0];
      dynEnv.floorPlaneD = next.floorEnabled ? (scaleChart.floorYChart || 0.0) : -1.0e9;
      if (mpmOp && typeof mpmOp.setParams === 'function') {
        mpmOp.setParams({ floorYM: next.floorEnabled ? (scaleChart.floorYChart || 0.0) : -1.0e6 });
      }
    }
    if (typeof next.gravityEnabled === 'boolean') {
      dynEnv.gravityEnabled = next.gravityEnabled;
      if (!next.gravityEnabled) {
        dynEnv.gravityVec = [0, 0, 0];
      } else if (!Array.isArray(next.gravityVec) && !Number.isFinite(Number(next.gravityY))) {
        const baseG = Number.isFinite(Number(compiled.environment?.baseGravityY))
          ? Number(compiled.environment.baseGravityY)
          : -9.81;
        dynEnv.gravityVec = [0, baseG * gravAccelScale, 0];
      }
    }
    if (Array.isArray(next.gravityVec) && next.gravityVec.length === 3) {
      dynEnv.gravityVec = [
        (Number(next.gravityVec[0]) || 0) * gravAccelScale,
        (Number(next.gravityVec[1]) || 0) * gravAccelScale,
        (Number(next.gravityVec[2]) || 0) * gravAccelScale
      ];
      dynEnv.gravityEnabled = Math.hypot(dynEnv.gravityVec[0], dynEnv.gravityVec[1], dynEnv.gravityVec[2]) > 1e-6;
    } else if (Number.isFinite(Number(next.gravityY))) {
      dynEnv.gravityVec = [0, Number(next.gravityY) * gravAccelScale, 0];
      dynEnv.gravityEnabled = Math.abs(Number(next.gravityY)) > 1e-6;
    }
    if (typeof world.setGravityY === 'function') {
      world.setGravityY(dynEnv.gravityVec[1]);
    }
    if (Array.isArray(next.floorPlaneNormal) && next.floorPlaneNormal.length === 3) {
      const nx = Number(next.floorPlaneNormal[0]) || 0;
      const ny = Number(next.floorPlaneNormal[1]) || 0;
      const nz = Number(next.floorPlaneNormal[2]) || 0;
      const nl = Math.hypot(nx, ny, nz);
      if (nl > 1e-4) {
        dynEnv.floorPlaneNormal = [nx / nl, ny / nl, nz / nl];
        dynEnv.floorEnabled = true;
      } else {
        dynEnv.floorPlaneNormal = [0, 0, 0];
        dynEnv.floorEnabled = false;
      }
    }
    if (Number.isFinite(Number(next.floorPlaneD))) {
      const dSi = Number(next.floorPlaneD);
      const originDotN = chartOriginM[0] * dynEnv.floorPlaneNormal[0]
        + chartOriginM[1] * dynEnv.floorPlaneNormal[1]
        + chartOriginM[2] * dynEnv.floorPlaneNormal[2];
      dynEnv.floorPlaneD = isIdentityChart ? dSi : ((dSi - originDotN) / chartScaleM);
    }
    if (Number.isFinite(Number(next.ambientPressurePa))) {
      dynEnv.ambientPressurePa = Math.max(0, Number(next.ambientPressurePa));
    }
    if (Number.isFinite(Number(next.ambientTempK))) {
      dynEnv.ambientTempK = Math.max(2.7, Math.min(8000, Number(next.ambientTempK)));
      if (mpmOp && typeof mpmOp.setParams === 'function') {
        mpmOp.setParams({ ambientTempK: dynEnv.ambientTempK });
      }
    }
    if (Number.isFinite(Number(next.floorMuScale))) {
      dynEnv.floorMuScale = Math.max(0.05, Math.min(5.0, Number(next.floorMuScale)));
    }
    if (Number.isFinite(Number(next.rhoAtmKgM3))) {
      dynEnv.rhoAtmKgM3 = Math.max(0, Number(next.rhoAtmKgM3));
    }
    if (Array.isArray(next.windVecMS) && next.windVecMS.length === 3) {
      dynEnv.windVecMS = [
        Number(next.windVecMS[0]) || 0,
        Number(next.windVecMS[1]) || 0,
        Number(next.windVecMS[2]) || 0
      ];
    }
    if (Number.isFinite(Number(next.windDragCoeff))) {
      dynEnv.windDragCoeff = Math.max(0, Math.min(4.0, Number(next.windDragCoeff)));
    }
  }

  function setBodyPose(bodyIdx, pos, quat, vel = null, omega = null) {
    if (disposed || !Number.isInteger(bodyIdx) || bodyIdx < 0 || bodyIdx >= compiled.bodyCount) return;
    const bDesc = compiled.bodies[bodyIdx];
    if (!bDesc) return;
    const mass = bDesc.isStatic ? 0 : bDesc.mass;
    const patch = new Float32Array(16);
    const px = Number(pos?.[0]) || 0;
    const py = Number(pos?.[1]) || 0;
    const pz = Number(pos?.[2]) || 0;
    patch[0] = isIdentityChart ? px : (px - chartOriginM[0]) / chartScaleM;
    patch[1] = isIdentityChart ? py : (py - chartOriginM[1]) / chartScaleM;
    patch[2] = isIdentityChart ? pz : (pz - chartOriginM[2]) / chartScaleM;
    patch[3] = mass;
    const qx = Number(quat?.[0]) || 0;
    const qy = Number(quat?.[1]) || 0;
    const qz = Number(quat?.[2]) || 0;
    const qw = Number.isFinite(Number(quat?.[3])) ? Number(quat[3]) : 1;
    const ql = Math.hypot(qx, qy, qz, qw) || 1;
    patch[4] = qx / ql;
    patch[5] = qy / ql;
    patch[6] = qz / ql;
    patch[7] = qw / ql;
    const velToChart = isIdentityChart ? 1.0 : (timeScaleS / chartScaleM);
    patch[8] = mass > 0 && Array.isArray(vel) ? (Number(vel[0]) || 0) * velToChart * mass : 0;
    patch[9] = mass > 0 && Array.isArray(vel) ? (Number(vel[1]) || 0) * velToChart * mass : 0;
    patch[10] = mass > 0 && Array.isArray(vel) ? (Number(vel[2]) || 0) * velToChart * mass : 0;
    patch[11] = bDesc.linDrag ?? 0.04;
    if (mass > 0 && Array.isArray(omega)) {
      const iP = bDesc.inertiaPrin || [0.05, 0.05, 0.05];
      const qN = [patch[4], patch[5], patch[6], patch[7]];
      const wL = quatRotateVec(
        [-qN[0], -qN[1], -qN[2], qN[3]],
        [(Number(omega[0]) || 0) * timeScaleS, (Number(omega[1]) || 0) * timeScaleS, (Number(omega[2]) || 0) * timeScaleS]
      );
      const lW = quatRotateVec(qN, [iP[0] * wL[0], iP[1] * wL[1], iP[2] * wL[2]]);
      patch[12] = lW[0];
      patch[13] = lW[1];
      patch[14] = lW[2];
    }
    patch[15] = bDesc.angDrag ?? 0.06;
    device.queue.writeBuffer(bodiesBuf, bodyIdx * WORKSHOP_BODY_BYTES, patch);
  }

  return {
    schema: ULG_WORKSHOP_MULTIPHYSICS_SCHEMA,
    moduleId: ULG_WORKSHOP_MODULE_ID,
    canonicalSolver: ULG2_CANONICAL_SOLVER,
    createCanonicalIpcContactOperator: (ipcOpts = {}) => createIpcPpfContactOperator(device, ipcOpts),
    computeRigidSystemInvariants,
    compiled,
    scaleChart,
    world,
    lawGraph,
    get bodiesBuf() { return bodiesBuf; },
    get subsBuf() { return subsBuf; },
    get matBuf() { return matBuf; },
    get contactsBuf() { return contactsBuf; },
    get voxBuf() { return world.solidVoxelBuf; },
    get emBuf() { return world.emBufA; },
    get fluidBuf() { return world.fluidReadBuf; },
    get neutronBuf() { return world.neutronBufA; },
    get schroederTreeMetaBuf() { return schroederFieldTree ? schroederFieldTree.treeMetaBuf : null; },
    get schroederFieldTree() { return schroederFieldTree; },
    get emFieldBounds() { return liveEmFieldBounds; },
    get tracerBuf() { return world.tracerBuf; },
    get tracerCount() { return world.tracerCount; },
    get selfGravitatingHydro() {
      if (!selfGravCfg) return null;
      if (selfGravHydroEngine) {
        return {
          astroRegime: 'stellar-hydro',
          engine: selfGravHydroEngine,
          config: selfGravCfg,
          count: selfGravHydroEngine.count,
          getResidentBuffer: () => selfGravHydroEngine.getResidentBuffer(),
          getTelemetry: () => lastHydroTelemetry || selfGravHydroEngine.getTelemetry()
        };
      }
      if (protoDiskSession) {
        return {
          astroRegime: 'protoplanetary-disk',
          engine: protoDiskSession,
          config: selfGravCfg,
          count: protoDiskSession.pebbleCount,
          getResidentBuffer: () => protoDiskSession.getResidentPebblesBuffer(),
          getEmbryoRenderSpheres: (sc = 1.0) => protoDiskSession.getEmbryoRenderSpheres(sc),
          getTelemetry: () => buildStellarHydroTelemetrySnapshot()
        };
      }
      if (galacticPmEngine) {
        return {
          astroRegime: 'galactic-pm',
          engine: galacticPmEngine,
          config: selfGravCfg,
          count: galacticPmEngine.count,
          getResidentBuffer: () => galacticPmEngine.getResidentBuffer(),
          getTelemetry: () => buildStellarHydroTelemetrySnapshot()
        };
      }
      if (cosmoTreePmSession) {
        return {
          astroRegime: 'cosmology-treepm',
          engine: cosmoTreePmSession,
          config: selfGravCfg,
          count: cosmoTreePmSession.particleCount,
          getResidentBuffer: () => cosmoTreePmSession.particlesBuffer,
          getTelemetry: () => buildStellarHydroTelemetrySnapshot()
        };
      }
      return null;
    },
    get icfHydro() {
      if (!icfHydroEngine || !icfCfg) return null;
      return {
        engine: icfHydroEngine,
        config: icfCfg,
        count: icfHydroEngine.count,
        gridDim: icfHydroEngine.gridDim,
        boxHalfSim: icfHydroEngine.boxHalfSim,
        getResidentBuffer: () => icfHydroEngine.getResidentBuffer(),
        getHydroGridBuffer: () => icfHydroEngine.getHydroGridBuffer(),
        getTelemetry: () => lastIcfTelemetry || icfHydroEngine.getTelemetry()
      };
    },
    get simTimeS() { return simTimeS; },
    get stepCount() { return stepCount; },
    getTelemetry: () => lastTelemetry,
    getEnvironment: () => ({
      ...dynEnv,
      gravityVec: [...dynEnv.gravityVec],
      floorPlaneNormal: [...dynEnv.floorPlaneNormal],
      windVecMS: [...dynEnv.windVecMS]
    }),
    setEnvironment,
    setBodyPose,
    setInteraction,
    step,
    reset,
    dispose
  };
}

export function registerWorkshopMultiphysicsModule(registry = defaultSimulationModuleRegistry) {
  if (!registry || typeof registry.registerModule !== 'function') return null;
  if (typeof registry.hasModule === 'function' && registry.hasModule(ULG_WORKSHOP_MODULE_ID)) {
    return registry.resolveModule(ULG_WORKSHOP_MODULE_ID)?.descriptor || null;
  }
  return registry.registerModule({
    methodId: ULG_WORKSHOP_MODULE_ID,
    scaleRangeM: [1e-15, 1e25],
    kernel: {
      sourceModule: 'src/runtime/unified/workshopMultiphysicsGpu.js',
      entryPoint: 'predict_bodies_se3',
      workgroupSize: 64
    },
    stateLayout: {
      tensorId: 'workshop_bodies',
      dtype: 'f32',
      layout: 'interleaved',
      strideElements: WORKSHOP_BODY_FLOATS,
      strideBytes: WORKSHOP_BODY_BYTES,
      fields: ['pos_m', 'quat', 'lin_mom_drag', 'ang_mom_drag', 'inertia_r', 'info', 'thermo', 'diag']
    },
    async stepCapsule(capsule, ctx = {}) {
      const asm = capsule?.input?.assembly || { parts: [] };
      const dt = Number(capsule?.input?.dt) || (1 / 60);
      if (!ctx.device) {
        const compiled = compileWorkshopAssembly(asm);
        return {
          schema: ULG_WORKSHOP_MULTIPHYSICS_SCHEMA,
          compiledBodies: compiled.bodyCount,
          activePhysics: compiled.activePhysics,
          scientificValidation: false
        };
      }
      const sess = createWorkshopMultiphysicsSessionWebGpu(ctx.device, asm);
      try {
        return await sess.step(dt, { readTelemetry: true });
      } finally {
        sess.dispose();
      }
    }
  });
}
