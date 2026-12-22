import{r as e}from"./chunk-QTnfLwEv.js";import{t}from"./preload-helper-CwQZjUKM.js";import{Ya as n,en as r}from"./src-CRkCE8TS.js";import{d as i,k as a}from"./sphGpuBuffers-CdRYp5cA.js";import{i as o,n as s,r as c}from"./lawAdapterContract-Bnxs6_3s.js";import{i as l}from"./sphGpuDeviceIdentity-CxQWvfZe.js";import{h as u}from"./sphExactThermalEnergyWgsl-D9THwTp5.js";import{n as d}from"./sphGpuReadbackTelemetry-Df-9bovo.js";import{C as f,S as p,f as m,h,y as g}from"./sphMlsMpmOpticsAndContinuation-DyuEtoJ6.js";import{n as _}from"./sse1Gate12Bridge-YcKplmv3.js";import{n as ee,t as v}from"./canonicalMpmEngine-R-WeAKfU.js";var y=`ulg2.sse1-gate2-reaction-polytope.v1`,b=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128,INDIRECT:256}),x=`
const SS_DIR_MAGIC_U32: u32 = 0x53534531u;
const SS_TILE_AUX_MAGIC_U32: u32 = 0x53535431u;
const SS_DIR_INVALID_CELL: u32 = 0xffffffffu;

struct Gate2Params {
  grid_dims: vec4<u32>,    // [nx, ny, nz, max_active]
  counts: vec4<u32>,       // [cap, material_count, rule_count, flags] (b0=rxn, b1=wall, b2=box, b3=press, b4=mech, b5=rad, b6=ambAir)
  step_cfg: vec4<f32>,     // [dt, dx, ambient_p_pa, reaction_rate_scale]
  bounds_lo: vec4<f32>,    // [xmin, ymin, zmin, max_pressure_pa]
  wall_t0: vec4<f32>,      // [T_xMin, T_xMax, T_yMin, T_yMax] (0 = adiabatic face)
  wall_t1: vec4<f32>,      // [T_zMin, T_zMax, wall_layer_m, wall_rate_scale]
  box_min: vec4<f32>,      // [box_ox, box_oy, box_oz, gravity_mag]
  box_max: vec4<f32>,      // [box_ox + bx, box_oy + by, box_oz + bz, gravity_sentinel]
  amb_env: vec4<f32>,      // [ambient_temp_k, ambient_rh, ambient_air_flag, 0.0]
};

struct UnifiedMatRow {
  mech: vec4<f32>,   // [rho0, k_bulk, mu_shear, yield_pa]
  thermo: vec4<f32>, // [t_melt_k, t_boil_k, cp_active, k_thermal]
  phase: vec4<f32>,  // [l_fus, l_vap, visc_pa_s, solid_flag]
  em: vec4<f32>,     // [rho_solid, rho_liq, rho_gas, cp_solid]
  nuc: vec4<f32>,    // [molar_mass, r_spec_gas, cp_liq, cp_gas]
  nuc2: vec4<f32>,   // [optical_mat_id, default_phase_id, polytope_avail, surface_tension_n_m]
  pbr0: vec4<f32>,   // [albedo.xyz, metallic]
  pbr1: vec4<f32>,   // [f0.xyz, roughness]
};

struct UnifiedMpmMeta {
  mat_id: u32,
  body_id: u32,
  flags: u32,
  source_elem_idx: u32,
};

struct Gate2Rule {
  ids0: vec4<u32>,   // [matA, matB, prod0, prod1]
  ids1: vec4<u32>,   // [prod2, prod3, gasProdMask | (ruleFlags << 8), phaseReqMask]
  stoich: vec4<f32>, // [stoichRatioBPerA, qRxnJKgTot (signed), prodFrac0, prodFrac1]
  prod23: vec4<f32>, // [prodFrac2, prodFrac3, gasMassFrac, tEqMinK]
  kin: vec4<f32>,    // [eaOverRK, preExpS1, mReactTotKgPerEq, absDHJPerEq]
};

fn ss_unsign_order_i32(u: u32) -> i32 { return bitcast<i32>(u ^ 0x80000000u); }

fn ss_dir_header_ok(magic: u32, ver: u32, status: u32) -> bool {
  return (magic == SS_DIR_MAGIC_U32) && (ver == 1u || ver == 2u) && ((status & 3u) == 3u) && ((status & 28u) == 0u);
}

fn ss_dir_aux_safe(dir_len: u32, w32: u32, w17: u32) -> u32 {
  if (dir_len < 48u || w32 > dir_len || w17 > dir_len - w32) { return SS_DIR_INVALID_CELL; }
  let aux = w32 + w17;
  if (aux > dir_len || dir_len - aux < 16u) { return SS_DIR_INVALID_CELL; }
  return aux;
}

fn ss_dir_lookup_o1(
  ss_dir: ptr<storage, array<u32>, read>,
  c: vec3<i32>,
  dir_len: u32,
  tmin: vec3<i32>,
  tdims: vec3<i32>,
  lut_off: u32
) -> u32 {
  let rel = c - tmin;
  if (rel.x < 0 || rel.y < 0 || rel.z < 0 || rel.x >= tdims.x || rel.y >= tdims.y || rel.z >= tdims.z) {
    return SS_DIR_INVALID_CELL;
  }
  let lut_idx = (u32(rel.x) * u32(tdims.y) + u32(rel.y)) * u32(tdims.z) + u32(rel.z);
  if (lut_off > dir_len || lut_idx >= dir_len - lut_off) { return SS_DIR_INVALID_CELL; }
  return (*ss_dir)[lut_off + lut_idx];
}

fn g2_arrhenius(t_k: f32, pre_exp: f32, ea_r: f32) -> f32 {
  let t_safe = max(t_k, 50.0);
  let expo = clamp(-(ea_r / t_safe), -60.0, 20.0);
  return pre_exp * exp(expo);
}

fn g2_cp_triplet(mat: UnifiedMatRow) -> vec3<f32> {
  let cp_base = max(120.0, mat.thermo.z);
  let cp_s = max(120.0, select(cp_base, mat.em.w, mat.em.w > 1.0));
  let cp_l = max(120.0, select(cp_s * 1.08, mat.nuc.z, mat.nuc.z > 1.0));
  let cp_g = max(120.0, select(cp_base, mat.nuc.w, mat.nuc.w > 1.0));
  return vec3<f32>(cp_s, cp_l, cp_g);
}

fn g2_phase_cp(mat: UnifiedMatRow, melt_f: f32, vap_f: f32) -> f32 {
  let cps = g2_cp_triplet(mat);
  let cp_cond = mix(cps.x, cps.y, clamp(melt_f, 0.0, 1.0));
  return mix(cp_cond, cps.z, clamp(vap_f, 0.0, 1.0));
}

fn g2_phase_bounds(mat: UnifiedMatRow, p_amb_in: f32) -> vec4<f32> {
  let tm = max(4.0, mat.thermo.x);
  let tb_1atm = max(4.0, mat.thermo.y);
  let dh_f = max(0.0, mat.phase.x);
  let dh_v = max(0.0, mat.phase.y);
  let r_spec = select(287.0, max(10.0, mat.nuc.y), mat.nuc.y > 1.0);
  let p_amb = max(1.0, p_amb_in);
  let subl_1atm = tb_1atm < tm;
  var tb_p = tb_1atm;
  let dh_cc = select(dh_v, dh_v + dh_f, subl_1atm);
  if (dh_cc > 1.0e4 && abs(p_amb - 101325.0) > 100.0) {
    let inv_tb = (1.0 / tb_1atm) - (r_spec / dh_cc) * log(clamp(p_amb / 101325.0, 1.0e-5, 1.0e4));
    tb_p = clamp(1.0 / max(inv_tb, 1.0 / max(tb_1atm * 2.8, tm + 10.0)), 4.0, max(tb_1atm * 2.8, tm + 10.0));
  }
  let is_subl = select(0.0, 1.0, tb_p <= tm + 0.5);
  let t_crit = max(max(tb_1atm, tm) * 1.65, tm + 80.0);
  let watson = pow(clamp((t_crit - tb_p) / max(t_crit - tb_1atm, 20.0), 0.0, 1.0), 0.38);
  let dh_v_base = select(dh_v * watson, dh_v, tb_p <= tb_1atm);
  let dh_v_eff = select(dh_v_base, dh_f + dh_v_base, is_subl > 0.5);
  return vec4<f32>(tm, tb_p, dh_v_eff, is_subl);
}

fn g2_h_from_state(mat: UnifiedMatRow, t_k: f32, melt_f: f32, vap_f: f32, p_amb: f32) -> f32 {
  let cps = g2_cp_triplet(mat);
  let pb = g2_phase_bounds(mat, p_amb);
  let tm = pb.x;
  let tb = pb.y;
  let dh_f = max(0.0, mat.phase.x);
  let dh_v = pb.z;
  let mf = clamp(melt_f, 0.0, 1.0);
  let vf = clamp(vap_f, 0.0, 1.0);
  let tc = clamp(t_k, 4.0, 10000.0);
  if (pb.w > 0.5) {
    if (vf >= 1.0) { return cps.x * tb + dh_v + cps.z * max(0.0, tc - tb); }
    if (vf > 0.0) { return cps.x * tb + vf * dh_v; }
    if (mf > 0.5 && tc > tm) {
      return cps.x * tm + dh_f + cps.y * (tc - tm);
    }
    return cps.x * tc;
  }
  let h_sol = cps.x * tm;
  let h_liq0 = h_sol + dh_f;
  let h_boil0 = h_liq0 + cps.y * max(0.0, tb - tm);
  let h_boil1 = h_boil0 + dh_v;
  if (vf >= 1.0) { return h_boil1 + cps.z * max(0.0, tc - tb); }
  if (vf > 0.0) { return h_boil0 + vf * dh_v; }
  if (mf >= 1.0) { return h_liq0 + cps.y * max(0.0, tc - tm); }
  if (mf > 0.0) { return h_sol + mf * dh_f; }
  return cps.x * tc;
}

fn g2_state_from_h(mat: UnifiedMatRow, h_in: f32, p_amb: f32) -> vec3<f32> {
  let cps = g2_cp_triplet(mat);
  let pb = g2_phase_bounds(mat, p_amb);
  let tm = pb.x;
  let tb = pb.y;
  let dh_f = max(0.0, mat.phase.x);
  let dh_v = pb.z;
  let h = max(cps.x * 4.0, h_in);
  if (pb.w > 0.5) {
    let h_sub0 = cps.x * tb;
    let h_sub1 = h_sub0 + dh_v;
    if (h <= h_sub0) {
      return vec3<f32>(clamp(h / cps.x, 4.0, 6500.0), 0.0, 0.0);
    }
    if (h <= h_sub1 && dh_v > 1.0) {
      let vf = clamp((h - h_sub0) / dh_v, 0.0, 1.0);
      return vec3<f32>(clamp(tb, 4.0, 6500.0), vf, vf);
    }
    return vec3<f32>(clamp(tb + (h - h_sub1) / cps.z, 4.0, 6500.0), 1.0, 1.0);
  }
  let h_sol = cps.x * tm;
  let h_liq0 = h_sol + dh_f;
  let h_boil0 = h_liq0 + cps.y * max(0.0, tb - tm);
  let h_boil1 = h_boil0 + dh_v;
  if (h <= h_sol) {
    return vec3<f32>(clamp(h / cps.x, 4.0, 6500.0), 0.0, 0.0);
  }
  if (h <= h_liq0 && dh_f > 1.0) {
    return vec3<f32>(clamp(tm, 4.0, 6500.0), clamp((h - h_sol) / dh_f, 0.0, 1.0), 0.0);
  }
  if (h <= h_boil0) {
    return vec3<f32>(clamp(tm + (h - h_liq0) / cps.y, 4.0, 6500.0), 1.0, 0.0);
  }
  if (h <= h_boil1 && dh_v > 1.0) {
    return vec3<f32>(clamp(tb, 4.0, 6500.0), 1.0, clamp((h - h_boil0) / dh_v, 0.0, 1.0));
  }
  return vec3<f32>(clamp(tb + (h - h_boil1) / cps.z, 4.0, 6500.0), 1.0, 1.0);
}

fn g2_emissivity(mat: UnifiedMatRow, t_k: f32, is_gas: bool) -> f32 {
  if (is_gas) { return 0.12; }
  let f0_avg = clamp((mat.pbr1.x + mat.pbr1.y + mat.pbr1.z) * 0.33333334, 0.02, 0.98);
  let metal = clamp(mat.pbr0.w, 0.0, 1.0);
  let rough = clamp(mat.pbr1.w, 0.0, 1.0);
  let hr_boost = 1.0 + metal * clamp((t_k - 300.0) / 1800.0, 0.0, 0.65);
  let eps_base = clamp((1.0 - f0_avg) * hr_boost + 0.12 * rough * metal, 0.06, 0.96);
  return mix(max(0.80, eps_base), eps_base, metal);
}
`,S=`
${x}
${n}

@group(0) @binding(0) var<uniform> gp: Gate2Params;
@group(0) @binding(1) var<storage, read> ss_dir: array<u32>;
@group(0) @binding(2) var<storage, read> p_soa: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(4) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(5) var<storage, read> rxn_state: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read_write> cell_species: array<vec4<f32>>;
@group(0) @binding(7) var<storage, read> polytope_bank: array<f32>;

fn g2_lookup_polytope_base(mat_idx: u32) -> u32 {
  let bank_len = arrayLength(&polytope_bank);
  if (bank_len < 8u) { return 0xffffffffu; }
  let mat_cnt = u32(polytope_bank[0u]);
  if (mat_idx >= mat_cnt) { return 0xffffffffu; }
  let d = 4u + mat_idx * 4u;
  if (d + 3u >= bank_len) { return 0xffffffffu; }
  let poly_cnt = u32(polytope_bank[d + 2u]);
  if (poly_cnt == 0u) { return 0xffffffffu; }
  let off = u32(polytope_bank[d + 1u]);
  if (off >= bank_len) { return 0xffffffffu; }
  return off;
}

var<workgroup> sh_info: vec4<u32>;
var<workgroup> sh_m0: array<vec4<f32>, 32>;
var<workgroup> sh_m1: array<vec4<f32>, 32>;
var<workgroup> sh_m2: array<vec4<f32>, 32>;
var<workgroup> sh_m3: array<vec4<f32>, 32>;
var<workgroup> sh_th: array<vec4<f32>, 32>; // [T_weighted, C_tot, T_max, P_gas_sum]
var<workgroup> sh_cvol: array<f32, 32>;     // condensed parcel excluded volume in cell
var<workgroup> sh_pboil: array<vec4<f32>, 32>; // [nrt_boil, p_boil_cap, gas_vol_sum, 0]

@compute @workgroup_size(32)
fn sse1_gate2_cell_reduce(
  @builtin(workgroup_id) wgid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>
) {
  let aid = wgid.x;
  let tid = lid.x;
  if (tid == 0u) {
    let dir_len = arrayLength(&ss_dir);
    var s0 = 0u;
    var cnt0 = 0u;
    var mem0 = 0u;
    if (dir_len >= 48u && ss_dir_header_ok(ss_dir[0u], ss_dir[1u], ss_dir[2u])) {
      let aux = ss_dir_aux_safe(dir_len, ss_dir[32u], ss_dir[17u]);
      if (aux != SS_DIR_INVALID_CELL && ss_dir[aux] == SS_TILE_AUX_MAGIC_U32) {
        let off_base = ss_dir[30u];
        let mem_base = ss_dir[31u];
        if (off_base <= dir_len && aid + 1u < dir_len - off_base && mem_base <= dir_len) {
          let s_i = ss_dir[off_base + aid];
          let e_i = ss_dir[off_base + aid + 1u];
          if (e_i > s_i && e_i <= dir_len - mem_base) {
            s0 = s_i;
            cnt0 = e_i - s_i;
            mem0 = mem_base;
          }
        }
      }
    }
    sh_info = vec4<u32>(s0, cnt0, mem0, 0u);
  }
  let info = workgroupUniformLoad(&sh_info);
  let start = info.x;
  let cnt = info.y;
  let mem_base = info.z;
  let cap = gp.counts.x;
  let n_mats = max(1u, arrayLength(&materials));
  let dx = max(1.0e-4, gp.step_cfg.y);
  let cell_vol = dx * dx * dx;
  let p_amb = gp.step_cfg.z;

  var m0 = vec4<f32>(0.0);
  var m1 = vec4<f32>(0.0);
  var m2 = vec4<f32>(0.0);
  var m3 = vec4<f32>(0.0);
  var e_sum = 0.0;
  var c_sum = 0.0;
  var t_max = 0.0;
  var nrt_real_sum = 0.0;
  var nrt_boil_sum = 0.0;
  var p_boil_cap = 0.0;
  var gas_vol_sum = 0.0;
  var cond_vol = 0.0;

  for (var base = 0u; base < cnt; base = base + 32u) {
    let idx = base + tid;
    if (idx < cnt) {
      let pi = ss_dir[mem_base + start + idx];
      if (pi < cap) {
        let pos_m = p_soa[pi];
        let mass = pos_m.w;
        if (mass > 0.0) {
          let sth = p_soa[2u * cap + pi];
          let melt_f = clamp(sth.x, 0.0, 1.0);
          let vap_f = clamp(p_soa[6u * cap + pi].w, 0.0, 1.0);
          let rx_s = rxn_state[pi];
          let rx_prog = clamp(rx_s.x, 0.0, 1.0);
          let gas_prod_f = clamp(rx_s.y, 0.0, 1.0);
          let t_p = clamp(sth.w, 4.0, 10000.0);
          let mid = min(mpm_meta[pi].mat_id, n_mats - 1u);
          let mat = materials[mid];
          let cp_p = g2_phase_cp(mat, melt_f, vap_f);
          let c_p = mass * cp_p;
          let active_react_m = mass * max(0.0, 1.0 - rx_prog);
          if (mid == 0u) { m0.x += active_react_m; }
          else if (mid == 1u) { m0.y += active_react_m; }
          else if (mid == 2u) { m0.z += active_react_m; }
          else if (mid == 3u) { m0.w += active_react_m; }
          else if (mid == 4u) { m1.x += active_react_m; }
          else if (mid == 5u) { m1.y += active_react_m; }
          else if (mid == 6u) { m1.z += active_react_m; }
          else if (mid == 7u) { m1.w += active_react_m; }
          else if (mid == 8u) { m2.x += active_react_m; }
          else if (mid == 9u) { m2.y += active_react_m; }
          else if (mid == 10u) { m2.z += active_react_m; }
          else if (mid == 11u) { m2.w += active_react_m; }
          else if (mid == 12u) { m3.x += active_react_m; }
          else if (mid == 13u) { m3.y += active_react_m; }
          else if (mid == 14u) { m3.z += active_react_m; }
          else if (mid == 15u) { m3.w += active_react_m; }

          e_sum += c_p * t_p;
          c_sum += c_p;
          t_max = max(t_max, t_p);

          // Real-gas EOS partial pressure P_gas = Z_poly(T, P) * (m_gas / V_free) * R_spec * T
          // Respects BOTH Amagat multi-level parcel volumes (L0/L1/L2 room air) AND
          // Clausius-Clapeyron vapor-liquid saturation P_sat(T) for boiling condensed species.
          let pb = g2_phase_bounds(mat, p_amb);
          let is_gas_mat = (mat.nuc2.y >= 2.5);
          let g_frac = select(max(vap_f, gas_prod_f), 1.0, is_gas_mat);
          let rho_cond = max(100.0, select(mat.em.x, mat.em.y, melt_f >= 0.5));
          if (g_frac < 0.99) {
            cond_vol += (mass * (1.0 - g_frac)) / rho_cond;
          }
          if (g_frac > 0.01) {
            let r_spec = max(20.0, mat.nuc.y);
            let vel_v0_r1 = p_soa[cap + pi];
            let j_r1 = clamp(p_soa[3u * cap + pi].w, 0.4, 3.0);
            let p_vol_cur = max(1.0e-9, vel_v0_r1.w) * j_r1;
            let eff_vol = max(cell_vol, p_vol_cur);
            let nrt_part = mass * g_frac * r_spec * t_p;
            let p_part_ideal = nrt_part / eff_vol;
            var z_real = 1.0;
            let p_eval = max(p_amb, p_part_ideal);
            let p_ref = min(p_eval, 1000.0);
            let poly_base = g2_lookup_polytope_base(mid);
            if (poly_base != 0xffffffffu && p_eval > p_ref) {
              let pa_z = eval_polytope_atlas_2d_at(&polytope_bank, poly_base, t_p, p_eval);
              if (pa_z.w >= 0.5 && pa_z.z >= 1.5 && pa_z.x > 0.0) {
                let pa_ref = eval_polytope_atlas_2d_at(&polytope_bank, poly_base, t_p, p_ref);
                if (pa_ref.w >= 0.5 && pa_ref.z >= 1.5 && pa_ref.x > 0.0) {
                  z_real = clamp(((p_eval / p_ref) * pa_ref.x) / pa_z.x, 0.5, 2.2);
                }
              }
            }
            let is_boil_cond = (mat.nuc2.y < 2.5) && (gas_prod_f <= 0.01);
            if (is_boil_cond) {
              let dh_v_cc = max(0.0, mat.phase.y);
              let t_b1_cc = max(4.0, mat.thermo.y);
              let subl_1a = t_b1_cc < max(4.0, mat.thermo.x);
              let dh_cc_v = select(dh_v_cc, dh_v_cc + max(0.0, mat.phase.x), subl_1a);
              var p_sat_cc = gp.bounds_lo.w;
              if (dh_cc_v > 1.0e4) {
                let cc_exp = clamp(-(dh_cc_v / r_spec) * (1.0 / max(t_p, 10.0) - 1.0 / t_b1_cc), -30.0, 12.0);
                p_sat_cc = 101325.0 * exp(cc_exp);
              }
              let p_sat_z = p_sat_cc * z_real;
              // Sub-boiling unsaturated ambient humidity parcel (e.g. 293 K H2O in room air)
              // shares the cell's Amagat volume with dry air (Dalton's Law); actively boiling
              // condensed steam (vap_f > 0.01, T >= T_boil) carries bounded volumetric expansion
              // overpressure above P_amb while compressed (V < V_eq), rising via P_sat(T) when
              // superheated and decaying to 0 gauge once expanded to atmospheric steam density.
              let is_sub_boil_hum = (gp.amb_env.z > 0.5) && (vap_f > 0.5) && (t_p < pb.y - 1.0);
              if (is_sub_boil_hum) {
                nrt_real_sum += min(nrt_part, p_sat_cc * p_vol_cur) * z_real;
                gas_vol_sum += p_vol_cur * g_frac;
              } else {
                let p_amb_ref = max(1000.0, p_amb);
                let exp_excess = p_amb_ref * min(0.85, 0.14 * log(max(1.0, p_part_ideal / p_amb_ref)));
                let p_boil_lim = max(p_sat_z, p_amb_ref + exp_excess);
                nrt_boil_sum += min(nrt_part, p_boil_lim * eff_vol) * z_real;
                p_boil_cap = max(p_boil_cap, p_boil_lim);
              }
            } else {
              nrt_real_sum += nrt_part * z_real;
              gas_vol_sum += p_vol_cur * g_frac;
            }
          }
        }
      }
    }
  }

  sh_m0[tid] = m0;
  sh_m1[tid] = m1;
  sh_m2[tid] = m2;
  sh_m3[tid] = m3;
  sh_th[tid] = vec4<f32>(e_sum, c_sum, t_max, nrt_real_sum);
  sh_cvol[tid] = cond_vol;
  sh_pboil[tid] = vec4<f32>(nrt_boil_sum, p_boil_cap, gas_vol_sum, 0.0);
  workgroupBarrier();

  for (var s = 16u; s > 0u; s = s >> 1u) {
    if (tid < s) {
      sh_m0[tid] = sh_m0[tid] + sh_m0[tid + s];
      sh_m1[tid] = sh_m1[tid] + sh_m1[tid + s];
      sh_m2[tid] = sh_m2[tid] + sh_m2[tid + s];
      sh_m3[tid] = sh_m3[tid] + sh_m3[tid + s];
      let ta = sh_th[tid];
      let tb = sh_th[tid + s];
      sh_th[tid] = vec4<f32>(ta.x + tb.x, ta.y + tb.y, max(ta.z, tb.z), ta.w + tb.w);
      sh_cvol[tid] = sh_cvol[tid] + sh_cvol[tid + s];
      let pa = sh_pboil[tid];
      let pb_r = sh_pboil[tid + s];
      sh_pboil[tid] = vec4<f32>(pa.x + pb_r.x, max(pa.y, pb_r.y), pa.z + pb_r.z, 0.0);
    }
    workgroupBarrier();
  }

  if (tid == 0u) {
    let out_b = aid * 5u;
    if (out_b + 4u < arrayLength(&cell_species)) {
      let sm0 = sh_m0[0u];
      let sm1 = sh_m1[0u];
      let sm2 = sh_m2[0u];
      let sm3 = sh_m3[0u];
      let th0 = sh_th[0u];
      let pb0 = sh_pboil[0u];
      let m_tot = (sm0.x + sm0.y + sm0.z + sm0.w) + (sm1.x + sm1.y + sm1.z + sm1.w)
                + (sm2.x + sm2.y + sm2.z + sm2.w) + (sm3.x + sm3.y + sm3.z + sm3.w);
      let t_cell = select(293.15, clamp(th0.x / max(th0.y, 1.0e-6), 4.0, 10000.0), th0.y > 1.0e-6);
      let free_frac = clamp((cell_vol - sh_cvol[0u]) / cell_vol, 0.12, 1.0);
      let v_gas_eff = max(cell_vol * free_frac, pb0.z);
      let p_cap = max(1.0e5, gp.bounds_lo.w);
      let p_real_cell = th0.w / v_gas_eff;
      let p_boil_cell = min(pb0.x / v_gas_eff, pb0.y);
      let p_gas = clamp(p_real_cell + p_boil_cell, 0.0, p_cap);
      cell_species[out_b + 0u] = sm0;
      cell_species[out_b + 1u] = sm1;
      cell_species[out_b + 2u] = sm2;
      cell_species[out_b + 3u] = sm3;
      cell_species[out_b + 4u] = vec4<f32>(t_cell, th0.z, m_tot, p_gas);
    }
  }
}
`,C=`
${x}

@group(0) @binding(0) var<uniform> gp: Gate2Params;
@group(0) @binding(1) var<storage, read> ss_dir: array<u32>;
@group(0) @binding(2) var<storage, read> cell_species: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> rules: array<Gate2Rule>;
@group(0) @binding(4) var<storage, read_write> cell_rxn: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read_write> cell_grad_prod: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read> materials: array<UnifiedMatRow>;

fn get_sp_mass(m0: vec4<f32>, m1: vec4<f32>, m2: vec4<f32>, m3: vec4<f32>, idx: u32) -> f32 {
  if (idx == 0u) { return m0.x; }
  if (idx == 1u) { return m0.y; }
  if (idx == 2u) { return m0.z; }
  if (idx == 3u) { return m0.w; }
  if (idx == 4u) { return m1.x; }
  if (idx == 5u) { return m1.y; }
  if (idx == 6u) { return m1.z; }
  if (idx == 7u) { return m1.w; }
  if (idx == 8u) { return m2.x; }
  if (idx == 9u) { return m2.y; }
  if (idx == 10u) { return m2.z; }
  if (idx == 11u) { return m2.w; }
  if (idx == 12u) { return m3.x; }
  if (idx == 13u) { return m3.y; }
  if (idx == 14u) { return m3.z; }
  if (idx == 15u) { return m3.w; }
  return 0.0;
}

fn neighbor_gauge_p(
  naid: u32,
  sp_len: u32,
  dp_self: f32,
  p_amb: f32
) -> f32 {
  // Open ambient atmosphere cell -> 0 gauge overpressure
  if (naid == SS_DIR_INVALID_CELL || naid * 5u + 4u >= sp_len) { return 0.0; }
  let th_n = cell_species[naid * 5u + 4u];
  let p_gas_n = th_n.w;
  // Condensed liquid/solid cell with negligible gas -> Neumann zero-penetration wall BC
  if (th_n.z > 1.0e-6 && p_gas_n <= 1.0) { return dp_self; }
  return max(0.0, p_gas_n - p_amb);
}

@compute @workgroup_size(64)
fn sse1_gate2_cell_react(@builtin(global_invocation_id) gid: vec3<u32>) {
  let aid = gid.x;
  let dir_len = arrayLength(&ss_dir);
  if (dir_len < 48u || !ss_dir_header_ok(ss_dir[0u], ss_dir[1u], ss_dir[2u])) { return; }
  let aux = ss_dir_aux_safe(dir_len, ss_dir[32u], ss_dir[17u]);
  if (aux == SS_DIR_INVALID_CELL || ss_dir[aux] != SS_TILE_AUX_MAGIC_U32) { return; }

  let max_act = min(ss_dir[18u], gp.grid_dims.w);
  if (aid >= max_act) { return; }
  if (aid * 5u + 4u >= arrayLength(&cell_species)) { return; }
  if (aid * 8u + 7u >= arrayLength(&cell_rxn)) { return; }
  if (aid * 9u + 8u >= arrayLength(&cell_grad_prod)) { return; }

  let keys_off = ss_dir[29u];
  let k_rel = aid * 5u;
  if (keys_off > dir_len || k_rel + 4u >= dir_len - keys_off) { return; }
  let kb = keys_off + k_rel;
  let cx = ss_unsign_order_i32(ss_dir[kb + 2u]);
  let cy = ss_unsign_order_i32(ss_dir[kb + 3u]);
  let cz = ss_unsign_order_i32(ss_dir[kb + 4u]);

  let lut_off = ss_dir[aux + 1u];
  let tdims = vec3<i32>(i32(ss_dir[aux + 2u]), i32(ss_dir[aux + 3u]), i32(ss_dir[aux + 4u]));
  let tmin = vec3<i32>(bitcast<i32>(ss_dir[aux + 5u]), bitcast<i32>(ss_dir[aux + 6u]), bitcast<i32>(ss_dir[aux + 7u]));

  let m0_c = cell_species[aid * 5u + 0u];
  let m1_c = cell_species[aid * 5u + 1u];
  let m2_c = cell_species[aid * 5u + 2u];
  let m3_c = cell_species[aid * 5u + 3u];
  let th_c = cell_species[aid * 5u + 4u];
  let t_c = th_c.x;
  let p_gas_c = th_c.w;

  // Lookup 6 face neighbors in O(1) directly via canonical SST1!
  let n_xm = ss_dir_lookup_o1(&ss_dir, vec3<i32>(cx - 1, cy, cz), dir_len, tmin, tdims, lut_off);
  let n_xp = ss_dir_lookup_o1(&ss_dir, vec3<i32>(cx + 1, cy, cz), dir_len, tmin, tdims, lut_off);
  let n_ym = ss_dir_lookup_o1(&ss_dir, vec3<i32>(cx, cy - 1, cz), dir_len, tmin, tdims, lut_off);
  let n_yp = ss_dir_lookup_o1(&ss_dir, vec3<i32>(cx, cy + 1, cz), dir_len, tmin, tdims, lut_off);
  let n_zm = ss_dir_lookup_o1(&ss_dir, vec3<i32>(cx, cy, cz - 1), dir_len, tmin, tdims, lut_off);
  let n_zp = ss_dir_lookup_o1(&ss_dir, vec3<i32>(cx, cy, cz + 1), dir_len, tmin, tdims, lut_off);
  var nbrs = array<u32, 6>(n_xm, n_xp, n_ym, n_yp, n_zm, n_zp);

  let sp_len = arrayLength(&cell_species);
  let p_amb = gp.step_cfg.z;
  let dp_c = max(0.0, p_gas_c - p_amb);
  let dp_xm = neighbor_gauge_p(n_xm, sp_len, dp_c, p_amb);
  let dp_xp = neighbor_gauge_p(n_xp, sp_len, dp_c, p_amb);
  let dp_ym = select(dp_c, neighbor_gauge_p(n_ym, sp_len, dp_c, p_amb), cy > 0);
  let dp_yp = neighbor_gauge_p(n_yp, sp_len, dp_c, p_amb);
  let dp_zm = neighbor_gauge_p(n_zm, sp_len, dp_c, p_amb);
  let dp_zp = neighbor_gauge_p(n_zp, sp_len, dp_c, p_amb);

  let inv_2dx = 0.5 / max(1.0e-4, gp.step_cfg.y);
  let grad_p = vec3<f32>((dp_xp - dp_xm) * inv_2dx, (dp_yp - dp_ym) * inv_2dx, (dp_zp - dp_zm) * inv_2dx);

  var dm_dep = array<f32, 16>(0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0);
  var dq_sum = array<f32, 16>(0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0);
  var prod_a = array<u32, 16>(
    0xffffffffu, 0xffffffffu, 0xffffffffu, 0xffffffffu,
    0xffffffffu, 0xffffffffu, 0xffffffffu, 0xffffffffu,
    0xffffffffu, 0xffffffffu, 0xffffffffu, 0xffffffffu,
    0xffffffffu, 0xffffffffu, 0xffffffffu, 0xffffffffu
  );
  var prod_b = array<u32, 16>(
    0u, 0u, 0u, 0u, 0u, 0u, 0u, 0u,
    0u, 0u, 0u, 0u, 0u, 0u, 0u, 0u
  );

  let n_rules = min(gp.counts.z, arrayLength(&rules));
  let n_mats = max(1u, arrayLength(&materials));
  let dt = gp.step_cfg.x;
  let rate_scale = max(0.0, gp.step_cfg.w);

  if (n_rules > 0u && dt > 0.0 && rate_scale > 0.0 && (gp.counts.w & 1u) != 0u) {
    for (var r = 0u; r < n_rules; r = r + 1u) {
      let rule = rules[r];
      let mat_a = rule.ids0.x;
      let mat_b = rule.ids0.y;
      if (mat_a >= 16u || mat_b >= 16u || mat_a >= n_mats || mat_b >= n_mats) { continue; }
      let ratio_ba = max(1.0e-5, rule.stoich.x);
      let q_tot = rule.stoich.y; // signed: +exothermic, -endothermic
      let is_endo = ((rule.ids1.z >> 8u) & 1u) != 0u;
      let t_eq = max(0.0, rule.prod23.w);
      let ea_r = rule.kin.x;
      let pre_exp = rule.kin.y * rate_scale;

      // Pack all 4 stoichiometric product IDs + fractions + gas mask into 64 bits
      let p0_b = select(255u, rule.ids0.z & 255u, rule.ids0.z < 16u);
      let p1_b = select(255u, rule.ids0.w & 255u, rule.ids0.w < 16u);
      let p2_b = select(255u, rule.ids1.x & 255u, rule.ids1.x < 16u);
      let p3_b = select(255u, rule.ids1.y & 255u, rule.ids1.y < 16u);
      let p_code_a = p0_b | (p1_b << 8u) | (p2_b << 16u) | (p3_b << 24u);
      let f0_r = clamp(rule.stoich.z, 0.0, 1.0);
      let f1_r = clamp(rule.stoich.w, 0.0, 1.0);
      let f2_r = clamp(rule.prod23.x, 0.0, 1.0);
      let f0_u8 = select(u32(clamp(round(f0_r * 255.0), 0.0, 255.0)), max(1u, u32(round(f0_r * 255.0))), f0_r > 0.001);
      let f1_u8 = select(u32(clamp(round(f1_r * 255.0), 0.0, 255.0)), max(1u, u32(round(f1_r * 255.0))), f1_r > 0.001);
      let f2_u8 = select(u32(clamp(round(f2_r * 255.0), 0.0, 255.0)), max(1u, u32(round(f2_r * 255.0))), f2_r > 0.001);
      let gas_mask4 = rule.ids1.z & 15u;
      let p_code_b = (f0_u8 & 255u) | ((f1_u8 & 255u) << 8u) | ((f2_u8 & 255u) << 16u) | (gas_mask4 << 24u);

      let tm_a = max(4.0, materials[mat_a].thermo.x);
      let tb_a = max(4.0, materials[mat_a].thermo.y);
      let tm_b = max(4.0, materials[mat_b].thermo.x);
      let tb_b = max(4.0, materials[mat_b].thermo.y);
      let t_sol_a = min(tm_a, tb_a);
      let t_sol_b = min(tm_b, tb_b);

      let ma_c = get_sp_mass(m0_c, m1_c, m2_c, m3_c, mat_a);
      let mb_c = get_sp_mass(m0_c, m1_c, m2_c, m3_c, mat_b);

      // 1. Intra-cell contact reaction (exact stoichiometric limiting-reactant kinetics,
      //    Van 't Hoff thermodynamic gating for endothermic reactions, and solid-solid diffusion mobility)
      var dm_a_self = 0.0;
      var dm_b_self = 0.0;
      if (ma_c > 1.0e-9 && mb_c > 1.0e-9) {
        let t_rxn = clamp(0.5 * (t_c + max(t_c, th_c.y)), 50.0, 8000.0);
        let vh_drive = select(1.0, clamp((t_rxn - t_eq) / max(0.15 * t_eq, 60.0), 0.0, 1.0), is_endo);
        let both_solid = (t_rxn < t_sol_a) && (t_rxn < t_sol_b);
        let phase_mob = select(1.0, 0.05, both_solid);
        let k_arr = g2_arrhenius(t_rxn, pre_exp, ea_r) * vh_drive * phase_mob;
        let dm_a_lim = min(ma_c, mb_c / ratio_ba);
        dm_a_self = clamp(dm_a_lim * k_arr * dt, 0.0, 0.35 * dm_a_lim);
        dm_b_self = dm_a_self * ratio_ba;
        if (dm_a_self > 1.0e-9 * ma_c || dm_b_self > 1.0e-9 * mb_c) {
          dm_dep[mat_a] += dm_a_self;
          dm_dep[mat_b] += dm_b_self;
          dq_sum[mat_a] += dm_a_self * q_tot;
          dq_sum[mat_b] += dm_b_self * q_tot;
          prod_a[mat_a] = p_code_a;
          prod_b[mat_a] = p_code_b;
          prod_a[mat_b] = p_code_a;
          prod_b[mat_b] = p_code_b;
        } else {
          dm_a_self = 0.0;
          dm_b_self = 0.0;
        }
      }

      // 2. Symmetric 6-neighbor SST1 face contact reactions
      let ma_rem_c = max(0.0, ma_c - dm_a_self);
      let mb_rem_c = max(0.0, mb_c - dm_b_self);
      for (var ni = 0u; ni < 6u; ni = ni + 1u) {
        let naid = nbrs[ni];
        if (naid == SS_DIR_INVALID_CELL || naid * 5u + 4u >= sp_len) { continue; }
        let m0_n = cell_species[naid * 5u + 0u];
        let m1_n = cell_species[naid * 5u + 1u];
        let m2_n = cell_species[naid * 5u + 2u];
        let m3_n = cell_species[naid * 5u + 3u];
        let th_n = cell_species[naid * 5u + 4u];
        let ma_n = get_sp_mass(m0_n, m1_n, m2_n, m3_n, mat_a);
        let mb_n = get_sp_mass(m0_n, m1_n, m2_n, m3_n, mat_b);
        if (!(ma_rem_c > 1.0e-9 && mb_n > 1.0e-9) && !(mb_rem_c > 1.0e-9 && ma_n > 1.0e-9)) {
          continue;
        }
        let t_face = clamp(0.5 * (t_c + th_n.x), 50.0, 8000.0);
        let vh_f = select(1.0, clamp((t_face - t_eq) / max(0.15 * t_eq, 60.0), 0.0, 1.0), is_endo);
        let both_sol_f = (t_face < t_sol_a) && (t_face < t_sol_b);
        let k_f = g2_arrhenius(t_face, pre_exp, ea_r) * vh_f * select(1.0, 0.05, both_sol_f);

        var dm_a_n_self = 0.0;
        var dm_b_n_self = 0.0;
        if (ma_n > 1.0e-9 && mb_n > 1.0e-9) {
          let t_rn = clamp(0.5 * (th_n.x + max(th_n.x, th_n.y)), 50.0, 8000.0);
          let vh_n = select(1.0, clamp((t_rn - t_eq) / max(0.15 * t_eq, 60.0), 0.0, 1.0), is_endo);
          let both_sol_n = (t_rn < t_sol_a) && (t_rn < t_sol_b);
          let k_n = g2_arrhenius(t_rn, pre_exp, ea_r) * vh_n * select(1.0, 0.05, both_sol_n);
          let lim_n = min(ma_n, mb_n / ratio_ba);
          dm_a_n_self = clamp(lim_n * k_n * dt, 0.0, 0.35 * lim_n);
          dm_b_n_self = dm_a_n_self * ratio_ba;
        }
        let ma_rem_n = max(0.0, ma_n - dm_a_n_self);
        let mb_rem_n = max(0.0, mb_n - dm_b_n_self);

        if (ma_rem_c > 1.0e-9 && mb_rem_n > 1.0e-9) {
          let lim_a = min(ma_rem_c, mb_rem_n / ratio_ba);
          let dm_a_f = clamp(lim_a * k_f * dt, 0.0, 0.08333333 * lim_a);
          if (dm_a_f > 1.0e-9 * ma_c || dm_a_f * ratio_ba > 1.0e-9 * mb_rem_n) {
            dm_dep[mat_a] += dm_a_f;
            dq_sum[mat_a] += dm_a_f * q_tot;
            prod_a[mat_a] = p_code_a;
            prod_b[mat_a] = p_code_b;
          }
        }
        if (mb_rem_c > 1.0e-9 && ma_rem_n > 1.0e-9) {
          let lim_a = min(ma_rem_n, mb_rem_c / ratio_ba);
          let dm_a_f = clamp(lim_a * k_f * dt, 0.0, 0.08333333 * lim_a);
          let dm_b_f = dm_a_f * ratio_ba;
          if (dm_b_f > 1.0e-9 * mb_c || dm_a_f > 1.0e-9 * ma_rem_n) {
            dm_dep[mat_b] += dm_b_f;
            dq_sum[mat_b] += dm_b_f * q_tot;
            prod_a[mat_b] = p_code_a;
            prod_b[mat_b] = p_code_b;
          }
        }
      }
    }
  }

  var f0 = vec4<f32>(0.0);
  var f1 = vec4<f32>(0.0);
  var f2 = vec4<f32>(0.0);
  var f3 = vec4<f32>(0.0);
  var q0 = vec4<f32>(0.0);
  var q1 = vec4<f32>(0.0);
  var q2 = vec4<f32>(0.0);
  var q3 = vec4<f32>(0.0);

  // Exact First-Law enthalpy conservation: when clamping depleted mass fraction
  // to <= 0.5, scale deposited heat q_spec by the identical factor f_dep / raw_f
  // so multi-face reaction sums never create free enthalpy.
  if (m0_c.x > 1.0e-9) { let r = dm_dep[0] / m0_c.x; let fc = min(0.5, r); let sc = select(1.0, fc / max(r, 1.0e-12), r > 0.5); f0.x = fc; q0.x = (dq_sum[0] * sc) / m0_c.x; }
  if (m0_c.y > 1.0e-9) { let r = dm_dep[1] / m0_c.y; let fc = min(0.5, r); let sc = select(1.0, fc / max(r, 1.0e-12), r > 0.5); f0.y = fc; q0.y = (dq_sum[1] * sc) / m0_c.y; }
  if (m0_c.z > 1.0e-9) { let r = dm_dep[2] / m0_c.z; let fc = min(0.5, r); let sc = select(1.0, fc / max(r, 1.0e-12), r > 0.5); f0.z = fc; q0.z = (dq_sum[2] * sc) / m0_c.z; }
  if (m0_c.w > 1.0e-9) { let r = dm_dep[3] / m0_c.w; let fc = min(0.5, r); let sc = select(1.0, fc / max(r, 1.0e-12), r > 0.5); f0.w = fc; q0.w = (dq_sum[3] * sc) / m0_c.w; }
  if (m1_c.x > 1.0e-9) { let r = dm_dep[4] / m1_c.x; let fc = min(0.5, r); let sc = select(1.0, fc / max(r, 1.0e-12), r > 0.5); f1.x = fc; q1.x = (dq_sum[4] * sc) / m1_c.x; }
  if (m1_c.y > 1.0e-9) { let r = dm_dep[5] / m1_c.y; let fc = min(0.5, r); let sc = select(1.0, fc / max(r, 1.0e-12), r > 0.5); f1.y = fc; q1.y = (dq_sum[5] * sc) / m1_c.y; }
  if (m1_c.z > 1.0e-9) { let r = dm_dep[6] / m1_c.z; let fc = min(0.5, r); let sc = select(1.0, fc / max(r, 1.0e-12), r > 0.5); f1.z = fc; q1.z = (dq_sum[6] * sc) / m1_c.z; }
  if (m1_c.w > 1.0e-9) { let r = dm_dep[7] / m1_c.w; let fc = min(0.5, r); let sc = select(1.0, fc / max(r, 1.0e-12), r > 0.5); f1.w = fc; q1.w = (dq_sum[7] * sc) / m1_c.w; }
  if (m2_c.x > 1.0e-9) { let r = dm_dep[8] / m2_c.x; let fc = min(0.5, r); let sc = select(1.0, fc / max(r, 1.0e-12), r > 0.5); f2.x = fc; q2.x = (dq_sum[8] * sc) / m2_c.x; }
  if (m2_c.y > 1.0e-9) { let r = dm_dep[9] / m2_c.y; let fc = min(0.5, r); let sc = select(1.0, fc / max(r, 1.0e-12), r > 0.5); f2.y = fc; q2.y = (dq_sum[9] * sc) / m2_c.y; }
  if (m2_c.z > 1.0e-9) { let r = dm_dep[10] / m2_c.z; let fc = min(0.5, r); let sc = select(1.0, fc / max(r, 1.0e-12), r > 0.5); f2.z = fc; q2.z = (dq_sum[10] * sc) / m2_c.z; }
  if (m2_c.w > 1.0e-9) { let r = dm_dep[11] / m2_c.w; let fc = min(0.5, r); let sc = select(1.0, fc / max(r, 1.0e-12), r > 0.5); f2.w = fc; q2.w = (dq_sum[11] * sc) / m2_c.w; }
  if (m3_c.x > 1.0e-9) { let r = dm_dep[12] / m3_c.x; let fc = min(0.5, r); let sc = select(1.0, fc / max(r, 1.0e-12), r > 0.5); f3.x = fc; q3.x = (dq_sum[12] * sc) / m3_c.x; }
  if (m3_c.y > 1.0e-9) { let r = dm_dep[13] / m3_c.y; let fc = min(0.5, r); let sc = select(1.0, fc / max(r, 1.0e-12), r > 0.5); f3.y = fc; q3.y = (dq_sum[13] * sc) / m3_c.y; }
  if (m3_c.z > 1.0e-9) { let r = dm_dep[14] / m3_c.z; let fc = min(0.5, r); let sc = select(1.0, fc / max(r, 1.0e-12), r > 0.5); f3.z = fc; q3.z = (dq_sum[14] * sc) / m3_c.z; }
  if (m3_c.w > 1.0e-9) { let r = dm_dep[15] / m3_c.w; let fc = min(0.5, r); let sc = select(1.0, fc / max(r, 1.0e-12), r > 0.5); f3.w = fc; q3.w = (dq_sum[15] * sc) / m3_c.w; }

  cell_rxn[aid * 8u + 0u] = f0;
  cell_rxn[aid * 8u + 1u] = f1;
  cell_rxn[aid * 8u + 2u] = f2;
  cell_rxn[aid * 8u + 3u] = f3;
  cell_rxn[aid * 8u + 4u] = q0;
  cell_rxn[aid * 8u + 5u] = q1;
  cell_rxn[aid * 8u + 6u] = q2;
  cell_rxn[aid * 8u + 7u] = q3;

  cell_grad_prod[aid * 9u + 0u] = vec4<f32>(grad_p, p_gas_c);
  cell_grad_prod[aid * 9u + 1u] = vec4<f32>(
    bitcast<f32>(prod_a[0]), bitcast<f32>(prod_a[1]),
    bitcast<f32>(prod_a[2]), bitcast<f32>(prod_a[3])
  );
  cell_grad_prod[aid * 9u + 2u] = vec4<f32>(
    bitcast<f32>(prod_a[4]), bitcast<f32>(prod_a[5]),
    bitcast<f32>(prod_a[6]), bitcast<f32>(prod_a[7])
  );
  cell_grad_prod[aid * 9u + 3u] = vec4<f32>(
    bitcast<f32>(prod_a[8]), bitcast<f32>(prod_a[9]),
    bitcast<f32>(prod_a[10]), bitcast<f32>(prod_a[11])
  );
  cell_grad_prod[aid * 9u + 4u] = vec4<f32>(
    bitcast<f32>(prod_a[12]), bitcast<f32>(prod_a[13]),
    bitcast<f32>(prod_a[14]), bitcast<f32>(prod_a[15])
  );
  cell_grad_prod[aid * 9u + 5u] = vec4<f32>(
    bitcast<f32>(prod_b[0]), bitcast<f32>(prod_b[1]),
    bitcast<f32>(prod_b[2]), bitcast<f32>(prod_b[3])
  );
  cell_grad_prod[aid * 9u + 6u] = vec4<f32>(
    bitcast<f32>(prod_b[4]), bitcast<f32>(prod_b[5]),
    bitcast<f32>(prod_b[6]), bitcast<f32>(prod_b[7])
  );
  cell_grad_prod[aid * 9u + 7u] = vec4<f32>(
    bitcast<f32>(prod_b[8]), bitcast<f32>(prod_b[9]),
    bitcast<f32>(prod_b[10]), bitcast<f32>(prod_b[11])
  );
  cell_grad_prod[aid * 9u + 8u] = vec4<f32>(
    bitcast<f32>(prod_b[12]), bitcast<f32>(prod_b[13]),
    bitcast<f32>(prod_b[14]), bitcast<f32>(prod_b[15])
  );
}
`,w=`
${x}

@group(0) @binding(0) var<uniform> gp: Gate2Params;
@group(0) @binding(1) var<storage, read> ss_dir: array<u32>;
@group(0) @binding(2) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(3) var<storage, read> cell_rxn: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> cell_grad_prod: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read_write> p_soa: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read_write> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(7) var<storage, read_write> rxn_state: array<vec4<f32>>;

fn read_lane_f32(v0: vec4<f32>, v1: vec4<f32>, v2: vec4<f32>, v3: vec4<f32>, idx: u32) -> f32 {
  if (idx == 0u) { return v0.x; }
  if (idx == 1u) { return v0.y; }
  if (idx == 2u) { return v0.z; }
  if (idx == 3u) { return v0.w; }
  if (idx == 4u) { return v1.x; }
  if (idx == 5u) { return v1.y; }
  if (idx == 6u) { return v1.z; }
  if (idx == 7u) { return v1.w; }
  if (idx == 8u) { return v2.x; }
  if (idx == 9u) { return v2.y; }
  if (idx == 10u) { return v2.z; }
  if (idx == 11u) { return v2.w; }
  if (idx == 12u) { return v3.x; }
  if (idx == 13u) { return v3.y; }
  if (idx == 14u) { return v3.z; }
  if (idx == 15u) { return v3.w; }
  return 0.0;
}

@compute @workgroup_size(64)
fn sse1_gate2_particle_apply(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x;
  let cap = gp.counts.x;
  if (pi >= cap) { return; }
  let pos_m = p_soa[pi];
  let mass = pos_m.w;
  if (!(mass > 0.0)) { return; }

  let dir_len = arrayLength(&ss_dir);
  if (dir_len < 48u || !ss_dir_header_ok(ss_dir[0u], ss_dir[1u], ss_dir[2u])) { return; }
  let aux = ss_dir_aux_safe(dir_len, ss_dir[32u], ss_dir[17u]);
  if (aux == SS_DIR_INVALID_CELL || ss_dir[aux] != SS_TILE_AUX_MAGIC_U32) { return; }

  let dx = max(1.0e-4, gp.step_cfg.y);
  let e2c_base = ss_dir[32u];
  let e2c_cap = ss_dir[17u];
  var aid = SS_DIR_INVALID_CELL;
  if (pi < e2c_cap && e2c_base <= dir_len && pi < dir_len - e2c_base) {
    aid = ss_dir[e2c_base + pi];
  }
  if (aid == SS_DIR_INVALID_CELL) {
    let lut_off = ss_dir[aux + 1u];
    let tdims = vec3<i32>(i32(ss_dir[aux + 2u]), i32(ss_dir[aux + 3u]), i32(ss_dir[aux + 4u]));
    let tmin = vec3<i32>(bitcast<i32>(ss_dir[aux + 5u]), bitcast<i32>(ss_dir[aux + 6u]), bitcast<i32>(ss_dir[aux + 7u]));
    let chart_o = vec3<f32>(
      bitcast<f32>(ss_dir[aux + 10u]),
      bitcast<f32>(ss_dir[aux + 11u]),
      bitcast<f32>(ss_dir[aux + 12u])
    );
    let inv_dx_s = max(1.0e-4, bitcast<f32>(ss_dir[aux + 14u]));
    let c_raw = vec3<i32>(floor((pos_m.xyz - chart_o) * inv_dx_s));
    let c_clamped = clamp(c_raw, tmin, tmin + tdims - vec3<i32>(1));
    aid = ss_dir_lookup_o1(&ss_dir, c_clamped, dir_len, tmin, tdims, lut_off);
  }
  if (aid == SS_DIR_INVALID_CELL || aid * 8u + 7u >= arrayLength(&cell_rxn) || aid * 9u + 8u >= arrayLength(&cell_grad_prod)) {
    return;
  }

  let n_mats = max(1u, arrayLength(&materials));
  var mt = mpm_meta[pi];
  var mid = min(mt.mat_id, n_mats - 1u);
  var mat = materials[mid];
  let p_amb_live = gp.step_cfg.z;
  let law_press = (gp.counts.w & 8u) != 0u;
  let law_mech = (gp.counts.w & 16u) != 0u;
  let law_rad = (gp.counts.w & 32u) != 0u;

  var vel_v0 = p_soa[cap + pi];
  var sth = p_soa[2u * cap + pi];
  var c0_vap = p_soa[6u * cap + pi];
  var rx_s = rxn_state[pi];

  var melt_f = clamp(sth.x, 0.0, 1.0);
  var vap_f = clamp(c0_vap.w, 0.0, 1.0);
  var t_p = clamp(sth.w, 4.0, 10000.0);
  var rx_prog = clamp(rx_s.x, 0.0, 1.0);
  var gas_prod_f = clamp(rx_s.y, 0.0, 1.0);
  var q_cum = rx_s.z;

  // 1. Apply exact mass-conserving Gate 2 reaction extent & signed enthalpy deposit
  //    (supports up to 4 stoichiometric products via deterministic golden-ratio CDF splitting)
  if (mid < 16u && rx_prog < 0.999) {
    let f0 = cell_rxn[aid * 8u + 0u];
    let f1 = cell_rxn[aid * 8u + 1u];
    let f2 = cell_rxn[aid * 8u + 2u];
    let f3 = cell_rxn[aid * 8u + 3u];
    let q0 = cell_rxn[aid * 8u + 4u];
    let q1 = cell_rxn[aid * 8u + 5u];
    let q2 = cell_rxn[aid * 8u + 6u];
    let q3 = cell_rxn[aid * 8u + 7u];
    let f_dep = read_lane_f32(f0, f1, f2, f3, mid);
    let q_spec = read_lane_f32(q0, q1, q2, q3, mid);

    if (f_dep > 1.0e-7 && abs(q_spec) > 0.0) {
      let rem = max(0.0, 1.0 - rx_prog);
      let d_prog = min(rem, rem * f_dep);
      // Cell reduced m_active = sum(m_i * rem_i), so exact per-particle
      // enthalpy deposit is (m_i * rem_i * q_spec) / m_i = rem_i * q_spec.
      let q_part = rem * q_spec;
      rx_prog = clamp(rx_prog + d_prog, 0.0, 1.0);
      q_cum = q_cum + q_part;

      let pa0 = cell_grad_prod[aid * 9u + 1u];
      let pa1 = cell_grad_prod[aid * 9u + 2u];
      let pa2 = cell_grad_prod[aid * 9u + 3u];
      let pa3 = cell_grad_prod[aid * 9u + 4u];
      let pb0 = cell_grad_prod[aid * 9u + 5u];
      let pb1 = cell_grad_prod[aid * 9u + 6u];
      let pb2 = cell_grad_prod[aid * 9u + 7u];
      let pb3 = cell_grad_prod[aid * 9u + 8u];
      let p_code_a = bitcast<u32>(read_lane_f32(pa0, pa1, pa2, pa3, mid));
      let p_code_b = bitcast<u32>(read_lane_f32(pb0, pb1, pb2, pb3, mid));

      let p0_id = p_code_a & 255u;
      let p1_id = (p_code_a >> 8u) & 255u;
      let p2_id = (p_code_a >> 16u) & 255u;
      let p3_id = (p_code_a >> 24u) & 255u;
      let pf0 = f32(p_code_b & 255u) / 255.0;
      let pf1 = f32((p_code_b >> 8u) & 255u) / 255.0;
      let pf2 = f32((p_code_b >> 16u) & 255u) / 255.0;
      let pf3 = max(0.0, 1.0 - pf0 - pf1 - pf2);
      let gmask = (p_code_b >> 24u) & 15u;
      let gas_f = select(0.0, pf0, (gmask & 1u) != 0u)
                + select(0.0, pf1, (gmask & 2u) != 0u)
                + select(0.0, pf2, (gmask & 4u) != 0u)
                + select(0.0, pf3, (gmask & 8u) != 0u);
      gas_prod_f = clamp(gas_prod_f + d_prog * gas_f, 0.0, 1.0);

      let h_cur = g2_h_from_state(mat, t_p, melt_f, vap_f, p_amb_live) + q_part;
      let st_new = g2_state_from_h(mat, h_cur, p_amb_live);
      t_p = st_new.x;
      melt_f = st_new.y;
      vap_f = st_new.z;

      // Exact multi-product stoichiometric material transition once particle converts past 50%
      // using deterministic low-discrepancy Weyl golden-ratio sequence across 4-product CDF
      if (rx_prog >= 0.5) {
        let u_cdf = fract((f32(pi) + 0.5) * 0.61803398875);
        var chosen_id = 255u;
        var chosen_gas = false;
        if (u_cdf < pf0 && p0_id < n_mats) {
          chosen_id = p0_id; chosen_gas = (gmask & 1u) != 0u;
        } else if (u_cdf < pf0 + pf1 && p1_id < n_mats) {
          chosen_id = p1_id; chosen_gas = (gmask & 2u) != 0u;
        } else if (u_cdf < pf0 + pf1 + pf2 && p2_id < n_mats) {
          chosen_id = p2_id; chosen_gas = (gmask & 4u) != 0u;
        } else if (p3_id < n_mats) {
          chosen_id = p3_id; chosen_gas = (gmask & 8u) != 0u;
        } else if (p0_id < n_mats) {
          chosen_id = p0_id; chosen_gas = (gmask & 1u) != 0u;
        } else if (p1_id < n_mats) {
          chosen_id = p1_id; chosen_gas = (gmask & 2u) != 0u;
        }
        if (chosen_id < n_mats) {
          mt.mat_id = chosen_id;
          mid = chosen_id;
          mat = materials[mid];
          rx_prog = 0.0;
          let pb_new = g2_phase_bounds(mat, p_amb_live);
          if (chosen_gas || mat.nuc2.y >= 2.5 || t_p >= pb_new.y) {
            gas_prod_f = 1.0;
            melt_f = 1.0;
            vap_f = 1.0;
          } else {
            gas_prod_f = 0.0;
            melt_f = select(0.0, 1.0, t_p >= pb_new.x);
            vap_f = 0.0;
          }
          rx_s.w = rx_s.w + 1.0;

          // Exact mass-conserving rest volume V0 = mass / rho_new and stress-free
          // nucleated deformation gradient F = I (prevents gas->solid conversion
          // from carrying over 2,500x oversized gas volume into condensed-solid EOS).
          let rho_new = select(
            max(100.0, select(mat.em.x, mat.em.y, melt_f >= 0.5)),
            max(0.05, select(mat.mech.x, mat.em.z, mat.em.z > 0.0)),
            (mat.nuc2.y >= 2.5) || (vap_f >= 0.5)
          );
          let v0_new = clamp(mass / rho_new, 1.0e-9, dx * dx * dx * 2.0);
          vel_v0 = vec4<f32>(vel_v0.xyz, v0_new);
          p_soa[cap + pi] = vel_v0;
          let vis_r_keep = p_soa[4u * cap + pi].w;
          let rep_w_keep = p_soa[5u * cap + pi].w;
          p_soa[3u * cap + pi] = vec4<f32>(1.0, 0.0, 0.0, 1.0);
          p_soa[4u * cap + pi] = vec4<f32>(0.0, 1.0, 0.0, vis_r_keep);
          p_soa[5u * cap + pi] = vec4<f32>(0.0, 0.0, 1.0, rep_w_keep);
          mpm_meta[pi] = mt;
        }
      }
    }
  }

  // 1b. Exact 6-Face Reflective Container Wall Containment (respects law_mech!)
  var pos_w = pos_m.xyz;
  if (law_mech && (gp.counts.w & 4u) != 0u && gp.box_max.x > gp.box_min.x && gp.box_max.y > gp.box_min.y && gp.box_max.z > gp.box_min.z) {
    let pad_w = clamp(0.15 * dx, 1.0e-4, 0.04);
    let lo_w = gp.box_min.xyz + vec3<f32>(pad_w);
    let hi_w = gp.box_max.xyz - vec3<f32>(pad_w);
    if (hi_w.x > lo_w.x && hi_w.y > lo_w.y && hi_w.z > lo_w.z) {
      var clamped_w = false;
      var v_w = vel_v0.xyz;
      if (pos_w.x < lo_w.x) { pos_w.x = lo_w.x; if (v_w.x < 0.0) { v_w.x = 0.0; } clamped_w = true; }
      else if (pos_w.x > hi_w.x) { pos_w.x = hi_w.x; if (v_w.x > 0.0) { v_w.x = 0.0; } clamped_w = true; }
      if (pos_w.y < lo_w.y) { pos_w.y = lo_w.y; if (v_w.y < 0.0) { v_w.y = 0.0; } clamped_w = true; }
      else if (pos_w.y > hi_w.y) { pos_w.y = hi_w.y; if (v_w.y > 0.0) { v_w.y = 0.0; } clamped_w = true; }
      if (pos_w.z < lo_w.z) { pos_w.z = lo_w.z; if (v_w.z < 0.0) { v_w.z = 0.0; } clamped_w = true; }
      else if (pos_w.z > hi_w.z) { pos_w.z = hi_w.z; if (v_w.z > 0.0) { v_w.z = 0.0; } clamped_w = true; }
      if (clamped_w) {
        p_soa[pi] = vec4<f32>(pos_w, mass);
        vel_v0 = vec4<f32>(v_w, vel_v0.w);
        p_soa[cap + pi] = vel_v0;
      }
    }
  }

  // 2. Explicit 6-Face Thermal Wall Boundary Condition:
  //    Rayleigh-Benard unstable BL + Full Nukiyama / Leidenfrost boiling curve +
  //    Nusselt film condensation + Wall-to-particle Stefan-Boltzmann radiation + actual |g|.
  if ((gp.counts.w & 2u) != 0u && gp.step_cfg.x > 0.0) {
    let dt_w = gp.step_cfg.x;
    let wall_layer = max(dx * 1.5, gp.wall_t1.z);
    let wall_rad_layer = max(wall_layer * 2.5, dx * 4.0);
    let wall_scale = max(0.0, gp.wall_t1.w);
    let g_mag = select(9.81, max(0.0, gp.box_min.w), gp.box_max.w > 0.5);
    let pb_w_1a = g2_phase_bounds(mat, p_amb_live);
    var p_amb_wall = p_amb_live;
    if (mat.nuc2.y < 2.5 && vap_f > 0.5 && t_p < pb_w_1a.y - 1.0 && gp.amb_env.z > 0.5 && gp.amb_env.y > 0.0 && pb_w_1a.z > 1.0e4) {
      let r_s_wd = select(287.0, max(10.0, mat.nuc.y), mat.nuc.y > 1.0);
      let t_b1_wd = max(4.0, mat.thermo.y);
      let t_amb_wd = clamp(gp.amb_env.x, 10.0, 6500.0);
      let p_sat_wd = 101325.0 * exp(clamp(-(pb_w_1a.z / r_s_wd) * (1.0 / t_amb_wd - 1.0 / t_b1_wd), -30.0, 12.0));
      p_amb_wall = clamp(gp.amb_env.y * p_sat_wd, 10.0, max(100.0, p_amb_live));
    }
    let pb_w = g2_phase_bounds(mat, p_amb_wall);
    let tm_w = pb_w.x;
    let tb_w = pb_w.y;
    let dh_v_w = pb_w.z;
    let cp_w = g2_phase_cp(mat, melt_f, vap_f);
    let k_th_raw = max(0.02, mat.thermo.w);
    let sigma_w = max(0.004, select(0.06, mat.nuc2.w, mat.nuc2.w > 1.0e-4));
    let is_gas_w = (mat.nuc2.y >= 2.5) || (vap_f >= 0.5);
    // Condensed non-gas molecular solids/liquids (e.g., dry ice CO2) whose bank row carries ambient-gas k_th < 0.15 W/(m*K)
    // have Debye/Slack condensed phonon conductivity >= 0.55 W/(m*K); true gases keep kinetic k_th_raw!
    let k_th_w = select(max(k_th_raw, 0.55), k_th_raw, is_gas_w);
    let eps_w = g2_emissivity(mat, t_p, is_gas_w);
    let rho_w = select(
      max(100.0, select(mat.em.x, mat.em.y, melt_f >= 0.5)),
      max(0.05, select(mat.mech.x, mat.em.z, mat.em.z > 0.0)),
      is_gas_w
    );
    let edge_m = max(dx, pow(max(1.0e-9, mass / rho_w), 1.0 / 3.0));
    let gaps = array<f32, 6>(
      pos_w.x - gp.box_min.x, gp.box_max.x - pos_w.x,
      pos_w.y - gp.box_min.y, gp.box_max.y - pos_w.y,
      pos_w.z - gp.box_min.z, gp.box_max.z - pos_w.z
    );
    let w_temps = array<f32, 6>(
      gp.wall_t0.x, gp.wall_t0.y, gp.wall_t0.z, gp.wall_t0.w,
      gp.wall_t1.x, gp.wall_t1.y
    );
    var dq_wall_spec = 0.0;
    let h_cur_w = g2_h_from_state(mat, t_p, melt_f, vap_f, p_amb_wall);
    for (var wf = 0u; wf < 6u; wf = wf + 1u) {
      let tw = w_temps[wf];
      let d_face = max(0.0, gaps[wf]);
      if (!(tw > 1.0) || d_face >= wall_rad_layer) { continue; }
      let d_t = tw - t_p;
      if (abs(d_t) < 1.0e-3) { continue; }
      var q_watts = 0.0;
      if (d_face < wall_layer) {
        var path_m = max(d_face, 0.5 * edge_m);
        let is_fluid = (melt_f >= 0.5) || is_gas_w;
        let g_conv = max(g_mag, 0.5);
        let unstable_rb = is_fluid && ((wf == 2u && tw > t_p) || (wf == 3u && tw < t_p));
        if (unstable_rb) {
          let alpha_th = k_th_w / max(rho_w * cp_w, 1.0e-4);
          let beta_th = select(4.0e-4, 1.0 / max(t_p, 50.0), is_gas_w);
          let ra_1 = g_conv * beta_th * abs(d_t) / max(4.0 * alpha_th * alpha_th, 1.0e-18);
          let rb_bl = 1.0 / max(0.15 * pow(max(ra_1, 1.0), 1.0 / 3.0), 1.0e-6);
          path_m = min(path_m, max(rb_bl, 1.0e-4));
        }
        var g_cond = k_th_w * edge_m * edge_m / path_m;
        // Full Nukiyama Boiling Curve (Nucleate -> CHF -> Transition -> Leidenfrost Film Boiling)
        // Effective boiling acceleration accounts for microgravity thermocapillary/bubble-recoil agitation (g_boil >= 1.0)
        let g_boil = max(g_mag, 1.0);
        if (wf == 2u && mat.nuc2.y < 2.5 && pb_w.w < 0.5 && melt_f >= 0.5 && vap_f < 0.99 && tw > tb_w && dh_v_w > 1.0e4) {
          let rho_l = max(100.0, select(mat.mech.x, mat.em.y, mat.em.y > 0.0));
          let rho_v = max(0.05, select(6.0e-4 * rho_l, mat.em.z, mat.em.z > 0.0));
          let q_chf = 0.131 * dh_v_w * sqrt(rho_v) * pow(max(sigma_w * g_boil * max(rho_l - rho_v, 1.0), 1.0e-4), 0.25);
          let dt_sup = tw - tb_w;
          let dt_chf = max(0.08 * tb_w, 18.0);
          let dt_leid = max(0.28 * tb_w, 95.0);
          let q_peak = 0.55 * q_chf;
          let q_leid_min = 0.035 * q_chf;
          var q_boil = 0.0;
          if (dt_sup <= dt_chf) {
            let sh_r = clamp(dt_sup / dt_chf, 0.0, 1.0);
            q_boil = q_peak * sh_r * sh_r * sh_r;
          } else if (dt_sup <= dt_leid) {
            let u_tr = clamp((dt_sup - dt_chf) / max(dt_leid - dt_chf, 1.0), 0.0, 1.0);
            q_boil = mix(q_peak, q_leid_min, u_tr * u_tr * (3.0 - 2.0 * u_tr));
          } else {
            let tw2 = tw * tw;
            let tb2 = tb_w * tb_w;
            let q_film_rad = select(0.0, 5.6703744e-8 * eps_w * (tw2 * tw2 - tb2 * tb2), law_rad);
            q_boil = q_leid_min * pow(dt_sup / dt_leid, 0.75) + q_film_rad;
          }
          let h_boil = q_boil / max(tw - t_p, 1.0);
          // In Leidenfrost film boiling (dt_sup > dt_chf), vapor film insulates direct contact conduction
          if (dt_sup > dt_chf) {
            g_cond = min(g_cond, h_boil * edge_m * edge_m);
          } else {
            g_cond = max(g_cond, h_boil * edge_m * edge_m);
          }
        }
        // Nusselt (1916) film condensation on a chilled ceiling
        if (wf == 3u && mat.nuc2.y < 2.5 && vap_f > 0.01 && tw < tb_w && dh_v_w > 1.0e4) {
          let rho_l = max(100.0, select(mat.mech.x, mat.em.y, mat.em.y > 0.0));
          let rho_v = max(0.05, select(6.0e-4 * rho_l, mat.em.z, mat.em.z > 0.0));
          let q_chf_c = 0.131 * dh_v_w * sqrt(rho_v) * pow(max(sigma_w * g_boil * max(rho_l - rho_v, 1.0), 1.0e-4), 0.25);
          let sub_r = clamp((tb_w - tw) / max(0.25 * tb_w, 20.0), 0.0, 1.0);
          let h_cond_film = (0.15 * q_chf_c * sub_r * sub_r) / max(t_p - tw, 1.0);
          g_cond = max(g_cond, h_cond_film * edge_m * edge_m);
        }
        let prox = clamp(1.0 - d_face / wall_layer, 0.05, 1.0);
        q_watts = q_watts + g_cond * wall_scale * prox * d_t;
      }
      // Wall-to-particle Stefan-Boltzmann radiative exchange (works across vacuum/gas gaps!)
      if (law_rad) {
        let tw2 = tw * tw;
        let tp2 = t_p * t_p;
        let view_f = exp(-d_face / max(wall_layer, dx * 2.0));
        let q_rad_w = 5.6703744e-8 * eps_w * (tw2 * tw2 - tp2 * tp2) * edge_m * edge_m * view_f;
        q_watts = q_watts + q_rad_w;
      }
      let dq_face = (q_watts * dt_w) / max(mass, 1.0e-9);
      let h_eq_w = g2_h_from_state(mat, tw, select(0.0, 1.0, tw >= tm_w), select(0.0, 1.0, tw >= tb_w), p_amb_wall);
      let max_step = 0.5 * abs(h_eq_w - h_cur_w);
      dq_wall_spec = dq_wall_spec + clamp(dq_face, -max_step, max_step);
    }
    if (abs(dq_wall_spec) > 1.0e-3) {
      let st_w = g2_state_from_h(mat, h_cur_w + dq_wall_spec, p_amb_wall);
      t_p = st_w.x;
      melt_f = st_w.y;
      vap_f = st_w.z;
    }
  }

  // 2b. Cryogenic permanent-gas consistency (handles F2, H2, N2 without bypassing 1st-Law latent heat on condensed bodies)
  let pb_true = g2_phase_bounds(mat, p_amb_live);
  if (mat.nuc2.y >= 2.5 && pb_true.x < 250.0) {
    if (t_p >= pb_true.y + 0.5) {
      melt_f = 1.0;
      vap_f = 1.0;
    } else if (pb_true.w < 0.5 && t_p >= pb_true.x + 0.5) {
      melt_f = 1.0;
    }
  }

  // 3. Emergent continuum real-gas pressure-gradient acceleration a = -(1/rho_inertia) * grad(P_gas)
  //    Strictly gated by law_press & law_mech! Obeys Newton's 2nd Law a = F/m = -(V_eff / m) * grad(P)
  //    so coarse condensed parcels (e.g. 8 kg boiling water in 0.008 m^3) never accelerate 1,667x too fast!
  let is_gas_like = (mat.nuc2.y >= 2.5) || (vap_f > 0.1) || (gas_prod_f > 0.01);
  if (is_gas_like && law_press && law_mech && gp.step_cfg.x > 0.0) {
    let gp_v = cell_grad_prod[aid * 9u + 0u];
    let grad_p = gp_v.xyz;
    let dt = gp.step_cfg.x;
    let rho_gas = max(0.25, select(mat.em.z, mat.mech.x, mat.em.z <= 0.0));
    let rho_cond = max(rho_gas, select(mat.mech.x, mat.em.x, mat.em.x > 0.0));
    let gas_w = select(clamp(max(vap_f, gas_prod_f), 0.0, 1.0), 1.0, mat.nuc2.y >= 2.5);
    let rho_parcel = max(0.25, mix(rho_cond, rho_gas, gas_w));
    let eff_cell_v = max(dx * dx * dx, max(vel_v0.w, 1.0e-12));
    let rho_inertia = max(rho_parcel, mass / eff_cell_v);
    var dv = -(grad_p / rho_inertia) * dt;
    let dv_cap = 0.25 * dx / max(1.0e-5, dt);
    let dv_len = length(dv);
    if (dv_len > dv_cap) {
      dv = dv * (dv_cap / dv_len);
    }
    vel_v0 = vec4<f32>(vel_v0.xyz + dv, vel_v0.w);
    p_soa[cap + pi] = vel_v0;
  }

  p_soa[2u * cap + pi] = vec4<f32>(melt_f, sth.y, sth.z, t_p);
  p_soa[6u * cap + pi] = vec4<f32>(c0_vap.xyz, vap_f);
  rxn_state[pi] = vec4<f32>(rx_prog, gas_prod_f, q_cum, rx_s.w);
}
`,T=`
${x}
${n}

@group(0) @binding(0) var<uniform> gp: Gate2Params;
@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(3) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(4) var<storage, read> polytope_bank: array<f32>;
@group(0) @binding(5) var<storage, read> rxn_state: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read_write> partials: array<u32>;

fn u64_add(a: vec2<u32>, b: vec2<u32>) -> vec2<u32> {
  let lo = a.x + b.x;
  return vec2<u32>(lo, a.y + b.y + select(0u, 1u, lo < a.x));
}

fn u64_from_scaled_pos(val: f32, scale: f32) -> vec2<u32> {
  if (!(val > 0.0)) { return vec2<u32>(0u, 0u); }
  let s = min(val * scale, 1.8e19);
  let hi = u32(floor(s / 4294967296.0));
  let lo = u32(s - f32(hi) * 4294967296.0);
  return vec2<u32>(lo, hi);
}

fn lookup_polytope_base(mat_idx: u32) -> u32 {
  let bank_len = arrayLength(&polytope_bank);
  if (bank_len < 8u) { return 0xffffffffu; }
  let mat_cnt = u32(polytope_bank[0u]);
  if (mat_idx >= mat_cnt) { return 0xffffffffu; }
  let d = 4u + mat_idx * 4u;
  if (d + 3u >= bank_len) { return 0xffffffffu; }
  let poly_cnt = u32(polytope_bank[d + 2u]);
  if (poly_cnt == 0u) { return 0xffffffffu; }
  let off = u32(polytope_bank[d + 1u]);
  if (off >= bank_len) { return 0xffffffffu; }
  return off;
}

var<workgroup> sh_mass: array<vec2<u32>, 64>;
var<workgroup> sh_eth: array<vec2<u32>, 64>;
var<workgroup> sh_ekin: array<vec2<u32>, 64>;
var<workgroup> sh_cnts: array<vec4<u32>, 64>; // [active, in_domain, out_domain, reacted_or_gas]
var<workgroup> sh_ext: array<vec4<f32>, 64>;  // [t_max, max_miss_t, max_y_gas, max_vel]
var<workgroup> sh_miss_mat: array<u32, 64>;
var<workgroup> sh_rx_conv: array<u32, 64>;

@compute @workgroup_size(64)
fn sse1_audit_pass1(
  @builtin(workgroup_id) wgid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>
) {
  let tid = lid.x;
  let pi = wgid.x * 64u + tid;
  let cap = gp.counts.x;
  let n_mats = max(1u, arrayLength(&materials));

  var m_q = vec2<u32>(0u, 0u);
  var eth_q = vec2<u32>(0u, 0u);
  var ekin_q = vec2<u32>(0u, 0u);
  var cnts = vec4<u32>(0u);
  var ext = vec4<f32>(0.0);
  var miss_mat = 0xffffffffu;
  var rx_conv = 0u;

  if (pi < cap) {
    let pm = p_soa[pi];
    let mass = pm.w;
    if (mass > 0.0) {
      let vv = p_soa[cap + pi];
      let sth = p_soa[2u * cap + pi];
      let vap_f = clamp(p_soa[6u * cap + pi].w, 0.0, 1.0);
      let rx_s = rxn_state[pi];
      let mid = min(mpm_meta[pi].mat_id, n_mats - 1u);
      let mat = materials[mid];
      let t_p = max(0.0, sth.w);
      let h_tot = mass * g2_h_from_state(mat, t_p, clamp(sth.x, 0.0, 1.0), vap_f, gp.step_cfg.z);
      let ke = 0.5 * mass * dot(vv.xyz, vv.xyz);

      m_q = u64_from_scaled_pos(mass, 1048576.0);
      eth_q = u64_from_scaled_pos(h_tot, 64.0);
      ekin_q = u64_from_scaled_pos(ke, 64.0);

      let p_est = max(1.0e-3, gp.step_cfg.z);
      let poly_base = lookup_polytope_base(mid);
      var in_dom = 0u;
      var out_dom = 0u;
      if (poly_base != 0xffffffffu) {
        let res = eval_polytope_atlas_2d_at(&polytope_bank, poly_base, t_p, p_est);
        if (res.w > 0.5) {
          in_dom = 1u;
        } else {
          out_dom = 1u;
          miss_mat = mid;
          ext.y = t_p;
        }
      } else {
        out_dom = 1u;
        miss_mat = mid;
        ext.y = t_p;
      }

      let reacted_any = (rx_s.x > 0.02) || (rx_s.z > 1.0) || (rx_s.w > 0.5);
      rx_conv = select(0u, 1u, reacted_any);
      let is_gas_or_rx = select(0u, 1u, (mat.nuc2.y >= 2.5) || (vap_f > 0.2) || reacted_any);
      cnts = vec4<u32>(1u, in_dom, out_dom, is_gas_or_rx);
      ext.x = t_p;
      ext.z = select(0.0, pm.y, is_gas_or_rx != 0u);
      ext.w = length(vv.xyz);
    }
  }

  sh_mass[tid] = m_q;
  sh_eth[tid] = eth_q;
  sh_ekin[tid] = ekin_q;
  sh_cnts[tid] = cnts;
  sh_ext[tid] = ext;
  sh_miss_mat[tid] = miss_mat;
  sh_rx_conv[tid] = rx_conv;
  workgroupBarrier();

  for (var s = 32u; s > 0u; s = s >> 1u) {
    if (tid < s) {
      sh_mass[tid] = u64_add(sh_mass[tid], sh_mass[tid + s]);
      sh_eth[tid] = u64_add(sh_eth[tid], sh_eth[tid + s]);
      sh_ekin[tid] = u64_add(sh_ekin[tid], sh_ekin[tid + s]);
      sh_cnts[tid] = sh_cnts[tid] + sh_cnts[tid + s];
      sh_ext[tid] = max(sh_ext[tid], sh_ext[tid + s]);
      sh_miss_mat[tid] = min(sh_miss_mat[tid], sh_miss_mat[tid + s]);
      sh_rx_conv[tid] = sh_rx_conv[tid] + sh_rx_conv[tid + s];
    }
    workgroupBarrier();
  }

  if (tid == 0u) {
    let o = wgid.x * 16u;
    if (o + 15u < arrayLength(&partials)) {
      partials[o + 0u] = sh_mass[0u].x;
      partials[o + 1u] = sh_mass[0u].y;
      partials[o + 2u] = sh_eth[0u].x;
      partials[o + 3u] = sh_eth[0u].y;
      partials[o + 4u] = sh_ekin[0u].x;
      partials[o + 5u] = sh_ekin[0u].y;
      partials[o + 6u] = sh_cnts[0u].x;
      partials[o + 7u] = sh_cnts[0u].y;
      partials[o + 8u] = sh_cnts[0u].z;
      partials[o + 9u] = sh_cnts[0u].w;
      partials[o + 10u] = bitcast<u32>(sh_ext[0u].x);
      partials[o + 11u] = bitcast<u32>(sh_ext[0u].y);
      partials[o + 12u] = bitcast<u32>(sh_ext[0u].z);
      partials[o + 13u] = bitcast<u32>(sh_ext[0u].w);
      partials[o + 14u] = sh_miss_mat[0u];
      partials[o + 15u] = sh_rx_conv[0u];
    }
  }
}
`,E=`
${x}

@group(0) @binding(0) var<uniform> gp: Gate2Params;
@group(0) @binding(1) var<storage, read> partials: array<u32>;
@group(0) @binding(2) var<storage, read_write> audit_out: array<u32>;

fn u64_add(a: vec2<u32>, b: vec2<u32>) -> vec2<u32> {
  let lo = a.x + b.x;
  return vec2<u32>(lo, a.y + b.y + select(0u, 1u, lo < a.x));
}

var<workgroup> r_mass: array<vec2<u32>, 64>;
var<workgroup> r_eth: array<vec2<u32>, 64>;
var<workgroup> r_ekin: array<vec2<u32>, 64>;
var<workgroup> r_cnts: array<vec4<u32>, 64>;
var<workgroup> r_ext: array<vec4<f32>, 64>;
var<workgroup> r_miss: array<u32, 64>;
var<workgroup> r_rxc: array<u32, 64>;

@compute @workgroup_size(64)
fn sse1_audit_pass2(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let n_wg = (gp.counts.x + 63u) / 64u;
  var m_q = vec2<u32>(0u, 0u);
  var eth_q = vec2<u32>(0u, 0u);
  var ekin_q = vec2<u32>(0u, 0u);
  var cnts = vec4<u32>(0u);
  var ext = vec4<f32>(0.0);
  var miss_m = 0xffffffffu;
  var rxc = 0u;

  for (var w = tid; w < n_wg; w = w + 64u) {
    let o = w * 16u;
    if (o + 15u < arrayLength(&partials)) {
      m_q = u64_add(m_q, vec2<u32>(partials[o + 0u], partials[o + 1u]));
      eth_q = u64_add(eth_q, vec2<u32>(partials[o + 2u], partials[o + 3u]));
      ekin_q = u64_add(ekin_q, vec2<u32>(partials[o + 4u], partials[o + 5u]));
      cnts = cnts + vec4<u32>(partials[o + 6u], partials[o + 7u], partials[o + 8u], partials[o + 9u]);
      ext = max(ext, vec4<f32>(
        bitcast<f32>(partials[o + 10u]), bitcast<f32>(partials[o + 11u]),
        bitcast<f32>(partials[o + 12u]), bitcast<f32>(partials[o + 13u])
      ));
      miss_m = min(miss_m, partials[o + 14u]);
      rxc = rxc + partials[o + 15u];
    }
  }

  r_mass[tid] = m_q;
  r_eth[tid] = eth_q;
  r_ekin[tid] = ekin_q;
  r_cnts[tid] = cnts;
  r_ext[tid] = ext;
  r_miss[tid] = miss_m;
  r_rxc[tid] = rxc;
  workgroupBarrier();

  for (var s = 32u; s > 0u; s = s >> 1u) {
    if (tid < s) {
      r_mass[tid] = u64_add(r_mass[tid], r_mass[tid + s]);
      r_eth[tid] = u64_add(r_eth[tid], r_eth[tid + s]);
      r_ekin[tid] = u64_add(r_ekin[tid], r_ekin[tid + s]);
      r_cnts[tid] = r_cnts[tid] + r_cnts[tid + s];
      r_ext[tid] = max(r_ext[tid], r_ext[tid + s]);
      r_miss[tid] = min(r_miss[tid], r_miss[tid + s]);
      r_rxc[tid] = r_rxc[tid] + r_rxc[tid + s];
    }
    workgroupBarrier();
  }

  if (tid == 0u && arrayLength(&audit_out) >= 24u) {
    audit_out[0u] = r_mass[0u].x;
    audit_out[1u] = r_mass[0u].y;
    audit_out[2u] = r_eth[0u].x;
    audit_out[3u] = r_eth[0u].y;
    audit_out[4u] = r_ekin[0u].x;
    audit_out[5u] = r_ekin[0u].y;
    audit_out[6u] = r_cnts[0u].x;
    audit_out[7u] = r_cnts[0u].y;
    audit_out[8u] = r_cnts[0u].z;
    audit_out[9u] = r_cnts[0u].w;
    audit_out[10u] = bitcast<u32>(r_ext[0u].x);
    audit_out[11u] = bitcast<u32>(r_ext[0u].y);
    audit_out[12u] = bitcast<u32>(r_ext[0u].z);
    audit_out[13u] = bitcast<u32>(r_ext[0u].w);
    audit_out[14u] = r_miss[0u];
    audit_out[15u] = gp.counts.z;
    audit_out[16u] = r_rxc[0u];
  }
}
`,D=new WeakMap;function O(e){let t=D.get(e);if(t)return t;let n=(t,n,r)=>{let i=e.createShaderModule({code:t,label:`${r}-mod`});return e.createComputePipeline({label:r,layout:`auto`,compute:{module:i,entryPoint:n}})};return t={cellReduce:n(S,`sse1_gate2_cell_reduce`,`ulg2-sse1-gate2-cell-reduce`),cellReact:n(C,`sse1_gate2_cell_react`,`ulg2-sse1-gate2-cell-react`),partApply:n(w,`sse1_gate2_particle_apply`,`ulg2-sse1-gate2-particle-apply`),audit1:n(T,`sse1_audit_pass1`,`ulg2-sse1-polytope-audit-1`),audit2:n(E,`sse1_audit_pass2`,`ulg2-sse1-polytope-audit-2`)},D.set(e,t),t}function te(e,t=null){let n=new Uint32Array(e,0,24),r=new Float32Array(e,0,24),i=n[0]+n[1]*4294967296,a=n[2]+n[3]*4294967296,o=n[4]+n[5]*4294967296,s=n[6],c=n[7],l=n[8],u=n[9],d=r[10],f=r[11],p=r[12],m=r[13],h=n[14]===4294967295?-1:n[14],g=n[15],_=n[16];return Object.freeze({schema:`ulg2.sse1-polytope-conservation-receipt.v1`,exactMassQuantumKg:1/1048576,totalMassKg:i/1048576,totalMassExactTicks:BigInt(n[0])+(BigInt(n[1])<<32n),totalThermalEnthalpyJ:a/64,totalKineticEnergyJ:o/64,activeCount:s,inDomainCount:c,outOfDomainCount:l,polytopeEnvelopeDebt:l>0,scientificValidation:l===0&&s>0,firstMissMatIdx:h,firstMissMaterial:h>=0&&t?.materials?.[h]?t.materials[h].formula:null,maxTempK:d,maxMissTempK:f,maxGasHeightM:p,maxSpeedMS:m,gasOrReactedCount:u,reactedParticleCount:_,activeRuleCount:g})}function k(e,{cap:t,mpmGrid:n,ssDirBuf:r,activeMetaBuf:i,pSoaBuf:a,mpmMetaBuf:l,materialBuf:u,gate12Bundle:d,ambientPressurePa:f=101325,reactionRateScale:p=1,maxGasPressurePa:m=5e6,wallBoundary:h=null}={}){let g=Math.trunc(Number(n?.nx)||16),_=Math.trunc(Number(n?.ny)||16),ee=Math.trunc(Number(n?.nz)||16),v=Number(n?.dx)||.1,x=n?.domainMinM||[0,0,0],S=Math.max(1,(g-2)*(_-2)*(ee-2)),C=Math.min(S,Math.max(1,t)),w=Math.max(1,Math.ceil(t/64)),T=O(e),E=b.STORAGE|b.COPY_SRC|b.COPY_DST,D=[],k=(t,n,r)=>{let i=Math.max(16,Math.ceil(t/16)*16),a=e.createBuffer({size:i,usage:n,label:r});return D.push(a),a},A=k(144,b.UNIFORM|b.COPY_DST,`ulg2-sse1-gate2-params`),ne=k(Math.max(80,Math.min(32,Math.max(1,d.reactionCount))*80),b.STORAGE|b.COPY_DST,`ulg2-sse1-gate2-rules`);e.queue.writeBuffer(ne,0,d.reactionRulesBuffer);let re=k(Math.max(64,d.polytopeBank.data.byteLength),b.STORAGE|b.COPY_DST,`ulg2-sse1-polytope-bank`);e.queue.writeBuffer(re,0,d.polytopeBank.data);let ie=k(Math.max(1,t)*16,E,`ulg2-sse1-gate2-rxn-state`),j=k(C*5*16,E,`ulg2-sse1-gate2-cell-species`),M=k(C*8*16,E,`ulg2-sse1-gate2-cell-rxn`),ae=k(C*9*16,E,`ulg2-sse1-gate2-cell-grad-prod`),oe=k(w*16*4,E,`ulg2-sse1-polytope-audit-partials`),N=k(96,b.STORAGE|b.COPY_SRC,`ulg2-sse1-polytope-audit-out`),P=k(96,b.MAP_READ|b.COPY_DST,`ulg2-sse1-polytope-audit-read`),F=(t,n,r)=>e.createBindGroup({label:r,layout:t.getBindGroupLayout(0),entries:n.map((e,t)=>({binding:t,resource:{buffer:e}}))}),se=F(T.cellReduce,[A,r,a,l,u,ie,j,re],`bg-sse1-g2-reduce`),I=F(T.cellReact,[A,r,j,ne,M,ae,u],`bg-sse1-g2-react`),ce=F(T.partApply,[A,r,u,M,ae,a,l,ie],`bg-sse1-g2-apply`),L=F(T.audit1,[A,a,l,u,re,ie,oe],`bg-sse1-audit-1`),le=F(T.audit2,[A,oe,N],`bg-sse1-audit-2`),R=new ArrayBuffer(144),z=new Uint32Array(R),B=new Float32Array(R),ue=``,V=h||null,H=Math.max(0,Number.isFinite(Number(f))?Number(f):101325),U=293.15,de=0,fe=!1,pe=!0,me=!0,he=!0,ge=!0,_e=!0,ve=9.81,W=!1,ye=!1,G=null;function be(n,r=null,i=null){if(r!==null&&(V=r),i&&typeof i==`object`)if(i.ambientPressurePa!==void 0&&i.ambientPressurePa!==null&&Number.isFinite(Number(i.ambientPressurePa))&&Number(i.ambientPressurePa)>=0&&(H=Math.max(0,Number(i.ambientPressurePa))),i.ambientTempK!==void 0&&Number.isFinite(Number(i.ambientTempK))&&Number(i.ambientTempK)>=1.9&&(U=Number(i.ambientTempK)),i.ambientHumidity!==void 0&&Number.isFinite(Number(i.ambientHumidity))&&(de=Math.max(0,Math.min(1,Number(i.ambientHumidity)))),i.ambientAirEnabled!==void 0&&(fe=!!i.ambientAirEnabled),i.thermalEnabled!==void 0&&(pe=i.thermalEnabled!==!1),i.reactionsEnabled!==void 0&&(me=i.reactionsEnabled!==!1),i.pressureEnabled!==void 0&&(he=i.pressureEnabled!==!1),i.mechEnabled!==void 0&&(ge=i.mechEnabled!==!1),i.radiationEnabled!==void 0&&(_e=i.radiationEnabled!==!1),Array.isArray(i.gravityVec)&&i.gravityVec.length>=3){let e=Number(i.gravityVec[0])||0,t=Number(i.gravityVec[1])||0,n=Number(i.gravityVec[2])||0;ve=Math.hypot(e,t,n)}else Number.isFinite(Number(i.gravityMag))&&Number(i.gravityMag)>=0&&(ve=Number(i.gravityMag));let a=Number.isFinite(Number(n))&&Number(n)>=0?Number(n):.001,o=V,s=!!(o&&o.exchangeEnabled===!0&&pe),c=!!(d.reactionCount>0&&me),l=o?.faces||{},u=s&&Number.isFinite(Number(l.xMin))?Number(l.xMin):0,f=s&&Number.isFinite(Number(l.xMax))?Number(l.xMax):0,h=s&&Number.isFinite(Number(l.yMin))?Number(l.yMin):0,y=s&&Number.isFinite(Number(l.yMax))?Number(l.yMax):0,b=s&&Number.isFinite(Number(l.zMin))?Number(l.zMin):0,S=s&&Number.isFinite(Number(l.zMax))?Number(l.zMax):0,w=Math.max(v*1.5,Number(o?.wallLayerM)||0),T=Number.isFinite(Number(o?.wallRateScale))&&Number(o?.wallRateScale)>=0?Number(o.wallRateScale):1,E=Array.isArray(o?.boxMin)&&o.boxMin.length===3&&Array.isArray(o?.boxMax)&&o.boxMax.length===3&&Number(o.boxMax[0])>Number(o.boxMin[0])&&Number(o.boxMax[1])>Number(o.boxMin[1])&&Number(o.boxMax[2])>Number(o.boxMin[2]),D=E?o.boxMin:[0,0,0],O=E?o.boxMax:[0,0,0],te=!!c|(s?2:0)|(E?4:0)|(he?8:0)|(ge?16:0)|(_e&&pe?32:0)|(fe?64:0),k=`${a}|${te}|${H}|${U}|${de}|${ve}|${u},${f},${h},${y},${b},${S}|${w}|${T}|${D.join(`,`)}|${O.join(`,`)}`;k!==ue&&(ue=k,z[0]=g,z[1]=_,z[2]=ee,z[3]=C,z[4]=t,z[5]=d.materialCount,z[6]=d.reactionCount,z[7]=te,B[8]=a,B[9]=v,B[10]=H,B[11]=p,B[12]=x[0],B[13]=x[1],B[14]=x[2],B[15]=m,B[16]=u,B[17]=f,B[18]=h,B[19]=y,B[20]=b,B[21]=S,B[22]=w,B[23]=T,B[24]=Number(D[0])||0,B[25]=Number(D[1])||0,B[26]=Number(D[2])||0,B[27]=ve,B[28]=Number(O[0])||0,B[29]=Number(O[1])||0,B[30]=Number(O[2])||0,B[31]=1,B[32]=U,B[33]=de,B[34]=+!!fe,B[35]=0,e.queue.writeBuffer(A,0,R))}let xe=Math.max(1,Math.ceil(C/64)),Se=Math.max(1,Math.ceil(t/64));return Object.freeze({schema:y,lawNodeId:`law:sse1-gate2-reaction-and-polytope-audit:v1`,spatialAuthority:o.CANONICAL_SS_EPOCH,adapterMode:s.COUPLED_FIELD_PARTICLE,reads:Object.freeze([`ss-epoch-state`,`mls-mpm-mechanics`,`foundation-polytope-atlas`]),writes:Object.freeze([`mls-mpm-mechanics`,`sph-thermo-phase`,`polytope-validity-receipt`]),fallbackPolicy:c.FAIL_CLOSED,reactionCount:d.reactionCount,rxnStateBuf:ie,prepareSubstep(e,t=null,n=null){W||be(e,t,n)},resetState(){W||e.queue.writeBuffer(ie,0,new Float32Array(Math.max(1,t)*4))},encodeInPass(e){W||(e.setPipeline(T.cellReduce),e.setBindGroup(0,se),e.dispatchWorkgroupsIndirect(i,0),e.setPipeline(T.cellReact),e.setBindGroup(0,I),e.dispatchWorkgroups(xe),e.setPipeline(T.partApply),e.setBindGroup(0,ce),e.dispatchWorkgroups(Se))},encodeAuditInPass(e){W||(e.setPipeline(T.audit1),e.setBindGroup(0,L),e.dispatchWorkgroups(w),e.setPipeline(T.audit2),e.setBindGroup(0,le),e.dispatchWorkgroups(1))},scheduleAuditReadback(e){return W||ye||P.mapState!==`unmapped`?null:(ye=!0,e.copyBufferToBuffer(N,0,P,0,96),async()=>{try{if(W)return G;if(await P.mapAsync(b.MAP_READ,0,96),W){try{P.unmap()}catch{}return G}let e=P.getMappedRange(0,96).slice(0);return P.unmap(),G=te(e,d),G}catch{try{P.mapState===`mapped`&&P.unmap()}catch{}return G}finally{ye=!1}})},getLastAudit:()=>G,getAuditBuffer:()=>N,dispose(){if(!W){W=!0;try{P.mapState===`mapped`&&P.unmap()}catch{}for(let e of D)try{e.destroy()}catch{}D.length=0}}})}var A=`ulg2.studio-eshkol-sse1-adapter.v2`,ne=`peercompute.ulg.mls-mpm-fused-submitted-cleanup-registration.v0`,re=64,ie=8,j={COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128},M=`
struct AdapterParams {
  counts: vec4<u32>, // [particle_count, material_count, sync_mode, 0]
  cfg: vec4<f32>,    // [default_cp_j_kgk, default_radius_m, ambient_pressure_pa, 0]
};

struct UnifiedMatRow {
  mech: vec4<f32>,   // [rho0, k_bulk, mu_shear, yield_pa]
  thermo: vec4<f32>, // [t_melt_k, t_boil_k, cp_active, k_thermal]
  phase: vec4<f32>,  // [l_fus_j_kg, l_vap_j_kg, visc_pa_s, solid_flag]
  em: vec4<f32>,     // [rho_solid, rho_liq, rho_gas, cp_solid]
  nuc: vec4<f32>,    // [molar_mass, r_spec_gas, cp_liq, cp_gas]
  nuc2: vec4<f32>,   // [optical_material_id, default_phase_id, polytope_avail, surface_tension_n_m]
  pbr0: vec4<f32>,   // [albedo.xyz, metallic]
  pbr1: vec4<f32>,   // [f0.xyz, roughness]
};

struct UnifiedMpmMeta {
  mat_id: u32,
  body_id: u32,
  flags: u32,
  source_elem_idx: u32,
};

fn ad_cp_triplet(mat: UnifiedMatRow, def_cp: f32) -> vec3<f32> {
  let cp_base = select(def_cp, mat.thermo.z, mat.thermo.z > 1.0);
  let cp_s = max(120.0, select(cp_base, mat.em.w, mat.em.w > 1.0));
  let cp_l = max(120.0, select(cp_s * 1.08, mat.nuc.z, mat.nuc.z > 1.0));
  let cp_g = max(120.0, select(cp_base, mat.nuc.w, mat.nuc.w > 1.0));
  return vec3<f32>(cp_s, cp_l, cp_g);
}

fn ad_phase_bounds(mat: UnifiedMatRow, p_amb_in: f32) -> vec4<f32> {
  let tm = max(4.0, mat.thermo.x);
  let tb_1atm = max(4.0, mat.thermo.y);
  let dh_f = max(0.0, mat.phase.x);
  let dh_v = max(0.0, mat.phase.y);
  let r_spec = select(287.0, max(10.0, mat.nuc.y), mat.nuc.y > 1.0);
  let p_amb = max(1.0, p_amb_in);
  let subl_1atm = tb_1atm < tm;
  var tb_p = tb_1atm;
  let dh_cc = select(dh_v, dh_v + dh_f, subl_1atm);
  if (dh_cc > 1.0e4 && abs(p_amb - 101325.0) > 100.0) {
    let inv_tb = (1.0 / tb_1atm) - (r_spec / dh_cc) * log(clamp(p_amb / 101325.0, 1.0e-5, 1.0e4));
    tb_p = clamp(1.0 / max(inv_tb, 1.0 / max(tb_1atm * 2.8, tm + 10.0)), 4.0, max(tb_1atm * 2.8, tm + 10.0));
  }
  let is_subl = select(0.0, 1.0, tb_p <= tm + 0.5);
  let t_crit = max(max(tb_1atm, tm) * 1.65, tm + 80.0);
  let watson = pow(clamp((t_crit - tb_p) / max(t_crit - tb_1atm, 20.0), 0.0, 1.0), 0.38);
  let dh_v_base = select(dh_v * watson, dh_v, tb_p <= tb_1atm);
  let dh_v_eff = select(dh_v_base, dh_f + dh_v_base, is_subl > 0.5);
  return vec4<f32>(tm, tb_p, dh_v_eff, is_subl);
}

fn ad_h_from_state(mat: UnifiedMatRow, def_cp: f32, t_k: f32, melt_f: f32, vap_f: f32, p_amb: f32) -> f32 {
  let cps = ad_cp_triplet(mat, def_cp);
  let pb = ad_phase_bounds(mat, p_amb);
  let tm = pb.x;
  let tb = pb.y;
  let dh_f = max(0.0, mat.phase.x);
  let dh_v = pb.z;
  let mf = clamp(melt_f, 0.0, 1.0);
  let vf = clamp(vap_f, 0.0, 1.0);
  let tc = clamp(t_k, 1.9, 10000.0);
  if (pb.w > 0.5) {
    if (vf >= 1.0) { return cps.x * tb + dh_v + cps.z * max(0.0, tc - tb); }
    if (vf > 0.0) { return cps.x * tb + vf * dh_v; }
    if (mf > 0.5 && tc > tm) {
      return cps.x * tm + dh_f + cps.y * (tc - tm);
    }
    return cps.x * tc;
  }
  let h_sol = cps.x * tm;
  let h_liq0 = h_sol + dh_f;
  let h_boil0 = h_liq0 + cps.y * max(0.0, tb - tm);
  let h_boil1 = h_boil0 + dh_v;
  if (vf >= 1.0) { return h_boil1 + cps.z * max(0.0, tc - tb); }
  if (vf > 0.0) { return h_boil0 + vf * dh_v; }
  if (mf >= 1.0) { return h_liq0 + cps.y * max(0.0, tc - tm); }
  if (mf > 0.0) { return h_sol + mf * dh_f; }
  return cps.x * tc;
}

fn ad_state_from_h(mat: UnifiedMatRow, def_cp: f32, h_in: f32, p_amb: f32) -> vec3<f32> {
  let cps = ad_cp_triplet(mat, def_cp);
  let pb = ad_phase_bounds(mat, p_amb);
  let tm = pb.x;
  let tb = pb.y;
  let dh_f = max(0.0, mat.phase.x);
  let dh_v = pb.z;
  let h = max(cps.x * 1.9, h_in);
  if (pb.w > 0.5) {
    let h_sub0 = cps.x * tb;
    let h_sub1 = h_sub0 + dh_v;
    if (h <= h_sub0) {
      return vec3<f32>(clamp(h / cps.x, 1.9, 10000.0), 0.0, 0.0);
    }
    if (h <= h_sub1 && dh_v > 1.0) {
      let vf = clamp((h - h_sub0) / dh_v, 0.0, 1.0);
      return vec3<f32>(clamp(tb, 1.9, 10000.0), vf, vf);
    }
    return vec3<f32>(clamp(tb + (h - h_sub1) / cps.z, 1.9, 10000.0), 1.0, 1.0);
  }
  let h_sol = cps.x * tm;
  let h_liq0 = h_sol + dh_f;
  let h_boil0 = h_liq0 + cps.y * max(0.0, tb - tm);
  let h_boil1 = h_boil0 + dh_v;
  if (h <= h_sol) {
    return vec3<f32>(clamp(h / cps.x, 1.9, 10000.0), 0.0, 0.0);
  }
  if (h <= h_liq0 && dh_f > 1.0) {
    return vec3<f32>(clamp(tm, 1.9, 10000.0), clamp((h - h_sol) / dh_f, 0.0, 1.0), 0.0);
  }
  if (h <= h_boil0) {
    return vec3<f32>(clamp(tm + (h - h_liq0) / cps.y, 1.9, 10000.0), 1.0, 0.0);
  }
  if (h <= h_boil1 && dh_v > 1.0) {
    return vec3<f32>(clamp(tb, 1.9, 10000.0), 1.0, clamp((h - h_boil0) / dh_v, 0.0, 1.0));
  }
  return vec3<f32>(clamp(tb + (h - h_boil1) / cps.z, 1.9, 10000.0), 1.0, 1.0);
}
`,ae=`
${M}

@group(0) @binding(0) var<uniform> ap: AdapterParams;
@group(0) @binding(1) var<storage, read> src_state: array<f32>;
@group(0) @binding(2) var<storage, read> src_thermo: array<f32>;
@group(0) @binding(3) var<storage, read> src_mech: array<f32>;
@group(0) @binding(4) var<storage, read> mat_bank: array<UnifiedMatRow>;
@group(0) @binding(5) var<storage, read_write> p_soa: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read_write> unified_meta: array<UnifiedMpmMeta>;

fn resolve_mat_index(raw_mat: f32, mat_count: u32) -> u32 {
  let n = max(1u, mat_count);
  for (var k: u32 = 0u; k < n; k = k + 1u) {
    let opt_id = mat_bank[k].nuc2.x;
    if (opt_id > 0.5 && abs(raw_mat - opt_id) < 0.5) {
      return k;
    }
  }
  let u = u32(max(0.0, floor(raw_mat + 0.5)));
  if (u < n) {
    return u;
  }
  return u % n;
}

@compute @workgroup_size(64)
fn studio_pack_to_soa(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  let cap = ap.counts.x;
  if (i >= cap) { return; }
  let sb = i * 8u;
  let tb = i * 12u;
  let mb = i * 32u;

  let px = src_state[sb + 0u];
  let py = src_state[sb + 1u];
  let pz = src_state[sb + 2u];
  let mass = src_state[sb + 3u];
  let vx = src_state[sb + 4u];
  let vy = src_state[sb + 5u];
  let vz = src_state[sb + 6u];

  let n_mats = max(1u, arrayLength(&mat_bank));
  if (ap.counts.z != 0u) {
    if (!(mass > 0.0)) {
      p_soa[0u * cap + i] = vec4<f32>(px, py, pz, 0.0);
      return;
    }
    let old_pos_m = p_soa[0u * cap + i];
    if (old_pos_m.w > 0.0) {
      // Coupled solid-lane repack for an already-active particle: pick up
      // exact two-way solid-fluid contact kinematics + exact first-law thermal
      // coupling enthalpy delta dh = u_now - h_prev while preserving F/C/J/dmg/eq_pl.
      let old_vel_v0 = p_soa[1u * cap + i];
      let old_sth = p_soa[2u * cap + i];
      let old_c0 = p_soa[6u * cap + i];
      let old_m = unified_meta[i];
      let row_s = mat_bank[min(old_m.mat_id, n_mats - 1u)];
      var mf_s = clamp(old_sth.x, 0.0, 1.0);
      var vf_s = clamp(old_c0.w, 0.0, 1.0);
      var tp_s = max(1.9, old_sth.w);
      let h_prev = max(0.0, ad_h_from_state(row_s, ap.cfg.x, tp_s, mf_s, vf_s, ap.cfg.z));
      let h_now = max(0.0, src_state[sb + 7u]);
      let dh = h_now - h_prev;
      if (abs(dh) > 1.0e-3) {
        let st_s = ad_state_from_h(row_s, ap.cfg.x, h_prev + dh, ap.cfg.z);
        tp_s = st_s.x;
        mf_s = st_s.y;
        vf_s = st_s.z;
      }
      p_soa[0u * cap + i] = vec4<f32>(px, py, pz, mass);
      p_soa[1u * cap + i] = vec4<f32>(vx, vy, vz, old_vel_v0.w);
      p_soa[2u * cap + i] = vec4<f32>(mf_s, old_sth.y, old_sth.z, tp_s);
      p_soa[6u * cap + i] = vec4<f32>(old_c0.xyz, vf_s);
      return;
    }
    // Newly activated particle (e.g., melted rigid-body member released by
    // schroederSolidReleaseGpu): fall through to full cold initialization.
  }

  let raw_mat = src_thermo[tb + 0u];
  let mat_u = resolve_mat_index(raw_mat, ap.counts.y);
  let row = mat_bank[min(mat_u, n_mats - 1u)];

  let temp_k = max(1.9, src_thermo[tb + 2u]);
  let phase_id = src_thermo[tb + 1u];
  let liq_in = clamp(src_thermo[tb + 5u], 0.0, 1.0);
  let gas_in = clamp(src_thermo[tb + 6u], 0.0, 1.0);
  let is_gas_init = (gas_in > 0.5) || (phase_id >= 2.5) || (row.nuc2.y >= 2.5 && temp_k >= row.thermo.y);
  let is_liq_init = !is_gas_init && ((liq_in > 1.0e-5) || (gas_in > 1.0e-4) || (phase_id >= 1.5 && phase_id < 2.5));
  let melt_f = select(select(liq_in, select(liq_in, 1.0, liq_in <= 1.0e-5 || gas_in > 1.0e-4), is_liq_init), 1.0, is_gas_init);
  let vap_f = select(gas_in, select(gas_in, 1.0, gas_in <= 1.0e-5), is_gas_init);
  let eq_pl = 0.0;
  let dmg = 0.0;
  let vis_r = select(ap.cfg.y, src_thermo[tb + 11u], src_thermo[tb + 11u] > 1e-6);
  let rep_w = max(1.0, src_thermo[tb + 9u]);

  let j_val = select(1.0, src_mech[mb + 18u], src_mech[mb + 18u] > 1e-4);
  let v0 = select(1e-6, src_mech[mb + 19u], src_mech[mb + 19u] > 1e-12);
  let pinned_flag = select(0u, 1u, src_thermo[tb + 10u] < -0.5);

  // Studio mechanicsBuffer stores F (0..8) and C (9..17) in ROW-MAJOR order
  // (ulg-gpu-abi/src/index.js: F00,F01,F02, F10,F11,F12, F20,F21,F22), whereas
  // mpm_sse1 loads mat3x3<f32>(p_soa[3], p_soa[4], p_soa[5]) in WGSL COLUMN-MAJOR
  // order -> transpose explicitly on pack/unpack so rotations & vorticity round-trip bit-exact!
  let f_norm_sq = src_mech[mb + 0u] * src_mech[mb + 0u] + src_mech[mb + 4u] * src_mech[mb + 4u] + src_mech[mb + 8u] * src_mech[mb + 8u];
  let has_valid_f = f_norm_sq > 1.0e-6;
  p_soa[0u * cap + i] = vec4<f32>(px, py, pz, mass);
  p_soa[1u * cap + i] = vec4<f32>(vx, vy, vz, v0);
  p_soa[2u * cap + i] = vec4<f32>(melt_f, dmg, eq_pl, temp_k);
  p_soa[3u * cap + i] = vec4<f32>(select(1.0, src_mech[mb + 0u], has_valid_f), select(0.0, src_mech[mb + 3u], has_valid_f), select(0.0, src_mech[mb + 6u], has_valid_f), j_val);
  p_soa[4u * cap + i] = vec4<f32>(select(0.0, src_mech[mb + 1u], has_valid_f), select(1.0, src_mech[mb + 4u], has_valid_f), select(0.0, src_mech[mb + 7u], has_valid_f), vis_r);
  p_soa[5u * cap + i] = vec4<f32>(select(0.0, src_mech[mb + 2u], has_valid_f), select(0.0, src_mech[mb + 5u], has_valid_f), select(1.0, src_mech[mb + 8u], has_valid_f), rep_w);
  p_soa[6u * cap + i] = vec4<f32>(src_mech[mb + 9u], src_mech[mb + 12u], src_mech[mb + 15u], vap_f);
  p_soa[7u * cap + i] = vec4<f32>(src_mech[mb + 10u], src_mech[mb + 13u], src_mech[mb + 16u], 0.0);
  p_soa[8u * cap + i] = vec4<f32>(src_mech[mb + 11u], src_mech[mb + 14u], src_mech[mb + 17u], 0.0);

  var m: UnifiedMpmMeta;
  m.mat_id = mat_u;
  m.body_id = 0u;
  m.flags = pinned_flag;
  m.source_elem_idx = 0xffffffffu;
  unified_meta[i] = m;
}
`,oe=`
${M}

@group(0) @binding(0) var<uniform> ap: AdapterParams;
@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> unified_meta: array<UnifiedMpmMeta>;
@group(0) @binding(3) var<storage, read> src_mech: array<f32>;
@group(0) @binding(4) var<storage, read> mat_bank: array<UnifiedMatRow>;
@group(0) @binding(5) var<storage, read_write> dst_state: array<f32>;
@group(0) @binding(6) var<storage, read_write> dst_mech: array<f32>;

@compute @workgroup_size(64)
fn studio_unpack_state_mech(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  let cap = ap.counts.x;
  if (i >= cap) { return; }
  let sb = i * 8u;
  let mb = i * 32u;

  let pos_m = p_soa[0u * cap + i];
  let vel_v0 = p_soa[1u * cap + i];
  let sth = p_soa[2u * cap + i];
  let f0_j = p_soa[3u * cap + i];
  let f1_r = p_soa[4u * cap + i];
  let f2_p = p_soa[5u * cap + i];
  let c0_v = p_soa[6u * cap + i];
  let c1_0 = p_soa[7u * cap + i];
  let c2_0 = p_soa[8u * cap + i];

  let m = unified_meta[i];
  let mat_idx = min(m.mat_id, max(1u, arrayLength(&mat_bank)) - 1u);
  let row = mat_bank[mat_idx];
  let melt_f = clamp(sth.x, 0.0, 1.0);
  let temp_k = max(1.9, sth.w);
  let vap_f = clamp(c0_v.w, 0.0, 1.0);

  dst_state[sb + 0u] = pos_m.x;
  dst_state[sb + 1u] = pos_m.y;
  dst_state[sb + 2u] = pos_m.z;
  dst_state[sb + 3u] = pos_m.w;
  dst_state[sb + 4u] = vel_v0.x;
  dst_state[sb + 5u] = vel_v0.y;
  dst_state[sb + 6u] = vel_v0.z;
  dst_state[sb + 7u] = max(0.0, ad_h_from_state(row, ap.cfg.x, temp_k, melt_f, vap_f, ap.cfg.z));

  // Preserve Studio mechanics tail slots [20..31], then refresh live derived
  // dynamicViscosityPaS [29] and surfaceTensionNPerM [30] from temperature & phase.
  for (var k: u32 = 20u; k < 32u; k = k + 1u) {
    dst_mech[mb + k] = src_mech[mb + k];
  }
  if (pos_m.w > 0.0) {
    let pb_u = ad_phase_bounds(row, ap.cfg.z);
    let t_melt_u = pb_u.x;
    let t_boil_u = pb_u.y;
    let is_gas_u = (row.nuc2.y >= 2.5) || (vap_f > 0.5);
    let mu_ref_u = max(1.0e-5, row.phase.z);
    var mu_live = mu_ref_u;
    if (is_gas_u) {
      mu_live = mu_ref_u * pow(clamp(temp_k / max(t_boil_u, 293.15), 0.1, 20.0), 0.75);
    } else if (melt_f > 0.02) {
      let molar_u = select(0.029, max(0.001, row.nuc.x), row.nuc.x > 1.0e-4);
      let ea_r_u = clamp(0.45 * (max(1.0e3, row.phase.x) * molar_u / 8.3144626) + 2.4 * t_melt_u, 1.8 * t_melt_u, 8.5 * t_melt_u);
      let t_ref_u = select(t_melt_u * 1.04, max(t_melt_u * 1.04, 293.15), row.nuc2.y >= 1.5 && row.nuc2.y < 2.5);
      let expo_u = clamp(ea_r_u * (1.0 / max(temp_k, 0.85 * t_melt_u) - 1.0 / t_ref_u), -6.0, 10.0);
      let phi_su = clamp(1.0 - melt_f, 0.0, 1.0);
      let kd_u = min(120.0, pow(max(0.06, 1.0 - min(phi_su, 0.61) / 0.65), -2.5));
      mu_live = mu_ref_u * exp(expo_u) * kd_u;
    } else {
      mu_live = 0.0;
    }
    let sigma_ref_u = max(0.0, row.nuc2.w);
    var sigma_live = 0.0;
    if (!is_gas_u && pb_u.w < 0.5 && melt_f > 0.15 && sigma_ref_u > 1.0e-5) {
      let t_crit_u = max(t_boil_u * 1.65, t_melt_u + 100.0);
      let t_ref_su = select(t_melt_u * 1.04, max(t_melt_u * 1.04, 293.15), row.nuc2.y >= 1.5 && row.nuc2.y < 2.5);
      let f_ref_u = max(0.05, 1.0 - min(t_ref_su / t_crit_u, 0.95));
      let f_cur_u = max(0.0, 1.0 - min(temp_k / t_crit_u, 1.0));
      sigma_live = sigma_ref_u * select(0.0, pow(f_cur_u / f_ref_u, 1.22), f_cur_u > 1.0e-5) * melt_f;
    }
    dst_mech[mb + 20u] = select(0.0, 1.0, !is_gas_u && melt_f < 0.5);
    dst_mech[mb + 29u] = mu_live;
    dst_mech[mb + 30u] = sigma_live;
  }
  // Transpose WGSL column-major (f0=col0, f1=col1, f2=col2) back to Studio ROW-MAJOR ABI
  dst_mech[mb + 0u] = f0_j.x;
  dst_mech[mb + 1u] = f1_r.x;
  dst_mech[mb + 2u] = f2_p.x;
  dst_mech[mb + 3u] = f0_j.y;
  dst_mech[mb + 4u] = f1_r.y;
  dst_mech[mb + 5u] = f2_p.y;
  dst_mech[mb + 6u] = f0_j.z;
  dst_mech[mb + 7u] = f1_r.z;
  dst_mech[mb + 8u] = f2_p.z;
  dst_mech[mb + 9u] = c0_v.x;
  dst_mech[mb + 10u] = c1_0.x;
  dst_mech[mb + 11u] = c2_0.x;
  dst_mech[mb + 12u] = c0_v.y;
  dst_mech[mb + 13u] = c1_0.y;
  dst_mech[mb + 14u] = c2_0.y;
  dst_mech[mb + 15u] = c0_v.z;
  dst_mech[mb + 16u] = c1_0.z;
  dst_mech[mb + 17u] = c2_0.z;
  let is_gas_mech = (pos_m.w > 0.0) && ((row.nuc2.y >= 2.5) || (vap_f > 0.5));
  let pb_mech = ad_phase_bounds(row, ap.cfg.z);
  let r_base_mech = max(1.0e-5, f1_r.w);
  let v_ref_sphere = (4.0 / 3.0) * 3.14159265 * r_base_mech * r_base_mech * r_base_mech;
  let v0_init_mech = select(v_ref_sphere, src_mech[mb + 19u], src_mech[mb + 19u] > 1.0e-12);
  // Sub-boiling unexpanded ambient humidity (e.g. 50% RH room air displaced by a cold splash)
  // must not trigger adiabatic Wilson expansion mist from transient incompressible air-wake J wiggle.
  // Boiling steam (vel_v0.w >> v0_init_mech or temp_k >= t_boil) and cold-ceiling condensation
  // (vap_f < 1.0 -> equilibrium_condensate > 0) remain 100% active.
  let is_sub_boil_unexp = (row.nuc2.y < 2.5) && (vel_v0.w <= 1.05 * v0_init_mech) && (temp_k < pb_mech.y - 5.0);
  let v_live_mech = max(1.0e-12, vel_v0.w * select(max(f0_j.w, 0.25), 1.0, is_sub_boil_unexp));
  let j_exp_mech = clamp(v_live_mech / max(v0_init_mech, 1.0e-12), 0.25, 64.0);
  // Anchor gas expansion ratio J_exp to immutable initial rest volume v0_init_mech so
  // quiescent 50% RH ambient humidity stays J=1.0 (clear air) while boiling steam and
  // reaction-born gases expand smoothly J: 1 -> 64 with V0 * J == V_live conserved.
  dst_mech[mb + 18u] = select(f0_j.w, j_exp_mech, is_gas_mech);
  dst_mech[mb + 19u] = select(vel_v0.w, v0_init_mech, is_gas_mech);
}
`,N=`
${M}

@group(0) @binding(0) var<uniform> ap: AdapterParams;
@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> unified_meta: array<UnifiedMpmMeta>;
@group(0) @binding(3) var<storage, read> src_thermo: array<f32>;
@group(0) @binding(4) var<storage, read> mat_bank: array<UnifiedMatRow>;
@group(0) @binding(5) var<storage, read_write> dst_thermo: array<f32>;

@compute @workgroup_size(64)
fn studio_unpack_thermo(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  let cap = ap.counts.x;
  if (i >= cap) { return; }
  let tb = i * 12u;

  let pos_m = p_soa[0u * cap + i];
  if (!(pos_m.w > 0.0)) {
    for (var k: u32 = 0u; k < 12u; k = k + 1u) {
      dst_thermo[tb + k] = src_thermo[tb + k];
    }
    return;
  }
  let sth = p_soa[2u * cap + i];
  let f1_r = p_soa[4u * cap + i];
  let f2_p = p_soa[5u * cap + i];
  let c0_v = p_soa[6u * cap + i];
  let m = unified_meta[i];
  let mat_idx = min(m.mat_id, max(1u, arrayLength(&mat_bank)) - 1u);
  let row = mat_bank[mat_idx];

  let temp_k = max(1.9, sth.w);
  let pb_t = ad_phase_bounds(row, ap.cfg.z);
  let t_boil = pb_t.y;
  var melt_f = clamp(sth.x, 0.0, 1.0);
  var vap_f = clamp(c0_v.w, 0.0, 1.0);
  if (row.nuc2.y >= 2.5 && temp_k >= t_boil) {
    melt_f = 1.0;
    vap_f = 1.0;
  }

  let f_gas = clamp(vap_f, 0.0, 1.0);
  let f_liq = clamp(melt_f * (1.0 - f_gas), 0.0, 1.0);
  let f_sol = clamp(1.0 - f_liq - f_gas, 0.0, 1.0);

  // GPU_PHASE_IDS: 1 = solid, 2 = liquid, 3 = gas
  var phase_id = 1.0;
  if (f_gas >= 0.5) {
    phase_id = 3.0;
  } else if (f_liq >= 0.5) {
    phase_id = 2.0;
  }

  let rho_sol = max(10.0, select(row.mech.x, row.em.x, row.em.x > 0.0));
  let rho_liq = max(10.0, select(row.mech.x, row.em.y, row.em.y > 0.0));
  let rho_gas_ref = max(0.05, select(max(0.1, row.mech.x * 1e-3), row.em.z, row.em.z > 0.0));
  let r_spec_t = select(287.0, max(10.0, row.nuc.y), row.nuc.y > 1.0);
  let rho_gas_t = select(
    rho_gas_ref,
    clamp(ap.cfg.z / max(r_spec_t * temp_k, 1.0), 0.01, 500.0),
    ap.cfg.z > 100.0
  );
  // Amagat volume-additive mixture density: 1/rho_eff = f_sol/rho_sol + f_liq/rho_liq + f_gas/rho_gas(T, P)
  let v_spec_mix = (f_sol / rho_sol) + (f_liq / rho_liq) + (f_gas / rho_gas_t);
  let rho_eff = max(0.01, 1.0 / max(v_spec_mix, 1.0e-6));

  let opt_id = select(src_thermo[tb + 0u], row.nuc2.x, row.nuc2.x > 0.5);

  dst_thermo[tb + 0u] = opt_id;
  dst_thermo[tb + 1u] = phase_id;
  dst_thermo[tb + 2u] = temp_k;
  dst_thermo[tb + 3u] = rho_eff;
  dst_thermo[tb + 4u] = f_sol;
  dst_thermo[tb + 5u] = f_liq;
  dst_thermo[tb + 6u] = f_gas;
  dst_thermo[tb + 7u] = 0.0;
  dst_thermo[tb + 8u] = src_thermo[tb + 8u];
  dst_thermo[tb + 9u] = select(src_thermo[tb + 9u], f2_p.w, f2_p.w > 0.0);
  dst_thermo[tb + 10u] = src_thermo[tb + 10u];
  let r_base = select(f1_r.w, src_thermo[tb + 11u], src_thermo[tb + 11u] > 1e-6);
  let rho_cond_r = max(10.0, mix(rho_sol, rho_liq, melt_f));
  let r_cond = pow((3.0 * max(1.0e-12, pos_m.w)) / (4.0 * 3.14159265 * rho_cond_r), 1.0 / 3.0);
  // Conserve physical parcel radius across condensation (29 g humidity shrinks to ~1.5 cm droplet)
  // while keeping rest r_base on gas rows so render rows combine volume(r_base) * J_exp cleanly.
  var r_out = r_base;
  if (f_gas < 0.5 && r_cond < r_base * 0.85) {
    r_out = min(r_base, r_cond * 1.15);
  }
  dst_thermo[tb + 11u] = r_out;
}
`,P=Symbol.for(`ulg2.studioSse1DevicePipelinesCache.v2`),F=Symbol.for(`ulg2.studioSse1DeviceArenaCache.v2`),se=Symbol.for(`ulg2.studioSse1DefaultWgslCache.v2`),I=globalThis[P]??=new WeakMap,ce=globalThis[F]??=new WeakMap,L=globalThis[se]??=new Map;function le(e){let t=2166136261,n=String(e||``);for(let e=0;e<n.length;e+=1)t^=n.charCodeAt(e),t=Math.imul(t,16777619)>>>0;return t.toString(16).padStart(8,`0`)}async function R(n=`f32`){let r=n===`sf64`?`sf64`:`f32`;if(L.has(r))return L.get(r);let i=(async()=>{let n=r===`sf64`?new URL(``+new URL(`mpm_sse1_sf64-diOKV5lo.wgsl`,import.meta.url).href,``+import.meta.url):new URL(``+new URL(`mpm_sse1_f32-DnrZoADs.wgsl`,import.meta.url).href,``+import.meta.url);if(n.protocol===`file:`&&typeof process<`u`&&process.versions?.node)return(await t(()=>import(`./__vite-browser-external-DQGQeW9x.js`).then(t=>e(t.default,1)),[],import.meta.url)).readFile(n,`utf8`);let i=await fetch(n);if(!i.ok)throw Error(`[ulg2-studio-sse1] Failed to fetch default SSE1 WGSL (${n}): HTTP ${i.status}`);return i.text()})();L.set(r,i);try{return await i}catch(e){throw L.delete(r),e}}function z(e){let t=I.get(e);if(t)return t;let n=e.createShaderModule({label:`ulg2-studio-sse1-pack-soa-wgsl`,code:ae}),r=e.createBindGroupLayout({label:`ulg2-studio-sse1-pack-soa-bgl`,entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),i=e.createComputePipeline({label:`ulg2-studio-pack-to-soa`,layout:e.createPipelineLayout({bindGroupLayouts:[r]}),compute:{module:n,entryPoint:`studio_pack_to_soa`}}),a=e.createShaderModule({label:`ulg2-studio-sse1-unpack-sm-wgsl`,code:oe}),o=e.createBindGroupLayout({label:`ulg2-studio-sse1-unpack-sm-bgl`,entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),s=e.createComputePipeline({label:`ulg2-studio-unpack-state-mech`,layout:e.createPipelineLayout({bindGroupLayouts:[o]}),compute:{module:a,entryPoint:`studio_unpack_state_mech`}}),c=e.createShaderModule({label:`ulg2-studio-sse1-unpack-thermo-wgsl`,code:N}),l=e.createBindGroupLayout({label:`ulg2-studio-sse1-unpack-thermo-bgl`,entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]});return t={packBgl:r,packPipeline:i,unpackSmBgl:o,unpackSmPipeline:s,unpackThBgl:l,unpackThPipeline:e.createComputePipeline({label:`ulg2-studio-unpack-thermo`,layout:e.createPipelineLayout({bindGroupLayouts:[l]}),compute:{module:c,entryPoint:`studio_unpack_thermo`}})},I.set(e,t),t}function B(e){let t=ce.get(e);return t||(t={entries:new Map,allocCount:0,hitCount:0,missCount:0},ce.set(e,t),e.lost&&typeof e.lost.then==`function`&&e.lost.then(()=>{V(e)},()=>{V(e)}),t)}function ue(e){if(!(!e||e.disposed)){e.disposed=!0;try{e.gate2Op?.dispose?.()}catch{}try{e.op?.dispose?.()}catch{}try{e.unifiedMetaBuf?.destroy?.()}catch{}try{e.adapterParamsBuf?.destroy?.()}catch{}try{e.adapterParamsSyncBuf?.destroy?.()}catch{}if(e.ownMatBuf)try{e.materialBuf?.destroy?.()}catch{}}}function V(e){let t=ce.get(e);if(t){for(let e of t.entries.values())ue(e);t.entries.clear()}}function H(e){let t=e.eshkolSse1Options||{};if(t.mpmGrid)return t.mpmGrid;let n=Array.isArray(e.boxDimsM)&&e.boxDimsM.length===3?e.boxDimsM.map(e=>Math.max(.05,Number(e)||1)):[1,1,1],r=Number(t.dx??e.gridSpacingM),i=Number(e.baseGridSpacingM),a=Number(e.sphParticleState?.smoothingLengthM),o=Math.max(Number.isFinite(r)&&r>0?r:0,Number.isFinite(i)&&i>0?i:0,Number.isFinite(a)&&a>0?a*.85:0),s=Math.max(n[0],n[1],n[2]),c=o>0?Math.max(o,s/58):s/24,l=Math.max(8,Math.min(64,Math.ceil(n[0]/c)+4)),u=Math.max(8,Math.min(64,Math.ceil(n[1]/c)+4)),d=Math.max(8,Math.min(64,Math.ceil(n[2]/c)+4)),f=Number.isFinite(Number(t.domainOriginM?.[0]))?Number(t.domainOriginM[0]):0,p=Number.isFinite(Number(t.floorYM))?Number(t.floorYM):0,m=Number.isFinite(Number(t.domainOriginM?.[2]))?Number(t.domainOriginM[2]):0;return{nx:l,ny:u,nz:d,dx:c,dy:c,dz:c,domainMinM:Array.isArray(t.domainMinM)?t.domainMinM:[f-1.15*c,p-1.15*c,m-1.15*c]}}function U(e,t,n){let r=(n,r=0)=>Number.isSafeInteger(e?.[n])?e[n]:Number.isSafeInteger(t?.[n])?t[n]:r,i=r(`physicsTick`,Number(t?.step)||0),a=r(`storageGeneration`,0),o=Number.isSafeInteger(e?.positionEpoch)?e.positionEpoch:Number.isSafeInteger(t?.positionEpoch)?t.positionEpoch:r(`committedPositionEpoch`,0),s=Number.isSafeInteger(e?.committedPositionEpoch)?e.committedPositionEpoch:Number.isSafeInteger(t?.committedPositionEpoch)?t.committedPositionEpoch:o;return{physicsTick:i+n,physicsSubstep:0,storageGeneration:a+1,bufferFamilyGeneration:a+1,positionEpoch:o+1,committedPositionEpoch:s+1,topologyEpoch:r(`topologyEpoch`,0),chartEpoch:r(`chartEpoch`,0),levelEpoch:r(`levelEpoch`,0),supportEpoch:r(`supportEpoch`,0),...e?.familyId===void 0?{}:{familyId:e.familyId},...e?.laneId===void 0?{}:{laneId:e.laneId}}}function de(e,t,n){let r=e.thermalStepOptions||{},i=r.wallReservoirAuthority??e.wallReservoirAuthority??t.wallReservoirAuthority??null,a=r.wallTemperaturesK??e.wallTemperaturesK??t.wallTemperaturesK??void 0,o=r.wallModel??e.wallModel??t.wallModel??void 0,s=Array.isArray(e.boxDimsM)&&e.boxDimsM.length===3,c=i!=null||a!==void 0||o!==void 0;if(!c&&!s)return null;let l=null;if(c)try{l=u({wallReservoirAuthority:i,wallTemperaturesK:a,wallModel:o})}catch{l=null}let d=s?e.boxDimsM.map(e=>Math.max(.001,Number(e)||1)):[n.nx*n.dx,n.ny*n.dx,n.nz*n.dx],f=Number.isFinite(Number(t.domainOriginM?.[0]))?Number(t.domainOriginM[0]):0,p=Number.isFinite(Number(t.floorYM))?Number(t.floorYM):Array.isArray(t.mpmGrid?.domainMinM)?t.mpmGrid.domainMinM[1]+1.15*n.dx:0,m=Number.isFinite(Number(t.domainOriginM?.[2]))?Number(t.domainOriginM[2]):0;return{exchangeEnabled:l?.exchangeEnabled===!0,faces:l?.faces||null,boxMin:[f,p,m],boxMax:[f+d[0],p+d[1],m+d[2]],wallLayerM:Math.max(n.dx*1.5,Number(r.wallLayerM??e.sphParticleState?.smoothingLengthM)||0),wallRateScale:Number.isFinite(Number(t.wallRateScale))?Number(t.wallRateScale):1}}function fe(e,t){let n=e.physicalLawGroups||t.physicalLawGroups||null,r=e.environment||t.environment||null,i=t.enableThermal===void 0?n?.thermal===void 0?!0:!!n.thermal:!!t.enableThermal,a=t.enableViscosity===void 0?n?.viscosity===void 0?e.mechanicsMaterialTable?.viscosityEnabled===void 0?!0:!!e.mechanicsMaterialTable.viscosityEnabled:!!n.viscosity:!!t.enableViscosity,o=t.enableSurfaceTension===void 0?n?.surfaceTension===void 0?e.mechanicsMaterialTable?.surfaceTensionEnabled===void 0?!0:!!e.mechanicsMaterialTable.surfaceTensionEnabled:!!n.surfaceTension:!!t.enableSurfaceTension,s=t.enableCohesiveFracture===void 0?n?.cohesiveFracture===void 0?t.solidFractureEnabled===void 0?e.solidFractureEnabled===void 0?e.sphParticleState?.rigidBodies?.fractureEnabled===void 0?!0:!!e.sphParticleState.rigidBodies.fractureEnabled:!!e.solidFractureEnabled:!!t.solidFractureEnabled:!!n.cohesiveFracture:!!t.enableCohesiveFracture,c=t.enableGate2Reactions===void 0?n?.reactions===void 0?e.reactionTable==null||Number(e.reactionTable?.reactionCount)>0:!!n.reactions:!!t.enableGate2Reactions,l=String(r?.mode??t.environmentMode??`vacuum`).trim().toLowerCase()===`air`,u=Number.isFinite(Number(r?.temperatureK))&&Number(r.temperatureK)>=1.9?Number(r.temperatureK):Number.isFinite(Number(e.thermalStepOptions?.ambientTemperatureK))&&Number(e.thermalStepOptions.ambientTemperatureK)>=1.9?Number(e.thermalStepOptions.ambientTemperatureK):Number.isFinite(Number(t.ambientTempK))&&Number(t.ambientTempK)>=1.9?Number(t.ambientTempK):293.15,d=[t.ambientPressurePa,e.ambientPressurePa,r?.pressurePa,r?.totalPressurePa].filter(e=>e!=null&&String(e).trim()!==``).map(e=>Number(e)).find(e=>Number.isFinite(e)&&e>=0),f=t.enableEos===void 0?n?.eos!==!1&&e.internalPressureScale!==0:!!t.enableEos,p=t.enablePressure===void 0?n?.pressure!==!1&&e.internalPressureScale!==0:!!t.enablePressure,m=d==null||d===0&&!i&&!p?101325:Math.max(0,d),h=l&&m>0?Math.max(0,Math.min(20,m/(287.05*Math.max(50,u)))):0,g=Number(r?.relativeHumidity??t.ambientHumidity??(Number.isFinite(Number(r?.humidityPercent))?Number(r.humidityPercent)/100:NaN)),_=l&&Number.isFinite(g)?Math.max(0,Math.min(1,g)):0,ee=Number(r?.nucleiPerCm3??t.nucleiPerCm3),v=l&&Number.isFinite(ee)&&ee>0?Math.max(0,Math.min(2,ee/500)):l?.5:0,y=i&&t.enableRadiation!==!1&&n?.radiation!==!1,b=t.enableMechanics!==!1&&n?.mechanics!==!1;return{thermalEnabled:i,viscosityEnabled:a,surfaceTensionEnabled:o,cohesiveFractureEnabled:s,reactionsEnabled:c,eosEnabled:f,pressureEnabled:p,radiationEnabled:y,mechEnabled:b,ambientAirEnabled:l,ambientTempK:u,ambientPressurePa:m,ambientAirRhoKgM3:h,ambientHumidity:_,ambientNucleiNorm:v,ambientRadiationEnabled:+!!y,lawFlagsMask:(2147483648|!!i|(a?2:0)|(o?4:0)|(s?8:0)|(l?16:0)|(i&&f&&p?32:0)|(f?64:0)|(p?128:0)|(y?256:0)|(b?512:0))>>>0}}function pe(e,t,n){if(t.gate12Bundle&&t.gate12Bundle.materialBankFloat32)return t.gate12Bundle;let r=!!(e.mechanicsMaterialTable?.metadata?.length||e.thermalMaterialTable?.metadata?.length||Array.isArray(t.materialKeys)&&t.materialKeys.length>0),i=!!n.reactionsEnabled;return _(r?{materialKeys:t.materialKeys||null,mechanicsMaterialTable:e.mechanicsMaterialTable||null,thermalMaterialTable:e.thermalMaterialTable||null,enableReactions:i,refTempK:n.ambientTempK}:{materialKeys:[`Fe`,`H2O`],enableReactions:!1,refTempK:250})}async function me(e={}){let t=e.device||e.deviceResult?.device||null;if(!t||typeof t.createBuffer!=`function`)throw TypeError(`[ulg2-studio-sse1] Valid WebGPU GPUDevice is required`);let n=e.sphParticleUpload,o=e.mlsMpmParticleUpload;if(!n?.stateBuffer||!n?.thermoBuffer||!o?.mechanicsBuffer)throw TypeError(`[ulg2-studio-sse1] sphParticleUpload and mlsMpmParticleUpload GPU buffers are required`);let s=e.eshkolSse1Options||{},c=Math.max(1,Math.trunc(Number(e.stepCount)||1)),u=Math.max(1,Math.trunc(Number(n.particleCount??e.sphParticleState?.particleCount??Math.floor(n.stateBuffer.size/32))||1));if(n.stateBuffer.size<u*32)throw RangeError(`[ulg2-studio-sse1] stateBuffer (${n.stateBuffer.size} B) < particleCount*32 (${u*32} B)`);if(n.thermoBuffer.size<u*48)throw RangeError(`[ulg2-studio-sse1] thermoBuffer (${n.thermoBuffer.size} B) < particleCount*48 (${u*48} B)`);if(o.mechanicsBuffer.size<u*128)throw RangeError(`[ulg2-studio-sse1] mechanicsBuffer (${o.mechanicsBuffer.size} B) < particleCount*128 (${u*128} B)`);let _=s.precision===`sf64`?`sf64`:`f32`,y=s.wgslSource||(s.emitterMod&&s.eskSource?v(s.emitterMod,s.eskSource,{target:`sse1`,precision:_}):null);y||=await R(_);let b=fe(e,s),x=pe(e,s,b),S=H(e),C=de(e,s,S),w=Number.isFinite(Number(e.dt))&&Number(e.dt)>=0?Number(e.dt):1/240,T=e.readbackMode||`no-full-readback`,E=Array.isArray(e.gravityMPerS2)&&e.gravityMPerS2.length>=3?[Number.isFinite(Number(e.gravityMPerS2[0]))?Number(e.gravityMPerS2[0]):0,Number.isFinite(Number(e.gravityMPerS2[1]))?Number(e.gravityMPerS2[1]):-9.81,Number.isFinite(Number(e.gravityMPerS2[2]))?Number(e.gravityMPerS2[2]):0]:[0,Number.isFinite(Number(s.gravityY))?Number(s.gravityY):-9.81,0],D=E[1],O=Array.isArray(e.boxDimsM)&&Number(e.boxDimsM[1])>0?Number(e.boxDimsM[1]):S.ny*S.dy,te=Math.hypot(E[0],E[1],E[2]),M=Math.sqrt(te*.5*Math.max(S.dy,O)),ae=Math.min(S.dx,S.dy,S.dz),oe=w>0?.29*ae/Math.max(1e-6,w):1/0,N=(Number.isFinite(Number(s.internalSubstepsPerStep))&&Number(s.internalSubstepsPerStep)>=1?Math.max(1,Math.min(8,Math.trunc(Number(s.internalSubstepsPerStep)))):null)??(b.mechEnabled&&b.eosEnabled&&w>0&&M>1&&oe<3.5*M?Math.max(1,Math.min(8,Math.ceil(4.5*M/Math.max(1e-6,oe)))):1),P=w/N,F=Math.max(1,Math.floor(re/N)),se=b.ambientTempK,I=b.ambientPressurePa,ce=b.ambientAirRhoKgM3,L=b.ambientHumidity,V=b.ambientNucleiNorm,me=C?.exchangeEnabled===!0&&s.ambientRadiationEnabled===void 0?!1:!!b.ambientRadiationEnabled,he=b.lawFlagsMask,ge=Number.isFinite(Number(s.floorYM))?Number(s.floorYM):Array.isArray(s.mpmGrid?.domainMinM)?s.mpmGrid.domainMinM[1]:0,_e=Number.isFinite(Number(s.muFriction))?Number(s.muFriction):.35,ve=!!(s.gate12Bundle||e.mechanicsMaterialTable?.metadata?.length||Array.isArray(s.materialKeys)&&s.materialKeys.length>0),W=s.preserveThermoBuffer===!0?!1:s.updateThermoBuffer===!0||ve,ye=s.enableGate2Operator!==!1&&(W||s.readPolytopeAudit===!0||x.reactionCount>0),G=s.readPolytopeAudit===!0,be=s.persistResidentArena!==!1&&!s.retainOperator&&!s.materialBuf&&!s.materialBankFloat32&&(s.persistResidentArena===!0||W),xe=Math.max(32,n.stateBuffer.size),Se=Math.max(48,n.thermoBuffer.size),Ce=Math.max(128,o.mechanicsBuffer.size),K=null,q=null,J=null,Y=null,we=!1,Te=0,Ee=null,X=null,Z=U(n,e.sphParticleState,c),Q=n.phaseCarrierPlan??e.sphParticleState?.phaseCarrierPlan??o.phaseCarrierPlan??e.mlsMpmParticleState?.phaseCarrierPlan??null,De=!!(e.deferContinuationOwnershipTransfer===!0&&n.identityBuffer),Oe=!!(n?.dispersedMediumOptics&&h(n)),ke=e.dispersedMediumOpticsSeedRows?.rows??e.dispersedMediumOpticsSeedRows??null;try{K=t.createBuffer({label:`ulg2-studio-sse1-next-state`,size:xe,usage:j.STORAGE|j.COPY_SRC|j.COPY_DST}),J=t.createBuffer({label:`ulg2-studio-sse1-next-mechanics`,size:Ce,usage:j.STORAGE|j.COPY_SRC|j.COPY_DST}),l(K,t),l(J,t),W&&(q=t.createBuffer({label:`ulg2-studio-sse1-next-thermo`,size:Se,usage:j.STORAGE|j.COPY_SRC|j.COPY_DST}),l(q,t));let r=[String(s.laneId||n.laneId||`default`),u,`${S.nx}x${S.ny}x${S.nz}`,Number(S.dx).toFixed(6),S.domainMinM.map(e=>Number(e).toFixed(4)).join(`,`),x.fingerprint,_,ye?`g2`:`g0`,le(y)].join(`|`),i=be?B(t):null;if(i&&i.entries.has(r))Y=i.entries.get(r),i.entries.delete(r),i.entries.set(r,Y),i.hitCount+=1,we=!0;else{if(i)for(i.missCount+=1,i.allocCount+=1;i.entries.size>=ie;){let e=i.entries.keys().next().value,t=i.entries.get(e);i.entries.delete(e),ue(t)}let e=t.createBuffer({label:`ulg2-studio-sse1-unified-meta`,size:u*16,usage:j.STORAGE|j.COPY_SRC|j.COPY_DST}),n=s.materialBuf||null,a=!1,o=Math.max(1,Math.trunc(Number(s.materialCount)||x.materialCount));if(!n){let e=s.materialBankFloat32||x.materialBankFloat32;o=Math.max(1,Math.floor(e.length/32)),n=t.createBuffer({label:`ulg2-studio-sse1-materials`,size:e.byteLength,usage:j.STORAGE|j.COPY_DST}),t.queue.writeBuffer(n,0,e),a=!0}let l=t.createBuffer({label:`ulg2-studio-sse1-adapter-params`,size:32,usage:j.UNIFORM|j.COPY_DST}),d=t.createBuffer({label:`ulg2-studio-sse1-adapter-params-sync`,size:32,usage:j.UNIFORM|j.COPY_DST}),f=new ArrayBuffer(32),p=new Uint32Array(f),m=new Float32Array(f);p[0]=u,p[1]=o,p[2]=0,p[3]=0,m[4]=Number(s.defaultCpJKgK)||x.materials[0]?.cpActive||449,m[5]=Math.max(1e-4,Number(s.defaultRadiusM)||S.dx*.45),m[6]=I,m[7]=0,t.queue.writeBuffer(l,0,f),p[2]=1,t.queue.writeBuffer(d,0,f);let h={device:t,label:s.label||`studio-sse1`,mpmCapacity:u,mpmGrid:S,materialBuf:n,mpmMetaBuf:e,mpmParticlesBuf:null,gravityY:D,gravityVec:E,hasMpm:!0},g=ee(h,{mode:`sse1`,wgslSource:y,substeps:Math.min(re,c*N),precision:_,repWeight:Number(s.repWeight)||1,preloadedSoa:!0,syncAosEachStep:!1,enableSparseBrickAtlas:s.enableSparseBrickAtlas!==!1,ambientTempK:se,ambientPressurePa:I,ambientAirRhoKgM3:ce,ambientHumidity:L,ambientNucleiNorm:V,ambientRadiationEnabled:me,gravityVec:E,lawFlagsMask:he,floorYM:ge,muFriction:_e,createSurfaceExtractor:s.createSurfaceExtractor||null,createSparseBrickVolumeDescriptor:s.createSparseBrickVolumeDescriptor||null,hub:s.hub||null}),v=g.handles.rt.ulg_gpu_arena_get(g.handles.pSoaH),b=g.handles.rt.ulg_gpu_arena_get(g.handles.activeMetaH),w=g.handles.ssDir.directoryBuf;Y={disposed:!1,world:h,op:g,gate2Op:ye?k(t,{cap:u,mpmGrid:S,ssDirBuf:w,activeMetaBuf:b,pSoaBuf:v,mpmMetaBuf:e,materialBuf:n,gate12Bundle:x,ambientPressurePa:I,reactionRateScale:Number(s.reactionRateScale)||1,maxGasPressurePa:Number(s.maxGasPressurePa)||5e6,wallBoundary:C}):null,pSoaBuf:v,ssDirBuf:w,unifiedMetaBuf:e,adapterParamsBuf:l,adapterParamsSyncBuf:d,materialCount:o,defaultCpJKgK:m[4],defaultRadiusM:m[5],lastAmbientPressurePa:I,materialBuf:n,ownMatBuf:a,lastNextStateBuffer:null,lastNextThermoBuffer:null,needsSolidRepack:!1},i&&i.entries.set(r,Y)}let a=typeof e.onPostFluidChunk==`function`,d=[];if(a){let e=Math.max(1,Math.min(c,F,Math.trunc(Number(s.solidCouplingChunkSubsteps)||1))),t=1;for(let n=e;n>=1;--n)if(c%n===0){t=n;break}let n=Math.max(1,Math.trunc(c/t));for(let e=0;e<n;e+=1)d.push(t)}else if(c<=F)d.push(c);else{let e=c;for(;e>0;){let t=Math.min(F,e);d.push(t),e-=t}}let f=d.length,m=d.every(e=>e===d[0]);if(Y.lastAmbientPressurePa!==I){let e=new ArrayBuffer(32),n=new Uint32Array(e),r=new Float32Array(e);n[0]=u,n[1]=Y.materialCount,n[2]=0,n[3]=0,r[4]=Y.defaultCpJKgK,r[5]=Y.defaultRadiusM,r[6]=I,r[7]=0,t.queue.writeBuffer(Y.adapterParamsBuf,0,e),n[2]=1,t.queue.writeBuffer(Y.adapterParamsSyncBuf,0,e),Y.lastAmbientPressurePa=I}Y.world.gravityY=D,Y.world.gravityVec=E,Y.op.setParams({substeps:d[0]*N,repWeight:Number(s.repWeight)||1,ambientTempK:se,ambientPressurePa:I,ambientAirRhoKgM3:ce,ambientHumidity:L,ambientNucleiNorm:V,ambientRadiationEnabled:me,gravityVec:E,lawFlagsMask:he,floorYM:ge,muFriction:_e});let h=!we||n.stateBuffer!==Y.lastNextStateBuffer||W&&n.thermoBuffer!==Y.lastNextThermoBuffer,g=!h&&Y.needsSolidRepack===!0,v=h||g||s.forceRepackFromUpload===!0;h&&Y.gate2Op&&Y.gate2Op.resetState(),Y.gate2Op&&Y.gate2Op.prepareSubstep(P,C,{ambientPressurePa:I,ambientTempK:se,ambientHumidity:L,ambientAirEnabled:b.ambientAirEnabled,thermalEnabled:b.thermalEnabled,reactionsEnabled:b.reactionsEnabled,pressureEnabled:b.pressureEnabled,mechEnabled:b.mechEnabled,radiationEnabled:b.radiationEnabled,gravityVec:E});let{packBgl:T,packPipeline:O,unpackSmBgl:te,unpackSmPipeline:A,unpackThBgl:ne,unpackThPipeline:M}=z(t),ae=v?t.createBindGroup({label:`ulg2-studio-sse1-pack-bg`,layout:T,entries:[{binding:0,resource:{buffer:g?Y.adapterParamsSyncBuf:Y.adapterParamsBuf}},{binding:1,resource:{buffer:n.stateBuffer}},{binding:2,resource:{buffer:n.thermoBuffer}},{binding:3,resource:{buffer:o.mechanicsBuffer}},{binding:4,resource:{buffer:Y.materialBuf}},{binding:5,resource:{buffer:Y.pSoaBuf}},{binding:6,resource:{buffer:Y.unifiedMetaBuf}}]}):null,oe=a&&f>1?t.createBindGroup({label:`ulg2-studio-sse1-chunk-repack-bg`,layout:T,entries:[{binding:0,resource:{buffer:Y.adapterParamsSyncBuf}},{binding:1,resource:{buffer:K}},{binding:2,resource:{buffer:q||n.thermoBuffer}},{binding:3,resource:{buffer:J}},{binding:4,resource:{buffer:Y.materialBuf}},{binding:5,resource:{buffer:Y.pSoaBuf}},{binding:6,resource:{buffer:Y.unifiedMetaBuf}}]}):null,R=t.createBindGroup({label:`ulg2-studio-sse1-unpack-sm-bg`,layout:te,entries:[{binding:0,resource:{buffer:Y.adapterParamsBuf}},{binding:1,resource:{buffer:Y.pSoaBuf}},{binding:2,resource:{buffer:Y.unifiedMetaBuf}},{binding:3,resource:{buffer:o.mechanicsBuffer}},{binding:4,resource:{buffer:Y.materialBuf}},{binding:5,resource:{buffer:K}},{binding:6,resource:{buffer:J}}]}),H=W?t.createBindGroup({label:`ulg2-studio-sse1-unpack-th-bg`,layout:ne,entries:[{binding:0,resource:{buffer:Y.adapterParamsBuf}},{binding:1,resource:{buffer:Y.pSoaBuf}},{binding:2,resource:{buffer:Y.unifiedMetaBuf}},{binding:3,resource:{buffer:n.thermoBuffer}},{binding:4,resource:{buffer:Y.materialBuf}},{binding:5,resource:{buffer:q}}]}):null,U=Math.ceil(u/64),de=performance.now();if(m){let r=t.createCommandEncoder({label:`ulg2-studio-sse1-resident-encoder`});for(let t=0;t<f;t+=1){let i=d[t],o=t===f-1,c=t===0?ae:oe,l=o||a;Y.op.encode(r,Y.world,w*i,{readTelemetry:!1,extractSurface:o&&s.extractSurface===!0,preBurstHook:c?e=>{e.setPipeline(O),e.setBindGroup(0,c),e.dispatchWorkgroups(U)}:null,preP2gSubstepHook:Y.gate2Op?e=>{Y.gate2Op.encodeInPass(e)}:null,postBurstHook:l?e=>{o&&Y.gate2Op&&G&&Y.gate2Op.encodeAuditInPass(e),e.setPipeline(A),e.setBindGroup(0,R),e.dispatchWorkgroups(U),H&&(e.setPipeline(M),e.setBindGroup(0,H),e.dispatchWorkgroups(U))}:null}),a&&e.onPostFluidChunk({encoder:r,stepCount:i,dtSeconds:w,chunkIndex:t,totalChunks:f,skipPrepareWrite:t>0,stateBuffer:K,thermoBuffer:q||n.thermoBuffer,mechanicsBuffer:J,particleCount:u,ssDirBuf:Y.ssDirBuf,mpmGrid:S})}Y.gate2Op&&G&&(Ee=Y.gate2Op.scheduleAuditReadback(r)),!Oe&&Q?.phaseLaneCount===4&&q&&n.identityBuffer&&typeof n.identityRevision==`string`&&n.identityRevision.length>0&&e.dispersedMediumOpticalClosureTable&&ke&&(X=p({device:t,phaseCarrierPlan:Q,particleCount:u,particleLineage:{particleCount:u,topologyEpoch:Z.topologyEpoch,identityRevision:n.identityRevision,identityBuffer:n.identityBuffer},preTransferStateBuffer:n.stateBuffer,preTransferThermoBuffer:n.thermoBuffer,postTransferStateBuffer:K,postTransferThermoBuffer:q,priorOptics:null,seedOpticsRows:ke,opticalClosureTable:e.dispersedMediumOpticalClosureTable,opticalClosureGpuTable:e.dispersedMediumOpticalClosureGpuTable??null,label:`ulg2-studio-sse1-dispersed-medium-optics`}),X.encode(r)),t.queue.submit([r.finish()]),X&&X.markSubmittedWork({commandSubmissionCount:1,owningCommandSubmissionOrdinal:1,submittedStepCount:c})}else for(let r=0;r<f;r+=1){let i=d[r],o=r===f-1,l=r===0?ae:oe,m=o||a;Y.op.setParams({substeps:i*N});let h=t.createCommandEncoder({label:`ulg2-studio-sse1-chunk-${r}`});Y.op.encode(h,Y.world,w*i,{readTelemetry:!1,extractSurface:o&&s.extractSurface===!0,preBurstHook:l?e=>{e.setPipeline(O),e.setBindGroup(0,l),e.dispatchWorkgroups(U)}:null,preP2gSubstepHook:Y.gate2Op?e=>{Y.gate2Op.encodeInPass(e)}:null,postBurstHook:m?e=>{o&&Y.gate2Op&&G&&Y.gate2Op.encodeAuditInPass(e),e.setPipeline(A),e.setBindGroup(0,R),e.dispatchWorkgroups(U),H&&(e.setPipeline(M),e.setBindGroup(0,H),e.dispatchWorkgroups(U))}:null}),a&&e.onPostFluidChunk({encoder:h,stepCount:i,dtSeconds:w,chunkIndex:r,totalChunks:f,skipPrepareWrite:r>0,stateBuffer:K,thermoBuffer:q||n.thermoBuffer,mechanicsBuffer:J,particleCount:u,ssDirBuf:Y.ssDirBuf,mpmGrid:S}),o&&Y.gate2Op&&G&&(Ee=Y.gate2Op.scheduleAuditReadback(h)),o&&!Oe&&Q?.phaseLaneCount===4&&q&&n.identityBuffer&&typeof n.identityRevision==`string`&&n.identityRevision.length>0&&e.dispersedMediumOpticalClosureTable&&ke&&(X=p({device:t,phaseCarrierPlan:Q,particleCount:u,particleLineage:{particleCount:u,topologyEpoch:Z.topologyEpoch,identityRevision:n.identityRevision,identityBuffer:n.identityBuffer},preTransferStateBuffer:n.stateBuffer,preTransferThermoBuffer:n.thermoBuffer,postTransferStateBuffer:K,postTransferThermoBuffer:q,priorOptics:null,seedOpticsRows:ke,opticalClosureTable:e.dispersedMediumOpticalClosureTable,opticalClosureGpuTable:e.dispersedMediumOpticalClosureGpuTable??null,label:`ulg2-studio-sse1-dispersed-medium-optics`}),X.encode(h)),t.queue.submit([h.finish()]),o&&X&&X.markSubmittedWork({commandSubmissionCount:f,owningCommandSubmissionOrdinal:f,submittedStepCount:c})}Te=performance.now()-de,Y.lastNextStateBuffer=K,Y.lastNextThermoBuffer=q||n.thermoBuffer,Y.needsSolidRepack=a||s.hasNuclearSources===!0||e.hasNuclearSources===!0}catch(e){try{X?.cleanupConstructionFailure?.()}catch{}!we&&!be&&ue(Y);try{K?.destroy?.()}catch{}try{q?.destroy?.()}catch{}try{J?.destroy?.()}catch{}throw e}let Ae=null;typeof Ee==`function`&&(Ae=await Ee());let je=Math.ceil(S.nx/8),Me=Math.ceil(S.ny/8),Ne=Math.ceil(S.nz/8),Pe=s.retainOperator&&Y.op.handles?.rt?{brickSize:8,brickDims:[je,Me,Ne],totalBricks:je*Me*Ne,brickDirBuf:Y.op.handles.rt.ulg_gpu_arena_get(Y.op.handles.brickDirH),activeBrickRowsBuf:Y.op.handles.rt.ulg_gpu_arena_get(Y.op.handles.activeBrickRowsH),atlasBuf:Y.op.handles.rt.ulg_gpu_arena_get(Y.op.handles.atlasH),candVoxelsBuf:Y.op.handles.rt.ulg_gpu_arena_get(Y.op.handles.candVoxelsH),candIndirectBuf:Y.op.handles.rt.ulg_gpu_arena_get(Y.op.handles.candIndirectH)}:null,Fe=`self-on-submitted-work-done`,Ie=0;if(!s.retainOperator){let n=!1,r=()=>{if(!n){n=!0;try{X?.cleanupSubmittedWork?.()}catch{}be||ue(Y)}};if(typeof e.registerFusedSubmittedCleanup==`function`){let n=e.registerFusedSubmittedCleanup({schema:ne,device:t,scope:`fused-resident-sequence-temporaries`,cleanup:r});n===!0||n?.accepted===!0?(Fe=`caller-terminal-fence`,Ie=1):t.queue.onSubmittedWorkDone().then(r,r)}else (!be||X)&&t.queue.onSubmittedWorkDone().then(r,r)}let Le=(Number.isFinite(Number(n?.time))?Number(n.time):Number.isFinite(Number(e.sphParticleState?.time))?Number(e.sphParticleState.time):Number.isFinite(Number(e.sphParticleState?.simTimeS))?Number(e.sphParticleState.simTimeS):0)+w*c,$={...n,...Z,time:Le,stateBuffer:K,ownsStateBuffer:!0,thermoBuffer:q||n.thermoBuffer,ownsThermoBuffer:!!q,identityBuffer:n.identityBuffer,ownsIdentityBuffer:!1,...De?{identityOwnership:`deferred-source-to-continuation-transfer`}:{},...n.materialPropertyBankWarmInputBuffer?{ownsMaterialPropertyBankWarmInputBuffer:!1}:{},...n.materialPropertyBankParticleSizeBuffer?{ownsMaterialPropertyBankParticleSizeBuffer:!1}:{},...Q?{phaseCarrierPlan:Q}:{}};delete $.exactMassInventory,delete $.exactMassInventoryRange,delete $.exactMassBuffer,delete $.exactMassLedger,delete $.exactEnergyRows,X?(delete $.dispersedMediumOptics,delete $.ownsDispersedMediumOpticsBuffer,delete $.dispersedMediumOpticsBuffer,delete $.dispersedMediumOpticsAuthority,delete $.dispersedMediumOpticsRowCount,delete $.dispersedMediumOpticsRowStrideFloats,delete $.dispersedMediumOpticsBufferByteLength,delete $.dispersedMediumOpticsSidecar,a($),i(t,f(X.result),X.outputBuffer,{sourceSphUpload:$})):Oe?($.dispersedMediumOptics=n.dispersedMediumOptics,$.dispersedMediumOpticsAuthority=n.dispersedMediumOpticsAuthority,$.dispersedMediumOpticsBuffer=n.dispersedMediumOpticsBuffer,$.dispersedMediumOpticsRowCount=n.dispersedMediumOpticsRowCount,$.dispersedMediumOpticsRowStrideFloats=n.dispersedMediumOpticsRowStrideFloats,$.dispersedMediumOpticsBufferByteLength=n.dispersedMediumOpticsBufferByteLength,$.ownsDispersedMediumOpticsBuffer=!1,delete $.dispersedMediumOpticsSidecar,a($),De||g({sourceSphUpload:n,targetSphUpload:$})):(delete $.dispersedMediumOptics,delete $.ownsDispersedMediumOpticsBuffer,delete $.dispersedMediumOpticsBuffer,delete $.dispersedMediumOpticsAuthority,delete $.dispersedMediumOpticsRowCount,delete $.dispersedMediumOpticsRowStrideFloats,delete $.dispersedMediumOpticsBufferByteLength,delete $.dispersedMediumOpticsSidecar,a($));let Re={sphParticleUpload:$,mlsMpmParticleUpload:{...o,...Z,time:Le,mechanicsBuffer:J,ownsMechanicsBuffer:!0,...o.materialPropertyBankWarmInputBuffer?{ownsMaterialPropertyBankWarmInputBuffer:!1}:{},...o.materialPropertyBankParticleSizeBuffer?{ownsMaterialPropertyBankParticleSizeBuffer:!1}:{},...Q?{phaseCarrierPlan:Q}:{}}},ze={...e.sphParticleState||{},...Z,step:Z.physicsTick,time:Le,simTimeS:Le,particleCount:u,...Q?{phaseCarrierPlan:Q}:{}},Be={...e.mlsMpmParticleState||{},...Z,step:Z.physicsTick,time:Le,simTimeS:Le,particleCount:u,...Q?{phaseCarrierPlan:Q}:{}},Ve={schema:`peercompute.ulg.mls-mpm-fused-resident-sequence.v0`,status:`fused-resident-sequence-executed`,engineBackend:`eshkol-sse1`,adapterSchema:A,multiLawSse1:!!(W||Y.gate2Op),thermoBufferUpdated:!!q,residentArenaReused:we,gate2ReactionCount:x.reactionCount,gate12BundleFingerprint:x.fingerprint,precision:_,repWeight:Number(s.repWeight)||1,stepCount:c,internalPositionSubstepCount:c,acousticSubstepsPerStep:N,storageGenerationDelta:1,committedPositionEpochDelta:1,physicsTickDelta:c,submissionMode:`single-terminal-submission`,commandSubmissionCount:1,submissionStepCounts:[c],maxSubstepsPerSubmission:null,presentationBoundaryCount:0,presentationBoundaryCompletedCount:0,presentationBoundaryFailureCount:0,presentationQosHostQueueFenceCount:0,logicalAuthorityPublicationCount:1,intermediateAuthorityPublicationCount:0,continuationOwnershipTransferDeferred:De,submittedCleanupOwnership:Fe,submittedCleanupRegistrationCount:Ie,terminalLineageIdentity:Z},He={schema:`peercompute.ulg.mls-mpm-fused-resident-sequence-preflight.v0`,status:`fused-resident-sequence-preflight-ready`,sequenceRunnable:!0,exactTerminalLineageReady:!0,blockers:[],sidecarBlockers:[],engineBackend:`eshkol-sse1`},Ue=d({scope:`eshkol-sse1-fused-resident-steps`,mapAsyncCount:+!!G,readbackBytes:G?96:0,hostQueueFenceCount:0,finalDiagnosticMapAsyncCount:+!!G,finalDiagnosticReadbackBytes:G?96:0,complete:!0}),We={backend:`eshkol-sse1`,engineBackend:`eshkol-sse1`,stepCount:c,nextSphParticleState:ze,nextMlsMpmParticleState:Be,nextParticleUploads:Re,nextParticleBufferMode:`resident-gpu-only`,readbackMode:T,fullParticleReadbackPerformed:!1,fullParticleReadbackFree:!0,residentContinuationReady:!0,continuationAvailable:!0,...Ue,mapAsyncCount:+!!G,readbackBytes:G?96:0,hostQueueFenceCount:0,submitWallMs:Te,fusedResidentSequence:Ve,...X?{dispersedMediumOpticsProducerStep:X.result}:{},...Ae?{polytopeAuditReceipt:Ae}:{},...s.retainOperator?{eshkolSse1Operator:Y.op,sparseBrickDescriptor:Pe}:{}};return X&&De&&(m({finalStep:We,sourceSphUpload:n,targetSphUpload:$,sourceOptics:null,intermediateUploads:[],sourceFamilyTransitions:[]}),We.dispersedMediumOpticsReplacementStatus=`fresh-dispersed-medium-optics-pending-outer-acceptance`),{schema:r,backend:`eshkol-sse1`,engineBackend:`eshkol-sse1`,status:`resident-steps-executed`,stageGpuMs:null,gpuTimestampProfile:{status:`not-requested`},stepCount:c,completedStepCount:c,compactSummaryMode:e.compactSummaryMode||`none`,compactSummaryScope:e.compactSummaryScope||`full`,activeGridDispatchPlanRefreshMode:e.activeGridDispatchPlanRefreshMode||`none`,retainIntermediateSteps:!!e.retainIntermediateSteps,retainedIntermediateStepCount:0,retainedSteps:[],finalStep:We,stepSummaries:[],nextSphParticleState:ze,nextMlsMpmParticleState:Be,nextParticleUploads:Re,nextResidentProductMass:null,nextParticleBufferMode:`resident-gpu-only`,readbackMode:T,fullParticleReadbackPerformed:!1,fullParticleReadbackFree:!0,residentContinuationReady:!0,continuationAvailable:!0,...Ue,mapAsyncCount:+!!G,readbackBytes:G?96:0,hostQueueFenceCount:0,renderStateReadbackAvailable:!1,fusedResidentSequence:Ve,fusedResidentSequencePreflight:He,gpuAuthoritativeState:!0,gate12Bundle:x,...Ae?{polytopeAuditReceipt:Ae}:{},...s.retainOperator?{eshkolSse1Operator:Y.op,sparseBrickDescriptor:Pe}:{}}}export{me as a,R as i,ne as n,V as r,A as t};