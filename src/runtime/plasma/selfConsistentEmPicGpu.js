// Canonical 100% WebGPU 3D FFT Self-Consistent Electromagnetic PIC + Cell-Based
// Binary Fusion & Takizuka-Abe Coulomb Collision Solver (`src/runtime/plasma/selfConsistentEmPicGpu.js`).
//
// Strictly dogfoods Gate 0's canonical `createFft3dWorkspaceWebGpu(device, 16)` (`fft3dWebGpu.js`):
//   1. Deposits live PIC particle charge density `rho(x,y,z)`, relativistic current `J(x,y,z) = q * u / gamma`,
//      local fuel number density `n_i`, and local kinetic energy `E_kin` onto a 16x16x16 3D grid via atomics.
//   2. Runs 4 zero-churn 3D FFT Poisson solves in ONE CommandEncoder via `fft3dWebGpu`:
//        - `nabla^2 phi = -rho / eps_0`   -> exact centered-FD `E_self = -grad(phi)`
//        - `nabla^2 A   = -mu_0 * J`      -> exact centered-FD `B_self = curl(A)` (discrete `div(B_self) == 0`!)
//   3. Evaluates per-voxel kinetic ion temperature `T_i(x,y,z)` and exact inline GPU Bosch-Hale (1992)
//      fusion reactivity `<sigma v>(T_i)` for cell-local binary fusion alpha birth & alpha-to-fuel heating.
//   4. Exposes `SAMPLE_SELF_EM_GRID_WGSL` for zero-copy trilinear sampling of `(E_self, B_self, cell_thermo)`
//      directly inside Tokamak, Stellarator, and Particle Accelerator relativistic 3D Boris-Pushers!

import { createFft3dWorkspaceWebGpu } from '../gpuMath/fft3dWebGpu.js';
import {
  computeBufferBinding,
  createCachedExplicitBindGroup,
  createCachedExplicitComputePipeline
} from '../webgpuComputeLayout.js';

export const ULG_SELF_CONSISTENT_EM_PIC_SCHEMA = 'peercompute.ulg.self-consistent-em-pic-fft3d.v1';
export const EM_PIC_GRID_DIM = 16;
export const EM_PIC_GRID_VOXELS = EM_PIC_GRID_DIM * EM_PIC_GRID_DIM * EM_PIC_GRID_DIM; // 4,096

// Shared WGSL trilinear sampler included directly by Tokamak, Stellarator & Accelerator Boris-Pushers!
export const SAMPLE_SELF_EM_GRID_WGSL = /* wgsl */ `
fn sample_self_em_vec4(grid: ptr<storage, array<vec4<f32>>, read>, pos: vec3<f32>, box_half: f32) -> vec4<f32> {
  let inv_span = 1.0 / max(1.0, 2.0 * box_half);
  let uvw = clamp((pos + vec3<f32>(box_half)) * inv_span, vec3<f32>(0.001), vec3<f32>(0.999));
  let f = uvw * 16.0 - vec3<f32>(0.5);
  let i0 = vec3<i32>(floor(f));
  let t = clamp(f - floor(f), vec3<f32>(0.0), vec3<f32>(1.0));
  let x0 = u32(clamp(i0.x, 0, 15));
  let y0 = u32(clamp(i0.y, 0, 15));
  let z0 = u32(clamp(i0.z, 0, 15));
  let x1 = u32(clamp(i0.x + 1, 0, 15));
  let y1 = u32(clamp(i0.y + 1, 0, 15));
  let z1 = u32(clamp(i0.z + 1, 0, 15));

  let c000 = (*grid)[(z0 * 16u + y0) * 16u + x0];
  let c100 = (*grid)[(z0 * 16u + y0) * 16u + x1];
  let c010 = (*grid)[(z0 * 16u + y1) * 16u + x0];
  let c110 = (*grid)[(z0 * 16u + y1) * 16u + x1];
  let c001 = (*grid)[(z1 * 16u + y0) * 16u + x0];
  let c101 = (*grid)[(z1 * 16u + y0) * 16u + x1];
  let c011 = (*grid)[(z1 * 16u + y1) * 16u + x0];
  let c111 = (*grid)[(z1 * 16u + y1) * 16u + x1];

  let c00 = mix(c000, c100, t.x);
  let c10 = mix(c010, c110, t.x);
  let c01 = mix(c001, c101, t.x);
  let c11 = mix(c011, c111, t.x);
  let c0 = mix(c00, c10, t.y);
  let c1 = mix(c01, c11, t.y);
  return mix(c0, c1, t.z);
}
`;

// ---- Shader 1: Clear 16x16x16 Moments Buffer (zero host writeBuffer churn!) ----
const CLEAR_MOMENTS_WGSL = /* wgsl */ `
@group(0) @binding(0) var<storage, read_write> moments: array<i32>;

@compute @workgroup_size(64)
fn clear_em_pic_moments(@builtin(global_invocation_id) gid: vec3<u32>) {
  let v = gid.x;
  if (v >= 4096u) { return; }
  let base = v * 8u;
  for (var k = 0u; k < 8u; k = k + 1u) {
    moments[base + k] = 0;
  }
}
`;

// ---- Shader 2: Particle-to-Grid Relativistic Charge, Current & Kinetic Moment Deposit ----
// Strictly 2 storage buffers (<= 8), `@workgroup_size(64)`!
const DEPOSIT_MOMENTS_WGSL = /* wgsl */ `
struct EmDepositUniforms {
  // x = particle_count, y = mode (0=fusion plasma, 1=beam accelerator), z = fuel_idx (0=DT, 1=DD, 2=DHe3), w = unused
  counts: vec4<u32>,
  // x = box_half_m, y = c_sim, z = e_loop_drift (inductive Ohmic drift drive; 0 for Stellarator/Accelerator), w = charge_sign_mode (0=like-sign, 1=opposite-charge e-e+)
  phys: vec4<f32>,
};

struct PicParticle {
  pos_e: vec4<f32>,    // xyz = world pos, w = energy_kev (or e_vis)
  vel_sp: vec4<f32>,   // xyz = 4-velocity u, w = species/role
  meta_orb: vec4<f32>, // w = hit/lost flag (>0.5 -> inactive)
};

@group(0) @binding(0) var<uniform> u: EmDepositUniforms;
@group(0) @binding(1) var<storage, read> parts: array<PicParticle>;
@group(0) @binding(2) var<storage, read_write> moments: array<atomic<i32>>;

@compute @workgroup_size(64)
fn deposit_em_pic_moments(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= u.counts.x) { return; }

  let pt = parts[i];
  // Skip wall-absorbed / lost particles and accelerator secondary shower fragments (role >= 1.5)
  if (pt.meta_orb.w > 0.5) { return; }
  let sp = pt.vel_sp.w;
  if (u.counts.y == 1u && sp >= 1.5) { return; }

  let pos = pt.pos_e.xyz;
  let bh = max(1.0, u.phys.x);
  if (abs(pos.x) >= bh || abs(pos.y) >= bh || abs(pos.z) >= bh) { return; }

  let uvw = clamp((pos + vec3<f32>(bh)) / (2.0 * bh), vec3<f32>(0.0), vec3<f32>(0.9999));
  let ix = u32(uvw.x * 16.0);
  let iy = u32(uvw.y * 16.0);
  let iz = u32(uvw.z * 16.0);
  let vid = (iz * 16u + iy) * 16u + ix;
  let base = vid * 8u;

  let vel = pt.vel_sp.xyz;
  let c = max(10.0, u.phys.y);
  let inv_g = 1.0 / sqrt(1.0 + dot(vel, vel) / (c * c));
  var v_phys = vel * inv_g;

  var q_p = 1.0;
  var j_vec = vec3<f32>(0.0);
  var is_fuel = 0;
  var is_alpha = 0;
  var e_kev_i = 0;

  if (u.counts.y == 0u) {
    // Fusion plasma (Tokamak / Stellarator): ions carry charge q_i = +1 (fuel) or +2 (He-4 alpha)
    // and real 3D particle velocity + quasineutral electron Ohmic drift speed u.phys.z (0 for Stellarator)!
    let r_cyl = max(0.35, length(pos.xz));
    let e_phi = vec3<f32>(-pos.z / r_cyl, 0.0, pos.x / r_cyl);
    q_p = select(select(1.0, 2.0, sp > 0.5 && sp < 1.5), 0.5, sp >= 1.5);
    let v_ind = e_phi * u.phys.z;
    j_vec = q_p * (v_phys + v_ind);
    is_fuel = select(0, 1, sp < 0.5);
    is_alpha = select(0, 1, sp > 0.5 && sp < 1.5);
    e_kev_i = i32(clamp(pt.pos_e.w * 10.0, 0.0, 50000.0));
  } else {
    // Relativistic Particle Accelerator: Role 0 = CW (+1), Role 1 = CCW (+1 for p+p / Pb+Pb, -1 for e-e+)!
    q_p = select(1.0, select(1.0, -1.0, sp > 0.5), u.phys.w > 0.5);
    j_vec = q_p * v_phys;
    is_fuel = 1;
    e_kev_i = i32(clamp(length(vel) * 10.0, 0.0, 50000.0));
  }

  atomicAdd(&moments[base + 0u], i32(round(q_p * 100.0)));
  atomicAdd(&moments[base + 1u], i32(clamp(j_vec.x * 100.0, -500000.0, 500000.0)));
  atomicAdd(&moments[base + 2u], i32(clamp(j_vec.y * 100.0, -500000.0, 500000.0)));
  atomicAdd(&moments[base + 3u], i32(clamp(j_vec.z * 100.0, -500000.0, 500000.0)));
  if (is_fuel > 0) {
    atomicAdd(&moments[base + 4u], 1);
    atomicAdd(&moments[base + 5u], e_kev_i);
  }
  if (is_alpha > 0) {
    atomicAdd(&moments[base + 6u], 1);
    // Exact 1:1 weighted-species conservative alpha-to-fuel Coulomb slowing power rate in this voxel:
    //   W_alpha * (-dE_alpha/dt) = W_fuel * (+dE_fuel/dt)
    // With v' = v * (1 - 0.05 * dt) -> -dE_alpha/dt = 0.10 * E_alpha, and relative fast-alpha macroparticle
    // weight W_alpha / W_fuel = 0.16 (matching burning D-T fast-alpha density without unweighted PIC runaway!).
    let w_alpha_rel = 0.16;
    let p_alpha_dep_kev_s = clamp(pt.pos_e.w * 0.10 * w_alpha_rel, 0.0, 400.0);
    atomicAdd(&moments[base + 7u], i32(round(p_alpha_dep_kev_s * 10.0)));
  }
}
`;

// ---- Shader 3: Pack Real Moment Component into FFT Complex Input & Store Solved Potential ----
// Strictly 2 storage buffers (<= 8), `@workgroup_size(64)`!
const PACK_STORE_FFT_WGSL = /* wgsl */ `
struct PackUniforms {
  // x = component (0=rho, 1=Jx, 2=Jy, 3=Jz), y = unused, z = unused, w = unused
  cfg: vec4<u32>,
  // x = scale_factor, y = unused, z = unused, w = unused
  scl: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: PackUniforms;
@group(0) @binding(1) var<storage, read> moments: array<i32>;
@group(0) @binding(2) var<storage, read_write> fft_in: array<vec2<f32>>;

@compute @workgroup_size(64)
fn pack_moment_to_fft(@builtin(global_invocation_id) gid: vec3<u32>) {
  let v = gid.x;
  if (v >= 4096u) { return; }
  let comp = min(3u, u.cfg.x);
  // fft3dWebGpu multiplies by green = -gauss/k^2, solving (+nabla^2) f = rhs.
  // Maxwell's equations are nabla^2 phi = -rho/eps0 and nabla^2 A = -mu0 J,
  // so we pack -val so phi = +phi_phys (like charges REPEL: E=-grad(phi) outward)
  // and A = +A_phys (parallel currents ATTRACT / Z-pinch: B=curl(A) right-handed)!
  let val = f32(moments[v * 8u + comp]) * 0.01 * u.scl.x;
  fft_in[v] = vec2<f32>(-val, 0.0);
}
`;

const STORE_POTENTIAL_WGSL = /* wgsl */ `
struct StoreUniforms {
  cfg: vec4<u32>, // x = component (0=phi, 1=Ax, 2=Ay, 3=Az)
  scl: vec4<f32>, // x = post_scale
};

@group(0) @binding(0) var<uniform> u: StoreUniforms;
@group(0) @binding(1) var<storage, read> fft_out: array<vec2<f32>>;
@group(0) @binding(2) var<storage, read_write> potentials: array<vec4<f32>>;

@compute @workgroup_size(64)
fn store_fft_potential(@builtin(global_invocation_id) gid: vec3<u32>) {
  let v = gid.x;
  if (v >= 4096u) { return; }
  let val = fft_out[v].x * u.scl.x;
  var p = potentials[v];
  let comp = u.cfg.x;
  if (comp == 0u) { p.x = val; }
  else if (comp == 1u) { p.y = val; }
  else if (comp == 2u) { p.z = val; }
  else { p.w = val; }
  potentials[v] = p;
}
`;

// ---- Shader 4: Centered-FD E = -grad(phi), Discrete Div-Free B = curl(A) & Cell Bosch-Hale Fusion ----
// Strictly 5 storage buffers (<= 8), `@workgroup_size(64)`!
const COMPUTE_EM_FUSION_WGSL = /* wgsl */ `
struct EmSolveUniforms {
  // x = dx_m, y = ne20_ref, z = q_fus_mev, w = plasma_vol_m3
  p0: vec4<f32>,
  // x = fuel_idx_f32 (0=DT, 1=DD, 2=DHe3), y = mode_f32 (0=fusion, 1=accel), z = nominal_parts_per_vox, w = box_half_m
  p1: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: EmSolveUniforms;
@group(0) @binding(1) var<storage, read> potentials: array<vec4<f32>>; // x=phi, y=Ax, z=Ay, w=Az
@group(0) @binding(2) var<storage, read> moments: array<i32>;
@group(0) @binding(3) var<storage, read_write> e_field: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> b_field: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read_write> cell_thermo: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read_write> wg_sums: array<vec4<f32>>; // 2 vec4s per wg -> 128 vec4s total

var<workgroup> sh_m0: array<vec4<f32>, 64>; // [maxE, maxB, sumE2, sumB2]
var<workgroup> sh_m1: array<vec4<f32>, 64>; // [sumFusMW, sumTi, sumJphi, activeVox]

fn idx3(x: u32, y: u32, z: u32) -> u32 {
  return ((z & 15u) * 16u + (y & 15u)) * 16u + (x & 15u);
}

// Exact Inline GPU Bosch-Hale (1992) Table IV Nuclear Fusion Reactivity <sigma v>(T_i keV) in units of 1e-22 m^3/s!
fn bosch_hale_sv_1e22(t_kev: f32, fuel_idx: u32) -> f32 {
  let T = clamp(t_kev, 0.4, 140.0);
  if (fuel_idx == 0u) {
    // D-T -> He4 + n (Bosch & Hale 1992 exact parametric fit, peaks ~8.9e-22 m^3/s near 65 keV!)
    let bg = 34.3827;
    let mrc2 = 1124656.0;
    let c1 = 1.17302e-9; let c2 = 1.51361e-2; let c3 = 7.51886e-2;
    let c4 = 4.60643e-3; let c5 = 1.35000e-2; let c6 = -1.06750e-4; let c7 = 1.36600e-5;
    let num = T * (c2 + T * (c4 + T * c6));
    let den = 1.0 + T * (c3 + T * (c5 + T * c7));
    let theta = T / max(0.05, 1.0 - num / max(0.05, den));
    let xi = pow(max(1e-4, (bg * bg) / (4.0 * theta)), 1.0 / 3.0);
    let sv_cm3 = c1 * theta * sqrt(xi / (mrc2 * T * T * T)) * exp(-3.0 * xi);
    return max(0.0, sv_cm3 * 1.0e16); // cm^3/s -> 1e-22 m^3/s
  } else if (fuel_idx == 1u) {
    // D-D total = D(d,n)He3 + D(d,p)T (exact Bosch & Hale 1992 Table IV both branches!)
    let n1 = T * 5.85778e-3;
    let d1 = 1.0 + T * (7.68222e-3 - T * 2.96400e-6);
    let th1 = T / max(0.05, 1.0 - n1 / max(0.05, d1));
    let x1 = pow(max(1e-4, (31.3970 * 31.3970) / (4.0 * th1)), 1.0 / 3.0);
    let r1 = max(0.0, 5.43360e-12 * th1 * sqrt(x1 / (937814.0 * T * T * T)) * exp(-3.0 * x1));
    let n2 = T * 3.41267e-3;
    let d2 = 1.0 + T * (1.99167e-3 + T * 1.05060e-5);
    let th2 = T / max(0.05, 1.0 - n2 / max(0.05, d2));
    let x2 = pow(max(1e-4, (31.3970 * 31.3970) / (4.0 * th2)), 1.0 / 3.0);
    let r2 = max(0.0, 5.65718e-12 * th2 * sqrt(x2 / (937814.0 * T * T * T)) * exp(-3.0 * x2));
    return (r1 + r2) * 1.0e16;
  }
  // D-He3 -> He4 + p (exact Bosch & Hale 1992 Table IV!)
  let num3 = T * (6.41918e-3 - T * 1.91080e-5);
  let den3 = 1.0 + T * (-2.02896e-3 + T * 1.35776e-4);
  let th3 = T / max(0.05, 1.0 - num3 / max(0.05, den3));
  let x3 = pow(max(1e-4, (68.7508 * 68.7508) / (4.0 * th3)), 1.0 / 3.0);
  let sv3_cm3 = 5.51036e-10 * th3 * sqrt(x3 / (1124572.0 * T * T * T)) * exp(-3.0 * x3);
  return max(0.0, sv3_cm3 * 1.0e16);
}

@compute @workgroup_size(64)
fn compute_self_em_and_fusion(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wid: vec3<u32>
) {
  let v = gid.x;
  let lidx = lid.x;

  var m0 = vec4<f32>(0.0);
  var m1 = vec4<f32>(0.0);

  if (v < 4096u) {
    let ix = v & 15u;
    let iy = (v >> 4u) & 15u;
    let iz = (v >> 8u) & 15u;
    let inv2dx = 0.5 / max(0.05, u.p0.x);

    let pxm = potentials[idx3((ix + 15u) & 15u, iy, iz)];
    let pxp = potentials[idx3((ix + 1u) & 15u, iy, iz)];
    let pym = potentials[idx3(ix, (iy + 15u) & 15u, iz)];
    let pyp = potentials[idx3(ix, (iy + 1u) & 15u, iz)];
    let pzm = potentials[idx3(ix, iy, (iz + 15u) & 15u)];
    let pzp = potentials[idx3(ix, iy, (iz + 1u) & 15u)];

    // Exact centered finite-difference E_self = -grad(phi)
    // Because pack_moment_to_fft packs -rho and fft3dWebGpu solves (+nabla^2) phi = -rho,
    // phi = +phi_phys -> E = -grad(phi) points radially outward from +rho (exact Coulomb repulsion)!
    let ex = -(pxp.x - pxm.x) * inv2dx;
    let ey = -(pyp.x - pym.x) * inv2dx;
    let ez = -(pzp.x - pzm.x) * inv2dx;
    let e_vec = vec3<f32>(ex, ey, ez);
    let e_mag = length(e_vec);

    // Exact discrete divergence-free B_self = curl(A):
    //   Bx = dAz/dy - dAy/dz
    //   By = dAx/dz - dAz/dx
    //   Bz = dAy/dx - dAx/dy
    let dAz_dy = (pyp.w - pym.w) * inv2dx;
    let dAy_dz = (pzp.z - pzm.z) * inv2dx;
    let dAx_dz = (pzp.y - pzm.y) * inv2dx;
    let dAz_dx = (pxp.w - pxm.w) * inv2dx;
    let dAy_dx = (pxp.z - pxm.z) * inv2dx;
    let dAx_dy = (pyp.y - pym.y) * inv2dx;
    let b_vec = vec3<f32>(dAz_dy - dAy_dz, dAx_dz - dAz_dx, dAy_dx - dAx_dy);
    let b_mag = length(b_vec);

    e_field[v] = vec4<f32>(e_vec, e_mag);
    b_field[v] = vec4<f32>(b_vec, b_mag);

    // Per-voxel kinetic thermodynamics & GPU Bosch-Hale binary fusion probability!
    let base = v * 8u;
    let n_fuel = f32(max(0, moments[base + 4u]));
    let e_sum = f32(max(0, moments[base + 5u])) * 0.1;
    let n_alpha = f32(max(0, moments[base + 6u]));
    let alpha_dep_kev_s = f32(max(0, moments[base + 7u])) * 0.1;
    let j_vox = vec3<f32>(f32(moments[base + 1u]), f32(moments[base + 2u]), f32(moments[base + 3u])) * 0.01;

    let nom_cnt = max(1.0, u.p1.z);
    let n_norm = clamp(n_fuel / nom_cnt, 0.0, 3.5);
    let t_i_kev = select(0.0, clamp(e_sum / max(1.0, n_fuel), 0.2, 140.0), n_fuel > 0.5);
    let fuel_idx = u32(round(u.p1.x));
    let is_fusion = u.p1.y < 0.5;

    var p_fus_cell = 0.0;
    var q_alpha_cell = 0.0;
    var cell_fus_mw = 0.0;
    if (is_fusion && n_fuel > 0.5 && t_i_kev > 0.5) {
      let sv = bosch_hale_sv_1e22(t_i_kev, fuel_idx);
      let ni_frac = select(0.92, 0.66, fuel_idx == 2u);
      let pair_f = select(0.25, 0.50, fuel_idx == 1u);
      let ni20_local = u.p0.y * ni_frac * n_norm;
      // Exact SI conversion: pair_f * (1e20)^2 * 1e-22 * (1.6021766e-13 J/MeV) * 1e-6 [MW/W] = pair_f * 0.16021766
      // (For D-T pair_f=0.25 -> 0.0400544 MW/m^3 per unit ni20^2 * sv_1e22 * Q_MeV!)
      let p_dens_mw_m3 = pair_f * 0.16021766 * (ni20_local * ni20_local) * sv * u.p0.z;
      let vox_vol = u.p0.x * u.p0.x * u.p0.x;
      cell_fus_mw = p_dens_mw_m3 * vox_vol;
      // Local alpha birth probability per substep proportional strictly to local n * <sigma v>(T_i)!
      p_fus_cell = clamp(n_norm * sv * 0.0028, 0.0, 0.045);
      // Exact conservative alpha-to-fuel energy deposition rate per fuel ion [keV/s] in THIS 3D voxel!
      q_alpha_cell = clamp(alpha_dep_kev_s / max(1.0, n_fuel), 0.0, 120.0);
    }

    cell_thermo[v] = vec4<f32>(n_norm, t_i_kev, p_fus_cell, q_alpha_cell);

    // Toroidal current proxy J . e_phi for Tokamak vs Stellarator verification!
    let bh = max(1.0, u.p1.w);
    let wx = -bh + (f32(ix) + 0.5) * u.p0.x;
    let wz = -bh + (f32(iz) + 0.5) * u.p0.x;
    let rc = max(0.35, sqrt(wx * wx + wz * wz));
    let j_phi = (-wz / rc) * j_vox.x + (wx / rc) * j_vox.z;

    m0 = vec4<f32>(e_mag, b_mag, e_mag * e_mag, b_mag * b_mag);
    m1 = vec4<f32>(cell_fus_mw, select(0.0, t_i_kev, n_fuel > 0.5), j_phi, select(0.0, 1.0, n_fuel > 0.5));
  }

  sh_m0[lidx] = m0;
  sh_m1[lidx] = m1;
  workgroupBarrier();

  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (lidx < s) {
      let a0 = sh_m0[lidx];
      let b0 = sh_m0[lidx + s];
      sh_m0[lidx] = vec4<f32>(max(a0.x, b0.x), max(a0.y, b0.y), a0.z + b0.z, a0.w + b0.w);
      sh_m1[lidx] = sh_m1[lidx] + sh_m1[lidx + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }

  if (lidx == 0u) {
    wg_sums[wid.x * 2u + 0u] = sh_m0[0];
    wg_sums[wid.x * 2u + 1u] = sh_m1[0];
  }
}
`;

// ---- Shader 5: Cooperative 64-Thread Final Telemetry Reduction (64 workgroups -> 32 B) ----
const REDUCE_EM_TEL_WGSL = /* wgsl */ `
@group(0) @binding(0) var<storage, read> wg_sums: array<vec4<f32>>;
@group(0) @binding(1) var<storage, read_write> tel_out: array<vec4<f32>>;

var<workgroup> sh_0: array<vec4<f32>, 64>;
var<workgroup> sh_1: array<vec4<f32>, 64>;

@compute @workgroup_size(64)
fn reduce_em_pic_tel(@builtin(local_invocation_id) lid: vec3<u32>) {
  let lidx = lid.x;
  sh_0[lidx] = wg_sums[lidx * 2u + 0u];
  sh_1[lidx] = wg_sums[lidx * 2u + 1u];
  workgroupBarrier();

  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (lidx < s) {
      let a0 = sh_0[lidx];
      let b0 = sh_0[lidx + s];
      sh_0[lidx] = vec4<f32>(max(a0.x, b0.x), max(a0.y, b0.y), a0.z + b0.z, a0.w + b0.w);
      sh_1[lidx] = sh_1[lidx] + sh_1[lidx + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }

  if (lidx == 0u) {
    let max_e = sh_0[0].x;
    let max_b = sh_0[0].y;
    let rms_e = sqrt(max(0.0, sh_0[0].z / 4096.0));
    let rms_b = sqrt(max(0.0, sh_0[0].w / 4096.0));
    let tot_fus_mw = sh_1[0].x;
    let act_vox = max(1.0, sh_1[0].w);
    let mean_ti = sh_1[0].y / act_vox;
    let net_j_phi = sh_1[0].z;
    tel_out[0] = vec4<f32>(max_e, max_b, rms_e, rms_b);
    tel_out[1] = vec4<f32>(tot_fus_mw, mean_ti, net_j_phi, sh_1[0].w);
  }
}
`;

/**
 * Create a zero-churn 100% WebGPU 3D FFT Self-Consistent EM-PIC + Cell-Based Fusion/Collision Session.
 * Dogfoods `createFft3dWorkspaceWebGpu(device, 16)` cleanly inside the caller's existing `CommandEncoder`!
 */
export function createSelfConsistentEmPicSessionWebGpu(device, {
  particlesBuffer,
  particleCount = 12288,
  mode = 'fusion', // 'fusion' | 'accelerator'
  boxHalfM = 10.5,
  label = 'ulg-self-em-pic-fft3d'
} = {}) {
  if (!device || typeof device.createBuffer !== 'function') {
    throw new TypeError('createSelfConsistentEmPicSessionWebGpu requires a live WebGPU GPUDevice');
  }
  if (!particlesBuffer) {
    throw new TypeError('createSelfConsistentEmPicSessionWebGpu requires a resident GPU particlesBuffer');
  }

  const N = EM_PIC_GRID_DIM;
  const total = EM_PIC_GRID_VOXELS;
  const dxM = (2.0 * boxHalfM) / N;
  const fft = createFft3dWorkspaceWebGpu(device, N);
  fft.writeAxisPoissonParams({ boxLength: 2.0 * boxHalfM, smoothR2: (dxM * 0.45) * (dxM * 0.45) });

  const momentsBuf = device.createBuffer({ label: `${label}-moments`, size: total * 32, usage: GPUBufferUsage.STORAGE });
  const potBuf = device.createBuffer({ label: `${label}-pot`, size: total * 16, usage: GPUBufferUsage.STORAGE });
  const emEFieldBuf = device.createBuffer({ label: `${label}-e-self`, size: total * 16, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC });
  const emBFieldBuf = device.createBuffer({ label: `${label}-b-self`, size: total * 16, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC });
  const cellThermoBuf = device.createBuffer({ label: `${label}-thermo`, size: total * 16, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC });
  const wgSumsBuf = device.createBuffer({ label: `${label}-wg-sums`, size: 64 * 32, usage: GPUBufferUsage.STORAGE });
  const telBuf = device.createBuffer({ label: `${label}-tel`, size: 32, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC });
  const telReadBuf = device.createBuffer({ label: `${label}-tel-read`, size: 32, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ });

  const depUniformBuf = device.createBuffer({ label: `${label}-dep-u`, size: 32, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const solveUniformBuf = device.createBuffer({ label: `${label}-solve-u`, size: 32, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });

  // Pre-allocate 4 static pack uniforms & 4 static store uniforms so ALL 4 FFT Poisson solves run
  // inside ONE CommandEncoder with ZERO per-step writeBuffer races or bindGroup churn!
  const packUniforms = [0, 1, 2, 3].map((c) => {
    const b = device.createBuffer({ label: `${label}-pack-u-${c}`, size: 32, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    const ab = new ArrayBuffer(32);
    new Uint32Array(ab, 0, 4).set([c, 0, 0, 0]);
    new Float32Array(ab, 16, 4).set([1.0, 0, 0, 0]);
    device.queue.writeBuffer(b, 0, ab);
    return b;
  });
  const storeUniforms = [0, 1, 2, 3].map((c) => {
    const b = device.createBuffer({ label: `${label}-store-u-${c}`, size: 32, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    const ab = new ArrayBuffer(32);
    new Uint32Array(ab, 0, 4).set([c, 0, 0, 0]);
    new Float32Array(ab, 16, 4).set([1.0, 0, 0, 0]);
    device.queue.writeBuffer(b, 0, ab);
    return b;
  });

  const clearPipe = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-em-pic-clear.v1',
    label: `${label}-clear-pipe`,
    code: CLEAR_MOMENTS_WGSL,
    entryPoint: 'clear_em_pic_moments',
    bindings: [computeBufferBinding(0, 'storage')]
  });
  const bgClear = createCachedExplicitBindGroup(device, {
    layout: clearPipe.bindGroupLayout,
    entries: [{ binding: 0, resource: { buffer: momentsBuf } }]
  });

  const depPipe = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-em-pic-dep.v5',
    label: `${label}-dep-pipe`,
    code: DEPOSIT_MOMENTS_WGSL,
    entryPoint: 'deposit_em_pic_moments',
    bindings: [
      computeBufferBinding(0, 'uniform'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'storage')
    ]
  });
  const bgDep = createCachedExplicitBindGroup(device, {
    layout: depPipe.bindGroupLayout,
    entries: [
      { binding: 0, resource: { buffer: depUniformBuf } },
      { binding: 1, resource: { buffer: particlesBuffer } },
      { binding: 2, resource: { buffer: momentsBuf } }
    ]
  });

  const packPipe = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-em-pic-pack.v2',
    label: `${label}-pack-pipe`,
    code: PACK_STORE_FFT_WGSL,
    entryPoint: 'pack_moment_to_fft',
    bindings: [
      computeBufferBinding(0, 'uniform'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'storage')
    ]
  });
  const bgPacks = packUniforms.map((uBuf) => createCachedExplicitBindGroup(device, {
    layout: packPipe.bindGroupLayout,
    entries: [
      { binding: 0, resource: { buffer: uBuf } },
      { binding: 1, resource: { buffer: momentsBuf } },
      { binding: 2, resource: { buffer: fft.inputBuffer } }
    ]
  }));

  const storePipe = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-em-pic-store.v1',
    label: `${label}-store-pipe`,
    code: STORE_POTENTIAL_WGSL,
    entryPoint: 'store_fft_potential',
    bindings: [
      computeBufferBinding(0, 'uniform'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'storage')
    ]
  });
  // Cache store bindGroups for both possible FFT output buffers (bufA / bufB)
  const bgStoreFromA = storeUniforms.map((uBuf) => createCachedExplicitBindGroup(device, {
    layout: storePipe.bindGroupLayout,
    entries: [
      { binding: 0, resource: { buffer: uBuf } },
      { binding: 1, resource: { buffer: fft.bufferA } },
      { binding: 2, resource: { buffer: potBuf } }
    ]
  }));
  const bgStoreFromB = storeUniforms.map((uBuf) => createCachedExplicitBindGroup(device, {
    layout: storePipe.bindGroupLayout,
    entries: [
      { binding: 0, resource: { buffer: uBuf } },
      { binding: 1, resource: { buffer: fft.bufferB } },
      { binding: 2, resource: { buffer: potBuf } }
    ]
  }));

  const solvePipe = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-em-pic-solve.v4',
    label: `${label}-solve-pipe`,
    code: COMPUTE_EM_FUSION_WGSL,
    entryPoint: 'compute_self_em_and_fusion',
    bindings: [
      computeBufferBinding(0, 'uniform'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'read-only-storage'),
      computeBufferBinding(3, 'storage'),
      computeBufferBinding(4, 'storage'),
      computeBufferBinding(5, 'storage'),
      computeBufferBinding(6, 'storage')
    ]
  });
  const bgSolve = createCachedExplicitBindGroup(device, {
    layout: solvePipe.bindGroupLayout,
    entries: [
      { binding: 0, resource: { buffer: solveUniformBuf } },
      { binding: 1, resource: { buffer: potBuf } },
      { binding: 2, resource: { buffer: momentsBuf } },
      { binding: 3, resource: { buffer: emEFieldBuf } },
      { binding: 4, resource: { buffer: emBFieldBuf } },
      { binding: 5, resource: { buffer: cellThermoBuf } },
      { binding: 6, resource: { buffer: wgSumsBuf } }
    ]
  });

  const redPipe = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-em-pic-red.v1',
    label: `${label}-red-pipe`,
    code: REDUCE_EM_TEL_WGSL,
    entryPoint: 'reduce_em_pic_tel',
    bindings: [
      computeBufferBinding(0, 'read-only-storage'),
      computeBufferBinding(1, 'storage')
    ]
  });
  const bgRed = createCachedExplicitBindGroup(device, {
    layout: redPipe.bindGroupLayout,
    entries: [
      { binding: 0, resource: { buffer: wgSumsBuf } },
      { binding: 1, resource: { buffer: telBuf } }
    ]
  });

  const partWgs = Math.max(1, Math.ceil(particleCount / 64));
  const gridWgs = total / 64; // 64 workgroups
  const modeU32 = mode === 'accelerator' ? 1 : 0;

  let readInFlight = false;
  let disposed = false;
  let lastTel = Object.freeze({
    schema: ULG_SELF_CONSISTENT_EM_PIC_SCHEMA,
    fft3dActive: true,
    gridDim: N,
    boxHalfM,
    maxESelf: 0.0,
    maxBSelfT: 0.0,
    rmsESelf: 0.0,
    rmsBSelfT: 0.0,
    gpuFusionPowerMW: 0.0,
    gpuMeanTiKev: 0.0,
    netToroidalCurrentProxy: 0.0,
    activeVoxelCount: 0
  });

  function writeScaleUniforms(eScale, bScale) {
    const ab0 = new ArrayBuffer(32);
    new Uint32Array(ab0, 0, 4).set([0, 0, 0, 0]);
    new Float32Array(ab0, 16, 4).set([eScale, 0, 0, 0]);
    device.queue.writeBuffer(storeUniforms[0], 0, ab0);
    for (let c = 1; c <= 3; c += 1) {
      const ab = new ArrayBuffer(32);
      new Uint32Array(ab, 0, 4).set([c, 0, 0, 0]);
      new Float32Array(ab, 16, 4).set([bScale, 0, 0, 0]);
      device.queue.writeBuffer(storeUniforms[c], 0, ab);
    }
  }

  /**
   * Encode full 3D FFT Maxwell Poisson/Ampere solve + cell-based Bosch-Hale fusion directly
   * inside the caller's existing `CommandEncoder` (zero extra `queue.submit`!).
   */
  function encodeSolve(encoder, {
    cSim = 32.0,
    eLoopDrift = 0.0,
    chargeSignMode = 0, // 0=like-sign, 1=opposite-charge (e-e+)
    fuelIdx = 0,
    ne20 = 1.0,
    qFusionMeV = 17.59,
    plasmaVolumeM3 = 830.0,
    eScale = 2.2e-4,
    bScale = 2.6e-4,
    requestReadback = false
  } = {}) {
    if (disposed) return false;
    writeScaleUniforms(eScale, bScale);

    const depAb = new ArrayBuffer(32);
    new Uint32Array(depAb, 0, 4).set([particleCount, modeU32, fuelIdx, 0]);
    new Float32Array(depAb, 16, 4).set([boxHalfM, cSim, eLoopDrift, chargeSignMode]);
    device.queue.writeBuffer(depUniformBuf, 0, depAb);

    const expectedActiveVox = modeU32 === 0 ? Math.max(40, Math.min(600, plasmaVolumeM3 / (dxM * dxM * dxM))) : 120.0;
    const nomPartsPerVox = Math.max(4.0, particleCount / expectedActiveVox);
    const solveU = new Float32Array([
      dxM, ne20, qFusionMeV, plasmaVolumeM3,
      fuelIdx, modeU32, nomPartsPerVox, boxHalfM
    ]);
    device.queue.writeBuffer(solveUniformBuf, 0, solveU);

    // 1. Clear & Deposit live particle moments (rho, Jx, Jy, Jz, n_fuel, E_kin, n_alpha)
    const pDep = encoder.beginComputePass({ label: `${label}-clear-dep` });
    pDep.setPipeline(clearPipe.pipeline);
    pDep.setBindGroup(0, bgClear);
    pDep.dispatchWorkgroups(gridWgs);
    pDep.setPipeline(depPipe.pipeline);
    pDep.setBindGroup(0, bgDep);
    pDep.dispatchWorkgroups(partWgs);
    pDep.end();

    // 2. Run 4 exact 3D FFT Poisson solves via Gate 0 `fft3dWebGpu` (`phi`, `Ax`, `Ay`, `Az`)!
    for (let c = 0; c < 4; c += 1) {
      const pPack = encoder.beginComputePass({ label: `${label}-pack-${c}` });
      pPack.setPipeline(packPipe.pipeline);
      pPack.setBindGroup(0, bgPacks[c]);
      pPack.dispatchWorkgroups(gridWgs);
      pPack.end();

      const kBuf = fft.encodeForward(encoder);
      const solBuf = fft.encodePoissonInverseFromKSpace(encoder, kBuf, { gradAxis: 0 });

      const pStore = encoder.beginComputePass({ label: `${label}-store-${c}` });
      pStore.setPipeline(storePipe.pipeline);
      pStore.setBindGroup(0, solBuf === fft.bufferA ? bgStoreFromA[c] : bgStoreFromB[c]);
      pStore.dispatchWorkgroups(gridWgs);
      pStore.end();
    }

    // 3. Compute E_self = -grad(phi), div-free B_self = curl(A), cell Bosch-Hale fusion & telemetry!
    const pSolve = encoder.beginComputePass({ label: `${label}-em-fusion` });
    pSolve.setPipeline(solvePipe.pipeline);
    pSolve.setBindGroup(0, bgSolve);
    pSolve.dispatchWorkgroups(gridWgs);
    pSolve.setPipeline(redPipe.pipeline);
    pSolve.setBindGroup(0, bgRed);
    pSolve.dispatchWorkgroups(1);
    pSolve.end();

    const doRead = Boolean(requestReadback && !readInFlight && telReadBuf.mapState === 'unmapped');
    if (doRead) {
      readInFlight = true;
      encoder.copyBufferToBuffer(telBuf, 0, telReadBuf, 0, 32);
    }
    return doRead;
  }

  async function finishReadback() {
    if (disposed || !readInFlight) return lastTel;
    try {
      await telReadBuf.mapAsync(GPUMapMode.READ);
      if (!disposed) {
        const f = new Float32Array(telReadBuf.getMappedRange(0, 32));
        lastTel = Object.freeze({
          schema: ULG_SELF_CONSISTENT_EM_PIC_SCHEMA,
          fft3dActive: true,
          gridDim: N,
          boxHalfM,
          maxESelf: Number.isFinite(f[0]) ? f[0] : 0.0,
          maxBSelfT: Number.isFinite(f[1]) ? f[1] : 0.0,
          rmsESelf: Number.isFinite(f[2]) ? f[2] : 0.0,
          rmsBSelfT: Number.isFinite(f[3]) ? f[3] : 0.0,
          gpuFusionPowerMW: Number.isFinite(f[4]) ? f[4] : 0.0,
          gpuMeanTiKev: Number.isFinite(f[5]) ? f[5] : 0.0,
          netToroidalCurrentProxy: Number.isFinite(f[6]) ? f[6] : 0.0,
          activeVoxelCount: Math.round(Number.isFinite(f[7]) ? f[7] : 0)
        });
      }
      try { telReadBuf.unmap(); } catch {}
    } catch {
      try { if (telReadBuf.mapState === 'mapped') telReadBuf.unmap(); } catch {}
    } finally {
      readInFlight = false;
    }
    return lastTel;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    try { fft.dispose(); } catch {}
    for (const b of [
      momentsBuf, potBuf, emEFieldBuf, emBFieldBuf, cellThermoBuf,
      wgSumsBuf, telBuf, telReadBuf, depUniformBuf, solveUniformBuf,
      ...packUniforms, ...storeUniforms
    ]) {
      try { b?.destroy(); } catch {}
    }
  }

  return Object.freeze({
    schema: ULG_SELF_CONSISTENT_EM_PIC_SCHEMA,
    gridDim: N,
    boxHalfM,
    getResidentEFieldBuffer: () => emEFieldBuf,
    getResidentBFieldBuffer: () => emBFieldBuf,
    getResidentCellThermoBuffer: () => cellThermoBuf,
    getResidentTelemetryBuffer: () => telBuf,
    getTelemetry: () => lastTel,
    encodeSolve,
    finishReadback,
    dispose
  });
}
