/**
 * @file dirac_ks_scf_dft.h
 * @brief ULG 2.0 Step 5 — 4-Component Radial Dirac-Kohn-Sham Atomic Solver &
 *        3D SCF Plane-Wave DFT Crystal Solver linked live to TensorCore and libirrep.
 *
 * Pure C11 (`-std=c11 -O2 -Wall -Wextra -Werror`) implementing:
 *   1. Coupled 4-component radial Dirac-Kohn-Sham solver (G(r), F(r) spinors,
 *      c = 137.035999084 a.u., radial Poisson Green's function Hartree potential,
 *      Perdew-Zunger 1981 LDA XC, Anderson/Pulay DIIS mixing) for H, He, Cu.
 *   2. Exact O_h irreducible Brillouin zone (IBZ) k-point symmetry reduction via
 *      `libirrep` (`irrep_pg_table_build(IRREP_PG_OH)`, `irrep_pg_order`,
 *      `irrep_pg_element`) with exact nonsymmorphic space-group symmetrization.
 *   3. Self-consistent 3D Plane-Wave Kohn-Sham DFT for diamond-cubic Si
 *      (a = 10.26 a.u.) and FCC Cu (a = 6.83 a.u.) using live `libtensorcore`
 *      `tc_eigh_f32` + FP64 Rayleigh-Ritz Jacobi refinement and Pulay DIIS.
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
    PW_CRYSTAL_DIAMOND_SI = 0,
    PW_CRYSTAL_FCC_CU = 1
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
} PwScfResult;

/* Perdew-Zunger 1981 unpolarized LDA exchange-correlation energy density & potential */
double dirac_ks_pz81_xc(double n, double* out_vxc);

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
void ibz_mesh_free(IbzMeshResult* mesh);

/* Solve 3D SCF Plane-Wave DFT crystal (Diamond Si or FCC Cu) using live TensorCore + libirrep */
int pw_scf_dft_solve_crystal(const PwScfConfig* cfg, PwScfResult* out);

#ifdef __cplusplus
}
#endif

#endif /* ULG_CORE_DIRAC_KS_SCF_DFT_H */
