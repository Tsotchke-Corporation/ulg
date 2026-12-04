import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { ArtifactCache } from '../src/runtime/ArtifactCache.js';
import { ClosureRegistry } from '../src/runtime/ClosureRegistry.js';
import {
  HYDRO_PARTICLE_STRIDE_FLOATS,
  createSelfGravitatingHydroEngine,
  selfGravitatingHydroWgsl
} from '../src/runtime/sph/selfGravitatingHydroGpu.js';
import {
  nuclearSaturationPressurePa,
  registerPlasmaFusionClosureArtifact
} from '../src/runtime/astrophysics/hydrogenStellarClosure.js';
import {
  NEBULA_INITIAL_CONDITIONS,
  createHydrogenNebulaInitialBodies
} from '../src/runtime/astrophysics/nebulaInitialConditions.js';
import {
  buildStellarMlsMpmInitialParcels,
  deriveStellarHomologyCoreTempK
} from '../src/runtime/astrophysics/stellarMlsMpmFusionGpu.js';

const ROOT = path.resolve(import.meta.dirname, '..');

test('Star Spec anti-hack static gate: zero origin hacks, zero logT_virial target, zero CPU mirror solver, zero canned visual props or scripted animations in Stellar Genesis', () => {
  for (const forbidden of [
    'supernova', 'bounce_pulse', 'post_ms_contract',
    'solar-nebula', 'massive-supernova', 'binary-nursery',
    'inner_accum', 'inner_grid', 'inner_half',
    'acc_core_eos', 'logT_virial', 'v_rad_now',
    'length(self_pm.xyz)', 'length(pm.xyz)', 'length(pos)',
    'stepCpuFallbackSelfGravitatingHydro'
  ]) {
    assert.equal(selfGravitatingHydroWgsl.includes(forbidden), false,
      `General runtime WGSL kernel must not contain origin/preset/virial hack token "${forbidden}"`);
  }

  const engineSrc = fs.readFileSync(path.join(ROOT, 'src/runtime/sph/selfGravitatingHydroGpu.js'), 'utf8');
  assert.equal(engineSrc.includes('stepCpuFallbackSelfGravitatingHydro'), false,
    'Production CPU mirror solver must be deleted (GPU-native only)');
  assert.equal(engineSrc.includes('outer_tree'), false,
    'Private Barnes-Hut octree must be deleted in favor of canonical SchroederScaleAtlas multipole');
  assert.ok(engineSrc.includes('createSchroederScaleAtlasGravitySolverWebGpu'),
    'selfGravitatingHydroGpu.js must wire canonical SchroederScaleAtlas multipole gravity');

  const universesFiles = [
    'src/demos/ulgUniversesDemo.js',
    'src/demos/ulgUniversesPhysics.js',
    'src/demos/ulgUniversesRenderer.js'
  ];
  for (const rel of universesFiles) {
    const demoSrc = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    for (const forbiddenProp of [
      'isBinary', 'binaryGlowLeft', 'binaryGlowRight',
      'primaryStarGlow', 'outerCoronaGlow',
      'bhHorizonMesh', 'bhPhotonRing', 'bhAccretionDisk',
      'snShockShell', 'snShockRing', 'jetTop', 'jetBot',
      'protonA', 'protonB', 'h2BondCyl', 'coulombBarrierMesh', 'fusionFlashGlow'
    ]) {
      assert.equal(demoSrc.includes(forbiddenProp), false,
        `${rel} must not contain bespoke/canned/scripted prop "${forbiddenProp}"`);
    }
  }

  const presenterSrc = fs.readFileSync(path.join(ROOT, 'src/runtime/residentGpuPresenter.js'), 'utf8');
  assert.equal(presenterSrc.includes('radiusDist.lessThan(float(2.4))'), false,
    'residentGpuPresenter.js must not anchor galactic bulge color to world origin (0,0,0)');

  // Strictly GPU-native: fails closed when WebGPU device is absent
  const bodies = createHydrogenNebulaInitialBodies({ count: 256, preset: 'solar-nebula', seed: 7 });
  assert.throws(() => createSelfGravitatingHydroEngine({ device: null, initialBodies: bodies }),
    /WebGPU GPUDevice/);
});

test('Nuclear-saturation EOS wall vanishes at solar and white-dwarf densities and stiffens above core-collapse density', () => {
  assert.equal(nuclearSaturationPressurePa(1.5e5), 0);
  assert.equal(nuclearSaturationPressurePa(1e9), 0);
  assert.ok(nuclearSaturationPressurePa(1e10) > 1e24);
});

test('Plasma EOS closure registers cleanly in ULG ClosureRegistry with validity domain checks', async () => {
  const cache = new ArtifactCache();
  const registry = new ClosureRegistry({ artifactCache: cache });
  const { ref, artifact } = await registerPlasmaFusionClosureArtifact({ closureRegistry: registry });
  assert.ok(ref?.uri);
  const resolved = await registry.resolve({
    closureKind: artifact.closureKind,
    inputHash: artifact.inputHash,
    methodHash: artifact.methodHash,
    point: { log10Rho: 5.0, log10T: 7.2 }
  });
  assert.equal(resolved.validity, 'in-range');
  assert.equal(resolved.closure.provenance.validation.scientificValidation, false);
});

test('Nebula initial conditions support arbitrary centerOffset translation and symmetric twin-lobe core boost', () => {
  assert.equal(Object.keys(NEBULA_INITIAL_CONDITIONS).length, 3);
  const originBodies = createHydrogenNebulaInitialBodies({ count: 512, preset: 'solar-nebula', seed: 1939 });
  const shiftedBodies = createHydrogenNebulaInitialBodies({
    count: 512,
    preset: 'solar-nebula',
    seed: 1939,
    centerOffset: [3.5, -1.5, 2.0]
  });
  assert.equal(originBodies.length, 512 * HYDRO_PARTICLE_STRIDE_FLOATS);
  for (let i = 0; i < 512; i += 1) {
    const o = i * HYDRO_PARTICLE_STRIDE_FLOATS;
    assert.ok(Math.abs((shiftedBodies[o + 0] - originBodies[o + 0]) - 3.5) < 1e-5);
    assert.ok(Math.abs((shiftedBodies[o + 1] - originBodies[o + 1]) - (-1.5)) < 1e-5);
    assert.ok(Math.abs((shiftedBodies[o + 2] - originBodies[o + 2]) - 2.0) < 1e-5);
    assert.equal(shiftedBodies[o + 8], originBodies[o + 8]);
    assert.equal(shiftedBodies[o + 9], originBodies[o + 9]);
  }

  // Twin-lobe binary: both lobes must have symmetric elevated local core density around x = +-4.5, NOT (0,0,0)
  const binBodies = createHydrogenNebulaInitialBodies({ count: 1024, preset: 'binary-nursery', seed: 1939 });
  let leftPeakRho = -99;
  let rightPeakRho = -99;
  for (let i = 0; i < 1024; i += 1) {
    const o = i * HYDRO_PARTICLE_STRIDE_FLOATS;
    if (binBodies[o + 0] < -2.0 && binBodies[o + 9] > leftPeakRho) leftPeakRho = binBodies[o + 9];
    if (binBodies[o + 0] > 2.0 && binBodies[o + 9] > rightPeakRho) rightPeakRho = binBodies[o + 9];
  }
  assert.ok(leftPeakRho > -15.0 && rightPeakRho > -15.0,
    `Both binary lobes must have elevated local core density (left=${leftPeakRho}, right=${rightPeakRho})`);
  assert.ok(Math.abs(leftPeakRho - rightPeakRho) < 0.2);
});

test('L3 MLS-MPM stellar core scales coreTempK by Kippenhahn-Weigert mass homology and forwards xZ0 cleanly', () => {
  const tM3v = deriveStellarHomologyCoreTempK({ stellarClass: 'main-sequence-star', starMassSolar: 0.34 });
  const tSol = deriveStellarHomologyCoreTempK({ stellarClass: 'main-sequence-star', starMassSolar: 1.0 });
  const tB5v = deriveStellarHomologyCoreTempK({ stellarClass: 'main-sequence-star', starMassSolar: 5.0 });
  assert.ok(tM3v > 7e6 && tM3v < 1.0e7, `0.34 M_sun M3V red dwarf T_c=${(tM3v / 1e6).toFixed(2)} MK must be 7..10 MK`);
  assert.ok(Math.abs(tSol - 1.56e7) < 1e5, `1.0 M_sun solar T_c=${tSol}`);
  assert.ok(tB5v > 2.4e7 && tB5v < 3.4e7, `5.0 M_sun B5V T_c=${(tB5v / 1e6).toFixed(2)} MK`);
  // Explicit coreTempK override still honored verbatim; null/0/NaN inputs safely fall back to profile defaults (never 0 K!)
  assert.equal(deriveStellarHomologyCoreTempK({ stellarClass: 'main-sequence-star', starMassSolar: 0.34, coreTempK: 9.1e6 }), 9.1e6);
  assert.equal(deriveStellarHomologyCoreTempK({ stellarClass: 'main-sequence-star', starMassSolar: 1.0, coreTempK: null }), 1.56e7);
  assert.equal(deriveStellarHomologyCoreTempK({ stellarClass: 'main-sequence-star', starMassSolar: null }), 1.56e7);
  assert.equal(deriveStellarHomologyCoreTempK({ stellarClass: 'main-sequence-star', starMassSolar: 0, coreTempK: Number.NaN }), 1.56e7);
  assert.equal(deriveStellarHomologyCoreTempK({ stellarClass: 'main-sequence-star', starMassSolar: '   ', coreTempK: false }), 1.56e7);
  assert.ok(Math.abs(deriveStellarHomologyCoreTempK({ stellarClass: 'unknown-class', starMassSolar: 0.34 }) - tM3v) < 1e-3);

  // Brown dwarfs scale monotonically across 0.01..0.045..0.075 M_sun; M9V 0.08 M_sun stays below 4.2 MK
  const tBd01 = deriveStellarHomologyCoreTempK({ stellarClass: 'brown-dwarf', starMassSolar: 0.01 });
  const tBd45 = deriveStellarHomologyCoreTempK({ stellarClass: 'brown-dwarf', starMassSolar: 0.045 });
  const tBd75 = deriveStellarHomologyCoreTempK({ stellarClass: 'brown-dwarf', starMassSolar: 0.075 });
  const tM9v = deriveStellarHomologyCoreTempK({ stellarClass: 'main-sequence-star', starMassSolar: 0.08 });
  assert.ok(tBd01 < tBd45 && tBd45 < tBd75, `Brown dwarf T_c must increase monotonically with mass (${tBd01}, ${tBd45}, ${tBd75})`);
  assert.ok(Math.abs(tBd45 - 1.8e6) < 1e4, `0.045 M_sun brown dwarf T_c must equal profile 1.80 MK, got ${tBd45}`);
  assert.ok(tM9v > 3.2e6 && tM9v < 4.2e6, `0.08 M_sun M9V T_c=${tM9v / 1e6} MK`);

  // buildStellarMlsMpmInitialParcels honors caller (xH0, xHe0, xZ0) composition & exact X + Y + Z === 1
  const lowZ = buildStellarMlsMpmInitialParcels({ count: 512, stellarClass: 'main-sequence-star', starMassSolar: 0.34, coreTempK: tM3v, xZ0: 0.002 });
  const hiZ = buildStellarMlsMpmInitialParcels({ count: 512, stellarClass: 'main-sequence-star', starMassSolar: 0.34, coreTempK: tM3v, xZ0: 0.15 });
  const nullZ = buildStellarMlsMpmInitialParcels({ count: 128, stellarClass: 'main-sequence-star', xZ0: null });
  const measureMeans = (buf, n = 512) => {
    let sx = 0; let sy = 0; let sz = 0;
    for (let i = 0; i < n; i += 1) {
      const o = i * 16;
      const tot = buf[o + 10] + buf[o + 14] + buf[o + 12] + buf[o + 15];
      assert.ok(Math.abs(tot - 1.0) < 1e-5, `Parcel mass fractions must sum to 1 (got ${tot})`);
      sx += buf[o + 10]; sy += buf[o + 14]; sz += buf[o + 12] + buf[o + 15];
    }
    return { meanX: sx / n, meanY: sy / n, meanZ: sz / n };
  };
  assert.ok(Math.abs(measureMeans(lowZ).meanZ - 0.002) < 1e-4, `meanZ(lowZ) must match 0.002`);
  assert.ok(Math.abs(measureMeans(hiZ).meanZ - 0.15) < 1e-3, `meanZ(hiZ) must match 0.15 without renormalization drift`);
  assert.ok(measureMeans(nullZ, 128).meanZ > 0.01, `xZ0: null must keep profile metallicity, not strip metals to 0`);

  // Exact (xH0, xHe0, xZ0) rescaling parity on Pop III (zero coreHeBump) & pure-He stars (no spurious 5% H floor!)
  const pScale = measureMeans(buildStellarMlsMpmInitialParcels({ count: 128, stellarClass: 'pop3-first-gen', xH0: 0.8, xHe0: 0.4, xZ0: 0.15 }), 128);
  assert.ok(Math.abs(pScale.meanX - (0.85 * 2 / 3)) < 1e-4 && Math.abs(pScale.meanY - (0.85 / 3)) < 1e-4 && Math.abs(pScale.meanZ - 0.15) < 1e-4,
    `Scaled (0.8, 0.4, 0.15) must preserve 2:1 H:He ratio, got ${JSON.stringify(pScale)}`);
  const pZeroH = measureMeans(buildStellarMlsMpmInitialParcels({ count: 128, stellarClass: 'main-sequence-star', xH0: 0, xHe0: 0, xZ0: 0.15 }), 128);
  assert.ok(pZeroH.meanX < 1e-5 && Math.abs(pZeroH.meanY - 0.85) < 1e-4 && Math.abs(pZeroH.meanZ - 0.15) < 1e-4,
    `(0, 0, 0.15) must remain pure He+Z without inverting to H, got ${JSON.stringify(pZeroH)}`);
});
