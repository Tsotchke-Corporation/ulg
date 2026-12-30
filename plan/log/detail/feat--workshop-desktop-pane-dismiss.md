# Detailed development log: feat/workshop-desktop-pane-dismiss

**Branch:** `feat/workshop-desktop-pane-dismiss` (branched from `ulg2` at `caf73a60`)
**ICC Task ID:** `workshop-desktop-pane-dismiss-20261230`
**Publication state:** Authorized `ulg2` merge & GitHub Pages deploy from `feat/workshop-desktop-pane-dismiss`; future feature branches resume **STRICT PUBLICATION HOLD**.

## Prompts
1. Make the side panes dismissable even in desktop mode.
2. Hide the VR button unless WebXR is detected, remove the Theme button, and move the Laws button underneath the Physics pane.

## Changes Implemented
- **Desktop-dismissable & restorable side panes (`src/demos/workshopLayoutController.js`, `workshop.html`, `src/demos/ulgWorkshopDemo.js`):**
  - Made `.drawer-hdr` (with `#btn-close-left` / `#btn-close-right` `×` buttons) visible on desktop (`> 980px`) inside unified sticky `.dock-sticky-head` bars as well as mobile, with `36×36 px` mobile close targets and `24×24 px` desktop close targets.
  - Updated `#btn-close-left` and `#btn-close-right` to call `setDockCollapsed('left' | 'right', true, { restoreFocus: true })` on desktop while preserving `closeMobileDrawers({ restoreFocus: true })` on mobile.
  - Fixed header dock toggle ARIA/visual consistency (`aria-expanded`, `aria-pressed`, and `.active` all reflect open state), added visible `Build` / `Physics` labels (icon-only between `981–1080 px` to prevent wrapping), and added desktop-only docked viewport edge restore tabs (`#btn-reopen-left-dock` `▸ Build` and `#btn-reopen-right-dock` `Physics ◂`) with Dark + Paper Light theme styling, zero-overlap positioning, and focus restoration.
  - Converted `#panel-right` (`.right-dock`) into a 3-band flex column (`.dock-sticky-head` top, `.dock-scroll-body` scrollable middle, `.dock-sticky-foot` bottom) so scrolled content never bleeds behind the header or collides with the bottom Laws button at `scrollTop = 0`.
- **WebXR-gated VR/AR button (`workshop.html`, `src/demos/ulgWorkshopDemo.js`):**
  - Started `#btn-workshop-xr` with class `hidden` and toggled visibility in `xrBridge`'s `onStateChange` solely when `st.active || st.immersiveVrSupported || st.immersiveArSupported`.
- **Removed Theme button (`workshop.html`, `src/demos/ulgWorkshopDemo.js`):**
  - Removed `#btn-theme-toggle` from Workshop header/DOM bindings while preserving URL (`?theme=paper`), ExoWebTUI `postMessage`, and programmatic `window.__ulgWorkshop.setTheme(themeName)`.
- **Moved Laws button under Physics pane (`workshop.html`, `src/demos/ulgWorkshopDemo.js`):**
  - Removed `#btn-open-law-graph` from `<header>` and placed it in `.dock-sticky-foot` directly beneath `#panel-right` (labeled `⚛ Laws — All 19 Families`). Opening the modal on mobile automatically dismisses the mobile Physics drawer behind it.
- **Tests & Verifiers (`tests/workshopControlLayout.{test,native.test}.mjs`, `tests/workshopEmergentPhysics.native.test.mjs`, `tests/workshopPeerComputeAndLawGraph.native.test.mjs`, `tests/workshopSsEmLinesAndEmbeddedLabs.native.test.mjs`, `ulg-core/verify/verify_phase9_workshop_and_studio_live.py`):**
  - Added static contract assertions and native Vulkan E2E checks for desktop `×` dismiss, edge restore tabs, header toggles, `[`/`]` shortcuts, zero overlap, top-left `(20, 20)` click-through, removed `#btn-theme-toggle`, Laws footer position + mobile drawer auto-dismiss, and a mocked `navigator.xr` second-context test confirming `#btn-workshop-xr` appears when WebXR is detected.
  - Updated existing native tests and `verify_phase9_workshop_and_studio_live.py` to use `window.__ulgWorkshop.setTheme(...)` (and open `#btn-mobile-insp` before clicking `#btn-open-law-graph` on mobile).

## Pivots & Bugs Caught
1. **Sticky footer overlap at `scrollTop = 0`:** Initial `position: sticky; bottom` footer inside `#panel-right` overlapped `#card-scale-atlas` at `1280×800`, caught by `lawsBelowScaleAtlas: false` in `workshopControlLayout.native.test.mjs`. Fixed by splitting `#panel-right` into `.dock-sticky-head`, `.dock-scroll-body`, and `.dock-sticky-foot` so there is zero overlap at any height or scroll offset.
2. **`[`/`]` shortcut focus in test:** After clicking `#btn-toggle-right-dock`, focus remained on a `<button>` which intentionally hits `isTypingTarget` in `ulgWorkshopDemo.js`. Blurred active element before pressing `[`/`]` in the test to verify viewport shortcut toggling without altering global button keyboard semantics.
3. **`pkill -f` self-match:** Cancelled background run cleanup matched its own shell string; switched to bracketed `[g]oogle-chrome` pattern and confirmed zero stray Chrome processes.

## Verification
- Focused unit tests: `23/23 PASS` (`1.76 s`) + `python3 -m py_compile ulg-core/verify/verify_phase9_workshop_and_studio_live.py`.
- **6/6** sequential native headless Vulkan suites PASS (`MemoryMax=4G`, `CPUQuota=50%`, `--test-concurrency=1`, `KERNEL_CLEAN`, `ZERO_HEADLESS_CHROME`):
  - `workshopControlLayout.native.test.mjs` (`15.88 s`, `320×640`..`3840×2160` + WebXR detection context + 7 screenshots + `large-2560x1440-canvas.png` visually inspected)
  - `workshopEmergentPhysics.native.test.mjs` (`149.68 s`)
  - `workshopPeerComputeAndLawGraph.native.test.mjs` (`30.88 s`)
  - `workshopSsEmLinesAndEmbeddedLabs.native.test.mjs` (`33.79 s`)
  - `workshopTemplatesClipboardAndNuclear.native.test.mjs` (`18.84 s`)
  - `workshopWings3dAndWebxr.native.test.mjs` (`8.66 s`)
- Full host `npm test`: `6,382 pass / 0 fail / 283 skipped` (`102.48 s`).
- `npm run build`: `3.67 s`, `54M dist/` (`DOCS_CLEAN`, `ZERO_AI_ATTR`).
