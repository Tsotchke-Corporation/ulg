import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SCHROEDER_SPATIAL_EPOCH_HEADER_WORDS,
  SCHROEDER_SPATIAL_EPOCH_KEY_WORDS,
  SCHROEDER_SPATIAL_EPOCH_MAGIC
} from '../ulg-gpu-abi/src/schroederSpatialEpoch.js';
import {
  SCHROEDER_TILE_AUX_MAGIC,
  SCHROEDER_TILE_AUX_WORDS,
  SS_ACTIVE_FILTER,
  SS_INGESTION_MODES,
  buildSchroederDirectoryLookupWgsl,
  computeSchroederDirectoryWordLayout
} from '../src/runtime/sph/schroederSpatialDirectoryGpu.js';
import {
  PPF_CUBIC_BARRIER_CORE_WGSL,
  ULG_PPF_CORE_SCHEMA
} from '../src/runtime/sph/ppfCoreWgsl.js';

test('SchroederSpatialDirectory word layout matches canonical SSE1 + SST1 contract', () => {
  const layout = computeSchroederDirectoryWordLayout({
    entityCapacity: 1024,
    maxMembers: 8192,
    tileDims: [16, 12, 16]
  });
  assert.equal(layout.headerWords, SCHROEDER_SPATIAL_EPOCH_HEADER_WORDS);
  assert.equal(layout.keysOffsetWords, 48);
  assert.equal(layout.tileCellCount, 3072);
  assert.equal(layout.maxUniqueCells, 3072);
  assert.equal(
    layout.offsetsOffsetWords,
    48 + layout.maxUniqueCells * SCHROEDER_SPATIAL_EPOCH_KEY_WORDS
  );
  assert.equal(
    layout.membersOffsetWords,
    layout.offsetsOffsetWords + layout.maxUniqueCells + 1
  );
  assert.equal(
    layout.entityToCellOffsetWords,
    layout.membersOffsetWords + layout.maxMembers
  );
  assert.equal(
    layout.auxOffsetWords,
    layout.entityToCellOffsetWords + layout.entityCapacity
  );
  assert.equal(
    layout.tileLutOffsetWords,
    layout.auxOffsetWords + SCHROEDER_TILE_AUX_WORDS
  );
  assert.equal(
    layout.totalDirWords,
    layout.tileLutOffsetWords + layout.tileCellCount
  );
  assert.equal(layout.totalDirBytes % 16, 0);
});

test('SchroederSpatialDirectory rejects tile counts exceeding 2-level Blelloch limit', () => {
  assert.throws(() => computeSchroederDirectoryWordLayout({
    entityCapacity: 64,
    maxMembers: 64,
    tileDims: [128, 64, 64]
  }), RangeError);
});

test('buildSchroederDirectoryLookupWgsl emits SSE1 and SST1 magic and lookup helpers', () => {
  const wgsl = buildSchroederDirectoryLookupWgsl({ bufferName: 'dir_buf' });
  assert.match(wgsl, new RegExp(`${SCHROEDER_SPATIAL_EPOCH_MAGIC}u`));
  assert.match(wgsl, new RegExp(`${SCHROEDER_TILE_AUX_MAGIC}u`));
  assert.match(wgsl, /fn ss_dir_find_cell_exact/);
  assert.match(wgsl, /fn ss_dir_lookup_cell/);
  assert.match(wgsl, /struct SsDirFastView/);
  assert.match(wgsl, /fn ss_dir_load_fast_view/);
  assert.match(wgsl, /fn ss_dir_lookup_cell_fast/);
  assert.match(wgsl, /dir_buf\[/);
  assert.equal(SS_INGESTION_MODES.POINTS, 'points');
  assert.equal(SS_INGESTION_MODES.AABB_BODIES, 'aabb-bodies');
  assert.equal(SS_ACTIVE_FILTER.HYBRID_BODY_INTACT, 2);
});

test('PPF_CUBIC_BARRIER_CORE_WGSL exports canonical Ando cubic-barrier and 3x3 Jacobi core', () => {
  assert.equal(ULG_PPF_CORE_SCHEMA, 'peercompute.ulg.ppf-cubic-barrier-core.v1');
  assert.match(PPF_CUBIC_BARRIER_CORE_WGSL, /fn ppf_cubic_barrier_weight/);
  assert.match(PPF_CUBIC_BARRIER_CORE_WGSL, /fn ppf_coulomb_slip_fraction/);
  assert.match(PPF_CUBIC_BARRIER_CORE_WGSL, /fn ppf_solve_sym3_gram_jacobi/);
});
