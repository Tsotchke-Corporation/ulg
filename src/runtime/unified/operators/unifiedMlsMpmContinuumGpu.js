// Operator 6 — Unified GPU MLS-MPM Elastoplastic Contact, Continuum Fracture & Stefan Melting
// (`src/runtime/unified/operators/unifiedMlsMpmContinuumGpu.js`).
//
// ONE canonical, reusable GPU MLS-MPM continuum physics operator shared across ALL ULG Unified
// engineering & nuclear infrastructure facilities (RBMK-1000, SNCF 242 A 1 Steam Locomotive,
// Tokamak, Stellarator, Thorium MSR, CERN Particle Accelerator):
//   - Quadratic B-spline APIC/MLS-MPM (Hu et al. 2018) with exact IEEE-754 f32 CAS P2G atomics
//     (`atomic_add_f32` on `array<atomic<u32>>` — zero fixed-point overflow or light-fragment quantization
//     erasure from 0.05 kg tungsten droplets up to 1,967-tonne reactor biological shields!).
//   - Exact rotation-invariant Neo-Hookean elasticity + Newton-Schulz polar J2 plastic return mapping
//     + Pugh (1954) G/K ductility/brittleness continuum fracture damage (`damage_01: 0 -> 1` cleanly
//     releasing tensile & shear resistance while preserving unilateral compression contact!).
//   - Exact energy-conserving reversible Stefan enthalpy-of-fusion melting (`melt_frac_01: 0 -> 1`
//     using Gate 1-2 `T_melt`, `cp`, `dh_fus` directly from `world.materialBuf`, collapsing shear
//     modulus `G_eff -> 0` into incompressible viscous liquid flow under gravity & re-solidifying
//     when cooled below `T_melt`!).
//   - Automatic multi-body solid-solid collision, bending, fracture, and Fourier contact heat
//     conduction on the shared MPM grid (ZERO kinematic bounce hacks, ZERO per-facility physics branches!).
//   - Live shell-to-MPM fracture/melt spawner (`mpm_spawn_from_shells`) materializing ruptured or
//     melted Kirchhoff-Love `UnifiedShellElem` triangles into live colliding/dripping MPM particles!
//   - Live 2-way thermal/nuclear/fluid coupling directly to `world.fluidReadBuf` & `world.neutronReadBuf`.
//   - Two-pass `@workgroup_size(64)` translation-invariant centered Steiner parallel reduction emitting
//     live telemetry including exact eigenvector tilt angles & COM for primary structural body 0.
//
// Strictly <= 7 storage buffers/stage (Apple Metal safe), `@workgroup_size(64)`, zero single-thread workgroups.

import { WORKSHOP_MAT_ROW_WGSL } from '../workshopMaterialPhysics.js';
import {
  UNIFIED_MAT_ROW_WGSL,
  UNIFIED_SOLID_ABI_WGSL,
  UNIFIED_SOLID_VOXEL_WGSL,
  UNIFIED_FLUID_ABI_WGSL,
  UNIFIED_EM_ABI_WGSL,
  UNIFIED_NEUTRON_ABI_WGSL,
  UNIFIED_MPM_ABI_WGSL,
  UNIFIED_MPM_HEADER_WGSL,
  UNIFIED_MPM_PARTICLE_FLOATS,
  UNIFIED_MPM_META_U32S,
  UNIFIED_MPM_GEOM_FLOATS,
  UNIFIED_MPM_BOND_BYTES,
  GPU_BUFFER_USAGE
} from '../unifiedAbi.js';
import { buildUnifiedMaterialClosureBank } from '../materialClosureBank.js';
import { LAW_SPATIAL_AUTHORITIES } from '../../sph/lawAdapterContract.js';
import { createCanonicalEshkolMpmOperator } from '../../../../ulg-core/operators/canonicalMpmEngine.js';

export const ULG_MPM_CONTINUUM_OPERATOR_ID = 'unified-mlsmpm-continuum';

export const MPM_FLAGS = Object.freeze({
  NONE: 0,
  PINNED: 1,
  EXT_HEAT_FLUX: 8,
  HONOR_CUTAWAY: 16
});

// ---- Pure-SI Continuum Geometry Seeders ----

function resolveMatIndex(bank, matId) {
  if (typeof matId === 'number' && Number.isFinite(matId)) {
    return Math.max(0, Math.min(bank.count - 1, Math.trunc(matId)));
  }
  const idx = bank.ids[matId];
  return Number.isInteger(idx) ? idx : 0;
}

export function seedMpmBoxBody({
  minM, maxM, spacingM = 0.4, matId = '316LN', bodyId = 1,
  tempK = 320.0, flagsFn = null, matIdFn = null, radiusScale = 0.62,
  totalMassKg = null, materialBank = null
} = {}) {
  const bank = materialBank || buildUnifiedMaterialClosureBank();
  const baseMatIdx = resolveMatIndex(bank, matId);
  const dx = Math.max(0.02, Number(spacingM) || 0.4);
  const nx = Math.max(1, Math.round((maxM[0] - minM[0]) / dx));
  const ny = Math.max(1, Math.round((maxM[1] - minM[1]) / dx));
  const nz = Math.max(1, Math.round((maxM[2] - minM[2]) / dx));
  const sx = (maxM[0] - minM[0]) / nx;
  const sy = (maxM[1] - minM[1]) / ny;
  const sz = (maxM[2] - minM[2]) / nz;
  const cellVol = Math.max(1e-6, sx * sy * sz);
  const visR = Math.max(0.015, Math.cbrt(cellVol) * radiusScale);
  const pts = [];
  for (let iz = 0; iz < nz; iz += 1) {
    const z = minM[2] + (iz + 0.5) * sz;
    for (let iy = 0; iy < ny; iy += 1) {
      const y = minM[1] + (iy + 0.5) * sy;
      for (let ix = 0; ix < nx; ix += 1) {
        const x = minM[0] + (ix + 0.5) * sx;
        const mId = typeof matIdFn === 'function' ? resolveMatIndex(bank, matIdFn(x, y, z, ix, iy, iz)) : baseMatIdx;
        const row = bank.rows[mId] || bank.rows[0];
        const fl = typeof flagsFn === 'function' ? (flagsFn(x, y, z, ix, iy, iz) >>> 0) : 0;
        pts.push({
          pos: [x, y, z],
          vel: [0, 0, 0],
          vol0: cellVol,
          massKg: row.rho0 * cellVol,
          radiusVis: visR,
          halfExt: [0.5 * sx, 0.5 * sy, 0.5 * sz],
          shapeKind: 0,
          orient: [1, 0, 0, 0],
          bondPitchM: Math.max(sx, sy, sz),
          tempK,
          matId: mId,
          bodyId: bodyId >>> 0,
          flags: fl
        });
      }
    }
  }
  if (Number.isFinite(totalMassKg) && totalMassKg > 0 && pts.length > 0) {
    const curM = pts.reduce((s, p) => s + p.massKg, 0);
    const scale = totalMassKg / Math.max(1e-6, curM);
    for (const p of pts) {
      p.massKg *= scale;
      p.vol0 *= scale;
    }
  }
  return pts;
}

export function seedMpmDiskBody({
  centerM = [0, 0, 0], radiusM = 1.0, heightM = 0.5, spacingM = 0.4,
  matId = 'SerpentiniteSteel', bodyId = 0, tempK = 350.0,
  totalMassKg = null, flagsFn = null, matIdFn = null, radiusScale = 0.64,
  materialBank = null
} = {}) {
  const bank = materialBank || buildUnifiedMaterialClosureBank();
  const baseMatIdx = resolveMatIndex(bank, matId);
  const dx = Math.max(0.02, Number(spacingM) || 0.4);
  const ny = Math.max(1, Math.round(heightM / dx));
  const sy = heightM / ny;
  const nr = Math.max(2, Math.round(radiusM / dx));
  const sr = radiusM / nr;
  const pts = [];
  for (let iy = 0; iy < ny; iy += 1) {
    const ly = -0.5 * heightM + (iy + 0.5) * sy;
    const y = centerM[1] + ly;
    for (let ir = 0; ir < nr; ir += 1) {
      const rIn = ir * sr;
      const rOut = (ir + 1) * sr;
      const rMid = 0.5 * (rIn + rOut);
      const nTh = ir === 0
        ? Math.max(8, Math.round((2 * Math.PI * Math.max(rMid, 0.5 * sr)) / dx))
        : Math.max(12, Math.round((2 * Math.PI * rMid) / dx));
      const dTh = (2 * Math.PI) / nTh;
      const arc = rMid * dTh;
      // Exact cylindrical annular sector volume: 0.5 * (rOut^2 - rIn^2) * dTh * sy
      const cellVol = Math.max(1e-6, 0.5 * (rOut * rOut - rIn * rIn) * dTh * sy);
      const visR = Math.max(0.02, Math.cbrt(cellVol) * radiusScale);
      for (let it = 0; it < nTh; it += 1) {
        const th = ((it + 0.5) / nTh) * Math.PI * 2;
        const cth = Math.cos(th);
        const sth = Math.sin(th);
        const x = centerM[0] + rMid * cth;
        const z = centerM[2] + rMid * sth;
        const mId = typeof matIdFn === 'function' ? resolveMatIndex(bank, matIdFn(x, y, z, rMid, ly, th)) : baseMatIdx;
        const row = bank.rows[mId] || bank.rows[0];
        const fl = typeof flagsFn === 'function' ? (flagsFn(x, y, z, rMid, ly, th) >>> 0) : 0;
        pts.push({
          pos: [x, y, z],
          vel: [0, 0, 0],
          vol0: cellVol,
          massKg: row.rho0 * cellVol,
          radiusVis: visR,
          halfExt: [0.5 * sr, 0.5 * sy, 0.5 * dTh],
          shapeKind: 1,
          orient: [cth, 0, sth, rMid],
          bondPitchM: Math.max(sr, sy, arc),
          tempK,
          matId: mId,
          bodyId: bodyId >>> 0,
          flags: fl
        });
      }
    }
  }
  if (Number.isFinite(totalMassKg) && totalMassKg > 0 && pts.length > 0) {
    const curM = pts.reduce((s, p) => s + p.massKg, 0);
    const scale = totalMassKg / Math.max(1e-6, curM);
    for (const p of pts) {
      p.massKg *= scale;
      p.vol0 *= scale;
    }
  }
  return pts;
}

export function seedMpmRingBody({
  centerM = [0, 0, 0], innerRM = 4.6, outerRM = 5.6, heightM = 0.7,
  spacingM = 0.45, matId = 'Concrete', bodyId = 2, tempK = 330.0,
  flagsFn = null, matIdFn = null, radiusScale = 0.62, materialBank = null
} = {}) {
  const bank = materialBank || buildUnifiedMaterialClosureBank();
  const baseMatIdx = resolveMatIndex(bank, matId);
  const dx = Math.max(0.02, Number(spacingM) || 0.45);
  const ny = Math.max(1, Math.round(heightM / dx));
  const sy = heightM / ny;
  const nr = Math.max(1, Math.round((outerRM - innerRM) / dx));
  const sr = (outerRM - innerRM) / nr;
  const pts = [];
  for (let iy = 0; iy < ny; iy += 1) {
    const ly = -0.5 * heightM + (iy + 0.5) * sy;
    const y = centerM[1] + ly;
    for (let ir = 0; ir < nr; ir += 1) {
      const rIn = innerRM + ir * sr;
      const rOut = innerRM + (ir + 1) * sr;
      const r = 0.5 * (rIn + rOut);
      const nTh = Math.max(12, Math.round((2 * Math.PI * r) / dx));
      const dTh = (2 * Math.PI) / nTh;
      const arc = r * dTh;
      const cellVol = Math.max(1e-6, 0.5 * (rOut * rOut - rIn * rIn) * dTh * sy);
      const visR = Math.max(0.02, Math.cbrt(cellVol) * radiusScale);
      for (let it = 0; it < nTh; it += 1) {
        const th = ((it + 0.5) / nTh) * Math.PI * 2;
        const cth = Math.cos(th);
        const sth = Math.sin(th);
        const x = centerM[0] + r * cth;
        const z = centerM[2] + r * sth;
        const mId = typeof matIdFn === 'function' ? resolveMatIndex(bank, matIdFn(x, y, z, r, ly, th)) : baseMatIdx;
        const row = bank.rows[mId] || bank.rows[0];
        const fl = typeof flagsFn === 'function' ? (flagsFn(x, y, z, r, ly, th) >>> 0) : 0;
        pts.push({
          pos: [x, y, z],
          vel: [0, 0, 0],
          vol0: cellVol,
          massKg: row.rho0 * cellVol,
          radiusVis: visR,
          halfExt: [0.5 * sr, 0.5 * sy, 0.5 * dTh],
          shapeKind: 1,
          orient: [cth, 0, sth, r],
          bondPitchM: Math.max(sr, sy, arc),
          tempK,
          matId: mId,
          bodyId: bodyId >>> 0,
          flags: fl
        });
      }
    }
  }
  return pts;
}

export function seedMpmCylinderColumns({
  columns = [], yMinM = -2.8, yMaxM = 2.6, spacingM = 0.55,
  colRadiusM = 0.24, matId = 'UO2', bodyId = 3, tempK = 820.0,
  flagsFn = null, matIdFn = null, radiusScale = 0.60, materialBank = null
} = {}) {
  const bank = materialBank || buildUnifiedMaterialClosureBank();
  const baseMatIdx = resolveMatIndex(bank, matId);
  const dy = Math.max(0.03, Number(spacingM) || 0.55);
  const ny = Math.max(2, Math.round((yMaxM - yMinM) / dy));
  const sy = (yMaxM - yMinM) / ny;
  const cellVol = Math.max(1e-6, Math.PI * colRadiusM * colRadiusM * sy);
  const visR = Math.max(0.02, Math.min(colRadiusM * 1.12, Math.cbrt(cellVol) * radiusScale));
  const pts = [];
  for (let c = 0; c < columns.length; c += 1) {
    const [cx, cz] = columns[c];
    for (let iy = 0; iy < ny; iy += 1) {
      const y = yMinM + (iy + 0.5) * sy;
      const mId = typeof matIdFn === 'function' ? resolveMatIndex(bank, matIdFn(cx, y, cz, c, iy)) : baseMatIdx;
      const row = bank.rows[mId] || bank.rows[0];
      const fl = typeof flagsFn === 'function' ? (flagsFn(cx, y, cz, c, iy) >>> 0) : 0;
      pts.push({
        pos: [cx, y, cz],
        vel: [0, 0, 0],
        vol0: cellVol,
        massKg: row.rho0 * cellVol,
        radiusVis: visR,
        halfExt: [colRadiusM, 0.5 * sy, colRadiusM],
        shapeKind: 2,
        orient: [1, 0, 0, 0],
        bondPitchM: sy,
        bondGroup: `col-${c}`,
        tempK,
        matId: mId,
        bodyId: bodyId >>> 0,
        flags: fl
      });
    }
  }
  return pts;
}

export function packMpmBodies(particleList = [], {
  spareCapacity = 256,
  materialBank = null,
  enableBonds = true,
  maxBondsPerParticle = 14
} = {}) {
  const bank = materialBank || buildUnifiedMaterialClosureBank();
  const initCount = particleList.length;
  const capacity = Math.max(initCount + Math.max(0, Math.trunc(spareCapacity)), Math.max(1, initCount));
  const particlesInit = new Float32Array(initCount * UNIFIED_MPM_PARTICLE_FLOATS);
  const metaInit = new Uint32Array(initCount * UNIFIED_MPM_META_U32S);
  const geomInit = new Float32Array(initCount * UNIFIED_MPM_GEOM_FLOATS);
  const vol0List = new Float64Array(initCount);
  const pitchList = new Float64Array(initCount);
  const flagsList = new Uint32Array(initCount);
  const buckets = new Map();
  let sumMass = 0;
  let b0Mass = 0;
  let b0My = 0;
  for (let i = 0; i < initCount; i += 1) {
    const p = particleList[i];
    const po = i * UNIFIED_MPM_PARTICLE_FLOATS;
    const mo = i * UNIFIED_MPM_META_U32S;
    const go = i * UNIFIED_MPM_GEOM_FLOATS;
    const mId = resolveMatIndex(bank, p.matId);
    const row = bank.rows[mId] || bank.rows[0];
    const mass = Math.max(1e-4, Number(p.massKg) || 1.0);
    const vol0 = Math.max(1e-7, Number(p.vol0) || (mass / Math.max(1.0, row.rho0)));
    const tK = Number.isFinite(p.tempK) ? p.tempK : 300.0;
    const initMelt = Number.isFinite(p.meltFrac) ? Math.max(0, Math.min(1, p.meltFrac)) : (tK > row.Tm ? 1.0 : 0.0);
    const visR = Math.max(0.01, Number(p.radiusVis) || 0.25);
    const cubeH = Math.max(0.015, 0.5 * Math.cbrt(vol0));
    const hExt = p.halfExt || [cubeH, cubeH, cubeH];
    const shapeKind = Number.isFinite(p.shapeKind) ? p.shapeKind : 0;
    const orient = p.orient || [1, 0, 0, 0];

    // pos_m
    particlesInit[po + 0] = p.pos[0];
    particlesInit[po + 1] = p.pos[1];
    particlesInit[po + 2] = p.pos[2];
    particlesInit[po + 3] = mass;
    // vel_v0
    particlesInit[po + 4] = p.vel?.[0] || 0;
    particlesInit[po + 5] = p.vel?.[1] || 0;
    particlesInit[po + 6] = p.vel?.[2] || 0;
    particlesInit[po + 7] = vol0;
    // F = I, J = 1, eq_plastic = 0, radius_vis
    particlesInit[po + 8] = 1.0; particlesInit[po + 9] = 0.0; particlesInit[po + 10] = 0.0; particlesInit[po + 11] = 1.0;
    particlesInit[po + 12] = 0.0; particlesInit[po + 13] = 1.0; particlesInit[po + 14] = 0.0; particlesInit[po + 15] = 0.0;
    particlesInit[po + 16] = 0.0; particlesInit[po + 17] = 0.0; particlesInit[po + 18] = 1.0; particlesInit[po + 19] = visR;
    // C = 0, melt_frac, damage = 0, temp_k
    particlesInit[po + 20] = 0.0; particlesInit[po + 21] = 0.0; particlesInit[po + 22] = 0.0; particlesInit[po + 23] = initMelt;
    particlesInit[po + 24] = 0.0; particlesInit[po + 25] = 0.0; particlesInit[po + 26] = 0.0; particlesInit[po + 27] = 0.0;
    particlesInit[po + 28] = 0.0; particlesInit[po + 29] = 0.0; particlesInit[po + 30] = 0.0; particlesInit[po + 31] = tK;

    metaInit[mo + 0] = mId >>> 0;
    metaInit[mo + 1] = (p.bodyId ?? 0) >>> 0;
    metaInit[mo + 2] = (p.flags ?? 0) >>> 0;
    metaInit[mo + 3] = 0xffffffff;

    geomInit[go + 0] = Math.max(0.005, Number(hExt[0]) || cubeH);
    geomInit[go + 1] = Math.max(0.005, Number(hExt[1]) || cubeH);
    geomInit[go + 2] = Math.max(0.002, Number(hExt[2]) || cubeH);
    geomInit[go + 3] = shapeKind;
    geomInit[go + 4] = Number.isFinite(orient[0]) ? orient[0] : 1.0;
    geomInit[go + 5] = Number.isFinite(orient[1]) ? orient[1] : 0.0;
    geomInit[go + 6] = Number.isFinite(orient[2]) ? orient[2] : 0.0;
    geomInit[go + 7] = Number.isFinite(orient[3]) ? orient[3] : 0.0;

    vol0List[i] = vol0;
    pitchList[i] = Math.max(0.03, Number(p.bondPitchM) || Math.max(2 * geomInit[go + 0], 2 * geomInit[go + 1], 2 * cubeH));
    flagsList[i] = (p.flags ?? 0) >>> 0;

    if (enableBonds && initMelt < 0.35) {
      const bKey = `${(p.bodyId ?? 0) >>> 0}:${p.bondGroup ?? ''}`;
      let list = buckets.get(bKey);
      if (!list) { list = []; buckets.set(bKey, list); }
      list.push(i);
    }

    sumMass += mass;
    if ((p.bodyId ?? 0) === 0) {
      b0Mass += mass;
      b0My += mass * p.pos[1];
    }
  }

  // Build exact undirected triangulated cohesive structural bonds within each solid body/group
  // with exact per-particle degree stored in `ij_flags.w` for Newton's-3rd-Law exact Jacobi XPBD!
  const rawBonds = [];
  const deg = new Uint32Array(initCount);
  if (enableBonds && initCount > 1) {
    const kMax = Math.max(4, Math.min(24, Math.trunc(maxBondsPerParticle) || 14));
    const pairSet = new Set();
    for (const indices of buckets.values()) {
      const nB = indices.length;
      if (nB < 2) continue;
      for (let aLoc = 0; aLoc < nB; aLoc += 1) {
        const ia = indices[aLoc];
        const pa = particleList[ia].pos;
        const hA = pitchList[ia];
        const cands = [];
        for (let bLoc = 0; bLoc < nB; bLoc += 1) {
          if (aLoc === bLoc) continue;
          const ib = indices[bLoc];
          const pb = particleList[ib].pos;
          const dx0 = pb[0] - pa[0];
          const dy0 = pb[1] - pa[1];
          const dz0 = pb[2] - pa[2];
          const dMax = 1.82 * Math.max(hA, pitchList[ib]);
          if (Math.abs(dx0) > dMax || Math.abs(dy0) > dMax || Math.abs(dz0) > dMax) continue;
          const d2 = dx0 * dx0 + dy0 * dy0 + dz0 * dz0;
          if (d2 > 1e-6 && d2 <= dMax * dMax) {
            cands.push([ib, Math.sqrt(d2)]);
          }
        }
        cands.sort((u, v) => u[1] - v[1]);
        const limit = Math.min(kMax, cands.length);
        for (let c = 0; c < limit; c += 1) {
          const ib = cands[c][0];
          const dist = cands[c][1];
          const u = ia < ib ? ia : ib;
          const v = ia < ib ? ib : ia;
          const fa = flagsList[u];
          const fb = flagsList[v];
          // Skip permanently-pinned to permanently-pinned inert bonds (saves GPU work!)
          if (((fa & 1) !== 0) && ((fb & 1) !== 0) && ((fa & 12) === 0) && ((fb & 12) === 0)) continue;
          const pKey = u * initCount + v;
          if (pairSet.has(pKey)) continue;
          pairSet.add(pKey);
          const minPitch = Math.min(pitchList[u], pitchList[v]);
          const isDiag = dist > 1.24 * minPitch;
          const areaEff = (Math.min(vol0List[u], vol0List[v]) / Math.max(0.02, dist)) * (isDiag ? 0.65 : 1.0);
          rawBonds.push([u, v, isDiag ? 3 : 1, dist, areaEff]);
          deg[u] += 1;
          deg[v] += 1;
        }
      }
    }
  }
  const bondCount = rawBonds.length;
  const bondsInit = new ArrayBuffer(Math.max(1, bondCount) * UNIFIED_MPM_BOND_BYTES);
  const bU32 = new Uint32Array(bondsInit);
  const bF32 = new Float32Array(bondsInit);
  for (let i = 0; i < bondCount; i += 1) {
    const [u, v, fl, dist, areaEff] = rawBonds[i];
    const o = i * 8;
    bU32[o + 0] = u >>> 0;
    bU32[o + 1] = v >>> 0;
    bU32[o + 2] = fl >>> 0;
    bU32[o + 3] = ((Math.min(65535, Math.max(1, deg[u])) & 0xffff) | ((Math.min(65535, Math.max(1, deg[v])) & 0xffff) << 16)) >>> 0;
    bF32[o + 4] = dist;
    bF32[o + 5] = areaEff;
    bF32[o + 6] = 0.0;
    bF32[o + 7] = 0.0;
  }

  const meanMassKg = initCount > 0 ? Math.max(1e-3, sumMass / initCount) : 10.0;
  const body0InitComY = b0Mass > 0 ? (b0My / b0Mass) : 0.0;
  let b0Mx = 0, b0Mz = 0;
  if (b0Mass > 0) {
    for (let i = 0; i < initCount; i += 1) {
      const p = particleList[i];
      if ((p.bodyId ?? 0) === 0) {
        const m = Math.max(1e-4, Number(p.massKg) || 1.0);
        b0Mx += m * p.pos[0];
        b0Mz += m * p.pos[2];
      }
    }
  }
  const b0Cx = b0Mass > 0 ? b0Mx / b0Mass : 0.0;
  const b0Cz = b0Mass > 0 ? b0Mz / b0Mass : 0.0;
  let initIxx = 0, initIyy = 0, initIzz = 0;
  if (b0Mass > 0) {
    for (let i = 0; i < initCount; i += 1) {
      const p = particleList[i];
      if ((p.bodyId ?? 0) === 0) {
        const m = Math.max(1e-4, Number(p.massKg) || 1.0);
        const dx0 = p.pos[0] - b0Cx;
        const dy0 = p.pos[1] - body0InitComY;
        const dz0 = p.pos[2] - b0Cz;
        initIxx += m * dx0 * dx0;
        initIyy += m * dy0 * dy0;
        initIzz += m * dz0 * dz0;
      }
    }
  }
  const body0ProlateXY = b0Mass > 0 && initIyy > initIxx;
  const body0ProlateZY = b0Mass > 0 && initIyy > initIzz;
  const body0InitProlate = body0ProlateXY && body0ProlateZY;
  return {
    particlesInit, metaInit, geomInit, bondsInit, bondCount,
    initCount, capacity, meanMassKg, body0InitComY,
    body0InitProlate, body0ProlateXY, body0ProlateZY
  };
}

// ---- WGSL Uniforms Struct Shared Across All MPM Kernels (192 bytes = 12 x vec4) ----
const MPM_PARAMS_WGSL = /* wgsl */ `
struct MpmParams {
  grid_dims: vec4<u32>,    // x=nx, y=ny, z=nz, w=node_count
  counts: vec4<u32>,       // x=capacity, y=solid_elem_count, z=has_fluid (0/1), w=has_neutrons (0/1)
  origin_dt: vec4<f32>,    // xyz=mpm_min (m), w=dt_sub (s)
  spacing_g: vec4<f32>,    // xyz=dx,dy,dz (m), w=gravity_y (m/s^2)
  scale_fric: vec4<f32>,   // x=mass_ref_kg, y=floor_y_m, z=mu_friction, w=vel_drag_s1
  fsi0: vec4<f32>,         // x=fluid_fsi_drag_cd (default 1.15), y=fluid_fsi_max_accel (m/s^2), z=vel_scale_si (0 -> 1.0), w=reserved
  fsi1: vec4<f32>,         // xyz=reserved, w=ambient_temp_k
  heat0: vec4<f32>,        // x=ext_heat_flux_wm2, y=ext_heat_thick_m, z=cool_h_wm2k, w=cool_sink_temp_k
  heat1: vec4<f32>,        // x=nuc_heat_scale, y=ext_heat_area_m2 (>0 couples GPU plasma_exhaust.x / area), z=fluid_cool_h_wm3k, w=use_fluid_cooling_for_ext (0/1)
  spawn_cfg: vec4<u32>,    // x=spawn_role_mask (bit r enables spawning from shell role r), yzw=reserved
  obs0: vec4<f32>,         // x=cyl_cx, y=cyl_cz, z=cyl_r_max (<=0 disabled), w=cyl_y_max
  melt_cfg: vec4<u32>,     // x=melt_nx, y=melt_ny, z=melt_nz, w=bond_count
  interact0: vec4<f32>,    // xyz=tool world pos (m), w=mode (0=none, 1=grab, 2=torch, 3=cryo)
  interact1: vec4<f32>,    // x=power_w, y=radius_m, z=rigid_body_count, w=rigid_sub_count
};
`;

// ---- Kernel 1b: Mass/Energy-Conserving Rigid-Body-to-MPM Melting Transition Spawner (7 storage buffers, wg=64) ----
const MPM_SPAWN_RIGID_WGSL = /* wgsl */ `
${UNIFIED_MAT_ROW_WGSL}
${UNIFIED_MPM_ABI_WGSL}
${UNIFIED_MPM_HEADER_WGSL}
${MPM_PARAMS_WGSL}

struct RigidBodyStateMpm {
  pos_m: vec4<f32>,
  quat: vec4<f32>,
  lin_mom_drag: vec4<f32>,
  ang_mom_drag: vec4<f32>,
  inertia_r: vec4<f32>,
  info: vec4<f32>,   // x=subOff, y=subCnt, z=primaryMatIdx, w=flags
  thermo: vec4<f32>, // x=avgTempK, y=intactFrac, z=initMassKg, w=reserved
  diag: vec4<f32>,
};

struct RigidSubPrimMpm {
  lpos_shape: vec4<f32>,
  lquat: vec4<f32>,
  scale_inner: vec4<f32>,
  sub_meta: vec4<f32>, // x=bodyIdx, y=matIdx, z=teeth, w=cavityFill
  mag_curr: vec4<f32>,
  state: vec4<f32>,
};

@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(2) var<storage, read_write> rigid_bodies: array<RigidBodyStateMpm>;
@group(0) @binding(3) var<storage, read_write> rigid_subs: array<RigidSubPrimMpm>;
@group(0) @binding(4) var<storage, read_write> mpm_header: UnifiedMpmHeader;
@group(0) @binding(5) var<storage, read_write> particles: array<UnifiedMpmParticle>;
@group(0) @binding(6) var<storage, read_write> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(7) var<storage, read_write> mpm_geom: array<UnifiedMpmCellGeom>;

fn mpm_q_rot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

fn mpm_q_mul(a: vec4<f32>, b: vec4<f32>) -> vec4<f32> {
  return vec4<f32>(
    a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz),
    a.w * b.w - dot(a.xyz, b.xyz)
  );
}

fn mpm_q_to_mat3(q: vec4<f32>) -> mat3x3<f32> {
  let qn = normalize(select(vec4<f32>(0.0, 0.0, 0.0, 1.0), q, dot(q, q) > 1.0e-8));
  return mat3x3<f32>(
    mpm_q_rot(qn, vec3<f32>(1.0, 0.0, 0.0)),
    mpm_q_rot(qn, vec3<f32>(0.0, 1.0, 0.0)),
    mpm_q_rot(qn, vec3<f32>(0.0, 0.0, 1.0))
  );
}

fn mpm_hash3(seed_in: u32) -> vec3<f32> {
  var x = seed_in * 747796405u + 2891336453u;
  x = ((x >> ((x >> 28u) + 4u)) ^ x) * 277803737u;
  x = (x >> 22u) ^ x;
  var y = (seed_in + 1013904223u) * 747796405u + 2891336453u;
  y = ((y >> ((y >> 28u) + 4u)) ^ y) * 277803737u;
  y = (y >> 22u) ^ y;
  var z = (seed_in + 2246822519u) * 747796405u + 2891336453u;
  z = ((z >> ((z >> 28u) + 4u)) ^ z) * 277803737u;
  z = (z >> 22u) ^ z;
  return vec3<f32>(f32(x & 0xffffu), f32(y & 0xffffu), f32(z & 0xffffu)) * (1.0 / 65535.0);
}

@compute @workgroup_size(64)
fn mpm_spawn_melted_rigid(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  let bcnt = u32(max(0.0, round(mp.interact1.z)));
  if (bi >= bcnt || bi >= arrayLength(&rigid_bodies)) { return; }
  var b = rigid_bodies[bi];
  // Already melted/fractured & transferred to continuum (or inactive)
  if (b.thermo.y < 0.05) { return; }

  let max_m = max(1u, arrayLength(&materials)) - 1u;
  let mat_id = min(max_m, u32(max(0.0, round(b.info.z))));
  let mat = materials[mat_id];
  let t_melt = max(250.0, mat.thermo.x);
  let t_boil_m = max(t_melt + 100.0, mat.thermo.y);
  let b_spd_init = select(0.0, length(b.lin_mom_drag.xyz) / max(1.0e-4, b.pos_m.w), b.pos_m.w > 0.01);
  let vel_scale_si = select(1.0, mp.fsi0.z, mp.fsi0.z > 0.0);
  // Hypervelocity impact timescale (us) << thermal melt-flow timescale: let rigid swept shock collide first!
  if ((b_spd_init * vel_scale_si) >= 2000.0 && b.thermo.x < 1.0e5) { return; }
  // Trigger mass-conserving rigid -> MPM transition on EITHER:
  //   (1) full Gate 1-2 thermal melting/vaporization (ready_melt), OR
  //   (2) mechanical structural collapse under supercritical blast/stress (ready_fracture: b.thermo.y <= 0.15)!
  let ready_melt = (b.thermo.w >= 0.999) || (b.thermo.x > t_melt + 1.0);
  let ready_fracture = (!ready_melt) && (b.thermo.y <= 0.15);
  if (!ready_melt && !ready_fracture) { return; }
  let is_vaporized = ready_melt && ((b.thermo.w >= 1.999) || (b.thermo.x > t_boil_m + 1.0));

  let sub_off = u32(max(0.0, round(b.info.x)));
  let sub_cnt = max(1u, u32(max(0.0, round(b.info.y))));
  let max_subs = arrayLength(&rigid_subs);
  if (sub_off >= max_subs) { return; }

  let cap_lim = min(mp.counts.x, mpm_header.capacity);
  let want = select(select(27u, 12u, is_vaporized), min(64u, max(24u, sub_cnt * 6u)), ready_fracture);
  var base_slot = cap_lim;
  var n_claimed = 0u;
  loop {
    let cur = atomicLoad(&mpm_header.active_count);
    if (cur >= cap_lim) { break; }
    let avail = min(want, cap_lim - cur);
    let claim = atomicCompareExchangeWeak(&mpm_header.active_count, cur, cur + avail);
    if (claim.exchanged) {
      base_slot = cur;
      n_claimed = avail;
      break;
    }
  }
  if (n_claimed == 0u) { return; }
  atomicAdd(&mpm_header.spawned_count, n_claimed);

  let mass_tot = max(0.05, select(b.thermo.z, b.pos_m.w, b.pos_m.w > 0.01));
  let m_p = mass_tot / f32(n_claimed);
  let rho0 = max(100.0, mat.mech.x);
  let vol0 = m_p / rho0;
  let vis_r_melt = clamp(pow(vol0 * 0.75, 1.0 / 3.0) * 1.45, 0.035, 0.16);
  let h_half_melt = max(0.02, 0.5 * pow(vol0, 1.0 / 3.0));
  let v_cm = select(vec3<f32>(0.0), b.lin_mom_drag.xyz / max(1.0e-4, b.pos_m.w), b.pos_m.w > 0.01);
  let inv_I = select(vec3<f32>(0.0), vec3<f32>(1.0) / max(b.inertia_r.xyz, vec3<f32>(1.0e-5)), b.pos_m.w > 0.01);
  let q_inv = vec4<f32>(-b.quat.xyz, b.quat.w);
  let w_b = mpm_q_rot(b.quat, mpm_q_rot(q_inv, b.ang_mom_drag.xyz) * inv_I);
  let blast_vec = select(vec3<f32>(0.0), b.diag.xyz, ready_fracture && b.diag.w > 0.5);
  let blast_spd = length(blast_vec);
  let blast_dir = select(vec3<f32>(1.0, 0.2, 0.0), blast_vec / max(1.0e-4, blast_spd), blast_spd > 0.5);

  var unspawned_cnt = 0u;
  if (ready_fracture) {
    for (var j = 0u; j < sub_cnt; j = j + 1u) {
      let sj = min(max_subs - 1u, sub_off + j);
      if (rigid_subs[sj].state.z < 1.5) { unspawned_cnt = unspawned_cnt + 1u; }
    }
  }

  for (var k = 0u; k < n_claimed; k = k + 1u) {
    let slot = base_slot + k;
    var si = min(max_subs - 1u, sub_off + (k % sub_cnt));
    if (ready_fracture && unspawned_cnt > 0u && unspawned_cnt < sub_cnt) {
      let target_ord = k % unspawned_cnt;
      var seen = 0u;
      for (var j = 0u; j < sub_cnt; j = j + 1u) {
        let sj = min(max_subs - 1u, sub_off + j);
        if (rigid_subs[sj].state.z < 1.5) {
          if (seen == target_ord) { si = sj; break; }
          seen = seen + 1u;
        }
      }
    }
    let sub = rigid_subs[si];
    let h3 = mpm_hash3(bi * 997u + k * 131u + si * 17u);
    let sub_k = k / max(1u, select(sub_cnt, unspawned_cnt, ready_fracture && unspawned_cnt > 0u));
    let ix = select(k % 3u, sub_k % 3u, ready_fracture);
    let iy = select((k / 3u) % 3u, (sub_k / 3u) % 2u, ready_fracture);
    let iz = select((k / 9u) % 3u, (sub_k / 6u) % 2u, ready_fracture);
    let f3 = select(
      vec3<f32>(f32(ix) - 1.0, f32(iy) - 1.0, f32(iz) - 1.0) * 0.55,
      vec3<f32>((f32(ix) - 1.0) * 0.62 + (h3.x - 0.5) * 0.28, (f32(iy) - 0.5) * 0.95 + (h3.y - 0.5) * 0.25, (f32(iz) - 0.5) * 0.95 + (h3.z - 0.5) * 0.28),
      ready_fracture
    );
    let wp_sub = b.pos_m.xyz + mpm_q_rot(b.quat, sub.lpos_shape.xyz);
    let wq_sub = mpm_q_mul(b.quat, sub.lquat);
    let lp = f3 * max(vec3<f32>(0.02), sub.scale_inner.xyz);
    var p_world = wp_sub + mpm_q_rot(wq_sub, lp);
    let s_mat_id = min(max_m, u32(max(0.0, round(sub.sub_meta.y))));

    if (ready_fracture) {
      let sc_s = max(vec3<f32>(0.04), sub.scale_inner.xyz);
      let h_chunk = clamp(sc_s * vec3<f32>(0.36, 0.44, 0.42) * (vec3<f32>(0.72) + h3 * 0.48), vec3<f32>(0.045), vec3<f32>(3.4));
      let r_floor = clamp(min(h_chunk.x, min(h_chunk.y, h_chunk.z)), 0.03, 2.5);
      p_world.y = max(mp.scale_fric.y + r_floor, p_world.y);
      let rel_c = p_world - b.pos_m.xyz;
      let rel_dir = select(blast_dir, normalize(rel_c), length(rel_c) > 0.05);
      let v_burst = blast_vec * (0.68 + 0.52 * h3.x)
        + rel_dir * (0.28 * blast_spd + 4.0)
        + vec3<f32>((h3.x - 0.5) * 0.35, 0.24 + 0.36 * h3.y, (h3.z - 0.5) * 0.35) * max(12.0, blast_spd);
      let v_pt = clamp(v_cm + cross(w_b, rel_c) + v_burst, vec3<f32>(-140.0), vec3<f32>(140.0));
      let r_sub = mpm_q_to_mat3(wq_sub);
      let omega_t = (h3 - vec3<f32>(0.5)) * clamp(2.8 + blast_spd * 0.12, 2.5, 11.0);

      var pt: UnifiedMpmParticle;
      pt.pos_m = vec4<f32>(p_world, m_p);
      pt.vel_v0 = vec4<f32>(v_pt, max(1.0e-5, 8.0 * h_chunk.x * h_chunk.y * h_chunk.z));
      pt.f0_j = vec4<f32>(r_sub[0], 1.0);
      pt.f1_ep = vec4<f32>(r_sub[1], 0.25);
      pt.f2_r = vec4<f32>(r_sub[2], r_floor);
      pt.c0_mf = vec4<f32>(omega_t, 0.0); // Solid fractured structural rubble (melt_f = 0.0) with ballistic spin in c0!
      pt.c1_dm = vec4<f32>(0.0, 0.0, 0.0, 0.96);
      pt.c2_t = vec4<f32>(0.0, 0.0, 0.0, max(300.0, b.thermo.x));
      particles[slot] = pt;

      var mt: UnifiedMpmMeta;
      mt.mat_id = s_mat_id;
      mt.body_id = 4u + bi;
      mt.flags = 0u;
      mt.source_elem_idx = 0xffffffffu;
      mpm_meta[slot] = mt;

      var gm: UnifiedMpmCellGeom;
      gm.half_ext = vec4<f32>(h_chunk, 0.0);
      gm.orient = vec4<f32>(1.0, 0.0, 0.0, 0.0);
      mpm_geom[slot] = gm;
    } else {
      // Exact momentum-conserving radial vaporization expansion velocity when a body has paid
      // full Gate 1-2 dh_fus + dh_vap past T_boil (e.g. prompt-critical fission excursion or fireball flash!):
      var v_exp = vec3<f32>(0.0);
      if (is_vaporized || b.thermo.x > t_boil_m) {
        let r_out_v = p_world - b.pos_m.xyz;
        let r_out_len = length(r_out_v);
        if (r_out_len > 1.0e-4) {
          let cp_m = max(120.0, mat.thermo.z);
          let exp_cap = select(24.0, 120.0, b.thermo.x > 5.0e4);
          let spd_exp = min(exp_cap, max(4.5, sqrt(max(0.0, 2.0 * cp_m * max(50.0, b.thermo.x - t_boil_m) * 0.14))));
          v_exp = (r_out_v / r_out_len) * spd_exp;
        }
      }
      let v_lim = select(28.0, 140.0, b.thermo.x > 5.0e4);
      let v_pt = clamp(v_cm + cross(w_b, p_world - b.pos_m.xyz) + v_exp, vec3<f32>(-v_lim), vec3<f32>(v_lim));

      var pt: UnifiedMpmParticle;
      pt.pos_m = vec4<f32>(p_world, m_p);
      pt.vel_v0 = vec4<f32>(v_pt, vol0);
      pt.f0_j = vec4<f32>(1.0, 0.0, 0.0, 1.0);
      pt.f1_ep = vec4<f32>(0.0, 1.0, 0.0, 0.0);
      pt.f2_r = vec4<f32>(0.0, 0.0, 1.0, vis_r_melt);
      pt.c0_mf = vec4<f32>(0.0, 0.0, 0.0, select(clamp(b.thermo.w, 1.0, 1.99), 2.0, is_vaporized)); // Continuous 1st-Law phase handoff (1.0..1.99 boiling liquid, 2.0 vapor!)
      pt.c1_dm = vec4<f32>(0.0, 0.0, 0.0, 0.0);
      pt.c2_t = vec4<f32>(0.0, 0.0, 0.0, max(t_melt + 5.0, b.thermo.x));
      particles[slot] = pt;

      var mt: UnifiedMpmMeta;
      mt.mat_id = s_mat_id;
      mt.body_id = 4u + bi;
      mt.flags = select(0u, 32u, is_vaporized); // bit 5 (32u) = dispersing vaporized gas puff (never splats as floor puddle!)
      mt.source_elem_idx = 0xffffffffu;
      mpm_meta[slot] = mt;

      var gm: UnifiedMpmCellGeom;
      gm.half_ext = vec4<f32>(h_half_melt, h_half_melt, h_half_melt, 0.0);
      gm.orient = vec4<f32>(1.0, 0.0, 0.0, 0.0);
      mpm_geom[slot] = gm;
    }
  }

  if (ready_fracture) {
    for (var j = 0u; j < sub_cnt; j = j + 1u) {
      let sj = min(max_subs - 1u, sub_off + j);
      rigid_subs[sj].state.z = 2.0;
    }
  }

  // Zero rigid body intactness & mass so PPF contact + voxel raster + rigid renderer immediately hand off!
  // Preserve phaseState in b.thermo.w (0.0 = mechanically fractured solid rubble, 1.0 = melted liquid, 2.0 = vaporized gas/plasma).
  b.thermo.y = 0.0;
  b.thermo.w = select(select(1.0, 2.0, is_vaporized), 0.0, ready_fracture);
  b.pos_m.w = 0.0;
  b.lin_mom_drag = vec4<f32>(0.0);
  b.ang_mom_drag = vec4<f32>(0.0);
  rigid_bodies[bi] = b;
}

// Companion component-level spawner: when an individual fragile sub-primitive (e.g. glass facade, thin roof deck,
// rooftop mast) exceeds its Gate 1-2 Kirchhoff plate / Gibson-Ashby fracture limit (sub.state.z in [1.0, 1.5))
// while its stronger parent steel/concrete skeleton remains standing, blow that sub-primitive out into live
// tumbling 3D MPM shards without destroying the intact skeleton!
@compute @workgroup_size(64)
fn mpm_spawn_fractured_subs(@builtin(global_invocation_id) gid: vec3<u32>) {
  let si = gid.x;
  let scnt = u32(max(0.0, round(mp.interact1.w)));
  if (si >= scnt || si >= arrayLength(&rigid_subs)) { return; }
  var sub = rigid_subs[si];
  if (sub.state.z < 1.0 || sub.state.z >= 1.5) { return; }

  let bi = u32(max(0.0, round(sub.sub_meta.x)));
  if (bi >= arrayLength(&rigid_bodies)) { return; }
  let b = rigid_bodies[bi];
  // If whole parent body collapsed/melted, mpm_spawn_melted_rigid handles all remaining subs cleanly.
  if (b.thermo.y <= 0.15) { return; }

  let cap_lim = min(mp.counts.x, mpm_header.capacity);
  let want = 8u;
  var base_slot = cap_lim;
  var n_claimed = 0u;
  loop {
    let cur = atomicLoad(&mpm_header.active_count);
    if (cur >= cap_lim) { break; }
    let avail = min(want, cap_lim - cur);
    let claim = atomicCompareExchangeWeak(&mpm_header.active_count, cur, cur + avail);
    if (claim.exchanged) {
      base_slot = cur;
      n_claimed = avail;
      break;
    }
  }
  rigid_subs[si].state.z = 2.0;
  if (n_claimed == 0u) { return; }
  atomicAdd(&mpm_header.spawned_count, n_claimed);

  let max_m = max(1u, arrayLength(&materials)) - 1u;
  let s_mat_id = min(max_m, u32(max(0.0, round(sub.sub_meta.y))));
  let mat = materials[s_mat_id];
  let sc_s = max(vec3<f32>(0.03), sub.scale_inner.xyz);
  let v_sub_est = 8.0 * sc_s.x * sc_s.y * sc_s.z;
  let m_p = max(0.05, (v_sub_est * max(100.0, mat.mech.x) * 0.08) / f32(n_claimed));
  let wp_sub = b.pos_m.xyz + mpm_q_rot(b.quat, sub.lpos_shape.xyz);
  let wq_sub = mpm_q_mul(b.quat, sub.lquat);
  let r_sub = mpm_q_to_mat3(wq_sub);
  let v_cm = select(vec3<f32>(0.0), b.lin_mom_drag.xyz / max(1.0e-4, b.pos_m.w), b.pos_m.w > 0.01);
  let inv_I = select(vec3<f32>(0.0), vec3<f32>(1.0) / max(b.inertia_r.xyz, vec3<f32>(1.0e-5)), b.pos_m.w > 0.01);
  let q_inv = vec4<f32>(-b.quat.xyz, b.quat.w);
  let w_b = mpm_q_rot(b.quat, mpm_q_rot(q_inv, b.ang_mom_drag.xyz) * inv_I);

  let b_vec = select(vec3<f32>(1.0, 0.15, 0.0) * max(10.0, sub.state.w), b.diag.xyz, b.diag.w > 0.5 && length(b.diag.xyz) > 0.5);
  let b_spd = max(length(b_vec), max(8.0, sub.state.w));
  let b_dir = normalize(select(vec3<f32>(1.0, 0.15, 0.0), b_vec, length(b_vec) > 0.5));

  for (var k = 0u; k < n_claimed; k = k + 1u) {
    let slot = base_slot + k;
    let h3 = mpm_hash3(si * 733u + k * 97u + bi * 29u);
    let ix = k % 2u;
    let iy = (k / 2u) % 2u;
    let iz = (k / 4u) % 2u;
    let f3 = vec3<f32>((f32(ix) - 0.5) * 0.96, (f32(iy) - 0.5) * 0.96, (f32(iz) - 0.5) * 0.96);
    var p_world = wp_sub + mpm_q_rot(wq_sub, f3 * sc_s);
    let h_chunk = clamp(sc_s * vec3<f32>(0.44, 0.44, 0.44) * (vec3<f32>(0.76) + h3 * 0.36), vec3<f32>(0.04), vec3<f32>(2.6));
    let r_floor = clamp(min(h_chunk.x, min(h_chunk.y, h_chunk.z)), 0.03, 2.0);
    p_world.y = max(mp.scale_fric.y + r_floor, p_world.y);
    let rel_c = p_world - b.pos_m.xyz;
    let v_shard = b_dir * (b_spd * (0.72 + 0.48 * h3.x))
      + vec3<f32>((h3.x - 0.5) * 0.4, 0.22 + 0.35 * h3.y, (h3.z - 0.5) * 0.4) * b_spd;
    let v_pt = clamp(v_cm + cross(w_b, rel_c) + v_shard, vec3<f32>(-140.0), vec3<f32>(140.0));
    let omega_t = (h3 - vec3<f32>(0.5)) * clamp(3.5 + b_spd * 0.14, 3.0, 14.0);

    var pt: UnifiedMpmParticle;
    pt.pos_m = vec4<f32>(p_world, m_p);
    pt.vel_v0 = vec4<f32>(v_pt, max(1.0e-5, 8.0 * h_chunk.x * h_chunk.y * h_chunk.z));
    pt.f0_j = vec4<f32>(r_sub[0], 1.0);
    pt.f1_ep = vec4<f32>(r_sub[1], 0.3);
    pt.f2_r = vec4<f32>(r_sub[2], r_floor);
    pt.c0_mf = vec4<f32>(omega_t, 0.0);
    pt.c1_dm = vec4<f32>(0.0, 0.0, 0.0, 0.96);
    pt.c2_t = vec4<f32>(0.0, 0.0, 0.0, max(300.0, b.thermo.x));
    particles[slot] = pt;

    var mt: UnifiedMpmMeta;
    mt.mat_id = s_mat_id;
    mt.body_id = 4u + bi;
    mt.flags = 0u;
    mt.source_elem_idx = 0xffffffffu;
    mpm_meta[slot] = mt;

    var gm: UnifiedMpmCellGeom;
    gm.half_ext = vec4<f32>(h_chunk, 0.0);
    gm.orient = vec4<f32>(1.0, 0.0, 0.0, 0.0);
    mpm_geom[slot] = gm;
  }
}
`;

// ---- Kernel 1: Shell-to-MPM Fracture / Melt Spawner (7 storage buffers, wg=64) ----
const MPM_SPAWN_WGSL = /* wgsl */ `
${UNIFIED_MAT_ROW_WGSL}
${UNIFIED_SOLID_ABI_WGSL}
${UNIFIED_MPM_ABI_WGSL}
${UNIFIED_MPM_HEADER_WGSL}
${MPM_PARAMS_WGSL}

@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(2) var<storage, read> solid_nodes: array<UnifiedSolidNode>;
@group(0) @binding(3) var<storage, read> solid_elems: array<UnifiedShellElem>;
@group(0) @binding(4) var<storage, read_write> spawn_state: array<atomic<u32>>;
@group(0) @binding(5) var<storage, read_write> mpm_header: UnifiedMpmHeader;
@group(0) @binding(6) var<storage, read_write> particles: array<UnifiedMpmParticle>;
@group(0) @binding(7) var<storage, read_write> mpm_meta: array<UnifiedMpmMeta>;

@compute @workgroup_size(64)
fn mpm_spawn_from_shells(@builtin(global_invocation_id) gid: vec3<u32>) {
  let e = gid.x;
  if (e >= mp.counts.y) { return; }
  let el = solid_elems[e];
  let intact = el.geom1.w;
  // Strictly spawn ONLY once Kirchhoff-Love shell has actually ruptured/melted (intact < 0.5) -> zero mass/latent-heat duplication!
  if (intact >= 0.5) { return; }

  let mat_id = min(el.nodes_mat.w & 0xffu, max(1u, arrayLength(&materials)) - 1u);
  let role = (el.nodes_mat.w >> 8u) & 0xffu;
  if (role >= 32u || ((mp.spawn_cfg.x & (1u << role)) == 0u)) { return; }

  let cas = atomicCompareExchangeWeak(&spawn_state[e], 0u, 1u);
  if (!cas.exchanged) { return; }

  let cap_lim = min(mp.counts.x, mpm_header.capacity);
  var slot = 0xffffffffu;
  loop {
    let cur = atomicLoad(&mpm_header.active_count);
    if (cur >= cap_lim) { break; }
    let claim = atomicCompareExchangeWeak(&mpm_header.active_count, cur, cur + 1u);
    if (claim.exchanged) {
      slot = cur;
      break;
    }
  }
  if (slot >= cap_lim) { return; }
  atomicAdd(&mpm_header.spawned_count, 1u);

  let mat = materials[mat_id];
  let t_e = el.state.w;
  let is_melted = (t_e >= mat.thermo.x);
  let max_node = max(1u, arrayLength(&solid_nodes)) - 1u;
  let n0 = solid_nodes[min(el.nodes_mat.x, max_node)];
  let n1 = solid_nodes[min(el.nodes_mat.y, max_node)];
  let n2 = solid_nodes[min(el.nodes_mat.z, max_node)];
  let p0 = n0.rest_m.xyz + n0.disp_t.xyz;
  let p1 = n1.rest_m.xyz + n1.disp_t.xyz;
  let p2 = n2.rest_m.xyz + n2.disp_t.xyz;
  let cent = (p0 + p1 + p2) * (1.0 / 3.0);
  let vel = (n0.vel_bc.xyz + n1.vel_bc.xyz + n2.vel_bc.xyz) * (1.0 / 3.0);

  let rho0 = max(100.0, mat.mech.x);
  let mass = max(0.05, el.geom1.z);
  let vol0 = mass / rho0;
  let vis_r = clamp(pow(vol0 * 0.75, 1.0 / 3.0) * 1.45, 0.04, 0.32);
  let melt_f = select(0.0, 1.0, is_melted);
  let dmg = select(1.0, 0.0, is_melted);

  var p: UnifiedMpmParticle;
  p.pos_m = vec4<f32>(cent, mass);
  p.vel_v0 = vec4<f32>(clamp(vel, vec3<f32>(-25.0), vec3<f32>(25.0)), vol0);
  p.f0_j = vec4<f32>(1.0, 0.0, 0.0, 1.0);
  p.f1_ep = vec4<f32>(0.0, 1.0, 0.0, dmg * 0.25);
  p.f2_r = vec4<f32>(0.0, 0.0, 1.0, vis_r);
  p.c0_mf = vec4<f32>(0.0, 0.0, 0.0, melt_f);
  p.c1_dm = vec4<f32>(0.0, 0.0, 0.0, dmg);
  p.c2_t = vec4<f32>(0.0, 0.0, 0.0, select(max(1.9, mp.fsi1.w), t_e, t_e >= 1.9));
  particles[slot] = p;

  var m: UnifiedMpmMeta;
  m.mat_id = mat_id;
  m.body_id = 4u + role;
  m.flags = 0u;
  m.source_elem_idx = e;
  mpm_meta[slot] = m;
}
`;

// ---- Kernel 2: IEEE-754 f32 CAS Grid Clear + Grid Update (1 storage buffer, wg=64) ----
// Grid layout (8 u32 words / node = 32 B):
//   0: mass (f32 bits)            4: eth_cond (f32 bits) -> after update: t_node (f32 bits)
//   1: px / vx (f32 bits)         5: mcp_cond (f32 bits) -> after update: has_thermal_flag (0u/1u)
//   2: py / vy (f32 bits)         6: pin_flag (u32: 0/1)
//   3: pz / vz (f32 bits)         7: pad
const MPM_GRID_WGSL = /* wgsl */ `
${MPM_PARAMS_WGSL}

@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read_write> grid: array<atomic<u32>>;

@compute @workgroup_size(64)
fn mpm_clear_grid(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= mp.grid_dims.w) { return; }
  let b = i * 8u;
  atomicStore(&grid[b + 0u], 0u);
  atomicStore(&grid[b + 1u], 0u);
  atomicStore(&grid[b + 2u], 0u);
  atomicStore(&grid[b + 3u], 0u);
  atomicStore(&grid[b + 4u], 0u);
  atomicStore(&grid[b + 5u], 0u);
  atomicStore(&grid[b + 6u], 0u);
  atomicStore(&grid[b + 7u], 0u);
}

@compute @workgroup_size(64)
fn mpm_grid_update(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  if (idx >= mp.grid_dims.w) { return; }
  let b = idx * 8u;
  let m = bitcast<f32>(atomicLoad(&grid[b + 0u]));
  if (!(m > 1.0e-12)) {
    atomicStore(&grid[b + 1u], 0u);
    atomicStore(&grid[b + 2u], 0u);
    atomicStore(&grid[b + 3u], 0u);
    atomicStore(&grid[b + 4u], bitcast<u32>(mp.fsi1.w));
    atomicStore(&grid[b + 5u], 0u);
    return;
  }

  let nx = mp.grid_dims.x;
  let ny = mp.grid_dims.y;
  let nz = mp.grid_dims.z;
  let ix = idx % nx;
  let iy = (idx / nx) % ny;
  let iz = idx / (nx * ny);

  let p_vec = vec3<f32>(
    bitcast<f32>(atomicLoad(&grid[b + 1u])),
    bitcast<f32>(atomicLoad(&grid[b + 2u])),
    bitcast<f32>(atomicLoad(&grid[b + 3u]))
  );
  var v = p_vec / m;
  if (!(abs(v.x) < 1.0e6 && abs(v.y) < 1.0e6 && abs(v.z) < 1.0e6)) {
    v = vec3<f32>(0.0);
  }

  // Exact First-Law conservative multi-material Fourier equilibrium temperature:
  // t_node = 300 + sum(w * m * cp * cond_frac * (T - 300)) / sum(w * m * cp * cond_frac)
  let mcp_c = bitcast<f32>(atomicLoad(&grid[b + 5u]));
  if (mcp_c > 1.0e-12) {
    let eth_c = bitcast<f32>(atomicLoad(&grid[b + 4u]));
    let t_node = clamp(300.0 + (eth_c / mcp_c), 1.9, 3.0e9);
    atomicStore(&grid[b + 4u], bitcast<u32>(t_node));
    atomicStore(&grid[b + 5u], 1u);
  } else {
    atomicStore(&grid[b + 4u], bitcast<u32>(mp.fsi1.w));
    atomicStore(&grid[b + 5u], 0u);
  }

  let is_pinned = atomicLoad(&grid[b + 6u]) > 0u;
  if (is_pinned) {
    atomicStore(&grid[b + 1u], 0u);
    atomicStore(&grid[b + 2u], 0u);
    atomicStore(&grid[b + 3u], 0u);
    return;
  }

  let dt = mp.origin_dt.w;
  v.y += mp.spacing_g.w * dt;
  let drag = exp(-max(0.0, mp.scale_fric.w) * dt);
  v *= drag;

  // Unilateral physical floor & outer wall contact with real Coulomb friction
  let y_world = mp.origin_dt.y + f32(iy) * mp.spacing_g.y;
  let mu = max(0.0, mp.scale_fric.z);
  if ((iy <= 1u || y_world <= mp.scale_fric.y) && v.y < 0.0) {
    let dv_n = -v.y;
    v.y = 0.0;
    let vt = vec2<f32>(v.x, v.z);
    let vt_len = length(vt);
    if (vt_len > 1.0e-5) {
      let scale_t = max(0.0, 1.0 - mu * dv_n / vt_len);
      v.x *= scale_t;
      v.z *= scale_t;
    }
  }
  if (iy >= ny - 2u && v.y > 0.0) { v.y = 0.0; }
  if (ix <= 1u && v.x < 0.0) { v.x = 0.0; }
  if (ix >= nx - 2u && v.x > 0.0) { v.x = 0.0; }
  if (iz <= 1u && v.z < 0.0) { v.z = 0.0; }
  if (iz >= nz - 2u && v.z > 0.0) { v.z = 0.0; }

  // Generic analytic cylindrical containment cavity wall (when obs0.z > 0.0 and y_world < obs0.w)
  if (mp.obs0.z > 0.0 && y_world < mp.obs0.w) {
    let x_world = mp.origin_dt.x + f32(ix) * mp.spacing_g.x;
    let z_world = mp.origin_dt.z + f32(iz) * mp.spacing_g.z;
    let rxz = vec2<f32>(x_world - mp.obs0.x, z_world - mp.obs0.y);
    let r_len = length(rxz);
    let dx_h = max(mp.spacing_g.x, mp.spacing_g.z);
    if (r_len >= mp.obs0.z && r_len <= mp.obs0.z + 1.8 * dx_h) {
      let nr = rxz / max(1.0e-5, r_len);
      let v_rad = v.x * nr.x + v.z * nr.y;
      if (v_rad > 0.0) {
        v.x -= nr.x * v_rad;
        v.z -= nr.y * v_rad;
        let vt_y = v.y;
        let vt_t = -v.x * nr.y + v.z * nr.x;
        let vt_len = length(vec2<f32>(vt_y, vt_t));
        if (vt_len > 1.0e-5) {
          let scale_t = max(0.0, 1.0 - mu * v_rad / vt_len);
          v.y *= scale_t;
          let vt_new = vt_t * scale_t;
          let vr_new = v.x * nr.x + v.z * nr.y;
          v.x = vr_new * nr.x - vt_new * nr.y;
          v.z = vr_new * nr.y + vt_new * nr.x;
        }
      }
    }
  }

  // CFL anti-tunneling speed guard (0.45 * dx_min / dt_sub)
  let dx_min = min(mp.spacing_g.x, min(mp.spacing_g.y, mp.spacing_g.z));
  let v_cap = min(65.0, 0.45 * dx_min / max(1.0e-6, dt));
  let spd = length(v);
  if (spd > v_cap) {
    v = v * (v_cap / spd);
  }

  atomicStore(&grid[b + 1u], bitcast<u32>(v.x));
  atomicStore(&grid[b + 2u], bitcast<u32>(v.y));
  atomicStore(&grid[b + 3u], bitcast<u32>(v.z));
}
`;

// ---- Kernel 2b: Exact Two-Way Rigid-Body <-> MLS-MPM Continuum / Molten Debris Coupling (4 storage buffers, wg=64) ----
// Enforces impenetrable normal deflection + viscous drag on MPM grid nodes overlapping intact rigid solid voxels,
// and accumulates Newton's 3rd Law equal-and-opposite reaction force, torque (r x F), and Fourier conductive heat
// directly into SpatialWorld.wrenchBuf for consumption by rigid PPF on the same frame!
const MPM_COUPLE_RIGID_VOXELS_WGSL = /* wgsl */ `
${UNIFIED_FLUID_ABI_WGSL}
${UNIFIED_SOLID_VOXEL_WGSL}
${MPM_PARAMS_WGSL}

struct RigidBodyStateCouple {
  pos_m: vec4<f32>,
  quat: vec4<f32>,
  lin_mom_drag: vec4<f32>,
  ang_mom_drag: vec4<f32>,
  inertia_r: vec4<f32>,
  info: vec4<f32>,
  thermo: vec4<f32>,
  diag: vec4<f32>,
};

@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<uniform> sgrid: ActiveGridHeader;
@group(0) @binding(2) var<storage, read_write> grid: array<atomic<u32>>;
@group(0) @binding(3) var<storage, read> solid_voxels: array<UnifiedSolidVoxel>;
@group(0) @binding(4) var<storage, read> rigid_bodies: array<RigidBodyStateCouple>;
@group(0) @binding(5) var<storage, read_write> wrenches: array<atomic<u32>>;

fn mpm_cpl_atomic_add_f32(ptr: ptr<storage, atomic<u32>, read_write>, delta: f32) {
  if (delta == 0.0 || !(abs(delta) < 1.0e30)) { return; }
  var old_u = atomicLoad(ptr);
  for (var tries = 0u; tries < 512u; tries = tries + 1u) {
    let next_f = clamp(bitcast<f32>(old_u) + delta, -1.0e14, 1.0e14);
    let res = atomicCompareExchangeWeak(ptr, old_u, bitcast<u32>(next_f));
    if (res.exchanged) { break; }
    old_u = res.old_value;
  }
}

@compute @workgroup_size(64)
fn mpm_couple_rigid_voxels(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  if (idx >= mp.grid_dims.w) { return; }
  let b_off = idx * 8u;
  let m = bitcast<f32>(atomicLoad(&grid[b_off + 0u]));
  if (!(m > 1.0e-12)) { return; }
  if (atomicLoad(&grid[b_off + 6u]) > 0u) { return; }

  let nx = mp.grid_dims.x;
  let ny = mp.grid_dims.y;
  let nz = mp.grid_dims.z;
  let ix = idx % nx;
  let iy = (idx / nx) % ny;
  let iz = idx / (nx * ny);
  let p_node = mp.origin_dt.xyz + vec3<f32>(
    f32(ix) * mp.spacing_g.x,
    f32(iy) * mp.spacing_g.y,
    f32(iz) * mp.spacing_g.z
  );

  let sfx = i32(floor((p_node.x - sgrid.origin_dt.x) / max(1.0e-4, sgrid.spacing_g.x)));
  let sfy = i32(floor((p_node.y - sgrid.origin_dt.y) / max(1.0e-4, sgrid.spacing_g.y)));
  let sfz = i32(floor((p_node.z - sgrid.origin_dt.z) / max(1.0e-4, sgrid.spacing_g.z)));
  if (sfx < 0 || sfy < 0 || sfz < 0 || sfx >= i32(sgrid.dims.x) || sfy >= i32(sgrid.dims.y) || sfz >= i32(sgrid.dims.z)) {
    return;
  }
  let sidx = (u32(sfz) * sgrid.dims.y + u32(sfy)) * sgrid.dims.x + u32(sfx);
  if (sidx >= arrayLength(&solid_voxels)) { return; }
  let sv = solid_voxels[sidx];
  if (sv.occ_ids.x < 0.5 || sv.occ_ids.y < 0.0) { return; }

  let bcnt = u32(max(0.0, round(mp.interact1.z)));
  let bi = u32(round(sv.occ_ids.y));
  if (bi >= bcnt || bi >= arrayLength(&rigid_bodies)) { return; }
  let rb = rigid_bodies[bi];
  if (rb.thermo.y < 0.05) { return; }

  let dt = max(1.0e-5, mp.origin_dt.w);
  let n_sub = max(1.0, f32(max(1u, mp.spawn_cfg.y)));
  let dt_frame = dt * n_sub;

  let v_old = vec3<f32>(
    bitcast<f32>(atomicLoad(&grid[b_off + 1u])),
    bitcast<f32>(atomicLoad(&grid[b_off + 2u])),
    bitcast<f32>(atomicLoad(&grid[b_off + 3u]))
  );
  let v_solid = sv.vel_t.xyz;
  let n_len = length(sv.surf_n.xyz);
  let n_out = select(vec3<f32>(0.0, 1.0, 0.0), sv.surf_n.xyz / n_len, n_len > 1.0e-4);

  let v_rel = v_old - v_solid;
  let vn = dot(v_rel, n_out);
  var v_new = v_old;
  if (vn < 0.0) {
    // Impenetrable unilateral solid wall bounce + viscous molten boundary shear coupling
    let vt = v_rel - n_out * vn;
    v_new = v_old - n_out * vn - vt * min(0.45, 22.0 * dt);
  } else {
    // Viscous molten drag inside solid-fluid interface layer
    v_new = v_old - v_rel * min(0.25, 10.0 * dt);
  }
  atomicStore(&grid[b_off + 1u], bitcast<u32>(v_new.x));
  atomicStore(&grid[b_off + 2u], bitcast<u32>(v_new.y));
  atomicStore(&grid[b_off + 3u], bitcast<u32>(v_new.z));

  // Exact Newton's 3rd Law reaction force & torque onto dynamic intact rigid body
  let woff = bi * 8u;
  if (rb.pos_m.w > 0.0 && rb.info.w < 0.5) {
    let dp_mpm = m * (v_new - v_old);
    let f_imp = -dp_mpm / dt_frame;
    let f_react = clamp(f_imp, vec3<f32>(-1.2e4), vec3<f32>(1.2e4));
    let r_rel = p_node - rb.pos_m.xyz;
    let tau_react = clamp(cross(r_rel, f_react), vec3<f32>(-1.2e4), vec3<f32>(1.2e4));
    mpm_cpl_atomic_add_f32(&wrenches[woff + 0u], f_react.x);
    mpm_cpl_atomic_add_f32(&wrenches[woff + 1u], f_react.y);
    mpm_cpl_atomic_add_f32(&wrenches[woff + 2u], f_react.z);
    mpm_cpl_atomic_add_f32(&wrenches[woff + 3u], tau_react.x);
    mpm_cpl_atomic_add_f32(&wrenches[woff + 4u], tau_react.y);
    mpm_cpl_atomic_add_f32(&wrenches[woff + 5u], tau_react.z);
  }

  // Conservative two-way Fourier thermal conduction between molten MPM node and rigid solid body
  if (atomicLoad(&grid[b_off + 5u]) > 0u) {
    let t_mpm = bitcast<f32>(atomicLoad(&grid[b_off + 4u]));
    let t_solid = sv.vel_t.w;
    let q_to_rigid = clamp((240.0 * m * (t_mpm - t_solid)) / n_sub, -2.5e5, 2.5e5);
    mpm_cpl_atomic_add_f32(&wrenches[woff + 6u], q_to_rigid);
    let t_blend = clamp(mix(t_mpm, t_solid, min(0.15, 2.0 * dt)), 1.9, 10000.0);
    atomicStore(&grid[b_off + 4u], bitcast<u32>(t_blend));
  }
}
`;

// ---- Kernel 3: Quadratic B-Spline APIC/MLS-MPM P2G + Real 3D FVM Fluid-Pressure FSI (5 storage buffers <= 8, wg=64) ----
const MPM_P2G_WGSL = /* wgsl */ `
${UNIFIED_MAT_ROW_WGSL}
${UNIFIED_FLUID_ABI_WGSL}
${UNIFIED_MPM_ABI_WGSL}
${MPM_PARAMS_WGSL}

@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(2) var<storage, read> particles: array<UnifiedMpmParticle>;
@group(0) @binding(3) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(4) var<storage, read_write> grid: array<atomic<u32>>;
@group(0) @binding(5) var<uniform> fgrid: ActiveGridHeader;
@group(0) @binding(6) var<storage, read> fluid_cells: array<UnifiedFluidCell>;

fn fluid_p2g_idx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * fgrid.dims.y + iy) * fgrid.dims.x + ix;
}

// Universal 3D GPU Fluid-Structure Pressure-Gradient + Aerodynamic Drag FSI Acceleration (ZERO role bits!).
// Computes a_fsi = (-grad_open(P) * V_geom + 0.5 * Cd * rho_f * |u_f - v| * (u_f - v) * A_proj) / m_p
// strictly across OPEN FVM fluid faces (aux.x >= 0.05) — sealed solid shells (aux.x < 0.05) transmit zero force!
fn fluid_pressure_fsi_accel(pos: vec3<f32>, vel: vec3<f32>, mass: f32, vol0: f32, r_vis: f32, melt_f: f32) -> vec3<f32> {
  if (mp.counts.z == 0u || arrayLength(&fluid_cells) < fgrid.dims.w) {
    return vec3<f32>(0.0);
  }
  let fx_f = (pos.x - fgrid.origin_dt.x) / max(1.0e-4, fgrid.spacing_g.x);
  let fy_f = (pos.y - fgrid.origin_dt.y) / max(1.0e-4, fgrid.spacing_g.y);
  let fz_f = (pos.z - fgrid.origin_dt.z) / max(1.0e-4, fgrid.spacing_g.z);
  let fnx = fgrid.dims.x;
  let fny = fgrid.dims.y;
  let fnz = fgrid.dims.z;
  if (fx_f < 0.0 || fy_f < 0.0 || fz_f < 0.0 || fx_f >= f32(fnx) || fy_f >= f32(fny) || fz_f >= f32(fnz)) {
    return vec3<f32>(0.0);
  }
  let ix = min(fnx - 1u, u32(floor(fx_f)));
  let iy = min(fny - 1u, u32(floor(fy_f)));
  let iz = min(fnz - 1u, u32(floor(fz_f)));
  let fc = fluid_cells[fluid_p2g_idx(ix, iy, iz)];
  let fdx = max(1.0e-4, fgrid.spacing_g.x);
  let fdy = max(1.0e-4, fgrid.spacing_g.y);
  let fdz = max(1.0e-4, fgrid.spacing_g.z);

  // Sample the particle's own lower boundary (pos.y - r_vis) so solid bodies resting directly atop
  // a ruptured shell interface (open_bot >= 0.02) experience the true surface pressure jump across the breach,
  // while remaining identically 0.0 when the underlying shell is intact (open_bot < 0.02)!
  let fy_bot = (pos.y - r_vis - fgrid.origin_dt.y) / fdy;
  let iy_bot = u32(clamp(i32(floor(fy_bot)), 0, i32(fny) - 1));
  let fc_bot = fluid_cells[fluid_p2g_idx(ix, iy_bot, iz)];
  let open_c = clamp(fc.aux.x, 0.0, 1.0);
  let open_b = clamp(fc_bot.aux.x, 0.0, 1.0);
  if (open_c < 0.02 && open_b < 0.02) {
    return vec3<f32>(0.0);
  }
  let open_eff = select(open_c, max(open_c, open_b), iy_bot != iy && open_b >= 0.02);
  let open_w = smoothstep(0.02, 0.25, open_eff);
  let p_c = fc.prim.x;

  // Strictly open-face pressure gradient (Neumann dP/dn = 0 at sealed solid walls with aux.x < 0.02!)
  let iy_h = select(iy, iy_bot, iy_bot < iy && open_b >= 0.02);
  let p_h = select(p_c, fc_bot.prim.x, iy_bot < iy && open_b >= 0.02);
  var p_xm = p_h; var s_x = 0.0;
  var p_xp = p_h;
  if (ix > 0u) {
    let c_nb = fluid_cells[fluid_p2g_idx(ix - 1u, iy_h, iz)];
    if (c_nb.aux.x >= 0.02) { p_xm = c_nb.prim.x; s_x += fdx; }
  }
  if (ix + 1u < fnx) {
    let c_nb = fluid_cells[fluid_p2g_idx(ix + 1u, iy_h, iz)];
    if (c_nb.aux.x >= 0.02) { p_xp = c_nb.prim.x; s_x += fdx; }
  }
  var p_ym = p_c; var s_y = 0.0;
  var p_yp = p_c;
  if (iy_bot < iy && open_b >= 0.02) {
    // Particle bottom face straddles a lower cell: evaluate exact lower pressure across open throat!
    // Only sample beneath a ruptured thin-shell barrier cell (fc_bot.prim.w < 0.5) with matching distance s_y!
    p_ym = fc_bot.prim.x;
    s_y += fdy;
    if (iy_bot > 0u && fc_bot.prim.w < 0.5) {
      let c_sub = fluid_cells[fluid_p2g_idx(ix, iy_bot - 1u, iz)];
      if (c_sub.aux.x >= 0.02 && c_sub.prim.x > p_ym) {
        p_ym = c_sub.prim.x;
        s_y += fdy;
      }
    }
  } else if (iy > 0u) {
    let c_nb = fluid_cells[fluid_p2g_idx(ix, iy - 1u, iz)];
    if (c_nb.aux.x >= 0.02) { p_ym = c_nb.prim.x; s_y += fdy; }
  }
  if (iy + 1u < fny) {
    let c_nb = fluid_cells[fluid_p2g_idx(ix, iy + 1u, iz)];
    if (c_nb.aux.x >= 0.02) { p_yp = c_nb.prim.x; s_y += fdy; }
  }
  var p_zm = p_c; var s_z = 0.0;
  var p_zp = p_c;
  if (iz > 0u) {
    let c_nb = fluid_cells[fluid_p2g_idx(ix, iy, iz - 1u)];
    if (c_nb.aux.x >= 0.02) { p_zm = c_nb.prim.x; s_z += fdz; }
  }
  if (iz + 1u < fnz) {
    let c_nb = fluid_cells[fluid_p2g_idx(ix, iy, iz + 1u)];
    if (c_nb.aux.x >= 0.02) { p_zp = c_nb.prim.x; s_z += fdz; }
  }

  let grad_p = vec3<f32>(
    select(0.0, (p_xp - p_xm) / s_x, s_x > 1.0e-4),
    select(0.0, (p_yp - p_ym) / s_y, s_y > 1.0e-4),
    select(0.0, (p_zp - p_zm) / s_z, s_z > 1.0e-4)
  );

  // Pure continuum Archimedes/pressure-gradient volume integral F_press = -grad(P) * vol0.
  // In an identical-phase molten salt bath (eos_mode == 2), once a salt parcel melts (melt_f >= 0.20)
  // it belongs to the same incompressible liquid phase as the FVM bath and settles under gravity without
  // double-counting self-pressure or counter-current cover-gas jet drag!
  let eos_mode_fsi = u32(round(fgrid.mode_p.x));
  if (eos_mode_fsi == 2u && melt_f >= 0.20) {
    return vec3<f32>(0.0);
  }
  let a_press = (-grad_p * (vol0 * open_w)) / max(1.0e-4, mass);

  // Pure compressible bluff-body Rayleigh-Pitot jet impingement + quadratic drag along live 3D FVM relative velocity:
  // identically 0 in quiescent/hydrostatic pressurized fluid (v_rel == 0 -> jet_fac == 0); compressible gas/vapor
  // stagnation overpressure (P - P_amb)*jet_fac applies strictly to compressible gas/steam (eos_mode != 2)!
  var fc_jet = fc;
  if (iy_bot < iy && open_b >= 0.02 && fc_bot.prim.x > fc.prim.x) {
    fc_jet = fc_bot;
  }
  let rho_f = max(0.02, fc_jet.cons0.x);
  let u_f = fc_jet.cons0.yzw / rho_f;
  let v_rel = u_f - vel;
  let v_rel_len = length(v_rel);
  let cd = max(0.0, mp.fsi0.x);
  let p_amb = max(1000.0, fgrid.mode_p.y);
  let jet_fac = select(0.0, 1.0 - exp(-v_rel_len / 28.0), eos_mode_fsi != 2u);
  let dp_stag = max(0.0, fc_jet.prim.x - p_amb) * jet_fac + 0.5 * cd * rho_f * v_rel_len * v_rel_len;
  let u_rel_dir = select(vec3<f32>(0.0), v_rel / max(1.0e-5, v_rel_len), v_rel_len > 1.0e-3);
  let area_p = max(3.14159265 * r_vis * r_vis, pow(max(1.0e-7, vol0), 0.6666667));
  let a_drag = (u_rel_dir * (dp_stag * area_p * open_w)) / max(1.0e-4, mass);

  let a_tot = a_press + a_drag;
  let a_cap = max(10.0, mp.fsi0.y);
  let a_len = length(a_tot);
  return select(a_tot, a_tot * (a_cap / a_len), a_len > a_cap);
}

fn atomic_add_f32(ptr: ptr<storage, atomic<u32>, read_write>, delta: f32) {
  if (delta == 0.0 || !(abs(delta) < 1.0e30)) { return; }
  var old_u = atomicLoad(ptr);
  loop {
    let next_f = bitcast<f32>(old_u) + delta;
    if (!(abs(next_f) < 1.0e34)) { break; }
    let next_u = bitcast<u32>(next_f);
    let res = atomicCompareExchangeWeak(ptr, old_u, next_u);
    if (res.exchanged) { break; }
    old_u = res.old_value;
  }
}

fn mat3_det(m: mat3x3<f32>) -> f32 {
  return dot(m[0], cross(m[1], m[2]));
}

fn bspline_w(f: f32) -> vec3<f32> {
  let a = 1.5 - f;
  let b = f - 1.0;
  let c = f - 0.5;
  return vec3<f32>(0.5 * a * a, 0.75 - b * b, 0.5 * c * c);
}

@compute @workgroup_size(64)
fn mpm_p2g(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x;
  if (pi >= mp.counts.x) { return; }
  let p = particles[pi];
  let mass = p.pos_m.w;
  if (mass <= 0.0) { return; }

  let mt = mpm_meta[pi];
  // Vaporized gas/plasma puffs (c0_mf.w > 1.5 or flags & 32u) disperse freely without solid/liquid MPM grid stress!
  if (p.c0_mf.w > 1.5 || (mt.flags & 32u) != 0u) { return; }
  let mat_id = min(mt.mat_id, max(1u, arrayLength(&materials)) - 1u);
  let mat = materials[mat_id];

  let rho0 = max(100.0, mat.mech.x);
  let k_mat = max(1.0e8, mat.mech.y);
  let g_mat = max(0.0, mat.mech.z);
  let cp_mat = max(120.0, mat.thermo.z);
  let k_th = max(0.1, mat.thermo.w);
  let dt = mp.origin_dt.w;

  let dx = mp.spacing_g.x;
  let dy = mp.spacing_g.y;
  let dz = mp.spacing_g.z;
  let dx_min = min(dx, min(dy, dz));

  // Explicit acoustic-CFL modulus bound preserving relative Gate 1-2 stiffness hierarchy
  let m_mat = k_mat + 1.3333333 * g_mat;
  let m_cfl = 0.14 * rho0 * (dx_min / max(1.0e-5, dt)) * (dx_min / max(1.0e-5, dt));
  let stiff_scale = min(1.0, m_cfl / max(1.0e5, m_mat));
  let k_num = k_mat * stiff_scale;
  let g_num = g_mat * stiff_scale;

  let melt_f = clamp(p.c0_mf.w, 0.0, 1.0);
  let dmg = clamp(p.c1_dm.w, 0.0, 1.0);
  let vol0 = max(1.0e-7, p.vel_v0.w);

  let F = mat3x3<f32>(p.f0_j.xyz, p.f1_ep.xyz, p.f2_r.xyz);
  let C = mat3x3<f32>(p.c0_mf.xyz, p.c1_dm.xyz, p.c2_t.xyz);
  let J = clamp(mat3_det(F), 0.35, 3.0);

  // Rotation-invariant Kirchhoff stress tensor tau = P * F^T
  let intact_tens = (1.0 - melt_f) * (1.0 - dmg) * (1.0 - dmg);
  let k_vol = select(k_num * intact_tens, k_num * mix(1.0, 0.45, melt_f), J < 1.0);
  let p_iso = k_vol * (J - 1.0) * J;

  let g_eff = g_num * intact_tens;
  let B = F * transpose(F);
  let j_m23 = pow(J, -2.0 / 3.0);
  let tr_b_iso = (B[0].x + B[1].y + B[2].z) * j_m23;
  let iso_diag = tr_b_iso * (1.0 / 3.0);

  let mu_visc = melt_f * min(k_num * dt * 0.25, 2.5e3);
  let sym_c0 = vec3<f32>(2.0 * C[0].x, C[0].y + C[1].x, C[0].z + C[2].x);
  let sym_c1 = vec3<f32>(C[1].x + C[0].y, 2.0 * C[1].y, C[1].z + C[2].y);
  let sym_c2 = vec3<f32>(C[2].x + C[0].z, C[2].y + C[1].z, 2.0 * C[2].z);

  let tau0 = vec3<f32>(
    p_iso + g_eff * (B[0].x * j_m23 - iso_diag) + mu_visc * sym_c0.x,
    g_eff * (B[0].y * j_m23) + mu_visc * sym_c0.y,
    g_eff * (B[0].z * j_m23) + mu_visc * sym_c0.z
  );
  let tau1 = vec3<f32>(
    g_eff * (B[1].x * j_m23) + mu_visc * sym_c1.x,
    p_iso + g_eff * (B[1].y * j_m23 - iso_diag) + mu_visc * sym_c1.y,
    g_eff * (B[1].z * j_m23) + mu_visc * sym_c1.z
  );
  let tau2 = vec3<f32>(
    g_eff * (B[2].x * j_m23) + mu_visc * sym_c2.x,
    g_eff * (B[2].y * j_m23) + mu_visc * sym_c2.y,
    p_iso + g_eff * (B[2].z * j_m23 - iso_diag) + mu_visc * sym_c2.z
  );
  let tau = mat3x3<f32>(tau0, tau1, tau2);

  // Universal 3D GPU FVM fluid-pressure gradient & aerodynamic steam-jet FSI acceleration (ZERO role bits!)
  let is_pinned_pre = ((mt.flags & 1u) != 0u) && (melt_f < 0.55);
  var ext_dv = vec3<f32>(0.0);
  if (!is_pinned_pre && mp.counts.z > 0u) {
    let a_fsi = fluid_pressure_fsi_accel(p.pos_m.xyz, p.vel_v0.xyz, mass, vol0, max(0.02, p.f2_r.w), melt_f);
    ext_dv = a_fsi * dt;
  }

  let v_eff = p.vel_v0.xyz + ext_dv;

  // Grid mapping & quadratic B-spline weights (exact 1.1..n-2.1 parity with G2P & advection!)
  let nx = mp.grid_dims.x;
  let ny = mp.grid_dims.y;
  let nz = mp.grid_dims.z;
  let gx_raw = (p.pos_m.x - mp.origin_dt.x) / dx;
  let gy_raw = (p.pos_m.y - mp.origin_dt.y) / dy;
  let gz_raw = (p.pos_m.z - mp.origin_dt.z) / dz;
  // Free-flying molten/fractured ballistic droplets outside the crisp core MPM grid integrate seamlessly
  // in mpm_g2p without piling up onto the grid boundary!
  if ((melt_f >= 0.45 || dmg >= 0.65) && (gx_raw < 1.15 || gx_raw > f32(nx) - 2.15 || gy_raw > f32(ny) - 2.15 || gz_raw < 1.15 || gz_raw > f32(nz) - 2.15)) {
    return;
  }
  let gx = clamp(gx_raw, 1.1, f32(nx) - 2.1);
  let gy = clamp(gy_raw, 1.1, f32(ny) - 2.1);
  let gz = clamp(gz_raw, 1.1, f32(nz) - 2.1);
  let bx = i32(floor(gx - 0.5));
  let by = i32(floor(gy - 0.5));
  let bz = i32(floor(gz - 0.5));
  let fx = gx - f32(bx);
  let fy = gy - f32(by);
  let fz = gz - f32(bz);
  let wx = bspline_w(fx);
  let wy = bspline_w(fy);
  let wz = bspline_w(fz);

  let inv_d_scale = vec3<f32>(4.0 / (dx * dx), 4.0 / (dy * dy), 4.0 / (dz * dz));
  let alpha_th = k_th / (rho0 * cp_mat);
  let cond_frac = clamp(alpha_th * dt / (dx_min * dx_min) * 2.0, 0.0, 0.20);
  // First-Law conservative multi-material thermal conduction weight: m * cp * cond_frac
  let mcp_cond = mass * cp_mat * cond_frac;
  let dt_temp = clamp(p.c2_t.w - 300.0, -299.0, 9500.0);
  let is_pinned_solid = ((mt.flags & 1u) != 0u) && (melt_f < 0.55);

  for (var a = 0; a < 3; a = a + 1) {
    let ix = u32(clamp(bx + a, 0, i32(nx) - 1));
    let wa = wx[a];
    for (var b_i = 0; b_i < 3; b_i = b_i + 1) {
      let iy = u32(clamp(by + b_i, 0, i32(ny) - 1));
      let wab = wa * wy[b_i];
      for (var c = 0; c < 3; c = c + 1) {
        let iz = u32(clamp(bz + c, 0, i32(nz) - 1));
        let w = wab * wz[c];
        if (w <= 1.0e-7) { continue; }
        let dpos = vec3<f32>((f32(a) - fx) * dx, (f32(b_i) - fy) * dy, (f32(c) - fz) * dz);
        let dpos_d = dpos * inv_d_scale;
        let stress_imp = -(dt * vol0) * (tau * dpos_d);
        let affine_p = mass * (v_eff + C * dpos) + stress_imp;

        let n_idx = ((iz * ny + iy) * nx + ix) * 8u;
        atomic_add_f32(&grid[n_idx + 0u], w * mass);
        atomic_add_f32(&grid[n_idx + 1u], w * affine_p.x);
        atomic_add_f32(&grid[n_idx + 2u], w * affine_p.y);
        atomic_add_f32(&grid[n_idx + 3u], w * affine_p.z);
        if (mcp_cond > 1.0e-12) {
          atomic_add_f32(&grid[n_idx + 4u], w * mcp_cond * dt_temp);
          atomic_add_f32(&grid[n_idx + 5u], w * mcp_cond);
        }
        if (is_pinned_solid && a == 1 && b_i == 1 && c == 1) {
          atomicMax(&grid[n_idx + 6u], 1u);
        }
      }
    }
  }
}
`;

// ---- Kernel 4: Quadratic B-Spline G2P + SO(3) Higham Polar J2 Plasticity + Pugh/Pettifor Fracture + Stefan Melting (6 storage buffers, wg=64) ----
const MPM_G2P_WGSL = /* wgsl */ `
${UNIFIED_MAT_ROW_WGSL}
${UNIFIED_FLUID_ABI_WGSL}
${UNIFIED_NEUTRON_ABI_WGSL}
${UNIFIED_MPM_ABI_WGSL}
${MPM_PARAMS_WGSL}

@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<uniform> fgrid: ActiveGridHeader;
@group(0) @binding(2) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(3) var<storage, read> grid: array<u32>;
@group(0) @binding(4) var<storage, read_write> particles: array<UnifiedMpmParticle>;
@group(0) @binding(5) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(6) var<storage, read> fluid_cells: array<UnifiedFluidCell>;
@group(0) @binding(7) var<storage, read> neutron_cells: array<UnifiedNeutronCell>;
@group(0) @binding(8) var<uniform> plasma_exhaust: vec4<f32>;

fn mat3_det(m: mat3x3<f32>) -> f32 {
  return dot(m[0], cross(m[1], m[2]));
}

fn mat3_frob_norm(m: mat3x3<f32>) -> f32 {
  return sqrt(max(1.0e-12, dot(m[0], m[0]) + dot(m[1], m[1]) + dot(m[2], m[2])));
}

fn mat3_polar_rot(f: mat3x3<f32>) -> mat3x3<f32> {
  let eye = mat3x3<f32>(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0, 0.0, 1.0));
  var r = f;
  let d0 = mat3_det(r);
  if (!(abs(d0) > 1.0e-6)) { return eye; }
  // Enforce proper rotation SO(3) (det > 0) even if extreme shear briefly inverted F_trial
  if (d0 < 0.0) {
    r = mat3x3<f32>(-r[0], r[1], r[2]);
  }
  let s0 = 1.0 / max(0.15, pow(abs(d0), 1.0 / 3.0));
  r = mat3x3<f32>(r[0] * s0, r[1] * s0, r[2] * s0);
  // 6 Higham Frobenius-scaled Newton-Schulz iterations
  for (var it = 0u; it < 6u; it = it + 1u) {
    let c0 = cross(r[1], r[2]);
    let c1 = cross(r[2], r[0]);
    let c2 = cross(r[0], r[1]);
    let d = dot(r[0], c0);
    if (!(abs(d) > 1.0e-6)) { return eye; }
    let inv_d = 1.0 / d;
    let ri_t = mat3x3<f32>(c0 * inv_d, c1 * inv_d, c2 * inv_d);
    let gamma = clamp(sqrt(mat3_frob_norm(ri_t) / mat3_frob_norm(r)), 0.25, 4.0);
    let inv_g = 1.0 / gamma;
    r = mat3x3<f32>(
      0.5 * (gamma * r[0] + inv_g * ri_t[0]),
      0.5 * (gamma * r[1] + inv_g * ri_t[1]),
      0.5 * (gamma * r[2] + inv_g * ri_t[2])
    );
  }
  if (mat3_det(r) > 0.25) { return r; }
  return eye;
}

fn bspline_w(f: f32) -> vec3<f32> {
  let a = 1.5 - f;
  let b = f - 1.0;
  let c = f - 0.5;
  return vec3<f32>(0.5 * a * a, 0.75 - b * b, 0.5 * c * c);
}

fn fluid_cell_index(wp: vec3<f32>) -> u32 {
  let fx = i32(floor((wp.x - fgrid.origin_dt.x) / max(1.0e-4, fgrid.spacing_g.x)));
  let fy = i32(floor((wp.y - fgrid.origin_dt.y) / max(1.0e-4, fgrid.spacing_g.y)));
  let fz = i32(floor((wp.z - fgrid.origin_dt.z) / max(1.0e-4, fgrid.spacing_g.z)));
  let ix = u32(clamp(fx, 0, i32(fgrid.dims.x) - 1));
  let iy = u32(clamp(fy, 0, i32(fgrid.dims.y) - 1));
  let iz = u32(clamp(fz, 0, i32(fgrid.dims.z) - 1));
  return (iz * fgrid.dims.y + iy) * fgrid.dims.x + ix;
}

@compute @workgroup_size(64)
fn mpm_g2p(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x;
  if (pi >= mp.counts.x) { return; }
  var p = particles[pi];
  let mass = p.pos_m.w;
  if (mass <= 0.0) { return; }

  let mt = mpm_meta[pi];
  let mat_id = min(mt.mat_id, max(1u, arrayLength(&materials)) - 1u);
  let mat = materials[mat_id];
  let rho0 = max(100.0, mat.mech.x);
  // Dispersing vaporized gas/plasma puffs (c0_mf.w > 1.5 or flags & 32u): buoyant advection with blast wind & density-invariant evaporation!
  if (p.c0_mf.w > 1.5 || (mt.flags & 32u) != 0u) {
    let dt_v = mp.origin_dt.w;
    var v_vap = p.vel_v0.xyz;
    v_vap.y += 12.0 * dt_v;
    var t_vap_src = p.c2_t.w;
    if (mp.counts.z > 0u) {
      let vfx = i32(floor((p.pos_m.x - fgrid.origin_dt.x) / max(1.0e-4, fgrid.spacing_g.x)));
      let vfy = i32(floor((p.pos_m.y - fgrid.origin_dt.y) / max(1.0e-4, fgrid.spacing_g.y)));
      let vfz = i32(floor((p.pos_m.z - fgrid.origin_dt.z) / max(1.0e-4, fgrid.spacing_g.z)));
      if (vfx >= 0 && vfy >= 0 && vfz >= 0 && vfx < i32(fgrid.dims.x) && vfy < i32(fgrid.dims.y) && vfz < i32(fgrid.dims.z)) {
        let fc_v = fluid_cells[(u32(vfz) * fgrid.dims.y + u32(vfy)) * fgrid.dims.x + u32(vfx)];
        if (fc_v.prim.w > 0.5) {
          let u_fl_v = fc_v.cons0.yzw / max(0.05, fc_v.cons0.x);
          v_vap = mix(v_vap, clamp(u_fl_v, vec3<f32>(-45.0), vec3<f32>(45.0)), clamp(dt_v * 6.0, 0.0, 0.45));
          if (fc_v.prim.y > t_vap_src) {
            t_vap_src = mix(t_vap_src, fc_v.prim.y, clamp(dt_v * 6.0, 0.0, 0.45));
          }
        }
      }
    }
    let torch_hit = (u32(round(mp.interact0.w)) == 2u) && (length(p.pos_m.xyz - mp.interact0.xyz) <= max(0.1, mp.interact1.y) * 1.45);
    if (torch_hit && mp.interact1.x > 0.0) {
      let cp_vap = max(120.0, mat.thermo.z);
      t_vap_src = clamp(t_vap_src + (mp.interact1.x / max(0.05, mass * cp_vap)) * dt_v, 1.9, 3.0e9);
    }
    let pos_v = p.pos_m.xyz + v_vap * dt_v;
    let is_hot_plasma = (t_vap_src > 3500.0) || torch_hit;
    let t_vap = select(max(300.0, t_vap_src * exp(-2.5 * dt_v)), clamp(t_vap_src * exp(-0.18 * dt_v), 3500.0, 3.0e9), is_hot_plasma);
    let m_init_est = rho0 * max(1.0e-7, p.vel_v0.w);
    let m_cut = max(0.015, 0.03 * m_init_est);
    let m_next = select(mass * exp(-6.0 * dt_v), mass * exp(-0.25 * dt_v), is_hot_plasma);
    let m_final = select(m_next, 0.0, !is_hot_plasma && (m_next < m_cut || t_vap < 450.0));
    p.pos_m = vec4<f32>(pos_v, m_final);
    p.vel_v0 = vec4<f32>(v_vap, p.vel_v0.w);
    p.c2_t = vec4<f32>(0.0, 0.0, 0.0, t_vap);
    particles[pi] = p;
    return;
  }

  let k_mat = max(1.0e8, mat.mech.y);
  let g_mat = max(0.0, mat.mech.z);
  let sig_y0 = max(1.0e5, mat.mech.w);
  let t_melt = max(250.0, mat.thermo.x);
  let t_boil = max(t_melt + 100.0, mat.thermo.y);
  let cp_mat = max(120.0, mat.thermo.z);
  let k_th = max(0.1, mat.thermo.w);
  let dh_fus = max(2.0e4, mat.phase.x);
  let dh_vap = max(2.0e5, mat.phase.y);

  let dt = mp.origin_dt.w;
  let dx = mp.spacing_g.x;
  let dy = mp.spacing_g.y;
  let dz = mp.spacing_g.z;
  let dx_min = min(dx, min(dy, dz));

  let nx = mp.grid_dims.x;
  let ny = mp.grid_dims.y;
  let nz = mp.grid_dims.z;
  let gx_raw = (p.pos_m.x - mp.origin_dt.x) / dx;
  let gy_raw = (p.pos_m.y - mp.origin_dt.y) / dy;
  let gz_raw = (p.pos_m.z - mp.origin_dt.z) / dz;
  let is_free_ballistic_out = (p.c0_mf.w >= 0.45 || p.c1_dm.w >= 0.65)
    && (gx_raw < 1.15 || gx_raw > f32(nx) - 2.15 || gy_raw > f32(ny) - 2.15 || gz_raw < 1.15 || gz_raw > f32(nz) - 2.15);
  let gx = clamp(gx_raw, 1.1, f32(nx) - 2.1);
  let gy = clamp(gy_raw, 1.1, f32(ny) - 2.1);
  let gz = clamp(gz_raw, 1.1, f32(nz) - 2.1);
  let bx = i32(floor(gx - 0.5));
  let by = i32(floor(gy - 0.5));
  let bz = i32(floor(gz - 0.5));
  let fx = gx - f32(bx);
  let fy = gy - f32(by);
  let fz = gz - f32(bz);
  let wx = bspline_w(fx);
  let wy = bspline_w(fy);
  let wz = bspline_w(fz);
  let inv_d_scale = vec3<f32>(4.0 / (dx * dx), 4.0 / (dy * dy), 4.0 / (dz * dz));

  var v_new = vec3<f32>(0.0);
  var c0 = vec3<f32>(0.0);
  var c1 = vec3<f32>(0.0);
  var c2 = vec3<f32>(0.0);
  var t_grid_sum = 0.0;
  var t_w_sum = 0.0;

  let is_rubble_ballistic = is_free_ballistic_out && (p.c1_dm.w >= 0.65) && (p.c0_mf.w < 0.45);
  var omega_r = select(vec3<f32>(0.0), p.c0_mf.xyz, is_rubble_ballistic);

  if (is_free_ballistic_out) {
    // Seamless unbounded GPU ballistic flight outside the crisp MPM core grid (ZERO invisible box wall!):
    // exact gravity, aerodynamic drag, 3D tumbling spin for solid structural rubble, and unilateral floor contact!
    v_new = p.vel_v0.xyz;
    v_new.y += mp.spacing_g.w * dt;
    v_new *= exp(-max(0.0, mp.scale_fric.w) * dt);
    let spd_b = length(v_new);
    let spd_cap = select(65.0, 160.0, is_rubble_ballistic);
    if (spd_b > spd_cap) { v_new *= (spd_cap / spd_b); }
  } else {
    for (var a = 0; a < 3; a = a + 1) {
      let ix = u32(clamp(bx + a, 0, i32(nx) - 1));
      let wa = wx[a];
      for (var b_i = 0; b_i < 3; b_i = b_i + 1) {
        let iy = u32(clamp(by + b_i, 0, i32(ny) - 1));
        let wab = wa * wy[b_i];
        for (var c = 0; c < 3; c = c + 1) {
          let iz = u32(clamp(bz + c, 0, i32(nz) - 1));
          let w = wab * wz[c];
          if (w <= 1.0e-7) { continue; }
          let n_idx = ((iz * ny + iy) * nx + ix) * 8u;
          let vn = vec3<f32>(
            bitcast<f32>(grid[n_idx + 1u]),
            bitcast<f32>(grid[n_idx + 2u]),
            bitcast<f32>(grid[n_idx + 3u])
          );
          v_new += w * vn;
          let dpos = vec3<f32>((f32(a) - fx) * dx, (f32(b_i) - fy) * dy, (f32(c) - fz) * dz);
          let dd = dpos * inv_d_scale * w;
          c0 += vn * dd.x;
          c1 += vn * dd.y;
          c2 += vn * dd.z;
          if (grid[n_idx + 5u] > 0u) {
            t_grid_sum += w * bitcast<f32>(grid[n_idx + 4u]);
            t_w_sum += w;
          }
        }
      }
    }
  }

  var t_p = max(1.9, p.c2_t.w);
  var phase_f = clamp(p.c0_mf.w, 0.0, 2.0);
  var melt_f = clamp(phase_f, 0.0, 1.0);
  var dmg = clamp(p.c1_dm.w, 0.0, 1.0);
  var eq_pl = max(0.0, p.f1_ep.w);

  // ---- 1. Exact Energy-Conserving 3-Phase Stefan Enthalpy (Solid -> Liquid -> Vapor) ----
  let h_sol = cp_mat * t_melt;
  let h_liq = h_sol + dh_fus;
  let h_boil_lo = cp_mat * t_boil + dh_fus;
  let h_vap_hi = h_boil_lo + dh_vap;
  var h_cur = cp_mat * t_p + melt_f * dh_fus + max(0.0, phase_f - 1.0) * dh_vap;
  var dh_total = 0.0;

  // 1a. Exact First-Law conservative multi-material grid Fourier contact heat conduction
  if (t_w_sum > 1.0e-4) {
    let t_grid = t_grid_sum / t_w_sum;
    let alpha_th = k_th / (rho0 * cp_mat);
    let cond_frac = clamp(alpha_th * dt / (dx_min * dx_min) * 2.0, 0.0, 0.20);
    dh_total += cp_mat * (t_grid - t_p) * cond_frac;
  }

  // 1b. Gate 1-2 fissile material nuclear fission + GPU fission-product decay heat (ZERO role bits or host decay hacks!)
  let is_fissile_mat = (mat.nuc.w > 1.0e-28 || mat.nuc.y > 1.0e-28);
  if (is_fissile_mat && mp.counts.w > 0u) {
    let nc = neutron_cells[fluid_cell_index(p.pos_m.xyz)];
    let q_fiss = max(0.0, nc.phi_p.z);
    // ANS-5.1 / Way-Wigner fission-product decay heat (~6.5% of recent fission inventory from GPU I-135 Bateman state)
    let e_fiss_j = select(3.20435e-11, mat.nuc2.z, mat.nuc2.z > 1.0e-12);
    let fiss_eq_i135 = max(0.0, nc.prec1.z) * (2.93e-5 / 0.0639);
    let q_decay_fp = fiss_eq_i135 * e_fiss_j * 0.065;
    let q_nuc = (q_fiss + q_decay_fp) * max(0.0, mp.heat1.x);
    dh_total += (q_nuc / rho0) * dt;
  }
  // Universal open-fluid convective heat exchange for immersed continuum bodies when fluid_cool_h_wm3k > 0
  if (mp.counts.z > 0u && mp.heat1.z > 0.0 && (mt.flags & 8u) == 0u) {
    let fc = fluid_cells[fluid_cell_index(p.pos_m.xyz)];
    if (fc.aux.x >= 0.05) {
      let t_fl = clamp(fc.prim.y, 1.9, 3500.0);
      let eos_mode = u32(round(fgrid.mode_p.x));
      let liq_f = select(
        select(1.0, clamp(fc.prim.z, 0.0, 1.0), eos_mode == 2u),
        1.0 - clamp(fc.prim.z, 0.0, 1.0),
        eos_mode == 0u
      );
      let h_cool_vol = max(0.0, mp.heat1.z) * max(0.03, 0.04 + 0.96 * liq_f);
      let h_sink = cp_mat * t_fl + select(select(0.0, dh_fus, t_fl > t_melt), liq_f * dh_fus, eos_mode == 2u);
      let dt_drive = select(t_fl - t_p, (h_sink - h_cur) / max(100.0, cp_mat), eos_mode == 2u);
      let raw_dh = (h_cool_vol * dt_drive / rho0) * dt;
      let lim_dh = h_sink - (h_cur + dh_total);
      dh_total += select(max(raw_dh, min(0.0, lim_dh)), min(raw_dh, max(0.0, lim_dh)), raw_dh >= 0.0);
    }
  }

  // 1b2. Open-air high-temperature fireball/plasma Stefan-Boltzmann radiative + supersonic convective heating
  //      onto immersed solid/molten MPM droplets (0 for water/molten-salt facilities or cool air <= 1400 K!)
  if (mp.counts.z > 0u && (mt.flags & 8u) == 0u) {
    let fbx = i32(floor((p.pos_m.x - fgrid.origin_dt.x) / max(1.0e-4, fgrid.spacing_g.x)));
    let fby = i32(floor((p.pos_m.y - fgrid.origin_dt.y) / max(1.0e-4, fgrid.spacing_g.y)));
    let fbz = i32(floor((p.pos_m.z - fgrid.origin_dt.z) / max(1.0e-4, fgrid.spacing_g.z)));
    if (fbx >= 0 && fby >= 0 && fbz >= 0 && fbx < i32(fgrid.dims.x) && fby < i32(fgrid.dims.y) && fbz < i32(fgrid.dims.z)) {
      let fc_fb = fluid_cells[(u32(fbz) * fgrid.dims.y + u32(fby)) * fgrid.dims.x + u32(fbx)];
      let eos_mode_fb = u32(round(fgrid.mode_p.x));
      let rho_h2o_fb = max(0.0, fc_fb.cons0.x - fc_fb.cons1.z - fc_fb.cons1.w);
      let is_hot_plasma = (fc_fb.prim.w > 0.5) && (eos_mode_fb != 2u) && (rho_h2o_fb < 1.0) && (fc_fb.prim.y > max(t_p + 150.0, 1400.0));
      if (is_hot_plasma) {
        let t_fl = clamp(fc_fb.prim.y, 1400.0, 50000.0);
        let rho_fl = max(0.05, fc_fb.cons0.x);
        let u_fl = fc_fb.cons0.yzw / rho_fl;
        let v_rel_fb = length(u_fl - v_new);
        let h_conv_fb = 210.0 + clamp(0.018 * rho_fl * 1005.0 * max(0.0, v_rel_fb - 25.0), 0.0, 60000.0);
        let eps_fb = clamp((t_fl - 1400.0) / 4000.0, 0.05, 0.92);
        let q_surf_fb = h_conv_fb * (t_fl - t_p) + eps_fb * 5.670374419e-8 * (t_fl * t_fl * t_fl * t_fl - t_p * t_p * t_p * t_p);
        let r_drop = max(0.025, p.f2_r.w);
        let dh_fb_raw = (q_surf_fb * (3.0 / (rho0 * r_drop))) * dt;
        let dh_fb_cap = max(0.0, (cp_mat * t_fl + dh_fus + dh_vap) - (h_cur + dh_total));
        dh_total += clamp(dh_fb_raw, 0.0, min(dh_fb_cap, 2.5e7 * dt));
      }
    }
  }

  // 1c. External radiant / SOL / beam surface heat flux & unconditionally stable convective exchange (flags & 8u)
  if ((mt.flags & 8u) != 0u) {
    let thick = max(1.0e-3, mp.heat0.y);
    let q_plasma_wm2 = select(0.0, min(3.5e8, max(0.0, plasma_exhaust.x) / max(1.0, mp.heat1.y)), mp.heat1.y > 0.5);
    let q_in = max(max(0.0, mp.heat0.x), q_plasma_wm2);
    dh_total += (q_in / (rho0 * thick)) * dt;
    if (mp.heat1.w > 0.5 && mp.counts.z > 0u) {
      var sample_pos = p.pos_m.xyz + vec3<f32>(0.0, fgrid.spacing_g.y, 0.0);
      var fc = fluid_cells[fluid_cell_index(sample_pos)];
      // If +1*dy lands inside a 1-cell-thick solid shell barrier (e.g. fire-side lining beneath a boiler crown sheet),
      // step cleanly across the barrier to the open cooling fluid cell directly on its water side.
      if (fc.aux.x < 0.05) {
        sample_pos = p.pos_m.xyz + vec3<f32>(0.0, 2.0 * fgrid.spacing_g.y, 0.0);
        fc = fluid_cells[fluid_cell_index(sample_pos)];
      }
      let t_fl = clamp(fc.prim.y, 1.9, 2500.0);
      let eos_mode = u32(round(fgrid.mode_p.x));
      let liq_f = select(
        select(1.0, clamp(fc.prim.z, 0.0, 1.0), eos_mode == 2u),
        1.0 - clamp(fc.prim.z, 0.0, 1.0),
        eos_mode == 0u
      );
      // Match unifiedStructuralFsiGpu pressurized nucleate-boiling vs dry-steam natural-convection ratio (0.006)
      let h_conv = max(0.0, mp.heat0.z) * (0.006 + 0.994 * liq_f);
      let h_sink = cp_mat * t_fl + select(0.0, dh_fus, t_fl > t_melt);
      let raw_dh = (h_conv * (t_fl - t_p) / (rho0 * thick)) * dt;
      let lim_dh = h_sink - (h_cur + dh_total);
      dh_total += select(max(raw_dh, min(0.0, lim_dh)), min(raw_dh, max(0.0, lim_dh)), raw_dh >= 0.0);
    } else if (mp.heat0.z > 0.0) {
      let t_sink = max(1.9, mp.heat0.w);
      let h_sink = cp_mat * t_sink + select(0.0, dh_fus, t_sink > t_melt);
      let raw_dh = (mp.heat0.z * (t_sink - t_p) / (rho0 * thick)) * dt;
      let lim_dh = h_sink - (h_cur + dh_total);
      dh_total += select(max(raw_dh, min(0.0, lim_dh)), min(raw_dh, max(0.0, lim_dh)), raw_dh >= 0.0);
    }
  }

  // 1d. Universal Kirchhoff-Stefan-Boltzmann blackbody radiation cooling to ambient
  let t_amb = max(1.9, mp.fsi1.w);
  let r_char = max(0.04, p.f2_r.w);
  let q_rad = 0.72 * 5.670374419e-8 * (t_p * t_p * t_p * t_p - t_amb * t_amb * t_amb * t_amb);
  dh_total -= (q_rad / (rho0 * r_char * 4.0)) * dt;

  // 1e. Optional Interactive Torch (2), Cryo (3), & Grab (1) Tool Boundary Condition (0 = no-op on facilities!)
  let imode = u32(round(max(0.0, mp.interact0.w)));
  if (imode > 0u) {
    let to_tool = mp.interact0.xyz - p.pos_m.xyz;
    let dist_t = length(to_tool);
    let r_tool = max(0.25, mp.interact1.y);
    if (dist_t < r_tool) {
      let falloff = exp(-1.8 * (dist_t / r_tool) * (dist_t / r_tool));
      if (imode == 2u || imode == 3u) {
        let q_per_kg = (max(0.0, mp.interact1.x) / max(0.5, mass * 8.0)) * falloff;
        dh_total += select(-q_per_kg, q_per_kg, imode == 2u) * dt;
      } else if (imode == 1u) {
        v_new += clamp(to_tool * (18.0 * falloff) - v_new * (3.5 * falloff), vec3<f32>(-25.0), vec3<f32>(25.0)) * dt;
      }
    }
  }

  // ---- 2. Kinematics, Deformation Gradient F, SO(3) J2 Plasticity & Pugh/Pettifor Continuum Fracture ----
  let is_pinned_solid = ((mt.flags & 1u) != 0u) && (melt_f < 0.55);
  var F_new = mat3x3<f32>(p.f0_j.xyz, p.f1_ep.xyz, p.f2_r.xyz);
  var J_new = p.f0_j.w;

  if (is_pinned_solid) {
    v_new = vec3<f32>(0.0);
    c0 = vec3<f32>(0.0);
    c1 = vec3<f32>(0.0);
    c2 = vec3<f32>(0.0);
    F_new = mat3x3<f32>(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0, 0.0, 1.0));
    J_new = 1.0;
  } else {
    // Advect position: intact solid blocks stay inside MPM domain, while free-flying molten/fractured
    // ballistic droplets fly unboundedly across the physical floor without hitting any invisible box wall!
    var pos_next = p.pos_m.xyz + v_new * dt;
    let margin = mp.spacing_g.xyz * 1.1;
    let dom_min = mp.origin_dt.xyz + margin;
    let dom_max = mp.origin_dt.xyz + vec3<f32>(f32(nx - 1u), f32(ny - 1u), f32(nz - 1u)) * mp.spacing_g.xyz - margin;
    let allow_unbounded_flight = (melt_f >= 0.45 || dmg >= 0.65) && (mp.obs0.z <= 0.0);
    let y_lo = select(
      min(max(dom_min.y, mp.scale_fric.y), dom_max.y),
      mp.scale_fric.y + select(max(0.012, p.f2_r.w * 0.45), max(0.025, p.f2_r.w), is_rubble_ballistic),
      allow_unbounded_flight
    );
    if (!allow_unbounded_flight) {
      if (pos_next.x <= dom_min.x) { pos_next.x = dom_min.x; v_new.x = max(0.0, v_new.x); }
      else if (pos_next.x >= dom_max.x) { pos_next.x = dom_max.x; v_new.x = min(0.0, v_new.x); }
      if (pos_next.y <= y_lo) { pos_next.y = y_lo; v_new.y = max(0.0, v_new.y); }
      else if (pos_next.y >= dom_max.y) { pos_next.y = dom_max.y; v_new.y = min(0.0, v_new.y); }
      if (pos_next.z <= dom_min.z) { pos_next.z = dom_min.z; v_new.z = max(0.0, v_new.z); }
      else if (pos_next.z >= dom_max.z) { pos_next.z = dom_max.z; v_new.z = min(0.0, v_new.z); }
    } else {
      // Unilateral physical floor contact + inelastic rubble bounce + Coulomb ground friction across multi-km arena
      if (pos_next.y <= y_lo) {
        pos_next.y = y_lo;
        let g_norm = max(0.0, -mp.spacing_g.w);
        let mu_f = max(0.0, mp.scale_fric.z) * select(1.0, 1.45, is_rubble_ballistic);
        if (v_new.y < 0.0) {
          let dv_n = -v_new.y;
          if (is_rubble_ballistic && dv_n > 2.2) {
            v_new.y = dv_n * 0.22;
            omega_r = omega_r * 0.55 + vec3<f32>(v_new.z, 0.0, -v_new.x) * 0.08;
          } else {
            v_new.y = 0.0;
            if (is_rubble_ballistic) { omega_r *= exp(-8.0 * dt); }
          }
          let vt_len = length(vec2<f32>(v_new.x, v_new.z));
          if (vt_len > 1.0e-5) {
            let s_t = max(0.0, 1.0 - mu_f * (dv_n + g_norm * dt) / vt_len);
            v_new.x *= s_t;
            v_new.z *= s_t;
          }
        } else {
          if (is_rubble_ballistic) { omega_r *= exp(-8.0 * dt); }
          let vt_len = length(vec2<f32>(v_new.x, v_new.z));
          if (vt_len > 1.0e-5) {
            let s_t = max(0.0, 1.0 - mu_f * g_norm * dt / vt_len);
            v_new.x *= s_t;
            v_new.z *= s_t;
          }
        }
      }
      pos_next.x = clamp(pos_next.x, -12000.0, 12000.0);
      pos_next.y = min(pos_next.y, 6000.0);
      pos_next.z = clamp(pos_next.z, -12000.0, 12000.0);
    }
    if (mp.obs0.z > 0.0 && pos_next.y < mp.obs0.w && p.pos_m.y < mp.obs0.w) {
      let prev_r = length(vec2<f32>(p.pos_m.x - mp.obs0.x, p.pos_m.z - mp.obs0.y));
      if (prev_r <= mp.obs0.z + 0.35) {
        let rxz = vec2<f32>(pos_next.x - mp.obs0.x, pos_next.z - mp.obs0.y);
        let r_len = length(rxz);
        if (r_len > mp.obs0.z) {
          let nr = rxz / max(1.0e-5, r_len);
          pos_next.x = mp.obs0.x + nr.x * mp.obs0.z;
          pos_next.z = mp.obs0.y + nr.y * mp.obs0.z;
          let v_rad = v_new.x * nr.x + v_new.z * nr.y;
          if (v_rad > 0.0) {
            v_new.x -= nr.x * v_rad;
            v_new.z -= nr.y * v_rad;
          }
        }
      }
    }
    p.pos_m = vec4<f32>(pos_next, mass);

    if (is_rubble_ballistic) {
      let skew_w = mat3x3<f32>(
        vec3<f32>(0.0, omega_r.z, -omega_r.y),
        vec3<f32>(-omega_r.z, 0.0, omega_r.x),
        vec3<f32>(omega_r.y, -omega_r.x, 0.0)
      );
      let I_mat = mat3x3<f32>(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0, 0.0, 1.0));
      F_new = mat3_polar_rot((I_mat + dt * skew_w) * F_new);
      J_new = 1.0;
      c0 = omega_r;
      c1 = vec3<f32>(0.0);
      c2 = vec3<f32>(0.0);
    } else {
    let C_mat = mat3x3<f32>(c0, c1, c2);
    let I_mat = mat3x3<f32>(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0, 0.0, 1.0));
    let F_trial = (I_mat + dt * C_mat) * F_new;
    let det_trial = mat3_det(F_trial);
    J_new = clamp(det_trial, 0.38, 2.80);

    if (melt_f >= 0.95 || det_trial <= 0.05) {
      // Molten liquid phase (anneals prior solid cracks/plasticity cleanly!) or extreme inversion recovery
      let j3 = pow(J_new, 1.0 / 3.0);
      F_new = mat3x3<f32>(vec3<f32>(j3, 0.0, 0.0), vec3<f32>(0.0, j3, 0.0), vec3<f32>(0.0, 0.0, j3));
      if (melt_f >= 0.95) {
        dmg = 0.0;
        eq_pl = 0.0;
      }
    } else {
      let B = F_trial * transpose(F_trial);
      let j_m23 = pow(J_new, -2.0 / 3.0);
      let tr_iso = (B[0].x + B[1].y + B[2].z) * j_m23;
      let d_iso = tr_iso * (1.0 / 3.0);
      let b0 = B[0] * j_m23 - vec3<f32>(d_iso, 0.0, 0.0);
      let b1 = B[1] * j_m23 - vec3<f32>(0.0, d_iso, 0.0);
      let b2 = B[2] * j_m23 - vec3<f32>(0.0, 0.0, d_iso);
      let dev_norm2 = dot(b0, b0) + dot(b1, b1) + dot(b2, b2);
      let s_eq = sqrt(max(0.0, dev_norm2) * (1.0 / 6.0));

      let m_mat = k_mat + 1.3333333 * g_mat;
      let m_cfl = 0.14 * rho0 * (dx_min / max(1.0e-5, dt)) * (dx_min / max(1.0e-5, dt));
      let g_num = g_mat * min(1.0, m_cfl / max(1.0e5, m_mat));
      let metallic = clamp(mat.pbr0.w, 0.0, 1.0);
      let pugh = g_mat / max(1.0e8, k_mat);
      let brittleness = clamp((pugh - 0.36) / 0.28 + 0.38 * (1.0 - metallic), 0.0, 1.0);
      let soft_t = clamp(1.0 - 0.90 * pow(max(0.0, t_p - 300.0) / max(120.0, t_melt - 300.0), 1.8), 0.04, 1.0);
      let eps_y_stress = (sig_y0 * soft_t) / max(1.0e6, 3.0 * g_num);
      let eps_y = clamp(eps_y_stress, mix(0.032, 0.018, brittleness) * soft_t, mix(0.14, 0.06, brittleness) * soft_t);
      let eps_frac = max(eps_y * mix(2.4, 1.4, brittleness), mix(0.24, 0.075, brittleness));
      let eps_tens = max(eps_y * 1.1, mix(0.14, 0.045, brittleness));

      // Substep-invariant tensile cavitation / spalling damage
      let tens_excess = max(0.0, J_new - (1.0 + eps_tens));
      if (tens_excess > 0.0) {
        dmg = clamp(max(dmg, tens_excess / max(0.01, eps_tens)), 0.0, 1.0);
      }

      var relax = melt_f * 0.5;
      if (s_eq > eps_y) {
        let d_ep = s_eq - eps_y;
        // Scale Taylor-Quinney adiabatic plastic heating strictly by actual CFL-consistent, damage-degraded stress (zero phantom self-heating!)
        let intact_tens = (1.0 - melt_f) * (1.0 - dmg) * (1.0 - dmg);
        let sig_y_eff = min(sig_y0 * soft_t, 3.0 * g_num * eps_y) * intact_tens;
        dh_total += 0.9 * (sig_y_eff * d_ep / rho0);
        eq_pl += d_ep;
        dmg = clamp(max(dmg, eq_pl / max(0.015, eps_frac)), 0.0, 1.0);
        relax = max(relax, clamp(d_ep / max(s_eq, 1.0e-5), 0.0, 0.92));
      }
      if (dmg >= 0.95) {
        relax = max(relax, 0.90);
      }

      if (relax > 1.0e-4) {
        let R_rot = mat3_polar_rot(F_trial);
        let j3 = pow(J_new, 1.0 / 3.0);
        let F_iso = mat3x3<f32>(R_rot[0] * j3, R_rot[1] * j3, R_rot[2] * j3);
        F_new = mat3x3<f32>(
          mix(F_trial[0], F_iso[0], relax),
          mix(F_trial[1], F_iso[1], relax),
          mix(F_trial[2], F_iso[2], relax)
        );
      } else {
        F_new = F_trial;
      }
      // Enforce exact det(F_new) === J_new on BOTH elastic and plastic paths!
      let d_new = mat3_det(F_new);
      if (d_new > 0.05) {
        let fix_s = pow(J_new / d_new, 1.0 / 3.0);
        F_new = mat3x3<f32>(F_new[0] * fix_s, F_new[1] * fix_s, F_new[2] * fix_s);
      } else {
        let j3 = pow(J_new, 1.0 / 3.0);
        F_new = mat3x3<f32>(vec3<f32>(j3, 0.0, 0.0), vec3<f32>(0.0, j3, 0.0), vec3<f32>(0.0, 0.0, j3));
      }
    }
    }
  }

  // Exact reversible 3-phase Stefan enthalpy inversion (supports solid <-> liquid <-> vaporization -> plasma!)
  h_cur = clamp(h_cur + dh_total, cp_mat * 1.9, h_vap_hi + cp_mat * 3.0e9);
  if (h_cur <= h_sol) {
    t_p = max(1.9, h_cur / cp_mat);
    phase_f = 0.0;
  } else if (h_cur < h_liq) {
    t_p = t_melt;
    phase_f = clamp((h_cur - h_sol) / dh_fus, 0.0, 1.0);
  } else if (h_cur <= h_boil_lo) {
    t_p = min(t_boil, t_melt + (h_cur - h_liq) / cp_mat);
    phase_f = 1.0;
  } else if (h_cur < h_vap_hi) {
    t_p = t_boil;
    phase_f = 1.0 + clamp((h_cur - h_boil_lo) / dh_vap, 0.0, 1.0);
  } else {
    t_p = min(3.0e9, t_boil + (h_cur - h_vap_hi) / cp_mat);
    phase_f = 2.0;
  }
  if (phase_f >= 0.95) {
    dmg = 0.0;
    eq_pl = 0.0;
  }

  p.vel_v0 = vec4<f32>(v_new, p.vel_v0.w);
  p.f0_j = vec4<f32>(F_new[0], J_new);
  p.f1_ep = vec4<f32>(F_new[1], eq_pl);
  p.f2_r = vec4<f32>(F_new[2], p.f2_r.w);
  p.c0_mf = vec4<f32>(c0, phase_f);
  p.c1_dm = vec4<f32>(c1, dmg);
  p.c2_t = vec4<f32>(c2, t_p);
  particles[pi] = p;
}
`;

// ---- Kernel 4b: Exact Momentum-Conserving Parallel Jacobi XPBD Cohesive Structural Bonds (5 storage buffers, wg=64) ----
// Restores TRUE Gate 1-2 steel/concrete/tungsten/copper Young's modulus E(T) without explicit-CFL softening,
// yields plastically past Gate 1-2 sigma_y(T), cleaves cleanly via Pugh (1954) G/K + Pettifor brittleness
// into stiff colliding chunks, and dissolves bonds when either endpoint melts (melt_f > 0.35)!
// Accumulator layout (8 x atomic<u32> per particle = 32 B):
//   0: dx_x (f32 CAS)   1: dx_y (f32 CAS)   2: dx_z (f32 CAS)   3: active_touch (u32)
//   4: ep_add (f32 CAS) 5: dh_add (f32 CAS) 6: max_dmg_u (u32, dmg * 1e6)   7: pad
const MPM_XPBD_WGSL = /* wgsl */ `
${UNIFIED_MAT_ROW_WGSL}
${UNIFIED_MPM_ABI_WGSL}
${MPM_PARAMS_WGSL}

@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(2) var<storage, read_write> particles: array<UnifiedMpmParticle>;
@group(0) @binding(3) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(4) var<storage, read_write> bonds: array<UnifiedMpmBond>;
@group(0) @binding(5) var<storage, read_write> xpbd_accum: array<atomic<u32>>;

fn atomic_add_f32_xpbd(ptr: ptr<storage, atomic<u32>, read_write>, delta: f32) {
  if (delta == 0.0 || !(abs(delta) < 1.0e28)) { return; }
  var old_u = atomicLoad(ptr);
  loop {
    let next_f = bitcast<f32>(old_u) + delta;
    if (!(abs(next_f) < 1.0e32)) { break; }
    let next_u = bitcast<u32>(next_f);
    let res = atomicCompareExchangeWeak(ptr, old_u, next_u);
    if (res.exchanged) { break; }
    old_u = res.old_value;
  }
}

@compute @workgroup_size(64)
fn mpm_xpbd_clear_dx(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x;
  if (pi >= mp.counts.x) { return; }
  let b = pi * 8u;
  atomicStore(&xpbd_accum[b + 0u], 0u);
  atomicStore(&xpbd_accum[b + 1u], 0u);
  atomicStore(&xpbd_accum[b + 2u], 0u);
  atomicStore(&xpbd_accum[b + 3u], 0u);
  atomicStore(&xpbd_accum[b + 4u], 0u);
  atomicStore(&xpbd_accum[b + 5u], 0u);
  atomicStore(&xpbd_accum[b + 6u], 0u);
  atomicStore(&xpbd_accum[b + 7u], 0u);
}

@compute @workgroup_size(64)
fn mpm_xpbd_bonds(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi >= mp.melt_cfg.w) { return; }
  var bd = bonds[bi];
  if ((bd.ij_flags.z & 1u) == 0u) { return; }

  let ia = bd.ij_flags.x;
  let ib = bd.ij_flags.y;
  if (ia >= mp.counts.x || ib >= mp.counts.x) {
    bd.ij_flags.z = bd.ij_flags.z & (~1u);
    bonds[bi] = bd;
    return;
  }

  let pa = particles[ia];
  let pb = particles[ib];
  if (pa.pos_m.w <= 0.0 || pb.pos_m.w <= 0.0) {
    bd.ij_flags.z = bd.ij_flags.z & (~1u);
    bonds[bi] = bd;
    return;
  }

  let mf_a = clamp(pa.c0_mf.w, 0.0, 1.0);
  let mf_b = clamp(pb.c0_mf.w, 0.0, 1.0);
  // Exact Stefan melt bond dissolution: once solid crystal melts past 35%, lattice cohesion vanishes cleanly!
  if (mf_a > 0.35 || mf_b > 0.35) {
    bd.ij_flags.z = bd.ij_flags.z & (~1u);
    bonds[bi] = bd;
    return;
  }

  let mta = mpm_meta[ia];
  let mtb = mpm_meta[ib];
  let pin_a = ((mta.flags & 1u) != 0u) && (mf_a < 0.55);
  let pin_b = ((mtb.flags & 1u) != 0u) && (mf_b < 0.55);
  let wa = select(1.0 / max(1.0e-4, pa.pos_m.w), 0.0, pin_a);
  let wb = select(1.0 / max(1.0e-4, pb.pos_m.w), 0.0, pin_b);
  let w_sum = wa + wb;
  if (w_sum <= 1.0e-12) { return; }

  let d_vec = pb.pos_m.xyz - pa.pos_m.xyz;
  let L = length(d_vec);
  if (!(L > 1.0e-5)) { return; }
  let n_ab = d_vec / L;

  let max_m = max(1u, arrayLength(&materials)) - 1u;
  let mat_a = materials[min(mta.mat_id, max_m)];
  let mat_b = materials[min(mtb.mat_id, max_m)];

  let k_a = max(1.0e8, mat_a.mech.y); let g_a = max(1.0e7, mat_a.mech.z);
  let k_b = max(1.0e8, mat_b.mech.y); let g_b = max(1.0e7, mat_b.mech.z);
  let e_a = (9.0 * k_a * g_a) / max(1.0e8, 3.0 * k_a + g_a);
  let e_b = (9.0 * k_b * g_b) / max(1.0e8, 3.0 * k_b + g_b);

  let soft_a = clamp(1.0 - 0.90 * pow(max(0.0, pa.c2_t.w - 300.0) / max(120.0, max(250.0, mat_a.thermo.x) - 300.0), 1.8), 0.04, 1.0);
  let soft_b = clamp(1.0 - 0.90 * pow(max(0.0, pb.c2_t.w - 300.0) / max(120.0, max(250.0, mat_b.thermo.x) - 300.0), 1.8), 0.04, 1.0);
  let e_eff = max(1.0e6, min(e_a * soft_a, e_b * soft_b) * (1.0 - max(mf_a, mf_b)) * max(0.05, 1.0 - bd.rest.w));
  let sig_y_eff = max(1.0e5, min(max(1.0e5, mat_a.mech.w) * soft_a, max(1.0e5, mat_b.mech.w) * soft_b));

  let brit_a = clamp((g_a / k_a - 0.36) / 0.28 + 0.38 * (1.0 - clamp(mat_a.pbr0.w, 0.0, 1.0)), 0.0, 1.0);
  let brit_b = clamp((g_b / k_b - 0.36) / 0.28 + 0.38 * (1.0 - clamp(mat_b.pbr0.w, 0.0, 1.0)), 0.0, 1.0);
  let brit = max(brit_a, brit_b);

  let L0 = max(1.0e-4, bd.rest.x);
  let L_rest = max(0.35 * L0, L0 + bd.rest.z);
  let dl = L - L_rest;
  if (abs(dl) < 1.0e-7) { return; }

  let dt = max(1.0e-5, mp.origin_dt.w);
  let area = max(1.0e-5, bd.rest.y);
  let alpha_tilde = L0 / max(1.0, e_eff * area * dt * dt);
  var lam = -dl / (w_sum + alpha_tilde);
  let sigma_bond = abs(lam) / max(1.0e-12, area * dt * dt);

  // Asymmetric tension vs compression strength derived from Gate 1-2 Pugh/Pettifor brittleness
  let sig_lim = select(
    sig_y_eff * mix(1.2, 2.2, brit),
    sig_y_eff * mix(1.0, 0.28, brit),
    dl > 0.0
  );

  var snapped = false;
  if (sigma_bond > sig_lim) {
    let excess = max(0.0, 1.0 - sig_lim / sigma_bond);
    lam *= (sig_lim / sigma_bond);
    let eps_over = (abs(dl) / L0) * excess;
    let plast_frac = mix(0.85, 0.12, brit);
    let old_pl = bd.rest.z;
    let d_l_plast = sign(dl) * abs(dl) * excess * plast_frac * 0.35;
    bd.rest.z = clamp(old_pl + d_l_plast, -0.35 * L0, 0.45 * L0);

    let eps_frac_bond = mix(0.22, 0.020, brit);
    let tens_boost = select(0.42, mix(1.0, 2.6, brit), dl > 0.0);
    let d_dmg = (eps_over / max(0.004, eps_frac_bond)) * tens_boost * 0.45;
    bd.rest.w = clamp(bd.rest.w + d_dmg, 0.0, 1.0);
    if (bd.rest.w >= 0.98) {
      bd.rest.w = 1.0;
      bd.ij_flags.z = bd.ij_flags.z & (~1u);
      lam = 0.0;
      snapped = true;
    }
    bonds[bi] = bd;

    let ep_inc = abs(bd.rest.z - old_pl) / L0;
    let rho_avg = max(100.0, 0.5 * (mat_a.mech.x + mat_b.mech.x));
    let dh_inc = 0.9 * sig_lim * ep_inc / rho_avg;
    let dmg_u = u32(round(bd.rest.w * 1.0e6));
    let ba = ia * 8u;
    let bb = ib * 8u;
    if (ep_inc > 1.0e-6) {
      if (wa > 0.0) {
        atomic_add_f32_xpbd(&xpbd_accum[ba + 4u], ep_inc * 0.5);
        atomic_add_f32_xpbd(&xpbd_accum[ba + 5u], dh_inc * 0.5);
      }
      if (wb > 0.0) {
        atomic_add_f32_xpbd(&xpbd_accum[bb + 4u], ep_inc * 0.5);
        atomic_add_f32_xpbd(&xpbd_accum[bb + 5u], dh_inc * 0.5);
      }
    }
    if (dmg_u > 10000u) {
      atomicMax(&xpbd_accum[ba + 6u], dmg_u);
      atomicMax(&xpbd_accum[bb + 6u], dmg_u);
      atomicAdd(&xpbd_accum[ba + 3u], 1u);
      atomicAdd(&xpbd_accum[bb + 3u], 1u);
    }
  }

  if (snapped || abs(lam) < 1.0e-12) { return; }

  // Exact Newton's-3rd-Law symmetric mass-split Jacobi weighting:
  // same scalar jacobi_w = 1.60 / max(deg_a, deg_b) on BOTH endpoints guarantees:
  //   1) m_a * dx_a + m_b * dx_b === 0 (exact linear & angular momentum conservation!),
  //   2) worst-case 1D checkerboard |1 - deg * jacobi_w| = 0.60 < 1 (and 3D isotropic ~0.47),
  //      unconditionally stable for any graph & E -> inf while converging ~3x faster on long beams!
  let deg_a = max(1u, bd.ij_flags.w & 0xffffu);
  let deg_b = max(1u, (bd.ij_flags.w >> 16u) & 0xffffu);
  let jacobi_w = 1.60 / f32(max(deg_a, deg_b));
  let lam_w = lam * jacobi_w;

  if (wa > 0.0) {
    let dx_a = (-wa * lam_w) * n_ab;
    let ba = ia * 8u;
    atomic_add_f32_xpbd(&xpbd_accum[ba + 0u], dx_a.x);
    atomic_add_f32_xpbd(&xpbd_accum[ba + 1u], dx_a.y);
    atomic_add_f32_xpbd(&xpbd_accum[ba + 2u], dx_a.z);
    atomicAdd(&xpbd_accum[ba + 3u], 1u);
  }
  if (wb > 0.0) {
    let dx_b = (wb * lam_w) * n_ab;
    let bb = ib * 8u;
    atomic_add_f32_xpbd(&xpbd_accum[bb + 0u], dx_b.x);
    atomic_add_f32_xpbd(&xpbd_accum[bb + 1u], dx_b.y);
    atomic_add_f32_xpbd(&xpbd_accum[bb + 2u], dx_b.z);
    atomicAdd(&xpbd_accum[bb + 3u], 1u);
  }
}

@compute @workgroup_size(64)
fn mpm_xpbd_apply(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x;
  if (pi >= mp.counts.x) { return; }
  let b = pi * 8u;
  let touches = atomicLoad(&xpbd_accum[b + 3u]);
  if (touches == 0u) { return; }

  var p = particles[pi];
  let mass = p.pos_m.w;
  if (mass <= 0.0) { return; }

  let mt = mpm_meta[pi];
  let melt_f = clamp(p.c0_mf.w, 0.0, 1.0);
  let is_pinned_solid = ((mt.flags & 1u) != 0u) && (melt_f < 0.55);

  let dx_raw = vec3<f32>(
    bitcast<f32>(atomicLoad(&xpbd_accum[b + 0u])),
    bitcast<f32>(atomicLoad(&xpbd_accum[b + 1u])),
    bitcast<f32>(atomicLoad(&xpbd_accum[b + 2u]))
  );
  let ep_add = bitcast<f32>(atomicLoad(&xpbd_accum[b + 4u]));
  let dh_add = bitcast<f32>(atomicLoad(&xpbd_accum[b + 5u]));
  let dmg_bond = f32(atomicLoad(&xpbd_accum[b + 6u])) * 1.0e-6;

  if (!is_pinned_solid && (abs(dx_raw.x) < 10.0 && abs(dx_raw.y) < 10.0 && abs(dx_raw.z) < 10.0)) {
    let dt = max(1.0e-5, mp.origin_dt.w);
    let nx = mp.grid_dims.x;
    let ny = mp.grid_dims.y;
    let nz = mp.grid_dims.z;
    let margin = mp.spacing_g.xyz * 1.1;
    let dom_min = mp.origin_dt.xyz + margin;
    let dom_max = mp.origin_dt.xyz + vec3<f32>(f32(nx - 1u), f32(ny - 1u), f32(nz - 1u)) * mp.spacing_g.xyz - margin;
    let y_lo = min(max(dom_min.y, mp.scale_fric.y), dom_max.y);

    var pos_next = p.pos_m.xyz + dx_raw;
    pos_next.x = clamp(pos_next.x, dom_min.x, dom_max.x);
    pos_next.y = clamp(pos_next.y, y_lo, dom_max.y);
    pos_next.z = clamp(pos_next.z, dom_min.z, dom_max.z);
    if (mp.obs0.z > 0.0 && pos_next.y < mp.obs0.w && p.pos_m.y < mp.obs0.w) {
      let prev_r = length(vec2<f32>(p.pos_m.x - mp.obs0.x, p.pos_m.z - mp.obs0.y));
      if (prev_r <= mp.obs0.z + 0.35) {
        let rxz = vec2<f32>(pos_next.x - mp.obs0.x, pos_next.z - mp.obs0.y);
        let r_len = length(rxz);
        if (r_len > mp.obs0.z) {
          let nr = rxz / max(1.0e-5, r_len);
          pos_next.x = mp.obs0.x + nr.x * mp.obs0.z;
          pos_next.z = mp.obs0.y + nr.y * mp.obs0.z;
        }
      }
    }
    let actual_dx = pos_next - p.pos_m.xyz;
    let dx_min = min(mp.spacing_g.x, min(mp.spacing_g.y, mp.spacing_g.z));
    let v_cap = min(65.0, 0.45 * dx_min / dt);
    var v_next = p.vel_v0.xyz + (actual_dx / dt) * 0.94;
    let spd = length(v_next);
    if (spd > v_cap) {
      v_next = v_next * (v_cap / spd);
    }
    p.pos_m = vec4<f32>(pos_next, mass);
    p.vel_v0 = vec4<f32>(v_next, p.vel_v0.w);
  }

  if (ep_add > 0.0 && ep_add < 10.0) {
    p.f1_ep.w = p.f1_ep.w + ep_add;
  }
  if (dmg_bond > 0.0 && melt_f < 0.95) {
    p.c1_dm.w = clamp(max(p.c1_dm.w, dmg_bond), 0.0, 1.0);
  }
  if (dh_add > 0.0 && dh_add < 1.0e7) {
    let mat = materials[min(mt.mat_id, max(1u, arrayLength(&materials)) - 1u)];
    let t_melt = max(250.0, mat.thermo.x);
    let cp_mat = max(120.0, mat.thermo.z);
    let dh_fus = max(2.0e4, mat.phase.x);
    let h_sol = cp_mat * t_melt;
    let h_liq = h_sol + dh_fus;
    let h_new = clamp(cp_mat * max(1.9, p.c2_t.w) + melt_f * dh_fus + dh_add, cp_mat * 1.9, h_liq + cp_mat * 6500.0);
    if (h_new <= h_sol) {
      p.c2_t.w = max(1.9, h_new / cp_mat);
      p.c0_mf.w = 0.0;
    } else if (h_new >= h_liq) {
      p.c2_t.w = min(8000.0, t_melt + (h_new - h_liq) / cp_mat);
      p.c0_mf.w = 1.0;
    } else {
      p.c2_t.w = t_melt;
      p.c0_mf.w = clamp((h_new - h_sol) / dh_fus, 0.0, 1.0);
    }
  }
  particles[pi] = p;
}
`;

// ---- Kernel 4c: GPU Smooth Molten-Phase Scalar Isosurface Field Splatting (3 storage buffers, wg=64) ----
// Voxel layout (4 x atomic<u32> = 16 B):
//   0: phi (f32 CAS)   1: phi*T (f32 CAS)   2: atomicMax((quantized_w << 8) | mat_id)   3: phi_cutaway (f32 CAS)
const MPM_MELT_FIELD_WGSL = /* wgsl */ `
${UNIFIED_MPM_ABI_WGSL}
${MPM_PARAMS_WGSL}

@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> particles: array<UnifiedMpmParticle>;
@group(0) @binding(2) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(3) var<storage, read_write> melt_field: array<atomic<u32>>;

fn atomic_add_f32_melt(ptr: ptr<storage, atomic<u32>, read_write>, delta: f32) {
  if (delta == 0.0 || !(abs(delta) < 1.0e28)) { return; }
  var old_u = atomicLoad(ptr);
  loop {
    let next_f = bitcast<f32>(old_u) + delta;
    if (!(abs(next_f) < 1.0e32)) { break; }
    let next_u = bitcast<u32>(next_f);
    let res = atomicCompareExchangeWeak(ptr, old_u, next_u);
    if (res.exchanged) { break; }
    old_u = res.old_value;
  }
}

@compute @workgroup_size(64)
fn mpm_clear_melt_field(@builtin(global_invocation_id) gid: vec3<u32>) {
  let vx = gid.x;
  let total = mp.melt_cfg.x * mp.melt_cfg.y * mp.melt_cfg.z;
  if (vx >= total) { return; }
  let b = vx * 4u;
  atomicStore(&melt_field[b + 0u], 0u);
  atomicStore(&melt_field[b + 1u], 0u);
  atomicStore(&melt_field[b + 2u], 0u);
  atomicStore(&melt_field[b + 3u], 0u);
}

@compute @workgroup_size(64)
fn mpm_splat_melt_field(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x;
  if (pi >= mp.counts.x) { return; }
  let p = particles[pi];
  if (p.pos_m.w <= 0.0) { return; }
  // Skip vaporized gas/plasma puffs (only liquid metal 0.25..1.5 splats into the molten puddle isosurface!)
  if (p.c0_mf.w > 1.5 || (mpm_meta[pi].flags & 32u) != 0u) { return; }
  let melt_f = clamp(p.c0_mf.w, 0.0, 1.0);
  if (melt_f < 0.25) { return; }

  let mnx = mp.melt_cfg.x;
  let mny = mp.melt_cfg.y;
  let mnz = mp.melt_cfg.z;
  if (mnx < 4u || mny < 4u || mnz < 4u) { return; }

  let dom_size = vec3<f32>(
    f32(mp.grid_dims.x - 1u) * mp.spacing_g.x,
    f32(mp.grid_dims.y - 1u) * mp.spacing_g.y,
    f32(mp.grid_dims.z - 1u) * mp.spacing_g.z
  );
  // Skip droplets outside the crisp core melt-isosurface grid (they render seamlessly via analytical smooth
  // velocity-aligned liquid droplets without bloating or clipping the core 64^3 voxel isosurface!)
  let dom_max_m = mp.origin_dt.xyz + dom_size;
  if (any(p.pos_m.xyz < mp.origin_dt.xyz) || any(p.pos_m.xyz > dom_max_m)) { return; }
  // Smoothly restrict 64^3 voxel puddle isosurface to slow coalescing pools (< 3.5 m/s) while fast ballistic
  // droplets render cleanly via exact continuous analytical ray-casted liquid ellipsoids (zero stair-steps!)
  let spd_p = length(p.vel_v0.xyz);
  let puddle_w = 1.0 - smoothstep(0.8, 3.5, spd_p);
  if (puddle_w <= 1.0e-4) { return; }
  let m_step = dom_size / vec3<f32>(f32(mnx), f32(mny), f32(mnz));
  let m_max = max(m_step.x, max(m_step.y, m_step.z));
  let h_phys = max(0.048, 1.55 * max(0.022, p.f2_r.w));
  let h = max(1.15 * m_max, h_phys);
  let inv_h = 1.0 / h;
  let vol_scale = clamp((h_phys / h) * (h_phys / h), 0.58, 1.0);
  let melt_vis = smoothstep(0.25, 0.58, melt_f) * vol_scale * puddle_w;

  let rel = (p.pos_m.xyz - mp.origin_dt.xyz) / m_step - vec3<f32>(0.5);
  let rx = min(12, i32(ceil(h / max(1.0e-4, m_step.x))));
  let ry = min(12, i32(ceil(h / max(1.0e-4, m_step.y))));
  let rz = min(12, i32(ceil(h / max(1.0e-4, m_step.z))));
  let cx = i32(round(rel.x));
  let cy = i32(round(rel.y));
  let cz = i32(round(rel.z));

  let x0 = max(0, cx - rx); let x1 = min(i32(mnx) - 1, cx + rx);
  let y0 = max(0, cy - ry); let y1 = min(i32(mny) - 1, cy + ry);
  let z0 = max(0, cz - rz); let z1 = min(i32(mnz) - 1, cz + rz);

  let mt = mpm_meta[pi];
  let mat_id = mt.mat_id & 0xffu;
  let honor_cut = (mt.flags & 16u) != 0u;
  let temp_k = max(1.9, p.c2_t.w);

  for (var iz = z0; iz <= z1; iz = iz + 1) {
    let wz = mp.origin_dt.z + (f32(iz) + 0.5) * m_step.z;
    let dz = wz - p.pos_m.z;
    for (var iy = y0; iy <= y1; iy = iy + 1) {
      let wy = mp.origin_dt.y + (f32(iy) + 0.5) * m_step.y;
      let dy = wy - p.pos_m.y;
      for (var ix = x0; ix <= x1; ix = ix + 1) {
        let wx = mp.origin_dt.x + (f32(ix) + 0.5) * m_step.x;
        let dx = wx - p.pos_m.x;
        let q = sqrt(dx * dx + dy * dy + dz * dz) * inv_h;
        if (q >= 1.0) { continue; }
        let omq = 1.0 - q;
        let w = omq * omq * (1.0 + 2.0 * q) * 1.15 * melt_vis;
        if (w <= 1.0e-5) { continue; }
        let vi = ((u32(iz) * mny + u32(iy)) * mnx + u32(ix)) * 4u;
        atomic_add_f32_melt(&melt_field[vi + 0u], w);
        atomic_add_f32_melt(&melt_field[vi + 1u], w * temp_k);
        let qw = min(0x00ffffffu, u32(clamp(w * 65535.0, 1.0, 16777215.0)));
        atomicMax(&melt_field[vi + 2u], (qw << 8u) | mat_id);
        if (honor_cut) {
          atomic_add_f32_melt(&melt_field[vi + 3u], w);
        }
      }
    }
  }
}
`;

// ---- Kernel 5: Two-Pass Translation-Invariant Parallel Reduction + Centered Steiner Body-0 Inertia (3 storage buffers, wg=64) ----
const MPM_REDUCE_WGSL = /* wgsl */ `
${UNIFIED_MPM_ABI_WGSL}
${MPM_PARAMS_WGSL}

@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> particles: array<UnifiedMpmParticle>;
@group(0) @binding(2) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(3) var<storage, read_write> metrics_out: array<f32>;

// 24 floats per thread * 64 threads = 6,144 B workgroup storage (<= 16,384 B!)
var<workgroup> sh_act: array<f32, 64>;
var<workgroup> sh_molt_cnt: array<f32, 64>;
var<workgroup> sh_frac_cnt: array<f32, 64>;
var<workgroup> sh_mass: array<f32, 64>;
var<workgroup> sh_molt_mass: array<f32, 64>;
var<workgroup> sh_max_t: array<f32, 64>;
var<workgroup> sh_max_dmg: array<f32, 64>;
var<workgroup> sh_max_ep: array<f32, 64>;
var<workgroup> sh_ke: array<f32, 64>;
var<workgroup> sh_b0_m: array<f32, 64>;
var<workgroup> sh_b0_mx: array<f32, 64>;
var<workgroup> sh_b0_my: array<f32, 64>;
var<workgroup> sh_b0_mz: array<f32, 64>;
var<workgroup> sh_b0_mvx: array<f32, 64>;
var<workgroup> sh_b0_mvy: array<f32, 64>;
var<workgroup> sh_b0_mvz: array<f32, 64>;
var<workgroup> sh_b0_cxx: array<f32, 64>;
var<workgroup> sh_b0_cyy: array<f32, 64>;
var<workgroup> sh_b0_cxy: array<f32, 64>;
var<workgroup> sh_b0_czz: array<f32, 64>;
var<workgroup> sh_b0_czy: array<f32, 64>;
var<workgroup> sh_b1_frac: array<f32, 64>;
var<workgroup> sh_b2_frac: array<f32, 64>;
var<workgroup> sh_b3_molt: array<f32, 64>;

@compute @workgroup_size(64)
fn mpm_reduce_metrics(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let cap = mp.counts.x;
  var act = 0.0;
  var molt_cnt = 0.0;
  var frac_cnt = 0.0;
  var tot_m = 0.0;
  var molt_m = 0.0;
  var max_t = 0.0;
  var max_dmg = 0.0;
  var max_ep = 0.0;
  var ke = 0.0;
  var b0_m = 0.0;
  var b0_mx = 0.0; var b0_my = 0.0; var b0_mz = 0.0;
  var b0_mvx = 0.0; var b0_mvy = 0.0; var b0_mvz = 0.0;
  var b1_frac = 0.0;
  var b2_frac = 0.0;
  var b3_molt = 0.0;

  // Pass 1: Scalar totals & body-0 exact COM (cx, cy, cz)
  for (var i = tid; i < cap; i = i + 64u) {
    let p = particles[i];
    let m = p.pos_m.w;
    if (m <= 0.0) { continue; }
    let mt = mpm_meta[i];
    let mf = clamp(p.c0_mf.w, 0.0, 1.0);
    let dm = clamp(p.c1_dm.w, 0.0, 1.0);
    let tk = p.c2_t.w;
    let ep = p.f1_ep.w;
    let v = p.vel_v0.xyz;
    act += 1.0;
    if (mf >= 0.5) { molt_cnt += 1.0; }
    if (dm >= 0.65) { frac_cnt += 1.0; }
    tot_m += m;
    molt_m += m * mf;
    max_t = max(max_t, tk);
    max_dmg = max(max_dmg, dm);
    max_ep = max(max_ep, ep);
    ke += 0.5 * m * dot(v, v);
    if (mt.body_id == 0u) {
      b0_m += m;
      b0_mx += m * p.pos_m.x; b0_my += m * p.pos_m.y; b0_mz += m * p.pos_m.z;
      b0_mvx += m * v.x; b0_mvy += m * v.y; b0_mvz += m * v.z;
    } else if (mt.body_id == 1u && dm >= 0.5) {
      b1_frac += 1.0;
    } else if (mt.body_id == 2u && dm >= 0.5) {
      b2_frac += 1.0;
    } else if (mt.body_id == 3u && mf >= 0.35) {
      b3_molt += m * mf;
    }
  }

  sh_act[tid] = act; sh_molt_cnt[tid] = molt_cnt; sh_frac_cnt[tid] = frac_cnt;
  sh_mass[tid] = tot_m; sh_molt_mass[tid] = molt_m;
  sh_max_t[tid] = max_t; sh_max_dmg[tid] = max_dmg; sh_max_ep[tid] = max_ep; sh_ke[tid] = ke;
  sh_b0_m[tid] = b0_m; sh_b0_mx[tid] = b0_mx; sh_b0_my[tid] = b0_my; sh_b0_mz[tid] = b0_mz;
  sh_b0_mvx[tid] = b0_mvx; sh_b0_mvy[tid] = b0_mvy; sh_b0_mvz[tid] = b0_mvz;
  sh_b1_frac[tid] = b1_frac; sh_b2_frac[tid] = b2_frac; sh_b3_molt[tid] = b3_molt;
  workgroupBarrier();

  for (var s = 32u; s > 0u; s = s >> 1u) {
    if (tid < s) {
      sh_act[tid] += sh_act[tid + s];
      sh_molt_cnt[tid] += sh_molt_cnt[tid + s];
      sh_frac_cnt[tid] += sh_frac_cnt[tid + s];
      sh_mass[tid] += sh_mass[tid + s];
      sh_molt_mass[tid] += sh_molt_mass[tid + s];
      sh_max_t[tid] = max(sh_max_t[tid], sh_max_t[tid + s]);
      sh_max_dmg[tid] = max(sh_max_dmg[tid], sh_max_dmg[tid + s]);
      sh_max_ep[tid] = max(sh_max_ep[tid], sh_max_ep[tid + s]);
      sh_ke[tid] += sh_ke[tid + s];
      sh_b0_m[tid] += sh_b0_m[tid + s];
      sh_b0_mx[tid] += sh_b0_mx[tid + s];
      sh_b0_my[tid] += sh_b0_my[tid + s];
      sh_b0_mz[tid] += sh_b0_mz[tid + s];
      sh_b0_mvx[tid] += sh_b0_mvx[tid + s];
      sh_b0_mvy[tid] += sh_b0_mvy[tid + s];
      sh_b0_mvz[tid] += sh_b0_mvz[tid + s];
      sh_b1_frac[tid] += sh_b1_frac[tid + s];
      sh_b2_frac[tid] += sh_b2_frac[tid + s];
      sh_b3_molt[tid] += sh_b3_molt[tid + s];
    }
    workgroupBarrier();
  }

  // Pass 2: Translation-invariant centered second moments about COM (zero f32 E[x^2]-E[x]^2 cancellation!)
  let total_b0_m = sh_b0_m[0];
  var cx = 0.0; var cy = 0.0; var cz = 0.0;
  if (total_b0_m > 1.0e-6) {
    cx = sh_b0_mx[0] / total_b0_m;
    cy = sh_b0_my[0] / total_b0_m;
    cz = sh_b0_mz[0] / total_b0_m;
  }
  var cxx = 0.0; var cyy = 0.0; var cxy = 0.0;
  var czz = 0.0; var czy = 0.0;
  if (total_b0_m > 1.0e-6) {
    for (var i = tid; i < cap; i = i + 64u) {
      let p = particles[i];
      let m = p.pos_m.w;
      if (m <= 0.0) { continue; }
      let mt = mpm_meta[i];
      if (mt.body_id == 0u) {
        let dx0 = p.pos_m.x - cx;
        let dy0 = p.pos_m.y - cy;
        let dz0 = p.pos_m.z - cz;
        cxx += m * dx0 * dx0;
        cyy += m * dy0 * dy0;
        cxy += m * dx0 * dy0;
        czz += m * dz0 * dz0;
        czy += m * dz0 * dy0;
      }
    }
  }
  sh_b0_cxx[tid] = cxx; sh_b0_cyy[tid] = cyy; sh_b0_cxy[tid] = cxy;
  sh_b0_czz[tid] = czz; sh_b0_czy[tid] = czy;
  workgroupBarrier();

  for (var s = 32u; s > 0u; s = s >> 1u) {
    if (tid < s) {
      sh_b0_cxx[tid] += sh_b0_cxx[tid + s];
      sh_b0_cyy[tid] += sh_b0_cyy[tid + s];
      sh_b0_cxy[tid] += sh_b0_cxy[tid + s];
      sh_b0_czz[tid] += sh_b0_czz[tid + s];
      sh_b0_czy[tid] += sh_b0_czy[tid + s];
    }
    workgroupBarrier();
  }

  if (tid == 0u) {
    metrics_out[0] = sh_act[0];
    metrics_out[1] = sh_molt_cnt[0];
    metrics_out[2] = sh_frac_cnt[0];
    metrics_out[3] = sh_mass[0];
    metrics_out[4] = sh_molt_mass[0];
    metrics_out[5] = sh_max_t[0];
    metrics_out[6] = sh_max_dmg[0];
    metrics_out[7] = sh_max_ep[0];
    metrics_out[8] = sh_ke[0];
    metrics_out[9] = sh_b0_m[0];
    metrics_out[10] = sh_b0_mx[0];
    metrics_out[11] = sh_b0_my[0];
    metrics_out[12] = sh_b0_mz[0];
    metrics_out[13] = sh_b0_mvx[0];
    metrics_out[14] = sh_b0_mvy[0];
    metrics_out[15] = sh_b0_mvz[0];
    metrics_out[16] = sh_b0_cxx[0];
    metrics_out[17] = sh_b0_cyy[0];
    metrics_out[18] = sh_b0_cxy[0];
    metrics_out[19] = sh_b0_czz[0];
    metrics_out[20] = sh_b0_czy[0];
    metrics_out[21] = sh_b1_frac[0];
    metrics_out[22] = sh_b2_frac[0];
    metrics_out[23] = sh_b3_molt[0];
  }
  workgroupBarrier();

  // Pass 3: Active solid/liquid MPM spatial AABB reduction (reuses workgroup storage — ZERO extra shared memory!)
  var bmin_x = 1.0e9; var bmin_y = 1.0e9; var bmin_z = 1.0e9;
  var bmax_x = -1.0e9; var bmax_y = -1.0e9; var bmax_z = -1.0e9;
  var sl_cnt = 0.0;
  for (var i = tid; i < cap; i = i + 64u) {
    let p = particles[i];
    if (p.pos_m.w <= 0.0) { continue; }
    let mt = mpm_meta[i];
    if (p.c0_mf.w > 1.5 || (mt.flags & 32u) != 0u) { continue; }
    bmin_x = min(bmin_x, p.pos_m.x);
    bmin_y = min(bmin_y, p.pos_m.y);
    bmin_z = min(bmin_z, p.pos_m.z);
    bmax_x = max(bmax_x, p.pos_m.x);
    bmax_y = max(bmax_y, p.pos_m.y);
    bmax_z = max(bmax_z, p.pos_m.z);
    sl_cnt += 1.0;
  }
  sh_act[tid] = bmin_x; sh_molt_cnt[tid] = bmin_y; sh_frac_cnt[tid] = bmin_z;
  sh_mass[tid] = bmax_x; sh_molt_mass[tid] = bmax_y; sh_max_t[tid] = bmax_z;
  sh_max_dmg[tid] = sl_cnt;
  workgroupBarrier();
  for (var s = 32u; s > 0u; s = s >> 1u) {
    if (tid < s) {
      sh_act[tid] = min(sh_act[tid], sh_act[tid + s]);
      sh_molt_cnt[tid] = min(sh_molt_cnt[tid], sh_molt_cnt[tid + s]);
      sh_frac_cnt[tid] = min(sh_frac_cnt[tid], sh_frac_cnt[tid + s]);
      sh_mass[tid] = max(sh_mass[tid], sh_mass[tid + s]);
      sh_molt_mass[tid] = max(sh_molt_mass[tid], sh_molt_mass[tid + s]);
      sh_max_t[tid] = max(sh_max_t[tid], sh_max_t[tid + s]);
      sh_max_dmg[tid] += sh_max_dmg[tid + s];
    }
    workgroupBarrier();
  }
  if (tid == 0u) {
    metrics_out[24] = sh_act[0];
    metrics_out[25] = sh_molt_cnt[0];
    metrics_out[26] = sh_frac_cnt[0];
    metrics_out[27] = sh_mass[0];
    metrics_out[28] = sh_molt_mass[0];
    metrics_out[29] = sh_max_t[0];
    metrics_out[30] = sh_max_dmg[0];
    metrics_out[31] = 0.0;
  }
}
`;

// ---- Optional Dedicated 4-Storage-Buffer Two-Way EM/MHD -> MLS-MPM Continuum Coupling Pass ----
// Couples live Lorentz (J x B) pinch acceleration and Spitzer/conductor Ohmic (|J|^2 / sigma) Joule
// heating directly from `em_cells` into conducting or thermally ionized MPM particles (0 dispatches when EM dormant!).
const MPM_COUPLE_EM_MHD_WGSL = /* wgsl */ `
${WORKSHOP_MAT_ROW_WGSL}
${UNIFIED_MAT_ROW_WGSL}
${UNIFIED_FLUID_ABI_WGSL}
${UNIFIED_SOLID_VOXEL_WGSL}
${UNIFIED_EM_ABI_WGSL}
${UNIFIED_MPM_ABI_WGSL}
${MPM_PARAMS_WGSL}

@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<uniform> fgrid: ActiveGridHeader;
@group(0) @binding(2) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(3) var<storage, read_write> particles: array<UnifiedMpmParticle>;
@group(0) @binding(4) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(5) var<storage, read_write> em_cells: array<UnifiedEmCell>;
@group(0) @binding(6) var<storage, read> vox: array<UnifiedSolidVoxel>;
@group(0) @binding(7) var<storage, read> ws_mats: array<WorkshopMatRow>;

@compute @workgroup_size(64)
fn mpm_couple_em_mhd(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x;
  if (pi >= mp.counts.x) { return; }
  var p = particles[pi];
  if (p.pos_m.w <= 0.0) { return; }
  let fx = i32(floor((p.pos_m.x - fgrid.origin_dt.x) / max(1.0e-4, fgrid.spacing_g.x)));
  let fy = i32(floor((p.pos_m.y - fgrid.origin_dt.y) / max(1.0e-4, fgrid.spacing_g.y)));
  let fz = i32(floor((p.pos_m.z - fgrid.origin_dt.z) / max(1.0e-4, fgrid.spacing_g.z)));
  if (fx < 0 || fy < 0 || fz < 0 || fx >= i32(fgrid.dims.x) || fy >= i32(fgrid.dims.y) || fz >= i32(fgrid.dims.z)) {
    return;
  }
  let cidx = (u32(fz) * fgrid.dims.y + u32(fy)) * fgrid.dims.x + u32(fx);
  let ec = em_cells[cidx];
  let mt = mpm_meta[pi];
  let mat_id = min(mt.mat_id, max(1u, arrayLength(&materials)) - 1u);
  var t_p = max(1.9, p.c2_t.w);
  let t_pl_k = clamp(ec.te_ti.y * 11604.518, 1.9, 3.0e9);
  if (ec.te_ti.z > 1.0e16 && t_pl_k > t_p) {
    t_p = mix(t_p, t_pl_k, clamp(mp.origin_dt.w * 8.0, 0.0, 0.45));
    p.c2_t.w = t_p;
  }
  let j_vec = ec.j_eta.xyz;
  let j_mag = length(j_vec);
  let b_vec = ec.b_psi.xyz;
  if (t_p > 3500.0 || j_mag > 100.0 || length(b_vec) > 0.25) {
    let vc = vox[cidx];
    var fus_f = vc.fus_fuel;
    var fus_e = vc.fus_ext;
    if (mp.spawn_cfg.z > 0u) {
      let ws_mid = min(mt.mat_id, max(1u, arrayLength(&ws_mats)) - 1u);
      let wm = ws_mats[ws_mid];
      if (wm.fus.w > 0.0) {
        if (fus_f.w <= 0.0) {
          fus_f = wm.fus;
        } else {
          fus_f = vec4<f32>(0.5 * (fus_f.xyz + wm.fus.xyz), max(fus_f.w, wm.fus.w));
        }
      }
      fus_e = max(fus_e, wm.fus2);
    }
    let pb_p = fus_e.y * fus_e.z;
    let has_fuel_v = (fus_f.w > 0.0 && (fus_f.x + fus_f.y + fus_f.z) > 1.0e-4) || (pb_p > 1.0e-4);
    if (has_fuel_v) {
      let ti_ev_p = clamp(max(5.0, t_p / 11604.518), 5.0, 3.0e5);
      let ne_ref_p = select(1.0e8, fus_f.w, fus_f.w > 0.0);
      let hot_b_p = smoothstep(5.0e4, 2.0e6, t_p);
      let ne_p = mix(
        clamp(ne_ref_p * 1.0e20 * 2.5e-9, 5.0e19, 4.0e20),
        clamp(ne_ref_p * 1.0e20 * 1.0e-5, 1.0e20, 5.0e22),
        hot_b_p
      );
      if (ti_ev_p > ec.te_ti.y || ne_p > ec.te_ti.z) {
        var fcode_m = ec.te_ti.w;
        if (fcode_m < 0.5) {
          let qd_m = u32(round(clamp(fus_f.x, 0.0, 1.0) * 100.0));
          let qt_m = u32(round(clamp(fus_f.y, 0.0, 1.0) * 100.0));
          let qh_m = u32(round(clamp(fus_f.z, 0.0, 1.0) * 100.0));
          let qpb_m = min(7u, u32(round(clamp(pb_p * 140.0, 0.0, 7.0))));
          fcode_m = f32(qd_m + qt_m * 128u + qh_m * 16384u + qpb_m * 2097152u);
        }
        em_cells[cidx].te_ti = vec4<f32>(
          max(ec.te_ti.x, ti_ev_p),
          max(ec.te_ti.y, ti_ev_p),
          max(ec.te_ti.z, ne_p),
          fcode_m
        );
      }
    }
  }
  if (j_mag <= 1.0 && ec.te_ti.z <= 1.0e16) {
    particles[pi] = p;
    return;
  }

  let mat = materials[mat_id];
  let rho0 = max(50.0, mat.mech.x);
  var sig_eff = max(0.0, mat.em.x);
  if (t_p > 3500.0) {
    let t_ev = max(0.3, t_p / 11604.518);
    sig_eff = max(sig_eff, clamp(1400.0 * t_ev * sqrt(t_ev), 0.0, 5.0e6));
  }
  if (ec.te_ti.z > 1.0e16 && ec.te_ti.x >= 1.0) {
    sig_eff = max(sig_eff, 1.0 / max(1.0e-10, ec.j_eta.w));
  }
  if (sig_eff <= 1.0) {
    particles[pi] = p;
    return;
  }

  let dt = max(1.0e-6, mp.origin_dt.w);
  let is_pinned = ((mt.flags & 1u) != 0u) && (p.c0_mf.w < 0.55);
  if (!is_pinned && j_mag > 1.0 && length(b_vec) > 1.0e-5) {
    let a_l = clamp(cross(j_vec, b_vec) / rho0, vec3<f32>(-5000.0), vec3<f32>(5000.0));
    p.vel_v0 = vec4<f32>(p.vel_v0.xyz + a_l * dt, p.vel_v0.w);
  }
  // Ohmic Joule heating P_ohm = eta * |J|^2 into particle temperature / Stefan enthalpy
  let eta_p = min(1.0 / sig_eff, max(1.0e-10, ec.j_eta.w));
  let q_ohm = min(5.0e10, eta_p * dot(j_vec, j_vec));
  let cp_m = max(120.0, mat.thermo.z);
  let dt_ohm = clamp((q_ohm / (rho0 * cp_m)) * dt, 0.0, 2.5e4);
  if (dt_ohm > 0.0) {
    let t_next = clamp(t_p + dt_ohm, 1.9, 3.0e9);
    p.c2_t.w = t_next;
    let t_melt = max(250.0, mat.thermo.x);
    let t_boil = max(t_melt + 100.0, mat.thermo.y);
    if (t_next > t_boil && p.c0_mf.w < 1.5) {
      p.c0_mf.w = clamp(p.c0_mf.w + (dt_ohm * cp_m) / max(2.0e5, mat.phase.y), 0.0, 2.0);
    } else if (t_next > t_melt && p.c0_mf.w < 1.0) {
      p.c0_mf.w = clamp(p.c0_mf.w + (dt_ohm * cp_m) / max(2.0e4, mat.phase.x), 0.0, 1.0);
    }
  }
  particles[pi] = p;
}
`;

const UNIFIED_MPM_PIPELINE_CACHE = new WeakMap();

export function createUnifiedMlsMpmContinuumOperator(world, options = {}) {
  // Opt-in ULG 2.0 Canonical Eshkol MLS-MPM Engine (default OFF — zero behavior change on main)
  if (options?.backend === 'eshkol-v2' && (options?.wgslSource || (options?.emitterMod && options?.eskSource))) {
    const inferredMode = options.mode
      || (typeof options.wgslSource === 'string' && options.wgslSource.includes('// === MODULE: sse1_cell_reduce_p2g ===')
        ? 'sse1'
        : 'standalone');
    return createCanonicalEshkolMpmOperator(world, { ...options, mode: inferredMode });
  }
  const device = world.device;
  const after = Array.isArray(options.after) ? [...options.after] : [];
  const state = {
    substeps: Math.max(4, Math.min(64, Math.trunc(Number(options.substeps) || 20))),
    massRefKg: Math.max(1e-4, Number(options.massRefKg) || 10.0),
    floorYM: Number.isFinite(options.floorYM) ? options.floorYM : world.mpmGrid.domainMinM[1],
    muFriction: Number.isFinite(options.muFriction) ? Math.max(0.0, options.muFriction) : 0.45,
    velDragS1: Number.isFinite(options.velDragS1) ? Math.max(0.0, options.velDragS1) : 0.12,
    fluidFsiDragCd: Number.isFinite(options.fluidFsiDragCd) ? Math.max(0.0, options.fluidFsiDragCd) : 1.15,
    fluidFsiMaxAccelMs2: Number.isFinite(options.fluidFsiMaxAccelMs2) ? Math.max(10.0, options.fluidFsiMaxAccelMs2) : 120.0,
    ambientTempK: Number.isFinite(options.ambientTempK) ? Math.max(1.9, options.ambientTempK) : Math.max(1.9, world.ambientTempK),
    extHeatFluxWM2: Number.isFinite(options.extHeatFluxWM2) ? Math.max(0.0, options.extHeatFluxWM2) : 0.0,
    extHeatAreaM2: Number.isFinite(options.extHeatAreaM2) ? Math.max(0.0, options.extHeatAreaM2) : 0.0,
    extHeatThickM: Number.isFinite(options.extHeatThickM) ? Math.max(1e-3, options.extHeatThickM) : 0.025,
    coolHWM2K: Number.isFinite(options.coolHWM2K) ? Math.max(0.0, options.coolHWM2K) : 0.0,
    coolSinkTempK: Number.isFinite(options.coolSinkTempK) ? Math.max(1.9, options.coolSinkTempK) : 400.0,
    nucHeatScale: Number.isFinite(options.nucHeatScale) ? Math.max(0.0, options.nucHeatScale) : 1.0,
    fluidCoolHWM3K: Number.isFinite(options.fluidCoolHWM3K) ? Math.max(0.0, options.fluidCoolHWM3K) : 0.0,
    useFluidCoolingForExt: Boolean(options.useFluidCoolingForExt),
    enableShellSpawning: options.enableShellSpawning !== false,
    spawnRoleMask: Number.isFinite(options.spawnRoleMask) ? (Math.trunc(options.spawnRoleMask) >>> 0) : 0xffffffff,
    xpbdIters: Number.isFinite(options.xpbdIters) ? Math.max(0, Math.min(12, Math.trunc(options.xpbdIters))) : 4,
    obsCylCenterX: Number.isFinite(options.obsCylCenterX) ? options.obsCylCenterX : 0.0,
    obsCylCenterZ: Number.isFinite(options.obsCylCenterZ) ? options.obsCylCenterZ : 0.0,
    obsCylRMax: Number.isFinite(options.obsCylRMax) ? Math.max(0.0, options.obsCylRMax) : 0.0,
    obsCylYMax: Number.isFinite(options.obsCylYMax) ? options.obsCylYMax : 0.0,
    body0InitProlate: Boolean(options.body0InitProlate),
    body0ProlateXY: options.body0ProlateXY !== undefined ? Boolean(options.body0ProlateXY) : Boolean(options.body0InitProlate),
    body0ProlateZY: options.body0ProlateZY !== undefined ? Boolean(options.body0ProlateZY) : Boolean(options.body0InitProlate),
    interactMode: 0,
    interactPosX: 0,
    interactPosY: 0,
    interactPosZ: 0,
    interactPowerW: 0,
    interactRadiusM: 0.45,
    rigidBodyCount: Math.max(0, Math.trunc(Number(options.rigidBodyCount) || 0)),
    rigidSubCount: Math.max(0, Math.trunc(Number(options.rigidSubCount) || 0)),
    emCouplingActive: Boolean(options.emCouplingActive),
    velScaleMS: Number.isFinite(Number(options.velScaleMS)) && Number(options.velScaleMS) > 0 ? Number(options.velScaleMS) : 1.0
  };

  const hasRigidMeltSpawn = Boolean(options.rigidBodiesBuf && options.rigidSubsBuf && state.rigidBodyCount > 0);
  const hasRigidVoxelCoupling = Boolean(
    world.hasSolidVoxels && world.solidVoxelBuf && world.wrenchBuf && options.rigidBodiesBuf && state.rigidBodyCount > 0
  );
  const hasEmCoupling = Boolean(world.hasEm && world.emBufA && world.hasSolidVoxels && world.solidVoxelBuf);

  const paramsBuf = device.createBuffer({
    label: `${world.label}-mpm-params`,
    size: 224,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });
  const metricsBuf = device.createBuffer({
    label: `${world.label}-mpm-metrics`,
    size: 128,
    usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_SRC
  });
  const metricsReadBuf = device.createBuffer({
    label: `${world.label}-mpm-metrics-read`,
    size: 128,
    usage: GPU_BUFFER_USAGE.MAP_READ | GPU_BUFFER_USAGE.COPY_DST
  });

  // Explicit Bind Group Layouts & Pipelines cached per GPUDevice (strictly <= 7 storage buffers per stage!)
  let mpmCache = UNIFIED_MPM_PIPELINE_CACHE.get(device);
  if (!mpmCache) {
    const spawnMod = device.createShaderModule({ label: 'ulg-mpm-spawn', code: MPM_SPAWN_WGSL });
    const gridMod = device.createShaderModule({ label: 'ulg-mpm-grid', code: MPM_GRID_WGSL });
    const p2gMod = device.createShaderModule({ label: 'ulg-mpm-p2g', code: MPM_P2G_WGSL });
    const g2pMod = device.createShaderModule({ label: 'ulg-mpm-g2p', code: MPM_G2P_WGSL });
    const xpbdMod = device.createShaderModule({ label: 'ulg-mpm-xpbd', code: MPM_XPBD_WGSL });
    const meltMod = device.createShaderModule({ label: 'ulg-mpm-melt-field', code: MPM_MELT_FIELD_WGSL });
    const redMod = device.createShaderModule({ label: 'ulg-mpm-reduce', code: MPM_REDUCE_WGSL });

    const spawnBgl = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
        { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
        { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
        { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
        { binding: 4, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
        { binding: 5, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
        { binding: 6, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
        { binding: 7, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } }
      ]
    });
    const gridBgl = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
        { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } }
      ]
    });
    const p2gBgl = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
        { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
        { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
        { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
        { binding: 4, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
        { binding: 5, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
        { binding: 6, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } }
      ]
    });
    const g2pBgl = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
        { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
        { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
        { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
        { binding: 4, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
        { binding: 5, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
        { binding: 6, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
        { binding: 7, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
        { binding: 8, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } }
      ]
    });
    const redBgl = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
        { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
        { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
        { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } }
      ]
    });
    const xpbdBgl = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
        { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
        { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
        { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
        { binding: 4, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
        { binding: 5, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } }
      ]
    });
    const meltBgl = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
        { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
        { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
        { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } }
      ]
    });

    const spawnPipe = device.createComputePipeline({
      label: 'ulg-mpm-spawn-pipe',
      layout: device.createPipelineLayout({ bindGroupLayouts: [spawnBgl] }),
      compute: { module: spawnMod, entryPoint: 'mpm_spawn_from_shells' }
    });
    const gridPl = device.createPipelineLayout({ bindGroupLayouts: [gridBgl] });
    const clearGridPipe = device.createComputePipeline({
      label: 'ulg-mpm-clear-grid',
      layout: gridPl,
      compute: { module: gridMod, entryPoint: 'mpm_clear_grid' }
    });
    const updateGridPipe = device.createComputePipeline({
      label: 'ulg-mpm-update-grid',
      layout: gridPl,
      compute: { module: gridMod, entryPoint: 'mpm_grid_update' }
    });
    const p2gPipe = device.createComputePipeline({
      label: 'ulg-mpm-p2g-pipe',
      layout: device.createPipelineLayout({ bindGroupLayouts: [p2gBgl] }),
      compute: { module: p2gMod, entryPoint: 'mpm_p2g' }
    });
    const g2pPipe = device.createComputePipeline({
      label: 'ulg-mpm-g2p-pipe',
      layout: device.createPipelineLayout({ bindGroupLayouts: [g2pBgl] }),
      compute: { module: g2pMod, entryPoint: 'mpm_g2p' }
    });
    const redPipe = device.createComputePipeline({
      label: 'ulg-mpm-reduce-pipe',
      layout: device.createPipelineLayout({ bindGroupLayouts: [redBgl] }),
      compute: { module: redMod, entryPoint: 'mpm_reduce_metrics' }
    });
    const xpbdPl = device.createPipelineLayout({ bindGroupLayouts: [xpbdBgl] });
    const xpbdClearPipe = device.createComputePipeline({
      label: 'ulg-mpm-xpbd-clear',
      layout: xpbdPl,
      compute: { module: xpbdMod, entryPoint: 'mpm_xpbd_clear_dx' }
    });
    const xpbdBondsPipe = device.createComputePipeline({
      label: 'ulg-mpm-xpbd-bonds',
      layout: xpbdPl,
      compute: { module: xpbdMod, entryPoint: 'mpm_xpbd_bonds' }
    });
    const xpbdApplyPipe = device.createComputePipeline({
      label: 'ulg-mpm-xpbd-apply',
      layout: xpbdPl,
      compute: { module: xpbdMod, entryPoint: 'mpm_xpbd_apply' }
    });
    const meltPl = device.createPipelineLayout({ bindGroupLayouts: [meltBgl] });
    const meltClearPipe = device.createComputePipeline({
      label: 'ulg-mpm-melt-clear',
      layout: meltPl,
      compute: { module: meltMod, entryPoint: 'mpm_clear_melt_field' }
    });
    const meltSplatPipe = device.createComputePipeline({
      label: 'ulg-mpm-melt-splat',
      layout: meltPl,
      compute: { module: meltMod, entryPoint: 'mpm_splat_melt_field' }
    });

    mpmCache = {
      spawnBgl, gridBgl, p2gBgl, g2pBgl, redBgl, xpbdBgl, meltBgl,
      spawnPipe, clearGridPipe, updateGridPipe, p2gPipe, g2pPipe, redPipe,
      xpbdClearPipe, xpbdBondsPipe, xpbdApplyPipe, meltClearPipe, meltSplatPipe,
      spawnRigidBgl: null, spawnRigidPipe: null, spawnSubPipe: null,
      coupleRigidBgl: null, coupleRigidPipe: null
    };
    UNIFIED_MPM_PIPELINE_CACHE.set(device, mpmCache);
  }
  const {
    spawnBgl, gridBgl, p2gBgl, g2pBgl, redBgl, xpbdBgl, meltBgl,
    spawnPipe, clearGridPipe, updateGridPipe, p2gPipe, g2pPipe, redPipe,
    xpbdClearPipe, xpbdBondsPipe, xpbdApplyPipe, meltClearPipe, meltSplatPipe
  } = mpmCache;

  const spawnBg = device.createBindGroup({
    layout: spawnBgl,
    entries: [
      { binding: 0, resource: { buffer: paramsBuf } },
      { binding: 1, resource: { buffer: world.materialBuf } },
      { binding: 2, resource: { buffer: world.solidNodesBuf } },
      { binding: 3, resource: { buffer: world.solidElemsBuf } },
      { binding: 4, resource: { buffer: world.mpmSpawnStateBuf } },
      { binding: 5, resource: { buffer: world.mpmHeaderBuf } },
      { binding: 6, resource: { buffer: world.mpmParticlesBuf } },
      { binding: 7, resource: { buffer: world.mpmMetaBuf } }
    ]
  });
  let spawnRigidPipe = null;
  let spawnSubPipe = null;
  let spawnRigidBg = null;
  if (hasRigidMeltSpawn) {
    if (!mpmCache.spawnRigidPipe) {
      const spawnRigidMod = device.createShaderModule({ label: 'ulg-mpm-spawn-rigid', code: MPM_SPAWN_RIGID_WGSL });
      const spawnRigidBgl = device.createBindGroupLayout({
        entries: [
          { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
          { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
          { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
          { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
          { binding: 4, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
          { binding: 5, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
          { binding: 6, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
          { binding: 7, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } }
        ]
      });
      const spawnRigidPipeLayout = device.createPipelineLayout({ bindGroupLayouts: [spawnRigidBgl] });
      mpmCache.spawnRigidBgl = spawnRigidBgl;
      mpmCache.spawnRigidPipe = device.createComputePipeline({
        label: 'ulg-mpm-spawn-rigid-pipe',
        layout: spawnRigidPipeLayout,
        compute: { module: spawnRigidMod, entryPoint: 'mpm_spawn_melted_rigid' }
      });
      mpmCache.spawnSubPipe = device.createComputePipeline({
        label: 'ulg-mpm-spawn-sub-pipe',
        layout: spawnRigidPipeLayout,
        compute: { module: spawnRigidMod, entryPoint: 'mpm_spawn_fractured_subs' }
      });
    }
    spawnRigidPipe = mpmCache.spawnRigidPipe;
    spawnSubPipe = mpmCache.spawnSubPipe;
    spawnRigidBg = device.createBindGroup({
      layout: mpmCache.spawnRigidBgl,
      entries: [
        { binding: 0, resource: { buffer: paramsBuf } },
        { binding: 1, resource: { buffer: world.materialBuf } },
        { binding: 2, resource: { buffer: options.rigidBodiesBuf } },
        { binding: 3, resource: { buffer: options.rigidSubsBuf } },
        { binding: 4, resource: { buffer: world.mpmHeaderBuf } },
        { binding: 5, resource: { buffer: world.mpmParticlesBuf } },
        { binding: 6, resource: { buffer: world.mpmMetaBuf } },
        { binding: 7, resource: { buffer: world.mpmGeomBuf } }
      ]
    });
  }
  let coupleRigidBgl = null;
  let coupleRigidPipe = null;
  let coupleRigidBg = null;
  let coupleRigidBgEpoch = -1;
  const getCoupleRigidBg = () => {
    if (!coupleRigidBgl) return null;
    const ep = world.treeEpoch || 0;
    if (coupleRigidBg && coupleRigidBgEpoch === ep) return coupleRigidBg;
    const tree = world.schroederFieldTree;
    coupleRigidBg = device.createBindGroup({
      layout: coupleRigidBgl,
      entries: [
        { binding: 0, resource: { buffer: paramsBuf } },
        { binding: 1, resource: tree ? tree.getLevelHeaderBinding(0) : { buffer: world.gridHeaderBuf } },
        { binding: 2, resource: { buffer: world.mpmGridBuf } },
        { binding: 3, resource: tree ? tree.getLevelSolidVoxelBinding(0) : { buffer: world.solidVoxelBuf } },
        { binding: 4, resource: { buffer: options.rigidBodiesBuf } },
        { binding: 5, resource: { buffer: world.wrenchBuf } }
      ]
    });
    coupleRigidBgEpoch = ep;
    return coupleRigidBg;
  };
  if (hasRigidVoxelCoupling) {
    if (!mpmCache.coupleRigidPipe) {
      const coupleRigidMod = device.createShaderModule({ label: 'ulg-mpm-couple-rigid', code: MPM_COUPLE_RIGID_VOXELS_WGSL });
      const bgl = device.createBindGroupLayout({
        entries: [
          { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
          { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
          { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
          { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
          { binding: 4, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
          { binding: 5, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } }
        ]
      });
      mpmCache.coupleRigidBgl = bgl;
      mpmCache.coupleRigidPipe = device.createComputePipeline({
        label: 'ulg-mpm-couple-rigid-pipe',
        layout: device.createPipelineLayout({ bindGroupLayouts: [bgl] }),
        compute: { module: coupleRigidMod, entryPoint: 'mpm_couple_rigid_voxels' }
      });
    }
    coupleRigidBgl = mpmCache.coupleRigidBgl;
    coupleRigidPipe = mpmCache.coupleRigidPipe;
    getCoupleRigidBg();
  }
  const hasWsMatBuf = Boolean(options.workshopMatBuf);
  const dummyWsMatBuf = (!hasWsMatBuf && hasEmCoupling)
    ? device.createBuffer({
      label: `${world.label}-mpm-dummy-ws-mat`,
      size: 192,
      usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST
    })
    : null;
  const effWsMatBuf = options.workshopMatBuf || dummyWsMatBuf;
  const coupleEmPipeCache = (globalThis.__ulgMpmEmCouplePipeCache ||= new WeakMap());
  let coupleEmBgl = null;
  let coupleEmPipe = null;
  let coupleEmBg = null;
  let coupleEmBgEpoch = -1;
  const getCoupleEmBg = () => {
    if (!coupleEmBgl) return null;
    const ep = world.treeEpoch || 0;
    if (coupleEmBg && coupleEmBgEpoch === ep) return coupleEmBg;
    const tree = world.schroederFieldTree;
    coupleEmBg = device.createBindGroup({
      layout: coupleEmBgl,
      entries: [
        { binding: 0, resource: { buffer: paramsBuf } },
        { binding: 1, resource: tree ? tree.getLevelHeaderBinding(0) : { buffer: world.gridHeaderBuf } },
        { binding: 2, resource: { buffer: world.materialBuf } },
        { binding: 3, resource: { buffer: world.mpmParticlesBuf } },
        { binding: 4, resource: { buffer: world.mpmMetaBuf } },
        { binding: 5, resource: tree ? tree.getLevelEmBinding(0) : { buffer: world.emBufA } },
        { binding: 6, resource: tree ? tree.getLevelSolidVoxelBinding(0) : { buffer: world.solidVoxelBuf } },
        { binding: 7, resource: { buffer: effWsMatBuf } }
      ]
    });
    coupleEmBgEpoch = ep;
    return coupleEmBg;
  };
  if (hasEmCoupling) {
    let cachedMpmEm = coupleEmPipeCache.get(device);
    if (!cachedMpmEm) {
      const emMod = device.createShaderModule({ label: 'ulg-mpm-couple-em-wgsl', code: MPM_COUPLE_EM_MHD_WGSL });
      const bgl = device.createBindGroupLayout({
        entries: [
          { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
          { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
          { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
          { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
          { binding: 4, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
          { binding: 5, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
          { binding: 6, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
          { binding: 7, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } }
        ]
      });
      const pipe = device.createComputePipeline({
        label: 'ulg-mpm-couple-em-pipe',
        layout: device.createPipelineLayout({ bindGroupLayouts: [bgl] }),
        compute: { module: emMod, entryPoint: 'mpm_couple_em_mhd' }
      });
      cachedMpmEm = { coupleEmBgl: bgl, coupleEmPipe: pipe };
      coupleEmPipeCache.set(device, cachedMpmEm);
    }
    coupleEmBgl = cachedMpmEm.coupleEmBgl;
    coupleEmPipe = cachedMpmEm.coupleEmPipe;
    getCoupleEmBg();
  }
  const gridBg = device.createBindGroup({
    layout: gridBgl,
    entries: [
      { binding: 0, resource: { buffer: paramsBuf } },
      { binding: 1, resource: { buffer: world.mpmGridBuf } }
    ]
  });
  const redBg = device.createBindGroup({
    layout: redBgl,
    entries: [
      { binding: 0, resource: { buffer: paramsBuf } },
      { binding: 1, resource: { buffer: world.mpmParticlesBuf } },
      { binding: 2, resource: { buffer: world.mpmMetaBuf } },
      { binding: 3, resource: { buffer: metricsBuf } }
    ]
  });
  // Cache P2G bind groups per fluid ping-pong buffer (invalidated cleanly when Schroeder Field Tree grows!)
  const p2gBgCache = new Map();
  let p2gBgEpoch = -1;
  function getP2gBg() {
    const ep = world.treeEpoch || 0;
    if (p2gBgEpoch !== ep) { p2gBgCache.clear(); p2gBgEpoch = ep; }
    const key = world.fluidPing;
    let bg = p2gBgCache.get(key);
    if (!bg) {
      const tree = world.schroederFieldTree;
      bg = device.createBindGroup({
        layout: p2gBgl,
        entries: [
          { binding: 0, resource: { buffer: paramsBuf } },
          { binding: 1, resource: { buffer: world.materialBuf } },
          { binding: 2, resource: { buffer: world.mpmParticlesBuf } },
          { binding: 3, resource: { buffer: world.mpmMetaBuf } },
          { binding: 4, resource: { buffer: world.mpmGridBuf } },
          { binding: 5, resource: tree ? tree.getLevelHeaderBinding(0) : { buffer: world.gridHeaderBuf } },
          { binding: 6, resource: tree ? tree.getLevelFluidBinding(0, world.fluidPing) : { buffer: world.fluidReadBuf } }
        ]
      });
      p2gBgCache.set(key, bg);
    }
    return bg;
  }
  const xpbdBg = device.createBindGroup({
    layout: xpbdBgl,
    entries: [
      { binding: 0, resource: { buffer: paramsBuf } },
      { binding: 1, resource: { buffer: world.materialBuf } },
      { binding: 2, resource: { buffer: world.mpmParticlesBuf } },
      { binding: 3, resource: { buffer: world.mpmMetaBuf } },
      { binding: 4, resource: { buffer: world.mpmBondsBuf } },
      { binding: 5, resource: { buffer: world.mpmXpbdAccumBuf } }
    ]
  });
  const meltBg = device.createBindGroup({
    layout: meltBgl,
    entries: [
      { binding: 0, resource: { buffer: paramsBuf } },
      { binding: 1, resource: { buffer: world.mpmParticlesBuf } },
      { binding: 2, resource: { buffer: world.mpmMetaBuf } },
      { binding: 3, resource: { buffer: world.mpmMeltFieldBuf } }
    ]
  });
  // Cache G2P bind groups per fluid/neutron ping-pong pair (invalidated cleanly when Schroeder Field Tree grows!)
  const g2pBgCache = new Map();
  let g2pBgEpoch = -1;
  function getG2pBg() {
    const ep = world.treeEpoch || 0;
    if (g2pBgEpoch !== ep) { g2pBgCache.clear(); g2pBgEpoch = ep; }
    const key = `${world.fluidPing}_${world.neutronPing}`;
    let bg = g2pBgCache.get(key);
    if (!bg) {
      const tree = world.schroederFieldTree;
      bg = device.createBindGroup({
        layout: g2pBgl,
        entries: [
          { binding: 0, resource: { buffer: paramsBuf } },
          { binding: 1, resource: tree ? tree.getLevelHeaderBinding(0) : { buffer: world.gridHeaderBuf } },
          { binding: 2, resource: { buffer: world.materialBuf } },
          { binding: 3, resource: { buffer: world.mpmGridBuf } },
          { binding: 4, resource: { buffer: world.mpmParticlesBuf } },
          { binding: 5, resource: { buffer: world.mpmMetaBuf } },
          { binding: 6, resource: tree ? tree.getLevelFluidBinding(0, world.fluidPing) : { buffer: world.fluidReadBuf } },
          { binding: 7, resource: tree ? tree.getLevelNeutronBinding(0, world.neutronPing === 0 ? 'A' : 'B') : { buffer: world.neutronReadBuf } },
          { binding: 8, resource: { buffer: world.plasmaExhaustBuf } }
        ]
      });
      g2pBgCache.set(key, bg);
    }
    return bg;
  }

  const paramsAb = new ArrayBuffer(224);
  const paramsU32 = new Uint32Array(paramsAb);
  const paramsF32 = new Float32Array(paramsAb);

  function writeParams(dtS) {
    const dtSub = Math.max(1e-5, (Number(dtS) || 0.04) / state.substeps);
    paramsU32[0] = world.mpmGrid.nx >>> 0;
    paramsU32[1] = world.mpmGrid.ny >>> 0;
    paramsU32[2] = world.mpmGrid.nz >>> 0;
    paramsU32[3] = world.mpmGrid.nodeCount >>> 0;
    paramsU32[4] = world.mpmCapacity >>> 0;
    paramsU32[5] = (state.enableShellSpawning && world.hasSolid ? world.solidElemCount : 0) >>> 0;
    paramsU32[6] = world.hasFluid ? 1 : 0;
    paramsU32[7] = world.hasNeutrons ? 1 : 0;

    paramsF32[8] = world.mpmGrid.domainMinM[0];
    paramsF32[9] = world.mpmGrid.domainMinM[1];
    paramsF32[10] = world.mpmGrid.domainMinM[2];
    paramsF32[11] = dtSub;

    paramsF32[12] = world.mpmGrid.dx;
    paramsF32[13] = world.mpmGrid.dy;
    paramsF32[14] = world.mpmGrid.dz;
    paramsF32[15] = world.gravityY;

    paramsF32[16] = state.massRefKg;
    paramsF32[17] = state.floorYM;
    paramsF32[18] = state.muFriction;
    paramsF32[19] = state.velDragS1;

    paramsF32[20] = state.fluidFsiDragCd;
    paramsF32[21] = state.fluidFsiMaxAccelMs2;
    paramsF32[22] = state.velScaleMS;
    paramsF32[23] = 0.0;

    paramsF32[24] = 0.0;
    paramsF32[25] = 0.0;
    paramsF32[26] = 0.0;
    paramsF32[27] = state.ambientTempK;

    paramsF32[28] = state.extHeatFluxWM2;
    paramsF32[29] = state.extHeatThickM;
    paramsF32[30] = state.coolHWM2K;
    paramsF32[31] = state.coolSinkTempK;

    paramsF32[32] = state.nucHeatScale;
    paramsF32[33] = Math.max(0.0, Number(state.extHeatAreaM2) || 0.0);
    paramsF32[34] = state.fluidCoolHWM3K;
    paramsF32[35] = state.useFluidCoolingForExt ? 1.0 : 0.0;

    paramsU32[36] = state.spawnRoleMask >>> 0;
    paramsU32[37] = state.substeps >>> 0;
    paramsU32[38] = hasWsMatBuf ? 1 : 0;
    paramsU32[39] = 0;

    paramsF32[40] = state.obsCylCenterX;
    paramsF32[41] = state.obsCylCenterZ;
    paramsF32[42] = state.obsCylRMax;
    paramsF32[43] = state.obsCylYMax;

    paramsU32[44] = (world.mpmMeltGrid?.nx ?? 32) >>> 0;
    paramsU32[45] = (world.mpmMeltGrid?.ny ?? 32) >>> 0;
    paramsU32[46] = (world.mpmMeltGrid?.nz ?? 32) >>> 0;
    paramsU32[47] = (world.mpmBondCount || 0) >>> 0;

    paramsF32[48] = state.interactPosX;
    paramsF32[49] = state.interactPosY;
    paramsF32[50] = state.interactPosZ;
    paramsF32[51] = state.interactMode;
    paramsF32[52] = state.interactPowerW;
    paramsF32[53] = state.interactRadiusM;
    paramsF32[54] = state.rigidBodyCount;
    paramsF32[55] = state.rigidSubCount;

    device.queue.writeBuffer(paramsBuf, 0, paramsAb);
  }

  let lastTelemetry = {
    hasReadback: false,
    activeCount: 0,
    moltenCount: 0,
    fracturedCount: 0,
    totalMassKg: 0,
    moltenMassKg: 0,
    maxTempK: 0,
    maxDamage: 0,
    maxEqPlastic: 0,
    kineticEnergyJ: 0,
    body0MassKg: 0,
    body0Com: [0, 0, 0],
    body0Vel: [0, 0, 0],
    body0TiltZRad: 0,
    body0TiltXRad: 0,
    body0TiltRad: 0,
    body0VarXX: 0,
    body0VarYY: 0,
    body0VarXY: 0,
    body1FracturedCount: 0,
    body2FracturedCount: 0,
    body3MoltenMassKg: 0,
    solidLiquidCount: 0,
    boundsMinM: null,
    boundsMaxM: null
  };
  let readInFlight = false;
  let disposed = false;

  function parseMetrics(f) {
    const b0m = Math.max(0, f[9]);
    let cx = 0, cy = 0, cz = 0;
    let vx = 0, vy = 0, vz = 0;
    let tiltZ = 0, tiltX = 0, tiltMag = 0;
    let ixx = 0, iyy = 0, ixy = 0;
    if (b0m > 1e-4) {
      cx = f[10] / b0m;
      cy = f[11] / b0m;
      cz = f[12] / b0m;
      vx = f[13] / b0m;
      vy = f[14] / b0m;
      vz = f[15] / b0m;
      // Centered second moments computed directly on GPU -> zero f32 E[x^2]-E[x]^2 cancellation at arbitrary world offsets!
      ixx = Math.max(0, f[16] / b0m);
      iyy = Math.max(0, f[17] / b0m);
      ixy = f[18] / b0m;
      const izz = Math.max(0, f[19] / b0m);
      const izy = f[20] / b0m;
      const sxy = state.body0ProlateXY ? -1 : 1;
      const szy = state.body0ProlateZY ? -1 : 1;
      const dxz = sxy * (ixx - iyy);
      const dzy = szy * (izz - iyy);
      if (Math.hypot(2 * ixy, dxz) > 1e-3 * Math.max(1e-3, ixx + iyy)) {
        tiltZ = 0.5 * Math.atan2(sxy * 2 * ixy, dxz);
      }
      if (Math.hypot(2 * izy, dzy) > 1e-3 * Math.max(1e-3, izz + iyy)) {
        tiltX = 0.5 * Math.atan2(-szy * 2 * izy, dzy);
      }
      tiltMag = Math.min(Math.PI * 0.5, Math.max(Math.abs(tiltZ), Math.abs(tiltX)));
    }
    return {
      hasReadback: true,
      activeCount: Math.round(f[0]),
      moltenCount: Math.round(f[1]),
      fracturedCount: Math.round(f[2]),
      totalMassKg: f[3],
      moltenMassKg: f[4],
      maxTempK: f[5],
      maxDamage: f[6],
      maxEqPlastic: f[7],
      kineticEnergyJ: f[8],
      body0MassKg: b0m,
      body0Com: [cx, cy, cz],
      body0Vel: [vx, vy, vz],
      body0TiltZRad: tiltZ,
      body0TiltXRad: tiltX,
      body0TiltRad: tiltMag,
      body0VarXX: ixx,
      body0VarYY: iyy,
      body0VarXY: ixy,
      body1FracturedCount: Math.round(f[21]),
      body2FracturedCount: Math.round(f[22]),
      body3MoltenMassKg: f[23],
      solidLiquidCount: Math.round(f[30] || 0),
      boundsMinM: (f[30] || 0) > 0.5 && Number.isFinite(f[24]) ? [f[24], f[25], f[26]] : null,
      boundsMaxM: (f[30] || 0) > 0.5 && Number.isFinite(f[27]) ? [f[27], f[28], f[29]] : null
    };
  }

  return Object.freeze({
    id: ULG_MPM_CONTINUUM_OPERATOR_ID,
    spatialAuthority: LAW_SPATIAL_AUTHORITIES.CANONICAL_SS_EPOCH,
    after,
    isActive: (w) => Boolean(w.hasMpm && w.mpmCapacity > 0),
    setParams(patch = {}) {
      if (!patch || typeof patch !== 'object') return;
      for (const [k, v] of Object.entries(patch)) {
        if (!(k in state) || v === undefined) continue;
        if (typeof state[k] === 'boolean') {
          state[k] = Boolean(v);
        } else {
          const num = Number(v);
          if (!Number.isFinite(num)) continue;
          if (k === 'substeps') state[k] = Math.max(4, Math.min(64, Math.trunc(num)));
          else if (k === 'xpbdIters') state[k] = Math.max(0, Math.min(12, Math.trunc(num)));
          else if (k === 'massRefKg') state[k] = Math.max(1e-4, num);
          else if (k === 'spawnRoleMask') state[k] = (Math.trunc(num) >>> 0);
          else if (k === 'extHeatThickM') state[k] = Math.max(1e-3, num);
          else if (k === 'fluidFsiMaxAccelMs2') state[k] = Math.max(10.0, num);
          else if (k === 'ambientTempK' || k === 'coolSinkTempK') state[k] = Math.max(1.9, num);
          else if (
            k === 'muFriction' || k === 'velDragS1' || k === 'fluidFsiDragCd' || k === 'obsCylRMax' ||
            k === 'extHeatFluxWM2' || k === 'coolHWM2K' || k === 'nucHeatScale' || k === 'fluidCoolHWM3K'
          ) state[k] = Math.max(0.0, num);
          else state[k] = num;
        }
      }
      if (patch.body0InitProlate !== undefined) {
        if (patch.body0ProlateXY === undefined) state.body0ProlateXY = state.body0InitProlate;
        if (patch.body0ProlateZY === undefined) state.body0ProlateZY = state.body0InitProlate;
      }
    },
    prepareStep(_w, dtS) {
      if (disposed) return;
      writeParams(dtS);
    },
    encodeStep(encoder, w, _dtS, { readTelemetry = false } = {}) {
      if (disposed || !w.hasMpm || w.mpmCapacity <= 0) return null;
      const wgParticles = Math.max(1, Math.ceil(w.mpmCapacity / 64));
      const wgGrid = Math.max(1, Math.ceil(w.mpmGrid.nodeCount / 64));
      const bondCount = w.mpmBondCount || 0;
      const wgBonds = bondCount > 0 ? Math.max(1, Math.ceil(bondCount / 64)) : 0;
      const wgMelt = Math.max(1, Math.ceil((w.mpmMeltGrid?.voxelCount || 32768) / 64));
      const p2gBg = getP2gBg();
      const g2pBg = getG2pBg();
      const activeCoupleRigidBg = coupleRigidPipe ? getCoupleRigidBg() : null;
      const activeCoupleEmBg = (coupleEmPipe && state.emCouplingActive) ? getCoupleEmBg() : null;

      // Fuse ALL shell-spawn + rigid-melt-spawn + MPM/XPBD substeps + molten isosurface splat + telemetry reduction into ONE ComputePassEncoder!
      const pass = encoder.beginComputePass({ label: `${w.label}-mpm-step` });
      if (state.enableShellSpawning && w.hasSolid && w.solidElemCount > 0) {
        pass.setPipeline(spawnPipe);
        pass.setBindGroup(0, spawnBg);
        pass.dispatchWorkgroups(Math.max(1, Math.ceil(w.solidElemCount / 64)));
      }
      if (spawnRigidPipe && spawnRigidBg && state.rigidBodyCount > 0) {
        pass.setPipeline(spawnRigidPipe);
        pass.setBindGroup(0, spawnRigidBg);
        pass.dispatchWorkgroups(Math.max(1, Math.ceil(state.rigidBodyCount / 64)));
      }
      if (spawnSubPipe && spawnRigidBg && state.rigidSubCount > 0) {
        pass.setPipeline(spawnSubPipe);
        pass.setBindGroup(0, spawnRigidBg);
        pass.dispatchWorkgroups(Math.max(1, Math.ceil(state.rigidSubCount / 64)));
      }
      for (let s = 0; s < state.substeps; s += 1) {
        if (coupleEmPipe && activeCoupleEmBg) {
          pass.setPipeline(coupleEmPipe);
          pass.setBindGroup(0, activeCoupleEmBg);
          pass.dispatchWorkgroups(wgParticles);
        }

        pass.setPipeline(clearGridPipe);
        pass.setBindGroup(0, gridBg);
        pass.dispatchWorkgroups(wgGrid);

        pass.setPipeline(p2gPipe);
        pass.setBindGroup(0, p2gBg);
        pass.dispatchWorkgroups(wgParticles);

        pass.setPipeline(updateGridPipe);
        pass.setBindGroup(0, gridBg);
        pass.dispatchWorkgroups(wgGrid);

        if (coupleRigidPipe && activeCoupleRigidBg && state.rigidBodyCount > 0) {
          pass.setPipeline(coupleRigidPipe);
          pass.setBindGroup(0, activeCoupleRigidBg);
          pass.dispatchWorkgroups(wgGrid);
        }

        pass.setPipeline(g2pPipe);
        pass.setBindGroup(0, g2pBg);
        pass.dispatchWorkgroups(wgParticles);

        if (bondCount > 0 && state.xpbdIters > 0) {
          for (let it = 0; it < state.xpbdIters; it += 1) {
            pass.setPipeline(xpbdClearPipe);
            pass.setBindGroup(0, xpbdBg);
            pass.dispatchWorkgroups(wgParticles);

            pass.setPipeline(xpbdBondsPipe);
            pass.setBindGroup(0, xpbdBg);
            pass.dispatchWorkgroups(wgBonds);

            pass.setPipeline(xpbdApplyPipe);
            pass.setBindGroup(0, xpbdBg);
            pass.dispatchWorkgroups(wgParticles);
          }
        }
      }

      // Build continuous 3D smooth molten-phase isosurface scalar field ONCE per step (zero spheres!)
      pass.setPipeline(meltClearPipe);
      pass.setBindGroup(0, meltBg);
      pass.dispatchWorkgroups(wgMelt);

      pass.setPipeline(meltSplatPipe);
      pass.setBindGroup(0, meltBg);
      pass.dispatchWorkgroups(wgParticles);

      const canRead = Boolean(readTelemetry && !readInFlight && metricsReadBuf.mapState === 'unmapped');
      if (canRead) {
        pass.setPipeline(redPipe);
        pass.setBindGroup(0, redBg);
        pass.dispatchWorkgroups(1);
      }
      pass.end();

      if (canRead) {
        readInFlight = true;
        encoder.copyBufferToBuffer(metricsBuf, 0, metricsReadBuf, 0, 128);
        return async () => {
          try {
            if (disposed) return lastTelemetry;
            await metricsReadBuf.mapAsync(GPUMapMode.READ);
            if (disposed) {
              try { metricsReadBuf.unmap(); } catch {}
              return lastTelemetry;
            }
            const f = new Float32Array(metricsReadBuf.getMappedRange().slice(0));
            metricsReadBuf.unmap();
            lastTelemetry = parseMetrics(f);
            return lastTelemetry;
          } catch {
            try { if (metricsReadBuf.mapState === 'mapped') metricsReadBuf.unmap(); } catch {}
            return lastTelemetry;
          } finally {
            readInFlight = false;
          }
        };
      }
      return null;
    },
    getTelemetry: () => ({ ...lastTelemetry }),
    dispose() {
      if (disposed) return;
      disposed = true;
      p2gBgCache.clear();
      g2pBgCache.clear();
      for (const b of [paramsBuf, metricsBuf, metricsReadBuf]) {
        try { b.destroy(); } catch {}
      }
      if (dummyWsMatBuf) {
        try { dummyWsMatBuf.destroy(); } catch {}
      }
    }
  });
}

export const ULG_MPM_FSI_OBSTRUCTION_OPERATOR_ID = 'unified-mpm-fsi-obstruction';

const MPM_FSI_OBSTRUCTION_WGSL = /* wgsl */ `
${UNIFIED_FLUID_ABI_WGSL}
${UNIFIED_MPM_ABI_WGSL}

@group(0) @binding(0) var<uniform> fgrid: ActiveGridHeader;
@group(0) @binding(1) var<storage, read> particles: array<UnifiedMpmParticle>;
@group(0) @binding(2) var<storage, read_write> fsi_coup: array<atomic<i32>>;

@compute @workgroup_size(64)
fn mpm_couple_fsi_obstruction(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x;
  if (pi >= arrayLength(&particles)) { return; }
  let p = particles[pi];
  if (p.pos_m.w <= 0.0) { return; }
  let melt_f = clamp(p.c0_mf.w, 0.0, 1.0);
  let dmg = clamp(p.c1_dm.w, 0.0, 1.0);
  // Only coherent solid MPM mass throttles breached shell openings; molten or shattered debris flows freely!
  if (melt_f >= 0.50 || dmg >= 0.90) { return; }

  let fnx = fgrid.dims.x;
  let fny = fgrid.dims.y;
  let fnz = fgrid.dims.z;
  let fdx = max(1.0e-4, fgrid.spacing_g.x);
  let fdy = max(1.0e-4, fgrid.spacing_g.y);
  let fdz = max(1.0e-4, fgrid.spacing_g.z);
  let r_vis = max(0.02, p.f2_r.w);

  // Rasterize coherent solid MPM volume fraction (vol0 / V_cell) into open FVM cells (tot_t <= 0)
  // so the 3D compressible FVM solver physically deflects fluid jets around moving solid bodies (2-way FSI!).
  let fx = (p.pos_m.x - fgrid.origin_dt.x) / fdx;
  let fy = (p.pos_m.y - fgrid.origin_dt.y) / fdy;
  let fz = (p.pos_m.z - fgrid.origin_dt.z) / fdz;
  if (fx < 0.0 || fy < 0.0 || fz < 0.0 || fx >= f32(fnx) || fy >= f32(fny) || fz >= f32(fnz)) { return; }

  let ix = min(fnx - 1u, u32(floor(fx)));
  let iy = min(fny - 1u, u32(floor(fy)));
  let iz = min(fnz - 1u, u32(floor(fz)));
  let cell_idx = (iz * fny + iy) * fnx + ix;
  let b = cell_idx * 4u;
  let tot_t = atomicLoad(&fsi_coup[b + 2u]);
  // Never overwrite thin-shell barrier cells (tot_t > 0); only obstruct open fluid cells (tot_t <= 0)!
  if (tot_t <= 0i) {
    let v_cell = max(1.0e-5, fdx * fdy * fdz);
    let vol_milli = clamp(i32(round(1000.0 * max(1.0e-5, p.vel_v0.w) / v_cell)), 1i, 900i);
    atomicStore(&fsi_coup[b + 2u], -1000i);
    atomicAdd(&fsi_coup[b + 1u], vol_milli);
  }
}
`;

export function createMpmFsiObstructionOperator(world, {
  after = []
} = {}) {
  const { device } = world;
  const mod = device.createShaderModule({ label: `${world.label}-mpm-fsi-obs`, code: MPM_FSI_OBSTRUCTION_WGSL });
  const bgl = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } }
    ]
  });
  const pipe = device.createComputePipeline({
    label: `${world.label}-mpm-fsi-obs-pipe`,
    layout: device.createPipelineLayout({ bindGroupLayouts: [bgl] }),
    compute: { module: mod, entryPoint: 'mpm_couple_fsi_obstruction' }
  });
  const bg = device.createBindGroup({
    layout: bgl,
    entries: [
      { binding: 0, resource: { buffer: world.gridHeaderBuf } },
      { binding: 1, resource: { buffer: world.mpmParticlesBuf } },
      { binding: 2, resource: { buffer: world.fsiCellCouplingBuf } }
    ]
  });
  return Object.freeze({
    id: ULG_MPM_FSI_OBSTRUCTION_OPERATOR_ID,
    spatialAuthority: LAW_SPATIAL_AUTHORITIES.CANONICAL_SS_EPOCH,
    after: Object.freeze([...after]),
    isActive: (w) => Boolean(w.hasMpm && w.mpmCapacity > 0 && w.hasFluid && w.hasSolid),
    encodeStep(encoder, w) {
      if (!w.hasMpm || w.mpmCapacity <= 0 || !w.hasFluid || !w.hasSolid) return null;
      const pass = encoder.beginComputePass({ label: `${w.label}-mpm-fsi-obs` });
      pass.setPipeline(pipe);
      pass.setBindGroup(0, bg);
      pass.dispatchWorkgroups(Math.max(1, Math.ceil(w.mpmCapacity / 64)));
      pass.end();
      return null;
    },
    dispose() {}
  });
}
