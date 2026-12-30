# Detailed development log: `feat/workshop-workspace`

- **Branch:** `feat/workshop-workspace`
- **Started:** 2026-12-30

Chronological record of the Workshop workspace UI revamp bug audit, magnetic
field lines anti-flicker fix, paused camera-follow fix, Paper Light / keyboard /
validation fixes, and full verification prior to authorized `ulg2` merge and
GitHub Pages publish.

## 2026-12-30 — Workshop workspace revamp audit & bug fixes

### Prompt

Audit the revamped Workshop workspace UI for regressions, fix all defects found,
and prepare the branch to build, merge into `ulg2`, and deploy to GitHub Pages.

### Response and strategy

- Audited CSS, Paper Light scoping, focus management, keyboard handling, numeric
  range validation, and Workshop test contracts against `d4ef9d19` and the
  working-tree workspace revamp (`src/demos/workshopFinder.js`,
  `src/demos/workshopInspectorEdit.js`, `src/demos/workshopLabRange.js`,
  `src/styles/workshop.css`, `workshop.html`).
- Fixes applied:
  - [`src/styles/workshop.css`](../../../src/styles/workshop.css): stacked
    `.law-metric-cell` (`display: flex; flex-direction: column; gap: 2px; min-width: 0;`),
    added ellipsis truncation on `#law-graph-entity-badge`, fixed
    `.mode-tab.active` border and `#btn-mode-sim:not(.active) .icon` muted
    inactive state, and replaced hardcoded teal/green tints with
    `color-mix(in srgb, var(--accent) ..., transparent)` / `var(--tint)` /
    `var(--accent)`.
  - [`src/styles/ulgRetroTheme.css`](../../../src/styles/ulgRetroTheme.css):
    scoped Paper Light `header h1`, `select`, `option`, and `.muted` rules with
    `:not([data-ulg-lab="workshop"])`.
  - [`src/demos/ulgWorkshopDemo.js`](../../../src/demos/ulgWorkshopDemo.js):
    cleared `dirtyInspectorControl`, reverted via `syncInspectorFromSelection()`,
    and blurred on inspector `Escape`; added roving `tabIndex` for `#parts-list`
    arrow/Home/End navigation.
  - [`src/demos/workshopLabRange.js`](../../../src/demos/workshopLabRange.js):
    set `numeric.step = step === 1 ? '1' : 'any'` (keeping `range.step` intact)
    so manual decimal/odd inputs pass `reportValidity()`, and blurred on
    `Escape` after reverting.
  - [`src/demos/workshopLayoutController.js`](../../../src/demos/workshopLayoutController.js):
    restored focus to the rail trigger in `toggleDockCollapsed(side)` when
    collapsing a panel containing `document.activeElement`.
  - Updated test selectors to match the reorganized task rail and catalog
    finder in
    [`tests/ulgMaterialPolytopeSelector.native.test.mjs`](../../../tests/ulgMaterialPolytopeSelector.native.test.mjs),
    [`tests/workshopControlLayout.test.mjs`](../../../tests/workshopControlLayout.test.mjs),
    [`tests/workshopSsEmLinesAndEmbeddedLabs.test.mjs`](../../../tests/workshopSsEmLinesAndEmbeddedLabs.test.mjs),
    and
    [`tests/workshopEmergentPhysics.native.test.mjs`](../../../tests/workshopEmergentPhysics.native.test.mjs)
    (`#mobile-backdrop.hidden` property check and `320px` `.mode-tabs` checked
    against `.hdr-actions` and the `320 px` viewport edge).

## 2026-12-30 — Magnetic field lines flicker fix & paused COM camera-follow gate

### Prompt

User reported a bug in the magnetic field lines display: the lines flicker.

### Response and strategy

- Diagnosed six root causes on live headless Vulkan:
  1. Unfiltered `session.emBuf` discrete voxel-snap jumps per simulation step
     (`electric-motor-cart`: `158.1k px` > 25 RGB jump per step;
     `fission-reactor-turbine`: `29.5k px`). Added `WORKSHOP_EM_FL_SMOOTH_WGSL`
     (`em_fl_smooth_field`, `@workgroup_size(64)`, 2 storage buffers) with a
     lazy-resized `emFlSmoothBuf` (clamped to
     `device.limits.maxStorageBufferBindingSize`, disposed in `dispose()`),
     snapping (`alpha = 1.0`) on init/session/level/toggle-ON/multi-step jump
     `>= 3`, EMA-smoothing (`alpha = 0.14`) on 1–2 step live play, and no-op
     when `stepDelta === 0`.
  2. Aliased 1-px `line-list` sub-pixel dropout. Replaced with anti-aliased
     screen-space ribbon quads (`WORKSHOP_EM_RIBBON_WGSL`,
     `emFieldLineRibbonPipe`, `halfWidthPx = 1.45`, near-plane clip, smooth
     edge falloff).
  3. Wall-clock `performance.now()` `±20%` strobe even while paused. Switched to
     `Number(session.simTimeS) || 0` with a calmer `±6%` wave and `0.28..0.82`
     alpha.
  4. Un-hysteresis `emFieldBounds` shifting all streamline seeds. Added
     hysteresis-locked `smoothedEmFlBounds` anchored strictly to
     `session.emFieldBounds` and `outerDomainMinM`/`outerDomainMaxM`.
  5. Multi-level Schroeder RK2 step floor forcing jagged zig-zags on fine
     levels (`u235-critical-drop`). Clamped step length to
     `clamp(smp0.w * 0.78, l0_dx * 0.65, max(l0_dx, base_step_len * 1.15))`.
  6. Unanchored vehicle COM camera follow running while paused at
     [`src/demos/ulgWorkshopDemo.js`](../../../src/demos/ulgWorkshopDemo.js)
     line 6969. Gated the fallback branch on `simPlaying` so paused inspection
     of `electric-motor-cart` never slides `camera.target`.
- Added ICC architecture invariant
  `workshop-em-field-lines-temporal-stability-and-aa-ribbon` in
  [`.icc/architecture-model.yaml`](../../../.icc/architecture-model.yaml) and
  Section 7B live anti-flicker assertions in
  [`tests/workshopEmergentEmMhdFusion.native.test.mjs`](../../../tests/workshopEmergentEmMhdFusion.native.test.mjs).

### Before/after live Vulkan pixel-diff metrics

- `fission-reactor-turbine`: paused `700 ms` `4.31 RGB (117k px)` -> `0.0000 RGB (0 px)`;
  1-step `5.646 RGB` -> `0.3448 RGB` (`16.4×` smoother).
- `fusion-tokamak`: paused `750 ms` `3.55 RGB (99k px)` -> `0.0000 RGB (0 px)`;
  1-step `4.511 RGB` -> `1.1797 RGB`.
- `electric-motor-cart`: paused `7.903 RGB` -> `0.0000 RGB`;
  1-step `14.924 RGB` -> `4.2961 RGB` (`3.5×` smoother); visible contrast
  `15.0734 RGB`.

## 2026-12-30 — Verification & publication notes

- Focused Workshop host unit tests (`node --test tests/workshop*.test.mjs`):
  `67 pass / 0 fail / 18 skipped`.
- `python3 -m py_compile ulg-core/verify/verify_phase9_workshop_and_studio_live.py`: PASS.
- Sequential headless Vulkan native Workshop suites (`--test-concurrency=1`,
  `MemoryMax=4G`, `CPUQuota=50%`): **12/12 PASS**
  (`workshopControlLayout`, `workshopWorkspace`, `ulgMaterialPolytopeSelector`,
  `workshopSsEmLinesAndEmbeddedLabs`, `workshopEmergentEmMhdFusion`,
  `workshopTemplatesClipboardAndNuclear`, `workshop40OomAndMultiSelect`,
  `workshopContinuousZoomDtStellar`, `workshopEmSpectrumSensor`,
  `workshopPeerComputeAndLawGraph`, `workshopWings3dAndWebxr`,
  `workshopEmergentPhysics`).
  - Honest variance note: two earlier `workshopEmergentPhysics` runs hit the
    knife-edge `frontWz=-0.75/-0.79` vs `-0.8` check while an unrelated
    `ulg-games` Playwright Vulkan job (`PID 2099303`) shared the GPU; zero
    files under `src/runtime/` changed. After that external job exited and the
    two stale UI selectors (`#mobile-backdrop.hidden`, `.hdr-actions`) were
    updated, the uncontended run passed completely (`152.0 s`,
    `rearRev=-0.32`, `frontRev=-0.302`).
- Hygiene: `KERNEL_CLEAN`, `ZERO_HEADLESS_CHROME`.
- Full host `npm test`: `6,387 pass / 0 fail / 284 skipped` (`101.5 s`).
- Production build `npm run build`: PASS (`10.63 s`).
- Authorized `ulg2` merge and GitHub Pages (`docs/`) rebuild/push; strict
  publication hold resumes on future feature branches.
