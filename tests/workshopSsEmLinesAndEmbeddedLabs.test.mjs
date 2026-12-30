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

test('ULG Workshop In-Volume Scale Labs: Material Physics, Organic, Bio, and Nuclear domains resolve cleanly across 40 OOM', () => {
  const domainIds = WORKSHOP_SCALE_LAB_DOMAINS.map((d) => d.id);
  assert.deepEqual(domainIds, ['materials', 'organic', 'life', 'nuclear']);
  assert.ok(WORKSHOP_SCALE_LAB_DOMAINS[0].modes.length >= 5, 'Materials domain must expose nuclear/atomic/crystal/spin modes');
  assert.ok(WORKSHOP_SCALE_LAB_DOMAINS[1].modes.length >= 16, 'Organic domain must expose molecular/reactive/RD modes');
  assert.ok(WORKSHOP_SCALE_LAB_DOMAINS[2].modes.length >= 12, 'Bio Lab domain must expose all 7 emergent life layers');
  assert.equal(WORKSHOP_SCALE_LAB_DOMAINS[3].modes.length, 19, 'Nuclear domain must expose all 19 scenarios across 5 facilities');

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
  assert.equal(macro.chips.length, 4);
  assert.ok(macro.chips.some((c) => c.domain === 'nuclear' && c.modeId === 'iter-q10'), 'Macro chips must include Nuclear Lab');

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
  const nucLabSrc = fs.readFileSync(path.join(REPO_ROOT, 'src/demos/workshopNuclearFacilityLab.js'), 'utf8');
  const nucSharedSrc = fs.readFileSync(path.join(REPO_ROOT, 'src/demos/nuclearInfrastructureShared.js'), 'utf8');
  assert.equal(/\.innerHTML\s*=|insertAdjacentHTML|outerHTML/.test(nucLabSrc), false, 'workshopNuclearFacilityLab.js must never inject HTML');
  assert.equal(/createElement\(\s*['"]iframe['"]\s*\)/i.test(nucLabSrc), false, 'workshopNuclearFacilityLab.js must never create iframes');
  assert.equal(/\.innerHTML\s*=|insertAdjacentHTML|outerHTML/.test(nucSharedSrc), false, 'nuclearInfrastructureShared.js must never inject HTML');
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
  assert.ok(rendSrc.includes('1.0 - smoothstep(0.58, 0.95, r_ellip)'), 'Missing Metal-safe ellipsoidal outer volumetric fade');
  assert.ok(rendSrc.includes('inVolumeRenderer.drawInPass('), 'Workshop renderer must invoke inVolumeRenderer inside pass3');

  // Source-anchored whole-field EM field lines (zero camera/view confinement!)
  const flSetupStart = rendSrc.indexOf('if (Boolean(emFieldLines?.enabled) && session)');
  const flSetupEnd = rendSrc.indexOf('const hasInVolumeScene =', flSetupStart);
  assert.ok(flSetupStart > 0 && flSetupEnd > flSetupStart, 'Missing EM field lines setup block');
  const flSetupSrc = rendSrc.slice(flSetupStart, flSetupEnd);
  assert.equal(/camera\??\.(dist|distance|target)/.test(flSetupSrc), false, 'EM field lines bounds must NOT depend on camera dist/distance/target');
  assert.ok(flSetupSrc.includes('emFieldBounds') && flSetupSrc.includes('outerDomainMinM'), 'EM field lines must anchor to live emFieldBounds / outerDomainMinM');
  assert.ok(rendSrc.includes('getLastEmFieldLineBounds'), 'Renderer must expose getLastEmFieldLineBounds');
  assert.ok(demoSrc.includes('getLastEmFieldLineBounds'), 'Workshop demo API must expose getLastEmFieldLineBounds');

  // Temporal EMA smoothing, AA screen-space ribbon renderer, and simulation-time wave phase (anti-flicker)
  assert.ok(rendSrc.includes('WORKSHOP_EM_FL_SMOOTH_WGSL') && rendSrc.includes('fn em_fl_smooth_field('), 'Missing GPU temporal EMA display filter for EM field lines');
  assert.ok(rendSrc.includes('WORKSHOP_EM_RIBBON_WGSL') && rendSrc.includes('emFieldLineRibbonPipe'), 'Missing anti-aliased screen-space ribbon renderer for EM field lines');
  assert.ok(flSetupSrc.includes('session.simTimeS') && !flSetupSrc.includes('performance.now()'), 'EM field line phase must track simulation time, not wall-clock performance.now()');
  const smoothStart = rendSrc.indexOf('const WORKSHOP_EM_FL_SMOOTH_WGSL');
  const smoothEnd = rendSrc.indexOf('\n`;', smoothStart);
  const ribStart = rendSrc.indexOf('const WORKSHOP_EM_RIBBON_WGSL');
  const ribEnd = rendSrc.indexOf('\n`;', ribStart);
  assert.ok(smoothStart > 0 && smoothEnd > smoothStart && ribStart > 0 && ribEnd > ribStart);
  assert.equal(/@workgroup_size\(\s*1\s*(,\s*1\s*(,\s*1\s*)?)?\)/.test(rendSrc.slice(smoothStart, smoothEnd)), false, 'Zero @workgroup_size(1) in em_fl_smooth_field');
  assert.equal((rendSrc.slice(smoothStart, smoothEnd).match(/var<storage/g) || []).length <= 2, true, 'em_fl_smooth_field must stay <= 2 storage buffers');

  // EM tab Lights Out (Darkroom) & Blackbody Spectral Point Lights toggles + strict-DOM hygiene
  const emWidgetSrc = fs.readFileSync(path.join(REPO_ROOT, 'src/demos/ulgEmSpectrumSensor.js'), 'utf8');
  assert.ok(emWidgetSrc.includes('setLightsOutState'), 'EM widget must expose setLightsOutState');
  assert.ok(emWidgetSrc.includes('setBlackbodyLightsState'), 'EM widget must expose setBlackbodyLightsState');
  assert.equal(/\.innerHTML\s*=/.test(emWidgetSrc), false, 'ulgEmSpectrumSensor.js must never use innerHTML');
  assert.ok(rendSrc.includes('fr.light_dir.w < -0.5'), 'Workshop renderer shaders must implement lightsOut darkroom mode');
  assert.ok(rendSrc.includes('mru[39] = lightsOut ? 0.0 : 1.0;'), 'MPM renderer must dim overhead lighting in lightsOut mode');
  assert.ok(rendSrc.includes('const FRAME_UNIFORMS_BYTES = 640;'), 'FrameUniforms must expand to 640 B for 8 blackbody point lights');
  assert.ok(rendSrc.includes('fn ws_planck_point_radiance('), 'Workshop renderer must define Planck spectral point-light radiance helper');
  assert.ok(rendSrc.includes('ws_eval_bb_solid(') && rendSrc.includes('ws_eval_bb_floor(') && rendSrc.includes('ws_eval_bb_vol_scatter('), 'Blackbody point lights must wire into fs_solid, fs_floor, and fs_vol');
  assert.ok(rendSrc.includes('bb_lights_pos') && rendSrc.includes('bb_lights_spec'), 'FrameUniforms must declare bb_lights_pos and bb_lights_spec');
  assert.ok(demoSrc.includes('getBlackbodyLightsState') && demoSrc.includes('setBlackbodyLightsState') && demoSrc.includes('getLastBlackbodyLightCount'), 'Workshop demo API must expose blackbody point-light controls');
});
