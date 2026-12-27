// Canonical Single-Source-of-Truth Binary ABI for ULG's Unified First-Principles GPU Engine
// (`src/runtime/unified/unifiedAbi.js`).
//
// EVERY physics operator AND the unified WebGPU renderer import their WGSL struct
// definitions and byte strides directly from this module. It is structurally impossible
// for a physics producer and a renderer consumer to disagree on struct byte layouts.

export const ULG_UNIFIED_ABI_SCHEMA = 'ulg.unified.abi.v1';

// Exact byte strides (all 16-byte vec4 aligned)
export const UNIFIED_MAT_ROW_FLOATS = 32;
export const UNIFIED_MAT_ROW_BYTES = 128; // 8 x vec4<f32>

export const UNIFIED_SOLID_NODE_FLOATS = 16;
export const UNIFIED_SOLID_NODE_BYTES = 64; // 4 x vec4<f32>

export const UNIFIED_SHELL_ELEM_FLOATS = 20;
export const UNIFIED_SHELL_ELEM_BYTES = 80; // 2 x vec4<u32> + 3 x vec4<f32>

export const UNIFIED_FLUID_CELL_FLOATS = 16;
export const UNIFIED_FLUID_CELL_BYTES = 64; // 4 x vec4<f32>

export const UNIFIED_EM_CELL_FLOATS = 12;
export const UNIFIED_EM_CELL_BYTES = 48; // 3 x vec4<f32>

export const UNIFIED_NEUTRON_CELL_FLOATS = 16;
export const UNIFIED_NEUTRON_CELL_BYTES = 64; // 4 x vec4<f32>

export const UNIFIED_BEAM_PARTICLE_FLOATS = 12;
export const UNIFIED_BEAM_PARTICLE_BYTES = 48; // 3 x vec4<f32>

export const UNIFIED_TRACER_FLOATS = 8;
export const UNIFIED_TRACER_BYTES = 32; // 2 x vec4<f32>

export const UNIFIED_MPM_PARTICLE_FLOATS = 32;
export const UNIFIED_MPM_PARTICLE_BYTES = 128; // 8 x vec4<f32>

export const UNIFIED_MPM_META_U32S = 4;
export const UNIFIED_MPM_META_BYTES = 16; // 1 x vec4<u32>

export const UNIFIED_MPM_GEOM_FLOATS = 8;
export const UNIFIED_MPM_GEOM_BYTES = 32; // 2 x vec4<f32> (half_ext_kind, orient_rmid)

export const UNIFIED_MPM_BOND_WORDS = 8;
export const UNIFIED_MPM_BOND_BYTES = 32; // vec4<u32> (a, b, flags, packed deg_a|deg_b<<16) + vec4<f32> (L0, area, plastic, dmg)

export const UNIFIED_MPM_XPBD_ACCUM_WORDS = 8;
export const UNIFIED_MPM_XPBD_ACCUM_BYTES = 32; // 8 x atomic<u32> per particle

export const UNIFIED_MPM_MELT_VOXEL_WORDS = 4;
export const UNIFIED_MPM_MELT_VOXEL_BYTES = 16; // 4 x atomic<u32> (phi, phi*T, max_mat_packed, cutaway)

export const UNIFIED_MPM_GRID_NODE_WORDS = 8;
export const UNIFIED_MPM_GRID_NODE_BYTES = 32; // 8 x atomic<u32> (IEEE-754 f32 CAS words + u32 flags)

export const UNIFIED_SOLID_VOXEL_FLOATS = 32;
export const UNIFIED_SOLID_VOXEL_BYTES = 128; // 8 x vec4<f32> (occ_ids, vel_t, em_prop, mag_coil, coil_sb, surf_n, fus_fuel, fus_ext)

export const UNIFIED_WRENCH_WORDS = 8;
export const UNIFIED_WRENCH_BYTES = 32; // 8 x atomic<u32> IEEE-754 f32 CAS (fx,fy,fz, tx,ty,tz, field_heat_w, contact_heat_w)

// Shared WGSL struct definitions imported identically by all compute and render shaders
export const UNIFIED_MAT_ROW_WGSL = /* wgsl */ `
struct UnifiedMatRow {
  mech: vec4<f32>,    // x = rho0 (kg/m^3), y = K (Pa), z = G (Pa), w = yield_sigma (Pa)
  thermo: vec4<f32>,  // x = T_melt (K), y = T_boil (K), z = cp (J/kg/K), w = k_th (W/m/K)
  phase: vec4<f32>,   // x = dh_fus (J/kg), y = dh_vap (J/kg), z = alpha_th (1/K), w = molar_mass (kg/mol)
  em: vec4<f32>,      // x = sigma_e (S/m), y = T_c_sc (K), z = B_c2 (T), w = J_c0 (A/m^2)
  nuc: vec4<f32>,     // x = sigma_a1 (m^2), y = sigma_f1 (m^2), z = sigma_a2 (m^2), w = sigma_f2 (m^2)
  nuc2: vec4<f32>,    // x = sigma_s12 (m^2), y = nu_fiss, z = E_fiss (J), w = n_atom_0 (m^-3)
  pbr0: vec4<f32>,    // xyz = albedo_linear, w = metallic
  pbr1: vec4<f32>,    // xyz = f0_rgb, w = roughness
};
`;

export const UNIFIED_SOLID_ABI_WGSL = /* wgsl */ `
struct UnifiedSolidNode {
  rest_m: vec4<f32>,  // xyz = rest position (m), w = inv_mass (1/kg; 0 = Dirichlet pinned)
  disp_t: vec4<f32>,  // xyz = displacement u (m), w = nodal temperature (K)
  vel_bc: vec4<f32>,  // xyz = velocity v (m/s), w = bc_flags (0=free, 1=fixed, 2=radial_slide, 4=axial_slide)
  acc_h: vec4<f32>,   // xyz = acceleration a (m/s^2), w = nodal specific enthalpy (J/kg)
};

struct UnifiedShellElem {
  nodes_mat: vec4<u32>, // x = n0, y = n1, z = n2, w = mat_id | (role << 8) | (flags << 16)
  adj_nodes: vec4<u32>, // x = opp0, y = opp1, z = opp2 (0xffffffffu on free edge), w = elem_id
  geom0: vec4<f32>,     // x = thickness (m), y = rest_area (m^2), z = rest_dihedral0 (rad), w = rest_dihedral1 (rad)
  geom1: vec4<f32>,     // x = rest_dihedral2 (rad), y = T_ref (K), z = rest_mass (kg), w = intact_01 (1=intact, 0=breached)
  state: vec4<f32>,     // x = von_mises (Pa), y = eq_plast_strain, z = damage_01, w = elem_temp (K)
};
`;

export const UNIFIED_FLUID_ABI_WGSL = /* wgsl */ `
struct UnifiedFluidCell {
  cons0: vec4<f32>, // x = rho (kg/m^3), y = mom_x (kg/m^2/s), z = mom_y, w = mom_z
  cons1: vec4<f32>, // x = E_tot (J/m^3), y = rho_s0 (vapor/gas), z = rho_s1 (fuel/O2), w = rho_s2 (CO2/H2)
  prim: vec4<f32>,  // x = pressure (Pa), y = temperature (K), z = phase_frac (vapor quality or liquid melt frac), w = wall_open_01
  aux: vec4<f32>,   // x = wall_temp (K), y = wall_h_conv (W/m^2/K), z = q_vol_source (W/m^3), w = wall_area_per_vol (1/m)
};

struct ActiveGridHeader {
  dims: vec4<u32>,     // x = nx, y = ny, z = nz, w = cell_count
  origin_dt: vec4<f32>,// xyz = domain_min (m), w = dt (s)
  spacing_g: vec4<f32>,// xyz = dx, dy, dz (m), w = gravity_y (m/s^2)
  mode_p: vec4<f32>,   // x = eos_mode (0=IAPWS_H2O, 1=IDEAL_GAS_CHEM, 2=FLIBE_MELT), y = p_ambient (Pa), z = t_ambient (K), w = sim_time (s)
};
`;

export const UNIFIED_EM_ABI_WGSL = /* wgsl */ `
struct UnifiedEmCell {
  b_psi: vec4<f32>, // xyz = B (Tesla), w = Dedner GLM psi (T*m/s)
  j_eta: vec4<f32>, // xyz = J (A/m^2), w = Spitzer resistivity eta (Ohm*m)
  te_ti: vec4<f32>, // x = T_e (eV), y = T_i (eV), z = n_e (m^-3), w = n_impurity (m^-3)
};
`;

export const UNIFIED_NEUTRON_ABI_WGSL = /* wgsl */ `
struct UnifiedNeutronCell {
  phi_p: vec4<f32>, // x = phi_1 fast (m^-2 s^-1), y = phi_2 thermal (m^-2 s^-1), z = q_fiss (W/m^3), w = k_inf_local
  prec0: vec4<f32>, // Keepin delayed precursor groups 1..4 (m^-3)
  prec1: vec4<f32>, // x = C5, y = C6, z = N_I135 (m^-3), w = N_Xe135 (m^-3)
  comp: vec4<f32>,  // x = N_fissile (m^-3), y = N_fertile (m^-3), z = N_poison (m^-3), w = control_rod_frac (0..1)
};
`;

export const UNIFIED_BEAM_ABI_WGSL = /* wgsl */ `
// Canonical 6D relativistic accelerator coordinates in strict SI:
//   pos6d = (x [m], px [rad], y [m], py [rad])
//   long6d = (z [m], delta = dP/P0, s_ring [m], alive [1/0])
//   stats = (turns, step_lost_energy_j, rad_loss_ev, cum_lost_energy_j)
struct UnifiedBeamParticle {
  pos6d: vec4<f32>,
  long6d: vec4<f32>,
  stats: vec4<f32>,
};
`;

export const UNIFIED_TRACER_ABI_WGSL = /* wgsl */ `
struct UnifiedTracer {
  pos_t: vec4<f32>,  // xyz = position (m), w = temperature (K) or energy (keV)
  vel_k: vec4<f32>,  // xyz = velocity (m/s), w = species/kind tag
};
`;

export const UNIFIED_MPM_ABI_WGSL = /* wgsl */ `
struct UnifiedMpmParticle {
  pos_m: vec4<f32>,  // xyz = world position (m), w = mass_kg (<= 0 means inactive spare slot)
  vel_v0: vec4<f32>, // xyz = velocity (m/s), w = rest volume V0 (m^3)
  f0_j: vec4<f32>,   // xyz = deformation gradient F col 0, w = det(F) = J
  f1_ep: vec4<f32>,  // xyz = deformation gradient F col 1, w = equivalent plastic strain
  f2_r: vec4<f32>,   // xyz = deformation gradient F col 2, w = visual sphere radius (m)
  c0_mf: vec4<f32>,  // xyz = APIC C col 0 (1/s), w = Stefan melt fraction in [0, 1]
  c1_dm: vec4<f32>,  // xyz = APIC C col 1 (1/s), w = continuum fracture damage in [0, 1]
  c2_t: vec4<f32>,   // xyz = APIC C col 2 (1/s), w = temperature (K)
};

struct UnifiedMpmMeta {
  mat_id: u32,          // index into UnifiedMatRow (Gate 1-2 derived bank)
  body_id: u32,         // logical body ID (0=primary structural body, 1..3=assemblies, 4+=ruptured shell debris)
  flags: u32,           // bit0=pinned, bit2=fission_heated, bit3=ext_heat_flux_receiver, bit4=honor_cutaway
  source_elem_idx: u32, // 0xffffffffu for pre-seeded continuum bodies, else source UnifiedShellElem index
};

struct UnifiedMpmCellGeom {
  half_ext: vec4<f32>,  // xyz = rest local half-extents (box: hx,hy,hz; cyl_wedge: dr/2,dy/2,dth/2; col: r,hy,r), w = shape_kind (0=box, 1=cyl_wedge, 2=cyl_col)
  orient: vec4<f32>,    // xyz = rest local radial/u unit axis, w = r_mid for cyl_wedge (else 0)
};

struct UnifiedMpmBond {
  ij_flags: vec4<u32>,  // x = idx_a, y = idx_b, z = flags (bit0=intact, bit1=diagonal), w = (deg_a & 0xffff) | ((deg_b & 0xffff) << 16)
  rest: vec4<f32>,      // x = rest_len_m, y = area_eff_m2, z = plastic_stretch_m, w = damage_01
};
`;

// Compute-only header struct containing atomic counters (kept separate from graphics WGSL stages!)
export const UNIFIED_MPM_HEADER_WGSL = /* wgsl */ `
struct UnifiedMpmHeader {
  active_count: atomic<u32>,
  capacity: u32,
  spawned_count: atomic<u32>,
  pad: u32,
};
`;

// Shared solid-component-to-ActiveGrid3D rasterized voxel ABI consumed by ALL canonical GPU operators
export const UNIFIED_SOLID_VOXEL_WGSL = /* wgsl */ `
struct UnifiedSolidVoxel {
  occ_ids: vec4<f32>,  // x = solid_frac (0/1), y = body_idx (-1 open), z = sub_idx (-1 open), w = mat_idx
  vel_t: vec4<f32>,    // xyz = solid vel v(x) (m/s), w = solid temp (K)
  em_prop: vec4<f32>,  // x = sigma_eff (S/m), y = std_pot_v (E0), z = em_flag (1 electrolyte / 0 normal / -1 SC), w = cavity_fill_id
  mag_coil: vec4<f32>, // xyz = world remanent M (T), w = relative permeability mu_r
  coil_sb: vec4<f32>,  // xyz = world coil loop current density J_coil (A/m^2), w = seebeck_v_k (V/K)
  surf_n: vec4<f32>,   // xyz = world outward solid surface normal, w = valid (1/0)
  fus_fuel: vec4<f32>, // x = n_D/n_e, y = n_T/n_e, z = n_He3/n_e, w = condensed_ne_e20 (10^20 m^-3; 0 if non-fusing)
  fus_ext: vec4<f32>,  // x = n_Li6/n_e, y = n_B11/n_e, z = n_H1/n_e, w = macro_sig_Li6_th_m1 (1/m)
};
`;

export const GPU_BUFFER_USAGE = Object.freeze({
  MAP_READ: 0x0001,
  MAP_WRITE: 0x0002,
  COPY_SRC: 0x0004,
  COPY_DST: 0x0008,
  INDEX: 0x0010,
  VERTEX: 0x0020,
  UNIFORM: 0x0040,
  STORAGE: 0x0080,
  INDIRECT: 0x0100
});
