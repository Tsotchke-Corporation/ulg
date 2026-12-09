/**
 * @file ulg_world_protobuf.h
 * @brief Protobuf wire-format checkpoint persistence (`ulg.world.v2`) for `libulg_core`.
 *
 * Wire-compatible with Eshkol's `inc/eshkol/core/protobuf_wire.h` and
 * `lib/core/protobuf.esk`. Uses strict bounds-checked varint/fixed64/LEN decoding,
 * live TensorCore FIPS 180-4 SHA-256 (`tc_buffer_sha256`) authentication,
 * ABI-v2 fingerprint verification (`ulg-world-v2:abi2h32s6a16`), and atomic
 * temp-file `fsync` + `rename` persistence.
 */

#ifndef ULG_CORE_SDK_ULG_WORLD_PROTOBUF_H
#define ULG_CORE_SDK_ULG_WORLD_PROTOBUF_H

#include "ulg_world_abi.h"

#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

/**
 * Save `w` as a canonical `ulg.world.v2.UlgWorldCheckpointV2` Protobuf wire
 * file at `path` (atomic sibling temp file + fflush + fsync + rename).
 */
ulg_status_t ulg_world_checkpoint_save_proto(const ulg_world_t* w, const char* path);

/**
 * Load and cryptographically verify a `ulg.world.v2.UlgWorldCheckpointV2`
 * Protobuf wire file from `path`. Rejects truncated/corrupted wire frames,
 * SHA-256 mismatches, ABI-v2 fingerprint mismatches, and out-of-envelope state
 * fail-closed.
 */
ulg_status_t ulg_world_checkpoint_load_proto(const char* path, ulg_world_t** out_world);

/* ---- Internal libulg_core bridge between ulg_world_core.c & ulg_world_protobuf.c ---- */

typedef struct ulg_proto_world_snapshot_t {
    uint32_t        abi_version;
    char            abi_fingerprint[64];
    uint64_t        step;
    double          sim_time_s;
    uint32_t        particle_count;
    uint32_t        material_count;
    const double*   pos_x;
    const double*   pos_y;
    const double*   pos_z;
    const double*   vel_x;
    const double*   vel_y;
    const double*   vel_z;
    const double*   mass;
    const double*   enthalpy;
    const double*   temperature;
    const double*   J;
    const uint32_t* material_id;
    const double*   apic_c; /* 9 * particle_count */
    char            state_sha256[65];
} ulg_proto_world_snapshot_t;

ulg_status_t ulg_world_internal_export_proto_snapshot(
    const ulg_world_t* w,
    ulg_proto_world_snapshot_t* out_snap,
    uint8_t** out_materials_blob,
    size_t* out_materials_blob_len
);

ulg_status_t ulg_world_internal_import_proto_snapshot(
    const ulg_proto_world_snapshot_t* snap,
    const uint8_t* materials_blob,
    size_t materials_blob_len,
    ulg_world_t** out_world
);

ulg_status_t ulg_world_internal_sha256(
    const void* data,
    size_t len,
    uint8_t out_digest[32],
    char out_hex[65]
);

#ifdef __cplusplus
}
#endif

#endif /* ULG_CORE_SDK_ULG_WORLD_PROTOBUF_H */
