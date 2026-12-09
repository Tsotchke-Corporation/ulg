/**
 * @file abi_adapters.h
 * @brief Zero-Bug Memory-Layout & ABI Adapters Between MoonLab v1.4.0 and SbNN.
 *
 * Strictly portable C11 (`-std=c11 -O2 -Wall -Wextra -Werror`) implementing:
 *   1. Toric Code link layout adapter:
 *        - SbNN interleaved `int[2*Lx*Ly]`: `idx(x, y, dir) = 2 * (x * Ly + y) + dir`
 *          (`dir=0` horizontal, `dir=1` vertical)
 *        - MoonLab split `uint8_t[2*Lx*Ly]`: horizontal block `[0..Lx*Ly)` indexed
 *          `y * Lx + x`, vertical block `[Lx*Ly..2*Lx*Ly)` indexed `Lx*Ly + y * Lx + x`.
 *   2. Non-square 2D BdG spin-field layout adapters (`Lx != Ly`, e.g. `5x9`):
 *        - SbNN row-major AoS: `m[3 * (ix * Ly + iy) + a]`
 *        - Column-major AoS:   `m[3 * (iy * Lx + ix) + a]`
 *        - Planar SoA:         `m[a * (Lx * Ly) + ix * Ly + iy]`
 *      with strict bounds, overflow, bit-range, and finite-value validation.
 */

#ifndef ULG_CORE_BRIDGES_ABI_ADAPTERS_H
#define ULG_CORE_BRIDGES_ABI_ADAPTERS_H

#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

typedef enum UlgAbiAdapterStatus {
    ULG_ABI_ADAPTER_OK              =  0,
    ULG_ABI_ADAPTER_ERR_NULL        = -1,
    ULG_ABI_ADAPTER_ERR_BOUNDS      = -2,
    ULG_ABI_ADAPTER_ERR_OVERFLOW    = -3,
    ULG_ABI_ADAPTER_ERR_VALUE       = -4,
    ULG_ABI_ADAPTER_ERR_OVERLAP     = -5
} UlgAbiAdapterStatus;

/** Checked index helper for SbNN interleaved toric link: `2 * (x * Ly + y) + dir`. */
int ulg_abi_toric_sbnn_index(
    size_t Lx, size_t Ly, size_t x, size_t y, size_t dir, size_t* out_idx
);

/** Checked index helper for MoonLab split toric link: `dir*(Lx*Ly) + y*Lx + x`. */
int ulg_abi_toric_moonlab_index(
    size_t Lx, size_t Ly, size_t x, size_t y, size_t dir, size_t* out_idx
);

/**
 * Convert SbNN interleaved toric link array `int[2*Lx*Ly]` (values in {0, 1})
 * to MoonLab split horizontal/vertical `uint8_t[2*Lx*Ly]`.
 * Fails closed on NULL, zero dimensions, overflow, out-of-range values (not 0/1),
 * or insufficient output length.
 */
int ulg_abi_toric_sbnn_to_moonlab(
    size_t Lx,
    size_t Ly,
    const int* sbnn_interleaved,
    size_t sbnn_len,
    uint8_t* moonlab_split_out,
    size_t moonlab_len
);

/**
 * Convert MoonLab split horizontal/vertical `uint8_t[2*Lx*Ly]` (values in {0, 1})
 * back to SbNN interleaved `int[2*Lx*Ly]`.
 */
int ulg_abi_toric_moonlab_to_sbnn(
    size_t Lx,
    size_t Ly,
    const uint8_t* moonlab_split,
    size_t moonlab_len,
    int* sbnn_interleaved_out,
    size_t sbnn_len
);

/**
 * Convert SbNN interleaved toric link array into separate MoonLab horizontal
 * (`h_out[Lx*Ly]`) and vertical (`v_out[Lx*Ly]`) `uint8_t` arrays.
 */
int ulg_abi_toric_sbnn_to_moonlab_hv(
    size_t Lx,
    size_t Ly,
    const int* sbnn_interleaved,
    size_t sbnn_len,
    uint8_t* h_out,
    uint8_t* v_out,
    size_t plane_len
);

/**
 * Convert separate MoonLab horizontal (`h_in[Lx*Ly]`) and vertical (`v_in[Lx*Ly]`)
 * `uint8_t` arrays back to SbNN interleaved `int[2*Lx*Ly]`.
 */
int ulg_abi_toric_moonlab_hv_to_sbnn(
    size_t Lx,
    size_t Ly,
    const uint8_t* h_in,
    const uint8_t* v_in,
    size_t plane_len,
    int* sbnn_interleaved_out,
    size_t sbnn_len
);

/** Checked index helper for SbNN BdG spin field (row-major): `3 * (ix * Ly + iy) + a`. */
int ulg_abi_bdg_spin_index_row_major(
    size_t Lx, size_t Ly, size_t ix, size_t iy, size_t comp, size_t* out_idx
);

/** Checked index helper for column-major BdG spin field: `3 * (iy * Lx + ix) + a`. */
int ulg_abi_bdg_spin_index_col_major(
    size_t Lx, size_t Ly, size_t ix, size_t iy, size_t comp, size_t* out_idx
);

/**
 * Convert non-square BdG spin field from SbNN row-major AoS `3*(ix*Ly+iy)+a`
 * to column-major AoS `3*(iy*Lx+ix)+a` (safe for `Lx != Ly`, rejects aliasing).
 */
int ulg_abi_bdg_spin_row_to_col_major(
    size_t Lx,
    size_t Ly,
    const double* row_major_in,
    size_t in_len,
    double* col_major_out,
    size_t out_len
);

/**
 * Inverse adapter: column-major AoS `3*(iy*Lx+ix)+a` -> SbNN row-major AoS `3*(ix*Ly+iy)+a`.
 */
int ulg_abi_bdg_spin_col_to_row_major(
    size_t Lx,
    size_t Ly,
    const double* col_major_in,
    size_t in_len,
    double* row_major_out,
    size_t out_len
);

/**
 * Convert SbNN row-major AoS `3*(ix*Ly+iy)+a` to planar SoA `a*(Lx*Ly) + ix*Ly + iy`.
 */
int ulg_abi_bdg_spin_aos_to_soa(
    size_t Lx,
    size_t Ly,
    const double* aos_in,
    size_t in_len,
    double* soa_out,
    size_t out_len
);

/**
 * Convert planar SoA `a*(Lx*Ly) + ix*Ly + iy` back to SbNN row-major AoS `3*(ix*Ly+iy)+a`.
 */
int ulg_abi_bdg_spin_soa_to_aos(
    size_t Lx,
    size_t Ly,
    const double* soa_in,
    size_t in_len,
    double* aos_out,
    size_t out_len
);

#ifdef __cplusplus
}
#endif

#endif /* ULG_CORE_BRIDGES_ABI_ADAPTERS_H */
