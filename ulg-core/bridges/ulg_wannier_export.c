/**
 * @file ulg_wannier_export.c
 * @brief ULG Crystal + Thermal Strain -> Wannier90 (*_hr.dat) -> Live MoonLab Parser
 *        + MD Disorder W(r) -> Live SbNN `skyrmion_bdg2d_build_with_disorder`.
 */

#include "ulg_wannier_export.h"

#include <complex.h>
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#ifndef M_PI
#define M_PI 3.14159265358979323846
#endif

UlgCrystalStrainSpec ulg_crystal_strain_spec_default(void) {
    UlgCrystalStrainSpec s;
    memset(&s, 0, sizeof(s));
    s.num_wann = 2u;
    s.hopping_t0_ev = 1.0;
    s.soc_lambda_ev = 0.25;
    s.onsite_split_ev = 0.40;
    s.gruneisen_beta = 3.2;
    s.deform_pot_ev = 4.5;
    s.strain_xx = 0.015;
    s.strain_yy = -0.010;
    s.strain_zz = 0.002;
    s.strain_xy = 0.006;
    s.temp_k = 320.0;
    s.temp_ref_k = 300.0;
    s.alpha_thermal_ev_k = 1.5e-4;
    return s;
}

typedef struct GrowBuf {
    char*  data;
    size_t len;
    size_t cap;
} GrowBuf;

static int gb_append(GrowBuf* gb, const char* s) {
    size_t slen = strlen(s);
    if (slen > SIZE_MAX - gb->len - 1u) return -1;
    size_t needed = gb->len + slen + 1u;
    if (needed > gb->cap) {
        size_t next_cap = (gb->cap == 0u) ? 4096u : gb->cap;
        while (next_cap < needed) {
            if (next_cap > SIZE_MAX / 2u) return -1;
            next_cap *= 2u;
        }
        char* next = (char*)realloc(gb->data, next_cap);
        if (!next) return -1;
        gb->data = next;
        gb->cap = next_cap;
    }
    memcpy(gb->data + gb->len, s, slen);
    gb->len += slen;
    gb->data[gb->len] = '\0';
    return 0;
}

static int validate_crystal_strain_spec(const UlgCrystalStrainSpec* spec) {
    if (!spec || spec->num_wann < 2u || spec->num_wann > 16u ||
        !isfinite(spec->hopping_t0_ev) ||
        !isfinite(spec->soc_lambda_ev) ||
        !isfinite(spec->onsite_split_ev) ||
        !isfinite(spec->gruneisen_beta) ||
        !isfinite(spec->deform_pot_ev) ||
        !isfinite(spec->strain_xx) ||
        !isfinite(spec->strain_yy) ||
        !isfinite(spec->strain_zz) ||
        !isfinite(spec->strain_xy) ||
        !isfinite(spec->temp_k) ||
        !isfinite(spec->temp_ref_k) ||
        !isfinite(spec->alpha_thermal_ev_k)) {
        return -1;
    }
    return 0;
}

/* Emit a Hermitian Wannier90 *_hr.dat tight-binding model on the 7 nearest-neighbor
 * lattice vectors R in {(0,0,0), (+-1,0,0), (0,+-1,0), (0,0,+-1)} with strain-renormalized
 * Harrison hoppings, shear-induced orbital mixing, and volumetric + thermal onsite shift. */
char* ulg_wannier_format_hr_dat_alloc(const UlgCrystalStrainSpec* spec) {
    if (validate_crystal_strain_spec(spec) != 0) {
        return NULL;
    }

    static const int rvecs[7][3] = {
        { 0,  0,  0},
        { 1,  0,  0},
        {-1,  0,  0},
        { 0,  1,  0},
        { 0, -1,  0},
        { 0,  0,  1},
        { 0,  0, -1},
    };
    const size_t nrpts = 7u;
    const size_t nw = spec->num_wann;

    const double vol_strain = spec->strain_xx + spec->strain_yy + spec->strain_zz;
    const double onsite_shift = spec->deform_pot_ev * vol_strain
                              + spec->alpha_thermal_ev_k * (spec->temp_k - spec->temp_ref_k);
    const double tx = -spec->hopping_t0_ev * exp(-spec->gruneisen_beta * spec->strain_xx);
    const double ty = -spec->hopping_t0_ev * exp(-spec->gruneisen_beta * spec->strain_yy);
    const double tz = -0.35 * spec->hopping_t0_ev * exp(-spec->gruneisen_beta * spec->strain_zz);
    const double shear_mix = spec->hopping_t0_ev * spec->strain_xy * 2.0;
    if (!isfinite(vol_strain) || !isfinite(onsite_shift) ||
        !isfinite(tx) || !isfinite(ty) || !isfinite(tz) || !isfinite(shear_mix)) {
        return NULL;
    }

    GrowBuf gb;
    memset(&gb, 0, sizeof(gb));
    char line[256];
    int n_fmt;

    n_fmt = snprintf(line, sizeof(line),
                     "ULG-Wannier90 strained TB export (eps_xx=%.5f eps_yy=%.5f eps_zz=%.5f T=%.2fK)\n",
                     spec->strain_xx, spec->strain_yy, spec->strain_zz, spec->temp_k);
    if (n_fmt < 0 || (size_t)n_fmt >= sizeof(line)) goto fail;
    if (gb_append(&gb, line) != 0) goto fail;

    n_fmt = snprintf(line, sizeof(line), "%12zu\n%12zu\n", nw, nrpts);
    if (n_fmt < 0 || (size_t)n_fmt >= sizeof(line)) goto fail;
    if (gb_append(&gb, line) != 0) goto fail;

    /* Degeneracy weights (all 1 for simple cubic / tetragonal nearest neighbors) */
    if (gb_append(&gb, "    1    1    1    1    1    1    1\n") != 0) goto fail;

    for (size_t r = 0u; r < nrpts; ++r) {
        const int rx = rvecs[r][0];
        const int ry = rvecs[r][1];
        const int rz = rvecs[r][2];

        for (size_t n = 0u; n < nw; ++n) {
            for (size_t m = 0u; m < nw; ++m) {
                double re = 0.0;
                double im = 0.0;

                if (rx == 0 && ry == 0 && rz == 0) {
                    if (m == n) {
                        double split = ((m & 1u) == 0u ? 0.5 : -0.5) * spec->onsite_split_ev;
                        re = onsite_shift + split;
                    } else if ((m == 0u && n == 1u) || (m == 1u && n == 0u)) {
                        /* Hermitian shear hybridization on R=0 */
                        re = shear_mix;
                    }
                } else if (ry == 0 && rz == 0 && (rx == 1 || rx == -1)) {
                    if (m == n) {
                        re = ((m & 1u) == 0u) ? tx : -tx;
                    } else if ((m == 0u && n == 1u) || (m == 1u && n == 0u)) {
                        /* i * lambda * sin(kx) * sigma_x -> H(+x) = +(lambda/2) * (-i), H(-x) = +(lambda/2) * (+i)
                         * Check Hermiticity: H(-x)_{m,n} = conj(H(+x)_{n,m}) since real part 0 and im flips sign! */
                        im = (rx == 1) ? (-0.5 * spec->soc_lambda_ev) : (0.5 * spec->soc_lambda_ev);
                    }
                } else if (rx == 0 && rz == 0 && (ry == 1 || ry == -1)) {
                    if (m == n) {
                        re = ((m & 1u) == 0u) ? ty : -ty;
                    } else if (m == 0u && n == 1u) {
                        /* lambda * sin(ky) * sigma_y -> H(+y)_{0,1} = -0.5*lambda, H(-y)_{0,1} = +0.5*lambda */
                        re = (ry == 1) ? (-0.5 * spec->soc_lambda_ev) : (0.5 * spec->soc_lambda_ev);
                    } else if (m == 1u && n == 0u) {
                        /* H(-y)_{1,0} = conj(H(+y)_{0,1}) = -0.5*lambda, H(+y)_{1,0} = conj(H(-y)_{0,1}) = +0.5*lambda */
                        re = (ry == 1) ? (0.5 * spec->soc_lambda_ev) : (-0.5 * spec->soc_lambda_ev);
                    }
                } else if (rx == 0 && ry == 0 && (rz == 1 || rz == -1)) {
                    if (m == n) {
                        re = tz;
                    }
                }

                if (!isfinite(re) || !isfinite(im)) goto fail;
                n_fmt = snprintf(line, sizeof(line), "%5d%5d%5d%5zu%5zu%18.12f%18.12f\n",
                                 rx, ry, rz, m + 1u, n + 1u, re, im);
                if (n_fmt < 0 || (size_t)n_fmt >= sizeof(line)) goto fail;
                if (gb_append(&gb, line) != 0) goto fail;
            }
        }
    }

    return gb.data;

fail:
    free(gb.data);
    return NULL;
}

static void eval_wannier_bloch(
    const moonlab_wannier90_model_t* mod,
    double kx,
    double ky,
    double kz,
    double _Complex* H_out
) {
    const size_t nw = mod->num_wann;
    memset(H_out, 0, nw * nw * sizeof(double _Complex));
    for (size_t i = 0u; i < mod->num_terms; ++i) {
        const moonlab_wannier90_term_t* t = &mod->terms[i];
        if (t->m >= nw || t->n >= nw) continue;
        double phase = kx * (double)t->rx + ky * (double)t->ry + kz * (double)t->rz;
        double _Complex eikr = cos(phase) + I * sin(phase);
        H_out[t->m * nw + t->n] += t->hop * eikr;
    }
}

static double matrix_hermiticity_err(const double _Complex* H, size_t dim) {
    double max_err = 0.0;
    for (size_t i = 0u; i < dim; ++i) {
        for (size_t j = 0u; j < dim; ++j) {
            double _Complex diff = H[i * dim + j] - conj(H[j * dim + i]);
            double err = cabs(diff);
            if (err > max_err) max_err = err;
        }
    }
    return max_err;
}

int ulg_wannier_export_and_audit_moonlab(
    const UlgCrystalStrainSpec* spec,
    char** out_hr_dat_text,
    UlgWannierAuditReport* out_report
) {
    if (!spec || !out_report) return -1;
    memset(out_report, 0, sizeof(*out_report));

    char* text = ulg_wannier_format_hr_dat_alloc(spec);
    if (!text) return -1;

    /* Parse live via MoonLab libquantumsim.1.4.0.dylib */
    moonlab_wannier90_model_t* mod = moonlab_wannier90_parse_hr_dat(text);
    if (!mod || mod->num_wann != spec->num_wann || mod->num_terms == 0u) {
        moonlab_wannier90_free(mod);
        free(text);
        return -1;
    }

    const size_t nw = mod->num_wann;
    double _Complex* Hk = (double _Complex*)calloc(nw * nw, sizeof(double _Complex));
    if (!Hk) {
        moonlab_wannier90_free(mod);
        free(text);
        return -1;
    }

    /* Audit Bloch Hermiticity across representative k-points in the 3D Brillouin zone */
    static const double kpts[6][3] = {
        {0.0, 0.0, 0.0},
        {0.73, -1.19, 0.41},
        {M_PI, 0.0, 0.0},
        {0.0, M_PI, 0.5 * M_PI},
        {-2.1, 1.4, -0.8},
        {1.234, 2.345, -1.567},
    };
    double worst_herm = 0.0;
    for (size_t k = 0u; k < 6u; ++k) {
        eval_wannier_bloch(mod, kpts[k][0], kpts[k][1], kpts[k][2], Hk);
        double herr = matrix_hermiticity_err(Hk, nw);
        if (herr > worst_herm) worst_herm = herr;
        if (k == 0u) {
            double tr = 0.0;
            double frob2 = 0.0;
            for (size_t i = 0u; i < nw; ++i) {
                tr += creal(Hk[i * nw + i]);
                for (size_t j = 0u; j < nw; ++j) {
                    double v = cabs(Hk[i * nw + j]);
                    frob2 += v * v;
                }
            }
            out_report->trace_h_gamma_ev = tr;
            out_report->frobenius_h_gamma_ev = sqrt(frob2);
        }
    }

    out_report->num_wann = mod->num_wann;
    out_report->num_terms = mod->num_terms;
    out_report->max_bloch_hermiticity_err = worst_herm;
    out_report->strained_hop_x_ev = -spec->hopping_t0_ev * exp(-spec->gruneisen_beta * spec->strain_xx);
    out_report->strained_hop_y_ev = -spec->hopping_t0_ev * exp(-spec->gruneisen_beta * spec->strain_yy);

    free(Hk);
    moonlab_wannier90_free(mod);

    if (out_hr_dat_text) {
        *out_hr_dat_text = text;
    } else {
        free(text);
    }
    return 0;
}

int ulg_md_export_chemical_disorder(
    int Lx,
    int Ly,
    const double* disp_xy,
    const double* temp_k,
    double deform_pot_ev,
    double alpha_thermal_ev_k,
    double temp_ref_k,
    double* delta_mu_out
) {
    if (Lx < 2 || Ly < 2 || Lx > 4096 || Ly > 4096 ||
        !disp_xy || !temp_k || !delta_mu_out ||
        !isfinite(deform_pot_ev) || !isfinite(alpha_thermal_ev_k) || !isfinite(temp_ref_k)) {
        return -1;
    }

    const int n = Lx * Ly;

    /* Pass 1: validate every input and computed value BEFORE mutating delta_mu_out */
    for (int s = 0; s < n; ++s) {
        if (!isfinite(disp_xy[2 * s + 0]) ||
            !isfinite(disp_xy[2 * s + 1]) ||
            !isfinite(temp_k[s])) {
            return -1;
        }
    }

    double sum = 0.0;
    for (int ix = 0; ix < Lx; ++ix) {
        int ixp = (ix + 1) % Lx;
        int ixm = (ix + Lx - 1) % Lx;
        for (int iy = 0; iy < Ly; ++iy) {
            int iyp = (iy + 1) % Ly;
            int iym = (iy + Ly - 1) % Ly;
            int s = ix * Ly + iy;

            double ux_p = disp_xy[2 * (ixp * Ly + iy) + 0];
            double ux_m = disp_xy[2 * (ixm * Ly + iy) + 0];
            double uy_p = disp_xy[2 * (ix * Ly + iyp) + 1];
            double uy_m = disp_xy[2 * (ix * Ly + iym) + 1];
            double div_u = 0.5 * (ux_p - ux_m) + 0.5 * (uy_p - uy_m);
            double dT = temp_k[s] - temp_ref_k;
            double w = deform_pot_ev * div_u + alpha_thermal_ev_k * dT;
            if (!isfinite(div_u) || !isfinite(dT) || !isfinite(w)) return -1;
            sum += w;
        }
    }
    if (!isfinite(sum)) return -1;

    /* Pass 2: write mean-centered chemical potential disorder W(r) atomically */
    const double mean = sum / (double)n;
    for (int ix = 0; ix < Lx; ++ix) {
        int ixp = (ix + 1) % Lx;
        int ixm = (ix + Lx - 1) % Lx;
        for (int iy = 0; iy < Ly; ++iy) {
            int iyp = (iy + 1) % Ly;
            int iym = (iy + Ly - 1) % Ly;
            int s = ix * Ly + iy;

            double ux_p = disp_xy[2 * (ixp * Ly + iy) + 0];
            double ux_m = disp_xy[2 * (ixm * Ly + iy) + 0];
            double uy_p = disp_xy[2 * (ix * Ly + iyp) + 1];
            double uy_m = disp_xy[2 * (ix * Ly + iym) + 1];
            double div_u = 0.5 * (ux_p - ux_m) + 0.5 * (uy_p - uy_m);
            double dT = temp_k[s] - temp_ref_k;
            delta_mu_out[s] = (deform_pot_ev * div_u + alpha_thermal_ev_k * dT) - mean;
        }
    }
    return 0;
}

int ulg_bdg_audit_with_md_disorder(
    const skyrmion_bdg2d_params_t* params,
    const double* mag_field,
    const double* delta_mu,
    UlgDisorderBdgReport* out_report
) {
    if (!params || !mag_field || !delta_mu || !out_report ||
        params->Lx <= 0 || params->Ly <= 0 ||
        params->Lx > 4096 || params->Ly > 4096) {
        return -1;
    }

    const int n_sites = params->Lx * params->Ly;
    const int dim = 4 * n_sites;
    for (int s = 0; s < n_sites; ++s) {
        if (!isfinite(delta_mu[s]) ||
            !isfinite(mag_field[3 * s + 0]) ||
            !isfinite(mag_field[3 * s + 1]) ||
            !isfinite(mag_field[3 * s + 2])) {
            return -1;
        }
    }

    memset(out_report, 0, sizeof(*out_report));
    const size_t mat_elems = (size_t)dim * (size_t)dim;

    double _Complex* H_clean = (double _Complex*)calloc(mat_elems, sizeof(double _Complex));
    double _Complex* H_dis = (double _Complex*)calloc(mat_elems, sizeof(double _Complex));
    double* evals_clean = (double*)calloc((size_t)dim, sizeof(double));
    double* evals_dis = (double*)calloc((size_t)dim, sizeof(double));
    double _Complex* V_clean = (double _Complex*)calloc(mat_elems, sizeof(double _Complex));
    double _Complex* V_dis = (double _Complex*)calloc(mat_elems, sizeof(double _Complex));
    if (!H_clean || !H_dis || !evals_clean || !evals_dis || !V_clean || !V_dis) {
        free(H_clean); free(H_dis); free(evals_clean); free(evals_dis); free(V_clean); free(V_dis);
        return -1;
    }

    int rc = 0;
    /* Build clean and MD-disordered BdG Hamiltonians through LIVE SbNN skyrmion_bdg2d */
    if (skyrmion_bdg2d_build(params, mag_field, H_clean) != 0 ||
        skyrmion_bdg2d_build_with_disorder(params, mag_field, delta_mu, H_dis) != 0) {
        rc = -1;
        goto cleanup;
    }

    if (skyrmion_bdg2d_diagonalise(H_clean, dim, evals_clean, V_clean) != 0 ||
        skyrmion_bdg2d_diagonalise(H_dis, dim, evals_dis, V_dis) != 0) {
        rc = -1;
        goto cleanup;
    }

    double rms2 = 0.0;
    double max_w = 0.0;
    for (int s = 0; s < n_sites; ++s) {
        double aw = fabs(delta_mu[s]);
        rms2 += delta_mu[s] * delta_mu[s];
        if (aw > max_w) max_w = aw;
    }

    double frob2 = 0.0;
    for (size_t i = 0u; i < mat_elems; ++i) {
        double d = cabs(H_dis[i] - H_clean[i]);
        frob2 += d * d;
    }

    double max_eval_shift = 0.0;
    double max_ph_err = 0.0;
    for (int i = 0; i < dim; ++i) {
        double de = fabs(evals_dis[i] - evals_clean[i]);
        if (de > max_eval_shift) max_eval_shift = de;
        double ph = fabs(evals_dis[i] + evals_dis[dim - 1 - i]);
        if (ph > max_ph_err) max_ph_err = ph;
    }

    out_report->dim_bdg = dim;
    out_report->disorder_rms_ev = sqrt(rms2 / (double)n_sites);
    out_report->disorder_max_abs_ev = max_w;
    out_report->clean_hermiticity_err = matrix_hermiticity_err(H_clean, (size_t)dim);
    out_report->disorder_hermiticity_err = matrix_hermiticity_err(H_dis, (size_t)dim);
    out_report->ham_frobenius_shift = sqrt(frob2);
    out_report->max_eval_shift = max_eval_shift;
    out_report->particle_hole_sym_err = max_ph_err;

cleanup:
    free(H_clean);
    free(H_dis);
    free(evals_clean);
    free(evals_dis);
    free(V_clean);
    free(V_dis);
    return rc;
}
