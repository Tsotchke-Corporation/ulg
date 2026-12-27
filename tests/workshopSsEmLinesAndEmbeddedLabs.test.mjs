import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  WORKSHOP_SCALE_LAB_DOMAINS,
  extractPartElementContext,
  resolveWorkshopScaleLabRecommendation
} from '../src/demos/workshopScaleLabController.js';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');

test('ULG Workshop In-Volume Scale Labs: Material Physics, Organic, and Bio domains resolve cleanly across 40 OOM', () => {
  const domainIds = WORKSHOP_SCALE_LAB_DOMAINS.map((d) => d.id);
  assert.deepEqual(domainIds, ['materials', 'organic', 'life']);
  assert.ok(WORKSHOP_SCALE_LAB_DOMAINS[0].modes.length >= 5, 'Materials domain must expose nuclear/atomic/crystal/spin modes');
  assert.ok(WORKSHOP_SCALE_LAB_DOMAINS[1].modes.length >= 16, 'Organic domain must expose molecular/reactive/RD modes');
  assert.ok(WORKSHOP_SCALE_LAB_DOMAINS[2].modes.length >= 12, 'Bio Lab domain must expose all 7 emergent life layers');

  // Part element/isotope extraction
  const u235Part = { name: 'Fissile Core', material: 'UO2', isotope: 'U-235', polytopeId: 'fluorite-C1', tempK: 600 };
  const uCtx = extractPartElementContext(u235Part);
  assert.equal(uCtx.Z, 92);
  assert.equal(uCtx.A, 235);
  assert.equal(uCtx.symbol, 'U');
  assert.equal(uCtx.fromPart, true);

  const dPart = { name: 'Deuterium Capsule', material: 'H', isotope: 'H-2', tempK: 20 };
  const dCtx = extractPartElementContext(dPart);
  assert.equal(dCtx.Z, 1);
  assert.equal(dCtx.A, 2);
  assert.equal(dCtx.symbol, 'H');

  const lidPart = { name: 'Breeder Salt', material: '6LiD', polytopeId: 'rocksalt-B1', tempK: 350 };
  const lidCtx = extractPartElementContext(lidPart);
  assert.equal(lidCtx.Z, 3);
  assert.equal(lidCtx.symbol, 'Li');

  // 1 fm Nuclear scale: fissile U-235 -> nuclear-fission; light H-2 -> nuclear-tdse
  const fmU = resolveWorkshopScaleLabRecommendation(1e-15, u235Part);
  assert.equal(fmU.regimeId, 'nuclear');
  assert.equal(fmU.autoActivate, true);
  assert.deepEqual(fmU.primary, { domain: 'materials', modeId: 'nuclear-fission' });

  const fmD = resolveWorkshopScaleLabRecommendation(1e-15, dPart);
  assert.equal(fmD.regimeId, 'nuclear');
  assert.equal(fmD.autoActivate, true);
  assert.deepEqual(fmD.primary, { domain: 'materials', modeId: 'nuclear-tdse' });

  // 1 Å Atomic scale -> Dirac-KS Atomic Orbital + Benzene 6pi + Biomolecule
  const cuPart = { name: 'Copper Winding', material: 'Cu', tempK: 320 };
  const ang = resolveWorkshopScaleLabRecommendation(1e-10, cuPart);
  assert.equal(ang.regimeId, 'atomic');
  assert.equal(ang.autoActivate, true);
  assert.deepEqual(ang.primary, { domain: 'materials', modeId: 'atomic-orbital' });
  assert.deepEqual(ang.chips.map((c) => c.domain), ['materials', 'organic', 'life']);

  // 1 nm Nanoscale -> Crystal MD + Spin LLG + Sulflower Bearing + Protein Folding
  const nm = resolveWorkshopScaleLabRecommendation(1e-9, cuPart);
  assert.equal(nm.regimeId, 'nano');
  assert.equal(nm.autoActivate, true);
  assert.deepEqual(nm.primary, { domain: 'materials', modeId: 'crystal-md' });
  assert.ok(nm.chips.some((c) => c.domain === 'organic' && c.modeId === 'sulflower-bearing'));
  assert.ok(nm.chips.some((c) => c.domain === 'life' && c.modeId === 'amphipathic-helix-bundle'));

  // 1 µm Microscale -> Protocell Vesicle + HH Nerve Spiral + XNA Eigen + BZ Spirals
  const um = resolveWorkshopScaleLabRecommendation(1e-6, null);
  assert.equal(um.regimeId, 'micro');
  assert.equal(um.autoActivate, true);
  assert.deepEqual(um.primary, { domain: 'life', modeId: 'protocell-vesicle' });
  assert.ok(um.chips.some((c) => c.domain === 'organic' && c.modeId === 'belousov-zhabotinsky'));

  // 1 mm Millimeter -> 3D Bio Vivarium + Turing + 2K Cells
  const mm = resolveWorkshopScaleLabRecommendation(1e-3, null);
  assert.equal(mm.regimeId, 'milli');
  assert.equal(mm.autoActivate, true);
  assert.deepEqual(mm.primary, { domain: 'life', modeId: 'organism-overview' });

  // 1 m Lab Bench & 10^25 m Cosmic -> autoActivate is false (3D Workshop remains primary)
  const macro = resolveWorkshopScaleLabRecommendation(1.0, cuPart);
  assert.equal(macro.regimeId, 'macro');
  assert.equal(macro.autoActivate, false);
  assert.equal(macro.primary, null);
  assert.equal(macro.chips.length, 3);

  const astro = resolveWorkshopScaleLabRecommendation(1e25, null);
  assert.equal(astro.regimeId, 'astro');
  assert.equal(astro.autoActivate, false);
});

test('ULG Workshop Multi-Level SS EM & Same-Viewport-Volume Labs: strict zero-iframe/zero-innerHTML and WGSL GPU hygiene', () => {
  const ctrlSrc = fs.readFileSync(path.join(REPO_ROOT, 'src/demos/workshopScaleLabController.js'), 'utf8');
  const ivRendSrc = fs.readFileSync(path.join(REPO_ROOT, 'src/demos/workshopInVolumeRenderer.js'), 'utf8');
  const htmlSrc = fs.readFileSync(path.join(REPO_ROOT, 'workshop.html'), 'utf8');
  const demoSrc = fs.readFileSync(path.join(REPO_ROOT, 'src/demos/ulgWorkshopDemo.js'), 'utf8');

  // Strict zero-iframe & zero-innerHTML mandate (same viewport volume, no suite switching!)
  assert.equal(/\.innerHTML\s*=/.test(ctrlSrc), false, 'workshopScaleLabController.js must never use innerHTML');
  assert.equal(/insertAdjacentHTML|outerHTML/.test(ctrlSrc), false, 'workshopScaleLabController.js must never inject HTML');
  assert.equal(/createElement\(\s*['"]iframe['"]\s*\)/i.test(ctrlSrc), false, 'workshopScaleLabController.js must never create iframes');
  assert.equal(/<iframe\b|ws-embedded-lab/i.test(htmlSrc), false, 'workshop.html must have zero iframes / embedded lab overlays');
  assert.equal(/workshopEmbeddedLabs|ws-embedded-lab/i.test(demoSrc), false, 'ulgWorkshopDemo.js must wire in-volume scale labs, zero iframes');
  assert.ok(htmlSrc.includes('id="tab-btn-scale-lab"') && htmlSrc.includes('id="workshop-scale-lab-mount"'), 'Missing Scale Lab dock tab in workshop.html');

  // Zoom must NEVER pop in Bio Lab creatures or other in-volume labs uninvited
  assert.match(ctrlSrc, /let\s+autoByScale\s*=\s*false;/, 'workshopScaleLabController.js must default autoByScale to false');
  assert.match(ctrlSrc, /const\s+showBar\s*=\s*active\s*\|\|\s*\(autoByScale\s*&&\s*rec\.autoActivate\);/, 'Floating viewport lab strip must stay hidden unless active or autoByScale opted in');
  assert.equal(/id="chk-scale-auto-lab"[^>]*\bchecked\b/.test(htmlSrc), false, '#chk-scale-auto-lab must default unchecked in workshop.html');
  const syncFnStart = demoSrc.indexOf('function syncWorkingScaleFromCamera');
  const syncFnEnd = demoSrc.indexOf('function setWorkingScaleM', syncFnStart);
  assert.ok(syncFnStart > 0 && syncFnEnd > syncFnStart);
  const syncFnSrc = demoSrc.slice(syncFnStart, syncFnEnd);
  assert.match(syncFnSrc, /allowAutoActivate:\s*false/, 'syncWorkingScaleFromCamera must never auto-activate scale labs during wheel/pinch zoom');

  // In-Volume WebGPU sub-renderer hygiene: zero @workgroup_size(1), <= 3 storage buffers per shader, zero inverted smoothstep
  assert.equal(/@workgroup_size\(\s*1\s*(,\s*1\s*(,\s*1\s*)?)?\)/.test(ivRendSrc), false, 'Zero @workgroup_size(1) in workshopInVolumeRenderer.js');
  const ivShaderBlocks = ivRendSrc.match(/\/\* wgsl \*\/ `[\s\S]*?`;/g) || [];
  assert.ok(ivShaderBlocks.length >= 8, `Expected >= 8 WGSL blocks in workshopInVolumeRenderer.js, got ${ivShaderBlocks.length}`);
  for (const blk of ivShaderBlocks) {
    const sc = (blk.match(/var<storage/g) || []).length;
    assert.ok(sc <= 3, `In-volume render shader exceeded 3 storage buffers (found ${sc})`);
  }

  // Multi-level Schroeder SS EM/MHD propagation WGSL hygiene
  const emSrc = fs.readFileSync(path.join(REPO_ROOT, 'src/runtime/unified/operators/unifiedMhdPlasmaEmGpu.js'), 'utf8');
  assert.ok(emSrc.includes('VOXEL_EM_OUTER_SS_WGSL'), 'Missing multi-level Schroeder outer EM/MHD WGSL');
  assert.ok(emSrc.includes('fn em_outer_clear_a('), 'Missing em_outer_clear_a kernel');
  assert.ok(emSrc.includes('fn em_outer_a_rb('), 'Missing em_outer_a_rb red-black vector potential SOR kernel');
  assert.ok(emSrc.includes('fn em_outer_eval_b('), 'Missing em_outer_eval_b curl(A) kernel');
  assert.ok(emSrc.includes('activeLevelCount >= 2'), 'encodeStep must propagate EM/MHD across active Schroeder levels');
  const outerBlockStart = emSrc.indexOf('const VOXEL_EM_OUTER_SS_WGSL');
  const outerBlockEnd = emSrc.indexOf('\n`;', outerBlockStart);
  assert.ok(outerBlockStart > 0 && outerBlockEnd > outerBlockStart);
  const outerWgsl = emSrc.slice(outerBlockStart, outerBlockEnd);
  assert.equal(/@workgroup_size\(\s*1\s*(,\s*1\s*(,\s*1\s*)?)?\)/.test(outerWgsl), false, 'Zero @workgroup_size(1) in outer SS EM WGSL');

  // Multi-level Schroeder GPU EM field-line tracer + Metal-safe outer volumetric fade
  const rendSrc = fs.readFileSync(path.join(REPO_ROOT, 'src/demos/ulgWorkshopRenderer.js'), 'utf8');
  const flStart = rendSrc.indexOf('const WORKSHOP_EM_FIELD_LINES_COMPUTE_WGSL');
  const flEnd = rendSrc.indexOf('\n`;', flStart);
  assert.ok(flStart > 0 && flEnd > flStart);
  const flWgsl = rendSrc.slice(flStart, flEnd);
  assert.ok(flWgsl.includes('SCHROEDER_TREE_META_WGSL'), 'em_trace_field_lines must bind SchroederTreeMeta');
  assert.ok(flWgsl.includes('fn em_fl_sample('), 'em_trace_field_lines must sample multi-level Schroeder field tree');
  assert.ok(flWgsl.includes('ss_tree.counts.x'), 'em_trace_field_lines must iterate active Schroeder levels');
  const storageCount = (flWgsl.match(/var<storage/g) || []).length;
  assert.ok(storageCount <= 2, `em_trace_field_lines must stay <= 2 storage buffers (found ${storageCount})`);
  assert.equal(/@workgroup_size\(\s*1\s*(,\s*1\s*(,\s*1\s*)?)?\)/.test(flWgsl), false, 'Zero @workgroup_size(1) in em_trace_field_lines');
  assert.ok(rendSrc.includes('1.0 - smoothstep(0.68, 0.99, r_ellip)'), 'Missing Metal-safe ellipsoidal outer volumetric fade');
  assert.ok(rendSrc.includes('inVolumeRenderer.drawInPass('), 'Workshop renderer must invoke inVolumeRenderer inside pass3');
});
