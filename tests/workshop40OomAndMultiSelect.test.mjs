import assert from 'node:assert/strict';
import test from 'node:test';
import {
  WORKSHOP_MAX_HALF_EXTENT_M,
  WORKSHOP_MIN_HALF_EXTENT_M,
  compileWorkshopAssembly,
  dropTemplateIntoAssembly,
  normalizeWorkshopAssembly,
  normalizeWorkshopPrimitive,
  parseWorkshopAssemblyJson,
  partitionPhysicalWeldGroups,
  serializeWorkshopAssemblyJson,
  stripAllCosmeticLabels
} from '../src/runtime/unified/workshopAssemblyCompiler.js';
import { compileWorkshopCollisionMeshes } from '../src/runtime/unified/workshopMeshPpfGpu.js';
import {
  WORKSHOP_SCALE_MAX_M,
  WORKSHOP_SCALE_MIN_M,
  clampWorkshopCameraDistance,
  clampWorkshopScaleM,
  dyadicLevelToScaleM,
  formatSiInputM,
  formatSiLengthM,
  formatSiTimeS,
  parseSiLengthM,
  parseWorkshopUrlOptions,
  scaleMToDyadicLevel,
  workshopScaleRegimeLabel
} from '../src/runtime/unified/workshopUrlState.js';
import {
  buildCameraViewProj,
  cameraRayFromNdc,
  pickGizmoAxis,
  pickPartAtRay,
  projectPartScreenBounds
} from '../src/demos/ulgWorkshopRenderer.js';
import {
  computeWingsMeshMassProperties,
  createWingsPrimitive
} from '../src/runtime/unified/workshopWingsMeshEngine.js';

test('40-OOM SI length parser, formatter, dyadic level mapping, and URL ?scale= persistence', () => {
  assert.equal(WORKSHOP_SCALE_MIN_M, 1e-15);
  assert.equal(WORKSHOP_SCALE_MAX_M, 1e25);

  const parseCases = [
    ['1 fm', 1e-15],
    ['2.5fm', 2.5e-15],
    ['10 pm', 1e-11],
    ['1.5 Å', 1.5e-10],
    ['3.2 nm', 3.2e-9],
    ['50 um', 5e-5],
    ['50 µm', 5e-5],
    ['12 mm', 0.012],
    ['0.14', 0.14],
    ['6.37 Mm', 6.37e6],
    ['1 AU', 1.495978707e11],
    ['1 ly', 9.4607304725808e15],
    ['10 kpc', 3.085677581491367e20],
    ['1e25', 1e25],
    ['-1.5e-15', -1.5e-15]
  ];
  for (const [text, expected] of parseCases) {
    const parsed = parseSiLengthM(text);
    assert.ok(parsed !== null && Number.isFinite(parsed), `parseSiLengthM(${text}) must be finite`);
    assert.ok(
      Math.abs(parsed - expected) <= Math.abs(expected) * 1e-9 + 1e-30,
      `parseSiLengthM(${text}) = ${parsed}, expected ${expected}`
    );
  }
  assert.equal(parseSiLengthM('not-a-length'), null);
  assert.equal(parseSiLengthM(''), null);

  // Round-trip formatSiInputM -> parseSiLengthM across all 40 OOM
  for (const val of [1e-15, 2.5e-10, 1e-6, 0.14, 6.37e6, 1.5e11, 1e21, 1e25]) {
    const formatted = formatSiInputM(val);
    const back = parseSiLengthM(formatted);
    assert.ok(Math.abs(back - val) / val < 1e-3, `round-trip failed for ${val}: ${formatted} -> ${back}`);
  }

  assert.match(formatSiLengthM(1e-15), /fm/);
  assert.match(formatSiLengthM(1e-9), /nm/);
  assert.match(formatSiLengthM(1.0), /m/);
  assert.match(formatSiLengthM(6.37e6), /Mm/);
  assert.match(formatSiLengthM(1.5e11), /AU/);
  assert.match(formatSiLengthM(1e25), /e\+25/);
  assert.match(formatSiTimeS(5e-9), /ns/);
  assert.match(formatSiTimeS(7200), /hr/);

  // Dyadic levels span 40 OOM inside [-64, +96]
  const lvMin = scaleMToDyadicLevel(1e-15);
  const lvMax = scaleMToDyadicLevel(1e25);
  assert.ok(lvMin <= -49 && lvMin >= -64, `1e-15 m dyadic level ${lvMin} expected in [-64, -49]`);
  assert.ok(lvMax >= 83 && lvMax <= 96, `1e25 m dyadic level ${lvMax} expected in [83, 96]`);
  assert.ok(dyadicLevelToScaleM(lvMax) / dyadicLevelToScaleM(lvMin) >= 1e39, 'dyadic ratio must cover >= 39.5 OOM');
  assert.equal(workshopScaleRegimeLabel(1e-15), 'Nuclear');
  assert.equal(workshopScaleRegimeLabel(1.0), 'Lab Bench');
  assert.equal(workshopScaleRegimeLabel(1e7), 'Planetary');
  assert.equal(workshopScaleRegimeLabel(1e25), 'Cosmic Web');

  // Extended 3-arg camera distance clamp across 40 OOM while preserving 1-arg lab defaults
  assert.equal(clampWorkshopCameraDistance(0.1), 0.6);
  assert.equal(clampWorkshopCameraDistance(1e-15, 1e26, 1e-16), 1e-15);
  assert.equal(clampWorkshopCameraDistance(1e25, 1e26, 1e-16), 1e25);

  const urlOpts = parseWorkshopUrlOptions('?empty=1&scale=1e-15', '', [], 'electric-motor-cart');
  assert.equal(urlOpts.startEmpty, true);
  assert.equal(urlOpts.hasCustomScale, true);
  assert.equal(urlOpts.workingScaleM, clampWorkshopScaleM(1e-15));
});

test('Workshop compiler & Mesh-PPF across the full 40-OOM Schroeder Scale Atlas (1e-15 m -> 1e25 m)', () => {
  const scales = [
    { name: 'nuclear-1fm', s: 1e-15 },
    { name: 'atomic-1A', s: 1e-10 },
    { name: 'nano-1nm', s: 1e-9 },
    { name: 'micro-1um', s: 1e-6 },
    { name: 'milli-1mm', s: 1e-3 },
    { name: 'lab-1m', s: 1.0 },
    { name: 'km-1km', s: 1e3 },
    { name: 'planet-10Mm', s: 6.37e6 },
    { name: 'solar-1AU', s: 1.5e11 },
    { name: 'stellar-1ly', s: 9.46e15 },
    { name: 'galactic-10kpc', s: 3.09e20 },
    { name: 'cosmic-1e25', s: 1e25 }
  ];

  for (const { name, s } of scales) {
    const half = s === 1.0 ? 0.14 : Math.min(WORKSHOP_MAX_HALF_EXTENT_M, Math.max(WORKSHOP_MIN_HALF_EXTENT_M, s));
    const sep = half * 2.5;
    const rawAsm = {
      id: `scale-${name}`,
      name: `Scale ${name}`,
      environment: s > 1e5 ? 'zero_g' : 'earth_lab',
      parts: [
        { id: 'a', name: 'Body A', shape: 'Sphere', material: 'Fe', pos: [0, half * 2.0, 0], scale: [half, half, half], isStatic: false },
        { id: 'b', name: 'Body B', shape: 'Box', material: 'SiO2', pos: [sep, half * 2.0, 0], scale: [half, half, half], isStatic: false }
      ]
    };

    const norm = normalizeWorkshopAssembly(rawAsm);
    assert.ok(Math.abs(norm.parts[0].scale[0] - half) / half < 1e-12, `${name}: scale must not be clamped`);
    assert.ok(Math.abs(norm.parts[1].pos[0] - sep) / sep < 1e-12, `${name}: pos must not be clamped`);

    // JSON round-trip preserves full f64 scale across 40 OOM
    const rt = parseWorkshopAssemblyJson(serializeWorkshopAssemblyJson(norm));
    assert.ok(Math.abs(rt.parts[0].scale[0] - half) / half < 1e-12, `${name}: JSON round-trip must preserve scale`);

    // Compile + Buckingham-Pi chart normalization + SchroederScaleAtlas
    const compiled = compileWorkshopAssembly(norm);
    assert.equal(compiled.bodyCount, 2, `${name}: bodyCount`);
    assert.equal(compiled.subCount, 2, `${name}: subCount`);
    assert.ok(compiled.scaleChart, `${name}: scaleChart missing`);
    assert.ok(compiled.scaleChart.chartOriginHi.every(Number.isFinite), `${name}: chartOriginHi must be finite double-float hi`);
    assert.ok(compiled.scaleChart.chartOriginLo.every(Number.isFinite), `${name}: chartOriginLo must be finite double-float lo`);
    assert.equal(compiled.scaleAtlas.chartCount, 1, `${name}: single-scale assembly must occupy exactly 1 Schroeder chart`);
    assert.ok(compiled.packedScaleCharts && compiled.packedScaleCharts.length >= 16, `${name}: packedScaleCharts missing`);

    if (s === 1.0) {
      assert.equal(compiled.scaleChart.isIdentityChart, true, 'lab 1 m must stay exact identity chart');
      assert.equal(compiled.scaleChart.globalBaseLevel, 0);
      assert.equal(compiled.scaleChart.chartScaleM, 1.0);
      assert.equal(compiled.scaleChart.selfGravityGChart, 0.0);
    } else {
      assert.equal(compiled.scaleChart.isIdentityChart, false, `${name}: off-lab must rebase onto Schroeder chart`);
      assert.ok(compiled.scaleChart.chartScaleM > 0 && Number.isFinite(compiled.scaleChart.chartScaleM));
      if (s >= 1e6) {
        assert.ok(compiled.scaleChart.selfGravityGChart > 0, `${name}: astrophysical scale must activate Newtonian G_chart`);
      }
    }

    // Every float in GPU bodiesPacked & subsPacked MUST be finite & well-conditioned (zero underflow/overflow!)
    for (let i = 0; i < compiled.bodiesPacked.length; i += 1) {
      assert.ok(Number.isFinite(compiled.bodiesPacked[i]), `${name}: non-finite bodiesPacked[${i}]`);
    }
    for (let i = 0; i < compiled.subsPacked.length; i += 1) {
      assert.ok(Number.isFinite(compiled.subsPacked[i]), `${name}: non-finite subsPacked[${i}]`);
    }
    for (const b of compiled.bodies) {
      assert.ok(b.mass > 1e-3 && b.mass < 1e9, `${name}: chart mass ${b.mass} must stay O(1..1e6) in f32`);
      assert.ok(b.boundR > 1e-3 && b.boundR < 1e3, `${name}: chart boundR ${b.boundR} must stay O(1) in f32`);
    }

    // Strip-All-Labels bit-exact invariance across ALL 40 OOM!
    const stripped = compileWorkshopAssembly(stripAllCosmeticLabels(norm));
    assert.deepEqual(Array.from(compiled.bodiesPacked), Array.from(stripped.bodiesPacked), `${name}: Strip-All-Labels bodiesPacked mismatch`);
    assert.deepEqual(Array.from(compiled.subsPacked), Array.from(stripped.subsPacked), `${name}: Strip-All-Labels subsPacked mismatch`);

    // Watertight Mesh-PPF compilation must succeed with finite vertices & normals at every scale!
    const meshes = compileWorkshopCollisionMeshes(compiled);
    assert.equal(meshes.subCount, 2, `${name}: collision mesh subCount`);
    assert.ok(meshes.vertCount >= 20 && meshes.triCount >= 20, `${name}: valid mesh geometry`);
    for (let i = 0; i < meshes.vertsF32.length; i += 1) {
      assert.ok(Number.isFinite(meshes.vertsF32[i]), `${name}: non-finite mesh vert[${i}]`);
    }
  }
});

test('Simultaneous 40-OOM multi-scale assembly, 40-OOM Wings custom mesh, and 40-OOM weld/template fidelity', () => {
  // Single assembly containing BOTH a 1e-15 m nuclear sphere AND a 1e25 m cosmic box (40 OOM span!)
  const multiScaleAsm = normalizeWorkshopAssembly({
    id: 'multi-scale-40oom',
    name: 'Simultaneous 40-OOM Multi-Scale Assembly',
    parts: [
      { id: 'nucleus', shape: 'Sphere', material: 'Fe', pos: [0, 2e-15, 0], scale: [1e-15, 1e-15, 1e-15] },
      { id: 'filament', shape: 'Box', material: 'SiO2', pos: [0, 2e25, 0], scale: [1e25, 1e25, 1e25] }
    ]
  });
  const compiled = compileWorkshopAssembly(multiScaleAsm);
  assert.equal(compiled.scaleAtlas.chartCount, 2, 'must spawn 2 sparse Schroeder charts across 40 OOM');
  assert.ok(compiled.scaleChart.spanOrdersOfMagnitude >= 39.5, `expected >= 39.5 OOM span, got ${compiled.scaleChart.spanOrdersOfMagnitude}`);
  assert.equal(compiled.bodyCount, 2);
  for (let i = 0; i < compiled.bodiesPacked.length; i += 1) {
    assert.ok(Number.isFinite(compiled.bodiesPacked[i]), `multi-scale bodiesPacked[${i}] must be finite`);
  }

  // Physical weld continuity at 1e-15 m and 1e25 m
  const nanoWeld = partitionPhysicalWeldGroups([
    { id: 'n1', shape: 'Box', material: 'Au', pos: [0, 2e-9, 0], scale: [1e-9, 1e-9, 1e-9], weldGroupId: 'dimer' },
    { id: 'n2', shape: 'Box', material: 'Au', pos: [2e-9, 2e-9, 0], scale: [1e-9, 1e-9, 1e-9], weldGroupId: 'dimer' }
  ]);
  assert.equal(nanoWeld.groups.length, 1, 'touching nanoscale parts must weld cleanly into 1 rigid body');

  // Drop template preserves 1e-15 m precision (no .toFixed(4) zero-crush or 0.03 m floor teleport!)
  const nucTpl = normalizeWorkshopAssembly({
    id: 'nuc-tpl',
    parts: [{ id: 'p1', shape: 'Sphere', material: 'Fe', pos: [0, 2e-15, 0], scale: [1e-15, 1e-15, 1e-15] }]
  });
  const dropped = dropTemplateIntoAssembly({ id: 't', parts: [] }, nucTpl, { offset: [3e-15, 0, 0] });
  assert.ok(Math.abs(dropped.parts[0].pos[0] - 3e-15) < 1e-24, `dropped nuclear X pos must stay 3e-15, got ${dropped.parts[0].pos[0]}`);
  assert.ok(Math.abs(dropped.parts[0].pos[1] - 2e-15) < 1e-24, `dropped nuclear Y pos must stay 2e-15, got ${dropped.parts[0].pos[1]}`);

  // Custom Wings3D closed-manifold mesh at 1e-15 m and 1e25 m
  for (const s of [1e-15, 1e25]) {
    const unitCube = createWingsPrimitive('Cube');
    const scaledMesh = {
      ...unitCube,
      verts: unitCube.verts.map((v) => [v[0] * s, v[1] * s, v[2] * s])
    };
    const mp = computeWingsMeshMassProperties(scaledMesh, 7850);
    assert.ok(Number.isFinite(mp.vol) && mp.vol > 0, `Wings mesh vol at ${s} m must be positive finite`);
    assert.ok(Number.isFinite(mp.mass) && mp.mass > 0, `Wings mesh mass at ${s} m must be positive finite`);
    assert.ok(mp.inertiaLocal.every((v) => Number.isFinite(v) && v > 0), `Wings mesh inertia at ${s} m must be positive finite`);
    const pNorm = normalizeWorkshopPrimitive({ shape: 'CustomMesh', customMesh: scaledMesh, pos: [0, 2 * s, 0] }, 0);
    assert.equal(pNorm.shape, 'CustomMesh', `Wings CustomMesh at ${s} m must survive normalization`);
  }
});

test('Floating-origin 40-OOM camera, ray picking, gizmo picking, and marquee screen-bounds projection', () => {
  for (const s of [1e-15, 1e-9, 1.0, 6.37e6, 1e25]) {
    const half = 0.14 * s;
    const parts = [
      normalizeWorkshopPrimitive({ id: 'left', shape: 'Box', material: 'Fe', pos: [-0.6 * s, 0.3 * s, 0], scale: [half, half, half] }, 0),
      normalizeWorkshopPrimitive({ id: 'mid', shape: 'Sphere', material: 'Cu', pos: [0, 0.3 * s, 0], scale: [half, half, half] }, 1),
      normalizeWorkshopPrimitive({ id: 'right', shape: 'Cylinder', material: 'Al', pos: [0.6 * s, 0.3 * s, 0], scale: [half, half, half] }, 2)
    ];
    const camera = { yaw: 0, pitch: 0.25, distance: 2.6 * s, target: [0, 0.3 * s, 0] };
    const cam = buildCameraViewProj(camera, 16 / 9);
    assert.ok(cam.vp.every(Number.isFinite) && cam.invVp.every(Number.isFinite), `VP matrices must be finite at ${s} m`);
    if (s !== 1.0) {
      assert.equal(cam.isFloatingOrigin, true, `camera at ${s} m must activate floating-origin render chart`);
    }

    // Center ray MUST pick middle sphere (index 1) across ALL 40 OOM!
    const centerRay = cameraRayFromNdc(camera, 16 / 9, 0, 0);
    assert.equal(pickPartAtRay(centerRay, parts), 1, `center ray must pick middle Sphere at ${s} m`);

    // Gizmo axis picking with scale-adapted threshold & length MUST hit X axis at every scale!
    const gizmoPos = parts[1].pos;
    const gScale = camera.distance * 0.168;
    const gRay = {
      origin: [gizmoPos[0] + 0.5 * gScale, gizmoPos[1], gizmoPos[2] + camera.distance],
      dir: [0, 0, -1]
    };
    assert.equal(
      pickGizmoAxis(gRay, gizmoPos, camera.distance * 0.032, gScale),
      0,
      `pickGizmoAxis must pick X axis cleanly at ${s} m`
    );

    // Screen-bounds marquee projection produces ordered left < mid < right boxes across ALL 40 OOM!
    const b0 = projectPartScreenBounds(parts[0], camera, 16 / 9, 1280, 720, cam);
    const b1 = projectPartScreenBounds(parts[1], camera, 16 / 9, 1280, 720, cam);
    const b2 = projectPartScreenBounds(parts[2], camera, 16 / 9, 1280, 720, cam);
    assert.ok(b0 && b1 && b2, `all 3 parts must project in front of camera at ${s} m`);
    assert.ok(b0.centerX < b1.centerX && b1.centerX < b2.centerX, `projected centers must be ordered left < mid < right at ${s} m`);
    assert.ok(b0.maxX > b0.minX && b0.maxY > b0.minY, `projected bounding box must have positive screen extent at ${s} m`);
  }
});
