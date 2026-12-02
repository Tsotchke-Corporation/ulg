// Declarative Pure-SI Assembly 5: Wendelstein 7-X / HELIAS 5-B / LHD 3D Helical Stellarator
// (`src/runtime/unified/assemblies/stellaratorAssembly.js`).
//
// ZERO I_p plasma current disruptions, ZERO 0D ISS04 thermostat clocks, ZERO host B-threshold hacks!
// Built purely on ULG's Unified First-Principles GPU Substrate:
//   - ONE `SpatialWorld` (`ActiveGrid3D` 16x12x16 with real N_p=5 or N_p=10 twisted 3D helical B-field!)
//   - Operator 4 (`unifiedMhdPlasmaEmGpu` + `createCoupledScEddyCircuit`): Coupled modular NbTi coils
//     + 3D Dedner GLM resistive induction + conservative anisotropic Braginskii with continuous GPU `1/B^2`
//     transport + 3-fuel Bosch-Hale (D-T / D-D / D-3He) + substepped RK2 guiding-center alphas (I_p === 0 MA!)
//   - Operator 2 (`unifiedStructuralFsiGpu`): Twisted 3D 45 mm `316LN` stellarator vacuum vessel shell!

import { createSpatialWorldGpu } from '../spatialWorldGpu.js';
import { createUnifiedLawGraph } from '../unifiedLawGraph.js';
import {
  createCoupledScEddyCircuit,
  createUnifiedMhdPlasmaEmOperator
} from '../operators/unifiedMhdPlasmaEmGpu.js';
import {
  compileUnifiedShellAssembly,
  createUnifiedStructuralFsiOperator
} from '../operators/unifiedStructuralFsiGpu.js';
import { UNIFIED_MAT_IDS } from '../materialClosureBank.js';
import {
  UNIFIED_TRACER_BYTES,
  UNIFIED_TRACER_FLOATS,
  GPU_BUFFER_USAGE
} from '../unifiedAbi.js';

function resolveFuelMode(fuel) {
  const s = String(fuel || 'DT').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (s === 'DD') return 1;
  if (s === 'DHE3' || s === 'D3HE') return 2;
  return 0;
}

function buildTwistedStellaratorShellSpec({
  majorRM = 5.5, minorRM = 0.95, kappa = 1.85, fieldPeriods = 5,
  thicknessM = 0.045, nPhi = 48, nPol = 16, matId = '316LN', initTempK = 410.0
} = {}) {
  const positions = [];
  const bcFlags = [];
  const triangles = [];
  for (let ip = 0; ip < nPhi; ip += 1) {
    const phi = (ip / nPhi) * Math.PI * 2;
    const twist = 0.5 * fieldPeriods * phi;
    const ct = Math.cos(twist), st = Math.sin(twist);
    const cp = Math.cos(phi), sp = Math.sin(phi);
    for (let it = 0; it < nPol; it += 1) {
      const th = (it / nPol) * Math.PI * 2;
      const u = minorRM * Math.cos(th);
      const v = minorRM * kappa * Math.sin(th);
      const dr = u * ct - v * st;
      const dy = u * st + v * ct;
      const r = majorRM + dr;
      positions.push([r * cp, dy, r * sp]);
      bcFlags.push((it === 0 || it === Math.floor(nPol / 2)) ? 1 : 0);
    }
  }
  const seamShift = (fieldPeriods % 2 === 1) ? Math.floor(nPol / 2) : 0;
  const idx = (ip, it) => (ip >= nPhi
    ? ((it + seamShift) % nPol)
    : (ip * nPol + (it % nPol)));
  for (let ip = 0; ip < nPhi; ip += 1) {
    for (let it = 0; it < nPol; it += 1) {
      const n00 = idx(ip, it), n10 = idx(ip + 1, it), n11 = idx(ip + 1, it + 1), n01 = idx(ip, it + 1);
      triangles.push({ n: [n00, n11, n10], matId, role: 0, thicknessM, tRefK: initTempK, initTempK });
      triangles.push({ n: [n00, n01, n11], matId, role: 0, thicknessM, tRefK: initTempK, initTempK });
    }
  }
  return { positions, bcFlags, triangles };
}

export function createStellaratorUnifiedAssembly(device, options = {}) {
  const params = {
    fuel: options.fuel || 'DT',
    majorRadiusM: Number.isFinite(options.majorRadiusM) ? options.majorRadiusM : 5.5,
    minorRadiusM: Number.isFinite(options.minorRadiusM) ? options.minorRadiusM : 0.85,
    elongationKappa: Number.isFinite(options.elongationKappa) ? options.elongationKappa : 1.90,
    fieldPeriods: Math.max(2, Math.trunc(Number(options.fieldPeriods) || 5)),
    iotaEdge: Number.isFinite(options.iotaEdge) ? options.iotaEdge : 0.96,
    toroidalFieldB0T: Number.isFinite(options.toroidalFieldB0T) ? options.toroidalFieldB0T : 3.0,
    effectiveRippleEps: Number.isFinite(options.effectiveRippleEps) ? options.effectiveRippleEps : 0.008,
    electronDensity1e20: Number.isFinite(options.electronDensity1e20) ? options.electronDensity1e20 : 1.4,
    auxHeatingMW: Number.isFinite(options.auxHeatingMW) ? options.auxHeatingMW : 26.0,
    initialCoreTempKev: Number.isFinite(options.initialCoreTempKev) ? options.initialCoreTempKev : 10.5,
    cryoCoolPowerFrac: Number.isFinite(options.cryoCoolPowerFrac) ? options.cryoCoolPowerFrac : 1.0,
    quenchCoil0: Boolean(options.quenchCoil0)
  };

  const R0 = params.majorRadiusM;
  const a0 = params.minorRadiusM;
  const kappa = params.elongationKappa;
  const Np = params.fieldPeriods;
  const bInitRefT = Math.max(0.5, params.toroidalFieldB0T || 3.0);
  const iotaInitRef = Math.max(0.1, params.iotaEdge || 0.96);
  const neInit1e20 = Math.max(0.1, params.electronDensity1e20);

  const vesselSpec = buildTwistedStellaratorShellSpec({
    majorRM: R0, minorRM: a0 * 1.18, kappa, fieldPeriods: Np, thicknessM: 0.045
  });
  const shellCompiled = compileUnifiedShellAssembly(vesselSpec);

  const nCoils = Np * 2;
  const coils = [];
  const iNom = params.toroidalFieldB0T > 0.01 ? (params.toroidalFieldB0T * 2 * Math.PI * R0) / (4e-7 * Math.PI * nCoils * 110) : 0;
  for (let k = 0; k < nCoils; k += 1) {
    const phi = (k / nCoils) * Math.PI * 2;
    coils.push({
      name: `MOD-${k}`, turns: 110, radiusM: a0 * 1.8,
      pos: [R0 * Math.cos(phi), 0, R0 * Math.sin(phi)],
      normal: [-Math.sin(phi), 0, Math.cos(phi)],
      currentA: iNom, tcK: 9.2, bc2T: 14.5, jc0AM2: 2.8e9,
      crossSectionM2: 0.032, massKg: 2800,
      tInitK: (k === 0 && params.quenchCoil0) ? 14.0 : 4.2,
      tBathK: 4.2,
      bLocalT: Math.max(0.1, params.toroidalFieldB0T * 1.5),
      rDumpOhm: 2.5
    });
  }
  const scCircuit = createCoupledScEddyCircuit({ coils, smoothingRadiusM: 0.30 });

  const nx = 16, ny = 12, nz = 16;
  const nCells = nx * ny * nz;
  const halfR = R0 + a0 * kappa * 1.35;
  const halfY = a0 * kappa * 1.45;
  const minM = [-halfR, -halfY, -halfR];
  const maxM = [halfR, halfY, halfR];
  const dx = (2 * halfR) / nx, dy = (2 * halfY) / ny, dz = (2 * halfR) / nz;
  const emInit = new Float32Array(nCells * 12);

  for (let iz = 0; iz < nz; iz += 1) {
    for (let iy = 0; iy < ny; iy += 1) {
      for (let ix = 0; ix < nx; ix += 1) {
        const cx = minM[0] + (ix + 0.5) * dx;
        const cy = minM[1] + (iy + 0.5) * dy;
        const cz = minM[2] + (iz + 0.5) * dz;
        const R = Math.max(1.2, Math.hypot(cx, cz));
        const phi = Math.atan2(cz, cx);
        const twist = 0.5 * Np * phi;
        const ct = Math.cos(twist), st = Math.sin(twist);
        const dr = R - R0;
        const uRot = dr * ct + cy * st;
        const vRot = -dr * st + cy * ct;
        const rhoNorm = Math.hypot(uRot / a0, vRot / (a0 * kappa));

        const o = ((iz * ny + iy) * nx + ix) * 12;
        const bPhi = bInitRefT * (R0 / R);
        // Exact 3D flux-surface-tangent helical field (B . grad(psi_3d) === 0 identically at every (R, y, phi)!)
        // Co-rotates with the 0.5*Np twisted elliptical vessel while winding around each surface at iota_edge (I_p === 0!).
        const duDphi = -(params.iotaEdge / kappa) * vRot;
        const dvDphi = (params.iotaEdge * kappa) * uRot;
        const dDrDphi = (duDphi * ct - dvDphi * st) - 0.5 * Np * cy;
        const dYDphi = (duDphi * st + dvDphi * ct) + 0.5 * Np * dr;
        const bR = (bPhi / R) * dDrDphi;
        const bY = (bPhi / R) * dYDphi;
        const eR = [Math.cos(phi), 0, Math.sin(phi)];
        const ePhi = [-Math.sin(phi), 0, Math.cos(phi)];
        emInit[o + 0] = bPhi * ePhi[0] + bR * eR[0];
        emInit[o + 1] = bY;
        emInit[o + 2] = bPhi * ePhi[2] + bR * eR[2];
        emInit[o + 3] = 0.0;

        const inCore = rhoNorm < 1.05;
        const prof = inCore ? Math.pow(Math.max(0, 1.0 - rhoNorm * rhoNorm), 0.5) : 0.0;
        const tEv = params.initialCoreTempKev * 1e3;
        emInit[o + 8] = inCore ? (160.0 + tEv * prof) : 15.0;
        emInit[o + 9] = inCore ? (160.0 + tEv * prof) : 15.0;
        emInit[o + 10] = inCore ? (neInit1e20 * 1e20 * (0.25 + 0.75 * prof)) : 1e16;
        emInit[o + 11] = 0.0;
      }
    }
  }

  const tracerCount = 512;
  const tracerInit = new Float32Array(tracerCount * 8);
  const vAlpha352 = Math.sqrt((2.0 * 3.52e6 * 1.602176634e-19) / 6.644657e-27);
  for (let i = 0; i < tracerCount; i += 1) {
    const phi = (i / tracerCount) * Math.PI * 2;
    const th = (i * 2.39996) % (Math.PI * 2);
    const twist = 0.5 * Np * phi;
    const rr = a0 * 0.42 * Math.sqrt((i % 89) / 89);
    const u = rr * Math.cos(th), v = rr * kappa * Math.sin(th);
    const dr = u * Math.cos(twist) - v * Math.sin(twist);
    const dy = u * Math.sin(twist) + v * Math.cos(twist);
    const o = i * 8;
    const cosPitch = (((i * 37) % 63) / 31.0) - 1.0;
    tracerInit[o + 0] = (R0 + dr) * Math.cos(phi);
    tracerInit[o + 1] = dy;
    tracerInit[o + 2] = (R0 + dr) * Math.sin(phi);
    tracerInit[o + 3] = 3520.0;
    tracerInit[o + 4] = vAlpha352 * Math.max(-0.96, Math.min(0.96, cosPitch));
    tracerInit[o + 5] = 0.0;
    tracerInit[o + 6] = 1.0;
    tracerInit[o + 7] = 0.0;
  }

  const world = createSpatialWorldGpu(device, {
    label: 'stellarator-unified',
    gridDims: [nx, ny, nz],
    domainMinM: minM,
    domainMaxM: maxM,
    enableSolid: true,
    enableEm: true,
    solidNodesInit: shellCompiled.nodesInit,
    solidElemsInit: shellCompiled.elemsInit,
    emCellsInit: emInit,
    tracerCount
  });
  device.queue.writeBuffer(world.tracerBuf, 0, tracerInit);

  const lawGraph = createUnifiedLawGraph(world, { label: 'stellarator-dag' });
  const plasmaVolM3 = 2 * Math.PI * Math.PI * R0 * a0 * a0 * kappa;
  const initBScale = Math.max(1e-4, params.toroidalFieldB0T / bInitRefT);
  const initPolScale = Math.max(1e-4, initBScale * (params.iotaEdge / iotaInitRef));
  const mhdOp = createUnifiedMhdPlasmaEmOperator(world, {
    chGlmMs: 2200.0,
    cpDampS: 1100.0,
    zEff: 1.35,
    kappaPar: 0.85,
    kappaPerp: 0.03 + 3.0 * params.effectiveRippleEps,
    bTransportRefT: bInitRefT, // Continuous GPU 1/B^2 transport (ZERO host B<0.1 branch!)
    bFieldScale: initBScale,
    poloidalFieldScale: initPolScale,
    fieldPeriods: Np,
    neScale: 1.0,
    fuelMode: resolveFuelMode(params.fuel),
    auxHeatWM3: (params.auxHeatingMW * 1e6) / Math.max(10.0, plasmaVolM3),
    rMajorM: R0,
    aMinorM: a0,
    kappaElong: kappa,
    substeps: 3,
    scCircuit
  });
  const shellOp = createUnifiedStructuralFsiOperator(world, {
    after: [mhdOp.id],
    useFluidFsi: false,
    uniformPressurePa: (params.toroidalFieldB0T * params.toroidalFieldB0T) / (2 * 4e-7 * Math.PI) * 0.06,
    uniformHeatFluxWM2: 2.2e6,
    convectiveHWM2K: 4800.0,
    rayleighDamp: 350.0,
    enableDamage: true,
    forceScaleQ: 1.0,
    substeps: 16
  });
  lawGraph.registerOperator(mhdOp);
  lawGraph.registerOperator(shellOp);

  let lastTel = buildTel(mhdOp.getTelemetry(), shellOp.getTelemetry());

  function currentLiveFieldT(sc) {
    return params.toroidalFieldB0T * (iNom > 1 ? Math.abs(sc.currents[0]) / iNom : 1.0);
  }

  function buildTel(mTel, sTel) {
    const hasGpu = Boolean(mTel.hasReadback && sTel.hasReadback);
    const sc = mTel.scCircuitState || scCircuit.getState();
    const bLive = currentLiveFieldT(sc);
    const pFusMW = mTel.hasReadback ? mTel.fusionPowerMW : 0;
    const pAuxMW = Math.max(0.1, params.auxHeatingMW);
    return {
      schema: 'ulg.unified.stellarator.v1',
      spatialAuthority: world.spatialAuthority,
      hasGpuTelemetry: hasGpu,
      fuel: params.fuel,
      fusionPowerMW: pFusMW,
      alphaPowerMW: mTel.hasReadback ? mTel.alphaPowerMW : 0,
      qGain: pFusMW / pAuxMW,
      coreTiKeV: mTel.hasReadback ? mTel.peakTiKeV : 0,
      coreTeKeV: mTel.hasReadback ? mTel.meanTeKeV : 0,
      toroidalFieldB0T: bLive,
      meanGpuBTesla: mTel.hasReadback ? mTel.meanBTesla : 0,
      plasmaCurrentMA: 0.0,
      iotaEdge: params.iotaEdge,
      fieldPeriods: Np,
      effectiveRippleEps: params.effectiveRippleEps,
      relDivB: mTel.hasReadback ? mTel.relDivB : 0,
      confinementFrac: mTel.hasReadback ? mTel.confinedFrac : 0,
      trappedHelicalFrac: mTel.hasReadback ? mTel.trappedBananaFrac : 0,
      vesselTempK: sTel.hasReadback ? sTel.maxTempK : 0,
      vesselVonMisesMPa: sTel.hasReadback ? sTel.maxVonMisesMPa : 0,
      breachAreaM2: sTel.hasReadback ? sTel.breachAreaM2 : 0,
      coil0CurrentKA: (sc.currents[0] || 0) * 1e-3,
      coil0TempK: sc.temps[0] || 4.2,
      scQuenched: (sc.quenchFracs[0] || 0) > 0.05,
      scQuenchFrac: sc.quenchFracs[0] || 0,
      scMagEnergyMJ: (sc.magEnergyJ || 0) * 1e-6,
      disruptionFree: true
    };
  }

  const rigidBuf = new Float32Array(32 * 16);
  function getRigidInstances() {
    let n = 0;
    const sc = scCircuit.getState();
    const mSc = UNIFIED_MAT_IDS.NbTi;
    for (let k = 0; k < nCoils; k += 1) {
      const phi = (k / nCoils) * Math.PI * 2;
      const twist = 0.5 * Np * phi;
      const halfY = -phi * 0.5;
      const o = n * 16;
      const rLeg = R0 + a0 * (1.55 + 0.25 * Math.cos(twist));
      const tempK = sc.temps[k] || 4.2;
      const glow = (sc.quenchFracs[k] || 0) > 0.05 ? 0.75 : 0.0; // ZERO fake glow at 4.2 K!
      rigidBuf[o + 0] = rLeg * Math.cos(phi);
      rigidBuf[o + 1] = 0.25 * a0 * Math.sin(twist);
      rigidBuf[o + 2] = rLeg * Math.sin(phi);
      rigidBuf[o + 3] = 0;
      rigidBuf[o + 4] = 0.24; rigidBuf[o + 5] = a0 * kappa * 1.32; rigidBuf[o + 6] = 0.32; rigidBuf[o + 7] = mSc;
      rigidBuf[o + 8] = 0; rigidBuf[o + 9] = Math.sin(halfY); rigidBuf[o + 10] = 0; rigidBuf[o + 11] = Math.cos(halfY);
      rigidBuf[o + 12] = tempK; rigidBuf[o + 13] = 0; rigidBuf[o + 14] = glow; rigidBuf[o + 15] = 1.0;
      n += 1;
    }
    return { instances: rigidBuf, count: n };
  }

  let sampleStagingBuf = null;
  let sampleStagingCap = 0;
  let sampleInFlight = false;
  let lastSample = new Float32Array(0);
  async function readParticleSample(maxCount = 512) {
    if (!world.tracerBuf || world.tracerCount <= 0) return new Float32Array(0);
    if (sampleInFlight) return lastSample;
    sampleInFlight = true;
    try {
      const count = Math.max(1, Math.min(world.tracerCount, Math.trunc(Number(maxCount) || 512)));
      const bytes = count * UNIFIED_TRACER_BYTES;
      if (!sampleStagingBuf || sampleStagingCap < bytes) {
        try { sampleStagingBuf?.destroy?.(); } catch {}
        sampleStagingBuf = device.createBuffer({
          label: `${world.label}-tracer-sample-staging`,
          size: bytes,
          usage: GPU_BUFFER_USAGE.COPY_DST | GPU_BUFFER_USAGE.MAP_READ
        });
        sampleStagingCap = bytes;
      }
      const enc = device.createCommandEncoder();
      enc.copyBufferToBuffer(world.tracerBuf, 0, sampleStagingBuf, 0, bytes);
      device.queue.submit([enc.finish()]);
      await sampleStagingBuf.mapAsync(GPUMapMode.READ);
      const out = new Float32Array(sampleStagingBuf.getMappedRange(0, bytes).slice(0));
      sampleStagingBuf.unmap();
      lastSample = out;
      return out;
    } finally {
      sampleInFlight = false;
    }
  }

  async function step({ dtMacroS = 0.04, readTelemetry = false } = {}) {
    const dt = Math.max(1e-4, Math.min(0.1, Number(dtMacroS) || 0.04));
    const scPrev = scCircuit.getState();
    const bLivePrev = currentLiveFieldT(scPrev);
    const mPrev = mhdOp.getTelemetry();
    const pSepW = mPrev.hasReadback ? Math.max(0, (mPrev.alphaPowerMW + params.auxHeatingMW - mPrev.radiatedPowerMW) * 1e6) : (params.auxHeatingMW * 1e6);

    const bScale = Math.max(1e-4, bLivePrev / bInitRefT);
    const polScale = Math.max(1e-4, bScale * (params.iotaEdge / iotaInitRef));
    mhdOp.setParams({
      fuelMode: resolveFuelMode(params.fuel),
      bFieldScale: bScale,
      poloidalFieldScale: polScale,
      fieldPeriods: Np,
      neScale: Math.max(0.05, params.electronDensity1e20 / neInit1e20),
      auxHeatWM3: (params.auxHeatingMW * 1e6) / Math.max(10.0, plasmaVolM3),
      kappaPerp: 0.03 + 3.0 * Math.max(0.0, params.effectiveRippleEps)
    });
    shellOp.setParams({
      uniformPressurePa: (bLivePrev * bLivePrev) / (2 * 4e-7 * Math.PI) * 0.06,
      uniformHeatFluxWM2: Math.min(2.5e7, pSepW / 18.0)
    });

    const dumpOpen = Boolean(params.quenchCoil0) || (scCircuit.quenchFracs[0] || 0) > 0.05;
    const cryoW = new Float64Array(nCoils).fill(params.cryoCoolPowerFrac * 12000.0);
    const res = await lawGraph.executeStep(dt, {
      readTelemetry,
      operatorParams: { [mhdOp.id]: { circuitOpts: { dumpSwitchOpen: dumpOpen, cryoCoolingW: cryoW } } }
    });
    lastTel = buildTel(res.telemetry[mhdOp.id] || mhdOp.getTelemetry(), res.telemetry[shellOp.id] || shellOp.getTelemetry());
    return lastTel;
  }

  return Object.freeze({
    schema: 'ulg.unified.stellarator.v1',
    getWorld: () => world,
    getLawGraph: () => lawGraph,
    getRigidInstances,
    readParticleSample,
    step,
    triggerCoilQuench() {
      params.quenchCoil0 = true;
      scCircuit.temps[0] = Math.max(scCircuit.temps[0], 14.0);
      lastTel = buildTel(mhdOp.getTelemetry(), shellOp.getTelemetry());
    },
    restoreCryo() {
      params.quenchCoil0 = false;
      params.cryoCoolPowerFrac = 1.0;
      for (let k = 0; k < nCoils; k += 1) {
        scCircuit.temps[k] = 4.2;
        scCircuit.currents[k] = iNom;
        scCircuit.quenchFracs[k] = 0;
      }
      lastTel = buildTel(mhdOp.getTelemetry(), shellOp.getTelemetry());
    },
    setParams(patch = {}) { Object.assign(params, patch); },
    getStateParams: () => ({ ...params }),
    getTelemetry: () => ({ ...lastTel }),
    dispose() {
      try { sampleStagingBuf?.destroy?.(); } catch {}
      sampleStagingBuf = null;
      lawGraph.dispose();
      world.dispose();
    }
  });
}
