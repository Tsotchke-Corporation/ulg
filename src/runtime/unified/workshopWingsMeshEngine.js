// Watertight Closed-Manifold Winged-Edge / Half-Edge 3D B-Rep Modeling Engine
// (`src/runtime/unified/workshopWingsMeshEngine.js`) — Wings3D-Parity CAD Substrate for ULG Workshop.
//
// Strictly first-principles geometry:
//   - Closed 2-manifold n-gon B-rep (Euler-Poincare validation, consistent outward winding,
//     hard/soft crease edges, Catmull-Clark crease weights, Virtual Mirror symmetry).
//   - Exact closed-mesh Mirtich/signed-tetrahedron volume, COM, and full 3x3 inertia tensor.
//   - Exact Baerentzen-Aanaes point-vs-mesh signed distance for physical weld continuity.
//   - Complete Wings3D Vertex / Edge / Face / Body modeling operations, Magnet soft-selection,
//     Loop/Ring/Grow/Shrink/Invert/Similar/Convert selection, and ear-clipping triangulation
//     feeding ULG's shape-agnostic GPU Mesh-PPF contact solver & exact GPU voxelizer.

import {
  buildIce9WulffPolytopeMesh,
  getSharedIce9RootNode
} from '../material/ice9CrystalCompendium.js';

export const ULG_WINGS_MESH_SCHEMA = 'ulg.workshop.wings-mesh.v1';
export const MAX_WINGS_VERTS = 2048;
export const MAX_WINGS_FACES = 2048;

export const WINGS_SELECTION_MODES = Object.freeze(['body', 'face', 'edge', 'vertex']);
export const WINGS_PRIMITIVE_KINDS = Object.freeze([
  'Cube', 'Tetrahedron', 'Octahedron', 'Icosahedron', 'Dodecahedron',
  'Cylinder', 'Sphere', 'Cone', 'Torus', 'Tube', 'Gear', 'HollowPipe', 'Wedge', 'Arch'
]);

const EPS = 1e-8;

// ---- Vector & Math Helpers ----

function vAdd(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function vSub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function vScale(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
function vDot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function vCross(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
  ];
}
function vLen(a) { return Math.hypot(a[0], a[1], a[2]); }
function vDist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
function vNorm(a, fb = [0, 1, 0]) {
  const l = Math.hypot(a[0], a[1], a[2]);
  return l > EPS ? [a[0] / l, a[1] / l, a[2] / l] : [...fb];
}
function vLerp(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
function clamp(x, lo, hi) { return Math.max(lo, Math.min(hi, Number.isFinite(x) ? x : lo)); }

export function makeEdgeKey(a, b) {
  const ia = a | 0;
  const ib = b | 0;
  return ia < ib ? `${ia}:${ib}` : `${ib}:${ia}`;
}

export function parseEdgeKey(key) {
  const parts = String(key).split(':');
  return [Number(parts[0]) | 0, Number(parts[1]) | 0];
}

function rotatePointAroundAxis(p, origin, axis, angleRad) {
  const u = vNorm(axis, [0, 1, 0]);
  const r = vSub(p, origin);
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  const ud = vDot(u, r);
  const ux = vCross(u, r);
  return [
    origin[0] + r[0] * c + ux[0] * s + u[0] * ud * (1 - c),
    origin[1] + r[1] * c + ux[1] * s + u[1] * ud * (1 - c),
    origin[2] + r[2] * c + ux[2] * s + u[2] * ud * (1 - c)
  ];
}

// ---- Canonical Mesh Constructor, Clone & Sanitizer ----

const WINGS_MAX_COORD_M = 1e25;

export function createWingsMesh({
  verts = [],
  faces = [],
  hardEdges = [],
  creases = {},
  virtualMirrorPlane = null
} = {}) {
  const cleanVerts = verts.map((v) => [
    clamp(Number(v[0]) || 0, -WINGS_MAX_COORD_M, WINGS_MAX_COORD_M),
    clamp(Number(v[1]) || 0, -WINGS_MAX_COORD_M, WINGS_MAX_COORD_M),
    clamp(Number(v[2]) || 0, -WINGS_MAX_COORD_M, WINGS_MAX_COORD_M)
  ]);
  const vCount = cleanVerts.length;
  const cleanFaces = [];
  for (let i = 0; i < faces.length; i += 1) {
    const f = faces[i];
    if (!Array.isArray(f) || f.length < 3) continue;
    const dedup = [];
    for (let j = 0; j < f.length; j += 1) {
      const vi = Math.trunc(Number(f[j]));
      if (vi < 0 || vi >= vCount) continue;
      if (dedup.length === 0 || dedup[dedup.length - 1] !== vi) dedup.push(vi);
    }
    if (dedup.length >= 3 && dedup[0] === dedup[dedup.length - 1]) dedup.pop();
    if (dedup.length >= 3) cleanFaces.push(dedup);
  }
  const hardSet = new Set();
  if (Array.isArray(hardEdges)) {
    for (const ek of hardEdges) {
      const [a, b] = parseEdgeKey(ek);
      if (a >= 0 && b >= 0 && a < vCount && b < vCount && a !== b) hardSet.add(makeEdgeKey(a, b));
    }
  }
  const cleanCreases = Object.create(null);
  if (creases && typeof creases === 'object') {
    for (const [ek, w] of Object.entries(creases)) {
      if (ek === '__proto__' || ek === 'constructor' || ek === 'prototype') continue;
      const [a, b] = parseEdgeKey(ek);
      const cw = clamp(Number(w) || 0, 0, 1);
      if (cw > 1e-4 && a >= 0 && b >= 0 && a < vCount && b < vCount && a !== b) {
        cleanCreases[makeEdgeKey(a, b)] = cw;
      }
    }
  }
  let vmp = null;
  if (virtualMirrorPlane && Array.isArray(virtualMirrorPlane.normal) && Number.isFinite(virtualMirrorPlane.d)) {
    vmp = {
      normal: vNorm(virtualMirrorPlane.normal, [1, 0, 0]),
      d: clamp(Number(virtualMirrorPlane.d), -WINGS_MAX_COORD_M, WINGS_MAX_COORD_M)
    };
  }
  const mesh = {
    schema: ULG_WINGS_MESH_SCHEMA,
    verts: cleanVerts,
    faces: cleanFaces,
    hardEdges: Array.from(hardSet),
    creases: { ...cleanCreases },
    virtualMirrorPlane: vmp
  };
  // Ensure consistent outward orientation when closed (scale-invariant threshold across 40 OOM!)
  let maxVertAbs = 1e-16;
  for (let i = 0; i < cleanVerts.length; i += 1) {
    const v = cleanVerts[i];
    const m = Math.max(Math.abs(v[0]), Math.abs(v[1]), Math.abs(v[2]));
    if (m > maxVertAbs) maxVertAbs = m;
  }
  const signedVol = computeSignedVolumeRaw(mesh);
  const volEps = 1e-12 * maxVertAbs * maxVertAbs * maxVertAbs;
  if (signedVol < -volEps) {
    for (let i = 0; i < mesh.faces.length; i += 1) {
      mesh.faces[i] = [...mesh.faces[i]].reverse();
    }
  }
  return mesh;
}

export function cloneWingsMesh(mesh) {
  if (!mesh) return null;
  return {
    schema: ULG_WINGS_MESH_SCHEMA,
    verts: mesh.verts.map((v) => [v[0], v[1], v[2]]),
    faces: mesh.faces.map((f) => [...f]),
    hardEdges: Array.isArray(mesh.hardEdges) ? [...mesh.hardEdges] : [],
    creases: mesh.creases ? { ...mesh.creases } : {},
    virtualMirrorPlane: mesh.virtualMirrorPlane
      ? { normal: [...mesh.virtualMirrorPlane.normal], d: mesh.virtualMirrorPlane.d }
      : null
  };
}

export function sanitizeWingsMesh(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  if (!Array.isArray(raw.verts) || !Array.isArray(raw.faces)) return null;
  if (raw.verts.length < 4 || raw.verts.length > MAX_WINGS_VERTS) return null;
  if (raw.faces.length < 4 || raw.faces.length > MAX_WINGS_FACES) return null;
  for (let i = 0; i < raw.verts.length; i += 1) {
    const v = raw.verts[i];
    if (!Array.isArray(v) || v.length < 3) return null;
    if (!Number.isFinite(Number(v[0])) || !Number.isFinite(Number(v[1])) || !Number.isFinite(Number(v[2]))) {
      return null;
    }
  }
  const mesh = createWingsMesh(raw);
  if (mesh.verts.length < 4 || mesh.faces.length < 4) return null;
  return compactUnusedVertices(mesh);
}

export function compactUnusedVertices(mesh) {
  const used = new Int32Array(mesh.verts.length).fill(-1);
  const newVerts = [];
  for (let fi = 0; fi < mesh.faces.length; fi += 1) {
    const f = mesh.faces[fi];
    for (let j = 0; j < f.length; j += 1) {
      const vi = f[j];
      if (used[vi] === -1) {
        used[vi] = newVerts.length;
        newVerts.push([...mesh.verts[vi]]);
      }
    }
  }
  const newFaces = [];
  for (let fi = 0; fi < mesh.faces.length; fi += 1) {
    const f = mesh.faces[fi];
    const nf = [];
    for (let j = 0; j < f.length; j += 1) {
      const nvi = used[f[j]];
      if (nf.length === 0 || nf[nf.length - 1] !== nvi) nf.push(nvi);
    }
    if (nf.length >= 3 && nf[0] === nf[nf.length - 1]) nf.pop();
    if (nf.length >= 3) newFaces.push(nf);
  }
  const newHard = [];
  for (const ek of (mesh.hardEdges || [])) {
    const [a, b] = parseEdgeKey(ek);
    const na = a >= 0 && a < used.length ? used[a] : -1;
    const nb = b >= 0 && b < used.length ? used[b] : -1;
    if (na >= 0 && nb >= 0 && na !== nb) newHard.push(makeEdgeKey(na, nb));
  }
  const newCreases = {};
  for (const [ek, w] of Object.entries(mesh.creases || {})) {
    const [a, b] = parseEdgeKey(ek);
    const na = a >= 0 && a < used.length ? used[a] : -1;
    const nb = b >= 0 && b < used.length ? used[b] : -1;
    if (na >= 0 && nb >= 0 && na !== nb) newCreases[makeEdgeKey(na, nb)] = w;
  }
  return {
    schema: ULG_WINGS_MESH_SCHEMA,
    verts: newVerts,
    faces: newFaces,
    hardEdges: Array.from(new Set(newHard)),
    creases: newCreases,
    virtualMirrorPlane: mesh.virtualMirrorPlane
      ? { normal: [...mesh.virtualMirrorPlane.normal], d: mesh.virtualMirrorPlane.d }
      : null
  };
}

// ---- Face Geometry & Ear-Clipping Triangulation ----

export function computeFaceNormalAndCenter(verts, face) {
  let cx = 0, cy = 0, cz = 0;
  const n = face.length;
  for (let i = 0; i < n; i += 1) {
    const p = verts[face[i]];
    cx += p[0]; cy += p[1]; cz += p[2];
  }
  const invN = 1 / Math.max(1, n);
  const center = [cx * invN, cy * invN, cz * invN];
  // Newell's method (exact for arbitrary non-planar & concave n-gons)
  let nx = 0, ny = 0, nz = 0;
  for (let i = 0; i < n; i += 1) {
    const p0 = verts[face[i]];
    const p1 = verts[face[(i + 1) % n]];
    nx += (p0[1] - p1[1]) * (p0[2] + p1[2]);
    ny += (p0[2] - p1[2]) * (p0[0] + p1[0]);
    nz += (p0[0] - p1[0]) * (p0[1] + p1[1]);
  }
  const area2 = Math.hypot(nx, ny, nz);
  const normal = area2 > EPS ? [nx / area2, ny / area2, nz / area2] : [0, 1, 0];
  return { center, normal, area: 0.5 * area2 };
}

function pointInTri2D(px, py, ax, ay, bx, by, cx, cy) {
  const d1 = (px - bx) * (ay - by) - (ax - bx) * (py - by);
  const d2 = (px - cx) * (by - cy) - (bx - cx) * (py - cy);
  const d3 = (px - ax) * (cy - ay) - (cx - ax) * (py - ay);
  const hasNeg = (d1 < -1e-9) || (d2 < -1e-9) || (d3 < -1e-9);
  const hasPos = (d1 > 1e-9) || (d2 > 1e-9) || (d3 > 1e-9);
  return !(hasNeg && hasPos);
}

export function triangulateFace(verts, face) {
  const n = face.length;
  if (n < 3) return [];
  if (n === 3) return [[face[0], face[1], face[2]]];
  if (n === 4) {
    // Choose diagonal that avoids fold-over & maximizes minimum interior angle
    const p0 = verts[face[0]], p1 = verts[face[1]], p2 = verts[face[2]], p3 = verts[face[3]];
    const { normal } = computeFaceNormalAndCenter(verts, face);
    const a0 = vDot(vCross(vSub(p1, p0), vSub(p2, p0)), normal);
    const a1 = vDot(vCross(vSub(p2, p0), vSub(p3, p0)), normal);
    const b0 = vDot(vCross(vSub(p1, p0), vSub(p3, p0)), normal);
    const b1 = vDot(vCross(vSub(p2, p1), vSub(p3, p1)), normal);
    const okA = a0 > -1e-10 && a1 > -1e-10;
    const okB = b0 > -1e-10 && b1 > -1e-10;
    if (okA && !okB) return [[face[0], face[1], face[2]], [face[0], face[2], face[3]]];
    if (okB && !okA) return [[face[0], face[1], face[3]], [face[1], face[2], face[3]]];
    const d02 = vDist(p0, p2);
    const d13 = vDist(p1, p3);
    if (d13 < d02) return [[face[0], face[1], face[3]], [face[1], face[2], face[3]]];
    return [[face[0], face[1], face[2]], [face[0], face[2], face[3]]];
  }

  // Project onto 2D orthonormal tangent basis of Newell normal and run ear clipping
  const { center, normal } = computeFaceNormalAndCenter(verts, face);
  const up = Math.abs(normal[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const uAxis = vNorm(vCross(up, normal), [1, 0, 0]);
  const vAxis = vCross(normal, uAxis);

  const poly = face.map((vi) => {
    const d = vSub(verts[vi], center);
    return { vi, x: vDot(d, uAxis), y: vDot(d, vAxis) };
  });

  const tris = [];
  let guard = poly.length * poly.length + 16;
  while (poly.length > 3 && guard > 0) {
    guard -= 1;
    let clipped = false;
    const m = poly.length;
    for (let i = 0; i < m; i += 1) {
      const prev = poly[(i + m - 1) % m];
      const curr = poly[i];
      const next = poly[(i + 1) % m];
      const cross2d = (curr.x - prev.x) * (next.y - prev.y) - (curr.y - prev.y) * (next.x - prev.x);
      if (cross2d <= 1e-10) continue;
      let containsAny = false;
      for (let j = 0; j < m; j += 1) {
        if (j === i || j === (i + m - 1) % m || j === (i + 1) % m) continue;
        const pt = poly[j];
        if (pointInTri2D(pt.x, pt.y, prev.x, prev.y, curr.x, curr.y, next.x, next.y)) {
          containsAny = true;
          break;
        }
      }
      if (!containsAny) {
        tris.push([prev.vi, curr.vi, next.vi]);
        poly.splice(i, 1);
        clipped = true;
        break;
      }
    }
    if (!clipped) {
      // Degenerate polygon fallback: clip sharpest available corner
      tris.push([poly[0].vi, poly[1].vi, poly[2].vi]);
      poly.splice(1, 1);
    }
  }
  if (poly.length === 3) {
    tris.push([poly[0].vi, poly[1].vi, poly[2].vi]);
  }
  return tris;
}

export function triangulateWingsMeshForCollision(mesh) {
  const verts = mesh.verts.map((v) => [v[0], v[1], v[2]]);
  const tris = [];
  const triToFace = [];
  for (let fi = 0; fi < mesh.faces.length; fi += 1) {
    const fTris = triangulateFace(verts, mesh.faces[fi]);
    for (let t = 0; t < fTris.length; t += 1) {
      const [i0, i1, i2] = fTris[t];
      if (i0 === i1 || i1 === i2 || i2 === i0) continue;
      tris.push([i0, i1, i2]);
      triToFace.push(fi);
    }
  }
  return { verts, tris, triToFace };
}

function computeSignedVolumeRaw(mesh) {
  let vol6 = 0;
  for (let fi = 0; fi < mesh.faces.length; fi += 1) {
    const fTris = triangulateFace(mesh.verts, mesh.faces[fi]);
    for (let t = 0; t < fTris.length; t += 1) {
      const p0 = mesh.verts[fTris[t][0]];
      const p1 = mesh.verts[fTris[t][1]];
      const p2 = mesh.verts[fTris[t][2]];
      vol6 += vDot(p0, vCross(p1, p2));
    }
  }
  return vol6 / 6;
}

// ---- Winged-Edge / Half-Edge Topology & Manifold Validation ----

export function buildWingedTopology(mesh) {
  const verts = mesh.verts;
  const faces = mesh.faces;
  const hardSet = new Set(mesh.hardEdges || []);
  const creases = mesh.creases || {};

  const halfEdges = [];
  const dirMap = new Map();
  const edgeMap = new Map();
  const edges = [];
  const vertFaces = Array.from({ length: verts.length }, () => []);
  const vertEdges = Array.from({ length: verts.length }, () => new Set());
  const faceHalfEdges = new Array(faces.length);
  const faceNormals = new Array(faces.length);
  const faceCenters = new Array(faces.length);
  const faceAreas = new Array(faces.length);

  let nonManifoldEdges = 0;

  for (let fi = 0; fi < faces.length; fi += 1) {
    const f = faces[fi];
    const fn = computeFaceNormalAndCenter(verts, f);
    faceNormals[fi] = fn.normal;
    faceCenters[fi] = fn.center;
    faceAreas[fi] = fn.area;

    const m = f.length;
    const baseHe = halfEdges.length;
    const fHes = new Array(m);
    for (let j = 0; j < m; j += 1) {
      const origin = f[j];
      const dest = f[(j + 1) % m];
      vertFaces[origin].push(fi);
      const ek = makeEdgeKey(origin, dest);
      let edgeRec = edgeMap.get(ek);
      if (!edgeRec) {
        edgeRec = {
          id: edges.length,
          key: ek,
          v0: Math.min(origin, dest),
          v1: Math.max(origin, dest),
          he0: -1,
          he1: -1,
          f0: -1,
          f1: -1,
          heCount: 0,
          hard: hardSet.has(ek),
          crease: Number(creases[ek]) || 0
        };
        edgeMap.set(ek, edgeRec);
        edges.push(edgeRec);
      }
      vertEdges[origin].add(ek);
      vertEdges[dest].add(ek);

      const heId = baseHe + j;
      const he = {
        id: heId,
        origin,
        dest,
        face: fi,
        next: baseHe + ((j + 1) % m),
        prev: baseHe + ((j + m - 1) % m),
        twin: -1,
        edgeId: edgeRec.id,
        edgeKey: ek
      };
      halfEdges.push(he);
      fHes[j] = heId;

      if (edgeRec.heCount === 0) {
        edgeRec.he0 = heId;
        edgeRec.f0 = fi;
      } else if (edgeRec.heCount === 1) {
        edgeRec.he1 = heId;
        edgeRec.f1 = fi;
      } else {
        nonManifoldEdges += 1;
      }
      edgeRec.heCount += 1;

      const dKey = `${origin}->${dest}`;
      const revKey = `${dest}->${origin}`;
      if (dirMap.has(dKey)) {
        nonManifoldEdges += 1;
      } else {
        dirMap.set(dKey, heId);
      }
      const twinId = dirMap.get(revKey);
      if (twinId !== undefined) {
        he.twin = twinId;
        halfEdges[twinId].twin = heId;
      }
    }
    faceHalfEdges[fi] = fHes;
  }

  let boundaryEdges = 0;
  for (let i = 0; i < edges.length; i += 1) {
    if (edges[i].heCount === 1) boundaryEdges += 1;
  }

  // Count connected components over vertices
  const visitedV = new Uint8Array(verts.length);
  let components = 0;
  for (let i = 0; i < verts.length; i += 1) {
    if (visitedV[i] || vertFaces[i].length === 0) continue;
    components += 1;
    const q = [i];
    visitedV[i] = 1;
    while (q.length > 0) {
      const cur = q.pop();
      for (const ek of vertEdges[cur]) {
        const e = edgeMap.get(ek);
        const nb = e.v0 === cur ? e.v1 : e.v0;
        if (!visitedV[nb]) {
          visitedV[nb] = 1;
          q.push(nb);
        }
      }
    }
  }

  const V = verts.length;
  const E = edges.length;
  const F = faces.length;
  const eulerChi = V - E + F;
  const isClosedManifold = boundaryEdges === 0 && nonManifoldEdges === 0 && F >= 4 && V >= 4;
  const genus = isClosedManifold && components === 1 ? Math.round((2 - eulerChi) / 2) : null;

  return {
    verts,
    faces,
    halfEdges,
    edges,
    edgeMap,
    vertFaces,
    vertEdges: vertEdges.map((s) => Array.from(s)),
    faceHalfEdges,
    faceNormals,
    faceCenters,
    faceAreas,
    V,
    E,
    F,
    eulerChi,
    genus,
    components,
    boundaryEdges,
    nonManifoldEdges,
    isClosedManifold
  };
}

// ---- Exact Closed-Mesh Signed-Tetrahedron Volume, COM & Full 3x3 Inertia Tensor ----

export function computeWingsMeshMassProperties(mesh, rhoSolid = 7850) {
  const { verts, tris } = triangulateWingsMeshForCollision(mesh);
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (let i = 0; i < verts.length; i += 1) {
    const p = verts[i];
    if (p[0] < minX) minX = p[0]; if (p[0] > maxX) maxX = p[0];
    if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1];
    if (p[2] < minZ) minZ = p[2]; if (p[2] > maxZ) maxZ = p[2];
  }
  const rawHx = 0.5 * (maxX - minX);
  const rawHy = 0.5 * (maxY - minY);
  const rawHz = 0.5 * (maxZ - minZ);
  const charScale = Math.max(
    1e-16,
    rawHx, rawHy, rawHz,
    Math.abs(minX), Math.abs(maxX),
    Math.abs(minY), Math.abs(maxY),
    Math.abs(minZ), Math.abs(maxZ)
  );
  // Preserve 0.015 m lab-scale floor for meter-scale meshes while staying exact across 1e-15..1e25 m!
  const minExt = charScale >= 0.015 ? 0.015 : Math.max(1e-16, charScale * 1e-3);
  const halfExtents = [
    Math.max(minExt, rawHx),
    Math.max(minExt, rawHy),
    Math.max(minExt, rawHz)
  ];
  const bboxCenter = [0.5 * (minX + maxX), 0.5 * (minY + maxY), 0.5 * (minZ + maxZ)];

  // Scale-normalize vertices to O(1) before tetrahedron cross-products to eliminate f64 underflow/overflow across 40 OOM
  const invS = 1 / charScale;
  const s3 = charScale * charScale * charScale;
  const s5 = s3 * charScale * charScale;

  let vol6 = 0;
  let comNumX = 0, comNumY = 0, comNumZ = 0;
  for (let t = 0; t < tris.length; t += 1) {
    const pa = verts[tris[t][0]];
    const pb = verts[tris[t][1]];
    const pc = verts[tris[t][2]];
    const a = [pa[0] * invS, pa[1] * invS, pa[2] * invS];
    const b = [pb[0] * invS, pb[1] * invS, pb[2] * invS];
    const c = [pc[0] * invS, pc[1] * invS, pc[2] * invS];
    const det = vDot(a, vCross(b, c));
    vol6 += det;
    comNumX += det * (a[0] + b[0] + c[0]);
    comNumY += det * (a[1] + b[1] + c[1]);
    comNumZ += det * (a[2] + b[2] + c[2]);
  }
  const signedVolNorm = vol6 / 6;
  const signedVol = signedVolNorm * s3;
  const volNorm = Math.max(1e-7, Math.abs(signedVolNorm));
  const vol = volNorm * s3;
  const comLocalNorm = Math.abs(vol6) > 1e-12
    ? [comNumX / (4 * vol6), comNumY / (4 * vol6), comNumZ / (4 * vol6)]
    : [bboxCenter[0] * invS, bboxCenter[1] * invS, bboxCenter[2] * invS];
  const comLocal = [comLocalNorm[0] * charScale, comLocalNorm[1] * charScale, comLocalNorm[2] * charScale];

  // Exact covariance integral C_ij = \int_V (r_i * r_j) dV over tetrahedra anchored at COM
  let cxx = 0, cyy = 0, czz = 0, cxy = 0, cxz = 0, cyz = 0;
  const signFlip = signedVolNorm < 0 ? -1 : 1;
  for (let t = 0; t < tris.length; t += 1) {
    const pa = verts[tris[t][0]];
    const pb = verts[tris[t][1]];
    const pc = verts[tris[t][2]];
    const a = [pa[0] * invS - comLocalNorm[0], pa[1] * invS - comLocalNorm[1], pa[2] * invS - comLocalNorm[2]];
    const b = [pb[0] * invS - comLocalNorm[0], pb[1] * invS - comLocalNorm[1], pb[2] * invS - comLocalNorm[2]];
    const c = [pc[0] * invS - comLocalNorm[0], pc[1] * invS - comLocalNorm[1], pc[2] * invS - comLocalNorm[2]];
    const det = signFlip * vDot(a, vCross(b, c));
    const w = det / 120;
    const ax = a[0], ay = a[1], az = a[2];
    const bx = b[0], by = b[1], bz = b[2];
    const cx = c[0], cy = c[1], cz = c[2];
    cxx += w * (2 * (ax * ax + bx * bx + cx * cx) + 2 * (ax * bx + ax * cx + bx * cx));
    cyy += w * (2 * (ay * ay + by * by + cy * cy) + 2 * (ay * by + ay * cy + by * cy));
    czz += w * (2 * (az * az + bz * bz + cz * cz) + 2 * (az * bz + az * cz + bz * cz));
    cxy += w * (2 * (ax * ay + bx * by + cx * cy) + ax * by + bx * ay + ax * cy + cx * ay + bx * cy + cx * by);
    cxz += w * (2 * (ax * az + bx * bz + cx * cz) + ax * bz + bx * az + ax * cz + cx * az + bx * cz + cx * bz);
    cyz += w * (2 * (ay * az + by * bz + cy * cz) + ay * bz + by * az + ay * cz + cy * az + by * cz + cy * bz);
  }

  const rho = Math.max(1e-3, Number(rhoSolid) || 7850);
  const mass = Math.max(1e-4 * s3, vol * rho);
  const minI = 1e-6 * s5;
  const Ixx = Math.max(minI, rho * (cyy + czz) * s5);
  const Iyy = Math.max(minI, rho * (cxx + czz) * s5);
  const Izz = Math.max(minI, rho * (cxx + cyy) * s5);
  const Ixy = -rho * cxy * s5;
  const Ixz = -rho * cxz * s5;
  const Iyz = -rho * cyz * s5;

  let boundR = minExt;
  for (let i = 0; i < verts.length; i += 1) {
    const r = vDist(verts[i], comLocal);
    if (r > boundR) boundR = r;
  }

  return {
    vol,
    signedVol,
    mass,
    comLocal,
    inertiaLocal: [Ixx, Iyy, Izz],
    inertiaTensor3x3: [
      Ixx, Ixy, Ixz,
      Ixy, Iyy, Iyz,
      Ixz, Iyz, Izz
    ],
    boundR,
    bboxMin: [minX, minY, minZ],
    bboxMax: [maxX, maxY, maxZ],
    halfExtents
  };
}

// ---- Exact CPU Baerentzen-Aanaes Signed Distance (for physical weld continuity checks) ----

function closestPointOnTri3D(p, a, b, c, nFace, nA, nB, nC, nAB, nBC, nCA) {
  const ab = vSub(b, a);
  const ac = vSub(c, a);
  const ap = vSub(p, a);
  const d1 = vDot(ab, ap);
  const d2 = vDot(ac, ap);
  if (d1 <= 0 && d2 <= 0) {
    const d = vSub(p, a);
    return { q: a, n: nA, d2: vDot(d, d) };
  }
  const bp = vSub(p, b);
  const d3 = vDot(ab, bp);
  const d4 = vDot(ac, bp);
  if (d3 >= 0 && d4 <= d3) {
    const d = vSub(p, b);
    return { q: b, n: nB, d2: vDot(d, d) };
  }
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const v = d1 / Math.max(1e-12, d1 - d3);
    const q = vAdd(a, vScale(ab, v));
    const d = vSub(p, q);
    return { q, n: nAB, d2: vDot(d, d) };
  }
  const cp = vSub(p, c);
  const d5 = vDot(ab, cp);
  const d6 = vDot(ac, cp);
  if (d6 >= 0 && d5 <= d6) {
    const d = vSub(p, c);
    return { q: c, n: nC, d2: vDot(d, d) };
  }
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const w = d2 / Math.max(1e-12, d2 - d6);
    const q = vAdd(a, vScale(ac, w));
    const d = vSub(p, q);
    return { q, n: nCA, d2: vDot(d, d) };
  }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && (d4 - d3) >= 0 && (d5 - d6) >= 0) {
    const w = (d4 - d3) / Math.max(1e-12, (d4 - d3) + (d5 - d6));
    const q = vAdd(b, vScale(vSub(c, b), w));
    const d = vSub(p, q);
    return { q, n: nBC, d2: vDot(d, d) };
  }
  const distN = vDot(ap, nFace);
  const q = vSub(p, vScale(nFace, distN));
  return { q, n: nFace, d2: distN * distN };
}

export function buildWingsSdfCache(mesh) {
  const { verts, tris } = triangulateWingsMeshForCollision(mesh);
  const vNorms = Array.from({ length: verts.length }, () => [0, 0, 0]);
  const eNorms = new Map();
  const fNorms = new Array(tris.length);

  for (let t = 0; t < tris.length; t += 1) {
    const [i0, i1, i2] = tris[t];
    const p0 = verts[i0], p1 = verts[i1], p2 = verts[i2];
    const e01 = vSub(p1, p0);
    const e02 = vSub(p2, p0);
    const e12 = vSub(p2, p1);
    const nf = vNorm(vCross(e01, e02));
    fNorms[t] = nf;
    const l01 = Math.max(EPS, vLen(e01));
    const l02 = Math.max(EPS, vLen(e02));
    const l12 = Math.max(EPS, vLen(e12));
    const a0 = Math.acos(clamp(vDot(e01, e02) / (l01 * l02), -1, 1));
    const a1 = Math.acos(clamp(-vDot(e01, e12) / (l01 * l12), -1, 1));
    const a2 = Math.max(0, Math.PI - a0 - a1);
    vNorms[i0] = vAdd(vNorms[i0], vScale(nf, a0));
    vNorms[i1] = vAdd(vNorms[i1], vScale(nf, a1));
    vNorms[i2] = vAdd(vNorms[i2], vScale(nf, a2));
    for (const [u, v] of [[i0, i1], [i1, i2], [i2, i0]]) {
      const k = makeEdgeKey(u, v);
      const prev = eNorms.get(k);
      eNorms.set(k, prev ? vAdd(prev, nf) : [...nf]);
    }
  }
  for (let i = 0; i < vNorms.length; i += 1) vNorms[i] = vNorm(vNorms[i]);
  for (const [k, n] of eNorms.entries()) eNorms.set(k, vNorm(n));

  const triData = tris.map(([i0, i1, i2], t) => ({
    a: verts[i0], b: verts[i1], c: verts[i2],
    nf: fNorms[t],
    nA: vNorms[i0], nB: vNorms[i1], nC: vNorms[i2],
    nAB: eNorms.get(makeEdgeKey(i0, i1)) || fNorms[t],
    nBC: eNorms.get(makeEdgeKey(i1, i2)) || fNorms[t],
    nCA: eNorms.get(makeEdgeKey(i2, i0)) || fNorms[t]
  }));
  return { verts, triData };
}

export function wingsMeshLocalSignedDistance(mesh, pLocal, cache = null) {
  const sdf = cache || buildWingsSdfCache(mesh);
  let bestD2 = Infinity;
  let bestQ = [0, 0, 0];
  let bestN = [0, 1, 0];
  for (let t = 0; t < sdf.triData.length; t += 1) {
    const td = sdf.triData[t];
    const hit = closestPointOnTri3D(
      pLocal, td.a, td.b, td.c, td.nf, td.nA, td.nB, td.nC, td.nAB, td.nBC, td.nCA
    );
    if (hit.d2 < bestD2) {
      bestD2 = hit.d2;
      bestQ = hit.q;
      bestN = hit.n;
    }
  }
  const sign = vDot(vSub(pLocal, bestQ), bestN) < 0 ? -1 : 1;
  return sign * Math.sqrt(Math.max(0, bestD2));
}

// ---- Render Geometry & Sub-Element Overlay Buffers ----

export function buildWingsRenderBuffers(mesh) {
  const topo = buildWingedTopology(mesh);
  const hardSet = new Set(mesh.hardEdges || []);
  const posArr = [];
  const nrmArr = [];
  const idxArr = [];
  const triToFace = [];

  // Per-(vertex, face) smooth-group normal (flood-fill across non-hard incident edges)
  const vertexNormalsForFace = new Map();
  for (let vi = 0; vi < topo.verts.length; vi += 1) {
    const incFaces = topo.vertFaces[vi];
    if (incFaces.length === 0) continue;
    // Build adjacency among incident faces across soft edges meeting at vi
    const visited = new Set();
    for (const startFi of incFaces) {
      if (visited.has(startFi)) continue;
      const group = [];
      const stack = [startFi];
      visited.add(startFi);
      while (stack.length > 0) {
        const fi = stack.pop();
        group.push(fi);
        const fHes = topo.faceHalfEdges[fi];
        for (const heId of fHes) {
          const he = topo.halfEdges[heId];
          if (he.origin !== vi && he.dest !== vi) continue;
          if (hardSet.has(he.edgeKey)) continue;
          if (he.twin >= 0) {
            const nf = topo.halfEdges[he.twin].face;
            if (!visited.has(nf)) {
              visited.add(nf);
              stack.push(nf);
            }
          }
        }
      }
      let nx = 0, ny = 0, nz = 0;
      for (const fi of group) {
        const fn = topo.faceNormals[fi];
        const w = Math.max(1e-6, topo.faceAreas[fi]);
        nx += fn[0] * w; ny += fn[1] * w; nz += fn[2] * w;
      }
      const nrm = vNorm([nx, ny, nz], topo.faceNormals[startFi]);
      for (const fi of group) {
        vertexNormalsForFace.set(`${vi}:${fi}`, nrm);
      }
    }
  }

  for (let fi = 0; fi < topo.faces.length; fi += 1) {
    const face = topo.faces[fi];
    const baseOut = posArr.length / 3;
    const localToOut = new Map();
    for (let j = 0; j < face.length; j += 1) {
      const vi = face[j];
      const p = topo.verts[vi];
      const nrm = vertexNormalsForFace.get(`${vi}:${fi}`) || topo.faceNormals[fi];
      localToOut.set(vi, baseOut + j);
      posArr.push(p[0], p[1], p[2]);
      nrmArr.push(nrm[0], nrm[1], nrm[2]);
    }
    const fTris = triangulateFace(topo.verts, face);
    for (let t = 0; t < fTris.length; t += 1) {
      idxArr.push(localToOut.get(fTris[t][0]), localToOut.get(fTris[t][1]), localToOut.get(fTris[t][2]));
      triToFace.push(fi);
    }
  }

  // Interleaved pos+norm vertex buffer matching ulgWorkshopRenderer (6 floats/vert)
  const vCount = posArr.length / 3;
  const interleaved = new Float32Array(vCount * 6);
  for (let i = 0; i < vCount; i += 1) {
    interleaved[i * 6 + 0] = posArr[i * 3 + 0];
    interleaved[i * 6 + 1] = posArr[i * 3 + 1];
    interleaved[i * 6 + 2] = posArr[i * 3 + 2];
    interleaved[i * 6 + 3] = nrmArr[i * 3 + 0];
    interleaved[i * 6 + 4] = nrmArr[i * 3 + 1];
    interleaved[i * 6 + 5] = nrmArr[i * 3 + 2];
  }

  const wireEdges = [];
  const hardEdgeLines = [];
  for (let i = 0; i < topo.edges.length; i += 1) {
    const e = topo.edges[i];
    const p0 = topo.verts[e.v0];
    const p1 = topo.verts[e.v1];
    wireEdges.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2]);
    if (e.hard) hardEdgeLines.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2]);
  }

  return {
    verts: interleaved,
    indices: new Uint32Array(idxArr),
    indexCount: idxArr.length,
    triToFace,
    wireSegments: new Float32Array(wireEdges),
    hardEdgeSegments: new Float32Array(hardEdgeLines),
    topology: topo
  };
}

// ---- Exact 3D Raycasting for Body / Face / Edge / Vertex ----

function rayTriHit(orig, dir, a, b, c) {
  const e1 = vSub(b, a);
  const e2 = vSub(c, a);
  const h = vCross(dir, e2);
  const det = vDot(e1, h);
  if (Math.abs(det) < 1e-9) return null;
  const inv = 1 / det;
  const s = vSub(orig, a);
  const u = inv * vDot(s, h);
  if (u < -1e-4 || u > 1 + 1e-4) return null;
  const q = vCross(s, e1);
  const v = inv * vDot(dir, q);
  if (v < -1e-4 || u + v > 1 + 1e-4) return null;
  const t = inv * vDot(e2, q);
  if (t <= 1e-4) return null;
  return { t, point: vAdd(orig, vScale(dir, t)), frontFacing: det > 0 };
}

function raySegmentClosestDist(orig, dir, a, b) {
  const u = dir;
  const v = vSub(b, a);
  const w = vSub(orig, a);
  const aDot = vDot(u, u);
  const bDot = vDot(u, v);
  const cDot = vDot(v, v);
  const dDot = vDot(u, w);
  const eDot = vDot(v, w);
  const denom = aDot * cDot - bDot * bDot;
  let sc, tc;
  if (denom < 1e-10) {
    sc = 0;
    tc = cDot > 1e-10 ? clamp(eDot / cDot, 0, 1) : 0;
  } else {
    sc = Math.max(0, (bDot * eDot - cDot * dDot) / denom);
    tc = clamp((aDot * eDot - bDot * dDot) / denom, 0, 1);
    sc = Math.max(0, (bDot * tc - dDot) / Math.max(1e-10, aDot));
  }
  const pRay = vAdd(orig, vScale(u, sc));
  const pSeg = vAdd(a, vScale(v, tc));
  return { dist: vDist(pRay, pSeg), rayT: sc, segT: tc, point: pSeg };
}

export function raycastWingsMeshLocal(mesh, rayOrigLocal, rayDirLocal, mode = 'face', pickRadiusM = 0.035) {
  const dir = vNorm(rayDirLocal, [0, 0, -1]);
  const topo = buildWingedTopology(mesh);
  let bestFaceHit = null;
  for (let fi = 0; fi < topo.faces.length; fi += 1) {
    const fTris = triangulateFace(topo.verts, topo.faces[fi]);
    for (let t = 0; t < fTris.length; t += 1) {
      const hit = rayTriHit(rayOrigLocal, dir, topo.verts[fTris[t][0]], topo.verts[fTris[t][1]], topo.verts[fTris[t][2]]);
      if (hit && (!bestFaceHit || hit.t < bestFaceHit.t)) {
        bestFaceHit = {
          mode: 'face',
          faceIdx: fi,
          t: hit.t,
          point: hit.point,
          normal: topo.faceNormals[fi]
        };
      }
    }
  }

  if (mode === 'body' || mode === 'face') {
    return bestFaceHit ? { ...bestFaceHit, mode } : null;
  }

  const maxVisibleT = bestFaceHit ? bestFaceHit.t + pickRadiusM * 2.5 : Infinity;

  if (mode === 'vertex') {
    let bestV = null;
    for (let vi = 0; vi < topo.verts.length; vi += 1) {
      const p = topo.verts[vi];
      const w = vSub(p, rayOrigLocal);
      const t = vDot(w, dir);
      if (t <= 1e-4 || t > maxVisibleT) continue;
      const closest = vAdd(rayOrigLocal, vScale(dir, t));
      const d = vDist(p, closest);
      const tol = Math.max(pickRadiusM, t * 0.025);
      if (d <= tol && (!bestV || d < bestV.dist - 1e-4 || (Math.abs(d - bestV.dist) < 1e-4 && t < bestV.t))) {
        bestV = { mode: 'vertex', vertIdx: vi, t, dist: d, point: p };
      }
    }
    return bestV;
  }

  if (mode === 'edge') {
    let bestE = null;
    for (let ei = 0; ei < topo.edges.length; ei += 1) {
      const e = topo.edges[ei];
      const res = raySegmentClosestDist(rayOrigLocal, dir, topo.verts[e.v0], topo.verts[e.v1]);
      if (res.rayT <= 1e-4 || res.rayT > maxVisibleT) continue;
      const tol = Math.max(pickRadiusM * 0.85, res.rayT * 0.02);
      if (res.dist <= tol && (!bestE || res.dist < bestE.dist - 1e-4 || (Math.abs(res.dist - bestE.dist) < 1e-4 && res.rayT < bestE.t))) {
        bestE = { mode: 'edge', edgeKey: e.key, edgeIdx: ei, t: res.rayT, dist: res.dist, point: res.point };
      }
    }
    return bestE;
  }
  return bestFaceHit;
}

/**
 * Gravity Sketch + Wings3D proximity Grab-Sphere picker in mesh-local space.
 * Finds the closest vertex, edge, or face within `radiusM` of a 3D controller tip.
 */
export function pickWingsSubElementByPointLocal(mesh, ptLocal, mode = 'vertex', radiusM = 0.16) {
  if (!mesh || !Array.isArray(ptLocal) || ptLocal.length < 3) return null;
  const r = Math.max(0.02, Number(radiusM) || 0.16);
  const topo = buildWingedTopology(mesh);
  if (mode === 'vertex') {
    let best = null;
    for (let vi = 0; vi < topo.verts.length; vi += 1) {
      const d = vDist(topo.verts[vi], ptLocal);
      if (d <= r && (!best || d < best.dist)) {
        best = { mode: 'vertex', vertIdx: vi, dist: d, point: topo.verts[vi] };
      }
    }
    return best;
  }
  if (mode === 'edge') {
    let best = null;
    for (let ei = 0; ei < topo.edges.length; ei += 1) {
      const e = topo.edges[ei];
      const a = topo.verts[e.v0];
      const b = topo.verts[e.v1];
      const ab = vSub(b, a);
      const abLen2 = vDot(ab, ab);
      const t = abLen2 > 1e-12 ? Math.max(0, Math.min(1, vDot(vSub(ptLocal, a), ab) / abLen2)) : 0;
      const closest = vAdd(a, vScale(ab, t));
      const d = vDist(closest, ptLocal);
      if (d <= r && (!best || d < best.dist)) {
        best = { mode: 'edge', edgeKey: e.key, edgeIdx: ei, dist: d, point: closest };
      }
    }
    return best;
  }
  if (mode === 'face') {
    let best = null;
    for (let fi = 0; fi < topo.faces.length; fi += 1) {
      const c = topo.faceCenters[fi];
      const d = vDist(c, ptLocal);
      if (d <= r * 1.25 && (!best || d < best.dist)) {
        best = { mode: 'face', faceIdx: fi, dist: d, point: c, normal: topo.faceNormals[fi] };
      }
    }
    return best;
  }
  return null;
}

// ---- Complete Wings3D Primitives + Workshop Primitive Converter ----

export function createWingsPrimitive(kind = 'Cube', params = {}) {
  const sx = Math.max(0.015, Number(params.sx ?? params.scale?.[0] ?? 0.16));
  const sy = Math.max(0.015, Number(params.sy ?? params.scale?.[1] ?? 0.16));
  const sz = Math.max(0.015, Number(params.sz ?? params.scale?.[2] ?? 0.16));
  const seg = Math.max(3, Math.min(48, Math.round(Number(params.segments) || 16)));

  if (kind === 'Tetrahedron') {
    const r = (sx + sy + sz) / 3;
    const s = r / Math.sqrt(3);
    const verts = [[s, s, s], [s, -s, -s], [-s, s, -s], [-s, -s, s]];
    const faces = [[0, 2, 1], [0, 1, 3], [0, 3, 2], [1, 2, 3]];
    return wingsBodyAutoSmooth(createWingsMesh({ verts, faces }), 45).mesh;
  }

  if (kind === 'Octahedron') {
    const verts = [
      [0, sy, 0], [sx, 0, 0], [0, 0, sz], [-sx, 0, 0], [0, 0, -sz], [0, -sy, 0]
    ];
    const faces = [
      [0, 2, 1], [0, 3, 2], [0, 4, 3], [0, 1, 4],
      [5, 1, 2], [5, 2, 3], [5, 3, 4], [5, 4, 1]
    ];
    return wingsBodyAutoSmooth(createWingsMesh({ verts, faces }), 45).mesh;
  }

  if (kind === 'Icosahedron') {
    const phi = (1 + Math.sqrt(5)) * 0.5;
    const raw = [
      [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
      [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
      [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]
    ];
    const inv = 1 / Math.hypot(1, phi);
    const verts = raw.map(([x, y, z]) => [x * inv * sx, y * inv * sy, z * inv * sz]);
    const faces = [
      [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
      [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
      [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
      [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]
    ];
    return wingsBodyAutoSmooth(createWingsMesh({ verts, faces }), 45).mesh;
  }

  if (kind === 'Dodecahedron') {
    // Dual of icosahedron: 20 verts (face centroids of icosahedron), 12 regular pentagons
    const ico = createWingsPrimitive('Icosahedron', { sx, sy, sz });
    const topo = buildWingedTopology(ico);
    const verts = topo.faceCenters.map((c) => {
      const n = vNorm(c);
      return [n[0] * sx, n[1] * sy, n[2] * sz];
    });
    const faces = [];
    for (let vi = 0; vi < topo.verts.length; vi += 1) {
      const vDir = vNorm(topo.verts[vi]);
      const up = Math.abs(vDir[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      const uA = vNorm(vCross(up, vDir));
      const vA = vCross(vDir, uA);
      const ring = [...topo.vertFaces[vi]].sort((fa, fb) => {
        const ca = topo.faceCenters[fa];
        const cb = topo.faceCenters[fb];
        return Math.atan2(vDot(ca, vA), vDot(ca, uA)) - Math.atan2(vDot(cb, vA), vDot(cb, uA));
      });
      faces.push(ring);
    }
    return wingsBodyAutoSmooth(createWingsMesh({ verts, faces }), 45).mesh;
  }

  if (kind === 'Cylinder') {
    const r = 0.5 * (sx + sz);
    const nSeg = Math.max(6, Math.min(32, seg));
    const verts = [];
    for (let i = 0; i < nSeg; i += 1) {
      const a = (i / nSeg) * Math.PI * 2;
      verts.push([Math.sin(a) * r, sy, Math.cos(a) * r]);
    }
    for (let i = 0; i < nSeg; i += 1) {
      const a = (i / nSeg) * Math.PI * 2;
      verts.push([Math.sin(a) * r, -sy, Math.cos(a) * r]);
    }
    const faces = [];
    const topFace = [];
    const botFace = [];
    for (let i = 0; i < nSeg; i += 1) {
      const ni = (i + 1) % nSeg;
      topFace.push(i);
      botFace.push(nSeg + (nSeg - 1 - i));
      faces.push([i, nSeg + i, nSeg + ni, ni]);
    }
    faces.push(topFace, botFace);
    return wingsBodyAutoSmooth(createWingsMesh({ verts, faces }), 48).mesh;
  }

  if (kind === 'Cone') {
    const r = 0.5 * (sx + sz);
    const nSeg = Math.max(6, Math.min(32, seg));
    const verts = [[0, sy, 0]];
    for (let i = 0; i < nSeg; i += 1) {
      const a = (i / nSeg) * Math.PI * 2;
      verts.push([Math.sin(a) * r, -sy, Math.cos(a) * r]);
    }
    const faces = [];
    const base = [];
    for (let i = 0; i < nSeg; i += 1) {
      const ni = (i + 1) % nSeg;
      faces.push([0, 1 + i, 1 + ni]);
      base.push(1 + (nSeg - 1 - i));
    }
    faces.push(base);
    return wingsBodyAutoSmooth(createWingsMesh({ verts, faces }), 48).mesh;
  }

  if (kind === 'Sphere') {
    const r = Math.max(0.015, (sx + sy + sz) / 3);
    const uSeg = Math.max(8, Math.min(24, seg));
    const vSeg = Math.max(6, Math.min(16, Math.round(uSeg * 0.65)));
    const verts = [[0, r, 0]];
    for (let j = 1; j < vSeg; j += 1) {
      const phi = (j / vSeg) * Math.PI;
      const sp = Math.sin(phi), cp = Math.cos(phi);
      for (let i = 0; i < uSeg; i += 1) {
        const th = (i / uSeg) * Math.PI * 2;
        verts.push([Math.sin(th) * sp * r, cp * r, Math.cos(th) * sp * r]);
      }
    }
    const botIdx = verts.length;
    verts.push([0, -r, 0]);
    const faces = [];
    for (let i = 0; i < uSeg; i += 1) {
      const ni = (i + 1) % uSeg;
      faces.push([0, 1 + i, 1 + ni]);
    }
    for (let j = 0; j < vSeg - 2; j += 1) {
      const rowA = 1 + j * uSeg;
      const rowB = 1 + (j + 1) * uSeg;
      for (let i = 0; i < uSeg; i += 1) {
        const ni = (i + 1) % uSeg;
        faces.push([rowA + i, rowB + i, rowB + ni, rowA + ni]);
      }
    }
    const lastRow = 1 + (vSeg - 2) * uSeg;
    for (let i = 0; i < uSeg; i += 1) {
      const ni = (i + 1) % uSeg;
      faces.push([lastRow + i, botIdx, lastRow + ni]);
    }
    return createWingsMesh({ verts, faces });
  }

  if (kind === 'Tube' || kind === 'HollowPipe') {
    const rOut = 0.5 * (sx + sz);
    const ratio = clamp(Number(params.innerRadiusRatio ?? 0.65), 0.18, 0.90);
    const rIn = Math.max(0.004, rOut * ratio);
    const nSeg = Math.max(8, Math.min(32, seg));
    const verts = [];
    for (let i = 0; i < nSeg; i += 1) {
      const a = (i / nSeg) * Math.PI * 2;
      verts.push([Math.sin(a) * rOut, sy, Math.cos(a) * rOut]);
    }
    for (let i = 0; i < nSeg; i += 1) {
      const a = (i / nSeg) * Math.PI * 2;
      verts.push([Math.sin(a) * rOut, -sy, Math.cos(a) * rOut]);
    }
    for (let i = 0; i < nSeg; i += 1) {
      const a = (i / nSeg) * Math.PI * 2;
      verts.push([Math.sin(a) * rIn, sy, Math.cos(a) * rIn]);
    }
    for (let i = 0; i < nSeg; i += 1) {
      const a = (i / nSeg) * Math.PI * 2;
      verts.push([Math.sin(a) * rIn, -sy, Math.cos(a) * rIn]);
    }
    const to = 0, bo = nSeg, ti = nSeg * 2, bi = nSeg * 3;
    const faces = [];
    for (let i = 0; i < nSeg; i += 1) {
      const ni = (i + 1) % nSeg;
      faces.push([to + i, bo + i, bo + ni, to + ni]);
      faces.push([ti + i, ti + ni, bi + ni, bi + i]);
      faces.push([to + i, to + ni, ti + ni, ti + i]);
      faces.push([bo + i, bi + i, bi + ni, bo + ni]);
    }
    return wingsBodyAutoSmooth(createWingsMesh({ verts, faces }), 48).mesh;
  }

  if (kind === 'Torus') {
    const rOut = 0.5 * (sx + sz);
    const rMaj = Math.max(0.02, rOut * 0.72);
    const rMin = Math.max(0.012, Math.min(sy, rOut * 0.28));
    const radSeg = Math.max(8, Math.min(28, seg));
    const tubSeg = Math.max(6, Math.min(16, Math.round(seg * 0.65)));
    const verts = [];
    for (let i = 0; i < radSeg; i += 1) {
      const u = (i / radSeg) * Math.PI * 2;
      const cu = Math.cos(u), su = Math.sin(u);
      for (let j = 0; j < tubSeg; j += 1) {
        const th = (j / tubSeg) * Math.PI * 2;
        const rr = rMaj + rMin * Math.cos(th);
        verts.push([rr * cu, rMin * Math.sin(th), rr * su]);
      }
    }
    const faces = [];
    for (let i = 0; i < radSeg; i += 1) {
      const ni = (i + 1) % radSeg;
      for (let j = 0; j < tubSeg; j += 1) {
        const nj = (j + 1) % tubSeg;
        faces.push([i * tubSeg + j, i * tubSeg + nj, ni * tubSeg + nj, ni * tubSeg + j]);
      }
    }
    return createWingsMesh({ verts, faces });
  }

  if (kind === 'Gear') {
    const teeth = Math.max(6, Math.min(24, Math.round(Number(params.teeth) || 12)));
    const rOut = 0.5 * (sx + sz);
    const rRoot = rOut * 0.78;
    const pts = teeth * 4;
    const verts = [];
    for (const y of [sy, -sy]) {
      for (let i = 0; i < pts; i += 1) {
        const a = (i / pts) * Math.PI * 2;
        const m = i % 4;
        const r = (m === 1 || m === 2) ? rOut : rRoot;
        verts.push([Math.sin(a) * r, y, Math.cos(a) * r]);
      }
    }
    const topF = [];
    const botF = [];
    const faces = [];
    for (let i = 0; i < pts; i += 1) {
      const ni = (i + 1) % pts;
      topF.push(i);
      botF.push(pts + (pts - 1 - i));
      faces.push([i, pts + i, pts + ni, ni]);
    }
    faces.push(topF, botF);
    return wingsBodyAutoSmooth(createWingsMesh({ verts, faces }), 45).mesh;
  }

  if (kind === 'Wedge') {
    const verts = [
      [-sx, -sy, sz], [sx, -sy, sz], [sx, -sy, -sz], [-sx, -sy, -sz],
      [-sx, sy, -sz], [sx, sy, -sz]
    ];
    const faces = [
      [0, 3, 2, 1], // bottom
      [3, 4, 5, 2], // back
      [0, 1, 5, 4], // ramp
      [0, 4, 3],    // left
      [1, 2, 5]     // right
    ];
    return wingsBodyAutoSmooth(createWingsMesh({ verts, faces }), 45).mesh;
  }

  if (kind === 'Arch') {
    // Watertight C-arch created by building a box, subdividing, and bridging an opening!
    const cube = createWingsPrimitive('Cube', { sx, sy, sz });
    const inset = wingsFaceInset(cube, [0, 1], 0.42, true).mesh;
    const f0 = inset.faces.length - 2;
    const f1 = inset.faces.length - 1;
    // Find the two newly created center faces (on +Z and -Z)
    const topo = buildWingedTopology(inset);
    let posZ = -1, negZ = -1;
    for (let fi = 0; fi < topo.faces.length; fi += 1) {
      if (topo.faceNormals[fi][2] > 0.9 && Math.abs(topo.faceCenters[fi][0]) < 1e-4 && Math.abs(topo.faceCenters[fi][1]) < 1e-4) posZ = fi;
      if (topo.faceNormals[fi][2] < -0.9 && Math.abs(topo.faceCenters[fi][0]) < 1e-4 && Math.abs(topo.faceCenters[fi][1]) < 1e-4) negZ = fi;
    }
    if (posZ >= 0 && negZ >= 0) {
      return wingsBodyAutoSmooth(wingsFaceBridge(inset, [posZ, negZ]).mesh, 45).mesh;
    }
    return wingsBodyAutoSmooth(inset, 45).mesh;
  }

  // Default: Cube (6 quads, outward CCW)
  const verts = [
    [-sx, -sy, sz], [sx, -sy, sz], [sx, sy, sz], [-sx, sy, sz],
    [-sx, -sy, -sz], [sx, -sy, -sz], [sx, sy, -sz], [-sx, sy, -sz]
  ];
  const faces = [
    [0, 1, 2, 3], // +Z front
    [5, 4, 7, 6], // -Z back
    [1, 5, 6, 2], // +X right
    [4, 0, 3, 7], // -X left
    [3, 2, 6, 7], // +Y top
    [4, 5, 1, 0]  // -Y bottom
  ];
  return wingsBodyAutoSmooth(createWingsMesh({ verts, faces }), 45).mesh;
}

/**
 * Compile any canonical Ice9 Root-Node crystal polytope (Wulff `{hkl}` half-space
 * intersection, kinetic Bismuth hopper terraces, hexagonal graphite platelets,
 * quartz prisms, diamond octahedra, Ice Ih/IX/VII habits, rocksalt/fluorite/spinel)
 * directly into a watertight closed-manifold Wings3D `CustomMesh` scaled cleanly to
 * `radiusM` across the full 40-OOM Schroeder Scale Atlas (`10^-15 m .. 10^+25 m`).
 */
export function createWingsMeshFromIce9Polytope(structureOrId = 'diamond-A4', {
  radiusM = 0.14
} = {}) {
  const root = getSharedIce9RootNode();
  const structure = typeof structureOrId === 'string'
    ? (root.getStructure(structureOrId) || root.getStructure('diamond-A4'))
    : structureOrId;
  const safeRadius = clamp(Number(radiusM) || 0.14, 1e-16, WINGS_MAX_COORD_M);
  if (!structure) {
    return createWingsPrimitive('Octahedron', { radius: safeRadius });
  }
  const raw = buildIce9WulffPolytopeMesh(structure, { scale: 1.0 });
  const vData = raw.vertices;
  const stride = raw.vertexStrideFloats || 12;
  const vCount = raw.vertexCount || 0;
  if (vCount < 12) {
    return createWingsPrimitive('Octahedron', { radius: safeRadius });
  }

  // Weld coincident triangle vertices with spatial quantization so the Wulff/hopper
  // polytope forms an exact shared-vertex watertight closed 2-manifold Wings3D B-rep!
  const quant = 1e4;
  const vertMap = new Map();
  const weldedVerts = [];
  const rawTris = [];
  const triNormals = [];
  let maxR = 1e-6;
  const getOrAddVert = (x, y, z) => {
    const key = `${Math.round(x * quant)},${Math.round(y * quant)},${Math.round(z * quant)}`;
    const hit = vertMap.get(key);
    if (hit !== undefined) return hit;
    const idx = weldedVerts.length;
    weldedVerts.push([x, y, z]);
    const r = Math.hypot(x, y, z);
    if (r > maxR) maxR = r;
    vertMap.set(key, idx);
    return idx;
  };

  for (let i = 0; i + 2 < vCount; i += 3) {
    const o0 = i * stride;
    const o1 = (i + 1) * stride;
    const o2 = (i + 2) * stride;
    const i0 = getOrAddVert(vData[o0], vData[o0 + 1], vData[o0 + 2]);
    const i1 = getOrAddVert(vData[o1], vData[o1 + 1], vData[o1 + 2]);
    const i2 = getOrAddVert(vData[o2], vData[o2 + 1], vData[o2 + 2]);
    if (i0 === i1 || i1 === i2 || i2 === i0) continue;
    const p0 = weldedVerts[i0];
    const p1 = weldedVerts[i1];
    const p2 = weldedVerts[i2];
    const c = vCross(vSub(p1, p0), vSub(p2, p0));
    const cl = vLen(c);
    if (cl < 1e-9) continue;
    rawTris.push([i0, i1, i2]);
    triNormals.push([c[0] / cl, c[1] / cl, c[2] / cl]);
  }
  if (weldedVerts.length < 4 || rawTris.length < 4) {
    return createWingsPrimitive('Octahedron', { radius: safeRadius });
  }

  // Mark crisp crystallographic facet dihedral seams (angle > ~18 deg) as Wings3D hard edges
  const edgeFaceNormals = new Map();
  for (let fi = 0; fi < rawTris.length; fi += 1) {
    const f = rawTris[fi];
    const n = triNormals[fi];
    for (let k = 0; k < 3; k += 1) {
      const ek = makeEdgeKey(f[k], f[(k + 1) % 3]);
      const arr = edgeFaceNormals.get(ek);
      if (arr) arr.push(n);
      else edgeFaceNormals.set(ek, [n]);
    }
  }
  const hardEdges = [];
  for (const [ek, ns] of edgeFaceNormals.entries()) {
    if (ns.length === 2 && vDot(ns[0], ns[1]) < 0.95) {
      hardEdges.push(ek);
    }
  }

  const scaleToRadius = safeRadius / maxR;
  const scaledVerts = weldedVerts.map((v) => [
    v[0] * scaleToRadius,
    v[1] * scaleToRadius,
    v[2] * scaleToRadius
  ]);
  return compactUnusedVertices(createWingsMesh({
    verts: scaledVerts,
    faces: rawTris,
    hardEdges
  }));
}

export function convertWorkshopPartToWingsMesh(part) {
  if (!part) return createWingsPrimitive('Cube');
  if (part.shape === 'CustomMesh' && part.customMesh) {
    return cloneWingsMesh(part.customMesh);
  }
  const [sx, sy, sz] = part.scale || [0.14, 0.14, 0.14];
  if (part.shape === 'Blade') {
    const mesh = createWingsPrimitive('Cube', { sx, sy, sz });
    const c = Math.cos(0.45), s = Math.sin(0.45);
    mesh.verts = mesh.verts.map(([x, y, z]) => [x * c - z * s, y, x * s + z * c]);
    return mesh;
  }
  const map = {
    Box: 'Cube', Cylinder: 'Cylinder', Sphere: 'Sphere',
    Tube: 'Tube', Cone: 'Cone', Torus: 'Torus', Gear: 'Gear'
  };
  return createWingsPrimitive(map[part.shape] || 'Cube', {
    sx, sy, sz,
    innerRadiusRatio: part.innerRadiusRatio,
    teeth: part.teeth,
    segments: part.shape === 'Tube' || part.shape === 'Cylinder' ? 20 : 16
  });
}

// ---- Wings3D Selection Tools (Loop, Ring, Grow, Shrink, Invert, Similar, Convert) ----

export function wingsSelectEdgeLoop(mesh, seedEdgeKeys = []) {
  const topo = buildWingedTopology(mesh);
  const selected = new Set(seedEdgeKeys.filter((k) => topo.edgeMap.has(k)));
  const queue = Array.from(selected);

  const stepAcrossVertex = (edgeKey, viaVert) => {
    const inc = topo.vertEdges[viaVert] || [];
    if (inc.length !== 4) return null; // Classic Wings3D quad-valence-4 loop continuation
    const e = topo.edgeMap.get(edgeKey);
    const adjFaces = new Set([e.f0, e.f1].filter((f) => f >= 0));
    for (const candKey of inc) {
      if (candKey === edgeKey) continue;
      const ce = topo.edgeMap.get(candKey);
      if (!adjFaces.has(ce.f0) && !adjFaces.has(ce.f1)) {
        return candKey;
      }
    }
    return null;
  };

  while (queue.length > 0) {
    const ek = queue.pop();
    const e = topo.edgeMap.get(ek);
    if (!e) continue;
    for (const v of [e.v0, e.v1]) {
      const nextKey = stepAcrossVertex(ek, v);
      if (nextKey && !selected.has(nextKey)) {
        selected.add(nextKey);
        queue.push(nextKey);
      }
    }
  }
  return Array.from(selected);
}

export function wingsSelectEdgeRing(mesh, seedEdgeKeys = []) {
  const topo = buildWingedTopology(mesh);
  const selected = new Set(seedEdgeKeys.filter((k) => topo.edgeMap.has(k)));
  const queue = Array.from(selected);

  while (queue.length > 0) {
    const ek = queue.pop();
    const e = topo.edgeMap.get(ek);
    if (!e) continue;
    for (const heId of [e.he0, e.he1]) {
      if (heId < 0) continue;
      const he = topo.halfEdges[heId];
      const f = topo.faces[he.face];
      if (!f || f.length !== 4) continue;
      const oppHe = topo.halfEdges[topo.halfEdges[he.next].next];
      if (oppHe && !selected.has(oppHe.edgeKey)) {
        selected.add(oppHe.edgeKey);
        queue.push(oppHe.edgeKey);
      }
    }
  }
  return Array.from(selected);
}

export function wingsConvertSelection(mesh, fromMode, toMode, selection = []) {
  const topo = buildWingedTopology(mesh);
  if (fromMode === toMode) return [...selection];
  if (toMode === 'body') return selection.length > 0 ? [0] : [];
  if (fromMode === 'body') {
    if (toMode === 'vertex') return topo.verts.map((_, i) => i);
    if (toMode === 'edge') return topo.edges.map((e) => e.key);
    if (toMode === 'face') return topo.faces.map((_, i) => i);
    return [];
  }

  // First collect involved vertices
  const vSet = new Set();
  if (fromMode === 'vertex') {
    for (const vi of selection) if (vi >= 0 && vi < topo.verts.length) vSet.add(vi);
  } else if (fromMode === 'edge') {
    for (const ek of selection) {
      const e = topo.edgeMap.get(ek);
      if (e) { vSet.add(e.v0); vSet.add(e.v1); }
    }
  } else if (fromMode === 'face') {
    for (const fi of selection) {
      const f = topo.faces[fi];
      if (f) for (const vi of f) vSet.add(vi);
    }
  }

  if (toMode === 'vertex') return Array.from(vSet);
  if (toMode === 'edge') {
    const out = [];
    for (const e of topo.edges) {
      if (vSet.has(e.v0) && vSet.has(e.v1)) out.push(e.key);
    }
    return out;
  }
  if (toMode === 'face') {
    const out = [];
    for (let fi = 0; fi < topo.faces.length; fi += 1) {
      if (topo.faces[fi].every((vi) => vSet.has(vi))) out.push(fi);
    }
    return out;
  }
  return [];
}

export function wingsGrowSelection(mesh, mode, selection = []) {
  const topo = buildWingedTopology(mesh);
  if (mode === 'vertex') {
    const out = new Set(selection);
    for (const vi of selection) {
      for (const ek of (topo.vertEdges[vi] || [])) {
        const e = topo.edgeMap.get(ek);
        if (e) { out.add(e.v0); out.add(e.v1); }
      }
    }
    return Array.from(out);
  }
  if (mode === 'edge') {
    const out = new Set(selection);
    for (const ek of selection) {
      const e = topo.edgeMap.get(ek);
      if (!e) continue;
      for (const nb of [...(topo.vertEdges[e.v0] || []), ...(topo.vertEdges[e.v1] || [])]) out.add(nb);
    }
    return Array.from(out);
  }
  if (mode === 'face') {
    const out = new Set(selection);
    for (const fi of selection) {
      const f = topo.faces[fi];
      if (!f) continue;
      for (const vi of f) {
        for (const nf of topo.vertFaces[vi]) out.add(nf);
      }
    }
    return Array.from(out);
  }
  return [...selection];
}

export function wingsShrinkSelection(mesh, mode, selection = []) {
  const topo = buildWingedTopology(mesh);
  const sel = new Set(selection);
  if (mode === 'vertex') {
    return selection.filter((vi) => (topo.vertEdges[vi] || []).every((ek) => {
      const e = topo.edgeMap.get(ek);
      return e && sel.has(e.v0) && sel.has(e.v1);
    }));
  }
  if (mode === 'edge') {
    return selection.filter((ek) => {
      const e = topo.edgeMap.get(ek);
      if (!e) return false;
      const v0All = (topo.vertEdges[e.v0] || []).some((k) => k !== ek && sel.has(k));
      const v1All = (topo.vertEdges[e.v1] || []).some((k) => k !== ek && sel.has(k));
      return v0All && v1All;
    });
  }
  if (mode === 'face') {
    return selection.filter((fi) => (topo.faceHalfEdges[fi] || []).every((heId) => {
      const tw = topo.halfEdges[heId].twin;
      return tw >= 0 && sel.has(topo.halfEdges[tw].face);
    }));
  }
  return [...selection];
}

export function wingsInvertSelection(mesh, mode, selection = []) {
  const topo = buildWingedTopology(mesh);
  const sel = new Set(selection);
  if (mode === 'vertex') return topo.verts.map((_, i) => i).filter((i) => !sel.has(i));
  if (mode === 'edge') return topo.edges.map((e) => e.key).filter((k) => !sel.has(k));
  if (mode === 'face') return topo.faces.map((_, i) => i).filter((i) => !sel.has(i));
  return selection.length > 0 ? [] : [0];
}

export function wingsSelectSimilar(mesh, mode, selection = []) {
  const topo = buildWingedTopology(mesh);
  if (selection.length === 0) return [];
  if (mode === 'face') {
    const refAreas = selection.map((fi) => topo.faceAreas[fi] || 0);
    const refLens = selection.map((fi) => topo.faces[fi]?.length || 0);
    return topo.faces.map((f, fi) => fi).filter((fi) => {
      const a = topo.faceAreas[fi];
      const len = topo.faces[fi].length;
      return refAreas.some((ra, idx) => refLens[idx] === len && Math.abs(a - ra) <= Math.max(1e-4, ra * 0.08));
    });
  }
  if (mode === 'edge') {
    const refLens = selection.map((ek) => {
      const e = topo.edgeMap.get(ek);
      return e ? vDist(topo.verts[e.v0], topo.verts[e.v1]) : 0;
    });
    return topo.edges.filter((e) => {
      const l = vDist(topo.verts[e.v0], topo.verts[e.v1]);
      return refLens.some((rl) => Math.abs(l - rl) <= Math.max(1e-4, rl * 0.08));
    }).map((e) => e.key);
  }
  if (mode === 'vertex') {
    const refVal = new Set(selection.map((vi) => (topo.vertEdges[vi] || []).length));
    return topo.verts.map((_, vi) => vi).filter((vi) => refVal.has((topo.vertEdges[vi] || []).length));
  }
  return [...selection];
}

// ---- Shared Transform + Magnet Soft-Selection (`wings_magnet.erl` exact 4 falloff curves) ----

export const WINGS_MAGNET_PROFILES = Object.freeze(['dome', 'bell', 'straight', 'spike']);

export function evaluateWingsMagnetFalloff(dist, radius, profile = 'bell') {
  if (dist <= 0) return 1;
  if (radius <= EPS || dist >= radius) return 0;
  const t = dist / radius;
  const u = 1 - t;
  if (profile === 'straight') return u;
  if (profile === 'dome') return Math.sin(u * Math.PI * 0.5);
  if (profile === 'spike') return u * u;
  // Bell: sin^2((1 - t) * pi / 2) === 0.5 * (1 + cos(pi * t))
  return 0.5 * (1 + Math.cos(Math.PI * t));
}

function magnetFalloff(dist, radius, profile = 'bell') {
  return evaluateWingsMagnetFalloff(dist, radius, profile);
}

function collectSelectionVerticesAndNormal(topo, mode, selection) {
  const vSet = new Set();
  let nSum = [0, 0, 0];
  if (mode === 'body' || selection.length === 0) {
    for (let i = 0; i < topo.verts.length; i += 1) vSet.add(i);
    nSum = [0, 1, 0];
  } else if (mode === 'vertex') {
    for (const vi of selection) {
      if (vi < 0 || vi >= topo.verts.length) continue;
      vSet.add(vi);
      for (const fi of topo.vertFaces[vi]) nSum = vAdd(nSum, topo.faceNormals[fi]);
    }
  } else if (mode === 'edge') {
    for (const ek of selection) {
      const e = topo.edgeMap.get(ek);
      if (!e) continue;
      vSet.add(e.v0); vSet.add(e.v1);
      if (e.f0 >= 0) nSum = vAdd(nSum, topo.faceNormals[e.f0]);
      if (e.f1 >= 0) nSum = vAdd(nSum, topo.faceNormals[e.f1]);
    }
  } else if (mode === 'face') {
    for (const fi of selection) {
      const f = topo.faces[fi];
      if (!f) continue;
      for (const vi of f) vSet.add(vi);
      nSum = vAdd(nSum, topo.faceNormals[fi]);
    }
  }
  const verts = Array.from(vSet);
  let center = [0, 0, 0];
  for (const vi of verts) center = vAdd(center, topo.verts[vi]);
  if (verts.length > 0) center = vScale(center, 1 / verts.length);
  return { verts, center, normal: vNorm(nSum, [0, 1, 0]) };
}

function resolveAxisVec(axis, normal) {
  if (axis === 'x' || axis === 'X') return [1, 0, 0];
  if (axis === 'y' || axis === 'Y') return [0, 1, 0];
  if (axis === 'z' || axis === 'Z') return [0, 0, 1];
  if (Array.isArray(axis) && axis.length === 3) return vNorm(axis, normal);
  return normal;
}

export function wingsTransformSelection(mesh, {
  mode = 'face',
  selection = [],
  op = 'move',          // 'move' | 'rotate' | 'scale' | 'scale_radial'
  axis = 'normal',      // 'normal' | 'x' | 'y' | 'z' | 'uniform' | [nx,ny,nz]
  amount = 0,           // meters for move, radians for rotate, delta-scale (1+amount) for scale
  deltaVec = null,      // optional free 3D vector for 'move'
  magnet = null         // { enabled, radius, profile: 'bell'|'dome'|'straight'|'spike' }
} = {}) {
  const out = cloneWingsMesh(mesh);
  const topo = buildWingedTopology(out);
  const { verts: selVerts, center, normal } = collectSelectionVerticesAndNormal(topo, mode, selection);
  if (selVerts.length === 0) return { mesh: out, selection, mode, description: 'Transform (empty)' };

  const weights = new Float32Array(out.verts.length);
  for (const vi of selVerts) weights[vi] = 1.0;

  if (magnet && magnet.enabled && Number(magnet.radius) > 1e-4) {
    const rad = Number(magnet.radius);
    const prof = magnet.profile || 'bell';
    for (let vi = 0; vi < out.verts.length; vi += 1) {
      if (weights[vi] >= 1) continue;
      let minD = Infinity;
      for (let j = 0; j < selVerts.length; j += 1) {
        const d = vDist(out.verts[vi], out.verts[selVerts[j]]);
        if (d < minD) minD = d;
      }
      if (minD < rad) weights[vi] = magnetFalloff(minD, rad, prof);
    }
  }

  const axisVec = resolveAxisVec(axis, normal);

  for (let vi = 0; vi < out.verts.length; vi += 1) {
    const w = weights[vi];
    if (w <= 1e-5) continue;
    const p = out.verts[vi];
    if (op === 'move') {
      const dv = Array.isArray(deltaVec)
        ? vScale(deltaVec, w)
        : vScale(axisVec, amount * w);
      out.verts[vi] = vAdd(p, dv);
    } else if (op === 'rotate') {
      out.verts[vi] = rotatePointAroundAxis(p, center, axisVec, amount * w);
    } else if (op === 'scale') {
      const s = Math.max(0.05, 1 + amount * w);
      const r = vSub(p, center);
      if (axis === 'uniform' || axis === 'free') {
        out.verts[vi] = vAdd(center, vScale(r, s));
      } else {
        const proj = vDot(r, axisVec);
        out.verts[vi] = vAdd(p, vScale(axisVec, proj * (s - 1)));
      }
    } else if (op === 'scale_radial') {
      const s = Math.max(0.05, 1 + amount * w);
      const r = vSub(p, center);
      const along = vScale(axisVec, vDot(r, axisVec));
      const perp = vSub(r, along);
      out.verts[vi] = vAdd(center, vAdd(along, vScale(perp, s)));
    }
  }

  return { mesh: out, selection: [...selection], mode, description: `${op} (${axis})` };
}

// ---- FACE OPERATIONS ----

export function wingsFaceExtrude(mesh, faceIds = [], amount = 0.08, axis = 'normal') {
  const out = cloneWingsMesh(mesh);
  const validFaces = Array.from(new Set(faceIds)).filter((fi) => fi >= 0 && fi < out.faces.length);
  if (validFaces.length === 0) return { mesh: out, selection: [], mode: 'face', description: 'Extrude' };

  const topo = buildWingedTopology(out);
  const newSel = [];

  for (const fi of validFaces) {
    const f = out.faces[fi];
    const dir = resolveAxisVec(axis, topo.faceNormals[fi]);
    const dv = vScale(dir, amount);
    const m = f.length;
    const newVerts = new Array(m);
    for (let j = 0; j < m; j += 1) {
      newVerts[j] = out.verts.length;
      out.verts.push(vAdd(out.verts[f[j]], dv));
    }
    // Replace original face with extruded cap
    out.faces[fi] = newVerts;
    newSel.push(fi);
    // Add watertight quad side walls preserving CCW outward winding
    for (let j = 0; j < m; j += 1) {
      const nj = (j + 1) % m;
      out.faces.push([f[j], f[nj], newVerts[nj], newVerts[j]]);
    }
  }
  return { mesh: out, selection: newSel, mode: 'face', description: 'Face Extrude' };
}

export function wingsFaceExtrudeRegion(mesh, faceIds = [], amount = 0.08, axis = 'normal') {
  const out = cloneWingsMesh(mesh);
  const selSet = new Set(faceIds.filter((fi) => fi >= 0 && fi < out.faces.length));
  if (selSet.size === 0) return { mesh: out, selection: [], mode: 'face', description: 'Extrude Region' };
  const topo = buildWingedTopology(out);

  // Average region normal
  let nAvg = [0, 0, 0];
  for (const fi of selSet) nAvg = vAdd(nAvg, topo.faceNormals[fi]);
  const dir = resolveAxisVec(axis, vNorm(nAvg, [0, 1, 0]));
  const dv = vScale(dir, amount);

  // Find boundary half-edges (selected face on one side, unselected face on twin side)
  const boundaryHes = [];
  const regionVerts = new Set();
  for (const fi of selSet) {
    for (const vi of topo.faces[fi]) regionVerts.add(vi);
    for (const heId of topo.faceHalfEdges[fi]) {
      const he = topo.halfEdges[heId];
      const twinFace = he.twin >= 0 ? topo.halfEdges[he.twin].face : -1;
      if (twinFace < 0 || !selSet.has(twinFace)) {
        boundaryHes.push(he);
      }
    }
  }
  // If entire closed shell is selected, simply translate!
  if (boundaryHes.length === 0) {
    for (const vi of regionVerts) out.verts[vi] = vAdd(out.verts[vi], dv);
    return { mesh: out, selection: Array.from(selSet), mode: 'face', description: 'Extrude Region' };
  }

  // Duplicate boundary vertices; interior-only vertices move in-place
  const boundaryVerts = new Set();
  for (const he of boundaryHes) { boundaryVerts.add(he.origin); boundaryVerts.add(he.dest); }
  const vRemap = new Map();
  for (const vi of regionVerts) {
    if (boundaryVerts.has(vi)) {
      const nvi = out.verts.length;
      out.verts.push(vAdd(out.verts[vi], dv));
      vRemap.set(vi, nvi);
    } else {
      out.verts[vi] = vAdd(out.verts[vi], dv);
      vRemap.set(vi, vi);
    }
  }
  for (const fi of selSet) {
    out.faces[fi] = out.faces[fi].map((vi) => vRemap.get(vi));
  }
  for (const he of boundaryHes) {
    const a = he.origin;
    const b = he.dest;
    const na = vRemap.get(a);
    const nb = vRemap.get(b);
    out.faces.push([a, b, nb, na]);
  }
  return { mesh: out, selection: Array.from(selSet), mode: 'face', description: 'Extrude Region' };
}

export function wingsFaceInset(mesh, faceIds = [], insetFrac = 0.25, individual = true) {
  const frac = clamp(insetFrac, 0.04, 0.92);
  const out = cloneWingsMesh(mesh);
  const validFaces = Array.from(new Set(faceIds)).filter((fi) => fi >= 0 && fi < out.faces.length);
  if (validFaces.length === 0) return { mesh: out, selection: [], mode: 'face', description: 'Inset' };

  if (individual || validFaces.length === 1) {
    const topo = buildWingedTopology(out);
    const newSel = [];
    for (const fi of validFaces) {
      const f = out.faces[fi];
      const c = topo.faceCenters[fi];
      const m = f.length;
      const inner = new Array(m);
      for (let j = 0; j < m; j += 1) {
        inner[j] = out.verts.length;
        out.verts.push(vLerp(out.verts[f[j]], c, frac));
      }
      out.faces[fi] = inner;
      newSel.push(fi);
      for (let j = 0; j < m; j += 1) {
        const nj = (j + 1) % m;
        out.faces.push([f[j], f[nj], inner[nj], inner[j]]);
      }
    }
    return { mesh: out, selection: newSel, mode: 'face', description: 'Face Inset' };
  }

  // Region inset: extrude region 0 distance then scale boundary toward centroid
  const ext = wingsFaceExtrudeRegion(out, validFaces, 0);
  const topo = buildWingedTopology(ext.mesh);
  const selVerts = new Set();
  for (const fi of ext.selection) for (const vi of ext.mesh.faces[fi]) selVerts.add(vi);
  let c = [0, 0, 0];
  for (const vi of selVerts) c = vAdd(c, ext.mesh.verts[vi]);
  c = vScale(c, 1 / Math.max(1, selVerts.size));
  for (const vi of selVerts) ext.mesh.verts[vi] = vLerp(ext.mesh.verts[vi], c, frac);
  return { mesh: ext.mesh, selection: ext.selection, mode: 'face', description: 'Face Inset Region' };
}

export function wingsFaceBevel(mesh, faceIds = [], amount = 0.03) {
  const ins = wingsFaceInset(mesh, faceIds, clamp(amount * 5, 0.08, 0.65), false);
  const res = wingsTransformSelection(ins.mesh, {
    mode: 'face',
    selection: ins.selection,
    op: 'move',
    axis: 'normal',
    amount
  });
  return { mesh: res.mesh, selection: ins.selection, mode: 'face', description: 'Face Bevel' };
}

export function wingsFaceBump(mesh, faceIds = [], amount = 0.05) {
  const ext = wingsFaceExtrudeRegion(mesh, faceIds, 0);
  const res = wingsTransformSelection(ext.mesh, {
    mode: 'face',
    selection: ext.selection,
    op: 'move',
    axis: 'normal',
    amount
  });
  return { mesh: res.mesh, selection: ext.selection, mode: 'face', description: 'Face Bump' };
}

export function wingsFaceLift(mesh, faceIds = [], pivotEdgeKey = null, angleRad = Math.PI / 6) {
  const validFaces = Array.from(new Set(faceIds)).filter((fi) => fi >= 0 && fi < mesh.faces.length);
  if (validFaces.length === 0) return { mesh: cloneWingsMesh(mesh), selection: [], mode: 'face', description: 'Lift' };
  const ext = wingsFaceExtrudeRegion(mesh, validFaces, 0);
  const topo = buildWingedTopology(ext.mesh);
  let a, b;
  if (pivotEdgeKey && topo.edgeMap.has(pivotEdgeKey)) {
    const e = topo.edgeMap.get(pivotEdgeKey);
    a = ext.mesh.verts[e.v0];
    b = ext.mesh.verts[e.v1];
  } else {
    const f = ext.mesh.faces[ext.selection[0]];
    a = ext.mesh.verts[f[0]];
    b = ext.mesh.verts[f[1]];
  }
  const axis = vNorm(vSub(b, a), [1, 0, 0]);
  const selVerts = new Set();
  for (const fi of ext.selection) for (const vi of ext.mesh.faces[fi]) selVerts.add(vi);
  for (const vi of selVerts) {
    ext.mesh.verts[vi] = rotatePointAroundAxis(ext.mesh.verts[vi], a, axis, angleRad);
  }
  return { mesh: ext.mesh, selection: ext.selection, mode: 'face', description: 'Face Lift' };
}

export function wingsFaceFlatten(mesh, faceIds = [], axis = 'normal') {
  const out = cloneWingsMesh(mesh);
  const topo = buildWingedTopology(out);
  const { verts, center, normal } = collectSelectionVerticesAndNormal(topo, 'face', faceIds);
  const ax = resolveAxisVec(axis, normal);
  for (const vi of verts) {
    const r = vSub(out.verts[vi], center);
    out.verts[vi] = vSub(out.verts[vi], vScale(ax, vDot(r, ax)));
  }
  return { mesh: out, selection: [...faceIds], mode: 'face', description: 'Face Flatten' };
}

export function wingsFaceBridge(mesh, faceIds = []) {
  const unique = Array.from(new Set(faceIds)).filter((fi) => fi >= 0 && fi < mesh.faces.length);
  if (unique.length !== 2) {
    return { mesh: cloneWingsMesh(mesh), selection: unique, mode: 'face', description: 'Bridge (requires 2 faces)' };
  }
  const out = cloneWingsMesh(mesh);
  const [fAIdx, fBIdx] = unique[0] < unique[1] ? [unique[0], unique[1]] : [unique[1], unique[0]];
  let fA = [...out.faces[fAIdx]];
  let fB = [...out.faces[fBIdx]];
  if (fA.length !== fB.length) {
    // Subdivide shorter face's longest edges until vertex counts match!
    const padFace = (targetFi, targetLen) => {
      while (out.faces[targetFi].length < targetLen) {
        const f = out.faces[targetFi];
        let bestJ = 0, bestL = -1;
        for (let j = 0; j < f.length; j += 1) {
          const l = vDist(out.verts[f[j]], out.verts[f[(j + 1) % f.length]]);
          if (l > bestL) { bestL = l; bestJ = j; }
        }
        const u = f[bestJ];
        const v = f[(bestJ + 1) % f.length];
        const midIdx = out.verts.length;
        out.verts.push(vLerp(out.verts[u], out.verts[v], 0.5));
        // Insert midpoint into every face sharing edge (u, v) to keep watertight!
        for (let fi = 0; fi < out.faces.length; fi += 1) {
          const cf = out.faces[fi];
          for (let k = 0; k < cf.length; k += 1) {
            const nk = (k + 1) % cf.length;
            if ((cf[k] === u && cf[nk] === v) || (cf[k] === v && cf[nk] === u)) {
              cf.splice(k + 1, 0, midIdx);
              break;
            }
          }
        }
      }
    };
    const target = Math.max(fA.length, fB.length);
    padFace(fAIdx, target);
    padFace(fBIdx, target);
    fA = [...out.faces[fAIdx]];
    fB = [...out.faces[fBIdx]];
  }

  const n = fA.length;
  // Reverse fB so its loop runs opposite to fA (matching outward normal across tunnel walls!)
  const fBRev = [...fB].reverse();
  let bestShift = 0;
  let bestDist2 = Infinity;
  for (let shift = 0; shift < n; shift += 1) {
    let sum2 = 0;
    for (let i = 0; i < n; i += 1) {
      const d = vSub(out.verts[fA[i]], out.verts[fBRev[(i + shift) % n]]);
      sum2 += vDot(d, d);
    }
    if (sum2 < bestDist2) {
      bestDist2 = sum2;
      bestShift = shift;
    }
  }

  // Delete the 2 bridged end faces (higher index first)
  out.faces.splice(fBIdx, 1);
  out.faces.splice(fAIdx, 1);

  // Emit n watertight quad tunnel walls
  const newWallIds = [];
  for (let i = 0; i < n; i += 1) {
    const ni = (i + 1) % n;
    const a0 = fA[i];
    const a1 = fA[ni];
    const b0 = fBRev[(i + bestShift) % n];
    const b1 = fBRev[(ni + bestShift) % n];
    newWallIds.push(out.faces.length);
    // Outward normal of tunnel points INTO the hole (away from solid interior): [a0, a1, b1, b0]
    out.faces.push([a0, a1, b1, b0]);
  }
  return { mesh: compactUnusedVertices(out), selection: newWallIds, mode: 'face', description: 'Face Bridge' };
}

export function wingsFaceIntrude(mesh, faceIds = [], thickness = 0.03) {
  // Wings3D signature Intrude: hollows solid body into thick-walled shell open at selected faces!
  const selSet = new Set(faceIds.filter((fi) => fi >= 0 && fi < mesh.faces.length));
  if (selSet.size === 0 || selSet.size === mesh.faces.length) {
    return wingsBodyHollow(mesh, thickness);
  }
  const out = cloneWingsMesh(mesh);
  const topo = buildWingedTopology(out);
  const t = Math.max(0.004, Math.abs(thickness));

  // Vertex outward normals for inward shell offset
  const vNorms = topo.verts.map((_, vi) => {
    let s = [0, 0, 0];
    for (const fi of topo.vertFaces[vi]) s = vAdd(s, topo.faceNormals[fi]);
    return vNorm(s, [0, 1, 0]);
  });

  // Find boundary half-edges of the opening (unselected face -> selected face)
  const openingHes = [];
  for (const fi of selSet) {
    for (const heId of topo.faceHalfEdges[fi]) {
      const he = topo.halfEdges[heId];
      const twF = he.twin >= 0 ? topo.halfEdges[he.twin].face : -1;
      if (twF >= 0 && !selSet.has(twF)) openingHes.push(he);
    }
  }

  // Create inner copy of every vertex used by UNSELECTED faces
  const innerMap = new Map();
  const keptFaces = [];
  for (let fi = 0; fi < topo.faces.length; fi += 1) {
    if (selSet.has(fi)) continue;
    keptFaces.push([...topo.faces[fi]]);
    for (const vi of topo.faces[fi]) {
      if (!innerMap.has(vi)) {
        const nvi = out.verts.length;
        out.verts.push(vSub(out.verts[vi], vScale(vNorms[vi], t)));
        innerMap.set(vi, nvi);
      }
    }
  }

  // Add inverted inner shell faces
  const innerFaces = [];
  for (let fi = 0; fi < topo.faces.length; fi += 1) {
    if (selSet.has(fi)) continue;
    innerFaces.push([...topo.faces[fi]].reverse().map((vi) => innerMap.get(vi)));
  }

  // Bridge rim around opening half-edges with watertight quads
  const rimFaces = [];
  for (const he of openingHes) {
    const a = he.origin;
    const b = he.dest;
    const ia = innerMap.get(a);
    const ib = innerMap.get(b);
    if (ia !== undefined && ib !== undefined) {
      rimFaces.push([a, b, ib, ia]);
    }
  }

  out.faces = [...keptFaces, ...innerFaces, ...rimFaces];
  const clean = compactUnusedVertices(out);
  return { mesh: clean, selection: [], mode: 'face', description: 'Face Intrude' };
}

export function wingsFaceDissolve(mesh, faceIds = []) {
  const selSet = new Set(faceIds.filter((fi) => fi >= 0 && fi < mesh.faces.length));
  if (selSet.size < 2) return { mesh: cloneWingsMesh(mesh), selection: [...faceIds], mode: 'face', description: 'Face Dissolve' };
  const topo = buildWingedTopology(mesh);
  const internalEdges = [];
  for (const e of topo.edges) {
    if (selSet.has(e.f0) && selSet.has(e.f1)) internalEdges.push(e.key);
  }
  const res = wingsEdgeDissolve(mesh, internalEdges);
  return { mesh: res.mesh, selection: [], mode: 'face', description: 'Face Dissolve' };
}

export function wingsFaceCollapse(mesh, faceIds = []) {
  const valid = Array.from(new Set(faceIds)).filter((fi) => fi >= 0 && fi < mesh.faces.length);
  if (valid.length === 0) return { mesh: cloneWingsMesh(mesh), selection: [], mode: 'vertex', description: 'Face Collapse' };
  let cur = cloneWingsMesh(mesh);
  const newVerts = [];
  // Collapse in descending order by welding each face's vertices to its centroid
  const groups = valid.map((fi) => [...cur.faces[fi]]);
  for (const verts of groups) {
    const res = wingsVertexWeld(cur, verts, Infinity);
    cur = res.mesh;
    if (res.selection.length > 0) newVerts.push(res.selection[0]);
  }
  return { mesh: cur, selection: newVerts, mode: 'vertex', description: 'Face Collapse' };
}

export function wingsFaceTessellate(mesh, faceIds = [], kind = 'tri') {
  const out = cloneWingsMesh(mesh);
  const selSet = new Set(faceIds.filter((fi) => fi >= 0 && fi < out.faces.length));
  if (selSet.size === 0) return { mesh: out, selection: [], mode: 'face', description: 'Tessellate' };

  if (kind === 'tri') {
    const nextFaces = [];
    const nextSel = [];
    for (let fi = 0; fi < out.faces.length; fi += 1) {
      if (!selSet.has(fi)) {
        nextFaces.push(out.faces[fi]);
      } else {
        const tris = triangulateFace(out.verts, out.faces[fi]);
        for (const t of tris) {
          nextSel.push(nextFaces.length);
          nextFaces.push(t);
        }
      }
    }
    out.faces = nextFaces;
    return { mesh: out, selection: nextSel, mode: 'face', description: 'Tessellate Tri' };
  }

  // Quad tessellation (face center + split shared edges keeping adjacent faces watertight!)
  const edgeMid = new Map();
  const getMid = (u, v) => {
    const k = makeEdgeKey(u, v);
    if (!edgeMid.has(k)) {
      const idx = out.verts.length;
      out.verts.push(vLerp(out.verts[u], out.verts[v], 0.5));
      edgeMid.set(k, idx);
    }
    return edgeMid.get(k);
  };
  for (const fi of selSet) {
    const f = out.faces[fi];
    for (let j = 0; j < f.length; j += 1) getMid(f[j], f[(j + 1) % f.length]);
  }

  const nextFaces = [];
  const nextSel = [];
  for (let fi = 0; fi < out.faces.length; fi += 1) {
    const f = out.faces[fi];
    if (selSet.has(fi)) {
      const { center } = computeFaceNormalAndCenter(out.verts, f);
      const ci = out.verts.length;
      out.verts.push(center);
      const m = f.length;
      for (let j = 0; j < m; j += 1) {
        const vCurr = f[j];
        const mPrev = edgeMid.get(makeEdgeKey(f[(j + m - 1) % m], vCurr));
        const mNext = edgeMid.get(makeEdgeKey(vCurr, f[(j + 1) % m]));
        nextSel.push(nextFaces.length);
        nextFaces.push([mPrev, vCurr, mNext, ci]);
      }
    } else {
      // Insert any split midpoints on boundary of adjacent unselected faces to preserve watertightness
      const nf = [];
      for (let j = 0; j < f.length; j += 1) {
        const u = f[j], v = f[(j + 1) % f.length];
        nf.push(u);
        const mid = edgeMid.get(makeEdgeKey(u, v));
        if (mid !== undefined) nf.push(mid);
      }
      nextFaces.push(nf);
    }
  }
  out.faces = nextFaces;
  return { mesh: out, selection: nextSel, mode: 'face', description: 'Tessellate Quad' };
}

export function wingsFaceMirror(mesh, faceIds = []) {
  const fi = faceIds.find((idx) => idx >= 0 && idx < mesh.faces.length);
  if (fi === undefined) return { mesh: cloneWingsMesh(mesh), selection: [], mode: 'body', description: 'Face Mirror' };
  const out = cloneWingsMesh(mesh);
  const { center, normal } = computeFaceNormalAndCenter(out.verts, out.faces[fi]);
  const planeD = vDot(normal, center);
  const seamSet = new Set(out.faces[fi]);

  // Project seam vertices strictly onto mirror plane
  for (const vi of seamSet) {
    const d = vDot(out.verts[vi], normal) - planeD;
    out.verts[vi] = vSub(out.verts[vi], vScale(normal, d));
  }

  const mirrorMap = new Map();
  const origVertCount = out.verts.length;
  for (let vi = 0; vi < origVertCount; vi += 1) {
    if (seamSet.has(vi)) {
      mirrorMap.set(vi, vi);
    } else {
      const d = vDot(out.verts[vi], normal) - planeD;
      const nvi = out.verts.length;
      out.verts.push(vSub(out.verts[vi], vScale(normal, 2 * d)));
      mirrorMap.set(vi, nvi);
    }
  }

  const nextFaces = [];
  for (let i = 0; i < out.faces.length; i += 1) {
    if (i === fi) continue; // Remove interior seam face!
    nextFaces.push([...out.faces[i]]);
    // Mirrored copy has reversed winding to preserve outward normal!
    nextFaces.push([...out.faces[i]].reverse().map((vi) => mirrorMap.get(vi)));
  }
  out.faces = nextFaces;
  return { mesh: compactUnusedVertices(out), selection: [0], mode: 'body', description: 'Face Mirror' };
}

// ---- EDGE OPERATIONS ----

export function wingsEdgeCut(mesh, edgeKeys = [], segments = 2) {
  const nSeg = Math.max(2, Math.min(12, Math.round(segments)));
  const out = cloneWingsMesh(mesh);
  const topo = buildWingedTopology(out);
  const validKeys = Array.from(new Set(edgeKeys)).filter((k) => topo.edgeMap.has(k));
  if (validKeys.length === 0) return { mesh: out, selection: [], mode: 'vertex', description: 'Edge Cut' };

  const cutMap = new Map(); // edgeKey -> { v0, v1, mids: [...] }
  const createdVerts = [];
  for (const ek of validKeys) {
    const e = topo.edgeMap.get(ek);
    const p0 = out.verts[e.v0];
    const p1 = out.verts[e.v1];
    const mids = [];
    for (let s = 1; s < nSeg; s += 1) {
      const idx = out.verts.length;
      out.verts.push(vLerp(p0, p1, s / nSeg));
      mids.push(idx);
      createdVerts.push(idx);
    }
    cutMap.set(ek, { v0: e.v0, v1: e.v1, mids });
  }

  // Insert cut vertices into every face touching a cut edge
  for (let fi = 0; fi < out.faces.length; fi += 1) {
    const f = out.faces[fi];
    const nf = [];
    for (let j = 0; j < f.length; j += 1) {
      const a = f[j];
      const b = f[(j + 1) % f.length];
      nf.push(a);
      const rec = cutMap.get(makeEdgeKey(a, b));
      if (rec) {
        if (a === rec.v0) {
          for (let k = 0; k < rec.mids.length; k += 1) nf.push(rec.mids[k]);
        } else {
          for (let k = rec.mids.length - 1; k >= 0; k -= 1) nf.push(rec.mids[k]);
        }
      }
    }
    out.faces[fi] = nf;
  }

  return { mesh: out, selection: createdVerts, mode: 'vertex', description: `Edge Cut (${nSeg})` };
}

export function wingsEdgeConnect(mesh, edgeKeys = [], tFrac = 0.5) {
  const frac = clamp(tFrac, 0.05, 0.95);
  const out = cloneWingsMesh(mesh);
  const topo = buildWingedTopology(out);
  const validKeys = Array.from(new Set(edgeKeys)).filter((k) => topo.edgeMap.has(k));
  if (validKeys.length === 0) return { mesh: out, selection: [], mode: 'edge', description: 'Edge Connect' };

  const midMap = new Map();
  for (const ek of validKeys) {
    const e = topo.edgeMap.get(ek);
    const idx = out.verts.length;
    out.verts.push(vLerp(out.verts[e.v0], out.verts[e.v1], frac));
    midMap.set(ek, idx);
  }

  const nextFaces = [];
  const newEdgeKeys = [];

  for (let fi = 0; fi < out.faces.length; fi += 1) {
    const f = out.faces[fi];
    const splitPositions = [];
    const expanded = [];
    for (let j = 0; j < f.length; j += 1) {
      const a = f[j];
      const b = f[(j + 1) % f.length];
      expanded.push(a);
      const mid = midMap.get(makeEdgeKey(a, b));
      if (mid !== undefined) {
        splitPositions.push(expanded.length);
        expanded.push(mid);
      }
    }
    if (splitPositions.length === 2) {
      const [i0, i1] = splitPositions;
      const f1 = expanded.slice(i0, i1 + 1);
      const f2 = [...expanded.slice(i1), ...expanded.slice(0, i0 + 1)];
      nextFaces.push(f1, f2);
      newEdgeKeys.push(makeEdgeKey(expanded[i0], expanded[i1]));
    } else if (splitPositions.length > 2) {
      // Connect all midpoints to face centroid
      const { center } = computeFaceNormalAndCenter(out.verts, f);
      const ci = out.verts.length;
      out.verts.push(center);
      const m = splitPositions.length;
      for (let k = 0; k < m; k += 1) {
        const s0 = splitPositions[k];
        const s1 = splitPositions[(k + 1) % m];
        const sub = [];
        let p = s0;
        while (true) {
          sub.push(expanded[p]);
          if (p === s1) break;
          p = (p + 1) % expanded.length;
        }
        sub.push(ci);
        nextFaces.push(sub);
        newEdgeKeys.push(makeEdgeKey(expanded[s0], ci));
      }
    } else {
      nextFaces.push(expanded);
    }
  }
  out.faces = nextFaces;
  return { mesh: out, selection: Array.from(new Set(newEdgeKeys)), mode: 'edge', description: 'Edge Connect' };
}

export function wingsEdgeLoopCut(mesh, edgeKeys = [], tFrac = 0.5) {
  const ring = wingsSelectEdgeRing(mesh, edgeKeys);
  const res = wingsEdgeConnect(mesh, ring, tFrac);
  return { ...res, description: 'Loop Cut' };
}

export function wingsEdgeSlide(mesh, edgeKeys = [], amount = 0.2) {
  const out = cloneWingsMesh(mesh);
  const topo = buildWingedTopology(out);
  const selVerts = new Set();
  const selEdgeSet = new Set(edgeKeys);
  for (const ek of edgeKeys) {
    const e = topo.edgeMap.get(ek);
    if (e) { selVerts.add(e.v0); selVerts.add(e.v1); }
  }
  const origVerts = out.verts.map((v) => [...v]);
  const a = clamp(amount, -0.95, 0.95);
  for (const vi of selVerts) {
    // Find transverse edges not in selection
    const trans = [];
    for (const ek of (topo.vertEdges[vi] || [])) {
      if (selEdgeSet.has(ek)) continue;
      const e = topo.edgeMap.get(ek);
      const nb = e.v0 === vi ? e.v1 : e.v0;
      trans.push(nb);
    }
    if (trans.length === 0) continue;
    const targetNb = a >= 0 ? trans[0] : trans[trans.length - 1];
    out.verts[vi] = vLerp(origVerts[vi], origVerts[targetNb], Math.abs(a));
  }
  return { mesh: out, selection: [...edgeKeys], mode: 'edge', description: 'Edge Slide' };
}

export function wingsEdgeBevel(mesh, edgeKeys = [], width = 0.025) {
  const out = cloneWingsMesh(mesh);
  const topo = buildWingedTopology(out);
  const selEdges = new Set(edgeKeys.filter((k) => topo.edgeMap.has(k)));
  if (selEdges.size === 0) return { mesh: out, selection: [], mode: 'face', description: 'Edge Bevel' };

  const w = clamp(width, 0.002, 0.45);
  const touchedVerts = new Set();
  for (const ek of selEdges) {
    const e = topo.edgeMap.get(ek);
    touchedVerts.add(e.v0); touchedVerts.add(e.v1);
  }

  const newVerts = out.verts.map((v) => [...v]);
  const splitEdgeVert = new Map(); // `${vi}:${nb}` -> shared vertex index on unselected edge (vi, nb)
  const getEdgeSplit = (vi, nb) => {
    const k = `${vi}:${nb}`;
    if (!splitEdgeVert.has(k)) {
      const p = out.verts[vi];
      const d = vSub(out.verts[nb], p);
      const l = Math.max(EPS, vLen(d));
      const t = Math.min(0.42, w / l);
      const idx = newVerts.length;
      newVerts.push(vAdd(p, vScale(d, t)));
      splitEdgeVert.set(k, idx);
    }
    return splitEdgeVert.get(k);
  };

  // Per-(fi, vi) corner entry/exit vertex indices for bevel-quad stitching
  const cornerVert = new Map();
  const getCornerKey = (fi, vi) => `${fi}:${vi}`;

  const nextFaces = [];
  for (let fi = 0; fi < topo.faces.length; fi += 1) {
    const f = topo.faces[fi];
    const m = f.length;
    const nf = [];
    for (let j = 0; j < m; j += 1) {
      const vPrev = f[(j + m - 1) % m];
      const vCurr = f[j];
      const vNext = f[(j + 1) % m];
      const prevSel = selEdges.has(makeEdgeKey(vPrev, vCurr));
      const nextSel = selEdges.has(makeEdgeKey(vCurr, vNext));
      if (!touchedVerts.has(vCurr)) {
        nf.push(vCurr);
        cornerVert.set(getCornerKey(fi, vCurr), { inV: vCurr, outV: vCurr });
        continue;
      }

      if (prevSel && nextSel) {
        const p = out.verts[vCurr];
        const dPrev = vSub(out.verts[vPrev], p);
        const dNext = vSub(out.verts[vNext], p);
        const sPrev = Math.min(0.42, w / Math.max(EPS, vLen(dPrev)));
        const sNext = Math.min(0.42, w / Math.max(EPS, vLen(dNext)));
        const idx = newVerts.length;
        newVerts.push(vAdd(p, vAdd(vScale(dPrev, sPrev), vScale(dNext, sNext))));
        nf.push(idx);
        cornerVert.set(getCornerKey(fi, vCurr), { inV: idx, outV: idx });
      } else if (prevSel) {
        // Prev edge is beveled, next edge is unselected: share vertex on unselected edge (vCurr, vNext)
        const idx = getEdgeSplit(vCurr, vNext);
        nf.push(idx);
        cornerVert.set(getCornerKey(fi, vCurr), { inV: idx, outV: idx });
      } else if (nextSel) {
        // Next edge is beveled, prev edge is unselected: share vertex on unselected edge (vCurr, vPrev)
        const idx = getEdgeSplit(vCurr, vPrev);
        nf.push(idx);
        cornerVert.set(getCornerKey(fi, vCurr), { inV: idx, outV: idx });
      } else {
        // Neither edge in this face is beveled, but vCurr touches a beveled edge elsewhere:
        // emit shared split vertices along BOTH unselected edges!
        const idxA = getEdgeSplit(vCurr, vPrev);
        const idxB = getEdgeSplit(vCurr, vNext);
        nf.push(idxA, idxB);
        cornerVert.set(getCornerKey(fi, vCurr), { inV: idxA, outV: idxB });
      }
    }
    nextFaces.push(nf);
  }

  // Emit bevel quad for every selected edge
  const bevelFaceIds = [];
  for (const ek of selEdges) {
    const e = topo.edgeMap.get(ek);
    if (e.he0 < 0 || e.he1 < 0) continue;
    const he0 = topo.halfEdges[e.he0];
    const he1 = topo.halfEdges[e.he1];
    const c0a = cornerVert.get(getCornerKey(he0.face, he0.origin));
    const c0b = cornerVert.get(getCornerKey(he0.face, he0.dest));
    const c1a = cornerVert.get(getCornerKey(he1.face, he1.origin)); // he1.origin === he0.dest
    const c1b = cornerVert.get(getCornerKey(he1.face, he1.dest));   // he1.dest === he0.origin
    if (c0a && c0b && c1a && c1b) {
      bevelFaceIds.push(nextFaces.length);
      nextFaces.push([c0b.inV, c0a.outV, c1b.inV, c1a.outV]);
    }
  }

  // Emit corner facet for every touched vertex with >= 3 distinct corner vertices in its open ring
  for (const vi of touchedVerts) {
    const incFaces = topo.vertFaces[vi];
    if (incFaces.length < 3) continue;
    let nAvg = [0, 0, 0];
    for (const fi of incFaces) nAvg = vAdd(nAvg, topo.faceNormals[fi]);
    nAvg = vNorm(nAvg, [0, 1, 0]);
    const up = Math.abs(nAvg[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const uA = vNorm(vCross(up, nAvg));
    const vA = vCross(nAvg, uA);
    const pOrigin = out.verts[vi];

    const pts = [];
    const seenIdx = new Set();
    for (const fi of incFaces) {
      const c = cornerVert.get(getCornerKey(fi, vi));
      if (!c) continue;
      for (const idx of [c.inV, c.outV]) {
        if (!seenIdx.has(idx)) {
          seenIdx.add(idx);
          const d = vSub(newVerts[idx], pOrigin);
          pts.push({ idx, ang: Math.atan2(vDot(d, vA), vDot(d, uA)) });
        }
      }
    }
    if (pts.length >= 3) {
      pts.sort((a, b) => a.ang - b.ang);
      bevelFaceIds.push(nextFaces.length);
      nextFaces.push(pts.map((pt) => pt.idx));
    }
  }

  const rebuilt = compactUnusedVertices(createWingsMesh({
    verts: newVerts,
    faces: nextFaces,
    hardEdges: out.hardEdges,
    creases: out.creases,
    virtualMirrorPlane: out.virtualMirrorPlane
  }));
  return { mesh: rebuilt, selection: bevelFaceIds.filter((i) => i < rebuilt.faces.length), mode: 'face', description: 'Edge Bevel' };
}

export function wingsEdgeDissolve(mesh, edgeKeys = []) {
  let cur = cloneWingsMesh(mesh);
  for (const ek of edgeKeys) {
    const topo = buildWingedTopology(cur);
    const e = topo.edgeMap.get(ek);
    if (!e || e.f0 < 0 || e.f1 < 0 || e.f0 === e.f1) continue;
    const f0 = cur.faces[e.f0];
    const f1 = cur.faces[e.f1];
    // Find shared half-edge direction in f0 (a->b) and f1 (b->a)
    let idx0 = -1, idx1 = -1;
    for (let i = 0; i < f0.length; i += 1) {
      const a = f0[i], b = f0[(i + 1) % f0.length];
      if (makeEdgeKey(a, b) === ek) { idx0 = i; break; }
    }
    for (let i = 0; i < f1.length; i += 1) {
      const a = f1[i], b = f1[(i + 1) % f1.length];
      if (makeEdgeKey(a, b) === ek) { idx1 = i; break; }
    }
    if (idx0 < 0 || idx1 < 0) continue;
    // Splice f0 and f1 removing the shared edge
    const merged = [];
    for (let k = 1; k < f0.length; k += 1) merged.push(f0[(idx0 + k) % f0.length]);
    for (let k = 1; k < f1.length; k += 1) merged.push(f1[(idx1 + k) % f1.length]);
    // Clean consecutive duplicates
    const clean = [];
    for (const vi of merged) {
      if (clean.length === 0 || clean[clean.length - 1] !== vi) clean.push(vi);
    }
    if (clean.length >= 3 && clean[0] === clean[clean.length - 1]) clean.pop();
    if (clean.length < 3) continue;
    const hi = Math.max(e.f0, e.f1);
    const lo = Math.min(e.f0, e.f1);
    cur.faces[lo] = clean;
    cur.faces.splice(hi, 1);
  }
  // Remove any valence-2 vertices left behind
  const topo2 = buildWingedTopology(cur);
  const v2 = new Set();
  for (let vi = 0; vi < topo2.verts.length; vi += 1) {
    if (topo2.vertFaces[vi].length === 2 && topo2.vertEdges[vi].length === 2) v2.add(vi);
  }
  if (v2.size > 0) {
    cur.faces = cur.faces.map((f) => f.filter((vi) => !v2.has(vi))).filter((f) => f.length >= 3);
  }
  return { mesh: compactUnusedVertices(cur), selection: [], mode: 'edge', description: 'Edge Dissolve' };
}

export function wingsEdgeCollapse(mesh, edgeKeys = []) {
  let cur = cloneWingsMesh(mesh);
  const topo = buildWingedTopology(cur);
  // Union-find vertices connected by collapsed edges
  const parent = cur.verts.map((_, i) => i);
  const find = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
  const touched = new Set();
  for (const ek of edgeKeys) {
    const e = topo.edgeMap.get(ek);
    if (!e) continue;
    const ra = find(e.v0), rb = find(e.v1);
    if (ra !== rb) parent[rb] = ra;
    touched.add(e.v0); touched.add(e.v1);
  }
  const groups = new Map();
  for (const vi of touched) {
    const r = find(vi);
    if (!groups.has(r)) groups.set(r, []);
    groups.get(r).push(vi);
  }
  for (const [r, members] of groups.entries()) {
    let avg = [0, 0, 0];
    for (const vi of members) avg = vAdd(avg, cur.verts[vi]);
    cur.verts[r] = vScale(avg, 1 / members.length);
  }
  cur.faces = cur.faces.map((f) => {
    const nf = [];
    for (const vi of f) {
      const r = find(vi);
      if (nf.length === 0 || nf[nf.length - 1] !== r) nf.push(r);
    }
    if (nf.length >= 3 && nf[0] === nf[nf.length - 1]) nf.pop();
    return nf;
  }).filter((f) => f.length >= 3);
  return { mesh: compactUnusedVertices(cur), selection: [], mode: 'vertex', description: 'Edge Collapse' };
}

export function wingsEdgeSetHardness(mesh, edgeKeys = [], hard = true) {
  const out = cloneWingsMesh(mesh);
  const set = new Set(out.hardEdges || []);
  for (const ek of edgeKeys) {
    if (hard) set.add(ek);
    else set.delete(ek);
  }
  out.hardEdges = Array.from(set);
  return { mesh: out, selection: [...edgeKeys], mode: 'edge', description: hard ? 'Mark Hard Edge' : 'Mark Soft Edge' };
}

export function wingsEdgeSetCrease(mesh, edgeKeys = [], weight = 1.0) {
  const out = cloneWingsMesh(mesh);
  const w = clamp(weight, 0, 1);
  for (const ek of edgeKeys) {
    if (w > 1e-4) out.creases[ek] = w;
    else delete out.creases[ek];
  }
  return { mesh: out, selection: [...edgeKeys], mode: 'edge', description: `Edge Crease (${w.toFixed(2)})` };
}

export function wingsEdgeCircularise(mesh, edgeKeys = [], factor = 1.0) {
  const out = cloneWingsMesh(mesh);
  const topo = buildWingedTopology(out);
  const vSet = new Set();
  for (const ek of edgeKeys) {
    const e = topo.edgeMap.get(ek);
    if (e) { vSet.add(e.v0); vSet.add(e.v1); }
  }
  const verts = Array.from(vSet);
  if (verts.length < 3) return { mesh: out, selection: [...edgeKeys], mode: 'edge', description: 'Circularise' };

  let center = [0, 0, 0];
  let nAvg = [0, 0, 0];
  for (const vi of verts) {
    center = vAdd(center, out.verts[vi]);
    for (const fi of topo.vertFaces[vi]) nAvg = vAdd(nAvg, topo.faceNormals[fi]);
  }
  center = vScale(center, 1 / verts.length);
  const normal = vNorm(nAvg, [0, 1, 0]);
  const up = Math.abs(normal[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const uA = vNorm(vCross(up, normal));
  const vA = vCross(normal, uA);

  let meanR = 0;
  const proj = verts.map((vi) => {
    const r = vSub(out.verts[vi], center);
    const x = vDot(r, uA);
    const y = vDot(r, vA);
    const rad = Math.hypot(x, y);
    meanR += rad;
    return { vi, ang: Math.atan2(y, x) };
  });
  meanR = Math.max(1e-4, meanR / verts.length);
  const f = clamp(factor, 0, 1);
  for (const item of proj) {
    const target = vAdd(center, vAdd(vScale(uA, Math.cos(item.ang) * meanR), vScale(vA, Math.sin(item.ang) * meanR)));
    out.verts[item.vi] = vLerp(out.verts[item.vi], target, f);
  }
  return { mesh: out, selection: [...edgeKeys], mode: 'edge', description: 'Edge Circularise' };
}

export function wingsEdgeTurn(mesh, edgeKeys = []) {
  const out = cloneWingsMesh(mesh);
  const newSel = [];
  for (const ek of edgeKeys) {
    const topo = buildWingedTopology(out);
    const e = topo.edgeMap.get(ek);
    if (!e || e.f0 < 0 || e.f1 < 0) continue;
    const f0 = out.faces[e.f0];
    const f1 = out.faces[e.f1];
    if (f0.length !== 3 || f1.length !== 3) continue;
    const he0 = topo.halfEdges[e.he0];
    const a = he0.origin, b = he0.dest;
    const c = f0.find((v) => v !== a && v !== b);
    const d = f1.find((v) => v !== a && v !== b);
    if (c === undefined || d === undefined || c === d) continue;
    out.faces[e.f0] = [a, d, c];
    out.faces[e.f1] = [b, c, d];
    newSel.push(makeEdgeKey(c, d));
  }
  return { mesh: out, selection: newSel.length > 0 ? newSel : [...edgeKeys], mode: 'edge', description: 'Edge Turn' };
}

// ---- VERTEX OPERATIONS ----

export function wingsVertexBevel(mesh, vertIds = [], amount = 0.03) {
  const out = cloneWingsMesh(mesh);
  const topo = buildWingedTopology(out);
  const valid = new Set(vertIds.filter((vi) => vi >= 0 && vi < out.verts.length));
  if (valid.size === 0) return { mesh: out, selection: [], mode: 'face', description: 'Vertex Bevel' };

  const w = clamp(amount, 0.002, 0.45);
  const splitVert = new Map(); // `${vi}:${nb}` -> newIdx
  const newVerts = out.verts.map((v) => [...v]);

  const getSplit = (vi, nb) => {
    const k = `${vi}:${nb}`;
    if (!splitVert.has(k)) {
      const p = out.verts[vi];
      const q = out.verts[nb];
      const l = Math.max(EPS, vDist(p, q));
      const t = Math.min(0.45, w / l);
      const idx = newVerts.length;
      newVerts.push(vLerp(p, q, t));
      splitVert.set(k, idx);
    }
    return splitVert.get(k);
  };

  const nextFaces = [];
  for (let fi = 0; fi < out.faces.length; fi += 1) {
    const f = out.faces[fi];
    const m = f.length;
    const nf = [];
    for (let j = 0; j < m; j += 1) {
      const vPrev = f[(j + m - 1) % m];
      const vCurr = f[j];
      const vNext = f[(j + 1) % m];
      if (valid.has(vCurr)) {
        nf.push(getSplit(vCurr, vPrev), getSplit(vCurr, vNext));
      } else {
        nf.push(vCurr);
      }
    }
    nextFaces.push(nf);
  }

  const newFaceIds = [];
  for (const vi of valid) {
    const incEdges = topo.vertEdges[vi] || [];
    if (incEdges.length < 3) continue;
    let nAvg = [0, 0, 0];
    for (const fi of topo.vertFaces[vi]) nAvg = vAdd(nAvg, topo.faceNormals[fi]);
    nAvg = vNorm(nAvg, [0, 1, 0]);
    const up = Math.abs(nAvg[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const uA = vNorm(vCross(up, nAvg));
    const vA = vCross(nAvg, uA);
    const pOrigin = out.verts[vi];

    const pts = [];
    for (const ek of incEdges) {
      const e = topo.edgeMap.get(ek);
      const nb = e.v0 === vi ? e.v1 : e.v0;
      const idx = getSplit(vi, nb);
      const d = vSub(newVerts[idx], pOrigin);
      pts.push({ idx, ang: Math.atan2(vDot(d, vA), vDot(d, uA)) });
    }
    pts.sort((a, b) => a.ang - b.ang);
    newFaceIds.push(nextFaces.length);
    nextFaces.push(pts.map((pt) => pt.idx));
  }

  const clean = compactUnusedVertices(createWingsMesh({
    verts: newVerts, faces: nextFaces, hardEdges: out.hardEdges, creases: out.creases
  }));
  return { mesh: clean, selection: newFaceIds.filter((i) => i < clean.faces.length), mode: 'face', description: 'Vertex Bevel' };
}

export function wingsVertexConnect(mesh, vertIds = []) {
  const out = cloneWingsMesh(mesh);
  const selSet = new Set(vertIds.filter((vi) => vi >= 0 && vi < out.verts.length));
  if (selSet.size < 2) return { mesh: out, selection: [], mode: 'edge', description: 'Vertex Connect' };

  const nextFaces = [];
  const createdEdges = [];
  for (let fi = 0; fi < out.faces.length; fi += 1) {
    const f = out.faces[fi];
    const hits = [];
    for (let j = 0; j < f.length; j += 1) {
      if (selSet.has(f[j])) hits.push(j);
    }
    if (hits.length === 2) {
      const [i0, i1] = hits;
      const sep = Math.min(i1 - i0, f.length - (i1 - i0));
      if (sep >= 2) {
        nextFaces.push(f.slice(i0, i1 + 1));
        nextFaces.push([...f.slice(i1), ...f.slice(0, i0 + 1)]);
        createdEdges.push(makeEdgeKey(f[i0], f[i1]));
        continue;
      }
    }
    nextFaces.push(f);
  }
  out.faces = nextFaces;
  return { mesh: out, selection: createdEdges, mode: 'edge', description: 'Vertex Connect' };
}

export function wingsVertexWeld(mesh, vertIds = [], threshold = Infinity) {
  const out = cloneWingsMesh(mesh);
  const valid = Array.from(new Set(vertIds)).filter((vi) => vi >= 0 && vi < out.verts.length);
  if (valid.length < 2) return { mesh: out, selection: valid, mode: 'vertex', description: 'Vertex Weld' };

  const parent = out.verts.map((_, i) => i);
  const find = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };

  for (let i = 0; i < valid.length; i += 1) {
    for (let j = i + 1; j < valid.length; j += 1) {
      if (vDist(out.verts[valid[i]], out.verts[valid[j]]) <= threshold) {
        const ra = find(valid[i]);
        const rb = find(valid[j]);
        if (ra !== rb) parent[rb] = ra;
      }
    }
  }

  const groups = new Map();
  for (const vi of valid) {
    const r = find(vi);
    if (!groups.has(r)) groups.set(r, []);
    groups.get(r).push(vi);
  }
  for (const [r, members] of groups.entries()) {
    if (members.length < 2) continue;
    let avg = [0, 0, 0];
    for (const vi of members) avg = vAdd(avg, out.verts[vi]);
    out.verts[r] = vScale(avg, 1 / members.length);
  }

  out.faces = out.faces.map((f) => {
    const nf = [];
    for (const vi of f) {
      const r = find(vi);
      if (nf.length === 0 || nf[nf.length - 1] !== r) nf.push(r);
    }
    if (nf.length >= 3 && nf[0] === nf[nf.length - 1]) nf.pop();
    return nf;
  }).filter((f) => f.length >= 3);

  const clean = compactUnusedVertices(out);
  return { mesh: clean, selection: [], mode: 'vertex', description: 'Vertex Weld' };
}

export function wingsVertexDissolve(mesh, vertIds = []) {
  const topo = buildWingedTopology(mesh);
  const edgesToDissolve = new Set();
  for (const vi of vertIds) {
    for (const ek of (topo.vertEdges[vi] || [])) edgesToDissolve.add(ek);
  }
  const res = wingsEdgeDissolve(mesh, Array.from(edgesToDissolve));
  return { mesh: res.mesh, selection: [], mode: 'vertex', description: 'Vertex Dissolve' };
}

export function wingsVertexFlatten(mesh, vertIds = [], axis = 'normal') {
  const out = cloneWingsMesh(mesh);
  const topo = buildWingedTopology(out);
  const { verts, center, normal } = collectSelectionVerticesAndNormal(topo, 'vertex', vertIds);
  const ax = resolveAxisVec(axis, normal);
  for (const vi of verts) {
    const r = vSub(out.verts[vi], center);
    out.verts[vi] = vSub(out.verts[vi], vScale(ax, vDot(r, ax)));
  }
  return { mesh: out, selection: [...vertIds], mode: 'vertex', description: 'Vertex Flatten' };
}

export function wingsVertexTighten(mesh, vertIds = [], factor = 0.5) {
  const out = cloneWingsMesh(mesh);
  const topo = buildWingedTopology(out);
  const orig = out.verts.map((v) => [...v]);
  const f = clamp(factor, -1, 1);
  for (const vi of vertIds) {
    if (vi < 0 || vi >= out.verts.length) continue;
    const inc = topo.vertEdges[vi] || [];
    if (inc.length === 0) continue;
    let avg = [0, 0, 0];
    for (const ek of inc) {
      const e = topo.edgeMap.get(ek);
      const nb = e.v0 === vi ? e.v1 : e.v0;
      avg = vAdd(avg, orig[nb]);
    }
    avg = vScale(avg, 1 / inc.length);
    out.verts[vi] = vLerp(orig[vi], avg, f);
  }
  return { mesh: out, selection: [...vertIds], mode: 'vertex', description: 'Vertex Tighten' };
}

export function wingsVertexInflate(mesh, vertIds = [], amount = 0.025) {
  const out = cloneWingsMesh(mesh);
  const topo = buildWingedTopology(out);
  for (const vi of vertIds) {
    if (vi < 0 || vi >= out.verts.length) continue;
    let nSum = [0, 0, 0];
    for (const fi of topo.vertFaces[vi]) nSum = vAdd(nSum, topo.faceNormals[fi]);
    const nrm = vNorm(nSum, [0, 1, 0]);
    out.verts[vi] = vAdd(out.verts[vi], vScale(nrm, amount));
  }
  return { mesh: out, selection: [...vertIds], mode: 'vertex', description: 'Vertex Inflate' };
}

// ---- BODY OPERATIONS ----

export function wingsBodySmoothCatmullClark(mesh, iterations = 1) {
  let cur = cloneWingsMesh(mesh);
  const iters = Math.max(1, Math.min(3, Math.round(iterations)));

  for (let it = 0; it < iters; it += 1) {
    const topo = buildWingedTopology(cur);
    if (topo.verts.length + topo.edges.length + topo.faces.length > MAX_WINGS_VERTS) {
      break; // Respect GPU/JSON vertex budget cleanly
    }
    const creases = cur.creases || {};
    const hardSet = new Set(cur.hardEdges || []);

    // 1. Face points = centroid of each face
    const facePts = topo.faceCenters.map((c) => [...c]);

    // 2. Edge points (respecting Catmull-Clark semi-sharp crease weights & hard edges!)
    const edgePts = new Array(topo.edges.length);
    for (let ei = 0; ei < topo.edges.length; ei += 1) {
      const e = topo.edges[ei];
      const p0 = topo.verts[e.v0];
      const p1 = topo.verts[e.v1];
      const mid = vLerp(p0, p1, 0.5);
      const cw = Math.max(Number(creases[e.key]) || 0, e.hard ? 0.85 : 0);
      if (e.f0 >= 0 && e.f1 >= 0 && cw < 0.999) {
        const smoothPt = vScale(vAdd(vAdd(p0, p1), vAdd(facePts[e.f0], facePts[e.f1])), 0.25);
        edgePts[ei] = vLerp(smoothPt, mid, cw);
      } else {
        edgePts[ei] = mid;
      }
    }

    // 3. Updated original vertices (Catmull-Clark + DeRose-Kass-Truong crease rule)
    const newOrigVerts = new Array(topo.verts.length);
    for (let vi = 0; vi < topo.verts.length; vi += 1) {
      const P = topo.verts[vi];
      const incFaces = topo.vertFaces[vi];
      const incEdges = topo.vertEdges[vi];
      const n = incEdges.length;
      if (n < 3 || incFaces.length === 0) {
        newOrigVerts[vi] = [...P];
        continue;
      }
      const sharpEdges = incEdges.filter((ek) => (Number(creases[ek]) || 0) > 0.5 || hardSet.has(ek));
      if (sharpEdges.length >= 3) {
        // Corner vertex: stay pinned
        newOrigVerts[vi] = [...P];
        continue;
      }
      if (sharpEdges.length === 2) {
        // Crease curve: 3/4 P + 1/8 (nb0 + nb1)
        const eA = topo.edgeMap.get(sharpEdges[0]);
        const eB = topo.edgeMap.get(sharpEdges[1]);
        const nbA = topo.verts[eA.v0 === vi ? eA.v1 : eA.v0];
        const nbB = topo.verts[eB.v0 === vi ? eB.v1 : eB.v0];
        const creasePt = vAdd(vScale(P, 0.75), vScale(vAdd(nbA, nbB), 0.125));
        const avgW = 0.5 * (Math.max(Number(creases[sharpEdges[0]]) || 0, hardSet.has(sharpEdges[0]) ? 0.85 : 0)
          + Math.max(Number(creases[sharpEdges[1]]) || 0, hardSet.has(sharpEdges[1]) ? 0.85 : 0));
        let F = [0, 0, 0];
        for (const fi of incFaces) F = vAdd(F, facePts[fi]);
        F = vScale(F, 1 / incFaces.length);
        let R = [0, 0, 0];
        for (const ek of incEdges) {
          const e = topo.edgeMap.get(ek);
          R = vAdd(R, vLerp(topo.verts[e.v0], topo.verts[e.v1], 0.5));
        }
        R = vScale(R, 1 / n);
        const smoothPt = vScale(vAdd(vAdd(F, vScale(R, 2)), vScale(P, n - 3)), 1 / n);
        newOrigVerts[vi] = vLerp(smoothPt, creasePt, avgW);
        continue;
      }

      let F = [0, 0, 0];
      for (const fi of incFaces) F = vAdd(F, facePts[fi]);
      F = vScale(F, 1 / incFaces.length);
      let R = [0, 0, 0];
      for (const ek of incEdges) {
        const e = topo.edgeMap.get(ek);
        R = vAdd(R, vLerp(topo.verts[e.v0], topo.verts[e.v1], 0.5));
      }
      R = vScale(R, 1 / n);
      newOrigVerts[vi] = vScale(vAdd(vAdd(F, vScale(R, 2)), vScale(P, n - 3)), 1 / n);
    }

    const vBase = 0;
    const eBase = topo.verts.length;
    const fBase = eBase + topo.edges.length;
    const allVerts = [...newOrigVerts, ...edgePts, ...facePts];
    const nextFaces = [];
    const nextHard = [];
    const nextCreases = {};

    for (let ei = 0; ei < topo.edges.length; ei += 1) {
      const e = topo.edges[ei];
      const epIdx = eBase + ei;
      if (e.hard) {
        nextHard.push(makeEdgeKey(vBase + e.v0, epIdx), makeEdgeKey(epIdx, vBase + e.v1));
      }
      if (e.crease > 0.05) {
        const decayed = Math.max(0, e.crease - 0.15);
        if (decayed > 0.05) {
          nextCreases[makeEdgeKey(vBase + e.v0, epIdx)] = decayed;
          nextCreases[makeEdgeKey(epIdx, vBase + e.v1)] = decayed;
        }
      }
    }

    for (let fi = 0; fi < topo.faces.length; fi += 1) {
      const f = topo.faces[fi];
      const m = f.length;
      const fpIdx = fBase + fi;
      for (let j = 0; j < m; j += 1) {
        const vCurr = f[j];
        const vPrev = f[(j + m - 1) % m];
        const vNext = f[(j + 1) % m];
        const epPrev = eBase + topo.edgeMap.get(makeEdgeKey(vPrev, vCurr)).id;
        const epNext = eBase + topo.edgeMap.get(makeEdgeKey(vCurr, vNext)).id;
        nextFaces.push([vBase + vCurr, epNext, fpIdx, epPrev]);
      }
    }

    cur = createWingsMesh({
      verts: allVerts,
      faces: nextFaces,
      hardEdges: nextHard,
      creases: nextCreases,
      virtualMirrorPlane: cur.virtualMirrorPlane
    });
  }

  return { mesh: cur, selection: [0], mode: 'body', description: `Catmull-Clark Smooth (x${iters})` };
}

export function wingsBodyVirtualMirror(mesh, faceId = 0) {
  const out = cloneWingsMesh(mesh);
  let fi = 0;
  if (typeof faceId === 'string') {
    const key = faceId.trim().toLowerCase();
    const targetDir = key === 'x' || key === '-x'
      ? [-1, 0, 0]
      : (key === '+x' ? [1, 0, 0]
        : (key === 'y' || key === '-y' ? [0, -1, 0]
          : (key === '+y' ? [0, 1, 0] : (key === '+z' ? [0, 0, 1] : [0, 0, -1]))));
    let bestDot = -Infinity;
    for (let i = 0; i < out.faces.length; i += 1) {
      const { normal } = computeFaceNormalAndCenter(out.verts, out.faces[i]);
      const dp = vDot(normal, targetDir);
      if (dp > bestDot) { bestDot = dp; fi = i; }
    }
  } else {
    fi = Math.max(0, Math.min(out.faces.length - 1, faceId | 0));
  }
  const { center, normal } = computeFaceNormalAndCenter(out.verts, out.faces[fi]);
  out.virtualMirrorPlane = { normal, d: vDot(normal, center), faceIdx: fi };
  return { mesh: out, selection: [fi], mode: 'face', description: 'Virtual Mirror Created' };
}

export function wingsBodyFreezeVirtualMirror(mesh) {
  const out = cloneWingsMesh(mesh);
  if (!out.virtualMirrorPlane) {
    return { mesh: out, selection: [0], mode: 'body', description: 'No Virtual Mirror' };
  }
  const { normal, d } = out.virtualMirrorPlane;
  // Find face closest to the mirror plane
  const topo = buildWingedTopology(out);
  let bestFi = 0, bestScore = Infinity;
  for (let fi = 0; fi < topo.faces.length; fi += 1) {
    const dist = Math.abs(vDot(topo.faceCenters[fi], normal) - d);
    const align = 1 - Math.abs(vDot(topo.faceNormals[fi], normal));
    const sc = dist + align * 0.25;
    if (sc < bestScore) { bestScore = sc; bestFi = fi; }
  }
  const res = wingsFaceMirror(out, [bestFi]);
  res.mesh.virtualMirrorPlane = null;
  return { ...res, description: 'Freeze Virtual Mirror' };
}

export function wingsBodyFlipMirror(mesh, axis = 'x') {
  const out = cloneWingsMesh(mesh);
  const ax = axis === 'y' || axis === 'Y' ? 1 : (axis === 'z' || axis === 'Z' ? 2 : 0);
  for (let i = 0; i < out.verts.length; i += 1) out.verts[i][ax] = -out.verts[i][ax];
  for (let i = 0; i < out.faces.length; i += 1) out.faces[i] = [...out.faces[i]].reverse();
  return { mesh: out, selection: [0], mode: 'body', description: `Mirror ${axis.toUpperCase()}` };
}

export function wingsBodyCombine(meshes = []) {
  const verts = [];
  const faces = [];
  const hardEdges = [];
  const creases = {};
  for (const m of meshes) {
    if (!m || !Array.isArray(m.verts)) continue;
    const off = verts.length;
    for (const v of m.verts) verts.push([v[0], v[1], v[2]]);
    for (const f of m.faces) faces.push(f.map((vi) => vi + off));
    for (const ek of (m.hardEdges || [])) {
      const [a, b] = parseEdgeKey(ek);
      hardEdges.push(makeEdgeKey(a + off, b + off));
    }
    for (const [ek, w] of Object.entries(m.creases || {})) {
      const [a, b] = parseEdgeKey(ek);
      creases[makeEdgeKey(a + off, b + off)] = w;
    }
  }
  return { mesh: createWingsMesh({ verts, faces, hardEdges, creases }), selection: [0], mode: 'body', description: 'Combine' };
}

export function wingsBodySeparate(mesh) {
  const topo = buildWingedTopology(mesh);
  const visitedF = new Uint8Array(topo.faces.length);
  const shells = [];
  for (let fi = 0; fi < topo.faces.length; fi += 1) {
    if (visitedF[fi]) continue;
    visitedF[fi] = 1;
    const q = [fi];
    const compFaces = [];
    while (q.length > 0) {
      const cur = q.pop();
      compFaces.push(cur);
      for (const heId of topo.faceHalfEdges[cur]) {
        const tw = topo.halfEdges[heId].twin;
        if (tw >= 0) {
          const nf = topo.halfEdges[tw].face;
          if (!visitedF[nf]) { visitedF[nf] = 1; q.push(nf); }
        }
      }
    }
    const sub = compactUnusedVertices(createWingsMesh({
      verts: mesh.verts,
      faces: compFaces.map((idx) => [...mesh.faces[idx]]),
      hardEdges: mesh.hardEdges,
      creases: mesh.creases
    }));
    shells.push(sub);
  }
  return { meshes: shells, description: `Separate (${shells.length} shells)` };
}

export function wingsBodyHollow(mesh, thickness = 0.025) {
  const out = cloneWingsMesh(mesh);
  const topo = buildWingedTopology(out);
  const t = Math.max(0.004, Math.abs(thickness));
  const vOff = out.verts.length;
  for (let vi = 0; vi < vOff; vi += 1) {
    let nSum = [0, 0, 0];
    for (const fi of topo.vertFaces[vi]) nSum = vAdd(nSum, topo.faceNormals[fi]);
    const nrm = vNorm(nSum, [0, 1, 0]);
    out.verts.push(vSub(out.verts[vi], vScale(nrm, t)));
  }
  const origFaceCount = out.faces.length;
  for (let fi = 0; fi < origFaceCount; fi += 1) {
    out.faces.push([...out.faces[fi]].reverse().map((vi) => vi + vOff));
  }
  return { mesh: out, selection: [0], mode: 'body', description: 'Body Hollow' };
}

export function wingsBodyPutOnGround(mesh) {
  let minY = Infinity;
  for (const v of mesh.verts) if (v[1] < minY) minY = v[1];
  const dy = Number.isFinite(minY) ? -minY : 0;
  return { deltaY: dy, minY };
}

export function wingsBodyCenterOrigin(mesh) {
  const out = cloneWingsMesh(mesh);
  const mp = computeWingsMeshMassProperties(out, 1000);
  const c = mp.comLocal;
  for (let i = 0; i < out.verts.length; i += 1) {
    out.verts[i] = vSub(out.verts[i], c);
  }
  return { mesh: out, offset: c, description: 'Center Origin' };
}

export function wingsBodyAutoSmooth(mesh, creaseAngleDeg = 45) {
  const out = cloneWingsMesh(mesh);
  const topo = buildWingedTopology(out);
  const cosThresh = Math.cos((clamp(creaseAngleDeg, 5, 175) * Math.PI) / 180);
  const hard = [];
  for (const e of topo.edges) {
    if (e.f0 >= 0 && e.f1 >= 0) {
      const d = vDot(topo.faceNormals[e.f0], topo.faceNormals[e.f1]);
      if (d <= cosThresh) hard.push(e.key);
    } else {
      hard.push(e.key);
    }
  }
  out.hardEdges = hard;
  return { mesh: out, selection: [0], mode: 'body', description: `Auto-Smooth (${creaseAngleDeg}°)` };
}
