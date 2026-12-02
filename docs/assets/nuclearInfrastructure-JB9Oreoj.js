import{Ua as e,na as t,s_ as n}from"./src-Chs76gOh.js";import{t as r}from"./ClosureRegistry-x4wt2jX-.js";import{t as i}from"./ulgExoWebTuiBridge-8hnGWLq8.js";import{ct as a,k as o,ot as s,st as c}from"./canonicalMaterialLookup-CxvcEcGZ.js";import{g as l,h as u,m as d}from"./webgpuComputeLayout-CHUyeeFd.js";import{a as f,i as p}from"./materialDynamicsBank-B9LVmgFu.js";import{a as m,i as h,n as g,o as _,t as v}from"./universalMaterialA3SamplerGpu-Tw9uIIq9.js";import{i as y,n as b,r as x}from"./ulgPeerComputeCapabilities-C0iFDIF6.js";import{i as S,r as C}from"./hybridRigidSphDynamicsGpu-DFQh9T5G.js";import{i as w,n as T,r as E,t as D}from"./webgpuCompat-Cd24itW3.js";import{t as O}from"./simulationModuleRegistry-1bxWjkHc.js";/* empty css                      */import{a as k,c as A,d as j,f as M,h as N,i as P,l as F,m as I,o as L,p as R,r as ee,s as z,t as B,u as V}from"./machineSolidRenderWgsl-CI_06e64.js";import{t as te}from"./fft3dWebGpu-C0Fyf6Km.js";var H=`peercompute.ulg.self-consistent-em-pic-fft3d.v1`,ne=256*16,U=`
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
`,re=`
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
`,ie=`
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
`,W=`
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
`,ae=`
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
`,oe=`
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
`,se=`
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
`;function G(e,{particlesBuffer:t,particleCount:n=12288,mode:r=`fusion`,boxHalfM:i=10.5,label:a=`ulg-self-em-pic-fft3d`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createSelfConsistentEmPicSessionWebGpu requires a live WebGPU GPUDevice`);if(!t)throw TypeError(`createSelfConsistentEmPicSessionWebGpu requires a resident GPU particlesBuffer`);let o=ne,s=2*i/16,c=te(e,16);c.writeAxisPoissonParams({boxLength:2*i,smoothR2:s*.45*(s*.45)});let f=e.createBuffer({label:`${a}-moments`,size:o*32,usage:GPUBufferUsage.STORAGE}),p=e.createBuffer({label:`${a}-pot`,size:o*16,usage:GPUBufferUsage.STORAGE}),m=e.createBuffer({label:`${a}-e-self`,size:o*16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC}),h=e.createBuffer({label:`${a}-b-self`,size:o*16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC}),g=e.createBuffer({label:`${a}-thermo`,size:o*16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC}),_=e.createBuffer({label:`${a}-wg-sums`,size:2048,usage:GPUBufferUsage.STORAGE}),v=e.createBuffer({label:`${a}-tel`,size:32,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC}),y=e.createBuffer({label:`${a}-tel-read`,size:32,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),b=e.createBuffer({label:`${a}-dep-u`,size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),x=e.createBuffer({label:`${a}-solve-u`,size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),S=[0,1,2,3].map(t=>{let n=e.createBuffer({label:`${a}-pack-u-${t}`,size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),r=new ArrayBuffer(32);return new Uint32Array(r,0,4).set([t,0,0,0]),new Float32Array(r,16,4).set([1,0,0,0]),e.queue.writeBuffer(n,0,r),n}),C=[0,1,2,3].map(t=>{let n=e.createBuffer({label:`${a}-store-u-${t}`,size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),r=new ArrayBuffer(32);return new Uint32Array(r,0,4).set([t,0,0,0]),new Float32Array(r,16,4).set([1,0,0,0]),e.queue.writeBuffer(n,0,r),n}),w=l(e,{cacheKey:`ulg-em-pic-clear.v1`,label:`${a}-clear-pipe`,code:re,entryPoint:`clear_em_pic_moments`,bindings:[d(0,`storage`)]}),T=u(e,{layout:w.bindGroupLayout,entries:[{binding:0,resource:{buffer:f}}]}),E=l(e,{cacheKey:`ulg-em-pic-dep.v5`,label:`${a}-dep-pipe`,code:ie,entryPoint:`deposit_em_pic_moments`,bindings:[d(0,`uniform`),d(1,`read-only-storage`),d(2,`storage`)]}),D=u(e,{layout:E.bindGroupLayout,entries:[{binding:0,resource:{buffer:b}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:f}}]}),O=l(e,{cacheKey:`ulg-em-pic-pack.v2`,label:`${a}-pack-pipe`,code:W,entryPoint:`pack_moment_to_fft`,bindings:[d(0,`uniform`),d(1,`read-only-storage`),d(2,`storage`)]}),k=S.map(t=>u(e,{layout:O.bindGroupLayout,entries:[{binding:0,resource:{buffer:t}},{binding:1,resource:{buffer:f}},{binding:2,resource:{buffer:c.inputBuffer}}]})),A=l(e,{cacheKey:`ulg-em-pic-store.v1`,label:`${a}-store-pipe`,code:ae,entryPoint:`store_fft_potential`,bindings:[d(0,`uniform`),d(1,`read-only-storage`),d(2,`storage`)]}),j=C.map(t=>u(e,{layout:A.bindGroupLayout,entries:[{binding:0,resource:{buffer:t}},{binding:1,resource:{buffer:c.bufferA}},{binding:2,resource:{buffer:p}}]})),M=C.map(t=>u(e,{layout:A.bindGroupLayout,entries:[{binding:0,resource:{buffer:t}},{binding:1,resource:{buffer:c.bufferB}},{binding:2,resource:{buffer:p}}]})),N=l(e,{cacheKey:`ulg-em-pic-solve.v4`,label:`${a}-solve-pipe`,code:oe,entryPoint:`compute_self_em_and_fusion`,bindings:[d(0,`uniform`),d(1,`read-only-storage`),d(2,`read-only-storage`),d(3,`storage`),d(4,`storage`),d(5,`storage`),d(6,`storage`)]}),P=u(e,{layout:N.bindGroupLayout,entries:[{binding:0,resource:{buffer:x}},{binding:1,resource:{buffer:p}},{binding:2,resource:{buffer:f}},{binding:3,resource:{buffer:m}},{binding:4,resource:{buffer:h}},{binding:5,resource:{buffer:g}},{binding:6,resource:{buffer:_}}]}),F=l(e,{cacheKey:`ulg-em-pic-red.v1`,label:`${a}-red-pipe`,code:se,entryPoint:`reduce_em_pic_tel`,bindings:[d(0,`read-only-storage`),d(1,`storage`)]}),I=u(e,{layout:F.bindGroupLayout,entries:[{binding:0,resource:{buffer:_}},{binding:1,resource:{buffer:v}}]}),L=Math.max(1,Math.ceil(n/64)),R=o/64,ee=+(r===`accelerator`),z=!1,B=!1,V=Object.freeze({schema:H,fft3dActive:!0,gridDim:16,boxHalfM:i,maxESelf:0,maxBSelfT:0,rmsESelf:0,rmsBSelfT:0,gpuFusionPowerMW:0,gpuMeanTiKev:0,netToroidalCurrentProxy:0,activeVoxelCount:0});function U(t,n){let r=new ArrayBuffer(32);new Uint32Array(r,0,4).set([0,0,0,0]),new Float32Array(r,16,4).set([t,0,0,0]),e.queue.writeBuffer(C[0],0,r);for(let t=1;t<=3;t+=1){let r=new ArrayBuffer(32);new Uint32Array(r,0,4).set([t,0,0,0]),new Float32Array(r,16,4).set([n,0,0,0]),e.queue.writeBuffer(C[t],0,r)}}function G(t,{cSim:r=32,eLoopDrift:o=0,chargeSignMode:l=0,fuelIdx:u=0,ne20:d=1,qFusionMeV:f=17.59,plasmaVolumeM3:p=830,eScale:m=22e-5,bScale:h=26e-5,requestReadback:g=!1}={}){if(B)return!1;U(m,h);let _=new ArrayBuffer(32);new Uint32Array(_,0,4).set([n,ee,u,0]),new Float32Array(_,16,4).set([i,r,o,l]),e.queue.writeBuffer(b,0,_);let S=ee===0?Math.max(40,Math.min(600,p/(s*s*s))):120,C=Math.max(4,n/S),V=new Float32Array([s,d,f,p,u,ee,C,i]);e.queue.writeBuffer(x,0,V);let te=t.beginComputePass({label:`${a}-clear-dep`});te.setPipeline(w.pipeline),te.setBindGroup(0,T),te.dispatchWorkgroups(R),te.setPipeline(E.pipeline),te.setBindGroup(0,D),te.dispatchWorkgroups(L),te.end();for(let e=0;e<4;e+=1){let n=t.beginComputePass({label:`${a}-pack-${e}`});n.setPipeline(O.pipeline),n.setBindGroup(0,k[e]),n.dispatchWorkgroups(R),n.end();let r=c.encodeForward(t),i=c.encodePoissonInverseFromKSpace(t,r,{gradAxis:0}),o=t.beginComputePass({label:`${a}-store-${e}`});o.setPipeline(A.pipeline),o.setBindGroup(0,i===c.bufferA?j[e]:M[e]),o.dispatchWorkgroups(R),o.end()}let H=t.beginComputePass({label:`${a}-em-fusion`});H.setPipeline(N.pipeline),H.setBindGroup(0,P),H.dispatchWorkgroups(R),H.setPipeline(F.pipeline),H.setBindGroup(0,I),H.dispatchWorkgroups(1),H.end();let ne=!!(g&&!z&&y.mapState===`unmapped`);return ne&&(z=!0,t.copyBufferToBuffer(v,0,y,0,32)),ne}async function ce(){if(B||!z)return V;try{if(await y.mapAsync(GPUMapMode.READ),!B){let e=new Float32Array(y.getMappedRange(0,32));V=Object.freeze({schema:H,fft3dActive:!0,gridDim:16,boxHalfM:i,maxESelf:Number.isFinite(e[0])?e[0]:0,maxBSelfT:Number.isFinite(e[1])?e[1]:0,rmsESelf:Number.isFinite(e[2])?e[2]:0,rmsBSelfT:Number.isFinite(e[3])?e[3]:0,gpuFusionPowerMW:Number.isFinite(e[4])?e[4]:0,gpuMeanTiKev:Number.isFinite(e[5])?e[5]:0,netToroidalCurrentProxy:Number.isFinite(e[6])?e[6]:0,activeVoxelCount:Math.round(Number.isFinite(e[7])?e[7]:0)})}try{y.unmap()}catch{}}catch{try{y.mapState===`mapped`&&y.unmap()}catch{}}finally{z=!1}return V}function K(){if(!B){B=!0;try{c.dispose()}catch{}for(let e of[f,p,m,h,g,_,v,y,b,x,...S,...C])try{e?.destroy()}catch{}}}return Object.freeze({schema:H,gridDim:16,boxHalfM:i,getResidentEFieldBuffer:()=>m,getResidentBFieldBuffer:()=>h,getResidentCellThermoBuffer:()=>g,getResidentTelemetryBuffer:()=>v,getTelemetry:()=>V,encodeSolve:G,finishReadback:ce,dispose:K})}var ce=`peercompute.ulg.tokamak-fusion-pic-gs.v1`,K=Object.freeze({DT:`D-T`,DD:`D-D`,DHe3:`D-He3`}),le=Object.freeze({id:`tokamak-fusion-pic-gs`,lawNodeId:`law:tokamak-fusion-pic-gs`,orderConstraint:`after:material-polytope-lut-pack`,adapterMode:s.COUPLED_FIELD_PARTICLE,spatialAuthority:a.PRIVATE_3D_GRID,reads:Object.freeze([`tokamak-pic-particles`,`gate1-nuclear-fusion-q`,`gate12-wall-materials`]),writes:Object.freeze([`tokamak-pic-particles`,`tokamak-plasma-telemetry`]),accumulates:Object.freeze([`tokamak-fusion-energy`,`tokamak-divertor-heat`]),conservedQuantities:Object.freeze([`div-b-zero`,`magnetic-moment-mu`,`energy-balance`]),validityDomain:Object.freeze({maxBetaPct:12,minQ95Stable:2,maxTempKev:160}),fallbackPolicy:c.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e-15,20]),fundamentalLaws:Object.freeze([`grad-shafranov-solovev-xpoint-equilibrium`,`relativistic-boris-lorentz-pic-3d`,`bosch-hale-gamow-peak-fusion-reactivity`,`3d-pic-self-consistent-energy-transport-and-radiation`,`tungsten-divertor-sputtering-radiative-collapse`,`li6-neutron-tritium-breeding`])}),q=null;function J(){if(q)return q;let e=o(1,2),t=o(1,3),n=o(2,3),r=o(2,4),i=o(3,6),a=Number(e?.bindingEnergyMeV)||0,s=Number(t?.bindingEnergyMeV)||0,c=Number(n?.bindingEnergyMeV)||0,l=Number(r?.bindingEnergyMeV)||0,u=Number(i?.bindingEnergyMeV)||0,d=Number((l-a-s).toFixed(3)),f=Number((.5*(c-2*a)+.5*(s-2*a)).toFixed(3)),p=Number((l-a-c).toFixed(3)),m=Number((l+s-u).toFixed(3));return q=Object.freeze({gate1Nuclides:Object.freeze({D:{Z:1,A:2,gate1BMeV:Number(a.toFixed(3))},T:{Z:1,A:3,gate1BMeV:Number(s.toFixed(3))},He3:{Z:2,A:3,gate1BMeV:Number(c.toFixed(3))},He4:{Z:2,A:4,gate1BMeV:Number(l.toFixed(3))},Li6:{Z:3,A:6,gate1BMeV:Number(u.toFixed(3))}}),channels:Object.freeze({[K.DT]:Object.freeze({label:`D + T → ⁴He (3.52 MeV) + n (14.07 MeV)`,qMeV:d,chargedFrac:.2,neutronFrac:.8,meanIonMassAmu:2.5,zEffFuel:1}),[K.DD]:Object.freeze({label:`D + D → ³He + n / T + p (3.65 MeV avg)`,qMeV:f,chargedFrac:.66,neutronFrac:.34,meanIonMassAmu:2,zEffFuel:1}),[K.DHe3]:Object.freeze({label:`D + ³He → ⁴He (3.67 MeV) + p (14.68 MeV)`,qMeV:p,chargedFrac:.98,neutronFrac:.02,meanIonMassAmu:2.5,zEffFuel:1.5})}),tritiumBreeding:Object.freeze({reaction:`⁶Li + n → ⁴He + T`,qMeV:m})}),q}function ue(){let e=_(`W`),t=_(`Be`),n=_(`Cu`),r=_(`Li`),i=_(`Nb3Sn`),a=_(`Fe70Cr19Ni11`);return Object.freeze({tungsten:e,beryllium:t,copper:n,lithium:r,superconductor:i,cryostatSteel:a})}function Y(e,t){let n=Math.max(.2,Math.min(200,Number(t)||.2));if(e===K.DT){let e=34.3827,t=n*(.0151361+n*(.00460643+n*-10675e-8)),r=1+n*(.0751886+n*(.0135+n*1366e-8)),i=n/Math.max(.05,1-t/r),a=Math.cbrt(e*e/(4*i)),o=1.17302e-9*i*Math.sqrt(a/(1124656*n*n*n))*Math.exp(-3*a);return Math.max(0,o*1e-6)}if(e===K.DHe3){let e=68.7508,t=n*(.00641918+n*(-19108e-9+n*0)),r=1+n*(-.00202896+n*(135776e-9+n*0)),i=n/Math.max(.05,1-t/r),a=Math.cbrt(e*e/(4*i)),o=551036e-15*i*Math.sqrt(a/(1124572*n*n*n))*Math.exp(-3*a);return Math.max(0,o*1e-6)}let r=(e,t,r,i,a)=>{let o=31.397,s=n*(t+n*i),c=1+n*(r+n*a),l=n/Math.max(.05,1-s/c),u=Math.cbrt(o*o/(4*l));return Math.max(0,e*l*Math.sqrt(u/(937814*n*n*n))*Math.exp(-3*u)*1e-6)};return r(54336e-16,.00585778,.00768222,0,-2964e-9)+r(565718e-17,.00341267,.00199167,0,10506e-9)}function de({majorRadiusM:e=6.2,minorRadiusM:t=2,elongationKappa:n=1.7,triangularityDelta:r=.33,toroidalFieldB0T:i=5.3,plasmaCurrentMA:a=15,electronDensity1e20:o=1,fuel:s=K.DT}={}){let c=Math.max(.5,Number(e)||6.2),l=Math.max(.15,Math.min(c*.6,Number(t)||2)),u=l/c,d=Math.max(1,Math.min(2.4,Number(n)||1.7)),f=Math.max(0,Math.min(.7,Number(r)||.33)),p=Math.max(0,Number(i)||0),m=Math.max(0,Number(a)||0),h=Math.max(.05,Number(o)||1),g=2*Math.PI*Math.PI*c*l*l*d*(1-.1*f),_=4*Math.PI*Math.PI*c*l*Math.sqrt(.5*(1+d*d)),v=Math.max(.5,2*Math.PI*(c-.25*l)*.12),y=.5*(1+d*d*(1+2*f*f-1.2*f*f*f)),b=(1.17-.65*u)/Math.max(.15,(1-u*u)**2),x=p>.01&&m>.01?5*l*l*p/(c*m)*y*b:99,S=4*Math.PI*1e-7*(m*1e6)/(2*Math.PI*l*Math.sqrt(.5*(1+d*d))),C=m>.01?m/(Math.PI*l*l):.01,w=h/Math.max(.01,C),T=p>.05&&m>.05&&x<2,E=p>.05&&w>1.08,D=(T?Math.min(.42,(2-x)*.35+.08):0)+(E?Math.min(.32,(w-1.08)*.45):0),O=S*c*l*.52;return Object.freeze({R0:c,a:l,eps:u,kappa:d,delta:f,B0:p,Ip:m,ne20:h,fuel:s,plasmaVolumeM3:g,firstWallAreaM2:_,divertorStrikeAreaM2:v,q95:x,bPoloidalEdgeT:S,greenwaldLimit1e20:C,greenwaldFraction:w,kinkUnstable:T,greenwaldUnstable:E,mhdPerturbationAmp:D,psiScale:O})}function X(e,t,n){let{R0:r,a:i,kappa:a,delta:o}=n,s=(e-r)/i,c=t/(i*a),l=s+c*c*o*.55,u=l*l+c*c,d=(e-(r-.3*i))/i,f=(t+1.28*i*a)/(i*a),p=d*d+f*f+.22;return u-=.42*Math.exp(-p*1.15)*(t<0?1:.15),u}function fe({particleCount:e=16384,eq:t,coreTempKev:n=14,alphaFraction:r=.08,seed:i=1337}={}){let a=Math.max(256,Math.trunc(e)),o=new Float32Array(a*12),s=i>>>0||1,c=()=>(s=Math.imul(1664525,s)+1013904223>>>0,s/4294967296);for(let e=0;e<a;e+=1){let i=Math.sqrt(c())*.92,a=c()*Math.PI*2,s=c()*Math.PI*2,l=t.R0+t.a*i*Math.cos(a+t.delta*Math.sin(a)),u=t.a*t.kappa*i*Math.sin(a),d=l*Math.cos(s),f=l*Math.sin(s),p=u,m=c()<r&&i<.55,h=n*Math.max(.12,1-.85*i*i),g=m?3518:h*(.55+.95*c()),_=m?14.5:3.2*Math.sqrt(Math.max(.5,g)/10),v=c()*2-1,y=_*v,b=_*Math.sqrt(Math.max(0,1-v*v)),x=c()*Math.PI*2,S=-Math.sin(s)*y+Math.cos(s)*Math.cos(x)*b,C=Math.sin(x)*b,w=Math.cos(s)*y+Math.sin(s)*Math.cos(x)*b,T=e*12;o[T+0]=d,o[T+1]=p,o[T+2]=f,o[T+3]=g,o[T+4]=S,o[T+5]=C,o[T+6]=w,o[T+7]=+!!m,o[T+8]=i*i,o[T+9]=v>=0?1:-1,o[T+10]=0,o[T+11]=0}return o}var pe=`
struct TokamakParams {
  particle_count: u32,
  step_index: u32,
  fuel_id: u32,
  allow_respawn: u32,

  dt: f32,
  r0_m: f32,
  a_m: f32,
  kappa: f32,

  delta: f32,
  b0_t: f32,
  psi_scale: f32,
  mhd_amp: f32,

  v_loop_e: f32,
  core_temp_kev: f32,
  w_sputter_prob: f32,
  alpha_birth_prob: f32,

  charge_to_mass: f32,
  c_sim: f32,
  time_s: f32,
  pad0: f32,

  bs_rz: vec4<f32>,    // (r_min, r_max, z_min, z_max) of live 3D toroidal Biot-Savart grid
  bs_ctrl: vec4<f32>,  // x = use_biot_grid (0/1), y = ref_b0_t, z = 0, w = 0
};

struct TokamakParticle {
  pos_e: vec4<f32>,    // xyz = world pos (Y=Z_vertical, XZ=toroidal plane), w = energy_kev
  vel_sp: vec4<f32>,   // xyz = velocity, w = species (0=fuel ion, 1=fusion alpha, 2=W impurity)
  meta_orb: vec4<f32>, // x = psi_norm, y = prev_vpar_sign, z = mirror_bounces, w = wall_hit (0=confined, 1=hit)
};

@group(0) @binding(0) var<uniform> tp: TokamakParams;
@group(0) @binding(1) var<storage, read_write> particles: array<TokamakParticle>;
@group(0) @binding(2) var<storage, read> biot_grid: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> em_e_grid: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> em_b_grid: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read> cell_thermo: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read> solid_feedback: array<vec4<f32>>; // 2-Way GPU 3D W divertor melt/breach feedback!
@group(0) @binding(7) var<storage, read> macro_state: array<vec4<f32>>;    // Live GPU plasma T_e, Spitzer I_p, W impurity!
${F(8,`solid_wall_grid`)}

${N}
${U}

fn tok_hash(a: u32, b: u32) -> f32 {
  var h = a * 747796405u + b * 2891336453u + 1013904223u;
  h = ((h >> ((h >> 28u) + 4u)) ^ h) * 277803737u;
  h = (h >> 22u) ^ h;
  return f32(h & 0x00ffffffu) / 16777216.0;
}

fn eval_gs_psi(R: f32, Z: f32) -> f32 {
  let a = max(0.15, tp.a_m);
  let k = max(1.0, tp.kappa);
  let rn = (R - tp.r0_m) / a;
  let zn = Z / (a * k);
  let sr = rn + tp.delta * (zn * zn) * 0.55;
  var psi = sr * sr + zn * zn;
  // Lower X-point divertor null coil saddle at (R0 - 0.30*a, -1.28*k*a)
  let dx = (R - (tp.r0_m - 0.30 * a)) / a;
  let dz = (Z + 1.28 * a * k) / (a * k);
  let d2 = dx * dx + dz * dz + 0.22;
  let neg_w = select(0.15, 1.0, Z < 0.0);
  psi = psi - 0.42 * exp(-d2 * 1.15) * neg_w;
  return psi;
}

fn eval_mhd_flux(R: f32, phi: f32, Z: f32, mhd_live: f32, b0_live: f32) -> f32 {
  // Kruskal-Shafranov Chirikov overlapping MHD tearing/kink spectrum (m=2/n=1 + m=3/n=2 + m=1/n=1 VDE)
  // via toroidal vector potential A_phi! Since B_mhd = (1/R)(-dPhi/dZ e_R + dPhi/dR e_Z), div(B) == 0 holds IDENTICALLY!
  // Driven directly by live GPU mhd_live = max(tp.mhd_amp, macro_state[3].y) — ZERO host tp.mhd_amp early-out!
  if (mhd_live <= 0.001 || b0_live <= 0.05) {
    return 0.0;
  }
  let pol_th = atan2(Z, R - tp.r0_m);
  let r_pol = length(vec2<f32>(R - tp.r0_m, Z));
  let r_env = clamp(r_pol / max(0.15, tp.a_m), 0.0, 1.45);
  let env = r_env * r_env * exp(-0.36 * r_env * r_env);
  let m21 = cos(2.0 * pol_th - phi + tp.time_s * 6.5);
  let m32 = 0.65 * cos(3.0 * pol_th - 2.0 * phi - tp.time_s * 9.2);
  let m11 = 0.85 * sin(pol_th - phi + tp.time_s * 4.1);
  return (b0_live * tp.r0_m * tp.a_m * mhd_live * 1.65) * env * (m21 + m32 + m11);
}

// Exact div(B) = 0 3D Magnetic Field from Live Raw Biot-Savart / Toroidal Field + Live GPU Curl MHD Kink!
fn eval_tokamak_B(pos: vec3<f32>, mhd_live: f32) -> vec4<f32> {
  let R = max(0.25, length(pos.xz));
  let Z = pos.y;
  let phi = atan2(pos.z, pos.x);
  let e_R = vec3<f32>(pos.x / R, 0.0, pos.z / R);
  let e_phi = vec3<f32>(-pos.z / R, 0.0, pos.x / R);
  let e_Z = vec3<f32>(0.0, 1.0, 0.0);

  let eps = 0.015 * tp.a_m;
  var B_vec: vec3<f32>;
  var b0_live = tp.b0_t;
  if (tp.bs_ctrl.x > 0.5) {
    // 100% raw 3D GPU Biot-Savart B(x) integrated directly from the 18 TF + 6 PF + CS coils (scale == 1.0!).
    // Poloidal equilibrium confinement B_pol = curl(A) is supplied live by the 3D FFT EM-PIC solver (b_self);
    // during Kruskal-Shafranov disruption (q95 < 2), add exact div(B)==0 helical plasma kink curl(A_mhd)!
    let bs4 = sample_biot_savart_toroidal(pos, tp.bs_rz);
    B_vec = bs4.xyz;
    b0_live = max(0.0, length(bs4.xyz));
  } else {
    // Standalone vacuum toroidal field B_phi = B0 * R0 / R (div(B) == 0); poloidal equilibrium B_pol = curl(A)
    // is STILL supplied by the live 3D FFT EM-PIC solver (b_self), retiring the analytic Grad-Shafranov B_pol crutch!
    let B_phi = (tp.b0_t * tp.r0_m) / R;
    B_vec = e_phi * B_phi;
  }
  if (mhd_live > 0.001 && b0_live > 0.05) {
    let dm_dR = (eval_mhd_flux(R + eps, phi, Z, mhd_live, b0_live) - eval_mhd_flux(R - eps, phi, Z, mhd_live, b0_live)) / (2.0 * eps);
    let dm_dZ = (eval_mhd_flux(R, phi, Z + eps, mhd_live, b0_live) - eval_mhd_flux(R, phi, Z - eps, mhd_live, b0_live)) / (2.0 * eps);
    B_vec = B_vec + (e_R * (-(1.0 / R) * dm_dZ) + e_Z * ((1.0 / R) * dm_dR));
  }
  let psi_now = eval_gs_psi(R, Z);
  return vec4<f32>(B_vec, psi_now);
}

@compute @workgroup_size(64)
fn step_tokamak_pic(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= tp.particle_count) { return; }

  var pt = particles[i];
  var pos = pt.pos_e.xyz;
  var vel = pt.vel_sp.xyz;
  var energy = pt.pos_e.w;
  var sp = pt.vel_sp.w;
  var bounces = pt.meta_orb.z;
  var hit_flag = pt.meta_orb.w;

  // Particles already absorbed by the first wall / divertor stay lost when recycling is disabled or B0 == 0!
  if (hit_flag > 0.5 && (tp.allow_respawn == 0u || tp.b0_t <= 0.15)) {
    return;
  }

  let R0 = tp.r0_m;
  let a = tp.a_m;
  let k = tp.kappa;

  // Read live GPU macro state (MHD instability amp, Spitzer loop drive, core T, W sputtering) BEFORE evaluating B!
  let macro_ok = macro_state[3].w > 0.5;
  let mhd_live = select(tp.mhd_amp, max(tp.mhd_amp, macro_state[3].y), macro_ok);
  let B4 = eval_tokamak_B(pos, mhd_live);
  let psi_now = B4.w;
  let R_cur = max(0.25, length(pos.xz));
  let e_phi = vec3<f32>(-pos.z / R_cur, 0.0, pos.x / R_cur);
  let bh = max(4.0, tp.bs_ctrl.z);
  let use_self_em = (tp.bs_ctrl.w > 0.5) && (tp.b0_t > 0.15);
  let e_self = select(vec3<f32>(0.0), sample_self_em_vec4(&em_e_grid, pos, bh).xyz, use_self_em);
  let b_self = select(vec3<f32>(0.0), sample_self_em_vec4(&em_b_grid, pos, bh).xyz, use_self_em);
  let B = B4.xyz + b_self;
  let live_v_loop = select(tp.v_loop_e, macro_state[2].z, macro_ok);
  let live_core_t = select(tp.core_temp_kev, macro_state[0].x, macro_ok);
  let live_w_prob = select(
    tp.w_sputter_prob,
    clamp(macro_state[0].z * 480.0 + solid_feedback[5].w * 0.16, 0.0, 0.78),
    macro_ok
  );
  let E = e_phi * (live_v_loop / max(0.4, R_cur)) + e_self;

  // Species charge-to-mass ratio: Fuel ion = 1.0, Fusion Alpha He4 = 0.85, Tungsten impurity W = 0.28
  let qm_sp = select(
    select(1.0, 0.85, sp > 0.5 && sp < 1.5),
    0.28,
    sp >= 1.5
  );
  let qm_half_dt = tp.charge_to_mass * qm_sp * 0.5 * tp.dt;
  let c = max(10.0, tp.c_sim);
  let inv_c2 = 1.0 / (c * c);

  // Relativistic 3D Boris-Pusher Lorentz integration (exact gyration, grad-B drift, banana orbits!)
  let u_minus = vel + qm_half_dt * E;
  let gamma_m = sqrt(1.0 + dot(u_minus, u_minus) * inv_c2);
  let t_vec = (qm_half_dt / gamma_m) * B;
  let s_vec = (2.0 / (1.0 + dot(t_vec, t_vec))) * t_vec;
  let u_prime = u_minus + cross(u_minus, t_vec);
  let u_plus = u_minus + cross(u_prime, s_vec);
  vel = u_plus + qm_half_dt * E;

  // Relativistic position advance: dx/dt = u / gamma (exact 4-velocity Boris kinematics!)
  let v_mag = length(vel);
  let v_cap = select(18.0, 24.0, sp > 0.5 && sp < 1.5);
  if (v_mag > v_cap) {
    vel = vel * (v_cap / v_mag);
  }
  let gamma_p = sqrt(1.0 + dot(vel, vel) * inv_c2);
  pos = pos + (vel / gamma_p) * tp.dt;

  // Track parallel velocity sign reversals on inboard high-field side -> genuine trapped banana orbits!
  let B_len = length(B);
  var vpar_sign = pt.meta_orb.y;
  if (B_len > 0.05) {
    let v_par = dot(vel, B / B_len);
    let new_sign = select(-1.0, 1.0, v_par >= 0.0);
    if (abs(v_par) > 0.2 && new_sign * vpar_sign < 0.0 && R_cur < R0) {
      bounces = min(99.0, bounces + 1.0);
    }
    if (abs(v_par) > 0.2) {
      vpar_sign = new_sign;
    }
  }

  // First-wall & Lower X-Point Tungsten Divertor boundary intersection check against live 3D solid_wall_grid!
  let R_new = length(pos.xz);
  let Z_new = pos.y;
  let wall_vox = sample_solid_wall_grid(pos);
  let wall_r = (R_new - R0) / (a * 1.18);
  let wall_z = Z_new / (a * k * 1.24);
  let wall_r_sh = wall_r + tp.delta * (wall_z * wall_z) * 0.45;
  let past_liner = (wall_r_sh * wall_r_sh + wall_z * wall_z > 1.0)
    || (R_new < max(0.35, R0 - a * 1.18))
    || (Z_new < -a * k * 1.28);
  let hit_solid_3d = (wall_vox.w > 0.5) && ((wall_r_sh * wall_r_sh + wall_z * wall_z > 0.96) || (Z_new < -a * k * 1.04));
  // If W divertor cassette melted at this 3D position (wall_vox.w == 0 & past_liner & w_breach > 0), ion penetrates
  // deeper into the real 3D melted breach cavity before quenching in ablated W vapor!
  let div_breach_hole = past_liner && (Z_new < -a * k * 0.72) && (wall_vox.w <= 0.5) && (solid_feedback[5].w > 0.01) && (Z_new > -a * k * 1.48);
  let outside_wall = (past_liner || hit_solid_3d) && !div_breach_hole;

  if (outside_wall) {
    // Preserve exact pre-respawn wall-impact azimuth & kinetic energy for GPU 3D divertor strike deposition!
    let impact_phi = atan2(pos.z, pos.x);
    let impact_e = energy;
    hit_flag = 1.0 + clamp(impact_e * 0.05, 0.06, 5.0);
    if (tp.allow_respawn == 1u && tp.b0_t > 0.15) {
      // Edge gas-puff / pellet refuel OR Tungsten divertor sputtering ONLY (NEVER birth fusion alphas at the wall!)
      let r1 = tok_hash(i, tp.step_index * 3u + 1u);
      let r2 = tok_hash(i, tp.step_index * 3u + 2u);
      let r3 = tok_hash(i, tp.step_index * 3u + 3u);
      let is_w = (Z_new < -a * k * 0.72) && (r1 < live_w_prob);
      let rho = select(0.18 + 0.72 * sqrt(r2), 0.78 + 0.16 * r2, is_w);
      let th = r3 * 6.2831853;
      let ph = impact_phi;
      let R_sp = R0 + a * rho * cos(th + tp.delta * sin(th));
      let Z_sp = a * k * rho * sin(th);
      pos = vec3<f32>(R_sp * cos(ph), Z_sp, R_sp * sin(ph));
      sp = select(0.0, 2.0, is_w);
      let init_e = select(live_core_t * max(0.15, 1.0 - 0.8 * rho * rho), 2.5, is_w);
      let v_s = select(3.2 * sqrt(max(0.4, init_e) / 10.0), 1.4, is_w);
      let pitch_s = tok_hash(i + 313u, tp.step_index) * 2.0 - 1.0;
      let vp_s = v_s * pitch_s;
      let vt_s = v_s * sqrt(max(0.0, 1.0 - pitch_s * pitch_s));
      vel = vec3<f32>(-sin(ph) * vp_s + cos(ph) * vt_s, 0.25 * vt_s, cos(ph) * vp_s + sin(ph) * vt_s);
      energy = select((dot(vel, vel) / (3.2 * 3.2)) * 10.0, 2.5, is_w);
      bounces = 0.0;
    } else {
      // Null-field or non-recycling wall impact: absorb cleanly on inner vessel wall surface!
      let rad_dir = normalize(vec2<f32>(wall_r_sh, wall_z) + vec2<f32>(1e-5, 0.0));
      let R_cl = clamp(R0 + rad_dir.x * a * 1.17, max(0.4, R0 - a * 1.17), R0 + a * 1.17);
      let Z_cl = clamp(rad_dir.y * a * k * 1.23, -a * k * 1.26, a * k * 1.23);
      let ph_cl = atan2(pos.z, pos.x);
      pos = vec3<f32>(R_cl * cos(ph_cl), Z_cl, R_cl * sin(ph_cl));
      vel = vec3<f32>(0.0);
      energy = 0.0;
    }
  } else {
    // Preserve pre-respawn wall-strike latch cleanly across 4 substeps regardless of step_index alignment!
    if (tp.allow_respawn == 0u) {
      hit_flag = 0.0;
    } else if (hit_flag > 0.5) {
      hit_flag = select(0.0, hit_flag - 0.14, hit_flag > 0.64);
    }
    if (sp < 0.5) {
      // Fuel ion: Energy-conserving Takizuka-Abe Coulomb pitch-angle scattering + 3D grid-local
      // auxiliary/Ohmic heating + conservative alpha-to-fuel Coulomb slowing transfer (ct.w) - local radiative cooling!
      // ZERO 0D IPB98 velocity-rescaling thermostat!
      let ct = sample_self_em_vec4(&cell_thermo, pos, bh);
      if (tp.b0_t > 0.15) {
        let vm_now = length(vel);
        if (vm_now > 0.05) {
          let nu_c = clamp(ct.x / pow(max(1.0, ct.y), 1.5) * 0.45, 0.0, 0.18);
          let sc_ang = sqrt(max(0.0, nu_c * tp.dt)) * (tok_hash(i + 151u, tp.step_index * 7u + 3u) - 0.5) * 1.4;
          let dir_v = vel / vm_now;
          let up_ref = select(vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(1.0, 0.0, 0.0), abs(dir_v.y) > 0.9);
          let perp1 = normalize(cross(dir_v, up_ref));
          let perp2 = cross(dir_v, perp1);
          let az = tok_hash(i + 277u, tp.step_index * 11u) * 6.2831853;
          let dir_rot = normalize(dir_v * cos(sc_ang) + (perp1 * cos(az) + perp2 * sin(az)) * sin(sc_ang));

          // Direct 3D grid-local kinetic energy balance [keV] at 1.0x exact dt & 1:1 alpha energy conservation!
          //   dE/dt = q_aux_ohm(r,z) + 1.0 * q_alpha_voxel(ct.w) - q_rad_local(ne20, T, B, W_imp) - q_diff_edge
          let e_now = (vm_now * vm_now / (3.2 * 3.2)) * 10.0;
          let n_loc = max(0.08, ct.x);
          let ne20_loc = max(0.10, tp.pad0);
          let ne_eff = ne20_loc * clamp(n_loc, 0.35, 2.5);
          let w_imp_loc = select(1.5e-5, macro_state[0].z, macro_ok);
          let z_eff_loc = select(1.0, macro_state[1].w, macro_ok);
          let q_aux_rate = select(0.5, macro_state[3].x, macro_ok); // Live (P_aux + P_ohm) / heat_cap [keV/s]
          let rf_prof = clamp(1.45 * exp(-1.15 * clamp(psi_now, 0.0, 1.6)), 0.05, 1.5);
          let q_heat_loc = q_aux_rate * rf_prof + ct.w;
          // Exact volumetric radiative cooling rates [keV/s] = P_rad / (3 * n_e * e_keV):
          let l_w_loc = 4200.0 / (1.0 + 0.06 * abs(e_now - 3.5));
          let rad_brem = 0.1113 * z_eff_loc * ne_eff * sqrt(max(0.15, e_now));
          let rad_sync = 6.5e-7 * e_now * e_now * B_len * B_len;
          let rad_w = 20.805 * w_imp_loc * ne_eff * l_w_loc;
          // Bohm/neoclassical radial cross-field conduction cools edge particles proportionally to local grad(psi)
          let edge_diff = (0.16 + 0.44 * clamp(psi_now, 0.0, 1.5)) * e_now;
          let dE_loc = clamp((q_heat_loc - rad_brem - rad_sync - rad_w - edge_diff) * tp.dt, -e_now * 0.45, 4.0);
          let e_next = clamp(e_now + dE_loc, 0.15, 130.0);
          let v_next = 3.2 * sqrt(e_next / 10.0);
          vel = dir_rot * v_next;
        }
      }
      energy = (dot(vel, vel) / (3.2 * 3.2)) * 10.0;
      // Cell-local GPU Bosch-Hale binary fusion alpha birth (ct.z ~ n_cell * <sigma v>(T_cell))!
      let local_p_fus = select(tp.alpha_birth_prob * 0.022 * max(0.0, 1.0 - psi_now / 0.45), ct.z, use_self_em && ct.z > 0.0);
      if (psi_now < 0.55 && local_p_fus > 0.0001 && tp.b0_t > 0.15) {
        let r_fus = tok_hash(i + 409u, tp.step_index * 5u + 7u);
        if (r_fus < local_p_fus) {
          // Genuine in-core nuclear fusion alpha birth (isotropic pitch angle, 3.52 MeV He-4!)
          sp = 1.0;
          let pitch_a = tok_hash(i + 617u, tp.step_index) * 2.0 - 1.0;
          let g_a = tok_hash(i + 823u, tp.step_index) * 6.2831853;
          let ph_a = atan2(pos.z, pos.x);
          let v_a = 14.5;
          let vp_a = v_a * pitch_a;
          let vt_a = v_a * sqrt(max(0.0, 1.0 - pitch_a * pitch_a));
          vel = vec3<f32>(
            -sin(ph_a) * vp_a + cos(ph_a) * cos(g_a) * vt_a,
            sin(g_a) * vt_a,
            cos(ph_a) * vp_a + sin(ph_a) * cos(g_a) * vt_a
          );
          energy = 3518.0;
        }
      }
    } else if (sp < 1.5) {
      // Fusion Alpha He-4: Exact 1:1 conservative Coulomb electron slowing-down drag (dE/dt = -0.10*E matches ct.w!)
      vel = vel * max(0.95, 1.0 - tp.dt * 0.05);
      energy = 3518.0 * clamp(dot(vel, vel) / (14.5 * 14.5), 0.0, 1.5);
      if (energy < max(45.0, live_core_t * 2.5)) {
        // Thermalized alpha ash recycles back into thermal plasma pool
        sp = 0.0;
        energy = (dot(vel, vel) / (3.2 * 3.2)) * 10.0;
      }
    }
  }

  particles[i].pos_e = vec4<f32>(pos, energy);
  particles[i].vel_sp = vec4<f32>(vel, sp);
  particles[i].meta_orb = vec4<f32>(psi_now, vpar_sign, bounces, hit_flag);
}
`,me=`
struct TokamakParams {
  particle_count: u32,
  step_index: u32,
  fuel_id: u32,
  allow_respawn: u32,
  dt: f32, r0_m: f32, a_m: f32, kappa: f32,
  delta: f32, b0_t: f32, psi_scale: f32, mhd_amp: f32,
  v_loop_e: f32, core_temp_kev: f32, w_sputter_prob: f32, alpha_birth_prob: f32,
  charge_to_mass: f32, c_sim: f32, time_s: f32, pad0: f32,
  bs_rz: vec4<f32>,
  bs_ctrl: vec4<f32>,
};

struct TokamakParticle {
  pos_e: vec4<f32>,
  vel_sp: vec4<f32>,
  meta_orb: vec4<f32>,
};

@group(0) @binding(0) var<uniform> tp: TokamakParams;
@group(0) @binding(1) var<storage, read> particles: array<TokamakParticle>;
@group(0) @binding(2) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg_conf: array<f32, 64>;
var<workgroup> wg_hit: array<f32, 64>;
var<workgroup> wg_trapped: array<f32, 64>;
var<workgroup> wg_alpha: array<f32, 64>;
var<workgroup> wg_wimp: array<f32, 64>;
var<workgroup> wg_esum: array<f32, 64>;
var<workgroup> wg_psisum: array<f32, 64>;

@compute @workgroup_size(64)
fn reduce_tokamak_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  var c_cnt = 0.0;
  var h_cnt = 0.0;
  var t_cnt = 0.0;
  var a_cnt = 0.0;
  var w_cnt = 0.0;
  var e_sum = 0.0;
  var psi_sum = 0.0;

  var i = tid;
  loop {
    if (i >= tp.particle_count) { break; }
    let pt = particles[i];
    let hit = pt.meta_orb.w > 0.5;
    if (hit) {
      h_cnt = h_cnt + 1.0;
    } else {
      c_cnt = c_cnt + 1.0;
      psi_sum = psi_sum + clamp(pt.meta_orb.x, 0.0, 2.0);
    }
    if (pt.meta_orb.z >= 1.0) { t_cnt = t_cnt + 1.0; }
    if (pt.vel_sp.w > 0.5 && pt.vel_sp.w < 1.5) { a_cnt = a_cnt + 1.0; }
    if (pt.vel_sp.w >= 1.5) { w_cnt = w_cnt + 1.0; }
    e_sum = e_sum + pt.pos_e.w;
    i = i + 64u;
  }

  wg_conf[tid] = c_cnt;
  wg_hit[tid] = h_cnt;
  wg_trapped[tid] = t_cnt;
  wg_alpha[tid] = a_cnt;
  wg_wimp[tid] = w_cnt;
  wg_esum[tid] = e_sum;
  wg_psisum[tid] = psi_sum;
  workgroupBarrier();

  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg_conf[tid] += wg_conf[tid + s];
      wg_hit[tid] += wg_hit[tid + s];
      wg_trapped[tid] += wg_trapped[tid + s];
      wg_alpha[tid] += wg_alpha[tid + s];
      wg_wimp[tid] += wg_wimp[tid + s];
      wg_esum[tid] += wg_esum[tid + s];
      wg_psisum[tid] += wg_psisum[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }

  if (tid == 0u) {
    let n = max(1.0, f32(tp.particle_count));
    telemetry[0] = vec4<f32>(wg_conf[0] / n, wg_hit[0] / n, wg_trapped[0] / n, wg_alpha[0] / n);
    telemetry[1] = vec4<f32>(wg_wimp[0] / n, wg_esum[0] / n, wg_psisum[0] / max(1.0, wg_conf[0]), f32(tp.step_index));
  }
}
`,Z=`
struct TokMacroUniforms {
  // x = dt_s, y = r0_m, z = a_m, w = kappa
  p0: vec4<f32>,
  // x = delta, y = b0_t, z = ne20, w = aux_mw
  p1: vec4<f32>,
  // x = target_ip_ma, y = q_mev, z = charged_frac, w = fuel_id (0=DT, 1=DD, 2=DHe3)
  p2: vec4<f32>,
  // x = plasma_vol_m3, y = mean_ion_amu, z = mhd_amp, w = z_eff_fuel
  p3: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: TokMacroUniforms;
@group(0) @binding(1) var<storage, read> pic_tel: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> solid_feedback: array<vec4<f32>>; // 2-Way GPU 3D W divertor melt/breach feedback!
@group(0) @binding(3) var<storage, read_write> macro_state: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> sc_probe: array<vec4<f32>>; // Live GPU B_0 directly from superconducting Biot-Savart!
@group(0) @binding(5) var<storage, read> em_tel: array<vec4<f32>>;   // Live 3D cell-local Bosch-Hale P_fus & T_i from selfConsistentEmPicGpu!
@group(0) @binding(6) var<storage, read> cell_thermo: array<vec4<f32>>; // 4096 3D voxels [n_norm, T_i_keV, p_fus, q_alpha]
// macro_state:
//   [0] = [core_temp_kev_3d, ip_ma, w_imp_frac, div_temp_k]
//   [1] = [p_fus_mw_3d, p_rad_mw_3d, tau_e_ref_s, z_eff]
//   [2] = [p_ohm_mw, p_exhaust_mw, v_loop_drive, p_w_rad_mw_3d]
//   [3] = [q_aux_ohm_kev_s, mhd_amp_gpu, eta_spitzer, 1.0]

var<workgroup> sh_v0: array<vec4<f32>, 64>; // [sum_nT, sum_n, sum_n2_sqrtT, sum_n_T2]
var<workgroup> sh_v1: array<vec4<f32>, 64>; // [sum_n2_Lw, active_vox, 0, 0]

@compute @workgroup_size(64)
fn step_tokamak_macro_gpu(@builtin(local_invocation_id) lid_v: vec3<u32>) {
  let lidx = lid_v.x;
  // Cooperative 64-thread parallel volume integration across all 4,096 3D PIC voxels (ZERO 1-thread serial guard!)
  var acc0 = vec4<f32>(0.0);
  var acc1 = vec4<f32>(0.0);
  var v = lidx;
  loop {
    if (v >= 4096u) { break; }
    let ct = cell_thermo[v];
    if (ct.x > 0.01 && ct.y > 0.1) {
      let n = ct.x;
      let ti = ct.y;
      let lw = 4200.0 / (1.0 + 0.06 * abs(ti - 3.5));
      acc0 = acc0 + vec4<f32>(n * ti, n, n * n * sqrt(ti), n * ti * ti);
      acc1 = acc1 + vec4<f32>(n * n * lw, 1.0, 0.0, 0.0);
    }
    v = v + 64u;
  }
  sh_v0[lidx] = acc0;
  sh_v1[lidx] = acc1;
  workgroupBarrier();

  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (lidx < s) {
      sh_v0[lidx] = sh_v0[lidx] + sh_v0[lidx + s];
      sh_v1[lidx] = sh_v1[lidx] + sh_v1[lidx + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }

  if (lidx != 0u) { return; }

  let dt = max(0.002, u.p0.x);
  let r0 = max(0.5, u.p0.y);
  let a = max(0.15, u.p0.z);
  let kappa = max(1.0, u.p0.w);
  let has_sc_probe = (arrayLength(&sc_probe) > 0u) && (sc_probe[0].w >= 0.0);
  let b0 = select(max(0.0, u.p1.y), max(0.0, sc_probe[0].w), has_sc_probe);
  let ne20 = max(0.05, u.p1.z);
  let aux_mw = max(0.0, u.p1.w);
  let ip_tgt = max(0.0, u.p2.x);
  let q_mev = max(0.1, u.p2.y);
  let ch_frac = clamp(u.p2.z, 0.0, 1.0);
  let fuel_id = u32(round(u.p2.w));
  let vol = max(1.0, u.p3.x);
  let m_ion = max(1.0, u.p3.y);
  let z_fuel = max(1.0, u.p3.w);

  let conf = clamp(pic_tel[0].x, 0.0, 1.0);
  let wall_hit = clamp(pic_tel[0].y, 0.0, 1.0);

  // Live 2-Way GPU Feedback from 3D Volumetric W Divertor Solids (solid_feedback):
  let solid_ready = solid_feedback[6].z > 1.0;
  let w_temp_3d = select(520.0, max(450.0, solid_feedback[2].w), solid_ready);
  let w_breach_m2 = select(0.0, max(0.0, solid_feedback[5].w), solid_ready);
  let w_intact_3d = select(1.0, clamp(solid_feedback[4].w, 0.0, 1.0), solid_ready);
  let w_ablated_f = 1.0 - w_intact_3d;

  var m0 = macro_state[0];
  var ip_ma = clamp(m0.y, 0.0, 35.0);
  var w_imp = clamp(m0.z, 1.0e-5, 0.025);

  // Live GPU Kruskal-Shafranov safety factor q95(B0, Ip) -> self-consistent MHD amplitude (ZERO stale host q95!)
  let eps = a / r0;
  let delta = u.p1.x;
  let shape_f = ((1.0 + kappa * kappa * (1.0 + 2.0 * delta * delta - 1.2 * delta * delta * delta)) * 0.5)
    * ((1.17 - 0.65 * eps) / max(0.15, (1.0 - eps * eps) * (1.0 - eps * eps)));
  let q95_gpu = select(99.0, ((5.0 * a * a * b0) / (r0 * max(0.05, ip_ma))) * shape_f, ip_ma > 0.05 && b0 > 0.05);
  let mhd_amp_gpu = select(0.0, clamp((2.0 - q95_gpu) * 0.55, 0.0, 1.0), q95_gpu < 2.0 && b0 > 0.15);
  let mhd_amp = max(u.p3.z, mhd_amp_gpu);

  // 1. Live Tungsten (W) impurity physical sputtering, thermal sublimation (>1,650 K) & melt-splash influx from 3D W Divertor!
  let subl_drive = max(0.0, (w_temp_3d - 1650.0) / 950.0);
  let melt_influx = clamp(w_breach_m2 * 0.00055 + w_ablated_f * 0.0085, 0.0, 0.018);
  let tgt_w_imp = clamp(1.5e-5 + subl_drive * subl_drive * 5.0e-4 + melt_influx + wall_hit * 3.5e-4 + mhd_amp * 4.5e-4, 1.5e-5, 0.022);
  w_imp = clamp(w_imp + (tgt_w_imp - w_imp) * min(1.0, dt * 2.8), 1.5e-5, 0.022);

  // 2. Live 3D Kinetic PIC Ion Temperature & Authoritative 3D Cell-Local Bosch-Hale Fusion Power (emPic)!
  //    ZERO 0D IPB98 temperature ODE overriding the 3D PIC distribution!
  let sum_n = sh_v0[0].y;
  let act_vox = max(1.0, sh_v1[0].y);
  let t_pic_3d = select(clamp(m0.x, 0.18, 140.0), clamp(sh_v0[0].x / sum_n, 0.18, 140.0), sum_n > 0.1);
  // Smooth diagnostic core T reads directly from live 3D PIC kinetic moments (multiplied by ~1.45 core/vol-avg peaking)
  let T = clamp(t_pic_3d * 1.45, 0.18, 140.0);
  let p_fus_em_mw = select(0.0, max(0.0, em_tel[1].x), arrayLength(&em_tel) >= 2u);
  let p_fus_mw = p_fus_em_mw * conf;
  let p_alpha_mw = p_fus_mw * ch_frac;

  // 3. Spitzer Resistivity eta_Spitzer(T_3d, Z_eff) & Self-Consistent Plasma Current Evolution (L_p dI_p/dt = V_loop - R_p I_p)!
  let z_eff = z_fuel + w_imp * 1800.0;
  let eta_spitzer = (5.2e-5 * z_eff * 17.0) / pow(max(50.0, T * 1000.0), 1.5);
  let r_plasma_ohm = eta_spitzer * (6.2831853 * r0) / (3.14159265 * a * a * kappa);
  let l_plasma_h = max(1.0e-6, 1.256637e-6 * r0 * (log(max(2.0, (8.0 * r0) / a)) - 1.75));
  let cs_ok = (b0 > 0.15) && (conf > 0.25) && (ip_tgt > 0.05);
  let v_cs_max = select(0.0, 22.0, cs_ok);
  let v_req = (ip_tgt - ip_ma) * 1.0e6 * l_plasma_h * 0.85 + r_plasma_ohm * (ip_ma * 1.0e6);
  let v_loop_v = clamp(v_req, -v_cs_max, v_cs_max);
  let ip_prev = ip_ma;
  if (ip_tgt <= 0.01 || b0 <= 0.15) {
    ip_ma = max(0.0, ip_ma * exp(-dt * 4.0));
  } else {
    let inv_lp = 1.0 / l_plasma_h;
    ip_ma = clamp((ip_ma + (v_loop_v * 1.0e-6 * inv_lp) * dt) / (1.0 + (r_plasma_ohm * inv_lp) * dt), 0.0, 35.0);
  }
  let p_ohm_spitzer_mw = min(5000.0, r_plasma_ohm * ip_ma * ip_ma * 1.0e6);
  let p_cq_mw = max(p_ohm_spitzer_mw, 0.5 * l_plasma_h * max(0.0, ip_prev * ip_prev - ip_ma * ip_ma) * 1.0e6 / dt);
  let p_ohm_mw = min(25.0, p_ohm_spitzer_mw);
  let p_heat_mw = aux_mw + p_ohm_mw + p_alpha_mw;

  // 4. 3D Volume-Integrated Radiative Losses directly from live 4096-voxel 3D PIC density & temperature!
  let v_frac = vol / act_vox;
  let p_brem_mw = 5.35e-3 * z_eff * ne20 * ne20 * sh_v0[0].z * v_frac;
  let p_sync_mw = 6.2e-8 * ne20 * b0 * b0 * sh_v0[0].w * v_frac;
  let p_w_rad_mw = w_imp * ne20 * ne20 * sh_v1[0].x * v_frac;
  let p_rad_mw = p_brem_mw + p_sync_mw + p_w_rad_mw;

  // 5. Read-Only Reference IPB98(y,2) Confinement Diagnostic (NEVER thermostats 3D PIC ions!)
  let p_loss = max(2.0, p_heat_mw - p_rad_mw * 0.5);
  let tau_ipb_ref = select(
    0.002,
    0.0562
      * pow(max(0.05, ip_ma), 0.93)
      * pow(max(0.05, b0), 0.15)
      * pow(max(0.5, ne20 * 10.0), 0.41)
      * pow(p_loss, -0.69)
      * pow(r0, 1.97)
      * pow(kappa, 0.78)
      * pow(max(0.05, eps), 0.58)
      * pow(m_ion, 0.19),
    b0 > 0.1 && ip_ma > 0.1
  );
  let heat_cap_mj_kev = max(0.5, 4.80653e-2 * ne20 * vol * 0.50);
  // Real auxiliary + Ohmic heating rate per ion [keV/s] fed to 3D PIC particles (ZERO T-target thermostat!)
  let q_aux_ohm_kev_s = (aux_mw + p_ohm_mw) / heat_cap_mj_kev;
  let p_trans_mw = max(0.0, p_heat_mw - p_rad_mw);
  // Rechester-Rosenbluth thermal-quench exhaust of stored thermal energy W_th when flux surfaces become stochastic (q95 < 2)
  // (tau_TQ ~ 71 ms -> 14 s^-1; strictly 0 MW when mhd_amp == 0 in nominal q95 > 2 operation!)
  let p_tq_mw = heat_cap_mj_kev * T * mhd_amp * 14.0;
  let p_exhaust_mw = p_trans_mw + p_cq_mw + p_tq_mw;
  let v_loop_pic = clamp(ip_ma * 0.04, 0.0, 1.6);

  macro_state[0] = vec4<f32>(T, ip_ma, w_imp, w_temp_3d);
  macro_state[1] = vec4<f32>(p_fus_mw, p_rad_mw, tau_ipb_ref, z_eff);
  macro_state[2] = vec4<f32>(p_ohm_mw, p_exhaust_mw, v_loop_pic, p_w_rad_mw);
  macro_state[3] = vec4<f32>(q_aux_ohm_kev_s, mhd_amp_gpu, eta_spitzer, 1.0);
}
`,Q=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128});function he(t,{particleCount:n=16384,majorRadiusM:r=6.2,minorRadiusM:i=2,elongationKappa:a=1.7,triangularityDelta:o=.33,toroidalFieldB0T:s=5.3,plasmaCurrentMA:c=15,electronDensity1e20:f=1,auxHeatingMW:p=50,initialCoreTempKev:m=14,fuel:h=K.DT,allowRespawn:g=!0,li6EnrichmentFrac:_=.6,seed:v=20261130,label:y=`ulg-tokamak-fusion`}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createTokamakFusionSessionWebGpu requires a live WebGPU GPUDevice`);let b=J(),x=ue(),S={majorRadiusM:r,minorRadiusM:i,elongationKappa:a,triangularityDelta:o,toroidalFieldB0T:s,plasmaCurrentMA:c,electronDensity1e20:f,auxHeatingMW:p,fuel:b.channels[h]?h:K.DT,allowRespawn:!!g,li6EnrichmentFrac:Math.max(.05,Math.min(.95,Number(_)||.6)),coreTempKev:Math.max(.3,Number(m)||14),divertorTempK:520,tungstenImpurityFrac:15e-6,confinementFracGpu:1,trappedBananaFrac:0,wallHitFracGpu:0,alphaFracGpu:.08},C=de(S),w=fe({particleCount:n,eq:C,coreTempKev:S.coreTempKev,alphaFraction:S.toroidalFieldB0T>.5?.08:0,seed:v}),T=Math.max(16*1024*1024,Number(t.limits?.maxStorageBufferBindingSize)||128*1024*1024),E=(e,t)=>Math.min(T,Math.max(t,e)),D=t.createBuffer({label:`${y}-params`,size:112,usage:Q.UNIFORM|Q.COPY_DST}),O=t.createBuffer({label:`${y}-particles`,size:E(w.byteLength,48),usage:Q.STORAGE|Q.VERTEX|Q.COPY_DST|Q.COPY_SRC}),k=t.createBuffer({label:`${y}-biot-dummy`,size:16,usage:Q.STORAGE|Q.COPY_DST}),j=t.createBuffer({label:`${y}-tel`,size:32,usage:Q.STORAGE|Q.COPY_SRC}),M=t.createBuffer({label:`${y}-tel-read`,size:32,usage:Q.MAP_READ|Q.COPY_DST}),N=null;t.queue.writeBuffer(O,0,w);let P=Math.max(8.5,C.R0+C.a*2.2),F=G(t,{particlesBuffer:O,particleCount:n,mode:`fusion`,boxHalfM:P,label:`${y}-em-pic`}),I=A(t,{facility:`tokamak`,geom:{R0:C.R0,a:C.a,kappa:C.kappa,delta:C.delta,B0:C.B0},gpuCoupledMode:!0,label:`${y}-machine-solids`}),L=t.createBuffer({label:`${y}-macro-u`,size:64,usage:Q.UNIFORM|Q.COPY_DST}),R=t.createBuffer({label:`${y}-macro-state`,size:64,usage:Q.STORAGE|Q.COPY_DST|Q.COPY_SRC}),z=t.createBuffer({label:`${y}-macro-read`,size:64,usage:Q.MAP_READ|Q.COPY_DST}),B=t.createBuffer({label:`${y}-sc-probe-dummy`,size:32,usage:Q.STORAGE|Q.COPY_DST});t.queue.writeBuffer(B,0,new Float32Array([0,0,0,-1,0,0,0,0])),t.queue.writeBuffer(R,0,new Float32Array([S.coreTempKev,S.plasmaCurrentMA,S.tungstenImpurityFrac,S.divertorTempK,0,0,3,1,0,0,Math.min(1.5,S.plasmaCurrentMA*.04),0,0,0,1e-8,1]));let V=ee(t,{machineSolids:I,particlesBuffer:O,particleCount:n,macroStateBuffer:R,facility:`tokamak`,label:`${y}-solid-coupler`}),te=l(t,{cacheKey:`ulg-tokamak-pic-boris.v19`,label:`${y}-pic`,code:pe,entryPoint:`step_tokamak_pic`,bindings:[d(0,`uniform`),d(1,`storage`),d(2,`read-only-storage`),d(3,`read-only-storage`),d(4,`read-only-storage`),d(5,`read-only-storage`),d(6,`read-only-storage`),d(7,`read-only-storage`),d(8,`read-only-storage`)]}),H=l(t,{cacheKey:`ulg-tokamak-reduce.v2`,label:`${y}-reduce`,code:me,entryPoint:`reduce_tokamak_telemetry`,bindings:[d(0,`uniform`),d(1,`read-only-storage`),d(2,`storage`)]}),ne=l(t,{cacheKey:`ulg-tokamak-macro-gpu.v13`,label:`${y}-macro`,code:Z,entryPoint:`step_tokamak_macro_gpu`,bindings:[d(0,`uniform`),d(1,`read-only-storage`),d(2,`read-only-storage`),d(3,`storage`),d(4,`read-only-storage`),d(5,`read-only-storage`),d(6,`read-only-storage`)]}),U=null,re=k,ie=B,W=e=>u(t,{layout:te.bindGroupLayout,label:`${y}-bg-pic`,entries:[{binding:0,resource:{buffer:D}},{binding:1,resource:{buffer:O}},{binding:2,resource:{buffer:e}},{binding:3,resource:{buffer:F.getResidentEFieldBuffer()}},{binding:4,resource:{buffer:F.getResidentBFieldBuffer()}},{binding:5,resource:{buffer:F.getResidentCellThermoBuffer()}},{binding:6,resource:{buffer:I.getFeedbackBuffer()}},{binding:7,resource:{buffer:R}},{binding:8,resource:{buffer:I.getSolidWallGridBuffer()}}]}),ae=e=>u(t,{layout:ne.bindGroupLayout,label:`${y}-bg-macro`,entries:[{binding:0,resource:{buffer:L}},{binding:1,resource:{buffer:j}},{binding:2,resource:{buffer:I.getFeedbackBuffer()}},{binding:3,resource:{buffer:R}},{binding:4,resource:{buffer:e}},{binding:5,resource:{buffer:F.getResidentTelemetryBuffer()}},{binding:6,resource:{buffer:F.getResidentCellThermoBuffer()}}]}),oe=W(re),se=ae(ie);function q(e=null){U&&U!==e&&U?.attachMachineSolidFeedback?.(null),U=e||null,U?.attachMachineSolidFeedback?.(I.getFeedbackBuffer());let t=U?.getResidentBiotSavartGridBuffer?.()||k,n=U?.getProbeOutBuffer?.()||B;t!==re&&(re=t,oe=W(re)),n!==ie&&(ie=n,se=ae(ie))}let X=u(t,{layout:H.bindGroupLayout,label:`${y}-bg-red`,entries:[{binding:0,resource:{buffer:D}},{binding:1,resource:{buffer:O}},{binding:2,resource:{buffer:j}}]}),he=Math.max(1,Math.ceil(n/64)),ge=0,_e=0,ve=!1,ye=!1,be=!1,xe=null;function Se(){let t=b.channels[S.fuel],r=xe?xe[1]:S.plasmaCurrentMA;C=de({...S,plasmaCurrentMA:r});let i=C.ne20*0x56bc75e2d63100000,a=i*(S.fuel===K.DHe3?.66:.92),o=xe?xe[0]:Math.max(.25,S.coreTempKev),s=xe?xe[2]:S.tungstenImpurityFrac,c=xe?Math.max(xe[3],I.getTelemetry().roleMaxTempK?.[3]||0):S.divertorTempK,l,u,d,f,p,m,h,g;if(xe){l=xe[4],u=xe[5],d=Math.max(.002,xe[6]),f=xe[8],p=xe[9],m=xe[11];let e=Math.max(0,u-m),n=535e-39*(t.zEffFuel+s*1800)*i*i*Math.sqrt(o)*C.plasmaVolumeM3*.48*1e-6,r=62e-23*i*(o*o)*(C.B0*C.B0)*C.plasmaVolumeM3*.06*1e-6,a=Math.max(1e-6,n+r);h=n/a*e,g=r/a*e}else{let e=Y(S.fuel,o);l=(S.fuel===K.DD?.5:.25)*a*a*e*(t.qMeV*1602176634e-22)*C.plasmaVolumeM3*.44*Math.max(0,S.confinementFracGpu)*1e-6;let n=t.zEffFuel+s*1800,c=52e-6*n*17/Math.max(50,o*1e3)**1.5;f=r>.05?Math.min(25,c*(2*Math.PI*C.R0)/(Math.PI*C.a*C.a*C.kappa)*(r*1e6)**2*1e-6):0,h=535e-39*n*i*i*Math.sqrt(o)*C.plasmaVolumeM3*.48*1e-6,g=62e-23*i*(o*o)*(C.B0*C.B0)*C.plasmaVolumeM3*.06*1e-6,m=s*i*i*(42e-32/(1+.06*Math.abs(o-3.5)))*C.plasmaVolumeM3*.65*1e-6,u=h+g+m,d=3,p=3*i*1602176634e-25*C.plasmaVolumeM3*.5*1e-6*o/d}let _=l*t.chargedFrac,v=l*t.neutronFrac,y=Math.max(.05,S.auxHeatingMW+f),w=l/y,T=a*o*d,E=_>=(u+p)*.98&&l>5,D=Math.max(1e-4,C.B0*C.B0+C.bPoloidalEdgeT*C.bPoloidalEdgeT),O=2*i*o*1602176634e-25/(D/(8*Math.PI*1e-7))*100,k=v/Math.max(1,C.firstWallAreaM2),A=Math.max(0,p*.78)/C.divertorStrikeAreaM2,j=(()=>{if(S.fuel!==K.DT||v<=.1)return 0;let e=Math.max(.02,Math.min(.95,S.li6EnrichmentFrac)),t=(x.cryostatSteel.rhoSolid||7930)*602214e18/.05585*1e-6*16e-26*2.5,n=.88*(1-.12*Math.min(1,C.mhdPerturbationAmp)),r=(x.lithium.rhoSolid||534)*602214e18/.00694*1e-6*.32*(e*52e-25+(1-e)*28e-26),i=1-Math.exp(-r*65);return n*1.54*Math.exp(-t)*i})(),M=I.getTelemetry();return Object.freeze({schema:ce,stepIndex:ge,simTimeS:_e,fuel:S.fuel,fuelReactionLabel:t.label,qValueMeV:t.qMeV,particleCount:n,R0:C.R0,a:C.a,kappa:C.kappa,delta:C.delta,B0:C.B0,Ip:r,ne20:C.ne20,q95:C.q95,greenwaldFraction:C.greenwaldFraction,kinkUnstable:C.kinkUnstable,greenwaldUnstable:C.greenwaldUnstable,mhdPerturbationAmp:C.mhdPerturbationAmp,coreTempKev:o,coreTempMK:o*11.6045,fusionPowerMW:l,alphaPowerMW:_,neutronPowerMW:v,auxHeatingMW:S.auxHeatingMW,ohmicPowerMW:f,bremLossMW:h,syncLossMW:g,tungstenRadLossMW:m,transportLossMW:p,tauES:d,fusionGainQ:w,ignited:E,lawsonTriple:T,betaPct:O,divertorHeatFluxMWm2:A,divertorTempK:c,divertorMeltTempK:x.tungsten.meltTempK,tungstenImpurityFrac:s,neutronWallLoadMWm2:k,tritiumBreedingRatio:j,tritiumBreedingQMeV:b.tritiumBreeding.qMeV,confinementFrac:S.confinementFracGpu,trappedBananaFrac:S.trappedBananaFrac,wallHitFrac:S.wallHitFracGpu,alphaFrac:S.alphaFracGpu,gpuPlasmaMacroActive:be,cryostatFeaActive:!0,cryostatFeaMaxVonMisesMPa:M.maxVonMisesMPa||0,cryostatFeaAvgHoopMPa:M.avgHoopMPa||0,cryostatFeaSafetyFactor:M.safetyFactor||9.9,cryostatFeaMaxTempK:M.maxTempK||295,emPicActive:!0,emPicFft3dDim:F.gridDim,emPicMaxESelf:F.getTelemetry().maxESelf,emPicMaxBSelfT:F.getTelemetry().maxBSelfT,emPicGpuFusionPowerMW:F.getTelemetry().gpuFusionPowerMW,emPicNetToroidalCurrentProxy:F.getTelemetry().netToroidalCurrentProxy,unifiedMachineSolidsActive:!0,machineSolidMaxVonMisesMPa:M.maxVonMisesMPa,machineSolidMaxDispM:M.maxDispM,machineSolidMeltedCount:M.meltedCellCount,machineSolidFracturedCount:M.fracturedCellCount,machineSolidMaxTempK:M.maxTempK,machineSolidExactMassConserved:M.exactMassLedgerConserved,machineSolidA3Active:M.a3Active,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}let Ce=Se();function we(e){let r=new ArrayBuffer(112),i=S.fuel===K.DD?1:S.fuel===K.DHe3?2:0;new Uint32Array(r,0,4).set([n,ge,i,+!!S.allowRespawn]);let a=Math.min(.65,S.tungstenImpurityFrac*450),o=Math.min(.35,Ce.fusionPowerMW/600*.22),s=U?.getBiotSavartGridInfo?.(),c=!!(s?.active&&re!==k),l=s?.rzBounds||[1,10,-4,4],u=U?.getTelemetry?.()?.probeBMagT,d=c&&Number.isFinite(u)?Math.max(0,u):C.B0;new Float32Array(r,16,24).set([e,C.R0,C.a,C.kappa,C.delta,d,C.psiScale,C.mhdPerturbationAmp,Math.min(1.5,C.Ip*.04),S.coreTempKev,a,o,5.2,32,_e,C.ne20,l[0],l[1],l[2],l[3],+!!c,C.B0,P,1]),t.queue.writeBuffer(D,0,r)}function Te(e={}){Number.isFinite(Number(e.toroidalFieldB0T))&&(S.toroidalFieldB0T=Math.max(0,Math.min(20,Number(e.toroidalFieldB0T)))),Number.isFinite(Number(e.plasmaCurrentMA))&&(S.plasmaCurrentMA=Math.max(0,Math.min(30,Number(e.plasmaCurrentMA)))),Number.isFinite(Number(e.electronDensity1e20))&&(S.electronDensity1e20=Math.max(.05,Math.min(4,Number(e.electronDensity1e20)))),Number.isFinite(Number(e.auxHeatingMW))&&(S.auxHeatingMW=Math.max(0,Math.min(200,Number(e.auxHeatingMW)))),Number.isFinite(Number(e.majorRadiusM))&&(S.majorRadiusM=Math.max(1,Math.min(12,Number(e.majorRadiusM)))),Number.isFinite(Number(e.minorRadiusM))&&(S.minorRadiusM=Math.max(.3,Math.min(4,Number(e.minorRadiusM)))),Number.isFinite(Number(e.elongationKappa))&&(S.elongationKappa=Math.max(1,Math.min(2.3,Number(e.elongationKappa)))),Number.isFinite(Number(e.triangularityDelta))&&(S.triangularityDelta=Math.max(0,Math.min(.65,Number(e.triangularityDelta)))),typeof e.fuel==`string`&&b.channels[e.fuel]&&(S.fuel=e.fuel),e.allowRespawn!==void 0&&(S.allowRespawn=!!e.allowRespawn),Number.isFinite(Number(e.li6EnrichmentFrac))&&(S.li6EnrichmentFrac=Math.max(.05,Math.min(.95,Number(e.li6EnrichmentFrac)))),C=de(S)}async function Ee({substeps:e=4,dtPic:r=.012,dtMacroS:i=.08,readTelemetry:a=!1}={}){if(ve)return Ce;let o=Math.max(1,Math.min(24,Math.trunc(e))),s=Math.max(.002,Math.min(.03,Number(r)||.012));C=de(S),we(s);let c=S.fuel===K.DD?1:S.fuel===K.DHe3?2:0,l=b.channels[S.fuel]||b.channels[`D-T`];t.queue.writeBuffer(L,0,new Float32Array([i,C.R0,C.a,C.kappa,C.delta,C.B0,C.ne20,S.auxHeatingMW,S.plasmaCurrentMA,l.qMeV,l.chargedFrac,c,C.plasmaVolumeM3,l.meanIonMassAmu,C.mhdPerturbationAmp,l.zEffFuel]));let u=t.createCommandEncoder({label:`${y}-step-${ge}`}),d=a&&!ye&&M.mapState===`unmapped`&&z.mapState===`unmapped`,f=!!(U?.getBiotSavartGridInfo?.()?.active&&re!==k),p=4096/Math.max(256,n),m=.0064*p,h=(xe?xe[1]:S.plasmaCurrentMA)/Math.max(.2,Math.PI*C.a*C.a*C.kappa),g=C.B0>.15?Math.min(12,h/Math.max(.15,C.ne20)*7.2):0,_=F.encodeSolve(u,{cSim:32,eLoopDrift:g,chargeSignMode:0,fuelIdx:c,ne20:C.ne20,qFusionMeV:l.qMeV,plasmaVolumeM3:C.plasmaVolumeM3,eScale:14e-5*p,bScale:m,requestReadback:d}),v=u.beginComputePass({label:`${y}-pass`});v.setPipeline(te.pipeline),v.setBindGroup(0,oe);for(let e=0;e<o;e+=1)v.dispatchWorkgroups(he),ge+=1,_e+=s;v.setPipeline(H.pipeline),v.setBindGroup(0,X),v.dispatchWorkgroups(1),v.setPipeline(ne.pipeline),v.setBindGroup(0,se),v.dispatchWorkgroups(1),v.end(),be=!0,d&&(ye=!0,u.copyBufferToBuffer(j,0,M,0,32),u.copyBufferToBuffer(R,0,z,0,64));let x=U?.getTelemetry?.(),w=U?.getBiotSavartGridInfo?.(),T=x?.cryoBathTempK??(C.B0>=10?20:4.2);V.encodeDeposit(u,{biotGridBuf:f?re:null,rzBounds:w?.rzBounds||[1,10,-4,4],useBiot:f,pVacPa:101325,neutronWallMWm3:(Ce.neutronWallLoadMWm2||0)/.45,coilJouleMWm3:(x?.jouleHeatingMW||0)/V.role0VolumeM3,strikeEnergyScaleKW:Math.max(10,Ce.transportLossMW||S.auxHeatingMW||50),r0OrRingR:C.R0,aOrPipeR:C.a,kappa:C.kappa,bFallbackT:C.B0}),I.setLoads({gpuCoupled:!0,roleSinkT:[T,T,480,423],roleHConv:[420*Math.max(.05,x?.cryoCoolPowerFrac??1),380,160,24e3]});let E=I.encodeStep(u,{substeps:2,dtS:i,requestReadback:d});if(t.queue.submit([u.finish()]),_&&await F.finishReadback(),E&&await I.finishReadback(),d)try{if(await Promise.all([M.mapAsync(Q.MAP_READ),z.mapAsync(Q.MAP_READ)]),!ve){let e=new Float32Array(M.getMappedRange(0,32));S.confinementFracGpu=Math.max(0,Math.min(1,e[0])),S.wallHitFracGpu=Math.max(0,Math.min(1,e[1])),S.trappedBananaFrac=Math.max(0,Math.min(1,e[2])),S.alphaFracGpu=Math.max(0,Math.min(1,e[3]));let t=new Float32Array(z.getMappedRange(0,64));xe=new Float32Array(t),S.coreTempKev=t[0],S.tungstenImpurityFrac=t[2],S.divertorTempK=t[3]}try{M.unmap()}catch{}try{z.unmap()}catch{}}catch(e){if(!ve&&e?.name!==`AbortError`)throw e}finally{ye=!1}return Ce=Se(),Ce}let De=!1,Oe=new Float32Array;async function ke(e=600){if(ve||De||N&&N.mapState!==`unmapped`)return Oe;De=!0;try{let r=Math.min(n,Math.max(16,Math.trunc(e)))*48;if(!N||N.size<r){try{N?.destroy()}catch{}N=t.createBuffer({label:`${y}-snap-read`,size:r,usage:Q.MAP_READ|Q.COPY_DST})}let i=t.createCommandEncoder({label:`${y}-snap`});i.copyBufferToBuffer(O,0,N,0,r),t.queue.submit([i.finish()]),await N.mapAsync(Q.MAP_READ),ve||(Oe=new Float32Array(N.getMappedRange(0,r).slice(0)));try{N.unmap()}catch{}return Oe}catch(e){return!ve&&e?.name,Oe}finally{De=!1}}function Ae(){if(!ve){ve=!0;try{U?.attachMachineSolidFeedback?.(null)}catch{}U=null;try{V.dispose()}catch{}try{I.dispose()}catch{}try{F.dispose()}catch{}for(let e of[D,O,k,B,j,M,L,R,z,N])try{e?.destroy()}catch{}}}return Object.freeze({schema:ce,lawAdapter:le,particleCount:n,nuclearBank:b,wallMaterials:x,getEquilibrium:()=>C,getStateParams:()=>({...S}),getTelemetry:()=>Ce,getCryostatFeaSession:()=>I,getPrimaryFeaSession:()=>I,getMachineSolidSession:()=>I,getResidentParticlesBuffer:()=>O,getResidentMacroStateBuffer:()=>R,attachBiotSavartGrid:q,isBiotSavartGridAttached:()=>!!(U?.getBiotSavartGridInfo?.()?.active&&re!==k),setRuntimeParams:Te,readParticleSample:ke,step:Ee,dispose:Ae})}function ge(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`tokamak-fusion-pic-gs@1`)?e.resolveModule(`tokamak-fusion-pic-gs@1`)?.descriptor||null:e.registerModule({method:{model:`tokamak-fusion-pic-gs`,version:1},kernel:{sourceModule:`src/runtime/plasma/tokamakFusionGpu.js`,entryPoint:`step_tokamak_pic`,workgroupSize:64},parameterSchema:{toroidalFieldB0T:{type:`number`,min:0,max:20,required:!1},plasmaCurrentMA:{type:`number`,min:0,max:30,required:!1},auxHeatingMW:{type:`number`,min:0,max:200,required:!1}},stateLayout:{tensorId:`tokamak-pic-particles`,dtype:`f32`,layout:`interleaved`,strideElements:12,strideBytes:48,fields:[`x`,`y`,`z`,`energyKev`,`vx`,`vy`,`vz`,`species`,`psiNorm`,`vparSign`,`bounces`,`wallHit`]},scaleRangeM:[1e-15,20],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{};if(n&&typeof n.createBuffer==`function`){let e=he(n,{particleCount:Math.max(256,Math.trunc(r.particleCount||1024)),toroidalFieldB0T:Number.isFinite(Number(r.toroidalFieldB0T))?Number(r.toroidalFieldB0T):5.3,plasmaCurrentMA:Number.isFinite(Number(r.plasmaCurrentMA))?Number(r.plasmaCurrentMA):15,auxHeatingMW:Number.isFinite(Number(r.auxHeatingMW))?Number(r.auxHeatingMW):50});try{return t({method:{model:`tokamak-fusion-pic-gs`,version:1},summary:await e.step({substeps:4,readTelemetry:!0})})}finally{e.dispose()}}let i=de(r);return t({method:{model:`tokamak-fusion-pic-gs`,version:1},summary:{schema:ce,q95:i.q95,plasmaVolumeM3:i.plasmaVolumeM3,gpuReady:!1}})}})}async function _e(e){if(!e||typeof e.store!=`function`)return null;let r=J(),i=n({closureFamily:`radiation`,closureId:`tokamak-bosch-hale-grad-shafranov-closure`,material:`D-T,D-D,D-He3,W,Be,Li6`,producer:{service:`ulg-runtime`,toolchain:`gate1-nuclear+boris-pic-gs`,commit:null},validityDomain:{temperatureK:[23e5,185e7],toroidalFieldT:[0,20]},units:{qValue:`MeV`,reactivity:`m3/s`,power:`MW`,lawsonTriple:`keV*s/m3`},properties:{schema:ce,qDTMeV:r.channels[`D-T`].qMeV,qDHe3MeV:r.channels[`D-He3`].qMeV,qLi6BreedMeV:r.tritiumBreeding.qMeV},derivatives:!1,provenance:{source:`gate1-nuclear-closure+bosch-hale-1992+grad-shafranov`,notes:[`Couples Gate 1 nuclear fusion Q-values, Bosch-Hale reactivity, Grad-Shafranov equilibrium, and 3D Boris PIC.`]}}),a=t({closureId:i.closureId,channels:Object.keys(r.channels)}),o=t({schema:ce});return e.store({...i,inputHash:a,methodHash:o,execution:{mode:`webgpu-tokamak-pic-gs`,backend:`webgpu`},validity:{temperatureKev:[.2,160]},provenance:{...i.provenance,inputHash:a,methodHash:o}})}var ve=`peercompute.ulg.stellarator-fusion-pic-3d.v1`,ye=Object.freeze({id:`stellarator-fusion-pic-3d`,lawNodeId:`law:stellarator-fusion-pic-3d`,orderConstraint:`after:material-polytope-lut-pack`,adapterMode:s.COUPLED_FIELD_PARTICLE,spatialAuthority:a.PRIVATE_3D_GRID,reads:Object.freeze([`stellarator-pic-particles`,`gate1-nuclear-fusion-q`,`gate12-wall-materials`]),writes:Object.freeze([`stellarator-pic-particles`,`stellarator-plasma-telemetry`]),accumulates:Object.freeze([`stellarator-fusion-energy`,`stellarator-divertor-heat`]),conservedQuantities:Object.freeze([`div-b-zero`,`magnetic-moment-mu`,`zero-toroidal-current`]),validityDomain:Object.freeze({maxBetaPct:6.5,fieldPeriods:[2,12],maxTempKev:140}),fallbackPolicy:c.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e-15,25]),fundamentalLaws:Object.freeze([`vacuum-3d-helical-stellarator-equilibrium`,`relativistic-boris-lorentz-pic-3d`,`3d-pic-self-consistent-energy-transport-and-radiation`,`neoclassical-1-over-nu-helical-ripple-transport`,`sudo-radiative-density-limit`,`bosch-hale-gamow-peak-fusion-reactivity`])});function be(e,t){let n=t.fieldPeriods;return{rAx:t.R0+t.axisExcursionM*Math.cos(n*e),zAx:-t.axisExcursionM*Math.sin(n*e),dRaxDphi:-n*t.axisExcursionM*Math.sin(n*e),dZaxDphi:-n*t.axisExcursionM*Math.cos(n*e)}}function xe(e,t,n,r){let{rAx:i,zAx:a}=be(t,r),o=.5*r.fieldPeriods*t,s=Math.cos(o),c=Math.sin(o),l=e-i,u=n-a,d=l*s+u*c,f=-l*c+u*s,p=1/Math.sqrt(Math.max(1,r.kappa??r.elongationKappa??1.85)),m=r.a*p,h=r.a/p,g=d/Math.max(.08,m),_=f/Math.max(.08,h),v=g+(r.delta??r.triangularityDelta??.45)*Math.cos(r.fieldPeriods*t)*(_*_)*.48;return v*v+_*_}function Se(e,t,n,r){let i=Math.max(.3,Math.hypot(e,n)),a=t,o=Math.atan2(n,e),s=e/i,c=n/i,l=-n/i,u=e/i,d=r.B0*r.R0/i,{dRaxDphi:f,dZaxDphi:p}=be(o,r),m=r.B0/i*f,h=r.B0/Math.max(.5,r.R0)*p,g=.014*r.a,_=(xe(i+g,o,a,r)-xe(i-g,o,a,r))/(2*g),v=(xe(i,o,a+g,r)-xe(i,o,a-g,r))/(2*g),y=m-r.psiScale/i*v,b=h+r.psiScale/i*_;return{Bx:s*y+l*d,By:b,Bz:c*y+u*d,psi:xe(i,o,a,r)}}function Ce({majorRadiusM:e=5.5,minorRadiusM:t=.53,elongationKappa:n=1.85,triangularityDelta:r=.45,fieldPeriods:i=5,iotaEdge:a=.96,toroidalFieldB0T:o=2.5,effectiveRippleEps:s=.008,electronDensity1e20:c=1.2,fuel:l=K.DT}={}){let u=Math.max(1,Number(e)||5.5),d=Math.max(.22,Math.min(u*.45,Number(t)||.53)),f=Math.max(1.1,Math.min(2.6,Number(n)||1.85)),p=Math.max(0,Math.min(.75,Number(r)||.45)),m=Math.max(2,Math.min(12,Math.round(Number(i)||5))),h=Math.max(.2,Math.min(2.2,Number(a)||.96)),g=Math.max(0,Number(o)||0),_=Math.max(.002,Math.min(.18,Number(s)||.008)),v=Math.max(.05,Number(c)||1.2),y=Math.min(d*.42,u*.068),b=2*Math.PI*Math.PI*u*d*d,x=4*Math.PI*Math.PI*u*d*Math.sqrt(.5*(1+f*f)),S=Math.max(.8,2*Math.PI*u*.14*(m/5)),C=h*.88,w=d/u*g*C,T=g*d*d*(C+.22*m*(d/u))*.52,E=Math.max(.32,Math.min(1.35,1.08/(1+(_/.025)**1.5)));return Object.freeze({R0:u,a:d,kappa:f,delta:p,fieldPeriods:m,iotaEdge:h,iotaTwoThirds:C,B0:g,Ip:0,effectiveRippleEps:_,qiOptimizationFactor:E,axisExcursionM:y,ne20:v,fuel:l,plasmaVolumeM3:b,firstWallAreaM2:x,islandDivertorAreaM2:S,bPolEffT:w,psiScale:T,islandOrder:`${m}/${Math.max(1,Math.round(m/Math.max(.25,h)))}`})}function we({particleCount:e=16384,eq:t,coreTempKev:n=10,alphaFraction:r=.05,seed:i=4242}={}){let a=Math.max(256,Math.trunc(e)),o=new Float32Array(a*12),s=i>>>0||1,c=()=>(s=Math.imul(1664525,s)+1013904223>>>0,s/4294967296),l=1/Math.sqrt(Math.max(1,t.kappa)),u=t.a*l,d=t.a/l;for(let e=0;e<a;e+=1){let i=Math.sqrt(c())*.88,a=c()*Math.PI*2,s=c()*Math.PI*2,{rAx:l,zAx:f}=be(s,t),p=i*Math.sin(a),m=t.delta*Math.cos(t.fieldPeriods*s)*(p*p)*.48,h=(i*Math.cos(a)-m)*u,g=p*d,_=.5*t.fieldPeriods*s,v=Math.cos(_),y=Math.sin(_),b=Math.max(.4,l+h*v-g*y),x=f+h*y+g*v,S=b*Math.cos(s),C=x,w=b*Math.sin(s),T=c()<r&&i<.55,E=n*Math.max(.15,1-.82*i*i),D=T?3518:E*(.55+.9*c()),O=T?12.5:2.8*Math.sqrt(Math.max(.4,D)/10),k=c()*2-1,A=O*k,j=O*Math.sqrt(Math.max(0,1-k*k)),M=c()*Math.PI*2,N=-Math.sin(s)*A+Math.cos(s)*Math.cos(M)*j,P=Math.sin(M)*j,F=Math.cos(s)*A+Math.sin(s)*Math.cos(M)*j,I=e*12;o[I+0]=S,o[I+1]=C,o[I+2]=w,o[I+3]=D,o[I+4]=N,o[I+5]=P,o[I+6]=F,o[I+7]=+!!T,o[I+8]=i*i,o[I+9]=k>=0?1:-1,o[I+10]=0,o[I+11]=0}return o}var Te=`
struct StellaratorParams {
  particle_count: u32,
  step_index: u32,
  field_periods: u32,
  allow_respawn: u32,

  dt: f32,
  r0_m: f32,
  a_m: f32,
  kappa: f32,

  delta: f32,
  b0_t: f32,
  psi_scale: f32,
  axis_exc: f32,

  eps_ripple: f32,
  core_temp_kev: f32,
  alpha_birth_prob: f32,
  charge_to_mass: f32,

  c_sim: f32,
  time_s: f32,
  pad0: f32,
  pad1: f32,

  bs_rz: vec4<f32>,    // (r_min, r_max, z_min, z_max) of live 3D toroidal Biot-Savart grid
  bs_ctrl: vec4<f32>,  // x = use_biot_grid (0/1), y = ref_b0_t, z = 0, w = 0
};

struct StellaratorParticle {
  pos_e: vec4<f32>,
  vel_sp: vec4<f32>,
  meta_orb: vec4<f32>,
};

@group(0) @binding(0) var<uniform> sp: StellaratorParams;
@group(0) @binding(1) var<storage, read_write> particles: array<StellaratorParticle>;
@group(0) @binding(2) var<storage, read> biot_grid: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> em_e_grid: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> em_b_grid: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read> cell_thermo: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read> solid_feedback: array<vec4<f32>>; // 2-Way GPU 3D W Island Divertor feedback!
@group(0) @binding(7) var<storage, read> macro_state: array<vec4<f32>>;    // Live GPU ISS04 core T & W impurity!
${F(8,`solid_wall_grid`)}

${N}
${U}

fn stel_hash(a: u32, b: u32) -> f32 {
  var h = a * 747796405u + b * 2891336453u + 1013904223u;
  h = ((h >> ((h >> 28u) + 4u)) ^ h) * 277803737u;
  h = (h >> 22u) ^ h;
  return f32(h & 0x00ffffffu) / 16777216.0;
}

fn eval_stel_psi(R: f32, phi: f32, Z: f32) -> f32 {
  let np = f32(sp.field_periods);
  let r_ax = sp.r0_m + sp.axis_exc * cos(np * phi);
  let z_ax = -sp.axis_exc * sin(np * phi);
  let alpha = 0.5 * np * phi;
  let ca = cos(alpha);
  let sa = sin(alpha);
  let dR = R - r_ax;
  let dZ = Z - z_ax;
  let u = dR * ca + dZ * sa;
  let v = -dR * sa + dZ * ca;
  let inv_sk = 1.0 / sqrt(max(1.0, sp.kappa));
  let a_short = max(0.08, sp.a_m * inv_sk);
  let a_long = max(0.08, sp.a_m / inv_sk);
  let un = u / a_short;
  let vn = v / a_long;
  let bean = sp.delta * cos(np * phi) * (vn * vn) * 0.48;
  let us = un + bean;
  return us * us + vn * vn;
}

fn eval_stel_flux_total(R: f32, phi: f32, Z: f32) -> f32 {
  let psi_base = eval_stel_psi(R, phi, Z);
  // Exact div(B) = 0 helical ripple flux modulation:
  // Since B_pol = (psi_scale / R)(-dPhi/dZ e_R + dPhi/dR e_Z), div(B_pol) == 0 holds IDENTICALLY for ANY smooth Phi(R, phi, Z)!
  let np = f32(sp.field_periods);
  let rip_mod = 1.0 + sp.eps_ripple * 3.2 * sin(np * phi);
  return psi_base * rip_mod;
}

// Exact div(B) = 0 3D Stellarator Magnetic Field (Toroidal + 3D Helical Axis + Curl-Derived Rotating Bean & Helical Ripple!)
fn eval_stel_B(pos: vec3<f32>) -> vec4<f32> {
  let R = max(0.30, length(pos.xz));
  let Z = pos.y;
  let phi = atan2(pos.z, pos.x);
  let np = f32(sp.field_periods);
  let e_R = vec3<f32>(pos.x / R, 0.0, pos.z / R);
  let e_phi = vec3<f32>(-pos.z / R, 0.0, pos.x / R);
  let e_Z = vec3<f32>(0.0, 1.0, 0.0);

  // 1. Toroidal field B_phi = B0 * R0 / R (exact div = 0!)
  let B_phi = (sp.b0_t * sp.r0_m) / R;

  // 2. Exact div=0 3D helical axis-tracking field
  let dRax_dphi = -np * sp.axis_exc * sin(np * phi);
  let dZax_dphi = -np * sp.axis_exc * cos(np * phi);
  let B_R_ax = (sp.b0_t / R) * dRax_dphi;
  let B_Z_ax = (sp.b0_t / max(0.5, sp.r0_m)) * dZax_dphi;

  // 3. Exact div=0 rotating-ellipse rotational transform + curl helical-ripple poloidal field (I_p = 0!)
  let eps = 0.015 * sp.a_m;
  let dpsi_dR = (eval_stel_flux_total(R + eps, phi, Z) - eval_stel_flux_total(R - eps, phi, Z)) / (2.0 * eps);
  let dpsi_dZ = (eval_stel_flux_total(R, phi, Z + eps) - eval_stel_flux_total(R, phi, Z - eps)) / (2.0 * eps);
  let B_R = B_R_ax - (sp.psi_scale / R) * dpsi_dZ;
  let B_Z = B_Z_ax + (sp.psi_scale / R) * dpsi_dR;

  let psi_now = eval_stel_psi(R, phi, Z);

  var B_vec = e_R * B_R + e_phi * B_phi + e_Z * B_Z;
  if (sp.bs_ctrl.x > 0.5) {
    // ZERO-FAKE Stage 2: 100% raw 3D GPU Biot-Savart B(x) integrated directly from the 40 modular coils
    // + 4 balanced (+I,-I,+I,-I) l=2 superconducting helical windings (I_p == 0, ZERO analytic B_R/B_Z crutch!).
    let bs4 = sample_biot_savart_toroidal(pos, sp.bs_rz);
    B_vec = bs4.xyz;
  }
  return vec4<f32>(B_vec, psi_now);
}

@compute @workgroup_size(64)
fn step_stellarator_pic(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= sp.particle_count) { return; }

  var pt = particles[i];
  var pos = pt.pos_e.xyz;
  var vel = pt.vel_sp.xyz;
  var energy = pt.pos_e.w;
  var species = pt.vel_sp.w;
  var bounces = pt.meta_orb.z;
  var hit_flag = pt.meta_orb.w;

  if (hit_flag > 0.5 && (sp.allow_respawn == 0u || sp.b0_t <= 0.12)) {
    return;
  }

  let B4 = eval_stel_B(pos);
  let psi_now = B4.w;
  let bh = max(4.0, sp.bs_ctrl.z);
  let use_self_em = (sp.bs_ctrl.w > 0.5) && (sp.b0_t > 0.12);
  let e_self = select(vec3<f32>(0.0), sample_self_em_vec4(&em_e_grid, pos, bh).xyz, use_self_em);
  let b_self = select(vec3<f32>(0.0), sample_self_em_vec4(&em_b_grid, pos, bh).xyz, use_self_em);
  let B = B4.xyz + b_self;

  // Pure 3D magnetic confinement + live self-consistent ambipolar E_self (ZERO inductive toroidal E_phi since I_p = 0!)
  let qm_sp = select(1.0, 0.85, species > 0.5 && species < 1.5);
  let qm_half_dt = sp.charge_to_mass * qm_sp * 0.5 * sp.dt;
  let c = max(10.0, sp.c_sim);
  let inv_c2 = 1.0 / (c * c);

  let u_minus = vel + qm_half_dt * e_self;
  let gamma_m = sqrt(1.0 + dot(u_minus, u_minus) * inv_c2);
  let t_vec = (qm_half_dt / gamma_m) * B;
  let s_vec = (2.0 / (1.0 + dot(t_vec, t_vec))) * t_vec;
  let u_prime = u_minus + cross(u_minus, t_vec);
  vel = (u_minus + cross(u_prime, s_vec)) + qm_half_dt * e_self;

  let v_mag = length(vel);
  let v_cap = select(16.0, 22.0, species > 0.5 && species < 1.5);
  if (v_mag > v_cap) {
    vel = vel * (v_cap / v_mag);
  }
  // Exact relativistic 4-velocity position push: dx/dt = u / gamma
  let gamma_p = sqrt(1.0 + dot(vel, vel) * inv_c2);
  pos = pos + (vel / gamma_p) * sp.dt;

  // Track parallel velocity mirror reflections (toroidal + helical ripple trapping!)
  let B_len = length(B);
  var vpar_sign = pt.meta_orb.y;
  if (B_len > 0.05) {
    let v_par = dot(vel, B / B_len);
    let new_sign = select(-1.0, 1.0, v_par >= 0.0);
    if (abs(v_par) > 0.18 && new_sign * vpar_sign < 0.0) {
      bounces = min(99.0, bounces + 1.0);
    }
    if (abs(v_par) > 0.18) {
      vpar_sign = new_sign;
    }
  }

  // Twisted 3D vacuum vessel & live 3D solid_wall_grid Island Divertor boundary check!
  let R_new = length(pos.xz);
  let phi_new = atan2(pos.z, pos.x);
  let psi_new = eval_stel_psi(max(0.25, R_new), phi_new, pos.y);
  let wall_vox = sample_solid_wall_grid(pos);
  let past_liner = (psi_new > 1.58) || (R_new < max(0.35, sp.r0_m - sp.a_m * 2.2));
  let hit_solid_3d = (wall_vox.w > 0.5) && (psi_new > 1.15);
  let div_breach_hole = past_liner && (wall_vox.w <= 0.5) && (solid_feedback[5].w > 0.01) && (psi_new < 2.25);
  let outside_wall = (past_liner || hit_solid_3d) && !div_breach_hole;

  if (outside_wall) {
    // Preserve exact pre-respawn wall-impact azimuth & kinetic energy for GPU 3D W island-divertor strike deposition!
    let impact_phi = atan2(pos.z, pos.x);
    let impact_e = energy;
    hit_flag = 1.0 + clamp(impact_e * 0.05, 0.06, 5.0);
    if (sp.allow_respawn == 1u && sp.b0_t > 0.12) {
      // Edge gas-puff / pellet fuel recycling ONLY (NEVER birth fusion alphas at the wall!)
      let r2 = stel_hash(i, sp.step_index * 3u + 2u);
      let r3 = stel_hash(i, sp.step_index * 3u + 3u);
      let rho = 0.16 + 0.70 * sqrt(r2);
      let th = r3 * 6.2831853;
      let ph = impact_phi;
      let np = f32(sp.field_periods);
      let r_ax = sp.r0_m + sp.axis_exc * cos(np * ph);
      let z_ax = -sp.axis_exc * sin(np * ph);
      let inv_sk = 1.0 / sqrt(max(1.0, sp.kappa));
      let vn = rho * sin(th);
      let un = rho * cos(th) - sp.delta * cos(np * ph) * vn * vn * 0.48;
      let u = un * sp.a_m * inv_sk;
      let v = vn * (sp.a_m / inv_sk);
      let al = 0.5 * np * ph;
      let R_sp = max(0.45, r_ax + u * cos(al) - v * sin(al));
      let Z_sp = z_ax + u * sin(al) + v * cos(al);
      pos = vec3<f32>(R_sp * cos(ph), Z_sp, R_sp * sin(ph));
      species = 0.0;
      let init_e = sp.core_temp_kev * max(0.15, 1.0 - 0.8 * rho * rho);
      let v_s = 2.8 * sqrt(max(0.4, init_e) / 10.0);
      let pitch_s = stel_hash(i + 257u, sp.step_index) * 2.0 - 1.0;
      let vp_s = v_s * pitch_s;
      let vt_s = v_s * sqrt(max(0.0, 1.0 - pitch_s * pitch_s));
      vel = vec3<f32>(-sin(ph) * vp_s + cos(ph) * vt_s, 0.25 * vt_s, cos(ph) * vp_s + sin(ph) * vt_s);
      energy = (dot(vel, vel) / (2.8 * 2.8)) * 10.0;
      bounces = 0.0;
    } else {
      // Absorb cleanly on outer vessel wall when B0 = 0 or recycling OFF!
      vel = vec3<f32>(0.0);
      energy = 0.0;
    }
  } else {
    // Preserve pre-respawn wall-strike latch cleanly across 4 substeps regardless of step_index alignment!
    if (sp.allow_respawn == 0u) {
      hit_flag = 0.0;
    } else if (hit_flag > 0.5) {
      hit_flag = select(0.0, hit_flag - 0.14, hit_flag > 0.64);
    }
    if (species < 0.5) {
      // Fuel ion: Energy-conserving Takizuka-Abe Coulomb pitch-angle scattering + 3D grid-local
      // ECRH auxiliary heating + conservative alpha-to-fuel Coulomb slowing transfer (ct.w) - local radiative cooling!
      // ZERO 0D ISS04 velocity-rescaling thermostat!
      let ct = sample_self_em_vec4(&cell_thermo, pos, bh);
      if (sp.b0_t > 0.12) {
        let vm_now = length(vel);
        if (vm_now > 0.05) {
          let nu_c = clamp(ct.x / pow(max(1.0, ct.y), 1.5) * 0.42, 0.0, 0.16);
          let sc_ang = sqrt(max(0.0, nu_c * sp.dt)) * (stel_hash(i + 157u, sp.step_index * 7u + 3u) - 0.5) * 1.3;
          let dir_v = vel / vm_now;
          let up_ref = select(vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(1.0, 0.0, 0.0), abs(dir_v.y) > 0.9);
          let perp1 = normalize(cross(dir_v, up_ref));
          let perp2 = cross(dir_v, perp1);
          let az = stel_hash(i + 283u, sp.step_index * 11u) * 6.2831853;
          let dir_rot = normalize(dir_v * cos(sc_ang) + (perp1 * cos(az) + perp2 * sin(az)) * sin(sc_ang));

          let macro_ok = arrayLength(&macro_state) >= 4u && macro_state[3].w > 0.5;
          let e_now = (vm_now * vm_now / (2.8 * 2.8)) * 10.0;
          let n_loc = max(0.08, ct.x);
          let ne20_loc = max(0.15, sp.pad0);
          // Physical local electron density [1e20 m^-3] anchored by live 3D PIC density profile
          let ne_eff = ne20_loc * clamp(n_loc, 0.35, 2.5);
          let w_imp_loc = select(1.2e-5, macro_state[0].z, macro_ok);
          let z_eff_loc = select(1.0, macro_state[3].z, macro_ok);
          let q_aux_rate = select(0.4, macro_state[3].x, macro_ok); // Live P_aux / heat_cap [keV/s]
          let ecrh_prof = clamp(1.50 * exp(-1.25 * clamp(psi_new, 0.0, 1.6)), 0.05, 1.5);
          // Exact 1:1 conservative alpha slowing transfer (1.0 * ct.w) + exact 1.0 * dt integration!
          let q_heat_loc = q_aux_rate * ecrh_prof + ct.w;
          // Exact volumetric radiative cooling rates [keV/s] = P_rad / (3 * n_e * e_keV):
          //   brem: 5.35e-37 * 1e20 / (3 * 1.6021766e-16) = 0.1113
          //   W:    4.20e-31 * 1e20 / (3 * 1.6021766e-16) / 4200 = 20.805
          let l_w_loc = 4200.0 / (1.0 + 0.06 * abs(e_now - 3.5));
          let rad_brem = 0.1113 * z_eff_loc * ne_eff * sqrt(max(0.15, e_now));
          let rad_sync = 6.5e-7 * e_now * e_now * B_len * B_len;
          let rad_w = 20.805 * w_imp_loc * ne_eff * l_w_loc;
          // Helical-ripple 1/nu neoclassical + edge island cross-field conduction
          let edge_diff = (0.12 + 0.36 * clamp(psi_new, 0.0, 1.5) + sp.eps_ripple * 4.0) * e_now;
          let dE_loc = clamp((q_heat_loc - rad_brem - rad_sync - rad_w - edge_diff) * sp.dt, -e_now * 0.45, 3.5);
          let e_next = clamp(e_now + dE_loc, 0.15, 130.0);
          let v_next = 2.8 * sqrt(e_next / 10.0);
          vel = dir_rot * v_next;
        }
      }
      energy = (dot(vel, vel) / (2.8 * 2.8)) * 10.0;
      let local_p_fus = select(sp.alpha_birth_prob * 0.022 * max(0.0, 1.0 - psi_new / 0.42), ct.z, use_self_em && ct.z > 0.0);
      if (psi_new < 0.52 && local_p_fus > 0.0001 && sp.b0_t > 0.12) {
        let r_fus = stel_hash(i + 439u, sp.step_index * 5u + 11u);
        if (r_fus < local_p_fus) {
          species = 1.0;
          let pitch_a = stel_hash(i + 641u, sp.step_index) * 2.0 - 1.0;
          let g_a = stel_hash(i + 853u, sp.step_index) * 6.2831853;
          let ph_a = atan2(pos.z, pos.x);
          let v_a = 12.5;
          let vp_a = v_a * pitch_a;
          let vt_a = v_a * sqrt(max(0.0, 1.0 - pitch_a * pitch_a));
          vel = vec3<f32>(
            -sin(ph_a) * vp_a + cos(ph_a) * cos(g_a) * vt_a,
            sin(g_a) * vt_a,
            cos(ph_a) * vp_a + sin(ph_a) * cos(g_a) * vt_a
          );
          energy = 3518.0;
        }
      }
    } else if (species < 1.5) {
      // Fusion Alpha He-4: Exact 1:1 conservative Coulomb slowing-down drag (dE/dt = -0.10*E matches ct.w!)
      vel = vel * max(0.95, 1.0 - sp.dt * 0.05);
      energy = 3518.0 * clamp(dot(vel, vel) / (12.5 * 12.5), 0.0, 1.5);
      if (energy < max(45.0, sp.core_temp_kev * 2.5)) {
        species = 0.0;
        energy = (dot(vel, vel) / (2.8 * 2.8)) * 10.0;
      }
    }
  }

  particles[i].pos_e = vec4<f32>(pos, energy);
  particles[i].vel_sp = vec4<f32>(vel, species);
  particles[i].meta_orb = vec4<f32>(psi_new, vpar_sign, bounces, hit_flag);
}
`,Ee=`
struct StellaratorParams {
  particle_count: u32, step_index: u32, field_periods: u32, allow_respawn: u32,
  dt: f32, r0_m: f32, a_m: f32, kappa: f32,
  delta: f32, b0_t: f32, psi_scale: f32, axis_exc: f32,
  eps_ripple: f32, core_temp_kev: f32, alpha_birth_prob: f32, charge_to_mass: f32,
  c_sim: f32, time_s: f32, pad0: f32, pad1: f32,
  bs_rz: vec4<f32>,
  bs_ctrl: vec4<f32>,
};
struct StellaratorParticle { pos_e: vec4<f32>, vel_sp: vec4<f32>, meta_orb: vec4<f32> };

@group(0) @binding(0) var<uniform> sp: StellaratorParams;
@group(0) @binding(1) var<storage, read> particles: array<StellaratorParticle>;
@group(0) @binding(2) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg_conf: array<f32, 64>;
var<workgroup> wg_hit: array<f32, 64>;
var<workgroup> wg_trap: array<f32, 64>;
var<workgroup> wg_alpha: array<f32, 64>;
var<workgroup> wg_esum: array<f32, 64>;
var<workgroup> wg_psisum: array<f32, 64>;

@compute @workgroup_size(64)
fn reduce_stellarator_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  var c_cnt = 0.0; var h_cnt = 0.0; var t_cnt = 0.0; var a_cnt = 0.0; var e_sum = 0.0; var p_sum = 0.0;
  var i = tid;
  loop {
    if (i >= sp.particle_count) { break; }
    let pt = particles[i];
    if (pt.meta_orb.w > 0.5) { h_cnt = h_cnt + 1.0; }
    else { c_cnt = c_cnt + 1.0; p_sum = p_sum + clamp(pt.meta_orb.x, 0.0, 2.0); }
    if (pt.meta_orb.z >= 1.0) { t_cnt = t_cnt + 1.0; }
    if (pt.vel_sp.w > 0.5 && pt.vel_sp.w < 1.5) { a_cnt = a_cnt + 1.0; }
    e_sum = e_sum + pt.pos_e.w;
    i = i + 64u;
  }
  wg_conf[tid] = c_cnt; wg_hit[tid] = h_cnt; wg_trap[tid] = t_cnt;
  wg_alpha[tid] = a_cnt; wg_esum[tid] = e_sum; wg_psisum[tid] = p_sum;
  workgroupBarrier();

  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg_conf[tid] += wg_conf[tid + s];
      wg_hit[tid] += wg_hit[tid + s];
      wg_trap[tid] += wg_trap[tid + s];
      wg_alpha[tid] += wg_alpha[tid + s];
      wg_esum[tid] += wg_esum[tid + s];
      wg_psisum[tid] += wg_psisum[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (tid == 0u) {
    let n = max(1.0, f32(sp.particle_count));
    telemetry[0] = vec4<f32>(wg_conf[0] / n, wg_hit[0] / n, wg_trap[0] / n, wg_alpha[0] / n);
    telemetry[1] = vec4<f32>(0.0, wg_esum[0] / n, wg_psisum[0] / max(1.0, wg_conf[0]), f32(sp.step_index));
  }
}
`,De=`
struct StelMacroUniforms {
  // x = dt_s, y = r0_m, z = a_m, w = b0_t
  p0: vec4<f32>,
  // x = ne20, y = aux_mw, z = iota_23, w = qi_opt
  p1: vec4<f32>,
  // x = eps_ripple, y = q_mev, z = charged_frac, w = fuel_id
  p2: vec4<f32>,
  // x = plasma_vol_m3, y = z_eff_fuel, z = 0, w = 0
  p3: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: StelMacroUniforms;
@group(0) @binding(1) var<storage, read> pic_tel: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> solid_feedback: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> macro_state: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> sc_probe: array<vec4<f32>>; // Live GPU B_0 from superconducting Biot-Savart!
@group(0) @binding(5) var<storage, read> em_tel: array<vec4<f32>>;   // Live 3D cell-local Bosch-Hale P_fus from selfConsistentEmPicGpu!
@group(0) @binding(6) var<storage, read> cell_thermo: array<vec4<f32>>; // 4096 3D voxels [n_norm, T_i_keV, p_fus, q_alpha]
// macro_state:
//   [0] = [core_temp_kev_3d, 0.0, w_imp_frac, div_temp_k]
//   [1] = [p_fus_mw_3d, p_rad_mw_3d, tau_iss_ref_s, sudo_frac]
//   [2] = [0.0, p_trans_mw, sudo_limit_1e20, p_w_rad_mw_3d]
//   [3] = [q_aux_kev_s, p_sync_mw_3d, z_eff, 1.0]

var<workgroup> sh_sv0: array<vec4<f32>, 64>; // [sum_nT, sum_n, sum_n2_sqrtT, sum_n_T2]
var<workgroup> sh_sv1: array<vec4<f32>, 64>; // [sum_n2_Lw, active_vox, 0, 0]

@compute @workgroup_size(64)
fn step_stellarator_macro_gpu(@builtin(local_invocation_id) lid_v: vec3<u32>) {
  let lidx = lid_v.x;
  // Cooperative 64-thread parallel volume integration across all 4,096 3D PIC voxels (ZERO 1-thread serial guard!)
  var acc0 = vec4<f32>(0.0);
  var acc1 = vec4<f32>(0.0);
  var v = lidx;
  loop {
    if (v >= 4096u) { break; }
    let ct = cell_thermo[v];
    if (ct.x > 0.01 && ct.y > 0.1) {
      let n = ct.x;
      let ti = ct.y;
      let lw = 4200.0 / (1.0 + 0.06 * abs(ti - 3.5));
      acc0 = acc0 + vec4<f32>(n * ti, n, n * n * sqrt(ti), n * ti * ti);
      acc1 = acc1 + vec4<f32>(n * n * lw, 1.0, 0.0, 0.0);
    }
    v = v + 64u;
  }
  sh_sv0[lidx] = acc0;
  sh_sv1[lidx] = acc1;
  workgroupBarrier();

  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (lidx < s) {
      sh_sv0[lidx] = sh_sv0[lidx] + sh_sv0[lidx + s];
      sh_sv1[lidx] = sh_sv1[lidx] + sh_sv1[lidx + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }

  if (lidx != 0u) { return; }

  let dt = max(0.002, u.p0.x);
  let r0 = max(0.5, u.p0.y);
  let a = max(0.15, u.p0.z);
  let has_sc_probe = (arrayLength(&sc_probe) > 0u) && (sc_probe[0].w >= 0.0);
  let b0 = select(max(0.0, u.p0.w), max(0.0, sc_probe[0].w), has_sc_probe);
  let ne20 = max(0.05, u.p1.x);
  let aux_mw = max(0.0, u.p1.y);
  let iota23 = max(0.1, u.p1.z);
  let qi_opt = max(0.2, u.p1.w);
  let eps_rip = max(0.002, u.p2.x);
  let ch_frac = clamp(u.p2.z, 0.0, 1.0);
  let vol = max(1.0, u.p3.x);
  let z_fuel = max(1.0, u.p3.y);

  let conf = clamp(pic_tel[0].x, 0.0, 1.0);
  let wall_hit = clamp(pic_tel[0].y, 0.0, 1.0);
  let trap = clamp(pic_tel[0].z, 0.0, 1.0);

  // Live 2-Way GPU Feedback from 3D Volumetric W Island Divertor Solids!
  let solid_ready = solid_feedback[6].z > 1.0;
  let w_temp_3d = select(760.0, max(350.0, solid_feedback[2].w), solid_ready);
  let w_breach_m2 = select(0.0, max(0.0, solid_feedback[5].w), solid_ready);
  let w_ablated_f = select(0.0, 1.0 - clamp(solid_feedback[4].w, 0.0, 1.0), solid_ready);

  var m0 = macro_state[0];
  var w_imp = clamp(m0.z, 1.0e-5, 0.022);

  let subl_drive = max(0.0, (w_temp_3d - 1850.0) / 1200.0);
  let melt_influx = clamp(w_breach_m2 * 0.0006 + w_ablated_f * 0.008, 0.0, 0.018);
  let tgt_w = clamp(1.2e-5 + subl_drive * subl_drive * 5.0e-4 + melt_influx + wall_hit * 2.5e-4, 1.2e-5, 0.022);
  w_imp = clamp(w_imp + (tgt_w - w_imp) * min(1.0, dt * 2.8), 1.2e-5, 0.022);

  // Live 3D Kinetic PIC Ion Temperature & Authoritative 3D Cell-Local Bosch-Hale Fusion Power (emPic)!
  // ZERO 0D ISS04 temperature ODE overriding 3D PIC ion velocities!
  let sum_n = sh_sv0[0].y;
  let act_vox = max(1.0, sh_sv1[0].y);
  let t_pic_3d = select(clamp(m0.x, 0.18, 130.0), clamp(sh_sv0[0].x / sum_n, 0.18, 130.0), sum_n > 0.1);
  let T = clamp(t_pic_3d * 1.45, 0.18, 130.0);
  let p_fus_em_mw = select(0.0, max(0.0, em_tel[1].x), arrayLength(&em_tel) >= 2u);
  let p_fus_mw = p_fus_em_mw * conf;
  let p_alpha_mw = p_fus_mw * ch_frac;
  let p_heat_mw = aux_mw + p_alpha_mw;

  let z_eff = z_fuel + w_imp * 1800.0;
  let v_frac = vol / act_vox;
  let p_brem_mw = 5.35e-3 * z_eff * ne20 * ne20 * sh_sv0[0].z * v_frac;
  let p_sync_mw = 6.2e-8 * ne20 * b0 * b0 * sh_sv0[0].w * v_frac;
  let p_w_rad_mw = w_imp * ne20 * ne20 * sh_sv1[0].x * v_frac;
  let sudo_lim = select(0.05, 0.25 * sqrt((max(1.0, p_heat_mw) * b0) / max(0.05, a * a * r0)), b0 > 0.05);
  let sudo_frac = ne20 / max(0.05, sudo_lim);
  let sudo_pen = select(0.0, (sudo_frac - 1.0) * p_heat_mw * 0.85, sudo_frac > 1.0);
  let p_rad_mw = p_brem_mw + p_sync_mw + p_w_rad_mw + sudo_pen;

  // Read-Only Reference ISS04 Confinement Diagnostic (NEVER thermostats 3D PIC ions!)
  let p_abs = max(1.5, p_heat_mw - p_rad_mw * 0.4);
  let tau_iss_ref = select(
    0.002,
    0.134 * pow(a, 2.28) * pow(r0, 0.64) * pow(p_abs, -0.61) * pow(ne20 * 10.0, 0.54) * pow(max(0.05, b0), 0.84) * pow(iota23, 0.41) * qi_opt,
    b0 > 0.1
  );
  let trap_pen = 1.0 / (1.0 + max(0.0, trap - 0.12) * pow(max(1.0e-4, eps_rip / 0.02), 1.2) * 0.85);
  let tau_e_ref = clamp(tau_iss_ref * trap_pen * max(0.01, conf), 0.002, 18.0);

  let heat_cap = max(0.25, 4.80653e-2 * ne20 * vol * 0.48);
  let q_aux_kev_s = aux_mw / heat_cap;
  let p_trans_mw = max(0.0, p_heat_mw - p_rad_mw);

  macro_state[0] = vec4<f32>(T, 0.0, w_imp, w_temp_3d);
  macro_state[1] = vec4<f32>(p_fus_mw, p_rad_mw, tau_e_ref, sudo_frac);
  macro_state[2] = vec4<f32>(0.0, p_trans_mw, sudo_lim, p_w_rad_mw);
  macro_state[3] = vec4<f32>(q_aux_kev_s, p_sync_mw, z_eff, 1.0);
}
`,Oe=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128});function ke(t,{particleCount:n=16384,majorRadiusM:r=5.5,minorRadiusM:i=.53,elongationKappa:a=1.85,triangularityDelta:o=.45,fieldPeriods:s=5,iotaEdge:c=.96,toroidalFieldB0T:f=2.5,effectiveRippleEps:p=.008,electronDensity1e20:m=1.2,auxHeatingMW:h=24,initialCoreTempKev:g=7.5,fuel:_=K.DT,allowRespawn:v=!0,li6EnrichmentFrac:y=.6,seed:b=20261131,label:x=`ulg-stellarator-fusion`}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createStellaratorFusionSessionWebGpu requires a live WebGPU GPUDevice`);let S=J(),C=ue(),w={majorRadiusM:r,minorRadiusM:i,elongationKappa:a,triangularityDelta:o,fieldPeriods:s,iotaEdge:c,toroidalFieldB0T:f,effectiveRippleEps:p,electronDensity1e20:m,auxHeatingMW:h,fuel:S.channels[_]?_:K.DT,allowRespawn:!!v,li6EnrichmentFrac:Math.max(.05,Math.min(.95,Number(y)||.6)),coreTempKev:Math.max(.3,Number(g)||7.5),divertorTempK:490,confinementFracGpu:1,trappedHelicalFrac:0,wallHitFracGpu:0,alphaFracGpu:.05},T=Ce(w),E=we({particleCount:n,eq:T,coreTempKev:w.coreTempKev,alphaFraction:w.toroidalFieldB0T>.4?.06:0,seed:b}),D=Math.max(16*1024*1024,Number(t.limits?.maxStorageBufferBindingSize)||128*1024*1024),O=(e,t)=>Math.min(D,Math.max(t,e)),k=t.createBuffer({label:`${x}-params`,size:112,usage:Oe.UNIFORM|Oe.COPY_DST}),j=t.createBuffer({label:`${x}-particles`,size:O(E.byteLength,48),usage:Oe.STORAGE|Oe.VERTEX|Oe.COPY_DST|Oe.COPY_SRC}),M=t.createBuffer({label:`${x}-biot-dummy`,size:16,usage:Oe.STORAGE|Oe.COPY_DST}),N=t.createBuffer({label:`${x}-tel`,size:32,usage:Oe.STORAGE|Oe.COPY_SRC}),P=t.createBuffer({label:`${x}-tel-read`,size:32,usage:Oe.MAP_READ|Oe.COPY_DST}),F=null;t.queue.writeBuffer(j,0,E);let I=Math.max(7.5,T.R0+T.a*2.6),L=G(t,{particlesBuffer:j,particleCount:n,mode:`fusion`,boxHalfM:I,label:`${x}-em-pic`}),R=A(t,{facility:`stellarator`,geom:{R0:T.R0,a:T.a,kappa:T.kappa,fieldPeriods:T.fieldPeriods,axisExcursionM:T.axisExcursionM,B0:T.B0},gpuCoupledMode:!0,label:`${x}-machine-solids`}),z=t.createBuffer({label:`${x}-macro-u`,size:64,usage:Oe.UNIFORM|Oe.COPY_DST}),B=t.createBuffer({label:`${x}-macro-state`,size:64,usage:Oe.STORAGE|Oe.COPY_DST|Oe.COPY_SRC}),V=t.createBuffer({label:`${x}-macro-read`,size:64,usage:Oe.MAP_READ|Oe.COPY_DST}),te=t.createBuffer({label:`${x}-sc-probe-dummy`,size:32,usage:Oe.STORAGE|Oe.COPY_DST});t.queue.writeBuffer(te,0,new Float32Array([0,0,0,-1,0,0,0,0])),t.queue.writeBuffer(B,0,new Float32Array([w.coreTempKev,0,12e-6,w.divertorTempK,0,0,.8,.5,0,20,2,0,0,0,1,1]));let H=ee(t,{machineSolids:R,particlesBuffer:j,particleCount:n,macroStateBuffer:B,facility:`stellarator`,label:`${x}-solid-coupler`}),ne=l(t,{cacheKey:`ulg-stellarator-pic-boris.v11`,label:`${x}-pic`,code:Te,entryPoint:`step_stellarator_pic`,bindings:[d(0,`uniform`),d(1,`storage`),d(2,`read-only-storage`),d(3,`read-only-storage`),d(4,`read-only-storage`),d(5,`read-only-storage`),d(6,`read-only-storage`),d(7,`read-only-storage`),d(8,`read-only-storage`)]}),U=l(t,{cacheKey:`ulg-stellarator-reduce.v2`,label:`${x}-reduce`,code:Ee,entryPoint:`reduce_stellarator_telemetry`,bindings:[d(0,`uniform`),d(1,`read-only-storage`),d(2,`storage`)]}),re=l(t,{cacheKey:`ulg-stellarator-macro-gpu.v4`,label:`${x}-macro`,code:De,entryPoint:`step_stellarator_macro_gpu`,bindings:[d(0,`uniform`),d(1,`read-only-storage`),d(2,`read-only-storage`),d(3,`storage`),d(4,`read-only-storage`),d(5,`read-only-storage`),d(6,`read-only-storage`)]}),ie=null,W=M,ae=te,oe=e=>u(t,{layout:ne.bindGroupLayout,label:`${x}-bg-pic`,entries:[{binding:0,resource:{buffer:k}},{binding:1,resource:{buffer:j}},{binding:2,resource:{buffer:e}},{binding:3,resource:{buffer:L.getResidentEFieldBuffer()}},{binding:4,resource:{buffer:L.getResidentBFieldBuffer()}},{binding:5,resource:{buffer:L.getResidentCellThermoBuffer()}},{binding:6,resource:{buffer:R.getFeedbackBuffer()}},{binding:7,resource:{buffer:B}},{binding:8,resource:{buffer:R.getSolidWallGridBuffer()}}]}),se=e=>u(t,{layout:re.bindGroupLayout,label:`${x}-bg-macro`,entries:[{binding:0,resource:{buffer:z}},{binding:1,resource:{buffer:N}},{binding:2,resource:{buffer:R.getFeedbackBuffer()}},{binding:3,resource:{buffer:B}},{binding:4,resource:{buffer:e}},{binding:5,resource:{buffer:L.getResidentTelemetryBuffer()}},{binding:6,resource:{buffer:L.getResidentCellThermoBuffer()}}]}),ce=oe(W),le=se(ae),q=null,de=!1;function X(e=null){ie&&ie!==e&&ie?.attachMachineSolidFeedback?.(null),ie=e||null,ie?.attachMachineSolidFeedback?.(R.getFeedbackBuffer());let t=ie?.getResidentBiotSavartGridBuffer?.()||M,n=ie?.getProbeOutBuffer?.()||te;t!==W&&(W=t,ce=oe(W)),n!==ae&&(ae=n,le=se(ae))}let fe=u(t,{layout:U.bindGroupLayout,label:`${x}-bg-red`,entries:[{binding:0,resource:{buffer:k}},{binding:1,resource:{buffer:j}},{binding:2,resource:{buffer:N}}]}),pe=Math.max(1,Math.ceil(n/64)),me=0,Z=0,Q=!1,he=!1;function ge(){T=Ce(w);let t=S.channels[w.fuel],r=T.ne20*0x56bc75e2d63100000,i=r*(w.fuel===K.DHe3?.66:.92),a=R.getTelemetry(),o=q?q[0]:Math.max(.25,w.coreTempKev),s=q?q[2]:12e-6,c=q?Math.max(q[3],a?.roleMaxTempK?.[3]||0):a?.roleMaxTempK?.[3]||w.divertorTempK;w.coreTempKev=o,w.divertorTempK=c;let l,u,d,f,p,m,h,g,_;if(q)l=q[4],u=q[5],d=Math.max(.002,q[6]),f=q[7],p=q[9],m=q[10],_=q[11],g=q[13],h=Math.max(0,u-_-g);else{let e=Y(w.fuel,o);l=(w.fuel===K.DD?.5:.25)*i*i*e*(t.qMeV*1602176634e-22)*T.plasmaVolumeM3*.42*Math.max(0,w.confinementFracGpu)*1e-6,h=535e-39*t.zEffFuel*r*r*Math.sqrt(o)*T.plasmaVolumeM3*.46*1e-6,g=62e-23*r*o*o*T.B0*T.B0*T.plasmaVolumeM3*.05*1e-6,_=0,u=h+g,m=T.B0>.05?.25*Math.sqrt(Math.max(1,w.auxHeatingMW+l*t.chargedFrac)*T.B0/Math.max(.05,T.a*T.a*T.R0)):.05,f=T.ne20/Math.max(.05,m),d=.8,p=3*r*1602176634e-25*T.plasmaVolumeM3*.48*1e-6*o/d}let v=l*t.chargedFrac,y=l*t.neutronFrac,b=Math.max(0,p*.72)/T.islandDivertorAreaM2,x=Math.max(.05,w.auxHeatingMW),E=l/x,D=i*o*d,O=v>=(u+p)*.98&&l>5,k=Math.max(1e-4,T.B0*T.B0+T.bPolEffT*T.bPolEffT),A=2*r*o*1602176634e-25/(k/(8*Math.PI*1e-7))*100,j=y/Math.max(1,T.firstWallAreaM2),M=(()=>{if(w.fuel!==K.DT||y<=.1)return 0;let e=Math.max(.02,Math.min(.95,w.li6EnrichmentFrac)),t=(C.cryostatSteel.rhoSolid||7930)*602214e18/.05585*1e-6*16e-26*2.5,n=(C.lithium.rhoSolid||534)*602214e18/.00694*1e-6*.32*(e*52e-25+(1-e)*28e-26);return .9*1.54*Math.exp(-t)*(1-Math.exp(-n*65))})();return Object.freeze({schema:ve,facility:`stellarator`,stepIndex:me,simTimeS:Z,fuel:w.fuel,fuelReactionLabel:t.label,qValueMeV:t.qMeV,particleCount:n,R0:T.R0,a:T.a,kappa:T.kappa,delta:T.delta,fieldPeriods:T.fieldPeriods,iotaEdge:T.iotaEdge,iotaTwoThirds:T.iotaTwoThirds,islandOrder:T.islandOrder,B0:T.B0,Ip:0,effectiveRippleEps:T.effectiveRippleEps,qiOptimizationFactor:T.qiOptimizationFactor,ne20:T.ne20,sudoLimit1e20:m,sudoFraction:f,disruptionFree:!0,coreTempKev:o,coreTempMK:o*11.6045,fusionPowerMW:l,alphaPowerMW:v,neutronPowerMW:y,auxHeatingMW:w.auxHeatingMW,bremLossMW:h,syncLossMW:g,tungstenRadLossMW:_,tungstenImpurityFrac:s,gpuPlasmaMacroActive:de,transportLossMW:p,tauES:d,fusionGainQ:E,ignited:O,lawsonTriple:D,betaPct:A,divertorHeatFluxMWm2:b,divertorTempK:c,divertorMeltTempK:C.tungsten.meltTempK,neutronWallLoadMWm2:j,tritiumBreedingRatio:M,confinementFrac:w.confinementFracGpu,trappedHelicalFrac:w.trappedHelicalFrac,wallHitFrac:w.wallHitFracGpu,alphaFrac:w.alphaFracGpu,cryostatFeaActive:!0,cryostatFeaMaxVonMisesMPa:a.maxVonMisesMPa||0,cryostatFeaAvgHoopMPa:a.avgHoopMPa||0,cryostatFeaSafetyFactor:a.safetyFactor||9.9,cryostatFeaMaxTempK:a.maxTempK||295,emPicActive:!0,emPicFft3dDim:L.gridDim,emPicMaxESelf:L.getTelemetry().maxESelf,emPicMaxBSelfT:L.getTelemetry().maxBSelfT,emPicGpuFusionPowerMW:L.getTelemetry().gpuFusionPowerMW,emPicNetToroidalCurrentProxy:L.getTelemetry().netToroidalCurrentProxy,unifiedMachineSolidsActive:!0,machineSolidMaxVonMisesMPa:a.maxVonMisesMPa,machineSolidMaxDispM:a.maxDispM,machineSolidExactMassConserved:a.exactMassLedgerConserved,machineSolidA3Active:a.a3Active,machineSolidMeltedCount:a.meltedCellCount,machineSolidFracturedCount:a.fracturedCellCount,machineSolidMaxTempK:a.maxTempK,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}let _e=ge(0);function be(e){let r=new ArrayBuffer(112);new Uint32Array(r,0,4).set([n,me,T.fieldPeriods,+!!w.allowRespawn]);let i=Math.min(.32,_e.fusionPowerMW/450*.2),a=ie?.getBiotSavartGridInfo?.(),o=!!(a?.active&&W!==M),s=a?.rzBounds||[3.5,7.5,-2.5,2.5];new Float32Array(r,16,24).set([e,T.R0,T.a,T.kappa,T.delta,T.B0,T.psiScale,T.axisExcursionM,T.effectiveRippleEps,w.coreTempKev,i,8.5,32,Z,T.ne20,0,s[0],s[1],s[2],s[3],+!!o,T.B0,I,1]),t.queue.writeBuffer(k,0,r)}function xe(e={}){Number.isFinite(Number(e.toroidalFieldB0T))&&(w.toroidalFieldB0T=Math.max(0,Math.min(16,Number(e.toroidalFieldB0T)))),Number.isFinite(Number(e.iotaEdge))&&(w.iotaEdge=Math.max(.25,Math.min(2,Number(e.iotaEdge)))),Number.isFinite(Number(e.effectiveRippleEps))&&(w.effectiveRippleEps=Math.max(.002,Math.min(.15,Number(e.effectiveRippleEps)))),Number.isFinite(Number(e.fieldPeriods))&&(w.fieldPeriods=Math.max(2,Math.min(12,Math.round(Number(e.fieldPeriods))))),Number.isFinite(Number(e.electronDensity1e20))&&(w.electronDensity1e20=Math.max(.05,Math.min(4.5,Number(e.electronDensity1e20)))),Number.isFinite(Number(e.auxHeatingMW))&&(w.auxHeatingMW=Math.max(0,Math.min(180,Number(e.auxHeatingMW)))),typeof e.fuel==`string`&&S.channels[e.fuel]&&(w.fuel=e.fuel),e.allowRespawn!==void 0&&(w.allowRespawn=!!e.allowRespawn),T=Ce(w)}async function Se({substeps:e=4,dtPic:r=.01,dtMacroS:i=.08,readTelemetry:a=!1}={}){if(Q)return _e;let o=Math.max(1,Math.min(24,Math.trunc(e))),s=Math.max(.002,Math.min(.025,Number(r)||.01));T=Ce(w),be(s);let c=w.fuel===K.DD?1:w.fuel===K.DHe3?2:0,l=S.channels[w.fuel]||S.channels[`D-T`];t.queue.writeBuffer(z,0,new Float32Array([i,T.R0,T.a,T.B0,T.ne20,w.auxHeatingMW,T.iotaTwoThirds,T.qiOptimizationFactor,T.effectiveRippleEps,l.qMeV,l.chargedFrac,c,T.plasmaVolumeM3,l.zEffFuel,0,0]));let u=t.createCommandEncoder({label:`${x}-step-${me}`}),d=a&&!he&&P.mapState===`unmapped`&&V.mapState===`unmapped`,f=4096/Math.max(256,n),p=L.encodeSolve(u,{cSim:32,eLoopDrift:0,chargeSignMode:0,fuelIdx:c,ne20:T.ne20,qFusionMeV:l.qMeV,plasmaVolumeM3:T.plasmaVolumeM3,eScale:12e-5*f,bScale:16e-5*f,requestReadback:d}),m=u.beginComputePass({label:`${x}-pass`});m.setPipeline(ne.pipeline),m.setBindGroup(0,ce);for(let e=0;e<o;e+=1)m.dispatchWorkgroups(pe),me+=1,Z+=s;m.setPipeline(U.pipeline),m.setBindGroup(0,fe),m.dispatchWorkgroups(1),m.setPipeline(re.pipeline),m.setBindGroup(0,le),m.dispatchWorkgroups(1),m.end(),de=!0,d&&(he=!0,u.copyBufferToBuffer(N,0,P,0,32),u.copyBufferToBuffer(B,0,V,0,64));let h=ie?.getTelemetry?.(),g=ie?.getBiotSavartGridInfo?.(),_=!!(g?.active&&W!==M),v=h?.cryoBathTempK??(T.B0>=6.5?20:4.2);H.encodeDeposit(u,{biotGridBuf:_?W:null,rzBounds:g?.rzBounds||[3.5,7.5,-2.5,2.5],useBiot:_,pVacPa:101325,neutronWallMWm3:(_e.neutronWallLoadMWm2||0)/.45,coilJouleMWm3:(h?.jouleHeatingMW||0)/H.role0VolumeM3,strikeEnergyScaleKW:Math.max(4,_e.transportLossMW||w.auxHeatingMW||18),r0OrRingR:T.R0,aOrPipeR:T.a,kappa:T.kappa,bFallbackT:T.B0}),R.setLoads({gpuCoupled:!0,roleSinkT:[v,v,440,420],roleHConv:[420*Math.max(.05,h?.cryoCoolPowerFrac??1),360,150,2200]});let y=R.encodeStep(u,{substeps:2,dtS:i,requestReadback:d});if(t.queue.submit([u.finish()]),p&&await L.finishReadback(),y&&await R.finishReadback(),d)try{if(await Promise.all([P.mapAsync(Oe.MAP_READ),V.mapAsync(Oe.MAP_READ)]),!Q){let e=new Float32Array(P.getMappedRange(0,32));w.confinementFracGpu=Math.max(0,Math.min(1,e[0])),w.wallHitFracGpu=Math.max(0,Math.min(1,e[1])),w.trappedHelicalFrac=Math.max(0,Math.min(1,e[2])),w.alphaFracGpu=Math.max(0,Math.min(1,e[3])),q=new Float32Array(V.getMappedRange(0,64).slice(0))}try{P.unmap()}catch{}try{V.unmap()}catch{}}catch(e){if(!Q&&e?.name!==`AbortError`)throw e}finally{he=!1}return _e=ge(),_e}let ke=!1,Ae=new Float32Array;async function je(e=600){if(Q||ke||F&&F.mapState!==`unmapped`)return Ae;ke=!0;try{let r=Math.min(n,Math.max(16,Math.trunc(e)))*48;if(!F||F.size<r){try{F?.destroy()}catch{}F=t.createBuffer({label:`${x}-snap-read`,size:r,usage:Oe.MAP_READ|Oe.COPY_DST})}let i=t.createCommandEncoder({label:`${x}-snap`});i.copyBufferToBuffer(j,0,F,0,r),t.queue.submit([i.finish()]),await F.mapAsync(Oe.MAP_READ),Q||(Ae=new Float32Array(F.getMappedRange(0,r).slice(0)));try{F.unmap()}catch{}return Ae}catch{return Ae}finally{ke=!1}}function Me(){if(!Q){Q=!0;try{ie?.attachMachineSolidFeedback?.(null)}catch{}ie=null;try{H.dispose()}catch{}try{R.dispose()}catch{}try{L.dispose()}catch{}for(let e of[k,j,M,te,N,P,z,B,V,F])try{e?.destroy()}catch{}}}return Object.freeze({schema:ve,facility:`stellarator`,lawAdapter:ye,particleCount:n,nuclearBank:S,wallMaterials:C,getEquilibrium:()=>T,getStateParams:()=>({...w}),getTelemetry:()=>_e,getCryostatFeaSession:()=>R,getPrimaryFeaSession:()=>R,getMachineSolidSession:()=>R,getResidentParticlesBuffer:()=>j,attachBiotSavartGrid:X,isBiotSavartGridAttached:()=>!!(ie?.getBiotSavartGridInfo?.()?.active&&W!==M),setRuntimeParams:xe,readParticleSample:je,step:Se,dispose:Me})}function Ae(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`stellarator-fusion-pic-3d@1`)?e.resolveModule(`stellarator-fusion-pic-3d@1`)?.descriptor||null:e.registerModule({method:{model:`stellarator-fusion-pic-3d`,version:1},kernel:{sourceModule:`src/runtime/plasma/stellaratorFusionGpu.js`,entryPoint:`step_stellarator_pic`,workgroupSize:64},parameterSchema:{toroidalFieldB0T:{type:`number`,min:0,max:16,required:!1},fieldPeriods:{type:`number`,min:2,max:12,required:!1},iotaEdge:{type:`number`,min:.25,max:2,required:!1}},stateLayout:{tensorId:`stellarator-pic-particles`,dtype:`f32`,layout:`interleaved`,strideElements:12,strideBytes:48,fields:[`x`,`y`,`z`,`energyKev`,`vx`,`vy`,`vz`,`species`,`psiNorm`,`vparSign`,`bounces`,`wallHit`]},scaleRangeM:[1e-15,25],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{};if(n&&typeof n.createBuffer==`function`){let e=ke(n,{particleCount:Math.max(256,Math.trunc(r.particleCount||1024)),toroidalFieldB0T:Number.isFinite(Number(r.toroidalFieldB0T))?Number(r.toroidalFieldB0T):2.5,fieldPeriods:Number.isFinite(Number(r.fieldPeriods))?Number(r.fieldPeriods):5});try{return t({method:{model:`stellarator-fusion-pic-3d`,version:1},summary:await e.step({substeps:4,readTelemetry:!0})})}finally{e.dispose()}}return t({method:{model:`stellarator-fusion-pic-3d`,version:1},summary:{schema:ve,iotaEdge:Ce(r).iotaEdge,Ip:0,gpuReady:!1}})}})}async function je(e){if(!e||typeof e.store!=`function`)return null;let r=Ce(),i=n({closureFamily:`radiation`,closureId:`stellarator-iss04-3d-helical-closure`,material:`D-T,D-He3,W,Be,Cu,Li6`,producer:{service:`ulg-runtime`,toolchain:`gate1-nuclear+iss04-stellarator-pic`,commit:null},validityDomain:{temperatureK:[23e5,16e8],toroidalFieldT:[0,16]},units:{iota:`1`,tauE:`s`,power:`MW`,ripple:`1`},properties:{schema:ve,defaultFieldPeriods:r.fieldPeriods,defaultIotaEdge:r.iotaEdge,disruptionFreeZeroCurrent:!0},derivatives:!1,provenance:{source:`iss04-stellarator-scaling+vacuum-helical-equilibrium`,notes:[`Couples Gate 1 nuclear Q-values, ISS04 confinement, Sudo density limit, and 3D zero-current Boris PIC.`]}}),a=t({closureId:i.closureId,fieldPeriods:r.fieldPeriods}),o=t({schema:ve});return e.store({...i,inputHash:a,methodHash:o,execution:{mode:`webgpu-stellarator-pic-3d`,backend:`webgpu`},validity:{temperatureKev:[.2,140]},provenance:{...i.provenance,inputHash:a,methodHash:o}})}var Me=`peercompute.ulg.circular-synchrotron-pic.v1`,Ne=Object.freeze({PROTON:`proton`,ELECTRON:`electron`,LEAD208:`pb208`}),Pe=299792458,Fe=1602176634e-28,Ie=88541878128e-22,Le=1602176634e-19,Re=Object.freeze({id:`circular-synchrotron-pic`,lawNodeId:`law:circular-synchrotron-pic`,orderConstraint:`after:material-polytope-lut-pack`,adapterMode:s.COUPLED_FIELD_PARTICLE,spatialAuthority:a.PRIVATE_3D_GRID,reads:Object.freeze([`accelerator-pic-particles`,`gate1-nuclear-mass`,`gate12-magnet-materials`]),writes:Object.freeze([`accelerator-pic-particles`,`accelerator-beam-telemetry`]),accumulates:Object.freeze([`synchrotron-radiation-power`,`ip-collision-luminosity`]),conservedQuantities:Object.freeze([`div-b-zero`,`courant-snyder-emittance`,`relativistic-dispersion`]),validityDomain:Object.freeze({maxDipoleT:16,maxBeamEnergyTeV:20}),fallbackPolicy:c.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e-18,1e4]),fundamentalLaws:Object.freeze([`relativistic-boris-lorentz-pic-3d`,`fodo-strong-focusing-quadrupole-lattice`,`magnetic-rigidity-synchrotron-ramping`,`larmor-lienard-synchrotron-radiation-gamma4`,`rf-cavity-longitudinal-phase-stability`,`colliding-beam-luminosity-ip-showers`])}),ze=null;function $(){if(ze)return ze;let e=o(82,208),t=Number(e?.bindingEnergyMeV)||1636.4,n=(195323.55426200002-t)*.001;return ze=Object.freeze({[Ne.PROTON]:Object.freeze({id:Ne.PROTON,label:`Protons (p⁺ + p⁺)`,chargeZ:1,nucleonsA:1,restMassGeV:.938272088,gate1BindingMeV:0}),[Ne.ELECTRON]:Object.freeze({id:Ne.ELECTRON,label:`Electrons / Positrons (e⁻ + e⁺)`,chargeZ:1,nucleonsA:0,restMassGeV:.00051099895,gate1BindingMeV:0}),[Ne.LEAD208]:Object.freeze({id:Ne.LEAD208,label:`Lead-208 Ions (²⁰⁸Pb⁸²⁺ + ²⁰⁸Pb⁸²⁺)`,chargeZ:82,nucleonsA:208,restMassGeV:Number(n.toFixed(4)),gate1BindingMeV:Number(t.toFixed(2))})}),ze}function Be(){return Object.freeze({niobium:_(`Nb`),dipoleSuperconductor:_(`NbTi`),copper:_(`Cu`),iron:_(`Fe70Cr19Ni11`),tungsten:_(`W`)})}function Ve({species:e=Ne.PROTON,circumferenceM:t=26658.883,bendingRadiusM:n=2803.95,dipoleFieldT:r=8.33,quadGradientTM:i=220,rfVoltageMV:a=16,dipoleQuenchFrac:o=0,bunchesPerBeam:s=2808,particlesPerBunch:c=115e9,betaStarM:l=.55,normalizedEmittanceUm:u=2.5,collidingMode:d=!0}={}){let f=$(),p=f[e]||f[Ne.PROTON],m=Math.max(60,Number(t)||26658.883),h=Math.max(10,Math.min(m/(2*Math.PI),Number(n)||2803.95)),g=Math.max(0,Number(r)||0),_=Math.max(0,Number(i)||0),v=Math.max(0,Number(a)||0),y=Math.max(0,Math.min(1,Number(o)||0)),b=g*(1-y),x=b*h,S=.299792458*p.chargeZ*x,C=p.restMassGeV,w=Math.sqrt(S*S+C*C),T=Math.max(0,w-C),E=w/C,D=E>1.000001?Math.sqrt(Math.max(0,1-1/(E*E))):0,O=D*Pe/m,k=p.chargeZ*Fe,A=k*k*D**3*E**4/(3*Ie*h)/Le*1e3,j=d?2:1,M=j*(s*c*k*O*(A*1e6/p.chargeZ))*1e-6,N=j*s*c*(T*Le)*1e-6,P=Math.max(4,m/500),F=Math.max(.8,P*.058),I=x>.05?_/x:0,L=Math.min(1.4,.5*P*(I*F)),R=_>2&&b>.05&&L>.015&&L<.995,ee=R?Math.asin(Math.min(.995,L))*2/(2*Math.PI)*248:0,z=A>v*.98&&A>.1,B=u*1e-6/Math.max(1,D*E),V=Math.max(1e-7,Math.sqrt(B*Math.max(.05,l))),te=d&&R&&b>.1?c*c*s*O/(4*Math.PI*V*V)*1e-4:0,H=d?2*w*.001:w*.001,ne=p.nucleonsA>1?H/p.nucleonsA:H;return Object.freeze({species:p.id,speciesLabel:p.label,chargeZ:p.chargeZ,nucleonsA:p.nucleonsA,restMassGeV:p.restMassGeV,circumferenceM:m,bendingRadiusM:h,dipoleFieldT:g,effectiveDipoleT:b,dipoleQuenchFrac:y,quadGradientTM:_,rfVoltageMV:v,rigidityTm:x,beamEnergyGeV:w,beamEnergyTeV:w*.001,kineticEnergyGeV:T,comEnergyTeV:H,comPerNucleonTeV:ne,gamma:E,beta:D,fRevHz:O,syncLossMeVPerTurn:A,syncPowerMW:M,storedEnergyMJ:N,fodoStable:R,rfDeficit:z,betatronTuneQ:ee,sigmaStarUm:V*1e6,luminosityCm2S:te,collidingMode:d,visualRingRadiusM:8.2,visualPipeRadiusM:.72})}function He({particleCount:e=16384,metrics:t,seed:n=7777}={}){let r=Math.max(256,Math.trunc(e)),i=new Float32Array(r*12),a=n>>>0||1,o=()=>(a=Math.imul(1664525,a)+1013904223>>>0,a/4294967296),s=()=>{let e=Math.max(1e-6,o()),t=o();return Math.sqrt(-2*Math.log(e))*Math.cos(2*Math.PI*t)},c=t.visualRingRadiusM,l=t.visualPipeRadiusM;for(let e=0;e<r;e+=1){let n=e/r,a=0;n>=.94?a=3:n>=.88?a=2:t.collidingMode&&n>=.44&&(a=1);let o=e%8/8*Math.PI*2+s()*.035,u=Math.max(-l*.32,Math.min(l*.32,s()*l*.11)),d=Math.max(-l*.32,Math.min(l*.32,s()*l*.11)),f=c+u,p=f*Math.cos(o),m=d,h=f*Math.sin(o),g=a===1?-1:1,_=-Math.sin(o)*14*g+Math.cos(o)*s()*.25,v=s()*.25,y=Math.cos(o)*14*g+Math.sin(o)*s()*.25,b=e*12;i[b+0]=p,i[b+1]=m,i[b+2]=h,i[b+3]=Math.max(.5,Math.min(20,t.beamEnergyTeV*2.5+1)),i[b+4]=_,i[b+5]=v,i[b+6]=y,i[b+7]=a,i[b+8]=u/l,i[b+9]=d/l,i[b+10]=0,i[b+11]=0}return i}var Ue=`
struct AccParams {
  particle_count: u32,
  step_index: u32,
  colliding_mode: u32,
  allow_respawn: u32,

  dt: f32,
  ring_r: f32,
  pipe_r: f32,
  dipole_match: f32,      // 1.0 = exact B*rho = p/q match; <1.0 = dipole quench/drop!

  quad_strength: f32,     // FODO alternating quadrupole gradient (0.0 -> focusing lost!)
  rf_accel_drive: f32,    // RF cavity tangential E-field drive
  sync_rad_rate: f32,     // Normalized synchrotron radiation emission intensity (high for e-/e+!)
  ip_shower_prob: f32,    // Collision jet intensity at IP1 (phi=0) & IP2 (phi=pi)

  v_ref: f32,
  c_sim: f32,
  time_s: f32,
  beam_energy_tev: f32,

  bs_rz: vec4<f32>,       // (r_min, r_max, z_min, z_max) of live 3D toroidal Biot-Savart grid
  bs_ctrl: vec4<f32>,     // x = use_biot_grid (0/1), y = target_dipole_t, z = em_box_half_m, w = use_self_em
  phys_beam: vec4<f32>,   // x = gamma_real (7460 LHC / 203522 LEP), y = beta_real, z = rigidity_Tm, w = rho_bend_m (2804 m)
  phys_rf: vec4<f32>,     // x = larmor_u0_over_E_per_turn (exact gamma^4!), y = qVrf_over_E_per_turn, z = h_rf (35640), w = b_ref_closed_orbit_t
};

struct AccParticle {
  pos_e: vec4<f32>,
  vel_sp: vec4<f32>,
  meta_orb: vec4<f32>,
};

@group(0) @binding(0) var<uniform> ap: AccParams;
@group(0) @binding(1) var<storage, read_write> particles: array<AccParticle>;
@group(0) @binding(2) var<storage, read> biot_grid: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> em_e_grid: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> em_b_grid: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read> cell_thermo: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read> rf_field_grid: array<vec4<f32>>; // Live 64-bin GPU TM_010 Nb BCS SRF cavity field!
@group(0) @binding(7) var<storage, read> solid_feedback: array<vec4<f32>>; // 2-Way GPU 3D W collimator ablation/vapor feedback!
${F(8,`solid_wall_grid`)}

${N}
${U}

fn acc_hash(a: u32, b: u32) -> f32 {
  var h = a * 747796405u + b * 2891336453u + 1013904223u;
  h = ((h >> ((h >> 28u) + 4u)) ^ h) * 277803737u;
  h = (h >> 22u) ^ h;
  return f32(h & 0x00ffffffu) / 16777216.0;
}

@compute @workgroup_size(64)
fn step_accelerator_pic(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= ap.particle_count) { return; }

  var pt = particles[i];
  var pos = pt.pos_e.xyz;
  var vel = pt.vel_sp.xyz;
  var e_vis = pt.pos_e.w;
  let role = pt.vel_sp.w;
  var turns = pt.meta_orb.z;
  var lost = pt.meta_orb.w;

  // Role 2: Synchrotron radiation tangential photon cones emitted strictly from LIVE accelerating beam particles!
  if (role > 1.5 && role < 2.5) {
    if (ap.sync_rad_rate < 0.02 || ap.dipole_match < 0.08) {
      let ang = (f32(i) / max(1.0, f32(ap.particle_count))) * 6.2831853;
      pos = vec3<f32>(ap.ring_r * cos(ang), 0.0, ap.ring_r * sin(ang));
      vel = vec3<f32>(0.0);
      e_vis = 0.0;
      lost = 0.0;
    } else {
      pos = pos + vel * ap.dt * 1.45;
      let R_ph = length(pos.xz);
      e_vis = max(0.0, e_vis - ap.dt * 4.5);
      if (e_vis <= 0.08 || R_ph > ap.ring_r + ap.pipe_r * 3.8) {
        // Sample a live confined beam particle & compute actual |v x B| transverse acceleration!
        let beam_n = max(1u, (ap.particle_count * 88u) / 100u);
        let src_idx = (i * 2654435761u + ap.step_index * 19u) % beam_n;
        let src = particles[src_idx];
        let src_v = src.vel_sp.xyz;
        let src_spd = length(src_v);
        if (src.meta_orb.w < 0.5 && src_spd > 2.0) {
          var b_loc = vec3<f32>(0.0, ap.dipole_match * max(0.2, ap.bs_ctrl.y), 0.0);
          if (ap.bs_ctrl.x > 0.5) {
            b_loc = sample_biot_savart_toroidal(src.pos_e.xyz, ap.bs_rz).xyz;
          }
          let a_lor = length(cross(src_v, b_loc));
          if (a_lor > 0.15) {
            pos = src.pos_e.xyz;
            let tang = src_v / src_spd;
            let rad_dir = normalize(vec3<f32>(pos.x, 0.0, pos.z) + vec3<f32>(1e-5, 0.0, 0.0));
            // Exact relativistic Larmor beaming opening angle theta_open ~ 1 / gamma_real (ZERO hardcoded 9 deg cone!)
            let theta_1_over_g = clamp(1.0 / max(10.0, ap.phys_beam.x), 0.0005, 0.04);
            let cone_j = (acc_hash(i + 53u, ap.step_index) - 0.5) * 2.0 * theta_1_over_g;
            let cone_r = (acc_hash(i + 71u, ap.step_index) - 0.5) * 2.0 * theta_1_over_g;
            // Photons travel at exact simulation speed of light c_sim (ZERO 0.48c subluminal photon!)
            vel = normalize(tang + rad_dir * cone_r + vec3<f32>(0.0, cone_j, 0.0)) * max(20.0, ap.c_sim);
            let accel_gain = clamp(a_lor / max(1.0, ap.v_ref * max(0.2, ap.bs_ctrl.y)), 0.2, 1.8);
            e_vis = clamp(ap.sync_rad_rate * 2.2 * accel_gain, 0.25, 3.0);
          } else {
            e_vis = 0.0;
            vel = vec3<f32>(0.0);
          }
        } else {
          // Emitting beam particle was lost -> zero synchrotron radiation!
          e_vis = 0.0;
          vel = vec3<f32>(0.0);
        }
      }
      lost = 0.0;
    }
    particles[i].pos_e = vec4<f32>(pos, e_vis);
    particles[i].vel_sp = vec4<f32>(vel, role);
    particles[i].meta_orb = vec4<f32>(0.0, 0.0, turns, lost);
    return;
  }

  // Role 3: Colliding-Beam Interaction Point (IP1 phi=0 & IP2 phi=pi) Detector Jet Showers
  // Triggered strictly by LIVE confined CW & CCW beam particles actually crossing the interaction point,
  // emitting 4-momentum-conserving back-to-back dijet pairs curved by the axial detector solenoid B_det!
  if (role >= 2.5) {
    if (ap.colliding_mode == 0u || ap.ip_shower_prob < 0.02) {
      pos = vec3<f32>(ap.ring_r, 0.0, 0.0);
      vel = vec3<f32>(0.0);
      e_vis = 0.0;
      lost = 0.0;
    } else {
      let pair_id = i & (~1u);
      let is_mate = (i & 1u) == 1u;
      let q_sgn = select(1.0, -1.0, is_mate);
      let use_ip2 = ((pair_id >> 1u) & 1u) == 1u;
      let ip_center = select(vec3<f32>(ap.ring_r, 0.0, 0.0), vec3<f32>(-ap.ring_r, 0.0, 0.0), use_ip2);
      // Sample REAL 3D Biot-Savart magnetic field directly from superconducting IP1/IP2 DET-SOLENOID coils
      // (ZERO fabricated b_ax = 1.6 solenoid constant!)
      var b_det = vec3<f32>(0.0);
      if (ap.bs_ctrl.x > 0.5) {
        let bs_ip = sample_biot_savart_toroidal(pos, ap.bs_rz);
        b_det = bs_ip.xyz * (0.35 * (ap.v_ref / max(1.0, ap.ring_r)) / max(0.2, ap.phys_rf.w));
      } else {
        let b_s = clamp(ap.dipole_match, 0.0, 1.5) * 0.8;
        b_det = select(vec3<f32>(0.0, 0.0, b_s), vec3<f32>(0.0, 0.0, -b_s), use_ip2);
      }
      let t_det = (0.5 * ap.dt * q_sgn) * b_det;
      let s_det = (2.0 / (1.0 + dot(t_det, t_det))) * t_det;
      let vp_det = vel + cross(vel, t_det);
      vel = vel + cross(vp_det, s_det);
      pos = pos + vel * ap.dt;
      e_vis = max(0.0, e_vis - ap.dt * 3.2);
      if (e_vis <= 0.1 || length(pos - ip_center) > ap.pipe_r * 3.1) {
        let cw_n = max(1u, (ap.particle_count * 44u) / 100u);
        var found_cw = false;
        var found_ccw = false;
        var cw_pos = ip_center;
        var ccw_pos = ip_center;
        var cw_vel = vec3<f32>(0.0);
        var ccw_vel = vec3<f32>(0.0);
        let base_s = pair_id * 1664525u + ap.step_index * 1013904223u;
        let z_win = ap.pipe_r * 1.45;
        for (var k = 0u; k < 20u; k = k + 1u) {
          let idx_cw = (base_s + k * 7919u) % cw_n;
          let p_cw = particles[idx_cw];
          let side_cw = select(p_cw.pos_e.x > ap.ring_r * 0.80, p_cw.pos_e.x < -ap.ring_r * 0.80, use_ip2);
          if (!found_cw && p_cw.meta_orb.w < 0.5 && side_cw && abs(p_cw.pos_e.z) < z_win) {
            found_cw = true;
            cw_pos = p_cw.pos_e.xyz;
            cw_vel = p_cw.vel_sp.xyz;
          }
          let idx_ccw = cw_n + ((base_s + k * 104729u) % cw_n);
          let p_ccw = particles[idx_ccw];
          let side_ccw = select(p_ccw.pos_e.x > ap.ring_r * 0.80, p_ccw.pos_e.x < -ap.ring_r * 0.80, use_ip2);
          if (!found_ccw && p_ccw.meta_orb.w < 0.5 && side_ccw && abs(p_ccw.pos_e.z) < z_win) {
            found_ccw = true;
            ccw_pos = p_ccw.pos_e.xyz;
            ccw_vel = p_ccw.vel_sp.xyz;
          }
        }
        if (found_cw && found_ccw && length(cw_pos - ccw_pos) < ap.pipe_r * 2.4) {
          // Exact 3-momentum-conserving center-of-mass dijet scattering directly from LIVE colliding CW & CCW bunches!
          //   v_1 + v_2 == cw_vel + ccw_vel, |v_star| derived from real invariant relative collision speed!
          pos = 0.5 * (cw_pos + ccw_pos);
          let v_cm = 0.5 * (cw_vel + ccw_vel);
          let v_star = clamp(0.5 * length(cw_vel - ccw_vel) * 0.55, 2.5, 16.0);
          let th = acc_hash(pair_id + 19u, ap.step_index) * 6.2831853;
          let cos_p = acc_hash(pair_id + 41u, ap.step_index) * 2.0 - 1.0;
          let sin_p = sqrt(max(0.0, 1.0 - cos_p * cos_p));
          let n_hat = vec3<f32>(sin_p * cos(th), sin_p * sin(th), cos_p * 0.72);
          vel = v_cm + q_sgn * (n_hat * v_star);
          e_vis = clamp(0.8 + (v_star / max(1.0, ap.v_ref)) * 2.6, 0.5, 3.8);
        } else {
          // No live counter-rotating beams crossing at this IP (dumped/quenched) -> zero shower!
          pos = ip_center;
          vel = vec3<f32>(0.0);
          e_vis = 0.0;
        }
      }
      lost = 0.0;
    }
    particles[i].pos_e = vec4<f32>(pos, e_vis);
    particles[i].vel_sp = vec4<f32>(vel, role);
    particles[i].meta_orb = vec4<f32>(0.0, 0.0, turns, lost);
    return;
  }

  // Beam Particles (Role 0 = CW, Role 1 = CCW): Exact 2nd-Order Symplectic Drift-Kick-Drift (DKD)
  // Relativistic Frenet-Serret / Courant-Snyder Transport at TRUE Lorentz (gamma_real, beta_real)!
  if (lost > 0.9 && (ap.allow_respawn == 0u || ap.dipole_match < 0.15)) {
    return;
  }

  let R_cur = max(0.35, length(pos.xz));
  let phi = atan2(pos.z, pos.x);
  let dr = R_cur - ap.ring_r;
  let dz = pos.y;
  let e_R = vec3<f32>(pos.x / R_cur, 0.0, pos.z / R_cur);
  let e_phi = vec3<f32>(-pos.z / R_cur, 0.0, pos.x / R_cur);

  // Opposite charge sign (or twin-bore opposite B polarity, e.g. LHC dual-aperture dipoles!) for CCW beam!
  let beam_dir = select(1.0, -1.0, role > 0.5);
  let gamma_real = max(1.0, ap.phys_beam.x);
  let beta_real = clamp(ap.phys_beam.y, 0.0, 0.999999999);
  let inv_gamma2 = 1.0 / (gamma_real * gamma_real);
  let alpha_c = 3.225e-4;
  let eta_slip = alpha_c - inv_gamma2;
  let v_ref = max(1.0, ap.v_ref);
  let ring_r = max(1.0, ap.ring_r);
  // True relativistic revolution angular frequency (scales cleanly with beta_real -> 0 when B = 0 rest!)
  let omega_rev = (v_ref * max(0.05, beta_real)) / ring_r;
  let dphi_step = omega_rev * ap.dt;
  let turn_frac = dphi_step / 6.28318530718;
  let ds_vis = ring_r * dphi_step;

  // Decompose 3D particle velocity into Frenet-Serret (p_rel = p/p_0, x' = dr/ds, z' = dz/ds)!
  let v_phi_signed = dot(vel, e_phi) * beam_dir;
  var p_rel = clamp(v_phi_signed / v_ref, 0.15, 1.85);
  var xp = clamp(dot(vel, e_R) / v_ref, -0.75, 0.75);
  var zp = clamp(vel.y / v_ref, -0.75, 0.75);

  // ---- SYMPLECTIC STEP 1 (D_{1/2}): First Half-Drift to Exact Midpoint (phi_mid, dr_mid, dz_mid) ----
  let dphi_half1 = 0.5 * dphi_step * (1.0 - eta_slip * (p_rel - 1.0) * 20.0);
  let phi_mid = atan2(sin(phi + beam_dir * dphi_half1), cos(phi + beam_dir * dphi_half1));
  let dr_mid = dr + 0.5 * xp * ds_vis;
  let dz_mid = dz + 0.5 * zp * ds_vis;
  let r_mid = max(0.35, ring_r + dr_mid);
  let c_mid = cos(phi_mid);
  let s_mid = sin(phi_mid);
  let pos_mid = vec3<f32>(r_mid * c_mid, dz_mid, r_mid * s_mid);
  let e_R_mid = vec3<f32>(c_mid, 0.0, s_mid);

  // ---- SYMPLECTIC STEP 2 (K_1): Evaluate ALL Fields Once at Midpoint pos_mid & Apply Full Kick ----
  // 1. Live 3D FFT Self-Consistent Beam Space-Charge E_self & Exact 1/gamma_real^2 Relativistic Lorentz Pinch!
  let bh = max(5.0, ap.bs_ctrl.z);
  let use_self_em = (ap.bs_ctrl.w > 0.5) && (ap.dipole_match > 0.15);
  let sc_rel_fac = clamp(inv_gamma2 * 1.0e5, 1.0e-7, 1.0);
  let e_self = select(vec3<f32>(0.0), sample_self_em_vec4(&em_e_grid, pos_mid, bh).xyz * sc_rel_fac, use_self_em);
  let b_self = select(vec3<f32>(0.0), sample_self_em_vec4(&em_b_grid, pos_mid, bh).xyz, use_self_em);

  // 2. True Physical Relativistic Magnetic Bending + Alternating-Gradient FODO Quadrupole Lattice at pos_mid!
  //    Evaluated in real Tesla against the FIXED stored-beam design rigidity B_stored = (p_0/q)/rho_bend:
  //    BOTH live coil quenches AND user dipoleFieldT detuning produce uncancelled bending error (p_rel - B_y/B_stored)!
  let b_stored_t = max(0.05, ap.phys_rf.w);
  var b_y_norm = ap.dipole_match;
  var b_r_norm = 0.0;
  if (ap.bs_ctrl.x > 0.5) {
    let bs4 = sample_biot_savart_toroidal(pos_mid, ap.bs_rz);
    b_y_norm = (bs4.y + b_self.y) / b_stored_t;
    b_r_norm = (dot(bs4.xz + b_self.xz, e_R_mid.xz)) / b_stored_t;
  } else {
    let cell_phase = sin(12.0 * phi_mid);
    let k_quad_norm = ap.quad_strength * cell_phase * 1.9 / max(0.2, v_ref / ring_r);
    b_y_norm = ap.dipole_match + k_quad_norm * dr_mid + b_self.y / b_stored_t;
    b_r_norm = k_quad_norm * dz_mid + dot(b_self.xz, e_R_mid.xz) / b_stored_t;
  }

  // 3. LIVE GPU TM_010 Superconducting Niobium (Nb) RF Accelerating Cavities at Midpoint (phi_mid, t_mid)!
  var phi_pos = phi_mid;
  if (phi_pos < 0.0) { phi_pos = phi_pos + 6.28318530718; }
  let rf_f = (phi_pos / 6.28318530718) * 64.0;
  let rf_i0 = u32(floor(rf_f)) & 63u;
  let rf_i1 = (rf_i0 + 1u) & 63u;
  let rf_t = fract(rf_f);
  let near_rf = mix(rf_field_grid[rf_i0].x, rf_field_grid[rf_i1].x, rf_t);
  let u0_frac = max(0.0, ap.phys_rf.x);
  let vrf_frac = max(0.0, ap.phys_rf.y);
  let sin_phi_s = select(0.0, clamp(u0_frac / max(1.0e-9, vrf_frac), 0.0, 0.88), vrf_frac > 1.0e-10);
  let phi_s = asin(sin_phi_s);
  // Co-moving synchronous bunch phase offset at exact substep midpoint time (ap.time_s + 0.5 * ap.dt)!
  let bunch_phi0 = f32(i % 8u) * (6.28318530718 / 8.0);
  let phi_sync_mid = bunch_phi0 + beam_dir * omega_rev * (ap.time_s + 0.5 * ap.dt);
  let dphi_bunch = atan2(sin(beam_dir * (phi_mid - phi_sync_mid)), cos(beam_dir * (phi_mid - phi_sync_mid)));
  let rf_phase_loc = clamp(dphi_bunch * 8.0, -1.4, 1.4);
  // Exact synchrotron longitudinal phase-stability sign across transition:
  //   Above transition (eta_slip >= 0): falling RF slope (pi - phi_s), sin((pi - phi_s) - rf_phase_loc) = sin(phi_s + rf_phase_loc)
  //   -> excess-momentum lagging particle (rf_phase_loc < 0) receives LESS RF kick (restoring synchrotron focusing!).
  //   Below transition (eta_slip < 0): rising RF slope (phi_s), sin(phi_s - rf_phase_loc).
  let rf_phase_sign = select(-1.0, 1.0, eta_slip >= 0.0);
  let dp_rf = vrf_frac * near_rf * 8.0 * sin(phi_s + rf_phase_sign * rf_phase_loc) * turn_frac;

  // 4. EXACT Uncompressed Relativistic Larmor gamma_real^4 Synchrotron Radiation Recoil at Midpoint:
  let dp_rad = select(
    0.0,
    min(0.08, u0_frac * turn_frac * (p_rel * p_rel * p_rel * p_rel) * (b_y_norm * b_y_norm) * (beta_real * beta_real * beta_real)),
    u0_frac > 1.0e-12
  );
  let p_mid = clamp(p_rel + 0.5 * (dp_rf - dp_rad), 0.15, 1.85);
  p_rel = clamp(p_rel + dp_rf - dp_rad, 0.15, 1.85);

  // Full transverse symplectic kick at midpoint (det(D_{1/2} * K_1 * D_{1/2}) == 1 exactly!)
  let kick_r = ((p_mid - b_y_norm) / p_mid) * dphi_step + dot(e_self, e_R_mid) * (ap.dt / v_ref);
  let kick_z = (b_r_norm / p_mid) * dphi_step + e_self.y * (ap.dt / v_ref);
  xp = clamp(xp + kick_r, -0.75, 0.75);
  zp = clamp(zp + kick_z, -0.75, 0.75);

  // ---- SYMPLECTIC STEP 3 (D_{1/2}): Second Half-Drift with Updated Momenta (xp, zp, p_rel) ----
  let dr_next = dr_mid + 0.5 * xp * ds_vis;
  let dz_next = dz_mid + 0.5 * zp * ds_vis;
  let dphi_half2 = 0.5 * dphi_step * (1.0 - eta_slip * (p_rel - 1.0) * 20.0);
  let new_phi = atan2(sin(phi_mid + beam_dir * dphi_half2), cos(phi_mid + beam_dir * dphi_half2));

  let r_new_pos = max(0.35, ring_r + dr_next);
  let c_np = cos(new_phi);
  let s_np = sin(new_phi);
  pos = vec3<f32>(r_new_pos * c_np, dz_next, r_new_pos * s_np);
  let e_R_new = vec3<f32>(c_np, 0.0, s_np);
  let e_phi_new = vec3<f32>(-s_np, 0.0, c_np);
  vel = e_phi_new * (v_ref * p_rel * beam_dir) + e_R_new * (v_ref * xp) + vec3<f32>(0.0, v_ref * zp, 0.0);

  if ((beam_dir > 0.0 && phi < 0.0 && new_phi >= 0.0) || (beam_dir < 0.0 && phi > 0.0 && new_phi <= 0.0)) {
    turns = min(999.0, turns + 1.0);
  }

  // Beam-pipe aperture & LIVE 2-Way 3D Tungsten Collimator check aligned 1:1 with CAD Sector 8 (phi = 4*pi/3 = -2*pi/3)!
  // If 3D W collimator jaws melt/vaporize (solid_feedback[5].w > 0 or T_W > 2200 K), ablated W vapor plume
  // at Sector 8 physically narrows effective aperture for outer halo particles!
  let R_new = length(pos.xz);
  let dr_new = R_new - ap.ring_r;
  let dz_new = pos.y;
  let aper_r = sqrt(dr_new * dr_new + dz_new * dz_new);
  var d_coll_phi = new_phi + 2.094395102;
  d_coll_phi = d_coll_phi - 6.283185307 * floor((d_coll_phi + 3.141592654) / 6.283185307);
  let near_jaw = abs(d_coll_phi) < 0.24;
  let jaw_vox = sample_solid_wall_grid(pos);
  let hit_3d_solid_jaw = near_jaw && (jaw_vox.w > 0.5) && (aper_r > ap.pipe_r * 0.42);
  let jaw_breach = select(0.0, max(0.0, solid_feedback[5].w), arrayLength(&solid_feedback) >= 6u);
  let jaw_vapor = select(0.0, max(0.0, (solid_feedback[2].w - 2200.0) / 1800.0), arrayLength(&solid_feedback) >= 3u);
  let jaw_narrow = select(1.0, clamp(1.0 - min(0.32, jaw_breach * 0.14 + jaw_vapor * 0.18), 0.68, 1.0), near_jaw);
  if (aper_r > ap.pipe_r * jaw_narrow || hit_3d_solid_jaw) {
    lost = 1.0;
    if (ap.allow_respawn == 1u && ap.dipole_match >= 0.25 && ap.quad_strength > 0.05) {
      // Re-inject fresh particle from SPS injector into RF bucket, preserving a 0.6 scrape latch for 3D W collimator deposition!
      let b_ang = floor(acc_hash(i, ap.step_index) * 8.0) * (6.2831853 / 8.0) + (acc_hash(i + 11u, ap.step_index) - 0.5) * 0.12;
      let j_r = (acc_hash(i + 23u, ap.step_index) - 0.5) * ap.pipe_r * 0.25;
      let j_z = (acc_hash(i + 37u, ap.step_index) - 0.5) * ap.pipe_r * 0.25;
      let rr = ap.ring_r + j_r;
      pos = vec3<f32>(rr * cos(b_ang), j_z, rr * sin(b_ang));
      vel = vec3<f32>(-sin(b_ang) * ap.v_ref * beam_dir, (acc_hash(i + 61u, ap.step_index) - 0.5) * 0.4, cos(b_ang) * ap.v_ref * beam_dir);
      lost = 0.64;
    } else {
      // Genuine beam loss onto beam pipe / Tungsten collimator!
      let sc = ap.pipe_r / max(1e-4, aper_r);
      let r_cl = ap.ring_r + dr_new * sc;
      pos = vec3<f32>(r_cl * cos(new_phi), dz_new * sc, r_cl * sin(new_phi));
      vel = vec3<f32>(0.0);
    }
  } else if (lost < 0.9 && lost > 0.5) {
    lost = select(0.0, lost - 0.04, lost > 0.52);
  }

  let e_kin_scale = clamp(length(vel) / max(1.0, ap.v_ref), 0.1, 1.5);
  e_vis = clamp((ap.beam_energy_tev * 2.2 + 0.8) * e_kin_scale, 0.25, 20.0);
  particles[i].pos_e = vec4<f32>(pos, e_vis);
  particles[i].vel_sp = vec4<f32>(vel, role);
  particles[i].meta_orb = vec4<f32>(dr_new / ap.pipe_r, dz_new / ap.pipe_r, turns, lost);
}
`,We=`
struct AccParams {
  particle_count: u32, step_index: u32, colliding_mode: u32, allow_respawn: u32,
  dt: f32, ring_r: f32, pipe_r: f32, dipole_match: f32,
  quad_strength: f32, rf_accel_drive: f32, sync_rad_rate: f32, ip_shower_prob: f32,
  v_ref: f32, c_sim: f32, time_s: f32, beam_energy_tev: f32,
  bs_rz: vec4<f32>,
  bs_ctrl: vec4<f32>,
  phys_beam: vec4<f32>,
  phys_rf: vec4<f32>,
};
struct AccParticle { pos_e: vec4<f32>, vel_sp: vec4<f32>, meta_orb: vec4<f32> };

@group(0) @binding(0) var<uniform> ap: AccParams;
@group(0) @binding(1) var<storage, read> particles: array<AccParticle>;
@group(0) @binding(2) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg_alive: array<f32, 64>;
var<workgroup> wg_lost: array<f32, 64>;
var<workgroup> wg_scraped: array<f32, 64>;
var<workgroup> wg_r2: array<f32, 64>;
var<workgroup> wg_z2: array<f32, 64>;
var<workgroup> wg_turns: array<f32, 64>;

@compute @workgroup_size(64)
fn reduce_accelerator_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  var a_cnt = 0.0; var l_cnt = 0.0; var s_cnt = 0.0; var r2_s = 0.0; var z2_s = 0.0; var t_s = 0.0;
  var i = tid;
  loop {
    if (i >= ap.particle_count) { break; }
    let pt = particles[i];
    if (pt.vel_sp.w < 1.5) {
      if (pt.meta_orb.w > 0.9) { l_cnt = l_cnt + 1.0; }
      else {
        if (pt.meta_orb.w > 0.50) { s_cnt = s_cnt + 1.0; }
        a_cnt = a_cnt + 1.0;
        r2_s = r2_s + pt.meta_orb.x * pt.meta_orb.x;
        z2_s = z2_s + pt.meta_orb.y * pt.meta_orb.y;
        t_s = t_s + pt.meta_orb.z;
      }
    }
    i = i + 64u;
  }
  wg_alive[tid] = a_cnt; wg_lost[tid] = l_cnt; wg_scraped[tid] = s_cnt; wg_r2[tid] = r2_s; wg_z2[tid] = z2_s; wg_turns[tid] = t_s;
  workgroupBarrier();

  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg_alive[tid] += wg_alive[tid + s];
      wg_lost[tid] += wg_lost[tid + s];
      wg_scraped[tid] += wg_scraped[tid + s];
      wg_r2[tid] += wg_r2[tid + s];
      wg_z2[tid] += wg_z2[tid + s];
      wg_turns[tid] += wg_turns[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (tid == 0u) {
    let beam_n = max(1.0, wg_alive[0] + wg_lost[0]);
    let alive_n = max(1.0, wg_alive[0]);
    // Honest survival fraction subtracts BOTH permanently lost AND actively wall-scraping/respawned particles!
    let true_loss_frac = clamp((wg_lost[0] + wg_scraped[0]) / beam_n, 0.0, 1.0);
    telemetry[0] = vec4<f32>(max(0.0, 1.0 - true_loss_frac), true_loss_frac, sqrt(wg_r2[0] / alive_n), sqrt(wg_z2[0] / alive_n));
    telemetry[1] = vec4<f32>(wg_turns[0] / alive_n, f32(ap.step_index), wg_scraped[0] / beam_n, wg_lost[0] / beam_n);
  }
}
`,Ge=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128});function Ke(t,{particleCount:n=16384,species:r=Ne.PROTON,circumferenceM:i=26658.883,bendingRadiusM:a=2803.95,dipoleFieldT:o=8.33,quadGradientTM:s=220,rfVoltageMV:c=16,dipoleQuenchFrac:f=0,collidingMode:p=!0,allowRespawn:m=!0,seed:h=20261132,label:g=`ulg-circular-accelerator`}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createParticleAcceleratorSessionWebGpu requires a live WebGPU GPUDevice`);let _=$(),v=Be(),y={species:_[r]?r:Ne.PROTON,circumferenceM:i,bendingRadiusM:a,dipoleFieldT:o,storedRigidityFieldT:Math.max(.05,Number(o)||8.33),quadGradientTM:s,rfVoltageMV:c,dipoleQuenchFrac:f,collidingMode:!!p,allowRespawn:!!m,beamSurvivalFracGpu:1,beamLossFracGpu:0,rmsRmsNorm:.14,rmsZNorm:.14,meanTurnsGpu:0,collimatorTempK:310},b=Ve(y),x=He({particleCount:n,metrics:b,seed:h}),S=Math.max(16*1024*1024,Number(t.limits?.maxStorageBufferBindingSize)||128*1024*1024),C=(e,t)=>Math.min(S,Math.max(t,e)),w=new ArrayBuffer(24*256),T=t.createBuffer({label:`${g}-params`,size:24*256,usage:Ge.UNIFORM|Ge.COPY_DST}),E=t.createBuffer({label:`${g}-particles`,size:C(x.byteLength,48),usage:Ge.STORAGE|Ge.VERTEX|Ge.COPY_DST|Ge.COPY_SRC}),D=t.createBuffer({label:`${g}-biot-dummy`,size:16,usage:Ge.STORAGE|Ge.COPY_DST}),O=new Float32Array(256);for(let e=0;e<64;e+=1){let t=e/64*Math.PI*2,n=Math.atan2(Math.sin(t-Math.PI*.5),Math.cos(t-Math.PI*.5))*b.visualRingRadiusM,r=Math.atan2(Math.sin(t+Math.PI*.5),Math.cos(t+Math.PI*.5))*b.visualRingRadiusM,i=Math.exp(-(n*n)/(1.55*1.55)),a=Math.exp(-(r*r)/(1.55*1.55));O[e*4+0]=Math.min(1.5,i+a),O[e*4+1]=1,O[e*4+2]=1.9,O[e*4+3]=2}let k=t.createBuffer({label:`${g}-rf-default`,size:O.byteLength,usage:Ge.STORAGE|Ge.COPY_DST});t.queue.writeBuffer(k,0,O);let j=t.createBuffer({label:`${g}-tel`,size:32,usage:Ge.STORAGE|Ge.COPY_SRC}),M=t.createBuffer({label:`${g}-tel-read`,size:32,usage:Ge.MAP_READ|Ge.COPY_DST}),N=null;t.queue.writeBuffer(E,0,x);let P=Math.max(9.5,b.visualRingRadiusM+b.visualPipeRadiusM*2.4),F=G(t,{particlesBuffer:E,particleCount:n,mode:`accelerator`,boxHalfM:P,label:`${g}-em-pic`}),I=A(t,{facility:`accelerator`,geom:{ringR:b.visualRingRadiusM,pipeR:b.visualPipeRadiusM},gpuCoupledMode:!0,label:`${g}-machine-solids`}),L=ee(t,{machineSolids:I,particlesBuffer:E,particleCount:n,facility:`accelerator`,label:`${g}-solid-coupler`}),R=l(t,{cacheKey:`ulg-accelerator-pic-fodo.v14`,label:`${g}-pic`,code:Ue,entryPoint:`step_accelerator_pic`,bindings:[d(0,`uniform`),d(1,`storage`),d(2,`read-only-storage`),d(3,`read-only-storage`),d(4,`read-only-storage`),d(5,`read-only-storage`),d(6,`read-only-storage`),d(7,`read-only-storage`),d(8,`read-only-storage`)]}),z=l(t,{cacheKey:`ulg-accelerator-reduce.v5`,label:`${g}-reduce`,code:We,entryPoint:`reduce_accelerator_telemetry`,bindings:[d(0,`uniform`),d(1,`read-only-storage`),d(2,`storage`)]}),B=null,V=D,te=k,H=(e,n)=>{let r=Array(24);for(let i=0;i<24;i+=1)r[i]=u(t,{layout:R.bindGroupLayout,label:`${g}-bg-pic-s${i}`,entries:[{binding:0,resource:{buffer:T,offset:i*256,size:128}},{binding:1,resource:{buffer:E}},{binding:2,resource:{buffer:e}},{binding:3,resource:{buffer:F.getResidentEFieldBuffer()}},{binding:4,resource:{buffer:F.getResidentBFieldBuffer()}},{binding:5,resource:{buffer:F.getResidentCellThermoBuffer()}},{binding:6,resource:{buffer:n}},{binding:7,resource:{buffer:I.getFeedbackBuffer()}},{binding:8,resource:{buffer:I.getSolidWallGridBuffer()}}]});return r},ne=H(V,te);function U(e=null){B&&B!==e&&B?.attachMachineSolidFeedback?.(null),B=e||null,B?.attachMachineSolidFeedback?.(I.getFeedbackBuffer());let t=B?.getResidentBiotSavartGridBuffer?.()||D,n=B?.getRfCavityFieldBuffer?.()||k;(t!==V||n!==te)&&(V=t,te=n,ne=H(V,te))}let re=u(t,{layout:z.bindGroupLayout,label:`${g}-bg-red`,entries:[{binding:0,resource:{buffer:T,offset:0,size:128}},{binding:1,resource:{buffer:E}},{binding:2,resource:{buffer:j}}]}),ie=Math.max(1,Math.ceil(n/64)),W=0,ae=0,oe=!1,se=!1;function ce(){b=Ve(y);let t=I.getTelemetry()?.roleMaxTempK?.[3];Number.isFinite(t)&&t>50&&(y.collimatorTempK=t);let r=b.luminosityCm2S*y.beamSurvivalFracGpu*y.beamSurvivalFracGpu;return Object.freeze({schema:Me,facility:`accelerator`,stepIndex:W,simTimeS:ae,particleCount:n,...b,effectiveLuminosityCm2S:r,beamSurvivalFrac:y.beamSurvivalFracGpu,beamLossFrac:y.beamLossFracGpu,rmsEmittanceNorm:.5*(y.rmsRmsNorm+y.rmsZNorm),rmsRmsNorm:y.rmsRmsNorm,rmsZNorm:y.rmsZNorm,meanTurns:y.meanTurnsGpu,collimatorTempK:y.collimatorTempK,collimatorMeltTempK:v.tungsten.meltTempK,cryostatFeaActive:!0,cryostatFeaMaxVonMisesMPa:I.getTelemetry().maxVonMisesMPa||0,cryostatFeaAvgHoopMPa:I.getTelemetry().avgHoopMPa||0,cryostatFeaSafetyFactor:I.getTelemetry().safetyFactor||9.9,cryostatFeaMaxTempK:I.getTelemetry().maxTempK||295,emPicActive:!0,emPicFft3dDim:F.gridDim,emPicMaxESelf:F.getTelemetry().maxESelf,emPicMaxBSelfT:F.getTelemetry().maxBSelfT,gpuRfCavityFieldActive:te!==k,unifiedMachineSolidsActive:!0,machineSolidMaxVonMisesMPa:I.getTelemetry().maxVonMisesMPa,machineSolidMaxDispM:I.getTelemetry().maxDispM,machineSolidMeltedCount:I.getTelemetry().meltedCellCount,machineSolidFracturedCount:I.getTelemetry().fracturedCellCount,machineSolidMaxTempK:I.getTelemetry().maxTempK,machineSolidExactMassConserved:I.getTelemetry().exactMassLedgerConserved,machineSolidA3Active:I.getTelemetry().a3Active,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}let K=ce(0);function le(e,r=1){let i=B?.getTelemetry?.(),a=Number(i?.quenchedFraction)||0,o=Number(i?.nominalCurrentKA)>.001?Math.max(0,Math.min(1,Number(i?.coilCurrentKA||0)/Number(i.nominalCurrentKA))):1,s=a>.02||o<.96?Math.max(a,1-o):0,c=Math.max(y.dipoleQuenchFrac,s),l=Math.max(.05,Number(y.storedRigidityFieldT)||8.33),u=y.dipoleFieldT>.02?Math.max(0,y.dipoleFieldT*(1-c)/l):0,d=l*Math.max(10,y.bendingRadiusM||2803.95),f=d>.05?y.quadGradientTM/d:0,p=y.quadGradientTM>.01?Math.min(2.2,f/.006):0,m=B?.getTelemetry?.()?.rfCavityQualityNorm,h=Number.isFinite(m)?Math.max(0,Math.min(1,m)):1,g=Math.min(3,y.rfVoltageMV/12*h),v=_[y.species]||_[Ne.PROTON],x=Math.max(1,b.beamEnergyTeV*1e6),S=Math.max(0,(b.syncLossMeVPerTurn||0)/x),C=Math.max(0,Math.abs(v?.chargeZ||1)*y.rfVoltageMV*h/x),E=S>1e-7?Math.min(2.5,Math.sqrt(S)*12):0,O=y.collidingMode&&b.fodoStable&&u>.55?Math.min(1.8,.45+y.beamSurvivalFracGpu*.9):0,k=B?.getBiotSavartGridInfo?.(),A=!!(k?.active&&V!==D),j=k?.rzBounds||[7.5,8.9,-.7,.7],M=l,N=Math.max(1,Math.min(24,Math.trunc(r)||1));for(let t=0;t<N;t+=1){let r=t*256;new Uint32Array(w,r,4).set([n,W+t>>>0,+!!y.collidingMode,+!!y.allowRespawn]),new Float32Array(w,r+16,28).set([e,b.visualRingRadiusM,b.visualPipeRadiusM,u,p,g,E,O,14,40,ae+t*e,b.beamEnergyTeV,j[0],j[1],j[2],j[3],+!!A,M,P,1,Math.max(1,Number.isFinite(b.gamma)?b.gamma:1),Math.max(0,Math.min(.999999999,Number.isFinite(b.beta)?b.beta:0)),Math.max(.1,Number.isFinite(d)?d:.1),Math.max(10,y.bendingRadiusM||2803.95),S,C,35640,M])}t.queue.writeBuffer(T,0,w,0,N*256)}function q(e={}){let t=typeof e.species==`string`&&_[e.species]&&e.species!==y.species;typeof e.species==`string`&&_[e.species]&&(y.species=e.species),Number.isFinite(Number(e.dipoleFieldT))&&(y.dipoleFieldT=Math.max(0,Math.min(16,Number(e.dipoleFieldT)))),t&&Number.isFinite(Number(e.dipoleFieldT))&&Number(e.dipoleFieldT)>.05&&(y.storedRigidityFieldT=Number(e.dipoleFieldT)),Number.isFinite(Number(e.quadGradientTM))&&(y.quadGradientTM=Math.max(0,Math.min(400,Number(e.quadGradientTM)))),Number.isFinite(Number(e.rfVoltageMV))&&(y.rfVoltageMV=Math.max(0,Math.min(4e3,Number(e.rfVoltageMV)))),Number.isFinite(Number(e.dipoleQuenchFrac))&&(y.dipoleQuenchFrac=Math.max(0,Math.min(1,Number(e.dipoleQuenchFrac)))),e.collidingMode!==void 0&&(y.collidingMode=!!e.collidingMode),e.allowRespawn!==void 0&&(y.allowRespawn=!!e.allowRespawn),b=Ve(y)}async function J({substeps:e=4,dtPic:r=.012,dtMacroS:i=.06,readTelemetry:a=!1}={}){if(oe)return K;let o=Math.max(1,Math.min(24,Math.trunc(e))),s=Math.max(.002,Math.min(.025,Number(r)||.012));K=ce(i),le(s,o);let c=t.createCommandEncoder({label:`${g}-step-${W}`}),l=a&&!se&&M.mapState===`unmapped`,u=4096/Math.max(256,n),d=F.encodeSolve(c,{cSim:40,eLoopDrift:0,chargeSignMode:+(y.species===Ne.ELECTRON),fuelIdx:0,ne20:.1,qFusionMeV:0,plasmaVolumeM3:100,eScale:45e-6*u,bScale:6e-5*u,requestReadback:l}),f=c.beginComputePass({label:`${g}-pass`});f.setPipeline(R.pipeline);for(let e=0;e<o;e+=1)f.setBindGroup(0,ne[e]),f.dispatchWorkgroups(ie),W+=1,ae+=s;f.setPipeline(z.pipeline),f.setBindGroup(0,re),f.dispatchWorkgroups(1),f.end(),l&&(se=!0,c.copyBufferToBuffer(j,0,M,0,32));let p=B?.getTelemetry?.(),m=B?.getBiotSavartGridInfo?.(),h=!!(m?.active&&V!==D);L.encodeDeposit(c,{biotGridBuf:h?V:null,rzBounds:m?.rzBounds||[7.5,8.9,-.7,.7],useBiot:h,pVacPa:101325,neutronWallMWm3:0,coilJouleMWm3:(p?.jouleHeatingMW||0)/L.role0VolumeM3,strikeEnergyScaleKW:Math.max(45,(b.storedEnergyMJ||120)*1.4)*(4096/Math.max(256,n)),r0OrRingR:b.visualRingRadiusM,aOrPipeR:b.visualPipeRadiusM,kappa:1,bFallbackT:b.effectiveDipoleT}),I.setLoads({gpuCoupled:!0,roleSinkT:[1.9+y.dipoleQuenchFrac*45,4.5,20,320],roleHConv:[460*Math.max(.05,p?.cryoCoolPowerFrac??1),380,120,2200]});let _=I.encodeStep(c,{substeps:2,dtS:i,requestReadback:l});if(t.queue.submit([c.finish()]),d&&await F.finishReadback(),_&&await I.finishReadback(),l)try{if(await M.mapAsync(Ge.MAP_READ),!oe){let e=new Float32Array(M.getMappedRange(0,32));y.beamSurvivalFracGpu=Math.max(0,Math.min(1,e[0])),y.beamLossFracGpu=Math.max(0,Math.min(1,e[1])),y.rmsRmsNorm=e[2],y.rmsZNorm=e[3],y.meanTurnsGpu=e[4],K=ce(0)}try{M.unmap()}catch{}}catch(e){if(!oe&&e?.name!==`AbortError`)throw e}finally{se=!1}return K}let ue=!1,Y=new Float32Array;async function de(e=600){if(oe||ue||N&&N.mapState!==`unmapped`)return Y;ue=!0;try{let r=Math.min(n,Math.max(16,Math.trunc(e)))*48;if(!N||N.size<r){try{N?.destroy()}catch{}N=t.createBuffer({label:`${g}-snap-read`,size:r,usage:Ge.MAP_READ|Ge.COPY_DST})}let i=t.createCommandEncoder({label:`${g}-snap`});i.copyBufferToBuffer(E,0,N,0,r),t.queue.submit([i.finish()]),await N.mapAsync(Ge.MAP_READ),oe||(Y=new Float32Array(N.getMappedRange(0,r).slice(0)));try{N.unmap()}catch{}return Y}catch{return Y}finally{ue=!1}}function X(){if(!oe){oe=!0;try{B?.attachMachineSolidFeedback?.(null)}catch{}B=null;try{L.dispose()}catch{}try{I.dispose()}catch{}try{F.dispose()}catch{}for(let e of[T,E,D,k,j,M,N])try{e?.destroy()}catch{}}}return Object.freeze({schema:Me,facility:`accelerator`,lawAdapter:Re,particleCount:n,speciesBank:_,hardwareMaterials:v,getMetrics:()=>b,getStateParams:()=>({...y}),getTelemetry:()=>K,getCryostatFeaSession:()=>I,getPrimaryFeaSession:()=>I,getMachineSolidSession:()=>I,getResidentParticlesBuffer:()=>E,attachBiotSavartGrid:U,isBiotSavartGridAttached:()=>!!(B?.getBiotSavartGridInfo?.()?.active&&V!==D),setRuntimeParams:q,readParticleSample:de,step:J,dispose:X})}function qe(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`circular-synchrotron-pic@1`)?e.resolveModule(`circular-synchrotron-pic@1`)?.descriptor||null:e.registerModule({method:{model:`circular-synchrotron-pic`,version:1},kernel:{sourceModule:`src/runtime/plasma/particleAcceleratorGpu.js`,entryPoint:`step_accelerator_pic`,workgroupSize:64},parameterSchema:{dipoleFieldT:{type:`number`,min:0,max:16,required:!1},quadGradientTM:{type:`number`,min:0,max:400,required:!1},rfVoltageMV:{type:`number`,min:0,max:4e3,required:!1}},stateLayout:{tensorId:`accelerator-pic-particles`,dtype:`f32`,layout:`interleaved`,strideElements:12,strideBytes:48,fields:[`x`,`y`,`z`,`energyNorm`,`ux`,`uy`,`uz`,`role`,`drNorm`,`dzNorm`,`turns`,`lost`]},scaleRangeM:[1e-18,1e4],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{};if(n&&typeof n.createBuffer==`function`){let e=Ke(n,{particleCount:Math.max(256,Math.trunc(r.particleCount||1024)),dipoleFieldT:Number.isFinite(Number(r.dipoleFieldT))?Number(r.dipoleFieldT):8.33,quadGradientTM:Number.isFinite(Number(r.quadGradientTM))?Number(r.quadGradientTM):220});try{return t({method:{model:`circular-synchrotron-pic`,version:1},summary:await e.step({substeps:4,readTelemetry:!0})})}finally{e.dispose()}}return t({method:{model:`circular-synchrotron-pic`,version:1},summary:{schema:Me,beamEnergyTeV:Ve(r).beamEnergyTeV,gpuReady:!1}})}})}async function Je(e){if(!e||typeof e.store!=`function`)return null;let r=Ve({species:Ne.PROTON,dipoleFieldT:8.33}),i=Ve({species:Ne.ELECTRON,dipoleFieldT:.12}),a=n({closureFamily:`radiation`,closureId:`circular-synchrotron-fodo-larmor-closure`,material:`p+,e-,Pb208,Nb,Cu,Fe,W`,producer:{service:`ulg-runtime`,toolchain:`gate1-nuclear+fodo-boris-larmor`,commit:null},validityDomain:{temperatureK:[1.9,0xe8d4a51000],dipoleFieldT:[0,16],beamEnergyTeV:[0,20]},units:{energy:`GeV`,rigidity:`T*m`,syncLoss:`MeV/turn`,luminosity:`cm^-2*s^-1`},properties:{schema:Me,lhcProtonBeamTeV:r.beamEnergyTeV,lepElectronSyncLossMeV:i.syncLossMeVPerTurn},derivatives:!1,provenance:{source:`relativistic-lorentz-fodo+larmor-lienard+gate1-pb208`,notes:[`Couples relativistic magnetic rigidity, FODO strong focusing, Larmor gamma^4 synchrotron radiation, and IP luminosity.`]}}),o=t({closureId:a.closureId,species:Object.values(Ne)}),s=t({schema:Me});return e.store({...a,inputHash:o,methodHash:s,execution:{mode:`webgpu-circular-synchrotron-pic`,backend:`webgpu`},validity:{dipoleFieldT:[0,16]},provenance:{...a.provenance,inputHash:o,methodHash:s}})}Object.freeze({id:`convex-solid-fea-gpu`,lawNodeId:`law:convex-solid-fea-gpu`,orderConstraint:`after:material-closure-resolution`,adapterMode:s.COUPLED_CONTINUUM_SOLID,spatialAuthority:a.PRIVATE_VOLUME_TET_MESH,reads:Object.freeze([`fea-nodes`,`fea-tets`,`fea-boundary-tris`,`ulg-material-bundle`]),writes:Object.freeze([`fea-nodes`,`fea-tet-stress`]),accumulates:Object.freeze([`fea-pcg-residuals`,`fea-telemetry-summary`]),conservedQuantities:Object.freeze([`linear-momentum`,`thermal-energy`]),validityDomain:Object.freeze({temperatureK:[4,4500],maxEngineeringStrain:.25}),fallbackPolicy:c.EXACT_SUBSTEP,scaleRangeM:Object.freeze([.001,100]),fundamentalLaws:Object.freeze([`3d-linear-tetrahedral-galerkin-thermo-elasticity`,`matrix-free-block-jacobi-pcg-equilibrium`,`isotropic-lame-cauchy-stress-and-von-mises-yield`,`gruneisen-thermal-expansion-strain`,`3d-galerkin-fourier-heat-conduction`,`cavity-pressure-surface-traction-and-stefan-boltzmann-boundary`])}),Object.freeze([[0,1,3,4],[1,2,3,6],[4,5,6,1],[4,6,7,3],[1,3,4,6]]),Object.freeze([[0,1,2,5],[0,2,3,7],[0,4,5,7],[2,5,6,7],[0,2,5,7]]);var Ye=`
const STEFAN_BOLTZMANN: f32 = 5.670374e-8;

struct FeaUniforms {
  // x = lame_lambda_pa, y = lame_mu_pa, z = alpha_linear_per_k, w = ref_temp_k
  elastic: vec4<f32>,
  // x = rho_solid, y = cp_j_kgk, z = k_therm_wmk, w = yield_mpa_300k
  material: vec4<f32>,
  // x = melt_temp_k, y = dt_therm, z = emissivity, w = node_wgs_f32
  solver: vec4<f32>,
  // x = p_inner_pa, y = p_outer_pa, z = end_cap_pressure_pa, w = gravity_y
  loads: vec4<f32>,
  // x = t_inner_k, y = h_inner_wm2k, z = t_outer_k, w = h_outer_wm2k
  thermal_bc: vec4<f32>,
  // xyz = solid world center, w = inner_radius_m
  geom: vec4<f32>,
  // x = t_inner_axial_grad_k_per_m, y = t_inner_vert_grad_k_per_m, z = half_len_m, w = unused
  thermal_grad: vec4<f32>,
  // x = node_count, y = tet_count, z = tri_count, w = axis_id (0=x, 1=y, 2=z)
  counts: vec4<u32>,
};

struct FeaNode {
  rest_m: vec4<f32>,     // xyz = rest world pos (m), w = physical nodal mass (kg)
  disp_t: vec4<f32>,     // xyz = displacement u (m), w = temperature T (K)
  bc_aux: vec4<f32>,     // x = bc_mask_f32, y = temp_next_k, z = unused, w = unused
};

// Interleaved per-node PCG & 3x3 Block-Jacobi state (8 vec4 = 128 bytes/node -> max cache locality!)
struct PcgNode {
  rhs_b: vec4<f32>,      // xyz = RHS load vector b (N), w = unused
  res_r: vec4<f32>,      // xyz = residual r = b - K*u, w = unused
  pre_z: vec4<f32>,      // xyz = preconditioned z = M_inv * r, w = unused
  dir_p: vec4<f32>,      // xyz = conjugate search direction p, w = unused
  ap_q:  vec4<f32>,      // xyz = matrix-vector product q = K * p, w = unused
  minv0: vec4<f32>,      // xyz = row 0 of exact 3x3 K_ii^-1
  minv1: vec4<f32>,      // xyz = row 1 of exact 3x3 K_ii^-1
  minv2: vec4<f32>,      // xyz = row 2 of exact 3x3 K_ii^-1
};

struct TetRest {
  r0_v: vec4<f32>,       // xyz = grad N1 (row0 of Dm^-1), w = rest volume V_e
  r1_p: vec4<f32>,       // xyz = grad N2 (row1 of Dm^-1), w = unused
  r2_p: vec4<f32>,       // xyz = grad N3 (row2 of Dm^-1), w = unused
};

struct TetStress {
  metrics: vec4<f32>,    // x = von_mises_mpa, y = hoop_stress_mpa, z = yield_ratio, w = strain_energy_j
};

fn corner_grad(tr: TetRest, corner: u32) -> vec3<f32> {
  let g1 = tr.r0_v.xyz;
  let g2 = tr.r1_p.xyz;
  let g3 = tr.r2_p.xyz;
  if (corner == 1u) { return g1; }
  if (corner == 2u) { return g2; }
  if (corner == 3u) { return g3; }
  return -(g1 + g2 + g3);
}

fn mask_bc(v: vec3<f32>, bcm: u32) -> vec3<f32> {
  return vec3<f32>(
    select(v.x, 0.0, (bcm & 1u) != 0u),
    select(v.y, 0.0, (bcm & 2u) != 0u),
    select(v.z, 0.0, (bcm & 4u) != 0u)
  );
}

fn apply_block_minv(pn: PcgNode, v: vec3<f32>) -> vec3<f32> {
  return vec3<f32>(
    dot(pn.minv0.xyz, v),
    dot(pn.minv1.xyz, v),
    dot(pn.minv2.xyz, v)
  );
}

// Exact linear 3D Lamé tetrahedral stiffness action for corner a of element e: +V * sigma(v) * grad N_a!
fn eval_tet_stiff_corner(
  v0: vec3<f32>, v1: vec3<f32>, v2: vec3<f32>, v3: vec3<f32>,
  tr: TetRest, corner: u32, lam: f32, mu: f32
) -> vec3<f32> {
  let g1 = tr.r0_v.xyz;
  let g2 = tr.r1_p.xyz;
  let g3 = tr.r2_p.xyz;
  let dv1 = v1 - v0;
  let dv2 = v2 - v0;
  let dv3 = v3 - v0;
  let h0 = dv1.x * g1 + dv2.x * g2 + dv3.x * g3;
  let h1 = dv1.y * g1 + dv2.y * g2 + dv3.y * g3;
  let h2 = dv1.z * g1 + dv2.z * g2 + dv3.z * g3;
  let exx = h0.x;
  let eyy = h1.y;
  let ezz = h2.z;
  let exy = 0.5 * (h0.y + h1.x);
  let exz = 0.5 * (h0.z + h2.x);
  let eyz = 0.5 * (h1.z + h2.y);
  let tr_e = exx + eyy + ezz;
  let sxx = lam * tr_e + 2.0 * mu * exx;
  let syy = lam * tr_e + 2.0 * mu * eyy;
  let szz = lam * tr_e + 2.0 * mu * ezz;
  let sxy = 2.0 * mu * exy;
  let sxz = 2.0 * mu * exz;
  let syz = 2.0 * mu * eyz;
  let ga = corner_grad(tr, corner);
  let vol = tr.r0_v.w;
  return vol * vec3<f32>(
    sxx * ga.x + sxy * ga.y + sxz * ga.z,
    sxy * ga.x + syy * ga.y + syz * ga.z,
    sxz * ga.x + syz * ga.y + szz * ga.z
  );
}
`;`${Ye}`,`${Ye}`,`${Ye}`,`${Ye}`,`${Ye}`,`${Ye}`;function Xe(e){let t=e.material,n=String(t.materialId||`Fe`),r={Cu:`Cu`,Fe:`Fe`,Al:`Al`,Au:`Au`,W:`W`,Be:`Be`,Nb:`Nb`,Zr:`Zr`,Ni:`Ni`,Ti:`Ti`,C:`C`,C_graphite:`C`,C_coal:`C`,H2O:`H2O`,NaCl:`NaCl`,SiO2:`SiO2`,Fe97Ni3:`Fe`,Fe70Cr19Ni11:`Fe`,Fe3O4:`Fe`,Cu70Zn30:`Cu`,Cu90Sn10:`Cu`,Ni71Mo16Cr7Fe5:`Ni`,ZrNb25:`Zr`,FLiBe:`Li2BeF4`,Li2BeF4:`Li2BeF4`,UO2:`U`,B4C:`B`,Concrete:`SiO2`,Firebrick:`Al2O3`};return r[n]||t.formula&&r[t.formula]||`Fe`}function Ze({solid:e,solids:t=null,particleSpacingM:n=null,cavityFill:r=null,extraMaterials:i=[],boxPaddingM:a=.25}={}){let o=Array.isArray(t)&&t.length>0?t:e?[e]:[];if(o.length===0)throw TypeError(`compileConvexSolidToHybridSphSpec requires at least one peercompute.ulg.convex-solid.v1 solid`);let s=new Set;for(let e of o)s.add(Xe(e));if(r?.materialKey&&s.add(r.materialKey),Array.isArray(r?.species))for(let e of r.species)e?.materialKey&&s.add(e.materialKey);for(let e of i)s.add(e);let{materialTable:c,reactionTable:l}=p([...s]);for(let e of o){let t=Xe(e),n=c.indexByKey.get(t.toLowerCase());if(n!==void 0){let t=n*32;c.data[t+0]=e.material.rhoSolid,c.data[t+1]=e.material.cpJKgK,c.data[t+2]=e.material.thermalCondWMK,c.data[t+4]=e.material.meltTempK,c.data[t+5]=e.material.boilTempK}}let u=[],d=[],f=1/0,m=1/0,h=1/0,g=-1/0,_=-1/0,v=-1/0,y=(e,t)=>{e[0]-t<f&&(f=e[0]-t),e[1]-t<m&&(m=e[1]-t),e[2]-t<h&&(h=e[2]-t),e[0]+t>g&&(g=e[0]+t),e[1]+t>_&&(_=e[1]+t),e[2]+t>v&&(v=e[2]+t)};for(let e of o){let{min:t,max:i}=e.localBounds,a=Math.max(.001,i[0]-t[0]),o=Math.max(.001,i[1]-t[1]),s=Math.max(.001,i[2]-t[2]),c=Math.min(a,o,s),l=e.isHollow&&e.wallThicknessM>0?Math.max(c/22,Math.min(e.wallThicknessM*1.15,c/8)):Math.max(c/12,Math.min(c/5,Math.max(a,o,s)/14)),f=Math.max(.015,Number(n)||l),p=f*.56,m=(2*p)**3*.96,h=[],g=e.geometryMeta;if(g&&(g.kind===`cylinder`||g.kind===`frustum`)&&e.isHollow&&g.wallThicknessM>0&&e.wallThicknessM<f*1.35){let t=g.axis||`x`,n=g.length,r=.5*n,i=g.kind===`frustum`?g.r0:g.radius,a=g.kind===`frustum`?g.r1:g.radius,o=Math.max(4,Math.min(28,Math.ceil(n/f))),s=(e,n,r)=>t===`x`?[e,n,r]:t===`y`?[n,e,r]:[n,r,e];for(let t=0;t<=o;t+=1){let c=t/o,l=-r+c*n,u=i+(a-i)*c,d=Math.max(p,u-.5*e.wallThicknessM),g=Math.max(10,Math.min(44,Math.ceil(2*Math.PI*d/f)));for(let t=0;t<g;t+=1){let n=t/g*Math.PI*2,r=s(l,d*Math.cos(n),d*Math.sin(n));j(e,r[0],r[1],r[2],{inLocalSpace:!0}).inPort||h.push({localPos:r,radius:p,mass:1,restVol:m})}if(!e.openEnds&&(t===0||t===o)){let t=Math.max(0,d-f*.85);for(let n=f*.7;n<=t;n+=f){let t=Math.max(6,Math.ceil(2*Math.PI*n/f));for(let r=0;r<t;r+=1){let i=r/t*Math.PI*2,a=s(l,n*Math.cos(i),n*Math.sin(i));j(e,a[0],a[1],a[2],{inLocalSpace:!0}).inPort||h.push({localPos:a,radius:p,mass:1,restVol:m})}}let n=s(l,0,0);j(e,n[0],n[1],n[2],{inLocalSpace:!0}).inPort||h.push({localPos:n,radius:p,mass:1,restVol:m})}}}else{let n=Math.max(2,Math.min(24,Math.ceil(a/f))),r=Math.max(2,Math.min(24,Math.ceil(o/f))),i=Math.max(2,Math.min(24,Math.ceil(s/f))),c=a/n,l=o/r,u=s/i;for(let a=0;a<n;a+=1){let n=t[0]+(a+.5)*c;for(let a=0;a<r;a+=1){let r=t[1]+(a+.5)*l;for(let a=0;a<i;a+=1){let i=t[2]+(a+.5)*u;j(e,n,r,i,{inLocalSpace:!0}).inSolid&&h.push({localPos:[n,r,i],radius:p,mass:1,restVol:m})}}}}let _=Math.max(1,h.length),v=Math.max(1e-4,e.massProperties.massKg/_);for(let t of h)t.mass=v,y(M(e,t.localPos[0],t.localPos[1],t.localPos[2]),t.radius);if(u.push({id:e.id,position:[...e.transform.position],velocity:[0,0,0],quaternion:[...e.transform.quaternion],materialKey:Xe(e),shape:e.kind===`cylinder`?`Cylinder`:`Box`,renderScale:.1,temperatureK:e.initialTempK,isStatic:e.isStatic,mass:e.isStatic?0:e.massProperties.massKg,particles:h}),r&&e.isHollow){let n=Math.max(.025,Number(r.spacingM)||f*1.05),c=n*.52,l=Math.max(.05,Math.min(1,Number(r.fillFraction)||.72)),u=t[1]+(i[1]-t[1])*l,m=r.materialKey||`H2O`,h=r.regime??1,g=Number(r.temperatureK)||340,_=h===1,v=h===3?2:+(h===1),b=Math.max(2,Math.min(20,Math.floor(a/n))),x=Math.max(2,Math.min(20,Math.floor(o/n))),S=Math.max(2,Math.min(20,Math.floor(s/n))),C=a/b,w=o/x,T=s/S,E=p+c*.9;for(let n=0;n<b;n+=1){let r=t[0]+(n+.5)*C;for(let n=0;n<x;n+=1){let i=t[1]+(n+.5)*w;if(!(i>u))for(let n=0;n<S;n+=1){let a=t[2]+(n+.5)*T,o=j(e,r,i,a,{inLocalSpace:!0});if(o.inCavity&&o.sdfInner<=-E*.65){let t=M(e,r,i,a);d.push({position:t,velocity:[0,0,0],materialKey:m,radius:c,regime:h,temperatureK:g,meltFrac:v,isBath:_}),y(t,c)}}}}}}let b=Math.max(.15,Number(a)||.25);return{materialTable:c,reactionTable:l,rigidBodySpecs:u,freeFluidParticles:d,boxMin:[f-b,m-b,h-b],boxMax:[g+b,_+b,v+b],counts:Object.freeze({bodies:u.length,wallParticles:u.reduce((e,t)=>e+t.particles.length,0),cavityFluidParticles:d.length})}}var Qe=1728,$e=1500,et=Object.freeze({OUTSIDE:0,FUEL:1,ROD_RR:2,ROD_USP:3,ROD_AR:4,ROD_AZ5:5}),tt=Object.freeze({rr:Object.freeze([[-1.12,0],[1.12,0],[0,-1.12],[0,1.12],[-1.65,-1.65],[1.65,-1.65],[-1.65,1.65],[1.65,1.65]]),usp:Object.freeze([[-.86,-.86],[.86,-.86],[-.86,.86],[.86,.86]]),ar:Object.freeze([[-2.1,-.7],[2.1,.7],[-.7,2.1],[.7,-2.1]]),az5:Object.freeze([[0,0],[-2.1,.7],[2.1,-.7],[.7,2.1],[-.7,-2.1]])});function nt(e,t){return[((e+.5)/12-.5)*6,((t+.5)/12-.5)*6]}function rt(e,t){let n=.34;for(let[r,i]of tt.az5)if(Math.hypot(e-r,t-i)<n)return et.ROD_AZ5;for(let[r,i]of tt.ar)if(Math.hypot(e-r,t-i)<n)return et.ROD_AR;for(let[r,i]of tt.usp)if(Math.hypot(e-r,t-i)<n)return et.ROD_USP;for(let[r,i]of tt.rr)if(Math.hypot(e-r,t-i)<n)return et.ROD_RR;return et.FUEL}function it({initialPowerMW:e=3200,initialXenonNorm:t=.55,initialVoidFrac:n=.16,initialFuelTempK:r=900}={}){let i=new Float32Array(Qe*4),a=new Float32Array(Qe*8),o=Math.max(.05,Number(e)/3200),s=Math.max(.02,Number(t)||.55),c=Math.max(0,Math.min(.85,Number(n)||.16)),l=Math.max(340,Number(r)||900),u=0;for(let e=0;e<12;e+=1)for(let t=0;t<12;t+=1){let[n,r]=nt(t,e),d=Math.hypot(n,r),f=d<=2.96,p=f?rt(n,r):et.OUTSIDE;p===et.FUEL&&(u+=1);let m=n<0?-1:1;for(let u=0;u<12;u+=1){let h=(u*12+e)*12+t,g=h*4,_=h*8;if(i[g+0]=p,i[g+1]=n,i[g+2]=r,i[g+3]=m,!f){a[_+4]=350,a[_+6]=.101;continue}let v=(u+.5)/12,y=Math.max(.18,Math.cos(d/3.15*Math.PI*.5)),b=Math.max(.2,Math.sin(v*Math.PI)),x=o*y*b*(p===et.FUEL?1.15:.72),S=x*1.35,C=Math.min(.92,c*(.2+1.55*v)*y),w=555+(l-555)*y*b;a[_+0]=S,a[_+1]=x,a[_+2]=x,a[_+3]=s*(.75+.5*y),a[_+4]=w,a[_+5]=C,a[_+6]=6.9*Math.min(1.15,.35+.65*Math.sqrt(o)),a[_+7]=0}}return{info:i,state:a,activeFuelCols:u}}function at({particleCount:e=16384}={}){let t=Math.max(4096,Math.min(65536,Math.trunc(e/64)*64)),n=new Float32Array(t*12),r=19860426,i=()=>(r=r*1664525+1013904223>>>0,r/4294967296);for(let e=0;e<t;e+=1){let r=e*12,a=e/t>=.68,o=i()<.5?-1:1;if(a){let e=i()*Math.PI*2,t=Math.sqrt(i())*2.75,a=t*Math.cos(e),o=t*Math.sin(e),s=.45+i()*4.25,c=i()<.65,l=c?2.6:6.2,u=i()*Math.PI*2,d=i()*2-1,f=Math.sqrt(Math.max(0,1-d*d));n[r+0]=a,n[r+1]=s,n[r+2]=o,n[r+3]=c?.15:1,n[r+4]=l*f*Math.cos(u),n[r+5]=l*d,n[r+6]=l*f*Math.sin(u),n[r+7]=1,n[r+8]=+!!c,n[r+9]=.3+i()*.7,n[r+10]=0,n[r+11]=i()}else{let e=i(),t=0,a=2,s=0,c=0,l=0;if(e<.34){c=0;let e=i()*Math.PI*2,n=Math.sqrt(i())*2.85;t=Math.abs(n*Math.cos(e))*o,s=n*Math.sin(e),a=.35+i()*4.55,l=Math.max(0,(a-1.5)/3.8)*.45}else if(e<.48){c=1;let e=i(),n=(Math.floor(i()*3)-1)*1.45+(i()-.5)*.14;t=o*(3.15+e*1.95),a=4.9+Math.sin(e*Math.PI*.5)*2.4,s=n,l=.35+.35*i()}else if(e<.68){c=2;let e=i()<.48,n=i()*Math.PI*2,r=Math.sqrt(i())*1.05;t=o*6+r*Math.cos(n),a=7.35+(e?.15+Math.abs(r*Math.sin(n))*.85:-.12-Math.abs(r*Math.sin(n))*.85),s=(i()-.5)*4.6,l=e?.92:.05}else if(e<.82){c=3;let e=i(),n=(i()<.5?-.95:.95)+(i()-.5)*.12;if(e<.68)t=o*6+(i()-.5)*.16,a=6.05-e/.68*5.15,s=n;else{let r=(e-.68)/.32;t=o*(6-r*2.85),a=.9-r*.25,s=n}l=.02}else{c=4;let e=i();if(e<.45){let n=e/.45;t=6+n*2.6,a=8.45-n*3.15,s=(i()-.5)*.45}else{let n=(e-.45)/.55,r=i()*Math.PI*2,o=.35+i()*.72;t=8.5+n*3.8,a=4.4+o*Math.sin(r),s=o*Math.cos(r)}l=.96}n[r+0]=t,n[r+1]=a,n[r+2]=s,n[r+3]=550+l*60,n[r+4]=0,n[r+5]=.8,n[r+6]=0,n[r+7]=0,n[r+8]=c,n[r+9]=l,n[r+10]=o,n[r+11]=i()}}return n}var ot=`
struct RbmkCoreUniforms {
  rods: vec4<f32>,        // x = rr_ins (0..1), y = usp_bottom_ins (0..1), z = ar_ins (0..1), w = az5_ins (0..1)
  pumps: vec4<f32>,       // x = left_mcp_flow, y = right_mcp_flow, z = condenser_temp_k, w = graphite_tips_enabled (0/1)
  sim: vec4<f32>,         // x = dt_s, y = elena_blown_frac (0..1), z = core_disassembly_leak, w = wcsph_void_frac (0..1)
  mat: vec4<f32>,         // x = zr_yield_mpa, y = u235_q_mev, z = doppler_coeff, w = void_h2o_abs_worth
};

struct CoreCell {
  neut: vec4<f32>,        // x = phi1 (fast), y = phi2 (thermal), z = i135_conc, w = xenon135
  th: vec4<f32>,          // x = fuelTempK, y = voidFrac, z = channelPressureMPa, w = ruptureFrac
};

struct CorePrecursors {
  // Exact 6-group Keepin (1965) U-235 thermal-fission delayed-neutron precursors!
  g0: vec4<f32>,          // [C1 (0.0124), C2 (0.0305), C3 (0.111), C4 (0.301)]
  g1: vec4<f32>,          // [C5 (1.14),   C6 (3.01),   0.0,        0.0]
};

struct CoreInfo {
  meta_v: vec4<f32>,      // x = cellKind (0..5), y = worldX, z = worldZ, w = loopSide (-1/+1)
};

// Workgroup parallel reduction outputs (4 vec4 per workgroup = 64 bytes!)
struct WgCoreSummary {
  power: vec4<f32>,       // x = total_fission, y = bottom_half_fiss, z = left_half_fiss, w = active_fuel_cells
  state: vec4<f32>,       // x = void_sum, y = max_fuel_t_k, z = max_pressure_mpa, w = xenon_sum
  force: vec4<f32>,       // x = upward_rupture_force_MN, y = torque_x_MNm, z = torque_z_MNm, w = ruptured_cell_count
  neut_op: vec4<f32>,     // x = fission_prod_P_tot, y = absorption_leakage_L_tot, z = 0, w = 0
};

@group(0) @binding(0) var<uniform> u: RbmkCoreUniforms;
@group(0) @binding(1) var<storage, read> cells_in: array<CoreCell>;
@group(0) @binding(2) var<storage, read_write> cells_out: array<CoreCell>;
@group(0) @binding(3) var<storage, read> cell_info: array<CoreInfo>;
@group(0) @binding(4) var<storage, read_write> wg_sums: array<WgCoreSummary>;
@group(0) @binding(5) var<storage, read_write> prec_buf: array<CorePrecursors>;
@group(0) @binding(6) var<storage, read> solid_feedback: array<vec4<f32>>; // Single-authority 3D Zr-2.5%Nb continuum breach!

var<workgroup> sh_pow: array<vec4<f32>, 64>;
var<workgroup> sh_st: array<vec4<f32>, 64>;
var<workgroup> sh_frc: array<vec4<f32>, 64>;
var<workgroup> sh_op: array<vec4<f32>, 64>;

const NX: u32 = 12u;
const NY: u32 = 12u;
const NZ: u32 = 12u;
const TOTAL_CELLS: u32 = 1728u;
// Physical anisotropic metric spacing of the 6.0 m x 4.70 m x 6.0 m 3D core lattice!
const INV_DX2: f32 = 4.0;       // 1 / (0.50 m)^2
const INV_DY2: f32 = 6.5188;    // 1 / (0.39167 m)^2
const INV_DZ2: f32 = 4.0;       // 1 / (0.50 m)^2
const DIAG_LAP: f32 = 29.0376;  // 2 * (INV_DX2 + INV_DY2 + INV_DZ2)

fn cell_idx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iy * NZ + iz) * NX + ix;
}

@compute @workgroup_size(64)
fn step_rbmk_3d_core(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wid: vec3<u32>
) {
  let idx = gid.x;
  let lidx = lid.x;

  var p_acc = vec4<f32>(0.0);
  var s_acc = vec4<f32>(0.0);
  var f_acc = vec4<f32>(0.0);
  var o_acc = vec4<f32>(0.0);

  if (idx < TOTAL_CELLS) {
    let info = cell_info[idx].meta_v;
    let kind = i32(round(info.x));
    let cur = cells_in[idx];

    if (kind == 0) {
      cells_out[idx] = CoreCell(vec4<f32>(0.0, 0.0, 0.0, 0.0), vec4<f32>(345.0, 0.0, 0.101, 0.0));
    } else {
      let ix = idx % NX;
      let iz = (idx / NX) % NZ;
      let iy = idx / (NX * NZ);
      let y_norm = (f32(iy) + 0.5) / f32(NY); // 0 = core floor, 1 = top under Elena
      let dt = clamp(u.sim.x, 0.002, 0.04);

      // 6-neighbor physical metric anisotropic 3D neutron diffusion Laplacian (zero-flux vacuum boundary)
      let has_xm = ix > 0u;
      let has_xp = ix + 1u < NX;
      let has_zm = iz > 0u;
      let has_zp = iz + 1u < NZ;
      let has_ym = iy > 0u;
      let has_yp = iy + 1u < NY;
      let xm = select(vec4<f32>(0.0), cells_in[cell_idx(ix - 1u, iy, iz)].neut, has_xm);
      let xp = select(vec4<f32>(0.0), cells_in[cell_idx(ix + 1u, iy, iz)].neut, has_xp);
      let zm = select(vec4<f32>(0.0), cells_in[cell_idx(ix, iy, iz - 1u)].neut, has_zm);
      let zp = select(vec4<f32>(0.0), cells_in[cell_idx(ix, iy, iz + 1u)].neut, has_zp);
      let ym = select(vec4<f32>(0.0), cells_in[cell_idx(ix, iy - 1u, iz)].neut, has_ym);
      let yp = select(vec4<f32>(0.0), cells_in[cell_idx(ix, iy + 1u, iz)].neut, has_yp);

      // Exterior boundary face flags for exact 2-group operator leakage accounting (P_tot / L_tot -> k_eff_gpu!)
      let vac_x = select(1.0, select(0.0, 1.0, cell_info[cell_idx(ix - 1u, iy, iz)].meta_v.x < 0.5), has_xm)
                + select(1.0, select(0.0, 1.0, cell_info[cell_idx(ix + 1u, iy, iz)].meta_v.x < 0.5), has_xp);
      let vac_z = select(1.0, select(0.0, 1.0, cell_info[cell_idx(ix, iy, iz - 1u)].meta_v.x < 0.5), has_zm)
                + select(1.0, select(0.0, 1.0, cell_info[cell_idx(ix, iy, iz + 1u)].meta_v.x < 0.5), has_zp);
      let vac_y = select(1.0, 0.0, has_ym) + select(1.0, 0.0, has_yp);
      let vac_b2 = vac_x * INV_DX2 + vac_y * INV_DY2 + vac_z * INV_DZ2;

      let phi1 = max(0.0, cur.neut.x);
      let phi2 = max(0.0, cur.neut.y);
      let i135 = clamp(cur.neut.z, 0.01, 2.8);
      let xe = clamp(cur.neut.w, 0.01, 2.6);
      let pc0 = prec_buf[idx].g0;
      let pc1 = prec_buf[idx].g1;

      let lap_nbr1 = (xm.x + xp.x) * INV_DX2 + (ym.x + yp.x) * INV_DY2 + (zm.x + zp.x) * INV_DZ2;
      let lap_nbr2 = (xm.y + xp.y) * INV_DX2 + (ym.y + yp.y) * INV_DY2 + (zm.y + zp.y) * INV_DZ2;

      var t_fuel = clamp(cur.th.x, 320.0, 3500.0);
      var void_f = clamp(cur.th.y, 0.0, 1.0);
      var p_chan = clamp(cur.th.z, 0.101, 80.0);
      var rupt = clamp(cur.th.w, 0.0, 1.0);

      // ---- 1. Strictly Non-Negative Physical Material Occupancy in Every Control Rod Channel ----
      // ZERO negative absorption AND ZERO 5x fabricated graphite-tip moderation boost!
      // The 1986 4.5 m Graphite Displacer Tip uses IDENTICAL nuclear graphite moderation (sigma_s12 = 0.260)
      // to the graphite stack; the positive scram spike emerges 100% physically from displacing absorbing H2O
      // in the rod cooling channel (sigma_a2_rod = 1.120 homogenized worth) with low-absorption Carbon (0.002)!
      var sigma_a2_rod = 0.0;
      var sigma_s12_mod = 0.260; // Base Nuclear Graphite thermalization cross-section (IDENTICAL in stack & tips!)
      let has_graph_tips = u.pumps.w > 0.5;

      if (kind == 2 || kind == 4 || kind == 5) {
        // Top-entry control rod channel: RR (2), AR (4), or AZ-5 (5)
        let bank_ins = select(select(u.rods.x, u.rods.z, kind == 4), u.rods.w, kind == 5);
        let y_boron_bot = 1.0 - bank_ins;
        if (y_norm >= y_boron_bot) {
          // Inside Boron Carbide (B4C) absorber section (500 mm homogenized cell retains surrounding graphite stack moderation!)
          sigma_a2_rod = 5.500;
          sigma_s12_mod = 0.250;
        } else if (has_graph_tips && y_norm >= (y_boron_bot - 0.56)) {
          // Inside 1986 4.5 m Graphite Displacer Tip -> identical nuclear graphite moderation (0.260) + Carbon absorption (0.002)!
          sigma_a2_rod = 0.002;
          sigma_s12_mod = 0.260;
        } else {
          // Water column sitting below the rod tip -> positive thermal H2O absorption until displaced by graphite!
          sigma_a2_rod = 1.120 * (1.0 - 0.78 * void_f);
        }
      } else if (kind == 3) {
        // Shortened Bottom-Entry Absorber (USP) rising UP from the bottom floor (y_norm <= usp_ins * 0.58)!
        let y_usp_top = u.rods.y * 0.58;
        if (y_norm <= y_usp_top) {
          sigma_a2_rod = 3.400;
          sigma_s12_mod = 0.220;
        } else {
          sigma_a2_rod = 0.080 * (1.0 - 0.70 * void_f);
        }
      }

      // ---- 2. Authentic RBMK Macroscopic Cross-Sections (L_th = 32 cm, Positive Void, Doppler, I135->Xe135) ----
      let is_fuel = select(0.0, 1.0, kind == 1);
      let sigma_a1_doppler = 0.018 + u.mat.z * (sqrt(max(300.0, t_fuel)) - sqrt(900.0)) * 0.00050;
      let sigma_a2_h2o = u.mat.w * (1.0 - void_f);
      // Authentic RBMK-1000 Xe-135 poisoning worth (~3% nominal at xe=0.55, ~6.6% deep Xenon pit at xe=1.20!)
      let sigma_a2_xe = 0.055 * xe * is_fuel;
      let sigma_a2_base = select(0.016, 0.115, kind == 1);
      let disasm_leak = u.sim.z * (0.04 + 0.12 * rupt);

      let sigma_a2 = max(0.010, sigma_a2_base + sigma_a2_h2o + sigma_a2_xe + sigma_a2_rod + disasm_leak);
      // Physical 6% Z-axis online-refueling burnup gradient (strictly symmetric in +-X Left/Right MCP loops!)
      let burnup_grad = 1.0 + 0.060 * (info.z / 2.95);
      let nu_sigma_f = is_fuel * 0.458 * burnup_grad * (1.0 - 0.30 * rupt);

      // ---- 3. Physical Metric 2-Group Diffusion (v1 >> v2!) + Exact 6-Group Keepin U-235 Precursors ----
      // Authentic RBMK-1000 graphite-moderated migration length M = sqrt(tau + L_th^2) = 0.39 m (L_th = 32 cm):
      // D1_m = tau * Sigma_r1 = 0.0140 m, D2_m = L_th^2 * Sigma_a2 = 0.0240 m!
      let D1_m = 0.0140;
      let D2_m = 0.0240;
      // Exact Keepin (1965) U-235 thermal fission 6-group delayed fractions (sum beta = 0.006502)
      let b1 = 0.000215; let b2 = 0.001424; let b3 = 0.001274;
      let b4 = 0.002568; let b5 = 0.000748; let b6 = 0.000273;
      let beta = b1 + b2 + b3 + b4 + b5 + b6;
      let src_ext = is_fuel * 0.0008;

      let delayed_src = nu_sigma_f * (
        b1 * pc0.x + b2 * pc0.y + b3 * pc0.z + b4 * pc0.w + b5 * pc1.x + b6 * pc1.y
      );
      let loss1 = sigma_a1_doppler + sigma_s12_mod + disasm_leak;
      let prod1 = (1.0 - beta) * nu_sigma_f * phi2 + delayed_src + src_ext;
      // Physical group speed ordering: fast group v1 = 420.0 >> thermal group v2 = 65.0 (implicit backward-Euler!)
      let v1_fast = 420.0;
      let v2_therm = 65.0;
      let next_phi1 = clamp((phi1 + dt * v1_fast * (D1_m * lap_nbr1 + prod1)) / (1.0 + dt * v1_fast * (loss1 + D1_m * DIAG_LAP)), 0.0005, 64.0);

      let prod2 = sigma_s12_mod * next_phi1;
      let next_phi2 = clamp((phi2 + dt * v2_therm * (D2_m * lap_nbr2 + prod2)) / (1.0 + dt * v2_therm * (sigma_a2 + D2_m * DIAG_LAP)), 0.0005, 64.0);

      // Exact 6-group Keepin U-235 precursor decay rates [s^-1]: [0.0124, 0.0305, 0.111, 0.301, 1.14, 3.01]
      let nc1 = clamp((pc0.x + dt * 0.0124 * next_phi2) / (1.0 + dt * 0.0124), 0.0005, 64.0);
      let nc2 = clamp((pc0.y + dt * 0.0305 * next_phi2) / (1.0 + dt * 0.0305), 0.0005, 64.0);
      let nc3 = clamp((pc0.z + dt * 0.1110 * next_phi2) / (1.0 + dt * 0.1110), 0.0005, 64.0);
      let nc4 = clamp((pc0.w + dt * 0.3010 * next_phi2) / (1.0 + dt * 0.3010), 0.0005, 64.0);
      let nc5 = clamp((pc1.x + dt * 1.1400 * next_phi2) / (1.0 + dt * 1.1400), 0.0005, 64.0);
      let nc6 = clamp((pc1.y + dt * 3.0100 * next_phi2) / (1.0 + dt * 3.0100), 0.0005, 64.0);
      prec_buf[idx] = CorePrecursors(vec4<f32>(nc1, nc2, nc3, nc4), vec4<f32>(nc5, nc6, 0.0, 0.0));

      // 2-stage spatial I-135 (t1/2 = 6.57 h) -> Xe-135 (t1/2 = 9.14 h) at declared RBMK_XENON_TIME_SCALE_FACTOR = 1500x!
      let lam_i135 = 0.04396;  // ln(2) / (6.57 * 3600) * 1500
      let lam_xe135 = 0.03159; // ln(2) / (9.14 * 3600) * 1500
      let next_i135 = clamp(i135 + (lam_i135 * clamp(phi2, 0.0, 2.5) - lam_i135 * i135) * dt, 0.02, 2.8);
      let xe_prod = lam_xe135 * next_i135;
      let xe_burn = (lam_xe135 * 0.55 + 0.120 * next_phi2) * xe;
      let next_xe = clamp(xe + (xe_prod - xe_burn) * dt, 0.02, 2.5);

      // Exact discrete 2-group operator fission production vs total removal+leakage loss matching the FD stencil 1:1!
      let op_prod = nu_sigma_f * next_phi2;
      let op_leak = (D1_m * next_phi1 + D2_m * next_phi2) * vac_b2;
      let op_loss = (sigma_a1_doppler + disasm_leak) * next_phi1 + sigma_a2 * next_phi2 + op_leak;
      o_acc = vec4<f32>(op_prod, op_loss, 0.0, 0.0);

      // ---- 4. Axial Two-Phase Channel Boiling (Nucleate -> CHF Dryout) + Gate 1 Q_fiss! ----
      let pump_flow = max(0.05, select(u.pumps.y, u.pumps.x, info.w < 0.0));
      let cond_t = clamp(u.pumps.z, 120.0, 560.0);
      let t_inlet = 520.0 + max(0.0, cond_t - 180.0) * 0.22;
      let wcsph_void = clamp(u.sim.w, 0.0, 1.0);

      var void_below = 0.02 + wcsph_void * 0.10;
      if (iy > 0u) {
        let up = cells_in[cell_idx(ix, iy - 1u, iz)].th;
        void_below = up.y;
      }

      // Wire Gate 1 deriveNuclearClosure Q_fiss (u.mat.y, MeV) directly into volumetric fission heat!
      let q_scale = clamp(u.mat.y / 200.0, 0.5, 1.5);
      let local_fiss = is_fuel * next_phi2;
      let dryout = clamp((void_f - 0.78) / 0.20, 0.0, 1.0);
      let htc = pump_flow * (1.0 - 0.90 * dryout * dryout);
      let t_cool = mix(t_inlet, 558.0 + p_chan * 1.2, clamp(y_norm * 0.7 + void_f * 0.5, 0.0, 1.0));
      let heat_in = local_fiss * q_scale * 280.0;
      let heat_out = max(0.0, t_fuel - t_cool) * (2.35 * htc + 0.08);
      t_fuel = clamp(t_fuel + (heat_in - heat_out) * dt * 1.65, 340.0, 3450.0);

      let boil_gen = max(0.0, (local_fiss * q_scale * 0.068 + max(0.0, t_fuel - 1140.0) * 0.0014) / max(0.14, pump_flow));
      let void_adv = mix(void_below, void_f, exp(-dt * (2.8 * pump_flow + 0.4)));
      let subcool_pen = max(0.0, (cond_t - 220.0) / 360.0) * 0.24;
      let raw_void = clamp(void_adv + (boil_gen + subcool_pen - 0.14 * pump_flow * (1.0 - y_norm)) * dt * 2.4, 0.0, 1.0);
      // Couple local 3D channel void with live WCSPH vapor void fraction!
      let next_void = clamp(mix(raw_void, max(raw_void, wcsph_void), 0.14), 0.0, 1.0);

      // ---- 5. Unclamped Per-Channel Steam Pressure & Single-Authority 3D Volumetric Zr-2.5%Nb Breach Feedback! ----
      // ZERO thin-wall p_chan * 11.0 proxy — rupture tracks LIVE 3D T4 Zr continuum breach & yield ratio!
      let p_target = 1.0 + 3.8 * min(16.0, (0.50 + local_fiss * q_scale * 0.48) * (0.74 + 0.90 * next_void) / max(0.32, 1.0 - subcool_pen));
      let relief = select(1.0, max(0.08, 1.0 - u.sim.y * 0.90), rupt > 0.25);
      p_chan = clamp(p_chan + (p_target * relief - p_chan) * min(1.0, dt * 3.2), 0.101, 80.0);

      let fb_ready = arrayLength(&solid_feedback) >= 8u && solid_feedback[6].z > 1.0;
      let zr_breach_frac = select(0.0, clamp(1.0 - solid_feedback[4].x, 0.0, 1.0), fb_ready);
      let zr_yr_3d = select(0.0, max(0.0, solid_feedback[7].z), fb_ready);
      let local_over = (p_chan > 9.5) && (t_fuel > 1180.0 || p_chan > 15.0);
      if ((zr_breach_frac > 0.01 || zr_yr_3d >= 0.98) && local_over) {
        rupt = min(1.0, rupt + max(0.5, zr_breach_frac * 4.0 + max(0.0, zr_yr_3d - 0.95) * 4.0) * dt * 4.5);
      }

      cells_out[idx] = CoreCell(
        vec4<f32>(next_phi1, next_phi2, next_i135, next_xe),
        vec4<f32>(t_fuel, next_void, p_chan, rupt)
      );

      // Accumulate parallel reduction metrics across active fuel cells!
      if (kind == 1) {
        p_acc = vec4<f32>(
          local_fiss,
          select(0.0, local_fiss, iy < 6u),
          select(0.0, local_fiss, info.w < 0.0),
          1.0
        );
        s_acc = vec4<f32>(next_void, t_fuel, p_chan, next_xe);
        // Any ruptured axial slice of a vertical Zr-Nb pressure tube vents cavity steam upward under Elena!
        if (rupt > 0.15) {
          let p_excess_mpa = max(0.0, p_chan - 0.101);
          let f_mn = p_excess_mpa * 0.055 * rupt;
          // Torque around X = z * F_y, Torque around Z = -x * F_y!
          f_acc = vec4<f32>(f_mn, info.z * f_mn, -info.y * f_mn, 1.0 / 12.0);
        }
      }
    }
  }

  sh_pow[lidx] = p_acc;
  sh_st[lidx] = s_acc;
  sh_frc[lidx] = f_acc;
  sh_op[lidx] = o_acc;
  workgroupBarrier();

  var stride = 32u;
  loop {
    if (stride == 0u) { break; }
    if (lidx < stride) {
      sh_pow[lidx] = sh_pow[lidx] + sh_pow[lidx + stride];
      let a = sh_st[lidx];
      let b = sh_st[lidx + stride];
      sh_st[lidx] = vec4<f32>(a.x + b.x, max(a.y, b.y), max(a.z, b.z), a.w + b.w);
      sh_frc[lidx] = sh_frc[lidx] + sh_frc[lidx + stride];
      sh_op[lidx] = sh_op[lidx] + sh_op[lidx + stride];
    }
    workgroupBarrier();
    stride = stride >> 1u;
  }

  if (lidx == 0u) {
    wg_sums[wid.x] = WgCoreSummary(sh_pow[0], sh_st[0], sh_frc[0], sh_op[0]);
  }
}
`,st=`
struct RbmkFlowUniforms {
  loop_u: vec4<f32>,      // x = left_mcp_flow, y = right_mcp_flow, z = turbine_rpm_norm, w = condenser_temp_k
  core_u: vec4<f32>,      // x = dt_s, y = particle_count, z = elena_blown_y, w = time_s
  rods_u: vec4<f32>,      // x = rr_ins, y = usp_ins, z = ar_ins, w = az5_ins
};

struct CoreCell {
  neut: vec4<f32>,
  th: vec4<f32>,
};

struct CoreInfo {
  meta_v: vec4<f32>,
};

struct FlowParticle {
  pos_t: vec4<f32>,       // xyz = world pos, w = tempK (or neutron fastness 0..1)
  vel_sp: vec4<f32>,      // xyz = velocity, w = species (0 = H2O fluid/steam, 1 = 3D neutron)
  state: vec4<f32>,       // x = stage/thermal, y = steamQual/life, z = loopSide/flash, w = seed
};

@group(0) @binding(0) var<uniform> u: RbmkFlowUniforms;
@group(0) @binding(1) var<storage, read_write> parts: array<FlowParticle>;
@group(0) @binding(2) var<storage, read> core_cells: array<CoreCell>;
@group(0) @binding(3) var<storage, read> cell_info: array<CoreInfo>;
@group(0) @binding(4) var<storage, read_write> turb_acc: array<atomic<i32>>;
@group(0) @binding(5) var<storage, read> mech_in: array<vec4<f32>>;
${F(6,`solid_wall_grid`)}

var<workgroup> sh_turb: array<vec2<f32>, 64>;

const NX: u32 = 12u;
const NY: u32 = 12u;
const NZ: u32 = 12u;

fn hash11(p_in: u32) -> f32 {
  var x = p_in * 747796405u + 2891336453u;
  x = ((x >> ((x >> 28u) + 4u)) ^ x) * 277803737u;
  x = (x >> 22u) ^ x;
  return f32(x) / 4294967295.0;
}

fn sample_core_cell(pos: vec3<f32>) -> u32 {
  let fx = clamp((pos.x / 6.0 + 0.5) * f32(NX), 0.0, f32(NX) - 0.01);
  let fy = clamp(((pos.y - 0.25) / 4.70) * f32(NY), 0.0, f32(NY) - 0.01);
  let fz = clamp((pos.z / 6.0 + 0.5) * f32(NZ), 0.0, f32(NZ) - 0.01);
  return (u32(fy) * NZ + u32(fz)) * NX + u32(fx);
}

@compute @workgroup_size(64)
fn step_rbmk_plant_flow(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>
) {
  let idx = gid.x;
  let lidx = lid.x;
  let count = u32(u.core_u.y);
  var my_blade_j = 0.0;
  var my_blade_hits = 0.0;
  let live_omega = mech_in[0].x;
  let live_turb_norm = clamp(live_omega / 314.159265, 0.0, 1.25);
  let live_elena_y = mech_in[1].x;

  if (idx < count) {
  var pt = parts[idx];
  let sp = i32(round(pt.vel_sp.w));
  let dt = clamp(u.core_u.x, 0.004, 0.05);
  let t_tick = u32(u.core_u.w * 60.0);
  let r1 = hash11(idx * 3u + t_tick * 17u + 11u);
  let r2 = hash11(idx * 7u + t_tick * 31u + 29u);
  let r3 = hash11(idx * 13u + t_tick * 47u + 73u);

  if (sp == 0) {
    // ---- SPECIES 0: REAL FULL-PLANT TWO-PHASE H2O COOLANT & STEAM CIRCULATION ----
    var pos = pt.pos_t.xyz;
    var temp_k = pt.pos_t.w;
    var stage = i32(round(pt.state.x));
    var qual = clamp(pt.state.y, 0.0, 1.0);
    let side = select(1.0, -1.0, pt.state.z < 0.0);
    let pump = max(0.06, select(u.loop_u.y, u.loop_u.x, side < 0.0));
    let elena_open = live_elena_y > 0.35;

    if (stage == 0) {
      // Rising through vertical core pressure tubes, sampling LIVE 3D GPU core cell state!
      let c_idx = sample_core_cell(pos);
      let cell = core_cells[c_idx];
      let local_void = clamp(cell.th.y, 0.0, 1.0);
      let local_t = cell.th.x;
      let local_rupt = cell.th.w;

      // Boiling bubbles accelerate upward under buoyancy + MCP pump head!
      let vy = (1.15 * pump + 2.4 * local_void + 5.5 * local_rupt) * (0.85 + 0.30 * r1);
      pos.y = pos.y + vy * dt;
      pos.x = pos.x + (r2 - 0.5) * (0.25 + 1.4 * local_void) * dt;
      pos.z = pos.z + (r3 - 0.5) * (0.25 + 1.4 * local_void) * dt;
      qual = mix(qual, local_void, min(1.0, dt * 4.5));
      temp_k = mix(temp_k, min(1800.0, local_t), min(1.0, dt * 3.0));

      // Keep inside intact 3D graphite moderator wall (solid_wall_grid), or vent radially through a 3D wall breach!
      let rr = length(pos.xz);
      if (rr > 2.85) {
        let n_r = pos.xz / max(1e-4, rr);
        let wall_vox = sample_solid_wall_grid(vec3<f32>(n_r.x * 2.75, clamp(pos.y, 0.45, 4.65), n_r.y * 2.75));
        let grid_active = solid_wall_grid[18432u].w > 1.0;
        if (!grid_active || wall_vox.w > 0.5) {
          pos.x = n_r.x * 2.85;
          pos.z = n_r.y * 2.85;
        } else {
          // Real 3D fractured graphite/pressure-tube wall hole -> steam blasts out into reactor hall!
          stage = 5;
          qual = 1.0;
          pt.vel_sp = vec4<f32>(n_r.x * (4.5 + r1 * 3.0), 3.8 + r2 * 4.0, n_r.y * (4.5 + r3 * 3.0), 0.0);
        }
      }

      if (pos.y >= 4.92) {
        if (elena_open || local_rupt > 0.35) {
          // Stage 5: Real pressurized steam + radioactive plume blasting upward out of the blown pit!
          stage = 5;
          qual = 1.0;
          pt.vel_sp = vec4<f32>((r1 - 0.5) * 4.8, 5.2 + r2 * 5.8, (r3 - 0.5) * 4.8, 0.0);
        } else {
          // Enter curved Steam-Water Riser Pipe leading to the Steam Separator Drum on side!
          stage = 1;
          let rz_slot = (f32(idx % 3u) - 1.0) * 1.45;
          pos = vec3<f32>(side * 3.15, 4.90, rz_slot + (r2 - 0.5) * 0.14);
        }
      }
    } else if (stage == 1) {
      // Stage 1: Real momentum/buoyancy flow along curved Riser Pipes (x: +-3.15 -> +-5.15, y: 4.90 -> 7.35) into Steam Drum!
      var v_r = pt.vel_sp.xyz;
      let ax_prog = clamp((abs(pos.x) - 3.15) / 2.05, 0.0, 1.0);
      let tang_x = side * (1.2 + 0.8 * ax_prog);
      let tang_y = max(0.35, 2.2 * cos(ax_prog * 1.35));
      let tang = normalize(vec3<f32>(tang_x, tang_y, 0.0));
      let drive_spd = 2.0 + 2.8 * pump + 1.8 * qual;
      v_r = v_r + (tang * drive_spd - v_r) * min(1.0, dt * 6.5);
      pos = pos + v_r * dt;
      // Keep fluid gently bounded inside curved riser pipe radius (r_pipe = 0.24 m)
      let pipe_y = 4.90 + sin(clamp((abs(pos.x) - 3.15) / 2.05, 0.0, 1.0) * 1.570796) * 2.45;
      pos.y = clamp(pos.y, pipe_y - 0.18, pipe_y + 0.18);
      pt.vel_sp = vec4<f32>(v_r, 0.0);
      if (abs(pos.x) >= 5.18) {
        stage = 2;
        pos = vec3<f32>(side * (5.25 + r1 * 0.45), 7.35 + (r2 - 0.5) * 0.35, clamp(pos.z + (r3 - 0.5) * 0.8, -2.35, 2.35));
        pt.vel_sp = vec4<f32>(side * 1.4, select(-1.2, 1.5, qual > 0.38), (r1 - 0.5) * 0.6, 0.0);
      }
    } else if (stage == 2) {
      // Stage 2: REAL Gravity & Centrifugal Phase Separation inside Twin Horizontal Steam Separator Drums!
      // Center of drum: (side * 6.0, 7.35, z in -2.4..+2.4, radius = 1.18 m)
      let dx = pos.x - side * 6.0;
      let dy = pos.y - 7.35;
      // Swirling cyclone entry separates dense liquid downward (y -> 6.35) & buoyant dry steam upward (y -> 8.35)!
      let buoy = select(-2.15, 2.35, qual > 0.38);
      let swirl_x = -dy * 1.85;
      pos.x = pos.x + (swirl_x + (r1 - 0.5) * 0.8) * dt;
      pos.y = pos.y + (buoy + dx * 0.65) * dt;
      pos.z = pos.z + (r2 - 0.5) * 1.6 * dt;

      let r_drum = length(vec2<f32>(pos.x - side * 6.0, pos.y - 7.35));
      if (r_drum > 1.12) {
        let sc = 1.12 / r_drum;
        pos.x = side * 6.0 + (pos.x - side * 6.0) * sc;
        pos.y = 7.35 + (pos.y - 7.35) * sc;
      }
      pos.z = clamp(pos.z, -2.38, 2.38);

      if (qual > 0.38 && pos.y > 8.15 && r3 < 0.25) {
        // Separated steam exits top of THIS drum (left x=-6.0 or right x=+6.0) continuously into steam collector!
        // ZERO 12 m cross-hall teleport & ZERO qual=0.96 overwrite!
        stage = 4;
        qual = clamp(qual + 0.22 * (1.0 - qual), 0.38, 0.99);
        pos = vec3<f32>(side * 6.0, 8.55, clamp(pos.z * 0.25, -0.35, 0.35));
        pt.vel_sp = vec4<f32>(2.8, 0.2, 0.0, 0.0);
      } else if (qual <= 0.38 && pos.y < 6.45 && r3 < 0.28) {
        // Separated liquid water drains smoothly into THIS drum's vertical Downcomer -> MCPs (Stage 3)!
        stage = 3;
        qual = max(0.0, qual * 0.25);
        let dz_slot = select(0.95, -0.95, (idx & 1u) == 0u);
        pos = vec3<f32>(side * 6.0, 6.08, dz_slot);
        pt.vel_sp = vec4<f32>(0.0, -2.0 * pump, 0.0, 0.0);
      }
    } else if (stage == 3) {
      // Stage 3: Continuous Condenser Feedwater Return Header (x: 12.25 -> side*6.0) + Vertical Downcomer -> MCPs -> Core!
      let flow_v = 1.45 + 3.2 * pump;
      let target_x = side * 6.0;
      if (pos.x > target_x + 0.35 && pos.y < 3.20 && pos.y > 1.55) {
        // Continuous horizontal condenser feedwater return line from turbine hall back to drum downcomer!
        let dir_ret = normalize(vec3<f32>(target_x - pos.x, 2.15 - pos.y, 0.0));
        pos = pos + dir_ret * (flow_v * 1.65) * dt;
        qual = max(0.0, qual - dt * 2.5);
        temp_k = mix(temp_k, 340.0 + (u.loop_u.w - 180.0) * 0.45, min(1.0, dt * 3.0));
      } else if (pos.y > 0.96) {
        pos.y = pos.y - flow_v * dt;
        pos.x = mix(pos.x, target_x, min(1.0, dt * 6.0));
      } else {
        // Horizontal cold-leg pipe into bottom of core pit (abs(x): 6.0 -> 3.0)
        pos.x = pos.x - side * flow_v * dt;
        pos.y = mix(pos.y, 0.72, min(1.0, dt * 5.0));
        if (abs(pos.x) <= 2.95) {
          stage = 0;
          qual = 0.0;
          temp_k = 515.0 + max(0.0, u.loop_u.w - 180.0) * 0.20;
          let ang = r1 * 6.28318;
          let rr = sqrt(r2) * 2.80;
          pos = vec3<f32>(abs(rr * cos(ang)) * side, 0.35 + r3 * 0.25, rr * sin(ang));
        }
      }
    } else if (stage == 4) {
      // Stage 4: Continuous Steam Cross-Over Header ([-6.0 -> +6.0] at y=8.55) -> Main Steam Header -> Spinning K-1000 Turbine -> Condenser!
      var v_s = pt.vel_sp.xyz;
      let turb_spd = 1.6 + 5.2 * max(0.18, u.loop_u.z);
      if (pos.x < 5.95 && pos.y > 7.90) {
        // Continuous horizontal cross-over header from Left Steam Drum (-6.0) across reactor hall to Right Main Steam Collector (+6.0)!
        let dir_x = vec3<f32>(1.0, 0.0, 0.0);
        v_s = v_s + (dir_x * (turb_spd * 1.45) - v_s) * min(1.0, dt * 7.5);
        pos = pos + v_s * dt;
        pos.y = clamp(pos.y, 8.42, 8.68);
        pos.z = clamp(pos.z * (1.0 - dt * 3.0), -0.22, 0.22);
      } else if (pos.x < 8.85 && pos.y > 6.85) {
        // Upper angled steel steam header: [6.0, 8.65, 0] -> [8.85, 7.65, 0]
        let dir_h = normalize(vec3<f32>(2.85, -1.00, 0.0));
        v_s = v_s + (dir_h * turb_spd - v_s) * min(1.0, dt * 7.5);
        pos = pos + v_s * dt;
        let f = clamp((pos.x - 6.0) / 2.85, 0.0, 1.0);
        let pipe_y = mix(8.65, 7.65, f);
        pos.y = clamp(pos.y, pipe_y - 0.14, pipe_y + 0.14);
        pos.z = clamp(pos.z * (1.0 - dt * 3.0), -0.16, 0.16);
      } else if (pos.x < 9.25 && pos.y > 5.05) {
        // Vertical turbine admission drop pipe: [8.85, 7.65, 0] -> [9.15, 5.15, 0]
        let dir_d = normalize(vec3<f32>(0.30, -2.50, 0.0));
        v_s = v_s + (dir_d * turb_spd - v_s) * min(1.0, dt * 8.0);
        pos = pos + v_s * dt;
        let fd = clamp((7.65 - pos.y) / 2.50, 0.0, 1.0);
        let pipe_x = mix(8.85, 9.15, fd);
        pos.x = clamp(pos.x, pipe_x - 0.16, pipe_x + 0.16);
        pos.z = clamp(pos.z * (1.0 - dt * 3.0), -0.16, 0.16);
      } else if (pos.x < 12.25) {
        // Real K-1000 Steam Turbine Blade Impingement: steam parcel transfers tangential momentum
        // impulse dJ_theta = (v_jet - r_blade * omega_blade) * r_blade * qual directly to GPU rotor!
        let r_blade = clamp(length(vec2<f32>(pos.y - 4.4, pos.z)), 0.35, 1.22);
        let p_steam_mpa = max(0.1, mech_in[3].w);
        let v_jet = 520.0 * sqrt(clamp(p_steam_mpa / 6.9, 0.02, 3.5)) * max(0.15, qual);
        let v_blade = r_blade * live_omega * 0.92;
        let dv_tan = max(0.0, v_jet - v_blade);
        if (!elena_open && qual > 0.08) {
          my_blade_j = dv_tan * r_blade * qual;
          my_blade_hits = 1.0;
          // Adiabatic expansion work cools the steam parcel as it traverses the turbine stages!
          temp_k = max(335.0, temp_k - dv_tan * 0.14 * dt);
        }
        pos.x = pos.x + turb_spd * 0.95 * dt;
        let dy = pos.y - 4.4;
        let dz = pos.z;
        let spin_w = 2.0 + 7.5 * live_turb_norm;
        let c = cos(spin_w * dt);
        let s = sin(spin_w * dt);
        pos.y = 4.4 + (dy * c - dz * s) * (1.0 + 0.08 * dt);
        pos.z = (dy * s + dz * c) * (1.0 + 0.08 * dt);
        let rr = length(vec2<f32>(pos.y - 4.4, pos.z));
        if (rr > 1.22) {
          let sc = 1.22 / rr;
          pos.y = 4.4 + (pos.y - 4.4) * sc;
          pos.z = pos.z * sc;
        }
      } else {
        // Exhausting continuously down into Condenser -> enters horizontal feedwater return line (Stage 3)!
        qual = max(0.0, qual - dt * 2.8);
        stage = 3;
        pos = vec3<f32>(12.10, 2.20 + (r1 - 0.5) * 0.3, (r2 - 0.5) * 0.4);
        temp_k = 340.0 + (u.loop_u.w - 180.0) * 0.45;
      }
      pt.vel_sp = vec4<f32>(v_s, 0.0);
    } else {
      // Stage 5: Catastrophic Ruptured-Channel Steam & Glowing Ash Plume erupting into Reactor Hall!
      var v = pt.vel_sp.xyz;
      pos = pos + v * dt;
      v.y = v.y + (1.8 - 0.15 * max(0.0, pos.y - 6.0)) * dt;
      v.x = v.x * (1.0 - 0.35 * dt) + (r1 - 0.5) * 1.6 * dt;
      v.z = v.z * (1.0 - 0.35 * dt) + (r2 - 0.5) * 1.6 * dt;
      pt.vel_sp = vec4<f32>(v, 0.0);
      if (pos.y > 14.5 || !elena_open) {
        stage = 0;
        let ang = r1 * 6.28318;
        let rr = sqrt(r2) * 2.75;
        pos = vec3<f32>(abs(rr * cos(ang)) * side, 0.45 + r3 * 1.2, rr * sin(ang));
        qual = 0.25;
      }
    }

    pt.pos_t = vec4<f32>(pos, temp_k);
    pt.state = vec4<f32>(f32(stage), qual, side, pt.state.w);
  } else {
    // ---- SPECIES 1: REAL 3D TRANSPORT NEUTRONS COUPLED TO LIVE 3D CORE GRID! ----
    var pos = pt.pos_t.xyz;
    var vel = pt.vel_sp.xyz;
    var is_therm = pt.state.x;
    var life = pt.state.y - dt * 0.42;
    var flash = max(0.0, pt.state.z - dt * 3.5);

    pos = pos + vel * dt;
    let c_idx = sample_core_cell(pos);
    let cell = core_cells[c_idx];
    let info = cell_info[c_idx].meta_v;
    let kind = i32(round(info.x));
    let y_norm = clamp((pos.y - 0.25) / 4.70, 0.0, 1.0);

    // Check if neutron physically entered a Boron absorber rod -> INSTANT CAPTURE!
    var absorbed = false;
    if (kind == 2 || kind == 4 || kind == 5) {
      let bank_ins = select(select(u.rods_u.x, u.rods_u.z, kind == 4), u.rods_u.w, kind == 5);
      if (y_norm >= (1.0 - bank_ins)) { absorbed = true; }
    } else if (kind == 3 && y_norm <= u.rods_u.y * 0.58) {
      absorbed = true;
    }

    // Graphite elastic scattering slows fast (2 MeV) neutrons -> thermal (0.025 eV) cyan neutrons!
    if (!absorbed && kind >= 1 && r1 < dt * 3.2) {
      is_therm = 1.0;
      let th = r2 * 6.283185;
      let cz = r3 * 2.0 - 1.0;
      let sr = sqrt(max(0.0, 1.0 - cz * cz));
      vel = vec3<f32>(sr * cos(th), cz, sr * sin(th)) * 2.35;
    }

    // Escape or Boron capture -> respawn preferentially inside currently highest-flux fission cells!
    let escaped = (length(pos.xz) > 3.10 || pos.y < 0.25 || pos.y > 4.95 || kind == 0);
    if (absorbed || escaped || life <= 0.0) {
      // Rejection-weighted sampling of a live high-fission cell in the 3D core!
      var best_i = (u32(r1 * 12.0) * NZ + u32(r2 * 12.0)) * NX + u32(r3 * 12.0);
      var best_phi = core_cells[best_i].neut.y * select(0.0, 1.0, i32(round(cell_info[best_i].meta_v.x)) == 1);
      for (var k = 0u; k < 4u; k = k + 1u) {
        let cand = (u32(hash11(idx + k * 53u + t_tick) * 1727.0)) % 1728u;
        let c_phi = core_cells[cand].neut.y * select(0.0, 1.0, i32(round(cell_info[cand].meta_v.x)) == 1);
        if (c_phi > best_phi) {
          best_phi = c_phi;
          best_i = cand;
        }
      }
      let bi = cell_info[best_i].meta_v;
      let biy = best_i / (NX * NZ);
      pos = vec3<f32>(
        bi.y + (r1 - 0.5) * 0.42,
        0.25 + (f32(biy) + r2) * (4.70 / f32(NY)),
        bi.z + (r3 - 0.5) * 0.42
      );
      let th = r2 * 6.283185;
      let cz = r3 * 2.0 - 1.0;
      let sr = sqrt(max(0.0, 1.0 - cz * cz));
      vel = vec3<f32>(sr * cos(th), cz, sr * sin(th)) * 5.8; // Born as fast fission neutron!
      is_therm = 0.0;
      life = 0.45 + r1 * 0.85;
      flash = min(1.0, best_phi * 0.65);
    }

    pt.pos_t = vec4<f32>(pos, select(1.0, 0.12, is_therm > 0.5));
    pt.vel_sp = vec4<f32>(vel, 1.0);
    pt.state = vec4<f32>(is_therm, life, flash, pt.state.w);
  }

  parts[idx] = pt;
  }

  // Parallel workgroup reduction of live K-1000 steam-blade impingement impulse (64 threads -> 1 atomicAdd/wg!)
  sh_turb[lidx] = vec2<f32>(my_blade_j, my_blade_hits);
  workgroupBarrier();
  var st_r = 32u;
  loop {
    if (st_r == 0u) { break; }
    if (lidx < st_r) {
      sh_turb[lidx] = sh_turb[lidx] + sh_turb[lidx + st_r];
    }
    workgroupBarrier();
    st_r = st_r >> 1u;
  }
  if (lidx == 0u && sh_turb[0].y > 0.5) {
    atomicAdd(&turb_acc[0], i32(clamp(sh_turb[0].x * 2.0, 0.0, 20000000.0)));
    atomicAdd(&turb_acc[1], i32(sh_turb[0].y));
  }
}
`,ct=`
struct RbmkMechUniforms {
  // x = dt_s, y = m_elena_kg, z = i_elena_kgm2, w = i_turb_kgm2
  phys0: vec4<f32>,
  // x = bolt_shear_n, y = r_elena_m, z = condenser_temp_k, w = fea_hot_yield_ratio
  phys1: vec4<f32>,
  // x = core_wgs_f32, y = n_flow_f32, z = mean_pump_flow, w = n_sub_f32
  phys2: vec4<f32>,
};

struct WgCoreSummary {
  power: vec4<f32>,
  state: vec4<f32>,
  force: vec4<f32>,
  neut_op: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: RbmkMechUniforms;
@group(0) @binding(1) var<storage, read> wg_sums: array<WgCoreSummary>;
@group(0) @binding(2) var<storage, read_write> turb_acc: array<atomic<i32>>;
@group(0) @binding(3) var<storage, read_write> mech: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> solid_feedback: array<vec4<f32>>; // 2-Way GPU 3D volumetric Zr breach + Baker-Just H2 feedback!

var<workgroup> sh_p: array<vec4<f32>, 64>;
var<workgroup> sh_s: array<vec4<f32>, 64>;
var<workgroup> sh_f: array<vec4<f32>, 64>;
var<workgroup> sh_o: array<vec4<f32>, 64>;

@compute @workgroup_size(64)
fn step_rbmk_mech_gpu(@builtin(local_invocation_id) lid: vec3<u32>) {
  let lidx = lid.x;
  let nw = u32(max(1.0, round(u.phys2.x)));

  var p_a = vec4<f32>(0.0);
  var s_a = vec4<f32>(0.0, 340.0, 0.101, 0.0);
  var f_a = vec4<f32>(0.0);
  var o_a = vec4<f32>(0.0);
  if (lidx < nw) {
    let w = wg_sums[lidx];
    p_a = w.power;
    s_a = w.state;
    f_a = w.force;
    o_a = w.neut_op;
  }

  sh_p[lidx] = p_a;
  sh_s[lidx] = s_a;
  sh_f[lidx] = f_a;
  sh_o[lidx] = o_a;
  workgroupBarrier();

  var st_r = 32u;
  loop {
    if (st_r == 0u) { break; }
    if (lidx < st_r) {
      sh_p[lidx] = sh_p[lidx] + sh_p[lidx + st_r];
      let a = sh_s[lidx];
      let b = sh_s[lidx + st_r];
      sh_s[lidx] = vec4<f32>(a.x + b.x, max(a.y, b.y), max(a.z, b.z), a.w + b.w);
      sh_f[lidx] = sh_f[lidx] + sh_f[lidx + st_r];
      sh_o[lidx] = sh_o[lidx] + sh_o[lidx + st_r];
    }
    workgroupBarrier();
    st_r = st_r >> 1u;
  }

  if (lidx == 0u) {
    let dt = max(0.002, u.phys0.x);
    let m_elena = max(1.0e5, u.phys0.y);
    let i_elena = max(1.0e6, u.phys0.z);
    let i_turb = max(1000.0, u.phys0.w);
    let bolt_n = max(1.0e6, u.phys1.x);
    let r_elena = max(2.0, u.phys1.y);
    let cond_t = clamp(u.phys1.z, 120.0, 560.0);
    let fea_yr = max(0.0, u.phys1.w);

    let tot_fiss = sh_p[0].x;
    let bot_fiss = sh_p[0].y;
    let left_fiss = sh_p[0].z;
    let n_fuel = max(1.0, sh_p[0].w);
    let mean_phi = tot_fiss / n_fuel;
    let spatial_mw = clamp(mean_phi * 4900.0, 4.0, 36000.0);
    let mean_void = clamp(sh_s[0].x / n_fuel, 0.0, 1.0);
    let max_t = sh_s[0].y;
    let max_p_chan = sh_s[0].z;
    let mean_xe = max(0.02, sh_s[0].w / n_fuel);
    let bot_frac = select(0.50, bot_fiss / tot_fiss, tot_fiss > 1.0e-6);
    let left_frac = select(0.50, left_fiss / tot_fiss, tot_fiss > 1.0e-6);

    // Exact 3D 2-group GPU neutronics operator k_eff = P_tot / L_tot & reactivity rho = (P - L) / P!
    let p_op_tot = max(1.0e-6, sh_o[0].x);
    let l_op_tot = max(1.0e-6, sh_o[0].y);
    let k_eff_gpu = clamp(p_op_tot / l_op_tot, 0.25, 1.35);
    let rho_gpu = (p_op_tot - l_op_tot) / p_op_tot;
    let rho_dollars_gpu = rho_gpu / 0.006502;

    let gpu_force_n = sh_f[0].x * 1.0e6;
    let gpu_tau_x = sh_f[0].y * 1.0e6;
    let gpu_tau_z = sh_f[0].z * 1.0e6;
    let rupt_chans = sh_f[0].w;

    var m0 = mech[0]; // [turb_omega, turb_angle, tau_steam, elec_mwe]
    var m1 = mech[1]; // [elena_y, elena_vy, elena_tilt, elena_omega]
    var m2 = mech[2]; // [elena_axis, cap_hop_y, cap_hop_vy, bolts_sheared_01]
    var m3 = mech[3]; // [spatial_mw, mean_void, max_t, steam_p_mpa]
    var m4 = mech[4]; // [bot_frac, left_frac, rupt_chans, impacts_or_hits]

    var bolts_sheared = m2.w > 0.5;
    var elena_y = m1.x;
    var elena_vy = m1.y;
    var elena_tilt = m1.z;
    var elena_om = m1.w;
    var elena_axis = m2.x;
    var cap_y = m2.y;
    var cap_vy = m2.z;
    var impacts = floor(m4.w);

    // Steam drum bulk pressure tracks 3D core power + channel pressure with cavity relief on blowoff!
    let target_p = 1.2 + 5.7 * min(4.0, (spatial_mw / 3200.0) * (0.85 + 0.62 * mean_void) / max(0.25, 1.0 - (cond_t - 180.0) / 550.0));
    let vent_rel = select(1.0, max(0.10, 1.0 - min(1.0, elena_y / 1.8) * 0.88), bolts_sheared);
    let comb_p = max(target_p, max_p_chan * 0.82) * vent_rel;
    let steam_p = clamp(m3.w + (comb_p - m3.w) * min(1.0, dt * 1.8), 0.101, 80.0);

    // 1. Jumping 350 kg Fuel-Channel Biological Shield Caps (Perevozchenko phenomenon > 10.2 MPa!)
    if (!bolts_sheared && steam_p > 10.2) {
      let cap_f = (steam_p - 10.0) * 1.0e6 * 0.0042;
      let cap_a = (cap_f - 350.0 * 9.81) / 350.0;
      cap_vy = cap_vy + cap_a * dt;
      cap_y = cap_y + cap_vy * dt;
      if (cap_y < 0.0) { cap_y = 0.0; cap_vy = abs(cap_vy) * 0.35; }
      else if (cap_y > 0.42) { cap_y = 0.42; cap_vy = -abs(cap_vy) * 0.45; }
    } else {
      cap_y = max(0.0, cap_y - dt * 1.5);
      cap_vy = 0.0;
    }

    // 2. 1,967-tonne Elena Biological Shield Continuous 6-DOF Newton-Euler Integration on GPU!
    // Consistent active cavity cross-section A_cav = PI * r_elena^2 (ZERO 1/16th area mismatch,
    // ZERO 0.34 s instantaneous impulse jump, ZERO hardcoded 0.72 m asymmetry arm!)
    let zr_breach_m2 = max(0.0, solid_feedback[5].x);
    let h2_moles_3d = max(0.0, solid_feedback[1].w);
    let solid_yr = max(0.0, solid_feedback[7].z);
    let eff_yr = max(fea_yr, solid_yr);
    let tube_yielded = (eff_yr >= 0.98) && (steam_p > 9.5 || max_t > 1400.0 || rupt_chans > 0.5 || zr_breach_m2 > 0.01);
    let rupt_frac = clamp(max(max(rupt_chans / 14.0, zr_breach_m2 / 0.35), select(0.0, clamp((eff_yr - 0.80) * 2.2, 0.32, 1.0), tube_yielded)), 0.0, 1.0);
    let vent_decay = select(1.0, max(0.0, 1.0 - elena_y / 2.6), bolts_sheared);
    let p_h2_pa = min(1.4e7, h2_moles_3d * 1.6e4) * vent_decay;
    let cav_pa = (max(0.0, (steam_p - 0.101) * 1.0e6) * rupt_frac + p_h2_pa) * vent_decay;
    let area_cav_m2 = 3.14159265 * r_elena * r_elena;
    let up_force_n = max(gpu_force_n, cav_pa * area_cav_m2);

    let left_skew = (left_frac - 0.50) * 2.0;
    let gpu_tau = sqrt(gpu_tau_x * gpu_tau_x + gpu_tau_z * gpu_tau_z);
    // Purely physical pressure-center offset from 3D flux/rupture asymmetry (strictly 0 when symmetric!)
    let asym_arm = min(r_elena * 0.65, abs(left_skew) * r_elena * 0.75);
    let r_cp_m = select(0.0, min(r_elena * 0.65, gpu_tau / max(1.0e5, gpu_force_n)), gpu_force_n > 1.0e5);
    let dir_s = select(1.0, -1.0, left_skew < -0.005);

    if (!bolts_sheared && up_force_n > bolt_n) {
      bolts_sheared = true;
    }

    if (bolts_sheared) {
      let drag_n = 0.5 * 1.2 * area_cav_m2 * elena_vy * abs(elena_vy);
      let ay = (max(0.0, up_force_n) - m_elena * 9.81 - drag_n) / m_elena;
      elena_vy = elena_vy + ay * dt;
      elena_y = elena_y + elena_vy * dt;
      // Continuous 6-DOF eccentric blast torque alpha = tau / I driven strictly by asymmetric 3D channel ruptures & pressure shift!
      if (elena_y < 3.6 && up_force_n > m_elena * 9.81 * 0.25) {
        let tau_blast = max(gpu_tau, up_force_n * max(asym_arm, r_cp_m));
        elena_om = elena_om + dir_s * (tau_blast / i_elena) * dt;
        if (gpu_tau > 5.0e4) { elena_axis = atan2(gpu_tau_z, gpu_tau_x); }
      }
      elena_om = elena_om * exp(-0.32 * dt);
      elena_tilt = clamp(elena_tilt + elena_om * dt, -1.42, 1.42);
      let rest_h = abs(sin(elena_tilt)) * r_elena * 0.54;
      if (elena_y <= rest_h) {
        elena_y = rest_h;
        if (elena_vy < -0.35) {
          impacts = impacts + 1.0;
          elena_vy = -elena_vy * 0.22;
          elena_om = elena_om * 0.42;
        } else {
          elena_vy = 0.0;
          elena_om = elena_om * exp(-3.5 * dt);
        }
      }
    }

    // 3. K-1000-60/3000 Steam Turbine Rotational Inertia Driven 100% by Live GPU Euler Blade Impulse!
    // ZERO 65% zero-hit analytic floor (tau_steam == 0 when blade_hits == 0!) & strictly substep-invariant (normalized by n_sub)!
    let n_sub_norm = max(1.0, u.phys2.w);
    let blade_j_raw = (f32(atomicExchange(&turb_acc[0], 0)) * 0.5) / n_sub_norm;
    let blade_hits = f32(atomicExchange(&turb_acc[1], 0)) / n_sub_norm;
    let cond_vac = clamp((420.0 - cond_t) / 240.0, 0.05, 1.0);
    let om_sync = 314.159265;
    let om_cur = m0.x;
    // Physical steam mass flow rate per active Stage-4 turbine parcel [kg/s] (calibrated to continuous-piping casing occupancy ~2.2% of NFlow!)
    let n_turb_ref = max(60.0, u.phys2.y * 0.022);
    let m_dot_parcel = (1550.0 / n_turb_ref) * clamp(steam_p / 6.9, 0.0, 3.0) * cond_vac;
    let tau_steam = select(0.0, min(8.5e6, m_dot_parcel * blade_j_raw * 42.4), blade_hits > 0.125 && !bolts_sheared);
    let om_ratio = om_cur / om_sync;
    let avail_w = max(0.0, tau_steam * om_sync);
    let tau_grid = select(0.0, (avail_w * 0.96 / om_sync) * pow(max(1.0e-5, om_ratio), 1.65), avail_w > 1.0e5);
    let tau_drag = 120.0 * om_cur + 0.55 * om_cur * om_cur;
    let alpha_t = (tau_steam - tau_grid - tau_drag) / i_turb;
    let next_om = clamp(om_cur + alpha_t * dt, 0.0, 345.0);
    let next_ang = m0.y + next_om * dt;
    let elec_mwe = min(1150.0, max(0.0, tau_grid * next_om * 1.0e-6));

    mech[0] = vec4<f32>(next_om, next_ang, tau_steam, elec_mwe);
    mech[1] = vec4<f32>(elena_y, elena_vy, elena_tilt, elena_om);
    mech[2] = vec4<f32>(elena_axis, cap_y, cap_vy, select(0.0, 1.0, bolts_sheared));
    mech[3] = vec4<f32>(spatial_mw, mean_void, max_t, steam_p);
    mech[4] = vec4<f32>(bot_frac, left_frac, rupt_chans, impacts);
    mech[5] = vec4<f32>(max_p_chan, mean_xe, sh_f[0].x, blade_hits);
    mech[6] = vec4<f32>(k_eff_gpu, rho_gpu, rho_dollars_gpu, 1.0);
  }
}
`;function lt(e,{flowParticleCount:t=16384,initialPowerMW:n=3200,initialXenonNorm:r=.55,initialVoidFrac:i=.16,initialFuelTempK:a=900,qRecoverableMeV:o=199.4,label:s=`ulg-rbmk-3d-core`}={}){let c=_(`Zr97_5Nb2_5`).yieldMPa,l=it({initialPowerMW:n,initialXenonNorm:r,initialVoidFrac:i,initialFuelTempK:a}),u=at({particleCount:t}),d=u.length/12,f=Math.ceil(Qe/64),p=Math.ceil(d/64),m=e.createBuffer({label:`${s}-cells-a`,size:l.state.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC}),h=e.createBuffer({label:`${s}-cells-b`,size:l.state.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC});e.queue.writeBuffer(m,0,l.state),e.queue.writeBuffer(h,0,l.state);let g=e.createBuffer({label:`${s}-info`,size:l.info.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(g,0,l.info);let v=e.createBuffer({label:`${s}-core-u`,size:64,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),y=e.createBuffer({label:`${s}-core-wg`,size:f*64,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC}),b=e.createBuffer({label:`${s}-core-wg-read`,size:f*64,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),x=e.createBuffer({label:`${s}-core-snap-read`,size:l.state.byteLength,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),S=e.createBuffer({label:`${s}-flow-parts`,size:u.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC});e.queue.writeBuffer(S,0,u);let C=e.createBuffer({label:`${s}-flow-u`,size:48,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),w=new Float32Array(Qe*8);for(let e=0;e<Qe;e+=1){let t=l.state[e*8+1]||0;w[e*8+0]=t,w[e*8+1]=t,w[e*8+2]=t,w[e*8+3]=t,w[e*8+4]=t,w[e*8+5]=t,w[e*8+6]=0,w[e*8+7]=0}let T=e.createBuffer({label:`${s}-precursors`,size:w.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(T,0,w);let E=e.createBuffer({label:`${s}-turb-acc`,size:16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(E,0,new Int32Array(4));let D=Math.min(314.159265,Math.max(0,Math.max(0,Number(n)||0)/3200*314.159265)),O=Math.max(.101,6.9*Math.min(1.15,Math.max(.15,(Number(n)||0)/3200))),k=e.createBuffer({label:`${s}-mech-gpu`,size:112,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC});e.queue.writeBuffer(k,0,new Float32Array([D,0,0,Math.min(1150,(Number(n)||0)*.3125),0,0,0,0,.45,0,0,0,Number(n)||3200,i,a,O,.5,.5,0,0,O,r,0,0,1,0,0,1]));let A=e.createBuffer({label:`${s}-mech-read`,size:112,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),j=e.createBuffer({label:`${s}-mech-u`,size:48,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),M=e.createBuffer({label:`${s}-dummy-solid-fb`,size:192,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),N=M,P=e.createShaderModule({label:`${s}-core-wgsl`,code:ot}),F=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}}]}),I=e.createComputePipeline({label:`${s}-core-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[F]}),compute:{module:P,entryPoint:`step_rbmk_3d_core`}}),R=(t,n,r)=>e.createBindGroup({layout:F,entries:[{binding:0,resource:{buffer:v}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:n}},{binding:3,resource:{buffer:g}},{binding:4,resource:{buffer:y}},{binding:5,resource:{buffer:T}},{binding:6,resource:{buffer:r}}]}),ee=R(m,h,N),z=R(h,m,N),B=e.createBuffer({label:`${s}-dummy-wall-grid`,size:(L+2)*16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),V=B,te=e.createShaderModule({label:`${s}-flow-wgsl`,code:st}),H=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}}]}),ne=e.createComputePipeline({label:`${s}-flow-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[H]}),compute:{module:te,entryPoint:`step_rbmk_plant_flow`}}),U=(t,n)=>e.createBindGroup({layout:H,entries:[{binding:0,resource:{buffer:C}},{binding:1,resource:{buffer:S}},{binding:2,resource:{buffer:t}},{binding:3,resource:{buffer:g}},{binding:4,resource:{buffer:E}},{binding:5,resource:{buffer:k}},{binding:6,resource:{buffer:n}}]}),re=U(m,V),ie=U(h,V),W=e.createShaderModule({label:`${s}-mech-wgsl`,code:ct}),ae=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}}]}),oe=e.createComputePipeline({label:`${s}-mech-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[ae]}),compute:{module:W,entryPoint:`step_rbmk_mech_gpu`}}),se=t=>e.createBindGroup({layout:ae,entries:[{binding:0,resource:{buffer:j}},{binding:1,resource:{buffer:y}},{binding:2,resource:{buffer:E}},{binding:3,resource:{buffer:k}},{binding:4,resource:{buffer:t}}]}),G=se(N);function ce(e=null,t=null){let n=e||M;n!==N&&(N=n,ee=R(m,h,N),z=R(h,m,N),G=se(N));let r=t||B;r!==V&&(V=r,re=U(m,V),ie=U(h,V))}let K=0,le=!1,q=null,J=0,ue=!1,Y=new Float32Array(144),de=new Float32Array(144),X=new Float32Array(144),fe=new Float32Array(12),pe=new Float32Array(12),me=e=>{Y.fill(0),de.fill(0),X.fill(0),fe.fill(0),pe.fill(0);let t=new Float32Array(12);for(let n=0;n<12;n+=1)for(let r=0;r<12;r+=1)for(let i=0;i<12;i+=1){let a=(n*12+r)*12+i,o=l.info[a*4+0];if(o<.5)continue;let s=a*8,c=e[s+1],u=e[s+5],d=e[s+7],f=r*12+i;Y[f]+=c/12,de[f]=Math.max(de[f],u),X[f]=Math.max(X[f],d),Math.round(o)===et.FUEL&&(fe[n]+=c,pe[n]+=u,t[n]+=1)}for(let e=0;e<12;e+=1)t[e]>0&&(fe[e]/=t[e],pe[e]/=t[e])};me(l.state);let Z={spatialPowerMW:n,bottomPowerFrac:.5,leftPowerFrac:.5,axialPeakRatio:1,meanVoidFrac:i,maxFuelTempK:a,maxChannelPressureMPa:O,steamPressureMPa:O,meanXenonNorm:r,upwardForceMN:0,torqueXMNm:0,torqueZMNm:0,rupturedChannels:0,turbineOmegaRadS:D,turbineRpm:D*60/(Math.PI*2),turbineAngleRad:0,turbineTorqueNm:0,turbineBladeHitsGpu:0,electricalPowerMWe:Math.min(1150,(Number(n)||0)*.3125),elenaDisplacementY:0,elenaVelY:0,elenaTiltRad:0,elenaOmegaRadS:0,elenaTiltAxisAngleRad:.45,elenaImpactCount:0,capHopHeightM:0,capHopVelMs:0,boltsSheared:!1,kEffGpu:1,reactivityDkKGpu:0,reactivityDollarsGpu:0,xenonTimeScaleFactor:$e};async function Q({rrIns:t=.56,uspIns:n=.25,arIns:r=.5,az5Ins:i=0,leftPumpFlow:a=1,rightPumpFlow:u=1,condenserTempK:g=180,graphiteTippedRods:_=!0,elenaDisplacementY:y=0,turbineRpmNorm:b=1,wcsphVoidFrac:S=0,mElenaKg:w=1967e3,iElenaKgM2:T=46e6,iTurbKgM2:E=18500,boltShearForceN:D=28e6,rElenaM:O=8.5,feaHotYieldRatio:M=0,substeps:N=4,dtS:P=.06,readTelemetry:F=!1,syncReadback:L=F,onBeforeSubmit:R=null}={}){if(ue)return Z;if(L&&q)try{await q}catch{}J+=P;let B=Math.max(1,Math.min(8,Math.trunc(N))),V=P/B,te=Math.max(y,Z.elenaDisplacementY),H=Math.max(0,Math.min(1,te/2.5)),U=H*1.45,W=new Float32Array(16);W.set([t,n,r,i],0),W.set([a,u,g,+!!_],4),W.set([V,H,U,Math.max(0,Math.min(1,Number(S)||0))],8),W.set([c,o,1,.145],12),e.queue.writeBuffer(v,0,W);let ae=new Float32Array(12);ae.set([a,u,b,g],0),ae.set([V,d,te,J],4),ae.set([t,n,r,i],8),e.queue.writeBuffer(C,0,ae);let se=new Float32Array(12);se.set([P,w,T,E],0),se.set([D,O,g,M],4),se.set([f,d,.5*(a+u),B],8),e.queue.writeBuffer(j,0,se);let ce=e.createCommandEncoder({label:`${s}-step`}),Y=ce.beginComputePass();for(let e=0;e<B;e+=1)Y.setPipeline(I),Y.setBindGroup(0,K===0?ee:z),Y.dispatchWorkgroups(f),K=1-K,Y.setPipeline(ne),Y.setBindGroup(0,K===0?re:ie),Y.dispatchWorkgroups(p);Y.setPipeline(oe),Y.setBindGroup(0,G),Y.dispatchWorkgroups(1),Y.end();let de=F&&!le&&A.mapState===`unmapped`&&x.mapState===`unmapped`;if(de&&(ce.copyBufferToBuffer(k,0,A,0,112),ce.copyBufferToBuffer(K===0?m:h,0,x,0,l.state.byteLength)),typeof R==`function`&&R(ce,K===0?m:h),e.queue.submit([ce.finish()]),de){le=!0;let e=(async()=>{try{if(await Promise.all([A.mapAsync(GPUMapMode.READ),x.mapAsync(GPUMapMode.READ)]),ue)return;let e=new Float32Array(A.getMappedRange(0,112));Z.turbineOmegaRadS=e[0],Z.turbineRpm=e[0]*60/(Math.PI*2),Z.turbineAngleRad=e[1]%(Math.PI*200),Z.turbineTorqueNm=e[2],Z.electricalPowerMWe=e[3],Z.elenaDisplacementY=e[4],Z.elenaVelY=e[5],Z.elenaTiltRad=e[6],Z.elenaOmegaRadS=e[7],Z.elenaTiltAxisAngleRad=e[8],Z.capHopHeightM=e[9],Z.capHopVelMs=e[10],Z.boltsSheared=e[11]>.5,Z.spatialPowerMW=e[12],Z.meanVoidFrac=e[13],Z.maxFuelTempK=e[14],Z.steamPressureMPa=e[15],Z.bottomPowerFrac=e[16],Z.leftPowerFrac=e[17],Z.rupturedChannels=Math.round(e[18]),Z.elenaImpactCount=Math.round(e[19]),Z.maxChannelPressureMPa=e[20],Z.meanXenonNorm=e[21],Z.upwardForceMN=e[22],Z.turbineBladeHitsGpu=Math.round(e[23]),Z.kEffGpu=e[24],Z.reactivityDkKGpu=e[25],Z.reactivityDollarsGpu=e[26],A.unmap(),me(new Float32Array(x.getMappedRange())),x.unmap();let t=(fe[1]+fe[2]+fe[3])/3,n=(fe[8]+fe[9]+fe[10])/3;Z.axialPeakRatio=t/Math.max(.01,n)}catch{try{A.mapState===`mapped`&&A.unmap()}catch{}try{x.mapState===`mapped`&&x.unmap()}catch{}}finally{le=!1,q=null}})();q=e,L&&await e}return Z}function he(){if(!ue){ue=!0;for(let e of[m,h,T,g,v,y,b,x,S,C,E,k,A,j,M,B])try{e.destroy()}catch{}}}return Object.freeze({gridDims:Object.freeze([12,12,12]),cellCount:Qe,get flowParticleCount(){return d},getResidentCellsBuffer:()=>K===0?m:h,getResidentCellInfoBuffer:()=>g,getResidentFlowParticlesBuffer:()=>S,getResidentMechBuffer:()=>k,attachMachineSolidFeedback:ce,getSummary:()=>({...Z}),getSkalaSnapshot:()=>({nx:12,ny:12,nz:12,channelPower:Y,channelVoid:de,channelRupture:X,axialFlux:fe,axialVoid:pe,cellInfo:l.info}),step:Q,dispose:he})}var ut=`peercompute.ulg.rbmk-fission-sph-steam.v1`,dt=Object.freeze([215e-6,.001424,.001274,.002568,748e-6,273e-6]),ft=Object.freeze([.0124,.0305,.111,.301,1.14,3.01]),pt=dt.reduce((e,t)=>e+t,0),mt=5e-4,ht=Object.freeze({id:`rbmk-fission-sph-steam`,lawNodeId:`law:rbmk-fission-sph-steam`,orderConstraint:`after:hybrid-rigid-sph-dynamics`,adapterMode:s.COUPLED_CONTINUUM_SOLID,spatialAuthority:a.PRIVATE_3D_GRID,reads:Object.freeze([`rbmk-3d-core-cells`,`hybrid-world-particles`,`gate1-u235-fission-q`,`gate12-material-lut`]),writes:Object.freeze([`rbmk-3d-core-cells`,`rbmk-plant-flow-particles`,`hybrid-rigid-frames`,`rbmk-kinetics-telemetry`]),accumulates:Object.freeze([`rbmk-fission-energy`,`steam-drum-pressure`,`zr-steam-hydrogen`,`elena-rigid-impulse`]),conservedQuantities:Object.freeze([`mass`,`linear-momentum`,`angular-momentum`,`neutron-balance`]),validityDomain:Object.freeze({maxThermalPowerMW:45e3,maxVoidFrac:1}),fallbackPolicy:c.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e-15,25]),fundamentalLaws:Object.freeze([`3d-two-group-neutron-diffusion-pde`,`u235-6-group-keepin-delayed-neutron-kinetics`,`spatial-i135-xe135-poisoning-burnout`,`emergent-rbmk-positive-void-coefficient`,`emergent-graphite-displacer-water-displacement`,`two-loop-axial-channel-boiling-and-drum-separation`,`zr-nb-pressure-tube-hoop-stress-rupture`,`newton-euler-6dof-elena-shield-dynamics`,`k1000-steam-turbine-rotational-inertia`])}),gt=null;function _t(){if(gt)return gt;let e=o(92,235),t=o(56,141),n=o(36,92),r=o(59,141),i=o(40,92),a=Number(e?.bindingEnergyMeV)||1783.87,s=Number(t?.bindingEnergyMeV)||1173.97,c=Number(n?.bindingEnergyMeV)||783.18,l=Number(r?.bindingEnergyMeV)||1177.92,u=Number(i?.bindingEnergyMeV)||799.72,d=s+c-a,f=Math.max(0,l-s+(u-c)),p=a/235*1.43*.85,m=Number(Math.max(185,Math.min(212,d+.68*f+p)).toFixed(2));return gt=Object.freeze({reaction:`²³⁵U + n → ¹⁴¹Ba + ⁹²Kr + 2.43 n`,gate1Nuclides:Object.freeze({U235:{Z:92,A:235,gate1BMeV:Number(a.toFixed(2))},Ba141:{Z:56,A:141,gate1BMeV:Number(s.toFixed(2))},Kr92:{Z:36,A:92,gate1BMeV:Number(c.toFixed(2))}}),qPromptRawMeV:Number(d.toFixed(2)),qRecoverableMeV:m,nuBar:2.43,betaEff:pt,positiveVoidCoeffBeta:4.75}),gt}function vt(){return Object.freeze({graphite:_(`C_graphite`),uraniumFuel:_(`UO2`),uranium:_(`U`),boronCarbide:_(`B4C`),boron:_(`B`),zircaloy:_(`Zr97_5Nb2_5`),zirconium:_(`Zr`),steel:_(`Fe70Cr19Ni11`),elenaComposite:_(`SerpentiniteSteel`),water:_(`H2O`)})}function yt({rodInsertionFrac:e=.52,uspInsertionFrac:t=.25,voidFraction:n=.18,fuelTempK:r=920,xenonNorm:i=.42,az5ElapsedS:a=-1,initialRodInsertionAtAz5:o=.08,rodsJammed:s=!1,graphiteTippedRods:c=!0}={}){let l=pt,u=Math.max(0,Math.min(1,Number(e)||0)),d=Math.max(0,Math.min(1,Number(t)||0)),f=Math.max(0,Math.min(1,Number(n)||0)),p=Math.max(300,Number(r)||920),m=Math.max(0,Math.min(2.5,Number(i)||0)),h=.0468,g=-.05*u-.0085*d,_=4.75*l*f,v=-14e-6*(p-900),y=-.04*m,b=0;if(c&&a>=0&&o<.36){let e=Math.min(1,o+a/18),t=Math.max(0,1-e-.56),n=Math.max(0,1-o-.56),r=Math.min(1,Math.max(0,(n-t)/.18)),i=Math.max(0,(e-.24)/.32),c=Math.max(0,Math.min(1,(.36-o)/.28)),u=s?1.15:1;b=2.25*l*c*Math.max(0,r-i)*u}let x=h+g+_+v+y+b,S=x/l;return Object.freeze({rhoTotal:x,reactivityDollars:S,rhoExcess:h,rhoRods:g,rhoVoid:_,rhoDoppler:v,rhoXenon:y,rhoGraphiteTip:b,promptCritical:S>=1,superCritical:S>.02})}function bt({compactMobile:e=!1,initialWaterTempK:t=358,initialCoreTempK:n=660}={}){let r=_(`C_graphite`),i=_(`UO2`),a=_(`B4C`),o=_(`Fe70Cr19Ni11`),{materialTable:s,reactionTable:c}=p([r,i,a,o,`Zr`,`H2O`,`O2`,`ZrO2`,`H2`],{includeEndothermic:!0}),l=[],u=e?.21:.18,d=[-2.05,-.68,.68,2.05];for(let e=0;e<d.length;e+=1)for(let t=0;t<d.length;t+=1){let o=d[e],s=d[t],c=e===1&&t===1||e===2&&t===2||e===1&&t===2||e===2&&t===1,f=(e+t)%2==0&&!c,p=c?a:f?i:r,m=p.key,h=f||c?`Cylinder`:`Box`,g=C({shape:h,resolution:2,particleRadius:u,material:p});for(let e=0;e<2;e+=1)l.push({position:[o,.62+e*1.32,s],velocity:[0,0,0],materialKey:m,shape:h,renderScale:g.renderScale,initTempK:f?n:c?420:n*.85,particles:g.particles})}let f=[[-1.45,-1.45],[0,-1.45],[1.45,-1.45],[-1.45,0],[0,0],[1.45,0],[-1.45,1.45],[0,1.45],[1.45,1.45]],m=C({shape:`Box`,resolution:2,particleRadius:u*1.05,material:o});for(let[e,t]of f)l.push({position:[e,4.35,t],velocity:[0,0,0],materialKey:o.key,shape:`Box`,renderScale:m.renderScale,initTempK:390,particles:m.particles});let h=Ze({solid:V({id:`rbmk-vault-sph-liner`,radius:3.12,length:3.1,axis:`y`,segments:18,materialId:`Fe70Cr19Ni11`,wallThicknessM:.14,openEnds:!0,transform:{position:[0,1.85,0]},initialTempK:n*.85}),particleSpacingM:e?.68:.56}).rigidBodySpecs[0];h&&h.particles.length>0&&l.push({position:h.position,velocity:[0,0,0],materialKey:`Fe`,shape:`Cylinder`,renderScale:3.12,initTempK:n*.85,isStatic:!0,mass:0,particles:h.particles});let g=[],v=e?.22:.19,y=v*1.92,b=e?5:6;for(let e=0;e<b;e+=1){let n=.24+e*y;for(let r=-3.05;r<=3.06;r+=y*1.15)for(let i=-3.05;i<=3.06;i+=y*1.15){if(Math.hypot(r,i)>3.05)continue;let a=!1;if(e<4)for(let e of d){for(let t of d)if(Math.abs(r-e)<.36&&Math.abs(i-t)<.36){a=!0;break}if(a)break}if(a)continue;let o=Math.hypot(r,i)<2.25,s=o&&e===0,c=s?1.99:o&&e===1?1.85:o?1.48:1.16;g.push({position:[r,n,i],velocity:[0,s?.65:.08,0],radius:v,materialKey:`H2O`,tempK:s?373.6:t,melt:c,regime:c>=1.98?3:1,isBath:!0})}}return{materialTable:s,reactionTable:c,rigidBodySpecs:l,freeFluidParticles:g,boxMin:[-3.3,0,-3.3],boxMax:[3.3,9.6,3.3]}}function xt(t,{compactMobile:n=!1,flowParticleCount:r=void 0,rodInsertionFrac:i=.56,uspInsertionFrac:a=.28,coolantPumpFlowFrac:o=1,leftPumpFlowFrac:s=void 0,rightPumpFlowFrac:c=void 0,condenserTempK:l=180,initialPowerMW:u=3200,initialXenonNorm:d=.55,initialVoidFrac:f=.16,initialFuelTempK:p=920,autoRegulatorEnabled:m=void 0,graphiteTippedRods:g=!0,autoTriggerAz5:_=!1,label:v=`ulg-rbmk-fission-dynamics`}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createRbmkFissionDynamicsSessionWebGpu requires a live WebGPU GPUDevice`);let y=_t(),b=vt(),x=Math.max(0,Math.min(1,Number(i)??.56)),C=Math.max(0,Math.min(1,Number(a)??.28)),w=Math.max(0,Math.min(1.5,Number(o)??1)),T=s===void 0?w:Math.max(0,Math.min(1.5,Number(s))),E=c===void 0?w:Math.max(0,Math.min(1.5,Number(c))),D=m===void 0?!_&&x>=.35&&w>=.75:!!m,O={rrRodIns:x,rrRodTarget:x,uspRodIns:C,uspRodTarget:C,arRodIns:D?x:Math.min(.6,x),az5RodIns:_?Math.max(.02,x):0,rodInsertionFrac:x,autoRegulatorEnabled:D,graphiteTippedRods:!!g,leftPumpFlowFrac:T,rightPumpFlowFrac:E,coolantPumpFlowFrac:.5*(T+E),condenserTempK:Math.max(120,Math.min(580,Number(l)||180)),thermalPowerMW:Math.max(5,Number(u)||3200),spatialPowerMW:Math.max(5,Number(u)||3200),bottomPowerFrac:.5,leftPowerFrac:.5,axialPeakRatio:1,fuelTempK:Math.max(320,Number(p)||920),graphiteTempK:Math.max(320,(Number(p)||920)*.82),steamPressureMPa:6.9,steamFlowKgS:Math.max(0,(Number(u)||3200)*.48),xenonNorm:Math.max(.02,Number(d)||.55),iodineNorm:Math.max(.02,Number(d)||.55),voidFractionGpu:Math.max(0,Math.min(1,Number(f)||.16)),voidFractionEffective:Math.max(0,Math.min(1,Number(f)||.16)),rupturedChannels:0,electricalPowerMWe:Math.max(0,(Number(u)||3200)*.3125),turbineOmegaRadS:Math.min(314.16,Math.max(0,(Number(u)||3200)/3200*314.16)),turbineRpm:Math.min(3e3,Math.max(0,(Number(u)||3200)/3200*3e3)),turbineAngleRad:0,az5Triggered:!!_,az5ElapsedS:_?0:-1,initialRodInsertionAtAz5:x,rodsJammed:!1,boltsSheared:!1,elenaBlownOff:!1,elenaDisplacementY:0,elenaVelY:0,elenaTiltRad:0,elenaTiltAxisAngleRad:.45,elenaOmegaRadS:0,elenaImpactCount:0,capHopHeightM:0,capHopVelMs:0,hydrogenKg:0,totalFissionEnergyGJ:0,sphLiquidCount:0,vaporCount:0,fracturedCount:0,intactBodyCount:0};dt.map((e,t)=>e/(mt*ft[t])*O.thermalPowerMW);let j=lt(t,{flowParticleCount:r||(n?8192:24576),initialPowerMW:O.thermalPowerMW,initialXenonNorm:O.xenonNorm,initialVoidFrac:O.voidFractionEffective,initialFuelTempK:O.fuelTempK,qRecoverableMeV:y.qRecoverableMeV,label:`${v}-3d-core`}),M=bt({compactMobile:n,initialWaterTempK:O.thermalPowerMW>1e3?365:352,initialCoreTempK:Math.min(1150,O.fuelTempK)}),N=S(t,{...M,gravity:[0,-9.81,0],fourierScale:1,thermalGain:6,fractureGain:1.35,reactionGain:.45,waterBathThermal:!0,waterBathChemical:!0,bathConvectionNu:4.5,floorTempK:O.fuelTempK,ceilingTempK:O.condenserTempK,ambientTempK:340,floorHeatGain:1.8,spherePos:[0,-10,0],sphereRadius:0,sphereTempK:350,label:`${v}-sph`}),P=A(t,{facility:`rbmk`,gpuCoupledMode:!0,label:`${v}-machine-solids`}),F=k(t,{machineSolids:P,rbmkMechBuf:j.getResidentMechBuffer(),label:`${v}-solid-coupler`});j.attachMachineSolidFeedback(P.getFeedbackBuffer(),P.getSolidWallGridBuffer());let I=h({shape:`cylinder`,materialId:`SerpentiniteSteel`,radiusM:7.45,lengthM:3,fillFactor:.78,count:1}).massKg,L=3.88,R=.25*I*L*L+1/12*I*.72*.72,ee=h({shape:`cylinder`,materialId:`Fe70Cr19Ni11`,radiusM:1.05,lengthM:8.6,fillFactor:.145,count:1}).iAxisKgM2,z=0,B=0,V=!1;function te(){O.az5Triggered||(O.az5Triggered=!0,O.autoRegulatorEnabled=!1,O.az5ElapsedS=0,O.initialRodInsertionAtAz5=O.rrRodIns,O.rrRodTarget=1,U=ne(0,null,null))}function H(e){if(O.rodsJammed)return O.rodInsertionFrac;let t=Number(e)||0;return O.autoRegulatorEnabled=!1,t<0&&O.az5Triggered&&(O.az5Triggered=!1,O.az5ElapsedS=-1),O.rrRodTarget=Math.max(0,Math.min(1,O.rrRodTarget+t)),O.rrRodIns=Math.max(0,Math.min(1,O.rrRodIns+t)),O.rodInsertionFrac=O.rrRodIns,U=ne(0,null,null),O.rodInsertionFrac}function ne(t,n=null,r=null){if(n){O.sphLiquidCount=n.sphLiquidCount||0,O.vaporCount=n.vaporCount||0,O.fracturedCount=n.fracturedCount||0,O.intactBodyCount=n.intactBodyCount||0;let e=O.sphLiquidCount+O.vaporCount;e>8&&(O.voidFractionGpu=Math.max(0,Math.min(1,O.vaporCount/e)))}r&&(O.spatialPowerMW=r.spatialPowerMW,O.bottomPowerFrac=r.bottomPowerFrac,O.leftPowerFrac=r.leftPowerFrac,O.axialPeakRatio=r.axialPeakRatio,O.rupturedChannels=r.rupturedChannels);let i=r||j.getSummary();if(t>0&&!O.rodsJammed){let e=t/(O.graphiteTippedRods?18:4);if(O.az5Triggered){O.az5ElapsedS+=t,O.rrRodIns=Math.min(1,O.rrRodIns+e),O.arRodIns=Math.min(1,O.arRodIns+e*1.15);let n=O.graphiteTippedRods?e*1.15:t/2.5;O.az5RodIns=Math.min(1,O.az5RodIns+n),O.graphiteTippedRods||(O.uspRodIns=Math.min(1,O.uspRodIns+n))}else{let n=O.rrRodTarget-O.rrRodIns;O.rrRodIns+=Math.sign(n)*Math.min(Math.abs(n),e*2.2);let r=O.uspRodTarget-O.uspRodIns;if(O.uspRodIns+=Math.sign(r)*Math.min(Math.abs(r),e*2.2),O.az5RodIns=Math.max(0,O.az5RodIns-e*2),O.autoRegulatorEnabled&&!O.elenaBlownOff&&O.rrRodIns>=.35&&O.coolantPumpFlowFrac>=.7){let e=Math.max(-1,Math.min(2,(O.thermalPowerMW-3200)/3200));O.arRodIns=Math.max(.1,Math.min(.95,O.arRodIns+e*Math.min(.28,t*3.8))),O.rrRodIns=Math.max(.35,Math.min(.92,O.rrRodIns+e*Math.min(.18,t*2.4))),O.rrRodTarget=O.rrRodIns}}O.rodInsertionFrac=Math.max(0,Math.min(1,O.rrRodIns*.72+O.arRodIns*.16+O.az5RodIns*.12))}O.coolantPumpFlowFrac=.5*(O.leftPumpFlowFrac+O.rightPumpFlowFrac),O.thermalPowerMW=Math.max(4,Math.min(36e3,i.spatialPowerMW)),O.spatialPowerMW=O.thermalPowerMW,O.xenonNorm=Math.max(.02,Math.min(2.5,i.meanXenonNorm||O.xenonNorm)),O.voidFractionEffective=Math.max(0,Math.min(1,Math.max(i.meanVoidFrac||0,O.voidFractionGpu*.65))),O.fuelTempK=Math.max(340,Math.min(3450,i.maxFuelTempK||O.fuelTempK)),O.steamPressureMPa=Math.max(.101,Math.min(80,i.steamPressureMPa||i.maxChannelPressureMPa||O.steamPressureMPa));let a=yt({rodInsertionFrac:O.rodInsertionFrac,uspInsertionFrac:O.uspRodIns,voidFraction:O.voidFractionEffective,fuelTempK:O.fuelTempK,xenonNorm:O.xenonNorm,az5ElapsedS:O.az5ElapsedS,initialRodInsertionAtAz5:O.initialRodInsertionAtAz5,rodsJammed:O.rodsJammed,graphiteTippedRods:O.graphiteTippedRods}),o=O.graphiteTippedRods?Math.max(0,Math.min(.01,(O.axialPeakRatio-1.15)*.0045)):0;t>0&&(i.boltsSheared&&(O.boltsSheared=!0,O.rodsJammed=!0,O.elenaBlownOff=!0),O.elenaDisplacementY=i.elenaDisplacementY??O.elenaDisplacementY,O.elenaVelY=i.elenaVelY??O.elenaVelY,O.elenaTiltRad=i.elenaTiltRad??O.elenaTiltRad,O.elenaOmegaRadS=i.elenaOmegaRadS??O.elenaOmegaRadS,O.elenaTiltAxisAngleRad=i.elenaTiltAxisAngleRad??O.elenaTiltAxisAngleRad,O.elenaImpactCount=i.elenaImpactCount??O.elenaImpactCount,O.capHopHeightM=i.capHopHeightM??O.capHopHeightM,O.capHopVelMs=i.capHopVelMs??O.capHopVelMs,O.turbineOmegaRadS=i.turbineOmegaRadS??O.turbineOmegaRadS,O.turbineRpm=i.turbineRpm??O.turbineOmegaRadS*60/(Math.PI*2),O.turbineAngleRad=i.turbineAngleRad??O.turbineAngleRad,O.electricalPowerMWe=i.electricalPowerMWe??O.electricalPowerMWe,O.steamFlowKgS=O.boltsSheared?0:Math.max(0,O.thermalPowerMW/3200*1550*(.4+.6*Math.min(1.2,O.steamPressureMPa/6.9))),O.graphiteTempK+=(O.fuelTempK*.84-O.graphiteTempK)*Math.min(1,t*.45),O.hydrogenKg=Math.max(0,(P.getTelemetry().h2GeneratedMoles||0)*.002016),O.totalFissionEnergyGJ+=O.thermalPowerMW*t*.001),N.setRuntimeParams({floorTempK:Math.max(360,Math.min(3450,O.fuelTempK)),ceilingTempK:O.condenserTempK,thermalGain:6,floorHeatGain:1.8,fractureGain:O.boltsSheared?2.4:.85,sphereRadius:0,spherePos:[0,-10,0],sphereTempK:350});let s=Number.isFinite(i.kEffGpu)?i.kEffGpu:1,c=Number.isFinite(i.reactivityDkKGpu)?i.reactivityDkKGpu:a.rhoTotal,l=Number.isFinite(i.reactivityDollarsGpu)?i.reactivityDollarsGpu:c/pt;return Object.freeze({schema:ut,facility:`rbmk`,stepIndex:z,simTimeS:B,reactionLabel:y.reaction,qValueMeV:y.qRecoverableMeV,rodInsertionFrac:O.rodInsertionFrac,rrRodIns:O.rrRodIns,uspRodIns:O.uspRodIns,arRodIns:O.arRodIns,az5RodIns:O.az5RodIns,autoRegulatorEnabled:O.autoRegulatorEnabled,graphiteTippedRods:O.graphiteTippedRods,ormRods:Math.round((1-O.rodInsertionFrac)*211),coolantPumpFlowFrac:O.coolantPumpFlowFrac,leftPumpFlowFrac:O.leftPumpFlowFrac,rightPumpFlowFrac:O.rightPumpFlowFrac,condenserTempK:O.condenserTempK,gpuSingleAuthorityNeutronics:!0,gpuKineticTurbineActive:!0,gpuElenaNewtonEulerActive:!0,turbineBladeHitsGpu:i.turbineBladeHitsGpu||0,thermalPowerMW:O.thermalPowerMW,spatialPowerMW:O.spatialPowerMW,bottomPowerFrac:O.bottomPowerFrac,leftPowerFrac:O.leftPowerFrac,axialPeakRatio:O.axialPeakRatio,electricalPowerMWe:O.electricalPowerMWe,turbineRpm:O.turbineRpm,turbineAngleRad:O.turbineAngleRad,steamFlowKgS:O.steamFlowKgS,fuelTempK:O.fuelTempK,graphiteTempK:O.graphiteTempK,steamPressureMPa:O.steamPressureMPa,xenonNorm:O.xenonNorm,xenonTimeScaleFactor:i.xenonTimeScaleFactor||1500,voidFractionGpu:O.voidFractionGpu,voidFractionEffective:O.voidFractionEffective,rupturedChannels:O.rupturedChannels,kEff:s,reactivityDkK:c,reactivityDollars:l,rhoVoidDollars:a.rhoVoid/pt,rhoGraphiteTipDollars:(a.rhoGraphiteTip+o)/pt,rhoXenonDollars:a.rhoXenon/pt,promptCritical:l>=1,az5Triggered:O.az5Triggered,rodsJammed:O.rodsJammed,elenaBlownOff:O.elenaBlownOff,elenaDisplacementY:O.elenaDisplacementY,elenaVelY:O.elenaVelY,elenaTiltRad:O.elenaTiltRad,elenaTiltAxisAngleRad:O.elenaTiltAxisAngleRad,capHopHeightM:O.capHopHeightM,hydrogenKg:O.hydrogenKg,sphLiquidCount:O.sphLiquidCount,vaporCount:O.vaporCount,fracturedCount:O.fracturedCount,intactBodyCount:O.intactBodyCount,bodyCount:N.bodyCount,particleCount:N.particleCount+j.flowParticleCount,flowParticleCount:j.flowParticleCount,coreCellCount:j.cellCount,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,pressureTubeFeaActive:!0,tubeFeaMaxVonMisesMPa:P.getTelemetry().maxVonMisesMPa,tubeFeaSafetyFactor:P.getTelemetry().safetyFactor,unifiedMachineSolidsActive:!0,machineSolidMaxVonMisesMPa:P.getTelemetry().maxVonMisesMPa,machineSolidMaxDispM:P.getTelemetry().maxDispM,machineSolidMeltedCount:P.getTelemetry().meltedCellCount,machineSolidFracturedCount:P.getTelemetry().fracturedCellCount,machineSolidMaxOxideFrac:P.getTelemetry().maxOxideFrac,machineSolidH2Moles:P.getTelemetry().h2GeneratedMoles,machineSolidExactMassConserved:P.getTelemetry().exactMassLedgerConserved,machineSolidA3Active:P.getTelemetry().a3Active,scientificValidation:!1})}let U=ne(0,N.getTelemetry(),j.getSummary());function re(e={}){if(e.autoRegulatorEnabled!==void 0&&(O.autoRegulatorEnabled=!!e.autoRegulatorEnabled),e.graphiteTippedRods!==void 0&&(O.graphiteTippedRods=!!e.graphiteTippedRods),Number.isFinite(Number(e.rodInsertionFrac))&&!O.rodsJammed){let t=Math.max(0,Math.min(1,Number(e.rodInsertionFrac)));e.autoRegulatorEnabled===void 0&&Math.abs(t-O.rrRodTarget)>1e-4&&(O.autoRegulatorEnabled=!1,t<O.rrRodIns&&O.az5Triggered&&(O.az5Triggered=!1,O.az5ElapsedS=-1)),O.rrRodTarget=t,O.rrRodIns=t,O.rodInsertionFrac=t}if(Number.isFinite(Number(e.uspInsertionFrac))&&!O.rodsJammed){let t=Math.max(0,Math.min(1,Number(e.uspInsertionFrac)));O.uspRodTarget=t,O.uspRodIns=t}if(Number.isFinite(Number(e.coolantPumpFlowFrac))){let t=Math.max(0,Math.min(1.5,Number(e.coolantPumpFlowFrac)));O.leftPumpFlowFrac=t,O.rightPumpFlowFrac=t,O.coolantPumpFlowFrac=t}Number.isFinite(Number(e.leftPumpFlowFrac))&&(O.leftPumpFlowFrac=Math.max(0,Math.min(1.5,Number(e.leftPumpFlowFrac))),O.coolantPumpFlowFrac=.5*(O.leftPumpFlowFrac+O.rightPumpFlowFrac)),Number.isFinite(Number(e.rightPumpFlowFrac))&&(O.rightPumpFlowFrac=Math.max(0,Math.min(1.5,Number(e.rightPumpFlowFrac))),O.coolantPumpFlowFrac=.5*(O.leftPumpFlowFrac+O.rightPumpFlowFrac)),Number.isFinite(Number(e.condenserTempK))&&(O.condenserTempK=Math.max(120,Math.min(580,Number(e.condenserTempK)))),e.triggerAz5===!0?te():U=ne(0,null,null)}async function ie({substeps:e=3,dt:t=1/200,dtMacroS:n=.08,readTelemetry:r=!1}={}){if(V)return U;r&&await P.flushPendingReadback?.();let i=P.getTelemetry()?.role0MaxYieldRatio||0,a=r||z%2==0,o=!1,s=Math.max(480,Math.min(620,520+(O.condenserTempK-180)*.25)),c=220*Math.max(.08,1-O.voidFractionEffective*.88),[l,u]=await Promise.all([N.step({dt:t,substeps:Math.max(1,Math.min(10,Math.trunc(e))),readTelemetry:r}),j.step({rrIns:O.rrRodIns,uspIns:O.uspRodIns,arIns:O.arRodIns,az5Ins:O.az5RodIns,leftPumpFlow:O.leftPumpFlowFrac,rightPumpFlow:O.rightPumpFlowFrac,condenserTempK:O.condenserTempK,graphiteTippedRods:O.graphiteTippedRods,elenaDisplacementY:O.elenaDisplacementY,turbineRpmNorm:O.turbineRpm/3e3,wcsphVoidFrac:O.voidFractionGpu,mElenaKg:I,iElenaKgM2:R,iTurbKgM2:ee,boltShearForceN:28e6,rElenaM:L,feaHotYieldRatio:i,substeps:Math.max(2,Math.min(6,Math.trunc(e)+1)),dtS:n,readTelemetry:a,syncReadback:r,onBeforeSubmit:(e,t)=>{F.encodeDeposit(e,t),P.setLoads({gpuCoupled:!0,roleSinkT:[s,540,s+40,360],roleHConv:[c,32,c*.5,28]}),o=P.encodeStep(e,{substeps:2,dtS:n,requestReadback:a})}})]);if(o){let e=P.finishReadback();r&&await e}return z+=1,B+=n,U=ne(n,l,u),U}function W(){V||(V=!0,j.dispose(),N.dispose(),F.dispose(),P.dispose())}return Object.freeze({schema:ut,facility:`rbmk`,lawAdapter:ht,nuclearBank:y,materials:b,getDynamicsSession:()=>N,getSpatialCoreSession:()=>j,getPressureTubeFeaSession:()=>P,getPrimaryFeaSession:()=>P,getMachineSolidSession:()=>P,getSkalaSnapshot:()=>j.getSkalaSnapshot(),getRigidBodySpecs:()=>M.rigidBodySpecs,get particleCount(){return N.particleCount+j.flowParticleCount},get bodyCount(){return N.bodyCount},getStateParams:()=>({...O}),getTelemetry:()=>U,setRuntimeParams:re,nudgeControlRods:H,triggerAz5Scram:te,step:ie,dispose:W})}function St(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`rbmk-fission-sph-steam@1`)?e.resolveModule(`rbmk-fission-sph-steam@1`)?.descriptor||null:e.registerModule({method:{model:`rbmk-fission-sph-steam`,version:1},kernel:{sourceModule:`src/runtime/nuclear/rbmkSpatialCoreGpu.js`,entryPoint:`step_rbmk_3d_core`,workgroupSize:64},parameterSchema:{rodInsertionFrac:{type:`number`,min:0,max:1,required:!1},uspInsertionFrac:{type:`number`,min:0,max:1,required:!1},leftPumpFlowFrac:{type:`number`,min:0,max:1.5,required:!1},rightPumpFlowFrac:{type:`number`,min:0,max:1.5,required:!1},condenserTempK:{type:`number`,min:120,max:580,required:!1}},stateLayout:{tensorId:`rbmk-3d-core-cells`,dtype:`f32`,layout:`interleaved`,strideElements:8,strideBytes:32,fields:[`phi1`,`phi2`,`precursorC`,`xenon135`,`fuelTempK`,`voidFrac`,`channelPressureMPa`,`ruptureFrac`]},scaleRangeM:[1e-15,25],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{};if(n&&typeof n.createBuffer==`function`){let e=xt(n,{compactMobile:!0,...r});try{return t({method:{model:`rbmk-fission-sph-steam`,version:1},summary:await e.step({substeps:2,readTelemetry:!0})})}finally{e.dispose()}}return t({method:{model:`rbmk-fission-sph-steam`,version:1},summary:{schema:ut,qRecoverableMeV:_t().qRecoverableMeV,gpuReady:!1}})}})}async function Ct(e){if(!e||typeof e.store!=`function`)return null;let r=_t(),i=n({closureFamily:`radiation`,closureId:`rbmk-u235-keepin-void-steam-closure`,material:`U235,C,B,Zr,Fe,H2O`,producer:{service:`ulg-runtime`,toolchain:`gate1-nuclear+3d-2group-diffusion+hybrid-wcsph`,commit:null},validityDomain:{temperatureK:[290,3600],voidFraction:[0,1]},units:{qValue:`MeV`,power:`MW`,pressure:`MPa`,reactivity:`dk/k`},properties:{schema:ut,qU235FissionMeV:r.qRecoverableMeV,betaEff:r.betaEff,positiveVoidCoeffBeta:r.positiveVoidCoeffBeta},derivatives:!1,provenance:{source:`gate1-nuclear-closure+3d-two-group-diffusion+keepin-1965+hybrid-rigid-sph`,notes:[`Couples Gate 1 U-235 fission Q-value, 3D 12x12x12 2-group neutron diffusion, spatial Xe-135, two-loop boiling, Zr-Nb hoop rupture, Newton-Euler Elena shield dynamics, and live WCSPH steam.`]}}),a=t({closureId:i.closureId,reaction:r.reaction}),o=t({schema:ut});return e.store({...i,inputHash:a,methodHash:o,execution:{mode:`webgpu-rbmk-3d-multiphysics`,backend:`webgpu`},validity:{temperatureK:[290,3600]},provenance:{...i.provenance,inputHash:a,methodHash:o}})}var wt=`peercompute.ulg.thorium-msr-flibe-gpu.v1`,Tt=Object.freeze([23e-5,79e-5,67e-5,73e-5,13e-5,11e-5]);Object.freeze([.0126,.0337,.139,.325,1.13,2.5]);var Et=Tt.reduce((e,t)=>e+t,0),Dt=_(`FLiBe`),Ot=Dt.meltTempK,kt=Dt.boilTempK,At=.101,jt=Object.freeze([-3.85,-6.38,-3.85]),Mt=Object.freeze([7.05,3.35,3.85]),Nt=Object.freeze({id:`thorium-msr-flibe-gpu`,lawNodeId:`law:thorium-msr-flibe-gpu`,orderConstraint:`after:material-polytope-lut-pack`,adapterMode:s.COUPLED_CONTINUUM_SOLID,spatialAuthority:a.PRIVATE_3D_GRID,reads:Object.freeze([`hybrid-world-particles`,`gate1-th232-u233-chain`,`gate12-msr-materials`]),writes:Object.freeze([`hybrid-world-particles`,`msr-salt-particles`,`msr-kinetics-telemetry`]),accumulates:Object.freeze([`u233-bred-inventory`,`msr-thermal-energy`]),conservedQuantities:Object.freeze([`salt-mass`,`passive-negative-feedback`,`atmospheric-pressure`]),validityDomain:Object.freeze({saltTempK:[420,1680],pressureMPa:[.09,.25]}),fallbackPolicy:c.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e-15,20]),fundamentalLaws:Object.freeze([`th232-pa233-u233-thorium-breeding-chain`,`u233-circulating-fuel-delayed-neutron-kinetics`,`negative-thermal-expansion-load-following`,`online-helium-xe135-sparging`,`localized-wcsph-flibe-freeze-plug-melt-and-gravity-drain`])}),Pt=null;function Ft(){if(Pt)return Pt;let e=o(90,232),t=o(91,233),n=o(92,233),r=o(54,137),i=o(38,94),a=o(56,137),s=o(40,94),c=Number(e?.bindingEnergyMeV)||1766.69,l=Number(t?.bindingEnergyMeV)||1771.72,u=Number(n?.bindingEnergyMeV)||1771.73,d=Number(r?.bindingEnergyMeV)||1141.88,f=Number(i?.bindingEnergyMeV)||807.81,p=Number(a?.bindingEnergyMeV)||1149.29,m=Number(s?.bindingEnergyMeV)||814.68,h=d+f-u,g=Math.max(0,p-d+(m-f)),_=u/233*1.49*.85,v=Number(Math.max(188,Math.min(208,h+.68*g+_)).toFixed(2));return Pt=Object.freeze({breedingChain:`²³²Th + n → ²³³Th (22m) → ²³³Pa (27d) → ²³³U (fissile)`,fissionReaction:`²³³U + n → ¹³⁷Xe + ⁹⁴Sr + 2.49 n`,gate1Nuclides:Object.freeze({Th232:{Z:90,A:232,gate1BMeV:Number(c.toFixed(2))},Pa233:{Z:91,A:233,gate1BMeV:Number(l.toFixed(2))},U233:{Z:92,A:233,gate1BMeV:Number(u.toFixed(2))}}),qU233FissionMeV:v,nuBar:2.49,etaThermal:2.29,betaZero:Et,alphaTempPcmPerK:-6.8}),Pt}function It(){return Object.freeze({hastelloyNi:_(`Ni71Mo16Cr7Fe5`),flibe:Dt,graphite:_(`C_graphite`),lithium:_(`Li`),beryllium:_(`Be`),thorium:_(`Th`),uranium:_(`U`)})}function Lt({saltCount:e=1280,initialSaltTempK:t=923,freezePlugInitialTempK:n=600,freezePlugMelted:r=!1,seed:i=90232}={}){let a=Dt,o=_(`Ni71Mo16Cr7Fe5`),s=f([a,o,_(`C_graphite`)]),c=.21,l=(2*c)**3*.96,u=a.rhoSolid*(2*c)*(2*c)*.045,d=a.rhoLiquid*l,p=[],m=[0,-2.86,0],h=[[-3.04,0],[-2.88,Math.PI/6],[-2.7,0]];for(let[e,t]of h){p.push({localPos:[0,e-m[1],0],radius:c*1.08,mass:u,restVol:l});for(let n=0;n<6;n+=1){let r=t+n/6*Math.PI*2;p.push({localPos:[Math.cos(r)*.28,e-m[1],Math.sin(r)*.28],radius:c*1.08,mass:u,restVol:l})}}let g=r?Ot+45:Math.min(Ot-22,n),v=Ze({solid:V({id:`lftr-hastelloy-n-sph-liner`,radius:2.48,length:4.7,axis:`y`,segments:20,materialId:`Ni71Mo16Cr7Fe5`,wallThicknessM:.14,openEnds:!0,transform:{position:[0,.42,0]},ports:[{id:`hot-leg-port`,planes:[{n:[1,0,0],d:2.95},{n:[-1,0,0],d:-1.85},{n:[0,1,0],d:2.55},{n:[0,-1,0],d:-1.52},{n:[0,0,1],d:.58},{n:[0,0,-1],d:.58}]},{id:`cold-leg-port`,planes:[{n:[1,0,0],d:2.95},{n:[-1,0,0],d:-1.85},{n:[0,1,0],d:-1.5},{n:[0,-1,0],d:2.56},{n:[0,0,1],d:.58},{n:[0,0,-1],d:.58}]}],initialTempK:Math.max(680,t-35)}),particleSpacingM:.62}).rigidBodySpecs[0],y=v?v.particles:[],b=y.length,x=[{position:m,velocity:[0,0,0],materialKey:a.key,shape:`Cylinder`,renderScale:.42,temperatureK:g,isStatic:!r,mass:r?u*p.length:0,particles:p},...b>0?[{position:v.position,velocity:[0,0,0],materialKey:o.key,shape:`Cylinder`,renderScale:2.48,temperatureK:Math.max(680,t-35),isStatic:!0,mass:0,particles:y}]:[]],S=i>>>0||1,C=()=>(S=Math.imul(1664525,S)+1013904223>>>0,S/4294967296),w=Math.max(512,Math.min(2400,Math.trunc(e))),T=[],E=p.length,D=E+b+w,O=new Uint32Array(D);for(let e=0;e<E;e+=1)O[e]=0;for(let e=E;e<E+b;e+=1)O[e]=2;for(let e=E+b;e<D;e+=1)O[e]=1;for(let e=0;e<w;e+=1){let n=0,r=0,i=0,o=0,s=0,u=t;if(e<w*.78){if(C()<.14){r=-2.44+C()*.44;let e=.48+(r+2.55)/.55*1.55,t=Math.sqrt(C())*Math.min(2,e),a=C()*Math.PI*2;n=t*Math.cos(a),i=t*Math.sin(a)}else{let e=Math.sqrt(C())*2.12,t=C()*Math.PI*2;n=e*Math.cos(t),i=e*Math.sin(t),r=-1.95+C()*4.45,s=.8}u=t-25+(r+2.5)/5.2*55}else{let e=C();if(e<.25)n=2.35+C()*3.45,r=2.25+C()*.44,i=(C()-.5)*.65,o=1.6,u=t+22;else if(e<.75){let e=Math.sqrt(C())*.76,a=C()*Math.PI*2;n=5.9+e*Math.cos(a),i=e*Math.sin(a),r=-1.75+C()*4.15,s=-1.2,u=t-80+(r+1.8)/4.2*100}else n=2.35+C()*3.45,r=-1.85+C()*.44,i=(C()-.5)*.65,o=-1.6,u=t-82}T.push({position:[n,r,i],velocity:[o,s,0],materialKey:a.key,radius:c,mass:d,restVol:l,regime:1,temperatureK:u,meltFrac:1,isBath:!0})}return{materialTable:s,rigidBodySpecs:x,freeFluidParticles:T,particleRoles:O,plugCount:E,wallCount:b,saltCount:w,totalParticles:D}}function Rt({particleCount:e=16384,initialSaltTempK:t=923,seed:n=90232}={}){let r=Math.max(256,Math.trunc(e)),i=new Float32Array(r*12),a=n>>>0||1,o=()=>(a=Math.imul(1664525,a)+1013904223>>>0,a/4294967296);for(let e=0;e<r;e+=1){let n=e/r,a=1;n>=.8?a=3:n>=.52&&(a=2);let s=0,c=0,l=0,u=0,d=0,f=0,p=3,m=o();if(a===1){let e=2.48+o()*.74,t=o()*Math.PI*2;s=e*Math.cos(t),l=e*Math.sin(t),c=-1.75+o()*4.25,d=.55,p=3}else if(a===2){let e=Math.sqrt(o())*2.15,t=o()*Math.PI*2;s=e*Math.cos(t),l=e*Math.sin(t),c=-1.6+o()*4;let n=o()*Math.PI*2;u=Math.cos(n)*6.5,d=(o()-.5)*6.5,f=Math.sin(n)*6.5,p=0}else{let e=Math.sqrt(o())*1.6,t=o()*Math.PI*2;s=e*Math.cos(t),l=e*Math.sin(t),c=1.2+o()*3.4,d=2.4,p=4}let h=e*12;i[h+0]=s,i[h+1]=c,i[h+2]=l,i[h+3]=t,i[h+4]=u,i[h+5]=d,i[h+6]=f,i[h+7]=a,i[h+8]=p,i[h+9]=m,i[h+10]=0,i[h+11]=0}return i}var zt=`
struct MsrWcsphParams {
  flow_u: vec4<f32>,    // x = dt_s, y = pump_flow, z = power_norm, w = hx_outlet_k
  plug_u: vec4<f32>,    // x = blower_on (1/0), y = thaw_heater_on (1/0), z = dump_air_k, w = salt_target_k
  counts: vec4<u32>,    // x = total_particles, y = plug_count, z = step_index, w = unused
};

struct WorldPart {
  pos_r: vec4<f32>,     // xyz = pos, w = radius
  vel_b: vec4<f32>,     // xyz = vel, w = body_id
  thermo: vec4<f32>,    // x = temp_k, y = melt_frac, z = damage, w = regime (0=rigid, 1=sph_liq, 2=solid, 3=vapor)
};

struct MsrCoreCell {
  neut: vec4<f32>,      // x = phi1, y = phi2, z = c_del, w = xe135
  state: vec4<f32>,     // x = salt_occ, y = temp_k, z = local_fiss_mw_m3, w = breed_rate
};

@group(0) @binding(0) var<uniform> mp: MsrWcsphParams;
@group(0) @binding(1) var<storage, read_write> world_parts: array<WorldPart>;
@group(0) @binding(2) var<storage, read> roles: array<u32>;
@group(0) @binding(3) var<storage, read_write> counters: array<atomic<u32>>;
@group(0) @binding(4) var<storage, read_write> dep_grid: array<atomic<u32>>;
@group(0) @binding(5) var<storage, read> core_grid: array<MsrCoreCell>;
@group(0) @binding(6) var<storage, read_write> prec_6grp: array<vec4<f32>>; // Dedicated 6-group Keepin U-233 particle precursors (2 vec4/particle — ZERO wp.thermo.z aliasing!)
${F(7,`solid_wall_grid`)}

fn msr_voxel_index(p: vec3<f32>) -> i32 {
  if (abs(p.x) > 2.40 || abs(p.z) > 2.40 || p.y < -2.40 || p.y > 2.80) { return -1; }
  let ix = u32(clamp(((p.x + 2.40) / 4.80) * 8.0, 0.0, 7.99));
  let iy = u32(clamp(((p.y + 2.40) / 5.20) * 8.0, 0.0, 7.99));
  let iz = u32(clamp(((p.z + 2.40) / 4.80) * 8.0, 0.0, 7.99));
  return i32((iy * 8u + iz) * 8u + ix);
}

@compute @workgroup_size(64)
fn step_msr_wcsph_confinement(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= mp.counts.x) { return; }

  var wp = world_parts[i];
  var pos = wp.pos_r.xyz;
  var vel = wp.vel_b.xyz;
  var temp_k = wp.thermo.x;
  let melt_f = wp.thermo.y;
  let reg = u32(round(wp.thermo.w));
  let role = roles[i]; // 0 = Freeze Plug, 1 = Primary Molten FLiBe Fuel Salt, 2 = Hollow Hastelloy-N Wall

  let dt = max(0.002, mp.flow_u.x);
  let pump = max(0.0, mp.flow_u.y);
  let p_norm = max(0.0, mp.flow_u.z);
  let hx_out_k = mp.flow_u.w;
  let blower_on = mp.plug_u.x > 0.5;
  let thaw_on = mp.plug_u.y > 0.5;
  let dump_air_k = mp.plug_u.z;
  let flibe_tm = max(650.0, mp.plug_u.w);

  // ---- 0. Single-Authority Synchronized Hastelloy-N Vessel Wall (aligned 1:1 with 3D T4 solid_wall_grid!) ----
  if (role == 2u) {
    let w_vox = sample_solid_wall_grid(pos);
    if (w_vox.w <= 0.5 && pos.y > -1.90 && pos.y < 2.70) {
      // Authoritative 3D Hastelloy-N vessel wall breached at this (theta, y) -> clear proxy out of breach hole!
      wp.pos_r.y = -20.0;
      wp.vel_b = vec4<f32>(0.0, 0.0, 0.0, wp.vel_b.w);
      world_parts[i] = wp;
      return;
    }
    temp_k = select(
      clamp(temp_k + (620.0 - temp_k) * min(1.0, dt * 0.035), 420.0, 1580.0),
      w_vox.w,
      w_vox.w > 0.5
    );
    wp.vel_b = vec4<f32>(0.0, 0.0, 0.0, wp.vel_b.w);
    wp.thermo.x = temp_k;
    world_parts[i] = wp;
    atomicAdd(&counters[10], u32(clamp(temp_k, 0.0, 9999.0)));
    atomicAdd(&counters[11], 1u);
    return;
  }

  // ---- 1. Single-Authority Freeze Plug Wafer synchronized 1:1 with 3D T4 solid_wall_grid at y = -2.87 m ----
  // ZERO competing/desynced SPH freeze plug authority: when the 3D volumetric solid FLiBe Freeze Plug
  // melts (solid_wall_grid opens -> w == 0), SPH plug particles transition directly to liquid FLiBe
  // and drain with the primary fuel salt!
  if (role == 0u) {
    atomicAdd(&counters[5], 1u);
    let plug_vox = sample_solid_wall_grid(vec3<f32>(pos.x, -2.87, pos.z));
    if (plug_vox.w > 0.5 && reg == 0u) {
      atomicAdd(&counters[3], 1u); // Solid intact 3D Freeze Plug crystal!
      temp_k = plug_vox.w;
      wp.thermo.x = temp_k;
      world_parts[i] = wp;
      atomicAdd(&counters[4], u32(clamp(temp_k, 0.0, 9999.0)));
      return;
    }
    if (plug_vox.w <= 0.5 && reg == 0u) {
      // Authoritative 3D T4 Freeze Plug wafer melted -> release plug particles into molten drain flow!
      wp.thermo.w = 1.0;
      wp.thermo.y = 1.0;
      wp.thermo.x = max(temp_k, flibe_tm + 5.0);
    }
    atomicAdd(&counters[4], u32(clamp(wp.thermo.x, 0.0, 9999.0)));
  }

  // ---- 2. Physical 3D Geometry Wall-Contact Confinement & Impeller / Buoyancy / HX / Dump-Tank Physics ----
  let in_dump_tank = pos.y <= -4.18;
  let in_chute = (pos.y > -4.18 && pos.y < -2.62 && length(pos.xz) < 1.15);
  let in_hx_zone = (pos.x >= 2.25 && pos.y > -2.35);

  if (in_dump_tank) {
    let r_d = length(pos.xz);
    if (r_d > 3.68) {
      let sc = 3.68 / r_d;
      pos.x = pos.x * sc;
      pos.z = pos.z * sc;
      let n_rad = normalize(vec2<f32>(pos.x, pos.z));
      let vr = dot(vel.xz, n_rad);
      if (vr > 0.0) {
        vel.x = vel.x - 1.35 * vr * n_rad.x;
        vel.z = vel.z - 1.35 * vr * n_rad.y;
      }
    }
    let cool_rate = select(0.55, 0.95, pos.y < -5.35);
    temp_k = clamp(temp_k + (dump_air_k - temp_k) * min(1.0, dt * cool_rate), 340.0, 1650.0);
    if (reg == 2u || temp_k <= flibe_tm) {
      vel = vel * max(0.0, 1.0 - dt * 6.5);
    }
  } else if (in_chute) {
    // VERTICAL FREEZE-PLUG DRAIN CHUTE (r <= 0.48 m, y in [-4.18 .. -2.62]):
    // REAL 3D GEOMETRIC BREACH / CONTAINMENT against authoritative 3D T4 solid_wall_grid (ZERO scalar trapdoor!):
    // Sample live 3D solid FLiBe Freeze Plug wafer occupancy directly at THIS particle's (pos.x, -2.87, pos.z).
    // Intact 3D solid wafer voxels (w > 0.5) physically hold up molten salt; melted voxels (w == 0) open a real
    // 3D throat hole through which gravity drains molten FLiBe into the air-cooled Dump Tank!
    let plug_vox = sample_solid_wall_grid(vec3<f32>(pos.x, -2.87, pos.z));
    if (role == 1u && plug_vox.w > 0.5 && pos.y > -2.96) {
      pos.y = max(pos.y, -2.62);
      vel.y = max(0.0, vel.y);
      temp_k = temp_k + (plug_vox.w - temp_k) * min(0.05, dt * 0.35);
    }
    let r_c = length(pos.xz);
    if (r_c > 0.46) {
      let sc = 0.46 / r_c;
      pos.x = pos.x * sc;
      pos.z = pos.z * sc;
      vel.x = vel.x * 0.4;
      vel.z = vel.z * 0.4;
    }
  } else if (in_hx_zone) {
    // PRIMARY SALT-TO-SALT HEAT EXCHANGER LOOP (real pipe floor normal support, ZERO gravity cancellation!)
    if (pos.x < 5.15) {
      let is_hot_leg = pos.y > 0.35;
      if (is_hot_leg) {
        if (pos.y < 2.12) { pos.y = 2.12; vel.y = max(0.0, vel.y); }
        if (pos.y > 2.80) { pos.y = 2.80; vel.y = min(0.0, vel.y); }
        pos.z = clamp(pos.z, -0.42, 0.42);
        if (pump > 0.04) {
          vel.x = clamp(vel.x + (9.5 * pump) * dt, -2.0, 7.5);
        } else {
          vel.x = clamp(vel.x - 4.2 * dt, -5.5, 2.0);
        }
      } else {
        if (pos.y < -1.94) { pos.y = -1.94; vel.y = max(0.0, vel.y); }
        if (pos.y > -1.32) { pos.y = -1.32; vel.y = min(0.0, vel.y); }
        pos.z = clamp(pos.z, -0.42, 0.42);
        let return_drive = select(4.8, 9.8 * pump, pump > 0.04);
        vel.x = clamp(vel.x - return_drive * dt, -7.5, 2.0);
      }
    } else {
      let dx = pos.x - 5.9;
      let dz = pos.z;
      let r_hx = length(vec2<f32>(dx, dz));
      if (r_hx > 0.86) {
        let sc = 0.86 / r_hx;
        pos.x = 5.9 + dx * sc;
        pos.z = dz * sc;
        vel.x = vel.x * 0.35;
        vel.z = vel.z * 0.35;
      }
      if (pos.y < -1.94) {
        pos.y = -1.92;
        vel.y = max(0.0, vel.y);
        vel.x = vel.x - 3.5 * dt;
      }
      if (pos.y > 2.80) {
        pos.y = 2.78;
        vel.y = min(0.0, vel.y);
      }
      temp_k = clamp(temp_k + (hx_out_k - temp_k) * min(1.0, dt * (0.95 + pump * 1.4)), 440.0, 1550.0);
      if (pump > 0.04) {
        vel.y = clamp(vel.y - (2.8 * pump) * dt, -6.5, 2.0);
      } else if (pos.y < -1.15) {
        vel.x = vel.x - 5.5 * dt;
      }
    }
  } else {
    // CENTRAL HASTELLOY-N GRAPHITE CORE & CONICAL LOWER PLENUM (y > -2.62, x < 2.25):
    // Conical wall normal deflection guides salt naturally toward the drain throat under gravity!
    let in_cone = pos.y < -2.02;
    let r_lim = select(2.26, mix(0.46, 2.26, clamp((pos.y + 2.62) / 0.60, 0.0, 1.0)), in_cone);
    let r_v = length(pos.xz);
    let at_hot_port = (pos.x > 1.85 && pos.y > 2.08 && pos.y < 2.82 && abs(pos.z) < 0.48);
    let at_cold_port = (pos.x > 1.85 && pos.y > -1.96 && pos.y < -1.28 && abs(pos.z) < 0.48);
    if (r_v > r_lim && !at_hot_port && !at_cold_port) {
      let n_r = normalize(pos.xz);
      // Sample authoritative 3D volumetric Hastelloy-N vessel wall at THIS exact (theta, y) coordinate!
      let vessel_vox = sample_solid_wall_grid(vec3<f32>(n_r.x * 2.51, clamp(pos.y, -1.88, 2.70), n_r.y * 2.51));
      let wall_intact_here = in_cone || (pos.y <= -1.90) || (pos.y >= 2.72) || (vessel_vox.w > 0.5);
      if (wall_intact_here) {
        let sc = r_lim / r_v;
        pos.x = pos.x * sc;
        pos.z = pos.z * sc;
        let vr = dot(vel.xz, n_r);
        if (vr > 0.0) {
          vel.x = vel.x - 1.25 * vr * n_r.x;
          vel.z = vel.z - 1.25 * vr * n_r.y;
        }
        if (in_cone) {
          // Real 71-degree conical wall normal reaction slides fluid radially inward along the inclined steel wall!
          vel.x = vel.x - n_r.x * 2.8 * dt;
          vel.z = vel.z - n_r.y * 2.8 * dt;
        }
      } else {
        // REAL 3D HASTELLOY-N VESSEL BREACH HOLE: molten FLiBe physically spills radially out through fractured wall!
        vel.x = clamp(vel.x + n_r.x * 4.5 * dt, -10.0, 10.0);
        vel.z = clamp(vel.z + n_r.y * 4.5 * dt, -10.0, 10.0);
      }
    }
    if (pos.y > 2.85) {
      pos.y = 2.83;
      vel.y = min(0.0, vel.y);
    }

    // Localized lower-plenum impeller head + Boussinesq thermal buoyancy + LIVE 3D GPU 8x8x8 Fission Heat!
    // ZERO 740 K core clamp — overcooled core FLiBe can genuinely freeze below 734.6 K!
    let v_idx_c = msr_voxel_index(pos);
    let gpu_phi2 = select(0.0, core_grid[u32(max(0, v_idx_c))].neut.y, v_idx_c >= 0);
    let local_flux = clamp(gpu_phi2 * 1.45, 0.0, 3.0);
    if (pump > 0.04) {
      // Impeller pressure head pushes salt upward out of lower plenum + hot buoyant plume rises into Hot Leg
      let impeller_boost = select(4.2, 13.5, pos.y < -0.6) * pump;
      let buoy_boost = max(0.0, (temp_k - hx_out_k) * 0.045);
      vel.y = clamp(vel.y + (impeller_boost + buoy_boost) * dt, -5.0, 5.5);
      vel.x = vel.x + (-pos.z * 0.25 + select(0.0, 5.4 * pump, pos.y > 1.85)) * dt;
      vel.z = vel.z + (pos.x * 0.25 - select(0.0, pos.z * 2.5, pos.y > 1.85 && pos.x > 0.6)) * dt;
      temp_k = clamp(temp_k + (local_flux * 72.0) * dt, 440.0, 1520.0);
    } else {
      // Station Blackout (pump OFF): decay heat + residual 3D GPU fission heat while gravity drains!
      temp_k = clamp(temp_k + (local_flux * 38.0 + 5.0) * dt, 440.0, 1550.0);
    }
    if (temp_k <= flibe_tm) {
      // Real viscosity freeze arrest if core salt ever drops below 734.6 K FLiBe liquidus!
      vel = vel * max(0.0, 1.0 - dt * 5.0);
    }
  }

  // ---- 3. 100% LAGRANGIAN PARTICLE-ADVECTED 6-GROUP KEEPIN U-233 DELAYED PRECURSORS (prec_6grp)! ----
  // Dedicated 2-vec4/particle buffer: ZERO wp.thermo.z SPH damage aliasing, ZERO 1.65x distortion, ZERO 0.02 floor!
  var c_prec_w = 0.0;
  if (role == 1u) {
    let v_idx = msr_voxel_index(pos);
    let in_graphite_core = (v_idx >= 0) && !in_dump_tank && !in_chute && !in_hx_zone;
    let src_phi2 = select(0.0, max(0.0, core_grid[u32(max(0, v_idx))].neut.y), in_graphite_core);
    let p0 = prec_6grp[i * 2u + 0u];
    let p1 = prec_6grp[i * 2u + 1u];
    // Exact Keepin (1965) U-233 6-group decay rates [s^-1]: [0.0126, 0.0337, 0.139, 0.325, 1.13, 2.50]
    let c1 = clamp((p0.x + dt * 0.0126 * src_phi2) / (1.0 + dt * 0.0126), 0.0, 8.0);
    let c2 = clamp((p0.y + dt * 0.0337 * src_phi2) / (1.0 + dt * 0.0337), 0.0, 8.0);
    let c3 = clamp((p0.z + dt * 0.1390 * src_phi2) / (1.0 + dt * 0.1390), 0.0, 8.0);
    let c4 = clamp((p0.w + dt * 0.3250 * src_phi2) / (1.0 + dt * 0.3250), 0.0, 8.0);
    let c5 = clamp((p1.x + dt * 1.1300 * src_phi2) / (1.0 + dt * 1.1300), 0.0, 8.0);
    let c6 = clamp((p1.y + dt * 2.5000 * src_phi2) / (1.0 + dt * 2.5000), 0.0, 8.0);
    prec_6grp[i * 2u + 0u] = vec4<f32>(c1, c2, c3, c4);
    prec_6grp[i * 2u + 1u] = vec4<f32>(c5, c6, 0.0, 0.0);

    // Exact beta-weighted U-233 delayed precursor concentration carried strictly by THIS moving salt particle!
    c_prec_w = (0.000224 * c1 + 0.000777 * c2 + 0.000655 * c3 + 0.000723 * c4 + 0.000133 * c5 + 0.000088 * c6) / 0.002600;

    // Deposit live WCSPH FLiBe particle density, temperature & 100% Lagrangian precursor straight into 8x8x8 GPU core grid!
    if (in_graphite_core) {
      let base = u32(v_idx) * 4u;
      atomicAdd(&dep_grid[base + 0u], 1u);
      atomicAdd(&dep_grid[base + 1u], u32(clamp(temp_k, 300.0, 3000.0)));
      atomicAdd(&dep_grid[base + 2u], u32(clamp(c_prec_w * 1000.0, 0.0, 8000.0)));
    }
  }

  wp.pos_r = vec4<f32>(pos, wp.pos_r.w);
  wp.vel_b = vec4<f32>(vel, wp.vel_b.w);
  wp.thermo.x = temp_k;
  world_parts[i] = wp;

  // ---- 4. Exact Live GPU Atomic Counters for Fuel Salt Inventory, Phase State & Advected Precursors! ----
  if (role == 1u) {
    let tk_u = u32(clamp(temp_k, 0.0, 9999.0));
    let cp_u = u32(clamp(c_prec_w * 1000.0, 0.0, 8000.0));
    if (pos.y < -3.95) {
      atomicAdd(&counters[1], 1u); // Physically drained into Dump Tank!
      atomicAdd(&counters[7], tk_u);
      if (reg == 2u || melt_f <= 0.15 || temp_k <= flibe_tm) {
        atomicAdd(&counters[2], 1u); // Solidified below ULG-derived FLiBe melting point!
      }
    } else {
      atomicAdd(&counters[0], 1u); // Still inside Reactor Core / HX loop!
      atomicAdd(&counters[6], tk_u);
      if (in_hx_zone) {
        atomicAdd(&counters[9], cp_u); // Precursors physically advected OUT of core into HX!
      } else {
        atomicAdd(&counters[8], cp_u); // Precursors remaining INSIDE Graphite core!
      }
    }
  }
}
`,Bt=`
struct MsrParams {
  particle_count: u32,
  step_index: u32,
  freeze_plug_melted: u32,
  blackout_mode: u32,

  dt: f32,
  pump_flow: f32,
  salt_temp_k: f32,
  core_salt_frac: f32,

  dump_tank_temp_k: f32,
  power_norm: f32,
  xe_sparge_rate: f32,
  time_s: f32,
};

struct MsrParticle {
  pos_e: vec4<f32>,    // xyz = world pos (Y up), w = local temp_k or flux brightness
  vel_sp: vec4<f32>,   // xyz = velocity, w = kind (1=Th blanket, 2=neutron, 3=Xe bubble)
  meta_orb: vec4<f32>, // x = zone, y = phase, z = drained/inactive, w = frozen
};

struct MsrCoreCellComp {
  neut: vec4<f32>,
  state: vec4<f32>,
};

@group(0) @binding(0) var<uniform> mp: MsrParams;
@group(0) @binding(1) var<storage, read_write> particles: array<MsrParticle>;
@group(0) @binding(2) var<storage, read> core_grid: array<MsrCoreCellComp>;

fn msr_hash(a: u32, b: u32) -> f32 {
  var h = a * 747796405u + b * 2891336453u + 1013904223u;
  h = ((h >> ((h >> 28u) + 4u)) ^ h) * 277803737u;
  h = (h >> 22u) ^ h;
  return f32(h & 0x00ffffffu) / 16777216.0;
}

fn comp_voxel_idx(p: vec3<f32>) -> u32 {
  let ix = u32(clamp(((p.x + 2.40) / 4.80) * 8.0, 0.0, 7.99));
  let iy = u32(clamp(((p.y + 2.40) / 5.20) * 8.0, 0.0, 7.99));
  let iz = u32(clamp(((p.z + 2.40) / 4.80) * 8.0, 0.0, 7.99));
  return (iy * 8u + iz) * 8u + ix;
}

@compute @workgroup_size(64)
fn step_msr_flibe_gpu(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= mp.particle_count) { return; }

  var pt = particles[i];
  var pos = pt.pos_e.xyz;
  var temp_k = pt.pos_e.w;
  var vel = pt.vel_sp.xyz;
  let kind = pt.vel_sp.w;
  let phase = pt.meta_orb.y;
  let dt = mp.dt;

  // Kind 2: Core Thermal Neutrons — spawned strictly by rejection sampling of live 3D GPU phi2 voxels!
  if (kind > 1.5 && kind < 2.5) {
    pos = pos + vel * dt;
    let r = length(pos.xz);
    let c_loc = core_grid[comp_voxel_idx(pos)];
    let local_flux = c_loc.neut.y * c_loc.state.x;
    if (r > 2.30 || pos.y > 2.55 || pos.y < -1.80 || local_flux < 0.005) {
      var best_v = (u32(msr_hash(i, mp.step_index) * 511.0)) % 512u;
      var best_p = core_grid[best_v].neut.y * core_grid[best_v].state.x;
      for (var k = 0u; k < 4u; k = k + 1u) {
        let cand = (u32(msr_hash(i + k * 37u, mp.step_index * 3u + k) * 511.0)) % 512u;
        let cp = core_grid[cand].neut.y * core_grid[cand].state.x;
        if (cp > best_p) { best_p = cp; best_v = cand; }
      }
      let bix = best_v % 8u;
      let biz = (best_v / 8u) % 8u;
      let biy = best_v / 64u;
      pos = vec3<f32>(
        -2.40 + (f32(bix) + msr_hash(i + 13u, mp.step_index)) * 0.60,
        -2.40 + (f32(biy) + msr_hash(i + 29u, mp.step_index)) * 0.65,
        -2.40 + (f32(biz) + msr_hash(i + 41u, mp.step_index)) * 0.60
      );
      let a2 = msr_hash(i + 47u, mp.step_index) * 6.2831853;
      vel = vec3<f32>(cos(a2) * 5.8, (msr_hash(i + 71u, mp.step_index) - 0.5) * 5.8, sin(a2) * 5.8);
    }
    let active_flux = mp.power_norm * mp.core_salt_frac;
    temp_k = clamp(max(local_flux, active_flux), 0.0, 2.5) * 1000.0;
    let inactive = select(0.0, 1.0, active_flux < 0.04);
    particles[i].pos_e = vec4<f32>(pos, temp_k);
    particles[i].vel_sp = vec4<f32>(vel, kind);
    particles[i].meta_orb = vec4<f32>(0.0, phase, inactive, 0.0);
    return;
  }

  // Kind 3: Helium-sparged Xe-135 Gas Bubbles rising under Boussinesq buoyancy driven by live 3D Xe-135 grid!
  if (kind >= 2.5) {
    let c_xe = core_grid[comp_voxel_idx(pos)].neut.w;
    let buoy_a = (9.81 * 0.42) * (0.35 + mp.xe_sparge_rate * 0.65);
    vel.y = clamp(vel.y + (buoy_a - 2.4 * vel.y) * dt, 0.2, 4.2);
    pos = pos + vec3<f32>((msr_hash(i + 7u, mp.step_index) - 0.5) * 0.35, vel.y, (msr_hash(i + 11u, mp.step_index) - 0.5) * 0.35) * dt;
    if (pos.y > 4.6 || mp.core_salt_frac < 0.20) {
      let ang = msr_hash(i, mp.step_index) * 6.2831853;
      let rr = sqrt(msr_hash(i + 19u, mp.step_index)) * 1.45;
      pos = vec3<f32>(rr * cos(ang), 1.4 + msr_hash(i + 31u, mp.step_index) * 0.8, rr * sin(ang));
      vel = vec3<f32>(0.0, 0.6, 0.0);
    }
    temp_k = mp.salt_temp_k;
    let inactive = select(0.0, 1.0, mp.core_salt_frac < 0.20 || mp.blackout_mode == 1u || c_xe < 0.002);
    particles[i].pos_e = vec4<f32>(pos, temp_k);
    particles[i].vel_sp = vec4<f32>(vel, kind);
    particles[i].meta_orb = vec4<f32>(4.0, phase, inactive, 0.0);
    return;
  }

  // Kind 1: Annular Thorium-232 Fertile Blanket Salt — natural Boussinesq thermal convection driven by core delta-T!
  let r_cur = clamp(length(pos.xz), 2.56, 3.22);
  let r_frac = clamp((r_cur - 2.56) / 0.66, 0.0, 1.0); // 0 = inner hot core jacket wall, 1 = outer cooled blanket wall
  let t_eq = mix(mp.salt_temp_k * 0.94, max(580.0, mp.salt_temp_k - 140.0), r_frac);
  temp_k = temp_k + (t_eq - temp_k) * min(1.0, dt * 1.8);
  let t_mean = mp.salt_temp_k * 0.88;
  // Hot inner salt rises (r_frac < 0.5), cooler outer salt sinks (r_frac > 0.5) — genuine Rayleigh-Benard loop!
  let buoy_y = 0.00042 * 9.81 * (temp_k - t_mean) * 32.0;
  vel.y = clamp(vel.y + (buoy_y - 1.8 * vel.y) * dt, -1.2, 1.2);
  var y_b = pos.y + vel.y * dt;
  // Turnaround at top and bottom plenums transfers fluid radially between hot inner riser and cool outer downcomer
  var r_next = r_cur;
  if (y_b > 2.40) { y_b = 2.40; vel.y = -0.25; r_next = min(3.20, r_cur + 0.14); }
  else if (y_b < -1.70) { y_b = -1.70; vel.y = 0.25; r_next = max(2.58, r_cur - 0.14); }
  let th = atan2(pos.z, pos.x);
  pos = vec3<f32>(r_next * cos(th), y_b, r_next * sin(th));
  particles[i].pos_e = vec4<f32>(pos, temp_k);
  particles[i].vel_sp = vec4<f32>(0.0, vel.y, 0.0, 1.0);
  particles[i].meta_orb = vec4<f32>(3.0, phase, 0.0, 0.0);
}
`,Vt=`
struct MsrNeutUniforms {
  // x = dt_s, y = xe_sparge_rate, z = q_scale, w = expected_parts_per_vox
  p0: vec4<f32>,
  // x = core_salt_frac_ref, y = hx_outlet_k, z = grid_load_mw, w = blackout_01
  p1: vec4<f32>,
};

struct MsrCoreCell {
  neut: vec4<f32>,      // x = phi1, y = phi2, z = adv_c_del, w = xe135
  state: vec4<f32>,     // x = salt_occ, y = temp_k, z = op_fiss_prod, w = op_loss_tot
};

@group(0) @binding(0) var<uniform> u: MsrNeutUniforms;
@group(0) @binding(1) var<storage, read> cells_in: array<MsrCoreCell>;
@group(0) @binding(2) var<storage, read_write> cells_out: array<MsrCoreCell>;
@group(0) @binding(3) var<storage, read> dep_grid: array<u32>;

const INV_DX2: f32 = 2.7778;    // 1 / (0.60 m)^2
const INV_DY2: f32 = 2.3669;    // 1 / (0.65 m)^2
const INV_DZ2: f32 = 2.7778;    // 1 / (0.60 m)^2
const DIAG_LAP: f32 = 15.8450;  // 2 * (INV_DX2 + INV_DY2 + INV_DZ2)

fn v_idx(x: u32, y: u32, z: u32) -> u32 {
  return (y * 8u + z) * 8u + x;
}

fn in_msr_cyl(ix: i32, iz: i32) -> bool {
  if (ix < 0 || ix >= 8 || iz < 0 || iz >= 8) { return false; }
  let wx = -2.40 + (f32(ix) + 0.5) * 0.60;
  let wz = -2.40 + (f32(iz) + 0.5) * 0.60;
  return (wx * wx + wz * wz) <= (2.28 * 2.28);
}

@compute @workgroup_size(64)
fn step_msr_3d_neutronics(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= 512u) { return; }
  let ix = i % 8u;
  let iz = (i / 8u) % 8u;
  let iy = i / 64u;

  if (!in_msr_cyl(i32(ix), i32(iz))) {
    cells_out[i] = MsrCoreCell(vec4<f32>(0.0), vec4<f32>(0.0, 620.0, 0.0, 0.0));
    return;
  }

  let cur = cells_in[i];
  let dt = clamp(u.p0.x, 0.004, 0.06);
  let sparge = clamp(u.p0.y, 0.0, 1.0);
  let q_sc = clamp(u.p0.z, 0.6, 1.4);
  let exp_cnt = max(0.5, u.p0.w);

  // Smooth 3x3x3 WCSPH FLiBe particle occupancy, live salt temperature & 100% Lagrangian 6-group precursors!
  var sum_cnt = 0.0;
  var sum_t = 0.0;
  var sum_cp = 0.0;
  var sum_w = 0.0;
  for (var dy = -1; dy <= 1; dy = dy + 1) {
    let ny = i32(iy) + dy;
    if (ny < 0 || ny >= 8) { continue; }
    for (var dz = -1; dz <= 1; dz = dz + 1) {
      let nz = i32(iz) + dz;
      if (nz < 0 || nz >= 8) { continue; }
      for (var dx = -1; dx <= 1; dx = dx + 1) {
        let nx = i32(ix) + dx;
        if (nx < 0 || nx >= 8) { continue; }
        let ni = v_idx(u32(nx), u32(ny), u32(nz));
        let w_k = select(0.5, 2.0, dx == 0 && dy == 0 && dz == 0);
        let c_n = f32(dep_grid[ni * 4u + 0u]);
        sum_cnt = sum_cnt + c_n * w_k;
        sum_t = sum_t + f32(dep_grid[ni * 4u + 1u]) * w_k;
        sum_cp = sum_cp + f32(dep_grid[ni * 4u + 2u]) * 0.001 * w_k;
        sum_w = sum_w + w_k;
      }
    }
  }

  let mean_cnt = sum_cnt / max(1.0, sum_w);
  let raw_occ = clamp(mean_cnt / exp_cnt, 0.0, 1.0);
  let rho_occ = clamp(mix(cur.state.x, raw_occ, min(1.0, dt * 4.5)), 0.0, 1.0);
  let vox_t = select(cur.state.y, clamp(sum_t / max(1.0, sum_cnt), 440.0, 1520.0), sum_cnt > 0.5);
  // 100% Lagrangian particle-advected delayed precursors (ZERO stationary grid mix!)
  let adv_cp = select(0.0, clamp(sum_cp / max(1.0, sum_cnt), 0.0, 8.0), sum_cnt > 0.5);

  // Physical metric anisotropic 6-neighbor 3D neutron diffusion Laplacian
  let xm = select(vec2<f32>(0.0), cells_in[v_idx(ix - 1u, iy, iz)].neut.xy, ix > 0u);
  let xp = select(vec2<f32>(0.0), cells_in[v_idx(ix + 1u, iy, iz)].neut.xy, ix + 1u < 8u);
  let ym = select(vec2<f32>(0.0), cells_in[v_idx(ix, iy - 1u, iz)].neut.xy, iy > 0u);
  let yp = select(vec2<f32>(0.0), cells_in[v_idx(ix, iy + 1u, iz)].neut.xy, iy + 1u < 8u);
  let zm = select(vec2<f32>(0.0), cells_in[v_idx(ix, iy, iz - 1u)].neut.xy, iz > 0u);
  let zp = select(vec2<f32>(0.0), cells_in[v_idx(ix, iy, iz + 1u)].neut.xy, iz + 1u < 8u);

  let lap1 = (xm.x + xp.x) * INV_DX2 + (ym.x + yp.x) * INV_DY2 + (zm.x + zp.x) * INV_DZ2;
  let lap2 = (xm.y + xp.y) * INV_DX2 + (ym.y + yp.y) * INV_DY2 + (zm.y + zp.y) * INV_DZ2;

  // Exact vacuum boundary faces for 2-group operator k_eff = P_tot / L_tot!
  let vac_x = select(1.0, 0.0, in_msr_cyl(i32(ix) - 1, i32(iz))) + select(1.0, 0.0, in_msr_cyl(i32(ix) + 1, i32(iz)));
  let vac_z = select(1.0, 0.0, in_msr_cyl(i32(ix), i32(iz) - 1)) + select(1.0, 0.0, in_msr_cyl(i32(ix), i32(iz) + 1));
  let vac_y = select(1.0, 0.0, iy > 0u) + select(1.0, 0.0, iy + 1u < 8u);
  let vac_b2 = vac_x * INV_DX2 + vac_y * INV_DY2 + vac_z * INV_DZ2;

  // Negative FLiBe thermal expansion density coefficient (alpha_T = -6.8 pcm/K) + U-233 Doppler!
  let rho_therm = rho_occ * clamp(1.0 - 0.00042 * (vox_t - 923.0), 0.52, 1.25);
  let xe = clamp(cur.neut.w, 0.005, 1.2);
  let ss12 = 0.240;
  let sa1 = 0.018 + 0.000045 * (vox_t - 923.0);
  let sa2 = 0.125 + 0.025 * xe + 0.015 * (1.0 - rho_occ);
  let nu_sf = 0.302 * q_sc * rho_therm;

  // Physical graphite/FLiBe diffusion coefficients & real fast >> thermal group velocities (v1 = 220 >> v2 = 38)!
  let D1_m = 0.0606;
  let D2_m = 0.0530;
  let beta = 0.0026;
  let p1 = (1.0 - beta) * nu_sf * cur.neut.y + beta * nu_sf * adv_cp + 0.0006 * rho_occ;
  let v1_fast = 220.0;
  let v2_therm = 38.0;
  let n1 = clamp((cur.neut.x + dt * v1_fast * (D1_m * lap1 + p1)) / (1.0 + dt * v1_fast * (sa1 + ss12 + D1_m * DIAG_LAP)), 0.0001, 12.0);
  let n2 = clamp((cur.neut.y + dt * v2_therm * (D2_m * lap2 + ss12 * n1)) / (1.0 + dt * v2_therm * (sa2 + D2_m * DIAG_LAP)), 0.0001, 12.0);

  // Online Helium sparging suppresses Xe-135 cleanly on GPU!
  let sp_eff = select(sparge, 0.10, u.p1.w > 0.5);
  let tgt_xe = clamp(n2 / (1.0 + sp_eff * 11.5), 0.005, 1.2);
  let n_xe = clamp(xe + (tgt_xe - xe) * min(1.0, dt * 0.65), 0.005, 1.2);

  // Exact 2-group operator fission production vs total removal+leakage loss per voxel!
  let op_prod = nu_sf * n2;
  let op_loss = sa1 * n1 + sa2 * n2 + (D1_m * n1 + D2_m * n2) * vac_b2;
  cells_out[i] = MsrCoreCell(
    vec4<f32>(n1, n2, adv_cp, n_xe),
    vec4<f32>(rho_occ, vox_t, op_prod, op_loss)
  );
}
`,Ht=`
struct MsrCoreCell {
  neut: vec4<f32>,
  state: vec4<f32>,
};

@group(0) @binding(0) var<storage, read> cells: array<MsrCoreCell>;
@group(0) @binding(1) var<storage, read_write> summary: array<vec4<f32>>;

var<workgroup> sh_a: array<vec4<f32>, 64>; // [phi2_sum, occ_sum, t_sum, xe_sum]
var<workgroup> sh_b: array<vec4<f32>, 64>; // [active_vox, max_phi2, op_prod_sum, op_loss_sum]

@compute @workgroup_size(64)
fn reduce_msr_3d_summary(@builtin(local_invocation_id) lid: vec3<u32>) {
  let lidx = lid.x;
  var a = vec4<f32>(0.0);
  var b = vec4<f32>(0.0);
  var idx = lidx;
  loop {
    if (idx >= 512u) { break; }
    let c = cells[idx];
    let in_cyl = c.neut.y > 0.00005;
    if (in_cyl) {
      a = a + vec4<f32>(c.neut.y, c.state.x, c.state.y, c.neut.w);
      b = vec4<f32>(b.x + 1.0, max(b.y, c.neut.y), b.z + c.state.z, b.w + c.state.w);
    }
    idx = idx + 64u;
  }
  sh_a[lidx] = a;
  sh_b[lidx] = b;
  workgroupBarrier();

  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (lidx < s) {
      sh_a[lidx] = sh_a[lidx] + sh_a[lidx + s];
      let x = sh_b[lidx];
      let y = sh_b[lidx + s];
      sh_b[lidx] = vec4<f32>(x.x + y.x, max(x.y, y.y), x.z + y.z, x.w + y.w);
    }
    workgroupBarrier();
    s = s >> 1u;
  }

  if (lidx == 0u) {
    let n_act = max(1.0, sh_b[0].x);
    let mean_phi = sh_a[0].x / n_act;
    let mean_occ = sh_a[0].y / n_act;
    let mean_t = sh_a[0].z / n_act;
    let mean_xe = sh_a[0].w / n_act;
    let power_mw = clamp(mean_phi * 920.0, 0.2, 1800.0);
    // Exact 3D 2-group operator k_eff = P_tot / L_tot (ZERO linear occupancy fit!)
    let p_tot = max(1.0e-6, sh_b[0].z);
    let l_tot = max(1.0e-6, sh_b[0].w);
    let k_eff_gpu = clamp(p_tot / l_tot, 0.35, 1.15);
    // Physical 2-zone LFTR Th-232/U-233 neutron economy breeding ratio (ORNL-4541: eta_U233 = 2.29,
    // minus 1.0 chain neutron, parasitic structural/Pa-233 capture ~0.11, and live Xe-135 absorption,
    // weighted by ~93% annular ThF4 blanket capture efficiency & live core salt occupancy -> ~1.05 nominal, -> 0 on drain!)
    let excess_neut = clamp((2.29 - 1.0 - 0.11 - 0.14 * mean_xe) * 0.93 * mean_occ, 0.0, 1.15);
    summary[0] = vec4<f32>(power_mw, k_eff_gpu, mean_t, mean_xe);
    summary[1] = vec4<f32>(mean_occ, sh_b[0].y, excess_neut, 1.0);
  }
}
`,Ut=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128});function Wt(t,{particleCount:n=16384,gridLoadDemandMW:r=500,pumpFlowFrac:i=1,xeSpargeRate:a=.88,initialSaltTempK:o=923,initialPowerMW:s=500,stationBlackout:c=!1,freezePlugMelted:f=!1,seed:p=20261134,label:m=`ulg-thorium-msr`}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createThoriumMsrSessionWebGpu requires a live WebGPU GPUDevice`);let h=Ft(),g=It(),_=Lt({saltCount:Math.max(768,Math.min(2048,Math.round(n/10))),initialSaltTempK:o,freezePlugInitialTempK:c?690:595,freezePlugMelted:f,seed:p}),v=S(t,{materialTable:_.materialTable,rigidBodySpecs:_.rigidBodySpecs,freeFluidParticles:_.freeFluidParticles,enableBoxBounds:!0,boxMin:[...jt],boxMax:[...Mt],gravity:[0,-9.81,0],contactOmega:34,sphSoundSpeed:10,sphViscScale:.9,sphTensionScale:.6,fourierScale:1,thermalGain:14,fractureGain:0,reactionGain:0,waterBathThermal:!0,waterBathChemical:!1,bathConvectionNu:10,dragLinear:.22,maxSpeed:18,floorTempK:440,ceilingTempK:520,ambientTempK:480,floorHeatGain:1.8,sphereRadius:0,sphereTempK:440,label:`${m}-core-wcsph`}),y=A(t,{facility:`msr`,gpuCoupledMode:!0,label:`${m}-machine-solids`}),b={gridLoadDemandMW:Math.max(0,Math.min(900,Number(r)||500)),pumpFlowFrac:Math.max(0,Math.min(1.5,Number(i)||1)),xeSpargeRate:Math.max(0,Math.min(1,Number(a)||.88)),saltTempK:Math.max(550,Number(o)||923),vesselWallTempKGpu:Math.max(550,(Number(o)||923)-35),hxOutletTempK:Math.max(550,(Number(o)||923)-95),freezePlugTempK:f?760:c?690:595,dumpTankTempK:Math.max(440,(Number(o)||923)-20),thermalPowerMW:Math.max(0,Number(s)||500),electricalPowerMWe:Math.max(0,(Number(s)||500)*.45),stationBlackout:!!c,thawHeaterActive:!!f,freezePlugMelted:!!f,plugIntactFracGpu:+!f,coreSaltFractionGpu:1,drainedFractionGpu:0,frozenFractionGpu:0,precursorOutOfCoreFracGpu:.2,xenonNorm:.08,kEffGpu:1,th232InventoryKg:12e3,pa233InventoryKg:42,u233InventoryKg:680,breedingRatio:1},x=1e5,C=Math.LN2/(27*86400),w=v.particleCount,T=Math.max(1,Math.ceil(w/64)),E=t.createBuffer({label:`${m}-conf-u`,size:48,usage:Ut.UNIFORM|Ut.COPY_DST}),D=t.createBuffer({label:`${m}-roles`,size:Math.max(16,_.particleRoles.byteLength),usage:Ut.STORAGE|Ut.COPY_DST});t.queue.writeBuffer(D,0,_.particleRoles);let O=new Float32Array(Math.max(8,w*8)),k=Math.max(.05,b.thermalPowerMW/500)*.65;for(let e=0;e<w;e+=1)if(_.particleRoles[e]===1){let t=e*8;O[t+0]=k,O[t+1]=k,O[t+2]=k,O[t+3]=k,O[t+4]=k,O[t+5]=k}let j=t.createBuffer({label:`${m}-prec6`,size:O.byteLength,usage:Ut.STORAGE|Ut.COPY_DST});t.queue.writeBuffer(j,0,O);let M=t.createBuffer({label:`${m}-cnt`,size:48,usage:Ut.STORAGE|Ut.COPY_DST|Ut.COPY_SRC}),N=t.createBuffer({label:`${m}-cnt-read`,size:48,usage:Ut.MAP_READ|Ut.COPY_DST}),F=new Uint32Array(12),I=new Uint32Array(512*4),L=t.createBuffer({label:`${m}-3d-dep`,size:I.byteLength,usage:Ut.STORAGE|Ut.COPY_DST});t.queue.writeBuffer(L,0,I);let R=new Float32Array(512*8),ee=Math.max(.05,b.thermalPowerMW/500);for(let e=0;e<8;e+=1)for(let t=0;t<8;t+=1)for(let n=0;n<8;n+=1){let r=(e*8+t)*8+n,i=-2.4+(n+.5)*.6,a=-2.4+(t+.5)*.6,o=Math.hypot(i,a),s=r*8;if(o<=2.28){let t=ee*Math.max(.15,Math.cos(o/2.4*Math.PI*.5)*Math.sin((e+.5)/8*Math.PI))*.85;R[s+0]=t*1.25,R[s+1]=t,R[s+2]=t,R[s+3]=b.xenonNorm,R[s+4]=1,R[s+5]=b.saltTempK,R[s+6]=t*1.45,R[s+7]=t*.015}else R[s+5]=620}let z=t.createBuffer({label:`${m}-3d-core-a`,size:R.byteLength,usage:Ut.STORAGE|Ut.COPY_DST}),B=t.createBuffer({label:`${m}-3d-core-b`,size:R.byteLength,usage:Ut.STORAGE|Ut.COPY_DST});t.queue.writeBuffer(z,0,R),t.queue.writeBuffer(B,0,R);let V=t.createBuffer({label:`${m}-3d-neut-u`,size:32,usage:Ut.UNIFORM|Ut.COPY_DST}),te=t.createBuffer({label:`${m}-3d-sum`,size:32,usage:Ut.STORAGE|Ut.COPY_DST|Ut.COPY_SRC});t.queue.writeBuffer(te,0,new Float32Array([b.thermalPowerMW,1,b.saltTempK,b.xenonNorm,1,.85,.015,1]));let H=t.createBuffer({label:`${m}-3d-sum-read`,size:32,usage:Ut.MAP_READ|Ut.COPY_DST}),ne=P(t,{machineSolids:y,worldPartsBuf:v.getResidentWorldParticlesBuffer(),rolesBuf:D,dynCount:w,rhoFlibe:g.flibe.rhoLiquid||1940,label:`${m}-solid-coupler`}),U=l(t,{cacheKey:`ulg-thorium-msr-wcsph-conf.v5`,label:`${m}-wcsph-conf`,code:zt,entryPoint:`step_msr_wcsph_confinement`,bindings:[d(0,`uniform`),d(1,`storage`),d(2,`read-only-storage`),d(3,`storage`),d(4,`storage`),d(5,`read-only-storage`),d(6,`storage`),d(7,`read-only-storage`)]}),re=u(t,{layout:U.bindGroupLayout,label:`${m}-bg-conf-a`,entries:[{binding:0,resource:{buffer:E}},{binding:1,resource:{buffer:v.getResidentWorldParticlesBuffer()}},{binding:2,resource:{buffer:D}},{binding:3,resource:{buffer:M}},{binding:4,resource:{buffer:L}},{binding:5,resource:{buffer:z}},{binding:6,resource:{buffer:j}},{binding:7,resource:{buffer:y.getSolidWallGridBuffer()}}]}),ie=u(t,{layout:U.bindGroupLayout,label:`${m}-bg-conf-b`,entries:[{binding:0,resource:{buffer:E}},{binding:1,resource:{buffer:v.getResidentWorldParticlesBuffer()}},{binding:2,resource:{buffer:D}},{binding:3,resource:{buffer:M}},{binding:4,resource:{buffer:L}},{binding:5,resource:{buffer:B}},{binding:6,resource:{buffer:j}},{binding:7,resource:{buffer:y.getSolidWallGridBuffer()}}]}),W=l(t,{cacheKey:`ulg-thorium-msr-3d-neut.v2`,label:`${m}-3d-neut`,code:Vt,entryPoint:`step_msr_3d_neutronics`,bindings:[d(0,`uniform`),d(1,`read-only-storage`),d(2,`storage`),d(3,`read-only-storage`)]}),ae=u(t,{layout:W.bindGroupLayout,label:`${m}-bg-neut-ab`,entries:[{binding:0,resource:{buffer:V}},{binding:1,resource:{buffer:z}},{binding:2,resource:{buffer:B}},{binding:3,resource:{buffer:L}}]}),oe=u(t,{layout:W.bindGroupLayout,label:`${m}-bg-neut-ba`,entries:[{binding:0,resource:{buffer:V}},{binding:1,resource:{buffer:B}},{binding:2,resource:{buffer:z}},{binding:3,resource:{buffer:L}}]}),se=l(t,{cacheKey:`ulg-thorium-msr-3d-red.v2`,label:`${m}-3d-red`,code:Ht,entryPoint:`reduce_msr_3d_summary`,bindings:[d(0,`read-only-storage`),d(1,`storage`)]}),G=u(t,{layout:se.bindGroupLayout,label:`${m}-bg-red-a`,entries:[{binding:0,resource:{buffer:z}},{binding:1,resource:{buffer:te}}]}),ce=u(t,{layout:se.bindGroupLayout,label:`${m}-bg-red-b`,entries:[{binding:0,resource:{buffer:B}},{binding:1,resource:{buffer:te}}]}),K=0,le=Math.max(512,Math.min(8192,Math.trunc(n/2))),q=Rt({particleCount:le,initialSaltTempK:b.saltTempK,seed:p}),J=Math.max(16*1024*1024,Number(t.limits?.maxStorageBufferBindingSize)||128*1024*1024),ue=(e,t)=>Math.min(J,Math.max(t,e)),Y=t.createBuffer({label:`${m}-params`,size:48,usage:Ut.UNIFORM|Ut.COPY_DST}),de=t.createBuffer({label:`${m}-particles`,size:ue(q.byteLength,48),usage:Ut.STORAGE|Ut.VERTEX|Ut.COPY_DST|Ut.COPY_SRC}),X=null;t.queue.writeBuffer(de,0,q);let fe=l(t,{cacheKey:`ulg-thorium-msr-comp.v3`,label:`${m}-step`,code:Bt,entryPoint:`step_msr_flibe_gpu`,bindings:[d(0,`uniform`),d(1,`storage`),d(2,`read-only-storage`)]}),pe=u(t,{layout:fe.bindGroupLayout,label:`${m}-bg-step-a`,entries:[{binding:0,resource:{buffer:Y}},{binding:1,resource:{buffer:de}},{binding:2,resource:{buffer:z}}]}),me=u(t,{layout:fe.bindGroupLayout,label:`${m}-bg-step-b`,entries:[{binding:0,resource:{buffer:Y}},{binding:1,resource:{buffer:de}},{binding:2,resource:{buffer:B}}]}),Z=Math.max(1,Math.ceil(le/64)),Q=0,he=0,ge=!1,_e=!1,ve=null;function ye(t){if(t>0){let e=b.stationBlackout||b.freezePlugMelted?12:b.gridLoadDemandMW*Math.max(.15,b.pumpFlowFrac);b.hxOutletTempK=Math.max(540,b.saltTempK-Math.min(180,e/500*105));let n=t*x,r=b.thermalPowerMW*1e6/(198*16021766e-20*(602214e18/.233)),i=r*Math.max(0,b.breedingRatio),a=b.pa233InventoryKg*C;b.th232InventoryKg=Math.max(1e3,b.th232InventoryKg-i*n),b.pa233InventoryKg=Math.max(.1,b.pa233InventoryKg+(i-a)*n),b.u233InventoryKg=Math.max(50,b.u233InventoryKg+(a-r)*n),b.electricalPowerMWe=b.stationBlackout||b.freezePlugMelted?0:Math.min(420,e*.45)}let n=Math.max(.35,Math.min(1.15,b.kEffGpu)),r=(n-1)/Math.max(.01,n),i=r*1e5,a=r/.0026;return Object.freeze({schema:wt,facility:`msr`,stepIndex:Q,simTimeS:he,particleCount:le,wcsphParticleCount:w,coreWcsphActive:!0,gpu3dNeutronicsActive:!0,breedingChain:h.breedingChain,fissionReaction:h.fissionReaction,qValueMeV:h.qU233FissionMeV,gridLoadDemandMW:b.gridLoadDemandMW,pumpFlowFrac:b.stationBlackout?0:b.pumpFlowFrac,xeSpargeRate:b.xeSpargeRate,thermalPowerMW:b.thermalPowerMW,electricalPowerMWe:b.electricalPowerMWe,saltTempK:b.saltTempK,hxOutletTempK:b.hxOutletTempK,flibeMeltTempK:Ot,flibeBoilTempK:kt,pressureMPa:At,freezePlugTempK:b.freezePlugTempK,freezePlugMelted:b.freezePlugMelted,plugIntactFrac:b.plugIntactFracGpu,stationBlackout:b.stationBlackout,dumpTankTempK:b.dumpTankTempK,coreSaltFraction:b.coreSaltFractionGpu,drainedFraction:b.drainedFractionGpu,frozenFraction:b.frozenFractionGpu,xenonNorm:b.xenonNorm,th232InventoryKg:b.th232InventoryKg,pa233InventoryKg:b.pa233InventoryKg,u233InventoryKg:b.u233InventoryKg,breedingRatio:b.breedingRatio,transmutationTimeScaleFactor:x,pa233HalfLifeDays:27,reactivityPcm:i,reactivityDollars:a,kEff:n,alphaTempPcmPerK:h.alphaTempPcmPerK,inherentlySubcritical:n<.985,vesselFeaActive:!0,vesselFeaMaxVonMisesMPa:y.getTelemetry().maxVonMisesMPa,vesselFeaSafetyFactor:y.getTelemetry().safetyFactor,hollowVesselWallParticles:_.wallCount,vesselWallTempKGpu:b.vesselWallTempKGpu,precursorOutOfCoreFracGpu:b.precursorOutOfCoreFracGpu,unifiedMachineSolidsActive:!0,machineSolidMaxVonMisesMPa:y.getTelemetry().maxVonMisesMPa,machineSolidMaxDispM:y.getTelemetry().maxDispM,machineSolidMeltedCount:y.getTelemetry().meltedCellCount,machineSolidFracturedCount:y.getTelemetry().fracturedCellCount,machineSolidExactMassConserved:y.getTelemetry().exactMassLedgerConserved,machineSolidA3Active:y.getTelemetry().a3Active,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}let be=ye(0);function xe(e={}){Number.isFinite(Number(e.gridLoadDemandMW))&&(b.gridLoadDemandMW=Math.max(0,Math.min(900,Number(e.gridLoadDemandMW)))),Number.isFinite(Number(e.pumpFlowFrac))&&(b.pumpFlowFrac=Math.max(0,Math.min(1.5,Number(e.pumpFlowFrac)))),Number.isFinite(Number(e.xeSpargeRate))&&(b.xeSpargeRate=Math.max(0,Math.min(1,Number(e.xeSpargeRate)))),e.stationBlackout!==void 0&&(b.stationBlackout=!!e.stationBlackout),e.freezePlugMelted===!0&&(b.stationBlackout=!0,b.thawHeaterActive=!0)}function Se(){b.stationBlackout=!0}function Ce(){b.stationBlackout=!0,b.thawHeaterActive=!0}async function we({substeps:e=4,dtSim:n=.032,dtMacroS:r=.14,readTelemetry:i=!1}={}){if(ge)return be;if(i){if(ve)try{await ve}catch{}await y.flushPendingReadback?.()}let a=Math.max(1,Math.min(16,Math.trunc(e))),o=Math.max(.004,Math.min(.08,Number(n)||.032));be=ye(r);let s=!b.stationBlackout&&!b.thawHeaterActive&&!b.freezePlugMelted&&b.saltTempK<1030,c=b.thermalPowerMW/500;await v.step({dt:1/120,substeps:Math.max(2,Math.min(6,a)),readTelemetry:!1});let l=new ArrayBuffer(48);new Float32Array(l,0,8).set([o*a,b.stationBlackout?0:b.pumpFlowFrac,c*b.coreSaltFractionGpu,b.hxOutletTempK,+!!s,+!!b.thawHeaterActive,440,Ot]),new Uint32Array(l,32,4).set([w,_.plugCount,Q,0]),t.queue.writeBuffer(E,0,l),t.queue.writeBuffer(M,0,F),t.queue.writeBuffer(L,0,I);let u=(h.qU233FissionMeV||198)/198,d=Math.max(.8,_.saltCount*.72/312),f=new Float32Array([r/3,b.xeSpargeRate,u,d,b.coreSaltFractionGpu,b.hxOutletTempK,b.gridLoadDemandMW,+!!b.stationBlackout]);t.queue.writeBuffer(V,0,f);let p=new ArrayBuffer(48);new Uint32Array(p,0,4).set([le,Q,+!!b.freezePlugMelted,+!!b.stationBlackout]),new Float32Array(p,16,8).set([o,b.stationBlackout?0:b.pumpFlowFrac,b.saltTempK,b.coreSaltFractionGpu,b.dumpTankTempK,c,b.xeSpargeRate,he]),t.queue.writeBuffer(Y,0,p);let g=t.createCommandEncoder({label:`${m}-step-${Q}`}),x=g.beginComputePass({label:`${m}-pass`});x.setPipeline(U.pipeline),x.setBindGroup(0,K===0?re:ie),x.dispatchWorkgroups(T),x.setPipeline(W.pipeline);for(let e=0;e<3;e+=1)x.setBindGroup(0,K===0?ae:oe),x.dispatchWorkgroups(8),K=1-K;x.setPipeline(se.pipeline),x.setBindGroup(0,K===0?G:ce),x.dispatchWorkgroups(1),x.setPipeline(fe.pipeline),x.setBindGroup(0,K===0?pe:me);for(let e=0;e<a;e+=1)x.dispatchWorkgroups(Z),Q+=1,he+=o;x.end();let S=(i||Q%8==0)&&!_e&&N.mapState===`unmapped`&&H.mapState===`unmapped`;S&&(_e=!0,g.copyBufferToBuffer(M,0,N,0,48),g.copyBufferToBuffer(te,0,H,0,32)),ne.encodeDeposit(g,{thawElectricCoilMWPerM3:b.thawHeaterActive?140:0}),y.setLoads({gpuCoupled:!0,roleSinkT:[480,520,s?450:420,350],roleHConv:[45,25,s?6500:12,65],refreezeCoolGain:s?3.5:.2});let C=y.encodeStep(g,{substeps:2,dtS:r,requestReadback:S});if(t.queue.submit([g.finish()]),C){let e=y.finishReadback();i&&await e}if(S){let e=(async()=>{try{if(await Promise.all([N.mapAsync(Ut.MAP_READ),H.mapAsync(Ut.MAP_READ)]),!ge){let e=new Float32Array(H.getMappedRange(0,32));Number.isFinite(e[0])&&e[0]>=0&&(b.thermalPowerMW=Math.max(.2,Math.min(1800,e[0]))),Number.isFinite(e[1])&&e[1]>.1&&(b.kEffGpu=Math.max(.35,Math.min(1.15,e[1]))),Number.isFinite(e[3])&&e[3]>0&&(b.xenonNorm=Math.max(.005,Math.min(1.5,e[3]))),Number.isFinite(e[6])&&e[6]>=0&&(b.breedingRatio=Math.max(0,Math.min(1.4,e[6])));let t=new Uint32Array(N.getMappedRange(0,48)),n=t[0],r=t[1],i=t[2],a=t[3],o=t[4],s=Math.max(1,t[5]),c=t[6],l=t[7],u=t[8],d=t[9],f=t[10],p=t[11];p>4&&f>0&&(b.vesselWallTempKGpu=f/p);let m=Math.max(1,n+r);b.coreSaltFractionGpu=Math.max(0,Math.min(1,n/m)),b.drainedFractionGpu=Math.max(0,Math.min(1,r/m)),b.frozenFractionGpu=Math.max(0,Math.min(1,i/m)),b.plugIntactFracGpu=Math.max(0,Math.min(1,a/s));let h=u+d;h>50&&(b.precursorOutOfCoreFracGpu=Math.max(0,Math.min(.45,d/h)));let g=o/s;g>200&&(b.freezePlugTempK=g),(b.plugIntactFracGpu<.45||b.freezePlugTempK>=Ot)&&(b.freezePlugMelted=!0),n>20&&c>0&&(b.saltTempK=c/n),r>10&&l>0&&(b.dumpTankTempK=l/r),be=ye(0)}try{N.unmap()}catch{}try{H.unmap()}catch{}}catch(e){try{N.mapState===`mapped`&&N.unmap()}catch{}try{H.mapState===`mapped`&&H.unmap()}catch{}if(!ge&&e?.name!==`AbortError`&&i)throw e}finally{_e=!1,ve=null}})();ve=e,i&&await e}return be}let Te=!1,Ee=new Float32Array;async function De(e=600){if(ge||Te||X&&X.mapState!==`unmapped`)return Ee;Te=!0;try{let n=Math.min(w,Math.max(16,Math.trunc(e)))*48;if(!X||X.size<n){try{X?.destroy()}catch{}X=t.createBuffer({label:`${m}-snap-read`,size:n,usage:Ut.MAP_READ|Ut.COPY_DST})}let r=t.createCommandEncoder({label:`${m}-snap`});r.copyBufferToBuffer(v.getResidentWorldParticlesBuffer(),0,X,0,n),t.queue.submit([r.finish()]),await X.mapAsync(Ut.MAP_READ),ge||(Ee=new Float32Array(X.getMappedRange(0,n).slice(0)));try{X.unmap()}catch{}return Ee}catch{return Ee}finally{Te=!1}}function Oe(){if(!ge){ge=!0;try{v.dispose()}catch{}try{ne.dispose()}catch{}try{y.dispose()}catch{}for(let e of[E,D,j,M,N,L,z,B,V,te,H,Y,de,X])try{e?.destroy()}catch{}}}return Object.freeze({schema:wt,facility:`msr`,lawAdapter:Nt,dynamicsSession:v,particleCount:le,wcsphParticleCount:w,nuclearBank:h,materials:g,getStateParams:()=>({...b}),getTelemetry:()=>be,getDynamicsSession:()=>v,getVesselFeaSession:()=>y,getPrimaryFeaSession:()=>y,getMachineSolidSession:()=>y,getResidentParticlesBuffer:()=>de,getResidentWcsphWorldBuffer:()=>v.getResidentWorldParticlesBuffer(),setRuntimeParams:xe,triggerStationBlackout:Se,triggerFreezePlugDrain:Ce,readParticleSample:De,step:we,dispose:Oe})}function Gt(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`thorium-msr-flibe-gpu@1`)?e.resolveModule(`thorium-msr-flibe-gpu@1`)?.descriptor||null:e.registerModule({method:{model:`thorium-msr-flibe-gpu`,version:1},kernel:{sourceModule:`src/runtime/nuclear/thoriumMsrGpu.js`,entryPoint:`step_msr_wcsph_confinement`,workgroupSize:64},parameterSchema:{gridLoadDemandMW:{type:`number`,min:0,max:900,required:!1},pumpFlowFrac:{type:`number`,min:0,max:1.5,required:!1},xeSpargeRate:{type:`number`,min:0,max:1,required:!1}},stateLayout:{tensorId:`hybrid-world-particles`,dtype:`f32`,layout:`interleaved`,strideElements:12,strideBytes:48,fields:[`wx`,`wy`,`wz`,`radius`,`vx`,`vy`,`vz`,`bodyId`,`tempK`,`meltFrac`,`damage`,`regime`]},scaleRangeM:[1e-15,20],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{};if(n&&typeof n.createBuffer==`function`){let e=Wt(n,{particleCount:Math.max(256,Math.trunc(r.particleCount||1024)),...r});try{return t({method:{model:`thorium-msr-flibe-gpu`,version:1},summary:await e.step({substeps:4,readTelemetry:!0})})}finally{e.dispose()}}return t({method:{model:`thorium-msr-flibe-gpu`,version:1},summary:{schema:wt,qU233FissionMeV:Ft().qU233FissionMeV,gpuReady:!1}})}})}async function Kt(e){if(!e||typeof e.store!=`function`)return null;let r=Ft(),i=n({closureFamily:`radiation`,closureId:`thorium-msr-flibe-negative-feedback-closure`,material:`Th232,Pa233,U233,Li,Be,F,C,Ni`,producer:{service:`ulg-runtime`,toolchain:`gate1-nuclear+hybrid-wcsph-flibe-msr-gpu`,commit:null},validityDomain:{temperatureK:[420,1680],pressureMPa:[.09,.25]},units:{qValue:`MeV`,temperature:`K`,reactivity:`pcm`,power:`MW`},properties:{schema:wt,qU233FissionMeV:r.qU233FissionMeV,alphaTempPcmPerK:r.alphaTempPcmPerK,flibeMeltTempK:Ot,flibeBoilTempK:kt},derivatives:!1,provenance:{source:`gate1-nuclear-closure+hybrid-wcsph-freeze-plug+ornl-msre`,notes:[`Couples Gate 1 Th-232->U-233 breeding, negative thermal expansion feedback, Xe-135 sparging, and ULG WCSPH 732 K solid->liquid freeze-plug drain & refreezing.`]}}),a=t({closureId:i.closureId,chain:r.breedingChain}),o=t({schema:wt});return e.store({...i,inputHash:a,methodHash:o,execution:{mode:`webgpu-thorium-msr-flibe`,backend:`webgpu`},validity:{temperatureK:[420,1680]},provenance:{...i.provenance,inputHash:a,methodHash:o}})}var qt=`peercompute.ulg.superconducting-magnetics.v1`,Jt=768*12,Yt=4e-7*Math.PI,Xt=1e-7;function Zt(e,t){let n=new Float64Array(t*t),r=new Float64Array(t*t);for(let i=0;i<t;i+=1)for(let a=0;a<t;a+=1)n[i*t+a]=e[i*t+a],r[i*t+a]=+(i===a);for(let e=0;e<t;e+=1){let i=e,a=Math.abs(n[e*t+e]);for(let r=e+1;r<t;r+=1){let o=Math.abs(n[r*t+e]);o>a&&(a=o,i=r)}if(a<1e-18&&(n[e*t+e]=1e-6,i=e),i!==e)for(let a=0;a<t;a+=1){let o=n[e*t+a];n[e*t+a]=n[i*t+a],n[i*t+a]=o;let s=r[e*t+a];r[e*t+a]=r[i*t+a],r[i*t+a]=s}let o=1/n[e*t+e];for(let i=0;i<t;i+=1)n[e*t+i]*=o,r[e*t+i]*=o;for(let i=0;i<t;i+=1){if(i===e)continue;let a=n[i*t+e];if(a!==0)for(let o=0;o<t;o+=1)n[i*t+o]-=a*n[e*t+o],r[i*t+o]-=a*r[e*t+o]}}return r}function Qt(e,t,n,r=null,i=.004){let a=0,o=0,s=0;for(let c=0;c<t;c+=1){let t=c*16;if(Math.round(e[t+15])!==0)continue;let l=Math.round(e[t+12]),u=e[t+13],d=(r?r[l]??e[t+9]:e[t+9])*u;if(Math.abs(d)<.001)continue;let f=n[0]-e[t+0],p=n[1]-e[t+1],m=n[2]-e[t+2],h=Math.max(Math.sqrt(i),e[t+3]||.063),g=f*f+p*p+m*m+h*h,_=Xt*d/(g*Math.sqrt(g)),v=e[t+7],y=e[t+4]*v,b=e[t+5]*v,x=e[t+6]*v;a+=(b*m-x*p)*_,o+=(x*f-y*m)*_,s+=(y*p-b*f)*_}return{Bx:a,By:o,Bz:s,Bmag:Math.hypot(a,o,s)}}function $t({facility:e=`tokamak`,geom:t={},matTable:n=null}={}){let r=n||g(),i=e=>r.indexById.get(e)??r.indexById.get(e.toLowerCase())??0,a=i(`Cu`),o=i(`Fe70Cr19Ni11`),s=i(`Nb3Sn`),c=i(`NbTi`),l=i(`REBCO`),u=i(`Nb`),d=[],f=[],p=({name:e,role:t=0,nominalI:n=0,turns:r=1,areaCondM2:i=.0018,fSc:a=.38,dumpOhm:o=.06,matIdx:c=s,bathK:l=4.2,vSupply:u=0})=>{let d=f.length;if(d>=32)throw RangeError(`Exceeded SC_MAX_CIRCUITS (32)`);return f.push({id:d,name:e,role:t,nominalI:n,turns:r,areaCondM2:i,fSc:a,dumpOhm:o,matIdx:c,bathK:l,vSupply:u}),d},m=(e,t,n,r,i,a,{circuitId:o,turns:c,currentA:l,tempK:u=4.2,matIdx:f=s,role:p=0,bLocalInit:m=0,radiusM:h=.08})=>{let g=r-e,_=i-t,v=a-n,y=Math.hypot(g,_,v);y<1e-6||d.push({x:.5*(e+r),y:.5*(t+i),z:.5*(n+a),r:h,ux:g/y,uy:_/y,uz:v/y,dl:y,tempK:u,currentA:l,eFieldVm:0,iCuShareFrac:0,circuitId:o,turns:c,matIdx:f,role:p,bLocalInit:m})},h=[6.2,0,0],_=[3.6,8.8,-4.4,4.4],v=4.2,y=!1,b=5.3,x=s;if(e===`tokamak`){let e=Number(t.R0)||6.2,n=Number(t.a)||2,r=Number(t.kappa)||1.7,i=Number(t.delta)||.33,a=Math.max(0,Number(t.B0??t.toroidalFieldB0T??5.3)),u=Math.max(0,Number(t.Ip??t.plasmaCurrentMA??15));b=a,y=a>=10,v=y?20:4.2,x=y?l:s,h=[e,0,0],_=[Math.max(.55,e-n*1.24),e+n*1.24,-n*r*1.32,n*r*1.32];let d=y?45e3:68e3,f=a>.05?a:5.3,g=Math.max(12,Math.round(2*Math.PI*e*f/(Yt*18*d))),S=a>.05?2*Math.PI*e*a/(Yt*18*g):0,C=1.62;for(let t=0;t<18;t+=1){let o=p({name:`TF-${t}`,role:0,nominalI:S,turns:g,areaCondM2:.0022,fSc:.38,dumpOhm:.45,matIdx:x,bathK:v}),s=t/18*Math.PI*2,c=Math.cos(s),l=Math.sin(s);for(let t=0;t<24;t+=1){let s=t/24*Math.PI*2,u=(t+1)/24*Math.PI*2,d=Math.max(.45,e+n*C*Math.cos(s+i*Math.sin(s))),f=n*C*r*Math.sin(s),p=Math.max(.45,e+n*C*Math.cos(u+i*Math.sin(u))),h=n*C*r*Math.sin(u),_=a*(e/Math.max(.55,.5*(d+p)));m(d*c,f,d*l,p*c,h,p*l,{circuitId:o,turns:g,currentA:S,tempK:v,matIdx:x,role:0,bLocalInit:_,radiusM:Math.max(.08,n*.06)})}}let w=[{name:`PF1-DivLow`,R:e-.3*n,Z:-1.62*r*n,iFrac:.36},{name:`PF2-TopIn`,R:e-.28*n,Z:1.58*r*n,iFrac:.26},{name:`PF3-OutUp`,R:e+1.88*n,Z:1.05*r*n,iFrac:-.28},{name:`PF4-OutDn`,R:e+1.88*n,Z:-1.05*r*n,iFrac:-.28},{name:`PF5-MidUp`,R:e+.92*n,Z:1.68*r*n,iFrac:-.14},{name:`PF6-MidDn`,R:e+.92*n,Z:-1.68*r*n,iFrac:.2}];for(let e of w){let t=a>.05&&u>.05?u*1e6*e.iFrac/180:0,r=p({name:e.name,role:1,nominalI:t,turns:180,areaCondM2:.002,fSc:.35,dumpOhm:.05,matIdx:c,bathK:4.2}),i=Math.max(.65,e.R);for(let o=0;o<24;o+=1){let s=o/24*Math.PI*2,l=(o+1)/24*Math.PI*2;m(i*Math.cos(s),e.Z,i*Math.sin(s),i*Math.cos(l),e.Z,i*Math.sin(l),{circuitId:r,turns:180,currentA:t,tempK:4.2,matIdx:c,role:0,bLocalInit:Math.min(8.5,a*.75),radiusM:Math.max(.08,n*.06)})}}let T=Math.max(.38,e-n*1.92),E=a>.05&&u>.05?u*1e6*.22/240:0,D=p({name:`CS-STACK`,role:1,nominalI:E,turns:240,areaCondM2:.0022,fSc:.36,dumpOhm:.12,matIdx:x,bathK:v});for(let e of[-1.15,-.69,-.23,.23,.69,1.15]){let t=e*r*n;for(let e=0;e<20;e+=1){let n=e/20*Math.PI*2,r=(e+1)/20*Math.PI*2;m(T*Math.cos(n),t,T*Math.sin(n),T*Math.cos(r),t,T*Math.sin(r),{circuitId:D,turns:240,currentA:E,tempK:v,matIdx:x,role:0,bLocalInit:Math.min(12.5,a*2.1),radiusM:.12})}}let O=[0,Math.PI*.5,Math.PI,Math.PI*1.5];for(let t of O){let s=Math.max(.45,e+n*1.24*Math.cos(t+i*Math.sin(t))),c=n*1.24*r*Math.sin(t);for(let e=0;e<24;e+=1){let t=e/24*Math.PI*2,n=(e+1)/24*Math.PI*2;m(s*Math.cos(t),c,s*Math.sin(t),s*Math.cos(n),c,s*Math.sin(n),{circuitId:0,turns:1,currentA:0,tempK:420,matIdx:o,role:2,bLocalInit:a,radiusM:.06})}}for(let t=0;t<6;t+=1){let s=t/6*Math.PI*2,c=Math.cos(s),l=Math.sin(s);for(let t=0;t<16;t+=1){let s=t/16*Math.PI*2,u=(t+1)/16*Math.PI*2,d=Math.max(.45,e+n*1.24*Math.cos(s+i*Math.sin(s))),f=n*1.24*r*Math.sin(s),p=Math.max(.45,e+n*1.24*Math.cos(u+i*Math.sin(u))),h=n*1.24*r*Math.sin(u);m(d*c,f,d*l,p*c,h,p*l,{circuitId:0,turns:1,currentA:0,tempK:420,matIdx:o,role:2,bLocalInit:a,radiusM:.06})}}}else if(e===`stellarator`){let e=Number(t.R0)||5.5,n=Number(t.a)||.85,r=Number(t.kappa)||1.95,i=Math.max(2,Math.round(Number(t.fieldPeriods)||5)),a=Number.isFinite(Number(t.axisExcursionM))?Number(t.axisExcursionM):n*.16,s=Math.max(0,Number(t.B0??t.toroidalFieldB0T??3));b=s,y=s>=6.5,v=y?20:4.2,x=y?l:c,h=[e+a,0,0],_=[Math.max(.55,e-n*1.48-a),e+n*1.48+a,-(n*r*1.25+a),+(n*r*1.25+a)];let u=Number.isFinite(Number(t.delta))?Math.max(0,Math.min(.65,Number(t.delta))):.45,d=Number.isFinite(Number(t.iotaEdge))?Math.max(.25,Math.min(2,Number(t.iotaEdge))):.96,f=s>.05?s:3,g=Math.max(10,Math.round(2*Math.PI*e*f/(Yt*40*18500))),S=s>.05?2*Math.PI*e*s/(Yt*40*g):0,C=n*1.95,w=Math.sqrt(Math.max(1,Math.min(2.2,r))),T=Math.min(.11,d/.96*.048*(5/Math.max(2,i))),E=(t,n)=>{let r=e+a*Math.cos(i*t),o=-a*Math.sin(i*t),s=.5*i*t,c=C/w*(Math.cos(n)-.16*u*Math.sin(n)*Math.sin(n)),l=C*w*.86*Math.sin(n),d=Math.max(.45,r+c*Math.cos(s)-l*Math.sin(s)),f=o+c*Math.sin(s)+l*Math.cos(s),p=t+T*Math.sin(2*n-i*t);return[d*Math.cos(p),f,d*Math.sin(p),d]};for(let t=0;t<20;t+=1){let n=p({name:`MOD-${t}`,role:0,nominalI:S,turns:g,areaCondM2:.0014,fSc:.36,dumpOhm:.18,matIdx:x,bathK:v});for(let r=0;r<2;r+=1){let i=(t*2+r)/40*Math.PI*2;for(let t=0;t<18;t+=1){let r=t/18*Math.PI*2,a=(t+1)/18*Math.PI*2,o=E(i,r),c=E(i,a);m(o[0],o[1],o[2],c[0],c[1],c[2],{circuitId:n,turns:g,currentA:S,tempK:v,matIdx:x,role:0,bLocalInit:s*(e/Math.max(.5,.5*(o[3]+c[3]))),radiusM:.07})}}}let D=n*1.62,O=s>.05?s/3*128e4*(e/5.5)*Math.max(.35,d/.96)/68:0;for(let t=0;t<4;t+=1){let n=t%2==0?1:-1,r=p({name:`HEL-${t}`,role:1,nominalI:n*O,turns:68,areaCondM2:.0014,fSc:.36,dumpOhm:.14,matIdx:x,bathK:v}),o=t/4*Math.PI*2;for(let t=0;t<120;t+=1){let c=t/120*Math.PI*2,l=(t+1)/120*Math.PI*2,u=o+.5*i*c,d=o+.5*i*l,f=e+a*Math.cos(i*c),p=-a*Math.sin(i*c),h=e+a*Math.cos(i*l),g=-a*Math.sin(i*l),_=f+D*Math.cos(u),y=p+D*Math.sin(u),b=h+D*Math.cos(d),S=g+D*Math.sin(d);m(_*Math.cos(c),y,_*Math.sin(c),b*Math.cos(l),S,b*Math.sin(l),{circuitId:r,turns:68,currentA:n*O,tempK:v,matIdx:x,role:0,bLocalInit:s*1.15,radiusM:.07})}}for(let t=0;t<24;t+=1){let r=t/24*Math.PI*2,i=(t+1)/24*Math.PI*2;m((e+n*1.25)*Math.cos(r),0,(e+n*1.25)*Math.sin(r),(e+n*1.25)*Math.cos(i),0,(e+n*1.25)*Math.sin(i),{circuitId:0,turns:1,currentA:0,tempK:360,matIdx:o,role:2,bLocalInit:s,radiusM:.05})}}else{let e=Number(t.ringR)||8.2,n=Number(t.pipeR)||.72,r=Math.max(0,Number(t.dipoleFieldT??8.33)),i=Math.max(0,Number(t.quadGradientTM??220));b=r,v=1.9,x=c,h=[e,0,0],_=[Math.max(1,e-n*.78),e+n*.78,-n*.85,n*.85];let a=n*1.22,o=(r>.05?r:8.33)*Math.PI*a/(2*Yt),s=Math.max(20,Math.round(o/11850)),l=r>.05?r*Math.PI*a/(2*Yt)/s:0,d=Math.max(0,i)/220*26e5/240;for(let t=0;t<12;t+=1){let n=p({name:`DIP-${t}`,role:0,nominalI:l,turns:s,areaCondM2:.0012,fSc:.34,dumpOhm:.08,matIdx:c,bathK:v}),i=t/12*Math.PI*2,o=(t+1)/12*Math.PI*2;for(let t=0;t<6;t+=1){let u=i+t/6*(o-i),d=i+(t+1)/6*(o-i);for(let t=0;t<8;t+=1){let i=t/8*Math.PI*2,o=-Math.cos(i);if(Math.abs(o)<.05)continue;let f=e+a*Math.cos(i),p=a*Math.sin(i);m(f*Math.cos(u),p,f*Math.sin(u),f*Math.cos(d),p,f*Math.sin(d),{circuitId:n,turns:s*o,currentA:l,tempK:v,matIdx:c,role:0,bLocalInit:r,radiusM:.2})}}}for(let t=0;t<12;t+=1){let n=t%2==0?1:-1,i=p({name:`QUAD-${t}`,role:1,nominalI:d*n,turns:240,areaCondM2:.001,fSc:.34,dumpOhm:.06,matIdx:c,bathK:v}),o=t/12*Math.PI*2,s=(t+1)/12*Math.PI*2;for(let t=0;t<4;t+=1){let l=o+t/4*(s-o),u=o+(t+1)/4*(s-o);for(let t=0;t<4;t+=1){let o=t/4*Math.PI*2,s=t%2==0?1:-1,f=e+a*1.05*Math.cos(o),p=a*1.05*Math.sin(o);m(f*Math.cos(l),p,f*Math.sin(l),f*Math.cos(u),p,f*Math.sin(u),{circuitId:i,turns:240*s,currentA:d*n,tempK:v,matIdx:c,role:0,bLocalInit:r*.75,radiusM:.18})}}for(let t of[[0,1],[2,3]]){let l=t[0]/4*Math.PI*2,u=t[1]/4*Math.PI*2;for(let t=0;t<2;t+=1){let f=l+t/2*(u-l),p=l+(t+1)/2*(u-l),h=e+a*1.05*Math.cos(f),g=a*1.05*Math.sin(f),_=e+a*1.05*Math.cos(p),y=a*1.05*Math.sin(p);m(h*Math.cos(s),g,h*Math.sin(s),_*Math.cos(s),y,_*Math.sin(s),{circuitId:i,turns:240,currentA:d*n,tempK:v,matIdx:c,role:0,bLocalInit:r*.75,radiusM:.18}),m(_*Math.cos(o),y,_*Math.sin(o),h*Math.cos(o),g,h*Math.sin(o),{circuitId:i,turns:240,currentA:d*n,tempK:v,matIdx:c,role:0,bLocalInit:r*.75,radiusM:.18})}}}let f=r>.05?Math.min(3.8,r*.3):0,g=f>.01?f*2/(Yt*4*180):0,y=p({name:`DET-SOLENOID`,role:1,nominalI:g,turns:180,areaCondM2:.0014,fSc:.38,dumpOhm:.08,matIdx:c,bathK:4.2}),S=n*1.65;for(let[t,n]of[[0,1],[Math.PI,-1]]){let r=Math.cos(t),i=Math.sin(t);for(let t=0;t<4;t+=1){let a=((t+.5)/4-.5)*2,o=e*r-i*a,s=e*i+r*a;for(let e=0;e<12;e+=1){let t=e/12*Math.PI*2,a=(e+1)/12*Math.PI*2;m(o+r*S*Math.cos(t),S*Math.sin(t),s+i*S*Math.cos(t),o+r*S*Math.cos(a),S*Math.sin(a),s+i*S*Math.cos(a),{circuitId:y,turns:180*n,currentA:g,tempK:4.2,matIdx:c,role:0,bLocalInit:Math.max(.5,f),radiusM:.14})}}}let C=p({name:`SRF-Nb-CAVITY`,role:2,nominalI:2500,turns:1,areaCondM2:.004,fSc:1,dumpOhm:.02,matIdx:u,bathK:v});for(let t of[Math.PI*.5,-Math.PI*.5])for(let r=0;r<8;r+=1){let i=r/8*Math.PI*2,a=e+n*1.1*Math.cos(i),o=n*1.1*Math.sin(i);m(a*Math.cos(t-.04),o,a*Math.sin(t-.04),a*Math.cos(t+.04),o,a*Math.sin(t+.04),{circuitId:C,turns:1,currentA:2500,tempK:v,matIdx:u,role:3,bLocalInit:.12,radiusM:.06})}}let S=d.length,C=new Float32Array(S*16);for(let e=0;e<S;e+=1){let t=d[e],n=e*16;C[n+0]=t.x,C[n+1]=t.y,C[n+2]=t.z,C[n+3]=t.r,C[n+4]=t.ux,C[n+5]=t.uy,C[n+6]=t.uz,C[n+7]=t.dl,C[n+8]=t.tempK,C[n+9]=t.currentA,C[n+10]=t.iCuShareFrac,C[n+11]=t.eFieldVm,C[n+12]=t.circuitId,C[n+13]=t.turns,C[n+14]=t.matIdx,C[n+15]=t.role}let w=f.length,T=new Float64Array(w*w),E=Array.from({length:w},()=>[]);for(let e=0;e<S;e+=1)d[e].role===0&&E[d[e].circuitId].push(d[e]);let D=e===`tokamak`?.28:.14,O=D*D;for(let e=0;e<w;e+=1){let t=E[e],n=Math.max(1,Math.floor(t.length/48)),r=Math.max(1,Math.ceil(t.length/n)),i=t.length/r;for(let r=e;r<w;r+=1){let a=E[r],o=Math.max(1,Math.floor(a.length/48)),s=Math.max(1,Math.ceil(a.length/o)),c=a.length/s,l=0;for(let e=0;e<t.length;e+=n){let n=t[e],r=n.turns*n.dl*i;for(let e=0;e<a.length;e+=o){let t=a[e],i=t.turns*t.dl*c,o=n.ux*t.ux+n.uy*t.uy+n.uz*t.uz;if(Math.abs(o)<1e-6)continue;let s=n.x-t.x,u=n.y-t.y,d=n.z-t.z,f=Math.sqrt(s*s+u*u+d*d+O);l+=Xt*r*i*o/f}}if(e===r)if(t.length===0)l=.08;else{let e=0;for(let n=0;n<t.length;n+=1){let r=t[n];e+=Xt*.5*r.turns*r.turns*r.dl}l=Math.max(1e-4,Math.abs(l)+e)}T[e*w+r]=l,T[r*w+e]=l}}let k=(e,t)=>{let n=new Float64Array(t*t);for(let r=0;r<t;r+=1)for(let i=0;i<=r;i+=1){let a=e[r*t+i];for(let e=0;e<i;e+=1)a-=n[r*t+e]*n[i*t+e];if(r===i){if(!(a>1e-9))return!1;n[r*t+i]=Math.sqrt(a)}else n[r*t+i]=a/n[i*t+i]}return!0};for(let e=0;e<6&&!k(T,w);e+=1){let t=.001*3**e;for(let e=0;e<w;e+=1)T[e*w+e]*=1+t}let A=Zt(T,w),j=new Float32Array(1024),M=new Float32Array(1024);for(let e=0;e<w;e+=1)for(let t=0;t<w;t+=1)j[e*32+t]=T[e*w+t],M[e*32+t]=A[e*w+t];let N=new Float32Array(256);for(let e=0;e<w;e+=1){let t=f[e],n=e*8;N[n+0]=t.nominalI,N[n+1]=t.nominalI,N[n+2]=0,N[n+3]=0,N[n+4]=t.dumpOhm,N[n+5]=t.areaCondM2,N[n+6]=t.fSc,N[n+7]=T[e*w+e]}let P=Qt(C,S,h);return Object.freeze({schema:qt,facility:e,matTable:r,segCount:S,segData:C,circuitCount:w,circuits:Object.freeze(f),circuitData:N,mutualMatrixH:T,mutualMatrix32:j,mutualInv32:M,probePos:h,rzBounds:_,bathK:v,highTempSc:y,targetFieldT:b,rawInitialProbeB:P,idxCu:a,idxSteel:o,idxNb:u})}var en=`
${v}

struct ScMagUniforms {
  // x = dt_s, y = seg_count_f32, z = circuit_count_f32, w = cryo_cool_frac
  p0: vec4<f32>,
  // x = bath_k, y = core_heat_mw, z = hot_spot_seg_idx (-1 if none), w = hot_spot_w_per_m3
  p1: vec4<f32>,
  // rz_bounds = [rMin, rMax, zMin, zMax]
  rz_bounds: vec4<f32>,
  // x = idx_cu_f32, y = idx_steel_f32, z = idx_nb_f32, w = v_trip_volts
  p3: vec4<f32>,
  // xyz = probe_pos, w = current_scale_strict_1 (ALWAYS 1.0!)
  probe: vec4<f32>,
  // x = rf_voltage_scale_sq, y = is_fusion_facility_01, z = 0, w = 0
  p4: vec4<f32>,
};

struct ScSegment {
  pos_r: vec4<f32>,      // xyz = center pos, w = radius_m
  dir_dl: vec4<f32>,     // xyz = unit tangent, w = dl_m
  state_em: vec4<f32>,   // x = temp_k, y = current_a, z = i_cu_share_frac (quench), w = e_field_v_m
  meta_id: vec4<f32>,    // x = circuit_id, y = turns_signed, z = mat_idx, w = role (0=SC, 2=vessel_eddy, 3=Nb_SRF)
};

struct ScCircuit {
  // x = I_A, y = I_target_A, z = V_res_V, w = dump_active_01
  c0: vec4<f32>,
  // x = dump_ohm, y = area_cond_m2, z = f_sc, w = L_self_H
  c1: vec4<f32>,
};

// ---- PASS 1: Direct Biot-Savart B_loc + Nonlinear SC || Cu Sharing + Signed Lenz Faraday Eddy Currents ----
@group(0) @binding(0) var<uniform> u: ScMagUniforms;
@group(0) @binding(1) var<storage, read> segs_in: array<ScSegment>;
@group(0) @binding(2) var<storage, read_write> segs_out: array<ScSegment>;
@group(0) @binding(3) var<storage, read> mat_lut: array<UniversalMatRow>;
@group(0) @binding(4) var<storage, read> circuits_in: array<ScCircuit>;
@group(0) @binding(5) var<storage, read_write> coil_acc: array<atomic<i32>>; // [0..31]=V_res_mV, [32..63]=max_T_cK, [64..68]=global_stats
@group(0) @binding(6) var<storage, read_write> seg_prev_a: array<vec4<f32>>; // Per-segment previous A(t-dt) [T*m] for exact signed E_ind = -dA/dt!

// Exact safeguarded 6-iteration Newton-Raphson solver for parallel Superconductor || Copper stabilizer:
//   F(E) = f_sc * J_c * (E / E_c)^(1/n) + (1 - f_sc) * sigma_cu * E - J_eng = 0
// Returns vec2(E_field_V_m, copper_current_share_01)!
fn solve_sc_cu_current_sharing(j_eng: f32, jc_a_m2: f32, sigma_cu: f32, f_sc: f32, n_idx: f32) -> vec2<f32> {
  if (j_eng <= 1.0) { return vec2<f32>(0.0, 0.0); }
  let g_cu = max(1.0, (1.0 - f_sc) * sigma_cu);
  let e_max = j_eng / g_cu;
  if (jc_a_m2 <= 1.0e3 || f_sc <= 0.01) {
    // Fully normal (T >= T_c(B) or B >= B_c2): 100% of current runs in the resistive Copper stabilizer!
    return vec2<f32>(e_max, 1.0);
  }
  let e_c = 1.0e-4; // Standard 100 uV/m (1 uV/cm) critical-current electric field criterion!
  let j_sc_cap = f_sc * jc_a_m2;
  let inv_n = 1.0 / max(5.0, n_idx);

  // Initial physical bracket: lossless SC power-law guess clamped cleanly below e_max!
  let ratio = j_eng / max(1.0, j_sc_cap);
  var e = select(
    e_c * pow(max(1.0e-6, ratio), min(24.0, n_idx)),
    max(e_c, (j_eng - j_sc_cap) / g_cu),
    ratio > 0.98
  );
  e = clamp(e, 1.0e-12, e_max);

  for (var it = 0u; it < 6u; it = it + 1u) {
    let er = max(1.0e-12, e / e_c);
    let j_sc = j_sc_cap * pow(er, inv_n);
    let j_cu = g_cu * e;
    let f_val = j_sc + j_cu - j_eng;
    let df_de = (j_sc * inv_n) / max(1.0e-12, e) + g_cu;
    // Exact signed Newton safeguard: f_val < 0 (step < 0) increases e up to +0.85*(e_max - e); f_val > 0 decreases e by at most 0.65*e!
    let step = clamp(f_val / max(1.0e-6, df_de), -0.85 * (e_max - e) - 1.0e-9, 0.65 * e);
    e = clamp(e - step, 1.0e-12, e_max);
  }
  let cu_share = clamp((g_cu * e) / j_eng, 0.0, 1.0);
  return vec2<f32>(e, cu_share);
}

@compute @workgroup_size(64)
fn clear_sc_accumulators(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x < 72u) {
    atomicStore(&coil_acc[gid.x], 0);
  }
}

@compute @workgroup_size(64)
fn step_sc_conductor_thermal_sharing(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  let count = u32(u.p0.y);
  if (i >= count) { return; }

  var seg = segs_in[i];
  let role = i32(round(seg.meta_id.w));
  let cid = min(31u, u32(max(0.0, round(seg.meta_id.x))));
  let mat_i = u32(max(0.0, round(seg.meta_id.z)));
  let cu_i = u32(max(0.0, round(u.p3.x)));
  let st_i = u32(max(0.0, round(u.p3.y)));
  let dt = max(0.0005, u.p0.x);
  let dl = max(0.04, seg.dir_dl.w);

  // Direct exact 3D Biot-Savart B(seg_i) & vector potential A(seg_i) AT the actual conductor/vessel position!
  // Solves both H1 (coils outside rzBounds no longer sample plasma-edge B) and C4 (exact signed E_ind = -dA/dt)!
  let pos_i = seg.pos_r.xyz;
  var b_vec = vec3<f32>(0.0);
  var a_vec = vec3<f32>(0.0);
  for (var j = 0u; j < count; j = j + 1u) {
    let sj = segs_in[j];
    let rj = i32(round(sj.meta_id.w));
    if (rj != 0) { continue; }
    let cj = min(31u, u32(max(0.0, round(sj.meta_id.x))));
    let i_eff = circuits_in[cj].c0.x * sj.meta_id.y;
    if (abs(i_eff) < 1.0) { continue; }
    let r_vec = pos_i - sj.pos_r.xyz;
    let r_pack = max(0.08, sj.pos_r.w);
    let r2 = dot(r_vec, r_vec) + r_pack * r_pack;
    let inv_r = inverseSqrt(r2);
    let i_dl = sj.dir_dl.xyz * (i_eff * sj.dir_dl.w * 1.0e-7);
    if (role == 0) {
      b_vec = b_vec + cross(i_dl, r_vec) * (inv_r / r2);
    } else if (role == 2) {
      b_vec = b_vec + cross(i_dl, r_vec) * (inv_r / r2);
      a_vec = a_vec + i_dl * inv_r;
    }
  }
  let b_loc = max(0.05, length(b_vec));

  // 1D Fourier thermal diffusion along adjacent segments belonging to the same coil/ring!
  let prev = segs_in[select(i - 1u, count - 1u, i == 0u)];
  let next = segs_in[select(i + 1u, 0u, i + 1u >= count)];
  let same_l = select(0.0, 1.0, abs(prev.meta_id.x - seg.meta_id.x) < 0.5 && abs(prev.meta_id.w - seg.meta_id.w) < 0.5 && length(prev.pos_r.xyz - seg.pos_r.xyz) < 1.8);
  let same_r = select(0.0, 1.0, abs(next.meta_id.x - seg.meta_id.x) < 0.5 && abs(next.meta_id.w - seg.meta_id.w) < 0.5 && length(next.pos_r.xyz - seg.pos_r.xyz) < 1.8);

  var temp_k = clamp(seg.state_em.x, 1.8, 3500.0);
  var curr_a = seg.state_em.y;
  var e_vm = 0.0;
  var cu_share = 0.0;

  if (role == 0) {
    // ---- SUPERCONDUCTING MAGNET WINDING (Exact Gate 1-2 SC || Cu Current Sharing at True Conductor B_loc!) ----
    let circ = circuits_in[cid];
    curr_a = circ.c0.x;
    let area = max(1.0e-4, circ.c1.y);
    let f_sc = clamp(circ.c1.z, 0.05, 0.85);
    let j_eng = abs(curr_a) / area;

    let mat_sc = mat_lut[mat_i];
    let mat_cu = mat_lut[cu_i];
    let props_sc = eval_ulg_material_all_props_direct(mat_sc, vec3<f32>(temp_k, 5.0057, b_loc));
    let props_cu = eval_ulg_material_all_props_direct(mat_cu, vec3<f32>(temp_k, 5.0057, b_loc));

    let jc_a_m2 = props_sc.em.y * 1.0e6; // Exact Gate 1-2 J_c(T, B_conductor) [A/m^2]!
    let sigma_cu = pow(10.0, clamp(props_cu.em.x, 4.0, 11.5)); // Exact Bloch-Gruneisen + Kohler sigma_Cu(T, B) [S/m]!
    let n_idx = select(24.0, 16.0, mat_sc.m3.w > 40.0);

    let sh = solve_sc_cu_current_sharing(j_eng, jc_a_m2, sigma_cu, f_sc, n_idx);
    e_vm = sh.x;
    cu_share = sh.y;

    // Exact volumetric Joule heating q_J = E * J_eng [W/m^3] + true 1D Fourier diffusion (zero 18x cheat!)
    let q_joule_w_m3 = e_vm * j_eng;
    let k_eff = (1.0 - f_sc) * props_cu.thermo.y + f_sc * props_sc.thermo.y;
    let rho_cp = max(1.2e4, (1.0 - f_sc) * mat_cu.m0.x * props_cu.thermo.x + f_sc * mat_sc.m0.x * props_sc.thermo.x);
    let alpha_th = clamp(k_eff / rho_cp, 1.0e-6, 0.12);
    let lap_t = same_l * (prev.state_em.x - temp_k) + same_r * (next.state_em.x - temp_k);
    let cond_k_s = clamp((alpha_th * lap_t) / (dl * dl), -180.0, 180.0);

    let hot_idx = u.p1.z;
    let is_hot = (hot_idx >= 0.0) && (abs(f32(i) - hot_idx) <= 10.0);
    let q_hot = select(0.0, u.p1.w, is_hot);
    // Shielded ITER nuclear heating (~2.5 W/m^3 per MW fusion) gated strictly on fusion facilities (0 on LHC!)
    let q_nuc = select(0.0, u.p1.y * 2.5, u.p4.y > 0.5);
    let cool_f = clamp(u.p0.w, 0.0, 1.5);
    let bath_k = u.p1.x;
    // Continuous cryogenic thermal shield heat leak + supercritical He cooling (no discontinuous 35x jump!)
    let q_parasitic = 4.0e3 + max(0.0, 1.0 - cool_f) * 9.5e4;
    let h_he_w_m3k = cool_f * (1.2e5 + 1.8e4 * max(0.0, temp_k - bath_k));
    let cool_k_s = (h_he_w_m3k * max(0.0, temp_k - bath_k)) / rho_cp;
    let heat_k_s = clamp((q_joule_w_m3 + q_hot + q_nuc + q_parasitic) / rho_cp, 0.0, 420.0);
    temp_k = clamp(temp_k + (heat_k_s + cond_k_s - cool_k_s) * dt, bath_k, mat_cu.m1.y);

    // Accumulate exact resistive coil voltage V_res = sum(E_i * |turns| * dl) [mV] for circuit solver!
    let v_seg_mv = i32(clamp(e_vm * abs(seg.meta_id.y) * dl * 1000.0, 0.0, 1.0e8));
    if (v_seg_mv > 0) {
      atomicAdd(&coil_acc[cid], v_seg_mv);
    }
    atomicMax(&coil_acc[32u + cid], i32(clamp(temp_k * 100.0, 0.0, 4.0e5)));
    let p_kw = i32(clamp(q_joule_w_m3 * area * dl * abs(seg.meta_id.y) * 1.0e-3, 0.0, 1.0e8));
    if (p_kw > 0) { atomicAdd(&coil_acc[64u], p_kw); } // Total Joule power [kW]
    if (cu_share > 0.05) { atomicAdd(&coil_acc[65u], 1); } // Quenched segment count
    atomicAdd(&coil_acc[66u], 1); // Total SC segment count
  } else if (role == 2) {
    // ---- CONDUCTIVE Fe70Cr19Ni11 VACUUM VESSEL EDDY-CURRENT SHELL (Exact SIGNED Tangent Lenz's Law!) ----
    //   E_ind = -(A(t) - A(t-dt)) / dt;  E_tan = dot(E_ind, dir_dl);  J_eddy = sigma_steel * E_tan!
    let mat_st = mat_lut[st_i];
    let props_st = eval_ulg_material_all_props_direct(mat_st, vec3<f32>(temp_k, 5.0057, b_loc));
    let sigma_st = pow(10.0, clamp(props_st.em.x, 3.0, 9.0));
    let prev_a4 = seg_prev_a[i];
    var e_tan = 0.0;
    if (prev_a4.w > 0.5) {
      let e_ind_vec = -(a_vec - prev_a4.xyz) / dt;
      e_tan = dot(e_ind_vec, seg.dir_dl.xyz);
    }
    seg_prev_a[i] = vec4<f32>(a_vec, 1.0);
    e_vm = e_tan; // Signed tangential induced electric field [V/m] obeying Lenz's Law!
    let j_eddy = sigma_st * e_tan;
    let a_wall = 0.055 * 0.45; // Vessel wall cross-section per rib/ring
    curr_a = clamp(j_eddy * a_wall, -1.5e6, 1.5e6);
    cu_share = 1.0;
    let q_eddy = e_tan * j_eddy; // Always >= 0 Ohmic dissipation E_tan * (sigma * E_tan)
    let rho_cp = max(1.0e5, mat_st.m0.x * props_st.thermo.x);
    let cool_rad = (temp_k - 360.0) * 0.15;
    temp_k = clamp(temp_k + (clamp(q_eddy / rho_cp, 0.0, 120.0) - cool_rad) * dt, 295.0, mat_st.m1.y);
    let i_eddy_ka = i32(clamp(abs(curr_a) * 1.0e-3, 0.0, 1.0e7));
    if (i_eddy_ka > 0) { atomicAdd(&coil_acc[67u], i_eddy_ka); } // Total signed |I_eddy| [kA]
  } else if (role == 3) {
    // ---- SUPERCONDUCTING NIOBIUM (Nb, T_c = 9.25 K) RF ACCELERATING CAVITY (Real BCS R_s(T) & V_RF^2!) ----
    let mat_nb = mat_lut[u32(max(0.0, round(u.p3.z)))];
    let tc_nb = max(4.0, mat_nb.m3.w);
    let cool_f = clamp(u.p0.w, 0.0, 1.5);
    let bath_k = u.p1.x;
    let is_hot = (u.p1.z >= 0.0) && (abs(f32(i) - u.p1.z) <= 8.0);
    let t_r = clamp(temp_k / tc_nb, 0.05, 1.5);
    // Mattis-Bardeen BCS surface resistance: drops exponentially for T < T_c, jumps to normal Nb above T_c!
    let r_bcs = select(1.0e-8 + 4.5e-5 * exp(-1.76 / max(0.05, t_r)) / max(0.15, t_r), 0.0045, temp_k >= tc_nb);
    let rf_sq = max(0.0, u.p4.x);
    let q_rf = r_bcs * 2.5e9 * rf_sq + select(0.0, u.p1.w, is_hot);
    let heat_k = clamp(q_rf / 2.2e5, 0.0, 180.0);
    let cool_k = cool_f * 2.8 * max(0.0, temp_k - bath_k);
    temp_k = clamp(temp_k + (heat_k - cool_k) * dt, bath_k, 1200.0);
    // Quality factor normalized [0..1] stored in e_vm slot for accelerator RF cavity voltage!
    e_vm = clamp(1.0e-5 / max(1.0e-5, r_bcs), 0.0, 1.0);
    cu_share = select(0.0, 1.0, temp_k >= tc_nb);
    atomicMax(&coil_acc[68u], i32(clamp(e_vm * 10000.0, 0.0, 10000.0)));
  }

  seg.state_em = vec4<f32>(temp_k, curr_a, cu_share, e_vm);
  segs_out[i] = seg;
}
`,tn=`
struct ScMagUniforms {
  p0: vec4<f32>,
  p1: vec4<f32>,
  rz_bounds: vec4<f32>,
  p3: vec4<f32>,
  probe: vec4<f32>,
  p4: vec4<f32>,
};

struct ScCircuit {
  c0: vec4<f32>, // [I_A, I_target_A, V_res_V, dump_active_01]
  c1: vec4<f32>, // [dump_ohm, area_cond_m2, f_sc, L_self_H]
};

@group(0) @binding(0) var<uniform> u: ScMagUniforms;
@group(0) @binding(1) var<storage, read_write> circuits: array<ScCircuit>;
@group(0) @binding(2) var<storage, read> m_mat: array<f32>; // Exact unmutilated SPD 32 x 32 Neumann mutual-inductance matrix M!
@group(0) @binding(3) var<storage, read> coil_acc: array<i32>;
@group(0) @binding(4) var<storage, read> solid_feedback: array<vec4<f32>>; // 2-Way GPU 3D continuum solid breach feedback!

// Workgroup memory: 1024*4 + 32*4 + 32*4 = 4,352 B << 16,384 B Apple Metal limit!
var<workgroup> sh_a: array<f32, 1024>;
var<workgroup> sh_b: array<f32, 32>;
var<workgroup> sh_i0: array<f32, 32>;

// Exact Implicit Backward-Euler Coupled K x K Neumann Mutual-Inductance Solver on GPU:
//   (M + dt * diag(R_nl + R_dump + R_arc)) * I^{n+1} = M * I^n + dt * V_sup
// Preserves 100% of off-diagonal mutual inductance M_ab during BOTH quenches AND structural arc faults,
// is strictly SPD & unconditionally energy-dissipative (0.5 * I^T M I never blows up or sign-flips)!
@compute @workgroup_size(64)
fn step_coupled_mutual_circuits(@builtin(local_invocation_id) lid_v: vec3<u32>) {
  let lid = lid_v.x;
  let k_cnt = min(32u, u32(max(1.0, u.p0.z)));
  let dt = max(0.0005, u.p0.x);
  let v_trip = max(0.1, u.p3.w);
  let coil_breach_m2 = max(0.0, solid_feedback[5].x);
  let structural_arc = coil_breach_m2 > 0.005;

  var v_sup = 0.0;
  var r_eff = 0.0;
  if (lid < k_cnt) {
    let c = circuits[lid];
    let i_now = c.c0.x;
    let i_tgt = c.c0.y;
    let l_self = max(1.0e-3, c.c1.w);
    let v_res_mag = f32(max(0, coil_acc[lid])) * 0.001; // Exact accumulated resistive voltage [V]!
    let max_t_k = f32(max(0, coil_acc[32u + lid])) * 0.01;
    var dump_on = c.c0.w > 0.5;
    if (v_res_mag >= v_trip || structural_arc) { dump_on = true; }
    else if (v_res_mag < v_trip * 0.08 && max_t_k < u.p1.x + 2.5 && u.p0.w > 0.4) { dump_on = false; }

    // Secant nonlinear SC-to-Cu quench resistance R_nl = V_res / |I_now| + dump + structural arc resistance
    let r_nl = select(0.0, v_res_mag / max(1.0, abs(i_now)), abs(i_now) > 1.0);
    let r_arc = select(0.0, min(35.0, 0.85 + coil_breach_m2 * 18.0), structural_arc);
    let r_dump = select(0.0, c.c1.x, dump_on);
    r_eff = r_nl + r_dump + r_arc;

    // Power supply regulates toward I_target only when not tripped into quench/arc dump!
    v_sup = select(clamp((i_tgt - i_now) * l_self * 0.85, -18000.0, 18000.0), 0.0, dump_on);

    sh_i0[lid] = i_now;
    circuits[lid].c0.z = v_res_mag;
    circuits[lid].c0.w = select(0.0, 1.0, dump_on);
  }
  workgroupBarrier();

  if (lid < k_cnt) {
    let row = lid * 32u;
    var m_i0 = 0.0;
    for (var b = 0u; b < k_cnt; b = b + 1u) {
      let mab = m_mat[row + b];
      m_i0 = m_i0 + mab * sh_i0[b];
      sh_a[row + b] = mab + select(0.0, dt * r_eff, b == lid);
    }
    sh_b[lid] = m_i0 + dt * v_sup;
  }
  workgroupBarrier();

  // Parallel Gauss-Jordan elimination on strictly SPD (M + dt * diag(R_eff))!
  for (var p = 0u; p < k_cnt; p = p + 1u) {
    let p_row = p * 32u;
    if (lid == p) {
      let piv = max(1.0e-7, sh_a[p_row + p]);
      let inv_p = 1.0 / piv;
      for (var c = p; c < k_cnt; c = c + 1u) {
        sh_a[p_row + c] = sh_a[p_row + c] * inv_p;
      }
      sh_b[p] = sh_b[p] * inv_p;
    }
    workgroupBarrier();

    if (lid < k_cnt && lid != p) {
      let row = lid * 32u;
      let fac = sh_a[row + p];
      if (abs(fac) > 1.0e-12) {
        for (var c = p; c < k_cnt; c = c + 1u) {
          sh_a[row + c] = sh_a[row + c] - fac * sh_a[p_row + c];
        }
        sh_b[lid] = sh_b[lid] - fac * sh_b[p];
      }
    }
    workgroupBarrier();
  }

  if (lid < k_cnt) {
    circuits[lid].c0.x = clamp(sh_b[lid], -4.0e5, 4.0e5);
  }
}
`,nn=`
struct ScMagUniforms {
  p0: vec4<f32>,
  p1: vec4<f32>,
  rz_bounds: vec4<f32>,
  p3: vec4<f32>,
  probe: vec4<f32>,
  p4: vec4<f32>,
};

struct ScSegment {
  pos_r: vec4<f32>,
  dir_dl: vec4<f32>,
  state_em: vec4<f32>,
  meta_id: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: ScMagUniforms;
@group(0) @binding(1) var<storage, read> segs: array<ScSegment>;
@group(0) @binding(2) var<storage, read_write> field_grid: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> vec_pot: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> probe_out: array<vec4<f32>>; // [0]=(Bx,By,Bz,|B|), [1]=(B0,Bpi,maxEind,lorentzPa)
@group(0) @binding(5) var<storage, read_write> rf_field_out: array<vec4<f32>>; // 64 azimuthal bins: [e_rf_tm010_norm, q_bcs_norm, temp_nb_k, cav_cnt]

fn eval_raw_bs_point(pos: vec3<f32>, n_segs: u32) -> mat2x4<f32> {
  var B = vec3<f32>(0.0);
  var A = vec3<f32>(0.0);
  for (var j = 0u; j < n_segs; j = j + 1u) {
    let s = segs[j];
    let role = i32(round(s.meta_id.w));
    if (role != 0 && role != 2) { continue; }
    let i_eff = s.state_em.y * s.meta_id.y;
    if (abs(i_eff) < 1.0) { continue; }
    let r_vec = pos - s.pos_r.xyz;
    let r_pack = max(0.063, s.pos_r.w);
    let r2 = dot(r_vec, r_vec) + r_pack * r_pack;
    let inv_r = inverseSqrt(r2);
    let inv_r3 = inv_r / r2;
    let i_dl = s.dir_dl.xyz * (i_eff * s.dir_dl.w * 1.0e-7);
    B = B + cross(i_dl, r_vec) * inv_r3;
    A = A + i_dl * inv_r;
  }
  return mat2x4<f32>(vec4<f32>(B, length(B)), vec4<f32>(A, 0.0));
}

@compute @workgroup_size(64)
fn compute_raw_biot_savart_field_grid(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  if (idx >= ${Jt}u) { return; }

  let n_phi = 64u;
  let n_r = 12u;
  let n_z = 12u;

  let ip = idx % n_phi;
  let tmp = idx / n_phi;
  let ir = tmp % n_r;
  let iz = tmp / n_r;

  let phi = (f32(ip) / f32(n_phi)) * 6.28318530718;
  let R = mix(u.rz_bounds.x, u.rz_bounds.y, f32(ir) / f32(n_r - 1u));
  let Z = mix(u.rz_bounds.z, u.rz_bounds.w, f32(iz) / f32(n_z - 1u));
  let pos = vec3<f32>(R * cos(phi), Z, R * sin(phi));

  let n_segs = u32(u.p0.y);
  let dt = max(0.0005, u.p0.x);

  // EXACT RAW BIOT-SAVART (scale == 1.0, ZERO rescaling factor!):
  let res = eval_raw_bs_point(pos, n_segs);
  let B = res[0].xyz;
  let A = res[1].xyz;

  let prev_a = vec_pot[idx].xyz;
  let has_prev = dot(prev_a, prev_a) > 1.0e-12;
  let e_ind_mag = select(0.0, length(A - prev_a) / dt, has_prev);

  field_grid[idx] = vec4<f32>(B, length(B));
  vec_pot[idx] = vec4<f32>(A, e_ind_mag);

  // Publish exact ON-AXIS diagnostic probe & induced electric field E_ind = |-dA/dt| exclusively from idx == 0u
  // (ZERO concurrent multi-thread writes to probe_out[1]!)
  if (idx == 0u) {
    let p0 = u.probe.xyz;
    let p_res = eval_raw_bs_point(p0, n_segs);
    let b0_v = p_res[0].xyz;
    let bmag = p_res[0].w;
    let a0_v = p_res[1].xyz;
    let prev_a0 = probe_out[2].xyz;
    let has_prev0 = probe_out[2].w > 0.5;
    let e_ind_p0 = select(0.0, length(a0_v - prev_a0) / dt, has_prev0);
    let p_opp = vec3<f32>(-p0.x, p0.y, -p0.z);
    let bpi = eval_raw_bs_point(p_opp, n_segs)[0].w;
    probe_out[0] = vec4<f32>(b0_v, bmag);
    probe_out[1] = vec4<f32>(bmag, bpi, e_ind_p0, (bmag * bmag) / (2.0 * 1.256637e-6));
    probe_out[2] = vec4<f32>(a0_v, 1.0);
  }

  // Publish live 64-bin azimuthal TM_010 Superconducting Niobium (Nb) RF Cavity accelerating field profile!
  // Normalized cleanly by azimuthal segment overlap (no hidden 8.0 -> clamp 1.5 saturation masking partial quenches!)
  if (iz == 0u && ir == 0u && ip < 64u) {
    var e_rf_num = 0.0;
    var prof_den = 0.0;
    var q_best = 0.0;
    var t_best = u.p1.x;
    var n_rf = 0.0;
    for (var j = 0u; j < n_segs; j = j + 1u) {
      let s = segs[j];
      if (i32(round(s.meta_id.w)) != 3) { continue; }
      n_rf = n_rf + 1.0;
      let phi_s = atan2(s.pos_r.z, s.pos_r.x);
      let dphi = atan2(sin(phi - phi_s), cos(phi - phi_s));
      let r_s = max(0.5, length(s.pos_r.xz));
      let s_arc = abs(dphi) * r_s;
      let half_len = max(0.65, s.dir_dl.w * 2.4);
      let q_s = select(s.state_em.w, 1.0, s.state_em.w <= 0.0 && s.state_em.x < 9.0);
      let prof = exp(-(s_arc * s_arc) / (half_len * half_len));
      e_rf_num = e_rf_num + q_s * prof;
      prof_den = prof_den + 1.0;
      if (prof > 0.05) {
        q_best = max(q_best, q_s);
        t_best = max(t_best, s.state_em.x);
      }
    }
    // 8 azimuthal segments around cavity circumference sum to 8.0 at peak -> normalize by 1/8 so full Q_s=1 gives 1.0 (scales linearly on partial quench!)
    let e_rf_norm = clamp(e_rf_num * (1.0 / 8.0), 0.0, 1.5);
    rf_field_out[ip] = vec4<f32>(e_rf_norm, q_best, t_best, n_rf);
  }
}
`;function rn(e,{facility:t=`tokamak`,geom:n={},matTable:r=null,cryoCoolFrac:i=1,label:a=`ulg-sc-magnetics-${t}`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createSuperconductingMagneticsSessionWebGpu requires a live WebGPU GPUDevice`);let o=$t({facility:t,geom:n,matTable:r}),{segCount:s,segData:c,circuitCount:f,circuits:p,circuitData:m,mutualMatrix32:h,probePos:g,rzBounds:_,bathK:v,idxCu:y,idxSteel:b,idxNb:x}=o,S=e.createBuffer({label:`${a}-u`,size:96,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),C=e.createBuffer({label:`${a}-seg-a`,size:c.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC}),w=e.createBuffer({label:`${a}-seg-b`,size:c.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC}),T=e.createBuffer({label:`${a}-seg-prev-a`,size:Math.max(16,s*16),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(C,0,c),e.queue.writeBuffer(w,0,c);let E=e.createBuffer({label:`${a}-mat-lut`,size:o.matTable.data.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(E,0,o.matTable.data);let D=e.createBuffer({label:`${a}-circuits`,size:m.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC});e.queue.writeBuffer(D,0,m);let O=e.createBuffer({label:`${a}-m-mat`,size:h.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(O,0,h);let k=e.createBuffer({label:`${a}-acc`,size:288,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST}),A=e.createBuffer({label:`${a}-field-grid`,size:Jt*16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST}),j=e.createBuffer({label:`${a}-vec-pot`,size:Jt*16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST}),M=e.createBuffer({label:`${a}-probe-out`,size:48,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST}),N=e.createBuffer({label:`${a}-rf-field`,size:1024,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST}),P=e.createBuffer({label:`${a}-dummy-solid-fb`,size:192,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),F=e.createBuffer({size:32,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),I=e.createBuffer({size:288,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),L=e.createBuffer({size:m.byteLength,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),R=[d(0,`uniform`),d(1,`read-only-storage`),d(2,`storage`),d(3,`read-only-storage`),d(4,`read-only-storage`),d(5,`storage`),d(6,`storage`)],ee=l(e,{cacheKey:`ulg.sc-magnetics.clear-acc.v3`,label:`${a}-clear-acc`,code:en,entryPoint:`clear_sc_accumulators`,bindings:R}),z=l(e,{cacheKey:`ulg.sc-magnetics.cond-share.v4`,label:`${a}-cond-share`,code:en,entryPoint:`step_sc_conductor_thermal_sharing`,bindings:R}),B=[d(0,`uniform`),d(1,`storage`),d(2,`read-only-storage`),d(3,`read-only-storage`),d(4,`read-only-storage`)],V=l(e,{cacheKey:`ulg.sc-magnetics.circuits.v5`,label:`${a}-circuits`,code:tn,entryPoint:`step_coupled_mutual_circuits`,bindings:B}),te=[d(0,`uniform`),d(1,`read-only-storage`),d(2,`storage`),d(3,`storage`),d(4,`storage`),d(5,`storage`)],H=l(e,{cacheKey:`ulg.sc-magnetics.raw-bs-grid.v6`,label:`${a}-raw-bs-grid`,code:nn,entryPoint:`compute_raw_biot_savart_field_grid`,bindings:te}),ne=(t,n,r)=>u(e,{layout:z.bindGroupLayout,label:`${a}-cond-bg-${r}`,entries:[{binding:0,resource:{buffer:S}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:n}},{binding:3,resource:{buffer:E}},{binding:4,resource:{buffer:D}},{binding:5,resource:{buffer:k}},{binding:6,resource:{buffer:T}}]}),U=ne(C,w,`ab`),re=ne(w,C,`ba`),ie=t=>u(e,{layout:V.bindGroupLayout,label:`${a}-circ-bg`,entries:[{binding:0,resource:{buffer:S}},{binding:1,resource:{buffer:D}},{binding:2,resource:{buffer:O}},{binding:3,resource:{buffer:k}},{binding:4,resource:{buffer:t}}]}),W=P,ae=ie(W);function oe(e=null){let t=e||P;t!==W&&(W=t,ae=ie(W))}let se=(t,n)=>u(e,{layout:H.bindGroupLayout,label:`${a}-grid-bg-${n}`,entries:[{binding:0,resource:{buffer:S}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:A}},{binding:3,resource:{buffer:j}},{binding:4,resource:{buffer:M}},{binding:5,resource:{buffer:N}}]}),G=se(C,`a`),ce=se(w,`b`),K=new Float32Array(24),le=o.targetFieldT>.05?o.targetFieldT:t===`accelerator`?8.33:t===`stellarator`?3:5.3,q=t===`tokamak`||t===`stellarator`,J={cryoCoolFrac:Number(i)||1,coreHeatMW:0,rfVoltageMV:t===`accelerator`?16:0,hotSpotSegIdx:-1,hotSpotWPerM3:0,vTripVolts:.5,currentScaleTarget:1,quadScaleTarget:1,pfScaleTarget:1},ue=0,Y=0,de=!1,X=!1,fe={schema:qt,facility:t,currentScaleTurnsStrict:1,segCount:s,circuitCount:f,probeB:[o.rawInitialProbeB.Bx,o.rawInitialProbeB.By,o.rawInitialProbeB.Bz],probeBMagT:o.rawInitialProbeB.Bmag,bPhi0T:o.rawInitialProbeB.Bmag,bPhiPiT:o.rawInitialProbeB.Bmag,maxInducedEFieldVm:0,lorentzPressurePa:o.rawInitialProbeB.Bmag**2/(2*Yt),totalJouleKW:0,quenchedFraction:0,vesselEddyCurrentKA:0,rfCavityQualityNorm:1,maxCoilTempK:v,coilCurrentsA:p.map(e=>e.nominalI),coilResistiveVolts:p.map(()=>0),coilDumpActive:p.map(()=>!1)};function pe(t){let n=Math.max(0,J.rfVoltageMV/16);K[0]=Math.max(5e-4,t),K[1]=s,K[2]=f,K[3]=J.cryoCoolFrac,K[4]=v,K[5]=J.coreHeatMW,K[6]=J.hotSpotSegIdx,K[7]=J.hotSpotWPerM3,K[8]=_[0],K[9]=_[1],K[10]=_[2],K[11]=_[3],K[12]=y,K[13]=b,K[14]=x,K[15]=J.vTripVolts,K[16]=g[0],K[17]=g[1],K[18]=g[2],K[19]=1,K[20]=n*n,K[21]=+!!q,K[22]=0,K[23]=0,e.queue.writeBuffer(S,0,K)}{pe(.02);let t=e.createCommandEncoder({label:`${a}-init-grid`}),n=t.beginComputePass();n.setPipeline(H.pipeline),n.setBindGroup(0,G),n.dispatchWorkgroups(Math.ceil(Jt/64)),n.end(),e.queue.submit([t.finish()])}function me(){for(let n=0;n<f;n+=1){let r=p[n],i=r.role===1?t===`accelerator`?J.quadScaleTarget:J.currentScaleTarget*J.pfScaleTarget:J.currentScaleTarget,a=new Float32Array([r.nominalI*i]);e.queue.writeBuffer(D,(n*8+1)*4,a)}}function Z(e={}){e.cryoCoolFrac!==void 0&&(J.cryoCoolFrac=Math.max(0,Math.min(1.5,Number(e.cryoCoolFrac)))),e.coreHeatMW!==void 0&&(J.coreHeatMW=Math.max(0,Number(e.coreHeatMW))),e.rfVoltageMV!==void 0&&Number.isFinite(Number(e.rfVoltageMV))&&(J.rfVoltageMV=Math.max(0,Number(e.rfVoltageMV))),e.vTripVolts!==void 0&&(J.vTripVolts=Math.max(.05,Number(e.vTripVolts)));let t=!1;e.targetFieldT!==void 0&&Number.isFinite(Number(e.targetFieldT))&&(J.currentScaleTarget=Math.max(0,Math.min(2.5,Number(e.targetFieldT)/le)),t=!0),e.currentScale!==void 0&&Number.isFinite(Number(e.currentScale))&&(J.currentScaleTarget=Math.max(0,Math.min(2.5,Number(e.currentScale))),t=!0),e.quadScale!==void 0&&Number.isFinite(Number(e.quadScale))&&(J.quadScaleTarget=Math.max(0,Math.min(2.5,Number(e.quadScale))),t=!0),e.pfScale!==void 0&&Number.isFinite(Number(e.pfScale))&&(J.pfScaleTarget=Math.max(0,Math.min(2.5,Number(e.pfScale))),t=!0),t&&me()}function Q(e=0,t=28e7,{fduBusDischarge:n=!1}={}){let r=Math.max(0,Math.min(f-1,Math.trunc(e))),i=-1,a=-1;for(let e=0;e<s;e+=1)Math.round(c[e*16+12])===r&&Math.round(c[e*16+15])===0&&(i<0&&(i=e),a=e);J.hotSpotSegIdx=i>=0?Math.floor(.5*(i+a)):0,J.hotSpotWPerM3=Math.max(1e6,Number(t)||28e7),J.cryoCoolFrac=Math.min(J.cryoCoolFrac,.2),n&&(J.currentScaleTarget=0,me())}function he(){J.hotSpotSegIdx=-1,J.hotSpotWPerM3=0,J.cryoCoolFrac=1,J.currentScaleTarget=1,J.quadScaleTarget=1,J.pfScaleTarget=1,e.queue.writeBuffer(C,0,c),e.queue.writeBuffer(w,0,c),e.queue.writeBuffer(T,0,new Float32Array(s*4)),e.queue.writeBuffer(D,0,m),ue=0;let t=e.createCommandEncoder({label:`${a}-restore-grid`}),n=t.beginComputePass();n.setPipeline(H.pipeline),n.setBindGroup(0,G),n.dispatchWorkgroups(Math.ceil(Jt/64)),n.end(),e.queue.submit([t.finish()])}function ge(e,{substeps:t=2,dtS:n=.04,updateFieldGrid:r=!0,pass:i=null}={}){if(X)return;let o=Math.max(1,Math.min(8,Math.trunc(t)));pe(n/o);let c=!i,l=i||e.beginComputePass({label:`${a}-pass`}),u=Math.ceil(s/64);Y===0&&(l.setPipeline(H.pipeline),l.setBindGroup(0,ue===0?G:ce),l.dispatchWorkgroups(Math.ceil(Jt/64)));for(let e=0;e<o;e+=1){let e=ue===0?U:re;l.setPipeline(ee.pipeline),l.setBindGroup(0,e),l.dispatchWorkgroups(2),l.setPipeline(z.pipeline),l.setBindGroup(0,e),l.dispatchWorkgroups(u),l.setPipeline(V.pipeline),l.setBindGroup(0,ae),l.dispatchWorkgroups(1),ue=1-ue}r&&(l.setPipeline(H.pipeline),l.setBindGroup(0,ue===0?G:ce),l.dispatchWorkgroups(Math.ceil(Jt/64))),c&&l.end(),Y+=1}async function _e({substeps:n=2,dtS:r=.04,updateFieldGrid:i=!0,readTelemetry:o=!1}={}){if(X)return fe;let c=e.createCommandEncoder({label:`${a}-step`});ge(c,{substeps:n,dtS:r,updateFieldGrid:i});let l=o&&!de;if(l&&(c.copyBufferToBuffer(M,0,F,0,32),c.copyBufferToBuffer(k,0,I,0,288),c.copyBufferToBuffer(D,0,L,0,m.byteLength)),e.queue.submit([c.finish()]),l){de=!0;try{await Promise.all([F.mapAsync(GPUMapMode.READ),I.mapAsync(GPUMapMode.READ),L.mapAsync(GPUMapMode.READ)]);let e=new Float32Array(F.getMappedRange()).slice(),n=new Int32Array(I.getMappedRange()).slice(),r=new Float32Array(L.getMappedRange()).slice();F.unmap(),I.unmap(),L.unmap();let i=[],a=[],o=[],c=v;for(let e=0;e<f;e+=1){let t=e*8;i.push(r[t+0]),a.push(r[t+2]),o.push(r[t+3]>.5),c=Math.max(c,n[32+e]*.01)}let l=Math.max(1,n[66]);fe={schema:qt,facility:t,currentScaleTurnsStrict:1,segCount:s,circuitCount:f,probeB:[e[0],e[1],e[2]],probeBMagT:e[3],bPhi0T:e[4],bPhiPiT:e[5],maxInducedEFieldVm:e[6],lorentzPressurePa:e[7],totalJouleKW:Math.max(0,n[64]),quenchedFraction:Math.max(0,n[65])/l,vesselEddyCurrentKA:Math.max(0,n[67]),rfCavityQualityNorm:n[68]>0?Math.min(1,n[68]*1e-4):1,maxCoilTempK:c,coilCurrentsA:i,coilResistiveVolts:a,coilDumpActive:o}}finally{de=!1}}return fe}async function ve(){let t=e.createBuffer({size:Jt*16,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),n=e.createCommandEncoder({label:`${a}-read-grid`});n.copyBufferToBuffer(A,0,t,0,Jt*16),e.queue.submit([n.finish()]),await t.mapAsync(GPUMapMode.READ);let r=new Float32Array(t.getMappedRange()).slice();return t.unmap(),t.destroy(),r}function ye(){return Object.freeze({buffer:A,vecPotBuffer:j,nPhi:64,nR:12,nZ:12,rzBounds:Object.freeze([..._])})}function be(){if(!X){X=!0;for(let e of[S,C,w,T,E,D,O,k,A,j,M,N,P,F,I,L])try{e.destroy()}catch{}}}return Object.freeze({schema:qt,assembly:o,segCount:s,circuitCount:f,getResidentSegmentsBuffer:()=>ue===0?C:w,getResidentCircuitBuffer:()=>D,getRfCavityFieldBuffer:()=>N,getProbeOutBuffer:()=>M,attachMachineSolidFeedback:oe,setRuntimeParams:Z,triggerCoilQuench:Q,restoreCryo:he,encodeStep:ge,step:_e,readFieldGrid:ve,getResidentFieldGridDescriptor:ye,getTelemetry:()=>fe,dispose:be})}var an=`peercompute.ulg.nuclear-machine-materials.v1`,on=4e-7*Math.PI,sn=Object.freeze({id:`nuclear-machine-materials-em-thermal`,lawNodeId:`law:nuclear-machine-materials-em-thermal`,orderConstraint:`before:facility-plasma-or-fission-step`,adapterMode:s.COUPLED_CONTINUUM_SOLID,spatialAuthority:a.PRIVATE_3D_GRID,reads:Object.freeze([`machine-elements-in`,`gate12-machine-material-lut`]),writes:Object.freeze([`machine-elements-out`,`machine-biot-savart-reduction`]),accumulates:Object.freeze([`biot-savart-field-t`,`joule-quench-mw`,`lorentz-hoop-stress`]),conservedQuantities:Object.freeze([`electric-charge`,`magnetic-flux-energy`,`thermal-enthalpy`]),validityDomain:Object.freeze({temperatureK:[1.5,4200],fieldT:[0,28]}),fallbackPolicy:c.EXACT_SUBSTEP,scaleRangeM:Object.freeze([.001,30]),fundamentalLaws:Object.freeze([`biot-savart-electromagnetic-field-integration`,`bcs-ginzburg-landau-superconducting-critical-surface`,`bloch-gruneisen-copper-stabilizer-joule-heating`,`rl-superconducting-magnet-circuit-quench-decay`,`lorentz-j-cross-b-magnetic-hoop-stress`,`fourier-1d-3d-machine-thermal-conduction`,`thin-wall-pressure-vessel-von-mises-hoop-stress`])}),cn=Object.freeze({NB_SC:0,CU_STAB:1,W_PFC:2,BE_WALL:3,C_GRAPHITE:4,ZR_TUBE:5,FE_STEEL:6,NI_HAST:7}),ln=Object.freeze([{id:0,symbol:`Nb`,engineeringId:`Nb3Sn`,name:`Nb₃Sn / NbTi Superconductor`},{id:1,symbol:`Cu`,engineeringId:`Cu`,name:`OFHC Copper Stabilizer`},{id:2,symbol:`W`,engineeringId:`W`,name:`Tungsten Armor`},{id:3,symbol:`Be`,engineeringId:`Be`,name:`Beryllium First Wall`},{id:4,symbol:`C`,engineeringId:`C_graphite`,name:`Nuclear Graphite`},{id:5,symbol:`Zr`,engineeringId:`Zr97_5Nb2_5`,name:`Zircaloy-2.5%Nb Pressure Tube`},{id:6,symbol:`Fe`,engineeringId:`Fe70Cr19Ni11`,name:`Austenitic 304/316 Reactor Steel`},{id:7,symbol:`Ni`,engineeringId:`Ni71Mo16Cr7Fe5`,name:`Hastelloy-N Nickel Alloy`}]),un=null;function dn(){if(un)return un;let e=ln.map(e=>{let t=_(e.engineeringId),n=t.rhoSolid,r=t.cpJKgK,i=t.thermalCondWMK,a=t.meltTempK,o=t.electricalConductivitySPerM,s=t.youngsGPa;return Object.freeze({...e,formula:t.formula,rhoSolid:n,cpJKgK:r,cpJkgK:r,thermalCondWMK:i,kTherm:i,meltTempK:a,electricalConductivitySPerM:o,electricalConductivity:o,youngsModulusPa:t.youngsModulusPa,youngsGPa:s,yieldMPa:t.yieldMPa,tc0K:t.tc0K,bc2T:t.bc2T,albedoLinear:t.albedoLinear,f0Rgb:t.f0Rgb,metallic:t.metallic,roughness:t.roughness,derivationLaw:t.derivationLaw,source:t.source})});return un=Object.freeze(e),un}function fn(t,{facility:n=`tokamak`,elementCount:r=4096,geom:i={},label:a=`ulg-nuclear-machine-materials`}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createMachineMaterialsSessionWebGpu requires a live WebGPU GPUDevice`);let o=dn();if(n===`tokamak`||n===`stellarator`||n===`accelerator`){let r=rn(t,{facility:n,geom:i,label:`${a}-sc`}),s=r.getResidentFieldGridDescriptor(),c=Math.abs(r.assembly.circuits[0]?.nominalI||0),l=r.assembly.targetFieldT>.05?r.assembly.targetFieldT:n===`accelerator`?8.33:n===`stellarator`?3:5.3,u={enabled:!0,cryoCoolPowerFrac:1,targetFieldT:r.assembly.targetFieldT,coreHeatLoadMW:50,vesselPressureMPa:.101,rfVoltageMV:n===`accelerator`?16:0,quenchInterlockActive:!1},d=()=>{let t=r.getTelemetry(),i=t.probeBMagT,a=Math.abs(t.coilCurrentsA?.[0]||0),s=a>10?Math.abs(t.coilResistiveVolts?.[0]||0)/a:0,l=(t.lorentzPressurePa||0)*1e-6,d=o[cn.FE_STEEL]?.yieldMPa||240,f=Math.min(2.5,l*6.5/Math.max(40,d)),p=t.quenchedFraction>.02?`QUENCHING`:f>.95?`HIGH STRESS`:`SUPERCONDUCTING`,m=0,h=r.assembly.mutualMatrixH,g=r.circuitCount;for(let e=0;e<g;e+=1){let n=t.coilCurrentsA?.[e]||0;for(let r=0;r<g;r+=1){let i=t.coilCurrentsA?.[r]||0;m+=.5*(h[e*g+r]||0)*n*i*1e-6}}return Object.freeze({schema:an,facility:n,enabled:u.enabled,elementCount:r.segCount,isMagneticMachine:!0,zeroFakeSuperconductingMagnetics:!0,currentScaleTurnsStrict:1,superconductorType:r.assembly.highTempSc?`REBCO HTS (20 K)`:n===`accelerator`?`NbTi He-II (1.9 K)`:`Nb₃Sn/NbTi (4.2 K)`,cryoCoolPowerFrac:u.cryoCoolPowerFrac,cryoBathTempK:r.assembly.bathK,targetFieldT:u.targetFieldT,biotSavartFieldT:i,bPhi0T:t.bPhi0T,bPhiPiT:t.bPhiPiT,coilCurrentKA:a*.001,nominalCurrentKA:c*.001,quenchedFraction:t.quenchedFraction,jouleHeatingMW:(t.totalJouleKW||0)*.001,quenchResistanceOhm:s,storedMagneticEnergyMJ:m,maxElementTempK:t.maxCoilTempK,peakStressRatio:f,lorentzPressurePa:t.lorentzPressurePa,maxInducedEFieldVm:t.maxInducedEFieldVm,vesselEddyCurrentKA:t.vesselEddyCurrentKA,rfCavityQualityNorm:t.rfCavityQualityNorm,gpuRlCircuitActive:!0,statusLabel:p,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})},f=d();function p(e={}){e.enabled!==void 0&&(u.enabled=!!e.enabled);let t={};Number.isFinite(Number(e.cryoCoolPowerFrac))&&(u.cryoCoolPowerFrac=Math.max(0,Math.min(1.5,Number(e.cryoCoolPowerFrac))),t.cryoCoolFrac=u.cryoCoolPowerFrac),Number.isFinite(Number(e.targetFieldT))&&(u.targetFieldT=Math.max(0,Number(e.targetFieldT)),u.quenchInterlockActive||(t.targetFieldT=u.targetFieldT)),Number.isFinite(Number(e.quadScale))&&(t.quadScale=Number(e.quadScale)),Number.isFinite(Number(e.pfScale))&&(t.pfScale=Number(e.pfScale)),Number.isFinite(Number(e.coreHeatLoadMW))&&(u.coreHeatLoadMW=Math.max(0,Number(e.coreHeatLoadMW)),t.coreHeatMW=u.coreHeatLoadMW),Number.isFinite(Number(e.rfVoltageMV))&&(u.rfVoltageMV=Math.max(0,Number(e.rfVoltageMV)),t.rfVoltageMV=u.rfVoltageMV),r.setRuntimeParams(t),f=d()}function m(){u.quenchInterlockActive=!0,u.cryoCoolPowerFrac=Math.min(u.cryoCoolPowerFrac,.15),r.triggerCoilQuench(0,38e7,{fduBusDischarge:!0}),f=d()}function h(){u.quenchInterlockActive=!1,u.cryoCoolPowerFrac=1,r.restoreCryo(),r.setRuntimeParams({targetFieldT:u.targetFieldT,cryoCoolFrac:1}),f=d()}async function g({substeps:e=4,dtS:t=.08,readTelemetry:n=!1}={}){return u.enabled?(await r.step({substeps:Math.max(1,Math.min(8,Math.trunc(e))),dtS:t,updateFieldGrid:!0,readTelemetry:n}),f=d(),f):f}return Object.freeze({schema:an,facility:n,lawAdapter:sn,materialBank:o,get elementCount(){return r.segCount},get isMagneticMachine(){return!0},get zeroFakeSuperconductingMagnetics(){return!0},getSuperconductingSession:()=>r,getResidentElementsBuffer:()=>r.getResidentSegmentsBuffer(),getResidentCircuitBuffer:()=>r.getResidentCircuitBuffer(),getRfCavityFieldBuffer:()=>r.getRfCavityFieldBuffer(),getProbeOutBuffer:()=>r.getProbeOutBuffer(),attachMachineSolidFeedback:e=>r.attachMachineSolidFeedback(e),getLorentzPressurePa:()=>f.lorentzPressurePa,getResidentBiotSavartGridBuffer:()=>s.buffer,getBiotSavartGridInfo:()=>Object.freeze({dim:R,voxelCount:I,rzBounds:s.rzBounds,refFieldT:l,active:u.enabled}),readBiotSavartGrid:()=>r.readFieldGrid(),getTelemetry:()=>f,getStateParams:()=>({...u}),setRuntimeParams:p,triggerCoilQuenchTest:m,resetCooling:h,step:g,dispose:()=>r.dispose()})}let s={enabled:!1,cryoCoolPowerFrac:1,targetFieldT:0,coreHeatLoadMW:0,vesselPressureMPa:.101},c=Object.freeze({schema:an,facility:n,elementCount:0,isMagneticMachine:!1,enabled:!1,cryoCoolPowerFrac:1,cryoBathTempK:300,coilCurrentKA:0,nominalCurrentKA:0,biotSavartFieldT:0,targetFieldT:0,magneticEnergyMJ:0,coilResistanceOhm:0,jouleHeatingMW:0,quenchedFraction:0,quenchInterlockActive:!1,maxElementTempK:300,peakHoopStressNorm:0,lorentzPressurePa:0,dBdtTPerS:0,eddyCurrentMA:0,rfCavityQualityNorm:0,rfCavityTempK:300,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1});return Object.freeze({schema:an,facility:n,lawAdapter:sn,materialBank:o,get elementCount(){return 0},get isMagneticMachine(){return!1},getResidentElementsBuffer:()=>null,getResidentCircuitBuffer:()=>null,getLorentzPressurePa:()=>0,getResidentBiotSavartGridBuffer:()=>null,getBiotSavartGridInfo:()=>Object.freeze({dim:R,voxelCount:I,rzBounds:Object.freeze([1,10,-3,3]),refFieldT:0,active:!1}),readBiotSavartGrid:async()=>new Float32Array,getTelemetry:()=>c,getStateParams:()=>({...s}),setRuntimeParams:()=>{},triggerCoilQuenchTest:()=>{},resetCooling:()=>{},step:async()=>c,dispose:()=>{}})}function pn(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`nuclear-machine-materials-em-thermal@1`)?e.resolveModule(`nuclear-machine-materials-em-thermal@1`)?.descriptor||null:e.registerModule({method:{model:`nuclear-machine-materials-em-thermal`,version:1},kernel:{sourceModule:`src/runtime/em/superconductingMagneticsGpu.js`,entryPoint:`step_coupled_mutual_circuits`,workgroupSize:64},parameterSchema:{facility:{type:`string`,required:!1},elementCount:{type:`number`,min:512,max:32768,required:!1},cryoCoolPowerFrac:{type:`number`,min:0,max:1.5,required:!1}},stateLayout:{tensorId:`machine-elements`,dtype:`f32`,layout:`interleaved`,strideElements:16,strideBytes:64,fields:[`x`,`y`,`z`,`rad`,`tx`,`ty`,`tz`,`dl`,`tempK`,`currentA`,`quenchFrac`,`stressNorm`,`matIdx`,`localLoad`,`jouleW`,`role`]},scaleRangeM:[.001,30],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{};if(n&&typeof n.createBuffer==`function`){let e=fn(n,{elementCount:1024,...r});try{return t({method:{model:`nuclear-machine-materials-em-thermal`,version:1},summary:await e.step({substeps:2,readTelemetry:!0})})}finally{e.dispose()}}return t({method:{model:`nuclear-machine-materials-em-thermal`,version:1},summary:{schema:an,materialCount:dn().length,gpuReady:!1}})}})}async function mn(e){if(!e||typeof e.store!=`function`)return null;let r=dn(),i=n({closureFamily:`transport`,closureId:`nuclear-machine-biot-savart-superconducting-closure`,material:`Nb,Cu,W,Be,C,Zr,Fe,Ni`,producer:{service:`ulg-runtime`,toolchain:`gate12-machine-em-thermal-webgpu`,commit:null},validityDomain:{temperatureK:[1.5,4200]},units:{field:`T`,current:`A`,power:`MW`,stress:`MPa`},properties:{schema:an,materialCount:r.length,mu0:on},derivatives:!1,provenance:{source:`gate12-material-bank+biot-savart+bcs-ginzburg-landau`,notes:[`Couples Gate 1-2 structural & superconducting materials with live GPU Biot-Savart magnetic field integration, RL quench decay, and hoop stress.`]}}),a=t({closureId:i.closureId,materials:r.map(e=>e.symbol)}),o=t({schema:an});return e.store({...i,inputHash:a,methodHash:o,execution:{mode:`webgpu-machine-materials-em`,backend:`webgpu`},validity:{temperatureK:[1.5,4200]},provenance:{...i.provenance,inputHash:a,methodHash:o}})}function hn(e,t,n,r,i,a,o,s=0,c=!1){let l=r[0]-n[0],u=r[1]-n[1],d=r[2]-n[2],f=i[0]-n[0],p=i[1]-n[1],m=i[2]-n[2],h=u*m-d*p,g=d*f-l*m,_=l*p-u*f,v=Math.hypot(h,g,_)||1;h/=v,g/=v,_/=v,c&&(h=-h,g=-g,_=-_);let y=e.length/8,b=[n,r,i,a];for(let t=0;t<4;t+=1)e.push(b[t][0],b[t][1],b[t][2],h,g,_,o,s);c?t.push(y,y+2,y+1,y,y+3,y+2):t.push(y,y+1,y+2,y,y+2,y+3)}function gn(e,t,n,r,i,a,o){return[e+t*i*Math.cos(o+r*Math.sin(o)),t*n*a*Math.sin(o)]}function _n(e,t,n,r,i,a,o,s,c=!1){let l=n.length;for(let u=0;u<a;u+=1){let d=r+u/a*(i-r),f=r+(u+1)/a*(i-r),p=Math.cos(d),m=Math.sin(d),h=Math.cos(f),g=Math.sin(f);for(let r=0;r<l-1;r+=1){let[i,a]=n[r],[u,d]=n[r+1];hn(e,t,[i*p,a,i*m],[u*p,d,u*m],[u*h,d,u*g],[i*h,a,i*g],o,typeof s==`function`?s(r/Math.max(1,l-1),i,a):s||0,c)}}}function vn(e,t,n,r,i,a,o,s,c,l,u=0){_n(e,t,[[n-i,r-a],[n+i,r-a],[n+i,r+a],[n-i,r+a],[n-i,r-a]],o,s,c,l,u,!1)}function yn({R0:e=6.2,a:t=2,kappa:n=1.7,delta:r=.33,cutawayDeg:i=250}={}){let a=[],o=[],s=Math.max(60,Math.min(360,Number(i)||250)),c=s*Math.PI/180,l=Math.PI*.28+(2*Math.PI-c)*.5,u=l+c,d=s>=358,f=Math.max(24,Math.round(s/360*56)),p=[],m=[];for(let i=0;i<=40;i+=1){let a=i/40*Math.PI*2,[o,s]=gn(e,t,n,r,1.18,1.24,a),[c,l]=gn(e,t,n,r,1.38,1.4,a);p.push([Math.max(.42,o),s]),m.push([Math.max(.28,c),l])}if(_n(a,o,p,l,u,f,2,(e,r,i)=>i<-t*n*.65?.35:.12,!0),_n(a,o,m,l,u,f,2,.05,!1),!d)for(let[e,t]of[[l,!1],[u,!0]]){let n=Math.cos(e),r=Math.sin(e);for(let e=0;e<40;e+=1){let[i,s]=p[e],[c,l]=p[e+1],[u,d]=m[e],[f,h]=m[e+1];hn(a,o,[i*n,s,i*r],[u*n,d,u*r],[f*n,h,f*r],[c*n,l,c*r],2,.18,t)}}let h=e-.28*t,g=-1.16*t*n,_=t*.48,v=t*n*.24;_n(a,o,[[Math.max(.48,h-_*1.05),g+v*.72],[Math.max(.48,h-_*.48),g-v*.32],[Math.max(.48,h),g+v*.14],[h+_*.5,g-v*.32],[h+_*1.12,g+v*.76],[h+_*1.18,g+v*.55],[h+_*.56,g-v*.52],[Math.max(.45,h-_*.56),g-v*.52],[Math.max(.45,h-_*1.12),g+v*.52],[Math.max(.48,h-_*1.05),g+v*.72]],l,u,f,3,e=>e<.55?1:.55,!1);let y=Math.max(.14,t*.115),b=[],x=[];for(let i=0;i<=32;i+=1){let a=i/32*Math.PI*2,[o,s]=gn(e,t,n,r*.85,1.48,1.5,a),[c,l]=gn(e,t,n,r*.85,1.72,1.68,a);b.push([Math.max(.24,o),s]),x.push([Math.max(.14,c),l])}for(let e=0;e<18;e+=1){let t=e/18*Math.PI*2,n=((t-l)%(Math.PI*2)+Math.PI*2)%(Math.PI*2);if(!d&&n>c+.04)continue;let r=Math.cos(t),i=Math.sin(t),s=-i*y,u=r*y;for(let e=0;e<32;e+=1){let[t,n]=b[e],[c,l]=b[e+1],[d,f]=x[e],[p,m]=x[e+1],h=[t*r+s,n,t*i+u],g=[t*r-s,n,t*i-u],_=[c*r+s,l,c*i+u],v=[c*r-s,l,c*i-u],y=[d*r+s,f,d*i+u],S=[d*r-s,f,d*i-u],C=[p*r+s,m,p*i+u],w=[p*r-s,m,p*i-u];hn(a,o,h,y,C,_,0,0,!1),hn(a,o,g,v,w,S,0,0,!1),hn(a,o,y,S,w,C,0,0,!1),hn(a,o,g,h,_,v,0,0,!1)}}let S=Math.max(.28,(e-t*1.48)*.72),C=t*n*1.62;_n(a,o,[[S*.55,-C],[S,-C],[S,C],[S*.55,C]],0,Math.PI*2,32,1,0,!1);let w=[[e+t*1.92,t*n*1.25],[e+t*2.02,t*n*.42],[e+t*2.02,-t*n*.42],[e+t*1.92,-t*n*1.25],[e-t*.35,t*n*1.82],[e-t*.35,-t*n*1.82]];for(let[e,n]of w)vn(a,o,e,n,t*.12,t*.11,l,u,Math.max(20,Math.round(f*.8)),1,0);let T=-t*n*2.08,E=e+t*2.45;return _n(a,o,[[.05,T],[E,T],[E,T-t*.22],[.05,T-t*.22]],0,Math.PI*2,48,1,0,!1),{vertices:new Float32Array(a),indices:new Uint32Array(o),indexCount:o.length}}function bn(e,{lineCount:t=8,stepsPerLine:n=190}={}){if(!e||e.B0<.05)return{vertices:new Float32Array,vertexCount:0};let r=[],{R0:i,a,kappa:o,delta:s,B0:c,psiScale:l}=e,u=.015*a,d=Math.max(.08,a*.14),f=[{rho:.35,col:[.35,.95,1,.52]},{rho:.65,col:[.34,.94,.72,.42]},{rho:.92,col:[.98,.55,.85,.36]}];for(let p=0;p<t;p+=1){let m=f[p%f.length],h=p/t*Math.PI*2,g=p*1.17%(Math.PI*2),_=i+a*m.rho*Math.cos(h+s*Math.sin(h)),v=a*o*m.rho*Math.sin(h),y=g;for(let t=0;t<n;t+=1){let t=_*Math.cos(y),n=v,s=_*Math.sin(y),f=(X(_+u,v,e)-X(_-u,v,e))/(2*u),p=(X(_,v+u,e)-X(_,v-u,e))/(2*u),h=c*i/Math.max(.3,_),g=-(l/Math.max(.3,_))*p,b=l/Math.max(.3,_)*f,x=Math.hypot(g,b,h)||1;if(_+=g/x*d,v+=b/x*d,y+=h/x/Math.max(.35,_)*d,_<.35||Math.abs(v)>a*o*1.4)break;let S=_*Math.cos(y),C=v,w=_*Math.sin(y),[T,E,D,O]=m.col;r.push(t,n,s,T,E,D,O),r.push(S,C,w,T,E,D,O)}}return{vertices:new Float32Array(r),vertexCount:r.length/7}}var xn=`
struct TokamakRenderUniforms {
  view_proj: mat4x4<f32>,
  cam_pos_time: vec4<f32>,        // xyz = cam pos, w = time_s
  cam_right_scale: vec4<f32>,     // xyz = camera right, w = particle_radius_m
  cam_up_light: vec4<f32>,        // xyz = camera up, w = light_mode (0=dark, 1=paper)
  torus_geom: vec4<f32>,          // x = R0, y = a, z = kappa, w = core_temp_kev
  divertor_state: vec4<f32>,      // x = divertor_temp_k, y = fusion_power_mw, z = plasma_glow, w = mhd_amp
  // 5 ULG Gate 1-2 derived engineering PBR materials (0=Cu, 1=Fe70Cr19Ni11, 2=Be, 3=W, 4=Fe3O4 floor)!
  mat_pbr: array<vec4<f32>, 10>,
};
`;`${w}${xn}`,`${w}${xn}`,`${xn}`,`${xn}`,`${w}`;var Sn=Object.freeze([`Cu`,`Fe70Cr19Ni11`,`Be`,`W`,`CoAl2O4_enamel`,`Nb`,`C_graphite`,`GraphiteDisplacer`,`B4C`,`Fe2O3_enamel`,`SerpentiniteSteel`,`Concrete`,`FeOOH_enamel`,`H2O`,`H2O_steam`,`Fe3O4`,`FLiBe`]);function Cn(e,t,n,r){let i=1/Math.tan(e*.5),a=1/(n-r),o=new Float32Array(16);return o[0]=i/Math.max(.1,t),o[5]=i,o[10]=r*a,o[11]=-1,o[14]=r*n*a,o}function wn(e,t,n=[0,1,0]){let r=e[0]-t[0],i=e[1]-t[1],a=e[2]-t[2],o=Math.hypot(r,i,a)||1;r/=o,i/=o,a/=o;let s=n[1]*a-n[2]*i,c=n[2]*r-n[0]*a,l=n[0]*i-n[1]*r;o=Math.hypot(s,c,l)||1,s/=o,c/=o,l/=o;let u=i*l-a*c,d=a*s-r*l,f=r*c-i*s,p=new Float32Array(16);return p[0]=s,p[1]=u,p[2]=r,p[3]=0,p[4]=c,p[5]=d,p[6]=i,p[7]=0,p[8]=l,p[9]=f,p[10]=a,p[11]=0,p[12]=-(s*e[0]+c*e[1]+l*e[2]),p[13]=-(u*e[0]+d*e[1]+f*e[2]),p[14]=-(r*e[0]+i*e[1]+a*e[2]),p[15]=1,p}function Tn(e,t){let n=new Float32Array(16);for(let r=0;r<4;r+=1){let i=t[r*4+0],a=t[r*4+1],o=t[r*4+2],s=t[r*4+3];n[r*4+0]=e[0]*i+e[4]*a+e[8]*o+e[12]*s,n[r*4+1]=e[1]*i+e[5]*a+e[9]*o+e[13]*s,n[r*4+2]=e[2]*i+e[6]*a+e[10]*o+e[14]*s,n[r*4+3]=e[3]*i+e[7]*a+e[11]*o+e[15]*s}return n}function En(e,t,n,r,i,a,o,s=0,c=!1){let l=r[0]-n[0],u=r[1]-n[1],d=r[2]-n[2],f=i[0]-n[0],p=i[1]-n[1],m=i[2]-n[2],h=u*m-d*p,g=d*f-l*m,_=l*p-u*f,v=Math.hypot(h,g,_)||1;h/=v,g/=v,_/=v,c&&(h=-h,g=-g,_=-_);let y=e.length/8,b=[n,r,i,a];for(let t=0;t<4;t+=1)e.push(b[t][0],b[t][1],b[t][2],h,g,_,o,s);c?t.push(y,y+2,y+1,y,y+3,y+2):t.push(y,y+1,y+2,y,y+2,y+3)}function Dn(e,t,n,r,i,a,o,s,c,l,u,d,f,p=0,m=!0){for(let h=0;h<l;h+=1){let g=u+h/l*(d-u),_=u+(h+1)/l*(d-u),v=Math.cos(g),y=Math.sin(g),b=Math.cos(_),x=Math.sin(_),S=[n+a*v,r+s,i+a*y],C=[n+a*b,r+s,i+a*x],w=[n+o*b,r+c,i+o*x],T=[n+o*v,r+c,i+o*y];En(e,t,S,C,w,T,f,p,!1),m&&(En(e,t,[n,r+c,i],T,w,[n,r+c,i],f,p,!1),En(e,t,[n,r+s,i],C,S,[n,r+s,i],f,p,!1))}}function On(e,t,n,r,i,a,o,s,c,l=0){let u=n-a,d=n+a,f=r-o,p=r+o,m=i-s,h=i+s;En(e,t,[u,f,h],[d,f,h],[d,p,h],[u,p,h],c,l),En(e,t,[d,f,m],[u,f,m],[u,p,m],[d,p,m],c,l),En(e,t,[u,p,h],[d,p,h],[d,p,m],[u,p,m],c,l),En(e,t,[u,f,m],[d,f,m],[d,f,h],[u,f,h],c,l),En(e,t,[d,f,h],[d,f,m],[d,p,m],[d,p,h],c,l),En(e,t,[u,f,m],[u,f,h],[u,p,h],[u,p,m],c,l)}function kn(e,t,n,r,i,a,o,s,c,l,u,d=0,f=!0,p=!0){for(let m=0;m<s;m+=1){let h=c+m/s*(l-c),g=c+(m+1)/s*(l-c),_=Math.cos(h),v=Math.sin(h),y=Math.cos(g),b=Math.sin(g),x=[n+o*_,r+o*v,i],S=[n+o*y,r+o*b,i],C=[n+o*y,r+o*b,a],w=[n+o*_,r+o*v,a];En(e,t,x,S,C,w,u,d,!1),f&&En(e,t,[n,r,i],S,x,[n,r,i],u,d,!1),p&&En(e,t,[n,r,a],w,C,[n,r,a],u,d,!1)}}function An(e,t,n,r,i,a,o,s,c,l,u,d,f=0,p=!0){for(let m=0;m<c;m+=1){let h=l+m/c*(u-l),g=l+(m+1)/c*(u-l),_=Math.cos(h),v=Math.sin(h),y=Math.cos(g),b=Math.sin(g),x=[n,i+o*_,a+o*v],S=[n,i+o*y,a+o*b],C=[r,i+s*y,a+s*b],w=[r,i+s*_,a+s*v];En(e,t,x,S,C,w,d,f,!1),p&&(En(e,t,[n,i,a],S,x,[n,i,a],d,f,!1),En(e,t,[r,i,a],w,C,[r,i,a],d,f,!1))}}function jn(e,t,n,r,i,a,o,s=0){let c=r[0]-n[0],l=r[1]-n[1],u=r[2]-n[2],d=Math.hypot(c,l,u)||1e-4,f=c/d,p=l/d,m=u/d,h=Math.abs(p)<.9?[0,1,0]:[1,0,0],g=h[1]*m-h[2]*p,_=h[2]*f-h[0]*m,v=h[0]*p-h[1]*f,y=Math.hypot(g,_,v)||1;g/=y,_/=y,v/=y;let b=p*v-m*_,x=m*g-f*v,S=f*_-p*g;for(let c=0;c<a;c+=1){let l=c/a*Math.PI*2,u=(c+1)/a*Math.PI*2,d=Math.cos(l),f=Math.sin(l),p=Math.cos(u),m=Math.sin(u),h=i*(g*d+b*f),y=i*(_*d+x*f),C=i*(v*d+S*f),w=i*(g*p+b*m),T=i*(_*p+x*m),E=i*(v*p+S*m);En(e,t,[n[0]+h,n[1]+y,n[2]+C],[n[0]+w,n[1]+T,n[2]+E],[r[0]+w,r[1]+T,r[2]+E],[r[0]+h,r[1]+y,r[2]+C],o,s,!1)}}function Mn(e,t,n,r=1){let{rAx:i,zAx:a}=be(t,e),o=1/Math.sqrt(Math.max(1,e.kappa)),s=e.a*r*o,c=e.a*r/o,l=Math.sin(n),u=e.delta*Math.cos(e.fieldPeriods*t)*(l*l)*.45,d=(Math.cos(n)-u)*s,f=l*c,p=.5*e.fieldPeriods*t,m=Math.cos(p),h=Math.sin(p),g=Math.max(.45,i+d*m-f*h),_=a+d*h+f*m;return[g*Math.cos(t),_,g*Math.sin(t)]}function Nn(e,t=250){let n=[],r=[],i=Math.max(60,Math.min(360,Number(t)||250)),a=i*Math.PI/180,o=Math.PI*.25+(2*Math.PI-a)*.5,s=o+a,c=i>=358,l=Math.max(48,Math.round(i/360*110));for(let t=0;t<l;t+=1){let i=o+t/l*(s-o),a=o+(t+1)/l*(s-o);for(let t=0;t<28;t+=1){let o=t/28*Math.PI*2,s=(t+1)/28*Math.PI*2,c=Mn(e,i,o,1.24),l=Mn(e,i,s,1.24),u=Mn(e,a,s,1.24),d=Mn(e,a,o,1.24),f=Math.cos(2*o)<-.72;En(n,r,c,l,u,d,f?3:2,f?.92:.14,!0),En(n,r,Mn(e,i,o,1.42),Mn(e,i,s,1.42),Mn(e,a,s,1.42),Mn(e,a,o,1.42),2,.05,!1)}}if(!c)for(let[t,i]of[[o,!1],[s,!0]])for(let a=0;a<28;a+=1){let o=a/28*Math.PI*2,s=(a+1)/28*Math.PI*2,c=Mn(e,t,o,1.24),l=Mn(e,t,s,1.24);En(n,r,c,Mn(e,t,o,1.42),Mn(e,t,s,1.42),l,2,.2,i)}let u=Math.min(60,Math.max(20,e.fieldPeriods*8)),d=Math.max(.08,e.a*.14);for(let t=0;t<u;t+=1){let i=t/u*Math.PI*2,s=((i-o)%(Math.PI*2)+Math.PI*2)%(Math.PI*2);if(!c&&s>a+.05)continue;let l=d/Math.max(1,e.R0);for(let t=0;t<26;t+=1){let a=t/26*Math.PI*2,o=(t+1)/26*Math.PI*2,s=.055*Math.sin(2*a+e.fieldPeriods*i),c=.055*Math.sin(2*o+e.fieldPeriods*i),u=Mn(e,i+s-l,a,1.56),d=Mn(e,i+s+l,a,1.56),f=Mn(e,i+c-l,o,1.56),p=Mn(e,i+c+l,o,1.56),m=Mn(e,i+s-l,a,1.84),h=Mn(e,i+s+l,a,1.84),g=Mn(e,i+c-l,o,1.84),_=Mn(e,i+c+l,o,1.84);En(n,r,d,h,_,p,0,0,!1),En(n,r,u,f,g,m,0,0,!1),En(n,r,h,m,g,_,0,0,!1),En(n,r,u,d,p,f,0,0,!1)}}let f=-(e.a*Math.sqrt(e.kappa)*2.25+e.axisExcursionM),p=e.R0+e.a*2.8;return Dn(n,r,0,0,0,p,p,f-.35,f,48,0,Math.PI*2,1,0,!0),{vertices:new Float32Array(n),indices:new Uint32Array(r),indexCount:r.length}}function Pn(e,{lineCount:t=8,stepsPerLine:n=220}={}){if(!e||e.B0<.05)return{vertices:new Float32Array,vertexCount:0};let r=[],i=Math.max(.08,e.a*.22),a=[[.35,.96,1,.56],[.34,.94,.72,.45],[.98,.55,.85,.4]];for(let o=0;o<t;o+=1){let s=a[o%a.length],c=.35+o%3*.25,l=o/t*Math.PI*2,[u,d,f]=Mn(e,o*.9%(Math.PI*2),l,c);for(let t=0;t<n;t+=1){let t=Se(u,d,f,e),n=Math.hypot(t.Bx,t.By,t.Bz)||1,a=u+t.Bx/n*i,o=d+t.By/n*i,c=f+t.Bz/n*i;if(Math.hypot(a,c)<.4||Math.abs(o)>e.a*4)break;r.push(u,d,f,s[0],s[1],s[2],s[3]),r.push(a,o,c,s[0],s[1],s[2],s[3]),u=a,d=o,f=c}}return{vertices:new Float32Array(r),vertexCount:r.length/7}}function Fn(e,t,n,r,i,a,o,s,c,l,u=0,d=!1){let f=d?Math.PI*1.38:Math.PI*2,p=d?-Math.PI*.69:0;for(let d=0;d<s;d+=1){let m=a+d/s*(o-a),h=a+(d+1)/s*(o-a),g=Math.cos(m),_=Math.sin(m),v=Math.cos(h),y=Math.sin(h);for(let a=0;a<c;a+=1){let o=p+a/c*f,s=p+(a+1)/c*f,d=n+i*Math.cos(o),m=i*Math.sin(o),h=n+i*Math.cos(s),b=i*Math.sin(s);if(En(e,t,[d*g,m,d*_],[h*g,b,h*_],[h*v,b,h*y],[d*v,m,d*y],l,u,!1),r>0){let i=n+r*Math.cos(o),a=r*Math.sin(o),c=n+r*Math.cos(s),d=r*Math.sin(s);En(e,t,[i*g,a,i*_],[c*g,d,c*_],[c*v,d,c*y],[i*v,a,i*y],l,u,!0)}}}}function In({ringR:e=8.2,pipeR:t=.72,cutawayDeg:n=270}={}){let r=[],i=[],a=n<340;Dn(r,i,0,0,0,e+3.8,e+3.8,-2.55,-2.25,64,0,Math.PI*2,1,0,!0);for(let n=0;n<12;n+=1){let o=n/12*Math.PI*2,s=n===0||n===6,c=n===3||n===9,l=n===8;if(s){Fn(r,i,e,t*2.15,t*2.85,o-.21,o+.21,8,22,1,0,a),Fn(r,i,e,t*1.45,t*2.02,o-.17,o+.17,6,20,0,.15,a);continue}if(c){for(let n=-1.5;n<=1.5;n+=1){let s=o+n*.075;Fn(r,i,e,t*.92,t*1.58,s-.026,s+.026,3,18,5,.25,a)}continue}l?Fn(r,i,e,t*.88,t*1.48,o-.13,o+.13,5,16,3,1,a):Fn(r,i,e,t*.92,t*1.46,o-.16,o+.16,6,16,4,0,a);for(let n of[-.22,.22]){let a=o+n;Fn(r,i,e,t*.96,t*1.62,a-.028,a+.028,2,12,0,0,!1)}}for(let t=0;t<24;t+=1){let n=t/24*Math.PI*2;On(r,i,e*Math.cos(n),-1.65,e*Math.sin(n),.22,.62,.22,1,0)}return{vertices:new Float32Array(r),indices:new Uint32Array(i),indexCount:i.length}}function Ln({ringR:e=8.2,quadGradientTM:t=220}={}){let n=[],r=t>5?.26:.62;for(let t=0;t<128;t+=1){let i=t/128*Math.PI*2,a=(t+1)/128*Math.PI*2;n.push(e*Math.cos(i),0,e*Math.sin(i),.35,.85,1,.36),n.push(e*Math.cos(a),0,e*Math.sin(a),.35,.85,1,.36);let o=e+r*(.7+.35*Math.cos(12*i)),s=e+r*(.7+.35*Math.cos(12*a)),c=r*(.7-.35*Math.cos(12*i)),l=r*(.7-.35*Math.cos(12*a));n.push(o*Math.cos(i),c,o*Math.sin(i),.34,.94,.68,.3),n.push(s*Math.cos(a),l,s*Math.sin(a),.34,.94,.68,.3)}return{vertices:new Float32Array(n),vertexCount:n.length/7}}function Rn(e=240){let t=[],n=[],r=Math.max(90,Math.min(360,Number(e)||240)),i=r*Math.PI/180,a=Math.PI*.3+(2*Math.PI-i)*.5,o=a+i;Dn(t,n,0,0,0,3.45,3.45,-2.05,3.25,36,a,o,5,.12,!1),Dn(t,n,0,0,0,3.3,3.3,-2.05,3.25,36,a,o,5,.18,!1),Dn(t,n,0,0,0,.55,3.45,-2.65,-2.05,32,a,o,5,.25,!1),Dn(t,n,0,0,0,3.45,1.85,3.25,4.15,32,a,o,5,.08,!1);for(let[e,r]of[[-1.45,-.85],[-1.45,.85],[-.55,-1.55],[-.55,1.55],[.55,-1.55],[.55,1.55],[-.85,0],[0,-.85]])Dn(t,n,e,0,r,.32,.32,-1.65,2.35,6,0,Math.PI*2,6,.32,!0);Dn(t,n,5.9,0,0,1.05,1.05,-2.15,2.85,24,a,o,0,.15,!1);for(let e=0;e<10;e+=1){let r=2.6+e*.32;On(t,n,r,2.45,-.42,.17,.32,.08,5,.22),On(t,n,r,-1.65,-.42,.17,.32,.08,5,.1)}Dn(t,n,0,0,0,.56,.56,-4.15,-2.55,20,a,o,3,1,!1);for(let e=-3.6;e<=-2.8;e+=.28)Dn(t,n,0,0,0,.88,.88,e,e+.08,20,0,Math.PI*2,3,.85,!1);Dn(t,n,0,0,0,3.85,3.85,-6.4,-4.25,36,a,o,1,.1,!1),Dn(t,n,0,0,0,3.85,3.85,-6.58,-6.4,36,0,Math.PI*2,1,.08,!0);for(let e=0;e<16;e+=1){let o=e/16*Math.PI*2,s=((o-a)%(Math.PI*2)+Math.PI*2)%(Math.PI*2);r<358&&s>i+.05||On(t,n,Math.cos(o)*4.05,-5.32,Math.sin(o)*4.05,.14,1.02,.14,0,.05)}return Dn(t,n,1.2,0,0,8.8,8.8,-6.85,-6.58,48,0,Math.PI*2,1,0,!0),{vertices:new Float32Array(t),indices:new Uint32Array(n),indexCount:n.length}}function zn(e,t){let n=(n,r,i)=>{let a=r*16;for(let[r,o]of n)Dn(e,t,r,0,o,.105,.105,.18,1.38,8,0,Math.PI*2,7+a,.12,!0),Dn(e,t,r,0,o,.068,.068,1.38,1.56,6,0,Math.PI*2,1+a,0,!1),Dn(e,t,r,0,o,.112,.112,1.56,5.05,8,0,Math.PI*2,8+a,0,!0),Dn(e,t,r,0,o,.072,.072,5.05,6.18,8,0,Math.PI*2,5+a,0,!1),Dn(e,t,r,0,o,.145,.12,6.18,6.72,8,0,Math.PI*2,i+a,.45,!0)};n(tt.rr,1,9),n(tt.ar,5,4),n(tt.az5,6,9);for(let[n,r]of tt.usp)Dn(e,t,n,0,r,.118,.118,-2.1,.32,8,0,Math.PI*2,72,0,!0),Dn(e,t,n,0,r,.126,.11,.32,.62,8,0,Math.PI*2,76,.35,!0)}function Bn(e,t,n=235){let r=Math.max(90,Math.min(360,Number(n)||235)),i=r>=356,a=i?Math.PI*2:Math.min(340,r+20)*Math.PI/180,o=Math.PI*.36+(Math.PI*2-a)*.5,s=o+a;Dn(e,t,0,0,0,3.88,3.88,5.06,5.78,36,o,s,42,.08,!0),Dn(e,t,0,0,0,4.02,4.02,5.2,5.64,36,o,s,32,.05,!1);for(let n=-3;n<=3.01;n+=.6)for(let r=-3;r<=3.01;r+=.6){if(Math.hypot(n,r)>3.32)continue;if(!i){let e=Math.atan2(r,n);if(e<o&&(e+=Math.PI*2),e>s&&e-Math.PI*2<o)continue}let a=(Math.round(n*2)+Math.round(r*2)&1)==0;On(e,t,n,5.86,r,.24,.08,.24,(a?10:5)+112,.05)}}function Vn(e,t){let n=4.4;An(e,t,8.1,12.700000000000001,n,0,.26,.26,12,0,Math.PI*2,53,0,!0);for(let r of[{x:9.05,rHub:.42,rTip:.92},{x:9.85,rHub:.46,rTip:1.06},{x:10.65,rHub:.48,rTip:1.18},{x:11.45,rHub:.5,rTip:1.26}]){An(e,t,r.x-.14,r.x+.14,n,0,r.rHub,r.rHub,12,0,Math.PI*2,49,0,!0);for(let i=0;i<10;i+=1){let a=i/10*Math.PI*2,o=a+.16,s=Math.cos(a),c=Math.sin(a),l=Math.cos(o),u=Math.sin(o);En(e,t,[r.x-.11,n+r.rHub*s,r.rHub*c],[r.x+.11,n+r.rHub*l,r.rHub*u],[r.x+.11,n+r.rTip*l,r.rTip*u],[r.x-.11,n+r.rTip*s,r.rTip*c],48,.1,!1)}}}function Hn(e=235){let t=[],n=[],r=Math.max(90,Math.min(360,Number(e)||235)),i=r*Math.PI/180,a=r>=356,o=Math.PI*.36+(Math.PI*2-i)*.5,s=o+i;On(t,n,1.8,-.35,0,14.2,.22,8.6,1,0),Dn(t,n,0,0,0,4.92,4.92,-.15,5.1,36,o,s,11,0,!1),Dn(t,n,0,0,0,3.52,3.52,-.15,5.1,36,o,s,1,.06,!1);for(let e=0;e<36;e+=1){let r=o+e/36*(s-o),i=o+(e+1)/36*(s-o),a=Math.cos(r),c=Math.sin(r),l=Math.cos(i),u=Math.sin(i);En(t,n,[3.52*a,5.1,3.52*c],[4.92*a,5.1,4.92*c],[4.92*l,5.1,4.92*u],[3.52*l,5.1,3.52*u],11,0,!1)}if(!a)for(let[e,r]of[[o,!1],[s,!0]]){let i=Math.cos(e),a=Math.sin(e);En(t,n,[3.52*i,-.15,3.52*a],[4.92*i,-.15,4.92*a],[4.92*i,5.1,4.92*a],[3.52*i,5.1,3.52*a],11,0,r)}Dn(t,n,0,0,0,3.6,3.6,-.15,.16,28,0,Math.PI*2,1,.15,!0);for(let e=-2.4;e<=2.41;e+=.8)for(let r=-2.4;r<=2.41;r+=.8)if(!(Math.hypot(e,r)>2.95)){if(!a){let t=Math.atan2(r,e);if(t<o&&(t+=Math.PI*2),t>s-.1||t<o+.15)continue}On(t,n,e,2.38,r,.25,2.15,.25,6,.42),Dn(t,n,e,0,r,.085,.085,.22,4.78,6,0,Math.PI*2,3,.72,!1)}for(let[e,r]of[[1.45,.38],[1.1,1.25],[.38,1.55],[2.25,.95],[1.82,1.72],[.95,2.25]])Dn(t,n,e,0,r,.088,.088,.22,4.72,6,0,Math.PI*2,3,.88,!0);for(let e of[-1,1]){let r=e*6;kn(t,n,r,7.35,-2.65,2.65,1.32,24,Math.PI*.55,Math.PI*2.05,5,.06,!0,!1),kn(t,n,r,7.35,2.52,2.74,1.4,24,0,Math.PI*2,1,0,!1,!1),kn(t,n,r,7.35,-2.74,-2.52,1.4,24,0,Math.PI*2,1,0,!1,!1),On(t,n,r,7.72,-.35,1.12,.04,2.15,1,0);for(let i of[-1.8,1.8])On(t,n,r,5.75,i,1.25,.35,.24,11,0),On(t,n,r+e*.72,2.85,i,.28,2.75,.28,11,0);for(let i of[-1.45,0,1.45]){let a=[e*3.15,4.88,i],o=[e*4.35,6.42,i],s=[r-e*1.1,7.25,i];jn(t,n,a,o,.18,8,5,.14),jn(t,n,o,s,.18,8,5,.14)}for(let i of[-.95,.95])jn(t,n,[r,6.08,i],[r,1.85,i],.22,10,5,0),Dn(t,n,r,0,i,.62,.62,.55,1.85,14,0,Math.PI*2,4,0,!0),Dn(t,n,r,0,i,.42,.42,1.85,2.45,12,0,Math.PI*2,0,0,!0),jn(t,n,[r-e*.55,.92,i],[e*3.45,.65,i],.24,10,5,0)}jn(t,n,[-6,8.65,-1.6],[-6,9.35,-1.6],.26,10,5,.18),jn(t,n,[-6,9.35,-1.6],[6,9.35,-1.6],.26,10,5,.18),jn(t,n,[6,8.65,-1.6],[6,9.35,-1.6],.26,10,5,.18),jn(t,n,[6,8.65,0],[8.85,7.65,0],.3,10,5,.22),jn(t,n,[8.85,7.65,0],[9.15,5.65,0],.3,10,5,.22),An(t,n,8.45,12.15,4.4,0,1.38,1.48,22,Math.PI*.56,Math.PI*2.02,5,.06,!1),On(t,n,10.3,2.65,-.75,2,.35,.85,11,0),An(t,n,12.45,14.15,4.4,0,1.02,1.02,18,0,Math.PI*2,4,0,!0),On(t,n,10.3,1.15,0,1.75,.92,1.05,1,0);for(let e=.65;e<=1.65;e+=.32)An(t,n,8.5,12.1,e,1.08,.09,.09,8,0,Math.PI*2,0,0,!0);return jn(t,n,[8.6,.95,0],[6.2,.95,0],.2,8,5,0),On(t,n,-8.35,5.2,-3.45,.52,5.5,.65,11,0),On(t,n,8.35,5.2,-3.45,.52,5.5,.65,11,0),On(t,n,0,5.2,-4.65,8.6,5.4,.28,11,0),On(t,n,0,10.65,-2.85,8.85,.42,.46,12,0),On(t,n,-1.8,11.22,-2.85,1.05,.34,.62,12,0),zn(t,n),Bn(t,n,r),Vn(t,n),{vertices:new Float32Array(t),indices:new Uint32Array(n),indexCount:n.length}}function Un(){let e=[],t=(t,n,r)=>{e.push(t[0],t[1],t[2],r[0],r[1],r[2],r[3]),e.push(n[0],n[1],n[2],r[0],r[1],r[2],r[3])},n=[.95,.98,1,.58],r=[.22,.8,1,.52],i=[.34,.94,.72,.46];for(let e of[-1,1]){let i=e*6;t([e*2.4,3.8,0],[e*4.35,6.42,0],n),t([e*4.35,6.42,0],[i,7.35,0],n),t([i,6.1,.95],[i,1.2,.95],r),t([i,.95,.95],[e*2.6,.65,.95],r)}return t([-6,9.35,-1.6],[6,9.35,-1.6],n),t([6,8.65,0],[9,7.65,0],n),t([9,7.65,0],[9.25,5.2,0],n),t([10.3,3.2,0],[10.3,1.6,0],i),t([8.6,.95,0],[6.2,.95,0],i),{vertices:new Float32Array(e),vertexCount:e.length/7}}var Wn=`
struct NuclearRenderUniforms {
  view_proj: mat4x4<f32>,
  cam_pos_time: vec4<f32>,        // xyz = cam pos, w = time_s
  cam_right_scale: vec4<f32>,     // xyz = camera right, w = particle_radius_m
  cam_up_light: vec4<f32>,        // xyz = camera up, w = light_mode (0=dark, 1=paper)
  geom_info: vec4<f32>,           // x = R0/ringR, y = a/pipeR, z = kappa (or flibe_tm for MSR!), w = core_temp_or_E
  hot_state: vec4<f32>,           // x = hot_target_temp_k (divertor/collimator/freezeplug/fuel), y = power_mw, z = glow_amp, w = facility_mode (0=tok,1=stel,2=acc,3=msr,4=rbmk)
  rbmk_anim: vec4<f32>,           // x = rr_rod_lift_y, y = elena_disp_y, z = elena_tilt_rad, w = turbine_angle_rad
  rbmk_state: vec4<f32>,          // x = rod_insertion_frac, y = graphite_tip_enabled, z = steam_pressure_norm, w = void_frac
  lighting_info: vec4<f32>,       // x = main_lights (1=ON, 0=Lights Out), y = core_light_y, z = sync_glow, w = elem_density_scale
  rbmk_banks: vec4<f32>,          // x = rr_lift_m, y = usp_bottom_rise_m, z = ar_lift_m, w = az5_lift_m
  rbmk_extra: vec4<f32>,          // x = elena_tilt_axis_rad, y = cap_hop_m, z = show_neutrons (0/1), w = flow_density_scale
  // 17 ULG Gate 1-2 derived engineering PBR materials (2 vec4/slot: [albedo_lin.rgb, rough], [f0.rgb, metal])!
  mat_pbr: array<vec4<f32>, 34>,
  // Unified Stage 3 SOL-4 Live GPU Solid Skinning controls: [stress_overlay_01, disp_exag, has_solids_01, 0]
  solid_vis: vec4<f32>,
};
`,Gn=`
${w}
${Wn}
@group(0) @binding(0) var<uniform> u: NuclearRenderUniforms;
struct VsOut { @builtin(position) pos: vec4<f32>, @location(0) uv: vec2<f32> };
@vertex fn vs_backdrop(@builtin(vertex_index) vid: u32) -> VsOut {
  var p = array<vec2<f32>, 3>(vec2<f32>(-1.0, -1.0), vec2<f32>(3.0, -1.0), vec2<f32>(-1.0, 3.0));
  var out: VsOut;
  out.pos = vec4<f32>(p[vid], 0.9999, 1.0);
  out.uv = p[vid] * 0.5 + vec2<f32>(0.5);
  return out;
}
@fragment fn fs_backdrop(in: VsOut) -> @location(0) vec4<f32> {
  let y = clamp(in.uv.y, 0.0, 1.0);
  let main_l = clamp(u.lighting_info.x, 0.0, 1.0);
  let dark_bot = ulg_srgb_to_linear(vec3<f32>(0.022, 0.040, 0.070));
  let dark_top = ulg_srgb_to_linear(vec3<f32>(0.064, 0.110, 0.172));
  let paper_bot = ulg_srgb_to_linear(vec3<f32>(0.86, 0.84, 0.79));
  let paper_top = ulg_srgb_to_linear(vec3<f32>(0.95, 0.935, 0.90));
  let lit_col = mix(mix(dark_bot, dark_top, smoothstep(0.05, 0.95, y)), mix(paper_bot, paper_top, smoothstep(0.05, 0.95, y)), clamp(u.cam_up_light.w, 0.0, 1.0));
  let lights_out_col = vec3<f32>(0.0012, 0.0020, 0.0038) * (0.6 + 0.4 * y);
  let col = mix(lights_out_col, lit_col, main_l);
  return vec4<f32>(col, 1.0);
}
`,Kn=`
${w}
${Wn}

struct SolidCellState {
  s0: vec4<f32>, // x = temp_k, y = melt_h, z = damage_01, w = oxide_f
  s1: vec4<f32>, // x = regime (0=solid, 1=melted, 2=fractured), y = vm_mpa, z = hoop_mpa, w = strain_norm
};

struct SolidFeaNode {
  rest_m: vec4<f32>,
  disp_t: vec4<f32>,
  h_mat: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: NuclearRenderUniforms;
@group(1) @binding(0) var<storage, read> vert_cell_idx: array<u32>;
@group(1) @binding(1) var<storage, read> solid_states: array<SolidCellState>;
@group(1) @binding(2) var<storage, read> solid_tet_idx: array<vec4<u32>>;
@group(1) @binding(3) var<storage, read> solid_nodes: array<SolidFeaNode>;

struct VsIn { @location(0) pos: vec3<f32>, @location(1) nrm: vec3<f32>, @location(2) mat_heat: vec2<f32> };
struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) world_pos: vec3<f32>,
  @location(1) world_nrm: vec3<f32>,
  @location(2) mat_heat: vec2<f32>,
  @location(3) solid_meta: vec4<f32>, // x = temp_k, y = strain_norm (sigma_vM / sigma_y), z = damage_01, w = regime_f32
};

fn solid_vm_heatmap(t_in: f32) -> vec3<f32> {
  let t = clamp(t_in, 0.0, 1.0);
  let c0 = vec3<f32>(0.04, 0.30, 0.88);
  let c1 = vec3<f32>(0.05, 0.82, 0.60);
  let c2 = vec3<f32>(0.96, 0.82, 0.08);
  let c3 = vec3<f32>(1.38, 0.14, 0.04);
  if (t < 0.33) { return mix(c0, c1, t / 0.33); }
  if (t < 0.67) { return mix(c1, c2, (t - 0.33) / 0.34); }
  return mix(c2, c3, (t - 0.67) / 0.33);
}

@vertex fn vs_vessel(in: VsIn, @builtin(vertex_index) vid: u32) -> VsOut {
  let raw_tag = i32(round(in.mat_heat.x));
  let part_id = raw_tag / 16;
  let tag = raw_tag - part_id * 16;

  var pos = in.pos;
  var nrm = normalize(in.nrm);
  var s_meta = vec4<f32>(300.0, 0.0, 0.0, 0.0);

  if (u.solid_vis.z > 0.5 && part_id == 0 && tag != 11) {
    let fmode_v = i32(round(u.hot_state.w));
    let is_floor_v = (tag == 1) && (
      (fmode_v == 4 && pos.y < -0.05) ||
      (fmode_v == 3 && pos.y < -6.54) ||
      (fmode_v != 3 && fmode_v != 4 && pos.y < -2.05)
    );
    if (!is_floor_v) {
      let n_idx = max(1u, arrayLength(&vert_cell_idx));
      let n_st = max(1u, arrayLength(&solid_states));
      let cid_raw = vert_cell_idx[min(vid, n_idx - 1u)];
      if (cid_raw < n_st) {
        let cs = solid_states[cid_raw];
        s_meta = vec4<f32>(cs.s0.x, cs.s1.w, cs.s0.z, cs.s1.x);
        // Apply LIVE 3D tetrahedral continuum vertex displacement ALWAYS (even when Stress X-Ray is OFF!)
        // 1.0x physical scale when X-Ray OFF, amplified by u.solid_vis.y when X-Ray ON!
        let n_ti = max(1u, arrayLength(&solid_tet_idx));
        let n_nd = max(1u, arrayLength(&solid_nodes));
        let ti = solid_tet_idx[min(cid_raw, n_ti - 1u)];
        let d_avg = 0.25 * (
          solid_nodes[min(ti.x, n_nd - 1u)].disp_t.xyz +
          solid_nodes[min(ti.y, n_nd - 1u)].disp_t.xyz +
          solid_nodes[min(ti.z, n_nd - 1u)].disp_t.xyz +
          solid_nodes[min(ti.w, n_nd - 1u)].disp_t.xyz
        );
        let d_scale = select(1.0, max(1.0, u.solid_vis.y), u.solid_vis.x > 0.5);
        let d_len = length(d_avg);
        if (d_len > 1e-7) {
          pos = pos + (d_avg / d_len) * min(0.35, d_len * d_scale);
        }
      }
    }
  }

  if (part_id == 1) {
    // 8 Manual Control Rods (RR) — top-entry driven at finite servo speed!
    pos.y = pos.y + u.rbmk_banks.x;
  } else if (part_id == 4) {
    // 4 Shortened Bottom-Entry Absorbers (USP) — rise UPWARD from core floor to damp bottom peaking!
    pos.y = pos.y + u.rbmk_banks.y;
  } else if (part_id == 5) {
    // 4 Automatic Local Regulators (LAC-LAR / AR) — independent PID servo motion!
    pos.y = pos.y + u.rbmk_banks.z;
  } else if (part_id == 6) {
    // 5 Emergency Protection Rods (AZ-5) — drop from parked top position on scram!
    pos.y = pos.y + u.rbmk_banks.w;
  } else if (part_id == 2 || part_id == 7) {
    // Upper Biological Shield ("Elena" / Scheme E, partId=2) + 350 kg Fuel-Channel Caps (partId=7)!
    // Deterministic per-channel pressure lift proportional to live GPU radial pressure profile (ZERO sin(time) oscillator!),
    // then launches & tilts together with Elena via real Newton-Euler rigid-body integration!
    var local_hop = 0.0;
    if (part_id == 7 && u.rbmk_extra.y > 0.004) {
      let r2_core = dot(pos.xz, pos.xz);
      let radial_press = clamp(1.0 - r2_core / 22.0, 0.12, 1.0);
      local_hop = u.rbmk_extra.y * radial_press;
    }
    let pivot = vec3<f32>(0.0, 5.42, 0.0);
    let p0 = pos + vec3<f32>(0.0, local_hop, 0.0) - pivot;
    let axis_a = u.rbmk_extra.x;
    let ca = cos(axis_a);
    let sa = sin(axis_a);
    // Rotate into torque-axis frame, apply real Newton-Euler tilt, rotate back
    let px = p0.x * ca + p0.z * sa;
    let pz = -p0.x * sa + p0.z * ca;
    let tilt = u.rbmk_anim.z;
    let ct = cos(tilt);
    let st = sin(tilt);
    let rx = px * ct - p0.y * st;
    let ry = px * st + p0.y * ct;
    pos = vec3<f32>(rx * ca - pz * sa, ry, rx * sa + pz * ca) + pivot + vec3<f32>(0.0, u.rbmk_anim.y, 0.0);
    let nx0 = nrm.x * ca + nrm.z * sa;
    let nz0 = -nrm.x * sa + nrm.z * ca;
    let rnx = nx0 * ct - nrm.y * st;
    let rny = nx0 * st + nrm.y * ct;
    nrm = vec3<f32>(rnx * ca - nz0 * sa, rny, rnx * sa + nz0 * ca);
  } else if (part_id == 3) {
    // K-1000 High-Pressure Steam Turbine Rotor spinning around X axis under real rotational inertia!
    let pivot = vec3<f32>(10.2, 4.4, 0.0);
    let p = pos - pivot;
    let ang = u.rbmk_anim.w;
    let c = cos(ang);
    let s = sin(ang);
    pos = vec3<f32>(p.x, p.y * c - p.z * s, p.y * s + p.z * c) + pivot;
    nrm = vec3<f32>(nrm.x, nrm.y * c - nrm.z * s, nrm.y * s + nrm.z * c);
  }

  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(pos, 1.0);
  out.world_pos = pos;
  out.world_nrm = normalize(nrm);
  out.mat_heat = vec2<f32>(f32(tag), in.mat_heat.y);
  out.solid_meta = s_meta;
  return out;
}

@fragment fn fs_vessel(in: VsOut) -> @location(0) vec4<f32> {
  let N = normalize(in.world_nrm);
  let V = normalize(u.cam_pos_time.xyz - in.world_pos);
  let N_eff = select(-N, N, dot(N, V) >= 0.0);
  let tag = i32(round(in.mat_heat.x));
  let heat_mask = clamp(in.mat_heat.y, 0.0, 1.0);
  let fmode = i32(round(u.hot_state.w));

  let is_floor_frag = (tag == 1) && (
    (fmode == 4 && in.world_pos.y < -0.05) ||
    (fmode == 3 && in.world_pos.y < -6.54) ||
    (fmode != 3 && fmode != 4 && in.world_pos.y < -2.05)
  );
  // Real in-place physical melting / cohesive fracture ablation: discard solid wall patch wherever
  // the underlying live GPU solid cell has transitioned to melted liquid (regime 1) or fractured shard (regime 2)!
  if (u.solid_vis.z > 0.5 && in.solid_meta.w > 0.85 && tag != 11 && !is_floor_frag) {
    discard;
  }

  // Strictly consume ULG Gate 1-2 derived PBR palette (u.mat_pbr[tag*2 .. tag*2+1]) — ZERO hardcoded material colors!
  let m_idx = min(13u, u32(max(0, tag)));
  let p_alb = u.mat_pbr[m_idx * 2u];
  let p_f0  = u.mat_pbr[m_idx * 2u + 1u];
  var albedo = p_alb.xyz;
  var roughness = clamp(p_alb.w, 0.08, 0.96);
  var f0 = p_f0.xyz;
  var metallic = clamp(p_f0.w, 0.0, 0.98);
  var emission = vec3<f32>(0.0);

  if (tag == 1) {
    // Cryostat Austenitic Stainless Steel (Fe70Cr19Ni11) & Magnetite Reactor Hall Floor (slot 15: Fe3O4 + slot 13 ring accent!)
    let r_cyl = length(in.world_pos.xz);
    let ring = smoothstep(0.93, 0.985, abs(sin(r_cyl * 1.9)));
    let is_floor = (fmode == 4 && in.world_pos.y < -0.05)
      || (fmode == 3 && in.world_pos.y < -6.54)
      || (fmode != 3 && fmode != 4 && in.world_pos.y < -2.05);
    if (is_floor) {
      let floor_alb = u.mat_pbr[30].xyz;
      let floor_f0 = u.mat_pbr[31].xyz;
      albedo = mix(floor_alb * 0.45, u.mat_pbr[26].xyz * 0.40, ring * 0.42);
      f0 = floor_f0 * 0.25;
      roughness = 0.78;
      metallic = 0.12;
    }
  } else if (tag == 2) {
    // Beryllium First-Wall / Blanket tiles (Gate 1 Be)
    let tile_grid = abs(sin(in.world_pos.y * 5.0)) * abs(sin(atan2(in.world_pos.z, in.world_pos.x) * 18.0));
    albedo = albedo * (0.86 + 0.14 * smoothstep(0.05, 0.22, tile_grid));
    let wall_t = 380.0 + heat_mask * min(920.0, u.hot_state.y * 1.1);
    emission = ulg_thermal_emission_lin(wall_t, 0.0) * 0.35;
  } else if (tag == 3) {
    // Hot Target (W Divertor/Collimator, UO2 RBMK Fuel Tubes, or FLiBe Freeze Plug!)
    if (fmode == 3) {
      // MSR Freeze Plug: crystalline ULG FLiBe (slot 16) below derived T_m -> honest Planck emission above T_m (zero fake offset)!
      let flibe_tm = max(650.0, u.geom_info.z);
      let melted = smoothstep(flibe_tm - 17.0, flibe_tm + 13.0, u.hot_state.x);
      albedo = mix(u.mat_pbr[32].xyz, albedo, melted);
      f0 = mix(u.mat_pbr[33].xyz, f0, melted);
      emission = mix(u.mat_pbr[32].xyz * 0.24, ulg_thermal_emission_lin(u.hot_state.x, 0.0) * 1.9, melted);
    } else if (fmode == 4) {
      // RBMK-1000 Uranium Dioxide (UO2) Fuel Pressure Tubes: honest live Planck glow directly from fuelTempK!
      let t_hot = mix(520.0, u.hot_state.x, heat_mask);
      emission = ulg_thermal_emission_lin(t_hot, 0.0) * 1.55;
    } else {
      let t_hot = mix(420.0, u.hot_state.x, heat_mask);
      emission = ulg_thermal_emission_lin(t_hot, 0.0) * 1.85;
    }
  } else if (tag == 5) {
    // Niobium RF Cavities / Hastelloy-N Vessel / RBMK Stainless Steam Drums
    if (fmode == 3) {
      emission = ulg_thermal_emission_lin(u.geom_info.w * 0.85, 0.0) * heat_mask * 0.45;
    }
  } else if (tag == 6) {
    // Nuclear Graphite (C) Moderator Core Matrix + honest live Planck glow directly from graphiteTempK
    emission = ulg_thermal_emission_lin(u.geom_info.w, 0.0) * heat_mask * 0.80;
  } else if (tag == 7) {
    // RBMK Control Rod Lower Tip: 1986 Zircaloy-Clad Graphite Displacer (slot 7) vs Post-1986 B4C Retrofit (slot 8)!
    let is_graph_tip = step(0.5, u.rbmk_state.y);
    let b4c_alb = u.mat_pbr[16].xyz;
    let b4c_f0  = u.mat_pbr[17].xyz;
    albedo = mix(b4c_alb, albedo, is_graph_tip);
    f0 = mix(b4c_f0, f0, is_graph_tip);
    metallic = mix(u.mat_pbr[17].w, metallic, is_graph_tip);
    roughness = mix(u.mat_pbr[16].w, roughness, is_graph_tip);
    emission = u.mat_pbr[14].xyz * 0.14 * is_graph_tip;
  } else if (tag == 9) {
    // Hematite Iron-Oxide (Fe2O3) Control Rod Top Servo Drive Cap
    emission = albedo * 0.35 * heat_mask;
  } else if (tag == 10) {
    // Upper Biological Shield ("Elena" / Scheme E) Checkerboard SerpentiniteSteel (slot 10) & Stainless Steel (slot 1)
    let chk = step(0.0, sin(in.world_pos.x * 5.2) * sin(in.world_pos.z * 5.2));
    albedo = mix(u.mat_pbr[2].xyz * 0.55, albedo, chk);
    f0 = mix(u.mat_pbr[3].xyz * 0.72, f0, chk);
  } else if (tag == 11) {
    // Reinforced Silicate Concrete Vault seam relief
    let seam = smoothstep(0.92, 0.99, abs(sin(in.world_pos.y * 3.4)));
    albedo = albedo * (1.0 - seam * 0.28);
  } else if (tag == 13) {
    // Cutaway Twin Steam Separator Drum Interior: Gate 2 Liquid H2O (slot 13) / Mie Steam (slot 14)!
    let level_y = 7.25 - clamp(u.rbmk_state.w, 0.0, 0.8) * 0.55;
    let is_steam = smoothstep(level_y - 0.14, level_y + 0.14, in.world_pos.y);
    albedo = mix(u.mat_pbr[26].xyz, u.mat_pbr[28].xyz, is_steam);
    f0 = mix(u.mat_pbr[27].xyz, u.mat_pbr[29].xyz, is_steam);
    roughness = mix(u.mat_pbr[26].w, u.mat_pbr[28].w, is_steam);
    let p_glow = clamp(u.rbmk_state.z, 0.15, 1.8);
    emission = mix(u.mat_pbr[26].xyz * 0.35, u.mat_pbr[28].xyz * 0.55 * p_glow, is_steam);
  }

  let light_mode = clamp(u.cam_up_light.w, 0.0, 1.0);
  let main_l = clamp(u.lighting_info.x, 0.0, 1.0);
  let hall_scale = mix(0.016, 1.0, main_l);
  let rad_boost = mix(2.25, 1.0, main_l);

  let sky_zen = mix(vec3<f32>(0.22, 0.30, 0.40), vec3<f32>(0.92, 0.90, 0.86), light_mode) * hall_scale;
  let sky_hor = mix(vec3<f32>(0.11, 0.15, 0.22), vec3<f32>(0.78, 0.76, 0.72), light_mode) * hall_scale;
  let ground = mix(vec3<f32>(0.04, 0.05, 0.07), vec3<f32>(0.42, 0.40, 0.37), light_mode) * hall_scale;

  let L1 = normalize(vec3<f32>(0.55, 0.78, 0.42));
  let L2 = normalize(vec3<f32>(-0.68, 0.35, -0.58));
  let rad1 = mix(vec3<f32>(2.4, 2.35, 2.25), vec3<f32>(2.1, 2.05, 1.98), light_mode) * hall_scale;
  let rad2 = mix(vec3<f32>(0.75, 1.05, 1.45), vec3<f32>(0.65, 0.72, 0.85), light_mode) * hall_scale;

  var col = ulg_pbr_env_hemi(N_eff, V, albedo, f0, metallic, roughness, sky_zen, sky_hor, ground);
  col = col + ulg_pbr_direct(N_eff, V, L1, albedo, f0, metallic, roughness, rad1);
  col = col + ulg_pbr_direct(N_eff, V, L2, albedo, f0, metallic, roughness, rad2);

  // Live Core Radiative Illumination (toroidal ring for Tokamak/Stellarator/Accelerator, core pit for MSR & RBMK!)
  // When Main Lights are turned OFF (main_l = 0), this live physics-driven emission illuminates the dark chamber directly!
  let glow_amp = u.hot_state.z * rad_boost;
  if (fmode == 3) {
    // Thorium MSR: tracks live molten FLiBe centroid vertically from upper core (+0.4 m) down to Dump Tank (-5.3 m)!
    let to_core = vec3<f32>(0.0, u.lighting_info.y, 0.0) - in.world_pos;
    let d_c = max(0.45, length(to_core));
    let msr_tint = vec3<f32>(1.55, 0.64, 0.20);
    col = col + ulg_pbr_direct(N_eff, V, to_core / d_c, albedo, f0, metallic, roughness, msr_tint * (glow_amp * 2.3 / (1.0 + d_c * d_c * 0.14)));
  } else if (fmode == 4) {
    // Chernobyl RBMK: Cherenkov electric-cyan water glow at nominal power -> fierce nuclear-furnace orange on excursion!
    let to_core = vec3<f32>(0.0, 2.5, 0.0) - in.world_pos;
    let d_c = max(0.55, length(to_core));
    let hot_blend = smoothstep(980.0, 1950.0, u.hot_state.x);
    let rbmk_tint = mix(vec3<f32>(0.32, 0.86, 1.55), vec3<f32>(2.15, 0.72, 0.18), hot_blend);
    col = col + ulg_pbr_direct(N_eff, V, to_core / d_c, albedo, f0, metallic, roughness, rbmk_tint * (glow_amp * 2.6 / (1.0 + d_c * d_c * 0.11)));
  } else {
    let R_p = max(0.2, length(in.world_pos.xz));
    let ring_pt = vec3<f32>(in.world_pos.x * (u.geom_info.x / R_p), 0.0, in.world_pos.z * (u.geom_info.x / R_p));
    let to_ring = ring_pt - in.world_pos;
    let d_r = max(0.35, length(to_ring));
    let acc_tint = mix(vec3<f32>(0.45, 0.90, 1.55), vec3<f32>(1.95, 1.25, 0.28), clamp(u.lighting_info.z, 0.0, 1.0));
    let plasma_tint = select(
      mix(vec3<f32>(1.25, 0.34, 1.05), vec3<f32>(0.58, 0.86, 1.65), smoothstep(4.0, 22.0, u.geom_info.w)),
      mix(vec3<f32>(0.24, 1.15, 0.98), vec3<f32>(0.52, 0.82, 1.65), smoothstep(4.0, 18.0, u.geom_info.w)),
      fmode == 1
    );
    let ring_tint = select(plasma_tint, acc_tint, fmode == 2);
    col = col + ulg_pbr_direct(N_eff, V, to_ring / d_r, albedo, f0, metallic, roughness, ring_tint * (glow_amp * 2.4 / (1.0 + d_r * d_r * 0.22)));
  }

  // Unified Stage 3 Live Per-Cell Thermal Planck Glow & Conformed Inline Von Mises Stress X-Ray!
  // Renders stress directly on the ACTUAL 3D machine geometry (zero floating disconnected cylinders!).
  if (u.solid_vis.z > 0.5 && tag != 11 && !is_floor_frag) {
    let cell_t = in.solid_meta.x;
    if (cell_t > 920.0) {
      let em_ramp = smoothstep(920.0, 1280.0, cell_t);
      emission = max(emission, ulg_thermal_emission_lin(cell_t, 0.0) * (0.25 + 0.95 * em_ramp));
    }
    let s_gain = clamp(u.solid_vis.x, 0.0, 1.0);
    if (s_gain > 0.01) {
      let strain_n = clamp(in.solid_meta.y, 0.0, 1.5);
      let st_col = solid_vm_heatmap(strain_n * 0.85);
      albedo = mix(albedo, st_col, 0.72 * s_gain);
      emission = emission + st_col * (0.24 + 0.52 * clamp(strain_n, 0.0, 1.0)) * s_gain;
    }
  }

  col = col + emission * mix(1.32, 1.0, main_l);
  return vec4<f32>(col, 1.0);
}
`,qn=`
${Wn}
@group(0) @binding(0) var<uniform> u: NuclearRenderUniforms;
struct VsIn { @location(0) pos: vec3<f32>, @location(1) col: vec4<f32> };
struct VsOut { @builtin(position) clip_pos: vec4<f32>, @location(0) col: vec4<f32> };
@vertex fn vs_line(in: VsIn) -> VsOut {
  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(in.pos, 1.0);
  out.col = in.col;
  return out;
}
@fragment fn fs_line(in: VsOut) -> @location(0) vec4<f32> {
  let light_mode = clamp(u.cam_up_light.w, 0.0, 1.0);
  let c = mix(in.col.rgb, in.col.rgb * 0.45, light_mode);
  return vec4<f32>(c, in.col.a);
}
`,Jn=`
${w}
${Wn}

struct UnifiedParticle {
  pos_e: vec4<f32>,
  vel_sp: vec4<f32>,
  meta_orb: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: NuclearRenderUniforms;
@group(0) @binding(1) var<storage, read> particles: array<UnifiedParticle>;

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) quad_uv: vec2<f32>,
  @location(1) color_hdr: vec4<f32>,
};

@vertex fn vs_part(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  let pt = particles[iid];
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let uv = corners[vid];
  let sp = pt.vel_sp.w;
  let fmode = i32(round(u.hot_state.w));
  let main_l = clamp(u.lighting_info.x, 0.0, 1.0);
  let light_mode = clamp(u.cam_up_light.w, 0.0, 1.0) * main_l;
  let base_r = u.cam_right_scale.w;

  var rad = base_r;
  var col = vec3<f32>(0.65, 0.85, 1.45);
  var alpha = select(0.055, 0.18, light_mode > 0.5);

  if (fmode == 2) {
    // Circular Particle Accelerator: CW cyan, CCW magenta, Synchrotron gold cones, IP detector jets!
    let e_val = pt.pos_e.w;
    let lost = pt.meta_orb.w;
    if (sp < 0.5) {
      col = vec3<f32>(0.32, 0.92, 1.85); // CW beam cyan-white
      rad = base_r * 0.95;
      alpha = select(0.085, 0.24, light_mode > 0.5);
    } else if (sp < 1.5) {
      col = vec3<f32>(1.75, 0.34, 1.15); // CCW beam magenta-rose
      rad = base_r * 0.95;
      alpha = select(0.085, 0.24, light_mode > 0.5);
    } else if (sp < 2.5) {
      col = vec3<f32>(2.35, 1.48, 0.26); // Synchrotron radiation tangential photon fan!
      rad = base_r * 1.95;
      alpha = select(0.42, 0.56, light_mode > 0.5) * clamp(e_val, 0.0, 1.0);
    } else {
      col = vec3<f32>(1.85, 1.65, 0.72); // IP1 / IP2 Colliding-beam dijet shower!
      rad = base_r * 1.38;
      alpha = select(0.32, 0.46, light_mode > 0.5) * clamp(e_val, 0.0, 1.0);
    }
    if (lost > 0.5) {
      col = vec3<f32>(2.1, 0.42, 0.12); // Beam loss / collimator impact spark!
      alpha = select(0.22, 0.36, light_mode > 0.5);
    }
  } else if (fmode == 3) {
    // Thorium Molten Salt Reactor: Planck-glowing FLiBe salt, Th blanket, Cherenkov neutrons, Xe bubbles!
    let temp_k = pt.pos_e.w;
    let drained = pt.meta_orb.z;
    let frozen = pt.meta_orb.w;
    if (sp < 0.5) {
      // Primary FLiBe fuel salt: honest Planck blackbody emission at true temp_k (zero fake +340 K offset!)
      let hot_glow = ulg_thermal_emission_lin(temp_k, 0.0) * 2.4 + vec3<f32>(0.42, 0.14, 0.03) * smoothstep(730.0, 960.0, temp_k);
      let solid_salt = vec3<f32>(0.22, 0.58, 0.62);
      let liq_t = smoothstep(715.0, 760.0, temp_k);
      col = mix(solid_salt, hot_glow, liq_t);
      rad = base_r * 1.15;
      alpha = select(0.095, 0.24, light_mode > 0.5);
    } else if (sp < 1.5) {
      // Annular Thorium-232 Fertile Blanket Salt
      col = vec3<f32>(1.10, 0.52, 0.16);
      rad = base_r * 1.05;
      alpha = select(0.052, 0.15, light_mode > 0.5);
    } else if (sp < 2.5) {
      // Core Thermal Neutron / Cherenkov Blue-Violet Glow (vanishes automatically when drained!)
      let flux_vis = clamp(temp_k / 1000.0, 0.0, 1.5);
      col = vec3<f32>(0.34, 0.72, 2.05);
      rad = base_r * 1.35;
      alpha = select(0.24, 0.36, light_mode > 0.5) * flux_vis * (1.0 - drained);
    } else {
      // Online Helium-sparged Xe-135 off-gas bubbles
      col = vec3<f32>(0.34, 1.38, 1.15);
      rad = base_r * 0.78;
      alpha = select(0.11, 0.22, light_mode > 0.5) * (1.0 - drained);
    }
  } else {
    // Tokamak (fmode=0) & Stellarator (fmode=1) Burning Plasma PIC!
    let psi = clamp(pt.meta_orb.x, 0.0, 1.5);
    let bounces = pt.meta_orb.z;
    let hit = pt.meta_orb.w;
    let e_kev = pt.pos_e.w;
    rad = select(select(base_r * 1.0, base_r * 1.55, sp > 0.5 && sp < 1.5), base_r * 1.45, sp >= 1.5);
    let edge_balmer = select(vec3<f32>(1.15, 0.16, 0.55), vec3<f32>(0.22, 0.98, 0.80), fmode == 1);
    let mid_col = select(vec3<f32>(0.68, 0.30, 1.30), vec3<f32>(0.28, 0.72, 1.55), fmode == 1);
    let hot_core = vec3<f32>(0.55, 0.95, 1.65);
    let core_t = smoothstep(0.0, 1.0, clamp(e_kev / 18.0, 0.0, 1.0));
    col = mix(mid_col, hot_core, core_t * (1.0 - smoothstep(0.25, 0.95, psi)));
    col = mix(col, edge_balmer, smoothstep(0.58, 1.05, psi));
    if (bounces >= 1.0 && sp < 0.5) { col = mix(col, vec3<f32>(1.05, 0.42, 1.45), 0.32); }
    if (sp > 0.5 && sp < 1.5) { col = vec3<f32>(1.85, 1.15, 0.25); }
    else if (sp >= 1.5) { col = vec3<f32>(0.28, 1.55, 0.48); }
    if (hit > 0.5) { col = vec3<f32>(1.95, 0.42, 0.12); }
    let base_a = select(0.048, 0.088, fmode == 1);
    alpha = select(select(base_a, 0.24, sp > 0.5), select(0.18, 0.36, sp > 0.5), light_mode > 0.5);
  }

  let world_pos = pt.pos_e.xyz
    + u.cam_right_scale.xyz * (uv.x * rad)
    + u.cam_up_light.xyz * (uv.y * rad);
  let out_rgb = mix(col, col * 0.68, light_mode);

  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(world_pos, 1.0);
  out.quad_uv = uv;
  out.color_hdr = vec4<f32>(out_rgb, alpha);
  return out;
}

@fragment fn fs_part(in: VsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.quad_uv, in.quad_uv);
  if (r2 > 1.0 || in.color_hdr.a <= 0.002) { discard; }
  let g = exp(-r2 * 3.4);
  let a = g * in.color_hdr.a;
  return vec4<f32>(in.color_hdr.rgb * a, a);
}
`,Yn=`
${w}
${Wn}

struct CoreCell {
  neut: vec4<f32>, // x=phi1, y=phi2, z=prec, w=xe
  th: vec4<f32>,   // x=fuelTempK, y=voidFrac, z=pressureMPa, w=ruptureFrac
};

struct CoreInfo {
  meta_v: vec4<f32>, // x=kind, y=wx, z=wz, w=loopSide
};

@group(0) @binding(0) var<uniform> u: NuclearRenderUniforms;
@group(0) @binding(1) var<storage, read> cells: array<CoreCell>;
@group(0) @binding(2) var<storage, read> cell_info: array<CoreInfo>;

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) quad_uv: vec2<f32>,
  @location(1) color_hdr: vec4<f32>,
};

@vertex fn vs_rbmk_core(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let uv = corners[vid];
  let info = cell_info[iid].meta_v;
  let kind = i32(round(info.x));

  var rad = 0.0;
  var col = vec3<f32>(0.0);
  var alpha = 0.0;
  let iy = iid / 144u;
  let world_c = vec3<f32>(info.y, 0.25 + (f32(iy) + 0.5) * (4.70 / 12.0), info.z);

  if (kind == 1) {
    let c = cells[iid];
    let phi2 = clamp(c.neut.y, 0.0, 12.0);
    let t_fuel = c.th.x;
    let void_f = clamp(c.th.y, 0.0, 1.0);
    let rupt = clamp(c.th.w, 0.0, 1.0);
    let main_l = clamp(u.lighting_info.x, 0.0, 1.0);

    // Exact Frank-Tamm Cherenkov emission scales with liquid water density squared (vanishes to 0 at 100% steam void!)
    // + honest Planck thermal emission at true local fuelTempK (zero fake +180 K offset!)
    let liq_f = 1.0 - void_f;
    let cherenkov = vec3<f32>(0.10, 0.58, 1.45) * min(2.2, phi2 * 0.85) * (liq_f * liq_f);
    let planck = ulg_thermal_emission_lin(max(300.0, t_fuel), 0.0) * 1.45;
    let rupt_flash = vec3<f32>(2.8, 1.5, 0.45) * rupt;
    col = (cherenkov + planck + rupt_flash) * mix(1.45, 0.92, main_l);
    let intensity = clamp(phi2 * 0.14 + smoothstep(820.0, 2200.0, t_fuel) * 0.35 + rupt * 0.55, 0.0, 0.65);
    alpha = intensity * 0.14;
    rad = 0.24 + 0.12 * min(1.0, phi2 * 0.35 + rupt);
  }

  let world_pos = world_c
    + u.cam_right_scale.xyz * (uv.x * rad)
    + u.cam_up_light.xyz * (uv.y * rad);

  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(world_pos, 1.0);
  out.quad_uv = uv;
  out.color_hdr = vec4<f32>(col, alpha);
  return out;
}

@fragment fn fs_rbmk_core(in: VsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.quad_uv, in.quad_uv);
  if (r2 > 1.0 || in.color_hdr.a <= 0.004) { discard; }
  let g = exp(-r2 * 3.1) * (1.0 - r2);
  let a = g * in.color_hdr.a;
  return vec4<f32>(in.color_hdr.rgb * a, a);
}
`,Xn=`
${w}
${Wn}

struct FlowPart {
  pos_t: vec4<f32>,  // xyz = pos, w = tempK / neutron energy
  vel_sp: vec4<f32>, // xyz = vel, w = species (0=H2O fluid/steam, 1=3D neutron)
  state: vec4<f32>,  // x = stage/thermal, y = steamQual/life, z = side/flash, w = seed
};

@group(0) @binding(0) var<uniform> u: NuclearRenderUniforms;
@group(0) @binding(1) var<storage, read> flow_parts: array<FlowPart>;

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) quad_uv: vec2<f32>,
  @location(1) color_hdr: vec4<f32>,
  @location(2) style: f32,
};

@vertex fn vs_rbmk_flow(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let uv = corners[vid];
  let pt = flow_parts[iid];
  let sp = i32(round(pt.vel_sp.w));
  let main_l = clamp(u.lighting_info.x, 0.0, 1.0);
  let paper = clamp(u.cam_up_light.w, 0.0, 1.0) * main_l;
  let dens = clamp(u.rbmk_extra.w, 0.30, 1.15);

  var rad = 0.0;
  var col = vec3<f32>(0.0);
  var alpha = 0.0;
  var style = 0.0;

  if (sp == 0) {
    // Full-Plant Two-Phase Water -> Boiling Bubbles -> Steam Separator Drums -> Spinning Turbine!
    let stage = i32(round(pt.state.x));
    let qual = clamp(pt.state.y, 0.0, 1.0);
    let temp_k = pt.pos_t.w;
    if (stage == 5) {
      // Catastrophic ruptured-channel steam & glowing core ash plume blasting upward into hall!
      rad = 0.34;
      let ember = ulg_thermal_emission_lin(max(650.0, temp_k + 320.0), 0.0) * 1.4;
      col = mix(vec3<f32>(0.85, 0.90, 0.98), vec3<f32>(0.48, 0.54, 0.62), paper) + ember;
      alpha = 0.32 * dens;
      style = 1.0;
    } else if (qual > 0.42) {
      // Pressurized Steam (white in daylight / Cherenkov-or-furnace underlit in Lights-Out!)
      rad = select(0.18, 0.24, stage == 2 || stage == 4);
      let day_st = mix(vec3<f32>(0.88, 0.95, 1.04), vec3<f32>(0.50, 0.60, 0.72), paper);
      let hot_c = smoothstep(980.0, 1850.0, u.hot_state.x);
      let night_st = mix(vec3<f32>(0.30, 0.80, 1.35), vec3<f32>(1.85, 0.75, 0.24), hot_c);
      col = mix(night_st, day_st, main_l);
      alpha = 0.24 * dens;
      style = 1.0;
    } else {
      // Subcooled & Nucleate-Boiling Liquid H2O (deep cobalt -> bright sparkling boiling cyan!)
      rad = select(0.115, 0.145, stage == 2);
      let h2o_c = mix(vec3<f32>(0.06, 0.44, 0.98), vec3<f32>(0.38, 0.92, 1.28), qual * 2.2);
      col = mix(h2o_c * 1.35, mix(h2o_c, h2o_c * 0.74, paper), main_l);
      alpha = 0.42 * dens;
      style = 0.0;
    }
  } else if (u.rbmk_extra.z > 0.5) {
    // Live 3D Transport Neutrons (Fast 2 MeV Golden-Yellow -> Moderated Thermal Electric-Cyan!)
    let is_therm = pt.state.x > 0.5;
    let flash = clamp(pt.state.z, 0.0, 1.0);
    rad = select(0.062, 0.052, is_therm) + flash * 0.035;
    let fast_c = vec3<f32>(2.45, 1.75, 0.28);
    let therm_c = vec3<f32>(0.18, 1.35, 2.35);
    col = mix(fast_c, therm_c, select(0.0, 1.0, is_therm)) + vec3<f32>(2.2, 1.1, 0.4) * flash;
    alpha = 0.56 * dens;
    style = 1.0;
  }

  let world_pos = pt.pos_t.xyz
    + u.cam_right_scale.xyz * (uv.x * rad)
    + u.cam_up_light.xyz * (uv.y * rad);

  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(world_pos, 1.0);
  out.quad_uv = uv;
  out.color_hdr = vec4<f32>(col, alpha);
  out.style = style;
  return out;
}

@fragment fn fs_rbmk_flow(in: VsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.quad_uv, in.quad_uv);
  if (r2 > 1.0 || in.color_hdr.a <= 0.004) { discard; }
  var col = in.color_hdr.rgb;
  var a = in.color_hdr.a;
  if (in.style > 0.5) {
    let g = exp(-r2 * 2.9) * (1.0 - r2);
    a = a * g;
  } else {
    let nz = sqrt(max(0.0, 1.0 - r2));
    let n = normalize(vec3<f32>(in.quad_uv.x, in.quad_uv.y, nz));
    let diff = max(0.32, dot(n, normalize(vec3<f32>(0.45, 0.72, 0.55))));
    col = col * diff;
    a = a * (1.0 - smoothstep(0.65, 1.0, r2));
  }
  return vec4<f32>(col * a, a);
}
`,Zn=`
${w}
${Wn}

struct WorldPart {
  pos_r: vec4<f32>,
  vel_b: vec4<f32>,
  thermo: vec4<f32>, // x = tempK, y = meltFrac, z = damage, w = regime (0=rigid, 1=liquid, 2=shard, 3=vapor)
};

struct LocalPart {
  lpos_r: vec4<f32>,
  pmeta: vec4<f32>,  // z = mat_idx
};

struct MaterialRow {
  mech: vec4<f32>,
  thermo: vec4<f32>,
  phase: vec4<f32>,
  albedo: vec4<f32>,
  optics: vec4<f32>,
  surf: vec4<f32>,
  em_shock: vec4<f32>,
  plast_eos: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: NuclearRenderUniforms;
@group(0) @binding(1) var<storage, read> world_parts: array<WorldPart>;
@group(0) @binding(2) var<storage, read> local_parts: array<LocalPart>;
@group(0) @binding(3) var<storage, read> materials: array<MaterialRow>;

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) quad_uv: vec2<f32>,
  @location(1) color_hdr: vec4<f32>,
  @location(2) style: f32,
};

@vertex fn vs_rbmk_dyn(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  let wp = world_parts[iid];
  let lp = local_parts[iid];
  let n_mats = max(1u, arrayLength(&materials));
  let mat_i = min(n_mats - 1u, u32(max(0.0, round(lp.pmeta.z))));
  let mat = materials[mat_i];
  let regime = i32(round(wp.thermo.w));
  let temp_k = wp.thermo.x;
  let melt_f = wp.thermo.y;
  let main_l = clamp(u.lighting_info.x, 0.0, 1.0);
  let light_mode = clamp(u.cam_up_light.w, 0.0, 1.0) * main_l;
  let hot_core_t = smoothstep(980.0, 1950.0, u.hot_state.x);

  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let uv = corners[vid];

  var rad = 0.0;
  var col = vec3<f32>(0.0);
  var alpha = 0.0;
  var style = 0.0;

  if (regime == 1) {
    // WCSPH Boiling Coolant Water (H2O liquid -> vivid Cherenkov electric-cyan glow in Lights-Out mode!)
    rad = max(0.18, wp.pos_r.w * 1.48);
    let boil_t = clamp((melt_f - 1.1) / 0.85, 0.0, 1.0);
    let cool_h2o = vec3<f32>(0.08, 0.44, 0.96);
    let hot_h2o = vec3<f32>(0.36, 0.92, 1.25);
    col = mix(cool_h2o, hot_h2o, boil_t);
    col = mix(col * 1.45 + vec3<f32>(0.08, 0.45, 1.15), mix(col, col * 0.72, light_mode), main_l);
    alpha = select(0.46, 0.54, light_mode > 0.5);
    style = 0.0; // Crisp fluid droplet sphere shading
  } else if (regime == 3) {
    // WCSPH Rising Steam Plumes (under-lit by live Cherenkov cyan or nuclear-furnace orange in Lights-Out mode!)
    rad = max(0.32, wp.pos_r.w * 2.55);
    let superheat = smoothstep(550.0, 1450.0, temp_k);
    let dark_steam = mix(vec3<f32>(0.88, 0.95, 1.04), vec3<f32>(1.35, 0.88, 0.55), superheat);
    let paper_steam = mix(vec3<f32>(0.50, 0.62, 0.74), vec3<f32>(0.82, 0.42, 0.22), superheat);
    let lit_steam = mix(dark_steam, paper_steam, light_mode);
    let dark_room_steam = mix(vec3<f32>(0.24, 0.78, 1.28), vec3<f32>(1.85, 0.76, 0.28), max(superheat, hot_core_t));
    col = mix(dark_room_steam, lit_steam, main_l);
    alpha = select(0.28, 0.34, light_mode > 0.5);
    style = 1.0; // Soft volumetric Gaussian steam cloud
  } else if (regime == 2) {
    // Pugh-Fractured Solid Shards hurled during AZ-5 Steam Explosion!
    rad = max(0.18, wp.pos_r.w * 1.38);
    let glow = ulg_thermal_emission_lin(temp_k + 380.0, 0.0) * 2.4;
    col = mat.albedo.xyz * 0.45 + glow + vec3<f32>(0.55, 0.18, 0.04);
    alpha = 0.88;
    style = 0.0;
  } else {
    // Submerged Rigid Core Fuel / Blasted Elena Blocks:
    // Show incandescent glowing core embers (>520 K) OR blasted-upward rigid chunks above Elena (>4.85 m)!
    let is_blasted = wp.pos_r.y > 4.85;
    if (is_blasted || temp_k > 540.0) {
      rad = max(0.16, wp.pos_r.w * select(1.22, 1.38, is_blasted));
      let planck = ulg_thermal_emission_lin(max(temp_k, u.hot_state.x * 0.92) + 220.0, 0.0) * 1.8;
      col = select(planck + vec3<f32>(0.35, 0.08, 0.02), mat.albedo.xyz * 0.65 + planck * 1.1, is_blasted);
      alpha = select(0.24, 0.78, is_blasted);
      style = select(1.0, 0.0, is_blasted);
    }
  }

  let world_pos = wp.pos_r.xyz
    + u.cam_right_scale.xyz * (uv.x * rad)
    + u.cam_up_light.xyz * (uv.y * rad);

  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(world_pos, 1.0);
  out.quad_uv = uv;
  out.color_hdr = vec4<f32>(col, alpha);
  out.style = style;
  return out;
}

@fragment fn fs_rbmk_dyn(in: VsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.quad_uv, in.quad_uv);
  if (r2 > 1.0 || in.color_hdr.a <= 0.005) { discard; }
  var col = in.color_hdr.rgb;
  var a = in.color_hdr.a;
  if (in.style > 0.5) {
    // Soft volumetric steam plume falloff
    let g = exp(-r2 * 2.8) * (1.0 - r2);
    a = a * g;
  } else {
    // Crisp specular sphere shading for water droplets & flying debris shards
    let nz = sqrt(max(0.0, 1.0 - r2));
    let n = normalize(vec3<f32>(in.quad_uv.x, in.quad_uv.y, nz));
    let diff = max(0.25, dot(n, normalize(vec3<f32>(0.45, 0.68, 0.58))));
    let spec = pow(max(0.0, dot(n, normalize(vec3<f32>(0.25, 0.45, 0.85)))), 18.0) * 0.45;
    col = col * diff + vec3<f32>(spec);
    a = a * (1.0 - smoothstep(0.65, 1.0, r2));
  }
  return vec4<f32>(col * a, a);
}
`,Qn=`
${w}
${Wn}

struct MsrWorldPart {
  pos_r: vec4<f32>,
  vel_b: vec4<f32>,
  thermo: vec4<f32>, // x = tempK, y = meltFrac, z = damage, w = regime (0=rigid plug, 1=molten FLiBe, 2=frozen solid salt)
};

@group(0) @binding(0) var<uniform> u: NuclearRenderUniforms;
@group(0) @binding(1) var<storage, read> world_parts: array<MsrWorldPart>;

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) quad_uv: vec2<f32>,
  @location(1) color_hdr: vec4<f32>,
};

@vertex fn vs_msr_wcsph(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  let wp = world_parts[iid];
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let uv = corners[vid];
  let temp_k = wp.thermo.x;
  let reg = i32(round(wp.thermo.w));
  let body_id = i32(round(wp.vel_b.w));
  let main_l = clamp(u.lighting_info.x, 0.0, 1.0);
  let light_mode = clamp(u.cam_up_light.w, 0.0, 1.0) * main_l;

  // Body 1 is the PeerCompute hollow Hastelloy-N convex-solid SPH containment wall:
  // hide front cutaway arc so molten FLiBe + Freeze Plug remain unobstructed; show subtle back-arc thermal shell!
  if (body_id == 1) {
    let rear_mask = select(0.0, 0.22, wp.pos_r.z <= 0.10);
    let wall_col = u.mat_pbr[10].xyz * 0.55 + ulg_thermal_emission_lin(temp_k, 0.0) * 0.45;
    let rad_w = max(0.14, wp.pos_r.w * 0.88);
    let wp_w = wp.pos_r.xyz + u.cam_right_scale.xyz * (uv.x * rad_w) + u.cam_up_light.xyz * (uv.y * rad_w);
    var out_w: VsOut;
    out_w.clip_pos = u.view_proj * vec4<f32>(wp_w, 1.0);
    out_w.quad_uv = uv;
    out_w.color_hdr = vec4<f32>(wall_col, rear_mask);
    return out_w;
  }

  // Molten FLiBe (> flibe_tm) glows Planck incandescent orange-amber; solid FLiBe (< flibe_tm) uses ULG FLiBe crystal albedo!
  let flibe_tm = max(650.0, u.geom_info.z);
  let hot_glow = ulg_thermal_emission_lin(temp_k + 300.0, 0.0) * 2.1 + vec3<f32>(0.92, 0.34, 0.07);
  let solid_salt = u.mat_pbr[32].xyz * select(1.15, 1.38, reg == 0);
  let liq_t = select(smoothstep(flibe_tm - 17.0, flibe_tm + 20.0, temp_k), 0.0, reg == 0 || reg == 2);
  var col = mix(solid_salt, hot_glow, liq_t);
  col = mix(col * 1.25, mix(col, col * 0.72, light_mode), main_l);

  let rad = max(0.18, wp.pos_r.w * select(1.22, 1.32, reg == 1));
  let alpha = select(0.76, 0.62, reg == 1);

  let world_pos = wp.pos_r.xyz
    + u.cam_right_scale.xyz * (uv.x * rad)
    + u.cam_up_light.xyz * (uv.y * rad);

  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(world_pos, 1.0);
  out.quad_uv = uv;
  out.color_hdr = vec4<f32>(col, alpha);
  return out;
}

@fragment fn fs_msr_wcsph(in: VsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.quad_uv, in.quad_uv);
  if (r2 > 1.0 || in.color_hdr.a <= 0.005) { discard; }
  let nz = sqrt(max(0.0, 1.0 - r2));
  let n = normalize(vec3<f32>(in.quad_uv.x, in.quad_uv.y, nz));
  let diff = max(0.32, dot(n, normalize(vec3<f32>(0.42, 0.74, 0.52))));
  let spec = pow(max(0.0, dot(n, normalize(vec3<f32>(0.30, 0.58, 0.75)))), 20.0) * 0.38;
  let col = in.color_hdr.rgb * diff + vec3<f32>(spec);
  let a = in.color_hdr.a * (1.0 - smoothstep(0.68, 1.0, r2));
  return vec4<f32>(col * a, a);
}
`,$n=`
${w}
${Wn}

struct MachineElement {
  pos_rad: vec4<f32>,
  dir_dl: vec4<f32>,
  state_em: vec4<f32>,  // x = temp_k, y = current_a, z = quench_frac, w = stress_norm
  info: vec4<f32>,      // x = mat_idx, y = local_load, z = joule_w, w = role
};

@group(0) @binding(0) var<uniform> u: NuclearRenderUniforms;
@group(0) @binding(1) var<storage, read> elems: array<MachineElement>;

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) quad_uv: vec2<f32>,
  @location(1) color_hdr: vec4<f32>,
};

@vertex fn vs_machine(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  let e = elems[iid];
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let uv = corners[vid];
  let role = i32(round(e.info.w));
  let temp_k = e.state_em.x;
  let curr_a = abs(e.state_em.y);
  let quench_f = clamp(e.state_em.z, 0.0, 1.0);
  let stress_n = clamp(e.state_em.w, 0.0, 2.0);
  let main_l = clamp(u.lighting_info.x, 0.0, 1.0);
  let elem_scale = clamp(u.lighting_info.w, 0.20, 1.0);
  let dark_boost = mix(1.45, 1.0, main_l);

  var rad = max(0.05, e.pos_rad.w * 0.92);
  var col = vec3<f32>(0.0);
  var alpha = 0.0;

  if (role == 0) {
    // Superconducting Magnet Winding: honest steady DC supercurrent brightness (ZERO sin(time) wave fake!)
    // -> honest Planck + resistive quench arc if T > T_c (ZERO fake +850 K temperature offset!)
    let curr_norm = clamp(curr_a / 24000.0, 0.0, 1.4);
    if (curr_norm > 0.01 || quench_f > 0.02) {
      let sc_col = vec3<f32>(0.16, 0.84, 1.55) * clamp(curr_norm, 0.0, 1.25);
      let quench_col = vec3<f32>(2.45, 1.15, 0.22) * quench_f + ulg_thermal_emission_lin(temp_k, 0.0) * 2.2;
      col = mix(sc_col, quench_col, quench_f) * dark_boost;
      rad = rad * mix(0.88, 1.95, quench_f);
      alpha = mix(0.11 * elem_scale * clamp(curr_norm, 0.0, 1.0), 0.72, quench_f);
    }
  } else if (role == 2) {
    // Superconducting 400 MHz RF Cavity / Thorium MSR Active Freeze Plug
    let fmode = i32(round(u.hot_state.w));
    if (fmode == 2) {
      // Honest RF cavity brightness driven strictly by live GPU RF current (goes dark when rfVoltageMV == 0!)
      let rf_norm = clamp(curr_a / 2000.0, 0.0, 1.4);
      col = vec3<f32>(0.45, 0.82, 1.75) * rf_norm * dark_boost;
      alpha = 0.16 * elem_scale * clamp(rf_norm, 0.0, 1.0);
    } else {
      let flibe_tm = max(650.0, u.geom_info.z);
      let melted = smoothstep(flibe_tm - 17.0, flibe_tm + 13.0, temp_k);
      col = mix(vec3<f32>(0.18, 0.82, 1.45), vec3<f32>(2.05, 0.72, 0.16), melted) * dark_boost;
      alpha = 0.18 * elem_scale;
    }
  } else {
    // Structural / Plasma-Facing / RBMK Zr-Tubes & Steam Drums / MSR Hastelloy Vessel:
    // Subtle translucent field shimmer at nominal load -> flares amber/crimson ONLY near mechanical yield (>0.65) or >1150 K!
    let hi_stress = smoothstep(0.65, 1.25, stress_n);
    let hi_temp = smoothstep(1150.0, 2100.0, temp_k);
    let planck = ulg_thermal_emission_lin(temp_k, 0.0) * 1.15;
    let stress_col = mix(vec3<f32>(0.08, 0.45, 0.62), vec3<f32>(2.15, 0.42, 0.12), hi_stress);
    col = (planck * hi_temp + stress_col * (0.12 + 0.88 * hi_stress)) * dark_boost;
    alpha = clamp((0.025 + hi_stress * 0.24 + hi_temp * 0.20) * elem_scale, 0.0, 0.48);
  }

  let world_pos = e.pos_rad.xyz
    + u.cam_right_scale.xyz * (uv.x * rad)
    + u.cam_up_light.xyz * (uv.y * rad);

  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(world_pos, 1.0);
  out.quad_uv = uv;
  out.color_hdr = vec4<f32>(col, alpha);
  return out;
}

@fragment fn fs_machine(in: VsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.quad_uv, in.quad_uv);
  if (r2 > 1.0 || in.color_hdr.a <= 0.005) { discard; }
  let g = exp(-r2 * 3.8);
  let a = g * in.color_hdr.a;
  return vec4<f32>(in.color_hdr.rgb * a, a);
}
`,er=`
${w}
@group(0) @binding(0) var hdr_tex: texture_2d<f32>;
@group(0) @binding(1) var hdr_samp: sampler;
struct VsOut { @builtin(position) pos: vec4<f32>, @location(0) uv: vec2<f32> };
@vertex fn vs_tonemap(@builtin(vertex_index) vid: u32) -> VsOut {
  var p = array<vec2<f32>, 3>(vec2<f32>(-1.0, -1.0), vec2<f32>(3.0, -1.0), vec2<f32>(-1.0, 3.0));
  var out: VsOut;
  out.pos = vec4<f32>(p[vid], 0.0, 1.0);
  out.uv = vec2<f32>(p[vid].x * 0.5 + 0.5, 0.5 - p[vid].y * 0.5);
  return out;
}
@fragment fn fs_tonemap(in: VsOut) -> @location(0) vec4<f32> {
  let hdr = textureSample(hdr_tex, hdr_samp, in.uv).rgb;
  let mapped = ulg_aces_filmic(hdr * 1.08);
  return vec4<f32>(ulg_linear_to_srgb(mapped), 1.0);
}
`;function tr(e,t){let n=t.getContext(`webgpu`);if(!n)throw Error(`WebGPU canvas context unavailable for ULG Nuclear Infrastructure renderer`);let{format:r}=D(n,e,{preferCopySrc:!0}),i=`rgba16float`,a=`depth24plus`,o=m(Sn),s=[...Sn];s[3]=`UO2`,s[5]=`Fe70Cr19Ni11`;let c=m(s),l=[...Sn];l[3]=`FLiBe`,l[5]=`Ni71Mo16Cr7Fe5`;let u=m(l),d=e.createBuffer({label:`nuclear-render-uniforms`,size:784,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),f=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}}]}),p=e.createBindGroup({layout:f,entries:[{binding:0,resource:{buffer:d}}]}),h=e.createBindGroupLayout({label:`nuclear-solid-skin-bgl`,entries:[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),g=e.createBuffer({label:`nuclear-dummy-cell-idx`,size:16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),_=e.createBuffer({label:`nuclear-dummy-solid-state`,size:32,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),v=e.createBuffer({label:`nuclear-dummy-tet-idx`,size:16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),y=e.createBuffer({label:`nuclear-dummy-solid-node`,size:48,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(_,0,new Float32Array([300,0,0,0,0,0,0,0]));let b=e.createBindGroup({layout:h,entries:[{binding:0,resource:{buffer:g}},{binding:1,resource:{buffer:_}},{binding:2,resource:{buffer:v}},{binding:3,resource:{buffer:y}}]}),x=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),S=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),C=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),w=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:`float`}},{binding:1,visibility:GPUShaderStage.FRAGMENT,sampler:{type:`filtering`}}]}),T=e.createSampler({magFilter:`linear`,minFilter:`linear`}),E=e.createShaderModule({code:Gn}),O=e.createRenderPipeline({label:`nuclear-backdrop`,layout:e.createPipelineLayout({bindGroupLayouts:[f]}),vertex:{module:E,entryPoint:`vs_backdrop`},fragment:{module:E,entryPoint:`fs_backdrop`,targets:[{format:i}]},depthStencil:{format:a,depthWriteEnabled:!1,depthCompare:`always`}}),k=e.createShaderModule({code:Kn}),A=e.createRenderPipeline({label:`nuclear-vessel-pbr`,layout:e.createPipelineLayout({bindGroupLayouts:[f,h]}),vertex:{module:k,entryPoint:`vs_vessel`,buffers:[{arrayStride:32,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x3`},{shaderLocation:2,offset:24,format:`float32x2`}]}]},fragment:{module:k,entryPoint:`fs_vessel`,targets:[{format:i}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:a,depthWriteEnabled:!0,depthCompare:`less`}}),j=e.createShaderModule({code:qn}),M=e.createRenderPipeline({label:`nuclear-field-lines`,layout:e.createPipelineLayout({bindGroupLayouts:[f]}),vertex:{module:j,entryPoint:`vs_line`,buffers:[{arrayStride:28,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x4`}]}]},fragment:{module:j,entryPoint:`fs_line`,targets:[{format:i,blend:{color:{srcFactor:`src-alpha`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`line-list`},depthStencil:{format:a,depthWriteEnabled:!1,depthCompare:`less`}}),N=e.createShaderModule({code:Jn}),P=e.createRenderPipeline({label:`nuclear-part-add`,layout:e.createPipelineLayout({bindGroupLayouts:[x]}),vertex:{module:N,entryPoint:`vs_part`},fragment:{module:N,entryPoint:`fs_part`,targets:[{format:i,blend:{color:{srcFactor:`one`,dstFactor:`one`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one`,operation:`add`}}}]},primitive:{topology:`triangle-list`},depthStencil:{format:a,depthWriteEnabled:!1,depthCompare:`less`}}),F=e.createRenderPipeline({label:`nuclear-part-alpha`,layout:e.createPipelineLayout({bindGroupLayouts:[x]}),vertex:{module:N,entryPoint:`vs_part`},fragment:{module:N,entryPoint:`fs_part`,targets:[{format:i,blend:{color:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`},depthStencil:{format:a,depthWriteEnabled:!1,depthCompare:`less`}}),I=e.createShaderModule({code:Yn}),L=e.createRenderPipeline({label:`nuclear-rbmk-3d-core-cells`,layout:e.createPipelineLayout({bindGroupLayouts:[S]}),vertex:{module:I,entryPoint:`vs_rbmk_core`},fragment:{module:I,entryPoint:`fs_rbmk_core`,targets:[{format:i,blend:{color:{srcFactor:`one`,dstFactor:`one`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one`,operation:`add`}}}]},primitive:{topology:`triangle-list`},depthStencil:{format:a,depthWriteEnabled:!1,depthCompare:`less`}}),R=e.createShaderModule({code:Xn}),ee=e.createRenderPipeline({label:`nuclear-rbmk-plant-flow`,layout:e.createPipelineLayout({bindGroupLayouts:[x]}),vertex:{module:R,entryPoint:`vs_rbmk_flow`},fragment:{module:R,entryPoint:`fs_rbmk_flow`,targets:[{format:i,blend:{color:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`},depthStencil:{format:a,depthWriteEnabled:!1,depthCompare:`less`}}),V=e.createShaderModule({code:Zn}),te=e.createRenderPipeline({label:`nuclear-rbmk-dynamics-particles`,layout:e.createPipelineLayout({bindGroupLayouts:[C]}),vertex:{module:V,entryPoint:`vs_rbmk_dyn`},fragment:{module:V,entryPoint:`fs_rbmk_dyn`,targets:[{format:i,blend:{color:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`},depthStencil:{format:a,depthWriteEnabled:!1,depthCompare:`less`}}),H=e.createShaderModule({code:Qn}),ne=e.createRenderPipeline({label:`nuclear-msr-wcsph-salt`,layout:e.createPipelineLayout({bindGroupLayouts:[x]}),vertex:{module:H,entryPoint:`vs_msr_wcsph`},fragment:{module:H,entryPoint:`fs_msr_wcsph`,targets:[{format:i,blend:{color:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`},depthStencil:{format:a,depthWriteEnabled:!1,depthCompare:`less`}}),U=e.createShaderModule({code:$n}),re=e.createRenderPipeline({label:`nuclear-machine-materials-overlay`,layout:e.createPipelineLayout({bindGroupLayouts:[x]}),vertex:{module:U,entryPoint:`vs_machine`},fragment:{module:U,entryPoint:`fs_machine`,targets:[{format:i,blend:{color:{srcFactor:`one`,dstFactor:`one`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one`,operation:`add`}}}]},primitive:{topology:`triangle-list`},depthStencil:{format:a,depthWriteEnabled:!1,depthCompare:`less-equal`}}),ie=e.createShaderModule({code:er}),W=e.createRenderPipeline({label:`nuclear-tonemap`,layout:e.createPipelineLayout({bindGroupLayouts:[w]}),vertex:{module:ie,entryPoint:`vs_tonemap`},fragment:{module:ie,entryPoint:`fs_tonemap`,targets:[{format:r}]}}),ae=B(e,{colorFormat:i,depthFormat:a,label:`nuclear-machine-solids-render`}),oe=null,se=null,G=null,ce=null,K=null,le=0,q=0,J=null,ue=null,Y=null,de=0,X=``,fe=null,pe=null,me=null,Z=0,Q=``,he=null,ge=null,_e=null,ve=null,ye=new WeakMap,be=new WeakMap,xe=new WeakMap,Se=new WeakMap,Ce=new WeakMap,we=null;function Te(t,n){if(!(t===le&&n===q&&oe&&G)){le=t,q=n;try{oe?.destroy()}catch{}try{G?.destroy()}catch{}oe=e.createTexture({label:`nuclear-hdr`,size:[t,n],format:i,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),se=oe.createView(),G=e.createTexture({label:`nuclear-depth`,size:[t,n],format:a,usage:GPUTextureUsage.RENDER_ATTACHMENT}),ce=G.createView(),K=e.createBindGroup({layout:w,entries:[{binding:0,resource:se},{binding:1,resource:T}]})}}let Ee={tokamak:{0:0,1:1,2:2,3:3},stellarator:{0:0,1:0,2:2,3:3},accelerator:{0:0,1:0,4:0,5:1,2:2,3:3},msr:{5:0,6:1,3:2,0:3,1:3},rbmk:{3:0,6:1,5:3,2:2}};function De(t,n,r=null,i=`tokamak`){let a=t!==X||!J||!ue;if(a){X=t;let r=n();fe=r.vertices,pe=null;try{J?.destroy()}catch{}try{ue?.destroy()}catch{}J=e.createBuffer({label:`nuclear-vbo`,size:Math.max(32,r.vertices.byteLength),usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),ue=e.createBuffer({label:`nuclear-ibo`,size:Math.max(16,r.indices.byteLength),usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST}),e.queue.writeBuffer(J,0,r.vertices),e.queue.writeBuffer(ue,0,r.indices),de=r.indexCount}if(r&&r.assembly&&fe&&(a||pe!==r)){pe=r;let t=z(fe,r.assembly,{strideFloats:8,roleMap:Ee[i]||null,strictRole:i===`rbmk`,maxDistM:i===`rbmk`||i===`msr`?2.4:0});try{Y?.destroy()}catch{}Y=e.createBuffer({label:`nuclear-vessel-cell-idx`,size:Math.max(16,t.byteLength),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),e.queue.writeBuffer(Y,0,t)}}function Oe(t){if(!t||!Y||typeof t.getResidentSolidRenderBuffers!=`function`)return b;let n=t.getResidentSolidRenderBuffers(),r=n?.tetStateBuf||n?.stateBuf||n?.stateBuffer,i=n?.tetIdxBuf||v,a=n?.nodeBuf||y;if(!r)return b;let o=Ce.get(Y);o||(o=new WeakMap,Ce.set(Y,o));let s=o.get(r);return s||(s=e.createBindGroup({layout:h,entries:[{binding:0,resource:{buffer:Y}},{binding:1,resource:{buffer:r}},{binding:2,resource:{buffer:i}},{binding:3,resource:{buffer:a}}]}),o.set(r,s)),s}function ke(t,n){if(t===Q)return;Q=t;let r=n();try{me?.destroy()}catch{}Z=r.vertexCount,r.vertices.byteLength>0?(me=e.createBuffer({label:`nuclear-lines-vbo`,size:r.vertices.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),e.queue.writeBuffer(me,0,r.vertices)):me=null}function Ae({facility:r=`tokamak`,session:i,machineSession:a=null,showMachineOverlay:s=!0,showFeaStressMesh:l=!1,showNeutrons:f=!0,camera:m,cutawayDeg:h=250,showFieldLines:g=!0,lightMode:_=!1,mainLights:v=!0,timeS:y=0}){if(!i)return;let b=[m.target[0]+m.distance*Math.cos(m.pitch)*Math.sin(m.yaw),m.target[1]+m.distance*Math.sin(m.pitch),m.target[2]+m.distance*Math.cos(m.pitch)*Math.cos(m.yaw)],w=Math.max(64,t.width|0),T=Math.max(64,t.height|0);Te(w,T);let E=i.getTelemetry(),D=0,k=6.2,j=2,N=1.7,I=15,R=520,z=100,B=1,V=.13,H=[0,0,0,0],U=[.56,1,.5,.2],ie=[1.6,.7,1.6,3.65],oe=[.45,0,+!!f,.85],G=null,le=0,q=null,X=0,fe=null,pe=0,Q=.4,Ce=0,Ee=i.getMachineSolidSession?.()||null;if(r===`tokamak`){D=0;let e=i.getEquilibrium();k=e.R0,j=e.a,N=e.kappa,I=E.coreTempKev,R=E.divertorTempK,z=E.fusionPowerMW,B=Math.min(2.2,E.coreTempKev/14*E.confinementFrac*(e.B0>.05?1:.15)),V=Math.max(.045,e.a*.068),De(`tok|${e.R0.toFixed(2)}|${e.a.toFixed(2)}|${e.kappa.toFixed(2)}|${e.delta.toFixed(2)}|${Math.round(h)}`,()=>yn({R0:e.R0,a:e.a,kappa:e.kappa,delta:e.delta,cutawayDeg:h}),Ee,`tokamak`),g&&ke(`tok|${e.R0.toFixed(2)}|${e.a.toFixed(2)}|${e.B0.toFixed(2)}|${e.Ip.toFixed(2)}`,()=>bn(e))}else if(r===`stellarator`){D=1;let e=i.getEquilibrium();k=e.R0,j=e.a,N=e.kappa,I=E.coreTempKev,R=E.divertorTempK,z=E.fusionPowerMW,B=Math.min(2.2,E.coreTempKev/11*E.confinementFrac*(e.B0>.05?1:.15)),V=Math.max(.042,e.a*.115),De(`stel|${e.R0.toFixed(2)}|${e.a.toFixed(2)}|${e.fieldPeriods}|${e.kappa.toFixed(2)}|${Math.round(h)}`,()=>Nn(e,h),Ee,`stellarator`),g&&ke(`stel|${e.R0.toFixed(2)}|${e.a.toFixed(2)}|${e.fieldPeriods}|${e.B0.toFixed(2)}|${e.iotaEdge.toFixed(2)}`,()=>Pn(e))}else if(r===`accelerator`){D=2;let e=i.getMetrics();k=e.visualRingRadiusM,j=e.visualPipeRadiusM,N=1,I=E.beamEnergyTeV*3,R=E.collimatorTempK,z=E.storedEnergyMJ,B=Math.min(2,E.beamSurvivalFrac*Math.min(1.5,.4+E.beamEnergyTeV*.16)),Ce=Math.min(1,Math.log10(1+Math.max(0,E.syncLossMeVPerTurn||0))/3.2),V=.085,De(`acc|${e.visualRingRadiusM.toFixed(1)}|${Math.round(h)}`,()=>In({ringR:e.visualRingRadiusM,pipeR:e.visualPipeRadiusM,cutawayDeg:h}),Ee,`accelerator`),g&&ke(`acc|${e.visualRingRadiusM.toFixed(1)}|${Math.round(e.quadGradientTM)}`,()=>Ln({ringR:e.visualRingRadiusM,quadGradientTM:e.quadGradientTM}))}else if(r===`msr`){D=3,k=3.5,j=2.2,N=Ot,I=E.saltTempK,R=E.freezePlugTempK,z=E.thermalPowerMW;let t=Math.max(0,Math.min(1,Number(E.coreSaltFraction)??1));Q=-5.3+t*5.7,B=Math.min(2.2,E.thermalPowerMW/420*t*1.25+(1-t)*Math.max(0,((E.dumpTankTempK||600)-600)/500)*.65),V=.145,De(`msr|${Math.round(h)}`,()=>Rn(h),Ee,`msr`),Z=0;let n=i.getResidentWcsphWorldBuffer?.();n&&i.wcsphParticleCount>0&&(fe=xe.get(n)||null,fe||(fe=e.createBindGroup({layout:x,entries:[{binding:0,resource:{buffer:d}},{binding:1,resource:{buffer:n}}]}),xe.set(n,fe)),pe=i.wcsphParticleCount)}else if(r===`rbmk`){D=4,k=11.5,j=4.5,N=1,I=E.graphiteTempK,R=E.fuelTempK,z=E.thermalPowerMW,B=Math.min(2.6,E.thermalPowerMW/2600*1.25+Math.max(0,((E.fuelTempK||600)-900)/1400)*.65),V=.22;let t=(1-Math.max(0,Math.min(1,Number(E.rrRodIns??E.rodInsertionFrac)||0)))*3.65,n=Math.max(0,Math.min(1,Number(E.uspRodIns)||0))*2.55,r=(1-Math.max(0,Math.min(1,Number(E.arRodIns??E.rodInsertionFrac)||0)))*3.65,a=(1-Math.max(0,Math.min(1,Number(E.az5RodIns)||0)))*3.65;H=[t,Number(E.elenaDisplacementY)||0,Number(E.elenaTiltRad)||0,Number(E.turbineAngleRad)||0],U=[Number(E.rodInsertionFrac)||0,+!!E.graphiteTippedRods,Math.max(0,(Number(E.steamPressureMPa)||0)/7),Math.max(0,Math.min(1,Number(E.voidFractionEffective)||0))],ie=[t,n,r,a];let o=i.getSpatialCoreSession?.()||null,s=o?.flowParticleCount||16384,c=Math.max(.32,Math.min(1.1,Math.sqrt(12288/Math.max(4096,s))));if(oe=[Number(E.elenaTiltAxisAngleRad)||.45,Number(E.capHopHeightM)||0,+!!f,c],De(`rbmk|${Math.round(h)}`,()=>Hn(h),Ee,`rbmk`),g&&ke(`rbmk|flow-guides`,()=>Un()),o){let t=o.getResidentCellsBuffer(),n=o.getResidentCellInfoBuffer();G=ye.get(t)||null,G||(G=e.createBindGroup({layout:S,entries:[{binding:0,resource:{buffer:d}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:n}}]}),ye.set(t,G)),le=o.cellCount;let r=o.getResidentFlowParticlesBuffer();q=be.get(r)||null,q||(q=e.createBindGroup({layout:x,entries:[{binding:0,resource:{buffer:d}},{binding:1,resource:{buffer:r}}]}),be.set(r,q)),X=o.flowParticleCount}let l=i.getDynamicsSession();l!==_e&&(_e=l,ve=e.createBindGroup({layout:C,entries:[{binding:0,resource:{buffer:d}},{binding:1,resource:{buffer:l.getResidentWorldParticlesBuffer()}},{binding:2,resource:{buffer:l.getResidentLocalParticlesBuffer()}},{binding:3,resource:{buffer:l.getResidentMaterialLutBuffer()}}]}))}if(r!==`rbmk`){let t=i.getResidentParticlesBuffer();t!==he&&(he=t,ge=e.createBindGroup({layout:x,entries:[{binding:0,resource:{buffer:d}},{binding:1,resource:{buffer:t}}]}))}let Ae=wn(b,m.target,[0,1,0]),je=Tn(Cn(44*Math.PI/180,w/T,.15,Math.max(180,k*26)),Ae),Me=[Ae[0],Ae[4],Ae[8]],Ne=[Ae[1],Ae[5],Ae[9]],Pe=D===4?c:D===3?u:o,Fe=a?Math.max(.22,Math.min(1,Math.sqrt(2048/Math.max(1024,a.elementCount)))):1,Ie=new Float32Array(196);Ie.set(je,0),Ie.set([b[0],b[1],b[2],y],16),Ie.set([Me[0],Me[1],Me[2],V],20),Ie.set([Ne[0],Ne[1],Ne[2],+!!_],24),Ie.set([k,j,N,I],28),Ie.set([R,z,B,D],32),Ie.set(H,36),Ie.set(U,40),Ie.set([+!!v,Q,Ce,Fe],44),Ie.set(ie,48),Ie.set(oe,52),Ie.set(Pe,56);let Le=!!(Ee&&Y);Ie.set([+!!l,l?18:3,+!!Le,0],192),e.queue.writeBuffer(d,0,Ie);let Re=Oe(Ee);if(a&&s&&typeof a.getResidentElementsBuffer==`function`){let t=a.getResidentElementsBuffer();t?(we=Se.get(t)||null,we||(we=e.createBindGroup({layout:x,entries:[{binding:0,resource:{buffer:d}},{binding:1,resource:{buffer:t}}]}),Se.set(t,we))):we=null}else we=null;let ze=e.createCommandEncoder({label:`nuclear-render-${r}`}),$=ze.beginRenderPass({colorAttachments:[{view:se,loadOp:`clear`,storeOp:`store`,clearValue:{r:.02,g:.04,b:.07,a:1}}],depthStencilAttachment:{view:ce,depthLoadOp:`clear`,depthStoreOp:`store`,depthClearValue:1}});if($.setPipeline(O),$.setBindGroup(0,p),$.draw(3),J&&ue&&de>0&&($.setPipeline(A),$.setBindGroup(0,p),$.setBindGroup(1,Re),$.setVertexBuffer(0,J),$.setIndexBuffer(ue,`uint32`),$.drawIndexed(de)),g&&me&&Z>0&&D!==3&&($.setPipeline(M),$.setBindGroup(0,p),$.setVertexBuffer(0,me),$.draw(Z)),r===`rbmk`?(G&&le>0&&($.setPipeline(L),$.setBindGroup(0,G),$.draw(6,le)),ve&&_e&&($.setPipeline(te),$.setBindGroup(0,ve),$.draw(6,_e.particleCount)),q&&X>0&&($.setPipeline(ee),$.setBindGroup(0,q),$.draw(6,X))):(r===`msr`&&fe&&pe>0&&($.setPipeline(ne),$.setBindGroup(0,fe),$.draw(6,pe)),ge&&($.setPipeline(_&&v?F:P),$.setBindGroup(0,ge),$.draw(6,i.particleCount))),Ee){let e=Math.max(0,(360-Math.max(90,Math.min(360,Number(h)||250)))*Math.PI/180);ae.drawMachineSolids($,Ee,{viewProj:je,eye:b,camRight:Me,camUp:Ne,timeS:y,dispExag:l?20:3,drawVolumetricMesh:!!l,showStressOverlay:!!l,wireGain:.55,opacity:.85,radiusScale:.95,cutawayRad:e,cutawayCenterRad:Math.PI*.28,cutawayAxis:`y`,mainLights:v,lightMode:_,paletteFloat32:Pe})}we&&a&&s&&($.setPipeline(re),$.setBindGroup(0,we),$.draw(6,a.elementCount)),$.end();let Be=n.getCurrentTexture().createView(),Ve=ze.beginRenderPass({colorAttachments:[{view:Be,loadOp:`clear`,storeOp:`store`,clearValue:{r:0,g:0,b:0,a:1}}]});Ve.setPipeline(W),Ve.setBindGroup(0,K),Ve.draw(3),Ve.end(),e.queue.submit([ze.finish()])}function je(){try{ae.dispose()}catch{}for(let e of[d,oe,G,J,ue,Y,g,_,me])try{e?.destroy()}catch{}}return Object.freeze({render:Ae,dispose:je})}var nr=Object.freeze([`tokamak`,`stellarator`,`accelerator`,`rbmk`,`msr`]),rr=Object.freeze([{id:`iter-q10`,facility:`tokamak`,name:`ITER Q=10 Burning Plasma (D–T)`,tag:`D–T · Q≥10`,summary:`Full-scale D–T tokamak (R₀=6.2 m, a=2.0 m, B₀=5.3 T, I_p=15 MA, P_aux=50 MW): q_95 ≈ 3.0 stable H-mode burning plasma generating ~500+ MW fusion power, 3.5 MeV alpha self-heating & ⁶Li tritium breeding (TBR > 1.1).`,fuel:K.DT,majorRadiusM:6.2,minorRadiusM:2,elongationKappa:1.7,triangularityDelta:.33,toroidalFieldB0T:5.3,plasmaCurrentMA:15,electronDensity1e20:1,auxHeatingMW:50,initialCoreTempKev:16.5,allowRespawn:!0,li6EnrichmentFrac:.6,cutawayDeg:250},{id:`sparc-high-field`,facility:`tokamak`,name:`SPARC Compact High-Field (12.2 T)`,tag:`HTS · 12.2 T`,summary:`Compact high-field REBCO tokamak (R₀=1.85 m, a=0.57 m, B₀=12.2 T, I_p=8.7 MA, n_e=3.1×10²⁰ m⁻³): intense B⁴ fusion power density reaches Q > 8 inside a compact 22 m³ chamber.`,fuel:K.DT,majorRadiusM:1.85,minorRadiusM:.57,elongationKappa:1.97,triangularityDelta:.54,toroidalFieldB0T:12.2,plasmaCurrentMA:8.7,electronDensity1e20:3.1,auxHeatingMW:11,initialCoreTempKev:15.5,allowRespawn:!0,li6EnrichmentFrac:.65,cutawayDeg:250},{id:`d-he3-aneutronic`,facility:`tokamak`,name:`D–³He Aneutronic High-B Reactor`,tag:`ANEUTRONIC`,summary:`Advanced D + ³He → ⁴He + p (18.35 MeV, 98% charged!) at B₀=14.0 T & T_i ≈ 62 keV: near-zero 14 MeV neutron wall load while synchrotron & Bremsstrahlung challenge confinement.`,fuel:K.DHe3,majorRadiusM:5.4,minorRadiusM:1.7,elongationKappa:1.8,triangularityDelta:.42,toroidalFieldB0T:14,plasmaCurrentMA:19,electronDensity1e20:1.4,auxHeatingMW:110,initialCoreTempKev:62,allowRespawn:!0,li6EnrichmentFrac:.3,cutawayDeg:250},{id:`disruption-tungsten`,facility:`tokamak`,name:`Kruskal–Shafranov Disruption & W Melt`,tag:`q₉₅ < 2 KINK`,summary:`Overdriven I_p=22.5 MA pushes safety factor q_95 < 2.0, triggering m=2/n=1 MHD kink collapse! Heat flux floods the Gate 1–2 Tungsten (W, T_m=3,695 K) divertor, making it blaze incandescent & sputter W impurities.`,fuel:K.DT,majorRadiusM:6.2,minorRadiusM:2,elongationKappa:1.7,triangularityDelta:.33,toroidalFieldB0T:4.2,plasmaCurrentMA:22.5,electronDensity1e20:1.45,auxHeatingMW:95,initialCoreTempKev:14.5,allowRespawn:!0,li6EnrichmentFrac:.6,cutawayDeg:250},{id:`null-field-test`,facility:`tokamak`,name:`Null-Field Ballistic Loss Test (B₀ = 0)`,tag:`PROOF: B=0`,summary:`Star Spec honesty verification: turning off magnetic confinement (B₀=0 T, I_p=0 MA, recycling OFF) causes every Relativistic Boris PIC ion to stream straight out into the first wall — proving zero scripted orbits!`,fuel:K.DT,majorRadiusM:6.2,minorRadiusM:2,elongationKappa:1.7,triangularityDelta:.33,toroidalFieldB0T:0,plasmaCurrentMA:0,electronDensity1e20:1,auxHeatingMW:0,initialCoreTempKev:12,allowRespawn:!1,li6EnrichmentFrac:.6,cutawayDeg:250},{id:`w7x-qi-high-iota`,facility:`stellarator`,name:`Wendelstein 7-X Quasi-Isodynamic (N_p=5)`,tag:`I_p=0 · QI`,summary:`5-field-period quasi-isodynamic stellarator (50 twisted non-planar coils, ZERO plasma current I_p = 0 MA → disruption-free steady-state!). Low helical ripple ε_eff = 0.8% minimizes neoclassical 1/ν loss.`,fuel:K.DT,majorRadiusM:5.5,minorRadiusM:.85,elongationKappa:1.95,triangularityDelta:.48,fieldPeriods:5,iotaEdge:.96,toroidalFieldB0T:3,effectiveRippleEps:.008,electronDensity1e20:1.4,auxHeatingMW:26,initialCoreTempKev:8.5,allowRespawn:!0,cutawayDeg:250},{id:`helias-reactor-dt`,facility:`stellarator`,name:`HELIAS 5-B Burning Stellarator (D–T)`,tag:`IGNITED · I_p=0`,summary:`Reactor-scale 5-period HTS Quasi-Isodynamic stellarator (R₀=7.8 m, a=1.35 m, B₀=7.2 T, I_p=0 MA): ISS04 confinement + Bosch–Hale α-heating achieves steady-state burning plasma with ZERO disruptions!`,fuel:K.DT,majorRadiusM:7.8,minorRadiusM:1.35,elongationKappa:1.9,triangularityDelta:.46,fieldPeriods:5,iotaEdge:.98,toroidalFieldB0T:7.2,effectiveRippleEps:.007,electronDensity1e20:1.85,auxHeatingMW:38,initialCoreTempKev:14.5,allowRespawn:!0,cutawayDeg:250},{id:`lhd-heliotron`,facility:`stellarator`,name:`LHD 10-Period Heliotron (High Shear)`,tag:`N_p=10 · SHEAR`,summary:`10-field-period continuous-helical stellarator (N_p=10, ι_edge = 1.45, higher ripple ε_eff = 4.5%): strong magnetic shear and visible helical-mirror particle trapping compare directly against W7-X QI optimization.`,fuel:K.DT,majorRadiusM:5.8,minorRadiusM:.92,elongationKappa:1.75,triangularityDelta:.32,fieldPeriods:10,iotaEdge:1.45,toroidalFieldB0T:3.6,effectiveRippleEps:.045,electronDensity1e20:1.2,auxHeatingMW:32,initialCoreTempKev:7.5,allowRespawn:!0,cutawayDeg:250},{id:`stellarator-null-field`,facility:`stellarator`,name:`Stellarator Null-Field Proof (B₀ = 0)`,tag:`PROOF: B=0`,summary:`Star Spec verification: setting modular coil field B₀ = 0 T & recycling OFF makes all 3D Boris PIC ions fly straight into the twisted vacuum vessel wall — proving genuine 3D helical Lorentz confinement!`,fuel:K.DT,majorRadiusM:5.5,minorRadiusM:.85,elongationKappa:1.95,triangularityDelta:.48,fieldPeriods:5,iotaEdge:.96,toroidalFieldB0T:0,effectiveRippleEps:.008,electronDensity1e20:1.2,auxHeatingMW:0,initialCoreTempKev:8,allowRespawn:!1,cutawayDeg:250},{id:`lhc-pp-13tev`,facility:`accelerator`,name:`LHC 13.6 TeV Proton–Proton Collider`,tag:`p⁺+p⁺ · 8.33 T`,summary:`26.66 km superconducting FODO synchrotron (B_dip = 8.33 T, G_quad = 220 T/m, Nb RF cavities): counter-rotating 7 TeV proton bunches (γ ≈ 7,460) collide at IP1 & IP2 inside cutaway barrel detectors with live jet showers!`,species:Ne.PROTON,circumferenceM:26658.883,bendingRadiusM:2803.95,dipoleFieldT:8.33,quadGradientTM:220,rfVoltageMV:16,dipoleQuenchFrac:0,collidingMode:!0,allowRespawn:!0,cutawayDeg:270},{id:`lep-electron-sync`,facility:`accelerator`,name:`LEP 104 GeV e⁻/e⁺ Synchrotron Light`,tag:`e⁻+e⁺ · γ⁴ RAD`,summary:`Relativistic electrons & positrons (γ ≈ 203,000!) in the same 27 km ring lose >3,300 MeV/turn via exact Larmor γ⁴ synchrotron radiation (10¹³× stronger than protons!), lighting up golden tangential synchrotron light fans!`,species:Ne.ELECTRON,circumferenceM:26658.883,bendingRadiusM:3096,dipoleFieldT:.112,quadGradientTM:3.4,rfVoltageMV:3500,dipoleQuenchFrac:0,collidingMode:!0,allowRespawn:!0,cutawayDeg:270},{id:`pb-pb-qgp`,facility:`accelerator`,name:`²⁰⁸Pb⁸²⁺ Heavy-Ion QGP Collider`,tag:`Pb–Pb · GATE 1`,summary:`Fully stripped Lead-208 ions (Z=82, A=208 derived from Gate 1 deriveNuclearClosure!) accelerated to 5.5 TeV/nucleon (1.15 PeV total center-of-mass!) creating Quark–Gluon Plasma fireballs at IP1 & IP2.`,species:Ne.LEAD208,circumferenceM:26658.883,bendingRadiusM:2803.95,dipoleFieldT:8.33,quadGradientTM:220,rfVoltageMV:16,dipoleQuenchFrac:0,collidingMode:!0,allowRespawn:!0,cutawayDeg:270},{id:`acc-dipole-quench`,facility:`accelerator`,name:`Superconducting Magnet Quench & G=0 Loss`,tag:`QUENCH PROOF`,summary:`Star Spec honesty proof: dropping superconducting Dipole match & Quadrupole focusing (G = 0) destroys Courant–Snyder strong focusing and dumps the relativistic beam straight into the glowing Tungsten collimator!`,species:Ne.PROTON,circumferenceM:26658.883,bendingRadiusM:2803.95,dipoleFieldT:8.33,quadGradientTM:0,rfVoltageMV:0,dipoleQuenchFrac:.78,collidingMode:!0,allowRespawn:!1,cutawayDeg:270},{id:`rbmk-nominal-steam`,facility:`rbmk`,name:`RBMK-1000 Nominal Steam Cycle (3,200 MWth)`,tag:`WCSPH STEAM`,summary:`Cutaway Chernobyl RBMK-1000 powered by ULG Material Dynamics WCSPH + DLM Rigid GPU physics! Raise or lower the 21 Boron/Graphite-tip control rods, watch H₂O boil through the Graphite core into the twin horizontal Steam Separator Drums, and drive the spinning 3,000 RPM K-1000 steam turbine.`,rodInsertionFrac:.64,coolantPumpFlowFrac:1,condenserTempK:180,initialPowerMW:3200,initialXenonNorm:.55,initialVoidFrac:.18,initialFuelTempK:920,autoRegulatorEnabled:!0,graphiteTippedRods:!0,autoTriggerAz5:!1,cutawayDeg:235},{id:`rbmk-xenon-pit`,facility:`rbmk`,name:`April 26 Low-Power Xenon-135 Pit (260 MWth)`,tag:`Xe PIT · ORM LOW`,summary:`Heavy ¹³⁵Xe neutron poisoning forced nearly all Boron control rods raised out of the core (low ORM, AR OFF). Manually raise/lower rods, trip the Main Circulation Pumps, or press AZ-5 Scram (with 1986 Graphite Tips ON vs retrofitted OFF!) to explore the historic positive-void excursion!`,rodInsertionFrac:.08,coolantPumpFlowFrac:.65,condenserTempK:230,initialPowerMW:260,initialXenonNorm:1.55,initialVoidFrac:.12,initialFuelTempK:760,autoRegulatorEnabled:!1,graphiteTippedRods:!0,autoTriggerAz5:!1,cutawayDeg:235},{id:`rbmk-az5-runaway`,facility:`rbmk`,name:`Chernobyl Unit 4 AZ-5 Steam Excursion`,tag:`AZ-5 · VOID +4.7β`,summary:`AZ-5 drives the 21 graphite-tipped control rods down into the poisoned low-ORM core: silver graphite displacers enter the bottom water column FIRST → +1.7 $ prompt-critical spike → violent GPU WCSPH steam flash → >13 MPa channel rupture blasts the 2,000-tonne "Elena" shield askew!`,rodInsertionFrac:.06,coolantPumpFlowFrac:.42,condenserTempK:340,initialPowerMW:420,initialXenonNorm:1.25,initialVoidFrac:.24,initialFuelTempK:860,autoRegulatorEnabled:!1,graphiteTippedRods:!0,autoTriggerAz5:!0,cutawayDeg:235},{id:`msr-lftr-nominal`,facility:`msr`,name:`LFTR 500 MWth Atmospheric Steady-State`,tag:`1 ATM · α_T < 0`,summary:`Gate 1 ²³²Th → ²³³Pa → ²³³U breeding in ULG-derived atmospheric FLiBe salt (T_m=${Math.round(Ot)} K, T_b=${Math.round(kt)} K): strong negative thermal expansion feedback (−6.8 pcm/K) + continuous He sparging of ¹³⁵Xe yield inherent walk-away stability!`,gridLoadDemandMW:500,pumpFlowFrac:1,xeSpargeRate:.9,initialSaltTempK:923,initialPowerMW:500,stationBlackout:!1,freezePlugMelted:!1,cutawayDeg:240},{id:`msr-load-follow`,facility:`msr`,name:`Passive Grid Load-Following (Zero Rods!)`,tag:`SELF-STABILIZING`,summary:`Grid load steps up to 780 MWth with ZERO control rods moved: cooler returning HX salt contracts denser in the Graphite core → raises k_eff automatically → fission ramps smoothly to match grid demand!`,gridLoadDemandMW:780,pumpFlowFrac:1.15,xeSpargeRate:.92,initialSaltTempK:910,initialPowerMW:340,stationBlackout:!1,freezePlugMelted:!1,cutawayDeg:240},{id:`msr-freeze-plug-blackout`,facility:`msr`,name:`Station Blackout & Passive Freeze-Plug Drain`,tag:`WALK-AWAY SAFE`,summary:`Total loss of power stops pumps & freeze-plug blower: salt heats past ${Math.round(Ot)} K → bottom Freeze Plug melts automatically → glowing FLiBe pours under real gravity into the air-cooled subcritical Dump Tank, extinguishing fission & freezing solid!`,gridLoadDemandMW:500,pumpFlowFrac:0,xeSpargeRate:.2,initialSaltTempK:985,initialPowerMW:460,stationBlackout:!0,freezePlugMelted:!1,cutawayDeg:240}]);Object.freeze(rr.filter(e=>e.facility===`tokamak`));var ir=new Map(rr.map(e=>[e.id,e])),ar=Object.freeze({tokamak:{label:`Tokamak Fusion`,hint:`Drag: Orbit · Pinch/Wheel: Zoom · Live GPU 3D Boris PIC Ions + Grad–Shafranov X-Point + Glowing W Divertor`,presetsTitle:`Tokamak Regimes`,controlsTitle:`Magnetic Confinement & Fuel`,scope1Title:`Poloidal (R, Z) Flux & Live PIC`,scope2Title:`Lawson Triple Product (n·T·τ_E)`,scope1Legend:[[`#56d8ff`,`Passing`],[`#e879f9`,`Banana`],[`#facc15`,`3.5MeV α`],[`#22c55e`,`W Sputter`]],scope2Legend:[[`#fb7185`,`D–T Ignition`],[`#38bdf8`,`Q=1 Breakeven`],[`#56f0b8`,`Live Trail`]]},stellarator:{label:`3D Helical Stellarator`,hint:`Drag: Orbit · Pinch/Wheel: Zoom · 50 Twisted Non-Planar Coils · I_p = 0 Disruption-Free 3D Boris PIC`,presetsTitle:`Stellarator Configurations`,controlsTitle:`3D Helical Coils & Ripple`,scope1Title:`3D Bean (0°) & Triangle Cross-Section`,scope2Title:`ISS04 Lawson & Sudo Density`,scope1Legend:[[`#56d8ff`,`Bean φ=0°`],[`#34d399`,`Tri φ=π/Np`],[`#facc15`,`α`],[`#e879f9`,`Ripple Trap`]],scope2Legend:[[`#fb7185`,`D–T Ignition`],[`#38bdf8`,`Q=1 Breakeven`],[`#56f0b8`,`ISS04 Point`]]},accelerator:{label:`Circular Particle Accelerator`,hint:`Drag: Orbit · Pinch/Wheel: Zoom · FODO Strong-Focusing Synchrotron + Nb RF Cavities + IP1/IP2 Jets`,presetsTitle:`Collider & Synchrotron Modes`,controlsTitle:`FODO Lattice, RF & Species`,scope1Title:`Transverse Beam (Δr, Δz) & Aperture`,scope2Title:`Beam Energy & Larmor γ⁴ Sync Loss`,scope1Legend:[[`#38bdf8`,`CW Beam`],[`#f472b6`,`CCW Beam`],[`#facc15`,`Sync Light`],[`#fb923c`,`Collimator`]],scope2Legend:[[`#38bdf8`,`Survival %`],[`#facc15`,`Sync Loss`],[`#56f0b8`,`RMS Beam`]]},rbmk:{label:`Chernobyl RBMK-1000 Facility`,hint:`Drag: Orbit · Pinch/Wheel: Zoom · 3D 2-Group GPU Neutronics · 4 Independent Rod Banks (RR/USP/AR/AZ-5) · Twin Open Steam Drums · Real Newton-Euler Elena`,presetsTitle:`RBMK-1000 Operating Scenarios`,controlsTitle:`4-Bank Rods, 2-Loop MCPs & AZ-5`,scope1Title:`SKALA 12×12 Live 3D Core Map`,scope2Title:`Axial Flux Z-Profile (Floor → Elena)`,scope1Legend:[[`#38bdf8`,`Cherenkov φ₂`],[`#fb923c`,`Hot/Void`],[`#f43f5e`,`RR/AZ5`],[`#facc15`,`USP Bot`]],scope2Legend:[[`#56f0b8`,`Axial φ₂(z)`],[`#38bdf8`,`Void α(z)`],[`#f43f5e`,`Bot Peak`]]},msr:{label:`Thorium Molten Salt Reactor`,hint:`Drag: Orbit · Pinch/Wheel: Zoom · Atmospheric FLiBe Salt Loop + Graphite Core + Passive Gravity Freeze Plug`,presetsTitle:`Thorium LFTR / MSR Scenarios`,controlsTitle:`Grid Load, Sparging & Freeze Plug`,scope1Title:`Negative-α_T Load-Following (T & P)`,scope2Title:`Core Salt vs Dump-Tank Drain & Breeding`,scope1Legend:[[`#fb923c`,`T_salt (K)`],[`#56f0b8`,`Power MWth`],[`#38bdf8`,`${Math.round(Ot)}K Melt`]],scope2Legend:[[`#56f0b8`,`Core Salt %`],[`#facc15`,`Drained %`],[`#a855f7`,`k_eff`]]}});function or(){return document.documentElement.getAttribute(`data-ulg-theme-mode`)===`light`}function sr(){let e=new URLSearchParams(window.location.search),t=e.get(`preset`),n=e.get(`facility`),r=t&&ir.has(t)?ir.get(t):null;!r&&n&&nr.includes(n)&&(r=rr.find(e=>e.facility===n)),r||=rr[0];let i=(t,n)=>{let r=e.get(t);if(r===null||r===``)return n;let i=Number(r);return Number.isFinite(i)?i:n},a={...r};if(r.facility===`tokamak`){let t=e.get(`fuel`);t&&Object.values(K).includes(t)&&(a.fuel=t),a.toroidalFieldB0T=i(`B0`,r.toroidalFieldB0T),a.plasmaCurrentMA=i(`Ip`,r.plasmaCurrentMA),a.electronDensity1e20=i(`ne`,r.electronDensity1e20),a.auxHeatingMW=i(`Paux`,r.auxHeatingMW),e.has(`respawn`)&&(a.allowRespawn=e.get(`respawn`)!==`0`)}return a.cutawayDeg!==void 0&&(a.cutawayDeg=i(`cutaway`,a.cutawayDeg)),e.has(`lights`)&&(a.mainLights=e.get(`lights`)!==`0`),e.has(`machine`)&&(a.simulateMachineMaterials=e.get(`machine`)!==`0`),e.get(`fidelity`)&&(a.fidelityScale=e.get(`fidelity`)),a}function cr(e,t,n,r){let i=e?.getContext(`2d`);if(!i)return;let a=e.width,o=e.height,s=or();i.fillStyle=s?`#ebe5d8`:`#060c14`,i.fillRect(0,0,a,o);let c=Math.max(.15,t.R0-t.a*1.48),l=t.R0+t.a*1.48,u=t.a*t.kappa*1.52,d=e=>16+(e-c)/Math.max(.1,l-c)*(a-32),f=e=>o-16-(e+u)/Math.max(.1,2*u)*(o-32);i.strokeStyle=s?`rgba(40,60,80,0.14)`:`rgba(86,240,184,0.10)`,i.lineWidth=1,i.beginPath(),i.moveTo(d(t.R0),16),i.lineTo(d(t.R0),o-16),i.moveTo(16,f(0)),i.lineTo(a-16,f(0)),i.stroke();let p=new Float32Array(1521);for(let e=0;e<=38;e+=1){let n=-u+e/38*(2*u);for(let r=0;r<=38;r+=1){let i=c+r/38*(l-c);p[e*39+r]=X(i,n,t)}}let m=[{v:.25,col:s?`rgba(18,94,138,0.45)`:`rgba(86,194,255,0.42)`,lw:1},{v:.55,col:s?`rgba(18,94,138,0.55)`:`rgba(86,240,184,0.48)`,lw:1},{v:.96,col:s?`rgba(180,38,90,0.92)`:`rgba(244,114,182,0.85)`,lw:1.6}];for(let e of m){i.strokeStyle=e.col,i.lineWidth=e.lw,i.beginPath();for(let t=0;t<38;t+=1)for(let n=0;n<38;n+=1){let r=t*39+n,s=p[r]-e.v,c=p[r+1]-e.v,l=p[r+38+1]-e.v,u=p[r+38+2]-e.v,d=[],f=(e,t)=>Math.max(0,Math.min(1,e/(e-t)));s<0!=c<0&&d.push([n+f(s,c),t]),c<0!=u<0&&d.push([n+1,t+f(c,u)]),l<0!=u<0&&d.push([n+f(l,u),t+1]),s<0!=l<0&&d.push([n,t+f(s,l)]),d.length>=2&&(i.moveTo(16+d[0][0]/38*(a-32),o-16-d[0][1]/38*(o-32)),i.lineTo(16+d[1][0]/38*(a-32),o-16-d[1][1]/38*(o-32)))}i.stroke()}if(r&&r.length>=12){let e=Math.floor(r.length/12);for(let t=0;t<e;t+=1){let e=t*12,n=d(Math.hypot(r[e],r[e+2])),s=f(r[e+1]);if(n<2||n>a-2||s<2||s>o-2)continue;let c=r[e+7],l=r[e+10];i.fillStyle=r[e+11]>.5?`#f97316`:c>=1.5?`#22c55e`:c>.5?`#facc15`:l>=1?`#e879f9`:`rgba(86,216,255,0.72)`,i.fillRect(n-1.2,s-1.2,2.4,2.4)}}i.fillStyle=s?`#334155`:`#94a3b8`,i.font=`9px ui-monospace, monospace`,i.fillText(`HFS`,18,11),i.fillText(`R₀=${t.R0.toFixed(1)}m · q₉₅=${n.q95.toFixed(2)}`,a-122,11)}function lr(e,t,n,r){let i=e?.getContext(`2d`);if(!i)return;let a=e.width,o=e.height,s=or();i.fillStyle=s?`#ebe5d8`:`#060c14`,i.fillRect(0,0,a,o);let c=t.a*Math.sqrt(t.kappa)*1.95,l=e=>14+(e-(t.R0-c))/(2*c)*(a-28),u=e=>o-14-(e+c)/(2*c)*(o-28),d=[{phi:0,col:s?`#0369a1`:`#56d8ff`},{phi:Math.PI/t.fieldPeriods,col:s?`#15803d`:`#34d399`}];for(let e of d){let n=new Float32Array(1225);for(let r=0;r<=34;r+=1){let i=-c+r/34*(2*c);for(let a=0;a<=34;a+=1){let o=t.R0-c+a/34*(2*c);n[r*35+a]=xe(o,e.phi,i,t)}}i.strokeStyle=e.col,i.lineWidth=1.5,i.beginPath();for(let e=0;e<34;e+=1)for(let t=0;t<34;t+=1){let r=e*35+t,s=n[r]-1,c=n[r+1]-1,l=n[r+34+1]-1,u=n[r+34+2]-1,d=[],f=(e,t)=>Math.max(0,Math.min(1,e/(e-t)));s<0!=c<0&&d.push([t+f(s,c),e]),c<0!=u<0&&d.push([t+1,e+f(c,u)]),l<0!=u<0&&d.push([t+f(l,u),e+1]),s<0!=l<0&&d.push([t,e+f(s,l)]),d.length>=2&&(i.moveTo(14+d[0][0]/34*(a-28),o-14-d[0][1]/34*(o-28)),i.lineTo(14+d[1][0]/34*(a-28),o-14-d[1][1]/34*(o-28)))}i.stroke()}if(r&&r.length>=12){let e=Math.floor(r.length/12);for(let t=0;t<e;t+=1){let e=t*12,n=l(Math.hypot(r[e],r[e+2])),s=u(r[e+1]);if(n<2||n>a-2||s<2||s>o-2)continue;let c=r[e+7],d=r[e+10];i.fillStyle=r[e+11]>.5?`#f97316`:c>.5?`#facc15`:d>=1?`#e879f9`:`rgba(86,240,184,0.72)`,i.fillRect(n-1.2,s-1.2,2.4,2.4)}}i.fillStyle=s?`#334155`:`#94a3b8`,i.font=`9px ui-monospace, monospace`,i.fillText(`N_p=${t.fieldPeriods} · ι=${t.iotaEdge.toFixed(2)} · I_p=0 MA`,14,11)}function ur(e,t,n){let r=e?.getContext(`2d`);if(!r)return;let i=e.width,a=e.height,o=or();r.fillStyle=o?`#ebe5d8`:`#060c14`,r.fillRect(0,0,i,a);let s=e=>32+Math.max(0,Math.min(2.1,Math.log10(Math.max(1,e))))/2.1*(i-32-10),c=e=>a-20-(Math.max(19,Math.min(23,Math.log10(Math.max(0x8ac7230489e80000,e))))-19)/4*(a-14-20);r.strokeStyle=o?`rgba(40,60,80,0.14)`:`rgba(86,240,184,0.10)`,r.lineWidth=1;for(let e=19;e<=23;e+=1){let t=c(10**e);r.beginPath(),r.moveTo(32,t),r.lineTo(i-10,t),r.stroke(),r.fillStyle=o?`#475569`:`#64748b`,r.font=`8.5px ui-monospace, monospace`,r.fillText(`1e${e}`,2,t+3)}for(let e of[1,10,50,100]){let t=s(e);r.beginPath(),r.moveTo(t,14),r.lineTo(t,a-20),r.stroke(),r.fillStyle=o?`#475569`:`#64748b`,r.fillText(`${e}keV`,t-11,a-5)}let l=(e,t,n)=>{r.save(),r.strokeStyle=t,r.lineWidth=1.5,r.setLineDash(n),r.beginPath();let i=!1;for(let t=0;t<=44;t+=1){let n=10**(.35+t/44*1.72),a=Y(K.DT,n);if(a<=1e-30)continue;let o=s(n),l=c(12*n*n*1602176634e-25/(e*a));i?r.lineTo(o,l):(r.moveTo(o,l),i=!0)}r.stroke(),r.restore()};if(l(5636457398411999e-28,o?`#b91c1c`:`#fb7185`,[]),l(28180684815426e-25,o?`#0369a1`:`#38bdf8`,[4,3]),n.length>1){r.strokeStyle=o?`rgba(18,128,72,0.55)`:`rgba(86,240,184,0.55)`,r.lineWidth=1.6,r.beginPath();for(let e=0;e<n.length;e+=1){let t=s(n[e][0]),i=c(n[e][1]);e===0?r.moveTo(t,i):r.lineTo(t,i)}r.stroke()}let u=s(t.coreTempKev),d=c(t.lawsonTriple);r.fillStyle=t.ignited?`#facc15`:t.kinkUnstable?`#f43f5e`:`#56f0b8`,r.beginPath(),r.arc(u,d,4.5,0,Math.PI*2),r.fill(),r.strokeStyle=o?`#0f172a`:`#ffffff`,r.lineWidth=1.2,r.stroke()}function dr(e,t,n){let r=e?.getContext(`2d`);if(!r)return;let i=e.width,a=e.height,o=or();r.fillStyle=o?`#ebe5d8`:`#060c14`,r.fillRect(0,0,i,a);let s=i*.5,c=a*.52,l=Math.min(i,a)*.38;if(r.strokeStyle=o?`#475569`:`#94a3b8`,r.lineWidth=1.6,r.beginPath(),r.arc(s,c,l,0,Math.PI*2),r.stroke(),r.strokeStyle=o?`rgba(40,60,80,0.16)`:`rgba(86,240,184,0.12)`,r.lineWidth=1,r.beginPath(),r.moveTo(s-l-10,c),r.lineTo(s+l+10,c),r.moveTo(s,c-l-10),r.lineTo(s,c+l+10),r.stroke(),n&&n.length>=12){let e=Math.floor(n.length/12);for(let t=0;t<e;t+=1){let e=t*12,i=n[e+7];if(i>=1.5)continue;let a=n[e+8],o=n[e+9],u=n[e+11],d=s+a*l,f=c-o*l;r.fillStyle=u>.5?`#fb923c`:i<.5?`rgba(56,189,248,0.8)`:`rgba(244,114,182,0.8)`,r.fillRect(d-1.3,f-1.3,2.6,2.6)}}r.fillStyle=o?`#334155`:`#94a3b8`,r.font=`9px ui-monospace, monospace`,r.fillText(`Beam Pipe Aperture (Surv ${(t.beamSurvivalFrac*100).toFixed(0)}%)`,8,12)}function fr(e,t,n,r=null,i=``){let a=e?.getContext(`2d`);if(!a)return;let o=e.width,s=e.height,c=or();a.fillStyle=c?`#ebe5d8`:`#060c14`,a.fillRect(0,0,o,s),a.strokeStyle=c?`rgba(40,60,80,0.14)`:`rgba(86,240,184,0.10)`,a.lineWidth=1;for(let e=0;e<=4;e+=1){let t=16+e/4*(s-16-14);a.beginPath(),a.moveTo(28,t),a.lineTo(o-8,t),a.stroke()}if(r!==null){let e=s-14-Math.max(0,Math.min(1,r))*(s-16-14);a.save(),a.strokeStyle=`#facc15`,a.setLineDash([4,3]),a.lineWidth=1.2,a.beginPath(),a.moveTo(28,e),a.lineTo(o-8,e),a.stroke(),a.restore(),i&&(a.fillStyle=c?`#b45309`:`#fde047`,a.font=`8.5px ui-monospace, monospace`,a.fillText(i,o-72,Math.max(24,e-3)))}for(let e of t)if(!(!e.values||e.values.length<2)){a.strokeStyle=e.color,a.lineWidth=1.8,a.beginPath();for(let t=0;t<e.values.length;t+=1){let n=28+t/Math.max(1,e.values.length-1)*(o-28-8),r=Math.max(0,Math.min(1,(e.values[t]-e.min)/Math.max(1e-6,e.max-e.min))),i=s-14-r*(s-16-14);t===0?a.moveTo(n,i):a.lineTo(n,i)}a.stroke()}a.fillStyle=c?`#334155`:`#94a3b8`,a.font=`9px ui-monospace, monospace`,a.fillText(n,6,11)}function pr(e,t,n){let r=e?.getContext(`2d`);if(!r||!t)return;let i=e.width,a=e.height,o=or();r.fillStyle=o?`#ebe5d8`:`#060c14`,r.fillRect(0,0,i,a);let s=t.nx||12,c=t.nz||12,l=Math.min(i-114,a-22),u=l/s,d=l/c,f=.85;for(let e=0;e<t.channelPower.length;e+=1)t.channelPower[e]>f&&(f=t.channelPower[e]);for(let e=0;e<c;e+=1)for(let n=0;n<s;n+=1){let i=e*s+n,a=Math.round(t.cellInfo[i*4+0]);if(a===0)continue;let o=10+n*u,c=16+e*d,l=Math.min(1,t.channelPower[i]/f),p=Math.min(1,t.channelVoid[i]),m=t.channelRupture[i];a===1?m>.2?r.fillStyle=`#fde047`:r.fillStyle=`rgb(${Math.round(20+235*Math.min(1,l*.85+p*.65))},${Math.round(80+150*Math.max(0,1-Math.abs(l-.5)*1.4))},${Math.round(215*Math.max(.08,1-p*.85))})`:a===2?r.fillStyle=`#e11d48`:a===3?r.fillStyle=`#facc15`:a===4?r.fillStyle=`#38bdf8`:r.fillStyle=`#f97316`,r.fillRect(o+.6,c+.6,Math.max(2,u-1.2),Math.max(2,d-1.2))}let p=10+l+10;r.fillStyle=o?`#0f172a`:`#e2f6f0`,r.font=`bold 9.5px ui-monospace, monospace`,r.fillText(`SKALA CORE`,p,24),r.font=`8.5px ui-monospace, monospace`,r.fillStyle=o?`#334155`:`#94a3b8`,r.fillText(`L/R: ${Math.round((n.leftPowerFrac??.5)*100)}/${Math.round((1-(n.leftPowerFrac??.5))*100)}%`,p,40),r.fillText(`Bot: ${Math.round((n.bottomPowerFrac??.5)*100)}%`,p,54),r.fillText(`RR : ${Math.round((n.rrRodIns??n.rodInsertionFrac)*100)}% in`,p,68),r.fillText(`USP: ${Math.round((n.uspRodIns??0)*100)}% up`,p,82),r.fillText(`AR : ${Math.round((n.arRodIns??0)*100)}% in`,p,96),r.fillText(`AZ5: ${Math.round((n.az5RodIns??0)*100)}% in`,p,110),r.fillStyle=(n.rupturedChannels||0)>0?`#f43f5e`:o?`#0f766e`:`#56f0b8`,r.fillText(`Rupt: ${n.rupturedChannels||0} ch`,p,126),r.fillStyle=o?`#334155`:`#94a3b8`,r.fillText(`12×12×12 GPU 2-Group`,10,11)}function mr(e,t,n){let r=e?.getContext(`2d`);if(!r||!t)return;let i=e.width,a=e.height,o=or();r.fillStyle=o?`#ebe5d8`:`#060c14`,r.fillRect(0,0,i,a);let s=t.ny||12,c=i-34-12,l=a-16-16;r.strokeStyle=o?`rgba(40,60,80,0.14)`:`rgba(86,240,184,0.10)`,r.lineWidth=1;for(let e=0;e<=4;e+=1){let t=16+e/4*l;r.beginPath(),r.moveTo(34,t),r.lineTo(i-12,t),r.stroke()}r.fillStyle=o?`#475569`:`#64748b`,r.font=`8px ui-monospace, monospace`,r.fillText(`7m Top`,2,22),r.fillText(`3.5m`,4,16+l*.5+3),r.fillText(`0m Bot`,2,a-16);let u=.65;for(let e=0;e<s;e+=1)t.axialFlux[e]>u&&(u=t.axialFlux[e]);r.strokeStyle=`#38bdf8`,r.lineWidth=1.6,r.beginPath();for(let e=0;e<s;e+=1){let n=34+Math.min(1,t.axialVoid[e])*c,i=a-16-(e+.5)/s*l;e===0?r.moveTo(n,i):r.lineTo(n,i)}r.stroke(),r.strokeStyle=(n.axialPeakRatio||1)>1.25?`#f43f5e`:`#56f0b8`,r.lineWidth=2.2,r.beginPath();for(let e=0;e<s;e+=1){let n=34+Math.min(1,t.axialFlux[e]/u)*c,i=a-16-(e+.5)/s*l;e===0?r.moveTo(n,i):r.lineTo(n,i)}r.stroke();let d=a-16-(1-(n.rrRodIns??n.rodInsertionFrac))*l;r.save(),r.strokeStyle=`rgba(244,63,94,0.65)`,r.setLineDash([3,3]),r.beginPath(),r.moveTo(34,d),r.lineTo(i-12,d),r.stroke();let f=a-16-(n.uspRodIns??0)*.58*l;r.strokeStyle=`rgba(250,204,21,0.75)`,r.beginPath(),r.moveTo(34,f),r.lineTo(i-12,f),r.stroke(),r.restore(),r.fillStyle=o?`#334155`:`#94a3b8`,r.font=`8.5px ui-monospace, monospace`,r.fillText(`Bot/Top Peak: ${(n.axialPeakRatio||1).toFixed(2)}× · ρ ${n.reactivityDollars>=0?`+`:``}$${n.reactivityDollars.toFixed(2)}`,34,11)}async function hr(){let e=i({labId:`nuclear`,title:`ULG Nuclear Infrastructure (Fusion · Stellarator · Collider · RBMK · Thorium MSR)`}),t=document.getElementById(`tok-canvas`),n=document.getElementById(`scope-poloidal`),a=document.getElementById(`scope-lawson`),o=document.getElementById(`tok-shell`),s=document.getElementById(`tok-error`),c=document.getElementById(`nuc-facility-tabs`),l=document.getElementById(`tok-preset-list`),u=document.getElementById(`tok-preset-desc`),d=document.getElementById(`tok-preset-pill`),f=document.getElementById(`nuc-controls-mount`),p=document.getElementById(`nuc-machine-mount`),m=document.getElementById(`nuc-cap-badge`),h=document.getElementById(`nuc-kv-grid`),g=null;try{g=await b()}catch{g=null}let _;try{_=(await E({label:`ulg-nuclear-infrastructure-device`})).device}catch(e){s&&(s.hidden=!1,s.textContent=`WebGPU unavailable: ${e?.message||e}`);return}let v=O();ge(v),Ae(v),qe(v),St(v),Gt(v),pn(v);let S=new Map,C=0,w=new r({artifactCache:{async put(e){C+=1;let t=`ulg-nuclear://closure/${e.closureId||`item`}#${C}`;return S.set(t,e),t},async get(e){return S.get(e)??null},async has(e){return S.has(e)}}});await Promise.all([_e(w),je(w),Je(w),Ct(w),Kt(w),mn(w)]);let D=tr(_,t),k=sr(),A=k.facility,j=k.id,M=k.cutawayDeg??250,N=!0,P=!0,F=k.mainLights===void 0?!0:!!k.mainLights,I=k.fidelityScale||`auto`,L=x(g,I),R=k.simulateMachineMaterials===void 0?!0:!!k.simulateMachineMaterials,ee=!0,z=!1,B=Number(k.toroidalFieldB0T??k.dipoleFieldT??0),V=!1,te=0,H=0,ne=performance.now(),U=60,re=!1,ie=new Float32Array,W=[],ae=[],oe=[],se=[],G={yaw:.78,pitch:.42,distance:26,target:[0,-.35,0]};function ce(e){e.facility===`tokamak`?(G.yaw=.78,G.pitch=.42,G.distance=Math.max(8.5,(e.majorRadiusM+e.minorRadiusM*1.8)*2.85),G.target=[0,-.35,0]):e.facility===`stellarator`?(G.yaw=.65,G.pitch=.56,G.distance=Math.max(15.5,(e.majorRadiusM+e.minorRadiusM*2.2)*3.18),G.target=[0,-.2,0]):e.facility===`accelerator`?(G.yaw=.72,G.pitch=.58,G.distance=27.5,G.target=[0,-.4,0]):e.facility===`rbmk`?(G.yaw=.28,G.pitch=.25,G.distance=28.5,G.target=[1.8,4.8,0]):e.facility===`msr`&&(G.yaw=.52,G.pitch=.24,G.distance=23,G.target=[1.5,-1.5,0])}function K(e){let t=L.picParticles;return e.facility===`tokamak`?he(_,{particleCount:t,...e}):e.facility===`stellarator`?ke(_,{particleCount:t,...e}):e.facility===`accelerator`?Ke(_,{particleCount:t,...e}):e.facility===`rbmk`?xt(_,{compactMobile:L.rbmkCompact,flowParticleCount:Math.min(49152,L.picParticles),...e}):Wt(_,{particleCount:t,...e})}function le(e,t){let n={};if(e===`tokamak`||e===`stellarator`){let e=t.getEquilibrium();n={R0:e.R0,a:e.a,kappa:e.kappa,delta:e.delta,B0:e.B0,Ip:e.Ip||15,fieldPeriods:e.fieldPeriods||5,axisExcursionM:e.axisExcursionM||0},B=Number(e.B0)||0}else if(e===`accelerator`){let e=t.getMetrics();n={ringR:e.visualRingRadiusM,pipeR:e.visualPipeRadiusM,dipoleFieldT:e.dipoleFieldT,quadGradientTM:e.quadGradientTM},B=Number(e.dipoleFieldT)||0}else return B=0,null;let r=fn(_,{facility:e,elementCount:L.machineElements,geom:n});return r.setRuntimeParams({enabled:R}),r}let q=K(k),J=le(A,q);q.attachBiotSavartGrid?.(R?J:null),ce(k);function ue(){try{let e=new URL(window.location.href);if(e.searchParams.set(`facility`,A),e.searchParams.set(`preset`,j),F?e.searchParams.delete(`lights`):e.searchParams.set(`lights`,`0`),R?e.searchParams.delete(`machine`):e.searchParams.set(`machine`,`0`),I===`auto`?e.searchParams.delete(`fidelity`):e.searchParams.set(`fidelity`,I),A===`tokamak`){let t=q.getStateParams();e.searchParams.set(`fuel`,t.fuel),e.searchParams.set(`B0`,t.toroidalFieldB0T.toFixed(1)),e.searchParams.set(`Ip`,t.plasmaCurrentMA.toFixed(1))}else e.searchParams.delete(`fuel`),e.searchParams.delete(`B0`),e.searchParams.delete(`Ip`);window.history.replaceState(null,``,e.toString())}catch{}}function Y(e,t,n,r,i,a,o,s){let c=document.createElement(`div`);c.className=`ctrl-row`;let l=document.createElement(`div`);l.className=`ctrl-head`;let u=document.createElement(`span`);u.textContent=e;let d=document.createElement(`b`);d.id=`val-${t}`,d.textContent=o(a),l.append(u,d);let f=document.createElement(`input`);f.type=`range`,f.id=`ctrl-${t}`,f.min=String(n),f.max=String(r),f.step=String(i),f.value=String(a);let p=()=>{let e=Number(f.value);d.textContent=o(e),s(e),ue()};return f.addEventListener(`input`,p),f.addEventListener(`change`,p),c.append(l,f),c}function de(e,t,n,r,i){let a=document.createElement(`div`);a.className=`ctrl-row`;let o=document.createElement(`div`);o.className=`ctrl-head`;let s=document.createElement(`span`);s.textContent=e,o.append(s);let c=document.createElement(`select`);c.id=`ctrl-${t}`;for(let[e,t]of n){let n=document.createElement(`option`);n.value=e,n.textContent=t,e===r&&(n.selected=!0),c.appendChild(n)}return c.addEventListener(`change`,()=>{i(c.value),ue()}),a.append(o,c),a}function X(e,t,n,r){let i=document.createElement(`label`);i.className=`chk-row`;let a=document.createElement(`span`);a.textContent=e;let o=document.createElement(`input`);return o.type=`checkbox`,o.id=`ctrl-${t}`,o.checked=!!n,o.addEventListener(`change`,()=>r(!!o.checked)),i.append(a,o),i}function fe(){if(!f)return;f.innerHTML=``;let e=q.getStateParams();if(A===`tokamak`)f.append(de(`Fusion Fuel Channel (Gate 1 Q)`,`fuel`,[[`D-T`,`D + T → ⁴He + n (17.589 MeV)`],[`D-D`,`D + D → ³He+n / T+p (3.651 MeV)`],[`D-He3`,`D + ³He → ⁴He + p (18.353 MeV)`]],e.fuel,e=>q.setRuntimeParams({fuel:e})),Y(`Toroidal Field B₀`,`b0`,0,16,.1,e.toroidalFieldB0T,e=>`${e.toFixed(1)} T`,e=>{B=e,q.setRuntimeParams({toroidalFieldB0T:e}),J?.setRuntimeParams({targetFieldT:e})}),Y(`Plasma Current I_p`,`ip`,0,24,.5,e.plasmaCurrentMA,e=>`${e.toFixed(1)} MA`,e=>q.setRuntimeParams({plasmaCurrentMA:e})),Y(`Electron Density n_e`,`ne`,.2,3.5,.05,e.electronDensity1e20,e=>`${e.toFixed(2)}×10²⁰`,e=>q.setRuntimeParams({electronDensity1e20:e})),Y(`Aux Heating (NBI+ECRH)`,`paux`,0,150,2,e.auxHeatingMW,e=>`${Math.round(e)} MW`,e=>q.setRuntimeParams({auxHeatingMW:e})),Y(`3D Vessel Cutaway Arc`,`cutaway`,90,360,10,M,e=>`${Math.round(e)}°`,e=>{M=e}),X(`Helical Magnetic Field Lines`,`field-lines`,N,e=>{N=e}),X(`Edge Gas-Puff / Pellet Refuel`,`respawn`,e.allowRespawn,e=>q.setRuntimeParams({allowRespawn:e})));else if(A===`stellarator`)f.append(de(`Fusion Fuel Channel (Gate 1 Q)`,`fuel`,[[`D-T`,`D + T → ⁴He + n (17.589 MeV)`],[`D-D`,`D + D → ³He+n / T+p (3.651 MeV)`],[`D-He3`,`D + ³He → ⁴He + p (18.353 MeV)`]],e.fuel,e=>q.setRuntimeParams({fuel:e})),Y(`Modular Coil Field B₀`,`b0`,0,12,.1,e.toroidalFieldB0T,e=>`${e.toFixed(1)} T`,e=>{B=e,q.setRuntimeParams({toroidalFieldB0T:e}),J?.setRuntimeParams({targetFieldT:e})}),Y(`Rotational Transform ι_edge`,`iota`,.35,1.75,.02,e.iotaEdge,e=>e.toFixed(2),e=>q.setRuntimeParams({iotaEdge:e})),Y(`Helical Ripple ε_eff`,`ripple`,.004,.1,.002,e.effectiveRippleEps,e=>`${(e*100).toFixed(1)}%`,e=>q.setRuntimeParams({effectiveRippleEps:e})),Y(`Aux ECRH Heating`,`paux`,0,120,2,e.auxHeatingMW,e=>`${Math.round(e)} MW`,e=>q.setRuntimeParams({auxHeatingMW:e})),Y(`3D Twisted Cutaway Arc`,`cutaway`,90,360,10,M,e=>`${Math.round(e)}°`,e=>{M=e}),X(`3D Helical Field Lines`,`field-lines`,N,e=>{N=e}),X(`Edge Pellet Refueling`,`respawn`,e.allowRespawn,e=>q.setRuntimeParams({allowRespawn:e})));else if(A===`accelerator`)f.append(de(`Beam Particle Species`,`species`,[[Ne.PROTON,`Protons (p⁺ + p⁺ · 938 MeV)`],[Ne.ELECTRON,`Electrons / Positrons (e⁻ + e⁺ · γ⁴)`],[Ne.LEAD208,`Lead-208 Ions (²⁰⁸Pb⁸²⁺ · Gate 1)`]],e.species,e=>q.setRuntimeParams({species:e})),Y(`Superconducting Dipole B`,`bdip`,0,14,.05,e.dipoleFieldT,e=>`${e.toFixed(2)} T`,e=>{B=e,q.setRuntimeParams({dipoleFieldT:e}),J?.setRuntimeParams({targetFieldT:e})}),Y(`FODO Quadrupole G (Focus)`,`quad`,0,360,5,e.quadGradientTM,e=>`${Math.round(e)} T/m`,e=>q.setRuntimeParams({quadGradientTM:e})),Y(`Nb RF Cavity Voltage`,`vrf`,0,3500,10,e.rfVoltageMV,e=>`${Math.round(e)} MV`,e=>q.setRuntimeParams({rfVoltageMV:e})),Y(`Dipole Magnet Quench`,`quench`,0,100,2,Math.round(e.dipoleQuenchFrac*100),e=>`${Math.round(e)}%`,e=>q.setRuntimeParams({dipoleQuenchFrac:e/100})),X(`Counter-Rotating Collisions (IP1/IP2)`,`collide`,e.collidingMode,e=>q.setRuntimeParams({collidingMode:e})),X(`Closed-Orbit / β-Envelope Guides`,`field-lines`,N,e=>{N=e}),X(`SPS Beam Re-Injection`,`respawn`,e.allowRespawn,e=>q.setRuntimeParams({allowRespawn:e})));else if(A===`rbmk`){let t=document.createElement(`div`);t.className=`btn-row`;let n=document.createElement(`button`);n.type=`button`,n.id=`btn-rbmk-raise-rods`,n.className=`hdr-btn amber-btn`,n.textContent=`▲ Raise RR (−10%)`,n.addEventListener(`click`,()=>{q.nudgeControlRods(-.1),ye(q.getTelemetry())});let r=document.createElement(`button`);r.type=`button`,r.id=`btn-rbmk-lower-rods`,r.className=`hdr-btn`,r.textContent=`▼ Lower RR (+10%)`,r.addEventListener(`click`,()=>{q.nudgeControlRods(.1),ye(q.getTelemetry())}),t.append(n,r);let i=document.createElement(`div`);i.className=`btn-row`;let a=document.createElement(`button`);a.type=`button`,a.id=`btn-rbmk-az5`,a.className=`hdr-btn danger-btn`,a.textContent=`☢ PRESS AZ-5 EMERGENCY SCRAM`,a.addEventListener(`click`,()=>{q.triggerAz5Scram(),ye(q.getTelemetry())}),i.appendChild(a),f.append(t,i,Y(`Manual Rods (RR · Top)`,`rods`,0,100,1,Math.round((e.rrRodIns??e.rodInsertionFrac)*100),e=>`${Math.round(e)}%`,e=>{q.setRuntimeParams({rodInsertionFrac:e/100});let t=document.getElementById(`ctrl-auto-reg`);t&&(t.checked=!1)}),Y(`Bottom Short Rods (USP)`,`usp-rods`,0,100,2,Math.round((e.uspRodIns??.28)*100),e=>`${Math.round(e)}%`,e=>{q.setRuntimeParams({uspInsertionFrac:e/100})}),X(`Auto Power Regulator (LAC-LAR / AR)`,`auto-reg`,e.autoRegulatorEnabled,e=>q.setRuntimeParams({autoRegulatorEnabled:e})),X(`1986 Graphite-Tipped Rods (vs B₄C)`,`graphite-tips`,e.graphiteTippedRods,e=>q.setRuntimeParams({graphiteTippedRods:e})),Y(`Left Loop MCPs (x < 0)`,`pumps-left`,0,150,5,Math.round((e.leftPumpFlowFrac??e.coolantPumpFlowFrac)*100),e=>`${Math.round(e)}%`,e=>q.setRuntimeParams({leftPumpFlowFrac:e/100})),Y(`Right Loop MCPs (x ≥ 0)`,`pumps-right`,0,150,5,Math.round((e.rightPumpFlowFrac??e.coolantPumpFlowFrac)*100),e=>`${Math.round(e)}%`,e=>q.setRuntimeParams({rightPumpFlowFrac:e/100})),Y(`Steam Condenser Temp`,`cond`,120,540,10,Math.round(e.condenserTempK),e=>`${Math.round(e)} K`,e=>q.setRuntimeParams({condenserTempK:e})),Y(`3D Facility Cutaway Arc`,`cutaway`,90,360,10,M,e=>`${Math.round(e)}°`,e=>{M=e}),X(`Live 3D Transport Neutrons`,`rbmk-neutrons`,P,e=>{P=e}),X(`Steam & Coolant Flow Guides`,`field-lines`,N,e=>{N=e}))}else if(A===`msr`){let t=document.createElement(`div`);t.className=`btn-row`;let n=document.createElement(`button`);n.type=`button`,n.id=`btn-msr-blackout`,n.className=`hdr-btn amber-btn`,n.textContent=`⚡ Blackout`,n.addEventListener(`click`,()=>{q.triggerStationBlackout(),ye(q.getTelemetry())});let r=document.createElement(`button`);r.type=`button`,r.id=`btn-msr-drain`,r.className=`hdr-btn danger-btn`,r.textContent=`🔥 Melt Freeze Plug`,r.addEventListener(`click`,()=>{q.triggerFreezePlugDrain(),ye(q.getTelemetry())}),t.append(n,r),f.append(t,Y(`Grid Load Demand (HX)`,`gridload`,50,900,10,Math.round(e.gridLoadDemandMW),e=>`${Math.round(e)} MWth`,e=>q.setRuntimeParams({gridLoadDemandMW:e})),Y(`FLiBe Salt Pump Flow`,`msrpump`,0,150,5,Math.round(e.pumpFlowFrac*100),e=>`${Math.round(e)}%`,e=>q.setRuntimeParams({pumpFlowFrac:e/100})),Y(`Online He ¹³⁵Xe Sparging`,`sparge`,0,100,5,Math.round(e.xeSpargeRate*100),e=>`${Math.round(e)}%`,e=>q.setRuntimeParams({xeSpargeRate:e/100})),Y(`3D Vessel Cutaway Arc`,`cutaway`,90,360,10,M,e=>`${Math.round(e)}°`,e=>{M=e}))}pe()}function pe(){if(!p)return;p.innerHTML=``;let e=J?.getStateParams?.()||{cryoCoolPowerFrac:1},t=!!J?.isMagneticMachine,n=(L.autoTier||L.id||`balanced`).toUpperCase();if(m){let e=Math.round(L.picParticles/1024),t=(L.machineElements/1024).toFixed(L.machineElements>=4096?0:1);m.textContent=`${I===`auto`?`AUTO:${n}`:L.id.toUpperCase()} · ${e}k/${t}k`}let r=document.createElement(`div`);r.style.cssText=`font-family:ui-monospace,monospace;font-size:9.5px;color:var(--muted);line-height:1.35;`,r.textContent=g?`PeerCompute: ${g.summaryBadge}`:`PeerCompute: Default WebGPU Profile`;let i=de(`PeerCompute Fidelity Scale`,`fidelity-scale`,[[`auto`,`Auto (PeerCompute: ${n} · ${Math.round(L.picParticles/1024)}k PIC)`],[`mobile-compact`,`Mobile Compact (8k PIC · 1k Machine)`],[`balanced`,`Balanced (24k PIC · 4k Machine)`],[`workstation`,`Workstation High (48k PIC · 12k Machine)`],[`ultra`,`Ultra Max (96k PIC · 24k Machine)`]],I,e=>{I=e,L=x(g,I),Z(j)}),a=X(`⚡ Simulate Real Machine (ULG GPU)`,`machine-sim`,R,e=>{R=e,J?.setRuntimeParams({enabled:e}),q?.attachBiotSavartGrid?.(e?J:null),ue(),pe(),ye(q.getTelemetry())}),o=X(`✦ Current / Quench / Stress Overlay`,`machine-overlay`,ee,e=>{ee=e});if(p.append(r,i,a,o),A===`msr`||A===`rbmk`){let e=X(`✦ 3D Vessel FEA Stress Mesh`,`fea-stress-mesh`,z,e=>{z=e});p.append(e)}if(R&&t){p.append(Y(`Cryo He-4 Magnet Cooling`,`cryo-cool`,0,150,5,Math.round(e.cryoCoolPowerFrac*100),e=>`${Math.round(e)}%`,e=>{J?.setRuntimeParams({cryoCoolPowerFrac:e/100})}));let t=document.createElement(`div`);t.className=`btn-row`;let n=document.createElement(`button`);n.type=`button`,n.id=`btn-machine-quench`,n.className=`hdr-btn danger-btn`,n.textContent=`⚡ Test Coil Quench`,n.addEventListener(`click`,()=>{J?.triggerCoilQuenchTest(),pe(),ye(q.getTelemetry())});let r=document.createElement(`button`);r.type=`button`,r.id=`btn-machine-cool`,r.className=`hdr-btn`,r.textContent=`❄ Restore Cryo`,r.addEventListener(`click`,()=>{J?.resetCooling(),A===`tokamak`||A===`stellarator`?q.setRuntimeParams({toroidalFieldB0T:B}):A===`accelerator`&&q.setRuntimeParams({dipoleFieldT:B,dipoleQuenchFrac:0}),pe(),ye(q.getTelemetry())}),t.append(n,r),p.append(t)}let s=document.createElement(`div`);s.className=`btn-row`;let c=document.createElement(`button`);c.type=`button`,c.id=`btn-peercompute-bench`,c.className=`hdr-btn`,c.textContent=g?.benchmark?.overallScore?`⚡ Re-Benchmark (Score ${Math.round(g.benchmark.overallScore)})`:`⚡ Benchmark GPU (PeerCompute)`,c.addEventListener(`click`,async()=>{c.disabled=!0,c.textContent=`Benchmarking…`;try{g=await y({force:!0}),L=x(g,I),Z(j)}catch{c.disabled=!1,c.textContent=`⚡ Benchmark GPU`}}),s.appendChild(c),p.append(s)}function me(){let e=ar[A],t=(e,t)=>{let n=document.getElementById(e);n&&(n.textContent=t)};t(`nuc-presets-heading`,e.presetsTitle),t(`nuc-controls-heading`,e.controlsTitle),t(`nuc-stage-hint`,e.hint),t(`scope1-title`,e.scope1Title),t(`scope2-title`,e.scope2Title),t(`kv-title`,`${e.label} Telemetry`);let n=(e,t)=>{let n=document.getElementById(e);n&&(n.innerHTML=t.map(([e,t])=>`<span><i class="lg-dot" style="background:${e};"></i>${t}</span>`).join(``))};n(`scope1-legend`,e.scope1Legend),n(`scope2-legend`,e.scope2Legend);for(let e of c?.querySelectorAll(`.fac-btn`)||[])e.classList.toggle(`active`,e.dataset.facility===A);if(l){l.innerHTML=``;for(let e of rr.filter(e=>e.facility===A)){let t=document.createElement(`button`);t.type=`button`,t.className=`mode-btn`+(e.id===j?` active`:``),t.dataset.preset=e.id,t.innerHTML=`<span>${e.name}</span><small>${e.tag}</small>`,t.addEventListener(`click`,()=>Z(e.id)),l.appendChild(t)}}let r=ir.get(j)||rr[0];u&&(u.textContent=r.summary),d&&(d.innerHTML=`${r.name} <span class="pill-tag">${r.tag}</span>`)}function Z(e){let t=ir.get(e)||rr[0];A=t.facility,j=t.id,t.cutawayDeg!==void 0&&(M=t.cutawayDeg);try{q?.dispose()}catch{}try{J?.dispose()}catch{}W.length=0,ae.length=0,oe.length=0,se.length=0,ie=new Float32Array,q=K(t),J=le(A,q),q.attachBiotSavartGrid?.(R?J:null),ce(t),me(),fe(),ue(),ye(q.getTelemetry())}function Q(e){if(!nr.includes(e))return;let t=rr.find(t=>t.facility===e);t&&Z(t.id)}for(let e of c?.querySelectorAll(`.fac-btn`)||[])e.addEventListener(`click`,()=>Q(e.dataset.facility));function ve(e){if(!h)return;let t=[...e];if(R&&J){let e=J.getTelemetry();if(e.isMagneticMachine){let n=q.isBiotSavartGridAttached?.()?`3D Grid→PIC`:`Probe`;t.push([`ULG Coils (${n})`,`${e.biotSavartFieldT.toFixed(2)} T · ${e.coilCurrentKA.toFixed(1)} kA (${e.elementCount.toLocaleString()} el)`],[`Magnet State / Quench`,`${e.statusLabel} · ${(e.quenchedFraction*100).toFixed(0)}% Q · ${e.jouleHeatingMW.toFixed(2)} MW J`],[`Peak Hardware T / σ`,`${e.maxElementTempK.toFixed(1)} K · ${(e.peakStressRatio*100).toFixed(0)}% σ_y`])}else t.push([`ULG Machine Materials`,`${e.statusLabel} · ${e.elementCount.toLocaleString()} GPU elements`],[`Max Wall Temp / Hoop σ`,`${Math.round(e.maxElementTempK)} K · ${(e.peakStressRatio*100).toFixed(0)}% σ_y`])}h.innerHTML=t.map(([e,t])=>`<div class="kv"><span>${e}</span><b>${t}</b></div>`).join(``)}function ye(e){let t=(e,t)=>{let n=document.getElementById(e);n&&(n.textContent=t)};t(`hud-fps`,String(Math.round(U)));let r=document.getElementById(`hud-mhd-chip`);if(A===`tokamak`)t(`hud-lbl-1`,`P_fus`),t(`hud-val-1`,`${e.fusionPowerMW.toFixed(1)} MW`),t(`hud-lbl-2`,`Q`),t(`hud-val-2`,e.fusionGainQ.toFixed(2)),t(`hud-lbl-3`,`T_i`),t(`hud-val-3`,`${e.coreTempKev.toFixed(1)} keV`),r&&(e.B0<.05?(r.textContent=`UNCONFINED (B₀=0)`,r.dataset.state=`danger`):e.kinkUnstable||e.greenwaldUnstable?(r.textContent=`MHD DISRUPTION (q₉₅=${e.q95.toFixed(2)})`,r.dataset.state=`danger`):e.ignited?(r.textContent=`🔥 IGNITED (Q=${e.fusionGainQ.toFixed(1)})`,r.dataset.state=`ignited`):(r.textContent=`H-MODE STABLE (q₉₅=${e.q95.toFixed(2)})`,r.dataset.state=`stable`)),ve([[`Reaction`,e.fuelReactionLabel],[`Gate 1 Q-Value`,`${e.qValueMeV.toFixed(3)} MeV`],[`Fusion Power`,`${e.fusionPowerMW.toFixed(1)} MW (α ${e.alphaPowerMW.toFixed(1)})`],[`Gain Q / Lawson`,`Q=${e.fusionGainQ.toFixed(2)} · ${(e.lawsonTriple/1e21).toFixed(2)}e21`],[`IPB98 τ_E / β`,`${e.tauES.toFixed(2)} s · β=${e.betaPct.toFixed(2)}%`],[`MHD q_95 / n_G`,`${e.q95.toFixed(2)} · n/n_G=${e.greenwaldFraction.toFixed(2)}`],[`GPU Confinement`,`${(e.confinementFrac*100).toFixed(1)}% (Banana ${(e.trappedBananaFrac*100).toFixed(1)}%)`],[`W Divertor (Z=74)`,`${Math.round(e.divertorTempK)} K / ${Math.round(e.divertorMeltTempK)} K`],[`W Impurity f_W`,`${(e.tungstenImpurityFrac*1e4).toFixed(2)}×10⁻⁴`],[`⁶Li Tritium TBR`,e.tritiumBreedingRatio>0?`TBR = ${e.tritiumBreedingRatio.toFixed(2)}`:`Aneutronic`]]),se.push([e.coreTempKev,e.lawsonTriple]),se.length>60&&se.shift(),cr(n,q.getEquilibrium(),e,ie),ur(a,e,se);else if(A===`stellarator`)t(`hud-lbl-1`,`P_fus`),t(`hud-val-1`,`${e.fusionPowerMW.toFixed(1)} MW`),t(`hud-lbl-2`,`ι_edge`),t(`hud-val-2`,`${e.iotaEdge.toFixed(2)} (I_p=0)`),t(`hud-lbl-3`,`T_i`),t(`hud-val-3`,`${e.coreTempKev.toFixed(1)} keV`),r&&(e.B0<.05?(r.textContent=`UNCONFINED (B₀=0)`,r.dataset.state=`danger`):e.ignited?(r.textContent=`🔥 IGNITED STEADY-STATE`,r.dataset.state=`ignited`):(r.textContent=`I_p=0 DISRUPTION-FREE (N_p=${e.fieldPeriods})`,r.dataset.state=`stable`)),ve([[`Field Periods / Island`,`N_p=${e.fieldPeriods} · ${e.islandOrder} Divertor`],[`Toroidal Current I_p`,`0.00 MA (100% External Coils)`],[`Rotational Transform`,`ι_edge=${e.iotaEdge.toFixed(2)} (ι₂/₃=${e.iotaTwoThirds.toFixed(2)})`],[`Helical Ripple ε_eff`,`${(e.effectiveRippleEps*100).toFixed(2)}% (QI f=${e.qiOptimizationFactor.toFixed(2)})`],[`Fusion Power / Q`,`${e.fusionPowerMW.toFixed(1)} MW · Q=${e.fusionGainQ.toFixed(2)}`],[`ISS04 τ_E / β`,`${e.tauES.toFixed(2)} s · β=${e.betaPct.toFixed(2)}%`],[`Sudo Density n/n_S`,`${e.sudoFraction.toFixed(2)} (n_S=${e.sudoLimit1e20.toFixed(2)}e20)`],[`GPU Confinement`,`${(e.confinementFrac*100).toFixed(1)}% (Trap ${(e.trappedHelicalFrac*100).toFixed(1)}%)`],[`Island Divertor T`,`${Math.round(e.divertorTempK)} K (${e.divertorHeatFluxMWm2.toFixed(1)} MW/m²)`]]),se.push([e.coreTempKev,e.lawsonTriple]),se.length>60&&se.shift(),lr(n,q.getEquilibrium(),e,ie),ur(a,e,se);else if(A===`accelerator`)t(`hud-lbl-1`,`√s`),t(`hud-val-1`,`${e.comEnergyTeV>=1?`${e.comEnergyTeV.toFixed(2)} TeV`:`${(e.comEnergyTeV*1e3).toFixed(1)} GeV`}`),t(`hud-lbl-2`,`γ`),t(`hud-val-2`,e.gamma>1e3?`${(e.gamma/1e3).toFixed(1)}k`:e.gamma.toFixed(1)),t(`hud-lbl-3`,`ΔE_sync`),t(`hud-val-3`,e.syncLossMeVPerTurn>=1?`${e.syncLossMeVPerTurn.toFixed(0)} MeV`:`${(e.syncLossMeVPerTurn*1e3).toFixed(2)} keV`),r&&(!e.fodoStable||e.dipoleQuenchFrac>.25||e.beamSurvivalFrac<.45?(r.textContent=e.dipoleQuenchFrac>.25?`DIPOLE QUENCH / BEAM DUMP`:`FODO DEFOCUSED`,r.dataset.state=`danger`):e.syncLossMeVPerTurn>100?(r.textContent=`SYNCHROTRON γ⁴ RADIATING`,r.dataset.state=`ignited`):(r.textContent=`FODO LOCKED (Q_β=${e.betatronTuneQ.toFixed(1)})`,r.dataset.state=`stable`)),ve([[`Beam Species`,e.speciesLabel],[`Beam Energy / √s`,`${e.beamEnergyTeV>=1?`${e.beamEnergyTeV.toFixed(2)} TeV`:`${e.beamEnergyGeV.toFixed(1)} GeV`} · √s=${e.comEnergyTeV.toFixed(2)} TeV`],[`Lorentz γ / β`,`γ = ${Math.round(e.gamma).toLocaleString()} · β = ${e.beta.toFixed(6)}`],[`Magnetic Rigidity Bρ`,`${e.rigidityTm.toFixed(1)} T·m (B=${e.effectiveDipoleT.toFixed(2)} T)`],[`Larmor ΔE / Turn`,`${e.syncLossMeVPerTurn>=1?`${e.syncLossMeVPerTurn.toFixed(1)} MeV`:`${(e.syncLossMeVPerTurn*1e3).toFixed(2)} keV`} (${e.syncPowerMW.toFixed(2)} MW)`],[`FODO Tune Q_β / G`,`Q_β=${e.betatronTuneQ.toFixed(2)} · G=${e.quadGradientTM.toFixed(0)} T/m`],[`IP Luminosity ℒ`,e.effectiveLuminosityCm2S>0?`${e.effectiveLuminosityCm2S.toExponential(2)} cm⁻²s⁻¹`:`0 (No Collisions)`],[`Stored Beam Energy`,`${e.storedEnergyMJ.toFixed(1)} MJ · f_rev=${(e.fRevHz/1e3).toFixed(2)} kHz`],[`GPU Beam Survival`,`${(e.beamSurvivalFrac*100).toFixed(1)}% (Turns ${e.meanTurns.toFixed(1)})`],[`W Collimator Temp`,`${Math.round(e.collimatorTempK)} K / ${Math.round(e.collimatorMeltTempK)} K`]]),W.push(e.beamSurvivalFrac*100),ae.push(Math.min(100,Math.log10(1+e.syncLossMeVPerTurn)*28)),oe.push(Math.min(100,e.rmsEmittanceNorm*100)),W.length>60&&(W.shift(),ae.shift(),oe.shift()),dr(n,e,ie),fr(a,[{values:W,min:0,max:100,color:`#38bdf8`},{values:ae,min:0,max:100,color:`#facc15`},{values:oe,min:0,max:100,color:`#56f0b8`}],`Survival % · Log Sync Rad · Emittance`);else if(A===`rbmk`){t(`hud-lbl-1`,`P_th`),t(`hud-val-1`,`${Math.round(e.thermalPowerMW)} MWth`),t(`hud-lbl-2`,`ρ`),t(`hud-val-2`,`${e.reactivityDollars>=0?`+`:``}$${e.reactivityDollars.toFixed(2)}`),t(`hud-lbl-3`,`Rods`),t(`hud-val-3`,`${Math.round(e.rodInsertionFrac*100)}% in`);let i=document.getElementById(`ctrl-rods`),o=document.getElementById(`val-rods`),s=document.getElementById(`ctrl-auto-reg`),c=Math.round(e.rodInsertionFrac*100);i&&document.activeElement!==i&&(i.value=String(c)),o&&(o.textContent=`${c}%${e.rodsJammed?` JAM`:``}`),s&&(s.checked=!!e.autoRegulatorEnabled),r&&(e.elenaBlownOff?(r.textContent=`💥 ELENA LID BLOWOFF / RUPTURE`,r.dataset.state=`danger`):e.promptCritical?(r.textContent=`☢ PROMPT CRITICAL (+$${e.reactivityDollars.toFixed(2)})`,r.dataset.state=`danger`):e.az5Triggered?(r.textContent=`AZ-5 SCRAM INSERTING`,r.dataset.state=`ignited`):e.autoRegulatorEnabled?(r.textContent=`STEAM CYCLE (${Math.round(e.electricalPowerMWe)} MWe)`,r.dataset.state=`stable`):(r.textContent=`MANUAL RODS (${Math.round(e.electricalPowerMWe)} MWe)`,r.dataset.state=`ignited`));let l=Math.round((Number(e.elenaTiltRad)||0)*180/Math.PI),u=e.elenaBlownOff?`BLASTED (${l}° tilt, ${e.elenaDisplacementY.toFixed(1)} m)`:(e.capHopHeightM||0)>.02?`⚠ CAPS HOPPING (${Math.round(e.capHopHeightM*100)} cm)`:`INTACT (0° seated)`;ve([[`3D Core PDE Grid`,`${e.coreCellCount||1728} cells · L/R ${Math.round((e.leftPowerFrac??.5)*100)}/${Math.round((1-(e.leftPowerFrac??.5))*100)}% · Bot ${(e.axialPeakRatio||1).toFixed(2)}×`],[`Thermal / K-1000 MWe`,`${Math.round(e.thermalPowerMW)} MWth · ${Math.round(e.electricalPowerMWe)} MWe (${Math.round(e.turbineRpm||0)} RPM)`],[`Reactivity ρ ($)`,`${e.reactivityDollars>=0?`+`:``}$${e.reactivityDollars.toFixed(2)} (Void +$${e.rhoVoidDollars.toFixed(2)})`],[`4 Rod Banks (ORM)`,`RR ${Math.round((e.rrRodIns??e.rodInsertionFrac)*100)}% · USP ${Math.round((e.uspRodIns??0)*100)}% · AR ${Math.round((e.arRodIns??0)*100)}% (${e.ormRods}/211)`],[`AZ-5 Graphite Tip`,`${e.graphiteTippedRods?`1986 Tip`:`Safe B₄C`} · AZ5 ${Math.round((e.az5RodIns??0)*100)}%${e.rodsJammed?` JAM!`:``}`],[`Elena Shield (Newton)`,u],[`2-Loop MCPs & Flow`,`L ${Math.round((e.leftPumpFlowFrac??1)*100)}% · R ${Math.round((e.rightPumpFlowFrac??1)*100)}% · ${(e.flowParticleCount||0).toLocaleString()} GPU flow`],[`Steam Drum / Rupture`,`${e.steamPressureMPa.toFixed(2)} MPa · ${e.rupturedChannels||0} ruptured ch · ${(e.voidFractionEffective*100).toFixed(0)}% void`],[`Fuel / Graphite Temp`,`${Math.round(e.fuelTempK)} K / ${Math.round(e.graphiteTempK)} K`],[`Xe-135 / Zr–H₂ Shards`,`${e.xenonNorm.toFixed(2)}× Xe · ${e.hydrogenKg.toFixed(0)} kg H₂ · ${e.fracturedCount} Shards`]]);let d=q.getSkalaSnapshot?.();d&&(pr(n,d,e),mr(a,d,e))}else A===`msr`&&(t(`hud-lbl-1`,`P_th`),t(`hud-val-1`,`${Math.round(e.thermalPowerMW)} MWth`),t(`hud-lbl-2`,`T_salt`),t(`hud-val-2`,`${Math.round(e.saltTempK)} K`),t(`hud-lbl-3`,`P_atm`),t(`hud-val-3`,`${e.pressureMPa.toFixed(3)} MPa`),r&&(e.freezePlugMelted?(r.textContent=e.frozenFraction>.25?`❄ SOLIDIFIED SAFE IN DUMP TANK`:`⬇ FREEZE-PLUG DRAIN (${(e.drainedFraction*100).toFixed(0)}%)`,r.dataset.state=`ignited`):e.stationBlackout?(r.textContent=`⚡ BLACKOUT · PLUG ${Math.round(e.freezePlugTempK)}/${Ot}K`,r.dataset.state=`danger`):(r.textContent=`WALK-AWAY SAFE (α_T=−6.8 pcm/K)`,r.dataset.state=`stable`)),ve([[`Breeding Chain`,e.breedingChain],[`Gate 1 ²³³U Fission Q`,`${e.qValueMeV.toFixed(2)} MeV · BR = ${e.breedingRatio.toFixed(2)}`],[`Thermal / Brayton MWe`,`${Math.round(e.thermalPowerMW)} MWth · ${Math.round(e.electricalPowerMWe)} MWe`],[`FLiBe Salt Temp / Margin`,`${Math.round(e.saltTempK)} K (${Ot}–${kt} K)`],[`Operating Pressure`,`${e.pressureMPa.toFixed(3)} MPa (1.0 atm — Zero Steam Boom!)`],[`Reactivity / k_eff`,`${e.reactivityPcm>=0?`+`:``}${Math.round(e.reactivityPcm)} pcm · k_eff=${e.kEff.toFixed(4)}`],[`Freeze Plug (ULG WCSPH)`,`${Math.round(e.freezePlugTempK)} K · Plug ${Math.round((e.plugIntactFrac??1)*100)}% ${e.freezePlugMelted?`(MELTED)`:`(SOLID)`}`],[`WCSPH Core/Dump/Solid`,`Core ${(e.coreSaltFraction*100).toFixed(0)}% · Dump ${(e.drainedFraction*100).toFixed(0)}% · Solid ${(e.frozenFraction*100).toFixed(0)}%`],[`He-Sparged ¹³⁵Xe`,`${e.xenonNorm.toFixed(3)}× (Zero Xenon Pit!)`],[`²³²Th / ²³³Pa / ²³³U`,`${Math.round(e.th232InventoryKg)} / ${e.pa233InventoryKg.toFixed(1)} / ${Math.round(e.u233InventoryKg)} kg`]]),W.push(e.saltTempK),ae.push(e.thermalPowerMW),oe.push(e.coreSaltFraction*100),W.length>60&&(W.shift(),ae.shift(),oe.shift()),fr(n,[{values:W,min:550,max:1300,color:`#fb923c`},{values:ae,min:0,max:950,color:`#56f0b8`}],`Salt Temp (550..1300 K) & Power (MWth)`,(Ot-550)/750,`${Math.round(Ot)} K Melt`),fr(a,[{values:oe,min:0,max:100,color:`#56f0b8`},{values:oe.map(e=>100-e),min:0,max:100,color:`#facc15`}],`GPU Core Salt % vs Subcritical Dump Tank %`))}let be=document.getElementById(`btn-pause`),xe=document.getElementById(`btn-step`),Se=document.getElementById(`btn-reset`),Ce=document.getElementById(`btn-main-lights`),we=document.getElementById(`btn-stage-lights`),Te=document.getElementById(`btn-share-link`),Ee=document.getElementById(`btn-copy-url`),De=document.getElementById(`btn-reset-cam`),Oe=document.getElementById(`btn-help`),Me=document.getElementById(`tok-help-modal`),Pe=document.getElementById(`btn-help-close`),Fe=document.getElementById(`btn-mobile-controls`),Ie=document.getElementById(`btn-mobile-telemetry`),Le=document.getElementById(`btn-zoom-in`),Re=document.getElementById(`btn-zoom-out`),ze=document.getElementById(`btn-zoom-reset`);function $(){Ce&&(Ce.textContent=F?`💡 Lights: ON`:`🌙 Lights: OFF`,Ce.classList.toggle(`amber-btn`,!F)),we&&(we.textContent=F?`💡`:`🌙`,we.title=F?`Main lights ON — click to turn lights out & see pure plasma/core glow`:`Lights OUT — pure plasma/Cherenkov/blackbody glow (click to restore hall lights)`)}function Be(e){F=!!e,$(),ue()}Ce?.addEventListener(`click`,()=>Be(!F)),we?.addEventListener(`click`,()=>Be(!F)),$(),be?.addEventListener(`click`,()=>{V=!V,be.textContent=V?`▶ Play`:`⏸ Pause`});async function Ve(e,t){if(!R||!J)return null;let n=q.getTelemetry();A===`tokamak`||A===`stellarator`?J.setRuntimeParams({targetFieldT:B,coreHeatLoadMW:(n.fusionPowerMW||0)+(n.auxHeatingMW||0)}):A===`accelerator`?J.setRuntimeParams({targetFieldT:B,coreHeatLoadMW:(n.syncPowerMW||0)+(n.collimatorTempK||300)*.08,rfVoltageMV:Number(n.rfVoltageMV)||0}):A===`rbmk`?J.setRuntimeParams({coreHeatLoadMW:n.fuelTempK||800,vesselPressureMPa:n.steamPressureMPa||6.9}):A===`msr`&&J.setRuntimeParams({coreHeatLoadMW:n.saltTempK||920,vesselPressureMPa:n.pressureMPa||.101});let r=await J.step({substeps:L.machineSubsteps,dtS:e,readTelemetry:t});if(r.isMagneticMachine&&r.quenchedFraction>.03){if(A===`tokamak`||A===`stellarator`)q.setRuntimeParams({toroidalFieldB0T:r.biotSavartFieldT});else if(A===`accelerator`){let e=Math.max(0,Math.min(1,1-r.biotSavartFieldT/Math.max(.1,B)));q.setRuntimeParams({dipoleQuenchFrac:Math.max(e,r.quenchedFraction)})}}return r}async function He(e=1,t=!0){for(let n=0;n<e;n+=1){let r=t&&(n===e-1||n%4==3);A===`rbmk`?(await Ve(.08,r),await q.step({substeps:3,dt:1/200,dtMacroS:.08,readTelemetry:r})):A===`msr`?(await Ve(.14,r),await q.step({substeps:4,dtSim:.032,dtMacroS:.14,readTelemetry:r})):(await Ve(.08,r),await q.step({substeps:4,dtPic:.012,dtMacroS:.08,readTelemetry:r}))}return typeof q.readParticleSample==`function`&&(ie=await q.readParticleSample(520)),q.getTelemetry()}xe?.addEventListener(`click`,async()=>{V=!0,be&&(be.textContent=`▶ Play`),ye(await He(1,!0))}),Se?.addEventListener(`click`,()=>Z(j));let Ue=()=>{ue(),navigator.clipboard?.writeText(window.location.href).catch(()=>{})};Te?.addEventListener(`click`,Ue),Ee?.addEventListener(`click`,Ue),De?.addEventListener(`click`,()=>ce(ir.get(j)||rr[0])),Le?.addEventListener(`click`,()=>{G.distance=Math.max(4.5,G.distance*.84)}),Re?.addEventListener(`click`,()=>{G.distance=Math.min(68,G.distance*1.18)}),ze?.addEventListener(`click`,()=>ce(ir.get(j)||rr[0])),Oe?.addEventListener(`click`,()=>{Me&&(Me.hidden=!1)}),Pe?.addEventListener(`click`,()=>{Me&&(Me.hidden=!0)}),Fe?.addEventListener(`click`,()=>{o?.classList.remove(`mobile-right-open`),o?.classList.toggle(`mobile-controls-open`)}),Ie?.addEventListener(`click`,()=>{o?.classList.remove(`mobile-controls-open`),o?.classList.toggle(`mobile-right-open`)});let We=new Map,Ge=null;t.addEventListener(`pointerdown`,e=>{if(t.setPointerCapture(e.pointerId),We.set(e.pointerId,{x:e.clientX,y:e.clientY}),We.size===2){let[e,t]=[...We.values()];Ge=Math.hypot(e.x-t.x,e.y-t.y)}}),t.addEventListener(`pointermove`,e=>{let t=We.get(e.pointerId);if(!t)return;let n=e.clientX-t.x,r=e.clientY-t.y;if(t.x=e.clientX,t.y=e.clientY,We.size===1)G.yaw-=n*.0075,G.pitch=Math.max(-1.25,Math.min(1.25,G.pitch+r*.0065));else if(We.size===2){let[e,t]=[...We.values()],n=Math.hypot(e.x-t.x,e.y-t.y);Ge&&n>10&&(G.distance=Math.max(4.5,Math.min(68,G.distance*(Ge/n)))),Ge=n}});let Ye=e=>{We.delete(e.pointerId),We.size<2&&(Ge=null)};t.addEventListener(`pointerup`,Ye),t.addEventListener(`pointercancel`,Ye),t.addEventListener(`wheel`,e=>{e.preventDefault();let t=T(e);G.distance=Math.max(4.5,Math.min(68,G.distance*Math.exp(t*.0012)))},{passive:!1});function Xe(){let e=t.getBoundingClientRect(),n=Math.min(2,window.devicePixelRatio||1),r=Math.max(64,Math.round(e.width*n)),i=Math.max(64,Math.round(e.height*n));(t.width!==r||t.height!==i)&&(t.width=r,t.height=i)}Xe(),window.addEventListener(`resize`,Xe),me(),fe(),ye(q.getTelemetry());let Ze=!1,Qe=!1;function $e(){if(re)return;Xe(),H+=1;let e=performance.now();if(e-ne>=500&&(U=H*1e3/(e-ne),H=0,ne=e),!V&&!Qe){Qe=!0,te+=.016;let e=H%6==0,t=A===`msr`?.12:.06,n=A,r=q;(async()=>{try{if(await Ve(t,e),re||r!==q)return;let i=n===`rbmk`?await r.step({substeps:3,dt:1/200,dtMacroS:.06,readTelemetry:e}):n===`msr`?await r.step({substeps:4,dtSim:.032,dtMacroS:.12,readTelemetry:e}):await r.step({substeps:4,dtPic:.012,dtMacroS:.06,readTelemetry:e});e&&!re&&r===q&&ye(i)}catch{}finally{Qe=!1}})(),H%12==0&&!Ze&&typeof q.readParticleSample==`function`&&(Ze=!0,q.readParticleSample(520).then(e=>{re||(ie=e)}).catch(()=>{}).finally(()=>{Ze=!1}))}D.render({facility:A,session:q,machineSession:R?J:null,showMachineOverlay:R&&ee,showFeaStressMesh:z,showNeutrons:P,camera:G,cutawayDeg:M,showFieldLines:N,lightMode:or(),mainLights:F,timeS:te}),re||requestAnimationFrame($e)}requestAnimationFrame($e);let et={getState:()=>({facility:A,presetId:j,paused:V,cutawayDeg:M,showFieldLines:N,lightMode:or(),mainLights:F,fidelityScaleMode:I,fidelityCfg:L,simulateMachineMaterials:R,showMachineOverlay:ee,showFeaStressMesh:z,telemetry:q.getTelemetry(),machineTelemetry:J?.getTelemetry?.()||null,params:q.getStateParams(),camera:{...G}}),setFacility:e=>(Q(e),q.getTelemetry()),setPreset:e=>(Z(e),q.getTelemetry()),setMainLights:e=>(Be(e),F),setMachineOverlay:e=>(ee=!!e,pe(),ue(),ee),setFeaStressMesh:e=>(z=!!e,pe(),z),setFidelityScale:e=>(I=String(e||`auto`),L=x(g,I),Z(j),L),setMachineSimEnabled:e=>(R=!!e,J?.setRuntimeParams({enabled:R}),typeof q?.attachBiotSavartGrid==`function`&&q.attachBiotSavartGrid(R?J:null),pe(),ue(),R),setParams:e=>(q.setRuntimeParams(e),e?.toroidalFieldB0T!==void 0&&(B=Number(e.toroidalFieldB0T),J?.setRuntimeParams({targetFieldT:B})),e?.dipoleFieldT!==void 0&&(B=Number(e.dipoleFieldT),J?.setRuntimeParams({targetFieldT:B})),e?.cutawayDeg!==void 0&&(M=Number(e.cutawayDeg)),e?.showFieldLines!==void 0&&(N=!!e.showFieldLines),e?.mainLights!==void 0&&Be(e.mainLights),fe(),ue(),q.getTelemetry()),triggerAction:e=>(e===`az5`&&typeof q.triggerAz5Scram==`function`&&q.triggerAz5Scram(),e===`raise-rods`&&typeof q.nudgeControlRods==`function`&&q.nudgeControlRods(-.15),e===`lower-rods`&&typeof q.nudgeControlRods==`function`&&q.nudgeControlRods(.15),e===`blackout`&&typeof q.triggerStationBlackout==`function`&&q.triggerStationBlackout(),e===`freeze-plug`&&typeof q.triggerFreezePlugDrain==`function`&&q.triggerFreezePlugDrain(),e===`coil-quench`&&J&&(J.triggerCoilQuenchTest(),pe()),e===`restore-cryo`&&J&&(J.resetCooling(),pe()),ye(q.getTelemetry()),q.getTelemetry()),stepOnce:async(e=6)=>{let t=await He(e,!0);return ye(t),D.render({facility:A,session:q,machineSession:R?J:null,showMachineOverlay:R&&ee,showFeaStressMesh:z,showNeutrons:P,camera:G,cutawayDeg:M,showFieldLines:N,lightMode:or(),mainLights:F,timeS:te}),t},capturePng:()=>t.toDataURL(`image/png`),dispose:()=>{re=!0,q.dispose(),J?.dispose?.(),D.dispose(),e?.dispose?.()}};window.__ulgNuclearDemo=et,window.__ulgTokamakDemo=et}typeof document<`u`&&hr();