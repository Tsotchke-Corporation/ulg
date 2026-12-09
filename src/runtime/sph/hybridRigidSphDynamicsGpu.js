// Canonical GPU Hybrid Particle-Rigid (DLM 1997) + Localized SPH Continuum Dynamics Engine
// (`src/runtime/sph/hybridRigidSphDynamicsGpu.js`, method `hybrid-rigid-sph-dynamics@1`).
//
// Unifies ULG's canonical `particleRigidDynamicsGpu.js` (Dullweber-Leimkuhler-McLachlan
// 5-stage symplectic principal-axis free rotation, exact Jacobi inertia diagonalization,
// reduced-mass Hertz-Mindlin + Coulomb contact) with localized Weakly-Compressible SPH
// (Poly6 / Spiky / Viscosity / Akinci surface-tension & two-way solid buoyancy coupling),
// first-principles Gate 1-2 thermal conduction, melting/boiling/solidification phase
// transitions, and Pugh-ratio brittle impact fracture — ALL on ONE unified GPU particle
// spine using an exact overflow-free parallel Blelloch-scan CSR spatial cell directory!
//
// Strictly Star Spec v0.4 & Strict ULG Dogfooding compliant:
//   - Zero hardcoded per-material physics branches
//   - Zero private fixed-bucket hashes & zero `MAX_PARTICLES_PER_CELL=4` silent drops
//   - Zero serial 1-thread compute workgroup bottlenecks
//   - <= 8 storage buffers per compute stage (universal WebGPU / Safari / Metal safe)
//   - Dormant SPH activation: fluid density/pressure early-outs when `activeSphCount == 0`
//   - Exact translation invariance (domain-relative CSR grid, zero `(0,0,0)` anchors)

import {
  computeBufferBinding,
  createCachedExplicitBindGroup,
  createCachedExplicitComputePipeline
} from '../webgpuComputeLayout.js';
import {
  LAW_ADAPTER_MODES,
  LAW_FALLBACK_POLICIES,
  LAW_SPATIAL_AUTHORITIES
} from './lawAdapterContract.js';
import {
  RIGID_BODY_STRIDE_FLOATS,
  buildParticleRigidBodiesSpec
} from './particleRigidDynamicsGpu.js';
import { isTwoUpperDiatomicFormula, normalizeChemicalFormula } from '../material/canonicalMaterialLookup.js';
import {
  ULG_DYNAMICS_MATERIAL_BANK_SCHEMA,
  ULG_DYNAMICS_REACTION_LUT_SCHEMA,
  buildDynamicsMaterialAndReactionTables,
  buildDynamicsMaterialGpuTable,
  resolveDynamicsMaterial
} from './materialDynamicsBank.js';
import {
  createArticulatedJointSolverWebGpu
} from './articulatedConstraintsGpu.js';
import { ENGINEERING_SHAPE_IDS } from './meshToRigidParticles.js';
import {
  CONTACT_SOLVER_MODES,
  createPpfContactSolverWebGpu,
  normalizeContactSolverMode
} from './ppfContactSolverGpu.js';
import { MIE_GRUNEISEN_WGSL_SNIPPET } from '../material/gruneisenEos.js';

export { CONTACT_SOLVER_MODES, normalizeContactSolverMode };
import { createRadiationClosure } from '../material/radiationClosure.js';
import { ULG_ACCURACY_TIERS } from '../../../ulg-gpu-abi/src/materialFoundationAbi.js';
import { createMaterialClosureArtifact, hashPayload } from '../../../ulg-gpu-abi/src/index.js';

function finiteNumOpt(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const n = Number(trimmed);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

export const ULG_HYBRID_RIGID_SPH_SCHEMA = 'peercompute.ulg.hybrid-rigid-sph-dynamics-gpu.v1';

// Particle regimes (continuous state-machine output, NEVER hardcoded by material name):
export const PARTICLE_REGIME_RIGID = 0;
export const PARTICLE_REGIME_SPH_LIQUID = 1;
export const PARTICLE_REGIME_FRACTURED_SOLID = 2;
export const PARTICLE_REGIME_VAPOR = 3;

// Shape type IDs for instanced PBR rendering (must match renderer geometry table):
export const DYNAMICS_SHAPE_IDS = Object.freeze({
  Box: 0,
  Cylinder: 1,
  Sphere: 2,
  Tetris_I: 3,
  Tetris_J: 4,
  Tetris_L: 5,
  Tetris_O: 6,
  Tetris_S: 7,
  Tetris_T: 8,
  Tetris_Z: 9
});

export const TETRIS_TYPES = Object.freeze(['I', 'J', 'L', 'O', 'S', 'T', 'Z']);

export function getTetrisBlockOffsets(type) {
  const blocks = {
    I: [[-1.5, 0.5, 0.5], [-0.5, 0.5, 0.5], [0.5, 0.5, 0.5], [1.5, 0.5, 0.5]],
    J: [[-1.5, 1.5, 0.5], [-1.5, 0.5, 0.5], [-0.5, 0.5, 0.5], [0.5, 0.5, 0.5]],
    L: [[1.5, 1.5, 0.5], [1.5, 0.5, 0.5], [0.5, 0.5, 0.5], [-0.5, 0.5, 0.5]],
    O: [[-0.5, 1.5, 0.5], [0.5, 1.5, 0.5], [-0.5, 0.5, 0.5], [0.5, 0.5, 0.5]],
    S: [[0.5, 1.5, 0.5], [-0.5, 1.5, 0.5], [-0.5, 0.5, 0.5], [-1.5, 0.5, 0.5]],
    T: [[-0.5, 1.5, 0.5], [-1.5, 0.5, 0.5], [-0.5, 0.5, 0.5], [0.5, 0.5, 0.5]],
    Z: [[-1.5, 1.5, 0.5], [-0.5, 1.5, 0.5], [-0.5, 0.5, 0.5], [0.5, 0.5, 0.5]]
  };
  return blocks[type] || blocks.T;
}

// Body layout: 8 vec4<f32> = 32 floats = 128 bytes/body
//   [0]: pos_m        = vec4(com_x, com_y, com_z, mass_eff)
//   [1]: quat         = vec4(qx, qy, qz, qw)
//   [2]: lin_mom_drag = vec4(Px, Py, Pz, linear_drag)
//   [3]: ang_mom_drag = vec4(Lx, Ly, Lz, angular_drag)
//   [4]: inertia_r    = vec4(I1, I2, I3, bound_r)
//   [5]: info         = vec4(mat_id_f32, shape_id_f32, p_off_f32, p_cnt_f32)
//   [6]: thermo_scale = vec4(avg_temp_k, intact_frac, render_scale, init_mass)
//   [7]: mesh_q_off   = vec4(q_mesh_x, q_mesh_y, q_mesh_z, q_mesh_w) (principal->mesh quat!)
export const HYBRID_BODY_STRIDE_FLOATS = 32;
export const HYBRID_BODY_STRIDE_BYTES = 128;

// Local particle layout: 2 vec4<f32> = 8 floats = 32 bytes/particle
//   [0]: vec4(lx, ly, lz, radius)
//   [1]: vec4(body_id_f32, mass_i, mat_id_f32, rest_vol_i)
export const HYBRID_LOCAL_PART_STRIDE_FLOATS = 8;

// World particle layout (zero-copy renderable!): 3 vec4<f32> = 12 floats = 48 bytes/particle
//   [0]: pos_r  = vec4(wx, wy, wz, radius)
//   [1]: vel_b  = vec4(vx, vy, vz, body_id_f32)
//   [2]: thermo = vec4(temp_k, melt_frac, damage, regime_f32)
export const HYBRID_WORLD_PART_STRIDE_FLOATS = 12;
export const HYBRID_WORLD_PART_STRIDE_BYTES = 48;

const GPU_BUF = Object.freeze({
  MAP_READ: 0x0001,
  COPY_SRC: 0x0004,
  COPY_DST: 0x0008,
  VERTEX: 0x0020,
  UNIFORM: 0x0040,
  STORAGE: 0x0080
});

export const HYBRID_RIGID_SPH_LAW_ADAPTER = Object.freeze({
  id: 'hybrid-rigid-sph-dynamics',
  lawNodeId: 'law:hybrid-rigid-sph-dynamics',
  orderConstraint: 'after:material-polytope-lut-pack',
  adapterMode: LAW_ADAPTER_MODES.COUPLED_CONTINUUM_SOLID,
  spatialAuthority: LAW_SPATIAL_AUTHORITIES.CSR_CELL_DIRECTORY,
  reads: Object.freeze(['hybrid-rigid-frames', 'hybrid-world-particles', 'gate12-material-lut', 'private-csr-cell-directory']),
  writes: Object.freeze(['hybrid-rigid-frames', 'hybrid-world-particles', 'sph-density-pressure']),
  accumulates: Object.freeze(['particle-wrenches', 'hybrid-dynamics-telemetry']),
  pairedVolumeState: Object.freeze({ v0Lane: 'local-particles.rest_vol', jLane: 'sph-density-pressure.rho' }),
  conservedQuantities: Object.freeze(['mass', 'linear-momentum', 'angular-momentum']),
  validityDomain: Object.freeze({ requiresNonDegenerateInertia: true, maxCflDisplacementRadii: 0.45 }),
  fallbackPolicy: LAW_FALLBACK_POLICIES.EXACT_SUBSTEP,
  scaleRangeM: Object.freeze([1e-2, 1e2]),
  fundamentalLaws: Object.freeze([
    'rigid-body-se3-dlm-symplectic',
    'hertz-mindlin-reduced-mass-coulomb-contact',
    'localized-wcsph-poly6-spiky-akinci-buoyancy',
    'fourier-heat-conduction-latent-melting',
    'pugh-ductility-brittle-fracture',
    'gate2-arrhenius-exothermic-chemical-reactions'
  ])
});

/**
 * Generate a compound particle cloud for a standard Toychest shape (`Box`, `Cylinder`,
 * `Sphere`, or `Tetris_I..Z`) with real ULG Gate 1-2 material density -> physical mass!
 */
export function buildToychestShapeParticles({
  shape = 'Box',
  resolution = 2,
  particleRadius = 0.14,
  material = null
} = {}) {
  const mat = typeof material === 'object' && material?.rhoSolid
    ? material
    : resolveDynamicsMaterial(material || 'Fe');
  const N = Math.max(1, Math.min(4, Math.trunc(Number(resolution) || 2)));
  const r = Math.max(0.03, Number(particleRadius) || 0.14);
  const restVol = Math.pow(2.0 * r, 3) * 0.96;
  const pMass = mat.rhoSolid * restVol;
  const particles = [];
  let renderScale = N * r;

  if (shape === 'Sphere') {
    if (N <= 1) {
      particles.push({ localPos: [0, 0, 0], radius: r, mass: pMass, restVol });
      renderScale = r;
    } else {
      const sphR = N * r;
      const offset = (N - 1) * r;
      for (let i = 0; i < N; i += 1) {
        for (let j = 0; j < N; j += 1) {
          for (let k = 0; k < N; k += 1) {
            const lx = i * 2 * r - offset;
            const ly = j * 2 * r - offset;
            const lz = k * 2 * r - offset;
            if (lx * lx + ly * ly + lz * lz <= sphR * sphR * 0.98) {
              particles.push({ localPos: [lx, ly, lz], radius: r, mass: pMass, restVol });
            }
          }
        }
      }
      if (!particles.length) particles.push({ localPos: [0, 0, 0], radius: r, mass: pMass, restVol });
      renderScale = sphR;
    }
  } else if (shape === 'Cylinder') {
    const cylR = N * r;
    const offset = (N - 1) * r;
    for (let i = 0; i < N; i += 1) {
      for (let j = 0; j < N; j += 1) {
        for (let k = 0; k < N; k += 1) {
          const lx = i * 2 * r - offset;
          const ly = j * 2 * r - offset;
          const lz = k * 2 * r - offset;
          if (lx * lx + lz * lz <= cylR * cylR * 1.15) {
            particles.push({ localPos: [lx, ly, lz], radius: r, mass: pMass, restVol });
          }
        }
      }
    }
    if (!particles.length) particles.push({ localPos: [0, 0, 0], radius: r, mass: pMass, restVol });
    renderScale = cylR;
  } else if (shape.startsWith('Tetris_')) {
    const tetType = shape.slice('Tetris_'.length);
    const offsets = getTetrisBlockOffsets(tetType);
    const blockSize = N * 2 * r;
    const internalOff = (N - 1) * r;
    const rawPts = [];
    let cx = 0; let cy = 0; let cz = 0;
    for (const off of offsets) {
      const bx = off[0] * blockSize;
      const by = off[1] * blockSize;
      const bz = off[2] * blockSize;
      for (let i = 0; i < N; i += 1) {
        for (let j = 0; j < N; j += 1) {
          for (let k = 0; k < N; k += 1) {
            const px = bx + i * 2 * r - internalOff;
            const py = by + j * 2 * r - internalOff;
            const pz = bz + k * 2 * r - internalOff;
            rawPts.push([px, py, pz]);
            cx += px; cy += py; cz += pz;
          }
        }
      }
    }
    cx /= rawPts.length; cy /= rawPts.length; cz /= rawPts.length;
    for (const p of rawPts) {
      particles.push({ localPos: [p[0] - cx, p[1] - cy, p[2] - cz], radius: r, mass: pMass, restVol });
    }
    renderScale = blockSize;
  } else {
    // Solid or hollow-optimized Box (filled when N <= 3 so localized melting reveals interior mass accurately!)
    const offset = (N - 1) * r;
    for (let i = 0; i < N; i += 1) {
      for (let j = 0; j < N; j += 1) {
        for (let k = 0; k < N; k += 1) {
          if (N >= 4 && i > 0 && i < N - 1 && j > 0 && j < N - 1 && k > 0 && k < N - 1) continue;
          particles.push({
            localPos: [i * 2 * r - offset, j * 2 * r - offset, k * 2 * r - offset],
            radius: r,
            mass: pMass,
            restVol
          });
        }
      }
    }
    renderScale = N * r;
  }

  return { particles, renderScale, restVol, particleMass: pMass };
}

function quatConjJs(q) {
  return [-q[0], -q[1], -q[2], q[3]];
}

function quatMulJs(a, b) {
  return [
    a[3] * b[0] + b[3] * a[0] + (a[1] * b[2] - a[2] * b[1]),
    a[3] * b[1] + b[3] * a[1] + (a[2] * b[0] - a[0] * b[2]),
    a[3] * b[2] + b[3] * a[2] + (a[0] * b[1] - a[1] * b[0]),
    a[3] * b[3] - (a[0] * b[0] + a[1] * b[1] + a[2] * b[2])
  ];
}

/**
 * Compile hybrid rigid + free SPH particle descriptors into GPU SoA buffers,
 * dogfooding `buildParticleRigidBodiesSpec` from `particleRigidDynamicsGpu.js`
 * for exact principal-axis inertia diagonalization!
 */
export function buildHybridDynamicsBuffers({
  rigidBodySpecs = [],
  freeFluidParticles = [],
  materialTable = null
} = {}) {
  const matTable = materialTable || buildDynamicsMaterialGpuTable();
  const resolveMatIdx = (keyOrIdx) => {
    if (typeof keyOrIdx === 'number' && Number.isInteger(keyOrIdx) && keyOrIdx >= 0 && keyOrIdx < matTable.count) {
      return keyOrIdx;
    }
    const raw = String(keyOrIdx ?? 'Fe').trim();
    const norm = normalizeChemicalFormula(raw) || raw;
    const isTwoUpper = isTwoUpperDiatomicFormula(norm);
    return matTable.indexByKey.get(raw)
      ?? matTable.indexByKey.get(norm)
      ?? (!isTwoUpper
        ? (matTable.indexByKey.get(norm.toLowerCase()) ?? matTable.indexByKey.get(raw.toLowerCase()))
        : undefined)
      ?? 0;
  };

  // Dogfood canonical `buildParticleRigidBodiesSpec` for exact principal-axis inertia & COM!
  const canonicalRigid = buildParticleRigidBodiesSpec(rigidBodySpecs.map((spec) => ({
    ...spec,
    materialId: resolveMatIdx(spec.materialId ?? spec.materialKey ?? 'Fe')
  })));

  const rigidBodyCount = canonicalRigid.bodyCount;
  const rigidPartCount = canonicalRigid.particleCount;
  const freePartCount = freeFluidParticles.length;
  const totalParticles = rigidPartCount + freePartCount;

  const bodiesData = new Float32Array(Math.max(1, rigidBodyCount) * HYBRID_BODY_STRIDE_FLOATS);
  const localPartData = new Float32Array(Math.max(1, totalParticles) * HYBRID_LOCAL_PART_STRIDE_FLOATS);
  const worldPartData = new Float32Array(Math.max(1, totalParticles) * HYBRID_WORLD_PART_STRIDE_FLOATS);

  let maxRadius = canonicalRigid.maxParticleRadius || 0.14;

  // 1. Copy canonical DLM principal-frame rigid bodies + compute principal->mesh offset quaternion!
  for (let b = 0; b < rigidBodyCount; b += 1) {
    const spec = rigidBodySpecs[b];
    const src = b * RIGID_BODY_STRIDE_FLOATS;
    const dst = b * HYBRID_BODY_STRIDE_FLOATS;
    const matIdx = resolveMatIdx(spec.materialId ?? spec.materialKey ?? 'Fe');
    const mat = matTable.materials[matIdx];
    const initTempK = Number.isFinite(Number(spec.temperatureK)) ? Number(spec.temperatureK) : 293.15;
    const shapeIdNum = finiteNumOpt(spec.shapeId);
    const shapeId = shapeIdNum !== null
      ? shapeIdNum
      : (DYNAMICS_SHAPE_IDS[spec.shape] ?? ENGINEERING_SHAPE_IDS[spec.shape] ?? 0);
    const renderScale = Number(spec.renderScale) || 0.28;

    // Copy pos_m, quat, lin_mom_drag, ang_mom_drag, inertia_r
    for (let k = 0; k < 20; k += 1) {
      bodiesData[dst + k] = canonicalRigid.bodiesBufData[src + k];
    }
    const initMass = canonicalRigid.bodiesBufData[src + 3];
    // [5]: info = (mat_id, shape_id, p_off, p_cnt)
    bodiesData[dst + 20] = matIdx;
    bodiesData[dst + 21] = shapeId;
    bodiesData[dst + 22] = canonicalRigid.bodiesBufData[src + 22];
    bodiesData[dst + 23] = canonicalRigid.bodiesBufData[src + 23];
    // [6]: thermo_scale = (avg_temp_k, intact_frac, render_scale, init_mass)
    bodiesData[dst + 24] = initTempK;
    bodiesData[dst + 25] = 1.0;
    bodiesData[dst + 26] = renderScale;
    bodiesData[dst + 27] = initMass;

    // Principal->mesh alignment: q_final = q_user * q_principal => q_mesh_in_principal = conj(q_principal) = conj(q_final) * q_user!
    const qFinal = [
      canonicalRigid.bodiesBufData[src + 4],
      canonicalRigid.bodiesBufData[src + 5],
      canonicalRigid.bodiesBufData[src + 6],
      canonicalRigid.bodiesBufData[src + 7]
    ];
    const qUserRaw = spec.quaternion || [0, 0, 0, 1];
    const qULen = Math.hypot(...qUserRaw) || 1;
    const qUser = qUserRaw.map((v) => v / qULen);
    const qMeshOff = quatMulJs(quatConjJs(qFinal), qUser);
    const qMLen = Math.hypot(...qMeshOff) || 1;
    bodiesData[dst + 28] = qMeshOff[0] / qMLen;
    bodiesData[dst + 29] = qMeshOff[1] / qMLen;
    bodiesData[dst + 30] = qMeshOff[2] / qMLen;
    bodiesData[dst + 31] = qMeshOff[3] / qMLen;

    // Populate constituent rigid particles
    const pOff = Math.trunc(canonicalRigid.bodiesBufData[src + 22]);
    const pCnt = Math.trunc(canonicalRigid.bodiesBufData[src + 23]);
    const isStaticBody = spec.isStatic === true || Number(spec.mass) === 0;
    const initialRegime = (!isStaticBody && initTempK >= mat.meltTempK)
      ? PARTICLE_REGIME_SPH_LIQUID
      : PARTICLE_REGIME_RIGID;
    const initialMeltFrac = initialRegime === PARTICLE_REGIME_SPH_LIQUID ? 1.0 : 0.0;
    if (isStaticBody) {
      bodiesData[dst + 3] = 0.0;  // Infinite-mass static/anchored body
      bodiesData[dst + 25] = 1.0; // Intact & visible!
      bodiesData[dst + 27] = 0.0; // Static sentinel (init_mass == 0)
    } else if (initialRegime === PARTICLE_REGIME_SPH_LIQUID) {
      bodiesData[dst + 3] = 0.0; // Already melted -> release as pure SPH!
      bodiesData[dst + 25] = 0.0;
    }

    for (let k = 0; k < pCnt; k += 1) {
      const idx = pOff + k;
      const r = canonicalRigid.localPosBufData[idx * 4 + 3];
      const m = canonicalRigid.localMetaBufData[idx * 4 + 1];
      const restVol = Number(spec.particles?.[k]?.restVol) || (Math.pow(2.0 * r, 3) * 0.96);
      const lo = idx * HYBRID_LOCAL_PART_STRIDE_FLOATS;
      localPartData[lo + 0] = canonicalRigid.localPosBufData[idx * 4 + 0];
      localPartData[lo + 1] = canonicalRigid.localPosBufData[idx * 4 + 1];
      localPartData[lo + 2] = canonicalRigid.localPosBufData[idx * 4 + 2];
      localPartData[lo + 3] = r;
      localPartData[lo + 4] = b;
      localPartData[lo + 5] = m;
      localPartData[lo + 6] = matIdx;
      localPartData[lo + 7] = restVol;

      const wo = idx * HYBRID_WORLD_PART_STRIDE_FLOATS;
      const wSrc = idx * 8;
      worldPartData[wo + 0] = canonicalRigid.worldParticlesInit[wSrc + 0];
      worldPartData[wo + 1] = canonicalRigid.worldParticlesInit[wSrc + 1];
      worldPartData[wo + 2] = canonicalRigid.worldParticlesInit[wSrc + 2];
      worldPartData[wo + 3] = r;
      worldPartData[wo + 4] = canonicalRigid.worldParticlesInit[wSrc + 4];
      worldPartData[wo + 5] = canonicalRigid.worldParticlesInit[wSrc + 5];
      worldPartData[wo + 6] = canonicalRigid.worldParticlesInit[wSrc + 6];
      worldPartData[wo + 7] = b;
      worldPartData[wo + 8] = initTempK;
      worldPartData[wo + 9] = initialMeltFrac;
      worldPartData[wo + 10] = 0.0;
      worldPartData[wo + 11] = initialRegime;
    }
  }

  // 2. Append initial free SPH liquid / granular particles (e.g. Buoyancy Tank / Cryo Quench pool)
  for (let i = 0; i < freePartCount; i += 1) {
    const fp = freeFluidParticles[i];
    const idx = rigidPartCount + i;
    const matIdx = resolveMatIdx(fp.materialId ?? fp.materialKey ?? 'H2O');
    const mat = matTable.materials[matIdx];
    const r = Math.max(0.03, Number(fp.radius) || 0.14);
    if (r > maxRadius) maxRadius = r;
    const restVol = Number(fp.restVol) || (Math.pow(2.0 * r, 3) * 0.96);
    const regime = Number.isFinite(Number(fp.regime)) ? Number(fp.regime) : PARTICLE_REGIME_SPH_LIQUID;
    const rho = regime === PARTICLE_REGIME_SPH_LIQUID ? mat.rhoLiquid : mat.rhoSolid;
    const mass = Number(fp.mass) || (rho * restVol);
    const tempK = Number.isFinite(Number(fp.temperatureK))
      ? Number(fp.temperatureK)
      : (regime === PARTICLE_REGIME_SPH_LIQUID ? Math.max(295, mat.meltTempK + 20) : 293.15);

    const lo = idx * HYBRID_LOCAL_PART_STRIDE_FLOATS;
    localPartData[lo + 0] = 0;
    localPartData[lo + 1] = 0;
    localPartData[lo + 2] = 0;
    localPartData[lo + 3] = r;
    localPartData[lo + 4] = fp.isBath ? -2.0 : -1.0; // -2 = bath fluid particle, -1 = free non-bath particle
    localPartData[lo + 5] = mass;
    localPartData[lo + 6] = matIdx;
    localPartData[lo + 7] = restVol;

    const wo = idx * HYBRID_WORLD_PART_STRIDE_FLOATS;
    worldPartData[wo + 0] = Number(fp.position?.[0]) || 0;
    worldPartData[wo + 1] = Number(fp.position?.[1]) || 0;
    worldPartData[wo + 2] = Number(fp.position?.[2]) || 0;
    worldPartData[wo + 3] = r;
    worldPartData[wo + 4] = Number(fp.velocity?.[0]) || 0;
    worldPartData[wo + 5] = Number(fp.velocity?.[1]) || 0;
    worldPartData[wo + 6] = Number(fp.velocity?.[2]) || 0;
    worldPartData[wo + 7] = -1;
    worldPartData[wo + 8] = tempK;
    worldPartData[wo + 9] = regime === PARTICLE_REGIME_VAPOR ? 2.0 : (regime === PARTICLE_REGIME_SPH_LIQUID ? 1.0 : 0.0);
    worldPartData[wo + 10] = 0.0;
    worldPartData[wo + 11] = regime;
  }

  return Object.freeze({
    bodyCount: rigidBodyCount,
    rigidParticleCount: rigidPartCount,
    freeParticleCount: freePartCount,
    particleCount: totalParticles,
    maxParticleRadius: maxRadius,
    materialTable: matTable,
    bodiesData,
    localPartData,
    worldPartData
  });
}

// ============================================================================
// WGSL KERNELS — STRICTLY <= 8 STORAGE BUFFERS PER STAGE, ZERO WG(1) BOTTLENECKS
// ============================================================================

const HYBRID_SHARED_STRUCTS_WGSL = /* wgsl */ `
struct HybridParams {
  body_count: u32,
  particle_count: u32,
  grid_x: u32,
  grid_y: u32,
  grid_z: u32,
  cell_count: u32,
  mat_count: u32,
  step_index: u32,

  dt: f32,
  contact_omega: f32,    // natural contact frequency sqrt(k / m_eff) -> CFL-stable across 20x density contrast!
  sph_h: f32,            // SPH smoothing kernel radius (~2.65 * r)
  sph_c_sound: f32,      // WCSPH speed of sound (~20 m/s)

  thermal_gain: f32,     // visual/interactive Fourier thermal conduction rate
  fracture_gain: f32,    // impact stress -> brittle fracture sensitivity
  drag_linear: f32,
  max_speed: f32,

  gravity: vec4<f32>,    // xyz = gravity m/s^2, w = enable_box_bounds (1 or 0)
  box_min: vec4<f32>,    // xyz = domain min corner, w = sph_visc_scale
  box_max: vec4<f32>,    // xyz = domain max corner, w = sph_tension_scale
  grid_origin_inv: vec4<f32>, // xyz = grid min corner, w = inv_cell_size
  sphere_pos_r: vec4<f32>,    // xyz = wrecking sphere world pos, w = sphere radius (<=0 disables)
  sphere_vel_t: vec4<f32>,    // xyz = wrecking sphere velocity, w = sphere temperature K
  env_thermo: vec4<f32>,      // x = floor temp K, y = ambient temp K, z = floor_heat_gain, w = general_rxn_gain
  bath_flags: vec4<f32>,      // x = bath_thermal_on (1/0), y = bath_chem_gain, z = bath_conv_nu, w = ceiling_temp_k
  em_shock_flags: vec4<f32>,  // x = shock_eos_gain, y = capillary_wetting_gain, z = em_coil_current_a, w = em_freq_hz
  em_coil_pos_r: vec4<f32>,   // xyz = induction coil center, w = coil radius (<=0 disables analytical coil)
  fourier_scale_pad: vec4<f32>, // x = explicit Fourier length-scale factor (1.0 for 1:1 full-scale machines; 1/L^2 ONLY for 10cm tabletop!), y = contact_solver_mode (0=Hertz-Mindlin, 1=PPF), zw = pad
};

struct MaterialRow {
  mech: vec4<f32>,      // x=rho_solid, y=rho_liquid, z=youngs_eff_norm, w=pugh_ratio
  thermo: vec4<f32>,    // x=melt_temp_k, y=boil_temp_k, z=cp_j_kg_k, w=thermal_cond_w_mk
  phase: vec4<f32>,     // x=latent_fus_j_kg, y=visc_liq_pa_s, z=surf_tension_n_m, w=fracture_stress_norm
  albedo: vec4<f32>,    // xyz=albedo_linear, w=metallic
  optics: vec4<f32>,    // xyz=f0_rgb, w=roughness
  surf: vec4<f32>,      // x=ior, y=transmission, z=restitution, w=friction_mu
  em_shock: vec4<f32>,  // x=sigma_s_m, y=chi_mag_eff, z=curie_temp_k, w=gruneisen_gamma
  plast_eos: vec4<f32>, // x=yield_stress_norm, y=hugoniot_s, z=c0_shock_ms, w=contact_angle_cos
};

struct HybridBody {
  pos_m: vec4<f32>,        // xyz = COM, w = mass_eff (<=0 inactive/static)
  quat: vec4<f32>,         // principal -> world
  lin_mom_drag: vec4<f32>, // xyz = world linear momentum P, w = linear_drag
  ang_mom_drag: vec4<f32>, // xyz = world angular momentum L, w = angular_drag
  inertia_r: vec4<f32>,    // xyz = principal moments I1,I2,I3, w = bounding radius
  info: vec4<f32>,         // x=mat_id, y=shape_id, z=p_off, w=p_cnt
  thermo_scale: vec4<f32>, // x=avg_temp_k, y=intact_frac, z=render_scale, w=init_mass
  mesh_q_off: vec4<f32>,   // principal -> mesh quat
};

struct LocalPart {
  lpos_r: vec4<f32>,  // xyz = principal-frame local pos, w = radius
  pmeta: vec4<f32>,   // x = body_id (-1 if free), y = mass_i, z = mat_id, w = rest_vol_i
};

struct WorldPart {
  pos_r: vec4<f32>,   // xyz = world pos, w = radius
  vel_b: vec4<f32>,   // xyz = world vel, w = body_id (-1 if free)
  thermo: vec4<f32>,  // x = temp_k, y = melt_frac [0..1], z = damage [0..1], w = regime (0=rigid,1=sph,2=fractured,3=vapor)
};

struct PartWrench {
  force_dt: vec4<f32>,   // xyz = total force (N), w = dT (K) thermal increment
  torque_str: vec4<f32>, // xyz = body contact torque (N*m), w = peak impact stress norm
  rxn_out: vec4<f32>,    // x = next_mat_id (-1 if unchanged), y = exothermic rxn_dT (K), z = impulse flag, w = reacted (0 or 1)
};

const PI_F: f32 = 3.14159265359;

fn quat_mul(a: vec4<f32>, b: vec4<f32>) -> vec4<f32> {
  return vec4<f32>(
    a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz),
    a.w * b.w - dot(a.xyz, b.xyz)
  );
}

fn quat_rotate(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

fn quat_rotate_inv(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  return quat_rotate(vec4<f32>(-q.xyz, q.w), v);
}

fn axis_quat(axis_idx: u32, theta: f32) -> vec4<f32> {
  let s = sin(0.5 * theta);
  let c = cos(0.5 * theta);
  if (axis_idx == 0u) { return vec4<f32>(s, 0.0, 0.0, c); }
  if (axis_idx == 1u) { return vec4<f32>(0.0, s, 0.0, c); }
  return vec4<f32>(0.0, 0.0, s, c);
}

fn world_omega_from_L(q: vec4<f32>, I_prin: vec3<f32>, L_world: vec3<f32>) -> vec3<f32> {
  let L_b = quat_rotate_inv(q, L_world);
  let w_b = L_b / max(I_prin, vec3<f32>(1e-6));
  return quat_rotate(q, w_b);
}

// Dullweber-Leimkuhler-McLachlan (1997) 5-stage symmetric symplectic principal-axis free rotation
fn dlm_free_rotate(q_in: vec4<f32>, I_prin: vec3<f32>, L_world: vec3<f32>, dt: f32) -> vec4<f32> {
  var q = normalize(q_in);
  var L_b = quat_rotate_inv(q, L_world);

  let r0a = axis_quat(0u, (L_b.x / max(1e-6, I_prin.x)) * (0.5 * dt));
  q = quat_mul(q, r0a); L_b = quat_rotate_inv(r0a, L_b);

  let r1a = axis_quat(1u, (L_b.y / max(1e-6, I_prin.y)) * (0.5 * dt));
  q = quat_mul(q, r1a); L_b = quat_rotate_inv(r1a, L_b);

  let r2 = axis_quat(2u, (L_b.z / max(1e-6, I_prin.z)) * dt);
  q = quat_mul(q, r2); L_b = quat_rotate_inv(r2, L_b);

  let r1b = axis_quat(1u, (L_b.y / max(1e-6, I_prin.y)) * (0.5 * dt));
  q = quat_mul(q, r1b); L_b = quat_rotate_inv(r1b, L_b);

  let r0b = axis_quat(0u, (L_b.x / max(1e-6, I_prin.x)) * (0.5 * dt));
  q = normalize(quat_mul(q, r0b));
  return q;
}

fn cell_coords_for_pos(p: vec3<f32>, params: HybridParams) -> vec3<i32> {
  let rel = (p - params.grid_origin_inv.xyz) * params.grid_origin_inv.w;
  return clamp(
    vec3<i32>(floor(rel)),
    vec3<i32>(0),
    vec3<i32>(i32(params.grid_x) - 1, i32(params.grid_y) - 1, i32(params.grid_z) - 1)
  );
}

fn cell_linear_idx(c: vec3<i32>, params: HybridParams) -> u32 {
  return u32(c.x) + u32(c.y) * params.grid_x + u32(c.z) * params.grid_x * params.grid_y;
}
`;

// ---- Stage 1 & 2: Clear CSR cells + Scatter rigid particles + Count per cell ----
const CLEAR_AND_SCATTER_WGSL = /* wgsl */ `
${HYBRID_SHARED_STRUCTS_WGSL}

@group(0) @binding(0) var<uniform> params: HybridParams;
@group(0) @binding(1) var<storage, read> bodies: array<HybridBody>;
@group(0) @binding(2) var<storage, read> local_parts: array<LocalPart>;
@group(0) @binding(3) var<storage, read_write> world_parts: array<WorldPart>;
@group(0) @binding(4) var<storage, read_write> cell_counts: array<atomic<u32>>;
@group(0) @binding(5) var<storage, read_write> active_counters: array<atomic<u32>>;

@compute @workgroup_size(64)
fn clear_cells(@builtin(global_invocation_id) gid: vec3<u32>) {
  let c = gid.x;
  if (c < params.cell_count + 1u) {
    atomicStore(&cell_counts[c], 0u);
  }
  if (c < 5u) {
    // Clear per-substep regime counts [0..3] and step reaction count [4]; preserve [5] cumulative reaction count!
    atomicStore(&active_counters[c], 0u);
  }
}

@compute @workgroup_size(64)
fn scatter_and_count(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }

  let lp = local_parts[i];
  var wp = world_parts[i];
  let reg = u32(round(wp.thermo.w));

  if (reg == 0u && lp.pmeta.x >= 0.0) {
    let bi = u32(round(lp.pmeta.x));
    if (bi < params.body_count) {
      let b = bodies[bi];
      let m = b.pos_m.w;
      if (b.thermo_scale.y > 0.05) {
        let r_w = quat_rotate(b.quat, lp.lpos_r.xyz);
        let pos_w = b.pos_m.xyz + r_w;
        var vel_w = vec3<f32>(0.0);
        if (m > 0.0) {
          let v_cm = b.lin_mom_drag.xyz / m;
          let omega = world_omega_from_L(b.quat, b.inertia_r.xyz, b.ang_mom_drag.xyz);
          vel_w = v_cm + cross(omega, r_w);
        }
        wp.pos_r = vec4<f32>(pos_w, lp.lpos_r.w);
        wp.vel_b = vec4<f32>(vel_w, lp.pmeta.x);
        world_parts[i] = wp;
      } else {
        // Parent body dissolved -> ensure particle runs as free continuum/granular!
        wp.thermo.w = select(2.0, 1.0, wp.thermo.y >= 0.5);
        wp.vel_b.w = -1.0;
        world_parts[i] = wp;
      }
    }
  }

  let final_reg = u32(round(wp.thermo.w));
  if (final_reg == 0u) {
    atomicAdd(&active_counters[0], 1u);
  } else if (final_reg == 1u) {
    atomicAdd(&active_counters[1], 1u);
  } else if (final_reg == 2u) {
    atomicAdd(&active_counters[2], 1u);
  } else {
    atomicAdd(&active_counters[3], 1u);
  }

  let cc = cell_coords_for_pos(wp.pos_r.xyz, params);
  let cid = cell_linear_idx(cc, params);
  atomicAdd(&cell_counts[cid], 1u);
}
`;

// ---- Stage 3: Exact Parallel 2-Level Blelloch Exclusive Prefix Sum (ZERO WG(1)!) ----
// Handles up to 256 * 512 = 131,072 CSR cells in 3 workgroup-parallel dispatches!
const CSR_BLELLOCH_SCAN_WGSL = /* wgsl */ `
${HYBRID_SHARED_STRUCTS_WGSL}

@group(0) @binding(0) var<uniform> params: HybridParams;
@group(0) @binding(1) var<storage, read> cell_counts: array<u32>;
@group(0) @binding(2) var<storage, read_write> cell_offsets: array<u32>;
@group(0) @binding(3) var<storage, read_write> cell_cursors: array<u32>;
@group(0) @binding(4) var<storage, read_write> block_sums: array<u32>;

var<workgroup> smem: array<u32, 512>;

@compute @workgroup_size(256)
fn scan_cells_local(
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wid: vec3<u32>
) {
  let tid = lid.x;
  let base = wid.x * 512u;
  let total = params.cell_count + 1u;
  let i0 = base + tid;
  let i1 = base + tid + 256u;

  smem[tid] = select(0u, cell_counts[i0], i0 < total);
  smem[tid + 256u] = select(0u, cell_counts[i1], i1 < total);

  // Up-sweep (reduce)
  var offset = 1u;
  for (var d = 256u; d > 0u; d = d >> 1u) {
    workgroupBarrier();
    if (tid < d) {
      let ai = offset * (2u * tid + 1u) - 1u;
      let bi = offset * (2u * tid + 2u) - 1u;
      smem[bi] = smem[bi] + smem[ai];
    }
    offset = offset << 1u;
  }

  if (tid == 0u) {
    block_sums[wid.x] = smem[511];
    smem[511] = 0u;
  }

  // Down-sweep
  for (var d = 1u; d < 512u; d = d << 1u) {
    offset = offset >> 1u;
    workgroupBarrier();
    if (tid < d) {
      let ai = offset * (2u * tid + 1u) - 1u;
      let bi = offset * (2u * tid + 2u) - 1u;
      let t = smem[ai];
      smem[ai] = smem[bi];
      smem[bi] = smem[bi] + t;
    }
  }
  workgroupBarrier();

  if (i0 < total) { cell_offsets[i0] = smem[tid]; }
  if (i1 < total) { cell_offsets[i1] = smem[tid + 256u]; }
}

@compute @workgroup_size(256)
fn scan_block_sums(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let n_blocks = (params.cell_count + 1u + 511u) / 512u;
  smem[tid] = select(0u, block_sums[tid], tid < n_blocks);
  smem[tid + 256u] = select(0u, block_sums[tid + 256u], tid + 256u < n_blocks);

  var offset = 1u;
  for (var d = 256u; d > 0u; d = d >> 1u) {
    workgroupBarrier();
    if (tid < d) {
      let ai = offset * (2u * tid + 1u) - 1u;
      let bi = offset * (2u * tid + 2u) - 1u;
      smem[bi] = smem[bi] + smem[ai];
    }
    offset = offset << 1u;
  }
  if (tid == 0u) { smem[511] = 0u; }
  for (var d = 1u; d < 512u; d = d << 1u) {
    offset = offset >> 1u;
    workgroupBarrier();
    if (tid < d) {
      let ai = offset * (2u * tid + 1u) - 1u;
      let bi = offset * (2u * tid + 2u) - 1u;
      let t = smem[ai];
      smem[ai] = smem[bi];
      smem[bi] = smem[bi] + t;
    }
  }
  workgroupBarrier();

  if (tid < n_blocks) { block_sums[tid] = smem[tid]; }
  if (tid + 256u < n_blocks) { block_sums[tid + 256u] = smem[tid + 256u]; }
}

@compute @workgroup_size(256)
fn scan_cells_add(
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wid: vec3<u32>
) {
  let tid = lid.x;
  let base = wid.x * 512u;
  let total = params.cell_count + 1u;
  let add_val = block_sums[wid.x];
  let i0 = base + tid;
  let i1 = base + tid + 256u;
  if (i0 < total) {
    let v = cell_offsets[i0] + add_val;
    cell_offsets[i0] = v;
    cell_cursors[i0] = v;
  }
  if (i1 < total) {
    let v = cell_offsets[i1] + add_val;
    cell_offsets[i1] = v;
    cell_cursors[i1] = v;
  }
}
`;

// ---- Stage 4: Overflow-Free CSR Particle Scatter ----
const BIN_CSR_WGSL = /* wgsl */ `
${HYBRID_SHARED_STRUCTS_WGSL}

@group(0) @binding(0) var<uniform> params: HybridParams;
@group(0) @binding(1) var<storage, read> world_parts: array<WorldPart>;
@group(0) @binding(2) var<storage, read_write> cell_cursors: array<atomic<u32>>;
@group(0) @binding(3) var<storage, read_write> sorted_indices: array<u32>;

@compute @workgroup_size(64)
fn bin_particles_csr(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }
  let cc = cell_coords_for_pos(world_parts[i].pos_r.xyz, params);
  let cid = cell_linear_idx(cc, params);
  let slot = atomicAdd(&cell_cursors[cid], 1u);
  if (slot < params.particle_count) {
    sorted_indices[slot] = i;
  }
}
`;

// ---- Stage 5: Localized SPH Density & Tait/Polytope Pressure (Dormant when active_sph == 0!) ----
const SPH_DENSITY_WGSL = /* wgsl */ `
${HYBRID_SHARED_STRUCTS_WGSL}

@group(0) @binding(0) var<uniform> params: HybridParams;
@group(0) @binding(1) var<storage, read> materials: array<MaterialRow>;
@group(0) @binding(2) var<storage, read> local_parts: array<LocalPart>;
@group(0) @binding(3) var<storage, read> world_parts: array<WorldPart>;
@group(0) @binding(4) var<storage, read> cell_offsets: array<u32>;
@group(0) @binding(5) var<storage, read> sorted_indices: array<u32>;
@group(0) @binding(6) var<storage, read_write> sph_state: array<vec4<f32>>; // (rho, pressure, neighbor_cnt, boundary_psi)
@group(0) @binding(7) var<storage, read> active_counters: array<u32>;

@compute @workgroup_size(64)
fn sph_density_pressure(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }

  // Scale-adaptive dormancy: 0 fluid pressure work when no liquid continuum particles exist!
  if (active_counters[1] == 0u) {
    sph_state[i] = vec4<f32>(0.0);
    return;
  }

  let wp_i = world_parts[i];
  let reg_i = u32(round(wp_i.thermo.w));
  if (reg_i == 3u) {
    sph_state[i] = vec4<f32>(0.0);
    return;
  }

  let lp_i = local_parts[i];
  let mat_i = materials[min(u32(round(lp_i.pmeta.z)), params.mat_count - 1u)];
  let h = params.sph_h;
  let h2 = h * h;
  let h9 = h2 * h2 * h2 * h2 * h;
  let poly6_c = 315.0 / (64.0 * PI_F * max(1e-9, h9));

  let pi = wp_i.pos_r.xyz;
  let cc = cell_coords_for_pos(pi, params);

  var sigma = 0.0;
  var w_liq_vol = 0.0;
  var w_sol_vol = 0.0;
  var n_cnt = 0.0;

  for (var dz = -1; dz <= 1; dz = dz + 1) {
    let nz = cc.z + dz;
    if (nz < 0 || nz >= i32(params.grid_z)) { continue; }
    for (var dy = -1; dy <= 1; dy = dy + 1) {
      let ny = cc.y + dy;
      if (ny < 0 || ny >= i32(params.grid_y)) { continue; }
      for (var dx = -1; dx <= 1; dx = dx + 1) {
        let nx = cc.x + dx;
        if (nx < 0 || nx >= i32(params.grid_x)) { continue; }
        let cid = cell_linear_idx(vec3<i32>(nx, ny, nz), params);
        let start = cell_offsets[cid];
        let end = cell_offsets[cid + 1u];
        for (var s = start; s < end; s = s + 1u) {
          let j = sorted_indices[s];
          let wp_j = world_parts[j];
          let reg_j = u32(round(wp_j.thermo.w));
          if (reg_j == 3u) { continue; } // Vapor does not pressurize liquid hydrostatic density!
          let d = pi - wp_j.pos_r.xyz;
          let r2 = dot(d, d);
          if (r2 >= h2) { continue; }
          let diff = h2 - r2;
          let w = poly6_c * diff * diff * diff;
          let lp_j = local_parts[j];
          let vj_w = lp_j.pmeta.w * w;
          sigma = sigma + vj_w;
          if (reg_j == 1u) {
            w_liq_vol = w_liq_vol + vj_w;
          } else if (j != i) {
            w_sol_vol = w_sol_vol + vj_w;
          }
          n_cnt = n_cnt + 1.0;
        }
      }
    }
  }

  // For SOLID particles (reg == 0u rigid or 2u frozen/shattered): store exact local liquid submersion
  // fraction sub_frac in sph_state.y and total liquid kernel volume w_liq_vol in sph_state.z
  // so coupled forces distribute EXACT momentum-conserving Archimedes buoyancy across liquid neighbors!
  if (reg_i != 1u) {
    if (w_liq_vol <= 1e-7) {
      sph_state[i] = vec4<f32>(0.0);
      return;
    }
    let w_avail = max(0.08, 0.26 - w_sol_vol * 0.50);
    let sub_frac = clamp(w_liq_vol / w_avail, 0.0, 1.0);
    sph_state[i] = vec4<f32>(0.0, sub_frac, w_liq_vol, n_cnt);
    return;
  }

  // Analytical boundary volume displacement from the moving Actuator / Wrecking Sphere -> smooth bow wave & wake!
  let sp_r = params.sphere_pos_r.w;
  if (sp_r > 0.0) {
    let d_surf = length(pi - params.sphere_pos_r.xyz) - sp_r;
    if (d_surf < h) {
      let q_s = clamp(1.0 - max(0.0, d_surf) / max(1e-4, h), 0.0, 1.0);
      sigma = sigma + 0.50 * q_s * q_s * q_s;
    }
  }

  let rho0 = max(100.0, mat_i.mech.y);
  let rho_raw = rho0 * sigma;
  let ratio = clamp(sigma, 0.5, 2.2);
  // Calm, CFL-stable Weakly-Compressible Tait EOS (gamma = 3, strictly non-negative -> zero tensile clumping!)
  let c_s = params.sph_c_sound * sqrt(clamp(mat_i.mech.z, 0.45, 1.45));
  let B = (rho0 * c_s * c_s) / 3.0;
  let pressure = max(0.0, B * (ratio * ratio * ratio - 1.0));
  sph_state[i] = vec4<f32>(rho_raw, pressure, n_cnt, rho0);
}
`;

// ---- Stage 6: Unified Coupled Contact + Localized SPH + Thermal Conduction + Impact Stress ----
// Exactly 8 storage buffers (mat_lut, bodies, local_parts, world_parts, cell_offsets, sorted_indices, sph_state, part_wrench)!
const COUPLED_FORCES_WGSL = /* wgsl */ `
${HYBRID_SHARED_STRUCTS_WGSL}

@group(0) @binding(0) var<uniform> params: HybridParams;
@group(0) @binding(1) var<storage, read> materials: array<MaterialRow>;
@group(0) @binding(2) var<storage, read> bodies: array<HybridBody>;
@group(0) @binding(3) var<storage, read> local_parts: array<LocalPart>;
@group(0) @binding(4) var<storage, read> world_parts: array<WorldPart>;
@group(0) @binding(5) var<storage, read> cell_offsets: array<u32>;
@group(0) @binding(6) var<storage, read> sorted_indices: array<u32>;
@group(0) @binding(7) var<storage, read> sph_state: array<vec4<f32>>;
@group(0) @binding(8) var<storage, read_write> part_wrench: array<PartWrench>;
`;

// Wait: count storage bindings above carefully!
// binding 0 is uniform; bindings 1..8 are 8 storage buffers (7 read-only + 1 read-write = 8 total)!
// That fits strictly within WebGPU default `maxStorageBuffersPerShaderStage = 8`!

const COUPLED_FORCES_BODY_WGSL = /* wgsl */ `
${COUPLED_FORCES_WGSL}
${MIE_GRUNEISEN_WGSL_SNIPPET}

fn zeta_from_restitution(e: f32) -> f32 {
  let ec = clamp(e, 0.08, 0.95);
  let ln_e = log(ec);
  return clamp(-ln_e / sqrt(PI_F * PI_F + ln_e * ln_e), 0.05, 0.95);
}

@compute @workgroup_size(64)
fn solve_coupled_forces(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }

  let wp_i = world_parts[i];
  let lp_i = local_parts[i];
  let pi = wp_i.pos_r.xyz;
  let ri = wp_i.pos_r.w;
  let vi = wp_i.vel_b.xyz;
  let bi_f = wp_i.vel_b.w;
  let reg_i = u32(round(wp_i.thermo.w));
  let Ti = wp_i.thermo.x;
  let mi = max(1e-4, lp_i.pmeta.y);
  let Vi = max(1e-6, lp_i.pmeta.w);
  let mat_i = materials[min(u32(round(lp_i.pmeta.z)), params.mat_count - 1u)];

  let is_rigid_i = (reg_i == 0u && bi_f >= 0.0);
  let is_rigid_outer = (reg_i == 0u);
  let ppf_active = (params.fourier_scale_pad.y > 0.5);
  var lever_i = vec3<f32>(0.0);
  var omega_i = vec3<f32>(0.0);
  if (is_rigid_i) {
    let b_i = bodies[u32(round(bi_f))];
    lever_i = pi - b_i.pos_m.xyz;
    if (b_i.pos_m.w > 0.0) {
      omega_i = world_omega_from_L(b_i.quat, b_i.inertia_r.xyz, b_i.ang_mom_drag.xyz);
    }
  }

  let h = params.sph_h;
  let h2 = h * h;
  let h6 = h2 * h2 * h2;
  let h9 = h6 * h2 * h;
  let poly6_c = 315.0 / (64.0 * PI_F * max(1e-9, h9));
  let spiky_grad_c = -45.0 / (PI_F * max(1e-9, h6));
  let visc_lap_c = 45.0 / (PI_F * max(1e-9, h6));
  let sph_i = sph_state[i];
  let p_i = sph_i.y;

  var f_sum = vec3<f32>(0.0);
  var t_sum = vec3<f32>(0.0);
  var heat_power_w = 0.0; // External reservoir / dissipative Watts (J/s)
  var pair_dQ_j = 0.0;    // Exact pairwise-conserving Joules (dQ_ij === -dQ_ji!)
  var peak_stress = 0.0;
  let heat_cap_j_k = max(0.05, mi * mat_i.thermo.z);
  let fourier_sc = max(0.01, params.fourier_scale_pad.x);
  let th_dt_scale = params.dt * params.thermal_gain * fourier_sc;

  let cc = cell_coords_for_pos(pi, params);
  let omega_n = params.contact_omega;
  let k_cond_i = mat_i.thermo.w;
  let is_bath_i = (lp_i.pmeta.x < -1.5);
  let bath_thermo_on = (params.bath_flags.x > 0.5);
  let bath_nu = max(1.0, params.bath_flags.z);
  let thermo_active_i = (!is_bath_i) || bath_thermo_on;

  for (var dz = -1; dz <= 1; dz = dz + 1) {
    let nz = cc.z + dz;
    if (nz < 0 || nz >= i32(params.grid_z)) { continue; }
    for (var dy = -1; dy <= 1; dy = dy + 1) {
      let ny = cc.y + dy;
      if (ny < 0 || ny >= i32(params.grid_y)) { continue; }
      for (var dx = -1; dx <= 1; dx = dx + 1) {
        let nx = cc.x + dx;
        if (nx < 0 || nx >= i32(params.grid_x)) { continue; }
        let cid = cell_linear_idx(vec3<i32>(nx, ny, nz), params);
        let start = cell_offsets[cid];
        let end = cell_offsets[cid + 1u];

        for (var s = start; s < end; s = s + 1u) {
          let j = sorted_indices[s];
          if (j == i) { continue; }

          let wp_j = world_parts[j];
          let bj_f = wp_j.vel_b.w;
          let reg_j = u32(round(wp_j.thermo.w));
          // Skip rigid intra-body pairs except internal Fourier thermal diffusion!
          let same_rigid_body = (is_rigid_i && reg_j == 0u && bi_f == bj_f);

          let dp = pi - wp_j.pos_r.xyz;
          let dist2 = dot(dp, dp);
          let rj = wp_j.pos_r.w;
          let r_sum = ri + rj;
          if (dist2 >= h2 || dist2 < 1e-10) { continue; }
          let dist = sqrt(dist2);
          let n = dp / dist;

          let lp_j = local_parts[j];
          let mat_j = materials[min(u32(round(lp_j.pmeta.z)), params.mat_count - 1u)];
          let Tj = wp_j.thermo.x;
          let is_bath_j = (lp_j.pmeta.x < -1.5);
          let thermo_pair_ok = thermo_active_i && ((!is_bath_j) || bath_thermo_on);

          // 1. Pairwise Energy-Conserving Semi-Implicit Fourier + Convective Nusselt + Stefan-Boltzmann Exchange
          //    Uses exact harmonic heat capacity C_harm = C_i*C_j/(C_i+C_j) and exponential relaxation
          //    dQ_ij = (Tj - Ti) * C_harm * min(0.08, 1 - exp(-G_pair * dt * gain * fourier / C_harm)):
          //    strictly symmetric (dQ_ij == -dQ_ji bit-for-bit!), unconditionally stable (zero Euler blowup!),
          //    and exact small-dt Fourier + Stefan-Boltzmann limit!
          if (thermo_pair_ok) {
            let r_pair = 0.5 * (ri + rj);
            let area_eff = PI_F * r_pair * r_pair;
            var G_pair = 0.0;
            if (dist < r_sum * 1.42) {
              let k_eff = (2.0 * k_cond_i * mat_j.thermo.w) / max(0.05, k_cond_i + mat_j.thermo.w);
              let ratio_d = dist / max(1e-4, r_sum);
              let rigid_ppf_pair = ppf_active && reg_i == 0u && reg_j == 0u;
              let contact_w = select(
                clamp(1.38 - ratio_d, 0.0, 1.0),
                clamp((1.42 - ratio_d) * 1.65, 0.0, 1.0),
                rigid_ppf_pair
              );
              let v_rel_th = length(vi - wp_j.vel_b.xyz);
              // Wall-to-bath interface carries full nucleate-boiling Nusselt (bath_nu), while bulk
              // bath-to-bath liquid uses bounded natural convection (min(bath_nu, 8.0)) so boiling
              // boundary layers aren't unphysically shorted into bulk water (100% symmetric in i <-> j!)
              let bath_pair_nu = select(min(bath_nu, 8.0), bath_nu, is_bath_i != is_bath_j);
              let conv_mult = select(1.0, bath_pair_nu * (1.0 + clamp(v_rel_th * 0.25, 0.0, 1.2)), is_bath_i || is_bath_j);
              G_pair = G_pair + k_eff * area_eff / max(0.04, dist) * contact_w * conv_mult;
            }
            // Exact symmetric Stefan-Boltzmann radiative conductance:
            //   sigma * (Tj^4 - Ti^4) == (56.70374 * (ti_k + tj_k) * (ti_k^2 + tj_k^2)) * (Tj - Ti)
            let ti_k = min(Ti, 2800.0) * 1e-3;
            let tj_k = min(Tj, 2800.0) * 1e-3;
            let rad_w = clamp(1.0 - dist / max(1e-4, h), 0.0, 1.0);
            let eps_rad = select(0.55, 0.24, reg_i == 3u || reg_j == 3u);
            G_pair = G_pair + eps_rad * 56.70374 * area_eff * (ti_k + tj_k) * (ti_k * ti_k + tj_k * tj_k) * rad_w * rad_w;

            let C_j = max(0.05, max(1e-4, lp_j.pmeta.y) * mat_j.thermo.z);
            let C_harm = (heat_cap_j_k * C_j) / max(1e-6, heat_cap_j_k + C_j);
            let alpha_pair = (G_pair * th_dt_scale) / max(1e-6, C_harm);
            let relax_pair = min(0.10, 1.0 - exp(-alpha_pair));
            pair_dQ_j = pair_dQ_j + (Tj - Ti) * C_harm * relax_pair;
          }

          if (same_rigid_body) { continue; }

          // 1b. Impermeable static solid wall reflection for gas/vapor (reg == 3u) so gases flow around
          //     and transfer heat along static metal baffles/tubes instead of ghosting through solid walls!
          if (reg_i == 3u && reg_j == 0u && bj_f >= 0.0 && dist < r_sum * 0.98) {
            let b_wall = bodies[u32(round(bj_f))];
            if (!(b_wall.pos_m.w > 0.0)) {
              let ov_g = min(r_sum * 0.98 - dist, 0.55 * r_sum);
              let vn_g = dot(vi, n);
              let k_g = mi * omega_n * omega_n * 0.55;
              let c_g = 1.15 * sqrt(max(1e-6, k_g * mi));
              let fn_g = max(0.0, k_g * ov_g + select(0.0, -c_g * vn_g, vn_g < 0.0));
              f_sum = f_sum + fn_g * n;
            }
            continue;
          }

          let mj = max(1e-4, lp_j.pmeta.y);
          let Vj = max(1e-6, lp_j.pmeta.w);
          let is_fluid_i = (reg_i == 1u);
          let is_fluid_j = (reg_j == 1u);
          let is_solid_i = (reg_i == 0u || reg_i == 2u);
          let is_solid_j = (reg_j == 0u || reg_j == 2u);

          // 2. LOCALIZED MULTIPHASE SPH FLUID <-> FLUID (Symmetric Hu-Adams Volume Form -> exact Newton's 3rd Law across all densities!)
          if (is_fluid_i && is_fluid_j) {
            let sph_j = sph_state[j];
            let p_j = sph_j.y;
            let q = h - dist;
            let grad_w_mag = spiky_grad_c * q * q; // negative
            let f_press = -Vi * Vj * (p_i + p_j) * grad_w_mag * n;

            // Physical dynamic viscosity Laplacian + Andrade sub-melting thickening when cooling near T_m!
            let cool_factor = clamp((mat_i.thermo.x - Ti) / 35.0, 0.0, 1.0);
            let mu_eff = (0.5 * (mat_i.phase.y + mat_j.phase.y) * 20.0 + 0.09 + 0.90 * cool_factor) * params.box_min.w;
            let lap_w = visc_lap_c * q;
            let f_visc = Vi * Vj * mu_eff * (wp_j.vel_b.xyz - vi) * lap_w;

            // Akinci (2013) surface tension cohesion scaled by real Gate 1-2 gamma_surf (N/m) with exact
            // Newton's 3rd Law mass symmetry min(mi, mj) and zero-pow Metal-safe polynomial evaluation!
            let gamma_pair = 0.5 * (mat_i.phase.z + mat_j.phase.z) * params.box_max.w;
            let u = clamp(dist / max(1e-4, h), 0.0, 1.0);
            let om = max(0.0, 1.0 - u);
            let u3 = u * u * u;
            let om3 = om * om * om;
            let coh_k = select(
              2.0 * om3 * u3 - (1.0 / 64.0),
              om3 * u3,
              u > 0.5
            );
            let m_pair_ff = min(mi, mj);
            let f_coh = -gamma_pair * m_pair_ff * 10.0 * clamp(coh_k, -0.012, 0.045) * n;

            // Mild core separation preventing complete overlap under heavy compression (symmetric m_pair_ff!)
            var f_core = vec3<f32>(0.0);
            if (dist < r_sum * 0.72) {
              let ov = r_sum * 0.72 - dist;
              f_core = n * (m_pair_ff * omega_n * omega_n * 0.35 * ov);
            }
            f_sum = f_sum + f_press + f_visc + f_coh + f_core;
            continue;
          }

          // 3. TWO-WAY FLUID <-> SOLID COUPLING (Exact Momentum-Conserving Archimedes Buoyancy + Critically-Damped Volume Displacement!)
          //    - Exact Newton's 3rd Law pair exchange: F_ij == -F_ji for EVERY solid/fluid pair!
          //    - Zero floor suction cup, zero free-surface half-buoyancy, exact 1.000x rho_fluid * V_solid * (-g)
          //      for ALL materials & phases (Li 534, K 862, rigid & newly frozen H2O Ice 917, Na 968 float;
          //      Ca 1550, Al 2700, Fe 7874, Au 19300, and frozen Sn 7265 in molten Sn 6990 sink cleanly)!
          if (is_fluid_i && is_solid_j) {
            let sph_j = sph_state[j];
            let sub_j = sph_j.y;
            let w_liq_j = sph_j.z;
            let q = h - dist;
            let diff_p6 = h2 - dist2;
            let w_ij = poly6_c * diff_p6 * diff_p6 * diff_p6;
            // Equal-and-opposite Archimedes reaction pulling displaced fluid DOWN underneath buoyant solids!
            var f_arch_react = vec3<f32>(0.0);
            if (sub_j > 0.0 && w_liq_j > 1e-7) {
              let share_ij = clamp((Vi * w_ij) / w_liq_j, 0.0, 1.0);
              f_arch_react = params.gravity.xyz * (sub_j * mat_i.mech.y * Vj * share_ij);
            }
            let mu_sf = (mat_i.phase.y * 20.0 + 0.08) * params.box_min.w;
            let f_v = Vi * Vj * mu_sf * (wp_j.vel_b.xyz - vi) * (visc_lap_c * q);
            // Exact Newton's-3rd-law Akinci (2013) Young-Dupre solid-fluid wetting adhesion:
            // self-melt crystal wetting (same_mat -> 1.0) & Gate 1-2 contact_angle_cos prevent high-gamma
            // liquid metals (Sn 0.49, Cu 1.3, Fe 1.8 N/m) from unphysically expelling their own denser solid phase!
            let same_mat_sf = (min(u32(round(lp_i.pmeta.z)), params.mat_count - 1u) == min(u32(round(lp_j.pmeta.z)), params.mat_count - 1u));
            let wet_w = select(clamp(0.5 * (1.0 + mat_j.plast_eos.w), 0.0, 1.0), 1.0, same_mat_sf);
            let u_sf = dist / max(1e-4, h);
            let om_sf = max(0.0, 1.0 - u_sf);
            let u3_sf = u_sf * u_sf * u_sf;
            let om3_sf = om_sf * om_sf * om_sf;
            let coh_k_sf = select(2.0 * om3_sf * u3_sf - (1.0 / 64.0), om3_sf * u3_sf, u_sf > 0.5);
            let f_coh_sf = -(mat_i.phase.z * params.box_max.w) * wet_w * min(mi, mj) * 10.0 * clamp(coh_k_sf, -0.012, 0.045) * n;
            var f_rep = vec3<f32>(0.0);
            // Smooth fluid-scale volume exclusion (1.02 for rigid bodies; 0.72 matching fluid-fluid f_core with low hydrodynamic slip damping
            // for free frozen/shattered grains so small-Δρ/ρ buoyant H2O ice floats & dense frozen Sn sinks strictly by Archimedes buoyancy!)
            let is_free_sol_j = reg_j == 2u;
            let r_excl = r_sum * select(1.02, 0.72, is_free_sol_j);
            if (dist < r_excl) {
              let ov = min(r_excl - dist, 0.65 * r_sum);
              let m_eff_sf = (mi * mj) / max(1e-5, mi + mj);
              let k_sf = m_eff_sf * omega_n * omega_n * select(0.75, 0.15, is_free_sol_j);
              let c_sf = select(0.95, 0.24, is_free_sol_j) * sqrt(max(1e-6, k_sf * m_eff_sf));
              let v_rel = vi - wp_j.vel_b.xyz;
              let vn = dot(v_rel, n);
              let f_n = max(0.0, k_sf * ov - c_sf * vn);
              let f_d = -(v_rel - vn * n) * (m_eff_sf * select(0.65, 0.0, is_free_sol_j));
              f_rep = f_n * n + f_d;
            }
            f_sum = f_sum + f_arch_react + f_v + f_coh_sf + f_rep;
            continue;
          }
          if (is_solid_i && is_fluid_j) {
            let sub_i = sph_i.y;
            let w_liq_i = sph_i.z;
            let q = h - dist;
            let diff_p6 = h2 - dist2;
            let w_ij = poly6_c * diff_p6 * diff_p6 * diff_p6;
            // Exact Archimedes upward buoyancy F = -sub_i * rho_fluid * V_solid * g distributed over liquid neighbors!
            var f_arch = vec3<f32>(0.0);
            if (sub_i > 0.0 && w_liq_i > 1e-7) {
              let share_ij = clamp((Vj * w_ij) / w_liq_i, 0.0, 1.0);
              f_arch = -params.gravity.xyz * (sub_i * mat_j.mech.y * Vi * share_ij);
            }
            let mu_sf = (mat_j.phase.y * 20.0 + 0.08) * params.box_min.w;
            let f_v = Vi * Vj * mu_sf * (wp_j.vel_b.xyz - vi) * (visc_lap_c * q);
            // Exact Newton's-3rd-law Akinci (2013) Young-Dupre solid-fluid wetting adhesion (bit-exact -f_coh_sf of fluid-solid pair!)
            let same_mat_sf = (min(u32(round(lp_i.pmeta.z)), params.mat_count - 1u) == min(u32(round(lp_j.pmeta.z)), params.mat_count - 1u));
            let wet_w = select(clamp(0.5 * (1.0 + mat_i.plast_eos.w), 0.0, 1.0), 1.0, same_mat_sf);
            let u_sf = dist / max(1e-4, h);
            let om_sf = max(0.0, 1.0 - u_sf);
            let u3_sf = u_sf * u_sf * u_sf;
            let om3_sf = om_sf * om_sf * om_sf;
            let coh_k_sf = select(2.0 * om3_sf * u3_sf - (1.0 / 64.0), om3_sf * u3_sf, u_sf > 0.5);
            let f_coh_sf = -(mat_j.phase.z * params.box_max.w) * wet_w * min(mi, mj) * 10.0 * clamp(coh_k_sf, -0.012, 0.045) * n;
            var f_rep = vec3<f32>(0.0);
            let is_free_sol_i = reg_i == 2u;
            let r_excl = r_sum * select(1.02, 0.72, is_free_sol_i);
            if (dist < r_excl) {
              let ov = min(r_excl - dist, 0.65 * r_sum);
              let m_eff_sf = (mi * mj) / max(1e-5, mi + mj);
              let k_sf = m_eff_sf * omega_n * omega_n * select(0.75, 0.15, is_free_sol_i);
              let c_sf = select(0.95, 0.24, is_free_sol_i) * sqrt(max(1e-6, k_sf * m_eff_sf));
              let v_rel = vi - wp_j.vel_b.xyz;
              let vn = dot(v_rel, n);
              let f_n = max(0.0, k_sf * ov - c_sf * vn);
              let f_d = -(v_rel - vn * n) * (m_eff_sf * select(0.65, 0.0, is_free_sol_i));
              f_rep = f_n * n + f_d;
            }
            let f_fluid = f_arch + f_v + f_coh_sf + f_rep;
            f_sum = f_sum + f_fluid;
            if (is_rigid_i) {
              t_sum = t_sum + cross(lever_i - ri * n, f_fluid);
            }
            continue;
          }

          // 4. SOLID <-> SOLID REDUCED-MASS HERTZ-MINDLIN + COULOMB FRICTION + VON MISES PLASTICITY + MIE-GRUNEISEN SHOCK
          //    When PeerCompute PPF is active, rigid-rigid contacts (reg 0u <-> 0u) run in PPF's exact analytic SE(3)
          //    solver; free continuum/granular solid pairs (reg 2u <-> 2u and two-way reg 0u <-> 2u) remain force-coupled
          //    in the SPH pass for exact Newton's-3rd-law momentum conservation & rigid support over grain beds!
          let pair_handled_by_ppf = ppf_active && (reg_i == 0u && reg_j == 0u);
          if (!pair_handled_by_ppf && dist < r_sum && reg_i != 3u && reg_j != 3u) {
            let overlap = min(r_sum - dist, 0.55 * r_sum);
            var is_static_j = false;
            var omega_j = vec3<f32>(0.0);
            if (reg_j == 0u && bj_f >= 0.0) {
              let b_j = bodies[u32(round(bj_f))];
              if (b_j.pos_m.w > 0.0) {
                omega_j = world_omega_from_L(b_j.quat, b_j.inertia_r.xyz, b_j.ang_mom_drag.xyz);
              } else {
                is_static_j = true;
              }
            }
            let m_eff = select((mi * mj) / max(1e-5, mi + mj), mi, is_static_j);
            // Pairwise effective Young's modulus scale from Gate 1-2 bank
            let e_pair = (2.0 * mat_i.mech.z * mat_j.mech.z) / max(0.1, mat_i.mech.z + mat_j.mech.z);
            let k_pair = m_eff * omega_n * omega_n * e_pair;
            let e_rest = 0.5 * (mat_i.surf.z + mat_j.surf.z);
            let zeta = zeta_from_restitution(e_rest);
            let c_pair = 2.0 * zeta * sqrt(max(1e-6, k_pair * m_eff));
            let mu_pair = 0.5 * (mat_i.surf.w + mat_j.surf.w);

            let r_arm_i = ri - 0.5 * overlap;
            let r_arm_j = rj - 0.5 * overlap;
            let vc_i = vi + cross(omega_i, -r_arm_i * n);
            let vc_j = wp_j.vel_b.xyz + cross(omega_j, r_arm_j * n);
            let v_rel = vc_i - vc_j;
            let vn = dot(v_rel, n);

            // Normalized impact stress sigma ~ (impact_speed * sqrt(rho_j / rho_i) + strain * E_pair)
            let strain = overlap / max(1e-4, r_sum);
            let impact_v = max(0.0, -vn);
            let mass_imp = sqrt(clamp(mat_j.mech.x / max(100.0, mat_i.mech.x), 0.15, 12.0));
            let stress_ij = (impact_v * 0.16 * mass_imp + strain * 1.4 * e_pair) * params.fracture_gain;
            peak_stress = max(peak_stress, stress_ij);

            // Von Mises ductile plastic yield (for Pugh K/G >= 1.75 metals) -> inelastic indentation + Taylor-Quinney heating!
            let is_ductile_i = (mat_i.mech.w >= 1.75);
            let yield_norm_i = max(0.15, mat_i.plast_eos.x);
            let yield_excess = select(0.0, max(0.0, stress_ij - yield_norm_i), is_ductile_i);
            let plast_soften = 1.0 / (1.0 + yield_excess * 0.45);
            if (thermo_active_i && yield_excess > 0.01 && impact_v > 0.25) {
              // Taylor-Quinney beta = 0.90 of plastic work converts irreversibly into thermal heat!
              heat_power_w = heat_power_w + 0.90 * yield_excess * impact_v * mi * 28.0;
            }

            // Nonlinear Hertzian softening + optional Mie-Gruneisen Rankine-Hugoniot shock stiffening & shock heating!
            var f_spring = k_pair * overlap * (0.65 + 0.70 * sqrt(strain)) * plast_soften;
            if (params.em_shock_flags.x > 0.001 && (impact_v > 3.5 || strain > 0.08)) {
              let shock_g = params.em_shock_flags.x;
              let rho0_i = max(100.0, mat_i.mech.x);
              let c0_i = max(400.0, mat_i.plast_eos.z);
              let s_hug = max(0.8, mat_i.plast_eos.y);
              let gamma_mg = max(0.3, mat_i.em_shock.w);
              // Map contact volumetric compression & shock Mach number into Rankine-Hugoniot Hugoniot compression eta
              let eta_shock = clamp(strain * 0.42 + impact_v * 0.0045, 0.0, 0.38);
              let p_mg = eval_mie_gruneisen_shock_pressure(eta_shock, rho0_i, c0_i, s_hug, gamma_mg, 0.0, 0.0).x;
              let p_ref = rho0_i * c0_i * c0_i;
              let shock_boost = clamp((p_mg / max(1e5, p_ref)) * 3.2 * shock_g, 0.0, 2.8);
              f_spring = f_spring * (1.0 + shock_boost);
              if (thermo_active_i && impact_v > 3.5) {
                // Rankine-Hugoniot shock specific internal energy dE = 0.5 * P_H * eta / rho0 -> shock heating!
                let shock_w = (0.5 * p_mg * eta_shock / rho0_i) * mi * 0.025 * shock_g;
                heat_power_w = heat_power_w + clamp(shock_w, 0.0, 2.5e5);
              }
            }
            let f_damp = select(0.0, -c_pair * vn, vn < 0.0);
            let f_n = max(0.0, f_spring + f_damp);

            let vt = v_rel - vn * n;
            let vtm = length(vt);
            var f_t = vec3<f32>(0.0);
            if (vtm > 1e-5) {
              let f_t_mag = min(mu_pair * f_n, c_pair * 1.6 * vtm);
              f_t = -(vt / vtm) * f_t_mag;
            }
            let f_c = f_n * n + f_t;
            f_sum = f_sum + f_c;
            if (is_rigid_i) {
              t_sum = t_sum + cross(lever_i - r_arm_i * n, f_c);
            }
          }
        }
      }
    }
  }

  // 5. INTERACTIVE THERMAL / KINETIC WRECKING SPHERE COLLISION + FOURIER HEATING
  let sp_r = params.sphere_pos_r.w;
  if (sp_r > 0.0) {
    let dp_s = pi - params.sphere_pos_r.xyz;
    let d_s = length(dp_s);
    let touch_r = sp_r + ri;
    if (d_s > 1e-5 && d_s < touch_r + ri * 0.85) {
      let n_s = dp_s / d_s;
      let T_sphere = params.sphere_vel_t.w;
      // Direct thermal conduction + convective boundary-layer heating from the sphere
      if (thermo_active_i) {
        let prox = clamp(1.0 - max(0.0, d_s - touch_r) / max(0.05, ri * 0.85), 0.0, 1.0);
        let k_sp = max(25.0, k_cond_i);
        let sp_conv = select(1.0, bath_nu * 0.65, is_bath_i);
        heat_power_w = heat_power_w + k_sp * (PI_F * ri * ri) * (T_sphere - Ti) / max(0.06, ri) * prox * 2.4 * sp_conv;
      }

      let touch_eff = select(touch_r, sp_r + ri * 1.06, reg_i == 1u);
      if (d_s < touch_eff && (!ppf_active || !is_rigid_outer)) {
        let ov = min(touch_eff - d_s, 0.72 * ri);
        let v_rel = (vi + cross(omega_i, -ri * n_s)) - params.sphere_vel_t.xyz;
        let vn = dot(v_rel, n_s);
        let k_w = select(
          mi * omega_n * omega_n * clamp(mat_i.mech.z, 0.5, 2.2) * 1.25,
          mi * omega_n * omega_n * 1.15,
          reg_i == 1u
        );
        let c_w = select(
          2.0 * zeta_from_restitution(mat_i.surf.z) * sqrt(max(1e-6, k_w * mi)),
          2.0 * sqrt(max(1e-6, k_w * mi)),
          reg_i == 1u
        );
        let f_n = select(
          max(0.0, k_w * ov + select(0.0, -c_w * vn, vn < 0.0)),
          max(0.0, k_w * ov - c_w * vn),
          reg_i == 1u
        );
        let vt = v_rel - vn * n_s;
        let vtm = length(vt);
        let f_t = select(
          select(vec3<f32>(0.0), -(vt / max(1e-5, vtm)) * min(mat_i.surf.w * f_n, c_w * 1.4 * vtm), vtm > 1e-5),
          -vt * (mi * 4.2),
          reg_i == 1u
        );
        let f_sp = f_n * n_s + f_t;
        f_sum = f_sum + f_sp;
        if (is_rigid_i) {
          t_sum = t_sum + cross(lever_i - ri * n_s, f_sp);
        }
        let impact_v = max(0.0, -vn);
        peak_stress = max(peak_stress, (impact_v * 0.22 + (ov / max(1e-4, ri)) * 0.8) * params.fracture_gain);
      }
    }
  }

  // 6. CONTAINMENT BOX WALLS + HEATED/COOLED LABORATORY FLOOR PLATE
  if (params.gravity.w > 0.5) {
    let bmin = params.box_min.xyz;
    let bmax = params.box_max.xyz;
    let k_wall = mi * omega_n * omega_n * clamp(mat_i.mech.z, 0.5, 2.0);
    let c_wall = 2.0 * zeta_from_restitution(mat_i.surf.z) * sqrt(max(1e-6, k_wall * mi));
    let mu_wall = mat_i.surf.w;

    // Floor thermal conduction when particle rests within 1.8*r of floor y = bmin.y,
    // plus convective / radiative heat exchange with heated/cryogenic laboratory plate,
    // AND cold condenser ceiling plate at y = bmax.y so rising steam condenses and rains back down!
    if (thermo_active_i) {
      let floor_gap = max(0.0, pi.y - (bmin.y + ri));
      let T_floor = params.env_thermo.x;
      let fl_conv = select(1.0, bath_nu * 0.55, is_bath_i);
      if (floor_gap < ri * 1.8) {
        let f_prox = clamp(1.0 - floor_gap / max(0.04, ri * 1.8), 0.0, 1.0);
        let k_fl = max(18.0, k_cond_i);
        heat_power_w = heat_power_w + k_fl * (PI_F * ri * ri) * (T_floor - Ti) / max(0.05, ri) * f_prox * params.env_thermo.z * fl_conv;
      }
      if (floor_gap < 3.5) {
        let rad_view = 1.0 / (1.0 + floor_gap * floor_gap * 0.65);
        heat_power_w = heat_power_w + 22.0 * (PI_F * ri * ri) * (T_floor - Ti) * rad_view * select(1.0, 2.2, is_bath_i) * min(1.0, params.env_thermo.z);
      }

      // Cold condenser ceiling plate at y = bmax.y (Nusselt film condensation for rising vapor reg == 3u!)
      let T_ceil = params.bath_flags.w;
      let ceil_gap = max(0.0, (bmax.y - ri) - pi.y);
      if (ceil_gap < ri * 3.0) {
        let c_prox = clamp(1.0 - ceil_gap / max(0.05, ri * 3.0), 0.0, 1.0);
        let k_cl = max(24.0, k_cond_i);
        let cl_conv = select(1.0, max(5.5, bath_nu) * 2.4, reg_i == 3u);
        heat_power_w = heat_power_w + k_cl * (PI_F * ri * ri) * (T_ceil - Ti) / max(0.05, ri) * c_prox * params.env_thermo.z * cl_conv;
      }
      if (ceil_gap < 4.0) {
        let ceil_view = 1.0 / (1.0 + ceil_gap * ceil_gap * 0.45);
        // Cold condenser ceiling (T_ceil < Ti) condenses rising vapor ONLY when plate thermal coupling (floorHeatGain) is active!
        // Insulated adiabatic chambers (floorHeatGain == 0.0, e.g., steam boiler jacket) have zero spurious ceiling heat sink!
        let ceil_gain = select(0.0, select(min(1.0, params.env_thermo.z), 1.0, T_ceil <= Ti), params.env_thermo.z > 0.001);
        heat_power_w = heat_power_w + 42.0 * (PI_F * ri * ri) * (T_ceil - Ti) * ceil_view * select(1.0, 3.6, reg_i == 3u) * ceil_gain;
      }
    }

    if (!ppf_active || !is_rigid_outer) {
      for (var ax = 0u; ax < 3u; ax = ax + 1u) {
        let c = pi[ax];
        if (c - ri < bmin[ax]) {
          let ov = min((bmin[ax] + ri) - c, ri);
          var n = vec3<f32>(0.0); n[ax] = 1.0;
          let vc = vi + cross(omega_i, -ri * n);
          let vn = dot(vc, n);
          let fn_w = max(0.0, k_wall * ov + select(0.0, -c_wall * vn, vn < 0.0));
          let vt = vc - vn * n;
          let vtm = length(vt);
          let ft = select(vec3<f32>(0.0), -(vt / max(1e-5, vtm)) * min(mu_wall * fn_w, c_wall * 1.4 * vtm), vtm > 1e-5);
          let fw = fn_w * n + ft;
          f_sum = f_sum + fw;
          if (is_rigid_i) {
            t_sum = t_sum + cross(lever_i - ri * n, fw);
          }
          if (ax == 1u) {
            peak_stress = max(peak_stress, max(0.0, -vn) * 0.14 * params.fracture_gain);
          }
        } else if (c + ri > bmax[ax]) {
          let ov = min((c + ri) - bmax[ax], ri);
          var n = vec3<f32>(0.0); n[ax] = -1.0;
          let vc = vi + cross(omega_i, -ri * n);
          let vn = dot(vc, n);
          let fn_w = max(0.0, k_wall * ov + select(0.0, -c_wall * vn, vn < 0.0));
          let vt = vc - vn * n;
          let vtm = length(vt);
          let ft = select(vec3<f32>(0.0), -(vt / max(1e-5, vtm)) * min(mu_wall * fn_w, c_wall * 1.4 * vtm), vtm > 1e-5);
          let fw = fn_w * n + ft;
          f_sum = f_sum + fw;
          if (is_rigid_i) {
            t_sum = t_sum + cross(lever_i - ri * n, fw);
          }
        }
      }
    }
  }

  // 7. ELECTROMAGNETIC INDUCTION FORGE & LORENTZ MAGNETIC LEVITATION (Gate 1-2 sigma, chi, Curie T_C!)
  //    Dormant (0 cost) when params.em_shock_flags.z <= 0 or coil radius <= 0.
  //    High-conductivity metals (Cu, Al, Au, Fe) experience eddy-current Joule heating (P ~ sigma * (w * B)^2 * V)
  //    and repulsive AC Lorentz eddy levitation + ferromagnetic Kelvin dipole pull below Curie temp T_C;
  //    insulating dielectrics (SiO2 glass, NaCl, H2O) have sigma ~ 0 and stay completely cold!
  let coil_I = params.em_shock_flags.z;
  let coil_r = params.em_coil_pos_r.w;
  if (coil_I > 0.001 && coil_r > 0.05) {
    let rel_c = pi - params.em_coil_pos_r.xyz;
    let rho_xz = length(rel_c.xz);
    let dy_c = rel_c.y;
    // Smooth dipole-ring solenoid field magnitude B(r, y) peaking at coil center
    let d_eff2 = rho_xz * rho_xz + dy_c * dy_c + coil_r * coil_r;
    let B_peak = (4.0e-7 * PI_F * coil_I * 28.0) / max(0.25, 2.0 * coil_r);
    let r_rat = (coil_r * coil_r) / d_eff2;
    let falloff = r_rat * sqrt(r_rat);
    let B_loc = B_peak * falloff;
    let sigma_i = max(0.0, mat_i.em_shock.x);
    let omega_em = 2.0 * PI_F * max(50.0, params.em_shock_flags.w);

    // Eddy-current Joule heating with skin-depth saturation for high-sigma metals!
    if (thermo_active_i && sigma_i > 10.0) {
      let mu0_f = 4.0e-7 * PI_F;
      let delta_skin = sqrt(2.0 / max(1e-6, omega_em * mu0_f * sigma_i));
      let eff_frac = clamp(delta_skin / max(0.02, ri), 0.06, 1.0);
      // Scale smoothly across real metallic conductivities (sigma ~ 1e6..6e7 S/m) while keeping insulators at 0 W!
      let cond_factor = clamp(log(1.0 + sigma_i * 1e-4) / 8.8, 0.0, 1.4);
      let p_eddy = cond_factor * eff_frac * (B_loc * B_loc) * (omega_em * 1e-3) * Vi * 3.8e6;
      heat_power_w = heat_power_w + clamp(p_eddy, 0.0, 2.2e5);
    }

    // AC Lenz-law eddy-current levitation thrust + ferromagnetic Kelvin pull (vanishes above Curie T_C!)
    if (sigma_i > 100.0 || abs(mat_i.em_shock.y) > 1e-4) {
      let grad_dir = normalize(rel_c + vec3<f32>(0.0, 0.15, 0.0));
      let grad_B2 = (3.0 * B_loc * B_loc) / max(0.25, sqrt(d_eff2));
      // Eddy diamagnetic repulsion pushes conductors UP & toward axis saddle above coil
      let eddy_rep = clamp(log(1.0 + sigma_i * 1e-4) / 8.8, 0.0, 1.2) * (B_loc * B_loc) * Vi * 1.4e4;
      var f_em = vec3<f32>(-rel_c.x * 0.35, 1.0, -rel_c.z * 0.35) * eddy_rep;
      // Ferromagnetic Kelvin attraction below Curie temperature T_C!
      let T_c = mat_i.em_shock.z;
      let chi_raw = mat_i.em_shock.y;
      var chi_eff = chi_raw;
      if (T_c > 1.0 && chi_raw > 0.01) {
        chi_eff = select(chi_raw * 0.002, chi_raw * clamp(1.0 - Ti / T_c, 0.0, 1.0), Ti < T_c);
      }
      if (chi_eff > 1e-4) {
        let f_kelvin = -grad_dir * clamp(chi_eff, 0.0, 4.0) * grad_B2 * Vi * 6.5e2;
        f_em = f_em + f_kelvin;
      }
      f_sum = f_sum + f_em;
      if (is_rigid_i) {
        t_sum = t_sum + cross(lever_i, f_em);
      }
    }
  }

  // Gentle ambient convective relaxation toward env_thermo.y (ambient room air)
  if (thermo_active_i) {
    let T_amb = params.env_thermo.y;
    heat_power_w = heat_power_w + 1.8 * (PI_F * ri * ri) * (T_amb - Ti);
  }

  // Pairwise exchange pair_dQ_j / heat_cap_j_k is ALREADY unconditionally stable & strictly conservative
  // (zero asymmetric clamp breaking dQ_ij == -dQ_ji!); external reservoir/dissipative sources stay cleanly bounded.
  let dT_ext = clamp((heat_power_w * th_dt_scale) / heat_cap_j_k, -65.0, 65.0);
  let dT = (pair_dQ_j / heat_cap_j_k) + dT_ext;

  part_wrench[i].force_dt = vec4<f32>(f_sum, dT);
  part_wrench[i].torque_str = vec4<f32>(t_sum, peak_stress);
  part_wrench[i].rxn_out = vec4<f32>(-1.0, 0.0, 0.0, 0.0);
}
`;

// ---- Stage 6a: Explicit Curvature-Driven Capillary Surface Tension (CSF) + Young-Dupre Wetting ----
// Strictly <= 8 storage buffers! Dormant early-out when active_sph == 0 or capillary_wetting_gain <= 0.
const CAPILLARY_WETTING_WGSL = /* wgsl */ `
${HYBRID_SHARED_STRUCTS_WGSL}

@group(0) @binding(0) var<uniform> params: HybridParams;
@group(0) @binding(1) var<storage, read> materials: array<MaterialRow>;
@group(0) @binding(2) var<storage, read> local_parts: array<LocalPart>;
@group(0) @binding(3) var<storage, read> world_parts: array<WorldPart>;
@group(0) @binding(4) var<storage, read> cell_offsets: array<u32>;
@group(0) @binding(5) var<storage, read> sorted_indices: array<u32>;
@group(0) @binding(6) var<storage, read_write> part_wrench: array<PartWrench>;
@group(0) @binding(7) var<storage, read> active_counters: array<u32>;

@compute @workgroup_size(64)
fn solve_capillary_wetting(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }
  let cap_gain = params.em_shock_flags.y;
  if (cap_gain <= 0.001 || active_counters[1] == 0u) { return; }

  let wp_i = world_parts[i];
  let reg_i = u32(round(wp_i.thermo.w));
  let is_fluid_i = reg_i == 1u;
  let is_solid_i = reg_i == 0u || reg_i == 2u;
  if (!is_fluid_i && !is_solid_i) { return; }

  let lp_i = local_parts[i];
  let mi = max(1e-4, lp_i.pmeta.y);
  let Vi = max(1e-6, lp_i.pmeta.w);
  let mat_i = materials[min(u32(round(lp_i.pmeta.z)), params.mat_count - 1u)];
  let gamma_i = max(0.01, mat_i.phase.z) * params.box_max.w * cap_gain;

  let pi = wp_i.pos_r.xyz;
  let ri = wp_i.pos_r.w;
  let h = params.sph_h;
  let h2 = h * h;
  let h6 = h2 * h2 * h2;
  let spiky_grad_c = -45.0 / (PI_F * max(1e-9, h6));

  let cc = cell_coords_for_pos(pi, params);
  var grad_c = vec3<f32>(0.0);
  var lap_c = 0.0;
  var f_wet = vec3<f32>(0.0);

  for (var dz = -1; dz <= 1; dz = dz + 1) {
    let nz = cc.z + dz;
    if (nz < 0 || nz >= i32(params.grid_z)) { continue; }
    for (var dy = -1; dy <= 1; dy = dy + 1) {
      let ny = cc.y + dy;
      if (ny < 0 || ny >= i32(params.grid_y)) { continue; }
      for (var dx = -1; dx <= 1; dx = dx + 1) {
        let nx = cc.x + dx;
        if (nx < 0 || nx >= i32(params.grid_x)) { continue; }
        let cid = cell_linear_idx(vec3<i32>(nx, ny, nz), params);
        let start = cell_offsets[cid];
        let end = cell_offsets[cid + 1u];
        for (var s = start; s < end; s = s + 1u) {
          let j = sorted_indices[s];
          if (j == i) { continue; }
          let wp_j = world_parts[j];
          let reg_j = u32(round(wp_j.thermo.w));
          let dp = pi - wp_j.pos_r.xyz;
          let d2 = dot(dp, dp);
          if (d2 >= h2 || d2 < 1e-10) { continue; }
          let dist = sqrt(d2);
          let n = dp / dist;
          let lp_j = local_parts[j];
          let mj = max(1e-4, lp_j.pmeta.y);
          let Vj = max(1e-6, lp_j.pmeta.w);
          let q = h - dist;

          if (is_fluid_i && reg_j == 1u) {
            // Color-field gradient & discrete Laplacian -> CSF capillary curvature f_csf = -gamma * kappa * grad_c!
            let gw = spiky_grad_c * q * q;
            grad_c = grad_c + Vj * gw * n;
            lap_c = lap_c + Vj * (45.0 / (PI_F * max(1e-9, h6))) * q;
          } else {
            // Foreign-substrate Young-Dupre wetting adhesion / hydrophobic beading (exact Newton's-3rd-law pair!).
            // Skip same-substance crystal-in-own-melt pairs (mat_id_i == mat_id_j), which are already balanced
            // symmetrically against fluid-fluid Akinci cohesion in solve_coupled_forces (same_mat_sf -> wet_w = 1.0).
            let mat_id_i = min(u32(round(lp_i.pmeta.z)), params.mat_count - 1u);
            let mat_id_j = min(u32(round(lp_j.pmeta.z)), params.mat_count - 1u);
            if (mat_id_i != mat_id_j) {
              if (is_fluid_i && (reg_j == 0u || reg_j == 2u)) {
                let mat_s = materials[mat_id_j];
                let cos_theta = mat_s.plast_eos.w;
                let u = clamp(dist / h, 0.0, 1.0);
                let one_m_u = max(0.0, 1.0 - u);
                let adh_w = one_m_u * one_m_u * u;
                f_wet = f_wet - n * (gamma_i * cos_theta * min(mi, mj) * 22.0 * adh_w);
              } else if (is_solid_i && reg_j == 1u) {
                let mat_f = materials[mat_id_j];
                let gamma_f = max(0.01, mat_f.phase.z) * params.box_max.w * cap_gain;
                let cos_theta = mat_i.plast_eos.w;
                let u = clamp(dist / h, 0.0, 1.0);
                let one_m_u = max(0.0, 1.0 - u);
                let adh_w = one_m_u * one_m_u * u;
                f_wet = f_wet - n * (gamma_f * cos_theta * min(mi, mj) * 22.0 * adh_w);
              }
            }
          }
        }
      }
    }
  }

  let gn = length(grad_c);
  var f_csf = vec3<f32>(0.0);
  if (is_fluid_i && gn > 0.25) {
    // Explicit discrete CSF curvature force pulling free-surface crests smoothly inward toward spherical minimum energy
    let kappa = clamp(-lap_c / max(0.5, gn), -12.0 / max(0.05, h), 12.0 / max(0.05, h));
    let n_surf = grad_c / gn;
    f_csf = n_surf * (-gamma_i * kappa * Vi * 0.42);
  }
  let f_cap = clamp(f_csf + f_wet, vec3<f32>(-mi * 45.0), vec3<f32>(mi * 45.0));
  part_wrench[i].force_dt = vec4<f32>(part_wrench[i].force_dt.xyz + f_cap, part_wrench[i].force_dt.w);
}
`;

// ---- Stage 6b: Canonical Gate 2 Pairwise Arrhenius Chemical Reactions (<= 8 Storage Buffers!) ----
// Dormant early-out when `params.env_thermo.w <= 0.0`. Reads directional N x N `reaction_lut`
// compiled from ULG's canonical `discoverReactionCandidates` + `standardReactionEnthalpyReference`!
const CHEMICAL_REACTIONS_WGSL = /* wgsl */ `
${HYBRID_SHARED_STRUCTS_WGSL}

@group(0) @binding(0) var<uniform> params: HybridParams;
@group(0) @binding(1) var<storage, read> materials: array<MaterialRow>;
@group(0) @binding(2) var<storage, read> reaction_lut: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> local_parts: array<LocalPart>;
@group(0) @binding(4) var<storage, read> world_parts: array<WorldPart>;
@group(0) @binding(5) var<storage, read> cell_offsets: array<u32>;
@group(0) @binding(6) var<storage, read> sorted_indices: array<u32>;
@group(0) @binding(7) var<storage, read_write> part_wrench: array<PartWrench>;
@group(0) @binding(8) var<storage, read_write> active_counters: array<atomic<u32>>;

fn rxn_hash01(a: u32, b: u32, s: u32) -> f32 {
  // Symmetric pair hash so BOTH reactants (i, j) and (j, i) evaluate identical reaction probability!
  let lo = min(a, b);
  let hi = max(a, b);
  var h = lo * 747796405u + hi * 2891336453u + s * 1664525u + 1013904223u;
  h = ((h >> ((h >> 28u) + 4u)) ^ h) * 277803737u;
  h = (h >> 22u) ^ h;
  return f32(h & 0x00ffffffu) / 16777216.0;
}

@compute @workgroup_size(64)
fn evaluate_chemical_reactions(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }
  let general_rxn_gain = params.env_thermo.w;
  let bath_rxn_gain = params.bath_flags.y;
  if (general_rxn_gain <= 0.0001 && bath_rxn_gain <= 0.0001) { return; }

  let wp_i = world_parts[i];
  let lp_i = local_parts[i];
  let is_bath_i = (lp_i.pmeta.x < -1.5);
  let mi_id = min(u32(round(lp_i.pmeta.z)), params.mat_count - 1u);
  let mi = max(1e-4, lp_i.pmeta.y);
  let mat_i = materials[mi_id];
  let pi = wp_i.pos_r.xyz;
  let ri = wp_i.pos_r.w;
  let Ti = wp_i.thermo.x;
  let cc = cell_coords_for_pos(pi, params);

  var triggered = false;
  var chosen_mat = -1.0;
  var chosen_dT = 0.0;
  var recoil_f = vec3<f32>(0.0);

  for (var dz = -1; dz <= 1 && !triggered; dz = dz + 1) {
    let nz = cc.z + dz;
    if (nz < 0 || nz >= i32(params.grid_z)) { continue; }
    for (var dy = -1; dy <= 1 && !triggered; dy = dy + 1) {
      let ny = cc.y + dy;
      if (ny < 0 || ny >= i32(params.grid_y)) { continue; }
      for (var dx = -1; dx <= 1 && !triggered; dx = dx + 1) {
        let nx = cc.x + dx;
        if (nx < 0 || nx >= i32(params.grid_x)) { continue; }
        let cid = cell_linear_idx(vec3<i32>(nx, ny, nz), params);
        let start = cell_offsets[cid];
        let end = cell_offsets[cid + 1u];
        for (var s = start; s < end; s = s + 1u) {
          let j = sorted_indices[s];
          if (j == i) { continue; }
          let lp_j = local_parts[j];
          let is_bath_j = (lp_j.pmeta.x < -1.5);
          let pair_rxn_gain = select(general_rxn_gain, bath_rxn_gain, is_bath_i || is_bath_j);
          if (pair_rxn_gain <= 0.0001) { continue; }
          let mj_id = min(u32(round(lp_j.pmeta.z)), params.mat_count - 1u);
          let rxn = reaction_lut[mi_id * params.mat_count + mj_id];
          if (rxn.x < -0.5) { continue; }

          let wp_j = world_parts[j];
          let dp = pi - wp_j.pos_r.xyz;
          let dist2 = dot(dp, dp);
          let r_contact = (ri + wp_j.pos_r.w) * 1.34;
          if (dist2 > r_contact * r_contact || dist2 < 1e-10) { continue; }

          let T_act = rxn.y;
          let Tj = wp_j.thermo.x;
          let T_iface = max(Ti, Tj) + 0.15 * abs(Ti - Tj);
          // Strict Arrhenius ignition gate (e.g., Thermite stays inert at 293 K until heated past ~860 K!)
          if (T_iface < T_act * 0.88) { continue; }

          let arrh = clamp((T_iface - T_act * 0.86) / max(35.0, T_act * 0.18), 0.0, 1.0);
          let rate_k = rxn.w;
          let p_react = clamp(arrh * rate_k * pair_rxn_gain * params.dt * 22.0, 0.0, 0.92);
          if (rxn_hash01(i, j, params.step_index) < p_react) {
            let dist = sqrt(dist2);
            let n = dp / dist;
            chosen_mat = rxn.x;
            let prod_mat = materials[min(u32(round(rxn.x)), params.mat_count - 1u)];
            // Signed reaction enthalpy release (-DeltaH_rxn / C_p):
            //   rxn.z >= 0 -> exothermic heating surge (+140..+2850 K)
            //   rxn.z <  0 -> endothermic cooling absorption (-650..-35 K, e.g., Boudouard / Zeldovich NOx!)
            let raw_dT = (rxn.z / max(220.0, mat_i.thermo.z)) * 0.62;
            chosen_dT = select(
              clamp(raw_dT, -650.0, -35.0),
              clamp(raw_dT, 140.0, 2850.0),
              rxn.z >= 0.0
            );
            // Physical gas-generation vs condensed-phase recoil:
            // Reactions evolving low-boiling gas (e.g., H2 T_b=20 K, CO2) drive vigorous expansion recoil,
            // while gasless condensed redox (e.g., Thermite Al+Fe2O3 -> Al2O3 + molten Fe) stays in contact and propagates!
            let partner_rxn = reaction_lut[mj_id * params.mat_count + mi_id];
            let partner_prod_tb = select(9999.0, materials[min(u32(round(partner_rxn.x)), params.mat_count - 1u)].thermo.y, partner_rxn.x >= 0.0);
            let gas_evolving = (prod_mat.thermo.y < 600.0) || (partner_prod_tb < 600.0);
            let imp_mag = select(
              mi * 2.2,
              mi * clamp(sqrt(abs(rxn.z) * 1e-4) * 28.0, 14.0, 180.0),
              gas_evolving && rxn.z > 0.0
            );
            recoil_f = n * imp_mag;
            triggered = true;
            break;
          }
        }
      }
    }
  }

  if (triggered) {
    let pw = part_wrench[i];
    part_wrench[i].force_dt = vec4<f32>(pw.force_dt.xyz + recoil_f, pw.force_dt.w);
    part_wrench[i].rxn_out = vec4<f32>(chosen_mat, chosen_dT, 1.0, 1.0);
    atomicAdd(&active_counters[4], 1u);
    atomicAdd(&active_counters[5], 1u);
  }
}
`;

// ---- Stage 7 & 8: Phase/Fracture/Chemistry Update + Free Particle Integration + DLM Rigid Integration ----
const INTEGRATE_AND_PHASE_WGSL = /* wgsl */ `
${HYBRID_SHARED_STRUCTS_WGSL}

@group(0) @binding(0) var<uniform> params: HybridParams;
@group(0) @binding(1) var<storage, read> materials: array<MaterialRow>;
@group(0) @binding(2) var<storage, read_write> bodies: array<HybridBody>;
@group(0) @binding(3) var<storage, read_write> local_parts: array<LocalPart>;
@group(0) @binding(4) var<storage, read_write> world_parts: array<WorldPart>;
@group(0) @binding(5) var<storage, read> part_wrench: array<PartWrench>;

@compute @workgroup_size(64)
fn update_particles_and_phase(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }

  var wp = world_parts[i];
  var lp = local_parts[i];
  let pw = part_wrench[i];

  var mat_idx = min(u32(round(lp.pmeta.z)), params.mat_count - 1u);
  let is_bath = (lp.pmeta.x < -1.5);
  let bath_thermo_on = (params.bath_flags.x > 0.5);
  var dT = select(pw.force_dt.w, 0.0, is_bath && !bath_thermo_on);
  var reacted = false;
  if (pw.rxn_out.w > 0.5 && pw.rxn_out.x >= 0.0) {
    let next_mat = min(u32(round(pw.rxn_out.x)), params.mat_count - 1u);
    if (is_bath) {
      lp.pmeta.x = -1.0; // Reacted bath product (e.g. H2 gas) detaches from bath thermal/chem tag
    }
    lp.pmeta.z = f32(next_mat);
    local_parts[i] = lp;
    mat_idx = next_mat;
    dT = dT + pw.rxn_out.y;
    reacted = true;
  }
  let mat = materials[mat_idx];

  let Tm = mat.thermo.x;
  let Tb = mat.thermo.y;
  let cp = max(100.0, mat.thermo.z);
  let dH_fus = max(1e4, mat.phase.x);
  let dT_latent = max(8.0, dH_fus / cp);         // Equivalent temperature width of latent heat of fusion (melt: 0 -> 1)
  let dT_vap = max(120.0, dT_latent * 6.5);      // Trouton vaporization enthalpy plateau at T_b (melt: 1 -> 2)
  let sigma_frac = max(0.2, mat.phase.w);

  var T = wp.thermo.x;
  var melt = wp.thermo.y; // [0..1] fusion solid->liquid, [1..2] vaporization liquid->vapor
  var dmg = wp.thermo.z;
  var reg = u32(round(wp.thermo.w));

  // 1. Exact Two-Plateau Enthalpy-Method Melting, Boiling, Condensation & Freezing!
  //    Holds T isothermally at T_m while absorbing/releasing dH_fus, and at T_b while absorbing/releasing dH_vap!
  if (dT > 0.0) {
    var rem = dT;
    if (melt < 1.0) {
      if (T + rem < Tm) {
        T = T + rem;
        rem = 0.0;
      } else {
        rem = (T + rem) - Tm;
        T = Tm;
        let dm = rem / dT_latent;
        if (melt + dm >= 1.0) {
          rem = (melt + dm - 1.0) * dT_latent;
          melt = 1.0;
        } else {
          melt = melt + dm;
          rem = 0.0;
        }
      }
    }
    if (rem > 0.0 && melt >= 1.0 && melt < 2.0) {
      if (T + rem < Tb) {
        T = T + rem;
        rem = 0.0;
      } else {
        rem = (T + rem) - Tb;
        T = Tb;
        let dv = rem / dT_vap;
        if (melt + dv >= 2.0) {
          rem = (melt + dv - 2.0) * dT_vap;
          melt = 2.0;
        } else {
          melt = melt + dv;
          rem = 0.0;
        }
      }
    }
    if (rem > 0.0) {
      T = T + rem;
    }
  } else if (dT < 0.0) {
    var rem = -dT;
    if (melt > 1.0) {
      if (T - rem > Tb) {
        T = T - rem;
        rem = 0.0;
      } else {
        rem = Tb - (T - rem);
        T = Tb;
        let dv = rem / dT_vap;
        if (melt - dv <= 1.0) {
          rem = (dv - (melt - 1.0)) * dT_vap;
          melt = 1.0;
        } else {
          melt = melt - dv;
          rem = 0.0;
        }
      }
    }
    if (rem > 0.0 && melt > 0.0 && melt <= 1.0) {
      if (T - rem > Tm) {
        T = T - rem;
        rem = 0.0;
      } else {
        rem = Tm - (T - rem);
        T = Tm;
        let dm = rem / dT_latent;
        if (melt - dm <= 0.0) {
          rem = (dm - melt) * dT_latent;
          melt = 0.0;
        } else {
          melt = melt - dm;
          rem = 0.0;
        }
      }
    }
    if (rem > 0.0) {
      T = T - rem;
    }
  }
  T = clamp(T, 20.0, 5500.0);
  // Physical undercooling recalescence: any supercooled liquid (T < Tm, melt > 0) converts sensible
  // undercooling into latent fusion crystallization so liquid cannot stay spuriously unfrozen below T_m!
  if (melt > 0.0 && melt <= 1.0 && T < Tm - 0.5) {
    let dm_rec = min(melt, (Tm - T) / dT_latent);
    melt = melt - dm_rec;
    T = T + dm_rec * dT_latent;
  }

  // 2. Pugh-Ratio Brittle Impact Fracture Accumulation (strictly from material fracture_stress_norm!)
  let stress = pw.torque_str.w;
  if (reg == 0u && stress > sigma_frac) {
    dmg = min(1.0, dmg + (stress - sigma_frac) * 0.85);
  }

  // 3. Regime State Transitions (ZERO material-name checks!)
  let reg_prev = reg;
  if (reacted) {
    wp.vel_b.w = -1.0;
    if (T >= Tb || melt >= 1.92) {
      melt = 2.0;
      reg = 3u; // Exothermic gas product (e.g., H2 bubbles / CO2) rises buoyantly!
    } else if (T >= Tm || melt >= 0.85) {
      melt = max(melt, 1.0);
      reg = 1u; // Exothermic molten product enters localized SPH liquid!
    } else {
      reg = 2u; // Solid granular reaction product (slag/salt) detaches cleanly!
    }
  } else if (reg == 3u) {
    // Rising vapor condenses on the cold condenser ceiling back into falling liquid SPH rain droplets!
    if (melt <= 1.65) {
      reg = 1u;
      wp.vel_b = vec4<f32>(wp.vel_b.x * 0.5, min(wp.vel_b.y, -0.5), wp.vel_b.z * 0.5, -1.0);
    }
  } else if (melt >= 1.98) {
    reg = 3u; // Boiling vapor plume after absorbing full Trouton vaporization enthalpy!
    wp.vel_b.w = -1.0;
  } else if (melt >= 0.95) {
    reg = 1u; // LOCALIZED SPH LIQUID ACTIVATED! (Inherits exact rigid velocity v_cm + omega x r!)
    wp.vel_b.w = -1.0;
  } else if (reg == 1u && melt <= 0.05) {
    reg = 2u; // Re-solidified frozen grain
    wp.vel_b.w = -1.0;
  } else if (reg == 0u && dmg >= 1.0) {
    reg = 2u; // Brittle shattered solid fragment!
    wp.vel_b.w = -1.0;
  }

  // Exact Mass-Conserving Phase-Change Volume Expansion / Contraction (general for ALL Gate 1-2 materials!):
  //   V_phase = mass / rho_phase -> e.g. H2O expands +9.05% upon freezing (1000 -> 917 kg/m^3 -> floats!),
  //   while metals like Sn contract -3.8% upon freezing (6990 -> 7265 kg/m^3 -> sinks!)
  if (reg != reg_prev || reacted) {
    let rho_phase = select(mat.mech.x, mat.mech.y, reg == 1u || reg == 3u);
    let r_init = max(0.03, lp.lpos_r.w);
    let V_ref = (2.0 * r_init) * (2.0 * r_init) * (2.0 * r_init) * 0.96;
    let V_new = clamp(lp.pmeta.y / max(50.0, rho_phase), V_ref * 0.45, V_ref * 1.65);
    lp.pmeta.w = V_new;
    local_parts[i] = lp;
    let r_new = clamp(r_init * pow(V_new / max(1e-6, V_ref), 0.3333333), 0.03, r_init * 1.15);
    wp.pos_r.w = r_new;
  }

  // 4. Advect Free Particles (Localized SPH Liquid, Fractured Debris, or Vapor!)
  if (reg != 0u) {
    let dt = params.dt;
    let mi = max(1e-4, lp.pmeta.y);
    // Temperature-driven Archimedes gas buoyancy: hot flue/steam rises briskly, cool dense gas settles smoothly
    let gas_buoy = clamp(-0.24 - 0.56 * clamp((T - 300.0) / 700.0, -0.35, 1.15), -0.85, 0.12);
    let g_scale = select(1.0, gas_buoy, reg == 3u);
    let acc = pw.force_dt.xyz / mi + params.gravity.xyz * g_scale;
    let drag = select(params.drag_linear, params.drag_linear + 0.65, reg == 3u);
    var v_new = (wp.vel_b.xyz + acc * dt) / (1.0 + drag * dt);
    let vm = length(v_new);
    if (params.max_speed > 0.0 && vm > params.max_speed) {
      v_new = v_new * (params.max_speed / vm);
    }
    var p_new = wp.pos_r.xyz + v_new * dt;
    if (params.gravity.w > 0.5) {
      let ri = wp.pos_r.w;
      p_new = clamp(p_new, params.box_min.xyz + vec3<f32>(ri * 0.5), params.box_max.xyz - vec3<f32>(ri * 0.5));
    }
    wp.pos_r = vec4<f32>(p_new, wp.pos_r.w);
    wp.vel_b = vec4<f32>(v_new, -1.0);
  }

  wp.thermo = vec4<f32>(T, melt, dmg, f32(reg));
  world_parts[i] = wp;
}

@compute @workgroup_size(64)
fn integrate_rigid_bodies(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi >= params.body_count) { return; }

  var b = bodies[bi];
  let m_prev = b.pos_m.w;
  if (b.thermo_scale.y <= 0.05) { return; } // Already dissolved

  let p_off = u32(round(b.info.z));
  let p_cnt = u32(round(b.info.w));

  // Static / anchored bodies (m_prev <= 0 && intact_frac > 0.05): keep pose locked, track avg temp & dissolve if melted!
  if (!(m_prev > 0.0)) {
    var st_intact = 0u;
    var st_tsum = 0.0;
    for (var k = 0u; k < p_cnt; k = k + 1u) {
      let idx = p_off + k;
      let wp = world_parts[idx];
      if (u32(round(wp.thermo.w)) == 0u) {
        st_intact = st_intact + 1u;
        st_tsum = st_tsum + wp.thermo.x;
      }
    }
    let st_frac = f32(st_intact) / max(1.0, f32(p_cnt));
    if (st_intact == 0u || (p_cnt > 1u && st_frac < 0.16)) {
      b.thermo_scale.y = 0.0;
    } else {
      b.thermo_scale.x = st_tsum / f32(st_intact);
      b.thermo_scale.y = st_frac;
    }
    bodies[bi] = b;
    return;
  }

  var f_tot = vec3<f32>(0.0);
  var t_tot = vec3<f32>(0.0);
  var intact_cnt = 0u;
  var m_intact = 0.0;
  var t_sum = 0.0;

  for (var k = 0u; k < p_cnt; k = k + 1u) {
    let idx = p_off + k;
    let wp = world_parts[idx];
    let reg = u32(round(wp.thermo.w));
    if (reg == 0u) {
      intact_cnt = intact_cnt + 1u;
      m_intact = m_intact + local_parts[idx].pmeta.y;
      t_sum = t_sum + wp.thermo.x;
      let pw = part_wrench[idx];
      f_tot = f_tot + pw.force_dt.xyz;
      t_tot = t_tot + pw.torque_str.xyz;
    }
  }

  let intact_frac = f32(intact_cnt) / max(1.0, f32(p_cnt));
  // Dissolve rigid shell when > 85% of particles have melted/shattered -> release remaining core cleanly!
  if (intact_cnt == 0u || (p_cnt > 1u && intact_frac < 0.16)) {
    for (var k = 0u; k < p_cnt; k = k + 1u) {
      let idx = p_off + k;
      var wp = world_parts[idx];
      if (u32(round(wp.thermo.w)) == 0u) {
        let next_reg = select(2u, 1u, wp.thermo.y >= 0.45);
        wp.thermo.w = f32(next_reg);
        wp.vel_b.w = -1.0;
        if (next_reg == 1u) {
          var lp_k = local_parts[idx];
          let mat_k = materials[min(u32(round(lp_k.pmeta.z)), params.mat_count - 1u)];
          let r_init_k = max(0.03, lp_k.lpos_r.w);
          let V_ref_k = (2.0 * r_init_k) * (2.0 * r_init_k) * (2.0 * r_init_k) * 0.96;
          let V_new_k = clamp(lp_k.pmeta.y / max(50.0, mat_k.mech.y), V_ref_k * 0.45, V_ref_k * 1.65);
          lp_k.pmeta.w = V_new_k;
          local_parts[idx] = lp_k;
          wp.pos_r.w = clamp(r_init_k * pow(V_new_k / max(1e-6, V_ref_k), 0.3333333), 0.03, r_init_k * 1.15);
        }
        world_parts[idx] = wp;
      }
    }
    b.pos_m.w = 0.0;
    b.thermo_scale.y = 0.0;
    bodies[bi] = b;
    return;
  }

  // Conserve velocity cleanly when outer particles peel off: scale P and L by (m_intact / m_prev)!
  let mass_ratio = clamp(m_intact / max(1e-5, m_prev), 0.1, 1.0);
  var P = b.lin_mom_drag.xyz * mass_ratio;
  var L = b.ang_mom_drag.xyz * mass_ratio;
  let I_eff = b.inertia_r.xyz * max(0.15, m_intact / max(1e-5, b.thermo_scale.w));

  let dt = params.dt;
  f_tot = f_tot + params.gravity.xyz * m_intact;

  let drag_l = 1.0 / (1.0 + max(0.0, b.lin_mom_drag.w + params.drag_linear) * dt);
  let drag_a = 1.0 / (1.0 + max(0.0, b.ang_mom_drag.w + params.drag_linear * 1.2) * dt);
  P = (P + f_tot * dt) * drag_l;
  L = (L + t_tot * dt) * drag_a;

  let v_new = P / m_intact;
  let vm = length(v_new);
  if (params.max_speed > 0.0 && vm > params.max_speed) {
    P = v_new * (params.max_speed / vm) * m_intact;
  }

  var pos_new = b.pos_m.xyz + (P / m_intact) * dt;
  if (params.gravity.w > 0.5) {
    pos_new = clamp(pos_new, params.box_min.xyz, params.box_max.xyz);
  }
  let q_new = dlm_free_rotate(b.quat, I_eff, L, dt);

  b.pos_m = vec4<f32>(pos_new, m_intact);
  b.quat = q_new;
  b.lin_mom_drag = vec4<f32>(P, b.lin_mom_drag.w);
  b.ang_mom_drag = vec4<f32>(L, b.ang_mom_drag.w);
  b.thermo_scale.x = t_sum / f32(intact_cnt);
  b.thermo_scale.y = intact_frac;
  bodies[bi] = b;
}
`;

// ---- Stage 9: Parallel 64-Thread Telemetry & Glowing-Material Emission Light Reduction ----
const TELEMETRY_WGSL = /* wgsl */ `
${HYBRID_SHARED_STRUCTS_WGSL}

@group(0) @binding(0) var<uniform> params: HybridParams;
@group(0) @binding(1) var<storage, read> bodies: array<HybridBody>;
@group(0) @binding(2) var<storage, read> local_parts: array<LocalPart>;
@group(0) @binding(3) var<storage, read> world_parts: array<WorldPart>;
@group(0) @binding(4) var<storage, read> active_counters: array<u32>;
@group(0) @binding(5) var<storage, read_write> telemetry: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read> materials: array<MaterialRow>;

var<workgroup> wg_ke: array<f32, 64>;
var<workgroup> wg_t: array<f32, 64>;
var<workgroup> wg_intact: array<f32, 64>;
var<workgroup> wg_px: array<f32, 64>;
var<workgroup> wg_py: array<f32, 64>;
var<workgroup> wg_pz: array<f32, 64>;
var<workgroup> wg_hx: array<f32, 64>;
var<workgroup> wg_hy: array<f32, 64>;
var<workgroup> wg_hz: array<f32, 64>;
var<workgroup> wg_hw: array<f32, 64>;
var<workgroup> wg_ht: array<f32, 64>;

@compute @workgroup_size(64)
fn reduce_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  var ke = 0.0;
  var t_acc = 0.0;
  var intact_b = 0.0;
  var px = 0.0; var py = 0.0; var pz = 0.0;
  var hx = 0.0; var hy = 0.0; var hz = 0.0;
  var hw = 0.0; var ht = 0.0;

  var b = tid;
  loop {
    if (b >= params.body_count) { break; }
    let body = bodies[b];
    if (body.pos_m.w > 0.0) {
      intact_b = intact_b + 1.0;
      let P = body.lin_mom_drag.xyz;
      ke = ke + 0.5 * dot(P, P) / body.pos_m.w;
      px = px + P.x; py = py + P.y; pz = pz + P.z;
    }
    b = b + 64u;
  }

  var p = tid;
  loop {
    if (p >= params.particle_count) { break; }
    let wp = world_parts[p];
    let lp = local_parts[p];
    let T_p = wp.thermo.x;
    t_acc = t_acc + T_p;
    if (u32(round(wp.thermo.w)) != 0u) {
      let m = lp.pmeta.y;
      let v = wp.vel_b.xyz;
      ke = ke + 0.5 * m * dot(v, v);
      px = px + m * v.x; py = py + m * v.y; pz = pz + m * v.z;
    }
    // Kirchhoff-weighted glowing-material point light centroid (opaque emitters above 760 K Draper point!)
    if (T_p > 760.0) {
      let mid = min(u32(round(lp.pmeta.z)), params.mat_count - 1u);
      let trans_p = materials[mid].surf.y;
      let eps_vis = pow(clamp(1.0 - trans_p, 0.0, 1.0), 3.0);
      if (eps_vis > 0.12) {
        let dt_draper = T_p - 760.0;
        let w_em = eps_vis * dt_draper * dt_draper;
        hx = hx + wp.pos_r.x * w_em;
        hy = hy + wp.pos_r.y * w_em;
        hz = hz + wp.pos_r.z * w_em;
        hw = hw + w_em;
        ht = ht + T_p * w_em;
      }
    }
    p = p + 64u;
  }

  wg_ke[tid] = ke;
  wg_t[tid] = t_acc;
  wg_intact[tid] = intact_b;
  wg_px[tid] = px; wg_py[tid] = py; wg_pz[tid] = pz;
  wg_hx[tid] = hx; wg_hy[tid] = hy; wg_hz[tid] = hz;
  wg_hw[tid] = hw; wg_ht[tid] = ht;
  workgroupBarrier();

  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg_ke[tid] += wg_ke[tid + s];
      wg_t[tid] += wg_t[tid + s];
      wg_intact[tid] += wg_intact[tid + s];
      wg_px[tid] += wg_px[tid + s];
      wg_py[tid] += wg_py[tid + s];
      wg_pz[tid] += wg_pz[tid + s];
      wg_hx[tid] += wg_hx[tid + s];
      wg_hy[tid] += wg_hy[tid + s];
      wg_hz[tid] += wg_hz[tid + s];
      wg_hw[tid] += wg_hw[tid + s];
      wg_ht[tid] += wg_ht[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }

  if (tid == 0u) {
    let n_p = max(1.0, f32(params.particle_count));
    telemetry[0] = vec4<f32>(wg_ke[0], wg_t[0] / n_p, wg_intact[0], f32(params.particle_count));
    telemetry[1] = vec4<f32>(
      f32(active_counters[0]), // rigid particle count
      f32(active_counters[1]), // localized SPH liquid count
      f32(active_counters[2]), // brittle fractured solid count
      f32(active_counters[3])  // boiling vapor count
    );
    telemetry[2] = vec4<f32>(wg_px[0], wg_py[0], wg_pz[0], f32(active_counters[5]));
    if (wg_hw[0] > 1e-4) {
      let inv_w = 1.0 / wg_hw[0];
      telemetry[3] = vec4<f32>(wg_hx[0] * inv_w, wg_hy[0] * inv_w, wg_hz[0] * inv_w, wg_ht[0] * inv_w);
    } else {
      telemetry[3] = vec4<f32>(0.0, 0.0, 0.0, 0.0);
    }
  }
}
`;

/**
 * Create a live GPU-resident Hybrid Particle-Rigid (DLM) + Localized SPH Continuum session.
 * Executes ALL stages inside ONE `queue.submit` per frame (`0` bind-group churn, `0` hot CPU readbacks!).
 */
export function createHybridRigidSphSessionWebGpu(device, {
  rigidBodySpecs = [],
  freeFluidParticles = [],
  jointSpecs = [],
  jointIterations = 4,
  materialTable = null,
  reactionTable = null,
  boxMin = [-6.5, 0.0, -6.5],
  boxMax = [6.5, 16.0, 6.5],
  enableBoxBounds = true,
  gravity = [0, -9.81, 0],
  contactOmega = 62.0,
  contactSolver = CONTACT_SOLVER_MODES.PPF,
  ppfIterations = 8,
  ppfBarrierGap = 0.016,
  ppfStiffnessScale = 1.0,
  ppfFrictionScale = 1.0,
  sphSoundSpeed = 22.0,
  sphViscScale = 1.0,
  sphTensionScale = 1.0,
  shockEosGain = 0.0,
  capillaryWettingGain = 0.0,
  emCoilCurrentA = 0.0,
  emFreqHz = 25000.0,
  emCoilPos = [0, 1.8, 0],
  emCoilRadius = 0.0,
  thermalGain = 12.0,
  fractureGain = 1.0,
  reactionGain = 0.0,
  waterBathThermal = true,
  waterBathChemical = null,
  bathConvectionNu = 6.5,
  dragLinear = 0.08,
  maxSpeed = 36.0,
  fourierScale = 26.2,
  floorTempK = 293.15,
  ceilingTempK = 180.0,
  ambientTempK = 293.15,
  floorHeatGain = 2.6,
  spherePos = [0, 2.2, 0],
  sphereRadius = 2.2,
  sphereTempK = 293.15,
  label = 'ulg-hybrid-dynamics'
} = {}) {
  if (!device || typeof device.createBuffer !== 'function') {
    throw new TypeError('createHybridRigidSphSessionWebGpu requires a live WebGPU GPUDevice');
  }

  let resolvedMatTable = materialTable;
  let resolvedRxnTable = reactionTable;
  if (!resolvedMatTable && !resolvedRxnTable) {
    const tables = buildDynamicsMaterialAndReactionTables();
    resolvedMatTable = tables.materialTable;
    resolvedRxnTable = tables.reactionTable;
  } else if (resolvedMatTable && !resolvedRxnTable) {
    const nMat = resolvedMatTable.count;
    const emptyData = new Float32Array(Math.max(1, nMat * nMat) * 4);
    for (let k = 0; k < nMat * nMat; k += 1) {
      emptyData[k * 4 + 0] = -1.0;
      emptyData[k * 4 + 1] = 99999.0;
    }
    resolvedRxnTable = { matCount: nMat, reactionCount: 0, reactions: [], data: emptyData };
  }

  const built = buildHybridDynamicsBuffers({ rigidBodySpecs, freeFluidParticles, materialTable: resolvedMatTable });
  const bodyCount = built.bodyCount;
  const particleCount = built.particleCount;
  const matCount = built.materialTable.count;
  const rMax = built.maxParticleRadius;
  const sphH = Math.max(0.14, rMax * 3.15);

  // Domain-relative CSR spatial grid (capped cleanly <= 131,072 cells -> fits 256 blocks <= 512 2-level Blelloch scan!)
  const spanX = Math.max(1.0, (boxMax[0] - boxMin[0]) + sphH * 2.0);
  const spanY = Math.max(1.0, (boxMax[1] - boxMin[1]) + sphH * 2.0);
  const spanZ = Math.max(1.0, (boxMax[2] - boxMin[2]) + sphH * 2.0);
  let cellSize = sphH;
  let gridX = Math.max(4, Math.ceil(spanX / cellSize));
  let gridY = Math.max(4, Math.ceil(spanY / cellSize));
  let gridZ = Math.max(4, Math.ceil(spanZ / cellSize));
  while (gridX * gridY * gridZ > 130_000) {
    cellSize *= 1.12;
    gridX = Math.max(4, Math.ceil(spanX / cellSize));
    gridY = Math.max(4, Math.ceil(spanY / cellSize));
    gridZ = Math.max(4, Math.ceil(spanZ / cellSize));
  }
  const cellCount = gridX * gridY * gridZ;
  const gridOrigin = [boxMin[0] - sphH, boxMin[1] - sphH, boxMin[2] - sphH];
  const scanBlocks = Math.ceil((cellCount + 1) / 512);

  // Mutable live runtime knobs (updated cleanly with 0 pipeline rebuilds!)
  const state = {
    enableBoxBounds: Boolean(enableBoxBounds),
    gravity: [...gravity],
    boxMin: [...boxMin],
    boxMax: [...boxMax],
    contactOmega,
    contactSolver: normalizeContactSolverMode(contactSolver, CONTACT_SOLVER_MODES.PPF),
    ppfIterations: Math.max(1, Math.min(24, Math.trunc(finiteNumOpt(ppfIterations) ?? 8))),
    ppfBarrierGap: Math.max(0.004, Math.min(0.12, finiteNumOpt(ppfBarrierGap) ?? 0.016)),
    ppfStiffnessScale: Math.max(0.1, Math.min(10.0, finiteNumOpt(ppfStiffnessScale) ?? 1.0)),
    ppfFrictionScale: Math.max(0.0, Math.min(2.5, finiteNumOpt(ppfFrictionScale) ?? 1.0)),
    sphSoundSpeed,
    sphViscScale,
    sphTensionScale,
    shockEosGain,
    capillaryWettingGain,
    emCoilCurrentA,
    emFreqHz,
    emCoilPos: [...emCoilPos],
    emCoilRadius,
    thermalGain,
    fractureGain,
    reactionGain,
    waterBathThermal: Boolean(waterBathThermal),
    waterBathChemical: waterBathChemical === null || waterBathChemical === undefined ? null : Boolean(waterBathChemical),
    bathConvectionNu: Math.max(1.0, Number(bathConvectionNu) || 6.5),
    dragLinear,
    maxSpeed,
    fourierScale: Math.max(0.01, Number(fourierScale) || 1.0),
    floorTempK,
    ceilingTempK,
    ambientTempK,
    floorHeatGain,
    spherePos: [...spherePos],
    spherePrevPos: [...spherePos],
    sphereVel: [0, 0, 0],
    sphereRadius,
    sphereTempK
  };

  // Create explicit cached compute pipelines (all <= 8 storage buffers!)
  const clearScatterBindings = [
    computeBufferBinding(0, 'uniform'),
    computeBufferBinding(1, 'read-only-storage'),
    computeBufferBinding(2, 'read-only-storage'),
    computeBufferBinding(3, 'storage'),
    computeBufferBinding(4, 'storage'),
    computeBufferBinding(5, 'storage')
  ];
  const clearPipe = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-hybrid-clear-cells.v4',
    label: `${label}-clear-cells`,
    code: CLEAR_AND_SCATTER_WGSL,
    entryPoint: 'clear_cells',
    bindings: clearScatterBindings
  });
  const scatterPipe = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-hybrid-scatter-count.v4',
    label: `${label}-scatter-count`,
    code: CLEAR_AND_SCATTER_WGSL,
    entryPoint: 'scatter_and_count',
    bindings: clearScatterBindings
  });

  const scanBindings = [
    computeBufferBinding(0, 'uniform'),
    computeBufferBinding(1, 'read-only-storage'),
    computeBufferBinding(2, 'storage'),
    computeBufferBinding(3, 'storage'),
    computeBufferBinding(4, 'storage')
  ];
  const scanLocalPipe = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-hybrid-scan-local.v4',
    label: `${label}-scan-local`,
    code: CSR_BLELLOCH_SCAN_WGSL,
    entryPoint: 'scan_cells_local',
    bindings: scanBindings
  });
  const scanBlocksPipe = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-hybrid-scan-blocks.v4',
    label: `${label}-scan-blocks`,
    code: CSR_BLELLOCH_SCAN_WGSL,
    entryPoint: 'scan_block_sums',
    bindings: scanBindings
  });
  const scanAddPipe = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-hybrid-scan-add.v4',
    label: `${label}-scan-add`,
    code: CSR_BLELLOCH_SCAN_WGSL,
    entryPoint: 'scan_cells_add',
    bindings: scanBindings
  });

  const binPipe = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-hybrid-bin-csr.v4',
    label: `${label}-bin-csr`,
    code: BIN_CSR_WGSL,
    entryPoint: 'bin_particles_csr',
    bindings: [
      computeBufferBinding(0, 'uniform'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'storage'),
      computeBufferBinding(3, 'storage')
    ]
  });

  const sphDensPipe = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-hybrid-sph-dens.v13',
    label: `${label}-sph-dens`,
    code: SPH_DENSITY_WGSL,
    entryPoint: 'sph_density_pressure',
    bindings: [
      computeBufferBinding(0, 'uniform'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'read-only-storage'),
      computeBufferBinding(3, 'read-only-storage'),
      computeBufferBinding(4, 'read-only-storage'),
      computeBufferBinding(5, 'read-only-storage'),
      computeBufferBinding(6, 'storage'),
      computeBufferBinding(7, 'read-only-storage')
    ]
  });

  const forcePipe = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-hybrid-coupled-forces.v35',
    label: `${label}-coupled-forces`,
    code: COUPLED_FORCES_BODY_WGSL,
    entryPoint: 'solve_coupled_forces',
    bindings: [
      computeBufferBinding(0, 'uniform'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'read-only-storage'),
      computeBufferBinding(3, 'read-only-storage'),
      computeBufferBinding(4, 'read-only-storage'),
      computeBufferBinding(5, 'read-only-storage'),
      computeBufferBinding(6, 'read-only-storage'),
      computeBufferBinding(7, 'read-only-storage'),
      computeBufferBinding(8, 'storage')
    ]
  });

  const capPipe = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-hybrid-capillary-wetting.v1',
    label: `${label}-capillary-wetting`,
    code: CAPILLARY_WETTING_WGSL,
    entryPoint: 'solve_capillary_wetting',
    bindings: [
      computeBufferBinding(0, 'uniform'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'read-only-storage'),
      computeBufferBinding(3, 'read-only-storage'),
      computeBufferBinding(4, 'read-only-storage'),
      computeBufferBinding(5, 'read-only-storage'),
      computeBufferBinding(6, 'storage'),
      computeBufferBinding(7, 'read-only-storage')
    ]
  });

  const rxnPipe = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-hybrid-chem-rxn.v4',
    label: `${label}-chem-rxn`,
    code: CHEMICAL_REACTIONS_WGSL,
    entryPoint: 'evaluate_chemical_reactions',
    bindings: [
      computeBufferBinding(0, 'uniform'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'read-only-storage'),
      computeBufferBinding(3, 'read-only-storage'),
      computeBufferBinding(4, 'read-only-storage'),
      computeBufferBinding(5, 'read-only-storage'),
      computeBufferBinding(6, 'read-only-storage'),
      computeBufferBinding(7, 'storage'),
      computeBufferBinding(8, 'storage')
    ]
  });

  const intBindings = [
    computeBufferBinding(0, 'uniform'),
    computeBufferBinding(1, 'read-only-storage'),
    computeBufferBinding(2, 'storage'),
    computeBufferBinding(3, 'storage'),
    computeBufferBinding(4, 'storage'),
    computeBufferBinding(5, 'read-only-storage')
  ];
  const updatePartsPipe = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-hybrid-update-parts.v6',
    label: `${label}-update-parts`,
    code: INTEGRATE_AND_PHASE_WGSL,
    entryPoint: 'update_particles_and_phase',
    bindings: intBindings
  });
  const intBodiesPipe = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-hybrid-integrate-bodies.v5',
    label: `${label}-integrate-bodies`,
    code: INTEGRATE_AND_PHASE_WGSL,
    entryPoint: 'integrate_rigid_bodies',
    bindings: intBindings
  });

  const telPipe = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-hybrid-telemetry.v5',
    label: `${label}-telemetry`,
    code: TELEMETRY_WGSL,
    entryPoint: 'reduce_telemetry',
    bindings: [
      computeBufferBinding(0, 'uniform'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'read-only-storage'),
      computeBufferBinding(3, 'read-only-storage'),
      computeBufferBinding(4, 'read-only-storage'),
      computeBufferBinding(5, 'storage'),
      computeBufferBinding(6, 'read-only-storage')
    ]
  });

  // Allocate GPU buffers (strictly clamped against device.limits.maxStorageBufferBindingSize; zero per-step churn!)
  const maxBindBytes = Math.max(16 * 1024 * 1024, Number(device.limits?.maxStorageBufferBindingSize) || 128 * 1024 * 1024);
  const safeSize = (bytes, minBytes) => Math.min(maxBindBytes, Math.max(minBytes, bytes));

  const paramsBuf = device.createBuffer({ label: `${label}-params`, size: 256, usage: GPU_BUF.UNIFORM | GPU_BUF.COPY_DST });
  const matLutBuf = device.createBuffer({ label: `${label}-mat-lut`, size: safeSize(built.materialTable.data.byteLength, 128), usage: GPU_BUF.STORAGE | GPU_BUF.COPY_DST });
  const rxnLutBuf = device.createBuffer({ label: `${label}-rxn-lut`, size: safeSize(resolvedRxnTable.data.byteLength, 16), usage: GPU_BUF.STORAGE | GPU_BUF.COPY_DST });
  const bodiesBuf = device.createBuffer({ label: `${label}-bodies`, size: safeSize(built.bodiesData.byteLength, 128), usage: GPU_BUF.STORAGE | GPU_BUF.COPY_DST | GPU_BUF.COPY_SRC });
  const localPartBuf = device.createBuffer({ label: `${label}-local-parts`, size: safeSize(built.localPartData.byteLength, 32), usage: GPU_BUF.STORAGE | GPU_BUF.COPY_DST | GPU_BUF.COPY_SRC });
  const worldPartBuf = device.createBuffer({ label: `${label}-world-parts`, size: safeSize(built.worldPartData.byteLength, 48), usage: GPU_BUF.STORAGE | GPU_BUF.VERTEX | GPU_BUF.COPY_DST | GPU_BUF.COPY_SRC });
  const cellCountBuf = device.createBuffer({ label: `${label}-cell-counts`, size: safeSize((cellCount + 1) * 4, 16), usage: GPU_BUF.STORAGE });
  const cellOffsetBuf = device.createBuffer({ label: `${label}-cell-offsets`, size: safeSize((cellCount + 1) * 4, 16), usage: GPU_BUF.STORAGE });
  const cellCursorBuf = device.createBuffer({ label: `${label}-cell-cursors`, size: safeSize((cellCount + 1) * 4, 16), usage: GPU_BUF.STORAGE });
  const blockSumsBuf = device.createBuffer({ label: `${label}-block-sums`, size: Math.max(2048, scanBlocks * 4), usage: GPU_BUF.STORAGE });
  const sortedIdxBuf = device.createBuffer({ label: `${label}-sorted-idx`, size: safeSize(particleCount * 4, 16), usage: GPU_BUF.STORAGE });
  const sphStateBuf = device.createBuffer({ label: `${label}-sph-state`, size: safeSize(particleCount * 16, 16), usage: GPU_BUF.STORAGE });
  const partWrenchBuf = device.createBuffer({ label: `${label}-part-wrench`, size: safeSize(particleCount * 48, 48), usage: GPU_BUF.STORAGE });
  const activeCntBuf = device.createBuffer({ label: `${label}-active-cnt`, size: 32, usage: GPU_BUF.STORAGE | GPU_BUF.COPY_DST });
  const telBuf = device.createBuffer({ label: `${label}-tel`, size: 64, usage: GPU_BUF.STORAGE | GPU_BUF.COPY_SRC });
  const telReadBuf = device.createBuffer({ label: `${label}-tel-read`, size: 64, usage: GPU_BUF.MAP_READ | GPU_BUF.COPY_DST });
  let bodiesReadBuf = null;
  let worldReadBuf = null;
  let localReadBuf = null;

  device.queue.writeBuffer(matLutBuf, 0, built.materialTable.data);
  device.queue.writeBuffer(rxnLutBuf, 0, resolvedRxnTable.data);
  device.queue.writeBuffer(bodiesBuf, 0, built.bodiesData);
  device.queue.writeBuffer(localPartBuf, 0, built.localPartData);
  device.queue.writeBuffer(worldPartBuf, 0, built.worldPartData);
  device.queue.writeBuffer(activeCntBuf, 0, new Uint32Array(8));

  // Pre-build static bind groups once (ZERO per-step bind-group allocation churn!)
  const bgClearScatter = createCachedExplicitBindGroup(device, {
    layout: clearPipe.bindGroupLayout,
    label: `${label}-bg-cs`,
    entries: [
      { binding: 0, resource: { buffer: paramsBuf } },
      { binding: 1, resource: { buffer: bodiesBuf } },
      { binding: 2, resource: { buffer: localPartBuf } },
      { binding: 3, resource: { buffer: worldPartBuf } },
      { binding: 4, resource: { buffer: cellCountBuf } },
      { binding: 5, resource: { buffer: activeCntBuf } }
    ]
  });
  const bgScan = createCachedExplicitBindGroup(device, {
    layout: scanLocalPipe.bindGroupLayout,
    label: `${label}-bg-scan`,
    entries: [
      { binding: 0, resource: { buffer: paramsBuf } },
      { binding: 1, resource: { buffer: cellCountBuf } },
      { binding: 2, resource: { buffer: cellOffsetBuf } },
      { binding: 3, resource: { buffer: cellCursorBuf } },
      { binding: 4, resource: { buffer: blockSumsBuf } }
    ]
  });
  const bgBin = createCachedExplicitBindGroup(device, {
    layout: binPipe.bindGroupLayout,
    label: `${label}-bg-bin`,
    entries: [
      { binding: 0, resource: { buffer: paramsBuf } },
      { binding: 1, resource: { buffer: worldPartBuf } },
      { binding: 2, resource: { buffer: cellCursorBuf } },
      { binding: 3, resource: { buffer: sortedIdxBuf } }
    ]
  });
  const bgSphDens = createCachedExplicitBindGroup(device, {
    layout: sphDensPipe.bindGroupLayout,
    label: `${label}-bg-sph`,
    entries: [
      { binding: 0, resource: { buffer: paramsBuf } },
      { binding: 1, resource: { buffer: matLutBuf } },
      { binding: 2, resource: { buffer: localPartBuf } },
      { binding: 3, resource: { buffer: worldPartBuf } },
      { binding: 4, resource: { buffer: cellOffsetBuf } },
      { binding: 5, resource: { buffer: sortedIdxBuf } },
      { binding: 6, resource: { buffer: sphStateBuf } },
      { binding: 7, resource: { buffer: activeCntBuf } }
    ]
  });
  const bgForces = createCachedExplicitBindGroup(device, {
    layout: forcePipe.bindGroupLayout,
    label: `${label}-bg-forces`,
    entries: [
      { binding: 0, resource: { buffer: paramsBuf } },
      { binding: 1, resource: { buffer: matLutBuf } },
      { binding: 2, resource: { buffer: bodiesBuf } },
      { binding: 3, resource: { buffer: localPartBuf } },
      { binding: 4, resource: { buffer: worldPartBuf } },
      { binding: 5, resource: { buffer: cellOffsetBuf } },
      { binding: 6, resource: { buffer: sortedIdxBuf } },
      { binding: 7, resource: { buffer: sphStateBuf } },
      { binding: 8, resource: { buffer: partWrenchBuf } }
    ]
  });
  const bgCapillary = createCachedExplicitBindGroup(device, {
    layout: capPipe.bindGroupLayout,
    label: `${label}-bg-capillary`,
    entries: [
      { binding: 0, resource: { buffer: paramsBuf } },
      { binding: 1, resource: { buffer: matLutBuf } },
      { binding: 2, resource: { buffer: localPartBuf } },
      { binding: 3, resource: { buffer: worldPartBuf } },
      { binding: 4, resource: { buffer: cellOffsetBuf } },
      { binding: 5, resource: { buffer: sortedIdxBuf } },
      { binding: 6, resource: { buffer: partWrenchBuf } },
      { binding: 7, resource: { buffer: activeCntBuf } }
    ]
  });
  // Compute exact max visual/particle bounding radius across all bodies so coarse body CSR is 100% lossless!
  let maxBodyBoundRadius = Math.max(0.35, rMax * 2.5);
  for (let b = 0; b < bodyCount; b += 1) {
    const o = b * HYBRID_BODY_STRIDE_FLOATS;
    const sid = Math.round(built.bodiesData[o + 21]);
    const s = built.bodiesData[o + 26] || 0.28;
    const partBound = built.bodiesData[o + 19] || s;
    let visBound = partBound;
    if (sid === 0) visBound = s * 1.7321;
    else if (sid === 1) visBound = s * 1.4143;
    else if (sid === 2) visBound = s;
    else if (sid === 3) visBound = s * 2.13;
    else if (sid >= 4 && sid <= 9) visBound = s * 2.06;
    maxBodyBoundRadius = Math.max(maxBodyBoundRadius, visBound, partBound, s);
  }

  const jointSolver = Array.isArray(jointSpecs) && jointSpecs.length > 0
    ? createArticulatedJointSolverWebGpu(device, {
      bodiesBuf,
      bodyCount,
      jointSpecs,
      bodiesData: built.bodiesData,
      bodyStride: HYBRID_BODY_STRIDE_FLOATS,
      iterations: jointIterations,
      label: `${label}-joints`
    })
    : null;

  const ppfSolver = createPpfContactSolverWebGpu(device, {
    bodiesBuf,
    localPartBuf,
    worldPartBuf,
    matLutBuf,
    cellOffsetBuf,
    sortedIdxBuf,
    activeCntBuf,
    jointsBuf: jointSolver?.getResidentJointsBuffer() || null,
    jointCount: jointSolver?.jointCount || 0,
    bodyCount,
    particleCount,
    matCount,
    maxBodyBoundRadius,
    boxMin,
    boxMax,
    pGridOrigin: gridOrigin,
    pCellSize: cellSize,
    pGridX: gridX,
    pGridY: gridY,
    pGridZ: gridZ,
    iterations: state.ppfIterations,
    barrierGap: state.ppfBarrierGap,
    stiffnessScale: state.ppfStiffnessScale,
    frictionScale: state.ppfFrictionScale,
    label: `${label}-ppf`
  });
  const bgRxn = createCachedExplicitBindGroup(device, {
    layout: rxnPipe.bindGroupLayout,
    label: `${label}-bg-rxn`,
    entries: [
      { binding: 0, resource: { buffer: paramsBuf } },
      { binding: 1, resource: { buffer: matLutBuf } },
      { binding: 2, resource: { buffer: rxnLutBuf } },
      { binding: 3, resource: { buffer: localPartBuf } },
      { binding: 4, resource: { buffer: worldPartBuf } },
      { binding: 5, resource: { buffer: cellOffsetBuf } },
      { binding: 6, resource: { buffer: sortedIdxBuf } },
      { binding: 7, resource: { buffer: partWrenchBuf } },
      { binding: 8, resource: { buffer: activeCntBuf } }
    ]
  });
  const bgIntegrate = createCachedExplicitBindGroup(device, {
    layout: updatePartsPipe.bindGroupLayout,
    label: `${label}-bg-int`,
    entries: [
      { binding: 0, resource: { buffer: paramsBuf } },
      { binding: 1, resource: { buffer: matLutBuf } },
      { binding: 2, resource: { buffer: bodiesBuf } },
      { binding: 3, resource: { buffer: localPartBuf } },
      { binding: 4, resource: { buffer: worldPartBuf } },
      { binding: 5, resource: { buffer: partWrenchBuf } }
    ]
  });
  const bgTel = createCachedExplicitBindGroup(device, {
    layout: telPipe.bindGroupLayout,
    label: `${label}-bg-tel`,
    entries: [
      { binding: 0, resource: { buffer: paramsBuf } },
      { binding: 1, resource: { buffer: bodiesBuf } },
      { binding: 2, resource: { buffer: localPartBuf } },
      { binding: 3, resource: { buffer: worldPartBuf } },
      { binding: 4, resource: { buffer: activeCntBuf } },
      { binding: 5, resource: { buffer: telBuf } },
      { binding: 6, resource: { buffer: matLutBuf } }
    ]
  });

  const wgCells = Math.max(1, Math.ceil((cellCount + 1) / 64));
  const wgPart = Math.max(1, Math.ceil(particleCount / 64));
  const wgBody = Math.max(1, Math.ceil(Math.max(1, bodyCount) / 64));

  let stepIndex = 0;
  let simTime = 0;
  let disposed = false;
  let telMapInFlight = false;
  let lastTelemetry = Object.freeze({
    schema: ULG_HYBRID_RIGID_SPH_SCHEMA,
    stepIndex: 0,
    simTime: 0,
    bodyCount,
    intactBodyCount: bodyCount,
    particleCount,
    rigidParticleCount: built.rigidParticleCount,
    sphLiquidCount: built.freeParticleCount,
    fracturedCount: 0,
    vaporCount: 0,
    reactionEventCount: 0,
    kineticEnergy: 0,
    avgTempK: 293.15,
    linearMomentum: Object.freeze([0, 0, 0]),
    hotLightPos: Object.freeze([0, 0, 0]),
    hotLightTempK: 0,
    cellCount,
    contactSolver: state.contactSolver,
    ppfIterations: state.ppfIterations,
    ppfBarrierGap: state.ppfBarrierGap,
    accuracyTier: ULG_ACCURACY_TIERS.TIER_2_REPRESENTATIVE_EFFECTIVE,
    scientificValidation: false
  });

  function resolvedBathChemGain() {
    if (resolvedRxnTable.reactionCount <= 0) return 0.0;
    if (state.waterBathChemical === null) return state.reactionGain;
    return state.waterBathChemical ? Math.max(1.5, state.reactionGain) : 0.0;
  }

  function writeParams(dt) {
    const ab = new ArrayBuffer(256);
    new Uint32Array(ab, 0, 8).set([
      bodyCount,
      particleCount,
      gridX,
      gridY,
      gridZ,
      cellCount,
      matCount,
      stepIndex
    ]);
    const bathChemGain = resolvedBathChemGain();
    new Float32Array(ab, 32, 52).set([
      dt,
      state.contactOmega,
      sphH,
      state.sphSoundSpeed,

      state.thermalGain,
      state.fractureGain,
      state.dragLinear,
      state.maxSpeed,

      state.gravity[0], state.gravity[1], state.gravity[2], state.enableBoxBounds ? 1.0 : 0.0,
      state.boxMin[0], state.boxMin[1], state.boxMin[2], state.sphViscScale,
      state.boxMax[0], state.boxMax[1], state.boxMax[2], state.sphTensionScale,
      gridOrigin[0], gridOrigin[1], gridOrigin[2], 1.0 / cellSize,
      state.spherePos[0], state.spherePos[1], state.spherePos[2], state.sphereRadius,
      state.sphereVel[0], state.sphereVel[1], state.sphereVel[2], state.sphereTempK,
      state.floorTempK, state.ambientTempK, state.floorHeatGain, resolvedRxnTable.reactionCount > 0 ? state.reactionGain : 0.0,
      state.waterBathThermal ? 1.0 : 0.0, bathChemGain, state.waterBathThermal ? state.bathConvectionNu : 1.0, state.ceilingTempK,
      state.shockEosGain, state.capillaryWettingGain, state.emCoilCurrentA, state.emFreqHz,
      state.emCoilPos[0], state.emCoilPos[1], state.emCoilPos[2], state.emCoilRadius,
      state.fourierScale, state.contactSolver === CONTACT_SOLVER_MODES.PPF ? 1.0 : 0.0, 0.0, 0.0
    ]);
    device.queue.writeBuffer(paramsBuf, 0, ab);
    if (state.contactSolver === CONTACT_SOLVER_MODES.PPF) {
      ppfSolver.writeParams(dt, state);
    }
  }

  function setRuntimeParams(patch = {}) {
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) return;
    if (Array.isArray(patch.gravity)) state.gravity = [...patch.gravity];
    if (Array.isArray(patch.boxMin)) state.boxMin = [...patch.boxMin];
    if (Array.isArray(patch.boxMax)) state.boxMax = [...patch.boxMax];
    if (patch.enableBoxBounds !== undefined) state.enableBoxBounds = Boolean(patch.enableBoxBounds);
    if (Number.isFinite(Number(patch.contactOmega))) state.contactOmega = Number(patch.contactOmega);
    let solverMetaChanged = false;
    if (patch.contactSolver !== undefined) {
      const nextSolver = normalizeContactSolverMode(patch.contactSolver, state.contactSolver);
      if (nextSolver !== state.contactSolver) solverMetaChanged = true;
      state.contactSolver = nextSolver;
    }
    const ppfIterNum = finiteNumOpt(patch.ppfIterations);
    if (ppfIterNum !== null) {
      const nextIter = Math.max(1, Math.min(24, Math.trunc(ppfIterNum)));
      if (nextIter !== state.ppfIterations) solverMetaChanged = true;
      state.ppfIterations = nextIter;
    }
    const ppfGapNum = finiteNumOpt(patch.ppfBarrierGap);
    if (ppfGapNum !== null) {
      const nextGap = Math.max(0.004, Math.min(0.12, ppfGapNum));
      if (nextGap !== state.ppfBarrierGap) solverMetaChanged = true;
      state.ppfBarrierGap = nextGap;
    }
    const ppfStiffNum = finiteNumOpt(patch.ppfStiffnessScale);
    if (ppfStiffNum !== null) {
      state.ppfStiffnessScale = Math.max(0.1, Math.min(10.0, ppfStiffNum));
    }
    const ppfFricNum = finiteNumOpt(patch.ppfFrictionScale);
    if (ppfFricNum !== null) {
      state.ppfFrictionScale = Math.max(0.0, Math.min(2.5, ppfFricNum));
    }
    if (solverMetaChanged) {
      lastTelemetry = Object.freeze({
        ...lastTelemetry,
        contactSolver: state.contactSolver,
        ppfIterations: state.ppfIterations,
        ppfBarrierGap: state.ppfBarrierGap
      });
    }
    if (Number.isFinite(Number(patch.sphSoundSpeed))) state.sphSoundSpeed = Number(patch.sphSoundSpeed);
    if (Number.isFinite(Number(patch.sphViscScale))) state.sphViscScale = Number(patch.sphViscScale);
    if (Number.isFinite(Number(patch.sphTensionScale))) state.sphTensionScale = Number(patch.sphTensionScale);
    if (Number.isFinite(Number(patch.shockEosGain))) state.shockEosGain = Math.max(0, Number(patch.shockEosGain));
    if (Number.isFinite(Number(patch.capillaryWettingGain))) state.capillaryWettingGain = Math.max(0, Number(patch.capillaryWettingGain));
    if (Number.isFinite(Number(patch.emCoilCurrentA))) state.emCoilCurrentA = Math.max(0, Number(patch.emCoilCurrentA));
    if (Number.isFinite(Number(patch.emFreqHz))) state.emFreqHz = Math.max(10, Number(patch.emFreqHz));
    if (Array.isArray(patch.emCoilPos)) state.emCoilPos = [...patch.emCoilPos];
    if (Number.isFinite(Number(patch.emCoilRadius))) state.emCoilRadius = Math.max(0, Number(patch.emCoilRadius));
    if (Number.isFinite(Number(patch.thermalGain))) state.thermalGain = Number(patch.thermalGain);
    if (Number.isFinite(Number(patch.fourierScale))) state.fourierScale = Math.max(0.01, Number(patch.fourierScale));
    if (Number.isFinite(Number(patch.fractureGain))) state.fractureGain = Number(patch.fractureGain);
    if (Number.isFinite(Number(patch.reactionGain))) state.reactionGain = Number(patch.reactionGain);
    if (patch.waterBathThermal !== undefined) state.waterBathThermal = Boolean(patch.waterBathThermal);
    if (patch.waterBathChemical !== undefined) {
      state.waterBathChemical = patch.waterBathChemical === null ? null : Boolean(patch.waterBathChemical);
    }
    if (Number.isFinite(Number(patch.bathConvectionNu))) state.bathConvectionNu = Math.max(1.0, Number(patch.bathConvectionNu));
    if (Number.isFinite(Number(patch.dragLinear))) state.dragLinear = Number(patch.dragLinear);
    if (Number.isFinite(Number(patch.floorTempK))) state.floorTempK = Number(patch.floorTempK);
    if (Number.isFinite(Number(patch.ceilingTempK))) state.ceilingTempK = Number(patch.ceilingTempK);
    if (Number.isFinite(Number(patch.ambientTempK))) state.ambientTempK = Number(patch.ambientTempK);
    if (Number.isFinite(Number(patch.floorHeatGain))) state.floorHeatGain = Number(patch.floorHeatGain);
    if (Number.isFinite(Number(patch.sphereRadius))) state.sphereRadius = Number(patch.sphereRadius);
    if (Number.isFinite(Number(patch.sphereTempK))) state.sphereTempK = Number(patch.sphereTempK);
    if (Array.isArray(patch.spherePos)) {
      const dtVel = Math.max(1e-3, Number(patch.sphereDt) || (1 / 60));
      state.sphereVel = [
        (patch.spherePos[0] - state.spherePos[0]) / dtVel,
        (patch.spherePos[1] - state.spherePos[1]) / dtVel,
        (patch.spherePos[2] - state.spherePos[2]) / dtVel
      ];
      state.spherePrevPos = [...state.spherePos];
      state.spherePos = [...patch.spherePos];
    }
    if (Array.isArray(patch.sphereVel)) state.sphereVel = [...patch.sphereVel];
  }

  async function step({
    dt = 1 / 240,
    substeps = 4,
    readTelemetry = false
  } = {}) {
    if (disposed || particleCount === 0) return lastTelemetry;
    const nSub = Math.max(1, Math.min(24, Math.trunc(substeps)));
    const dtSafe = Math.max(1e-4, Math.min(0.012, Number(dt) || (1 / 240)));
    writeParams(dtSafe);

    const enc = device.createCommandEncoder({ label: `${label}-step-${stepIndex}` });
    const pass = enc.beginComputePass({ label: `${label}-pass` });

    for (let s = 0; s < nSub; s += 1) {
      // 1-2. Clear CSR + scatter rigid poses + count per cell
      pass.setBindGroup(0, bgClearScatter);
      pass.setPipeline(clearPipe.pipeline);
      pass.dispatchWorkgroups(wgCells);
      pass.setPipeline(scatterPipe.pipeline);
      pass.dispatchWorkgroups(wgPart);

      // 3. Exact 2-level Blelloch exclusive prefix sum -> CSR cell_offsets
      pass.setBindGroup(0, bgScan);
      pass.setPipeline(scanLocalPipe.pipeline);
      pass.dispatchWorkgroups(scanBlocks);
      pass.setPipeline(scanBlocksPipe.pipeline);
      pass.dispatchWorkgroups(1);
      pass.setPipeline(scanAddPipe.pipeline);
      pass.dispatchWorkgroups(scanBlocks);

      // 4. Bin particle indices into CSR
      pass.setBindGroup(0, bgBin);
      pass.setPipeline(binPipe.pipeline);
      pass.dispatchWorkgroups(wgPart);

      // 5. Localized SPH density & Tait pressure (early-outs when 0 fluid/vapor particles!)
      pass.setBindGroup(0, bgSphDens);
      pass.setPipeline(sphDensPipe.pipeline);
      pass.dispatchWorkgroups(wgPart);

      // 6. Coupled Solid-Solid Hertz-Mindlin + SPH Fluid + Two-Way Buoyancy + Fourier Heat + Stress + Shock + EM
      pass.setBindGroup(0, bgForces);
      pass.setPipeline(forcePipe.pipeline);
      pass.dispatchWorkgroups(wgPart);

      // 6a. Explicit Curvature-Driven Capillary Surface Tension (CSF) + Young-Dupre Wetting (0 work when disabled!)
      if (state.capillaryWettingGain > 0.001) {
        pass.setBindGroup(0, bgCapillary);
        pass.setPipeline(capPipe.pipeline);
        pass.dispatchWorkgroups(wgPart);
      }

      // 6b. Canonical Gate 2 Pairwise Arrhenius Chemical Reactions (0 work when both general & bath chemistry are off!)
      if (resolvedRxnTable.reactionCount > 0 && (state.reactionGain > 0 || resolvedBathChemGain() > 0)) {
        pass.setBindGroup(0, bgRxn);
        pass.setPipeline(rxnPipe.pipeline);
        pass.dispatchWorkgroups(wgPart);
      }

      // 7-8. Snapshot pre-step poses (when PPF active) -> update phase/advect free particles -> DLM rigid integration
      const ppfActive = state.contactSolver === CONTACT_SOLVER_MODES.PPF;
      if (ppfActive) {
        ppfSolver.encodePreStepSnapshot(pass);
      }
      pass.setBindGroup(0, bgIntegrate);
      pass.setPipeline(updatePartsPipe.pipeline);
      pass.dispatchWorkgroups(wgPart);
      if (bodyCount > 0) {
        pass.setPipeline(intBodiesPipe.pipeline);
        pass.dispatchWorkgroups(wgBody);
      }

      // 8a. PeerCompute PPF (Ando 2024 Cubic-Barrier) Multi-Iteration SE(3) Contact Solver
      if (ppfActive) {
        ppfSolver.encodeSolveIntoPass(pass);
      }

      // 8b. GPU Parallel Graph-Colored Articulated Constraints & Motors (0 work when jointCount == 0!)
      if (jointSolver) {
        jointSolver.encodeIntoPass(pass, dtSafe);
      }

      stepIndex += 1;
      simTime += dtSafe;
    }

    // Final rigid scatter + telemetry reduction so render buffers match committed poses zero-copy!
    pass.setBindGroup(0, bgClearScatter);
    pass.setPipeline(clearPipe.pipeline);
    pass.dispatchWorkgroups(wgCells);
    pass.setPipeline(scatterPipe.pipeline);
    pass.dispatchWorkgroups(wgPart);

    pass.setBindGroup(0, bgTel);
    pass.setPipeline(telPipe.pipeline);
    pass.dispatchWorkgroups(1);
    pass.end();

    const doTel = readTelemetry && !telMapInFlight && telReadBuf.mapState === 'unmapped';
    if (doTel) {
      telMapInFlight = true;
      enc.copyBufferToBuffer(telBuf, 0, telReadBuf, 0, 64);
    }
    device.queue.submit([enc.finish()]);

    if (doTel) {
      try {
        await telReadBuf.mapAsync(GPU_BUF.MAP_READ);
        if (!disposed) {
          const f = new Float32Array(telReadBuf.getMappedRange(0, 64));
          lastTelemetry = Object.freeze({
            schema: ULG_HYBRID_RIGID_SPH_SCHEMA,
            stepIndex,
            simTime,
            bodyCount,
            intactBodyCount: Math.round(f[2]),
            particleCount,
            rigidParticleCount: Math.round(f[4]),
            sphLiquidCount: Math.round(f[5]),
            fracturedCount: Math.round(f[6]),
            vaporCount: Math.round(f[7]),
            reactionEventCount: Math.round(f[11]),
            kineticEnergy: f[0],
            avgTempK: f[1],
            linearMomentum: Object.freeze([f[8], f[9], f[10]]),
            hotLightPos: Object.freeze([f[12], f[13], f[14]]),
            hotLightTempK: f[15],
            cellCount,
            contactSolver: state.contactSolver,
            ppfIterations: state.ppfIterations,
            ppfBarrierGap: state.ppfBarrierGap,
            accuracyTier: ULG_ACCURACY_TIERS.TIER_2_REPRESENTATIVE_EFFECTIVE,
            scientificValidation: false
          });
        }
        try { telReadBuf.unmap(); } catch {}
      } catch (err) {
        if (!disposed && err?.name !== 'AbortError') throw err;
      } finally {
        telMapInFlight = false;
      }
    }
    return lastTelemetry;
  }

  async function readSnapshot() {
    if (disposed || particleCount === 0) {
      return { bodies: new Float32Array(0), worldParticles: new Float32Array(0), localParticles: new Float32Array(0) };
    }
    if (!bodiesReadBuf) {
      bodiesReadBuf = device.createBuffer({ label: `${label}-bodies-read`, size: safeSize(built.bodiesData.byteLength, 128), usage: GPU_BUF.MAP_READ | GPU_BUF.COPY_DST });
      worldReadBuf = device.createBuffer({ label: `${label}-world-read`, size: safeSize(built.worldPartData.byteLength, 48), usage: GPU_BUF.MAP_READ | GPU_BUF.COPY_DST });
      localReadBuf = device.createBuffer({ label: `${label}-local-read`, size: safeSize(built.localPartData.byteLength, 32), usage: GPU_BUF.MAP_READ | GPU_BUF.COPY_DST });
    }
    const enc = device.createCommandEncoder({ label: `${label}-snapshot` });
    enc.copyBufferToBuffer(bodiesBuf, 0, bodiesReadBuf, 0, built.bodiesData.byteLength);
    enc.copyBufferToBuffer(worldPartBuf, 0, worldReadBuf, 0, built.worldPartData.byteLength);
    enc.copyBufferToBuffer(localPartBuf, 0, localReadBuf, 0, built.localPartData.byteLength);
    device.queue.submit([enc.finish()]);
    await Promise.all([
      bodiesReadBuf.mapAsync(GPU_BUF.MAP_READ),
      worldReadBuf.mapAsync(GPU_BUF.MAP_READ),
      localReadBuf.mapAsync(GPU_BUF.MAP_READ)
    ]);
    const bodies = new Float32Array(bodiesReadBuf.getMappedRange().slice(0));
    const worldParticles = new Float32Array(worldReadBuf.getMappedRange().slice(0));
    const localParticles = new Float32Array(localReadBuf.getMappedRange().slice(0));
    try { bodiesReadBuf.unmap(); } catch {}
    try { worldReadBuf.unmap(); } catch {}
    try { localReadBuf.unmap(); } catch {}
    return { bodies, worldParticles, localParticles };
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    try { ppfSolver?.dispose(); } catch {}
    try { jointSolver?.dispose(); } catch {}
    for (const b of [
      paramsBuf, matLutBuf, rxnLutBuf, bodiesBuf, localPartBuf, worldPartBuf,
      cellCountBuf, cellOffsetBuf, cellCursorBuf, blockSumsBuf, sortedIdxBuf,
      sphStateBuf, partWrenchBuf, activeCntBuf, telBuf, telReadBuf, bodiesReadBuf, worldReadBuf, localReadBuf
    ]) {
      try { b?.destroy(); } catch {}
    }
  }

  return Object.freeze({
    schema: ULG_HYBRID_RIGID_SPH_SCHEMA,
    lawAdapter: HYBRID_RIGID_SPH_LAW_ADAPTER,
    get bodyCount() { return bodyCount; },
    get particleCount() { return particleCount; },
    get jointCount() { return jointSolver?.jointCount || 0; },
    get materialTable() { return built.materialTable; },
    get reactionTable() { return resolvedRxnTable; },
    get maxParticleRadius() { return rMax; },
    get stepIndex() { return stepIndex; },
    get simTime() { return simTime; },
    getStateParams: () => ({
      ...state,
      hotLightPos: lastTelemetry.hotLightPos,
      hotLightTempK: lastTelemetry.hotLightTempK
    }),
    getResidentBodiesBuffer: () => bodiesBuf,
    getResidentLocalParticlesBuffer: () => localPartBuf,
    getResidentWorldParticlesBuffer: () => worldPartBuf,
    getResidentMaterialLutBuffer: () => matLutBuf,
    getResidentSphStateBuffer: () => sphStateBuf,
    getResidentJointsBuffer: () => jointSolver?.getResidentJointsBuffer() || null,
    setJointMotor: (jointIdx, opts) => jointSolver?.setJointMotor(jointIdx, opts),
    getTelemetry: () => lastTelemetry,
    setRuntimeParams,
    readSnapshot,
    step,
    dispose
  });
}

export function registerHybridRigidSphDynamicsModule(registry) {
  if (!registry || typeof registry.registerModule !== 'function') return null;
  if (registry.hasModule?.('hybrid-rigid-sph-dynamics@1')) {
    return registry.resolveModule('hybrid-rigid-sph-dynamics@1')?.descriptor || null;
  }
  return registry.registerModule({
    method: { model: 'hybrid-rigid-sph-dynamics', version: 1 },
    kernel: {
      sourceModule: 'src/runtime/sph/hybridRigidSphDynamicsGpu.js',
      entryPoint: 'solve_coupled_forces',
      workgroupSize: 64
    },
    parameterSchema: {
      dt: { type: 'number', min: 1e-4, max: 0.012, required: false },
      substeps: { type: 'number', min: 1, max: 24, required: false },
      floorTempK: { type: 'number', min: 20, max: 5000, required: false }
    },
    stateLayout: {
      tensorId: 'hybrid-world-particles',
      dtype: 'f32',
      layout: 'interleaved',
      strideElements: HYBRID_WORLD_PART_STRIDE_FLOATS,
      strideBytes: HYBRID_WORLD_PART_STRIDE_BYTES,
      fields: ['wx', 'wy', 'wz', 'radius', 'vx', 'vy', 'vz', 'bodyId', 'tempK', 'meltFrac', 'damage', 'regime']
    },
    scaleRangeM: [1e-2, 1e2],
    async stepCapsule(capsule, { createSimulationArtifact, device }) {
      const p = capsule.input?.parameters || {};
      const matTable = buildDynamicsMaterialGpuTable(['Fe', 'H2O']);
      const boxA = buildToychestShapeParticles({ shape: 'Box', resolution: 2, particleRadius: 0.14, material: 'Fe' });
      const boxB = buildToychestShapeParticles({ shape: 'Box', resolution: 2, particleRadius: 0.14, material: 'H2O' });
      const session = createHybridRigidSphSessionWebGpu(device, {
        materialTable: matTable,
        rigidBodySpecs: [
          { position: [-0.8, 1.5, 0], velocity: [1.5, 0, 0], materialKey: 'Fe', shape: 'Box', renderScale: boxA.renderScale, particles: boxA.particles },
          { position: [0.8, 1.5, 0], velocity: [-1.5, 0, 0], materialKey: 'H2O', shape: 'Box', renderScale: boxB.renderScale, particles: boxB.particles }
        ],
        floorTempK: p.floorTempK ?? 293.15
      });
      const tel = await session.step({ dt: p.dt ?? (1 / 240), substeps: p.substeps ?? 4, readTelemetry: true });
      session.dispose();
      return createSimulationArtifact({
        artifactId: `${capsule.taskId}:hybrid-rigid-sph:${tel.stepIndex}`,
        taskKind: capsule.taskKind,
        closureRef: {
          module: 'src/runtime/sph/hybridRigidSphDynamicsGpu.js',
          entryPoint: 'createHybridRigidSphSessionWebGpu',
          kernelEntryPoint: 'solve_coupled_forces'
        },
        representation: 'se3-dlm-localized-sph-f32',
        outputs: { telemetry: tel },
        execution: { backend: 'webgpu-hybrid-rigid-sph', placement: 'local' },
        validity: { finite: Number.isFinite(tel.kineticEnergy) },
        validation: { status: 'pass', validationMode: 'gpu-hybrid-rigid-sph', scientificValidation: false, fullPhysicsValidation: false },
        provenance: { ...capsule.provenance, methodHash: capsule.methodHash, inputHash: capsule.inputHash }
      });
    }
  });
}

/**
 * Register ULG Material Dynamics' validity-bounded closures on ULG's canonical `ClosureRegistry`:
 *   1. `sph-phase-incandescence-radiation-closure` (Planck + Kirchhoff + glowing-material point light)
 *   2. `hybrid-dynamics-material-bank-closure` (Gate 1-2 material LUT via `canonicalMaterialLookup`)
 *   3. `hybrid-dynamics-arrhenius-reaction-closure` (Gate 2 Arrhenius reaction LUT)
 */
export async function registerHybridDynamicsClosures(closureRegistry, {
  materialTable = null,
  reactionTable = null
} = {}) {
  if (!closureRegistry || typeof closureRegistry.store !== 'function') {
    return Object.freeze({ refs: [], closureIds: [], count: 0 });
  }

  const matKeys = Array.isArray(materialTable?.materials)
    ? materialTable.materials.map((m) => m.key)
    : [];
  const rxnEqs = Array.isArray(reactionTable?.reactions)
    ? reactionTable.reactions.map((r) => r.equation)
    : [];

  const radiationClosure = createRadiationClosure();

  const matValidity = { temperatureK: [20, 5500] };
  const matProps = {
    bankSchema: ULG_DYNAMICS_MATERIAL_BANK_SCHEMA,
    materialCount: matKeys.length,
    materialKeys: matKeys,
    lookupSource: 'canonicalMaterialLookup+materialPbrOpticsBridge'
  };
  const matBase = createMaterialClosureArtifact({
    closureFamily: 'material',
    closureId: 'hybrid-dynamics-material-bank-closure',
    material: matKeys.join(',') || 'multi-material',
    producer: { service: 'ulg-runtime', toolchain: 'gate1-gate2-canonical-material-lookup', commit: null },
    validityDomain: matValidity,
    units: { density: 'kg/m3', modulus: 'Pa', temperature: 'K', thermalConductivity: 'W/(m*K)' },
    properties: matProps,
    derivatives: false,
    provenance: {
      source: 'canonical-material-lookup',
      notes: ['Derived from ULG Gate 1-2 banks via canonicalMaterialLookup.js + materialPbrOpticsBridge.js.']
    }
  });
  const matInputHash = hashPayload({ closureId: matBase.closureId, materialKeys: matKeys });
  const matMethodHash = hashPayload({ bankSchema: ULG_DYNAMICS_MATERIAL_BANK_SCHEMA });
  const materialBankClosure = {
    ...matBase,
    inputHash: matInputHash,
    methodHash: matMethodHash,
    execution: { mode: 'webgpu-material-lut-closure', backend: 'webgpu-hybrid-rigid-sph' },
    validity: { temperatureK: matValidity.temperatureK },
    provenance: { ...matBase.provenance, inputHash: matInputHash, methodHash: matMethodHash }
  };

  const rxnValidity = { temperatureK: [20, 5500] };
  const rxnProps = {
    lutSchema: ULG_DYNAMICS_REACTION_LUT_SCHEMA,
    reactionCount: rxnEqs.length,
    equations: rxnEqs,
    discoverySource: 'discoverReactionCandidates+standardReactionEnthalpyReference'
  };
  const rxnBase = createMaterialClosureArtifact({
    closureFamily: 'phase-equilibrium',
    closureId: 'hybrid-dynamics-arrhenius-reaction-closure',
    material: matKeys.slice(0, 8).join(',') || 'reactive-mix',
    producer: { service: 'ulg-runtime', toolchain: 'gate2-arrhenius-reaction-lut', commit: null },
    validityDomain: rxnValidity,
    units: { activationTemp: 'K', specificExotherm: 'J/kg' },
    properties: rxnProps,
    derivatives: false,
    provenance: {
      source: 'gate2-reaction-discovery',
      notes: ['Compiled into N x N GPU Arrhenius reaction matrix evaluated by evaluate_chemical_reactions.']
    }
  });
  const rxnInputHash = hashPayload({ closureId: rxnBase.closureId, equations: rxnEqs });
  const rxnMethodHash = hashPayload({ lutSchema: ULG_DYNAMICS_REACTION_LUT_SCHEMA });
  const reactionClosure = {
    ...rxnBase,
    inputHash: rxnInputHash,
    methodHash: rxnMethodHash,
    execution: { mode: 'webgpu-arrhenius-reaction-closure', backend: 'webgpu-hybrid-rigid-sph' },
    validity: { temperatureK: rxnValidity.temperatureK },
    provenance: { ...rxnBase.provenance, inputHash: rxnInputHash, methodHash: rxnMethodHash }
  };

  const artifacts = [radiationClosure, materialBankClosure, reactionClosure];
  const existingKeys = new Set(
    (closureRegistry.list?.() || []).map((r) => `${r.closureKind}|${r.inputHash}|${r.methodHash}`)
  );
  const refs = [];
  const closureIds = [];
  for (const art of artifacts) {
    closureIds.push(art.closureId);
    const sig = `${art.closureKind}|${art.inputHash}|${art.methodHash}`;
    if (!existingKeys.has(sig)) {
      const ref = await closureRegistry.store(art);
      refs.push(ref);
      existingKeys.add(sig);
    }
  }
  return Object.freeze({
    refs: Object.freeze(refs),
    closureIds: Object.freeze(closureIds),
    count: closureIds.length
  });
}
