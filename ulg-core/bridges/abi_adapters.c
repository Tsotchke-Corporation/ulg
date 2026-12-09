/**
 * @file abi_adapters.c
 * @brief Zero-Bug Memory-Layout & ABI Adapters Between MoonLab v1.4.0 and SbNN.
 */

#include "abi_adapters.h"

#include <math.h>
#include <stdint.h>

static int checked_mul_size(size_t a, size_t b, size_t* out) {
    if (!out) return ULG_ABI_ADAPTER_ERR_NULL;
    if (a != 0u && b > (SIZE_MAX / a)) return ULG_ABI_ADAPTER_ERR_OVERFLOW;
    *out = a * b;
    return ULG_ABI_ADAPTER_OK;
}

static int byte_ranges_overlap(const void* a, size_t a_bytes, const void* b, size_t b_bytes) {
    if (a_bytes == 0u || b_bytes == 0u) return 0;
    uintptr_t a_start = (uintptr_t)a;
    uintptr_t b_start = (uintptr_t)b;
    if (a_bytes > (UINTPTR_MAX - a_start) || b_bytes > (UINTPTR_MAX - b_start)) return 1;
    uintptr_t a_end = a_start + a_bytes;
    uintptr_t b_end = b_start + b_bytes;
    return !(b_end <= a_start || a_end <= b_start);
}

static int checked_toric_dims(size_t Lx, size_t Ly, size_t* out_plane, size_t* out_total) {
    if (Lx == 0u || Ly == 0u) return ULG_ABI_ADAPTER_ERR_BOUNDS;
    size_t plane = 0u;
    if (checked_mul_size(Lx, Ly, &plane) != ULG_ABI_ADAPTER_OK) return ULG_ABI_ADAPTER_ERR_OVERFLOW;
    size_t total = 0u;
    if (checked_mul_size(plane, 2u, &total) != ULG_ABI_ADAPTER_OK) return ULG_ABI_ADAPTER_ERR_OVERFLOW;
    if (out_plane) *out_plane = plane;
    if (out_total) *out_total = total;
    return ULG_ABI_ADAPTER_OK;
}

static int checked_bdg_dims(size_t Lx, size_t Ly, size_t* out_sites, size_t* out_total) {
    if (Lx == 0u || Ly == 0u) return ULG_ABI_ADAPTER_ERR_BOUNDS;
    size_t sites = 0u;
    if (checked_mul_size(Lx, Ly, &sites) != ULG_ABI_ADAPTER_OK) return ULG_ABI_ADAPTER_ERR_OVERFLOW;
    size_t total = 0u;
    if (checked_mul_size(sites, 3u, &total) != ULG_ABI_ADAPTER_OK) return ULG_ABI_ADAPTER_ERR_OVERFLOW;
    if (out_sites) *out_sites = sites;
    if (out_total) *out_total = total;
    return ULG_ABI_ADAPTER_OK;
}

int ulg_abi_toric_sbnn_index(
    size_t Lx, size_t Ly, size_t x, size_t y, size_t dir, size_t* out_idx
) {
    if (!out_idx) return ULG_ABI_ADAPTER_ERR_NULL;
    size_t total = 0u;
    int rc = checked_toric_dims(Lx, Ly, NULL, &total);
    if (rc != ULG_ABI_ADAPTER_OK) return rc;
    if (x >= Lx || y >= Ly || dir > 1u) return ULG_ABI_ADAPTER_ERR_BOUNDS;
    *out_idx = 2u * (x * Ly + y) + dir;
    return (*out_idx < total) ? ULG_ABI_ADAPTER_OK : ULG_ABI_ADAPTER_ERR_BOUNDS;
}

int ulg_abi_toric_moonlab_index(
    size_t Lx, size_t Ly, size_t x, size_t y, size_t dir, size_t* out_idx
) {
    if (!out_idx) return ULG_ABI_ADAPTER_ERR_NULL;
    size_t plane = 0u, total = 0u;
    int rc = checked_toric_dims(Lx, Ly, &plane, &total);
    if (rc != ULG_ABI_ADAPTER_OK) return rc;
    if (x >= Lx || y >= Ly || dir > 1u) return ULG_ABI_ADAPTER_ERR_BOUNDS;
    *out_idx = dir * plane + (y * Lx + x);
    return (*out_idx < total) ? ULG_ABI_ADAPTER_OK : ULG_ABI_ADAPTER_ERR_BOUNDS;
}

int ulg_abi_toric_sbnn_to_moonlab(
    size_t Lx,
    size_t Ly,
    const int* sbnn_interleaved,
    size_t sbnn_len,
    uint8_t* moonlab_split_out,
    size_t moonlab_len
) {
    if (!sbnn_interleaved || !moonlab_split_out) return ULG_ABI_ADAPTER_ERR_NULL;
    size_t plane = 0u, total = 0u;
    int rc = checked_toric_dims(Lx, Ly, &plane, &total);
    if (rc != ULG_ABI_ADAPTER_OK) return rc;
    if (sbnn_len < total || moonlab_len < total) return ULG_ABI_ADAPTER_ERR_BOUNDS;
    size_t sbnn_bytes = 0u, moonlab_bytes = 0u;
    if (checked_mul_size(total, sizeof(int), &sbnn_bytes) != ULG_ABI_ADAPTER_OK ||
        checked_mul_size(total, sizeof(uint8_t), &moonlab_bytes) != ULG_ABI_ADAPTER_OK) {
        return ULG_ABI_ADAPTER_ERR_OVERFLOW;
    }
    if (byte_ranges_overlap(sbnn_interleaved, sbnn_bytes, moonlab_split_out, moonlab_bytes)) {
        return ULG_ABI_ADAPTER_ERR_OVERLAP;
    }

    for (size_t i = 0u; i < total; ++i) {
        if (sbnn_interleaved[i] != 0 && sbnn_interleaved[i] != 1) return ULG_ABI_ADAPTER_ERR_VALUE;
    }
    for (size_t x = 0u; x < Lx; ++x) {
        for (size_t y = 0u; y < Ly; ++y) {
            for (size_t dir = 0u; dir < 2u; ++dir) {
                size_t s_idx = 2u * (x * Ly + y) + dir;
                size_t m_idx = dir * plane + (y * Lx + x);
                moonlab_split_out[m_idx] = (uint8_t)sbnn_interleaved[s_idx];
            }
        }
    }
    return ULG_ABI_ADAPTER_OK;
}

int ulg_abi_toric_moonlab_to_sbnn(
    size_t Lx,
    size_t Ly,
    const uint8_t* moonlab_split,
    size_t moonlab_len,
    int* sbnn_interleaved_out,
    size_t sbnn_len
) {
    if (!moonlab_split || !sbnn_interleaved_out) return ULG_ABI_ADAPTER_ERR_NULL;
    size_t plane = 0u, total = 0u;
    int rc = checked_toric_dims(Lx, Ly, &plane, &total);
    if (rc != ULG_ABI_ADAPTER_OK) return rc;
    if (moonlab_len < total || sbnn_len < total) return ULG_ABI_ADAPTER_ERR_BOUNDS;
    size_t moonlab_bytes = 0u, sbnn_bytes = 0u;
    if (checked_mul_size(total, sizeof(uint8_t), &moonlab_bytes) != ULG_ABI_ADAPTER_OK ||
        checked_mul_size(total, sizeof(int), &sbnn_bytes) != ULG_ABI_ADAPTER_OK) {
        return ULG_ABI_ADAPTER_ERR_OVERFLOW;
    }
    if (byte_ranges_overlap(moonlab_split, moonlab_bytes, sbnn_interleaved_out, sbnn_bytes)) {
        return ULG_ABI_ADAPTER_ERR_OVERLAP;
    }

    for (size_t i = 0u; i < total; ++i) {
        if (moonlab_split[i] > 1u) return ULG_ABI_ADAPTER_ERR_VALUE;
    }
    for (size_t x = 0u; x < Lx; ++x) {
        for (size_t y = 0u; y < Ly; ++y) {
            for (size_t dir = 0u; dir < 2u; ++dir) {
                size_t m_idx = dir * plane + (y * Lx + x);
                size_t s_idx = 2u * (x * Ly + y) + dir;
                sbnn_interleaved_out[s_idx] = (int)moonlab_split[m_idx];
            }
        }
    }
    return ULG_ABI_ADAPTER_OK;
}

int ulg_abi_toric_sbnn_to_moonlab_hv(
    size_t Lx,
    size_t Ly,
    const int* sbnn_interleaved,
    size_t sbnn_len,
    uint8_t* h_out,
    uint8_t* v_out,
    size_t plane_len
) {
    if (!sbnn_interleaved || !h_out || !v_out) return ULG_ABI_ADAPTER_ERR_NULL;
    size_t plane = 0u, total = 0u;
    int rc = checked_toric_dims(Lx, Ly, &plane, &total);
    if (rc != ULG_ABI_ADAPTER_OK) return rc;
    if (sbnn_len < total || plane_len < plane) return ULG_ABI_ADAPTER_ERR_BOUNDS;
    size_t sbnn_bytes = 0u, plane_bytes = 0u;
    if (checked_mul_size(total, sizeof(int), &sbnn_bytes) != ULG_ABI_ADAPTER_OK ||
        checked_mul_size(plane, sizeof(uint8_t), &plane_bytes) != ULG_ABI_ADAPTER_OK) {
        return ULG_ABI_ADAPTER_ERR_OVERFLOW;
    }
    if (byte_ranges_overlap(h_out, plane_bytes, v_out, plane_bytes) ||
        byte_ranges_overlap(sbnn_interleaved, sbnn_bytes, h_out, plane_bytes) ||
        byte_ranges_overlap(sbnn_interleaved, sbnn_bytes, v_out, plane_bytes)) {
        return ULG_ABI_ADAPTER_ERR_OVERLAP;
    }

    for (size_t i = 0u; i < total; ++i) {
        if (sbnn_interleaved[i] != 0 && sbnn_interleaved[i] != 1) return ULG_ABI_ADAPTER_ERR_VALUE;
    }
    for (size_t x = 0u; x < Lx; ++x) {
        for (size_t y = 0u; y < Ly; ++y) {
            size_t m_plane_idx = y * Lx + x;
            h_out[m_plane_idx] = (uint8_t)sbnn_interleaved[2u * (x * Ly + y) + 0u];
            v_out[m_plane_idx] = (uint8_t)sbnn_interleaved[2u * (x * Ly + y) + 1u];
        }
    }
    return ULG_ABI_ADAPTER_OK;
}

int ulg_abi_toric_moonlab_hv_to_sbnn(
    size_t Lx,
    size_t Ly,
    const uint8_t* h_in,
    const uint8_t* v_in,
    size_t plane_len,
    int* sbnn_interleaved_out,
    size_t sbnn_len
) {
    if (!h_in || !v_in || !sbnn_interleaved_out) return ULG_ABI_ADAPTER_ERR_NULL;
    size_t plane = 0u, total = 0u;
    int rc = checked_toric_dims(Lx, Ly, &plane, &total);
    if (rc != ULG_ABI_ADAPTER_OK) return rc;
    if (plane_len < plane || sbnn_len < total) return ULG_ABI_ADAPTER_ERR_BOUNDS;
    size_t plane_bytes = 0u, sbnn_bytes = 0u;
    if (checked_mul_size(plane, sizeof(uint8_t), &plane_bytes) != ULG_ABI_ADAPTER_OK ||
        checked_mul_size(total, sizeof(int), &sbnn_bytes) != ULG_ABI_ADAPTER_OK) {
        return ULG_ABI_ADAPTER_ERR_OVERFLOW;
    }
    if (byte_ranges_overlap(h_in, plane_bytes, sbnn_interleaved_out, sbnn_bytes) ||
        byte_ranges_overlap(v_in, plane_bytes, sbnn_interleaved_out, sbnn_bytes)) {
        return ULG_ABI_ADAPTER_ERR_OVERLAP;
    }

    for (size_t i = 0u; i < plane; ++i) {
        if (h_in[i] > 1u || v_in[i] > 1u) return ULG_ABI_ADAPTER_ERR_VALUE;
    }
    for (size_t x = 0u; x < Lx; ++x) {
        for (size_t y = 0u; y < Ly; ++y) {
            size_t m_plane_idx = y * Lx + x;
            sbnn_interleaved_out[2u * (x * Ly + y) + 0u] = (int)h_in[m_plane_idx];
            sbnn_interleaved_out[2u * (x * Ly + y) + 1u] = (int)v_in[m_plane_idx];
        }
    }
    return ULG_ABI_ADAPTER_OK;
}

int ulg_abi_bdg_spin_index_row_major(
    size_t Lx, size_t Ly, size_t ix, size_t iy, size_t comp, size_t* out_idx
) {
    if (!out_idx) return ULG_ABI_ADAPTER_ERR_NULL;
    size_t total = 0u;
    int rc = checked_bdg_dims(Lx, Ly, NULL, &total);
    if (rc != ULG_ABI_ADAPTER_OK) return rc;
    if (ix >= Lx || iy >= Ly || comp >= 3u) return ULG_ABI_ADAPTER_ERR_BOUNDS;
    *out_idx = 3u * (ix * Ly + iy) + comp;
    return (*out_idx < total) ? ULG_ABI_ADAPTER_OK : ULG_ABI_ADAPTER_ERR_BOUNDS;
}

int ulg_abi_bdg_spin_index_col_major(
    size_t Lx, size_t Ly, size_t ix, size_t iy, size_t comp, size_t* out_idx
) {
    if (!out_idx) return ULG_ABI_ADAPTER_ERR_NULL;
    size_t total = 0u;
    int rc = checked_bdg_dims(Lx, Ly, NULL, &total);
    if (rc != ULG_ABI_ADAPTER_OK) return rc;
    if (ix >= Lx || iy >= Ly || comp >= 3u) return ULG_ABI_ADAPTER_ERR_BOUNDS;
    *out_idx = 3u * (iy * Lx + ix) + comp;
    return (*out_idx < total) ? ULG_ABI_ADAPTER_OK : ULG_ABI_ADAPTER_ERR_BOUNDS;
}

int ulg_abi_bdg_spin_row_to_col_major(
    size_t Lx,
    size_t Ly,
    const double* row_major_in,
    size_t in_len,
    double* col_major_out,
    size_t out_len
) {
    if (!row_major_in || !col_major_out) return ULG_ABI_ADAPTER_ERR_NULL;
    size_t total = 0u;
    int rc = checked_bdg_dims(Lx, Ly, NULL, &total);
    if (rc != ULG_ABI_ADAPTER_OK) return rc;
    if (in_len < total || out_len < total) return ULG_ABI_ADAPTER_ERR_BOUNDS;
    size_t total_bytes = 0u;
    if (checked_mul_size(total, sizeof(double), &total_bytes) != ULG_ABI_ADAPTER_OK) {
        return ULG_ABI_ADAPTER_ERR_OVERFLOW;
    }
    if (byte_ranges_overlap(row_major_in, total_bytes, col_major_out, total_bytes)) {
        return ULG_ABI_ADAPTER_ERR_OVERLAP;
    }

    for (size_t i = 0u; i < total; ++i) {
        if (!isfinite(row_major_in[i])) return ULG_ABI_ADAPTER_ERR_VALUE;
    }
    for (size_t ix = 0u; ix < Lx; ++ix) {
        for (size_t iy = 0u; iy < Ly; ++iy) {
            size_t r_base = 3u * (ix * Ly + iy);
            size_t c_base = 3u * (iy * Lx + ix);
            for (size_t a = 0u; a < 3u; ++a) {
                col_major_out[c_base + a] = row_major_in[r_base + a];
            }
        }
    }
    return ULG_ABI_ADAPTER_OK;
}

int ulg_abi_bdg_spin_col_to_row_major(
    size_t Lx,
    size_t Ly,
    const double* col_major_in,
    size_t in_len,
    double* row_major_out,
    size_t out_len
) {
    if (!col_major_in || !row_major_out) return ULG_ABI_ADAPTER_ERR_NULL;
    size_t total = 0u;
    int rc = checked_bdg_dims(Lx, Ly, NULL, &total);
    if (rc != ULG_ABI_ADAPTER_OK) return rc;
    if (in_len < total || out_len < total) return ULG_ABI_ADAPTER_ERR_BOUNDS;
    size_t total_bytes = 0u;
    if (checked_mul_size(total, sizeof(double), &total_bytes) != ULG_ABI_ADAPTER_OK) {
        return ULG_ABI_ADAPTER_ERR_OVERFLOW;
    }
    if (byte_ranges_overlap(col_major_in, total_bytes, row_major_out, total_bytes)) {
        return ULG_ABI_ADAPTER_ERR_OVERLAP;
    }

    for (size_t i = 0u; i < total; ++i) {
        if (!isfinite(col_major_in[i])) return ULG_ABI_ADAPTER_ERR_VALUE;
    }
    for (size_t ix = 0u; ix < Lx; ++ix) {
        for (size_t iy = 0u; iy < Ly; ++iy) {
            size_t r_base = 3u * (ix * Ly + iy);
            size_t c_base = 3u * (iy * Lx + ix);
            for (size_t a = 0u; a < 3u; ++a) {
                row_major_out[r_base + a] = col_major_in[c_base + a];
            }
        }
    }
    return ULG_ABI_ADAPTER_OK;
}

int ulg_abi_bdg_spin_aos_to_soa(
    size_t Lx,
    size_t Ly,
    const double* aos_in,
    size_t in_len,
    double* soa_out,
    size_t out_len
) {
    if (!aos_in || !soa_out) return ULG_ABI_ADAPTER_ERR_NULL;
    size_t sites = 0u, total = 0u;
    int rc = checked_bdg_dims(Lx, Ly, &sites, &total);
    if (rc != ULG_ABI_ADAPTER_OK) return rc;
    if (in_len < total || out_len < total) return ULG_ABI_ADAPTER_ERR_BOUNDS;
    size_t total_bytes = 0u;
    if (checked_mul_size(total, sizeof(double), &total_bytes) != ULG_ABI_ADAPTER_OK) {
        return ULG_ABI_ADAPTER_ERR_OVERFLOW;
    }
    if (byte_ranges_overlap(aos_in, total_bytes, soa_out, total_bytes)) {
        return ULG_ABI_ADAPTER_ERR_OVERLAP;
    }

    for (size_t i = 0u; i < total; ++i) {
        if (!isfinite(aos_in[i])) return ULG_ABI_ADAPTER_ERR_VALUE;
    }
    for (size_t ix = 0u; ix < Lx; ++ix) {
        for (size_t iy = 0u; iy < Ly; ++iy) {
            size_t site = ix * Ly + iy;
            for (size_t a = 0u; a < 3u; ++a) {
                soa_out[a * sites + site] = aos_in[3u * site + a];
            }
        }
    }
    return ULG_ABI_ADAPTER_OK;
}

int ulg_abi_bdg_spin_soa_to_aos(
    size_t Lx,
    size_t Ly,
    const double* soa_in,
    size_t in_len,
    double* aos_out,
    size_t out_len
) {
    if (!soa_in || !aos_out) return ULG_ABI_ADAPTER_ERR_NULL;
    size_t sites = 0u, total = 0u;
    int rc = checked_bdg_dims(Lx, Ly, &sites, &total);
    if (rc != ULG_ABI_ADAPTER_OK) return rc;
    if (in_len < total || out_len < total) return ULG_ABI_ADAPTER_ERR_BOUNDS;
    size_t total_bytes = 0u;
    if (checked_mul_size(total, sizeof(double), &total_bytes) != ULG_ABI_ADAPTER_OK) {
        return ULG_ABI_ADAPTER_ERR_OVERFLOW;
    }
    if (byte_ranges_overlap(soa_in, total_bytes, aos_out, total_bytes)) {
        return ULG_ABI_ADAPTER_ERR_OVERLAP;
    }

    for (size_t i = 0u; i < total; ++i) {
        if (!isfinite(soa_in[i])) return ULG_ABI_ADAPTER_ERR_VALUE;
    }
    for (size_t ix = 0u; ix < Lx; ++ix) {
        for (size_t iy = 0u; iy < Ly; ++iy) {
            size_t site = ix * Ly + iy;
            for (size_t a = 0u; a < 3u; ++a) {
                aos_out[3u * site + a] = soa_in[a * sites + site];
            }
        }
    }
    return ULG_ABI_ADAPTER_OK;
}
