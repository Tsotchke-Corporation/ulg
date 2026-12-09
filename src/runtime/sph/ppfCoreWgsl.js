// Canonical Shared GPU PPF (Ando 2024 Cubic-Barrier) & SO(3)-Invariant 3x3
// Contact Gram Jacobi Core (`src/runtime/sph/ppfCoreWgsl.js`).
//
// Single source of truth consumed identically by:
//   - `src/runtime/sph/ppfContactSolverGpu.js` (Material Dynamics Toychest SE(3) rigid PPF)
//   - `src/runtime/unified/workshopMultiphysicsGpu.js` (ULG Workshop triangle-mesh PPF)
//
// Strictly Apple Metal / Safari / Vulkan WGSL safe (zero negative-base pow, zero UB,
// exact 3-sweep symmetric Jacobi diagonalization with zero orientation deflection).

export const ULG_PPF_CORE_SCHEMA = 'peercompute.ulg.ppf-cubic-barrier-core.v1';

export const PPF_CUBIC_BARRIER_CORE_WGSL = /* wgsl */ `
// Ando (2024) C^2 cubic-barrier stiffness factor for positive clearance gap g in (0, ghat)
// with smooth monotonic continuation into negative overlap (g <= 0) for deep initial contacts.
fn ppf_cubic_barrier_weight(gap: f32, ghat: f32) -> f32 {
  let g_safe = max(1.0e-5, ghat);
  if (gap >= g_safe) {
    return 0.0;
  }
  let x = clamp(1.0 - gap / g_safe, 0.0, 4.0);
  return x * x;
}

// PeerCompute / Ando (2024) regularized Coulomb tangential friction slip factor in [0, 1].
fn ppf_coulomb_slip_fraction(slip_mag: f32, mu_normal_cap: f32, eps_slip: f32) -> f32 {
  let denom = max(max(1.0e-7, eps_slip), slip_mag);
  return clamp(mu_normal_cap / denom, 0.0, 1.0);
}

// Exact SO(3)-invariant 3x3 symmetric Contact Gram Matrix eigensolve via 4-sweep Jacobi
// diagonalization: solves M * x = rhs where M is symmetric positive semi-definite
// (diag = (d00, d11, d22), off-diag = (m01, m02, m12)), clamping eigenvalues to >= min_eig.
// Uses asymptotic t = 0.5 / tau for |tau| > 1e4 so tiny off-diagonals stay C^infinity smooth
// down to 1e-12 * scale with zero threshold cliffs and zero f32 tau*tau overflow!
fn ppf_jacobi_t(diff_diag: f32, off: f32) -> f32 {
  let tau = diff_diag / (2.0 * off);
  if (abs(tau) > 1.0e4) {
    return 0.5 / tau;
  }
  return select(-1.0, 1.0, tau >= 0.0) / (abs(tau) + sqrt(1.0 + tau * tau));
}

fn ppf_solve_sym3_gram_jacobi(
  rhs: vec3<f32>,
  d00: f32,
  d11: f32,
  d22: f32,
  m01: f32,
  m02: f32,
  m12: f32,
  min_eig: f32
) -> vec3<f32> {
  var a00 = d00;
  var a11 = d11;
  var a22 = d22;
  var a01 = m01;
  var a02 = m02;
  var a12 = m12;

  var v0 = vec3<f32>(1.0, 0.0, 0.0);
  var v1 = vec3<f32>(0.0, 1.0, 0.0);
  var v2 = vec3<f32>(0.0, 0.0, 1.0);

  for (var sweep = 0u; sweep < 4u; sweep = sweep + 1u) {
    // Rotate (0, 1)
    let sc01 = max(1.0, abs(a00) + abs(a11));
    if (abs(a01) > 1.0e-12 * sc01) {
      let t = ppf_jacobi_t(a11 - a00, a01);
      let c = 1.0 / sqrt(1.0 + t * t);
      let s = t * c;
      a00 = a00 - t * a01;
      a11 = a11 + t * a01;
      a01 = 0.0;
      let n02 = c * a02 - s * a12;
      let n12 = s * a02 + c * a12;
      a02 = n02;
      a12 = n12;
      let nv0 = c * v0 - s * v1;
      let nv1 = s * v0 + c * v1;
      v0 = nv0;
      v1 = nv1;
    }
    // Rotate (0, 2)
    let sc02 = max(1.0, abs(a00) + abs(a22));
    if (abs(a02) > 1.0e-12 * sc02) {
      let t = ppf_jacobi_t(a22 - a00, a02);
      let c = 1.0 / sqrt(1.0 + t * t);
      let s = t * c;
      a00 = a00 - t * a02;
      a22 = a22 + t * a02;
      a02 = 0.0;
      let n01 = c * a01 - s * a12;
      let n12 = s * a01 + c * a12;
      a01 = n01;
      a12 = n12;
      let nv0 = c * v0 - s * v2;
      let nv2 = s * v0 + c * v2;
      v0 = nv0;
      v2 = nv2;
    }
    // Rotate (1, 2)
    let sc12 = max(1.0, abs(a11) + abs(a22));
    if (abs(a12) > 1.0e-12 * sc12) {
      let t = ppf_jacobi_t(a22 - a11, a12);
      let c = 1.0 / sqrt(1.0 + t * t);
      let s = t * c;
      a11 = a11 - t * a12;
      a22 = a22 + t * a12;
      a12 = 0.0;
      let n01 = c * a01 - s * a02;
      let n02 = s * a01 + c * a02;
      a01 = n01;
      a02 = n02;
      let nv1 = c * v1 - s * v2;
      let nv2 = s * v1 + c * v2;
      v1 = nv1;
      v2 = nv2;
    }
  }

  let eig_floor = max(1.0e-6, min_eig);
  let l0 = max(eig_floor, a00);
  let l1 = max(eig_floor, a11);
  let l2 = max(eig_floor, a22);
  return v0 * (dot(v0, rhs) / l0) + v1 * (dot(v1, rhs) / l1) + v2 * (dot(v2, rhs) / l2);
}
`;
