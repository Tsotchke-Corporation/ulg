import{Ja as e,Ua as t}from"./src-BbyaNRh5.js";import{r as n}from"./molecularHartreeFockWebGpu-DWBGea_T.js";import{B as r,C as i,Gn as a,H as o,M as s,Q as c,U as l,Un as u,W as d,Wn as f,Y as p,Yn as m,k as h,q as g,z as _,zn as v}from"./canonicalMaterialLookup-BC63EjV0.js";import{g as y,m as b}from"./webgpuComputeLayout-GEVTQGcM.js";var ee=`ulg.gpumath.molecular-dynamics-webgpu.v1`,x=Object.freeze({LENNARD_JONES:0,MORSE_EAM:1,STILLINGER_WEBER:2}),S=Object.freeze({EQUILIBRIUM:0,STRAIN:1,ACOUSTIC:2,SHEAR_NEMD:3,THERMAL_NEMD:4,SURFACE_SLAB:5}),C=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),w=10.1805057,T=8617333262e-14,E=128,D=131072,O=`
struct MdParams {
  // x=atomCount, y=potentialModel (0=LJ, 1=Morse+EAM, 2=SW), z=rdfStride (>=1),
  // w=thermostatActive (bit0) | wallYActive (bit1) | (expMode << 8)
  counts: vec4<u32>,
  // x=boxLx, y=boxLy, z=boxLz, w=dt_internal
  box_dt: vec4<f32>,
  // x=epsilon_ev, y=sigma_or_r0_A, z=alpha_or_lambda, w=rcut_A
  pot0: vec4<f32>,
  // x=eam_A_ev, y=eam_beta, z=sw_gamma_or_p, w=target_temp_k
  pot1: vec4<f32>,
  // x=thermostat_alpha (dt / tau), y=scale_factor, z=collect_telemetry, w=shear_wall_vel
  ctrl: vec4<f32>,
  // x=hot_vel_scale, y=cold_vel_scale, z=strain_sx, w=strain_sy
  nemd: vec4<f32>,
  // x=strain_sz, y=shear_xy, z=pulse_amp, w=pulse_pol (0=longitudinal X, 1=transverse Y)
  nemd2: vec4<f32>,
  // x=cellNx, y=cellNy, z=cellNz, w=nextBase (0 = direct O(N^2), >0 = O(N) linked-list active & atom_next base offset)
  cell_cfg: vec4<u32>,
  // x=r_nn_A, y=ideal_coord, z=melting_t_k, w=max_dv_step
  phase_cfg: vec4<f32>,
  // x=energyScale, y=msdScale, z=vacfScale, w=coordScale (dynamic anti-overflow scaling up to 100K+ atoms!)
  scale_cfg: vec4<f32>,
  // x=gravity_acc_int (A/t0^2 along -Y), y=v_cm_y (COM-frame thermostat), z=wall_dc_A, w=wall_k_ev_per_A2
  grav_cfg: vec4<f32>,
};

const EMPTY_CELL_U: u32 = 0xFFFFFFFFu;
const MAX_CELL_WALK_U: u32 = 4096u;

@group(0) @binding(0) var<uniform> params: MdParams;
// pos: xyz in [0, box), w = normalized local first-shell coordination (z_i / Z_ideal)
@group(0) @binding(1) var<storage, read_write> pos: array<vec4<f32>>;
// vel: vxyz (A/t0), w = mass (u)
@group(0) @binding(2) var<storage, read_write> vel: array<vec4<f32>>;
// force: fxyz (eV/A), w = per-atom potential energy (eV)
@group(0) @binding(3) var<storage, read_write> force: array<vec4<f32>>;
// unwrapped: xyz unwrapped coords for exact MSD, w = EAM embedding derivative F'(rho)
@group(0) @binding(4) var<storage, read_write> unwrapped: array<vec4<f32>>;
// init_state: [0..n-1] = pos_init (MSD ref), [n..2n-1] = vel_init (VACF/VDOS ref)
@group(0) @binding(5) var<storage, read> init_state: array<vec4<f32>>;
// telemetry: fixed-point scaled atomic accumulators (scaled dynamically by scale_cfg!)
//   [0]=E_kin*eS, [1]=E_pot*eS, [2]=virial*eS, [3]=msd*mS,
//   [4]=px*eS, [5]=py*eS, [6]=pz*eS, [7]=sxy*eS, [8]=sxz*eS, [9]=syz*eS,
//   [10]=vir_x*eS, [11]=vir_y*eS, [12]=vir_z*eS, [13]=kin_x*eS, [14]=kin_y*eS, [15]=kin_z*eS,
//   [16..79]=RDF histogram bins, [80]=vacf_num*vS, [81]=vacf_den*vS, [82]=heat_add*vS, [83]=heat_rem*vS,
//   [84..115]=8 spatial slabs * 4 (count, ke*eS, vx*eS, vy*eS),
//   [116]=coord_sum*cS, [117]=solid_count, [118]=liquid_count, [119]=vapor_count
@group(0) @binding(6) var<storage, read_write> telemetry: array<atomic<i32>>;
// cell_grid (single lock-free linked-cell buffer — total storage buffers = 7 <= 8 WebGPU baseline!):
//   [0 .. nextBase-1]           = cell_head[cid] (EMPTY_CELL_U if empty)
//   [nextBase .. nextBase+n-1]  = atom_next[i]   (next atom index in cell)
@group(0) @binding(7) var<storage, read_write> cell_grid: array<atomic<u32>>;

fn min_image(d: vec3<f32>, box_l: vec3<f32>) -> vec3<f32> {
  return d - box_l * round(d / box_l);
}

fn min_image_cfg(d: vec3<f32>, box_l: vec3<f32>, wall_y: bool) -> vec3<f32> {
  var out = d - box_l * round(d / box_l);
  if (wall_y) {
    out.y = d.y;
  }
  return out;
}

fn wrap_box(p: vec3<f32>, box_l: vec3<f32>) -> vec3<f32> {
  return p - box_l * floor(p / box_l);
}

fn atom_cell_coord(p: vec3<f32>, box_l: vec3<f32>, dims: vec3<u32>) -> vec3<u32> {
  let f = clamp(p / max(vec3<f32>(1.0e-5), box_l), vec3<f32>(0.0), vec3<f32>(0.999999));
  let c = vec3<u32>(floor(f * vec3<f32>(dims)));
  return min(c, dims - vec3<u32>(1u));
}

fn cell_linear_idx(c: vec3<u32>, dims: vec3<u32>) -> u32 {
  return (c.z * dims.y + c.y) * dims.x + c.x;
}

@compute @workgroup_size(64)
fn reset_telemetry(@builtin(global_invocation_id) id: vec3<u32>) {
  if (id.x < 128u) {
    atomicStore(&telemetry[id.x], 0);
  }
}

@compute @workgroup_size(64)
fn clear_cell_list(@builtin(global_invocation_id) id: vec3<u32>) {
  let total_cells = params.cell_cfg.w;
  if (id.x < total_cells) {
    atomicStore(&cell_grid[id.x], EMPTY_CELL_U);
  }
}

@compute @workgroup_size(64)
fn build_cell_list(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  let next_base = params.cell_cfg.w;
  if (i >= params.counts.x || next_base == 0u) { return; }
  let dims = max(params.cell_cfg.xyz, vec3<u32>(1u));
  let cc = atom_cell_coord(pos[i].xyz, params.box_dt.xyz, dims);
  let cid = cell_linear_idx(cc, dims);
  let prev = atomicExchange(&cell_grid[cid], i);
  atomicStore(&cell_grid[next_base + i], prev);
}

@compute @workgroup_size(64)
fn apply_affine_strain(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= params.counts.x) { return; }
  let box_l = params.box_dt.xyz;
  let wall_y = (params.counts.w & 2u) != 0u;
  let s_vec = vec3<f32>(params.nemd.z, params.nemd.w, params.nemd2.x);
  var p3 = pos[i].xyz * s_vec;
  p3.x = p3.x + params.nemd2.y * (p3.y - 0.5 * box_l.y);
  var p_wrapped = wrap_box(p3, box_l);
  if (wall_y) {
    let y_pad = min(0.15, 0.04 * box_l.y);
    p_wrapped.y = clamp(p3.y, y_pad, box_l.y - y_pad);
  }
  pos[i] = vec4<f32>(p_wrapped, pos[i].w);
  var u3 = unwrapped[i].xyz * s_vec;
  u3.x = u3.x + params.nemd2.y * (u3.y - 0.5 * box_l.y);
  unwrapped[i] = vec4<f32>(u3, unwrapped[i].w);
}

@compute @workgroup_size(64)
fn inject_acoustic_pulse(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= params.counts.x) { return; }
  let box_l = params.box_dt.xyz;
  let fx = pos[i].x / max(1.0e-5, box_l.x);
  let d = fx - 0.14;
  let env = exp(-(d * d) / (2.0 * 0.055 * 0.055));
  let env_back = exp(-((fx - 0.86) * (fx - 0.86)) / (2.0 * 0.055 * 0.055));
  let amp = params.nemd2.z * (env - 0.25 * env_back);
  var v4 = vel[i];
  if (params.nemd2.w < 0.5) {
    v4.x = v4.x + amp; // Longitudinal P-wave (v_L)
  } else {
    v4.y = v4.y + amp; // Transverse S-wave (v_T)
  }
  vel[i] = v4;
}

@compute @workgroup_size(64)
fn vv_half_kick_drift(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= params.counts.x) { return; }
  let dt = params.box_dt.w;
  let box_l = params.box_dt.xyz;
  let wall_y = (params.counts.w & 2u) != 0u;
  let v4 = vel[i];
  let m = max(v4.w, 1.0e-6);
  let f3 = force[i].xyz;
  var dv = (0.5 * dt / m) * f3;
  let max_dv = params.phase_cfg.w;
  if (max_dv > 0.0) {
    let dv_len = length(dv);
    if (dv_len > max_dv) {
      dv = dv * (max_dv / dv_len);
    }
  }
  var v_half = v4.xyz + dv;
  let dr = v_half * dt;
  let p_raw = pos[i].xyz + dr;
  var p_new = wrap_box(p_raw, box_l);
  if (wall_y) {
    let y_pad = min(0.15, 0.04 * box_l.y);
    var py = p_raw.y;
    if (py < y_pad) {
      py = y_pad + (y_pad - py) * 0.5;
      if (v_half.y < 0.0) { v_half.y = -v_half.y * 0.85; }
    } else if (py > box_l.y - y_pad) {
      py = (box_l.y - y_pad) - (py - (box_l.y - y_pad)) * 0.5;
      if (v_half.y > 0.0) { v_half.y = -v_half.y * 0.85; }
    }
    p_new.y = clamp(py, y_pad, box_l.y - y_pad);
  }
  pos[i] = vec4<f32>(p_new, pos[i].w);
  unwrapped[i] = vec4<f32>(unwrapped[i].xyz + dr, unwrapped[i].w);
  vel[i] = vec4<f32>(v_half, m);
}

// Pre-pass for Finnis-Sinclair EAM metallic electron density rho_i = sum_j phi(r_ij)
@compute @workgroup_size(64)
fn compute_eam_density(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  let n = params.counts.x;
  if (i >= n || params.counts.y != 1u) { return; }
  let box_l = params.box_dt.xyz;
  let wall_y = (params.counts.w & 2u) != 0u;
  let r0 = params.pot0.y;
  let rcut = params.pot0.w;
  let rcut2 = rcut * rcut;
  let beta = max(params.pot1.y, 0.25);
  let pi = pos[i].xyz;
  var rho = 0.0;

  let next_base = params.cell_cfg.w;
  if (next_base > 0u) {
    let dims = max(params.cell_cfg.xyz, vec3<u32>(1u));
    let ci = atom_cell_coord(pi, box_l, dims);
    let dx_min = select(0i, -1i, dims.x >= 3u);
    let dx_max = select(i32(dims.x) - 1i, 1i, dims.x >= 3u);
    let dy_min = select(0i, -1i, dims.y >= 3u);
    let dy_max = select(i32(dims.y) - 1i, 1i, dims.y >= 3u);
    let dz_min = select(0i, -1i, dims.z >= 3u);
    let dz_max = select(i32(dims.z) - 1i, 1i, dims.z >= 3u);
    for (var dz = dz_min; dz <= dz_max; dz = dz + 1i) {
      let cz = select(u32(dz), u32((i32(ci.z) + dz + i32(dims.z)) % i32(dims.z)), dims.z >= 3u);
      for (var dy = dy_min; dy <= dy_max; dy = dy + 1i) {
        let cy_raw = select(dy, i32(ci.y) + dy, dims.y >= 3u);
        if (wall_y && (cy_raw < 0i || cy_raw >= i32(dims.y))) { continue; }
        let cy = select(u32(cy_raw), u32((cy_raw + i32(dims.y)) % i32(dims.y)), !wall_y && dims.y >= 3u);
        for (var dx = dx_min; dx <= dx_max; dx = dx + 1i) {
          let cx = select(u32(dx), u32((i32(ci.x) + dx + i32(dims.x)) % i32(dims.x)), dims.x >= 3u);
          let cid = cell_linear_idx(vec3<u32>(cx, cy, cz), dims);
          var j = atomicLoad(&cell_grid[cid]);
          var guard = 0u;
          while (j != EMPTY_CELL_U && guard < MAX_CELL_WALK_U) {
            if (j != i) {
              let d = min_image_cfg(pi - pos[j].xyz, box_l, wall_y);
              let r2 = dot(d, d);
              if (r2 < rcut2 && r2 > 1.0e-8) {
                let r = sqrt(r2);
                let sf = 1.0 - r / rcut;
                rho = rho + exp(-beta * (r - r0)) * sf * sf;
              }
            }
            j = atomicLoad(&cell_grid[next_base + j]);
            guard = guard + 1u;
          }
        }
      }
    }
  } else {
    for (var j = 0u; j < n; j = j + 1u) {
      if (j == i) { continue; }
      let d = min_image_cfg(pi - pos[j].xyz, box_l, wall_y);
      let r2 = dot(d, d);
      if (r2 < rcut2 && r2 > 1.0e-8) {
        let r = sqrt(r2);
        let sf = 1.0 - r / rcut;
        rho = rho + exp(-beta * (r - r0)) * sf * sf;
      }
    }
  }

  let a_eam = params.pot1.x;
  let dF = -0.5 * a_eam / sqrt(max(rho, 1.0e-6));
  unwrapped[i].w = dF;
  force[i].w = -a_eam * sqrt(max(rho, 0.0));
}

@compute @workgroup_size(64)
fn compute_forces(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  let n = params.counts.x;
  if (i >= n) { return; }
  let model = params.counts.y;
  let rdf_stride = max(1u, params.counts.z);
  let sample_rdf = params.ctrl.z > 0.5 && (i % rdf_stride) == 0u;
  let wall_y = (params.counts.w & 2u) != 0u;
  let box_l = params.box_dt.xyz;
  let eps = params.pot0.x;
  let sig = params.pot0.y;
  let alpha = params.pot0.z;
  let rcut = params.pot0.w;
  let rcut2 = rcut * rcut;
  let r_coord_cut = 1.25 * max(1.2, params.phase_cfg.x);
  let r_coord_cut2 = r_coord_cut * r_coord_cut;
  let ideal_coord = max(2.0, params.phase_cfg.y);
  let pi = pos[i].xyz;

  var fi = vec3<f32>(0.0);
  var epot_i = select(0.0, force[i].w, model == 1u);
  var vir_v = vec3<f32>(0.0);
  var sxy = 0.0;
  var sxz = 0.0;
  var syz = 0.0;
  var coord_i = 0u;

  let inv_rc = sig / rcut;
  let sr2_c = inv_rc * inv_rc;
  let sr6_c = sr2_c * sr2_c * sr2_c;
  let lj_ecut = 4.0 * eps * (sr6_c * sr6_c - sr6_c);
  let lj_fcut = 24.0 * eps * (2.0 * sr6_c * sr6_c - sr6_c) / rcut;

  let dFi = unwrapped[i].w;
  let beta = max(params.pot1.y, 0.25);

  var nb_vec: array<vec3<f32>, 16>;
  var nb_r: array<f32, 16>;
  var nb_idx: array<u32, 16>;
  var nb_count = 0u;

  let next_base = params.cell_cfg.w;
  if (next_base > 0u) {
    let dims = max(params.cell_cfg.xyz, vec3<u32>(1u));
    let ci = atom_cell_coord(pi, box_l, dims);
    let dx_min = select(0i, -1i, dims.x >= 3u);
    let dx_max = select(i32(dims.x) - 1i, 1i, dims.x >= 3u);
    let dy_min = select(0i, -1i, dims.y >= 3u);
    let dy_max = select(i32(dims.y) - 1i, 1i, dims.y >= 3u);
    let dz_min = select(0i, -1i, dims.z >= 3u);
    let dz_max = select(i32(dims.z) - 1i, 1i, dims.z >= 3u);
    for (var dz = dz_min; dz <= dz_max; dz = dz + 1i) {
      let cz = select(u32(dz), u32((i32(ci.z) + dz + i32(dims.z)) % i32(dims.z)), dims.z >= 3u);
      for (var dy = dy_min; dy <= dy_max; dy = dy + 1i) {
        let cy_raw = select(dy, i32(ci.y) + dy, dims.y >= 3u);
        if (wall_y && (cy_raw < 0i || cy_raw >= i32(dims.y))) { continue; }
        let cy = select(u32(cy_raw), u32((cy_raw + i32(dims.y)) % i32(dims.y)), !wall_y && dims.y >= 3u);
        for (var dx = dx_min; dx <= dx_max; dx = dx + 1i) {
          let cx = select(u32(dx), u32((i32(ci.x) + dx + i32(dims.x)) % i32(dims.x)), dims.x >= 3u);
          let cid = cell_linear_idx(vec3<u32>(cx, cy, cz), dims);
          var j = atomicLoad(&cell_grid[cid]);
          var guard = 0u;
          while (j != EMPTY_CELL_U && guard < MAX_CELL_WALK_U) {
            if (j != i) {
              let d = min_image_cfg(pi - pos[j].xyz, box_l, wall_y);
              let r2 = dot(d, d);
              if (r2 < rcut2 && r2 > 1.0e-8) {
                let r = sqrt(r2);
                if (r2 < r_coord_cut2) { coord_i = coord_i + 1u; }
                if (model == 2u && nb_count < 16u) {
                  nb_vec[nb_count] = -d;
                  nb_r[nb_count] = r;
                  nb_idx[nb_count] = j;
                  nb_count = nb_count + 1u;
                }
                if (sample_rdf) {
                  let bin = u32(clamp((r / rcut) * 64.0, 0.0, 63.0));
                  atomicAdd(&telemetry[16u + bin], 1);
                }
                var f_scalar = 0.0;
                var u_pair = 0.0;
                if (model == 0u) {
                  let sr = sig / r;
                  let sr2 = sr * sr;
                  let sr6 = sr2 * sr2 * sr2;
                  let sr12 = sr6 * sr6;
                  u_pair = 4.0 * eps * (sr12 - sr6) - lj_ecut + (r - rcut) * lj_fcut;
                  let f_mag = 24.0 * eps * (2.0 * sr12 - sr6) / r - lj_fcut;
                  f_scalar = f_mag / r;
                } else if (model == 1u) {
                  let ex = exp(-alpha * (r - sig));
                  let sf = 1.0 - r / rcut;
                  let sf2 = sf * sf;
                  let u_morse = eps * (ex * ex - 2.0 * ex);
                  let du_morse = 2.0 * eps * alpha * (ex - ex * ex);
                  u_pair = u_morse * sf2;
                  let du_dr = du_morse * sf2 - u_morse * (2.0 * sf / rcut);
                  let ex_rho = exp(-beta * (r - sig));
                  let drho_dr = ex_rho * (-beta * sf2 - 2.0 * sf / rcut);
                  let dFj = unwrapped[j].w;
                  let f_mag = -du_dr - (dFi + dFj) * drho_dr;
                  f_scalar = f_mag / r;
                } else {
                  let rs = r / sig;
                  let a_sw = rcut / sig;
                  let denom = rs - a_sw;
                  if (denom < -1.0e-4) {
                    let ex_sw = exp(1.0 / denom);
                    let inv_r4 = 1.0 / (rs * rs * rs * rs);
                    let term = 0.6022245584 * inv_r4 - 1.0;
                    u_pair = 7.049556277 * eps * term * ex_sw;
                    let dterm = -4.0 * 0.6022245584 * inv_r4 / rs;
                    let du_drs = 7.049556277 * eps * ex_sw * (dterm - term / (denom * denom));
                    f_scalar = -(du_drs / sig) / r;
                  }
                }
                let fij = d * f_scalar;
                fi = fi + fij;
                epot_i = epot_i + 0.5 * u_pair;
                vir_v = vir_v + 0.5 * (d * fij);
                sxy = sxy + 0.5 * d.x * fij.y;
                sxz = sxz + 0.5 * d.x * fij.z;
                syz = syz + 0.5 * d.y * fij.z;
              }
            }
            j = atomicLoad(&cell_grid[next_base + j]);
            guard = guard + 1u;
          }
        }
      }
    }
  } else {
    for (var j = 0u; j < n; j = j + 1u) {
      if (j == i) { continue; }
      let d = min_image_cfg(pi - pos[j].xyz, box_l, wall_y);
      let r2 = dot(d, d);
      if (r2 >= rcut2 || r2 <= 1.0e-8) { continue; }
      let r = sqrt(r2);
      if (r2 < r_coord_cut2) { coord_i = coord_i + 1u; }
      if (model == 2u && nb_count < 16u) {
        nb_vec[nb_count] = -d;
        nb_r[nb_count] = r;
        nb_idx[nb_count] = j;
        nb_count = nb_count + 1u;
      }
      if (sample_rdf) {
        let bin = u32(clamp((r / rcut) * 64.0, 0.0, 63.0));
        atomicAdd(&telemetry[16u + bin], 1);
      }
      var f_scalar = 0.0;
      var u_pair = 0.0;
      if (model == 0u) {
        let sr = sig / r;
        let sr2 = sr * sr;
        let sr6 = sr2 * sr2 * sr2;
        let sr12 = sr6 * sr6;
        u_pair = 4.0 * eps * (sr12 - sr6) - lj_ecut + (r - rcut) * lj_fcut;
        let f_mag = 24.0 * eps * (2.0 * sr12 - sr6) / r - lj_fcut;
        f_scalar = f_mag / r;
      } else if (model == 1u) {
        let ex = exp(-alpha * (r - sig));
        let sf = 1.0 - r / rcut;
        let sf2 = sf * sf;
        let u_morse = eps * (ex * ex - 2.0 * ex);
        let du_morse = 2.0 * eps * alpha * (ex - ex * ex);
        u_pair = u_morse * sf2;
        let du_dr = du_morse * sf2 - u_morse * (2.0 * sf / rcut);
        let ex_rho = exp(-beta * (r - sig));
        let drho_dr = ex_rho * (-beta * sf2 - 2.0 * sf / rcut);
        let dFj = unwrapped[j].w;
        let f_mag = -du_dr - (dFi + dFj) * drho_dr;
        f_scalar = f_mag / r;
      } else {
        let rs = r / sig;
        let a_sw = rcut / sig;
        let denom = rs - a_sw;
        if (denom < -1.0e-4) {
          let ex_sw = exp(1.0 / denom);
          let inv_r4 = 1.0 / (rs * rs * rs * rs);
          let term = 0.6022245584 * inv_r4 - 1.0;
          u_pair = 7.049556277 * eps * term * ex_sw;
          let dterm = -4.0 * 0.6022245584 * inv_r4 / rs;
          let du_drs = 7.049556277 * eps * ex_sw * (dterm - term / (denom * denom));
          f_scalar = -(du_drs / sig) / r;
        }
      }
      let fij = d * f_scalar;
      fi = fi + fij;
      epot_i = epot_i + 0.5 * u_pair;
      vir_v = vir_v + 0.5 * (d * fij);
      sxy = sxy + 0.5 * d.x * fij.y;
      sxz = sxz + 0.5 * d.x * fij.z;
      syz = syz + 0.5 * d.y * fij.z;
    }
  }

  // Stillinger-Weber 3-body tetrahedral term when model == 2 (covalent sp3 bonding):
  //   1. Center-vertex (i) triplets (i, j, k): f_i += grad_j + grad_k + exact triplet virial W_ijk = -r_ij x grad_j - r_ik x grad_k!
  //   2. Outer-arm gather on neighbor j triplets (j, i, k): f_i -= grad_i(j, i, k) -> exact Newton's 3rd Law (f_i + f_j + f_k == 0)!
  if (model == 2u && params.pot0.z > 0.0 && nb_count >= 1u) {
    let lambda_sw = params.pot0.z;
    let gamma_sw = max(params.pot1.z, 1.2);
    let a_sw = rcut / sig;
    if (nb_count >= 2u) {
      for (var a = 0u; a + 1u < nb_count; a = a + 1u) {
        let ra = nb_r[a] / sig;
        let da = ra - a_sw;
        if (da >= -1.0e-3) { continue; }
        let ea = exp(gamma_sw / da);
        let ua = nb_vec[a] / nb_r[a];
        for (var b = a + 1u; b < nb_count; b = b + 1u) {
          let rb = nb_r[b] / sig;
          let db = rb - a_sw;
          if (db >= -1.0e-3) { continue; }
          let eb = exp(gamma_sw / db);
          let ub = nb_vec[b] / nb_r[b];
          let cos_t = clamp(dot(ua, ub), -1.0, 1.0);
          let diff = cos_t + 0.33333333;
          let pre = lambda_sw * eps * ea * eb;
          let u3 = pre * diff * diff;
          epot_i = epot_i + u3;
          let d_cos_dj = (ub - ua * cos_t) / nb_r[a];
          let d_cos_dk = (ua - ub * cos_t) / nb_r[b];
          let d_ea_dr = -(gamma_sw / (da * da * sig));
          let d_eb_dr = -(gamma_sw / (db * db * sig));
          let grad_j = pre * (2.0 * diff * d_cos_dj + diff * diff * d_ea_dr * ua);
          let grad_k = pre * (2.0 * diff * d_cos_dk + diff * diff * d_eb_dr * ub);
          fi = fi + grad_j + grad_k;
          // Exact 3-body virial contribution W_ijk = r_ij * (-grad_j) + r_ik * (-grad_k)
          vir_v = vir_v - nb_vec[a] * grad_j - nb_vec[b] * grad_k;
          sxy = sxy - nb_vec[a].x * grad_j.y - nb_vec[b].x * grad_k.y;
          sxz = sxz - nb_vec[a].x * grad_j.z - nb_vec[b].x * grad_k.z;
          syz = syz - nb_vec[a].y * grad_j.z - nb_vec[b].y * grad_k.z;
        }
      }
    }
    // Outer-arm reciprocal forces from every neighbor j acting as central vertex of (j, i, k):
    for (var a = 0u; a < nb_count; a = a + 1u) {
      let ra = nb_r[a] / sig;
      let da = ra - a_sw;
      if (da >= -1.0e-3) { continue; }
      let j_idx = nb_idx[a];
      let pj = pos[j_idx].xyz;
      let ea = exp(gamma_sw / da);
      let u_ji = -nb_vec[a] / nb_r[a]; // unit vector from j -> i
      let d_ea_dr = -(gamma_sw / (da * da * sig));
      if (next_base > 0u) {
        let dims = max(params.cell_cfg.xyz, vec3<u32>(1u));
        let cj = atom_cell_coord(pj, box_l, dims);
        let dx_min = select(0i, -1i, dims.x >= 3u);
        let dx_max = select(i32(dims.x) - 1i, 1i, dims.x >= 3u);
        let dy_min = select(0i, -1i, dims.y >= 3u);
        let dy_max = select(i32(dims.y) - 1i, 1i, dims.y >= 3u);
        let dz_min = select(0i, -1i, dims.z >= 3u);
        let dz_max = select(i32(dims.z) - 1i, 1i, dims.z >= 3u);
        for (var dz = dz_min; dz <= dz_max; dz = dz + 1i) {
          let cz = select(u32(dz), u32((i32(cj.z) + dz + i32(dims.z)) % i32(dims.z)), dims.z >= 3u);
          for (var dy = dy_min; dy <= dy_max; dy = dy + 1i) {
            let cy_raw = select(dy, i32(cj.y) + dy, dims.y >= 3u);
            if (wall_y && (cy_raw < 0i || cy_raw >= i32(dims.y))) { continue; }
            let cy = select(u32(cy_raw), u32((cy_raw + i32(dims.y)) % i32(dims.y)), !wall_y && dims.y >= 3u);
            for (var dx = dx_min; dx <= dx_max; dx = dx + 1i) {
              let cx = select(u32(dx), u32((i32(cj.x) + dx + i32(dims.x)) % i32(dims.x)), dims.x >= 3u);
              let cid = cell_linear_idx(vec3<u32>(cx, cy, cz), dims);
              var k = atomicLoad(&cell_grid[cid]);
              var guard_k = 0u;
              while (k != EMPTY_CELL_U && guard_k < MAX_CELL_WALK_U) {
                if (k != j_idx && k != i) {
                  let r_jk_vec = min_image_cfg(pos[k].xyz - pj, box_l, wall_y);
                  let r_jk2 = dot(r_jk_vec, r_jk_vec);
                  if (r_jk2 < rcut2 && r_jk2 > 1.0e-8) {
                    let r_jk = sqrt(r_jk2);
                    let db = r_jk / sig - a_sw;
                    if (db < -1.0e-3) {
                      let eb = exp(gamma_sw / db);
                      let u_jk = r_jk_vec / r_jk;
                      let cos_t = clamp(dot(u_ji, u_jk), -1.0, 1.0);
                      let diff = cos_t + 0.33333333;
                      let pre = lambda_sw * eps * ea * eb;
                      let d_cos_di = (u_jk - u_ji * cos_t) / nb_r[a];
                      let grad_i = pre * (2.0 * diff * d_cos_di + diff * diff * d_ea_dr * u_ji);
                      fi = fi - grad_i;
                    }
                  }
                }
                k = atomicLoad(&cell_grid[next_base + k]);
                guard_k = guard_k + 1u;
              }
            }
          }
        }
      } else {
        for (var k = 0u; k < n; k = k + 1u) {
          if (k == j_idx || k == i) { continue; }
          let r_jk_vec = min_image_cfg(pos[k].xyz - pj, box_l, wall_y);
          let r_jk2 = dot(r_jk_vec, r_jk_vec);
          if (r_jk2 >= rcut2 || r_jk2 <= 1.0e-8) { continue; }
          let r_jk = sqrt(r_jk2);
          let db = r_jk / sig - a_sw;
          if (db >= -1.0e-3) { continue; }
          let eb = exp(gamma_sw / db);
          let u_jk = r_jk_vec / r_jk;
          let cos_t = clamp(dot(u_ji, u_jk), -1.0, 1.0);
          let diff = cos_t + 0.33333333;
          let pre = lambda_sw * eps * ea * eb;
          let d_cos_di = (u_jk - u_ji * cos_t) / nb_r[a];
          let grad_i = pre * (2.0 * diff * d_cos_di + diff * diff * d_ea_dr * u_ji);
          fi = fi - grad_i;
        }
      }
    }
  }

  // Optional universal gravity body force (-m * g * y_hat) & smooth C^1 harmonic floor/ceiling walls
  let g_acc = params.grav_cfg.x;
  let m_i = max(vel[i].w, 1.0e-6);
  if (g_acc > 0.0) {
    fi.y = fi.y - m_i * g_acc;
    epot_i = epot_i + m_i * g_acc * pi.y;
  }
  if (wall_y) {
    let dc = max(0.35, params.grav_cfg.z);
    let kw = max(0.0, params.grav_cfg.w);
    if (pi.y < dc) {
      let pen = dc - pi.y;
      fi.y = fi.y + kw * pen;
      epot_i = epot_i + 0.5 * kw * pen * pen;
    } else if (pi.y > box_l.y - dc) {
      let pen = pi.y - (box_l.y - dc);
      fi.y = fi.y - kw * pen;
      epot_i = epot_i + 0.5 * kw * pen * pen;
    }
  }

  pos[i] = vec4<f32>(pi, clamp(f32(coord_i) / ideal_coord, 0.0, 1.5));
  force[i] = vec4<f32>(fi, epot_i);

  if (params.ctrl.z > 0.5) {
    let e_s = params.scale_cfg.x;
    let c_s = params.scale_cfg.w;
    let vir_i = vir_v.x + vir_v.y + vir_v.z;
    atomicAdd(&telemetry[1], i32(clamp(epot_i * e_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[2], i32(clamp(vir_i * e_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[7], i32(clamp(sxy * e_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[8], i32(clamp(sxz * e_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[9], i32(clamp(syz * e_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[10], i32(clamp(vir_v.x * e_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[11], i32(clamp(vir_v.y * e_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[12], i32(clamp(vir_v.z * e_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[116], i32(f32(coord_i) * c_s));
  }
}

@compute @workgroup_size(64)
fn vv_second_kick_reduce(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= params.counts.x) { return; }
  let dt = params.box_dt.w;
  let box_l = params.box_dt.xyz;
  let v4 = vel[i];
  let m = max(v4.w, 1.0e-6);
  var dv = (0.5 * dt / m) * force[i].xyz;
  let max_dv = params.phase_cfg.w;
  if (max_dv > 0.0) {
    let dv_len = length(dv);
    if (dv_len > max_dv) {
      dv = dv * (max_dv / dv_len);
    }
  }
  var v_new = v4.xyz + dv;
  let therm_on = (params.counts.w & 1u) != 0u;
  let exp_mode = (params.counts.w >> 8u) & 15u;
  let p4 = pos[i];
  let p3 = p4.xyz;
  var heat_delta_add = 0.0;
  var heat_delta_rem = 0.0;

  if (exp_mode == 3u) {
    let fy = p3.y / max(1.0e-5, box_l.y);
    let v_wall = params.ctrl.w;
    if (fy < 0.18) {
      v_new.x = mix(v_new.x, -v_wall, 0.25);
    } else if (fy > 0.82) {
      v_new.x = mix(v_new.x, v_wall, 0.25);
    }
    if (therm_on) {
      v_new.y = v_new.y * params.ctrl.y;
      v_new.z = v_new.z * params.ctrl.y;
    }
  } else if (exp_mode == 4u) {
    let fx = p3.x / max(1.0e-5, box_l.x);
    let ke_before = 0.5 * m * dot(v_new, v_new);
    if (fx < 0.20) {
      v_new = v_new * params.nemd.x;
      let ke_after = 0.5 * m * dot(v_new, v_new);
      heat_delta_add = ke_after - ke_before;
    } else if (fx >= 0.50 && fx < 0.70) {
      v_new = v_new * params.nemd.y;
      let ke_after = 0.5 * m * dot(v_new, v_new);
      heat_delta_rem = ke_before - ke_after;
    }
  } else if (therm_on) {
    let vy_cm = select(0.0, params.grav_cfg.y, params.grav_cfg.x > 0.0);
    v_new = vec3<f32>(
      v_new.x * params.ctrl.y,
      vy_cm + (v_new.y - vy_cm) * params.ctrl.y,
      v_new.z * params.ctrl.y
    );
  }

  vel[i] = vec4<f32>(v_new, m);

  if (params.ctrl.z > 0.5) {
    let e_s = params.scale_cfg.x;
    let m_s = params.scale_cfg.y;
    let v_s = params.scale_cfg.z;
    let ekin = 0.5 * m * dot(v_new, v_new);
    let kin_v = m * (v_new * v_new);
    let disp = unwrapped[i].xyz - init_state[i].xyz;
    let msd_i = dot(disp, disp);
    let v0 = init_state[params.counts.x + i].xyz;
    let vacf_i = dot(v_new, v0);
    let vacf_d = dot(v0, v0);

    let r_nn = max(1.2, params.phase_cfg.x);
    let disp_norm = sqrt(max(0.0, msd_i)) / r_nn;
    let z_norm = p4.w;
    if (z_norm < 0.22) {
      atomicAdd(&telemetry[119], 1i);
    } else if (z_norm >= 0.45 && disp_norm < 0.36) {
      atomicAdd(&telemetry[117], 1i);
    } else {
      atomicAdd(&telemetry[118], 1i);
    }

    atomicAdd(&telemetry[0], i32(clamp(ekin * e_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[3], i32(clamp(msd_i * m_s, 0.0, 1.0e7)));
    atomicAdd(&telemetry[4], i32(clamp(m * v_new.x * e_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[5], i32(clamp(m * v_new.y * e_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[6], i32(clamp(m * v_new.z * e_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[13], i32(clamp(kin_v.x * e_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[14], i32(clamp(kin_v.y * e_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[15], i32(clamp(kin_v.z * e_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[80], i32(clamp(vacf_i * v_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[81], i32(clamp(vacf_d * v_s, 0.0, 1.0e7)));
    atomicAdd(&telemetry[82], i32(clamp(heat_delta_add * v_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[83], i32(clamp(heat_delta_rem * v_s, -1.0e7, 1.0e7)));

    let coord_f = select(p3.x / max(1.0e-5, box_l.x), p3.y / max(1.0e-5, box_l.y), exp_mode == 3u);
    let slab = u32(clamp(floor(coord_f * 8.0), 0.0, 7.0));
    let sbase = 84u + slab * 4u;
    atomicAdd(&telemetry[sbase + 0u], 1i);
    atomicAdd(&telemetry[sbase + 1u], i32(clamp(ekin * e_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[sbase + 2u], i32(clamp(v_new.x * e_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[sbase + 3u], i32(clamp(v_new.y * e_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[120], i32(clamp(p3.y / max(1.0e-5, box_l.y), 0.0, 1.0) * params.scale_cfg.w));
  }
}
`;function k(e,{positions:t,velocities:n,boxLengthsA:r,potentialModel:i=x.LENNARD_JONES,epsilonEv:a=.0103,sigmaOrR0A:o=3.405,alphaOrLambda:s=1.5,rcutA:c=8.5,eamAEv:l=0,eamBeta:u=1.2,swGamma:d=1.2,dtFs:f=2,targetTemperatureK:p=0,thermostatCouplingFs:m=0,rNearestNeighborA:h=null,idealCoordination:g=null,meltingPointK:_=null,bulkModulusGPa:v=null,cohesiveEnergyEv:k=null,crystalStructure:A=null,gravityEnabled:j=!1,gravityAccelInternal:M=null}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createMolecularDynamicsSessionWebGpu requires a live WebGPU GPUDevice`);let N=t instanceof Float32Array?t:Float32Array.from(t),P=n instanceof Float32Array?n:Float32Array.from(n),F=Math.floor(N.length/4);if(!(F>=2&&P.length===F*4))throw RangeError(`Invalid MD buffers: atomCount=${F}, velFloats=${P.length}`);let I=Number(e.limits?.maxStorageBufferBindingSize)||128*1024*1024;if(F*32>I)throw RangeError(`MD init_state (${F*32} B) exceeds device maxStorageBufferBindingSize (${I} B)`);let L=Array.isArray(r)?[Number(r[0]),Number(r[1]),Number(r[2])]:[Number(r),Number(r),Number(r)],R=String(A||``).toLowerCase(),te=Number.isFinite(Number(h))&&Number(h)>.8?Number(h):i===x.LENNARD_JONES?Number(o)*2**(1/6):Number(o),ne=Number.isFinite(Number(g))&&Number(g)>=4?Number(g):R===`bcc`||R.startsWith(`cscl`)?14:R===`diamond`||R.startsWith(`zincblende`)||R.startsWith(`cristobalite`)?4:12,re=Number.isFinite(Number(_))&&Number(_)>1?Number(_):Math.max(50,Number(p)||600),ie=Number.isFinite(Number(v))&&Number(v)>.2?Number(v):Math.max(2,Math.min(350,Number(a)*160.22/Math.max(4,te**3)*28)),ae=Math.max(1,Number(P[3])||28),oe=Number.isFinite(Number(k))&&Number(k)>.01?Number(k):Math.max(.04,Number(a)*6+Number(l)*1.6),z=F<=2e3?1e4:Math.max(10,Math.floor(2e7/F)),se=F<=2e3?1e4:Math.max(2,Math.floor(2e6/F)),ce=F<=2e3?1e5:Math.max(10,Math.floor(2e7/F)),le=F<=8e3?100:10,ue=F<=4096?1:Math.max(2,Math.floor(F/4096)),de=Math.ceil(F/ue),fe=[b(0,`uniform`),b(1,`storage`),b(2,`storage`),b(3,`storage`),b(4,`storage`),b(5,`read-only-storage`),b(6,`storage`),b(7,`storage`)],B=t=>y(e,{cacheKey:`ulg-gpumath-md-${t}.v6`,label:`ulg-gpumath-md-${t}`,code:O,entryPoint:t,bindings:fe}),V=B(`reset_telemetry`),pe=B(`clear_cell_list`),me=B(`build_cell_list`),he=B(`apply_affine_strain`),ge=B(`inject_acoustic_pulse`),_e=B(`vv_half_kick_drift`),ve=B(`compute_eam_density`),ye=B(`compute_forces`),be=B(`vv_second_kick_reduce`),H=F*16,xe=(t,n,r)=>{let i=e.createBuffer({label:t,size:Math.max(16,n?n.byteLength:H),usage:r});return n&&e.queue.writeBuffer(i,0,n),i},Se=e.createBuffer({label:`ulg-md-params`,size:176,usage:C.UNIFORM|C.COPY_DST}),Ce=xe(`ulg-md-pos`,N,C.STORAGE|C.COPY_DST|C.COPY_SRC),we=xe(`ulg-md-vel`,P,C.STORAGE|C.COPY_DST|C.COPY_SRC),Te=xe(`ulg-md-force`,new Float32Array(F*4),C.STORAGE|C.COPY_DST|C.COPY_SRC),Ee=xe(`ulg-md-unwrapped`,N,C.STORAGE|C.COPY_DST|C.COPY_SRC),De=new Float32Array(F*8);De.set(N,0),De.set(P,F*4);let U=xe(`ulg-md-init-state`,De,C.STORAGE|C.COPY_DST),W=e.createBuffer({label:`ulg-md-telemetry`,size:E*4,usage:C.STORAGE|C.COPY_SRC}),G=e.createBuffer({label:`ulg-md-telemetry-read`,size:E*4,usage:C.MAP_READ|C.COPY_DST}),Oe=Math.min(I,(D+F+64)*4),ke=Math.max(1,Math.min(D,Math.floor(Oe/4)-F-16)),Ae=e.createBuffer({label:`ulg-md-linked-cell-grid`,size:Math.max(64,(ke+F+16)*4),usage:C.STORAGE}),K=e.createBindGroup({layout:ye.bindGroupLayout,entries:[Se,Ce,we,Te,Ee,U,W,Ae].map((e,t)=>({binding:t,resource:{buffer:e}}))}),je=Number(f)/w,q=[...L],Me=Math.max(1,Number(p)||300),Ne=Me*1.25,J=Math.max(1,Me*.75),Pe=0,Fe=0,Y=!1,Ie=S.EQUILIBRIUM,X=0,Z=0,Q=0,Le=0,Re=0,ze=!!j,Be=Number.isFinite(Number(M))&&Number(M)>0?Number(M):null,Ve=1,He=0,Ue=null,We=!1,Ge=()=>{if(!ze)return 0;if(Be!=null)return Be*Ve;let e=2*oe/Math.max(1,ae*Math.max(12,L[1])),t=.14*oe/Math.max(1,ae*Math.max(1.5,te));return Math.max(15e-6,Math.min(t,e))*Ve},Ke=()=>{let e=Math.max(.5,Number(c)),t=Math.max(1,Math.floor(L[0]/e)),n=Math.max(1,Math.floor(L[1]/e)),r=Math.max(1,Math.floor(L[2]/e));if(t*n*r>ke){let e=Math.cbrt(ke/(t*n*r));for(t=Math.max(1,Math.floor(t*e)),n=Math.max(1,Math.floor(n*e)),r=Math.max(1,Math.floor(r*e));t*n*r>ke;)if(t>=n&&t>=r&&t>1)--t;else if(n>=r&&n>1)--n;else if(r>1)--r;else break}let i=t*n*r,a=+(F>=128&&i>=8);return{nx:t,ny:n,nz:r,totalCells:i,useCellList:a,nextBase:a?i:0}},$=({collectTelemetry:t=!1,scaleVel:n=1,useThermostat:r=!1,hotScale:h=1,coldScale:g=1,strainSx:_=1,strainSy:v=1,strainSz:y=1,shearXY:b=0,pulseAmp:ee=0,pulsePol:x=0,dtScale:S=1}={})=>{let C=Math.max(.05,Math.min(1,Number(S)||1)),w=Number(f)*C,T=je*C,E=Ke(),D=r?Math.max(.45,.28*te/Math.max(.02,T)):0,O=Ge(),k=ze&&O>0,A=Math.min(.85*te,.14*L[1]),j=k?.025*ae/Math.max(4e-4,T*T):0,M=new ArrayBuffer(176),N=!!r|(k?2:0)|(Ie&15)<<8;return new Uint32Array(M,0,4).set([F,i,ue,N]),new Float32Array(M,16,4).set([L[0],L[1],L[2],T]),new Float32Array(M,32,4).set([a,o,s,c]),new Float32Array(M,48,4).set([l,u,d,p]),new Float32Array(M,64,4).set([m>0?w/m:0,n,+!!t,X]),new Float32Array(M,80,4).set([h,g,_,v]),new Float32Array(M,96,4).set([y,b,ee,x]),new Uint32Array(M,112,4).set([E.nx,E.ny,E.nz,E.nextBase]),new Float32Array(M,128,4).set([te,ne,re,D]),new Float32Array(M,144,4).set([z,se,ce,le]),new Float32Array(M,160,4).set([O,k?He:0,A,j]),e.queue.writeBuffer(Se,0,M),E},qe=Math.ceil(F/64);function Je(e,t){t.nextBase>0&&(e.setPipeline(pe.pipeline),e.dispatchWorkgroups(Math.max(1,Math.ceil(t.totalCells/64))),e.setPipeline(me.pipeline),e.dispatchWorkgroups(qe)),i===x.MORSE_EAM&&(e.setPipeline(ve.pipeline),e.dispatchWorkgroups(qe)),e.setPipeline(ye.pipeline),e.dispatchWorkgroups(qe)}function Ye(e,{shearWallVel:t=0,thermalDeltaT:n=0}={}){Ie=Math.max(0,Math.min(5,Math.trunc(Number(e)||0))),X=Number(t)||0,Z=Number(n)||0}function Xe(e,{accelInternal:t=null,strength:n=null}={}){let r=!!e;return t!==void 0&&(Be=t!=null&&Number.isFinite(Number(t))&&Number(t)>0?Number(t):null),n!=null&&Number.isFinite(Number(n))&&Number(n)>0&&(Ve=Math.max(.1,Math.min(5,Number(n)))),r!==ze&&(ze=r,He=0,Y=!1),Ze()}function Ze(){let e=Ge(),t=e*(1e6/(w*w));return{enabled:ze,strength:Ve,accelInternal:e,accelAPerPs2:t}}function Qe({strainX:t=0,strainY:n=0,strainZ:r=0,shearXY:i=0}={}){if(We)return;let a=Math.max(.82,Math.min(1.22,1+Number(t||0))),o=Math.max(.82,Math.min(1.22,1+Number(n||0))),s=Math.max(.82,Math.min(1.22,1+Number(r||0))),c=Math.max(-.22,Math.min(.22,Number(i||0))),l=Math.max(q[0]*.78,Math.min(q[0]*2.35,L[0]*a)),u=Math.max(q[1]*.78,Math.min(q[1]*2.35,L[1]*o)),d=Math.max(q[2]*.78,Math.min(q[2]*2.35,L[2]*s)),f=l/Math.max(1e-6,L[0]),p=u/Math.max(1e-6,L[1]),m=d/Math.max(1e-6,L[2]);L[0]=l,L[1]=u,L[2]=d,Q=(L[0]-q[0])/Math.max(1e-6,q[0]),Le=(L[1]-q[1])/Math.max(1e-6,q[1]),Re+=c,$({strainSx:f,strainSy:p,strainSz:m,shearXY:c});let h=e.createCommandEncoder({label:`ulg-md-apply-strain`}),g=h.beginComputePass();g.setBindGroup(0,K),g.setPipeline(he.pipeline),g.dispatchWorkgroups(qe),g.end(),e.queue.submit([h.finish()]),Y=!1}function $e({polarization:t=`longitudinal`,amplitude:n=.36}={}){if(We)return;let r=+(t===`transverse`);$({pulseAmp:Number(n)||.36,pulsePol:r});let i=e.createCommandEncoder({label:`ulg-md-inject-acoustic`}),a=i.beginComputePass();a.setBindGroup(0,K),a.setPipeline(ge.pipeline),a.dispatchWorkgroups(qe),a.end(),e.queue.submit([i.finish()])}function et(){if(We)return;let t=e.createCommandEncoder({label:`ulg-md-reset-vacf`});t.copyBufferToBuffer(we,0,U,H,H),e.queue.submit([t.finish()])}function tt(){if(We)return;let t=e.createCommandEncoder({label:`ulg-md-reset-msd`});t.copyBufferToBuffer(Ee,0,U,0,H),t.copyBufferToBuffer(we,0,U,H,H),e.queue.submit([t.finish()])}async function nt(t=10,{readTelemetry:n=!0,temperatureK:r=p,nptBarostatGPa:i=null,nonBlocking:a=!1,dtScale:o=1}={}){if(We)return null;if(n&&Ue){if(a)return null;try{await Ue}catch{}if(We)return null}let s=Math.max(1,Math.trunc(Number(t))),l=Math.max(.05,Math.min(1,Number(o)||1)),u=Number(f)*l,d=Number(r)>0&&Number(m)>0,h=1;if(d&&Me>0){let e=Math.max(1,Number(r)),t=Math.max(u,Number(m)),n=Math.exp(-(s*u)/t),i=e+(Me-e)*n;h=Math.max(.15,Math.min(6,i/Math.max(.5,Me)))**(.5/s)}let g=Math.max(5,Number(r)||300),_=Math.max(10,Math.min(g*.65,Z||g*.35)),v=g+_,y=Math.max(5,g-_),b=Math.max(1,Math.min(s,14)),x=Math.max(.5,Math.min(2.8,v/Math.max(10,Ne))),w=Math.max(.3,Math.min(1.6,y/Math.max(10,J))),D=Math.max(.96,Math.min(1.018,x**(.5/b))),O=Math.max(.955,Math.min(1.015,w**(.5/b)));if(!Y||s>1){let t=e.createCommandEncoder({label:`ulg-md-batch-${s}`});if(!Y){let e=$({collectTelemetry:!1,scaleVel:1,useThermostat:!1,hotScale:1,coldScale:1,dtScale:l}),n=t.beginComputePass({label:`ulg-md-init-forces`});n.setBindGroup(0,K),Je(n,e),n.end(),Y=!0}if(s>1){let e=$({collectTelemetry:!1,scaleVel:h,useThermostat:d,hotScale:D,coldScale:O,dtScale:l}),n=t.beginComputePass({label:`ulg-md-steps-loop`});n.setBindGroup(0,K);for(let t=0;t<s-1;t+=1)n.setPipeline(_e.pipeline),n.dispatchWorkgroups(qe),Je(n,e),n.setPipeline(be.pipeline),n.dispatchWorkgroups(qe);n.end()}e.queue.submit([t.finish()])}let k=e.createCommandEncoder({label:`ulg-md-final-step`}),A=$({collectTelemetry:n,scaleVel:h,useThermostat:d,hotScale:D,coldScale:O,dtScale:l}),j=k.beginComputePass({label:`ulg-md-final-pass`});if(j.setBindGroup(0,K),n&&(j.setPipeline(V.pipeline),j.dispatchWorkgroups(2)),j.setPipeline(_e.pipeline),j.dispatchWorkgroups(qe),Je(j,A),j.setPipeline(be.pipeline),j.dispatchWorkgroups(qe),j.end(),n&&k.copyBufferToBuffer(W,0,G,0,E*4),e.queue.submit([k.finish()]),Pe+=s,Fe+=s*u,!n)return null;let M=(async()=>{if(await G.mapAsync(C.MAP_READ),We){try{G.unmap()}catch{}return null}let e=new Int32Array(G.getMappedRange().slice(0,E*4));G.unmap();let t=e[0]/z,n=e[1]/z,r=t+n,a=e[2]/z,o=e[3]/(se*F),s=[e[4]/z,e[5]/z,e[6]/z],l=L[0]*L[1]*L[2],d=Math.max(1,3*F-3),f=F*ae,p=s[1]/Math.max(1e-6,f),m=ze?.5*(s[0]*s[0]+s[1]*s[1]+s[2]*s[2])/Math.max(1e-6,f):0,h=2*Math.max(1e-9,t-m)/(d*T);Me=Number.isFinite(h)&&h>0?h:Me,He=ze&&Number.isFinite(p)?p:0;let g=160.2176634,_=(2*t+a)/(3*l)*g,v=[e[7]/z/l*g,e[8]/z/l*g,e[9]/z/l*g],y=[(e[13]/z+e[10]/z)/l*g,(e[14]/z+e[11]/z)/l*g,(e[15]/z+e[12]/z)/l*g],b=Math.max(0,.5*L[2]*(.5*(y[0]+y[1])-y[2])*.1),x=e[81]/ce,w=x>1e-6?Math.max(-1.2,Math.min(1.2,e[80]/ce/x)):0,D=e[82]/ce,O=e[83]/ce,k=e[116]/(le*F),j=Math.max(0,e[117]),M=Math.max(0,e[118]),N=Math.max(0,e[119]),P=e[120]/(le*F),I=Ze(),R=j/F,re=M/F,oe=N/F,ue=Math.sqrt(Math.max(0,o))/Math.max(1.2,te),fe=`solid`;oe>=.45?fe=`vapor`:oe>=.18&&re+R>=.25?fe=`boiling`:(re>=R||ue>=.28)&&(fe=`liquid`);let B=new Float32Array(8),V=new Float32Array(8),pe=new Float32Array(8),me=new Float32Array(8);for(let t=0;t<8;t+=1){let n=84+t*4,r=Math.max(0,e[n]);B[t]=r,r>0&&(V[t]=2*(e[n+1]/z)/(3*r*T),pe[t]=e[n+2]/z/r,me[t]=e[n+3]/z/r)}if(Ie===S.THERMAL_NEMD){let e=(V[0]+V[1])*.5,t=(V[4]+V[5])*.5;e>1&&(Ne=e),t>1&&(J=t)}let he=null;if(Ie===S.SHEAR_NEMD&&X>1e-4){let e=Math.max(10,Math.abs(pe[6]-pe[1])*9822.7||2*X*9822.7)/Math.max(1e-10,L[1]*.65*1e-10),t=Math.abs(v[0])*1e9;e>1&&t>0&&(he=t/e)}let ge=null;if(Ie===S.THERMAL_NEMD){let e=Math.max(1,Math.abs(V[0]-V[4])),t=Math.max(1e-10,.5*L[0]*1e-10),n=Math.max(1e-20,L[1]*L[2]*1e-20),r=.5*(Math.abs(D)+Math.abs(O))*1602176634e-28/(2*n*Math.max(1e-16,u*1e-15));r>0&&(ge=r/(e/t))}if(i!=null&&Number.isFinite(Number(i))){let e=Number(i),t=Math.max(5e-4,Math.min(.012,.065/Math.max(2,ie)));if(Ie===S.STRAIN){let n=Math.max(.99,Math.min(1.01,1+t*(y[1]-e))),r=Math.max(.99,Math.min(1.01,1+t*(y[2]-e)));(Math.abs(n-1)>1e-5||Math.abs(r-1)>1e-5)&&Qe({strainY:n-1,strainZ:r-1})}else{let n=Math.max(.985,Math.min(1.018,1+t*(_-e)));Math.abs(n-1)>1e-5&&Qe({strainX:n-1,strainY:n-1,strainZ:n-1})}}let _e=new Float32Array(64),ve=c/64,ye=F/l;for(let t=0;t<64;t+=1){let n=(t+.5)*ve,r=4*Math.PI*n*n*ve,i=Math.max(1e-9,de*ye*r);_e[t]=e[16+t]/i}let be=l/Math.max(1e-6,q[0]*q[1]*q[2]),H=Math.abs(Q)>.005?Math.max(-.2,Math.min(.49,-Le/Q)):null;return Object.freeze({schema:ee,backend:`webgpu`,usedCellList:A.nextBase>0,cellDims:Object.freeze([A.nx,A.ny,A.nz]),experimentMode:Ie,totalSteps:Pe,timeFs:Fe,atomCount:F,boxLengthsA:Object.freeze([...L]),initBoxLengthsA:Object.freeze([...q]),volumeRatio:be,strainX:Q,strainY:Le,shearXY:Re,poissonMeasured:H,kineticEnergyEv:t,potentialEnergyEv:n,totalEnergyEv:r,temperatureK:h,pressureGPa:_,diagPressureGPa:Object.freeze(y),msdA2:o,lindemannRatio:ue,meanCoordination:k,idealCoordination:ne,solidFraction:R,liquidFraction:re,vaporFraction:oe,emergentPhase:fe,gravityEnabled:I.enabled,gravityAccelInternal:I.accelInternal,gravityAccelAPerPs2:I.accelAPerPs2,meanYFrac:P,vacf:w,momentum:s,stressOffDiagGPa:v,surfaceTensionNPerM:b,nemdViscosityPaS:he,nemdThermalCondWPerMK:ge,slabTempK:V,slabVx:pe,slabVy:me,rdf:_e})})();Ue=M;try{return await M}finally{Ue===M&&(Ue=null)}}async function rt(){let t=e.createBuffer({size:H,usage:C.MAP_READ|C.COPY_DST}),n=e.createBuffer({size:H,usage:C.MAP_READ|C.COPY_DST}),r=e.createCommandEncoder({label:`ulg-md-read-pos-vel`});r.copyBufferToBuffer(Ce,0,t,0,H),r.copyBufferToBuffer(we,0,n,0,H),e.queue.submit([r.finish()]);try{await Promise.all([t.mapAsync(C.MAP_READ),n.mapAsync(C.MAP_READ)]);let e=new Float32Array(t.getMappedRange().slice(0,H)),r=new Float32Array(n.getMappedRange().slice(0,H));return t.unmap(),n.unmap(),{positions:e,velocities:r}}finally{t.destroy(),n.destroy()}}return Object.freeze({schema:ee,atomCount:F,rNearestNeighborA:te,idealCoordination:ne,get boxLengthsA(){return[...L]},get initBoxLengthsA(){return[...q]},positionsBuffer:Ce,velocitiesBuffer:we,forcesBuffer:Te,setExperimentMode:Ye,setGravity:Xe,getGravity:Ze,applyStrain:Qe,injectAcousticPulse:$e,resetVacfOrigin:et,resetMsdOrigin:tt,stepBatch:nt,readPositionsAndVelocities:rt,destroy(){We=!0;for(let e of[Se,Ce,we,Te,Ee,U,W,G,Ae])try{e.destroy()}catch{}}})}function A(e,t=8,n=32){let r=Array.isArray(e)?e.length:0,i=new Float32Array(n),a=new Float32Array(n);if(r<4)return{freqsThz:i,vdos:a,peakThz:0,effectiveDebyeK:0};let o=Math.min(24,500/Math.max(1,t)),s=1e-6,c=0;for(let l=0;l<n;l+=1){let u=(l+.5)/n*o;i[l]=u;let d=2*Math.PI*u*.001,f=0;for(let n=0;n<r;n+=1){let i=.5*(1+Math.cos(Math.PI*n/Math.max(1,r-1)));f+=e[n]*i*Math.cos(d*n*t)}let p=Math.max(0,f);a[l]=p,p>s&&(s=p,c=l)}for(let e=0;e<n;e+=1)a[e]/=s;let l=i[c];return{freqsThz:i,vdos:a,peakThz:l,effectiveDebyeK:l*47.99243*1.25}}function j(e){return!e||typeof e.registerModule!=`function`?null:{mechMod:e.registerModule({method:{model:`md-mechanical-probe`,version:`1`},kernel:{sourceModule:`src/runtime/gpuMath/molecularDynamicsWebGpu.js`,entryPoint:`apply_affine_strain`,workgroupSize:64,wgsl:O},parameterSchema:{strainX:{type:`number`,min:-.18,max:.18},shearXY:{type:`number`,min:-.18,max:.18},steps:{type:`number`,min:1,max:512}},stateLayout:{tensorId:`md_crystal_stress_strain`,dtype:`f32`,components:4},stepCapsule:async(e,t)=>{let n=t?.device;if(!n)throw Error(`md-mechanical-probe@1 requires a WebGPU device`);let r=e?.parameters||{},i=k(n,{...R(r.crystal||{crystalStructure:`fcc`,cellsPerSide:2,latticeConstantA:4.05,massU:27,temperatureK:100}),...r.potential||{}});try{i.setExperimentMode(S.STRAIN);let e=await i.stepBatch(6,{readTelemetry:!0,temperatureK:r.temperatureK??100});return i.applyStrain({strainX:r.strainX??-.02,shearXY:r.shearXY??0}),{status:`ok`,baseline:e,strained:await i.stepBatch(r.steps??12,{readTelemetry:!0,temperatureK:r.temperatureK??100})}}finally{i.destroy()}}}),nemdMod:e.registerModule({method:{model:`md-nemd-transport`,version:`1`},kernel:{sourceModule:`src/runtime/gpuMath/molecularDynamicsWebGpu.js`,entryPoint:`vv_second_kick_reduce`,workgroupSize:64,wgsl:O},parameterSchema:{mode:{type:`number`,min:0,max:5},steps:{type:`number`,min:1,max:512}},stateLayout:{tensorId:`md_nemd_slab_transport`,dtype:`f32`,components:4},stepCapsule:async(e,t)=>{let n=t?.device;if(!n)throw Error(`md-nemd-transport@1 requires a WebGPU device`);let r=e?.parameters||{},i=k(n,{...R(r.crystal||{crystalStructure:`fcc`,cellsPerSide:2,latticeConstantA:4.05,massU:27,temperatureK:300}),...r.potential||{}});try{return i.setExperimentMode(r.mode??S.THERMAL_NEMD,{shearWallVel:r.shearWallVel??.12,thermalDeltaT:r.thermalDeltaT??120}),{status:`ok`,telemetry:await i.stepBatch(r.steps??20,{readTelemetry:!0,temperatureK:r.temperatureK??300})}}finally{i.destroy()}}})}}function M(e){let t=Math.max(1e-9,e[0]*e[1]*e[2]),n=1/Math.cbrt(t);return[e[0]*n,e[1]*n,e[2]*n]}function N(e,t){let n=1/0,r=t[0],i=t[1],a=t[2];for(let t=0;t<e.length;t+=1){let o=e[t];for(let s=t;s<e.length;s+=1){let c=e[s];for(let e=-1;e<=1;e+=1)for(let l=-1;l<=1;l+=1)for(let u=-1;u<=1;u+=1){if(t===s&&e===0&&l===0&&u===0)continue;let d=(c[0]+e-o[0])*r,f=(c[1]+l-o[1])*i,p=(c[2]+u-o[2])*a,m=Math.hypot(d,f,p);m>1e-6&&m<n&&(n=m)}}}return Number.isFinite(n)?n:1/Math.SQRT2}function P(e=`fcc`){let t=String(e||`fcc`).trim(),n=t.toLowerCase(),r=o()?.getStructure?.(t)||null;if(r&&Array.isArray(r.basisFractional)&&r.basisFractional.length>0&&n!==`fcc`&&n!==`bcc`&&n!==`hcp`&&n!==`diamond`&&n!==`fcc-a1`&&n!==`bcc-a2`&&n!==`hcp-a3`&&n!==`diamond-a4`){let e=Math.max(.45,Math.min(3.5,Number(r.cOverA)||1)),t=r.crystalSystem===`hexagonal`||r.crystalSystem===`trigonal`,n=[],i=e=>(e%1+1)%1;if(t){let t=new Set,a=(e,r,a)=>{let o=i(e),s=i(r),c=i(a),l=`${Math.round(o*1e3)}:${Math.round(s*1e3)}:${Math.round(c*1e3)}`;t.has(l)||(t.add(l),n.push([o,s,c]))};for(let e of r.basisFractional){let t=Number(e[0])||0,n=Number(e[1])||0,r=Number(e[2])||0;a(t-.5*n,.5*n,r),a(t-.5*n+.5,.5*n+.5,r)}let o=M([1,Math.SQRT3||Math.sqrt(3),e]),s=N(n,o);if(n.length>0&&Number.isFinite(s)&&s>.08)return{basis:n,basisCount:n.length,cellScale:o,rNnPerA:s,idealCoordination:Math.max(2,Math.trunc(Number(r.coordinationNumber)||6)+Math.max(0,Math.trunc(Number(r.secondShellCoord)||0))),ice9StructureId:r.id}}else{for(let e of r.basisFractional)n.push([i(Number(e[0])||0),i(Number(e[1])||0),i(Number(e[2])||0)]);let t=M([1,1,e]),a=N(n,t);if(n.length>0&&Number.isFinite(a)&&a>.08)return{basis:n,basisCount:n.length,cellScale:t,rNnPerA:a,idealCoordination:Math.max(2,Math.trunc(Number(r.coordinationNumber)||6)+Math.max(0,Math.trunc(Number(r.secondShellCoord)||0))),ice9StructureId:r.id}}}if(n===`bcc`||n===`bcc-a2`||n.startsWith(`cscl`)||n===`ice-vii`)return{basis:[[0,0,0],[.5,.5,.5]],basisCount:2,cellScale:[1,1,1],rNnPerA:Math.sqrt(3)/2,idealCoordination:14};if(n===`diamond`||n===`diamond-a4`||n===`lonsdaleite-2h`||n.startsWith(`zincblende`)||n.startsWith(`cristobalite`)||n===`ice-ih`||n===`ice-ic`||n===`ice-ix`||n===`alpha-quartz`)return{basis:[[0,0,0],[.5,.5,0],[.5,0,.5],[0,.5,.5],[.25,.25,.25],[.75,.75,.25],[.75,.25,.75],[.25,.75,.75]],basisCount:8,cellScale:[1,1,1],rNnPerA:Math.sqrt(3)/4,idealCoordination:4};if(n===`graphite-a9`||n===`hexagonal-bk`){let e=[[0,0,0],[.5,.1667,0],[.5,.5,0],[0,.6667,0],[0,.1667,.5],[.5,.3333,.5],[.5,.6667,.5],[0,.8333,.5]],t=M([.78,1.35,1.48]);return{basis:e,basisCount:8,cellScale:t,rNnPerA:N(e,t),idealCoordination:3}}if(n===`amorphous-coal`||n===`fused-silica`){let e=[[.06,.11,.08],[.54,.42,.12],[.46,.09,.57],[.09,.58,.49],[.28,.29,.31],[.79,.71,.27],[.73,.24,.78],[.22,.78,.74]],t=[1,1,1];return{basis:e,basisCount:8,cellScale:t,rNnPerA:N(e,t),idealCoordination:3}}if(n===`rhombohedral-a7-hopper`){let e=[[0,0,0],[.5,.5,.06],[.5,0,.47],[0,.5,.53]],t=M([1,1,1.18]);return{basis:e,basisCount:4,cellScale:t,rNnPerA:N(e,t),idealCoordination:6}}if(n===`bct-a5`){let e=[[0,0,0],[.5,.5,.5],[0,.5,.25],[.5,0,.75]],t=M([1,1,.546]);return{basis:e,basisCount:4,cellScale:t,rNnPerA:N(e,t),idealCoordination:6}}return n===`hcp`||n===`hcp-a3`?{basis:[[0,0,0],[.5,.5,0],[0,1/3,.5],[.5,5/6,.5]],basisCount:4,cellScale:[1/Math.SQRT2,Math.sqrt(3)/Math.SQRT2,Math.sqrt(8/3)/Math.SQRT2],rNnPerA:1/Math.SQRT2,idealCoordination:12}:{basis:[[0,0,0],[.5,.5,0],[.5,0,.5],[0,.5,.5]],basisCount:4,cellScale:[1,1,1],rNnPerA:1/Math.SQRT2,idealCoordination:12}}function F(e=`fcc`){return P(e).basisCount}function I(e=`fcc`,t=2,n=1.25){let r=P(e),i=Math.max(2,Math.trunc(Number(t)||2)),a=Math.max(1.15,Number(n)||1.25)/.48;return r.cellScale.map(e=>Math.max(i,Math.ceil(a*r.rNnPerA/Math.max(.25,e))))}function L({crystalStructure:e=`fcc`,latticeConstantA:t=4.05,targetVolumePerSiteA3:n=null}={}){let r=P(e),i=Number(n),a=Number.isFinite(i)&&i>0?Math.max(2,Math.cbrt(r.basisCount*i)):Math.max(2,Number(t)||4.05);return{basisCount:r.basisCount,cellScale:r.cellScale,latticeConstantA:a,rNearestNeighborA:a*r.rNnPerA,idealCoordination:r.idealCoordination}}function R({crystalStructure:e=`fcc`,cellsPerSide:t=3,cellsVec:n=null,vacuumZFactor:r=1,chamberScale:i=1,vacancyFraction:a=0,latticeConstantA:o=4.05,targetVolumePerSiteA3:s=null,massU:c=26.982,temperatureK:l=300,seed:u=1337}={}){let d=Math.max(2,Math.trunc(t)),f=Array.isArray(n)?Math.max(2,Math.trunc(n[0])):d,p=Array.isArray(n)?Math.max(2,Math.trunc(n[1])):d,m=Array.isArray(n)?Math.max(2,Math.trunc(n[2])):d,h=Math.max(1,Number(r)||1),g=Math.max(1,Math.min(3,Number(i)||1)),_=Math.max(0,Math.min(.08,Number(a)||0)),v=String(e||`fcc`).toLowerCase(),y=P(v),b=Number(s),ee=Number.isFinite(b)&&b>0?Math.max(2,Math.cbrt(y.basisCount*b)):Number(o),x=y.basis,S=y.cellScale,C=ee*y.rNnPerA,w=y.idealCoordination,E=u>>>0,D=()=>(E=Math.imul(1664525,E)+1013904223>>>0,(E+.5)/4294967296),O=()=>Math.sqrt(-2*Math.log(D()))*Math.cos(2*Math.PI*D()),k=x.length,A=k*f*p*m,j=null,M=0;if(_>0&&A>=64){M=Math.max(1,Math.min(Math.floor(A*.05),Math.round(A*_)));let e=Math.max(3,Math.floor(A/(M+1)));j=new Set;for(let t=1;t<=M;t+=1)j.add((t*e+Math.floor(e*.5))%A);M=j.size}let N=A-M,F=new Float32Array(N*4),I=new Float32Array(N*4),L=ee*S[0],R=ee*S[1],te=ee*S[2],ne=f*L,re=p*R,ie=m*te,ae=ne*g,oe=re*g,z=ie*h*g,se=g>1.01?.5*(ae-ne):0,ce=g>1.01?.5*(oe-re):0,le=h>1.01||g>1.01?.5*(z-ie):0,ue=Math.sqrt(Math.max(1e-9,T*l/Math.max(c,1e-6))),de=0,fe=0,B=0,V=0,pe=0;for(let e=0;e<f;e+=1)for(let t=0;t<p;t+=1)for(let n=0;n<m;n+=1)for(let r=0;r<k;r+=1){let i=j!==null&&j.has(de);if(de+=1,i)continue;let a=x[r],o=fe*4;F[o+0]=(e+a[0])*L+se,F[o+1]=(t+a[1])*R+ce,F[o+2]=(n+a[2])*te+le,F[o+3]=1;let s=O()*ue,l=O()*ue,u=O()*ue;I[o+0]=s,I[o+1]=l,I[o+2]=u,I[o+3]=c,B+=s,V+=l,pe+=u,fe+=1}B/=N,V/=N,pe/=N;let me=0;for(let e=0;e<N;e+=1){let t=e*4,n=I[t+0]-B,r=I[t+1]-V,i=I[t+2]-pe;I[t+0]=n,I[t+1]=r,I[t+2]=i,me+=.5*c*(n*n+r*r+i*i)}let he=.5*(3*N-3)*T*l,ge=me>0?Math.sqrt(he/me):0;for(let e=0;e<N;e+=1){let t=e*4;I[t+0]*=ge,I[t+1]*=ge,I[t+2]*=ge}return{crystalStructure:v,atomCount:N,rNearestNeighborA:C,idealCoordination:w,positions:F,velocities:I,boxLengthsA:[ae,oe,z]}}var te=`ulg.compound.recursive-pipeline-webgpu.v1`,ne=`ulg-recursive-compound-feedback-webgpu.v1`,re=602214076e15,ie=8.314462618,ae=1602176634e-28,oe=1602176634e-28,z=88541878128e-22,se=529177210903e-22;function ce(e){let t=u(e),n=t.reduce((e,t)=>Math.max(e,t.n),0);if(n===1)return!0;let r=t.find(e=>e.n===n&&e.l===1)?.occupancy??0;return r>0&&(r>=n||n===2&&r>=1||n===3&&r>=2||n>=6&&r>=5)}function le(e){if(!Array.isArray(e)||e.length!==2)return null;let t=[...e].sort((e,t)=>e.count-t.count);if(t[0].count!==1||t[1].count!==2)return null;let n=t[0],r=t[1],i=u(n.Z),a=i.reduce((e,t)=>Math.max(e,t.n),0),o=i.find(e=>e.n===a&&e.l===1)?.occupancy??0,s=i.find(e=>e.n===a&&e.l===0)?.occupancy??0,c=u(r.Z),l=c.reduce((e,t)=>Math.max(e,t.n),0),d=c.find(e=>e.n===l&&e.l===1)?.occupancy??0;return o===2&&s===2&&a>=3&&d===4&&f(r.Z)>f(n.Z)+.35?Object.freeze({center:n,ligand:r,maxNA:a,maxNX:l}):null}var ue=Object.freeze([{id:`rocksalt-B1`,spaceGroup:`Fm-3m (225)`,madelung:1.74756,coord:6,packing:.68,stoich:`AB`},{id:`cscl-B2`,spaceGroup:`Pm-3m (221)`,madelung:1.76267,coord:8,packing:.72,stoich:`AB`},{id:`zincblende-B3`,spaceGroup:`F-43m (216)`,madelung:1.63806,coord:4,packing:.56,stoich:`AB`},{id:`fluorite-C1`,spaceGroup:`Fm-3m (225)`,madelung:2.51939,coord:8,packing:.66,stoich:`AB2`},{id:`rutile-C4`,spaceGroup:`P4_2/mnm (136)`,madelung:2.408,coord:6,packing:.62,stoich:`AB2`},{id:`corundum-D51`,spaceGroup:`R-3c (167)`,madelung:4.1719,coord:6,packing:.65,stoich:`A2B3`},{id:`cristobalite-C9`,spaceGroup:`Fd-3m (227)`,madelung:2.201,coord:4,packing:.43,stoich:`AX2-covalent`}]);function de(e){let t=p(e).elements.map(e=>({sym:e.symbol,Z:e.Z,count:e.count}));if(t.length===0)throw RangeError(`Cannot parse formula: ${e}`);let n=[];for(let e of t)for(let t=0;t<e.count&&n.length<12;t+=1)n.push({sym:e.sym,Z:e.Z,r:a(e.Z)});if(n.length===1)return[{Z:n[0].Z,x:0,y:0,z:0}];if(n.length===2){let e=Math.max(1.4,(n[0].r+n[1].r)*.88);return[{Z:n[0].Z,x:-.5*e,y:0,z:0},{Z:n[1].Z,x:.5*e,y:0,z:0}]}let r=new Map;for(let e of n)r.set(e.Z,(r.get(e.Z)||0)+1);n.sort((e,t)=>{let n=+(e.Z===1),i=+(t.Z===1);if(n!==i)return n-i;let a=r.get(e.Z)||99,o=r.get(t.Z)||99;if(a!==o)return a-o;let s=f(e.Z),c=f(t.Z);return Math.abs(s-c)>.05?s-c:t.Z-e.Z});let i=n[0],o=n.slice(1),s=[[.8165,.5774,0],[-.8165,.5774,0],[0,-.5774,.8165],[0,-.5774,-.8165],[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1],[.577,.577,.577]],c=m(i.Z),l=o.length===2&&(c===4||c===2),u=[{Z:i.Z,x:0,y:0,z:0}];for(let e=0;e<o.length;e+=1){let t=o[e],n=Math.max(1.75,(i.r+t.r)*1.15),r=s[e%s.length];l&&(r=e===0?[1,0,0]:[-1,0,0]),u.push({Z:t.Z,x:r[0]*n,y:r[1]*n,z:r[2]*n})}return u}function fe(e,{crystalStructure:t=null,latticeConstantA:n=5.2,cellsPerSide:i=2,paulingIonicity:s=.65}={}){let c=g(e),l=t||c.impliedStructureId||`rocksalt-B1`,u=o().getStructure(l),d=String(l||``).toLowerCase();if(u&&!d.includes(`molecular`)&&!d.includes(`alloy`))return r(c.expandedFormula,u,{latticeConstantA:n,cellsPerSide:i,paulingIonicity:s});let m=p(c.expandedFormula),h=m.elements.map(e=>({sym:e.symbol,Z:e.Z,count:e.count,en:f(e.Z),rA:Math.max(.45,Math.min(2.3,a(e.Z)*.529177))}));if(h.length===0)throw RangeError(`Cannot build crystal for formula: ${e}`);let _=[...h].sort((e,t)=>e.en-t.en||t.Z-e.Z),v=_[0],y=_[_.length-1],b=_.length,ee=_.map((e,t)=>b===1?0:t===0?Number((s*(_.length===2?Math.max(1,y.count/v.count):1)).toFixed(2)):t===b-1?Number((-s*Math.max(1,v.count/y.count)).toFixed(2)):0),x,S=`Fm-3m (225)`,C=1,w=String(l||`rocksalt-B1`).toLowerCase();if(w.includes(`rocksalt`)||w.includes(`b1`))S=`Fm-3m (225)`,x=[[0,0,0,0],[.5,.5,0,0],[.5,0,.5,0],[0,.5,.5,0],[.5,0,0,1],[0,.5,0,1],[0,0,.5,1],[.5,.5,.5,1]];else if(w.includes(`cscl`)||w.includes(`b2`))S=`Pm-3m (221)`,x=[[0,0,0,0],[.5,.5,.5,1]];else if(w.includes(`zincblende`)||w.includes(`b3`))S=`F-43m (216)`,x=[[0,0,0,0],[.5,.5,0,0],[.5,0,.5,0],[0,.5,.5,0],[.25,.25,.25,1],[.75,.75,.25,1],[.75,.25,.75,1],[.25,.75,.75,1]];else if(w.includes(`fluorite`)||w.includes(`c1`))S=`Fm-3m (225)`,x=[[0,0,0,0],[.5,.5,0,0],[.5,0,.5,0],[0,.5,.5,0],[.25,.25,.25,1],[.75,.25,.25,1],[.25,.75,.25,1],[.25,.25,.75,1],[.75,.75,.25,1],[.75,.25,.75,1],[.25,.75,.75,1],[.75,.75,.75,1]];else if(w.includes(`rutile`)||w.includes(`c4`))S=`P4_2/mnm (136)`,C=.65,x=[[0,0,0,0],[.5,.5,.5,0],[.305,.305,0,1],[.695,.695,0,1],[.805,.195,.5,1],[.195,.805,.5,1]];else if(w.includes(`corundum`)||w.includes(`d51`))S=`R-3c (167)`,C=1.35,x=[[.16,.16,.15,0],[.66,.66,.35,0],[.16,.66,.65,0],[.66,.16,.85,0],[0,.42,.25,1],[.42,0,.25,1],[.5,.5,.08,1],[0,.92,.75,1],[.92,0,.75,1],[.5,.5,.58,1]];else if(w.includes(`cristobalite`)||w.includes(`c9`))S=`Fd-3m (227)`,x=[[0,0,0,0],[.5,.5,0,0],[.5,0,.5,0],[0,.5,.5,0],[.25,.25,.25,0],[.75,.75,.25,0],[.75,.25,.75,0],[.25,.75,.75,0],[.125,.125,.125,1],[.875,.875,.125,1],[.875,.125,.875,1],[.125,.875,.875,1],[.625,.625,.125,1],[.375,.375,.125,1],[.375,.625,.875,1],[.625,.375,.875,1],[.625,.125,.625,1],[.375,.875,.625,1],[.375,.125,.375,1],[.625,.875,.375,1],[.125,.625,.625,1],[.875,.375,.625,1],[.875,.625,.375,1],[.125,.375,.375,1]];else{S=w.includes(`alloy`)?`Fm-3m (225)`:`P1 (molecular crystal)`;let e=de(c.expandedFormula),t=[[.25,.25,.25],[.75,.75,.25],[.75,.25,.75],[.25,.75,.75]],r=.529177/Math.max(2.5,n);x=[];for(let n of t)if(w.includes(`alloy`)){let e=x.length%_.length;x.push([n[0],n[1],n[2],e])}else for(let t of e){let e=Math.max(0,_.findIndex(e=>e.Z===t.Z));x.push([n[0]+t.x*r*.72,n[1]+t.y*r*.72,n[2]+t.z*r*.72,e])}}let T=Math.max(2.6,Number(n)||5.2),E=T*C,D=Math.max(1,Math.min(3,Math.trunc(i))),O=D,k=D,A=D*T,j=O*T,M=k*E,N=[];for(let e=0;e<D;e+=1)for(let t=0;t<O;t+=1)for(let n=0;n<k;n+=1)for(let[r,i,a,o]of x){let s=o===1?_.length-1:Math.min(_.length-1,o),c=_[s],l=(e+r+10)%D*T,u=(t+i+10)%O*T,d=(n+a+10)%k*E;N.push({x:l,y:u,z:d,Z:c.Z,charge:ee[s]??0,rA:c.rA,spIdx:s})}let P=N.length,F=new Float32Array(P*4),I=new Float32Array(P*4);for(let e=0;e<P;e+=1){let t=N[e];F[e*4+0]=t.x,F[e*4+1]=t.y,F[e*4+2]=t.z,F[e*4+3]=t.rA,I[e*4+0]=t.Z,I[e*4+1]=t.charge,I[e*4+2]=t.rA,I[e*4+3]=t.spIdx}let L=[],R=T*(w.includes(`cristobalite`)||w.includes(`c9`)?.28:w.includes(`cscl`)||w.includes(`b2`)?.94:w.includes(`rocksalt`)||w.includes(`b1`)?.58:w.includes(`zincblende`)||w.includes(`b3`)||w.includes(`fluorite`)||w.includes(`c1`)?.52:.78);for(let e=0;e<P;e+=1)for(let t=e+1;t<P;t+=1){if(_.length>=2&&!w.includes(`alloy`)&&N[e].spIdx===N[t].spIdx)continue;let n=Math.hypot(N[e].x-N[t].x,N[e].y-N[t].y,N[e].z-N[t].z);n>.55&&n<=R&&L.push(e,t)}let te=_.map((e,t)=>Object.freeze({Z:e.Z,symbol:e.sym,formalCharge:ee[t]??0,radiusA:e.rA,count:N.filter(e=>e.spIdx===t).length}));return Object.freeze({formula:m.canonicalFormula,prototype:t,spaceGroup:S,latticeConstantA:T,boxLengthsA:Object.freeze([A,j,M]),atomCount:P,positions:F,speciesMeta:I,bonds:new Uint32Array(L),bondCount:L.length/2,speciesLegend:Object.freeze(te)})}async function B(r,a,{temperatureK:h=300,runLiveMd:y=!0,mdSteps:b=12,mdCellsPerSide:ee=3,reactionContext:S=null,crystalStructureId:C=null,ice9Structure:w=null,oxideFilmThicknessNm:T=null,closureRegistry:E=null}={}){let D=g(String(a||``).trim()),O=D.expandedFormula||D.asciiInput,A=o(),j=w||(C?A.getStructure(C):null),M=D.isExpandedAlias;if(!j&&D.impliedStructureId)j=A.getStructure(D.impliedStructureId);else if(!j&&M){let e=A.listPolymorphsForMaterial(D.materialKey);e?.defaultStructureId&&(j=A.getStructure(e.defaultStructureId))}let N=p(O),P=N.elements.map(e=>({sym:e.symbol,Z:e.Z,count:e.count})),F=N.sites,B=Object.fromEntries(P.map(e=>[e.sym,e.count]));if(P.length===0)throw RangeError(`Invalid compound formula: ${a}`);let V=0,pe=0,me=0,he=0,ge=0,_e=0,ve=!0,ye=1/0,be=-1/0,H=0;for(let e of F){let t=c(e.Z,e.A);V+=e.Z*e.count,pe+=t.A*e.count,me+=t.bindingEnergyMeV*e.count,he+=e.atomicMassU*e.count,ge+=(v[e.Z-1]||t.atomicMassU)*e.count,_e=Math.max(_e,t.chargeRadiusFm),H+=e.count,ce(e.Z)||(ve=!1);let n=f(e.Z);n<ye&&(ye=n),n>be&&(be=n)}let xe=he/Math.max(1e-6,ge),Se=0,Ce=0;for(let e of F)e.Z===1&&(Se+=e.atomicMassU*e.count,Ce+=e.count);let we=Ce>0?Se/Ce:v[0],Te=Math.max(0,be-ye),Ee=1-Math.exp(-.25*Te*Te),De=le(P),U=j?.bondingTopology||null,W=j?U===_.COVALENT_SP3||U===_.COVALENT_SP2_LAYERED||U===_.COVALENT_NETWORK||U===_.AMORPHOUS_SP2_SP3:!!De,G=j?l(U)||!W&&!d(U)&&U!==_.HBOND_NETWORK&&U!==_.VDW_MOLECULAR&&!ve&&Ee>=.3:!W&&!ve&&Ee>=.3,Oe=!W&&!G&&(d(U)||!j&&!ve),ke=he*.001,Ae=ke/re,K=null,je=H<=10&&V%2==0;if(r&&typeof r.createBuffer==`function`&&je){let e=de(O);try{K=await n(r,e,{maxScf:25,volDim:20,basisName:`auto`})}catch{K=null}}let q=`molecular-fcc`,Me=`P1 (molecular)`,Ne=4.5,J=1e3,Pe=22e8,Fe=0,Y=.45,Ie=Number.isFinite(K?.homoEnergyHa)&&K.homoEnergyHa<-.05?-K.homoEnergyHa*27.211386245988:null,X=Ie==null?K?Math.max(1.2,Math.min(13.5,K.homoLumoGapEv*.45)):5.5:Math.max(1.5,Math.min(13.5,Ie*.74)),Z=Oe,Q=273,Le=373,Re=260,ze=e=>{let t=u(e),n=t.reduce((e,t)=>Math.max(e,t.n),1);if(n===1)return e===1?.37:.32;let r=0,i=0,a=0;for(let e of t)e.n===n&&(e.l===0||e.l===1)?r+=e.occupancy:e.n===n-1?i+=e.occupancy:a+=e.occupancy;let o=Math.max(1,e-(.35*Math.max(0,r-1)+.85*i+a)),s=n<=3?n:3.4+.3*(n-3);return Math.max(.55,Math.min(2.4,.385*s*s/o**.68))},Be=(e,t)=>{let n=u(e),r=n.reduce((e,t)=>Math.max(e,t.n),1);if(t>0){let e=Math.max(1,r-1),i=e<=3?e:3.4+.25*(e-3),a=n.some(e=>e.l===2&&e.occupancy>0&&e.occupancy<10),o=(.275*i*i+.22)*(a?.62:1);return Math.max(.45,Math.min(1.85,o/Math.max(1,t)**.36))}return Math.max(1.25,Math.min(2.25,ze(e)+.72+.08*Math.abs(t)))};if(W){let e=[...P].sort((e,t)=>f(e.Z)-f(t.Z)),t=De?De.center:e[0],n=De?De.ligand:e[e.length-1],r=U===_.COVALENT_SP3,i=U===_.COVALENT_SP2_LAYERED,a=U===_.AMORPHOUS_SP2_SP3||j?.disorderCorrelationLengthA!=null&&Number(j.disorderCorrelationLengthA)>0,o=Math.max(1.15,ze(t.Z)+ze(n.Z)-.045*Te),s=Math.max(13e-11,o*(r?1.15:i?1.07:.87)*1e-10),c=(De?8*s:4*s)/Math.sqrt(3),l=De?Math.max(2e-29,c**3/8)*(H/3):Math.max(8e-30,c**3/4)*(H/2),u=j?Math.max(.14,Math.min(.76,j.packingFactor)):De?.43:.36,d=j?(De?.43:.36)/u:1,p=Math.max(8e-30,l*d);q=j?j.id:`cristobalite-C9`,Me=j?`${j.spaceGroup.symbol} (${j.spaceGroup.number})`:`Fd-3m (227)`;let m=j?Math.max(1,j.atomsPerConventionalCell/Math.max(1,H)):8;Ne=Math.cbrt(p*m)*1e10,J=Math.max(1200,Math.min(9e3,Ae/p));let h=Math.max(2.2,Math.min(6.4,34e-11/s*(1.28+.46*Te))),g=j?Math.sqrt(Math.max(2,j.coordinationNumber)/4):1,v=De?H/3:H/2;Y=Math.max(5.5,Math.min(22,2.55*h*v*g));let y=r?2.65:i?2.2/Math.max(1.4,j?.interlayerGapRatio||2.3)**2.1:a?.62:.88;Pe=Math.max(i||a?14e9:18e9,Math.min(44e10,Y*ae*y/p*(1/Math.max(.45,d)))),Fe=(i?.38:a?.44:.72)*Pe,X=Math.max(4.2,Math.min(10.5,4.2+2.6*Te+(j?.coordinationNumber>=6?-.4:0))),Z=!1,Re=Math.max(280,Math.min(1950,165*Math.sqrt(Pe*1e-9/Math.max(.5,J*.001)))),Q=Math.max(1150,Math.min(3400,145*(3/Math.max(2,H)*Y)+220)),Le=Math.max(Q*1.35,Q+750)}else if(G){let e=[...P].sort((e,t)=>f(e.Z)-f(t.Z)),t=e[0];e[e.length-1];let n=P.map(e=>e.count).sort((e,t)=>e-t),r=n.length>=2&&n[0]===1&&n[1]===2?`AB2`:n.length>=2&&n[0]===2&&n[1]===3?`A2B3`:`AB`,i=.5*(ye+be),a=e.filter((t,n)=>n===0||n<e.length-1&&f(t.Z)<=i),o=e.filter((t,n)=>n===e.length-1||n>0&&f(t.Z)>i),s=new Set(a.map(e=>e.Z)),c=Math.max(1,a.reduce((e,t)=>e+t.count,0)),l=o.reduce((e,t)=>e+Math.max(1,Math.min(3,8-m(t.Z)))*t.count,0),d=Math.max(1,o.reduce((e,t)=>e+t.count,0)),p=Math.max(1,Math.min(3,Math.round(l/d))),h=Math.max(1,Math.min(4,Math.round(l/c))),g=Math.max(1,Math.min(6,h*p)),v=a.reduce((e,t)=>{let n=Math.max(1,Math.min(4,m(t.Z)<=4?m(t.Z):h));return e+Be(t.Z,n)*t.count},0)/c,y=o.reduce((e,t)=>{let n=Math.max(1,Math.min(3,8-m(t.Z)));return e+Be(t.Z,-n)*t.count},0)/d,b=v/Math.max(.5,y),ee=Math.max(175e-12,(v+y)*1e-10),x,S;if(j){let e=Math.max(1.4,Math.abs(Number(j.madelungAlpha)||2.1));x={id:j.id,spaceGroup:`${j.spaceGroup.symbol} (${j.spaceGroup.number})`,madelung:e,coord:j.coordinationNumber,packing:Math.max(.35,Math.min(.76,j.packingFactor))},S=-(x.madelung*g*oe*oe/(4*Math.PI*z*ee))*(1-1/9)}else{let e=ue.filter(e=>!(e.stoich!==r||e.id===`cscl-B2`&&b<.732));x=e[0]||ue[0],S=1/0;for(let t of e.length?e:ue){let e=-(t.madelung*g*oe*oe/(4*Math.PI*z*ee))*(1-1/9);e<S&&(S=e,x=t)}}q=x.id,Me=x.spaceGroup;let C=P.length>2&&H>6?Math.max(1,H/5.5):1;Y=Math.max(1.8,Math.min(14,Math.abs(S)/ae/(P.length>2?1.8:Math.max(1,r===`A2B3`?2.5:1))));let w=U===_.IONIC_SPINEL?.72:r===`A2B3`&&h>=3||U===_.IONIC_CORUNDUM?.58:r===`AB2`&&h>=4&&x.coord===6?.62:1,T=Math.max(18e-30,P.reduce((e,t)=>{let n=s.has(t.Z),r=n?Math.max(1,Math.min(4,m(t.Z)<=4?m(t.Z):h)):Math.max(1,Math.min(3,8-m(t.Z))),i=Be(t.Z,n?r:-r)*1e-10;return e+4*Math.PI/3*i**3*t.count},0)*w/x.packing);J=Math.max(600,Math.min(24e3,Ae/T));let E=T/C,D=j?Math.max(.5,j.atomsPerConventionalCell/Math.max(1,H)):null;Ne=D==null?Math.cbrt(Math.max(16e-30,E)*4)*1e10:Math.cbrt(Math.max(16e-30,T*D))*1e10,Pe=Math.max(8e9,8*Math.abs(S)/(9*Math.max(16e-30,E))),Fe=(U===_.IONIC_SPINEL||U===_.IONIC_CORUNDUM?.56:.44)*Pe,X=u(t.Z).find(e=>e.l===2&&e.occupancy>0&&e.occupancy<10)?Math.max(1.8,Math.min(4.2,1.55+1.15*Ee)):Math.max(2.5,Math.min(11.5,3.2+5.5*Ee)),Z=!1,Re=Math.max(150,Math.min(U===_.IONIC_SPINEL?1250:950,120*Math.sqrt(Pe*1e-9/(J*.001)))),Q=Math.max(450,Math.min(3100,145*Y+120)),Le=Math.max(Q*1.45,Q+550)}else if(Oe){q=j?j.id:`fcc-alloy`,Me=j?`${j.spaceGroup.symbol} (${j.spaceGroup.number})`:`Fm-3m (225)`;let e=j?.7405/Math.max(.18,Math.min(.8,j.packingFactor)):1,t=P.reduce((e,t)=>{let n=Math.max(1.05,Math.min(1.65,ze(t.Z)*1.04))*1e-10;return e+4*Math.PI/3*n**3*t.count},0)*e,n=P.reduce((e,t)=>e+Math.max(1,m(t.Z))*t.count,0)/Math.max(1,H),r=Math.cbrt(t/Math.max(1,H)*3/(4*Math.PI))/se;J=Math.max(600,Math.min(24e3,Ae/Math.max(1e-29,t)));let i=j?Math.max(1,j.atomsPerConventionalCell):4;Ne=Math.cbrt(t/Math.max(1,H)*i)*1e10,Y=Math.max(.6,Math.min(9.5,1.45*n/Math.max(1.4,r)*H*.65)),Pe=Math.max(5e9,1.9*Y*ae/Math.max(1e-29,t)/Math.max(.6,e)),Fe=.44*Pe,X=0,Z=!0,Re=Math.max(60,Math.min(1200,118*Math.sqrt(Pe*1e-9/(J*.001)))),Q=Math.max(250,Math.min(3600,360*Y/Math.max(1,H)+120)),Le=Math.max(Q*1.5,Q+600)}else{let e=K?.dipoleDebye??(Te>.3?1.4*Te:0),t=!!B.H,n=!!(B.N||B.O||B.F),r=(B.N||0)*1+(B.O||0)*2+(B.F||0)*3,i=t&&n?.21*Math.min(B.H,r):0,a=i>0?i*.095*(1-Math.sqrt(v[0]/Math.max(.5,we))):0,o=.012*ge**.72+.045*e*e;Y=Math.max(.01,o+i+a);let s=t&&n?.52:.64,c=P.reduce((e,t)=>{let n=t.Z===1?1.15:Math.min(2.3,ze(t.Z)+.85);return e+4*Math.PI/3*n**3*t.count*(H>1?s:1)},0),l=j?Math.max(.24,Math.min(.76,j.packingFactor*(t&&n?1.24:1))):t&&n?.44:.5,u=Math.max(12e-30,c*1e-30/l);j&&(q=j.id,Me=`${j.spaceGroup.symbol} (${j.spaceGroup.number})`),J=Math.max(40,Math.min(4500,Ae/u));let d=j?Math.max(1,j.atomsPerConventionalCell/Math.max(1,H)):4;Ne=Math.cbrt(u*d)*1e10;let f=j?(l/.44)**1.6:1;Pe=Math.max(2e8,Y*ae/u*1.8*f),Q=Math.max(12,Math.min(600,460*Y+12)),Fe=h<Q?.35*Pe:0,Le=Math.max(Q*1.18+5,Y*ae*re/(t&&n?132:94)),Re=Math.max(60,Math.min(450,Q*.9*Math.sqrt(f)/Math.sqrt(Math.max(.2,xe))))}let Ve=Math.max(2,P.reduce((e,t)=>e+Math.max(1,m(t.Z))*t.count,0)),He=J/Math.max(1e-27,Ae),Ue=He*Ve,We=3713e-17*Math.sqrt(Math.max(1e24,Ue)),Ge=1,Ke=1/0;if(!Z)if(G||W){let e=Math.max(2.854,Math.max(X+1.8,(X>6.8&&G?1.56:1.25)*X)),t=1/Math.max(.25,1-(2.254/e)**2),n=1+(We/e)**2*(.34+.08*t);Ge=Math.max(1.15,Math.min(3.4,Math.sqrt(n))),Ke=n+(W?1.15*Ee**2+.7:Math.max(1.2,5.4*Ee**1.6*(.65+.35*Math.min(2.5,Ve/8))))}else{let e=Math.max(12,X+10.5),t=Math.min(.65,.22*(We/e)**2),n=(1+2*t)/Math.max(.18,1-t);Ge=Math.max(1.02,Math.min(2.2,Math.sqrt(n)));let r=H===3&&!B.H&&P.some(e=>e.count===1&&m(e.Z)===4)||H===5&&B.H===4&&P.length===2,i=K?.dipoleDebye??(Te>.3?1.4*Te:0),a=r?0:i,o=!!B.H,s=!!(B.N||B.O||B.F),c=o&&s&&a>.8?2.65:1,l=a*(o&&s&&K?.dipoleDebye!=null?1.45:1)*333564e-35,u=Math.max(80,Math.min(450,Math.max(h,Q*1.05))),d=n+He*c*l*l/(9*z*1380649e-29*u)*(n+2)**2;Ke=Math.max(n,(d+Math.sqrt(d*d+8*n*n))/4)}let $=null;r&&typeof r.createBuffer==`function`&&($=(await s(r,[Z?{mode:0,conductionElectronDensityPerM3:Math.max(1e27,J/Math.max(1e-27,Ae)*H),interbandOscillators:[],pathLengthM:.2}:{mode:2,electronicGapEv:Math.max(.25,X),refractiveIndex:Ge,densityCrossSectionPerM:.0072973525693*Math.cbrt(Math.max(1e24,He)),pathLengthM:.2}]))?.results?.[0]??null);let qe=Math.max(15,Math.min(h,.65*Q)),Je=Ae/Math.max(1,J)*1e30,Ye=L({crystalStructure:q,targetVolumePerSiteA3:Je}),Xe=Ye.latticeConstantA,Ze=Ye.rNearestNeighborA,Qe=Math.max(2,Math.trunc(Number(ee)||3)),$e=I(q,Qe,1.25),et=Math.min($e[0]*Ye.cellScale[0],$e[1]*Ye.cellScale[1],$e[2]*Ye.cellScale[2]),tt=Math.max(1.2,.48*et*Xe),nt=W?Math.min(Xe*1.35,Ze/1.1225*1.8):Math.max(4.5,Xe*1.25),rt=Object.freeze({crystalStructure:q,latticeConstantA:Xe,targetVolumePerSiteA3:Je,probeCellsVec:Object.freeze($e),massU:Math.max(2,he),potentialModel:W?x.STILLINGER_WEBER:G?x.MORSE_EAM:x.LENNARD_JONES,modelName:W?`Stillinger-Weber (Tetrahedral Covalent Network)`:G?`Morse+EAM (Ionic Lattice)`:`Lennard-Jones (Molecular/Dispersion)`,epsilonEv:W?Math.max(.35,Math.min(2.6,Y/5)):Math.max(.005,Math.min(1.5,Y/8)),sigmaOrR0A:W?Math.max(1.5,Ze/1.1225):G?Math.max(1.8,Ze*1.08):Math.max(1.8,Ze/2**(1/6)),alphaOrLambda:W?21:1.4,eamAEv:G?Y*.2:0,eamBeta:1.4,swGamma:W?1.2:0,rcutA:Math.min(nt,tt),dtFs:Math.min(2,Math.max(.5,.14*Math.sqrt(Math.max(2,he)))),defaultTemperatureK:qe}),it=null;if(y&&r&&typeof r.createBuffer==`function`){let e=k(r,{...R({crystalStructure:rt.crystalStructure,cellsVec:rt.probeCellsVec,cellsPerSide:ee,latticeConstantA:rt.latticeConstantA,targetVolumePerSiteA3:Je,massU:rt.massU,temperatureK:qe}),potentialModel:rt.potentialModel,epsilonEv:rt.epsilonEv,sigmaOrR0A:rt.sigmaOrR0A,alphaOrLambda:rt.alphaOrLambda,eamAEv:rt.eamAEv,eamBeta:rt.eamBeta,swGamma:rt.swGamma,rcutA:rt.rcutA,dtFs:rt.dtFs,targetTemperatureK:qe,thermostatCouplingFs:40});try{it=await e.stepBatch(b,{readTelemetry:!0,temperatureK:qe})}finally{e.destroy()}}let at=Math.max(2e3,Y*ae*re*.92),ot=ie*1.4*Q/ke,st=at/ke,ct=(e,t)=>{let n=Math.max(.001,Math.min(40,t/Math.max(1,e))),r=n/16,i=0;for(let e=0;e<16;e+=1){let t=(e+.5)*r,n=Math.exp(Math.min(60,t)),a=(n-1)*(n-1);a>1e-18&&Number.isFinite(a)&&(i+=t**4*n/a*r)}return Math.max(.01,Math.min(1,3/n**3*i))},lt=(e,t)=>{let n=Math.min(50,Math.max(.001,t/Math.max(1,e))),r=Math.exp(n);return n*n*r/Math.max(1e-18,(r-1)*(r-1))},ut;if(W||G||Z||h<Q*.96){let e=ct(h,Math.max(80,Re*(W?1.85:G?1.24:1))),t=1+.045*Math.min(1.5,h/Math.max(250,Q));ut=3*H*ie*e*t}else{let e=H===2||H===3&&!B.H&&P.some(e=>e.count===1&&m(e.Z)===4),t=H<=1?0:e?2:3,n=Math.max(0,3*H-3-t),r=!!B.H,i=r?4200:1950,a=r?1950:960,o=Math.min(n,Math.max(1,H-1)),s=Math.max(0,n-o),c=o*lt(h,i)+s*lt(h,a);if(h<Le*1.04){let e=B.H&&(B.N||B.O||B.F)&&Te>.5?6:3.2;ut=((3+t)*.5+c+e)*ie}else ut=((3+t)*.5+c+1)*ie}let dt=ut/ke,ft=J*.92,pt=1/Math.max(1,ft)-1/Math.max(1,J),mt=Math.max(-40,Math.min(180,Q*pt/Math.max(1e3,ot)*101325*Math.LN10)),ht=Math.max(8,Math.min(600,ie*Le*Le*Math.LN10/at)),gt=$?.spectralSamples?.find(e=>Math.abs(e.wavelengthNm-550)<=6)||$?.spectralSamples?.[Math.floor(($?.spectralSamples?.length||1)/2)]||null,_t=Array.isArray($?.baseColorSrgb)&&$.baseColorSrgb.length===3?$.baseColorSrgb.map(e=>Math.max(0,Math.min(1,Number(e)||0))):Z?[.74,.76,.79]:[.85,.9,.96],vt=Number.isFinite(gt?.nRe)&&gt.nRe>0?gt.nRe:Ge,yt=Number.isFinite(gt?.reflectance)?gt.reflectance:Number.isFinite($?.reflectance)?$.reflectance:Z?.72:.04,bt=Z?Math.max(5e5,300/Math.max(50,h)*25e6*(Re/300)):Math.max(1e-16,1e-4*Math.exp(-X/(2*8617e-8*Math.max(100,h)))),xt=Z?2.44300455e-8*bt*h:0,St=G?1.5:2,Ct=Math.cbrt(Ae/Math.max(1,J)/Math.max(1,H))*1e10,wt=j||A.getStructure(q)||null,Tt=Number(wt?.disorderCorrelationLengthA),Et=Number.isFinite(Tt)&&Tt>0?Math.max(.015,Math.min(1,Tt/32*(Tt/32))):1,Dt=Math.max(.04,Math.min(120,he/Math.max(1,H)*31e-9*Ct*Re**3/Math.max(1,St*St*h*H**(2/3))*Et)),Ot=Math.min(1200,xt+Dt),kt=wt?A.getNativeOxideFilmForMaterial(D.materialKey||N.canonicalFormula,wt.id):null,At=null;if(kt?.oxideFormula){let e=T!=null&&Number.isFinite(Number(T))?Math.max(0,Number(T)):Math.max(0,Number(kt.defaultThicknessNm)||0),t=$?.spectralSamples?.map(e=>e.wavelengthNm)||Array.from({length:41},(e,t)=>380+t*10);At=i({substrateWavelengthsNm:t,substrateNRe:$?.spectralSamples?.map(e=>Number.isFinite(e.nRe)&&e.nRe>0?e.nRe:vt)||t.map(()=>vt),substrateKIm:$?.spectralSamples?.map(e=>Number.isFinite(e.kIm)&&e.kIm>=0?e.kIm:0)||t.map(()=>0),oxideFormula:kt.oxideFormula,filmThicknessNm:e,terraceGradientNm:Number(kt.terraceGradientNm)||0,incidenceAngleDeg:18})}let jt=null;E&&wt&&(jt=await A.registerIce9ClosureArtifact(E,wt,M?D.materialKey:N.canonicalFormula));let Mt=e({materialKey:M?D.materialKey:N.canonicalIsotopologue,formula:M?D.materialKey:O,canonicalFormula:N.canonicalFormula,canonicalIsotopologue:N.canonicalIsotopologue,hasExplicitIsotopes:N.hasExplicitIsotopes,family:`compound`,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,generatorFingerprint:ne,nuclear:{totalProtonsZ:V,totalNucleonsA:pe,molarMassU:he,isotopeMassRatio:xe,totalBindingEnergyMeV:me,maxNuclearRadiusFm:_e,stoichiometry:B,isotopologueSites:F},atomic:{molecularRhfSolvedOnGpu:!!K,basisUsed:K?.basisUsed??null,totalEnergyHa:K?.totalEnergyHa??null,homoLumoGapEv:K?.homoLumoGapEv??X,dipoleDebye:K?.dipoleDebye??0,dipoleVecDebye:K?.dipoleVecDebye??null,paulingIonicity:Ee,mullikenCharges:K?.mullikenCharges??null,bonds:K?.bonds??null},electromagnetic:{isMetal:Z,bandGapEv:X,plasmaEnergyEv:Z?Math.max(1.5,Number($?.plasmaEnergyEv)||8):0,drudeDampingEv:Z?.45:.08,interbandOscillators:[],electricalConductivitySPerM:bt,staticDielectricConstant:Ke,magneticPhase:V%2==1?`paramagnetic`:`diamagnetic`,opticalSrgb:_t,refractiveIndex550Nm:vt,reflectance550Nm:yt,thinFilmOptics:At,spectralWavelengthsNm:$?.spectralSamples?.map(e=>e.wavelengthNm)??null,spectralReflectance:$?.spectralSamples?.map(e=>e.reflectance??0)??null,spectralNRe:$?.spectralSamples?.map(e=>e.nRe??vt)??null,spectralAbsorptionPerM:$?.spectralSamples?.map(e=>e.absorptionCoefficientPerM??e.absorptionPerM??0)??null},mechanical:{crystalStructure:q,ice9StructureId:wt?.id??null,ice9StructureName:wt?.name??null,bondingTopology:wt?.bondingTopology??null,disorderCorrelationLengthA:wt?.disorderCorrelationLengthA??null,opticallyIsotropic:!!(wt?.opticallyIsotropic??!0),habitKind:wt?.wulffHabit?.habitKind??null,spaceGroup:Me,latticeConstantA:Ne,densityKgPerM3:J,cohesiveEnergyEv:Y,bulkModulusPa:Pe,shearModulusPa:Fe,debyeTemperatureK:Re},thermodynamic:{temperatureK:h,heatCapacityCvJPerKgK:dt*.92,heatCapacityCpJPerKgK:dt,meltingPointK:Q,boilingPointK:Le,latentHeatFusionJPerKg:ot,latentHeatVaporizationJPerKg:st,meltingSlopeKPerLogP:mt,boilingSlopeKPerLogP:ht,liquidDensityKgPerM3:ft,dynamicViscosityLiquidPaS:Math.max(1e-4,4e-4*Math.exp(Q/Math.max(h,Q)*1.8)),surfaceTensionNPerM:Math.max(.005,.14*Y*ae/(Ae/ft)**(2/3)),thermalConductivityWPerMK:Ot,mdTempK:it?.temperatureK??null,mdEnergyEv:it?.totalEnergyEv??null,mdPressureGPa:it?.pressureGPa??null},provenance:{status:K||it||$?`hybrid-empirical-with-gpu-stages`:`reduced-estimate`,empiricalModelComponent:!0,gpuStagesExecuted:{molecularRhf:!!K,opticalSpectrum:!!$,molecularDynamics:!!it},scientificValidation:!1,extrapolationPolicy:`fail-closed`,reactionContext:S}}),Nt=fe(O,{crystalStructure:q,latticeConstantA:Ne,cellsPerSide:2,paulingIonicity:Ee});return Object.freeze({schema:te,bundle:Mt,ice9ClosureRef:jt,visualData:Object.freeze({molQm:K,optics:$,mdTelemetry:it,mdConfig:rt,multiSpeciesCrystal:Nt,ice9Structure:wt})})}function V(e,t){let n,r;try{n=p(e),r=p(t)}catch{return null}if(n.elements.length!==1||r.elements.length!==1)return null;let i=n.elements[0].Z===1?{f:e,d:n}:r.elements[0].Z===1?{f:t,d:r}:null,a=n.elements[0].Z===8?{f:e,d:n}:r.elements[0].Z===8?{f:t,d:r}:null;if(!i||!a)return null;let o=i.d.sites[0],s=o.A===2?`D`:o.A===3?`T`:`H`,c=i.d.elements[0].count,l=a.d.elements[0].count,u=`${s}2O`,d=c===1&&l===1?1:2,f=2*d/c,m=d/l,h=(e,t)=>e===1?t:`${e} ${t}`;return Object.freeze({familyId:`hydrogen-oxygen-synthesis`,familyLabel:`hydrogen + oxygen -> water synthesis`,equation:`${h(f,i.f)} + ${h(m,a.f)} -> ${h(d,u)}`,reactants:[{coefficient:f,formula:i.f,atomCounts:{1:c}},{coefficient:m,formula:a.f,atomCounts:{8:l}}],products:[{coefficient:d,formula:u,atomCounts:{1:2,8:1}}],productFormula:u,atomBalance:{balanced:!0,reactants:{1:2*d,8:d},products:{1:2*d,8:d}},energetics:{model:`provisional-hydrogen-oxygen-combustion-v0`,provisional:!0,reactionEnthalpyJPerBalancedEquation:-241800*d},sedenionScope:{reactiveClass:`reactive`},scientificValidation:!1})}async function pe(e,t,n={}){let r=Array.isArray(t)?t:[t],i=[];for(let e=0;e<r.length;e+=1)for(let t=e+1;t<r.length;t+=1){let a=h(r[e],r[t],n.discoveryOptions||{});if(Array.isArray(a?.candidates)&&a.candidates.length>0)i.push(...a.candidates);else{let n=V(r[e],r[t]);n&&i.push(n)}}let a=[],o=new Set;for(let e of i)for(let t of e.products||[]){let e=String(t.formula||t.material||``).trim();e&&!o.has(e)&&(o.add(e),a.push(e))}let s=[];for(let t of a){let i=await B(e,t,{runLiveMd:n.runLiveMd!==!1,mdSteps:n.mdSteps??10,mdCellsPerSide:n.mdCellsPerSide??2,reactionContext:{source:`discoverAndDeriveReactionProductsWebGpu`,reactants:r}});s.push(i)}return Object.freeze({schema:`ulg.reaction-feedback-pipeline-webgpu.v1`,reactants:Object.freeze([...r]),candidateCount:i.length,candidates:Object.freeze(i),productFormulas:Object.freeze(a),derivedProducts:Object.freeze(s)})}export{S as a,L as c,k as d,F as f,pe as i,I as l,P as m,fe as n,x as o,j as p,B as r,R as s,de as t,A as u};