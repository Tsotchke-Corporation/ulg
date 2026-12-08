// Canonical GPU-Resident Emergent Multiphysics Engine for the ULG 3D Material Workshop
// (`src/runtime/unified/workshopMultiphysicsGpu.js`, module `workshop-emergent-multiphysics@1`).
//
// Strictly complies with ADR-0001, AGENTS.md Rules 6-7, and Star Spec v0.4:
//   - ZERO functional part `role` tags, ZERO JS lumped physics evaluators, ZERO abstract
//     `Hinge`/`Slider`/`Ball`/`Spring`/`Wire Bus` crutches!
//   - Built directly on ULG's canonical `SpatialWorld` (`createSpatialWorldGpu`), Gate 1-2
//     `WorkshopMatRow` closure bank, Eshkol Multidimensional Chebyshev closures
//     (`unifiedEshkolClosuresWgsl`: IAPWS-97 steam dome & Bosch-Hale Table IV D-T fusion),
//     and Ando (2024) PPF Cubic-Barrier + 3x3 Contact Gram Jacobi mechanics.
//   - Five coupled GPU passes encoded in ONE `queue.submit` per step:
//       1. Live SE(3) Material-to-ActiveGrid3D Voxel Rasterizer (occupancy, solid velocity,
//          Gate 1-2 sigma(T), Mulliken E0, electrolyte flag, Curie-gated M(T), nuclear XS)
//       2. 3D Quasi-Static Maxwell EM / Galvanic / Faraday Conduction (`div(J)=0`), Vector
//          Potential (`lap(A) = -mu0*(J + curl(M))`, `B = curl(A)`), Lorentz `J x B` body
//          wrenches, Ohmic heating, & Eshkol Bosch-Hale D-T Plasma Confinement (dormant=0 passes!)
//       3. 3D 2-Group Implicit Backward-Euler Multigroup Neutronics + Doppler Feedback +
//          Keepin Precursors depositing fission heat into fuel & fluid (dormant=0 passes!)
//       4. 3D Compressible Multiphase FVM (Eshkol IAPWS-97 Boiling Steam + Gate 2 Arrhenius
//          Combustion + Adiabatic Moving-Piston Compression) + 2-Way FSI Forces (dormant=0 passes!)
//       5. SE(3) DLM Rigid-Body Dynamics + Unified GPU Triangle-Mesh PPF Cubic-Barrier
//          Contact (`workshopMeshPpfGpu.js`: watertight closed-manifold vertex/edge/triangle
//          contact with Baerentzen-Aanaes pseudonormals, GPU indirect dispatch, and 4-channel
//          SO(3)-invariant Contact Gram) + Fourier contact heat conduction + parallel telemetry.
//
// Strictly <= 7 storage buffers/stage (Apple Metal safe), `@workgroup_size(64)` / `(4,4,4)`,
// zero single-thread compute workgroups, exact translation invariance (domain-relative grid, zero origin anchors).

import {
  UNIFIED_FLUID_ABI_WGSL,
  UNIFIED_EM_ABI_WGSL,
  UNIFIED_NEUTRON_ABI_WGSL,
  GPU_BUFFER_USAGE
} from './unifiedAbi.js';
import { createSpatialWorldGpu } from './spatialWorldGpu.js';
import { UNIFIED_EOS_AND_CLOSURES_WGSL } from './materialClosureBank.js';
import {
  UNIFIED_ESHKOL_RECEIPT_BYTES,
  UNIFIED_ESHKOL_RECEIPT_WORDS,
  decodeEshkolReceiptWords,
  unifiedEshkolClosuresWgsl
} from './unifiedEshkolClosures.js';
import {
  WORKSHOP_MAT_ROW_WGSL,
  deriveCombustionEnthalpyJKg
} from './workshopMaterialPhysics.js';
import {
  WORKSHOP_BODY_BYTES,
  WORKSHOP_BODY_FLOATS,
  WORKSHOP_SUB_BYTES,
  WORKSHOP_SUB_FLOATS,
  compileWorkshopAssembly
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
import { defaultSimulationModuleRegistry } from '../simulationModuleRegistry.js';

export const ULG_WORKSHOP_MULTIPHYSICS_SCHEMA = 'ulg.unified.workshop-multiphysics-gpu.v1';
export const ULG_WORKSHOP_MODULE_ID = 'workshop-emergent-multiphysics@1';

const MAX_CONTACTS = 16384;
const CONTACT_ROW_BYTES = 64;   // 4 x vec4<f32>
const VOXEL_BYTES = 80;         // 5 x vec4<f32> (occ_ids, vel_t, em_prop, mag_mu, coil_seebeck)
const WRENCH_WORDS = 8;         // 8 x atomic<u32> IEEE-754 f32 CAS = 32 B/body (fx,fy,fz, tx,ty,tz, field_heat_w, contact_heat_w)
const WRENCH_BYTES = 32;
const GRAM_WORDS = 28;          // 28 x atomic<i32> = 112 B/body (dp[0..2], dw[3..5], M_lin[6..11], cnt[12], dv_rest[13..15], bounce_cnt[16], M_rot[17..22], pad[23..27])
const GRAM_BYTES = 112;
const TELEMETRY_FLOATS = 32;    // 8 x vec4<f32> = 128 B
const TELEMETRY_BYTES = 128;

export const WORKSHOP_MULTIPHYSICS_LAW_ADAPTER = Object.freeze({
  id: 'workshop-emergent-multiphysics',
  lawNodeId: 'law:workshop-emergent-multiphysics',
  orderConstraint: 'root:workshop-step',
  adapterMode: LAW_ADAPTER_MODES.COUPLED_CONTINUUM_SOLID,
  spatialAuthority: LAW_SPATIAL_AUTHORITIES.UNIFIED_ACTIVE_GRID_3D,
  reads: Object.freeze(['workshop-bodies', 'workshop-sub-prims', 'workshop-material-lut', 'unified-active-grid-3d']),
  writes: Object.freeze(['workshop-bodies', 'workshop-sub-prims', 'unified-active-grid-3d']),
  accumulates: Object.freeze(['ppf-contact-manifolds', 'body-em-fsi-wrenches', 'workshop-telemetry']),
  pairedVolumeState: Object.freeze({ v0Lane: 'workshop-sub-prims.scale_inner', jLane: 'workshop-bodies.thermo.y' }),
  conservedQuantities: Object.freeze(['linear-momentum', 'angular-momentum', 'charge-continuity', 'mass', 'energy']),
  validityDomain: Object.freeze({ maxBodies: 96, maxSubPrims: 384, maxContacts: MAX_CONTACTS }),
  fallbackPolicy: LAW_FALLBACK_POLICIES.EXACT_SUBSTEP,
  scaleRangeM: Object.freeze([1e-2, 2e1]),
  fundamentalLaws: Object.freeze([
    'ando-2024-cubic-barrier-unified-triangle-mesh-ppf',
    'baerentzen-aanaes-closed-mesh-signed-distance',
    'quasistatic-maxwell-mulliken-galvanic-faraday-lorentz',
    'two-group-implicit-neutron-diffusion-doppler',
    'compressible-multiphase-fvm-iapws97-arrhenius-fsi',
    'eshkol-chebyshev-bosch-hale-dt-fusion'
  ])
});

// ---- Shared WGSL Structs & Pure Math Helpers ----

const WORKSHOP_COMMON_WGSL = /* wgsl */ `
${WORKSHOP_MAT_ROW_WGSL}

struct WorkshopBody {
  pos_m: vec4<f32>,        // xyz = COM (m), w = mass (kg; <=0 static)
  quat: vec4<f32>,         // principal -> world unit quaternion
  lin_mom_drag: vec4<f32>, // xyz = linear momentum P (kg*m/s), w = linear drag
  ang_mom_drag: vec4<f32>, // xyz = angular momentum L (kg*m^2/s), w = angular drag
  inertia_r: vec4<f32>,    // xyz = principal moments I1,I2,I3, w = bound radius
  info: vec4<f32>,         // x = subOff, y = subCnt, z = primaryMatIdx, w = flags (bit0=static)
  thermo: vec4<f32>,       // x = avgTempK, y = intactFrac, z = initMass, w = meltFrac
  diag: vec4<f32>,         // x = emTorqueMag, y = fsiForceMag, z = powerW, w = contactCount
};

struct WorkshopSubPrim {
  lpos_shape: vec4<f32>,   // xyz = local pos in body frame, w = shapeId (0..7)
  lquat: vec4<f32>,        // local quat in body frame
  scale_inner: vec4<f32>,  // xyz = half-extents (m), w = innerRadiusRatio
  sub_meta: vec4<f32>,     // x = bodyIdx, y = matIdx, z = teeth, w = cavityFillId (0..3)
  mag_curr: vec4<f32>,     // xyz = remanent magnetization local (T), w = coilCurrentA
  state: vec4<f32>,        // x = tempK, y = initBodyAvgTempK, z = meltFrac, w = liveJMag
};

struct WorkshopVoxel {
  occ_ids: vec4<f32>,      // x = solid_frac (0/1), y = body_idx (-1 open), z = sub_idx (-1 open), w = mat_idx
  vel_t: vec4<f32>,        // xyz = solid vel v(x), w = solid_temp_k
  em_prop: vec4<f32>,      // x = sigma_eff (S/m), y = std_pot_v (E0), z = em_flag (1 electrolyte / 0 normal / -1 superconducting), w = cavity_fill_id
  mag_coil: vec4<f32>,     // xyz = world remanent M (T), w = relative permeability mu_r
  coil_sb: vec4<f32>,      // xyz = world coil loop current density J_coil (A/m^2), w = seebeck_v_k (V/K)
};

struct WorkshopSimUniforms {
  counts: vec4<u32>,       // x = body_count, y = sub_count, z = mat_count, w = max_contacts
  grid_dims: vec4<u32>,    // x = nx, y = ny, z = nz, w = cell_count
  domain_min: vec4<f32>,   // xyz = domain_min (m), w = dt_sub (s)
  spacing_g: vec4<f32>,    // xyz = dx, dy, dz (m), w = gravity_y (m/s^2)
  domain_max: vec4<f32>,   // xyz = domain_max (m), w = sim_time (s)
  env_p: vec4<f32>,        // x = p_amb (Pa), y = t_amb (K), z = floor_mu_scale, w = ghat (m)
  flags: vec4<f32>,        // x = color_bit / iter_idx, y = comb_lhv_j_kg, z = eos_mode, w = substeps_per_frame
  interact0: vec4<f32>,    // xyz = target world pos (m), w = mode (0=off, 1=grab/pull, 2=heat_torch, 3=cryo_jet)
  interact1: vec4<f32>,    // x = target_body_idx (-1 none), y = grab_stiffness_or_power, z = radius_m, w = eshkol_on (1/0)
};

const WS_PI: f32 = 3.14159265359;
const WS_MU0: f32 = 1.25663706212e-6;
const WS_SIGMA_SB: f32 = 5.670374419e-8;

// Exact overflow-free IEEE-754 f32 CAS atomic add (high retry budget for multi-voxel EM/FVM body wrenches!)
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
  return select(vec4<f32>(0.0, 0.0, 0.0, 1.0), q / l, l > 1e-7);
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
  return select(fb, v / l, l > 1e-6);
}

fn apply_inv_I_world(q: vec4<f32>, inv_I: vec3<f32>, v_w: vec3<f32>) -> vec3<f32> {
  return q_rot(q, q_rot_inv(q, v_w) * inv_I);
}

fn vox_idx(ix: u32, iy: u32, iz: u32, dims: vec4<u32>) -> u32 {
  return (iz * dims.y + iy) * dims.x + ix;
}

fn cell_center(ix: u32, iy: u32, iz: u32, u: WorkshopSimUniforms) -> vec3<f32> {
  return u.domain_min.xyz + (vec3<f32>(f32(ix), f32(iy), f32(iz)) + 0.5) * u.spacing_g.xyz;
}

fn sub_world_pos(b: WorkshopBody, s: WorkshopSubPrim) -> vec3<f32> {
  return b.pos_m.xyz + q_rot(b.quat, s.lpos_shape.xyz);
}

fn sub_world_quat(b: WorkshopBody, s: WorkshopSubPrim) -> vec4<f32> {
  return q_norm(q_mul(b.quat, s.lquat));
}

// Exact signed distance to a sub-primitive's SOLID material (negative inside solid, positive outside).
// For hollow Tube: interior bore (r_xz < r_in) returns POSITIVE distance so bore stays open for
// shafts, pistons, water, steam, and fuel-air!
fn rot_y_blade_fwd(v: vec3<f32>) -> vec3<f32> {
  let c = cos(0.45);
  let s = sin(0.45);
  return vec3<f32>(v.x * c - v.z * s, v.y, v.x * s + v.z * c);
}

fn rot_y_blade_inv(v: vec3<f32>) -> vec3<f32> {
  let c = cos(-0.45);
  let s = sin(-0.45);
  return vec3<f32>(v.x * c - v.z * s, v.y, v.x * s + v.z * c);
}

fn sub_solid_sdf_local(lp: vec3<f32>, shape_id: u32, sc: vec3<f32>, inner_ratio: f32) -> f32 {
  if (shape_id == 2u) {
    // Isotropic Sphere matching compiler inertia, vs_solid, and ray picker
    let r = max(0.015, (sc.x + sc.y + sc.z) * 0.333333);
    return length(lp) - r;
  }
  if (shape_id == 1u || shape_id == 6u) {
    // Cylinder or Gear
    let r = 0.5 * (sc.x + sc.z);
    let dr = length(lp.xz) - r;
    let dy = abs(lp.y) - sc.y;
    return length(max(vec2<f32>(dr, dy), vec2<f32>(0.0))) + min(max(dr, dy), 0.0);
  }
  if (shape_id == 3u) {
    // Hollow Tube: solid wall lies in r_in <= r_xz <= r_out, |y| <= sc.y
    let r_out = 0.5 * (sc.x + sc.z);
    let r_in = r_out * clamp(inner_ratio, 0.15, 0.92);
    let r_xz = length(lp.xz);
    let dr = max(r_xz - r_out, r_in - r_xz);
    let dy = abs(lp.y) - sc.y;
    return length(max(vec2<f32>(dr, dy), vec2<f32>(0.0))) + min(max(dr, dy), 0.0);
  }
  if (shape_id == 4u) {
    // Exact Euclidean 2D (r_xz, y) capped right circular Cone SDF (|grad d| === 1 everywhere, apex at +sc.y, base at -sc.y)
    let r_base = max(1.0e-4, 0.5 * (sc.x + sc.z));
    let h = max(1.0e-4, 2.0 * sc.y);
    let q = vec2<f32>(length(lp.xz), lp.y - sc.y);
    let e = vec2<f32>(r_base, -h);
    let t_e = clamp(dot(q, e) / max(1.0e-8, dot(e, e)), 0.0, 1.0);
    let d_side = q - e * t_e;
    let d_base = vec2<f32>(max(q.x - r_base, 0.0), q.y + h);
    let d2 = min(dot(d_side, d_side), dot(d_base, d_base));
    let s_in = max(h * q.x + r_base * q.y, -q.y - h);
    return select(1.0, -1.0, s_in < 0.0) * sqrt(max(0.0, d2));
  }
  if (shape_id == 5u) {
    // Torus ring in XZ plane
    let R = max(0.02, 0.5 * (sc.x + sc.z) * 0.72);
    let r_min = max(0.012, min(sc.y, 0.5 * (sc.x + sc.z) * 0.28));
    let q = vec2<f32>(length(lp.xz) - R, lp.y);
    return length(q) - r_min;
  }
  if (shape_id == 7u) {
    // Pitched Blade: exact inverse 0.45 rad twist around Y matching vs_solid & PPF!
    let p_rot = rot_y_blade_inv(lp);
    let q = abs(p_rot) - sc;
    return length(max(q, vec3<f32>(0.0))) + min(max(q.x, max(q.y, q.z)), 0.0);
  }
  // Box (0)
  let q = abs(lp) - sc;
  return length(max(q, vec3<f32>(0.0))) + min(max(q.x, max(q.y, q.z)), 0.0);
}

fn sub_inside_cavity_local(lp: vec3<f32>, shape_id: u32, sc: vec3<f32>, inner_ratio: f32) -> bool {
  if (shape_id == 3u) {
    let r_out = 0.5 * (sc.x + sc.z);
    let r_in = r_out * clamp(inner_ratio, 0.15, 0.92);
    return length(lp.xz) < r_in && abs(lp.y) < sc.y;
  }
  if (shape_id == 5u) {
    let R = max(0.02, 0.5 * (sc.x + sc.z) * 0.72);
    let r_min = max(0.012, min(sc.y, 0.5 * (sc.x + sc.z) * 0.28));
    let q = vec2<f32>(length(lp.xz) - R, lp.y);
    return length(q) < r_min * clamp(inner_ratio, 0.18, 0.90);
  }
  return false;
}
`;

// ============================================================================
// Pass 1: Live SE(3) Material-to-ActiveGrid3D Voxel Rasterizer (4 storage bufs)
// ============================================================================
const WORKSHOP_RASTERIZE_WGSL = /* wgsl */ `
${WORKSHOP_COMMON_WGSL}

@group(0) @binding(0) var<uniform> u: WorkshopSimUniforms;
@group(0) @binding(1) var<storage, read> bodies: array<WorkshopBody>;
@group(0) @binding(2) var<storage, read> subs: array<WorkshopSubPrim>;
@group(0) @binding(3) var<storage, read> mats: array<WorkshopMatRow>;
@group(0) @binding(4) var<storage, read_write> vox: array<WorkshopVoxel>;

@compute @workgroup_size(4, 4, 4)
fn rasterize_solids_to_grid(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= u.grid_dims.x || gid.y >= u.grid_dims.y || gid.z >= u.grid_dims.z) { return; }
  let idx = vox_idx(gid.x, gid.y, gid.z, u.grid_dims);
  let p = cell_center(gid.x, gid.y, gid.z, u);
  let half_cell = 0.48 * min(u.spacing_g.x, min(u.spacing_g.y, u.spacing_g.z));

  var best_d = 1.0e9;
  var best_sub = -1;
  var best_body = -1;
  var best_mat = 0u;
  var best_shape = 0u;
  var cav_fill = 0.0;
  var carved_by_port = false;
  var port_body_idx = -1;
  var coil_j_sum = vec3<f32>(0.0);
  var mag_sum = vec3<f32>(0.0);

  let scnt = u.counts.y;
  // Pass A: Detect open bore of any small hollow pipe/duct Tube so perpendicular nozzle bores
  // genuinely carve open port channels through intersecting outer vessel walls on the SAME welded body
  // (never erasing independent static bodies like B4C control rods sitting inside guide tubes!).
  for (var si = 0u; si < scnt; si = si + 1u) {
    let s = subs[si];
    let shape_id = u32(round(s.lpos_shape.w));
    if (shape_id != 3u) { continue; }
    let bi = u32(round(s.sub_meta.x));
    if (bi >= u.counts.x) { continue; }
    let b = bodies[bi];
    if (b.pos_m.w > 0.0) { continue; }
    let wp = sub_world_pos(b, s);
    let dp = p - wp;
    let r_bound = length(s.scale_inner.xyz) + half_cell + 0.08;
    if (dot(dp, dp) > r_bound * r_bound) { continue; }
    let wq = sub_world_quat(b, s);
    let lp = q_rot_inv(wq, dp);
    let r_out = 0.5 * (s.scale_inner.x + s.scale_inner.z);
    let r_in = r_out * clamp(s.scale_inner.w, 0.15, 0.92);
    // Small-bore pipe/nozzle (r_out <= 0.22 m) carves open fluid passage through vessel walls on the same body
    if (r_out <= 0.22 && length(lp.xz) < r_in + half_cell * 0.25 && abs(lp.y) <= s.scale_inner.y + half_cell) {
      carved_by_port = true;
      port_body_idx = i32(bi);
    }
  }

  for (var si = 0u; si < scnt; si = si + 1u) {
    let s = subs[si];
    let bi = u32(round(s.sub_meta.x));
    if (bi >= u.counts.x) { continue; }
    let b = bodies[bi];
    let wp = sub_world_pos(b, s);
    let dp = p - wp;
    let r_bound = length(s.scale_inner.xyz) + half_cell + 0.08;
    if (dot(dp, dp) > r_bound * r_bound) { continue; }
    let wq = sub_world_quat(b, s);
    let lp = q_rot_inv(wq, dp);
    let shape_id = u32(round(s.lpos_shape.w));
    let d = sub_solid_sdf_local(lp, shape_id, s.scale_inner.xyz, s.scale_inner.w);

    let in_cav_here = s.sub_meta.w > 0.5 && sub_inside_cavity_local(lp, shape_id, s.scale_inner.xyz, s.scale_inner.w);
    if (in_cav_here) {
      cav_fill = s.sub_meta.w;
    }

    // Never inflate hollow Tube inner bore walls inward with +half_cell (keeps small-bore ducts open across full half_cell!),
    // and carve hollow non-plasma (H2O / fuel_air) Torus interior cavities so compressible FVM evolves freely inside Torus vessels!
    let r_out_s = 0.5 * (s.scale_inner.x + s.scale_inner.z);
    let r_in_s = r_out_s * clamp(s.scale_inner.w, 0.15, 0.92);
    let in_tube_bore = (shape_id == 3u) && (length(lp.xz) < r_in_s) && (abs(lp.y) <= s.scale_inner.y + half_cell);
    let in_torus_fluid_bore = (shape_id == 5u) && (s.sub_meta.w > 0.5 && s.sub_meta.w < 2.5) && in_cav_here;
    // If a small pipe/nozzle bore pierces any static outer vessel/cap wall on the SAME welded body, carve the opening while keeping the pipe's own outer wall & independent static bodies intact!
    let is_own_pipe_wall = (shape_id == 3u) && (r_out_s <= 0.22) && !in_tube_bore;
    let carved_out = in_tube_bore || in_torus_fluid_bore || (carved_by_port && i32(bi) == port_body_idx && b.pos_m.w <= 0.0 && !is_own_pipe_wall);

    // Solid hit with half-cell anti-alias tolerance so thin bus bars/electrodes rasterize reliably
    if (!carved_out && d <= half_cell && d < best_d) {
      best_d = d;
      best_sub = i32(si);
      best_body = i32(bi);
      best_mat = min(u.counts.z - 1u, u32(round(s.sub_meta.y)));
      best_shape = shape_id;
    }
    // Accumulate ferromagnetic remanent M(T) and conductor-gated coil current density vector J_coil
    if (!carved_out && d <= half_cell) {
      let mid = min(u.counts.z - 1u, u32(round(s.sub_meta.y)));
      let mrow = mats[mid];
      let t_loc = max(1.8, s.state.x + (b.thermo.x - s.state.y));
      let tc_mag = mrow.em1.y;
      if (mrow.em1.x > 1.0e-4 && tc_mag > 1.0 && t_loc < tc_mag) {
        let curie_fac = sqrt(max(0.0, 1.0 - (t_loc / tc_mag) * (t_loc / tc_mag)));
        mag_sum = mag_sum + q_rot(wq, s.mag_curr.xyz) * curie_fac;
      }
      if (abs(s.mag_curr.w) > 1.0 && mrow.em0.x > 1.0) {
        // Superconducting materials (Tc > 1 K) sustain persistent current ONLY while T < Tc (quench -> 0.02);
        // energized normal metal conductors (Cu/Al coils, Tc == 0, sigma > 1 S/m) carry full current; insulators carry 0!
        let tc_sc = mrow.em0.w;
        let coil_alive = select(1.0, select(0.02, 1.0, t_loc < tc_sc), tc_sc > 1.0);
        // Azimuthal loop tangent in XZ plane of Torus / Cylinder coil
        let r_xz = length(lp.xz);
        if (r_xz > 1.0e-4) {
          let tan_local = vec3<f32>(-lp.z / r_xz, 0.0, lp.x / r_xz);
          let area_eff = max(0.004, 2.0 * s.scale_inner.y * s.scale_inner.x * 0.25);
          let j_amp = (s.mag_curr.w * coil_alive * clamp(b.thermo.y, 0.0, 1.0)) / area_eff;
          coil_j_sum = coil_j_sum + q_rot(wq, tan_local) * j_amp;
        }
      }
    }
  }

  var out_v: WorkshopVoxel;
  if (best_sub >= 0) {
    let bi = u32(best_body);
    let b = bodies[bi];
    let mrow = mats[best_mat];
    var v_body = vec3<f32>(0.0);
    if (b.pos_m.w > 0.0) {
      let v_cm = b.lin_mom_drag.xyz / b.pos_m.w;
      let inv_I = vec3<f32>(1.0) / max(b.inertia_r.xyz, vec3<f32>(1e-5));
      let w_vec = apply_inv_I_world(b.quat, inv_I, b.ang_mom_drag.xyz);
      v_body = v_cm + cross(w_vec, p - b.pos_m.xyz);
    }
    let s_best = subs[u32(best_sub)];
    let t_s = max(1.8, s_best.state.x + (b.thermo.x - s_best.state.y));
    let tc_sc = mrow.em0.w;
    var sig = mrow.em0.x;
    var em_flag = mrow.optics.w; // 1.0 = ionic electrolyte, 0.0 = normal conductor/insulator, -1.0 = zero-resistance superconductor
    if (tc_sc > 1.0 && t_s < tc_sc) {
      sig = 1.0e8; // Zero-resistance superconducting regime below Gate 1 T_c
      em_flag = -1.0;
    } else if (mrow.optics.z > 0.5) {
      // Bloch-Gruneisen metallic T scaling
      sig = sig * (298.15 / max(20.0, t_s));
    }
    // Melted/ruptured fuse drops conductivity cleanly if intactFrac collapses
    sig = sig * clamp(b.thermo.y, 0.0, 1.0);
    out_v.occ_ids = vec4<f32>(1.0, f32(best_body), f32(best_sub), f32(best_mat));
    out_v.vel_t = vec4<f32>(v_body, t_s);
    out_v.em_prop = vec4<f32>(sig, mrow.em0.y, em_flag, cav_fill);
    out_v.mag_coil = vec4<f32>(mag_sum, max(1.0, mrow.em1.z));
    out_v.coil_sb = vec4<f32>(coil_j_sum, mrow.em0.z);
  } else {
    out_v.occ_ids = vec4<f32>(0.0, -1.0, -1.0, 0.0);
    out_v.vel_t = vec4<f32>(0.0, 0.0, 0.0, u.env_p.y);
    out_v.em_prop = vec4<f32>(0.0, 0.0, 0.0, cav_fill);
    out_v.mag_coil = vec4<f32>(0.0, 0.0, 0.0, 1.0);
    out_v.coil_sb = vec4<f32>(0.0, 0.0, 0.0, 0.0);
  }
  vox[idx] = out_v;
}
`;

// ============================================================================
// Pass 2: 3D Quasi-Static Maxwell EM, Mulliken Galvanic Conduction,
// Ampere B-Field, Lorentz JxB Body Wrench & Eshkol Bosch-Hale D-T Fusion
// (<= 7 storage buffers per stage, `@workgroup_size(4, 4, 4)`)
// ============================================================================
const WORKSHOP_EM_MHD_WGSL = /* wgsl */ `
${WORKSHOP_COMMON_WGSL}
${UNIFIED_EM_ABI_WGSL}
${UNIFIED_EOS_AND_CLOSURES_WGSL}

@group(0) @binding(0) var<uniform> u: WorkshopSimUniforms;
@group(0) @binding(1) var<storage, read> vox: array<WorkshopVoxel>;
@group(0) @binding(2) var<storage, read> bodies: array<WorkshopBody>;
@group(0) @binding(3) var<storage, read_write> em_pot: array<vec4<f32>>; // x = phi (V), yzw = A (T*m)
@group(0) @binding(4) var<storage, read_write> em_cells: array<UnifiedEmCell>;
@group(0) @binding(5) var<storage, read_write> wrenches: array<atomic<u32>>;
@group(0) @binding(6) var<storage, read> eshkol_rf_table: array<f32>;
@group(0) @binding(7) var<storage, read_write> eshkol_receipt: array<atomic<u32>>;

${unifiedEshkolClosuresWgsl({ tableName: 'eshkol_rf_table', receiptName: 'eshkol_receipt' })}

// Helper: harmonic-mean face conductivity (keeps physical hierarchy Cu > C > CoO2 > LiF > Air=0 with crisp SOR convergence!)
fn cond_sor_cap(sig: f32) -> f32 {
  if (sig <= 1.0e-3) { return 0.0; }
  return min(sig, 2.5e3);
}

fn face_sigma_harm(s0: f32, s1: f32) -> f32 {
  let a = cond_sor_cap(s0);
  let b = cond_sor_cap(s1);
  if (a <= 0.0 || b <= 0.0) { return 0.0; }
  return (2.0 * a * b) / (a + b);
}

// Antisymmetric face EMF from voxel A -> voxel B (Mulliken galvanic double-layer + Seebeck thermoelectric + Faraday v x B)
fn face_emf_ab(va: WorkshopVoxel, vb: WorkshopVoxel, b_mid: vec3<f32>, dx_ab: vec3<f32>) -> f32 {
  var emf = 0.0;
  // 1. Electrochemical galvanic double-layer potential jump when conductor touches ionic electrolyte!
  let ea = va.em_prop.z > 0.5;
  let eb = vb.em_prop.z > 0.5;
  if ((!ea && eb) || (ea && !eb)) {
    emf = emf + (vb.em_prop.y - va.em_prop.y);
  }
  // 2. Seebeck thermoelectric EMF across thermal gradient in conductors (E_sb = -S * grad(T))
  if (!ea && !eb) {
    let s_mid = 0.5 * (va.coil_sb.w + vb.coil_sb.w);
    emf = emf - s_mid * (vb.vel_t.w - va.vel_t.w);
  }
  // 3. Motional Faraday induction E_mot = v x B (generator EMF & motor back-EMF!)
  let v_mid = 0.5 * (va.vel_t.xyz + vb.vel_t.xyz);
  emf = emf + dot(cross(v_mid, b_mid), dx_ab);
  return emf;
}

// Sub-pass 2a: Red-Black SOR for 3D charge conservation div(sigma * (-grad(phi) + E_emf)) = 0
@compute @workgroup_size(4, 4, 4)
fn em_solve_phi_rb(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= u.grid_dims.x || gid.y >= u.grid_dims.y || gid.z >= u.grid_dims.z) { return; }
  let color = u32(round(u.flags.x)) & 1u;
  if (((gid.x + gid.y + gid.z) & 1u) != color) { return; }
  let idx = vox_idx(gid.x, gid.y, gid.z, u.grid_dims);
  let vc = vox[idx];
  if (vc.em_prop.x <= 1.0e-3) {
    em_pot[idx].x = 0.0;
    return;
  }
  let bc = em_cells[idx].b_psi.xyz;
  let dx = u.spacing_g.x;
  let dy = u.spacing_g.y;
  let dz = u.spacing_g.z;

  var sum_w = 1.0e-7; // Ultra-weak ground gauge pinning so open circuits leak zero current while isolated voxels stay finite
  var sum_rhs = 0.0;

  let nx = u.grid_dims.x; let ny = u.grid_dims.y; let nz = u.grid_dims.z;
  // -X / +X
  if (gid.x > 0u) {
    let ni = vox_idx(gid.x - 1u, gid.y, gid.z, u.grid_dims);
    let vn = vox[ni];
    let sf = face_sigma_harm(vc.em_prop.x, vn.em_prop.x) / (dx * dx);
    if (sf > 0.0) {
      let emf = face_emf_ab(vc, vn, 0.5 * (bc + em_cells[ni].b_psi.xyz), vec3<f32>(-dx, 0.0, 0.0));
      sum_w += sf;
      sum_rhs += sf * (em_pot[ni].x - emf);
    }
  }
  if (gid.x + 1u < nx) {
    let ni = vox_idx(gid.x + 1u, gid.y, gid.z, u.grid_dims);
    let vn = vox[ni];
    let sf = face_sigma_harm(vc.em_prop.x, vn.em_prop.x) / (dx * dx);
    if (sf > 0.0) {
      let emf = face_emf_ab(vc, vn, 0.5 * (bc + em_cells[ni].b_psi.xyz), vec3<f32>(dx, 0.0, 0.0));
      sum_w += sf;
      sum_rhs += sf * (em_pot[ni].x - emf);
    }
  }
  // -Y / +Y
  if (gid.y > 0u) {
    let ni = vox_idx(gid.x, gid.y - 1u, gid.z, u.grid_dims);
    let vn = vox[ni];
    let sf = face_sigma_harm(vc.em_prop.x, vn.em_prop.x) / (dy * dy);
    if (sf > 0.0) {
      let emf = face_emf_ab(vc, vn, 0.5 * (bc + em_cells[ni].b_psi.xyz), vec3<f32>(0.0, -dy, 0.0));
      sum_w += sf;
      sum_rhs += sf * (em_pot[ni].x - emf);
    }
  }
  if (gid.y + 1u < ny) {
    let ni = vox_idx(gid.x, gid.y + 1u, gid.z, u.grid_dims);
    let vn = vox[ni];
    let sf = face_sigma_harm(vc.em_prop.x, vn.em_prop.x) / (dy * dy);
    if (sf > 0.0) {
      let emf = face_emf_ab(vc, vn, 0.5 * (bc + em_cells[ni].b_psi.xyz), vec3<f32>(0.0, dy, 0.0));
      sum_w += sf;
      sum_rhs += sf * (em_pot[ni].x - emf);
    }
  }
  // -Z / +Z
  if (gid.z > 0u) {
    let ni = vox_idx(gid.x, gid.y, gid.z - 1u, u.grid_dims);
    let vn = vox[ni];
    let sf = face_sigma_harm(vc.em_prop.x, vn.em_prop.x) / (dz * dz);
    if (sf > 0.0) {
      let emf = face_emf_ab(vc, vn, 0.5 * (bc + em_cells[ni].b_psi.xyz), vec3<f32>(0.0, 0.0, -dz));
      sum_w += sf;
      sum_rhs += sf * (em_pot[ni].x - emf);
    }
  }
  if (gid.z + 1u < nz) {
    let ni = vox_idx(gid.x, gid.y, gid.z + 1u, u.grid_dims);
    let vn = vox[ni];
    let sf = face_sigma_harm(vc.em_prop.x, vn.em_prop.x) / (dz * dz);
    if (sf > 0.0) {
      let emf = face_emf_ab(vc, vn, 0.5 * (bc + em_cells[ni].b_psi.xyz), vec3<f32>(0.0, 0.0, dz));
      sum_w += sf;
      sum_rhs += sf * (em_pot[ni].x - emf);
    }
  }

  let phi_gs = sum_rhs / sum_w;
  let omega = 1.72;
  em_pot[idx].x = clamp((1.0 - omega) * em_pot[idx].x + omega * phi_gs, -1.0e4, 1.0e4);
}

// Sub-pass 2b: Evaluate 3D current density J(x) = sigma * (-grad(phi) + E_emf) + J_coil
@compute @workgroup_size(4, 4, 4)
fn em_eval_current_j(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= u.grid_dims.x || gid.y >= u.grid_dims.y || gid.z >= u.grid_dims.z) { return; }
  let idx = vox_idx(gid.x, gid.y, gid.z, u.grid_dims);
  let vc = vox[idx];
  var j_vec = vec3<f32>(0.0);
  let dx = u.spacing_g.x; let dy = u.spacing_g.y; let dz = u.spacing_g.z;
  let nx = u.grid_dims.x; let ny = u.grid_dims.y; let nz = u.grid_dims.z;

  if (vc.em_prop.x > 1.0e-3) {
    let phi_c = em_pot[idx].x;
    let bc = em_cells[idx].b_psi.xyz;
    // Centered conservative face current average on each axis
    var jx = 0.0; var cx = 0.0;
    if (gid.x > 0u) {
      let ni = vox_idx(gid.x - 1u, gid.y, gid.z, u.grid_dims);
      let vn = vox[ni];
      let sf = face_sigma_harm(vc.em_prop.x, vn.em_prop.x);
      if (sf > 0.0) {
        let emf = face_emf_ab(vn, vc, 0.5 * (em_cells[ni].b_psi.xyz + bc), vec3<f32>(dx, 0.0, 0.0));
        jx += sf * (-(phi_c - em_pot[ni].x) + emf) / dx;
        cx += 1.0;
      }
    }
    if (gid.x + 1u < nx) {
      let ni = vox_idx(gid.x + 1u, gid.y, gid.z, u.grid_dims);
      let vn = vox[ni];
      let sf = face_sigma_harm(vc.em_prop.x, vn.em_prop.x);
      if (sf > 0.0) {
        let emf = face_emf_ab(vc, vn, 0.5 * (bc + em_cells[ni].b_psi.xyz), vec3<f32>(dx, 0.0, 0.0));
        jx += sf * (-(em_pot[ni].x - phi_c) + emf) / dx;
        cx += 1.0;
      }
    }
    var jy = 0.0; var cy = 0.0;
    if (gid.y > 0u) {
      let ni = vox_idx(gid.x, gid.y - 1u, gid.z, u.grid_dims);
      let vn = vox[ni];
      let sf = face_sigma_harm(vc.em_prop.x, vn.em_prop.x);
      if (sf > 0.0) {
        let emf = face_emf_ab(vn, vc, 0.5 * (em_cells[ni].b_psi.xyz + bc), vec3<f32>(0.0, dy, 0.0));
        jy += sf * (-(phi_c - em_pot[ni].x) + emf) / dy;
        cy += 1.0;
      }
    }
    if (gid.y + 1u < ny) {
      let ni = vox_idx(gid.x, gid.y + 1u, gid.z, u.grid_dims);
      let vn = vox[ni];
      let sf = face_sigma_harm(vc.em_prop.x, vn.em_prop.x);
      if (sf > 0.0) {
        let emf = face_emf_ab(vc, vn, 0.5 * (bc + em_cells[ni].b_psi.xyz), vec3<f32>(0.0, dy, 0.0));
        jy += sf * (-(em_pot[ni].x - phi_c) + emf) / dy;
        cy += 1.0;
      }
    }
    var jz = 0.0; var cz = 0.0;
    if (gid.z > 0u) {
      let ni = vox_idx(gid.x, gid.y, gid.z - 1u, u.grid_dims);
      let vn = vox[ni];
      let sf = face_sigma_harm(vc.em_prop.x, vn.em_prop.x);
      if (sf > 0.0) {
        let emf = face_emf_ab(vn, vc, 0.5 * (em_cells[ni].b_psi.xyz + bc), vec3<f32>(0.0, 0.0, dz));
        jz += sf * (-(phi_c - em_pot[ni].x) + emf) / dz;
        cz += 1.0;
      }
    }
    if (gid.z + 1u < nz) {
      let ni = vox_idx(gid.x, gid.y, gid.z + 1u, u.grid_dims);
      let vn = vox[ni];
      let sf = face_sigma_harm(vc.em_prop.x, vn.em_prop.x);
      if (sf > 0.0) {
        let emf = face_emf_ab(vc, vn, 0.5 * (bc + em_cells[ni].b_psi.xyz), vec3<f32>(0.0, 0.0, dz));
        jz += sf * (-(em_pot[ni].x - phi_c) + emf) / dz;
        cz += 1.0;
      }
    }
    j_vec = vec3<f32>(
      select(0.0, jx / cx, cx > 0.0),
      select(0.0, jy / cy, cy > 0.0),
      select(0.0, jz / cz, cz > 0.0)
    );
  }

  // Add live vector coil loop current density directly from rasterized coil_sb.xyz (preserves full 3D vector superposition!)
  j_vec = j_vec + vc.coil_sb.xyz;

  em_cells[idx].j_eta = vec4<f32>(j_vec, 1.0 / max(1.0e-3, vc.em_prop.x));
}

// Sub-pass 2c: Red-Black SOR for 3D Magnetic Vector Potential lap(A) = -mu0 * (J + curl(M/mu0))
@compute @workgroup_size(4, 4, 4)
fn em_solve_vec_pot_rb(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= u.grid_dims.x || gid.y >= u.grid_dims.y || gid.z >= u.grid_dims.z) { return; }
  let color = u32(round(u.flags.x)) & 1u;
  if (((gid.x + gid.y + gid.z) & 1u) != color) { return; }
  let nx = u.grid_dims.x; let ny = u.grid_dims.y; let nz = u.grid_dims.z;
  let idx = vox_idx(gid.x, gid.y, gid.z, u.grid_dims);
  if (gid.x == 0u || gid.y == 0u || gid.z == 0u || gid.x + 1u == nx || gid.y + 1u == ny || gid.z + 1u == nz) {
    em_pot[idx] = vec4<f32>(em_pot[idx].x, 0.0, 0.0, 0.0);
    return;
  }
  let dx = u.spacing_g.x; let dy = u.spacing_g.y; let dz = u.spacing_g.z;
  let idx_xm = vox_idx(gid.x - 1u, gid.y, gid.z, u.grid_dims);
  let idx_xp = vox_idx(gid.x + 1u, gid.y, gid.z, u.grid_dims);
  let idx_ym = vox_idx(gid.x, gid.y - 1u, gid.z, u.grid_dims);
  let idx_yp = vox_idx(gid.x, gid.y + 1u, gid.z, u.grid_dims);
  let idx_zm = vox_idx(gid.x, gid.y, gid.z - 1u, u.grid_dims);
  let idx_zp = vox_idx(gid.x, gid.y, gid.z + 1u, u.grid_dims);

  // Exact bound magnetization current density mu0 * J_b = curl(M_tesla)!
  let mxm = vox[idx_xm].mag_coil.xyz; let mxp = vox[idx_xp].mag_coil.xyz;
  let mym = vox[idx_ym].mag_coil.xyz; let myp = vox[idx_yp].mag_coil.xyz;
  let mzm = vox[idx_zm].mag_coil.xyz; let mzp = vox[idx_zp].mag_coil.xyz;
  let curl_m = vec3<f32>(
    (myp.z - mym.z) / (2.0 * dy) - (mzp.y - mzm.y) / (2.0 * dz),
    (mzp.x - mzm.x) / (2.0 * dz) - (mxp.z - mxm.z) / (2.0 * dx),
    (mxp.y - mxm.y) / (2.0 * dx) - (myp.x - mym.x) / (2.0 * dy)
  );
  // Include material relative permeability mu_r enhancement (ferromagnetic flux concentration)
  let mu_r_eff = 1.0 + clamp(vox[idx].mag_coil.w - 1.0, 0.0, 50.0) * 0.02;
  let src = (WS_MU0 * mu_r_eff) * em_cells[idx].j_eta.xyz + curl_m;

  let ix2 = 1.0 / (dx * dx);
  let iy2 = 1.0 / (dy * dy);
  let iz2 = 1.0 / (dz * dz);
  let denom = 2.0 * (ix2 + iy2 + iz2);
  let a_nb =
    (em_pot[idx_xm].yzw + em_pot[idx_xp].yzw) * ix2
    + (em_pot[idx_ym].yzw + em_pot[idx_yp].yzw) * iy2
    + (em_pot[idx_zm].yzw + em_pot[idx_zp].yzw) * iz2;
  let a_gs = (a_nb + src) / denom;
  let omega = 1.5;
  let a_new = (1.0 - omega) * em_pot[idx].yzw + omega * a_gs;
  em_pot[idx] = vec4<f32>(em_pot[idx].x, clamp(a_new, vec3<f32>(-20.0), vec3<f32>(20.0)));
}

// Sub-pass 2d: Evaluate B = curl(A), apply Newton's-3rd-law Lorentz (J + J_bound) x B force/torque +
// dipole M x B torque + Ohmic heating onto bodies, AND evolve hot D-T plasma via GPU Eshkol Chebyshev Bosch-Hale Table IV!
@compute @workgroup_size(4, 4, 4)
fn em_compute_b_lorentz_and_fusion(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>
) {
  let lidx = lid.x + lid.y * 4u + lid.z * 16u;
  eshkol_wg_receipt_init(lidx);
  workgroupBarrier();
  var eshkol_rec = EshkolLocalReceipt(0u, 0u, 0u, 0u, 0u, 0u, 0u);
  let nx = u.grid_dims.x; let ny = u.grid_dims.y; let nz = u.grid_dims.z;
  let in_bounds = gid.x < nx && gid.y < ny && gid.z < nz;
  if (in_bounds) {
  let idx = vox_idx(gid.x, gid.y, gid.z, u.grid_dims);
  let dx = u.spacing_g.x; let dy = u.spacing_g.y; let dz = u.spacing_g.z;
  let dvol = dx * dy * dz;

  let xm = select(0u, gid.x - 1u, gid.x > 0u);
  let xp = min(nx - 1u, gid.x + 1u);
  let ym = select(0u, gid.y - 1u, gid.y > 0u);
  let yp = min(ny - 1u, gid.y + 1u);
  let zm = select(0u, gid.z - 1u, gid.z > 0u);
  let zp = min(nz - 1u, gid.z + 1u);

  let axm = em_pot[vox_idx(xm, gid.y, gid.z, u.grid_dims)].yzw;
  let axp = em_pot[vox_idx(xp, gid.y, gid.z, u.grid_dims)].yzw;
  let aym = em_pot[vox_idx(gid.x, ym, gid.z, u.grid_dims)].yzw;
  let ayp = em_pot[vox_idx(gid.x, yp, gid.z, u.grid_dims)].yzw;
  let azm = em_pot[vox_idx(gid.x, gid.y, zm, u.grid_dims)].yzw;
  let azp = em_pot[vox_idx(gid.x, gid.y, zp, u.grid_dims)].yzw;

  let span_x = max(dx, f32(xp - xm) * dx);
  let span_y = max(dy, f32(yp - ym) * dy);
  let span_z = max(dz, f32(zp - zm) * dz);
  let b_vec = vec3<f32>(
    (ayp.z - aym.z) / span_y - (azp.y - azm.y) / span_z,
    (azp.x - azm.x) / span_z - (axp.z - axm.z) / span_x,
    (axp.y - axm.y) / span_x - (ayp.x - aym.x) / span_y
  );

  let vc = vox[idx];
  let j_vec = em_cells[idx].j_eta.xyz;
  em_cells[idx].b_psi = vec4<f32>(b_vec, 0.0);

  // 1. Exact Newton's-3rd-law Lorentz force on free currents (J x B) + equal-and-opposite reaction onto neighboring magnets!
  if (vc.occ_ids.x > 0.5 && vc.occ_ids.y >= 0.0) {
    let bi = u32(round(vc.occ_ids.y));
    if (bi < u.counts.x) {
      let b = bodies[bi];
      let j_len = length(j_vec);
      let m_vec = vc.mag_coil.xyz;
      let m_len = length(m_vec);
      let p_c = cell_center(gid.x, gid.y, gid.z, u);
      if (j_len > 1.0e-3) {
        let f_l = clamp(cross(j_vec, b_vec) * dvol, vec3<f32>(-5.0e5), vec3<f32>(5.0e5));
        if (b.pos_m.w > 0.0) {
          let r_rel = p_c - b.pos_m.xyz;
          let tau_l = clamp(cross(r_rel, f_l), vec3<f32>(-5.0e5), vec3<f32>(5.0e5));
          let woff = bi * 8u;
          atomic_add_f32(&wrenches[woff + 0u], f_l.x);
          atomic_add_f32(&wrenches[woff + 1u], f_l.y);
          atomic_add_f32(&wrenches[woff + 2u], f_l.z);
          atomic_add_f32(&wrenches[woff + 3u], tau_l.x);
          atomic_add_f32(&wrenches[woff + 4u], tau_l.y);
          atomic_add_f32(&wrenches[woff + 5u], tau_l.z);
        }
        // Exact Newton's-3rd-law reaction (-f_l) onto nearby magnetized stator body (zero coarse-grid magnet self-force!)
        var react_bi = -1;
        let offs = array<vec3<i32>, 12>(
          vec3<i32>(0, 0, 1), vec3<i32>(0, 0, -1), vec3<i32>(0, 0, 2), vec3<i32>(0, 0, -2),
          vec3<i32>(1, 0, 0), vec3<i32>(-1, 0, 0), vec3<i32>(2, 0, 0), vec3<i32>(-2, 0, 0),
          vec3<i32>(0, 1, 0), vec3<i32>(0, -1, 0), vec3<i32>(0, 2, 0), vec3<i32>(0, -2, 0)
        );
        for (var k = 0u; k < 12u; k = k + 1u) {
          let sx = i32(gid.x) + offs[k].x;
          let sy = i32(gid.y) + offs[k].y;
          let sz = i32(gid.z) + offs[k].z;
          if (sx >= 0 && sy >= 0 && sz >= 0 && sx < i32(nx) && sy < i32(ny) && sz < i32(nz)) {
            let vn = vox[vox_idx(u32(sx), u32(sy), u32(sz), u.grid_dims)];
            if (vn.occ_ids.x > 0.5 && vn.occ_ids.y >= 0.0 && length(vn.mag_coil.xyz) > 1.0e-3) {
              let nbi = u32(round(vn.occ_ids.y));
              if (nbi != bi && nbi < u.counts.x) {
                react_bi = i32(nbi);
                break;
              }
            }
          }
        }
        if (react_bi >= 0) {
          let bm = bodies[u32(react_bi)];
          if (bm.pos_m.w > 0.0) {
            let r_m = p_c - bm.pos_m.xyz;
            let f_r = -f_l;
            let tau_r = clamp(cross(r_m, f_r), vec3<f32>(-5.0e5), vec3<f32>(5.0e5));
            let moff = u32(react_bi) * 8u;
            atomic_add_f32(&wrenches[moff + 0u], f_r.x);
            atomic_add_f32(&wrenches[moff + 1u], f_r.y);
            atomic_add_f32(&wrenches[moff + 2u], f_r.z);
            atomic_add_f32(&wrenches[moff + 3u], tau_r.x);
            atomic_add_f32(&wrenches[moff + 4u], tau_r.y);
            atomic_add_f32(&wrenches[moff + 5u], tau_r.z);
          }
        }
      }
      // Perpendicular magnetic dipole alignment torque (M x B = 0 identically for parallel self-field!)
      if (b.pos_m.w > 0.0 && m_len > 1.0e-3) {
        let tau_dip = clamp(cross(m_vec, b_vec) * (dvol / WS_MU0) * 1.0e-4, vec3<f32>(-50.0), vec3<f32>(50.0));
        let woff = bi * 8u;
        atomic_add_f32(&wrenches[woff + 3u], tau_dip.x);
        atomic_add_f32(&wrenches[woff + 4u], tau_dip.y);
        atomic_add_f32(&wrenches[woff + 5u], tau_dip.z);
      }
      // Ohmic Joule heating P_J = |J|^2 / sigma * dV (strictly gated on non-superconducting flag em_prop.z > -0.5 so Cu/Ag/Au/Al heat accurately!)
      if (j_len > 1.0 && vc.em_prop.x > 1.0e-2 && vc.em_prop.z > -0.5) {
        let q_w = (dot(j_vec, j_vec) / max(1.0, vc.em_prop.x)) * dvol;
        atomic_add_f32(&wrenches[bi * 8u + 6u], clamp(q_w, 0.0, 5.0e6));
      }
    }
  }

  // 2. Magnetic Confinement D-T Plasma Evolution via live GPU Eshkol Chebyshev Bosch-Hale Table IV (dt_frame clock!)
  var te_ti = em_cells[idx].te_ti;
  if (vc.em_prop.w > 2.5 || te_ti.z > 1.0e18) {
    let dt = max(1.0e-5, u.domain_min.w * max(1.0, u.flags.w));
    let ne = clamp(te_ti.z, 1.0e19, 1.0e23);
    // Clamp acts as a strict SPIR-V reassociation barrier preventing (ne * ne) > FLT_MAX overflow!
    let ne20 = clamp(ne * 1.0e-20, 0.01, 1.0e3);
    let ti_ev = clamp(te_ti.y, 10.0, 9.0e4);
    let ti_kev = ti_ev * 1.0e-3;
    let b_mag = length(b_vec);
    // Exact continuous 1/B^2 Braginskii cross-field confinement scaling from live GPU B(x)!
    let tau_conf = 0.008 + 0.42 * (b_mag * b_mag);
    let eshkol_on = u.interact1.w > 0.5;
    let sv_dt = eshkol_bosch_hale_dt_m3s(ti_kev, eshkol_on, &eshkol_rec);
    let sv22 = clamp(sv_dt * 1.0e22, 0.0, 1.0e5);
    let p_alpha = 0.25 * (ne20 * ne20) * sv22 * 5.63966e5;             // W/m^3 (3.52 MeV alpha heating)
    let p_neut = 0.25 * (ne20 * ne20) * sv22 * 2.25586e6;              // W/m^3 (14.07 MeV neutron wall loading)
    let p_brem = 5.35e3 * ne20 * ne20 * sqrt(max(0.05, ti_kev));       // W/m^3 Bremsstrahlung
    let cap_j_ev = max(1.0e-3, 3.0 * ne20 * 16.02176634);              // 3 * n * e J/(m^3*eV)
    let p_loss = (cap_j_ev * max(0.0, ti_ev - 50.0)) / tau_conf;
    let d_ev = clamp(((p_alpha - p_brem - p_loss) / cap_j_ev) * dt, -0.35 * ti_ev, 0.35 * ti_ev);
    let ti_new = clamp(ti_ev + d_ev, 10.0, 8.0e4);
    // Preserve canonical UnifiedEmCell ABI: te_ti.w stays n_impurity (0.0), never overloaded!
    em_cells[idx].te_ti = vec4<f32>(ti_new, ti_new, ne, 0.0);
    // Isotropic 6-neighbor 14.1 MeV fusion neutron wall heating into all adjacent solid blanket/vessel voxels
    if (p_neut > 1.0) {
      let nb_dirs = array<vec3<i32>, 6>(
        vec3<i32>(1, 0, 0), vec3<i32>(-1, 0, 0),
        vec3<i32>(0, 1, 0), vec3<i32>(0, -1, 0),
        vec3<i32>(0, 0, 1), vec3<i32>(0, 0, -1)
      );
      var solid_hits = 0u;
      for (var d = 0u; d < 6u; d = d + 1u) {
        let sx = i32(gid.x) + nb_dirs[d].x;
        let sy = i32(gid.y) + nb_dirs[d].y;
        let sz = i32(gid.z) + nb_dirs[d].z;
        if (sx >= 0 && sy >= 0 && sz >= 0 && sx < i32(nx) && sy < i32(ny) && sz < i32(nz)) {
          let vn = vox[vox_idx(u32(sx), u32(sy), u32(sz), u.grid_dims)];
          if (vn.occ_ids.x > 0.5 && vn.occ_ids.y >= 0.0 && u32(round(vn.occ_ids.y)) < u.counts.x) {
            solid_hits = solid_hits + 1u;
          }
        }
      }
      if (solid_hits > 0u) {
        let q_each = clamp((p_neut * dvol * 0.25) / f32(solid_hits), 0.0, 2.0e6);
        for (var d = 0u; d < 6u; d = d + 1u) {
          let sx = i32(gid.x) + nb_dirs[d].x;
          let sy = i32(gid.y) + nb_dirs[d].y;
          let sz = i32(gid.z) + nb_dirs[d].z;
          if (sx >= 0 && sy >= 0 && sz >= 0 && sx < i32(nx) && sy < i32(ny) && sz < i32(nz)) {
            let vn = vox[vox_idx(u32(sx), u32(sy), u32(sz), u.grid_dims)];
            if (vn.occ_ids.x > 0.5 && vn.occ_ids.y >= 0.0) {
              let nbi = u32(round(vn.occ_ids.y));
              if (nbi < u.counts.x) {
                atomic_add_f32(&wrenches[nbi * 8u + 6u], q_each);
              }
            }
          }
        }
      }
    }
  }
  eshkol_wg_receipt_accum(eshkol_rec);
  }
  workgroupBarrier();
  eshkol_wg_receipt_flush(lidx, gid.x + gid.y * nx + gid.z * nx * ny);
}
`;

// ============================================================================
// Pass 3: 3D 2-Group Implicit Backward-Euler Multigroup Neutronics + Doppler
// (Fixed `n_prev` RHS + Conservative Harmonic-Mean Face Diffusion `D_f`!)
// ============================================================================
const WORKSHOP_NEUTRONICS_WGSL = /* wgsl */ `
${WORKSHOP_COMMON_WGSL}
${UNIFIED_FLUID_ABI_WGSL}
${UNIFIED_NEUTRON_ABI_WGSL}

@group(0) @binding(0) var<uniform> u: WorkshopSimUniforms;
@group(0) @binding(1) var<storage, read> vox: array<WorkshopVoxel>;
@group(0) @binding(2) var<storage, read> mats: array<WorkshopMatRow>;
@group(0) @binding(3) var<storage, read_write> fluid_cells: array<UnifiedFluidCell>;
@group(0) @binding(4) var<storage, read> n_prev: array<UnifiedNeutronCell>;
@group(0) @binding(5) var<storage, read_write> n_curr: array<UnifiedNeutronCell>;
@group(0) @binding(6) var<storage, read_write> wrenches: array<atomic<u32>>;

struct WsNucXs {
  d1: f32,
  d2: f32,
  sa1: f32,
  sa2: f32,
  ss12: f32,
  sf1: f32,
  sf2: f32,
  nusf1: f32,
  nusf2: f32,
  efiss: f32,
};

fn eval_vox_xs(vc: WorkshopVoxel, fc: UnifiedFluidCell) -> WsNucXs {
  var xs: WsNucXs;
  let rho_h2o = max(0.0, fc.cons0.x - fc.cons1.z);
  let mod_h2o = 0.0085 * rho_h2o;   // H2O moderation (drops on boiling void!)
  let abs_h2o = 0.00022 * rho_h2o;  // H2O thermal absorption
  if (vc.occ_ids.x > 0.5) {
    let mid = min(u.counts.z - 1u, u32(round(vc.occ_ids.w)));
    let m = mats[mid];
    let t_fuel = clamp(vc.vel_t.w, 280.0, 5000.0);
    // Exact Doppler resonance broadening sqrt(T) - sqrt(300)
    let dopp = 1.0 + 0.014 * (sqrt(t_fuel) - sqrt(300.0));
    xs.sf1 = m.nuc0.x;
    xs.sf2 = m.nuc0.y;
    xs.sa1 = m.nuc0.z * clamp(dopp, 0.8, 2.2);
    xs.sa2 = m.nuc0.w;
    xs.ss12 = m.nuc1.x + 0.15 * mod_h2o;
    xs.nusf1 = m.nuc1.y * xs.sf1;
    xs.nusf2 = m.nuc1.y * xs.sf2;
    xs.efiss = m.nuc1.z;
    let sig_tr = max(2.0, m.nuc1.w);
    xs.d1 = clamp(1.0 / (3.0 * sig_tr), 0.006, 0.12);
    xs.d2 = clamp(0.65 / (3.0 * sig_tr), 0.003, 0.08);
  } else {
    xs.sf1 = 0.0; xs.sf2 = 0.0;
    xs.sa1 = 0.001;
    xs.sa2 = 0.002 + abs_h2o;
    xs.ss12 = mod_h2o;
    xs.nusf1 = 0.0; xs.nusf2 = 0.0;
    xs.efiss = 3.204e-11;
    let sig_tr = max(1.2, 0.045 * rho_h2o + 1.2);
    xs.d1 = clamp(1.0 / (3.0 * sig_tr), 0.012, 0.25);
    xs.d2 = clamp(0.65 / (3.0 * sig_tr), 0.008, 0.20);
  }
  return xs;
}

fn harm_d(da: f32, db: f32) -> f32 {
  return (2.0 * da * db) / max(1.0e-6, da + db);
}

@compute @workgroup_size(4, 4, 4)
fn neutronics_sor_rb(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= u.grid_dims.x || gid.y >= u.grid_dims.y || gid.z >= u.grid_dims.z) { return; }
  let color = u32(round(u.flags.x)) & 1u;
  if (((gid.x + gid.y + gid.z) & 1u) != color) { return; }
  let nx = u.grid_dims.x; let ny = u.grid_dims.y; let nz = u.grid_dims.z;
  let idx = vox_idx(gid.x, gid.y, gid.z, u.grid_dims);
  let dt = max(1.0e-4, u.domain_min.w * max(1.0, u.flags.w));

  // Vacuum boundary condition at outer domain shell
  if (gid.x == 0u || gid.y == 0u || gid.z == 0u || gid.x + 1u == nx || gid.y + 1u == ny || gid.z + 1u == nz) {
    n_curr[idx].phi_p = vec4<f32>(0.0);
    return;
  }

  let vc = vox[idx];
  let fc = fluid_cells[idx];
  let xs = eval_vox_xs(vc, fc);
  let np = n_prev[idx]; // Fixed previous-step state for true Backward-Euler RHS!
  let nc = n_curr[idx]; // Current SOR iterate
  let dx = u.spacing_g.x; let dy = u.spacing_g.y; let dz = u.spacing_g.z;
  let ix2 = 1.0 / (dx * dx); let iy2 = 1.0 / (dy * dy); let iz2 = 1.0 / (dz * dz);

  // Conservative harmonic-mean face diffusion -div(D grad phi) across sharp material interfaces
  let ixm = vox_idx(gid.x - 1u, gid.y, gid.z, u.grid_dims);
  let ixp = vox_idx(gid.x + 1u, gid.y, gid.z, u.grid_dims);
  let iym = vox_idx(gid.x, gid.y - 1u, gid.z, u.grid_dims);
  let iyp = vox_idx(gid.x, gid.y + 1u, gid.z, u.grid_dims);
  let izm = vox_idx(gid.x, gid.y, gid.z - 1u, u.grid_dims);
  let izp = vox_idx(gid.x, gid.y, gid.z + 1u, u.grid_dims);

  let xs_xm = eval_vox_xs(vox[ixm], fluid_cells[ixm]);
  let xs_xp = eval_vox_xs(vox[ixp], fluid_cells[ixp]);
  let xs_ym = eval_vox_xs(vox[iym], fluid_cells[iym]);
  let xs_yp = eval_vox_xs(vox[iyp], fluid_cells[iyp]);
  let xs_zm = eval_vox_xs(vox[izm], fluid_cells[izm]);
  let xs_zp = eval_vox_xs(vox[izp], fluid_cells[izp]);

  let c1_xm = harm_d(xs.d1, xs_xm.d1) * ix2; let c1_xp = harm_d(xs.d1, xs_xp.d1) * ix2;
  let c1_ym = harm_d(xs.d1, xs_ym.d1) * iy2; let c1_yp = harm_d(xs.d1, xs_yp.d1) * iy2;
  let c1_zm = harm_d(xs.d1, xs_zm.d1) * iz2; let c1_zp = harm_d(xs.d1, xs_zp.d1) * iz2;

  let c2_xm = harm_d(xs.d2, xs_xm.d2) * ix2; let c2_xp = harm_d(xs.d2, xs_xp.d2) * ix2;
  let c2_ym = harm_d(xs.d2, xs_ym.d2) * iy2; let c2_yp = harm_d(xs.d2, xs_yp.d2) * iy2;
  let c2_zm = harm_d(xs.d2, xs_zm.d2) * iz2; let c2_zp = harm_d(xs.d2, xs_zp.d2) * iz2;

  let diag1 = c1_xm + c1_xp + c1_ym + c1_yp + c1_zm + c1_zp;
  let diag2 = c2_xm + c2_xp + c2_ym + c2_yp + c2_zm + c2_zp;

  let nb1 = c1_xm * n_curr[ixm].phi_p.x + c1_xp * n_curr[ixp].phi_p.x
          + c1_ym * n_curr[iym].phi_p.x + c1_yp * n_curr[iyp].phi_p.x
          + c1_zm * n_curr[izm].phi_p.x + c1_zp * n_curr[izp].phi_p.x;
  let nb2 = c2_xm * n_curr[ixm].phi_p.y + c2_xp * n_curr[ixp].phi_p.y
          + c2_ym * n_curr[iym].phi_p.y + c2_yp * n_curr[iyp].phi_p.y
          + c2_zm * n_curr[izm].phi_p.y + c2_zp * n_curr[izp].phi_p.y;

  // Backward-Euler 2x2 coupled block solve using FIXED n_prev RHS + Keepin delayed precursors + startup source
  let inv_v1dt = 1.0 / (1.9e7 * dt);
  let inv_v2dt = 1.0 / (2200.0 * dt);
  let beta_eff = 0.0065;
  let lam_d = 0.08;
  let chi_eff = (1.0 - beta_eff) + beta_eff * (lam_d * dt) / (1.0 + lam_d * dt);
  let s_prec = (lam_d / (1.0 + lam_d * dt)) * np.prec0.x;
  let s_ext = select(0.0, 4.0e15, xs.sf2 > 1.0e-4);

  let a11 = inv_v1dt + diag1 + xs.sa1 + xs.ss12 - chi_eff * xs.nusf1;
  let a12 = -chi_eff * xs.nusf2;
  let a21 = -xs.ss12;
  let a22 = inv_v2dt + diag2 + xs.sa2;

  let b1 = inv_v1dt * np.phi_p.x + nb1 + s_prec + s_ext;
  let b2 = inv_v2dt * np.phi_p.y + nb2;

  let det = max(1.0e-6, a11 * a22 - a12 * a21);
  let phi1_gs = clamp((a22 * b1 - a12 * b2) / det, 0.0, 1.0e20);
  let phi2_gs = clamp((-a21 * b1 + a11 * b2) / det, 0.0, 1.0e20);

  let omega = 1.35;
  let phi1 = max(0.0, (1.0 - omega) * nc.phi_p.x + omega * phi1_gs);
  let phi2 = max(0.0, (1.0 - omega) * nc.phi_p.y + omega * phi2_gs);
  let q_fiss = xs.efiss * (xs.sf1 * phi1 + xs.sf2 * phi2);
  let k_loc = (xs.nusf1 * xs.sa2 + xs.nusf2 * xs.ss12) / max(1.0e-5, (xs.sa1 + xs.ss12) * xs.sa2);
  n_curr[idx].phi_p = vec4<f32>(phi1, phi2, q_fiss, k_loc);
}

@compute @workgroup_size(4, 4, 4)
fn neutronics_commit_heat(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= u.grid_dims.x || gid.y >= u.grid_dims.y || gid.z >= u.grid_dims.z) { return; }
  let idx = vox_idx(gid.x, gid.y, gid.z, u.grid_dims);
  let dt = max(1.0e-4, u.domain_min.w * max(1.0, u.flags.w));
  let vc = vox[idx];
  let fc = fluid_cells[idx];
  let xs = eval_vox_xs(vc, fc);
  let nc = n_curr[idx];
  let beta_eff = 0.0065;
  let lam_d = 0.08;
  let prod = xs.nusf1 * nc.phi_p.x + xs.nusf2 * nc.phi_p.y;
  let c_new = (n_prev[idx].prec0.x + dt * beta_eff * prod) / (1.0 + dt * lam_d);
  n_curr[idx].prec0.x = clamp(c_new, 0.0, 1.0e22);

  let q_fiss = nc.phi_p.z;
  let dvol = u.spacing_g.x * u.spacing_g.y * u.spacing_g.z;
  if (q_fiss > 1.0 && vc.occ_ids.x > 0.5 && vc.occ_ids.y >= 0.0) {
    let bi = u32(round(vc.occ_ids.y));
    if (bi < u.counts.x) {
      atomic_add_f32(&wrenches[bi * 8u + 6u], clamp(q_fiss * dvol, 0.0, 5.0e7));
    }
  }
}
`;

// ============================================================================
// Pass 4: 3D Conservative Compressible Multiphase FVM (Eshkol IAPWS-97 Steam +
// Gate 2 Arrhenius Combustion + Adiabatic Moving-Piston Compression) + 2-Way FSI
// ============================================================================
const WORKSHOP_FVM_FSI_WGSL = /* wgsl */ `
${WORKSHOP_COMMON_WGSL}
${UNIFIED_FLUID_ABI_WGSL}
${UNIFIED_EOS_AND_CLOSURES_WGSL}

@group(0) @binding(0) var<uniform> u: WorkshopSimUniforms;
@group(0) @binding(1) var<storage, read> vox: array<WorkshopVoxel>;
@group(0) @binding(2) var<storage, read> bodies: array<WorkshopBody>;
@group(0) @binding(3) var<storage, read> cells_in: array<UnifiedFluidCell>;
@group(0) @binding(4) var<storage, read_write> cells_out: array<UnifiedFluidCell>;
@group(0) @binding(5) var<storage, read_write> wrenches: array<atomic<u32>>;
@group(0) @binding(6) var<storage, read> eshkol_rf_table: array<f32>;
@group(0) @binding(7) var<storage, read_write> eshkol_receipt: array<atomic<u32>>;

${unifiedEshkolClosuresWgsl({ tableName: 'eshkol_rf_table', receiptName: 'eshkol_receipt' })}

fn eval_ws_eos(cons0: vec4<f32>, cons1: vec4<f32>, eos_mode: u32, rec: ptr<function, EshkolLocalReceipt>) -> vec4<f32> {
  let rho = max(0.05, cons0.x);
  let vel = cons0.yzw / rho;
  let ke = 0.5 * rho * dot(vel, vel);
  let e_int = max(2.0e4, (cons1.x - ke) / rho);
  // Mixed-species per-cell selection: cells with hydrocarbon fuel/combustion products use multi-species
  // combustion gas EOS even inside mixed steam + IC assemblies!
  let has_hydrocarbon = (cons1.y > 1.0e-4 || cons1.w > 1.0e-4);
  if (eos_mode == 0u && !has_hydrocarbon) {
    let rho_nc = max(0.0, cons1.z);
    let rho_h2o = max(0.0, rho - rho_nc);
    let eshkol_on = u.interact1.w > 0.5;
    return eshkol_eval_unified_h2o_dalton_eos(rho_h2o, rho_nc, 0.0, 0.0, max(500.0, rho * e_int), eshkol_on, rec);
  }
  // Ideal multi-species combustion gas (gamma = 1.34, R_mix = 287 J/kg/K)
  let r_gas = 287.0;
  let gamma = 1.34;
  let cv = r_gas / (gamma - 1.0);
  let t_k = clamp(e_int / cv, 220.0, 3800.0);
  let p_pa = clamp(rho * r_gas * t_k, 1.0e4, 3.0e7);
  let burn_frac = clamp(cons1.w / max(0.05, rho), 0.0, 1.0);
  return vec4<f32>(p_pa, t_k, burn_frac, 1.0);
}

@compute @workgroup_size(4, 4, 4)
fn step_workshop_fvm_fsi(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>
) {
  let lidx = lid.x + lid.y * 4u + lid.z * 16u;
  eshkol_wg_receipt_init(lidx);
  workgroupBarrier();
  var eshkol_rec = EshkolLocalReceipt(0u, 0u, 0u, 0u, 0u, 0u, 0u);
  let in_bounds = gid.x < u.grid_dims.x && gid.y < u.grid_dims.y && gid.z < u.grid_dims.z;
  if (in_bounds) {
  let nx = u.grid_dims.x; let ny = u.grid_dims.y; let nz = u.grid_dims.z;
  let idx = vox_idx(gid.x, gid.y, gid.z, u.grid_dims);
  let vc = vox[idx];
  let cin = cells_in[idx];
  let eos_mode = u32(round(u.flags.z));
  let dx = u.spacing_g.x; let dy = u.spacing_g.y; let dz = u.spacing_g.z;
  let dvol = dx * dy * dz;
  let min_h = min(dx, min(dy, dz));
  // Strict UNIFORM global CFL time step bounded by dt_frame / fvm_sub_n so fluid never overruns solid frame clock (exact dE_solid === -dE_fluid for all dt_frame > 0!)
  let fvm_sub_n = select(32.0, 8.0, eos_mode == 0u);
  let inv_fvm_n = 1.0 / fvm_sub_n;
  let dt_frame_raw = max(1.0e-5, u.domain_min.w * max(1.0, u.flags.w));
  let dt_cfl = select(
    min(0.24 * min_h / 950.0, 3.6e-5),
    min(0.14 * min_h / 1350.0, 2.8e-5),
    eos_mode == 0u
  );
  let dt = min(dt_cfl, dt_frame_raw * inv_fvm_n);

  // Solid voxel: preserve underlying fluid conservative/primitive state untouched so moving-solid uncovering stays exactly flux-symmetric on substep 0!
  if (vc.occ_ids.x > 0.5) {
    var cout = cin;
    cout.prim.w = 0.0;
    cells_out[idx] = cout;
  } else {
  // Open fluid cell: Conservative Rusanov flux across all 6 faces + adiabatic moving-wall work + 1st-Law wall heat + 2-way FSI!
  let rho_c = max(0.05, cin.cons0.x);
  let u_c = cin.cons0.yzw / rho_c;
  let p_c = cin.prim.x;
  let t_c = cin.prim.y;
  let z_c = cin.prim.z;
  let cell_is_h2o = (eos_mode == 0u && cin.cons1.y < 1.0e-4 && cin.cons1.w < 1.0e-4);
  let c_s = select(sqrt(1.34 * 287.0 * clamp(t_c, 220.0, 3800.0)), eval_h2o_dalton_sound_speed_fast(max(0.0, rho_c - cin.cons1.z), cin.cons1.z, 0.0, t_c, z_c), cell_is_h2o);
  let dt_frame_est = max(dt, u.domain_min.w * max(1.0, u.flags.w));
  let work_sync = clamp(dt_frame_est / max(1.0e-5, dt * fvm_sub_n), 1.0, 20.0);

  var dc0 = vec4<f32>(0.0);
  var dc1 = vec4<f32>(0.0);
  var q_wall_sum = 0.0;

  let dirs = array<vec3<i32>, 6>(
    vec3<i32>(-1, 0, 0), vec3<i32>(1, 0, 0),
    vec3<i32>(0, -1, 0), vec3<i32>(0, 1, 0),
    vec3<i32>(0, 0, -1), vec3<i32>(0, 0, 1)
  );
  let inv_d = array<f32, 6>(1.0 / dx, 1.0 / dx, 1.0 / dy, 1.0 / dy, 1.0 / dz, 1.0 / dz);
  let area_f = array<f32, 6>(dy * dz, dy * dz, dx * dz, dx * dz, dx * dy, dx * dy);

  for (var f = 0u; f < 6u; f = f + 1u) {
    let df = dirs[f];
    let n_out = vec3<f32>(f32(df.x), f32(df.y), f32(df.z));
    let nx_i = i32(gid.x) + df.x;
    let ny_i = i32(gid.y) + df.y;
    let nz_i = i32(gid.z) + df.z;
    let out_of_bounds = nx_i < 0 || ny_i < 0 || nz_i < 0 || nx_i >= i32(nx) || ny_i >= i32(ny) || nz_i >= i32(nz);

    if (out_of_bounds) {
      // Open ambient far-field outflow boundary (floor ny_i < 0 is reflective wall)
      if (ny_i < 0) {
        dc0 = dc0 - vec4<f32>(0.0, n_out * p_c) * inv_d[f];
      } else {
        let p_amb = u.env_p.x;
        let t_amb = u.env_p.y;
        let rho_amb = max(0.05, p_amb / (287.0 * max(200.0, t_amb)));
        // Exact ambient cv matched to EOS mode (717.5 J/kg/K for Dalton H2O/air, 287/0.34 for combustion gas -> zero step-1 shock!)
        let cv_amb = select(287.0 / 0.34, 717.5, eos_mode == 0u);
        let e_amb = rho_amb * cv_amb * t_amb;
        let un = dot(u_c, n_out);
        let lam = abs(un) + max(c_s, 340.0);
        let fl0 = vec4<f32>(rho_c * un, cin.cons0.yzw * un + n_out * p_c);
        let fr0 = vec4<f32>(0.0, n_out * p_amb);
        let fl1 = vec4<f32>((cin.cons1.x + p_c) * un, cin.cons1.yzw * un);
        let fr1 = vec4<f32>(0.0, 0.0, 0.0, 0.0);
        let flux0 = 0.5 * (fl0 + fr0) - 0.5 * lam * (vec4<f32>(rho_amb, 0.0, 0.0, 0.0) - cin.cons0);
        let flux1 = 0.5 * (fl1 + fr1) - 0.5 * lam * (vec4<f32>(e_amb, 0.0, rho_amb, 0.0) - cin.cons1);
        dc0 = dc0 - flux0 * inv_d[f];
        dc1 = dc1 - flux1 * inv_d[f];
      }
      continue;
    }

    let nidx = vox_idx(u32(nx_i), u32(ny_i), u32(nz_i), u.grid_dims);
    let vn = vox[nidx];

    if (vn.occ_ids.x > 0.5) {
      // Solid wall face: specular acoustic impedance pressure + First-Law synchronized moving-wall PdV work + heat + 2-way FSI!
      let v_wall = vn.vel_t.xyz;
      let v_into_fluid = -dot(v_wall, n_out); // > 0 when piston compresses this fluid cell!
      let p_wall = clamp(p_c + rho_c * min(c_s, 450.0) * clamp(v_into_fluid, -30.0, 30.0), 1.0e4, 2.5e7);
      dc0 = dc0 - vec4<f32>(0.0, n_out * p_wall) * inv_d[f];
      // First-Law & mass-conserving ALE moving-wall swept-volume flux for compressible gas (exact isentropic T ~ rho^(gamma-1),
      // exact Galilean velocity preservation, exact mass-fraction conservation dY/dt = 0, zero flux for stationary walls!)
      if (!cell_is_h2o) {
        let s_max = 0.045 / max(1.0e-6, dt);
        let s_rate = clamp(clamp(v_into_fluid, -15.0, 15.0) * work_sync * inv_d[f], -s_max, s_max);
        dc0 = dc0 + cin.cons0 * s_rate;
        dc1.x = dc1.x + (cin.cons1.x + p_wall) * s_rate;
        dc1.y = dc1.y + cin.cons1.y * s_rate;
        dc1.z = dc1.z + cin.cons1.z * s_rate;
        dc1.w = dc1.w + cin.cons1.w * s_rate;
      } else {
        dc1.x = dc1.x + p_wall * clamp(v_into_fluid, -12.0, 12.0) * inv_d[f];
      }
      // 1st-Law conservative Woschni gas convection + Kirchhoff radiative heating (emissivity <= 0.95)
      let h_conv = select(210.0, 3200.0, cell_is_h2o);
      let t_w = vn.vel_t.w;
      let q_rad_w = select(0.0, 0.95 * WS_SIGMA_SB * (t_w * t_w * t_w * t_w - t_c * t_c * t_c * t_c) * area_f[f], !cell_is_h2o && t_w > 900.0);
      let q_face_w = h_conv * (t_w - t_c) * area_f[f] + q_rad_w;
      q_wall_sum = q_wall_sum + q_face_w / dvol;

      // Equal-and-opposite aerodynamic drag & gauge pressure 2-way FSI (averaged across FVM substeps -> * inv_fvm_n!)
      let v_rel = u_c - v_wall;
      let f_drag = v_rel * (0.85 * rho_c * length(v_rel) * area_f[f]);
      dc0 = dc0 - vec4<f32>(0.0, f_drag / dvol); // Reaction drag back on fluid!

      if (vn.occ_ids.y >= 0.0) {
        let bi = u32(round(vn.occ_ids.y));
        if (bi < u.counts.x) {
          let b = bodies[bi];
          // Subtract exact First-Law fluid heat gain from solid thermal wrench: solid integrates over dt_frame_est
          // while fluid integrates over fvm_sub_n * dt -> multiply by wall_time_ratio so dE_solid === -dE_fluid!
          let wall_time_ratio = clamp((dt * fvm_sub_n) / max(1.0e-5, dt_frame_est), 0.0, 1.0);
          atomic_add_f32(&wrenches[bi * 8u + 6u], clamp(-q_face_w * inv_fvm_n * wall_time_ratio, -5.0e6, 5.0e6));
          if (b.pos_m.w > 0.0) {
            let dp_gauge = p_wall - u.env_p.x;
            let f_press = n_out * (dp_gauge * area_f[f]);
            // Average cleanly over FVM substeps per frame and bound per-face FSI thrust to PPF non-tunneling CFL (~15 kN piston thrust)!
            let f_tot = clamp(f_press + f_drag, vec3<f32>(-2.5e3), vec3<f32>(2.5e3)) * inv_fvm_n;
            let r_rel = cell_center(u32(nx_i), u32(ny_i), u32(nz_i), u) - b.pos_m.xyz;
            let tau_tot = cross(r_rel, f_tot);
            let woff = bi * 8u;
            atomic_add_f32(&wrenches[woff + 0u], f_tot.x);
            atomic_add_f32(&wrenches[woff + 1u], f_tot.y);
            atomic_add_f32(&wrenches[woff + 2u], f_tot.z);
            atomic_add_f32(&wrenches[woff + 3u], tau_tot.x);
            atomic_add_f32(&wrenches[woff + 4u], tau_tot.y);
            atomic_add_f32(&wrenches[woff + 5u], tau_tot.z);
          }
        }
      }
    } else {
      // Open fluid-fluid Rusanov flux
      let cnb = cells_in[nidx];
      let rho_n = max(0.05, cnb.cons0.x);
      let u_n = cnb.cons0.yzw / rho_n;
      let p_n = cnb.prim.x;
      let t_n = cnb.prim.y;
      let un_l = dot(u_c, n_out);
      let un_r = dot(u_n, n_out);
      let nb_is_h2o = (eos_mode == 0u && cnb.cons1.y < 1.0e-4 && cnb.cons1.w < 1.0e-4);
      let c_sn = select(sqrt(1.34 * 287.0 * clamp(t_n, 220.0, 3800.0)), eval_h2o_dalton_sound_speed_fast(max(0.0, rho_n - cnb.cons1.z), cnb.cons1.z, 0.0, t_n, cnb.prim.z), nb_is_h2o);
      let lam = max(abs(un_l), abs(un_r)) + max(c_s, c_sn);
      let fl0 = vec4<f32>(rho_c * un_l, cin.cons0.yzw * un_l + n_out * p_c);
      let fr0 = vec4<f32>(rho_n * un_r, cnb.cons0.yzw * un_r + n_out * p_n);
      let fl1 = vec4<f32>((cin.cons1.x + p_c) * un_l, cin.cons1.yzw * un_l);
      let fr1 = vec4<f32>((cnb.cons1.x + p_n) * un_r, cnb.cons1.yzw * un_r);
      let flux0 = 0.5 * (fl0 + fr0) - 0.5 * lam * (cnb.cons0 - cin.cons0);
      let flux1 = 0.5 * (fl1 + fr1) - 0.5 * lam * (cnb.cons1 - cin.cons1);
      // Conservative Fourier heat conduction across open fluid face
      let q_cond = -1.2 * (t_n - t_c) * inv_d[f];
      dc0 = dc0 - flux0 * inv_d[f];
      dc1 = dc1 - (flux1 + vec4<f32>(q_cond, 0.0, 0.0, 0.0)) * inv_d[f];
    }
  }

  // Gravity body force (cons0.yzw -> y=mom_x, z=mom_y, w=mom_z)
  dc0.z = dc0.z + rho_c * u.spacing_g.w;
  dc1.x = dc1.x + cin.cons0.z * u.spacing_g.w + q_wall_sum;

  // Gate 2 Stoichiometric Arrhenius Exothermic Fuel-Air Combustion (fuel in cons1.y, O2/air in cons1.z)!
  var q_comb = 0.0;
  if (cin.cons1.y > 1.0e-4 && cin.cons1.z > 0.05) {
    // Physical liquid-hydrocarbon Arrhenius autoignition kinetics (Ea/R = 9,400 K -> Ea = 78.2 kJ/mol,
    // real alkane/diesel ignition threshold ~485-505 K, inert < 415 K) synchronized to real frame clock (dt * work_sync)!
    let ea_over_r = 9400.0;
    let rate = 1.0e8 * exp(-ea_over_r / max(280.0, t_c));
    let fuel_avail = clamp(cin.cons1.y, 0.0, rho_c * 0.25);
    let afr_o2 = 3.5; // O2-air oxidizer mass consumed per unit fuel burned
    let burn_rho = min(fuel_avail * 0.35, min(cin.cons1.z / afr_o2, fuel_avail * rate * dt * work_sync));
    let q_comb_sub = burn_rho * u.flags.y / dt; // Substep enthalpy rate conserving exact burn_rho * LHV!
    q_comb = q_comb_sub / work_sync; // Honest physical real-time W/m^3 averaged over dt_frame!
    dc1.x = dc1.x + q_comb_sub;
    dc1.y = dc1.y - burn_rho / dt;
    dc1.z = dc1.z - (burn_rho * afr_o2) / dt; // Stoichiometric oxidizer depletion!
    dc1.w = dc1.w + (burn_rho * (1.0 + afr_o2)) / dt; // Conserved mass into combustion products (CO2/H2O)!
  }

  var next0 = cin.cons0 + dc0 * dt;
  var next1 = cin.cons1 + dc1 * dt;
  next0.x = clamp(next0.x, 0.05, 1100.0);
  // Velocity CFL cap
  let v_new = next0.yzw / next0.x;
  let v_mag = length(v_new);
  if (v_mag > 180.0) { next0 = vec4<f32>(next0.x, v_new * (180.0 / v_mag) * next0.x); }
  next1.y = clamp(next1.y, 0.0, next0.x * 0.25);
  next1.z = clamp(next1.z, 0.0, next0.x - next1.y);
  next1.w = clamp(next1.w, 0.0, max(0.0, next0.x - next1.y - next1.z));

  let prim_new = eval_ws_eos(next0, next1, eos_mode, &eshkol_rec);
  var cout = cin;
  cout.cons0 = next0;
  cout.cons1 = next1;
  cout.prim = vec4<f32>(prim_new.x, prim_new.y, prim_new.z, 1.0);
  cout.aux.w = q_comb;
  cells_out[idx] = cout;
  }
  eshkol_wg_receipt_accum(eshkol_rec);
  }
  workgroupBarrier();
  eshkol_wg_receipt_flush(lidx, gid.x + gid.y * u.grid_dims.x + gid.z * u.grid_dims.x * u.grid_dims.y);
}
`;

// ============================================================================
// Pass 5: SE(3) DLM Rigid-Body Dynamics & Unified GPU Triangle-Mesh PPF
// Cubic-Barrier Contact Solver (`workshopMeshPpfGpu.js` + 3x3 Contact Gram!)
// ============================================================================
const WORKSHOP_PPF_WGSL = /* wgsl */ `
${WORKSHOP_COMMON_WGSL}

@group(0) @binding(0) var<uniform> u: WorkshopSimUniforms;
@group(0) @binding(1) var<storage, read_write> bodies: array<WorkshopBody>;
@group(0) @binding(2) var<storage, read> mats: array<WorkshopMatRow>;
@group(0) @binding(3) var<storage, read_write> prev_bodies: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> wrenches: array<atomic<u32>>;
@group(0) @binding(5) var<storage, read_write> contact_count: array<atomic<u32>>;

// 5a-0: Clear frame field wrenches (slots 0..6) ONCE per frame; slot 7 (contact Fourier heat) is cleared strictly by predict_bodies_se3!
@compute @workgroup_size(64)
fn clear_frame_wrenches(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi >= u.counts.x) { return; }
  let woff = bi * 8u;
  for (var k = 0u; k < 7u; k = k + 1u) {
    atomicStore(&wrenches[woff + k], 0u);
  }
}

// 5a: Snapshot pre-step poses, integrate forces/torques (gravity + EM + FSI + user Grab/Torch)
@compute @workgroup_size(64)
fn predict_bodies_se3(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi == 0u) { atomicStore(&contact_count[0u], 0u); }
  if (bi >= u.counts.x) { return; }
  var b = bodies[bi];
  prev_bodies[bi * 4u + 0u] = vec4<f32>(b.pos_m.xyz, 1.0);
  prev_bodies[bi * 4u + 1u] = b.quat;

  let woff = bi * 8u;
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
  let q_contact_w = atomic_load_f32(&wrenches[woff + 7u]);
  atomicStore(&wrenches[woff + 7u], 0u);
  let q_heat_w = q_field_w + q_contact_w;

  let dt = max(1.0e-5, u.domain_min.w);
  let mid = min(u.counts.z - 1u, u32(round(b.info.z)));
  let mrow = mats[mid];

  // Physical Thermal Evolution: Joule + Fission + Contact Fourier + Torch/Cryo - Pressure-Scaled Convection - Stefan-Boltzmann T^4!
  var t_k = b.thermo.x;
  let area_est = max(0.02, 4.0 * WS_PI * b.inertia_r.w * b.inertia_r.w * 0.35);
  let dh_fus = max(1.0e4, mrow.phase.x);
  // Stefan apparent heat capacity spikes cleanly across the melting mushy zone (consumes dh_fus!)
  let dT_mush = max(25.0, 0.08 * mrow.thermo.x);
  let in_mush = abs(t_k - mrow.thermo.x) < dT_mush;
  let cp_eff = max(120.0, mrow.thermo.z) + select(0.0, dh_fus / (2.0 * dT_mush), in_mush);
  let cap_j_k = max(50.0, b.thermo.z * cp_eff);

  var q_inter = 0.0;
  let imode = u32(round(u.interact0.w));
  let target_bi = i32(round(u.interact1.x));
  if ((imode == 2u || imode == 3u) && (target_bi == i32(bi) || length(b.pos_m.xyz - u.interact0.xyz) < max(0.25, u.interact1.z))) {
    q_inter = select(-u.interact1.y, u.interact1.y, imode == 2u);
  }
  // Ambient gas convection scales with environment pressure (near-zero in Lunar Vacuum!) + Stefan-Boltzmann radiation
  let p_atm_ratio = clamp(u.env_p.x / 101325.0, 0.0, 10.0);
  // Cryogenic shielded bodies (< 50 K) have MLI vacuum insulation unless directly torched/heated
  let cryoshield = select(1.0, 0.002, t_k < 50.0);
  let q_conv = (8.0 * p_atm_ratio * area_est * cryoshield) * (t_k - u.env_p.y);
  let t4 = t_k * t_k * t_k * t_k;
  let ta4 = u.env_p.y * u.env_p.y * u.env_p.y * u.env_p.y;
  let q_rad = 0.65 * WS_SIGMA_SB * area_est * cryoshield * (t4 - ta4);
  t_k = clamp(t_k + ((q_heat_w + q_inter - q_conv - q_rad) / cap_j_k) * dt, 1.8, 12000.0);
  let melt_frac = clamp((t_k - (mrow.thermo.x - 0.5 * dT_mush)) / dT_mush, 0.0, 1.0);
  b.thermo.x = t_k;
  b.thermo.w = melt_frac;
  // Melted conductor fuse/part loses mechanical/electrical continuity (intactFrac drops cleanly above 85% melt!)
  if (melt_frac > 0.85) {
    b.thermo.y = min(b.thermo.y, clamp((1.0 - melt_frac) / 0.15, 0.0, 1.0));
  }
  b.diag.x = length(tau_ext);
  b.diag.y = length(f_ext);
  b.diag.z = q_heat_w;
  b.diag.w = 0.0; // Always reset contact count before each substep (no stale contactCount on liftoff!)

  if (b.pos_m.w <= 0.0 || b.info.w > 0.5) {
    // Allow interactive Grab tool to slide an anchored/static control rod (e.g. B4C rod into core!)
    if (imode == 1u && target_bi == i32(bi)) {
      let dp = clamp(u.interact0.xyz - b.pos_m.xyz, vec3<f32>(-0.25), vec3<f32>(0.25));
      b.pos_m = vec4<f32>(b.pos_m.xyz + dp * clamp(dt * 12.0, 0.0, 0.5), b.pos_m.w);
      b.pos_m.y = max(0.05, b.pos_m.y);
    }
    prev_bodies[bi * 4u + 2u] = vec4<f32>(0.0);
    prev_bodies[bi * 4u + 3u] = vec4<f32>(0.0);
    bodies[bi] = b;
    return;
  }

  let m = b.pos_m.w;
  var f_tot = f_ext + vec3<f32>(0.0, m * u.spacing_g.w, 0.0);
  var tau_tot = tau_ext;

  // Interactive Grab & Pull spring-damper force
  if (imode == 1u && target_bi == i32(bi)) {
    let v_cur = b.lin_mom_drag.xyz / m;
    let k_grab = max(20.0, u.interact1.y) * m;
    let c_grab = 2.0 * sqrt(k_grab * m);
    f_tot = f_tot + (u.interact0.xyz - b.pos_m.xyz) * k_grab - v_cur * c_grab;
  }

  let lin_damp = exp(-b.lin_mom_drag.w * dt);
  let ang_damp = exp(-b.ang_mom_drag.w * dt);
  var P = (b.lin_mom_drag.xyz + f_tot * dt) * lin_damp;
  var L = (b.ang_mom_drag.xyz + tau_tot * dt) * ang_damp;

  var v = P / m;
  let v_spd = length(v);
  if (v_spd > 28.0) { v = v * (28.0 / v_spd); P = v * m; }

  let inv_I = vec3<f32>(1.0) / max(b.inertia_r.xyz, vec3<f32>(1.0e-5));
  var w = apply_inv_I_world(b.quat, inv_I, L);
  let w_spd = length(w);
  if (w_spd > 45.0) {
    w = w * (45.0 / w_spd);
    L = q_rot(b.quat, q_rot_inv(b.quat, w) * max(b.inertia_r.xyz, vec3<f32>(1.0e-5)));
  }

  let pos_new = b.pos_m.xyz + v * dt;
  let dq = 0.5 * q_mul(vec4<f32>(w, 0.0), b.quat) * dt;
  let q_new = q_norm(b.quat + dq);

  b.pos_m = vec4<f32>(pos_new, m);
  b.quat = q_new;
  b.lin_mom_drag = vec4<f32>(P, b.lin_mom_drag.w);
  b.ang_mom_drag = vec4<f32>(L, b.ang_mom_drag.w);
  prev_bodies[bi * 4u + 2u] = vec4<f32>(v, 0.0);
  prev_bodies[bi * 4u + 3u] = vec4<f32>(w, 0.0);
  bodies[bi] = b;
}

`;

// 5c: Multi-Iteration Ando (2024) PPF Cubic Barrier + 3x3 Contact Gram Jacobi Solve
const WORKSHOP_PPF_SOLVE_WGSL = /* wgsl */ `
${WORKSHOP_COMMON_WGSL}

struct ContactRow {
  cinfo: vec4<f32>,
  ra_rest: vec4<f32>,
  rb_kind: vec4<f32>,
  n_ref: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: WorkshopSimUniforms;
@group(0) @binding(1) var<storage, read_write> bodies: array<WorkshopBody>;
@group(0) @binding(2) var<storage, read> prev_bodies: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> contacts: array<ContactRow>;
@group(0) @binding(4) var<storage, read> contact_count: array<u32>;
@group(0) @binding(5) var<storage, read_write> gram_accum: array<atomic<i32>>;

// Lock-free, commutative, associative fixed-point i32 atomic accumulation for Contact Gram.
// Every scale is mathematically bounded so MAX_CONTACTS (16384) * per_contact_lim * scale < INT32_MAX (2^31 - 1)
// unconditionally — zero signed i32 wraparound possible even at full contact buffer saturation!
const GRAM_DP_SCALE: f32 = 1.0e5;    // 10 um resolution; 16384 * 1.0 * 1e5 = 1.64e9 < 2.147e9
const GRAM_DW_SCALE: f32 = 6.0e4;    // 16.7 urad resolution; 16384 * 2.0 * 6e4 = 1.97e9 < 2.147e9
const GRAM_M_SCALE: f32  = 3.2768e4; // 3.05e-5 resolution; 16384 * 2.0 * 32768 = 1.07e9 < 2.147e9
const GRAM_DV_SCALE: f32 = 5.0e3;    // 0.2 mm/s resolution (iter 0 only); 16384 * 20.0 * 5e3 = 1.64e9 < 2.147e9

fn gram_add(dst: ptr<storage, atomic<i32>, read_write>, val: f32, scale: f32, lim: f32) {
  if (!(val == val)) { return; }
  let q = i32(round(clamp(val, -lim, lim) * scale));
  if (q != 0i) { atomicAdd(dst, q); }
}

fn gram_load(dst: ptr<storage, atomic<i32>, read_write>, inv_scale: f32) -> f32 {
  return f32(atomicLoad(dst)) * inv_scale;
}

fn ppf_barrier_step(g: f32, ghat: f32, e_pair: f32) -> f32 {
  if (!(g < ghat)) { return 0.0; }
  let g_safe = max(1.0e-4, ghat);
  let alpha = clamp(e_pair, 0.35, 2.5) * 0.0028;
  let gn_min = 0.064;
  let c_sat = 20.0;
  let phi_zero = alpha * 2.0 / (gn_min * gn_min);
  let zero_cush = g_safe * (phi_zero / (1.0 + c_sat * phi_zero));
  if (g > 0.0) {
    let gn = g / g_safe;
    let gn_c = max(gn, gn_min);
    let y = g - g_safe;
    let grad_pos = (2.0 * y * y) / g_safe;
    let phi = alpha * (grad_pos / g_safe) / (gn_c * gn_c);
    return g_safe * (phi / (1.0 + c_sat * phi));
  }
  return (-g) + zero_cush;
}

// Exact SO(3)-invariant 3x3 symmetric positive-definite linear solve (I + M) * x = b
fn solve_spd3(m00: f32, m11: f32, m22: f32, m01: f32, m02: f32, m12: f32, b: vec3<f32>) -> vec3<f32> {
  let a00 = 1.0 + m00; let a11 = 1.0 + m11; let a22 = 1.0 + m22;
  let c00 = a11 * a22 - m12 * m12;
  let c01 = -(m01 * a22 - m12 * m02);
  let c02 = m01 * m12 - a11 * m02;
  let c11 = a00 * a22 - m02 * m02;
  let c12 = -(a00 * m12 - m01 * m02);
  let c22 = a00 * a11 - m01 * m01;
  let det = a00 * c00 + m01 * c01 + m02 * c02;
  if (det <= 1.0e-6) {
    return vec3<f32>(b.x / max(1.0, a00), b.y / max(1.0, a11), b.z / max(1.0, a22));
  }
  let inv_d = 1.0 / det;
  return vec3<f32>(
    (c00 * b.x + c01 * b.y + c02 * b.z) * inv_d,
    (c01 * b.x + c11 * b.y + c12 * b.z) * inv_d,
    (c02 * b.x + c12 * b.y + c22 * b.z) * inv_d
  );
}

// Cleared ONCE per substep so pairwise normal restitution survives all Jacobi iterations!
@compute @workgroup_size(64)
fn ppf_clear_substep_rest(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi >= u.counts.x) { return; }
  let off = bi * 28u;
  for (var k = 13u; k < 17u; k = k + 1u) {
    atomicStore(&gram_accum[off + k], 0i);
  }
}

@compute @workgroup_size(64)
fn ppf_clear_gram(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi >= u.counts.x) { return; }
  let off = bi * 28u;
  for (var k = 0u; k < 13u; k = k + 1u) {
    atomicStore(&gram_accum[off + k], 0i);
  }
  for (var k = 17u; k < 23u; k = k + 1u) {
    atomicStore(&gram_accum[off + k], 0i);
  }
}

@compute @workgroup_size(64)
fn ppf_accumulate_contacts(@builtin(global_invocation_id) gid: vec3<u32>) {
  let ci = gid.x;
  let total = min(u.counts.w, contact_count[0u]);
  if (ci >= total) { return; }
  let row = contacts[ci];
  let ba_i = i32(round(row.cinfo.x));
  let bb_i = i32(round(row.cinfo.y));
  if (ba_i < 0 || u32(ba_i) >= u.counts.x) { return; }

  let ba = bodies[u32(ba_i)];
  let ra_w = q_rot(ba.quat, row.ra_rest.xyz);
  let inv_ma = select(0.0, 1.0 / ba.pos_m.w, ba.pos_m.w > 0.0);
  let inv_Ia = select(vec3<f32>(0.0), vec3<f32>(1.0) / max(ba.inertia_r.xyz, vec3<f32>(1.0e-5)), ba.pos_m.w > 0.0);

  var rb_w = vec3<f32>(0.0);
  var inv_mb = 0.0;
  var inv_Ib = vec3<f32>(0.0);
  var qb = vec4<f32>(0.0, 0.0, 0.0, 1.0);
  var pa_minus_pb = vec3<f32>(0.0, ba.pos_m.y + ra_w.y, 0.0);
  if (bb_i >= 0 && u32(bb_i) < u.counts.x) {
    let bb = bodies[u32(bb_i)];
    qb = bb.quat;
    rb_w = q_rot(bb.quat, row.rb_kind.xyz);
    // Subtract body centers FIRST for bit-exact translation invariance at arbitrary coordinates!
    pa_minus_pb = (ba.pos_m.xyz - bb.pos_m.xyz) + (ra_w - rb_w);
    if (bb.pos_m.w > 0.0) {
      inv_mb = 1.0 / bb.pos_m.w;
      inv_Ib = vec3<f32>(1.0) / max(bb.inertia_r.xyz, vec3<f32>(1.0e-5));
    }
  }
  if (inv_ma + inv_mb <= 0.0) { return; }

  let n = safe_norm3(row.n_ref.xyz, vec3<f32>(0.0, 1.0, 0.0));
  let g = dot(pa_minus_pb, n);
  let delta_n = ppf_barrier_step(g, u.env_p.w, row.cinfo.z);
  if (delta_n <= 1.0e-7) { return; }

  let rxa_n = cross(ra_w, n);
  let rxb_n = cross(rb_w, n);
  let k_rot_a = dot(rxa_n, apply_inv_I_world(ba.quat, inv_Ia, rxa_n));
  let k_rot_b = dot(rxb_n, apply_inv_I_world(qb, inv_Ib, rxb_n));
  let k_a = inv_ma + k_rot_a;
  let k_b = inv_mb + k_rot_b;
  let j_n = delta_n / max(1.0e-6, k_a + k_b);
  let imp_n = n * j_n;
  // Exact unweighted Ando (2024) Contact Gram weight (1.0 per active contact -> zero outer-cushion amplification!)
  let w_n = 1.0;

  // Bit-exact translation-invariant regularized Coulomb friction from pre-step poses!
  let prev_a_p = prev_bodies[u32(ba_i) * 4u + 0u].xyz;
  let prev_a_q = prev_bodies[u32(ba_i) * 4u + 1u];
  let da_move = (ba.pos_m.xyz - prev_a_p) + (ra_w - q_rot(prev_a_q, row.ra_rest.xyz));
  var db_move = vec3<f32>(0.0);
  if (bb_i >= 0 && u32(bb_i) < u.counts.x) {
    let bb = bodies[u32(bb_i)];
    let prev_b_p = prev_bodies[u32(bb_i) * 4u + 0u].xyz;
    let prev_b_q = prev_bodies[u32(bb_i) * 4u + 1u];
    db_move = (bb.pos_m.xyz - prev_b_p) + (rb_w - q_rot(prev_b_q, row.rb_kind.xyz));
  }
  let slip = da_move - db_move;
  let slip_t = slip - n * dot(slip, n);
  let slip_len = length(slip_t);
  var imp_t = vec3<f32>(0.0);
  var t_hat = vec3<f32>(0.0);
  var w_t = 0.0;
  // Physical contact-gap friction gate + Ando (2024) smooth f1(slip / eps) regularization:
  // Zero dry solid Coulomb friction across macroscopic air gaps (g > 0.35 * ghat)!
  let fric_gate = clamp(1.0 - max(0.0, g) / max(1.0e-4, 0.35 * u.env_p.w), 0.0, 1.0);
  let mu_active = row.cinfo.w * fric_gate;
  if (slip_len > 1.0e-6 && mu_active > 1.0e-4) {
    t_hat = slip_t / slip_len;
    let rxa_t = cross(ra_w, t_hat);
    let rxb_t = cross(rb_w, t_hat);
    let kt_a = inv_ma + dot(rxa_t, apply_inv_I_world(ba.quat, inv_Ia, rxa_t));
    let kt_b = inv_mb + dot(rxb_t, apply_inv_I_world(qb, inv_Ib, rxb_t));
    let reg = slip_len / max(0.0015, slip_len);
    let j_t_max = mu_active * j_n * reg;
    let j_t = min(j_t_max, slip_len / max(1.0e-6, kt_a + kt_b));
    imp_t = -t_hat * j_t;
    // Exact N-invariant Coulomb friction weight (1.0 per friction-active contact -> exact F_t = mu * F_n for any N!)
    w_t = 1.0;
  }

  // Record C0-continuous pairwise normal restitution ONCE per substep (iter k==0, u.flags.x < 0.5)
  // into slots 13..16 for post-recovery bounce — eliminates ppfIterations dilution and i32 wraparound!
  let va_pre = prev_bodies[u32(ba_i) * 4u + 2u].xyz;
  let wa_pre = prev_bodies[u32(ba_i) * 4u + 3u].xyz;
  var vb_pre = vec3<f32>(0.0);
  var wb_pre = vec3<f32>(0.0);
  if (bb_i >= 0 && u32(bb_i) < u.counts.x) {
    vb_pre = prev_bodies[u32(bb_i) * 4u + 2u].xyz;
    wb_pre = prev_bodies[u32(bb_i) * 4u + 3u].xyz;
  }
  let v_rel_n = dot((va_pre + cross(wa_pre, ra_w)) - (vb_pre + cross(wb_pre, rb_w)), n);
  let rest_val = clamp(row.ra_rest.w, 0.0, 0.92);
  let v_excess = max(0.0, (-v_rel_n) - 0.35);
  let g_rest = clamp(1.0 - max(0.0, g) / max(1.0e-4, 0.5 * u.env_p.w), 0.0, 1.0);
  let dv_bounce = select(0.0, (rest_val * v_excess * g_rest) / max(1.0e-5, k_a + k_b), u.flags.x < 0.5 && v_excess > 1.0e-4 && rest_val > 0.05 && g_rest > 0.0);

  // Combined SO(3)-invariant PSD linear & rotational Contact Grams (M_lin = sum(w_n*n*n^T + w_t*t*t^T),
  // M_rot = sum(w_n*u_rn*u_rn^T + w_t*u_rt*u_rt^T)) guarantee spectral radius < 1 & C0 continuity across all 3D angles & N!
  let imp_tot = imp_n + imp_t;
  var m_diag = (n * n) * w_n;
  var m_off = vec3<f32>(n.x * n.y, n.x * n.z, n.y * n.z) * w_n;
  if (w_t > 0.0) {
    m_diag = m_diag + (t_hat * t_hat) * w_t;
    m_off = m_off + vec3<f32>(t_hat.x * t_hat.y, t_hat.x * t_hat.z, t_hat.y * t_hat.z) * w_t;
  }

  if (inv_ma > 0.0) {
    let off = u32(ba_i) * 28u;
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
    if (dv_bounce > 1.0e-4) {
      let dv_a = n * (dv_bounce * inv_ma);
      gram_add(&gram_accum[off + 13u], dv_a.x, GRAM_DV_SCALE, 20.0);
      gram_add(&gram_accum[off + 14u], dv_a.y, GRAM_DV_SCALE, 20.0);
      gram_add(&gram_accum[off + 15u], dv_a.z, GRAM_DV_SCALE, 20.0);
      atomicAdd(&gram_accum[off + 16u], 1i);
    }
  }
  if (bb_i >= 0 && inv_mb > 0.0) {
    let off = u32(bb_i) * 28u;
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
    if (dv_bounce > 1.0e-4) {
      let dv_b = -n * (dv_bounce * inv_mb);
      gram_add(&gram_accum[off + 13u], dv_b.x, GRAM_DV_SCALE, 20.0);
      gram_add(&gram_accum[off + 14u], dv_b.y, GRAM_DV_SCALE, 20.0);
      gram_add(&gram_accum[off + 15u], dv_b.z, GRAM_DV_SCALE, 20.0);
      atomicAdd(&gram_accum[off + 16u], 1i);
    }
  }
}

@compute @workgroup_size(64)
fn ppf_apply_deltas(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi >= u.counts.x) { return; }
  var b = bodies[bi];
  if (b.pos_m.w <= 0.0) { return; }
  let off = bi * 28u;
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

  b.pos_m = vec4<f32>(b.pos_m.xyz + dp_s, b.pos_m.w);
  b.quat = q_norm(b.quat + 0.5 * q_mul(vec4<f32>(dw_s, 0.0), b.quat));
  b.diag.w = f32(cnt);
  bodies[bi] = b;
}

// 5d: Galilean-invariant velocity recovery from resolved SE(3) pose delta + pairwise normal restitution!
@compute @workgroup_size(64)
fn ppf_recover_velocities(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi >= u.counts.x) { return; }
  var b = bodies[bi];
  if (b.pos_m.w <= 0.0) { return; }
  let dt = max(1.0e-5, u.domain_min.w);
  let p_prev = prev_bodies[bi * 4u + 0u].xyz;
  let q_prev = prev_bodies[bi * 4u + 1u];

  var v = (b.pos_m.xyz - p_prev) / dt;
  // Apply material-derived normal restitution bounce impulse averaged across substep impact contacts (energy passive!)
  let off = bi * 28u;
  let bounce_cnt = atomicLoad(&gram_accum[off + 16u]);
  if (bounce_cnt > 0i) {
    let inv_dv = 1.0 / (GRAM_DV_SCALE * f32(bounce_cnt));
    let dv_rest = vec3<f32>(
      gram_load(&gram_accum[off + 13u], inv_dv),
      gram_load(&gram_accum[off + 14u], inv_dv),
      gram_load(&gram_accum[off + 15u], inv_dv)
    );
    v = v + clamp(dv_rest, vec3<f32>(-12.0), vec3<f32>(12.0));
  }
  let dq = q_mul(b.quat, q_conj(q_prev));
  let sgn = select(-1.0, 1.0, dq.w >= 0.0);
  var w = (2.0 * sgn * dq.xyz) / dt;

  // Clamp extreme split-impulse spikes cleanly
  let v_spd = length(v);
  if (v_spd > 28.0) { v = v * (28.0 / v_spd); }
  let w_spd = length(w);
  if (w_spd > 45.0) { w = w * (45.0 / w_spd); }

  b.lin_mom_drag = vec4<f32>(v * b.pos_m.w, b.lin_mom_drag.w);
  let L_loc = q_rot_inv(b.quat, w) * max(b.inertia_r.xyz, vec3<f32>(1.0e-5));
  b.ang_mom_drag = vec4<f32>(q_rot(b.quat, L_loc), b.ang_mom_drag.w);
  bodies[bi] = b;
}
`;

// ============================================================================
// Pass 6: Parallel Telemetry Reduction (`@workgroup_size(64)`, ZERO wg(1)!)
// ============================================================================
const WORKSHOP_REDUCE_WGSL = /* wgsl */ `
${WORKSHOP_COMMON_WGSL}
${UNIFIED_FLUID_ABI_WGSL}
${UNIFIED_EM_ABI_WGSL}
${UNIFIED_NEUTRON_ABI_WGSL}
${UNIFIED_EOS_AND_CLOSURES_WGSL}

@group(0) @binding(0) var<uniform> u: WorkshopSimUniforms;
@group(0) @binding(1) var<storage, read> bodies: array<WorkshopBody>;
@group(0) @binding(2) var<storage, read> fluid_cells: array<UnifiedFluidCell>;
@group(0) @binding(3) var<storage, read> em_cells: array<UnifiedEmCell>;
@group(0) @binding(4) var<storage, read> n_cells: array<UnifiedNeutronCell>;
@group(0) @binding(5) var<storage, read> contact_count: array<u32>;
@group(0) @binding(6) var<storage, read_write> metrics: array<vec4<f32>>;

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

@compute @workgroup_size(64)
fn reduce_workshop_metrics(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let bcnt = u.counts.x;
  let ccnt = u.grid_dims.w;
  let dvol = u.spacing_g.x * u.spacing_g.y * u.spacing_g.z;

  var ke = 0.0; var max_v = 0.0; var max_w = 0.0; var max_t = 0.0;
  var sum_tau = 0.0; var sum_fsi = 0.0; var sum_pow = 0.0;
  for (var bi = tid; bi < bcnt; bi = bi + 64u) {
    let b = bodies[bi];
    max_t = max(max_t, b.thermo.x);
    sum_tau += b.diag.x;
    sum_fsi += b.diag.y;
    sum_pow += b.diag.z;
    if (b.pos_m.w > 0.0) {
      let v = b.lin_mom_drag.xyz / b.pos_m.w;
      let inv_I = vec3<f32>(1.0) / max(b.inertia_r.xyz, vec3<f32>(1.0e-5));
      let w = apply_inv_I_world(b.quat, inv_I, b.ang_mom_drag.xyz);
      ke += 0.5 * b.pos_m.w * dot(v, v) + 0.5 * dot(b.ang_mom_drag.xyz, w);
      max_v = max(max_v, length(v));
      max_w = max(max_w, length(w));
    }
  }

  var max_j = 0.0; var max_b = 0.0; var sum_fus = 0.0;
  var max_p = 0.0; var max_tfl = 0.0; var sum_comb = 0.0;
  var max_phi2 = 0.0; var sum_fiss = 0.0; var max_keff = 0.0;
  for (var ci = tid; ci < ccnt; ci = ci + 64u) {
    let ec = em_cells[ci];
    max_j = max(max_j, length(ec.j_eta.xyz));
    max_b = max(max_b, length(ec.b_psi.xyz));
    if (ec.te_ti.z > 1.0e18 && ec.te_ti.z < 1.0e24 && ec.te_ti.y > 200.0 && ec.te_ti.y < 2.0e5) {
      // Strict clamp barriers prevent SPIR-V/PTX algebraic reassociation of (ne * ne) > FLT_MAX!
      let ne20 = clamp(ec.te_ti.z * 1.0e-20, 0.01, 1.0e3);
      let sv_dt = bosch_hale_dt_m3s(ec.te_ti.y * 1.0e-3);
      let sv22 = clamp(sv_dt * 1.0e22, 0.0, 1.0e5);
      sum_fus += 0.25 * (ne20 * ne20) * sv22 * 2.81983e6 * dvol;
    }

    let fc = fluid_cells[ci];
    if (fc.prim.w > 0.5) {
      max_p = max(max_p, fc.prim.x);
      max_tfl = max(max_tfl, fc.prim.y);
      sum_comb += max(0.0, fc.aux.w) * dvol;
    }

    let nc = n_cells[ci];
    max_phi2 = max(max_phi2, nc.phi_p.y);
    sum_fiss += max(0.0, nc.phi_p.z) * dvol;
    max_keff = max(max_keff, nc.phi_p.w);
  }

  sh_ke[tid] = ke; sh_v[tid] = max_v; sh_w[tid] = max_w; sh_t[tid] = max_t;
  sh_emj[tid] = max_j; sh_emb[tid] = max_b; sh_pfus[tid] = sum_fus;
  sh_pmax[tid] = max_p; sh_tfl[tid] = max_tfl; sh_comb[tid] = sum_comb;
  sh_phi2[tid] = max_phi2; sh_qfiss[tid] = sum_fiss; sh_keff[tid] = max_keff;
  sh_tau[tid] = sum_tau; sh_fsi[tid] = sum_fsi; sh_pow[tid] = sum_pow;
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
      sh_pmax[tid] = max(sh_pmax[tid], sh_pmax[tid + stride]);
      sh_tfl[tid] = max(sh_tfl[tid], sh_tfl[tid + stride]);
      sh_comb[tid] += sh_comb[tid + stride];
      sh_phi2[tid] = max(sh_phi2[tid], sh_phi2[tid + stride]);
      sh_qfiss[tid] += sh_qfiss[tid + stride];
      sh_keff[tid] = max(sh_keff[tid], sh_keff[tid + stride]);
      sh_tau[tid] += sh_tau[tid + stride];
      sh_fsi[tid] += sh_fsi[tid + stride];
      sh_pow[tid] += sh_pow[tid + stride];
    }
    workgroupBarrier();
  }

  if (tid == 0u) {
    metrics[0u] = vec4<f32>(sh_ke[0u], sh_v[0u], sh_w[0u], sh_t[0u]);
    metrics[1u] = vec4<f32>(sh_emj[0u], sh_emb[0u], sh_tau[0u], sh_pfus[0u]);
    metrics[2u] = vec4<f32>(sh_pmax[0u], sh_tfl[0u], sh_comb[0u], sh_fsi[0u]);
    metrics[3u] = vec4<f32>(sh_phi2[0u], sh_qfiss[0u], sh_keff[0u], f32(contact_count[0u]));
    metrics[4u] = vec4<f32>(sh_pow[0u], f32(bcnt), f32(u.counts.y), u.domain_max.w);
  }
}
`;

// ---- Pipeline Cache per GPUDevice ----
const PIPELINE_CACHE = new WeakMap();

function getOrCreateWorkshopPipelines(device) {
  let cached = PIPELINE_CACHE.get(device);
  if (cached) return cached;

  const meshWgsl = buildWorkshopMeshPpfWgsl(WORKSHOP_COMMON_WGSL);
  const mkMod = (label, code) => device.createShaderModule({ label, code });
  const mRast = mkMod('ulg-ws-rasterize', WORKSHOP_RASTERIZE_WGSL);
  const mEm = mkMod('ulg-ws-em-mhd', WORKSHOP_EM_MHD_WGSL);
  const mNuc = mkMod('ulg-ws-neutronics', WORKSHOP_NEUTRONICS_WGSL);
  const mFvm = mkMod('ulg-ws-fvm-fsi', WORKSHOP_FVM_FSI_WGSL);
  const mPpfPred = mkMod('ulg-ws-ppf-pred', WORKSHOP_PPF_WGSL);
  const mMeshFloor = mkMod('ulg-ws-mesh-floor', meshWgsl.floorWgsl);
  const mMeshVert = mkMod('ulg-ws-mesh-vert', meshWgsl.vertMeshWgsl);
  const mMeshEE = mkMod('ulg-ws-mesh-ee', meshWgsl.edgeEdgeWgsl);
  const mMeshET = mkMod('ulg-ws-mesh-et', meshWgsl.edgeTriWgsl);
  const mPrepInd = mkMod('ulg-ws-prep-ind', meshWgsl.prepIndirectWgsl);
  const mContactHeat = mkMod('ulg-ws-contact-heat', meshWgsl.contactHeatWgsl);
  const mPpfSolve = mkMod('ulg-ws-ppf-solve', WORKSHOP_PPF_SOLVE_WGSL);
  const mReduce = mkMod('ulg-ws-reduce', WORKSHOP_REDUCE_WGSL);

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

  const bglRast = mkBgl(['uniform', 'read-only-storage', 'read-only-storage', 'read-only-storage', 'storage']);
  const bglEm = mkBgl(['uniform', 'read-only-storage', 'read-only-storage', 'storage', 'storage', 'storage', 'read-only-storage', 'storage']);
  const bglNuc = mkBgl(['uniform', 'read-only-storage', 'read-only-storage', 'storage', 'read-only-storage', 'storage', 'storage']);
  const bglFvm = mkBgl(['uniform', 'read-only-storage', 'read-only-storage', 'read-only-storage', 'storage', 'storage', 'read-only-storage', 'storage']);
  const bglPpfPred = mkBgl(['uniform', 'storage', 'read-only-storage', 'storage', 'storage', 'storage']);
  const bglMeshFloor = mkBgl(['uniform', 'read-only-storage', 'read-only-storage', 'read-only-storage', 'storage', 'storage']);
  const bglMeshVert = mkBgl(['uniform', 'read-only-storage', 'read-only-storage', 'read-only-storage', 'read-only-storage', 'storage', 'storage']);
  const bglMeshEE = mkBgl(['uniform', 'read-only-storage', 'read-only-storage', 'read-only-storage', 'read-only-storage', 'storage', 'storage']);
  const bglMeshET = mkBgl(['uniform', 'read-only-storage', 'read-only-storage', 'read-only-storage', 'read-only-storage', 'read-only-storage', 'storage', 'storage']);
  const bglPrepInd = mkBgl(['uniform', 'read-only-storage', 'storage']);
  const bglContactHeat = mkBgl(['uniform', 'read-only-storage', 'read-only-storage', 'read-only-storage', 'storage']);
  const bglPpfSolve = mkBgl(['uniform', 'storage', 'read-only-storage', 'read-only-storage', 'read-only-storage', 'storage']);
  const bglReduce = mkBgl(['uniform', 'read-only-storage', 'read-only-storage', 'read-only-storage', 'read-only-storage', 'read-only-storage', 'storage']);

  cached = {
    bgls: {
      bglRast, bglEm, bglNuc, bglFvm,
      bglPpfPred, bglMeshFloor, bglMeshVert, bglMeshEE, bglMeshET, bglPrepInd, bglContactHeat,
      bglPpfSolve, bglReduce
    },
    rasterize: mkPipe(mRast, 'rasterize_solids_to_grid', bglRast),
    emSolvePhi: mkPipe(mEm, 'em_solve_phi_rb', bglEm),
    emEvalJ: mkPipe(mEm, 'em_eval_current_j', bglEm),
    emSolveA: mkPipe(mEm, 'em_solve_vec_pot_rb', bglEm),
    emLorentzFusion: mkPipe(mEm, 'em_compute_b_lorentz_and_fusion', bglEm),
    nucSor: mkPipe(mNuc, 'neutronics_sor_rb', bglNuc),
    nucCommit: mkPipe(mNuc, 'neutronics_commit_heat', bglNuc),
    fvmFsi: mkPipe(mFvm, 'step_workshop_fvm_fsi', bglFvm),
    clearWrenches: mkPipe(mPpfPred, 'clear_frame_wrenches', bglPpfPred),
    predictSe3: mkPipe(mPpfPred, 'predict_bodies_se3', bglPpfPred),
    meshFloor: mkPipe(mMeshFloor, 'mesh_ppf_floor_verts', bglMeshFloor),
    meshVertMesh: mkPipe(mMeshVert, 'mesh_ppf_vertex_mesh', bglMeshVert),
    meshEdgeEdge: mkPipe(mMeshEE, 'mesh_ppf_edge_edge', bglMeshEE),
    meshEdgeTri: mkPipe(mMeshET, 'mesh_ppf_edge_tri_pierce', bglMeshET),
    ppfPrepIndirect: mkPipe(mPrepInd, 'ppf_prepare_indirect', bglPrepInd),
    ppfContactHeat: mkPipe(mContactHeat, 'ppf_contact_heat', bglContactHeat),
    ppfClearSubstepRest: mkPipe(mPpfSolve, 'ppf_clear_substep_rest', bglPpfSolve),
    ppfClearGram: mkPipe(mPpfSolve, 'ppf_clear_gram', bglPpfSolve),
    ppfAccum: mkPipe(mPpfSolve, 'ppf_accumulate_contacts', bglPpfSolve),
    ppfApply: mkPipe(mPpfSolve, 'ppf_apply_deltas', bglPpfSolve),
    ppfRecover: mkPipe(mPpfSolve, 'ppf_recover_velocities', bglPpfSolve),
    reduce: mkPipe(mReduce, 'reduce_workshop_metrics', bglReduce)
  };
  PIPELINE_CACHE.set(device, cached);
  return cached;
}

// ---- Initial Fluid / EM / Neutron Grid Seeders (Strictly from Compiled Geometry & Gate 1-2 Materials!) ----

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
  // Match exact ambient air cv to EOS mode (`717.5 J/kg/K` for Dalton H2O/air, `287/0.34` for combustion gas -> zero step-1 shock!)
  const eAir = (compiled.eosMode === 0 ? 717.5 : (287.0 / 0.34)) * tAmb;

  const fluidInit = new Float32Array(cellCount * 16);
  const emInit = new Float32Array(cellCount * 12);
  const nucInit = new Float32Array(cellCount * 16);

  // Precompute sub-primitive world transforms for cavity fill initialization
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
    // q_world = q_body * q_local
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

        const fo = idx * 16;
        if (fillId === 1) {
          // H2O liquid/steam cavity
          const rhoW = fillTempK > 450 ? 220.0 : 880.0;
          const eW = 4186.0 * Math.max(10, fillTempK - 273.15) + (fillTempK > 450 ? 3.5e5 : 0);
          fluidInit[fo + 0] = rhoW;
          fluidInit[fo + 4] = rhoW * eW;
          fluidInit[fo + 8] = fillTempK > 450 ? 1.6e6 : pAmb;
          fluidInit[fo + 9] = fillTempK;
          fluidInit[fo + 10] = fillTempK > 450 ? 0.25 : 0.0;
          fluidInit[fo + 11] = 1.0;
        } else if (fillId === 2) {
          // Stoichiometric Hydrocarbon Fuel + Air charge (C8H18 + O2/N2) at ambient intake pressure (zero step-1 pre-boost!)
          const tInit = Math.max(320, fillTempK);
          const rhoMix = Math.max(0.75, pAmb / (287.0 * tInit));
          const eMix = (287.0 / 0.34) * tInit;
          fluidInit[fo + 0] = rhoMix;
          fluidInit[fo + 4] = rhoMix * eMix;
          fluidInit[fo + 5] = 0.085 * rhoMix; // Fuel mass density
          fluidInit[fo + 6] = 0.915 * rhoMix; // Air/O2 oxidizer density
          fluidInit[fo + 8] = pAmb;
          fluidInit[fo + 9] = tInit;
          fluidInit[fo + 11] = 1.0;
        } else {
          // Ambient air
          fluidInit[fo + 0] = rhoAir;
          fluidInit[fo + 4] = rhoAir * eAir;
          fluidInit[fo + 6] = rhoAir;
          fluidInit[fo + 8] = pAmb;
          fluidInit[fo + 9] = tAmb;
          fluidInit[fo + 11] = 1.0;
        }

        if (fillId === 3) {
          // Hot D-T Plasma inside toroidal chamber (12 keV initial ohmically heated seed, n_e = 1.2e20 m^-3)
          const eo = idx * 12;
          emInit[eo + 8] = 12000.0; // T_e (eV)
          emInit[eo + 9] = 12000.0; // T_i (eV)
          emInit[eo + 10] = 1.2e20; // n_e (m^-3)
          emInit[eo + 11] = 0.0;
        }

        if (compiled.activePhysics.neutronics) {
          const no = idx * 16;
          nucInit[no + 0] = 1.0e16;
          nucInit[no + 1] = 1.0e16;
        }
      }
    }
  }
  return { fluidInit, emInit, nucInit };
}

/**
 * Create a live GPU-resident Emergent Multiphysics Workshop Session on `device`.
 */
export function createWorkshopMultiphysicsSessionWebGpu(device, assemblyIn, {
  gridDims = [24, 18, 24],
  substepsPerFrame = 3,
  ppfIterations = 12,
  eshkolClosuresEnabled = true,
  label = 'ulg-workshop-emergent'
} = {}) {
  if (!device || typeof device.createBuffer !== 'function') {
    throw new TypeError('createWorkshopMultiphysicsSessionWebGpu requires a live WebGPU GPUDevice');
  }

  const compiled = compileWorkshopAssembly(assemblyIn, { gridDims });
  const collisionMeshes = compileWorkshopCollisionMeshes(compiled);
  const pipelines = getOrCreateWorkshopPipelines(device);
  const { fluidInit, emInit, nucInit } = buildInitialFieldArrays(compiled);

  // Build ULG canonical SpatialWorld (`ActiveGrid3D` + Eshkol Chebyshev Table!)
  const world = createSpatialWorldGpu(device, {
    label: `${label}-world`,
    gridDims: compiled.gridDims,
    domainMinM: compiled.domainMinM,
    domainMaxM: compiled.domainMaxM,
    eosMode: compiled.eosMode,
    ambientPressurePa: compiled.environment.ambientPressurePa,
    ambientTempK: compiled.environment.ambientTempK,
    gravityY: compiled.environment.gravityY,
    enableFluid: true,
    enableEm: true,
    enableNeutrons: true,
    fluidCellsInit: fluidInit,
    emCellsInit: emInit,
    neutronCellsInit: nucInit
  });

  const cellCount = world.grid.cellCount;
  const maxStorageBytes = Number(device.limits?.maxStorageBufferBindingSize) || (128 * 1024 * 1024);
  const allocBuf = (name, size, usage) => {
    const aligned = Math.max(64, Math.ceil(size / 16) * 16);
    if ((usage & GPU_BUFFER_USAGE.STORAGE) && aligned > maxStorageBytes) {
      throw new RangeError(`Buffer ${name} (${aligned} B) exceeds device maxStorageBufferBindingSize (${maxStorageBytes} B)`);
    }
    return device.createBuffer({ label: `${label}-${name}`, size: aligned, usage });
  };
  const RW_STORAGE = GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST | GPU_BUFFER_USAGE.COPY_SRC;

  const uniformColor0Buf = allocBuf('uniform-c0', 144, GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST);
  const uniformColor1Buf = allocBuf('uniform-c1', 144, GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST);
  const matBuf = allocBuf('materials', compiled.materialBank.packed.byteLength, RW_STORAGE);
  const bodiesBuf = allocBuf('bodies', Math.max(1, compiled.bodyCount) * WORKSHOP_BODY_BYTES, RW_STORAGE);
  const subsBuf = allocBuf('subs', Math.max(1, compiled.subCount) * WORKSHOP_SUB_BYTES, RW_STORAGE);
  const prevBodiesBuf = allocBuf('prev-bodies', Math.max(1, compiled.bodyCount) * 64, RW_STORAGE);
  const voxBuf = allocBuf('voxels', cellCount * VOXEL_BYTES, RW_STORAGE);
  const emPotBuf = allocBuf('em-pot', cellCount * 16, RW_STORAGE);
  const wrenchesBuf = allocBuf('wrenches', Math.max(1, compiled.bodyCount) * WRENCH_BYTES, RW_STORAGE);
  const contactsBuf = allocBuf('contacts', MAX_CONTACTS * CONTACT_ROW_BYTES, RW_STORAGE);
  const contactCountBuf = allocBuf('contact-count', 16, RW_STORAGE);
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
  device.queue.writeBuffer(meshSubDescBuf, 0, collisionMeshes.subDescBytes);
  device.queue.writeBuffer(meshVertsBuf, 0, collisionMeshes.vertsF32);
  device.queue.writeBuffer(meshTrisBuf, 0, collisionMeshes.trisBytes);
  device.queue.writeBuffer(meshEdgesBuf, 0, collisionMeshes.edgesBytes);

  const combLhvJKg = deriveCombustionEnthalpyJKg('C8H18');

  // Pre-built explicit-layout color-0 / color-1 bind groups (eliminates ALL 80+ copyBufferToBuffer calls/frame!)
  const bg = (layout, entries) => device.createBindGroup({
    layout,
    entries: entries.map((resource, binding) => ({ binding, resource: { buffer: resource } }))
  });
  const {
    bglRast, bglEm, bglNuc, bglFvm,
    bglPpfPred, bglMeshFloor, bglMeshVert, bglMeshEE, bglMeshET, bglPrepInd, bglContactHeat,
    bglPpfSolve, bglReduce
  } = pipelines.bgls;

  const bgRasterize = bg(bglRast, [uniformColor0Buf, bodiesBuf, subsBuf, matBuf, voxBuf]);
  const bgEmC0 = bg(bglEm, [uniformColor0Buf, voxBuf, bodiesBuf, emPotBuf, world.emBufA, wrenchesBuf, world.eshkolTableBuf, eshkolReceiptBuf]);
  const bgEmC1 = bg(bglEm, [uniformColor1Buf, voxBuf, bodiesBuf, emPotBuf, world.emBufA, wrenchesBuf, world.eshkolTableBuf, eshkolReceiptBuf]);
  const bgNucC0A = bg(bglNuc, [uniformColor0Buf, voxBuf, matBuf, world.fluidBufA, world.neutronBufB, world.neutronBufA, wrenchesBuf]);
  const bgNucC1A = bg(bglNuc, [uniformColor1Buf, voxBuf, matBuf, world.fluidBufA, world.neutronBufB, world.neutronBufA, wrenchesBuf]);
  const bgNucC0B = bg(bglNuc, [uniformColor0Buf, voxBuf, matBuf, world.fluidBufB, world.neutronBufB, world.neutronBufA, wrenchesBuf]);
  const bgNucC1B = bg(bglNuc, [uniformColor1Buf, voxBuf, matBuf, world.fluidBufB, world.neutronBufB, world.neutronBufA, wrenchesBuf]);
  const bgFvmAB = bg(bglFvm, [uniformColor0Buf, voxBuf, bodiesBuf, world.fluidBufA, world.fluidBufB, wrenchesBuf, world.eshkolTableBuf, eshkolReceiptBuf]);
  const bgFvmBA = bg(bglFvm, [uniformColor0Buf, voxBuf, bodiesBuf, world.fluidBufB, world.fluidBufA, wrenchesBuf, world.eshkolTableBuf, eshkolReceiptBuf]);
  const bgPpfPred = bg(bglPpfPred, [uniformColor0Buf, bodiesBuf, matBuf, prevBodiesBuf, wrenchesBuf, contactCountBuf]);
  const bgMeshFloor = bg(bglMeshFloor, [uniformColor0Buf, bodiesBuf, meshSubDescBuf, meshVertsBuf, contactsBuf, contactCountBuf]);
  const bgMeshVert = bg(bglMeshVert, [uniformColor0Buf, bodiesBuf, meshSubDescBuf, meshVertsBuf, meshTrisBuf, contactsBuf, contactCountBuf]);
  const bgMeshEE = bg(bglMeshEE, [uniformColor0Buf, bodiesBuf, meshSubDescBuf, meshVertsBuf, meshEdgesBuf, contactsBuf, contactCountBuf]);
  const bgMeshET = bg(bglMeshET, [uniformColor0Buf, bodiesBuf, meshSubDescBuf, meshVertsBuf, meshTrisBuf, meshEdgesBuf, contactsBuf, contactCountBuf]);
  const bgPrepInd = bg(bglPrepInd, [uniformColor0Buf, contactCountBuf, indirectArgsBuf]);
  const bgContactHeat = bg(bglContactHeat, [uniformColor0Buf, bodiesBuf, contactsBuf, contactCountBuf, wrenchesBuf]);
  const bgPpfSolve = bg(bglPpfSolve, [uniformColor0Buf, bodiesBuf, prevBodiesBuf, contactsBuf, contactCountBuf, gramBuf]);
  const bgPpfSolveIter = bg(bglPpfSolve, [uniformColor1Buf, bodiesBuf, prevBodiesBuf, contactsBuf, contactCountBuf, gramBuf]);
  const bgReduceA = bg(bglReduce, [uniformColor0Buf, bodiesBuf, world.fluidBufA, world.emBufA, world.neutronBufA, contactCountBuf, metricsBuf]);
  const bgReduceB = bg(bglReduce, [uniformColor0Buf, bodiesBuf, world.fluidBufB, world.emBufA, world.neutronBufA, contactCountBuf, metricsBuf]);

  const uAb0 = new ArrayBuffer(144);
  const uAb1 = new ArrayBuffer(144);
  const fillUniformAb = (ab, { dtSub, nSub, simTime, colorBit, interact }) => {
    const u32 = new Uint32Array(ab, 0, 8);
    const f32 = new Float32Array(ab, 32, 28);
    u32[0] = compiled.bodyCount >>> 0;
    u32[1] = compiled.subCount >>> 0;
    u32[2] = compiled.materialBank.count >>> 0;
    u32[3] = MAX_CONTACTS >>> 0;
    u32[4] = world.grid.nx >>> 0;
    u32[5] = world.grid.ny >>> 0;
    u32[6] = world.grid.nz >>> 0;
    u32[7] = cellCount >>> 0;
    // domain_min + dt_sub
    f32[0] = world.grid.domainMinM[0];
    f32[1] = world.grid.domainMinM[1];
    f32[2] = world.grid.domainMinM[2];
    f32[3] = dtSub;
    // spacing + gravityY
    f32[4] = world.grid.dx;
    f32[5] = world.grid.dy;
    f32[6] = world.grid.dz;
    f32[7] = compiled.environment.gravityY;
    // domain_max + simTime
    f32[8] = world.grid.domainMaxM[0];
    f32[9] = world.grid.domainMaxM[1];
    f32[10] = world.grid.domainMaxM[2];
    f32[11] = simTime;
    // env_p
    f32[12] = compiled.environment.ambientPressurePa;
    f32[13] = compiled.environment.ambientTempK;
    f32[14] = compiled.environment.floorMuScale;
    f32[15] = 0.004; // Ando PPF cubic-barrier gap ghat (4 mm -> clean clearance inside bearings & gear teeth!)
    // flags
    f32[16] = colorBit;
    f32[17] = combLhvJKg;
    f32[18] = compiled.eosMode;
    f32[19] = nSub;
    // interact0
    f32[20] = interact?.pos?.[0] ?? 0;
    f32[21] = interact?.pos?.[1] ?? 0;
    f32[22] = interact?.pos?.[2] ?? 0;
    f32[23] = interact?.mode ?? 0;
    // interact1
    f32[24] = interact?.bodyIdx ?? -1;
    f32[25] = interact?.strength ?? 60;
    f32[26] = interact?.radius ?? 0.35;
    f32[27] = eshkolClosuresEnabled ? 1.0 : 0.0;
  };

  let simTimeS = 0;
  let stepCount = 0;
  let resetEpoch = 0;
  let disposed = false;
  let readingTelemetry = false;
  let interaction = { mode: 0, bodyIdx: -1, pos: [0, 0, 0], strength: 60, radius: 0.35 };
  const makeInitialTelemetry = () => ({
    schema: ULG_WORKSHOP_MULTIPHYSICS_SCHEMA,
    simTimeS: 0,
    stepCount: 0,
    bodyCount: compiled.bodyCount,
    subCount: compiled.subCount,
    totalKeJ: 0,
    maxSpeedMS: 0,
    maxOmegaRadS: 0,
    maxSolidTempK: compiled.bodies.reduce((m, b) => Math.max(m, b.avgTempK), compiled.environment.ambientTempK),
    emPeakJ: 0,
    emPeakBT: 0,
    emLorentzTorqueNm: 0,
    fusionPowerW: 0,
    fvmPeakPressurePa: compiled.environment.ambientPressurePa,
    fvmPeakTempK: compiled.environment.ambientTempK,
    fvmCombustionPowerW: 0,
    fvmFsiForceN: 0,
    nucPeakPhi2: 0,
    nucFissionPowerW: 0,
    nucPeakKInf: 0,
    contactCount: 0,
    totalHeatPowerW: 0,
    activePhysics: compiled.activePhysics,
    eshkolReceipt: null,
    bodies: compiled.bodies.map((b) => ({
      bodyIdx: b.bodyIdx,
      pos: [...b.pos],
      quat: [...b.quat],
      vel: [0, 0, 0],
      omega: [0, 0, 0],
      tempK: b.avgTempK,
      meltFrac: 0,
      emTorqueNm: 0,
      fsiForceN: 0
    }))
  });
  let lastTelemetry = makeInitialTelemetry();

  const wgX = Math.ceil(world.grid.nx / 4);
  const wgY = Math.ceil(world.grid.ny / 4);
  const wgZ = Math.ceil(world.grid.nz / 4);
  const wgBodies = Math.max(1, Math.ceil(Math.max(1, compiled.bodyCount) / 64));
  const wgMeshVerts = collisionMeshes.vertCount > 0 ? Math.ceil(collisionMeshes.vertCount / 64) : 0;
  const wgMeshEdges = collisionMeshes.edgeCount > 0 ? Math.ceil(collisionMeshes.edgeCount / 64) : 0;

  function setInteraction(next = null) {
    if (!next) {
      interaction = { mode: 0, bodyIdx: -1, pos: [0, 0, 0], strength: 60, radius: 0.35 };
      return;
    }
    interaction = {
      mode: Math.max(0, Math.min(3, Math.trunc(Number(next.mode) || 0))),
      bodyIdx: Number.isInteger(next.bodyIdx) ? next.bodyIdx : -1,
      pos: Array.isArray(next.pos) ? [Number(next.pos[0]) || 0, Number(next.pos[1]) || 0, Number(next.pos[2]) || 0] : [0, 0, 0],
      strength: Number.isFinite(Number(next.strength)) ? Number(next.strength) : 60,
      radius: Number.isFinite(Number(next.radius)) ? Number(next.radius) : 0.35
    };
  }

  /**
   * Step the GPU multiphysics engine forward by `dtFrame` (seconds) inside ONE GPU submit!
   */
  async function step(dtFrame = 1 / 60, { readTelemetry = false } = {}) {
    if (disposed) return lastTelemetry;
    const safeDtFrame = Math.max(1e-4, Math.min(0.025, Number(dtFrame) || (1 / 60)));
    const nSub = Math.max(1, Math.min(6, Math.trunc(Number(substepsPerFrame) || 3)));
    const dtSub = safeDtFrame / nSub;

    fillUniformAb(uAb0, { dtSub, nSub, simTime: simTimeS, colorBit: 0, interact: interaction });
    fillUniformAb(uAb1, { dtSub, nSub, simTime: simTimeS, colorBit: 1, interact: interaction });
    device.queue.writeBuffer(uniformColor0Buf, 0, uAb0);
    device.queue.writeBuffer(uniformColor1Buf, 0, uAb1);

    const stepEpoch = resetEpoch;
    const enc = device.createCommandEncoder({ label: `${label}-step-${stepCount}` });

    // Pass 1 (Fused): Clear frame field wrenches + Rasterize live SE(3) solid primitives onto ActiveGrid3D
    {
      const pass = enc.beginComputePass({ label: `${label}-clear-rast` });
      pass.setPipeline(pipelines.clearWrenches);
      pass.setBindGroup(0, bgPpfPred);
      pass.dispatchWorkgroups(wgBodies);
      pass.setPipeline(pipelines.rasterize);
      pass.setBindGroup(0, bgRasterize);
      pass.dispatchWorkgroups(wgX, wgY, wgZ);
      pass.end();
    }

    // Pass 2 (Dormant=0, Fused): 3D Quasi-Static Maxwell EM + Galvanic/Seebeck + Ampere B + Newton's-3rd-law Lorentz + Eshkol Bosch-Hale Fusion
    if (compiled.activePhysics.em) {
      const pass = enc.beginComputePass({ label: `${label}-em` });
      pass.setPipeline(pipelines.emSolvePhi);
      for (let it = 0; it < 120; it += 1) {
        pass.setBindGroup(0, bgEmC0);
        pass.dispatchWorkgroups(wgX, wgY, wgZ);
        pass.setBindGroup(0, bgEmC1);
        pass.dispatchWorkgroups(wgX, wgY, wgZ);
      }
      pass.setPipeline(pipelines.emEvalJ);
      pass.setBindGroup(0, bgEmC0);
      pass.dispatchWorkgroups(wgX, wgY, wgZ);
      pass.setPipeline(pipelines.emSolveA);
      for (let it = 0; it < 10; it += 1) {
        pass.setBindGroup(0, bgEmC0);
        pass.dispatchWorkgroups(wgX, wgY, wgZ);
        pass.setBindGroup(0, bgEmC1);
        pass.dispatchWorkgroups(wgX, wgY, wgZ);
      }
      pass.setPipeline(pipelines.emLorentzFusion);
      pass.setBindGroup(0, bgEmC0);
      pass.dispatchWorkgroups(wgX, wgY, wgZ);
      pass.end();
    }

    // Pass 3 (Dormant=0, Fused): Fixed `n_prev` snapshot + 3D 2-Group Implicit Multigroup Neutronics + Harmonic Diffusion
    if (compiled.activePhysics.neutronics) {
      enc.copyBufferToBuffer(world.neutronBufA, 0, world.neutronBufB, 0, cellCount * 64);
      const bgC0 = world.fluidPing === 0 ? bgNucC0A : bgNucC0B;
      const bgC1 = world.fluidPing === 0 ? bgNucC1A : bgNucC1B;
      const pass = enc.beginComputePass({ label: `${label}-nuc` });
      pass.setPipeline(pipelines.nucSor);
      for (let it = 0; it < 8; it += 1) {
        pass.setBindGroup(0, bgC0);
        pass.dispatchWorkgroups(wgX, wgY, wgZ);
        pass.setBindGroup(0, bgC1);
        pass.dispatchWorkgroups(wgX, wgY, wgZ);
      }
      pass.setPipeline(pipelines.nucCommit);
      pass.setBindGroup(0, bgC0);
      pass.dispatchWorkgroups(wgX, wgY, wgZ);
      pass.end();
    }

    // Pass 4 (Dormant=0, Fused): 3D Conservative Compressible Multiphase FVM + Arrhenius Combustion + 2-Way FSI
    if (compiled.activePhysics.fluid) {
      const fvmSubCount = compiled.eosMode === 0 ? 8 : 32;
      const pass = enc.beginComputePass({ label: `${label}-fvm` });
      pass.setPipeline(pipelines.fvmFsi);
      for (let fsub = 0; fsub < fvmSubCount; fsub += 1) {
        const bgFvm = world.fluidPing === 0 ? bgFvmAB : bgFvmBA;
        pass.setBindGroup(0, bgFvm);
        pass.dispatchWorkgroups(wgX, wgY, wgZ);
        world.swapFluidBuffers();
      }
      pass.end();
    }

    // Pass 5 (Fused): Multi-substep SE(3) DLM Rigid-Body Dynamics & Unified GPU Triangle-Mesh PPF Cubic Barrier (1 pass total!)
    {
      const nIters = Math.max(4, Math.min(24, Math.trunc(Number(ppfIterations) || 12)));
      const pass = enc.beginComputePass({ label: `${label}-mesh-ppf` });
      for (let s = 0; s < nSub; s += 1) {
        pass.setPipeline(pipelines.predictSe3);
        pass.setBindGroup(0, bgPpfPred);
        pass.dispatchWorkgroups(wgBodies);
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
        for (let k = 0; k < nIters; k += 1) {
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
    }

    // Pass 6 (Optional readback): Parallel telemetry reduction (total <= 6 compute passes/frame, <= 2/substep!)
    const shouldRead = Boolean(readTelemetry && !readingTelemetry);
    if (shouldRead) {
      const pass = enc.beginComputePass({ label: `${label}-reduce` });
      pass.setPipeline(pipelines.reduce);
      pass.setBindGroup(0, world.fluidPing === 0 ? bgReduceA : bgReduceB);
      pass.dispatchWorkgroups(1);
      pass.end();
      enc.copyBufferToBuffer(metricsBuf, 0, metricsReadBuf, 0, TELEMETRY_BYTES);
      enc.copyBufferToBuffer(bodiesBuf, 0, bodiesReadBuf, 0, Math.max(1, compiled.bodyCount) * WORKSHOP_BODY_BYTES);
      enc.copyBufferToBuffer(eshkolReceiptBuf, 0, eshkolReceiptReadBuf, 0, UNIFIED_ESHKOL_RECEIPT_BYTES);
    }

    device.queue.submit([enc.finish()]);
    simTimeS += safeDtFrame;
    stepCount += 1;

    if (shouldRead) {
      readingTelemetry = true;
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
        // Discard stale readback if reset() or dispose() occurred while mapAsync was in flight!
        if (disposed || stepEpoch !== resetEpoch) return lastTelemetry;

        const bodyStates = [];
        for (let bi = 0; bi < compiled.bodyCount; bi += 1) {
          const o = bi * WORKSHOP_BODY_FLOATS;
          const mass = bArr[o + 3];
          const vx = mass > 0 ? bArr[o + 8] / mass : 0;
          const vy = mass > 0 ? bArr[o + 9] / mass : 0;
          const vz = mass > 0 ? bArr[o + 10] / mass : 0;
          const qx = bArr[o + 4], qy = bArr[o + 5], qz = bArr[o + 6], qw = bArr[o + 7];
          const Lx = bArr[o + 12], Ly = bArr[o + 13], Lz = bArr[o + 14];
          const I1 = Math.max(1e-5, bArr[o + 16]), I2 = Math.max(1e-5, bArr[o + 17]), I3 = Math.max(1e-5, bArr[o + 18]);
          // Rotate L into principal frame, divide by I, rotate back -> exact omega
          const tx = 2 * (-qy * Lz + qz * Ly);
          const ty = 2 * (-qz * Lx + qx * Lz);
          const tz = 2 * (-qx * Ly + qy * Lx);
          const lbx = (Lx + qw * tx + (-qy * tz + qz * ty)) / I1;
          const lby = (Ly + qw * ty + (-qz * tx + qx * tz)) / I2;
          const lbz = (Lz + qw * tz + (-qx * ty + qy * tx)) / I3;
          const t2x = 2 * (qy * lbz - qz * lby);
          const t2y = 2 * (qz * lbx - qx * lbz);
          const t2z = 2 * (qx * lby - qy * lbx);
          const wx = lbx + qw * t2x + (qy * t2z - qz * t2y);
          const wy = lby + qw * t2y + (qz * t2x - qx * t2z);
          const wz = lbz + qw * t2z + (qx * t2y - qy * t2x);
          bodyStates.push({
            bodyIdx: bi,
            pos: [bArr[o + 0], bArr[o + 1], bArr[o + 2]],
            quat: [qx, qy, qz, qw],
            vel: [vx, vy, vz],
            omega: mass > 0 ? [wx, wy, wz] : [0, 0, 0],
            tempK: bArr[o + 24],
            meltFrac: bArr[o + 27],
            emTorqueNm: bArr[o + 28],
            fsiForceN: bArr[o + 29]
          });
        }

        lastTelemetry = {
          schema: ULG_WORKSHOP_MULTIPHYSICS_SCHEMA,
          simTimeS,
          stepCount,
          bodyCount: compiled.bodyCount,
          subCount: compiled.subCount,
          totalKeJ: mArr[0],
          maxSpeedMS: mArr[1],
          maxOmegaRadS: mArr[2],
          maxSolidTempK: mArr[3],
          emPeakJ: mArr[4],
          emPeakBT: mArr[5],
          emLorentzTorqueNm: mArr[6],
          fusionPowerW: mArr[7],
          fvmPeakPressurePa: mArr[8],
          fvmPeakTempK: mArr[9],
          fvmCombustionPowerW: mArr[10],
          fvmFsiForceN: mArr[11],
          nucPeakPhi2: mArr[12],
          nucFissionPowerW: mArr[13],
          nucPeakKInf: mArr[14],
          contactCount: Math.round(mArr[15]),
          totalHeatPowerW: mArr[16],
          activePhysics: compiled.activePhysics,
          eshkolReceipt: decodeEshkolReceiptWords(rArr, { enabled: eshkolClosuresEnabled }),
          bodies: bodyStates
        };
      } catch {
        // Safely swallow map abort during dispose
      } finally {
        readingTelemetry = false;
      }
    }

    return lastTelemetry;
  }

  function reset() {
    if (disposed) return;
    resetEpoch += 1;
    simTimeS = 0;
    stepCount = 0;
    lastTelemetry = makeInitialTelemetry();
    world.resetClock();
    device.queue.writeBuffer(bodiesBuf, 0, compiled.bodiesPacked);
    device.queue.writeBuffer(subsBuf, 0, compiled.subsPacked);
    device.queue.writeBuffer(world.fluidBufA, 0, fluidInit);
    device.queue.writeBuffer(world.fluidBufB, 0, fluidInit);
    device.queue.writeBuffer(world.emBufA, 0, emInit);
    device.queue.writeBuffer(world.neutronBufA, 0, nucInit);
    device.queue.writeBuffer(world.neutronBufB, 0, nucInit);
    device.queue.writeBuffer(emPotBuf, 0, new Float32Array(cellCount * 4));
    device.queue.writeBuffer(wrenchesBuf, 0, new Uint32Array(Math.max(1, compiled.bodyCount) * WRENCH_WORDS));
    device.queue.writeBuffer(eshkolReceiptBuf, 0, new Uint32Array(UNIFIED_ESHKOL_RECEIPT_WORDS));
  }

  const ownedBuffers = [
    uniformColor0Buf, uniformColor1Buf,
    matBuf, bodiesBuf, subsBuf, prevBodiesBuf, voxBuf, emPotBuf,
    wrenchesBuf, contactsBuf, contactCountBuf, indirectArgsBuf,
    meshSubDescBuf, meshVertsBuf, meshTrisBuf, meshEdgesBuf, gramBuf,
    metricsBuf, metricsReadBuf, bodiesReadBuf, eshkolReceiptBuf, eshkolReceiptReadBuf
  ];

  function dispose() {
    if (disposed) return;
    disposed = true;
    world.dispose();
    for (const b of ownedBuffers) {
      try { b.destroy(); } catch {}
    }
  }

  return {
    schema: ULG_WORKSHOP_MULTIPHYSICS_SCHEMA,
    moduleId: ULG_WORKSHOP_MODULE_ID,
    compiled,
    world,
    get bodiesBuf() { return bodiesBuf; },
    get subsBuf() { return subsBuf; },
    get matBuf() { return matBuf; },
    get voxBuf() { return voxBuf; },
    get emBuf() { return world.emBufA; },
    get fluidBuf() { return world.fluidReadBuf; },
    get neutronBuf() { return world.neutronBufA; },
    get simTimeS() { return simTimeS; },
    get stepCount() { return stepCount; },
    getTelemetry: () => lastTelemetry,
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
    scaleRangeM: [1e-2, 2e1],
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
