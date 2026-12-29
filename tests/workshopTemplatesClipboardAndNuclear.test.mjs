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
  MAX_WORKSHOP_BODIES,
  MAX_WORKSHOP_SUB_PRIMS,
  ULG_WORKSHOP_ACTIVE_TEMPLATE_IDB_KEY,
  ULG_WORKSHOP_ACTIVE_TEMPLATE_STORAGE_KEY,
  ULG_WORKSHOP_CLIPBOARD_SCHEMA,
  ULG_WORKSHOP_CLIPBOARD_STORAGE_KEY,
  ULG_WORKSHOP_TEMPLATE_IDB_KEY,
  ULG_WORKSHOP_TEMPLATE_STORAGE_KEY,
  ULG_WORKSHOP_TEMPLATE_TOMBSTONES_IDB_KEY,
  ULG_WORKSHOP_TEMPLATE_TOMBSTONES_STORAGE_KEY,
  buildWorkshopPresets,
  clearActiveWorkshopTemplateSelection,
  clearActiveWorkshopTemplateSelectionDurable,
  deleteTemplateDurableWithStatus,
  instantiateClipboardWorkshopParts,
  loadActiveWorkshopTemplateSelection,
  loadActiveWorkshopTemplateSelectionFromIdb,
  loadSavedTemplates,
  loadSavedTemplatesDurable,
  mergeWorkshopTemplateCatalogs,
  normalizeWorkshopAssembly,
  parseWorkshopAssemblyJson,
  parseWorkshopPartsClipboard,
  resolveBootWorkshopTemplate,
  saveActiveWorkshopTemplateSelection,
  saveActiveWorkshopTemplateSelectionDurable,
  saveTemplateDurableWithStatus,
  saveTemplateToStorageWithStatus,
  serializeWorkshopPartsClipboard,
  validateWorkshopAssemblyBounds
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

function makeMemIdbFactory(seedEntries = []) {
  const kv = new Map(seedEntries.map(([k, v]) => [k, structuredClone(v)]));
  const factory = {
    _kv: kv,
    open: () => {
      const req = { result: null, onupgradeneeded: null, onsuccess: null, onerror: null, onblocked: null };
      queueMicrotask(() => {
        const db = {
          objectStoreNames: { contains: () => true },
          createObjectStore: () => {},
          close: () => {},
          transaction: () => {
            const tx = { oncomplete: null, onerror: null, onabort: null };
            let pending = 0;
            let scheduled = false;
            const scheduleComplete = () => {
              if (scheduled) return;
              scheduled = true;
              queueMicrotask(() => {
                if (pending === 0) tx.oncomplete?.();
              });
            };
            tx.objectStore = () => ({
              get: (k) => {
                const gr = { result: undefined, onsuccess: null, onerror: null };
                pending += 1;
                queueMicrotask(() => {
                  gr.result = kv.has(k) ? structuredClone(kv.get(k)) : undefined;
                  gr.onsuccess?.();
                  pending -= 1;
                  scheduleComplete();
                });
                return gr;
              },
              put: (val, k) => {
                kv.set(k, structuredClone(val));
                scheduleComplete();
              },
              delete: (k) => {
                kv.delete(k);
                scheduleComplete();
              }
            });
            return tx;
          }
        };
        req.result = db;
        req.onsuccess?.();
      });
      return req;
    }
  };
  return factory;
}

function makeQuotaLocalStorage(maxChars = Infinity, initialEntries = []) {
  const m = new Map(initialEntries.map(([k, v]) => [String(k), String(v)]));
  let blockWrites = false;
  const totalBytes = (extraKey, extraVal) => {
    let sum = String(extraVal).length;
    for (const [k, v] of m.entries()) {
      if (k !== extraKey) sum += String(v).length;
    }
    return sum;
  };
  return {
    _map: m,
    setBlockWrites(flag) { blockWrites = Boolean(flag); },
    getItem: (k) => (m.has(String(k)) ? m.get(String(k)) : null),
    removeItem: (k) => { m.delete(String(k)); },
    setItem: (k, v) => {
      if (blockWrites || totalBytes(String(k), String(v)) > maxChars) {
        const err = new Error('QuotaExceededError');
        err.name = 'QuotaExceededError';
        throw err;
      }
      m.set(String(k), String(v));
    }
  };
}

test('Workshop Durable Persistence: quota-full update, newer localStorage win, deletion tombstones, prefix fallback, IDB active ID, bounds & 3 GK tempK', async () => {
  const basePart = (id, x = 0, tempK = 300) => ({
    id,
    name: `Part ${id}`,
    shape: 'Box',
    material: 'Fe',
    pos: [x, 0.14, 0],
    scale: [0.14, 0.14, 0.14],
    tempK
  });

  // 1. Update existing template while localStorage is quota-blocked -> reload recovers UPDATED copy (not stale localStorage!)
  const loc = makeQuotaLocalStorage(Infinity);
  const idb = makeMemIdbFactory();
  const v1 = await saveTemplateDurableWithStatus({
    id: 'tpl-u',
    name: 'Reactor Rig',
    environment: 'earth_lab',
    parts: [basePart('p1', 0, 300)]
  }, loc, null, idb);
  assert.equal(v1.ok, true);
  assert.equal(v1.localPersisted, true);
  assert.equal(v1.idbPersisted, true);
  loc.setBlockWrites(true);
  const v2 = await saveTemplateDurableWithStatus({
    id: 'tpl-u',
    name: 'Reactor Rig',
    environment: 'earth_lab',
    parts: [basePart('p1', 0, 5e8), basePart('p2', 0.5, 450)]
  }, loc, null, idb);
  assert.equal(v2.ok, true);
  assert.equal(v2.localPersisted, false);
  assert.equal(v2.idbPersisted, true);
  assert.equal(v2.persisted, true);
  const reloadedUpdated = await loadSavedTemplatesDurable(loc, idb);
  assert.equal(reloadedUpdated.length, 1);
  assert.equal(reloadedUpdated[0].parts.length, 2, 'Must recover UPDATED copy from IDB over stale localStorage');
  assert.equal(reloadedUpdated[0].parts[0].tempK, 5e8, 'tempK > 180 MK up to 3 GK must survive normalization without truncation');
  assert.equal(normalizeWorkshopAssembly({ id: 'gk', parts: [basePart('g', 0, 9e9)] }).parts[0].tempK, 3e9);

  // 2. Newer localStorage edit vs stale IDB (simulates interrupted IDB write) -> localStorage wins by savedAtMs & repairs IDB
  loc.setBlockWrites(false);
  const newerLocal = saveTemplateToStorageWithStatus({
    id: 'tpl-u',
    name: 'Reactor Rig',
    environment: 'earth_lab',
    parts: [basePart('p1', 0, 600), basePart('p2', 0.5, 450), basePart('p3', 1.0, 320)]
  }, loc);
  assert.equal(newerLocal.ok, true);
  const mergedNewer = await loadSavedTemplatesDurable(loc, idb);
  assert.equal(mergedNewer[0].parts.length, 3, 'Newer localStorage revision must beat stale IDB');
  assert.equal(idb._kv.get(ULG_WORKSHOP_TEMPLATE_IDB_KEY)[0].parts.length, 3, 'IDB must be repaired with newer localStorage revision');

  // 3. Delete under quota-blocked localStorage -> deletion tombstone prevents resurrection on reload; re-save supersedes tombstone
  loc.setBlockWrites(true);
  const delRes = await deleteTemplateDurableWithStatus('tpl-u', loc, null, idb);
  assert.equal(delRes.idbPersisted, true);
  assert.equal(delRes.persisted, true);
  assert.ok(idb._kv.get(ULG_WORKSHOP_TEMPLATE_TOMBSTONES_IDB_KEY)['tpl-u'] > 0);
  const afterDelReload = await loadSavedTemplatesDurable(loc, idb);
  assert.equal(afterDelReload.length, 0, 'Deleted template must NEVER resurrect from stale localStorage');
  // Re-save with same id supersedes tombstone cleanly
  const resaved = await saveTemplateDurableWithStatus({
    id: 'tpl-u',
    name: 'Reactor Rig',
    environment: 'earth_lab',
    parts: [basePart('p-new', 0, 350)]
  }, loc, null, idb);
  assert.equal(resaved.ok, true);
  assert.equal((await loadSavedTemplatesDurable(loc, idb)).length, 1);
  // Direct unit check on mergeWorkshopTemplateCatalogs with tombstones and IDB unavailable
  const directMerge = mergeWorkshopTemplateCatalogs(
    [{ id: 'del-me', name: 'Old', savedAtMs: 100, parts: [] }],
    [{ id: 'keep-me', name: 'Keep', savedAtMs: 200, parts: [] }],
    {},
    { 'del-me': 150 }
  );
  assert.deepEqual(directMerge.templates.map((t) => t.id), ['keep-me']);
  const locOnlyTomb = makeQuotaLocalStorage(Infinity, [
    [ULG_WORKSHOP_TEMPLATE_STORAGE_KEY, JSON.stringify([{ id: 't-del', name: 'Gone', savedAtMs: 100, parts: [] }])],
    [ULG_WORKSHOP_TEMPLATE_TOMBSTONES_STORAGE_KEY, JSON.stringify({ 't-del': 101 })]
  ]);
  assert.deepEqual(await loadSavedTemplatesDurable(locOnlyTomb, null), []);

  // 4. Partial newest-prefix localStorage fallback + clipboard eviction for large assemblies
  const bigDesc = 'D'.repeat(280);
  const bigParts = Array.from({ length: 12 }, (_, i) => basePart(`bp-${i}`, i * 0.4, 300));
  const bigOne = normalizeWorkshopAssembly({ id: 'big-1', name: 'Big 1', description: bigDesc, parts: bigParts });
  const oneSize = JSON.stringify([bigOne]).length;
  const tightCap = Math.floor(oneSize * 1.45);
  const tightLoc = makeQuotaLocalStorage(tightCap, [[ULG_WORKSHOP_CLIPBOARD_STORAGE_KEY, 'C'.repeat(Math.floor(oneSize * 0.6))]]);
  const tightIdb = makeMemIdbFactory();
  const sA = await saveTemplateDurableWithStatus({ ...bigOne, id: 'big-a', name: 'Big A' }, tightLoc, null, tightIdb);
  assert.equal(sA.localPersisted, true);
  assert.equal(sA.evictedCaches, true, 'Rebuildable clipboard cache should be evicted when blocking save');
  const sB = await saveTemplateDurableWithStatus({ ...bigOne, id: 'big-b', name: 'Big B' }, tightLoc, null, tightIdb);
  assert.equal(sB.partialLocalPersisted, true, 'Must keep newest prefix in localStorage when full catalog exceeds quota');
  assert.equal(sB.localCount, 1);
  assert.equal(sB.idbPersisted, true);
  assert.equal(sB.persisted, true);
  assert.deepEqual(loadSavedTemplates(tightLoc).map((t) => t.id), ['big-b'], 'Newest template stays synchronously bootable');
  assert.deepEqual((await loadSavedTemplatesDurable(tightLoc, tightIdb)).map((t) => t.id), ['big-b', 'big-a'], 'IDB retains full catalog');

  // 5. Active template ID durable backup/clear in IDB when sessionStorage & localStorage are empty/blocked
  const emptySess = makeQuotaLocalStorage(0);
  const emptyLoc = makeQuotaLocalStorage(0);
  emptySess.setBlockWrites(true);
  emptyLoc.setBlockWrites(true);
  const activeIdb = makeMemIdbFactory();
  await saveActiveWorkshopTemplateSelectionDurable('tpl-idb-active', { sessionStorage: emptySess, localStorage: emptyLoc }, activeIdb);
  assert.equal(loadActiveWorkshopTemplateSelection({ sessionStorage: emptySess, localStorage: emptyLoc }), null);
  assert.equal(await loadActiveWorkshopTemplateSelectionFromIdb(activeIdb), 'tpl-idb-active');
  assert.equal(activeIdb._kv.get(ULG_WORKSHOP_ACTIVE_TEMPLATE_IDB_KEY), 'tpl-idb-active');
  await clearActiveWorkshopTemplateSelectionDurable({ sessionStorage: emptySess, localStorage: emptyLoc }, activeIdb);
  assert.equal(await loadActiveWorkshopTemplateSelectionFromIdb(activeIdb), null);

  // 6. Upfront validateWorkshopAssemblyBounds rejects > MAX_WORKSHOP_BODIES (including disconnected welds!) & > MAX_WORKSHOP_SUB_PRIMS
  const disconnectedWeldParts = Array.from({ length: MAX_WORKSHOP_BODIES + 1 }, (_, i) => ({
    id: `dw-${i}`,
    name: `DW ${i}`,
    shape: 'Box',
    material: 'Fe',
    weldGroupId: 'fake-air-gap-weld',
    pos: [i * 2.0, 0.2, 0],
    scale: [0.1, 0.1, 0.1]
  }));
  const boundsCheck = validateWorkshopAssemblyBounds({ id: 'over-bodies', parts: disconnectedWeldParts });
  assert.equal(boundsCheck.ok, false);
  assert.match(boundsCheck.error, /rigid body limit/);
  assert.match(boundsCheck.error, /disconnected weld group/);
  const rejectedSave = await saveTemplateDurableWithStatus({ id: 'over-bodies', parts: disconnectedWeldParts }, loc, null, idb);
  assert.equal(rejectedSave.ok, false);
  assert.equal(rejectedSave.persisted, false);
  assert.equal(rejectedSave.idbPersisted, false);
  assert.throws(() => parseWorkshopAssemblyJson(JSON.stringify({ id: 'over-bodies', parts: disconnectedWeldParts })), /rigid body limit/);

  const tooManyPrims = {
    id: 'over-prims',
    parts: Array.from({ length: MAX_WORKSHOP_SUB_PRIMS + 1 }, (_, i) => basePart(`tp-${i}`, i * 0.5))
  };
  assert.equal(validateWorkshopAssemblyBounds(tooManyPrims).ok, false);
  assert.match(validateWorkshopAssemblyBounds(tooManyPrims).error, /primitive limit/);
});
