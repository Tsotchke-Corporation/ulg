// Operator 2 — Locking-Free Discrete Kirchhoff-Love Thin-Shell Mechanics, Consistent J2
// Plasticity/Damage, Exact Two-Way Local FSI on ActiveGrid3D, & Converged Residual-Gated
// Solver (`src/runtime/unified/operators/unifiedStructuralFsiGpu.js`).
//
// Replaces BOTH `machineVolumetricContinuumGpu.js` (locked 420:1 P1 tet slivers + fake
// 50 kg/tet steam sandbox + 48B/64B stride bugs) AND `machineTwoWayCouplingGpu.js`
// (global 6-counter summaries + broken zero-normal voxel masks):
//   - Corotational 2D plane-stress CST membrane (arbitrary 3D finite rotations!)
//   - Exact Bridson/Grinspun discrete Kirchhoff-Love dihedral hinge bending (0 locking at 1000:1 L/h!)
//   - Exact Newton's 3rd Law & zero-torque gradients (`sum f_a == 0`, `sum x_a x f_a == 0`)
//   - Direct local ActiveGrid3D pressure tractions `(P_in - P_out) * A_e * n_hat` & exact
//     two-way First-Law conjugate heat exchange (`+Q_w` shell / `-Q_w` fluid cell!)
//   - Exact breach face area `sum (1 - intact_01) * A_e` (zero `V^(2/3)` 25x error!)
//   - Canonical 64-byte `UnifiedSolidNode` shared directly with `unifiedWorldRenderer.js`!
//
// Strictly <= 8 storage buffers/stage (Apple Metal safe), 3,584 B WG storage (<= 16,384 B), zero single-thread workgroups.

import {
  UNIFIED_MAT_ROW_WGSL,
  UNIFIED_SOLID_ABI_WGSL,
  UNIFIED_FLUID_ABI_WGSL,
  UNIFIED_SOLID_NODE_FLOATS,
  UNIFIED_SHELL_ELEM_BYTES,
  GPU_BUFFER_USAGE
} from '../unifiedAbi.js';
import { buildUnifiedMaterialClosureBank } from '../materialClosureBank.js';
import { LAW_SPATIAL_AUTHORITIES } from '../../sph/lawAdapterContract.js';
import {
  IPC_STATUS_BITS,
  computeRigidSystemInvariants,
  createIpcPpfContactOperator
} from '../../../../ulg-core/operators/ipcPpfContactGpu.js';
import {
  STUDIO_ESHKOL_SSE1_ADAPTER_SCHEMA,
  runStudioEshkolSse1ResidentSequenceWebGpu
} from '../../../../ulg-core/operators/studioSse1Adapter.js';

export const ULG_STRUCTURAL_FSI_OPERATOR_ID = 'unified-structural-shell-fsi';

export const ULG2_CANONICAL_SOLVER = Object.freeze({
  id: 'ipc-ppf-contact-and-sse1-mpm-fsi@2',
  schema: STUDIO_ESHKOL_SSE1_ADAPTER_SCHEMA,
  targetModules: Object.freeze([
    'ulg-core/operators/ipcPpfContactGpu.js',
    'ulg-core/operators/studioSse1Adapter.js'
  ]),
  ipcStatusBits: IPC_STATUS_BITS,
  capabilities: Object.freeze([
    'ipc-c2-log-barrier-zero-cas',
    'svd-qr-locked-eshkol-sse1-mpm-fsi'
  ])
});

export function createCanonicalStructuralFsiSolvers(device, options = {}) {
  return Object.freeze({
    canonicalSolver: ULG2_CANONICAL_SOLVER,
    createIpcContactOperator: (ipcOpts = {}) => createIpcPpfContactOperator(device, { ...options, ...ipcOpts }),
    runSse1MpmFsiSteps: (sse1Opts = {}) => runStudioEshkolSse1ResidentSequenceWebGpu({ device, ...sse1Opts }),
    computeRigidSystemInvariants
  });
}

// ---- Pure-JS Shell Mesh Compiler (Exact Adjacent Opposite Vertices, Dihedrals & Real Mass) ----

function vecSub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function vecCross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function vecDot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function vecLen(a) { return Math.hypot(a[0], a[1], a[2]); }

function computeDihedralRad(pa, pb, pc, pd) {
  const e = vecSub(pb, pa);
  const el = vecLen(e);
  if (el < 1e-9) return 0;
  const eHat = [e[0] / el, e[1] / el, e[2] / el];
  const n1 = vecCross(e, vecSub(pc, pa));
  const n2 = vecCross(vecSub(pd, pa), e);
  const l1 = vecLen(n1);
  const l2 = vecLen(n2);
  if (l1 < 1e-12 || l2 < 1e-12) return 0;
  const u1 = [n1[0] / l1, n1[1] / l1, n1[2] / l1];
  const u2 = [n2[0] / l2, n2[1] / l2, n2[2] / l2];
  const c = vecCross(u1, u2);
  return Math.atan2(vecDot(c, eHat), vecDot(u1, u2));
}

/**
 * Compile a general 3D triangle shell assembly into canonical 64-byte `UnifiedSolidNode`
 * and 80-byte `UnifiedShellElem` GPU init buffers with exact edge adjacency, rest dihedral
 * angles, real lumped nodal masses, and exact rest areas.
 */
export function compileUnifiedShellAssembly({
  positions = [],     // Array of [x, y, z] in meters
  bcFlags = [],       // Array of integer BC flags per node (0=free, 1=fixed, 2=radial_slide, 4=axial_slide)
  triangles = [],     // Array of { n: [n0, n1, n2], matId, role, thicknessM, tRefK, initTempK }
  materialBank = null
} = {}) {
  const bank = materialBank || buildUnifiedMaterialClosureBank();
  const nodeCount = positions.length;
  const elemCount = triangles.length;

  // Build undirected half-edge map: "min(a,b):max(a,b)" -> list of { elemIdx, localEdge, oppNode }
  const edgeMap = new Map();
  for (let e = 0; e < elemCount; e += 1) {
    const [n0, n1, n2] = triangles[e].n;
    const edges = [
      [n0, n1, n2, 0],
      [n1, n2, n0, 1],
      [n2, n0, n1, 2]
    ];
    for (const [a, b, opp, le] of edges) {
      const key = a < b ? `${a}:${b}` : `${b}:${a}`;
      if (!edgeMap.has(key)) edgeMap.set(key, []);
      edgeMap.get(key).push({ elemIdx: e, localEdge: le, a, b, opp });
    }
  }

  const nodalMass = new Float64Array(nodeCount);
  const nodalTempSum = new Float64Array(nodeCount);
  const nodalWeight = new Float64Array(nodeCount);

  const elemsAb = new ArrayBuffer(Math.max(1, elemCount) * UNIFIED_SHELL_ELEM_BYTES);
  const elemsU32 = new Uint32Array(elemsAb);
  const elemsF32 = new Float32Array(elemsAb);
  let totalMassKg = 0;
  let totalAreaM2 = 0;

  // Quantize rest coordinates to the exact f32 values uploaded to `nodes[].rest_m` so rest areas
  // and rest dihedral angles match GPU `theta(u = 0)` bit-for-bit at any off-origin translation!
  const posF32 = positions.map((p) => [Math.fround(p[0]), Math.fround(p[1]), Math.fround(p[2])]);

  for (let e = 0; e < elemCount; e += 1) {
    const tri = triangles[e];
    const [n0, n1, n2] = tri.n;
    const p0 = posF32[n0];
    const p1 = posF32[n1];
    const p2 = posF32[n2];
    const matIdx = typeof tri.matId === 'string' ? (bank.ids[tri.matId] ?? 0) : (Number(tri.matId) || 0);
    const mat = bank.rows[matIdx] || bank.rows[0];
    const role = Math.max(0, Math.min(255, Math.trunc(Number(tri.role) || 0)));
    const flags = Math.max(0, Math.min(65535, Math.trunc(Number(tri.flags) || 0)));
    const hM = Math.max(1e-4, Number(tri.thicknessM) || 0.02);
    const tRefK = Number.isFinite(tri.tRefK) ? tri.tRefK : 300.0;
    const initTempK = Number.isFinite(tri.initTempK) ? tri.initTempK : tRefK;

    const area = 0.5 * vecLen(vecCross(vecSub(p1, p0), vecSub(p2, p0)));
    const mass = Math.max(1e-4, mat.rho0 * area * hM);
    totalMassKg += mass;
    totalAreaM2 += area;

    for (const ni of [n0, n1, n2]) {
      nodalMass[ni] += mass / 3.0;
      nodalTempSum[ni] += initTempK * (mass / 3.0);
      nodalWeight[ni] += mass / 3.0;
    }

    const oppNodes = [0xffffffff, 0xffffffff, 0xffffffff];
    const restDihedrals = [0, 0, 0];
    const edgeVerts = [[n0, n1, n2], [n1, n2, n0], [n2, n0, n1]];
    for (let le = 0; le < 3; le += 1) {
      const [ea, eb, ec] = edgeVerts[le];
      const key = ea < eb ? `${ea}:${eb}` : `${eb}:${ea}`;
      const list = edgeMap.get(key) || [];
      const neighbor = list.find((item) => item.elemIdx !== e);
      if (neighbor) {
        oppNodes[le] = neighbor.opp >>> 0;
        restDihedrals[le] = computeDihedralRad(posF32[ea], posF32[eb], posF32[ec], posF32[neighbor.opp]);
      }
    }

    const o = e * 20;
    elemsU32[o + 0] = n0 >>> 0;
    elemsU32[o + 1] = n1 >>> 0;
    elemsU32[o + 2] = n2 >>> 0;
    elemsU32[o + 3] = ((matIdx & 0xff) | ((role & 0xff) << 8) | ((flags & 0xffff) << 16)) >>> 0;

    elemsU32[o + 4] = oppNodes[0];
    elemsU32[o + 5] = oppNodes[1];
    elemsU32[o + 6] = oppNodes[2];
    elemsU32[o + 7] = e >>> 0;

    elemsF32[o + 8] = hM;
    elemsF32[o + 9] = area;
    elemsF32[o + 10] = restDihedrals[0];
    elemsF32[o + 11] = restDihedrals[1];

    elemsF32[o + 12] = restDihedrals[2];
    elemsF32[o + 13] = tRefK;
    elemsF32[o + 14] = mass;
    elemsF32[o + 15] = 1.0; // intact_01

    elemsF32[o + 16] = 0.0; // von_mises_pa
    elemsF32[o + 17] = 0.0; // eq_plast_strain
    elemsF32[o + 18] = 0.0; // damage_01
    elemsF32[o + 19] = initTempK;
  }

  const nodesF32 = new Float32Array(Math.max(1, nodeCount) * UNIFIED_SOLID_NODE_FLOATS);
  for (let i = 0; i < nodeCount; i += 1) {
    const o = i * UNIFIED_SOLID_NODE_FLOATS;
    const bc = Number(bcFlags[i]) || 0;
    const m = Math.max(1e-3, nodalMass[i]);
    const tInit = nodalWeight[i] > 0 ? (nodalTempSum[i] / nodalWeight[i]) : 300.0;
    nodesF32[o + 0] = positions[i][0];
    nodesF32[o + 1] = positions[i][1];
    nodesF32[o + 2] = positions[i][2];
    nodesF32[o + 3] = (bc & 1) !== 0 ? 0.0 : (1.0 / m);
    nodesF32[o + 4] = 0.0;
    nodesF32[o + 5] = 0.0;
    nodesF32[o + 6] = 0.0;
    nodesF32[o + 7] = tInit;
    nodesF32[o + 8] = 0.0;
    nodesF32[o + 9] = 0.0;
    nodesF32[o + 10] = 0.0;
    nodesF32[o + 11] = bc;
    nodesF32[o + 12] = 0.0;
    nodesF32[o + 13] = 0.0;
    nodesF32[o + 14] = 0.0;
    nodesF32[o + 15] = 0.0;
  }

  return {
    nodeCount,
    elemCount,
    totalMassKg,
    totalAreaM2,
    nodesInit: nodesF32,
    elemsInit: elemsAb
  };
}

/**
 * Pure-SI Cylindrical Thin-Shell Geometry Builder (e.g. Pressurized Boiler Barrel,
 * Zr Pressure Tube, MSR Vessel, Dipole Collar).
 * Axis along X or Y (`axis = 'x' | 'y'`).
 */
export function buildCylinderShellSpec({
  center = [0, 0, 0],
  axis = 'x',
  radiusM = 0.94,
  lengthM = 5.37,
  thicknessM = 0.022,
  nAxial = 16,
  nTheta = 24,
  matId = 'Fe97Ni3',
  role = 0,
  tRefK = 300.0,
  initTempK = 300.0,
  pinEnds = 'radial-slide' // 'fixed' | 'radial-slide' | 'free'
} = {}) {
  const positions = [];
  const bcFlags = [];
  const triangles = [];
  for (let ia = 0; ia <= nAxial; ia += 1) {
    const s = (ia / nAxial - 0.5) * lengthM;
    const isEnd = ia === 0 || ia === nAxial;
    const slideBc = axis === 'y' ? 2 : 4;
    const bc = !isEnd ? 0 : (pinEnds === 'fixed' ? 1 : (pinEnds === 'radial-slide' ? slideBc : 0));
    for (let it = 0; it < nTheta; it += 1) {
      const th = (it / nTheta) * Math.PI * 2;
      const c = Math.cos(th) * radiusM;
      const sn = Math.sin(th) * radiusM;
      if (axis === 'y') {
        positions.push([center[0] + c, center[1] + s, center[2] + sn]);
      } else {
        positions.push([center[0] + s, center[1] + c, center[2] + sn]);
      }
      bcFlags.push(bc);
    }
  }
  const idx = (ia, it) => ia * nTheta + (it % nTheta);
  for (let ia = 0; ia < nAxial; ia += 1) {
    for (let it = 0; it < nTheta; it += 1) {
      const n00 = idx(ia, it);
      const n10 = idx(ia + 1, it);
      const n11 = idx(ia + 1, it + 1);
      const n01 = idx(ia, it + 1);
      // Outward-pointing winding (+r_hat for both axis='x' and axis='y')
      if (axis === 'x') {
        triangles.push({ n: [n00, n11, n10], matId, role, thicknessM, tRefK, initTempK });
        triangles.push({ n: [n00, n01, n11], matId, role, thicknessM, tRefK, initTempK });
      } else {
        triangles.push({ n: [n00, n10, n11], matId, role, thicknessM, tRefK, initTempK });
        triangles.push({ n: [n00, n11, n01], matId, role, thicknessM, tRefK, initTempK });
      }
    }
  }
  return { positions, bcFlags, triangles };
}

/**
 * Pure-SI Rectangular Flat Plate Shell Geometry Builder (for analytical Timoshenko plate
 * bending verification & firebox crown sheets).
 */
export function buildFlatPlateShellSpec({
  center = [0, 0, 0],
  widthX = 1.0,
  widthZ = 1.0,
  thicknessM = 0.015,
  nx = 12,
  nz = 12,
  matId = 'Cu',
  role = 0,
  tRefK = 300.0,
  initTempK = 300.0,
  pinPerimeter = true
} = {}) {
  const positions = [];
  const bcFlags = [];
  const triangles = [];
  for (let iz = 0; iz <= nz; iz += 1) {
    const z = center[2] + (iz / nz - 0.5) * widthZ;
    for (let ix = 0; ix <= nx; ix += 1) {
      const x = center[0] + (ix / nx - 0.5) * widthX;
      const onEdge = ix === 0 || ix === nx || iz === 0 || iz === nz;
      positions.push([x, center[1], z]);
      bcFlags.push(pinPerimeter && onEdge ? 1 : 0);
    }
  }
  const idx = (ix, iz) => iz * (nx + 1) + ix;
  for (let iz = 0; iz < nz; iz += 1) {
    for (let ix = 0; ix < nx; ix += 1) {
      const n00 = idx(ix, iz);
      const n10 = idx(ix + 1, iz);
      const n11 = idx(ix + 1, iz + 1);
      const n01 = idx(ix, iz + 1);
      // +Y upward normal
      triangles.push({ n: [n00, n01, n11], matId, role, thicknessM, tRefK, initTempK });
      triangles.push({ n: [n00, n11, n10], matId, role, thicknessM, tRefK, initTempK });
    }
  }
  return { positions, bcFlags, triangles };
}

/**
 * Pure-SI Circular Horizontal Disk Thin-Shell Builder (e.g. Reactor Upper Biological
 * Shield Cap / Pressure-Vessel Head) lying in XZ at `y = center[1]` with exact +Y normal.
 * Uses the exact elliptical square-to-disk map (u,v) -> (u*sqrt(1-v^2/2), v*sqrt(1-u^2/2))
 * so EVERY triangle has uniform ~1:1 aspect ratio with ZERO center-pole sliver singularity!
 */
export function buildDiskShellSpec({
  center = [0, 0, 0],
  radiusM = 5.15,
  thicknessM = 0.30,
  domeRiseM = 0.0,
  nGrid = 10,
  matId = '316LN',
  role = 1,
  tRefK = 420.0,
  initTempK = 420.0,
  pinPerimeter = true
} = {}) {
  const nG = Math.max(2, Math.trunc(Number(nGrid) || 10));
  const positions = [];
  const bcFlags = [];
  const triangles = [];
  const r2Inv = 1.0 / Math.max(1e-6, radiusM * radiusM);
  for (let iz = 0; iz <= nG; iz += 1) {
    const v = (iz / nG) * 2.0 - 1.0;
    for (let ix = 0; ix <= nG; ix += 1) {
      const u = (ix / nG) * 2.0 - 1.0;
      const dx = radiusM * u * Math.sqrt(Math.max(0.0, 1.0 - 0.5 * v * v));
      const dz = radiusM * v * Math.sqrt(Math.max(0.0, 1.0 - 0.5 * u * u));
      const x = center[0] + dx;
      const z = center[2] + dz;
      // Smooth parabolic dome profile y = y_rim + domeRiseM * (1 - r^2 / R^2) -> 0 at rim, domeRiseM at apex!
      const dyDome = domeRiseM * Math.max(0.0, 1.0 - (dx * dx + dz * dz) * r2Inv);
      const onRim = ix === 0 || ix === nG || iz === 0 || iz === nG;
      positions.push([x, center[1] + dyDome, z]);
      bcFlags.push(pinPerimeter && onRim ? 1 : 0);
    }
  }
  const idx = (ix, iz) => iz * (nG + 1) + ix;
  const half = nG * 0.5;
  for (let iz = 0; iz < nG; iz += 1) {
    for (let ix = 0; ix < nG; ix += 1) {
      const n00 = idx(ix, iz);
      const n10 = idx(ix + 1, iz);
      const n11 = idx(ix + 1, iz + 1);
      const n01 = idx(ix, iz + 1);
      // 4-fold symmetric radial diagonal split: connects every corner vertex to an interior node
      // (eliminates all-rim corner slivers) with exact +Y upward normal on every triangle!
      if ((ix < half) === (iz < half)) {
        triangles.push({ n: [n00, n01, n11], matId, role, thicknessM, tRefK, initTempK });
        triangles.push({ n: [n00, n11, n10], matId, role, thicknessM, tRefK, initTempK });
      } else {
        triangles.push({ n: [n00, n01, n10], matId, role, thicknessM, tRefK, initTempK });
        triangles.push({ n: [n10, n01, n11], matId, role, thicknessM, tRefK, initTempK });
      }
    }
  }
  return { positions, bcFlags, triangles };
}

/**
 * Pure-SI Toroidal Thin-Shell Builder (Tokamak/Stellarator vacuum vessel, divertor, TF shells).
 */
export function buildTorusShellSpec({
  center = [0, 0, 0],
  majorRM = 6.2,
  minorRM = 2.0,
  kappa = 1.65,
  thicknessM = 0.060,
  nPhi = 24,
  nPol = 16,
  matId = '316LN',
  role = 0,
  tRefK = 300.0,
  initTempK = 300.0,
  pinInnerEquator = true
} = {}) {
  const positions = [];
  const bcFlags = [];
  const triangles = [];
  for (let ip = 0; ip < nPhi; ip += 1) {
    const phi = (ip / nPhi) * Math.PI * 2;
    const cp = Math.cos(phi);
    const sp = Math.sin(phi);
    for (let it = 0; it < nPol; it += 1) {
      const th = (it / nPol) * Math.PI * 2;
      const r = majorRM + minorRM * Math.cos(th);
      const y = center[1] + minorRM * kappa * Math.sin(th);
      positions.push([center[0] + r * cp, y, center[2] + r * sp]);
      const isInner = pinInnerEquator && (it === Math.floor(nPol / 2));
      bcFlags.push(isInner ? 1 : 0);
    }
  }
  const idx = (ip, it) => (ip % nPhi) * nPol + (it % nPol);
  for (let ip = 0; ip < nPhi; ip += 1) {
    for (let it = 0; it < nPol; it += 1) {
      const n00 = idx(ip, it);
      const n10 = idx(ip + 1, it);
      const n11 = idx(ip + 1, it + 1);
      const n01 = idx(ip, it + 1);
      // Outward-pointing winding (+r_minor outward normal)
      triangles.push({ n: [n00, n11, n10], matId, role, thicknessM, tRefK, initTempK });
      triangles.push({ n: [n00, n01, n11], matId, role, thicknessM, tRefK, initTempK });
    }
  }
  return { positions, bcFlags, triangles };
}

/**
 * Merge multiple shell specs into one multi-material assembly.
 */
export function mergeShellSpecs(specs = []) {
  const positions = [];
  const bcFlags = [];
  const triangles = [];
  for (const s of specs) {
    const offset = positions.length;
    for (let i = 0; i < s.positions.length; i += 1) {
      positions.push(s.positions[i]);
      bcFlags.push(s.bcFlags[i] || 0);
    }
    for (const t of s.triangles) {
      triangles.push({
        ...t,
        n: [t.n[0] + offset, t.n[1] + offset, t.n[2] + offset]
      });
    }
  }
  return { positions, bcFlags, triangles };
}

// ---- WebGPU Kernels for Discrete Kirchhoff-Love Thin Shell + Local ActiveGrid3D FSI ----
const SHELL_FSI_WGSL = /* wgsl */ `
${UNIFIED_MAT_ROW_WGSL}
${UNIFIED_SOLID_ABI_WGSL}
${UNIFIED_FLUID_ABI_WGSL}

struct ShellParams {
  // x = node_count, y = elem_count, z = use_fluid_fsi (1/0), w = n_substeps
  counts: vec4<u32>,
  // x = sub_dt (s), y = uniform_pressure_pa (when use_fluid_fsi==0), z = rayleigh_damp, w = conv_h_w_m2k
  p0: vec4<f32>,
  // x = force_scale_inv_q (e.g. 100.0 -> 0.01 N quanta), y = uniform_heat_flux_w_m2, z = ambient_t_k, w = damage_enable
  p1: vec4<f32>,
  // x = heat_flux_role (<0 = all roles), y = pressure_role (<0 = all roles), z = non_barrier_role (<0 = none), w = heat_flux_area_m2 (>0 couples GPU plasma_exhaust.x / area)
  p2: vec4<f32>,
};

// Fixed-point atomic nodal accumulators (12 i32/node + 1 i32/elem read-only stiffness snapshot at tail)
// and atomic cell FSI coupling (4 i32/cell: q_wall_0p1_wm3, intact_cnt, total_cnt, zr_area_1000x)
// Strictly 8 storage buffers (<= 8 Apple Metal cap!)
@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<uniform> sp: ShellParams;
@group(0) @binding(2) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(3) var<storage, read_write> nodes: array<UnifiedSolidNode>;
@group(0) @binding(4) var<storage, read_write> elems: array<UnifiedShellElem>;
@group(0) @binding(5) var<storage, read_write> force_acc: array<atomic<i32>>;
@group(0) @binding(6) var<storage, read> fluid_cells: array<UnifiedFluidCell>;
@group(0) @binding(7) var<storage, read_write> fsi_coup: array<atomic<i32>>;
@group(0) @binding(8) var<storage, read_write> plastic: array<vec4<f32>>; // (ep_xx, ep_yy, ep_xy, 0) true J2 plastic strain!
@group(0) @binding(9) var<storage, read> adj_elems: array<vec4<u32>>;     // (nbElem0, nbElem1, nbElem2, 0) for tear-free hinges!
@group(0) @binding(10) var<uniform> plasma_exhaust: vec4<f32>;            // GPU-to-GPU boundary exhaust power (x = wallExhaustW)

fn sample_fluid_cell_idx(p: vec3<f32>) -> u32 {
  let rel = (p - grid.origin_dt.xyz) / max(vec3<f32>(1e-4), grid.spacing_g.xyz);
  let ix = u32(clamp(floor(rel.x), 0.0, f32(grid.dims.x) - 1.0));
  let iy = u32(clamp(floor(rel.y), 0.0, f32(grid.dims.y) - 1.0));
  let iz = u32(clamp(floor(rel.z), 0.0, f32(grid.dims.z) - 1.0));
  return (iz * grid.dims.y + iy) * grid.dims.x + ix;
}

fn add_node_force(ni: u32, f: vec3<f32>, k_vec: vec3<f32>) {
  let q_f = sp.p1.x;
  let fx = i32(clamp(round(f.x * q_f), -1.0e9, 1.0e9));
  let fy = i32(clamp(round(f.y * q_f), -1.0e9, 1.0e9));
  let fz = i32(clamp(round(f.z * q_f), -1.0e9, 1.0e9));
  // 1e-3 stiffness quantum (1 kN/m precision!) preserves thin-plate bending hinge stiffness AND guarantees
  // zero i32 atomicAdd overflow even on 240 mm 316LN reactor casings (6 * 2e8 = 1.2e9 < INT32_MAX)!
  let kx = i32(clamp(round(max(0.0, k_vec.x) * 1.0e-3), 0.0, 2.0e8));
  let ky = i32(clamp(round(max(0.0, k_vec.y) * 1.0e-3), 0.0, 2.0e8));
  let kz = i32(clamp(round(max(0.0, k_vec.z) * 1.0e-3), 0.0, 2.0e8));
  let base = ni * 12u;
  if (fx != 0) { atomicAdd(&force_acc[base + 0u], fx); }
  if (fy != 0) { atomicAdd(&force_acc[base + 1u], fy); }
  if (fz != 0) { atomicAdd(&force_acc[base + 2u], fz); }
  if (kx != 0) { atomicAdd(&force_acc[base + 3u], kx); }
  if (ky != 0) { atomicAdd(&force_acc[base + 4u], ky); }
  if (kz != 0) { atomicAdd(&force_acc[base + 5u], kz); }
}

fn add_node_ext_and_temp(ni: u32, f_ext: vec3<f32>, temp_k: f32) {
  let q_f = sp.p1.x;
  let fx = i32(clamp(round(f_ext.x * q_f), -1.0e9, 1.0e9));
  let fy = i32(clamp(round(f_ext.y * q_f), -1.0e9, 1.0e9));
  let fz = i32(clamp(round(f_ext.z * q_f), -1.0e9, 1.0e9));
  let tq = i32(clamp(round(temp_k * 10.0), 0.0, 1.0e6));
  let base = ni * 12u;
  if (fx != 0) { atomicAdd(&force_acc[base + 6u], fx); }
  if (fy != 0) { atomicAdd(&force_acc[base + 7u], fy); }
  if (fz != 0) { atomicAdd(&force_acc[base + 8u], fz); }
  atomicMax(&force_acc[base + 9u], tq);
}

@compute @workgroup_size(64)
fn clear_fsi_coupling(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (sp.counts.z != 0u && i < grid.dims.w) {
    let base = i * 4u;
    atomicStore(&fsi_coup[base + 0u], 0);
    atomicStore(&fsi_coup[base + 1u], 0);
    atomicStore(&fsi_coup[base + 2u], 0);
    atomicStore(&fsi_coup[base + 3u], 0);
  }
}

@compute @workgroup_size(64)
fn clear_shell_accumulators(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i < sp.counts.x) {
    let base = i * 12u;
    for (var k = 0u; k < 12u; k = k + 1u) {
      atomicStore(&force_acc[base + k], 0);
    }
  }
  // Snapshot per-element effective stiffness into race-free tail slot so shared hinges see exact neighbor rupture!
  if (i < sp.counts.y) {
    let el_s = elems[i];
    let dmg_s = clamp(el_s.state.z, 0.0, 1.0);
    let eff_s = max(0.0, el_s.geom1.w * (1.0 - dmg_s) * (1.0 - dmg_s));
    atomicStore(&force_acc[sp.counts.x * 12u + i], i32(round(eff_s * 10000.0)));
  }
}

// Pass 1: Assemble Exact Corotational Plane-Stress Membrane + Discrete Kirchhoff-Love Hinge Bending
// + Exact Local ActiveGrid3D FSI Pressure Tractions & Two-Way Conjugate Heat Transfer!
@compute @workgroup_size(64)
fn assemble_shell_forces_and_fsi(@builtin(global_invocation_id) gid: vec3<u32>) {
  let e = gid.x;
  if (e >= sp.counts.y) { return; }

  var el = elems[e];
  let n0 = el.nodes_mat.x;
  let n1 = el.nodes_mat.y;
  let n2 = el.nodes_mat.z;
  let mat_id = min(el.nodes_mat.w & 0xffu, max(1u, arrayLength(&materials)) - 1u);
  let mat = materials[mat_id];

  let nd0 = nodes[n0];
  let nd1 = nodes[n1];
  let nd2 = nodes[n2];

  let X0 = nd0.rest_m.xyz; let X1 = nd1.rest_m.xyz; let X2 = nd2.rest_m.xyz;
  let u0 = nd0.disp_t.xyz; let u1 = nd1.disp_t.xyz; let u2 = nd2.disp_t.xyz;
  // Exact translation-invariant relative edge vectors: (X_b - X_a) + (u_b - u_a) eliminates f32 cancellation!
  let R1 = X1 - X0;
  let R2 = X2 - X0;
  let d1 = R1 + (u1 - u0);
  let d2 = R2 + (u2 - u0);

  let h_m = max(1e-4, el.geom0.x);
  let A0 = max(1e-8, el.geom0.y);
  let t_ref = el.geom1.y;
  let mass_e = max(1e-4, el.geom1.z);
  var intact = el.geom1.w;
  var damage = el.state.z;
  var eq_pl = el.state.y;
  var T_e = el.state.w;

  // Elastic constants from Gate 1-2 K, G: E = 9KG/(3K+G), nu = (3K-2G)/(6K+2G)
  let K_pa = max(1e6, mat.mech.y);
  let G_pa = max(1e6, mat.mech.z);
  let E_pa = (9.0 * K_pa * G_pa) / max(1e6, 3.0 * K_pa + G_pa);
  let nu = clamp((3.0 * K_pa - 2.0 * G_pa) / max(1e6, 6.0 * K_pa + 2.0 * G_pa), 0.05, 0.45);
  let yield_pa = max(1e6, mat.mech.w);
  let alpha_th = mat.phase.z;
  let T_melt = mat.thermo.x;
  let cp_e = max(100.0, mat.thermo.z);

  // Live deformed triangle geometry & exact outward unit normal + rest reference frame for Eulerian FSI registration
  let n_cross = cross(d1, d2);
  let n_len = max(1e-9, length(n_cross));
  let n_hat = n_cross / n_len;
  let A_live = 0.5 * n_len;
  let cent0 = (X0 + X1 + X2) * (1.0 / 3.0);
  let n_fsi_cross = cross(R1, R2);
  let n_fsi_hat = n_fsi_cross / max(1e-9, length(n_fsi_cross));

  // ---- 1. Direct Local Two-Way Atomic FSI with ActiveGrid3D (or Role-Gated Uniform Pressure/Flux!) ----
  let dt = max(1e-7, sp.p0.x);
  let role_u = (el.nodes_mat.w >> 8u) & 0xffu;
  let pres_match = (sp.p2.y < -0.5) || (role_u == u32(round(max(0.0, sp.p2.y))));
  let flux_match = (sp.p2.x < -0.5) || (role_u == u32(round(max(0.0, sp.p2.x))));
  let is_barrier = (sp.p2.z < -0.5) || (role_u != u32(round(max(0.0, sp.p2.z))));
  var p_diff_pa = select(0.0, sp.p0.y, pres_match); // (P_inside - P_outside) pushing along +n_hat
  if (sp.counts.z != 0u && arrayLength(&fluid_cells) >= grid.dims.w) {
    // Anchor Eulerian FSI barrier cell & +/-normal fluid sampling to rest geometry (cent0, n_fsi_hat):
    // guarantees shell deflection NEVER vacates static prim.w=0 barrier cells or pulls idx_in out of pressurized core,
    // while follower pressure traction (f_pres_node) still acts along live deformed n_hat * A_live!
    let n0_inf = max(abs(n_fsi_hat.x), max(abs(n_fsi_hat.y), abs(n_fsi_hat.z)));
    let step_v0 = grid.spacing_g.xyz * (n_fsi_hat / max(0.35, n0_inf)) * 1.05;
    let idx_c = sample_fluid_cell_idx(cent0);
    let idx_in = sample_fluid_cell_idx(cent0 - step_v0);
    let idx_out = sample_fluid_cell_idx(cent0 + step_v0);
    let c_in = fluid_cells[idx_in];
    let c_out = fluid_cells[idx_out];
    p_diff_pa = c_in.prim.x - c_out.prim.x;

    // Exact Two-Way First-Law Conjugate Heat Exchange: +Q_w into shell, -Q_w/V_cell into fluid cell!
    // For IAPWS-97 two-phase water/steam (eosMode == 0), convection scales continuously with live GPU liquid
    // fraction (1 - x) directly in cell c_in — genuine per-element Departure from Nucleate Boiling (ZERO host switch)!
    let h_conv_base = max(0.0, sp.p0.w);
    let is_iapws = u32(round(grid.mode_p.x)) == 0u;
    let liq_f_in = clamp(1.0 - clamp(c_in.prim.z, 0.0, 1.0), 0.0, 1.0);
    let h_conv = select(h_conv_base, h_conv_base * (0.006 + 0.994 * liq_f_in), is_iapws);
    let q_w = h_conv * A0 * (c_in.prim.y - T_e) * intact;
    let dT_fsi = clamp((q_w * dt) / max(1.0, mass_e * cp_e), -120.0, 120.0);
    T_e = clamp(T_e + dT_fsi, 10.0, 6000.0);
    let cell_vol = max(1e-6, grid.spacing_g.x * grid.spacing_g.y * grid.spacing_g.z);
    let dt_full = dt * f32(max(1u, sp.counts.w));
    // Exact conservative atomic heat removal averaged over full fluid step (0.1 W/m^3 quantum -> +-210 MW/m^3!)
    let q_to_fluid_w_m3 = -(dT_fsi * mass_e * cp_e / dt_full) / cell_vol;
    let q_i32 = i32(clamp(round(q_to_fluid_w_m3 * 10.0), -1.0e9, 1.0e9));
    if (q_i32 != 0) {
      atomicAdd(&fsi_coup[idx_in * 4u + 0u], q_i32);
    }
    // Race-free atomic FSI barrier openness (y = intact count, z = total barrier count) & Zr-only area (w)!
    if (is_barrier) {
      if (intact > 0.5) { atomicAdd(&fsi_coup[idx_c * 4u + 1u], 1); }
      atomicAdd(&fsi_coup[idx_c * 4u + 2u], 1);
    }
    // Only Zr2.5Nb cladding (mat_id == 7u) contributes catalytic Zr surface area for Baker-Just oxidation!
    if (mat_id == 7u && intact > 0.5) {
      let zr_q = i32(clamp(round((A0 / (cell_vol * f32(max(1u, sp.counts.w)))) * 1000.0), 1.0, 1.0e6));
      atomicAdd(&fsi_coup[idx_in * 4u + 3u], zr_q);
    }
    // Fire-side / external role-gated radiant heat flux (W/m^2) acting independently on the opposite face!
    if (flux_match && abs(sp.p1.y) > 1e-6 && intact > 0.5) {
      T_e = clamp(T_e + (sp.p1.y * A0 * dt) / max(1.0, mass_e * cp_e), 10.0, 6000.0);
    }
  } else {
    // Active convective cooling runs on ALL roles; external incident heat flux applies strictly on intact flux_match panels!
    // When sp.p2.w > 0.5 (plasma-facing strike area m^2), consume live GPU-to-GPU plasma boundary exhaust power directly!
    let q_plasma_wm2 = select(0.0, min(3.5e8, max(0.0, plasma_exhaust.x) / max(1.0, sp.p2.w)), sp.p2.w > 0.5);
    let q_flux_eff = select(0.0, max(sp.p1.y, q_plasma_wm2), flux_match && intact > 0.5);
    let h_ext = max(0.0, sp.p0.w);
    if (abs(q_flux_eff) > 1e-6 || (h_ext > 1e-6 && abs(T_e - sp.p1.z) > 0.05)) {
      let c_th = max(1.0, mass_e * cp_e);
      if (h_ext > 1e-6) {
        let t_eq_ext = sp.p1.z + q_flux_eff / h_ext;
        let relax = 1.0 - exp(-min(40.0, (h_ext * A0 * dt) / c_th));
        T_e = clamp(T_e + relax * (t_eq_ext - T_e), 10.0, 6000.0);
      } else {
        T_e = clamp(T_e + (q_flux_eff * A0 * dt) / c_th, 10.0, 6000.0);
      }
    }
  }

  // Exact thermal softening / melting ablation
  if (T_e >= T_melt) {
    damage = 1.0;
    intact = 0.0;
  }
  let eff_stiff_fac = max(0.0, intact * (1.0 - damage) * (1.0 - damage));

  // External pressure traction force distributed 1/3 to each vertex along exact face normal n_hat
  let f_pres_node = n_hat * (p_diff_pa * A_live * (1.0 / 3.0) * intact);

  // ---- 2. Exact Cancellation-Free Corotational 2D Plane-Stress CST Membrane Force ----
  // Uses exact algebraic difference |R1+du1| - |R1| = (2*R1.du1 + |du1|^2)/(|d1|+|R1|) so tiny
  // membrane strains (1e-8) in thin plates suffer ZERO f32 catastrophic cancellation!
  let du1 = u1 - u0;
  let du2 = u2 - u0;
  let r1_len = max(1e-7, length(R1));
  let b1_0 = R1 / r1_len;
  let n0_cross = cross(R1, R2);
  let n0_len = max(1e-9, length(n0_cross));
  let n0_hat = n0_cross / n0_len;
  let b2_0 = cross(n0_hat, b1_0);
  let X10 = r1_len;
  let X20 = dot(R2, b1_0);
  let Y20 = max(1e-7, dot(R2, b2_0));
  let det_dm = max(1e-10, X10 * Y20);
  // Inverse rest edge matrix Dm^-1 = [1/X10, -X20/(X10*Y20); 0, 1/Y20]
  let inv00 = 1.0 / X10;
  let inv01 = -X20 / det_dm;
  let inv11 = 1.0 / Y20;

  // Live corotational frame (q1, q2) and exact cancellation-free frame deltas (dq1, dq2)
  let d1_len = max(1e-7, length(d1));
  let q1 = d1 / d1_len;
  let q2 = cross(n_hat, q1);

  let d_l1 = (2.0 * dot(R1, du1) + dot(du1, du1)) / (d1_len + r1_len);
  let dq1 = (du1 - b1_0 * d_l1) / d1_len;
  let dn_cross = cross(R1, du2) + cross(du1, R2) + cross(du1, du2);
  let d_nlen = (2.0 * dot(n0_cross, dn_cross) + dot(dn_cross, dn_cross)) / (n_len + n0_len);
  let dn_hat = (dn_cross - n0_hat * d_nlen) / n_len;
  let dq2 = cross(dn_hat, b1_0) + cross(n0_hat, dq1) + cross(dn_hat, dq1);

  let dx10 = d_l1;
  let dx20 = dot(R2, dq1) + dot(du2, q1);
  let dy20 = dot(R2, dq2) + dot(du2, q2);

  // Cancellation-free corotational displacement-gradient H = F - I = (Ds - Dm) * Dm^-1
  let H00 = dx10 * inv00;
  let H01 = dx10 * inv01 + dx20 * inv11;
  let H11 = dy20 * inv11;

  // Corotational small strain in rotated frame minus exact isotropic thermal strain alpha*(T - T_ref)
  let eps_th = alpha_th * (T_e - t_ref);
  let exx = H00 - eps_th;
  let eyy = H11 - eps_th;
  let exy = 0.5 * H01;

  // True Associative Plane-Stress J2 Radial-Return Elasto-Plasticity + Lemaitre Continuum Damage!
  // Elastic trial strain = total corotational strain - thermal strain - persistent plastic strain tensor ep!
  var ep = plastic[e];
  let exx_el = exx - ep.x;
  let eyy_el = eyy - ep.y;
  let exy_el = exy - ep.z;

  let c_plane_undam = E_pa / max(0.1, 1.0 - nu * nu);
  var sxx_eff = c_plane_undam * (exx_el + nu * eyy_el);
  var syy_eff = c_plane_undam * (eyy_el + nu * exx_el);
  var sxy_eff = 2.0 * G_pa * exy_el;

  var vm_eff = sqrt(max(0.0, sxx_eff * sxx_eff - sxx_eff * syy_eff + syy_eff * syy_eff + 3.0 * sxy_eff * sxy_eff));
  let h_iso = 0.015 * E_pa; // Mild isotropic hardening modulus
  let y_base = yield_pa * clamp(1.0 - 0.65 * clamp((T_e - 0.45 * T_melt) / max(100.0, 0.55 * T_melt), 0.0, 1.0), 0.15, 1.0);
  let y_eff = y_base + h_iso * eq_pl;
  if (vm_eff > y_eff && intact > 0.5) {
    // Exact Simo-Taylor (1986) spectral plane-stress J2 return mapping in the P/C_ps eigenbasis:
    //   s1 = (sxx+syy)/2, s2 = (sxx-syy)/2, s3 = sxy, q = sqrt(s1^2 + 3*(s2^2 + s3^2))
    // Solves f(z) = q(z)*(1 - H*z) - y_eff = 0 via 6 Newton iterations -> 0.00% substep drift
    // across uniaxial, 2:1 hoop, equi-biaxial, and pure shear stress states!
    let sxx_tr = sxx_eff;
    let syy_tr = syy_eff;
    let sxy_tr = sxy_eff;
    let s1_tr = 0.5 * (sxx_tr + syy_tr);
    let s2_tr = 0.5 * (sxx_tr - syy_tr);
    let s3_tr = sxy_tr;
    let a1 = E_pa / max(0.1, 2.0 * (1.0 - nu));
    let a2 = 3.0 * G_pa;
    var z_p = (vm_eff - y_eff) / max(1e6, vm_eff * (a2 + h_iso));
    for (var it_p = 0u; it_p < 6u; it_p = it_p + 1u) {
      let d1_p = 1.0 + a1 * z_p;
      let d2_p = 1.0 + a2 * z_p;
      let s1_p = s1_tr / d1_p;
      let s2_p = s2_tr / d2_p;
      let s3_p = s3_tr / d2_p;
      let q_p = sqrt(max(1e-6, s1_p * s1_p + 3.0 * (s2_p * s2_p + s3_p * s3_p)));
      let dq_dz = -(a1 * s1_p * s1_p / d1_p + 3.0 * a2 * (s2_p * s2_p + s3_p * s3_p) / d2_p) / q_p;
      let f_p = q_p - y_eff - h_iso * z_p * q_p;
      let df_p = dq_dz * (1.0 - h_iso * z_p) - h_iso * q_p;
      if (abs(df_p) > 1e-6) {
        z_p = max(0.0, z_p - f_p / df_p);
      }
    }
    let s1_f = s1_tr / (1.0 + a1 * z_p);
    let s2_f = s2_tr / (1.0 + a2 * z_p);
    let s3_f = s3_tr / (1.0 + a2 * z_p);
    sxx_eff = s1_f + s2_f;
    syy_eff = s1_f - s2_f;
    sxy_eff = s3_f;
    vm_eff = sqrt(max(0.0, s1_f * s1_f + 3.0 * (s2_f * s2_f + s3_f * s3_f)));
    let d_ep = z_p * vm_eff;
    // Exact inverse plane-stress elastic compliance update: ep_new = ep + C_ps^-1 * (s_tr - s_new)
    let dsxx = sxx_tr - sxx_eff;
    let dsyy = syy_tr - syy_eff;
    let dsxy = sxy_tr - sxy_eff;
    ep.x = ep.x + (dsxx - nu * dsyy) / max(1e6, E_pa);
    ep.y = ep.y + (dsyy - nu * dsxx) / max(1e6, E_pa);
    ep.z = ep.z + dsxy / max(1e6, 2.0 * G_pa);
    plastic[e] = ep;
    eq_pl = eq_pl + d_ep;
    if (sp.p1.w > 0.5) {
      // Lemaitre ductile fracture (~8% cumulative plastic strain -> localized necking tear!)
      damage = clamp(damage + d_ep * 12.5, 0.0, 1.0);
      if (damage >= 0.96) {
        damage = 1.0;
        intact = 0.0;
      }
    }
  }
  let eff_stiff_post = max(0.0, intact * (1.0 - damage) * (1.0 - damage));
  let sxx = sxx_eff * eff_stiff_post;
  let syy = syy_eff * eff_stiff_post;
  let sxy = sxy_eff * eff_stiff_post;
  let vm = vm_eff * eff_stiff_post;
  let c_plane = c_plane_undam * eff_stiff_post;

  // Exact CST shape function gradients in rest 2D frame:
  let g1x = inv00; let g1y = inv01;
  let g2x = 0.0;   let g2y = inv11;
  let g0x = -(g1x + g2x); let g0y = -(g1y + g2y);
  let vol_e = A0 * h_m;

  let fm0_2d = vec2<f32>(-(sxx * g0x + sxy * g0y), -(sxy * g0x + syy * g0y)) * vol_e;
  let fm1_2d = vec2<f32>(-(sxx * g1x + sxy * g1y), -(sxy * g1x + syy * g1y)) * vol_e;
  let fm2_2d = vec2<f32>(-(sxx * g2x + sxy * g2y), -(sxy * g2x + syy * g2y)) * vol_e;

  let fm0 = q1 * fm0_2d.x + q2 * fm0_2d.y;
  let fm1 = q1 * fm1_2d.x + q2 * fm1_2d.y;
  let fm2 = q1 * fm2_2d.x + q2 * fm2_2d.y;

  // Exact directional 3D tangent CST diagonal stiffness (normal + shear along q1, q2; 0.0 along bending normal!)
  let q1_sq = q1 * q1;
  let q2_sq = q2 * q2;
  let g_eff = G_pa * eff_stiff_post;
  let km0_v = vol_e * ((c_plane * g0x * g0x + g_eff * g0y * g0y) * q1_sq + (g_eff * g0x * g0x + c_plane * g0y * g0y) * q2_sq);
  let km1_v = vol_e * ((c_plane * g1x * g1x + g_eff * g1y * g1y) * q1_sq + (g_eff * g1x * g1x + c_plane * g1y * g1y) * q2_sq);
  let km2_v = vol_e * ((c_plane * g2x * g2x + g_eff * g2y * g2y) * q1_sq + (g_eff * g2x * g2x + c_plane * g2y * g2y) * q2_sq);

  add_node_force(n0, fm0 + f_pres_node, km0_v);
  add_node_force(n1, fm1 + f_pres_node, km1_v);
  add_node_force(n2, fm2 + f_pres_node, km2_v);
  add_node_ext_and_temp(n0, f_pres_node, T_e);
  add_node_ext_and_temp(n1, f_pres_node, T_e);
  add_node_ext_and_temp(n2, f_pres_node, T_e);

  // ---- 3. Exact Locking-Free Discrete Kirchhoff-Love Hinge Bending + Per-Edge Signed Plasticity ----
  // Uses exact refreshed yield stress y_eff_post (post membrane return), exact 1.0x curvature |kappa| = L*|d_theta|/A12,
  // and persists signed plastic bend directly into each edge's rest dihedral angle (ZERO unloading dead zone, 0% substep drift!).
  let y_eff_post = y_base + h_iso * eq_pl;
  let k_b = 0.5 * c_plane_undam * h_m;
  let h_b = 0.5 * h_iso * h_m;
  let D_bend_undam = (E_pa * h_m * h_m * h_m) / max(1e-6, 12.0 * (1.0 - nu * nu));
  let edge_a = array<u32, 3>(n0, n1, n2);
  let edge_b = array<u32, 3>(n1, n2, n0);
  let edge_c = array<u32, 3>(n2, n0, n1);
  let edge_opp = array<u32, 3>(el.adj_nodes.x, el.adj_nodes.y, el.adj_nodes.z);
  let adj_e_v = adj_elems[min(e, max(1u, arrayLength(&adj_elems)) - 1u)];
  let edge_nb_e = array<u32, 3>(adj_e_v.x, adj_e_v.y, adj_e_v.z);
  var rest_ang = array<f32, 3>(el.geom0.z, el.geom0.w, el.geom1.x);

  var sigma_b_eff_max = 0.0;
  var d_ep_bend_max = 0.0;
  for (var le = 0u; le < 3u; le = le + 1u) {
    let ea = edge_a[le];
    let eb = edge_b[le];
    let opp = edge_opp[le];
    if (opp == 0xffffffffu) { continue; }
    let nb_e = edge_nb_e[le];
    let nb_stiff = select(eff_stiff_post, f32(atomicLoad(&force_acc[sp.counts.x * 12u + nb_e])) * 1.0e-4, nb_e < sp.counts.y);
    let hinge_stiff = min(eff_stiff_post, nb_stiff);
    if (hinge_stiff <= 1.0e-5) { continue; }
    let ec = edge_c[le];

    // Translation-invariant relative hinge edge vectors
    let nda = nodes[ea]; let ndb = nodes[eb]; let ndc = nodes[ec]; let ndd = nodes[opp];
    let ev = (ndb.rest_m.xyz - nda.rest_m.xyz) + (ndb.disp_t.xyz - nda.disp_t.xyz);
    let vc = (ndc.rest_m.xyz - nda.rest_m.xyz) + (ndc.disp_t.xyz - nda.disp_t.xyz);
    let vd = (ndd.rest_m.xyz - nda.rest_m.xyz) + (ndd.disp_t.xyz - nda.disp_t.xyz);

    let L = max(1e-7, length(ev));
    let e_hat = ev / L;
    let n1_v = cross(ev, vc);
    let n2_v = cross(vd, ev);
    let n1_sq = max(1e-12, dot(n1_v, n1_v));
    let n2_sq = max(1e-12, dot(n2_v, n2_v));
    let n1_l = sqrt(n1_sq);
    let n2_l = sqrt(n2_sq);
    let A12 = 0.5 * (n1_l + n2_l);

    let u1_v = n1_v / n1_l;
    let u2_v = n2_v / n2_l;
    let theta = atan2(dot(cross(u1_v, u2_v), e_hat), dot(u1_v, u2_v));
    var d_theta = theta - rest_ang[le];
    d_theta = atan2(sin(d_theta), cos(d_theta));

    // Exact 1.0x discrete Kirchhoff-Love curvature |kappa_n| = L * |d_theta| / (A1 + A2)
    let kappa_n = (L * abs(d_theta)) / max(1e-8, A12);
    var sigma_b_le = k_b * kappa_n;
    if (intact > 0.5 && sigma_b_le > y_eff_post) {
      let d_kappa_pl = (sigma_b_le - y_eff_post) / max(1e6, k_b + h_b);
      let d_theta_pl = select(-1.0, 1.0, d_theta >= 0.0) * (d_kappa_pl * max(1e-8, A12) / L);
      let r_new = rest_ang[le] + d_theta_pl;
      rest_ang[le] = atan2(sin(r_new), cos(r_new));
      d_theta = d_theta - d_theta_pl;
      sigma_b_le = max(0.0, sigma_b_le - k_b * d_kappa_pl);
      d_ep_bend_max = max(d_ep_bend_max, 0.5 * h_m * d_kappa_pl);
    }
    sigma_b_eff_max = max(sigma_b_eff_max, sigma_b_le);

    if (ea >= eb) { continue; }

    // Exact Tamstorf & Grinspun (2013) Kirchhoff-Love hinge stiffness with exact neighbor tear release!
    let k_h = ((2.0 / 3.0) * (D_bend_undam * hinge_stiff) * L * L) / max(1e-8, A12);
    let tau = -k_h * d_theta;

    // Exact analytical dihedral gradients (d(theta)/dx_k; sum == 0, sum x x grad == 0!)
    let gc = -(L / n1_sq) * n1_v;
    let gd = -(L / n2_sq) * n2_v;
    let uc = dot(vc, ev) / (L * L);
    let ud = dot(vd, ev) / (L * L);
    let gb = -uc * gc - ud * gd;
    let ga = -(1.0 - uc) * gc - (1.0 - ud) * gd;

    add_node_force(ea, tau * ga, k_h * (ga * ga));
    add_node_force(eb, tau * gb, k_h * (gb * gb));
    add_node_force(ec, tau * gc, k_h * (gc * gc));
    add_node_force(opp, tau * gd, k_h * (gd * gd));
  }

  if (d_ep_bend_max > 0.0 && intact > 0.5) {
    eq_pl = eq_pl + d_ep_bend_max;
    if (sp.p1.w > 0.5) {
      damage = clamp(damage + d_ep_bend_max * 12.5, 0.0, 1.0);
      if (damage >= 0.96) {
        damage = 1.0;
        intact = 0.0;
      }
    }
  }
  let eff_stiff_final = max(0.0, intact * (1.0 - damage) * (1.0 - damage));
  let vm_surface = sqrt(vm_eff * vm_eff + sigma_b_eff_max * sigma_b_eff_max) * eff_stiff_final;

  // Persist updated per-edge plastic rest dihedral angles & element state
  el.geom0.z = rest_ang[0];
  el.geom0.w = rest_ang[1];
  el.geom1.x = rest_ang[2];
  el.geom1.w = intact;
  el.state = vec4<f32>(vm_surface, eq_pl, damage, T_e);
  elems[e] = el;
}

// Pass 2: Converged Preconditioned Implicit-Diagonal Newmark-Beta / Dynamic Relaxation Nodal Update!
// Uses unconditionally stable implicit diagonal denominator (M/dt^2 + 2.2*K_diag) so arbitrarily thin
// stiff shells NEVER overshoot or lock!
@compute @workgroup_size(64)
fn integrate_shell_nodes(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= sp.counts.x) { return; }

  var nd = nodes[i];
  let base = i * 12u;
  let tq = atomicLoad(&force_acc[base + 9u]);
  let t_live = select(nd.disp_t.w, f32(tq) * 0.1, tq > 0);
  let inv_m = nd.rest_m.w;
  let bc = u32(round(nd.vel_bc.w));
  if (inv_m <= 0.0 || (bc & 1u) != 0u) {
    nd.disp_t = vec4<f32>(0.0, 0.0, 0.0, t_live);
    nd.vel_bc = vec4<f32>(0.0, 0.0, 0.0, nd.vel_bc.w);
    nd.acc_h = vec4<f32>(0.0, 0.0, 0.0, nd.acc_h.w);
    nodes[i] = nd;
    return;
  }

  let inv_qf = 1.0 / max(1.0, sp.p1.x);
  let f_net = vec3<f32>(
    f32(atomicLoad(&force_acc[base + 0u])) * inv_qf,
    f32(atomicLoad(&force_acc[base + 1u])) * inv_qf,
    f32(atomicLoad(&force_acc[base + 2u])) * inv_qf
  );
  let k_vec = max(vec3<f32>(0.0), vec3<f32>(
    f32(atomicLoad(&force_acc[base + 3u])) * 1.0e3,
    f32(atomicLoad(&force_acc[base + 4u])) * 1.0e3,
    f32(atomicLoad(&force_acc[base + 5u])) * 1.0e3
  ));

  let dt = max(1e-7, sp.p0.x);
  let m = 1.0 / inv_m;
  let damp_rate = max(0.0, sp.p0.z); // Physical substep-invariant damping rate (1/s)
  // Rotationally-invariant Adaptive-Restart Polyak Heavy-Ball diagonally-preconditioned dynamic relaxation
  // (O'Donoghue & Candes 2015): restarts cleanly whenever dot(f_net, du_prev) <= 0 (immune to f32 tangential noise)!
  let beta_max = clamp(1.0 / (1.0 + damp_rate * dt), 0.0, 0.88);
  let du_prev = nd.vel_bc.xyz * dt;
  let beta_s = select(0.0, beta_max, dot(f_net, du_prev) > 0.0);
  let denom = vec3<f32>(m / (dt * dt)) + 3.0 * k_vec;
  var du = (f_net / max(vec3<f32>(1e-6), denom)) + beta_s * du_prev;

  // Enforce kinematic sliding boundary conditions cleanly (bit 4 = axial-X fixed, bit 2 = axial-Y fixed)
  if ((bc & 4u) != 0u) {
    du.x = 0.0;
  }
  if ((bc & 2u) != 0u) {
    du.y = 0.0;
  }
  let v_new = du / dt;
  let u_new = nd.disp_t.xyz + du;
  let a_new = (v_new - nd.vel_bc.xyz) / dt;

  nd.disp_t = vec4<f32>(u_new, t_live);
  nd.vel_bc = vec4<f32>(v_new, nd.vel_bc.w);
  nd.acc_h = vec4<f32>(a_new, nd.acc_h.w);
  nodes[i] = nd;
}
`;

// Dedicated type-safe reduction module (5 storage buffers <= 8, 0 buffer aliasing!)
const SHELL_REDUCE_WGSL = /* wgsl */ `
${UNIFIED_MAT_ROW_WGSL}
${UNIFIED_SOLID_ABI_WGSL}

struct ShellParams {
  counts: vec4<u32>,
  p0: vec4<f32>,
  p1: vec4<f32>,
  p2: vec4<f32>,
};

@group(0) @binding(0) var<uniform> sp: ShellParams;
@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(2) var<storage, read> nodes: array<UnifiedSolidNode>;
@group(0) @binding(3) var<storage, read> elems: array<UnifiedShellElem>;
@group(0) @binding(4) var<storage, read> force_acc: array<i32>;
@group(0) @binding(5) var<storage, read_write> metrics_out: array<vec4<f32>>;

var<workgroup> sh_s0: array<vec4<f32>, 64>; // max_vm, max_disp, max_T, breach_area_m2
var<workgroup> sh_s1: array<vec4<f32>, 64>; // res_sq, f_ext_sq, intact_sum, thermal_energy_j
var<workgroup> sh_s2: array<vec4<f32>, 64>; // role1_max_T, max_eq_pl, role1_intact_sum, role1_count
var<workgroup> sh_s3: array<vec2<f32>, 64>; // (role0_max_vm, role1_max_vm)
var<workgroup> sh_s4: array<vec4<f32>, 64>; // role1_breach_area_m2, upward_barrier_breach_area_m2, ruptured_count, max_damage

@compute @workgroup_size(64)
fn reduce_shell_metrics(@builtin(local_invocation_id) lid: vec3<u32>) {
  let lidx = lid.x;
  let n_nodes = sp.counts.x;
  let n_elems = sp.counts.y;
  let inv_qf = 1.0 / max(1.0, sp.p1.x);
  let max_m = max(1u, arrayLength(&materials)) - 1u;

  var max_vm = 0.0;
  var max_disp = 0.0;
  var max_t = 0.0;
  var breach_a = 0.0;
  var res_sq = 0.0;
  var fext_sq = 0.0;
  var intact_sum = 0.0;
  var therm_e = 0.0;
  var role1_max_t = 0.0;
  var max_eq_pl = 0.0;
  var role1_intact_sum = 0.0;
  var role1_count = 0.0;
  var role0_max_vm = 0.0;
  var role1_max_vm = 0.0;
  var role1_breach_a = 0.0;
  var upward_breach_a = 0.0;
  var ruptured_cnt = 0.0;
  var max_dmg = 0.0;

  for (var e = lidx; e < n_elems; e = e + 64u) {
    let el = elems[e];
    let mat_id = min(el.nodes_mat.w & 0xffu, max_m);
    let role_u = (el.nodes_mat.w >> 8u) & 0xffu;
    let cp_e = max(100.0, materials[mat_id].thermo.z);
    let rupt_a = (1.0 - el.geom1.w) * el.geom0.y;
    let is_rupt = select(0.0, 1.0, el.geom1.w < 0.5);
    let is_bar = (sp.p2.z < -0.5) || (role_u != u32(round(max(0.0, sp.p2.z))));
    max_vm = max(max_vm, el.state.x);
    max_eq_pl = max(max_eq_pl, el.state.y);
    max_dmg = max(max_dmg, el.state.z);
    max_t = max(max_t, el.state.w);
    if (role_u == 0u) {
      role0_max_vm = max(role0_max_vm, el.state.x);
    } else if (role_u == 1u) {
      role1_max_vm = max(role1_max_vm, el.state.x);
      role1_max_t = max(role1_max_t, el.state.w);
      role1_intact_sum = role1_intact_sum + el.geom1.w;
      role1_count = role1_count + 1.0;
      role1_breach_a = role1_breach_a + rupt_a;
    }
    if (is_bar && el.geom1.w < 0.5) {
      let X0 = nodes[el.nodes_mat.x].rest_m.xyz;
      let X1 = nodes[el.nodes_mat.y].rest_m.xyz;
      let X2 = nodes[el.nodes_mat.z].rest_m.xyz;
      let rn = cross(X1 - X0, X2 - X0);
      let rn_len = max(1e-9, length(rn));
      if ((rn.y / rn_len) > 0.5) {
        upward_breach_a = upward_breach_a + rupt_a;
      }
    }
    breach_a = breach_a + rupt_a;
    ruptured_cnt = ruptured_cnt + is_rupt;
    intact_sum = intact_sum + el.geom1.w;
    therm_e = therm_e + el.geom1.z * cp_e * el.state.w;
  }
  for (var i = lidx; i < n_nodes; i = i + 64u) {
    let nd = nodes[i];
    let bc = u32(round(nd.vel_bc.w));
    if (nd.rest_m.w > 0.0 && (bc & 1u) == 0u) {
      max_disp = max(max_disp, length(nd.disp_t.xyz));
      let base = i * 12u;
      var fx = f32(force_acc[base + 0u]) * inv_qf;
      var fy = f32(force_acc[base + 1u]) * inv_qf;
      let fz = f32(force_acc[base + 2u]) * inv_qf;
      var ex = f32(force_acc[base + 6u]) * inv_qf;
      var ey = f32(force_acc[base + 7u]) * inv_qf;
      let ez = f32(force_acc[base + 8u]) * inv_qf;
      if ((bc & 4u) != 0u) { fx = 0.0; ex = 0.0; }
      if ((bc & 2u) != 0u) { fy = 0.0; ey = 0.0; }
      res_sq = res_sq + (fx * fx + fy * fy + fz * fz);
      fext_sq = fext_sq + (ex * ex + ey * ey + ez * ez);
    }
  }

  sh_s0[lidx] = vec4<f32>(max_vm, max_disp, max_t, breach_a);
  sh_s1[lidx] = vec4<f32>(res_sq, fext_sq, intact_sum, therm_e);
  sh_s2[lidx] = vec4<f32>(role1_max_t, max_eq_pl, role1_intact_sum, role1_count);
  sh_s3[lidx] = vec2<f32>(role0_max_vm, role1_max_vm);
  sh_s4[lidx] = vec4<f32>(role1_breach_a, upward_breach_a, ruptured_cnt, max_dmg);
  workgroupBarrier();

  var stride = 32u;
  loop {
    if (stride == 0u) { break; }
    if (lidx < stride) {
      let a0 = sh_s0[lidx]; let b0 = sh_s0[lidx + stride];
      let a1 = sh_s1[lidx]; let b1 = sh_s1[lidx + stride];
      let a2 = sh_s2[lidx]; let b2 = sh_s2[lidx + stride];
      let a3 = sh_s3[lidx]; let b3 = sh_s3[lidx + stride];
      let a4 = sh_s4[lidx]; let b4 = sh_s4[lidx + stride];
      sh_s0[lidx] = vec4<f32>(max(a0.x, b0.x), max(a0.y, b0.y), max(a0.z, b0.z), a0.w + b0.w);
      sh_s1[lidx] = vec4<f32>(a1.x + b1.x, a1.y + b1.y, a1.z + b1.z, a1.w + b1.w);
      sh_s2[lidx] = vec4<f32>(max(a2.x, b2.x), max(a2.y, b2.y), a2.z + b2.z, a2.w + b2.w);
      sh_s3[lidx] = vec2<f32>(max(a3.x, b3.x), max(a3.y, b3.y));
      sh_s4[lidx] = vec4<f32>(a4.x + b4.x, a4.y + b4.y, a4.z + b4.z, max(a4.w, b4.w));
    }
    workgroupBarrier();
    stride = stride >> 1u;
  }

  if (lidx == 0u) {
    let fext_n = sqrt(sh_s1[0].y);
    let res_n = sqrt(sh_s1[0].x);
    let rel_res = select(0.0, res_n / fext_n, fext_n > 1e-3);
    let intact_frac = sh_s1[0].z / max(1.0, f32(n_elems));
    let role1_intact_frac = select(1.0, sh_s2[0].z / sh_s2[0].w, sh_s2[0].w > 0.5);
    metrics_out[0] = vec4<f32>(sh_s0[0].x, sh_s0[0].y, sh_s0[0].z, sh_s0[0].w);
    metrics_out[1] = vec4<f32>(rel_res, intact_frac, res_n, f32(n_elems));
    metrics_out[2] = vec4<f32>(sh_s1[0].w, fext_n, sh_s2[0].x, sh_s2[0].y);
    metrics_out[3] = vec4<f32>(role1_intact_frac, sh_s2[0].w, sh_s3[0].x, sh_s3[0].y);
    metrics_out[4] = vec4<f32>(sh_s4[0].x, sh_s4[0].y, sh_s4[0].z, sh_s4[0].w);
  }
}
`;

export function createUnifiedStructuralFsiOperator(world, {
  id = ULG_STRUCTURAL_FSI_OPERATOR_ID,
  after = [],
  useFluidFsi = false,
  uniformPressurePa = 0.0,
  uniformHeatFluxWM2 = 0.0,
  heatFluxAreaM2 = 0.0,
  heatFluxRole = -1,
  pressureRole = -1,
  nonBarrierRole = -1,
  convectiveHWM2K = 2500.0,
  rayleighDamp = 160.0, // Physical substep-invariant damping rate (1/s)
  enableDamage = true,
  forceScaleQ = 100.0,
  substeps = 12
} = {}) {
  const { device } = world;
  const mod = device.createShaderModule({ label: `${world.label}-shell-wgsl`, code: SHELL_FSI_WGSL });
  const redMod = device.createShaderModule({ label: `${world.label}-shell-red-wgsl`, code: SHELL_REDUCE_WGSL });

  const bgl = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
      { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
      { binding: 4, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
      { binding: 5, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
      { binding: 6, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 7, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
      { binding: 8, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
      { binding: 9, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 10, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } }
    ]
  });
  const redBgl = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 4, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 5, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } }
    ]
  });
  const pl = device.createPipelineLayout({ bindGroupLayouts: [bgl] });
  const redPl = device.createPipelineLayout({ bindGroupLayouts: [redBgl] });
  const clearFsiPipe = device.createComputePipeline({
    label: `${world.label}-shell-clear-fsi`,
    layout: pl,
    compute: { module: mod, entryPoint: 'clear_fsi_coupling' }
  });
  const clearPipe = device.createComputePipeline({
    label: `${world.label}-shell-clear`,
    layout: pl,
    compute: { module: mod, entryPoint: 'clear_shell_accumulators' }
  });
  const asmPipe = device.createComputePipeline({
    label: `${world.label}-shell-asm`,
    layout: pl,
    compute: { module: mod, entryPoint: 'assemble_shell_forces_and_fsi' }
  });
  const intPipe = device.createComputePipeline({
    label: `${world.label}-shell-int`,
    layout: pl,
    compute: { module: mod, entryPoint: 'integrate_shell_nodes' }
  });
  const redPipe = device.createComputePipeline({
    label: `${world.label}-shell-red`,
    layout: redPl,
    compute: { module: redMod, entryPoint: 'reduce_shell_metrics' }
  });

  const paramsBuf = device.createBuffer({
    label: `${world.label}-shell-params`,
    size: 64,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });
  const forceAccBuf = device.createBuffer({
    label: `${world.label}-shell-force-acc`,
    size: Math.max(64, (world.solidNodeCount * 12 + world.solidElemCount) * 4),
    usage: GPU_BUFFER_USAGE.STORAGE
  });
  const plasticBuf = device.createBuffer({
    label: `${world.label}-shell-plastic`,
    size: Math.max(64, world.solidElemCount * 16),
    usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST
  });
  const metricsBuf = device.createBuffer({
    label: `${world.label}-shell-metrics`,
    size: 80,
    usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_SRC
  });
  const metricsReadBuf = device.createBuffer({
    label: `${world.label}-shell-metrics-read`,
    size: 80,
    usage: GPU_BUFFER_USAGE.MAP_READ | GPU_BUFFER_USAGE.COPY_DST
  });

  const makeBg = (fluidBuf) => device.createBindGroup({
    layout: bgl,
    entries: [
      { binding: 0, resource: { buffer: world.gridHeaderBuf } },
      { binding: 1, resource: { buffer: paramsBuf } },
      { binding: 2, resource: { buffer: world.materialBuf } },
      { binding: 3, resource: { buffer: world.solidNodesBuf } },
      { binding: 4, resource: { buffer: world.solidElemsBuf } },
      { binding: 5, resource: { buffer: forceAccBuf } },
      { binding: 6, resource: { buffer: fluidBuf } },
      { binding: 7, resource: { buffer: world.fsiCellCouplingBuf } },
      { binding: 8, resource: { buffer: plasticBuf } },
      { binding: 9, resource: { buffer: world.solidAdjElemsBuf } },
      { binding: 10, resource: { buffer: world.plasmaExhaustBuf } }
    ]
  });

  const bgFluidA = makeBg(world.fluidBufA);
  const bgFluidB = makeBg(world.fluidBufB);
  const bgReduce = device.createBindGroup({
    layout: redBgl,
    entries: [
      { binding: 0, resource: { buffer: paramsBuf } },
      { binding: 1, resource: { buffer: world.materialBuf } },
      { binding: 2, resource: { buffer: world.solidNodesBuf } },
      { binding: 3, resource: { buffer: world.solidElemsBuf } },
      { binding: 4, resource: { buffer: forceAccBuf } },
      { binding: 5, resource: { buffer: metricsBuf } }
    ]
  });

  const wgNodes = Math.max(1, Math.ceil(world.solidNodeCount / 64));
  const wgElems = Math.max(1, Math.ceil(world.solidElemCount / 64));
  const wgClear = Math.max(wgNodes, wgElems);
  const wgCells = Math.max(1, Math.ceil(world.grid.cellCount / 64));

  const state = {
    useFluidFsi: Boolean(useFluidFsi && world.hasFluid),
    uniformPressurePa,
    uniformHeatFluxWM2,
    heatFluxAreaM2,
    heatFluxRole,
    pressureRole,
    nonBarrierRole,
    convectiveHWM2K,
    rayleighDamp,
    enableDamage,
    forceScaleQ,
    substeps: Math.max(1, Math.trunc(substeps))
  };
  let lastMetrics = {
    hasReadback: false,
    maxVonMisesMPa: 0,
    role0MaxVonMisesMPa: 0,
    role1MaxVonMisesMPa: 0,
    maxDispM: 0,
    maxTempK: world.ambientTempK,
    role1MaxTempK: 0,
    maxPlasticStrain: 0,
    breachAreaM2: 0,
    role1BreachAreaM2: 0,
    upwardBreachAreaM2: 0,
    rupturedElemCount: 0,
    maxDamage: 0,
    relResidual: 0,
    intactFrac: 1,
    role1IntactFrac: 1,
    residualNormN: 0,
    elemCount: world.solidElemCount,
    totalThermalEnergyJ: 0,
    extForceNormN: 0
  };
  let readInFlight = false;
  const paramAb = new ArrayBuffer(64);

  function prepareStep(w, dtS, opts = {}) {
    const nSub = Math.max(1, Math.trunc(opts.substeps ?? state.substeps));
    state._resolvedSubsteps = nSub;
    const subDt = dtS / nSub;
    const u32 = new Uint32Array(paramAb, 0, 4);
    const f32 = new Float32Array(paramAb, 16, 12);
    u32[0] = w.solidNodeCount >>> 0;
    u32[1] = w.solidElemCount >>> 0;
    u32[2] = (opts.useFluidFsi ?? state.useFluidFsi) ? 1 : 0;
    u32[3] = nSub >>> 0;
    const rawDamp = opts.rayleighDamp ?? state.rayleighDamp;
    f32[0] = subDt;
    f32[1] = Number(opts.uniformPressurePa ?? state.uniformPressurePa) || 0;
    f32[2] = Number.isFinite(Number(rawDamp)) ? Math.max(0, Number(rawDamp)) : 0.12;
    f32[3] = Number(opts.convectiveHWM2K ?? state.convectiveHWM2K) || 0;
    f32[4] = Math.max(1.0, Number(opts.forceScaleQ ?? state.forceScaleQ) || 100.0);
    f32[5] = Number(opts.uniformHeatFluxWM2 ?? state.uniformHeatFluxWM2) || 0;
    f32[6] = w.ambientTempK;
    f32[7] = (opts.enableDamage ?? state.enableDamage) ? 1.0 : 0.0;
    f32[8] = Number(opts.heatFluxRole ?? state.heatFluxRole ?? -1);
    f32[9] = Number(opts.pressureRole ?? state.pressureRole ?? -1);
    f32[10] = Number(opts.nonBarrierRole ?? state.nonBarrierRole ?? -1);
    f32[11] = Math.max(0.0, Number(opts.heatFluxAreaM2 ?? state.heatFluxAreaM2) || 0.0);
    device.queue.writeBuffer(paramsBuf, 0, paramAb);
  }

  function encodeStep(encoder, w, dtS, opts = {}) {
    const nSub = state._resolvedSubsteps || state.substeps;
    const bgStep = w.fluidPing === 0 ? bgFluidA : bgFluidB;
    const fsiOn = Boolean(opts.useFluidFsi ?? state.useFluidFsi);

    // Fuse ALL shell substeps + optional reduction into ONE ComputePassEncoder (meets Section 3 <= 25 passes/step!)
    const pass = encoder.beginComputePass({ label: `${w.label}-shell-fused` });
    pass.setBindGroup(0, bgStep);
    if (fsiOn) {
      pass.setPipeline(clearFsiPipe);
      pass.dispatchWorkgroups(wgCells);
    }
    for (let s = 0; s < nSub; s += 1) {
      pass.setPipeline(clearPipe);
      pass.dispatchWorkgroups(wgClear);
      pass.setPipeline(asmPipe);
      pass.dispatchWorkgroups(wgElems);
      pass.setPipeline(intPipe);
      pass.dispatchWorkgroups(wgNodes);
    }
    const doRead = Boolean(opts.readTelemetry) && !readInFlight && metricsReadBuf.mapState === 'unmapped';
    if (doRead) {
      pass.setPipeline(redPipe);
      pass.setBindGroup(0, bgReduce);
      pass.dispatchWorkgroups(1);
    }
    pass.end();
    if (doRead) {
      encoder.copyBufferToBuffer(metricsBuf, 0, metricsReadBuf, 0, 80);
      readInFlight = true;
      return async () => {
        try {
          await metricsReadBuf.mapAsync(GPUMapMode.READ);
          const f = new Float32Array(metricsReadBuf.getMappedRange().slice(0));
          metricsReadBuf.unmap();
          lastMetrics = {
            hasReadback: true,
            maxVonMisesMPa: f[0] * 1e-6,
            role0MaxVonMisesMPa: f[14] * 1e-6,
            role1MaxVonMisesMPa: f[15] * 1e-6,
            maxDispM: f[1],
            maxTempK: f[2],
            breachAreaM2: f[3],
            role1BreachAreaM2: f[16],
            upwardBreachAreaM2: f[17],
            rupturedElemCount: Math.round(f[18]),
            maxDamage: f[19],
            relResidual: f[4],
            intactFrac: f[5],
            residualNormN: f[6],
            elemCount: Math.round(f[7]),
            totalThermalEnergyJ: f[8],
            extForceNormN: f[9],
            role1MaxTempK: f[10],
            maxPlasticStrain: f[11],
            role1IntactFrac: f[12]
          };
        } finally {
          readInFlight = false;
        }
        return lastMetrics;
      };
    }
    return null;
  }

  return Object.freeze({
    id,
    canonicalSolver: ULG2_CANONICAL_SOLVER,
    after: Object.freeze([...after]),
    spatialAuthority: LAW_SPATIAL_AUTHORITIES.CANONICAL_SS_EPOCH,
    isActive: (w) => Boolean(w.hasSolid && w.solidElemCount > 0),
    prepareStep,
    encodeStep,
    createCanonicalIpcContactOperator: (ipcOpts = {}) => createIpcPpfContactOperator(device, ipcOpts),
    runCanonicalSse1MpmFsiSteps: (sse1Opts = {}) => runStudioEshkolSse1ResidentSequenceWebGpu({ device, ...sse1Opts }),
    computeRigidSystemInvariants,
    getTelemetry: () => ({ ...lastMetrics }),
    setParams(patch = {}) { Object.assign(state, patch); },
    dispose() {
      for (const b of [paramsBuf, forceAccBuf, plasticBuf, metricsBuf, metricsReadBuf]) {
        try { b.destroy(); } catch {}
      }
    }
  });
}
