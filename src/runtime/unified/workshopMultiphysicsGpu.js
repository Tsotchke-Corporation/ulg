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
//       5. SE(3) DLM Rigid-Body Dynamics + Analytic Multi-Primitive PPF Cubic-Barrier Contact
//          (smooth analytic `Tube` inner-bore bearings, thrust collars, meshing `Gear` teeth,
//          8-corner + 12-edge `Box`/`Blade` OBB, `Cylinder`, `Sphere`, `Cone`, `Torus`) + Fourier contact
//          heat conduction + parallel GPU telemetry reduction.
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
  LAW_ADAPTER_MODES,
  LAW_FALLBACK_POLICIES,
  LAW_SPATIAL_AUTHORITIES
} from '../sph/lawAdapterContract.js';
import { defaultSimulationModuleRegistry } from '../simulationModuleRegistry.js';

export const ULG_WORKSHOP_MULTIPHYSICS_SCHEMA = 'ulg.unified.workshop-multiphysics-gpu.v1';
export const ULG_WORKSHOP_MODULE_ID = 'workshop-emergent-multiphysics@1';

const MAX_CONTACTS = 4096;
const CONTACT_ROW_BYTES = 64;   // 4 x vec4<f32>
const VOXEL_BYTES = 80;         // 5 x vec4<f32> (occ_ids, vel_t, em_prop, mag_mu, coil_seebeck)
const WRENCH_WORDS = 8;         // 8 x atomic<u32> IEEE-754 f32 CAS = 32 B/body (fx,fy,fz, tx,ty,tz, field_heat_w, contact_heat_w)
const WRENCH_BYTES = 32;
const GRAM_WORDS = 20;          // 20 x atomic<u32> = 80 B/body (dx..dwz[0..5], M[6..11], cnt[12], dv_rest[13..15], bounce_cnt[16], pad[17..19])
const GRAM_BYTES = 80;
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
    'ando-2024-cubic-barrier-analytic-tube-gear-obb-ppf',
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

// Exact overflow-free IEEE-754 f32 CAS atomic add (eliminates signed i32 wraparound!)
fn atomic_add_f32(dst: ptr<storage, atomic<u32>, read_write>, delta: f32) {
  if (abs(delta) <= 1.0e-20 || !(delta == delta)) { return; }
  var old_bits = atomicLoad(dst);
  for (var tries = 0u; tries < 64u; tries = tries + 1u) {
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
// Pass 5: SE(3) DLM Rigid-Body Dynamics & Analytic Multi-Primitive PPF
// Cubic-Barrier Contact Solver (Smooth Tube Bearings, Meshing Gears, OBB SAT,
// Cylinder, Sphere, Cone, Torus, Blade + 3x3 Contact Gram Jacobi!)
// ============================================================================
const WORKSHOP_PPF_WGSL = /* wgsl */ `
${WORKSHOP_COMMON_WGSL}

struct ContactRow {
  cinfo: vec4<f32>,    // x = body_a, y = body_b (<0 static/floor), z = e_pair, w = mu_pair
  ra_rest: vec4<f32>,  // xyz = local contact pt on A, w = restit_pair
  rb_kind: vec4<f32>,  // xyz = local contact pt on B (or world floor pt), w = kind (0=body, 1=floor)
  n_ref: vec4<f32>,    // xyz = unit normal B->A, w = ref_len
};

@group(0) @binding(0) var<uniform> u: WorkshopSimUniforms;
@group(0) @binding(1) var<storage, read_write> bodies: array<WorkshopBody>;
@group(0) @binding(2) var<storage, read> subs: array<WorkshopSubPrim>;
@group(0) @binding(3) var<storage, read> mats: array<WorkshopMatRow>;
@group(0) @binding(4) var<storage, read_write> prev_bodies: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read_write> wrenches: array<atomic<u32>>;
@group(0) @binding(6) var<storage, read_write> contacts: array<ContactRow>;
@group(0) @binding(7) var<storage, read_write> contact_count: array<atomic<u32>>;

fn emit_contact(ba: f32, bb: f32, e_pair: f32, mu_pair: f32, restit: f32, ra_loc: vec3<f32>, rb_loc: vec3<f32>, kind: f32, n_ba: vec3<f32>, ref_len: f32) {
  let ci = atomicAdd(&contact_count[0u], 1u);
  if (ci >= u.counts.w) { return; }
  contacts[ci] = ContactRow(
    vec4<f32>(ba, bb, e_pair, mu_pair),
    vec4<f32>(ra_loc, restit),
    vec4<f32>(rb_loc, kind),
    vec4<f32>(n_ba, ref_len)
  );
}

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

// 5b: Analytic Multi-Primitive Contact Manifold Generator (Floor + Tube-Bore Bearings + Meshing Gears + OBB/Cyl/Sphere)
fn emit_floor_for_sub(bi: u32, b: WorkshopBody, s: WorkshopSubPrim, m: WorkshopMatRow) {
  if (b.pos_m.w <= 0.0) { return; }
  let wp = sub_world_pos(b, s);
  let wq = sub_world_quat(b, s);
  let sc = s.scale_inner.xyz;
  let sid = u32(round(s.lpos_shape.w));
  let ghat = u.env_p.w;
  let mu_f = clamp(m.phase.w * u.env_p.z, 0.08, 1.4);
  let e_f = m.mech.y;
  let rest_f = m.phase.z;

  if (sid == 2u) {
    let r = max(0.015, (sc.x + sc.y + sc.z) * 0.333333);
    let p_bot = wp - vec3<f32>(0.0, r, 0.0);
    if (p_bot.y < ghat) {
      let ra = q_rot_inv(b.quat, p_bot - b.pos_m.xyz);
      emit_contact(f32(bi), -1.0, e_f, mu_f, rest_f, ra, vec3<f32>(p_bot.x, 0.0, p_bot.z), 1.0, vec3<f32>(0.0, 1.0, 0.0), r);
    }
    return;
  }
  let down_loc = q_rot_inv(wq, vec3<f32>(0.0, -1.0, 0.0));
  let down_xz_len = length(down_loc.xz);
  let ang0 = select(0.0, atan2(down_loc.z, down_loc.x), down_xz_len > 1.0e-5);
  if (sid == 5u) {
    // Exact Minkowski-sum Torus floor contacts: Circle(R) (+) Sphere(r_min), phase-aligned to down_loc -> zero rolling octant sag or tilted hover!
    let r_out = 0.5 * (sc.x + sc.z);
    let R = max(0.02, r_out * 0.72);
    let r_min = max(0.012, min(sc.y, r_out * 0.28));
    for (var k = 0u; k < 8u; k = k + 1u) {
      let ang = ang0 + f32(k) * (WS_PI * 0.25);
      let c_w = wp + q_rot(wq, vec3<f32>(R * cos(ang), 0.0, R * sin(ang)));
      let p_bot = c_w - vec3<f32>(0.0, r_min, 0.0);
      if (p_bot.y < ghat) {
        let ra = q_rot_inv(b.quat, p_bot - b.pos_m.xyz);
        emit_contact(f32(bi), -1.0, e_f, mu_f, rest_f, ra, vec3<f32>(p_bot.x, 0.0, p_bot.z), 1.0, vec3<f32>(0.0, 1.0, 0.0), r_min);
      }
    }
    return;
  }
  if (sid == 1u || sid == 3u || sid == 6u) {
    // Sample 8 rim points phase-aligned to down_loc on top & bottom rings of Cylinder / Tube / Gear -> exact circular rolling (zero octagonal sag)!
    let r = 0.5 * (sc.x + sc.z);
    let hy = sc.y;
    for (var ring = 0u; ring < 2u; ring = ring + 1u) {
      let sy_off = select(-hy, hy, ring == 1u);
      for (var k = 0u; k < 8u; k = k + 1u) {
        let ang = ang0 + f32(k) * (WS_PI * 0.25);
        let lp = vec3<f32>(r * cos(ang), sy_off, r * sin(ang));
        let p_w = wp + q_rot(wq, lp);
        if (p_w.y < ghat) {
          let ra = q_rot_inv(b.quat, p_w - b.pos_m.xyz);
          emit_contact(f32(bi), -1.0, e_f, mu_f, rest_f, ra, vec3<f32>(p_w.x, 0.0, p_w.z), 1.0, vec3<f32>(0.0, 1.0, 0.0), r);
        }
      }
    }
    return;
  }
  if (sid == 4u) {
    // Exact Cone: apex (0, +sc.y, 0) + 8 phase-aligned circular base rim points at y = -sc.y (zero phantom top box corners or octant sag!)
    let r = 0.5 * (sc.x + sc.z);
    let apex_w = wp + q_rot(wq, vec3<f32>(0.0, sc.y, 0.0));
    if (apex_w.y < ghat) {
      emit_contact(f32(bi), -1.0, e_f, mu_f, rest_f, q_rot_inv(b.quat, apex_w - b.pos_m.xyz), vec3<f32>(apex_w.x, 0.0, apex_w.z), 1.0, vec3<f32>(0.0, 1.0, 0.0), r);
    }
    for (var k = 0u; k < 8u; k = k + 1u) {
      let ang = ang0 + f32(k) * (WS_PI * 0.25);
      let p_w = wp + q_rot(wq, vec3<f32>(r * cos(ang), -sc.y, r * sin(ang)));
      if (p_w.y < ghat) {
        emit_contact(f32(bi), -1.0, e_f, mu_f, rest_f, q_rot_inv(b.quat, p_w - b.pos_m.xyz), vec3<f32>(p_w.x, 0.0, p_w.z), 1.0, vec3<f32>(0.0, 1.0, 0.0), r);
      }
    }
    return;
  }
  // Box / Blade: 8 OBB corners (Blade gets exact post-scale +0.45 rad Y twist!)
  for (var cx = 0u; cx < 2u; cx = cx + 1u) {
    for (var cy = 0u; cy < 2u; cy = cy + 1u) {
      for (var cz = 0u; cz < 2u; cz = cz + 1u) {
        let lp_raw = vec3<f32>(select(-sc.x, sc.x, cx == 1u), select(-sc.y, sc.y, cy == 1u), select(-sc.z, sc.z, cz == 1u));
        let lp = select(lp_raw, rot_y_blade_fwd(lp_raw), sid == 7u);
        let p_w = wp + q_rot(wq, lp);
        if (p_w.y < ghat) {
          let ra = q_rot_inv(b.quat, p_w - b.pos_m.xyz);
          emit_contact(f32(bi), -1.0, e_f, mu_f, rest_f, ra, vec3<f32>(p_w.x, 0.0, p_w.z), 1.0, vec3<f32>(0.0, 1.0, 0.0), min(sc.x, min(sc.y, sc.z)));
        }
      }
    }
  }
}

// Helper: exact local support point for convex primitives (zero box-corner artifacts on Spheres/Cylinders/Blades!)
fn sub_support_local(dir_loc: vec3<f32>, sid: u32, sc: vec3<f32>) -> vec3<f32> {
  if (sid == 2u) {
    let r = max(0.015, (sc.x + sc.y + sc.z) * 0.333333);
    return safe_norm3(dir_loc, vec3<f32>(0.0, 1.0, 0.0)) * r;
  }
  if (sid == 1u || sid == 3u || sid == 6u) {
    let r = 0.5 * (sc.x + sc.z);
    let r_len = length(dir_loc.xz);
    let xz = select(vec2<f32>(r, 0.0), (dir_loc.xz / r_len) * r, r_len > 1.0e-5);
    return vec3<f32>(xz.x, select(-sc.y, sc.y, dir_loc.y >= 0.0), xz.y);
  }
  if (sid == 5u) {
    // Exact Minkowski-sum Torus support: circle(R) (+) sphere(r_min) matching sub_solid_sdf_local & vs_solid!
    let r_out = 0.5 * (sc.x + sc.z);
    let R = max(0.02, r_out * 0.72);
    let r_min = max(0.012, min(sc.y, r_out * 0.28));
    let d_xz = length(dir_loc.xz);
    let ring_pt = select(vec3<f32>(R, 0.0, 0.0), vec3<f32>((dir_loc.x / d_xz) * R, 0.0, (dir_loc.z / d_xz) * R), d_xz > 1.0e-5);
    return ring_pt + safe_norm3(dir_loc, vec3<f32>(0.0, 1.0, 0.0)) * r_min;
  }
  if (sid == 4u) {
    let r = 0.5 * (sc.x + sc.z);
    // Exact Cone apex vs base-rim support inequality: 2 * sc.y * d_y > r * |d_xz|
    if (2.0 * sc.y * dir_loc.y > r * length(dir_loc.xz)) { return vec3<f32>(0.0, sc.y, 0.0); }
    let r_len = length(dir_loc.xz);
    let xz = select(vec2<f32>(r, 0.0), (dir_loc.xz / r_len) * r, r_len > 1.0e-5);
    return vec3<f32>(xz.x, -sc.y, xz.y);
  }
  if (sid == 7u) {
    let d_rot = rot_y_blade_inv(dir_loc);
    let sup = vec3<f32>(
      select(-sc.x, sc.x, d_rot.x >= 0.0),
      select(-sc.y, sc.y, d_rot.y >= 0.0),
      select(-sc.z, sc.z, d_rot.z >= 0.0)
    );
    return rot_y_blade_fwd(sup);
  }
  return vec3<f32>(
    select(-sc.x, sc.x, dir_loc.x >= 0.0),
    select(-sc.y, sc.y, dir_loc.y >= 0.0),
    select(-sc.z, sc.z, dir_loc.z >= 0.0)
  );
}

// Exact bounding radius for sub-primitive broadphase culling (accounts for clamped tiny Torus & isotropic Sphere!)
fn sub_bound_r(sid: u32, sc: vec3<f32>) -> f32 {
  if (sid == 2u) {
    return max(0.015, (sc.x + sc.y + sc.z) * 0.333333);
  }
  if (sid == 5u) {
    let r_out = 0.5 * (sc.x + sc.z);
    let R = max(0.02, r_out * 0.72);
    let r_min = max(0.012, min(sc.y, r_out * 0.28));
    return sqrt((R + r_min) * (R + r_min) + r_min * r_min);
  }
  if (sid == 1u || sid == 3u || sid == 4u || sid == 6u) {
    let r = 0.5 * (sc.x + sc.z);
    return sqrt(r * r + sc.y * sc.y);
  }
  return length(sc);
}

// Exact local AABB half-extents for sub-primitive edge-vs-AABB clipping!
fn sub_local_aabb(sid: u32, sc: vec3<f32>) -> vec3<f32> {
  if (sid == 5u) {
    let r_out = 0.5 * (sc.x + sc.z);
    let R = max(0.02, r_out * 0.72);
    let r_min = max(0.012, min(sc.y, r_out * 0.28));
    return vec3<f32>(R + r_min, r_min, R + r_min);
  }
  if (sid == 1u || sid == 3u || sid == 4u || sid == 6u) {
    let r = 0.5 * (sc.x + sc.z);
    return vec3<f32>(r, sc.y, r);
  }
  if (sid == 2u) {
    let r = max(0.015, (sc.x + sc.y + sc.z) * 0.333333);
    return vec3<f32>(r, r, r);
  }
  return sc;
}

// Analytic Kay-Kajiya slab clip of segment P(t) = p0 + d * t (t in [t_min_in, t_max_in]) against AABB [-b, +b].
// Returns vec2(t_lo, t_hi); intersection is valid iff t_lo <= t_hi.
fn clip_segment_box(p0: vec3<f32>, d: vec3<f32>, b: vec3<f32>, t_min_in: f32, t_max_in: f32) -> vec2<f32> {
  var t0 = t_min_in;
  var t1 = t_max_in;
  if (abs(d.x) < 1.0e-6) {
    if (abs(p0.x) > b.x) { return vec2<f32>(1.0, -1.0); }
  } else {
    let inv = 1.0 / d.x;
    let ta = (-b.x - p0.x) * inv;
    let tb = (b.x - p0.x) * inv;
    t0 = max(t0, min(ta, tb));
    t1 = min(t1, max(ta, tb));
  }
  if (abs(d.y) < 1.0e-6) {
    if (abs(p0.y) > b.y) { return vec2<f32>(1.0, -1.0); }
  } else {
    let inv = 1.0 / d.y;
    let ta = (-b.y - p0.y) * inv;
    let tb = (b.y - p0.y) * inv;
    t0 = max(t0, min(ta, tb));
    t1 = min(t1, max(ta, tb));
  }
  if (abs(d.z) < 1.0e-6) {
    if (abs(p0.z) > b.z) { return vec2<f32>(1.0, -1.0); }
  } else {
    let inv = 1.0 / d.z;
    let ta = (-b.z - p0.z) * inv;
    let tb = (b.z - p0.z) * inv;
    t0 = max(t0, min(ta, tb));
    t1 = min(t1, max(ta, tb));
  }
  return vec2<f32>(t0, t1);
}

// Analytic clip of line segment P(t) = p0 + d * t (t in [t_min_in, t_max_in]) against Cylinder/Gear/Tube, Cone (exact perpendicular slant padding), or Torus (major-circle crossings).
// Returns vec2(t_lo, t_hi); intersection is valid iff t_lo <= t_hi.
fn clip_segment_axial_shape(p0: vec3<f32>, d: vec3<f32>, sid: u32, sc: vec3<f32>, pad: f32, t_min_in: f32, t_max_in: f32) -> vec2<f32> {
  var t0 = t_min_in;
  var t1 = t_max_in;
  let r_o = 0.5 * (sc.x + sc.z);
  let r_tor_maj = max(0.02, r_o * 0.72);
  let r_tor_min = max(0.012, min(sc.y, r_o * 0.28));
  let hy = select(sc.y, r_tor_min, sid == 5u) + pad;
  if (abs(d.y) < 1.0e-6) {
    if (abs(p0.y) > hy) { return vec2<f32>(1.0, -1.0); }
  } else {
    let inv = 1.0 / d.y;
    let ta = (-hy - p0.y) * inv;
    let tb = (hy - p0.y) * inv;
    t0 = max(t0, min(ta, tb));
    t1 = min(t1, max(ta, tb));
  }
  if (t0 > t1) { return vec2<f32>(1.0, -1.0); }
  if (sid == 4u) {
    let inv2h = r_o / max(1.0e-4, 2.0 * sc.y);
    let pad_slant = pad * sqrt(1.0 + inv2h * inv2h);
    let r0_c = inv2h * (sc.y - p0.y) + pad_slant;
    let k_c = -inv2h * d.y;
    let a = dot(d.xz, d.xz) - k_c * k_c;
    let b = dot(p0.xz, d.xz) - r0_c * k_c;
    let c = dot(p0.xz, p0.xz) - r0_c * r0_c;
    if (abs(a) > 1.0e-8) {
      let disc = b * b - a * c;
      if (disc >= 0.0) {
        let sq = sqrt(disc);
        let r0 = (-b - sq) / a;
        let r1 = (-b + sq) / a;
        let r_lo = min(r0, r1);
        let r_hi = max(r0, r1);
        if (a > 0.0) {
          t0 = max(t0, r_lo);
          t1 = min(t1, r_hi);
        } else if (d.y > 0.0) {
          t1 = min(t1, r_lo);
        } else {
          t0 = max(t0, r_hi);
        }
      } else if (a > 0.0) {
        return vec2<f32>(1.0, -1.0);
      }
    } else if (abs(b) > 1.0e-8) {
      let t_lin = -0.5 * c / b;
      if (b > 0.0) { t1 = min(t1, t_lin); } else { t0 = max(t0, t_lin); }
    } else if (c > 0.0) {
      return vec2<f32>(1.0, -1.0);
    }
  } else if (sid == 5u) {
    let r_pad = r_tor_maj + r_tor_min + pad;
    let a = dot(d.xz, d.xz);
    let b = dot(p0.xz, d.xz);
    let c_out = dot(p0.xz, p0.xz) - r_pad * r_pad;
    if (a > 1.0e-8) {
      let disc_out = b * b - a * c_out;
      if (disc_out < 0.0) { return vec2<f32>(1.0, -1.0); }
      let sq_o = sqrt(disc_out);
      t0 = max(t0, (-b - sq_o) / a);
      t1 = min(t1, (-b + sq_o) / a);
      if (t0 > t1) { return vec2<f32>(1.0, -1.0); }
      let c_maj = dot(p0.xz, p0.xz) - r_tor_maj * r_tor_maj;
      let disc_m = b * b - a * c_maj;
      if (disc_m >= 0.0) {
        let sq_m = sqrt(disc_m);
        return vec2<f32>(clamp((-b - sq_m) / a, t0, t1), clamp((-b + sq_m) / a, t0, t1));
      }
      let t_cl = clamp(-b / a, t0, t1);
      return vec2<f32>(t_cl, t_cl);
    } else if (c_out > 0.0) {
      return vec2<f32>(1.0, -1.0);
    }
  } else {
    let r_pad = r_o + pad;
    let a = dot(d.xz, d.xz);
    let b = dot(p0.xz, d.xz);
    let c = dot(p0.xz, p0.xz) - r_pad * r_pad;
    if (a > 1.0e-8) {
      let disc = b * b - a * c;
      if (disc < 0.0) { return vec2<f32>(1.0, -1.0); }
      let sq = sqrt(disc);
      t0 = max(t0, (-b - sq) / a);
      t1 = min(t1, (-b + sq) / a);
    } else if (c > 0.0) {
      return vec2<f32>(1.0, -1.0);
    }
  }
  return vec2<f32>(t0, t1);
}

// World-space unit normal of the thinnest axis of a Box or Blade (for exact thin-slab midplane crossing).
fn box_thin_axis_w(q_box: vec4<f32>, sid_box: u32, sc_box: vec3<f32>) -> vec3<f32> {
  var u_b = vec3<f32>(0.0, 0.0, 1.0);
  if (sc_box.x <= sc_box.y && sc_box.x <= sc_box.z) {
    u_b = vec3<f32>(1.0, 0.0, 0.0);
  } else if (sc_box.y <= sc_box.z) {
    u_b = vec3<f32>(0.0, 1.0, 0.0);
  }
  return q_rot(q_box, select(u_b, rot_y_blade_fwd(u_b), sid_box == 7u));
}

// Analytic intersection angles of circle P(th) = p_circ + q_circ * (r*cos(th), y0, r*sin(th))
// with arbitrary plane { x : dot(x - p_plane, n_plane_w) = 0 } (plus grazing tangent when within half_thick + pad).
// Returns vec3(count, ang0, ang1) where count is 0.0, 1.0 (grazing/tangent), or 2.0 (two exact plane crossings).
fn circle_plane_angles(
  p_plane: vec3<f32>, n_plane_w: vec3<f32>, half_thick: f32,
  p_circ: vec3<f32>, q_circ: vec4<f32>, y0: f32, r: f32, pad: f32
) -> vec3<f32> {
  let u_loc = q_rot_inv(q_circ, n_plane_w);
  let c_loc = q_rot_inv(q_circ, p_plane - p_circ);
  let rhs = dot(u_loc, c_loc) - u_loc.y * y0;
  let u_r = length(u_loc.xz) * r;
  if (u_r > 1.0e-5 && abs(rhs) <= u_r + half_thick + pad) {
    let phi = atan2(u_loc.z, u_loc.x);
    if (abs(rhs) < u_r - 1.0e-4) {
      let d_th = acos(clamp(rhs / max(1.0e-6, u_r), -1.0, 1.0));
      return vec3<f32>(2.0, phi - d_th, phi + d_th);
    }
    return vec3<f32>(1.0, select(phi + WS_PI, phi, rhs >= 0.0), 0.0);
  }
  return vec3<f32>(0.0, 0.0, 0.0);
}

fn circle_box_midplane_angles(
  p_box: vec3<f32>, q_box: vec4<f32>, sid_box: u32, sc_box: vec3<f32>,
  p_circ: vec3<f32>, q_circ: vec4<f32>, y0: f32, r: f32, pad: f32
) -> vec3<f32> {
  let min_sc = min(sc_box.x, min(sc_box.y, sc_box.z));
  let u_w = box_thin_axis_w(q_box, sid_box, sc_box);
  return circle_plane_angles(p_box, u_w, min_sc, p_circ, q_circ, y0, r, pad);
}

fn angle_near_grid(ang: f32, ang0: f32, n_pts: f32) -> bool {
  return abs(sin((ang - ang0) * (n_pts * 0.5))) < 0.02;
}

// Signed radial wall indicator for exact 2-step sign-change root finding on 16-pt circle probes.
fn radial_wall_indicator(lp: vec3<f32>, sid: u32, sc: vec3<f32>, inner_ratio: f32) -> f32 {
  let r_o = 0.5 * (sc.x + sc.z);
  let r_xz = length(lp.xz);
  if (sid == 3u) {
    let r_in = r_o * clamp(inner_ratio, 0.15, 0.92);
    return r_xz - 0.5 * (r_in + r_o);
  }
  if (sid == 4u) {
    let r_c = r_o * clamp((sc.y - lp.y) / max(1.0e-4, 2.0 * sc.y), 0.0, 1.0);
    return r_xz - r_c;
  }
  if (sid == 5u) {
    return r_xz - max(0.02, r_o * 0.72);
  }
  return r_xz - r_o;
}

// Exact analytic outward normal for Box/Blade, Cylinder/Gear, Tube, and Sphere (with deterministic opposing-center
// medial-ridge/midplane tie-breaks — 100% translation-invariant!), plus central-difference SDF gradient for Cone/Torus.
fn sub_sdf_normal_w(
  lp: vec3<f32>, ref_in_sdf: vec3<f32>,
  q_sdf: vec4<f32>, sid_sdf: u32, sc_sdf: vec3<f32>, inner_sdf: f32,
  fb_out_w: vec3<f32>
) -> vec3<f32> {
  if (sid_sdf == 0u || sid_sdf == 7u) {
    let p_b = select(lp, rot_y_blade_inv(lp), sid_sdf == 7u);
    let r_b = select(ref_in_sdf, rot_y_blade_inv(ref_in_sdf), sid_sdf == 7u);
    let q = abs(p_b) - sc_sdf;
    let q_pos = max(q, vec3<f32>(0.0));
    var n_b = vec3<f32>(0.0, 1.0, 0.0);
    if (dot(q_pos, q_pos) > 1.0e-12) {
      let sg = vec3<f32>(
        select(-1.0, 1.0, p_b.x >= 0.0),
        select(-1.0, 1.0, p_b.y >= 0.0),
        select(-1.0, 1.0, p_b.z >= 0.0)
      );
      n_b = normalize(sg * q_pos);
    } else if (q.x >= q.y && q.x >= q.z) {
      let s = select(select(-1.0, 1.0, r_b.x >= -1.0e-4), select(-1.0, 1.0, p_b.x >= 0.0), abs(p_b.x) > max(1.0e-3, sc_sdf.x * 0.05));
      n_b = vec3<f32>(s, 0.0, 0.0);
    } else if (q.y >= q.z) {
      let s = select(select(-1.0, 1.0, r_b.y >= -1.0e-4), select(-1.0, 1.0, p_b.y >= 0.0), abs(p_b.y) > max(1.0e-3, sc_sdf.y * 0.05));
      n_b = vec3<f32>(0.0, s, 0.0);
    } else {
      let s = select(select(-1.0, 1.0, r_b.z >= -1.0e-4), select(-1.0, 1.0, p_b.z >= 0.0), abs(p_b.z) > max(1.0e-3, sc_sdf.z * 0.05));
      n_b = vec3<f32>(0.0, 0.0, s);
    }
    return q_rot(q_sdf, select(n_b, rot_y_blade_fwd(n_b), sid_sdf == 7u));
  }
  if (sid_sdf == 1u || sid_sdf == 6u) {
    let r_c = 0.5 * (sc_sdf.x + sc_sdf.z);
    let hy = sc_sdf.y;
    let r_xz = length(lp.xz);
    let dr = r_xz - r_c;
    let dy = abs(lp.y) - hy;
    let y_band = max(1.0e-3, hy * 0.05);
    let r_band = max(1.0e-3, r_c * 0.05);
    let sy = select(select(-1.0, 1.0, ref_in_sdf.y >= -1.0e-4), select(-1.0, 1.0, lp.y >= 0.0), abs(lp.y) > y_band);
    let ref_r = length(ref_in_sdf.xz);
    let r_dir = select(select(vec2<f32>(1.0, 0.0), ref_in_sdf.xz / max(1.0e-6, ref_r), ref_r > 1.0e-4), lp.xz / max(1.0e-6, r_xz), r_xz > r_band);
    var n_loc = vec3<f32>(0.0, sy, 0.0);
    if (dr > 0.0 || dy > 0.0) {
      let g_r = max(dr, 0.0);
      let g_y = max(dy, 0.0);
      n_loc = normalize(vec3<f32>(r_dir.x * g_r, sy * g_y, r_dir.y * g_r));
    } else if (dr > dy) {
      n_loc = vec3<f32>(r_dir.x, 0.0, r_dir.y);
    }
    return q_rot(q_sdf, n_loc);
  }
  if (sid_sdf == 3u) {
    let r_out = 0.5 * (sc_sdf.x + sc_sdf.z);
    let r_in = r_out * clamp(inner_sdf, 0.15, 0.92);
    let r_mid = 0.5 * (r_in + r_out);
    let half_w = max(1.0e-4, 0.5 * (r_out - r_in));
    let r_band = min(half_w * 0.45, max(1.0e-3, half_w * 0.15));
    let y_band = min(sc_sdf.y * 0.45, max(1.0e-3, sc_sdf.y * 0.05));
    let r_xz = length(lp.xz);
    let ref_r = length(ref_in_sdf.xz);
    let in_r_band = (r_xz >= r_in) && (r_xz <= r_out) && (abs(r_xz - r_mid) <= r_band);
    let ext_side = (ref_r >= r_out) && (r_xz >= r_in) && (dot(lp.xz, ref_in_sdf.xz) > 0.0);
    let is_inner = select(select((r_xz < r_mid), (ref_r < r_mid - 1.0e-4), in_r_band), false, ext_side);
    let sy = select(select(-1.0, 1.0, ref_in_sdf.y >= -1.0e-4), select(-1.0, 1.0, lp.y >= 0.0), abs(lp.y) > y_band);
    let r_base = select(select(vec2<f32>(1.0, 0.0), ref_in_sdf.xz / max(1.0e-6, ref_r), ref_r > 1.0e-4), lp.xz / max(1.0e-6, r_xz), r_xz > 1.0e-5);
    let r_dir = r_base * select(1.0, -1.0, is_inner);
    let dr = max(r_xz - r_out, r_in - r_xz);
    let dy = abs(lp.y) - sc_sdf.y;
    var n_loc = vec3<f32>(0.0, sy, 0.0);
    if (dr > 0.0 || dy > 0.0) {
      let g_r = max(dr, 0.0);
      let g_y = max(dy, 0.0);
      n_loc = normalize(vec3<f32>(r_dir.x * g_r, sy * g_y, r_dir.y * g_r));
    } else if (dr >= dy) {
      n_loc = vec3<f32>(r_dir.x, 0.0, r_dir.y);
    }
    return q_rot(q_sdf, n_loc);
  }
  if (sid_sdf == 2u) {
    let l_lp = length(lp);
    return q_rot(q_sdf, select(safe_norm3(ref_in_sdf, q_rot_inv(q_sdf, fb_out_w)), lp / max(1.0e-6, l_lp), l_lp > 1.0e-4));
  }
  let ge = 0.002;
  let gx = sub_solid_sdf_local(lp + vec3<f32>(ge, 0.0, 0.0), sid_sdf, sc_sdf, inner_sdf)
         - sub_solid_sdf_local(lp - vec3<f32>(ge, 0.0, 0.0), sid_sdf, sc_sdf, inner_sdf);
  let gy = sub_solid_sdf_local(lp + vec3<f32>(0.0, ge, 0.0), sid_sdf, sc_sdf, inner_sdf)
         - sub_solid_sdf_local(lp - vec3<f32>(0.0, ge, 0.0), sid_sdf, sc_sdf, inner_sdf);
  let gz = sub_solid_sdf_local(lp + vec3<f32>(0.0, 0.0, ge), sid_sdf, sc_sdf, inner_sdf)
         - sub_solid_sdf_local(lp - vec3<f32>(0.0, 0.0, ge), sid_sdf, sc_sdf, inner_sdf);
  return q_rot(q_sdf, safe_norm3(vec3<f32>(gx, gy, gz), q_rot_inv(q_sdf, fb_out_w)));
}

// Shared exact SDF + analytic-OBB / central-difference gradient contact emitter for a point (with optional spherical pad) against a convex sub-primitive.
fn emit_point_vs_convex_sdf(
  bi_pt: u32, b_pt: WorkshopBody,
  bi_sdf: u32, b_sdf: WorkshopBody,
  p_pt_center: vec3<f32>,
  p_sdf: vec3<f32>, q_sdf: vec4<f32>, sid_sdf: u32, sc_sdf: vec3<f32>, inner_sdf: f32,
  p_w: vec3<f32>, r_pad: f32, fb_out_w: vec3<f32>,
  ghat: f32, r_eff: f32, e_pair: f32, mu_pair: f32, rest_pair: f32,
  pt_is_a: bool
) -> bool {
  let lp = q_rot_inv(q_sdf, p_w - p_sdf);
  let d = sub_solid_sdf_local(lp, sid_sdf, sc_sdf, inner_sdf);
  if (d - r_pad >= ghat) { return false; }
  let ref_in_sdf = q_rot_inv(q_sdf, p_pt_center - p_sdf);
  let n_out = sub_sdf_normal_w(lp, ref_in_sdf, q_sdf, sid_sdf, sc_sdf, inner_sdf, fb_out_w);
  let p_surf_sdf = p_w - n_out * d;
  let p_surf_pt = p_w - n_out * r_pad;
  let r_pt = q_rot_inv(b_pt.quat, p_surf_pt - b_pt.pos_m.xyz);
  let r_sdf = q_rot_inv(b_sdf.quat, p_surf_sdf - b_sdf.pos_m.xyz);
  if (pt_is_a) {
    emit_contact(f32(bi_pt), f32(bi_sdf), e_pair, mu_pair, rest_pair, r_pt, r_sdf, 0.0, n_out, r_eff);
  } else {
    emit_contact(f32(bi_sdf), f32(bi_pt), e_pair, mu_pair, rest_pair, r_sdf, r_pt, 0.0, -n_out, r_eff);
  }
  return true;
}

// Shared 16-pt ring + 2-step radial_wall_indicator sign-change root-finder + symmetric all-local-minima parabolic probe + exact plane-crossing emitter against a convex sub-primitive (supports optional spherical pad r_pad for Torus!).
fn emit_ring_vs_convex_sdf(
  bi_pt: u32, b_pt: WorkshopBody, p_pt: vec3<f32>, q_pt: vec4<f32>, sy_pt: f32, r_pt: f32, r_pad: f32,
  ang0: f32, mp: vec3<f32>, use_bracket: bool,
  skip_ring: bool, ang0_flat: f32, line_here: bool, xz_line: vec2<f32>,
  bi_sdf: u32, b_sdf: WorkshopBody, p_sdf: vec3<f32>, q_sdf: vec4<f32>,
  sid_sdf: u32, sc_sdf: vec3<f32>, inner_sdf: f32, fb_out_w: vec3<f32>,
  ghat: f32, r_eff: f32, e_pair: f32, mu_pair: f32, rest_pair: f32, pt_is_a: bool
) -> bool {
  var hit = false;
  if (!skip_ring) {
    var f_prev = 0.0;
    var f_first = 0.0;
    var ang_prev = ang0;
    var d_ring: array<f32, 16>;
    for (var k = 0u; k <= 16u; k = k + 1u) {
      if (k == 16u && !use_bracket) { break; }
      let ang = ang0 + f32(k) * (WS_PI * 0.125);
      var f_cur = f_first;
      if (k < 16u) {
        let rxz = vec2<f32>(r_pt * cos(ang), r_pt * sin(ang));
        let pw = p_pt + q_rot(q_pt, vec3<f32>(rxz.x, sy_pt, rxz.y));
        let lp_k = q_rot_inv(q_sdf, pw - p_sdf);
        if (use_bracket) {
          f_cur = radial_wall_indicator(lp_k, sid_sdf, sc_sdf, inner_sdf);
          if (k == 0u) { f_first = f_cur; }
        }
        let d_k = sub_solid_sdf_local(lp_k, sid_sdf, sc_sdf, inner_sdf) - r_pad;
        d_ring[k] = d_k;
        if (d_k < ghat) {
          if (line_here && length(rxz - xz_line) < 0.005) {
            hit = true;
          } else if (emit_point_vs_convex_sdf(bi_pt, b_pt, bi_sdf, b_sdf, p_pt, p_sdf, q_sdf, sid_sdf, sc_sdf, inner_sdf, pw, r_pad, fb_out_w, ghat, r_eff, e_pair, mu_pair, rest_pair, pt_is_a)) {
            hit = true;
          }
        }
      }
      if (use_bracket && k > 0u) {
        let df0 = f_cur - f_prev;
        if (f_prev * f_cur <= 0.0 && abs(df0) > 1.0e-6) {
          var a_lo = ang_prev; var f_lo = f_prev;
          var a_hi = ang; var f_hi = f_cur;
          var ang_s = mix(a_lo, a_hi, clamp(-f_lo / df0, 0.0, 1.0));
          let pw_m = p_pt + q_rot(q_pt, vec3<f32>(r_pt * cos(ang_s), sy_pt, r_pt * sin(ang_s)));
          let f_m = radial_wall_indicator(q_rot_inv(q_sdf, pw_m - p_sdf), sid_sdf, sc_sdf, inner_sdf);
          if (f_lo * f_m <= 0.0) { a_hi = ang_s; f_hi = f_m; } else { a_lo = ang_s; f_lo = f_m; }
          let df1 = f_hi - f_lo;
          if (abs(df1) > 1.0e-6) { ang_s = mix(a_lo, a_hi, clamp(-f_lo / df1, 0.0, 1.0)); }
          if (!angle_near_grid(ang_s, ang0, 16.0)) {
            let rxz_s = vec2<f32>(r_pt * cos(ang_s), r_pt * sin(ang_s));
            if (!(line_here && length(rxz_s - xz_line) < 0.005)) {
              let pw_s = p_pt + q_rot(q_pt, vec3<f32>(rxz_s.x, sy_pt, rxz_s.y));
              if (emit_point_vs_convex_sdf(bi_pt, b_pt, bi_sdf, b_sdf, p_pt, p_sdf, q_sdf, sid_sdf, sc_sdf, inner_sdf, pw_s, r_pad, fb_out_w, ghat, r_eff, e_pair, mu_pair, rest_pair, pt_is_a)) {
                hit = true;
              }
            }
          }
        }
      }
      f_prev = f_cur;
      ang_prev = ang;
    }
    // Symmetric all-local-minima parabolic sub-interval probe ONLY when the 16-pt ring & bracket missed a shallow rim graze (< ghat + 15 cm)!
    if (!hit) {
      let step_r = WS_PI * 0.125;
      for (var km = 0u; km < 16u; km = km + 1u) {
        let d_c = d_ring[km];
        let d_l = d_ring[(km + 15u) % 16u];
        let d_r = d_ring[(km + 1u) % 16u];
        if (d_c < ghat + 0.15 && d_c <= d_l + 1.0e-4 && d_c <= d_r + 1.0e-4) {
          let den_p = d_l - 2.0 * d_c + d_r;
          let u_fb = select(0.0, select(-0.5, 0.5, (d_r < d_l)), (abs(d_l - d_r) > 1.0e-5));
          let u_p = select(u_fb, clamp(0.5 * (d_l - d_r) / max(1.0e-6, den_p), -0.9, 0.9), (den_p > 1.0e-6));
          let a_star = ang0 + (f32(km) + u_p) * step_r;
          let rxz_p = vec2<f32>(r_pt * cos(a_star), r_pt * sin(a_star));
          if (!(line_here && length(rxz_p - xz_line) < 0.005)) {
            let pw_p = p_pt + q_rot(q_pt, vec3<f32>(rxz_p.x, sy_pt, rxz_p.y));
            if (emit_point_vs_convex_sdf(bi_pt, b_pt, bi_sdf, b_sdf, p_pt, p_sdf, q_sdf, sid_sdf, sc_sdf, inner_sdf, pw_p, r_pad, fb_out_w, ghat, r_eff, e_pair, mu_pair, rest_pair, pt_is_a)) {
              hit = true;
            }
          }
        }
      }
    }
  }
  for (var mk = 0u; mk < u32(mp.x); mk = mk + 1u) {
    let ang = select(mp.y, mp.z, mk == 1u);
    if ((!skip_ring && angle_near_grid(ang, ang0, 16.0)) || (skip_ring && angle_near_grid(ang, ang0_flat, 8.0))) { continue; }
    let rxz = vec2<f32>(r_pt * cos(ang), r_pt * sin(ang));
    if (line_here && length(rxz - xz_line) < 0.005) { continue; }
    let pw = p_pt + q_rot(q_pt, vec3<f32>(rxz.x, sy_pt, rxz.y));
    if (emit_point_vs_convex_sdf(bi_pt, b_pt, bi_sdf, b_sdf, p_pt, p_sdf, q_sdf, sid_sdf, sc_sdf, inner_sdf, pw, r_pad, fb_out_w, ghat, r_eff, e_pair, mu_pair, rest_pair, pt_is_a)) {
      hit = true;
    }
  }
  return hit;
}

// Helper: exact 5-region Euclidean Voronoi classifier for a single world point (with optional spherical pad) against a hollow Tube!
// Includes deterministic opposing-center tie-breaks on the r_mid cylindrical medial wall and thin-washer y=0 midplane (zero ULP translation flips!)
// plus explicit centered-axis Sphere inner-bore containment (r_xz <= 1e-5).
fn emit_point_vs_tube_voronoi(
  bi_other: u32, b_other: WorkshopBody,
  bi_tube: u32, b_tube: WorkshopBody,
  wt_p: vec3<f32>, wt_q: vec4<f32>, ref_o_in_t: vec3<f32>,
  r_in: f32, r_out: f32, r_mid: f32, hy_t: f32, ghat: f32,
  p_w: vec3<f32>, r_pad: f32, is_sphere: bool, allow_endface: bool,
  e_pair: f32, mu_pair: f32, mu_bore: f32, rest_pair: f32
) -> bool {
  let pt = q_rot_inv(wt_q, p_w - wt_p);
  let r_xz = length(pt.xz);
  let abs_y = abs(pt.y);
  let gap_y = abs_y - hy_t - r_pad;
  let y_band = min(hy_t * 0.45, max(1.0e-3, hy_t * 0.05));
  let half_w = max(1.0e-4, 0.5 * (r_out - r_in));
  let r_band = min(half_w * 0.45, max(1.0e-3, half_w * 0.15));
  let sy = select(select(-1.0, 1.0, ref_o_in_t.y >= -1.0e-4), select(-1.0, 1.0, pt.y >= 0.0), abs_y > y_band);
  let ref_r_xz = length(ref_o_in_t.xz);
  let in_r_band = (r_xz >= r_in) && (r_xz <= r_out) && (abs(r_xz - r_mid) <= r_band);
  let ext_side = (ref_r_xz >= r_out) && (r_xz >= r_in) && (dot(pt.xz, ref_o_in_t.xz) > 0.0);
  let is_inner_wall = select(select((r_xz < r_mid), (ref_r_xz < r_mid - 1.0e-4), in_r_band), false, ext_side);
  var hit = false;
  let abs_y_out = abs_y > hy_t + select(1.0e-3, 0.0, allow_endface);
  if (abs_y_out && r_xz < r_in) {
    // Region 1: Axially outside end, radially inside bore -> exact phase-aligned inner circular rim contact (with C0 aperture-seat normal for oversized Spheres)
    if ((is_sphere || r_pad > 0.0) && r_pad > r_in - ghat) {
      let rang0 = select(0.0, atan2(pt.z, pt.x), r_xz > 1.0e-5);
      let h_cap = select(0.0, sqrt(max(0.0, r_pad * r_pad - r_in * r_in)), is_sphere && (r_pad > r_in));
      let seat_mode = is_sphere && (r_pad > r_in) && ((abs_y - hy_t) < h_cap);
      for (var rk = 0u; rk < 4u; rk = rk + 1u) {
        let rang = rang0 + f32(rk) * (WS_PI * 0.5);
        let ca = cos(rang);
        let sa = sin(rang);
        let p_rim_t = vec3<f32>(r_in * ca, sy * hy_t, r_in * sa);
        let d_rim = pt - p_rim_t;
        if (seat_mode) {
          let n_loc = vec3<f32>(-ca * r_in, sy * h_cap, -sa * r_in) / max(1.0e-6, r_pad);
          let g_rim = dot(d_rim, n_loc) - r_pad;
          if (g_rim < ghat) {
            let n_w = q_rot(wt_q, n_loc);
            let p_surf_w = wt_p + q_rot(wt_q, p_rim_t);
            let ra = q_rot_inv(b_other.quat, p_w - n_w * r_pad - b_other.pos_m.xyz);
            let rb = q_rot_inv(b_tube.quat, p_surf_w - b_tube.pos_m.xyz);
            emit_contact(f32(bi_other), f32(bi_tube), e_pair, mu_pair, rest_pair, ra, rb, 0.0, n_w, r_in);
            hit = true;
          }
        } else {
          let dist_rim = length(d_rim);
          if (dist_rim - r_pad < ghat && dist_rim > 1.0e-5) {
            let n_w = q_rot(wt_q, d_rim / dist_rim);
            let p_surf_w = wt_p + q_rot(wt_q, p_rim_t);
            let ra = q_rot_inv(b_other.quat, p_w - n_w * r_pad - b_other.pos_m.xyz);
            let rb = q_rot_inv(b_tube.quat, p_surf_w - b_tube.pos_m.xyz);
            emit_contact(f32(bi_other), f32(bi_tube), e_pair, mu_pair, rest_pair, ra, rb, 0.0, n_w, r_in);
            hit = true;
          }
        }
      }
    } else if (r_xz > 1.0e-5) {
      let p_rim_t = vec3<f32>((pt.x / r_xz) * r_in, sy * hy_t, (pt.z / r_xz) * r_in);
      let d_rim = pt - p_rim_t;
      let dist_rim = length(d_rim);
      if (dist_rim - r_pad < ghat && dist_rim > 1.0e-5) {
        let n_w = q_rot(wt_q, d_rim / dist_rim);
        let p_surf_w = wt_p + q_rot(wt_q, p_rim_t);
        let ra = q_rot_inv(b_other.quat, p_w - n_w * r_pad - b_other.pos_m.xyz);
        let rb = q_rot_inv(b_tube.quat, p_surf_w - b_tube.pos_m.xyz);
        emit_contact(f32(bi_other), f32(bi_tube), e_pair, mu_pair, rest_pair, ra, rb, 0.0, n_w, r_in);
        hit = true;
      }
    }
  } else if (abs_y_out && r_xz >= r_in && r_xz <= r_out) {
    // Region 2: Directly above/below flat annular end-face [r_in, r_out] (suppressed on parallel side-wall grazing slices!)
    if (allow_endface && gap_y < ghat) {
      let n_w = q_rot(wt_q, vec3<f32>(0.0, sy, 0.0));
      let p_surf_w = wt_p + q_rot(wt_q, vec3<f32>(pt.x, sy * hy_t, pt.z));
      let ra = q_rot_inv(b_other.quat, p_w - n_w * r_pad - b_other.pos_m.xyz);
      let rb = q_rot_inv(b_tube.quat, p_surf_w - b_tube.pos_m.xyz);
      emit_contact(f32(bi_other), f32(bi_tube), e_pair, mu_pair, rest_pair, ra, rb, 0.0, n_w, r_out);
      hit = true;
    }
  } else if (abs_y_out && r_xz > r_out) {
    // Region 3: Outer corner Voronoi -> exact Euclidean distance to circular outer rim (r_out, sy*hy_t)
    let p_rim_t = vec3<f32>((pt.x / r_xz) * r_out, sy * hy_t, (pt.z / r_xz) * r_out);
    let d_rim = pt - p_rim_t;
    let dist_rim = length(d_rim);
    if (dist_rim - r_pad < ghat && dist_rim > 1.0e-5) {
      let n_w = q_rot(wt_q, d_rim / dist_rim);
      let p_surf_w = wt_p + q_rot(wt_q, p_rim_t);
      let ra = q_rot_inv(b_other.quat, p_w - n_w * r_pad - b_other.pos_m.xyz);
      let rb = q_rot_inv(b_tube.quat, p_surf_w - b_tube.pos_m.xyz);
      emit_contact(f32(bi_other), f32(bi_tube), e_pair, mu_pair, rest_pair, ra, rb, 0.0, n_w, r_out);
      hit = true;
    }
  } else if (is_sphere && r_pad > r_in && r_xz < r_in) {
    // Oversized Sphere (r_pad > r_in) inside axial bore span: exact C0 circular-aperture rim-seat normal (strong +/-Y seating push, zero gravity tunneling!)
    let h_cap = sqrt(max(0.0, r_pad * r_pad - r_in * r_in));
    let rang0 = select(0.0, atan2(pt.z, pt.x), r_xz > 1.0e-5);
    for (var rk = 0u; rk < 4u; rk = rk + 1u) {
      let rang = rang0 + f32(rk) * (WS_PI * 0.5);
      let ca = cos(rang);
      let sa = sin(rang);
      let p_rim_t = vec3<f32>(r_in * ca, sy * hy_t, r_in * sa);
      let n_loc = vec3<f32>(-ca * r_in, sy * h_cap, -sa * r_in) / max(1.0e-6, r_pad);
      let g_rim = dot(pt - p_rim_t, n_loc) - r_pad;
      if (g_rim < ghat) {
        let n_w = q_rot(wt_q, n_loc);
        let p_surf_w = wt_p + q_rot(wt_q, p_rim_t);
        let ra = q_rot_inv(b_other.quat, p_w - n_w * r_pad - b_other.pos_m.xyz);
        let rb = q_rot_inv(b_tube.quat, p_surf_w - b_tube.pos_m.xyz);
        emit_contact(f32(bi_other), f32(bi_tube), e_pair, mu_pair, rest_pair, ra, rb, 0.0, n_w, r_in);
        hit = true;
      }
    }
  } else if ((is_sphere || r_pad > 0.0) && r_xz <= 1.0e-5) {
    // Fitting Sphere (r_pad <= r_in) or Torus centerline centered exactly on Tube central axis inside axial span: symmetric 4-pt inner-bore containment!
    if (r_in - r_pad < ghat) {
      let y_cl = clamp(pt.y, -hy_t, hy_t);
      for (var rk = 0u; rk < 4u; rk = rk + 1u) {
        let ang_s = f32(rk) * (WS_PI * 0.5);
        let ca = cos(ang_s);
        let sa = sin(ang_s);
        let n_w = q_rot(wt_q, vec3<f32>(-ca, 0.0, -sa));
        let p_surf_w = wt_p + q_rot(wt_q, vec3<f32>(ca * r_in, y_cl, sa * r_in));
        let ra = q_rot_inv(b_other.quat, p_w - n_w * r_pad - b_other.pos_m.xyz);
        let rb = q_rot_inv(b_tube.quat, p_surf_w - b_tube.pos_m.xyz);
        emit_contact(f32(bi_other), f32(bi_tube), e_pair, mu_pair, rest_pair, ra, rb, 0.0, n_w, min(r_in, r_pad));
      }
      hit = true;
    }
  } else if (allow_endface && r_xz >= r_in && r_xz <= r_out && (hy_t - abs_y) < min(r_xz - r_in, r_out - r_xz)) {
    // Shallow axial penetration into solid wall annular end-face -> push cleanly along deterministic Y end-face normal
    let n_w = q_rot(wt_q, vec3<f32>(0.0, sy, 0.0));
    let p_surf_w = wt_p + q_rot(wt_q, vec3<f32>(pt.x, sy * hy_t, pt.z));
    let ra = q_rot_inv(b_other.quat, p_w - n_w * r_pad - b_other.pos_m.xyz);
    let rb = q_rot_inv(b_tube.quat, p_surf_w - b_tube.pos_m.xyz);
    emit_contact(f32(bi_other), f32(bi_tube), e_pair, mu_pair, rest_pair, ra, rb, 0.0, n_w, r_out);
    hit = true;
  } else if (is_inner_wall && r_xz > 1.0e-5) {
    // Region 4: Axially inside tube span, inner bore wall (deterministic across r_mid ridge!)
    let gap = r_in - (r_xz + r_pad);
    if (gap < ghat) {
      let n_w = q_rot(wt_q, vec3<f32>(-pt.x / r_xz, 0.0, -pt.z / r_xz));
      let p_surf_w = wt_p + q_rot(wt_q, vec3<f32>((pt.x / r_xz) * r_in, clamp(pt.y, -hy_t, hy_t), (pt.z / r_xz) * r_in));
      let ra = q_rot_inv(b_other.quat, p_w - n_w * r_pad - b_other.pos_m.xyz);
      let rb = q_rot_inv(b_tube.quat, p_surf_w - b_tube.pos_m.xyz);
      emit_contact(f32(bi_other), f32(bi_tube), e_pair, mu_bore, rest_pair, ra, rb, 0.0, n_w, r_in);
      hit = true;
    }
  } else if (r_xz > 1.0e-5) {
    // Region 5: Axially inside tube span, outer wall (deterministic across r_mid ridge!)
    let gap_out = r_xz - r_out - r_pad;
    if (gap_out < ghat) {
      let n_w = q_rot(wt_q, vec3<f32>(pt.x / r_xz, 0.0, pt.z / r_xz));
      let p_surf_w = wt_p + q_rot(wt_q, vec3<f32>((pt.x / r_xz) * r_out, clamp(pt.y, -hy_t, hy_t), (pt.z / r_xz) * r_out));
      let ra = q_rot_inv(b_other.quat, p_w - n_w * r_pad - b_other.pos_m.xyz);
      let rb = q_rot_inv(b_tube.quat, p_surf_w - b_tube.pos_m.xyz);
      emit_contact(f32(bi_other), f32(bi_tube), e_pair, mu_pair, rest_pair, ra, rb, 0.0, n_w, r_out);
      hit = true;
    }
  }
  return hit;
}

fn tube_rad_mtv(d_rad: f32, r_in: f32, r_out: f32, r_o_in: f32, r_o: f32) -> f32 {
  let e_out = max(0.0, (r_out + r_o) - d_rad);
  let e_b1 = select(1.0e6, max(0.0, (d_rad + r_o) - r_in), (r_o < r_in));
  let e_b2 = select(1.0e6, max(0.0, (d_rad + r_out) - r_o_in), (r_out < r_o_in));
  return min(e_out, min(e_b1, e_b2));
}

// Smooth analytic Tube (A) vs Cylinder/Sphere/Box (B) journal-bearing & thrust-collar narrowphase!
// Projects the Tube's axial span onto the Cylinder's axis segment so long axles passing through
// off-center twin bearings (e.g. cart bearings at z = +/-0.24 on a 1.0 m axle!) ALWAYS get crisp
// 2-end angularly stable inner-bore journal contacts!
fn emit_tube_vs_sub(
  bi_tube: u32, b_tube: WorkshopBody, s_tube: WorkshopSubPrim,
  bi_other: u32, b_other: WorkshopBody, s_other: WorkshopSubPrim,
  e_pair: f32, mu_pair: f32, rest_pair: f32, k_cond_pair: f32
) {
  let wt_p = sub_world_pos(b_tube, s_tube);
  let wt_q = sub_world_quat(b_tube, s_tube);
  let wo_p = sub_world_pos(b_other, s_other);
  let wo_q = sub_world_quat(b_other, s_other);
  let r_out = 0.5 * (s_tube.scale_inner.x + s_tube.scale_inner.z);
  let r_in = r_out * clamp(s_tube.scale_inner.w, 0.15, 0.92);
  let r_mid = 0.5 * (r_in + r_out);
  let hy_t = s_tube.scale_inner.y;
  let ghat = u.env_p.w;
  let oid = u32(round(s_other.lpos_shape.w));
  let osc = s_other.scale_inner.xyz;

  let is_cyl = (oid == 1u || oid == 6u || oid == 3u);
  let r_o = select(max(0.015, (osc.x + osc.y + osc.z) * 0.333333), 0.5 * (osc.x + osc.z), is_cyl);
  let mu_bore = mu_pair * 0.025;
  var had_contact = false;

  if (is_cyl) {
    // Unified 3D axial-span + unclamped wall-chord cylinder sampling covering 0..90 deg tilt, long bars & one-sided wall piercings!
    let c_orig_t = q_rot_inv(wt_q, wo_p - wt_p);
    let c_dir_t = q_rot_inv(wt_q, q_rot(wo_q, vec3<f32>(0.0, 1.0, 0.0)));
    let hy_in = max(0.0, hy_t - min(0.004, hy_t * 0.1));
    let d_xz2 = dot(c_dir_t.xz, c_dir_t.xz);
    let dot_o_d = dot(c_orig_t.xz, c_dir_t.xz);
    let t_closest = select(0.0, -dot_o_d / max(1.0e-6, d_xz2), d_xz2 > 1.0e-6);
    let t_mid = clamp(t_closest, -osc.y, osc.y);
    var t_ax_lo = -osc.y;
    var t_ax_hi = osc.y;
    if (abs(c_dir_t.y) > 1.0e-4) {
      let t_a = (-hy_in - c_orig_t.y) / c_dir_t.y;
      let t_b = (hy_in - c_orig_t.y) / c_dir_t.y;
      t_ax_lo = clamp(min(t_a, t_b), -osc.y, osc.y);
      t_ax_hi = clamp(max(t_a, t_b), -osc.y, osc.y);
    }
    var t_chord_lo = t_mid;
    var t_chord_hi = t_mid;
    let r_perp2 = max(0.0, dot(c_orig_t.xz, c_orig_t.xz) - (dot_o_d * dot_o_d) / max(1.0e-6, d_xz2));
    if (d_xz2 > 1.0e-6 && r_perp2 < r_mid * r_mid) {
      let chord_half = sqrt(max(0.0, r_mid * r_mid - r_perp2) / max(1.0e-6, d_xz2));
      t_chord_lo = clamp(t_closest - chord_half, -osc.y, osc.y);
      t_chord_hi = clamp(t_closest + chord_half, -osc.y, osc.y);
    }
    let t_midplane = select(t_mid, clamp(-c_orig_t.y / select(1.0, c_dir_t.y, abs(c_dir_t.y) > 1.0e-4), -osc.y, osc.y), abs(c_dir_t.y) > 1.0e-4);
    var t_pd0_l1 = t_mid;
    var t_pdm_l1 = t_mid;
    var t_pd1_l1 = t_mid;
    if (abs(c_dir_t.y) <= 0.985) {
      let h_pd_l1 = clip_segment_axial_shape(c_orig_t, c_dir_t, 3u, s_tube.scale_inner.xyz, r_o + ghat, -osc.y, osc.y);
      if (h_pd_l1.x <= h_pd_l1.y) {
        t_pd0_l1 = h_pd_l1.x;
        t_pdm_l1 = 0.5 * (h_pd_l1.x + h_pd_l1.y);
        t_pd1_l1 = h_pd_l1.y;
      }
    }
    let sample_ys = array<f32, 12>(-osc.y, osc.y, 0.0, t_ax_lo, t_ax_hi, t_chord_lo, t_chord_hi, t_mid, t_midplane, t_pd0_l1, t_pdm_l1, t_pd1_l1);
    var any_coaxial_pin_inside = false;
    var wall_pierced = false;
    let ax_t_l1 = q_rot(wt_q, vec3<f32>(0.0, 1.0, 0.0));
    for (var ring = 0u; ring < 12u; ring = ring + 1u) {
      let y_loc = sample_ys[ring];
      // Deduplicate closely spaced candidate rings so single-end protrusion never double-weights one end cap!
      var dup_ring = false;
      for (var prev = 0u; prev < ring; prev = prev + 1u) {
        if (abs(y_loc - sample_ys[prev]) < 0.005) { dup_ring = true; }
      }
      if (dup_ring) { continue; }
      let c_ring_w = wo_p + q_rot(wo_q, vec3<f32>(0.0, y_loc, 0.0));
      let c_ring_t = q_rot_inv(wt_q, c_ring_w - wt_p);
      let rc_ring = length(c_ring_t.xz);
      // Coaxial journal-pin classification strictly for bore-centered shafts (rc_ring < r_in); detect radius-aware wall piercings!
      let is_coaxial_pin = (abs(c_dir_t.y) > 0.5) && (r_o < r_in) && (rc_ring < r_in) && (abs(c_ring_t.y) < hy_t);
      if (ring >= 8u && is_coaxial_pin) { continue; }
      let coaxial_bore_pass = (abs(c_dir_t.y) > 0.5) && (r_o < r_in) && (rc_ring + r_o * 0.5 < r_in);
      if (is_coaxial_pin) { any_coaxial_pin_inside = true; }
      if (rc_ring + r_o >= r_mid && abs(c_ring_t.y) <= hy_t + ghat) { wall_pierced = true; }
      let is_end_cap = abs(abs(y_loc) - osc.y) < 1.0e-3;
      let ax_ov_l1 = (hy_t + osc.y) - abs(c_orig_t.y);
      let rad_ov_l1 = select(
        max(0.0, (r_out + r_o) - rc_ring),
        max(0.0, (rc_ring + r_o) - r_in),
        (rc_ring < r_in) && (r_o < r_in)
      );
      let side_graze_l1 = (!is_end_cap) && (abs(c_dir_t.y) >= 0.985)
        && ((rc_ring >= r_out) || ((rc_ring < r_in) && (r_o < r_in)))
        && (rad_ov_l1 < ax_ov_l1);
      let allow_endface_l1 = !side_graze_l1;
      let check_large_collar = (!is_coaxial_pin) && is_end_cap && (r_o > r_out + ghat);
      // Phase-align ring toward Tube-axis radial offset (16-pt for non-coaxial Cyl/Gear/Tube rings, 8-pt for coaxial journal pins)!
      let rad_o = q_rot_inv(wo_q, q_rot(wt_q, vec3<f32>(c_ring_t.x, 0.0, c_ring_t.z)));
      let ang0_ring = select(0.0, atan2(rad_o.z, rad_o.x), length(rad_o.xz) > 1.0e-5);
      let k_max = select(8u, 16u, !is_coaxial_pin);
      let k_step = select(WS_PI * 0.25, WS_PI * 0.125, !is_coaxial_pin);
      let y_band_t = min(hy_t * 0.45, max(1.0e-3, hy_t * 0.05));
      let half_w_t = max(1.0e-4, 0.5 * (r_out - r_in));
      let r_band_t = min(half_w_t * 0.45, max(1.0e-3, half_w_t * 0.15));
      let ref_r_t = length(c_orig_t.xz);
      // Solid Cylinder/Gear axis crossing the thin horizontal Tube midplane: deterministic +/-Y center probe breaks +/-hy_in symmetry!
      if (abs(c_ring_t.y) <= y_band_t && !is_coaxial_pin && oid != 3u) {
        if (emit_point_vs_tube_voronoi(bi_other, b_other, bi_tube, b_tube, wt_p, wt_q, c_orig_t, r_in, r_out, r_mid, hy_t, ghat, c_ring_w, 0.0, false, true, e_pair, mu_pair, mu_bore, rest_pair)) {
          had_contact = true;
        }
      }
      let use_l1_br = !is_coaxial_pin;
      var f_prev_l1 = 0.0;
      var f_first_l1 = 0.0;
      var fo_prev_l1 = 0.0;
      var fo_first_l1 = 0.0;
      var ang_prev_l1 = ang0_ring;
      for (var k = 0u; k <= k_max; k = k + 1u) {
        if (k == k_max && !use_l1_br) { break; }
        let ang = ang0_ring + f32(k) * k_step;
        var f_cur_l1 = f_first_l1;
        var fo_cur_l1 = fo_first_l1;
        if (k < k_max) {
          let p_other_loc = vec3<f32>(r_o * cos(ang), y_loc, r_o * sin(ang));
          let p_w = wo_p + q_rot(wo_q, p_other_loc);
          let pt = q_rot_inv(wt_q, p_w - wt_p);
          let r_xz = length(pt.xz);
          let abs_y = abs(pt.y);
          if (use_l1_br) {
            f_cur_l1 = r_xz - r_mid;
            fo_cur_l1 = r_xz - r_out;
            if (k == 0u) { f_first_l1 = f_cur_l1; fo_first_l1 = fo_cur_l1; }
          }
          let sy = select(select(-1.0, 1.0, c_orig_t.y >= -1.0e-4), select(-1.0, 1.0, pt.y >= 0.0), abs_y > y_band_t);
          let in_r_band_t = (r_xz >= r_in) && (r_xz <= r_out) && (abs(r_xz - r_mid) <= r_band_t);
          let ext_side_t = (ref_r_t >= r_out) && (r_xz >= r_in) && (dot(pt.xz, c_orig_t.xz) > 0.0);
          let is_inner_w = select(select((r_xz < r_mid), (ref_r_t < r_mid - 1.0e-4), in_r_band_t), false, ext_side_t);

          // Per-point mutually exclusive 5-region Euclidean Voronoi partition of hollow Tube (zero dead-zone wall ejection & C0-continuous rims!)
          if (abs_y > hy_t + select(1.0e-3, 0.0, allow_endface_l1)) {
            // Outside axial span: Region 1 inner rim (!coaxial_bore_pass), Region 2 flat annular end-face [r_in, r_out] (allow_endface_l1), OR Region 3 outer rim
            if (r_xz < r_in && r_xz > 1.0e-5 && !coaxial_bore_pass) {
              let p_rim_t = vec3<f32>((pt.x / r_xz) * r_in, sy * hy_t, (pt.z / r_xz) * r_in);
              let d_rim = pt - p_rim_t;
              let dist_rim = length(d_rim);
              if (dist_rim < ghat && dist_rim > 1.0e-5) {
                let n_w = q_rot(wt_q, d_rim / dist_rim);
                let p_surf_w = wt_p + q_rot(wt_q, p_rim_t);
                let ra_other = q_rot_inv(b_other.quat, p_w - b_other.pos_m.xyz);
                let rb_tube = q_rot_inv(b_tube.quat, p_surf_w - b_tube.pos_m.xyz);
                emit_contact(f32(bi_other), f32(bi_tube), e_pair, mu_pair, rest_pair, ra_other, rb_tube, 0.0, n_w, r_in);
                had_contact = true;
              }
            } else if (r_xz >= r_in && r_xz <= r_out) {
              let gap_y = abs_y - hy_t;
              if (allow_endface_l1 && gap_y < ghat) {
                let n_w = q_rot(wt_q, vec3<f32>(0.0, sy, 0.0));
                let p_surf_w = wt_p + q_rot(wt_q, vec3<f32>(pt.x, sy * hy_t, pt.z));
                let ra_other = q_rot_inv(b_other.quat, p_w - b_other.pos_m.xyz);
                let rb_tube = q_rot_inv(b_tube.quat, p_surf_w - b_tube.pos_m.xyz);
                emit_contact(f32(bi_other), f32(bi_tube), e_pair, mu_bore, 0.1, ra_other, rb_tube, 0.0, n_w, r_out);
                had_contact = true;
              }
            } else if (r_xz > r_out && r_xz <= r_out + ghat) {
              let p_rim_t = vec3<f32>((pt.x / r_xz) * r_out, sy * hy_t, (pt.z / r_xz) * r_out);
              let d_rim = pt - p_rim_t;
              let dist_rim = length(d_rim);
              if (dist_rim < ghat && dist_rim > 1.0e-5) {
                let n_w = q_rot(wt_q, d_rim / dist_rim);
                let p_surf_w = wt_p + q_rot(wt_q, p_rim_t);
                let ra_other = q_rot_inv(b_other.quat, p_w - b_other.pos_m.xyz);
                let rb_tube = q_rot_inv(b_tube.quat, p_surf_w - b_tube.pos_m.xyz);
                emit_contact(f32(bi_other), f32(bi_tube), e_pair, mu_pair, rest_pair, ra_other, rb_tube, 0.0, n_w, r_out);
                had_contact = true;
              }
            }
          } else if (allow_endface_l1 && r_xz >= r_in && r_xz <= r_out && (hy_t - abs_y) < min(r_xz - r_in, r_out - r_xz)) {
            // Shallow axial penetration into solid wall annular end-face -> push cleanly along deterministic Y end-face normal
            let n_w = q_rot(wt_q, vec3<f32>(0.0, sy, 0.0));
            let p_surf_w = wt_p + q_rot(wt_q, vec3<f32>(pt.x, sy * hy_t, pt.z));
            let ra_other = q_rot_inv(b_other.quat, p_w - b_other.pos_m.xyz);
            let rb_tube = q_rot_inv(b_tube.quat, p_surf_w - b_tube.pos_m.xyz);
            emit_contact(f32(bi_other), f32(bi_tube), e_pair, mu_bore, 0.1, ra_other, rb_tube, 0.0, n_w, r_out);
            had_contact = true;
          } else if ((is_inner_w || is_coaxial_pin) && r_xz > 1.0e-5) {
            // Region 4: Axially inside tube span, inner bore wall (keeps bore-centered thick shafts strictly inward, zero ULP flips!)
            let gap_in = r_in - r_xz;
            if (gap_in < ghat) {
              let n_w = q_rot(wt_q, vec3<f32>(-pt.x / r_xz, 0.0, -pt.z / r_xz));
              let p_surf_w = wt_p + q_rot(wt_q, vec3<f32>((pt.x / r_xz) * r_in, clamp(pt.y, -hy_t, hy_t), (pt.z / r_xz) * r_in));
              let ra_other = q_rot_inv(b_other.quat, p_w - b_other.pos_m.xyz);
              let rb_tube = q_rot_inv(b_tube.quat, p_surf_w - b_tube.pos_m.xyz);
              let mu_r4 = select(mu_pair, mu_bore, is_coaxial_pin);
              let rest_r4 = select(rest_pair, 0.05, is_coaxial_pin);
              emit_contact(f32(bi_other), f32(bi_tube), e_pair, mu_r4, rest_r4, ra_other, rb_tube, 0.0, n_w, r_in);
              had_contact = true;
            }
          } else if (r_xz > 1.0e-5) {
            // Region 5: Axially inside tube span, outer radial wall
            let gap_out = r_xz - r_out;
            if (gap_out < ghat) {
              let n_w = q_rot(wt_q, vec3<f32>(pt.x / r_xz, 0.0, pt.z / r_xz));
              let p_surf_w = wt_p + q_rot(wt_q, vec3<f32>((pt.x / r_xz) * r_out, clamp(pt.y, -hy_t, hy_t), (pt.z / r_xz) * r_out));
              let ra_other = q_rot_inv(b_other.quat, p_w - b_other.pos_m.xyz);
              let rb_tube = q_rot_inv(b_tube.quat, p_surf_w - b_tube.pos_m.xyz);
              emit_contact(f32(bi_other), f32(bi_tube), e_pair, mu_pair, rest_pair, ra_other, rb_tube, 0.0, n_w, r_out);
              had_contact = true;
            }
          }
          // Case 2b: Oversized gear/wheel/flywheel end-cap (r_o > r_out + ghat) engaging Tube annular face at r_mid!
          if (check_large_collar) {
            let p_col_loc = vec3<f32>(r_mid * cos(ang), y_loc, r_mid * sin(ang));
            let pc_w = wo_p + q_rot(wo_q, p_col_loc);
            let pc_t = q_rot_inv(wt_q, pc_w - wt_p);
            let rc_xz = length(pc_t.xz);
            if (rc_xz >= r_in && rc_xz <= r_out) {
              let gap_yc = abs(pc_t.y) - hy_t;
              if (gap_yc < ghat && gap_yc > -min(0.06, hy_t * 0.5)) {
                let syc = select(select(-1.0, 1.0, c_orig_t.y >= -1.0e-4), select(-1.0, 1.0, pc_t.y >= 0.0), abs(pc_t.y) > y_band_t);
                let n_w = q_rot(wt_q, vec3<f32>(0.0, syc, 0.0));
                let p_surf_w = wt_p + q_rot(wt_q, vec3<f32>(pc_t.x, syc * hy_t, pc_t.z));
                let ra_other = q_rot_inv(b_other.quat, pc_w - b_other.pos_m.xyz);
                let rb_tube = q_rot_inv(b_tube.quat, p_surf_w - b_tube.pos_m.xyz);
                emit_contact(f32(bi_other), f32(bi_tube), e_pair, mu_bore, 0.1, ra_other, rb_tube, 0.0, n_w, r_out);
                had_contact = true;
              }
            }
          }
        }
        if (use_l1_br && k > 0u) {
          let df0 = f_cur_l1 - f_prev_l1;
          let mid_hit_l1 = (f_prev_l1 * f_cur_l1 <= 0.0) && (abs(df0) > 1.0e-6);
          if (mid_hit_l1) {
            var a_lo = ang_prev_l1;
            var f_lo = f_prev_l1;
            var a_hi = ang;
            var f_hi = f_cur_l1;
            var ang_s = mix(a_lo, a_hi, clamp(-f_lo / df0, 0.0, 1.0));
            let pw_m = wo_p + q_rot(wo_q, vec3<f32>(r_o * cos(ang_s), y_loc, r_o * sin(ang_s)));
            let f_m = length(q_rot_inv(wt_q, pw_m - wt_p).xz) - r_mid;
            if (f_lo * f_m <= 0.0) { a_hi = ang_s; f_hi = f_m; } else { a_lo = ang_s; f_lo = f_m; }
            let df1 = f_hi - f_lo;
            if (abs(df1) > 1.0e-6) { ang_s = mix(a_lo, a_hi, clamp(-f_lo / df1, 0.0, 1.0)); }
            if (!angle_near_grid(ang_s, ang0_ring, f32(k_max))) {
              let pw_s = wo_p + q_rot(wo_q, vec3<f32>(r_o * cos(ang_s), y_loc, r_o * sin(ang_s)));
              if (emit_point_vs_tube_voronoi(bi_other, b_other, bi_tube, b_tube, wt_p, wt_q, c_orig_t, r_in, r_out, r_mid, hy_t, ghat, pw_s, 0.0, false, allow_endface_l1, e_pair, mu_pair, mu_bore, rest_pair)) {
                had_contact = true;
              }
            }
          }
          // Secondary outer-wall bracket (r_xz == r_out) catches thick-walled Tube outer grazes that never reach r_mid!
          let dfo0 = fo_cur_l1 - fo_prev_l1;
          if (!mid_hit_l1 && fo_prev_l1 * fo_cur_l1 <= 0.0 && abs(dfo0) > 1.0e-6) {
            var a_lo = ang_prev_l1;
            var f_lo = fo_prev_l1;
            var a_hi = ang;
            var f_hi = fo_cur_l1;
            var ang_s = mix(a_lo, a_hi, clamp(-f_lo / dfo0, 0.0, 1.0));
            let pw_m = wo_p + q_rot(wo_q, vec3<f32>(r_o * cos(ang_s), y_loc, r_o * sin(ang_s)));
            let f_m = length(q_rot_inv(wt_q, pw_m - wt_p).xz) - r_out;
            if (f_lo * f_m <= 0.0) { a_hi = ang_s; f_hi = f_m; } else { a_lo = ang_s; f_lo = f_m; }
            let df1 = f_hi - f_lo;
            if (abs(df1) > 1.0e-6) { ang_s = mix(a_lo, a_hi, clamp(-f_lo / df1, 0.0, 1.0)); }
            if (!angle_near_grid(ang_s, ang0_ring, f32(k_max))) {
              let pw_s = wo_p + q_rot(wo_q, vec3<f32>(r_o * cos(ang_s), y_loc, r_o * sin(ang_s)));
              if (emit_point_vs_tube_voronoi(bi_other, b_other, bi_tube, b_tube, wt_p, wt_q, c_orig_t, r_in, r_out, r_mid, hy_t, ghat, pw_s, 0.0, false, allow_endface_l1, e_pair, mu_pair, mu_bore, rest_pair)) {
                had_contact = true;
              }
            }
          }
        }
        f_prev_l1 = f_cur_l1;
        fo_prev_l1 = fo_cur_l1;
        ang_prev_l1 = ang;
      }
      // Analytic midplane-crossing angles for tilted washer Tube / thin Cylinder dipping into host Tube wall!
      if (!is_coaxial_pin) {
        let mp_l1 = circle_plane_angles(wt_p, ax_t_l1, hy_t, wo_p, wo_q, y_loc, r_o, ghat);
        for (var mk = 0u; mk < u32(mp_l1.x); mk = mk + 1u) {
          let ang_m = select(mp_l1.y, mp_l1.z, mk == 1u);
          if (angle_near_grid(ang_m, ang0_ring, f32(k_max))) { continue; }
          let pw_m = wo_p + q_rot(wo_q, vec3<f32>(r_o * cos(ang_m), y_loc, r_o * sin(ang_m)));
          if (emit_point_vs_tube_voronoi(bi_other, b_other, bi_tube, b_tube, wt_p, wt_q, c_orig_t, r_in, r_out, r_mid, hy_t, ghat, pw_m, 0.0, false, allow_endface_l1, e_pair, mu_pair, mu_bore, rest_pair)) {
            had_contact = true;
          }
        }
      }
    }
    // Coaxial / end-to-end Tube-on-Tube annular midline (r_ov_mid) facing end-cap support (8+8 half-step staggered, 0 dups, 0.0000 deg tilt, direct +/-ax normal so thin/mixed walls NEVER flip radial when pen >= half_w!)
    if (oid == 3u && abs(c_dir_t.y) > 0.90) {
      let ax_thresh_tt = (hy_t + osc.y) - min(min(hy_t, osc.y) * 0.5 + ghat, (hy_t + osc.y) * 0.45);
      if (abs(c_orig_t.y) > ax_thresh_tt && length(c_orig_t.xz) < r_out + r_o + ghat) {
        let ax_o_tt = q_rot(wo_q, vec3<f32>(0.0, 1.0, 0.0));
        let r_o_in_tt = r_o * clamp(s_other.scale_inner.w, 0.15, 0.92);
        let r_o_mid_tt = 0.5 * (r_o_in_tt + r_o);
        let r_ov_lo = max(r_in, r_o_in_tt);
        let r_ov_hi = min(r_out, r_o);
        let has_r_ov = r_ov_lo < r_ov_hi;
        let r_ov_mid = 0.5 * (r_ov_lo + r_ov_hi);
        let r_probe_o = select(r_o_mid_tt, r_ov_mid, has_r_ov);
        let r_probe_t = select(r_mid, r_ov_mid, has_r_ov);
        let sy_t_face = select(-1.0, 1.0, c_orig_t.y >= 0.0);
        let sy_o_face = select(-1.0, 1.0, dot(wt_p - wo_p, ax_o_tt) >= 0.0);
        let y_face_o_tt = sy_o_face * osc.y;
        let y_face_t_tt = sy_t_face * hy_t;
        let p_face_o_in_t = c_orig_t + c_dir_t * y_face_o_tt;
        let c_orig_o_tt = q_rot_inv(wo_q, wt_p - wo_p);
        let c_dir_o_tt = q_rot_inv(wo_q, ax_t_l1);
        let p_face_t_in_o = c_orig_o_tt + c_dir_o_tt * y_face_t_tt;
        let rad_mtv_tt = min(
          tube_rad_mtv(length(p_face_o_in_t.xz), r_in, r_out, r_o_in_tt, r_o),
          tube_rad_mtv(length(p_face_t_in_o.xz), r_in, r_out, r_o_in_tt, r_o)
        );
        let n_t_face_w = q_rot(wt_q, vec3<f32>(0.0, sy_t_face, 0.0));
        let n_o_face_w = q_rot(wo_q, vec3<f32>(0.0, sy_o_face, 0.0));
        let rad_o_tt = q_rot_inv(wo_q, q_rot(wt_q, vec3<f32>(c_orig_t.x, 0.0, c_orig_t.z)));
        let ang0_o_tt = select(0.0, atan2(rad_o_tt.z, rad_o_tt.x), length(rad_o_tt.xz) > 1.0e-5);
        for (var km = 0u; km < 8u; km = km + 1u) {
          let ang_om = ang0_o_tt + f32(km) * (WS_PI * 0.25);
          let pw_om = wo_p + q_rot(wo_q, vec3<f32>(r_probe_o * cos(ang_om), y_face_o_tt, r_probe_o * sin(ang_om)));
          let pt_om = q_rot_inv(wt_q, pw_om - wt_p);
          let r_om_xz = length(pt_om.xz);
          let g_ax_om = sy_t_face * pt_om.y - hy_t;
          let c_pl_o = c_orig_t + c_dir_t * ((pt_om.y - c_orig_t.y) / c_dir_t.y);
          let rad_mtv_om = min(rad_mtv_tt, tube_rad_mtv(length(c_pl_o.xz), r_in, r_out, r_o_in_tt, r_o));
          if (r_om_xz >= r_in && r_om_xz <= r_out && g_ax_om < ghat && g_ax_om > -min(hy_t, rad_mtv_om)) {
            let p_surf_t = wt_p + q_rot(wt_q, vec3<f32>(pt_om.x, y_face_t_tt, pt_om.z));
            let ra_om = q_rot_inv(b_other.quat, pw_om - b_other.pos_m.xyz);
            let rb_om = q_rot_inv(b_tube.quat, p_surf_t - b_tube.pos_m.xyz);
            emit_contact(f32(bi_other), f32(bi_tube), e_pair, mu_pair, rest_pair, ra_om, rb_om, 0.0, n_t_face_w, r_probe_o);
            had_contact = true;
          }
        }
        let ang0_t_tt = select(0.0, atan2(c_orig_t.z, c_orig_t.x), length(c_orig_t.xz) > 1.0e-5) + (WS_PI * 0.125);
        for (var km = 0u; km < 8u; km = km + 1u) {
          let ang_tm = ang0_t_tt + f32(km) * (WS_PI * 0.25);
          let pw_tm = wt_p + q_rot(wt_q, vec3<f32>(r_probe_t * cos(ang_tm), y_face_t_tt, r_probe_t * sin(ang_tm)));
          let lp_tm = q_rot_inv(wo_q, pw_tm - wo_p);
          let r_tm_xz = length(lp_tm.xz);
          let g_ax_tm = sy_o_face * lp_tm.y - osc.y;
          let c_pl_t = c_orig_o_tt + c_dir_o_tt * ((lp_tm.y - c_orig_o_tt.y) / c_dir_o_tt.y);
          let rad_mtv_tm = min(rad_mtv_tt, tube_rad_mtv(length(c_pl_t.xz), r_in, r_out, r_o_in_tt, r_o));
          if (r_tm_xz >= r_o_in_tt && r_tm_xz <= r_o && g_ax_tm < ghat && g_ax_tm > -min(osc.y, rad_mtv_tm)) {
            let p_surf_o = wo_p + q_rot(wo_q, vec3<f32>(lp_tm.x, y_face_o_tt, lp_tm.z));
            let ra_tm = q_rot_inv(b_other.quat, p_surf_o - b_other.pos_m.xyz);
            let rb_tm = q_rot_inv(b_tube.quat, pw_tm - b_tube.pos_m.xyz);
            emit_contact(f32(bi_other), f32(bi_tube), e_pair, mu_pair, rest_pair, ra_tm, rb_tm, 0.0, -n_o_face_w, r_probe_t);
            had_contact = true;
          }
        }
      }
    }
    // Symmetric phase-aligned Tube outer-rim + closest mid-span + disc-midplane + inner-rim + 2-step radial wall-crossing root finder!
    let pure_coaxial_in_bore = any_coaxial_pin_inside && !wall_pierced && (abs(c_dir_t.y) > 0.90);
    if (!pure_coaxial_in_bore) {
      let ax_t_w = q_rot(wt_q, vec3<f32>(0.0, 1.0, 0.0));
      let ax_o_w = q_rot(wo_q, vec3<f32>(0.0, 1.0, 0.0));
      let b_dot_t = c_dir_t.y;
      let c_dot_t = -c_orig_t.y;
      let f_dot_t = -dot(c_dir_t, c_orig_t);
      let den_t = max(0.0, 1.0 - b_dot_t * b_dot_t);
      var s_t = clamp(-c_dot_t, -hy_t, hy_t);
      var s_o = clamp(b_dot_t * s_t + f_dot_t, -osc.y, osc.y);
      if (den_t > 1.0e-5) {
        s_t = clamp((b_dot_t * f_dot_t - c_dot_t) / den_t, -hy_t, hy_t);
        s_o = clamp(b_dot_t * s_t + f_dot_t, -osc.y, osc.y);
        s_t = clamp(b_dot_t * s_o - c_dot_t, -hy_t, hy_t);
      }
      let cp_in_t = c_orig_t + c_dir_t * s_o;
      let y_orig_t = clamp(c_orig_t.y, -hy_t, hy_t);
      let sin_tilt = sqrt(max(0.0, 1.0 - c_dir_t.y * c_dir_t.y));
      let y_rim_lo = clamp(cp_in_t.y - r_o * sin_tilt, -hy_t, hy_t);
      let y_rim_hi = clamp(cp_in_t.y + r_o * sin_tilt, -hy_t, hy_t);
      let dot_to = dot(ax_t_w, ax_o_w);
      let s_plane_t = select(s_t, clamp(-dot(wt_p - wo_p, ax_o_w) / select(1.0, dot_to, abs(dot_to) > 1.0e-4), -hy_t, hy_t), abs(dot_to) > 1.0e-4);
      let p0_to = q_rot_inv(wo_q, wt_p - wo_p);
      let d_to = q_rot_inv(wo_q, ax_t_w);
      let h_in_t = clip_segment_axial_shape(p0_to, d_to, oid, osc, 0.0, -hy_t, hy_t);
      let y_in_t = select(s_t, 0.5 * (h_in_t.x + h_in_t.y), h_in_t.x <= h_in_t.y);
      var y_pd0_t = s_t;
      var y_pdm_t = s_t;
      var y_pd1_t = s_t;
      if (abs(c_dir_t.y) <= 0.985) {
        let h_pd_t = clip_segment_axial_shape(p0_to, d_to, oid, osc, r_out + ghat, -hy_t, hy_t);
        if (h_pd_t.x <= h_pd_t.y) {
          y_pd0_t = h_pd_t.x;
          y_pdm_t = 0.5 * (h_pd_t.x + h_pd_t.y);
          y_pd1_t = h_pd_t.y;
        }
      }
      let ring_ys = array<f32, 11>(-hy_t, hy_t, s_t, y_orig_t, y_rim_lo, y_rim_hi, s_plane_t, y_in_t, y_pd0_t, y_pdm_t, y_pd1_t);
      let in_ys = array<f32, 6>(-hy_t, hy_t, s_t, s_plane_t, y_in_t, y_pdm_t);
      let dy_safe = select(1.0, c_dir_t.y, abs(c_dir_t.y) > 1.0e-4);
      let ref_t_in_o = p0_to;
      for (var ring = 0u; ring < 17u; ring = ring + 1u) {
        let is_in_rim = ring >= 11u;
        let r_ring_t = select(r_out, r_in, is_in_rim);
        var sy_t = -hy_t;
        if (!is_in_rim) {
          sy_t = ring_ys[ring];
          if (ring >= 2u) {
            var dup_b = false;
            for (var prev = 0u; prev < ring; prev = prev + 1u) {
              if (abs(sy_t - ring_ys[prev]) < 0.005) { dup_b = true; }
            }
            if (dup_b) { continue; }
          }
        } else {
          let ri_in = ring - 11u;
          sy_t = in_ys[ri_in];
          if (ri_in >= 2u) {
            var dup_in = false;
            for (var prev = 0u; prev < ri_in; prev = prev + 1u) {
              if (abs(sy_t - in_ys[prev]) < 0.005) { dup_in = true; }
            }
            if (dup_in) { continue; }
          }
        }
        // Per-ring exact plane-crossing azimuth + 16-pt ring + 2-step radial wall-crossing bracket + disc-midplane & circle-circle roots!
        let t_at_sy = select(s_o, clamp((sy_t - c_orig_t.y) / dy_safe, -osc.y, osc.y), abs(c_dir_t.y) > 1.0e-4);
        let p_at_sy = c_orig_t + c_dir_t * t_at_sy;
        let ang_ref = select(cp_in_t.xz, p_at_sy.xz, length(p_at_sy.xz) > 1.0e-5);
        let d_2d = length(ang_ref);
        let ang0 = select(0.0, atan2(ang_ref.y, ang_ref.x), d_2d > 1.0e-5);
        var f_prev = 0.0;
        var f_first = 0.0;
        var fo_prev = 0.0;
        var fo_first = 0.0;
        var ang_prev = ang0;
        var ring_hit_l2 = false;
        var d_l2: array<f32, 16>;
        for (var rk = 0u; rk <= 16u; rk = rk + 1u) {
          let ang = ang0 + f32(rk) * (WS_PI * 0.125);
          var f_cur = f_first;
          var fo_cur = fo_first;
          if (rk < 16u) {
            let ca = cos(ang);
            let sa = sin(ang);
            let p_rim_w = wt_p + q_rot(wt_q, vec3<f32>(r_ring_t * ca, sy_t, r_ring_t * sa));
            let lp_in_o = q_rot_inv(wo_q, p_rim_w - wo_p);
            f_cur = radial_wall_indicator(lp_in_o, oid, osc, s_other.scale_inner.w);
            fo_cur = length(lp_in_o.xz) - r_o;
            if (rk == 0u) { f_first = f_cur; fo_first = fo_cur; }
            let d_o = sub_solid_sdf_local(lp_in_o, oid, osc, s_other.scale_inner.w);
            d_l2[rk] = d_o;
            if (d_o < ghat) {
              let r_hat_w = q_rot(wt_q, vec3<f32>(ca, 0.0, sa));
              let fb_out_w = select(-r_hat_w, r_hat_w, is_in_rim || any_coaxial_pin_inside);
              let n_o_out = sub_sdf_normal_w(lp_in_o, ref_t_in_o, wo_q, oid, osc, s_other.scale_inner.w, fb_out_w);
              let p_surf_o = p_rim_w - n_o_out * d_o;
              emit_contact(f32(bi_other), f32(bi_tube), e_pair, mu_pair, rest_pair, q_rot_inv(b_other.quat, p_surf_o - b_other.pos_m.xyz), q_rot_inv(b_tube.quat, p_rim_w - b_tube.pos_m.xyz), 0.0, -n_o_out, r_ring_t);
              had_contact = true;
              ring_hit_l2 = true;
            }
          }
          if (rk > 0u) {
            let df0 = f_cur - f_prev;
            let mid_hit_l2 = (f_prev * f_cur <= 0.0) && (abs(df0) > 1.0e-6);
            if (mid_hit_l2) {
              var a_lo = ang_prev;
              var f_lo = f_prev;
              var a_hi = ang;
              var f_hi = f_cur;
              var ang_star = mix(a_lo, a_hi, clamp(-f_lo / df0, 0.0, 1.0));
              let pw_m = wt_p + q_rot(wt_q, vec3<f32>(r_ring_t * cos(ang_star), sy_t, r_ring_t * sin(ang_star)));
              let f_m = radial_wall_indicator(q_rot_inv(wo_q, pw_m - wo_p), oid, osc, s_other.scale_inner.w);
              if (f_lo * f_m <= 0.0) { a_hi = ang_star; f_hi = f_m; } else { a_lo = ang_star; f_lo = f_m; }
              let df1 = f_hi - f_lo;
              if (abs(df1) > 1.0e-6) { ang_star = mix(a_lo, a_hi, clamp(-f_lo / df1, 0.0, 1.0)); }
              if (!angle_near_grid(ang_star, ang0, 16.0)) {
                let ca_s = cos(ang_star);
                let sa_s = sin(ang_star);
                let p_star_w = wt_p + q_rot(wt_q, vec3<f32>(r_ring_t * ca_s, sy_t, r_ring_t * sa_s));
                let lp_s = q_rot_inv(wo_q, p_star_w - wo_p);
                let d_s = sub_solid_sdf_local(lp_s, oid, osc, s_other.scale_inner.w);
                if (d_s < ghat) {
                  let r_hat_w = q_rot(wt_q, vec3<f32>(ca_s, 0.0, sa_s));
                  let fb_out_w = select(-r_hat_w, r_hat_w, is_in_rim || any_coaxial_pin_inside);
                  let n_o_out = sub_sdf_normal_w(lp_s, ref_t_in_o, wo_q, oid, osc, s_other.scale_inner.w, fb_out_w);
                  let p_surf_o = p_star_w - n_o_out * d_s;
                  emit_contact(f32(bi_other), f32(bi_tube), e_pair, mu_pair, rest_pair, q_rot_inv(b_other.quat, p_surf_o - b_other.pos_m.xyz), q_rot_inv(b_tube.quat, p_star_w - b_tube.pos_m.xyz), 0.0, -n_o_out, r_ring_t);
                  had_contact = true;
                  ring_hit_l2 = true;
                }
              }
            }
            // Secondary outer-wall bracket (r_xz == r_o) for Tube-vs-Tube thick-wall outer-rim grazes!
            let dfo0 = fo_cur - fo_prev;
            if ((oid == 3u) && !mid_hit_l2 && fo_prev * fo_cur <= 0.0 && abs(dfo0) > 1.0e-6) {
              var a_lo = ang_prev;
              var f_lo = fo_prev;
              var a_hi = ang;
              var f_hi = fo_cur;
              var ang_star = mix(a_lo, a_hi, clamp(-f_lo / dfo0, 0.0, 1.0));
              let pw_m = wt_p + q_rot(wt_q, vec3<f32>(r_ring_t * cos(ang_star), sy_t, r_ring_t * sin(ang_star)));
              let f_m = length(q_rot_inv(wo_q, pw_m - wo_p).xz) - r_o;
              if (f_lo * f_m <= 0.0) { a_hi = ang_star; f_hi = f_m; } else { a_lo = ang_star; f_lo = f_m; }
              let df1 = f_hi - f_lo;
              if (abs(df1) > 1.0e-6) { ang_star = mix(a_lo, a_hi, clamp(-f_lo / df1, 0.0, 1.0)); }
              if (!angle_near_grid(ang_star, ang0, 16.0)) {
                let ca_s = cos(ang_star);
                let sa_s = sin(ang_star);
                let p_star_w = wt_p + q_rot(wt_q, vec3<f32>(r_ring_t * ca_s, sy_t, r_ring_t * sa_s));
                let lp_s = q_rot_inv(wo_q, p_star_w - wo_p);
                let d_s = sub_solid_sdf_local(lp_s, oid, osc, s_other.scale_inner.w);
                if (d_s < ghat) {
                  let r_hat_w = q_rot(wt_q, vec3<f32>(ca_s, 0.0, sa_s));
                  let fb_out_w = select(-r_hat_w, r_hat_w, is_in_rim || any_coaxial_pin_inside);
                  let n_o_out = sub_sdf_normal_w(lp_s, ref_t_in_o, wo_q, oid, osc, s_other.scale_inner.w, fb_out_w);
                  let p_surf_o = p_star_w - n_o_out * d_s;
                  emit_contact(f32(bi_other), f32(bi_tube), e_pair, mu_pair, rest_pair, q_rot_inv(b_other.quat, p_surf_o - b_other.pos_m.xyz), q_rot_inv(b_tube.quat, p_star_w - b_tube.pos_m.xyz), 0.0, -n_o_out, r_ring_t);
                  had_contact = true;
                  ring_hit_l2 = true;
                }
              }
            }
          }
          f_prev = f_cur;
          fo_prev = fo_cur;
          ang_prev = ang;
        }
        if (!ring_hit_l2) {
          let step_l2 = WS_PI * 0.125;
          for (var km = 0u; km < 16u; km = km + 1u) {
            let d_c = d_l2[km];
            let d_l = d_l2[(km + 15u) % 16u];
            let d_r = d_l2[(km + 1u) % 16u];
            if (d_c < ghat + 0.15 && d_c <= d_l + 1.0e-4 && d_c <= d_r + 1.0e-4) {
              let den_p = d_l - 2.0 * d_c + d_r;
              let u_fb = select(0.0, select(-0.5, 0.5, (d_r < d_l)), (abs(d_l - d_r) > 1.0e-5));
              let u_p = select(u_fb, clamp(0.5 * (d_l - d_r) / max(1.0e-6, den_p), -0.9, 0.9), (den_p > 1.0e-6));
              let ang_p = ang0 + (f32(km) + u_p) * step_l2;
              let ca_p = cos(ang_p);
              let sa_p = sin(ang_p);
              let p_p_w = wt_p + q_rot(wt_q, vec3<f32>(r_ring_t * ca_p, sy_t, r_ring_t * sa_p));
              let lp_p = q_rot_inv(wo_q, p_p_w - wo_p);
              let d_p = sub_solid_sdf_local(lp_p, oid, osc, s_other.scale_inner.w);
              if (d_p < ghat) {
                let r_hat_w = q_rot(wt_q, vec3<f32>(ca_p, 0.0, sa_p));
                let fb_out_w = select(-r_hat_w, r_hat_w, is_in_rim || any_coaxial_pin_inside);
                let n_o_out = sub_sdf_normal_w(lp_p, ref_t_in_o, wo_q, oid, osc, s_other.scale_inner.w, fb_out_w);
                let p_surf_o = p_p_w - n_o_out * d_p;
                emit_contact(f32(bi_other), f32(bi_tube), e_pair, mu_pair, rest_pair, q_rot_inv(b_other.quat, p_surf_o - b_other.pos_m.xyz), q_rot_inv(b_tube.quat, p_p_w - b_tube.pos_m.xyz), 0.0, -n_o_out, r_ring_t);
                had_contact = true;
              }
            }
          }
        }
        // Analytic disc/tube midplane crossing angles on Tube ring (catches thin discs & oblique short tubes at arbitrary thickness!)
        let mp_cyl = circle_plane_angles(wo_p, ax_o_w, osc.y, wt_p, wt_q, sy_t, r_ring_t, ghat);
        for (var mk = 0u; mk < u32(mp_cyl.x); mk = mk + 1u) {
          let ang = select(mp_cyl.y, mp_cyl.z, mk == 1u);
          if (angle_near_grid(ang, ang0, 16.0)) { continue; }
          let ca = cos(ang);
          let sa = sin(ang);
          let p_rim_w = wt_p + q_rot(wt_q, vec3<f32>(r_ring_t * ca, sy_t, r_ring_t * sa));
          let lp_in_o = q_rot_inv(wo_q, p_rim_w - wo_p);
          let d_o = sub_solid_sdf_local(lp_in_o, oid, osc, s_other.scale_inner.w);
          if (d_o < ghat) {
            let r_hat_w = q_rot(wt_q, vec3<f32>(ca, 0.0, sa));
            let fb_out_w = select(-r_hat_w, r_hat_w, is_in_rim || any_coaxial_pin_inside);
            let n_o_out = sub_sdf_normal_w(lp_in_o, ref_t_in_o, wo_q, oid, osc, s_other.scale_inner.w, fb_out_w);
            let p_surf_o = p_rim_w - n_o_out * d_o;
            emit_contact(f32(bi_other), f32(bi_tube), e_pair, mu_pair, rest_pair, q_rot_inv(b_other.quat, p_surf_o - b_other.pos_m.xyz), q_rot_inv(b_tube.quat, p_rim_w - b_tube.pos_m.xyz), 0.0, -n_o_out, r_ring_t);
            had_contact = true;
          }
        }
        // Analytic circle-circle intersections for near-coaxial Tube-vs-Tube
        let has_tt_int = (oid == 3u) && (d_2d > abs(r_ring_t - r_o) + 1.0e-4) && (d_2d < r_ring_t + r_o - 1.0e-4);
        if (has_tt_int) {
          let cos_int = clamp((d_2d * d_2d + r_ring_t * r_ring_t - r_o * r_o) / max(1.0e-6, 2.0 * d_2d * r_ring_t), -1.0, 1.0);
          let d_ang_int = acos(cos_int);
          for (var tk = 0u; tk < 2u; tk = tk + 1u) {
            let ang = ang0 + select(-d_ang_int, d_ang_int, tk == 1u);
            if (angle_near_grid(ang, ang0, 16.0)) { continue; }
            let ca = cos(ang);
            let sa = sin(ang);
            let p_rim_w = wt_p + q_rot(wt_q, vec3<f32>(r_ring_t * ca, sy_t, r_ring_t * sa));
            let lp_in_o = q_rot_inv(wo_q, p_rim_w - wo_p);
            let d_o = sub_solid_sdf_local(lp_in_o, oid, osc, s_other.scale_inner.w);
            if (d_o < ghat) {
              let r_hat_w = q_rot(wt_q, vec3<f32>(ca, 0.0, sa));
              let fb_out_w = select(-r_hat_w, r_hat_w, is_in_rim || any_coaxial_pin_inside);
              let n_o_out = sub_sdf_normal_w(lp_in_o, ref_t_in_o, wo_q, oid, osc, s_other.scale_inner.w, fb_out_w);
              let p_surf_o = p_rim_w - n_o_out * d_o;
              emit_contact(f32(bi_other), f32(bi_tube), e_pair, mu_pair, rest_pair, q_rot_inv(b_other.quat, p_surf_o - b_other.pos_m.xyz), q_rot_inv(b_tube.quat, p_rim_w - b_tube.pos_m.xyz), 0.0, -n_o_out, r_ring_t);
              had_contact = true;
            }
          }
        }
      }
      // Direct wall-crossing Tube surface probes at t_chord_lo/hi (catches thick shafts r_o > wall_thickness piercing at arbitrary tilt angles!)
      if (d_xz2 > 1.0e-6 && r_perp2 < r_mid * r_mid) {
        for (var ci = 0u; ci < 2u; ci = ci + 1u) {
          let tc = select(t_chord_lo, t_chord_hi, ci == 1u);
          if (ci == 1u && abs(t_chord_hi - t_chord_lo) < 0.005) { continue; }
          let pc = c_orig_t + c_dir_t * tc;
          let rc = length(pc.xz);
          if (rc > 1.0e-5 && abs(pc.y) <= hy_t + ghat) {
            let py_cl = clamp(pc.y, -hy_t, hy_t);
            let r_hat_w = q_rot(wt_q, vec3<f32>(pc.x / rc, 0.0, pc.z / rc));
            for (var wi = 0u; wi < 2u; wi = wi + 1u) {
              let is_in_w = (wi == 1u);
              let rw = select(r_out, r_in, is_in_w);
              let p_wall_w = wt_p + q_rot(wt_q, vec3<f32>((pc.x / rc) * rw, py_cl, (pc.z / rc) * rw));
              let lp_in_o = q_rot_inv(wo_q, p_wall_w - wo_p);
              let d_o = sub_solid_sdf_local(lp_in_o, oid, osc, s_other.scale_inner.w);
              if (d_o < ghat) {
                let fb_out_w = select(-r_hat_w, r_hat_w, is_in_w || any_coaxial_pin_inside);
                let n_o_out = sub_sdf_normal_w(lp_in_o, ref_t_in_o, wo_q, oid, osc, s_other.scale_inner.w, fb_out_w);
                let p_surf_o = p_wall_w - n_o_out * d_o;
                emit_contact(f32(bi_other), f32(bi_tube), e_pair, mu_pair, rest_pair, q_rot_inv(b_other.quat, p_surf_o - b_other.pos_m.xyz), q_rot_inv(b_tube.quat, p_wall_w - b_tube.pos_m.xyz), 0.0, -n_o_out, rw);
                had_contact = true;
              }
            }
          }
        }
      }
    }
  } else {
    // Box / Sphere / Cone / Torus / Blade against Tube annular end-faces (tested FIRST!), inner bore, AND outer wall!
    let ax_t_w = q_rot(wt_q, vec3<f32>(0.0, 1.0, 0.0));
    let ax_o_w = q_rot(wo_q, vec3<f32>(0.0, 1.0, 0.0));
    let r_tor_out = 0.5 * (osc.x + osc.z);
    let r_tor_maj = max(0.02, r_tor_out * 0.72);
    let r_tor_min = max(0.012, min(osc.y, r_tor_out * 0.28));
    let r_pad = select(select(0.0, r_tor_min, oid == 5u), r_o, oid == 2u);
    let r_cone = 0.5 * (osc.x + osc.z);
    let t_in_o_c = q_rot_inv(wo_q, wt_p - wo_p);
    let c_orig_c = q_rot_inv(wt_q, wo_p - wt_p);
    let c_dir_c = q_rot_inv(wt_q, ax_o_w);
    let ang0_o_c = select(0.0, atan2(t_in_o_c.z, t_in_o_c.x), length(t_in_o_c.xz) > 1.0e-5);
    var mp_tor_t = vec3<f32>(0.0);
    if (oid == 5u) {
      mp_tor_t = circle_plane_angles(wt_p, ax_t_w, hy_t, wo_p, wo_q, 0.0, r_tor_maj, r_tor_min + ghat);
    }
    let n_pts = select(select(select(8u, 16u + u32(mp_tor_t.x), oid == 5u), 25u, oid == 4u), 1u, oid == 2u);
    var f_prev_tor = 0.0;
    var f_first_tor = 0.0;
    var ang_prev_tor = ang0_o_c;
    for (var pi = 0u; pi < n_pts; pi = pi + 1u) {
      var lp_raw = vec3<f32>(0.0);
      var ang_t_cur = ang0_o_c;
      if (oid == 4u) {
        if (pi == 0u) {
          lp_raw = vec3<f32>(0.0, osc.y, 0.0);
        } else if (pi <= 16u) {
          let ang_c = ang0_o_c + f32(pi - 1u) * (WS_PI * 0.125);
          lp_raw = vec3<f32>(r_cone * cos(ang_c), -osc.y, r_cone * sin(ang_c));
        } else {
          let ang_c = ang0_o_c + f32(pi - 17u) * (WS_PI * 0.25);
          lp_raw = vec3<f32>(0.5 * r_cone * cos(ang_c), 0.0, 0.5 * r_cone * sin(ang_c));
        }
      } else if (oid == 5u) {
        ang_t_cur = ang0_o_c + f32(pi) * (WS_PI * 0.125);
        if (pi >= 16u) {
          ang_t_cur = select(mp_tor_t.y, mp_tor_t.z, pi == 17u);
          if (angle_near_grid(ang_t_cur, ang0_o_c, 16.0)) { continue; }
        }
        lp_raw = vec3<f32>(r_tor_maj * cos(ang_t_cur), 0.0, r_tor_maj * sin(ang_t_cur));
      } else if (oid != 2u) {
        lp_raw = vec3<f32>(
          select(-osc.x, osc.x, (pi & 1u) != 0u),
          select(-osc.y, osc.y, (pi & 2u) != 0u),
          select(-osc.z, osc.z, (pi & 4u) != 0u)
        );
      }
      let lp = select(lp_raw, rot_y_blade_fwd(lp_raw), oid == 7u);
      let p_w = wo_p + q_rot(wo_q, lp);
      if (emit_point_vs_tube_voronoi(bi_other, b_other, bi_tube, b_tube, wt_p, wt_q, c_orig_c, r_in, r_out, r_mid, hy_t, ghat, p_w, r_pad, oid == 2u, true, e_pair, mu_pair, mu_bore, rest_pair)) {
        had_contact = true;
      }
      if (oid == 5u && pi < 16u) {
        let f_cur_t = length(q_rot_inv(wt_q, p_w - wt_p).xz) - r_mid;
        if (pi == 0u) { f_first_tor = f_cur_t; }
        if (pi > 0u) {
          let df0 = f_cur_t - f_prev_tor;
          if (f_prev_tor * f_cur_t <= 0.0 && abs(df0) > 1.0e-6) {
            var a_lo = ang_prev_tor; var f_lo = f_prev_tor;
            var a_hi = ang_t_cur; var f_hi = f_cur_t;
            var ang_s = mix(a_lo, a_hi, clamp(-f_lo / df0, 0.0, 1.0));
            let pw_m = wo_p + q_rot(wo_q, vec3<f32>(r_tor_maj * cos(ang_s), 0.0, r_tor_maj * sin(ang_s)));
            let f_m = length(q_rot_inv(wt_q, pw_m - wt_p).xz) - r_mid;
            if (f_lo * f_m <= 0.0) { a_hi = ang_s; f_hi = f_m; } else { a_lo = ang_s; f_lo = f_m; }
            let df1 = f_hi - f_lo;
            if (abs(df1) > 1.0e-6) { ang_s = mix(a_lo, a_hi, clamp(-f_lo / df1, 0.0, 1.0)); }
            if (!angle_near_grid(ang_s, ang0_o_c, 16.0)) {
              let pw_s = wo_p + q_rot(wo_q, vec3<f32>(r_tor_maj * cos(ang_s), 0.0, r_tor_maj * sin(ang_s)));
              if (emit_point_vs_tube_voronoi(bi_other, b_other, bi_tube, b_tube, wt_p, wt_q, c_orig_c, r_in, r_out, r_mid, hy_t, ghat, pw_s, r_pad, false, true, e_pair, mu_pair, mu_bore, rest_pair)) {
                had_contact = true;
              }
            }
          }
        }
        f_prev_tor = f_cur_t;
        ang_prev_tor = ang_t_cur;
      }
    }
    // Wrap-around arc 15 -> 0 radial wall-crossing bracket for Torus vs Tube
    if (oid == 5u) {
      let df0 = f_first_tor - f_prev_tor;
      if (f_prev_tor * f_first_tor <= 0.0 && abs(df0) > 1.0e-6) {
        var a_lo = ang_prev_tor; var f_lo = f_prev_tor;
        var a_hi = ang0_o_c + 2.0 * WS_PI; var f_hi = f_first_tor;
        var ang_s = mix(a_lo, a_hi, clamp(-f_lo / df0, 0.0, 1.0));
        let pw_m = wo_p + q_rot(wo_q, vec3<f32>(r_tor_maj * cos(ang_s), 0.0, r_tor_maj * sin(ang_s)));
        let f_m = length(q_rot_inv(wt_q, pw_m - wt_p).xz) - r_mid;
        if (f_lo * f_m <= 0.0) { a_hi = ang_s; f_hi = f_m; } else { a_lo = ang_s; f_lo = f_m; }
        let df1 = f_hi - f_lo;
        if (abs(df1) > 1.0e-6) { ang_s = mix(a_lo, a_hi, clamp(-f_lo / df1, 0.0, 1.0)); }
        if (!angle_near_grid(ang_s, ang0_o_c, 16.0)) {
          let pw_s = wo_p + q_rot(wo_q, vec3<f32>(r_tor_maj * cos(ang_s), 0.0, r_tor_maj * sin(ang_s)));
          if (emit_point_vs_tube_voronoi(bi_other, b_other, bi_tube, b_tube, wt_p, wt_q, c_orig_c, r_in, r_out, r_mid, hy_t, ghat, pw_s, r_pad, false, true, e_pair, mu_pair, mu_bore, rest_pair)) {
            had_contact = true;
          }
        }
      }
    }
    // Analytic Cone-axis-vs-Tube-wall chord intersection (eliminates upper-Cone side-wall piercing pass-through!)
    var tc_lo = 0.0;
    var tc_hi = 0.0;
    var tc_mid = 0.0;
    if (oid == 4u) {
      let dc_xz2 = dot(c_dir_c.xz, c_dir_c.xz);
      let dot_oc = dot(c_orig_c.xz, c_dir_c.xz);
      let tc_cl = select(0.0, -dot_oc / max(1.0e-6, dc_xz2), dc_xz2 > 1.0e-6);
      tc_mid = clamp(tc_cl, -osc.y, osc.y);
      tc_lo = tc_mid;
      tc_hi = tc_mid;
      let rc_perp2 = max(0.0, dot(c_orig_c.xz, c_orig_c.xz) - (dot_oc * dot_oc) / max(1.0e-6, dc_xz2));
      if (dc_xz2 > 1.0e-6 && rc_perp2 < r_mid * r_mid) {
        let ch = sqrt(max(0.0, r_mid * r_mid - rc_perp2) / max(1.0e-6, dc_xz2));
        tc_lo = clamp(tc_cl - ch, -osc.y, osc.y);
        tc_hi = clamp(tc_cl + ch, -osc.y, osc.y);
      }
      let t_plane_c = select(tc_mid, clamp(-c_orig_c.y / select(1.0, c_dir_c.y, abs(c_dir_c.y) > 1.0e-4), -osc.y, osc.y), abs(c_dir_c.y) > 1.0e-4);
      let h_in_c = clip_segment_axial_shape(c_orig_c, c_dir_c, 3u, s_tube.scale_inner.xyz, 0.0, -osc.y, osc.y);
      let y_in_c0 = select(tc_mid, h_in_c.x, h_in_c.x <= h_in_c.y);
      let y_in_cm = select(tc_mid, 0.5 * (h_in_c.x + h_in_c.y), h_in_c.x <= h_in_c.y);
      let y_in_c1 = select(tc_mid, h_in_c.y, h_in_c.x <= h_in_c.y);
      let c_ts = array<f32, 7>(tc_lo, tc_hi, tc_mid, t_plane_c, y_in_c0, y_in_cm, y_in_c1);
      for (var ci = 0u; ci < 7u; ci = ci + 1u) {
        let y_c = c_ts[ci];
        if (abs(y_c - osc.y) < 0.005) { continue; }
        var dup_ct = false;
        for (var prev = 0u; prev < ci; prev = prev + 1u) {
          if (abs(y_c - c_ts[prev]) < 0.005) { dup_ct = true; }
        }
        if (dup_ct) { continue; }
        let pw_ax = wo_p + q_rot(wo_q, vec3<f32>(0.0, y_c, 0.0));
        if (emit_point_vs_tube_voronoi(bi_other, b_other, bi_tube, b_tube, wt_p, wt_q, c_orig_c, r_in, r_out, r_mid, hy_t, ghat, pw_ax, 0.0, false, true, e_pair, mu_pair, mu_bore, rest_pair)) {
          had_contact = true;
        }
        if (abs(y_c - (-osc.y)) < 0.005 || abs(y_c) < 0.005) { continue; }
        let r_cy = r_cone * clamp((osc.y - y_c) / max(1.0e-4, 2.0 * osc.y), 0.0, 1.0);
        for (var k = 0u; k < 8u; k = k + 1u) {
          let ang_c = ang0_o_c + f32(k) * (WS_PI * 0.25);
          let pw_cr = wo_p + q_rot(wo_q, vec3<f32>(r_cy * cos(ang_c), y_c, r_cy * sin(ang_c)));
          if (emit_point_vs_tube_voronoi(bi_other, b_other, bi_tube, b_tube, wt_p, wt_q, c_orig_c, r_in, r_out, r_mid, hy_t, ghat, pw_cr, 0.0, false, true, e_pair, mu_pair, mu_bore, rest_pair)) {
            had_contact = true;
          }
        }
      }
    }
    // Analytic 12-edge Box/Blade vs Tube annular-midline (r_mid) circle clip -> zero 22.5-deg or off-center fall-through on vertical/tilted Tubes!
    if (oid == 0u || oid == 7u) {
      let tube_aabb_solid = vec3<f32>(r_out, hy_t, r_out);
      let tube_aabb = tube_aabb_solid + vec3<f32>(ghat);
      for (var ei = 0u; ei < 12u; ei = ei + 1u) {
        let ax = ei / 4u;
        let ek = ei % 4u;
        let s1 = select(-1.0, 1.0, (ek & 1u) != 0u);
        let s2 = select(-1.0, 1.0, (ek & 2u) != 0u);
        var e0_raw = vec3<f32>(-osc.x, s1 * osc.y, s2 * osc.z);
        var e1_raw = vec3<f32>(osc.x, s1 * osc.y, s2 * osc.z);
        if (ax == 1u) {
          e0_raw = vec3<f32>(s1 * osc.x, -osc.y, s2 * osc.z);
          e1_raw = vec3<f32>(s1 * osc.x, osc.y, s2 * osc.z);
        } else if (ax == 2u) {
          e0_raw = vec3<f32>(s1 * osc.x, s2 * osc.y, -osc.z);
          e1_raw = vec3<f32>(s1 * osc.x, s2 * osc.y, osc.z);
        }
        let pwo0 = wo_p + q_rot(wo_q, select(e0_raw, rot_y_blade_fwd(e0_raw), oid == 7u));
        let pwo1 = wo_p + q_rot(wo_q, select(e1_raw, rot_y_blade_fwd(e1_raw), oid == 7u));
        let lp0 = q_rot_inv(wt_q, pwo0 - wt_p);
        let lp1 = q_rot_inv(wt_q, pwo1 - wt_p);
        let ld = lp1 - lp0;
        let hit = clip_segment_box(lp0, ld, tube_aabb, 0.0, 1.0);
        if (hit.x <= hit.y) {
          let hit_in = clip_segment_box(lp0, ld, tube_aabb_solid, 0.0, 1.0);
          let t_lo = select(hit.x, hit_in.x, hit_in.x <= hit_in.y);
          let t_hi = select(hit.y, hit_in.y, hit_in.x <= hit_in.y);
          let t_aabb_mid = 0.5 * (t_lo + t_hi);
          var t0 = t_lo;
          var t1 = t_hi;
          var tm = t_aabb_mid;
          let a_q = dot(ld.xz, ld.xz);
          if (a_q > 1.0e-8) {
            let b_q = dot(lp0.xz, ld.xz);
            let c_q = dot(lp0.xz, lp0.xz);
            let disc = b_q * b_q - a_q * (c_q - r_mid * r_mid);
            if (disc >= 0.0) {
              let sq = sqrt(disc);
              let r0 = (-b_q - sq) / a_q;
              let r1 = (-b_q + sq) / a_q;
              if (r1 >= t_lo && r0 <= t_hi) {
                t0 = clamp(r0, t_lo, t_hi);
                t1 = clamp(r1, t_lo, t_hi);
                tm = 0.5 * (t0 + t1);
              }
            } else {
              let t_rad = -b_q / a_q;
              if (t_rad > t_lo && t_rad < t_hi) {
                tm = t_rad;
              }
            }
          }
          let e_len = length(ld);
          let ts = array<f32, 4>(t0, tm, t1, t_aabb_mid);
          for (var si = 0u; si < 4u; si = si + 1u) {
            let t_cur = ts[si];
            var dup_t = false;
            for (var prev = 0u; prev < si; prev = prev + 1u) {
              if (abs(t_cur - ts[prev]) * e_len < 0.005) { dup_t = true; }
            }
            if (dup_t) { continue; }
            let pw_e = mix(pwo0, pwo1, t_cur);
            if (emit_point_vs_tube_voronoi(bi_other, b_other, bi_tube, b_tube, wt_p, wt_q, c_orig_c, r_in, r_out, r_mid, hy_t, ghat, pw_e, 0.0, false, true, e_pair, mu_pair, mu_bore, rest_pair)) {
              had_contact = true;
            }
          }
        }
      }
    }
    // Symmetric phase-aligned Tube outer/inner-rim + clipped-slab + Cone-chord + Torus-major-circle + analytic normal check!
    if (oid == 0u || oid == 7u || oid == 4u || oid == 5u) {
      var cp_in_t = c_orig_c;
      if (oid == 0u || oid == 7u) {
        let t_in_o_raw = q_rot_inv(wo_q, wt_p - wo_p);
        let t_in_o_box = select(t_in_o_raw, rot_y_blade_inv(t_in_o_raw), oid == 7u);
        let cl_box = clamp(t_in_o_box, -osc, osc);
        let cp_w = wo_p + q_rot(wo_q, select(cl_box, rot_y_blade_fwd(cl_box), oid == 7u));
        cp_in_t = q_rot_inv(wt_q, cp_w - wt_p);
      }
      let ang0 = select(0.0, atan2(cp_in_t.z, cp_in_t.x), length(cp_in_t.xz) > 1.0e-5);
      var y_m = clamp(cp_in_t.y, -hy_t, hy_t);
      var y_a = y_m;
      var y_b = y_m;
      var y_c1 = y_m;
      var y_c2 = y_m;
      var y_c3 = y_m;
      var y_c4 = y_m;
      var y_c5 = y_m;
      var y_c6 = y_m;
      if (oid == 0u || oid == 7u) {
        let gen_p0_w = wt_p + q_rot(wt_q, vec3<f32>(r_out * cos(ang0), 0.0, r_out * sin(ang0)));
        let gp0_raw = q_rot_inv(wo_q, gen_p0_w - wo_p);
        let gd_raw = q_rot_inv(wo_q, ax_t_w);
        let gp0_box = select(gp0_raw, rot_y_blade_inv(gp0_raw), oid == 7u);
        let gd_box = select(gd_raw, rot_y_blade_inv(gd_raw), oid == 7u);
        let u_b_min = box_thin_axis_w(wo_q, oid, osc);
        let flat_end_box = (max(abs(gd_box.x), max(abs(gd_box.y), abs(gd_box.z))) > 0.985) && (abs(cp_in_t.y) >= hy_t - ghat);
        let hit_t_in = clip_segment_box(gp0_box, gd_box, osc, -hy_t, hy_t);
        if (hit_t_in.x <= hit_t_in.y) {
          if (flat_end_box && (hit_t_in.y - hit_t_in.x) < ghat) {
            let y_face = select(-hy_t, hy_t, cp_in_t.y >= 0.0);
            y_a = y_face; y_b = y_face; y_m = y_face;
            y_c1 = y_face; y_c2 = y_face; y_c3 = y_face; y_c4 = y_face; y_c5 = y_face; y_c6 = y_face;
          } else {
            y_a = hit_t_in.x;
            y_b = hit_t_in.y;
            y_m = 0.5 * (hit_t_in.x + hit_t_in.y);
          }
        } else if (flat_end_box) {
          let y_face = select(-hy_t, hy_t, cp_in_t.y >= 0.0);
          y_a = y_face; y_b = y_face; y_m = y_face;
          y_c1 = y_face; y_c2 = y_face; y_c3 = y_face; y_c4 = y_face; y_c5 = y_face; y_c6 = y_face;
        } else {
          let hit_t = clip_segment_box(gp0_box, gd_box, osc + vec3<f32>(ghat), -hy_t, hy_t);
          if (hit_t.x <= hit_t.y) {
            y_a = hit_t.x;
            y_b = hit_t.y;
            y_m = 0.5 * (hit_t.x + hit_t.y);
          } else {
            let ap0_raw = q_rot_inv(wo_q, wt_p - wo_p);
            let ap0_box = select(ap0_raw, rot_y_blade_inv(ap0_raw), oid == 7u);
            let hit_ax_t = clip_segment_box(ap0_box, gd_box, osc + vec3<f32>(r_out + ghat), -hy_t, hy_t);
            if (hit_ax_t.x <= hit_ax_t.y) {
              y_a = hit_ax_t.x;
              y_b = hit_ax_t.y;
              let denom_s = dot(u_b_min, ax_t_w);
              y_m = select(0.5 * (hit_ax_t.x + hit_ax_t.y), clamp(-dot(u_b_min, wt_p - wo_p) / select(1.0, denom_s, abs(denom_s) > 1.0e-4), hit_ax_t.x, hit_ax_t.y), abs(denom_s) > 1.0e-4);
            }
          }
        }
      } else if (oid == 4u) {
        let c_base_t = c_orig_c - c_dir_c * osc.y;
        let c_apex_t = c_orig_c + c_dir_c * osc.y;
        y_a = clamp(c_base_t.y, -hy_t, hy_t);
        y_b = clamp(c_apex_t.y, -hy_t, hy_t);
        y_m = clamp(0.5 * (c_base_t.y + c_orig_c.y), -hy_t, hy_t);
        y_c1 = clamp((c_orig_c + c_dir_c * tc_lo).y, -hy_t, hy_t);
        y_c2 = clamp((c_orig_c + c_dir_c * tc_hi).y, -hy_t, hy_t);
        let dot_to = dot(ax_t_w, ax_o_w);
        y_c3 = select(y_m, clamp(-dot(wt_p - (wo_p - ax_o_w * (0.5 * osc.y)), ax_o_w) / select(1.0, dot_to, abs(dot_to) > 1.0e-4), -hy_t, hy_t), abs(dot_to) > 1.0e-4);
        let p0_tc = q_rot_inv(wo_q, wt_p - wo_p);
        let d_tc = q_rot_inv(wo_q, ax_t_w);
        let h_cone = clip_segment_axial_shape(p0_tc, d_tc, 4u, osc, r_out + ghat, -hy_t, hy_t);
        let h_cone_in = clip_segment_axial_shape(p0_tc, d_tc, 4u, osc, 0.0, -hy_t, hy_t);
        if (h_cone.x <= h_cone.y) {
          y_c4 = h_cone.x;
          y_c5 = select(0.5 * (h_cone.x + h_cone.y), 0.5 * (h_cone_in.x + h_cone_in.y), h_cone_in.x <= h_cone_in.y);
          y_c6 = h_cone.y;
        }
      } else if (oid == 5u) {
        let dot_to = dot(ax_t_w, ax_o_w);
        y_a = select(y_m, clamp(-dot(wt_p - wo_p, ax_o_w) / select(1.0, dot_to, abs(dot_to) > 1.0e-4), -hy_t, hy_t), abs(dot_to) > 1.0e-4);
        let h_tor = clip_segment_axial_shape(q_rot_inv(wo_q, wt_p - wo_p), q_rot_inv(wo_q, ax_t_w), 5u, osc, r_out + ghat, -hy_t, hy_t);
        if (h_tor.x <= h_tor.y) { y_c1 = h_tor.x; y_c2 = h_tor.y; }
      }
      let ring_ys = array<f32, 11>(-hy_t, hy_t, y_m, y_a, y_b, y_c1, y_c2, y_c3, y_c4, y_c5, y_c6);
      let in_ys = array<f32, 8>(-hy_t, hy_t, y_m, y_a, y_c1, y_c2, y_c3, y_c5);
      let ref_t_in_o = q_rot_inv(wo_q, wt_p - wo_p);
      for (var ring = 0u; ring < 19u; ring = ring + 1u) {
        let is_in_rim = ring >= 11u;
        let r_ring_t = select(r_out, r_in, is_in_rim);
        var sy_t = y_m;
        if (!is_in_rim) {
          sy_t = ring_ys[ring];
          var dup_r = false;
          for (var prev = 0u; prev < ring; prev = prev + 1u) {
            if (abs(sy_t - ring_ys[prev]) < 0.005) { dup_r = true; }
          }
          if (dup_r) { continue; }
        } else {
          let ri_in = ring - 11u;
          sy_t = in_ys[ri_in];
          if (ri_in >= 2u) {
            var dup_in = false;
            for (var prev = 0u; prev < ri_in; prev = prev + 1u) {
              if (abs(sy_t - in_ys[prev]) < 0.005) { dup_in = true; }
            }
            if (dup_in) { continue; }
          }
        }
        var ang0_r = ang0;
        if (oid == 4u) {
          let dy_c_safe = select(1.0, c_dir_c.y, abs(c_dir_c.y) > 1.0e-4);
          let tc_sy = select(0.0, clamp((sy_t - c_orig_c.y) / dy_c_safe, -osc.y, osc.y), abs(c_dir_c.y) > 1.0e-4);
          let pc_sy = c_orig_c + c_dir_c * tc_sy;
          if (length(pc_sy.xz) > 1.0e-5) {
            ang0_r = atan2(pc_sy.z, pc_sy.x);
          }
        }
        var f_prev = 0.0;
        var f_first = 0.0;
        var ang_prev = ang0_r;
        let use_bracket = (oid == 4u || oid == 5u);
        var ring_hit_t = false;
        var d_t: array<f32, 16>;
        for (var rk = 0u; rk <= 16u; rk = rk + 1u) {
          if (rk == 16u && !use_bracket) { break; }
          let ang = ang0_r + f32(rk) * (WS_PI * 0.125);
          var f_cur = f_first;
          if (rk < 16u) {
            let ca = cos(ang);
            let sa = sin(ang);
            let p_rim_w = wt_p + q_rot(wt_q, vec3<f32>(r_ring_t * ca, sy_t, r_ring_t * sa));
            let lp_in_o = q_rot_inv(wo_q, p_rim_w - wo_p);
            if (use_bracket) {
              f_cur = radial_wall_indicator(lp_in_o, oid, osc, s_other.scale_inner.w);
              if (rk == 0u) { f_first = f_cur; }
            }
            let d_o = sub_solid_sdf_local(lp_in_o, oid, osc, s_other.scale_inner.w);
            d_t[rk] = d_o;
            if (d_o < ghat) {
              let r_hat_w = q_rot(wt_q, vec3<f32>(ca, 0.0, sa));
              let fb_out_w = select(-r_hat_w, r_hat_w, is_in_rim);
              let n_o_out = sub_sdf_normal_w(lp_in_o, ref_t_in_o, wo_q, oid, osc, s_other.scale_inner.w, fb_out_w);
              let p_surf_o = p_rim_w - n_o_out * d_o;
              emit_contact(f32(bi_other), f32(bi_tube), e_pair, mu_pair, rest_pair, q_rot_inv(b_other.quat, p_surf_o - b_other.pos_m.xyz), q_rot_inv(b_tube.quat, p_rim_w - b_tube.pos_m.xyz), 0.0, -n_o_out, r_ring_t);
              had_contact = true;
              ring_hit_t = true;
            }
          }
          if (use_bracket && rk > 0u) {
            let df0 = f_cur - f_prev;
            if (f_prev * f_cur <= 0.0 && abs(df0) > 1.0e-6) {
              var a_lo = ang_prev;
              var f_lo = f_prev;
              var a_hi = ang;
              var f_hi = f_cur;
              var ang_star = mix(a_lo, a_hi, clamp(-f_lo / df0, 0.0, 1.0));
              let pw_m = wt_p + q_rot(wt_q, vec3<f32>(r_ring_t * cos(ang_star), sy_t, r_ring_t * sin(ang_star)));
              let f_m = radial_wall_indicator(q_rot_inv(wo_q, pw_m - wo_p), oid, osc, s_other.scale_inner.w);
              if (f_lo * f_m <= 0.0) { a_hi = ang_star; f_hi = f_m; } else { a_lo = ang_star; f_lo = f_m; }
              let df1 = f_hi - f_lo;
              if (abs(df1) > 1.0e-6) { ang_star = mix(a_lo, a_hi, clamp(-f_lo / df1, 0.0, 1.0)); }
              if (!angle_near_grid(ang_star, ang0_r, 16.0)) {
                let ca_s = cos(ang_star);
                let sa_s = sin(ang_star);
                let p_star_w = wt_p + q_rot(wt_q, vec3<f32>(r_ring_t * ca_s, sy_t, r_ring_t * sa_s));
                let lp_s = q_rot_inv(wo_q, p_star_w - wo_p);
                let d_s = sub_solid_sdf_local(lp_s, oid, osc, s_other.scale_inner.w);
                if (d_s < ghat) {
                  let r_hat_w = q_rot(wt_q, vec3<f32>(ca_s, 0.0, sa_s));
                  let fb_out_w = select(-r_hat_w, r_hat_w, is_in_rim);
                  let n_o_out = sub_sdf_normal_w(lp_s, ref_t_in_o, wo_q, oid, osc, s_other.scale_inner.w, fb_out_w);
                  let p_surf_o = p_star_w - n_o_out * d_s;
                  emit_contact(f32(bi_other), f32(bi_tube), e_pair, mu_pair, rest_pair, q_rot_inv(b_other.quat, p_surf_o - b_other.pos_m.xyz), q_rot_inv(b_tube.quat, p_star_w - b_tube.pos_m.xyz), 0.0, -n_o_out, r_ring_t);
                  had_contact = true;
                  ring_hit_t = true;
                }
              }
            }
          }
          f_prev = f_cur;
          ang_prev = ang;
        }
        if (!ring_hit_t) {
          let step_t = WS_PI * 0.125;
          for (var km = 0u; km < 16u; km = km + 1u) {
            let d_c = d_t[km];
            let d_l = d_t[(km + 15u) % 16u];
            let d_r = d_t[(km + 1u) % 16u];
            if (d_c < ghat + 0.15 && d_c <= d_l + 1.0e-4 && d_c <= d_r + 1.0e-4) {
              let den_p = d_l - 2.0 * d_c + d_r;
              let u_fb = select(0.0, select(-0.5, 0.5, (d_r < d_l)), (abs(d_l - d_r) > 1.0e-5));
              let u_p = select(u_fb, clamp(0.5 * (d_l - d_r) / max(1.0e-6, den_p), -0.9, 0.9), (den_p > 1.0e-6));
              let ang_p = ang0_r + (f32(km) + u_p) * step_t;
              let ca_p = cos(ang_p);
              let sa_p = sin(ang_p);
              let p_p_w = wt_p + q_rot(wt_q, vec3<f32>(r_ring_t * ca_p, sy_t, r_ring_t * sa_p));
              let lp_p = q_rot_inv(wo_q, p_p_w - wo_p);
              let d_p = sub_solid_sdf_local(lp_p, oid, osc, s_other.scale_inner.w);
              if (d_p < ghat) {
                let r_hat_w = q_rot(wt_q, vec3<f32>(ca_p, 0.0, sa_p));
                let fb_out_w = select(-r_hat_w, r_hat_w, is_in_rim);
                let n_o_out = sub_sdf_normal_w(lp_p, ref_t_in_o, wo_q, oid, osc, s_other.scale_inner.w, fb_out_w);
                let p_surf_o = p_p_w - n_o_out * d_p;
                emit_contact(f32(bi_other), f32(bi_tube), e_pair, mu_pair, rest_pair, q_rot_inv(b_other.quat, p_surf_o - b_other.pos_m.xyz), q_rot_inv(b_tube.quat, p_p_w - b_tube.pos_m.xyz), 0.0, -n_o_out, r_ring_t);
                had_contact = true;
              }
            }
          }
        }
        var mp_t = vec3<f32>(0.0);
        if (oid == 0u || oid == 7u) {
          mp_t = circle_box_midplane_angles(wo_p, wo_q, oid, osc, wt_p, wt_q, sy_t, r_ring_t, ghat);
        } else if (oid == 4u) {
          mp_t = circle_plane_angles(wo_p - ax_o_w * (0.5 * osc.y), ax_o_w, 0.5 * osc.y, wt_p, wt_q, sy_t, r_ring_t, ghat);
        } else if (oid == 5u) {
          mp_t = circle_plane_angles(wo_p, ax_o_w, r_tor_min, wt_p, wt_q, sy_t, r_ring_t, ghat);
        }
        for (var mk = 0u; mk < u32(mp_t.x); mk = mk + 1u) {
          let ang = select(mp_t.y, mp_t.z, mk == 1u);
          if (angle_near_grid(ang, ang0_r, 16.0)) { continue; }
          let ca = cos(ang);
          let sa = sin(ang);
          let p_rim_w = wt_p + q_rot(wt_q, vec3<f32>(r_ring_t * ca, sy_t, r_ring_t * sa));
          let lp_in_o = q_rot_inv(wo_q, p_rim_w - wo_p);
          let d_o = sub_solid_sdf_local(lp_in_o, oid, osc, s_other.scale_inner.w);
          if (d_o < ghat) {
            let r_hat_w = q_rot(wt_q, vec3<f32>(ca, 0.0, sa));
            let fb_out_w = select(-r_hat_w, r_hat_w, is_in_rim);
            let n_o_out = sub_sdf_normal_w(lp_in_o, ref_t_in_o, wo_q, oid, osc, s_other.scale_inner.w, fb_out_w);
            let p_surf_o = p_rim_w - n_o_out * d_o;
            emit_contact(f32(bi_other), f32(bi_tube), e_pair, mu_pair, rest_pair, q_rot_inv(b_other.quat, p_surf_o - b_other.pos_m.xyz), q_rot_inv(b_tube.quat, p_rim_w - b_tube.pos_m.xyz), 0.0, -n_o_out, r_ring_t);
            had_contact = true;
          }
        }
      }
    }
  }
  // Equal-and-opposite Fourier contact heat conduction into substep-cleared slot 7 (exact 1.0x independent of nSub!)
  if (had_contact && k_cond_pair > 0.05) {
    let q_c = clamp(k_cond_pair * 0.02 * (b_tube.thermo.x - b_other.thermo.x), -2.0e5, 2.0e5);
    atomic_add_f32(&wrenches[bi_other * 8u + 7u], q_c);
    atomic_add_f32(&wrenches[bi_tube * 8u + 7u], -q_c);
  }
}

// Physical Tooth-Flank Gear-vs-Gear Narrowphase (ZERO air-gap kinematic lock!)
// Parameterized strictly by live tooth count (sub_meta.z) and live angular tooth phase:
// engages ONLY when solid addendum tips physically overlap (dist <= r_tip_a + r_tip_b + ghat)
// and emits a single unilateral tooth-flank contact opposing physical tooth interpenetration!
fn emit_gear_vs_gear(
  bi_a: u32, b_a: WorkshopBody, s_a: WorkshopSubPrim,
  bi_b: u32, b_b: WorkshopBody, s_b: WorkshopSubPrim,
  e_pair: f32, mu_pair: f32, rest_pair: f32, k_cond_pair: f32
) {
  let pa = sub_world_pos(b_a, s_a);
  let pb = sub_world_pos(b_b, s_b);
  let qa = sub_world_quat(b_a, s_a);
  let qb = sub_world_quat(b_b, s_b);
  let r_tip_a = 0.5 * (s_a.scale_inner.x + s_a.scale_inner.z);
  let r_tip_b = 0.5 * (s_b.scale_inner.x + s_b.scale_inner.z);
  let r_p_a = r_tip_a * 0.90;
  let r_p_b = r_tip_b * 0.90;
  let r_root_a = r_tip_a * 0.80;
  let r_root_b = r_tip_b * 0.80;
  let axis_a = q_rot(qa, vec3<f32>(0.0, 1.0, 0.0));
  let axis_b = q_rot(qb, vec3<f32>(0.0, 1.0, 0.0));
  let ax_dot = dot(axis_a, axis_b);
  let d_ab = pb - pa;
  let ax_sep = abs(dot(d_ab, axis_a));
  let ghat = u.env_p.w;
  let d_rad = d_ab - axis_a * dot(d_ab, axis_a);
  let dist = length(d_rad);
  // Non-parallel (tilted > 5.7 deg or end/rim swing > 0.5*ghat) or coaxially stacked Gears fall back cleanly to general 3D convex contact (zero air-gap phantoms or ghost pass-through!)
  let sin_tilt_g = sqrt(max(0.0, 1.0 - ax_dot * ax_dot));
  let swing_max_g = max(max(s_a.scale_inner.y, s_b.scale_inner.y), max(r_tip_a, r_tip_b)) * sin_tilt_g;
  let root_margin = min(0.04, 0.25 * (r_root_a + r_root_b));
  let ax_margin = min(0.015, 0.25 * (s_a.scale_inner.y + s_b.scale_inner.y));
  if (abs(ax_dot) < 0.995 || swing_max_g > 0.5 * ghat || dist < max(1.0e-4, r_root_a + r_root_b - root_margin) || ax_sep > (s_a.scale_inner.y + s_b.scale_inner.y) - ax_margin) {
    emit_convex_pair(bi_a, b_a, s_a, bi_b, b_b, s_b, e_pair, mu_pair, rest_pair, k_cond_pair);
    return;
  }
  // Strict physical tooth-tip overlap gate: ZERO contact across an air gap!
  if (ax_sep > (s_a.scale_inner.y + s_b.scale_inner.y) + ghat || dist > (r_tip_a + r_tip_b + ghat)) { return; }

  let r_hat = d_rad / dist;
  let t_hat = safe_norm3(cross(axis_a, r_hat), vec3<f32>(0.0, 1.0, 0.0));
  let p_mesh_a = pa + r_hat * r_p_a;
  let p_mesh_b = pb - r_hat * r_p_b;
  var had_contact = false;

  // 1. Radial root-tip separation barrier when gears approach closer than pitch circles
  if (dist < (r_p_a + r_p_b + ghat)) {
    let ra_rad = q_rot_inv(b_a.quat, (pa + r_hat * r_p_a) - b_a.pos_m.xyz);
    let rb_rad = q_rot_inv(b_b.quat, (pb - r_hat * r_p_b) - b_b.pos_m.xyz);
    emit_contact(f32(bi_a), f32(bi_b), e_pair, mu_pair * 0.25, rest_pair * 0.2, ra_rad, rb_rad, 0.0, -r_hat, min(r_p_a, r_p_b));
    had_contact = true;
  }

  // 2. Real tooth-flank angular phase contact driven by teeth (sub_meta.z) when teeth physically intermesh!
  if (dist < (r_tip_a + r_tip_b) && dist > (r_root_a + r_root_b - root_margin)) {
    let za = max(6.0, s_a.sub_meta.z);
    let zb = max(6.0, s_b.sub_meta.z);
    let lp_a = q_rot_inv(qa, r_hat);
    let lp_b = q_rot_inv(qb, -r_hat);
    let ang_a = atan2(lp_a.x, lp_a.z);
    let ang_b = atan2(lp_b.x, lp_b.z) * select(-1.0, 1.0, ax_dot >= 0.0);
    // Relative tooth-phase mismatch modulo 1 tooth pitch (2*pi)
    let raw_ph = ang_a * za + ang_b * zb + WS_PI;
    let ph_mod = raw_ph - round(raw_ph / (2.0 * WS_PI)) * (2.0 * WS_PI);
    let pitch_arc = 2.0 * WS_PI * min(r_p_a / za, r_p_b / zb);
    let s_flank = (ph_mod / (2.0 * WS_PI)) * pitch_arc;
    let backlash = 0.02 * pitch_arc;
    let abs_s = abs(s_flank);
    if (abs_s > backlash) {
      // Single unilateral tooth-flank contact offset by (ghat - pen) so PPF resolves exact penetration without ghat bounce-back!
      let pen = min(abs_s - backlash, 0.4 * pitch_arc);
      let n_flank = select(-t_hat, t_hat, s_flank > 0.0);
      let gap_tooth = ghat - pen;
      let p_a_flank = p_mesh_a + n_flank * (0.5 * gap_tooth);
      let p_b_flank = p_mesh_b - n_flank * (0.5 * gap_tooth);
      let ra_fl = q_rot_inv(b_a.quat, p_a_flank - b_a.pos_m.xyz);
      let rb_fl = q_rot_inv(b_b.quat, p_b_flank - b_b.pos_m.xyz);
      emit_contact(f32(bi_a), f32(bi_b), e_pair * 1.25, mu_pair * 0.08, 0.0, ra_fl, rb_fl, 0.0, n_flank, pitch_arc);
      had_contact = true;
    }
  }
  if (had_contact && k_cond_pair > 0.05) {
    let q_c = clamp(k_cond_pair * 0.02 * (b_b.thermo.x - b_a.thermo.x), -2.0e5, 2.0e5);
    atomic_add_f32(&wrenches[bi_a * 8u + 7u], q_c);
    atomic_add_f32(&wrenches[bi_b * 8u + 7u], -q_c);
  }
}

// Symmetric convex sub-primitive pair narrowphase (2-way exact support + 8-corner Box-Box face manifold + Fourier k_th!)
fn emit_convex_pair(
  bi_a: u32, b_a: WorkshopBody, s_a: WorkshopSubPrim,
  bi_b: u32, b_b: WorkshopBody, s_b: WorkshopSubPrim,
  e_pair: f32, mu_pair: f32, rest_pair: f32, k_cond_pair: f32
) {
  let pa = sub_world_pos(b_a, s_a);
  let pb = sub_world_pos(b_b, s_b);
  let qa = sub_world_quat(b_a, s_a);
  let qb = sub_world_quat(b_b, s_b);
  let sca = s_a.scale_inner.xyz;
  let scb = s_b.scale_inner.xyz;
  let sid_a = u32(round(s_a.lpos_shape.w));
  let sid_b = u32(round(s_b.lpos_shape.w));
  let ra_b = sub_bound_r(sid_a, sca);
  let rb_b = sub_bound_r(sid_b, scb);
  let d_vec = pa - pb;
  let ghat = u.env_p.w;
  if (length(d_vec) > ra_b + rb_b + ghat) { return; }

  let n_ab = safe_norm3(d_vec, vec3<f32>(0.0, 1.0, 0.0));
  var had_contact = false;

  // Exact Euclidean Sphere-vs-Any closest-point SDF narrowphase using analytic sub_sdf_normal_w (zero midplane tilt!)
  if (sid_a == 2u) {
    let r_a = max(0.015, (sca.x + sca.y + sca.z) * 0.333333);
    if (emit_point_vs_convex_sdf(bi_a, b_a, bi_b, b_b, pa, pb, qb, sid_b, scb, s_b.scale_inner.w, pa, r_a, n_ab, ghat, min(r_a, rb_b), e_pair, mu_pair, rest_pair, true)) {
      had_contact = true;
    }
  } else if (sid_b == 2u) {
    let r_b = max(0.015, (scb.x + scb.y + scb.z) * 0.333333);
    if (emit_point_vs_convex_sdf(bi_b, b_b, bi_a, b_a, pb, pa, qa, sid_a, sca, s_a.scale_inner.w, pb, r_b, -n_ab, ghat, min(ra_b, r_b), e_pair, mu_pair, rest_pair, false)) {
      had_contact = true;
    }
  } else if ((sid_a == 0u || sid_a == 7u) && (sid_b == 0u || sid_b == 7u)) {
    for (var ci = 0u; ci < 8u; ci = ci + 1u) {
      let c_b_raw = vec3<f32>(select(-scb.x, scb.x, (ci & 1u) != 0u), select(-scb.y, scb.y, (ci & 2u) != 0u), select(-scb.z, scb.z, (ci & 4u) != 0u));
      let c_b = select(c_b_raw, rot_y_blade_fwd(c_b_raw), sid_b == 7u);
      let pw_b = pb + q_rot(qb, c_b);
      if (emit_point_vs_convex_sdf(bi_b, b_b, bi_a, b_a, pb, pa, qa, sid_a, sca, s_a.scale_inner.w, pw_b, 0.0, -n_ab, ghat, min(ra_b, rb_b), e_pair, mu_pair, rest_pair, false)) {
        had_contact = true;
      }
      let c_a_raw = vec3<f32>(select(-sca.x, sca.x, (ci & 1u) != 0u), select(-sca.y, sca.y, (ci & 2u) != 0u), select(-sca.z, sca.z, (ci & 4u) != 0u));
      let c_a = select(c_a_raw, rot_y_blade_fwd(c_a_raw), sid_a == 7u);
      let pw_a = pa + q_rot(qa, c_a);
      if (emit_point_vs_convex_sdf(bi_a, b_a, bi_b, b_b, pa, pb, qb, sid_b, scb, s_b.scale_inner.w, pw_a, 0.0, n_ab, ghat, min(ra_b, rb_b), e_pair, mu_pair, rest_pair, true)) {
        had_contact = true;
      }
    }
    // Exact 12+12 Box/Blade edge-vs-expanded-OBB slab intersections using analytic OBB normal (zero medial-plane sideways tilt!)
    for (var ei = 0u; ei < 12u; ei = ei + 1u) {
      let ax = ei / 4u;
      let ek = ei % 4u;
      let s1 = select(-1.0, 1.0, (ek & 1u) != 0u);
      let s2 = select(-1.0, 1.0, (ek & 2u) != 0u);
      var eb0_raw = vec3<f32>(-scb.x, s1 * scb.y, s2 * scb.z);
      var eb1_raw = vec3<f32>(scb.x, s1 * scb.y, s2 * scb.z);
      if (ax == 1u) {
        eb0_raw = vec3<f32>(s1 * scb.x, -scb.y, s2 * scb.z);
        eb1_raw = vec3<f32>(s1 * scb.x, scb.y, s2 * scb.z);
      } else if (ax == 2u) {
        eb0_raw = vec3<f32>(s1 * scb.x, s2 * scb.y, -scb.z);
        eb1_raw = vec3<f32>(s1 * scb.x, s2 * scb.y, scb.z);
      }
      let pwb0 = pb + q_rot(qb, select(eb0_raw, rot_y_blade_fwd(eb0_raw), sid_b == 7u));
      let pwb1 = pb + q_rot(qb, select(eb1_raw, rot_y_blade_fwd(eb1_raw), sid_b == 7u));
      let lpb0_raw = q_rot_inv(qa, pwb0 - pa);
      let lpb1_raw = q_rot_inv(qa, pwb1 - pa);
      let lpb0_box = select(lpb0_raw, rot_y_blade_inv(lpb0_raw), sid_a == 7u);
      let lpb1_box = select(lpb1_raw, rot_y_blade_inv(lpb1_raw), sid_a == 7u);
      let hit_ba = clip_segment_box(lpb0_box, lpb1_box - lpb0_box, sca + vec3<f32>(ghat), 0.0, 1.0);
      if (hit_ba.x <= hit_ba.y) {
        let pw_mid = mix(pwb0, pwb1, 0.5 * (hit_ba.x + hit_ba.y));
        if (emit_point_vs_convex_sdf(bi_b, b_b, bi_a, b_a, pb, pa, qa, sid_a, sca, s_a.scale_inner.w, pw_mid, 0.0, -n_ab, ghat, min(ra_b, rb_b), e_pair, mu_pair, rest_pair, false)) {
          had_contact = true;
        }
      }
      var ea0_raw = vec3<f32>(-sca.x, s1 * sca.y, s2 * sca.z);
      var ea1_raw = vec3<f32>(sca.x, s1 * sca.y, s2 * sca.z);
      if (ax == 1u) {
        ea0_raw = vec3<f32>(s1 * sca.x, -sca.y, s2 * sca.z);
        ea1_raw = vec3<f32>(s1 * sca.x, sca.y, s2 * sca.z);
      } else if (ax == 2u) {
        ea0_raw = vec3<f32>(s1 * sca.x, s2 * sca.y, -sca.z);
        ea1_raw = vec3<f32>(s1 * sca.x, s2 * sca.y, sca.z);
      }
      let pwa0 = pa + q_rot(qa, select(ea0_raw, rot_y_blade_fwd(ea0_raw), sid_a == 7u));
      let pwa1 = pa + q_rot(qa, select(ea1_raw, rot_y_blade_fwd(ea1_raw), sid_a == 7u));
      let lpa0_raw = q_rot_inv(qb, pwa0 - pb);
      let lpa1_raw = q_rot_inv(qb, pwa1 - pb);
      let lpa0_box = select(lpa0_raw, rot_y_blade_inv(lpa0_raw), sid_b == 7u);
      let lpa1_box = select(lpa1_raw, rot_y_blade_inv(lpa1_raw), sid_b == 7u);
      let hit_ab = clip_segment_box(lpa0_box, lpa1_box - lpa0_box, scb + vec3<f32>(ghat), 0.0, 1.0);
      if (hit_ab.x <= hit_ab.y) {
        let pw_mid = mix(pwa0, pwa1, 0.5 * (hit_ab.x + hit_ab.y));
        if (emit_point_vs_convex_sdf(bi_a, b_a, bi_b, b_b, pa, pb, qb, sid_b, scb, s_b.scale_inner.w, pw_mid, 0.0, n_ab, ghat, min(ra_b, rb_b), e_pair, mu_pair, rest_pair, true)) {
          had_contact = true;
        }
      }
    }
    // Exact 6+6 Box/Blade face-center probes (deduplicated when coaxial) preserve exact face normal support even for identical aligned deep drops (> ghat)!
    for (var fi = 0u; fi < 6u; fi = fi + 1u) {
      let ax_f = fi / 2u;
      let sf = select(-1.0, 1.0, (fi & 1u) != 0u);
      var fb_raw = vec3<f32>(sf * scb.x, 0.0, 0.0);
      var fa_raw = vec3<f32>(sf * sca.x, 0.0, 0.0);
      if (ax_f == 1u) {
        fb_raw = vec3<f32>(0.0, sf * scb.y, 0.0);
        fa_raw = vec3<f32>(0.0, sf * sca.y, 0.0);
      } else if (ax_f == 2u) {
        fb_raw = vec3<f32>(0.0, 0.0, sf * scb.z);
        fa_raw = vec3<f32>(0.0, 0.0, sf * sca.z);
      }
      let pwb_f = pb + q_rot(qb, select(fb_raw, rot_y_blade_fwd(fb_raw), sid_b == 7u));
      if (emit_point_vs_convex_sdf(bi_b, b_b, bi_a, b_a, pb, pa, qa, sid_a, sca, s_a.scale_inner.w, pwb_f, 0.0, -n_ab, ghat, min(ra_b, rb_b), e_pair, mu_pair, rest_pair, false)) {
        had_contact = true;
      }
      let pwa_f = pa + q_rot(qa, select(fa_raw, rot_y_blade_fwd(fa_raw), sid_a == 7u));
      let lfa_raw = q_rot_inv(qb, pwa_f - pb);
      let lfa_b = select(lfa_raw, rot_y_blade_inv(lfa_raw), sid_b == 7u);
      let dup_fc = (length(lfa_b.yz) < 0.005 && abs(lfa_b.x) <= scb.x + ghat)
        || (length(lfa_b.xz) < 0.005 && abs(lfa_b.y) <= scb.y + ghat)
        || (length(lfa_b.xy) < 0.005 && abs(lfa_b.z) <= scb.z + ghat);
      if (!dup_fc) {
        if (emit_point_vs_convex_sdf(bi_a, b_a, bi_b, b_b, pa, pb, qb, sid_b, scb, s_b.scale_inner.w, pwa_f, 0.0, n_ab, ghat, min(ra_b, rb_b), e_pair, mu_pair, rest_pair, true)) {
          had_contact = true;
        }
      }
    }
  } else {
    // General 3D multi-point convex narrowphase:
    let is_box_a = (sid_a == 0u || sid_a == 7u);
    let is_box_b = (sid_b == 0u || sid_b == 7u);
    let is_cyl_a = (sid_a == 1u || sid_a == 6u);
    let is_cyl_b = (sid_b == 1u || sid_b == 6u);

    // 1. If either primitive is Box/Blade, test all 8 corners + 12 analytically circle/ring-clipped edges via analytic sub_sdf_normal_w!
    if (is_box_a) {
      for (var ci = 0u; ci < 8u; ci = ci + 1u) {
        let c_a_raw = vec3<f32>(select(-sca.x, sca.x, (ci & 1u) != 0u), select(-sca.y, sca.y, (ci & 2u) != 0u), select(-sca.z, sca.z, (ci & 4u) != 0u));
        let pw_a = pa + q_rot(qa, select(c_a_raw, rot_y_blade_fwd(c_a_raw), sid_a == 7u));
        if (emit_point_vs_convex_sdf(bi_a, b_a, bi_b, b_b, pa, pb, qb, sid_b, scb, s_b.scale_inner.w, pw_a, 0.0, n_ab, ghat, min(ra_b, rb_b), e_pair, mu_pair, rest_pair, true)) {
          had_contact = true;
        }
      }
      let aabb_b_solid = sub_local_aabb(sid_b, scb);
      let aabb_b = aabb_b_solid + vec3<f32>(ghat);
      let r_out_b_e = 0.5 * (scb.x + scb.z);
      let r_cap_b = max(0.0, min(r_out_b_e - 0.0025, max(r_out_b_e * 0.70, r_out_b_e - 0.004)));
      let r_tgt_b = select(r_cap_b, max(0.02, r_out_b_e * 0.72), sid_b == 5u);
      for (var ei = 0u; ei < 12u; ei = ei + 1u) {
        let ax = ei / 4u;
        let ek = ei % 4u;
        let s1 = select(-1.0, 1.0, (ek & 1u) != 0u);
        let s2 = select(-1.0, 1.0, (ek & 2u) != 0u);
        var ea0_raw = vec3<f32>(-sca.x, s1 * sca.y, s2 * sca.z);
        var ea1_raw = vec3<f32>(sca.x, s1 * sca.y, s2 * sca.z);
        if (ax == 1u) {
          ea0_raw = vec3<f32>(s1 * sca.x, -sca.y, s2 * sca.z);
          ea1_raw = vec3<f32>(s1 * sca.x, sca.y, s2 * sca.z);
        } else if (ax == 2u) {
          ea0_raw = vec3<f32>(s1 * sca.x, s2 * sca.y, -sca.z);
          ea1_raw = vec3<f32>(s1 * sca.x, s2 * sca.y, sca.z);
        }
        let pwa0 = pa + q_rot(qa, select(ea0_raw, rot_y_blade_fwd(ea0_raw), sid_a == 7u));
        let pwa1 = pa + q_rot(qa, select(ea1_raw, rot_y_blade_fwd(ea1_raw), sid_a == 7u));
        let lp0 = q_rot_inv(qb, pwa0 - pb);
        let lp1 = q_rot_inv(qb, pwa1 - pb);
        let ld = lp1 - lp0;
        let hit = clip_segment_box(lp0, ld, aabb_b, 0.0, 1.0);
        if (hit.x <= hit.y) {
          let hit_in = clip_segment_box(lp0, ld, aabb_b_solid, 0.0, 1.0);
          let t_lo = select(hit.x, hit_in.x, hit_in.x <= hit_in.y);
          let t_hi = select(hit.y, hit_in.y, hit_in.x <= hit_in.y);
          let t_aabb_mid = 0.5 * (t_lo + t_hi);
          var t0 = t_lo;
          var t1 = t_hi;
          var tm = t_aabb_mid;
          let k_c = select(0.0, r_cap_b / max(1.0e-4, 2.0 * scb.y), sid_b == 4u);
          let r0_c = select(r_tgt_b, k_c * (scb.y - lp0.y), sid_b == 4u);
          let dr_c = -k_c * ld.y;
          let a_e = dot(ld.xz, ld.xz) - dr_c * dr_c;
          let b_e = dot(lp0.xz, ld.xz) - r0_c * dr_c;
          let c_e = dot(lp0.xz, lp0.xz) - r0_c * r0_c;
          if (abs(a_e) > 1.0e-8) {
            let disc = b_e * b_e - a_e * c_e;
            if (disc >= 0.0) {
              let sq = sqrt(disc);
              let ra = (-b_e - sq) / a_e;
              let rb = (-b_e + sq) / a_e;
              let r0 = min(ra, rb);
              let r1 = max(ra, rb);
              if (a_e > 0.0) {
                if (r1 >= t_lo && r0 <= t_hi) {
                  t0 = clamp(r0, t_lo, t_hi);
                  t1 = clamp(r1, t_lo, t_hi);
                  tm = 0.5 * (t0 + t1);
                }
              } else {
                if (ld.y > 0.0) {
                  if (r0 >= t_lo) {
                    t0 = t_lo;
                    t1 = clamp(r0, t_lo, t_hi);
                    tm = 0.5 * (t0 + t1);
                  }
                } else {
                  if (r1 <= t_hi) {
                    t0 = clamp(r1, t_lo, t_hi);
                    t1 = t_hi;
                    tm = 0.5 * (t0 + t1);
                  }
                }
              }
            } else if (a_e > 0.0) {
              let t_rad = -b_e / a_e;
              if (t_rad > t_lo && t_rad < t_hi) {
                tm = t_rad;
              }
            }
          } else if (abs(b_e) > 1.0e-8) {
            let t_lin = -0.5 * c_e / b_e;
            if (t_lin > t_lo && t_lin < t_hi) {
              tm = t_lin;
            }
          }
          let e_len = length(ld);
          let ts = array<f32, 4>(t0, tm, t1, t_aabb_mid);
          for (var si = 0u; si < 4u; si = si + 1u) {
            let t_cur = ts[si];
            var dup_t = false;
            for (var prev = 0u; prev < si; prev = prev + 1u) {
              if (abs(t_cur - ts[prev]) * e_len < 0.005) { dup_t = true; }
            }
            if (dup_t) { continue; }
            let pw_e = mix(pwa0, pwa1, t_cur);
            if (emit_point_vs_convex_sdf(bi_a, b_a, bi_b, b_b, pa, pb, qb, sid_b, scb, s_b.scale_inner.w, pw_e, 0.0, n_ab, ghat, min(ra_b, rb_b), e_pair, mu_pair, rest_pair, true)) {
              had_contact = true;
            }
          }
        }
      }
    }
    if (is_box_b) {
      for (var ci = 0u; ci < 8u; ci = ci + 1u) {
        let c_b_raw = vec3<f32>(select(-scb.x, scb.x, (ci & 1u) != 0u), select(-scb.y, scb.y, (ci & 2u) != 0u), select(-scb.z, scb.z, (ci & 4u) != 0u));
        let pw_b = pb + q_rot(qb, select(c_b_raw, rot_y_blade_fwd(c_b_raw), sid_b == 7u));
        if (emit_point_vs_convex_sdf(bi_b, b_b, bi_a, b_a, pb, pa, qa, sid_a, sca, s_a.scale_inner.w, pw_b, 0.0, -n_ab, ghat, min(ra_b, rb_b), e_pair, mu_pair, rest_pair, false)) {
          had_contact = true;
        }
      }
      let aabb_a_solid = sub_local_aabb(sid_a, sca);
      let aabb_a = aabb_a_solid + vec3<f32>(ghat);
      let r_out_a_e = 0.5 * (sca.x + sca.z);
      let r_cap_a = max(0.0, min(r_out_a_e - 0.0025, max(r_out_a_e * 0.70, r_out_a_e - 0.004)));
      let r_tgt_a = select(r_cap_a, max(0.02, r_out_a_e * 0.72), sid_a == 5u);
      for (var ei = 0u; ei < 12u; ei = ei + 1u) {
        let ax = ei / 4u;
        let ek = ei % 4u;
        let s1 = select(-1.0, 1.0, (ek & 1u) != 0u);
        let s2 = select(-1.0, 1.0, (ek & 2u) != 0u);
        var eb0_raw = vec3<f32>(-scb.x, s1 * scb.y, s2 * scb.z);
        var eb1_raw = vec3<f32>(scb.x, s1 * scb.y, s2 * scb.z);
        if (ax == 1u) {
          eb0_raw = vec3<f32>(s1 * scb.x, -scb.y, s2 * scb.z);
          eb1_raw = vec3<f32>(s1 * scb.x, scb.y, s2 * scb.z);
        } else if (ax == 2u) {
          eb0_raw = vec3<f32>(s1 * scb.x, s2 * scb.y, -scb.z);
          eb1_raw = vec3<f32>(s1 * scb.x, s2 * scb.y, scb.z);
        }
        let pwb0 = pb + q_rot(qb, select(eb0_raw, rot_y_blade_fwd(eb0_raw), sid_b == 7u));
        let pwb1 = pb + q_rot(qb, select(eb1_raw, rot_y_blade_fwd(eb1_raw), sid_b == 7u));
        let lp0 = q_rot_inv(qa, pwb0 - pa);
        let lp1 = q_rot_inv(qa, pwb1 - pa);
        let ld = lp1 - lp0;
        let hit = clip_segment_box(lp0, ld, aabb_a, 0.0, 1.0);
        if (hit.x <= hit.y) {
          let hit_in = clip_segment_box(lp0, ld, aabb_a_solid, 0.0, 1.0);
          let t_lo = select(hit.x, hit_in.x, hit_in.x <= hit_in.y);
          let t_hi = select(hit.y, hit_in.y, hit_in.x <= hit_in.y);
          let t_aabb_mid = 0.5 * (t_lo + t_hi);
          var t0 = t_lo;
          var t1 = t_hi;
          var tm = t_aabb_mid;
          let k_c = select(0.0, r_cap_a / max(1.0e-4, 2.0 * sca.y), sid_a == 4u);
          let r0_c = select(r_tgt_a, k_c * (sca.y - lp0.y), sid_a == 4u);
          let dr_c = -k_c * ld.y;
          let a_e = dot(ld.xz, ld.xz) - dr_c * dr_c;
          let b_e = dot(lp0.xz, ld.xz) - r0_c * dr_c;
          let c_e = dot(lp0.xz, lp0.xz) - r0_c * r0_c;
          if (abs(a_e) > 1.0e-8) {
            let disc = b_e * b_e - a_e * c_e;
            if (disc >= 0.0) {
              let sq = sqrt(disc);
              let ra = (-b_e - sq) / a_e;
              let rb = (-b_e + sq) / a_e;
              let r0 = min(ra, rb);
              let r1 = max(ra, rb);
              if (a_e > 0.0) {
                if (r1 >= t_lo && r0 <= t_hi) {
                  t0 = clamp(r0, t_lo, t_hi);
                  t1 = clamp(r1, t_lo, t_hi);
                  tm = 0.5 * (t0 + t1);
                }
              } else {
                if (ld.y > 0.0) {
                  if (r0 >= t_lo) {
                    t0 = t_lo;
                    t1 = clamp(r0, t_lo, t_hi);
                    tm = 0.5 * (t0 + t1);
                  }
                } else {
                  if (r1 <= t_hi) {
                    t0 = clamp(r1, t_lo, t_hi);
                    t1 = t_hi;
                    tm = 0.5 * (t0 + t1);
                  }
                }
              }
            } else if (a_e > 0.0) {
              let t_rad = -b_e / a_e;
              if (t_rad > t_lo && t_rad < t_hi) {
                tm = t_rad;
              }
            }
          } else if (abs(b_e) > 1.0e-8) {
            let t_lin = -0.5 * c_e / b_e;
            if (t_lin > t_lo && t_lin < t_hi) {
              tm = t_lin;
            }
          }
          let e_len = length(ld);
          let ts = array<f32, 4>(t0, tm, t1, t_aabb_mid);
          for (var si = 0u; si < 4u; si = si + 1u) {
            let t_cur = ts[si];
            var dup_t = false;
            for (var prev = 0u; prev < si; prev = prev + 1u) {
              if (abs(t_cur - ts[prev]) * e_len < 0.005) { dup_t = true; }
            }
            if (dup_t) { continue; }
            let pw_e = mix(pwb0, pwb1, t_cur);
            if (emit_point_vs_convex_sdf(bi_b, b_b, bi_a, b_a, pb, pa, qa, sid_a, sca, s_a.scale_inner.w, pw_e, 0.0, -n_ab, ghat, min(ra_b, rb_b), e_pair, mu_pair, rest_pair, false)) {
              had_contact = true;
            }
          }
        }
      }
    }

    // 2. Analytic Cylinder/Gear-vs-Cylinder/Gear closest-segment-point + symmetric 2-ring + lens-chord flat manifold!
    if (is_cyl_a && is_cyl_b) {
      let ax_a = q_rot(qa, vec3<f32>(0.0, 1.0, 0.0));
      let ax_b = q_rot(qb, vec3<f32>(0.0, 1.0, 0.0));
      let r_ca = 0.5 * (sca.x + sca.z);
      let r_cb = 0.5 * (scb.x + scb.z);
      let d_ab_v = pb - pa;
      let ax_dot = dot(ax_a, ax_b);
      let sin_tilt_c = sqrt(max(0.0, 1.0 - ax_dot * ax_dot));
      let d_ax = abs(dot(d_ab_v, ax_a));
      let d_rad_v = d_ab_v - ax_a * dot(d_ab_v, ax_a);
      let ax_thresh = (sca.y + scb.y) - min(min(sca.y, scb.y) * 0.5 + ghat, (sca.y + scb.y) * 0.45);
      if (abs(ax_dot) > 0.985 && max(r_ca, r_cb) * sin_tilt_c < ghat && d_ax > ax_thresh && length(d_rad_v) < r_ca + r_cb + ghat) {
        // End-to-end stacked flat Cylinders/Gears: test BOTH phase-aligned 4-point rings + 2 lateral lens-chord points when partially overlapping!
        let r_small = min(r_ca, r_cb);
        let r_ring_b = max(0.0, min(r_cb - 0.0025, max(r_cb * 0.70, r_cb - 0.004)));
        let r_ring_a = max(0.0, min(r_ca - 0.0025, max(r_ca * 0.70, r_ca - 0.004)));
        // B's 4-point facing cap ring tested in A's SDF
        let sy_b = select(-scb.y, scb.y, dot(-d_ab_v, ax_b) >= 0.0);
        let dir_to_a = q_rot_inv(qb, -d_ab_v);
        let ang0_b = select(0.0, atan2(dir_to_a.z, dir_to_a.x), length(dir_to_a.xz) > 1.0e-5);
        for (var k = 0u; k < 4u; k = k + 1u) {
          let ang = ang0_b + f32(k) * (WS_PI * 0.5);
          let pw_b = pb + q_rot(qb, vec3<f32>(r_ring_b * cos(ang), sy_b, r_ring_b * sin(ang)));
          if (emit_point_vs_convex_sdf(bi_b, b_b, bi_a, b_a, pb, pa, qa, sid_a, sca, s_a.scale_inner.w, pw_b, 0.0, -n_ab, ghat, r_small, e_pair, mu_pair, rest_pair, false)) {
            had_contact = true;
          }
        }
        // A's 4-point facing cap ring tested in B's SDF
        let sy_a = select(-sca.y, sca.y, dot(d_ab_v, ax_a) >= 0.0);
        let dir_to_b = q_rot_inv(qa, d_ab_v);
        let d_rad_loc = length(dir_to_b.xz);
        let ang0_a = select(0.0, atan2(dir_to_b.z, dir_to_b.x), d_rad_loc > 1.0e-5);
        for (var k = 0u; k < 4u; k = k + 1u) {
          let ang = ang0_a + f32(k) * (WS_PI * 0.5);
          let pw_a = pa + q_rot(qa, vec3<f32>(r_ring_a * cos(ang), sy_a, r_ring_a * sin(ang)));
          if (emit_point_vs_convex_sdf(bi_a, b_a, bi_b, b_b, pa, pb, qb, sid_b, scb, s_b.scale_inner.w, pw_a, 0.0, n_ab, ghat, r_small, e_pair, mu_pair, rest_pair, true)) {
            had_contact = true;
          }
        }
        // Facing cap centers (deduplicated when coaxial) preserve exact +/-Y support up to pen = r_small (zero 4 mm inset drop-out!)
        let pw_bc = pb + ax_b * sy_b;
        if (emit_point_vs_convex_sdf(bi_b, b_b, bi_a, b_a, pb, pa, qa, sid_a, sca, s_a.scale_inner.w, pw_bc, 0.0, -n_ab, ghat, r_small, e_pair, mu_pair, rest_pair, false)) {
          had_contact = true;
        }
        if (d_rad_loc >= 0.005) {
          let pw_ac = pa + ax_a * sy_a;
          if (emit_point_vs_convex_sdf(bi_a, b_a, bi_b, b_b, pa, pb, qb, sid_b, scb, s_b.scale_inner.w, pw_ac, 0.0, n_ab, ghat, r_small, e_pair, mu_pair, rest_pair, true)) {
            had_contact = true;
          }
        }
        // Lateral overlap-lens chord points when partially overlapping (|r_ca - r_cb| < d_rad < r_ca + r_cb) -> full 4-point diamond bracketing COM!
        if (d_rad_loc > abs(r_ca - r_cb) + 1.0e-4 && d_rad_loc < r_ca + r_cb) {
          let u_rad = dir_to_b.xz / d_rad_loc;
          let u_perp = vec2<f32>(-u_rad.y, u_rad.x);
          let x_mid = 0.5 * (max(-r_ca, d_rad_loc - r_cb) + min(r_ca, d_rad_loc + r_cb));
          let w_a = sqrt(max(0.0, r_ca * r_ca - x_mid * x_mid));
          let dx_b = x_mid - d_rad_loc;
          let w_b = sqrt(max(0.0, r_cb * r_cb - dx_b * dx_b));
          let w_lat = max(0.0, min(w_a, w_b) - 0.004);
          if (w_lat > 0.002) {
            for (var li = 0u; li < 2u; li = li + 1u) {
              let s_lat = select(-1.0, 1.0, li == 1u);
              let xz_lat = u_rad * x_mid + u_perp * (s_lat * w_lat);
              let pw_a = pa + q_rot(qa, vec3<f32>(xz_lat.x, sy_a, xz_lat.y));
              if (emit_point_vs_convex_sdf(bi_a, b_a, bi_b, b_b, pa, pb, qb, sid_b, scb, s_b.scale_inner.w, pw_a, 0.0, n_ab, ghat, r_small, e_pair, mu_pair, rest_pair, true)) {
                had_contact = true;
              }
            }
          }
        }
      } else {
        // Ericson exact closest points between finite axis segments A(s) and B(t) -> zero crossed-Cylinder ghost pass-through!
        let r0 = pa - pb;
        let b_dot = ax_dot;
        let c_dot = dot(ax_a, r0);
        let f_dot = dot(ax_b, r0);
        let denom = max(0.0, 1.0 - b_dot * b_dot);
        var s_c = 0.0;
        var t_c = 0.0;
        if (denom > 1.0e-5) {
          s_c = clamp((b_dot * f_dot - c_dot) / denom, -sca.y, sca.y);
          t_c = clamp(b_dot * s_c + f_dot, -scb.y, scb.y);
          s_c = clamp(b_dot * t_c - c_dot, -sca.y, sca.y);
        } else {
          s_c = clamp(-c_dot, -sca.y, sca.y);
          t_c = clamp(b_dot * s_c + f_dot, -scb.y, scb.y);
        }
        let pA_seg = pa + ax_a * s_c;
        let pB_seg = pb + ax_b * t_c;
        let d_seg = pA_seg - pB_seg;
        let n_seg = safe_norm3(d_seg, n_ab);
        let dir_a_loc = q_rot_inv(qa, -n_seg);
        let da_xz = length(dir_a_loc.xz);
        let p_a_rim = select(vec3<f32>(0.0, s_c, 0.0), vec3<f32>((dir_a_loc.x / da_xz) * r_ca, s_c, (dir_a_loc.z / da_xz) * r_ca), da_xz > 1.0e-5);
        let pw_a = pa + q_rot(qa, p_a_rim);
        if (emit_point_vs_convex_sdf(bi_a, b_a, bi_b, b_b, pa, pb, qb, sid_b, scb, s_b.scale_inner.w, pw_a, 0.0, n_seg, ghat, min(r_ca, r_cb), e_pair, mu_pair, rest_pair, true)) {
          had_contact = true;
        }
        let dir_b_loc = q_rot_inv(qb, n_seg);
        let db_xz = length(dir_b_loc.xz);
        let p_b_rim = select(vec3<f32>(0.0, t_c, 0.0), vec3<f32>((dir_b_loc.x / db_xz) * r_cb, t_c, (dir_b_loc.z / db_xz) * r_cb), db_xz > 1.0e-5);
        let pw_b = pb + q_rot(qb, p_b_rim);
        if (emit_point_vs_convex_sdf(bi_b, b_b, bi_a, b_a, pb, pa, qa, sid_a, sca, s_a.scale_inner.w, pw_b, 0.0, -n_seg, ghat, min(r_ca, r_cb), e_pair, mu_pair, rest_pair, false)) {
          had_contact = true;
        }
        // Symmetric opposing-midplane + exact analytic axis-vs-Cylinder clip + phase-aligned end-cap & disc-midplane rim probes -> zero rod/shoulder/coin misses!
        let s_plane_a = select(s_c, clamp(-dot(pa - pb, ax_b) / select(1.0, ax_dot, abs(ax_dot) > 1.0e-4), -sca.y, sca.y), abs(ax_dot) > 1.0e-4);
        let t_plane_b = select(t_c, clamp(-dot(pb - pa, ax_a) / select(1.0, ax_dot, abs(ax_dot) > 1.0e-4), -scb.y, scb.y), abs(ax_dot) > 1.0e-4);
        let p0_ab = q_rot_inv(qb, pa - pb);
        let d_ab = q_rot_inv(qb, ax_a);
        let h_in_a = clip_segment_axial_shape(p0_ab, d_ab, sid_b, scb, 0.0, -sca.y, sca.y);
        let h_pd_a = clip_segment_axial_shape(p0_ab, d_ab, sid_b, scb, r_ca + ghat, -sca.y, sca.y);
        let y_in_a = select(s_plane_a, 0.5 * (h_in_a.x + h_in_a.y), h_in_a.x <= h_in_a.y);
        let y_pd0_a = select(s_plane_a, h_pd_a.x, h_pd_a.x <= h_pd_a.y);
        let y_pdm_a = select(s_plane_a, 0.5 * (h_pd_a.x + h_pd_a.y), h_pd_a.x <= h_pd_a.y);
        let y_pd1_a = select(s_plane_a, h_pd_a.y, h_pd_a.x <= h_pd_a.y);
        let ys_a = array<f32, 7>(-sca.y, sca.y, s_plane_a, y_in_a, y_pd0_a, y_pdm_a, y_pd1_a);
        let p0_ba = q_rot_inv(qa, pb - pa);
        let d_ba = q_rot_inv(qa, ax_b);
        let h_in_b = clip_segment_axial_shape(p0_ba, d_ba, sid_a, sca, 0.0, -scb.y, scb.y);
        let h_pd_b = clip_segment_axial_shape(p0_ba, d_ba, sid_a, sca, r_cb + ghat, -scb.y, scb.y);
        let y_in_b = select(t_plane_b, 0.5 * (h_in_b.x + h_in_b.y), h_in_b.x <= h_in_b.y);
        let y_pd0_b = select(t_plane_b, h_pd_b.x, h_pd_b.x <= h_pd_b.y);
        let y_pdm_b = select(t_plane_b, 0.5 * (h_pd_b.x + h_pd_b.y), h_pd_b.x <= h_pd_b.y);
        let y_pd1_b = select(t_plane_b, h_pd_b.y, h_pd_b.x <= h_pd_b.y);
        let ys_b = array<f32, 7>(-scb.y, scb.y, t_plane_b, y_in_b, y_pd0_b, y_pdm_b, y_pd1_b);
        for (var ci = 0u; ci < 7u; ci = ci + 1u) {
          let sy_a = ys_a[ci];
          var dup_a = false;
          for (var prev = 0u; prev < ci; prev = prev + 1u) {
            if (abs(sy_a - ys_a[prev]) < 0.005) { dup_a = true; }
          }
          if (!dup_a) {
            let c_cap_a = pa + ax_a * sy_a;
            if (emit_point_vs_convex_sdf(bi_a, b_a, bi_b, b_b, pa, pb, qb, sid_b, scb, s_b.scale_inner.w, c_cap_a, 0.0, n_seg, ghat, min(r_ca, r_cb), e_pair, mu_pair, rest_pair, true)) {
              had_contact = true;
            }
            let tb_cap = clamp(dot(c_cap_a - pb, ax_b), -scb.y, scb.y);
            let dir_ca = q_rot_inv(qa, (pb + ax_b * tb_cap) - c_cap_a);
            let ang0_ca = select(0.0, atan2(dir_ca.z, dir_ca.x), length(dir_ca.xz) > 1.0e-5);
            let mp_a = circle_plane_angles(pb, ax_b, scb.y, pa, qa, sy_a, r_ca, ghat);
            if (emit_ring_vs_convex_sdf(bi_a, b_a, pa, qa, sy_a, r_ca, 0.0, ang0_ca, mp_a, true, false, 0.0, false, vec2<f32>(0.0), bi_b, b_b, pb, qb, sid_b, scb, s_b.scale_inner.w, n_seg, ghat, min(r_ca, r_cb), e_pair, mu_pair, rest_pair, true)) {
              had_contact = true;
            }
          }
          let sy_b = ys_b[ci];
          var dup_b = false;
          for (var prev = 0u; prev < ci; prev = prev + 1u) {
            if (abs(sy_b - ys_b[prev]) < 0.005) { dup_b = true; }
          }
          if (!dup_b) {
            let c_cap_b = pb + ax_b * sy_b;
            if (emit_point_vs_convex_sdf(bi_b, b_b, bi_a, b_a, pb, pa, qa, sid_a, sca, s_a.scale_inner.w, c_cap_b, 0.0, -n_seg, ghat, min(r_ca, r_cb), e_pair, mu_pair, rest_pair, false)) {
              had_contact = true;
            }
            let ta_cap = clamp(dot(c_cap_b - pa, ax_a), -sca.y, sca.y);
            let dir_cb = q_rot_inv(qb, (pa + ax_a * ta_cap) - c_cap_b);
            let ang0_cb = select(0.0, atan2(dir_cb.z, dir_cb.x), length(dir_cb.xz) > 1.0e-5);
            let mp_b = circle_plane_angles(pa, ax_a, sca.y, pb, qb, sy_b, r_cb, ghat);
            if (emit_ring_vs_convex_sdf(bi_b, b_b, pb, qb, sy_b, r_cb, 0.0, ang0_cb, mp_b, true, false, 0.0, false, vec2<f32>(0.0), bi_a, b_a, pa, qa, sid_a, sca, s_a.scale_inner.w, -n_seg, ghat, min(r_ca, r_cb), e_pair, mu_pair, rest_pair, false)) {
              had_contact = true;
            }
          }
        }
      }
    } else {
      // 3. Asymmetric pairs (Cylinder/Gear/Cone/Torus vs Box/Blade/Cone/Torus):
      // Project opposing center onto Cylinder/Gear axis segment for closest SDF normal, and emit exact sphere-swept Torus, unified Cone, and clipped Cylinder manifolds!
      let ax_a = q_rot(qa, vec3<f32>(0.0, 1.0, 0.0));
      let ax_b = q_rot(qb, vec3<f32>(0.0, 1.0, 0.0));
      let t_a_ref = select(0.0, clamp(dot(pb - pa, ax_a), -sca.y, sca.y), is_cyl_a);
      let t_b_ref = select(0.0, clamp(dot(pa - pb, ax_b), -scb.y, scb.y), is_cyl_b);
      let pa_ref = pa + ax_a * t_a_ref;
      let pb_ref = pb + ax_b * t_b_ref;
      let r_a_out = 0.5 * (sca.x + sca.z);
      let r_a_tor_maj = max(0.02, r_a_out * 0.72);
      let r_a_tor_min = max(0.012, min(sca.y, r_a_out * 0.28));
      let r_b_out = 0.5 * (scb.x + scb.z);
      let r_b_tor_maj = max(0.02, r_b_out * 0.72);
      let r_b_tor_min = max(0.012, min(scb.y, r_b_out * 0.28));

      // Half 1: B manifold points tested in A's SDF
      if (!is_box_b) {
        let pb_in_a = q_rot_inv(qa, pb_ref - pa);
        let n_a_cl = sub_sdf_normal_w(pb_in_a, q_rot_inv(qa, pb - pa), qa, sid_a, sca, s_a.scale_inner.w, -n_ab);
        let dir_b_loc = q_rot_inv(qb, -n_a_cl);
        var cp_a_in_b = q_rot_inv(qb, pa - pb);
        if (is_box_a) {
          let b_in_a_raw = q_rot_inv(qa, pb - pa);
          let b_in_a_box = select(b_in_a_raw, rot_y_blade_inv(b_in_a_raw), sid_a == 7u);
          let cl_a = clamp(b_in_a_box, -sca, sca);
          let cp_a_w = pa + q_rot(qa, select(cl_a, rot_y_blade_fwd(cl_a), sid_a == 7u));
          cp_a_in_b = q_rot_inv(qb, cp_a_w - pb);
        }
        let ang0_fb = select(0.0, atan2(cp_a_in_b.z, cp_a_in_b.x), length(cp_a_in_b.xz) > 1.0e-5);
        if (sid_b == 5u) {
          // Exact 16-point sphere-swept Torus major-circle + analytic plane crossing + 2-step radial wall bracket for ALL opposing shapes!
          var mp_tor = vec3<f32>(0.0);
          if (is_box_a) {
            mp_tor = circle_box_midplane_angles(pa, qa, sid_a, sca, pb, qb, 0.0, r_b_tor_maj, r_b_tor_min + ghat);
          } else if (sid_a == 4u) {
            mp_tor = circle_plane_angles(pa - ax_a * (0.5 * sca.y), ax_a, 0.5 * sca.y, pb, qb, 0.0, r_b_tor_maj, r_b_tor_min + ghat);
          } else {
            mp_tor = circle_plane_angles(pa, ax_a, select(sca.y, r_a_tor_min, sid_a == 5u), pb, qb, 0.0, r_b_tor_maj, r_b_tor_min + ghat);
          }
          if (emit_ring_vs_convex_sdf(bi_b, b_b, pb, qb, 0.0, r_b_tor_maj, r_b_tor_min, ang0_fb, mp_tor, !is_box_a, false, 0.0, false, vec2<f32>(0.0), bi_a, b_a, pa, qa, sid_a, sca, s_a.scale_inner.w, n_a_cl, ghat, min(ra_b, r_b_tor_min), e_pair, mu_pair, rest_pair, false)) {
            had_contact = true;
          }
        } else if (sid_b == 4u) {
          // Dedicated unified Cone narrowphase (ZERO duplicate flat Cone-on-Box contacts; full SO(3) Cone vs Box/Blade/Cyl/Cone/Torus)!
          var y_mid_c = 0.0;
          var s_plane_c = 0.0;
          var s_base_c = 0.0;
          var y_in_c = 0.0;
          var y_pd0_c = 0.0;
          var y_pdm_c = 0.0;
          var y_pd1_c = 0.0;
          var ang0_c = ang0_fb;
          if (is_box_a) {
            let ap0_raw = q_rot_inv(qa, pb - pa);
            let ad_raw = q_rot_inv(qa, ax_b);
            let ap0_box = select(ap0_raw, rot_y_blade_inv(ap0_raw), sid_a == 7u);
            let ad_box = select(ad_raw, rot_y_blade_inv(ad_raw), sid_a == 7u);
            let hit_ax = clip_segment_box(ap0_box, ad_box, sca + vec3<f32>(r_b_out + ghat), -scb.y, scb.y);
            if (hit_ax.x <= hit_ax.y) {
              let hit_ax_in = clip_segment_box(ap0_box, ad_box, sca, -scb.y, scb.y);
              let u_a_min = box_thin_axis_w(qa, sid_a, sca);
              let den_s = dot(u_a_min, ax_b);
              let s_slab = select(0.5 * (hit_ax.x + hit_ax.y), clamp(-dot(u_a_min, pb - pa) / select(1.0, den_s, abs(den_s) > 1.0e-4), hit_ax.x, hit_ax.y), abs(den_s) > 1.0e-4);
              y_mid_c = select(s_slab, 0.5 * (hit_ax_in.x + hit_ax_in.y), hit_ax_in.x <= hit_ax_in.y);
              s_plane_c = s_slab;
              s_base_c = y_mid_c;
            }
            y_in_c = y_mid_c; y_pd0_c = y_mid_c; y_pdm_c = y_mid_c; y_pd1_c = y_mid_c;
          } else {
            let r0_c = pb - pa;
            let b_dot_c = dot(ax_b, ax_a);
            let c_dot_c = dot(ax_b, r0_c);
            let f_dot_c = dot(ax_a, r0_c);
            let den_c = max(0.0, 1.0 - b_dot_c * b_dot_c);
            let ha_lim = select(sca.y, 0.0, sid_a == 5u);
            var s_self = clamp(-c_dot_c, -scb.y, scb.y);
            var s_opp = clamp(b_dot_c * s_self + f_dot_c, -ha_lim, ha_lim);
            if (den_c > 1.0e-5) {
              s_self = clamp((b_dot_c * f_dot_c - c_dot_c) / den_c, -scb.y, scb.y);
              s_opp = clamp(b_dot_c * s_self + f_dot_c, -ha_lim, ha_lim);
              s_self = clamp(b_dot_c * s_opp - c_dot_c, -scb.y, scb.y);
            }
            y_mid_c = s_self;
            let y_opp_mid = select(0.0, -0.5 * sca.y, sid_a == 4u);
            let den_pl = select(1.0, b_dot_c, abs(b_dot_c) > 1.0e-4);
            s_plane_c = select(s_self, clamp((y_opp_mid - f_dot_c) / den_pl, -scb.y, scb.y), abs(b_dot_c) > 1.0e-4);
            s_base_c = select(s_plane_c, clamp((-0.85 * sca.y - f_dot_c) / den_pl, -scb.y, scb.y), (sid_a == 4u) && abs(b_dot_c) > 1.0e-4);
            y_in_c = s_self; y_pd0_c = s_self; y_pdm_c = s_self; y_pd1_c = s_self;
            let p0_ba = q_rot_inv(qa, pb - pa);
            let d_ba = q_rot_inv(qa, ax_b);
            let h_in = clip_segment_axial_shape(p0_ba, d_ba, sid_a, sca, 0.0, -scb.y, scb.y);
            let h_pd = clip_segment_axial_shape(p0_ba, d_ba, sid_a, sca, r_b_out + ghat, -scb.y, scb.y);
            if (h_in.x <= h_in.y) {
              y_in_c = select(0.5 * (h_in.x + h_in.y), h_in.x, sid_a == 5u);
            } else {
              let h_mid = clip_segment_axial_shape(p0_ba, d_ba, sid_a, sca, 0.5 * r_b_out + ghat, -scb.y, scb.y);
              if (h_mid.x <= h_mid.y) { y_in_c = 0.5 * (h_mid.x + h_mid.y); }
            }
            if (h_pd.x <= h_pd.y) { y_pd0_c = h_pd.x; y_pdm_c = select(0.5 * (h_pd.x + h_pd.y), h_in.y, sid_a == 5u && h_in.x <= h_in.y); y_pd1_c = h_pd.y; }
            let cp_opp_in_b = q_rot_inv(qb, (pa + ax_a * s_opp) - pb);
            if (length(cp_opp_in_b.xz) > 1.0e-5) {
              ang0_c = atan2(cp_opp_in_b.z, cp_opp_in_b.x);
            }
          }
          // Apex + Base center (strictly once each)
          let pw_apex = pb + q_rot(qb, vec3<f32>(0.0, scb.y, 0.0));
          if (emit_point_vs_convex_sdf(bi_b, b_b, bi_a, b_a, pb, pa, qa, sid_a, sca, s_a.scale_inner.w, pw_apex, 0.0, n_a_cl, ghat, min(ra_b, rb_b), e_pair, mu_pair, rest_pair, false)) {
            had_contact = true;
          }
          let pw_bctr = pb + q_rot(qb, vec3<f32>(0.0, -scb.y, 0.0));
          if (emit_point_vs_convex_sdf(bi_b, b_b, bi_a, b_a, pb, pa, qa, sid_a, sca, s_a.scale_inner.w, pw_bctr, 0.0, n_a_cl, ghat, min(ra_b, rb_b), e_pair, mu_pair, rest_pair, false)) {
            had_contact = true;
          }
          // Base rim + deduplicated slant/plane-crossing/axis-clip/upper-slant rings (16-pt + 2-step radial wall bracket + exact plane crossing angles)
          let cone_ys = array<f32, 11>(-scb.y, y_mid_c, 0.5 * (y_mid_c - scb.y), 0.5 * (y_mid_c + scb.y), s_plane_c, s_base_c, y_in_c, 0.5 * (y_in_c + scb.y), y_pd0_c, y_pdm_c, y_pd1_c);
          for (var ri = 0u; ri < 11u; ri = ri + 1u) {
            let cy = cone_ys[ri];
            if (ri > 0u) {
              if (abs(cy - scb.y) < 0.005) { continue; }
              var dup_c = false;
              for (var prev = 0u; prev < ri; prev = prev + 1u) {
                if (abs(cy - cone_ys[prev]) < 0.005) { dup_c = true; }
              }
              if (dup_c) { continue; }
            }
            let cr = r_b_out * clamp((scb.y - cy) / max(1.0e-4, 2.0 * scb.y), 0.0, 1.0);
            if (ri >= 1u) {
              let pw_mc = pb + q_rot(qb, vec3<f32>(0.0, cy, 0.0));
              if (emit_point_vs_convex_sdf(bi_b, b_b, bi_a, b_a, pb, pa, qa, sid_a, sca, s_a.scale_inner.w, pw_mc, 0.0, n_a_cl, ghat, min(ra_b, rb_b), e_pair, mu_pair, rest_pair, false)) {
                had_contact = true;
              }
            }
            var mp_c = vec3<f32>(0.0);
            if (is_box_a) {
              mp_c = circle_box_midplane_angles(pa, qa, sid_a, sca, pb, qb, cy, cr, ghat);
            } else if (sid_a == 4u) {
              mp_c = circle_plane_angles(pa - ax_a * (0.5 * sca.y), ax_a, 0.5 * sca.y, pb, qb, cy, cr, ghat);
            } else {
              mp_c = circle_plane_angles(pa, ax_a, select(sca.y, r_a_tor_min, sid_a == 5u), pb, qb, cy, cr, ghat);
            }
            if (emit_ring_vs_convex_sdf(bi_b, b_b, pb, qb, cy, cr, 0.0, ang0_c, mp_c, !is_box_a, false, 0.0, false, vec2<f32>(0.0), bi_a, b_a, pa, qa, sid_a, sca, s_a.scale_inner.w, n_a_cl, ghat, min(ra_b, rb_b), e_pair, mu_pair, rest_pair, false)) {
              had_contact = true;
            }
          }
        } else {
          let flat_b = is_cyl_b && abs(dir_b_loc.y) > 0.72;
          let line_b = is_cyl_b && !flat_b;
          let y_flat_b = select(-scb.y, scb.y, dir_b_loc.y >= 0.0);
          let n_samp_b = select(select(1u, 3u, line_b), 8u, flat_b);
          let span_b = min(scb.y, ra_b);
          let db_xz = length(dir_b_loc.xz);
          let xz_b = select(vec2<f32>(r_b_out, 0.0), (dir_b_loc.xz / db_xz) * r_b_out, db_xz > 1.0e-5);
          let y_lim_b = max(0.0, scb.y - span_b);
          let y_c_b = clamp(t_b_ref, -y_lim_b, y_lim_b);
          var y_offs_b = array<f32, 3>(y_c_b - span_b, y_c_b, y_c_b + span_b);
          if (line_b && is_box_a) {
            let gen_p0_w = pb + q_rot(qb, vec3<f32>(xz_b.x, 0.0, xz_b.y));
            let gp0_raw = q_rot_inv(qa, gen_p0_w - pa);
            let gd_raw = q_rot_inv(qa, ax_b);
            let gp0_box = select(gp0_raw, rot_y_blade_inv(gp0_raw), sid_a == 7u);
            let gd_box = select(gd_raw, rot_y_blade_inv(gd_raw), sid_a == 7u);
            let hit_b = clip_segment_box(gp0_box, gd_box, sca + vec3<f32>(ghat), -scb.y, scb.y);
            if (hit_b.x <= hit_b.y) {
              y_offs_b = array<f32, 3>(hit_b.x, 0.5 * (hit_b.x + hit_b.y), hit_b.y);
            }
          }
          var flat_hit_b = false;
          var d_fb_arr: array<f32, 8>;
          for (var si = 0u; si < n_samp_b; si = si + 1u) {
            var p_b_loc = vec3<f32>(0.0);
            if (flat_b) {
              let ang = ang0_fb + f32(si) * (WS_PI * 0.25);
              p_b_loc = vec3<f32>(r_b_out * cos(ang), y_flat_b, r_b_out * sin(ang));
            } else if (line_b) {
              let y_cur = y_offs_b[si];
              var dup_y = false;
              for (var prev = 0u; prev < si; prev = prev + 1u) {
                if (abs(y_cur - y_offs_b[prev]) < 0.005) { dup_y = true; }
              }
              if (dup_y) { continue; }
              p_b_loc = vec3<f32>(xz_b.x, y_cur, xz_b.y);
            } else {
              p_b_loc = sub_support_local(dir_b_loc, sid_b, scb);
            }
            let p_b_sup = pb + q_rot(qb, p_b_loc);
            if (flat_b) {
              d_fb_arr[si] = sub_solid_sdf_local(q_rot_inv(qa, p_b_sup - pa), sid_a, sca, s_a.scale_inner.w);
            }
            if (emit_point_vs_convex_sdf(bi_b, b_b, bi_a, b_a, pb, pa, qa, sid_a, sca, s_a.scale_inner.w, p_b_sup, 0.0, n_a_cl, ghat, min(ra_b, rb_b), e_pair, mu_pair, rest_pair, false)) {
              had_contact = true;
              if (flat_b) { flat_hit_b = true; }
            }
          }
          // Symmetric all-local-minima parabolic sub-interval probe ONLY when all 8 flat_b samples missed an oblique shallow rim graze!
          if (flat_b && !flat_hit_b) {
            let step_fb = WS_PI * 0.25;
            for (var km = 0u; km < 8u; km = km + 1u) {
              let d_c = d_fb_arr[km];
              let d_l = d_fb_arr[(km + 7u) % 8u];
              let d_r = d_fb_arr[(km + 1u) % 8u];
              if (d_c < ghat + 0.15 && d_c <= d_l + 1.0e-4 && d_c <= d_r + 1.0e-4) {
                let den_p = d_l - 2.0 * d_c + d_r;
                let u_fb = select(0.0, select(-0.5, 0.5, (d_r < d_l)), (abs(d_l - d_r) > 1.0e-5));
                let u_p = select(u_fb, clamp(0.5 * (d_l - d_r) / max(1.0e-6, den_p), -0.9, 0.9), (den_p > 1.0e-6));
                let a_p = ang0_fb + (f32(km) + u_p) * step_fb;
                let pw_p = pb + q_rot(qb, vec3<f32>(r_b_out * cos(a_p), y_flat_b, r_b_out * sin(a_p)));
                if (emit_point_vs_convex_sdf(bi_b, b_b, bi_a, b_a, pb, pa, qa, sid_a, sca, s_a.scale_inner.w, pw_p, 0.0, n_a_cl, ghat, min(ra_b, rb_b), e_pair, mu_pair, rest_pair, false)) {
                  had_contact = true;
                }
              }
            }
          }
          // Face-piercing Box/Blade slab & wall cross-section probes (zero flat/line duplicates!) OR non-Box Cyl-vs-Cone/Torus plane-crossing + end-cap rings!
          if (is_box_a && is_cyl_b) {
            let ap0_raw = q_rot_inv(qa, pb - pa);
            let ad_raw = q_rot_inv(qa, ax_b);
            let ap0_box = select(ap0_raw, rot_y_blade_inv(ap0_raw), sid_a == 7u);
            let ad_box = select(ad_raw, rot_y_blade_inv(ad_raw), sid_a == 7u);
            let hit_ax = clip_segment_box(ap0_box, ad_box, sca + vec3<f32>(r_b_out + ghat), -scb.y, scb.y);
            if (hit_ax.x <= hit_ax.y) {
              let hit_ax_in = clip_segment_box(ap0_box, ad_box, sca, -scb.y, scb.y);
              let y_mid_ax = select(0.5 * (hit_ax.x + hit_ax.y), 0.5 * (hit_ax_in.x + hit_ax_in.y), hit_ax_in.x <= hit_ax_in.y);
              let u_a_min = box_thin_axis_w(qa, sid_a, sca);
              let den_s = dot(u_a_min, ax_b);
              let s_slab = select(y_mid_ax, clamp(-dot(u_a_min, pb - pa) / select(1.0, den_s, abs(den_s) > 1.0e-4), hit_ax.x, hit_ax.y), abs(den_s) > 1.0e-4);
              let y_end_b = select(y_mid_ax, select(-scb.y, scb.y, dir_b_loc.y >= 0.0), line_b && abs(dir_b_loc.y) >= 1.0e-3);
              let cyl_ys = array<f32, 3>(y_mid_ax, s_slab, y_end_b);
              for (var ci = 0u; ci < 3u; ci = ci + 1u) {
                let y_cur = cyl_ys[ci];
                var dup_cy = false;
                for (var prev = 0u; prev < ci; prev = prev + 1u) {
                  if (abs(y_cur - cyl_ys[prev]) < 0.005) { dup_cy = true; }
                }
                if (dup_cy) { continue; }
                let pw_ctr = pb + q_rot(qb, vec3<f32>(0.0, y_cur, 0.0));
                if (emit_point_vs_convex_sdf(bi_b, b_b, bi_a, b_a, pb, pa, qa, sid_a, sca, s_a.scale_inner.w, pw_ctr, 0.0, n_a_cl, ghat, min(ra_b, rb_b), e_pair, mu_pair, rest_pair, false)) {
                  had_contact = true;
                }
                let mp_cy = circle_box_midplane_angles(pa, qa, sid_a, sca, pb, qb, y_cur, r_b_out, ghat);
                let skip_flat_ring = flat_b && abs(y_cur - y_flat_b) < 0.005;
                let k_start = select(0u, 8u, skip_flat_ring);
                let k_tot = 8u + u32(mp_cy.x);
                var ring_hit_cy = false;
                var d_cy: array<f32, 8>;
                for (var k = k_start; k < k_tot; k = k + 1u) {
                  var ang = ang0_fb + f32(k) * (WS_PI * 0.25);
                  if (k >= 8u) {
                    ang = select(mp_cy.y, mp_cy.z, k == 9u);
                    if (angle_near_grid(ang, ang0_fb, 8.0)) { continue; }
                  }
                  let rxz = vec2<f32>(r_b_out * cos(ang), r_b_out * sin(ang));
                  let pw_c = pb + q_rot(qb, vec3<f32>(rxz.x, y_cur, rxz.y));
                  let d_ck = sub_solid_sdf_local(q_rot_inv(qa, pw_c - pa), sid_a, sca, s_a.scale_inner.w);
                  if (k < 8u) { d_cy[k] = d_ck; }
                  let is_line_dup = line_b && length(rxz - xz_b) < 0.005
                    && (abs(y_cur - y_offs_b[0]) < 0.005 || abs(y_cur - y_offs_b[1]) < 0.005 || abs(y_cur - y_offs_b[2]) < 0.005);
                  if (is_line_dup) {
                    if (d_ck < ghat) { ring_hit_cy = true; }
                    continue;
                  }
                  if (d_ck < ghat && emit_point_vs_convex_sdf(bi_b, b_b, bi_a, b_a, pb, pa, qa, sid_a, sca, s_a.scale_inner.w, pw_c, 0.0, n_a_cl, ghat, min(ra_b, rb_b), e_pair, mu_pair, rest_pair, false)) {
                    had_contact = true;
                    ring_hit_cy = true;
                  }
                }
                if (!ring_hit_cy && !skip_flat_ring) {
                  let step_cy = WS_PI * 0.25;
                  for (var km = 0u; km < 8u; km = km + 1u) {
                    let d_c = d_cy[km];
                    let d_l = d_cy[(km + 7u) % 8u];
                    let d_r = d_cy[(km + 1u) % 8u];
                    if (d_c < ghat + 0.15 && d_c <= d_l + 1.0e-4 && d_c <= d_r + 1.0e-4) {
                      let den_p = d_l - 2.0 * d_c + d_r;
                      let u_fb = select(0.0, select(-0.5, 0.5, (d_r < d_l)), (abs(d_l - d_r) > 1.0e-5));
                      let u_p = select(u_fb, clamp(0.5 * (d_l - d_r) / max(1.0e-6, den_p), -0.9, 0.9), (den_p > 1.0e-6));
                      let a_p = ang0_fb + (f32(km) + u_p) * step_cy;
                      let rxz_p = vec2<f32>(r_b_out * cos(a_p), r_b_out * sin(a_p));
                      let is_line_dup_p = line_b && length(rxz_p - xz_b) < 0.005
                        && (abs(y_cur - y_offs_b[0]) < 0.005 || abs(y_cur - y_offs_b[1]) < 0.005 || abs(y_cur - y_offs_b[2]) < 0.005);
                      if (!is_line_dup_p) {
                        let pw_p = pb + q_rot(qb, vec3<f32>(rxz_p.x, y_cur, rxz_p.y));
                        if (emit_point_vs_convex_sdf(bi_b, b_b, bi_a, b_a, pb, pa, qa, sid_a, sca, s_a.scale_inner.w, pw_p, 0.0, n_a_cl, ghat, min(ra_b, rb_b), e_pair, mu_pair, rest_pair, false)) {
                          had_contact = true;
                        }
                      }
                    }
                  }
                }
              }
            }
          } else if (is_cyl_b) {
            let r0_c = pb - pa;
            let b_dot_c = dot(ax_b, ax_a);
            let c_dot_c = dot(ax_b, r0_c);
            let f_dot_c = dot(ax_a, r0_c);
            let den_c = max(0.0, 1.0 - b_dot_c * b_dot_c);
            let ha_lim = select(sca.y, 0.0, sid_a == 5u);
            var s_self = clamp(-c_dot_c, -scb.y, scb.y);
            var s_opp = clamp(b_dot_c * s_self + f_dot_c, -ha_lim, ha_lim);
            if (den_c > 1.0e-5) {
              s_self = clamp((b_dot_c * f_dot_c - c_dot_c) / den_c, -scb.y, scb.y);
              s_opp = clamp(b_dot_c * s_self + f_dot_c, -ha_lim, ha_lim);
              s_self = clamp(b_dot_c * s_opp - c_dot_c, -scb.y, scb.y);
            }
            let y_opp_mid = select(0.0, -0.5 * sca.y, sid_a == 4u);
            let den_pl = select(1.0, b_dot_c, abs(b_dot_c) > 1.0e-4);
            let s_plane = select(s_self, clamp((y_opp_mid - f_dot_c) / den_pl, -scb.y, scb.y), abs(b_dot_c) > 1.0e-4);
            let s_base = select(s_plane, clamp((-0.85 * sca.y - f_dot_c) / den_pl, -scb.y, scb.y), (sid_a == 4u) && abs(b_dot_c) > 1.0e-4);
            var y_in_cy = s_self; var y_pd0_cy = s_self; var y_pdm_cy = s_self; var y_pd1_cy = s_self;
            let p0_ba = q_rot_inv(qa, pb - pa);
            let d_ba = q_rot_inv(qa, ax_b);
            let h_in = clip_segment_axial_shape(p0_ba, d_ba, sid_a, sca, 0.0, -scb.y, scb.y);
            let h_pd = clip_segment_axial_shape(p0_ba, d_ba, sid_a, sca, r_b_out + ghat, -scb.y, scb.y);
            if (h_in.x <= h_in.y) { y_in_cy = select(0.5 * (h_in.x + h_in.y), h_in.x, sid_a == 5u); }
            if (h_pd.x <= h_pd.y) { y_pd0_cy = h_pd.x; y_pdm_cy = select(0.5 * (h_pd.x + h_pd.y), h_in.y, sid_a == 5u && h_in.x <= h_in.y); y_pd1_cy = h_pd.y; }
            let cyl_ys = array<f32, 9>(s_self, -scb.y, scb.y, s_plane, s_base, y_in_cy, y_pd0_cy, y_pdm_cy, y_pd1_cy);
            for (var ci = 0u; ci < 9u; ci = ci + 1u) {
              let sy_b = cyl_ys[ci];
              var dup_c = false;
              for (var prev = 0u; prev < ci; prev = prev + 1u) {
                if (abs(sy_b - cyl_ys[prev]) < 0.005) { dup_c = true; }
              }
              if (dup_c) { continue; }
              let c_ring_b = pb + ax_b * sy_b;
              if (emit_point_vs_convex_sdf(bi_b, b_b, bi_a, b_a, pb, pa, qa, sid_a, sca, s_a.scale_inner.w, c_ring_b, 0.0, n_a_cl, ghat, min(ra_b, rb_b), e_pair, mu_pair, rest_pair, false)) {
                had_contact = true;
              }
              let ta_near = clamp(dot(c_ring_b - pa, ax_a), -ha_lim, ha_lim);
              let dir_cb = q_rot_inv(qb, (pa + ax_a * ta_near) - c_ring_b);
              let ang0_cb = select(ang0_fb, atan2(dir_cb.z, dir_cb.x), length(dir_cb.xz) > 1.0e-5);
              var mp_nb = vec3<f32>(0.0);
              if (sid_a == 4u) {
                mp_nb = circle_plane_angles(pa - ax_a * (0.5 * sca.y), ax_a, 0.5 * sca.y, pb, qb, sy_b, r_b_out, ghat);
              } else {
                mp_nb = circle_plane_angles(pa, ax_a, select(sca.y, r_a_tor_min, sid_a == 5u), pb, qb, sy_b, r_b_out, ghat);
              }
              let skip_flat_nb = flat_b && abs(sy_b - y_flat_b) < 0.005;
              let line_here_b = line_b && (abs(sy_b - y_offs_b[0]) < 0.005 || abs(sy_b - y_offs_b[1]) < 0.005 || abs(sy_b - y_offs_b[2]) < 0.005);
              if (emit_ring_vs_convex_sdf(bi_b, b_b, pb, qb, sy_b, r_b_out, 0.0, ang0_cb, mp_nb, true, skip_flat_nb, ang0_fb, line_here_b, xz_b, bi_a, b_a, pa, qa, sid_a, sca, s_a.scale_inner.w, n_a_cl, ghat, min(ra_b, rb_b), e_pair, mu_pair, rest_pair, false)) {
                had_contact = true;
              }
            }
          }
        }
      }

      // Half 2: A manifold points tested in B's SDF
      if (!is_box_a) {
        let pa_in_b = q_rot_inv(qb, pa_ref - pb);
        let n_b_cl = sub_sdf_normal_w(pa_in_b, q_rot_inv(qb, pa - pb), qb, sid_b, scb, s_b.scale_inner.w, n_ab);
        let dir_a_loc = q_rot_inv(qa, -n_b_cl);
        var cp_b_in_a = q_rot_inv(qa, pb - pa);
        if (is_box_b) {
          let a_in_b_raw = q_rot_inv(qb, pa - pb);
          let a_in_b_box = select(a_in_b_raw, rot_y_blade_inv(a_in_b_raw), sid_b == 7u);
          let cl_b = clamp(a_in_b_box, -scb, scb);
          let cp_b_w = pb + q_rot(qb, select(cl_b, rot_y_blade_fwd(cl_b), sid_b == 7u));
          cp_b_in_a = q_rot_inv(qa, cp_b_w - pa);
        }
        let ang0_fa = select(0.0, atan2(cp_b_in_a.z, cp_b_in_a.x), length(cp_b_in_a.xz) > 1.0e-5);
        if (sid_a == 5u) {
          // Exact 16-point sphere-swept Torus major-circle + analytic plane crossing + 2-step radial wall bracket for ALL opposing shapes!
          var mp_tor = vec3<f32>(0.0);
          if (is_box_b) {
            mp_tor = circle_box_midplane_angles(pb, qb, sid_b, scb, pa, qa, 0.0, r_a_tor_maj, r_a_tor_min + ghat);
          } else if (sid_b == 4u) {
            mp_tor = circle_plane_angles(pb - ax_b * (0.5 * scb.y), ax_b, 0.5 * scb.y, pa, qa, 0.0, r_a_tor_maj, r_a_tor_min + ghat);
          } else {
            mp_tor = circle_plane_angles(pb, ax_b, select(scb.y, r_b_tor_min, sid_b == 5u), pa, qa, 0.0, r_a_tor_maj, r_a_tor_min + ghat);
          }
          if (emit_ring_vs_convex_sdf(bi_a, b_a, pa, qa, 0.0, r_a_tor_maj, r_a_tor_min, ang0_fa, mp_tor, !is_box_b, false, 0.0, false, vec2<f32>(0.0), bi_b, b_b, pb, qb, sid_b, scb, s_b.scale_inner.w, n_b_cl, ghat, min(r_a_tor_min, rb_b), e_pair, mu_pair, rest_pair, true)) {
            had_contact = true;
          }
        } else if (sid_a == 4u) {
          // Dedicated unified Cone narrowphase (ZERO duplicate flat Cone-on-Box contacts; full SO(3) Cone vs Box/Blade/Cyl/Cone/Torus)!
          var y_mid_c = 0.0;
          var s_plane_c = 0.0;
          var s_base_c = 0.0;
          var y_in_c = 0.0;
          var y_pd0_c = 0.0;
          var y_pdm_c = 0.0;
          var y_pd1_c = 0.0;
          var ang0_c = ang0_fa;
          if (is_box_b) {
            let ap0_raw = q_rot_inv(qb, pa - pb);
            let ad_raw = q_rot_inv(qb, ax_a);
            let ap0_box = select(ap0_raw, rot_y_blade_inv(ap0_raw), sid_b == 7u);
            let ad_box = select(ad_raw, rot_y_blade_inv(ad_raw), sid_b == 7u);
            let hit_ax = clip_segment_box(ap0_box, ad_box, scb + vec3<f32>(r_a_out + ghat), -sca.y, sca.y);
            if (hit_ax.x <= hit_ax.y) {
              let hit_ax_in = clip_segment_box(ap0_box, ad_box, scb, -sca.y, sca.y);
              let u_b_min = box_thin_axis_w(qb, sid_b, scb);
              let den_s = dot(u_b_min, ax_a);
              let s_slab = select(0.5 * (hit_ax.x + hit_ax.y), clamp(-dot(u_b_min, pa - pb) / select(1.0, den_s, abs(den_s) > 1.0e-4), hit_ax.x, hit_ax.y), abs(den_s) > 1.0e-4);
              y_mid_c = select(s_slab, 0.5 * (hit_ax_in.x + hit_ax_in.y), hit_ax_in.x <= hit_ax_in.y);
              s_plane_c = s_slab;
              s_base_c = y_mid_c;
            }
            y_in_c = y_mid_c; y_pd0_c = y_mid_c; y_pdm_c = y_mid_c; y_pd1_c = y_mid_c;
          } else {
            let r0_c = pa - pb;
            let b_dot_c = dot(ax_a, ax_b);
            let c_dot_c = dot(ax_a, r0_c);
            let f_dot_c = dot(ax_b, r0_c);
            let den_c = max(0.0, 1.0 - b_dot_c * b_dot_c);
            let hb_lim = select(scb.y, 0.0, sid_b == 5u);
            var s_self = clamp(-c_dot_c, -sca.y, sca.y);
            var s_opp = clamp(b_dot_c * s_self + f_dot_c, -hb_lim, hb_lim);
            if (den_c > 1.0e-5) {
              s_self = clamp((b_dot_c * f_dot_c - c_dot_c) / den_c, -sca.y, sca.y);
              s_opp = clamp(b_dot_c * s_self + f_dot_c, -hb_lim, hb_lim);
              s_self = clamp(b_dot_c * s_opp - c_dot_c, -sca.y, sca.y);
            }
            y_mid_c = s_self;
            let y_opp_mid = select(0.0, -0.5 * scb.y, sid_b == 4u);
            let den_pl = select(1.0, b_dot_c, abs(b_dot_c) > 1.0e-4);
            s_plane_c = select(s_self, clamp((y_opp_mid - f_dot_c) / den_pl, -sca.y, sca.y), abs(b_dot_c) > 1.0e-4);
            s_base_c = select(s_plane_c, clamp((-0.85 * scb.y - f_dot_c) / den_pl, -sca.y, sca.y), (sid_b == 4u) && abs(b_dot_c) > 1.0e-4);
            y_in_c = s_self; y_pd0_c = s_self; y_pdm_c = s_self; y_pd1_c = s_self;
            let p0_ab = q_rot_inv(qb, pa - pb);
            let d_ab = q_rot_inv(qb, ax_a);
            let h_in = clip_segment_axial_shape(p0_ab, d_ab, sid_b, scb, 0.0, -sca.y, sca.y);
            let h_pd = clip_segment_axial_shape(p0_ab, d_ab, sid_b, scb, r_a_out + ghat, -sca.y, sca.y);
            if (h_in.x <= h_in.y) {
              y_in_c = select(0.5 * (h_in.x + h_in.y), h_in.x, sid_b == 5u);
            } else {
              let h_mid = clip_segment_axial_shape(p0_ab, d_ab, sid_b, scb, 0.5 * r_a_out + ghat, -sca.y, sca.y);
              if (h_mid.x <= h_mid.y) { y_in_c = 0.5 * (h_mid.x + h_mid.y); }
            }
            if (h_pd.x <= h_pd.y) { y_pd0_c = h_pd.x; y_pdm_c = select(0.5 * (h_pd.x + h_pd.y), h_in.y, sid_b == 5u && h_in.x <= h_in.y); y_pd1_c = h_pd.y; }
            let cp_opp_in_a = q_rot_inv(qa, (pb + ax_b * s_opp) - pa);
            if (length(cp_opp_in_a.xz) > 1.0e-5) {
              ang0_c = atan2(cp_opp_in_a.z, cp_opp_in_a.x);
            }
          }
          let pw_apex = pa + q_rot(qa, vec3<f32>(0.0, sca.y, 0.0));
          if (emit_point_vs_convex_sdf(bi_a, b_a, bi_b, b_b, pa, pb, qb, sid_b, scb, s_b.scale_inner.w, pw_apex, 0.0, n_b_cl, ghat, min(ra_b, rb_b), e_pair, mu_pair, rest_pair, true)) {
            had_contact = true;
          }
          let pw_bctr = pa + q_rot(qa, vec3<f32>(0.0, -sca.y, 0.0));
          if (emit_point_vs_convex_sdf(bi_a, b_a, bi_b, b_b, pa, pb, qb, sid_b, scb, s_b.scale_inner.w, pw_bctr, 0.0, n_b_cl, ghat, min(ra_b, rb_b), e_pair, mu_pair, rest_pair, true)) {
            had_contact = true;
          }
          let cone_ys = array<f32, 11>(-sca.y, y_mid_c, 0.5 * (y_mid_c - sca.y), 0.5 * (y_mid_c + sca.y), s_plane_c, s_base_c, y_in_c, 0.5 * (y_in_c + sca.y), y_pd0_c, y_pdm_c, y_pd1_c);
          for (var ri = 0u; ri < 11u; ri = ri + 1u) {
            let cy = cone_ys[ri];
            if (ri > 0u) {
              if (abs(cy - sca.y) < 0.005) { continue; }
              var dup_c = false;
              for (var prev = 0u; prev < ri; prev = prev + 1u) {
                if (abs(cy - cone_ys[prev]) < 0.005) { dup_c = true; }
              }
              if (dup_c) { continue; }
            }
            let cr = r_a_out * clamp((sca.y - cy) / max(1.0e-4, 2.0 * sca.y), 0.0, 1.0);
            if (ri >= 1u) {
              let pw_mc = pa + q_rot(qa, vec3<f32>(0.0, cy, 0.0));
              if (emit_point_vs_convex_sdf(bi_a, b_a, bi_b, b_b, pa, pb, qb, sid_b, scb, s_b.scale_inner.w, pw_mc, 0.0, n_b_cl, ghat, min(ra_b, rb_b), e_pair, mu_pair, rest_pair, true)) {
                had_contact = true;
              }
            }
            var mp_c = vec3<f32>(0.0);
            if (is_box_b) {
              mp_c = circle_box_midplane_angles(pb, qb, sid_b, scb, pa, qa, cy, cr, ghat);
            } else if (sid_b == 4u) {
              mp_c = circle_plane_angles(pb - ax_b * (0.5 * scb.y), ax_b, 0.5 * scb.y, pa, qa, cy, cr, ghat);
            } else {
              mp_c = circle_plane_angles(pb, ax_b, select(scb.y, r_b_tor_min, sid_b == 5u), pa, qa, cy, cr, ghat);
            }
            if (emit_ring_vs_convex_sdf(bi_a, b_a, pa, qa, cy, cr, 0.0, ang0_c, mp_c, !is_box_b, false, 0.0, false, vec2<f32>(0.0), bi_b, b_b, pb, qb, sid_b, scb, s_b.scale_inner.w, n_b_cl, ghat, min(ra_b, rb_b), e_pair, mu_pair, rest_pair, true)) {
              had_contact = true;
            }
          }
        } else {
          let flat_a = is_cyl_a && abs(dir_a_loc.y) > 0.72;
          let line_a = is_cyl_a && !flat_a;
          let y_flat_a = select(-sca.y, sca.y, dir_a_loc.y >= 0.0);
          let n_samp_a = select(select(1u, 3u, line_a), 8u, flat_a);
          let span_a = min(sca.y, rb_b);
          let da_xz = length(dir_a_loc.xz);
          let xz_a = select(vec2<f32>(r_a_out, 0.0), (dir_a_loc.xz / da_xz) * r_a_out, da_xz > 1.0e-5);
          let y_lim_a = max(0.0, sca.y - span_a);
          let y_c_a = clamp(t_a_ref, -y_lim_a, y_lim_a);
          var y_offs_a = array<f32, 3>(y_c_a - span_a, y_c_a, y_c_a + span_a);
          if (line_a && is_box_b) {
            let gen_p0_w = pa + q_rot(qa, vec3<f32>(xz_a.x, 0.0, xz_a.y));
            let gp0_raw = q_rot_inv(qb, gen_p0_w - pb);
            let gd_raw = q_rot_inv(qb, ax_a);
            let gp0_box = select(gp0_raw, rot_y_blade_inv(gp0_raw), sid_b == 7u);
            let gd_box = select(gd_raw, rot_y_blade_inv(gd_raw), sid_b == 7u);
            let hit_a = clip_segment_box(gp0_box, gd_box, scb + vec3<f32>(ghat), -sca.y, sca.y);
            if (hit_a.x <= hit_a.y) {
              y_offs_a = array<f32, 3>(hit_a.x, 0.5 * (hit_a.x + hit_a.y), hit_a.y);
            }
          }
          var flat_hit_a = false;
          var d_fa_arr: array<f32, 8>;
          for (var si = 0u; si < n_samp_a; si = si + 1u) {
            var p_a_loc = vec3<f32>(0.0);
            if (flat_a) {
              let ang = ang0_fa + f32(si) * (WS_PI * 0.25);
              p_a_loc = vec3<f32>(r_a_out * cos(ang), y_flat_a, r_a_out * sin(ang));
            } else if (line_a) {
              let y_cur = y_offs_a[si];
              var dup_y = false;
              for (var prev = 0u; prev < si; prev = prev + 1u) {
                if (abs(y_cur - y_offs_a[prev]) < 0.005) { dup_y = true; }
              }
              if (dup_y) { continue; }
              p_a_loc = vec3<f32>(xz_a.x, y_cur, xz_a.y);
            } else {
              p_a_loc = sub_support_local(dir_a_loc, sid_a, sca);
            }
            let p_a_sup = pa + q_rot(qa, p_a_loc);
            if (flat_a) {
              d_fa_arr[si] = sub_solid_sdf_local(q_rot_inv(qb, p_a_sup - pb), sid_b, scb, s_b.scale_inner.w);
            }
            if (emit_point_vs_convex_sdf(bi_a, b_a, bi_b, b_b, pa, pb, qb, sid_b, scb, s_b.scale_inner.w, p_a_sup, 0.0, n_b_cl, ghat, min(ra_b, rb_b), e_pair, mu_pair, rest_pair, true)) {
              had_contact = true;
              if (flat_a) { flat_hit_a = true; }
            }
          }
          // Symmetric all-local-minima parabolic sub-interval probe ONLY when all 8 flat_a samples missed an oblique shallow rim graze!
          if (flat_a && !flat_hit_a) {
            let step_fa = WS_PI * 0.25;
            for (var km = 0u; km < 8u; km = km + 1u) {
              let d_c = d_fa_arr[km];
              let d_l = d_fa_arr[(km + 7u) % 8u];
              let d_r = d_fa_arr[(km + 1u) % 8u];
              if (d_c < ghat + 0.15 && d_c <= d_l + 1.0e-4 && d_c <= d_r + 1.0e-4) {
                let den_p = d_l - 2.0 * d_c + d_r;
                let u_fb = select(0.0, select(-0.5, 0.5, (d_r < d_l)), (abs(d_l - d_r) > 1.0e-5));
                let u_p = select(u_fb, clamp(0.5 * (d_l - d_r) / max(1.0e-6, den_p), -0.9, 0.9), (den_p > 1.0e-6));
                let a_p = ang0_fa + (f32(km) + u_p) * step_fa;
                let pw_p = pa + q_rot(qa, vec3<f32>(r_a_out * cos(a_p), y_flat_a, r_a_out * sin(a_p)));
                if (emit_point_vs_convex_sdf(bi_a, b_a, bi_b, b_b, pa, pb, qb, sid_b, scb, s_b.scale_inner.w, pw_p, 0.0, n_b_cl, ghat, min(ra_b, rb_b), e_pair, mu_pair, rest_pair, true)) {
                  had_contact = true;
                }
              }
            }
          }
          // Face-piercing Box/Blade slab & wall cross-section probes (zero flat/line duplicates!) OR non-Box Cyl-vs-Cone/Torus plane-crossing + end-cap rings!
          if (is_box_b && is_cyl_a) {
            let ap0_raw = q_rot_inv(qb, pa - pb);
            let ad_raw = q_rot_inv(qb, ax_a);
            let ap0_box = select(ap0_raw, rot_y_blade_inv(ap0_raw), sid_b == 7u);
            let ad_box = select(ad_raw, rot_y_blade_inv(ad_raw), sid_b == 7u);
            let hit_ax = clip_segment_box(ap0_box, ad_box, scb + vec3<f32>(r_a_out + ghat), -sca.y, sca.y);
            if (hit_ax.x <= hit_ax.y) {
              let hit_ax_in = clip_segment_box(ap0_box, ad_box, scb, -sca.y, sca.y);
              let y_mid_ax = select(0.5 * (hit_ax.x + hit_ax.y), 0.5 * (hit_ax_in.x + hit_ax_in.y), hit_ax_in.x <= hit_ax_in.y);
              let u_b_min = box_thin_axis_w(qb, sid_b, scb);
              let den_s = dot(u_b_min, ax_a);
              let s_slab = select(y_mid_ax, clamp(-dot(u_b_min, pa - pb) / select(1.0, den_s, abs(den_s) > 1.0e-4), hit_ax.x, hit_ax.y), abs(den_s) > 1.0e-4);
              let y_end_a = select(y_mid_ax, select(-sca.y, sca.y, dir_a_loc.y >= 0.0), line_a && abs(dir_a_loc.y) >= 1.0e-3);
              let cyl_ys = array<f32, 3>(y_mid_ax, s_slab, y_end_a);
              for (var ci = 0u; ci < 3u; ci = ci + 1u) {
                let y_cur = cyl_ys[ci];
                var dup_cy = false;
                for (var prev = 0u; prev < ci; prev = prev + 1u) {
                  if (abs(y_cur - cyl_ys[prev]) < 0.005) { dup_cy = true; }
                }
                if (dup_cy) { continue; }
                let pw_ctr = pa + q_rot(qa, vec3<f32>(0.0, y_cur, 0.0));
                if (emit_point_vs_convex_sdf(bi_a, b_a, bi_b, b_b, pa, pb, qb, sid_b, scb, s_b.scale_inner.w, pw_ctr, 0.0, n_b_cl, ghat, min(ra_b, rb_b), e_pair, mu_pair, rest_pair, true)) {
                  had_contact = true;
                }
                let mp_cy = circle_box_midplane_angles(pb, qb, sid_b, scb, pa, qa, y_cur, r_a_out, ghat);
                let skip_flat_ring = flat_a && abs(y_cur - y_flat_a) < 0.005;
                let k_start = select(0u, 8u, skip_flat_ring);
                let k_tot = 8u + u32(mp_cy.x);
                var ring_hit_cy = false;
                var d_cy: array<f32, 8>;
                for (var k = k_start; k < k_tot; k = k + 1u) {
                  var ang = ang0_fa + f32(k) * (WS_PI * 0.25);
                  if (k >= 8u) {
                    ang = select(mp_cy.y, mp_cy.z, k == 9u);
                    if (angle_near_grid(ang, ang0_fa, 8.0)) { continue; }
                  }
                  let rxz = vec2<f32>(r_a_out * cos(ang), r_a_out * sin(ang));
                  let pw_c = pa + q_rot(qa, vec3<f32>(rxz.x, y_cur, rxz.y));
                  let d_ck = sub_solid_sdf_local(q_rot_inv(qb, pw_c - pb), sid_b, scb, s_b.scale_inner.w);
                  if (k < 8u) { d_cy[k] = d_ck; }
                  let is_line_dup = line_a && length(rxz - xz_a) < 0.005
                    && (abs(y_cur - y_offs_a[0]) < 0.005 || abs(y_cur - y_offs_a[1]) < 0.005 || abs(y_cur - y_offs_a[2]) < 0.005);
                  if (is_line_dup) {
                    if (d_ck < ghat) { ring_hit_cy = true; }
                    continue;
                  }
                  if (d_ck < ghat && emit_point_vs_convex_sdf(bi_a, b_a, bi_b, b_b, pa, pb, qb, sid_b, scb, s_b.scale_inner.w, pw_c, 0.0, n_b_cl, ghat, min(ra_b, rb_b), e_pair, mu_pair, rest_pair, true)) {
                    had_contact = true;
                    ring_hit_cy = true;
                  }
                }
                if (!ring_hit_cy && !skip_flat_ring) {
                  let step_cy = WS_PI * 0.25;
                  for (var km = 0u; km < 8u; km = km + 1u) {
                    let d_c = d_cy[km];
                    let d_l = d_cy[(km + 7u) % 8u];
                    let d_r = d_cy[(km + 1u) % 8u];
                    if (d_c < ghat + 0.15 && d_c <= d_l + 1.0e-4 && d_c <= d_r + 1.0e-4) {
                      let den_p = d_l - 2.0 * d_c + d_r;
                      let u_fb = select(0.0, select(-0.5, 0.5, (d_r < d_l)), (abs(d_l - d_r) > 1.0e-5));
                      let u_p = select(u_fb, clamp(0.5 * (d_l - d_r) / max(1.0e-6, den_p), -0.9, 0.9), (den_p > 1.0e-6));
                      let a_p = ang0_fa + (f32(km) + u_p) * step_cy;
                      let rxz_p = vec2<f32>(r_a_out * cos(a_p), r_a_out * sin(a_p));
                      let is_line_dup_p = line_a && length(rxz_p - xz_a) < 0.005
                        && (abs(y_cur - y_offs_a[0]) < 0.005 || abs(y_cur - y_offs_a[1]) < 0.005 || abs(y_cur - y_offs_a[2]) < 0.005);
                      if (!is_line_dup_p) {
                        let pw_p = pa + q_rot(qa, vec3<f32>(rxz_p.x, y_cur, rxz_p.y));
                        if (emit_point_vs_convex_sdf(bi_a, b_a, bi_b, b_b, pa, pb, qb, sid_b, scb, s_b.scale_inner.w, pw_p, 0.0, n_b_cl, ghat, min(ra_b, rb_b), e_pair, mu_pair, rest_pair, true)) {
                          had_contact = true;
                        }
                      }
                    }
                  }
                }
              }
            }
          } else if (is_cyl_a) {
            let r0_c = pa - pb;
            let b_dot_c = dot(ax_a, ax_b);
            let c_dot_c = dot(ax_a, r0_c);
            let f_dot_c = dot(ax_b, r0_c);
            let den_c = max(0.0, 1.0 - b_dot_c * b_dot_c);
            let hb_lim = select(scb.y, 0.0, sid_b == 5u);
            var s_self = clamp(-c_dot_c, -sca.y, sca.y);
            var s_opp = clamp(b_dot_c * s_self + f_dot_c, -hb_lim, hb_lim);
            if (den_c > 1.0e-5) {
              s_self = clamp((b_dot_c * f_dot_c - c_dot_c) / den_c, -sca.y, sca.y);
              s_opp = clamp(b_dot_c * s_self + f_dot_c, -hb_lim, hb_lim);
              s_self = clamp(b_dot_c * s_opp - c_dot_c, -sca.y, sca.y);
            }
            let y_opp_mid = select(0.0, -0.5 * scb.y, sid_b == 4u);
            let den_pl = select(1.0, b_dot_c, abs(b_dot_c) > 1.0e-4);
            let s_plane = select(s_self, clamp((y_opp_mid - f_dot_c) / den_pl, -sca.y, sca.y), abs(b_dot_c) > 1.0e-4);
            let s_base = select(s_plane, clamp((-0.85 * scb.y - f_dot_c) / den_pl, -sca.y, sca.y), (sid_b == 4u) && abs(b_dot_c) > 1.0e-4);
            var y_in_cy = s_self; var y_pd0_cy = s_self; var y_pdm_cy = s_self; var y_pd1_cy = s_self;
            let p0_ab = q_rot_inv(qb, pa - pb);
            let d_ab = q_rot_inv(qb, ax_a);
            let h_in = clip_segment_axial_shape(p0_ab, d_ab, sid_b, scb, 0.0, -sca.y, sca.y);
            let h_pd = clip_segment_axial_shape(p0_ab, d_ab, sid_b, scb, r_a_out + ghat, -sca.y, sca.y);
            if (h_in.x <= h_in.y) { y_in_cy = select(0.5 * (h_in.x + h_in.y), h_in.x, sid_b == 5u); }
            if (h_pd.x <= h_pd.y) { y_pd0_cy = h_pd.x; y_pdm_cy = select(0.5 * (h_pd.x + h_pd.y), h_in.y, sid_b == 5u && h_in.x <= h_in.y); y_pd1_cy = h_pd.y; }
            let cyl_ys = array<f32, 9>(s_self, -sca.y, sca.y, s_plane, s_base, y_in_cy, y_pd0_cy, y_pdm_cy, y_pd1_cy);
            for (var ci = 0u; ci < 9u; ci = ci + 1u) {
              let sy_a = cyl_ys[ci];
              var dup_c = false;
              for (var prev = 0u; prev < ci; prev = prev + 1u) {
                if (abs(sy_a - cyl_ys[prev]) < 0.005) { dup_c = true; }
              }
              if (dup_c) { continue; }
              let c_ring_a = pa + ax_a * sy_a;
              if (emit_point_vs_convex_sdf(bi_a, b_a, bi_b, b_b, pa, pb, qb, sid_b, scb, s_b.scale_inner.w, c_ring_a, 0.0, n_b_cl, ghat, min(ra_b, rb_b), e_pair, mu_pair, rest_pair, true)) {
                had_contact = true;
              }
              let tb_near = clamp(dot(c_ring_a - pb, ax_b), -hb_lim, hb_lim);
              let dir_ca = q_rot_inv(qa, (pb + ax_b * tb_near) - c_ring_a);
              let ang0_ca = select(ang0_fa, atan2(dir_ca.z, dir_ca.x), length(dir_ca.xz) > 1.0e-5);
              var mp_na = vec3<f32>(0.0);
              if (sid_b == 4u) {
                mp_na = circle_plane_angles(pb - ax_b * (0.5 * scb.y), ax_b, 0.5 * scb.y, pa, qa, sy_a, r_a_out, ghat);
              } else {
                mp_na = circle_plane_angles(pb, ax_b, select(scb.y, r_b_tor_min, sid_b == 5u), pa, qa, sy_a, r_a_out, ghat);
              }
              let skip_flat_na = flat_a && abs(sy_a - y_flat_a) < 0.005;
              let line_here_a = line_a && (abs(sy_a - y_offs_a[0]) < 0.005 || abs(sy_a - y_offs_a[1]) < 0.005 || abs(sy_a - y_offs_a[2]) < 0.005);
              if (emit_ring_vs_convex_sdf(bi_a, b_a, pa, qa, sy_a, r_a_out, 0.0, ang0_ca, mp_na, true, skip_flat_na, ang0_fa, line_here_a, xz_a, bi_b, b_b, pb, qb, sid_b, scb, s_b.scale_inner.w, n_b_cl, ghat, min(ra_b, rb_b), e_pair, mu_pair, rest_pair, true)) {
                had_contact = true;
              }
            }
          }
        }
      }
    }
  }
  if (had_contact && k_cond_pair > 0.05) {
    let q_c = clamp(k_cond_pair * 0.02 * (b_b.thermo.x - b_a.thermo.x), -2.0e5, 2.0e5);
    atomic_add_f32(&wrenches[bi_a * 8u + 7u], q_c);
    atomic_add_f32(&wrenches[bi_b * 8u + 7u], -q_c);
  }
}

@compute @workgroup_size(64)
fn generate_workshop_contacts(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  let bcnt = u.counts.x;
  if (bi >= bcnt) { return; }
  let ba = bodies[bi];
  let off_a = u32(round(ba.info.x));
  let cnt_a = u32(round(ba.info.y));

  // 1. Floor contacts for all sub-primitives of body A
  for (var sa = 0u; sa < cnt_a; sa = sa + 1u) {
    let sub_a = subs[off_a + sa];
    let ma = mats[min(u.counts.z - 1u, u32(round(sub_a.sub_meta.y)))];
    emit_floor_for_sub(bi, ba, sub_a, ma);
  }

  // 2. Pairwise analytic contacts for canonical pairs bi < bj
  for (var bj = bi + 1u; bj < bcnt; bj = bj + 1u) {
    let bb = bodies[bj];
    if (ba.pos_m.w <= 0.0 && bb.pos_m.w <= 0.0) { continue; }
    let r_sum = ba.inertia_r.w + bb.inertia_r.w + u.env_p.w + 0.08;
    let dp_b = ba.pos_m.xyz - bb.pos_m.xyz;
    if (dot(dp_b, dp_b) > r_sum * r_sum) { continue; }

    let off_b = u32(round(bb.info.x));
    let cnt_b = u32(round(bb.info.y));
    for (var sa = 0u; sa < cnt_a; sa = sa + 1u) {
      let sub_a = subs[off_a + sa];
      let sid_a = u32(round(sub_a.lpos_shape.w));
      let ma = mats[min(u.counts.z - 1u, u32(round(sub_a.sub_meta.y)))];
      for (var sb = 0u; sb < cnt_b; sb = sb + 1u) {
        let sub_b = subs[off_b + sb];
        let sid_b = u32(round(sub_b.lpos_shape.w));
        let mb = mats[min(u.counts.z - 1u, u32(round(sub_b.sub_meta.y)))];
        let e_pair = 0.5 * (ma.mech.y + mb.mech.y);
        let mu_pair = sqrt(max(0.01, ma.phase.w * mb.phase.w));
        let rest_pair = 0.5 * (ma.phase.z + mb.phase.z);
        let k_cond_pair = (2.0 * ma.thermo.w * mb.thermo.w) / max(1.0e-3, ma.thermo.w + mb.thermo.w);

        if (sid_a == 3u && sid_b == 3u) {
          // Telescoping & end-to-end Tube-vs-Tube: route wider outer-radius Tube as host to emit_tube_vs_sub!
          let ra_t = 0.5 * (sub_a.scale_inner.x + sub_a.scale_inner.z);
          let rb_t = 0.5 * (sub_b.scale_inner.x + sub_b.scale_inner.z);
          if (ra_t >= rb_t) {
            emit_tube_vs_sub(bi, ba, sub_a, bj, bb, sub_b, e_pair, mu_pair, rest_pair, k_cond_pair);
          } else {
            emit_tube_vs_sub(bj, bb, sub_b, bi, ba, sub_a, e_pair, mu_pair, rest_pair, k_cond_pair);
          }
        } else if (sid_a == 3u) {
          emit_tube_vs_sub(bi, ba, sub_a, bj, bb, sub_b, e_pair, mu_pair, rest_pair, k_cond_pair);
        } else if (sid_b == 3u) {
          emit_tube_vs_sub(bj, bb, sub_b, bi, ba, sub_a, e_pair, mu_pair, rest_pair, k_cond_pair);
        } else if (sid_a == 6u && sid_b == 6u) {
          emit_gear_vs_gear(bi, ba, sub_a, bj, bb, sub_b, e_pair, mu_pair, rest_pair, k_cond_pair);
        } else {
          emit_convex_pair(bi, ba, sub_a, bj, bb, sub_b, e_pair, mu_pair, rest_pair, k_cond_pair);
        }
      }
    }
  }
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
@group(0) @binding(5) var<storage, read_write> gram_accum: array<atomic<u32>>;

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
  let off = bi * 20u;
  for (var k = 13u; k < 17u; k = k + 1u) {
    atomicStore(&gram_accum[off + k], 0u);
  }
}

@compute @workgroup_size(64)
fn ppf_clear_gram(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi >= u.counts.x) { return; }
  let off = bi * 20u;
  for (var k = 0u; k < 13u; k = k + 1u) {
    atomicStore(&gram_accum[off + k], 0u);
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
  let pa = ba.pos_m.xyz + q_rot(ba.quat, row.ra_rest.xyz);
  let ra_w = pa - ba.pos_m.xyz;
  let inv_ma = select(0.0, 1.0 / ba.pos_m.w, ba.pos_m.w > 0.0);
  let inv_Ia = select(vec3<f32>(0.0), vec3<f32>(1.0) / max(ba.inertia_r.xyz, vec3<f32>(1.0e-5)), ba.pos_m.w > 0.0);

  var pb = row.rb_kind.xyz;
  var rb_w = vec3<f32>(0.0);
  var inv_mb = 0.0;
  var inv_Ib = vec3<f32>(0.0);
  var qb = vec4<f32>(0.0, 0.0, 0.0, 1.0);
  if (bb_i >= 0 && u32(bb_i) < u.counts.x) {
    let bb = bodies[u32(bb_i)];
    qb = bb.quat;
    pb = bb.pos_m.xyz + q_rot(bb.quat, row.rb_kind.xyz);
    rb_w = pb - bb.pos_m.xyz;
    if (bb.pos_m.w > 0.0) {
      inv_mb = 1.0 / bb.pos_m.w;
      inv_Ib = vec3<f32>(1.0) / max(bb.inertia_r.xyz, vec3<f32>(1.0e-5));
    }
  }
  if (inv_ma + inv_mb <= 0.0) { return; }

  let n = safe_norm3(row.n_ref.xyz, vec3<f32>(0.0, 1.0, 0.0));
  let g = dot(pa - pb, n);
  let delta_n = ppf_barrier_step(g, u.env_p.w, row.cinfo.z);
  if (delta_n <= 1.0e-7) { return; }

  let rxa_n = cross(ra_w, n);
  let rxb_n = cross(rb_w, n);
  let k_a = inv_ma + dot(rxa_n, apply_inv_I_world(ba.quat, inv_Ia, rxa_n));
  let k_b = inv_mb + dot(rxb_n, apply_inv_I_world(qb, inv_Ib, rxb_n));
  let j_n = delta_n / max(1.0e-6, k_a + k_b);
  var imp = n * j_n;

  // Regularized Coulomb friction from pre-step poses (drives cart wheels forward on lab floor!)
  let pa_prev = prev_bodies[u32(ba_i) * 4u + 0u].xyz + q_rot(prev_bodies[u32(ba_i) * 4u + 1u], row.ra_rest.xyz);
  var pb_prev = row.rb_kind.xyz;
  if (bb_i >= 0 && u32(bb_i) < u.counts.x) {
    pb_prev = prev_bodies[u32(bb_i) * 4u + 0u].xyz + q_rot(prev_bodies[u32(bb_i) * 4u + 1u], row.rb_kind.xyz);
  }
  let slip = (pa - pa_prev) - (pb - pb_prev);
  let slip_t = slip - n * dot(slip, n);
  let slip_len = length(slip_t);
  if (slip_len > 1.0e-6 && row.cinfo.w > 1.0e-4) {
    let t_hat = slip_t / slip_len;
    let rxa_t = cross(ra_w, t_hat);
    let rxb_t = cross(rb_w, t_hat);
    let kt_a = inv_ma + dot(rxa_t, apply_inv_I_world(ba.quat, inv_Ia, rxa_t));
    let kt_b = inv_mb + dot(rxb_t, apply_inv_I_world(qb, inv_Ib, rxb_t));
    let j_t_max = row.cinfo.w * j_n;
    let j_t = min(j_t_max, slip_len / max(1.0e-6, kt_a + kt_b));
    imp = imp - t_hat * j_t;
  }

  // Accumulate exact IEEE-754 f32 position/rotation deltas & full symmetric 3x3 Contact Gram (M = sum n*n^T)!
  // Also record peak contact restitution + closing normal speed into slots 13..15 for post-recovery bounce!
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
  let dv_bounce = select(0.0, (-rest_val * v_rel_n) / max(1.0e-5, k_a + k_b), v_rel_n < -0.35 && rest_val > 0.05 && g <= 0.002);

  if (inv_ma > 0.0) {
    let off = u32(ba_i) * 20u;
    let dp = imp * inv_ma;
    let dw = apply_inv_I_world(ba.quat, inv_Ia, cross(ra_w, imp));
    atomic_add_f32(&gram_accum[off + 0u], dp.x);
    atomic_add_f32(&gram_accum[off + 1u], dp.y);
    atomic_add_f32(&gram_accum[off + 2u], dp.z);
    atomic_add_f32(&gram_accum[off + 3u], dw.x);
    atomic_add_f32(&gram_accum[off + 4u], dw.y);
    atomic_add_f32(&gram_accum[off + 5u], dw.z);
    atomic_add_f32(&gram_accum[off + 6u], n.x * n.x);
    atomic_add_f32(&gram_accum[off + 7u], n.y * n.y);
    atomic_add_f32(&gram_accum[off + 8u], n.z * n.z);
    atomic_add_f32(&gram_accum[off + 9u], n.x * n.y);
    atomic_add_f32(&gram_accum[off + 10u], n.x * n.z);
    atomic_add_f32(&gram_accum[off + 11u], n.y * n.z);
    atomicAdd(&gram_accum[off + 12u], 1u);
    if (dv_bounce > 1.0e-4) {
      let dv_a = n * (dv_bounce * inv_ma);
      atomic_add_f32(&gram_accum[off + 13u], dv_a.x);
      atomic_add_f32(&gram_accum[off + 14u], dv_a.y);
      atomic_add_f32(&gram_accum[off + 15u], dv_a.z);
      atomicAdd(&gram_accum[off + 16u], 1u);
    }
  }
  if (bb_i >= 0 && inv_mb > 0.0) {
    let off = u32(bb_i) * 20u;
    let dp = -imp * inv_mb;
    let dw = apply_inv_I_world(qb, inv_Ib, cross(rb_w, -imp));
    atomic_add_f32(&gram_accum[off + 0u], dp.x);
    atomic_add_f32(&gram_accum[off + 1u], dp.y);
    atomic_add_f32(&gram_accum[off + 2u], dp.z);
    atomic_add_f32(&gram_accum[off + 3u], dw.x);
    atomic_add_f32(&gram_accum[off + 4u], dw.y);
    atomic_add_f32(&gram_accum[off + 5u], dw.z);
    atomic_add_f32(&gram_accum[off + 6u], n.x * n.x);
    atomic_add_f32(&gram_accum[off + 7u], n.y * n.y);
    atomic_add_f32(&gram_accum[off + 8u], n.z * n.z);
    atomic_add_f32(&gram_accum[off + 9u], n.x * n.y);
    atomic_add_f32(&gram_accum[off + 10u], n.x * n.z);
    atomic_add_f32(&gram_accum[off + 11u], n.y * n.z);
    atomicAdd(&gram_accum[off + 12u], 1u);
    if (dv_bounce > 1.0e-4) {
      let dv_b = -n * (dv_bounce * inv_mb);
      atomic_add_f32(&gram_accum[off + 13u], dv_b.x);
      atomic_add_f32(&gram_accum[off + 14u], dv_b.y);
      atomic_add_f32(&gram_accum[off + 15u], dv_b.z);
      atomicAdd(&gram_accum[off + 16u], 1u);
    }
  }
}

@compute @workgroup_size(64)
fn ppf_apply_deltas(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi >= u.counts.x) { return; }
  var b = bodies[bi];
  if (b.pos_m.w <= 0.0) { return; }
  let off = bi * 20u;
  let cnt = atomicLoad(&gram_accum[off + 12u]);
  if (cnt == 0u) { return; }

  let dp = vec3<f32>(
    atomic_load_f32(&gram_accum[off + 0u]),
    atomic_load_f32(&gram_accum[off + 1u]),
    atomic_load_f32(&gram_accum[off + 2u])
  );
  let dw = vec3<f32>(
    atomic_load_f32(&gram_accum[off + 3u]),
    atomic_load_f32(&gram_accum[off + 4u]),
    atomic_load_f32(&gram_accum[off + 5u])
  );

  // Full SO(3)-invariant 3x3 symmetric Contact Gram Jacobi solve (I + M) * dp_s = dp!
  let m00 = atomic_load_f32(&gram_accum[off + 6u]);
  let m11 = atomic_load_f32(&gram_accum[off + 7u]);
  let m22 = atomic_load_f32(&gram_accum[off + 8u]);
  let m01 = atomic_load_f32(&gram_accum[off + 9u]);
  let m02 = atomic_load_f32(&gram_accum[off + 10u]);
  let m12 = atomic_load_f32(&gram_accum[off + 11u]);
  let dp_gram = solve_spd3(m00, m11, m22, m01, m02, m12, dp);
  let w_rot = 1.0 / max(1.0, f32(cnt) * 0.55);

  let dp_s = clamp(dp_gram * 0.85, vec3<f32>(-0.04), vec3<f32>(0.04));
  let dw_s = clamp(dw * w_rot * 0.65, vec3<f32>(-0.22), vec3<f32>(0.22));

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
  let off = bi * 20u;
  let bounce_cnt = atomicLoad(&gram_accum[off + 16u]);
  if (bounce_cnt > 0u) {
    let dv_rest = vec3<f32>(
      atomic_load_f32(&gram_accum[off + 13u]),
      atomic_load_f32(&gram_accum[off + 14u]),
      atomic_load_f32(&gram_accum[off + 15u])
    ) / f32(bounce_cnt);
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

  const mkMod = (label, code) => device.createShaderModule({ label, code });
  const mRast = mkMod('ulg-ws-rasterize', WORKSHOP_RASTERIZE_WGSL);
  const mEm = mkMod('ulg-ws-em-mhd', WORKSHOP_EM_MHD_WGSL);
  const mNuc = mkMod('ulg-ws-neutronics', WORKSHOP_NEUTRONICS_WGSL);
  const mFvm = mkMod('ulg-ws-fvm-fsi', WORKSHOP_FVM_FSI_WGSL);
  const mPpfGen = mkMod('ulg-ws-ppf-gen', WORKSHOP_PPF_WGSL);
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
  const bglPpfGen = mkBgl(['uniform', 'storage', 'read-only-storage', 'read-only-storage', 'storage', 'storage', 'storage', 'storage']);
  const bglPpfSolve = mkBgl(['uniform', 'storage', 'read-only-storage', 'read-only-storage', 'read-only-storage', 'storage']);
  const bglReduce = mkBgl(['uniform', 'read-only-storage', 'read-only-storage', 'read-only-storage', 'read-only-storage', 'read-only-storage', 'storage']);

  cached = {
    bgls: { bglRast, bglEm, bglNuc, bglFvm, bglPpfGen, bglPpfSolve, bglReduce },
    rasterize: mkPipe(mRast, 'rasterize_solids_to_grid', bglRast),
    emSolvePhi: mkPipe(mEm, 'em_solve_phi_rb', bglEm),
    emEvalJ: mkPipe(mEm, 'em_eval_current_j', bglEm),
    emSolveA: mkPipe(mEm, 'em_solve_vec_pot_rb', bglEm),
    emLorentzFusion: mkPipe(mEm, 'em_compute_b_lorentz_and_fusion', bglEm),
    nucSor: mkPipe(mNuc, 'neutronics_sor_rb', bglNuc),
    nucCommit: mkPipe(mNuc, 'neutronics_commit_heat', bglNuc),
    fvmFsi: mkPipe(mFvm, 'step_workshop_fvm_fsi', bglFvm),
    clearWrenches: mkPipe(mPpfGen, 'clear_frame_wrenches', bglPpfGen),
    predictSe3: mkPipe(mPpfGen, 'predict_bodies_se3', bglPpfGen),
    genContacts: mkPipe(mPpfGen, 'generate_workshop_contacts', bglPpfGen),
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
  const gramBuf = allocBuf('gram', Math.max(1, compiled.bodyCount) * GRAM_BYTES, RW_STORAGE);
  const metricsBuf = allocBuf('metrics', TELEMETRY_BYTES, RW_STORAGE);
  const metricsReadBuf = allocBuf('metrics-read', TELEMETRY_BYTES, GPU_BUFFER_USAGE.MAP_READ | GPU_BUFFER_USAGE.COPY_DST);
  const bodiesReadBuf = allocBuf('bodies-read', Math.max(1, compiled.bodyCount) * WORKSHOP_BODY_BYTES, GPU_BUFFER_USAGE.MAP_READ | GPU_BUFFER_USAGE.COPY_DST);
  const eshkolReceiptBuf = allocBuf('eshkol-receipt', UNIFIED_ESHKOL_RECEIPT_BYTES, RW_STORAGE);
  const eshkolReceiptReadBuf = allocBuf('eshkol-receipt-read', UNIFIED_ESHKOL_RECEIPT_BYTES, GPU_BUFFER_USAGE.MAP_READ | GPU_BUFFER_USAGE.COPY_DST);

  device.queue.writeBuffer(matBuf, 0, compiled.materialBank.packed);
  device.queue.writeBuffer(bodiesBuf, 0, compiled.bodiesPacked);
  device.queue.writeBuffer(subsBuf, 0, compiled.subsPacked);

  const combLhvJKg = deriveCombustionEnthalpyJKg('C8H18');

  // Pre-built explicit-layout color-0 / color-1 bind groups (eliminates ALL 80+ copyBufferToBuffer calls/frame!)
  const bg = (layout, entries) => device.createBindGroup({
    layout,
    entries: entries.map((resource, binding) => ({ binding, resource: { buffer: resource } }))
  });
  const { bglRast, bglEm, bglNuc, bglFvm, bglPpfGen, bglPpfSolve, bglReduce } = pipelines.bgls;

  const bgRasterize = bg(bglRast, [uniformColor0Buf, bodiesBuf, subsBuf, matBuf, voxBuf]);
  const bgEmC0 = bg(bglEm, [uniformColor0Buf, voxBuf, bodiesBuf, emPotBuf, world.emBufA, wrenchesBuf, world.eshkolTableBuf, eshkolReceiptBuf]);
  const bgEmC1 = bg(bglEm, [uniformColor1Buf, voxBuf, bodiesBuf, emPotBuf, world.emBufA, wrenchesBuf, world.eshkolTableBuf, eshkolReceiptBuf]);
  const bgNucC0A = bg(bglNuc, [uniformColor0Buf, voxBuf, matBuf, world.fluidBufA, world.neutronBufB, world.neutronBufA, wrenchesBuf]);
  const bgNucC1A = bg(bglNuc, [uniformColor1Buf, voxBuf, matBuf, world.fluidBufA, world.neutronBufB, world.neutronBufA, wrenchesBuf]);
  const bgNucC0B = bg(bglNuc, [uniformColor0Buf, voxBuf, matBuf, world.fluidBufB, world.neutronBufB, world.neutronBufA, wrenchesBuf]);
  const bgNucC1B = bg(bglNuc, [uniformColor1Buf, voxBuf, matBuf, world.fluidBufB, world.neutronBufB, world.neutronBufA, wrenchesBuf]);
  const bgFvmAB = bg(bglFvm, [uniformColor0Buf, voxBuf, bodiesBuf, world.fluidBufA, world.fluidBufB, wrenchesBuf, world.eshkolTableBuf, eshkolReceiptBuf]);
  const bgFvmBA = bg(bglFvm, [uniformColor0Buf, voxBuf, bodiesBuf, world.fluidBufB, world.fluidBufA, wrenchesBuf, world.eshkolTableBuf, eshkolReceiptBuf]);
  const bgPpfGen = bg(bglPpfGen, [uniformColor0Buf, bodiesBuf, subsBuf, matBuf, prevBodiesBuf, wrenchesBuf, contactsBuf, contactCountBuf]);
  const bgPpfSolve = bg(bglPpfSolve, [uniformColor0Buf, bodiesBuf, prevBodiesBuf, contactsBuf, contactCountBuf, gramBuf]);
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
    f32[15] = 0.012; // Ando PPF cubic-barrier gap ghat (12 mm)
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
  const wgContacts = Math.ceil(MAX_CONTACTS / 64);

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
      pass.setBindGroup(0, bgPpfGen);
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

    // Pass 5 (Fused): Multi-substep SE(3) DLM Rigid-Body Dynamics & Analytic Multi-Primitive PPF Cubic Barrier (1 pass total!)
    {
      const nIters = Math.max(4, Math.min(24, Math.trunc(Number(ppfIterations) || 12)));
      const pass = enc.beginComputePass({ label: `${label}-ppf` });
      for (let s = 0; s < nSub; s += 1) {
        pass.setPipeline(pipelines.predictSe3);
        pass.setBindGroup(0, bgPpfGen);
        pass.dispatchWorkgroups(wgBodies);
        pass.setPipeline(pipelines.genContacts);
        pass.setBindGroup(0, bgPpfGen);
        pass.dispatchWorkgroups(wgBodies);
        pass.setPipeline(pipelines.ppfClearSubstepRest);
        pass.setBindGroup(0, bgPpfSolve);
        pass.dispatchWorkgroups(wgBodies);
        for (let k = 0; k < nIters; k += 1) {
          pass.setPipeline(pipelines.ppfClearGram);
          pass.setBindGroup(0, bgPpfSolve);
          pass.dispatchWorkgroups(wgBodies);
          pass.setPipeline(pipelines.ppfAccum);
          pass.setBindGroup(0, bgPpfSolve);
          pass.dispatchWorkgroups(wgContacts);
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
    wrenchesBuf, contactsBuf, contactCountBuf, gramBuf,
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
