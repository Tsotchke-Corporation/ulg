import{Ja as e,Ua as t}from"./src-CRkCE8TS.js";import{Dt as n,Et as r,H as i,J as a,Nt as o,St as s,kt as c,q as l}from"./lawAdapterContract-BD2LSImo.js";import{_ as u,m as d}from"./webgpuComputeLayout-40Q0HyHX.js";import{A as f,B as p,Bt as m,Et as h,L as g,P as _,Q as v,S as y,T as b,Tt as x,U as S,V as C,Y as w,_ as ee,b as T,bt as E,d as D,gt as O,h as k,ht as A,j,m as te,o as ne,tt as M,v as N,vt as P,wt as F,x as re,y as ie,yt as I}from"./materialDynamicsBank-DLKCAJ9c.js";var ae=`ulg.gpumath.molecular-dynamics-webgpu.v1`,oe=Object.freeze({LENNARD_JONES:0,MORSE_EAM:1,STILLINGER_WEBER:2}),L=Object.freeze({EQUILIBRIUM:0,STRAIN:1,ACOUSTIC:2,SHEAR_NEMD:3,THERMAL_NEMD:4,SURFACE_SLAB:5}),R=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),z=10.1805057,se=8617333262e-14,ce=128,le=131072,ue=`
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
    let vx_stream_local = v_wall * clamp((fy - 0.5) / 0.32, -1.0, 1.0);
    if (fy < 0.18) {
      v_new.x = mix(v_new.x, -v_wall, 0.25);
    } else if (fy > 0.82) {
      v_new.x = mix(v_new.x, v_wall, 0.25);
    }
    if (therm_on) {
      // Canonical Evans-Morriss (1986) Profile-Unbiased Thermostat (PUT): thermostat all 3 peculiar
      // velocity components so viscous shear heating never runaway-boils the slab!
      v_new.x = vx_stream_local + (v_new.x - vx_stream_local) * params.ctrl.y;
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
    // In Couette shear NEMD (exp_mode == 3), temperature is strictly thermal peculiar kinetic energy
    // (subtracting macroscopic shear streaming profile u_x(y)) — never inflate T with wall drift speed!
    let fy_t = p3.y / max(1.0e-5, box_l.y);
    let vx_stream = select(0.0, params.ctrl.w * clamp((fy_t - 0.5) / 0.32, -1.0, 1.0), exp_mode == 3u);
    let v_pec = vec3<f32>(v_new.x - vx_stream, v_new.y, v_new.z);
    let ekin = 0.5 * m * dot(v_pec, v_pec);
    let kin_v = m * (v_pec * v_pec);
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
`;function de(e,{positions:t,velocities:n,boxLengthsA:r,potentialModel:i=oe.LENNARD_JONES,epsilonEv:a=.0103,sigmaOrR0A:o=3.405,alphaOrLambda:s=1.5,rcutA:c=8.5,eamAEv:l=0,eamBeta:f=1.2,swGamma:p=1.2,dtFs:m=2,targetTemperatureK:h=0,thermostatCouplingFs:g=0,rNearestNeighborA:_=null,idealCoordination:v=null,meltingPointK:y=null,bulkModulusGPa:b=null,cohesiveEnergyEv:x=null,crystalStructure:S=null,gravityEnabled:C=!1,gravityAccelInternal:w=null}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createMolecularDynamicsSessionWebGpu requires a live WebGPU GPUDevice`);let ee=t instanceof Float32Array?t:Float32Array.from(t),T=n instanceof Float32Array?n:Float32Array.from(n),E=Math.floor(ee.length/4);if(!(E>=2&&T.length===E*4))throw RangeError(`Invalid MD buffers: atomCount=${E}, velFloats=${T.length}`);let D=Number(e.limits?.maxStorageBufferBindingSize)||128*1024*1024;if(E*32>D)throw RangeError(`MD init_state (${E*32} B) exceeds device maxStorageBufferBindingSize (${D} B)`);let O=Array.isArray(r)?[Number(r[0]),Number(r[1]),Number(r[2])]:[Number(r),Number(r),Number(r)],k=String(S||``).toLowerCase(),A=Number.isFinite(Number(_))&&Number(_)>.8?Number(_):i===oe.LENNARD_JONES?Number(o)*2**(1/6):Number(o),j=Number.isFinite(Number(v))&&Number(v)>=4?Number(v):k===`bcc`||k.startsWith(`cscl`)?14:k===`diamond`||k.startsWith(`zincblende`)||k.startsWith(`cristobalite`)?4:12,te=Number.isFinite(Number(y))&&Number(y)>1?Number(y):Math.max(50,Number(h)||600),ne=Number.isFinite(Number(b))&&Number(b)>.2?Number(b):Math.max(2,Math.min(350,Number(a)*160.22/Math.max(4,A**3)*28)),M=Math.max(1,Number(T[3])||28),N=Number.isFinite(Number(x))&&Number(x)>.01?Number(x):Math.max(.04,Number(a)*6+Number(l)*1.6),P=E<=2e3?1e4:Math.max(10,Math.floor(2e7/E)),F=E<=2e3?1e4:Math.max(2,Math.floor(2e6/E)),re=E<=2e3?1e5:Math.max(10,Math.floor(2e7/E)),ie=E<=8e3?100:10,I=E<=4096?1:Math.max(2,Math.floor(E/4096)),de=Math.ceil(E/I),B=[d(0,`uniform`),d(1,`storage`),d(2,`storage`),d(3,`storage`),d(4,`storage`),d(5,`read-only-storage`),d(6,`storage`),d(7,`storage`)],V=t=>u(e,{cacheKey:`ulg-gpumath-md-${t}.v6`,label:`ulg-gpumath-md-${t}`,code:ue,entryPoint:t,bindings:B}),H=V(`reset_telemetry`),U=V(`clear_cell_list`),W=V(`build_cell_list`),G=V(`apply_affine_strain`),fe=V(`inject_acoustic_pulse`),pe=V(`vv_half_kick_drift`),me=V(`compute_eam_density`),he=V(`compute_forces`),ge=V(`vv_second_kick_reduce`),K=E*16,_e=(t,n,r)=>{let i=e.createBuffer({label:t,size:Math.max(16,n?n.byteLength:K),usage:r});return n&&e.queue.writeBuffer(i,0,n),i},ve=e.createBuffer({label:`ulg-md-params`,size:176,usage:R.UNIFORM|R.COPY_DST}),ye=_e(`ulg-md-pos`,ee,R.STORAGE|R.COPY_DST|R.COPY_SRC),be=_e(`ulg-md-vel`,T,R.STORAGE|R.COPY_DST|R.COPY_SRC),xe=_e(`ulg-md-force`,new Float32Array(E*4),R.STORAGE|R.COPY_DST|R.COPY_SRC),Se=_e(`ulg-md-unwrapped`,ee,R.STORAGE|R.COPY_DST|R.COPY_SRC),Ce=new Float32Array(E*8);Ce.set(ee,0),Ce.set(T,E*4);let we=_e(`ulg-md-init-state`,Ce,R.STORAGE|R.COPY_DST),Te=e.createBuffer({label:`ulg-md-telemetry`,size:ce*4,usage:R.STORAGE|R.COPY_SRC}),Ee=e.createBuffer({label:`ulg-md-telemetry-read`,size:ce*4,usage:R.MAP_READ|R.COPY_DST}),De=Math.min(D,(le+E+64)*4),Oe=Math.max(1,Math.min(le,Math.floor(De/4)-E-16)),ke=e.createBuffer({label:`ulg-md-linked-cell-grid`,size:Math.max(64,(Oe+E+16)*4),usage:R.STORAGE}),q=e.createBindGroup({layout:he.bindGroupLayout,entries:[ve,ye,be,xe,Se,we,Te,ke].map((e,t)=>({binding:t,resource:{buffer:e}}))}),Ae=Number(m)/z,J=[...O],je=Math.max(1,Number(h)||300),Me=je*1.25,Ne=Math.max(1,je*.75),Pe=0,Fe=0,Y=!1,X=L.EQUILIBRIUM,Z=0,Ie=0,Q=0,Le=0,Re=0,ze=!!C,Be=Number.isFinite(Number(w))&&Number(w)>0?Number(w):null,Ve=1,He=0,Ue=null,We=!1,Ge=()=>{if(!ze)return 0;if(Be!=null)return Be*Ve;let e=2*N/Math.max(1,M*Math.max(12,O[1])),t=.14*N/Math.max(1,M*Math.max(1.5,A));return Math.max(15e-6,Math.min(t,e))*Ve},Ke=()=>{let e=Math.max(.5,Number(c)),t=Math.max(1,Math.floor(O[0]/e)),n=Math.max(1,Math.floor(O[1]/e)),r=Math.max(1,Math.floor(O[2]/e));if(t*n*r>Oe){let e=Math.cbrt(Oe/(t*n*r));for(t=Math.max(1,Math.floor(t*e)),n=Math.max(1,Math.floor(n*e)),r=Math.max(1,Math.floor(r*e));t*n*r>Oe;)if(t>=n&&t>=r&&t>1)--t;else if(n>=r&&n>1)--n;else if(r>1)--r;else break}let i=t*n*r,a=+(E>=128&&i>=8);return{nx:t,ny:n,nz:r,totalCells:i,useCellList:a,nextBase:a?i:0}},$=({collectTelemetry:t=!1,scaleVel:n=1,useThermostat:r=!1,hotScale:u=1,coldScale:d=1,strainSx:_=1,strainSy:v=1,strainSz:y=1,shearXY:b=0,pulseAmp:x=0,pulsePol:S=0,dtScale:C=1}={})=>{let w=Math.max(.05,Math.min(1,Number(C)||1)),ee=Number(m)*w,T=Ae*w,D=Ke(),k=r?Math.max(.45,.28*A/Math.max(.02,T)):0,ne=Ge(),N=ze&&ne>0,ae=Math.min(.85*A,.14*O[1]),oe=N?.025*M/Math.max(4e-4,T*T):0,L=new ArrayBuffer(176),R=!!r|(N?2:0)|(X&15)<<8;return new Uint32Array(L,0,4).set([E,i,I,R]),new Float32Array(L,16,4).set([O[0],O[1],O[2],T]),new Float32Array(L,32,4).set([a,o,s,c]),new Float32Array(L,48,4).set([l,f,p,h]),new Float32Array(L,64,4).set([g>0?ee/g:0,n,+!!t,Z]),new Float32Array(L,80,4).set([u,d,_,v]),new Float32Array(L,96,4).set([y,b,x,S]),new Uint32Array(L,112,4).set([D.nx,D.ny,D.nz,D.nextBase]),new Float32Array(L,128,4).set([A,j,te,k]),new Float32Array(L,144,4).set([P,F,re,ie]),new Float32Array(L,160,4).set([ne,N?He:0,ae,oe]),e.queue.writeBuffer(ve,0,L),D},qe=Math.ceil(E/64);function Je(e,t){t.nextBase>0&&(e.setPipeline(U.pipeline),e.dispatchWorkgroups(Math.max(1,Math.ceil(t.totalCells/64))),e.setPipeline(W.pipeline),e.dispatchWorkgroups(qe)),i===oe.MORSE_EAM&&(e.setPipeline(me.pipeline),e.dispatchWorkgroups(qe)),e.setPipeline(he.pipeline),e.dispatchWorkgroups(qe)}function Ye(e,{shearWallVel:t=0,thermalDeltaT:n=0}={}){X=Math.max(0,Math.min(5,Math.trunc(Number(e)||0))),Z=Number(t)||0,Ie=Number(n)||0}function Xe(e,{accelInternal:t=null,strength:n=null}={}){let r=!!e;return t!==void 0&&(Be=t!=null&&Number.isFinite(Number(t))&&Number(t)>0?Number(t):null),n!=null&&Number.isFinite(Number(n))&&Number(n)>0&&(Ve=Math.max(.1,Math.min(5,Number(n)))),r!==ze&&(ze=r,He=0,Y=!1),Ze()}function Ze(){let e=Ge(),t=e*(1e6/(z*z));return{enabled:ze,strength:Ve,accelInternal:e,accelAPerPs2:t}}function Qe({strainX:t=0,strainY:n=0,strainZ:r=0,shearXY:i=0}={}){if(We)return;let a=Math.max(.82,Math.min(1.22,1+Number(t||0))),o=Math.max(.82,Math.min(1.22,1+Number(n||0))),s=Math.max(.82,Math.min(1.22,1+Number(r||0))),c=Math.max(-.22,Math.min(.22,Number(i||0))),l=Math.max(J[0]*.78,Math.min(J[0]*2.35,O[0]*a)),u=Math.max(J[1]*.78,Math.min(J[1]*2.35,O[1]*o)),d=Math.max(J[2]*.78,Math.min(J[2]*2.35,O[2]*s)),f=l/Math.max(1e-6,O[0]),p=u/Math.max(1e-6,O[1]),m=d/Math.max(1e-6,O[2]);O[0]=l,O[1]=u,O[2]=d,Q=(O[0]-J[0])/Math.max(1e-6,J[0]),Le=(O[1]-J[1])/Math.max(1e-6,J[1]),Re+=c,$({strainSx:f,strainSy:p,strainSz:m,shearXY:c});let h=e.createCommandEncoder({label:`ulg-md-apply-strain`}),g=h.beginComputePass();g.setBindGroup(0,q),g.setPipeline(G.pipeline),g.dispatchWorkgroups(qe),g.end(),e.queue.submit([h.finish()]),Y=!1}function $e({polarization:t=`longitudinal`,amplitude:n=.36}={}){if(We)return;let r=+(t===`transverse`);$({pulseAmp:Number(n)||.36,pulsePol:r});let i=e.createCommandEncoder({label:`ulg-md-inject-acoustic`}),a=i.beginComputePass();a.setBindGroup(0,q),a.setPipeline(fe.pipeline),a.dispatchWorkgroups(qe),a.end(),e.queue.submit([i.finish()])}function et(){if(We)return;let t=e.createCommandEncoder({label:`ulg-md-reset-vacf`});t.copyBufferToBuffer(be,0,we,K,K),e.queue.submit([t.finish()])}function tt(){if(We)return;let t=e.createCommandEncoder({label:`ulg-md-reset-msd`});t.copyBufferToBuffer(Se,0,we,0,K),t.copyBufferToBuffer(be,0,we,K,K),e.queue.submit([t.finish()])}async function nt(t=10,{readTelemetry:n=!0,temperatureK:r=h,nptBarostatGPa:i=null,nonBlocking:a=!1,dtScale:o=1}={}){if(We)return null;if(n&&Ue){if(a)return null;try{await Ue}catch{}if(We)return null}let s=Math.max(1,Math.trunc(Number(t))),l=Math.max(.05,Math.min(1,Number(o)||1)),u=Number(m)*l,d=Number(r)>0&&Number(g)>0,f=1;if(d&&je>0){let e=Math.max(1,Number(r)),t=Math.max(u,Number(g)),n=Math.exp(-(s*u)/t),i=e+(je-e)*n;f=Math.max(.15,Math.min(6,i/Math.max(.5,je)))**(.5/s)}let p=Math.max(5,Number(r)||300),_=Math.max(10,Math.min(p*.65,Ie||p*.35)),v=p+_,y=Math.max(5,p-_),b=Math.max(1,Math.min(s,14)),x=Math.max(.5,Math.min(2.8,v/Math.max(10,Me))),S=Math.max(.3,Math.min(1.6,y/Math.max(10,Ne))),C=Math.max(.96,Math.min(1.018,x**(.5/b))),w=Math.max(.955,Math.min(1.015,S**(.5/b)));if(!Y||s>1){let t=e.createCommandEncoder({label:`ulg-md-batch-${s}`});if(!Y){let e=$({collectTelemetry:!1,scaleVel:1,useThermostat:!1,hotScale:1,coldScale:1,dtScale:l}),n=t.beginComputePass({label:`ulg-md-init-forces`});n.setBindGroup(0,q),Je(n,e),n.end(),Y=!0}if(s>1){let e=$({collectTelemetry:!1,scaleVel:f,useThermostat:d,hotScale:C,coldScale:w,dtScale:l}),n=t.beginComputePass({label:`ulg-md-steps-loop`});n.setBindGroup(0,q);for(let t=0;t<s-1;t+=1)n.setPipeline(pe.pipeline),n.dispatchWorkgroups(qe),Je(n,e),n.setPipeline(ge.pipeline),n.dispatchWorkgroups(qe);n.end()}e.queue.submit([t.finish()])}let ee=e.createCommandEncoder({label:`ulg-md-final-step`}),T=$({collectTelemetry:n,scaleVel:f,useThermostat:d,hotScale:C,coldScale:w,dtScale:l}),D=ee.beginComputePass({label:`ulg-md-final-pass`});if(D.setBindGroup(0,q),n&&(D.setPipeline(H.pipeline),D.dispatchWorkgroups(2)),D.setPipeline(pe.pipeline),D.dispatchWorkgroups(qe),Je(D,T),D.setPipeline(ge.pipeline),D.dispatchWorkgroups(qe),D.end(),n&&ee.copyBufferToBuffer(Te,0,Ee,0,ce*4),e.queue.submit([ee.finish()]),Pe+=s,Fe+=s*u,!n)return null;let k=(async()=>{if(await Ee.mapAsync(R.MAP_READ),We){try{Ee.unmap()}catch{}return null}let e=new Int32Array(Ee.getMappedRange().slice(0,ce*4));Ee.unmap();let t=e[0]/P,n=e[1]/P,r=t+n,a=e[2]/P,o=e[3]/(F*E),s=[e[4]/P,e[5]/P,e[6]/P],l=O[0]*O[1]*O[2],d=Math.max(1,3*E-3),f=E*M,p=s[1]/Math.max(1e-6,f),m=ze?.5*(s[0]*s[0]+s[1]*s[1]+s[2]*s[2])/Math.max(1e-6,f):0,h=2*Math.max(1e-9,t-m)/(d*se);je=Number.isFinite(h)&&h>0?h:je,He=ze&&Number.isFinite(p)?p:0;let g=160.2176634,_=(2*t+a)/(3*l)*g,v=[e[7]/P/l*g,e[8]/P/l*g,e[9]/P/l*g],y=[(e[13]/P+e[10]/P)/l*g,(e[14]/P+e[11]/P)/l*g,(e[15]/P+e[12]/P)/l*g],b=Math.max(0,.5*O[2]*(.5*(y[0]+y[1])-y[2])*.1),x=e[81]/re,S=x>1e-6?Math.max(-1.2,Math.min(1.2,e[80]/re/x)):0,C=e[82]/re,w=e[83]/re,ee=e[116]/(ie*E),D=Math.max(0,e[117]),k=Math.max(0,e[118]),te=Math.max(0,e[119]),N=e[120]/(ie*E),I=Ze(),oe=D/E,z=k/E,le=te/E,ue=Math.sqrt(Math.max(0,o))/Math.max(1.2,A),B=`solid`;le>=.45?B=`vapor`:le>=.18&&z+oe>=.25?B=`boiling`:(z>=oe||ue>=.28)&&(B=`liquid`);let V=new Float32Array(8),H=new Float32Array(8),U=new Float32Array(8),W=new Float32Array(8);for(let t=0;t<8;t+=1){let n=84+t*4,r=Math.max(0,e[n]);V[t]=r,r>0&&(H[t]=2*(e[n+1]/P)/(3*r*se),U[t]=e[n+2]/P/r,W[t]=e[n+3]/P/r)}if(X===L.THERMAL_NEMD){let e=(H[0]+H[1])*.5,t=(H[4]+H[5])*.5;e>1&&(Me=e),t>1&&(Ne=t)}let G=null;if(X===L.SHEAR_NEMD&&Z>1e-4){let e=Math.max(10,Math.abs(U[6]-U[1])*9822.7||2*Z*9822.7)/Math.max(1e-10,O[1]*.65*1e-10),t=Math.abs(v[0])*1e9;e>1&&t>0&&(G=t/e)}let fe=null;if(X===L.THERMAL_NEMD){let e=Math.max(1,Math.abs(H[0]-H[4])),t=Math.max(1e-10,.5*O[0]*1e-10),n=Math.max(1e-20,O[1]*O[2]*1e-20),r=.5*(Math.abs(C)+Math.abs(w))*1602176634e-28/(2*n*Math.max(1e-16,u*1e-15));r>0&&(fe=r/(e/t))}if(i!=null&&Number.isFinite(Number(i))){let e=Number(i),t=Math.max(5e-4,Math.min(.012,.065/Math.max(2,ne)));if(X===L.STRAIN){let n=Math.max(.99,Math.min(1.01,1+t*(y[1]-e))),r=Math.max(.99,Math.min(1.01,1+t*(y[2]-e)));(Math.abs(n-1)>1e-5||Math.abs(r-1)>1e-5)&&Qe({strainY:n-1,strainZ:r-1})}else{let n=Math.max(.985,Math.min(1.018,1+t*(_-e)));Math.abs(n-1)>1e-5&&Qe({strainX:n-1,strainY:n-1,strainZ:n-1})}}let pe=new Float32Array(64),me=c/64,he=E/l;for(let t=0;t<64;t+=1){let n=(t+.5)*me,r=4*Math.PI*n*n*me,i=Math.max(1e-9,de*he*r);pe[t]=e[16+t]/i}let ge=l/Math.max(1e-6,J[0]*J[1]*J[2]),K=Math.abs(Q)>.005?Math.max(-.2,Math.min(.49,-Le/Q)):null;return Object.freeze({schema:ae,backend:`webgpu`,usedCellList:T.nextBase>0,cellDims:Object.freeze([T.nx,T.ny,T.nz]),experimentMode:X,totalSteps:Pe,timeFs:Fe,atomCount:E,boxLengthsA:Object.freeze([...O]),initBoxLengthsA:Object.freeze([...J]),volumeRatio:ge,strainX:Q,strainY:Le,shearXY:Re,poissonMeasured:K,kineticEnergyEv:t,potentialEnergyEv:n,totalEnergyEv:r,temperatureK:h,pressureGPa:_,diagPressureGPa:Object.freeze(y),msdA2:o,lindemannRatio:ue,meanCoordination:ee,idealCoordination:j,solidFraction:oe,liquidFraction:z,vaporFraction:le,emergentPhase:B,gravityEnabled:I.enabled,gravityAccelInternal:I.accelInternal,gravityAccelAPerPs2:I.accelAPerPs2,meanYFrac:N,vacf:S,momentum:s,stressOffDiagGPa:v,surfaceTensionNPerM:b,nemdViscosityPaS:G,nemdThermalCondWPerMK:fe,slabTempK:H,slabVx:U,slabVy:W,rdf:pe})})();Ue=k;try{return await k}finally{Ue===k&&(Ue=null)}}async function rt(){let t=e.createBuffer({size:K,usage:R.MAP_READ|R.COPY_DST}),n=e.createBuffer({size:K,usage:R.MAP_READ|R.COPY_DST}),r=e.createCommandEncoder({label:`ulg-md-read-pos-vel`});r.copyBufferToBuffer(ye,0,t,0,K),r.copyBufferToBuffer(be,0,n,0,K),e.queue.submit([r.finish()]);try{await Promise.all([t.mapAsync(R.MAP_READ),n.mapAsync(R.MAP_READ)]);let e=new Float32Array(t.getMappedRange().slice(0,K)),r=new Float32Array(n.getMappedRange().slice(0,K));return t.unmap(),n.unmap(),{positions:e,velocities:r}}finally{t.destroy(),n.destroy()}}return Object.freeze({schema:ae,atomCount:E,rNearestNeighborA:A,idealCoordination:j,get boxLengthsA(){return[...O]},get initBoxLengthsA(){return[...J]},positionsBuffer:ye,velocitiesBuffer:be,forcesBuffer:xe,setExperimentMode:Ye,setGravity:Xe,getGravity:Ze,applyStrain:Qe,injectAcousticPulse:$e,resetVacfOrigin:et,resetMsdOrigin:tt,stepBatch:nt,readPositionsAndVelocities:rt,destroy(){We=!0;for(let e of[ve,ye,be,xe,Se,we,Te,Ee,ke])try{e.destroy()}catch{}}})}function B(e,t=8,n=32){let r=Array.isArray(e)?e.length:0,i=new Float32Array(n),a=new Float32Array(n);if(r<4)return{freqsThz:i,vdos:a,peakThz:0,effectiveDebyeK:0};let o=Math.min(24,500/Math.max(1,t)),s=1e-6,c=0;for(let l=0;l<n;l+=1){let u=(l+.5)/n*o;i[l]=u;let d=2*Math.PI*u*.001,f=0;for(let n=0;n<r;n+=1){let i=.5*(1+Math.cos(Math.PI*n/Math.max(1,r-1)));f+=e[n]*i*Math.cos(d*n*t)}let p=Math.max(0,f);a[l]=p,p>s&&(s=p,c=l)}for(let e=0;e<n;e+=1)a[e]/=s;let l=i[c];return{freqsThz:i,vdos:a,peakThz:l,effectiveDebyeK:l*47.99243*1.25}}function V(e){return!e||typeof e.registerModule!=`function`?null:{mechMod:e.registerModule({method:{model:`md-mechanical-probe`,version:`1`},kernel:{sourceModule:`src/runtime/gpuMath/molecularDynamicsWebGpu.js`,entryPoint:`apply_affine_strain`,workgroupSize:64,wgsl:ue},parameterSchema:{strainX:{type:`number`,min:-.18,max:.18},shearXY:{type:`number`,min:-.18,max:.18},steps:{type:`number`,min:1,max:512}},stateLayout:{tensorId:`md_crystal_stress_strain`,dtype:`f32`,components:4},stepCapsule:async(e,t)=>{let n=t?.device;if(!n)throw Error(`md-mechanical-probe@1 requires a WebGPU device`);let r=e?.parameters||{},i=de(n,{...me(r.crystal||{crystalStructure:`fcc`,cellsPerSide:2,latticeConstantA:4.05,massU:27,temperatureK:100}),...r.potential||{}});try{i.setExperimentMode(L.STRAIN);let e=await i.stepBatch(6,{readTelemetry:!0,temperatureK:r.temperatureK??100});return i.applyStrain({strainX:r.strainX??-.02,shearXY:r.shearXY??0}),{status:`ok`,baseline:e,strained:await i.stepBatch(r.steps??12,{readTelemetry:!0,temperatureK:r.temperatureK??100})}}finally{i.destroy()}}}),nemdMod:e.registerModule({method:{model:`md-nemd-transport`,version:`1`},kernel:{sourceModule:`src/runtime/gpuMath/molecularDynamicsWebGpu.js`,entryPoint:`vv_second_kick_reduce`,workgroupSize:64,wgsl:ue},parameterSchema:{mode:{type:`number`,min:0,max:5},steps:{type:`number`,min:1,max:512}},stateLayout:{tensorId:`md_nemd_slab_transport`,dtype:`f32`,components:4},stepCapsule:async(e,t)=>{let n=t?.device;if(!n)throw Error(`md-nemd-transport@1 requires a WebGPU device`);let r=e?.parameters||{},i=de(n,{...me(r.crystal||{crystalStructure:`fcc`,cellsPerSide:2,latticeConstantA:4.05,massU:27,temperatureK:300}),...r.potential||{}});try{return i.setExperimentMode(r.mode??L.THERMAL_NEMD,{shearWallVel:r.shearWallVel??.12,thermalDeltaT:r.thermalDeltaT??120}),{status:`ok`,telemetry:await i.stepBatch(r.steps??20,{readTelemetry:!0,temperatureK:r.temperatureK??300})}}finally{i.destroy()}}})}}function H(e){let t=Math.max(1e-9,e[0]*e[1]*e[2]),n=1/Math.cbrt(t);return[e[0]*n,e[1]*n,e[2]*n]}function U(e,t){let n=1/0,r=t[0],i=t[1],a=t[2];for(let t=0;t<e.length;t+=1){let o=e[t];for(let s=t;s<e.length;s+=1){let c=e[s];for(let e=-1;e<=1;e+=1)for(let l=-1;l<=1;l+=1)for(let u=-1;u<=1;u+=1){if(t===s&&e===0&&l===0&&u===0)continue;let d=(c[0]+e-o[0])*r,f=(c[1]+l-o[1])*i,p=(c[2]+u-o[2])*a,m=Math.hypot(d,f,p);m>1e-6&&m<n&&(n=m)}}}return Number.isFinite(n)?n:1/Math.SQRT2}function W(e=`fcc`){let t=String(e||`fcc`).trim(),n=t.toLowerCase(),r=P()?.getStructure?.(t)||null;if(r&&Array.isArray(r.basisFractional)&&r.basisFractional.length>0&&n!==`fcc`&&n!==`bcc`&&n!==`hcp`&&n!==`diamond`&&n!==`fcc-a1`&&n!==`bcc-a2`&&n!==`hcp-a3`&&n!==`diamond-a4`){let e=Math.max(.45,Math.min(3.5,Number(r.cOverA)||1)),t=r.crystalSystem===`hexagonal`||r.crystalSystem===`trigonal`,n=[],i=e=>(e%1+1)%1;if(t){let t=new Set,a=(e,r,a)=>{let o=i(e),s=i(r),c=i(a),l=`${Math.round(o*1e3)}:${Math.round(s*1e3)}:${Math.round(c*1e3)}`;t.has(l)||(t.add(l),n.push([o,s,c]))};for(let e of r.basisFractional){let t=Number(e[0])||0,n=Number(e[1])||0,r=Number(e[2])||0;a(t-.5*n,.5*n,r),a(t-.5*n+.5,.5*n+.5,r)}let o=H([1,Math.SQRT3||Math.sqrt(3),e]),s=U(n,o);if(n.length>0&&Number.isFinite(s)&&s>.08)return{basis:n,basisCount:n.length,cellScale:o,rNnPerA:s,idealCoordination:Math.max(2,Math.trunc(Number(r.coordinationNumber)||6)+Math.max(0,Math.trunc(Number(r.secondShellCoord)||0))),ice9StructureId:r.id}}else{for(let e of r.basisFractional)n.push([i(Number(e[0])||0),i(Number(e[1])||0),i(Number(e[2])||0)]);let t=H([1,1,e]),a=U(n,t);if(n.length>0&&Number.isFinite(a)&&a>.08)return{basis:n,basisCount:n.length,cellScale:t,rNnPerA:a,idealCoordination:Math.max(2,Math.trunc(Number(r.coordinationNumber)||6)+Math.max(0,Math.trunc(Number(r.secondShellCoord)||0))),ice9StructureId:r.id}}}if(n===`bcc`||n===`bcc-a2`||n.startsWith(`cscl`)||n===`ice-vii`)return{basis:[[0,0,0],[.5,.5,.5]],basisCount:2,cellScale:[1,1,1],rNnPerA:Math.sqrt(3)/2,idealCoordination:14};if(n===`diamond`||n===`diamond-a4`||n===`lonsdaleite-2h`||n.startsWith(`zincblende`)||n.startsWith(`cristobalite`)||n===`ice-ih`||n===`ice-ic`||n===`ice-ix`||n===`alpha-quartz`)return{basis:[[0,0,0],[.5,.5,0],[.5,0,.5],[0,.5,.5],[.25,.25,.25],[.75,.75,.25],[.75,.25,.75],[.25,.75,.75]],basisCount:8,cellScale:[1,1,1],rNnPerA:Math.sqrt(3)/4,idealCoordination:4};if(n===`graphite-a9`||n===`hexagonal-bk`){let e=[[0,0,0],[.5,.1667,0],[.5,.5,0],[0,.6667,0],[0,.1667,.5],[.5,.3333,.5],[.5,.6667,.5],[0,.8333,.5]],t=H([.78,1.35,1.48]);return{basis:e,basisCount:8,cellScale:t,rNnPerA:U(e,t),idealCoordination:3}}if(n===`amorphous-coal`||n===`fused-silica`){let e=[[.06,.11,.08],[.54,.42,.12],[.46,.09,.57],[.09,.58,.49],[.28,.29,.31],[.79,.71,.27],[.73,.24,.78],[.22,.78,.74]],t=[1,1,1];return{basis:e,basisCount:8,cellScale:t,rNnPerA:U(e,t),idealCoordination:3}}if(n===`rhombohedral-a7-hopper`){let e=[[0,0,0],[.5,.5,.06],[.5,0,.47],[0,.5,.53]],t=H([1,1,1.18]);return{basis:e,basisCount:4,cellScale:t,rNnPerA:U(e,t),idealCoordination:6}}if(n===`bct-a5`){let e=[[0,0,0],[.5,.5,.5],[0,.5,.25],[.5,0,.75]],t=H([1,1,.546]);return{basis:e,basisCount:4,cellScale:t,rNnPerA:U(e,t),idealCoordination:6}}return n===`hcp`||n===`hcp-a3`?{basis:[[0,0,0],[.5,.5,0],[0,1/3,.5],[.5,5/6,.5]],basisCount:4,cellScale:[1/Math.SQRT2,Math.sqrt(3)/Math.SQRT2,Math.sqrt(8/3)/Math.SQRT2],rNnPerA:1/Math.SQRT2,idealCoordination:12}:{basis:[[0,0,0],[.5,.5,0],[.5,0,.5],[0,.5,.5]],basisCount:4,cellScale:[1,1,1],rNnPerA:1/Math.SQRT2,idealCoordination:12}}function G(e=`fcc`){return W(e).basisCount}function fe(e=`fcc`,t=2,n=1.25){let r=W(e),i=Math.max(2,Math.trunc(Number(t)||2)),a=Math.max(1.15,Number(n)||1.25)/.48;return r.cellScale.map(e=>Math.max(i,Math.ceil(a*r.rNnPerA/Math.max(.25,e))))}function pe({crystalStructure:e=`fcc`,latticeConstantA:t=4.05,targetVolumePerSiteA3:n=null}={}){let r=W(e),i=Number(n),a=Number.isFinite(i)&&i>0?Math.max(2,Math.cbrt(r.basisCount*i)):Math.max(2,Number(t)||4.05);return{basisCount:r.basisCount,cellScale:r.cellScale,latticeConstantA:a,rNearestNeighborA:a*r.rNnPerA,idealCoordination:r.idealCoordination}}function me({crystalStructure:e=`fcc`,cellsPerSide:t=3,cellsVec:n=null,vacuumZFactor:r=1,chamberScale:i=1,vacancyFraction:a=0,latticeConstantA:o=4.05,targetVolumePerSiteA3:s=null,massU:c=26.982,temperatureK:l=300,seed:u=1337}={}){let d=Math.max(2,Math.trunc(t)),f=Array.isArray(n)?Math.max(2,Math.trunc(n[0])):d,p=Array.isArray(n)?Math.max(2,Math.trunc(n[1])):d,m=Array.isArray(n)?Math.max(2,Math.trunc(n[2])):d,h=Math.max(1,Number(r)||1),g=Math.max(1,Math.min(3,Number(i)||1)),_=Math.max(0,Math.min(.08,Number(a)||0)),v=String(e||`fcc`).toLowerCase(),y=W(v),b=Number(s),x=Number.isFinite(b)&&b>0?Math.max(2,Math.cbrt(y.basisCount*b)):Number(o),S=y.basis,C=y.cellScale,w=x*y.rNnPerA,ee=y.idealCoordination,T=u>>>0,E=()=>(T=Math.imul(1664525,T)+1013904223>>>0,(T+.5)/4294967296),D=()=>Math.sqrt(-2*Math.log(E()))*Math.cos(2*Math.PI*E()),O=S.length,k=O*f*p*m,A=null,j=0;if(_>0&&k>=64){j=Math.max(1,Math.min(Math.floor(k*.05),Math.round(k*_)));let e=Math.max(3,Math.floor(k/(j+1)));A=new Set;for(let t=1;t<=j;t+=1)A.add((t*e+Math.floor(e*.5))%k);j=A.size}let te=k-j,ne=new Float32Array(te*4),M=new Float32Array(te*4),N=x*C[0],P=x*C[1],F=x*C[2],re=f*N,ie=p*P,I=m*F,ae=re*g,oe=ie*g,L=I*h*g,R=g>1.01?.5*(ae-re):0,z=g>1.01?.5*(oe-ie):0,ce=h>1.01||g>1.01?.5*(L-I):0,le=Math.sqrt(Math.max(1e-9,se*l/Math.max(c,1e-6))),ue=0,de=0,B=0,V=0,H=0;for(let e=0;e<f;e+=1)for(let t=0;t<p;t+=1)for(let n=0;n<m;n+=1)for(let r=0;r<O;r+=1){let i=A!==null&&A.has(ue);if(ue+=1,i)continue;let a=S[r],o=de*4;ne[o+0]=(e+a[0])*N+R,ne[o+1]=(t+a[1])*P+z,ne[o+2]=(n+a[2])*F+ce,ne[o+3]=1;let s=D()*le,l=D()*le,u=D()*le;M[o+0]=s,M[o+1]=l,M[o+2]=u,M[o+3]=c,B+=s,V+=l,H+=u,de+=1}B/=te,V/=te,H/=te;let U=0;for(let e=0;e<te;e+=1){let t=e*4,n=M[t+0]-B,r=M[t+1]-V,i=M[t+2]-H;M[t+0]=n,M[t+1]=r,M[t+2]=i,U+=.5*c*(n*n+r*r+i*i)}let G=.5*(3*te-3)*se*l,fe=U>0?Math.sqrt(G/U):0;for(let e=0;e<te;e+=1){let t=e*4;M[t+0]*=fe,M[t+1]*=fe,M[t+2]*=fe}return{crystalStructure:v,atomCount:te,rNearestNeighborA:w,idealCoordination:ee,positions:ne,velocities:M,boxLengthsA:[ae,oe,L]}}var he=`ulg.compound.recursive-pipeline-webgpu.v1`,ge=`ulg-recursive-compound-feedback-webgpu.v1`,K=602214076e15,_e=8.314462618,ve=1602176634e-28,ye=1602176634e-28,be=88541878128e-22,xe=529177210903e-22;function Se(e){let t=r(e),n=t.reduce((e,t)=>Math.max(e,t.n),0);if(n===1)return!0;let i=t.find(e=>e.n===n&&e.l===1)?.occupancy??0;return i>0&&(i>=n||n===2&&i>=1||n===3&&i>=2||n>=6&&i>=5)}function Ce(e){if(!Array.isArray(e)||e.length!==2)return null;let t=[...e].sort((e,t)=>e.count-t.count);if(t[0].count!==1||t[1].count!==2)return null;let i=t[0],a=t[1],o=r(i.Z),s=o.reduce((e,t)=>Math.max(e,t.n),0),c=o.find(e=>e.n===s&&e.l===1)?.occupancy??0,l=o.find(e=>e.n===s&&e.l===0)?.occupancy??0,u=r(a.Z),d=u.reduce((e,t)=>Math.max(e,t.n),0),f=u.find(e=>e.n===d&&e.l===1)?.occupancy??0;return c===2&&l===2&&s>=3&&f===4&&n(a.Z)>n(i.Z)+.35?Object.freeze({center:i,ligand:a,maxNA:s,maxNX:d}):null}var we=Object.freeze([{id:`rocksalt-B1`,spaceGroup:`Fm-3m (225)`,madelung:1.74756,coord:6,packing:.68,stoich:`AB`},{id:`cscl-B2`,spaceGroup:`Pm-3m (221)`,madelung:1.76267,coord:8,packing:.72,stoich:`AB`},{id:`zincblende-B3`,spaceGroup:`F-43m (216)`,madelung:1.63806,coord:4,packing:.56,stoich:`AB`},{id:`fluorite-C1`,spaceGroup:`Fm-3m (225)`,madelung:2.51939,coord:8,packing:.66,stoich:`AB2`},{id:`rutile-C4`,spaceGroup:`P4_2/mnm (136)`,madelung:2.408,coord:6,packing:.62,stoich:`AB2`},{id:`corundum-D51`,spaceGroup:`R-3c (167)`,madelung:4.1719,coord:6,packing:.65,stoich:`A2B3`},{id:`cristobalite-C9`,spaceGroup:`Fd-3m (227)`,madelung:2.201,coord:4,packing:.43,stoich:`AX2-covalent`}]);function Te(e){let t=h(e).elements.map(e=>({sym:e.symbol,Z:e.Z,count:e.count}));if(t.length===0)throw RangeError(`Cannot parse formula: ${e}`);let r=[];for(let e of t)for(let t=0;t<e.count&&r.length<12;t+=1)r.push({sym:e.sym,Z:e.Z,r:c(e.Z)});if(r.length===1)return[{Z:r[0].Z,x:0,y:0,z:0}];if(r.length===2){let e=Math.max(1.4,(r[0].r+r[1].r)*.88);return[{Z:r[0].Z,x:-.5*e,y:0,z:0},{Z:r[1].Z,x:.5*e,y:0,z:0}]}let i=new Map;for(let e of r)i.set(e.Z,(i.get(e.Z)||0)+1);r.sort((e,t)=>{let r=+(e.Z===1),a=+(t.Z===1);if(r!==a)return r-a;let o=i.get(e.Z)||99,s=i.get(t.Z)||99;if(o!==s)return o-s;let c=n(e.Z),l=n(t.Z);return Math.abs(c-l)>.05?c-l:t.Z-e.Z});let a=r[0],s=r.slice(1),l=[[.8165,.5774,0],[-.8165,.5774,0],[0,-.5774,.8165],[0,-.5774,-.8165],[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1],[.577,.577,.577]],u=o(a.Z),d=s.length===2&&(u===4||u===2),f=[{Z:a.Z,x:0,y:0,z:0}];for(let e=0;e<s.length;e+=1){let t=s[e],n=Math.max(1.75,(a.r+t.r)*1.15),r=l[e%l.length];d&&(r=e===0?[1,0,0]:[-1,0,0]),f.push({Z:t.Z,x:r[0]*n,y:r[1]*n,z:r[2]*n})}return f}function Ee(e,{crystalStructure:t=null,latticeConstantA:r=5.2,cellsPerSide:i=2,paulingIonicity:a=.65}={}){let o=F(e),s=t||o.impliedStructureId||`rocksalt-B1`,l=P().getStructure(s),u=String(s||``).toLowerCase();if(l&&!u.includes(`molecular`)&&!u.includes(`alloy`))return O(o.expandedFormula,l,{latticeConstantA:r,cellsPerSide:i,paulingIonicity:a});let d=h(o.expandedFormula),f=d.elements.map(e=>({sym:e.symbol,Z:e.Z,count:e.count,en:n(e.Z),rA:Math.max(.45,Math.min(2.3,c(e.Z)*.529177))}));if(f.length===0)throw RangeError(`Cannot build crystal for formula: ${e}`);let p=[...f].sort((e,t)=>e.en-t.en||t.Z-e.Z),m=p[0],g=p[p.length-1],_=p.length,v=p.map((e,t)=>_===1?0:t===0?Number((a*(p.length===2?Math.max(1,g.count/m.count):1)).toFixed(2)):t===_-1?Number((-a*Math.max(1,m.count/g.count)).toFixed(2)):0),y,b=`Fm-3m (225)`,x=1,S=String(s||`rocksalt-B1`).toLowerCase();if(S.includes(`rocksalt`)||S.includes(`b1`))b=`Fm-3m (225)`,y=[[0,0,0,0],[.5,.5,0,0],[.5,0,.5,0],[0,.5,.5,0],[.5,0,0,1],[0,.5,0,1],[0,0,.5,1],[.5,.5,.5,1]];else if(S.includes(`cscl`)||S.includes(`b2`))b=`Pm-3m (221)`,y=[[0,0,0,0],[.5,.5,.5,1]];else if(S.includes(`zincblende`)||S.includes(`b3`))b=`F-43m (216)`,y=[[0,0,0,0],[.5,.5,0,0],[.5,0,.5,0],[0,.5,.5,0],[.25,.25,.25,1],[.75,.75,.25,1],[.75,.25,.75,1],[.25,.75,.75,1]];else if(S.includes(`fluorite`)||S.includes(`c1`))b=`Fm-3m (225)`,y=[[0,0,0,0],[.5,.5,0,0],[.5,0,.5,0],[0,.5,.5,0],[.25,.25,.25,1],[.75,.25,.25,1],[.25,.75,.25,1],[.25,.25,.75,1],[.75,.75,.25,1],[.75,.25,.75,1],[.25,.75,.75,1],[.75,.75,.75,1]];else if(S.includes(`rutile`)||S.includes(`c4`))b=`P4_2/mnm (136)`,x=.65,y=[[0,0,0,0],[.5,.5,.5,0],[.305,.305,0,1],[.695,.695,0,1],[.805,.195,.5,1],[.195,.805,.5,1]];else if(S.includes(`corundum`)||S.includes(`d51`))b=`R-3c (167)`,x=1.35,y=[[.16,.16,.15,0],[.66,.66,.35,0],[.16,.66,.65,0],[.66,.16,.85,0],[0,.42,.25,1],[.42,0,.25,1],[.5,.5,.08,1],[0,.92,.75,1],[.92,0,.75,1],[.5,.5,.58,1]];else if(S.includes(`cristobalite`)||S.includes(`c9`))b=`Fd-3m (227)`,y=[[0,0,0,0],[.5,.5,0,0],[.5,0,.5,0],[0,.5,.5,0],[.25,.25,.25,0],[.75,.75,.25,0],[.75,.25,.75,0],[.25,.75,.75,0],[.125,.125,.125,1],[.875,.875,.125,1],[.875,.125,.875,1],[.125,.875,.875,1],[.625,.625,.125,1],[.375,.375,.125,1],[.375,.625,.875,1],[.625,.375,.875,1],[.625,.125,.625,1],[.375,.875,.625,1],[.375,.125,.375,1],[.625,.875,.375,1],[.125,.625,.625,1],[.875,.375,.625,1],[.875,.625,.375,1],[.125,.375,.375,1]];else{b=S.includes(`alloy`)?`Fm-3m (225)`:`P1 (molecular crystal)`;let e=Te(o.expandedFormula),t=[[.25,.25,.25],[.75,.75,.25],[.75,.25,.75],[.25,.75,.75]],n=.529177/Math.max(2.5,r);y=[];for(let r of t)if(S.includes(`alloy`)){let e=y.length%p.length;y.push([r[0],r[1],r[2],e])}else for(let t of e){let e=Math.max(0,p.findIndex(e=>e.Z===t.Z));y.push([r[0]+t.x*n*.72,r[1]+t.y*n*.72,r[2]+t.z*n*.72,e])}}let C=Math.max(2.6,Number(r)||5.2),w=C*x,ee=Math.max(1,Math.min(3,Math.trunc(i))),T=ee,E=ee,D=ee*C,k=T*C,A=E*w,j=[];for(let e=0;e<ee;e+=1)for(let t=0;t<T;t+=1)for(let n=0;n<E;n+=1)for(let[r,i,a,o]of y){let s=o===1?p.length-1:Math.min(p.length-1,o),c=p[s],l=(e+r+10)%ee*C,u=(t+i+10)%T*C,d=(n+a+10)%E*w;j.push({x:l,y:u,z:d,Z:c.Z,charge:v[s]??0,rA:c.rA,spIdx:s})}let te=j.length,ne=new Float32Array(te*4),M=new Float32Array(te*4);for(let e=0;e<te;e+=1){let t=j[e];ne[e*4+0]=t.x,ne[e*4+1]=t.y,ne[e*4+2]=t.z,ne[e*4+3]=t.rA,M[e*4+0]=t.Z,M[e*4+1]=t.charge,M[e*4+2]=t.rA,M[e*4+3]=t.spIdx}let N=[],re=C*(S.includes(`cristobalite`)||S.includes(`c9`)?.28:S.includes(`cscl`)||S.includes(`b2`)?.94:S.includes(`rocksalt`)||S.includes(`b1`)?.58:S.includes(`zincblende`)||S.includes(`b3`)||S.includes(`fluorite`)||S.includes(`c1`)?.52:.78);for(let e=0;e<te;e+=1)for(let t=e+1;t<te;t+=1){if(p.length>=2&&!S.includes(`alloy`)&&j[e].spIdx===j[t].spIdx)continue;let n=Math.hypot(j[e].x-j[t].x,j[e].y-j[t].y,j[e].z-j[t].z);n>.55&&n<=re&&N.push(e,t)}let ie=p.map((e,t)=>Object.freeze({Z:e.Z,symbol:e.sym,formalCharge:v[t]??0,radiusA:e.rA,count:j.filter(e=>e.spIdx===t).length}));return Object.freeze({formula:d.canonicalFormula,prototype:t,spaceGroup:b,latticeConstantA:C,boxLengthsA:Object.freeze([D,k,A]),atomCount:te,positions:ne,speciesMeta:M,bonds:new Uint32Array(N),bondCount:N.length/2,speciesLegend:Object.freeze(ie)})}async function De(i,a,{temperatureK:c=300,runLiveMd:l=!0,mdSteps:u=12,mdCellsPerSide:d=3,reactionContext:f=null,crystalStructureId:p=null,ice9Structure:_=null,oxideFilmThicknessNm:y=null,closureRegistry:b=null}={}){let x=F(String(a||``).trim()),S=x.expandedFormula||x.asciiInput,C=P(),w=_||(p?C.getStructure(p):null),ee=x.isExpandedAlias;if(!w&&x.impliedStructureId)w=C.getStructure(x.impliedStructureId);else if(!w&&ee){let e=C.listPolymorphsForMaterial(x.materialKey);e?.defaultStructureId&&(w=C.getStructure(e.defaultStructureId))}let T=h(S),D=T.elements.map(e=>({sym:e.symbol,Z:e.Z,count:e.count})),O=T.sites,k=Object.fromEntries(D.map(e=>[e.sym,e.count]));if(D.length===0)throw RangeError(`Invalid compound formula: ${a}`);let j=0,te=0,ne=0,N=0,re=0,ie=0,ae=!0,L=1/0,R=-1/0,z=0;for(let e of O){let t=m(e.Z,e.A);j+=e.Z*e.count,te+=t.A*e.count,ne+=t.bindingEnergyMeV*e.count,N+=e.atomicMassU*e.count,re+=(s[e.Z-1]||t.atomicMassU)*e.count,ie=Math.max(ie,t.chargeRadiusFm),z+=e.count,Se(e.Z)||(ae=!1);let r=n(e.Z);r<L&&(L=r),r>R&&(R=r)}let se=N/Math.max(1e-6,re),ce=0,le=0;for(let e of O)e.Z===1&&(ce+=e.atomicMassU*e.count,le+=e.count);let ue=le>0?ce/le:s[0],B=Math.max(0,R-L),V=1-Math.exp(-.25*B*B),H=Ce(D),U=w?.bondingTopology||null,W=w?U===A.COVALENT_SP3||U===A.COVALENT_SP2_LAYERED||U===A.COVALENT_NETWORK||U===A.AMORPHOUS_SP2_SP3:!!H,G=w?I(U)||!W&&!E(U)&&U!==A.HBOND_NETWORK&&U!==A.VDW_MOLECULAR&&!ae&&V>=.3:!W&&!ae&&V>=.3,De=!W&&!G&&(E(U)||!w&&!ae),Oe=N*.001,ke=Oe/K,q=null,Ae=z<=10&&j%2==0;if(i&&typeof i.createBuffer==`function`&&Ae){let e=Te(S);try{q=await M(i,e,{maxScf:25,volDim:20,basisName:`auto`})}catch{q=null}}let J=`molecular-fcc`,je=`P1 (molecular)`,Me=4.5,Ne=1e3,Pe=22e8,Fe=0,Y=.45,X=Number.isFinite(q?.homoEnergyHa)&&q.homoEnergyHa<-.05?-q.homoEnergyHa*27.211386245988:null,Z=X==null?q?Math.max(1.2,Math.min(13.5,q.homoLumoGapEv*.45)):5.5:Math.max(1.5,Math.min(13.5,X*.74)),Ie=De,Q=273,Le=373,Re=260,ze=e=>{let t=r(e),n=t.reduce((e,t)=>Math.max(e,t.n),1);if(n===1)return e===1?.37:.32;let i=0,a=0,o=0;for(let e of t)e.n===n&&(e.l===0||e.l===1)?i+=e.occupancy:e.n===n-1?a+=e.occupancy:o+=e.occupancy;let s=Math.max(1,e-(.35*Math.max(0,i-1)+.85*a+o)),c=n<=3?n:3.4+.3*(n-3);return Math.max(.55,Math.min(2.4,.385*c*c/s**.68))},Be=(e,t)=>{let n=r(e),i=n.reduce((e,t)=>Math.max(e,t.n),1);if(t>0){let e=Math.max(1,i-1),r=e<=3?e:3.4+.25*(e-3),a=n.some(e=>e.l===2&&e.occupancy>0&&e.occupancy<10),o=(.275*r*r+.22)*(a?.62:1);return Math.max(.45,Math.min(1.85,o/Math.max(1,t)**.36))}return Math.max(1.25,Math.min(2.25,ze(e)+.72+.08*Math.abs(t)))};if(W){let e=[...D].sort((e,t)=>n(e.Z)-n(t.Z)),t=H?H.center:e[0],r=H?H.ligand:e[e.length-1],i=U===A.COVALENT_SP3,a=U===A.COVALENT_SP2_LAYERED,o=U===A.AMORPHOUS_SP2_SP3||w?.disorderCorrelationLengthA!=null&&Number(w.disorderCorrelationLengthA)>0,s=Math.max(1.15,ze(t.Z)+ze(r.Z)-.045*B),c=Math.max(13e-11,s*(i?1.15:a?1.07:.87)*1e-10),l=(H?8*c:4*c)/Math.sqrt(3),u=H?Math.max(2e-29,l**3/8)*(z/3):Math.max(8e-30,l**3/4)*(z/2),d=w?Math.max(.14,Math.min(.76,w.packingFactor)):H?.43:.36,f=w?(H?.43:.36)/d:1,p=Math.max(8e-30,u*f);J=w?w.id:`cristobalite-C9`,je=w?`${w.spaceGroup.symbol} (${w.spaceGroup.number})`:`Fd-3m (227)`;let m=w?Math.max(1,w.atomsPerConventionalCell/Math.max(1,z)):8;Me=Math.cbrt(p*m)*1e10,Ne=Math.max(1200,Math.min(9e3,ke/p));let h=Math.max(2.2,Math.min(6.4,34e-11/c*(1.28+.46*B))),g=w?Math.sqrt(Math.max(2,w.coordinationNumber)/4):1,_=H?z/3:z/2;Y=Math.max(5.5,Math.min(22,2.55*h*_*g));let v=i?2.65:a?2.2/Math.max(1.4,w?.interlayerGapRatio||2.3)**2.1:o?.62:.88;Pe=Math.max(a||o?14e9:18e9,Math.min(44e10,Y*ve*v/p*(1/Math.max(.45,f)))),Fe=(a?.38:o?.44:.72)*Pe,Z=Math.max(4.2,Math.min(10.5,4.2+2.6*B+(w?.coordinationNumber>=6?-.4:0))),Ie=!1,Re=Math.max(280,Math.min(1950,165*Math.sqrt(Pe*1e-9/Math.max(.5,Ne*.001)))),Q=Math.max(1150,Math.min(3400,145*(3/Math.max(2,z)*Y)+220)),Le=Math.max(Q*1.35,Q+750)}else if(G){let e=[...D].sort((e,t)=>n(e.Z)-n(t.Z)),t=e[0];e[e.length-1];let i=D.map(e=>e.count).sort((e,t)=>e-t),a=i.length>=2&&i[0]===1&&i[1]===2?`AB2`:i.length>=2&&i[0]===2&&i[1]===3?`A2B3`:`AB`,s=.5*(L+R),c=e.filter((t,r)=>r===0||r<e.length-1&&n(t.Z)<=s),l=e.filter((t,r)=>r===e.length-1||r>0&&n(t.Z)>s),u=new Set(c.map(e=>e.Z)),d=Math.max(1,c.reduce((e,t)=>e+t.count,0)),f=l.reduce((e,t)=>e+Math.max(1,Math.min(3,8-o(t.Z)))*t.count,0),p=Math.max(1,l.reduce((e,t)=>e+t.count,0)),m=Math.max(1,Math.min(3,Math.round(f/p))),h=Math.max(1,Math.min(4,Math.round(f/d))),g=Math.max(1,Math.min(6,h*m)),_=c.reduce((e,t)=>{let n=Math.max(1,Math.min(4,o(t.Z)<=4?o(t.Z):h));return e+Be(t.Z,n)*t.count},0)/d,v=l.reduce((e,t)=>{let n=Math.max(1,Math.min(3,8-o(t.Z)));return e+Be(t.Z,-n)*t.count},0)/p,y=_/Math.max(.5,v),b=Math.max(175e-12,(_+v)*1e-10),x,S;if(w){let e=Math.max(1.4,Math.abs(Number(w.madelungAlpha)||2.1));x={id:w.id,spaceGroup:`${w.spaceGroup.symbol} (${w.spaceGroup.number})`,madelung:e,coord:w.coordinationNumber,packing:Math.max(.35,Math.min(.76,w.packingFactor))},S=-(x.madelung*g*ye*ye/(4*Math.PI*be*b))*(1-1/9)}else{let e=we.filter(e=>!(e.stoich!==a||e.id===`cscl-B2`&&y<.732));x=e[0]||we[0],S=1/0;for(let t of e.length?e:we){let e=-(t.madelung*g*ye*ye/(4*Math.PI*be*b))*(1-1/9);e<S&&(S=e,x=t)}}J=x.id,je=x.spaceGroup;let C=D.length>2&&z>6?Math.max(1,z/5.5):1;Y=Math.max(1.8,Math.min(14,Math.abs(S)/ve/(D.length>2?1.8:Math.max(1,a===`A2B3`?2.5:1))));let ee=U===A.IONIC_SPINEL?.72:a===`A2B3`&&h>=3||U===A.IONIC_CORUNDUM?.58:a===`AB2`&&h>=4&&x.coord===6?.62:1,T=Math.max(18e-30,D.reduce((e,t)=>{let n=u.has(t.Z),r=n?Math.max(1,Math.min(4,o(t.Z)<=4?o(t.Z):h)):Math.max(1,Math.min(3,8-o(t.Z))),i=Be(t.Z,n?r:-r)*1e-10;return e+4*Math.PI/3*i**3*t.count},0)*ee/x.packing);Ne=Math.max(600,Math.min(24e3,ke/T));let E=T/C,O=w?Math.max(.5,w.atomsPerConventionalCell/Math.max(1,z)):null;Me=O==null?Math.cbrt(Math.max(16e-30,E)*4)*1e10:Math.cbrt(Math.max(16e-30,T*O))*1e10,Pe=Math.max(8e9,8*Math.abs(S)/(9*Math.max(16e-30,E))),Fe=(U===A.IONIC_SPINEL||U===A.IONIC_CORUNDUM?.56:.44)*Pe,Z=r(t.Z).find(e=>e.l===2&&e.occupancy>0&&e.occupancy<10)?Math.max(1.8,Math.min(4.2,1.55+1.15*V)):Math.max(2.5,Math.min(11.5,3.2+5.5*V)),Ie=!1,Re=Math.max(150,Math.min(U===A.IONIC_SPINEL?1250:950,120*Math.sqrt(Pe*1e-9/(Ne*.001)))),Q=Math.max(450,Math.min(3100,145*Y+120)),Le=Math.max(Q*1.45,Q+550)}else if(De){J=w?w.id:`fcc-alloy`,je=w?`${w.spaceGroup.symbol} (${w.spaceGroup.number})`:`Fm-3m (225)`;let e=w?.7405/Math.max(.18,Math.min(.8,w.packingFactor)):1,t=D.reduce((e,t)=>{let n=Math.max(1.05,Math.min(1.65,ze(t.Z)*1.04))*1e-10;return e+4*Math.PI/3*n**3*t.count},0)*e,n=D.reduce((e,t)=>e+Math.max(1,o(t.Z))*t.count,0)/Math.max(1,z),r=Math.cbrt(t/Math.max(1,z)*3/(4*Math.PI))/xe;Ne=Math.max(600,Math.min(24e3,ke/Math.max(1e-29,t)));let i=w?Math.max(1,w.atomsPerConventionalCell):4;Me=Math.cbrt(t/Math.max(1,z)*i)*1e10,Y=Math.max(.6,Math.min(9.5,1.45*n/Math.max(1.4,r)*z*.65)),Pe=Math.max(5e9,1.9*Y*ve/Math.max(1e-29,t)/Math.max(.6,e)),Fe=.44*Pe,Z=0,Ie=!0,Re=Math.max(60,Math.min(1200,118*Math.sqrt(Pe*1e-9/(Ne*.001)))),Q=Math.max(250,Math.min(3600,360*Y/Math.max(1,z)+120)),Le=Math.max(Q*1.5,Q+600)}else{let e=q?.dipoleDebye??(B>.3?1.4*B:0),t=!!k.H,n=!!(k.N||k.O||k.F),r=(k.N||0)*1+(k.O||0)*2+(k.F||0)*3,i=t&&n?.21*Math.min(k.H,r):0,a=i>0?i*.095*(1-Math.sqrt(s[0]/Math.max(.5,ue))):0,o=.012*re**.72+.045*e*e;Y=Math.max(.01,o+i+a);let l=t&&n?.52:.64,u=D.reduce((e,t)=>{let n=t.Z===1?1.15:Math.min(2.3,ze(t.Z)+.85);return e+4*Math.PI/3*n**3*t.count*(z>1?l:1)},0),d=w?Math.max(.24,Math.min(.76,w.packingFactor*(t&&n?1.24:1))):t&&n?.44:.5,f=Math.max(12e-30,u*1e-30/d);w&&(J=w.id,je=`${w.spaceGroup.symbol} (${w.spaceGroup.number})`),Ne=Math.max(40,Math.min(4500,ke/f));let p=w?Math.max(1,w.atomsPerConventionalCell/Math.max(1,z)):4;Me=Math.cbrt(f*p)*1e10;let m=w?(d/.44)**1.6:1;Pe=Math.max(2e8,Y*ve/f*1.8*m),Q=Math.max(12,Math.min(600,460*Y+12)),Fe=c<Q?.35*Pe:0,Le=Math.max(Q*1.18+5,Y*ve*K/(t&&n?132:94)),Re=Math.max(60,Math.min(450,Q*.9*Math.sqrt(m)/Math.sqrt(Math.max(.2,se))))}let Ve=Math.max(2,D.reduce((e,t)=>e+Math.max(1,o(t.Z))*t.count,0)),He=Ne/Math.max(1e-27,ke),Ue=He*Ve,We=3713e-17*Math.sqrt(Math.max(1e24,Ue)),Ge=1,Ke=1/0;if(!Ie)if(G||W){let e=Math.max(2.854,Math.max(Z+1.8,(Z>6.8&&G?1.56:1.25)*Z)),t=1/Math.max(.25,1-(2.254/e)**2),n=1+(We/e)**2*(.34+.08*t);Ge=Math.max(1.15,Math.min(3.4,Math.sqrt(n))),Ke=n+(W?1.15*V**2+.7:Math.max(1.2,5.4*V**1.6*(.65+.35*Math.min(2.5,Ve/8))))}else{let e=Math.max(12,Z+10.5),t=Math.min(.65,.22*(We/e)**2),n=(1+2*t)/Math.max(.18,1-t);Ge=Math.max(1.02,Math.min(2.2,Math.sqrt(n)));let r=z===3&&!k.H&&D.some(e=>e.count===1&&o(e.Z)===4)||z===5&&k.H===4&&D.length===2,i=q?.dipoleDebye??(B>.3?1.4*B:0),a=r?0:i,s=!!k.H,l=!!(k.N||k.O||k.F),u=s&&l&&a>.8?2.65:1,d=a*(s&&l&&q?.dipoleDebye!=null?1.45:1)*333564e-35,f=Math.max(80,Math.min(450,Math.max(c,Q*1.05))),p=n+He*u*d*d/(9*be*1380649e-29*f)*(n+2)**2;Ke=Math.max(n,(p+Math.sqrt(p*p+8*n*n))/4)}let $=null;i&&typeof i.createBuffer==`function`&&($=(await v(i,[Ie?{mode:0,conductionElectronDensityPerM3:Math.max(1e27,Ne/Math.max(1e-27,ke)*z),interbandOscillators:[],pathLengthM:.2}:{mode:2,electronicGapEv:Math.max(.25,Z),refractiveIndex:Ge,densityCrossSectionPerM:.0072973525693*Math.cbrt(Math.max(1e24,He)),pathLengthM:.2}]))?.results?.[0]??null);let qe=Math.max(15,Math.min(c,.65*Q)),Je=ke/Math.max(1,Ne)*1e30,Ye=pe({crystalStructure:J,targetVolumePerSiteA3:Je}),Xe=Ye.latticeConstantA,Ze=Ye.rNearestNeighborA,Qe=Math.max(2,Math.trunc(Number(d)||3)),$e=fe(J,Qe,1.25),et=Math.min($e[0]*Ye.cellScale[0],$e[1]*Ye.cellScale[1],$e[2]*Ye.cellScale[2]),tt=Math.max(1.2,.48*et*Xe),nt=W?Math.min(Xe*1.35,Ze/1.1225*1.8):Math.max(4.5,Xe*1.25),rt=Object.freeze({crystalStructure:J,latticeConstantA:Xe,targetVolumePerSiteA3:Je,probeCellsVec:Object.freeze($e),massU:Math.max(2,N),potentialModel:W?oe.STILLINGER_WEBER:G?oe.MORSE_EAM:oe.LENNARD_JONES,modelName:W?`Stillinger-Weber (Tetrahedral Covalent Network)`:G?`Morse+EAM (Ionic Lattice)`:`Lennard-Jones (Molecular/Dispersion)`,epsilonEv:W?Math.max(.35,Math.min(2.6,Y/5)):Math.max(.005,Math.min(1.5,Y/8)),sigmaOrR0A:W?Math.max(1.5,Ze/1.1225):G?Math.max(1.8,Ze*1.08):Math.max(1.8,Ze/2**(1/6)),alphaOrLambda:W?21:1.4,eamAEv:G?Y*.2:0,eamBeta:1.4,swGamma:W?1.2:0,rcutA:Math.min(nt,tt),dtFs:Math.min(2,Math.max(.5,.14*Math.sqrt(Math.max(2,N)))),defaultTemperatureK:qe}),it=null;if(l&&i&&typeof i.createBuffer==`function`){let e=de(i,{...me({crystalStructure:rt.crystalStructure,cellsVec:rt.probeCellsVec,cellsPerSide:d,latticeConstantA:rt.latticeConstantA,targetVolumePerSiteA3:Je,massU:rt.massU,temperatureK:qe}),potentialModel:rt.potentialModel,epsilonEv:rt.epsilonEv,sigmaOrR0A:rt.sigmaOrR0A,alphaOrLambda:rt.alphaOrLambda,eamAEv:rt.eamAEv,eamBeta:rt.eamBeta,swGamma:rt.swGamma,rcutA:rt.rcutA,dtFs:rt.dtFs,targetTemperatureK:qe,thermostatCouplingFs:40});try{it=await e.stepBatch(u,{readTelemetry:!0,temperatureK:qe})}finally{e.destroy()}}let at=Math.max(2e3,Y*ve*K*.92),ot=_e*1.4*Q/Oe,st=at/Oe,ct=(e,t)=>{let n=Math.max(.001,Math.min(40,t/Math.max(1,e))),r=n/16,i=0;for(let e=0;e<16;e+=1){let t=(e+.5)*r,n=Math.exp(Math.min(60,t)),a=(n-1)*(n-1);a>1e-18&&Number.isFinite(a)&&(i+=t**4*n/a*r)}return Math.max(.01,Math.min(1,3/n**3*i))},lt=(e,t)=>{let n=Math.min(50,Math.max(.001,t/Math.max(1,e))),r=Math.exp(n);return n*n*r/Math.max(1e-18,(r-1)*(r-1))},ut;if(W||G||Ie||c<Q*.96){let e=ct(c,Math.max(80,Re*(W?1.85:G?1.24:1))),t=1+.045*Math.min(1.5,c/Math.max(250,Q));ut=3*z*_e*e*t}else{let e=z===2||z===3&&!k.H&&D.some(e=>e.count===1&&o(e.Z)===4),t=z<=1?0:e?2:3,n=Math.max(0,3*z-3-t),r=!!k.H,i=r?4200:1950,a=r?1950:960,s=Math.min(n,Math.max(1,z-1)),l=Math.max(0,n-s),u=s*lt(c,i)+l*lt(c,a);if(c<Le*1.04){let e=k.H&&(k.N||k.O||k.F)&&B>.5?6:3.2;ut=((3+t)*.5+u+e)*_e}else ut=((3+t)*.5+u+1)*_e}let dt=ut/Oe,ft=Ne*.92,pt=1/Math.max(1,ft)-1/Math.max(1,Ne),mt=Math.max(-40,Math.min(180,Q*pt/Math.max(1e3,ot)*101325*Math.LN10)),ht=Math.max(8,Math.min(600,_e*Le*Le*Math.LN10/at)),gt=$?.spectralSamples?.find(e=>Math.abs(e.wavelengthNm-550)<=6)||$?.spectralSamples?.[Math.floor(($?.spectralSamples?.length||1)/2)]||null,_t=Array.isArray($?.baseColorSrgb)&&$.baseColorSrgb.length===3?$.baseColorSrgb.map(e=>Math.max(0,Math.min(1,Number(e)||0))):Ie?[.74,.76,.79]:[.85,.9,.96],vt=Number.isFinite(gt?.nRe)&&gt.nRe>0?gt.nRe:Ge,yt=Number.isFinite(gt?.reflectance)?gt.reflectance:Number.isFinite($?.reflectance)?$.reflectance:Ie?.72:.04,bt=Ie?Math.max(5e5,300/Math.max(50,c)*25e6*(Re/300)):Math.max(1e-16,1e-4*Math.exp(-Z/(2*8617e-8*Math.max(100,c)))),xt=Ie?2.44300455e-8*bt*c:0,St=G?1.5:2,Ct=Math.cbrt(ke/Math.max(1,Ne)/Math.max(1,z))*1e10,wt=w||C.getStructure(J)||null,Tt=Number(wt?.disorderCorrelationLengthA),Et=Number.isFinite(Tt)&&Tt>0?Math.max(.015,Math.min(1,Tt/32*(Tt/32))):1,Dt=Math.max(.04,Math.min(120,N/Math.max(1,z)*31e-9*Ct*Re**3/Math.max(1,St*St*c*z**(2/3))*Et)),Ot=Math.min(1200,xt+Dt),kt=wt?C.getNativeOxideFilmForMaterial(x.materialKey||T.canonicalFormula,wt.id):null,At=null;if(kt?.oxideFormula){let e=y!=null&&Number.isFinite(Number(y))?Math.max(0,Number(y)):Math.max(0,Number(kt.defaultThicknessNm)||0),t=$?.spectralSamples?.map(e=>e.wavelengthNm)||Array.from({length:41},(e,t)=>380+t*10);At=g({substrateWavelengthsNm:t,substrateNRe:$?.spectralSamples?.map(e=>Number.isFinite(e.nRe)&&e.nRe>0?e.nRe:vt)||t.map(()=>vt),substrateKIm:$?.spectralSamples?.map(e=>Number.isFinite(e.kIm)&&e.kIm>=0?e.kIm:0)||t.map(()=>0),oxideFormula:kt.oxideFormula,filmThicknessNm:e,terraceGradientNm:Number(kt.terraceGradientNm)||0,incidenceAngleDeg:18})}let jt=null;b&&wt&&(jt=await C.registerIce9ClosureArtifact(b,wt,ee?x.materialKey:T.canonicalFormula));let Mt=e({materialKey:ee?x.materialKey:T.canonicalIsotopologue,formula:ee?x.materialKey:S,canonicalFormula:T.canonicalFormula,canonicalIsotopologue:T.canonicalIsotopologue,hasExplicitIsotopes:T.hasExplicitIsotopes,family:`compound`,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,generatorFingerprint:ge,nuclear:{totalProtonsZ:j,totalNucleonsA:te,molarMassU:N,isotopeMassRatio:se,totalBindingEnergyMeV:ne,maxNuclearRadiusFm:ie,stoichiometry:k,isotopologueSites:O},atomic:{molecularRhfSolvedOnGpu:!!q,basisUsed:q?.basisUsed??null,totalEnergyHa:q?.totalEnergyHa??null,homoLumoGapEv:q?.homoLumoGapEv??Z,dipoleDebye:q?.dipoleDebye??0,dipoleVecDebye:q?.dipoleVecDebye??null,paulingIonicity:V,mullikenCharges:q?.mullikenCharges??null,bonds:q?.bonds??null},electromagnetic:{isMetal:Ie,bandGapEv:Z,plasmaEnergyEv:Ie?Math.max(1.5,Number($?.plasmaEnergyEv)||8):0,drudeDampingEv:Ie?.45:.08,interbandOscillators:[],electricalConductivitySPerM:bt,staticDielectricConstant:Ke,magneticPhase:j%2==1?`paramagnetic`:`diamagnetic`,opticalSrgb:_t,refractiveIndex550Nm:vt,reflectance550Nm:yt,thinFilmOptics:At,spectralWavelengthsNm:$?.spectralSamples?.map(e=>e.wavelengthNm)??null,spectralReflectance:$?.spectralSamples?.map(e=>e.reflectance??0)??null,spectralNRe:$?.spectralSamples?.map(e=>e.nRe??vt)??null,spectralAbsorptionPerM:$?.spectralSamples?.map(e=>e.absorptionCoefficientPerM??e.absorptionPerM??0)??null},mechanical:{crystalStructure:J,ice9StructureId:wt?.id??null,ice9StructureName:wt?.name??null,bondingTopology:wt?.bondingTopology??null,disorderCorrelationLengthA:wt?.disorderCorrelationLengthA??null,opticallyIsotropic:!!(wt?.opticallyIsotropic??!0),habitKind:wt?.wulffHabit?.habitKind??null,spaceGroup:je,latticeConstantA:Me,densityKgPerM3:Ne,cohesiveEnergyEv:Y,bulkModulusPa:Pe,shearModulusPa:Fe,debyeTemperatureK:Re},thermodynamic:{temperatureK:c,heatCapacityCvJPerKgK:dt*.92,heatCapacityCpJPerKgK:dt,meltingPointK:Q,boilingPointK:Le,latentHeatFusionJPerKg:ot,latentHeatVaporizationJPerKg:st,meltingSlopeKPerLogP:mt,boilingSlopeKPerLogP:ht,liquidDensityKgPerM3:ft,dynamicViscosityLiquidPaS:Math.max(1e-4,4e-4*Math.exp(Q/Math.max(c,Q)*1.8)),surfaceTensionNPerM:Math.max(.005,.14*Y*ve/(ke/ft)**(2/3)),thermalConductivityWPerMK:Ot,mdTempK:it?.temperatureK??null,mdEnergyEv:it?.totalEnergyEv??null,mdPressureGPa:it?.pressureGPa??null},provenance:{status:q||it||$?`hybrid-empirical-with-gpu-stages`:`reduced-estimate`,empiricalModelComponent:!0,gpuStagesExecuted:{molecularRhf:!!q,opticalSpectrum:!!$,molecularDynamics:!!it},scientificValidation:!1,extrapolationPolicy:`fail-closed`,reactionContext:f}}),Nt=Ee(S,{crystalStructure:J,latticeConstantA:Me,cellsPerSide:2,paulingIonicity:V});return Object.freeze({schema:he,bundle:Mt,ice9ClosureRef:jt,visualData:Object.freeze({molQm:q,optics:$,mdTelemetry:it,mdConfig:rt,multiSpeciesCrystal:Nt,ice9Structure:wt})})}function Oe(e,t){let n,r;try{n=h(e),r=h(t)}catch{return null}if(n.elements.length!==1||r.elements.length!==1)return null;let i=n.elements[0].Z===1?{f:e,d:n}:r.elements[0].Z===1?{f:t,d:r}:null,a=n.elements[0].Z===8?{f:e,d:n}:r.elements[0].Z===8?{f:t,d:r}:null;if(!i||!a)return null;let o=i.d.sites[0],s=o.A===2?`D`:o.A===3?`T`:`H`,c=i.d.elements[0].count,l=a.d.elements[0].count,u=`${s}2O`,d=c===1&&l===1?1:2,f=2*d/c,p=d/l,m=(e,t)=>e===1?t:`${e} ${t}`;return Object.freeze({familyId:`hydrogen-oxygen-synthesis`,familyLabel:`hydrogen + oxygen -> water synthesis`,equation:`${m(f,i.f)} + ${m(p,a.f)} -> ${m(d,u)}`,reactants:[{coefficient:f,formula:i.f,atomCounts:{1:c}},{coefficient:p,formula:a.f,atomCounts:{8:l}}],products:[{coefficient:d,formula:u,atomCounts:{1:2,8:1}}],productFormula:u,atomBalance:{balanced:!0,reactants:{1:2*d,8:d},products:{1:2*d,8:d}},energetics:{model:`provisional-hydrogen-oxygen-combustion-v0`,provisional:!0,reactionEnthalpyJPerBalancedEquation:-241800*d},sedenionScope:{reactiveClass:`reactive`},scientificValidation:!1})}async function ke(e,t,n={}){let r=Array.isArray(t)?t:[t],i=[];for(let e=0;e<r.length;e+=1)for(let t=e+1;t<r.length;t+=1){let a=w(r[e],r[t],n.discoveryOptions||{});if(Array.isArray(a?.candidates)&&a.candidates.length>0)i.push(...a.candidates);else{let n=Oe(r[e],r[t]);n&&i.push(n)}}let a=[],o=new Set;for(let e of i)for(let t of e.products||[]){let e=String(t.formula||t.material||``).trim();e&&!o.has(e)&&(o.add(e),a.push(e))}let s=[];for(let t of a){let i=await De(e,t,{runLiveMd:n.runLiveMd!==!1,mdSteps:n.mdSteps??10,mdCellsPerSide:n.mdCellsPerSide??2,reactionContext:{source:`discoverAndDeriveReactionProductsWebGpu`,reactants:r}});s.push(i)}return Object.freeze({schema:`ulg.reaction-feedback-pipeline-webgpu.v1`,reactants:Object.freeze([...r]),candidateCount:i.length,candidates:Object.freeze(i),productFormulas:Object.freeze(a),derivedProducts:Object.freeze(s)})}var q=`ulg.material.engineering-homogenized.v1`,Ae=8.314462618,J=1380649e-29,je=1054571817e-43,Me=1602176634e-28,Ne=602214076e15,Pe=2.443e-8,Fe=2067833848e-24;Object.freeze([650,550,450]);var Y=Object.freeze([1239.84193/650,1239.84193/550,1239.84193/450]);function X(e,t,n){return Math.max(t,Math.min(n,Number.isFinite(e)?e:t))}function Z(...e){for(let t of e){let e=Number(t);if(Number.isFinite(e)&&e>0)return e}return null}function Ie(e){let t=Math.max(1,Number(e)||1.48),n=(t-1)/(t+1);return X(n*n,.015,.35)}var Q=Object.freeze({Cu:Object.freeze({id:`Cu`,formula:`Cu`,name:`OFHC Electrolytic Copper (Cu)`,composition:Object.freeze({Cu:1}),bondClass:`metallic`,surfaceFinish:`machined`}),Fe:Object.freeze({id:`Fe`,formula:`Fe`,name:`Pure Alpha Iron (Fe)`,composition:Object.freeze({Fe:1}),bondClass:`metallic`,surfaceFinish:`machined`}),W:Object.freeze({id:`W`,formula:`W`,name:`Tungsten Armor (W)`,composition:Object.freeze({W:1}),bondClass:`metallic`,surfaceFinish:`machined`}),Be:Object.freeze({id:`Be`,formula:`Be`,name:`Beryllium First Wall (Be)`,composition:Object.freeze({Be:1}),bondClass:`metallic`,surfaceFinish:`machined`}),Nb:Object.freeze({id:`Nb`,formula:`Nb`,name:`Pure Niobium RF Cavity (Nb)`,composition:Object.freeze({Nb:1}),bondClass:`metallic`,surfaceFinish:`polished`,superconductorClass:`bcs-element`}),Zr:Object.freeze({id:`Zr`,formula:`Zr`,name:`Pure Zirconium (Zr)`,composition:Object.freeze({Zr:1}),bondClass:`metallic`,surfaceFinish:`machined`}),Ni:Object.freeze({id:`Ni`,formula:`Ni`,name:`Pure Nickel (Ni)`,composition:Object.freeze({Ni:1}),bondClass:`metallic`,surfaceFinish:`machined`}),C_graphite:Object.freeze({id:`C_graphite`,formula:`C`,name:`Nuclear Graphite Moderator (C)`,composition:Object.freeze({C:1}),bondClass:`layered-graphite`,surfaceFinish:`matte-graphite`}),C_coal:Object.freeze({id:`C_coal`,formula:`C`,name:`Bituminous Anzin Steam Coal (C)`,composition:Object.freeze({C:.92,H:.06,O:.02}),bondClass:`porous-coal`,surfaceFinish:`matte-coal`}),H2O:Object.freeze({id:`H2O`,formula:`H2O`,name:`Pressurized Water & Steam (H₂O)`,composition:Object.freeze({H2O:1}),bondClass:`fluid`,surfaceFinish:`liquid`}),H2O_steam:Object.freeze({id:`H2O_steam`,formula:`H2O`,name:`Saturated / Superheated Steam (H₂O)`,composition:Object.freeze({H2O:1}),bondClass:`vapor-mie`,surfaceFinish:`liquid`}),Fe97Ni3:Object.freeze({id:`Fe97Ni3`,formula:`Fe96.5Ni3C0.5`,name:`Chapelon Nickel-Steel Boiler & Rods (Fe-3%Ni-0.5%C)`,composition:Object.freeze({Fe:.965,Ni:.03,C:.005}),bondClass:`metallic-alloy`,surfaceFinish:`machined`}),Fe70Cr19Ni11:Object.freeze({id:`Fe70Cr19Ni11`,formula:`Fe70Cr19Ni11`,name:`Austenitic 304/316 Reactor Stainless Steel`,composition:Object.freeze({Fe:.7,Cr:.19,Ni:.11}),bondClass:`metallic-alloy`,surfaceFinish:`brushed-steel`}),Cu70Zn30:Object.freeze({id:`Cu70Zn30`,formula:`Cu70Zn30`,name:`Cartridge Brass Boiler Trim & Fittings (Cu-30%Zn)`,composition:Object.freeze({Cu:.7,Zn:.3}),bondClass:`metallic-alloy`,surfaceFinish:`polished-brass`,opticalBandShift:`hume-rothery-cu`}),Cu90Sn10:Object.freeze({id:`Cu90Sn10`,formula:`Cu90Sn10`,name:`Phosphor Bronze Journal Bearings (Cu-10%Sn)`,composition:Object.freeze({Cu:.9,Sn:.1}),bondClass:`metallic-alloy`,surfaceFinish:`machined`,opticalBandShift:`hume-rothery-cu`}),Ni71Mo16Cr7Fe5:Object.freeze({id:`Ni71Mo16Cr7Fe5`,formula:`Ni71Mo16Cr7Fe5`,name:`Hastelloy-N Molten-Salt Superalloy (Ni-16%Mo-7%Cr-5%Fe)`,composition:Object.freeze({Ni:.71,Mo:.16,Cr:.07,Fe:.06}),bondClass:`metallic-alloy`,surfaceFinish:`machined`}),Zr97_5Nb2_5:Object.freeze({id:`Zr97_5Nb2_5`,formula:`Zr97.5Nb2.5`,name:`RBMK Zircaloy Pressure Tube (Zr-2.5%Nb)`,composition:Object.freeze({Zr:.975,Nb:.025}),bondClass:`metallic-alloy`,surfaceFinish:`machined`}),Nb3Sn:Object.freeze({id:`Nb3Sn`,formula:`Nb3Sn`,name:`A15 Niobium-Tin Superconductor (Nb₃Sn)`,composition:Object.freeze({Nb:.75,Sn:.25}),bondClass:`metallic-alloy`,surfaceFinish:`machined`,superconductorClass:`a15-intermetallic`}),NbTi:Object.freeze({id:`NbTi`,formula:`NbTi`,name:`Niobium-Titanium Superconductor (Nb-50%Ti)`,composition:Object.freeze({Nb:.5,Ti:.5}),bondClass:`metallic-alloy`,surfaceFinish:`machined`,superconductorClass:`bcc-alloy-sc`}),REBCO:Object.freeze({id:`REBCO`,formula:`YBa2Cu3O7`,name:`High-Field Cuprate HTS Tape (YBa₂Cu₃O₇)`,composition:Object.freeze({Y:1/13,Ba:2/13,Cu:3/13,O:7/13}),bondClass:`cuprate-ceramic`,surfaceFinish:`machined`,superconductorClass:`cuprate-hts`}),UO2:Object.freeze({id:`UO2`,formula:`UO2`,name:`Uranium Dioxide Sintered Fuel (UO₂)`,composition:Object.freeze({U:1/3,O:2/3}),bondClass:`fluorite-oxide-fuel`,surfaceFinish:`ceramic`}),B4C:Object.freeze({id:`B4C`,formula:`B4C`,name:`Boron Carbide Neutron Absorber (B₄C)`,composition:Object.freeze({B:.8,C:.2}),bondClass:`covalent-carbide`,surfaceFinish:`ceramic`}),FLiBe:Object.freeze({id:`FLiBe`,formula:`Li2BeF4`,name:`Eutectic Molten Salt FLiBe (2LiF·BeF₂)`,composition:Object.freeze({Li:2/7,Be:1/7,F:4/7}),isotopicEnrichment:Object.freeze({Li:Object.freeze({massNumber:7,lightIsotopeFrac:5e-4})}),bondClass:`ionic-eutectic-salt`,surfaceFinish:`crystal`}),Fe3O4:Object.freeze({id:`Fe3O4`,formula:`Fe3O4`,name:`Magnetite-Blackened Wrought Iron (Fe₃O₄/Fe)`,composition:Object.freeze({Fe3O4:.72,Fe:.28}),bondClass:`oxide-enamel`,surfaceFinish:`blackened-iron`,opticalChromophore:`magnetite-ivct`}),Fe2O3_enamel:Object.freeze({id:`Fe2O3_enamel`,formula:`Fe2O3`,name:`Hematite Iron-Oxide Crimson Enamel (Fe₂O₃)`,composition:Object.freeze({Fe2O3:.82,Fe:.18}),bondClass:`oxide-enamel`,surfaceFinish:`enamel`,opticalChromophore:`hematite-ct`}),Cr2O3_enamel:Object.freeze({id:`Cr2O3_enamel`,formula:`Cr2O3`,name:`SNCF Vert Châtillon Chromium-Oxide Enamel (Cr₂O₃)`,composition:Object.freeze({Cr:.4,O:.6}),bondClass:`oxide-enamel`,surfaceFinish:`gloss-enamel`,opticalChromophore:`cr3-octahedral`}),CoAl2O4_enamel:Object.freeze({id:`CoAl2O4_enamel`,formula:`CoAl2O4`,name:`Cobalt Aluminate Cryostat/Pump Enamel (CoAl₂O₄)`,composition:Object.freeze({Co:1/7,Al:2/7,O:4/7}),bondClass:`oxide-enamel`,surfaceFinish:`enamel`,opticalChromophore:`co2-tetrahedral`}),FeOOH_enamel:Object.freeze({id:`FeOOH_enamel`,formula:`FeOOH`,name:`Goethite Yellow-Ochre Bridge Crane Enamel (FeOOH)`,composition:Object.freeze({Fe2O3:.55,H2O:.45}),bondClass:`oxide-enamel`,surfaceFinish:`enamel`,opticalChromophore:`goethite-ochre`}),Firebrick:Object.freeze({id:`Firebrick`,formula:`Al2O3·2SiO2`,name:`Aluminosilicate Firebox Grate & Arch (Al₂O₃·2SiO₂)`,composition:Object.freeze({Al2O3:.35,SiO2:.45,C:.2}),bondClass:`ceramic-mineral`,surfaceFinish:`rough-stone`,opticalChromophore:`soot-aluminosilicate`}),Concrete:Object.freeze({id:`Concrete`,formula:`SiO2·CaO·Al2O3`,name:`Reinforced Silicate Reactor Concrete Vault`,composition:Object.freeze({SiO2:.68,Ca:.2,Al2O3:.12}),bondClass:`ceramic-mineral`,surfaceFinish:`concrete`,opticalChromophore:`silicate-concrete`}),Ballast:Object.freeze({id:`Ballast`,formula:`SiO2·Al2O3·Fe3O4`,name:`Crushed Granite/Quartzite Mainline Ballast`,composition:Object.freeze({SiO2:.65,Al2O3:.2,Fe3O4:.15}),bondClass:`ceramic-mineral`,surfaceFinish:`rough-stone`,opticalChromophore:`granite-ballast`}),SerpentiniteSteel:Object.freeze({id:`SerpentiniteSteel`,formula:`Fe·Mg3Si2O5`,name:`Elena Shield Steel-Serpentinite Composite`,composition:Object.freeze({Fe:.58,MgO:.24,SiO2:.18}),bondClass:`metallic-composite`,surfaceFinish:`brushed-steel`}),CreosoteOak:Object.freeze({id:`CreosoteOak`,formula:`C6H10O5`,name:`Creosote-Treated Oak Railway Crossties`,composition:Object.freeze({C:.52,H:.32,O:.16}),bondClass:`organic-char`,surfaceFinish:`wood`,opticalChromophore:`lignin-creosote`}),GraphiteDisplacer:Object.freeze({id:`GraphiteDisplacer`,formula:`C·Zr`,name:`Zircaloy-Clad Graphite Displacer Tip (1986)`,composition:Object.freeze({C:.65,Zr:.35}),bondClass:`metallic-composite`,surfaceFinish:`machined`}),TungstenFilament:Object.freeze({id:`TungstenFilament`,formula:`W99.5Re0.5`,name:`Incandescent Tungsten Headlamp Filament (W-0.5%Re)`,composition:Object.freeze({W:.995,Re:.005}),bondClass:`metallic-alloy`,surfaceFinish:`polished`})}),Le=new Map;function Re(e){let t=T(String(e||`Fe`).trim())||String(e||`Fe`).trim(),n=ee(t)?.Z||0,r=n>=1&&n<=118,i=ne(r?n:t),a=r?ee(n):null,c=r?null:k(t),l=r?null:te(t),u=r?a?.atlas:c,d=u?.mechanical||null,m=u?.thermodynamic||null,h=u?.electromagnetic||null,g=(r?a?.bank:l)?.phases?.find(e=>e?.name===`solid`)||null,_=y(r?n:t,{temperatureK:298.15}),v=!!(_.isMetal||i.isMetal),b=r?j(n,{phase:`solid`,surfaceFinish:v?`machined`:`crystal`}):f(t,{phase:`solid`,surfaceFinish:`crystal`}),w=c?.formula||l?.formula||i?.key||t,E=r?null:re(w);if(!r&&(!E||E.totalAtoms===0))try{let e=x(w);e?.formula&&(E=re(e.formula))}catch{}let D=r?1:Math.max(1,E?.totalAtoms||1),O=r?(s[n-1]||n*2)*.001:E.molarMassKgMol,A=r?C(n,null):null,M=A?S(A):null,N=r&&d?.bulkDftVersion!==2?p(n):null,P=N?N.densityKgPerM3:i.rhoSolid,F=N?N.bulkModulusPa:i.bulkModulusPa,ie=N?N.shearModulusPa:i.shearModulusPa,I=9*F*ie/Math.max(1e6,3*F+ie),ae=N?N.meltingPointK:i.meltTempK,oe=N?N.boilingPointK:i.boilTempK,L=1.12*Ae*ae/Math.max(.004,O),R=Z(m?.latentHeatFusionJPerKg),z=N?R&&R>=.6*L&&R<=1.85*L?R:L:i.latentHeatFusionJKg,se=Z(((r?a?.bank:l)?.transitions||[]).find(e=>e?.name===`boiling`||e?.to===`gas`)?.latentHeatJPerKg,m?.latentHeatVaporizationJPerKg,i.latentHeatVapJKg),ce=r&&!v&&oe<260,le=ce?X(3*Ae/Math.max(.001,O),450,2500):i.cpJKgK,ue=Z(g?.thermalConductivityWPerMK),de=v?X(Pe*_.electricalConductivitySPerM*298.15+6.5,4,420):null,B=v?X(Z(de,ue,i.thermalCondWMK,15),4,420):X(Z(ue,i.thermalCondWMK,8),.1,450),V=!!(r&&d?.bulkDftVersion!==2&&i.crystalStructure&&i.crystalStructure!==d?.crystalStructure),H=Z(N?.debyeTemperatureK,V?null:d?.debyeTemperatureK);if(!H){let e=P/Math.max(.001,O/D)*Ne,t=Z(V?null:d?.soundSpeedTransMPerS,i.bulkSoundSpeedMS*.62,2200);H=X(je/J*Math.cbrt(6*Math.PI*Math.PI*e)*t,45,2200)}return{key:t,Z:r?n:0,isElement:r,isVolatileGasElem:ce,isTransitionSolid:!!M?.isTransitionSolid,sOcc:A?.sOcc??0,pOcc:A?.pOcc??0,dOcc:A?.dOcc??0,atomsPerConstituent:D,molarMassKgMol:O,valence:r?Math.max(1,o(n)||1):4,crystalStructure:String(N?.crystalStructure||(V?i.crystalStructure:d?.crystalStructure||i.crystalStructure)||`condensed`).toLowerCase(),latticeConstantA:Z(N?.latticeConstantA,d?.latticeConstantA,3.6),rhoSolid:P,rhoLiquid:N?P*.91:i.rhoLiquid,bulkModulusPa:F,shearModulusPa:ie,youngsModulusPa:I,cohesiveEv:i.cohesiveEv,meltTempK:ae,boilTempK:oe,cpJKgK:le,thermalCondWMK:B,latentHeatFusionJKg:z,latentHeatVapJKg:se,viscLiquidPaS:i.viscLiquidPaS,surfaceTensionNM:i.surfaceTensionNM,electricalConductivitySPerM:_.electricalConductivitySPerM,electricalResistivityOhmM:_.electricalResistivityOhmM,staticDielectricConstant:_.staticDielectricConstant,magneticSusceptibilitySi:_.magneticSusceptibilitySi,relativePermeability:_.relativePermeability,magneticPhase:_.magneticPhase,curieOrNeelTempK:_.curieOrNeelTempK,isMetal:v,bandGapEv:v?0:Number.isFinite(Number(h?.bandGapEv))&&Number(h.bandGapEv)>0?Number(h.bandGapEv):4,fermiEnergyEv:Z(h?.fermiEnergyEv,7),dosAtFermi:Z(N?.dosAtFermiStatesPerEvAtom,h?.dosAtFermiStatesPerEvAtom,.8),dftUHubbardEv:Z(h?.dftUHubbardEv,0)||0,dftUExchangeEv:Z(h?.dftUExchangeSplittingEv,0)||0,superconductingTcK:Number.isFinite(Number(_?.superconductingTcK))?Number(_.superconductingTcK):Number.isFinite(Number(h?.superconductingTcK))?Number(h.superconductingTcK):0,debyeTempK:H,pbr:b,dyn:i}}function ze(e,t,n){let r=e.bondClass,o=e.surfaceFinish||`machined`;if(e.opticalBandShift===`hume-rothery-cu`){t.find(e=>e.c.key===`Cu`);let e=t.reduce((e,t)=>e+t.x*t.c.valence,0),n=X(Math.max(0,e-1)*.98,0,.42),r=[],s=[],c=[];for(let e=0;e<3;e+=1){let t=l(`Cu`,Math.max(.5,Y[e]-n))||{n:.5,k:2.5};r.push(X(t.n,.05,8)),s.push(X(t.k,0,12));let i=a(t);c.push(X(i??.72,.04,.98))}let u=i(e=>{let t=1239.84193/e,r=l(`Cu`,Math.max(.5,t-n));return r?a(r)??.7:.7});return{albedoLinear:[_(u.r),_(u.g),_(u.b)],f0Rgb:c,nRgb:r,kRgb:s,metallic:.94,roughness:o===`polished-brass`?.18:.28,ior:r[1],transmission:0,pbrSource:`gate1-hume-rothery-rigid-band-nk`}}if(e.opticalChromophore){let n=e.opticalChromophore,r=t[0].c,a=X(r.bandGapEv||2.5,.8,10.5),o=Z(r.dftUExchangeEv,t.find(e=>e.c.dftUExchangeEv>0)?.c.dftUExchangeEv,1.8),s=Z(r.dftUHubbardEv,t.find(e=>e.c.dftUHubbardEv>0)?.c.dftUHubbardEv,4),c,l=.05,u=.42,d=X(r.pbr?.ior||1.65,1.35,2.8);if(n===`hematite-ct`){let e=X(a*.77,1.92,2.05);c=t=>{let n=1239.84193/t;return X(.62*(1-.96*(1/(1+Math.exp(-(n-e)*10.5)))),.02,.68)},l=.14,u=.34,d=2.4}else if(n===`magnetite-ivct`){let e=t.find(e=>e.c.key===`Fe`)?.x||.25;c=e=>X(.048+.014*(1239.84193/e-1.8)*.5,.03,.095),l=X(.22+e*.82,.25,.52),u=.46,d=2.42}else if(n===`cr3-octahedral`){let e=X(1.78+o*.14,1.96,2.08),t=X(2.48+s*.08,2.7,2.86);c=n=>{let r=1239.84193/n,i=Math.exp(-(((r-e)/.24)**2)),a=Math.exp(-(((r-t)/.34)**2));return X((.04+.22*Math.exp(-(((r-2.34)/.22)**2)))*Math.exp(-(2.6*i+3*a)),.014,.26)},l=.16,u=.24,d=2.15}else if(n===`co2-tetrahedral`){let e=X(1.85+o*.11,1.98,2.18);c=t=>{let n=1239.84193/t,r=Math.exp(-(((n-e)/.29)**2));return X(.08+.68*Math.exp(-(((n-2.66)/.45)**2))*(1-.88*r),.03,.78)},l=.26,u=.34,d=1.78}else if(n===`goethite-ochre`){let e=X(a*.94,2.3,2.52);c=t=>{let n=1239.84193/t;return X(.76*(1-.92*(1/(1+Math.exp(-(n-e)*7)))),.04,.82)},l=.22,u=.4,d=2.26}else if(n===`silicate-concrete`){let e=t.find(e=>e.c.key===`SiO2`)?.c.pbr?.ior||1.55;c=e=>X(.36+.07*((e-420)/320),.3,.46),l=.02,u=.88,d=e}else if(n===`granite-ballast`){let e=X(.36*(1-(t.find(e=>e.c.key===`Fe3O4`)?.x||.15)*2.5),.16,.28);c=t=>X(e+.04*((t-440)/300),.14,.3),l=.02,u=.94,d=1.56}else if(n===`soot-aluminosilicate`){let e=X(.24*(1-(t.find(e=>e.c.key===`C`)?.x||.2)*2.6),.07,.15);c=t=>X(e+.03*((t-450)/300),.06,.16),l=.05,u=.88,d=1.65}else c=e=>X(.065+.125*X((e-410)/310,0,1)**1.5,.05,.22),l=0,u=.88,d=1.53;let f=i(c),p=[_(f.r),_(f.g),_(f.b)],m=Ie(d);return{albedoLinear:p,f0Rgb:l>.35?[X(m+l*.24,.04,.45),X(m+l*.26,.04,.48),X(m+l*.28,.04,.5)]:[m,m,m],nRgb:[d,d,d],kRgb:[.02,.02,.02],metallic:l,roughness:u,ior:d,transmission:0,pbrSource:`gate1-2-cie1931-kubelka-munk:${n}`}}if(r===`layered-graphite`||r===`porous-coal`){let e=r===`porous-coal`||o===`matte-coal`,n=X(t[0].c.pbr?.ior||2.4,1.8,2.7),a=e?.06:.13,s=i(e=>a*(.94+.12*((700-e)/320))),c=[_(s.r),_(s.g),_(s.b)],l=X(Ie(n)*(e?.45:.72),.04,.18);return{albedoLinear:c,f0Rgb:[l*.96,l,l*1.08],nRgb:[n,n,n],kRgb:[.65,.65,.65],metallic:e?.08:.26,roughness:e?.82:.6,ior:n,transmission:0,pbrSource:`gate1-carbon-pi-band-semimetal`}}if(r===`covalent-carbide`){let e=i(e=>X(.065+.055*X((620-e)/240,0,1)**1.4,.04,.15));return{albedoLinear:[_(e.r),_(e.g),_(e.b)],f0Rgb:[.1,.13,.2],nRgb:[2.3,2.35,2.5],kRgb:[.45,.42,.35],metallic:.32,roughness:.52,ior:2.35,transmission:0,pbrSource:`gate1-b4c-covalent-semiconductor`}}if(r===`fluorite-oxide-fuel`){let e=t[0].c.pbr.f0Rgb,n=i(e=>X(.11+.04*((e-420)/300),.08,.18));return{albedoLinear:[_(n.r),_(n.g),_(n.b)],f0Rgb:[X(e[0]*.22,.12,.28),X(e[1]*.2,.11,.25),X(e[2]*.18,.1,.23)],nRgb:[2.35,2.38,2.42],kRgb:[.22,.24,.28],metallic:.38,roughness:.44,ior:2.38,transmission:0,pbrSource:`gate1-uo2-mott-fluorite`}}if(r===`ionic-eutectic-salt`){let e=i(e=>X(.32+.52*Math.exp(-(((e-485)/115)**2)),.18,.9)),t=[_(e.r),_(e.g),_(e.b)],n=1.35,r=Ie(n);return{albedoLinear:t,f0Rgb:[r,r,r],nRgb:[n,n,n],kRgb:[.002,.002,.002],metallic:.04,roughness:.22,ior:n,transmission:.65,pbrSource:`gate1-flibe-fluoride-crystal`}}if(r===`fluid`||r===`vapor-mie`){let e=t[0].c.pbr?.ior||1.333,n=Ie(e);if(r===`vapor-mie`){let e=i(()=>.91);return{albedoLinear:[_(e.r),_(e.g),_(e.b)],f0Rgb:[n,n,n],nRgb:[1.05,1.05,1.05],kRgb:[0,0,0],metallic:0,roughness:.35,ior:1.05,transmission:.45,pbrSource:`gate2-h2o-mie-vapor`}}let a=i(e=>X(.1+.72*Math.exp(-2.8*X((e-470)/230,0,1)**2.1),.08,.88));return{albedoLinear:[_(a.r),_(a.g),_(a.b)],f0Rgb:[n,n,n],nRgb:[e,e,e],kRgb:[0,0,0],metallic:.04,roughness:.16,ior:e,transmission:.8,pbrSource:`gate2-h2o-oh-overtone-beer-lambert`}}let s=[0,0,0],c=[0,0,0],u=[0,0,0],d=[0,0,0],f=0,p=0;for(let e of t){let t=e.x,n=e.c.pbr;for(let e=0;e<3;e+=1){let r=Number(n.nRgb?.[e]??1.5),i=Number(n.kRgb?.[e]??0);s[e]+=t*r,c[e]+=t*i,u[e]+=t*Number(n.f0Rgb?.[e]??.5),d[e]+=t*Number(n.albedoLinear?.[e]??.5)}f+=t*Number(n.metallic??.85),p+=t}let m=p>1e-9?1/p:1;for(let e=0;e<3;e+=1)s[e]=X(s[e]*m,.05,8),c[e]=X(c[e]*m,0,12),u[e]=X(u[e]*m,.02,.99),d[e]=X(d[e]*m,.02,.99);let h=X(f*m,0,.98),g=o===`brushed-steel`?.52:o===`machined`&&t.length>1?.78:1,v=d.map(e=>X(e*g,.04,.98)),y=u.map(e=>X(e*(.65+.35*g),.04,.99)),b=o===`polished`?.18:o===`brushed-steel`?.38:r===`metallic-composite`?.36:X(t[0].c.pbr?.roughness||.24,.18,.42);return{albedoLinear:v,f0Rgb:y,nRgb:s,kRgb:c,metallic:o===`brushed-steel`?X(h*.74,.55,.82):h,roughness:b,ior:s[1],transmission:0,pbrSource:t.length===1?t[0].c.pbr.source:`gate1-complex-nk-alloy-homogenization`}}function Be(e,t,{debyeTempK:n,rho300OhmM:r,rhoSolid:i,molarMassKgMol:a}){let o=e.superconductorClass;if(!o)return{tc0K:0,bc2T:0};let s=t.find(e=>e.c.key===`Nb`)?.c||t[0].c,c=i/Math.max(.001,a)*Ne;if(o===`bcs-element`){let e=X(s.superconductingTcK||9.25,4,15),t=X(.18*e,.4,3);return{tc0K:Number(e.toFixed(2)),bc2T:Number(t.toFixed(2))}}if(o===`a15-intermetallic`){let e=.13,t=X(s.superconductingTcK||9,5,15),i=Math.log(Math.max(2,n/(1.45*t))),a=X(X((1.04+e*i)/Math.max(.25,i*(1-.62*e)-1.04),.65,1.35)*1.46,.9,2.1),o=-1.04*(1+a)/Math.max(.08,a-e*(1+.62*a)),l=X(n/1.45*Math.exp(o),10,25),u=Math.max(1.2,s.dosAtFermi*2.1)/Me,d=Math.PI*Math.PI/3*J*J*u*c*(1+a),f=3060*Math.max(12e-8,r*.26)*d*l,p=1.84*l*1.18,m=X(Math.min(f,p*1.08),16,36);return{tc0K:Number(l.toFixed(2)),bc2T:Number(m.toFixed(2))}}if(o===`bcc-alloy-sc`){let e=X(t.reduce((e,t)=>e+t.x*(t.c.dosAtFermi||1.1),0)*1,.75,2.2),i=X(.305+.22*e*(350/Math.max(180,n))**.35,.5,1.3),a=-1.04*(1+i)/Math.max(.08,i-.13*(1+.62*i)),o=X(n/1.45*Math.exp(a),5,14),s=e/Me,l=Math.PI*Math.PI/3*J*J*s*c*(1+i),u=3060*Math.max(45e-8,r*.82)*l*o,d=1.84*o,f=X(Math.min(u,d*.95),9,20);return{tc0K:Number(o.toFixed(2)),bc2T:Number(f.toFixed(2))}}if(o===`cuprate-hts`){let e=t.find(e=>e.c.key===`Cu`)?.c||t[0].c,n=X(e.dftUHubbardEv||7.5,5.5,9.5),r=.48,i=X(4*r*r/n*.064*Me/J,65,110),a=Math.sqrt(2*(e.fermiEnergyEv*Me)/91093837e-38)*.082,o=2.14*J*i,s=X(je*a/(Math.PI*o),1.1e-9,3.2e-9),c=X(Fe/(2*Math.PI*s*s)*.42,22,95);return{tc0K:Number(i.toFixed(2)),bc2T:Number(c.toFixed(2))}}return{tc0K:0,bc2T:0}}var Ve=Object.freeze({"316ln":`Fe70Cr19Ni11`,steel316ln:`Fe70Cr19Ni11`,hastelloyn:`Ni71Mo16Cr7Fe5`,"zr2.5nb":`Zr97_5Nb2_5`,zr25nb:`Zr97_5Nb2_5`});function He(e){let n=!!(e&&typeof e==`object`&&e.composition),r=!n&&typeof e==`string`?T(e):``,i=!n&&(typeof e==`number`?!Number.isFinite(e)||Math.trunc(e)<1||Math.trunc(e)>118:typeof e==`string`?!r||N(r):!0),a=n?``:i?`Fe`:typeof e==`number`?String(Math.trunc(e)):String(e).trim(),o=n?``:T(a)||a,s=ie(o),c=n?``:o.toLowerCase(),l=n?null:s?o:Ve[c]||o,u=n?e:Q[a]||Q[l]||(s?null:Q[Object.keys(Q).find(e=>e.toLowerCase()===String(l||``).trim().toLowerCase())])||null;if(!u){let e=o||`Fe`,t=e.toLowerCase(),n=!ie(e)&&(ee(e)||k(e)||te(e)||[`h2o`,`ch4`,`nh3`,`co2`,`h2so4`].includes(t))?`raw:${t}`:`raw:${e}`;if(Le.has(n))return Le.get(n);let r=Re(e),i=r.crystalStructure.includes(`fcc`)?.0022:r.crystalStructure.includes(`hcp`)?.0035:.0034,a=6e10*(Math.max(5e9,r.shearModulusPa)/6e10)**.72,s=X((Math.max(700,r.meltTempK)/1800)**.78,.72,1.85),c=Number(X(a*i*s*1e-6,40,950).toFixed(1)),l=X((3*r.bulkModulusPa-2*r.shearModulusPa)/Math.max(1e6,2*(3*r.bulkModulusPa+r.shearModulusPa)),.08,.46),u=r.bulkModulusPa/Math.max(1e6,r.shearModulusPa),d=r.isMetal?Math.max(u,2.05):Math.min(u,1.52),f=D({bulkModulusPa:r.bulkModulusPa,densityKgPerM3:r.rhoSolid,pughRatio:d,isMetal:r.isMetal,meltTempK:r.meltTempK,boilTempK:r.boilTempK,heatCapacityJPerKgK:r.cpJKgK}),p=X(Number(r.cohesiveEv)||3.5,.3,14),m=X((r.youngsModulusPa/35e9)**.26,.42,2.35),h=d>=1.75?9.5+6*(d-1.75):.58+.28*d,g=X(.42*(p/3.5)**.55*(r.shearModulusPa/2e10)**.22*h,.28,14),_=X(r.isMetal?.32*(r.shearModulusPa/25e9)**.3*Math.max(.45,2.6-.35*d):g*1.45,.18,4.5),v=X((298.15/Math.max(20,r.meltTempK)-.78)/.22,0,1),y=X(r.isMetal?.48-.14*X(r.rhoSolid/2e4,0,1):.56,.24,.72),b=X((r.isMetal?.35:.46)*(1-.76*v),.09,.75),x=Object.freeze({...r.dyn,schema:q,engineeringId:e,formula:r.dyn.key,crystalStructure:r.crystalStructure,rhoSolid:Number(r.rhoSolid.toFixed(1)),rhoLiquid:Number(r.rhoLiquid.toFixed(1)),bulkModulusPa:r.bulkModulusPa,shearModulusPa:r.shearModulusPa,youngsModulusPa:r.youngsModulusPa,youngsGPa:Number((r.youngsModulusPa*1e-9).toFixed(2)),poissonRatio:Number(l.toFixed(3)),pughRatio:Number(d.toFixed(3)),isDuctile:d>=1.75,youngsEffNorm:Number(m.toFixed(4)),fractureStressNorm:Number(g.toFixed(4)),yieldStressNorm:Number(_.toFixed(4)),restitution:Number(y.toFixed(4)),frictionMu:Number(b.toFixed(4)),gruneisenGamma:Number(f.gamma0.toFixed(3)),hugoniotSlopeS:Number(f.s.toFixed(3)),bulkSoundSpeedMS:Number(f.c0.toFixed(1)),meltTempK:Number(r.meltTempK.toFixed(1)),boilTempK:Number(r.boilTempK.toFixed(1)),cpJKgK:Number(r.cpJKgK.toFixed(1)),thermalCondWMK:Number(r.thermalCondWMK.toFixed(2)),latentHeatFusionJKg:Number(r.latentHeatFusionJKg.toFixed(0)),latentHeatVapJKg:Number(X(r.latentHeatVapJKg||10.5*Ae*r.boilTempK/Math.max(.004,r.molarMassKgMol/Math.max(1,r.atomsPerConstituent)),4e5,25e6).toFixed(0)),thermalExpK1:Number(X(f.gamma0*r.rhoSolid*r.cpJKgK/(3*Math.max(1e9,r.bulkModulusPa)),32e-7,26e-5).toExponential(3)),electricalConductivitySPerM:r.electricalConductivitySPerM,electricalResistivityOhmM:r.electricalResistivityOhmM,staticDielectricConstant:r.staticDielectricConstant,magneticSusceptibilitySi:r.magneticSusceptibilitySi,relativePermeability:r.relativePermeability,magneticPhase:r.magneticPhase,curieOrNeelTempK:r.curieOrNeelTempK,yieldMPa:c,debyeTempK:Number(r.debyeTempK.toFixed(1)),tc0K:Number((r.superconductingTcK||0).toFixed(2)),bc2T:Number((r.superconductingTcK>0?X(.18*r.superconductingTcK,.2,3):0).toFixed(2)),molarMassKgMol:r.molarMassKgMol,meanAtomicMassKgMol:r.molarMassKgMol/Math.max(1,r.atomsPerConstituent),constituents:Object.freeze([{key:r.key,moleFrac:1}]),derivationLaw:`gate1-2-single-constituent-peierls`,source:`ulg-gate1-2-banks`,scientificValidation:!1});return Le.set(n,x),x}let d=`rec:${u.id}`;if(!n&&Le.has(d))return Le.get(d);let f=Object.entries(u.composition||{}).filter(([,e])=>Number(e)>0);if(f.length===0)return He(`Fe`);let p=f.reduce((e,[,t])=>e+Number(t),0)||1,m=f.map(([e,t])=>({sym:e,x:Number(t)/p,c:Re(e)})),h=m.reduce((e,t)=>e+t.x*t.c.molarMassKgMol,0),g=m.reduce((e,t)=>e+t.x*t.c.atomsPerConstituent,0)||1,_=h/Math.max(1,g);for(let e of m)e.w=e.x*e.c.molarMassKgMol/Math.max(1e-6,h);let v=u.bondClass===`fluorite-oxide-fuel`||u.bondClass===`covalent-carbide`||u.bondClass===`ionic-eutectic-salt`||u.bondClass===`cuprate-ceramic`||u.bondClass===`oxide-enamel`||u.bondClass===`organic-char`||u.bondClass===`fluid`||u.bondClass===`vapor-mie`||u.superconductorClass===`a15-intermetallic`,y=u.formula?re(u.formula):null,b=v&&y&&y.totalAtoms>=1?y.molarMassKgMol:h,x=b,S=0;for(let e of m){let t=e.c.rhoSolid;e.c.isVolatileGasElem&&(t=u.bondClass===`fluorite-oxide-fuel`||u.bondClass===`cuprate-ceramic`||u.bondClass===`oxide-enamel`||u.bondClass===`ceramic-mineral`?Math.max(e.c.rhoSolid,2650):u.bondClass===`ionic-eutectic-salt`?Math.max(e.c.rhoSolid,3450):Math.max(e.c.rhoSolid,1450)),S+=e.w/Math.max(150,t)}let C=1/Math.max(1e-6,S),w=u.bondClass===`covalent-carbide`?1.07:u.bondClass===`fluorite-oxide-fuel`?1.02:u.bondClass===`ionic-eutectic-salt`?1.04:u.bondClass===`cuprate-ceramic`?1.55:u.bondClass===`porous-coal`?.62:u.bondClass===`organic-char`?.5:1,E=u.bondClass===`organic-char`?X(C*w,650,1050):X(C*w,450,22e3),O=u.bondClass===`fluid`?m[0].c.rhoLiquid:X(E*(u.bondClass===`ionic-eutectic-salt`?.91:.9),400,2e4),A=0;for(let e of m)e.vol=e.w/Math.max(400,e.c.isVolatileGasElem?2600:e.c.rhoSolid),A+=e.vol;for(let e of m)e.v=e.vol/Math.max(1e-9,A);let j=0,ne=0,M=0,P=0;for(let e of m){let t=e.c.isVolatileGasElem?115e9:e.c.bulkModulusPa,n=e.c.isVolatileGasElem?52e9:e.c.shearModulusPa;j+=e.v*t,ne+=e.v/Math.max(1e8,t),M+=e.v*n,P+=e.v/Math.max(5e7,n)}let F=X(.5*(j+1/Math.max(1e-15,ne)),1e9,5e11),I=X(.5*(M+1/Math.max(1e-15,P)),5e8,35e10);if(u.bondClass===`layered-graphite`||u.bondClass===`porous-coal`){let e=u.bondClass===`porous-coal`?.04:.14;F=X(F*e,4e9,45e9),I=X(e*.55*I,18e8,22e9)}else if(u.bondClass===`organic-char`){let e=X(E/1500,.35,.85),t=e*e*.14;F=X(F*t,45e8,18e9),I=X(I*t*.5,15e8,85e8)}else u.bondClass===`ionic-eutectic-salt`?(F=X(F*.42,14e9,45e9),I=X(I*.32,6e9,22e9)):u.bondClass===`covalent-carbide`?(F=X(F*.56,16e10,29e10),I=X(I*.56,11e10,2e11)):u.bondClass===`ceramic-mineral`?(F=X(F*.42,18e9,85e9),I=X(I*.42,1e10,48e9)):u.bondClass===`oxide-enamel`?(F=X(F*.72,25e9,26e10),I=X(I*.72,12e9,13e10)):u.bondClass===`cuprate-ceramic`&&(F=X(F*1.92,6e10,15e10),I=X(I*1.92,28e9,75e9));let ae=9*F*I/Math.max(1e6,3*F+I),oe=X((3*F-2*I)/Math.max(1e6,2*(3*F+I)),.08,.46),L=F/Math.max(1e6,I),R=m.reduce((e,t)=>t.x>e.x?t:e,m[0]),z=u.bondClass===`metallic`||u.bondClass===`metallic-alloy`||u.bondClass===`metallic-composite`,se;if(u.bondClass===`fluid`||u.bondClass===`vapor-mie`)se=1;else if(u.bondClass===`layered-graphite`||u.bondClass===`porous-coal`)se=X(I*.0082*1e-6,12,145);else if(u.bondClass===`organic-char`)se=X(I*.0125*1e-6,28,70);else if(!z)se=X(I*.0042*1e-6,45,420);else{let e=R.c.crystalStructure,t=e.includes(`fcc`)?.002:e.includes(`hcp`)?.0033:.0031,n=6e10*(Math.max(5e9,I)/6e10)**.72,r=X((Math.max(700,R.c.meltTempK)/1800)**.78,.72,1.85),i=n*t*r,a=0;for(let e of m){if(e===R)continue;let t=Math.abs(e.c.latticeConstantA-R.c.latticeConstantA)/Math.max(1.5,R.c.latticeConstantA),n=Math.abs(e.c.shearModulusPa-R.c.shearModulusPa)/Math.max(1e9,R.c.shearModulusPa),r=(n*n+16*t*t)**.75;a+=r*Math.sqrt(X(e.x,0,.5))}let o=.0034*n*Math.min(.45,a),s=u.superconductorClass===`a15-intermetallic`?1.24:1;se=X((i+o)*s*1e-6,75,780)}let ce;ce=u.bondClass===`ionic-eutectic-salt`?X(4.05*Ae/Math.max(.006,_),850,2650):X(m.reduce((e,t)=>e+t.w*t.c.cpJKgK,0),120,4600);let le=Math.sqrt((F+4/3*I)/Math.max(200,E)),ue=Math.sqrt(I/Math.max(200,E)),de=Math.cbrt(3/(1/le**3+2/ue**3)),B=E/Math.max(.004,_)*Ne,V=X(je/J*Math.cbrt(6*Math.PI*Math.PI*B)*de,120,1650),H,U;if(z){let e=m.filter(e=>e.c.isMetal),t=e.reduce((e,t)=>e+t.x,0)||1,n=e.length>0?e.reduce((e,n)=>e+n.x/t*n.c.electricalResistivityOhmM,0):m.reduce((e,t)=>e+t.x*t.c.electricalResistivityOhmM,0),r=0;for(let e=0;e<m.length;e+=1)for(let t=e+1;t<m.length;t+=1){let n=m[e],i=m[t],a=Math.abs((n.c.Z||26)-(i.c.Z||14)),o=a*a/(1+a/4.2*(a/4.2)),s=!n.c.isMetal||!i.c.isMetal,c=u.superconductorClass===`a15-intermetallic`&&(n.c.isTransitionSolid&&i.c.pOcc>0||i.c.isTransitionSolid&&n.c.pOcc>0),l=n.c.isTransitionSolid&&i.c.isTransitionSolid;r+=(s?15e-7:c?135e-8:l?82e-8:21e-8)*n.x*i.x*(s?4.5:c?4.2:Math.max(1,o))}H=X(1/Math.max(15e-9,n+r),25e4,8e7),U=m.length===1?m[0].c.thermalCondWMK:X(Pe*H*298.15+5.5,6,380)}else if(u.bondClass===`layered-graphite`)H=11e4,U=98;else if(u.bondClass===`porous-coal`)H=100,U=.45;else if(u.bondClass===`ionic-eutectic-salt`)H=X(2.2/Math.max(.006,_),80,350),U=Number(X(3*J*Math.cbrt(B*B)*de*.595,.45,1.8).toFixed(2));else if(u.bondClass===`fluid`||u.bondClass===`vapor-mie`)H=m[0].c.electricalConductivitySPerM,U=m[0].c.thermalCondWMK;else{H=u.bondClass===`cuprate-ceramic`?25e4:u.bondClass===`covalent-carbide`?120:u.bondClass===`fluorite-oxide-fuel`?.001:u.bondClass===`oxide-enamel`?u.opticalChromophore===`magnetite-ivct`?12e3:1e-5:u.bondClass===`organic-char`?1e-9:1e-6;let e=Math.cbrt(1/Math.max(1e24,B))*1e10,t=u.bondClass===`covalent-carbide`?1.45:u.bondClass===`fluorite-oxide-fuel`?1.85:u.bondClass===`organic-char`?2.8:u.bondClass===`ceramic-mineral`?1.95:1.75,n=u.bondClass===`covalent-carbide`?15:u.bondClass===`oxide-enamel`?10:u.bondClass===`fluorite-oxide-fuel`?3:u.bondClass===`cuprate-ceramic`?13:8,r=X(_*1e3,6,95),i=(u.bondClass===`ceramic-mineral`?.55:u.bondClass===`organic-char`?.14:.72)*(304e-8*r*e*V**3)/(t*t*300*n**(2/3)),a=.4*J*Math.cbrt(B*B)*de,o=u.bondClass===`cuprate-ceramic`?Pe*H*298.15:0;U=X(Math.max(i,a)+o,.05,38)}let W,G,fe;if(u.bondClass===`ionic-eutectic-salt`){let e=m.filter(e=>e.c.isElement&&e.c.sOcc===1&&e.c.pOcc===0&&e.c.dOcc===0),t=m.filter(e=>e.c.isElement&&e.c.sOcc===2&&e.c.pOcc===0&&e.c.dOcc===0),n=e.reduce((e,t)=>e+t.x,0),r=t.reduce((e,t)=>e+t.x,0),i=Math.max(1e-6,n+r),a=n>0?X(n/i,.25,.92):.667,o=n>0?e.reduce((e,t)=>e+t.x/n*t.c.meltTempK,0):454,s=r>0?t.reduce((e,t)=>e+t.x/r*t.c.meltTempK,0):1560,c=X(o*2.46,900,1280),l=X(s*.53,720,960),u=2.9*Ae*c,d=e.length>1?Math.max(...e.map(e=>e.x/i)):a,f=r>0?34e-5:18e-5,p=1/c-Ae/u*Math.log(X(d,.25,.9))+f;W=Number(X(1/p,620,860).toFixed(1)),G=Number(X(W*2.32,1450,1900).toFixed(1));let h=.72*u*n+.85*Ae*l*r;fe=Number(X(h/Math.max(.004,_),15e4,65e4).toFixed(0))}else if(u.bondClass===`fluorite-oxide-fuel`)W=X((m.find(e=>e.c.isElement&&!e.c.isVolatileGasElem)?.c||m[0].c).meltTempK*2.28,2500,3450),G=X(W*1.24,3200,4400),fe=X(ce*W*.28,18e4,4e5);else if(u.bondClass===`covalent-carbide`)W=X(m.reduce((e,t)=>e+t.x*t.c.meltTempK,0)*1.06,2400,3050),G=X(W*1.38,3400,4400),fe=X(ce*W*.25,35e4,12e5);else if(u.bondClass===`porous-coal`)W=680,G=1150,fe=25e4;else if(u.bondClass===`organic-char`)W=610,G=860,fe=18e4;else if(u.bondClass===`fluid`||u.bondClass===`vapor-mie`)W=m[0].c.meltTempK,G=m[0].c.boilTempK,fe=m[0].c.latentHeatFusionJKg;else{let e=m.filter(e=>!e.c.isVolatileGasElem),t=e.length>0?e:m,n=t.reduce((e,t)=>e+t.x,0)||1,r=t.reduce((e,t)=>e+t.x/n*t.c.meltTempK,0),i=0;for(let e=0;e<t.length;e+=1)for(let r=e+1;r<t.length;r+=1)i+=t[e].x/n*(t[r].x/n)*Math.abs(t[e].c.meltTempK-t[r].c.meltTempK)*.22;W=X(r-i,200,3950);let a=t.reduce((e,t)=>e+t.x/n*t.c.boilTempK,0);G=X(Math.max(W+250,a),W+250,6400),fe=X(m.reduce((e,t)=>e+t.w*t.c.latentHeatFusionJKg,0),3e4,2e6)}let pe=u.bondClass===`fluid`||u.bondClass===`vapor-mie`?X(m.reduce((e,t)=>e+t.x*t.c.debyeTempK,0),80,1800):V,me=1/Math.max(1e-12,H),he=Be(u,m,{debyeTempK:pe,rho300OhmM:me,rhoSolid:E,molarMassKgMol:_}),ge=ze(u,m,{rhoSolid:E,meltTempK:W}),K=ge.metallic>=.45,_e=K?Math.max(L,2.05):Math.min(L,1.52),ve=D({bulkModulusPa:F,densityKgPerM3:E,pughRatio:_e,isMetal:K,meltTempK:W,boilTempK:G,heatCapacityJPerKgK:ce}),ye=X(m.reduce((e,t)=>e+t.x*t.c.cohesiveEv,0),.3,14),be=X((ae/35e9)**.26,.42,2.35),xe=_e>=1.75?9.5+6*(_e-1.75):.58+.28*_e,Se=X(.42*(ye/3.5)**.55*(I/2e10)**.22*xe,.28,14),Ce=X(K?.32*(I/25e9)**.3*Math.max(.45,2.6-.35*_e):Se*1.45,.18,4.5),we=X((298.15/Math.max(20,W)-.78)/.22,0,1),Te=X(K?.48-.14*X(E/2e4,0,1):.56,.24,.72),Ee=X((K?.35:.46)*(1-.76*we),.09,.75),De=u.bondClass===`ionic-eutectic-salt`?Number(X(.0024*Math.sqrt(_*1e3*W)*.032,.002,.025).toFixed(5)):X(m.reduce((e,t)=>e+t.x*t.c.viscLiquidPaS,0),3e-4,.05),Oe=X(m.reduce((e,t)=>e+t.x*t.c.surfaceTensionNM,0),.04,2.5),ke=u.bondClass===`fluid`||u.bondClass===`vapor-mie`||u.bondClass===`molecular-covalent`?m.length===1&&m[0].c.latentHeatVapJKg>1e5?m[0].c.latentHeatVapJKg:10.5*Ae*G/Math.max(.01,b):u.bondClass===`ionic-eutectic-salt`?22*Ae*G/Math.max(.02,b):10.5*Ae*G/Math.max(.004,_),Me=Number(X(ke,4e5,25e6).toFixed(0)),Fe=R.c.magneticPhase,Y=R.c.curieOrNeelTempK,Z=m.reduce((e,t)=>e+t.x*t.c.magneticSusceptibilitySi,0);if(z){let e=m.reduce((e,t)=>e+(t.c.magneticPhase===`ferromagnetic`?0:t.x),0);R.c.magneticPhase===`ferromagnetic`&&e>=.18?(Fe=`paramagnetic`,Y=0,Z=.002):Fe!==`ferromagnetic`&&(Y=0,Z=X(Z,-2e-4,.005))}else if(u.opticalChromophore===`magnetite-ivct`)Fe=`ferrimagnetic`,Y=858,Z=4;else{let e=m.some(e=>e.c.isTransitionSolid||e.c.Z>=58);Fe=e?`paramagnetic`:`diamagnetic`,Y=0,Z=e?.0012:-12e-6}let Ie=Math.max(1e-4,1+Z),Ue=Object.freeze({schema:q,engineeringId:u.id,key:u.formula,lookupKey:String(u.id||u.formula||`custom`).toLowerCase(),formula:u.formula,name:u.name,family:m.length===1?m[0].c.isElement?`element`:`compound`:`engineering-alloy`,bondClass:u.bondClass,isotopicEnrichment:u.isotopicEnrichment||null,crystalStructure:R.c.crystalStructure,molarMassKgMol:Number(x.toFixed(6)),meanAtomicMassKgMol:Number(_.toFixed(6)),rhoSolid:Number(E.toFixed(1)),rhoLiquid:Number(O.toFixed(1)),bulkModulusPa:F,shearModulusPa:I,youngsModulusPa:ae,youngsGPa:Number((ae*1e-9).toFixed(2)),poissonRatio:Number(oe.toFixed(3)),pughRatio:Number(_e.toFixed(3)),isDuctile:_e>=1.75,isMetal:K,cohesiveEv:Number(ye.toFixed(3)),yieldMPa:Number(se.toFixed(1)),meltTempK:Number(W.toFixed(1)),boilTempK:Number(G.toFixed(1)),cpJKgK:Number(ce.toFixed(1)),thermalCondWMK:Number(U.toFixed(2)),latentHeatFusionJKg:Number(fe.toFixed(0)),latentHeatVapJKg:Me,thermalExpK1:Number(X(ve.gamma0*E*ce/(3*Math.max(1e9,F)),32e-7,26e-5).toExponential(3)),viscLiquidPaS:Number(De.toFixed(5)),surfaceTensionNM:Number(Oe.toFixed(4)),debyeTempK:Number(pe.toFixed(1)),tc0K:he.tc0K,bc2T:he.bc2T,electricalConductivitySPerM:H,electricalResistivityOhmM:me,staticDielectricConstant:m.reduce((e,t)=>e+t.x*t.c.staticDielectricConstant,0),magneticSusceptibilitySi:Z,relativePermeability:Ie,magneticPhase:Fe,curieOrNeelTempK:Y,youngsEffNorm:Number(be.toFixed(4)),fractureStressNorm:Number(Se.toFixed(4)),yieldStressNorm:Number(Ce.toFixed(4)),druckerPragerMu:K?.14:.52,contactAngleCos:K?.38:u.bondClass===`layered-graphite`||u.bondClass===`porous-coal`?-.45:.52,gruneisenGamma:Number(ve.gamma0.toFixed(3)),hugoniotSlopeS:Number(ve.s.toFixed(3)),bulkSoundSpeedMS:Number(ve.c0.toFixed(1)),restitution:Number(Te.toFixed(3)),frictionMu:Number(Ee.toFixed(3)),albedoLinear:Object.freeze(ge.albedoLinear),f0Rgb:Object.freeze(ge.f0Rgb),nRgb:Object.freeze(ge.nRgb),kRgb:Object.freeze(ge.kRgb),metallic:Number(ge.metallic.toFixed(3)),roughness:Number(ge.roughness.toFixed(3)),ior:Number(ge.ior.toFixed(3)),transmission:Number(ge.transmission.toFixed(3)),pbrSource:ge.pbrSource,constituents:Object.freeze(m.map(e=>Object.freeze({key:e.c.key,moleFrac:Number(e.x.toFixed(4)),massFrac:Number(e.w.toFixed(4))}))),derivationLaw:`vegard-vrh-fleischer-nordheim-wf-mcmillan-cie1931`,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,source:`ulg-gate1-2-homogenized-engineering-material`,scientificValidation:!1});return n||Le.set(d,Ue),Ue}function Ue({shape:e=`cylinder`,materialId:t=`Fe97Ni3`,radiusM:n=.5,innerRadiusM:r=0,lengthM:i=1,widthM:a=.2,heightM:o=.2,fillFactor:s=1,count:c=1}={}){let l=He(t),u=l.rhoSolid,d=Math.max(1,Number(c)||1),f=X(Number(s)||1,.05,1),p=0,m=0,h=0;if(e===`cylinder`||e===`ring`){let e=Math.max(.001,Number(n)||.5),t=X(Number(r)||0,0,e*.99),a=Math.max(.001,Number(i)||1);p=Math.PI*(e*e-t*t)*a*f;let o=p*u;m=.5*o*(e*e+t*t),h=.25*o*(e*e+t*t)+1/12*o*a*a}else{let e=Math.max(.001,Number(i)||1),t=Math.max(.001,Number(a)||.2),n=Math.max(.001,Number(o)||.2);p=e*t*n*f;let r=p*u;m=1/12*r*(t*t+n*n),h=1/12*r*(e*e+n*n)}return Object.freeze({materialId:l.engineeringId,rhoSolidKgM3:u,volumeM3:p*d,massKg:p*u*d,iAxisKgM2:m*d,iTransKgM2:h*d})}function We(){let e=b(`H2O`,373.15,101325),t=re(`H2O`).molarMassKgMol,n=Ae/Math.max(1e-4,t);return Object.freeze({molarMassKgMol:t,rSteamJKgK:Number(n.toFixed(3)),tBoil1AtmK:e.tBoilK,tCritK:e.tCritK,tTripleK:e.tTripleK,pTriplePa:e.pTriplePa,latentHeatVap1AtmJPerKg:e.latentHeatVapJPerKg,cpLiquidJKgK:e.cpJPerKgK,source:e.source})}export{W as _,Ee as a,L as c,pe as d,fe as f,V as g,G as h,Te as i,oe as l,de as m,He as n,De as o,B as p,We as r,ke as s,Ue as t,me as u};