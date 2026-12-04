import{Ja as e,Ua as t}from"./src-DVbjPy2K.js";import{r as n}from"./molecularHartreeFockWebGpu-DGADWEZ3.js";import{A as r,D as i,F as a,M as o,Nn as s,Tn as c,kn as l}from"./canonicalMaterialLookup-D_0fitf4.js";import{g as u,m as d}from"./webgpuComputeLayout-BmVpN7rd.js";var f=`ulg.gpumath.molecular-dynamics-webgpu.v1`,p=Object.freeze({LENNARD_JONES:0,MORSE_EAM:1,STILLINGER_WEBER:2}),m=Object.freeze({EQUILIBRIUM:0,STRAIN:1,ACOUSTIC:2,SHEAR_NEMD:3,THERMAL_NEMD:4,SURFACE_SLAB:5}),h=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),g=10.1805057,_=8617333262e-14,v=128,y=131072,b=`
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
  let ideal_coord = max(4.0, params.phase_cfg.y);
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
`;function x(e,{positions:t,velocities:n,boxLengthsA:r,potentialModel:i=p.LENNARD_JONES,epsilonEv:a=.0103,sigmaOrR0A:o=3.405,alphaOrLambda:s=1.5,rcutA:c=8.5,eamAEv:l=0,eamBeta:x=1.2,swGamma:S=1.2,dtFs:C=2,targetTemperatureK:w=0,thermostatCouplingFs:T=0,rNearestNeighborA:E=null,idealCoordination:D=null,meltingPointK:O=null,bulkModulusGPa:k=null,cohesiveEnergyEv:A=null,crystalStructure:j=null,gravityEnabled:M=!1,gravityAccelInternal:N=null}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createMolecularDynamicsSessionWebGpu requires a live WebGPU GPUDevice`);let ee=t instanceof Float32Array?t:Float32Array.from(t),te=n instanceof Float32Array?n:Float32Array.from(n),P=Math.floor(ee.length/4);if(!(P>=2&&te.length===P*4))throw RangeError(`Invalid MD buffers: atomCount=${P}, velFloats=${te.length}`);let F=Number(e.limits?.maxStorageBufferBindingSize)||128*1024*1024;if(P*32>F)throw RangeError(`MD init_state (${P*32} B) exceeds device maxStorageBufferBindingSize (${F} B)`);let I=Array.isArray(r)?[Number(r[0]),Number(r[1]),Number(r[2])]:[Number(r),Number(r),Number(r)],ne=String(j||``).toLowerCase(),re=Number.isFinite(Number(E))&&Number(E)>.8?Number(E):i===p.LENNARD_JONES?Number(o)*2**(1/6):Number(o),ie=Number.isFinite(Number(D))&&Number(D)>=4?Number(D):ne===`bcc`||ne.startsWith(`cscl`)?14:ne===`diamond`||ne.startsWith(`zincblende`)||ne.startsWith(`cristobalite`)?4:12,ae=Number.isFinite(Number(O))&&Number(O)>1?Number(O):Math.max(50,Number(w)||600),oe=Number.isFinite(Number(k))&&Number(k)>.2?Number(k):Math.max(2,Math.min(350,Number(a)*160.22/Math.max(4,re**3)*28)),se=Math.max(1,Number(te[3])||28),ce=Number.isFinite(Number(A))&&Number(A)>.01?Number(A):Math.max(.04,Number(a)*6+Number(l)*1.6),L=P<=2e3?1e4:Math.max(10,Math.floor(2e7/P)),le=P<=2e3?1e4:Math.max(2,Math.floor(2e6/P)),R=P<=2e3?1e5:Math.max(10,Math.floor(2e7/P)),ue=P<=8e3?100:10,de=P<=4096?1:Math.max(2,Math.floor(P/4096)),fe=Math.ceil(P/de),pe=[d(0,`uniform`),d(1,`storage`),d(2,`storage`),d(3,`storage`),d(4,`storage`),d(5,`read-only-storage`),d(6,`storage`),d(7,`storage`)],z=t=>u(e,{cacheKey:`ulg-gpumath-md-${t}.v6`,label:`ulg-gpumath-md-${t}`,code:b,entryPoint:t,bindings:pe}),B=z(`reset_telemetry`),me=z(`clear_cell_list`),V=z(`build_cell_list`),H=z(`apply_affine_strain`),he=z(`inject_acoustic_pulse`),ge=z(`vv_half_kick_drift`),_e=z(`compute_eam_density`),U=z(`compute_forces`),ve=z(`vv_second_kick_reduce`),W=P*16,ye=(t,n,r)=>{let i=e.createBuffer({label:t,size:Math.max(16,n?n.byteLength:W),usage:r});return n&&e.queue.writeBuffer(i,0,n),i},be=e.createBuffer({label:`ulg-md-params`,size:176,usage:h.UNIFORM|h.COPY_DST}),G=ye(`ulg-md-pos`,ee,h.STORAGE|h.COPY_DST|h.COPY_SRC),K=ye(`ulg-md-vel`,te,h.STORAGE|h.COPY_DST|h.COPY_SRC),xe=ye(`ulg-md-force`,new Float32Array(P*4),h.STORAGE|h.COPY_DST|h.COPY_SRC),q=ye(`ulg-md-unwrapped`,ee,h.STORAGE|h.COPY_DST|h.COPY_SRC),Se=new Float32Array(P*8);Se.set(ee,0),Se.set(te,P*4);let J=ye(`ulg-md-init-state`,Se,h.STORAGE|h.COPY_DST),Y=e.createBuffer({label:`ulg-md-telemetry`,size:v*4,usage:h.STORAGE|h.COPY_SRC}),X=e.createBuffer({label:`ulg-md-telemetry-read`,size:v*4,usage:h.MAP_READ|h.COPY_DST}),Ce=Math.min(F,(y+P+64)*4),we=Math.max(1,Math.min(y,Math.floor(Ce/4)-P-16)),Te=e.createBuffer({label:`ulg-md-linked-cell-grid`,size:Math.max(64,(we+P+16)*4),usage:h.STORAGE}),Ee=e.createBindGroup({layout:U.bindGroupLayout,entries:[be,G,K,xe,q,J,Y,Te].map((e,t)=>({binding:t,resource:{buffer:e}}))}),De=Number(C)/g,Z=[...I],Oe=Math.max(1,Number(w)||300),ke=Oe*1.25,Ae=Math.max(1,Oe*.75),je=0,Q=0,Me=!1,Ne=m.EQUILIBRIUM,Pe=0,Fe=0,Ie=0,$=0,Le=0,Re=!!M,ze=Number.isFinite(Number(N))&&Number(N)>0?Number(N):null,Be=1,Ve=0,He=null,Ue=!1,We=()=>{if(!Re)return 0;if(ze!=null)return ze*Be;let e=2*ce/Math.max(1,se*Math.max(12,I[1])),t=.14*ce/Math.max(1,se*Math.max(1.5,re));return Math.max(15e-6,Math.min(t,e))*Be},Ge=()=>{let e=Math.max(.5,Number(c)),t=Math.max(1,Math.floor(I[0]/e)),n=Math.max(1,Math.floor(I[1]/e)),r=Math.max(1,Math.floor(I[2]/e));if(t*n*r>we){let e=Math.cbrt(we/(t*n*r));for(t=Math.max(1,Math.floor(t*e)),n=Math.max(1,Math.floor(n*e)),r=Math.max(1,Math.floor(r*e));t*n*r>we;)if(t>=n&&t>=r&&t>1)--t;else if(n>=r&&n>1)--n;else if(r>1)--r;else break}let i=t*n*r,a=+(P>=128&&i>=8);return{nx:t,ny:n,nz:r,totalCells:i,useCellList:a,nextBase:a?i:0}},Ke=({collectTelemetry:t=!1,scaleVel:n=1,useThermostat:r=!1,hotScale:u=1,coldScale:d=1,strainSx:f=1,strainSy:p=1,strainSz:m=1,shearXY:h=0,pulseAmp:g=0,pulsePol:_=0,dtScale:v=1}={})=>{let y=Math.max(.05,Math.min(1,Number(v)||1)),b=Number(C)*y,E=De*y,D=Ge(),O=r?Math.max(.45,.28*re/Math.max(.02,E)):0,k=We(),A=Re&&k>0,j=Math.min(.85*re,.14*I[1]),M=A?.025*se/Math.max(4e-4,E*E):0,N=new ArrayBuffer(176),ee=!!r|(A?2:0)|(Ne&15)<<8;return new Uint32Array(N,0,4).set([P,i,de,ee]),new Float32Array(N,16,4).set([I[0],I[1],I[2],E]),new Float32Array(N,32,4).set([a,o,s,c]),new Float32Array(N,48,4).set([l,x,S,w]),new Float32Array(N,64,4).set([T>0?b/T:0,n,+!!t,Pe]),new Float32Array(N,80,4).set([u,d,f,p]),new Float32Array(N,96,4).set([m,h,g,_]),new Uint32Array(N,112,4).set([D.nx,D.ny,D.nz,D.nextBase]),new Float32Array(N,128,4).set([re,ie,ae,O]),new Float32Array(N,144,4).set([L,le,R,ue]),new Float32Array(N,160,4).set([k,A?Ve:0,j,M]),e.queue.writeBuffer(be,0,N),D},qe=Math.ceil(P/64);function Je(e,t){t.nextBase>0&&(e.setPipeline(me.pipeline),e.dispatchWorkgroups(Math.max(1,Math.ceil(t.totalCells/64))),e.setPipeline(V.pipeline),e.dispatchWorkgroups(qe)),i===p.MORSE_EAM&&(e.setPipeline(_e.pipeline),e.dispatchWorkgroups(qe)),e.setPipeline(U.pipeline),e.dispatchWorkgroups(qe)}function Ye(e,{shearWallVel:t=0,thermalDeltaT:n=0}={}){Ne=Math.max(0,Math.min(5,Math.trunc(Number(e)||0))),Pe=Number(t)||0,Fe=Number(n)||0}function Xe(e,{accelInternal:t=null,strength:n=null}={}){let r=!!e;return t!==void 0&&(ze=t!=null&&Number.isFinite(Number(t))&&Number(t)>0?Number(t):null),n!=null&&Number.isFinite(Number(n))&&Number(n)>0&&(Be=Math.max(.1,Math.min(5,Number(n)))),r!==Re&&(Re=r,Ve=0,Me=!1),Ze()}function Ze(){let e=We(),t=e*(1e6/(g*g));return{enabled:Re,strength:Be,accelInternal:e,accelAPerPs2:t}}function Qe({strainX:t=0,strainY:n=0,strainZ:r=0,shearXY:i=0}={}){if(Ue)return;let a=Math.max(.82,Math.min(1.22,1+Number(t||0))),o=Math.max(.82,Math.min(1.22,1+Number(n||0))),s=Math.max(.82,Math.min(1.22,1+Number(r||0))),c=Math.max(-.22,Math.min(.22,Number(i||0))),l=Math.max(Z[0]*.78,Math.min(Z[0]*2.35,I[0]*a)),u=Math.max(Z[1]*.78,Math.min(Z[1]*2.35,I[1]*o)),d=Math.max(Z[2]*.78,Math.min(Z[2]*2.35,I[2]*s)),f=l/Math.max(1e-6,I[0]),p=u/Math.max(1e-6,I[1]),m=d/Math.max(1e-6,I[2]);I[0]=l,I[1]=u,I[2]=d,Ie=(I[0]-Z[0])/Math.max(1e-6,Z[0]),$=(I[1]-Z[1])/Math.max(1e-6,Z[1]),Le+=c,Ke({strainSx:f,strainSy:p,strainSz:m,shearXY:c});let h=e.createCommandEncoder({label:`ulg-md-apply-strain`}),g=h.beginComputePass();g.setBindGroup(0,Ee),g.setPipeline(H.pipeline),g.dispatchWorkgroups(qe),g.end(),e.queue.submit([h.finish()]),Me=!1}function $e({polarization:t=`longitudinal`,amplitude:n=.36}={}){if(Ue)return;let r=+(t===`transverse`);Ke({pulseAmp:Number(n)||.36,pulsePol:r});let i=e.createCommandEncoder({label:`ulg-md-inject-acoustic`}),a=i.beginComputePass();a.setBindGroup(0,Ee),a.setPipeline(he.pipeline),a.dispatchWorkgroups(qe),a.end(),e.queue.submit([i.finish()])}function et(){if(Ue)return;let t=e.createCommandEncoder({label:`ulg-md-reset-vacf`});t.copyBufferToBuffer(K,0,J,W,W),e.queue.submit([t.finish()])}function tt(){if(Ue)return;let t=e.createCommandEncoder({label:`ulg-md-reset-msd`});t.copyBufferToBuffer(q,0,J,0,W),t.copyBufferToBuffer(K,0,J,W,W),e.queue.submit([t.finish()])}async function nt(t=10,{readTelemetry:n=!0,temperatureK:r=w,nptBarostatGPa:i=null,nonBlocking:a=!1,dtScale:o=1}={}){if(Ue)return null;if(n&&He){if(a)return null;try{await He}catch{}if(Ue)return null}let s=Math.max(1,Math.trunc(Number(t))),l=Math.max(.05,Math.min(1,Number(o)||1)),u=Number(C)*l,d=Number(r)>0&&Number(T)>0,p=1;if(d&&Oe>0){let e=Math.max(1,Number(r)),t=Math.max(u,Number(T)),n=Math.exp(-(s*u)/t),i=e+(Oe-e)*n;p=Math.max(.15,Math.min(6,i/Math.max(.5,Oe)))**(.5/s)}let g=Math.max(5,Number(r)||300),y=Math.max(10,Math.min(g*.65,Fe||g*.35)),b=g+y,x=Math.max(5,g-y),S=Math.max(1,Math.min(s,14)),E=Math.max(.5,Math.min(2.8,b/Math.max(10,ke))),D=Math.max(.3,Math.min(1.6,x/Math.max(10,Ae))),O=Math.max(.96,Math.min(1.018,E**(.5/S))),k=Math.max(.955,Math.min(1.015,D**(.5/S)));if(!Me||s>1){let t=e.createCommandEncoder({label:`ulg-md-batch-${s}`});if(!Me){let e=Ke({collectTelemetry:!1,scaleVel:1,useThermostat:!1,hotScale:1,coldScale:1,dtScale:l}),n=t.beginComputePass({label:`ulg-md-init-forces`});n.setBindGroup(0,Ee),Je(n,e),n.end(),Me=!0}if(s>1){let e=Ke({collectTelemetry:!1,scaleVel:p,useThermostat:d,hotScale:O,coldScale:k,dtScale:l}),n=t.beginComputePass({label:`ulg-md-steps-loop`});n.setBindGroup(0,Ee);for(let t=0;t<s-1;t+=1)n.setPipeline(ge.pipeline),n.dispatchWorkgroups(qe),Je(n,e),n.setPipeline(ve.pipeline),n.dispatchWorkgroups(qe);n.end()}e.queue.submit([t.finish()])}let A=e.createCommandEncoder({label:`ulg-md-final-step`}),j=Ke({collectTelemetry:n,scaleVel:p,useThermostat:d,hotScale:O,coldScale:k,dtScale:l}),M=A.beginComputePass({label:`ulg-md-final-pass`});if(M.setBindGroup(0,Ee),n&&(M.setPipeline(B.pipeline),M.dispatchWorkgroups(2)),M.setPipeline(ge.pipeline),M.dispatchWorkgroups(qe),Je(M,j),M.setPipeline(ve.pipeline),M.dispatchWorkgroups(qe),M.end(),n&&A.copyBufferToBuffer(Y,0,X,0,v*4),e.queue.submit([A.finish()]),je+=s,Q+=s*u,!n)return null;let N=(async()=>{if(await X.mapAsync(h.MAP_READ),Ue){try{X.unmap()}catch{}return null}let e=new Int32Array(X.getMappedRange().slice(0,v*4));X.unmap();let t=e[0]/L,n=e[1]/L,r=t+n,a=e[2]/L,o=e[3]/(le*P),s=[e[4]/L,e[5]/L,e[6]/L],l=I[0]*I[1]*I[2],d=Math.max(1,3*P-3),p=P*se,g=s[1]/Math.max(1e-6,p),y=Re?.5*(s[0]*s[0]+s[1]*s[1]+s[2]*s[2])/Math.max(1e-6,p):0,b=2*Math.max(1e-9,t-y)/(d*_);Oe=Number.isFinite(b)&&b>0?b:Oe,Ve=Re&&Number.isFinite(g)?g:0;let x=160.2176634,S=(2*t+a)/(3*l)*x,C=[e[7]/L/l*x,e[8]/L/l*x,e[9]/L/l*x],w=[(e[13]/L+e[10]/L)/l*x,(e[14]/L+e[11]/L)/l*x,(e[15]/L+e[12]/L)/l*x],T=Math.max(0,.5*I[2]*(.5*(w[0]+w[1])-w[2])*.1),E=e[81]/R,D=E>1e-6?Math.max(-1.2,Math.min(1.2,e[80]/R/E)):0,O=e[82]/R,k=e[83]/R,A=e[116]/(ue*P),M=Math.max(0,e[117]),N=Math.max(0,e[118]),ee=Math.max(0,e[119]),te=e[120]/(ue*P),F=Ze(),ne=M/P,ae=N/P,ce=ee/P,de=Math.sqrt(Math.max(0,o))/Math.max(1.2,re),pe=`solid`;ce>=.45?pe=`vapor`:ce>=.18&&ae+ne>=.25?pe=`boiling`:(ae>=ne||de>=.28)&&(pe=`liquid`);let z=new Float32Array(8),B=new Float32Array(8),me=new Float32Array(8),V=new Float32Array(8);for(let t=0;t<8;t+=1){let n=84+t*4,r=Math.max(0,e[n]);z[t]=r,r>0&&(B[t]=2*(e[n+1]/L)/(3*r*_),me[t]=e[n+2]/L/r,V[t]=e[n+3]/L/r)}if(Ne===m.THERMAL_NEMD){let e=(B[0]+B[1])*.5,t=(B[4]+B[5])*.5;e>1&&(ke=e),t>1&&(Ae=t)}let H=null;if(Ne===m.SHEAR_NEMD&&Pe>1e-4){let e=Math.max(10,Math.abs(me[6]-me[1])*9822.7||2*Pe*9822.7)/Math.max(1e-10,I[1]*.65*1e-10),t=Math.abs(C[0])*1e9;e>1&&t>0&&(H=t/e)}let he=null;if(Ne===m.THERMAL_NEMD){let e=Math.max(1,Math.abs(B[0]-B[4])),t=Math.max(1e-10,.5*I[0]*1e-10),n=Math.max(1e-20,I[1]*I[2]*1e-20),r=.5*(Math.abs(O)+Math.abs(k))*1602176634e-28/(2*n*Math.max(1e-16,u*1e-15));r>0&&(he=r/(e/t))}if(i!=null&&Number.isFinite(Number(i))){let e=Number(i),t=Math.max(5e-4,Math.min(.012,.065/Math.max(2,oe)));if(Ne===m.STRAIN){let n=Math.max(.99,Math.min(1.01,1+t*(w[1]-e))),r=Math.max(.99,Math.min(1.01,1+t*(w[2]-e)));(Math.abs(n-1)>1e-5||Math.abs(r-1)>1e-5)&&Qe({strainY:n-1,strainZ:r-1})}else{let n=Math.max(.985,Math.min(1.018,1+t*(S-e)));Math.abs(n-1)>1e-5&&Qe({strainX:n-1,strainY:n-1,strainZ:n-1})}}let ge=new Float32Array(64),_e=c/64,U=P/l;for(let t=0;t<64;t+=1){let n=(t+.5)*_e,r=4*Math.PI*n*n*_e,i=Math.max(1e-9,fe*U*r);ge[t]=e[16+t]/i}let ve=l/Math.max(1e-6,Z[0]*Z[1]*Z[2]),W=Math.abs(Ie)>.005?Math.max(-.2,Math.min(.49,-$/Ie)):null;return Object.freeze({schema:f,backend:`webgpu`,usedCellList:j.nextBase>0,cellDims:Object.freeze([j.nx,j.ny,j.nz]),experimentMode:Ne,totalSteps:je,timeFs:Q,atomCount:P,boxLengthsA:Object.freeze([...I]),initBoxLengthsA:Object.freeze([...Z]),volumeRatio:ve,strainX:Ie,strainY:$,shearXY:Le,poissonMeasured:W,kineticEnergyEv:t,potentialEnergyEv:n,totalEnergyEv:r,temperatureK:b,pressureGPa:S,diagPressureGPa:Object.freeze(w),msdA2:o,lindemannRatio:de,meanCoordination:A,idealCoordination:ie,solidFraction:ne,liquidFraction:ae,vaporFraction:ce,emergentPhase:pe,gravityEnabled:F.enabled,gravityAccelInternal:F.accelInternal,gravityAccelAPerPs2:F.accelAPerPs2,meanYFrac:te,vacf:D,momentum:s,stressOffDiagGPa:C,surfaceTensionNPerM:T,nemdViscosityPaS:H,nemdThermalCondWPerMK:he,slabTempK:B,slabVx:me,slabVy:V,rdf:ge})})();He=N;try{return await N}finally{He===N&&(He=null)}}async function rt(){let t=e.createBuffer({size:W,usage:h.MAP_READ|h.COPY_DST}),n=e.createBuffer({size:W,usage:h.MAP_READ|h.COPY_DST}),r=e.createCommandEncoder({label:`ulg-md-read-pos-vel`});r.copyBufferToBuffer(G,0,t,0,W),r.copyBufferToBuffer(K,0,n,0,W),e.queue.submit([r.finish()]);try{await Promise.all([t.mapAsync(h.MAP_READ),n.mapAsync(h.MAP_READ)]);let e=new Float32Array(t.getMappedRange().slice(0,W)),r=new Float32Array(n.getMappedRange().slice(0,W));return t.unmap(),n.unmap(),{positions:e,velocities:r}}finally{t.destroy(),n.destroy()}}return Object.freeze({schema:f,atomCount:P,rNearestNeighborA:re,idealCoordination:ie,get boxLengthsA(){return[...I]},get initBoxLengthsA(){return[...Z]},positionsBuffer:G,velocitiesBuffer:K,forcesBuffer:xe,setExperimentMode:Ye,setGravity:Xe,getGravity:Ze,applyStrain:Qe,injectAcousticPulse:$e,resetVacfOrigin:et,resetMsdOrigin:tt,stepBatch:nt,readPositionsAndVelocities:rt,destroy(){Ue=!0;for(let e of[be,G,K,xe,q,J,Y,X,Te])try{e.destroy()}catch{}}})}function S(e,t=8,n=32){let r=Array.isArray(e)?e.length:0,i=new Float32Array(n),a=new Float32Array(n);if(r<4)return{freqsThz:i,vdos:a,peakThz:0,effectiveDebyeK:0};let o=Math.min(24,500/Math.max(1,t)),s=1e-6,c=0;for(let l=0;l<n;l+=1){let u=(l+.5)/n*o;i[l]=u;let d=2*Math.PI*u*.001,f=0;for(let n=0;n<r;n+=1){let i=.5*(1+Math.cos(Math.PI*n/Math.max(1,r-1)));f+=e[n]*i*Math.cos(d*n*t)}let p=Math.max(0,f);a[l]=p,p>s&&(s=p,c=l)}for(let e=0;e<n;e+=1)a[e]/=s;let l=i[c];return{freqsThz:i,vdos:a,peakThz:l,effectiveDebyeK:l*47.99243*1.25}}function C(e){return!e||typeof e.registerModule!=`function`?null:{mechMod:e.registerModule({method:{model:`md-mechanical-probe`,version:`1`},kernel:{sourceModule:`src/runtime/gpuMath/molecularDynamicsWebGpu.js`,entryPoint:`apply_affine_strain`,workgroupSize:64,wgsl:b},parameterSchema:{strainX:{type:`number`,min:-.18,max:.18},shearXY:{type:`number`,min:-.18,max:.18},steps:{type:`number`,min:1,max:512}},stateLayout:{tensorId:`md_crystal_stress_strain`,dtype:`f32`,components:4},stepCapsule:async(e,t)=>{let n=t?.device;if(!n)throw Error(`md-mechanical-probe@1 requires a WebGPU device`);let r=e?.parameters||{},i=x(n,{...w(r.crystal||{crystalStructure:`fcc`,cellsPerSide:2,latticeConstantA:4.05,massU:27,temperatureK:100}),...r.potential||{}});try{i.setExperimentMode(m.STRAIN);let e=await i.stepBatch(6,{readTelemetry:!0,temperatureK:r.temperatureK??100});return i.applyStrain({strainX:r.strainX??-.02,shearXY:r.shearXY??0}),{status:`ok`,baseline:e,strained:await i.stepBatch(r.steps??12,{readTelemetry:!0,temperatureK:r.temperatureK??100})}}finally{i.destroy()}}}),nemdMod:e.registerModule({method:{model:`md-nemd-transport`,version:`1`},kernel:{sourceModule:`src/runtime/gpuMath/molecularDynamicsWebGpu.js`,entryPoint:`vv_second_kick_reduce`,workgroupSize:64,wgsl:b},parameterSchema:{mode:{type:`number`,min:0,max:5},steps:{type:`number`,min:1,max:512}},stateLayout:{tensorId:`md_nemd_slab_transport`,dtype:`f32`,components:4},stepCapsule:async(e,t)=>{let n=t?.device;if(!n)throw Error(`md-nemd-transport@1 requires a WebGPU device`);let r=e?.parameters||{},i=x(n,{...w(r.crystal||{crystalStructure:`fcc`,cellsPerSide:2,latticeConstantA:4.05,massU:27,temperatureK:300}),...r.potential||{}});try{return i.setExperimentMode(r.mode??m.THERMAL_NEMD,{shearWallVel:r.shearWallVel??.12,thermalDeltaT:r.thermalDeltaT??120}),{status:`ok`,telemetry:await i.stepBatch(r.steps??20,{readTelemetry:!0,temperatureK:r.temperatureK??300})}}finally{i.destroy()}}})}}function w({crystalStructure:e=`fcc`,cellsPerSide:t=3,cellsVec:n=null,vacuumZFactor:r=1,chamberScale:i=1,vacancyFraction:a=0,latticeConstantA:o=4.05,massU:s=26.982,temperatureK:c=300,seed:l=1337}={}){let u=Math.max(2,Math.trunc(t)),d=Array.isArray(n)?Math.max(2,Math.trunc(n[0])):u,f=Array.isArray(n)?Math.max(2,Math.trunc(n[1])):u,p=Array.isArray(n)?Math.max(2,Math.trunc(n[2])):u,m=Math.max(1,Number(r)||1),h=Math.max(1,Math.min(3,Number(i)||1)),g=Math.max(0,Math.min(.08,Number(a)||0)),v=Number(o),y=String(e||`fcc`).toLowerCase(),b,x=[1,1,1],S=v/Math.SQRT2,C=12;if(y===`bcc`||y.startsWith(`cscl`))b=[[0,0,0],[.5,.5,.5]],S=v*Math.sqrt(3)/2,C=14;else if(y===`diamond`||y.startsWith(`zincblende`)||y.startsWith(`cristobalite`))b=[[0,0,0],[.5,.5,0],[.5,0,.5],[0,.5,.5],[.25,.25,.25],[.75,.75,.25],[.75,.25,.75],[.25,.75,.75]],S=v*Math.sqrt(3)/4,C=4;else if(y===`hcp`){let e=v/Math.SQRT2;x=[e/v,Math.sqrt(3)*e/v,1.632993*e/v],b=[[0,0,0],[.5,.5,0],[0,1/3,.5],[.5,5/6,.5]],S=e,C=12}else b=[[0,0,0],[.5,.5,0],[.5,0,.5],[0,.5,.5]],S=v/Math.SQRT2,C=12;let w=l>>>0,T=()=>(w=Math.imul(1664525,w)+1013904223>>>0,(w+.5)/4294967296),E=()=>Math.sqrt(-2*Math.log(T()))*Math.cos(2*Math.PI*T()),D=b.length,O=D*d*f*p,k=null,A=0;if(g>0&&O>=64){A=Math.max(1,Math.min(Math.floor(O*.05),Math.round(O*g)));let e=Math.max(3,Math.floor(O/(A+1)));k=new Set;for(let t=1;t<=A;t+=1)k.add((t*e+Math.floor(e*.5))%O);A=k.size}let j=O-A,M=new Float32Array(j*4),N=new Float32Array(j*4),ee=v*x[0],te=v*x[1],P=v*x[2],F=d*ee,I=f*te,ne=p*P,re=F*h,ie=I*h,ae=ne*m*h,oe=h>1.01?.5*(re-F):0,se=h>1.01?.5*(ie-I):0,ce=m>1.01||h>1.01?.5*(ae-ne):0,L=Math.sqrt(Math.max(1e-9,_*c/Math.max(s,1e-6))),le=0,R=0,ue=0,de=0,fe=0;for(let e=0;e<d;e+=1)for(let t=0;t<f;t+=1)for(let n=0;n<p;n+=1)for(let r=0;r<D;r+=1){let i=k!==null&&k.has(le);if(le+=1,i)continue;let a=b[r],o=R*4;M[o+0]=(e+a[0])*ee+oe,M[o+1]=(t+a[1])*te+se,M[o+2]=(n+a[2])*P+ce,M[o+3]=1;let c=E()*L,l=E()*L,u=E()*L;N[o+0]=c,N[o+1]=l,N[o+2]=u,N[o+3]=s,ue+=c,de+=l,fe+=u,R+=1}ue/=j,de/=j,fe/=j;let pe=0;for(let e=0;e<j;e+=1){let t=e*4,n=N[t+0]-ue,r=N[t+1]-de,i=N[t+2]-fe;N[t+0]=n,N[t+1]=r,N[t+2]=i,pe+=.5*s*(n*n+r*r+i*i)}let z=.5*(3*j-3)*_*c,B=pe>0?Math.sqrt(z/pe):0;for(let e=0;e<j;e+=1){let t=e*4;N[t+0]*=B,N[t+1]*=B,N[t+2]*=B}return{crystalStructure:y,atomCount:j,rNearestNeighborA:S,idealCoordination:C,positions:M,velocities:N,boxLengthsA:[re,ie,ae]}}var T=`ulg.compound.recursive-pipeline-webgpu.v1`,E=`ulg-recursive-compound-feedback-webgpu.v1`,D=602214076e15,O=8.314462618,k=1602176634e-28,A=1602176634e-28,j=88541878128e-22,M=529177210903e-22;function N(e){let t=l(e),n=t.reduce((e,t)=>Math.max(e,t.n),0);if(n===1)return!0;let r=t.find(e=>e.n===n&&e.l===1)?.occupancy??0;return r>0&&(r>=n||n===2&&r>=1||n===3&&r>=2||n>=6&&r>=5)}function ee(e){if(!Array.isArray(e)||e.length!==2)return null;let t=[...e].sort((e,t)=>e.count-t.count);if(t[0].count!==1||t[1].count!==2)return null;let n=t[0],r=t[1],i=l(n.Z),a=i.reduce((e,t)=>Math.max(e,t.n),0),o=i.find(e=>e.n===a&&e.l===1)?.occupancy??0,s=i.find(e=>e.n===a&&e.l===0)?.occupancy??0,c=l(r.Z),u=c.reduce((e,t)=>Math.max(e,t.n),0),d=c.find(e=>e.n===u&&e.l===1)?.occupancy??0;return o===2&&s===2&&a>=3&&d===4&&F(r.Z)>F(n.Z)+.35?Object.freeze({center:n,ligand:r,maxNA:a,maxNX:u}):null}var te=Object.freeze([{id:`rocksalt-B1`,spaceGroup:`Fm-3m (225)`,madelung:1.74756,coord:6,packing:.68,stoich:`AB`},{id:`cscl-B2`,spaceGroup:`Pm-3m (221)`,madelung:1.76267,coord:8,packing:.72,stoich:`AB`},{id:`zincblende-B3`,spaceGroup:`F-43m (216)`,madelung:1.63806,coord:4,packing:.56,stoich:`AB`},{id:`fluorite-C1`,spaceGroup:`Fm-3m (225)`,madelung:2.51939,coord:8,packing:.66,stoich:`AB2`},{id:`rutile-C4`,spaceGroup:`P4_2/mnm (136)`,madelung:2.408,coord:6,packing:.62,stoich:`AB2`},{id:`corundum-D51`,spaceGroup:`R-3c (167)`,madelung:4.1719,coord:6,packing:.65,stoich:`A2B3`},{id:`cristobalite-C9`,spaceGroup:`Fd-3m (227)`,madelung:2.201,coord:4,packing:.43,stoich:`AX2-covalent`}]);function P(e){let t=l(e).reduce((e,t)=>Math.max(e,t.n),1),n=1+.55*(Math.max(1,s(e))-1)+(t>3?.8:0);return Math.max(.65,Math.min(4.8,t*t/n*.72))}function F(e){let t=l(e),n=t.reduce((e,t)=>Math.max(e,t.n),1);if(n===1)return e===1?2.2:3.2;let r=0,i=0,a=0;for(let e of t)e.n===n&&(e.l===0||e.l===1)?r+=e.occupancy:e.n===n-1?i+=e.occupancy:a+=e.occupancy;let o=.35*Math.max(0,r-1)+.85*i+1*a,s=Math.max(1,e-o),c=n<=3?n:3.4+.3*(n-3),u=Math.max(.55,Math.min(2.6,.385*c*c/s**.68));return Math.max(.7,Math.min(4,.359*(s/(u*u))+.744))}function I(e){let t=o(e).elements.map(e=>({sym:e.symbol,Z:e.Z,count:e.count}));if(t.length===0)throw RangeError(`Cannot parse formula: ${e}`);let n=[];for(let e of t)for(let t=0;t<e.count&&n.length<12;t+=1)n.push({sym:e.sym,Z:e.Z,r:P(e.Z)});if(n.length===1)return[{Z:n[0].Z,x:0,y:0,z:0}];if(n.length===2){let e=Math.max(1.4,(n[0].r+n[1].r)*.88);return[{Z:n[0].Z,x:-.5*e,y:0,z:0},{Z:n[1].Z,x:.5*e,y:0,z:0}]}let r=new Map;for(let e of n)r.set(e.Z,(r.get(e.Z)||0)+1);n.sort((e,t)=>{let n=+(e.Z===1),i=+(t.Z===1);if(n!==i)return n-i;let a=r.get(e.Z)||99,o=r.get(t.Z)||99;if(a!==o)return a-o;let s=F(e.Z),c=F(t.Z);return Math.abs(s-c)>.05?s-c:t.Z-e.Z});let i=n[0],a=n.slice(1),c=[[.8165,.5774,0],[-.8165,.5774,0],[0,-.5774,.8165],[0,-.5774,-.8165],[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1],[.577,.577,.577]],l=s(i.Z),u=a.length===2&&(l===4||l===2),d=[{Z:i.Z,x:0,y:0,z:0}];for(let e=0;e<a.length;e+=1){let t=a[e],n=Math.max(1.75,(i.r+t.r)*1.15),r=c[e%c.length];u&&(r=e===0?[1,0,0]:[-1,0,0]),d.push({Z:t.Z,x:r[0]*n,y:r[1]*n,z:r[2]*n})}return d}function ne(e,{crystalStructure:t=`rocksalt-B1`,latticeConstantA:n=5.2,cellsPerSide:r=2,paulingIonicity:i=.65}={}){let a=o(e),s=a.elements.map(e=>({sym:e.symbol,Z:e.Z,count:e.count,en:F(e.Z),rA:Math.max(.45,Math.min(2.3,P(e.Z)*.529177))}));if(s.length===0)throw RangeError(`Cannot build crystal for formula: ${e}`);let c=[...s].sort((e,t)=>e.en-t.en||t.Z-e.Z),l=c[0],u=c[c.length-1],d=c.length,f=c.map((e,t)=>d===1?0:t===0?Number((i*(c.length===2?Math.max(1,u.count/l.count):1)).toFixed(2)):t===d-1?Number((-i*Math.max(1,l.count/u.count)).toFixed(2)):0),p,m=`Fm-3m (225)`,h=1,g=String(t||`rocksalt-B1`).toLowerCase();if(g.includes(`rocksalt`)||g.includes(`b1`))m=`Fm-3m (225)`,p=[[0,0,0,0],[.5,.5,0,0],[.5,0,.5,0],[0,.5,.5,0],[.5,0,0,1],[0,.5,0,1],[0,0,.5,1],[.5,.5,.5,1]];else if(g.includes(`cscl`)||g.includes(`b2`))m=`Pm-3m (221)`,p=[[0,0,0,0],[.5,.5,.5,1]];else if(g.includes(`zincblende`)||g.includes(`b3`))m=`F-43m (216)`,p=[[0,0,0,0],[.5,.5,0,0],[.5,0,.5,0],[0,.5,.5,0],[.25,.25,.25,1],[.75,.75,.25,1],[.75,.25,.75,1],[.25,.75,.75,1]];else if(g.includes(`fluorite`)||g.includes(`c1`))m=`Fm-3m (225)`,p=[[0,0,0,0],[.5,.5,0,0],[.5,0,.5,0],[0,.5,.5,0],[.25,.25,.25,1],[.75,.25,.25,1],[.25,.75,.25,1],[.25,.25,.75,1],[.75,.75,.25,1],[.75,.25,.75,1],[.25,.75,.75,1],[.75,.75,.75,1]];else if(g.includes(`rutile`)||g.includes(`c4`))m=`P4_2/mnm (136)`,h=.65,p=[[0,0,0,0],[.5,.5,.5,0],[.305,.305,0,1],[.695,.695,0,1],[.805,.195,.5,1],[.195,.805,.5,1]];else if(g.includes(`corundum`)||g.includes(`d51`))m=`R-3c (167)`,h=1.35,p=[[.16,.16,.15,0],[.66,.66,.35,0],[.16,.66,.65,0],[.66,.16,.85,0],[0,.42,.25,1],[.42,0,.25,1],[.5,.5,.08,1],[0,.92,.75,1],[.92,0,.75,1],[.5,.5,.58,1]];else if(g.includes(`cristobalite`)||g.includes(`c9`))m=`Fd-3m (227)`,p=[[0,0,0,0],[.5,.5,0,0],[.5,0,.5,0],[0,.5,.5,0],[.25,.25,.25,0],[.75,.75,.25,0],[.75,.25,.75,0],[.25,.75,.75,0],[.125,.125,.125,1],[.875,.875,.125,1],[.875,.125,.875,1],[.125,.875,.875,1],[.625,.625,.125,1],[.375,.375,.125,1],[.375,.625,.875,1],[.625,.375,.875,1],[.625,.125,.625,1],[.375,.875,.625,1],[.375,.125,.375,1],[.625,.875,.375,1],[.125,.625,.625,1],[.875,.375,.625,1],[.875,.625,.375,1],[.125,.375,.375,1]];else{m=g.includes(`alloy`)?`Fm-3m (225)`:`P1 (molecular crystal)`;let t=I(e),r=[[.25,.25,.25],[.75,.75,.25],[.75,.25,.75],[.25,.75,.75]],i=.529177/Math.max(2.5,n);p=[];for(let e of r)if(g.includes(`alloy`)){let t=p.length%c.length;p.push([e[0],e[1],e[2],t])}else for(let n of t){let t=Math.max(0,c.findIndex(e=>e.Z===n.Z));p.push([e[0]+n.x*i*.72,e[1]+n.y*i*.72,e[2]+n.z*i*.72,t])}}let _=Math.max(2.6,Number(n)||5.2),v=_*h,y=Math.max(1,Math.min(3,Math.trunc(r))),b=y,x=y,S=y*_,C=b*_,w=x*v,T=[];for(let e=0;e<y;e+=1)for(let t=0;t<b;t+=1)for(let n=0;n<x;n+=1)for(let[r,i,a,o]of p){let s=o===1?c.length-1:Math.min(c.length-1,o),l=c[s],u=(e+r+10)%y*_,d=(t+i+10)%b*_,p=(n+a+10)%x*v;T.push({x:u,y:d,z:p,Z:l.Z,charge:f[s]??0,rA:l.rA,spIdx:s})}let E=T.length,D=new Float32Array(E*4),O=new Float32Array(E*4);for(let e=0;e<E;e+=1){let t=T[e];D[e*4+0]=t.x,D[e*4+1]=t.y,D[e*4+2]=t.z,D[e*4+3]=t.rA,O[e*4+0]=t.Z,O[e*4+1]=t.charge,O[e*4+2]=t.rA,O[e*4+3]=t.spIdx}let k=[],A=_*(g.includes(`cristobalite`)||g.includes(`c9`)?.28:g.includes(`cscl`)||g.includes(`b2`)?.94:g.includes(`rocksalt`)||g.includes(`b1`)?.58:g.includes(`zincblende`)||g.includes(`b3`)||g.includes(`fluorite`)||g.includes(`c1`)?.52:.78);for(let e=0;e<E;e+=1)for(let t=e+1;t<E;t+=1){if(c.length>=2&&!g.includes(`alloy`)&&T[e].spIdx===T[t].spIdx)continue;let n=Math.hypot(T[e].x-T[t].x,T[e].y-T[t].y,T[e].z-T[t].z);n>.55&&n<=A&&k.push(e,t)}let j=c.map((e,t)=>Object.freeze({Z:e.Z,symbol:e.sym,formalCharge:f[t]??0,radiusA:e.rA,count:T.filter(e=>e.spIdx===t).length}));return Object.freeze({formula:a.canonicalFormula,prototype:t,spaceGroup:m,latticeConstantA:_,boxLengthsA:Object.freeze([S,C,w]),atomCount:E,positions:D,speciesMeta:O,bonds:new Uint32Array(k),bondCount:k.length/2,speciesLegend:Object.freeze(j)})}async function re(i,u,{temperatureK:d=300,runLiveMd:f=!0,mdSteps:m=12,mdCellsPerSide:h=3,reactionContext:g=null}={}){let _=String(u||``).trim(),v=o(_),y=v.elements.map(e=>({sym:e.symbol,Z:e.Z,count:e.count})),b=v.sites,S=Object.fromEntries(y.map(e=>[e.sym,e.count]));if(y.length===0)throw RangeError(`Invalid compound formula: ${u}`);let C=0,re=0,ie=0,ae=0,oe=0,se=0,ce=!0,L=1/0,le=-1/0,R=0;for(let e of b){let t=a(e.Z,e.A);C+=e.Z*e.count,re+=t.A*e.count,ie+=t.bindingEnergyMeV*e.count,ae+=e.atomicMassU*e.count,oe+=(c[e.Z-1]||t.atomicMassU)*e.count,se=Math.max(se,t.chargeRadiusFm),R+=e.count,N(e.Z)||(ce=!1);let n=F(e.Z);n<L&&(L=n),n>le&&(le=n)}let ue=ae/Math.max(1e-6,oe),de=0,fe=0;for(let e of b)e.Z===1&&(de+=e.atomicMassU*e.count,fe+=e.count);let pe=fe>0?de/fe:c[0],z=Math.max(0,le-L),B=1-Math.exp(-.25*z*z),me=ee(y),V=!!me,H=!V&&!ce&&B>=.3,he=!V&&!ce&&!H,ge=ae*.001,_e=ge/D,U=null,ve=R<=10&&C%2==0;if(i&&typeof i.createBuffer==`function`&&ve){let e=I(_);try{U=await n(i,e,{maxScf:25,volDim:20,basisName:`auto`})}catch{U=null}}let W=`molecular-fcc`,ye=`P1 (molecular)`,be=4.5,G=1e3,K=22e8,xe=0,q=.45,Se=Number.isFinite(U?.homoEnergyHa)&&U.homoEnergyHa<-.05?-U.homoEnergyHa*27.211386245988:null,J=Se==null?U?Math.max(1.2,Math.min(13.5,U.homoLumoGapEv*.45)):5.5:Math.max(1.5,Math.min(13.5,Se*.74)),Y=he,X=273,Ce=373,we=260,Te=e=>{let t=l(e),n=t.reduce((e,t)=>Math.max(e,t.n),1);if(n===1)return e===1?.37:.32;let r=0,i=0,a=0;for(let e of t)e.n===n&&(e.l===0||e.l===1)?r+=e.occupancy:e.n===n-1?i+=e.occupancy:a+=e.occupancy;let o=Math.max(1,e-(.35*Math.max(0,r-1)+.85*i+a)),s=n<=3?n:3.4+.3*(n-3);return Math.max(.55,Math.min(2.4,.385*s*s/o**.68))},Ee=(e,t)=>{let n=l(e),r=n.reduce((e,t)=>Math.max(e,t.n),1);if(t>0){let e=Math.max(1,r-1),i=e<=3?e:3.4+.25*(e-3),a=n.some(e=>e.l===2&&e.occupancy>0&&e.occupancy<10),o=(.275*i*i+.22)*(a?.62:1);return Math.max(.45,Math.min(1.85,o/Math.max(1,t)**.36))}return Math.max(1.25,Math.min(2.25,Te(e)+.72+.08*Math.abs(t)))};if(V){let{center:e,ligand:t}=me,n=Math.max(135e-12,(P(e.Z)+P(t.Z))*M*.66),r=8*n/Math.sqrt(3),i=Math.max(2e-29,r**3/8);W=`cristobalite-C9`,ye=`Fd-3m (227)`,be=r*1e10,G=Math.max(1200,Math.min(9e3,_e/i));let a=Math.max(2.2,Math.min(5.8,32e-11/n*(1.22+.48*z)));q=Math.max(5.5,Math.min(20,2.35*a)),K=Math.max(18e9,Math.min(12e10,q*k*.16/i)),xe=.72*K,J=Math.max(4.5,Math.min(10.5,4.2+2.6*z)),Y=!1,we=Math.max(260,Math.min(1150,145*Math.sqrt(K*1e-9/Math.max(.5,G*.001)))),X=Math.max(1150,Math.min(2600,145*q+220)),Ce=Math.max(X*1.35,X+750)}else if(H){let e=[...y].sort((e,t)=>F(e.Z)-F(t.Z)),t=e[0],n=e[e.length-1],r=y.map(e=>e.count).sort((e,t)=>e-t),i=r.length>=2&&r[0]===1&&r[1]===2?`AB2`:r.length>=2&&r[0]===2&&r[1]===3?`A2B3`:`AB`,a=Math.max(1,Math.min(3,8-s(n.Z))),o=Math.max(1,Math.min(4,Math.round(a*n.count/Math.max(1,t.count)))),c=Math.max(1,Math.min(6,o*a)),u=Ee(t.Z,o),d=Ee(n.Z,-a),f=u/Math.max(.5,d),p=Math.max(175e-12,(u+d)*1e-10),m=te.filter(e=>!(e.stoich!==i||e.id===`cscl-B2`&&f<.732)),h=m[0]||te[0],g=1/0;for(let e of m.length?m:te){let t=-(e.madelung*c*A*A/(4*Math.PI*j*p))*(1-1/9);t<g&&(g=t,h=e)}W=h.id,ye=h.spaceGroup,q=Math.max(1.8,Math.min(14,Math.abs(g)/k/Math.max(1,i===`A2B3`?2.5:1)));let _=i===`A2B3`&&o>=3?.58:1,v=Math.max(18e-30,y.reduce((e,n)=>{let r=(n.Z===t.Z?u:d)*1e-10;return e+4*Math.PI/3*r**3*n.count},0)*_/h.packing);G=Math.max(600,Math.min(24e3,_e/v)),be=Math.cbrt(v*4)*1e10,K=Math.max(8e9,8*Math.abs(g)/(9*v)),xe=.44*K,J=l(t.Z).find(e=>e.l===2&&e.occupancy>0&&e.occupancy<10)?Math.max(1.8,Math.min(4.2,1.55+1.15*B)):Math.max(2.5,Math.min(11.5,3.2+5.5*B)),Y=!1,we=Math.max(150,Math.min(950,120*Math.sqrt(K*1e-9/(G*.001)))),X=Math.max(450,Math.min(3100,145*q+120)),Ce=Math.max(X*1.45,X+550)}else if(he){W=`fcc-alloy`,ye=`Fm-3m (225)`;let e=y.reduce((e,t)=>e+4*Math.PI/3*(P(t.Z)*M*1.22)**3*t.count,0),t=y.reduce((e,t)=>e+Math.max(1,s(t.Z))*t.count,0)/Math.max(1,R),n=Math.cbrt(e/Math.max(1,R)*3/(4*Math.PI))/M;G=Math.max(600,Math.min(24e3,_e/Math.max(1e-29,e))),be=Math.cbrt(e/Math.max(1,R)*4)*1e10,q=Math.max(.6,Math.min(9.5,1.45*t/Math.max(1.4,n)*R*.65)),K=Math.max(5e9,1.9*q*k/Math.max(1e-29,e)),xe=.44*K,J=0,Y=!0,we=Math.max(60,Math.min(1200,118*Math.sqrt(K*1e-9/(G*.001)))),X=Math.max(250,Math.min(3600,360*q/Math.max(1,R)+120)),Ce=Math.max(X*1.5,X+600)}else{let e=U?.dipoleDebye??(z>.3?1.4*z:0),t=!!S.H,n=!!(S.N||S.O||S.F),r=(S.N||0)*1+(S.O||0)*2+(S.F||0)*3,i=t&&n?.21*Math.min(S.H,r):0,a=i>0?i*.095*(1-Math.sqrt(c[0]/Math.max(.5,pe))):0,o=.012*oe**.72+.045*e*e;q=Math.max(.01,o+i+a);let s=t&&n?.52:.64,l=y.reduce((e,t)=>{let n=t.Z===1?1.15:Math.min(2.3,Te(t.Z)+.85);return e+4*Math.PI/3*n**3*t.count*(R>1?s:1)},0),u=t&&n?.44:.5,f=Math.max(16e-30,l*1e-30/u);G=Math.max(40,Math.min(4500,_e/f)),be=Math.cbrt(f*4)*1e10,K=Math.max(2e8,q*k/f*1.8),X=Math.max(12,Math.min(600,460*q+12)),xe=d<X?.35*K:0,Ce=Math.max(X*1.18+5,q*k*D/(t&&n?132:94)),we=Math.max(60,Math.min(450,X*.9/Math.sqrt(Math.max(.2,ue))))}let De=Math.max(2,y.reduce((e,t)=>e+Math.max(1,s(t.Z))*t.count,0)),Z=G/Math.max(1e-27,_e),Oe=Z*De,ke=3713e-17*Math.sqrt(Math.max(1e24,Oe)),Ae=1,je=1/0;if(!Y)if(H||V){let e=Math.max(2.854,Math.max(J+1.8,(J>6.8&&H?1.56:1.25)*J)),t=1/Math.max(.25,1-(2.254/e)**2),n=1+(ke/e)**2*(.34+.08*t);Ae=Math.max(1.15,Math.min(3.4,Math.sqrt(n))),je=n+(V?1.15*B**2+.7:Math.max(1.2,5.4*B**1.6*(.65+.35*Math.min(2.5,De/8))))}else{let e=Math.max(12,J+10.5),t=Math.min(.65,.22*(ke/e)**2),n=(1+2*t)/Math.max(.18,1-t);Ae=Math.max(1.02,Math.min(2.2,Math.sqrt(n)));let r=R===3&&!S.H&&y.some(e=>e.count===1&&s(e.Z)===4)||R===5&&S.H===4&&y.length===2,i=U?.dipoleDebye??(z>.3?1.4*z:0),a=r?0:i,o=!!S.H,c=!!(S.N||S.O||S.F),l=o&&c&&a>.8?2.65:1,u=a*(o&&c&&U?.dipoleDebye!=null?1.45:1)*333564e-35,f=Math.max(80,Math.min(450,Math.max(d,X*1.05))),p=n+Z*l*u*u/(9*j*1380649e-29*f)*(n+2)**2;je=Math.max(n,(p+Math.sqrt(p*p+8*n*n))/4)}let Q=null;i&&typeof i.createBuffer==`function`&&(Q=(await r(i,[Y?{mode:0,conductionElectronDensityPerM3:Math.max(1e27,G/Math.max(1e-27,_e)*R),interbandOscillators:[],pathLengthM:.2}:{mode:2,electronicGapEv:Math.max(.25,J),refractiveIndex:Ae,densityCrossSectionPerM:.0072973525693*Math.cbrt(Math.max(1e24,Z)),pathLengthM:.2}]))?.results?.[0]??null);let Me=Math.max(15,Math.min(d,.65*X)),Ne=_e/Math.max(1,G)*1e30,Pe=W.startsWith(`cscl`)||W===`bcc`?2:W.startsWith(`zincblende`)||W===`diamond`||W.startsWith(`cristobalite`)?8:4,Fe=Math.max(2.6,Math.min(9.5,Math.cbrt(Ne*Pe))),Ie=Fe*(Pe===2?Math.sqrt(3)/2:Pe===8?Math.sqrt(3)/4:1/Math.SQRT2),$=Object.freeze({crystalStructure:W,latticeConstantA:Fe,massU:Math.max(2,ae),potentialModel:V?p.STILLINGER_WEBER:H?p.MORSE_EAM:p.LENNARD_JONES,modelName:V?`Stillinger-Weber (Tetrahedral Covalent Network)`:H?`Morse+EAM (Ionic Lattice)`:`Lennard-Jones (Molecular/Dispersion)`,epsilonEv:V?Math.max(.35,Math.min(2.6,q/5)):Math.max(.005,Math.min(1.5,q/8)),sigmaOrR0A:V?Math.max(1.5,Ie/1.1225):H?Math.max(1.8,Ie*1.08):Math.max(1.8,Ie/2**(1/6)),alphaOrLambda:V?21:1.4,eamAEv:H?q*.2:0,eamBeta:1.4,swGamma:V?1.2:0,rcutA:V?Math.min(Fe*1.35,Ie/1.1225*1.8):Math.max(4.5,Fe*1.25),dtFs:Math.min(2,Math.max(.5,.14*Math.sqrt(Math.max(2,ae)))),defaultTemperatureK:Me}),Le=null;if(f&&i&&typeof i.createBuffer==`function`){let e=x(i,{...w({crystalStructure:$.crystalStructure,cellsPerSide:h,latticeConstantA:$.latticeConstantA,massU:$.massU,temperatureK:Me}),potentialModel:$.potentialModel,epsilonEv:$.epsilonEv,sigmaOrR0A:$.sigmaOrR0A,alphaOrLambda:$.alphaOrLambda,eamAEv:$.eamAEv,eamBeta:$.eamBeta,swGamma:$.swGamma,rcutA:$.rcutA,dtFs:$.dtFs,targetTemperatureK:Me,thermostatCouplingFs:40});try{Le=await e.stepBatch(m,{readTelemetry:!0,temperatureK:Me})}finally{e.destroy()}}let Re=Math.max(2e3,q*k*D*.92),ze=O*1.4*X/ge,Be=Re/ge,Ve=(e,t)=>{let n=Math.max(.001,Math.min(40,t/Math.max(1,e))),r=n/16,i=0;for(let e=0;e<16;e+=1){let t=(e+.5)*r,n=Math.exp(Math.min(60,t)),a=(n-1)*(n-1);a>1e-18&&Number.isFinite(a)&&(i+=t**4*n/a*r)}return Math.max(.01,Math.min(1,3/n**3*i))},He=(e,t)=>{let n=Math.min(50,Math.max(.001,t/Math.max(1,e))),r=Math.exp(n);return n*n*r/Math.max(1e-18,(r-1)*(r-1))},Ue;if(V||H||Y||d<X*.96){let e=Ve(d,Math.max(80,we*(V?1.85:H?1.24:1))),t=1+.045*Math.min(1.5,d/Math.max(250,X));Ue=3*R*O*e*t}else{let e=R===2||R===3&&!S.H&&y.some(e=>e.count===1&&s(e.Z)===4),t=R<=1?0:e?2:3,n=Math.max(0,3*R-3-t),r=!!S.H,i=r?4200:1950,a=r?1950:960,o=Math.min(n,Math.max(1,R-1)),c=Math.max(0,n-o),l=o*He(d,i)+c*He(d,a);if(d<Ce*1.04){let e=S.H&&(S.N||S.O||S.F)&&z>.5?6:3.2;Ue=((3+t)*.5+l+e)*O}else Ue=((3+t)*.5+l+1)*O}let We=Ue/ge,Ge=G*.92,Ke=1/Math.max(1,Ge)-1/Math.max(1,G),qe=Math.max(-40,Math.min(180,X*Ke/Math.max(1e3,ze)*101325*Math.LN10)),Je=Math.max(8,Math.min(600,O*Ce*Ce*Math.LN10/Re)),Ye=Q?.spectralSamples?.find(e=>Math.abs(e.wavelengthNm-550)<=6)||Q?.spectralSamples?.[Math.floor((Q?.spectralSamples?.length||1)/2)]||null,Xe=Array.isArray(Q?.baseColorSrgb)&&Q.baseColorSrgb.length===3?Q.baseColorSrgb.map(e=>Math.max(0,Math.min(1,Number(e)||0))):Y?[.74,.76,.79]:[.85,.9,.96],Ze=Number.isFinite(Ye?.nRe)&&Ye.nRe>0?Ye.nRe:Ae,Qe=Number.isFinite(Ye?.reflectance)?Ye.reflectance:Number.isFinite(Q?.reflectance)?Q.reflectance:Y?.72:.04,$e=Y?Math.max(5e5,300/Math.max(50,d)*25e6*(we/300)):Math.max(1e-16,1e-4*Math.exp(-J/(2*8617e-8*Math.max(100,d)))),et=Y?2.44300455e-8*$e*d:0,tt=H?1.5:2,nt=Math.cbrt(_e/Math.max(1,G)/Math.max(1,R))*1e10,rt=Math.max(.04,Math.min(120,ae/Math.max(1,R)*31e-9*nt*we**3/Math.max(1,tt*tt*d*R**(2/3)))),it=Math.min(1200,et+rt),at=e({materialKey:v.canonicalIsotopologue,formula:_,canonicalFormula:v.canonicalFormula,canonicalIsotopologue:v.canonicalIsotopologue,hasExplicitIsotopes:v.hasExplicitIsotopes,family:`compound`,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,generatorFingerprint:E,nuclear:{totalProtonsZ:C,totalNucleonsA:re,molarMassU:ae,isotopeMassRatio:ue,totalBindingEnergyMeV:ie,maxNuclearRadiusFm:se,stoichiometry:S,isotopologueSites:b},atomic:{molecularRhfSolvedOnGpu:!!U,basisUsed:U?.basisUsed??null,totalEnergyHa:U?.totalEnergyHa??null,homoLumoGapEv:U?.homoLumoGapEv??J,dipoleDebye:U?.dipoleDebye??0,dipoleVecDebye:U?.dipoleVecDebye??null,paulingIonicity:B,mullikenCharges:U?.mullikenCharges??null,bonds:U?.bonds??null},electromagnetic:{isMetal:Y,bandGapEv:J,plasmaEnergyEv:Y?Math.max(1.5,Number(Q?.plasmaEnergyEv)||8):0,drudeDampingEv:Y?.45:.08,interbandOscillators:[],electricalConductivitySPerM:$e,staticDielectricConstant:je,magneticPhase:C%2==1?`paramagnetic`:`diamagnetic`,opticalSrgb:Xe,refractiveIndex550Nm:Ze,reflectance550Nm:Qe,spectralWavelengthsNm:Q?.spectralSamples?.map(e=>e.wavelengthNm)??null,spectralReflectance:Q?.spectralSamples?.map(e=>e.reflectance??0)??null,spectralNRe:Q?.spectralSamples?.map(e=>e.nRe??Ze)??null,spectralAbsorptionPerM:Q?.spectralSamples?.map(e=>e.absorptionCoefficientPerM??e.absorptionPerM??0)??null},mechanical:{crystalStructure:W,spaceGroup:ye,latticeConstantA:be,densityKgPerM3:G,cohesiveEnergyEv:q,bulkModulusPa:K,shearModulusPa:xe,debyeTemperatureK:we},thermodynamic:{temperatureK:d,heatCapacityCvJPerKgK:We*.92,heatCapacityCpJPerKgK:We,meltingPointK:X,boilingPointK:Ce,latentHeatFusionJPerKg:ze,latentHeatVaporizationJPerKg:Be,meltingSlopeKPerLogP:qe,boilingSlopeKPerLogP:Je,liquidDensityKgPerM3:Ge,dynamicViscosityLiquidPaS:Math.max(1e-4,4e-4*Math.exp(X/Math.max(d,X)*1.8)),surfaceTensionNPerM:Math.max(.005,.14*q*k/(_e/Ge)**(2/3)),thermalConductivityWPerMK:it,mdTempK:Le?.temperatureK??null,mdEnergyEv:Le?.totalEnergyEv??null,mdPressureGPa:Le?.pressureGPa??null},provenance:{status:U||Le||Q?`hybrid-empirical-with-gpu-stages`:`reduced-estimate`,empiricalModelComponent:!0,gpuStagesExecuted:{molecularRhf:!!U,opticalSpectrum:!!Q,molecularDynamics:!!Le},scientificValidation:!1,extrapolationPolicy:`fail-closed`,reactionContext:g}}),ot=ne(_,{crystalStructure:W,latticeConstantA:$.latticeConstantA,cellsPerSide:2,paulingIonicity:B});return Object.freeze({schema:T,bundle:at,visualData:Object.freeze({molQm:U,optics:Q,mdTelemetry:Le,mdConfig:$,multiSpeciesCrystal:ot})})}function ie(e,t){let n,r;try{n=o(e),r=o(t)}catch{return null}if(n.elements.length!==1||r.elements.length!==1)return null;let i=n.elements[0].Z===1?{f:e,d:n}:r.elements[0].Z===1?{f:t,d:r}:null,a=n.elements[0].Z===8?{f:e,d:n}:r.elements[0].Z===8?{f:t,d:r}:null;if(!i||!a)return null;let s=i.d.sites[0],c=s.A===2?`D`:s.A===3?`T`:`H`,l=i.d.elements[0].count,u=a.d.elements[0].count,d=`${c}2O`,f=l===1&&u===1?1:2,p=2*f/l,m=f/u,h=(e,t)=>e===1?t:`${e} ${t}`;return Object.freeze({familyId:`hydrogen-oxygen-synthesis`,familyLabel:`hydrogen + oxygen -> water synthesis`,equation:`${h(p,i.f)} + ${h(m,a.f)} -> ${h(f,d)}`,reactants:[{coefficient:p,formula:i.f,atomCounts:{1:l}},{coefficient:m,formula:a.f,atomCounts:{8:u}}],products:[{coefficient:f,formula:d,atomCounts:{1:2,8:1}}],productFormula:d,atomBalance:{balanced:!0,reactants:{1:2*f,8:f},products:{1:2*f,8:f}},energetics:{model:`provisional-hydrogen-oxygen-combustion-v0`,provisional:!0,reactionEnthalpyJPerBalancedEquation:-241800*f},sedenionScope:{reactiveClass:`reactive`},scientificValidation:!1})}async function ae(e,t,n={}){let r=Array.isArray(t)?t:[t],a=[];for(let e=0;e<r.length;e+=1)for(let t=e+1;t<r.length;t+=1){let o=i(r[e],r[t],n.discoveryOptions||{});if(Array.isArray(o?.candidates)&&o.candidates.length>0)a.push(...o.candidates);else{let n=ie(r[e],r[t]);n&&a.push(n)}}let o=[],s=new Set;for(let e of a)for(let t of e.products||[]){let e=String(t.formula||t.material||``).trim();e&&!s.has(e)&&(s.add(e),o.push(e))}let c=[];for(let t of o){let i=await re(e,t,{runLiveMd:n.runLiveMd!==!1,mdSteps:n.mdSteps??10,mdCellsPerSide:n.mdCellsPerSide??2,reactionContext:{source:`discoverAndDeriveReactionProductsWebGpu`,reactants:r}});c.push(i)}return Object.freeze({schema:`ulg.reaction-feedback-pipeline-webgpu.v1`,reactants:Object.freeze([...r]),candidateCount:a.length,candidates:Object.freeze(a),productFormulas:Object.freeze(o),derivedProducts:Object.freeze(c)})}export{m as a,S as c,ae as i,x as l,ne as n,p as o,re as r,w as s,I as t,C as u};