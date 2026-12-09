/**
 * @file ulg_material_abi.h
 * @brief Exact 128-byte ULG UnifiedMatRow GPU ABI + Quantum Materials Closure ABI.
 *
 * Byte-for-byte synchronized with:
 *   - `src/runtime/unified/unifiedAbi.js` (`UNIFIED_MAT_ROW_WGSL`, 32 f32 / 128 B)
 *   - `ulg-core/generated/mpm_f32.wgsl` (`struct UnifiedMatRow`)
 *   - `ulg-core/generated/mpm_sf64.wgsl` (`struct UnifiedMatRow`)
 *   - `ulg-core/generated/mpm_metal.metal` (`struct UnifiedMatRow`)
 *
 * Also defines `UlgQuantumMaterialSpec` and `UlgQuantumMaterialClosure` used to
 * bridge MoonLab v1.4.0 (DMFT Hubbard, Peotta-Torma flat-band superfluid weight,
 * QWZ Chern / Kane-Mele Z2 topology), TensorCore 0.2.0 (SO(3)/SU(2) Lie maps),
 * libirrep v1.4.0 (SO(3) Clebsch-Gordan tensor products & crystal point groups),
 * and Eshkol `.esk` constitutive law overrides into ULG's continuum runtime.
 */

#ifndef ULG_CORE_BRIDGES_ULG_MATERIAL_ABI_H
#define ULG_CORE_BRIDGES_ULG_MATERIAL_ABI_H

#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

#define ULG_UNIFIED_MAT_ROW_FLOATS 32u
#define ULG_UNIFIED_MAT_ROW_BYTES  128u
#define ULG_ESHKOL_LAW_BUF_BYTES   1024u

/**
 * Exact 128-byte (8 x vec4<f32>) GPU material row matching WGSL `UnifiedMatRow`.
 *
 * Lane mapping (strict SI units):
 *   mech[4]   = { rho0 [kg/m^3], K [Pa], G [Pa], yield_sigma [Pa] }
 *   thermo[4] = { T_melt [K], T_boil [K], cp [J/kg/K], k_th [W/m/K] }
 *   phase[4]  = { dh_fus [J/kg], dh_vap [J/kg], alpha_th [1/K], molar_mass [kg/mol] }
 *   em[4]     = { sigma_e [S/m], T_c_sc [K], B_c2 [T], J_c0 [A/m^2] }
 *   nuc[4]    = { sigma_a1 [m^2], sigma_f1 [m^2], sigma_a2 [m^2], sigma_f2 [m^2] }
 *   nuc2[4]   = { sigma_s12 [m^2], nu_fiss, E_fiss [J], n_atom_0 [m^-3] }
 *   pbr0[4]   = { albedo_r, albedo_g, albedo_b, metallic }
 *   pbr1[4]   = { f0_r, f0_g, f0_b, roughness }
 */
typedef struct UlgUnifiedMatRow {
    float mech[4];
    float thermo[4];
    float phase[4];
    float em[4];
    float nuc[4];
    float nuc2[4];
    float pbr0[4];
    float pbr1[4];
} UlgUnifiedMatRow;

#if defined(__STDC_VERSION__) && __STDC_VERSION__ >= 201112L
_Static_assert(sizeof(UlgUnifiedMatRow) == 128u,
               "UlgUnifiedMatRow must match ULG WGSL UnifiedMatRow (128 bytes)");
_Static_assert(offsetof(UlgUnifiedMatRow, mech) == 0u, "mech offset must be 0");
_Static_assert(offsetof(UlgUnifiedMatRow, thermo) == 16u, "thermo offset must be 16");
_Static_assert(offsetof(UlgUnifiedMatRow, phase) == 32u, "phase offset must be 32");
_Static_assert(offsetof(UlgUnifiedMatRow, em) == 48u, "em offset must be 48");
_Static_assert(offsetof(UlgUnifiedMatRow, nuc) == 64u, "nuc offset must be 64");
_Static_assert(offsetof(UlgUnifiedMatRow, nuc2) == 80u, "nuc2 offset must be 80");
_Static_assert(offsetof(UlgUnifiedMatRow, pbr0) == 96u, "pbr0 offset must be 96");
_Static_assert(offsetof(UlgUnifiedMatRow, pbr1) == 112u, "pbr1 offset must be 112");
#endif

/** Crystal point-group symmetry class enforced via libirrep + TensorCore SO(3). */
typedef enum UlgCrystalSymmetryGroup {
    ULG_SYM_SO3_ISOTROPIC = 0, /**< Continuous SO(3) isotropic frame-indifference */
    ULG_SYM_C4V           = 1, /**< Tetragonal / square lattice (|G| = 8) */
    ULG_SYM_D6            = 2, /**< Hexagonal / kagome / moire lattice (|G| = 12) */
    ULG_SYM_C3V           = 3, /**< Trigonal with vertical mirrors (|G| = 6) */
    ULG_SYM_D3            = 4, /**< Trigonal proper rotations only (|G| = 6) */
    ULG_SYM_TD            = 5, /**< Tetrahedral zincblende / diamond (|G| = 24) */
    ULG_SYM_OH            = 6, /**< Full cubic SC/BCC/FCC (|G| = 48) */
    ULG_SYM_O             = 7  /**< Chiral cubic proper-only (|G| = 24) */
} UlgCrystalSymmetryGroup;

/** Microscopic quantum + classical reference inputs for correlated material closure. */
typedef struct UlgQuantumMaterialSpec {
    /* 1. Strongly correlated Bethe-lattice Hubbard DMFT parameters (eV, eV^-1) */
    double hubbard_u_ev;          /**< On-site Hubbard repulsion U (eV), >= 0 */
    double hopping_t_ev;          /**< Nearest-neighbor hopping t (eV), > 0 (D = 2t) */
    double inv_temp_beta_inv_ev;  /**< Inverse temperature beta = 1/(kB*T) (eV^-1), > 0 */
    size_t n_matsubara;           /**< Matsubara frequency count (>= 16) */
    size_t dmft_max_iters;        /**< DMFT self-consistency iteration cap (>= 1) */

    /* 2. Flat-band quantum geometry & Qi-Wu-Zhang Chern topology parameters */
    double qwz_mass_m;            /**< QWZ mass parameter m (|m| < 2 -> |C| = 1) */
    double pairing_delta_ev;      /**< Superconducting pairing gap Delta (eV), >= 0 */
    size_t bz_nk_grid;            /**< Brillouin-zone mesh side Nk (>= 8) */

    /* 3. Optional Kane-Mele Z2 topological insulator parameters (set z2_nk_grid=0 to skip) */
    double kane_mele_t_ev;
    double kane_mele_lambda_so_ev;
    double kane_mele_lambda_r_ev;
    double kane_mele_lambda_v_ev;
    size_t z2_nk_grid;            /**< Even >= 8 to evaluate moonlab_kane_mele_z2, else 0 */

    /* 4. Bare classical lattice anchors (strict SI) renormalized by quantum closure */
    double rho0_kg_m3;            /**< Mass density rho0 (kg/m^3) */
    double bulk_modulus_bare_pa;  /**< Bare bulk modulus K_bare (Pa) */
    double shear_modulus_bare_pa; /**< Bare shear modulus G_bare (Pa) */
    double yield_bare_pa;         /**< Bare yield stress sigma_y (Pa) */
    double t_melt_k;              /**< Melting temperature T_melt (K) */
    double t_boil_k;              /**< Boiling temperature T_boil (K) */
    double cp_bare_j_kg_k;        /**< Bare lattice specific heat cp (J/kg/K) */
    double k_th_bare_w_m_k;       /**< Bare lattice phonon thermal cond k_th (W/m/K) */
    double dh_fus_j_kg;           /**< Latent heat of fusion (J/kg) */
    double dh_vap_j_kg;           /**< Latent heat of vaporization (J/kg) */
    double alpha_th_inv_k;        /**< Linear thermal expansion coefficient (1/K) */
    double molar_mass_kg_mol;     /**< Molar mass (kg/mol) */
    double sigma_e_bare_s_m;      /**< Bare Drude conductivity at Z=1 (S/m) */
    double n_atom_m3;             /**< Atomic number density (m^-3) */
    double lattice_const_m;       /**< Lattice spacing a0 (m) */

    /* 5. Symmetry & crystal-frame orientation */
    UlgCrystalSymmetryGroup crystal_symmetry;
    float rotation_omega[3];      /**< Crystal orientation generator omega in so(3) (rad) */
} UlgQuantumMaterialSpec;

/** Derived quantum-to-continuum closure, GPU row, stiffness tensor, and Eshkol law. */
typedef struct UlgQuantumMaterialClosure {
    /* DMFT Hubbard correlation outputs (from MoonLab moonlab_dmft_hubbard_bethe) */
    double dmft_quasiparticle_z;        /**< Quasiparticle weight Z in [0, 1] */
    double dmft_double_occupancy;       /**< <n_up n_dn> in [0, 0.25] */
    double dmft_spectral_dos_fermi;     /**< A(omega = 0) at Fermi level */
    double dmft_spectral_gap_ev;        /**< Correlation Mott-Hubbard gap E_g (eV) */
    double dmft_self_consistency_err;   /**< Final DMFT fixed-point residual */
    size_t dmft_iters_used;             /**< Actual DMFT iterations taken */
    bool   dmft_is_mott_insulator;      /**< True when Z < 0.15 (Mott collapse) */

    /* Flat-band quantum geometry & topology (MoonLab flatband_superfluid + qwz_chern + z2) */
    double flatband_chern_raw;          /**< Raw BZ-integrated Berry curvature / (2*pi) */
    int    qwz_chern_int;               /**< Exact integer Chern number C (FHS link vars) */
    int    z2_invariant;                /**< Kane-Mele Z2 in {0,1}, or -1 if skipped */
    double flatband_integrated_metric;  /**< (1/(2*pi)) int_BZ Tr[g(k)] d^2k */
    double superfluid_weight_geom_ev;   /**< Peotta-Torma D_s^{geom} (eV) */
    double superfluid_topo_bound_ev;    /**< Topological lower bound (2*Delta/pi)*|C| (eV) */

    /* SO(3) / crystal-symmetry-enforced orientation & 6x6 Voigt stiffness (Pa) */
    UlgCrystalSymmetryGroup crystal_symmetry;
    int    crystal_pg_order;            /**< Point-group order |G| (1 for continuous SO(3)) */
    double orientation_rot_3x3[9];      /**< Exact R in SO(3) from TensorCore tc_so3_exp */
    double so3_orthogonality_err;       /**< ||R^T R - I||_F */
    double so3_det;                     /**< det(R) = +1 */
    double stiffness_voigt_6x6[36];     /**< Crystal-projected, frame-rotated C_{IJ} (Pa) */
    double stiffness_symmetry_residual; /**< Max ||R_g C R_g^T - C|| / ||C|| after projection */

    /* Canonical 128-byte ULG GPU material row ready for SpatialWorld.materialBuf */
    UlgUnifiedMatRow mat_row;

    /* Valid Eshkol `.esk` constitutive-law override accepted by eshkol_mpm_emitter.c */
    char eshkol_law_source[ULG_ESHKOL_LAW_BUF_BYTES];
} UlgQuantumMaterialClosure;

/** Provide physically realistic default metallic correlated material spec. */
static inline UlgQuantumMaterialSpec ulg_quantum_material_spec_default(void) {
    UlgQuantumMaterialSpec s;
    s.hubbard_u_ev           = 1.2;
    s.hopping_t_ev           = 1.0;
    s.inv_temp_beta_inv_ev   = 20.0;
    s.n_matsubara            = 64u;
    s.dmft_max_iters         = 80u;
    s.qwz_mass_m             = -1.0;
    s.pairing_delta_ev       = 0.05;
    s.bz_nk_grid             = 32u;
    s.kane_mele_t_ev         = 1.0;
    s.kane_mele_lambda_so_ev = 0.2;
    s.kane_mele_lambda_r_ev  = 0.05;
    s.kane_mele_lambda_v_ev  = 0.1;
    s.z2_nk_grid             = 12u;
    s.rho0_kg_m3             = 8960.0;
    s.bulk_modulus_bare_pa   = 1.40e11;
    s.shear_modulus_bare_pa  = 4.80e10;
    s.yield_bare_pa          = 2.20e8;
    s.t_melt_k               = 1358.0;
    s.t_boil_k               = 2835.0;
    s.cp_bare_j_kg_k         = 385.0;
    s.k_th_bare_w_m_k        = 35.0;
    s.dh_fus_j_kg            = 2.05e5;
    s.dh_vap_j_kg            = 4.73e6;
    s.alpha_th_inv_k         = 1.65e-5;
    s.molar_mass_kg_mol      = 0.063546;
    s.sigma_e_bare_s_m       = 2.5e7;
    s.n_atom_m3              = 8.49e28;
    s.lattice_const_m        = 3.61e-10;
    s.crystal_symmetry       = ULG_SYM_OH;
    s.rotation_omega[0]      = 0.25f;
    s.rotation_omega[1]      = -0.40f;
    s.rotation_omega[2]      = 0.15f;
    return s;
}

#ifdef __cplusplus
}
#endif

#endif /* ULG_CORE_BRIDGES_ULG_MATERIAL_ABI_H */
