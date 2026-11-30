// Canonical Shared Faceted 3D Cleavage Shard Geometry (`src/visualization/ulgFacetedShardGeometry.js`).
//
// Strict ULG Dogfooding: single canonical 20-triangle angular crystal/rock/metal cleavage
// shard mesh with flat outward-facing CCW normals (`[px, py, pz, nx, ny, nz]`, 24 B/vert)
// consumed by BOTH `ulgDynamicsRenderer.js` (shattered rigid/frozen shards) AND
// `ulgUniversesRenderer.js` (orbital Roche / Giant-Impact / Catastrophic-Shatter debris
// & landed shattered boulder shards).

export const ULG_FACETED_SHARD_SCHEMA = 'peercompute.ulg.faceted-shard-geometry.v1';

/**
 * Build an irregular 20-triangle angular cleavage-plane shard mesh with exact flat
 * outward-facing CCW per-face normals (`6` floats/vertex: `px, py, pz, nx, ny, nz`).
 *
 * @param {{ asymmetry?: number, seedOffset?: number }} [opts]
 * @returns {{ vertices: Float32Array, indices: Uint16Array, vertexCount: number, triangleCount: number }}
 */
export function createFacetedShardGeometry({
  asymmetry = 0.34,
  seedOffset = 0.7
} = {}) {
  const asym = Math.max(0, Math.min(0.6, Number(asymmetry) || 0.34));
  const seed = Number.isFinite(Number(seedOffset)) ? Number(seedOffset) : 0.7;
  const t = (1 + Math.sqrt(5)) * 0.5;
  const raw = [
    [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0],
    [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t],
    [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]
  ].map(([x, y, z], i) => {
    const len = Math.hypot(x, y, z) || 1;
    // Deterministic cleavage-plane facet asymmetry (jagged rock/crystal chunk, not a round marble!)
    const s = (1.0 - asym * 0.47) + asym * ((Math.sin(i * 4.17 + seed) * 0.5 + 0.5));
    return [(x / len) * s * 1.12, (y / len) * s * 0.92, (z / len) * s * 1.06];
  });

  const faces = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]
  ];

  const verts = [];
  const idx = [];
  for (let f = 0; f < faces.length; f += 1) {
    const [ia, ib, ic] = faces[f];
    const a = raw[ia];
    let b = raw[ib];
    let c = raw[ic];
    const ux = b[0] - a[0]; const uy = b[1] - a[1]; const uz = b[2] - a[2];
    const vx = c[0] - a[0]; const vy = c[1] - a[1]; const vz = c[2] - a[2];
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    // Guarantee strict outward-facing CCW winding for every facet
    if (nx * (a[0] + b[0] + c[0]) + ny * (a[1] + b[1] + c[1]) + nz * (a[2] + b[2] + c[2]) < 0) {
      const tmp = b; b = c; c = tmp;
      nx = -nx; ny = -ny; nz = -nz;
    }
    const nl = Math.hypot(nx, ny, nz) || 1;
    nx /= nl; ny /= nl; nz /= nl;
    const base = f * 3;
    verts.push(a[0], a[1], a[2], nx, ny, nz);
    verts.push(b[0], b[1], b[2], nx, ny, nz);
    verts.push(c[0], c[1], c[2], nx, ny, nz);
    idx.push(base, base + 1, base + 2);
  }

  return {
    vertices: new Float32Array(verts),
    indices: new Uint16Array(idx),
    vertexCount: faces.length * 3,
    triangleCount: faces.length
  };
}
