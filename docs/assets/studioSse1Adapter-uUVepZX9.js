import{r as e}from"./chunk-QTnfLwEv.js";import{t}from"./preload-helper-CwQZjUKM.js";import{Ya as n,en as r}from"./src-oZ0GA3-S.js";import{i,n as a,r as o}from"./lawAdapterContract-DPCRz979.js";import{i as s}from"./sphGpuDeviceIdentity-CxQWvfZe.js";import{o as c}from"./thermalEnvironmentAuthority-D2lD7-hb.js";import{n as l}from"./sse1Gate12Bridge-BjfDCEcM.js";import{n as u,t as d}from"./canonicalMpmEngine-CT8rvk05.js";var f=`ulg2.sse1-gate2-reaction-polytope.v1`,p=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128,INDIRECT:256}),m=`
const SS_DIR_MAGIC_U32: u32 = 0x53534531u;
const SS_TILE_AUX_MAGIC_U32: u32 = 0x53535431u;
const SS_DIR_INVALID_CELL: u32 = 0xffffffffu;

struct Gate2Params {
  grid_dims: vec4<u32>,    // [nx, ny, nz, max_active]
  counts: vec4<u32>,       // [cap, material_count, rule_count, flags] (bit0=rxn, bit1=wall_exchange)
  step_cfg: vec4<f32>,     // [dt, dx, ambient_p_pa, reaction_rate_scale]
  bounds_lo: vec4<f32>,    // [xmin, ymin, zmin, max_pressure_pa]
  wall_t0: vec4<f32>,      // [T_xMin, T_xMax, T_yMin, T_yMax] (0 = adiabatic face)
  wall_t1: vec4<f32>,      // [T_zMin, T_zMax, wall_layer_m, wall_rate_scale]
  box_min: vec4<f32>,      // [box_ox, box_oy, box_oz, 0]
  box_max: vec4<f32>,      // [box_ox + bx, box_oy + by, box_oz + bz, 0]
};

struct UnifiedMatRow {
  mech: vec4<f32>,   // [rho0, k_bulk, mu_shear, yield_pa]
  thermo: vec4<f32>, // [t_melt_k, t_boil_k, cp_active, k_thermal]
  phase: vec4<f32>,  // [l_fus, l_vap, visc_pa_s, solid_flag]
  em: vec4<f32>,     // [rho_solid, rho_liq, rho_gas, cp_solid]
  nuc: vec4<f32>,    // [molar_mass, r_spec_gas, cp_liq, cp_gas]
  nuc2: vec4<f32>,   // [optical_mat_id, default_phase_id, polytope_avail, 0]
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
  ids: vec4<u32>,    // [matA, matB, prodCondIdx, prodGasIdx]
  stoich: vec4<f32>, // [stoichRatioBPerA, qRxnJKgTot, gasMassFrac, condMassFrac]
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
`,h=`
${m}

@group(0) @binding(0) var<uniform> gp: Gate2Params;
@group(0) @binding(1) var<storage, read> ss_dir: array<u32>;
@group(0) @binding(2) var<storage, read> p_soa: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(4) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(5) var<storage, read> rxn_state: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read_write> cell_species: array<vec4<f32>>;

var<workgroup> sh_info: vec4<u32>;
var<workgroup> sh_m0: array<vec4<f32>, 32>;
var<workgroup> sh_m1: array<vec4<f32>, 32>;
var<workgroup> sh_m2: array<vec4<f32>, 32>;
var<workgroup> sh_m3: array<vec4<f32>, 32>;
var<workgroup> sh_th: array<vec4<f32>, 32>; // [T_weighted, C_tot, T_max, P_gas_sum]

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

  var m0 = vec4<f32>(0.0);
  var m1 = vec4<f32>(0.0);
  var m2 = vec4<f32>(0.0);
  var m3 = vec4<f32>(0.0);
  var e_sum = 0.0;
  var c_sum = 0.0;
  var t_max = 0.0;
  var p_gas_sum = 0.0;

  for (var base = 0u; base < cnt; base = base + 32u) {
    let idx = base + tid;
    if (idx < cnt) {
      let pi = ss_dir[mem_base + start + idx];
      if (pi < cap) {
        let pos_m = p_soa[pi];
        let mass = pos_m.w;
        if (mass > 0.0) {
          let sth = p_soa[2u * cap + pi];
          let vap_f = clamp(p_soa[6u * cap + pi].w, 0.0, 1.0);
          let rx_s = rxn_state[pi];
          let rx_prog = clamp(rx_s.x, 0.0, 1.0);
          let gas_prod_f = clamp(rx_s.y, 0.0, 1.0);
          let t_p = clamp(sth.w, 4.0, 10000.0);
          let mid = min(mpm_meta[pi].mat_id, n_mats - 1u);
          let mat = materials[mid];
          let cp_p = max(120.0, mat.thermo.z);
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

          // Real ideal-gas partial pressure P_gas = (m_gas / V_cell) * R_spec * T
          let is_gas_mat = (mat.nuc2.y >= 2.5) || (t_p >= mat.thermo.y);
          let g_frac = select(max(vap_f, gas_prod_f), 1.0, is_gas_mat);
          if (g_frac > 0.01) {
            let r_spec = max(20.0, mat.nuc.y);
            p_gas_sum += (mass * g_frac / cell_vol) * r_spec * t_p;
          }
        }
      }
    }
  }

  sh_m0[tid] = m0;
  sh_m1[tid] = m1;
  sh_m2[tid] = m2;
  sh_m3[tid] = m3;
  sh_th[tid] = vec4<f32>(e_sum, c_sum, t_max, p_gas_sum);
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
      let m_tot = (sm0.x + sm0.y + sm0.z + sm0.w) + (sm1.x + sm1.y + sm1.z + sm1.w)
                + (sm2.x + sm2.y + sm2.z + sm2.w) + (sm3.x + sm3.y + sm3.z + sm3.w);
      let t_cell = select(293.15, clamp(th0.x / max(th0.y, 1.0e-6), 4.0, 10000.0), th0.y > 1.0e-6);
      let p_cap = max(1.0e5, gp.bounds_lo.w);
      let p_gas = clamp(th0.w, 0.0, p_cap);
      cell_species[out_b + 0u] = sm0;
      cell_species[out_b + 1u] = sm1;
      cell_species[out_b + 2u] = sm2;
      cell_species[out_b + 3u] = sm3;
      cell_species[out_b + 4u] = vec4<f32>(t_cell, th0.z, m_tot, p_gas);
    }
  }
}
`,g=`
${m}

@group(0) @binding(0) var<uniform> gp: Gate2Params;
@group(0) @binding(1) var<storage, read> ss_dir: array<u32>;
@group(0) @binding(2) var<storage, read> cell_species: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> rules: array<Gate2Rule>;
@group(0) @binding(4) var<storage, read_write> cell_rxn: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read_write> cell_grad_prod: array<vec4<f32>>;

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
  if (aid * 5u + 4u >= arrayLength(&cell_grad_prod)) { return; }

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
  var prod_pack = array<u32, 16>(
    0x0000ffffu, 0x0000ffffu, 0x0000ffffu, 0x0000ffffu,
    0x0000ffffu, 0x0000ffffu, 0x0000ffffu, 0x0000ffffu,
    0x0000ffffu, 0x0000ffffu, 0x0000ffffu, 0x0000ffffu,
    0x0000ffffu, 0x0000ffffu, 0x0000ffffu, 0x0000ffffu
  );

  let n_rules = min(gp.counts.z, arrayLength(&rules));
  let dt = gp.step_cfg.x;
  let rate_scale = max(0.0, gp.step_cfg.w);

  if (n_rules > 0u && rate_scale > 0.0 && (gp.counts.w & 1u) != 0u) {
    for (var r = 0u; r < n_rules; r = r + 1u) {
      let rule = rules[r];
      let mat_a = rule.ids.x;
      let mat_b = rule.ids.y;
      if (mat_a >= 16u || mat_b >= 16u) { continue; }
      let ratio_ba = max(1.0e-5, rule.stoich.x);
      let q_tot = max(0.0, rule.stoich.y);
      let gas_f = clamp(rule.stoich.z, 0.0, 1.0);
      let ea_r = rule.kin.x;
      let pre_exp = rule.kin.y * rate_scale;

      let p_cond_byte = select(255u, rule.ids.z & 255u, rule.ids.z < 16u);
      let p_gas_byte = select(255u, rule.ids.w & 255u, rule.ids.w < 16u);
      let gas_u16 = u32(clamp(gas_f * 65535.0, 0.0, 65535.0));
      let p_code = p_cond_byte | (p_gas_byte << 8u) | (gas_u16 << 16u);

      let ma_c = get_sp_mass(m0_c, m1_c, m2_c, m3_c, mat_a);
      let mb_c = get_sp_mass(m0_c, m1_c, m2_c, m3_c, mat_b);

      // 1. Intra-cell contact reaction (exact stoichiometric limiting-reactant kinetics,
      //    invariant to gas-vs-solid density ratios so Cs+F2 / Na+Cl2 never double-penalize low gas density!)
      var dm_a_self = 0.0;
      var dm_b_self = 0.0;
      if (ma_c > 1.0e-9 && mb_c > 1.0e-9) {
        let t_rxn = clamp(0.5 * (t_c + max(t_c, th_c.y)), 50.0, 8000.0);
        let k_arr = g2_arrhenius(t_rxn, pre_exp, ea_r);
        let dm_a_lim = min(ma_c, mb_c / ratio_ba);
        dm_a_self = clamp(dm_a_lim * k_arr * dt, 0.0, 0.35 * dm_a_lim);
        dm_b_self = dm_a_self * ratio_ba;
        if (dm_a_self > 1.0e-9 * ma_c || dm_b_self > 1.0e-9 * mb_c) {
          dm_dep[mat_a] += dm_a_self;
          dm_dep[mat_b] += dm_b_self;
          dq_sum[mat_a] += dm_a_self * q_tot;
          dq_sum[mat_b] += dm_b_self * q_tot;
          prod_pack[mat_a] = p_code;
          prod_pack[mat_b] = p_code;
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
        let k_f = g2_arrhenius(t_face, pre_exp, ea_r);

        var dm_a_n_self = 0.0;
        var dm_b_n_self = 0.0;
        if (ma_n > 1.0e-9 && mb_n > 1.0e-9) {
          let t_rn = clamp(0.5 * (th_n.x + max(th_n.x, th_n.y)), 50.0, 8000.0);
          let k_n = g2_arrhenius(t_rn, pre_exp, ea_r);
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
            prod_pack[mat_a] = p_code;
          }
        }
        if (mb_rem_c > 1.0e-9 && ma_rem_n > 1.0e-9) {
          let lim_a = min(ma_rem_n, mb_rem_c / ratio_ba);
          let dm_a_f = clamp(lim_a * k_f * dt, 0.0, 0.08333333 * lim_a);
          let dm_b_f = dm_a_f * ratio_ba;
          if (dm_b_f > 1.0e-9 * mb_c || dm_a_f > 1.0e-9 * ma_rem_n) {
            dm_dep[mat_b] += dm_b_f;
            dq_sum[mat_b] += dm_b_f * q_tot;
            prod_pack[mat_b] = p_code;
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

  cell_grad_prod[aid * 5u + 0u] = vec4<f32>(grad_p, p_gas_c);
  cell_grad_prod[aid * 5u + 1u] = vec4<f32>(
    bitcast<f32>(prod_pack[0]), bitcast<f32>(prod_pack[1]),
    bitcast<f32>(prod_pack[2]), bitcast<f32>(prod_pack[3])
  );
  cell_grad_prod[aid * 5u + 2u] = vec4<f32>(
    bitcast<f32>(prod_pack[4]), bitcast<f32>(prod_pack[5]),
    bitcast<f32>(prod_pack[6]), bitcast<f32>(prod_pack[7])
  );
  cell_grad_prod[aid * 5u + 3u] = vec4<f32>(
    bitcast<f32>(prod_pack[8]), bitcast<f32>(prod_pack[9]),
    bitcast<f32>(prod_pack[10]), bitcast<f32>(prod_pack[11])
  );
  cell_grad_prod[aid * 5u + 4u] = vec4<f32>(
    bitcast<f32>(prod_pack[12]), bitcast<f32>(prod_pack[13]),
    bitcast<f32>(prod_pack[14]), bitcast<f32>(prod_pack[15])
  );
}
`,_=`
${m}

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

  let lut_off = ss_dir[aux + 1u];
  let tdims = vec3<i32>(i32(ss_dir[aux + 2u]), i32(ss_dir[aux + 3u]), i32(ss_dir[aux + 4u]));
  let tmin = vec3<i32>(bitcast<i32>(ss_dir[aux + 5u]), bitcast<i32>(ss_dir[aux + 6u]), bitcast<i32>(ss_dir[aux + 7u]));

  let dx = max(1.0e-4, gp.step_cfg.y);
  let inv_dx = 1.0 / dx;
  let nx = gp.grid_dims.x;
  let ny = gp.grid_dims.y;
  let nz = gp.grid_dims.z;
  let gx = clamp((pos_m.x - gp.bounds_lo.x) * inv_dx, 1.1, f32(nx) - 2.1);
  let gy = clamp((pos_m.y - gp.bounds_lo.y) * inv_dx, 1.1, f32(ny) - 2.1);
  let gz = clamp((pos_m.z - gp.bounds_lo.z) * inv_dx, 1.1, f32(nz) - 2.1);
  let bx = clamp(i32(floor(gx - 0.5)), 0, i32(nx) - 3);
  let by = clamp(i32(floor(gy - 0.5)), 0, i32(ny) - 3);
  let bz = clamp(i32(floor(gz - 0.5)), 0, i32(nz) - 3);
  let aid = ss_dir_lookup_o1(&ss_dir, vec3<i32>(bx, by, bz), dir_len, tmin, tdims, lut_off);
  if (aid == SS_DIR_INVALID_CELL || aid * 8u + 7u >= arrayLength(&cell_rxn) || aid * 5u + 4u >= arrayLength(&cell_grad_prod)) {
    return;
  }

  let n_mats = max(1u, arrayLength(&materials));
  var mt = mpm_meta[pi];
  var mid = min(mt.mat_id, n_mats - 1u);
  var mat = materials[mid];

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

  // 1. Apply exact mass-conserving Gate 2 reaction extent & exothermic enthalpy deposit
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

    if (f_dep > 1.0e-7 && q_spec > 0.0) {
      let rem = max(0.0, 1.0 - rx_prog);
      let d_prog = min(rem, rem * f_dep);
      // Cell reduced m_active = sum(m_i * rem_i), so exact per-particle
      // enthalpy deposit is (m_i * rem_i * q_spec) / m_i = rem_i * q_spec.
      let q_part = rem * q_spec;
      rx_prog = clamp(rx_prog + d_prog, 0.0, 1.0);
      q_cum = q_cum + q_part;

      let p_w0 = cell_grad_prod[aid * 5u + 1u];
      let p_w1 = cell_grad_prod[aid * 5u + 2u];
      let p_w2 = cell_grad_prod[aid * 5u + 3u];
      let p_w3 = cell_grad_prod[aid * 5u + 4u];
      var p_code = 0x0000ffffu;
      if (mid == 0u) { p_code = bitcast<u32>(p_w0.x); }
      else if (mid == 1u) { p_code = bitcast<u32>(p_w0.y); }
      else if (mid == 2u) { p_code = bitcast<u32>(p_w0.z); }
      else if (mid == 3u) { p_code = bitcast<u32>(p_w0.w); }
      else if (mid == 4u) { p_code = bitcast<u32>(p_w1.x); }
      else if (mid == 5u) { p_code = bitcast<u32>(p_w1.y); }
      else if (mid == 6u) { p_code = bitcast<u32>(p_w1.z); }
      else if (mid == 7u) { p_code = bitcast<u32>(p_w1.w); }
      else if (mid == 8u) { p_code = bitcast<u32>(p_w2.x); }
      else if (mid == 9u) { p_code = bitcast<u32>(p_w2.y); }
      else if (mid == 10u) { p_code = bitcast<u32>(p_w2.z); }
      else if (mid == 11u) { p_code = bitcast<u32>(p_w2.w); }
      else if (mid == 12u) { p_code = bitcast<u32>(p_w3.x); }
      else if (mid == 13u) { p_code = bitcast<u32>(p_w3.y); }
      else if (mid == 14u) { p_code = bitcast<u32>(p_w3.z); }
      else if (mid == 15u) { p_code = bitcast<u32>(p_w3.w); }

      let prod_cond = p_code & 255u;
      let prod_gas = (p_code >> 8u) & 255u;
      let gas_f = f32((p_code >> 16u) & 65535u) / 65535.0;
      gas_prod_f = clamp(gas_prod_f + d_prog * gas_f, 0.0, 1.0);

      let cp_m = max(120.0, mat.thermo.z);
      let tm = max(4.0, mat.thermo.x);
      let tb = max(tm + 4.0, mat.thermo.y);
      let dh_f = max(0.0, mat.phase.x);
      let dh_v = max(0.0, mat.phase.y);
      let h_cur = cp_m * t_p + melt_f * dh_f + vap_f * dh_v + q_part;
      let h_sol = cp_m * tm;
      let h_liq_lo = h_sol + dh_f;
      let h_boil_lo = h_liq_lo + cp_m * (tb - tm);
      let h_boil_hi = h_boil_lo + dh_v;
      if (h_cur <= h_sol) {
        t_p = h_cur / cp_m; melt_f = 0.0; vap_f = 0.0;
      } else if (h_cur <= h_liq_lo && dh_f > 1.0) {
        t_p = tm; melt_f = clamp((h_cur - h_sol) / dh_f, 0.0, 1.0); vap_f = 0.0;
      } else if (h_cur <= h_boil_lo) {
        t_p = tm + (h_cur - h_liq_lo) / cp_m; melt_f = 1.0; vap_f = 0.0;
      } else if (h_cur <= h_boil_hi && dh_v > 1.0) {
        t_p = tb; melt_f = 1.0; vap_f = clamp((h_cur - h_boil_lo) / dh_v, 0.0, 1.0);
      } else {
        t_p = tb + (h_cur - h_boil_hi) / cp_m; melt_f = 1.0; vap_f = 1.0;
      }
      t_p = clamp(t_p, 4.0, 6500.0);

      // Stoichiometric material transition into Gate 2 product once particle converts past 50%
      if (rx_prog >= 0.5) {
        let pick_gas = (prod_gas < n_mats) && (gas_f >= 0.5 || ((gas_f > 0.005) && (f32((pi * 2654435761u) & 65535u) / 65535.0) < gas_f));
        var converted = false;
        if (pick_gas) {
          mt.mat_id = prod_gas;
          mid = prod_gas;
          mat = materials[mid];
          rx_prog = 0.0;
          gas_prod_f = 1.0;
          melt_f = 1.0;
          vap_f = 1.0;
          rx_s.w = rx_s.w + 1.0;
          converted = true;
        } else if (prod_cond < n_mats) {
          mt.mat_id = prod_cond;
          mid = prod_cond;
          mat = materials[mid];
          rx_prog = 0.0;
          melt_f = select(0.0, 1.0, t_p >= mat.thermo.x);
          vap_f = select(0.0, 1.0, t_p >= mat.thermo.y);
          rx_s.w = rx_s.w + 1.0;
          converted = true;
        }
        if (converted) {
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
        }
        mpm_meta[pi] = mt;
      }
    }
  }

  // 1b. Exact 6-Face Reflective Container Wall Containment (keeps rising steam, gas,
  //     and splashes strictly inside the physical [box_min, box_max] container walls
  //     when a container box is declared, while staying dormant for open-box tests).
  var pos_w = pos_m.xyz;
  if ((gp.counts.w & 4u) != 0u && gp.box_max.x > gp.box_min.x && gp.box_max.y > gp.box_min.y && gp.box_max.z > gp.box_min.z) {
    let pad_w = clamp(0.15 * dx, 0.002, 0.04);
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

  // 2. Explicit 6-Face Thermal Wall Boundary Condition (Rayleigh-Benard unstable BL
  //    + Kutateladze-Zuber nucleate pool boiling + Nusselt film condensation).
  //    Strictly gated by wallReservoirAuthority.exchangeEnabled (gp.counts.w & 2u).
  if ((gp.counts.w & 2u) != 0u) {
    let dt_w = gp.step_cfg.x;
    let wall_layer = max(dx * 1.5, gp.wall_t1.z);
    let wall_scale = max(0.0, gp.wall_t1.w);
    let cp_w = max(120.0, mat.thermo.z);
    let tm_w = max(4.0, mat.thermo.x);
    let tb_w = max(tm_w + 4.0, mat.thermo.y);
    let dh_f_w = max(0.0, mat.phase.x);
    let dh_v_w = max(0.0, mat.phase.y);
    let k_th_w = max(0.02, mat.thermo.w);
    let is_gas_w = (mat.nuc2.y >= 2.5) || (vap_f >= 0.5);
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
    for (var wf = 0u; wf < 6u; wf = wf + 1u) {
      let tw = w_temps[wf];
      let d_face = max(0.0, gaps[wf]);
      if (!(tw > 1.0) || d_face >= wall_layer) { continue; }
      let d_t = tw - t_p;
      if (abs(d_t) < 1.0e-3) { continue; }
      var path_m = max(d_face, 0.5 * edge_m);
      let is_fluid = (melt_f >= 0.5) || is_gas_w;
      let unstable_rb = is_fluid && ((wf == 2u && tw > t_p) || (wf == 3u && tw < t_p));
      if (unstable_rb) {
        let alpha_th = k_th_w / max(rho_w * cp_w, 1.0e-4);
        let beta_th = select(4.0e-4, 1.0 / max(t_p, 50.0), is_gas_w);
        let ra_1 = 9.81 * beta_th * abs(d_t) / max(4.0 * alpha_th * alpha_th, 1.0e-18);
        let rb_bl = 1.0 / max(0.15 * pow(max(ra_1, 1.0), 1.0 / 3.0), 1.0e-6);
        path_m = min(path_m, max(rb_bl, 1.0e-4));
      }
      var g_cond = k_th_w * edge_m * edge_m / path_m;
      // Kutateladze-Zuber (1959) nucleate pool boiling on a superheated floor
      if (wf == 2u && mat.nuc2.y < 2.5 && melt_f >= 0.5 && vap_f < 0.99 && tw > tb_w && dh_v_w > 1.0e4) {
        let rho_l = max(100.0, select(mat.mech.x, mat.em.y, mat.em.y > 0.0));
        let rho_v = max(0.05, select(6.0e-4 * rho_l, mat.em.z, mat.em.z > 0.0));
        let q_chf = 0.131 * dh_v_w * sqrt(rho_v) * pow(max(0.06 * 9.81 * max(rho_l - rho_v, 1.0), 1.0), 0.25);
        let sh_r = clamp((tw - tb_w) / max(0.08 * tb_w, 10.0), 0.0, 1.0);
        let q_boil = 0.15 * q_chf * sh_r * sh_r * sh_r;
        let h_boil = q_boil / max(tw - t_p, 1.0);
        g_cond = max(g_cond, h_boil * edge_m * edge_m);
      }
      // Nusselt (1916) film condensation on a chilled ceiling
      if (wf == 3u && mat.nuc2.y < 2.5 && vap_f > 0.01 && tw < tb_w && dh_v_w > 1.0e4) {
        let rho_l = max(100.0, select(mat.mech.x, mat.em.y, mat.em.y > 0.0));
        let rho_v = max(0.05, select(6.0e-4 * rho_l, mat.em.z, mat.em.z > 0.0));
        let q_chf_c = 0.131 * dh_v_w * sqrt(rho_v) * pow(max(0.06 * 9.81 * max(rho_l - rho_v, 1.0), 1.0), 0.25);
        let sub_r = clamp((tb_w - tw) / max(0.25 * tb_w, 20.0), 0.0, 1.0);
        let h_cond_film = (0.15 * q_chf_c * sub_r * sub_r) / max(t_p - tw, 1.0);
        g_cond = max(g_cond, h_cond_film * edge_m * edge_m);
      }
      let prox = clamp(1.0 - d_face / wall_layer, 0.05, 1.0);
      let dq_face = (g_cond * wall_scale * prox * d_t * dt_w) / max(mass, 1.0e-9);
      let h_cur_w = cp_w * t_p + melt_f * dh_f_w + vap_f * dh_v_w;
      let h_eq_w = cp_w * tw + select(0.0, dh_f_w, tw >= tm_w) + select(0.0, dh_v_w, tw >= tb_w);
      let max_step = 0.5 * abs(h_eq_w - h_cur_w);
      dq_wall_spec = dq_wall_spec + clamp(dq_face, -max_step, max_step);
    }
    if (abs(dq_wall_spec) > 1.0e-3) {
      let h_w = max(cp_w * 4.0, cp_w * t_p + melt_f * dh_f_w + vap_f * dh_v_w + dq_wall_spec);
      let h_sol_w = cp_w * tm_w;
      let h_liq_lo_w = h_sol_w + dh_f_w;
      let h_boil_lo_w = h_liq_lo_w + cp_w * (tb_w - tm_w);
      let h_boil_hi_w = h_boil_lo_w + dh_v_w;
      if (h_w <= h_sol_w) {
        t_p = h_w / cp_w; melt_f = 0.0; vap_f = 0.0;
      } else if (h_w <= h_liq_lo_w && dh_f_w > 1.0) {
        t_p = tm_w; melt_f = clamp((h_w - h_sol_w) / dh_f_w, 0.0, 1.0); vap_f = 0.0;
      } else if (h_w <= h_boil_lo_w) {
        t_p = tm_w + (h_w - h_liq_lo_w) / cp_w; melt_f = 1.0; vap_f = 0.0;
      } else if (h_w <= h_boil_hi_w && dh_v_w > 1.0) {
        t_p = tb_w; melt_f = 1.0; vap_f = clamp((h_w - h_boil_lo_w) / dh_v_w, 0.0, 1.0);
      } else {
        t_p = tb_w + (h_w - h_boil_hi_w) / cp_w; melt_f = 1.0; vap_f = 1.0;
      }
      t_p = clamp(t_p, 4.0, 6500.0);
    }
  }

  // 2b. Cryogenic & multi-phase consistency (fixes mpm_sse1_f32's 250 K clamp for F2, H2, N2)
  let tm_true = max(4.0, mat.thermo.x);
  let tb_true = max(tm_true + 4.0, mat.thermo.y);
  if (tm_true < 250.0) {
    if (t_p >= tb_true) {
      melt_f = 1.0;
      vap_f = 1.0;
    } else if (t_p >= tm_true) {
      melt_f = 1.0;
    }
  }

  // 3. Emergent continuum ideal-gas pressure-gradient acceleration a = -(1/rho_parcel) * grad(P_gas)
  //    Strictly derived from P_gas = (m_gas / V) * R_spec * T across SST1 faces; ZERO empirical buoyancy!
  //    Uses the parcel's true phase-weighted inertia rho_parcel = (1 - g_w)*rho_cond + g_w*rho_gas
  //    so light gas/steam plumes expand vigorously while heavy condensed solids/liquids obey Newton's 2nd law.
  let is_gas_like = (mat.nuc2.y >= 2.5) || (vap_f > 0.1) || (gas_prod_f > 0.01);
  if (is_gas_like) {
    let gp_v = cell_grad_prod[aid * 5u + 0u];
    let grad_p = gp_v.xyz;
    let dt = gp.step_cfg.x;
    let rho_gas = max(0.25, select(mat.em.z, mat.mech.x, mat.em.z <= 0.0));
    let rho_cond = max(rho_gas, select(mat.mech.x, mat.em.x, mat.em.x > 0.0));
    let gas_w = select(clamp(max(vap_f, gas_prod_f), 0.0, 1.0), 1.0, mat.nuc2.y >= 2.5);
    let rho_parcel = max(0.25, mix(rho_cond, rho_gas, gas_w));
    var dv = -(grad_p / rho_parcel) * dt;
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
`,v=`
${m}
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
      let cp_m = max(120.0, mat.thermo.z);
      let h_tot = mass * (cp_m * t_p + clamp(sth.x, 0.0, 1.0) * max(0.0, mat.phase.x) + vap_f * max(0.0, mat.phase.y));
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
`,y=`
${m}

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
`,b=new WeakMap;function x(e){let t=b.get(e);if(t)return t;let n=(t,n,r)=>{let i=e.createShaderModule({code:t,label:`${r}-mod`});return e.createComputePipeline({label:r,layout:`auto`,compute:{module:i,entryPoint:n}})};return t={cellReduce:n(h,`sse1_gate2_cell_reduce`,`ulg2-sse1-gate2-cell-reduce`),cellReact:n(g,`sse1_gate2_cell_react`,`ulg2-sse1-gate2-cell-react`),partApply:n(_,`sse1_gate2_particle_apply`,`ulg2-sse1-gate2-particle-apply`),audit1:n(v,`sse1_audit_pass1`,`ulg2-sse1-polytope-audit-1`),audit2:n(y,`sse1_audit_pass2`,`ulg2-sse1-polytope-audit-2`)},b.set(e,t),t}function S(e,t=null){let n=new Uint32Array(e,0,24),r=new Float32Array(e,0,24),i=n[0]+n[1]*4294967296,a=n[2]+n[3]*4294967296,o=n[4]+n[5]*4294967296,s=n[6],c=n[7],l=n[8],u=n[9],d=r[10],f=r[11],p=r[12],m=r[13],h=n[14]===4294967295?-1:n[14],g=n[15],_=n[16];return Object.freeze({schema:`ulg2.sse1-polytope-conservation-receipt.v1`,exactMassQuantumKg:1/1048576,totalMassKg:i/1048576,totalMassExactTicks:BigInt(n[0])+(BigInt(n[1])<<32n),totalThermalEnthalpyJ:a/64,totalKineticEnergyJ:o/64,activeCount:s,inDomainCount:c,outOfDomainCount:l,polytopeEnvelopeDebt:l>0,scientificValidation:l===0&&s>0,firstMissMatIdx:h,firstMissMaterial:h>=0&&t?.materials?.[h]?t.materials[h].formula:null,maxTempK:d,maxMissTempK:f,maxGasHeightM:p,maxSpeedMS:m,gasOrReactedCount:u,reactedParticleCount:_,activeRuleCount:g})}function ee(e,{cap:t,mpmGrid:n,ssDirBuf:r,activeMetaBuf:s,pSoaBuf:c,mpmMetaBuf:l,materialBuf:u,gate12Bundle:d,ambientPressurePa:m=101325,reactionRateScale:h=1,maxGasPressurePa:g=35e4,wallBoundary:_=null}={}){let v=Math.trunc(Number(n?.nx)||16),y=Math.trunc(Number(n?.ny)||16),b=Math.trunc(Number(n?.nz)||16),ee=Number(n?.dx)||.1,C=n?.domainMinM||[0,0,0],w=Math.max(1,(v-2)*(y-2)*(b-2)),T=Math.min(w,Math.max(1,t)),E=Math.max(1,Math.ceil(t/64)),D=x(e),O=p.STORAGE|p.COPY_SRC|p.COPY_DST,k=[],A=(t,n,r)=>{let i=Math.max(16,Math.ceil(t/16)*16),a=e.createBuffer({size:i,usage:n,label:r});return k.push(a),a},j=A(128,p.UNIFORM|p.COPY_DST,`ulg2-sse1-gate2-params`),M=A(Math.max(48,Math.min(32,Math.max(1,d.reactionCount))*48),p.STORAGE|p.COPY_DST,`ulg2-sse1-gate2-rules`);e.queue.writeBuffer(M,0,d.reactionRulesBuffer);let te=A(Math.max(64,d.polytopeBank.data.byteLength),p.STORAGE|p.COPY_DST,`ulg2-sse1-polytope-bank`);e.queue.writeBuffer(te,0,d.polytopeBank.data);let N=A(Math.max(1,t)*16,O,`ulg2-sse1-gate2-rxn-state`),P=A(T*5*16,O,`ulg2-sse1-gate2-cell-species`),F=A(T*8*16,O,`ulg2-sse1-gate2-cell-rxn`),I=A(T*5*16,O,`ulg2-sse1-gate2-cell-grad-prod`),ne=A(E*16*4,O,`ulg2-sse1-polytope-audit-partials`),L=A(96,p.STORAGE|p.COPY_SRC,`ulg2-sse1-polytope-audit-out`),R=A(96,p.MAP_READ|p.COPY_DST,`ulg2-sse1-polytope-audit-read`),z=(t,n,r)=>e.createBindGroup({label:r,layout:t.getBindGroupLayout(0),entries:n.map((e,t)=>({binding:t,resource:{buffer:e}}))}),B=z(D.cellReduce,[j,r,c,l,u,N,P],`bg-sse1-g2-reduce`),V=z(D.cellReact,[j,r,P,M,F,I],`bg-sse1-g2-react`),re=z(D.partApply,[j,r,u,F,I,c,l,N],`bg-sse1-g2-apply`),ie=z(D.audit1,[j,c,l,u,te,N,ne],`bg-sse1-audit-1`),ae=z(D.audit2,[j,ne,L],`bg-sse1-audit-2`),H=new ArrayBuffer(128),U=new Uint32Array(H),W=new Float32Array(H),G=``,K=_||null,q=!1,J=!1,Y=null;function oe(n,r=null){r!==null&&(K=r);let i=Math.max(1e-7,Number(n)||.001),a=K,o=!!(a&&a.exchangeEnabled===!0),s=a?.faces||{},c=o&&Number.isFinite(Number(s.xMin))?Number(s.xMin):0,l=o&&Number.isFinite(Number(s.xMax))?Number(s.xMax):0,u=o&&Number.isFinite(Number(s.yMin))?Number(s.yMin):0,f=o&&Number.isFinite(Number(s.yMax))?Number(s.yMax):0,p=o&&Number.isFinite(Number(s.zMin))?Number(s.zMin):0,_=o&&Number.isFinite(Number(s.zMax))?Number(s.zMax):0,x=Math.max(ee*1.5,Number(a?.wallLayerM)||0),S=Number.isFinite(Number(a?.wallRateScale))&&Number(a?.wallRateScale)>=0?Number(a.wallRateScale):1,w=Array.isArray(a?.boxMin)&&a.boxMin.length===3&&Array.isArray(a?.boxMax)&&a.boxMax.length===3&&Number(a.boxMax[0])>Number(a.boxMin[0])&&Number(a.boxMax[1])>Number(a.boxMin[1])&&Number(a.boxMax[2])>Number(a.boxMin[2]),E=w?a.boxMin:[0,0,0],D=w?a.boxMax:[0,0,0],O=`${i}|${+!!o}|${+!!w}|${c},${l},${u},${f},${p},${_}|${x}|${S}|${E.join(`,`)}|${D.join(`,`)}`;O!==G&&(G=O,U[0]=v,U[1]=y,U[2]=b,U[3]=T,U[4]=t,U[5]=d.materialCount,U[6]=d.reactionCount,U[7]=d.reactionCount>0|(o?2:0)|(w?4:0),W[8]=i,W[9]=ee,W[10]=m,W[11]=h,W[12]=C[0],W[13]=C[1],W[14]=C[2],W[15]=g,W[16]=c,W[17]=l,W[18]=u,W[19]=f,W[20]=p,W[21]=_,W[22]=x,W[23]=S,W[24]=Number(E[0])||0,W[25]=Number(E[1])||0,W[26]=Number(E[2])||0,W[27]=0,W[28]=Number(D[0])||0,W[29]=Number(D[1])||0,W[30]=Number(D[2])||0,W[31]=0,e.queue.writeBuffer(j,0,H))}let se=Math.max(1,Math.ceil(T/64)),X=Math.max(1,Math.ceil(t/64));return Object.freeze({schema:f,lawNodeId:`law:sse1-gate2-reaction-and-polytope-audit:v1`,spatialAuthority:i.CANONICAL_SS_EPOCH,adapterMode:a.COUPLED_FIELD_PARTICLE,reads:Object.freeze([`ss-epoch-state`,`mls-mpm-mechanics`,`foundation-polytope-atlas`]),writes:Object.freeze([`mls-mpm-mechanics`,`sph-thermo-phase`,`polytope-validity-receipt`]),fallbackPolicy:o.FAIL_CLOSED,reactionCount:d.reactionCount,rxnStateBuf:N,prepareSubstep(e,t=null){q||oe(e,t)},resetState(){q||e.queue.writeBuffer(N,0,new Float32Array(Math.max(1,t)*4))},encodeInPass(e){q||(e.setPipeline(D.cellReduce),e.setBindGroup(0,B),e.dispatchWorkgroupsIndirect(s,0),e.setPipeline(D.cellReact),e.setBindGroup(0,V),e.dispatchWorkgroups(se),e.setPipeline(D.partApply),e.setBindGroup(0,re),e.dispatchWorkgroups(X))},encodeAuditInPass(e){q||(e.setPipeline(D.audit1),e.setBindGroup(0,ie),e.dispatchWorkgroups(E),e.setPipeline(D.audit2),e.setBindGroup(0,ae),e.dispatchWorkgroups(1))},scheduleAuditReadback(e){return q||J||R.mapState!==`unmapped`?null:(J=!0,e.copyBufferToBuffer(L,0,R,0,96),async()=>{try{if(q)return Y;if(await R.mapAsync(p.MAP_READ,0,96),q){try{R.unmap()}catch{}return Y}let e=R.getMappedRange(0,96).slice(0);return R.unmap(),Y=S(e,d),Y}catch{try{R.mapState===`mapped`&&R.unmap()}catch{}return Y}finally{J=!1}})},getLastAudit:()=>Y,getAuditBuffer:()=>L,dispose(){if(!q){q=!0;try{R.mapState===`mapped`&&R.unmap()}catch{}for(let e of k)try{e.destroy()}catch{}k.length=0}}})}var C=`ulg2.studio-eshkol-sse1-adapter.v2`,w=`peercompute.ulg.mls-mpm-fused-submitted-cleanup-registration.v0`,T=64,E=8,D={COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128},O=`
struct AdapterParams {
  counts: vec4<u32>, // [particle_count, material_count, sync_mode, 0]
  cfg: vec4<f32>,    // [default_cp_j_kgk, default_radius_m, 0, 0]
};

struct UnifiedMatRow {
  mech: vec4<f32>,   // [rho0, k_bulk, mu_shear, yield_pa]
  thermo: vec4<f32>, // [t_melt_k, t_boil_k, cp_active, k_thermal]
  phase: vec4<f32>,  // [l_fus_j_kg, l_vap_j_kg, visc_pa_s, solid_flag]
  em: vec4<f32>,     // [rho_solid, rho_liq, rho_gas, cp_solid]
  nuc: vec4<f32>,    // [molar_mass, r_spec_gas, cp_liq, cp_gas]
  nuc2: vec4<f32>,   // [optical_material_id, default_phase_id, polytope_avail, 0]
  pbr0: vec4<f32>,   // [albedo.xyz, metallic]
  pbr1: vec4<f32>,   // [f0.xyz, roughness]
};

struct UnifiedMpmMeta {
  mat_id: u32,
  body_id: u32,
  flags: u32,
  source_elem_idx: u32,
};
`,k=`
${O}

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
      let cp_s = select(ap.cfg.x, row_s.thermo.z, row_s.thermo.z > 1.0);
      let l_fus_s = max(0.0, row_s.phase.x);
      let l_vap_s = max(0.0, row_s.phase.y);
      let tm_s = max(4.0, row_s.thermo.x);
      let tb_s = max(tm_s + 4.0, row_s.thermo.y);
      var mf_s = clamp(old_sth.x, 0.0, 1.0);
      var vf_s = clamp(old_c0.w, 0.0, 1.0);
      var tp_s = max(1.9, old_sth.w);
      let h_prev = max(0.0, tp_s * cp_s + mf_s * l_fus_s + vf_s * l_vap_s);
      let h_now = max(0.0, src_state[sb + 7u]);
      let dh = h_now - h_prev;
      if (abs(dh) > 1.0e-3) {
        let h_cur = max(cp_s * 1.9, h_prev + dh);
        let h_sol = cp_s * tm_s;
        let h_liq_lo = h_sol + l_fus_s;
        let h_boil_lo = h_liq_lo + cp_s * (tb_s - tm_s);
        let h_boil_hi = h_boil_lo + l_vap_s;
        if (h_cur <= h_sol) {
          tp_s = h_cur / cp_s; mf_s = 0.0; vf_s = 0.0;
        } else if (h_cur <= h_liq_lo && l_fus_s > 1.0) {
          tp_s = tm_s; mf_s = clamp((h_cur - h_sol) / l_fus_s, 0.0, 1.0); vf_s = 0.0;
        } else if (h_cur <= h_boil_lo) {
          tp_s = tm_s + (h_cur - h_liq_lo) / cp_s; mf_s = 1.0; vf_s = 0.0;
        } else if (h_cur <= h_boil_hi && l_vap_s > 1.0) {
          tp_s = tb_s; mf_s = 1.0; vf_s = clamp((h_cur - h_boil_lo) / l_vap_s, 0.0, 1.0);
        } else {
          tp_s = tb_s + (h_cur - h_boil_hi) / cp_s; mf_s = 1.0; vf_s = 1.0;
        }
        tp_s = clamp(tp_s, 1.9, 10000.0);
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
  let is_gas_init = (gas_in > 0.05) || (phase_id >= 2.5) || (row.nuc2.y >= 2.5 && temp_k >= row.thermo.y);
  let is_liq_init = !is_gas_init && ((liq_in > 0.05) || (phase_id >= 1.5 && phase_id < 2.5));
  let melt_f = select(select(liq_in, max(liq_in, 1.0), is_liq_init), 1.0, is_gas_init);
  let vap_f = select(gas_in, max(gas_in, 1.0), is_gas_init);
  let eq_pl = 0.0;
  let dmg = 0.0;
  let vis_r = select(ap.cfg.y, src_thermo[tb + 11u], src_thermo[tb + 11u] > 1e-6);
  let rep_w = max(1.0, src_thermo[tb + 9u]);

  let j_val = select(1.0, src_mech[mb + 18u], src_mech[mb + 18u] > 1e-4);
  let v0 = select(1e-6, src_mech[mb + 19u], src_mech[mb + 19u] > 1e-12);
  let pinned_flag = select(0u, 1u, src_thermo[tb + 10u] < -0.5);

  p_soa[0u * cap + i] = vec4<f32>(px, py, pz, mass);
  p_soa[1u * cap + i] = vec4<f32>(vx, vy, vz, v0);
  p_soa[2u * cap + i] = vec4<f32>(melt_f, dmg, eq_pl, temp_k);
  p_soa[3u * cap + i] = vec4<f32>(src_mech[mb + 0u], src_mech[mb + 1u], src_mech[mb + 2u], j_val);
  p_soa[4u * cap + i] = vec4<f32>(src_mech[mb + 3u], src_mech[mb + 4u], src_mech[mb + 5u], vis_r);
  p_soa[5u * cap + i] = vec4<f32>(src_mech[mb + 6u], src_mech[mb + 7u], src_mech[mb + 8u], rep_w);
  p_soa[6u * cap + i] = vec4<f32>(src_mech[mb + 9u], src_mech[mb + 10u], src_mech[mb + 11u], vap_f);
  p_soa[7u * cap + i] = vec4<f32>(src_mech[mb + 12u], src_mech[mb + 13u], src_mech[mb + 14u], 0.0);
  p_soa[8u * cap + i] = vec4<f32>(src_mech[mb + 15u], src_mech[mb + 16u], src_mech[mb + 17u], 0.0);

  var m: UnifiedMpmMeta;
  m.mat_id = mat_u;
  m.body_id = 0u;
  m.flags = pinned_flag;
  m.source_elem_idx = 0xffffffffu;
  unified_meta[i] = m;
}
`,A=`
${O}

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
  let cp_mat = select(ap.cfg.x, row.thermo.z, row.thermo.z > 1.0);
  let l_fus = max(0.0, row.phase.x);
  let l_vap = max(0.0, row.phase.y);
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
  dst_state[sb + 7u] = max(0.0, temp_k * cp_mat + melt_f * l_fus + vap_f * l_vap);

  // Preserve ALL Studio mechanics tail slots [20..31] verbatim (including
  // resolvedAbsolutePressurePa [28], dynamicViscosityPaS [29],
  // surfaceTensionNPerM [30], and phaseVolumeReferenceMassKg [31]).
  for (var k: u32 = 20u; k < 32u; k = k + 1u) {
    dst_mech[mb + k] = src_mech[mb + k];
  }
  dst_mech[mb + 0u] = f0_j.x;
  dst_mech[mb + 1u] = f0_j.y;
  dst_mech[mb + 2u] = f0_j.z;
  dst_mech[mb + 3u] = f1_r.x;
  dst_mech[mb + 4u] = f1_r.y;
  dst_mech[mb + 5u] = f1_r.z;
  dst_mech[mb + 6u] = f2_p.x;
  dst_mech[mb + 7u] = f2_p.y;
  dst_mech[mb + 8u] = f2_p.z;
  dst_mech[mb + 9u] = c0_v.x;
  dst_mech[mb + 10u] = c0_v.y;
  dst_mech[mb + 11u] = c0_v.z;
  dst_mech[mb + 12u] = c1_0.x;
  dst_mech[mb + 13u] = c1_0.y;
  dst_mech[mb + 14u] = c1_0.z;
  dst_mech[mb + 15u] = c2_0.x;
  dst_mech[mb + 16u] = c2_0.y;
  dst_mech[mb + 17u] = c2_0.z;
  dst_mech[mb + 18u] = f0_j.w;
  dst_mech[mb + 19u] = vel_v0.w;
}
`,j=`
${O}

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
  let t_melt = max(4.0, row.thermo.x);
  let t_boil = max(t_melt + 4.0, row.thermo.y);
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

  let rho_sol = select(row.mech.x, row.em.x, row.em.x > 0.0);
  let rho_liq = select(row.mech.x, row.em.y, row.em.y > 0.0);
  let rho_gas = select(max(0.1, row.mech.x * 1e-3), row.em.z, row.em.z > 0.0);
  let rho_eff = max(0.05, f_sol * rho_sol + f_liq * rho_liq + f_gas * rho_gas);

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
  dst_thermo[tb + 11u] = select(f1_r.w, src_thermo[tb + 11u], src_thermo[tb + 11u] > 1e-6);
}
`,M=Symbol.for(`ulg2.studioSse1DevicePipelinesCache.v2`),te=Symbol.for(`ulg2.studioSse1DeviceArenaCache.v2`),N=Symbol.for(`ulg2.studioSse1DefaultWgslCache.v2`),P=globalThis[M]??=new WeakMap,F=globalThis[te]??=new WeakMap,I=globalThis[N]??=new Map;function ne(e){let t=2166136261,n=String(e||``);for(let e=0;e<n.length;e+=1)t^=n.charCodeAt(e),t=Math.imul(t,16777619)>>>0;return t.toString(16).padStart(8,`0`)}async function L(n=`f32`){let r=n===`sf64`?`sf64`:`f32`;if(I.has(r))return I.get(r);let i=(async()=>{let n=r===`sf64`?new URL(``+new URL(`mpm_sse1_sf64-sQL7-K2T.wgsl`,import.meta.url).href,``+import.meta.url):new URL(``+new URL(`mpm_sse1_f32-BqaZ5R7P.wgsl`,import.meta.url).href,``+import.meta.url);if(n.protocol===`file:`&&typeof process<`u`&&process.versions?.node)return(await t(()=>import(`./__vite-browser-external-DQGQeW9x.js`).then(t=>e(t.default,1)),[],import.meta.url)).readFile(n,`utf8`);let i=await fetch(n);if(!i.ok)throw Error(`[ulg2-studio-sse1] Failed to fetch default SSE1 WGSL (${n}): HTTP ${i.status}`);return i.text()})();I.set(r,i);try{return await i}catch(e){throw I.delete(r),e}}function R(e){let t=P.get(e);if(t)return t;let n=e.createShaderModule({label:`ulg2-studio-sse1-pack-soa-wgsl`,code:k}),r=e.createBindGroupLayout({label:`ulg2-studio-sse1-pack-soa-bgl`,entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),i=e.createComputePipeline({label:`ulg2-studio-pack-to-soa`,layout:e.createPipelineLayout({bindGroupLayouts:[r]}),compute:{module:n,entryPoint:`studio_pack_to_soa`}}),a=e.createShaderModule({label:`ulg2-studio-sse1-unpack-sm-wgsl`,code:A}),o=e.createBindGroupLayout({label:`ulg2-studio-sse1-unpack-sm-bgl`,entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),s=e.createComputePipeline({label:`ulg2-studio-unpack-state-mech`,layout:e.createPipelineLayout({bindGroupLayouts:[o]}),compute:{module:a,entryPoint:`studio_unpack_state_mech`}}),c=e.createShaderModule({label:`ulg2-studio-sse1-unpack-thermo-wgsl`,code:j}),l=e.createBindGroupLayout({label:`ulg2-studio-sse1-unpack-thermo-bgl`,entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]});return t={packBgl:r,packPipeline:i,unpackSmBgl:o,unpackSmPipeline:s,unpackThBgl:l,unpackThPipeline:e.createComputePipeline({label:`ulg2-studio-unpack-thermo`,layout:e.createPipelineLayout({bindGroupLayouts:[l]}),compute:{module:c,entryPoint:`studio_unpack_thermo`}})},P.set(e,t),t}function z(e){let t=F.get(e);return t||(t={entries:new Map,allocCount:0,hitCount:0,missCount:0},F.set(e,t),e.lost&&typeof e.lost.then==`function`&&e.lost.then(()=>{V(e)},()=>{V(e)}),t)}function B(e){if(!(!e||e.disposed)){e.disposed=!0;try{e.gate2Op?.dispose?.()}catch{}try{e.op?.dispose?.()}catch{}try{e.unifiedMetaBuf?.destroy?.()}catch{}try{e.adapterParamsBuf?.destroy?.()}catch{}try{e.adapterParamsSyncBuf?.destroy?.()}catch{}if(e.ownMatBuf)try{e.materialBuf?.destroy?.()}catch{}}}function V(e){let t=F.get(e);if(t){for(let e of t.entries.values())B(e);t.entries.clear()}}function re(e){let t=e.eshkolSse1Options||{};if(t.mpmGrid)return t.mpmGrid;let n=Array.isArray(e.boxDimsM)&&e.boxDimsM.length===3?e.boxDimsM.map(e=>Math.max(.05,Number(e)||1)):[1,1,1],r=Number(t.dx??e.gridSpacingM),i=Number(e.baseGridSpacingM),a=Number(e.sphParticleState?.smoothingLengthM),o=Math.max(Number.isFinite(r)&&r>0?r:0,Number.isFinite(i)&&i>0?i:0,Number.isFinite(a)&&a>0?a*.85:0),s=Math.max(n[0],n[1],n[2]),c=o>0?Math.max(o,s/58):s/24,l=Math.max(8,Math.min(64,Math.ceil(n[0]/c)+4)),u=Math.max(8,Math.min(64,Math.ceil(n[1]/c)+4)),d=Math.max(8,Math.min(64,Math.ceil(n[2]/c)+4)),f=Number.isFinite(Number(t.domainOriginM?.[0]))?Number(t.domainOriginM[0]):0,p=Number.isFinite(Number(t.floorYM))?Number(t.floorYM):0,m=Number.isFinite(Number(t.domainOriginM?.[2]))?Number(t.domainOriginM[2]):0;return{nx:l,ny:u,nz:d,dx:c,dy:c,dz:c,domainMinM:Array.isArray(t.domainMinM)?t.domainMinM:[f-1.15*c,p-1.15*c,m-1.15*c]}}function ie(e,t,n){let r=(n,r=0)=>Number.isSafeInteger(e?.[n])?e[n]:Number.isSafeInteger(t?.[n])?t[n]:r,i=r(`physicsTick`,Number(t?.step)||0),a=r(`storageGeneration`,0),o=Number.isSafeInteger(e?.positionEpoch)?e.positionEpoch:Number.isSafeInteger(t?.positionEpoch)?t.positionEpoch:r(`committedPositionEpoch`,0),s=Number.isSafeInteger(e?.committedPositionEpoch)?e.committedPositionEpoch:Number.isSafeInteger(t?.committedPositionEpoch)?t.committedPositionEpoch:o;return{physicsTick:i+n,physicsSubstep:0,storageGeneration:a+1,bufferFamilyGeneration:a+1,positionEpoch:o+1,committedPositionEpoch:s+1,topologyEpoch:r(`topologyEpoch`,0),chartEpoch:r(`chartEpoch`,0),levelEpoch:r(`levelEpoch`,0),supportEpoch:r(`supportEpoch`,0),...e?.familyId===void 0?{}:{familyId:e.familyId},...e?.laneId===void 0?{}:{laneId:e.laneId}}}function ae(e,t,n){let r=e.thermalStepOptions||{},i=r.wallReservoirAuthority??e.wallReservoirAuthority??t.wallReservoirAuthority??null,a=r.wallTemperaturesK??e.wallTemperaturesK??t.wallTemperaturesK??void 0,o=r.wallModel??e.wallModel??t.wallModel??void 0,s=Array.isArray(e.boxDimsM)&&e.boxDimsM.length===3,l=i!=null||a!==void 0||o!==void 0;if(!l&&!s)return null;let u=null;if(l)try{u=c({wallReservoirAuthority:i,wallTemperaturesK:a,wallModel:o})}catch{u=null}let d=s?e.boxDimsM.map(e=>Math.max(.05,Number(e)||1)):[n.nx*n.dx,n.ny*n.dx,n.nz*n.dx],f=Number.isFinite(Number(t.domainOriginM?.[0]))?Number(t.domainOriginM[0]):0,p=Number.isFinite(Number(t.floorYM))?Number(t.floorYM):Array.isArray(t.mpmGrid?.domainMinM)?t.mpmGrid.domainMinM[1]+1.15*n.dx:0,m=Number.isFinite(Number(t.domainOriginM?.[2]))?Number(t.domainOriginM[2]):0;return{exchangeEnabled:u?.exchangeEnabled===!0,faces:u?.faces||null,boxMin:[f,p,m],boxMax:[f+d[0],p+d[1],m+d[2]],wallLayerM:Math.max(n.dx*1.5,Number(r.wallLayerM??e.sphParticleState?.smoothingLengthM)||0),wallRateScale:Number.isFinite(Number(t.wallRateScale))?Number(t.wallRateScale):1}}function H(e,t){if(t.gate12Bundle&&t.gate12Bundle.materialBankFloat32)return t.gate12Bundle;let n=!!(e.mechanicsMaterialTable?.metadata?.length||e.thermalMaterialTable?.metadata?.length||Array.isArray(t.materialKeys)&&t.materialKeys.length>0),r=t.enableGate2Reactions!==!1&&(e.reactionTable==null||Number(e.reactionTable?.reactionCount)>0||t.enableGate2Reactions===!0);return l(n?{materialKeys:t.materialKeys||null,mechanicsMaterialTable:e.mechanicsMaterialTable||null,thermalMaterialTable:e.thermalMaterialTable||null,enableReactions:r,refTempK:Number.isFinite(Number(t.ambientTempK))?Number(t.ambientTempK):293.15}:{materialKeys:[`Fe`,`H2O`],enableReactions:!1,refTempK:250})}async function U(e={}){let t=e.device||e.deviceResult?.device||null;if(!t||typeof t.createBuffer!=`function`)throw TypeError(`[ulg2-studio-sse1] Valid WebGPU GPUDevice is required`);let n=e.sphParticleUpload,i=e.mlsMpmParticleUpload;if(!n?.stateBuffer||!n?.thermoBuffer||!i?.mechanicsBuffer)throw TypeError(`[ulg2-studio-sse1] sphParticleUpload and mlsMpmParticleUpload GPU buffers are required`);let a=e.eshkolSse1Options||{},o=Math.max(1,Math.trunc(Number(e.stepCount)||1));if(o>T)throw RangeError(`[ulg2-studio-sse1] stepCount=${o} exceeds single-encode SSE1 limit (${T}); split into <= 64-substep chunks`);let c=Math.max(1,Math.trunc(Number(n.particleCount??e.sphParticleState?.particleCount??Math.floor(n.stateBuffer.size/32))||1));if(n.stateBuffer.size<c*32)throw RangeError(`[ulg2-studio-sse1] stateBuffer (${n.stateBuffer.size} B) < particleCount*32 (${c*32} B)`);if(n.thermoBuffer.size<c*48)throw RangeError(`[ulg2-studio-sse1] thermoBuffer (${n.thermoBuffer.size} B) < particleCount*48 (${c*48} B)`);if(i.mechanicsBuffer.size<c*128)throw RangeError(`[ulg2-studio-sse1] mechanicsBuffer (${i.mechanicsBuffer.size} B) < particleCount*128 (${c*128} B)`);let l=a.precision===`sf64`?`sf64`:`f32`,f=a.wgslSource||(a.emitterMod&&a.eskSource?d(a.emitterMod,a.eskSource,{target:`sse1`,precision:l}):null);f||=await L(l);let p=H(e,a),m=re(e),h=ae(e,a,m),g=Number.isFinite(Number(e.dt))&&Number(e.dt)>0?Number(e.dt):1/240,_=e.readbackMode||`no-full-readback`,v=Array.isArray(e.gravityMPerS2)&&Number.isFinite(Number(e.gravityMPerS2[1]))?Number(e.gravityMPerS2[1]):Number.isFinite(Number(a.gravityY))?Number(a.gravityY):-9.81,y=Number.isFinite(Number(a.ambientTempK))?Number(a.ambientTempK):293.15,b=Number.isFinite(Number(a.floorYM))?Number(a.floorYM):Array.isArray(a.mpmGrid?.domainMinM)?a.mpmGrid.domainMinM[1]:0,x=Number.isFinite(Number(a.muFriction))?Number(a.muFriction):.35,S=!!(a.gate12Bundle||e.mechanicsMaterialTable?.metadata?.length||Array.isArray(a.materialKeys)&&a.materialKeys.length>0),O=a.preserveThermoBuffer===!0?!1:a.updateThermoBuffer===!0||S,k=a.enableGate2Operator!==!1&&(O||a.readPolytopeAudit===!0||p.reactionCount>0),A=a.readPolytopeAudit===!0,j=a.persistResidentArena!==!1&&!a.retainOperator&&!a.materialBuf&&!a.materialBankFloat32&&(a.persistResidentArena===!0||O),M=Math.max(32,n.stateBuffer.size),te=Math.max(48,n.thermoBuffer.size),N=Math.max(128,i.mechanicsBuffer.size),P=null,F=null,I=null,V=null,U=!1,W=0,G=null;try{P=t.createBuffer({label:`ulg2-studio-sse1-next-state`,size:M,usage:D.STORAGE|D.COPY_SRC|D.COPY_DST}),I=t.createBuffer({label:`ulg2-studio-sse1-next-mechanics`,size:N,usage:D.STORAGE|D.COPY_SRC|D.COPY_DST}),s(P,t),s(I,t),O&&(F=t.createBuffer({label:`ulg2-studio-sse1-next-thermo`,size:te,usage:D.STORAGE|D.COPY_SRC|D.COPY_DST}),s(F,t));let r=[String(a.laneId||n.laneId||`default`),c,`${m.nx}x${m.ny}x${m.nz}`,Number(m.dx).toFixed(6),m.domainMinM.map(e=>Number(e).toFixed(4)).join(`,`),p.fingerprint,l,k?`g2`:`g0`,ne(f)].join(`|`),d=j?z(t):null;if(d&&d.entries.has(r))V=d.entries.get(r),d.entries.delete(r),d.entries.set(r,V),d.hitCount+=1,U=!0;else{if(d)for(d.missCount+=1,d.allocCount+=1;d.entries.size>=E;){let e=d.entries.keys().next().value,t=d.entries.get(e);d.entries.delete(e),B(t)}let e=t.createBuffer({label:`ulg2-studio-sse1-unified-meta`,size:c*16,usage:D.STORAGE|D.COPY_SRC|D.COPY_DST}),n=a.materialBuf||null,i=!1,s=Math.max(1,Math.trunc(Number(a.materialCount)||p.materialCount));if(!n){let e=a.materialBankFloat32||p.materialBankFloat32;s=Math.max(1,Math.floor(e.length/32)),n=t.createBuffer({label:`ulg2-studio-sse1-materials`,size:e.byteLength,usage:D.STORAGE|D.COPY_DST}),t.queue.writeBuffer(n,0,e),i=!0}let g=t.createBuffer({label:`ulg2-studio-sse1-adapter-params`,size:32,usage:D.UNIFORM|D.COPY_DST}),_=t.createBuffer({label:`ulg2-studio-sse1-adapter-params-sync`,size:32,usage:D.UNIFORM|D.COPY_DST}),S=new ArrayBuffer(32),C=new Uint32Array(S),w=new Float32Array(S);C[0]=c,C[1]=s,C[2]=0,C[3]=0,w[4]=Number(a.defaultCpJKgK)||p.materials[0]?.cpActive||449,w[5]=Math.max(1e-4,Number(a.defaultRadiusM)||m.dx*.45),w[6]=0,w[7]=0,t.queue.writeBuffer(g,0,S),C[2]=1,t.queue.writeBuffer(_,0,S);let T={device:t,label:a.label||`studio-sse1`,mpmCapacity:c,mpmGrid:m,materialBuf:n,mpmMetaBuf:e,mpmParticlesBuf:null,gravityY:v,hasMpm:!0},O=u(T,{mode:`sse1`,wgslSource:f,substeps:o,precision:l,repWeight:Number(a.repWeight)||1,preloadedSoa:!0,syncAosEachStep:!1,enableSparseBrickAtlas:a.enableSparseBrickAtlas!==!1,ambientTempK:y,floorYM:b,muFriction:x,createSurfaceExtractor:a.createSurfaceExtractor||null,createSparseBrickVolumeDescriptor:a.createSparseBrickVolumeDescriptor||null,hub:a.hub||null}),A=O.handles.rt.ulg_gpu_arena_get(O.handles.pSoaH),j=O.handles.rt.ulg_gpu_arena_get(O.handles.activeMetaH),M=O.handles.ssDir.directoryBuf;V={disposed:!1,world:T,op:O,gate2Op:k?ee(t,{cap:c,mpmGrid:m,ssDirBuf:M,activeMetaBuf:j,pSoaBuf:A,mpmMetaBuf:e,materialBuf:n,gate12Bundle:p,ambientPressurePa:Number(a.ambientPressurePa)||101325,reactionRateScale:Number(a.reactionRateScale)||1,maxGasPressurePa:Number(a.maxGasPressurePa)||35e4,wallBoundary:h}):null,pSoaBuf:A,unifiedMetaBuf:e,adapterParamsBuf:g,adapterParamsSyncBuf:_,materialBuf:n,ownMatBuf:i,lastNextStateBuffer:null,lastNextThermoBuffer:null,needsSolidRepack:!1},d&&d.entries.set(r,V)}let _=typeof e.onPostFluidChunk==`function`,S=o;if(_){let e=Math.max(1,Math.min(o,Math.trunc(Number(a.solidCouplingChunkSubsteps)||2)));S=1;for(let t=e;t>=1;--t)if(o%t===0){S=t;break}}let C=Math.max(1,Math.trunc(o/S));V.world.gravityY=v,V.op.setParams({substeps:S,repWeight:Number(a.repWeight)||1,ambientTempK:y,floorYM:b,muFriction:x});let w=!U||n.stateBuffer!==V.lastNextStateBuffer||O&&n.thermoBuffer!==V.lastNextThermoBuffer,T=!w&&V.needsSolidRepack===!0,L=w||T||a.forceRepackFromUpload===!0;w&&V.gate2Op&&V.gate2Op.resetState(),V.gate2Op&&V.gate2Op.prepareSubstep(g,h);let{packBgl:re,packPipeline:ie,unpackSmBgl:ae,unpackSmPipeline:H,unpackThBgl:K,unpackThPipeline:q}=R(t),J=L?t.createBindGroup({label:`ulg2-studio-sse1-pack-bg`,layout:re,entries:[{binding:0,resource:{buffer:T?V.adapterParamsSyncBuf:V.adapterParamsBuf}},{binding:1,resource:{buffer:n.stateBuffer}},{binding:2,resource:{buffer:n.thermoBuffer}},{binding:3,resource:{buffer:i.mechanicsBuffer}},{binding:4,resource:{buffer:V.materialBuf}},{binding:5,resource:{buffer:V.pSoaBuf}},{binding:6,resource:{buffer:V.unifiedMetaBuf}}]}):null,Y=_&&C>1?t.createBindGroup({label:`ulg2-studio-sse1-chunk-repack-bg`,layout:re,entries:[{binding:0,resource:{buffer:V.adapterParamsSyncBuf}},{binding:1,resource:{buffer:P}},{binding:2,resource:{buffer:F||n.thermoBuffer}},{binding:3,resource:{buffer:I}},{binding:4,resource:{buffer:V.materialBuf}},{binding:5,resource:{buffer:V.pSoaBuf}},{binding:6,resource:{buffer:V.unifiedMetaBuf}}]}):null,oe=t.createBindGroup({label:`ulg2-studio-sse1-unpack-sm-bg`,layout:ae,entries:[{binding:0,resource:{buffer:V.adapterParamsBuf}},{binding:1,resource:{buffer:V.pSoaBuf}},{binding:2,resource:{buffer:V.unifiedMetaBuf}},{binding:3,resource:{buffer:i.mechanicsBuffer}},{binding:4,resource:{buffer:V.materialBuf}},{binding:5,resource:{buffer:P}},{binding:6,resource:{buffer:I}}]}),se=O?t.createBindGroup({label:`ulg2-studio-sse1-unpack-th-bg`,layout:K,entries:[{binding:0,resource:{buffer:V.adapterParamsBuf}},{binding:1,resource:{buffer:V.pSoaBuf}},{binding:2,resource:{buffer:V.unifiedMetaBuf}},{binding:3,resource:{buffer:n.thermoBuffer}},{binding:4,resource:{buffer:V.materialBuf}},{binding:5,resource:{buffer:F}}]}):null,X=Math.ceil(c/64),Z=performance.now(),Q=t.createCommandEncoder({label:`ulg2-studio-sse1-resident-encoder`});for(let t=0;t<C;t+=1){let r=t===C-1,i=t===0?J:Y;V.op.encode(Q,V.world,g*S,{readTelemetry:!1,extractSurface:r&&a.extractSurface===!0,preBurstHook:i?e=>{e.setPipeline(ie),e.setBindGroup(0,i),e.dispatchWorkgroups(X)}:null,preP2gSubstepHook:V.gate2Op?e=>{V.gate2Op.encodeInPass(e)}:null,postBurstHook:e=>{r&&V.gate2Op&&A&&V.gate2Op.encodeAuditInPass(e),e.setPipeline(H),e.setBindGroup(0,oe),e.dispatchWorkgroups(X),se&&(e.setPipeline(q),e.setBindGroup(0,se),e.dispatchWorkgroups(X))}}),_&&e.onPostFluidChunk({encoder:Q,stepCount:S,dtSeconds:g,chunkIndex:t,totalChunks:C,skipPrepareWrite:t>0,stateBuffer:P,thermoBuffer:F||n.thermoBuffer,mechanicsBuffer:I,particleCount:c})}V.gate2Op&&A&&(G=V.gate2Op.scheduleAuditReadback(Q)),t.queue.submit([Q.finish()]),W=performance.now()-Z,V.lastNextStateBuffer=P,V.lastNextThermoBuffer=F||n.thermoBuffer,V.needsSolidRepack=_}catch(e){!U&&!j&&B(V);try{P?.destroy?.()}catch{}try{F?.destroy?.()}catch{}try{I?.destroy?.()}catch{}throw e}let K=null;typeof G==`function`&&(K=await G());let q=Math.ceil(m.nx/8),J=Math.ceil(m.ny/8),Y=Math.ceil(m.nz/8),oe=a.retainOperator&&V.op.handles?.rt?{brickSize:8,brickDims:[q,J,Y],totalBricks:q*J*Y,brickDirBuf:V.op.handles.rt.ulg_gpu_arena_get(V.op.handles.brickDirH),activeBrickRowsBuf:V.op.handles.rt.ulg_gpu_arena_get(V.op.handles.activeBrickRowsH),atlasBuf:V.op.handles.rt.ulg_gpu_arena_get(V.op.handles.atlasH),candVoxelsBuf:V.op.handles.rt.ulg_gpu_arena_get(V.op.handles.candVoxelsH),candIndirectBuf:V.op.handles.rt.ulg_gpu_arena_get(V.op.handles.candIndirectH)}:null,se=`self-on-submitted-work-done`,X=0;if(!a.retainOperator){let n=!1,r=()=>{n||(n=!0,j||B(V))};if(typeof e.registerFusedSubmittedCleanup==`function`){let n=e.registerFusedSubmittedCleanup({schema:w,device:t,scope:`fused-resident-sequence-temporaries`,cleanup:r});n===!0||n?.accepted===!0?(se=`caller-terminal-fence`,X=1):t.queue.onSubmittedWorkDone().then(r,r)}else j||t.queue.onSubmittedWorkDone().then(r,r)}let Z=ie(n,e.sphParticleState,o),Q=n.phaseCarrierPlan??e.sphParticleState?.phaseCarrierPlan??i.phaseCarrierPlan??e.mlsMpmParticleState?.phaseCarrierPlan??null,ce=!!(e.deferContinuationOwnershipTransfer===!0&&n.identityBuffer),$=(Number.isFinite(Number(n?.time))?Number(n.time):Number.isFinite(Number(e.sphParticleState?.time))?Number(e.sphParticleState.time):Number.isFinite(Number(e.sphParticleState?.simTimeS))?Number(e.sphParticleState.simTimeS):0)+g*o,le={...n,...Z,time:$,stateBuffer:P,thermoBuffer:F||n.thermoBuffer,...F?{ownsThermoBuffer:!0}:{},...n.dispersedMediumOptics!=null||n.ownsDispersedMediumOpticsBuffer===!0?{ownsDispersedMediumOpticsBuffer:!1}:{},identityBuffer:n.identityBuffer,...ce?{ownsIdentityBuffer:!1,identityOwnership:`deferred-source-to-continuation-transfer`}:{},...Q?{phaseCarrierPlan:Q}:{}};delete le.exactMassInventory,delete le.exactMassInventoryRange;let ue={sphParticleUpload:le,mlsMpmParticleUpload:{...i,...Z,time:$,mechanicsBuffer:I,...Q?{phaseCarrierPlan:Q}:{}}},de={...e.sphParticleState||{},...Z,step:Z.physicsTick,time:$,simTimeS:$,particleCount:c,...Q?{phaseCarrierPlan:Q}:{}},fe={...e.mlsMpmParticleState||{},...Z,step:Z.physicsTick,time:$,simTimeS:$,particleCount:c,...Q?{phaseCarrierPlan:Q}:{}},pe={schema:`peercompute.ulg.mls-mpm-fused-resident-sequence.v0`,status:`fused-resident-sequence-executed`,engineBackend:`eshkol-sse1`,adapterSchema:C,multiLawSse1:!!(O||V.gate2Op),thermoBufferUpdated:!!F,residentArenaReused:U,gate2ReactionCount:p.reactionCount,gate12BundleFingerprint:p.fingerprint,precision:l,repWeight:Number(a.repWeight)||1,stepCount:o,internalPositionSubstepCount:o,storageGenerationDelta:1,committedPositionEpochDelta:1,physicsTickDelta:o,submissionMode:`single-terminal-submission`,commandSubmissionCount:1,submissionStepCounts:[o],maxSubstepsPerSubmission:null,presentationBoundaryCount:0,presentationBoundaryCompletedCount:0,presentationBoundaryFailureCount:0,presentationQosHostQueueFenceCount:0,logicalAuthorityPublicationCount:1,intermediateAuthorityPublicationCount:0,continuationOwnershipTransferDeferred:ce,submittedCleanupOwnership:se,submittedCleanupRegistrationCount:X,terminalLineageIdentity:Z},me={schema:`peercompute.ulg.mls-mpm-fused-resident-sequence-preflight.v0`,status:`fused-resident-sequence-preflight-ready`,sequenceRunnable:!0,exactTerminalLineageReady:!0,blockers:[],sidecarBlockers:[],engineBackend:`eshkol-sse1`},he={backend:`eshkol-sse1`,stepCount:o,nextParticleUploads:ue,nextParticleBufferMode:`resident-gpu-only`,readbackMode:_,fullParticleReadbackPerformed:!1,fullParticleReadbackFree:!0,residentContinuationReady:!0,mapAsyncCount:+!!A,readbackBytes:A?96:0,hostQueueFenceCount:0,submitWallMs:W,fusedResidentSequence:pe,...K?{polytopeAuditReceipt:K}:{},...a.retainOperator?{eshkolSse1Operator:V.op,sparseBrickDescriptor:oe}:{}};return{schema:r,backend:`eshkol-sse1`,engineBackend:`eshkol-sse1`,status:`resident-steps-executed`,stageGpuMs:null,gpuTimestampProfile:{status:`not-requested`},stepCount:o,completedStepCount:o,compactSummaryMode:e.compactSummaryMode||`none`,compactSummaryScope:e.compactSummaryScope||`full`,activeGridDispatchPlanRefreshMode:e.activeGridDispatchPlanRefreshMode||`none`,retainIntermediateSteps:!!e.retainIntermediateSteps,retainedIntermediateStepCount:0,retainedSteps:[],finalStep:he,stepSummaries:[],nextSphParticleState:de,nextMlsMpmParticleState:fe,nextParticleUploads:ue,nextResidentProductMass:null,nextParticleBufferMode:`resident-gpu-only`,readbackMode:_,fullParticleReadbackPerformed:!1,fullParticleReadbackFree:!0,residentContinuationReady:!0,mapAsyncCount:+!!A,readbackBytes:A?96:0,hostQueueFenceCount:0,renderStateReadbackAvailable:!1,fusedResidentSequence:pe,fusedResidentSequencePreflight:me,gpuAuthoritativeState:!0,gate12Bundle:p,...K?{polytopeAuditReceipt:K}:{},...a.retainOperator?{eshkolSse1Operator:V.op,sparseBrickDescriptor:oe}:{}}}export{U as a,L as i,w as n,V as r,C as t};