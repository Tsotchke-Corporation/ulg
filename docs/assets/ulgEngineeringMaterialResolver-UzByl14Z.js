import{Ua as e}from"./src-CRkCE8TS.js";import{E as t,M as n,Y as r,j as i,ot as a}from"./lawAdapterContract-Bnxs6_3s.js";import{_ as o,m as s}from"./webgpuComputeLayout-40Q0HyHX.js";import{A as c,B as l,P as u,S as d,T as f,U as p,V as m,_ as h,b as g,d as _,ft as v,h as y,j as b,m as x,o as S,v as ee,x as C,y as w,yt as T}from"./materialDynamicsBank-CicaSBAz.js";var E=`ulg.gpumath.molecular-dynamics-webgpu.v1`,D=Object.freeze({LENNARD_JONES:0,MORSE_EAM:1,STILLINGER_WEBER:2}),O=Object.freeze({EQUILIBRIUM:0,STRAIN:1,ACOUSTIC:2,SHEAR_NEMD:3,THERMAL_NEMD:4,SURFACE_SLAB:5}),k=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),A=10.1805057,te=8617333262e-14,j=128,M=131072,N=`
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
`;function P(e,{positions:t,velocities:n,boxLengthsA:r,potentialModel:i=D.LENNARD_JONES,epsilonEv:a=.0103,sigmaOrR0A:c=3.405,alphaOrLambda:l=1.5,rcutA:u=8.5,eamAEv:d=0,eamBeta:f=1.2,swGamma:p=1.2,dtFs:m=2,targetTemperatureK:h=0,thermostatCouplingFs:g=0,rNearestNeighborA:_=null,idealCoordination:v=null,meltingPointK:y=null,bulkModulusGPa:b=null,cohesiveEnergyEv:x=null,crystalStructure:S=null,gravityEnabled:ee=!1,gravityAccelInternal:C=null}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createMolecularDynamicsSessionWebGpu requires a live WebGPU GPUDevice`);let w=t instanceof Float32Array?t:Float32Array.from(t),T=n instanceof Float32Array?n:Float32Array.from(n),P=Math.floor(w.length/4);if(!(P>=2&&T.length===P*4))throw RangeError(`Invalid MD buffers: atomCount=${P}, velFloats=${T.length}`);let F=Number(e.limits?.maxStorageBufferBindingSize)||128*1024*1024;if(P*32>F)throw RangeError(`MD init_state (${P*32} B) exceeds device maxStorageBufferBindingSize (${F} B)`);let I=Array.isArray(r)?[Number(r[0]),Number(r[1]),Number(r[2])]:[Number(r),Number(r),Number(r)],L=String(S||``).toLowerCase(),R=Number.isFinite(Number(_))&&Number(_)>.8?Number(_):i===D.LENNARD_JONES?Number(c)*2**(1/6):Number(c),z=Number.isFinite(Number(v))&&Number(v)>=4?Number(v):L===`bcc`||L.startsWith(`cscl`)?14:L===`diamond`||L.startsWith(`zincblende`)||L.startsWith(`cristobalite`)?4:12,ne=Number.isFinite(Number(y))&&Number(y)>1?Number(y):Math.max(50,Number(h)||600),re=Number.isFinite(Number(b))&&Number(b)>.2?Number(b):Math.max(2,Math.min(350,Number(a)*160.22/Math.max(4,R**3)*28)),ie=Math.max(1,Number(T[3])||28),B=Number.isFinite(Number(x))&&Number(x)>.01?Number(x):Math.max(.04,Number(a)*6+Number(d)*1.6),V=P<=2e3?1e4:Math.max(10,Math.floor(2e7/P)),H=P<=2e3?1e4:Math.max(2,Math.floor(2e6/P)),U=P<=2e3?1e5:Math.max(10,Math.floor(2e7/P)),ae=P<=8e3?100:10,W=P<=4096?1:Math.max(2,Math.floor(P/4096)),oe=Math.ceil(P/W),se=[s(0,`uniform`),s(1,`storage`),s(2,`storage`),s(3,`storage`),s(4,`storage`),s(5,`read-only-storage`),s(6,`storage`),s(7,`storage`)],G=t=>o(e,{cacheKey:`ulg-gpumath-md-${t}.v6`,label:`ulg-gpumath-md-${t}`,code:N,entryPoint:t,bindings:se}),K=G(`reset_telemetry`),q=G(`clear_cell_list`),J=G(`build_cell_list`),ce=G(`apply_affine_strain`),le=G(`inject_acoustic_pulse`),ue=G(`vv_half_kick_drift`),de=G(`compute_eam_density`),fe=G(`compute_forces`),pe=G(`vv_second_kick_reduce`),Y=P*16,me=(t,n,r)=>{let i=e.createBuffer({label:t,size:Math.max(16,n?n.byteLength:Y),usage:r});return n&&e.queue.writeBuffer(i,0,n),i},he=e.createBuffer({label:`ulg-md-params`,size:176,usage:k.UNIFORM|k.COPY_DST}),ge=me(`ulg-md-pos`,w,k.STORAGE|k.COPY_DST|k.COPY_SRC),_e=me(`ulg-md-vel`,T,k.STORAGE|k.COPY_DST|k.COPY_SRC),X=me(`ulg-md-force`,new Float32Array(P*4),k.STORAGE|k.COPY_DST|k.COPY_SRC),ve=me(`ulg-md-unwrapped`,w,k.STORAGE|k.COPY_DST|k.COPY_SRC),Z=new Float32Array(P*8);Z.set(w,0),Z.set(T,P*4);let Q=me(`ulg-md-init-state`,Z,k.STORAGE|k.COPY_DST),ye=e.createBuffer({label:`ulg-md-telemetry`,size:j*4,usage:k.STORAGE|k.COPY_SRC}),be=e.createBuffer({label:`ulg-md-telemetry-read`,size:j*4,usage:k.MAP_READ|k.COPY_DST}),xe=Math.min(F,(M+P+64)*4),Se=Math.max(1,Math.min(M,Math.floor(xe/4)-P-16)),Ce=e.createBuffer({label:`ulg-md-linked-cell-grid`,size:Math.max(64,(Se+P+16)*4),usage:k.STORAGE}),we=e.createBindGroup({layout:fe.bindGroupLayout,entries:[he,ge,_e,X,ve,Q,ye,Ce].map((e,t)=>({binding:t,resource:{buffer:e}}))}),Te=Number(m)/A,$=[...I],Ee=Math.max(1,Number(h)||300),De=Ee*1.25,Oe=Math.max(1,Ee*.75),ke=0,Ae=0,je=!1,Me=O.EQUILIBRIUM,Ne=0,Pe=0,Fe=0,Ie=0,Le=0,Re=!!ee,ze=Number.isFinite(Number(C))&&Number(C)>0?Number(C):null,Be=1,Ve=0,He=null,Ue=!1,We=()=>{if(!Re)return 0;if(ze!=null)return ze*Be;let e=2*B/Math.max(1,ie*Math.max(12,I[1])),t=.14*B/Math.max(1,ie*Math.max(1.5,R));return Math.max(15e-6,Math.min(t,e))*Be},Ge=()=>{let e=Math.max(.5,Number(u)),t=Math.max(1,Math.floor(I[0]/e)),n=Math.max(1,Math.floor(I[1]/e)),r=Math.max(1,Math.floor(I[2]/e));if(t*n*r>Se){let e=Math.cbrt(Se/(t*n*r));for(t=Math.max(1,Math.floor(t*e)),n=Math.max(1,Math.floor(n*e)),r=Math.max(1,Math.floor(r*e));t*n*r>Se;)if(t>=n&&t>=r&&t>1)--t;else if(n>=r&&n>1)--n;else if(r>1)--r;else break}let i=t*n*r,a=+(P>=128&&i>=8);return{nx:t,ny:n,nz:r,totalCells:i,useCellList:a,nextBase:a?i:0}},Ke=({collectTelemetry:t=!1,scaleVel:n=1,useThermostat:r=!1,hotScale:o=1,coldScale:s=1,strainSx:_=1,strainSy:v=1,strainSz:y=1,shearXY:b=0,pulseAmp:x=0,pulsePol:S=0,dtScale:ee=1}={})=>{let C=Math.max(.05,Math.min(1,Number(ee)||1)),w=Number(m)*C,T=Te*C,E=Ge(),D=r?Math.max(.45,.28*R/Math.max(.02,T)):0,O=We(),k=Re&&O>0,A=Math.min(.85*R,.14*I[1]),te=k?.025*ie/Math.max(4e-4,T*T):0,j=new ArrayBuffer(176),M=!!r|(k?2:0)|(Me&15)<<8;return new Uint32Array(j,0,4).set([P,i,W,M]),new Float32Array(j,16,4).set([I[0],I[1],I[2],T]),new Float32Array(j,32,4).set([a,c,l,u]),new Float32Array(j,48,4).set([d,f,p,h]),new Float32Array(j,64,4).set([g>0?w/g:0,n,+!!t,Ne]),new Float32Array(j,80,4).set([o,s,_,v]),new Float32Array(j,96,4).set([y,b,x,S]),new Uint32Array(j,112,4).set([E.nx,E.ny,E.nz,E.nextBase]),new Float32Array(j,128,4).set([R,z,ne,D]),new Float32Array(j,144,4).set([V,H,U,ae]),new Float32Array(j,160,4).set([O,k?Ve:0,A,te]),e.queue.writeBuffer(he,0,j),E},qe=Math.ceil(P/64);function Je(e,t){t.nextBase>0&&(e.setPipeline(q.pipeline),e.dispatchWorkgroups(Math.max(1,Math.ceil(t.totalCells/64))),e.setPipeline(J.pipeline),e.dispatchWorkgroups(qe)),i===D.MORSE_EAM&&(e.setPipeline(de.pipeline),e.dispatchWorkgroups(qe)),e.setPipeline(fe.pipeline),e.dispatchWorkgroups(qe)}function Ye(e,{shearWallVel:t=0,thermalDeltaT:n=0}={}){Me=Math.max(0,Math.min(5,Math.trunc(Number(e)||0))),Ne=Number(t)||0,Pe=Number(n)||0}function Xe(e,{accelInternal:t=null,strength:n=null}={}){let r=!!e;return t!==void 0&&(ze=t!=null&&Number.isFinite(Number(t))&&Number(t)>0?Number(t):null),n!=null&&Number.isFinite(Number(n))&&Number(n)>0&&(Be=Math.max(.1,Math.min(5,Number(n)))),r!==Re&&(Re=r,Ve=0,je=!1),Ze()}function Ze(){let e=We(),t=e*(1e6/(A*A));return{enabled:Re,strength:Be,accelInternal:e,accelAPerPs2:t}}function Qe({strainX:t=0,strainY:n=0,strainZ:r=0,shearXY:i=0}={}){if(Ue)return;let a=Math.max(.82,Math.min(1.22,1+Number(t||0))),o=Math.max(.82,Math.min(1.22,1+Number(n||0))),s=Math.max(.82,Math.min(1.22,1+Number(r||0))),c=Math.max(-.22,Math.min(.22,Number(i||0))),l=Math.max($[0]*.78,Math.min($[0]*2.35,I[0]*a)),u=Math.max($[1]*.78,Math.min($[1]*2.35,I[1]*o)),d=Math.max($[2]*.78,Math.min($[2]*2.35,I[2]*s)),f=l/Math.max(1e-6,I[0]),p=u/Math.max(1e-6,I[1]),m=d/Math.max(1e-6,I[2]);I[0]=l,I[1]=u,I[2]=d,Fe=(I[0]-$[0])/Math.max(1e-6,$[0]),Ie=(I[1]-$[1])/Math.max(1e-6,$[1]),Le+=c,Ke({strainSx:f,strainSy:p,strainSz:m,shearXY:c});let h=e.createCommandEncoder({label:`ulg-md-apply-strain`}),g=h.beginComputePass();g.setBindGroup(0,we),g.setPipeline(ce.pipeline),g.dispatchWorkgroups(qe),g.end(),e.queue.submit([h.finish()]),je=!1}function $e({polarization:t=`longitudinal`,amplitude:n=.36}={}){if(Ue)return;let r=+(t===`transverse`);Ke({pulseAmp:Number(n)||.36,pulsePol:r});let i=e.createCommandEncoder({label:`ulg-md-inject-acoustic`}),a=i.beginComputePass();a.setBindGroup(0,we),a.setPipeline(le.pipeline),a.dispatchWorkgroups(qe),a.end(),e.queue.submit([i.finish()])}function et(){if(Ue)return;let t=e.createCommandEncoder({label:`ulg-md-reset-vacf`});t.copyBufferToBuffer(_e,0,Q,Y,Y),e.queue.submit([t.finish()])}function tt(){if(Ue)return;let t=e.createCommandEncoder({label:`ulg-md-reset-msd`});t.copyBufferToBuffer(ve,0,Q,0,Y),t.copyBufferToBuffer(_e,0,Q,Y,Y),e.queue.submit([t.finish()])}async function nt(t=10,{readTelemetry:n=!0,temperatureK:r=h,nptBarostatGPa:i=null,nonBlocking:a=!1,dtScale:o=1}={}){if(Ue)return null;if(n&&He){if(a)return null;try{await He}catch{}if(Ue)return null}let s=Math.max(1,Math.trunc(Number(t))),c=Math.max(.05,Math.min(1,Number(o)||1)),l=Number(m)*c,d=Number(r)>0&&Number(g)>0,f=1;if(d&&Ee>0){let e=Math.max(1,Number(r)),t=Math.max(l,Number(g)),n=Math.exp(-(s*l)/t),i=e+(Ee-e)*n;f=Math.max(.15,Math.min(6,i/Math.max(.5,Ee)))**(.5/s)}let p=Math.max(5,Number(r)||300),_=Math.max(10,Math.min(p*.65,Pe||p*.35)),v=p+_,y=Math.max(5,p-_),b=Math.max(1,Math.min(s,14)),x=Math.max(.5,Math.min(2.8,v/Math.max(10,De))),S=Math.max(.3,Math.min(1.6,y/Math.max(10,Oe))),ee=Math.max(.96,Math.min(1.018,x**(.5/b))),C=Math.max(.955,Math.min(1.015,S**(.5/b)));if(!je||s>1){let t=e.createCommandEncoder({label:`ulg-md-batch-${s}`});if(!je){let e=Ke({collectTelemetry:!1,scaleVel:1,useThermostat:!1,hotScale:1,coldScale:1,dtScale:c}),n=t.beginComputePass({label:`ulg-md-init-forces`});n.setBindGroup(0,we),Je(n,e),n.end(),je=!0}if(s>1){let e=Ke({collectTelemetry:!1,scaleVel:f,useThermostat:d,hotScale:ee,coldScale:C,dtScale:c}),n=t.beginComputePass({label:`ulg-md-steps-loop`});n.setBindGroup(0,we);for(let t=0;t<s-1;t+=1)n.setPipeline(ue.pipeline),n.dispatchWorkgroups(qe),Je(n,e),n.setPipeline(pe.pipeline),n.dispatchWorkgroups(qe);n.end()}e.queue.submit([t.finish()])}let w=e.createCommandEncoder({label:`ulg-md-final-step`}),T=Ke({collectTelemetry:n,scaleVel:f,useThermostat:d,hotScale:ee,coldScale:C,dtScale:c}),D=w.beginComputePass({label:`ulg-md-final-pass`});if(D.setBindGroup(0,we),n&&(D.setPipeline(K.pipeline),D.dispatchWorkgroups(2)),D.setPipeline(ue.pipeline),D.dispatchWorkgroups(qe),Je(D,T),D.setPipeline(pe.pipeline),D.dispatchWorkgroups(qe),D.end(),n&&w.copyBufferToBuffer(ye,0,be,0,j*4),e.queue.submit([w.finish()]),ke+=s,Ae+=s*l,!n)return null;let A=(async()=>{if(await be.mapAsync(k.MAP_READ),Ue){try{be.unmap()}catch{}return null}let e=new Int32Array(be.getMappedRange().slice(0,j*4));be.unmap();let t=e[0]/V,n=e[1]/V,r=t+n,a=e[2]/V,o=e[3]/(H*P),s=[e[4]/V,e[5]/V,e[6]/V],c=I[0]*I[1]*I[2],d=Math.max(1,3*P-3),f=P*ie,p=s[1]/Math.max(1e-6,f),m=Re?.5*(s[0]*s[0]+s[1]*s[1]+s[2]*s[2])/Math.max(1e-6,f):0,h=2*Math.max(1e-9,t-m)/(d*te);Ee=Number.isFinite(h)&&h>0?h:Ee,Ve=Re&&Number.isFinite(p)?p:0;let g=160.2176634,_=(2*t+a)/(3*c)*g,v=[e[7]/V/c*g,e[8]/V/c*g,e[9]/V/c*g],y=[(e[13]/V+e[10]/V)/c*g,(e[14]/V+e[11]/V)/c*g,(e[15]/V+e[12]/V)/c*g],b=Math.max(0,.5*I[2]*(.5*(y[0]+y[1])-y[2])*.1),x=e[81]/U,S=x>1e-6?Math.max(-1.2,Math.min(1.2,e[80]/U/x)):0,ee=e[82]/U,C=e[83]/U,w=e[116]/(ae*P),D=Math.max(0,e[117]),A=Math.max(0,e[118]),M=Math.max(0,e[119]),N=e[120]/(ae*P),F=Ze(),L=D/P,ne=A/P,B=M/P,W=Math.sqrt(Math.max(0,o))/Math.max(1.2,R),se=`solid`;B>=.45?se=`vapor`:B>=.18&&ne+L>=.25?se=`boiling`:(ne>=L||W>=.28)&&(se=`liquid`);let G=new Float32Array(8),K=new Float32Array(8),q=new Float32Array(8),J=new Float32Array(8);for(let t=0;t<8;t+=1){let n=84+t*4,r=Math.max(0,e[n]);G[t]=r,r>0&&(K[t]=2*(e[n+1]/V)/(3*r*te),q[t]=e[n+2]/V/r,J[t]=e[n+3]/V/r)}if(Me===O.THERMAL_NEMD){let e=(K[0]+K[1])*.5,t=(K[4]+K[5])*.5;e>1&&(De=e),t>1&&(Oe=t)}let ce=null;if(Me===O.SHEAR_NEMD&&Ne>1e-4){let e=Math.max(10,Math.abs(q[6]-q[1])*9822.7||2*Ne*9822.7)/Math.max(1e-10,I[1]*.65*1e-10),t=Math.abs(v[0])*1e9;e>1&&t>0&&(ce=t/e)}let le=null;if(Me===O.THERMAL_NEMD){let e=Math.max(1,Math.abs(K[0]-K[4])),t=Math.max(1e-10,.5*I[0]*1e-10),n=Math.max(1e-20,I[1]*I[2]*1e-20),r=.5*(Math.abs(ee)+Math.abs(C))*1602176634e-28/(2*n*Math.max(1e-16,l*1e-15));r>0&&(le=r/(e/t))}if(i!=null&&Number.isFinite(Number(i))){let e=Number(i),t=Math.max(5e-4,Math.min(.012,.065/Math.max(2,re)));if(Me===O.STRAIN){let n=Math.max(.99,Math.min(1.01,1+t*(y[1]-e))),r=Math.max(.99,Math.min(1.01,1+t*(y[2]-e)));(Math.abs(n-1)>1e-5||Math.abs(r-1)>1e-5)&&Qe({strainY:n-1,strainZ:r-1})}else{let n=Math.max(.985,Math.min(1.018,1+t*(_-e)));Math.abs(n-1)>1e-5&&Qe({strainX:n-1,strainY:n-1,strainZ:n-1})}}let ue=new Float32Array(64),de=u/64,fe=P/c;for(let t=0;t<64;t+=1){let n=(t+.5)*de,r=4*Math.PI*n*n*de,i=Math.max(1e-9,oe*fe*r);ue[t]=e[16+t]/i}let pe=c/Math.max(1e-6,$[0]*$[1]*$[2]),Y=Math.abs(Fe)>.005?Math.max(-.2,Math.min(.49,-Ie/Fe)):null;return Object.freeze({schema:E,backend:`webgpu`,usedCellList:T.nextBase>0,cellDims:Object.freeze([T.nx,T.ny,T.nz]),experimentMode:Me,totalSteps:ke,timeFs:Ae,atomCount:P,boxLengthsA:Object.freeze([...I]),initBoxLengthsA:Object.freeze([...$]),volumeRatio:pe,strainX:Fe,strainY:Ie,shearXY:Le,poissonMeasured:Y,kineticEnergyEv:t,potentialEnergyEv:n,totalEnergyEv:r,temperatureK:h,pressureGPa:_,diagPressureGPa:Object.freeze(y),msdA2:o,lindemannRatio:W,meanCoordination:w,idealCoordination:z,solidFraction:L,liquidFraction:ne,vaporFraction:B,emergentPhase:se,gravityEnabled:F.enabled,gravityAccelInternal:F.accelInternal,gravityAccelAPerPs2:F.accelAPerPs2,meanYFrac:N,vacf:S,momentum:s,stressOffDiagGPa:v,surfaceTensionNPerM:b,nemdViscosityPaS:ce,nemdThermalCondWPerMK:le,slabTempK:K,slabVx:q,slabVy:J,rdf:ue})})();He=A;try{return await A}finally{He===A&&(He=null)}}async function rt(){let t=e.createBuffer({size:Y,usage:k.MAP_READ|k.COPY_DST}),n=e.createBuffer({size:Y,usage:k.MAP_READ|k.COPY_DST}),r=e.createCommandEncoder({label:`ulg-md-read-pos-vel`});r.copyBufferToBuffer(ge,0,t,0,Y),r.copyBufferToBuffer(_e,0,n,0,Y),e.queue.submit([r.finish()]);try{await Promise.all([t.mapAsync(k.MAP_READ),n.mapAsync(k.MAP_READ)]);let e=new Float32Array(t.getMappedRange().slice(0,Y)),r=new Float32Array(n.getMappedRange().slice(0,Y));return t.unmap(),n.unmap(),{positions:e,velocities:r}}finally{t.destroy(),n.destroy()}}return Object.freeze({schema:E,atomCount:P,rNearestNeighborA:R,idealCoordination:z,get boxLengthsA(){return[...I]},get initBoxLengthsA(){return[...$]},positionsBuffer:ge,velocitiesBuffer:_e,forcesBuffer:X,setExperimentMode:Ye,setGravity:Xe,getGravity:Ze,applyStrain:Qe,injectAcousticPulse:$e,resetVacfOrigin:et,resetMsdOrigin:tt,stepBatch:nt,readPositionsAndVelocities:rt,destroy(){Ue=!0;for(let e of[he,ge,_e,X,ve,Q,ye,be,Ce])try{e.destroy()}catch{}}})}function F(e,t=8,n=32){let r=Array.isArray(e)?e.length:0,i=new Float32Array(n),a=new Float32Array(n);if(r<4)return{freqsThz:i,vdos:a,peakThz:0,effectiveDebyeK:0};let o=Math.min(24,500/Math.max(1,t)),s=1e-6,c=0;for(let l=0;l<n;l+=1){let u=(l+.5)/n*o;i[l]=u;let d=2*Math.PI*u*.001,f=0;for(let n=0;n<r;n+=1){let i=.5*(1+Math.cos(Math.PI*n/Math.max(1,r-1)));f+=e[n]*i*Math.cos(d*n*t)}let p=Math.max(0,f);a[l]=p,p>s&&(s=p,c=l)}for(let e=0;e<n;e+=1)a[e]/=s;let l=i[c];return{freqsThz:i,vdos:a,peakThz:l,effectiveDebyeK:l*47.99243*1.25}}function I(e){return!e||typeof e.registerModule!=`function`?null:{mechMod:e.registerModule({method:{model:`md-mechanical-probe`,version:`1`},kernel:{sourceModule:`src/runtime/gpuMath/molecularDynamicsWebGpu.js`,entryPoint:`apply_affine_strain`,workgroupSize:64,wgsl:N},parameterSchema:{strainX:{type:`number`,min:-.18,max:.18},shearXY:{type:`number`,min:-.18,max:.18},steps:{type:`number`,min:1,max:512}},stateLayout:{tensorId:`md_crystal_stress_strain`,dtype:`f32`,components:4},stepCapsule:async(e,t)=>{let n=t?.device;if(!n)throw Error(`md-mechanical-probe@1 requires a WebGPU device`);let r=e?.parameters||{},i=P(n,{...B(r.crystal||{crystalStructure:`fcc`,cellsPerSide:2,latticeConstantA:4.05,massU:27,temperatureK:100}),...r.potential||{}});try{i.setExperimentMode(O.STRAIN);let e=await i.stepBatch(6,{readTelemetry:!0,temperatureK:r.temperatureK??100});return i.applyStrain({strainX:r.strainX??-.02,shearXY:r.shearXY??0}),{status:`ok`,baseline:e,strained:await i.stepBatch(r.steps??12,{readTelemetry:!0,temperatureK:r.temperatureK??100})}}finally{i.destroy()}}}),nemdMod:e.registerModule({method:{model:`md-nemd-transport`,version:`1`},kernel:{sourceModule:`src/runtime/gpuMath/molecularDynamicsWebGpu.js`,entryPoint:`vv_second_kick_reduce`,workgroupSize:64,wgsl:N},parameterSchema:{mode:{type:`number`,min:0,max:5},steps:{type:`number`,min:1,max:512}},stateLayout:{tensorId:`md_nemd_slab_transport`,dtype:`f32`,components:4},stepCapsule:async(e,t)=>{let n=t?.device;if(!n)throw Error(`md-nemd-transport@1 requires a WebGPU device`);let r=e?.parameters||{},i=P(n,{...B(r.crystal||{crystalStructure:`fcc`,cellsPerSide:2,latticeConstantA:4.05,massU:27,temperatureK:300}),...r.potential||{}});try{return i.setExperimentMode(r.mode??O.THERMAL_NEMD,{shearWallVel:r.shearWallVel??.12,thermalDeltaT:r.thermalDeltaT??120}),{status:`ok`,telemetry:await i.stepBatch(r.steps??20,{readTelemetry:!0,temperatureK:r.temperatureK??300})}}finally{i.destroy()}}})}}function L(e){let t=Math.max(1e-9,e[0]*e[1]*e[2]),n=1/Math.cbrt(t);return[e[0]*n,e[1]*n,e[2]*n]}function R(e,t){let n=1/0,r=t[0],i=t[1],a=t[2];for(let t=0;t<e.length;t+=1){let o=e[t];for(let s=t;s<e.length;s+=1){let c=e[s];for(let e=-1;e<=1;e+=1)for(let l=-1;l<=1;l+=1)for(let u=-1;u<=1;u+=1){if(t===s&&e===0&&l===0&&u===0)continue;let d=(c[0]+e-o[0])*r,f=(c[1]+l-o[1])*i,p=(c[2]+u-o[2])*a,m=Math.hypot(d,f,p);m>1e-6&&m<n&&(n=m)}}}return Number.isFinite(n)?n:1/Math.SQRT2}function z(e=`fcc`){let t=String(e||`fcc`).trim(),n=t.toLowerCase(),r=v()?.getStructure?.(t)||null;if(r&&Array.isArray(r.basisFractional)&&r.basisFractional.length>0&&n!==`fcc`&&n!==`bcc`&&n!==`hcp`&&n!==`diamond`&&n!==`fcc-a1`&&n!==`bcc-a2`&&n!==`hcp-a3`&&n!==`diamond-a4`){let e=Math.max(.45,Math.min(3.5,Number(r.cOverA)||1)),t=r.crystalSystem===`hexagonal`||r.crystalSystem===`trigonal`,n=[],i=e=>(e%1+1)%1;if(t){let t=new Set,a=(e,r,a)=>{let o=i(e),s=i(r),c=i(a),l=`${Math.round(o*1e3)}:${Math.round(s*1e3)}:${Math.round(c*1e3)}`;t.has(l)||(t.add(l),n.push([o,s,c]))};for(let e of r.basisFractional){let t=Number(e[0])||0,n=Number(e[1])||0,r=Number(e[2])||0;a(t-.5*n,.5*n,r),a(t-.5*n+.5,.5*n+.5,r)}let o=L([1,Math.SQRT3||Math.sqrt(3),e]),s=R(n,o);if(n.length>0&&Number.isFinite(s)&&s>.08)return{basis:n,basisCount:n.length,cellScale:o,rNnPerA:s,idealCoordination:Math.max(2,Math.trunc(Number(r.coordinationNumber)||6)+Math.max(0,Math.trunc(Number(r.secondShellCoord)||0))),ice9StructureId:r.id}}else{for(let e of r.basisFractional)n.push([i(Number(e[0])||0),i(Number(e[1])||0),i(Number(e[2])||0)]);let t=L([1,1,e]),a=R(n,t);if(n.length>0&&Number.isFinite(a)&&a>.08)return{basis:n,basisCount:n.length,cellScale:t,rNnPerA:a,idealCoordination:Math.max(2,Math.trunc(Number(r.coordinationNumber)||6)+Math.max(0,Math.trunc(Number(r.secondShellCoord)||0))),ice9StructureId:r.id}}}if(n===`bcc`||n===`bcc-a2`||n.startsWith(`cscl`)||n===`ice-vii`)return{basis:[[0,0,0],[.5,.5,.5]],basisCount:2,cellScale:[1,1,1],rNnPerA:Math.sqrt(3)/2,idealCoordination:14};if(n===`diamond`||n===`diamond-a4`||n===`lonsdaleite-2h`||n.startsWith(`zincblende`)||n.startsWith(`cristobalite`)||n===`ice-ih`||n===`ice-ic`||n===`ice-ix`||n===`alpha-quartz`)return{basis:[[0,0,0],[.5,.5,0],[.5,0,.5],[0,.5,.5],[.25,.25,.25],[.75,.75,.25],[.75,.25,.75],[.25,.75,.75]],basisCount:8,cellScale:[1,1,1],rNnPerA:Math.sqrt(3)/4,idealCoordination:4};if(n===`graphite-a9`||n===`hexagonal-bk`){let e=[[0,0,0],[.5,.1667,0],[.5,.5,0],[0,.6667,0],[0,.1667,.5],[.5,.3333,.5],[.5,.6667,.5],[0,.8333,.5]],t=L([.78,1.35,1.48]);return{basis:e,basisCount:8,cellScale:t,rNnPerA:R(e,t),idealCoordination:3}}if(n===`amorphous-coal`||n===`fused-silica`){let e=[[.06,.11,.08],[.54,.42,.12],[.46,.09,.57],[.09,.58,.49],[.28,.29,.31],[.79,.71,.27],[.73,.24,.78],[.22,.78,.74]],t=[1,1,1];return{basis:e,basisCount:8,cellScale:t,rNnPerA:R(e,t),idealCoordination:3}}if(n===`rhombohedral-a7-hopper`){let e=[[0,0,0],[.5,.5,.06],[.5,0,.47],[0,.5,.53]],t=L([1,1,1.18]);return{basis:e,basisCount:4,cellScale:t,rNnPerA:R(e,t),idealCoordination:6}}if(n===`bct-a5`){let e=[[0,0,0],[.5,.5,.5],[0,.5,.25],[.5,0,.75]],t=L([1,1,.546]);return{basis:e,basisCount:4,cellScale:t,rNnPerA:R(e,t),idealCoordination:6}}return n===`hcp`||n===`hcp-a3`?{basis:[[0,0,0],[.5,.5,0],[0,1/3,.5],[.5,5/6,.5]],basisCount:4,cellScale:[1/Math.SQRT2,Math.sqrt(3)/Math.SQRT2,Math.sqrt(8/3)/Math.SQRT2],rNnPerA:1/Math.SQRT2,idealCoordination:12}:{basis:[[0,0,0],[.5,.5,0],[.5,0,.5],[0,.5,.5]],basisCount:4,cellScale:[1,1,1],rNnPerA:1/Math.SQRT2,idealCoordination:12}}function ne(e=`fcc`){return z(e).basisCount}function re(e=`fcc`,t=2,n=1.25){let r=z(e),i=Math.max(2,Math.trunc(Number(t)||2)),a=Math.max(1.15,Number(n)||1.25)/.48;return r.cellScale.map(e=>Math.max(i,Math.ceil(a*r.rNnPerA/Math.max(.25,e))))}function ie({crystalStructure:e=`fcc`,latticeConstantA:t=4.05,targetVolumePerSiteA3:n=null}={}){let r=z(e),i=Number(n),a=Number.isFinite(i)&&i>0?Math.max(2,Math.cbrt(r.basisCount*i)):Math.max(2,Number(t)||4.05);return{basisCount:r.basisCount,cellScale:r.cellScale,latticeConstantA:a,rNearestNeighborA:a*r.rNnPerA,idealCoordination:r.idealCoordination}}function B({crystalStructure:e=`fcc`,cellsPerSide:t=3,cellsVec:n=null,vacuumZFactor:r=1,chamberScale:i=1,vacancyFraction:a=0,latticeConstantA:o=4.05,targetVolumePerSiteA3:s=null,massU:c=26.982,temperatureK:l=300,seed:u=1337}={}){let d=Math.max(2,Math.trunc(t)),f=Array.isArray(n)?Math.max(2,Math.trunc(n[0])):d,p=Array.isArray(n)?Math.max(2,Math.trunc(n[1])):d,m=Array.isArray(n)?Math.max(2,Math.trunc(n[2])):d,h=Math.max(1,Number(r)||1),g=Math.max(1,Math.min(3,Number(i)||1)),_=Math.max(0,Math.min(.08,Number(a)||0)),v=String(e||`fcc`).toLowerCase(),y=z(v),b=Number(s),x=Number.isFinite(b)&&b>0?Math.max(2,Math.cbrt(y.basisCount*b)):Number(o),S=y.basis,ee=y.cellScale,C=x*y.rNnPerA,w=y.idealCoordination,T=u>>>0,E=()=>(T=Math.imul(1664525,T)+1013904223>>>0,(T+.5)/4294967296),D=()=>Math.sqrt(-2*Math.log(E()))*Math.cos(2*Math.PI*E()),O=S.length,k=O*f*p*m,A=null,j=0;if(_>0&&k>=64){j=Math.max(1,Math.min(Math.floor(k*.05),Math.round(k*_)));let e=Math.max(3,Math.floor(k/(j+1)));A=new Set;for(let t=1;t<=j;t+=1)A.add((t*e+Math.floor(e*.5))%k);j=A.size}let M=k-j,N=new Float32Array(M*4),P=new Float32Array(M*4),F=x*ee[0],I=x*ee[1],L=x*ee[2],R=f*F,ne=p*I,re=m*L,ie=R*g,B=ne*g,V=re*h*g,H=g>1.01?.5*(ie-R):0,U=g>1.01?.5*(B-ne):0,ae=h>1.01||g>1.01?.5*(V-re):0,W=Math.sqrt(Math.max(1e-9,te*l/Math.max(c,1e-6))),oe=0,se=0,G=0,K=0,q=0;for(let e=0;e<f;e+=1)for(let t=0;t<p;t+=1)for(let n=0;n<m;n+=1)for(let r=0;r<O;r+=1){let i=A!==null&&A.has(oe);if(oe+=1,i)continue;let a=S[r],o=se*4;N[o+0]=(e+a[0])*F+H,N[o+1]=(t+a[1])*I+U,N[o+2]=(n+a[2])*L+ae,N[o+3]=1;let s=D()*W,l=D()*W,u=D()*W;P[o+0]=s,P[o+1]=l,P[o+2]=u,P[o+3]=c,G+=s,K+=l,q+=u,se+=1}G/=M,K/=M,q/=M;let J=0;for(let e=0;e<M;e+=1){let t=e*4,n=P[t+0]-G,r=P[t+1]-K,i=P[t+2]-q;P[t+0]=n,P[t+1]=r,P[t+2]=i,J+=.5*c*(n*n+r*r+i*i)}let ce=.5*(3*M-3)*te*l,le=J>0?Math.sqrt(ce/J):0;for(let e=0;e<M;e+=1){let t=e*4;P[t+0]*=le,P[t+1]*=le,P[t+2]*=le}return{crystalStructure:v,atomCount:M,rNearestNeighborA:C,idealCoordination:w,positions:N,velocities:P,boxLengthsA:[ie,B,V]}}var V=`ulg.material.engineering-homogenized.v1`,H=8.314462618,U=1380649e-29,ae=1054571817e-43,W=1602176634e-28,oe=602214076e15,se=2.443e-8,G=2067833848e-24;Object.freeze([650,550,450]);var K=Object.freeze([1239.84193/650,1239.84193/550,1239.84193/450]);function q(e,t,n){return Math.max(t,Math.min(n,Number.isFinite(e)?e:t))}function J(...e){for(let t of e){let e=Number(t);if(Number.isFinite(e)&&e>0)return e}return null}function ce(e){let t=Math.max(1,Number(e)||1.48),n=(t-1)/(t+1);return q(n*n,.015,.35)}var le=Object.freeze({Cu:Object.freeze({id:`Cu`,formula:`Cu`,name:`OFHC Electrolytic Copper (Cu)`,composition:Object.freeze({Cu:1}),bondClass:`metallic`,surfaceFinish:`machined`}),Fe:Object.freeze({id:`Fe`,formula:`Fe`,name:`Pure Alpha Iron (Fe)`,composition:Object.freeze({Fe:1}),bondClass:`metallic`,surfaceFinish:`machined`}),W:Object.freeze({id:`W`,formula:`W`,name:`Tungsten Armor (W)`,composition:Object.freeze({W:1}),bondClass:`metallic`,surfaceFinish:`machined`}),Be:Object.freeze({id:`Be`,formula:`Be`,name:`Beryllium First Wall (Be)`,composition:Object.freeze({Be:1}),bondClass:`metallic`,surfaceFinish:`machined`}),Nb:Object.freeze({id:`Nb`,formula:`Nb`,name:`Pure Niobium RF Cavity (Nb)`,composition:Object.freeze({Nb:1}),bondClass:`metallic`,surfaceFinish:`polished`,superconductorClass:`bcs-element`}),Zr:Object.freeze({id:`Zr`,formula:`Zr`,name:`Pure Zirconium (Zr)`,composition:Object.freeze({Zr:1}),bondClass:`metallic`,surfaceFinish:`machined`}),Ni:Object.freeze({id:`Ni`,formula:`Ni`,name:`Pure Nickel (Ni)`,composition:Object.freeze({Ni:1}),bondClass:`metallic`,surfaceFinish:`machined`}),C_graphite:Object.freeze({id:`C_graphite`,formula:`C`,name:`Nuclear Graphite Moderator (C)`,composition:Object.freeze({C:1}),bondClass:`layered-graphite`,surfaceFinish:`matte-graphite`}),C_coal:Object.freeze({id:`C_coal`,formula:`C`,name:`Bituminous Anzin Steam Coal (C)`,composition:Object.freeze({C:.92,H:.06,O:.02}),bondClass:`porous-coal`,surfaceFinish:`matte-coal`}),H2O:Object.freeze({id:`H2O`,formula:`H2O`,name:`Pressurized Water & Steam (H₂O)`,composition:Object.freeze({H2O:1}),bondClass:`fluid`,surfaceFinish:`liquid`}),H2O_steam:Object.freeze({id:`H2O_steam`,formula:`H2O`,name:`Saturated / Superheated Steam (H₂O)`,composition:Object.freeze({H2O:1}),bondClass:`vapor-mie`,surfaceFinish:`liquid`}),Fe97Ni3:Object.freeze({id:`Fe97Ni3`,formula:`Fe96.5Ni3C0.5`,name:`Chapelon Nickel-Steel Boiler & Rods (Fe-3%Ni-0.5%C)`,composition:Object.freeze({Fe:.965,Ni:.03,C:.005}),bondClass:`metallic-alloy`,surfaceFinish:`machined`}),Fe70Cr19Ni11:Object.freeze({id:`Fe70Cr19Ni11`,formula:`Fe70Cr19Ni11`,name:`Austenitic 304/316 Reactor Stainless Steel`,composition:Object.freeze({Fe:.7,Cr:.19,Ni:.11}),bondClass:`metallic-alloy`,surfaceFinish:`brushed-steel`}),Cu70Zn30:Object.freeze({id:`Cu70Zn30`,formula:`Cu70Zn30`,name:`Cartridge Brass Boiler Trim & Fittings (Cu-30%Zn)`,composition:Object.freeze({Cu:.7,Zn:.3}),bondClass:`metallic-alloy`,surfaceFinish:`polished-brass`,opticalBandShift:`hume-rothery-cu`}),Cu90Sn10:Object.freeze({id:`Cu90Sn10`,formula:`Cu90Sn10`,name:`Phosphor Bronze Journal Bearings (Cu-10%Sn)`,composition:Object.freeze({Cu:.9,Sn:.1}),bondClass:`metallic-alloy`,surfaceFinish:`machined`,opticalBandShift:`hume-rothery-cu`}),Ni71Mo16Cr7Fe5:Object.freeze({id:`Ni71Mo16Cr7Fe5`,formula:`Ni71Mo16Cr7Fe5`,name:`Hastelloy-N Molten-Salt Superalloy (Ni-16%Mo-7%Cr-5%Fe)`,composition:Object.freeze({Ni:.71,Mo:.16,Cr:.07,Fe:.06}),bondClass:`metallic-alloy`,surfaceFinish:`machined`}),Zr97_5Nb2_5:Object.freeze({id:`Zr97_5Nb2_5`,formula:`Zr97.5Nb2.5`,name:`RBMK Zircaloy Pressure Tube (Zr-2.5%Nb)`,composition:Object.freeze({Zr:.975,Nb:.025}),bondClass:`metallic-alloy`,surfaceFinish:`machined`}),Nb3Sn:Object.freeze({id:`Nb3Sn`,formula:`Nb3Sn`,name:`A15 Niobium-Tin Superconductor (Nb₃Sn)`,composition:Object.freeze({Nb:.75,Sn:.25}),bondClass:`metallic-alloy`,surfaceFinish:`machined`,superconductorClass:`a15-intermetallic`}),NbTi:Object.freeze({id:`NbTi`,formula:`NbTi`,name:`Niobium-Titanium Superconductor (Nb-50%Ti)`,composition:Object.freeze({Nb:.5,Ti:.5}),bondClass:`metallic-alloy`,surfaceFinish:`machined`,superconductorClass:`bcc-alloy-sc`}),REBCO:Object.freeze({id:`REBCO`,formula:`YBa2Cu3O7`,name:`High-Field Cuprate HTS Tape (YBa₂Cu₃O₇)`,composition:Object.freeze({Y:1/13,Ba:2/13,Cu:3/13,O:7/13}),bondClass:`cuprate-ceramic`,surfaceFinish:`machined`,superconductorClass:`cuprate-hts`}),UO2:Object.freeze({id:`UO2`,formula:`UO2`,name:`Uranium Dioxide Sintered Fuel (UO₂)`,composition:Object.freeze({U:1/3,O:2/3}),bondClass:`fluorite-oxide-fuel`,surfaceFinish:`ceramic`}),B4C:Object.freeze({id:`B4C`,formula:`B4C`,name:`Boron Carbide Neutron Absorber (B₄C)`,composition:Object.freeze({B:.8,C:.2}),bondClass:`covalent-carbide`,surfaceFinish:`ceramic`}),FLiBe:Object.freeze({id:`FLiBe`,formula:`Li2BeF4`,name:`Eutectic Molten Salt FLiBe (2LiF·BeF₂)`,composition:Object.freeze({Li:2/7,Be:1/7,F:4/7}),isotopicEnrichment:Object.freeze({Li:Object.freeze({massNumber:7,lightIsotopeFrac:5e-4})}),bondClass:`ionic-eutectic-salt`,surfaceFinish:`crystal`}),Fe3O4:Object.freeze({id:`Fe3O4`,formula:`Fe3O4`,name:`Magnetite-Blackened Wrought Iron (Fe₃O₄/Fe)`,composition:Object.freeze({Fe3O4:.72,Fe:.28}),bondClass:`oxide-enamel`,surfaceFinish:`blackened-iron`,opticalChromophore:`magnetite-ivct`}),Fe2O3_enamel:Object.freeze({id:`Fe2O3_enamel`,formula:`Fe2O3`,name:`Hematite Iron-Oxide Crimson Enamel (Fe₂O₃)`,composition:Object.freeze({Fe2O3:.82,Fe:.18}),bondClass:`oxide-enamel`,surfaceFinish:`enamel`,opticalChromophore:`hematite-ct`}),Cr2O3_enamel:Object.freeze({id:`Cr2O3_enamel`,formula:`Cr2O3`,name:`SNCF Vert Châtillon Chromium-Oxide Enamel (Cr₂O₃)`,composition:Object.freeze({Cr:.4,O:.6}),bondClass:`oxide-enamel`,surfaceFinish:`gloss-enamel`,opticalChromophore:`cr3-octahedral`}),CoAl2O4_enamel:Object.freeze({id:`CoAl2O4_enamel`,formula:`CoAl2O4`,name:`Cobalt Aluminate Cryostat/Pump Enamel (CoAl₂O₄)`,composition:Object.freeze({Co:1/7,Al:2/7,O:4/7}),bondClass:`oxide-enamel`,surfaceFinish:`enamel`,opticalChromophore:`co2-tetrahedral`}),FeOOH_enamel:Object.freeze({id:`FeOOH_enamel`,formula:`FeOOH`,name:`Goethite Yellow-Ochre Bridge Crane Enamel (FeOOH)`,composition:Object.freeze({Fe2O3:.55,H2O:.45}),bondClass:`oxide-enamel`,surfaceFinish:`enamel`,opticalChromophore:`goethite-ochre`}),Firebrick:Object.freeze({id:`Firebrick`,formula:`Al2O3·2SiO2`,name:`Aluminosilicate Firebox Grate & Arch (Al₂O₃·2SiO₂)`,composition:Object.freeze({Al2O3:.35,SiO2:.45,C:.2}),bondClass:`ceramic-mineral`,surfaceFinish:`rough-stone`,opticalChromophore:`soot-aluminosilicate`}),Concrete:Object.freeze({id:`Concrete`,formula:`SiO2·CaO·Al2O3`,name:`Reinforced Silicate Reactor Concrete Vault`,composition:Object.freeze({SiO2:.68,Ca:.2,Al2O3:.12}),bondClass:`ceramic-mineral`,surfaceFinish:`concrete`,opticalChromophore:`silicate-concrete`}),Ballast:Object.freeze({id:`Ballast`,formula:`SiO2·Al2O3·Fe3O4`,name:`Crushed Granite/Quartzite Mainline Ballast`,composition:Object.freeze({SiO2:.65,Al2O3:.2,Fe3O4:.15}),bondClass:`ceramic-mineral`,surfaceFinish:`rough-stone`,opticalChromophore:`granite-ballast`}),SerpentiniteSteel:Object.freeze({id:`SerpentiniteSteel`,formula:`Fe·Mg3Si2O5`,name:`Elena Shield Steel-Serpentinite Composite`,composition:Object.freeze({Fe:.58,MgO:.24,SiO2:.18}),bondClass:`metallic-composite`,surfaceFinish:`brushed-steel`}),CreosoteOak:Object.freeze({id:`CreosoteOak`,formula:`C6H10O5`,name:`Creosote-Treated Oak Railway Crossties`,composition:Object.freeze({C:.52,H:.32,O:.16}),bondClass:`organic-char`,surfaceFinish:`wood`,opticalChromophore:`lignin-creosote`}),GraphiteDisplacer:Object.freeze({id:`GraphiteDisplacer`,formula:`C·Zr`,name:`Zircaloy-Clad Graphite Displacer Tip (1986)`,composition:Object.freeze({C:.65,Zr:.35}),bondClass:`metallic-composite`,surfaceFinish:`machined`}),TungstenFilament:Object.freeze({id:`TungstenFilament`,formula:`W99.5Re0.5`,name:`Incandescent Tungsten Headlamp Filament (W-0.5%Re)`,composition:Object.freeze({W:.995,Re:.005}),bondClass:`metallic-alloy`,surfaceFinish:`polished`})}),ue=new Map;function de(e){let t=g(String(e||`Fe`).trim())||String(e||`Fe`).trim(),n=h(t)?.Z||0,i=n>=1&&n<=118,o=S(i?n:t),s=i?h(n):null,u=i?null:y(t),f=i?null:x(t),_=i?s?.atlas:u,v=_?.mechanical||null,ee=_?.thermodynamic||null,w=_?.electromagnetic||null,E=(i?s?.bank:f)?.phases?.find(e=>e?.name===`solid`)||null,D=d(i?n:t,{temperatureK:298.15}),O=!!(D.isMetal||o.isMetal),k=i?b(n,{phase:`solid`,surfaceFinish:O?`machined`:`crystal`}):c(t,{phase:`solid`,surfaceFinish:`crystal`}),A=u?.formula||f?.formula||o?.key||t,te=i?null:C(A);if(!i&&(!te||te.totalAtoms===0))try{let e=T(A);e?.formula&&(te=C(e.formula))}catch{}let j=i?1:Math.max(1,te?.totalAtoms||1),M=i?(r[n-1]||n*2)*.001:te.molarMassKgMol,N=i?m(n,null):null,P=N?p(N):null,F=i&&v?.bulkDftVersion!==2?l(n):null,I=F?F.densityKgPerM3:o.rhoSolid,L=F?F.bulkModulusPa:o.bulkModulusPa,R=F?F.shearModulusPa:o.shearModulusPa,z=9*L*R/Math.max(1e6,3*L+R),ne=F?F.meltingPointK:o.meltTempK,re=F?F.boilingPointK:o.boilTempK,ie=1.12*H*ne/Math.max(.004,M),B=J(ee?.latentHeatFusionJPerKg),V=F?B&&B>=.6*ie&&B<=1.85*ie?B:ie:o.latentHeatFusionJKg,W=J(((i?s?.bank:f)?.transitions||[]).find(e=>e?.name===`boiling`||e?.to===`gas`)?.latentHeatJPerKg,ee?.latentHeatVaporizationJPerKg,o.latentHeatVapJKg),G=i&&!O&&re<260,K=G?q(3*H/Math.max(.001,M),450,2500):o.cpJKgK,ce=J(E?.thermalConductivityWPerMK),le=O?q(se*D.electricalConductivitySPerM*298.15+6.5,4,420):null,ue=O?q(J(le,ce,o.thermalCondWMK,15),4,420):q(J(ce,o.thermalCondWMK,8),.1,450),de=!!(i&&v?.bulkDftVersion!==2&&o.crystalStructure&&o.crystalStructure!==v?.crystalStructure),fe=J(F?.debyeTemperatureK,de?null:v?.debyeTemperatureK);if(!fe){let e=I/Math.max(.001,M/j)*oe,t=J(de?null:v?.soundSpeedTransMPerS,o.bulkSoundSpeedMS*.62,2200);fe=q(ae/U*Math.cbrt(6*Math.PI*Math.PI*e)*t,45,2200)}return{key:t,Z:i?n:0,isElement:i,isVolatileGasElem:G,isTransitionSolid:!!P?.isTransitionSolid,sOcc:N?.sOcc??0,pOcc:N?.pOcc??0,dOcc:N?.dOcc??0,atomsPerConstituent:j,molarMassKgMol:M,valence:i?Math.max(1,a(n)||1):4,crystalStructure:String(F?.crystalStructure||(de?o.crystalStructure:v?.crystalStructure||o.crystalStructure)||`condensed`).toLowerCase(),latticeConstantA:J(F?.latticeConstantA,v?.latticeConstantA,3.6),rhoSolid:I,rhoLiquid:F?I*.91:o.rhoLiquid,bulkModulusPa:L,shearModulusPa:R,youngsModulusPa:z,cohesiveEv:o.cohesiveEv,meltTempK:ne,boilTempK:re,cpJKgK:K,thermalCondWMK:ue,latentHeatFusionJKg:V,latentHeatVapJKg:W,viscLiquidPaS:o.viscLiquidPaS,surfaceTensionNM:o.surfaceTensionNM,electricalConductivitySPerM:D.electricalConductivitySPerM,electricalResistivityOhmM:D.electricalResistivityOhmM,staticDielectricConstant:D.staticDielectricConstant,magneticSusceptibilitySi:D.magneticSusceptibilitySi,relativePermeability:D.relativePermeability,magneticPhase:D.magneticPhase,curieOrNeelTempK:D.curieOrNeelTempK,isMetal:O,bandGapEv:O?0:Number.isFinite(Number(w?.bandGapEv))&&Number(w.bandGapEv)>0?Number(w.bandGapEv):4,fermiEnergyEv:J(w?.fermiEnergyEv,7),dosAtFermi:J(F?.dosAtFermiStatesPerEvAtom,w?.dosAtFermiStatesPerEvAtom,.8),dftUHubbardEv:J(w?.dftUHubbardEv,0)||0,dftUExchangeEv:J(w?.dftUExchangeSplittingEv,0)||0,superconductingTcK:Number.isFinite(Number(D?.superconductingTcK))?Number(D.superconductingTcK):Number.isFinite(Number(w?.superconductingTcK))?Number(w.superconductingTcK):0,debyeTempK:fe,pbr:k,dyn:o}}function fe(e,r,a){let o=e.bondClass,s=e.surfaceFinish||`machined`;if(e.opticalBandShift===`hume-rothery-cu`){r.find(e=>e.c.key===`Cu`);let e=r.reduce((e,t)=>e+t.x*t.c.valence,0),a=q(Math.max(0,e-1)*.98,0,.42),o=[],c=[],l=[];for(let e=0;e<3;e+=1){let t=i(`Cu`,Math.max(.5,K[e]-a))||{n:.5,k:2.5};o.push(q(t.n,.05,8)),c.push(q(t.k,0,12));let r=n(t);l.push(q(r??.72,.04,.98))}let d=t(e=>{let t=1239.84193/e,r=i(`Cu`,Math.max(.5,t-a));return r?n(r)??.7:.7});return{albedoLinear:[u(d.r),u(d.g),u(d.b)],f0Rgb:l,nRgb:o,kRgb:c,metallic:.94,roughness:s===`polished-brass`?.18:.28,ior:o[1],transmission:0,pbrSource:`gate1-hume-rothery-rigid-band-nk`}}if(e.opticalChromophore){let n=e.opticalChromophore,i=r[0].c,a=q(i.bandGapEv||2.5,.8,10.5),o=J(i.dftUExchangeEv,r.find(e=>e.c.dftUExchangeEv>0)?.c.dftUExchangeEv,1.8),s=J(i.dftUHubbardEv,r.find(e=>e.c.dftUHubbardEv>0)?.c.dftUHubbardEv,4),c,l=.05,d=.42,f=q(i.pbr?.ior||1.65,1.35,2.8);if(n===`hematite-ct`){let e=q(a*.77,1.92,2.05);c=t=>{let n=1239.84193/t;return q(.62*(1-.96*(1/(1+Math.exp(-(n-e)*10.5)))),.02,.68)},l=.14,d=.34,f=2.4}else if(n===`magnetite-ivct`){let e=r.find(e=>e.c.key===`Fe`)?.x||.25;c=e=>q(.048+.014*(1239.84193/e-1.8)*.5,.03,.095),l=q(.22+e*.82,.25,.52),d=.46,f=2.42}else if(n===`cr3-octahedral`){let e=q(1.78+o*.14,1.96,2.08),t=q(2.48+s*.08,2.7,2.86);c=n=>{let r=1239.84193/n,i=Math.exp(-(((r-e)/.24)**2)),a=Math.exp(-(((r-t)/.34)**2));return q((.04+.22*Math.exp(-(((r-2.34)/.22)**2)))*Math.exp(-(2.6*i+3*a)),.014,.26)},l=.16,d=.24,f=2.15}else if(n===`co2-tetrahedral`){let e=q(1.85+o*.11,1.98,2.18);c=t=>{let n=1239.84193/t,r=Math.exp(-(((n-e)/.29)**2));return q(.08+.68*Math.exp(-(((n-2.66)/.45)**2))*(1-.88*r),.03,.78)},l=.26,d=.34,f=1.78}else if(n===`goethite-ochre`){let e=q(a*.94,2.3,2.52);c=t=>{let n=1239.84193/t;return q(.76*(1-.92*(1/(1+Math.exp(-(n-e)*7)))),.04,.82)},l=.22,d=.4,f=2.26}else if(n===`silicate-concrete`){let e=r.find(e=>e.c.key===`SiO2`)?.c.pbr?.ior||1.55;c=e=>q(.36+.07*((e-420)/320),.3,.46),l=.02,d=.88,f=e}else if(n===`granite-ballast`){let e=q(.36*(1-(r.find(e=>e.c.key===`Fe3O4`)?.x||.15)*2.5),.16,.28);c=t=>q(e+.04*((t-440)/300),.14,.3),l=.02,d=.94,f=1.56}else if(n===`soot-aluminosilicate`){let e=q(.24*(1-(r.find(e=>e.c.key===`C`)?.x||.2)*2.6),.07,.15);c=t=>q(e+.03*((t-450)/300),.06,.16),l=.05,d=.88,f=1.65}else c=e=>q(.065+.125*q((e-410)/310,0,1)**1.5,.05,.22),l=0,d=.88,f=1.53;let p=t(c),m=[u(p.r),u(p.g),u(p.b)],h=ce(f);return{albedoLinear:m,f0Rgb:l>.35?[q(h+l*.24,.04,.45),q(h+l*.26,.04,.48),q(h+l*.28,.04,.5)]:[h,h,h],nRgb:[f,f,f],kRgb:[.02,.02,.02],metallic:l,roughness:d,ior:f,transmission:0,pbrSource:`gate1-2-cie1931-kubelka-munk:${n}`}}if(o===`layered-graphite`||o===`porous-coal`){let e=o===`porous-coal`||s===`matte-coal`,n=q(r[0].c.pbr?.ior||2.4,1.8,2.7),i=e?.06:.13,a=t(e=>i*(.94+.12*((700-e)/320))),c=[u(a.r),u(a.g),u(a.b)],l=q(ce(n)*(e?.45:.72),.04,.18);return{albedoLinear:c,f0Rgb:[l*.96,l,l*1.08],nRgb:[n,n,n],kRgb:[.65,.65,.65],metallic:e?.08:.26,roughness:e?.82:.6,ior:n,transmission:0,pbrSource:`gate1-carbon-pi-band-semimetal`}}if(o===`covalent-carbide`){let e=t(e=>q(.065+.055*q((620-e)/240,0,1)**1.4,.04,.15));return{albedoLinear:[u(e.r),u(e.g),u(e.b)],f0Rgb:[.1,.13,.2],nRgb:[2.3,2.35,2.5],kRgb:[.45,.42,.35],metallic:.32,roughness:.52,ior:2.35,transmission:0,pbrSource:`gate1-b4c-covalent-semiconductor`}}if(o===`fluorite-oxide-fuel`){let e=r[0].c.pbr.f0Rgb,n=t(e=>q(.11+.04*((e-420)/300),.08,.18));return{albedoLinear:[u(n.r),u(n.g),u(n.b)],f0Rgb:[q(e[0]*.22,.12,.28),q(e[1]*.2,.11,.25),q(e[2]*.18,.1,.23)],nRgb:[2.35,2.38,2.42],kRgb:[.22,.24,.28],metallic:.38,roughness:.44,ior:2.38,transmission:0,pbrSource:`gate1-uo2-mott-fluorite`}}if(o===`ionic-eutectic-salt`){let e=t(e=>q(.32+.52*Math.exp(-(((e-485)/115)**2)),.18,.9)),n=[u(e.r),u(e.g),u(e.b)],r=1.35,i=ce(r);return{albedoLinear:n,f0Rgb:[i,i,i],nRgb:[r,r,r],kRgb:[.002,.002,.002],metallic:.04,roughness:.22,ior:r,transmission:.65,pbrSource:`gate1-flibe-fluoride-crystal`}}if(o===`fluid`||o===`vapor-mie`){let e=r[0].c.pbr?.ior||1.333,n=ce(e);if(o===`vapor-mie`){let e=t(()=>.91);return{albedoLinear:[u(e.r),u(e.g),u(e.b)],f0Rgb:[n,n,n],nRgb:[1.05,1.05,1.05],kRgb:[0,0,0],metallic:0,roughness:.35,ior:1.05,transmission:.45,pbrSource:`gate2-h2o-mie-vapor`}}let i=t(e=>q(.1+.72*Math.exp(-2.8*q((e-470)/230,0,1)**2.1),.08,.88));return{albedoLinear:[u(i.r),u(i.g),u(i.b)],f0Rgb:[n,n,n],nRgb:[e,e,e],kRgb:[0,0,0],metallic:.04,roughness:.16,ior:e,transmission:.8,pbrSource:`gate2-h2o-oh-overtone-beer-lambert`}}let c=[0,0,0],l=[0,0,0],d=[0,0,0],f=[0,0,0],p=0,m=0;for(let e of r){let t=e.x,n=e.c.pbr;for(let e=0;e<3;e+=1){let r=Number(n.nRgb?.[e]??1.5),i=Number(n.kRgb?.[e]??0);c[e]+=t*r,l[e]+=t*i,d[e]+=t*Number(n.f0Rgb?.[e]??.5),f[e]+=t*Number(n.albedoLinear?.[e]??.5)}p+=t*Number(n.metallic??.85),m+=t}let h=m>1e-9?1/m:1;for(let e=0;e<3;e+=1)c[e]=q(c[e]*h,.05,8),l[e]=q(l[e]*h,0,12),d[e]=q(d[e]*h,.02,.99),f[e]=q(f[e]*h,.02,.99);let g=q(p*h,0,.98),_=s===`brushed-steel`?.52:s===`machined`&&r.length>1?.78:1,v=f.map(e=>q(e*_,.04,.98)),y=d.map(e=>q(e*(.65+.35*_),.04,.99)),b=s===`polished`?.18:s===`brushed-steel`?.38:o===`metallic-composite`?.36:q(r[0].c.pbr?.roughness||.24,.18,.42);return{albedoLinear:v,f0Rgb:y,nRgb:c,kRgb:l,metallic:s===`brushed-steel`?q(g*.74,.55,.82):g,roughness:b,ior:c[1],transmission:0,pbrSource:r.length===1?r[0].c.pbr.source:`gate1-complex-nk-alloy-homogenization`}}function pe(e,t,{debyeTempK:n,rho300OhmM:r,rhoSolid:i,molarMassKgMol:a}){let o=e.superconductorClass;if(!o)return{tc0K:0,bc2T:0};let s=t.find(e=>e.c.key===`Nb`)?.c||t[0].c,c=i/Math.max(.001,a)*oe;if(o===`bcs-element`){let e=q(s.superconductingTcK||9.25,4,15),t=q(.18*e,.4,3);return{tc0K:Number(e.toFixed(2)),bc2T:Number(t.toFixed(2))}}if(o===`a15-intermetallic`){let e=.13,t=q(s.superconductingTcK||9,5,15),i=Math.log(Math.max(2,n/(1.45*t))),a=q(q((1.04+e*i)/Math.max(.25,i*(1-.62*e)-1.04),.65,1.35)*1.46,.9,2.1),o=-1.04*(1+a)/Math.max(.08,a-e*(1+.62*a)),l=q(n/1.45*Math.exp(o),10,25),u=Math.max(1.2,s.dosAtFermi*2.1)/W,d=Math.PI*Math.PI/3*U*U*u*c*(1+a),f=3060*Math.max(12e-8,r*.26)*d*l,p=1.84*l*1.18,m=q(Math.min(f,p*1.08),16,36);return{tc0K:Number(l.toFixed(2)),bc2T:Number(m.toFixed(2))}}if(o===`bcc-alloy-sc`){let e=q(t.reduce((e,t)=>e+t.x*(t.c.dosAtFermi||1.1),0)*1,.75,2.2),i=q(.305+.22*e*(350/Math.max(180,n))**.35,.5,1.3),a=-1.04*(1+i)/Math.max(.08,i-.13*(1+.62*i)),o=q(n/1.45*Math.exp(a),5,14),s=e/W,l=Math.PI*Math.PI/3*U*U*s*c*(1+i),u=3060*Math.max(45e-8,r*.82)*l*o,d=1.84*o,f=q(Math.min(u,d*.95),9,20);return{tc0K:Number(o.toFixed(2)),bc2T:Number(f.toFixed(2))}}if(o===`cuprate-hts`){let e=t.find(e=>e.c.key===`Cu`)?.c||t[0].c,n=q(e.dftUHubbardEv||7.5,5.5,9.5),r=.48,i=q(4*r*r/n*.064*W/U,65,110),a=Math.sqrt(2*(e.fermiEnergyEv*W)/91093837e-38)*.082,o=2.14*U*i,s=q(ae*a/(Math.PI*o),1.1e-9,3.2e-9),c=q(G/(2*Math.PI*s*s)*.42,22,95);return{tc0K:Number(i.toFixed(2)),bc2T:Number(c.toFixed(2))}}return{tc0K:0,bc2T:0}}var Y=Object.freeze({"316ln":`Fe70Cr19Ni11`,steel316ln:`Fe70Cr19Ni11`,hastelloyn:`Ni71Mo16Cr7Fe5`,"zr2.5nb":`Zr97_5Nb2_5`,zr25nb:`Zr97_5Nb2_5`});function me(t){let n=!!(t&&typeof t==`object`&&t.composition),r=!n&&typeof t==`string`?g(t):``,i=!n&&(typeof t==`number`?!Number.isFinite(t)||Math.trunc(t)<1||Math.trunc(t)>118:typeof t==`string`?!r||ee(r):!0),a=n?``:i?`Fe`:typeof t==`number`?String(Math.trunc(t)):String(t).trim(),o=n?``:g(a)||a,s=w(o),c=n?``:o.toLowerCase(),l=n?null:s?o:Y[c]||o,u=n?t:le[a]||le[l]||(s?null:le[Object.keys(le).find(e=>e.toLowerCase()===String(l||``).trim().toLowerCase())])||null;if(!u){let e=o||`Fe`,t=e.toLowerCase(),n=!w(e)&&(h(e)||y(e)||x(e)||[`h2o`,`ch4`,`nh3`,`co2`,`h2so4`].includes(t))?`raw:${t}`:`raw:${e}`;if(ue.has(n))return ue.get(n);let r=de(e),i=r.crystalStructure.includes(`fcc`)?.0022:r.crystalStructure.includes(`hcp`)?.0035:.0034,a=6e10*(Math.max(5e9,r.shearModulusPa)/6e10)**.72,s=q((Math.max(700,r.meltTempK)/1800)**.78,.72,1.85),c=Number(q(a*i*s*1e-6,40,950).toFixed(1)),l=q((3*r.bulkModulusPa-2*r.shearModulusPa)/Math.max(1e6,2*(3*r.bulkModulusPa+r.shearModulusPa)),.08,.46),u=r.bulkModulusPa/Math.max(1e6,r.shearModulusPa),d=r.isMetal?Math.max(u,2.05):Math.min(u,1.52),f=_({bulkModulusPa:r.bulkModulusPa,densityKgPerM3:r.rhoSolid,pughRatio:d,isMetal:r.isMetal,meltTempK:r.meltTempK,boilTempK:r.boilTempK,heatCapacityJPerKgK:r.cpJKgK}),p=q(Number(r.cohesiveEv)||3.5,.3,14),m=q((r.youngsModulusPa/35e9)**.26,.42,2.35),g=d>=1.75?9.5+6*(d-1.75):.58+.28*d,v=q(.42*(p/3.5)**.55*(r.shearModulusPa/2e10)**.22*g,.28,14),b=q(r.isMetal?.32*(r.shearModulusPa/25e9)**.3*Math.max(.45,2.6-.35*d):v*1.45,.18,4.5),S=q((298.15/Math.max(20,r.meltTempK)-.78)/.22,0,1),ee=q(r.isMetal?.48-.14*q(r.rhoSolid/2e4,0,1):.56,.24,.72),C=q((r.isMetal?.35:.46)*(1-.76*S),.09,.75),T=Object.freeze({...r.dyn,schema:V,engineeringId:e,formula:r.dyn.key,crystalStructure:r.crystalStructure,rhoSolid:Number(r.rhoSolid.toFixed(1)),rhoLiquid:Number(r.rhoLiquid.toFixed(1)),bulkModulusPa:r.bulkModulusPa,shearModulusPa:r.shearModulusPa,youngsModulusPa:r.youngsModulusPa,youngsGPa:Number((r.youngsModulusPa*1e-9).toFixed(2)),poissonRatio:Number(l.toFixed(3)),pughRatio:Number(d.toFixed(3)),isDuctile:d>=1.75,youngsEffNorm:Number(m.toFixed(4)),fractureStressNorm:Number(v.toFixed(4)),yieldStressNorm:Number(b.toFixed(4)),restitution:Number(ee.toFixed(4)),frictionMu:Number(C.toFixed(4)),gruneisenGamma:Number(f.gamma0.toFixed(3)),hugoniotSlopeS:Number(f.s.toFixed(3)),bulkSoundSpeedMS:Number(f.c0.toFixed(1)),meltTempK:Number(r.meltTempK.toFixed(1)),boilTempK:Number(r.boilTempK.toFixed(1)),cpJKgK:Number(r.cpJKgK.toFixed(1)),thermalCondWMK:Number(r.thermalCondWMK.toFixed(2)),latentHeatFusionJKg:Number(r.latentHeatFusionJKg.toFixed(0)),latentHeatVapJKg:Number(q(r.latentHeatVapJKg||10.5*H*r.boilTempK/Math.max(.004,r.molarMassKgMol/Math.max(1,r.atomsPerConstituent)),4e5,25e6).toFixed(0)),thermalExpK1:Number(q(f.gamma0*r.rhoSolid*r.cpJKgK/(3*Math.max(1e9,r.bulkModulusPa)),32e-7,26e-5).toExponential(3)),electricalConductivitySPerM:r.electricalConductivitySPerM,electricalResistivityOhmM:r.electricalResistivityOhmM,staticDielectricConstant:r.staticDielectricConstant,magneticSusceptibilitySi:r.magneticSusceptibilitySi,relativePermeability:r.relativePermeability,magneticPhase:r.magneticPhase,curieOrNeelTempK:r.curieOrNeelTempK,yieldMPa:c,debyeTempK:Number(r.debyeTempK.toFixed(1)),tc0K:Number((r.superconductingTcK||0).toFixed(2)),bc2T:Number((r.superconductingTcK>0?q(.18*r.superconductingTcK,.2,3):0).toFixed(2)),molarMassKgMol:r.molarMassKgMol,meanAtomicMassKgMol:r.molarMassKgMol/Math.max(1,r.atomsPerConstituent),constituents:Object.freeze([{key:r.key,moleFrac:1}]),derivationLaw:`gate1-2-single-constituent-peierls`,source:`ulg-gate1-2-banks`,scientificValidation:!1});return ue.set(n,T),T}let d=`rec:${u.id}`;if(!n&&ue.has(d))return ue.get(d);let f=Object.entries(u.composition||{}).filter(([,e])=>Number(e)>0);if(f.length===0)return me(`Fe`);let p=f.reduce((e,[,t])=>e+Number(t),0)||1,m=f.map(([e,t])=>({sym:e,x:Number(t)/p,c:de(e)})),v=m.reduce((e,t)=>e+t.x*t.c.molarMassKgMol,0),b=m.reduce((e,t)=>e+t.x*t.c.atomsPerConstituent,0)||1,S=v/Math.max(1,b);for(let e of m)e.w=e.x*e.c.molarMassKgMol/Math.max(1e-6,v);let T=u.bondClass===`fluorite-oxide-fuel`||u.bondClass===`covalent-carbide`||u.bondClass===`ionic-eutectic-salt`||u.bondClass===`cuprate-ceramic`||u.bondClass===`oxide-enamel`||u.bondClass===`organic-char`||u.bondClass===`fluid`||u.bondClass===`vapor-mie`||u.superconductorClass===`a15-intermetallic`,E=u.formula?C(u.formula):null,D=T&&E&&E.totalAtoms>=1?E.molarMassKgMol:v,O=D,k=0;for(let e of m){let t=e.c.rhoSolid;e.c.isVolatileGasElem&&(t=u.bondClass===`fluorite-oxide-fuel`||u.bondClass===`cuprate-ceramic`||u.bondClass===`oxide-enamel`||u.bondClass===`ceramic-mineral`?Math.max(e.c.rhoSolid,2650):u.bondClass===`ionic-eutectic-salt`?Math.max(e.c.rhoSolid,3450):Math.max(e.c.rhoSolid,1450)),k+=e.w/Math.max(150,t)}let A=1/Math.max(1e-6,k),te=u.bondClass===`covalent-carbide`?1.07:u.bondClass===`fluorite-oxide-fuel`?1.02:u.bondClass===`ionic-eutectic-salt`?1.04:u.bondClass===`cuprate-ceramic`?1.55:u.bondClass===`porous-coal`?.62:u.bondClass===`organic-char`?.5:1,j=u.bondClass===`organic-char`?q(A*te,650,1050):q(A*te,450,22e3),M=u.bondClass===`fluid`?m[0].c.rhoLiquid:q(j*(u.bondClass===`ionic-eutectic-salt`?.91:.9),400,2e4),N=0;for(let e of m)e.vol=e.w/Math.max(400,e.c.isVolatileGasElem?2600:e.c.rhoSolid),N+=e.vol;for(let e of m)e.v=e.vol/Math.max(1e-9,N);let P=0,F=0,I=0,L=0;for(let e of m){let t=e.c.isVolatileGasElem?115e9:e.c.bulkModulusPa,n=e.c.isVolatileGasElem?52e9:e.c.shearModulusPa;P+=e.v*t,F+=e.v/Math.max(1e8,t),I+=e.v*n,L+=e.v/Math.max(5e7,n)}let R=q(.5*(P+1/Math.max(1e-15,F)),1e9,5e11),z=q(.5*(I+1/Math.max(1e-15,L)),5e8,35e10);if(u.bondClass===`layered-graphite`||u.bondClass===`porous-coal`){let e=u.bondClass===`porous-coal`?.04:.14;R=q(R*e,4e9,45e9),z=q(e*.55*z,18e8,22e9)}else if(u.bondClass===`organic-char`){let e=q(j/1500,.35,.85),t=e*e*.14;R=q(R*t,45e8,18e9),z=q(z*t*.5,15e8,85e8)}else u.bondClass===`ionic-eutectic-salt`?(R=q(R*.42,14e9,45e9),z=q(z*.32,6e9,22e9)):u.bondClass===`covalent-carbide`?(R=q(R*.56,16e10,29e10),z=q(z*.56,11e10,2e11)):u.bondClass===`ceramic-mineral`?(R=q(R*.42,18e9,85e9),z=q(z*.42,1e10,48e9)):u.bondClass===`oxide-enamel`?(R=q(R*.72,25e9,26e10),z=q(z*.72,12e9,13e10)):u.bondClass===`cuprate-ceramic`&&(R=q(R*1.92,6e10,15e10),z=q(z*1.92,28e9,75e9));let ne=9*R*z/Math.max(1e6,3*R+z),re=q((3*R-2*z)/Math.max(1e6,2*(3*R+z)),.08,.46),ie=R/Math.max(1e6,z),B=m.reduce((e,t)=>t.x>e.x?t:e,m[0]),W=u.bondClass===`metallic`||u.bondClass===`metallic-alloy`||u.bondClass===`metallic-composite`,G;if(u.bondClass===`fluid`||u.bondClass===`vapor-mie`)G=1;else if(u.bondClass===`layered-graphite`||u.bondClass===`porous-coal`)G=q(z*.0082*1e-6,12,145);else if(u.bondClass===`organic-char`)G=q(z*.0125*1e-6,28,70);else if(!W)G=q(z*.0042*1e-6,45,420);else{let e=B.c.crystalStructure,t=e.includes(`fcc`)?.002:e.includes(`hcp`)?.0033:.0031,n=6e10*(Math.max(5e9,z)/6e10)**.72,r=q((Math.max(700,B.c.meltTempK)/1800)**.78,.72,1.85),i=n*t*r,a=0;for(let e of m){if(e===B)continue;let t=Math.abs(e.c.latticeConstantA-B.c.latticeConstantA)/Math.max(1.5,B.c.latticeConstantA),n=Math.abs(e.c.shearModulusPa-B.c.shearModulusPa)/Math.max(1e9,B.c.shearModulusPa),r=(n*n+16*t*t)**.75;a+=r*Math.sqrt(q(e.x,0,.5))}let o=.0034*n*Math.min(.45,a),s=u.superconductorClass===`a15-intermetallic`?1.24:1;G=q((i+o)*s*1e-6,75,780)}let K;K=u.bondClass===`ionic-eutectic-salt`?q(4.05*H/Math.max(.006,S),850,2650):q(m.reduce((e,t)=>e+t.w*t.c.cpJKgK,0),120,4600);let J=Math.sqrt((R+4/3*z)/Math.max(200,j)),ce=Math.sqrt(z/Math.max(200,j)),he=Math.cbrt(3/(1/J**3+2/ce**3)),ge=j/Math.max(.004,S)*oe,_e=q(ae/U*Math.cbrt(6*Math.PI*Math.PI*ge)*he,120,1650),X,ve;if(W){let e=m.filter(e=>e.c.isMetal),t=e.reduce((e,t)=>e+t.x,0)||1,n=e.length>0?e.reduce((e,n)=>e+n.x/t*n.c.electricalResistivityOhmM,0):m.reduce((e,t)=>e+t.x*t.c.electricalResistivityOhmM,0),r=0;for(let e=0;e<m.length;e+=1)for(let t=e+1;t<m.length;t+=1){let n=m[e],i=m[t],a=Math.abs((n.c.Z||26)-(i.c.Z||14)),o=a*a/(1+a/4.2*(a/4.2)),s=!n.c.isMetal||!i.c.isMetal,c=u.superconductorClass===`a15-intermetallic`&&(n.c.isTransitionSolid&&i.c.pOcc>0||i.c.isTransitionSolid&&n.c.pOcc>0),l=n.c.isTransitionSolid&&i.c.isTransitionSolid;r+=(s?15e-7:c?135e-8:l?82e-8:21e-8)*n.x*i.x*(s?4.5:c?4.2:Math.max(1,o))}X=q(1/Math.max(15e-9,n+r),25e4,8e7),ve=m.length===1?m[0].c.thermalCondWMK:q(se*X*298.15+5.5,6,380)}else if(u.bondClass===`layered-graphite`)X=11e4,ve=98;else if(u.bondClass===`porous-coal`)X=100,ve=.45;else if(u.bondClass===`ionic-eutectic-salt`)X=q(2.2/Math.max(.006,S),80,350),ve=Number(q(3*U*Math.cbrt(ge*ge)*he*.595,.45,1.8).toFixed(2));else if(u.bondClass===`fluid`||u.bondClass===`vapor-mie`)X=m[0].c.electricalConductivitySPerM,ve=m[0].c.thermalCondWMK;else{X=u.bondClass===`cuprate-ceramic`?25e4:u.bondClass===`covalent-carbide`?120:u.bondClass===`fluorite-oxide-fuel`?.001:u.bondClass===`oxide-enamel`?u.opticalChromophore===`magnetite-ivct`?12e3:1e-5:u.bondClass===`organic-char`?1e-9:1e-6;let e=Math.cbrt(1/Math.max(1e24,ge))*1e10,t=u.bondClass===`covalent-carbide`?1.45:u.bondClass===`fluorite-oxide-fuel`?1.85:u.bondClass===`organic-char`?2.8:u.bondClass===`ceramic-mineral`?1.95:1.75,n=u.bondClass===`covalent-carbide`?15:u.bondClass===`oxide-enamel`?10:u.bondClass===`fluorite-oxide-fuel`?3:u.bondClass===`cuprate-ceramic`?13:8,r=q(S*1e3,6,95),i=(u.bondClass===`ceramic-mineral`?.55:u.bondClass===`organic-char`?.14:.72)*(304e-8*r*e*_e**3)/(t*t*300*n**(2/3)),a=.4*U*Math.cbrt(ge*ge)*he,o=u.bondClass===`cuprate-ceramic`?se*X*298.15:0;ve=q(Math.max(i,a)+o,.05,38)}let Z,Q,ye;if(u.bondClass===`ionic-eutectic-salt`){let e=m.filter(e=>e.c.isElement&&e.c.sOcc===1&&e.c.pOcc===0&&e.c.dOcc===0),t=m.filter(e=>e.c.isElement&&e.c.sOcc===2&&e.c.pOcc===0&&e.c.dOcc===0),n=e.reduce((e,t)=>e+t.x,0),r=t.reduce((e,t)=>e+t.x,0),i=Math.max(1e-6,n+r),a=n>0?q(n/i,.25,.92):.667,o=n>0?e.reduce((e,t)=>e+t.x/n*t.c.meltTempK,0):454,s=r>0?t.reduce((e,t)=>e+t.x/r*t.c.meltTempK,0):1560,c=q(o*2.46,900,1280),l=q(s*.53,720,960),u=2.9*H*c,d=e.length>1?Math.max(...e.map(e=>e.x/i)):a,f=r>0?34e-5:18e-5,p=1/c-H/u*Math.log(q(d,.25,.9))+f;Z=Number(q(1/p,620,860).toFixed(1)),Q=Number(q(Z*2.32,1450,1900).toFixed(1));let h=.72*u*n+.85*H*l*r;ye=Number(q(h/Math.max(.004,S),15e4,65e4).toFixed(0))}else if(u.bondClass===`fluorite-oxide-fuel`)Z=q((m.find(e=>e.c.isElement&&!e.c.isVolatileGasElem)?.c||m[0].c).meltTempK*2.28,2500,3450),Q=q(Z*1.24,3200,4400),ye=q(K*Z*.28,18e4,4e5);else if(u.bondClass===`covalent-carbide`)Z=q(m.reduce((e,t)=>e+t.x*t.c.meltTempK,0)*1.06,2400,3050),Q=q(Z*1.38,3400,4400),ye=q(K*Z*.25,35e4,12e5);else if(u.bondClass===`porous-coal`)Z=680,Q=1150,ye=25e4;else if(u.bondClass===`organic-char`)Z=610,Q=860,ye=18e4;else if(u.bondClass===`fluid`||u.bondClass===`vapor-mie`)Z=m[0].c.meltTempK,Q=m[0].c.boilTempK,ye=m[0].c.latentHeatFusionJKg;else{let e=m.filter(e=>!e.c.isVolatileGasElem),t=e.length>0?e:m,n=t.reduce((e,t)=>e+t.x,0)||1,r=t.reduce((e,t)=>e+t.x/n*t.c.meltTempK,0),i=0;for(let e=0;e<t.length;e+=1)for(let r=e+1;r<t.length;r+=1)i+=t[e].x/n*(t[r].x/n)*Math.abs(t[e].c.meltTempK-t[r].c.meltTempK)*.22;Z=q(r-i,200,3950);let a=t.reduce((e,t)=>e+t.x/n*t.c.boilTempK,0);Q=q(Math.max(Z+250,a),Z+250,6400),ye=q(m.reduce((e,t)=>e+t.w*t.c.latentHeatFusionJKg,0),3e4,2e6)}let be=u.bondClass===`fluid`||u.bondClass===`vapor-mie`?q(m.reduce((e,t)=>e+t.x*t.c.debyeTempK,0),80,1800):_e,xe=1/Math.max(1e-12,X),Se=pe(u,m,{debyeTempK:be,rho300OhmM:xe,rhoSolid:j,molarMassKgMol:S}),Ce=fe(u,m,{rhoSolid:j,meltTempK:Z}),we=Ce.metallic>=.45,Te=we?Math.max(ie,2.05):Math.min(ie,1.52),$=_({bulkModulusPa:R,densityKgPerM3:j,pughRatio:Te,isMetal:we,meltTempK:Z,boilTempK:Q,heatCapacityJPerKgK:K}),Ee=q(m.reduce((e,t)=>e+t.x*t.c.cohesiveEv,0),.3,14),De=q((ne/35e9)**.26,.42,2.35),Oe=Te>=1.75?9.5+6*(Te-1.75):.58+.28*Te,ke=q(.42*(Ee/3.5)**.55*(z/2e10)**.22*Oe,.28,14),Ae=q(we?.32*(z/25e9)**.3*Math.max(.45,2.6-.35*Te):ke*1.45,.18,4.5),je=q((298.15/Math.max(20,Z)-.78)/.22,0,1),Me=q(we?.48-.14*q(j/2e4,0,1):.56,.24,.72),Ne=q((we?.35:.46)*(1-.76*je),.09,.75),Pe=u.bondClass===`ionic-eutectic-salt`?Number(q(.0024*Math.sqrt(S*1e3*Z)*.032,.002,.025).toFixed(5)):q(m.reduce((e,t)=>e+t.x*t.c.viscLiquidPaS,0),3e-4,.05),Fe=q(m.reduce((e,t)=>e+t.x*t.c.surfaceTensionNM,0),.04,2.5),Ie=u.bondClass===`fluid`||u.bondClass===`vapor-mie`||u.bondClass===`molecular-covalent`?m.length===1&&m[0].c.latentHeatVapJKg>1e5?m[0].c.latentHeatVapJKg:10.5*H*Q/Math.max(.01,D):u.bondClass===`ionic-eutectic-salt`?22*H*Q/Math.max(.02,D):10.5*H*Q/Math.max(.004,S),Le=Number(q(Ie,4e5,25e6).toFixed(0)),Re=B.c.magneticPhase,ze=B.c.curieOrNeelTempK,Be=m.reduce((e,t)=>e+t.x*t.c.magneticSusceptibilitySi,0);if(W){let e=m.reduce((e,t)=>e+(t.c.magneticPhase===`ferromagnetic`?0:t.x),0);B.c.magneticPhase===`ferromagnetic`&&e>=.18?(Re=`paramagnetic`,ze=0,Be=.002):Re!==`ferromagnetic`&&(ze=0,Be=q(Be,-2e-4,.005))}else if(u.opticalChromophore===`magnetite-ivct`)Re=`ferrimagnetic`,ze=858,Be=4;else{let e=m.some(e=>e.c.isTransitionSolid||e.c.Z>=58);Re=e?`paramagnetic`:`diamagnetic`,ze=0,Be=e?.0012:-12e-6}let Ve=Math.max(1e-4,1+Be),He=Object.freeze({schema:V,engineeringId:u.id,key:u.formula,lookupKey:String(u.id||u.formula||`custom`).toLowerCase(),formula:u.formula,name:u.name,family:m.length===1?m[0].c.isElement?`element`:`compound`:`engineering-alloy`,bondClass:u.bondClass,isotopicEnrichment:u.isotopicEnrichment||null,crystalStructure:B.c.crystalStructure,molarMassKgMol:Number(O.toFixed(6)),meanAtomicMassKgMol:Number(S.toFixed(6)),rhoSolid:Number(j.toFixed(1)),rhoLiquid:Number(M.toFixed(1)),bulkModulusPa:R,shearModulusPa:z,youngsModulusPa:ne,youngsGPa:Number((ne*1e-9).toFixed(2)),poissonRatio:Number(re.toFixed(3)),pughRatio:Number(Te.toFixed(3)),isDuctile:Te>=1.75,isMetal:we,cohesiveEv:Number(Ee.toFixed(3)),yieldMPa:Number(G.toFixed(1)),meltTempK:Number(Z.toFixed(1)),boilTempK:Number(Q.toFixed(1)),cpJKgK:Number(K.toFixed(1)),thermalCondWMK:Number(ve.toFixed(2)),latentHeatFusionJKg:Number(ye.toFixed(0)),latentHeatVapJKg:Le,thermalExpK1:Number(q($.gamma0*j*K/(3*Math.max(1e9,R)),32e-7,26e-5).toExponential(3)),viscLiquidPaS:Number(Pe.toFixed(5)),surfaceTensionNM:Number(Fe.toFixed(4)),debyeTempK:Number(be.toFixed(1)),tc0K:Se.tc0K,bc2T:Se.bc2T,electricalConductivitySPerM:X,electricalResistivityOhmM:xe,staticDielectricConstant:m.reduce((e,t)=>e+t.x*t.c.staticDielectricConstant,0),magneticSusceptibilitySi:Be,relativePermeability:Ve,magneticPhase:Re,curieOrNeelTempK:ze,youngsEffNorm:Number(De.toFixed(4)),fractureStressNorm:Number(ke.toFixed(4)),yieldStressNorm:Number(Ae.toFixed(4)),druckerPragerMu:we?.14:.52,contactAngleCos:we?.38:u.bondClass===`layered-graphite`||u.bondClass===`porous-coal`?-.45:.52,gruneisenGamma:Number($.gamma0.toFixed(3)),hugoniotSlopeS:Number($.s.toFixed(3)),bulkSoundSpeedMS:Number($.c0.toFixed(1)),restitution:Number(Me.toFixed(3)),frictionMu:Number(Ne.toFixed(3)),albedoLinear:Object.freeze(Ce.albedoLinear),f0Rgb:Object.freeze(Ce.f0Rgb),nRgb:Object.freeze(Ce.nRgb),kRgb:Object.freeze(Ce.kRgb),metallic:Number(Ce.metallic.toFixed(3)),roughness:Number(Ce.roughness.toFixed(3)),ior:Number(Ce.ior.toFixed(3)),transmission:Number(Ce.transmission.toFixed(3)),pbrSource:Ce.pbrSource,constituents:Object.freeze(m.map(e=>Object.freeze({key:e.c.key,moleFrac:Number(e.x.toFixed(4)),massFrac:Number(e.w.toFixed(4))}))),derivationLaw:`vegard-vrh-fleischer-nordheim-wf-mcmillan-cie1931`,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,source:`ulg-gate1-2-homogenized-engineering-material`,scientificValidation:!1});return n||ue.set(d,He),He}function he({shape:e=`cylinder`,materialId:t=`Fe97Ni3`,radiusM:n=.5,innerRadiusM:r=0,lengthM:i=1,widthM:a=.2,heightM:o=.2,fillFactor:s=1,count:c=1}={}){let l=me(t),u=l.rhoSolid,d=Math.max(1,Number(c)||1),f=q(Number(s)||1,.05,1),p=0,m=0,h=0;if(e===`cylinder`||e===`ring`){let e=Math.max(.001,Number(n)||.5),t=q(Number(r)||0,0,e*.99),a=Math.max(.001,Number(i)||1);p=Math.PI*(e*e-t*t)*a*f;let o=p*u;m=.5*o*(e*e+t*t),h=.25*o*(e*e+t*t)+1/12*o*a*a}else{let e=Math.max(.001,Number(i)||1),t=Math.max(.001,Number(a)||.2),n=Math.max(.001,Number(o)||.2);p=e*t*n*f;let r=p*u;m=1/12*r*(t*t+n*n),h=1/12*r*(e*e+n*n)}return Object.freeze({materialId:l.engineeringId,rhoSolidKgM3:u,volumeM3:p*d,massKg:p*u*d,iAxisKgM2:m*d,iTransKgM2:h*d})}function ge(){let e=f(`H2O`,373.15,101325),t=C(`H2O`).molarMassKgMol,n=H/Math.max(1e-4,t);return Object.freeze({molarMassKgMol:t,rSteamJKgK:Number(n.toFixed(3)),tBoil1AtmK:e.tBoilK,tCritK:e.tCritK,tTripleK:e.tTripleK,pTriplePa:e.pTriplePa,latentHeatVap1AtmJPerKg:e.latentHeatVapJPerKg,cpLiquidJKgK:e.cpJPerKgK,source:e.source})}export{D as a,re as c,ne as d,I as f,O as i,F as l,me as n,B as o,z as p,ge as r,ie as s,he as t,P as u};