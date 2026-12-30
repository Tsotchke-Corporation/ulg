# Detailed development log: `feat/workshop-control-layout-reorg`

- **Branch:** `feat/workshop-control-layout-reorg`
- **Started:** 2026-12-30
- **Base commit:** `0b29fb9e` (`ulg2` / `origin/ulg2`)
- **Publication status:** Authorized merge into `ulg2` and GitHub Pages deploy (`2026-12-30`); future feature branches resume strict publication hold.

## 2026-12-30 — ICC Adversarial Control-Layout Redesign (Mobile 320px → Large-Format 4K)

### Prompt

1. Rethink the control layout for ULG Workshop so like controls are grouped together (e.g. Parts + Materials united instead of split across opposite panels), using ICC to perform an adversarial analysis before implementing.
2. Ensure the layout is intuitive and discoverable across both mobile and large-format displays.
3. Build, merge, and deploy once complete.

### ICC Adversarial Analysis Summary (3 Independent Red-Team Audits + ADR-0008)

Grounded in fresh ICC evidence at `0b29fb9e` (`codebase_pack_symbols`, `codebase_impact_analysis`, `codebase_capability_impact_map`, `codebase_contract_graph`, `codebase_companion_design`, `codebase_find_clusters`, `codebase_nogood_memory`, `codebase_adr`):
- **IA & Fragmentation:** Parts & Weld (`#panel-left`) were split from Selected Part Material/Inspector/Weld (`#panel-right`); two unsynchronized Material/Isotope/Polytope triads (`#sel-add-mat` lacked physics readout); 4 scattered geometry spawners (Left `#shape-palette`, Left `#btn-add-polytope-mesh`, Bottom `#wings-toolbar` `+ Mesh` silently reading `#sel-add-mat`, RMB menu); Scale Atlas on Left vs `dt`/Environment on Right; `#card-tools` mixed Environment, Volumetric Overlay, `dt`, and viewport cursor tools (`Orbit/Grab/Torch/Cryo`); Simulate mode jumped cards via CSS `order:`; unrelated cards dangled below Right Dock tabs; Eshkol was split across Left Templates and Right bottom; Scale Labs spanned 5 conflicting entry points (`#btn-workshop-labs` couldn't toggle off; `nuclear:*` in `#sel-preset` left stale machine URLs).
- **Mobile-to-4K Ergonomics & Live Bugs:** Found live mobile `ReferenceError: setMobileDrawer is not defined` at old `ulgWorkshopDemo.js:5233` (`#hud-em`) and `:5424` (`scaleLabCtrl.onFocusDockTab`) with a `<= 900` vs `<= 980` breakpoint mismatch; `#wings-toolbar` wrapped 2–4 rows and buried `.cam-zoom-pad` (`bottom: 62px`) even at `1024–1440px`; `.toast-msg` covered `#wings-toolbar`; `.wings-modal-hud` overlapped wrapped `.hud-bar`; `< 40px` touch targets + `11px` inputs triggering iOS auto-zoom; touch `pointerdown` instantly committing Wings3D modal ops with no `Tab` key; Law Graph modal `justify-content: center` clipping Column 1 off the left edge on mobile; fixed `312/316px` docks wasting `2560–3840px` width; Paper Light blanket `!important` rules in `src/styles/ulgRetroTheme.css` clobbering `.ws-mp-swatch.active`, `.ulg-em-fl-legend.active`, card elevation, and selector cards.
- **Test & Invariant Contracts:** Preserved every canonical DOM ID, `window.__ulgWorkshop` method, desktop on-load visibility selectors, `#hud-yield` inline `style="display:none"`, `#chk-scale-auto-lab` unchecked HTML default, `#ws-viewport-lab-strip` default `.hidden`, top-left `(0..36, 0..36)` and Simulate bottom-left `(48, H-48)` click-through, zero `innerHTML`, zero `<iframe>`, and ADR-0001 rules.

### Changes Implemented

- **New modular controller [`src/demos/workshopLayoutController.js`](../../../src/demos/workshopLayoutController.js):** Single `WORKSHOP_MOBILE_BREAKPOINT_PX = 980` source of truth, `setMobileDrawer`, `closeMobileDrawers`, `setLeftSection` (`parts` | `create` | `library`), `setDockCollapsed`, `toggleDockCollapsed`, `matchMedia` handling, strict DOM (zero `innerHTML`).
- **Unified layout & responsive shell [`workshop.html`](../../../workshop.html):**
  - Left Dock (`#panel-left` — Assembly & Materials): sticky `#left-section-nav` (`Parts & Mat` | `+ Create` | `Library`) with 3 mobile tab panes / 3 desktop open `<details>` sections uniting `#parts-list` + `#card-inspector` (side-by-side 2-column grid via CSS `@container left-dock (min-width: 450px)` on large-format displays), Material Brush + live `#add-mat-physics-readout` + `#btn-brush-match-sel`/`#btn-brush-apply-sel` + all 3 geometry spawners (`#shape-palette`, `#sel-wings-prim`/`#btn-add-wings-prim`, `#btn-add-polytope-mesh`) + Snap/Align, and Machines/Templates/Share/JSON.
  - Right Dock (`#panel-right` — Physics, Scale & Observers): zero CSS `order:` jumping; clean 4-tab layout (`Sim` telemetry+`dt`+Environment, `EM` sensor+`#sel-overlay`, `Laws` DAG+Eshkol distill+Live Eshkol Law Lab, `Labs` in-volume Scale/Nuclear labs) plus shared bottom `#card-scale-atlas` accessible across all 4 tabs; `@container right-dock (min-width: 450px)` expands `.tel-grid` to 4 columns.
  - Zero-overlap `.viewport-overlay-grid`: Row 1 `.hud-stack` (`pointer-events: none` preserving `(0..36, 0..36)` click-through), Row 2 `#wings-modal-hud`, Row 3 `.cam-zoom-pad`, Row 4 `#toast-msg`, Row 5 centered `#wings-toolbar` (Build) or new `#sim-tool-bar` (Simulate: `Orbit/Grab/Torch/Cryo` + clickable `#sim-bar-dt-badge`).
  - Mobile & coarse-pointer polish: `>= 34–40px` touch targets, `16px` inputs on coarse pointers (no iOS auto-zoom), landscape safe-area insets, opaque flush sticky nav headers (zero bleed-through caught during visual inspection), single-row horizontal-scroll bottom toolbar on mobile, Law Graph `justify-content: safe center`, fluid large-format docks up to `620px / 580px` on `>= 2200px` displays, independent desktop dock collapse (`◧`/`◨`, `[`/`]`).
  - Caught and fixed CSS Grid auto-placement bug (`grid-template-columns: 0 ...` placed `<main>` in the `0px` column when left dock hid; replaced with explicit visible-column templates).
- **Theme & controller updates:**
  - [`src/styles/ulgRetroTheme.css`](../../../src/styles/ulgRetroTheme.css): scoped legacy Paper Light blanket `!important` rules with `:not([data-ulg-lab="workshop"])` (zero change to other ULG apps).
  - [`src/demos/ulgWorkshopDemo.js`](../../../src/demos/ulgWorkshopDemo.js): wired `createWorkshopLayoutController`, fixed `setMobileDrawer` `ReferenceError` and `900`/`980` mismatch, added live `#add-mat-physics-readout` + `Match`/`Apply` brush sync, clickable `#hud-scale` & `#sim-bar-dt-badge`, `nuclear:*` share-link fix, touch Wings3D modal drag, `[`/`]` dock collapse & `F`/`+`/`-` collision fixes, additive `window.__ulgWorkshop` helpers (`setLeftSection`, `setDockCollapsed`, `toggleDockCollapsed`, `setMobileDrawer`, `getLayoutState`).
  - [`src/demos/workshopScaleLabController.js`](../../../src/demos/workshopScaleLabController.js): `#btn-workshop-labs` now cleanly toggles Labs OFF when active.
  - [`src/demos/ulgWorkshopWingsController.js`](../../../src/demos/ulgWorkshopWingsController.js): mounted `#wings-modal-hud` inside `.viewport-overlay-grid`, added tap-friendly `#btn-wings-modal-exact` (`Exact #`), anchored bottom-toolbar `Actions ▾` menu upward, coarse-pointer status hint.
  - [`src/demos/ulgMaterialPolytopeSelector.js`](../../../src/demos/ulgMaterialPolytopeSelector.js): compact mobile footer (`<= 780px`) keeping grid height usable.
- **Governance & tests:** Added `ADR-0008` (`.icc/adrs/ADR-0008-*.json`), incident invariant `workshop-unified-control-layout-and-responsive-ergonomics` in `.icc/architecture-model.yaml`, unit test `tests/workshopControlLayout.test.mjs`, and native Vulkan test `tests/workshopControlLayout.native.test.mjs`.

### Verification

- **Focused host unit tests:** `23/23 PASS` (`workshopControlLayout`, `workshopEmergentPhysics`, `workshopSsEmLinesAndEmbeddedLabs`, `workshopPeerComputeAndLawGraph`, `workshopTemplatesClipboardAndNuclear`).
- **New native Vulkan layout E2E (`tests/workshopControlLayout.native.test.mjs`):** `PASS` (`12.7 s`) — visibility canary, unified grouping, brush preview/sync, dock collapse, zero overlap & `(20, 20)` click-through across `320×640`, `390×844`, `844×390`, `1024×768`, `1280×800`, `1440×900`, `2560×1440`, `3840×2160` (Build + Simulate), mobile `#hud-em`/`#btn-workshop-labs`/left drawer tabs/`#sim-tool-bar`/Law Graph safe scroll. Visually inspected all 7 screenshots (`1440×900` Dark/Light, `2560×1440` Dark 2-col dock, `390×844` Build/Drawer/Sim Dark/Light) plus direct WebGPU `large-2560x1440-canvas.png`.
- **11 existing native headless Vulkan regression suites (`--test-concurrency=1`, `MemoryMax=4G`, `CPUQuota=50%`, `KERNEL_CLEAN`, `ZERO_HEADLESS_CHROME`):**
  - `ulgMaterialPolytopeSelector` (`67.6 s`), `workshop40OomAndMultiSelect` (`30.9 s`), `workshopContinuousZoomDtStellar` (`22.6 s`), `workshopCriticalMassExcursion` (`100.8 s`), `workshopEmSpectrumSensor` (`21.9 s`), `workshopEmergentEmMhdFusion` (`34.6 s`), `workshopPeerComputeAndLawGraph` (`53.4 s`), `workshopSsEmLinesAndEmbeddedLabs` (`59.4 s`), `workshopTemplatesClipboardAndNuclear` (`19.9 s`), `workshopWings3dAndWebxr` (`8.9 s`), and `workshopEmergentPhysics` (`428.9 s` against `https://127.0.0.1:5173/`; initial run hit default port `5179` mismatch) — **`12/12` native suites PASS**.
- **Full host `npm test`:** `6,382 pass / 0 fail / 283 skipped` (`100.7 s`).
- **Production build:** `npm run build` (`3.12 s`, `54M dist/`).
