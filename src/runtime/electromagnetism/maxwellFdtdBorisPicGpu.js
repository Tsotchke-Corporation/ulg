// Canonical General 3D WebGPU Maxwell-FDTD & Coupled Relativistic Boris-Pusher Lorentz/PIC Solver
// (`src/runtime/electromagnetism/maxwellFdtdBorisPicGpu.js`, method `maxwell-fdtd-boris-pic@1`).
//
// First-principles 3D electromagnetic field + charged-particle substrate serving ULG across scales:
//   - 3D Staggered Yee-Taflove FDTD (`update_h_field`, `update_e_field`) with unconditionally stable
//     semi-implicit exponential conductivity integrator (`exp(-sigma * dt / eps)`) for metals & plasmas,
//     absorbing Mur/PML border sponge, and eddy-current Joule dissipation `P_J = sigma |E|^2`.
//   - Coupled 3D Relativistic Boris-Pusher Lorentz PIC (`boris_push_and_deposit_j`) with trilinear
//     Cloud-in-Cell (CIC) E/B gather, exact energy-conserving magnetic rotation (`r_L = gamma m v / |qB|`),
//     exact `E x B` drift, and fixed-point atomic current deposition `J = q * v`.
//   - Strictly dogfoods ULG Gate 1-2 `resolveCanonicalMaterialElectromagnetics` for `(eps_r, mu_r, sigma, T_C)`.
//   - Strictly Star Spec v0.4 & Gate 6 compliant: ZERO serial 1-thread kernels (`@workgroup_size(64)`),
//     <= 8 storage buffers per stage, Apple Metal/Safari WGSL safe, zero hot-loop host readbacks!

import {
  computeBufferBinding,
  createCachedExplicitBindGroup,
  createCachedExplicitComputePipeline
} from '../webgpuComputeLayout.js';
import { resolveCanonicalMaterialElectromagnetics } from '../material/canonicalMaterialLookup.js';
import {
  LAW_ADAPTER_MODES,
  LAW_FALLBACK_POLICIES,
  LAW_SPATIAL_AUTHORITIES
} from '../sph/lawAdapterContract.js';
import { ULG_ACCURACY_TIERS } from '../../../ulg-gpu-abi/src/materialFoundationAbi.js';
import { createMaterialClosureArtifact, hashPayload } from '../../../ulg-gpu-abi/src/index.js';

export const ULG_MAXWELL_FDTD_BORIS_SCHEMA = 'peercompute.ulg.maxwell-fdtd-boris-pic.v1';

export const MAXWELL_FDTD_BORIS_LAW_ADAPTER = Object.freeze({
  id: 'maxwell-fdtd-boris-pic',
  lawNodeId: 'law:maxwell-fdtd-boris-pic',
  orderConstraint: 'after:material-polytope-lut-pack',
  adapterMode: LAW_ADAPTER_MODES.COUPLED_FIELD_PARTICLE,
  spatialAuthority: LAW_SPATIAL_AUTHORITIES.CANONICAL_SS_EPOCH,
  reads: Object.freeze(['maxwell-e-field', 'maxwell-h-field', 'maxwell-material-grid', 'pic-charged-particles']),
  writes: Object.freeze(['maxwell-e-field', 'maxwell-h-field', 'pic-charged-particles', 'maxwell-j-atomic']),
  accumulates: Object.freeze(['maxwell-joule-heating', 'maxwell-em-telemetry']),
  conservedQuantities: Object.freeze(['charge', 'electromagnetic-particle-energy', 'div-b-zero']),
  validityDomain: Object.freeze({ courantNumberMax: 0.98, requiresPositivePermittivity: true }),
  fallbackPolicy: LAW_FALLBACK_POLICIES.EXACT_SUBSTEP,
  scaleRangeM: Object.freeze([1e-9, 1e3]),
  fundamentalLaws: Object.freeze([
    'maxwell-faraday-yee-fdtd-3d',
    'maxwell-ampere-exponential-conductivity-3d',
    'relativistic-boris-lorentz-pic',
    'ohmic-eddy-current-joule-heating'
  ])
});

// Particle layout: 2 vec4<f32> = 8 floats = 32 bytes/particle
//   [0] pos_q: vec4(x_cell, y_cell, z_cell, charge_q)
//   [1] vel_m: vec4(ux, uy, uz, mass_m)  (relativistic proper velocity u = gamma * v!)
export const MAXWELL_PIC_PARTICLE_STRIDE_FLOATS = 8;
export const MAXWELL_PIC_PARTICLE_STRIDE_BYTES = 32;

const GPU_BUF = Object.freeze({
  MAP_READ: 0x0001,
  COPY_SRC: 0x0004,
  COPY_DST: 0x0008,
  VERTEX: 0x0020,
  UNIFORM: 0x0040,
  STORAGE: 0x0080
});

/**
 * Build a 3D Yee material voxel grid (`vec4<f32>` per cell: `[inv_eps_r, inv_mu_r, sigma_norm, sponge]`)
 * directly from ULG Gate 1-2 `resolveCanonicalMaterialElectromagnetics` closures!
 */
export function buildMaxwellMaterialVoxelGrid({
  nx = 32,
  ny = 32,
  nz = 32,
  objects = [],
  spongeWidth = 4,
  spongeMax = 0.085,
  freqHz = 25000,
  sigmaScale = 1.0
} = {}) {
  const cellCount = nx * ny * nz;
  const data = new Float32Array(cellCount * 4);
  const resolvedObjects = (objects || []).map((obj) => {
    const em = obj.materialKey != null
      ? resolveCanonicalMaterialElectromagnetics(obj.materialKey, { freqHz, temperatureK: obj.temperatureK ?? 298.15 })
      : null;
    const epsR = Math.max(1.0, Math.min(80.0, Number(obj.epsR ?? em?.staticDielectricConstant ?? 1.0)));
    const muR = Math.max(0.95, Math.min(25.0, Number(obj.muR ?? Math.min(25.0, em?.relativePermeability ?? 1.0))));
    const rawSigma = Number(obj.sigmaSPerM ?? em?.electricalConductivitySPerM ?? 0.0);
    // Map real physical conductivities (1e-12 insulator -> 6e7 S/m Ag/Cu) smoothly into Yee normalized sigma_sim
    // while strictly keeping insulators (sigma < 1 S/m) at 0.0 and preserving real metal ordering!
    const sigmaNorm = rawSigma > 1.0
      ? Math.min(6.0, (Math.log10(rawSigma) / 7.8) * 1.65 * sigmaScale)
      : 0.0;
    return {
      ...obj,
      epsR,
      muR,
      sigmaSPerM: rawSigma,
      sigmaNorm,
      emClosure: em
    };
  });

  for (let z = 0; z < nz; z += 1) {
    const dzBorder = Math.min(z, nz - 1 - z);
    for (let y = 0; y < ny; y += 1) {
      const dyBorder = Math.min(y, ny - 1 - y);
      for (let x = 0; x < nx; x += 1) {
        const dxBorder = Math.min(x, nx - 1 - x);
        const minEdge = Math.min(dxBorder, dyBorder, dzBorder);
        let sponge = 0.0;
        if (spongeWidth > 0 && minEdge < spongeWidth) {
          const t = (spongeWidth - minEdge) / spongeWidth;
          sponge = spongeMax * t * t;
        }
        let invEps = 1.0;
        let invMu = 1.0;
        let sigma = 0.0;

        for (const obj of resolvedObjects) {
          let hit = false;
          if (obj.shape === 'sphere') {
            const c = obj.center || [nx * 0.5, ny * 0.5, nz * 0.5];
            const r = Number(obj.radius) || 4.0;
            const d2 = (x - c[0]) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2;
            hit = d2 <= r * r;
          } else if (obj.shape === 'cylinder') {
            const c = obj.center || [nx * 0.5, ny * 0.5, nz * 0.5];
            const r = Number(obj.radius) || 4.0;
            const hh = Number(obj.halfHeight) || 5.0;
            hit = ((x - c[0]) ** 2 + (z - c[2]) ** 2 <= r * r) && Math.abs(y - c[1]) <= hh;
          } else if (obj.shape === 'box') {
            const mn = obj.min || [0, 0, 0];
            const mx = obj.max || [nx, ny, nz];
            hit = x >= mn[0] && x <= mx[0] && y >= mn[1] && y <= mx[1] && z >= mn[2] && z <= mx[2];
          }
          if (hit) {
            invEps = 1.0 / obj.epsR;
            invMu = 1.0 / obj.muR;
            sigma = obj.sigmaNorm;
          }
        }

        const o = (z * ny * nx + y * nx + x) * 4;
        data[o + 0] = invEps;
        data[o + 1] = invMu;
        data[o + 2] = sigma;
        data[o + 3] = sponge;
      }
    }
  }

  return Object.freeze({
    nx,
    ny,
    nz,
    cellCount,
    data,
    objects: Object.freeze(resolvedObjects)
  });
}

/**
 * Stamp a 3D azimuthal induction coil / dipole antenna current mask `J_coil(x, y, z)`
 * into a `vec4<f32>` grid (`[Jx, Jy, Jz, drive_mask]`).
 */
export function buildInductionCoilSourceGrid({
  nx = 32,
  ny = 32,
  nz = 32,
  center = null,
  radiusCells = 8.5,
  halfHeightCells = 3.5,
  thicknessCells = 1.6,
  amplitude = 1.0,
  mode = 'coil' // 'coil' (azimuthal solenoid loop) | 'dipole' (oscillating Ez point antenna)
} = {}) {
  const cx = center ? center[0] : (nx - 1) * 0.5;
  const cy = center ? center[1] : (ny - 1) * 0.5;
  const cz = center ? center[2] : (nz - 1) * 0.5;
  const data = new Float32Array(nx * ny * nz * 4);

  for (let z = 0; z < nz; z += 1) {
    for (let y = 0; y < ny; y += 1) {
      for (let x = 0; x < nx; x += 1) {
        const dx = x - cx;
        const dy = y - cy;
        const dz = z - cz;
        const o = (z * ny * nx + y * nx + x) * 4;
        if (mode === 'dipole') {
          const r2 = dx * dx + dy * dy + dz * dz;
          if (r2 <= thicknessCells * thicknessCells * 2.2) {
            const w = Math.exp(-r2 / Math.max(0.35, thicknessCells * thicknessCells));
            data[o + 0] = 0.0;
            data[o + 1] = amplitude * w;
            data[o + 2] = 0.0;
            data[o + 3] = 1.0;
          }
        } else {
          const rho = Math.hypot(dx, dz);
          const dr = Math.abs(rho - radiusCells);
          if (rho > 0.5 && dr <= thicknessCells && Math.abs(dy) <= halfHeightCells) {
            const w = Math.exp(-(dr * dr) / Math.max(0.35, 0.5 * thicknessCells * thicknessCells));
            // Azimuthal tangent around Y axis: (-dz/rho, 0, +dx/rho) -> produces vertical B_y inside coil!
            data[o + 0] = (-dz / rho) * amplitude * w;
            data[o + 1] = 0.0;
            data[o + 2] = (dx / rho) * amplitude * w;
            data[o + 3] = 1.0;
          }
        }
      }
    }
  }
  return data;
}

/**
 * Pack charged PIC particles (`{ position: [x,y,z], velocity: [vx,vy,vz], charge, mass }`)
 * into the `32 B/particle` GPU storage layout (`[pos_x, pos_y, pos_z, q, ux, uy, uz, m]`).
 */
export function buildMaxwellPicParticlesBuffer(particles = [], { cSpeed = 1.0 } = {}) {
  const count = Array.isArray(particles) ? particles.length : 0;
  const data = new Float32Array(Math.max(1, count) * MAXWELL_PIC_PARTICLE_STRIDE_FLOATS);
  const invC2 = 1.0 / Math.max(1e-6, cSpeed * cSpeed);
  for (let i = 0; i < count; i += 1) {
    const p = particles[i];
    const vx = Number(p.velocity?.[0]) || 0;
    const vy = Number(p.velocity?.[1]) || 0;
    const vz = Number(p.velocity?.[2]) || 0;
    const v2 = vx * vx + vy * vy + vz * vz;
    const beta2 = Math.min(0.98, v2 * invC2);
    const gamma = 1.0 / Math.sqrt(Math.max(1e-4, 1.0 - beta2));
    const o = i * MAXWELL_PIC_PARTICLE_STRIDE_FLOATS;
    data[o + 0] = Number(p.position?.[0]) || 0;
    data[o + 1] = Number(p.position?.[1]) || 0;
    data[o + 2] = Number(p.position?.[2]) || 0;
    data[o + 3] = Number.isFinite(Number(p.charge)) ? Number(p.charge) : 1.0;
    data[o + 4] = vx * gamma;
    data[o + 5] = vy * gamma;
    data[o + 6] = vz * gamma;
    data[o + 7] = Math.max(1e-4, Number(p.mass) || 1.0);
  }
  return Object.freeze({ count, data });
}

// ---- WGSL 3D Yee-Taflove FDTD + Relativistic Boris-Pusher PIC Shaders ----

const MAXWELL_SHARED_WGSL = /* wgsl */ `
struct MaxwellParams {
  nx: u32,
  ny: u32,
  nz: u32,
  cell_count: u32,
  particle_count: u32,
  step_index: u32,
  periodic_flags: u32, // bit0=periodic_particles, bit1=enable_pic_backreaction
  pad0: u32,

  dt: f32,
  dx: f32,
  c_speed: f32,
  drive_phase: f32,

  drive_amp: f32,
  drive_omega: f32,
  pic_j_scale: f32,
  j_fixed_scale: f32,

  ext_b: vec4<f32>, // xyz = external uniform B0 field, w = external E_z or unused
  ext_e: vec4<f32>, // xyz = external uniform E0 field, w = particle_wall_reflect (1=reflect, 0=periodic)
};

struct PicParticle {
  pos_q: vec4<f32>, // xyz = grid cell coords [0..N], w = charge q
  vel_m: vec4<f32>, // xyz = proper velocity u = gamma*v, w = mass m
};

fn cell_idx(x: u32, y: u32, z: u32, p: MaxwellParams) -> u32 {
  return (z * p.ny + y) * p.nx + x;
}
`;

const MAXWELL_FDTD_WGSL = /* wgsl */ `
${MAXWELL_SHARED_WGSL}

@group(0) @binding(0) var<uniform> mp: MaxwellParams;
@group(0) @binding(1) var<storage, read_write> e_field: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> h_field: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> mat_grid: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> j_source: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read_write> j_atomic: array<atomic<i32>>;

// Stage 1: Clear fixed-point atomic PIC current buffer
@compute @workgroup_size(64)
fn clear_j_atomic(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  if (idx >= mp.cell_count * 3u) { return; }
  atomicStore(&j_atomic[idx], 0);
}

// Stage 2: Staggered 3D Yee Faraday Update: dH/dt = -(1/mu) * curl(E)
@compute @workgroup_size(64)
fn update_h_field(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  if (idx >= mp.cell_count) { return; }
  let nx = mp.nx;
  let ny = mp.ny;
  let nz = mp.nz;
  let x = idx % nx;
  let y = (idx / nx) % ny;
  let z = idx / (nx * ny);
  if (x + 1u >= nx || y + 1u >= ny || z + 1u >= nz) {
    h_field[idx] = h_field[idx] * 0.85;
    return;
  }

  let e_c = e_field[idx].xyz;
  let e_xp = e_field[cell_idx(x + 1u, y, z, mp)].xyz;
  let e_yp = e_field[cell_idx(x, y + 1u, z, mp)].xyz;
  let e_zp = e_field[cell_idx(x, y, z + 1u, mp)].xyz;

  let inv_dx = 1.0 / max(1e-5, mp.dx);
  let curl_e = vec3<f32>(
    (e_yp.z - e_c.z) - (e_zp.y - e_c.y),
    (e_zp.x - e_c.x) - (e_xp.z - e_c.z),
    (e_xp.y - e_c.y) - (e_yp.x - e_c.x)
  ) * inv_dx;

  let m = mat_grid[idx]; // x=inv_eps, y=inv_mu, z=sigma, w=sponge
  let damp = exp(-m.w);
  let h_old = h_field[idx].xyz;
  let h_new = (h_old - (mp.dt * mp.c_speed * m.y) * curl_e) * damp;
  let u_mag = 0.5 * dot(h_new, h_new) / max(1e-4, m.y);
  h_field[idx] = vec4<f32>(h_new, u_mag);
}

// Stage 3: Staggered 3D Yee Ampere-Maxwell Update with Unconditionally Stable Exponential Conductivity!
//   E^{n+1} = exp(-sigma*dt/eps)*E^n + beta * (c * curl(H) - J_coil - J_pic)
@compute @workgroup_size(64)
fn update_e_field(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  if (idx >= mp.cell_count) { return; }
  let nx = mp.nx;
  let ny = mp.ny;
  let nz = mp.nz;
  let x = idx % nx;
  let y = (idx / nx) % ny;
  let z = idx / (nx * ny);
  if (x == 0u || y == 0u || z == 0u || x + 1u >= nx || y + 1u >= ny || z + 1u >= nz) {
    e_field[idx] = vec4<f32>(e_field[idx].xyz * 0.80, 0.0);
    return;
  }

  let h_c = h_field[idx].xyz;
  let h_xm = h_field[cell_idx(x - 1u, y, z, mp)].xyz;
  let h_ym = h_field[cell_idx(x, y - 1u, z, mp)].xyz;
  let h_zm = h_field[cell_idx(x, y, z - 1u, mp)].xyz;

  let inv_dx = 1.0 / max(1e-5, mp.dx);
  let curl_h = vec3<f32>(
    (h_c.z - h_ym.z) - (h_c.y - h_zm.y),
    (h_c.x - h_zm.x) - (h_c.z - h_xm.z),
    (h_c.y - h_xm.y) - (h_c.x - h_ym.x)
  ) * inv_dx;

  let m = mat_grid[idx]; // x=inv_eps, y=inv_mu, z=sigma, w=sponge
  let inv_eps = m.x;
  let sigma = max(0.0, m.z);
  let sponge = m.w;

  // Driven RF/AC coil source current + atomic CIC PIC plasma current
  let j_src = j_source[idx];
  let drive_wave = sin(mp.drive_phase) * mp.drive_amp;
  var j_tot = j_src.xyz * drive_wave;
  if ((mp.periodic_flags & 2u) != 0u) {
    let inv_fix = mp.pic_j_scale / max(1.0, mp.j_fixed_scale);
    let jx = f32(atomicLoad(&j_atomic[idx * 3u + 0u])) * inv_fix;
    let jy = f32(atomicLoad(&j_atomic[idx * 3u + 1u])) * inv_fix;
    let jz = f32(atomicLoad(&j_atomic[idx * 3u + 2u])) * inv_fix;
    j_tot = j_tot + vec3<f32>(jx, jy, jz);
  }

  let e_old = e_field[idx].xyz;
  let loss_rate = (sigma * inv_eps) * mp.dt;
  let alpha = exp(-loss_rate);
  let beta = select(
    mp.dt * inv_eps,
    (1.0 - alpha) / max(1e-6, sigma),
    loss_rate > 1e-4
  );
  let rhs = mp.c_speed * curl_h - j_tot;
  let e_new = (alpha * e_old + beta * rhs) * exp(-sponge);
  let e_mid = 0.5 * (e_old + e_new);
  // Instantaneous eddy-current Joule heating density P_J = sigma * |E|^2
  let joule_w = sigma * dot(e_mid, e_mid);
  e_field[idx] = vec4<f32>(e_new, joule_w);
}
`;

// Stage 4: Relativistic 3D Boris-Pusher Lorentz Force + Trilinear CIC Gather + Fixed-Point Atomic J Deposition
const BORIS_PIC_WGSL = /* wgsl */ `
${MAXWELL_SHARED_WGSL}

@group(0) @binding(0) var<uniform> mp: MaxwellParams;
@group(0) @binding(1) var<storage, read> e_field: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> h_field: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> mat_grid: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> particles: array<PicParticle>;
@group(0) @binding(5) var<storage, read_write> j_atomic: array<atomic<i32>>;

fn sample_field_cic(pos: vec3<f32>, is_b: bool) -> vec3<f32> {
  let max_c = vec3<f32>(f32(mp.nx) - 2.001, f32(mp.ny) - 2.001, f32(mp.nz) - 2.001);
  let p = clamp(pos, vec3<f32>(1.001), max_c);
  let i0 = vec3<u32>(floor(p));
  let f = p - vec3<f32>(i0);
  var sum = vec3<f32>(0.0);
  for (var dz = 0u; dz < 2u; dz = dz + 1u) {
    let wz = select(1.0 - f.z, f.z, dz == 1u);
    for (var dy = 0u; dy < 2u; dy = dy + 1u) {
      let wy = select(1.0 - f.y, f.y, dy == 1u);
      for (var dx = 0u; dx < 2u; dx = dx + 1u) {
        let wx = select(1.0 - f.x, f.x, dx == 1u);
        let cid = cell_idx(i0.x + dx, i0.y + dy, i0.z + dz, mp);
        let w = wx * wy * wz;
        if (is_b) {
          let mu_r = 1.0 / max(1e-4, mat_grid[cid].y);
          sum = sum + (h_field[cid].xyz * mu_r) * w;
        } else {
          sum = sum + e_field[cid].xyz * w;
        }
      }
    }
  }
  return sum;
}

@compute @workgroup_size(64)
fn boris_push_and_deposit_j(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= mp.particle_count) { return; }

  var pt = particles[i];
  let q = pt.pos_q.w;
  let m = max(1e-4, pt.vel_m.w);
  let dt = mp.dt;
  let c = max(1e-4, mp.c_speed);
  let inv_c2 = 1.0 / (c * c);

  let E = sample_field_cic(pt.pos_q.xyz, false) + mp.ext_e.xyz;
  let B = sample_field_cic(pt.pos_q.xyz, true) + mp.ext_b.xyz;

  // Relativistic Boris algorithm (exact energy conservation in pure B, exact gyration & E x B drift!)
  let qm_half_dt = (q * 0.5 * dt) / m;
  let u_minus = pt.vel_m.xyz + qm_half_dt * E;
  let gamma_minus = sqrt(1.0 + dot(u_minus, u_minus) * inv_c2);
  let t_vec = (qm_half_dt / gamma_minus) * B;
  let t2 = dot(t_vec, t_vec);
  let s_vec = (2.0 / (1.0 + t2)) * t_vec;
  let u_prime = u_minus + cross(u_minus, t_vec);
  let u_plus = u_minus + cross(u_prime, s_vec);
  var u_next = u_plus + qm_half_dt * E;

  let gamma_next = sqrt(1.0 + dot(u_next, u_next) * inv_c2);
  let v_next = u_next / gamma_next;
  var pos_next = pt.pos_q.xyz + (v_next / max(1e-5, mp.dx)) * dt;

  // Domain boundaries (periodic wrap or specular reflection cleanly inside sponge border)
  let lo = vec3<f32>(1.5);
  let hi = vec3<f32>(f32(mp.nx) - 2.5, f32(mp.ny) - 2.5, f32(mp.nz) - 2.5);
  let span = max(vec3<f32>(1.0), hi - lo);
  if (mp.ext_e.w > 0.5) {
    // Reflecting walls
    for (var ax = 0u; ax < 3u; ax = ax + 1u) {
      if (pos_next[ax] < lo[ax]) { pos_next[ax] = lo[ax]; u_next[ax] = abs(u_next[ax]); }
      if (pos_next[ax] > hi[ax]) { pos_next[ax] = hi[ax]; u_next[ax] = -abs(u_next[ax]); }
    }
  } else {
    // Periodic wrap
    pos_next = lo + ((pos_next - lo) % span + span) % span;
  }

  pt.pos_q = vec4<f32>(pos_next, q);
  pt.vel_m = vec4<f32>(u_next, m);
  particles[i] = pt;

  // Deposit CIC current J = q * v into fixed-point atomic buffer for self-consistent Ampere coupling!
  if ((mp.periodic_flags & 2u) != 0u) {
    let i0 = vec3<u32>(floor(clamp(pos_next, lo, hi)));
    let f = clamp(pos_next - vec3<f32>(i0), vec3<f32>(0.0), vec3<f32>(1.0));
    let j_vec = q * v_next * mp.j_fixed_scale;
    for (var dz = 0u; dz < 2u; dz = dz + 1u) {
      let wz = select(1.0 - f.z, f.z, dz == 1u);
      for (var dy = 0u; dy < 2u; dy = dy + 1u) {
        let wy = select(1.0 - f.y, f.y, dy == 1u);
        for (var dx = 0u; dx < 2u; dx = dx + 1u) {
          let wx = select(1.0 - f.x, f.x, dx == 1u);
          let w = wx * wy * wz;
          let cid = cell_idx(i0.x + dx, i0.y + dy, i0.z + dz, mp) * 3u;
          atomicAdd(&j_atomic[cid + 0u], i32(round(j_vec.x * w)));
          atomicAdd(&j_atomic[cid + 1u], i32(round(j_vec.y * w)));
          atomicAdd(&j_atomic[cid + 2u], i32(round(j_vec.z * w)));
        }
      }
    }
  }
}
`;

// Stage 5: Parallel 64-Thread Electromagnetic Energy, Eddy-Current Joule Power & PIC Kinetic Reduction
const MAXWELL_TELEMETRY_WGSL = /* wgsl */ `
${MAXWELL_SHARED_WGSL}

@group(0) @binding(0) var<uniform> mp: MaxwellParams;
@group(0) @binding(1) var<storage, read> e_field: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> h_field: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> mat_grid: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> particles: array<PicParticle>;
@group(0) @binding(5) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg_ue: array<f32, 64>;
var<workgroup> wg_ub: array<f32, 64>;
var<workgroup> wg_pj: array<f32, 64>;
var<workgroup> wg_kp: array<f32, 64>;
var<workgroup> wg_emax: array<f32, 64>;
var<workgroup> wg_bmax: array<f32, 64>;

@compute @workgroup_size(64)
fn reduce_em_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  var ue = 0.0;
  var ub = 0.0;
  var pj = 0.0;
  var emax = 0.0;
  var bmax = 0.0;

  var idx = tid;
  loop {
    if (idx >= mp.cell_count) { break; }
    let e4 = e_field[idx];
    let h4 = h_field[idx];
    let m4 = mat_grid[idx];
    let e2 = dot(e4.xyz, e4.xyz);
    let h2 = dot(h4.xyz, h4.xyz);
    let eps_r = 1.0 / max(1e-4, m4.x);
    let mu_r = 1.0 / max(1e-4, m4.y);
    ue = ue + 0.5 * eps_r * e2;
    ub = ub + 0.5 * mu_r * h2;
    pj = pj + e4.w;
    emax = max(emax, sqrt(e2));
    bmax = max(bmax, sqrt(h2) * mu_r);
    idx = idx + 64u;
  }

  var kp = 0.0;
  let c2 = max(1e-6, mp.c_speed * mp.c_speed);
  var pi = tid;
  loop {
    if (pi >= mp.particle_count) { break; }
    let pt = particles[pi];
    let u2 = dot(pt.vel_m.xyz, pt.vel_m.xyz);
    let gamma = sqrt(1.0 + u2 / c2);
    kp = kp + pt.vel_m.w * (gamma - 1.0) * c2;
    pi = pi + 64u;
  }

  wg_ue[tid] = ue;
  wg_ub[tid] = ub;
  wg_pj[tid] = pj;
  wg_kp[tid] = kp;
  wg_emax[tid] = emax;
  wg_bmax[tid] = bmax;
  workgroupBarrier();

  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg_ue[tid] += wg_ue[tid + s];
      wg_ub[tid] += wg_ub[tid + s];
      wg_pj[tid] += wg_pj[tid + s];
      wg_kp[tid] += wg_kp[tid + s];
      wg_emax[tid] = max(wg_emax[tid], wg_emax[tid + s]);
      wg_bmax[tid] = max(wg_bmax[tid], wg_bmax[tid + s]);
    }
    workgroupBarrier();
    s = s >> 1u;
  }

  if (tid == 0u) {
    let dv = mp.dx * mp.dx * mp.dx;
    telemetry[0] = vec4<f32>(wg_ue[0] * dv, wg_ub[0] * dv, wg_pj[0] * dv, wg_kp[0]);
    telemetry[1] = vec4<f32>(wg_emax[0], wg_bmax[0], f32(mp.step_index), f32(mp.particle_count));
  }
}
`;

/**
 * Create a live GPU-resident 3D Maxwell-FDTD + Relativistic Boris-Pusher PIC session.
 */
export function createMaxwellFdtdBorisPicSessionWebGpu(device, {
  nx = 32,
  ny = 32,
  nz = 32,
  dx = 1.0,
  cSpeed = 1.0,
  dt = null,
  materialGridData = null,
  objects = [],
  spongeWidth = 4,
  sourceGridData = null,
  driveAmp = 0.0,
  driveOmega = 0.35,
  extB = [0, 0, 0],
  extE = [0, 0, 0],
  reflectParticles = true,
  enablePicBackreaction = true,
  picJScale = 0.02,
  particles = [],
  label = 'ulg-maxwell-fdtd-pic'
} = {}) {
  if (!device || typeof device.createBuffer !== 'function') {
    throw new TypeError('createMaxwellFdtdBorisPicSessionWebGpu requires a live WebGPU GPUDevice');
  }

  const cellCount = nx * ny * nz;
  const maxDt = (dx / (Math.max(1e-4, cSpeed) * Math.sqrt(3))) * 0.88;
  const dtDefault = Number.isFinite(Number(dt)) && Number(dt) > 0
    ? Math.min(Number(dt), maxDt)
    : maxDt * 0.85;

  const matBuilt = materialGridData
    ? { data: materialGridData, objects: [] }
    : buildMaxwellMaterialVoxelGrid({ nx, ny, nz, objects, spongeWidth });
  const srcData = sourceGridData || new Float32Array(cellCount * 4);
  const picBuilt = buildMaxwellPicParticlesBuffer(particles, { cSpeed });
  const particleCount = picBuilt.count;

  const state = {
    driveAmp: Number(driveAmp) || 0,
    driveOmega: Number(driveOmega) || 0.35,
    extB: [...extB],
    extE: [...extE],
    reflectParticles: Boolean(reflectParticles),
    enablePicBackreaction: Boolean(enablePicBackreaction),
    picJScale: Number(picJScale) || 0.02
  };

  const maxBindBytes = Math.max(16 * 1024 * 1024, Number(device.limits?.maxStorageBufferBindingSize) || 128 * 1024 * 1024);
  const safeSize = (bytes, minBytes) => Math.min(maxBindBytes, Math.max(minBytes, bytes));

  const paramsBuf = device.createBuffer({ label: `${label}-params`, size: 96, usage: GPU_BUF.UNIFORM | GPU_BUF.COPY_DST });
  const eFieldBuf = device.createBuffer({ label: `${label}-e`, size: safeSize(cellCount * 16, 16), usage: GPU_BUF.STORAGE | GPU_BUF.COPY_DST | GPU_BUF.COPY_SRC });
  const hFieldBuf = device.createBuffer({ label: `${label}-h`, size: safeSize(cellCount * 16, 16), usage: GPU_BUF.STORAGE | GPU_BUF.COPY_DST | GPU_BUF.COPY_SRC });
  const matGridBuf = device.createBuffer({ label: `${label}-mat`, size: safeSize(cellCount * 16, 16), usage: GPU_BUF.STORAGE | GPU_BUF.COPY_DST });
  const jSourceBuf = device.createBuffer({ label: `${label}-jsrc`, size: safeSize(cellCount * 16, 16), usage: GPU_BUF.STORAGE | GPU_BUF.COPY_DST });
  const jAtomicBuf = device.createBuffer({ label: `${label}-jatom`, size: safeSize(cellCount * 12, 16), usage: GPU_BUF.STORAGE });
  const particlesBuf = device.createBuffer({ label: `${label}-pic`, size: safeSize(picBuilt.data.byteLength, 32), usage: GPU_BUF.STORAGE | GPU_BUF.VERTEX | GPU_BUF.COPY_DST | GPU_BUF.COPY_SRC });
  const telBuf = device.createBuffer({ label: `${label}-tel`, size: 32, usage: GPU_BUF.STORAGE | GPU_BUF.COPY_SRC });
  const telReadBuf = device.createBuffer({ label: `${label}-tel-read`, size: 32, usage: GPU_BUF.MAP_READ | GPU_BUF.COPY_DST });
  let picReadBuf = null;
  let fieldReadBuf = null;

  device.queue.writeBuffer(eFieldBuf, 0, new Float32Array(cellCount * 4));
  device.queue.writeBuffer(hFieldBuf, 0, new Float32Array(cellCount * 4));
  device.queue.writeBuffer(matGridBuf, 0, matBuilt.data);
  device.queue.writeBuffer(jSourceBuf, 0, srcData);
  device.queue.writeBuffer(particlesBuf, 0, picBuilt.data);

  const fdtdBindings = [
    computeBufferBinding(0, 'uniform'),
    computeBufferBinding(1, 'storage'),
    computeBufferBinding(2, 'storage'),
    computeBufferBinding(3, 'read-only-storage'),
    computeBufferBinding(4, 'read-only-storage'),
    computeBufferBinding(5, 'storage')
  ];
  const clearJPipe = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-maxwell-clear-j.v1',
    label: `${label}-clear-j`,
    code: MAXWELL_FDTD_WGSL,
    entryPoint: 'clear_j_atomic',
    bindings: fdtdBindings
  });
  const updateHPipe = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-maxwell-update-h.v1',
    label: `${label}-update-h`,
    code: MAXWELL_FDTD_WGSL,
    entryPoint: 'update_h_field',
    bindings: fdtdBindings
  });
  const updateEPipe = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-maxwell-update-e.v1',
    label: `${label}-update-e`,
    code: MAXWELL_FDTD_WGSL,
    entryPoint: 'update_e_field',
    bindings: fdtdBindings
  });
  const borisPipe = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-maxwell-boris-pic.v1',
    label: `${label}-boris`,
    code: BORIS_PIC_WGSL,
    entryPoint: 'boris_push_and_deposit_j',
    bindings: [
      computeBufferBinding(0, 'uniform'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'read-only-storage'),
      computeBufferBinding(3, 'read-only-storage'),
      computeBufferBinding(4, 'storage'),
      computeBufferBinding(5, 'storage')
    ]
  });
  const telPipe = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-maxwell-tel.v1',
    label: `${label}-tel`,
    code: MAXWELL_TELEMETRY_WGSL,
    entryPoint: 'reduce_em_telemetry',
    bindings: [
      computeBufferBinding(0, 'uniform'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'read-only-storage'),
      computeBufferBinding(3, 'read-only-storage'),
      computeBufferBinding(4, 'read-only-storage'),
      computeBufferBinding(5, 'storage')
    ]
  });

  const bgFdtd = createCachedExplicitBindGroup(device, {
    layout: updateEPipe.bindGroupLayout,
    label: `${label}-bg-fdtd`,
    entries: [
      { binding: 0, resource: { buffer: paramsBuf } },
      { binding: 1, resource: { buffer: eFieldBuf } },
      { binding: 2, resource: { buffer: hFieldBuf } },
      { binding: 3, resource: { buffer: matGridBuf } },
      { binding: 4, resource: { buffer: jSourceBuf } },
      { binding: 5, resource: { buffer: jAtomicBuf } }
    ]
  });
  const bgBoris = createCachedExplicitBindGroup(device, {
    layout: borisPipe.bindGroupLayout,
    label: `${label}-bg-boris`,
    entries: [
      { binding: 0, resource: { buffer: paramsBuf } },
      { binding: 1, resource: { buffer: eFieldBuf } },
      { binding: 2, resource: { buffer: hFieldBuf } },
      { binding: 3, resource: { buffer: matGridBuf } },
      { binding: 4, resource: { buffer: particlesBuf } },
      { binding: 5, resource: { buffer: jAtomicBuf } }
    ]
  });
  const bgTel = createCachedExplicitBindGroup(device, {
    layout: telPipe.bindGroupLayout,
    label: `${label}-bg-tel`,
    entries: [
      { binding: 0, resource: { buffer: paramsBuf } },
      { binding: 1, resource: { buffer: eFieldBuf } },
      { binding: 2, resource: { buffer: hFieldBuf } },
      { binding: 3, resource: { buffer: matGridBuf } },
      { binding: 4, resource: { buffer: particlesBuf } },
      { binding: 5, resource: { buffer: telBuf } }
    ]
  });

  const wgCells = Math.max(1, Math.ceil(cellCount / 64));
  const wgJ = Math.max(1, Math.ceil((cellCount * 3) / 64));
  const wgPic = Math.max(1, Math.ceil(Math.max(1, particleCount) / 64));

  let stepIndex = 0;
  let simTime = 0;
  let disposed = false;
  let telInFlight = false;
  let lastTelemetry = Object.freeze({
    schema: ULG_MAXWELL_FDTD_BORIS_SCHEMA,
    stepIndex: 0,
    simTime: 0,
    nx,
    ny,
    nz,
    particleCount,
    electricEnergy: 0,
    magneticEnergy: 0,
    totalEmEnergy: 0,
    joulePowerW: 0,
    picKineticEnergy: 0,
    peakE: 0,
    peakB: 0,
    accuracyTier: ULG_ACCURACY_TIERS.TIER_2_REPRESENTATIVE_EFFECTIVE,
    scientificValidation: false
  });

  function writeParams(stepDt, drivePhase) {
    const ab = new ArrayBuffer(96);
    const flags = (state.reflectParticles ? 0 : 1) | (state.enablePicBackreaction ? 2 : 0);
    new Uint32Array(ab, 0, 8).set([nx, ny, nz, cellCount, particleCount, stepIndex, flags, 0]);
    new Float32Array(ab, 32, 16).set([
      stepDt, dx, cSpeed, drivePhase,
      state.driveAmp, state.driveOmega, state.picJScale, 16384.0,
      state.extB[0], state.extB[1], state.extB[2], 0.0,
      state.extE[0], state.extE[1], state.extE[2], state.reflectParticles ? 1.0 : 0.0
    ]);
    device.queue.writeBuffer(paramsBuf, 0, ab);
  }

  function setRuntimeParams(patch = {}) {
    if (Number.isFinite(Number(patch.driveAmp))) state.driveAmp = Number(patch.driveAmp);
    if (Number.isFinite(Number(patch.driveOmega))) state.driveOmega = Number(patch.driveOmega);
    if (Array.isArray(patch.extB)) state.extB = [...patch.extB];
    if (Array.isArray(patch.extE)) state.extE = [...patch.extE];
    if (patch.reflectParticles !== undefined) state.reflectParticles = Boolean(patch.reflectParticles);
    if (patch.enablePicBackreaction !== undefined) state.enablePicBackreaction = Boolean(patch.enablePicBackreaction);
    if (Number.isFinite(Number(patch.picJScale))) state.picJScale = Number(patch.picJScale);
  }

  function updateMaterialGrid(nextData) {
    if (!disposed && nextData && nextData.byteLength === cellCount * 16) {
      device.queue.writeBuffer(matGridBuf, 0, nextData);
    }
  }

  function updateSourceGrid(nextData) {
    if (!disposed && nextData && nextData.byteLength === cellCount * 16) {
      device.queue.writeBuffer(jSourceBuf, 0, nextData);
    }
  }

  async function step({
    substeps = 2,
    dtStep = dtDefault,
    readTelemetry = false
  } = {}) {
    if (disposed) return lastTelemetry;
    const nSub = Math.max(1, Math.min(32, Math.trunc(substeps)));
    const safeDt = Math.max(1e-4, Math.min(maxDt, Number(dtStep) || dtDefault));
    const drivePhase = simTime * state.driveOmega;
    writeParams(safeDt, drivePhase);

    const enc = device.createCommandEncoder({ label: `${label}-step-${stepIndex}` });
    const pass = enc.beginComputePass({ label: `${label}-pass` });

    for (let s = 0; s < nSub; s += 1) {
      // 1. Update H (Faraday curl E)
      pass.setBindGroup(0, bgFdtd);
      pass.setPipeline(updateHPipe.pipeline);
      pass.dispatchWorkgroups(wgCells);

      // 2. Relativistic Boris push + atomic CIC current J deposition (0 work if particleCount == 0!)
      if (particleCount > 0) {
        pass.setBindGroup(0, bgFdtd);
        pass.setPipeline(clearJPipe.pipeline);
        pass.dispatchWorkgroups(wgJ);

        pass.setBindGroup(0, bgBoris);
        pass.setPipeline(borisPipe.pipeline);
        pass.dispatchWorkgroups(wgPic);
      }

      // 3. Update E (Ampere-Maxwell curl H - J + unconditionally stable exponential conductivity!)
      pass.setBindGroup(0, bgFdtd);
      pass.setPipeline(updateEPipe.pipeline);
      pass.dispatchWorkgroups(wgCells);

      stepIndex += 1;
      simTime += safeDt;
    }

    pass.setBindGroup(0, bgTel);
    pass.setPipeline(telPipe.pipeline);
    pass.dispatchWorkgroups(1);
    pass.end();

    const doTel = readTelemetry && !telInFlight && telReadBuf.mapState === 'unmapped';
    if (doTel) {
      telInFlight = true;
      enc.copyBufferToBuffer(telBuf, 0, telReadBuf, 0, 32);
    }
    device.queue.submit([enc.finish()]);

    if (doTel) {
      try {
        await telReadBuf.mapAsync(GPU_BUF.MAP_READ);
        if (!disposed) {
          const f = new Float32Array(telReadBuf.getMappedRange(0, 32));
          lastTelemetry = Object.freeze({
            schema: ULG_MAXWELL_FDTD_BORIS_SCHEMA,
            stepIndex,
            simTime,
            nx,
            ny,
            nz,
            particleCount,
            electricEnergy: f[0],
            magneticEnergy: f[1],
            totalEmEnergy: f[0] + f[1],
            joulePowerW: f[2],
            picKineticEnergy: f[3],
            peakE: f[4],
            peakB: f[5],
            accuracyTier: ULG_ACCURACY_TIERS.TIER_2_REPRESENTATIVE_EFFECTIVE,
            scientificValidation: false
          });
        }
        try { telReadBuf.unmap(); } catch {}
      } catch (err) {
        if (!disposed && err?.name !== 'AbortError') throw err;
      } finally {
        telInFlight = false;
      }
    }
    return lastTelemetry;
  }

  async function readParticlesSnapshot() {
    if (disposed || particleCount === 0) return new Float32Array(0);
    if (!picReadBuf) {
      picReadBuf = device.createBuffer({
        label: `${label}-pic-read`,
        size: safeSize(picBuilt.data.byteLength, 32),
        usage: GPU_BUF.MAP_READ | GPU_BUF.COPY_DST
      });
    }
    const enc = device.createCommandEncoder({ label: `${label}-pic-snap` });
    enc.copyBufferToBuffer(particlesBuf, 0, picReadBuf, 0, picBuilt.data.byteLength);
    device.queue.submit([enc.finish()]);
    await picReadBuf.mapAsync(GPU_BUF.MAP_READ);
    const out = new Float32Array(picReadBuf.getMappedRange().slice(0));
    try { picReadBuf.unmap(); } catch {}
    return out;
  }

  async function readFieldSliceSnapshot({ axis = 'y', sliceIdx = Math.floor(ny / 2) } = {}) {
    if (disposed) return { eField: new Float32Array(0), hField: new Float32Array(0) };
    const totalBytes = cellCount * 16;
    if (!fieldReadBuf) {
      fieldReadBuf = device.createBuffer({
        label: `${label}-field-read`,
        size: safeSize(totalBytes * 2, 32),
        usage: GPU_BUF.MAP_READ | GPU_BUF.COPY_DST
      });
    }
    const enc = device.createCommandEncoder({ label: `${label}-field-snap` });
    enc.copyBufferToBuffer(eFieldBuf, 0, fieldReadBuf, 0, totalBytes);
    enc.copyBufferToBuffer(hFieldBuf, 0, fieldReadBuf, totalBytes, totalBytes);
    device.queue.submit([enc.finish()]);
    await fieldReadBuf.mapAsync(GPU_BUF.MAP_READ);
    const all = new Float32Array(fieldReadBuf.getMappedRange().slice(0));
    try { fieldReadBuf.unmap(); } catch {}
    const eAll = all.subarray(0, cellCount * 4);
    const hAll = all.subarray(cellCount * 4, cellCount * 8);
    if (axis === 'full') return { eField: eAll, hField: hAll };
    const s = Math.max(0, Math.min((axis === 'z' ? nz : ny) - 1, Math.trunc(sliceIdx)));
    const w = nx;
    const h = axis === 'z' ? ny : nz;
    const eSlice = new Float32Array(w * h * 4);
    const hSlice = new Float32Array(w * h * 4);
    for (let j = 0; j < h; j += 1) {
      for (let i = 0; i < w; i += 1) {
        const src = (axis === 'z' ? (s * ny + j) * nx + i : (j * ny + s) * nx + i) * 4;
        const dst = (j * w + i) * 4;
        eSlice[dst + 0] = eAll[src + 0]; eSlice[dst + 1] = eAll[src + 1];
        eSlice[dst + 2] = eAll[src + 2]; eSlice[dst + 3] = eAll[src + 3];
        hSlice[dst + 0] = hAll[src + 0]; hSlice[dst + 1] = hAll[src + 1];
        hSlice[dst + 2] = hAll[src + 2]; hSlice[dst + 3] = hAll[src + 3];
      }
    }
    return { width: w, height: h, eField: eSlice, hField: hSlice };
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const b of [
      paramsBuf, eFieldBuf, hFieldBuf, matGridBuf, jSourceBuf, jAtomicBuf,
      particlesBuf, telBuf, telReadBuf, picReadBuf, fieldReadBuf
    ]) {
      try { b?.destroy(); } catch {}
    }
  }

  return Object.freeze({
    schema: ULG_MAXWELL_FDTD_BORIS_SCHEMA,
    lawAdapter: MAXWELL_FDTD_BORIS_LAW_ADAPTER,
    nx,
    ny,
    nz,
    cellCount,
    particleCount,
    dtDefault,
    maxDt,
    get stepIndex() { return stepIndex; },
    get simTime() { return simTime; },
    getResidentEFieldBuffer: () => eFieldBuf,
    getResidentHFieldBuffer: () => hFieldBuf,
    getResidentMaterialGridBuffer: () => matGridBuf,
    getResidentParticlesBuffer: () => particlesBuf,
    getTelemetry: () => lastTelemetry,
    setRuntimeParams,
    updateMaterialGrid,
    updateSourceGrid,
    readParticlesSnapshot,
    readFieldSliceSnapshot,
    step,
    dispose
  });
}

export function registerMaxwellFdtdBorisPicModule(registry) {
  if (!registry || typeof registry.registerModule !== 'function') return null;
  if (registry.hasModule?.('maxwell-fdtd-boris-pic@1')) {
    return registry.resolveModule('maxwell-fdtd-boris-pic@1')?.descriptor || null;
  }
  return registry.registerModule({
    method: { model: 'maxwell-fdtd-boris-pic', version: 1 },
    kernel: {
      sourceModule: 'src/runtime/electromagnetism/maxwellFdtdBorisPicGpu.js',
      entryPoint: 'update_e_field',
      workgroupSize: 64
    },
    parameterSchema: {
      nx: { type: 'number', min: 8, max: 128, required: false },
      ny: { type: 'number', min: 8, max: 128, required: false },
      nz: { type: 'number', min: 8, max: 128, required: false },
      substeps: { type: 'number', min: 1, max: 32, required: false }
    },
    stateLayout: {
      tensorId: 'maxwell-fdtd-e-field',
      dtype: 'f32',
      layout: 'interleaved',
      strideElements: 4,
      strideBytes: 16,
      fields: ['ex', 'ey', 'ez', 'joulePowerDensity']
    },
    scaleRangeM: [1e-9, 1e3],
    async stepCapsule(capsule, { createSimulationArtifact, device }) {
      const p = capsule.input?.parameters || {};
      const nx = Math.max(8, Math.min(64, Math.trunc(p.nx || 16)));
      const ny = Math.max(8, Math.min(64, Math.trunc(p.ny || 16)));
      const nz = Math.max(8, Math.min(64, Math.trunc(p.nz || 16)));
      if (device && typeof device.createBuffer === 'function') {
        const sess = createMaxwellFdtdBorisPicSessionWebGpu(device, {
          nx, ny, nz,
          sampleMaterialKey: p.sampleMaterialKey || 'Cu'
        });
        try {
          const tel = await sess.step({ substeps: Math.max(1, Math.trunc(p.substeps || 4)), readTelemetry: true });
          return createSimulationArtifact({
            method: { model: 'maxwell-fdtd-boris-pic', version: 1 },
            summary: tel
          });
        } finally {
          sess.dispose();
        }
      }
      return createSimulationArtifact({
        method: { model: 'maxwell-fdtd-boris-pic', version: 1 },
        summary: { schema: ULG_MAXWELL_FDTD_BORIS_SCHEMA, nx, ny, nz, gpuReady: false }
      });
    }
  });
}

export async function registerMaxwellFdtdBorisPicClosure(closureRegistry, { materialKeys = ['Cu', 'Fe', 'SiO2'] } = {}) {
  if (!closureRegistry || typeof closureRegistry.store !== 'function') return null;
  const validity = { frequencyHz: [1, 1e16], temperatureK: [4, 6000] };
  const base = createMaterialClosureArtifact({
    closureFamily: 'optical',
    closureId: 'maxwell-fdtd-boris-pic-closure',
    material: materialKeys.join(','),
    producer: { service: 'ulg-runtime', toolchain: 'gate1-2-maxwell-fdtd-boris-pic', commit: null },
    validityDomain: validity,
    units: { conductivity: 'S/m', permittivity: 'eps0', permeability: 'mu0', fieldE: 'V/m', fieldB: 'T' },
    properties: {
      schema: ULG_MAXWELL_FDTD_BORIS_SCHEMA,
      materialKeys,
      algorithm: '3d-yee-exponential-conductivity+relativistic-boris-pic'
    },
    derivatives: false,
    provenance: {
      source: 'canonical-material-electromagnetics',
      notes: ['Couples Gate 1-2 (eps_r, mu_r, sigma, T_C) to 3D Yee-Taflove FDTD & relativistic Boris Lorentz PIC.']
    }
  });
  const inputHash = hashPayload({ closureId: base.closureId, materialKeys });
  const methodHash = hashPayload({ schema: ULG_MAXWELL_FDTD_BORIS_SCHEMA });
  const artifact = {
    ...base,
    inputHash,
    methodHash,
    execution: { mode: 'webgpu-3d-fdtd-boris-pic', backend: 'webgpu' },
    validity,
    provenance: { ...base.provenance, inputHash, methodHash }
  };
  return closureRegistry.store(artifact);
}
