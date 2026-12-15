import{Ja as e,Ua as t}from"./src-oZ0GA3-S.js";import{$ as n,Y as r,et as i,nt as a,ot as o}from"./lawAdapterContract-DPCRz979.js";import{_ as s,m as c}from"./webgpuComputeLayout-40Q0HyHX.js";import{$ as l,R as u,T as d,V as f,X as p,Z as m,et as h,gt as g,it as _,ot as v,tt as y}from"./canonicalMaterialLookup-DxtrwdeI.js";import{r as ee}from"./molecularHartreeFockWebGpu-DHfezlgC.js";var te=`ulg.gpumath.molecular-dynamics-webgpu.v1`,b=Object.freeze({LENNARD_JONES:0,MORSE_EAM:1,STILLINGER_WEBER:2}),x=Object.freeze({EQUILIBRIUM:0,STRAIN:1,ACOUSTIC:2,SHEAR_NEMD:3,THERMAL_NEMD:4,SURFACE_SLAB:5}),S=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),C=10.1805057,w=8617333262e-14,T=128,E=131072,D=`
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
`;function O(e,{positions:t,velocities:n,boxLengthsA:r,potentialModel:i=b.LENNARD_JONES,epsilonEv:a=.0103,sigmaOrR0A:o=3.405,alphaOrLambda:l=1.5,rcutA:u=8.5,eamAEv:d=0,eamBeta:f=1.2,swGamma:p=1.2,dtFs:m=2,targetTemperatureK:h=0,thermostatCouplingFs:g=0,rNearestNeighborA:_=null,idealCoordination:v=null,meltingPointK:y=null,bulkModulusGPa:ee=null,cohesiveEnergyEv:O=null,crystalStructure:k=null,gravityEnabled:A=!1,gravityAccelInternal:j=null}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createMolecularDynamicsSessionWebGpu requires a live WebGPU GPUDevice`);let M=t instanceof Float32Array?t:Float32Array.from(t),N=n instanceof Float32Array?n:Float32Array.from(n),P=Math.floor(M.length/4);if(!(P>=2&&N.length===P*4))throw RangeError(`Invalid MD buffers: atomCount=${P}, velFloats=${N.length}`);let F=Number(e.limits?.maxStorageBufferBindingSize)||128*1024*1024;if(P*32>F)throw RangeError(`MD init_state (${P*32} B) exceeds device maxStorageBufferBindingSize (${F} B)`);let I=Array.isArray(r)?[Number(r[0]),Number(r[1]),Number(r[2])]:[Number(r),Number(r),Number(r)],L=String(k||``).toLowerCase(),ne=Number.isFinite(Number(_))&&Number(_)>.8?Number(_):i===b.LENNARD_JONES?Number(o)*2**(1/6):Number(o),re=Number.isFinite(Number(v))&&Number(v)>=4?Number(v):L===`bcc`||L.startsWith(`cscl`)?14:L===`diamond`||L.startsWith(`zincblende`)||L.startsWith(`cristobalite`)?4:12,ie=Number.isFinite(Number(y))&&Number(y)>1?Number(y):Math.max(50,Number(h)||600),ae=Number.isFinite(Number(ee))&&Number(ee)>.2?Number(ee):Math.max(2,Math.min(350,Number(a)*160.22/Math.max(4,ne**3)*28)),oe=Math.max(1,Number(N[3])||28),se=Number.isFinite(Number(O))&&Number(O)>.01?Number(O):Math.max(.04,Number(a)*6+Number(d)*1.6),R=P<=2e3?1e4:Math.max(10,Math.floor(2e7/P)),ce=P<=2e3?1e4:Math.max(2,Math.floor(2e6/P)),le=P<=2e3?1e5:Math.max(10,Math.floor(2e7/P)),ue=P<=8e3?100:10,de=P<=4096?1:Math.max(2,Math.floor(P/4096)),fe=Math.ceil(P/de),pe=[c(0,`uniform`),c(1,`storage`),c(2,`storage`),c(3,`storage`),c(4,`storage`),c(5,`read-only-storage`),c(6,`storage`),c(7,`storage`)],z=t=>s(e,{cacheKey:`ulg-gpumath-md-${t}.v6`,label:`ulg-gpumath-md-${t}`,code:D,entryPoint:t,bindings:pe}),B=z(`reset_telemetry`),me=z(`clear_cell_list`),he=z(`build_cell_list`),ge=z(`apply_affine_strain`),_e=z(`inject_acoustic_pulse`),ve=z(`vv_half_kick_drift`),ye=z(`compute_eam_density`),be=z(`compute_forces`),xe=z(`vv_second_kick_reduce`),V=P*16,Se=(t,n,r)=>{let i=e.createBuffer({label:t,size:Math.max(16,n?n.byteLength:V),usage:r});return n&&e.queue.writeBuffer(i,0,n),i},Ce=e.createBuffer({label:`ulg-md-params`,size:176,usage:S.UNIFORM|S.COPY_DST}),we=Se(`ulg-md-pos`,M,S.STORAGE|S.COPY_DST|S.COPY_SRC),Te=Se(`ulg-md-vel`,N,S.STORAGE|S.COPY_DST|S.COPY_SRC),Ee=Se(`ulg-md-force`,new Float32Array(P*4),S.STORAGE|S.COPY_DST|S.COPY_SRC),De=Se(`ulg-md-unwrapped`,M,S.STORAGE|S.COPY_DST|S.COPY_SRC),Oe=new Float32Array(P*8);Oe.set(M,0),Oe.set(N,P*4);let H=Se(`ulg-md-init-state`,Oe,S.STORAGE|S.COPY_DST),U=e.createBuffer({label:`ulg-md-telemetry`,size:T*4,usage:S.STORAGE|S.COPY_SRC}),W=e.createBuffer({label:`ulg-md-telemetry-read`,size:T*4,usage:S.MAP_READ|S.COPY_DST}),ke=Math.min(F,(E+P+64)*4),Ae=Math.max(1,Math.min(E,Math.floor(ke/4)-P-16)),je=e.createBuffer({label:`ulg-md-linked-cell-grid`,size:Math.max(64,(Ae+P+16)*4),usage:S.STORAGE}),G=e.createBindGroup({layout:be.bindGroupLayout,entries:[Ce,we,Te,Ee,De,H,U,je].map((e,t)=>({binding:t,resource:{buffer:e}}))}),Me=Number(m)/C,K=[...I],Ne=Math.max(1,Number(h)||300),Pe=Ne*1.25,q=Math.max(1,Ne*.75),Fe=0,Ie=0,J=!1,Le=x.EQUILIBRIUM,Y=0,X=0,Z=0,Re=0,ze=0,Be=!!A,Ve=Number.isFinite(Number(j))&&Number(j)>0?Number(j):null,He=1,Ue=0,We=null,Ge=!1,Ke=()=>{if(!Be)return 0;if(Ve!=null)return Ve*He;let e=2*se/Math.max(1,oe*Math.max(12,I[1])),t=.14*se/Math.max(1,oe*Math.max(1.5,ne));return Math.max(15e-6,Math.min(t,e))*He},qe=()=>{let e=Math.max(.5,Number(u)),t=Math.max(1,Math.floor(I[0]/e)),n=Math.max(1,Math.floor(I[1]/e)),r=Math.max(1,Math.floor(I[2]/e));if(t*n*r>Ae){let e=Math.cbrt(Ae/(t*n*r));for(t=Math.max(1,Math.floor(t*e)),n=Math.max(1,Math.floor(n*e)),r=Math.max(1,Math.floor(r*e));t*n*r>Ae;)if(t>=n&&t>=r&&t>1)--t;else if(n>=r&&n>1)--n;else if(r>1)--r;else break}let i=t*n*r,a=+(P>=128&&i>=8);return{nx:t,ny:n,nz:r,totalCells:i,useCellList:a,nextBase:a?i:0}},Q=({collectTelemetry:t=!1,scaleVel:n=1,useThermostat:r=!1,hotScale:s=1,coldScale:c=1,strainSx:_=1,strainSy:v=1,strainSz:y=1,shearXY:ee=0,pulseAmp:te=0,pulsePol:b=0,dtScale:x=1}={})=>{let S=Math.max(.05,Math.min(1,Number(x)||1)),C=Number(m)*S,w=Me*S,T=qe(),E=r?Math.max(.45,.28*ne/Math.max(.02,w)):0,D=Ke(),O=Be&&D>0,k=Math.min(.85*ne,.14*I[1]),A=O?.025*oe/Math.max(4e-4,w*w):0,j=new ArrayBuffer(176),M=!!r|(O?2:0)|(Le&15)<<8;return new Uint32Array(j,0,4).set([P,i,de,M]),new Float32Array(j,16,4).set([I[0],I[1],I[2],w]),new Float32Array(j,32,4).set([a,o,l,u]),new Float32Array(j,48,4).set([d,f,p,h]),new Float32Array(j,64,4).set([g>0?C/g:0,n,+!!t,Y]),new Float32Array(j,80,4).set([s,c,_,v]),new Float32Array(j,96,4).set([y,ee,te,b]),new Uint32Array(j,112,4).set([T.nx,T.ny,T.nz,T.nextBase]),new Float32Array(j,128,4).set([ne,re,ie,E]),new Float32Array(j,144,4).set([R,ce,le,ue]),new Float32Array(j,160,4).set([D,O?Ue:0,k,A]),e.queue.writeBuffer(Ce,0,j),T},Je=Math.ceil(P/64);function Ye(e,t){t.nextBase>0&&(e.setPipeline(me.pipeline),e.dispatchWorkgroups(Math.max(1,Math.ceil(t.totalCells/64))),e.setPipeline(he.pipeline),e.dispatchWorkgroups(Je)),i===b.MORSE_EAM&&(e.setPipeline(ye.pipeline),e.dispatchWorkgroups(Je)),e.setPipeline(be.pipeline),e.dispatchWorkgroups(Je)}function Xe(e,{shearWallVel:t=0,thermalDeltaT:n=0}={}){Le=Math.max(0,Math.min(5,Math.trunc(Number(e)||0))),Y=Number(t)||0,X=Number(n)||0}function Ze(e,{accelInternal:t=null,strength:n=null}={}){let r=!!e;return t!==void 0&&(Ve=t!=null&&Number.isFinite(Number(t))&&Number(t)>0?Number(t):null),n!=null&&Number.isFinite(Number(n))&&Number(n)>0&&(He=Math.max(.1,Math.min(5,Number(n)))),r!==Be&&(Be=r,Ue=0,J=!1),Qe()}function Qe(){let e=Ke(),t=e*(1e6/(C*C));return{enabled:Be,strength:He,accelInternal:e,accelAPerPs2:t}}function $e({strainX:t=0,strainY:n=0,strainZ:r=0,shearXY:i=0}={}){if(Ge)return;let a=Math.max(.82,Math.min(1.22,1+Number(t||0))),o=Math.max(.82,Math.min(1.22,1+Number(n||0))),s=Math.max(.82,Math.min(1.22,1+Number(r||0))),c=Math.max(-.22,Math.min(.22,Number(i||0))),l=Math.max(K[0]*.78,Math.min(K[0]*2.35,I[0]*a)),u=Math.max(K[1]*.78,Math.min(K[1]*2.35,I[1]*o)),d=Math.max(K[2]*.78,Math.min(K[2]*2.35,I[2]*s)),f=l/Math.max(1e-6,I[0]),p=u/Math.max(1e-6,I[1]),m=d/Math.max(1e-6,I[2]);I[0]=l,I[1]=u,I[2]=d,Z=(I[0]-K[0])/Math.max(1e-6,K[0]),Re=(I[1]-K[1])/Math.max(1e-6,K[1]),ze+=c,Q({strainSx:f,strainSy:p,strainSz:m,shearXY:c});let h=e.createCommandEncoder({label:`ulg-md-apply-strain`}),g=h.beginComputePass();g.setBindGroup(0,G),g.setPipeline(ge.pipeline),g.dispatchWorkgroups(Je),g.end(),e.queue.submit([h.finish()]),J=!1}function et({polarization:t=`longitudinal`,amplitude:n=.36}={}){if(Ge)return;let r=+(t===`transverse`);Q({pulseAmp:Number(n)||.36,pulsePol:r});let i=e.createCommandEncoder({label:`ulg-md-inject-acoustic`}),a=i.beginComputePass();a.setBindGroup(0,G),a.setPipeline(_e.pipeline),a.dispatchWorkgroups(Je),a.end(),e.queue.submit([i.finish()])}function tt(){if(Ge)return;let t=e.createCommandEncoder({label:`ulg-md-reset-vacf`});t.copyBufferToBuffer(Te,0,H,V,V),e.queue.submit([t.finish()])}function nt(){if(Ge)return;let t=e.createCommandEncoder({label:`ulg-md-reset-msd`});t.copyBufferToBuffer(De,0,H,0,V),t.copyBufferToBuffer(Te,0,H,V,V),e.queue.submit([t.finish()])}async function rt(t=10,{readTelemetry:n=!0,temperatureK:r=h,nptBarostatGPa:i=null,nonBlocking:a=!1,dtScale:o=1}={}){if(Ge)return null;if(n&&We){if(a)return null;try{await We}catch{}if(Ge)return null}let s=Math.max(1,Math.trunc(Number(t))),c=Math.max(.05,Math.min(1,Number(o)||1)),l=Number(m)*c,d=Number(r)>0&&Number(g)>0,f=1;if(d&&Ne>0){let e=Math.max(1,Number(r)),t=Math.max(l,Number(g)),n=Math.exp(-(s*l)/t),i=e+(Ne-e)*n;f=Math.max(.15,Math.min(6,i/Math.max(.5,Ne)))**(.5/s)}let p=Math.max(5,Number(r)||300),_=Math.max(10,Math.min(p*.65,X||p*.35)),v=p+_,y=Math.max(5,p-_),ee=Math.max(1,Math.min(s,14)),b=Math.max(.5,Math.min(2.8,v/Math.max(10,Pe))),C=Math.max(.3,Math.min(1.6,y/Math.max(10,q))),E=Math.max(.96,Math.min(1.018,b**(.5/ee))),D=Math.max(.955,Math.min(1.015,C**(.5/ee)));if(!J||s>1){let t=e.createCommandEncoder({label:`ulg-md-batch-${s}`});if(!J){let e=Q({collectTelemetry:!1,scaleVel:1,useThermostat:!1,hotScale:1,coldScale:1,dtScale:c}),n=t.beginComputePass({label:`ulg-md-init-forces`});n.setBindGroup(0,G),Ye(n,e),n.end(),J=!0}if(s>1){let e=Q({collectTelemetry:!1,scaleVel:f,useThermostat:d,hotScale:E,coldScale:D,dtScale:c}),n=t.beginComputePass({label:`ulg-md-steps-loop`});n.setBindGroup(0,G);for(let t=0;t<s-1;t+=1)n.setPipeline(ve.pipeline),n.dispatchWorkgroups(Je),Ye(n,e),n.setPipeline(xe.pipeline),n.dispatchWorkgroups(Je);n.end()}e.queue.submit([t.finish()])}let O=e.createCommandEncoder({label:`ulg-md-final-step`}),k=Q({collectTelemetry:n,scaleVel:f,useThermostat:d,hotScale:E,coldScale:D,dtScale:c}),A=O.beginComputePass({label:`ulg-md-final-pass`});if(A.setBindGroup(0,G),n&&(A.setPipeline(B.pipeline),A.dispatchWorkgroups(2)),A.setPipeline(ve.pipeline),A.dispatchWorkgroups(Je),Ye(A,k),A.setPipeline(xe.pipeline),A.dispatchWorkgroups(Je),A.end(),n&&O.copyBufferToBuffer(U,0,W,0,T*4),e.queue.submit([O.finish()]),Fe+=s,Ie+=s*l,!n)return null;let j=(async()=>{if(await W.mapAsync(S.MAP_READ),Ge){try{W.unmap()}catch{}return null}let e=new Int32Array(W.getMappedRange().slice(0,T*4));W.unmap();let t=e[0]/R,n=e[1]/R,r=t+n,a=e[2]/R,o=e[3]/(ce*P),s=[e[4]/R,e[5]/R,e[6]/R],c=I[0]*I[1]*I[2],d=Math.max(1,3*P-3),f=P*oe,p=s[1]/Math.max(1e-6,f),m=Be?.5*(s[0]*s[0]+s[1]*s[1]+s[2]*s[2])/Math.max(1e-6,f):0,h=2*Math.max(1e-9,t-m)/(d*w);Ne=Number.isFinite(h)&&h>0?h:Ne,Ue=Be&&Number.isFinite(p)?p:0;let g=160.2176634,_=(2*t+a)/(3*c)*g,v=[e[7]/R/c*g,e[8]/R/c*g,e[9]/R/c*g],y=[(e[13]/R+e[10]/R)/c*g,(e[14]/R+e[11]/R)/c*g,(e[15]/R+e[12]/R)/c*g],ee=Math.max(0,.5*I[2]*(.5*(y[0]+y[1])-y[2])*.1),b=e[81]/le,C=b>1e-6?Math.max(-1.2,Math.min(1.2,e[80]/le/b)):0,E=e[82]/le,D=e[83]/le,O=e[116]/(ue*P),A=Math.max(0,e[117]),j=Math.max(0,e[118]),M=Math.max(0,e[119]),N=e[120]/(ue*P),F=Qe(),L=A/P,ie=j/P,se=M/P,de=Math.sqrt(Math.max(0,o))/Math.max(1.2,ne),pe=`solid`;se>=.45?pe=`vapor`:se>=.18&&ie+L>=.25?pe=`boiling`:(ie>=L||de>=.28)&&(pe=`liquid`);let z=new Float32Array(8),B=new Float32Array(8),me=new Float32Array(8),he=new Float32Array(8);for(let t=0;t<8;t+=1){let n=84+t*4,r=Math.max(0,e[n]);z[t]=r,r>0&&(B[t]=2*(e[n+1]/R)/(3*r*w),me[t]=e[n+2]/R/r,he[t]=e[n+3]/R/r)}if(Le===x.THERMAL_NEMD){let e=(B[0]+B[1])*.5,t=(B[4]+B[5])*.5;e>1&&(Pe=e),t>1&&(q=t)}let ge=null;if(Le===x.SHEAR_NEMD&&Y>1e-4){let e=Math.max(10,Math.abs(me[6]-me[1])*9822.7||2*Y*9822.7)/Math.max(1e-10,I[1]*.65*1e-10),t=Math.abs(v[0])*1e9;e>1&&t>0&&(ge=t/e)}let _e=null;if(Le===x.THERMAL_NEMD){let e=Math.max(1,Math.abs(B[0]-B[4])),t=Math.max(1e-10,.5*I[0]*1e-10),n=Math.max(1e-20,I[1]*I[2]*1e-20),r=.5*(Math.abs(E)+Math.abs(D))*1602176634e-28/(2*n*Math.max(1e-16,l*1e-15));r>0&&(_e=r/(e/t))}if(i!=null&&Number.isFinite(Number(i))){let e=Number(i),t=Math.max(5e-4,Math.min(.012,.065/Math.max(2,ae)));if(Le===x.STRAIN){let n=Math.max(.99,Math.min(1.01,1+t*(y[1]-e))),r=Math.max(.99,Math.min(1.01,1+t*(y[2]-e)));(Math.abs(n-1)>1e-5||Math.abs(r-1)>1e-5)&&$e({strainY:n-1,strainZ:r-1})}else{let n=Math.max(.985,Math.min(1.018,1+t*(_-e)));Math.abs(n-1)>1e-5&&$e({strainX:n-1,strainY:n-1,strainZ:n-1})}}let ve=new Float32Array(64),ye=u/64,be=P/c;for(let t=0;t<64;t+=1){let n=(t+.5)*ye,r=4*Math.PI*n*n*ye,i=Math.max(1e-9,fe*be*r);ve[t]=e[16+t]/i}let xe=c/Math.max(1e-6,K[0]*K[1]*K[2]),V=Math.abs(Z)>.005?Math.max(-.2,Math.min(.49,-Re/Z)):null;return Object.freeze({schema:te,backend:`webgpu`,usedCellList:k.nextBase>0,cellDims:Object.freeze([k.nx,k.ny,k.nz]),experimentMode:Le,totalSteps:Fe,timeFs:Ie,atomCount:P,boxLengthsA:Object.freeze([...I]),initBoxLengthsA:Object.freeze([...K]),volumeRatio:xe,strainX:Z,strainY:Re,shearXY:ze,poissonMeasured:V,kineticEnergyEv:t,potentialEnergyEv:n,totalEnergyEv:r,temperatureK:h,pressureGPa:_,diagPressureGPa:Object.freeze(y),msdA2:o,lindemannRatio:de,meanCoordination:O,idealCoordination:re,solidFraction:L,liquidFraction:ie,vaporFraction:se,emergentPhase:pe,gravityEnabled:F.enabled,gravityAccelInternal:F.accelInternal,gravityAccelAPerPs2:F.accelAPerPs2,meanYFrac:N,vacf:C,momentum:s,stressOffDiagGPa:v,surfaceTensionNPerM:ee,nemdViscosityPaS:ge,nemdThermalCondWPerMK:_e,slabTempK:B,slabVx:me,slabVy:he,rdf:ve})})();We=j;try{return await j}finally{We===j&&(We=null)}}async function $(){let t=e.createBuffer({size:V,usage:S.MAP_READ|S.COPY_DST}),n=e.createBuffer({size:V,usage:S.MAP_READ|S.COPY_DST}),r=e.createCommandEncoder({label:`ulg-md-read-pos-vel`});r.copyBufferToBuffer(we,0,t,0,V),r.copyBufferToBuffer(Te,0,n,0,V),e.queue.submit([r.finish()]);try{await Promise.all([t.mapAsync(S.MAP_READ),n.mapAsync(S.MAP_READ)]);let e=new Float32Array(t.getMappedRange().slice(0,V)),r=new Float32Array(n.getMappedRange().slice(0,V));return t.unmap(),n.unmap(),{positions:e,velocities:r}}finally{t.destroy(),n.destroy()}}return Object.freeze({schema:te,atomCount:P,rNearestNeighborA:ne,idealCoordination:re,get boxLengthsA(){return[...I]},get initBoxLengthsA(){return[...K]},positionsBuffer:we,velocitiesBuffer:Te,forcesBuffer:Ee,setExperimentMode:Xe,setGravity:Ze,getGravity:Qe,applyStrain:$e,injectAcousticPulse:et,resetVacfOrigin:tt,resetMsdOrigin:nt,stepBatch:rt,readPositionsAndVelocities:$,destroy(){Ge=!0;for(let e of[Ce,we,Te,Ee,De,H,U,W,je])try{e.destroy()}catch{}}})}function k(e,t=8,n=32){let r=Array.isArray(e)?e.length:0,i=new Float32Array(n),a=new Float32Array(n);if(r<4)return{freqsThz:i,vdos:a,peakThz:0,effectiveDebyeK:0};let o=Math.min(24,500/Math.max(1,t)),s=1e-6,c=0;for(let l=0;l<n;l+=1){let u=(l+.5)/n*o;i[l]=u;let d=2*Math.PI*u*.001,f=0;for(let n=0;n<r;n+=1){let i=.5*(1+Math.cos(Math.PI*n/Math.max(1,r-1)));f+=e[n]*i*Math.cos(d*n*t)}let p=Math.max(0,f);a[l]=p,p>s&&(s=p,c=l)}for(let e=0;e<n;e+=1)a[e]/=s;let l=i[c];return{freqsThz:i,vdos:a,peakThz:l,effectiveDebyeK:l*47.99243*1.25}}function A(e){return!e||typeof e.registerModule!=`function`?null:{mechMod:e.registerModule({method:{model:`md-mechanical-probe`,version:`1`},kernel:{sourceModule:`src/runtime/gpuMath/molecularDynamicsWebGpu.js`,entryPoint:`apply_affine_strain`,workgroupSize:64,wgsl:D},parameterSchema:{strainX:{type:`number`,min:-.18,max:.18},shearXY:{type:`number`,min:-.18,max:.18},steps:{type:`number`,min:1,max:512}},stateLayout:{tensorId:`md_crystal_stress_strain`,dtype:`f32`,components:4},stepCapsule:async(e,t)=>{let n=t?.device;if(!n)throw Error(`md-mechanical-probe@1 requires a WebGPU device`);let r=e?.parameters||{},i=O(n,{...L(r.crystal||{crystalStructure:`fcc`,cellsPerSide:2,latticeConstantA:4.05,massU:27,temperatureK:100}),...r.potential||{}});try{i.setExperimentMode(x.STRAIN);let e=await i.stepBatch(6,{readTelemetry:!0,temperatureK:r.temperatureK??100});return i.applyStrain({strainX:r.strainX??-.02,shearXY:r.shearXY??0}),{status:`ok`,baseline:e,strained:await i.stepBatch(r.steps??12,{readTelemetry:!0,temperatureK:r.temperatureK??100})}}finally{i.destroy()}}}),nemdMod:e.registerModule({method:{model:`md-nemd-transport`,version:`1`},kernel:{sourceModule:`src/runtime/gpuMath/molecularDynamicsWebGpu.js`,entryPoint:`vv_second_kick_reduce`,workgroupSize:64,wgsl:D},parameterSchema:{mode:{type:`number`,min:0,max:5},steps:{type:`number`,min:1,max:512}},stateLayout:{tensorId:`md_nemd_slab_transport`,dtype:`f32`,components:4},stepCapsule:async(e,t)=>{let n=t?.device;if(!n)throw Error(`md-nemd-transport@1 requires a WebGPU device`);let r=e?.parameters||{},i=O(n,{...L(r.crystal||{crystalStructure:`fcc`,cellsPerSide:2,latticeConstantA:4.05,massU:27,temperatureK:300}),...r.potential||{}});try{return i.setExperimentMode(r.mode??x.THERMAL_NEMD,{shearWallVel:r.shearWallVel??.12,thermalDeltaT:r.thermalDeltaT??120}),{status:`ok`,telemetry:await i.stepBatch(r.steps??20,{readTelemetry:!0,temperatureK:r.temperatureK??300})}}finally{i.destroy()}}})}}function j(e){let t=Math.max(1e-9,e[0]*e[1]*e[2]),n=1/Math.cbrt(t);return[e[0]*n,e[1]*n,e[2]*n]}function M(e,t){let n=1/0,r=t[0],i=t[1],a=t[2];for(let t=0;t<e.length;t+=1){let o=e[t];for(let s=t;s<e.length;s+=1){let c=e[s];for(let e=-1;e<=1;e+=1)for(let l=-1;l<=1;l+=1)for(let u=-1;u<=1;u+=1){if(t===s&&e===0&&l===0&&u===0)continue;let d=(c[0]+e-o[0])*r,f=(c[1]+l-o[1])*i,p=(c[2]+u-o[2])*a,m=Math.hypot(d,f,p);m>1e-6&&m<n&&(n=m)}}}return Number.isFinite(n)?n:1/Math.SQRT2}function N(e=`fcc`){let t=String(e||`fcc`).trim(),n=t.toLowerCase(),r=l()?.getStructure?.(t)||null;if(r&&Array.isArray(r.basisFractional)&&r.basisFractional.length>0&&n!==`fcc`&&n!==`bcc`&&n!==`hcp`&&n!==`diamond`&&n!==`fcc-a1`&&n!==`bcc-a2`&&n!==`hcp-a3`&&n!==`diamond-a4`){let e=Math.max(.45,Math.min(3.5,Number(r.cOverA)||1)),t=r.crystalSystem===`hexagonal`||r.crystalSystem===`trigonal`,n=[],i=e=>(e%1+1)%1;if(t){let t=new Set,a=(e,r,a)=>{let o=i(e),s=i(r),c=i(a),l=`${Math.round(o*1e3)}:${Math.round(s*1e3)}:${Math.round(c*1e3)}`;t.has(l)||(t.add(l),n.push([o,s,c]))};for(let e of r.basisFractional){let t=Number(e[0])||0,n=Number(e[1])||0,r=Number(e[2])||0;a(t-.5*n,.5*n,r),a(t-.5*n+.5,.5*n+.5,r)}let o=j([1,Math.SQRT3||Math.sqrt(3),e]),s=M(n,o);if(n.length>0&&Number.isFinite(s)&&s>.08)return{basis:n,basisCount:n.length,cellScale:o,rNnPerA:s,idealCoordination:Math.max(2,Math.trunc(Number(r.coordinationNumber)||6)+Math.max(0,Math.trunc(Number(r.secondShellCoord)||0))),ice9StructureId:r.id}}else{for(let e of r.basisFractional)n.push([i(Number(e[0])||0),i(Number(e[1])||0),i(Number(e[2])||0)]);let t=j([1,1,e]),a=M(n,t);if(n.length>0&&Number.isFinite(a)&&a>.08)return{basis:n,basisCount:n.length,cellScale:t,rNnPerA:a,idealCoordination:Math.max(2,Math.trunc(Number(r.coordinationNumber)||6)+Math.max(0,Math.trunc(Number(r.secondShellCoord)||0))),ice9StructureId:r.id}}}if(n===`bcc`||n===`bcc-a2`||n.startsWith(`cscl`)||n===`ice-vii`)return{basis:[[0,0,0],[.5,.5,.5]],basisCount:2,cellScale:[1,1,1],rNnPerA:Math.sqrt(3)/2,idealCoordination:14};if(n===`diamond`||n===`diamond-a4`||n===`lonsdaleite-2h`||n.startsWith(`zincblende`)||n.startsWith(`cristobalite`)||n===`ice-ih`||n===`ice-ic`||n===`ice-ix`||n===`alpha-quartz`)return{basis:[[0,0,0],[.5,.5,0],[.5,0,.5],[0,.5,.5],[.25,.25,.25],[.75,.75,.25],[.75,.25,.75],[.25,.75,.75]],basisCount:8,cellScale:[1,1,1],rNnPerA:Math.sqrt(3)/4,idealCoordination:4};if(n===`graphite-a9`||n===`hexagonal-bk`){let e=[[0,0,0],[.5,.1667,0],[.5,.5,0],[0,.6667,0],[0,.1667,.5],[.5,.3333,.5],[.5,.6667,.5],[0,.8333,.5]],t=j([.78,1.35,1.48]);return{basis:e,basisCount:8,cellScale:t,rNnPerA:M(e,t),idealCoordination:3}}if(n===`amorphous-coal`||n===`fused-silica`){let e=[[.06,.11,.08],[.54,.42,.12],[.46,.09,.57],[.09,.58,.49],[.28,.29,.31],[.79,.71,.27],[.73,.24,.78],[.22,.78,.74]],t=[1,1,1];return{basis:e,basisCount:8,cellScale:t,rNnPerA:M(e,t),idealCoordination:3}}if(n===`rhombohedral-a7-hopper`){let e=[[0,0,0],[.5,.5,.06],[.5,0,.47],[0,.5,.53]],t=j([1,1,1.18]);return{basis:e,basisCount:4,cellScale:t,rNnPerA:M(e,t),idealCoordination:6}}if(n===`bct-a5`){let e=[[0,0,0],[.5,.5,.5],[0,.5,.25],[.5,0,.75]],t=j([1,1,.546]);return{basis:e,basisCount:4,cellScale:t,rNnPerA:M(e,t),idealCoordination:6}}return n===`hcp`||n===`hcp-a3`?{basis:[[0,0,0],[.5,.5,0],[0,1/3,.5],[.5,5/6,.5]],basisCount:4,cellScale:[1/Math.SQRT2,Math.sqrt(3)/Math.SQRT2,Math.sqrt(8/3)/Math.SQRT2],rNnPerA:1/Math.SQRT2,idealCoordination:12}:{basis:[[0,0,0],[.5,.5,0],[.5,0,.5],[0,.5,.5]],basisCount:4,cellScale:[1,1,1],rNnPerA:1/Math.SQRT2,idealCoordination:12}}function P(e=`fcc`){return N(e).basisCount}function F(e=`fcc`,t=2,n=1.25){let r=N(e),i=Math.max(2,Math.trunc(Number(t)||2)),a=Math.max(1.15,Number(n)||1.25)/.48;return r.cellScale.map(e=>Math.max(i,Math.ceil(a*r.rNnPerA/Math.max(.25,e))))}function I({crystalStructure:e=`fcc`,latticeConstantA:t=4.05,targetVolumePerSiteA3:n=null}={}){let r=N(e),i=Number(n),a=Number.isFinite(i)&&i>0?Math.max(2,Math.cbrt(r.basisCount*i)):Math.max(2,Number(t)||4.05);return{basisCount:r.basisCount,cellScale:r.cellScale,latticeConstantA:a,rNearestNeighborA:a*r.rNnPerA,idealCoordination:r.idealCoordination}}function L({crystalStructure:e=`fcc`,cellsPerSide:t=3,cellsVec:n=null,vacuumZFactor:r=1,chamberScale:i=1,vacancyFraction:a=0,latticeConstantA:o=4.05,targetVolumePerSiteA3:s=null,massU:c=26.982,temperatureK:l=300,seed:u=1337}={}){let d=Math.max(2,Math.trunc(t)),f=Array.isArray(n)?Math.max(2,Math.trunc(n[0])):d,p=Array.isArray(n)?Math.max(2,Math.trunc(n[1])):d,m=Array.isArray(n)?Math.max(2,Math.trunc(n[2])):d,h=Math.max(1,Number(r)||1),g=Math.max(1,Math.min(3,Number(i)||1)),_=Math.max(0,Math.min(.08,Number(a)||0)),v=String(e||`fcc`).toLowerCase(),y=N(v),ee=Number(s),te=Number.isFinite(ee)&&ee>0?Math.max(2,Math.cbrt(y.basisCount*ee)):Number(o),b=y.basis,x=y.cellScale,S=te*y.rNnPerA,C=y.idealCoordination,T=u>>>0,E=()=>(T=Math.imul(1664525,T)+1013904223>>>0,(T+.5)/4294967296),D=()=>Math.sqrt(-2*Math.log(E()))*Math.cos(2*Math.PI*E()),O=b.length,k=O*f*p*m,A=null,j=0;if(_>0&&k>=64){j=Math.max(1,Math.min(Math.floor(k*.05),Math.round(k*_)));let e=Math.max(3,Math.floor(k/(j+1)));A=new Set;for(let t=1;t<=j;t+=1)A.add((t*e+Math.floor(e*.5))%k);j=A.size}let M=k-j,P=new Float32Array(M*4),F=new Float32Array(M*4),I=te*x[0],L=te*x[1],ne=te*x[2],re=f*I,ie=p*L,ae=m*ne,oe=re*g,se=ie*g,R=ae*h*g,ce=g>1.01?.5*(oe-re):0,le=g>1.01?.5*(se-ie):0,ue=h>1.01||g>1.01?.5*(R-ae):0,de=Math.sqrt(Math.max(1e-9,w*l/Math.max(c,1e-6))),fe=0,pe=0,z=0,B=0,me=0;for(let e=0;e<f;e+=1)for(let t=0;t<p;t+=1)for(let n=0;n<m;n+=1)for(let r=0;r<O;r+=1){let i=A!==null&&A.has(fe);if(fe+=1,i)continue;let a=b[r],o=pe*4;P[o+0]=(e+a[0])*I+ce,P[o+1]=(t+a[1])*L+le,P[o+2]=(n+a[2])*ne+ue,P[o+3]=1;let s=D()*de,l=D()*de,u=D()*de;F[o+0]=s,F[o+1]=l,F[o+2]=u,F[o+3]=c,z+=s,B+=l,me+=u,pe+=1}z/=M,B/=M,me/=M;let he=0;for(let e=0;e<M;e+=1){let t=e*4,n=F[t+0]-z,r=F[t+1]-B,i=F[t+2]-me;F[t+0]=n,F[t+1]=r,F[t+2]=i,he+=.5*c*(n*n+r*r+i*i)}let ge=.5*(3*M-3)*w*l,_e=he>0?Math.sqrt(ge/he):0;for(let e=0;e<M;e+=1){let t=e*4;F[t+0]*=_e,F[t+1]*=_e,F[t+2]*=_e}return{crystalStructure:v,atomCount:M,rNearestNeighborA:S,idealCoordination:C,positions:P,velocities:F,boxLengthsA:[oe,se,R]}}var ne=`ulg.compound.recursive-pipeline-webgpu.v1`,re=`ulg-recursive-compound-feedback-webgpu.v1`,ie=602214076e15,ae=8.314462618,oe=1602176634e-28,se=1602176634e-28,R=88541878128e-22,ce=529177210903e-22;function le(e){let t=n(e),r=t.reduce((e,t)=>Math.max(e,t.n),0);if(r===1)return!0;let i=t.find(e=>e.n===r&&e.l===1)?.occupancy??0;return i>0&&(i>=r||r===2&&i>=1||r===3&&i>=2||r>=6&&i>=5)}function ue(e){if(!Array.isArray(e)||e.length!==2)return null;let t=[...e].sort((e,t)=>e.count-t.count);if(t[0].count!==1||t[1].count!==2)return null;let r=t[0],a=t[1],o=n(r.Z),s=o.reduce((e,t)=>Math.max(e,t.n),0),c=o.find(e=>e.n===s&&e.l===1)?.occupancy??0,l=o.find(e=>e.n===s&&e.l===0)?.occupancy??0,u=n(a.Z),d=u.reduce((e,t)=>Math.max(e,t.n),0),f=u.find(e=>e.n===d&&e.l===1)?.occupancy??0;return c===2&&l===2&&s>=3&&f===4&&i(a.Z)>i(r.Z)+.35?Object.freeze({center:r,ligand:a,maxNA:s,maxNX:d}):null}var de=Object.freeze([{id:`rocksalt-B1`,spaceGroup:`Fm-3m (225)`,madelung:1.74756,coord:6,packing:.68,stoich:`AB`},{id:`cscl-B2`,spaceGroup:`Pm-3m (221)`,madelung:1.76267,coord:8,packing:.72,stoich:`AB`},{id:`zincblende-B3`,spaceGroup:`F-43m (216)`,madelung:1.63806,coord:4,packing:.56,stoich:`AB`},{id:`fluorite-C1`,spaceGroup:`Fm-3m (225)`,madelung:2.51939,coord:8,packing:.66,stoich:`AB2`},{id:`rutile-C4`,spaceGroup:`P4_2/mnm (136)`,madelung:2.408,coord:6,packing:.62,stoich:`AB2`},{id:`corundum-D51`,spaceGroup:`R-3c (167)`,madelung:4.1719,coord:6,packing:.65,stoich:`A2B3`},{id:`cristobalite-C9`,spaceGroup:`Fd-3m (227)`,madelung:2.201,coord:4,packing:.43,stoich:`AX2-covalent`}]);function fe(e){let t=v(e).elements.map(e=>({sym:e.symbol,Z:e.Z,count:e.count}));if(t.length===0)throw RangeError(`Cannot parse formula: ${e}`);let n=[];for(let e of t)for(let t=0;t<e.count&&n.length<12;t+=1)n.push({sym:e.sym,Z:e.Z,r:a(e.Z)});if(n.length===1)return[{Z:n[0].Z,x:0,y:0,z:0}];if(n.length===2){let e=Math.max(1.4,(n[0].r+n[1].r)*.88);return[{Z:n[0].Z,x:-.5*e,y:0,z:0},{Z:n[1].Z,x:.5*e,y:0,z:0}]}let r=new Map;for(let e of n)r.set(e.Z,(r.get(e.Z)||0)+1);n.sort((e,t)=>{let n=+(e.Z===1),a=+(t.Z===1);if(n!==a)return n-a;let o=r.get(e.Z)||99,s=r.get(t.Z)||99;if(o!==s)return o-s;let c=i(e.Z),l=i(t.Z);return Math.abs(c-l)>.05?c-l:t.Z-e.Z});let s=n[0],c=n.slice(1),l=[[.8165,.5774,0],[-.8165,.5774,0],[0,-.5774,.8165],[0,-.5774,-.8165],[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1],[.577,.577,.577]],u=o(s.Z),d=c.length===2&&(u===4||u===2),f=[{Z:s.Z,x:0,y:0,z:0}];for(let e=0;e<c.length;e+=1){let t=c[e],n=Math.max(1.75,(s.r+t.r)*1.15),r=l[e%l.length];d&&(r=e===0?[1,0,0]:[-1,0,0]),f.push({Z:t.Z,x:r[0]*n,y:r[1]*n,z:r[2]*n})}return f}function pe(e,{crystalStructure:t=null,latticeConstantA:n=5.2,cellsPerSide:r=2,paulingIonicity:o=.65}={}){let s=_(e),c=t||s.impliedStructureId||`rocksalt-B1`,u=l().getStructure(c),d=String(c||``).toLowerCase();if(u&&!d.includes(`molecular`)&&!d.includes(`alloy`))return m(s.expandedFormula,u,{latticeConstantA:n,cellsPerSide:r,paulingIonicity:o});let f=v(s.expandedFormula),p=f.elements.map(e=>({sym:e.symbol,Z:e.Z,count:e.count,en:i(e.Z),rA:Math.max(.45,Math.min(2.3,a(e.Z)*.529177))}));if(p.length===0)throw RangeError(`Cannot build crystal for formula: ${e}`);let h=[...p].sort((e,t)=>e.en-t.en||t.Z-e.Z),g=h[0],y=h[h.length-1],ee=h.length,te=h.map((e,t)=>ee===1?0:t===0?Number((o*(h.length===2?Math.max(1,y.count/g.count):1)).toFixed(2)):t===ee-1?Number((-o*Math.max(1,g.count/y.count)).toFixed(2)):0),b,x=`Fm-3m (225)`,S=1,C=String(c||`rocksalt-B1`).toLowerCase();if(C.includes(`rocksalt`)||C.includes(`b1`))x=`Fm-3m (225)`,b=[[0,0,0,0],[.5,.5,0,0],[.5,0,.5,0],[0,.5,.5,0],[.5,0,0,1],[0,.5,0,1],[0,0,.5,1],[.5,.5,.5,1]];else if(C.includes(`cscl`)||C.includes(`b2`))x=`Pm-3m (221)`,b=[[0,0,0,0],[.5,.5,.5,1]];else if(C.includes(`zincblende`)||C.includes(`b3`))x=`F-43m (216)`,b=[[0,0,0,0],[.5,.5,0,0],[.5,0,.5,0],[0,.5,.5,0],[.25,.25,.25,1],[.75,.75,.25,1],[.75,.25,.75,1],[.25,.75,.75,1]];else if(C.includes(`fluorite`)||C.includes(`c1`))x=`Fm-3m (225)`,b=[[0,0,0,0],[.5,.5,0,0],[.5,0,.5,0],[0,.5,.5,0],[.25,.25,.25,1],[.75,.25,.25,1],[.25,.75,.25,1],[.25,.25,.75,1],[.75,.75,.25,1],[.75,.25,.75,1],[.25,.75,.75,1],[.75,.75,.75,1]];else if(C.includes(`rutile`)||C.includes(`c4`))x=`P4_2/mnm (136)`,S=.65,b=[[0,0,0,0],[.5,.5,.5,0],[.305,.305,0,1],[.695,.695,0,1],[.805,.195,.5,1],[.195,.805,.5,1]];else if(C.includes(`corundum`)||C.includes(`d51`))x=`R-3c (167)`,S=1.35,b=[[.16,.16,.15,0],[.66,.66,.35,0],[.16,.66,.65,0],[.66,.16,.85,0],[0,.42,.25,1],[.42,0,.25,1],[.5,.5,.08,1],[0,.92,.75,1],[.92,0,.75,1],[.5,.5,.58,1]];else if(C.includes(`cristobalite`)||C.includes(`c9`))x=`Fd-3m (227)`,b=[[0,0,0,0],[.5,.5,0,0],[.5,0,.5,0],[0,.5,.5,0],[.25,.25,.25,0],[.75,.75,.25,0],[.75,.25,.75,0],[.25,.75,.75,0],[.125,.125,.125,1],[.875,.875,.125,1],[.875,.125,.875,1],[.125,.875,.875,1],[.625,.625,.125,1],[.375,.375,.125,1],[.375,.625,.875,1],[.625,.375,.875,1],[.625,.125,.625,1],[.375,.875,.625,1],[.375,.125,.375,1],[.625,.875,.375,1],[.125,.625,.625,1],[.875,.375,.625,1],[.875,.625,.375,1],[.125,.375,.375,1]];else{x=C.includes(`alloy`)?`Fm-3m (225)`:`P1 (molecular crystal)`;let e=fe(s.expandedFormula),t=[[.25,.25,.25],[.75,.75,.25],[.75,.25,.75],[.25,.75,.75]],r=.529177/Math.max(2.5,n);b=[];for(let n of t)if(C.includes(`alloy`)){let e=b.length%h.length;b.push([n[0],n[1],n[2],e])}else for(let t of e){let e=Math.max(0,h.findIndex(e=>e.Z===t.Z));b.push([n[0]+t.x*r*.72,n[1]+t.y*r*.72,n[2]+t.z*r*.72,e])}}let w=Math.max(2.6,Number(n)||5.2),T=w*S,E=Math.max(1,Math.min(3,Math.trunc(r))),D=E,O=E,k=E*w,A=D*w,j=O*T,M=[];for(let e=0;e<E;e+=1)for(let t=0;t<D;t+=1)for(let n=0;n<O;n+=1)for(let[r,i,a,o]of b){let s=o===1?h.length-1:Math.min(h.length-1,o),c=h[s],l=(e+r+10)%E*w,u=(t+i+10)%D*w,d=(n+a+10)%O*T;M.push({x:l,y:u,z:d,Z:c.Z,charge:te[s]??0,rA:c.rA,spIdx:s})}let N=M.length,P=new Float32Array(N*4),F=new Float32Array(N*4);for(let e=0;e<N;e+=1){let t=M[e];P[e*4+0]=t.x,P[e*4+1]=t.y,P[e*4+2]=t.z,P[e*4+3]=t.rA,F[e*4+0]=t.Z,F[e*4+1]=t.charge,F[e*4+2]=t.rA,F[e*4+3]=t.spIdx}let I=[],L=w*(C.includes(`cristobalite`)||C.includes(`c9`)?.28:C.includes(`cscl`)||C.includes(`b2`)?.94:C.includes(`rocksalt`)||C.includes(`b1`)?.58:C.includes(`zincblende`)||C.includes(`b3`)||C.includes(`fluorite`)||C.includes(`c1`)?.52:.78);for(let e=0;e<N;e+=1)for(let t=e+1;t<N;t+=1){if(h.length>=2&&!C.includes(`alloy`)&&M[e].spIdx===M[t].spIdx)continue;let n=Math.hypot(M[e].x-M[t].x,M[e].y-M[t].y,M[e].z-M[t].z);n>.55&&n<=L&&I.push(e,t)}let ne=h.map((e,t)=>Object.freeze({Z:e.Z,symbol:e.sym,formalCharge:te[t]??0,radiusA:e.rA,count:M.filter(e=>e.spIdx===t).length}));return Object.freeze({formula:f.canonicalFormula,prototype:t,spaceGroup:x,latticeConstantA:w,boxLengthsA:Object.freeze([k,A,j]),atomCount:N,positions:P,speciesMeta:F,bonds:new Uint32Array(I),bondCount:I.length/2,speciesLegend:Object.freeze(ne)})}async function z(a,s,{temperatureK:c=300,runLiveMd:u=!0,mdSteps:m=12,mdCellsPerSide:te=3,reactionContext:x=null,crystalStructureId:S=null,ice9Structure:C=null,oxideFilmThicknessNm:w=null,closureRegistry:T=null}={}){let E=_(String(s||``).trim()),D=E.expandedFormula||E.asciiInput,k=l(),A=C||(S?k.getStructure(S):null),j=E.isExpandedAlias;if(!A&&E.impliedStructureId)A=k.getStructure(E.impliedStructureId);else if(!A&&j){let e=k.listPolymorphsForMaterial(E.materialKey);e?.defaultStructureId&&(A=k.getStructure(e.defaultStructureId))}let M=v(D),N=M.elements.map(e=>({sym:e.symbol,Z:e.Z,count:e.count})),P=M.sites,z=Object.fromEntries(N.map(e=>[e.sym,e.count]));if(N.length===0)throw RangeError(`Invalid compound formula: ${s}`);let B=0,me=0,he=0,ge=0,_e=0,ve=0,ye=!0,be=1/0,xe=-1/0,V=0;for(let e of P){let t=g(e.Z,e.A);B+=e.Z*e.count,me+=t.A*e.count,he+=t.bindingEnergyMeV*e.count,ge+=e.atomicMassU*e.count,_e+=(r[e.Z-1]||t.atomicMassU)*e.count,ve=Math.max(ve,t.chargeRadiusFm),V+=e.count,le(e.Z)||(ye=!1);let n=i(e.Z);n<be&&(be=n),n>xe&&(xe=n)}let Se=ge/Math.max(1e-6,_e),Ce=0,we=0;for(let e of P)e.Z===1&&(Ce+=e.atomicMassU*e.count,we+=e.count);let Te=we>0?Ce/we:r[0],Ee=Math.max(0,xe-be),De=1-Math.exp(-.25*Ee*Ee),Oe=ue(N),H=A?.bondingTopology||null,U=A?H===p.COVALENT_SP3||H===p.COVALENT_SP2_LAYERED||H===p.COVALENT_NETWORK||H===p.AMORPHOUS_SP2_SP3:!!Oe,W=A?h(H)||!U&&!y(H)&&H!==p.HBOND_NETWORK&&H!==p.VDW_MOLECULAR&&!ye&&De>=.3:!U&&!ye&&De>=.3,ke=!U&&!W&&(y(H)||!A&&!ye),Ae=ge*.001,je=Ae/ie,G=null,Me=V<=10&&B%2==0;if(a&&typeof a.createBuffer==`function`&&Me){let e=fe(D);try{G=await ee(a,e,{maxScf:25,volDim:20,basisName:`auto`})}catch{G=null}}let K=`molecular-fcc`,Ne=`P1 (molecular)`,Pe=4.5,q=1e3,Fe=22e8,Ie=0,J=.45,Le=Number.isFinite(G?.homoEnergyHa)&&G.homoEnergyHa<-.05?-G.homoEnergyHa*27.211386245988:null,Y=Le==null?G?Math.max(1.2,Math.min(13.5,G.homoLumoGapEv*.45)):5.5:Math.max(1.5,Math.min(13.5,Le*.74)),X=ke,Z=273,Re=373,ze=260,Be=e=>{let t=n(e),r=t.reduce((e,t)=>Math.max(e,t.n),1);if(r===1)return e===1?.37:.32;let i=0,a=0,o=0;for(let e of t)e.n===r&&(e.l===0||e.l===1)?i+=e.occupancy:e.n===r-1?a+=e.occupancy:o+=e.occupancy;let s=Math.max(1,e-(.35*Math.max(0,i-1)+.85*a+o)),c=r<=3?r:3.4+.3*(r-3);return Math.max(.55,Math.min(2.4,.385*c*c/s**.68))},Ve=(e,t)=>{let r=n(e),i=r.reduce((e,t)=>Math.max(e,t.n),1);if(t>0){let e=Math.max(1,i-1),n=e<=3?e:3.4+.25*(e-3),a=r.some(e=>e.l===2&&e.occupancy>0&&e.occupancy<10),o=(.275*n*n+.22)*(a?.62:1);return Math.max(.45,Math.min(1.85,o/Math.max(1,t)**.36))}return Math.max(1.25,Math.min(2.25,Be(e)+.72+.08*Math.abs(t)))};if(U){let e=[...N].sort((e,t)=>i(e.Z)-i(t.Z)),t=Oe?Oe.center:e[0],n=Oe?Oe.ligand:e[e.length-1],r=H===p.COVALENT_SP3,a=H===p.COVALENT_SP2_LAYERED,o=H===p.AMORPHOUS_SP2_SP3||A?.disorderCorrelationLengthA!=null&&Number(A.disorderCorrelationLengthA)>0,s=Math.max(1.15,Be(t.Z)+Be(n.Z)-.045*Ee),c=Math.max(13e-11,s*(r?1.15:a?1.07:.87)*1e-10),l=(Oe?8*c:4*c)/Math.sqrt(3),u=Oe?Math.max(2e-29,l**3/8)*(V/3):Math.max(8e-30,l**3/4)*(V/2),d=A?Math.max(.14,Math.min(.76,A.packingFactor)):Oe?.43:.36,f=A?(Oe?.43:.36)/d:1,m=Math.max(8e-30,u*f);K=A?A.id:`cristobalite-C9`,Ne=A?`${A.spaceGroup.symbol} (${A.spaceGroup.number})`:`Fd-3m (227)`;let h=A?Math.max(1,A.atomsPerConventionalCell/Math.max(1,V)):8;Pe=Math.cbrt(m*h)*1e10,q=Math.max(1200,Math.min(9e3,je/m));let g=Math.max(2.2,Math.min(6.4,34e-11/c*(1.28+.46*Ee))),_=A?Math.sqrt(Math.max(2,A.coordinationNumber)/4):1,v=Oe?V/3:V/2;J=Math.max(5.5,Math.min(22,2.55*g*v*_));let y=r?2.65:a?2.2/Math.max(1.4,A?.interlayerGapRatio||2.3)**2.1:o?.62:.88;Fe=Math.max(a||o?14e9:18e9,Math.min(44e10,J*oe*y/m*(1/Math.max(.45,f)))),Ie=(a?.38:o?.44:.72)*Fe,Y=Math.max(4.2,Math.min(10.5,4.2+2.6*Ee+(A?.coordinationNumber>=6?-.4:0))),X=!1,ze=Math.max(280,Math.min(1950,165*Math.sqrt(Fe*1e-9/Math.max(.5,q*.001)))),Z=Math.max(1150,Math.min(3400,145*(3/Math.max(2,V)*J)+220)),Re=Math.max(Z*1.35,Z+750)}else if(W){let e=[...N].sort((e,t)=>i(e.Z)-i(t.Z)),t=e[0];e[e.length-1];let r=N.map(e=>e.count).sort((e,t)=>e-t),a=r.length>=2&&r[0]===1&&r[1]===2?`AB2`:r.length>=2&&r[0]===2&&r[1]===3?`A2B3`:`AB`,s=.5*(be+xe),c=e.filter((t,n)=>n===0||n<e.length-1&&i(t.Z)<=s),l=e.filter((t,n)=>n===e.length-1||n>0&&i(t.Z)>s),u=new Set(c.map(e=>e.Z)),d=Math.max(1,c.reduce((e,t)=>e+t.count,0)),f=l.reduce((e,t)=>e+Math.max(1,Math.min(3,8-o(t.Z)))*t.count,0),m=Math.max(1,l.reduce((e,t)=>e+t.count,0)),h=Math.max(1,Math.min(3,Math.round(f/m))),g=Math.max(1,Math.min(4,Math.round(f/d))),_=Math.max(1,Math.min(6,g*h)),v=c.reduce((e,t)=>{let n=Math.max(1,Math.min(4,o(t.Z)<=4?o(t.Z):g));return e+Ve(t.Z,n)*t.count},0)/d,y=l.reduce((e,t)=>{let n=Math.max(1,Math.min(3,8-o(t.Z)));return e+Ve(t.Z,-n)*t.count},0)/m,ee=v/Math.max(.5,y),te=Math.max(175e-12,(v+y)*1e-10),b,x;if(A){let e=Math.max(1.4,Math.abs(Number(A.madelungAlpha)||2.1));b={id:A.id,spaceGroup:`${A.spaceGroup.symbol} (${A.spaceGroup.number})`,madelung:e,coord:A.coordinationNumber,packing:Math.max(.35,Math.min(.76,A.packingFactor))},x=-(b.madelung*_*se*se/(4*Math.PI*R*te))*(1-1/9)}else{let e=de.filter(e=>!(e.stoich!==a||e.id===`cscl-B2`&&ee<.732));b=e[0]||de[0],x=1/0;for(let t of e.length?e:de){let e=-(t.madelung*_*se*se/(4*Math.PI*R*te))*(1-1/9);e<x&&(x=e,b=t)}}K=b.id,Ne=b.spaceGroup;let S=N.length>2&&V>6?Math.max(1,V/5.5):1;J=Math.max(1.8,Math.min(14,Math.abs(x)/oe/(N.length>2?1.8:Math.max(1,a===`A2B3`?2.5:1))));let C=H===p.IONIC_SPINEL?.72:a===`A2B3`&&g>=3||H===p.IONIC_CORUNDUM?.58:a===`AB2`&&g>=4&&b.coord===6?.62:1,w=Math.max(18e-30,N.reduce((e,t)=>{let n=u.has(t.Z),r=n?Math.max(1,Math.min(4,o(t.Z)<=4?o(t.Z):g)):Math.max(1,Math.min(3,8-o(t.Z))),i=Ve(t.Z,n?r:-r)*1e-10;return e+4*Math.PI/3*i**3*t.count},0)*C/b.packing);q=Math.max(600,Math.min(24e3,je/w));let T=w/S,E=A?Math.max(.5,A.atomsPerConventionalCell/Math.max(1,V)):null;Pe=E==null?Math.cbrt(Math.max(16e-30,T)*4)*1e10:Math.cbrt(Math.max(16e-30,w*E))*1e10,Fe=Math.max(8e9,8*Math.abs(x)/(9*Math.max(16e-30,T))),Ie=(H===p.IONIC_SPINEL||H===p.IONIC_CORUNDUM?.56:.44)*Fe,Y=n(t.Z).find(e=>e.l===2&&e.occupancy>0&&e.occupancy<10)?Math.max(1.8,Math.min(4.2,1.55+1.15*De)):Math.max(2.5,Math.min(11.5,3.2+5.5*De)),X=!1,ze=Math.max(150,Math.min(H===p.IONIC_SPINEL?1250:950,120*Math.sqrt(Fe*1e-9/(q*.001)))),Z=Math.max(450,Math.min(3100,145*J+120)),Re=Math.max(Z*1.45,Z+550)}else if(ke){K=A?A.id:`fcc-alloy`,Ne=A?`${A.spaceGroup.symbol} (${A.spaceGroup.number})`:`Fm-3m (225)`;let e=A?.7405/Math.max(.18,Math.min(.8,A.packingFactor)):1,t=N.reduce((e,t)=>{let n=Math.max(1.05,Math.min(1.65,Be(t.Z)*1.04))*1e-10;return e+4*Math.PI/3*n**3*t.count},0)*e,n=N.reduce((e,t)=>e+Math.max(1,o(t.Z))*t.count,0)/Math.max(1,V),r=Math.cbrt(t/Math.max(1,V)*3/(4*Math.PI))/ce;q=Math.max(600,Math.min(24e3,je/Math.max(1e-29,t)));let i=A?Math.max(1,A.atomsPerConventionalCell):4;Pe=Math.cbrt(t/Math.max(1,V)*i)*1e10,J=Math.max(.6,Math.min(9.5,1.45*n/Math.max(1.4,r)*V*.65)),Fe=Math.max(5e9,1.9*J*oe/Math.max(1e-29,t)/Math.max(.6,e)),Ie=.44*Fe,Y=0,X=!0,ze=Math.max(60,Math.min(1200,118*Math.sqrt(Fe*1e-9/(q*.001)))),Z=Math.max(250,Math.min(3600,360*J/Math.max(1,V)+120)),Re=Math.max(Z*1.5,Z+600)}else{let e=G?.dipoleDebye??(Ee>.3?1.4*Ee:0),t=!!z.H,n=!!(z.N||z.O||z.F),i=(z.N||0)*1+(z.O||0)*2+(z.F||0)*3,a=t&&n?.21*Math.min(z.H,i):0,o=a>0?a*.095*(1-Math.sqrt(r[0]/Math.max(.5,Te))):0,s=.012*_e**.72+.045*e*e;J=Math.max(.01,s+a+o);let l=t&&n?.52:.64,u=N.reduce((e,t)=>{let n=t.Z===1?1.15:Math.min(2.3,Be(t.Z)+.85);return e+4*Math.PI/3*n**3*t.count*(V>1?l:1)},0),d=A?Math.max(.24,Math.min(.76,A.packingFactor*(t&&n?1.24:1))):t&&n?.44:.5,f=Math.max(12e-30,u*1e-30/d);A&&(K=A.id,Ne=`${A.spaceGroup.symbol} (${A.spaceGroup.number})`),q=Math.max(40,Math.min(4500,je/f));let p=A?Math.max(1,A.atomsPerConventionalCell/Math.max(1,V)):4;Pe=Math.cbrt(f*p)*1e10;let m=A?(d/.44)**1.6:1;Fe=Math.max(2e8,J*oe/f*1.8*m),Z=Math.max(12,Math.min(600,460*J+12)),Ie=c<Z?.35*Fe:0,Re=Math.max(Z*1.18+5,J*oe*ie/(t&&n?132:94)),ze=Math.max(60,Math.min(450,Z*.9*Math.sqrt(m)/Math.sqrt(Math.max(.2,Se))))}let He=Math.max(2,N.reduce((e,t)=>e+Math.max(1,o(t.Z))*t.count,0)),Ue=q/Math.max(1e-27,je),We=Ue*He,Ge=3713e-17*Math.sqrt(Math.max(1e24,We)),Ke=1,qe=1/0;if(!X)if(W||U){let e=Math.max(2.854,Math.max(Y+1.8,(Y>6.8&&W?1.56:1.25)*Y)),t=1/Math.max(.25,1-(2.254/e)**2),n=1+(Ge/e)**2*(.34+.08*t);Ke=Math.max(1.15,Math.min(3.4,Math.sqrt(n))),qe=n+(U?1.15*De**2+.7:Math.max(1.2,5.4*De**1.6*(.65+.35*Math.min(2.5,He/8))))}else{let e=Math.max(12,Y+10.5),t=Math.min(.65,.22*(Ge/e)**2),n=(1+2*t)/Math.max(.18,1-t);Ke=Math.max(1.02,Math.min(2.2,Math.sqrt(n)));let r=V===3&&!z.H&&N.some(e=>e.count===1&&o(e.Z)===4)||V===5&&z.H===4&&N.length===2,i=G?.dipoleDebye??(Ee>.3?1.4*Ee:0),a=r?0:i,s=!!z.H,l=!!(z.N||z.O||z.F),u=s&&l&&a>.8?2.65:1,d=a*(s&&l&&G?.dipoleDebye!=null?1.45:1)*333564e-35,f=Math.max(80,Math.min(450,Math.max(c,Z*1.05))),p=n+Ue*u*d*d/(9*R*1380649e-29*f)*(n+2)**2;qe=Math.max(n,(p+Math.sqrt(p*p+8*n*n))/4)}let Q=null;a&&typeof a.createBuffer==`function`&&(Q=(await f(a,[X?{mode:0,conductionElectronDensityPerM3:Math.max(1e27,q/Math.max(1e-27,je)*V),interbandOscillators:[],pathLengthM:.2}:{mode:2,electronicGapEv:Math.max(.25,Y),refractiveIndex:Ke,densityCrossSectionPerM:.0072973525693*Math.cbrt(Math.max(1e24,Ue)),pathLengthM:.2}]))?.results?.[0]??null);let Je=Math.max(15,Math.min(c,.65*Z)),Ye=je/Math.max(1,q)*1e30,Xe=I({crystalStructure:K,targetVolumePerSiteA3:Ye}),Ze=Xe.latticeConstantA,Qe=Xe.rNearestNeighborA,$e=Math.max(2,Math.trunc(Number(te)||3)),et=F(K,$e,1.25),tt=Math.min(et[0]*Xe.cellScale[0],et[1]*Xe.cellScale[1],et[2]*Xe.cellScale[2]),nt=Math.max(1.2,.48*tt*Ze),rt=U?Math.min(Ze*1.35,Qe/1.1225*1.8):Math.max(4.5,Ze*1.25),$=Object.freeze({crystalStructure:K,latticeConstantA:Ze,targetVolumePerSiteA3:Ye,probeCellsVec:Object.freeze(et),massU:Math.max(2,ge),potentialModel:U?b.STILLINGER_WEBER:W?b.MORSE_EAM:b.LENNARD_JONES,modelName:U?`Stillinger-Weber (Tetrahedral Covalent Network)`:W?`Morse+EAM (Ionic Lattice)`:`Lennard-Jones (Molecular/Dispersion)`,epsilonEv:U?Math.max(.35,Math.min(2.6,J/5)):Math.max(.005,Math.min(1.5,J/8)),sigmaOrR0A:U?Math.max(1.5,Qe/1.1225):W?Math.max(1.8,Qe*1.08):Math.max(1.8,Qe/2**(1/6)),alphaOrLambda:U?21:1.4,eamAEv:W?J*.2:0,eamBeta:1.4,swGamma:U?1.2:0,rcutA:Math.min(rt,nt),dtFs:Math.min(2,Math.max(.5,.14*Math.sqrt(Math.max(2,ge)))),defaultTemperatureK:Je}),it=null;if(u&&a&&typeof a.createBuffer==`function`){let e=O(a,{...L({crystalStructure:$.crystalStructure,cellsVec:$.probeCellsVec,cellsPerSide:te,latticeConstantA:$.latticeConstantA,targetVolumePerSiteA3:Ye,massU:$.massU,temperatureK:Je}),potentialModel:$.potentialModel,epsilonEv:$.epsilonEv,sigmaOrR0A:$.sigmaOrR0A,alphaOrLambda:$.alphaOrLambda,eamAEv:$.eamAEv,eamBeta:$.eamBeta,swGamma:$.swGamma,rcutA:$.rcutA,dtFs:$.dtFs,targetTemperatureK:Je,thermostatCouplingFs:40});try{it=await e.stepBatch(m,{readTelemetry:!0,temperatureK:Je})}finally{e.destroy()}}let at=Math.max(2e3,J*oe*ie*.92),ot=ae*1.4*Z/Ae,st=at/Ae,ct=(e,t)=>{let n=Math.max(.001,Math.min(40,t/Math.max(1,e))),r=n/16,i=0;for(let e=0;e<16;e+=1){let t=(e+.5)*r,n=Math.exp(Math.min(60,t)),a=(n-1)*(n-1);a>1e-18&&Number.isFinite(a)&&(i+=t**4*n/a*r)}return Math.max(.01,Math.min(1,3/n**3*i))},lt=(e,t)=>{let n=Math.min(50,Math.max(.001,t/Math.max(1,e))),r=Math.exp(n);return n*n*r/Math.max(1e-18,(r-1)*(r-1))},ut;if(U||W||X||c<Z*.96){let e=ct(c,Math.max(80,ze*(U?1.85:W?1.24:1))),t=1+.045*Math.min(1.5,c/Math.max(250,Z));ut=3*V*ae*e*t}else{let e=V===2||V===3&&!z.H&&N.some(e=>e.count===1&&o(e.Z)===4),t=V<=1?0:e?2:3,n=Math.max(0,3*V-3-t),r=!!z.H,i=r?4200:1950,a=r?1950:960,s=Math.min(n,Math.max(1,V-1)),l=Math.max(0,n-s),u=s*lt(c,i)+l*lt(c,a);if(c<Re*1.04){let e=z.H&&(z.N||z.O||z.F)&&Ee>.5?6:3.2;ut=((3+t)*.5+u+e)*ae}else ut=((3+t)*.5+u+1)*ae}let dt=ut/Ae,ft=q*.92,pt=1/Math.max(1,ft)-1/Math.max(1,q),mt=Math.max(-40,Math.min(180,Z*pt/Math.max(1e3,ot)*101325*Math.LN10)),ht=Math.max(8,Math.min(600,ae*Re*Re*Math.LN10/at)),gt=Q?.spectralSamples?.find(e=>Math.abs(e.wavelengthNm-550)<=6)||Q?.spectralSamples?.[Math.floor((Q?.spectralSamples?.length||1)/2)]||null,_t=Array.isArray(Q?.baseColorSrgb)&&Q.baseColorSrgb.length===3?Q.baseColorSrgb.map(e=>Math.max(0,Math.min(1,Number(e)||0))):X?[.74,.76,.79]:[.85,.9,.96],vt=Number.isFinite(gt?.nRe)&&gt.nRe>0?gt.nRe:Ke,yt=Number.isFinite(gt?.reflectance)?gt.reflectance:Number.isFinite(Q?.reflectance)?Q.reflectance:X?.72:.04,bt=X?Math.max(5e5,300/Math.max(50,c)*25e6*(ze/300)):Math.max(1e-16,1e-4*Math.exp(-Y/(2*8617e-8*Math.max(100,c)))),xt=X?2.44300455e-8*bt*c:0,St=W?1.5:2,Ct=Math.cbrt(je/Math.max(1,q)/Math.max(1,V))*1e10,wt=A||k.getStructure(K)||null,Tt=Number(wt?.disorderCorrelationLengthA),Et=Number.isFinite(Tt)&&Tt>0?Math.max(.015,Math.min(1,Tt/32*(Tt/32))):1,Dt=Math.max(.04,Math.min(120,ge/Math.max(1,V)*31e-9*Ct*ze**3/Math.max(1,St*St*c*V**(2/3))*Et)),Ot=Math.min(1200,xt+Dt),kt=wt?k.getNativeOxideFilmForMaterial(E.materialKey||M.canonicalFormula,wt.id):null,At=null;if(kt?.oxideFormula){let e=w!=null&&Number.isFinite(Number(w))?Math.max(0,Number(w)):Math.max(0,Number(kt.defaultThicknessNm)||0),t=Q?.spectralSamples?.map(e=>e.wavelengthNm)||Array.from({length:41},(e,t)=>380+t*10);At=d({substrateWavelengthsNm:t,substrateNRe:Q?.spectralSamples?.map(e=>Number.isFinite(e.nRe)&&e.nRe>0?e.nRe:vt)||t.map(()=>vt),substrateKIm:Q?.spectralSamples?.map(e=>Number.isFinite(e.kIm)&&e.kIm>=0?e.kIm:0)||t.map(()=>0),oxideFormula:kt.oxideFormula,filmThicknessNm:e,terraceGradientNm:Number(kt.terraceGradientNm)||0,incidenceAngleDeg:18})}let jt=null;T&&wt&&(jt=await k.registerIce9ClosureArtifact(T,wt,j?E.materialKey:M.canonicalFormula));let Mt=e({materialKey:j?E.materialKey:M.canonicalIsotopologue,formula:j?E.materialKey:D,canonicalFormula:M.canonicalFormula,canonicalIsotopologue:M.canonicalIsotopologue,hasExplicitIsotopes:M.hasExplicitIsotopes,family:`compound`,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,generatorFingerprint:re,nuclear:{totalProtonsZ:B,totalNucleonsA:me,molarMassU:ge,isotopeMassRatio:Se,totalBindingEnergyMeV:he,maxNuclearRadiusFm:ve,stoichiometry:z,isotopologueSites:P},atomic:{molecularRhfSolvedOnGpu:!!G,basisUsed:G?.basisUsed??null,totalEnergyHa:G?.totalEnergyHa??null,homoLumoGapEv:G?.homoLumoGapEv??Y,dipoleDebye:G?.dipoleDebye??0,dipoleVecDebye:G?.dipoleVecDebye??null,paulingIonicity:De,mullikenCharges:G?.mullikenCharges??null,bonds:G?.bonds??null},electromagnetic:{isMetal:X,bandGapEv:Y,plasmaEnergyEv:X?Math.max(1.5,Number(Q?.plasmaEnergyEv)||8):0,drudeDampingEv:X?.45:.08,interbandOscillators:[],electricalConductivitySPerM:bt,staticDielectricConstant:qe,magneticPhase:B%2==1?`paramagnetic`:`diamagnetic`,opticalSrgb:_t,refractiveIndex550Nm:vt,reflectance550Nm:yt,thinFilmOptics:At,spectralWavelengthsNm:Q?.spectralSamples?.map(e=>e.wavelengthNm)??null,spectralReflectance:Q?.spectralSamples?.map(e=>e.reflectance??0)??null,spectralNRe:Q?.spectralSamples?.map(e=>e.nRe??vt)??null,spectralAbsorptionPerM:Q?.spectralSamples?.map(e=>e.absorptionCoefficientPerM??e.absorptionPerM??0)??null},mechanical:{crystalStructure:K,ice9StructureId:wt?.id??null,ice9StructureName:wt?.name??null,bondingTopology:wt?.bondingTopology??null,disorderCorrelationLengthA:wt?.disorderCorrelationLengthA??null,opticallyIsotropic:!!(wt?.opticallyIsotropic??!0),habitKind:wt?.wulffHabit?.habitKind??null,spaceGroup:Ne,latticeConstantA:Pe,densityKgPerM3:q,cohesiveEnergyEv:J,bulkModulusPa:Fe,shearModulusPa:Ie,debyeTemperatureK:ze},thermodynamic:{temperatureK:c,heatCapacityCvJPerKgK:dt*.92,heatCapacityCpJPerKgK:dt,meltingPointK:Z,boilingPointK:Re,latentHeatFusionJPerKg:ot,latentHeatVaporizationJPerKg:st,meltingSlopeKPerLogP:mt,boilingSlopeKPerLogP:ht,liquidDensityKgPerM3:ft,dynamicViscosityLiquidPaS:Math.max(1e-4,4e-4*Math.exp(Z/Math.max(c,Z)*1.8)),surfaceTensionNPerM:Math.max(.005,.14*J*oe/(je/ft)**(2/3)),thermalConductivityWPerMK:Ot,mdTempK:it?.temperatureK??null,mdEnergyEv:it?.totalEnergyEv??null,mdPressureGPa:it?.pressureGPa??null},provenance:{status:G||it||Q?`hybrid-empirical-with-gpu-stages`:`reduced-estimate`,empiricalModelComponent:!0,gpuStagesExecuted:{molecularRhf:!!G,opticalSpectrum:!!Q,molecularDynamics:!!it},scientificValidation:!1,extrapolationPolicy:`fail-closed`,reactionContext:x}}),Nt=pe(D,{crystalStructure:K,latticeConstantA:Pe,cellsPerSide:2,paulingIonicity:De});return Object.freeze({schema:ne,bundle:Mt,ice9ClosureRef:jt,visualData:Object.freeze({molQm:G,optics:Q,mdTelemetry:it,mdConfig:$,multiSpeciesCrystal:Nt,ice9Structure:wt})})}function B(e,t){let n,r;try{n=v(e),r=v(t)}catch{return null}if(n.elements.length!==1||r.elements.length!==1)return null;let i=n.elements[0].Z===1?{f:e,d:n}:r.elements[0].Z===1?{f:t,d:r}:null,a=n.elements[0].Z===8?{f:e,d:n}:r.elements[0].Z===8?{f:t,d:r}:null;if(!i||!a)return null;let o=i.d.sites[0],s=o.A===2?`D`:o.A===3?`T`:`H`,c=i.d.elements[0].count,l=a.d.elements[0].count,u=`${s}2O`,d=c===1&&l===1?1:2,f=2*d/c,p=d/l,m=(e,t)=>e===1?t:`${e} ${t}`;return Object.freeze({familyId:`hydrogen-oxygen-synthesis`,familyLabel:`hydrogen + oxygen -> water synthesis`,equation:`${m(f,i.f)} + ${m(p,a.f)} -> ${m(d,u)}`,reactants:[{coefficient:f,formula:i.f,atomCounts:{1:c}},{coefficient:p,formula:a.f,atomCounts:{8:l}}],products:[{coefficient:d,formula:u,atomCounts:{1:2,8:1}}],productFormula:u,atomBalance:{balanced:!0,reactants:{1:2*d,8:d},products:{1:2*d,8:d}},energetics:{model:`provisional-hydrogen-oxygen-combustion-v0`,provisional:!0,reactionEnthalpyJPerBalancedEquation:-241800*d},sedenionScope:{reactiveClass:`reactive`},scientificValidation:!1})}async function me(e,t,n={}){let r=Array.isArray(t)?t:[t],i=[];for(let e=0;e<r.length;e+=1)for(let t=e+1;t<r.length;t+=1){let a=u(r[e],r[t],n.discoveryOptions||{});if(Array.isArray(a?.candidates)&&a.candidates.length>0)i.push(...a.candidates);else{let n=B(r[e],r[t]);n&&i.push(n)}}let a=[],o=new Set;for(let e of i)for(let t of e.products||[]){let e=String(t.formula||t.material||``).trim();e&&!o.has(e)&&(o.add(e),a.push(e))}let s=[];for(let t of a){let i=await z(e,t,{runLiveMd:n.runLiveMd!==!1,mdSteps:n.mdSteps??10,mdCellsPerSide:n.mdCellsPerSide??2,reactionContext:{source:`discoverAndDeriveReactionProductsWebGpu`,reactants:r}});s.push(i)}return Object.freeze({schema:`ulg.reaction-feedback-pipeline-webgpu.v1`,reactants:Object.freeze([...r]),candidateCount:i.length,candidates:Object.freeze(i),productFormulas:Object.freeze(a),derivedProducts:Object.freeze(s)})}export{x as a,I as c,O as d,P as f,me as i,F as l,N as m,pe as n,b as o,A as p,z as r,L as s,fe as t,k as u};