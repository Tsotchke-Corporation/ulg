import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  buildGate1StellarNuclearNetwork,
  getGate1StellarBurnConstants,
  solveLaneEmdenPolytrope
} from '../src/runtime/astrophysics/stellarNucleosynthesisBridge.js';
import {
  solvePlanetaryInteriorFromBundles
} from '../src/runtime/astrophysics/planetaryStructureGpu.js';
import {
  evaluateBundleDensityEos
} from '../src/runtime/material/polytopeAtlasBuilder.js';
import {
  getCompoundBundleFromAtlas
} from '../src/runtime/material/canonicalMaterialLookup.js';
import {
  REAL_SOLAR_SYSTEM_CATALOG
} from '../src/runtime/astrophysics/solarSystemNBodyGpu.js';
import {
  evaluateProtoplanetaryTemperatureAndSnowLine
} from '../src/runtime/astrophysics/protoplanetaryDiskFormationGpu.js';
import {
  evaluateIsmRadiativeCoolingErgCm3PerS
} from '../src/runtime/astrophysics/galacticIsmCoolingGpu.js';
import {
  createDistributedSpatialPartitioner,
  encodeTileMultipolePayload,
  decodeTileMultipolePayload
} from '../src/services/distributedSpatialPartitioner.js';
import {
  lookupFoundationPolytopeRecord
} from '../src/runtime/material/foundationPolytopeAtlasGpuBridge.js';
import {
  schroederScaleAtlasMultipoleWgsl
} from '../src/runtime/sph/schroederScaleAtlasMultipoleGpu.js';

const ROOT = path.resolve(import.meta.dirname, '..');

test('Gate 5B: Stellar nuclear network derives exact beta+/EC atomic-mass Q-values from Gate 1 binding energies & RK4 Lane-Emden matches n=1.5 and n=3.0', () => {
  const net = buildGate1StellarNuclearNetwork();
  const byId = net.byId;
  // Exact pp-chain atomic mass Q-value: 28.2957 + 2*(m_p + m_e - m_n) = 26.7310 MeV total, 26.2010 MeV thermal!
  assert.ok(byId['pp-chain'].qValueTotalMeV > 26.5 && byId['pp-chain'].qValueTotalMeV < 27.0,
    `pp total Q must include exact beta+/EC nucleon+electron mass shift (~26.73 MeV), got ${byId['pp-chain'].qValueTotalMeV}`);
  assert.ok(byId['pp-chain'].qValueThermalMeV > 26.0 && byId['pp-chain'].qValueThermalMeV < 26.4,
    `pp thermal Q after neutrino escape expected ~26.20 MeV, got ${byId['pp-chain'].qValueThermalMeV}`);
  assert.ok(byId['triple-alpha'].exothermic, 'triple-alpha exothermic');
  assert.ok(byId['si28-to-fe56'].exothermic, 'Si-28 -> Fe-56 exothermic');
  assert.equal(byId['fe56-photodisintegration'].exothermic, false, 'Fe-56 photodisintegration is strongly endothermic');

  const burn = getGate1StellarBurnConstants();
  assert.ok(burn.ppJPerKgH > 6.1e14 && burn.ppJPerKgH < 6.4e14, `pp J/kg=${burn.ppJPerKgH}`);
  assert.ok(burn.tripleAlphaJPerKgHe > 5.0e13 && burn.tripleAlphaJPerKgHe < 9.5e13, `3a J/kg=${burn.tripleAlphaJPerKgHe}`);

  // Static canonical Scale-Atlas unification check: ZERO @workgroup_size(1) in multipole WGSL and ZERO private octree in selfGravitatingHydroGpu.js
  assert.equal(schroederScaleAtlasMultipoleWgsl.includes('@workgroup_size(1)'), false);
  const sghSrc = fs.readFileSync(path.join(ROOT, 'src/runtime/sph/selfGravitatingHydroGpu.js'), 'utf8');
  assert.equal(sghSrc.includes('outer_tree'), false, 'selfGravitatingHydroGpu.js must have zero private outer_tree octree');
  assert.equal(sghSrc.includes('sgh_reduce_coarse'), false, 'selfGravitatingHydroGpu.js must have zero private octree coarse rollup');
  assert.ok(sghSrc.includes('createSchroederScaleAtlasGravitySolverWebGpu'), 'selfGravitatingHydroGpu.js must use canonical SchroederScaleAtlas gravity');

  // Exact Lane-Emden polytrope invariants (Chandrasekhar 1939)
  const le15 = solveLaneEmdenPolytrope(1.5, { dXi: 0.002 });
  assert.ok(Math.abs(le15.xi1 - 3.65375) < 0.01, `n=1.5 xi1=${le15.xi1}`);
  assert.ok(Math.abs(le15.massIntegral - 2.71406) < 0.01, `n=1.5 M=${le15.massIntegral}`);
  assert.ok(Math.abs(le15.centralToMeanDensityRatio - 5.9907) < 0.05, `n=1.5 rho ratio=${le15.centralToMeanDensityRatio}`);

  const le30 = solveLaneEmdenPolytrope(3.0, { dXi: 0.002 });
  assert.ok(Math.abs(le30.xi1 - 6.89685) < 0.02, `n=3.0 xi1=${le30.xi1}`);
  assert.ok(Math.abs(le30.massIntegral - 2.01824) < 0.01, `n=3.0 M=${le30.massIntegral}`);
  assert.ok(Math.abs(le30.centralToMeanDensityRatio - 54.1825) < 0.35, `n=3.0 rho ratio=${le30.centralToMeanDensityRatio}`);
});

test('Gate 5A: Real Gate 1-2 foundation-polytope-atlas Fe & Al2O3 bundles derive realistic terrestrial planet structure (host reference)', () => {
  const feRec = lookupFoundationPolytopeRecord('Fe');
  const oxideRec = lookupFoundationPolytopeRecord('Al2O3');
  assert.ok(feRec && oxideRec, 'Gate 1-2 foundation-polytope-atlas.json must provide real derived Fe and Al2O3 records');
  assert.equal(feRec.provenance?.status, 'webgpu-derived');
  assert.equal(oxideRec.provenance?.status, 'webgpu-derived');

  const earthLike = solvePlanetaryInteriorFromBundles({
    centralPressurePa: 360e9,
    layers: [
      { name: 'iron-core', bundle: feRec, phase: 'solid', massFractionTarget: 0.325, tempK: 5200 },
      { name: 'oxide-mantle', bundle: oxideRec, phase: 'solid', massFractionTarget: 0.675, tempK: 2200 }
    ]
  });
  assert.equal(earthLike.provenance.status, 'analytic-murnaghan-cpu-reference');
  assert.ok(earthLike.radiusM > 4.5e6 && earthLike.radiusM < 1.2e7, `Earth-like R=${earthLike.radiusM}`);
  assert.ok(earthLike.totalMassKg > 1.5e24 && earthLike.totalMassKg < 2.5e25, `Earth-like M=${earthLike.totalMassKg}`);
  assert.ok(earthLike.moiFactor > 0.20 && earthLike.moiFactor < 0.40, `Differentiated core lowers MoI below 0.4: ${earthLike.moiFactor}`);
  assert.equal(earthLike.dynamoCapable, true);
});

test('Gate 5C & 5D: ISM cooling peaks at Gate 1 H Ly-alpha; PeerCompute SpatialTileLeaseBroker strictly rejects unclaimed, wrong-owner, expired-TTL, and stale-epoch submissions', () => {
  const coolCold = evaluateIsmRadiativeCoolingErgCm3PerS(100, 1.0);
  const coolLyA = evaluateIsmRadiativeCoolingErgCm3PerS(20000, 1.0);
  const coolHot = evaluateIsmRadiativeCoolingErgCm3PerS(1e7, 1.0);
  assert.ok(coolLyA > coolCold * 100, 'H Ly-alpha peak dominates over cold ISM');
  assert.ok(coolHot > 0 && Number.isFinite(coolHot));

  // Verify binary multipole payload round-trip
  const packed = encodeTileMultipolePayload({ totalMass: 123.5, com: [-10, 4.5, 2.25], quadrupoleTrace: 88.25, particleCount: 500, scaleFactorA: 0.12, stepIndex: 4 });
  assert.equal(packed.byteLength, 32);
  const decoded = decodeTileMultipolePayload(packed);
  assert.ok(Math.abs(decoded.totalMass - 123.5) < 1e-4);
  assert.equal(decoded.particleCount, 500);

  let fakeNow = 10_000;
  const part = createDistributedSpatialPartitioner({
    boxLength: 200,
    tileCount: 4,
    leaseTtlMs: 1_000,
    now: () => fakeNow
  });
  try {
    // 1. Submitting an UNCLAIMED tile MUST FAIL CLOSED (`no-active-lease`)
    const unclaimed = part.submitTileMultipoleSummary({
      tileIndex: 0,
      peerId: 'rogue-peer',
      summaryEpoch: 1,
      totalMass: 100,
      com: [-75, 0, 0]
    });
    assert.equal(unclaimed.accepted, false);
    assert.equal(unclaimed.reason, 'no-active-lease');

    // 2. Single-winner CAS tile acquisition
    const claims = [];
    for (let i = 0; i < 4; i += 1) {
      const c = part.claimTile(i, `peer-${i}`);
      assert.equal(c.claimed, true);
      claims.push(c);
    }
    const c0Dup = part.claimTile(0, 'peer-stealer');
    assert.equal(c0Dup.claimed, false);
    assert.equal(c0Dup.reason, 'already-leased');

    // 3. Wrong-owner submission MUST FAIL CLOSED (`not-owner`)
    const wrongOwner = part.submitTileMultipoleSummary({
      tileIndex: 0,
      peerId: 'peer-1',
      summaryEpoch: 1,
      totalMass: 100,
      com: [-75, 0, 0]
    });
    assert.equal(wrongOwner.accepted, false);
    assert.equal(wrongOwner.reason, 'not-owner');

    // 4. Valid owners submit all 4 tiles -> admitted with SHA-256 & exact global COM
    for (let i = 0; i < 4; i += 1) {
      const sub = part.submitTileMultipoleSummary({
        tileIndex: i,
        peerId: `peer-${i}`,
        token: claims[i].token,
        summaryEpoch: 1,
        totalMass: 100,
        com: [-75 + i * 50, 0, 0],
        particleCount: 250
      });
      assert.equal(sub.accepted, true);
      assert.ok(typeof sub.sha256 === 'string' && sub.sha256.length === 64);
    }
    const glob = part.globalMultipoleSummary();
    assert.equal(glob.complete, true);
    assert.equal(glob.totalMass, 400);
    assert.equal(glob.totalParticles, 1000);
    assert.ok(Math.abs(glob.com[0]) < 1e-5);

    // 5. Lease TTL expiry MUST fail closed when time advances past leaseTtlMs!
    fakeNow += 2_000;
    const expiredSub = part.submitTileMultipoleSummary({
      tileIndex: 0,
      peerId: 'peer-0',
      token: claims[0].token,
      summaryEpoch: 1,
      totalMass: 100,
      com: [-75, 0, 0]
    });
    assert.equal(expiredSub.accepted, false);
    assert.ok(expiredSub.reason === 'stale-epoch' || expiredSub.reason === 'no-active-lease',
      `Expired TTL lease must reject fail-closed, got ${expiredSub.reason}`);

    // 6. Epoch fence rejects stale epoch after advanceEpoch()
    const nextEp = part.advanceEpoch();
    assert.equal(nextEp, 2);
    const stale = part.submitTileMultipoleSummary({
      tileIndex: 0,
      peerId: 'peer-0',
      summaryEpoch: 1,
      totalMass: 100,
      com: [0, 0, 0]
    });
    assert.equal(stale.accepted, false);
    assert.equal(stale.reason, 'stale-epoch');
  } finally {
    part.destroy();
  }
});

test('Cycle 3 Space Sim First-Principles Invariants: compressible high-P covolume EOS monotonicity, zero planet-name catalog hacks & snow-line scaling', async () => {
  // 1. Compressible covolume EOS preserves 1-bar ideal H2 (<1% error), compresses into metallic H2 (>1,200 kg/m^3)
  //    at 4.5 TPa across both gas & plasma branches, and stays strictly monotone (d rho / dP > 0, d rho / dT < 0)!
  const h2Bundle = getCompoundBundleFromAtlas('H2');
  const h2oBundle = getCompoundBundleFromAtlas('H2O');
  assert.ok(h2Bundle && h2oBundle, 'Gate 2 foundation atlas must supply H2 and H2O bundles');
  const rho1Bar = evaluateBundleDensityEos(h2Bundle, 'gas', 300, 1e5);
  const rho100GPa = evaluateBundleDensityEos(h2Bundle, 'gas', 6000, 1e11);
  const rho45MbarGas = evaluateBundleDensityEos(h2Bundle, 'gas', 21000, 4.5e12);
  const rho45MbarPlasma = evaluateBundleDensityEos(h2Bundle, 'plasma', 32000, 4.5e12);
  const rhoHotter = evaluateBundleDensityEos(h2Bundle, 'gas', 25000, 4.5e12);
  assert.ok(rho1Bar > 0.079 && rho1Bar < 0.083, `1-bar 300 K H2 density expected ~0.081 kg/m^3 (got ${rho1Bar})`);
  assert.ok(rho45MbarGas > rho100GPa && rho100GPa > rho1Bar, 'H2 density must rise monotonically with pressure');
  assert.ok(rho45MbarGas > 1200 && rho45MbarGas < 4500, `4.5 TPa Jupiter H2 density expected >1,200 kg/m^3 (got ${rho45MbarGas})`);
  assert.ok(rho45MbarPlasma > 1000 && rho45MbarPlasma < 4500, `4.5 TPa H2 plasma density expected >1,000 kg/m^3 (got ${rho45MbarPlasma})`);
  assert.ok(rhoHotter < rho45MbarGas, 'H2 density must decrease monotonically with temperature at fixed P');
  assert.ok(evaluateBundleDensityEos(h2oBundle, 'gas', 6000, 1e12) > 2000, 'Supercritical H2O at 1 TPa must compress >2,000 kg/m^3');

  // 2. Solar System catalog reflects Juno/Cassini interior pressures + zero planet-name branches in PBR derivation
  const jup = REAL_SOLAR_SYSTEM_CATALOG.find((b) => b.id === 'jupiter');
  const sat = REAL_SOLAR_SYSTEM_CATALOG.find((b) => b.id === 'saturn');
  assert.ok(jup && jup.centralP >= 3.5e12 && jup.coreZ === 14, 'Jupiter catalog must reflect ~4.5 TPa pressure and dilute SiO2 core');
  assert.ok(sat && sat.centralP >= 1.2e12 && sat.coreZ === 14, 'Saturn catalog must reflect ~1.6 TPa pressure and dilute core');
  const solSrc = fs.readFileSync(path.join(ROOT, 'src/runtime/astrophysics/solarSystemNBodyGpu.js'), 'utf8');
  assert.equal(/body\.id\s*===\s*['"](psyche|mercury|titan|earth|venus)['"]/.test(solSrc), false,
    'solarSystemNBodyGpu.js must derive catalog PBR optics from physical fields, zero body.id hacks');
  for (const id of ['mercury', 'venus', 'earth', 'titan', 'uranus', 'neptune', 'psyche']) {
    const b = REAL_SOLAR_SYSTEM_CATALOG.find((x) => x.id === id);
    assert.ok(b?.pbrOptics && Number.isFinite(b.pbrOptics.roughness), `${id} must derive valid PBR optics`);
  }
  // Ice giants Uranus/Neptune (55-59 K, R > 24,000 km) must NOT be misclassified as glossy liquid-CH4 ocean worlds!
  const uranus = REAL_SOLAR_SYSTEM_CATALOG.find((x) => x.id === 'uranus');
  const neptune = REAL_SOLAR_SYSTEM_CATALOG.find((x) => x.id === 'neptune');
  const titan = REAL_SOLAR_SYSTEM_CATALOG.find((x) => x.id === 'titan');
  assert.ok(uranus.pbrOptics.roughness >= 0.30, `Uranus must not be mirror-glossy liquid CH4 ocean (roughness=${uranus.pbrOptics.roughness})`);
  assert.ok(neptune.pbrOptics.roughness >= 0.30, `Neptune must not be mirror-glossy liquid CH4 ocean (roughness=${neptune.pbrOptics.roughness})`);
  assert.ok(titan.pbrOptics.roughness < 0.25, `Titan 94 K CH4 lakes should stay specular (roughness=${titan.pbrOptics.roughness})`);

  // 3. Protoplanetary snow-line scaling spans cool M-dwarfs (0.001 L_sun) through luminous O/B stars (100 L_sun)
  const mDwarfSnow = evaluateProtoplanetaryTemperatureAndSnowLine({ rAu: 0.04, starLuminositySolar: 0.001 });
  const solSnow = evaluateProtoplanetaryTemperatureAndSnowLine({ rAu: 1.0, starLuminositySolar: 1.0 }).snowLineAu;
  const hotStarSnow = evaluateProtoplanetaryTemperatureAndSnowLine({ rAu: 10.0, starLuminositySolar: 100.0 }).snowLineAu;
  assert.ok(mDwarfSnow.snowLineAu > 0.05 && mDwarfSnow.snowLineAu < 0.15, `M-dwarf 0.001 L_sun snow line expected ~0.086 AU (got ${mDwarfSnow.snowLineAu})`);
  assert.equal(mDwarfSnow.isVolatileIcePhase, false, '0.04 AU around 0.001 L_sun M-dwarf must be warm rocky inside snow line');
  assert.ok(solSnow > 2.5 && solSnow < 2.9, `Sol 1.0 L_sun snow line expected ~2.71 AU (got ${solSnow})`);
  assert.ok(hotStarSnow > 25 && hotStarSnow < 30, `100 L_sun snow line expected ~27.1 AU (got ${hotStarSnow})`);

  // 4. Causal nebular generator preserves non-inverted asteroid/Kuiper belts & planet windows on luminous B/O stars
  const { synthesizeNebularPlanetarySystem } = await import('../src/runtime/astrophysics/causalNebularSystemGenerator.js');
  for (const [mStar, lStar, rStar] of [[4.5, 400, 3.0], [22.0, 100000, 9.0]]) {
    const sys = synthesizeNebularPlanetarySystem({
      architecture: 'single',
      seed: 20261202,
      stars: [{ name: 'OB-Test', massSolar: mStar, luminositySolar: lStar, radiusSolar: rStar, teffK: 18000, stage: 'main-sequence', spectralClass: 'B', color0: [0.75, 0.85, 1.0], color1: [0.5, 0.7, 1.0] }],
      nebulaEnv: { metallicitySolar: 1.0, feH: 0.0, cToO: 0.55 },
      galaxyEnv: { gasFraction: 0.24 }
    });
    const b = sys.beltZoneAu;
    assert.ok(sys.condensationFrontsAu.rMaxStableAu > 100, `Luminous ${lStar} L_sun rMaxStableAu must exceed 38 AU cap (got ${sys.condensationFrontsAu.rMaxStableAu})`);
    assert.ok(b.innerAu < b.outerAu && b.outerAu < b.kuiperInnerAu && b.kuiperInnerAu < b.kuiperOuterAu,
      `Luminous ${lStar} L_sun belts must stay strictly ordered (got ${JSON.stringify(b)})`);
  }
});
