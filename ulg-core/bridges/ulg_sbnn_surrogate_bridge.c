/**
 * @file ulg_sbnn_surrogate_bridge.c
 * @brief Conservation-Bounded Physics Surrogate & Representative-Sampling Gate
 *        using real SbNN C11 FNO, 9-term SO(3)-covariant TorqueNet, and LLG RK4.
 */

#include "ulg_sbnn_surrogate_bridge.h"

#include <math.h>
#include <stdlib.h>
#include <string.h>

static double continuum_energy_1d(
    const double* rho,
    const double* mom,
    int n,
    double c_s,
    double rho_ref
) {
    const double cs2 = c_s * c_s;
    const double inv_rref = (rho_ref > 1e-12) ? (1.0 / rho_ref) : 1.0;
    double e = 0.0;
    for (int i = 0; i < n; ++i) {
        double r = rho[i];
        double p = mom[i];
        double dr = r - rho_ref;
        e += 0.5 * (p * p) / r + 0.5 * cs2 * (dr * dr) * inv_rref;
    }
    return e;
}

UlgFno1dSurrogate* ulg_sbnn_fno1d_create(int n, int num_modes) {
    if (n <= 0 || num_modes <= 0) return NULL;
    UlgFno1dSurrogate* s = (UlgFno1dSurrogate*)calloc(1, sizeof(*s));
    if (!s) return NULL;
    s->n = n;
    s->num_modes = num_modes;
    s->rho_op = fno_layer_create(n, num_modes);
    s->mom_op = fno_layer_create(n, num_modes);
    if (!s->rho_op || !s->mom_op) {
        fno_layer_free(s->rho_op);
        fno_layer_free(s->mom_op);
        free(s);
        return NULL;
    }
    return s;
}

void ulg_sbnn_fno1d_free(UlgFno1dSurrogate* s) {
    if (!s) return;
    fno_layer_free(s->rho_op);
    fno_layer_free(s->mom_op);
    free(s);
}

int ulg_sbnn_fno1d_fit(
    UlgFno1dSurrogate* s,
    const double* rho_in_batch,
    const double* rho_out_batch,
    const double* mom_in_batch,
    const double* mom_out_batch,
    int num_pairs,
    double reg
) {
    if (!s || !rho_in_batch || !rho_out_batch || !mom_in_batch || !mom_out_batch || num_pairs <= 0) {
        return -1;
    }
    int rc1 = fno_layer_fit(s->rho_op, rho_in_batch, rho_out_batch, num_pairs, reg);
    int rc2 = fno_layer_fit(s->mom_op, mom_in_batch, mom_out_batch, num_pairs, reg);
    return (rc1 == 0 && rc2 == 0) ? 0 : -1;
}

UlgSurrogateGateDecision ulg_sbnn_fno1d_predict_gated(
    const UlgFno1dSurrogate* s,
    const double* rho_curr,
    const double* mom_curr,
    const double* exact_sample_rho,
    const double* exact_sample_mom,
    const UlgSurrogateGateConfig* cfg,
    double* rho_out,
    double* mom_out,
    UlgSurrogateGateReport* report
) {
    if (!s || !s->rho_op || !s->mom_op || !rho_curr || !mom_curr || !cfg || !rho_out || !mom_out ||
        !isfinite(cfg->eps_energy) || cfg->eps_energy < 0.0 ||
        !isfinite(cfg->eps_sample) || cfg->eps_sample < 0.0 ||
        !isfinite(cfg->sound_speed) || cfg->sound_speed < 0.0 ||
        !isfinite(cfg->rho_ref) || cfg->rho_ref <= 0.0 ||
        !isfinite(cfg->energy_exact_ref) || cfg->energy_exact_ref < 0.0) {
        if (report) {
            memset(report, 0, sizeof(*report));
            report->decision = ULG_SURROGATE_ERR_INVALID;
        }
        return ULG_SURROGATE_ERR_INVALID;
    }

    UlgSurrogateGateReport rep;
    memset(&rep, 0, sizeof(rep));
    rep.decision = ULG_SURROGATE_FALLBACK_EXACT;

    const int n = s->n;
    double mass0 = 0.0;
    double mom0 = 0.0;
    for (int i = 0; i < n; ++i) {
        if (!isfinite(rho_curr[i]) || !isfinite(mom_curr[i])) {
            rep.reject_flags |= ULG_REJECT_NON_FINITE;
            if (report) *report = rep;
            return ULG_SURROGATE_FALLBACK_EXACT;
        }
        if (rho_curr[i] <= 0.0) {
            rep.reject_flags |= ULG_REJECT_NON_POSITIVE_MASS;
            if (report) *report = rep;
            return ULG_SURROGATE_FALLBACK_EXACT;
        }
        mass0 += rho_curr[i];
        mom0 += mom_curr[i];
    }
    rep.mass_before = mass0;
    rep.mom_before = mom0;

    double* rho_raw = (double*)calloc((size_t)n, sizeof(double));
    double* mom_raw = (double*)calloc((size_t)n, sizeof(double));
    double* rho_proj = (double*)calloc((size_t)n, sizeof(double));
    double* mom_proj = (double*)calloc((size_t)n, sizeof(double));
    if (!rho_raw || !mom_raw || !rho_proj || !mom_proj) {
        free(rho_raw); free(mom_raw); free(rho_proj); free(mom_proj);
        rep.reject_flags |= ULG_REJECT_NON_FINITE;
        if (report) *report = rep;
        return ULG_SURROGATE_FALLBACK_EXACT;
    }

    /* 1. Run REAL SbNN FNO 1D spectral convolutions */
    if (fno_layer_apply(s->rho_op, rho_curr, rho_raw) != 0 ||
        fno_layer_apply(s->mom_op, mom_curr, mom_raw) != 0) {
        free(rho_raw); free(mom_raw); free(rho_proj); free(mom_proj);
        rep.reject_flags |= ULG_REJECT_NON_FINITE;
        if (report) *report = rep;
        return ULG_SURROGATE_FALLBACK_EXACT;
    }

    double mass_raw = 0.0;
    double mom_raw_sum = 0.0;
    for (int i = 0; i < n; ++i) {
        if (!isfinite(rho_raw[i]) || !isfinite(mom_raw[i])) {
            rep.reject_flags |= ULG_REJECT_NON_FINITE;
        } else if (rho_raw[i] <= 0.0) {
            rep.reject_flags |= ULG_REJECT_NON_POSITIVE_MASS;
        }
        mass_raw += rho_raw[i];
        mom_raw_sum += mom_raw[i];
    }
    rep.mass_raw_pred = mass_raw;
    rep.mom_raw_pred = mom_raw_sum;

    if (rep.reject_flags != ULG_REJECT_NONE || mass_raw <= 1e-15 || !isfinite(mass_raw)) {
        rep.reject_flags |= ULG_REJECT_NON_POSITIVE_MASS;
        free(rho_raw); free(mom_raw); free(rho_proj); free(mom_proj);
        if (report) *report = rep;
        return ULG_SURROGATE_FALLBACK_EXACT;
    }

    /* 2. Exact Mass Conservation Projection (positivity-preserving scaling + exact residual fix) */
    const double mass_scale = mass0 / mass_raw;
    double mass_after = 0.0;
    int max_mass_idx = 0;
    for (int i = 0; i < n; ++i) {
        rho_proj[i] = rho_raw[i] * mass_scale;
        mass_after += rho_proj[i];
        if (rho_proj[i] > rho_proj[max_mass_idx]) max_mass_idx = i;
    }
    /* Compensate final rounding ULP onto largest-mass cell so sum(rho_proj) == mass0 exactly */
    rho_proj[max_mass_idx] += (mass0 - mass_after);
    mass_after = 0.0;
    for (int i = 0; i < n; ++i) {
        if (!isfinite(rho_proj[i])) rep.reject_flags |= ULG_REJECT_NON_FINITE;
        else if (rho_proj[i] <= 0.0) rep.reject_flags |= ULG_REJECT_NON_POSITIVE_MASS;
        mass_after += rho_proj[i];
    }

    rep.mass_after = mass_after;
    rep.rel_mass_err = fabs(mass_after - mass0) / fmax(fabs(mass0), 1e-15);

    /* 3. Exact Momentum Conservation Projection (Galilean mass-weighted zero-drift projection) */
    const double delta_p = mom_raw_sum - mom0;
    double mom_after = 0.0;
    for (int i = 0; i < n; ++i) {
        double w_i = rho_proj[i] / mass0;
        mom_proj[i] = mom_raw[i] - w_i * delta_p;
        if (!isfinite(mom_proj[i])) rep.reject_flags |= ULG_REJECT_NON_FINITE;
        mom_after += mom_proj[i];
    }
    rep.mom_after = mom_after;
    rep.rel_mom_err = fabs(mom_after - mom0) / fmax(fabs(mom0), 1.0);

    if (!isfinite(mass_after) || !isfinite(rep.rel_mass_err)) {
        rep.reject_flags |= ULG_REJECT_NON_FINITE | ULG_REJECT_MASS_DRIFT;
    } else if (rep.rel_mass_err > 1e-13) {
        rep.reject_flags |= ULG_REJECT_MASS_DRIFT;
    }
    if (!isfinite(mom_after) || !isfinite(rep.rel_mom_err)) {
        rep.reject_flags |= ULG_REJECT_NON_FINITE | ULG_REJECT_MOMENTUM_DRIFT;
    } else if (rep.rel_mom_err > 1e-13) {
        rep.reject_flags |= ULG_REJECT_MOMENTUM_DRIFT;
    }

    /* 4. Energy-Residual Gate */
    const double e_curr = continuum_energy_1d(rho_curr, mom_curr, n, cfg->sound_speed, cfg->rho_ref);
    const double e_ref = (cfg->energy_exact_ref > 0.0 && isfinite(cfg->energy_exact_ref))
                       ? cfg->energy_exact_ref
                       : e_curr;
    const double e_after = continuum_energy_1d(rho_proj, mom_proj, n, cfg->sound_speed, cfg->rho_ref);

    rep.energy_ref = e_ref;
    rep.energy_after = e_after;
    if (!isfinite(e_ref) || !isfinite(e_after)) {
        rep.rel_energy_err = INFINITY;
        rep.reject_flags |= ULG_REJECT_NON_FINITE | ULG_REJECT_ENERGY_RESIDUAL;
    } else {
        rep.rel_energy_err = fabs(e_after - e_ref) / fmax(fabs(e_ref), 1e-12);
        if (!isfinite(rep.rel_energy_err) || rep.rel_energy_err > cfg->eps_energy) {
            if (!isfinite(rep.rel_energy_err)) rep.reject_flags |= ULG_REJECT_NON_FINITE;
            rep.reject_flags |= ULG_REJECT_ENERGY_RESIDUAL;
        }
    }

    /* 5. Optional Representative-Sampling Exact-Check Gate */
    if (cfg->sample_stride > 0u && exact_sample_rho && exact_sample_mom) {
        double num2 = 0.0;
        double den2 = 0.0;
        size_t checked = 0u;
        bool sample_non_finite = false;
        for (size_t i = 0; i < (size_t)n; i += cfg->sample_stride) {
            if (!isfinite(exact_sample_rho[i]) || !isfinite(exact_sample_mom[i])) {
                sample_non_finite = true;
                break;
            }
            double dr = rho_proj[i] - exact_sample_rho[i];
            double dp = mom_proj[i] - exact_sample_mom[i];
            num2 += dr * dr + dp * dp;
            den2 += exact_sample_rho[i] * exact_sample_rho[i]
                  + exact_sample_mom[i] * exact_sample_mom[i];
            checked++;
        }
        rep.samples_checked = checked;
        if (sample_non_finite || !isfinite(num2) || !isfinite(den2)) {
            rep.sample_rel_l2_err = INFINITY;
            rep.reject_flags |= ULG_REJECT_NON_FINITE | ULG_REJECT_SAMPLE_DISCREPANCY;
        } else {
            rep.sample_rel_l2_err = sqrt(num2) / fmax(sqrt(den2), 1e-12);
            if (!isfinite(rep.sample_rel_l2_err) || rep.sample_rel_l2_err > cfg->eps_sample) {
                if (!isfinite(rep.sample_rel_l2_err)) rep.reject_flags |= ULG_REJECT_NON_FINITE;
                rep.reject_flags |= ULG_REJECT_SAMPLE_DISCREPANCY;
            }
        }
    }

    if (rep.reject_flags == ULG_REJECT_NONE) {
        memcpy(rho_out, rho_proj, (size_t)n * sizeof(double));
        memcpy(mom_out, mom_proj, (size_t)n * sizeof(double));
        rep.decision = ULG_SURROGATE_ACCEPT;
    } else {
        /* Fail-closed: do NOT commit surrogate prediction; caller falls back to exact kernel. */
        rep.decision = ULG_SURROGATE_FALLBACK_EXACT;
    }

    free(rho_raw); free(mom_raw); free(rho_proj); free(mom_proj);
    if (report) *report = rep;
    return rep.decision;
}

UlgFno2dSurrogate* ulg_sbnn_fno2d_create(int nx, int ny, int num_modes_x, int num_modes_y) {
    if (nx <= 0 || ny <= 0 || num_modes_x <= 0 || num_modes_y <= 0) return NULL;
    UlgFno2dSurrogate* s = (UlgFno2dSurrogate*)calloc(1, sizeof(*s));
    if (!s) return NULL;
    s->nx = nx;
    s->ny = ny;
    s->num_modes_x = num_modes_x;
    s->num_modes_y = num_modes_y;
    s->field_op = fno_layer_2d_create(nx, ny, num_modes_x, num_modes_y);
    if (!s->field_op) {
        free(s);
        return NULL;
    }
    return s;
}

void ulg_sbnn_fno2d_free(UlgFno2dSurrogate* s) {
    if (!s) return;
    fno_layer_2d_free(s->field_op);
    free(s);
}

UlgSurrogateGateDecision ulg_sbnn_fno2d_predict_gated(
    const UlgFno2dSurrogate* s,
    const double* field_curr,
    double eps_energy,
    double* field_out,
    UlgSurrogateGateReport* report
) {
    if (!s || !s->field_op || !field_curr || !field_out || !isfinite(eps_energy) || eps_energy < 0.0) {
        if (report) {
            memset(report, 0, sizeof(*report));
            report->decision = ULG_SURROGATE_ERR_INVALID;
        }
        return ULG_SURROGATE_ERR_INVALID;
    }

    UlgSurrogateGateReport rep;
    memset(&rep, 0, sizeof(rep));
    rep.decision = ULG_SURROGATE_FALLBACK_EXACT;

    const size_t total = (size_t)s->nx * (size_t)s->ny;
    double* raw = (double*)calloc(total, sizeof(double));
    if (!raw) {
        rep.reject_flags |= ULG_REJECT_NON_FINITE;
        if (report) *report = rep;
        return ULG_SURROGATE_FALLBACK_EXACT;
    }

    double sum_in = 0.0;
    double l2_in = 0.0;
    for (size_t i = 0; i < total; ++i) {
        if (!isfinite(field_curr[i])) {
            free(raw);
            rep.reject_flags |= ULG_REJECT_NON_FINITE;
            if (report) *report = rep;
            return ULG_SURROGATE_FALLBACK_EXACT;
        }
        sum_in += field_curr[i];
        l2_in += 0.5 * field_curr[i] * field_curr[i];
    }
    rep.mass_before = sum_in;
    rep.energy_ref = l2_in;
    if (!isfinite(sum_in) || !isfinite(l2_in)) {
        free(raw);
        rep.reject_flags |= ULG_REJECT_NON_FINITE | ULG_REJECT_ENERGY_RESIDUAL;
        if (report) *report = rep;
        return ULG_SURROGATE_FALLBACK_EXACT;
    }

    /* Run REAL SbNN 2D FFT FNO layer */
    if (fno_layer_2d_apply(s->field_op, field_curr, raw) != 0) {
        free(raw);
        rep.reject_flags |= ULG_REJECT_NON_FINITE;
        if (report) *report = rep;
        return ULG_SURROGATE_FALLBACK_EXACT;
    }

    double sum_raw = 0.0;
    for (size_t i = 0; i < total; ++i) {
        if (!isfinite(raw[i])) {
            free(raw);
            rep.reject_flags |= ULG_REJECT_NON_FINITE;
            if (report) *report = rep;
            return ULG_SURROGATE_FALLBACK_EXACT;
        }
        sum_raw += raw[i];
    }
    rep.mass_raw_pred = sum_raw;
    if (!isfinite(sum_raw)) {
        free(raw);
        rep.reject_flags |= ULG_REJECT_NON_FINITE;
        if (report) *report = rep;
        return ULG_SURROGATE_FALLBACK_EXACT;
    }

    /* Project integral conservation exactly */
    const double shift = (sum_raw - sum_in) / (double)total;
    double sum_after = 0.0;
    double l2_after = 0.0;
    for (size_t i = 0; i < total; ++i) {
        raw[i] -= shift;
        if (!isfinite(raw[i])) rep.reject_flags |= ULG_REJECT_NON_FINITE;
        sum_after += raw[i];
        l2_after += 0.5 * raw[i] * raw[i];
    }
    rep.mass_after = sum_after;
    rep.energy_after = l2_after;
    if (!isfinite(sum_after) || !isfinite(l2_after)) {
        rep.rel_mass_err = INFINITY;
        rep.rel_energy_err = INFINITY;
        rep.reject_flags |= ULG_REJECT_NON_FINITE | ULG_REJECT_MASS_DRIFT | ULG_REJECT_ENERGY_RESIDUAL;
    } else {
        rep.rel_mass_err = fabs(sum_after - sum_in) / fmax(fabs(sum_in), 1.0);
        rep.rel_energy_err = fabs(l2_after - l2_in) / fmax(fabs(l2_in), 1e-12);
        if (!isfinite(rep.rel_mass_err) || rep.rel_mass_err > 1e-13) {
            if (!isfinite(rep.rel_mass_err)) rep.reject_flags |= ULG_REJECT_NON_FINITE;
            rep.reject_flags |= ULG_REJECT_MASS_DRIFT;
        }
        if (!isfinite(rep.rel_energy_err) || rep.rel_energy_err > eps_energy) {
            if (!isfinite(rep.rel_energy_err)) rep.reject_flags |= ULG_REJECT_NON_FINITE;
            rep.reject_flags |= ULG_REJECT_ENERGY_RESIDUAL;
        }
    }

    if (rep.reject_flags == ULG_REJECT_NONE) {
        memcpy(field_out, raw, total * sizeof(double));
        rep.decision = ULG_SURROGATE_ACCEPT;
    } else {
        rep.decision = ULG_SURROGATE_FALLBACK_EXACT;
    }

    free(raw);
    if (report) *report = rep;
    return rep.decision;
}

/* ---- Spintronic 9-Term SO(3)-Covariant TorqueNet + LLG RK4 Bridge ---- */

typedef struct TorqueFieldCtx {
    const torque_net_graph_t*  graph;
    const torque_net_params_t* params;
    double                     b_ext[3];
    bool                       field_failed;
} TorqueFieldCtx;

static void torque_net_llg_field_cb(
    const double* m,
    double* b_eff,
    long num_sites,
    void* user_data
) {
    TorqueFieldCtx* ctx = (TorqueFieldCtx*)user_data;
    if (torque_net_forward(ctx->graph, m, ctx->params, b_eff) != 0) {
        ctx->field_failed = true;
        if (b_eff && num_sites > 0) {
            memset(b_eff, 0, (size_t)num_sites * 3u * sizeof(double));
        }
        return;
    }
    for (long i = 0; i < num_sites; ++i) {
        b_eff[3 * i + 0] += ctx->b_ext[0];
        b_eff[3 * i + 1] += ctx->b_ext[1];
        b_eff[3 * i + 2] += ctx->b_ext[2];
    }
}

static double spin_system_energy(
    TorqueFieldCtx* ctx,
    const double* m,
    double* scratch_b
) {
    const int n = ctx->graph->num_nodes;
    if (torque_net_forward(ctx->graph, m, ctx->params, scratch_b) != 0) {
        ctx->field_failed = true;
        return NAN;
    }
    double energy = 0.0;
    for (int i = 0; i < n; ++i) {
        const double* mi = &m[3 * i];
        const double* bi = &scratch_b[3 * i];
        /* Pairwise interaction contribution -1/2 * m_i . B_net + Zeeman -m_i . B_ext */
        double dot_net = mi[0] * bi[0] + mi[1] * bi[1] + mi[2] * bi[2];
        double dot_ext = mi[0] * ctx->b_ext[0] + mi[1] * ctx->b_ext[1] + mi[2] * ctx->b_ext[2];
        energy += -0.5 * dot_net - dot_ext;
    }
    return energy;
}

/* Fixed valid SO(3) test rotation (angle = 0.73 rad about normalized (1, -2, 3))
 * used to audit SO(3) covariance live via torque_net_equivariance_residual. */
static void make_audit_so3_rotation(double R[9]) {
    const double ax = 1.0 / sqrt(14.0);
    const double ay = -2.0 / sqrt(14.0);
    const double az = 3.0 / sqrt(14.0);
    const double th = 0.73;
    const double c = cos(th);
    const double s = sin(th);
    const double v = 1.0 - c;
    R[0] = c + ax * ax * v;      R[1] = ax * ay * v - az * s; R[2] = ax * az * v + ay * s;
    R[3] = ay * ax * v + az * s; R[4] = c + ay * ay * v;      R[5] = ay * az * v - ax * s;
    R[6] = az * ax * v - ay * s; R[7] = az * ay * v + ax * s; R[8] = c + az * az * v;
}

UlgSurrogateGateDecision ulg_sbnn_spin_step_gated(
    const torque_net_graph_t* graph,
    const UlgSpinSurrogateConfig* cfg,
    double* m_spins_inout,
    UlgSpinSurrogateReport* report
) {
    if (!graph || !cfg || !m_spins_inout || graph->num_nodes <= 0 || cfg->n_steps <= 0 ||
        !isfinite(cfg->gamma) || cfg->gamma <= 0.0 ||
        !isfinite(cfg->alpha) ||
        !isfinite(cfg->dt) || cfg->dt <= 0.0 ||
        !isfinite(cfg->eps_energy) || cfg->eps_energy < 0.0 ||
        !isfinite(cfg->b_ext[0]) || !isfinite(cfg->b_ext[1]) || !isfinite(cfg->b_ext[2]) ||
        !isfinite(cfg->torque_params.w0) || !isfinite(cfg->torque_params.w1) ||
        !isfinite(cfg->torque_params.w2) || !isfinite(cfg->torque_params.w3) ||
        !isfinite(cfg->torque_params.w4) || !isfinite(cfg->torque_params.w5) ||
        !isfinite(cfg->torque_params.w6) || !isfinite(cfg->torque_params.w7) ||
        !isfinite(cfg->torque_params.w8) ||
        !isfinite(cfg->torque_params.r_cut) || cfg->torque_params.r_cut <= 0.0 ||
        !isfinite(cfg->torque_params.radial_order)) {
        if (report) {
            memset(report, 0, sizeof(*report));
            report->decision = ULG_SURROGATE_ERR_INVALID;
        }
        return ULG_SURROGATE_ERR_INVALID;
    }

    UlgSpinSurrogateReport rep;
    memset(&rep, 0, sizeof(rep));
    rep.decision = ULG_SURROGATE_FALLBACK_EXACT;

    const int n = graph->num_nodes;
    const size_t n3 = (size_t)3 * (size_t)n;
    double* m_work = (double*)malloc(n3 * sizeof(double));
    double* scratch_b = (double*)calloc(n3, sizeof(double));
    if (!m_work || !scratch_b) {
        free(m_work); free(scratch_b);
        rep.reject_flags |= ULG_REJECT_NON_FINITE;
        if (report) *report = rep;
        return ULG_SURROGATE_FALLBACK_EXACT;
    }

    for (size_t i = 0; i < n3; ++i) {
        if (!isfinite(m_spins_inout[i])) {
            free(m_work); free(scratch_b);
            rep.reject_flags |= ULG_REJECT_NON_FINITE;
            if (report) *report = rep;
            return ULG_SURROGATE_FALLBACK_EXACT;
        }
        m_work[i] = m_spins_inout[i];
    }
    llg_renormalize(m_work, (long)n);

    torque_net_params_t params = cfg->torque_params;
    if (cfg->enforce_t_odd) {
        torque_net_zero_t_even_weights(&params);
    }

    /* Live SO(3) equivariance & time-reversal parity audit via SbNN torque_net */
    double R_audit[9];
    make_audit_so3_rotation(R_audit);
    rep.so3_equivariance_residual = torque_net_equivariance_residual(graph, m_work, &params, R_audit);
    rep.time_reversal_residual = torque_net_time_reversal_residual(graph, m_work, &params);
    if (!isfinite(rep.so3_equivariance_residual) || rep.so3_equivariance_residual > 1e-10) {
        rep.reject_flags |= ULG_REJECT_EQUIVARIANCE_DRIFT;
    }
    if (cfg->enforce_t_odd &&
        (!isfinite(rep.time_reversal_residual) || rep.time_reversal_residual > 1e-10)) {
        rep.reject_flags |= ULG_REJECT_EQUIVARIANCE_DRIFT;
    }

    TorqueFieldCtx fctx;
    fctx.graph = graph;
    fctx.params = &params;
    fctx.b_ext[0] = cfg->b_ext[0];
    fctx.b_ext[1] = cfg->b_ext[1];
    fctx.b_ext[2] = cfg->b_ext[2];
    fctx.field_failed = false;

    double mz0 = 0.0;
    for (int i = 0; i < n; ++i) mz0 += m_work[3 * i + 2];
    rep.avg_mz_before = mz0 / (double)n;
    rep.energy_before = spin_system_energy(&fctx, m_work, scratch_b);

    llg_config_t llg_cfg = llg_config_defaults();
    llg_cfg.gamma = cfg->gamma;
    llg_cfg.alpha = cfg->alpha;
    llg_cfg.dt = cfg->dt;
    llg_cfg.field_fn = torque_net_llg_field_cb;
    llg_cfg.field_user_data = &fctx;

    /* Advance spins via REAL SbNN 4th-order Runge-Kutta LLG integrator */
    for (int step = 0; step < cfg->n_steps; ++step) {
        if (llg_rk4_step(&llg_cfg, m_work, (long)n) != 0) {
            rep.reject_flags |= ULG_REJECT_NON_FINITE;
            break;
        }
    }

    /* Verify unit-spin norm ||S_i|| = 1 across every site */
    double max_norm_err = 0.0;
    double mz1 = 0.0;
    for (int i = 0; i < n; ++i) {
        double sx = m_work[3 * i + 0];
        double sy = m_work[3 * i + 1];
        double sz = m_work[3 * i + 2];
        if (!isfinite(sx) || !isfinite(sy) || !isfinite(sz)) {
            rep.reject_flags |= ULG_REJECT_NON_FINITE;
            break;
        }
        double sn = sqrt(sx * sx + sy * sy + sz * sz);
        double err = fabs(sn - 1.0);
        if (err > max_norm_err) max_norm_err = err;
        mz1 += sz;
    }
    rep.max_unit_spin_err = max_norm_err;
    rep.avg_mz_after = mz1 / (double)n;
    rep.energy_after = spin_system_energy(&fctx, m_work, scratch_b);

    const double e_denom = fmax(fabs(rep.energy_before), 1.0);
    const double dE = rep.energy_after - rep.energy_before;
    rep.rel_energy_change = dE / e_denom;

    if (fctx.field_failed || !isfinite(rep.energy_before) || !isfinite(rep.energy_after)) {
        rep.reject_flags |= ULG_REJECT_NON_FINITE;
    }
    if (!isfinite(rep.max_unit_spin_err) || rep.max_unit_spin_err > 1e-12) {
        if (!isfinite(rep.max_unit_spin_err)) rep.reject_flags |= ULG_REJECT_NON_FINITE;
        rep.reject_flags |= ULG_REJECT_SPIN_NORM_DRIFT;
    }

    /* Fail-closed thermodynamic / conservation energy gate:
     * - Conservative precession (alpha == 0): |dE| / max(|E0|, 1) <= eps_energy
     * - Dissipative Gilbert damping (alpha > 0): energy must not increase beyond eps_energy
     * - Unphysical negative damping (alpha < 0): fail closed if energy rises beyond eps_energy */
    if (!isfinite(rep.rel_energy_change)) {
        rep.reject_flags |= ULG_REJECT_NON_FINITE | ULG_REJECT_ENERGY_RESIDUAL;
    } else if (cfg->alpha == 0.0) {
        if (fabs(rep.rel_energy_change) > cfg->eps_energy) {
            rep.reject_flags |= ULG_REJECT_ENERGY_RESIDUAL;
        }
    } else {
        if (rep.rel_energy_change > cfg->eps_energy) {
            rep.reject_flags |= ULG_REJECT_ENERGY_INCREASE | ULG_REJECT_ENERGY_RESIDUAL;
        }
    }

    if (rep.reject_flags == ULG_REJECT_NONE) {
        memcpy(m_spins_inout, m_work, n3 * sizeof(double));
        rep.decision = ULG_SURROGATE_ACCEPT;
    } else {
        rep.decision = ULG_SURROGATE_FALLBACK_EXACT;
    }

    free(m_work);
    free(scratch_b);
    if (report) *report = rep;
    return rep.decision;
}

const char* ulg_surrogate_decision_string(UlgSurrogateGateDecision d) {
    switch (d) {
    case ULG_SURROGATE_ACCEPT:         return "ULG_SURROGATE_ACCEPT";
    case ULG_SURROGATE_FALLBACK_EXACT: return "ULG_SURROGATE_FALLBACK_EXACT";
    case ULG_SURROGATE_ERR_INVALID:    return "ULG_SURROGATE_ERR_INVALID";
    default:                           return "ULG_SURROGATE_UNKNOWN";
    }
}
