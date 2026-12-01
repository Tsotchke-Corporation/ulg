// Canonical 3D Cylindrical-Toroidal GPU Biot-Savart Magnetic Field Grid ABI & Trilinear Sampler WGSL
// (`src/runtime/nuclear/biotSavartGridWgsl.js`).
//
// Shared zero-dependency contract consumed by:
//   - `infrastructureMachineMaterialsGpu.js` (integrates live 3D Biot-Savart B(R, Z, phi) from simulated SC coils)
//   - `tokamakFusionGpu.js`, `stellaratorFusionGpu.js`, `particleAcceleratorGpu.js` (3D Boris-Pusher PIC!)
//
// Cylindrical-toroidal layout `(nPhi=64, nR=12, nZ=12) = 9,216 voxels` packs 100% of grid resolution
// inside the toroidal vacuum chamber / beam pipe with exact periodic azimuthal wrap at 0 / 2pi!
// Matches `SC_FIELD_NPHI/NR/NZ` in `src/runtime/em/superconductingMagneticsGpu.js` (scale == 1.0 raw Biot-Savart!).

export const BIOT_SAVART_GRID_DIM = Object.freeze([64, 12, 12]); // [nPhi, nR, nZ]
export const BIOT_SAVART_GRID_VOXELS = BIOT_SAVART_GRID_DIM[0] * BIOT_SAVART_GRID_DIM[1] * BIOT_SAVART_GRID_DIM[2];
export const BIOT_SAVART_GRID_BYTES = BIOT_SAVART_GRID_VOXELS * 16;

/**
 * Reusable trilinear 3D Cylindrical-Toroidal GPU Biot-Savart magnetic field sampler WGSL snippet.
 * Requires `@group(0) @binding(2) var<storage, read> biot_grid: array<vec4<f32>>;` (dim = 64 x 12 x 12).
 *
 * `rz_bounds = vec4(r_min, r_max, z_min, z_max)`
 * Returns `vec4(Bx, By, Bz, |B|)` in Tesla directly from live simulated superconducting coil currents.
 */
export const SAMPLE_BIOT_SAVART_GRID_WGSL = /* wgsl */ `
fn sample_biot_savart_toroidal(pos: vec3<f32>, rz_bounds: vec4<f32>) -> vec4<f32> {
  let R = length(pos.xz);
  let Z = pos.y;
  var phi = atan2(pos.z, pos.x);
  if (phi < 0.0) { phi = phi + 6.28318530718; }

  let n_phi = 64u;
  let n_r = 12u;
  let n_z = 12u;

  let u_phi = (phi / 6.28318530718) * f32(n_phi);
  let ip0 = u32(floor(u_phi)) % n_phi;
  let ip1 = (ip0 + 1u) % n_phi;
  let tp = u_phi - floor(u_phi);

  let u_r = clamp((R - rz_bounds.x) / max(1e-4, rz_bounds.y - rz_bounds.x), 0.0, 0.9999) * f32(n_r - 1u);
  let ir0 = u32(floor(u_r));
  let ir1 = min(ir0 + 1u, n_r - 1u);
  let tr = u_r - floor(u_r);

  let u_z = clamp((Z - rz_bounds.z) / max(1e-4, rz_bounds.w - rz_bounds.z), 0.0, 0.9999) * f32(n_z - 1u);
  let iz0 = u32(floor(u_z));
  let iz1 = min(iz0 + 1u, n_z - 1u);
  let tz = u_z - floor(u_z);

  let c000 = biot_grid[(iz0 * n_r + ir0) * n_phi + ip0];
  let c100 = biot_grid[(iz0 * n_r + ir0) * n_phi + ip1];
  let c010 = biot_grid[(iz0 * n_r + ir1) * n_phi + ip0];
  let c110 = biot_grid[(iz0 * n_r + ir1) * n_phi + ip1];
  let c001 = biot_grid[(iz1 * n_r + ir0) * n_phi + ip0];
  let c101 = biot_grid[(iz1 * n_r + ir0) * n_phi + ip1];
  let c011 = biot_grid[(iz1 * n_r + ir1) * n_phi + ip0];
  let c111 = biot_grid[(iz1 * n_r + ir1) * n_phi + ip1];

  let c00 = mix(c000, c100, tp);
  let c10 = mix(c010, c110, tp);
  let c01 = mix(c001, c101, tp);
  let c11 = mix(c011, c111, tp);
  let c0 = mix(c00, c10, tr);
  let c1 = mix(c01, c11, tr);
  return mix(c0, c1, tz);
}
`;
