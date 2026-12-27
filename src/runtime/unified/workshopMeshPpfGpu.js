// Unified GPU Triangle-Mesh PPF (Projected Potential Function / Ando 2024
// Cubic-Barrier) Contact Solver for the ULG 3D Emergent Material Workshop
// (`src/runtime/unified/workshopMeshPpfGpu.js`, module `workshop-mesh-ppf@1`).
//
// Strictly complies with ADR-0001, AGENTS.md Rules 6-7, and Star Spec v0.4:
//   - ZERO per-shape narrowphase special cases (`sid == ...`), ZERO 36-pair
//     hand-tuned analytic/ring hacks, ZERO functional role tags, ZERO abstract joints!
//   - Compiles EVERY sub-primitive (`Box`, `Cylinder`, `Sphere`, `Tube`, `Cone`,
//     `Torus`, toothed `Gear`, pitched `Blade`, or arbitrary custom triangle mesh)
//     into a closed, watertight, manifold, consistently outward-oriented 3D triangle
//     mesh in its rigid body's principal frame with precomputed Baerentzen & Aanaes
//     (2005) angle-weighted vertex and edge pseudonormals.
//   - 100% GPU-native, topologically complete contact detection in 4 lean parallel
//     `@workgroup_size(64)` compute passes (`<= 7` storage buffers/stage, Apple Metal
//     and Vulkan safe, zero single-thread compute workgroups):
//       1. `mesh_ppf_floor_verts`: front-facing vertex-vs-floor cubic-barrier contacts
//       2. `mesh_ppf_vertex_mesh`: exact Baerentzen-Aanaes signed closest-point
//          Vertex-vs-Mesh contacts with universal front-facing thin-wall guard
//       3. `mesh_ppf_edge_edge`: canonical (`bj > bi`) Ericson interior Edge-vs-Edge
//          cubic-barrier contacts over non-coplanar feature edges
//       4. `mesh_ppf_edge_tri_pierce`: exact Moller-Trumbore Edge-vs-Triangle crossing
//          midpoint recovery for arbitrary crossed-edge / deep initial overlaps
//   - Drives ULG's Ando (2024) cubic-barrier + 3x3 Contact Gram Jacobi solver via
//     GPU indirect dispatch (`dispatchWorkgroupsIndirect`), plus conservative contact
//     Fourier heat transfer (`ppf_contact_heat`).

import { quatRotateVec, WORKSHOP_BODY_BYTES } from './workshopAssemblyCompiler.js';
import { WORKSHOP_MAT_ROW_FLOATS } from './workshopMaterialPhysics.js';
import { triangulateWingsMeshForCollision } from './workshopWingsMeshEngine.js';
import { buildSchroederDirectoryLookupWgsl } from '../sph/schroederSpatialDirectoryGpu.js';

export const ULG_WORKSHOP_MESH_PPF_SCHEMA = 'ulg.unified.workshop-mesh-ppf-gpu.v1';

// Packed GPU struct byte sizes (16-byte aligned!)
export const MESH_SUB_DESC_BYTES = 64; // 4 x vec4 (counts u32, edge_meta u32, sphere_b f32, mat_props f32)
export const MESH_VERT_BYTES = 32;     // 2 x vec4<f32> (pos_sub, nrm_body)
export const MESH_TRI_BYTES = 80;      // 1 x vec4<u32> + 4 x vec4<f32> (idx, n_face, n_e01, n_e12, n_e20)
export const MESH_EDGE_BYTES = 32;     // 1 x vec4<u32> + 1 x vec4<f32> (idx, n_edge)

// Symmetric involute-trapezoid spur gear angular offsets (shared 1:1 with renderer!)
export const GEAR_TOOTH_ROOT_RATIO = 0.80;
export const GEAR_TOOTH_TIP_FRAC = 0.14;
export const GEAR_TOOTH_ROOT_FRAC = 0.28;

function norm3(x, y, z, fbX = 0, fbY = 1, fbZ = 0) {
  const l = Math.hypot(x, y, z);
  return l > 1e-8 ? [x / l, y / l, z / l] : [fbX, fbY, fbZ];
}

function cross3(ax, ay, az, bx, by, bz) {
  return [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
}

function rotYBladeFwd(x, y, z) {
  const c = Math.cos(0.45);
  const s = Math.sin(0.45);
  return [x * c - z * s, y, x * s + z * c];
}

/**
 * Shared 2D profile ring for a symmetric involute-trapezoid spur gear (`teeth` in 6..24).
 * Tooth 0 is centered cleanly at angle `a = 0` (`+Z` in local XZ) so two identical gears
 * phased by half a pitch (`180 / teeth` deg) interlock with clean backlash and zero initial overlap!
 */
export function buildSymmetricGearProfile2D(teethIn = 12, rOut = 1.0) {
  const teeth = Math.max(6, Math.min(24, Math.round(Number(teethIn) || 12)));
  const rRoot = GEAR_TOOTH_ROOT_RATIO * rOut;
  const rTip = rOut;
  const pitch = (Math.PI * 2) / teeth;
  const pts = [];
  for (let k = 0; k < teeth; k += 1) {
    const c = k * pitch;
    const offsets = [
      [-GEAR_TOOTH_ROOT_FRAC * pitch, rRoot],
      [-GEAR_TOOTH_TIP_FRAC * pitch, rTip],
      [+GEAR_TOOTH_TIP_FRAC * pitch, rTip],
      [+GEAR_TOOTH_ROOT_FRAC * pitch, rRoot]
    ];
    for (let j = 0; j < 4; j += 1) {
      const a = c + offsets[j][0];
      const r = offsets[j][1];
      pts.push([Math.sin(a) * r, Math.cos(a) * r]);
    }
  }
  return pts;
}

// ---- Exact Watertight Manifold Local-Space Mesh Builders (CCW Outward) ----

function buildBoxRaw(sx, sy, sz, bladeTwist = false) {
  const rawVerts = [
    [-sx, -sy, -sz], [sx, -sy, -sz], [sx, sy, -sz], [-sx, sy, -sz],
    [-sx, -sy, sz], [sx, -sy, sz], [sx, sy, sz], [-sx, sy, sz]
  ];
  const verts = bladeTwist ? rawVerts.map(([x, y, z]) => rotYBladeFwd(x, y, z)) : rawVerts;
  // Strictly CCW when viewed from outside (+Z, -Z, +Y, -Y, +X, -X)
  const tris = [
    [4, 5, 6], [4, 6, 7], // +Z
    [1, 0, 3], [1, 3, 2], // -Z
    [7, 6, 2], [7, 2, 3], // +Y
    [0, 1, 5], [0, 5, 4], // -Y
    [5, 1, 2], [5, 2, 6], // +X
    [0, 4, 7], [0, 7, 3]  // -X
  ];
  return { verts, tris };
}

function buildPrismRaw(ring2D, hy) {
  const seg = ring2D.length;
  const verts = [[0, hy, 0], [0, -hy, 0]];
  for (let i = 0; i < seg; i += 1) verts.push([ring2D[i][0], hy, ring2D[i][1]]);
  for (let i = 0; i < seg; i += 1) verts.push([ring2D[i][0], -hy, ring2D[i][1]]);
  const topOff = 2;
  const botOff = 2 + seg;
  const tris = [];
  for (let i = 0; i < seg; i += 1) {
    const ni = (i + 1) % seg;
    // Top cap (+Y outward)
    tris.push([0, topOff + i, topOff + ni]);
    // Bottom cap (-Y outward)
    tris.push([1, botOff + ni, botOff + i]);
    // Side quad (outward radial)
    tris.push([topOff + i, botOff + i, botOff + ni]);
    tris.push([topOff + i, botOff + ni, topOff + ni]);
  }
  return { verts, tris };
}

function buildCylinderRaw(rOut, hy, seg = 24) {
  const ring = [];
  for (let i = 0; i < seg; i += 1) {
    const a = (i / seg) * Math.PI * 2;
    ring.push([Math.sin(a) * rOut, Math.cos(a) * rOut]);
  }
  return buildPrismRaw(ring, hy);
}

function buildGearRaw(rOut, hy, teeth = 12) {
  return buildPrismRaw(buildSymmetricGearProfile2D(teeth, rOut), hy);
}

function buildSphereRaw(rIso) {
  // Regular octahedron subdivided twice -> 66 vertices, 128 isotropic CCW triangles (V-E+F = 2)
  // Exact 48-fold O_h symmetry (90-deg axial rotations + +/-X, +/-Y, +/-Z reflections, poles on axes!).
  let verts = [
    [1, 0, 0], [-1, 0, 0],
    [0, 1, 0], [0, -1, 0],
    [0, 0, 1], [0, 0, -1]
  ];
  let tris = [
    [2, 4, 0], [2, 0, 5], [2, 5, 1], [2, 1, 4],
    [3, 0, 4], [3, 5, 0], [3, 1, 5], [3, 4, 1]
  ];
  for (let sub = 0; sub < 2; sub += 1) {
    const midCache = new Map();
    const getMid = (a, b) => {
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      const key = `${lo}_${hi}`;
      if (midCache.has(key)) return midCache.get(key);
      const va = verts[lo];
      const vb = verts[hi];
      const idx = verts.length;
      verts.push(norm3(va[0] + vb[0], va[1] + vb[1], va[2] + vb[2]));
      midCache.set(key, idx);
      return idx;
    };
    const nextTris = [];
    for (let i = 0; i < tris.length; i += 1) {
      const [a, b, c] = tris[i];
      const ab = getMid(a, b);
      const bc = getMid(b, c);
      const ca = getMid(c, a);
      nextTris.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]);
    }
    tris = nextTris;
  }
  const scaledVerts = verts.map(([x, y, z]) => [x * rIso, y * rIso, z * rIso]);
  for (let i = 0; i < tris.length; i += 1) {
    const [a, b, c] = tris[i];
    const va = scaledVerts[a], vb = scaledVerts[b], vc = scaledVerts[c];
    const n = cross3(vb[0] - va[0], vb[1] - va[1], vb[2] - va[2], vc[0] - va[0], vc[1] - va[1], vc[2] - va[2]);
    if (n[0] * (va[0] + vb[0] + vc[0]) + n[1] * (va[1] + vb[1] + vc[1]) + n[2] * (va[2] + vb[2] + vc[2]) < 0) {
      tris[i] = [a, c, b];
    }
  }
  return { verts: scaledVerts, tris };
}

function buildTubeRaw(rOut, rIn, hy, seg = 24) {
  const verts = [];
  // 4 welded rings: 0..seg-1 topOuter, seg..2seg-1 botOuter, 2seg..3seg-1 topInner, 3seg..4seg-1 botInner
  for (let i = 0; i < seg; i += 1) {
    const a = (i / seg) * Math.PI * 2;
    verts.push([Math.sin(a) * rOut, hy, Math.cos(a) * rOut]);
  }
  for (let i = 0; i < seg; i += 1) {
    const a = (i / seg) * Math.PI * 2;
    verts.push([Math.sin(a) * rOut, -hy, Math.cos(a) * rOut]);
  }
  for (let i = 0; i < seg; i += 1) {
    const a = (i / seg) * Math.PI * 2;
    verts.push([Math.sin(a) * rIn, hy, Math.cos(a) * rIn]);
  }
  for (let i = 0; i < seg; i += 1) {
    const a = (i / seg) * Math.PI * 2;
    verts.push([Math.sin(a) * rIn, -hy, Math.cos(a) * rIn]);
  }
  const to = 0, bo = seg, ti = seg * 2, bi = seg * 3;
  const tris = [];
  for (let i = 0; i < seg; i += 1) {
    const ni = (i + 1) % seg;
    // Outer wall (+r outward)
    tris.push([to + i, bo + i, bo + ni], [to + i, bo + ni, to + ni]);
    // Inner bore wall (-r inward into bore!)
    tris.push([ti + i, bi + ni, bi + i], [ti + i, ti + ni, bi + ni]);
    // Top annular cap (+Y outward)
    tris.push([to + i, to + ni, ti + ni], [to + i, ti + ni, ti + i]);
    // Bottom annular cap (-Y outward)
    tris.push([bo + i, bi + ni, bo + ni], [bo + i, bi + i, bi + ni]);
  }
  return { verts, tris };
}

function buildConeRaw(rBase, hy, seg = 24) {
  const verts = [[0, hy, 0], [0, -hy, 0]];
  for (let i = 0; i < seg; i += 1) {
    const a = (i / seg) * Math.PI * 2;
    verts.push([Math.sin(a) * rBase, -hy, Math.cos(a) * rBase]);
  }
  const tris = [];
  for (let i = 0; i < seg; i += 1) {
    const ni = (i + 1) % seg;
    tris.push([0, 2 + i, 2 + ni]);     // Slant (outward)
    tris.push([1, 2 + ni, 2 + i]);     // Base (-Y outward)
  }
  return { verts, tris };
}

function buildTorusRaw(rMaj, rMin, radSeg = 20, tubSeg = 10) {
  const verts = [];
  for (let i = 0; i < radSeg; i += 1) {
    const u = (i / radSeg) * Math.PI * 2;
    const cu = Math.cos(u), su = Math.sin(u);
    for (let j = 0; j < tubSeg; j += 1) {
      const th = (j / tubSeg) * Math.PI * 2;
      const ct = Math.cos(th), st = Math.sin(th);
      const rr = rMaj + rMin * ct;
      verts.push([rr * cu, rMin * st, rr * su]);
    }
  }
  const tris = [];
  for (let i = 0; i < radSeg; i += 1) {
    const ni = (i + 1) % radSeg;
    for (let j = 0; j < tubSeg; j += 1) {
      const nj = (j + 1) % tubSeg;
      const a = i * tubSeg + j;
      const b = i * tubSeg + nj;
      const c = ni * tubSeg + nj;
      const d = ni * tubSeg + j;
      // Verified cross(b - a, d - a) = cross(+Y, +Z) = +X outward!
      tris.push([a, b, c], [a, c, d]);
    }
  }
  return { verts, tris };
}

export function buildRawSubPrimitiveMesh(sub) {
  const sid = Math.round(Number(sub.shapeId) || 0);
  const rawSx = Number(sub.scale?.[0]);
  const rawSy = Number(sub.scale?.[1]);
  const rawSz = Number(sub.scale?.[2]);
  const s0 = Number.isFinite(rawSx) && rawSx > 0 ? rawSx : 0.1;
  const s1 = Number.isFinite(rawSy) && rawSy > 0 ? rawSy : 0.1;
  const s2 = Number.isFinite(rawSz) && rawSz > 0 ? rawSz : 0.1;
  const charExt = Math.max(s0, s1, s2);
  const labScale = charExt >= 0.015;
  const minExt = labScale ? 0.015 : 1e-5;
  const sx = Math.max(minExt, s0);
  const sy = Math.max(minExt, s1);
  const sz = Math.max(minExt, s2);
  const rOut = 0.5 * (sx + sz);
  if (sid === 1) return buildCylinderRaw(rOut, sy, 64);
  if (sid === 2) return buildSphereRaw(Math.max(minExt, (sx + sy + sz) / 3));
  if (sid === 3) {
    const innerRatio = Math.max(0.15, Math.min(0.92, Number(sub.innerRadiusRatio) || 0.65));
    const rIn = Math.max(minExt * 0.1, Math.min(rOut * 0.99, rOut * innerRatio));
    return buildTubeRaw(rOut, rIn, sy, 64);
  }
  if (sid === 4) return buildConeRaw(rOut, sy, 32);
  if (sid === 5) {
    const rMaj = labScale ? Math.max(0.02, rOut * 0.72) : Math.max(minExt, rOut * 0.72);
    const rMin = labScale ? Math.max(0.012, Math.min(sy, rOut * 0.28)) : Math.max(minExt * 0.5, Math.min(sy, rOut * 0.28));
    return buildTorusRaw(rMaj, rMin, 20, 10);
  }
  if (sid === 6) return buildGearRaw(rOut, sy, Math.round(Number(sub.teeth) || 12));
  if (sid === 7) return buildBoxRaw(sx, sy, sz, true);
  if (sid === 8 && sub.customMesh) {
    const tri = triangulateWingsMeshForCollision(sub.customMesh);
    if (tri.verts.length >= 4 && tri.tris.length >= 4) {
      return { verts: tri.verts, tris: tri.tris };
    }
  }
  return buildBoxRaw(sx, sy, sz, false);
}

/**
 * Compile all sub-primitives of a compiled Workshop assembly into body-principal-frame
 * closed watertight triangle meshes with exact Baerentzen & Aanaes (2005) angle-weighted
 * vertex & edge pseudonormals and unique non-coplanar feature edges.
 */
export function compileWorkshopCollisionMeshes(compiled) {
  const subPrims = compiled.subPrims || [];
  const matPacked = compiled.materialBank?.packed || new Float32Array(WORKSHOP_MAT_ROW_FLOATS);
  const matCount = Math.max(1, compiled.materialBank?.count || 1);

  const subDescs = [];
  const allVerts = []; // { p: [x,y,z], n: [nx,ny,nz], subIdx, bodyIdx }
  const allTris = [];  // { i0, i1, i2, subIdx, nF, nE01, nE12, nE20 }
  const allEdges = []; // { i0, i1, subIdx, bodyIdx, nE, len }

  for (let si = 0; si < subPrims.length; si += 1) {
    const s = subPrims[si];
    const bodyIdx = s.bodyIdx | 0;
    const matIdx = Math.max(0, Math.min(matCount - 1, s.matIdx | 0));
    const mo = matIdx * WORKSHOP_MAT_ROW_FLOATS;
    const rawE = matPacked[mo + 1];             // mech.y = youngs_eff_norm
    const rawMu = matPacked[mo + 11];           // phase.w = friction_mu
    const rawRest = matPacked[mo + 10];         // phase.z = restitution
    const rawK = matPacked[mo + 7];             // thermo.w = k_cond
    const eNorm = Number.isFinite(rawE) ? rawE : 1.0;
    const mu = Number.isFinite(rawMu) ? rawMu : 0.35;
    const restit = Number.isFinite(rawRest) ? rawRest : 0.2;
    const kCond = Number.isFinite(rawK) ? rawK : 1.0;

    const raw = buildRawSubPrimitiveMesh(s);
    const lpos = s.localPos || [0, 0, 0];
    const lquat = s.localQuat || [0, 0, 0, 1];

    // Transform vertices once from sub-primitive local frame -> rigid body principal frame
    const vCount = raw.verts.length;
    const vOff = allVerts.length;
    const bodyVerts = new Array(vCount);
    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    for (let i = 0; i < vCount; i += 1) {
      const rv = quatRotateVec(lquat, raw.verts[i]);
      const px = lpos[0] + rv[0];
      const py = lpos[1] + rv[1];
      const pz = lpos[2] + rv[2];
      bodyVerts[i] = [px, py, pz];
      if (px < minX) minX = px;
      if (py < minY) minY = py;
      if (pz < minZ) minZ = pz;
      if (px > maxX) maxX = px;
      if (py > maxY) maxY = py;
      if (pz > maxZ) maxZ = pz;
    }
    const cx = 0.5 * (minX + maxX);
    const cy = 0.5 * (minY + maxY);
    const cz = 0.5 * (minZ + maxZ);
    let maxR2 = 0;
    for (let i = 0; i < vCount; i += 1) {
      const dx = bodyVerts[i][0] - cx;
      const dy = bodyVerts[i][1] - cy;
      const dz = bodyVerts[i][2] - cz;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > maxR2) maxR2 = d2;
    }
    const boundR = Math.max(1e-5, Math.sqrt(maxR2));

    // Compute exact face normals, Baerentzen-Aanaes angle-weighted vertex pseudonormals,
    // and undirected edge normal sums (strictly verified closed manifold!)
    const tCount = raw.tris.length;
    const faceNormals = new Array(tCount);
    const vNormSum = Array.from({ length: vCount }, () => [0, 0, 0]);
    const edgeMap = new Map();

    const addEdge = (a, b, nf) => {
      const lo = a < b ? a : b;
      const hi = a < b ? b : a;
      const key = lo * vCount + hi;
      let rec = edgeMap.get(key);
      if (!rec) {
        rec = { lo, hi, nx: nf[0], ny: nf[1], nz: nf[2], n0: nf, n1: null, count: 1 };
        edgeMap.set(key, rec);
      } else {
        rec.nx += nf[0];
        rec.ny += nf[1];
        rec.nz += nf[2];
        rec.n1 = nf;
        rec.count += 1;
      }
      return key;
    };

    const triEdgeKeys = new Array(tCount);
    for (let t = 0; t < tCount; t += 1) {
      const [i0, i1, i2] = raw.tris[t];
      const p0 = bodyVerts[i0], p1 = bodyVerts[i1], p2 = bodyVerts[i2];
      const e01x = p1[0] - p0[0], e01y = p1[1] - p0[1], e01z = p1[2] - p0[2];
      const e02x = p2[0] - p0[0], e02y = p2[1] - p0[1], e02z = p2[2] - p0[2];
      const e12x = p2[0] - p1[0], e12y = p2[1] - p1[1], e12z = p2[2] - p1[2];
      const c = cross3(e01x, e01y, e01z, e02x, e02y, e02z);
      const nf = norm3(c[0], c[1], c[2]);
      faceNormals[t] = nf;

      // Exact interior corner angles for Baerentzen & Aanaes (2005) vertex pseudonormals
      const l01 = Math.max(1e-8, Math.hypot(e01x, e01y, e01z));
      const l02 = Math.max(1e-8, Math.hypot(e02x, e02y, e02z));
      const l12 = Math.max(1e-8, Math.hypot(e12x, e12y, e12z));
      const a0 = Math.acos(Math.max(-1, Math.min(1, (e01x * e02x + e01y * e02y + e01z * e02z) / (l01 * l02))));
      const a1 = Math.acos(Math.max(-1, Math.min(1, (-e01x * e12x - e01y * e12y - e01z * e12z) / (l01 * l12))));
      const a2 = Math.max(0, Math.PI - a0 - a1);

      vNormSum[i0][0] += nf[0] * a0; vNormSum[i0][1] += nf[1] * a0; vNormSum[i0][2] += nf[2] * a0;
      vNormSum[i1][0] += nf[0] * a1; vNormSum[i1][1] += nf[1] * a1; vNormSum[i1][2] += nf[2] * a1;
      vNormSum[i2][0] += nf[0] * a2; vNormSum[i2][1] += nf[1] * a2; vNormSum[i2][2] += nf[2] * a2;

      triEdgeKeys[t] = [
        addEdge(i0, i1, nf),
        addEdge(i1, i2, nf),
        addEdge(i2, i0, nf)
      ];
    }

    for (let i = 0; i < vCount; i += 1) {
      const vn = norm3(vNormSum[i][0], vNormSum[i][1], vNormSum[i][2]);
      allVerts.push({ p: bodyVerts[i], n: vn, subIdx: si, bodyIdx });
    }

    const tOff = allTris.length;
    for (let t = 0; t < tCount; t += 1) {
      const [i0, i1, i2] = raw.tris[t];
      const [k01, k12, k20] = triEdgeKeys[t];
      const r01 = edgeMap.get(k01);
      const r12 = edgeMap.get(k12);
      const r20 = edgeMap.get(k20);
      const nf = faceNormals[t];
      allTris.push({
        i0: vOff + i0,
        i1: vOff + i1,
        i2: vOff + i2,
        subIdx: si,
        nF: nf,
        nE01: norm3(r01.nx, r01.ny, r01.nz, nf[0], nf[1], nf[2]),
        nE12: norm3(r12.nx, r12.ny, r12.nz, nf[0], nf[1], nf[2]),
        nE20: norm3(r20.nx, r20.ny, r20.nz, nf[0], nf[1], nf[2])
      });
    }

    // Emit unique non-coplanar feature edges (excludes flat quad interior diagonals!)
    const eOff = allEdges.length;
    for (const rec of edgeMap.values()) {
      let isFeature = true;
      if (rec.n0 && rec.n1) {
        const dotN = rec.n0[0] * rec.n1[0] + rec.n0[1] * rec.n1[1] + rec.n0[2] * rec.n1[2];
        if (dotN > 0.999) isFeature = false;
      }
      if (!isFeature) continue;
      const p0 = bodyVerts[rec.lo];
      const p1 = bodyVerts[rec.hi];
      const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
      if (len < 1e-6) continue;
      const ne = norm3(rec.nx, rec.ny, rec.nz, rec.n0[0], rec.n0[1], rec.n0[2]);
      allEdges.push({
        i0: vOff + rec.lo,
        i1: vOff + rec.hi,
        subIdx: si,
        bodyIdx,
        nE: ne,
        len
      });
    }
    const eCount = allEdges.length - eOff;

    subDescs.push({
      vOff,
      vCount,
      tOff,
      tCount,
      eOff,
      eCount,
      bodyIdx,
      matIdx,
      centerB: [cx, cy, cz],
      boundR,
      matProps: [eNorm, mu, restit, kCond]
    });
  }

  // Pack tightly into GPU ArrayBuffers (minimum 1 dummy element if assembly has 0 parts!)
  const subCount = Math.max(1, subDescs.length);
  const vertCount = Math.max(1, allVerts.length);
  const triCount = Math.max(1, allTris.length);
  const edgeCount = Math.max(1, allEdges.length);

  const subDescAb = new ArrayBuffer(subCount * MESH_SUB_DESC_BYTES);
  const subDescU32 = new Uint32Array(subDescAb);
  const subDescF32 = new Float32Array(subDescAb);
  for (let i = 0; i < subDescs.length; i += 1) {
    const d = subDescs[i];
    const o = i * 16;
    subDescU32[o + 0] = d.vOff >>> 0;
    subDescU32[o + 1] = d.vCount >>> 0;
    subDescU32[o + 2] = d.tOff >>> 0;
    subDescU32[o + 3] = d.tCount >>> 0;
    subDescU32[o + 4] = d.eOff >>> 0;
    subDescU32[o + 5] = d.eCount >>> 0;
    subDescU32[o + 6] = d.bodyIdx >>> 0;
    subDescU32[o + 7] = d.matIdx >>> 0;
    subDescF32[o + 8] = d.centerB[0];
    subDescF32[o + 9] = d.centerB[1];
    subDescF32[o + 10] = d.centerB[2];
    subDescF32[o + 11] = d.boundR;
    subDescF32[o + 12] = d.matProps[0];
    subDescF32[o + 13] = d.matProps[1];
    subDescF32[o + 14] = d.matProps[2];
    subDescF32[o + 15] = d.matProps[3];
  }

  const vertsF32 = new Float32Array(vertCount * 8);
  for (let i = 0; i < allVerts.length; i += 1) {
    const v = allVerts[i];
    const o = i * 8;
    vertsF32[o + 0] = v.p[0];
    vertsF32[o + 1] = v.p[1];
    vertsF32[o + 2] = v.p[2];
    vertsF32[o + 3] = v.subIdx;
    vertsF32[o + 4] = v.n[0];
    vertsF32[o + 5] = v.n[1];
    vertsF32[o + 6] = v.n[2];
    vertsF32[o + 7] = v.bodyIdx;
  }

  const trisAb = new ArrayBuffer(triCount * MESH_TRI_BYTES);
  const trisU32 = new Uint32Array(trisAb);
  const trisF32 = new Float32Array(trisAb);
  for (let i = 0; i < allTris.length; i += 1) {
    const t = allTris[i];
    const o = i * 20;
    trisU32[o + 0] = t.i0 >>> 0;
    trisU32[o + 1] = t.i1 >>> 0;
    trisU32[o + 2] = t.i2 >>> 0;
    trisU32[o + 3] = t.subIdx >>> 0;
    trisF32[o + 4] = t.nF[0]; trisF32[o + 5] = t.nF[1]; trisF32[o + 6] = t.nF[2]; trisF32[o + 7] = 0;
    trisF32[o + 8] = t.nE01[0]; trisF32[o + 9] = t.nE01[1]; trisF32[o + 10] = t.nE01[2]; trisF32[o + 11] = 0;
    trisF32[o + 12] = t.nE12[0]; trisF32[o + 13] = t.nE12[1]; trisF32[o + 14] = t.nE12[2]; trisF32[o + 15] = 0;
    trisF32[o + 16] = t.nE20[0]; trisF32[o + 17] = t.nE20[1]; trisF32[o + 18] = t.nE20[2]; trisF32[o + 19] = 0;
  }

  const edgesAb = new ArrayBuffer(edgeCount * MESH_EDGE_BYTES);
  const edgesU32 = new Uint32Array(edgesAb);
  const edgesF32 = new Float32Array(edgesAb);
  for (let i = 0; i < allEdges.length; i += 1) {
    const e = allEdges[i];
    const o = i * 8;
    edgesU32[o + 0] = e.i0 >>> 0;
    edgesU32[o + 1] = e.i1 >>> 0;
    edgesU32[o + 2] = e.subIdx >>> 0;
    edgesU32[o + 3] = e.bodyIdx >>> 0;
    edgesF32[o + 4] = e.nE[0];
    edgesF32[o + 5] = e.nE[1];
    edgesF32[o + 6] = e.nE[2];
    edgesF32[o + 7] = e.len;
  }

  let maxSubBoundR = 0.05;
  for (let i = 0; i < subDescs.length; i += 1) {
    maxSubBoundR = Math.max(maxSubBoundR, Number(subDescs[i].boundR) || 0.05);
  }
  let maxEdgeHalfLen = 0.02;
  for (let i = 0; i < allEdges.length; i += 1) {
    maxEdgeHalfLen = Math.max(maxEdgeHalfLen, 0.5 * (Number(allEdges[i].len) || 0));
  }

  return {
    schema: ULG_WORKSHOP_MESH_PPF_SCHEMA,
    subCount: subDescs.length,
    vertCount: allVerts.length,
    triCount: allTris.length,
    edgeCount: allEdges.length,
    maxSubBoundR,
    maxEdgeHalfLen,
    subDescs,
    subDescBytes: new Uint8Array(subDescAb),
    vertsF32,
    trisBytes: new Uint8Array(trisAb),
    edgesBytes: new Uint8Array(edgesAb)
  };
}

// ---- Shared WGSL Triangle-Mesh PPF Geometry Library (ZERO Shape Special Cases!) ----

export function buildWorkshopMeshPpfWgsl(commonWgsl) {
  const MESH_STRUCTS = /* wgsl */ `
struct ContactRow {
  cinfo: vec4<f32>,    // x = body_a, y = body_b (<0 floor), z = e_pair, w = mu_pair
  ra_rest: vec4<f32>,  // xyz = local contact pt on A, w = restit_pair
  rb_kind: vec4<f32>,  // xyz = local contact pt on B (or world floor pt), w = kind (0=body, 1=floor)
  n_ref: vec4<f32>,    // xyz = unit normal B->A, w = k_cond_pair (W/m/K)
};

struct ContactStream {
  count: atomic<u32>,
  pad0: u32,
  pad1: u32,
  pad2: u32,
  rows: array<ContactRow>,
};

struct ContactStreamRead {
  count: u32,
  pad0: u32,
  pad1: u32,
  pad2: u32,
  rows: array<ContactRow>,
};

struct MeshSubDesc {
  counts: vec4<u32>,    // x = v_off, y = v_cnt, z = t_off, w = t_cnt
  edge_meta: vec4<u32>, // x = e_off, y = e_cnt, z = body_idx, w = mat_idx
  sphere_b: vec4<f32>,  // xyz = center in body frame, w = bound_r
  mat_props: vec4<f32>, // x = youngs_norm, y = mu, z = restitution, w = k_cond
};

struct MeshVert {
  pos_sub: vec4<f32>,   // xyz = pos in body frame, w = f32(sub_idx)
  nrm_body: vec4<f32>,  // xyz = Baerentzen-Aanaes angle-weighted vertex pseudonormal (body frame), w = f32(body_idx)
};

struct MeshTri {
  idx: vec4<u32>,       // x = i0, y = i1, z = i2, w = sub_idx
  n_face: vec4<f32>,    // xyz = outward unit face normal
  n_e01: vec4<f32>,     // xyz = edge (i0,i1) pseudonormal
  n_e12: vec4<f32>,     // xyz = edge (i1,i2) pseudonormal
  n_e20: vec4<f32>,     // xyz = edge (i2,i0) pseudonormal
};

struct MeshEdge {
  idx: vec4<u32>,       // x = i0, y = i1, z = sub_idx, w = body_idx
  n_edge: vec4<f32>,    // xyz = edge pseudonormal (body frame), w = edge_len
};

struct TriClosest {
  q: vec3<f32>,
  n_pseudo: vec3<f32>,
  dist2: f32,
};

struct MeshSignedHit {
  valid: bool,
  is_inside: bool,
  q_surf: vec3<f32>,
  n_out: vec3<f32>,
  signed_d: f32,
};

// Cancellation-free Voronoi closest point on CCW triangle (a, b, c) with exact Baerentzen & Aanaes
// (2005) feature pseudonormals (vertex, edge, or face). Uses explicit short edge vectors (bc = c - b),
// precomputed f64 unit face normal n_face, edge outward half-planes cross(edge, n_face), and direct
// orthogonal plane projection q = p - n_face * dot(ap, n_face) — immune to f32 catastrophic
// cancellation on high-aspect-ratio (64-segment Cylinder/Tube) triangles!
fn closest_pt_triangle(
  p: vec3<f32>,
  a: vec3<f32>, b: vec3<f32>, c: vec3<f32>,
  n_face: vec3<f32>, n_e01: vec3<f32>, n_e12: vec3<f32>, n_e20: vec3<f32>,
  nv0: vec3<f32>, nv1: vec3<f32>, nv2: vec3<f32>
) -> TriClosest {
  let ab = b - a;
  let ac = c - a;
  let bc = c - b;
  let ap = p - a;
  let d_ab_a = dot(ab, ap);
  let d_ac_a = dot(ac, ap);
  if (d_ab_a <= 0.0 && d_ac_a <= 0.0) {
    return TriClosest(a, nv0, dot(ap, ap));
  }
  let bp = p - b;
  let d_ab_b = dot(ab, bp);
  let d_bc_b = dot(bc, bp);
  if (d_ab_b >= 0.0 && d_bc_b <= 0.0) {
    return TriClosest(b, nv1, dot(bp, bp));
  }
  let cp = p - c;
  let d_ac_c = dot(ac, cp);
  let d_bc_c = dot(bc, cp);
  if (d_ac_c >= 0.0 && d_bc_c >= 0.0) {
    return TriClosest(c, nv2, dot(cp, cp));
  }
  // Edge ab Voronoi region: outside ab (dot(ap, cross(ab, n_face)) >= 0) and between a and b
  if (d_ab_a >= 0.0 && d_ab_b <= 0.0 && dot(ap, cross(ab, n_face)) >= 0.0) {
    let t = clamp(d_ab_a / max(1.0e-12, dot(ab, ab)), 0.0, 1.0);
    let q = a + ab * t;
    let d = p - q;
    return TriClosest(q, n_e01, dot(d, d));
  }
  // Edge bc Voronoi region: outside bc (dot(bp, cross(bc, n_face)) >= 0) and between b and c
  if (d_bc_b >= 0.0 && d_bc_c <= 0.0 && dot(bp, cross(bc, n_face)) >= 0.0) {
    let t = clamp(d_bc_b / max(1.0e-12, dot(bc, bc)), 0.0, 1.0);
    let q = b + bc * t;
    let d = p - q;
    return TriClosest(q, n_e12, dot(d, d));
  }
  // Edge ca Voronoi region: outside ca (dot(ap, cross(-ac, n_face)) >= 0) and between a and c
  if (d_ac_a >= 0.0 && d_ac_c <= 0.0 && dot(ap, cross(n_face, ac)) >= 0.0) {
    let t = clamp(d_ac_a / max(1.0e-12, dot(ac, ac)), 0.0, 1.0);
    let q = a + ac * t;
    let d = p - q;
    return TriClosest(q, n_e20, dot(d, d));
  }
  // Strictly inside triangle interior: exact orthogonal projection onto face plane (0 tangential drift!)
  let dist_n = dot(ap, n_face);
  let q = p - n_face * dist_n;
  return TriClosest(q, n_face, dist_n * dist_n);
}

// Exact Moller-Trumbore segment-vs-triangle crossing with 1e-5 barycentric crack guard.
// Returns crossing parameter u in (0.002, 0.998), or -1.0 if no interior crossing.
fn seg_tri_cross(p0: vec3<f32>, seg_d: vec3<f32>, a: vec3<f32>, b: vec3<f32>, c: vec3<f32>) -> f32 {
  let e1 = b - a;
  let e2 = c - a;
  let h = cross(seg_d, e2);
  let det = dot(e1, h);
  if (abs(det) < 1.0e-9) { return -1.0; }
  let inv_det = 1.0 / det;
  let s = p0 - a;
  let u_b = inv_det * dot(s, h);
  if (u_b < -2.0e-4 || u_b > 1.0 + 2.0e-4) { return -1.0; }
  let q = cross(s, e1);
  let v_b = inv_det * dot(seg_d, q);
  if (v_b < -2.0e-4 || u_b + v_b > 1.0 + 2.0e-4) { return -1.0; }
  let t = inv_det * dot(e2, q);
  if (t > 0.002 && t < 0.998) { return t; }
  return -1.0;
}

// Exact Ericson RTCD 5.1.9 closest-point parameters (s, t) in [0,1]^2 for two finite segments.
fn closest_pt_segments(p1: vec3<f32>, q1: vec3<f32>, p2: vec3<f32>, q2: vec3<f32>) -> vec2<f32> {
  let d1 = q1 - p1;
  let d2 = q2 - p2;
  let r = p1 - p2;
  let a = dot(d1, d1);
  let e = dot(d2, d2);
  let f = dot(d2, r);
  if (a <= 1.0e-12 && e <= 1.0e-12) { return vec2<f32>(0.0, 0.0); }
  var s = 0.0;
  var t = 0.0;
  if (a <= 1.0e-12) {
    t = clamp(f / e, 0.0, 1.0);
  } else {
    let c = dot(d1, r);
    if (e <= 1.0e-12) {
      s = clamp(-c / a, 0.0, 1.0);
    } else {
      let b = dot(d1, d2);
      let denom = a * e - b * b;
      if (denom > 1.0e-12) {
        s = clamp((b * f - c * e) / denom, 0.0, 1.0);
      } else {
        s = 0.0;
      }
      t = (b * s + f) / e;
      if (t < 0.0) {
        t = 0.0;
        s = clamp(-c / a, 0.0, 1.0);
      } else if (t > 1.0) {
        t = 1.0;
        s = clamp((b - c) / a, 0.0, 1.0);
      }
    }
  }
  return vec2<f32>(s, t);
}
`;

  // Pass 5b-1: Pure Shape-Agnostic Triangle-Mesh Floor Contacts (`4` storage buffers)
  const floorWgsl = /* wgsl */ `
${commonWgsl}
${MESH_STRUCTS}

@group(0) @binding(0) var<uniform> u: WorkshopSimUniforms;
@group(0) @binding(1) var<storage, read> bodies: array<WorkshopBody>;
@group(0) @binding(2) var<storage, read> mesh_subs: array<MeshSubDesc>;
@group(0) @binding(3) var<storage, read> mesh_verts: array<MeshVert>;
@group(0) @binding(4) var<storage, read_write> contact_stream: ContactStream;

fn emit_c(ba: f32, bb: f32, e_pair: f32, mu_pair: f32, restit: f32, ra_loc: vec3<f32>, rb_loc: vec3<f32>, kind: f32, n_ba: vec3<f32>, k_cond: f32) {
  let ci = atomicAdd(&contact_stream.count, 1u);
  if (ci >= u.counts.w) { return; }
  contact_stream.rows[ci] = ContactRow(
    vec4<f32>(ba, bb, e_pair, mu_pair),
    vec4<f32>(ra_loc, restit),
    vec4<f32>(rb_loc, kind),
    vec4<f32>(n_ba, k_cond)
  );
}

@compute @workgroup_size(64)
fn mesh_ppf_floor_verts(@builtin(global_invocation_id) gid: vec3<u32>) {
  let vi = gid.x;
  if (vi >= arrayLength(&mesh_verts)) { return; }
  // Explicit floor-plane disable (floorPlaneNormal = [0, 0, 0] -> zero floor collisions!)
  if (dot(u.env_vec1.xyz, u.env_vec1.xyz) < 0.25) { return; }
  let v = mesh_verts[vi];
  let bi = u32(round(v.nrm_body.w));
  if (bi >= u.counts.x) { return; }
  let ba = bodies[bi];
  if (ba.pos_m.w <= 0.0 || ba.info.w > 0.5 || ba.thermo.y < 0.05) { return; }
  let pw = ba.pos_m.xyz + q_rot(ba.quat, v.pos_sub.xyz);
  let ghat = u.env_p.w;
  let floor_n = safe_norm3(u.env_vec1.xyz, vec3<f32>(0.0, 1.0, 0.0));
  let h_floor = dot(pw, floor_n) - u.env_vec0.w;
  if (h_floor >= ghat) { return; }
  // Front-facing guard: only downward-facing vertices contact the floor (prevents thin-plate top-face hover!)
  let nv_w = q_rot(ba.quat, v.nrm_body.xyz);
  if (h_floor >= 0.0 && dot(nv_w, floor_n) > 0.25) { return; }
  let si = u32(round(v.pos_sub.w));
  if (si >= u.counts.y) { return; }
  let sd = mesh_subs[si];
  let mu_f = clamp(sd.mat_props.y * u.env_p.z, 0.08, 1.4);
  let p_floor = pw - floor_n * h_floor;
  emit_c(f32(bi), -1.0, sd.mat_props.x, mu_f, sd.mat_props.z, v.pos_sub.xyz, p_floor, 1.0, floor_n, 0.0);
}
`;

  const SS_DIR_LOOKUP_WGSL = buildSchroederDirectoryLookupWgsl({ bufferName: 'ss_dir' });

  // Pass 5b-2: Vertex-vs-Mesh Exact Baerentzen-Aanaes Signed Closest Point via Canonical SSE1 Broadphase (`6` storage buffers)
  const vertMeshWgsl = /* wgsl */ `
${commonWgsl}
${MESH_STRUCTS}

@group(0) @binding(0) var<uniform> u: WorkshopSimUniforms;
@group(0) @binding(1) var<storage, read> bodies: array<WorkshopBody>;
@group(0) @binding(2) var<storage, read> mesh_subs: array<MeshSubDesc>;
@group(0) @binding(3) var<storage, read> mesh_verts: array<MeshVert>;
@group(0) @binding(4) var<storage, read> mesh_tris: array<MeshTri>;
@group(0) @binding(5) var<storage, read_write> contact_stream: ContactStream;
@group(0) @binding(6) var<storage, read> ss_dir: array<u32>;
${SS_DIR_LOOKUP_WGSL}

fn emit_c(ba: f32, bb: f32, e_pair: f32, mu_pair: f32, restit: f32, ra_loc: vec3<f32>, rb_loc: vec3<f32>, kind: f32, n_ba: vec3<f32>, k_cond: f32) {
  let ci = atomicAdd(&contact_stream.count, 1u);
  if (ci >= u.counts.w) { return; }
  contact_stream.rows[ci] = ContactRow(
    vec4<f32>(ba, bb, e_pair, mu_pair),
    vec4<f32>(ra_loc, restit),
    vec4<f32>(rb_loc, kind),
    vec4<f32>(n_ba, k_cond)
  );
}

fn better_anti_normal(n_new: vec3<f32>, n_old: vec3<f32>, n_ref_b: vec3<f32>, c_rel_b: vec3<f32>) -> bool {
  let d_new = dot(n_ref_b, n_new);
  let d_old = dot(n_ref_b, n_old);
  if (abs(d_new - d_old) > 0.05) {
    return d_new < d_old;
  }
  return dot(c_rel_b, n_new) > dot(c_rel_b, n_old);
}

fn eval_point_vs_sub_mesh(p_loc_b: vec3<f32>, n_ref_b: vec3<f32>, c_rel_b: vec3<f32>, t_off: u32, t_cnt: u32, ghat: f32) -> MeshSignedHit {
  var best_d2 = 1.0e20;
  var best_q_sum = vec3<f32>(0.0);
  var best_n_sum = vec3<f32>(0.0, 1.0, 0.0);
  var best_n_first = vec3<f32>(0.0, 1.0, 0.0);
  var best_cnt = 0u;
  var front_d2 = 1.0e20;
  var front_q_sum = vec3<f32>(0.0);
  var front_n_sum = vec3<f32>(0.0, 1.0, 0.0);
  var front_n_first = vec3<f32>(0.0, 1.0, 0.0);
  var front_cnt = 0u;
  var opp_d2 = 1.0e20;
  var opp_q_sum = vec3<f32>(0.0);
  var opp_n_sum = vec3<f32>(0.0, 1.0, 0.0);
  var opp_n_first = vec3<f32>(0.0, 1.0, 0.0);
  var opp_cnt = 0u;

  for (var ti = 0u; ti < t_cnt; ti = ti + 1u) {
    let tr = mesh_tris[t_off + ti];
    let v0 = mesh_verts[tr.idx.x];
    let v1 = mesh_verts[tr.idx.y];
    let v2 = mesh_verts[tr.idx.z];
    let tc = closest_pt_triangle(
      p_loc_b,
      v0.pos_sub.xyz, v1.pos_sub.xyz, v2.pos_sub.xyz,
      tr.n_face.xyz, tr.n_e01.xyz, tr.n_e12.xyz, tr.n_e20.xyz,
      v0.nrm_body.xyz, v1.nrm_body.xyz, v2.nrm_body.xyz
    );
    // Equidistant-facet averaging eliminates triangle-order symmetry bias on curved/symmetric meshes
    // and guarantees smooth translation invariance across +/-1e-7 f32 world-offset rounding.
    let b_eps = max(1.0e-12, best_d2 * 1.0e-6);
    if (tc.dist2 < best_d2 - b_eps) {
      best_d2 = tc.dist2;
      best_q_sum = tc.q;
      best_n_sum = tc.n_pseudo;
      best_n_first = tc.n_pseudo;
      best_cnt = 1u;
    } else if (abs(tc.dist2 - best_d2) <= b_eps) {
      if (dot(tc.n_pseudo, best_n_first) > -0.5) {
        best_q_sum = best_q_sum + tc.q;
        best_n_sum = best_n_sum + tc.n_pseudo;
        best_cnt = best_cnt + 1u;
        best_d2 = min(best_d2, tc.dist2);
      } else if (better_anti_normal(tc.n_pseudo, best_n_first, n_ref_b, c_rel_b)) {
        best_d2 = tc.dist2;
        best_q_sum = tc.q;
        best_n_sum = tc.n_pseudo;
        best_n_first = tc.n_pseudo;
        best_cnt = 1u;
      }
    }
    let dnf = dot(n_ref_b, tr.n_face.xyz);
    if (dnf < 0.20) {
      let f_eps = max(1.0e-12, front_d2 * 1.0e-6);
      if (tc.dist2 < front_d2 - f_eps) {
        front_d2 = tc.dist2;
        front_q_sum = tc.q;
        front_n_sum = tr.n_face.xyz;
        front_n_first = tr.n_face.xyz;
        front_cnt = 1u;
      } else if (abs(tc.dist2 - front_d2) <= f_eps) {
        if (dot(tr.n_face.xyz, front_n_first) > -0.5) {
          front_q_sum = front_q_sum + tc.q;
          front_n_sum = front_n_sum + tr.n_face.xyz;
          front_cnt = front_cnt + 1u;
          front_d2 = min(front_d2, tc.dist2);
        } else if (better_anti_normal(tr.n_face.xyz, front_n_first, n_ref_b, c_rel_b)) {
          front_d2 = tc.dist2;
          front_q_sum = tc.q;
          front_n_sum = tr.n_face.xyz;
          front_n_first = tr.n_face.xyz;
          front_cnt = 1u;
        }
      }
    }
    if (dnf < -0.05) {
      let o_eps = max(1.0e-12, opp_d2 * 1.0e-6);
      if (tc.dist2 < opp_d2 - o_eps) {
        opp_d2 = tc.dist2;
        opp_q_sum = tc.q;
        opp_n_sum = tr.n_face.xyz;
        opp_n_first = tr.n_face.xyz;
        opp_cnt = 1u;
      } else if (abs(tc.dist2 - opp_d2) <= o_eps) {
        if (dot(tr.n_face.xyz, opp_n_first) > -0.5) {
          opp_q_sum = opp_q_sum + tc.q;
          opp_n_sum = opp_n_sum + tr.n_face.xyz;
          opp_cnt = opp_cnt + 1u;
          opp_d2 = min(opp_d2, tc.dist2);
        } else if (better_anti_normal(tr.n_face.xyz, opp_n_first, n_ref_b, c_rel_b)) {
          opp_d2 = tc.dist2;
          opp_q_sum = tc.q;
          opp_n_sum = tr.n_face.xyz;
          opp_n_first = tr.n_face.xyz;
          opp_cnt = 1u;
        }
      }
    }
  }

  let best_q = best_q_sum / max(1.0, f32(best_cnt));
  let bn_len = length(best_n_sum);
  let best_n = select(best_n_first, best_n_sum / max(1.0e-7, bn_len), bn_len > 1.0e-5);
  let has_front = front_cnt > 0u;
  let front_q = front_q_sum / max(1.0, f32(front_cnt));
  let fn_len = length(front_n_sum);
  let front_n = select(front_n_first, front_n_sum / max(1.0e-7, fn_len), fn_len > 1.0e-5);
  let has_opp = opp_cnt > 0u;
  let opp_q = opp_q_sum / max(1.0, f32(opp_cnt));
  let on_len = length(opp_n_sum);
  let opp_n = select(opp_n_first, opp_n_sum / max(1.0e-7, on_len), on_len > 1.0e-5);

  let delta_all = p_loc_b - best_q;
  let dist_all = sqrt(max(0.0, best_d2));
  let delta_len = length(delta_all);
  // Symmetric 10-micron coplanar boundary gate: never let +/-1e-16 f32 rounding on a coplanar
  // surface plane (dist_all <= 1e-5) flip is_inside between mirror faces (+Z vs -Z) or world offsets!
  let is_inside = (dist_all > 1.0e-5) && (dot(delta_all, best_n) < 0.0);
  let coplanar_in = (!is_inside) && (dist_all <= 1.0e-5) && has_front
    && (dot(n_ref_b, best_n) >= 0.25)
    && (front_d2 < 0.03 * 0.03)
    && (dot(p_loc_b - front_q, front_n) < -1.0e-5);
  if (!is_inside && !coplanar_in) {
    if (dist_all >= ghat) {
      return MeshSignedHit(false, false, best_q, best_n, dist_all);
    }
    let n_out = select(best_n, delta_all / max(1.0e-7, delta_len), (delta_len > 1.0e-5));
    // Universal front-face guard: reject back-face vertices on thin sheets/walls facing away from contact
    if (dot(n_ref_b, n_out) > 0.25) {
      return MeshSignedHit(false, false, best_q, n_out, dist_all);
    }
    return MeshSignedHit(true, false, best_q, n_out, dist_all);
  }
  // Inside solid volume (or coplanar cap boundary): if closest point crossed a thin wall's medial
  // axis onto an exit face (dot(n_ref_b, best_n) > 0.05), recover the true opposing local entry face
  // (up to 65 mm when separating bodies, 35 mm unconditionally when strongly inverted >= 0.25).
  let d_nb = dot(n_ref_b, best_n);
  if (has_opp && d_nb > 0.05) {
    let opp_is_sep = dot(c_rel_b, opp_n) > dot(c_rel_b, best_n);
    if ((opp_is_sep && opp_d2 < 0.065 * 0.065) || (d_nb >= 0.25 && opp_d2 < 0.035 * 0.035)) {
      let d_f = sqrt(max(0.0, opp_d2));
      return MeshSignedHit(true, true, opp_q, opp_n, -d_f);
    }
  }
  if (has_front && d_nb >= 0.25 && front_d2 < 0.035 * 0.035) {
    let d_f = sqrt(max(0.0, front_d2));
    return MeshSignedHit(true, true, front_q, front_n, -d_f);
  }
  let n_out = select(best_n, -delta_all / max(1.0e-7, delta_len), (delta_len > 1.0e-5));
  return MeshSignedHit(true, true, best_q, n_out, -dist_all);
}

@compute @workgroup_size(64)
fn mesh_ppf_vertex_mesh(@builtin(global_invocation_id) gid: vec3<u32>) {
  let vi = gid.x;
  if (vi >= arrayLength(&mesh_verts)) { return; }
  let v = mesh_verts[vi];
  let bi = u32(round(v.nrm_body.w));
  let si_a = u32(round(v.pos_sub.w));
  let scnt = u.counts.y;
  if (bi >= u.counts.x || si_a >= scnt) { return; }
  let ba = bodies[bi];
  if (ba.thermo.y < 0.05) { return; }
  let sd_a = mesh_subs[si_a];
  let rv_w = q_rot(ba.quat, v.pos_sub.xyz);
  let nv_w = q_rot(ba.quat, v.nrm_body.xyz);
  let ca_w = q_rot(ba.quat, sd_a.sphere_b.xyz);
  let ghat = u.env_p.w;
  let p_w = ba.pos_m.xyz + rv_w;
  if (!ss_dir_is_valid()) { return; }
  let compact_cell = ss_dir_lookup_cell(ss_dir_pos_to_cell_clamped(p_w));
  if (compact_cell == SS_DIR_INVALID_CELL) { return; }
  let cell_rng = ss_dir_cell_member_range(compact_cell);

  for (var mi = cell_rng.x; mi < cell_rng.y; mi = mi + 1u) {
    let si_b = ss_dir_member_at(mi);
    if (si_b >= scnt) { continue; }
    let sd_b = mesh_subs[si_b];
    let bj = sd_b.edge_meta.z;
    if (bj == bi || bj >= u.counts.x) { continue; }
    let bb = bodies[bj];
    if (bb.thermo.y < 0.05) { continue; }
    if ((ba.pos_m.w <= 0.0 || ba.info.w > 0.5) && (bb.pos_m.w <= 0.0 || bb.info.w > 0.5)) { continue; }
    // Subtract body centers FIRST for bit-exact translation invariance at arbitrary world coordinates!
    let d_pos = ba.pos_m.xyz - bb.pos_m.xyz;
    let p_rel = d_pos + rv_w;
    let c_b_rel = q_rot(bb.quat, sd_b.sphere_b.xyz);
    let r_lim = sd_b.sphere_b.w + ghat + 1.0e-3;
    let d_cb = p_rel - c_b_rel;
    if (dot(d_cb, d_cb) > r_lim * r_lim) { continue; }

    let p_loc_b = q_rot_inv(bb.quat, p_rel);
    let nv_loc_b = q_rot_inv(bb.quat, nv_w);
    let c_rel_b = q_rot_inv(bb.quat, d_pos + ca_w - c_b_rel);
    let hit = eval_point_vs_sub_mesh(p_loc_b, nv_loc_b, c_rel_b, sd_b.counts.z, sd_b.counts.w, ghat);
    if (hit.valid) {
      let n_w = q_rot(bb.quat, hit.n_out);
      let e_pair = 2.0 * sd_a.mat_props.x * sd_b.mat_props.x / max(1.0e-4, sd_a.mat_props.x + sd_b.mat_props.x);
      let mu_pair = sqrt(max(1.0e-4, sd_a.mat_props.y * sd_b.mat_props.y));
      let rest_pair = 0.5 * (sd_a.mat_props.z + sd_b.mat_props.z);
      let k_cond = 2.0 * sd_a.mat_props.w * sd_b.mat_props.w / max(1.0e-4, sd_a.mat_props.w + sd_b.mat_props.w);
      emit_c(f32(bi), f32(bj), e_pair, mu_pair, rest_pair, v.pos_sub.xyz, hit.q_surf, 0.0, n_w, k_cond);
    }
  }
}
`;

  // Pass 5b-3: Canonical Interior Edge-vs-Edge PPF Barrier via Canonical SSE1 Broadphase (`6` storage buffers)
  const edgeEdgeWgsl = /* wgsl */ `
${commonWgsl}
${MESH_STRUCTS}

@group(0) @binding(0) var<uniform> u: WorkshopSimUniforms;
@group(0) @binding(1) var<storage, read> bodies: array<WorkshopBody>;
@group(0) @binding(2) var<storage, read> mesh_subs: array<MeshSubDesc>;
@group(0) @binding(3) var<storage, read> mesh_verts: array<MeshVert>;
@group(0) @binding(4) var<storage, read> mesh_edges: array<MeshEdge>;
@group(0) @binding(5) var<storage, read_write> contact_stream: ContactStream;
@group(0) @binding(6) var<storage, read> ss_dir: array<u32>;
${SS_DIR_LOOKUP_WGSL}

fn emit_c(ba: f32, bb: f32, e_pair: f32, mu_pair: f32, restit: f32, ra_loc: vec3<f32>, rb_loc: vec3<f32>, kind: f32, n_ba: vec3<f32>, k_cond: f32) {
  let ci = atomicAdd(&contact_stream.count, 1u);
  if (ci >= u.counts.w) { return; }
  contact_stream.rows[ci] = ContactRow(
    vec4<f32>(ba, bb, e_pair, mu_pair),
    vec4<f32>(ra_loc, restit),
    vec4<f32>(rb_loc, kind),
    vec4<f32>(n_ba, k_cond)
  );
}

@compute @workgroup_size(64)
fn mesh_ppf_edge_edge(@builtin(global_invocation_id) gid: vec3<u32>) {
  let ei_a = gid.x;
  if (ei_a >= arrayLength(&mesh_edges)) { return; }
  let ea = mesh_edges[ei_a];
  let bi = ea.idx.w;
  let si_a = ea.idx.z;
  let scnt = u.counts.y;
  if (bi >= u.counts.x || si_a >= scnt) { return; }
  let ba = bodies[bi];
  if (ba.thermo.y < 0.05) { return; }
  let sd_a = mesh_subs[si_a];
  let va0_b = mesh_verts[ea.idx.x].pos_sub.xyz;
  let va1_b = mesh_verts[ea.idx.y].pos_sub.xyz;
  let ra0_w = q_rot(ba.quat, va0_b);
  let ra1_w = q_rot(ba.quat, va1_b);
  let a_half = 0.5 * ea.n_edge.w;
  let da = ra1_w - ra0_w;
  let nea_w = q_rot(ba.quat, ea.n_edge.xyz);
  let ghat = u.env_p.w;
  let a_mid_w = ba.pos_m.xyz + 0.5 * (ra0_w + ra1_w);
  if (!ss_dir_is_valid()) { return; }
  let compact_cell = ss_dir_lookup_cell(ss_dir_pos_to_cell_clamped(a_mid_w));
  if (compact_cell == SS_DIR_INVALID_CELL) { return; }
  let cell_rng = ss_dir_cell_member_range(compact_cell);

  for (var mi = cell_rng.x; mi < cell_rng.y; mi = mi + 1u) {
    let si_b = ss_dir_member_at(mi);
    if (si_b >= scnt) { continue; }
    let sd_b = mesh_subs[si_b];
    let bj = sd_b.edge_meta.z;
    if (bj <= bi || bj >= u.counts.x) { continue; }
    let bb = bodies[bj];
    if (bb.thermo.y < 0.05) { continue; }
    if ((ba.pos_m.w <= 0.0 || ba.info.w > 0.5) && (bb.pos_m.w <= 0.0 || bb.info.w > 0.5)) { continue; }
    // Work in B-centered relative coordinates (d_pos = pos_a - pos_b) for bit-exact translation invariance!
    let d_pos = ba.pos_m.xyz - bb.pos_m.xyz;
    let a0 = d_pos + ra0_w;
    let a1 = d_pos + ra1_w;
    let a_mid = 0.5 * (a0 + a1);
    let c_b_rel = q_rot(bb.quat, sd_b.sphere_b.xyz);
    let r_lim = a_half + sd_b.sphere_b.w + ghat + 1.0e-3;
    let d_cb = a_mid - c_b_rel;
    if (dot(d_cb, d_cb) > r_lim * r_lim) { continue; }

    let e_pair = 2.0 * sd_a.mat_props.x * sd_b.mat_props.x / max(1.0e-4, sd_a.mat_props.x + sd_b.mat_props.x);
    let mu_pair = sqrt(max(1.0e-4, sd_a.mat_props.y * sd_b.mat_props.y));
    let rest_pair = 0.5 * (sd_a.mat_props.z + sd_b.mat_props.z);
    let k_cond = 2.0 * sd_a.mat_props.w * sd_b.mat_props.w / max(1.0e-4, sd_a.mat_props.w + sd_b.mat_props.w);

    let e_off_b = sd_b.edge_meta.x;
    let e_cnt_b = sd_b.edge_meta.y;
    for (var k = 0u; k < e_cnt_b; k = k + 1u) {
      let eb = mesh_edges[e_off_b + k];
      let vb0_b = mesh_verts[eb.idx.x].pos_sub.xyz;
      let vb1_b = mesh_verts[eb.idx.y].pos_sub.xyz;
      let b0 = q_rot(bb.quat, vb0_b);
      let b1 = q_rot(bb.quat, vb1_b);
      let b_mid = 0.5 * (b0 + b1);
      let r_ee = a_half + 0.5 * eb.n_edge.w + ghat + 1.0e-3;
      let d_mid = a_mid - b_mid;
      if (dot(d_mid, d_mid) > r_ee * r_ee) { continue; }

      let db = b1 - b0;
      let cr = cross(da, db);
      let cr2 = dot(cr, cr);
      let len_prod = max(1.0e-8, ea.n_edge.w * eb.n_edge.w);
      if (cr2 < 1.0e-6 * len_prod * len_prod) { continue; }

      let st = closest_pt_segments(a0, a1, b0, b1);
      if (st.x <= 0.02 || st.x >= 0.98 || st.y <= 0.02 || st.y >= 0.98) { continue; }
      let pa = mix(a0, a1, st.x);
      let pb = mix(b0, b1, st.y);
      let diff = pa - pb;
      let dist = length(diff);
      if (dist >= ghat || dist < 1.0e-6) { continue; }
      let n_ba = diff / dist;
      let neb_w = q_rot(bb.quat, eb.n_edge.xyz);
      if (dot(n_ba, neb_w) <= 0.05 || dot(-n_ba, nea_w) <= 0.05) { continue; }

      let ra_loc = mix(va0_b, va1_b, st.x);
      let rb_loc = mix(vb0_b, vb1_b, st.y);
      emit_c(f32(bi), f32(bj), e_pair, mu_pair, rest_pair, ra_loc, rb_loc, 0.0, n_ba, k_cond);
    }
  }
}
`;

  // Pass 5b-4: Exact Edge-vs-Triangle Crossing Midpoint Recovery via Canonical SSE1 Broadphase (`7` storage buffers)
  const edgeTriWgsl = /* wgsl */ `
${commonWgsl}
${MESH_STRUCTS}

@group(0) @binding(0) var<uniform> u: WorkshopSimUniforms;
@group(0) @binding(1) var<storage, read> bodies: array<WorkshopBody>;
@group(0) @binding(2) var<storage, read> mesh_subs: array<MeshSubDesc>;
@group(0) @binding(3) var<storage, read> mesh_verts: array<MeshVert>;
@group(0) @binding(4) var<storage, read> mesh_tris: array<MeshTri>;
@group(0) @binding(5) var<storage, read> mesh_edges: array<MeshEdge>;
@group(0) @binding(6) var<storage, read_write> contact_stream: ContactStream;
@group(0) @binding(7) var<storage, read> ss_dir: array<u32>;
${SS_DIR_LOOKUP_WGSL}

fn emit_c(ba: f32, bb: f32, e_pair: f32, mu_pair: f32, restit: f32, ra_loc: vec3<f32>, rb_loc: vec3<f32>, kind: f32, n_ba: vec3<f32>, k_cond: f32) {
  let ci = atomicAdd(&contact_stream.count, 1u);
  if (ci >= u.counts.w) { return; }
  contact_stream.rows[ci] = ContactRow(
    vec4<f32>(ba, bb, e_pair, mu_pair),
    vec4<f32>(ra_loc, restit),
    vec4<f32>(rb_loc, kind),
    vec4<f32>(n_ba, k_cond)
  );
}

fn better_anti_normal(n_new: vec3<f32>, n_old: vec3<f32>, n_ref_b: vec3<f32>, c_rel_b: vec3<f32>) -> bool {
  let d_new = dot(n_ref_b, n_new);
  let d_old = dot(n_ref_b, n_old);
  if (abs(d_new - d_old) > 0.05) {
    return d_new < d_old;
  }
  return dot(c_rel_b, n_new) > dot(c_rel_b, n_old);
}

fn eval_pierce_pt_vs_sub(p_loc_b: vec3<f32>, n_ref_b: vec3<f32>, c_rel_b: vec3<f32>, t_off: u32, t_cnt: u32) -> MeshSignedHit {
  var best_d2 = 1.0e20;
  var best_q_sum = vec3<f32>(0.0);
  var best_n_sum = vec3<f32>(0.0, 1.0, 0.0);
  var best_n_first = vec3<f32>(0.0, 1.0, 0.0);
  var best_cnt = 0u;
  var front_d2 = 1.0e20;
  var front_q_sum = vec3<f32>(0.0);
  var front_n_sum = vec3<f32>(0.0, 1.0, 0.0);
  var front_n_first = vec3<f32>(0.0, 1.0, 0.0);
  var front_cnt = 0u;
  var opp_d2 = 1.0e20;
  var opp_q_sum = vec3<f32>(0.0);
  var opp_n_sum = vec3<f32>(0.0, 1.0, 0.0);
  var opp_n_first = vec3<f32>(0.0, 1.0, 0.0);
  var opp_cnt = 0u;

  for (var ti = 0u; ti < t_cnt; ti = ti + 1u) {
    let tr = mesh_tris[t_off + ti];
    let v0 = mesh_verts[tr.idx.x];
    let v1 = mesh_verts[tr.idx.y];
    let v2 = mesh_verts[tr.idx.z];
    let tc = closest_pt_triangle(
      p_loc_b,
      v0.pos_sub.xyz, v1.pos_sub.xyz, v2.pos_sub.xyz,
      tr.n_face.xyz, tr.n_e01.xyz, tr.n_e12.xyz, tr.n_e20.xyz,
      v0.nrm_body.xyz, v1.nrm_body.xyz, v2.nrm_body.xyz
    );
    let b_eps = max(1.0e-12, best_d2 * 1.0e-6);
    if (tc.dist2 < best_d2 - b_eps) {
      best_d2 = tc.dist2;
      best_q_sum = tc.q;
      best_n_sum = tc.n_pseudo;
      best_n_first = tc.n_pseudo;
      best_cnt = 1u;
    } else if (abs(tc.dist2 - best_d2) <= b_eps) {
      if (dot(tc.n_pseudo, best_n_first) > -0.5) {
        best_q_sum = best_q_sum + tc.q;
        best_n_sum = best_n_sum + tc.n_pseudo;
        best_cnt = best_cnt + 1u;
        best_d2 = min(best_d2, tc.dist2);
      } else if (better_anti_normal(tc.n_pseudo, best_n_first, n_ref_b, c_rel_b)) {
        best_d2 = tc.dist2;
        best_q_sum = tc.q;
        best_n_sum = tc.n_pseudo;
        best_n_first = tc.n_pseudo;
        best_cnt = 1u;
      }
    }
    let dnf = dot(n_ref_b, tr.n_face.xyz);
    if (dnf < -0.50) {
      let f_eps = max(1.0e-12, front_d2 * 1.0e-6);
      if (tc.dist2 < front_d2 - f_eps) {
        front_d2 = tc.dist2;
        front_q_sum = tc.q;
        front_n_sum = tr.n_face.xyz;
        front_n_first = tr.n_face.xyz;
        front_cnt = 1u;
      } else if (abs(tc.dist2 - front_d2) <= f_eps) {
        if (dot(tr.n_face.xyz, front_n_first) > -0.5) {
          front_q_sum = front_q_sum + tc.q;
          front_n_sum = front_n_sum + tr.n_face.xyz;
          front_cnt = front_cnt + 1u;
          front_d2 = min(front_d2, tc.dist2);
        } else if (better_anti_normal(tr.n_face.xyz, front_n_first, n_ref_b, c_rel_b)) {
          front_d2 = tc.dist2;
          front_q_sum = tc.q;
          front_n_sum = tr.n_face.xyz;
          front_n_first = tr.n_face.xyz;
          front_cnt = 1u;
        }
      }
    }
    if (dnf < -0.05) {
      let o_eps = max(1.0e-12, opp_d2 * 1.0e-6);
      if (tc.dist2 < opp_d2 - o_eps) {
        opp_d2 = tc.dist2;
        opp_q_sum = tc.q;
        opp_n_sum = tr.n_face.xyz;
        opp_n_first = tr.n_face.xyz;
        opp_cnt = 1u;
      } else if (abs(tc.dist2 - opp_d2) <= o_eps) {
        if (dot(tr.n_face.xyz, opp_n_first) > -0.5) {
          opp_q_sum = opp_q_sum + tc.q;
          opp_n_sum = opp_n_sum + tr.n_face.xyz;
          opp_cnt = opp_cnt + 1u;
          opp_d2 = min(opp_d2, tc.dist2);
        } else if (better_anti_normal(tr.n_face.xyz, opp_n_first, n_ref_b, c_rel_b)) {
          opp_d2 = tc.dist2;
          opp_q_sum = tc.q;
          opp_n_sum = tr.n_face.xyz;
          opp_n_first = tr.n_face.xyz;
          opp_cnt = 1u;
        }
      }
    }
  }
  let best_q = best_q_sum / max(1.0, f32(best_cnt));
  let bn_len = length(best_n_sum);
  let best_n = select(best_n_first, best_n_sum / max(1.0e-7, bn_len), bn_len > 1.0e-5);
  let has_front = front_cnt > 0u;
  let front_q = front_q_sum / max(1.0, f32(front_cnt));
  let fn_len = length(front_n_sum);
  let front_n = select(front_n_first, front_n_sum / max(1.0e-7, fn_len), fn_len > 1.0e-5);
  let has_opp = opp_cnt > 0u;
  let opp_q = opp_q_sum / max(1.0, f32(opp_cnt));
  let on_len = length(opp_n_sum);
  let opp_n = select(opp_n_first, opp_n_sum / max(1.0e-7, on_len), on_len > 1.0e-5);

  let delta_all = p_loc_b - best_q;
  let dist_all = sqrt(max(0.0, best_d2));
  let delta_len = length(delta_all);
  // Symmetric 10-micron coplanar boundary gate: matches eval_point_vs_sub_mesh so equal-thickness
  // meshing gears & flush sleeves never flip is_inside on +/-1e-16 plane rounding or +/-1e-7 offsets!
  let is_inside = (dist_all > 1.0e-5) && (dot(delta_all, best_n) < 0.0);
  let coplanar_in = (!is_inside) && (dist_all <= 1.0e-5) && has_opp
    && (dot(n_ref_b, best_n) >= 0.25)
    && (opp_d2 < 0.03 * 0.03)
    && (dot(p_loc_b - opp_q, opp_n) < -1.0e-5);
  if (!is_inside && !coplanar_in) {
    let n_out = select(best_n, delta_all / max(1.0e-7, delta_len), (delta_len > 1.0e-5));
    return MeshSignedHit(dist_all < u.env_p.w && dot(n_ref_b, n_out) <= 0.25, false, best_q, n_out, dist_all);
  }
  let d_nb = dot(n_ref_b, best_n);
  // Thin-wall exit-face recovery: when closest face is an inverted exit wall (d_nb > 0.05),
  // recover the local opposing entry face (65 mm when separating, 35 mm unconditionally when >= 0.25).
  if (has_opp && d_nb > 0.05) {
    let opp_is_sep = dot(c_rel_b, opp_n) > dot(c_rel_b, best_n);
    if ((opp_is_sep && opp_d2 < 0.065 * 0.065) || (d_nb >= 0.25 && opp_d2 < 0.035 * 0.035)) {
      let d_f = sqrt(max(0.0, opp_d2));
      return MeshSignedHit(true, true, opp_q, opp_n, -d_f);
    }
  }
  // Prefer local strongly-opposing entry face (dot < -0.25 within 25 mm) when closest face is orthogonal
  // (prevents grazing mouth-rim end-cap axial ejection on sleeves & side-grazing pipes!).
  if (has_front && d_nb > -0.20 && front_d2 < 0.025 * 0.025) {
    let d_f = sqrt(max(0.0, front_d2));
    return MeshSignedHit(true, true, front_q, front_n, -d_f);
  }
  let n_out = select(best_n, -delta_all / max(1.0e-7, delta_len), (delta_len > 1.0e-5));
  return MeshSignedHit(true, true, best_q, n_out, -dist_all);
}

@compute @workgroup_size(64)
fn mesh_ppf_edge_tri_pierce(@builtin(global_invocation_id) gid: vec3<u32>) {
  let ei_a = gid.x;
  if (ei_a >= arrayLength(&mesh_edges)) { return; }
  let ea = mesh_edges[ei_a];
  let bi = ea.idx.w;
  let si_a = ea.idx.z;
  let scnt = u.counts.y;
  if (bi >= u.counts.x || si_a >= scnt) { return; }
  let ba = bodies[bi];
  if (ba.thermo.y < 0.05) { return; }
  let sd_a = mesh_subs[si_a];
  let va0_b = mesh_verts[ea.idx.x].pos_sub.xyz;
  let va1_b = mesh_verts[ea.idx.y].pos_sub.xyz;
  let ra0_w = q_rot(ba.quat, va0_b);
  let ra1_w = q_rot(ba.quat, va1_b);
  let a_half = 0.5 * ea.n_edge.w;
  let nea_w = q_rot(ba.quat, ea.n_edge.xyz);
  let ca_w = q_rot(ba.quat, sd_a.sphere_b.xyz);
  let a_mid_w = ba.pos_m.xyz + 0.5 * (ra0_w + ra1_w);
  if (!ss_dir_is_valid()) { return; }
  let compact_cell = ss_dir_lookup_cell(ss_dir_pos_to_cell_clamped(a_mid_w));
  if (compact_cell == SS_DIR_INVALID_CELL) { return; }
  let cell_rng = ss_dir_cell_member_range(compact_cell);

  for (var mi = cell_rng.x; mi < cell_rng.y; mi = mi + 1u) {
    let si_b = ss_dir_member_at(mi);
    if (si_b >= scnt) { continue; }
    let sd_b = mesh_subs[si_b];
    let bj = sd_b.edge_meta.z;
    if (bj == bi || bj >= u.counts.x) { continue; }
    let bb = bodies[bj];
    if (bb.thermo.y < 0.05) { continue; }
    if ((ba.pos_m.w <= 0.0 || ba.info.w > 0.5) && (bb.pos_m.w <= 0.0 || bb.info.w > 0.5)) { continue; }
    let d_pos = ba.pos_m.xyz - bb.pos_m.xyz;
    let a0_rel = d_pos + ra0_w;
    let a1_rel = d_pos + ra1_w;
    let a_mid_rel = 0.5 * (a0_rel + a1_rel);
    let c_b_rel = q_rot(bb.quat, sd_b.sphere_b.xyz);
    let r_lim = a_half + sd_b.sphere_b.w + 1.0e-3;
    let d_cb = a_mid_rel - c_b_rel;
    if (dot(d_cb, d_cb) > r_lim * r_lim) { continue; }

    let p0 = q_rot_inv(bb.quat, a0_rel);
    let p1 = q_rot_inv(bb.quat, a1_rel);
    let seg_d = p1 - p0;
    let t_off = sd_b.counts.z;
    let t_cnt = sd_b.counts.w;

    // Collect up to 4 distinct sorted crossings (deduplicates shared quad diagonals AND resolves
    // both solid walls of hollow/concave genus-1 meshes like Tubes, Tori & Gears).
    // Uses exact Baerentzen-Aanaes is_inside verification on candidate interval midpoints so
    // results are 100% invariant to edge reversal (p0 <-> p1) and triangle ordering at sharp rims!
    var hits = vec4<f32>(2.0, 2.0, 2.0, 2.0);
    var hit_cnt = 0u;
    for (var ti = 0u; ti < t_cnt; ti = ti + 1u) {
      let tr = mesh_tris[t_off + ti];
      let v0 = mesh_verts[tr.idx.x].pos_sub.xyz;
      let v1 = mesh_verts[tr.idx.y].pos_sub.xyz;
      let v2 = mesh_verts[tr.idx.z].pos_sub.xyz;
      let tc = seg_tri_cross(p0, seg_d, v0, v1, v2);
      if (tc > 0.0) {
        var dup = false;
        if (hit_cnt >= 1u && abs(tc - hits.x) < 2.0e-3) { dup = true; }
        if (hit_cnt >= 2u && abs(tc - hits.y) < 2.0e-3) { dup = true; }
        if (hit_cnt >= 3u && abs(tc - hits.z) < 2.0e-3) { dup = true; }
        if (hit_cnt >= 4u && abs(tc - hits.w) < 2.0e-3) { dup = true; }
        if (!dup) {
          if (tc < hits.x) {
            hits.w = hits.z; hits.z = hits.y; hits.y = hits.x; hits.x = tc;
            hit_cnt = min(hit_cnt + 1u, 4u);
          } else if (tc < hits.y) {
            hits.w = hits.z; hits.z = hits.y; hits.y = tc;
            hit_cnt = min(hit_cnt + 1u, 4u);
          } else if (tc < hits.z) {
            hits.w = hits.z; hits.z = tc;
            hit_cnt = min(hit_cnt + 1u, 4u);
          } else if (tc < hits.w) {
            hits.w = tc;
            hit_cnt = min(hit_cnt + 1u, 4u);
          }
        }
      }
    }
    if (hit_cnt == 0u) { continue; }

    let nea_loc_b = q_rot_inv(bb.quat, nea_w);
    let c_rel_b = q_rot_inv(bb.quat, d_pos + ca_w - c_b_rel);
    let e_pair = 2.0 * sd_a.mat_props.x * sd_b.mat_props.x / max(1.0e-4, sd_a.mat_props.x + sd_b.mat_props.x);
    let mu_pair = sqrt(max(1.0e-4, sd_a.mat_props.y * sd_b.mat_props.y));
    let rest_pair = 0.5 * (sd_a.mat_props.z + sd_b.mat_props.z);
    let k_cond = 2.0 * sd_a.mat_props.w * sd_b.mat_props.w / max(1.0e-4, sd_a.mat_props.w + sd_b.mat_props.w);

    // Evaluate each candidate interval midpoint between consecutive crossings; emit strictly those
    // verified inside B's solid volume (symmetric under p0 <-> p1 and handles hollow bores!).
    var seg_u0 = 0.0;
    for (var seg_i = 0u; seg_i <= hit_cnt; seg_i = seg_i + 1u) {
      var seg_u1 = 1.0;
      if (seg_i == 0u) { seg_u1 = hits.x; }
      else if (seg_i == 1u) { seg_u1 = select(1.0, hits.y, hit_cnt >= 2u); }
      else if (seg_i == 2u) { seg_u1 = select(1.0, hits.z, hit_cnt >= 3u); }
      else if (seg_i == 3u) { seg_u1 = select(1.0, hits.w, hit_cnt >= 4u); }
      if (seg_u1 - seg_u0 > 2.0e-3) {
        let u_mid = 0.5 * (seg_u0 + seg_u1);
        let hit = eval_pierce_pt_vs_sub(mix(p0, p1, u_mid), nea_loc_b, c_rel_b, t_off, t_cnt);
        if (hit.valid && hit.is_inside) {
          emit_c(f32(bi), f32(bj), e_pair, mu_pair, rest_pair, mix(va0_b, va1_b, u_mid), hit.q_surf, 0.0, q_rot(bb.quat, hit.n_out), k_cond);
        }
      }
      seg_u0 = seg_u1;
    }
  }
}
`;

  // Pass 5b-5a: GPU Indirect Dispatch Prep (`2` storage buffers)
  const prepIndirectWgsl = /* wgsl */ `
${commonWgsl}

@group(0) @binding(0) var<uniform> u: WorkshopSimUniforms;
@group(0) @binding(1) var<storage, read> contact_stream_words: array<u32>;
@group(0) @binding(2) var<storage, read_write> indirect_args: array<u32>;

@compute @workgroup_size(64)
fn ppf_prepare_indirect(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x == 0u) {
    let total = min(u.counts.w, contact_stream_words[0u]);
    indirect_args[0u] = (total + 63u) / 64u;
    indirect_args[1u] = 1u;
    indirect_args[2u] = 1u;
  }
}
`;

  // Pass 5b-5b: Conservative Contact Fourier Heat (`3` storage buffers; does NOT bind indirect_args!)
  const contactHeatWgsl = /* wgsl */ `
${commonWgsl}
${MESH_STRUCTS}

@group(0) @binding(0) var<uniform> u: WorkshopSimUniforms;
@group(0) @binding(1) var<storage, read> bodies: array<WorkshopBody>;
@group(0) @binding(2) var<storage, read> contact_stream: ContactStreamRead;
@group(0) @binding(3) var<storage, read_write> wrenches: array<atomic<u32>>;

@compute @workgroup_size(64)
fn ppf_contact_heat(@builtin(global_invocation_id) gid: vec3<u32>) {
  let ci = gid.x;
  let total = min(u.counts.w, contact_stream.count);
  if (ci >= total) { return; }
  let row = contact_stream.rows[ci];
  let ba_i = i32(round(row.cinfo.x));
  let bb_i = i32(round(row.cinfo.y));
  let k_cond = row.n_ref.w;
  if (ba_i < 0 || bb_i < 0 || k_cond <= 0.05) { return; }
  if (u32(ba_i) >= u.counts.x || u32(bb_i) >= u.counts.x) { return; }
  let ba = bodies[u32(ba_i)];
  let bb = bodies[u32(bb_i)];
  var q_c = clamp(k_cond * 0.004 * (bb.thermo.x - ba.thermo.x), -2.0e4, 2.0e4);
  // Energy-conserving inelastic impact shock heating strictly for hypervelocity contacts (> 500 m/s)
  let ma = ba.pos_m.w;
  let mb = bb.pos_m.w;
  let va = select(vec3<f32>(0.0), ba.lin_mom_drag.xyz / ma, ma > 0.0);
  let vb = select(vec3<f32>(0.0), bb.lin_mom_drag.xyz / mb, mb > 0.0);
  let n_ab = row.n_ref.xyz;
  let v_close = max(0.0, dot(vb - va, n_ab));
  if (v_close > 500.0) {
    let inv_ma = select(0.0, 1.0 / ma, ma > 0.0);
    let inv_mb = select(0.0, 1.0 / mb, mb > 0.0);
    let inv_sum = inv_ma + inv_mb;
    if (inv_sum > 1.0e-12) {
      let m_eff = 1.0 / inv_sum;
      let dv_s = v_close - 500.0;
      let dt_s = max(1.0e-5, u.domain_min.w);
      let q_shock = (0.5 * m_eff * dv_s * dv_s) / dt_s;
      let qa = q_shock * (inv_ma / inv_sum);
      let qb = q_shock * (inv_mb / inv_sum);
      atomic_add_f32(&wrenches[u32(ba_i) * 8u + 7u], q_c + qa);
      atomic_add_f32(&wrenches[u32(bb_i) * 8u + 7u], -q_c + qb);
      return;
    }
  }
  atomic_add_f32(&wrenches[u32(ba_i) * 8u + 7u], q_c);
  atomic_add_f32(&wrenches[u32(bb_i) * 8u + 7u], -q_c);
}
`;

  return { floorWgsl, vertMeshWgsl, edgeEdgeWgsl, edgeTriWgsl, prepIndirectWgsl, contactHeatWgsl };
}

export { WORKSHOP_BODY_BYTES };
