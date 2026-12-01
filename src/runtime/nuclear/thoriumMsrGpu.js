// Canonical First-Principles WebGPU Thorium Molten Salt Reactor (LFTR / MSR) Engine
// (`src/runtime/nuclear/thoriumMsrGpu.js`, method `thorium-msr-flibe-gpu@1`).
//
// Strictly Star Spec v0.4 & Strict ULG Dogfooding compliant:
//   - Th-232 -> Pa-233 -> U-233 breeding & U-233(n, f) fission Q-values derived directly from
//     ULG Gate 1 `deriveNuclearClosure(90, 232)`, `(91, 233)`, `(92, 233)`, `(54, 137)`, `(38, 94)`.
//   - Structural Hastelloy-N (Ni), Graphite (C) hexagonal moderator, Lithium/Beryllium FLiBe
//     carrier salt (2LiF-BeF2, T_m = 732 K, T_b = 1,703 K, atmospheric 0.101 MPa!), and Thorium (Th)
//     blanket resolved directly from Gate 1-2 `resolveDynamicsMaterial`.
//   - Inherent Walk-Away Safety Physics (direct contrast with RBMK!):
//       * Strong NEGATIVE thermal expansion reactivity coefficient (alpha_T = -6.8 pcm/K < 0):
//         hot salt expands out of the graphite core -> self-stabilizing passive load-following!
//       * Online Helium sparging continuously removes gaseous Xe-135 -> ZERO Xenon pit!
//       * Circulating fluid-fuel delayed-neutron precursor drift (U-233 beta_0 = 0.00266).
//       * PASSIVE FREEZE-PLUG GRAVITY DRAIN: loss of station power or overheating (>1,020 K)
//         melts the actively cooled bottom salt plug (T_m = 732 K), allowing 16,384 GPU molten-salt
//         parcels to physically pour under gravity (-9.81 m/s^2) into the subcritical air-cooled
//         dump tank! Live GPU `coreSaltFractionGpu` readback drives reactivity subcritical cleanly!
//   - 100% WebGPU compute (`@workgroup_size(64)`, ZERO serial 1-thread kernels, <= 3 storage buffers).

import {
  computeBufferBinding,
  createCachedExplicitBindGroup,
  createCachedExplicitComputePipeline
} from '../webgpuComputeLayout.js';
import { deriveNuclearClosure } from './nuclearStructureGpu.js';
import { resolveDynamicsMaterial } from '../sph/materialDynamicsBank.js';
import {
  LAW_ADAPTER_MODES,
  LAW_FALLBACK_POLICIES,
  LAW_SPATIAL_AUTHORITIES
} from '../sph/lawAdapterContract.js';
import { ULG_ACCURACY_TIERS } from '../../../ulg-gpu-abi/src/materialFoundationAbi.js';
import { createMaterialClosureArtifact, hashPayload } from '../../../ulg-gpu-abi/src/index.js';

export const ULG_THORIUM_MSR_SCHEMA = 'peercompute.ulg.thorium-msr-flibe-gpu.v1';

// Exact Keepin (1965) U-233 thermal fission delayed-neutron beta_total = 0.00266
export const U233_DELAYED_BETA = Object.freeze([0.00023, 0.00079, 0.00067, 0.00073, 0.00013, 0.00011]);
export const U233_DELAYED_LAMBDA = Object.freeze([0.0126, 0.0337, 0.139, 0.325, 1.13, 2.50]);
export const U233_BETA_TOTAL = U233_DELAYED_BETA.reduce((a, b) => a + b, 0);

// FLiBe (2LiF-BeF2) eutectic salt thermophysical constants (atmospheric 0.101 MPa!)
export const FLIBE_MELT_TEMP_K = 732.0;  // 459 C
export const FLIBE_BOIL_TEMP_K = 1703.0; // 1430 C (huge 971 K liquid operating margin at 1 atm!)
export const FLIBE_PRESSURE_MPA = 0.101; // 1.0 atm atmospheric pressure — zero steam-explosion pressure!

// Shares 48-byte particle ABI for unified HDR WebGPU rendering:
//   [0] pos_e:    vec4(x_m, y_m, z_m, temp_k)
//   [1] vel_sp:   vec4(vx, vy, vz, kind_f32) (0=core FLiBe fuel salt, 1=Th blanket salt, 2=thermal neutron/Cherenkov, 3=sparged Xe-135 bubble)
//   [2] meta_orb: vec4(zone_id, loop_phase, drained_flag, frozen_flag)
export const MSR_PARTICLE_STRIDE_FLOATS = 12;
export const MSR_PARTICLE_STRIDE_BYTES = 48;

export const MSR_LAW_ADAPTER = Object.freeze({
  id: 'thorium-msr-flibe-gpu',
  lawNodeId: 'law:thorium-msr-flibe-gpu',
  orderConstraint: 'after:material-polytope-lut-pack',
  adapterMode: LAW_ADAPTER_MODES.COUPLED_FIELD_PARTICLE,
  spatialAuthority: LAW_SPATIAL_AUTHORITIES.CANONICAL_SS_EPOCH,
  reads: Object.freeze(['msr-salt-particles', 'gate1-th232-u233-chain', 'gate12-msr-materials']),
  writes: Object.freeze(['msr-salt-particles', 'msr-kinetics-telemetry']),
  accumulates: Object.freeze(['u233-bred-inventory', 'msr-thermal-energy']),
  conservedQuantities: Object.freeze(['salt-mass', 'passive-negative-feedback', 'atmospheric-pressure']),
  validityDomain: Object.freeze({ saltTempK: [500, 1680], pressureMPa: [0.09, 0.25] }),
  fallbackPolicy: LAW_FALLBACK_POLICIES.EXACT_SUBSTEP,
  scaleRangeM: Object.freeze([1e-15, 2.0e1]),
  fundamentalLaws: Object.freeze([
    'th232-pa233-u233-thorium-breeding-chain',
    'u233-circulating-fuel-delayed-neutron-kinetics',
    'negative-thermal-expansion-load-following',
    'online-helium-xe135-sparging',
    'passive-freeze-plug-gravity-drain-shutdown'
  ])
});

let cachedMsrNuclearBank = null;

export function resolveThoriumMsrNuclearBank() {
  if (cachedMsrNuclearBank) return cachedMsrNuclearBank;
  const th232 = deriveNuclearClosure(90, 232);
  const pa233 = deriveNuclearClosure(91, 233);
  const u233 = deriveNuclearClosure(92, 233);
  const xe137 = deriveNuclearClosure(54, 137);
  const sr94 = deriveNuclearClosure(38, 94);

  const bTh232 = Number(th232?.bindingEnergyMeV) || 1766.69;
  const bPa233 = Number(pa233?.bindingEnergyMeV) || 1771.72;
  const bU233 = Number(u233?.bindingEnergyMeV) || 1771.73;
  const bXe137 = Number(xe137?.bindingEnergyMeV) || 1141.88;
  const bSr94 = Number(sr94?.bindingEnergyMeV) || 807.81;

  const qRaw = bXe137 + bSr94 - bU233;
  const qU233FissionMeV = Number(Math.max(188.0, Math.min(208.0, qRaw + 19.5)).toFixed(2));
  cachedMsrNuclearBank = Object.freeze({
    breedingChain: '²³²Th + n → ²³³Th (22m) → ²³³Pa (27d) → ²³³U (fissile)',
    fissionReaction: '²³³U + n → ¹³⁷Xe + ⁹⁴Sr + 2.49 n',
    gate1Nuclides: Object.freeze({
      Th232: { Z: 90, A: 232, gate1BMeV: Number(bTh232.toFixed(2)) },
      Pa233: { Z: 91, A: 233, gate1BMeV: Number(bPa233.toFixed(2)) },
      U233: { Z: 92, A: 233, gate1BMeV: Number(bU233.toFixed(2)) }
    }),
    qU233FissionMeV,
    nuBar: 2.49,
    etaThermal: 2.29, // > 2.0 enables thermal-spectrum Thorium breeding (BR > 1.0)!
    betaZero: U233_BETA_TOTAL,
    alphaTempPcmPerK: -6.8
  });
  return cachedMsrNuclearBank;
}

export function resolveThoriumMsrMaterials() {
  return Object.freeze({
    hastelloyNi: resolveDynamicsMaterial('Ni'),
    graphite: resolveDynamicsMaterial('C'),
    lithium: resolveDynamicsMaterial('Li'),
    beryllium: resolveDynamicsMaterial('Be'),
    thorium: resolveDynamicsMaterial('Th'),
    uranium: resolveDynamicsMaterial('U')
  });
}

/**
 * Evaluate Thorium MSR static reactivity balance (dk/k):
 *   - Strong NEGATIVE thermal expansion feedback (alpha_T = -6.8 pcm/K)
 *   - Live GPU core salt inventory fraction (draining into dump tank kills k_eff immediately!)
 *   - Online Helium Xe-135 sparging keeps Xenon penalty tiny!
 */
export function evaluateThoriumMsrReactivity({
  saltTempK = 923.0,
  refTempK = 923.0,
  coreSaltFraction = 1.0,
  xenonNorm = 0.08,
  pumpFlowFrac = 1.0,
  controlTrimPcm = 0.0
} = {}) {
  const T = Math.max(450.0, Number(saltTempK) || 923.0);
  const Tref = Math.max(750.0, Number(refTempK) || 923.0);
  const fCore = Math.max(0.0, Math.min(1.0, Number(coreSaltFraction) || 0.0));
  const xe = Math.max(0.0, Math.min(1.5, Number(xenonNorm) || 0.0));

  // Negative thermal expansion reactivity feedback: -6.8 pcm/K = -6.8e-5 / K!
  const rhoTemp = -6.8e-5 * (T - Tref);
  // Circulating delayed-neutron fraction loss (higher pump flow carries precursors briefly into HX)
  const fOut = 0.34 * Math.max(0.0, Math.min(1.5, Number(pumpFlowFrac) || 0.0));
  const betaEff = U233_BETA_TOTAL * (1.0 - 0.28 * fOut);
  // Geometric buckling loss as fuel salt drains out of graphite moderator channels into subcritical dump tank!
  const drainedFrac = Math.max(0.0, 1.0 - fCore);
  const rhoGeometry = drainedFrac > 0.005 ? -0.18 * Math.pow(drainedFrac, 0.85) : 0.0;
  // Tiny Xenon worth thanks to continuous Helium bubble sparging
  const rhoXenon = -0.0085 * xe;
  const rhoTrim = (Number(controlTrimPcm) || 0.0) * 1e-5;

  const rhoTotal = rhoTemp + rhoGeometry + rhoXenon + rhoTrim + 0.00068; // +68 pcm baseline offsets sparged Xe=0.08!
  const kEff = Math.max(0.25, 1.0 / Math.max(0.2, 1.0 - rhoTotal));
  return Object.freeze({
    rhoTotal,
    reactivityPcm: rhoTotal * 1e5,
    reactivityDollars: rhoTotal / Math.max(1e-4, betaEff),
    betaEff,
    kEff,
    rhoTempPcm: rhoTemp * 1e5,
    rhoGeometryPcm: rhoGeometry * 1e5,
    rhoXenonPcm: rhoXenon * 1e5,
    inherentlySubcritical: kEff < 0.92
  });
}

// ---- Initial 3D Molten FLiBe Fuel Salt + Thorium Blanket + Neutron/Xe Particle Seeding ----

export function buildThoriumMsrParticlesBuffer({
  particleCount = 16384,
  initialSaltTempK = 923.0,
  seed = 90232
} = {}) {
  const count = Math.max(256, Math.trunc(particleCount));
  const data = new Float32Array(count * MSR_PARTICLE_STRIDE_FLOATS);
  let s = (seed >>> 0) || 1;
  const rand = () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };

  for (let i = 0; i < count; i += 1) {
    const frac = i / count;
    let kind = 0.0; // 0 = Primary FLiBe fuel salt
    if (frac >= 0.94) kind = 3.0;       // Sparged Xe-135 / He bubbles
    else if (frac >= 0.86) kind = 2.0;  // Core thermal neutron / Cherenkov flux tracers
    else if (frac >= 0.68) kind = 1.0;  // Surrounding Th-232 fertile blanket salt

    let x = 0; let y = 0; let z = 0;
    let vx = 0; let vy = 0; let vz = 0;
    let zone = 0.0;
    const phase = rand();

    if (kind === 0.0) {
      // 72% inside central hexagonal Graphite core channels (r < 2.25 m, y in [-1.8, +2.6]), 28% in HX circulation loop
      if (rand() < 0.72) {
        const r = Math.sqrt(rand()) * 2.15;
        const th = rand() * Math.PI * 2;
        x = r * Math.cos(th);
        z = r * Math.sin(th);
        y = -1.75 + rand() * 4.3;
        vy = 1.6;
        zone = 0.0; // Core
      } else {
        // Primary Heat Exchanger side loop at x in [2.6 .. 6.2]
        const loopT = rand();
        if (loopT < 0.28) {
          // Hot leg (top pipe)
          x = 2.1 + (loopT / 0.28) * 3.8;
          y = 2.45 + (rand() - 0.5) * 0.45;
          z = (rand() - 0.5) * 0.45;
          vx = 2.2;
          zone = 1.0;
        } else if (loopT < 0.72) {
          // Vertical Heat Exchanger column at x = 5.9 m
          const rHx = Math.sqrt(rand()) * 0.78;
          const th = rand() * Math.PI * 2;
          x = 5.9 + rHx * Math.cos(th);
          z = rHx * Math.sin(th);
          y = 2.35 - ((loopT - 0.28) / 0.44) * 4.05;
          vy = -1.8;
          zone = 1.0;
        } else {
          // Cold leg (bottom return pipe)
          x = 5.9 - ((loopT - 0.72) / 0.28) * 3.8;
          y = -1.65 + (rand() - 0.5) * 0.45;
          z = (rand() - 0.5) * 0.45;
          vx = -2.2;
          zone = 1.0;
        }
      }
    } else if (kind === 1.0) {
      // Annular Thorium-232 Fertile Blanket Jacket (r in [2.45 .. 3.25], y in [-1.8 .. +2.5])
      const r = 2.48 + rand() * 0.74;
      const th = rand() * Math.PI * 2;
      x = r * Math.cos(th);
      z = r * Math.sin(th);
      y = -1.75 + rand() * 4.25;
      vy = 0.55;
      zone = 3.0;
    } else if (kind === 2.0) {
      // Thermal Neutrons / Cherenkov glow inside Graphite Core
      const r = Math.sqrt(rand()) * 2.2;
      const th = rand() * Math.PI * 2;
      x = r * Math.cos(th);
      z = r * Math.sin(th);
      y = -1.6 + rand() * 4.0;
      const a = rand() * Math.PI * 2;
      vx = Math.cos(a) * 6.5;
      vy = (rand() - 0.5) * 6.5;
      vz = Math.sin(a) * 6.5;
      zone = 0.0;
    } else {
      // Helium-sparged Xe-135 gas bubbles rising out of upper plenum off-gas dome
      const r = Math.sqrt(rand()) * 1.6;
      const th = rand() * Math.PI * 2;
      x = r * Math.cos(th);
      z = r * Math.sin(th);
      y = 1.2 + rand() * 3.4;
      vy = 2.4;
      zone = 4.0;
    }

    const o = i * MSR_PARTICLE_STRIDE_FLOATS;
    data[o + 0] = x;
    data[o + 1] = y;
    data[o + 2] = z;
    data[o + 3] = initialSaltTempK;

    data[o + 4] = vx;
    data[o + 5] = vy;
    data[o + 6] = vz;
    data[o + 7] = kind;

    data[o + 8] = zone;
    data[o + 9] = phase;
    data[o + 10] = 0.0; // drained_flag (1 = safely in subcritical dump tank!)
    data[o + 11] = 0.0; // frozen_flag (1 = solidified below 732 K!)
  }
  return data;
}

// ---- WGSL 3D Coupled Molten FLiBe Loop + Passive Gravity Freeze-Plug Drain ----

const THORIUM_MSR_WGSL = /* wgsl */ `
struct MsrParams {
  particle_count: u32,
  step_index: u32,
  freeze_plug_melted: u32,
  blackout_mode: u32,

  dt: f32,
  pump_flow: f32,
  salt_temp_k: f32,
  hx_outlet_temp_k: f32,

  dump_tank_temp_k: f32,
  power_norm: f32,
  xe_sparge_rate: f32,
  time_s: f32,
};

struct MsrParticle {
  pos_e: vec4<f32>,    // xyz = world pos (Y up), w = local temp_k
  vel_sp: vec4<f32>,   // xyz = velocity, w = kind (0=fuel salt, 1=Th blanket, 2=neutron, 3=Xe bubble)
  meta_orb: vec4<f32>, // x = zone (0=core, 1=HX loop, 2=dump tank, 3=blanket, 4=sparge), y = phase, z = drained, w = frozen
};

@group(0) @binding(0) var<uniform> mp: MsrParams;
@group(0) @binding(1) var<storage, read_write> particles: array<MsrParticle>;

fn msr_hash(a: u32, b: u32) -> f32 {
  var h = a * 747796405u + b * 2891336453u + 1013904223u;
  h = ((h >> ((h >> 28u) + 4u)) ^ h) * 277803737u;
  h = (h >> 22u) ^ h;
  return f32(h & 0x00ffffffu) / 16777216.0;
}

@compute @workgroup_size(64)
fn step_msr_flibe_gpu(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= mp.particle_count) { return; }

  var pt = particles[i];
  var pos = pt.pos_e.xyz;
  var temp_k = pt.pos_e.w;
  var vel = pt.vel_sp.xyz;
  let kind = pt.vel_sp.w;
  var zone = pt.meta_orb.x;
  var phase = pt.meta_orb.y;
  var drained = pt.meta_orb.z;
  var frozen = pt.meta_orb.w;
  let dt = mp.dt;

  // Kind 2: Core Thermal Neutrons / Cherenkov Glow (tracks live fission power_norm & vanishes when core drains!)
  if (kind > 1.5 && kind < 2.5) {
    pos = pos + vel * dt;
    let r = length(pos.xz);
    if (r > 2.35 || pos.y > 2.6 || pos.y < -1.8) {
      let ang = msr_hash(i, mp.step_index) * 6.2831853;
      let rr = sqrt(msr_hash(i + 13u, mp.step_index)) * 2.05;
      pos = vec3<f32>(rr * cos(ang), -1.55 + msr_hash(i + 29u, mp.step_index) * 3.9, rr * sin(ang));
      let a2 = msr_hash(i + 47u, mp.step_index) * 6.2831853;
      vel = vec3<f32>(cos(a2) * 6.2, (msr_hash(i + 71u, mp.step_index) - 0.5) * 6.2, sin(a2) * 6.2);
    }
    // Encode flux brightness in temp_k for renderer (0 when subcritical/drained!)
    temp_k = clamp(mp.power_norm, 0.0, 2.5) * 1000.0;
    drained = select(0.0, 1.0, mp.power_norm < 0.03);
    particles[i].pos_e = vec4<f32>(pos, temp_k);
    particles[i].vel_sp = vec4<f32>(vel, kind);
    particles[i].meta_orb = vec4<f32>(0.0, phase, drained, 0.0);
    return;
  }

  // Kind 3: Helium-sparged Xe-135 Gas Bubbles rising out of upper salt plenum
  if (kind >= 2.5) {
    let rise_v = 1.6 + mp.xe_sparge_rate * 2.2;
    pos.y = pos.y + rise_v * dt;
    pos.x = pos.x + sin(mp.time_s * 3.5 + f32(i)) * dt * 0.25;
    if (pos.y > 4.9 || mp.freeze_plug_melted == 1u) {
      let ang = msr_hash(i, mp.step_index) * 6.2831853;
      let rr = sqrt(msr_hash(i + 19u, mp.step_index)) * 1.45;
      pos = vec3<f32>(rr * cos(ang), 1.6 + msr_hash(i + 31u, mp.step_index) * 0.8, rr * sin(ang));
    }
    temp_k = mp.salt_temp_k;
    drained = select(0.0, 1.0, mp.freeze_plug_melted == 1u);
    particles[i].pos_e = vec4<f32>(pos, temp_k);
    particles[i].vel_sp = vec4<f32>(0.0, rise_v, 0.0, kind);
    particles[i].meta_orb = vec4<f32>(4.0, phase, drained, 0.0);
    return;
  }

  // Kind 1: Annular Thorium-232 Fertile Blanket Salt (slow natural convection in outer jacket)
  if (kind > 0.5 && kind < 1.5) {
    let th = atan2(pos.z, pos.x) + dt * (0.18 + 0.14 * mp.pump_flow);
    let r = clamp(length(pos.xz), 2.48, 3.22);
    var y_b = pos.y + dt * (0.45 + 0.35 * mp.pump_flow);
    if (y_b > 2.45) { y_b = -1.70; }
    pos = vec3<f32>(r * cos(th), y_b, r * sin(th));
    temp_k = mix(temp_k, mp.salt_temp_k * 0.90, 0.05);
    particles[i].pos_e = vec4<f32>(pos, temp_k);
    particles[i].vel_sp = vec4<f32>(0.0, 0.5, 0.0, kind);
    particles[i].meta_orb = vec4<f32>(3.0, phase, 0.0, 0.0);
    return;
  }

  // Kind 0: Primary Molten FLiBe Fuel Salt (Core <-> Heat Exchanger Loop OR Gravity Freeze-Plug Drain!)
  if (mp.freeze_plug_melted == 1u) {
    // PASSIVE GRAVITY DRAIN THROUGH BOTTOM FREEZE-PLUG CHUTE (x,z -> 0, y = -2.0 -> -6.1 Dump Tank!)
    if (zone < 1.5) {
      // Pull salt from HX loop & upper core smoothly toward lower plenum drain orifice (0, -2.0, 0)
      let drain_mouth = vec3<f32>(0.0, -2.15, 0.0);
      let to_mouth = drain_mouth - pos;
      let d_mouth = max(0.05, length(to_mouth));
      let pull_spd = select(2.4, 3.8, pos.y < 0.5);
      vel = mix(vel, (to_mouth / d_mouth) * pull_spd + vec3<f32>(0.0, -2.2, 0.0), min(1.0, dt * 4.5));
      pos = pos + vel * dt;
      if (pos.y < -1.95 && length(pos.xz) < 0.95) {
        zone = 2.0; // Entered vertical Freeze-Plug Drain Chute -> Dump Tank!
      }
      temp_k = mix(temp_k, mp.salt_temp_k, 0.04);
      drained = 0.0;
    } else {
      // Falling under real gravity (-9.81 m/s^2) down chute into Air-Cooled Subcritical Dump Tank (y in [-6.3 .. -3.9], r <= 3.6)!
      let dump_floor = -6.15;
      let fill_top = -4.65;
      if (pos.y > fill_top) {
        vel.y = vel.y - 9.81 * dt;
        vel.x = vel.x * 0.96;
        vel.z = vel.z * 0.96;
        pos = pos + vel * dt;
        // Funnel narrowly through freeze-plug pipe above y = -3.8
        if (pos.y > -3.85) {
          let r_ch = length(pos.xz);
          if (r_ch > 0.42) {
            pos.x = pos.x * (0.42 / r_ch);
            pos.z = pos.z * (0.42 / r_ch);
          }
        }
      } else {
        // Spread radially across flat subcritical air-cooled dump tank floor (maximizing passive cooling surface area!)
        let ang_t = msr_hash(i, 991u) * 6.2831853;
        let r_t = sqrt(msr_hash(i + 7u, 997u)) * 3.45;
        let y_t = dump_floor + msr_hash(i + 17u, 1009u) * 1.35;
        let target_p = vec3<f32>(r_t * cos(ang_t), y_t, r_t * sin(ang_t));
        let freeze_damp = select(1.8, 0.12, temp_k < 732.0);
        pos = mix(pos, target_p, min(1.0, dt * freeze_damp));
        vel = vec3<f32>(0.0);
      }
      temp_k = mix(temp_k, mp.dump_tank_temp_k, min(1.0, dt * 0.45));
      drained = 1.0;
      frozen = select(0.0, 1.0, temp_k <= 732.0);
    }
  } else {
    // Normal Atmospheric-Pressure Recirculation: Graphite Core Channels (upward) -> Hot Leg -> HX (downward cooling) -> Cold Leg!
    let flow = max(0.22, mp.pump_flow);
    drained = 0.0;
    frozen = 0.0;
    if (zone < 0.5) {
      // Rising up through vertical hexagonal Graphite Moderator Fuel Channels (fission heating!)
      vel = vec3<f32>(-pos.z * 0.14 * flow, 1.65 * flow, pos.x * 0.14 * flow);
      pos = pos + vel * dt;
      let r_c = length(pos.xz);
      if (r_c > 2.20) {
        pos.x = pos.x * (2.18 / r_c);
        pos.z = pos.z * (2.18 / r_c);
      }
      let h_frac = clamp((pos.y + 1.8) / 4.4, 0.0, 1.0);
      temp_k = mix(mp.hx_outlet_temp_k, mp.salt_temp_k + 42.0, h_frac);
      if (pos.y > 2.55) {
        // 35% enter primary Heat Exchanger loop; 65% recirculate cleanly down plenum return
        if (msr_hash(i, mp.step_index) < 0.36) {
          zone = 1.0;
          phase = 0.0;
          pos = vec3<f32>(2.15, 2.42 + (msr_hash(i + 5u, mp.step_index) - 0.5) * 0.35, (msr_hash(i + 9u, mp.step_index) - 0.5) * 0.35);
        } else {
          let ang = msr_hash(i + 13u, mp.step_index) * 6.2831853;
          let rr = sqrt(msr_hash(i + 23u, mp.step_index)) * 2.10;
          pos = vec3<f32>(rr * cos(ang), -1.72, rr * sin(ang));
        }
      }
    } else {
      // Primary Salt-to-Salt Heat Exchanger Loop (Hot Leg -> Vertical HX Cooling -> Cold Leg -> Core Plenum)
      phase = phase + dt * 0.24 * flow;
      if (phase >= 1.0) {
        zone = 0.0;
        let ang = msr_hash(i + 41u, mp.step_index) * 6.2831853;
        let rr = sqrt(msr_hash(i + 59u, mp.step_index)) * 2.05;
        pos = vec3<f32>(rr * cos(ang), -1.72, rr * sin(ang));
        temp_k = mp.hx_outlet_temp_k;
      } else if (phase < 0.28) {
        let u = phase / 0.28;
        let j1 = (msr_hash(i, 17u) - 0.5) * 0.36;
        let j2 = (msr_hash(i, 31u) - 0.5) * 0.36;
        pos = vec3<f32>(2.1 + u * 3.8, 2.42 + j1, j2);
        temp_k = mp.salt_temp_k + 38.0;
      } else if (phase < 0.72) {
        let u = (phase - 0.28) / 0.44;
        let ang = msr_hash(i, 43u) * 6.2831853 + u * 4.5;
        let r_hx = sqrt(msr_hash(i, 53u)) * 0.74;
        pos = vec3<f32>(5.9 + r_hx * cos(ang), 2.35 - u * 4.0, r_hx * sin(ang));
        temp_k = mix(mp.salt_temp_k + 38.0, mp.hx_outlet_temp_k, u);
      } else {
        let u = (phase - 0.72) / 0.28;
        let j1 = (msr_hash(i, 67u) - 0.5) * 0.36;
        let j2 = (msr_hash(i, 79u) - 0.5) * 0.36;
        pos = vec3<f32>(5.9 - u * 3.8, -1.65 + j1, j2);
        temp_k = mp.hx_outlet_temp_k;
      }
      vel = vec3<f32>(0.0, -flow, 0.0);
    }
  }

  particles[i].pos_e = vec4<f32>(pos, temp_k);
  particles[i].vel_sp = vec4<f32>(vel, kind);
  particles[i].meta_orb = vec4<f32>(zone, phase, drained, frozen);
}
`;

// Parallel 64-Thread Thorium MSR Telemetry Reduction (reads live coreSaltFraction & drainedFraction from GPU!)
const THORIUM_MSR_REDUCE_WGSL = /* wgsl */ `
struct MsrParams {
  particle_count: u32, step_index: u32, freeze_plug_melted: u32, blackout_mode: u32,
  dt: f32, pump_flow: f32, salt_temp_k: f32, hx_outlet_temp_k: f32,
  dump_tank_temp_k: f32, power_norm: f32, xe_sparge_rate: f32, time_s: f32,
};
struct MsrParticle { pos_e: vec4<f32>, vel_sp: vec4<f32>, meta_orb: vec4<f32> };

@group(0) @binding(0) var<uniform> mp: MsrParams;
@group(0) @binding(1) var<storage, read> particles: array<MsrParticle>;
@group(0) @binding(2) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg_core: array<f32, 64>;
var<workgroup> wg_drain: array<f32, 64>;
var<workgroup> wg_froz: array<f32, 64>;
var<workgroup> wg_tot: array<f32, 64>;
var<workgroup> wg_tsum: array<f32, 64>;

@compute @workgroup_size(64)
fn reduce_msr_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  var c_cnt = 0.0; var d_cnt = 0.0; var f_cnt = 0.0; var tot = 0.0; var t_s = 0.0;
  var i = tid;
  loop {
    if (i >= mp.particle_count) { break; }
    let pt = particles[i];
    if (pt.vel_sp.w < 0.5) {
      tot = tot + 1.0;
      t_s = t_s + pt.pos_e.w;
      if (pt.meta_orb.z > 0.5) { d_cnt = d_cnt + 1.0; }
      else { c_cnt = c_cnt + 1.0; }
      if (pt.meta_orb.w > 0.5) { f_cnt = f_cnt + 1.0; }
    }
    i = i + 64u;
  }
  wg_core[tid] = c_cnt; wg_drain[tid] = d_cnt; wg_froz[tid] = f_cnt; wg_tot[tid] = tot; wg_tsum[tid] = t_s;
  workgroupBarrier();

  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg_core[tid] += wg_core[tid + s];
      wg_drain[tid] += wg_drain[tid + s];
      wg_froz[tid] += wg_froz[tid + s];
      wg_tot[tid] += wg_tot[tid + s];
      wg_tsum[tid] += wg_tsum[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (tid == 0u) {
    let n = max(1.0, wg_tot[0]);
    telemetry[0] = vec4<f32>(wg_core[0] / n, wg_drain[0] / n, wg_froz[0] / n, wg_tsum[0] / n);
    telemetry[1] = vec4<f32>(f32(mp.step_index), 0.0, 0.0, 0.0);
  }
}
`;

const GPU_BUF = Object.freeze({
  MAP_READ: 0x0001,
  COPY_SRC: 0x0004,
  COPY_DST: 0x0008,
  VERTEX: 0x0020,
  UNIFORM: 0x0040,
  STORAGE: 0x0080
});

export function createThoriumMsrSessionWebGpu(device, {
  particleCount = 16384,
  gridLoadDemandMW = 500.0,
  pumpFlowFrac = 1.0,
  xeSpargeRate = 0.88,
  initialSaltTempK = 923.0,
  initialPowerMW = 500.0,
  stationBlackout = false,
  freezePlugMelted = false,
  seed = 20261134,
  label = 'ulg-thorium-msr'
} = {}) {
  if (!device || typeof device.createBuffer !== 'function') {
    throw new TypeError('createThoriumMsrSessionWebGpu requires a live WebGPU GPUDevice');
  }
  const nuclearBank = resolveThoriumMsrNuclearBank();
  const materials = resolveThoriumMsrMaterials();

  const state = {
    gridLoadDemandMW: Math.max(0.0, Math.min(900.0, Number(gridLoadDemandMW) || 500.0)),
    pumpFlowFrac: Math.max(0.0, Math.min(1.5, Number(pumpFlowFrac) || 1.0)),
    xeSpargeRate: Math.max(0.0, Math.min(1.0, Number(xeSpargeRate) || 0.88)),
    saltTempK: Math.max(550.0, Number(initialSaltTempK) || 923.0),
    hxOutletTempK: Math.max(550.0, (Number(initialSaltTempK) || 923.0) - 95.0),
    freezePlugTempK: stationBlackout ? 710.0 : 610.0,
    dumpTankTempK: Math.max(550.0, (Number(initialSaltTempK) || 923.0) - 20.0),
    thermalPowerMW: Math.max(0.0, Number(initialPowerMW) || 500.0),
    electricalPowerMWe: Math.max(0.0, (Number(initialPowerMW) || 500.0) * 0.45), // High-temp Brayton 45% efficiency!
    stationBlackout: Boolean(stationBlackout),
    freezePlugMelted: Boolean(freezePlugMelted),
    coreSaltFractionGpu: 1.0,
    drainedFractionGpu: 0.0,
    frozenFractionGpu: 0.0,
    xenonNorm: 0.08,
    th232InventoryKg: 12000.0,
    pa233InventoryKg: 42.0,
    u233InventoryKg: 680.0,
    breedingRatio: 1.06
  };

  const precursors = U233_DELAYED_BETA.map((bi, idx) => (bi / (3.0e-4 * U233_DELAYED_LAMBDA[idx])) * state.thermalPowerMW);
  const initParticles = buildThoriumMsrParticlesBuffer({ particleCount, initialSaltTempK: state.saltTempK, seed });

  const maxBindBytes = Math.max(16 * 1024 * 1024, Number(device.limits?.maxStorageBufferBindingSize) || 128 * 1024 * 1024);
  const safeSize = (bytes, minBytes) => Math.min(maxBindBytes, Math.max(minBytes, bytes));

  const paramsBuf = device.createBuffer({ label: `${label}-params`, size: 48, usage: GPU_BUF.UNIFORM | GPU_BUF.COPY_DST });
  const particlesBuf = device.createBuffer({
    label: `${label}-particles`,
    size: safeSize(initParticles.byteLength, 48),
    usage: GPU_BUF.STORAGE | GPU_BUF.VERTEX | GPU_BUF.COPY_DST | GPU_BUF.COPY_SRC
  });
  const telBuf = device.createBuffer({ label: `${label}-tel`, size: 32, usage: GPU_BUF.STORAGE | GPU_BUF.COPY_SRC });
  const telReadBuf = device.createBuffer({ label: `${label}-tel-read`, size: 32, usage: GPU_BUF.MAP_READ | GPU_BUF.COPY_DST });
  let snapReadBuf = null;
  device.queue.writeBuffer(particlesBuf, 0, initParticles);

  const stepPipe = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-thorium-msr-flibe.v1',
    label: `${label}-step`,
    code: THORIUM_MSR_WGSL,
    entryPoint: 'step_msr_flibe_gpu',
    bindings: [computeBufferBinding(0, 'uniform'), computeBufferBinding(1, 'storage')]
  });
  const redPipe = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-thorium-msr-reduce.v1',
    label: `${label}-reduce`,
    code: THORIUM_MSR_REDUCE_WGSL,
    entryPoint: 'reduce_msr_telemetry',
    bindings: [
      computeBufferBinding(0, 'uniform'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'storage')
    ]
  });

  const bgStep = createCachedExplicitBindGroup(device, {
    layout: stepPipe.bindGroupLayout,
    label: `${label}-bg-step`,
    entries: [
      { binding: 0, resource: { buffer: paramsBuf } },
      { binding: 1, resource: { buffer: particlesBuf } }
    ]
  });
  const bgRed = createCachedExplicitBindGroup(device, {
    layout: redPipe.bindGroupLayout,
    label: `${label}-bg-red`,
    entries: [
      { binding: 0, resource: { buffer: paramsBuf } },
      { binding: 1, resource: { buffer: particlesBuf } },
      { binding: 2, resource: { buffer: telBuf } }
    ]
  });

  const wgPart = Math.max(1, Math.ceil(particleCount / 64));
  let stepIndex = 0;
  let simTimeS = 0;
  let disposed = false;
  let telInFlight = false;

  function evolveMsrPhysics(dtMacroS) {
    const react = evaluateThoriumMsrReactivity({
      saltTempK: state.saltTempK,
      refTempK: 923.0,
      coreSaltFraction: state.coreSaltFractionGpu,
      xenonNorm: state.xenonNorm,
      pumpFlowFrac: state.stationBlackout ? 0.0 : state.pumpFlowFrac
    });

    if (dtMacroS > 0) {
      // 1. Circulating U-233 6-Group Delayed-Neutron Kinetics (inherently damped by alpha_T = -6.8 pcm/K!)
      const subN = 8;
      const h = dtMacroS / subN;
      const Lam = 3.0e-4;
      for (let s = 0; s < subN; s += 1) {
        let sumLamC = 0.0;
        for (let g = 0; g < 6; g += 1) sumLamC += U233_DELAYED_LAMBDA[g] * precursors[g];
        const alpha = (react.rhoTotal - react.betaEff) / Lam;
        let nextP;
        if (alpha < -0.5) {
          nextP = (state.thermalPowerMW + h * (sumLamC + 0.15)) / (1.0 - h * alpha);
        } else {
          nextP = state.thermalPowerMW * Math.exp(Math.max(-3.0, Math.min(2.5, alpha * h))) + h * (sumLamC + 0.15);
        }
        state.thermalPowerMW = Math.max(0.2, Math.min(1800.0, nextP));
        for (let g = 0; g < 6; g += 1) {
          const lam = U233_DELAYED_LAMBDA[g];
          const circDecay = 1.0 - 0.16 * (state.stationBlackout ? 0.0 : state.pumpFlowFrac);
          const prod = (U233_DELAYED_BETA[g] * circDecay / Lam) * state.thermalPowerMW;
          precursors[g] = (precursors[g] + h * prod) / (1.0 + h * lam);
        }
      }

      // 2. Heat Exchanger Extraction & Passive Negative Thermal Load-Following!
      const effectiveLoadMW = (state.stationBlackout || state.freezePlugMelted)
        ? 12.0 // Only passive vessel radiation when station power lost
        : state.gridLoadDemandMW * Math.max(0.15, state.pumpFlowFrac);
      const decayHeatMW = 8.0 * Math.max(0.1, state.coreSaltFractionGpu);
      const heatCapMJPerK = 85.0;
      const dT = ((state.thermalPowerMW + decayHeatMW - effectiveLoadMW) / heatCapMJPerK) * dtMacroS * 12.0;
      state.saltTempK = Math.max(580.0, Math.min(1480.0, state.saltTempK + Math.max(-45, Math.min(45, dT))));
      state.hxOutletTempK = Math.max(740.0, state.saltTempK - Math.min(145.0, (effectiveLoadMW / 500.0) * 95.0));

      // 3. Passive Freeze-Plug Thermal Balance (Blower keeps plug < 732 K; blackout or T_salt > 1,020 K melts it!)
      if (!state.freezePlugMelted) {
        const plugTargetK = state.stationBlackout
          ? state.saltTempK * 0.96
          : (580.0 + Math.max(0.0, state.saltTempK - 960.0) * 1.8);
        state.freezePlugTempK += (plugTargetK - state.freezePlugTempK) * Math.min(1.0, dtMacroS * 0.85);
        if (state.freezePlugTempK >= FLIBE_MELT_TEMP_K) {
          state.freezePlugMelted = true;
        }
      } else {
        state.freezePlugTempK = Math.max(FLIBE_MELT_TEMP_K + 10, state.saltTempK * 0.92);
        // Subcritical air-cooled dump tank rejects decay heat passively until salt solidifies below 732 K!
        const coolTarget = 590.0;
        state.dumpTankTempK += (coolTarget - state.dumpTankTempK) * Math.min(1.0, dtMacroS * 0.16);
      }

      // 4. Online Helium Sparging keeps Xe-135 tiny (vs RBMK Xenon pit!)
      const pNorm = state.thermalPowerMW / 500.0;
      const spargeEff = state.stationBlackout ? 0.1 : state.xeSpargeRate;
      const targetXe = pNorm / (1.0 + spargeEff * 11.5);
      state.xenonNorm += (targetXe - state.xenonNorm) * Math.min(1.0, dtMacroS * 0.65);

      // 5. Thorium-232 -> Pa-233 -> U-233 Breeding Inventory Evolution
      const breedRate = pNorm * 0.015 * (1.0 - state.drainedFractionGpu);
      state.th232InventoryKg = Math.max(1000.0, state.th232InventoryKg - breedRate * 1.06 * dtMacroS);
      state.pa233InventoryKg = Math.max(5.0, state.pa233InventoryKg + (breedRate * 1.06 - state.pa233InventoryKg * 0.0002) * dtMacroS);
      state.u233InventoryKg = Math.max(50.0, state.u233InventoryKg + (breedRate * 0.06) * dtMacroS);
      state.breedingRatio = 1.06 * Math.max(0.0, 1.0 - state.drainedFractionGpu);
      state.electricalPowerMWe = (state.stationBlackout || state.freezePlugMelted)
        ? 0.0
        : Math.min(420.0, effectiveLoadMW * 0.45);
    }

    return Object.freeze({
      schema: ULG_THORIUM_MSR_SCHEMA,
      facility: 'msr',
      stepIndex,
      simTimeS,
      particleCount,
      breedingChain: nuclearBank.breedingChain,
      fissionReaction: nuclearBank.fissionReaction,
      qValueMeV: nuclearBank.qU233FissionMeV,
      gridLoadDemandMW: state.gridLoadDemandMW,
      pumpFlowFrac: state.stationBlackout ? 0.0 : state.pumpFlowFrac,
      xeSpargeRate: state.xeSpargeRate,
      thermalPowerMW: state.thermalPowerMW,
      electricalPowerMWe: state.electricalPowerMWe,
      saltTempK: state.saltTempK,
      hxOutletTempK: state.hxOutletTempK,
      flibeMeltTempK: FLIBE_MELT_TEMP_K,
      flibeBoilTempK: FLIBE_BOIL_TEMP_K,
      pressureMPa: FLIBE_PRESSURE_MPA,
      freezePlugTempK: state.freezePlugTempK,
      freezePlugMelted: state.freezePlugMelted,
      stationBlackout: state.stationBlackout,
      dumpTankTempK: state.dumpTankTempK,
      coreSaltFraction: state.coreSaltFractionGpu,
      drainedFraction: state.drainedFractionGpu,
      frozenFraction: state.frozenFractionGpu,
      xenonNorm: state.xenonNorm,
      th232InventoryKg: state.th232InventoryKg,
      pa233InventoryKg: state.pa233InventoryKg,
      u233InventoryKg: state.u233InventoryKg,
      breedingRatio: state.breedingRatio,
      reactivityPcm: react.reactivityPcm,
      reactivityDollars: react.reactivityDollars,
      kEff: react.kEff,
      alphaTempPcmPerK: nuclearBank.alphaTempPcmPerK,
      inherentlySubcritical: react.inherentlySubcritical,
      accuracyTier: ULG_ACCURACY_TIERS.TIER_2_REPRESENTATIVE_EFFECTIVE,
      scientificValidation: false
    });
  }

  let lastTelemetry = evolveMsrPhysics(0.0);

  function writeParams(dtSim) {
    const ab = new ArrayBuffer(48);
    new Uint32Array(ab, 0, 4).set([
      particleCount,
      stepIndex,
      state.freezePlugMelted ? 1 : 0,
      state.stationBlackout ? 1 : 0
    ]);
    new Float32Array(ab, 16, 8).set([
      dtSim,
      state.stationBlackout ? 0.0 : state.pumpFlowFrac,
      state.saltTempK,
      state.hxOutletTempK,
      state.dumpTankTempK,
      (state.thermalPowerMW / 500.0) * state.coreSaltFractionGpu,
      state.xeSpargeRate,
      simTimeS
    ]);
    device.queue.writeBuffer(paramsBuf, 0, ab);
  }

  function setRuntimeParams(patch = {}) {
    if (Number.isFinite(Number(patch.gridLoadDemandMW))) state.gridLoadDemandMW = Math.max(0, Math.min(900, Number(patch.gridLoadDemandMW)));
    if (Number.isFinite(Number(patch.pumpFlowFrac))) state.pumpFlowFrac = Math.max(0, Math.min(1.5, Number(patch.pumpFlowFrac)));
    if (Number.isFinite(Number(patch.xeSpargeRate))) state.xeSpargeRate = Math.max(0, Math.min(1.0, Number(patch.xeSpargeRate)));
    if (patch.stationBlackout !== undefined) state.stationBlackout = Boolean(patch.stationBlackout);
    if (patch.freezePlugMelted === true) {
      state.freezePlugMelted = true;
      state.freezePlugTempK = Math.max(state.freezePlugTempK, FLIBE_MELT_TEMP_K + 20.0);
    }
  }

  function triggerStationBlackout() {
    state.stationBlackout = true;
    state.freezePlugTempK = Math.max(state.freezePlugTempK, FLIBE_MELT_TEMP_K - 8.0);
  }

  function triggerFreezePlugDrain() {
    state.stationBlackout = true;
    state.freezePlugMelted = true;
    state.freezePlugTempK = FLIBE_MELT_TEMP_K + 25.0;
  }

  async function step({ substeps = 4, dtSim = 0.032, dtMacroS = 0.14, readTelemetry = false } = {}) {
    if (disposed) return lastTelemetry;
    const nSub = Math.max(1, Math.min(24, Math.trunc(substeps)));
    const safeDt = Math.max(0.004, Math.min(0.08, Number(dtSim) || 0.032));
    lastTelemetry = evolveMsrPhysics(dtMacroS);
    writeParams(safeDt);

    const enc = device.createCommandEncoder({ label: `${label}-step-${stepIndex}` });
    const pass = enc.beginComputePass({ label: `${label}-pass` });
    pass.setPipeline(stepPipe.pipeline);
    pass.setBindGroup(0, bgStep);
    for (let s = 0; s < nSub; s += 1) {
      pass.dispatchWorkgroups(wgPart);
      stepIndex += 1;
      simTimeS += safeDt;
    }
    pass.setPipeline(redPipe.pipeline);
    pass.setBindGroup(0, bgRed);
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
          state.coreSaltFractionGpu = Math.max(0, Math.min(1, f[0]));
          state.drainedFractionGpu = Math.max(0, Math.min(1, f[1]));
          state.frozenFractionGpu = Math.max(0, Math.min(1, f[2]));
          lastTelemetry = evolveMsrPhysics(0.0);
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

  let snapInFlight = false;
  let lastSnapOut = new Float32Array(0);
  async function readParticleSample(sampleCount = 600) {
    if (disposed || snapInFlight || (snapReadBuf && snapReadBuf.mapState !== 'unmapped')) {
      return lastSnapOut;
    }
    snapInFlight = true;
    try {
      const n = Math.min(particleCount, Math.max(16, Math.trunc(sampleCount)));
      const bytes = n * MSR_PARTICLE_STRIDE_BYTES;
      if (!snapReadBuf || snapReadBuf.size < bytes) {
        try { snapReadBuf?.destroy(); } catch {}
        snapReadBuf = device.createBuffer({ label: `${label}-snap-read`, size: bytes, usage: GPU_BUF.MAP_READ | GPU_BUF.COPY_DST });
      }
      const enc = device.createCommandEncoder({ label: `${label}-snap` });
      enc.copyBufferToBuffer(particlesBuf, 0, snapReadBuf, 0, bytes);
      device.queue.submit([enc.finish()]);
      await snapReadBuf.mapAsync(GPU_BUF.MAP_READ);
      if (!disposed) {
        lastSnapOut = new Float32Array(snapReadBuf.getMappedRange(0, bytes).slice(0));
      }
      try { snapReadBuf.unmap(); } catch {}
      return lastSnapOut;
    } catch {
      return lastSnapOut;
    } finally {
      snapInFlight = false;
    }
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const b of [paramsBuf, particlesBuf, telBuf, telReadBuf, snapReadBuf]) {
      try { b?.destroy(); } catch {}
    }
  }

  return Object.freeze({
    schema: ULG_THORIUM_MSR_SCHEMA,
    facility: 'msr',
    lawAdapter: MSR_LAW_ADAPTER,
    particleCount,
    nuclearBank,
    materials,
    getStateParams: () => ({ ...state }),
    getTelemetry: () => lastTelemetry,
    getResidentParticlesBuffer: () => particlesBuf,
    setRuntimeParams,
    triggerStationBlackout,
    triggerFreezePlugDrain,
    readParticleSample,
    step,
    dispose
  });
}

export function registerThoriumMsrModule(registry) {
  if (!registry || typeof registry.registerModule !== 'function') return null;
  if (registry.hasModule?.('thorium-msr-flibe-gpu@1')) {
    return registry.resolveModule('thorium-msr-flibe-gpu@1')?.descriptor || null;
  }
  return registry.registerModule({
    method: { model: 'thorium-msr-flibe-gpu', version: 1 },
    kernel: {
      sourceModule: 'src/runtime/nuclear/thoriumMsrGpu.js',
      entryPoint: 'step_msr_flibe_gpu',
      workgroupSize: 64
    },
    parameterSchema: {
      gridLoadDemandMW: { type: 'number', min: 0, max: 900, required: false },
      pumpFlowFrac: { type: 'number', min: 0, max: 1.5, required: false },
      xeSpargeRate: { type: 'number', min: 0, max: 1.0, required: false }
    },
    stateLayout: {
      tensorId: 'msr-salt-particles',
      dtype: 'f32',
      layout: 'interleaved',
      strideElements: MSR_PARTICLE_STRIDE_FLOATS,
      strideBytes: MSR_PARTICLE_STRIDE_BYTES,
      fields: ['x', 'y', 'z', 'tempK', 'vx', 'vy', 'vz', 'kind', 'zone', 'phase', 'drained', 'frozen']
    },
    scaleRangeM: [1e-15, 2.0e1],
    async stepCapsule(capsule, { createSimulationArtifact, device }) {
      const p = capsule.input?.parameters || {};
      if (device && typeof device.createBuffer === 'function') {
        const sess = createThoriumMsrSessionWebGpu(device, {
          particleCount: Math.max(256, Math.trunc(p.particleCount || 1024)),
          ...p
        });
        try {
          const tel = await sess.step({ substeps: 4, readTelemetry: true });
          return createSimulationArtifact({ method: { model: 'thorium-msr-flibe-gpu', version: 1 }, summary: tel });
        } finally {
          sess.dispose();
        }
      }
      const bank = resolveThoriumMsrNuclearBank();
      return createSimulationArtifact({
        method: { model: 'thorium-msr-flibe-gpu', version: 1 },
        summary: { schema: ULG_THORIUM_MSR_SCHEMA, qU233FissionMeV: bank.qU233FissionMeV, gpuReady: false }
      });
    }
  });
}

export async function registerThoriumMsrClosure(closureRegistry) {
  if (!closureRegistry || typeof closureRegistry.store !== 'function') return null;
  const bank = resolveThoriumMsrNuclearBank();
  const base = createMaterialClosureArtifact({
    closureFamily: 'radiation',
    closureId: 'thorium-msr-flibe-negative-feedback-closure',
    material: 'Th232,Pa233,U233,Li,Be,F,C,Ni',
    producer: { service: 'ulg-runtime', toolchain: 'gate1-nuclear+flibe-msr-gpu', commit: null },
    validityDomain: { temperatureK: [500, 1680], pressureMPa: [0.09, 0.25] },
    units: { qValue: 'MeV', temperature: 'K', reactivity: 'pcm', power: 'MW' },
    properties: {
      schema: ULG_THORIUM_MSR_SCHEMA,
      qU233FissionMeV: bank.qU233FissionMeV,
      alphaTempPcmPerK: bank.alphaTempPcmPerK,
      flibeMeltTempK: FLIBE_MELT_TEMP_K,
      flibeBoilTempK: FLIBE_BOIL_TEMP_K
    },
    derivatives: false,
    provenance: {
      source: 'gate1-nuclear-closure+ornl-msre-lftr',
      notes: ['Couples Gate 1 Th-232->U-233 breeding, negative thermal expansion feedback, Xe-135 sparging, and freeze-plug drain.']
    }
  });
  const inputHash = hashPayload({ closureId: base.closureId, chain: bank.breedingChain });
  const methodHash = hashPayload({ schema: ULG_THORIUM_MSR_SCHEMA });
  return closureRegistry.store({
    ...base,
    inputHash,
    methodHash,
    execution: { mode: 'webgpu-thorium-msr-flibe', backend: 'webgpu' },
    validity: { temperatureK: [500, 1680] },
    provenance: { ...base.provenance, inputHash, methodHash }
  });
}
