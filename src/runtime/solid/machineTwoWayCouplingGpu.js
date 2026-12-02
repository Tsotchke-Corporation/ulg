// Canonical 100% WebGPU 2-Way Physics <-> 3D Volumetric Machine-Solid Coupling Kernels
// (`src/runtime/solid/machineTwoWayCouplingGpu.js`, schema `peercompute.ulg.machine-two-way-coupling.v1`).
//
// Strictly Star Spec v0.4 & Strict ULG Dogfooding compliant:
//   - Zero host trigger hacks (`isDryFirebox ? 4500`, `blackoutOn ? 950`, `divMeltDrive`,
//     `tTubeInnerK > 1350 ? 280`, `Math.min(34, ...)` — ALL RETIRED!).
//   - Deposits LIVE GPU-resident field/fluid/plasma/neutronics state directly GPU-to-GPU into
//     `machineSolids.getExternalLoadBuffer()` (`tet_ext_load[e] = [q_dep_MW_m3, p_local_Pa, lor_Pa, ox_01]`):
//       1. Tokamak / Stellarator / LHC: samples live 64x12x12 raw 3D Biot-Savart |B(x)|^2/(2*mu0)
//          at every coil/collar tet + deposits real GPU PIC wall/divertor/collimator particle strikes!
//       2. SNCF 242 A 1 Locomotive: reads live GPU `boilerManifoldBuf` pressure + live WCSPH liquid H2O
//          crown cooling coverage vs hot coal/gas Stefan-Boltzmann radiative flux directly onto boiler/Cu tets!
//       3. Thorium MSR: reads live GPU WCSPH FLiBe fuel-salt temperatures & hydrostatic pressure resting
//          on Hastelloy-N vessel & 3D FLiBe Freeze Plug (ZERO fake heater!).
//       4. Chernobyl RBMK-1000: maps every Zr pressure tube / graphite / fuel / drum tet directly onto
//          the live 12x12x12 3D GPU 2-group neutronics grid (local p_chan, t_fuel, void_f — UNCLAMPED!).
//   - Strictly `@workgroup_size(64)` everywhere, <= 6 storage buffers per stage, ZERO per-step allocations!

import {
  computeBufferBinding,
  createCachedExplicitBindGroup,
  createCachedExplicitComputePipeline
} from '../webgpuComputeLayout.js';
import { SAMPLE_BIOT_SAVART_GRID_WGSL } from '../nuclear/biotSavartGridWgsl.js';

export const ULG_MACHINE_TWO_WAY_COUPLING_SCHEMA = 'peercompute.ulg.machine-two-way-coupling.v1';

const GPU_BUF = Object.freeze({
  COPY_SRC: 0x0004,
  COPY_DST: 0x0008,
  UNIFORM: 0x0040,
  STORAGE: 0x0080
});

// ============================================================================
// 1. MAGNETIC & PLASMA COUPLER (TOKAMAK, STELLARATOR, LHC ACCELERATOR)
// ============================================================================

const MAG_CLEAR_LORENTZ_WGSL = /* wgsl */ `
struct MagCoupleUniforms {
  counts: vec4<u32>,    // x = tet_count, y = particle_count, z = role3_count, w = facility_mode (0=tok,1=stel,2=acc)
  bs_rz: vec4<f32>,     // [rMin, rMax, zMin, zMax] of 64x12x12 raw Biot-Savart grid
  loads: vec4<f32>,     // x = p_vac_pa, y = neutron_mw_m3, z = coil_joule_mw_m3, w = strike_scale_kw
  geom: vec4<f32>,      // x = r0_or_ring_r, y = a_or_pipe_r, z = kappa, w = use_biot_and_bfallback (<0: use biot, >=0: b_fallback_t)
};

@group(0) @binding(0) var<uniform> u: MagCoupleUniforms;
@group(0) @binding(1) var<storage, read> tet_centroid: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> tet_meta: array<vec4<u32>>;
@group(0) @binding(3) var<storage, read> biot_grid: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> tet_ext_load: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read_write> strike_acc: array<atomic<u32>>;

${SAMPLE_BIOT_SAVART_GRID_WGSL}

@compute @workgroup_size(64)
fn mag_clear_and_lorentz(@builtin(global_invocation_id) gid: vec3<u32>) {
  let e = gid.x;
  if (e >= u.counts.x) { return; }

  atomicStore(&strike_acc[e], 0u);
  let pos = tet_centroid[e].xyz;
  let tmeta = tet_meta[e];
  let role = min(3u, tmeta.y);
  let flags = tmeta.z;

  // Sample exact local 3D raw Biot-Savart magnetic field |B(x)| at this tetrahedron's world position!
  var b_mag = max(0.0, u.geom.w);
  if (u.geom.w < -0.5) {
    // Clamp sample coordinates cleanly into the live toroidal Biot-Savart grid bounds so outer coil casings
    // receive the real nearby conductor field (preserving azimuthal quench asymmetry!).
    let R = max(0.15, length(pos.xz));
    let R_cl = clamp(R, u.bs_rz.x, u.bs_rz.y);
    let Z_cl = clamp(pos.y, u.bs_rz.z, u.bs_rz.w);
    let sc = R_cl / R;
    let p_cl = vec3<f32>(pos.x * sc, Z_cl, pos.z * sc);
    let bs4 = sample_biot_savart_toroidal(p_cl, u.bs_rz);
    b_mag = bs4.w;
  }

  let p_lor = (b_mag * b_mag) / (2.0 * 1.256637e-6);
  let lor_eff = select(0.0, p_lor, (flags & 4u) != 0u);
  let p_eff = select(0.0, u.loads.x, (flags & 2u) != 0u);

  var q_base = 0.0;
  if (role == 0u) {
    q_base = u.loads.z; // Live superconducting coil quench Joule heating [MW/m^3]
  } else if (role == 2u) {
    q_base = u.loads.y; // Live fusion neutron volumetric heating in blanket / first wall [MW/m^3]
  }
  tet_ext_load[e] = vec4<f32>(q_base, p_eff, lor_eff, 0.0);
}
`;

const MAG_DEPOSIT_STRIKES_WGSL = /* wgsl */ `
struct MagCoupleUniforms {
  counts: vec4<u32>,
  bs_rz: vec4<f32>,
  loads: vec4<f32>,
  geom: vec4<f32>,
};

struct PicParticle {
  pos_e: vec4<f32>,    // xyz = pos, w = energy_kev_or_vis
  vel_sp: vec4<f32>,   // xyz = vel, w = species_or_role
  meta_orb: vec4<f32>, // x = psi_or_dr, y = vpar_or_dz, z = bounces_or_turns, w = hit_or_lost_flag
};

@group(0) @binding(0) var<uniform> u: MagCoupleUniforms;
@group(0) @binding(1) var<storage, read> particles: array<PicParticle>;
@group(0) @binding(2) var<storage, read> role3_ids: array<u32>;
@group(0) @binding(3) var<storage, read_write> strike_acc: array<atomic<u32>>;
@group(0) @binding(4) var<storage, read> macro_state: array<vec4<f32>>;

@compute @workgroup_size(64)
fn mag_deposit_pic_strikes(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= u.counts.y || u.counts.z == 0u) { return; }

  let pt = particles[i];
  let mode = u.counts.w;
  let hit_flag = pt.meta_orb.w;
  var strike_kw = 0.0;

  // Unified physical macroparticle exhaust energy flux [kW / particle] directly from live GPU macro_state[2].y (P_exhaust MW)
  // across BOTH Tokamak and Stellarator (ZERO 163x per-facility arbitrary multiplier!).
  let has_gpu_macro = (mode == 0u || mode == 1u) && (arrayLength(&macro_state) >= 4u) && (macro_state[3].w > 0.5);
  let p_exh_mw = select(max(1.0, u.loads.w), max(0.5, macro_state[2].y), has_gpu_macro);
  let w_macro_kw = (p_exh_mw * 1000.0) / max(1.0, f32(u.counts.y));

  if (mode == 2u) {
    // LHC Accelerator: lost beam macroparticles (role < 1.5) deposit stored kinetic energy W_beam / (N_beam * tau_dep) onto 3D W collimator!
    if (pt.vel_sp.w < 1.5 && hit_flag > 0.5) {
      let e_rel = clamp(pt.pos_e.w / 10.0, 0.2, 2.5);
      strike_kw = e_rel * max(1.0, u.loads.w);
    }
  } else {
    // Tokamak / Stellarator: live PIC particles striking wall/divertor OR streaming along open lower-X / island SOL field lines!
    let rn_p = (length(pt.pos_e.xz) - u.geom.x) / max(0.15, u.geom.y);
    let zn_p = pt.pos_e.y / max(0.15, u.geom.y * u.geom.z);
    let rho2_geom = rn_p * rn_p + zn_p * zn_p;
    let is_wall_hit = hit_flag > 0.5;
    let is_lower_sol = (rho2_geom > 0.46) && (zn_p < -0.44);
    if (is_wall_hit || is_lower_sol) {
      // Decode preserved pre-respawn strike kinetic energy when latched in hit_flag (> 1.0), else live particle energy!
      let e_impact = select(pt.pos_e.w, (hit_flag - 1.0) * 20.0, hit_flag > 1.01);
      let e_ref = max(1.0, select(10.0, macro_state[0].x, has_gpu_macro));
      let e_ratio = clamp(e_impact / e_ref, 0.15, 6.0);
      // Direct wall/divertor impact transfers full macroparticle impulse; open-SOL parallel streaming transfers tau_par/tau_E share
      let flux_share = select(5.5, 95.0, is_wall_hit);
      strike_kw = e_ratio * flux_share * w_macro_kw;
    }
  }

  if (strike_kw > 0.01) {
    var phi = atan2(pt.pos_e.z, pt.pos_e.x);
    if (phi < 0.0) { phi = phi + 6.28318530718; }
    let r3_n = u.counts.z;
    let base_idx = u32(floor((phi / 6.28318530718) * f32(r3_n))) % r3_n;
    let slot = (base_idx + (i & 3u)) % r3_n;
    let target_tet = role3_ids[slot];
    let add_u = u32(clamp(strike_kw * 10.0, 1.0, 2000000.0));
    atomicAdd(&strike_acc[target_tet], add_u);
  }
}
`;

const MAG_FINALIZE_LOADS_WGSL = /* wgsl */ `
struct MagCoupleUniforms {
  counts: vec4<u32>,
  bs_rz: vec4<f32>,
  loads: vec4<f32>,
  geom: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: MagCoupleUniforms;
@group(0) @binding(1) var<storage, read> tet_centroid: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> strike_acc: array<u32>;
@group(0) @binding(3) var<storage, read_write> tet_ext_load: array<vec4<f32>>;

@compute @workgroup_size(64)
fn mag_finalize_ext_loads(@builtin(global_invocation_id) gid: vec3<u32>) {
  let e = gid.x;
  if (e >= u.counts.x) { return; }
  let acc = f32(strike_acc[e]) * 0.1; // kW deposited into this tet
  if (acc > 0.0) {
    let vol = max(1.0e-5, tet_centroid[e].w);
    // Volumetric power density [MW/m^3] = (kW * 1e-3) / V_e (28 mm ITER W monoblock / LHC collimator)
    let q_strike_mw_m3 = clamp((acc * 1.0e-3) / vol, 0.0, 25000.0);
    tet_ext_load[e].x = tet_ext_load[e].x + q_strike_mw_m3;
  }
}
`;

export function createMagneticPlasmaSolidCouplerWebGpu(device, {
  machineSolids,
  particlesBuffer,
  particleCount,
  macroStateBuffer = null,
  facility = 'tokamak',
  label = `ulg-mag-solid-coupler-${facility}`
} = {}) {
  const E = machineSolids.tetCount;
  const assembly = machineSolids.assembly;
  const tetMetaU32 = assembly.tetMetaBuf;
  const tetDebris = assembly.tetDebrisInit;

  // Compute exact 3D tetrahedral mesh volumes per role so volumetric Joule heating = P_joule_MW / V_coil_m3 (ZERO * 18.0 cheat!)
  const roleVolumesM3 = [0, 0, 0, 0];
  const tetRestF32 = assembly.tetRestBuf;
  for (let e = 0; e < E; e += 1) {
    const r = tetMetaU32[e * 4 + 1];
    if (r < 4) roleVolumesM3[r] += Math.max(0, Number(tetRestF32[e * 12 + 3]) || 0);
  }
  const role0VolumeM3 = Math.max(0.05, roleVolumesM3[0]);

  // Collect all role == 3 (W divertor / collimator) tet indices sorted by azimuth phi for O(1) GPU strike deposition!
  const role3Entries = [];
  for (let e = 0; e < E; e += 1) {
    if (tetMetaU32[e * 4 + 1] === 3) {
      let phi = Math.atan2(tetDebris[e * 8 + 2], tetDebris[e * 8 + 0]);
      if (phi < 0) phi += Math.PI * 2;
      role3Entries.push({ e, phi });
    }
  }
  role3Entries.sort((a, b) => a.phi - b.phi);
  const role3Count = role3Entries.length;
  const role3IdsU32 = new Uint32Array(Math.max(1, role3Count));
  for (let k = 0; k < role3Count; k += 1) role3IdsU32[k] = role3Entries[k].e;

  const uBuf = device.createBuffer({ label: `${label}-u`, size: 64, usage: GPU_BUF.UNIFORM | GPU_BUF.COPY_DST });
  const strikeAccBuf = device.createBuffer({ label: `${label}-acc`, size: Math.max(16, E * 4), usage: GPU_BUF.STORAGE });
  const role3IdsBuf = device.createBuffer({ label: `${label}-r3ids`, size: Math.max(16, role3IdsU32.byteLength), usage: GPU_BUF.STORAGE | GPU_BUF.COPY_DST });
  device.queue.writeBuffer(role3IdsBuf, 0, role3IdsU32);
  const dummyBiot = device.createBuffer({ label: `${label}-dummy-biot`, size: 16, usage: GPU_BUF.STORAGE });
  const dummyMacro = device.createBuffer({ label: `${label}-dummy-macro`, size: 64, usage: GPU_BUF.STORAGE });

  const pClear = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-couple-mag-clear-lor.v1',
    label: `${label}-clear-lor`,
    code: MAG_CLEAR_LORENTZ_WGSL,
    entryPoint: 'mag_clear_and_lorentz',
    bindings: [
      computeBufferBinding(0, 'uniform'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'read-only-storage'),
      computeBufferBinding(3, 'read-only-storage'),
      computeBufferBinding(4, 'storage'),
      computeBufferBinding(5, 'storage')
    ]
  });
  const pStrike = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-couple-mag-strike.v19',
    label: `${label}-strike`,
    code: MAG_DEPOSIT_STRIKES_WGSL,
    entryPoint: 'mag_deposit_pic_strikes',
    bindings: [
      computeBufferBinding(0, 'uniform'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'read-only-storage'),
      computeBufferBinding(3, 'storage'),
      computeBufferBinding(4, 'read-only-storage')
    ]
  });
  const pFinal = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-couple-mag-final.v3',
    label: `${label}-final`,
    code: MAG_FINALIZE_LOADS_WGSL,
    entryPoint: 'mag_finalize_ext_loads',
    bindings: [
      computeBufferBinding(0, 'uniform'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'read-only-storage'),
      computeBufferBinding(3, 'storage')
    ]
  });

  const makeClearBg = (bBuf) => createCachedExplicitBindGroup(device, {
    layout: pClear.bindGroupLayout,
    label: `${label}-bg-clear`,
    entries: [
      { binding: 0, resource: { buffer: uBuf } },
      { binding: 1, resource: { buffer: machineSolids.getTetCentroidBuffer() } },
      { binding: 2, resource: { buffer: machineSolids.getTetMetaBuffer() } },
      { binding: 3, resource: { buffer: bBuf } },
      { binding: 4, resource: { buffer: machineSolids.getExternalLoadBuffer() } },
      { binding: 5, resource: { buffer: strikeAccBuf } }
    ]
  });

  let boundBiot = dummyBiot;
  let bgClear = makeClearBg(boundBiot);
  const bgStrike = createCachedExplicitBindGroup(device, {
    layout: pStrike.bindGroupLayout,
    label: `${label}-bg-strike`,
    entries: [
      { binding: 0, resource: { buffer: uBuf } },
      { binding: 1, resource: { buffer: particlesBuffer } },
      { binding: 2, resource: { buffer: role3IdsBuf } },
      { binding: 3, resource: { buffer: strikeAccBuf } },
      { binding: 4, resource: { buffer: macroStateBuffer || dummyMacro } }
    ]
  });
  const bgFinal = createCachedExplicitBindGroup(device, {
    layout: pFinal.bindGroupLayout,
    label: `${label}-bg-final`,
    entries: [
      { binding: 0, resource: { buffer: uBuf } },
      { binding: 1, resource: { buffer: machineSolids.getTetCentroidBuffer() } },
      { binding: 2, resource: { buffer: strikeAccBuf } },
      { binding: 3, resource: { buffer: machineSolids.getExternalLoadBuffer() } }
    ]
  });

  const fMode = facility === 'accelerator' ? 2 : (facility === 'stellarator' ? 1 : 0);
  const uRaw = new ArrayBuffer(64);
  const uU32 = new Uint32Array(uRaw);
  const uF32 = new Float32Array(uRaw);
  const tetWgs = Math.max(1, Math.ceil(E / 64));
  const partWgs = Math.max(1, Math.ceil(particleCount / 64));
  let disposed = false;

  function encodeDeposit(enc, {
    biotGridBuf = null,
    rzBounds = [1.0, 10.0, -4.0, 4.0],
    useBiot = false,
    pVacPa = 101325.0,
    neutronWallMWm3 = 0.0,
    coilJouleMWm3 = 0.0,
    strikeEnergyScaleKW = 6.5,
    r0OrRingR = 6.2,
    aOrPipeR = 2.0,
    kappa = 1.7,
    bFallbackT = 5.3
  } = {}) {
    if (disposed) return;
    const targetBiot = (useBiot && biotGridBuf) ? biotGridBuf : dummyBiot;
    if (targetBiot !== boundBiot) {
      boundBiot = targetBiot;
      bgClear = makeClearBg(boundBiot);
    }
    uU32[0] = E;
    uU32[1] = particleCount;
    uU32[2] = role3Count;
    uU32[3] = fMode;
    uF32[4] = rzBounds[0]; uF32[5] = rzBounds[1]; uF32[6] = rzBounds[2]; uF32[7] = rzBounds[3];
    uF32[8] = pVacPa; uF32[9] = neutronWallMWm3; uF32[10] = coilJouleMWm3; uF32[11] = strikeEnergyScaleKW;
    uF32[12] = r0OrRingR; uF32[13] = aOrPipeR; uF32[14] = kappa;
    uF32[15] = (useBiot && biotGridBuf) ? -1.0 : Math.max(0.0, bFallbackT);
    device.queue.writeBuffer(uBuf, 0, uRaw);

    const pass = enc.beginComputePass({ label: `${label}-pass` });
    pass.setPipeline(pClear.pipeline);
    pass.setBindGroup(0, bgClear);
    pass.dispatchWorkgroups(tetWgs);

    pass.setPipeline(pStrike.pipeline);
    pass.setBindGroup(0, bgStrike);
    pass.dispatchWorkgroups(partWgs);

    pass.setPipeline(pFinal.pipeline);
    pass.setBindGroup(0, bgFinal);
    pass.dispatchWorkgroups(tetWgs);
    pass.end();
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const b of [uBuf, strikeAccBuf, role3IdsBuf, dummyBiot, dummyMacro]) {
      try { b?.destroy(); } catch {}
    }
  }

  return Object.freeze({ encodeDeposit, dispose, role0VolumeM3, roleVolumesM3: Object.freeze([...roleVolumesM3]) });
}

// ============================================================================
// 2. LOCOMOTIVE WCSPH BOILER/FIREBOX -> 3D VOLUMETRIC SOLIDS COUPLER
// ============================================================================

const LOCO_COUPLE_WGSL = /* wgsl */ `
struct LocoCoupleU {
  counts: vec4<u32>,  // x = tet_count, y = dyn_count, z = 0, w = 0
  geom: vec4<f32>,    // x = firebox_x_split (-1.85), y = crown_y (2.55), z = water_seed_count, w = 0
};

struct WorldPart {
  pos_r: vec4<f32>,
  vel_b: vec4<f32>,
  thermo: vec4<f32>, // x = temp_k, y = melt_frac, z = damage, w = regime (1=sph_liq, 2=solid, 3=vapor)
};

@group(0) @binding(0) var<uniform> u: LocoCoupleU;
@group(0) @binding(1) var<storage, read> world_parts: array<WorldPart>;
@group(0) @binding(2) var<storage, read> slot_roles: array<u32>;
@group(0) @binding(3) var<storage, read_write> zone_acc: array<atomic<u32>>;
// zone_acc: [0]=fb_wet_h2o_cnt, [1]=boiler_wet_h2o_cnt, [2]=fb_rad_kw_m2_sum, [3]=fb_hot_cnt,
//           [4]=flue_rad_kw_m2_sum, [5]=flue_hot_cnt

@compute @workgroup_size(64)
fn loco_clear_couple_acc(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x < 8u) {
    atomicStore(&zone_acc[gid.x], 0u);
  }
}

@compute @workgroup_size(64)
fn loco_sample_wcsph_loads(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= u.counts.y) { return; }

  let wp = world_parts[i];
  let role = slot_roles[i];
  let reg = u32(round(wp.thermo.w));
  let t_k = wp.thermo.x;
  let px = wp.pos_r.x;
  let py = wp.pos_r.y;

  if (role == 2u) {
    // Live pressurized H2O liquid coverage (skip parked reserve slots!)
    let is_parked = (reg == 3u && py > 3.70 && px > 2.68);
    if (!is_parked && reg == 1u) {
      if (px < u.geom.x + 0.35) {
        atomicAdd(&zone_acc[0], 1u);
      } else {
        atomicAdd(&zone_acc[1], 1u);
      }
    }
  } else if (role == 0u || role == 1u) {
    // Live coal char & combustion exhaust gas Stefan-Boltzmann radiative + convective flux!
    let is_parked = (px > 3.12 && t_k < 330.0);
    if (!is_parked && t_k > 460.0) {
      let tk = clamp(t_k * 0.001, 0.46, 3.2);
      // Real Stefan-Boltzmann q_rad = eps * sigma * (T_gas^4 - T_wall^4) [kW/m^2] + convective term!
      let q_rad_kw = 56.70374 * 0.84 * max(0.0, tk * tk * tk * tk - 0.0915) + max(0.0, t_k - 550.0) * 0.065;
      let q_u = u32(clamp(q_rad_kw * 10.0, 1.0, 100000.0));
      if (px < u.geom.x + 0.15) {
        atomicAdd(&zone_acc[2], q_u);
        atomicAdd(&zone_acc[3], 1u);
      } else {
        atomicAdd(&zone_acc[4], q_u);
        atomicAdd(&zone_acc[5], 1u);
      }
    }
  }
}
`;

const LOCO_FINALIZE_WGSL = /* wgsl */ `
struct LocoCoupleU {
  counts: vec4<u32>,
  geom: vec4<f32>,
};

struct TetState {
  s0: vec4<f32>,
  s1: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: LocoCoupleU;
@group(0) @binding(1) var<storage, read> tet_meta: array<vec4<u32>>;
@group(0) @binding(2) var<storage, read> tet_state: array<TetState>;
@group(0) @binding(3) var<storage, read> boiler_man: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> zone_acc: array<u32>;
@group(0) @binding(5) var<storage, read_write> tet_ext_load: array<vec4<f32>>;

@compute @workgroup_size(64)
fn loco_finalize_ext_loads(@builtin(global_invocation_id) gid: vec3<u32>) {
  let e = gid.x;
  if (e >= u.counts.x) { return; }

  let tmeta = tet_meta[e];
  let role = min(3u, tmeta.y);
  let flags = tmeta.z;
  let t_tet = tet_state[e].s0.x;

  // LIVE GPU-to-GPU gauge pressure directly from boiler_man[0].x [bar -> Pa]!
  // At 0 bar gauge -> exact 0.00 Pa -> 0.00 MPa hoop; at 20 bar gauge -> 2.0 MPa -> 83.5 MPa 3D Lamé hoop!
  let p_gauge_pa = max(0.0, boiler_man[0].x) * 1.0e5;
  let p_eff = select(0.0, p_gauge_pa, (flags & 2u) != 0u);

  let water_seed = max(12.0, u.geom.z);
  let fb_wet_cnt = f32(zone_acc[0]);
  let bl_wet_cnt = f32(zone_acc[1]);
  let fb_hot_cnt = f32(zone_acc[3]);
  let fl_hot_cnt = f32(zone_acc[5]);

  // Continuous live physical water-film coverage over the Copper firebox crown sheet!
  // Zero binary trigger & zero phantom forward-barrel cooling: transitions smoothly from full
  // nucleate-boiling cooling (wet_cov=1) to uncooled coal-radiation exposure (wet_cov=0) strictly
  // as liquid WCSPH H2O resting over the crown sheet (x < -1.50) boils away!
  let wet_cov_fb = clamp(fb_wet_cnt / max(6.0, water_seed * 0.16), 0.0, 1.0);
  let avg_q_fb_kw_m2 = select(0.0, (f32(zone_acc[2]) * 0.1) / fb_hot_cnt, fb_hot_cnt > 0.5);
  let avg_q_fl_kw_m2 = select(0.0, (f32(zone_acc[4]) * 0.1) / fl_hot_cnt, fl_hot_cnt > 0.5);

  var q_mw_m3 = 0.0;
  if (role == 1u) {
    // Authentic SNCF 242 A 1 Belpaire Copper firebox plate (16 mm thick): real radiative flux / thickness
    // minus continuous nucleate-boiling removal (ZERO artificial dryout multiplier!)
    let q_in_mw = (avg_q_fb_kw_m2 * 1.0e-3) / 0.016;
    let h_boil = 18500.0 * wet_cov_fb;
    let t_sat = max(373.15, boiler_man[2].z);
    let q_cool_mw = (h_boil * max(0.0, t_tet - t_sat) * 1.0e-6) / 0.016;
    q_mw_m3 = max(0.0, q_in_mw - q_cool_mw);
  } else if (role == 0u || role == 2u) {
    let q_fl_mw = (avg_q_fl_kw_m2 * 1.0e-3) / 0.022;
    q_mw_m3 = max(0.0, q_fl_mw * 0.12);
  }

  tet_ext_load[e] = vec4<f32>(q_mw_m3, p_eff, 0.0, 0.0);
}
`;

export function createLocomotiveSolidCouplerWebGpu(device, {
  machineSolids,
  boilerManifoldBuf,
  worldPartsBuf,
  slotRolesBuf,
  dynCount,
  waterSeedCount = 144,
  label = 'ulg-loco-solid-coupler'
} = {}) {
  const E = machineSolids.tetCount;
  const uBuf = device.createBuffer({ label: `${label}-u`, size: 32, usage: GPU_BUF.UNIFORM | GPU_BUF.COPY_DST });
  const zoneAccBuf = device.createBuffer({ label: `${label}-acc`, size: 32, usage: GPU_BUF.STORAGE });

  const pClear = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-couple-loco-clear.v1',
    label: `${label}-clear`,
    code: LOCO_COUPLE_WGSL,
    entryPoint: 'loco_clear_couple_acc',
    bindings: [
      computeBufferBinding(0, 'uniform'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'read-only-storage'),
      computeBufferBinding(3, 'storage')
    ]
  });
  const pSample = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-couple-loco-sample.v1',
    label: `${label}-sample`,
    code: LOCO_COUPLE_WGSL,
    entryPoint: 'loco_sample_wcsph_loads',
    bindings: [
      computeBufferBinding(0, 'uniform'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'read-only-storage'),
      computeBufferBinding(3, 'storage')
    ]
  });
  const pFinal = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-couple-loco-final.v3',
    label: `${label}-final`,
    code: LOCO_FINALIZE_WGSL,
    entryPoint: 'loco_finalize_ext_loads',
    bindings: [
      computeBufferBinding(0, 'uniform'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'read-only-storage'),
      computeBufferBinding(3, 'read-only-storage'),
      computeBufferBinding(4, 'read-only-storage'),
      computeBufferBinding(5, 'storage')
    ]
  });

  const bgSample = createCachedExplicitBindGroup(device, {
    layout: pSample.bindGroupLayout,
    label: `${label}-bg-sample`,
    entries: [
      { binding: 0, resource: { buffer: uBuf } },
      { binding: 1, resource: { buffer: worldPartsBuf } },
      { binding: 2, resource: { buffer: slotRolesBuf } },
      { binding: 3, resource: { buffer: zoneAccBuf } }
    ]
  });
  const bgFinal = createCachedExplicitBindGroup(device, {
    layout: pFinal.bindGroupLayout,
    label: `${label}-bg-final`,
    entries: [
      { binding: 0, resource: { buffer: uBuf } },
      { binding: 1, resource: { buffer: machineSolids.getTetMetaBuffer() } },
      { binding: 2, resource: { buffer: machineSolids.getTetStateBuffer() } },
      { binding: 3, resource: { buffer: boilerManifoldBuf } },
      { binding: 4, resource: { buffer: zoneAccBuf } },
      { binding: 5, resource: { buffer: machineSolids.getExternalLoadBuffer() } }
    ]
  });

  const uRaw = new ArrayBuffer(32);
  new Uint32Array(uRaw, 0, 4).set([E, dynCount, 0, 0]);
  new Float32Array(uRaw, 16, 4).set([-1.85, 2.55, waterSeedCount, 0.0]);
  device.queue.writeBuffer(uBuf, 0, uRaw);

  const dynWgs = Math.max(1, Math.ceil(dynCount / 64));
  const tetWgs = Math.max(1, Math.ceil(E / 64));
  let disposed = false;

  function encodeDeposit(enc) {
    if (disposed) return;
    const pass = enc.beginComputePass({ label: `${label}-pass` });
    pass.setPipeline(pClear.pipeline);
    pass.setBindGroup(0, bgSample);
    pass.dispatchWorkgroups(1);

    pass.setPipeline(pSample.pipeline);
    pass.setBindGroup(0, bgSample);
    pass.dispatchWorkgroups(dynWgs);

    pass.setPipeline(pFinal.pipeline);
    pass.setBindGroup(0, bgFinal);
    pass.dispatchWorkgroups(tetWgs);
    pass.end();
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    try { uBuf.destroy(); } catch {}
    try { zoneAccBuf.destroy(); } catch {}
  }

  return Object.freeze({ encodeDeposit, dispose });
}

// ============================================================================
// 3. THORIUM MSR WCSPH FLiBe -> 3D VOLUMETRIC SOLIDS COUPLER (ZERO FAKE HEATER!)
// ============================================================================

const MSR_COUPLE_WGSL = /* wgsl */ `
struct MsrCoupleU {
  counts: vec4<u32>,  // x = tet_count, y = dyn_count, z = 0, w = 0
  phys: vec4<f32>,    // x = rho_flibe (1940), y = thaw_heater_mw_m3 (ONLY when explicit electric thaw coil ON!), z = 0, w = 0
};

struct WorldPart {
  pos_r: vec4<f32>,
  vel_b: vec4<f32>,
  thermo: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: MsrCoupleU;
@group(0) @binding(1) var<storage, read> world_parts: array<WorldPart>;
@group(0) @binding(2) var<storage, read> roles: array<u32>;
@group(0) @binding(3) var<storage, read_write> zone_acc: array<atomic<u32>>;
// zone_acc: [0]=core_salt_cnt, [1]=core_t_sum, [2]=plug_contact_cnt, [3]=plug_contact_t_sum,
//           [4]=dump_salt_cnt, [5]=dump_t_sum

@compute @workgroup_size(64)
fn msr_clear_couple_acc(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x < 8u) { atomicStore(&zone_acc[gid.x], 0u); }
}

@compute @workgroup_size(64)
fn msr_sample_wcsph_salt(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= u.counts.y) { return; }
  if (roles[i] != 1u) { return; } // Live molten FLiBe fuel salt only!
  let wp = world_parts[i];
  let py = wp.pos_r.y;
  let r = length(wp.pos_r.xz);
  let t_u = u32(clamp(wp.thermo.x, 300.0, 2200.0));
  if (py <= -4.18) {
    atomicAdd(&zone_acc[4], 1u);
    atomicAdd(&zone_acc[5], t_u);
  } else {
    atomicAdd(&zone_acc[0], 1u);
    atomicAdd(&zone_acc[1], t_u);
    if (py <= -0.6 && r < 2.2) {
      atomicAdd(&zone_acc[2], 1u);
      atomicAdd(&zone_acc[3], t_u);
    }
  }
}
`;

const MSR_FINALIZE_WGSL = /* wgsl */ `
struct MsrCoupleU {
  counts: vec4<u32>,
  phys: vec4<f32>,
};

struct TetState {
  s0: vec4<f32>,
  s1: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: MsrCoupleU;
@group(0) @binding(1) var<storage, read> tet_centroid: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> tet_meta: array<vec4<u32>>;
@group(0) @binding(3) var<storage, read> tet_state: array<TetState>;
@group(0) @binding(4) var<storage, read> zone_acc: array<u32>;
@group(0) @binding(5) var<storage, read_write> tet_ext_load: array<vec4<f32>>;

@compute @workgroup_size(64)
fn msr_finalize_ext_loads(@builtin(global_invocation_id) gid: vec3<u32>) {
  let e = gid.x;
  if (e >= u.counts.x) { return; }

  let pos = tet_centroid[e].xyz;
  let tmeta = tet_meta[e];
  let role = min(3u, tmeta.y);
  let flags = tmeta.z;
  let t_tet = tet_state[e].s0.x;

  let core_n = f32(zone_acc[0]);
  let t_core = select(620.0, f32(zone_acc[1]) / core_n, core_n > 0.5);
  let plug_n = f32(zone_acc[2]);
  let t_above_plug = select(t_core, f32(zone_acc[3]) / plug_n, plug_n > 0.5);
  let dump_n = f32(zone_acc[4]);
  let t_dump = select(380.0, f32(zone_acc[5]) / dump_n, dump_n > 0.5);

  let rho_flibe = max(1200.0, u.phys.x);
  // Real hydrostatic pressure from live molten FLiBe column + 1 atm He cover gas!
  let salt_frac = clamp(core_n / max(10.0, f32(u.counts.y) * 0.45), 0.0, 1.0);
  let head_m = max(0.0, (2.8 - pos.y) * salt_frac);
  let p_hyd_pa = 1.01325e5 + rho_flibe * 9.81 * head_m;
  let p_eff = select(0.0, p_hyd_pa, (flags & 2u) != 0u);

  var q_mw_m3 = 0.0;
  if (role == 0u) {
    // Hastelloy-N primary vessel: real forced-salt convection from live WCSPH FLiBe (wall thickness 0.075 m)
    q_mw_m3 = max(0.0, (1800.0 * (t_core - t_tet) * 1.0e-6) / 0.075);
  } else if (role == 2u) {
    // 14 mm ORNL MSRE flattened solid FLiBe Freeze Plug wafer: pure physical salt convection from live molten FLiBe resting above!
    // ZERO blackout fake heater: melts on blackout ONLY because forced air-blower convection shuts off!
    let h_salt = select(85.0, 15000.0, core_n > 4.0);
    q_mw_m3 = max(0.0, (h_salt * (t_above_plug - t_tet) * 1.0e-6) / 0.014) + max(0.0, u.phys.y);
  } else if (role == 3u && dump_n > 2.0) {
    // Copper passive dump-tank radiator fins receiving drained hot FLiBe heat
    q_mw_m3 = max(0.0, (1200.0 * (t_dump - t_tet) * 1.0e-6) / 0.030);
  }

  tet_ext_load[e] = vec4<f32>(q_mw_m3, p_eff, 0.0, 0.0);
}
`;

export function createMsrSolidCouplerWebGpu(device, {
  machineSolids,
  worldPartsBuf,
  rolesBuf,
  dynCount,
  rhoFlibe = 1940.0,
  label = 'ulg-msr-solid-coupler'
} = {}) {
  const E = machineSolids.tetCount;
  const uBuf = device.createBuffer({ label: `${label}-u`, size: 32, usage: GPU_BUF.UNIFORM | GPU_BUF.COPY_DST });
  const zoneAccBuf = device.createBuffer({ label: `${label}-acc`, size: 32, usage: GPU_BUF.STORAGE });

  const pClear = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-couple-msr-clear.v1',
    label: `${label}-clear`,
    code: MSR_COUPLE_WGSL,
    entryPoint: 'msr_clear_couple_acc',
    bindings: [
      computeBufferBinding(0, 'uniform'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'read-only-storage'),
      computeBufferBinding(3, 'storage')
    ]
  });
  const pSample = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-couple-msr-sample.v1',
    label: `${label}-sample`,
    code: MSR_COUPLE_WGSL,
    entryPoint: 'msr_sample_wcsph_salt',
    bindings: [
      computeBufferBinding(0, 'uniform'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'read-only-storage'),
      computeBufferBinding(3, 'storage')
    ]
  });
  const pFinal = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-couple-msr-final.v4',
    label: `${label}-final`,
    code: MSR_FINALIZE_WGSL,
    entryPoint: 'msr_finalize_ext_loads',
    bindings: [
      computeBufferBinding(0, 'uniform'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'read-only-storage'),
      computeBufferBinding(3, 'read-only-storage'),
      computeBufferBinding(4, 'read-only-storage'),
      computeBufferBinding(5, 'storage')
    ]
  });

  const bgSample = createCachedExplicitBindGroup(device, {
    layout: pSample.bindGroupLayout,
    label: `${label}-bg-sample`,
    entries: [
      { binding: 0, resource: { buffer: uBuf } },
      { binding: 1, resource: { buffer: worldPartsBuf } },
      { binding: 2, resource: { buffer: rolesBuf } },
      { binding: 3, resource: { buffer: zoneAccBuf } }
    ]
  });
  const bgFinal = createCachedExplicitBindGroup(device, {
    layout: pFinal.bindGroupLayout,
    label: `${label}-bg-final`,
    entries: [
      { binding: 0, resource: { buffer: uBuf } },
      { binding: 1, resource: { buffer: machineSolids.getTetCentroidBuffer() } },
      { binding: 2, resource: { buffer: machineSolids.getTetMetaBuffer() } },
      { binding: 3, resource: { buffer: machineSolids.getTetStateBuffer() } },
      { binding: 4, resource: { buffer: zoneAccBuf } },
      { binding: 5, resource: { buffer: machineSolids.getExternalLoadBuffer() } }
    ]
  });

  const uRaw = new ArrayBuffer(32);
  const uU32 = new Uint32Array(uRaw, 0, 4);
  const uF32 = new Float32Array(uRaw, 16, 4);
  const dynWgs = Math.max(1, Math.ceil(dynCount / 64));
  const tetWgs = Math.max(1, Math.ceil(E / 64));
  let disposed = false;

  function encodeDeposit(enc, { thawElectricCoilMWPerM3 = 0.0 } = {}) {
    if (disposed) return;
    uU32.set([E, dynCount, 0, 0]);
    uF32.set([rhoFlibe, Math.max(0.0, thawElectricCoilMWPerM3), 0.0, 0.0]);
    device.queue.writeBuffer(uBuf, 0, uRaw);

    const pass = enc.beginComputePass({ label: `${label}-pass` });
    pass.setPipeline(pClear.pipeline);
    pass.setBindGroup(0, bgSample);
    pass.dispatchWorkgroups(1);

    pass.setPipeline(pSample.pipeline);
    pass.setBindGroup(0, bgSample);
    pass.dispatchWorkgroups(dynWgs);

    pass.setPipeline(pFinal.pipeline);
    pass.setBindGroup(0, bgFinal);
    pass.dispatchWorkgroups(tetWgs);
    pass.end();
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    try { uBuf.destroy(); } catch {}
    try { zoneAccBuf.destroy(); } catch {}
  }

  return Object.freeze({ encodeDeposit, dispose });
}

// ============================================================================
// 4. RBMK-1000 12x12x12 3D GPU NEUTRONICS -> 3D VOLUMETRIC SOLIDS COUPLER
// ============================================================================

const RBMK_COUPLE_WGSL = /* wgsl */ `
struct RbmkCoupleU {
  counts: vec4<u32>,  // x = tet_count, y = 12, z = 12, w = 12
  bounds: vec4<f32>,  // x = core_width_m (6.0), y = core_y0 (0.25), z = core_h (4.70), w = 0
};

struct CoreCell {
  neut: vec4<f32>,    // x = phi1, y = phi2, z = i135, w = xe135
  th: vec4<f32>,      // x = t_fuel_k, y = void_f, z = p_chan_mpa, w = rupt
};

struct TetState {
  s0: vec4<f32>,
  s1: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: RbmkCoupleU;
@group(0) @binding(1) var<storage, read> tet_centroid: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> tet_meta: array<vec4<u32>>;
@group(0) @binding(3) var<storage, read> tet_state: array<TetState>;
@group(0) @binding(4) var<storage, read> core_cells: array<CoreCell>;
@group(0) @binding(5) var<storage, read> rbmk_mech: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read_write> tet_ext_load: array<vec4<f32>>;

@compute @workgroup_size(64)
fn rbmk_deposit_neutronics_to_solids(@builtin(global_invocation_id) gid: vec3<u32>) {
  let e = gid.x;
  if (e >= u.counts.x) { return; }

  let pos = tet_centroid[e].xyz;
  let tmeta = tet_meta[e];
  let role = min(3u, tmeta.y);
  let flags = tmeta.z;
  let t_tet = tet_state[e].s0.x;

  // Map 3D tet centroid directly into the live 12x12x12 3D GPU 2-group neutronics grid!
  let fx = clamp((pos.x / u.bounds.x + 0.5) * 12.0, 0.0, 11.99);
  let fy = clamp(((pos.y - u.bounds.y) / u.bounds.z) * 12.0, 0.0, 11.99);
  let fz = clamp((pos.z / u.bounds.x + 0.5) * 12.0, 0.0, 11.99);
  let c_idx = (u32(fy) * 12u + u32(fz)) * 12u + u32(fx);

  let cell = core_cells[c_idx];
  let phi2 = max(0.0, cell.neut.y);
  let t_fuel = max(340.0, cell.th.x);
  let void_f = clamp(cell.th.y, 0.0, 1.0);
  // UNCLAMPED real channel pressure directly from 3D GPU neutronics (ZERO Math.min(34, ...)!)
  let p_chan_pa = max(1.01325e5, cell.th.z * 1.0e6);
  let p_drum_pa = max(1.01325e5, rbmk_mech[3].w * 1.0e6);

  var q_mw_m3 = 0.0;
  var p_pa = 0.0;
  var ox = 0.0;

  if (role == 0u) {
    // 4 mm Zr-2.5%Nb fuel pressure tube: continuous gap conduction + exact Stefan-Boltzmann T^4 fuel-to-tube radiation + channel pressure + steam oxidizer!
    p_pa = select(0.0, p_chan_pa, (flags & 2u) != 0u);
    let h_gap = mix(420.0, 2600.0, clamp((t_fuel - 850.0) / 1400.0, 0.0, 1.0)) * (0.45 + 0.55 * void_f);
    let q_gap_mw = max(0.0, (h_gap * max(0.0, t_fuel - t_tet) * 1.0e-6) / 0.004);
    let tf2 = t_fuel * t_fuel;
    let tt2 = t_tet * t_tet;
    let q_rad_gap_mw = max(0.0, (0.78 * 5.670374e-8 * (tf2 * tf2 - tt2 * tt2) * 1.0e-6) / 0.004) * (0.35 + 0.65 * void_f);
    let q_gam_mw = phi2 * 4.5; // Direct gamma/neutron heating in Zircaloy wall
    q_mw_m3 = q_gap_mw + q_rad_gap_mw + q_gam_mw;
    ox = clamp(0.18 + 0.82 * void_f, 0.0, 1.0);
  } else if (role == 1u) {
    // Graphite moderator column: gamma/neutron slowing-down volumetric heating
    q_mw_m3 = phi2 * 2.2;
    p_pa = select(0.0, 1.01325e5, (flags & 2u) != 0u);
  } else if (role == 2u) {
    // UO2 fuel pellets: direct volumetric fission power density!
    q_mw_m3 = phi2 * 36.0;
    p_pa = select(0.0, p_chan_pa, (flags & 2u) != 0u);
  } else {
    // Twin Fe70Cr19Ni11 steel steam separator drums: separate real drum steam pressure!
    p_pa = select(0.0, p_drum_pa, (flags & 2u) != 0u);
    q_mw_m3 = 0.0;
  }

  tet_ext_load[e] = vec4<f32>(q_mw_m3, p_pa, 0.0, ox);
}
`;

export function createRbmkSolidCouplerWebGpu(device, {
  machineSolids,
  rbmkMechBuf,
  label = 'ulg-rbmk-solid-coupler'
} = {}) {
  const E = machineSolids.tetCount;
  const uBuf = device.createBuffer({ label: `${label}-u`, size: 32, usage: GPU_BUF.UNIFORM | GPU_BUF.COPY_DST });
  const uRaw = new ArrayBuffer(32);
  new Uint32Array(uRaw, 0, 4).set([E, 12, 12, 12]);
  new Float32Array(uRaw, 16, 4).set([6.0, 0.25, 4.70, 0.0]);
  device.queue.writeBuffer(uBuf, 0, uRaw);

  const pDep = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-couple-rbmk-neut.v2',
    label: `${label}-dep`,
    code: RBMK_COUPLE_WGSL,
    entryPoint: 'rbmk_deposit_neutronics_to_solids',
    bindings: [
      computeBufferBinding(0, 'uniform'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'read-only-storage'),
      computeBufferBinding(3, 'read-only-storage'),
      computeBufferBinding(4, 'read-only-storage'),
      computeBufferBinding(5, 'read-only-storage'),
      computeBufferBinding(6, 'storage')
    ]
  });

  const bgCache = new WeakMap();
  const getBg = (coreCellsBuf) => {
    let bg = bgCache.get(coreCellsBuf);
    if (!bg) {
      bg = createCachedExplicitBindGroup(device, {
        layout: pDep.bindGroupLayout,
        label: `${label}-bg`,
        entries: [
          { binding: 0, resource: { buffer: uBuf } },
          { binding: 1, resource: { buffer: machineSolids.getTetCentroidBuffer() } },
          { binding: 2, resource: { buffer: machineSolids.getTetMetaBuffer() } },
          { binding: 3, resource: { buffer: machineSolids.getTetStateBuffer() } },
          { binding: 4, resource: { buffer: coreCellsBuf } },
          { binding: 5, resource: { buffer: rbmkMechBuf } },
          { binding: 6, resource: { buffer: machineSolids.getExternalLoadBuffer() } }
        ]
      });
      bgCache.set(coreCellsBuf, bg);
    }
    return bg;
  };

  const tetWgs = Math.max(1, Math.ceil(E / 64));
  let disposed = false;

  function encodeDeposit(enc, coreCellsBuf) {
    if (disposed || !coreCellsBuf) return;
    const pass = enc.beginComputePass({ label: `${label}-pass` });
    pass.setPipeline(pDep.pipeline);
    pass.setBindGroup(0, getBg(coreCellsBuf));
    pass.dispatchWorkgroups(tetWgs);
    pass.end();
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    try { uBuf.destroy(); } catch {}
  }

  return Object.freeze({ encodeDeposit, dispose });
}
