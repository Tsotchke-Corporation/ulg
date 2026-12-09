/**
 * @file ulg_rtl_physics_cosim.h
 * @brief Cycle-Coupled RTL <-> ULG 3D Thermal / Stray-Dipole / Thermoelastic Strain
 *        Co-Simulation linking LIVE SbNN RTL Twins (`vmtj_pbit_cell.c` and
 *        `photonic_herald_fsm.c`).
 */

#ifndef ULG_CORE_BRIDGES_ULG_RTL_PHYSICS_COSIM_H
#define ULG_CORE_BRIDGES_ULG_RTL_PHYSICS_COSIM_H

#include "rtl_twin/photonic_herald_fsm.h"
#include "rtl_twin/vmtj_pbit_cell.h"

#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

#define ULG_RTL_MAX_PBITS 16

/** Configuration for cycle-accurate RTL <-> 3D ULG thermal/strain co-simulation. */
typedef struct UlgRtlCosimConfig {
    int      nx, ny, nz;                /**< 3D ULG finite-volume thermal/strain grid */
    double   dx_m;                      /**< Grid cell pitch (m) */
    double   dt_cycle_s;                /**< RTL clock cycle period (s) */
    double   t_ambient_k;               /**< Ambient / heat-sink temperature (K) */
    double   rho_cp_j_m3k;              /**< Volumetric heat capacity rho * c_p (J/(m^3*K)) */
    double   k_thermal_w_mk;            /**< Thermal conductivity k (W/(m*K)) */
    double   h_sink_w_m3k;              /**< Volumetric heat-sink cooling coeff (W/(m^3*K)) */
    double   alpha_th_inv_k;            /**< Linear thermal expansion coeff (1/K) */
    double   young_modulus_pa;          /**< Elastic modulus E (Pa) */
    double   poisson_nu;                /**< Poisson ratio nu */
    int      num_pbits;                 /**< Number of live vMTJ p-bit cells (1..16) */
    int8_t   nominal_v_bias;            /**< Nominal vMTJ bias code [-127, 127] */
    double   pbit_switch_energy_j;      /**< Joule energy dissipated per vMTJ toggle (J) */
    double   laser_pump_power_w;        /**< Absorbed photonic pump power when pump_enable=1 (W) */
    double   thermal_bias_beta_inv_k;   /**< Thermal barrier softening coeff on effective bias (1/K) */
    double   strain_bias_gain;          /**< Piezomagnetic strain-to-bias coupling */
    double   base_spad_coinc_prob;      /**< Unperturbed SPAD coincidence probability per wait cycle */
    double   thermal_detune_inv_k2;     /**< Cavity thermal detuning coeff (1/K^2) */
    double   strain_detune_coeff;       /**< Cavity strain detuning coeff */
    double   pbit_moment_am2;           /**< Magnetic dipole moment per vMTJ cell (A*m^2) */
    double   stray_probe_dist_m;        /**< Distance from p-bit array to victim qubit (m) */
    uint32_t seed;                      /**< Deterministic seed for vMTJ cells + SPAD arrival */
} UlgRtlCosimConfig;

/** Per-cycle snapshot emitted by `ulg_rtl_cosim_step_cycle`. */
typedef struct UlgRtlCycleTelemetry {
    uint64_t cycle_index;
    uint32_t pbit_toggles;
    uint8_t  pump_enable;
    uint8_t  bell_committed;
    uint16_t fsm_retry_count;
    int8_t   effective_v_bias;
    double   hotspot_temp_k;
    double   mean_temp_k;
    double   hotspot_strain;
    double   hotspot_stress_pa;
    double   stray_dipole_b_tesla;
    double   effective_coinc_prob;
} UlgRtlCycleTelemetry;

/** Live co-simulation handle owning RTL twins + 3D ULG thermal/strain field. */
typedef struct UlgRtlPhysicsCosim {
    UlgRtlCosimConfig cfg;
    vmtj_pbit_cell_t  pbits[ULG_RTL_MAX_PBITS];
    uint8_t           prev_pbit_out[ULG_RTL_MAX_PBITS];
    ph_fsm_t          herald_fsm;
    double*           temp_grid_k;
    double*           temp_scratch_k;
    size_t            n_cells;
    size_t            hotspot_idx;
    uint64_t          cycle_count;
    uint64_t          total_pbit_toggles;
    uint64_t          total_pump_cycles;
    uint64_t          total_bells_committed;
    uint64_t          spad_rng;
} UlgRtlPhysicsCosim;

/** Populate physically grounded defaults (1 ns cycle, Si/Nb photonic+vMTJ chiplet). */
UlgRtlCosimConfig ulg_rtl_cosim_config_default(void);

/** Initialize co-simulation state, allocating 3D grid and resetting live RTL twins. */
int ulg_rtl_cosim_init(UlgRtlPhysicsCosim* sim, const UlgRtlCosimConfig* cfg);

/** Free 3D grid allocations owned by `sim`. */
void ulg_rtl_cosim_free(UlgRtlPhysicsCosim* sim);

/**
 * Advance coupled RTL twins + 3D ULG thermal/stray-dipole/thermoelastic PDE by
 * exactly one deterministic clock cycle.
 */
int ulg_rtl_cosim_step_cycle(
    UlgRtlPhysicsCosim* sim,
    uint8_t rst_n,
    uint8_t pbit_sample_en,
    uint8_t herald_start,
    UlgRtlCycleTelemetry* out_telem
);

#ifdef __cplusplus
}
#endif

#endif /* ULG_CORE_BRIDGES_ULG_RTL_PHYSICS_COSIM_H */
