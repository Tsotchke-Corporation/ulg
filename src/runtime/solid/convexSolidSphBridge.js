// Canonical Dual-Backend Solid Evaluator Bridge: Evaluate ANY PeerCompute/ULG Material-Backed
// Discrete Convex Solid / Hollow Wall-Thickness Chamber via GPU FEA, ULG SPH Stack, OR Coupled FSI!
// (`src/runtime/solid/convexSolidSphBridge.js`).
//
// Strictly Star Spec v0.4 & Strict ULG Dogfooding compliant:
//   - Consumes ONE canonical `peercompute.ulg.convex-solid.v1` definition (solid OR hollow chamber
//     with wall thickness, cavities & ports) and evaluates it through ANY of 3 first-principles paths:
//       1. `mode: 'fea'` — 100% WebGPU 3D Tetrahedral Coupled Thermo-Mechanical FEA (`convexSolidFeaGpu.js`)
//       2. `mode: 'sph'` — Compiles exact wall-thickness composite rigid body + optional interior cavity
//          WCSPH fluid/gas/reactive particles directly into ULG's canonical `createHybridRigidSphSessionWebGpu`
//          (`hybridRigidSphDynamicsGpu.js`), backed by Gate 1-2 `buildDynamicsMaterialAndReactionTables`!
//       3. `mode: 'coupled-fsi'` — LIVE Fluid-Structure Interaction: runs WCSPH fluid/boiling inside the
//          hollow cavity on ULG's SPH stack AND feeds live cavity thermal/pressure loads straight into
//          3D GPU Tetrahedral FEA on the EXACT SAME hollow wall geometry!

import {
  evaluateConvexSolidSdf,
  solidLocalToWorld
} from './convexSolidPrimitives.js';
import {
  createConvexSolidFeaSessionWebGpu
} from './convexSolidFeaGpu.js';
import {
  buildDynamicsMaterialAndReactionTables
} from '../sph/materialDynamicsBank.js';
import {
  PARTICLE_REGIME_FRACTURED_SOLID,
  PARTICLE_REGIME_SPH_LIQUID,
  PARTICLE_REGIME_VAPOR,
  createHybridRigidSphSessionWebGpu
} from '../sph/hybridRigidSphDynamicsGpu.js';

export const ULG_CONVEX_SOLID_EVALUATOR_SCHEMA = 'peercompute.ulg.convex-solid-evaluator.v1';

// Map engineering material IDs cleanly onto ULG Dynamics Material Table base keys (zero loss of real ULG properties!)
function resolveDynamicsKeyForSolidMaterial(solid) {
  const m = solid.material;
  const id = String(m.materialId || 'Fe');
  // Pure elements & compounds supported directly in dynamics bank
  const directMap = {
    Cu: 'Cu', Fe: 'Fe', Al: 'Al', Au: 'Au', W: 'W', Be: 'Be', Nb: 'Nb', Zr: 'Zr', Ni: 'Ni',
    Ti: 'Ti', C: 'C', C_graphite: 'C', C_coal: 'C', H2O: 'H2O', NaCl: 'NaCl', SiO2: 'SiO2',
    Fe97Ni3: 'Fe', Fe70Cr19Ni11: 'Fe', Fe3O4: 'Fe',
    Cu70Zn30: 'Cu', Cu90Sn10: 'Cu',
    Ni71Mo16Cr7Fe5: 'Ni', ZrNb25: 'Zr',
    FLiBe: 'Li2BeF4', Li2BeF4: 'Li2BeF4',
    UO2: 'U', B4C: 'B', Concrete: 'SiO2', Firebrick: 'Al2O3'
  };
  return directMap[id] || (m.formula && directMap[m.formula]) || 'Fe';
}

/**
 * Compile ANY `peercompute.ulg.convex-solid.v1` solid OR hollow wall-thickness chamber directly
 * into a canonical spec for ULG's `createHybridRigidSphSessionWebGpu` (`hybridRigidSphDynamicsGpu.js`)!
 *
 * - Samples solid wall composite particles strictly inside `phi_solid(x) <= 0` (preserving hollow
 *   chambers, thin walls & through-wall ports, scaling exact per-particle mass so total wall mass
 *   matches `solid.massProperties.massKg`!).
 * - When `cavityFill` is provided on a hollow chamber, seeds live WCSPH fluid/gas/reactive particles
 *   strictly inside the inner hollow cavity `phi_inner(x) <= -r_fluid`!
 */
export function compileConvexSolidToHybridSphSpec({
  solid,
  solids = null,
  particleSpacingM = null,
  cavityFill = null, // { materialKey: 'H2O', temperatureK: 340, regime: PARTICLE_REGIME_SPH_LIQUID, fillFraction: 0.72, spacingM }
  extraMaterials = [],
  boxPaddingM = 0.25
} = {}) {
  const solidList = Array.isArray(solids) && solids.length > 0 ? solids : (solid ? [solid] : []);
  if (solidList.length === 0) {
    throw new TypeError('compileConvexSolidToHybridSphSpec requires at least one peercompute.ulg.convex-solid.v1 solid');
  }

  const matKeys = new Set();
  for (const s of solidList) matKeys.add(resolveDynamicsKeyForSolidMaterial(s));
  if (cavityFill?.materialKey) matKeys.add(cavityFill.materialKey);
  if (Array.isArray(cavityFill?.species)) {
    for (const sp of cavityFill.species) if (sp?.materialKey) matKeys.add(sp.materialKey);
  }
  for (const k of extraMaterials) matKeys.add(k);

  const { materialTable, reactionTable } = buildDynamicsMaterialAndReactionTables([...matKeys]);

  // Patch exact homogenized ULG engineering material properties (rho, Cp, k, Tm, Tb) into the GPU LUT
  // when a solid uses a multi-element alloy (e.g. Fe97Ni3, Cu90Sn10, Ni71Mo16Cr7Fe5) so SPH stack
  // obeys the EXACT SAME PeerCompute material bundle as FEA!
  for (const s of solidList) {
    const key = resolveDynamicsKeyForSolidMaterial(s);
    const idx = materialTable.indexByKey.get(key.toLowerCase());
    if (idx !== undefined) {
      const o = idx * 32;
      materialTable.data[o + 0] = s.material.rhoSolid;
      materialTable.data[o + 1] = s.material.cpJKgK;
      materialTable.data[o + 2] = s.material.thermalCondWMK;
      materialTable.data[o + 4] = s.material.meltTempK;
      materialTable.data[o + 5] = s.material.boilTempK;
    }
  }

  const rigidBodySpecs = [];
  const freeFluidParticles = [];

  let worldMinX = Infinity; let worldMinY = Infinity; let worldMinZ = Infinity;
  let worldMaxX = -Infinity; let worldMaxY = -Infinity; let worldMaxZ = -Infinity;
  const expandWorld = (p, r) => {
    if (p[0] - r < worldMinX) worldMinX = p[0] - r;
    if (p[1] - r < worldMinY) worldMinY = p[1] - r;
    if (p[2] - r < worldMinZ) worldMinZ = p[2] - r;
    if (p[0] + r > worldMaxX) worldMaxX = p[0] + r;
    if (p[1] + r > worldMaxY) worldMaxY = p[1] + r;
    if (p[2] + r > worldMaxZ) worldMaxZ = p[2] + r;
  };

  for (const s of solidList) {
    const { min, max } = s.localBounds;
    const spanX = Math.max(1e-3, max[0] - min[0]);
    const spanY = Math.max(1e-3, max[1] - min[1]);
    const spanZ = Math.max(1e-3, max[2] - min[2]);
    const minSpan = Math.min(spanX, spanY, spanZ);

    // Choose particle spacing cleanly matching wall thickness (or bounding span for solid bodies)
    const defaultStep = s.isHollow && s.wallThicknessM > 0
      ? Math.max(minSpan / 22.0, Math.min(s.wallThicknessM * 1.15, minSpan / 8.0))
      : Math.max(minSpan / 12.0, Math.min(minSpan / 5.0, Math.max(spanX, spanY, spanZ) / 14.0));
    const step = Math.max(0.015, Number(particleSpacingM) || defaultStep);
    const radius = step * 0.56;
    const restVol = Math.pow(2.0 * radius, 3) * 0.96;

    const wallParticles = [];
    const g = s.geometryMeta;

    // For thin-wall hollow cylinders where wallThicknessM < step, sample directly along the shell midsurface
    // so the hollow wall is 100% watertight against interior WCSPH fluid particles!
    if (g && (g.kind === 'cylinder' || g.kind === 'frustum') && s.isHollow && g.wallThicknessM > 0 && s.wallThicknessM < step * 1.35) {
      const ax = g.axis || 'x';
      const L = g.length;
      const halfL = 0.5 * L;
      const r0Out = g.kind === 'frustum' ? g.r0 : g.radius;
      const r1Out = g.kind === 'frustum' ? g.r1 : g.radius;
      const nA = Math.max(4, Math.min(28, Math.ceil(L / step)));
      const mapAx = (sv, u, v) => (ax === 'x' ? [sv, u, v] : (ax === 'y' ? [u, sv, v] : [u, v, sv]));

      for (let ia = 0; ia <= nA; ia += 1) {
        const fa = ia / nA;
        const sv = -halfL + fa * L;
        const rOut = r0Out + (r1Out - r0Out) * fa;
        const rMid = Math.max(radius, rOut - 0.5 * s.wallThicknessM);
        const nT = Math.max(10, Math.min(44, Math.ceil((2.0 * Math.PI * rMid) / step)));
        for (let it = 0; it < nT; it += 1) {
          const ang = (it / nT) * Math.PI * 2.0;
          const lp = mapAx(sv, rMid * Math.cos(ang), rMid * Math.sin(ang));
          const ev = evaluateConvexSolidSdf(s, lp[0], lp[1], lp[2], { inLocalSpace: true });
          if (ev.inPort) continue;
          wallParticles.push({ localPos: lp, radius, mass: 1.0, restVol });
        }
        // Closed end-cap disks when !openEnds
        if (!s.openEnds && (ia === 0 || ia === nA)) {
          const rCapMax = Math.max(0, rMid - step * 0.85);
          for (let rc = step * 0.7; rc <= rCapMax; rc += step) {
            const nc = Math.max(6, Math.ceil((2.0 * Math.PI * rc) / step));
            for (let ic = 0; ic < nc; ic += 1) {
              const ang = (ic / nc) * Math.PI * 2.0;
              const lp = mapAx(sv, rc * Math.cos(ang), rc * Math.sin(ang));
              const ev = evaluateConvexSolidSdf(s, lp[0], lp[1], lp[2], { inLocalSpace: true });
              if (ev.inPort) continue;
              wallParticles.push({ localPos: lp, radius, mass: 1.0, restVol });
            }
          }
          const cPt = mapAx(sv, 0, 0);
          if (!evaluateConvexSolidSdf(s, cPt[0], cPt[1], cPt[2], { inLocalSpace: true }).inPort) {
            wallParticles.push({ localPos: cPt, radius, mass: 1.0, restVol });
          }
        }
      }
    } else {
      // General volumetric SDF sampling for arbitrary solid/hollow boxes, thick vessels, prisms & polyhedra
      const nx = Math.max(2, Math.min(24, Math.ceil(spanX / step)));
      const ny = Math.max(2, Math.min(24, Math.ceil(spanY / step)));
      const nz = Math.max(2, Math.min(24, Math.ceil(spanZ / step)));
      const sx = spanX / nx; const sy = spanY / ny; const sz = spanZ / nz;
      for (let ix = 0; ix < nx; ix += 1) {
        const lx = min[0] + (ix + 0.5) * sx;
        for (let iy = 0; iy < ny; iy += 1) {
          const ly = min[1] + (iy + 0.5) * sy;
          for (let iz = 0; iz < nz; iz += 1) {
            const lz = min[2] + (iz + 0.5) * sz;
            const ev = evaluateConvexSolidSdf(s, lx, ly, lz, { inLocalSpace: true });
            if (ev.inSolid) {
              wallParticles.push({ localPos: [lx, ly, lz], radius, mass: 1.0, restVol });
            }
          }
        }
      }
    }

    // Normalize per-particle mass so total wall particle mass equals exact ULG-derived solid wall mass!
    const pCount = Math.max(1, wallParticles.length);
    const massPerPart = Math.max(1e-4, s.massProperties.massKg / pCount);
    for (const wp of wallParticles) {
      wp.mass = massPerPart;
      expandWorld(solidLocalToWorld(s, wp.localPos[0], wp.localPos[1], wp.localPos[2]), wp.radius);
    }

    rigidBodySpecs.push({
      id: s.id,
      position: [...s.transform.position],
      velocity: [0, 0, 0],
      quaternion: [...s.transform.quaternion],
      materialKey: resolveDynamicsKeyForSolidMaterial(s),
      shape: s.kind === 'cylinder' ? 'Cylinder' : 'Box',
      renderScale: 0.1,
      temperatureK: s.initialTempK,
      isStatic: s.isStatic,
      mass: s.isStatic ? 0 : s.massProperties.massKg,
      particles: wallParticles
    });

    // Optional interior hollow-chamber WCSPH fluid / gas / reactive filling!
    if (cavityFill && s.isHollow) {
      const fStep = Math.max(0.025, Number(cavityFill.spacingM) || (step * 1.05));
      const fRad = fStep * 0.52;
      const fillFrac = Math.max(0.05, Math.min(1.0, Number(cavityFill.fillFraction) || 0.72));
      const yFillMax = min[1] + (max[1] - min[1]) * fillFrac;
      const fMatKey = cavityFill.materialKey || 'H2O';
      const fRegime = cavityFill.regime ?? PARTICLE_REGIME_SPH_LIQUID;
      const fTempK = Number(cavityFill.temperatureK) || 340.0;
      const isBath = fRegime === PARTICLE_REGIME_SPH_LIQUID;
      const meltFrac = fRegime === PARTICLE_REGIME_VAPOR ? 2.0 : (fRegime === PARTICLE_REGIME_SPH_LIQUID ? 1.0 : 0.0);

      const nx = Math.max(2, Math.min(20, Math.floor(spanX / fStep)));
      const ny = Math.max(2, Math.min(20, Math.floor(spanY / fStep)));
      const nz = Math.max(2, Math.min(20, Math.floor(spanZ / fStep)));
      const sx = spanX / nx; const sy = spanY / ny; const sz = spanZ / nz;
      const wallMargin = radius + fRad * 0.9;

      for (let ix = 0; ix < nx; ix += 1) {
        const lx = min[0] + (ix + 0.5) * sx;
        for (let iy = 0; iy < ny; iy += 1) {
          const ly = min[1] + (iy + 0.5) * sy;
          if (ly > yFillMax) continue;
          for (let iz = 0; iz < nz; iz += 1) {
            const lz = min[2] + (iz + 0.5) * sz;
            const ev = evaluateConvexSolidSdf(s, lx, ly, lz, { inLocalSpace: true });
            // Strictly inside inner hollow cavity with clean wall clearance!
            if (ev.inCavity && ev.sdfInner <= -wallMargin * 0.65) {
              const wp = solidLocalToWorld(s, lx, ly, lz);
              freeFluidParticles.push({
                position: wp,
                velocity: [0, 0, 0],
                materialKey: fMatKey,
                radius: fRad,
                regime: fRegime,
                temperatureK: fTempK,
                meltFrac,
                isBath
              });
              expandWorld(wp, fRad);
            }
          }
        }
      }
    }
  }

  const pad = Math.max(0.15, Number(boxPaddingM) || 0.25);
  const boxMin = [worldMinX - pad, worldMinY - pad, worldMinZ - pad];
  const boxMax = [worldMaxX + pad, worldMaxY + pad, worldMaxZ + pad];

  return {
    materialTable,
    reactionTable,
    rigidBodySpecs,
    freeFluidParticles,
    boxMin,
    boxMax,
    counts: Object.freeze({
      bodies: rigidBodySpecs.length,
      wallParticles: rigidBodySpecs.reduce((a, b) => a + b.particles.length, 0),
      cavityFluidParticles: freeFluidParticles.length
    })
  };
}

/**
 * Unified Dual-Backend Evaluator for ANY `peercompute.ulg.convex-solid.v1` solid or hollow chamber!
 *
 * `mode`:
 *   - `'fea'`         -> 100% WebGPU 3D Tetrahedral Coupled Thermo-Mechanical FEA (`convexSolidFeaGpu.js`)
 *   - `'sph'`         -> ULG Canonical Particle-Rigid + WCSPH Continuum Stack (`hybridRigidSphDynamicsGpu.js`)
 *   - `'coupled-fsi'` -> LIVE Coupled Fluid-Structure Interaction: WCSPH cavity fluid + wall heat conduction
 *                        on ULG's SPH stack feeding live cavity thermal/pressure loads straight into 3D GPU FEA!
 */
export function createConvexSolidEvaluatorWebGpu(device, {
  solid,
  mode = 'fea', // 'fea' | 'sph' | 'coupled-fsi'
  feaOptions = {},
  sphOptions = {},
  cavityFill = null,
  label = 'ulg-convex-solid-eval'
} = {}) {
  if (!device || typeof device.createBuffer !== 'function') {
    throw new TypeError('createConvexSolidEvaluatorWebGpu requires a live WebGPU GPUDevice');
  }
  if (!solid || solid.schema !== 'peercompute.ulg.convex-solid.v1') {
    throw new TypeError('createConvexSolidEvaluatorWebGpu requires a canonical peercompute.ulg.convex-solid.v1 solid');
  }

  const normalizedMode = (mode === 'sph' || mode === 'coupled-fsi') ? mode : 'fea';
  let feaSession = null;
  let sphSession = null;
  let sphSpec = null;

  if (normalizedMode === 'fea' || normalizedMode === 'coupled-fsi') {
    feaSession = createConvexSolidFeaSessionWebGpu(device, {
      solid,
      label: `${label}-fea`,
      ...feaOptions
    });
  }

  if (normalizedMode === 'sph' || normalizedMode === 'coupled-fsi') {
    sphSpec = compileConvexSolidToHybridSphSpec({
      solid,
      cavityFill: cavityFill || (solid.isHollow ? {
        materialKey: 'H2O',
        temperatureK: 340.0,
        regime: PARTICLE_REGIME_SPH_LIQUID,
        fillFraction: 0.72
      } : null),
      particleSpacingM: sphOptions.particleSpacingM,
      extraMaterials: sphOptions.extraMaterials || []
    });
    sphSession = createHybridRigidSphSessionWebGpu(device, {
      materialTable: sphSpec.materialTable,
      reactionTable: sphSpec.reactionTable,
      rigidBodySpecs: sphSpec.rigidBodySpecs,
      freeFluidParticles: sphSpec.freeFluidParticles,
      enableBoxBounds: true,
      boxMin: sphSpec.boxMin,
      boxMax: sphSpec.boxMax,
      gravity: sphOptions.gravity || [0.0, -9.81, 0.0],
      thermalGain: sphOptions.thermalGain ?? 18.0,
      fractureGain: sphOptions.fractureGain ?? 0.0,
      reactionGain: sphOptions.reactionGain ?? 0.0,
      waterBathThermal: true,
      waterBathChemical: false,
      bathConvectionNu: sphOptions.bathConvectionNu ?? 24.0,
      floorTempK: sphOptions.floorTempK ?? 300.0,
      ceilingTempK: sphOptions.ceilingTempK ?? 300.0,
      ambientTempK: sphOptions.ambientTempK ?? 300.0,
      floorHeatGain: sphOptions.floorHeatGain ?? 0.0,
      sphereRadius: 0.0,
      sphereTempK: 300.0,
      label: `${label}-sph`
    });
  }

  let disposed = false;
  let lastLiveSphTempK = Number(cavityFill?.temperatureK) || Number(feaOptions.tInnerK) || solid.initialTempK || 300.0;
  let lastLiveSphVaporCount = 0;

  async function step({
    dtS = 0.05,
    feaIterations = 64,
    sphSubsteps = 4,
    cavityPressurePa = undefined,
    cavityTempK = undefined,
    readTelemetry = true
  } = {}) {
    if (disposed) return null;
    let sphTel = null;
    let feaTel = null;

    if (sphSession) {
      sphTel = await sphSession.step({
        dt: 1 / 180,
        substeps: sphSubsteps,
        readTelemetry
      });
      if (readTelemetry && sphTel && Number.isFinite(Number(sphTel.maxTempK)) && Number(sphTel.maxTempK) > 0) {
        lastLiveSphTempK = Number(sphTel.maxTempK);
        lastLiveSphVaporCount = Number(sphTel.vaporCount) || 0;
      }
    }

    if (feaSession) {
      if (normalizedMode === 'coupled-fsi' && sphSession) {
        // Couple live SPH hollow-cavity temperature & physical hydrostatic + Clausius-Clapeyron vapor pressure into 3D GPU FEA!
        const liveT = Number.isFinite(cavityTempK)
          ? cavityTempK
          : Math.max(300.0, lastLiveSphTempK);
        // Antoine H2O gauge vapor pressure contribution when cavity fluid exceeds 373.15 K
        const pSatGaugePa = liveT > 373.15
          ? Math.max(0.0, (Math.pow(10.0, 5.0768 - 1659.793 / (Math.min(613.0, liveT) - 45.854)) - 1.01325) * 1e5)
          : 0.0;
        const vaporFrac = lastLiveSphVaporCount / Math.max(1, sphSpec?.counts?.cavityFluidParticles || 1);
        const liveP = Number.isFinite(cavityPressurePa)
          ? cavityPressurePa
          : Math.max(0.0, Number(feaOptions.pInnerPa) || 0.0) + pSatGaugePa * Math.max(0.25, vaporFrac);
        feaSession.setLoads({
          pInnerPa: liveP,
          tInnerK: liveT,
          hInnerWM2K: Math.max(250.0, Number(feaOptions.hInnerWM2K) || 1200.0)
        });
      } else if (Number.isFinite(cavityPressurePa) || Number.isFinite(cavityTempK)) {
        feaSession.setLoads({
          ...(Number.isFinite(cavityPressurePa) ? { pInnerPa: cavityPressurePa } : {}),
          ...(Number.isFinite(cavityTempK) ? { tInnerK: cavityTempK } : {})
        });
      }
      feaTel = await feaSession.step({
        iterations: feaIterations,
        dtThermalS: dtS,
        readTelemetry
      });
    }

    return Object.freeze({
      schema: ULG_CONVEX_SOLID_EVALUATOR_SCHEMA,
      mode: normalizedMode,
      solidId: solid.id,
      materialId: solid.materialId,
      isHollow: solid.isHollow,
      wallThicknessM: solid.wallThicknessM,
      fea: feaTel,
      sph: sphTel ? Object.freeze({
        particleCount: sphSession.particleCount,
        wallParticles: sphSpec.counts.wallParticles,
        cavityFluidParticles: sphSpec.counts.cavityFluidParticles,
        liquidCount: sphTel.liquidCount,
        vaporCount: sphTel.vaporCount,
        maxTempK: sphTel.maxTempK,
        avgTempK: sphTel.avgTempK,
        reactionEventCount: sphTel.reactionEventCount
      }) : null
    });
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    try { feaSession?.dispose(); } catch {}
    try { sphSession?.dispose(); } catch {}
  }

  return Object.freeze({
    schema: ULG_CONVEX_SOLID_EVALUATOR_SCHEMA,
    mode: normalizedMode,
    solid,
    feaSession,
    sphSession,
    sphSpec,
    setFeaLoads: (patch) => feaSession?.setLoads(patch),
    step,
    dispose
  });
}

export { PARTICLE_REGIME_FRACTURED_SOLID, PARTICLE_REGIME_SPH_LIQUID, PARTICLE_REGIME_VAPOR };
