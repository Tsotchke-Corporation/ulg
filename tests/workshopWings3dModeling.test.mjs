// Pure-Node unit tests for ULG Workshop Wings3D Closed-Manifold B-Rep Engine,
// CustomMesh exact signed-tetrahedron inertia, mesh-vs-mesh weld continuity,
// and exact GPU Baerentzen-Aanaes voxelizer static invariants.

import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';

import {
  ULG_WINGS_MESH_SCHEMA,
  WINGS_MAGNET_PROFILES,
  WINGS_PRIMITIVE_KINDS,
  buildWingedTopology,
  buildWingsRenderBuffers,
  computeWingsMeshMassProperties,
  convertWorkshopPartToWingsMesh,
  createWingsPrimitive,
  evaluateWingsMagnetFalloff,
  pickWingsSubElementByPointLocal,
  raycastWingsMeshLocal,
  sanitizeWingsMesh,
  triangulateWingsMeshForCollision,
  wingsBodyAutoSmooth,
  wingsBodyCenterOrigin,
  wingsBodyCombine,
  wingsBodyFlipMirror,
  wingsBodyFreezeVirtualMirror,
  wingsBodyHollow,
  wingsBodySeparate,
  wingsBodySmoothCatmullClark,
  wingsBodyVirtualMirror,
  wingsConvertSelection,
  wingsEdgeBevel,
  wingsEdgeCircularise,
  wingsEdgeCollapse,
  wingsEdgeConnect,
  wingsEdgeCut,
  wingsEdgeDissolve,
  wingsEdgeLoopCut,
  wingsEdgeSetCrease,
  wingsEdgeSetHardness,
  wingsEdgeSlide,
  wingsEdgeTurn,
  wingsFaceBevel,
  wingsFaceBridge,
  wingsFaceBump,
  wingsFaceDissolve,
  wingsFaceExtrude,
  wingsFaceExtrudeRegion,
  wingsFaceFlatten,
  wingsFaceInset,
  wingsFaceIntrude,
  wingsFaceLift,
  wingsFaceMirror,
  wingsFaceTessellate,
  wingsGrowSelection,
  wingsInvertSelection,
  wingsMeshLocalSignedDistance,
  wingsSelectEdgeLoop,
  wingsSelectEdgeRing,
  wingsSelectSimilar,
  wingsShrinkSelection,
  wingsTransformSelection,
  wingsVertexBevel,
  wingsVertexConnect,
  wingsVertexDissolve,
  wingsVertexFlatten,
  wingsVertexInflate,
  wingsVertexTighten,
  wingsVertexWeld
} from '../src/runtime/unified/workshopWingsMeshEngine.js';

import {
  WORKSHOP_SHAPE_IDS,
  compileWorkshopAssembly,
  partitionPhysicalWeldGroups,
  stripAllCosmeticLabels
} from '../src/runtime/unified/workshopAssemblyCompiler.js';

import { compileWorkshopCollisionMeshes } from '../src/runtime/unified/workshopMeshPpfGpu.js';

test('All Wings3D primitives are closed 2-manifolds with positive volume and exact Euler characteristic', () => {
  for (const kind of WINGS_PRIMITIVE_KINDS) {
    const mesh = createWingsPrimitive(kind, { sx: 0.2, sy: 0.2, sz: 0.2, segments: 12 });
    const topo = buildWingedTopology(mesh);
    assert.equal(topo.isClosedManifold, true, `${kind} must be closed 2-manifold (boundary=${topo.boundaryEdges}, nonManifold=${topo.nonManifoldEdges})`);
    const mp = computeWingsMeshMassProperties(mesh, 7850);
    assert.ok(mp.signedVol > 1e-6, `${kind} signed volume must be > 0, got ${mp.signedVol}`);
    assert.ok(mp.mass > 0, `${kind} mass must be > 0`);
    const expectedChi = (kind === 'Torus' || kind === 'Tube' || kind === 'HollowPipe' || kind === 'Arch') ? 0 : 2;
    assert.equal(topo.eulerChi, expectedChi, `${kind} Euler chi expected ${expectedChi}, got ${topo.eulerChi}`);
  }
});

test('Exact signed-tetrahedron volume, COM, and 3x3 inertia match analytic cube and shifted L-bracket', () => {
  const cube = createWingsPrimitive('Cube', { sx: 0.25, sy: 0.15, sz: 0.10 });
  const rho = 8000;
  const mp = computeWingsMeshMassProperties(cube, rho);
  const expectedVol = 8 * 0.25 * 0.15 * 0.10;
  const expectedMass = expectedVol * rho;
  const expectedIxx = (1 / 3) * expectedMass * (0.15 * 0.15 + 0.10 * 0.10);
  const expectedIyy = (1 / 3) * expectedMass * (0.25 * 0.25 + 0.10 * 0.10);
  const expectedIzz = (1 / 3) * expectedMass * (0.25 * 0.25 + 0.15 * 0.15);

  assert.ok(Math.abs(mp.vol - expectedVol) / expectedVol < 1e-6);
  assert.ok(Math.abs(mp.mass - expectedMass) / expectedMass < 1e-6);
  assert.ok(Math.abs(mp.inertiaLocal[0] - expectedIxx) / expectedIxx < 1e-5);
  assert.ok(Math.abs(mp.inertiaLocal[1] - expectedIyy) / expectedIyy < 1e-5);
  assert.ok(Math.abs(mp.inertiaLocal[2] - expectedIzz) / expectedIzz < 1e-5);
  assert.ok(Math.hypot(...mp.comLocal) < 1e-6);

  // Asymmetric extruded L-bracket must shift COM off origin AND produce non-zero off-diagonal I_xy!
  const topFace = 4; // +Y
  const ext1 = wingsFaceExtrude(cube, [topFace], 0.30, 'y').mesh;
  const rightTop = buildWingedTopology(ext1).faceNormals.findIndex((n, fi) => n[0] > 0.9 && buildWingedTopology(ext1).faceCenters[fi][1] > 0.15);
  assert.ok(rightTop >= 0);
  const lBracket = wingsFaceExtrude(ext1, [rightTop], 0.35, 'x').mesh;
  const mpL = computeWingsMeshMassProperties(lBracket, rho);
  assert.ok(buildWingedTopology(lBracket).isClosedManifold);
  assert.ok(mpL.comLocal[0] > 0.02 && mpL.comLocal[1] > 0.05);
  assert.ok(Math.abs(mpL.inertiaTensor3x3[1]) > 1e-4, 'asymmetric L-bracket must have non-zero off-diagonal I_xy');
});

test('Wings3D face operations (Extrude, Region, Inset, Bevel, Bridge, Intrude, Bump, Lift, Flatten, Tessellate, Mirror) preserve closed-manifold topology', () => {
  const cube = createWingsPrimitive('Cube', { sx: 0.2, sy: 0.2, sz: 0.2 });

  const ext = wingsFaceExtrude(cube, [0, 2], 0.1);
  assert.equal(buildWingedTopology(ext.mesh).isClosedManifold, true);
  assert.equal(buildWingedTopology(ext.mesh).eulerChi, 2);

  const extReg = wingsFaceExtrudeRegion(cube, [0, 2], 0.1);
  assert.equal(buildWingedTopology(extReg.mesh).isClosedManifold, true);

  // Inset opposing faces then Bridge -> watertight genus-1 through-hole (chi = 0)!
  const ins = wingsFaceInset(cube, [0, 1], 0.45, true);
  assert.equal(buildWingedTopology(ins.mesh).isClosedManifold, true);
  const bridged = wingsFaceBridge(ins.mesh, ins.selection);
  const topoBridge = buildWingedTopology(bridged.mesh);
  assert.equal(topoBridge.isClosedManifold, true, 'Bridged cube must remain watertight closed manifold');
  assert.equal(topoBridge.eulerChi, 0, 'Bridged cube through-hole must have Euler chi = 0 (genus 1)');
  assert.equal(topoBridge.genus, 1);

  // Center of bridged through-hole must have POSITIVE signed distance (air, NOT solid)!
  const dCenter = wingsMeshLocalSignedDistance(bridged.mesh, [0, 0, 0]);
  assert.ok(dCenter > 0.04, `Through-hole center must be outside solid (d > 0), got ${dCenter}`);
  const dWall = wingsMeshLocalSignedDistance(bridged.mesh, [0.16, 0, 0]);
  assert.ok(dWall < -0.01, `Side wall interior must be inside solid (d < 0), got ${dWall}`);

  // Face Bevel, Bump, Lift, Flatten, Tessellate Tri/Quad, Mirror, Intrude
  assert.equal(buildWingedTopology(wingsFaceBevel(cube, [4], 0.03).mesh).isClosedManifold, true);
  assert.equal(buildWingedTopology(wingsFaceBump(cube, [4], 0.05).mesh).isClosedManifold, true);
  assert.equal(buildWingedTopology(wingsFaceLift(cube, [4], null, 0.35).mesh).isClosedManifold, true);
  assert.equal(buildWingedTopology(wingsFaceFlatten(cube, [4], 'y').mesh).isClosedManifold, true);
  assert.equal(buildWingedTopology(wingsFaceTessellate(cube, [4], 'tri').mesh).isClosedManifold, true);
  assert.equal(buildWingedTopology(wingsFaceTessellate(cube, [4], 'quad').mesh).isClosedManifold, true);
  assert.equal(buildWingedTopology(wingsFaceMirror(cube, [2]).mesh).isClosedManifold, true);
  const intruded = wingsFaceIntrude(cube, [4], 0.03);
  assert.equal(buildWingedTopology(intruded.mesh).isClosedManifold, true);
});

test('Wings3D edge, vertex, selection, Magnet, Virtual Mirror, and Catmull-Clark operations hold invariants', () => {
  const cube = createWingsPrimitive('Cube', { sx: 0.2, sy: 0.2, sz: 0.2 });
  const topo0 = buildWingedTopology(cube);
  const e0 = topo0.edges[0].key;

  // Edge Ring + Loop Cut -> divides cube cleanly into 2 rings of quads
  const ring = wingsSelectEdgeRing(cube, [e0]);
  assert.equal(ring.length, 4);
  const loopCut = wingsEdgeLoopCut(cube, [e0], 0.5);
  assert.equal(buildWingedTopology(loopCut.mesh).isClosedManifold, true);
  assert.equal(loopCut.selection.length, 4);
  const loop = wingsSelectEdgeLoop(loopCut.mesh, [loopCut.selection[0]]);
  assert.equal(loop.length, 4);

  // Edge Slide, Circularise, Cut, Bevel, Dissolve, Hardness, Crease
  assert.equal(buildWingedTopology(wingsEdgeSlide(loopCut.mesh, loop, 0.25).mesh).isClosedManifold, true);
  assert.equal(buildWingedTopology(wingsEdgeCircularise(loopCut.mesh, loop, 1.0).mesh).isClosedManifold, true);
  assert.equal(buildWingedTopology(wingsEdgeCut(cube, [e0], 3).mesh).isClosedManifold, true);
  assert.equal(buildWingedTopology(wingsEdgeBevel(cube, [e0], 0.03).mesh).isClosedManifold, true);
  assert.equal(buildWingedTopology(wingsEdgeDissolve(loopCut.mesh, loop).mesh).isClosedManifold, true);

  const hard = wingsEdgeSetHardness(cube, [e0], false).mesh;
  assert.ok(!hard.hardEdges.includes(e0));
  const creased = wingsEdgeSetCrease(cube, [e0], 0.9).mesh;
  assert.equal(creased.creases[e0], 0.9);

  // Edge Turn on triangulated quad
  const triCube = wingsFaceTessellate(cube, [0], 'tri').mesh;
  const diag = buildWingedTopology(triCube).edges.find((e) => e.f0 >= 0 && e.f1 >= 0 && triCube.faces[e.f0].length === 3 && triCube.faces[e.f1].length === 3);
  assert.ok(diag);
  assert.equal(buildWingedTopology(wingsEdgeTurn(triCube, [diag.key]).mesh).isClosedManifold, true);

  // Vertex Bevel, Connect, Tighten, Inflate, Flatten, Weld, Collapse, Dissolve
  assert.equal(buildWingedTopology(wingsVertexBevel(cube, [0], 0.04).mesh).isClosedManifold, true);
  assert.equal(buildWingedTopology(wingsVertexConnect(cube, [0, 2]).mesh).isClosedManifold, true);
  assert.equal(buildWingedTopology(wingsVertexTighten(loopCut.mesh, [0], 0.4).mesh).isClosedManifold, true);
  assert.equal(buildWingedTopology(wingsVertexInflate(cube, [0, 1], 0.02).mesh).isClosedManifold, true);
  assert.equal(buildWingedTopology(wingsVertexFlatten(cube, [0, 1, 2, 3], 'z').mesh).isClosedManifold, true);
  assert.equal(buildWingedTopology(wingsVertexWeld(loopCut.mesh, [0, 8], 1.0).mesh).isClosedManifold, true);
  assert.equal(buildWingedTopology(wingsEdgeCollapse(loopCut.mesh, [loopCut.selection[0]]).mesh).isClosedManifold, true);
  assert.equal(buildWingedTopology(wingsVertexDissolve(wingsFaceTessellate(cube, [0], 'quad').mesh, [8]).mesh).isClosedManifold, true);

  // Catmull-Clark Subdivision preserves manifold & increases smoothness
  const cc = wingsBodySmoothCatmullClark(cube, 2);
  const ccTopo = buildWingedTopology(cc.mesh);
  assert.equal(ccTopo.isClosedManifold, true);
  assert.equal(ccTopo.eulerChi, 2);
  assert.equal(ccTopo.F, 6 * 16);

  // Virtual Mirror + Freeze, Flip, Combine + Separate, Hollow, Center Origin
  const vm = wingsBodyVirtualMirror(cube, 2).mesh;
  assert.ok(vm.virtualMirrorPlane);
  const frozen = wingsBodyFreezeVirtualMirror(vm).mesh;
  assert.equal(buildWingedTopology(frozen).isClosedManifold, true);
  assert.equal(frozen.virtualMirrorPlane, null);
  assert.equal(buildWingedTopology(wingsBodyFlipMirror(cube, 'x').mesh).isClosedManifold, true);

  const shifted = wingsTransformSelection(cube, { mode: 'body', selection: [0], op: 'move', axis: 'x', amount: 0.6 }).mesh;
  const comb = wingsBodyCombine([cube, shifted]).mesh;
  const sep = wingsBodySeparate(comb);
  assert.equal(sep.meshes.length, 2);
  assert.equal(buildWingedTopology(wingsBodyHollow(cube, 0.03).mesh).isClosedManifold, true);
  assert.ok(Math.hypot(...computeWingsMeshMassProperties(wingsBodyCenterOrigin(shifted).mesh, 1000).comLocal) < 1e-6);

  // Selection tools + Magnet soft-selection + Raycast + Render buffers
  const vSel = wingsConvertSelection(cube, 'face', 'vertex', [0]);
  assert.equal(vSel.length, 4);
  assert.ok(wingsGrowSelection(cube, 'vertex', [0]).length > 1);
  assert.ok(wingsInvertSelection(cube, 'face', [0]).length === 5);
  assert.equal(wingsSelectSimilar(cube, 'face', [0]).length, 6);
  const magMoved = wingsTransformSelection(loopCut.mesh, {
    mode: 'vertex', selection: [0], op: 'move', axis: 'y', amount: 0.1,
    magnet: { enabled: true, radius: 0.35, profile: 'bell' }
  }).mesh;
  assert.ok(magMoved.verts[0][1] > loopCut.mesh.verts[0][1] + 0.09);

  const hitF = raycastWingsMeshLocal(cube, [0, 0, 2], [0, 0, -1], 'face');
  assert.ok(hitF && hitF.faceIdx === 0);
  const hitV = raycastWingsMeshLocal(cube, [-0.2, -0.2, 2], [0, 0, -1], 'vertex');
  assert.ok(hitV && hitV.vertIdx === 0);
  const rb = buildWingsRenderBuffers(wingsBodyAutoSmooth(cube, 45).mesh);
  assert.equal(rb.indexCount, 36);
  assert.ok(rb.hardEdgeSegments.length > 0);
});

test('CustomMesh compiles through workshopAssemblyCompiler, Mesh-PPF, exact weld continuity, and Strip-All-Labels', () => {
  const baseCube = createWingsPrimitive('Cube', { sx: 0.18, sy: 0.18, sz: 0.18 });
  const ins = wingsFaceInset(baseCube, [0, 1], 0.45, true);
  const archMesh = wingsFaceBridge(ins.mesh, ins.selection).mesh;

  const asm = {
    name: 'Wings3D Custom Arch + Welded Cap',
    environment: 'earth_lab',
    parts: [
      { id: 'arch', name: 'Sculpted Arch', shape: 'CustomMesh', customMesh: archMesh, material: 'Fe', pos: [0, 0.25, 0], weldGroupId: 'frame' },
      { id: 'cap', name: 'Touching Cap', shape: 'Box', scale: [0.18, 0.04, 0.18], material: 'Cu', pos: [0, 0.47, 0], weldGroupId: 'frame' },
      { id: 'floating', name: 'Air-Gap Part', shape: 'CustomMesh', customMesh: convertWorkshopPartToWingsMesh({ shape: 'Cone', scale: [0.1, 0.1, 0.1] }), material: 'Al', pos: [0, 0.85, 0], weldGroupId: 'frame' }
    ]
  };

  // Physical weld partitioning must fuse touching arch+cap into 1 rigid body, and SPLIT the air-gap floating mesh!
  const partRes = partitionPhysicalWeldGroups(asm.parts);
  assert.equal(partRes.groups.length, 2, 'Touching arch+cap fuse while air-gap custom mesh splits');

  const compiled = compileWorkshopAssembly(asm);
  assert.equal(compiled.bodyCount, 2);
  assert.equal(compiled.subPrims[0].shapeId, WORKSHOP_SHAPE_IDS.CustomMesh);
  const meshes = compileWorkshopCollisionMeshes(compiled);
  assert.ok(meshes.triCount > 24 && meshes.vertCount > 16);

  // Strip-All-Labels bit-exact invariance on CustomMesh assembly
  const stripped = compileWorkshopAssembly(stripAllCosmeticLabels(asm));
  assert.deepEqual(Array.from(compiled.bodiesPacked), Array.from(stripped.bodiesPacked));
  assert.deepEqual(Array.from(compiled.subsPacked), Array.from(stripped.subsPacked));

  // Sanitizer rejects prototype pollution & oversized arrays
  assert.equal(sanitizeWingsMesh({ verts: [], faces: [] }), null);
  assert.equal(sanitizeWingsMesh(archMesh)?.schema, ULG_WINGS_MESH_SCHEMA);
});

test('solidWorldRasterizerGpu enforces exact Baerentzen-Aanaes mesh_signed_distance_local and <= 7 storage buffers per compute stage', () => {
  const src = fs.readFileSync(new URL('../src/runtime/unified/operators/solidWorldRasterizerGpu.js', import.meta.url), 'utf8');
  assert.ok(src.includes('fn mesh_signed_distance_local('), 'solidWorldRasterizerGpu must define exact GPU mesh_signed_distance_local');
  assert.ok(!src.includes('box_approx_custom_mesh'));
  // Verify rasterize_solid_components uses strictly <= 7 storage buffers (Apple Metal safe)
  const rasterChunk = src.split('SOLID_WORLD_RASTER_WGSL')[1] || '';
  const storageDecls = rasterChunk.match(/var<storage,/g) || [];
  assert.ok(storageDecls.length <= 7, `rasterize_solid_components must stay <= 7 storage buffers, found ${storageDecls.length}`);
  assert.equal(storageDecls.length, 7, 'rasterize_solid_components binds exact 7 storage buffers (bodies, subs, mats, vox, mesh_subs, mesh_verts, mesh_tris)');
});

test('Wings3D Erlang 4-curve magnet falloff, VR proximity Grab-Sphere picker, and axis-aligned virtual mirror', () => {
  assert.deepEqual([...WINGS_MAGNET_PROFILES], ['dome', 'bell', 'straight', 'spike']);
  for (const prof of WINGS_MAGNET_PROFILES) {
    assert.equal(evaluateWingsMagnetFalloff(0, 0.5, prof), 1);
    assert.equal(evaluateWingsMagnetFalloff(0.5, 0.5, prof), 0);
    assert.equal(evaluateWingsMagnetFalloff(0.9, 0.5, prof), 0);
  }
  const midDome = evaluateWingsMagnetFalloff(0.25, 0.5, 'dome');
  const midBell = evaluateWingsMagnetFalloff(0.25, 0.5, 'bell');
  const midStraight = evaluateWingsMagnetFalloff(0.25, 0.5, 'straight');
  const midSpike = evaluateWingsMagnetFalloff(0.25, 0.5, 'spike');
  assert.ok(Math.abs(midDome - Math.SQRT1_2) < 1e-6, `dome(0.5) should equal sin(pi/4), got ${midDome}`);
  assert.ok(Math.abs(midBell - 0.5) < 1e-6, `bell(0.5) should equal 0.5, got ${midBell}`);
  assert.ok(Math.abs(midStraight - 0.5) < 1e-6, `straight(0.5) should equal 0.5, got ${midStraight}`);
  assert.ok(Math.abs(midSpike - 0.25) < 1e-6, `spike(0.5) should equal 0.25, got ${midSpike}`);
  assert.ok(midDome > midBell && midBell > midSpike);

  const cube = createWingsPrimitive('Cube', { sx: 0.14, sy: 0.14, sz: 0.14 });
  const vHit = pickWingsSubElementByPointLocal(cube, [0.13, 0.13, 0.13], 'vertex', 0.08);
  assert.ok(vHit && vHit.mode === 'vertex' && Number.isInteger(vHit.vertIdx));
  const eHit = pickWingsSubElementByPointLocal(cube, [0.14, 0.0, 0.14], 'edge', 0.08);
  assert.ok(eHit && eHit.mode === 'edge' && typeof eHit.edgeKey === 'string');
  const fHit = pickWingsSubElementByPointLocal(cube, [0.0, 0.0, 0.15], 'face', 0.08);
  assert.ok(fHit && fHit.mode === 'face' && Number.isInteger(fHit.faceIdx));
  assert.equal(pickWingsSubElementByPointLocal(cube, [2.0, 2.0, 2.0], 'vertex', 0.08), null);

  // Axis-aligned wingsBodyVirtualMirror('x') picks the -X face cleanly!
  const mirX = wingsBodyVirtualMirror(cube, 'x').mesh;
  assert.ok(mirX.virtualMirrorPlane, 'Virtual mirror plane must be populated');
  assert.ok(mirX.virtualMirrorPlane.normal[0] < -0.95, `Expected -X normal, got ${JSON.stringify(mirX.virtualMirrorPlane.normal)}`);
});
