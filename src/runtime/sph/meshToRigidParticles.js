// Canonical Arbitrary Triangle-Mesh / Analytical-SDF -> Rigid-Body Particle Voxelizer
// & Procedural Engineering Mesh Library (`src/runtime/sph/meshToRigidParticles.js`).
//
// Strictly Star Spec v0.4 & Strict ULG Dogfooding compliant:
//   - Zero hardcoded densities or material tables: derives every particle mass & rest volume
//     directly from ULG Gate 1-2 `resolveDynamicsMaterial`!
//   - Exact center-of-mass synchronization: computes exact particle-cloud COM `(cx, cy, cz)`
//     and shifts BOTH particle local coordinates AND the visual mesh vertices by `-(cx, cy, cz)`
//     so `buildParticleRigidBodiesSpec` + DLM principal-axis diagonalization renders 1:1 aligned!
//   - Concave-capable 3-axis ray-parity + surface-shell voxelization (handles hollow Crucibles,
//     toothed Gears, Tori, Robotic Gripper Jaws, Arches, and arbitrary user `.obj` uploads).

import { resolveDynamicsMaterial } from './materialDynamicsBank.js';

export const ULG_MESH_RIGID_PARTICLES_SCHEMA = 'peercompute.ulg.mesh-rigid-particles.v1';

// Built-in engineering mesh shape IDs (>= 10, cleanly extending DYNAMICS_SHAPE_IDS 0..9)
export const ENGINEERING_SHAPE_IDS = Object.freeze({
  Gear: 10,
  Torus: 11,
  GripperJaw: 12,
  Crucible: 13,
  Beam: 14,
  Arch: 15
});

function normalize3(x, y, z) {
  const l = Math.hypot(x, y, z);
  if (l < 1e-12) return [0, 1, 0];
  return [x / l, y / l, z / l];
}

function padIndices(indices) {
  if (indices instanceof Uint32Array) {
    return { indices, indexFormat: 'uint32' };
  }
  // WebGPU requires buffer copy size to be a multiple of 4 bytes; Uint16Array with odd length needs 1 pad entry
  if (indices.length % 2 !== 0) {
    const padded = new Uint16Array(indices.length + 1);
    padded.set(indices);
    padded[indices.length] = indices[indices.length - 1] || 0;
    return { indices: padded, indexFormat: 'uint16', drawIndexCount: indices.length };
  }
  return { indices, indexFormat: 'uint16', drawIndexCount: indices.length };
}

/**
 * Convert flat position & triangle index arrays into interleaved `(px,py,pz,nx,ny,nz)`
 * vertex buffers with crisp outward normals and WebGPU 4-byte-aligned index buffers.
 */
export function buildInterleavedMesh(positions, triangles, { smoothNormals = false, flipWinding = false } = {}) {
  const triCount = Math.floor(triangles.length / 3);
  const vertCountIn = Math.floor(positions.length / 3);
  if (triCount <= 0 || vertCountIn <= 0) {
    throw new Error('buildInterleavedMesh requires at least one valid triangle');
  }

  if (smoothNormals) {
    const normals = new Float32Array(vertCountIn * 3);
    const outTris = new Uint32Array(triCount * 3);
    for (let t = 0; t < triCount; t += 1) {
      const i0 = triangles[t * 3 + 0];
      const i1 = flipWinding ? triangles[t * 3 + 2] : triangles[t * 3 + 1];
      const i2 = flipWinding ? triangles[t * 3 + 1] : triangles[t * 3 + 2];
      outTris[t * 3 + 0] = i0;
      outTris[t * 3 + 1] = i1;
      outTris[t * 3 + 2] = i2;
      const ax = positions[i0 * 3 + 0]; const ay = positions[i0 * 3 + 1]; const az = positions[i0 * 3 + 2];
      const bx = positions[i1 * 3 + 0]; const by = positions[i1 * 3 + 1]; const bz = positions[i1 * 3 + 2];
      const cx = positions[i2 * 3 + 0]; const cy = positions[i2 * 3 + 1]; const cz = positions[i2 * 3 + 2];
      const ux = bx - ax; const uy = by - ay; const uz = bz - az;
      const vx = cx - ax; const vy = cy - ay; const vz = cz - az;
      const nx = uy * vz - uz * vy;
      const ny = uz * vx - ux * vz;
      const nz = ux * vy - uy * vx;
      for (const idx of [i0, i1, i2]) {
        normals[idx * 3 + 0] += nx;
        normals[idx * 3 + 1] += ny;
        normals[idx * 3 + 2] += nz;
      }
    }
    const vertices = new Float32Array(vertCountIn * 6);
    for (let v = 0; v < vertCountIn; v += 1) {
      const [nx, ny, nz] = normalize3(normals[v * 3 + 0], normals[v * 3 + 1], normals[v * 3 + 2]);
      vertices[v * 6 + 0] = positions[v * 3 + 0];
      vertices[v * 6 + 1] = positions[v * 3 + 1];
      vertices[v * 6 + 2] = positions[v * 3 + 2];
      vertices[v * 6 + 3] = nx;
      vertices[v * 6 + 4] = ny;
      vertices[v * 6 + 5] = nz;
    }
    const rawIdx = vertCountIn <= 65535 ? new Uint16Array(outTris) : outTris;
    const { indices, indexFormat, drawIndexCount } = padIndices(rawIdx);
    return {
      vertices,
      indices,
      indexFormat,
      indexCount: drawIndexCount ?? indices.length,
      positions: Float32Array.from(positions),
      triangles: outTris
    };
  }

  // Flat-faceted outward normals (ideal for machined gears, gripper jaws, beams, CAD OBJ)
  const outVertCount = triCount * 3;
  const vertices = new Float32Array(outVertCount * 6);
  const outTris = new Uint32Array(outVertCount);
  const flatPositions = new Float32Array(outVertCount * 3);
  for (let t = 0; t < triCount; t += 1) {
    const i0 = triangles[t * 3 + 0];
    const i1 = flipWinding ? triangles[t * 3 + 2] : triangles[t * 3 + 1];
    const i2 = flipWinding ? triangles[t * 3 + 1] : triangles[t * 3 + 2];
    const p0 = [positions[i0 * 3 + 0], positions[i0 * 3 + 1], positions[i0 * 3 + 2]];
    const p1 = [positions[i1 * 3 + 0], positions[i1 * 3 + 1], positions[i1 * 3 + 2]];
    const p2 = [positions[i2 * 3 + 0], positions[i2 * 3 + 1], positions[i2 * 3 + 2]];
    const ux = p1[0] - p0[0]; const uy = p1[1] - p0[1]; const uz = p1[2] - p0[2];
    const vx = p2[0] - p0[0]; const vy = p2[1] - p0[1]; const vz = p2[2] - p0[2];
    const [nx, ny, nz] = normalize3(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
    const pts = [p0, p1, p2];
    for (let k = 0; k < 3; k += 1) {
      const vi = t * 3 + k;
      outTris[vi] = vi;
      flatPositions[vi * 3 + 0] = pts[k][0];
      flatPositions[vi * 3 + 1] = pts[k][1];
      flatPositions[vi * 3 + 2] = pts[k][2];
      vertices[vi * 6 + 0] = pts[k][0];
      vertices[vi * 6 + 1] = pts[k][1];
      vertices[vi * 6 + 2] = pts[k][2];
      vertices[vi * 6 + 3] = nx;
      vertices[vi * 6 + 4] = ny;
      vertices[vi * 6 + 5] = nz;
    }
  }
  const rawIdx = outVertCount <= 65535 ? new Uint16Array(outTris) : outTris;
  const { indices, indexFormat, drawIndexCount } = padIndices(rawIdx);
  return {
    vertices,
    indices,
    indexFormat,
    indexCount: drawIndexCount ?? indices.length,
    positions: flatPositions,
    triangles: outTris
  };
}

/**
 * Shift a built mesh's vertices and positions by `-offset` in-place copy so the visual
 * mesh origin sits exactly on the rigid particle cloud's center of mass!
 */
export function shiftMeshByOffset(mesh, offset = [0, 0, 0]) {
  const [ox, oy, oz] = offset;
  const vertices = new Float32Array(mesh.vertices);
  const vCount = vertices.length / 6;
  for (let i = 0; i < vCount; i += 1) {
    vertices[i * 6 + 0] -= ox;
    vertices[i * 6 + 1] -= oy;
    vertices[i * 6 + 2] -= oz;
  }
  const positions = mesh.positions ? new Float32Array(mesh.positions) : new Float32Array(vCount * 3);
  if (mesh.positions) {
    for (let i = 0; i < positions.length; i += 3) {
      positions[i + 0] -= ox;
      positions[i + 1] -= oy;
      positions[i + 2] -= oz;
    }
  } else {
    for (let i = 0; i < vCount; i += 1) {
      positions[i * 3 + 0] = vertices[i * 6 + 0];
      positions[i * 3 + 1] = vertices[i * 6 + 1];
      positions[i * 3 + 2] = vertices[i * 6 + 2];
    }
  }
  return {
    ...mesh,
    vertices,
    positions
  };
}

// ---- Wavefront .OBJ Parser ----

/**
 * Parse a Wavefront `.obj` string into a clean centered & scaled triangle mesh ready for
 * both rigid-body particle voxelization and WebGPU PBR rendering.
 */
export function parseObjMesh(objText, { targetRadius = 1.0, smoothNormals = false, flipWinding = false } = {}) {
  if (typeof objText !== 'string' || !objText.trim()) {
    throw new Error('parseObjMesh requires non-empty Wavefront OBJ text');
  }
  const rawPos = [];
  const rawTris = [];
  const lines = objText.split(/\r?\n/);

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const parts = line.split(/\s+/);
    const tag = parts[0];
    if (tag === 'v' && parts.length >= 4) {
      const x = Number(parts[1]);
      const y = Number(parts[2]);
      const z = Number(parts[3]);
      if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)) {
        rawPos.push(x, y, z);
      }
    } else if (tag === 'f' && parts.length >= 4) {
      const nVerts = rawPos.length / 3;
      const faceIdx = [];
      for (let k = 1; k < parts.length; k += 1) {
        const token = parts[k].split('/')[0];
        let idx = Number.parseInt(token, 10);
        if (!Number.isFinite(idx) || idx === 0) continue;
        idx = idx > 0 ? idx - 1 : nVerts + idx;
        if (idx >= 0 && idx < nVerts) faceIdx.push(idx);
      }
      for (let k = 1; k + 1 < faceIdx.length; k += 1) {
        rawTris.push(faceIdx[0], faceIdx[k], faceIdx[k + 1]);
      }
    }
  }

  if (rawPos.length < 9 || rawTris.length < 3) {
    throw new Error('parseObjMesh found no valid vertices/faces in OBJ payload');
  }

  // Center bounding box & scale so max bounding radius equals targetRadius
  let minX = Infinity; let minY = Infinity; let minZ = Infinity;
  let maxX = -Infinity; let maxY = -Infinity; let maxZ = -Infinity;
  for (let i = 0; i < rawPos.length; i += 3) {
    if (rawPos[i] < minX) minX = rawPos[i];
    if (rawPos[i] > maxX) maxX = rawPos[i];
    if (rawPos[i + 1] < minY) minY = rawPos[i + 1];
    if (rawPos[i + 1] > maxY) maxY = rawPos[i + 1];
    if (rawPos[i + 2] < minZ) minZ = rawPos[i + 2];
    if (rawPos[i + 2] > maxZ) maxZ = rawPos[i + 2];
  }
  const cx = 0.5 * (minX + maxX);
  const cy = 0.5 * (minY + maxY);
  const cz = 0.5 * (minZ + maxZ);
  let maxR = 1e-6;
  for (let i = 0; i < rawPos.length; i += 3) {
    const r = Math.hypot(rawPos[i] - cx, rawPos[i + 1] - cy, rawPos[i + 2] - cz);
    if (r > maxR) maxR = r;
  }
  const scale = (Number(targetRadius) > 0 ? Number(targetRadius) : 1.0) / maxR;
  const positions = new Float32Array(rawPos.length);
  for (let i = 0; i < rawPos.length; i += 3) {
    positions[i + 0] = (rawPos[i + 0] - cx) * scale;
    positions[i + 1] = (rawPos[i + 1] - cy) * scale;
    positions[i + 2] = (rawPos[i + 2] - cz) * scale;
  }
  return buildInterleavedMesh(positions, new Uint32Array(rawTris), { smoothNormals, flipWinding });
}

// ---- Procedural Watertight Engineering Meshes (Outward CCW Winding) ----

function extrude2DPolygonWithHole(outerPts, innerPts, halfDepth) {
  // Extrude a closed 2D ring in XY along Z in [-halfDepth, +halfDepth]
  const nOut = outerPts.length;
  const nIn = innerPts ? innerPts.length : 0;
  const pos = [];
  const tris = [];
  const addTri = (a, b, c) => tris.push(a, b, c);
  const addV = (x, y, z) => {
    const id = pos.length / 3;
    pos.push(x, y, z);
    return id;
  };

  if (nIn === 0) {
    // Solid polygon: fan caps from centroid
    let cx = 0; let cy = 0;
    for (const p of outerPts) { cx += p[0]; cy += p[1]; }
    cx /= nOut; cy /= nOut;
    const fCenter = addV(cx, cy, halfDepth);
    const bCenter = addV(cx, cy, -halfDepth);
    const fRing = outerPts.map((p) => addV(p[0], p[1], halfDepth));
    const bRing = outerPts.map((p) => addV(p[0], p[1], -halfDepth));
    for (let i = 0; i < nOut; i += 1) {
      const ni = (i + 1) % nOut;
      // Front (+Z CCW)
      addTri(fCenter, fRing[i], fRing[ni]);
      // Back (-Z CCW when viewed from -Z)
      addTri(bCenter, bRing[ni], bRing[i]);
      // Outer side wall
      addTri(fRing[i], bRing[i], bRing[ni]);
      addTri(fRing[i], bRing[ni], fRing[ni]);
    }
  } else {
    // Annular ring with matching vertex count on inner & outer contours
    const fOut = outerPts.map((p) => addV(p[0], p[1], halfDepth));
    const bOut = outerPts.map((p) => addV(p[0], p[1], -halfDepth));
    const fIn = innerPts.map((p) => addV(p[0], p[1], halfDepth));
    const bIn = innerPts.map((p) => addV(p[0], p[1], -halfDepth));
    for (let i = 0; i < nOut; i += 1) {
      const ni = (i + 1) % nOut;
      // Front annulus (+Z)
      addTri(fIn[i], fOut[i], fOut[ni]);
      addTri(fIn[i], fOut[ni], fIn[ni]);
      // Back annulus (-Z)
      addTri(bIn[i], bOut[ni], bOut[i]);
      addTri(bIn[i], bIn[ni], bOut[ni]);
      // Outer rim
      addTri(fOut[i], bOut[i], bOut[ni]);
      addTri(fOut[i], bOut[ni], fOut[ni]);
      // Inner bore (normals point inward toward Z-axis!)
      addTri(fIn[i], fIn[ni], bIn[ni]);
      addTri(fIn[i], bIn[ni], bIn[i]);
    }
  }
  return buildInterleavedMesh(new Float32Array(pos), new Uint32Array(tris), { smoothNormals: false });
}

/**
 * Procedural spur gear in XY plane (shaft along Z) with meshing involute teeth & central bore.
 */
export function createGearMesh({
  teeth = 8,
  outerRadius = 1.05,
  rootRadius = 0.72,
  holeRadius = 0.24,
  thickness = 0.38
} = {}) {
  const nT = Math.max(5, Math.min(24, Math.trunc(teeth)));
  const outer = [];
  const inner = [];
  const stepsPerTooth = 4;
  const total = nT * stepsPerTooth;
  for (let i = 0; i < total; i += 1) {
    const toothIdx = Math.floor(i / stepsPerTooth);
    const sub = i % stepsPerTooth;
    const baseAngle = (toothIdx / nT) * Math.PI * 2;
    const stepAngle = (Math.PI * 2) / nT;
    let ang = baseAngle;
    let rad = rootRadius;
    if (sub === 0) {
      ang = baseAngle + stepAngle * 0.06;
      rad = rootRadius;
    } else if (sub === 1) {
      ang = baseAngle + stepAngle * 0.22;
      rad = outerRadius;
    } else if (sub === 2) {
      ang = baseAngle + stepAngle * 0.48;
      rad = outerRadius;
    } else {
      ang = baseAngle + stepAngle * 0.64;
      rad = rootRadius;
    }
    outer.push([Math.cos(ang) * rad, Math.sin(ang) * rad]);
    const inAng = (i / total) * Math.PI * 2;
    inner.push([Math.cos(inAng) * holeRadius, Math.sin(inAng) * holeRadius]);
  }
  return extrude2DPolygonWithHole(outer, holeRadius > 0.04 ? inner : null, thickness * 0.5);
}

/**
 * Procedural smooth watertight Torus in XZ plane (hole along Y).
 */
export function createTorusMesh({
  majorRadius = 0.85,
  minorRadius = 0.28,
  radialSegs = 24,
  tubularSegs = 12
} = {}) {
  const pos = [];
  const tris = [];
  for (let i = 0; i < radialSegs; i += 1) {
    const u = (i / radialSegs) * Math.PI * 2;
    const cu = Math.cos(u);
    const su = Math.sin(u);
    for (let j = 0; j < tubularSegs; j += 1) {
      const v = (j / tubularSegs) * Math.PI * 2;
      const cv = Math.cos(v);
      const sv = Math.sin(v);
      const r = majorRadius + minorRadius * cv;
      pos.push(r * cu, minorRadius * sv, r * su);
    }
  }
  for (let i = 0; i < radialSegs; i += 1) {
    const ni = (i + 1) % radialSegs;
    for (let j = 0; j < tubularSegs; j += 1) {
      const nj = (j + 1) % tubularSegs;
      const a = i * tubularSegs + j;
      const b = ni * tubularSegs + j;
      const c = ni * tubularSegs + nj;
      const d = i * tubularSegs + nj;
      // Outward CCW winding
      tris.push(a, c, b, a, d, c);
    }
  }
  return buildInterleavedMesh(new Float32Array(pos), new Uint32Array(tris), { smoothNormals: true });
}

/**
 * Procedural L-shaped Robotic Gripper Jaw (hinges near top, curved inner clamping pad at bottom).
 */
export function createGripperJawMesh({
  length = 1.65,
  width = 0.34,
  thickness = 0.36,
  tipHook = 0.52,
  side = 1
} = {}) {
  const s = side >= 0 ? 1 : -1;
  // 2D L-hook profile in XY plane (pivot near y = +0.5*length, tip hooks inward toward -s*X at y = -0.5*length)
  const hy = length * 0.5;
  const hw = width * 0.5;
  const ptsRaw = [
    [-s * hw, hy],
    [s * hw, hy],
    [s * hw, -hy],
    [-s * (hw + tipHook), -hy],
    [-s * (hw + tipHook), -hy + width * 0.88],
    [-s * hw, -hy + width * 0.88]
  ];
  // Ensure CCW winding in XY
  const pts = s >= 0 ? ptsRaw.reverse() : ptsRaw;
  return extrude2DPolygonWithHole(pts, null, thickness * 0.5);
}

/**
 * Procedural Thick-Walled Hollow Foundry Crucible (concave interior holds molten SPH liquid!).
 */
export function createCrucibleMesh({
  outerRadius = 1.15,
  wallThickness = 0.24,
  height = 1.15,
  segments = 18
} = {}) {
  const rOut = outerRadius;
  const rIn = Math.max(0.15, outerRadius - wallThickness);
  const hHalf = height * 0.5;
  const yFloorIn = -hHalf + wallThickness;
  const pos = [];
  const tris = [];
  const addV = (x, y, z) => {
    const id = pos.length / 3;
    pos.push(x, y, z);
    return id;
  };
  const bCenter = addV(0, -hHalf, 0);
  const iCenter = addV(0, yFloorIn, 0);
  const ringOutBot = [];
  const ringOutTop = [];
  const ringInTop = [];
  const ringInBot = [];
  for (let i = 0; i < segments; i += 1) {
    const th = (i / segments) * Math.PI * 2;
    const c = Math.cos(th);
    const s = Math.sin(th);
    ringOutBot.push(addV(rOut * c, -hHalf, rOut * s));
    ringOutTop.push(addV(rOut * c, hHalf, rOut * s));
    ringInTop.push(addV(rIn * c, hHalf, rIn * s));
    ringInBot.push(addV(rIn * c, yFloorIn, rIn * s));
  }
  for (let i = 0; i < segments; i += 1) {
    const ni = (i + 1) % segments;
    // Outer cylindrical wall (normals +radial)
    tris.push(ringOutBot[i], ringOutTop[i], ringOutTop[ni]);
    tris.push(ringOutBot[i], ringOutTop[ni], ringOutBot[ni]);
    // Top rim annulus (normals +Y)
    tris.push(ringOutTop[i], ringInTop[i], ringInTop[ni]);
    tris.push(ringOutTop[i], ringInTop[ni], ringOutTop[ni]);
    // Inner cylindrical wall (normals -radial, facing cavity)
    tris.push(ringInTop[i], ringInBot[i], ringInBot[ni]);
    tris.push(ringInTop[i], ringInBot[ni], ringInTop[ni]);
    // Inner cavity floor (normals +Y)
    tris.push(iCenter, ringInBot[ni], ringInBot[i]);
    // Outer base (normals -Y)
    tris.push(bCenter, ringOutBot[i], ringOutBot[ni]);
  }
  return buildInterleavedMesh(new Float32Array(pos), new Uint32Array(tris), { smoothNormals: false });
}

/**
 * Procedural Rectangular Structural Beam / Rod / Piston / Anvil.
 */
export function createBeamMesh({ halfExtents = [1.1, 0.24, 0.26] } = {}) {
  const [hx, hy, hz] = halfExtents;
  const pts = [
    [-hx, -hy],
    [hx, -hy],
    [hx, hy],
    [-hx, hy]
  ];
  return extrude2DPolygonWithHole(pts, null, hz);
}

/**
 * Procedural 4-Sided Shallow Rimmed Tilting-Plate Goniometer Tray (watertight rectangular crucible:
 * flat floor + low perimeter curbs on all 4 sides +/-X and +/-Z so rolling beads stay cleanly inside!).
 */
export function createTrayMesh({
  halfExtents = [1.85, 0.24, 1.80],
  lipHeight = 0.48,
  lipThickness = 0.28
} = {}) {
  const [hx, hy, hz] = halfExtents;
  const wallT = Math.max(0.12, lipThickness);
  const inX = Math.max(0.25, hx - wallT);
  const inZ = Math.max(0.25, hz - wallT);
  const yBot = -hy;
  const yFloor = hy;
  const yTop = hy + Math.max(0.14, lipHeight);

  // CCW order looking down +Y (consistent with createCrucibleMesh outward normals)
  const outXZ = [
    [-hx, hz],
    [hx, hz],
    [hx, -hz],
    [-hx, -hz]
  ];
  const inXZ = [
    [-inX, inZ],
    [inX, inZ],
    [inX, -inZ],
    [-inX, -inZ]
  ];
  const pos = [];
  const tris = [];
  const addV = (x, y, z) => {
    const id = pos.length / 3;
    pos.push(x, y, z);
    return id;
  };
  const rOutBot = outXZ.map(([x, z]) => addV(x, yBot, z));
  const rOutTop = outXZ.map(([x, z]) => addV(x, yTop, z));
  const rInTop = inXZ.map(([x, z]) => addV(x, yTop, z));
  const rInBot = inXZ.map(([x, z]) => addV(x, yFloor, z));

  for (let i = 0; i < 4; i += 1) {
    const ni = (i + 1) % 4;
    // Outer perimeter wall (outward normal)
    tris.push(rOutBot[i], rOutBot[ni], rOutTop[ni]);
    tris.push(rOutBot[i], rOutTop[ni], rOutTop[i]);
    // Top rim (+Y normal)
    tris.push(rOutTop[i], rOutTop[ni], rInTop[ni]);
    tris.push(rOutTop[i], rInTop[ni], rInTop[i]);
    // Inner perimeter wall (inward toward tray cavity)
    tris.push(rInTop[i], rInTop[ni], rInBot[ni]);
    tris.push(rInTop[i], rInBot[ni], rInBot[i]);
  }
  // Inner floor (+Y normal)
  tris.push(rInBot[0], rInBot[1], rInBot[2]);
  tris.push(rInBot[0], rInBot[2], rInBot[3]);
  // Outer underside (-Y normal)
  tris.push(rOutBot[0], rOutBot[2], rOutBot[1]);
  tris.push(rOutBot[0], rOutBot[3], rOutBot[2]);

  return buildInterleavedMesh(new Float32Array(pos), new Uint32Array(tris), { smoothNormals: false });
}

/**
 * Procedural Concave Masonry / Ceramic Arch (semi-circular span in XY plane).
 */
export function createArchMesh({
  outerRadius = 1.2,
  innerRadius = 0.72,
  depth = 0.48,
  segments = 12
} = {}) {
  const outer = [];
  for (let i = 0; i <= segments; i += 1) {
    const th = (i / segments) * Math.PI;
    outer.push([Math.cos(th) * outerRadius, Math.sin(th) * outerRadius]);
  }
  for (let i = segments; i >= 0; i -= 1) {
    const th = (i / segments) * Math.PI;
    outer.push([Math.cos(th) * innerRadius, Math.sin(th) * innerRadius]);
  }
  return extrude2DPolygonWithHole(outer, null, depth * 0.5);
}

export function createEngineeringMeshByName(name, opts = {}) {
  switch (name) {
    case 'Gear': return createGearMesh(opts);
    case 'Torus': return createTorusMesh(opts);
    case 'GripperJaw': return createGripperJawMesh(opts);
    case 'Crucible': return createCrucibleMesh(opts);
    case 'Beam': return createBeamMesh(opts);
    case 'Arch': return createArchMesh(opts);
    default: return createBeamMesh(opts);
  }
}

// ---- Exact 3-Axis Ray-Triangle Parity + Surface Proximity Voxelizer ----

function rayIntersectsTriangleMT(ox, oy, oz, dx, dy, dz, ax, ay, az, bx, by, bz, cx, cy, cz) {
  const e1x = bx - ax; const e1y = by - ay; const e1z = bz - az;
  const e2x = cx - ax; const e2y = cy - ay; const e2z = cz - az;
  const px = dy * e2z - dz * e2y;
  const py = dz * e2x - dx * e2z;
  const pz = dx * e2y - dy * e2x;
  const det = e1x * px + e1y * py + e1z * pz;
  if (Math.abs(det) < 1e-9) return false;
  const invDet = 1.0 / det;
  const tx = ox - ax; const ty = oy - ay; const tz = oz - az;
  const u = (tx * px + ty * py + tz * pz) * invDet;
  if (u < -1e-6 || u > 1.0 + 1e-6) return false;
  const qx = ty * e1z - tz * e1y;
  const qy = tz * e1x - tx * e1z;
  const qz = tx * e1y - ty * e1x;
  const v = (dx * qx + dy * qy + dz * qz) * invDet;
  if (v < -1e-6 || u + v > 1.0 + 1e-6) return false;
  const t = (e2x * qx + e2y * qy + e2z * qz) * invDet;
  return t > 1e-6;
}

function pointToTriangleDistSq(px, py, pz, ax, ay, az, bx, by, bz, cx, cy, cz) {
  const abx = bx - ax; const aby = by - ay; const abz = bz - az;
  const acx = cx - ax; const acy = cy - ay; const acz = cz - az;
  const apx = px - ax; const apy = py - ay; const apz = pz - az;
  const d1 = abx * apx + aby * apy + abz * apz;
  const d2 = acx * apx + acy * apy + acz * apz;
  if (d1 <= 0 && d2 <= 0) return apx * apx + apy * apy + apz * apz;

  const bpx = px - bx; const bpy = py - by; const bpz = pz - bz;
  const d3 = abx * bpx + aby * bpy + abz * bpz;
  const d4 = acx * bpx + acy * bpy + acz * bpz;
  if (d3 >= 0 && d4 <= d3) return bpx * bpx + bpy * bpy + bpz * bpz;

  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const v = d1 / (d1 - d3);
    const dx = px - (ax + v * abx); const dy = py - (ay + v * aby); const dz = pz - (az + v * abz);
    return dx * dx + dy * dy + dz * dz;
  }

  const cpx = px - cx; const cpy = py - cy; const cpz = pz - cz;
  const d5 = abx * cpx + aby * cpy + abz * cpz;
  const d6 = acx * cpx + acy * cpy + acz * cpz;
  if (d6 >= 0 && d5 <= d6) return cpx * cpx + cpy * cpy + cpz * cpz;

  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const w = d2 / (d2 - d6);
    const dx = px - (ax + w * acx); const dy = py - (ay + w * acy); const dz = pz - (az + w * acz);
    return dx * dx + dy * dy + dz * dz;
  }

  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && (d4 - d3) >= 0 && (d5 - d6) >= 0) {
    const w = (d4 - d3) / ((d4 - d3) + (d5 - d6));
    const dx = px - (bx + w * (cx - bx));
    const dy = py - (by + w * (cy - by));
    const dz = pz - (bz + w * (cz - bz));
    return dx * dx + dy * dy + dz * dz;
  }

  const denom = 1.0 / (va + vb + vc);
  const v = vb * denom;
  const w = vc * denom;
  const dx = px - (ax + abx * v + acx * w);
  const dy = py - (ay + aby * v + acy * w);
  const dz = pz - (az + abz * v + acz * w);
  return dx * dx + dy * dy + dz * dz;
}

/**
 * Voxelize an arbitrary closed (or near-closed) indexed triangle mesh into a rigid-body
 * particle cloud with Gate 1-2 physical density AND a 1:1 COM-aligned visual mesh!
 */
export function voxelizeMeshToRigidParticles({
  mesh,
  particleRadius = 0.14,
  material = 'Fe',
  shellOnly = false,
  maxParticles = 280
} = {}) {
  if (!mesh || !mesh.vertices || !mesh.indices) {
    throw new Error('voxelizeMeshToRigidParticles requires a mesh with { vertices, indices }');
  }
  const mat = typeof material === 'object' && material?.rhoSolid
    ? material
    : resolveDynamicsMaterial(material || 'Fe');

  const verts = mesh.vertices;
  const tris = mesh.triangles || mesh.indices;
  const triCount = Math.floor((mesh.indexCount || tris.length) / 3);
  const useInterleaved = !mesh.positions;

  const getV = (idx) => {
    if (useInterleaved) {
      return [verts[idx * 6 + 0], verts[idx * 6 + 1], verts[idx * 6 + 2]];
    }
    return [mesh.positions[idx * 3 + 0], mesh.positions[idx * 3 + 1], mesh.positions[idx * 3 + 2]];
  };

  // Pre-unpack triangle cache & compute AABB
  const triData = new Float32Array(triCount * 9);
  let minX = Infinity; let minY = Infinity; let minZ = Infinity;
  let maxX = -Infinity; let maxY = -Infinity; let maxZ = -Infinity;
  for (let t = 0; t < triCount; t += 1) {
    const a = getV(tris[t * 3 + 0]);
    const b = getV(tris[t * 3 + 1]);
    const c = getV(tris[t * 3 + 2]);
    const o = t * 9;
    triData[o + 0] = a[0]; triData[o + 1] = a[1]; triData[o + 2] = a[2];
    triData[o + 3] = b[0]; triData[o + 4] = b[1]; triData[o + 5] = b[2];
    triData[o + 6] = c[0]; triData[o + 7] = c[1]; triData[o + 8] = c[2];
    for (const p of [a, b, c]) {
      if (p[0] < minX) minX = p[0]; if (p[0] > maxX) maxX = p[0];
      if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1];
      if (p[2] < minZ) minZ = p[2]; if (p[2] > maxZ) maxZ = p[2];
    }
  }

  // Adaptive radius safeguard so huge meshes stay bounded within maxParticles
  let r = Math.max(0.035, Number(particleRadius) || 0.14);
  const spanX = Math.max(1e-4, maxX - minX);
  const spanY = Math.max(1e-4, maxY - minY);
  const spanZ = Math.max(1e-4, maxZ - minZ);
  let nx = Math.max(1, Math.round(spanX / (2 * r)));
  let ny = Math.max(1, Math.round(spanY / (2 * r)));
  let nz = Math.max(1, Math.round(spanZ / (2 * r)));
  while (nx * ny * nz > Math.max(64, maxParticles * 4)) {
    r *= 1.12;
    nx = Math.max(1, Math.round(spanX / (2 * r)));
    ny = Math.max(1, Math.round(spanY / (2 * r)));
    nz = Math.max(1, Math.round(spanZ / (2 * r)));
  }

  // 3 slightly tilted rays to avoid exact edge/vertex degeneracy during parity counting
  const rayDirs = [
    normalize3(1.0, 0.0137, 0.0079),
    normalize3(0.0091, 1.0, 0.0113),
    normalize3(0.0117, 0.0083, 1.0)
  ];

  const isInside = (px, py, pz) => {
    let votes = 0;
    for (let k = 0; k < 3; k += 1) {
      const [dx, dy, dz] = rayDirs[k];
      let hits = 0;
      for (let t = 0; t < triCount; t += 1) {
        const o = t * 9;
        if (rayIntersectsTriangleMT(
          px, py, pz, dx, dy, dz,
          triData[o + 0], triData[o + 1], triData[o + 2],
          triData[o + 3], triData[o + 4], triData[o + 5],
          triData[o + 6], triData[o + 7], triData[o + 8]
        )) {
          hits += 1;
        }
      }
      if ((hits & 1) === 1) votes += 1;
    }
    return votes >= 2;
  };

  const minSurfDistSq = (px, py, pz) => {
    let best = Infinity;
    for (let t = 0; t < triCount; t += 1) {
      const o = t * 9;
      const d2 = pointToTriangleDistSq(
        px, py, pz,
        triData[o + 0], triData[o + 1], triData[o + 2],
        triData[o + 3], triData[o + 4], triData[o + 5],
        triData[o + 6], triData[o + 7], triData[o + 8]
      );
      if (d2 < best) best = d2;
    }
    return best;
  };

  const dxStep = spanX / nx;
  const dyStep = spanY / ny;
  const dzStep = spanZ / nz;
  const shellThreshSq = (r * 0.78) * (r * 0.78);
  const rawPts = [];

  for (let ix = 0; ix < nx; ix += 1) {
    const px = minX + (ix + 0.5) * dxStep;
    for (let iy = 0; iy < ny; iy += 1) {
      const py = minY + (iy + 0.5) * dyStep;
      for (let iz = 0; iz < nz; iz += 1) {
        const pz = minZ + (iz + 0.5) * dzStep;
        const inside = isInside(px, py, pz);
        if (shellOnly) {
          const d2 = minSurfDistSq(px, py, pz);
          if (d2 <= shellThreshSq || (inside && d2 <= (r * 1.45) * (r * 1.45))) {
            rawPts.push([px, py, pz]);
          }
        } else if (inside) {
          rawPts.push([px, py, pz]);
        } else if (minSurfDistSq(px, py, pz) <= (r * 0.42) * (r * 0.42)) {
          // Include thin walls/teeth thinner than 2r so gears & crucibles keep crisp collision teeth!
          rawPts.push([px, py, pz]);
        }
      }
    }
  }

  // Fallback for ultra-thin open/degenerate meshes: sample triangle centroids
  if (rawPts.length === 0) {
    const stride = Math.max(1, Math.floor(triCount / Math.max(8, Math.min(64, maxParticles))));
    for (let t = 0; t < triCount; t += stride) {
      const o = t * 9;
      rawPts.push([
        (triData[o + 0] + triData[o + 3] + triData[o + 6]) / 3,
        (triData[o + 1] + triData[o + 4] + triData[o + 7]) / 3,
        (triData[o + 2] + triData[o + 5] + triData[o + 8]) / 3
      ]);
    }
  }

  // Downsample deterministically if above maxParticles
  let finalRaw = rawPts;
  if (rawPts.length > maxParticles) {
    finalRaw = [];
    const step = rawPts.length / maxParticles;
    for (let k = 0; k < maxParticles; k += 1) {
      finalRaw.push(rawPts[Math.min(rawPts.length - 1, Math.floor(k * step))]);
    }
  }

  // Exact COM computation & synchronized shift on BOTH particles AND visual mesh!
  let cx = 0; let cy = 0; let cz = 0;
  for (const p of finalRaw) { cx += p[0]; cy += p[1]; cz += p[2]; }
  cx /= finalRaw.length; cy /= finalRaw.length; cz /= finalRaw.length;

  const restVol = Math.pow(2.0 * r, 3) * 0.96;
  const pMass = mat.rhoSolid * restVol;
  const particles = finalRaw.map((p) => ({
    localPos: [p[0] - cx, p[1] - cy, p[2] - cz],
    radius: r,
    mass: pMass,
    restVol
  }));
  const centeredMesh = shiftMeshByOffset(mesh, [cx, cy, cz]);

  return {
    schema: ULG_MESH_RIGID_PARTICLES_SCHEMA,
    particles,
    centeredMesh,
    comOffset: [cx, cy, cz],
    renderScale: 1.0,
    particleRadius: r,
    restVol,
    particleMass: pMass,
    totalMass: pMass * particles.length,
    bounds: { min: [minX - cx, minY - cy, minZ - cz], max: [maxX - cx, maxY - cy, maxZ - cz] }
  };
}

/**
 * Voxelize any analytical 3D signed-distance function `sdfFn(x, y, z) <= 0` directly
 * into a COM-aligned rigid-body particle cloud with Gate 1-2 physical density.
 */
export function voxelizeSdfToRigidParticles({
  sdfFn,
  boundsMin = [-1, -1, -1],
  boundsMax = [1, 1, 1],
  particleRadius = 0.14,
  material = 'Fe',
  surfaceMesh = null,
  maxParticles = 280
} = {}) {
  if (typeof sdfFn !== 'function') {
    throw new Error('voxelizeSdfToRigidParticles requires an analytical sdfFn(x, y, z)');
  }
  const mat = typeof material === 'object' && material?.rhoSolid
    ? material
    : resolveDynamicsMaterial(material || 'Fe');
  let r = Math.max(0.035, Number(particleRadius) || 0.14);
  const spanX = Math.max(1e-4, boundsMax[0] - boundsMin[0]);
  const spanY = Math.max(1e-4, boundsMax[1] - boundsMin[1]);
  const spanZ = Math.max(1e-4, boundsMax[2] - boundsMin[2]);
  let nx = Math.max(1, Math.round(spanX / (2 * r)));
  let ny = Math.max(1, Math.round(spanY / (2 * r)));
  let nz = Math.max(1, Math.round(spanZ / (2 * r)));
  while (nx * ny * nz > Math.max(64, maxParticles * 4)) {
    r *= 1.12;
    nx = Math.max(1, Math.round(spanX / (2 * r)));
    ny = Math.max(1, Math.round(spanY / (2 * r)));
    nz = Math.max(1, Math.round(spanZ / (2 * r)));
  }

  const rawPts = [];
  const dx = spanX / nx; const dy = spanY / ny; const dz = spanZ / nz;
  for (let ix = 0; ix < nx; ix += 1) {
    const px = boundsMin[0] + (ix + 0.5) * dx;
    for (let iy = 0; iy < ny; iy += 1) {
      const py = boundsMin[1] + (iy + 0.5) * dy;
      for (let iz = 0; iz < nz; iz += 1) {
        const pz = boundsMin[2] + (iz + 0.5) * dz;
        if (sdfFn(px, py, pz) <= r * 0.25) {
          rawPts.push([px, py, pz]);
        }
      }
    }
  }
  if (rawPts.length === 0) {
    rawPts.push([
      0.5 * (boundsMin[0] + boundsMax[0]),
      0.5 * (boundsMin[1] + boundsMax[1]),
      0.5 * (boundsMin[2] + boundsMax[2])
    ]);
  }
  let cx = 0; let cy = 0; let cz = 0;
  for (const p of rawPts) { cx += p[0]; cy += p[1]; cz += p[2]; }
  cx /= rawPts.length; cy /= rawPts.length; cz /= rawPts.length;

  const restVol = Math.pow(2.0 * r, 3) * 0.96;
  const pMass = mat.rhoSolid * restVol;
  const particles = rawPts.map((p) => ({
    localPos: [p[0] - cx, p[1] - cy, p[2] - cz],
    radius: r,
    mass: pMass,
    restVol
  }));
  const centeredMesh = surfaceMesh ? shiftMeshByOffset(surfaceMesh, [cx, cy, cz]) : null;
  return {
    schema: ULG_MESH_RIGID_PARTICLES_SCHEMA,
    particles,
    centeredMesh,
    comOffset: [cx, cy, cz],
    renderScale: 1.0,
    particleRadius: r,
    restVol,
    particleMass: pMass,
    totalMass: pMass * particles.length
  };
}
