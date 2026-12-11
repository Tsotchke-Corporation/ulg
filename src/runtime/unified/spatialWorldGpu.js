// ONE Canonical GPU Spatial Authority (`src/runtime/unified/spatialWorldGpu.js`)
//
// Owns ALL resident GPU state buffers for a `SpatialWorld` in strict SI units (meters,
// seconds, kilograms, Pascals, Kelvin, Tesla, Amperes):
//   - ActiveGrid3D (Fluid/Gas/Multiphase FVM cells, EM/MHD cells, Multigroup Neutron cells)
//   - UnifiedShellMesh (64-byte UnifiedSolidNode + 80-byte UnifiedShellElem, shared with renderer!)
//   - Relativistic 6D Accelerator Beam Particles (48-byte UnifiedBeamParticle)
//   - Passively Advected Visualization Tracers (32-byte UnifiedTracer)
//   - Shared Material Closure Bank buffer (128-byte UnifiedMatRow)
//   - Shared Gate-0 `fft3dWebGpu` workspace (when periodic spectral Poisson/EM is enabled)
//
// ZERO JS lineage/authentication/retirement/receipt ceremony.
// ZERO private grids owned by individual operators: every operator receives its spatial
// views exclusively from this `SpatialWorld`.

import {
  ULG_UNIFIED_ABI_SCHEMA,
  UNIFIED_MAT_ROW_BYTES,
  UNIFIED_SOLID_NODE_BYTES,
  UNIFIED_SHELL_ELEM_BYTES,
  UNIFIED_FLUID_CELL_BYTES,
  UNIFIED_EM_CELL_BYTES,
  UNIFIED_NEUTRON_CELL_BYTES,
  UNIFIED_BEAM_PARTICLE_BYTES,
  UNIFIED_TRACER_BYTES,
  UNIFIED_MPM_PARTICLE_BYTES,
  UNIFIED_MPM_META_BYTES,
  UNIFIED_MPM_GEOM_BYTES,
  UNIFIED_MPM_BOND_BYTES,
  UNIFIED_MPM_XPBD_ACCUM_BYTES,
  UNIFIED_MPM_MELT_VOXEL_BYTES,
  UNIFIED_MPM_GRID_NODE_BYTES,
  UNIFIED_SOLID_VOXEL_BYTES,
  UNIFIED_WRENCH_BYTES,
  GPU_BUFFER_USAGE
} from './unifiedAbi.js';
import { buildUnifiedMaterialClosureBank } from './materialClosureBank.js';
import { buildUnifiedEshkolClosureBank } from './unifiedEshkolClosures.js';
import { createFft3dWorkspaceWebGpu } from '../gpuMath/fft3dWebGpu.js';
import { LAW_SPATIAL_AUTHORITIES } from '../sph/lawAdapterContract.js';
import {
  createSchroederScaleAtlasPlan,
  createSchroederScaleChartDescriptor,
  packSchroederScaleAtlasChartTable
} from '../../../ulg-gpu-abi/src/schroederSpatialScaleAtlas.js';
import {
  createSchroederSpatialDirectoryBuilderGpu
} from '../sph/schroederSpatialDirectoryGpu.js';

export const ULG_SPATIAL_WORLD_SCHEMA = 'ulg.unified.spatial-world.v1';

/**
 * Create a strict-SI, GPU-resident `SpatialWorld` on the given `GPUDevice`.
 */
export function createSpatialWorldGpu(device, {
  label = 'ulg-unified-world',
  gridDims = [24, 16, 16],
  domainMinM = [-3.0, 0.0, -2.0],
  domainMaxM = [3.0, 4.0, 2.0],
  eosMode = 0, // 0 = IAPWS-97 H2O/Steam, 1 = Ideal Multi-Species Gas/Chem, 2 = FLiBe Molten Salt
  ambientPressurePa = 101325.0,
  ambientTempK = 300.0,
  gravityY = -9.81,
  enableFluid = false,
  enableSolid = false,
  enableEm = false,
  enableNeutrons = false,
  enableBeam = false,
  enableMpm = false,
  enableFftN = 0, // Power of 2 (e.g., 16 or 32) if periodic 3D FFT solver is needed
  solidNodesInit = null, // Float32Array (N * 16)
  solidElemsInit = null, // ArrayBuffer (E * 80)
  fluidCellsInit = null, // Float32Array (nx*ny*nz * 16)
  emCellsInit = null,    // Float32Array (nx*ny*nz * 12)
  neutronCellsInit = null, // Float32Array (nx*ny*nz * 16)
  beamParticlesInit = null, // Float32Array (B * 12)
  mpmParticlesInit = null, // Float32Array (M * 32)
  mpmMetaInit = null,      // Uint32Array (M * 4)
  mpmGeomInit = null,      // Optional Float32Array (M * 8: half_ext_kind, orient_rmid)
  mpmBondsInit = null,     // Optional ArrayBuffer/TypedArray (B * 32: UnifiedMpmBond)
  mpmBondCount = null,     // Optional explicit bond count (null defaults to mpmBondsInit byteLength / 32; 0 disables bonds)
  mpmCapacity = 0,         // Total MPM capacity (>= initCount, extra slots = spare pool for shell rupture/melt)
  mpmGridDims = null,      // Optional [mnx, mny, mnz] for MPM Eulerian transfer grid
  mpmMeltGridDims = null,  // Optional [nx, ny, nz] for GPU molten-phase smooth isosurface grid (default [48,48,48])
  mpmDomainMinM = null,    // Optional [x, y, z] min for MPM grid (defaults to domainMinM)
  mpmDomainMaxM = null,    // Optional [x, y, z] max for MPM grid (defaults to domainMaxM)
  customMaterialPacked = null, // Optional Float32Array of arbitrary Gate 1-2 UnifiedMatRow (32 floats/row)
  customMaterialBank = null,   // Optional metadata bank companion for customMaterialPacked
  enableSolidVoxels = false,   // Optional ActiveGrid3D-aligned UnifiedSolidVoxel field (96 B/cell)
  solidBodyCount = 0,          // Optional rigid-body wrench accumulator count (32 B/body)
  tracerCount = 0
} = {}) {
  if (!device || typeof device.createBuffer !== 'function') {
    throw new TypeError('createSpatialWorldGpu requires a live WebGPU GPUDevice');
  }

  const nx = Math.max(2, Math.trunc(Number(gridDims[0]) || 16));
  const ny = Math.max(2, Math.trunc(Number(gridDims[1]) || 16));
  const nz = Math.max(2, Math.trunc(Number(gridDims[2]) || 16));
  const cellCount = nx * ny * nz;

  const minM = [Number(domainMinM[0]) || 0, Number(domainMinM[1]) || 0, Number(domainMinM[2]) || 0];
  const maxM = [Number(domainMaxM[0]) || 1, Number(domainMaxM[1]) || 1, Number(domainMaxM[2]) || 1];
  const dx = Math.max(1e-4, (maxM[0] - minM[0]) / nx);
  const dy = Math.max(1e-4, (maxM[1] - minM[1]) / ny);
  const dz = Math.max(1e-4, (maxM[2] - minM[2]) / nz);

  const maxBind = Number(device.limits?.maxStorageBufferBindingSize) || 128 * 1024 * 1024;
  const allocStorage = (name, byteSize, extraUsage = 0) => {
    const safeBytes = Math.min(maxBind, Math.max(64, Math.ceil(byteSize / 16) * 16));
    return device.createBuffer({
      label: `${label}-${name}`,
      size: safeBytes,
      usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST | GPU_BUFFER_USAGE.COPY_SRC | extraUsage
    });
  };

  // 1. Canonical Material Closure Bank (128 B/mat — supports arbitrary Gate 1-2 Z=1..118 + compound banks!)
  const defaultMaterialBank = customMaterialPacked ? null : buildUnifiedMaterialClosureBank();
  const materialBank = customMaterialBank || defaultMaterialBank;
  const materialPacked = customMaterialPacked || defaultMaterialBank.packed;
  const materialBuf = allocStorage('materials', materialPacked.byteLength);
  device.queue.writeBuffer(materialBuf, 0, materialPacked);

  const eshkolClosureBank = buildUnifiedEshkolClosureBank();
  const eshkolTableBuf = allocStorage('eshkol-closures', eshkolClosureBank.packed.data.byteLength);
  device.queue.writeBuffer(eshkolTableBuf, 0, eshkolClosureBank.packed.data);

  // 1b. Canonical Schroeder (SS) 48-OOM Scale Chart Descriptor & GPU Record (ADR-0003)
  // Every derived view of this SpatialWorld (Eulerian leaf grid, MPM mechanics field,
  // and SSE1 exact-near / coarse-body directories) anchors to this single Schroeder chart!
  const baseSpacingM = Math.max(1e-4, Math.min(dx, dy, dz));
  const scaleChart = createSchroederScaleChartDescriptor({
    chartId: 0,
    globalBaseLevel: 0,
    localMinLevel: -2,
    localMaxLevel: 4,
    referenceSpacingM: baseSpacingM,
    localBaseSpacingM: baseSpacingM,
    originInParentUnits: minM,
    label: `${label}-ss-chart`
  });
  const scaleAtlasPlan = createSchroederScaleAtlasPlan({
    referenceSpacingM: baseSpacingM,
    charts: [scaleChart]
  });
  const scaleChartWords = packSchroederScaleAtlasChartTable(scaleAtlasPlan);
  const scaleChartBuf = allocStorage('ss-scale-chart', scaleChartWords.byteLength);
  device.queue.writeBuffer(scaleChartBuf, 0, scaleChartWords);
  const ownedSpatialDirectories = [];

  // 2. Canonical ActiveGridHeader uniform (64 bytes)
  const gridHeaderBuf = device.createBuffer({
    label: `${label}-grid-header`,
    size: 64,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });
  const gridHeaderAb = new ArrayBuffer(64);
  const writeGridHeader = (dtS, simTimeS, overrides = {}) => {
    const u32 = new Uint32Array(gridHeaderAb, 0, 4);
    const f32 = new Float32Array(gridHeaderAb, 16, 12);
    u32[0] = nx;
    u32[1] = ny;
    u32[2] = nz;
    u32[3] = cellCount;
    f32[0] = minM[0];
    f32[1] = minM[1];
    f32[2] = minM[2];
    f32[3] = Math.max(1e-9, Number(dtS) || 1e-3);
    f32[4] = dx;
    f32[5] = dy;
    f32[6] = dz;
    f32[7] = Number.isFinite(overrides.gravityY) ? overrides.gravityY : gravityY;
    f32[8] = Number.isFinite(overrides.eosMode) ? overrides.eosMode : eosMode;
    f32[9] = Number.isFinite(overrides.ambientPressurePa) ? overrides.ambientPressurePa : ambientPressurePa;
    f32[10] = Number.isFinite(overrides.ambientTempK) ? overrides.ambientTempK : ambientTempK;
    f32[11] = Number(simTimeS) || 0;
    device.queue.writeBuffer(gridHeaderBuf, 0, gridHeaderAb);
  };
  writeGridHeader(1e-3, 0);

  // 3. Fluid/Multiphase FVM Ping-Pong Buffers (ActiveGrid3D)
  const hasFluid = Boolean(enableFluid || fluidCellsInit);
  const fluidBytes = hasFluid ? (cellCount * UNIFIED_FLUID_CELL_BYTES) : UNIFIED_FLUID_CELL_BYTES;
  const fluidBufA = allocStorage('fluid-a', fluidBytes);
  const fluidBufB = allocStorage('fluid-b', fluidBytes);
  // Boundary-condition / solid-coupling auxiliary buffer per cell (4 floats = 16 B/cell: wall_q_w, wall_px, wall_py, wall_pz)
  const fsiCellCouplingBuf = allocStorage('fsi-cell-coupling', hasFluid ? cellCount * 16 : 64);
  if (fluidCellsInit) {
    device.queue.writeBuffer(fluidBufA, 0, fluidCellsInit);
    device.queue.writeBuffer(fluidBufB, 0, fluidCellsInit);
  }

  // 4. Unified Solid Shell Buffers (exact 64-byte UnifiedSolidNode + 80-byte UnifiedShellElem + 16-byte AdjElems)
  const solidNodeCount = solidNodesInit ? Math.floor(solidNodesInit.byteLength / UNIFIED_SOLID_NODE_BYTES) : 0;
  const solidElemCount = solidElemsInit ? Math.floor(solidElemsInit.byteLength / UNIFIED_SHELL_ELEM_BYTES) : 0;
  const hasSolid = Boolean(enableSolid || (solidNodeCount > 0 && solidElemCount > 0));
  const solidNodesBuf = allocStorage(
    'solid-nodes',
    Math.max(UNIFIED_SOLID_NODE_BYTES, solidNodeCount * UNIFIED_SOLID_NODE_BYTES),
    GPU_BUFFER_USAGE.VERTEX
  );
  const solidElemsBuf = allocStorage(
    'solid-elems',
    Math.max(UNIFIED_SHELL_ELEM_BYTES, solidElemCount * UNIFIED_SHELL_ELEM_BYTES)
  );
  const solidAdjElemsBuf = allocStorage(
    'solid-adj-elems',
    Math.max(16, solidElemCount * 16)
  );
  if (solidNodesInit && solidNodeCount > 0) device.queue.writeBuffer(solidNodesBuf, 0, solidNodesInit);
  if (solidElemsInit && solidElemCount > 0) {
    device.queue.writeBuffer(solidElemsBuf, 0, solidElemsInit);
    // Auto-derive exact half-edge neighbor element indices `[nb0, nb1, nb2, 0]` (`0xffffffff` on boundary)
    // so shared Kirchhoff-Love hinges release cleanly whenever EITHER adjacent triangle ruptures/melts!
    const elU32 = solidElemsInit instanceof ArrayBuffer
      ? new Uint32Array(solidElemsInit)
      : new Uint32Array(solidElemsInit.buffer, solidElemsInit.byteOffset, Math.floor(solidElemsInit.byteLength / 4));
    const edgeMap = new Map();
    for (let e = 0; e < solidElemCount; e += 1) {
      const o = e * 20;
      const n0 = elU32[o + 0], n1 = elU32[o + 1], n2 = elU32[o + 2];
      const edges = [[n0, n1], [n1, n2], [n2, n0]];
      for (let le = 0; le < 3; le += 1) {
        const a = edges[le][0], b = edges[le][1];
        const key = a < b ? `${a}:${b}` : `${b}:${a}`;
        let list = edgeMap.get(key);
        if (!list) { list = []; edgeMap.set(key, list); }
        list.push(e);
      }
    }
    const adjU32 = new Uint32Array(Math.max(1, solidElemCount) * 4);
    adjU32.fill(0xffffffff);
    for (let e = 0; e < solidElemCount; e += 1) {
      const o = e * 20;
      const n0 = elU32[o + 0], n1 = elU32[o + 1], n2 = elU32[o + 2];
      const edges = [[n0, n1], [n1, n2], [n2, n0]];
      for (let le = 0; le < 3; le += 1) {
        const a = edges[le][0], b = edges[le][1];
        const key = a < b ? `${a}:${b}` : `${b}:${a}`;
        const list = edgeMap.get(key);
        if (list) {
          for (let k = 0; k < list.length; k += 1) {
            if (list[k] !== e) { adjU32[e * 4 + le] = list[k] >>> 0; break; }
          }
        }
      }
      adjU32[e * 4 + 3] = 0;
    }
    device.queue.writeBuffer(solidAdjElemsBuf, 0, adjU32);
  }

  // 5. EM / MHD Grid Buffers (ActiveGrid3D)
  const hasEm = Boolean(enableEm || emCellsInit);
  const emBytes = hasEm ? (cellCount * UNIFIED_EM_CELL_BYTES) : UNIFIED_EM_CELL_BYTES;
  const emBufA = allocStorage('em-a', emBytes);
  const emBufB = allocStorage('em-b', emBytes);
  if (emCellsInit) {
    device.queue.writeBuffer(emBufA, 0, emCellsInit);
    device.queue.writeBuffer(emBufB, 0, emCellsInit);
  }

  // 6. Multigroup Neutron + Keepin Precursors + Bateman Grid Buffers (ActiveGrid3D)
  const hasNeutrons = Boolean(enableNeutrons || neutronCellsInit);
  const neutronBytes = hasNeutrons ? (cellCount * UNIFIED_NEUTRON_CELL_BYTES) : UNIFIED_NEUTRON_CELL_BYTES;
  const neutronBufA = allocStorage('neutrons-a', neutronBytes);
  const neutronBufB = allocStorage('neutrons-b', neutronBytes);
  if (neutronCellsInit) {
    device.queue.writeBuffer(neutronBufA, 0, neutronCellsInit);
    device.queue.writeBuffer(neutronBufB, 0, neutronCellsInit);
  }

  // 7. Relativistic 6D Accelerator Beam Buffer
  const beamParticleCount = beamParticlesInit ? Math.floor(beamParticlesInit.byteLength / UNIFIED_BEAM_PARTICLE_BYTES) : 0;
  const hasBeam = Boolean(enableBeam || beamParticleCount > 0);
  const beamBuf = allocStorage(
    'beam-6d',
    Math.max(UNIFIED_BEAM_PARTICLE_BYTES, beamParticleCount * UNIFIED_BEAM_PARTICLE_BYTES)
  );
  if (beamParticlesInit && beamParticleCount > 0) device.queue.writeBuffer(beamBuf, 0, beamParticlesInit);

  // 8. Advected Visualization Tracers (passive streamlines / plasma guiding centers / steam wisps)
  const safeTracerCount = Math.max(0, Math.trunc(Number(tracerCount) || 0));
  const tracerBuf = allocStorage(
    'tracers',
    Math.max(UNIFIED_TRACER_BYTES, safeTracerCount * UNIFIED_TRACER_BYTES)
  );

  // 8b. Unified GPU MLS-MPM Elastoplastic / Fracturing / Stefan-Melting Continuum Buffers
  const maxMpmParticlesByLimit = Math.max(1, Math.floor(maxBind / UNIFIED_MPM_PARTICLE_BYTES));
  const rawMpmInitCount = mpmParticlesInit ? Math.floor(mpmParticlesInit.byteLength / UNIFIED_MPM_PARTICLE_BYTES) : 0;
  const safeMpmCap = Math.min(maxMpmParticlesByLimit, Math.max(rawMpmInitCount, Math.max(0, Math.trunc(Number(mpmCapacity) || 0))));
  const mpmInitCount = Math.min(safeMpmCap, rawMpmInitCount);
  const hasMpm = Boolean((enableMpm || mpmInitCount > 0) && safeMpmCap > 0);
  const mpmNx = Math.max(4, Math.trunc(Number(mpmGridDims?.[0]) || Math.max(12, nx)));
  const mpmNy = Math.max(4, Math.trunc(Number(mpmGridDims?.[1]) || Math.max(12, ny)));
  const mpmNz = Math.max(4, Math.trunc(Number(mpmGridDims?.[2]) || Math.max(12, nz)));
  const mpmGridNodeCount = mpmNx * mpmNy * mpmNz;
  if (hasMpm && mpmGridNodeCount * UNIFIED_MPM_GRID_NODE_BYTES > maxBind) {
    throw new RangeError(`SpatialWorld MPM grid (${mpmNx}x${mpmNy}x${mpmNz}) exceeds maxStorageBufferBindingSize (${maxBind})`);
  }
  const mpmMin = [
    Number.isFinite(mpmDomainMinM?.[0]) ? mpmDomainMinM[0] : minM[0],
    Number.isFinite(mpmDomainMinM?.[1]) ? mpmDomainMinM[1] : minM[1],
    Number.isFinite(mpmDomainMinM?.[2]) ? mpmDomainMinM[2] : minM[2]
  ];
  const mpmMax = [
    Number.isFinite(mpmDomainMaxM?.[0]) ? mpmDomainMaxM[0] : maxM[0],
    Number.isFinite(mpmDomainMaxM?.[1]) ? mpmDomainMaxM[1] : maxM[1],
    Number.isFinite(mpmDomainMaxM?.[2]) ? mpmDomainMaxM[2] : maxM[2]
  ];
  const mpmDx = Math.max(1e-3, (mpmMax[0] - mpmMin[0]) / Math.max(1, mpmNx - 1));
  const mpmDy = Math.max(1e-3, (mpmMax[1] - mpmMin[1]) / Math.max(1, mpmNy - 1));
  const mpmDz = Math.max(1e-3, (mpmMax[2] - mpmMin[2]) / Math.max(1, mpmNz - 1));
  const mpmMeltNx = Math.max(8, Math.min(48, Math.trunc(Number(mpmMeltGridDims?.[0]) || 48)));
  const mpmMeltNy = Math.max(8, Math.min(48, Math.trunc(Number(mpmMeltGridDims?.[1]) || 48)));
  const mpmMeltNz = Math.max(8, Math.min(48, Math.trunc(Number(mpmMeltGridDims?.[2]) || 48)));
  const mpmMeltVoxelCount = mpmMeltNx * mpmMeltNy * mpmMeltNz;
  const mpmMeltDx = Math.max(1e-3, (mpmMax[0] - mpmMin[0]) / mpmMeltNx);
  const mpmMeltDy = Math.max(1e-3, (mpmMax[1] - mpmMin[1]) / mpmMeltNy);
  const mpmMeltDz = Math.max(1e-3, (mpmMax[2] - mpmMin[2]) / mpmMeltNz);
  const rawBondCount = (mpmBondCount !== null && mpmBondCount !== undefined && Number.isFinite(Number(mpmBondCount)))
    ? Math.max(0, Math.trunc(Number(mpmBondCount)))
    : (mpmBondsInit ? Math.floor(mpmBondsInit.byteLength / UNIFIED_MPM_BOND_BYTES) : 0);
  const maxBondsByLimit = Math.max(1, Math.floor(maxBind / UNIFIED_MPM_BOND_BYTES));
  const safeMpmBondCount = hasMpm ? Math.min(maxBondsByLimit, Math.max(0, rawBondCount)) : 0;
  const mpmParticlesBuf = allocStorage(
    'mpm-particles',
    hasMpm ? (safeMpmCap * UNIFIED_MPM_PARTICLE_BYTES) : UNIFIED_MPM_PARTICLE_BYTES
  );
  const mpmMetaBuf = allocStorage(
    'mpm-meta',
    hasMpm ? (safeMpmCap * UNIFIED_MPM_META_BYTES) : UNIFIED_MPM_META_BYTES
  );
  const mpmGeomBuf = allocStorage(
    'mpm-geom',
    hasMpm ? (safeMpmCap * UNIFIED_MPM_GEOM_BYTES) : UNIFIED_MPM_GEOM_BYTES
  );
  const mpmBondsBuf = allocStorage(
    'mpm-bonds',
    safeMpmBondCount > 0 ? (safeMpmBondCount * UNIFIED_MPM_BOND_BYTES) : UNIFIED_MPM_BOND_BYTES
  );
  const mpmXpbdAccumBuf = allocStorage(
    'mpm-xpbd-accum',
    hasMpm ? (safeMpmCap * UNIFIED_MPM_XPBD_ACCUM_BYTES) : UNIFIED_MPM_XPBD_ACCUM_BYTES
  );
  const mpmMeltFieldBuf = allocStorage(
    'mpm-melt-field',
    hasMpm ? (mpmMeltVoxelCount * UNIFIED_MPM_MELT_VOXEL_BYTES) : UNIFIED_MPM_MELT_VOXEL_BYTES
  );
  const mpmGridBuf = allocStorage(
    'mpm-grid',
    hasMpm ? (mpmGridNodeCount * UNIFIED_MPM_GRID_NODE_BYTES) : UNIFIED_MPM_GRID_NODE_BYTES
  );
  const mpmHeaderBuf = allocStorage('mpm-header', 16);
  const mpmSpawnStateBuf = allocStorage('mpm-spawn-state', Math.max(16, Math.max(1, solidElemCount) * 4));
  if (hasMpm) {
    const hdrInit = new Uint32Array([mpmInitCount >>> 0, safeMpmCap >>> 0, 0, 0]);
    device.queue.writeBuffer(mpmHeaderBuf, 0, hdrInit);
    if (mpmParticlesInit && mpmInitCount > 0) {
      const pBytes = Math.min(mpmParticlesInit.byteLength, mpmInitCount * UNIFIED_MPM_PARTICLE_BYTES);
      const pView = ArrayBuffer.isView(mpmParticlesInit)
        ? new Uint8Array(mpmParticlesInit.buffer, mpmParticlesInit.byteOffset, pBytes)
        : new Uint8Array(mpmParticlesInit, 0, pBytes);
      device.queue.writeBuffer(mpmParticlesBuf, 0, pView);
    }
    if (mpmMetaInit && mpmInitCount > 0) {
      const mBytes = Math.min(mpmMetaInit.byteLength, mpmInitCount * UNIFIED_MPM_META_BYTES);
      const mView = ArrayBuffer.isView(mpmMetaInit)
        ? new Uint8Array(mpmMetaInit.buffer, mpmMetaInit.byteOffset, mBytes)
        : new Uint8Array(mpmMetaInit, 0, mBytes);
      device.queue.writeBuffer(mpmMetaBuf, 0, mView);
    }
    if (mpmGeomInit && mpmInitCount > 0) {
      const gBytes = Math.min(mpmGeomInit.byteLength, mpmInitCount * UNIFIED_MPM_GEOM_BYTES);
      const gView = ArrayBuffer.isView(mpmGeomInit)
        ? new Uint8Array(mpmGeomInit.buffer, mpmGeomInit.byteOffset, gBytes)
        : new Uint8Array(mpmGeomInit, 0, gBytes);
      device.queue.writeBuffer(mpmGeomBuf, 0, gView);
    } else if (mpmParticlesInit && mpmInitCount > 0) {
      // Synthesize crisp cubic cell geometry from particle rest volume / visual radius if caller omitted mpmGeomInit
      const pF32 = mpmParticlesInit instanceof Float32Array
        ? mpmParticlesInit
        : new Float32Array(
          ArrayBuffer.isView(mpmParticlesInit) ? mpmParticlesInit.buffer : mpmParticlesInit,
          ArrayBuffer.isView(mpmParticlesInit) ? mpmParticlesInit.byteOffset : 0,
          mpmInitCount * 32
        );
      const synthGeom = new Float32Array(mpmInitCount * 8);
      for (let i = 0; i < mpmInitCount; i += 1) {
        const vol0 = Math.max(1e-7, pF32[i * 32 + 7] || 1e-4);
        const hHalf = Math.max(0.015, 0.5 * Math.cbrt(vol0));
        const go = i * 8;
        synthGeom[go + 0] = hHalf;
        synthGeom[go + 1] = hHalf;
        synthGeom[go + 2] = hHalf;
        synthGeom[go + 3] = 0.0;
        synthGeom[go + 4] = 1.0;
        synthGeom[go + 5] = 0.0;
        synthGeom[go + 6] = 0.0;
        synthGeom[go + 7] = 0.0;
      }
      device.queue.writeBuffer(mpmGeomBuf, 0, synthGeom);
    }
    if (mpmBondsInit && safeMpmBondCount > 0) {
      const bBytes = Math.min(mpmBondsInit.byteLength, safeMpmBondCount * UNIFIED_MPM_BOND_BYTES);
      const bView = ArrayBuffer.isView(mpmBondsInit)
        ? new Uint8Array(mpmBondsInit.buffer, mpmBondsInit.byteOffset, bBytes)
        : new Uint8Array(mpmBondsInit, 0, bBytes);
      device.queue.writeBuffer(mpmBondsBuf, 0, bView);
    }
  }

  // 8c. Optional Shared ActiveGrid3D Solid-Component Voxel Field + Body Wrench Accumulators + EM Potential Buffer
  const hasSolidVoxels = Boolean(enableSolidVoxels);
  const safeSolidBodyCount = Math.max(0, Math.trunc(Number(solidBodyCount) || 0));
  const solidVoxelBuf = allocStorage(
    'solid-voxels',
    hasSolidVoxels ? (cellCount * UNIFIED_SOLID_VOXEL_BYTES) : UNIFIED_SOLID_VOXEL_BYTES
  );
  const wrenchBuf = allocStorage(
    'body-wrenches',
    Math.max(1, safeSolidBodyCount) * UNIFIED_WRENCH_BYTES
  );
  const emPotBuf = allocStorage(
    'em-potentials',
    (hasEm && hasSolidVoxels) ? (cellCount * 16) : 64
  );
  // 16-byte GPU-to-GPU plasma/EM boundary exhaust uniform (x = wallExhaustW, y = pAlphaW, z = pRadW, w = pFusW)
  const plasmaExhaustBuf = device.createBuffer({
    label: `${label}-plasma-exhaust`,
    size: 16,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });
  device.queue.writeBuffer(plasmaExhaustBuf, 0, new Float32Array(4));

  // 9. Optional Canonical Gate-0 3D FFT Workspace
  const fftWorkspace = (enableFftN && (enableFftN & (enableFftN - 1)) === 0 && enableFftN >= 4)
    ? createFft3dWorkspaceWebGpu(device, enableFftN, { label: `${label}-fft3d` })
    : null;

  let fluidPing = 0;
  let emPing = 0;
  let neutronPing = 0;
  let simTimeS = 0;
  let stepIndex = 0;
  let disposed = false;

  const ownedBuffers = [
    materialBuf, eshkolTableBuf, scaleChartBuf, gridHeaderBuf,
    fluidBufA, fluidBufB, fsiCellCouplingBuf,
    solidNodesBuf, solidElemsBuf, solidAdjElemsBuf,
    emBufA, emBufB,
    neutronBufA, neutronBufB,
    beamBuf, tracerBuf,
    mpmParticlesBuf, mpmMetaBuf, mpmGeomBuf, mpmBondsBuf, mpmXpbdAccumBuf, mpmMeltFieldBuf,
    mpmGridBuf, mpmHeaderBuf, mpmSpawnStateBuf,
    solidVoxelBuf, wrenchBuf, emPotBuf, plasmaExhaustBuf
  ];

  function createSpatialDirectory(opts = {}) {
    const dir = createSchroederSpatialDirectoryBuilderGpu(device, {
      label: `${label}-${opts.label || 'dir'}`,
      chart: scaleChart,
      domainMinM: opts.domainMinM || minM,
      domainMaxM: opts.domainMaxM || maxM,
      cellSizeM: opts.cellSizeM || baseSpacingM,
      ...opts
    });
    ownedSpatialDirectories.push(dir);
    return dir;
  }

  function recenterGridOrigin(nextMin, nextMax) {
    if (disposed || !Array.isArray(nextMin) || !Array.isArray(nextMax)) return;
    minM[0] = Number(nextMin[0]) || 0;
    minM[1] = Number(nextMin[1]) || 0;
    minM[2] = Number(nextMin[2]) || 0;
    maxM[0] = Number(nextMax[0]) || (minM[0] + nx * dx);
    maxM[1] = Number(nextMax[1]) || (minM[1] + ny * dy);
    maxM[2] = Number(nextMax[2]) || (minM[2] + nz * dz);
    const nextChart = createSchroederScaleChartDescriptor({
      chartId: 0,
      globalBaseLevel: 0,
      localMinLevel: -2,
      localMaxLevel: 4,
      referenceSpacingM: baseSpacingM,
      localBaseSpacingM: baseSpacingM,
      originInParentUnits: minM,
      label: `${label}-ss-chart`
    });
    const nextPlan = createSchroederScaleAtlasPlan({
      referenceSpacingM: baseSpacingM,
      charts: [nextChart]
    });
    device.queue.writeBuffer(scaleChartBuf, 0, packSchroederScaleAtlasChartTable(nextPlan));
    writeGridHeader(1e-3, simTimeS);
  }

  return {
    schema: ULG_SPATIAL_WORLD_SCHEMA,
    abiSchema: ULG_UNIFIED_ABI_SCHEMA,
    spatialAuthority: LAW_SPATIAL_AUTHORITIES.CANONICAL_SS_EPOCH,
    scaleChart,
    get scaleChartBuf() { return scaleChartBuf; },
    createSpatialDirectory,
    recenterGridOrigin,
    derivedViews: Object.freeze({
      eulerianLeafGrid: 'active-grid-leaf-tile',
      mpmMechanicsField: 'mpm-bspline-field',
      spatialDirectoryAbi: 'peercompute.ulg.schroeder-spatial-epoch.v1'
    }),
    device,
    label,
    grid: Object.freeze({
      nx, ny, nz, cellCount,
      get domainMinM() { return minM; },
      get domainMaxM() { return maxM; },
      dx, dy, dz,
      cellVolumeM3: dx * dy * dz
    }),
    eosMode,
    ambientPressurePa,
    ambientTempK,
    gravityY,
    materialBank,
    eshkolClosureBank,
    hasFluid,
    hasSolid,
    hasEm,
    hasNeutrons,
    hasBeam,
    hasMpm,
    hasSolidVoxels,
    solidBodyCount: safeSolidBodyCount,
    solidNodeCount,
    solidElemCount,
    beamParticleCount,
    mpmInitCount,
    mpmCapacity: hasMpm ? safeMpmCap : 0,
    mpmBondCount: safeMpmBondCount,
    mpmGrid: Object.freeze({
      nx: mpmNx, ny: mpmNy, nz: mpmNz, nodeCount: mpmGridNodeCount,
      domainMinM: Object.freeze([...mpmMin]),
      domainMaxM: Object.freeze([...mpmMax]),
      dx: mpmDx, dy: mpmDy, dz: mpmDz
    }),
    mpmMeltGrid: Object.freeze({
      nx: mpmMeltNx, ny: mpmMeltNy, nz: mpmMeltNz, voxelCount: mpmMeltVoxelCount,
      domainMinM: Object.freeze([...mpmMin]),
      domainMaxM: Object.freeze([...mpmMax]),
      dx: mpmMeltDx, dy: mpmMeltDy, dz: mpmMeltDz
    }),
    tracerCount: safeTracerCount,
    fftWorkspace,

    // Canonical GPU buffer views (always live — ping-pong tracked cleanly)
    get materialBuf() { return materialBuf; },
    get eshkolTableBuf() { return eshkolTableBuf; },
    get gridHeaderBuf() { return gridHeaderBuf; },
    get fluidReadBuf() { return fluidPing === 0 ? fluidBufA : fluidBufB; },
    get fluidWriteBuf() { return fluidPing === 0 ? fluidBufB : fluidBufA; },
    get fluidBufA() { return fluidBufA; },
    get fluidBufB() { return fluidBufB; },
    get fluidPing() { return fluidPing; },
    swapFluidBuffers() { fluidPing = 1 - fluidPing; },
    get fsiCellCouplingBuf() { return fsiCellCouplingBuf; },

    get solidNodesBuf() { return solidNodesBuf; },
    get solidElemsBuf() { return solidElemsBuf; },
    get solidAdjElemsBuf() { return solidAdjElemsBuf; },

    get emReadBuf() { return emPing === 0 ? emBufA : emBufB; },
    get emWriteBuf() { return emPing === 0 ? emBufB : emBufA; },
    get emBufA() { return emBufA; },
    get emBufB() { return emBufB; },
    get emPing() { return emPing; },
    swapEmBuffers() { emPing = 1 - emPing; },

    get neutronReadBuf() { return neutronPing === 0 ? neutronBufA : neutronBufB; },
    get neutronWriteBuf() { return neutronPing === 0 ? neutronBufB : neutronBufA; },
    get neutronBufA() { return neutronBufA; },
    get neutronBufB() { return neutronBufB; },
    get neutronPing() { return neutronPing; },
    swapNeutronBuffers() { neutronPing = 1 - neutronPing; },

    get beamBuf() { return beamBuf; },
    get tracerBuf() { return tracerBuf; },
    get mpmParticlesBuf() { return mpmParticlesBuf; },
    get mpmMetaBuf() { return mpmMetaBuf; },
    get mpmGeomBuf() { return mpmGeomBuf; },
    get mpmBondsBuf() { return mpmBondsBuf; },
    get mpmXpbdAccumBuf() { return mpmXpbdAccumBuf; },
    get mpmMeltFieldBuf() { return mpmMeltFieldBuf; },
    get mpmGridBuf() { return mpmGridBuf; },
    get mpmHeaderBuf() { return mpmHeaderBuf; },
    get mpmSpawnStateBuf() { return mpmSpawnStateBuf; },
    get solidVoxelBuf() { return solidVoxelBuf; },
    get wrenchBuf() { return wrenchBuf; },
    get emPotBuf() { return emPotBuf; },
    get plasmaExhaustBuf() { return plasmaExhaustBuf; },

    get simTimeS() { return simTimeS; },
    get stepIndex() { return stepIndex; },
    advanceClock(dtS) {
      simTimeS += Math.max(0, Number(dtS) || 0);
      stepIndex += 1;
    },
    resetClock() {
      simTimeS = 0;
      stepIndex = 0;
      fluidPing = 0;
      emPing = 0;
      neutronPing = 0;
    },
    writeGridHeader,

    dispose() {
      if (disposed) return;
      disposed = true;
      for (const dir of ownedSpatialDirectories) {
        try { dir.dispose(); } catch {}
      }
      ownedSpatialDirectories.length = 0;
      try { fftWorkspace?.dispose?.(); } catch {}
      for (const b of ownedBuffers) {
        try { b.destroy(); } catch {}
      }
    }
  };
}
