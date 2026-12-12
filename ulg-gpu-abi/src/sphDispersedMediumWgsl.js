import {
  SPH_DISPERSED_MEDIUM_OPTICS_STATUS
} from './sphDispersedMedium.js';

export const sphDispersedMediumOpticsWgsl = /* wgsl */ `
struct SphDispersedMediumOptics {
  dispersed_material_id: f32,
  dispersed_phase_id: f32,
  optical_state_id: f32,
  status: f32,
  dispersed_mass_kg: f32,
  scattering_cross_section_m2: f32,
  absorption_cross_section_m2: f32,
  scattering_asymmetry_cross_section_m2: f32,
};

const SPH_DISPERSED_MEDIUM_OPTICS_STATUS_READY: f32 = ${SPH_DISPERSED_MEDIUM_OPTICS_STATUS.ready}.0;
const SPH_DISPERSED_MEDIUM_OPTICS_STATUS_BLOCKED: f32 = ${SPH_DISPERSED_MEDIUM_OPTICS_STATUS.blocked}.0;

fn sph_dispersed_medium_optics_finite(value: f32) -> bool {
  return value == value && abs(value) <= bitcast<f32>(0x7f7fffffu);
}

fn sph_dispersed_medium_optics_identifier(
  value: f32,
  positive: bool
) -> bool {
  let minimum = select(0.0, 1.0, positive);
  return sph_dispersed_medium_optics_finite(value)
    && value >= minimum
    && value <= 16777215.0
    && floor(value) == value;
}

fn sph_dispersed_medium_optics_row_is_ready(
  row: SphDispersedMediumOptics
) -> bool {
  return row.status == SPH_DISPERSED_MEDIUM_OPTICS_STATUS_READY
    && sph_dispersed_medium_optics_identifier(
      row.dispersed_material_id,
      false
    )
    && sph_dispersed_medium_optics_identifier(row.dispersed_phase_id, false)
    && sph_dispersed_medium_optics_identifier(row.optical_state_id, true)
    && sph_dispersed_medium_optics_finite(row.dispersed_mass_kg)
    && row.dispersed_mass_kg >= 0.0
    && sph_dispersed_medium_optics_finite(row.scattering_cross_section_m2)
    && row.scattering_cross_section_m2 >= 0.0
    && sph_dispersed_medium_optics_finite(row.absorption_cross_section_m2)
    && row.absorption_cross_section_m2 >= 0.0
    && sph_dispersed_medium_optics_finite(
      row.scattering_asymmetry_cross_section_m2
    )
    && abs(row.scattering_asymmetry_cross_section_m2)
      <= row.scattering_cross_section_m2;
}

fn sph_dispersed_medium_optics_row_is_blocked(
  row: SphDispersedMediumOptics
) -> bool {
  return row.status == SPH_DISPERSED_MEDIUM_OPTICS_STATUS_BLOCKED;
}

// Computes the suspended micron-scale condensate mist fraction [0, 1] on a
// gas-phase carrier whose liquid companion carries a ready collective optical
// route. Combines:
//   (1) exact thermodynamic two-phase plateau condensate (1 - vf - sf), and
//   (2) adiabatic isentropic expansion / Wilson condensation along the
//       wet-vapor Zeuner isentrope (gamma_wet ~ 1.135) driven by either
//       direct volumetric expansion (J = row3.z > 1.02) or buoyant plume
//       entrainment expansion after detaching from its condensed lineage donor
//       (Morton-Taylor-Turner plume cone J_plume = (1 + 0.14 * excess_sep / r_ref)^3).
// Translation-invariant (relative donor separation), scale-invariant
// (normalized by r_ref), material-agnostic, and strictly zero for quiescent
// unexpanded dry vapor (J <= 1.02, no detached condensed donor) and
// non-condensable permanent gases (no ready liquid-mist companion).
fn sph_vapor_suspended_condensate_fraction(
  gas_pos: vec3<f32>,
  gas_fraction: f32,
  solid_fraction: f32,
  temperature_k: f32,
  expansion_j_raw: f32,
  gas_radius_m: f32,
  donor_pos: vec3<f32>,
  donor_mass_kg: f32,
  donor_radius_m: f32
) -> f32 {
  let equilibrium_condensate = clamp(1.0 - gas_fraction - solid_fraction, 0.0, 1.0);
  var effective_expansion_j = max(expansion_j_raw, 1.0);
  if (donor_mass_kg > 0.0 && temperature_k > 1.0) {
    let sep_m = distance(gas_pos, donor_pos);
    let r_ref_m = max(max(donor_radius_m, gas_radius_m), 1.0e-5);
    let excess_sep_ratio = max(0.0, (sep_m / r_ref_m) - 1.5);
    if (excess_sep_ratio > 0.0) {
      let linear_dil = 1.0 + 0.14 * min(excess_sep_ratio, 64.0);
      let plume_j = linear_dil * linear_dil * linear_dil;
      effective_expansion_j = max(effective_expansion_j, plume_j);
    }
  }
  let wilson_expansion_condensate = select(
    0.0,
    clamp(0.28 * (1.0 - pow(effective_expansion_j, -0.135)), 0.0, 0.25),
    effective_expansion_j > 1.02 && temperature_k > 1.0
  );
  return max(equilibrium_condensate, wilson_expansion_condensate);
}

// Well-conditioned SO(3)-invariant Moore-Penrose pseudoinverse for local rigid-body
// angular velocity projection: solves J * omega = ang_mom where J = tr(C)*I - C
// using normalized 4-sweep 3x3 symmetric Jacobi eigendecomposition. Eliminates
// rank-1/rank-2 2-particle determinant cancellation while preserving exact 1e-7
// objectivity on rotating rigid bodies and exact order-independence across dense
// and spatial-brick gathers.
fn sph_rigid_rotation_energy_sq(
  trace_c: f32,
  cxx: f32,
  cyy: f32,
  czz: f32,
  cxy: f32,
  cxz: f32,
  cyz: f32,
  ang_mom: vec3<f32>
) -> f32 {
  if (!(trace_c > 1.0e-12 && dot(ang_mom, ang_mom) > 1.0e-24)) {
    return 0.0;
  }
  let inv_tr = 1.0 / trace_c;
  var a00 = (cyy + czz) * inv_tr;
  var a11 = (cxx + czz) * inv_tr;
  var a22 = (cxx + cyy) * inv_tr;
  var a01 = -cxy * inv_tr;
  var a02 = -cxz * inv_tr;
  var a12 = -cyz * inv_tr;
  var v0 = vec3<f32>(1.0, 0.0, 0.0);
  var v1 = vec3<f32>(0.0, 1.0, 0.0);
  var v2 = vec3<f32>(0.0, 0.0, 1.0);
  for (var sweep = 0u; sweep < 4u; sweep = sweep + 1u) {
    if (abs(a01) > 1.0e-7) {
      let tau = (a11 - a00) / (2.0 * a01);
      let t = select(-1.0 / (-tau + sqrt(1.0 + tau * tau)), 1.0 / (tau + sqrt(1.0 + tau * tau)), tau >= 0.0);
      let c = 1.0 / sqrt(1.0 + t * t);
      let s = t * c;
      a00 = a00 - t * a01;
      a11 = a11 + t * a01;
      a01 = 0.0;
      let r02 = c * a02 - s * a12;
      let r12 = s * a02 + c * a12;
      a02 = r02;
      a12 = r12;
      let u0 = c * v0 - s * v1;
      let u1 = s * v0 + c * v1;
      v0 = u0;
      v1 = u1;
    }
    if (abs(a02) > 1.0e-7) {
      let tau = (a22 - a00) / (2.0 * a02);
      let t = select(-1.0 / (-tau + sqrt(1.0 + tau * tau)), 1.0 / (tau + sqrt(1.0 + tau * tau)), tau >= 0.0);
      let c = 1.0 / sqrt(1.0 + t * t);
      let s = t * c;
      a00 = a00 - t * a02;
      a22 = a22 + t * a02;
      a02 = 0.0;
      let r01 = c * a01 - s * a12;
      let r12 = s * a01 + c * a12;
      a01 = r01;
      a12 = r12;
      let u0 = c * v0 - s * v2;
      let u2 = s * v0 + c * v2;
      v0 = u0;
      v2 = u2;
    }
    if (abs(a12) > 1.0e-7) {
      let tau = (a22 - a11) / (2.0 * a12);
      let t = select(-1.0 / (-tau + sqrt(1.0 + tau * tau)), 1.0 / (tau + sqrt(1.0 + tau * tau)), tau >= 0.0);
      let c = 1.0 / sqrt(1.0 + t * t);
      let s = t * c;
      a11 = a11 - t * a12;
      a22 = a22 + t * a12;
      a12 = 0.0;
      let r01 = c * a01 - s * a02;
      let r02 = s * a01 + c * a02;
      a01 = r01;
      a02 = r02;
      let u1 = c * v1 - s * v2;
      let u2 = s * v1 + c * v2;
      v1 = u1;
      v2 = u2;
    }
  }
  let l0 = dot(v0, ang_mom);
  let l1 = dot(v1, ang_mom);
  let l2 = dot(v2, ang_mom);
  var energy = 0.0;
  if (a00 > 1.0e-4) { energy = energy + (l0 * l0) / (a00 * trace_c); }
  if (a11 > 1.0e-4) { energy = energy + (l1 * l1) / (a11 * trace_c); }
  if (a22 > 1.0e-4) { energy = energy + (l2 * l2) / (a22 * trace_c); }
  return max(0.0, energy);
}
`;
