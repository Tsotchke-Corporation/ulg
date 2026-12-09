/**
 * @file dirac_ks_scf_dft.h
 * @brief ULG 2.0 Phase 3 — 4-Component Radial Dirac-Kohn-Sham Atomic Solver &
 *        3D SCF Plane-Wave DFT Crystal Solver linked live to TensorCore FP64
 *        (`tc_eigh_f64`) and `libirrep` (`IRREP_PG_OH`, `IRREP_PG_TD`).
 *
 * Pure C11 (`-std=c11 -O2 -Wall -Wextra -Werror`) implementing:
 *   1. Coupled 4-component radial Dirac-Kohn-Sham solver (G(r), F(r) spinors,
 *      c = 137.035999084 a.u., radial Poisson Green's function Hartree potential,
 *      Perdew-Zunger 1981 LDA XC, Anderson/Pulay DIIS mixing) for H, He, Cu, etc.
 *   2. Exact O_h / T_d irreducible Brillouin zone (IBZ) k-point symmetry reduction
 *      via `libirrep` (`irrep_pg_table_build`, `irrep_pg_order`, `irrep_pg_element`)
 *      with exact space-group symmetrization (both centrosymmetric and non-centrosymmetric).
 *   3. Self-consistent 3D Plane-Wave Kohn-Sham DFT using LIVE `libtensorcore`
 *      `tc_eigh_f64` (< 1e-12 eigensolver residual) and Kerker-Pulay DIIS for:
 *        - Diamond-cubic Si (centrosymmetric O_h, real symmetric H(k))
 *        - FCC Cu (centrosymmetric O_h, real symmetric H(k))
 *        - Zincblende GaAs (non-centrosymmetric T_d, complex Hermitian H(k) via
 *          exact 2N x 2N real-symmetric block lift [[Re H, -Im H], [Im H, Re H]])
 *        - Ferromagnetic BCC Fe (collinear LSDA PZ81 spin polarization + nonlocal
 *          l=2 3d Kleinman-Bylander / variational Hund-Stoner channel -> nonzero mu_B).
 */

#ifndef ULG_CORE_DIRAC_KS_SCF_DFT_H
#define ULG_CORE_DIRAC_KS_SCF_DFT_H

#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

#define DIRAC_KS_C_AU       137.035999084
#define DIRAC_KS_MAX_ORBS   16

typedef struct DiracOrbitalResult {
    int n;
    int kappa;
    int l;
    double j;
    double occ;
    double eigenvalue_ha;
    double norm_err;
} DiracOrbitalResult;

typedef struct DiracAtomResult {
    int Z;
    double c_light;
    int use_xc_hartree;
    int converged;
    int scf_iters;
    double scf_residual_ha;
    double total_energy_ha;
    double sum_eig_ha;
    double hartree_energy_ha;
    double xc_energy_ha;
    int num_orbitals;
    DiracOrbitalResult orbitals[DIRAC_KS_MAX_ORBS];
} DiracAtomResult;

typedef struct IbzKPoint {
    double frac[3];
    double cart[3];
    double weight;
    int multiplicity;
} IbzKPoint;

typedef struct IbzMeshResult {
    int nk;
    int total_kpts;
    int ibz_count;
    int pg_order;
    int pg_num_irreps;
    double weight_sum;
    IbzKPoint* kpts;
    double sym_ops[48][9];
} IbzMeshResult;

typedef enum PwCrystalKind {
    PW_CRYSTAL_DIAMOND_SI      = 0,
    PW_CRYSTAL_FCC_CU          = 1,
    PW_CRYSTAL_ZINCBLENDE_GAAS = 2,
    PW_CRYSTAL_BCC_FE          = 3
} PwCrystalKind;

typedef struct PwScfConfig {
    PwCrystalKind crystal;
    double a_bohr;
    double ecut_ha;
    int nk_grid;
    int shift_mp;
    int fft_n;
    double smear_ha;
    int max_scf_iters;
    double density_tol;
    int spin_polarized;         /**< 0 = unpolarized LDA, 1 = collinear LSDA (n_up, n_down) */
    double init_mag_mu_b;       /**< Initial spin moment seed (mu_B); 0 uses crystal default when spin_polarized=1 */
} PwScfConfig;

typedef struct PwScfResult {
    int converged;
    int scf_iters;
    double final_density_residual;
    int num_pw;
    int total_kpts;
    int ibz_kpts;
    int pg_order;
    int sym_ops_verified;
    double ibz_weight_sum;
    double struct_factor_sym_err;
    int tc_eigh_calls;
    double tc_max_eig_residual;
    char tc_device_name[128];
    double total_energy_ha;
    double kinetic_ha;
    double local_ion_ha;
    double hartree_ha;
    double xc_ha;
    double ewald_ha;
    double fermi_ha;
    double vbm_ha;
    double cbm_ha;
    double band_gap_ha;
    double total_electrons_check;
    int used_complex_hermitian; /**< 1 if 2N x 2N complex Hermitian lift solved via tc_eigh_f64 */
    double max_imag_vion_g;     /**< max |Im(V_ion(G))| proving non-centrosymmetric complex H(k) */
    double max_imag_density_g;  /**< max |Im(n(G))| at SCF convergence */
    int spin_polarized;         /**< 1 if collinear LSDA spin polarization was active */
    double total_mag_mu_b;      /**< Converged net spin magnetization (N_up - N_down) in mu_B */
    double abs_mag_mu_b;        /**< Integrated |n_up(r) - n_down(r)| d^3r in mu_B */
    double n_up_electrons;      /**< Converged spin-up electrons */
    double n_down_electrons;    /**< Converged spin-down electrons */
    double exchange_splitting_ha; /**< Mean LSDA exchange splitting <v_xc_dn - v_xc_up> in Ha */
} PwScfResult;

/* Perdew-Zunger 1981 unpolarized LDA exchange-correlation energy density & potential */
double dirac_ks_pz81_xc(double n, double* out_vxc);

/* Perdew-Zunger 1981 collinear spin-polarized LSDA exchange-correlation (von Barth-Hedin interpolation) */
double dirac_ks_pz81_lsda_xc(double n_up, double n_dn, double* out_vxc_up, double* out_vxc_dn);

/* Exact analytical relativistic Dirac 1s_1/2 binding energy for hydrogenic ion Z */
double dirac_ks_exact_hydrogen_1s(int Z, double c_light);

/* Solve radial 4-component Dirac-Kohn-Sham atom (Z in {1, 2, 29}, or general Z <= 36) */
int dirac_ks_solve_atom(
    int Z,
    double c_light,
    int use_xc_hartree,
    int max_scf_iters,
    double tol_ha,
    DiracAtomResult* out
);

/* Reduce nk x nk x nk Monkhorst-Pack FCC Brillouin zone mesh using live libirrep IRREP_PG_OH */
int ibz_reduce_fcc_oh(int nk, double a_bohr, int shift_mp, IbzMeshResult* out);

/* Reduce general cubic/FCC/BCC Brillouin zone mesh via live libirrep IRREP_PG_OH or IRREP_PG_TD */
int ibz_reduce_lattice(
    int nk,
    const double A[3][3],
    const double B[3][3],
    int use_td_pg,
    int use_time_reversal,
    int shift_mp,
    IbzMeshResult* out
);

void ibz_mesh_free(IbzMeshResult* mesh);

/* Exact complex Hermitian N x N eigensolver via live TensorCore tc_eigh_f64
 * (2N x 2N real-symmetric block lift + cluster-aware pivoted complex MGS) */
int dirac_ks_hermitian_eigh_f64(
    int n,
    const double* H_re,
    const double* H_im,
    double* W_out,
    double* V_re_out,
    double* V_im_out,
    double* out_tc_residual
);

/* Solve 3D SCF Plane-Wave DFT crystal (Si, Cu, Zincblende GaAs, BCC Fe) via live TensorCore tc_eigh_f64 + libirrep */
int pw_scf_dft_solve_crystal(const PwScfConfig* cfg, PwScfResult* out);

#ifdef __cplusplus
}
#endif

#endif /* ULG_CORE_DIRAC_KS_SCF_DFT_H */
