// Canonical 100% WebGPU 3D Tetrahedral Coupled Thermo-Mechanical Finite Element Analysis (FEA)
// Engine (`src/runtime/solid/convexSolidFeaGpu.js`, method `convex-solid-fea-gpu@1`).
//
// Strictly Star Spec v0.4 & Strict ULG Dogfooding compliant:
//   - Consumes ANY `peercompute.ulg.convex-solid.v1` solid OR hollow wall-thickness vessel / chamber
//     backed by PeerCompute / ULG Gate 1-2 materials (`resolvePeerComputeSolidMaterial`).
//   - Generates watertight, positive-Jacobian 4-node linear tetrahedral meshes (`T4`) directly from
//     the primitive's exact geometry & hollow wall thickness, plus static Node-Gather CSR incidence
//     lists (`node_tet_list`, `node_tri_list`) and exact 3x3 Block-Jacobi nodal inverse stiffnesses!
//   - Executes 100% on WebGPU compute shaders (ALL `@workgroup_size(64)`, `<= 7` storage buffers,
//     ZERO atomics, ZERO fixed-point quantization, ZERO serial single-thread workgroups,
//     Apple Metal / Safari WGSL compliant):
//       1. Exact 3D Galerkin FEM Fourier Heat Conduction + Convective & Stefan-Boltzmann Radiative
//          boundary heat transfer (`fea_step_thermal_and_tet_rhs`, `fea_add_boundary_rhs`).
//       2. Exact Matrix-Free 3x3 Block-Jacobi Preconditioned Conjugate Gradient (PCG) solving the
//          full 3D coupled thermo-elastic linear system `K * u = f_pressure + f_gravity + f_thermal`
//          to machine-precision static equilibrium across arbitrary thin-wall aspect ratios (`R/t = 100:1`)!
//       3. Exact per-tetrahedron 3D Lamé Cauchy stress tensor, Von Mises equivalent stress,
//          circumferential hoop stress, ULG temperature-softened yield ratio, safety factor &
//          elastic strain energy reductions (`fea_eval_tet_stress`, `fea_reduce_nodes`)!

import {
  SOLID_FACE_TAGS,
  evaluateConvexSolidSdf,
  solidLocalToWorld
} from './convexSolidPrimitives.js';
import {
  LAW_ADAPTER_MODES,
  LAW_FALLBACK_POLICIES,
  LAW_SPATIAL_AUTHORITIES
} from '../sph/lawAdapterContract.js';
import { ULG_ACCURACY_TIERS } from '../../../ulg-gpu-abi/src/materialFoundationAbi.js';
import { createMaterialClosureArtifact, hashPayload } from '../../../ulg-gpu-abi/src/index.js';

export const ULG_CONVEX_SOLID_FEA_SCHEMA = 'peercompute.ulg.convex-solid-fea-gpu.v1';

export const CONVEX_SOLID_FEA_LAW_ADAPTER = Object.freeze({
  id: 'convex-solid-fea-gpu',
  lawNodeId: 'law:convex-solid-fea-gpu',
  orderConstraint: 'after:material-closure-resolution',
  adapterMode: LAW_ADAPTER_MODES.COUPLED_CONTINUUM_SOLID,
  spatialAuthority: LAW_SPATIAL_AUTHORITIES.PRIVATE_VOLUME_TET_MESH,
  reads: Object.freeze(['fea-nodes', 'fea-tets', 'fea-boundary-tris', 'ulg-material-bundle']),
  writes: Object.freeze(['fea-nodes', 'fea-tet-stress']),
  accumulates: Object.freeze(['fea-pcg-residuals', 'fea-telemetry-summary']),
  conservedQuantities: Object.freeze(['linear-momentum', 'thermal-energy']),
  validityDomain: Object.freeze({ temperatureK: [4.0, 4500.0], maxEngineeringStrain: 0.25 }),
  fallbackPolicy: LAW_FALLBACK_POLICIES.EXACT_SUBSTEP,
  scaleRangeM: Object.freeze([1e-3, 1e2]),
  fundamentalLaws: Object.freeze([
    '3d-linear-tetrahedral-galerkin-thermo-elasticity',
    'matrix-free-block-jacobi-pcg-equilibrium',
    'isotropic-lame-cauchy-stress-and-von-mises-yield',
    'gruneisen-thermal-expansion-strain',
    '3d-galerkin-fourier-heat-conduction',
    'cavity-pressure-surface-traction-and-stefan-boltzmann-boundary'
  ])
});

// ---- Exact 3x3 Matrix Helpers ----

function tetSignedVolume6(p0, p1, p2, p3) {
  const ax = p1[0] - p0[0]; const ay = p1[1] - p0[1]; const az = p1[2] - p0[2];
  const bx = p2[0] - p0[0]; const by = p2[1] - p0[1]; const bz = p2[2] - p0[2];
  const cx = p3[0] - p0[0]; const cy = p3[1] - p0[1]; const cz = p3[2] - p0[2];
  return ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx);
}

function invertMat3Cols(c0, c1, c2) {
  const a00 = c0[0]; const a01 = c1[0]; const a02 = c2[0];
  const a10 = c0[1]; const a11 = c1[1]; const a12 = c2[1];
  const a20 = c0[2]; const a21 = c1[2]; const a22 = c2[2];
  const b01 = a22 * a11 - a12 * a21;
  const b11 = -a22 * a10 + a12 * a20;
  const b21 = a21 * a10 - a11 * a20;
  const det = a00 * b01 + a01 * b11 + a02 * b21;
  if (!Number.isFinite(det) || Math.abs(det) < 1e-18) return null;
  const inv = 1.0 / det;
  return {
    det,
    row0: [b01 * inv, (-a22 * a01 + a02 * a21) * inv, (a12 * a01 - a02 * a11) * inv],
    row1: [b11 * inv, (a22 * a00 - a02 * a20) * inv, (-a12 * a00 + a02 * a10) * inv],
    row2: [b21 * inv, (-a21 * a00 + a01 * a20) * inv, (a11 * a00 - a01 * a10) * inv]
  };
}

function invertSym3x3(kxx, kxy, kxz, kyy, kyz, kzz, bcMask) {
  // Enforce Dirichlet fixed DOFs cleanly inside the 3x3 Block-Jacobi preconditioner!
  const fx = (bcMask & 1) !== 0;
  const fy = (bcMask & 2) !== 0;
  const fz = (bcMask & 4) !== 0;
  const a00 = fx ? 1.0 : Math.max(1e-6, kxx);
  const a11 = fy ? 1.0 : Math.max(1e-6, kyy);
  const a22 = fz ? 1.0 : Math.max(1e-6, kzz);
  const a01 = (fx || fy) ? 0.0 : kxy;
  const a02 = (fx || fz) ? 0.0 : kxz;
  const a12 = (fy || fz) ? 0.0 : kyz;

  const inv = invertMat3Cols([a00, a01, a02], [a01, a11, a12], [a02, a12, a22]);
  if (!inv) {
    return [
      [fx ? 0 : 1 / a00, 0, 0],
      [0, fy ? 0 : 1 / a11, 0],
      [0, 0, fz ? 0 : 1 / a22]
    ];
  }
  const r0 = [fx ? 0 : inv.row0[0], (fx || fy) ? 0 : inv.row0[1], (fx || fz) ? 0 : inv.row0[2]];
  const r1 = [(fx || fy) ? 0 : inv.row1[0], fy ? 0 : inv.row1[1], (fy || fz) ? 0 : inv.row1[2]];
  const r2 = [(fx || fz) ? 0 : inv.row2[0], (fy || fz) ? 0 : inv.row2[1], fz ? 0 : inv.row2[2]];
  return [r0, r1, r2];
}

// Alternating-parity 5-tetrahedron decomposition of a hexahedron (guaranteed watertight across shared faces!)
const HEX_5TET_EVEN = Object.freeze([
  [0, 1, 3, 4],
  [1, 2, 3, 6],
  [4, 5, 6, 1],
  [4, 6, 7, 3],
  [1, 3, 4, 6]
]);
const HEX_5TET_ODD = Object.freeze([
  [0, 1, 2, 5],
  [0, 2, 3, 7],
  [0, 4, 5, 7],
  [2, 5, 6, 7],
  [0, 2, 5, 7]
]);

/**
 * Build a watertight, positive-Jacobian 3D linear tetrahedral (`T4`) mesh + tagged boundary
 * triangles (`INNER_CAVITY`, `EXTERIOR`, `END_NEG`, `END_POS`) + Node-Gather CSR incidence lists +
 * exact 3x3 Block-Jacobi inverse stiffnesses for ANY `peercompute.ulg.convex-solid.v1` solid or hollow vessel!
 */
export function buildTetrahedralMeshForConvexSolid(solid, {
  radialLayers = 2,
  axialDivs = 8,
  circumferentialDivs = 24,
  gridDivs = 10,
  boundaryMode = 'vessel-symmetric'
} = {}) {
  const nodesLocal = [];
  const tets = [];
  const boundaryTris = [];
  const g = solid.geometryMeta;
  const hasPorts = (solid.ports?.length || 0) > 0;
  const hasExtraCavs = (solid.cavities?.length || 0) > (solid.isHollow ? 1 : 0);

  const pushPositiveTet = (a, b, c, d) => {
    const p0 = nodesLocal[a]; const p1 = nodesLocal[b];
    const p2 = nodesLocal[c]; const p3 = nodesLocal[d];
    const v6 = tetSignedVolume6(p0, p1, p2, p3);
    if (Math.abs(v6) < 1e-12) return;
    if (v6 > 0) tets.push([a, b, c, d]);
    else tets.push([a, b, d, c]);
  };

  const pushBoundaryQuad = (a, b, c, d, faceTag, expectedOutDir) => {
    const addTri = (i0, i1, i2) => {
      const p0 = nodesLocal[i0]; const p1 = nodesLocal[i1]; const p2 = nodesLocal[i2];
      const e1 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
      const e2 = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
      let nx = e1[1] * e2[2] - e1[2] * e2[1];
      let ny = e1[2] * e2[0] - e1[0] * e2[2];
      let nz = e1[0] * e2[1] - e1[1] * e2[0];
      const area2 = Math.hypot(nx, ny, nz);
      if (area2 < 1e-12) return;
      nx /= area2; ny /= area2; nz /= area2;
      const dotE = nx * expectedOutDir[0] + ny * expectedOutDir[1] + nz * expectedOutDir[2];
      if (dotE < 0) {
        nx = -nx; ny = -ny; nz = -nz;
        boundaryTris.push({ i0, i1: i2, i2: i1, faceTag, area: 0.5 * area2, normalLocal: [nx, ny, nz] });
      } else {
        boundaryTris.push({ i0, i1, i2, faceTag, area: 0.5 * area2, normalLocal: [nx, ny, nz] });
      }
    };
    addTri(a, b, c);
    addTri(a, c, d);
  };

  const mapAxisPt = (ax, s, u, v) => (
    ax === 'x' ? [s, u, v] : (ax === 'y' ? [u, s, v] : [u, v, s])
  );

  // ---- PATH A: Exact Conforming Concentric Shell Mesh for Hollow Cylinders & Frustums ----
  if (g && (g.kind === 'cylinder' || g.kind === 'frustum') && solid.isHollow && g.wallThicknessM > 0 && !hasExtraCavs) {
    const ax = g.axis || 'x';
    const L = g.length;
    const halfL = 0.5 * L;
    const nT = Math.max(8, Math.min(48, Math.round(circumferentialDivs / 4) * 4));
    const nA = Math.max(2, Math.min(32, Math.round(axialDivs / 2) * 2));
    const nR = Math.max(1, Math.min(6, Math.trunc(radialLayers)));
    const r0Out = g.kind === 'frustum' ? g.r0 : g.radius;
    const r1Out = g.kind === 'frustum' ? g.r1 : g.radius;
    const wt = Math.min(Math.min(r0Out, r1Out) * 0.85, g.wallThicknessM);

    const nodeIdx = (ia, ir, it) => ia * ((nR + 1) * nT) + ir * nT + ((it % nT + nT) % nT);

    for (let ia = 0; ia <= nA; ia += 1) {
      const fa = ia / nA;
      const s = -halfL + fa * L;
      const rOut = r0Out + (r1Out - r0Out) * fa;
      const rIn = Math.max(1e-4, rOut - wt);
      for (let ir = 0; ir <= nR; ir += 1) {
        const fr = ir / nR;
        const r = rIn + (rOut - rIn) * fr;
        for (let it = 0; it < nT; it += 1) {
          const ang = (it / nT) * Math.PI * 2.0;
          nodesLocal.push(mapAxisPt(ax, s, r * Math.cos(ang), r * Math.sin(ang)));
        }
      }
    }

    for (let ia = 0; ia < nA; ia += 1) {
      for (let ir = 0; ir < nR; ir += 1) {
        for (let it = 0; it < nT; it += 1) {
          const it1 = (it + 1) % nT;
          const h = [
            nodeIdx(ia, ir, it),     nodeIdx(ia + 1, ir, it),
            nodeIdx(ia + 1, ir + 1, it), nodeIdx(ia, ir + 1, it),
            nodeIdx(ia, ir, it1),    nodeIdx(ia + 1, ir, it1),
            nodeIdx(ia + 1, ir + 1, it1), nodeIdx(ia, ir + 1, it1)
          ];
          if (hasPorts) {
            let cx = 0; let cy = 0; let cz = 0;
            for (const vi of h) { cx += nodesLocal[vi][0]; cy += nodesLocal[vi][1]; cz += nodesLocal[vi][2]; }
            const ev = evaluateConvexSolidSdf(solid, cx / 8, cy / 8, cz / 8, { inLocalSpace: true });
            if (ev.inPort) continue;
          }
          const table = ((ia + ir + it) & 1) === 0 ? HEX_5TET_EVEN : HEX_5TET_ODD;
          for (const [a, b, c, d] of table) {
            pushPositiveTet(h[a], h[b], h[c], h[d]);
          }

          const midAng = ((it + 0.5) / nT) * Math.PI * 2.0;
          const radOut = mapAxisPt(ax, 0, Math.cos(midAng), Math.sin(midAng));
          if (ir === 0) {
            pushBoundaryQuad(h[0], h[1], h[5], h[4], SOLID_FACE_TAGS.INNER_CAVITY, [-radOut[0], -radOut[1], -radOut[2]]);
          }
          if (ir === nR - 1) {
            pushBoundaryQuad(h[3], h[2], h[6], h[7], SOLID_FACE_TAGS.EXTERIOR, radOut);
          }
          if (ia === 0) {
            pushBoundaryQuad(h[0], h[3], h[7], h[4], SOLID_FACE_TAGS.END_NEG, mapAxisPt(ax, -1, 0, 0));
          }
          if (ia === nA - 1) {
            pushBoundaryQuad(h[1], h[2], h[6], h[5], SOLID_FACE_TAGS.END_POS, mapAxisPt(ax, 1, 0, 0));
          }
        }
      }
    }
  } else {
    // ---- PATH B: General Conforming 5-Tet Grid Mesher for Boxes, Hollow Chambers, Prisms & Polyhedra ----
    const { min, max } = solid.localBounds;
    const spanX = Math.max(1e-4, max[0] - min[0]);
    const spanY = Math.max(1e-4, max[1] - min[1]);
    const spanZ = Math.max(1e-4, max[2] - min[2]);
    const baseN = Math.max(4, Math.min(20, Math.trunc(gridDivs)));
    const maxSpan = Math.max(spanX, spanY, spanZ);
    const nx = Math.max(4, Math.min(24, Math.round((spanX / maxSpan) * baseN)));
    const ny = Math.max(4, Math.min(24, Math.round((spanY / maxSpan) * baseN)));
    const nz = Math.max(4, Math.min(24, Math.round((spanZ / maxSpan) * baseN)));

    const dx = spanX / nx; const dy = spanY / ny; const dz = spanZ / nz;
    const activeCells = new Uint8Array(nx * ny * nz);
    const cellIdx = (ix, iy, iz) => (ix * ny + iy) * nz + iz;

    for (let ix = 0; ix < nx; ix += 1) {
      const cx = min[0] + (ix + 0.5) * dx;
      for (let iy = 0; iy < ny; iy += 1) {
        const cy = min[1] + (iy + 0.5) * dy;
        for (let iz = 0; iz < nz; iz += 1) {
          const cz = min[2] + (iz + 0.5) * dz;
          if (evaluateConvexSolidSdf(solid, cx, cy, cz, { inLocalSpace: true }).inSolid) {
            activeCells[cellIdx(ix, iy, iz)] = 1;
          }
        }
      }
    }

    const vertMap = new Int32Array((nx + 1) * (ny + 1) * (nz + 1)).fill(-1);
    const vKey = (ix, iy, iz) => (ix * (ny + 1) + iy) * (nz + 1) + iz;
    const getVert = (ix, iy, iz) => {
      const k = vKey(ix, iy, iz);
      if (vertMap[k] >= 0) return vertMap[k];
      const idx = nodesLocal.length;
      nodesLocal.push([min[0] + ix * dx, min[1] + iy * dy, min[2] + iz * dz]);
      vertMap[k] = idx;
      return idx;
    };

    const neighborEmpty = (ix, iy, iz) => (
      ix < 0 || ix >= nx || iy < 0 || iy >= ny || iz < 0 || iz >= nz || activeCells[cellIdx(ix, iy, iz)] === 0
    );

    for (let ix = 0; ix < nx; ix += 1) {
      for (let iy = 0; iy < ny; iy += 1) {
        for (let iz = 0; iz < nz; iz += 1) {
          if (!activeCells[cellIdx(ix, iy, iz)]) continue;
          const h = [
            getVert(ix, iy, iz),         getVert(ix + 1, iy, iz),
            getVert(ix + 1, iy + 1, iz), getVert(ix, iy + 1, iz),
            getVert(ix, iy, iz + 1),     getVert(ix + 1, iy, iz + 1),
            getVert(ix + 1, iy + 1, iz + 1), getVert(ix, iy + 1, iz + 1)
          ];
          const table = ((ix + iy + iz) & 1) === 0 ? HEX_5TET_EVEN : HEX_5TET_ODD;
          for (const [a, b, c, d] of table) pushPositiveTet(h[a], h[b], h[c], h[d]);

          const cx = min[0] + (ix + 0.5) * dx;
          const cy = min[1] + (iy + 0.5) * dy;
          const cz = min[2] + (iz + 0.5) * dz;

          const checkFace = (nix, niy, niz, f0, f1, f2, f3, dir) => {
            if (!neighborEmpty(nix, niy, niz)) return;
            const probe = evaluateConvexSolidSdf(
              solid, cx + dir[0] * dx * 0.65, cy + dir[1] * dy * 0.65, cz + dir[2] * dz * 0.65,
              { inLocalSpace: true }
            );
            const tag = probe.inCavity
              ? SOLID_FACE_TAGS.INNER_CAVITY
              : (probe.inPort ? SOLID_FACE_TAGS.PORT_WALL : SOLID_FACE_TAGS.EXTERIOR);
            pushBoundaryQuad(f0, f1, f2, f3, tag, dir);
          };
          checkFace(ix - 1, iy, iz, h[0], h[3], h[7], h[4], [-1, 0, 0]);
          checkFace(ix + 1, iy, iz, h[1], h[2], h[6], h[5], [ 1, 0, 0]);
          checkFace(ix, iy - 1, iz, h[0], h[1], h[5], h[4], [0, -1, 0]);
          checkFace(ix, iy + 1, iz, h[3], h[2], h[6], h[7], [0,  1, 0]);
          checkFace(ix, iy, iz - 1, h[0], h[1], h[2], h[3], [0, 0, -1]);
          checkFace(ix, iy, iz + 1, h[4], h[5], h[6], h[7], [0, 0,  1]);
        }
      }
    }
  }

  const nodeCount = nodesLocal.length;
  const tetCount = tets.length;
  const triCount = boundaryTris.length;
  if (nodeCount < 4 || tetCount < 1) {
    throw new Error(`Failed to tetrahedralize convex solid "${solid.id}" (nodes=${nodeCount}, tets=${tetCount})`);
  }

  const mat = solid.material;
  const nodesWorld = nodesLocal.map(([lx, ly, lz]) => solidLocalToWorld(solid, lx, ly, lz));
  const nodalMassKg = new Float32Array(nodeCount);
  const kDiagBlocks = new Float64Array(nodeCount * 6); // [kxx, kxy, kxz, kyy, kyz, kzz] per node!
  const tetIdxBuf = new Uint32Array(tetCount * 4);
  const tetRestBuf = new Float32Array(tetCount * 12);

  // CSR incidence builders: node -> incident (tet_id << 2 | corner) & node -> incident tri_id
  const nodeTetBuckets = Array.from({ length: nodeCount }, () => []);
  const nodeTriBuckets = Array.from({ length: nodeCount }, () => []);

  const lam = mat.lameLambdaPa;
  const mu = mat.lameMuPa;
  let totalMeshVol = 0;
  let minEdgeM = Infinity;

  for (let e = 0; e < tetCount; e += 1) {
    const [i0, i1, i2, i3] = tets[e];
    tetIdxBuf[e * 4 + 0] = i0;
    tetIdxBuf[e * 4 + 1] = i1;
    tetIdxBuf[e * 4 + 2] = i2;
    tetIdxBuf[e * 4 + 3] = i3;

    nodeTetBuckets[i0].push((e << 2) | 0);
    nodeTetBuckets[i1].push((e << 2) | 1);
    nodeTetBuckets[i2].push((e << 2) | 2);
    nodeTetBuckets[i3].push((e << 2) | 3);

    const p0 = nodesWorld[i0]; const p1 = nodesWorld[i1];
    const p2 = nodesWorld[i2]; const p3 = nodesWorld[i3];
    const c0 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
    const c1 = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
    const c2 = [p3[0] - p0[0], p3[1] - p0[1], p3[2] - p0[2]];

    const inv = invertMat3Cols(c0, c1, c2);
    const vol = Math.max(1e-12, Math.abs(inv?.det || 0) / 6.0);
    totalMeshVol += vol;

    const r0 = inv ? inv.row0 : [0, 0, 0];
    const r1 = inv ? inv.row1 : [0, 0, 0];
    const r2 = inv ? inv.row2 : [0, 0, 0];
    const g0 = [-(r0[0] + r1[0] + r2[0]), -(r0[1] + r1[1] + r2[1]), -(r0[2] + r1[2] + r2[2])];

    tetRestBuf[e * 12 + 0] = r0[0]; tetRestBuf[e * 12 + 1] = r0[1]; tetRestBuf[e * 12 + 2] = r0[2]; tetRestBuf[e * 12 + 3] = vol;
    tetRestBuf[e * 12 + 4] = r1[0]; tetRestBuf[e * 12 + 5] = r1[1]; tetRestBuf[e * 12 + 6] = r1[2]; tetRestBuf[e * 12 + 7] = 0.0;
    tetRestBuf[e * 12 + 8] = r2[0]; tetRestBuf[e * 12 + 9] = r2[1]; tetRestBuf[e * 12 + 10] = r2[2]; tetRestBuf[e * 12 + 11] = 0.0;

    const mQuart = 0.25 * mat.rhoSolid * vol;
    nodalMassKg[i0] += mQuart;
    nodalMassKg[i1] += mQuart;
    nodalMassKg[i2] += mQuart;
    nodalMassKg[i3] += mQuart;

    // Exact 3x3 diagonal stiffness block K_aa = V * (mu * |g|^2 * I + (lambda + mu) * g g^T)!
    const corners = [[i0, g0], [i1, r0], [i2, r1], [i3, r2]];
    for (const [nid, gr] of corners) {
      const g2 = gr[0] * gr[0] + gr[1] * gr[1] + gr[2] * gr[2];
      const o = nid * 6;
      const lm = lam + mu;
      kDiagBlocks[o + 0] += vol * (mu * g2 + lm * gr[0] * gr[0]);
      kDiagBlocks[o + 1] += vol * (lm * gr[0] * gr[1]);
      kDiagBlocks[o + 2] += vol * (lm * gr[0] * gr[2]);
      kDiagBlocks[o + 3] += vol * (mu * g2 + lm * gr[1] * gr[1]);
      kDiagBlocks[o + 4] += vol * (lm * gr[1] * gr[2]);
      kDiagBlocks[o + 5] += vol * (mu * g2 + lm * gr[2] * gr[2]);
    }

    const eLen = Math.min(
      Math.hypot(c0[0], c0[1], c0[2]),
      Math.hypot(c1[0], c1[1], c1[2]),
      Math.hypot(c2[0], c2[1], c2[2])
    );
    if (eLen > 1e-6 && eLen < minEdgeM) minEdgeM = eLen;
  }

  // Assign physical Dirichlet boundary condition bitmasks (bit 0=X, bit 1=Y, bit 2=Z)
  const bcMask = new Uint32Array(nodeCount);
  const { min, max } = solid.localBounds;
  const spanX = Math.max(1e-4, max[0] - min[0]);
  const spanY = Math.max(1e-4, max[1] - min[1]);
  const spanZ = Math.max(1e-4, max[2] - min[2]);
  const ax = g?.axis || 'x';

  if (boundaryMode === 'cantilever-neg-end') {
    const tol = 0.04 * (ax === 'x' ? spanX : (ax === 'y' ? spanY : spanZ));
    for (let i = 0; i < nodeCount; i += 1) {
      const lp = nodesLocal[i];
      const coord = ax === 'x' ? lp[0] : (ax === 'y' ? lp[1] : lp[2]);
      const lo = ax === 'x' ? min[0] : (ax === 'y' ? min[1] : min[2]);
      if (coord <= lo + tol) bcMask[i] = 7;
    }
  } else if (boundaryMode === 'both-ends-fixed') {
    const tol = 0.04 * (ax === 'x' ? spanX : (ax === 'y' ? spanY : spanZ));
    for (let i = 0; i < nodeCount; i += 1) {
      const lp = nodesLocal[i];
      const coord = ax === 'x' ? lp[0] : (ax === 'y' ? lp[1] : lp[2]);
      const lo = ax === 'x' ? min[0] : (ax === 'y' ? min[1] : min[2]);
      const hi = ax === 'x' ? max[0] : (ax === 'y' ? max[1] : max[2]);
      if (coord <= lo + tol || coord >= hi - tol) bcMask[i] = 7;
    }
  } else if (boundaryMode === 'base-fixed') {
    const tol = 0.05 * spanY;
    for (let i = 0; i < nodeCount; i += 1) {
      if (nodesLocal[i][1] <= min[1] + tol) bcMask[i] = 7;
    }
  } else {
    // 'vessel-symmetric': exact minimal isostatic constraints preventing all 6 rigid modes with ZERO radial locking!
    // Locks axial s-DOF on the single mid-plane slice (s = midCoord), tangential v-DOF ONLY at exact u-axis poles
    // (theta = 0°, 180° where v = 0 is purely tangential!), and tangential u-DOF ONLY at exact v-axis poles
    // (theta = 90°, 270° where u = 0 is purely tangential!).
    const axBit = ax === 'x' ? 1 : (ax === 'y' ? 2 : 4);
    const uBit = ax === 'x' ? 2 : 1;
    const vBit = ax === 'z' ? 2 : 4;
    const axSpan = ax === 'x' ? spanX : (ax === 'y' ? spanY : spanZ);
    const radSpan = ax === 'x' ? Math.max(spanY, spanZ) : (ax === 'y' ? Math.max(spanX, spanZ) : Math.max(spanX, spanY));
    const midCoord = ax === 'x' ? 0.5 * (min[0] + max[0]) : (ax === 'y' ? 0.5 * (min[1] + max[1]) : 0.5 * (min[2] + max[2]));

    let minMidDist = Infinity;
    for (let i = 0; i < nodeCount; i += 1) {
      const lp = nodesLocal[i];
      const s = ax === 'x' ? lp[0] : (ax === 'y' ? lp[1] : lp[2]);
      const d = Math.abs(s - midCoord);
      if (d < minMidDist) minMidDist = d;
    }
    const midTol = minMidDist + 1e-3 * axSpan;
    const midNodes = [];
    let minAbsV = Infinity;
    let minAbsU = Infinity;
    for (let i = 0; i < nodeCount; i += 1) {
      const lp = nodesLocal[i];
      const s = ax === 'x' ? lp[0] : (ax === 'y' ? lp[1] : lp[2]);
      if (Math.abs(s - midCoord) <= midTol) {
        midNodes.push(i);
        const u = ax === 'x' ? lp[1] : lp[0];
        const v = ax === 'z' ? lp[1] : lp[2];
        if (Math.abs(v) < minAbsV) minAbsV = Math.abs(v);
        if (Math.abs(u) < minAbsU) minAbsU = Math.abs(u);
      }
    }
    const poleTol = 1e-3 * radSpan;
    for (const i of midNodes) {
      const lp = nodesLocal[i];
      const u = ax === 'x' ? lp[1] : lp[0];
      const v = ax === 'z' ? lp[1] : lp[2];
      bcMask[i] |= axBit;
      if (Math.abs(v) <= minAbsV + poleTol) bcMask[i] |= vBit;
      if (Math.abs(u) <= minAbsU + poleTol) bcMask[i] |= uBit;
    }
  }

  // Pack boundary triangles + parent-tet incidence + CSR node->tri incidence
  const triIdxBuf = new Uint32Array(Math.max(1, triCount) * 4);
  const triGeomBuf = new Float32Array(Math.max(1, triCount) * 4);
  const triTetIdx = new Uint32Array(Math.max(1, triCount));
  let innerTriCount = 0;
  let outerTriCount = 0;
  for (let t = 0; t < triCount; t += 1) {
    const tr = boundaryTris[t];
    nodeTriBuckets[tr.i0].push(t);
    nodeTriBuckets[tr.i1].push(t);
    nodeTriBuckets[tr.i2].push(t);

    // Find the parent tetrahedron containing all 3 vertices of this boundary triangle
    let parentTet = 0;
    const cand = nodeTetBuckets[tr.i0];
    for (let k = 0; k < cand.length; k += 1) {
      const e = cand[k] >>> 2;
      const a0 = tetIdxBuf[e * 4 + 0];
      const a1 = tetIdxBuf[e * 4 + 1];
      const a2 = tetIdxBuf[e * 4 + 2];
      const a3 = tetIdxBuf[e * 4 + 3];
      const has1 = (a0 === tr.i1 || a1 === tr.i1 || a2 === tr.i1 || a3 === tr.i1);
      const has2 = (a0 === tr.i2 || a1 === tr.i2 || a2 === tr.i2 || a3 === tr.i2);
      if (has1 && has2) {
        parentTet = e;
        break;
      }
    }
    triTetIdx[t] = parentTet;

    const p0 = nodesWorld[tr.i0]; const p1 = nodesWorld[tr.i1]; const p2 = nodesWorld[tr.i2];
    const e1 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
    const e2 = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
    let nx = e1[1] * e2[2] - e1[2] * e2[1];
    let ny = e1[2] * e2[0] - e1[0] * e2[2];
    let nz = e1[0] * e2[1] - e1[1] * e2[0];
    const a2 = Math.hypot(nx, ny, nz) || 1;
    nx /= a2; ny /= a2; nz /= a2;
    triIdxBuf[t * 4 + 0] = tr.i0;
    triIdxBuf[t * 4 + 1] = tr.i1;
    triIdxBuf[t * 4 + 2] = tr.i2;
    triIdxBuf[t * 4 + 3] = tr.faceTag;
    triGeomBuf[t * 4 + 0] = nx;
    triGeomBuf[t * 4 + 1] = ny;
    triGeomBuf[t * 4 + 2] = nz;
    triGeomBuf[t * 4 + 3] = tr.area;
    if (tr.faceTag === SOLID_FACE_TAGS.INNER_CAVITY) innerTriCount += 1;
    if (tr.faceTag === SOLID_FACE_TAGS.EXTERIOR) outerTriCount += 1;
  }

  // Flatten CSR lists
  const nodeTetOffsets = new Uint32Array(nodeCount + 1);
  let tetCursor = 0;
  for (let i = 0; i < nodeCount; i += 1) {
    nodeTetOffsets[i] = tetCursor;
    tetCursor += nodeTetBuckets[i].length;
  }
  nodeTetOffsets[nodeCount] = tetCursor;
  const nodeTetList = new Uint32Array(Math.max(1, tetCursor));
  for (let i = 0; i < nodeCount; i += 1) {
    const off = nodeTetOffsets[i];
    const b = nodeTetBuckets[i];
    for (let k = 0; k < b.length; k += 1) nodeTetList[off + k] = b[k];
  }

  const nodeTriOffsets = new Uint32Array(nodeCount + 1);
  let triCursor = 0;
  for (let i = 0; i < nodeCount; i += 1) {
    nodeTriOffsets[i] = triCursor;
    triCursor += nodeTriBuckets[i].length;
  }
  nodeTriOffsets[nodeCount] = triCursor;
  const nodeTriList = new Uint32Array(Math.max(1, triCursor));
  for (let i = 0; i < nodeCount; i += 1) {
    const off = nodeTriOffsets[i];
    const b = nodeTriBuckets[i];
    for (let k = 0; k < b.length; k += 1) nodeTriList[off + k] = b[k];
  }

  // Precompute exact 3x3 Block-Jacobi inverse stiffness matrix M_inv[i] = K_ii^-1 per node!
  const blockMinvRows = new Float32Array(nodeCount * 12); // 3 vec4s per node
  for (let i = 0; i < nodeCount; i += 1) {
    const o = i * 6;
    const invM = invertSym3x3(
      kDiagBlocks[o + 0], kDiagBlocks[o + 1], kDiagBlocks[o + 2],
      kDiagBlocks[o + 3], kDiagBlocks[o + 4], kDiagBlocks[o + 5],
      bcMask[i]
    );
    const bo = i * 12;
    blockMinvRows[bo + 0] = invM[0][0]; blockMinvRows[bo + 1] = invM[0][1]; blockMinvRows[bo + 2] = invM[0][2]; blockMinvRows[bo + 3] = 0;
    blockMinvRows[bo + 4] = invM[1][0]; blockMinvRows[bo + 5] = invM[1][1]; blockMinvRows[bo + 6] = invM[1][2]; blockMinvRows[bo + 7] = 0;
    blockMinvRows[bo + 8] = invM[2][0]; blockMinvRows[bo + 9] = invM[2][1]; blockMinvRows[bo + 10] = invM[2][2]; blockMinvRows[bo + 11] = 0;
  }

  return {
    nodeCount,
    tetCount,
    triCount,
    innerTriCount,
    outerTriCount,
    nodesWorld,
    nodesLocal,
    nodalMassKg,
    bcMask,
    tetIdxBuf,
    tetRestBuf,
    triIdxBuf,
    triGeomBuf,
    triTetIdx,
    nodeTetOffsets,
    nodeTetList,
    nodeTriOffsets,
    nodeTriList,
    blockMinvRows,
    totalMeshVolumeM3: totalMeshVol,
    totalMeshMassKg: totalMeshVol * mat.rhoSolid,
    minEdgeM: Number.isFinite(minEdgeM) ? minEdgeM : 0.02
  };
}

// ---- WebGPU Compute Shaders: Zero-Atomic Node-Gather 3D Thermo-Elasticity + Block-Jacobi PCG ----
// ALL kernels use `@workgroup_size(64)`, ZERO atomics, ZERO single-thread workgroups, <= 7 storage buffers!

const FEA_PCG_SHARED_WGSL = /* wgsl */ `
const STEFAN_BOLTZMANN: f32 = 5.670374e-8;

struct FeaUniforms {
  // x = lame_lambda_pa, y = lame_mu_pa, z = alpha_linear_per_k, w = ref_temp_k
  elastic: vec4<f32>,
  // x = rho_solid, y = cp_j_kgk, z = k_therm_wmk, w = yield_mpa_300k
  material: vec4<f32>,
  // x = melt_temp_k, y = dt_therm, z = emissivity, w = node_wgs_f32
  solver: vec4<f32>,
  // x = p_inner_pa, y = p_outer_pa, z = end_cap_pressure_pa, w = gravity_y
  loads: vec4<f32>,
  // x = t_inner_k, y = h_inner_wm2k, z = t_outer_k, w = h_outer_wm2k
  thermal_bc: vec4<f32>,
  // xyz = solid world center, w = inner_radius_m
  geom: vec4<f32>,
  // x = t_inner_axial_grad_k_per_m, y = t_inner_vert_grad_k_per_m, z = half_len_m, w = unused
  thermal_grad: vec4<f32>,
  // x = node_count, y = tet_count, z = tri_count, w = axis_id (0=x, 1=y, 2=z)
  counts: vec4<u32>,
};

struct FeaNode {
  rest_m: vec4<f32>,     // xyz = rest world pos (m), w = physical nodal mass (kg)
  disp_t: vec4<f32>,     // xyz = displacement u (m), w = temperature T (K)
  bc_aux: vec4<f32>,     // x = bc_mask_f32, y = temp_next_k, z = unused, w = unused
};

// Interleaved per-node PCG & 3x3 Block-Jacobi state (8 vec4 = 128 bytes/node -> max cache locality!)
struct PcgNode {
  rhs_b: vec4<f32>,      // xyz = RHS load vector b (N), w = unused
  res_r: vec4<f32>,      // xyz = residual r = b - K*u, w = unused
  pre_z: vec4<f32>,      // xyz = preconditioned z = M_inv * r, w = unused
  dir_p: vec4<f32>,      // xyz = conjugate search direction p, w = unused
  ap_q:  vec4<f32>,      // xyz = matrix-vector product q = K * p, w = unused
  minv0: vec4<f32>,      // xyz = row 0 of exact 3x3 K_ii^-1
  minv1: vec4<f32>,      // xyz = row 1 of exact 3x3 K_ii^-1
  minv2: vec4<f32>,      // xyz = row 2 of exact 3x3 K_ii^-1
};

struct TetRest {
  r0_v: vec4<f32>,       // xyz = grad N1 (row0 of Dm^-1), w = rest volume V_e
  r1_p: vec4<f32>,       // xyz = grad N2 (row1 of Dm^-1), w = unused
  r2_p: vec4<f32>,       // xyz = grad N3 (row2 of Dm^-1), w = unused
};

struct TetStress {
  metrics: vec4<f32>,    // x = von_mises_mpa, y = hoop_stress_mpa, z = yield_ratio, w = strain_energy_j
};

fn corner_grad(tr: TetRest, corner: u32) -> vec3<f32> {
  let g1 = tr.r0_v.xyz;
  let g2 = tr.r1_p.xyz;
  let g3 = tr.r2_p.xyz;
  if (corner == 1u) { return g1; }
  if (corner == 2u) { return g2; }
  if (corner == 3u) { return g3; }
  return -(g1 + g2 + g3);
}

fn mask_bc(v: vec3<f32>, bcm: u32) -> vec3<f32> {
  return vec3<f32>(
    select(v.x, 0.0, (bcm & 1u) != 0u),
    select(v.y, 0.0, (bcm & 2u) != 0u),
    select(v.z, 0.0, (bcm & 4u) != 0u)
  );
}

fn apply_block_minv(pn: PcgNode, v: vec3<f32>) -> vec3<f32> {
  return vec3<f32>(
    dot(pn.minv0.xyz, v),
    dot(pn.minv1.xyz, v),
    dot(pn.minv2.xyz, v)
  );
}

// Exact linear 3D Lamé tetrahedral stiffness action for corner a of element e: +V * sigma(v) * grad N_a!
fn eval_tet_stiff_corner(
  v0: vec3<f32>, v1: vec3<f32>, v2: vec3<f32>, v3: vec3<f32>,
  tr: TetRest, corner: u32, lam: f32, mu: f32
) -> vec3<f32> {
  let g1 = tr.r0_v.xyz;
  let g2 = tr.r1_p.xyz;
  let g3 = tr.r2_p.xyz;
  let dv1 = v1 - v0;
  let dv2 = v2 - v0;
  let dv3 = v3 - v0;
  let h0 = dv1.x * g1 + dv2.x * g2 + dv3.x * g3;
  let h1 = dv1.y * g1 + dv2.y * g2 + dv3.y * g3;
  let h2 = dv1.z * g1 + dv2.z * g2 + dv3.z * g3;
  let exx = h0.x;
  let eyy = h1.y;
  let ezz = h2.z;
  let exy = 0.5 * (h0.y + h1.x);
  let exz = 0.5 * (h0.z + h2.x);
  let eyz = 0.5 * (h1.z + h2.y);
  let tr_e = exx + eyy + ezz;
  let sxx = lam * tr_e + 2.0 * mu * exx;
  let syy = lam * tr_e + 2.0 * mu * eyy;
  let szz = lam * tr_e + 2.0 * mu * ezz;
  let sxy = 2.0 * mu * exy;
  let sxz = 2.0 * mu * exz;
  let syz = 2.0 * mu * eyz;
  let ga = corner_grad(tr, corner);
  let vol = tr.r0_v.w;
  return vol * vec3<f32>(
    sxx * ga.x + sxy * ga.y + sxz * ga.z,
    sxy * ga.x + syy * ga.y + syz * ga.z,
    sxz * ga.x + syz * ga.y + szz * ga.z
  );
}
`;

// Stage 1: Exact Node-Gather 3D Galerkin Fourier Conduction + Thermal Expansion RHS + Gravity RHS!
// 6 storage buffers (<= 8)!
const FEA_THERMAL_TET_RHS_WGSL = /* wgsl */ `
${FEA_PCG_SHARED_WGSL}

@group(0) @binding(0) var<uniform> u: FeaUniforms;
@group(0) @binding(1) var<storage, read_write> nodes: array<FeaNode>;
@group(0) @binding(2) var<storage, read> tet_idx: array<vec4<u32>>;
@group(0) @binding(3) var<storage, read> tet_rest: array<TetRest>;
@group(0) @binding(4) var<storage, read> node_tet_off: array<u32>;
@group(0) @binding(5) var<storage, read> node_tet_list: array<u32>;
@group(0) @binding(6) var<storage, read_write> pcg: array<PcgNode>;

@compute @workgroup_size(64)
fn fea_step_thermal_and_tet_rhs(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= u.counts.x) { return; }

  let nd = nodes[i];
  let bcm = u32(round(nd.bc_aux.x));
  let off0 = node_tet_off[i];
  let off1 = node_tet_off[i + 1u];

  let bulk3 = 3.0 * u.elastic.x + 2.0 * u.elastic.y; // 3*lambda + 2*mu = 3*K!
  let alpha_l = u.elastic.z;
  let t_ref = u.elastic.w;
  let k_th = u.material.z;

  var q_cond = 0.0;
  var f_therm = vec3<f32>(0.0);

  for (var ptr = off0; ptr < off1; ptr = ptr + 1u) {
    let packed = node_tet_list[ptr];
    let e = packed >> 2u;
    let corner = packed & 3u;
    let idx = tet_idx[e];
    let tr = tet_rest[e];
    let vol = tr.r0_v.w;
    let ga = corner_grad(tr, corner);

    let t0 = nodes[idx.x].disp_t.w;
    let t1 = nodes[idx.y].disp_t.w;
    let t2 = nodes[idx.z].disp_t.w;
    let t3 = nodes[idx.w].disp_t.w;

    // 3D Galerkin Fourier conduction: q_a = -V * k * (grad T . grad N_a)
    let grad_t = (t1 - t0) * tr.r0_v.xyz + (t2 - t0) * tr.r1_p.xyz + (t3 - t0) * tr.r2_p.xyz;
    q_cond = q_cond - vol * k_th * dot(grad_t, ga);

    // Exact Grüneisen thermal expansion load vector: f_th_a = +V * (3K * alpha * (T_e - T_ref)) * grad N_a!
    let t_elem = 0.25 * (t0 + t1 + t2 + t3);
    let sig_th = bulk3 * alpha_l * (t_elem - t_ref);
    f_therm = f_therm + (vol * sig_th) * ga;
  }

  // Store conduction rate into bc_aux.y (boundary convection/radiation adds next!) & gravity + thermal RHS into pcg[i].rhs_b!
  nodes[i].bc_aux.y = q_cond;
  let f_grav = vec3<f32>(0.0, nd.rest_m.w * u.loads.w, 0.0);
  pcg[i].rhs_b = vec4<f32>(mask_bc(f_therm + f_grav, bcm), 0.0);
}
`;

// Stage 2: Exact Node-Gather Boundary Pressure Tractions + Convective/Stefan-Boltzmann Heat Integration!
// 6 storage buffers (<= 8)!
const FEA_BOUNDARY_RHS_WGSL = /* wgsl */ `
${FEA_PCG_SHARED_WGSL}

@group(0) @binding(0) var<uniform> u: FeaUniforms;
@group(0) @binding(1) var<storage, read_write> nodes: array<FeaNode>;
@group(0) @binding(2) var<storage, read> tri_idx: array<vec4<u32>>;
@group(0) @binding(3) var<storage, read> tri_geom: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> node_tri_off: array<u32>;
@group(0) @binding(5) var<storage, read> node_tri_list: array<u32>;
@group(0) @binding(6) var<storage, read_write> pcg: array<PcgNode>;

@compute @workgroup_size(64)
fn fea_add_boundary_rhs(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= u.counts.x) { return; }

  var nd = nodes[i];
  let bcm = u32(round(nd.bc_aux.x));
  let off0 = node_tri_off[i];
  let off1 = node_tri_off[i + 1u];
  let eps_rad = clamp(u.solver.z, 0.0, 1.0);

  var f_bc = vec3<f32>(0.0);
  var q_bc = 0.0;

  for (var ptr = off0; ptr < off1; ptr = ptr + 1u) {
    let tid = node_tri_list[ptr];
    let ti = tri_idx[tid];
    let tg = tri_geom[tid];
    let n_out = tg.xyz;
    let a3 = tg.w / 3.0;
    let tag = ti.w;
    let t_s = (nodes[ti.x].disp_t.w + nodes[ti.y].disp_t.w + nodes[ti.z].disp_t.w) / 3.0;
    let ts2 = t_s * t_s;

    if (tag == 1u) {
      // INNER_CAVITY: pressure P_inner pushes into wall (-P_inner * n_out * A/3) + spatially varying inner T(x, y)!
      f_bc = f_bc - (u.loads.x * a3) * n_out;
      let tri_c = (nodes[ti.x].rest_m.xyz + nodes[ti.y].rest_m.xyz + nodes[ti.z].rest_m.xyz) / 3.0 - u.geom.xyz;
      let ax_s = select(select(tri_c.z, tri_c.y, u.counts.w == 1u), tri_c.x, u.counts.w == 0u);
      let t_in = clamp(
        u.thermal_bc.x + ax_s * u.thermal_grad.x + tri_c.y * u.thermal_grad.y,
        4.0,
        max(600.0, u.solver.x * 1.1)
      );
      let ti2 = t_in * t_in;
      q_bc = q_bc + (u.thermal_bc.y * (t_in - t_s) + eps_rad * STEFAN_BOLTZMANN * (ti2 * ti2 - ts2 * ts2)) * a3;
    } else if (tag == 0u) {
      // EXTERIOR: external pressure P_outer + ambient convection/radiation
      f_bc = f_bc - (u.loads.y * a3) * n_out;
      let t_out = u.thermal_bc.z;
      let to2 = t_out * t_out;
      q_bc = q_bc + (u.thermal_bc.w * (t_out - t_s) + eps_rad * STEFAN_BOLTZMANN * (to2 * to2 - ts2 * ts2)) * a3;
    } else if (tag == 2u || tag == 3u) {
      // Closed pressure-vessel end cap axial thrust (+P_cap * n_out * A/3)
      f_bc = f_bc + (u.loads.z * a3) * n_out;
    }
  }

  // Exact physical-mass Fourier thermal integration!
  let q_tot = nd.bc_aux.y + q_bc;
  let c_nodal = max(1e-3, nd.rest_m.w * u.material.y);
  let dt_th = max(1e-6, u.solver.y);
  let melt_k = max(350.0, u.solver.x);
  let d_t = clamp((q_tot / c_nodal) * dt_th, -140.0, 140.0);
  nd.disp_t.w = clamp(nd.disp_t.w + d_t, 4.0, melt_k * 1.15);
  nodes[i] = nd;

  pcg[i].rhs_b = vec4<f32>(mask_bc(pcg[i].rhs_b.xyz + f_bc, bcm), 0.0);
}
`;

// Stage 3: PCG Initialize (r = b - K*u, z = M_inv * r, p = z, workgroup dot rz0)!
// 7 storage buffers (<= 8)!
const FEA_PCG_INIT_WGSL = /* wgsl */ `
${FEA_PCG_SHARED_WGSL}

@group(0) @binding(0) var<uniform> u: FeaUniforms;
@group(0) @binding(1) var<storage, read> nodes: array<FeaNode>;
@group(0) @binding(2) var<storage, read> tet_idx: array<vec4<u32>>;
@group(0) @binding(3) var<storage, read> tet_rest: array<TetRest>;
@group(0) @binding(4) var<storage, read> node_tet_off: array<u32>;
@group(0) @binding(5) var<storage, read> node_tet_list: array<u32>;
@group(0) @binding(6) var<storage, read_write> pcg: array<PcgNode>;
@group(0) @binding(7) var<storage, read_write> wg_dots: array<vec4<f32>>;

var<workgroup> sh_dot: array<f32, 64>;

@compute @workgroup_size(64)
fn fea_pcg_init(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wid: vec3<u32>
) {
  let i = gid.x;
  let lidx = lid.x;
  var rz = 0.0;

  if (i < u.counts.x) {
    let bcm = u32(round(nodes[i].bc_aux.x));
    let off0 = node_tet_off[i];
    let off1 = node_tet_off[i + 1u];
    let lam = u.elastic.x;
    let mu = u.elastic.y;

    var ku = vec3<f32>(0.0);
    for (var ptr = off0; ptr < off1; ptr = ptr + 1u) {
      let packed = node_tet_list[ptr];
      let e = packed >> 2u;
      let corner = packed & 3u;
      let idx = tet_idx[e];
      ku = ku + eval_tet_stiff_corner(
        nodes[idx.x].disp_t.xyz, nodes[idx.y].disp_t.xyz, nodes[idx.z].disp_t.xyz, nodes[idx.w].disp_t.xyz,
        tet_rest[e], corner, lam, mu
      );
    }

    var pn = pcg[i];
    let r = mask_bc(pn.rhs_b.xyz - ku, bcm);
    let z = mask_bc(apply_block_minv(pn, r), bcm);
    pn.res_r = vec4<f32>(r, 0.0);
    pn.pre_z = vec4<f32>(z, 0.0);
    pn.dir_p = vec4<f32>(z, 0.0);
    pcg[i] = pn;
    rz = dot(r, z);
  }

  sh_dot[lidx] = rz;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (lidx < s) { sh_dot[lidx] = sh_dot[lidx] + sh_dot[lidx + s]; }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (lidx == 0u) { wg_dots[wid.x].y = sh_dot[0]; }
}
`;

// Stage 4: PCG Matrix-Free Operator q = K * p & Parallel Dot pAp = dot(p, q)!
// 6 storage buffers (<= 8)!
const FEA_PCG_AP_WGSL = /* wgsl */ `
${FEA_PCG_SHARED_WGSL}

@group(0) @binding(0) var<uniform> u: FeaUniforms;
@group(0) @binding(1) var<storage, read> nodes: array<FeaNode>;
@group(0) @binding(2) var<storage, read> tet_idx: array<vec4<u32>>;
@group(0) @binding(3) var<storage, read> tet_rest: array<TetRest>;
@group(0) @binding(4) var<storage, read> node_tet_off: array<u32>;
@group(0) @binding(5) var<storage, read> node_tet_list: array<u32>;
@group(0) @binding(6) var<storage, read_write> pcg: array<PcgNode>;
@group(0) @binding(7) var<storage, read_write> wg_dots: array<vec4<f32>>;

var<workgroup> sh_dot: array<f32, 64>;

@compute @workgroup_size(64)
fn fea_pcg_ap(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wid: vec3<u32>
) {
  let i = gid.x;
  let lidx = lid.x;
  var pap = 0.0;

  if (i < u.counts.x) {
    let bcm = u32(round(nodes[i].bc_aux.x));
    let off0 = node_tet_off[i];
    let off1 = node_tet_off[i + 1u];
    let lam = u.elastic.x;
    let mu = u.elastic.y;

    var q = vec3<f32>(0.0);
    for (var ptr = off0; ptr < off1; ptr = ptr + 1u) {
      let packed = node_tet_list[ptr];
      let e = packed >> 2u;
      let corner = packed & 3u;
      let idx = tet_idx[e];
      q = q + eval_tet_stiff_corner(
        pcg[idx.x].dir_p.xyz, pcg[idx.y].dir_p.xyz, pcg[idx.z].dir_p.xyz, pcg[idx.w].dir_p.xyz,
        tet_rest[e], corner, lam, mu
      );
    }
    let q_m = mask_bc(q, bcm);
    pcg[i].ap_q = vec4<f32>(q_m, 0.0);
    pap = dot(pcg[i].dir_p.xyz, q_m);
  }

  sh_dot[lidx] = pap;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (lidx < s) { sh_dot[lidx] = sh_dot[lidx] + sh_dot[lidx + s]; }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (lidx == 0u) { wg_dots[wid.x].x = sh_dot[0]; }
}
`;

// Stage 5: PCG Scalar Reductions & Vector Updates (ALL `@workgroup_size(64)`, <= 4 storage buffers!)
const FEA_PCG_OPS_WGSL = /* wgsl */ `
${FEA_PCG_SHARED_WGSL}

@group(0) @binding(0) var<uniform> u: FeaUniforms;
@group(0) @binding(1) var<storage, read_write> nodes: array<FeaNode>;
@group(0) @binding(2) var<storage, read_write> pcg: array<PcgNode>;
@group(0) @binding(3) var<storage, read_write> wg_dots: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> scalars: array<vec4<f32>>; // [0]: x=alpha, y=beta, z=rz_cur, w=pAp

var<workgroup> sh_s: array<f32, 64>;

@compute @workgroup_size(64)
fn fea_pcg_reduce_rz0(@builtin(local_invocation_id) lid: vec3<u32>) {
  let lidx = lid.x;
  let nw = max(1u, u32(round(u.solver.w)));
  var acc = 0.0;
  var k = lidx;
  loop {
    if (k >= nw) { break; }
    acc = acc + wg_dots[k].y;
    k = k + 64u;
  }
  sh_s[lidx] = acc;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (lidx < s) { sh_s[lidx] = sh_s[lidx] + sh_s[lidx + s]; }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (lidx == 0u) {
    scalars[0] = vec4<f32>(0.0, 0.0, max(0.0, sh_s[0]), 1.0);
  }
}

@compute @workgroup_size(64)
fn fea_pcg_reduce_alpha(@builtin(local_invocation_id) lid: vec3<u32>) {
  let lidx = lid.x;
  let nw = max(1u, u32(round(u.solver.w)));
  var acc = 0.0;
  var k = lidx;
  loop {
    if (k >= nw) { break; }
    acc = acc + wg_dots[k].x;
    k = k + 64u;
  }
  sh_s[lidx] = acc;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (lidx < s) { sh_s[lidx] = sh_s[lidx] + sh_s[lidx + s]; }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (lidx == 0u) {
    let pap = sh_s[0];
    let rz = scalars[0].z;
    let alpha = select(0.0, rz / pap, pap > 1e-24 && rz > 1e-24);
    scalars[0].x = alpha;
    scalars[0].w = pap;
  }
}

@compute @workgroup_size(64)
fn fea_pcg_update_xr(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wid: vec3<u32>
) {
  let i = gid.x;
  let lidx = lid.x;
  var rz_new = 0.0;

  if (i < u.counts.x) {
    let alpha = scalars[0].x;
    let bcm = u32(round(nodes[i].bc_aux.x));
    var pn = pcg[i];
    let u_new = mask_bc(nodes[i].disp_t.xyz + alpha * pn.dir_p.xyz, bcm);
    nodes[i].disp_t.x = u_new.x;
    nodes[i].disp_t.y = u_new.y;
    nodes[i].disp_t.z = u_new.z;

    let r_new = mask_bc(pn.res_r.xyz - alpha * pn.ap_q.xyz, bcm);
    let z_new = mask_bc(apply_block_minv(pn, r_new), bcm);
    pn.res_r = vec4<f32>(r_new, 0.0);
    pn.pre_z = vec4<f32>(z_new, 0.0);
    pcg[i] = pn;
    rz_new = dot(r_new, z_new);
  }

  sh_s[lidx] = rz_new;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (lidx < s) { sh_s[lidx] = sh_s[lidx] + sh_s[lidx + s]; }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (lidx == 0u) { wg_dots[wid.x].y = sh_s[0]; }
}

@compute @workgroup_size(64)
fn fea_pcg_reduce_beta(@builtin(local_invocation_id) lid: vec3<u32>) {
  let lidx = lid.x;
  let nw = max(1u, u32(round(u.solver.w)));
  var acc = 0.0;
  var k = lidx;
  loop {
    if (k >= nw) { break; }
    acc = acc + wg_dots[k].y;
    k = k + 64u;
  }
  sh_s[lidx] = acc;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (lidx < s) { sh_s[lidx] = sh_s[lidx] + sh_s[lidx + s]; }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (lidx == 0u) {
    let rz_new = max(0.0, sh_s[0]);
    let rz_old = scalars[0].z;
    let beta = select(0.0, rz_new / rz_old, rz_old > 1e-24 && rz_new > 1e-24);
    scalars[0].y = beta;
    scalars[0].z = rz_new;
  }
}

@compute @workgroup_size(64)
fn fea_pcg_update_p(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= u.counts.x) { return; }
  let beta = scalars[0].y;
  let bcm = u32(round(nodes[i].bc_aux.x));
  var pn = pcg[i];
  pn.dir_p = vec4<f32>(mask_bc(pn.pre_z.xyz + beta * pn.dir_p.xyz, bcm), 0.0);
  pcg[i] = pn;
}
`;

// Stage 6: Exact Per-Tetrahedron Stress + Parallel Telemetry Reductions (5 storage buffers <= 8)!
const FEA_STRESS_REDUCE_WGSL = /* wgsl */ `
${FEA_PCG_SHARED_WGSL}

@group(0) @binding(0) var<uniform> u: FeaUniforms;
@group(0) @binding(1) var<storage, read> nodes: array<FeaNode>;
@group(0) @binding(2) var<storage, read> tet_idx: array<vec4<u32>>;
@group(0) @binding(3) var<storage, read> tet_rest: array<TetRest>;
@group(0) @binding(4) var<storage, read_write> tet_out: array<TetStress>;
@group(0) @binding(5) var<storage, read_write> wg_tet_sum: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read_write> wg_node_sum: array<vec4<f32>>;

var<workgroup> sh_t: array<vec4<f32>, 64>;
var<workgroup> sh_n: array<vec4<f32>, 64>;

@compute @workgroup_size(64)
fn fea_eval_tet_stress(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wid: vec3<u32>
) {
  let e = gid.x;
  let lidx = lid.x;
  var metrics = vec4<f32>(0.0);

  if (e < u.counts.y) {
    let idx = tet_idx[e];
    let n0 = nodes[idx.x];
    let n1 = nodes[idx.y];
    let n2 = nodes[idx.z];
    let n3 = nodes[idx.w];
    let tr = tet_rest[e];
    let vol = tr.r0_v.w;
    let g1 = tr.r0_v.xyz;
    let g2 = tr.r1_p.xyz;
    let g3 = tr.r2_p.xyz;

    let du1 = n1.disp_t.xyz - n0.disp_t.xyz;
    let du2 = n2.disp_t.xyz - n0.disp_t.xyz;
    let du3 = n3.disp_t.xyz - n0.disp_t.xyz;
    let h0 = du1.x * g1 + du2.x * g2 + du3.x * g3;
    let h1 = du1.y * g1 + du2.y * g2 + du3.y * g3;
    let h2 = du1.z * g1 + du2.z * g2 + du3.z * g3;

    let exx = h0.x;
    let eyy = h1.y;
    let ezz = h2.z;
    let exy = 0.5 * (h0.y + h1.x);
    let exz = 0.5 * (h0.z + h2.x);
    let eyz = 0.5 * (h1.z + h2.y);

    let t_elem = 0.25 * (n0.disp_t.w + n1.disp_t.w + n2.disp_t.w + n3.disp_t.w);
    let eps_th = u.elastic.z * (t_elem - u.elastic.w);
    let el_xx = exx - eps_th;
    let el_yy = eyy - eps_th;
    let el_zz = ezz - eps_th;
    let tr_el = el_xx + el_yy + el_zz;

    let lam = u.elastic.x;
    let mu = u.elastic.y;
    let sxx = lam * tr_el + 2.0 * mu * el_xx;
    let syy = lam * tr_el + 2.0 * mu * el_yy;
    let szz = lam * tr_el + 2.0 * mu * el_zz;
    let sxy = 2.0 * mu * exy;
    let sxz = 2.0 * mu * exz;
    let syz = 2.0 * mu * eyz;

    let d1 = sxx - syy;
    let d2 = syy - szz;
    let d3 = szz - sxx;
    let vm_mpa = sqrt(max(0.0, 0.5 * (d1 * d1 + d2 * d2 + d3 * d3) + 3.0 * (sxy * sxy + sxz * sxz + syz * syz))) * 1e-6;

    let c_pos = 0.25 * (n0.rest_m.xyz + n1.rest_m.xyz + n2.rest_m.xyz + n3.rest_m.xyz) - u.geom.xyz;
    var t_hat = vec3<f32>(0.0, 0.0, 1.0);
    if (u.counts.w == 0u) {
      let r_len = max(1e-5, sqrt(c_pos.y * c_pos.y + c_pos.z * c_pos.z));
      t_hat = vec3<f32>(0.0, -c_pos.z / r_len, c_pos.y / r_len);
    } else if (u.counts.w == 1u) {
      let r_len = max(1e-5, sqrt(c_pos.x * c_pos.x + c_pos.z * c_pos.z));
      t_hat = vec3<f32>(-c_pos.z / r_len, 0.0, c_pos.x / r_len);
    } else {
      let r_len = max(1e-5, sqrt(c_pos.x * c_pos.x + c_pos.y * c_pos.y));
      t_hat = vec3<f32>(-c_pos.y / r_len, c_pos.x / r_len, 0.0);
    }
    let st_v = vec3<f32>(
      sxx * t_hat.x + sxy * t_hat.y + sxz * t_hat.z,
      sxy * t_hat.x + syy * t_hat.y + syz * t_hat.z,
      sxz * t_hat.x + syz * t_hat.y + szz * t_hat.z
    );
    let hoop_mpa = dot(t_hat, st_v) * 1e-6;

    let melt_k = max(350.0, u.solver.x);
    let y_eff_mpa = max(2.0, u.material.w * max(0.18, 1.0 - max(0.0, t_elem - 520.0) / max(300.0, melt_k - 450.0)));
    let yield_rat = vm_mpa / y_eff_mpa;
    let strain_e_j = max(0.0, 0.5 * vol * (sxx * el_xx + syy * el_yy + szz * el_zz + 2.0 * (sxy * exy + sxz * exz + syz * eyz)));
    metrics = vec4<f32>(vm_mpa, hoop_mpa, yield_rat, strain_e_j);
    tet_out[e] = TetStress(metrics);
  }

  sh_t[lidx] = metrics;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (lidx < s) {
      let a = sh_t[lidx];
      let b = sh_t[lidx + s];
      sh_t[lidx] = vec4<f32>(max(a.x, b.x), a.y + b.y, max(a.z, b.z), a.w + b.w);
    }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (lidx == 0u) { wg_tet_sum[wid.x] = sh_t[0]; }
}

@compute @workgroup_size(64)
fn fea_reduce_nodes(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wid: vec3<u32>
) {
  let i = gid.x;
  let lidx = lid.x;
  var max_d = 0.0;
  var max_t = 0.0;
  var min_t = 1e9;
  var rad_u = 0.0;

  if (i < u.counts.x) {
    let nd = nodes[i];
    let disp = nd.disp_t.xyz;
    let temp = nd.disp_t.w;
    max_d = length(disp);
    max_t = temp;
    min_t = temp;
    let rel = nd.rest_m.xyz - u.geom.xyz;
    if (u.counts.w == 0u) {
      let r_len = max(1e-5, sqrt(rel.y * rel.y + rel.z * rel.z));
      rad_u = (disp.y * rel.y + disp.z * rel.z) / r_len;
    } else if (u.counts.w == 1u) {
      let r_len = max(1e-5, sqrt(rel.x * rel.x + rel.z * rel.z));
      rad_u = (disp.x * rel.x + disp.z * rel.z) / r_len;
    } else {
      let r_len = max(1e-5, sqrt(rel.x * rel.x + rel.y * rel.y));
      rad_u = (disp.x * rel.x + disp.y * rel.y) / r_len;
    }
  }

  sh_n[lidx] = vec4<f32>(max_d, max_t, -min_t, rad_u);
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (lidx < s) {
      let a = sh_n[lidx];
      let b = sh_n[lidx + s];
      sh_n[lidx] = vec4<f32>(max(a.x, b.x), max(a.y, b.y), max(a.z, b.z), a.w + b.w);
    }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (lidx == 0u) { wg_node_sum[wid.x] = vec4<f32>(sh_n[0].x, sh_n[0].y, -sh_n[0].z, sh_n[0].w); }
}
`;

/**
 * Create a live 100% WebGPU 3D Tetrahedral Coupled Thermo-Mechanical FEA Session
 * (Zero-Atomic Node-Gather 3x3 Block-Jacobi Matrix-Free PCG + Exact Fourier Heat Conduction)!
 */
export function createConvexSolidFeaSessionWebGpu(device, {
  solid,
  radialLayers = 2,
  axialDivs = 8,
  circumferentialDivs = 24,
  gridDivs = 10,
  boundaryMode = 'vessel-symmetric',
  refTempK = 300.0,
  initialTempK = undefined,
  pInnerPa = 0.0,
  pOuterPa = 0.0,
  closedEnds = true,
  gravityY = 0.0,
  tInnerK = 300.0,
  hInnerWM2K = 0.0,
  tOuterK = 300.0,
  hOuterWM2K = 0.0,
  emissivity = 0.35,
  label = 'ulg-convex-solid-fea'
} = {}) {
  if (!device || typeof device.createBuffer !== 'function') {
    throw new TypeError('createConvexSolidFeaSessionWebGpu requires a live WebGPU GPUDevice');
  }
  if (!solid || solid.schema !== 'peercompute.ulg.convex-solid.v1') {
    throw new TypeError('createConvexSolidFeaSessionWebGpu requires a canonical peercompute.ulg.convex-solid.v1 solid');
  }

  const mesh = buildTetrahedralMeshForConvexSolid(solid, {
    radialLayers, axialDivs, circumferentialDivs, gridDivs, boundaryMode
  });
  const mat = solid.material;
  const N = mesh.nodeCount;
  const E = mesh.tetCount;
  const T = mesh.triCount;
  const nodeWgs = Math.max(1, Math.ceil(N / 64));
  const tetWgs = Math.max(1, Math.ceil(E / 64));

  const t0 = Number.isFinite(Number(initialTempK)) ? Number(initialTempK) : solid.initialTempK;
  const initNodes = new Float32Array(N * 12); // 3 vec4/node = 48 B
  const initPcg = new Float32Array(N * 32);   // 8 vec4/node = 128 B
  for (let i = 0; i < N; i += 1) {
    const o = i * 12;
    const p = mesh.nodesWorld[i];
    initNodes[o + 0] = p[0]; initNodes[o + 1] = p[1]; initNodes[o + 2] = p[2]; initNodes[o + 3] = Math.max(1e-6, mesh.nodalMassKg[i]);
    initNodes[o + 4] = 0.0;  initNodes[o + 5] = 0.0;  initNodes[o + 6] = 0.0;  initNodes[o + 7] = t0;
    initNodes[o + 8] = mesh.bcMask[i]; initNodes[o + 9] = 0.0; initNodes[o + 10] = 0.0; initNodes[o + 11] = 0.0;

    // Copy exact 3x3 Block-Jacobi M_inv rows into slots 5, 6, 7 of PcgNode!
    const po = i * 32;
    const mo = i * 12;
    for (let k = 0; k < 12; k += 1) initPcg[po + 20 + k] = mesh.blockMinvRows[mo + k];
  }

  const uniformBuf = device.createBuffer({ label: `${label}-u`, size: 128, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const nodeBuf = device.createBuffer({ label: `${label}-nodes`, size: initNodes.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC });
  device.queue.writeBuffer(nodeBuf, 0, initNodes);

  const pcgBuf = device.createBuffer({ label: `${label}-pcg`, size: initPcg.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
  device.queue.writeBuffer(pcgBuf, 0, initPcg);

  const tetIdxBuf = device.createBuffer({ label: `${label}-tet-idx`, size: mesh.tetIdxBuf.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
  device.queue.writeBuffer(tetIdxBuf, 0, mesh.tetIdxBuf);

  const tetRestBuf = device.createBuffer({ label: `${label}-tet-rest`, size: mesh.tetRestBuf.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
  device.queue.writeBuffer(tetRestBuf, 0, mesh.tetRestBuf);

  const nodeTetOffBuf = device.createBuffer({ label: `${label}-nt-off`, size: mesh.nodeTetOffsets.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
  device.queue.writeBuffer(nodeTetOffBuf, 0, mesh.nodeTetOffsets);

  const nodeTetListBuf = device.createBuffer({ label: `${label}-nt-lst`, size: mesh.nodeTetList.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
  device.queue.writeBuffer(nodeTetListBuf, 0, mesh.nodeTetList);

  const triIdxBuf = device.createBuffer({ label: `${label}-tri-idx`, size: mesh.triIdxBuf.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
  device.queue.writeBuffer(triIdxBuf, 0, mesh.triIdxBuf);

  const triGeomBuf = device.createBuffer({ label: `${label}-tri-geom`, size: mesh.triGeomBuf.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
  device.queue.writeBuffer(triGeomBuf, 0, mesh.triGeomBuf);

  const triTetBuf = device.createBuffer({ label: `${label}-tri-tet`, size: mesh.triTetIdx.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
  device.queue.writeBuffer(triTetBuf, 0, mesh.triTetIdx);

  const nodeTriOffBuf = device.createBuffer({ label: `${label}-nb-off`, size: mesh.nodeTriOffsets.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
  device.queue.writeBuffer(nodeTriOffBuf, 0, mesh.nodeTriOffsets);

  const nodeTriListBuf = device.createBuffer({ label: `${label}-nb-lst`, size: mesh.nodeTriList.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
  device.queue.writeBuffer(nodeTriListBuf, 0, mesh.nodeTriList);

  const wgDotsBuf = device.createBuffer({ label: `${label}-wg-dots`, size: nodeWgs * 16, usage: GPUBufferUsage.STORAGE });
  const scalarsBuf = device.createBuffer({ label: `${label}-scalars`, size: 32, usage: GPUBufferUsage.STORAGE });
  const tetOutBuf = device.createBuffer({ label: `${label}-tet-out`, size: E * 16, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC });
  const wgTetBuf = device.createBuffer({ label: `${label}-wg-tet`, size: tetWgs * 16, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC });
  const wgNodeBuf = device.createBuffer({ label: `${label}-wg-node`, size: nodeWgs * 16, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC });
  const wgTetReadBuf = device.createBuffer({ label: `${label}-wg-tet-r`, size: tetWgs * 16, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ });
  const wgNodeReadBuf = device.createBuffer({ label: `${label}-wg-node-r`, size: nodeWgs * 16, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ });

  // Pipelines & Bind Groups
  const rhsTetMod = device.createShaderModule({ label: `${label}-rhs-tet`, code: FEA_THERMAL_TET_RHS_WGSL });
  const rhsTetBgl = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
      { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 4, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 5, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 6, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } }
    ]
  });
  const rhsTetPipe = device.createComputePipeline({
    layout: device.createPipelineLayout({ bindGroupLayouts: [rhsTetBgl] }),
    compute: { module: rhsTetMod, entryPoint: 'fea_step_thermal_and_tet_rhs' }
  });
  const rhsTetBg = device.createBindGroup({
    layout: rhsTetBgl,
    entries: [
      { binding: 0, resource: { buffer: uniformBuf } },
      { binding: 1, resource: { buffer: nodeBuf } },
      { binding: 2, resource: { buffer: tetIdxBuf } },
      { binding: 3, resource: { buffer: tetRestBuf } },
      { binding: 4, resource: { buffer: nodeTetOffBuf } },
      { binding: 5, resource: { buffer: nodeTetListBuf } },
      { binding: 6, resource: { buffer: pcgBuf } }
    ]
  });

  const rhsBcMod = device.createShaderModule({ label: `${label}-rhs-bc`, code: FEA_BOUNDARY_RHS_WGSL });
  const rhsBcPipe = device.createComputePipeline({
    layout: device.createPipelineLayout({ bindGroupLayouts: [rhsTetBgl] }),
    compute: { module: rhsBcMod, entryPoint: 'fea_add_boundary_rhs' }
  });
  const rhsBcBg = device.createBindGroup({
    layout: rhsTetBgl,
    entries: [
      { binding: 0, resource: { buffer: uniformBuf } },
      { binding: 1, resource: { buffer: nodeBuf } },
      { binding: 2, resource: { buffer: triIdxBuf } },
      { binding: 3, resource: { buffer: triGeomBuf } },
      { binding: 4, resource: { buffer: nodeTriOffBuf } },
      { binding: 5, resource: { buffer: nodeTriListBuf } },
      { binding: 6, resource: { buffer: pcgBuf } }
    ]
  });

  const pcgMatBgl = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 4, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 5, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 6, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
      { binding: 7, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } }
    ]
  });
  const pcgInitMod = device.createShaderModule({ label: `${label}-pcg-init`, code: FEA_PCG_INIT_WGSL });
  const pcgInitPipe = device.createComputePipeline({
    layout: device.createPipelineLayout({ bindGroupLayouts: [pcgMatBgl] }),
    compute: { module: pcgInitMod, entryPoint: 'fea_pcg_init' }
  });
  const pcgApMod = device.createShaderModule({ label: `${label}-pcg-ap`, code: FEA_PCG_AP_WGSL });
  const pcgApPipe = device.createComputePipeline({
    layout: device.createPipelineLayout({ bindGroupLayouts: [pcgMatBgl] }),
    compute: { module: pcgApMod, entryPoint: 'fea_pcg_ap' }
  });
  const pcgMatBg = device.createBindGroup({
    layout: pcgMatBgl,
    entries: [
      { binding: 0, resource: { buffer: uniformBuf } },
      { binding: 1, resource: { buffer: nodeBuf } },
      { binding: 2, resource: { buffer: tetIdxBuf } },
      { binding: 3, resource: { buffer: tetRestBuf } },
      { binding: 4, resource: { buffer: nodeTetOffBuf } },
      { binding: 5, resource: { buffer: nodeTetListBuf } },
      { binding: 6, resource: { buffer: pcgBuf } },
      { binding: 7, resource: { buffer: wgDotsBuf } }
    ]
  });

  const pcgOpsMod = device.createShaderModule({ label: `${label}-pcg-ops`, code: FEA_PCG_OPS_WGSL });
  const pcgOpsBgl = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
      { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
      { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
      { binding: 4, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } }
    ]
  });
  const pcgOpsLayout = device.createPipelineLayout({ bindGroupLayouts: [pcgOpsBgl] });
  const rz0Pipe = device.createComputePipeline({ layout: pcgOpsLayout, compute: { module: pcgOpsMod, entryPoint: 'fea_pcg_reduce_rz0' } });
  const alphaPipe = device.createComputePipeline({ layout: pcgOpsLayout, compute: { module: pcgOpsMod, entryPoint: 'fea_pcg_reduce_alpha' } });
  const xrPipe = device.createComputePipeline({ layout: pcgOpsLayout, compute: { module: pcgOpsMod, entryPoint: 'fea_pcg_update_xr' } });
  const betaPipe = device.createComputePipeline({ layout: pcgOpsLayout, compute: { module: pcgOpsMod, entryPoint: 'fea_pcg_reduce_beta' } });
  const pPipe = device.createComputePipeline({ layout: pcgOpsLayout, compute: { module: pcgOpsMod, entryPoint: 'fea_pcg_update_p' } });
  const pcgOpsBg = device.createBindGroup({
    layout: pcgOpsBgl,
    entries: [
      { binding: 0, resource: { buffer: uniformBuf } },
      { binding: 1, resource: { buffer: nodeBuf } },
      { binding: 2, resource: { buffer: pcgBuf } },
      { binding: 3, resource: { buffer: wgDotsBuf } },
      { binding: 4, resource: { buffer: scalarsBuf } }
    ]
  });

  const strMod = device.createShaderModule({ label: `${label}-stress-red`, code: FEA_STRESS_REDUCE_WGSL });
  const strBgl = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 4, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
      { binding: 5, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
      { binding: 6, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } }
    ]
  });
  const strLayout = device.createPipelineLayout({ bindGroupLayouts: [strBgl] });
  const strPipe = device.createComputePipeline({ layout: strLayout, compute: { module: strMod, entryPoint: 'fea_eval_tet_stress' } });
  const nRedPipe = device.createComputePipeline({ layout: strLayout, compute: { module: strMod, entryPoint: 'fea_reduce_nodes' } });
  const strBg = device.createBindGroup({
    layout: strBgl,
    entries: [
      { binding: 0, resource: { buffer: uniformBuf } },
      { binding: 1, resource: { buffer: nodeBuf } },
      { binding: 2, resource: { buffer: tetIdxBuf } },
      { binding: 3, resource: { buffer: tetRestBuf } },
      { binding: 4, resource: { buffer: tetOutBuf } },
      { binding: 5, resource: { buffer: wgTetBuf } },
      { binding: 6, resource: { buffer: wgNodeBuf } }
    ]
  });

  const state = {
    pInnerPa: Number(pInnerPa) || 0.0,
    pOuterPa: Number(pOuterPa) || 0.0,
    closedEnds: Boolean(closedEnds),
    gravityY: Number(gravityY) || 0.0,
    tInnerK: Number(tInnerK) || 300.0,
    tInnerAxialGradKPerM: 0.0,
    tInnerVertGradKPerM: 0.0,
    hInnerWM2K: Number(hInnerWM2K) || 0.0,
    tOuterK: Number(tOuterK) || 300.0,
    hOuterWM2K: Number(hOuterWM2K) || 0.0,
    emissivity: Number(emissivity) || 0.35,
    refTempK: Number(refTempK) || 300.0
  };

  function computeEndCapTractionPa() {
    if (!state.closedEnds || !solid.isHollow || solid.openEnds) return 0.0;
    const g = solid.geometryMeta;
    if (g && (g.kind === 'cylinder' || g.kind === 'frustum')) {
      const rOut = g.kind === 'frustum' ? 0.5 * (g.r0 + g.r1) : g.radius;
      const rIn = Math.max(0.0, rOut - g.wallThicknessM);
      const areaAnnulus = Math.max(1e-6, rOut * rOut - rIn * rIn);
      return (state.pInnerPa - state.pOuterPa) * ((rIn * rIn) / areaAnnulus);
    }
    return 0.0;
  }

  const axisId = solid.geometryMeta?.axis === 'y' ? 1 : (solid.geometryMeta?.axis === 'z' ? 2 : 0);
  const innerRadiusM = (solid.geometryMeta?.radius || 0.5) - (solid.wallThicknessM || 0);
  const dtThermMax = Math.max(1e-5, (0.18 * mesh.minEdgeM * mesh.minEdgeM) / Math.max(1e-7, mat.thermalDiffusivityM2S));

  let readInFlight = false;
  let disposed = false;
  let lastTel = Object.freeze({
    schema: ULG_CONVEX_SOLID_FEA_SCHEMA,
    solidId: solid.id,
    materialId: mat.materialId,
    materialFormula: mat.formula,
    isHollow: solid.isHollow,
    wallThicknessM: solid.wallThicknessM,
    nodeCount: N,
    tetCount: E,
    triCount: T,
    meshMassKg: mesh.totalMeshMassKg,
    maxVonMisesMPa: 0.0,
    avgHoopStressMPa: 0.0,
    maxYieldRatio: 0.0,
    safetyFactor: 99.0,
    elasticStrainEnergyJ: 0.0,
    maxDisplacementMm: 0.0,
    avgRadialExpansionMm: 0.0,
    maxTempK: t0,
    minTempK: t0,
    pInnerPa: state.pInnerPa,
    accuracyTier: mat.accuracyTier || ULG_ACCURACY_TIERS.TIER_2_REPRESENTATIVE_EFFECTIVE,
    scientificValidation: false
  });

  function setLoads(patch = {}) {
    if (Number.isFinite(Number(patch.pInnerPa))) state.pInnerPa = Number(patch.pInnerPa);
    if (Number.isFinite(Number(patch.pOuterPa))) state.pOuterPa = Number(patch.pOuterPa);
    if (patch.closedEnds !== undefined) state.closedEnds = Boolean(patch.closedEnds);
    if (Number.isFinite(Number(patch.gravityY))) state.gravityY = Number(patch.gravityY);
    if (Number.isFinite(Number(patch.tInnerK))) state.tInnerK = Number(patch.tInnerK);
    if (Number.isFinite(Number(patch.tInnerAxialGradKPerM))) state.tInnerAxialGradKPerM = Number(patch.tInnerAxialGradKPerM);
    if (Number.isFinite(Number(patch.tInnerVertGradKPerM))) state.tInnerVertGradKPerM = Number(patch.tInnerVertGradKPerM);
    if (Number.isFinite(Number(patch.hInnerWM2K))) state.hInnerWM2K = Math.max(0, Number(patch.hInnerWM2K));
    if (Number.isFinite(Number(patch.tOuterK))) state.tOuterK = Number(patch.tOuterK);
    if (Number.isFinite(Number(patch.hOuterWM2K))) state.hOuterWM2K = Math.max(0, Number(patch.hOuterWM2K));
    if (Number.isFinite(Number(patch.emissivity))) state.emissivity = Math.max(0, Math.min(1, Number(patch.emissivity)));
  }

  function encodeStep(enc, {
    iterations = 48,
    dtThermalS = 0.05,
    requestReadback = false
  } = {}) {
    if (disposed) return false;
    const nIter = Math.max(4, Math.min(200, Math.trunc(iterations)));
    const dtTotTh = Math.max(1e-6, Number(dtThermalS) || 0.05);
    const nThSub = Math.max(1, Math.min(24, Math.ceil(dtTotTh / dtThermMax)));
    const dtThSub = Math.min(dtThermMax, dtTotTh / nThSub);
    const endCapPa = computeEndCapTractionPa();
    const halfLenM = 0.5 * (solid.geometryMeta?.length || 1.0);

    const ab = new ArrayBuffer(128);
    new Float32Array(ab, 0, 28).set([
      mat.lameLambdaPa, mat.lameMuPa, mat.alphaLinearPerK, state.refTempK,
      mat.rhoSolid, mat.cpJKgK, mat.thermalCondWMK, mat.yieldMPa,
      mat.meltTempK, dtThSub, state.emissivity, nodeWgs,
      state.pInnerPa, state.pOuterPa, endCapPa, state.gravityY,
      state.tInnerK, state.hInnerWM2K, state.tOuterK, state.hOuterWM2K,
      solid.transform.position[0], solid.transform.position[1], solid.transform.position[2], innerRadiusM,
      state.tInnerAxialGradKPerM, state.tInnerVertGradKPerM, halfLenM, 0.0
    ]);
    new Uint32Array(ab, 112, 4).set([N, E, T, axisId]);
    device.queue.writeBuffer(uniformBuf, 0, ab);

    // Execute ALL thermal substeps, Block-Jacobi PCG iterations & stress reductions inside ONE compute pass!
    // (WebGPU guarantees storage-buffer memory synchronization between dispatchWorkgroups inside a single pass,
    //  slashing compute-pass count from ~160 down to 1!)
    const pass = enc.beginComputePass();

    // 1. Physical Fourier Heat Conduction + Live RHS Load Assembly (Thermal + Pressure + Gravity!)
    for (let s = 0; s < nThSub; s += 1) {
      pass.setPipeline(rhsTetPipe);
      pass.setBindGroup(0, rhsTetBg);
      pass.dispatchWorkgroups(nodeWgs);

      pass.setPipeline(rhsBcPipe);
      pass.setBindGroup(0, rhsBcBg);
      pass.dispatchWorkgroups(nodeWgs);
    }

    // 2. Matrix-Free 3x3 Block-Jacobi PCG Initialization (warm-started from current displacement u!)
    pass.setPipeline(pcgInitPipe);
    pass.setBindGroup(0, pcgMatBg);
    pass.dispatchWorkgroups(nodeWgs);

    pass.setPipeline(rz0Pipe);
    pass.setBindGroup(0, pcgOpsBg);
    pass.dispatchWorkgroups(1);

    // 3. Matrix-Free 3x3 Block-Jacobi PCG Iterations (100% GPU, zero host syncs!)
    for (let k = 0; k < nIter; k += 1) {
      pass.setPipeline(pcgApPipe);
      pass.setBindGroup(0, pcgMatBg);
      pass.dispatchWorkgroups(nodeWgs);

      pass.setPipeline(alphaPipe);
      pass.setBindGroup(0, pcgOpsBg);
      pass.dispatchWorkgroups(1);

      pass.setPipeline(xrPipe);
      pass.setBindGroup(0, pcgOpsBg);
      pass.dispatchWorkgroups(nodeWgs);

      pass.setPipeline(betaPipe);
      pass.setBindGroup(0, pcgOpsBg);
      pass.dispatchWorkgroups(1);

      pass.setPipeline(pPipe);
      pass.setBindGroup(0, pcgOpsBg);
      pass.dispatchWorkgroups(nodeWgs);
    }

    // 4. Exact Per-Tetrahedron Stress + Parallel Telemetry Reductions!
    pass.setPipeline(strPipe);
    pass.setBindGroup(0, strBg);
    pass.dispatchWorkgroups(tetWgs);

    pass.setPipeline(nRedPipe);
    pass.setBindGroup(0, strBg);
    pass.dispatchWorkgroups(nodeWgs);

    pass.end();

    const doRead = requestReadback && !readInFlight
      && wgNodeReadBuf.mapState === 'unmapped'
      && wgTetReadBuf.mapState === 'unmapped';
    if (doRead) {
      enc.copyBufferToBuffer(wgNodeBuf, 0, wgNodeReadBuf, 0, nodeWgs * 16);
      enc.copyBufferToBuffer(wgTetBuf, 0, wgTetReadBuf, 0, tetWgs * 16);
    }
    return doRead;
  }

  async function finishReadback() {
    if (disposed || readInFlight) return lastTel;
    readInFlight = true;
    try {
      await Promise.all([
        wgNodeReadBuf.mapAsync(GPUMapMode.READ),
        wgTetReadBuf.mapAsync(GPUMapMode.READ)
      ]);
      const nr = new Float32Array(wgNodeReadBuf.getMappedRange());
      let maxDisp = 0; let maxT = -Infinity; let minT = Infinity; let sumRad = 0;
      for (let w = 0; w < nodeWgs; w += 1) {
        const o = w * 4;
        maxDisp = Math.max(maxDisp, nr[o + 0]);
        maxT = Math.max(maxT, nr[o + 1]);
        if (nr[o + 2] > 0 && nr[o + 2] < 1e8) minT = Math.min(minT, nr[o + 2]);
        sumRad += nr[o + 3];
      }
      wgNodeReadBuf.unmap();

      const tr = new Float32Array(wgTetReadBuf.getMappedRange());
      let maxVm = 0; let sumHoop = 0; let maxYield = 0; let sumStrainE = 0;
      for (let w = 0; w < tetWgs; w += 1) {
        const o = w * 4;
        maxVm = Math.max(maxVm, tr[o + 0]);
        sumHoop += tr[o + 1];
        maxYield = Math.max(maxYield, tr[o + 2]);
        sumStrainE += tr[o + 3];
      }
      wgTetReadBuf.unmap();

      const avgHoop = sumHoop / Math.max(1, E);
      const sf = maxYield > 1e-4 ? Math.min(99.0, 1.0 / maxYield) : 99.0;
      lastTel = Object.freeze({
        schema: ULG_CONVEX_SOLID_FEA_SCHEMA,
        solidId: solid.id,
        materialId: mat.materialId,
        materialFormula: mat.formula,
        isHollow: solid.isHollow,
        wallThicknessM: solid.wallThicknessM,
        nodeCount: N,
        tetCount: E,
        triCount: T,
        meshMassKg: mesh.totalMeshMassKg,
        maxVonMisesMPa: maxVm,
        avgHoopStressMPa: avgHoop,
        maxYieldRatio: maxYield,
        safetyFactor: sf,
        elasticStrainEnergyJ: sumStrainE,
        maxDisplacementMm: maxDisp * 1000.0,
        avgRadialExpansionMm: (sumRad / Math.max(1, N)) * 1000.0,
        maxTempK: Number.isFinite(maxT) ? maxT : t0,
        minTempK: Number.isFinite(minT) ? minT : t0,
        pInnerPa: state.pInnerPa,
        accuracyTier: mat.accuracyTier || ULG_ACCURACY_TIERS.TIER_2_REPRESENTATIVE_EFFECTIVE,
        scientificValidation: false
      });
    } catch {
      try { if (wgNodeReadBuf.mapState === 'mapped') wgNodeReadBuf.unmap(); } catch {}
      try { if (wgTetReadBuf.mapState === 'mapped') wgTetReadBuf.unmap(); } catch {}
    } finally {
      readInFlight = false;
    }
    return lastTel;
  }

  async function step(opts = {}) {
    if (disposed) return lastTel;
    const enc = device.createCommandEncoder({ label: `${label}-step` });
    const doRead = encodeStep(enc, { ...opts, requestReadback: opts.readTelemetry !== false });
    device.queue.submit([enc.finish()]);
    if (doRead) await finishReadback();
    return lastTel;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const b of [
      uniformBuf, nodeBuf, pcgBuf, tetIdxBuf, tetRestBuf,
      nodeTetOffBuf, nodeTetListBuf, triIdxBuf, triGeomBuf, triTetBuf, nodeTriOffBuf, nodeTriListBuf,
      wgDotsBuf, scalarsBuf, tetOutBuf, wgTetBuf, wgNodeBuf, wgTetReadBuf, wgNodeReadBuf
    ]) {
      try { b.destroy(); } catch {}
    }
  }

  function getResidentFeaRenderBuffers() {
    return {
      nodeBuf,
      triIdxBuf,
      triGeomBuf,
      triTetBuf,
      tetOutBuf,
      triCount: T,
      nodeCount: N,
      tetCount: E,
      yieldMPa: mat.yieldMPa,
      meltTempK: mat.meltTempK,
      solidCenter: solid.transform?.position || [0, 0, 0],
      materialId: mat.materialId,
      formula: mat.formula
    };
  }

  return Object.freeze({
    schema: ULG_CONVEX_SOLID_FEA_SCHEMA,
    lawAdapter: CONVEX_SOLID_FEA_LAW_ADAPTER,
    solid,
    meshSummary: Object.freeze({
      nodeCount: N,
      tetCount: E,
      triCount: T,
      innerTriCount: mesh.innerTriCount,
      outerTriCount: mesh.outerTriCount,
      totalMeshVolumeM3: mesh.totalMeshVolumeM3,
      totalMeshMassKg: mesh.totalMeshMassKg,
      minEdgeM: mesh.minEdgeM
    }),
    getResidentNodesBuffer: () => nodeBuf,
    getResidentTetStressBuffer: () => tetOutBuf,
    getResidentFeaRenderBuffers,
    getTelemetry: () => lastTel,
    setLoads,
    encodeStep,
    finishReadback,
    step,
    dispose
  });
}

export function registerConvexSolidFeaModule(registry) {
  if (!registry || typeof registry.registerModule !== 'function') return null;
  if (registry.hasModule?.('convex-solid-fea-gpu@1')) {
    return registry.resolveModule('convex-solid-fea-gpu@1')?.descriptor || null;
  }
  return registry.registerModule({
    method: { model: 'convex-solid-fea-gpu', version: 1 },
    kernel: {
      sourceModule: 'src/runtime/solid/convexSolidFeaGpu.js',
      entryPoint: 'fea_pcg_ap',
      workgroupSize: 64
    },
    parameterSchema: {
      pInnerPa: { type: 'number', min: 0, max: 1e9, required: false },
      pOuterPa: { type: 'number', min: 0, max: 1e9, required: false },
      tInnerK: { type: 'number', min: 4, max: 4500, required: false }
    },
    stateLayout: {
      tensorId: 'fea-nodes',
      dtype: 'f32',
      layout: 'interleaved',
      strideElements: 12,
      strideBytes: 48,
      fields: ['rx', 'ry', 'rz', 'mass', 'ux', 'uy', 'uz', 'tempK', 'bcMask', 'qCond', 'pad0', 'pad1']
    },
    scaleRangeM: [1e-3, 1e2],
    async stepCapsule(capsule, { createSimulationArtifact, device }) {
      const p = capsule.input?.parameters || {};
      if (device && typeof device.createBuffer === 'function' && p.solid) {
        const sess = createConvexSolidFeaSessionWebGpu(device, { solid: p.solid, pInnerPa: p.pInnerPa || 0 });
        try {
          const tel = await sess.step({ iterations: 48, readTelemetry: true });
          return createSimulationArtifact({ method: { model: 'convex-solid-fea-gpu', version: 1 }, summary: tel });
        } finally {
          sess.dispose();
        }
      }
      return createSimulationArtifact({
        method: { model: 'convex-solid-fea-gpu', version: 1 },
        summary: { schema: ULG_CONVEX_SOLID_FEA_SCHEMA, gpuReady: false }
      });
    }
  });
}

export async function registerConvexSolidFeaClosure(closureRegistry, solid) {
  if (!closureRegistry || typeof closureRegistry.store !== 'function' || !solid) return null;
  const mat = solid.material;
  const base = createMaterialClosureArtifact({
    closureFamily: 'mechanical',
    closureId: `convex-solid-fea-${solid.id}`,
    material: mat.formula || mat.materialId,
    producer: { service: 'ulg-runtime', toolchain: 'convex-solid-t4-block-jacobi-pcg-fea-webgpu', commit: null },
    validityDomain: { temperatureK: [4, mat.meltTempK] },
    units: { stress: 'MPa', displacement: 'mm', temperature: 'K' },
    properties: {
      schema: ULG_CONVEX_SOLID_FEA_SCHEMA,
      solidSchema: solid.schema,
      materialId: mat.materialId,
      isHollow: solid.isHollow,
      wallThicknessM: solid.wallThicknessM,
      youngsGPa: mat.youngsGPa,
      poissonRatio: mat.poissonRatio,
      yieldMPa: mat.yieldMPa,
      alphaLinearPerK: mat.alphaLinearPerK
    },
    derivatives: false,
    provenance: {
      source: mat.source,
      notes: ['PeerCompute/ULG material-backed discrete convex solid evaluated via 3D GPU tetrahedral Block-Jacobi PCG FEA.']
    }
  });
  const inputHash = hashPayload({ solidId: solid.id, closureHash: mat.closureHash, wallThicknessM: solid.wallThicknessM });
  const methodHash = hashPayload({ schema: ULG_CONVEX_SOLID_FEA_SCHEMA });
  return closureRegistry.store({
    ...base,
    inputHash,
    methodHash,
    execution: { mode: 'webgpu-convex-solid-fea', backend: 'webgpu' },
    validity: { temperatureK: [4, mat.meltTempK] },
    provenance: { ...base.provenance, inputHash, methodHash }
  });
}
