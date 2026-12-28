import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  buildWorkshopPresetUrl,
  buildWorkshopRelativePresetHref,
  parseWorkshopUrlOptions
} from '../src/runtime/unified/workshopUrlState.js';
import { MAX_WORKSHOP_MATERIALS } from '../src/runtime/unified/workshopMaterialPhysics.js';
import {
  MAX_WORKSHOP_SUB_PRIMS,
  ULG_WORKSHOP_ACTIVE_TEMPLATE_STORAGE_KEY,
  ULG_WORKSHOP_CLIPBOARD_SCHEMA,
  buildWorkshopPresets,
  clearActiveWorkshopTemplateSelection,
  instantiateClipboardWorkshopParts,
  loadActiveWorkshopTemplateSelection,
  parseWorkshopPartsClipboard,
  resolveBootWorkshopTemplate,
  saveActiveWorkshopTemplateSelection,
  serializeWorkshopPartsClipboard
} from '../src/runtime/unified/workshopAssemblyCompiler.js';
import {
  NUCLEAR_FACILITIES,
  NUCLEAR_FACILITY_META,
  NUCLEAR_PRESETS,
  NUCLEAR_PRESET_BY_ID,
  TOKAMAK_PRESETS,
  buildNuclearFacilityTelemetrySnapshot,
  getNuclearFacilityCameraPose,
  isMagneticFacility,
  resolveUnifiedTierCounts
} from '../src/demos/nuclearInfrastructureShared.js';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');

function makeMemStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(String(k), String(v)); },
    removeItem: (k) => { m.delete(String(k)); }
  };
}

test('Workshop URL & Active Template Auto-Reload: ?template=/?tpl= precedence and storage fallback', () => {
  const presets = buildWorkshopPresets();

  const uTpl = parseWorkshopUrlOptions('?template=tpl-my-rig-1&sim=true&scale=2.5e%2B1&dt=1ms', '', presets);
  assert.equal(uTpl.templateId, 'tpl-my-rig-1');
  assert.equal(uTpl.hasExplicitTemplate, true);
  assert.equal(uTpl.hasExplicitPreset, false);
  assert.equal(uTpl.autoStartSim, true);
  assert.equal(uTpl.hasCustomScale, true);
  assert.equal(uTpl.hasCustomDt, true);

  const uAlias = parseWorkshopUrlOptions('?tpl=tpl-short-2', '', presets);
  assert.equal(uAlias.templateId, 'tpl-short-2');
  assert.equal(uAlias.hasExplicitTemplate, true);

  // Precedence: empty > templateId > presetId
  const builtTpl = buildWorkshopPresetUrl('https://fastbox.local/workshop.html?preset=old&tpl=legacy&sim=true', {
    templateId: 'tpl-alpha',
    presetId: 'gear-bearing-bench',
    sim: true,
    dtSec: 0.001,
    scaleM: 12.0
  });
  const parsedBuilt = new URL(builtTpl);
  assert.equal(parsedBuilt.searchParams.get('template'), 'tpl-alpha');
  assert.equal(parsedBuilt.searchParams.get('preset'), null);
  assert.equal(parsedBuilt.searchParams.get('tpl'), null);
  assert.equal(parsedBuilt.searchParams.get('sim'), 'true');
  assert.ok(parsedBuilt.searchParams.get('dt'));
  assert.ok(parsedBuilt.searchParams.get('scale'));

  const builtEmpty = buildWorkshopPresetUrl(builtTpl, { empty: true, templateId: 'tpl-alpha', presetId: 'gear-bearing-bench', sim: true });
  const parsedEmpty = new URL(builtEmpty);
  assert.equal(parsedEmpty.searchParams.get('empty'), '1');
  assert.equal(parsedEmpty.searchParams.get('template'), null);
  assert.equal(parsedEmpty.searchParams.get('preset'), null);
  assert.equal(parsedEmpty.searchParams.get('sim'), null);

  const relTpl = buildWorkshopRelativePresetHref({ templateId: 'tpl-rel', sim: true });
  assert.equal(relTpl, './workshop.html?template=tpl-rel&sim=true');

  // Active template storage helpers (sessionStorage priority over localStorage)
  const sess = makeMemStorage();
  const loc = makeMemStorage();
  saveActiveWorkshopTemplateSelection('tpl-one', { sessionStorage: sess, localStorage: loc });
  assert.equal(sess.getItem(ULG_WORKSHOP_ACTIVE_TEMPLATE_STORAGE_KEY), 'tpl-one');
  assert.equal(loc.getItem(ULG_WORKSHOP_ACTIVE_TEMPLATE_STORAGE_KEY), 'tpl-one');
  assert.equal(loadActiveWorkshopTemplateSelection({ sessionStorage: sess, localStorage: loc }), 'tpl-one');
  sess.removeItem(ULG_WORKSHOP_ACTIVE_TEMPLATE_STORAGE_KEY);
  assert.equal(loadActiveWorkshopTemplateSelection({ sessionStorage: sess, localStorage: loc }), 'tpl-one');
  clearActiveWorkshopTemplateSelection({ sessionStorage: sess, localStorage: loc });
  assert.equal(loadActiveWorkshopTemplateSelection({ sessionStorage: sess, localStorage: loc }), null);

  // Boot resolution matrix
  const saved = [{ id: 'tpl-a', name: 'A', parts: [] }, { id: 'tpl-b', name: 'B', parts: [] }];
  assert.deepEqual(resolveBootWorkshopTemplate({
    urlOpts: parseWorkshopUrlOptions('?template=tpl-b', '', presets),
    savedTemplates: saved,
    storedActiveTemplateId: 'tpl-a'
  }), { template: saved[1], templateId: 'tpl-b', source: 'url', pendingIdbTemplateId: null });
  assert.deepEqual(resolveBootWorkshopTemplate({
    urlOpts: parseWorkshopUrlOptions('', '', presets),
    savedTemplates: saved,
    storedActiveTemplateId: 'tpl-a'
  }), { template: saved[0], templateId: 'tpl-a', source: 'storage', pendingIdbTemplateId: null });
  assert.deepEqual(resolveBootWorkshopTemplate({
    urlOpts: parseWorkshopUrlOptions('', '', presets),
    savedTemplates: [],
    storedActiveTemplateId: 'tpl-idb-only'
  }), { template: null, templateId: null, source: null, pendingIdbTemplateId: 'tpl-idb-only' });
  assert.deepEqual(resolveBootWorkshopTemplate({
    urlOpts: parseWorkshopUrlOptions('?preset=fusion-tokamak', '', presets),
    savedTemplates: saved,
    storedActiveTemplateId: 'tpl-a'
  }), { template: null, templateId: null, source: null, pendingIdbTemplateId: null });
  assert.deepEqual(resolveBootWorkshopTemplate({
    urlOpts: parseWorkshopUrlOptions('?empty=1', '', presets),
    savedTemplates: saved,
    storedActiveTemplateId: 'tpl-a'
  }), { template: null, templateId: null, source: null, pendingIdbTemplateId: null });
});

test('Workshop Multi-Part Clipboard: deep-clone customMesh, weld remap vs single-part null, progressive offset, and bounds', () => {
  const customTetra = {
    verts: [[0, 0, 0], [0.2, 0, 0], [0, 0.2, 0], [0, 0, 0.2]],
    faces: [[0, 2, 1], [0, 1, 3], [0, 3, 2], [1, 2, 3]]
  };
  const srcSingle = [{
    id: 'orig-solo',
    name: 'Solo Tetra',
    shape: 'CustomMesh',
    material: 'Cu',
    pos: [0, 0.3, 0],
    scale: [0.1, 0.1, 0.1],
    weldGroupId: 'wg-solo',
    customMesh: customTetra
  }];
  const target = {
    id: 't1',
    name: 'Target',
    environment: 'earth_lab',
    parts: srcSingle
  };
  const soloJson = serializeWorkshopPartsClipboard(srcSingle, { workingScaleM: 1.0, sourceAssemblyId: 't1' });
  const soloParsed = parseWorkshopPartsClipboard(soloJson);
  assert.equal(soloParsed.schema, ULG_WORKSHOP_CLIPBOARD_SCHEMA);
  assert.equal(parseWorkshopPartsClipboard('{"schema":"other","parts":[{}]}'), null);
  assert.equal(parseWorkshopPartsClipboard('not-json'), null);

  // Mutating input after serialization must not leak into parsed payload
  srcSingle[0].customMesh.verts[0][0] = 999;
  assert.equal(soloParsed.parts[0].customMesh.verts[0][0], 0);
  srcSingle[0].customMesh.verts[0][0] = 0;

  // Single-part paste sets weldGroupId: null and offsets +X
  const p1 = instantiateClipboardWorkshopParts(target, soloParsed, { pasteCount: 1, workingScaleM: 1.0, tagPrefix: 'p1' });
  assert.equal(p1.ok, true);
  assert.equal(p1.parts.length, 1);
  assert.equal(p1.parts[0].weldGroupId, null);
  assert.notEqual(p1.parts[0].id, 'orig-solo');
  assert.ok(p1.parts[0].pos[0] > 0.2, `Expected positive +X offset, got ${p1.parts[0].pos[0]}`);
  p1.parts[0].customMesh.verts[1][0] = 123;
  assert.notEqual(target.parts[0].customMesh.verts[1][0], 123, 'CustomMesh must be deep-cloned');

  // Progressive offset for pasteCount=2
  const p2 = instantiateClipboardWorkshopParts(target, soloParsed, { pasteCount: 2, workingScaleM: 1.0, tagPrefix: 'p2' });
  assert.equal(p2.ok, true);
  assert.ok(Math.abs(p2.parts[0].pos[0] - 2 * p1.parts[0].pos[0]) < 1e-4, 'Progressive paste offset must scale linearly with pasteCount');

  // Multi-part paste remaps internal weldGroupId while leaving un-welded part null
  const multi = [
    { id: 'm1', name: 'Block A', shape: 'Box', material: 'Fe', pos: [0, 0.2, 0], scale: [0.1, 0.1, 0.1], weldGroupId: 'grp-rig' },
    { id: 'm2', name: 'Block B', shape: 'Box', material: 'Al', pos: [0.2, 0.2, 0], scale: [0.1, 0.1, 0.1], weldGroupId: 'grp-rig' },
    { id: 'm3', name: 'Loose C', shape: 'Sphere', material: 'Cu', pos: [0.5, 0.2, 0], scale: [0.08, 0.08, 0.08], weldGroupId: null }
  ];
  const multiRes = instantiateClipboardWorkshopParts(
    { id: 'm', name: 'M', environment: 'earth_lab', parts: multi },
    serializeWorkshopPartsClipboard(multi, { workingScaleM: 1.0 }),
    { pasteCount: 1, tagPrefix: 'mp' }
  );
  assert.equal(multiRes.ok, true);
  assert.equal(multiRes.parts.length, 3);
  assert.ok(multiRes.parts[0].weldGroupId && multiRes.parts[0].weldGroupId !== 'grp-rig');
  assert.equal(multiRes.parts[0].weldGroupId, multiRes.parts[1].weldGroupId);
  assert.equal(multiRes.parts[2].weldGroupId, null);

  // Enforce primitive limit cleanly
  const hugeTarget = {
    id: 'huge',
    name: 'Huge',
    environment: 'earth_lab',
    parts: Array.from({ length: MAX_WORKSHOP_SUB_PRIMS }, (_, i) => ({
      id: `h-${i}`, name: `H${i}`, shape: 'Box', material: 'Fe', pos: [i * 0.5, 0.2, 0], scale: [0.1, 0.1, 0.1]
    }))
  };
  const overPrim = instantiateClipboardWorkshopParts(hugeTarget, soloParsed, { pasteCount: 1 });
  assert.equal(overPrim.ok, false);

  // Enforce unique material limit cleanly
  assert.ok(MAX_WORKSHOP_MATERIALS >= 8);
});

test('Nuclear Infrastructure Shared Catalog & UnifiedWorldRenderer RenderUniforms slot layout', () => {
  assert.deepEqual(NUCLEAR_FACILITIES, ['tokamak', 'stellarator', 'accelerator', 'rbmk', 'msr']);
  assert.equal(NUCLEAR_PRESETS.length, 19);
  assert.equal(TOKAMAK_PRESETS.length, 5);
  for (const fac of NUCLEAR_FACILITIES) {
    assert.ok(NUCLEAR_FACILITY_META[fac], `Missing meta for ${fac}`);
    assert.ok(NUCLEAR_PRESETS.some((p) => p.facility === fac), `Missing presets for ${fac}`);
  }
  for (const p of NUCLEAR_PRESETS) {
    assert.equal(NUCLEAR_PRESET_BY_ID.get(p.id), p);
    const pose = getNuclearFacilityCameraPose(p);
    assert.ok(Number.isFinite(pose.distance) && pose.distance >= 5.0);
  }
  assert.equal(isMagneticFacility('tokamak'), true);
  assert.equal(isMagneticFacility('stellarator'), true);
  assert.equal(isMagneticFacility('accelerator'), true);
  assert.equal(isMagneticFacility('rbmk'), false);
  assert.equal(isMagneticFacility('msr'), false);
  assert.deepEqual(resolveUnifiedTierCounts('mobile-compact'), { tracers: 256, beam: 1024 });

  const snap = buildNuclearFacilityTelemetrySnapshot('tokamak', {
    B0: 5.3, q95: 3.1, fusionPowerMW: 500, fusionGainQ: 10, coreTempKev: 16.5, ignited: true
  }, null, { simulateMachineMaterials: false });
  assert.equal(snap.hudChips.length, 3);
  assert.equal(snap.statusState, 'ignited');
  assert.ok(snap.kvRows.length >= 10);

  // Verify zero RenderUniforms slot collision in unifiedWorldRenderer.js (aspect_pad at [56..59], em_sensor at [60..63])
  const uwrSrc = fs.readFileSync(path.join(REPO_ROOT, 'src/runtime/unified/unifiedWorldRenderer.js'), 'utf8');
  const emStructs = uwrSrc.match(/struct RenderUniforms \{[\s\S]*?em_sensor: vec4<f32>,[\s\S]*?\};/g) || [];
  assert.equal(emStructs.length, 3, 'Expected exactly 3 RenderUniforms structs declaring em_sensor');
  for (const blk of emStructs) {
    assert.ok(blk.includes('aspect_pad: vec4<f32>,'), `Missing aspect_pad before em_sensor in:\n${blk}`);
    assert.ok(blk.indexOf('aspect_pad') < blk.indexOf('em_sensor'), 'aspect_pad must precede em_sensor to prevent slot collision');
  }
  assert.ok(uwrSrc.includes('existingContext = null') && uwrSrc.includes('existingFormat = null'), 'createUnifiedWorldRenderer must support canvas context reuse');
  assert.ok(uwrSrc.includes('Math.max(0.5, Number(camera.distance) || 12.0)'), 'unifiedWorldRenderer dist floor must be 0.5');

  const nucHtml = fs.readFileSync(path.join(REPO_ROOT, 'nuclear-infrastructure.html'), 'utf8');
  assert.ok(nucHtml.includes('id="link-open-in-workshop"'), 'Standalone nuclear page must link directly into Workshop');
});
