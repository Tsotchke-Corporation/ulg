import test from 'node:test';
import assert from 'node:assert/strict';

import {
  TOKAMAK_FUELS,
  buildTokamakPicParticlesBuffer,
  computeTokamakEquilibriumMetrics,
  evaluateBoschHaleReactivityM3PerS,
  evaluateGradShafranovPsi,
  registerTokamakFusionClosure,
  registerTokamakFusionModule,
  resolveTokamakNuclearFusionBank,
  resolveTokamakWallMaterials
} from '../src/runtime/plasma/tokamakFusionGpu.js';
import {
  buildHelicalFieldLinesMesh,
  buildTokamakCutawayMesh
} from '../src/demos/ulgTokamakRenderer.js';
import { ClosureRegistry } from '../src/runtime/ClosureRegistry.js';
import { createSimulationModuleRegistry } from '../src/runtime/simulationModuleRegistry.js';

test('Tokamak: Gate 1 nuclear fusion Q-values and Gate 1-2 plasma-facing materials are canonically derived', () => {
  const bank = resolveTokamakNuclearFusionBank();
  assert.ok(Math.abs(bank.channels[TOKAMAK_FUELS.DT].qMeV - 17.589) < 0.01);
  assert.ok(Math.abs(bank.channels[TOKAMAK_FUELS.DHe3].qMeV - 18.353) < 0.01);
  assert.ok(Math.abs(bank.channels[TOKAMAK_FUELS.DD].qMeV - 3.651) < 0.05);
  const expectedLi6Q = (bank.gate1Nuclides.He4.gate1BMeV + bank.gate1Nuclides.T.gate1BMeV) - bank.gate1Nuclides.Li6.gate1BMeV;
  assert.ok(bank.tritiumBreeding.qMeV > 1.0 && bank.tritiumBreeding.qMeV < 6.0, `Li-6 breeding Q must be exothermic, got ${bank.tritiumBreeding.qMeV}`);
  assert.ok(Math.abs(bank.tritiumBreeding.qMeV - expectedLi6Q) < 0.01, `Li-6 Q must derive directly from Gate 1 B(Z,A), got ${bank.tritiumBreeding.qMeV} vs ${expectedLi6Q}`);
  assert.equal(bank.gate1Nuclides.Li6.Z, 3);
  assert.equal(bank.gate1Nuclides.Li6.A, 6);

  const walls = resolveTokamakWallMaterials();
  assert.ok(walls.tungsten.meltTempK > 3400 && walls.tungsten.meltTempK < 3900, `Tungsten T_m ~ 3695 K, got ${walls.tungsten.meltTempK}`);
  assert.ok(walls.copper.metallic > 0.85, 'Copper TF coils must be metallic');
  assert.ok(walls.beryllium.rhoSolid > 1500 && walls.beryllium.rhoSolid < 2200, 'Beryllium density ~1850 kg/m3');
  assert.ok(walls.lithium.rhoSolid > 400 && walls.lithium.rhoSolid < 700, 'Lithium density ~534 kg/m3');
});

test('Tokamak: Bosch-Hale (1992) Gamow-peak reactivity curves match physical fusion ordering & peak', () => {
  const svDt15 = evaluateBoschHaleReactivityM3PerS(TOKAMAK_FUELS.DT, 15.0);
  const svDt65 = evaluateBoschHaleReactivityM3PerS(TOKAMAK_FUELS.DT, 65.0);
  const svDt150 = evaluateBoschHaleReactivityM3PerS(TOKAMAK_FUELS.DT, 150.0);
  const svDd15 = evaluateBoschHaleReactivityM3PerS(TOKAMAK_FUELS.DD, 15.0);
  const svDhe3_15 = evaluateBoschHaleReactivityM3PerS(TOKAMAK_FUELS.DHe3, 15.0);
  const svDhe3_80 = evaluateBoschHaleReactivityM3PerS(TOKAMAK_FUELS.DHe3, 80.0);
  const svDd80 = evaluateBoschHaleReactivityM3PerS(TOKAMAK_FUELS.DD, 80.0);

  // D-T at 15 keV is ~2.7e-22 m^3/s and peaks near ~65 keV (~8.9e-22 m^3/s)
  assert.ok(svDt15 > 1.5e-22 && svDt15 < 4.0e-22, `D-T <sigma v>(15 keV) = ${svDt15}`);
  assert.ok(svDt65 > svDt15 * 2.0 && svDt65 > svDt150, 'D-T reactivity must peak near ~65 keV');
  assert.ok(svDt15 > svDd15 * 50, 'D-T must vastly exceed D-D reactivity at 15 keV');
  assert.ok(svDt15 > svDhe3_15 * 100, 'D-T must vastly exceed D-He3 at 15 keV due to Z=2 Coulomb barrier');
  assert.ok(svDhe3_80 > svDd80 * 2.0, 'D-He3 overtakes D-D above ~60-80 keV');
});

test('Tokamak: Exact Grad-Shafranov equilibrium, ITER/SPARC scaling, Kruskal-Shafranov kink & X-point asymmetry', () => {
  const iter = computeTokamakEquilibriumMetrics({
    majorRadiusM: 6.2, minorRadiusM: 2.0, elongationKappa: 1.70, triangularityDelta: 0.33,
    toroidalFieldB0T: 5.3, plasmaCurrentMA: 15.0, electronDensity1e20: 1.0
  });
  assert.ok(iter.q95 > 2.7 && iter.q95 < 3.4, `ITER q_95 should be ~3.0, got ${iter.q95}`);
  assert.equal(iter.kinkUnstable, false);
  assert.equal(iter.greenwaldUnstable, false);
  assert.ok(iter.plasmaVolumeM3 > 750 && iter.plasmaVolumeM3 < 900, `ITER volume ~805 m^3, got ${iter.plasmaVolumeM3}`);

  const kink = computeTokamakEquilibriumMetrics({
    majorRadiusM: 6.2, minorRadiusM: 2.0, elongationKappa: 1.70, triangularityDelta: 0.33,
    toroidalFieldB0T: 4.2, plasmaCurrentMA: 22.5, electronDensity1e20: 1.45
  });
  assert.ok(kink.q95 < 2.0, `Disruption q_95 must drop below 2.0, got ${kink.q95}`);
  assert.equal(kink.kinkUnstable, true);
  assert.ok(kink.mhdPerturbationAmp > 0.1);

  // Grad-Shafranov magnetic axis near (R0, 0) & lower X-point divertor asymmetry
  const psiAxis = evaluateGradShafranovPsi(iter.R0, 0, iter);
  const psiEdge = evaluateGradShafranovPsi(iter.R0 + iter.a, 0, iter);
  assert.ok(psiEdge > psiAxis + 0.8, 'psi must rise monotonically from magnetic axis to edge');
  const rx = iter.R0 - 0.30 * iter.a;
  const psiLow = evaluateGradShafranovPsi(rx, -1.2 * iter.a * iter.kappa, iter);
  const psiHigh = evaluateGradShafranovPsi(rx, +1.2 * iter.a * iter.kappa, iter);
  assert.ok(psiLow < psiHigh - 0.15, 'Lower X-point divertor coil must pull psi saddle below midplane');
});

test('Tokamak: 3D cutaway mesh, helical field lines, PIC initialization, and registry registration', async () => {
  const iter = computeTokamakEquilibriumMetrics();
  const mesh = buildTokamakCutawayMesh({ R0: iter.R0, a: iter.a, kappa: iter.kappa, delta: iter.delta, cutawayDeg: 250 });
  assert.ok(mesh.vertices.length > 5000 && mesh.indexCount > 3000);
  for (let i = 0; i < Math.min(400, mesh.vertices.length); i += 1) {
    assert.ok(Number.isFinite(mesh.vertices[i]), 'Cutaway mesh vertex must be finite');
  }

  const linesOn = buildHelicalFieldLinesMesh(iter);
  assert.ok(linesOn.vertexCount > 400, 'Magnetic equilibrium must generate helical 3D field lines');
  const nullEq = computeTokamakEquilibriumMetrics({ toroidalFieldB0T: 0, plasmaCurrentMA: 0 });
  const linesOff = buildHelicalFieldLinesMesh(nullEq);
  assert.equal(linesOff.vertexCount, 0, 'Null-field B0=0 must generate zero closed field lines');

  const pic = buildTokamakPicParticlesBuffer({ particleCount: 512, eq: iter, coreTempKev: 16.0 });
  assert.equal(pic.length, 512 * 12);

  const modReg = createSimulationModuleRegistry();
  const desc = registerTokamakFusionModule(modReg);
  assert.ok(desc);
  assert.equal(modReg.hasModule('tokamak-fusion-pic-gs@1'), true);

  const store = new Map();
  const clReg = new ClosureRegistry({
    artifactCache: {
      async put(a) { const u = `test://${a.closureId}`; store.set(u, a); return u; },
      async get(u) { return store.get(u) ?? null; },
      async has(u) { return store.has(u); }
    }
  });
  const cl = await registerTokamakFusionClosure(clReg);
  assert.ok(cl);
});
