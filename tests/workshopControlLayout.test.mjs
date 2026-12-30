// Host unit & static contract tests for the unified, responsive ULG Workshop control layout
// (`tests/workshopControlLayout.test.mjs`).

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function readText(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function sliceRegion(html, startMarker, endMarker) {
  const s = html.indexOf(startMarker);
  assert.ok(s >= 0, `Missing marker: ${startMarker}`);
  const e = endMarker ? html.indexOf(endMarker, s) : html.length;
  assert.ok(e > s, `Missing end marker: ${endMarker}`);
  return html.slice(s, e);
}

test('Workshop control layout unites related controls across Authoring (left) and Physics/Observers (right)', () => {
  const html = readText('workshop.html');
  const css = readText('src/styles/workshop.css');
  assert.ok(html.includes('href="./src/styles/workshop.css"'));
  const header = sliceRegion(html, '<header>', '</header>');
  const rail = sliceRegion(html, '<nav class="task-rail"', '</nav>');
  const leftDock = sliceRegion(html, 'id="panel-left"', '<!-- CENTER VIEWPORT:');
  const viewport = sliceRegion(html, '<main class="viewport">', '<!-- RIGHT DOCK:');
  const rightDock = sliceRegion(html, 'id="panel-right"', '<script type="module">');

  // 0. Header cleanup: no Theme button, VR/AR hidden until WebXR detected, Laws moved under Physics pane!
  assert.equal(html.includes('id="btn-theme-toggle"'), false, '#btn-theme-toggle must be removed from workshop.html');
  assert.equal(header.includes('id="btn-open-law-graph"'), false, '#btn-open-law-graph must be moved out of <header> under Physics pane');
  assert.ok(/id="btn-workshop-xr"[^>]*class="[^"]*\bhidden\b/.test(header), '#btn-workshop-xr must start hidden until WebXR is detected');
  assert.match(header, /id="btn-mode-build".*Build<\/button>/);
  assert.match(header, /id="btn-mode-sim".*Simulate<\/button>/);
  for (const id of ['left-section-nav', 'right-dock-tabs', 'btn-workshop-split', 'btn-mobile-insp']) {
    assert.ok(rail.includes('id="' + id + '"'), 'Missing rail control ' + id);
  }
  assert.equal(header.includes('dock-toggle'), false, 'There is one navigation control per task');
  const tasks = [...rail.matchAll(/data-task="([^"]+)"/g)].map(m => m[1]);
  const panes = [...html.matchAll(/data-pane="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(tasks.sort(), ['create', 'em', 'inspector', 'laws', 'library', 'parts', 'scale', 'scale-lab']);
  assert.deepEqual(panes.sort(), tasks);
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length, 'Controls must have unique DOM ids');
  for (const [, target] of html.matchAll(/(?:data-catalog|aria-controls|for)="([^"]+)"/g)) {
    assert.ok(ids.includes(target), 'Orphan control reference ' + target);
  }
  assert.ok(/\.drawer-hdr\s*\{\s*display:\s*flex;/.test(css), '.drawer-hdr must be visible by default on desktop and mobile');

  // 1. Parts list AND selected-part material inspector live together inside #panel-left!
  for (const id of [
    'class="dock-sticky-head"',
    'id="btn-close-left"',
    'id="filter-parts"',
    'id="btn-multi-select"',
    'id="sec-parts-inspector"',
    'id="parts-list"',
    'id="card-inspector"',
    'id="sel-part-mat"',
    'id="sel-part-isotope"',
    'id="sel-part-polytope"',
    'id="mat-physics-readout"',
    'id="inp-part-weld"',
    'id="btn-weld-selected"',
    'id="sec-create-primitive"',
    'id="sel-add-mat"',
    'id="add-mat-physics-readout"',
    'id="btn-brush-match-sel"',
    'id="btn-brush-apply-sel"',
    'id="shape-palette"',
    'id="sel-wings-prim"',
    'id="btn-add-wings-prim"',
    'id="btn-add-polytope-mesh"',
    'id="sec-library"',
    'id="sel-preset"',
    'id="btn-load-preset"',
    'id="inp-tpl-name"',
    'id="btn-save-tpl"',
    'id="tpl-list"',
    'id="link-preset-direct"',
    'id="link-preset-sim"',
    'id="btn-export-json"',
    'id="btn-import-json"'
  ]) {
    assert.ok(leftDock.includes(id), `Expected ${id} inside #panel-left`);
  }

  // 2. Viewport houses zero-overlap overlay grid, Build Wings3D toolbar (without orphan spawner), AND Simulate tool bar!
  assert.ok(viewport.includes('class="viewport-overlay-grid"'), 'Missing .viewport-overlay-grid');
  assert.ok(viewport.includes('id="wings-toolbar"'), 'Missing #wings-toolbar');
  assert.ok(viewport.includes('id="sim-tool-bar"'), 'Missing #sim-tool-bar');
  assert.ok(viewport.includes('id="tool-bar"'), 'Missing interactive #tool-bar inside viewport');
  assert.ok(viewport.includes('id="sim-bar-dt-badge"'), 'Missing #sim-bar-dt-badge inside #sim-tool-bar');
  assert.ok(rail.includes('aria-controls="panel-left"') && rail.includes('aria-controls="panel-right"'));
  assert.equal(viewport.includes('btn-reopen'), false, 'Rail restore controls must leave the canvas unobstructed');
  assert.equal(viewport.includes('id="sel-wings-prim"'), false, '#sel-wings-prim must live with material brush in #panel-left, not orphaned in viewport toolbar');
  assert.equal(viewport.includes('id="btn-add-wings-prim"'), false, '#btn-add-wings-prim must live with material brush in #panel-left');
  assert.ok(/id="hud-yield"[^>]*style="display:none"/.test(viewport), '#hud-yield must start hidden via inline style="display:none"');

  // 3. Right dock unites Simulation/Telemetry/dt/Environment, EM+Volumetric Overlay, Laws+Eshkol, Labs, and shared 40-OOM Scale Atlas!
  for (const id of [
    'class="dock-sticky-head"',
    'id="btn-close-right"',
    'id="mobile-observers"',
    'id="pane-sim"',
    'id="card-telemetry"',
    'id="card-tools"',
    'id="rng-sim-dt"',
    'id="dt-presets"',
    'id="inp-sim-dt"',
    'id="sel-env"',
    'id="chk-env-floor"',
    'id="chk-env-gravity"',
    'id="pane-em"',
    'id="card-em-sensor"',
    'id="sel-overlay"',
    'id="workshop-em-sensor-mount"',
    'id="pane-laws"',
    'id="card-law-graph"',
    'id="card-eshkol-distill"',
    'id="btn-distill-eshkol"',
    'id="card-eshkol-live-law"',
    'id="pane-labs"',
    'id="card-scale-lab"',
    'id="workshop-scale-lab-mount"',
    'id="card-scale-atlas"',
    'id="scale-regime-bar"',
    'id="chk-scale-auto-lab"',
    'class="dock-sticky-foot"',
    'id="btn-open-law-graph"'
  ]) {
    assert.ok(rightDock.includes(id), `Expected ${id} inside #panel-right`);
  }

  // Scale remains directly accessible via the rail and HUD. The Laws action stays below all observer panes.
  const paneLabsEnd = rightDock.indexOf('</div>', rightDock.indexOf('id="workshop-scale-lab-mount"'));
  assert.ok(viewport.includes('id="hud-scale"') && rail.includes('id="tab-btn-scale"'));
  const scaleIdx = rightDock.indexOf('id="card-scale-atlas"');
  const lawsFooterIdx = rightDock.indexOf('id="btn-open-law-graph"');
  assert.ok(paneLabsEnd > 0 && scaleIdx > paneLabsEnd, '#card-scale-atlas must sit outside tab panes at bottom of #panel-right');
  assert.ok(lawsFooterIdx > scaleIdx, '#btn-open-law-graph must sit underneath #card-scale-atlas in #panel-right');

  // 5. No CSS `order:` jumping on right-dock simulate mode!
  assert.equal(/\.right-dock\[data-mode="simulate"\][^{]*\{[^}]*order\s*:/.test(css), false, 'Right dock must NOT teleport cards via CSS order: in simulate mode');

  // 6. Safety & zero-regression invariants!
  assert.equal(/<iframe\b|ws-embedded-lab/i.test(html), false, 'Zero iframes allowed inside workshop.html');
  assert.equal(/id="chk-scale-auto-lab"[^>]*\bchecked\b/.test(html), false, '#chk-scale-auto-lab must default unchecked');
  assert.ok(css.includes('container-name: left-dock;') && css.includes('container-name: right-dock;'), 'Missing container queries for large-format responsive docks');
  assert.ok(css.includes('justify-content: safe center;'), 'Law Graph modal canvas pane must use safe center to prevent mobile left-clipping');
  assert.ok(css.includes('font-size: 16px;') && css.includes('@media (pointer: coarse)'), 'Coarse-pointer mobile inputs must use 16px font to prevent iOS auto-zoom');
});

test('Workshop layout controller & demo JS satisfy strict DOM, zero-iframe, and single-breakpoint contracts', () => {
  const layoutSrc = readText('src/demos/workshopLayoutController.js');
  const demoSrc = readText('src/demos/ulgWorkshopDemo.js');
  const wingsSrc = readText('src/demos/ulgWorkshopWingsController.js');
  const retroCss = readText('src/styles/ulgRetroTheme.css');
  const slabSrc = readText('src/demos/workshopScaleLabController.js');

  for (const [name, src] of [
    ['workshopLayoutController.js', layoutSrc],
    ['workshopFinder.js', readText('src/demos/workshopFinder.js')],
    ['ulgWorkshopDemo.js', demoSrc],
    ['ulgWorkshopWingsController.js', wingsSrc]
  ]) {
    assert.equal(/\.(?:innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(/.test(src), false, `Forbidden raw HTML injection in ${name}`);
  }

  assert.ok(layoutSrc.includes('WORKSHOP_MOBILE_BREAKPOINT_PX = 980'), 'Single 980 px breakpoint constant missing');
  assert.ok(layoutSrc.includes("setDockCollapsed('left', true"), 'Desktop #btn-close-left must dismiss left dock');
  assert.ok(layoutSrc.includes("setDockCollapsed('right', true"), 'Desktop #btn-close-right must dismiss right dock');
  assert.ok(layoutSrc.includes('function taskTrigger(') && layoutSrc.includes('restoreFocus'), 'Dismissal must restore focus to the correct navigation control');
  assert.ok(demoSrc.includes('st.immersiveVrSupported || st.immersiveArSupported'), 'VR/AR button must be gated on WebXR detection');
  assert.ok(demoSrc.includes('setTheme,'), 'window.__ulgWorkshop.setTheme must be exposed after removing #btn-theme-toggle');
  assert.equal(demoSrc.includes('btn-theme-toggle'), false, 'Stale btn-theme-toggle reference left in ulgWorkshopDemo.js');
  assert.ok(layoutSrc.includes('function setMobileDrawer(') && demoSrc.includes('setMobileDrawer: layoutCtrl.setMobileDrawer'), 'setMobileDrawer must be defined (fixes ReferenceError on mobile!)');
  assert.equal(/window\.innerWidth\s*<=\s*900/.test(demoSrc), false, 'No stale <= 900 breakpoint mismatch allowed in ulgWorkshopDemo.js');
  assert.equal(/window\.innerWidth\s*>\s*980/.test(demoSrc), false, 'Use layoutCtrl.isMobileLayout() instead of raw > 980 checks in ulgWorkshopDemo.js');
  assert.ok(demoSrc.includes("ev.pointerType === 'touch'") && demoSrc.includes('wings-modal-touch'), 'Touch drag handling for Wings3D modal ops missing');
  assert.ok(wingsSrc.includes('btn-wings-modal-exact'), 'Tap-friendly Exact # button missing inside Wings3D modal HUD');
  assert.ok(wingsSrc.includes('anchorBottom = false'), 'Upward context menu anchoring missing on bottom toolbar Actions button');
  assert.ok(retroCss.includes(':not([data-ulg-lab="workshop"])'), 'Paper Light blanket !important rules in ulgRetroTheme.css must exclude Workshop');
  assert.ok(slabSrc.includes('if (active) {\n      deactivate();'), 'Header Labs toggle button must cleanly deactivate when clicked while active');
});

test('Workshop task routing follows Build and Simulate but preserves explicit inspection and focus', async () => {
  const { INITIAL_WORKSHOP_LAYOUT: start, resolveWorkshopLayout: next } = await import('../src/demos/workshopLayoutController.js');
  const create = next(start, { type: 'visit', side: 'left', task: 'create' });
  const run = next(create, { type: 'mode', mode: 'simulate' });
  assert.equal(run.desktop, 'right');
  assert.equal(run.rightTab, 'inspector');
  assert.deepEqual(next(run, { type: 'mode', mode: 'build' }), create);
  const em = next(run, { type: 'visit', side: 'right', task: 'em' });
  assert.deepEqual(next(em, { type: 'mode', mode: 'build' }), em);
  const split = next(em, { type: 'collapse', side: 'left', collapsed: false });
  assert.equal(split.desktop, 'split');
  assert.equal(next(split, { type: 'visit', side: 'left', task: 'library' }).desktop, 'split');
  assert.equal(next(split, { type: 'mode', mode: 'simulate' }).desktop, 'split');
  const left = next(split, { type: 'collapse', side: 'right', collapsed: true });
  assert.equal(left.desktop, 'left');
  const focus = next(left, { type: 'visit', side: 'left', task: 'create', toggle: true });
  assert.equal(next(focus, { type: 'mode', mode: 'simulate' }).desktop, null);
  const sheet = next(split, { type: 'visit', mobile: true, side: 'left', task: 'parts' });
  const expanded = next(sheet, { type: 'expand' });
  assert.equal(expanded.expanded, true);
  const physics = next(expanded, { type: 'visit', mobile: true, side: 'right', task: 'scale' });
  assert.equal(physics.mobileDrawer, 'right');
  assert.equal(physics.desktop, 'split');
  const dismissed = next(physics, { type: 'dismiss' });
  assert.equal(dismissed.mobileDrawer, null);
  assert.equal(dismissed.expanded, false);
  assert.equal(dismissed.desktop, 'split');
});

test('Workshop UI polish, Escape blur, roving tabindex, Paper Light scoping, and lab range manual entry', () => {
  const css = readText('src/styles/workshop.css');
  const retroCss = readText('src/styles/ulgRetroTheme.css');
  const demoSrc = readText('src/demos/ulgWorkshopDemo.js');
  const layoutSrc = readText('src/demos/workshopLayoutController.js');
  const rangeSrc = readText('src/demos/workshopLabRange.js');

  assert.match(css, /\.law-metric-cell\s*\{[^}]*flex-direction:\s*column;/, '.law-metric-cell must stack label and value cleanly');
  assert.match(css, /#btn-mode-sim:not\(\.active\)\s+\.icon/, 'Inactive Simulate tab must only color its icon, keeping text muted');
  assert.match(retroCss, /html\[data-ulg-retro="1"\]\[data-ulg-theme-mode="light"\]:not\(\[data-ulg-lab="workshop"\]\)\s+header h1/, 'Paper Light retro rule must not force green onto Workshop header h1');
  assert.match(rangeSrc, /numeric\.step\s*=\s*step\s*===\s*1\s*\?\s*'1'\s*:\s*'any';/, 'workshopLabRange numeric input must allow valid arbitrary decimal values');
  assert.match(rangeSrc, /event\.key === 'Escape'[\s\S]{0,120}numeric\.blur\(\);/, 'workshopLabRange Escape must blur numeric input after reverting');
  assert.match(layoutSrc, /function toggleDockCollapsed\(side\)[\s\S]{0,400}restoreFocus:\s*hadFocus/, 'toggleDockCollapsed must restore focus when collapsing a panel containing focus');
  assert.match(demoSrc, /ev\.key === 'Escape'[\s\S]{0,160}dirtyInspectorControl = null;[\s\S]{0,120}ctrl\.blur\(\);/, 'Inspector Escape must clear dirty flag, revert, and blur');
  assert.match(demoSrc, /for \(const r of rows\) r\.tabIndex = -1;\s*target\.tabIndex = 0;\s*target\.focus\(\);/, '#parts-list arrow navigation must maintain roving tabindex');
});
