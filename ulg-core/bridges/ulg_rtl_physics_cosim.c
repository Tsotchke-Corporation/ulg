/**
 * @file ulg_rtl_physics_cosim.c
 * @brief Cycle-Coupled RTL <-> ULG 3D Thermal / Stray-Dipole / Thermoelastic Strain
 *        Co-Simulation linking LIVE SbNN `vmtj_pbit_cell.c` & `photonic_herald_fsm.c`.
 */

#include "ulg_rtl_physics_cosim.h"

#include <math.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>

static const double ULG_MU0_OVER_2PI = 2.0e-7; /* mu_0 / (2*pi) (T*m/A) */

static uint64_t cosim_rng_next(uint64_t* s) {
    uint64_t z = (*s += 0x9e3779b97f4a7c15ULL);
    z = (z ^ (z >> 30)) * 0xbf58476d1ce4e5b9ULL;
    z = (z ^ (z >> 27)) * 0x94d049bb133111ebULL;
    return z ^ (z >> 31);
}

static double cosim_rng_uniform(uint64_t* s) {
    return (double)(cosim_rng_next(s) >> 11) * (1.0 / 9007199254740992.0);
}

static uint32_t vmtj_cell_seed(uint32_t base_seed, int i) {
    uint32_t s = base_seed ^ (0x9E3779B9u * (uint32_t)(i + 1));
    if (s == 0u) {
        s = 0xC0FFEE12u ^ (0x6C62272Eu * (uint32_t)(i + 1));
    }
    return s;
}

static int8_t clamp_i8(double v) {
    if (!isfinite(v)) return (int8_t)0;
    if (v <= -127.0) return (int8_t)-127;
    if (v >= 127.0) return (int8_t)127;
    long long r = llround(v);
    if (r < -127LL) r = -127LL;
    if (r > 127LL) r = 127LL;
    return (int8_t)r;
}

UlgRtlCosimConfig ulg_rtl_cosim_config_default(void) {
    UlgRtlCosimConfig c;
    memset(&c, 0, sizeof(c));
    c.nx = 6;
    c.ny = 6;
    c.nz = 4;
    c.dx_m = 5.0e-6;                  /* 5 um chiplet finite-volume voxel */
    c.dt_cycle_s = 1.0e-9;            /* 1 ns clock (1 GHz RTL domain) */
    c.t_ambient_k = 300.0;            /* 300 K ambient substrate */
    c.rho_cp_j_m3k = 1.65e6;          /* Silicon volumetric heat capacity */
    c.k_thermal_w_mk = 130.0;         /* Silicon thermal conductivity */
    c.h_sink_w_m3k = 6.0e13;          /* Microchannel / substrate thermal sink coupling */
    c.alpha_th_inv_k = 2.6e-6;        /* Si linear thermal expansion coeff (1/K) */
    c.young_modulus_pa = 1.30e11;     /* Si Young's modulus (Pa) */
    c.poisson_nu = 0.28;
    c.num_pbits = 8;
    c.nominal_v_bias = 12;
    c.pbit_switch_energy_j = 1.8e-12; /* 1.8 pJ per vMTJ toggle */
    c.laser_pump_power_w = 1.2e-2;    /* 12 mW absorbed photonic herald pump */
    c.thermal_bias_beta_inv_k = 0.04; /* Bias softening per K temperature rise */
    c.strain_bias_gain = 1.2e4;       /* Piezomagnetic strain-to-bias coupling */
    c.base_spad_coinc_prob = 0.35;
    c.thermal_detune_inv_k2 = 0.015;
    c.strain_detune_coeff = 2.5e3;
    c.pbit_moment_am2 = 2.5e-16;      /* vMTJ free-layer magnetic moment (A*m^2) */
    c.stray_probe_dist_m = 2.0e-6;    /* 2 um separation to neighbor device */
    c.seed = 0x13579BDFu;
    return c;
}

static size_t cell_idx(const UlgRtlCosimConfig* c, int x, int y, int z) {
    return ((size_t)x * (size_t)c->ny + (size_t)y) * (size_t)c->nz + (size_t)z;
}

static int validate_cosim_config(const UlgRtlCosimConfig* cfg, size_t* out_n_cells) {
    if (!cfg ||
        cfg->nx < 3 || cfg->ny < 3 || cfg->nz < 3 ||
        cfg->num_pbits < 1 || cfg->num_pbits > ULG_RTL_MAX_PBITS) {
        return -1;
    }

    size_t nx_u = (size_t)cfg->nx;
    size_t ny_u = (size_t)cfg->ny;
    size_t nz_u = (size_t)cfg->nz;
    if (nx_u > SIZE_MAX / ny_u) return -1;
    size_t nxy = nx_u * ny_u;
    if (nxy > SIZE_MAX / nz_u) return -1;
    size_t n_cells = nxy * nz_u;
    if (n_cells > SIZE_MAX / sizeof(double)) return -1;

    if (!isfinite(cfg->dx_m) || cfg->dx_m <= 0.0 ||
        !isfinite(cfg->dt_cycle_s) || cfg->dt_cycle_s <= 0.0 ||
        !isfinite(cfg->t_ambient_k) || cfg->t_ambient_k <= 0.0 ||
        !isfinite(cfg->rho_cp_j_m3k) || cfg->rho_cp_j_m3k <= 0.0 ||
        !isfinite(cfg->k_thermal_w_mk) || cfg->k_thermal_w_mk < 0.0 ||
        !isfinite(cfg->h_sink_w_m3k) || cfg->h_sink_w_m3k < 0.0 ||
        !isfinite(cfg->alpha_th_inv_k) ||
        !isfinite(cfg->young_modulus_pa) || cfg->young_modulus_pa < 0.0 ||
        !isfinite(cfg->poisson_nu) || cfg->poisson_nu < 0.0 || cfg->poisson_nu >= 0.5 ||
        !isfinite(cfg->pbit_switch_energy_j) || cfg->pbit_switch_energy_j < 0.0 ||
        !isfinite(cfg->laser_pump_power_w) || cfg->laser_pump_power_w < 0.0 ||
        !isfinite(cfg->thermal_bias_beta_inv_k) ||
        !isfinite(cfg->strain_bias_gain) ||
        !isfinite(cfg->base_spad_coinc_prob) ||
        cfg->base_spad_coinc_prob < 0.0 || cfg->base_spad_coinc_prob > 1.0 ||
        !isfinite(cfg->thermal_detune_inv_k2) || cfg->thermal_detune_inv_k2 < 0.0 ||
        !isfinite(cfg->strain_detune_coeff) || cfg->strain_detune_coeff < 0.0 ||
        !isfinite(cfg->pbit_moment_am2) || cfg->pbit_moment_am2 < 0.0 ||
        !isfinite(cfg->stray_probe_dist_m) || cfg->stray_probe_dist_m <= 0.0) {
        return -1;
    }

    const double dx2 = cfg->dx_m * cfg->dx_m;
    const double cell_vol = dx2 * cfg->dx_m;
    const double vol_dt = cell_vol * cfg->dt_cycle_s;
    const double r3 = cfg->stray_probe_dist_m * cfg->stray_probe_dist_m * cfg->stray_probe_dist_m;
    if (!isfinite(dx2) || dx2 <= 0.0 ||
        !isfinite(cell_vol) || cell_vol <= 0.0 ||
        !isfinite(vol_dt) || vol_dt <= 0.0 ||
        !isfinite(r3) || r3 <= 0.0) {
        return -1;
    }

    if (out_n_cells) *out_n_cells = n_cells;
    return 0;
}

int ulg_rtl_cosim_init(UlgRtlPhysicsCosim* sim, const UlgRtlCosimConfig* cfg) {
    size_t n_cells = 0u;
    if (!sim || validate_cosim_config(cfg, &n_cells) != 0) {
        return -1;
    }

    memset(sim, 0, sizeof(*sim));
    sim->cfg = *cfg;
    sim->n_cells = n_cells;
    sim->temp_grid_k = (double*)calloc(sim->n_cells, sizeof(double));
    sim->temp_scratch_k = (double*)calloc(sim->n_cells, sizeof(double));
    if (!sim->temp_grid_k || !sim->temp_scratch_k) {
        free(sim->temp_grid_k);
        free(sim->temp_scratch_k);
        memset(sim, 0, sizeof(*sim));
        return -1;
    }

    for (size_t i = 0u; i < sim->n_cells; ++i) {
        sim->temp_grid_k[i] = cfg->t_ambient_k;
        sim->temp_scratch_k[i] = cfg->t_ambient_k;
    }

    sim->hotspot_idx = cell_idx(cfg, cfg->nx / 2, cfg->ny / 2, cfg->nz / 2);

    /* Initialize live SbNN RTL twins with distinct deterministic per-cell seeds */
    for (int i = 0; i < cfg->num_pbits; ++i) {
        uint32_t s = vmtj_cell_seed(cfg->seed, i);
        vmtj_init(&sim->pbits[i], s);
        sim->prev_pbit_out[i] = sim->pbits[i].pbit_out;
    }
    ph_init(&sim->herald_fsm);
    /* Tune FSM pump/window/cooldown for fast multi-cycle verification while preserving exact RTL semantics */
    sim->herald_fsm.T_pump_ns = 30;
    sim->herald_fsm.T_window_ns = 36;
    sim->herald_fsm.T_cooldown_ns = 10;
    sim->herald_fsm.max_retries = 64;

    sim->spad_rng = ((uint64_t)cfg->seed << 32) ^ 0xA5A55A5AF00DCAFEULL;
    return 0;
}

void ulg_rtl_cosim_free(UlgRtlPhysicsCosim* sim) {
    if (!sim) return;
    free(sim->temp_grid_k);
    free(sim->temp_scratch_k);
    sim->temp_grid_k = NULL;
    sim->temp_scratch_k = NULL;
}

int ulg_rtl_cosim_step_cycle(
    UlgRtlPhysicsCosim* sim,
    uint8_t rst_n,
    uint8_t pbit_sample_en,
    uint8_t herald_start,
    UlgRtlCycleTelemetry* out_telem
) {
    if (!sim || !sim->temp_grid_k || !sim->temp_scratch_k) return -1;
    const UlgRtlCosimConfig* c = &sim->cfg;
    if (validate_cosim_config(c, NULL) != 0) return -1;

    /* Pre-validate FTCS CFL stability & substep budget BEFORE mutating RTL or thermal state */
    const double dx2 = c->dx_m * c->dx_m;
    const double cell_vol = dx2 * c->dx_m;
    const double alpha_diff = c->k_thermal_w_mk / c->rho_cp_j_m3k;
    if (!isfinite(alpha_diff) || alpha_diff < 0.0 || !isfinite(dx2) || dx2 <= 0.0 ||
        !isfinite(cell_vol) || cell_vol <= 0.0) {
        return -1;
    }
    const double cfl_sub_exact = (6.2 * alpha_diff * c->dt_cycle_s) / dx2;
    if (!isfinite(cfl_sub_exact) || cfl_sub_exact < 0.0) {
        return -1;
    }
    double n_sub_d = ceil(cfl_sub_exact);
    if (n_sub_d < 1.0) n_sub_d = 1.0;
    if (n_sub_d > 4096.0) {
        /* Fail closed: extreme diffusivity / coarse dt exceeds safe FTCS substep budget */
        return -1;
    }
    const int n_sub = (int)n_sub_d;

    /* 1. Sample current ULG hotspot temperature rise & thermoelastic strain */
    const double t_hot = sim->temp_grid_k[sim->hotspot_idx];
    if (!isfinite(t_hot)) return -1;
    const double dT_hot = t_hot - c->t_ambient_k;
    const double eps_th = c->alpha_th_inv_k * dT_hot;

    /* 2. Feed temperature & strain back into vMTJ effective bias + photonic SPAD detuning */
    const double denom = fmax(0.25, 1.0 + c->thermal_bias_beta_inv_k * dT_hot);
    const double v_bias_scaled = ((double)c->nominal_v_bias / denom) + c->strain_bias_gain * eps_th;
    if (!isfinite(v_bias_scaled)) return -1;
    const int8_t eff_bias = clamp_i8(v_bias_scaled);

    /* 3. Step all LIVE SbNN vMTJ p-bit RTL twins, preserving distinct per-cell PRNG seeds across reset */
    uint32_t toggles = 0u;
    int spin_sum = 0;
    for (int i = 0; i < c->num_pbits; ++i) {
        const uint8_t was_in_reset = (sim->pbits[i].rst_n == 0u) ? 1u : 0u;
        if (rst_n && was_in_reset) {
            sim->pbits[i].lfsr = vmtj_cell_seed(c->seed, i);
        }
        uint8_t out_bit = vmtj_step(&sim->pbits[i], rst_n, eff_bias, pbit_sample_en);
        if (!rst_n) {
            /* vmtj_step resets lfsr to a shared 0xC0FFEE12u constant; restore distinct per-cell seed */
            sim->pbits[i].lfsr = vmtj_cell_seed(c->seed, i);
        }
        if (rst_n && pbit_sample_en && out_bit != sim->prev_pbit_out[i]) {
            toggles++;
        }
        sim->prev_pbit_out[i] = out_bit;
        spin_sum += (out_bit ? 1 : -1);
    }

    /* 4. Step LIVE SbNN photonic herald FSM with thermally/strain-detuned SPAD arrival */
    const double detune = exp(
        -c->thermal_detune_inv_k2 * dT_hot * dT_hot
        - c->strain_detune_coeff * fabs(eps_th)
    );
    const double eff_coinc_prob = fmax(0.0, fmin(1.0, c->base_spad_coinc_prob * detune));
    uint8_t spad_coinc = 0u;
    uint8_t spad_outcome = 0u;
    if (rst_n && sim->herald_fsm.state == PH_S_WAIT) {
        double u = cosim_rng_uniform(&sim->spad_rng);
        spad_coinc = (u < eff_coinc_prob) ? 1u : 0u;
        spad_outcome = (uint8_t)(cosim_rng_next(&sim->spad_rng) & 1u);
    }
    ph_outputs_t ph_out = ph_step(&sim->herald_fsm, rst_n, herald_start, spad_coinc, spad_outcome);

    /* 5. Couple RTL switching + laser pumping into ULG 3D heat conduction + sink PDE */
    const double q_pbit_w_m3 = ((double)toggles * c->pbit_switch_energy_j) / (cell_vol * c->dt_cycle_s);
    const double q_laser_w_m3 = ph_out.pump_enable ? (c->laser_pump_power_w / cell_vol) : 0.0;
    const double q_total_hot = q_pbit_w_m3 + q_laser_w_m3;
    if (!isfinite(q_total_hot)) return -1;

    /* Explicit 3D finite-volume diffusion with CFL-guaranteed sub-stepping (diff_coeff <= 1/6.2 < 1/6) */
    const double dt_sub = c->dt_cycle_s / (double)n_sub;
    const double diff_coeff = alpha_diff * dt_sub / dx2;
    const double sink_coeff = (c->h_sink_w_m3k / c->rho_cp_j_m3k) * dt_sub;
    const double max_sink_stable = fmax(0.0, fmin(0.25, 0.98 - 6.0 * diff_coeff));
    const double sink_clamped = fmin(sink_coeff, max_sink_stable);

    for (int sub = 0; sub < n_sub; ++sub) {
        for (int x = 0; x < c->nx; ++x) {
            int xm = (x > 0) ? (x - 1) : 0;
            int xp = (x + 1 < c->nx) ? (x + 1) : (c->nx - 1);
            for (int y = 0; y < c->ny; ++y) {
                int ym = (y > 0) ? (y - 1) : 0;
                int yp = (y + 1 < c->ny) ? (y + 1) : (c->ny - 1);
                for (int z = 0; z < c->nz; ++z) {
                    int zm = (z > 0) ? (z - 1) : 0;
                    int zp = (z + 1 < c->nz) ? (z + 1) : (c->nz - 1);
                    size_t idx = cell_idx(c, x, y, z);
                    double tc = sim->temp_grid_k[idx];
                    double lap =
                        sim->temp_grid_k[cell_idx(c, xm, y, z)] +
                        sim->temp_grid_k[cell_idx(c, xp, y, z)] +
                        sim->temp_grid_k[cell_idx(c, x, ym, z)] +
                        sim->temp_grid_k[cell_idx(c, x, yp, z)] +
                        sim->temp_grid_k[cell_idx(c, x, y, zm)] +
                        sim->temp_grid_k[cell_idx(c, x, y, zp)] - 6.0 * tc;

                    double q_src = (idx == sim->hotspot_idx) ? (q_total_hot / c->rho_cp_j_m3k) : 0.0;
                    double t_next = tc + diff_coeff * lap - sink_clamped * (tc - c->t_ambient_k) + q_src * dt_sub;
                    if (!isfinite(t_next)) return -1;
                    if (t_next < 0.001) t_next = 0.001;
                    sim->temp_scratch_k[idx] = t_next;
                }
            }
        }
        memcpy(sim->temp_grid_k, sim->temp_scratch_k, sim->n_cells * sizeof(double));
    }

    /* 6. Update cumulative counters, stray dipole field, and thermoelastic stress */
    sim->cycle_count++;
    sim->total_pbit_toggles += toggles;
    if (ph_out.pump_enable) sim->total_pump_cycles++;
    if (ph_out.bell_committed) sim->total_bells_committed++;

    double sum_t = 0.0;
    for (size_t i = 0u; i < sim->n_cells; ++i) sum_t += sim->temp_grid_k[i];
    const double t_hot_new = sim->temp_grid_k[sim->hotspot_idx];
    const double dT_new = t_hot_new - c->t_ambient_k;
    const double strain_new = c->alpha_th_inv_k * dT_new;
    const double stress_pa = (c->young_modulus_pa * strain_new) / fmax(1.0 - 2.0 * c->poisson_nu, 0.1);
    const double r3 = c->stray_probe_dist_m * c->stray_probe_dist_m * c->stray_probe_dist_m;
    const double b_stray = ULG_MU0_OVER_2PI * fabs((double)spin_sum * c->pbit_moment_am2) / fmax(r3, 1e-30);

    if (out_telem) {
        memset(out_telem, 0, sizeof(*out_telem));
        out_telem->cycle_index = sim->cycle_count;
        out_telem->pbit_toggles = toggles;
        out_telem->pump_enable = ph_out.pump_enable;
        out_telem->bell_committed = ph_out.bell_committed;
        out_telem->fsm_retry_count = ph_out.retry_count;
        out_telem->effective_v_bias = eff_bias;
        out_telem->hotspot_temp_k = t_hot_new;
        out_telem->mean_temp_k = sum_t / (double)sim->n_cells;
        out_telem->hotspot_strain = strain_new;
        out_telem->hotspot_stress_pa = stress_pa;
        out_telem->stray_dipole_b_tesla = b_stray;
        out_telem->effective_coinc_prob = eff_coinc_prob;
    }
    return 0;
}
