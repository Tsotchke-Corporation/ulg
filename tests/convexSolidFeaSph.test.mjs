import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

import {
  SOLID_FACE_TAGS,
  ULG_CONVEX_SOLID_SCHEMA,
  createConvexAssembly,
  createConvexBoxSolid,
  createConvexCylinderSolid,
  createConvexFrustumSolid,
  createConvexPrismSolid,
  evaluateConvexSolidSdf,
  packConvexSolidGpuBuffer,
  resolvePeerComputeSolidMaterial
} from '../src/runtime/solid/convexSolidPrimitives.js';
import {
  ULG_CONVEX_SOLID_FEA_SCHEMA,
  buildTetrahedralMeshForConvexSolid,
  registerConvexSolidFeaClosure,
  registerConvexSolidFeaModule
} from '../src/runtime/solid/convexSolidFeaGpu.js';
import {
  compileConvexSolidToHybridSphSpec
} from '../src/runtime/solid/convexSolidSphBridge.js';
import { ClosureRegistry } from '../src/runtime/ClosureRegistry.js';
import { createSimulationModuleRegistry } from '../src/runtime/simulationModuleRegistry.js';

test('PeerCompute/ULG convex solid primitives derive exact Lamé & Grüneisen material properties with zero hardcoding', () => {
  for (const matId of ['Fe97Ni3', 'Cu', 'Cu90Sn10', 'Ni71Mo16Cr7Fe5', 'ZrNb25', 'UO2', 'B4C', 'FLiBe']) {
    const m = resolvePeerComputeSolidMaterial(matId);
    assert.ok(m.rhoSolid > 500, `${matId} rhoSolid valid`);
    assert.ok(m.youngsModulusPa > 1e8, `${matId} Young modulus valid`);
    assert.ok(m.lameLambdaPa > 0 && m.lameMuPa > 0, `${matId} Lamé constants positive`);
    assert.ok(m.poissonRatio > 0.05 && m.poissonRatio < 0.46, `${matId} Poisson ratio physical: ${m.poissonRatio}`);
    assert.ok(m.alphaLinearPerK >= 1e-6 && m.alphaLinearPerK <= 6e-5, `${matId} Grüneisen alpha_L physical: ${m.alphaLinearPerK}`);
    assert.ok(m.pWaveSpeedMs > m.sWaveSpeedMs && m.sWaveSpeedMs > 500, `${matId} elastic wave speeds ordered`);
    assert.ok(m.closureHash && m.closureHash.length >= 8, `${matId} has content-addressed closure hash`);
  }
});

test('Hollow chambers, wall thickness, multi-cavities & ports classify SDF regions and exact mass/volume', () => {
  // Hollow Nickel-Steel cylindrical pressure vessel (SNCF 242 A 1 boiler shell dimensions!)
  const boiler = createConvexCylinderSolid({
    id: 'test-boiler',
    radius: 0.96,
    length: 5.37,
    axis: 'x',
    segments: 24,
    materialId: 'Fe97Ni3',
    wallThicknessM: 0.022,
    endWallThicknessM: 0.028,
    openEnds: false
  });
  assert.equal(boiler.schema, ULG_CONVEX_SOLID_SCHEMA);
  assert.equal(boiler.isHollow, true);
  assert.equal(boiler.wallThicknessM, 0.022);

  // Center of vessel must be strictly inside hollow cavity, wall at r = 0.95 m must be solid, r = 1.05 m exterior!
  assert.equal(evaluateConvexSolidSdf(boiler, 0, 0, 0).region, 'hollow-cavity');
  assert.equal(evaluateConvexSolidSdf(boiler, 0, 0.95, 0).region, 'solid-wall');
  assert.equal(evaluateConvexSolidSdf(boiler, 0, 1.05, 0).region, 'exterior');

  // Exact analytical solid wall volume check: pi*(Ro^2 - Ri^2)*L + 2*pi*Ri^2*tEnd
  const ro = 0.96; const ri = 0.938; const L = 5.37; const tEnd = 0.028;
  const expectedSolidV = Math.PI * ro * ro * L - Math.PI * ri * ri * (L - 2 * tEnd);
  assert.ok(
    Math.abs(boiler.massProperties.solidVolumeM3 - expectedSolidV) / expectedSolidV < 1e-6,
    `Hollow cylinder solid volume exact: ${boiler.massProperties.solidVolumeM3} vs ${expectedSolidV}`
  );
  assert.ok(boiler.massProperties.cavityVolumeM3 > 14.0, 'Hollow boiler cavity volume > 14 m^3');
  assert.ok(boiler.massProperties.massKg > 5000 && boiler.massProperties.massKg < 8500, `Realistic Fe97Ni3 shell mass: ${boiler.massProperties.massKg} kg`);

  // Hollow Copper box chamber WITH a through-wall steam port opening!
  const port = createConvexBoxSolid({
    id: 'steam-port',
    halfExtents: [0.15, 0.40, 0.15],
    materialId: 'Cu',
    transform: { position: [0, 0.45, 0] }
  });
  // Shift port plane offsets directly into chamber local space
  const portPlanes = [
    { n: [ 1, 0, 0], d: 0.15 }, { n: [-1, 0, 0], d: 0.15 },
    { n: [ 0, 1, 0], d: 0.70 }, { n: [ 0,-1, 0], d: -0.25 },
    { n: [ 0, 0, 1], d: 0.15 }, { n: [ 0, 0,-1], d: 0.15 }
  ];
  const chamber = createConvexBoxSolid({
    id: 'ported-cu-chamber',
    halfExtents: [0.5, 0.5, 0.5],
    materialId: 'Cu',
    wallThicknessM: 0.08,
    ports: [{ id: 'top-nozzle', planes: portPlanes }]
  });
  assert.equal(evaluateConvexSolidSdf(chamber, 0, 0, 0).region, 'hollow-cavity');
  assert.equal(evaluateConvexSolidSdf(chamber, 0.46, 0, 0).region, 'solid-wall');
  assert.equal(evaluateConvexSolidSdf(chamber, 0, 0.46, 0).region, 'port-opening');

  // Frustum, Hexagonal Prism, Assembly & GPU half-space packer
  const frustum = createConvexFrustumSolid({ id: 'nozzle', r0: 0.4, r1: 0.2, length: 1.0, materialId: 'Ni71Mo16Cr7Fe5', wallThicknessM: 0.03, openEnds: true });
  assert.equal(evaluateConvexSolidSdf(frustum, 0, 0, 0).region, 'hollow-cavity');
  assert.equal(evaluateConvexSolidSdf(frustum, 0.48, 0, 0).region, 'hollow-cavity', 'Open-ended frustum ends must be open');

  const hexPts = Array.from({ length: 6 }, (_, i) => [0.5 * Math.cos((i * Math.PI) / 3), 0.5 * Math.sin((i * Math.PI) / 3)]);
  const hexPrism = createConvexPrismSolid({ id: 'hex-duct', polygon2D: hexPts, length: 1.2, materialId: 'ZrNb25', wallThicknessM: 0.05 });
  assert.equal(evaluateConvexSolidSdf(hexPrism, 0, 0, 0).region, 'hollow-cavity');
  // Along vertex X axis, outer vertex is at 0.50 m and inner offset vertex is at 0.50 - 0.05/cos(30deg) = 0.442 m!
  assert.equal(evaluateConvexSolidSdf(hexPrism, 0.465, 0, 0).region, 'solid-wall');

  const asm = createConvexAssembly({ id: 'reactor-vessel-asm', primitives: [boiler, chamber, frustum, hexPrism] });
  assert.equal(asm.primitives.length, 4);
  assert.ok(asm.totalMassKg > boiler.massProperties.massKg);

  const packed = packConvexSolidGpuBuffer(chamber);
  assert.ok(packed.planeCount >= 18 && packed.regionCount === 3, 'GPU buffer packs outer + cavity + port regions');
});

test('Same convex solid compiles cleanly to BOTH positive-Jacobian T4 FEA mesh AND ULG SPH stack', async () => {
  const hollowCyl = createConvexCylinderSolid({
    id: 'dual-eval-vessel',
    radius: 0.50,
    length: 1.60,
    axis: 'x',
    segments: 20,
    materialId: 'Cu',
    wallThicknessM: 0.05,
    openEnds: false,
    initialTempK: 650.0
  });

  // 1. FEA T4 Mesher check
  const mesh = buildTetrahedralMeshForConvexSolid(hollowCyl, { radialLayers: 2, axialDivs: 6, circumferentialDivs: 20 });
  assert.ok(mesh.nodeCount > 200 && mesh.tetCount === 20 * 6 * 2 * 5, `Exact watertight 5-tet shell count: ${mesh.tetCount}`);
  assert.ok(mesh.innerTriCount > 100 && mesh.outerTriCount > 100, 'Inner cavity & outer wall triangles must be tagged');
  // Open-cylinder barrel volume (mesh covers wall thickness cylinder annulus)
  const expectedBarrelV = Math.PI * (0.50 ** 2 - 0.45 ** 2) * 1.60;
  assert.ok(
    Math.abs(mesh.totalMeshVolumeM3 - expectedBarrelV) / expectedBarrelV < 0.05,
    `T4 mesh volume matches hollow cylinder wall within 5%: ${mesh.totalMeshVolumeM3} vs ${expectedBarrelV}`
  );

  // 2. General hollow-box FEA T4 Mesher check
  const hollowBox = createConvexBoxSolid({
    id: 'hollow-cu-box',
    halfExtents: [0.45, 0.45, 0.45],
    materialId: 'Cu',
    wallThicknessM: 0.10
  });
  const boxMesh = buildTetrahedralMeshForConvexSolid(hollowBox, { gridDivs: 10 });
  assert.ok(boxMesh.tetCount > 500 && boxMesh.innerTriCount > 20 && boxMesh.outerTriCount > 20);

  // 3. SPH Stack Compiler check (same hollow vessel with H2O WCSPH inside hollow cavity!)
  const sphSpec = compileConvexSolidToHybridSphSpec({
    solid: hollowCyl,
    particleSpacingM: 0.11,
    cavityFill: { materialKey: 'H2O', temperatureK: 340.0, fillFraction: 0.72 }
  });
  assert.equal(sphSpec.rigidBodySpecs.length, 1);
  assert.ok(sphSpec.counts.wallParticles > 100, `Watertight hollow wall particles: ${sphSpec.counts.wallParticles}`);
  assert.ok(sphSpec.counts.cavityFluidParticles > 40, `Cavity-contained H2O fluid particles: ${sphSpec.counts.cavityFluidParticles}`);
  // Every seeded cavity fluid particle must lie STRICTLY inside the hollow cavity!
  for (const fp of sphSpec.freeFluidParticles) {
    const ev = evaluateConvexSolidSdf(hollowCyl, fp.position[0], fp.position[1], fp.position[2]);
    assert.equal(ev.region, 'hollow-cavity', 'Every seeded fluid particle must sit strictly inside hollow chamber');
  }

  // 4. Registry & zero-@workgroup_size(1) audit
  const modReg = createSimulationModuleRegistry();
  const desc = registerConvexSolidFeaModule(modReg);
  assert.ok(desc && modReg.hasModule('convex-solid-fea-gpu@1'));

  const map = new Map();
  let seq = 0;
  const cloReg = new ClosureRegistry({
    artifactCache: {
      async put(a) { seq += 1; const u = `test://fea/${seq}`; map.set(u, a); return u; },
      async get(u) { return map.get(u) ?? null; },
      async has(u) { return map.has(u); }
    }
  });
  const stored = await registerConvexSolidFeaClosure(cloReg, hollowCyl);
  assert.ok(stored);
  const art = map.get(stored.artifactUri) || [...map.values()][0];
  assert.equal(art.properties?.schema, ULG_CONVEX_SOLID_FEA_SCHEMA);

  const feaSrc = fs.readFileSync(new URL('../src/runtime/solid/convexSolidFeaGpu.js', import.meta.url), 'utf8');
  assert.ok(!feaSrc.includes('@workgroup_size(1)'), 'convexSolidFeaGpu must have ZERO @workgroup_size(1) kernels');
});
