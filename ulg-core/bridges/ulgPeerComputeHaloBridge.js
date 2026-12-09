/**
 * @file ulgPeerComputeHaloBridge.js
 * @brief Multi-Node 3D MPM Spatial Slab Decomposition & Epoch-Fenced Halo Exchange
 *        backed by PeerCompute's live `SpatialTileLeaseBroker`
 *        (`/Users/tyr/Desktop/peercompute/peercompute/src/peercompute/core.js`).
 *
 * Splits a 3D MPM grid (nx x ny x nz) along the X axis across >= 2 peer nodes,
 * packs ghost-layer conserved fields (mass, px, py, pz, enthalpy) into typed
 * ArrayBuffer payloads with SHA-256 integrity digests, exchanges halos strictly
 * through `SpatialTileLeaseBroker.admitBoundarySummary` / `getBoundarySummary`
 * with monotonic epoch fencing, and reconstructs interior boundary layers so
 * total mass, momentum, and enthalpy match the monolithic domain to < 1e-12.
 */

import {
  SpatialTileLeaseBroker,
  SPATIAL_TILE_BOUNDARY_SCHEMA,
  SPATIAL_TILE_LEASE_SCHEMA,
  SPATIAL_TILE_STATES,
} from '../../../../../peercompute/peercompute/src/peercompute/core.js';

export {
  SpatialTileLeaseBroker,
  SPATIAL_TILE_BOUNDARY_SCHEMA,
  SPATIAL_TILE_LEASE_SCHEMA,
  SPATIAL_TILE_STATES,
};

export const ULG_HALO_PAYLOAD_SCHEMA = 'ulg.mpm.halo-slab.v1';
export const ULG_HALO_MAGIC = 0x554c4748; /* 'ULGH' */
export const ULG_HALO_VERSION = 1;
export const ULG_HALO_HEADER_BYTES = 32; /* 8 x uint32 */
export const ULG_HALO_FIELDS_PER_CELL = 5; /* mass, px, py, pz, enthalpy */

/**
 * Compute SHA-256 hex digest of a Uint8Array / ArrayBuffer in Node or browser.
 */
export async function sha256Hex(payload) {
  const bytes = payload instanceof ArrayBuffer
    ? new Uint8Array(payload)
    : new Uint8Array(payload.buffer, payload.byteOffset, payload.byteLength);

  if (globalThis.crypto?.subtle?.digest) {
    const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  const { createHash } = await import('node:crypto');
  return createHash('sha256').update(bytes).digest('hex');
}

/**
 * Compute contiguous X-slab partition bounds [xStart, xEnd) for `numSlabs` nodes.
 * Enforces `ghostWidth >= 2` and `numSlabs <= Math.floor(nx / ghostWidth)` so
 * every slab has `width >= ghostWidth` (zero negative `dstBase` indexing).
 */
export function partitionDomainAlongX(nx, numSlabs = 2, peerIds = null, ghostWidth = 2) {
  if (!Number.isInteger(ghostWidth) || ghostWidth < 2) {
    throw new RangeError(`[ulgPeerComputeHaloBridge] ghostWidth must be integer >= 2 (got ${ghostWidth})`);
  }
  if (!Number.isInteger(nx) || nx < 2 * ghostWidth) {
    throw new RangeError(
      `[ulgPeerComputeHaloBridge] nx must be integer >= ${2 * ghostWidth} for ghostWidth=${ghostWidth} (got ${nx})`
    );
  }
  const maxSlabs = Math.floor(nx / ghostWidth);
  if (!Number.isInteger(numSlabs) || numSlabs < 2 || numSlabs > maxSlabs) {
    throw new RangeError(
      `[ulgPeerComputeHaloBridge] numSlabs must be in [2, ${maxSlabs}] for nx=${nx}, ghostWidth=${ghostWidth} (got ${numSlabs})`
    );
  }
  const defaultNames = numSlabs === 2
    ? ['node-west', 'node-east']
    : Array.from({ length: numSlabs }, (_, i) => `node-slab-${i}`);
  const names = Array.isArray(peerIds) && peerIds.length === numSlabs ? peerIds : defaultNames;

  const base = Math.floor(nx / numSlabs);
  const rem = nx % numSlabs;
  const slabs = [];
  let cursor = 0;
  for (let i = 0; i < numSlabs; i++) {
    const width = base + (i < rem ? 1 : 0);
    slabs.push({
      slabIndex: i,
      peerId: names[i],
      tileId: `ulg:mpm:slab:${i}`,
      xStart: cursor,
      xEnd: cursor + width,
      width,
      westNeighbor: i > 0 ? i - 1 : -1,
      eastNeighbor: i + 1 < numSlabs ? i + 1 : -1,
    });
    cursor += width;
  }
  return slabs;
}

/**
 * Pack a 3D ghost-layer slice (ghostWidth x ny x nz x 5 Float64 fields) into a
 * self-describing little-endian ArrayBuffer.
 */
export function packHaloSlabPayload({
  slabIndex,
  faceSide, /* 0 = west ghost contribution for left neighbor, 1 = east ghost contribution for right neighbor */
  step = 0,
  ghostWidth,
  ny,
  nz,
  fields, /* Float64Array of length ghostWidth * ny * nz * 5 */
}) {
  if (
    !Number.isInteger(slabIndex) || slabIndex < 0 || slabIndex > 0xFFFFFFFF ||
    (faceSide !== 0 && faceSide !== 1) ||
    !Number.isInteger(step) || step < 0 || step > 0xFFFFFFFF ||
    !Number.isInteger(ghostWidth) || ghostWidth < 1 || ghostWidth > 0xFFFFFFFF ||
    !Number.isInteger(ny) || ny < 1 || ny > 0xFFFFFFFF ||
    !Number.isInteger(nz) || nz < 1 || nz > 0xFFFFFFFF
  ) {
    throw new RangeError('[ulgPeerComputeHaloBridge] Invalid halo header parameters');
  }
  const expectedLen = ghostWidth * ny * nz * ULG_HALO_FIELDS_PER_CELL;
  if (!(fields instanceof Float64Array) || fields.length !== expectedLen) {
    throw new RangeError(
      `[ulgPeerComputeHaloBridge] Expected Float64Array(${expectedLen}), got ${fields?.length}`
    );
  }
  const byteLength = ULG_HALO_HEADER_BYTES + fields.byteLength;
  const buffer = new ArrayBuffer(byteLength);
  const header = new DataView(buffer, 0, ULG_HALO_HEADER_BYTES);
  header.setUint32(0, ULG_HALO_MAGIC, true);
  header.setUint32(4, ULG_HALO_VERSION, true);
  header.setUint32(8, slabIndex >>> 0, true);
  header.setUint32(12, faceSide >>> 0, true);
  header.setUint32(16, step >>> 0, true);
  header.setUint32(20, ghostWidth >>> 0, true);
  header.setUint32(24, ny >>> 0, true);
  header.setUint32(28, nz >>> 0, true);

  const dataView = new Float64Array(buffer, ULG_HALO_HEADER_BYTES, expectedLen);
  dataView.set(fields);
  return buffer;
}

/**
 * Unpack and validate a binary ULG halo slab payload from ArrayBuffer / Uint8Array.
 */
export function unpackHaloSlabPayload(payload) {
  const bytes = payload instanceof ArrayBuffer
    ? new Uint8Array(payload)
    : new Uint8Array(payload.buffer, payload.byteOffset, payload.byteLength);
  if (bytes.byteLength < ULG_HALO_HEADER_BYTES) {
    throw new RangeError('[ulgPeerComputeHaloBridge] Truncated halo payload');
  }
  const aligned = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const header = new DataView(aligned, 0, ULG_HALO_HEADER_BYTES);
  const magic = header.getUint32(0, true);
  const version = header.getUint32(4, true);
  if (magic !== ULG_HALO_MAGIC || version !== ULG_HALO_VERSION) {
    throw new Error(
      `[ulgPeerComputeHaloBridge] Invalid halo header magic=0x${magic.toString(16)} version=${version}`
    );
  }
  const slabIndex = header.getUint32(8, true);
  const faceSide = header.getUint32(12, true);
  const step = header.getUint32(16, true);
  const ghostWidth = header.getUint32(20, true);
  const ny = header.getUint32(24, true);
  const nz = header.getUint32(28, true);
  const expectedLen = ghostWidth * ny * nz * ULG_HALO_FIELDS_PER_CELL;
  const expectedBytes = ULG_HALO_HEADER_BYTES + expectedLen * 8;
  if (aligned.byteLength !== expectedBytes) {
    throw new RangeError(
      `[ulgPeerComputeHaloBridge] Halo byte length mismatch: got ${aligned.byteLength}, expected ${expectedBytes}`
    );
  }
  const fields = new Float64Array(aligned, ULG_HALO_HEADER_BYTES, expectedLen);
  return { slabIndex, faceSide, step, ghostWidth, ny, nz, fields };
}

/**
 * Quadratic B-spline 1D weights on 3 nodes (base - 1, base, base + 1) matching ULG MPM P2G.
 */
function quadraticBSplineWeights(fx) {
  const w0 = 0.5 * (1.5 - fx) * (1.5 - fx);
  const w1 = 0.75 - (fx - 1.0) * (fx - 1.0);
  const w2 = 0.5 * (fx - 0.5) * (fx - 0.5);
  return [w0, w1, w2];
}

function gridOffset(ix, iy, iz, ny, nz) {
  return ((ix * ny + iy) * nz + iz) * ULG_HALO_FIELDS_PER_CELL;
}

/**
 * Compute total conserved quantities across a flat grid buffer of (nCells * 5) Float64s.
 */
export function sumGridConservedInvariants(gridFields) {
  let mass = 0.0;
  let px = 0.0;
  let py = 0.0;
  let pz = 0.0;
  let enthalpy = 0.0;
  for (let i = 0; i < gridFields.length; i += ULG_HALO_FIELDS_PER_CELL) {
    mass += gridFields[i + 0];
    px += gridFields[i + 1];
    py += gridFields[i + 2];
    pz += gridFields[i + 3];
    enthalpy += gridFields[i + 4];
  }
  return { mass, px, py, pz, enthalpy };
}

function validateParticleInDomain(pt, nx, ny, nz, index) {
  if (!pt || typeof pt !== 'object') {
    throw new RangeError(`[ulgPeerComputeHaloBridge] Particle[${index}] must be an object`);
  }
  if (
    typeof pt.x !== 'number' || !Number.isFinite(pt.x) || pt.x < 0 || pt.x >= nx ||
    typeof pt.y !== 'number' || !Number.isFinite(pt.y) || pt.y < 0 || pt.y >= ny ||
    typeof pt.z !== 'number' || !Number.isFinite(pt.z) || pt.z < 0 || pt.z >= nz
  ) {
    throw new RangeError(
      `[ulgPeerComputeHaloBridge] Particle[${index}] out of domain [0,${nx})x[0,${ny})x[0,${nz}): (${pt.x}, ${pt.y}, ${pt.z})`
    );
  }
  if (
    typeof pt.mass !== 'number' || !Number.isFinite(pt.mass) ||
    typeof pt.vx !== 'number' || !Number.isFinite(pt.vx) ||
    typeof pt.vy !== 'number' || !Number.isFinite(pt.vy) ||
    typeof pt.vz !== 'number' || !Number.isFinite(pt.vz) ||
    typeof pt.enthalpy !== 'number' || !Number.isFinite(pt.enthalpy)
  ) {
    throw new RangeError(`[ulgPeerComputeHaloBridge] Particle[${index}] has non-finite physical fields`);
  }
}

/**
 * Clamp particle coordinate into [0.5, n - 1.5] and compute base index `b in [0, n - 3]`
 * so the 3-node quadratic B-spline stencil [b, b + 2] stays strictly inside [0, n - 1]
 * with weights summing identically to 1.0 (100% conservation near domain walls).
 */
function clampedBSplineStencil(coord, n) {
  const c = coord < 0.5 ? 0.5 : (coord > n - 1.5 ? n - 1.5 : coord);
  let b = Math.floor(c - 0.5);
  if (b < 0) b = 0;
  if (b > n - 3) b = n - 3;
  return { base: b, weights: quadraticBSplineWeights(c - b) };
}

/**
 * Reference monolithic 3D quadratic B-spline P2G scatter for verification.
 * Validates particle coordinates in [0, nx) x [0, ny) x [0, nz) and clamps the
 * B-spline stencil interior to conserve 100% of mass, momentum, and enthalpy.
 */
export function scatterParticlesToMonolithicGrid(particles, { nx, ny, nz }) {
  if (!Array.isArray(particles)) {
    throw new TypeError('[ulgPeerComputeHaloBridge] particles array is required');
  }
  if (!Number.isInteger(nx) || nx < 3 || !Number.isInteger(ny) || ny < 3 || !Number.isInteger(nz) || nz < 3) {
    throw new RangeError(`[ulgPeerComputeHaloBridge] Grid dimensions must be integers >= 3 (got ${nx}x${ny}x${nz})`);
  }
  const grid = new Float64Array(nx * ny * nz * ULG_HALO_FIELDS_PER_CELL);
  for (let p = 0; p < particles.length; p++) {
    const pt = particles[p];
    validateParticleInDomain(pt, nx, ny, nz, p);
    const sx = clampedBSplineStencil(pt.x, nx);
    const sy = clampedBSplineStencil(pt.y, ny);
    const sz = clampedBSplineStencil(pt.z, nz);
    const bx = sx.base;
    const by = sy.base;
    const bz = sz.base;
    const wx = sx.weights;
    const wy = sy.weights;
    const wz = sz.weights;

    const m = pt.mass;
    const ppx = m * pt.vx;
    const ppy = m * pt.vy;
    const ppz = m * pt.vz;
    const h = pt.enthalpy;

    for (let dx = 0; dx < 3; dx++) {
      const gx = bx + dx;
      for (let dy = 0; dy < 3; dy++) {
        const gy = by + dy;
        for (let dz = 0; dz < 3; dz++) {
          const gz = bz + dz;
          const w = wx[dx] * wy[dy] * wz[dz];
          const off = gridOffset(gx, gy, gz, ny, nz);
          grid[off + 0] += w * m;
          grid[off + 1] += w * ppx;
          grid[off + 2] += w * ppy;
          grid[off + 3] += w * ppz;
          grid[off + 4] += w * h;
        }
      }
    }
  }
  return grid;
}

/**
 * Multi-node PeerCompute spatial slab halo coordinator backed by `SpatialTileLeaseBroker`.
 */
export class UlgPeerComputeHaloCoordinator {
  constructor({
    nx = 16,
    ny = 8,
    nz = 8,
    numSlabs = 2,
    peerIds = null,
    ghostWidth = 2,
    ttlMs = 15_000,
    broker = null,
  } = {}) {
    if (!Number.isInteger(ghostWidth) || ghostWidth < 2) {
      throw new RangeError(`[ulgPeerComputeHaloBridge] ghostWidth must be integer >= 2 (got ${ghostWidth})`);
    }
    if (!Number.isInteger(ny) || ny < 3 || !Number.isInteger(nz) || nz < 3) {
      throw new RangeError(`[ulgPeerComputeHaloBridge] ny and nz must be integers >= 3 (got ${ny}x${nz})`);
    }
    this.nx = nx;
    this.ny = ny;
    this.nz = nz;
    this.ghostWidth = ghostWidth;
    this.ttlMs = ttlMs;
    this.slabs = partitionDomainAlongX(nx, numSlabs, peerIds, ghostWidth);
    this.broker = broker || new SpatialTileLeaseBroker({
      name: 'ulg-mpm-halo-broker',
      defaultTtlMs: ttlMs,
    });
    this.leases = new Map(); /* tileId -> lease */
    this.haloTileLeases = new Map(); /* haloTileId -> lease */
  }

  _haloTileId(srcSlabIndex, faceSide) {
    return `ulg:mpm:halo:${srcSlabIndex}:${faceSide === 0 ? 'west' : 'east'}`;
  }

  /**
   * Acquire single-winner CAS tile leases for every spatial slab and its outgoing halo faces.
   * Atomically rolls back all newly acquired leases on any partial failure.
   */
  acquireAllSlabs({ now = Date.now() } = {}) {
    const acquired = [];
    const newSlabEntries = [];
    const newHaloEntries = [];
    try {
      for (const slab of this.slabs) {
        const res = this.broker.acquireTile({
          tileId: slab.tileId,
          peerId: slab.peerId,
          ttlMs: this.ttlMs,
          metadata: {
            slabIndex: slab.slabIndex,
            xStart: slab.xStart,
            xEnd: slab.xEnd,
            ny: this.ny,
            nz: this.nz,
          },
          now,
        });
        if (!res.ok) {
          throw new Error(
            `[ulgPeerComputeHaloBridge] Failed to acquire slab ${slab.tileId}: ${res.reason}`
          );
        }
        this.leases.set(slab.tileId, res.lease);
        newSlabEntries.push({ tileId: slab.tileId, lease: res.lease });
        acquired.push(res.lease);

        /* Acquire dedicated outgoing halo-face tiles so west & east boundary summaries never collide */
        if (slab.westNeighbor >= 0) {
          const hid = this._haloTileId(slab.slabIndex, 0);
          const hres = this.broker.acquireTile({
            tileId: hid,
            peerId: slab.peerId,
            ttlMs: this.ttlMs,
            metadata: { slabIndex: slab.slabIndex, faceSide: 0, targetSlab: slab.westNeighbor },
            now,
          });
          if (!hres.ok) {
            throw new Error(`[ulgPeerComputeHaloBridge] Failed to acquire halo tile ${hid}: ${hres.reason}`);
          }
          this.haloTileLeases.set(hid, hres.lease);
          newHaloEntries.push({ tileId: hid, lease: hres.lease });
        }
        if (slab.eastNeighbor >= 0) {
          const hid = this._haloTileId(slab.slabIndex, 1);
          const hres = this.broker.acquireTile({
            tileId: hid,
            peerId: slab.peerId,
            ttlMs: this.ttlMs,
            metadata: { slabIndex: slab.slabIndex, faceSide: 1, targetSlab: slab.eastNeighbor },
            now,
          });
          if (!hres.ok) {
            throw new Error(`[ulgPeerComputeHaloBridge] Failed to acquire halo tile ${hid}: ${hres.reason}`);
          }
          this.haloTileLeases.set(hid, hres.lease);
          newHaloEntries.push({ tileId: hid, lease: hres.lease });
        }
      }
      return acquired;
    } catch (err) {
      for (let i = newHaloEntries.length - 1; i >= 0; i--) {
        const { tileId, lease } = newHaloEntries[i];
        try { this.broker.releaseTile(lease, { reason: 'acquire-rollback', now }); } catch {}
        this.haloTileLeases.delete(tileId);
      }
      for (let i = newSlabEntries.length - 1; i >= 0; i--) {
        const { tileId, lease } = newSlabEntries[i];
        try { this.broker.releaseTile(lease, { reason: 'acquire-rollback', now }); } catch {}
        this.leases.delete(tileId);
      }
      throw err;
    }
  }

  /**
   * Renew all active slab and halo tile leases before TTL expiry.
   */
  renewAllSlabs({ ttlMs = this.ttlMs, now = Date.now() } = {}) {
    const renewed = [];
    for (const [tileId, lease] of this.leases.entries()) {
      const res = this.broker.renewTile(lease, { ttlMs, now });
      if (!res.ok) {
        throw new Error(`[ulgPeerComputeHaloBridge] renewTile failed for ${tileId}: ${res.reason}`);
      }
      this.leases.set(tileId, res.lease);
      renewed.push(res.lease);
    }
    for (const [hid, lease] of this.haloTileLeases.entries()) {
      const res = this.broker.renewTile(lease, { ttlMs, now });
      if (!res.ok) {
        throw new Error(`[ulgPeerComputeHaloBridge] renewTile failed for ${hid}: ${res.reason}`);
      }
      this.haloTileLeases.set(hid, res.lease);
    }
    return renewed;
  }

  /**
   * Release all active slab and halo tile leases, advancing epoch fences.
   * Attempts every release even if one fails, clears maps in finally, and rethrows collected errors.
   */
  releaseAllSlabs({ reason = 'step-complete', now = Date.now() } = {}) {
    const released = [];
    const errors = [];
    try {
      for (const [tileId, lease] of this.leases.entries()) {
        try {
          const res = this.broker.releaseTile(lease, { reason, now });
          if (!res.ok) {
            errors.push(new Error(`[ulgPeerComputeHaloBridge] releaseTile failed for ${tileId}: ${res.reason}`));
          } else {
            released.push(res);
          }
        } catch (err) {
          errors.push(err);
        }
      }
      for (const [hid, lease] of this.haloTileLeases.entries()) {
        try {
          const res = this.broker.releaseTile(lease, { reason, now });
          if (!res.ok) {
            errors.push(new Error(`[ulgPeerComputeHaloBridge] releaseTile failed for ${hid}: ${res.reason}`));
          }
        } catch (err) {
          errors.push(err);
        }
      }
    } finally {
      this.leases.clear();
      this.haloTileLeases.clear();
    }
    if (errors.length === 1) {
      throw errors[0];
    }
    if (errors.length > 1) {
      throw new AggregateError(
        errors,
        `[ulgPeerComputeHaloBridge] releaseAllSlabs encountered ${errors.length} errors`
      );
    }
    return released;
  }

  /**
   * Validate all particle coordinates in [0, nx) x [0, ny) x [0, nz) and route each
   * particle strictly to its owning X-slab (never misrouting out-of-domain coordinates).
   */
  distributeParticles(particles) {
    if (!Array.isArray(particles)) {
      throw new TypeError('[ulgPeerComputeHaloBridge] particles array is required');
    }
    const { nx, ny, nz } = this;
    const slabParticles = this.slabs.map(() => []);
    for (let p = 0; p < particles.length; p++) {
      const pt = particles[p];
      validateParticleInDomain(pt, nx, ny, nz, p);
      let owner = -1;
      for (let s = 0; s < this.slabs.length; s++) {
        if (pt.x >= this.slabs[s].xStart && pt.x < this.slabs[s].xEnd) {
          owner = s;
          break;
        }
      }
      if (owner < 0) {
        throw new RangeError(`[ulgPeerComputeHaloBridge] Particle[${p}] x=${pt.x} did not match any slab`);
      }
      slabParticles[owner].push(pt);
    }
    return slabParticles;
  }

  /**
   * Pull neighbor halos via broker.getBoundarySummary (epoch-fenced), verify payload
   * SHA-256 integrity and header metadata, and accumulate into slab interiors.
   */
  async receiveHalos(localGrids, { step = 0 } = {}) {
    if (!Number.isInteger(step) || step < 0 || step > 0xFFFFFFFF) {
      throw new RangeError(`[ulgPeerComputeHaloBridge] Invalid step: ${step}`);
    }
    const { ny, nz, ghostWidth } = this;
    const cellStride = ny * nz * ULG_HALO_FIELDS_PER_CELL;
    const expectedFieldLen = ghostWidth * cellStride;

    const verifyAndUnpack = async (srcHid, expectedSlabIndex, expectedFaceSide) => {
      const srcLease = this.haloTileLeases.get(srcHid);
      if (!srcLease) {
        throw new Error(`[ulgPeerComputeHaloBridge] Missing halo lease for ${srcHid}`);
      }
      const summary = this.broker.getBoundarySummary(srcHid, {
        expectedEpoch: srcLease.epoch,
        includePayload: true,
      });
      if (!summary || !summary.payload || typeof summary.sha256 !== 'string') {
        throw new Error(`[ulgPeerComputeHaloBridge] Missing neighbor halo summary ${srcHid}`);
      }
      const actualDigest = await sha256Hex(summary.payload);
      if (actualDigest !== summary.sha256) {
        throw new Error(
          `[ulgPeerComputeHaloBridge] Halo SHA-256 verification failed on ${srcHid}: computed=${actualDigest} summary=${summary.sha256}`
        );
      }
      if (
        summary.metadata &&
        typeof summary.metadata.expectedSha256 === 'string' &&
        actualDigest !== summary.metadata.expectedSha256
      ) {
        throw new Error(
          `[ulgPeerComputeHaloBridge] Halo metadata SHA-256 mismatch on ${srcHid}: computed=${actualDigest} expected=${summary.metadata.expectedSha256}`
        );
      }
      const unpacked = unpackHaloSlabPayload(summary.payload);
      if (
        unpacked.slabIndex !== expectedSlabIndex ||
        unpacked.faceSide !== expectedFaceSide ||
        unpacked.step !== step ||
        unpacked.ghostWidth !== ghostWidth ||
        unpacked.ny !== ny ||
        unpacked.nz !== nz ||
        unpacked.fields.length !== expectedFieldLen
      ) {
        throw new Error(
          `[ulgPeerComputeHaloBridge] Halo header metadata mismatch on ${srcHid}: ` +
          `got (slab=${unpacked.slabIndex}, face=${unpacked.faceSide}, step=${unpacked.step}, ` +
          `gw=${unpacked.ghostWidth}, ny=${unpacked.ny}, nz=${unpacked.nz})`
        );
      }
      for (let i = 0; i < unpacked.fields.length; i++) {
        if (!Number.isFinite(unpacked.fields[i])) {
          throw new RangeError(`[ulgPeerComputeHaloBridge] Non-finite halo value at ${srcHid}[${i}]`);
        }
      }
      return unpacked;
    };

    const slabInteriors = [];
    for (const slab of this.slabs) {
      const localBuf = localGrids[slab.slabIndex];
      const interior = new Float64Array(
        localBuf.subarray(ghostWidth * cellStride, (ghostWidth + slab.width) * cellStride)
      );

      /* Receive west neighbor's EAST ghost (contributes to our leftmost ghostWidth interior layers) */
      if (slab.westNeighbor >= 0) {
        const srcHid = this._haloTileId(slab.westNeighbor, 1);
        const unpacked = await verifyAndUnpack(srcHid, slab.westNeighbor, 1);
        for (let i = 0; i < unpacked.fields.length; i++) {
          interior[i] += unpacked.fields[i];
        }
      }

      /* Receive east neighbor's WEST ghost (contributes to our rightmost ghostWidth interior layers) */
      if (slab.eastNeighbor >= 0) {
        const srcHid = this._haloTileId(slab.eastNeighbor, 0);
        const unpacked = await verifyAndUnpack(srcHid, slab.eastNeighbor, 0);
        const dstBase = (slab.width - ghostWidth) * cellStride;
        for (let i = 0; i < unpacked.fields.length; i++) {
          interior[dstBase + i] += unpacked.fields[i];
        }
      }

      slabInteriors.push(interior);
    }
    return slabInteriors;
  }

  /**
   * Perform full distributed P2G scatter across spatial slabs, pack ghost halos,
   * exchange through PeerCompute's `SpatialTileLeaseBroker.admitBoundarySummary`
   * / `getBoundarySummary` with SHA-256 verification, and reduce halos into owning
   * slab interiors.
   */
  async scatterAndExchangeHalos(particles, { step = 0, now = Date.now() } = {}) {
    if (!Number.isInteger(step) || step < 0 || step > 0xFFFFFFFF) {
      throw new RangeError(`[ulgPeerComputeHaloBridge] Invalid step: ${step}`);
    }
    if (this.leases.size !== this.slabs.length) {
      this.acquireAllSlabs({ now });
    }

    const { nx, ny, nz, ghostWidth } = this;
    const cellStride = ny * nz * ULG_HALO_FIELDS_PER_CELL;

    /* 1. Validate & assign each particle strictly to its owning X-slab */
    const slabParticles = this.distributeParticles(particles);

    /* 2. Local padded P2G scatter on each node: local x covers [xStart - ghostWidth, xEnd + ghostWidth) */
    const localGrids = this.slabs.map((slab, sIdx) => {
      const localNx = slab.width + 2 * ghostWidth;
      const buf = new Float64Array(localNx * cellStride);
      const pts = slabParticles[sIdx];
      for (let p = 0; p < pts.length; p++) {
        const pt = pts[p];
        const sx = clampedBSplineStencil(pt.x, nx);
        const sy = clampedBSplineStencil(pt.y, ny);
        const sz = clampedBSplineStencil(pt.z, nz);
        const bx = sx.base;
        const by = sy.base;
        const bz = sz.base;
        const wx = sx.weights;
        const wy = sy.weights;
        const wz = sz.weights;

        const m = pt.mass;
        const ppx = m * pt.vx;
        const ppy = m * pt.vy;
        const ppz = m * pt.vz;
        const h = pt.enthalpy;

        for (let dx = 0; dx < 3; dx++) {
          const gx = bx + dx;
          const lx = gx - slab.xStart + ghostWidth;
          if (lx < 0 || lx >= localNx) {
            throw new RangeError(
              `[ulgPeerComputeHaloBridge] Particle stencil exceeded ghostWidth=${ghostWidth} (gx=${gx})`
            );
          }
          for (let dy = 0; dy < 3; dy++) {
            const gy = by + dy;
            for (let dz = 0; dz < 3; dz++) {
              const gz = bz + dz;
              const w = wx[dx] * wy[dy] * wz[dz];
              const off = gridOffset(lx, gy, gz, ny, nz);
              buf[off + 0] += w * m;
              buf[off + 1] += w * ppx;
              buf[off + 2] += w * ppy;
              buf[off + 3] += w * ppz;
              buf[off + 4] += w * h;
            }
          }
        }
      }
      return buf;
    });

    /* 3. Pack outgoing ghost layers and admit through PeerCompute SpatialTileLeaseBroker */
    const admittedSummaries = [];
    for (const slab of this.slabs) {
      const localBuf = localGrids[slab.slabIndex];

      /* West ghost contribution (local x = 0 .. ghostWidth - 1) destined for west neighbor */
      if (slab.westNeighbor >= 0) {
        const ghostSlice = new Float64Array(localBuf.subarray(0, ghostWidth * cellStride));
        const payload = packHaloSlabPayload({
          slabIndex: slab.slabIndex,
          faceSide: 0,
          step,
          ghostWidth,
          ny,
          nz,
          fields: ghostSlice,
        });
        const expectedDigest = await sha256Hex(payload);
        const hid = this._haloTileId(slab.slabIndex, 0);
        const lease = this.haloTileLeases.get(hid);
        const admitRes = this.broker.admitBoundarySummary({
          tileId: hid,
          peerId: slab.peerId,
          epoch: lease.epoch,
          token: lease.token,
          schema: ULG_HALO_PAYLOAD_SCHEMA,
          payload,
          metadata: {
            step,
            srcSlab: slab.slabIndex,
            dstSlab: slab.westNeighbor,
            expectedSha256: expectedDigest,
          },
          now,
        });
        if (!admitRes.ok) {
          throw new Error(
            `[ulgPeerComputeHaloBridge] Broker rejected west halo for ${hid}: ${admitRes.reason}`
          );
        }
        if (admitRes.summary.sha256 !== expectedDigest) {
          throw new Error(
            `[ulgPeerComputeHaloBridge] SHA-256 mismatch on ${hid}: broker=${admitRes.summary.sha256} expected=${expectedDigest}`
          );
        }
        admittedSummaries.push(admitRes.summary);
      }

      /* East ghost contribution (local x = ghostWidth + width .. 2*ghostWidth + width - 1) destined for east neighbor */
      if (slab.eastNeighbor >= 0) {
        const eastStart = (ghostWidth + slab.width) * cellStride;
        const ghostSlice = new Float64Array(
          localBuf.subarray(eastStart, eastStart + ghostWidth * cellStride)
        );
        const payload = packHaloSlabPayload({
          slabIndex: slab.slabIndex,
          faceSide: 1,
          step,
          ghostWidth,
          ny,
          nz,
          fields: ghostSlice,
        });
        const expectedDigest = await sha256Hex(payload);
        const hid = this._haloTileId(slab.slabIndex, 1);
        const lease = this.haloTileLeases.get(hid);
        const admitRes = this.broker.admitBoundarySummary({
          tileId: hid,
          peerId: slab.peerId,
          epoch: lease.epoch,
          token: lease.token,
          schema: ULG_HALO_PAYLOAD_SCHEMA,
          payload,
          metadata: {
            step,
            srcSlab: slab.slabIndex,
            dstSlab: slab.eastNeighbor,
            expectedSha256: expectedDigest,
          },
          now,
        });
        if (!admitRes.ok) {
          throw new Error(
            `[ulgPeerComputeHaloBridge] Broker rejected east halo for ${hid}: ${admitRes.reason}`
          );
        }
        if (admitRes.summary.sha256 !== expectedDigest) {
          throw new Error(
            `[ulgPeerComputeHaloBridge] SHA-256 mismatch on ${hid}: broker=${admitRes.summary.sha256} expected=${expectedDigest}`
          );
        }
        admittedSummaries.push(admitRes.summary);
      }
    }

    /* 4. Pull neighbor halos via broker.getBoundarySummary (epoch-fenced + SHA-256 + header verified) */
    const slabInteriors = await this.receiveHalos(localGrids, { step });

    /* 5. Assemble stitched global grid and sum per-slab conserved invariants */
    const stitchedGrid = new Float64Array(nx * cellStride);
    const slabTotals = [];
    const totalDistributed = { mass: 0, px: 0, py: 0, pz: 0, enthalpy: 0 };

    for (const slab of this.slabs) {
      const interior = slabInteriors[slab.slabIndex];
      stitchedGrid.set(interior, slab.xStart * cellStride);
      const inv = sumGridConservedInvariants(interior);
      slabTotals.push({ slabIndex: slab.slabIndex, peerId: slab.peerId, ...inv });
      totalDistributed.mass += inv.mass;
      totalDistributed.px += inv.px;
      totalDistributed.py += inv.py;
      totalDistributed.pz += inv.pz;
      totalDistributed.enthalpy += inv.enthalpy;
    }

    return {
      step,
      slabs: this.slabs,
      slabInteriors,
      stitchedGrid,
      slabTotals,
      totalDistributed,
      admittedSummaries,
      brokerCounters: { ...this.broker.counters },
    };
  }

  /**
   * Verify monotonic epoch fencing: stale epoch rejection, lease renewal,
   * release-induced epoch advance, and post-release stale token rejection.
   */
  verifyEpochFencing({ now = Date.now() } = {}) {
    const fenceTileId = 'ulg:mpm:fence-audit:slab-0';
    const dummyPayload = packHaloSlabPayload({
      slabIndex: 0,
      faceSide: 1,
      step: 1,
      ghostWidth: 1,
      ny: 2,
      nz: 2,
      fields: new Float64Array(1 * 2 * 2 * ULG_HALO_FIELDS_PER_CELL).fill(1.0),
    });

    const acq1 = this.broker.acquireTile({
      tileId: fenceTileId,
      peerId: 'node-west',
      ttlMs: 5_000,
      now,
    });
    if (!acq1.ok) {
      throw new Error(`[ulgPeerComputeHaloBridge] Fence audit acquire 1 failed: ${acq1.reason}`);
    }
    const epoch1 = acq1.lease.epoch;

    const ren1 = this.broker.renewTile(acq1.lease, { ttlMs: 10_000, now: now + 100 });
    if (!ren1.ok || ren1.lease.epoch !== epoch1) {
      throw new Error('[ulgPeerComputeHaloBridge] Fence audit renew failed');
    }

    const activeAdmit = this.broker.admitBoundarySummary({
      tileId: fenceTileId,
      peerId: 'node-west',
      epoch: epoch1,
      token: ren1.lease.token,
      schema: ULG_HALO_PAYLOAD_SCHEMA,
      payload: dummyPayload,
      now: now + 150,
    });

    /* Wrong peer on active epoch must be rejected fail-closed */
    const wrongOwnerReject = this.broker.admitBoundarySummary({
      tileId: fenceTileId,
      peerId: 'node-east',
      epoch: epoch1,
      schema: ULG_HALO_PAYLOAD_SCHEMA,
      payload: dummyPayload,
      now: now + 200,
    });

    /* Release advances epoch fence; subsequent submission with old lease must fail closed */
    const rel1 = this.broker.releaseTile(ren1.lease, { reason: 'handoff', now: now + 250 });
    const postReleaseReject = this.broker.admitBoundarySummary({
      tileId: fenceTileId,
      peerId: 'node-west',
      epoch: epoch1,
      token: ren1.lease.token,
      schema: ULG_HALO_PAYLOAD_SCHEMA,
      payload: dummyPayload,
      now: now + 300,
    });

    /* New owner acquires cleanly at strictly greater epoch */
    const acq2 = this.broker.acquireTile({
      tileId: fenceTileId,
      peerId: 'node-east',
      ttlMs: 5_000,
      now: now + 350,
    });
    const epoch2 = acq2.ok ? acq2.lease.epoch : -1;

    /* Stale epoch (epoch1 < epoch2) against active lease must be rejected fail-closed */
    const staleEpochReject = this.broker.admitBoundarySummary({
      tileId: fenceTileId,
      peerId: 'node-east',
      epoch: epoch1,
      schema: ULG_HALO_PAYLOAD_SCHEMA,
      payload: dummyPayload,
      now: now + 375,
    });

    const rel2 = acq2.ok
      ? this.broker.releaseTile(acq2.lease, { reason: 'audit-cleanup', now: now + 450 })
      : null;

    return {
      epoch1,
      nextEpochAfterRelease: rel1.nextEpoch,
      epoch2,
      activeAdmitOk: activeAdmit.ok,
      staleEpochRejected: !staleEpochReject.ok && staleEpochReject.reason === 'stale-epoch',
      staleEpochReason: staleEpochReject.reason,
      wrongOwnerRejected: !wrongOwnerReject.ok && wrongOwnerReject.reason === 'not-owner',
      wrongOwnerReason: wrongOwnerReject.reason,
      postReleaseStaleRejected: !postReleaseReject.ok && postReleaseReject.reason === 'stale-epoch',
      postReleaseStaleReason: postReleaseReject.reason,
      epochMonotonic: acq2.ok && epoch2 > epoch1,
      cleanupOk: Boolean(rel2?.ok),
    };
  }
}
