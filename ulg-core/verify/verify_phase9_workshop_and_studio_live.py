#!/usr/bin/env python3
"""ULG 2.0 Phase 9B Live Chrome WebGPU E2E Verification — Workshop DOM/Theme/Mobile,
Live `.esk` Law Lab in Workshop, & Studio `launchParams.eshkolLaw` URLSearchParams-Safe Binding.

Verifies on a real http://127.0.0.1 secure origin in headless Chrome (macOS Metal & Linux Vulkan):
  Part A — Full `workshop.html` Real DOM UI, Theme Sync & Mobile 390x844 E2E:
    1. Boots `workshop.html` cleanly with `#card-eshkol-live-law` collapsed by default (0 WASM fetched).
    2. Selects `electric-motor-cart` (Library) and clicks `#btn-load-preset`.
    3. Blur-safe Inspector test: fills `#inp-part-name` with `'Renamed Part 0'`, clicks
       `#parts-list .list-item[data-part-idx="1"]`, verifies row 1 selected on FIRST click
       AND row 0 text includes `'Renamed Part 0'`.
    4. Clicks `#btn-mode-sim`, clicks `#ws-canvas`, presses `Space` -> `isPlaying() === false`.
    5. Clicks `#btn-sim-step` -> `simTimeS` advances strictly.
    6. Visible canvas animation: `stepOnce(4)` -> `capturePng()` vs `stepOnce(18)` -> `capturePng()`,
       verifies both PNGs `> 2000` chars and differ.
    7. Theme sync: sets Paper Light via `window.__ulgWorkshop.setTheme('paper-light')` -> `data-ulg-theme-mode === 'light'` & `isLightTheme() === true`;
       sends `ulg-exowebtui-theme` postMessage (`section9`, `isLight: false`) -> `'dark'` & `isLightTheme() === false`.
    8. Mobile `390x844` Simulate-mode layout check: zero horizontal overflow (`scrollWidth <= innerWidth + 1`)
       and zero clipped visible header buttons (`maxBtnRight <= 390.5`).
  Part B — Live `.esk` Law Lab Inside `workshop.html`:
    1. Restores `1280x800`, opens `#card-eshkol-live-law` (`summary` click).
    2. Compiles base `.esk` live on WebGPU (`status === 'COMPILED'`, `wgslErrors === 0`,
       `gpuErrorCount === 0`, shared single `GPUDevice`, matching `getCompiledEshkolLaw()` SHA-256).
    3. Edits `.esk` bulk modulus factor to `1.45` and recompiles -> distinct SHA-256 hash,
       `#workshop-eshkol-law-readout` shows `k_eff=1.45x`, `coupling.bulkModulusFactor === 1.45`.
    4. Injects adversarial `;` parser-differential payload -> `SANDBOX_REJECTED: parser_differential`
       AND previous valid compiled law is preserved/uncorrupted.
    5. Evaluates Tait EOS expression on live Eshkol v1.4.0 VM inside Workshop -> `relErr < 1e-12` (0.0).
  Part C — Studio `launchParams.eshkolLaw` URLSearchParams-Safe End-to-End Check:
    1. Verifies default-OFF leaves `globalThis.__ULG_ACTIVE_ESHKOL_LAW__` untouched & zero extra DOM.
    2. Verifies `stripNonScalarLaunchParams` / `normalizeOverlayEshkolLaw` / `bindOverlayEshkolLaw`:
       no `[object Object]` leakage into `URLSearchParams`, valid compiled WGSL binds cleanly to
       `globalThis.__ULG_ACTIVE_ESHKOL_LAW__` + XSS-safe `#sph-eshkol-law-badge`, `release()` clears to `null`,
       and invalid/oversized/NaN/scalar-workgroup payloads fail closed.
  Global Invariants:
    0 page errors, 0 console errors, 0 uncaptured WebGPU errors, 0 external CDN requests.
"""

from __future__ import annotations

import http.server
import json
import math
import os
import shutil
import subprocess
import sys
import threading
import urllib.parse
from pathlib import Path

try:
    from playwright.sync_api import sync_playwright
except ModuleNotFoundError:
    sync_playwright = None

WT = Path(__file__).resolve().parents[2]
ADVERSARIAL_PAYLOAD = "(begin (lambda () (+ pi;))(display 1337)(begin (+ 1\n2)))"
TAIT_VM_EXPR = "(* 2.2e9 (- (expt (/ 1.0 0.98) 7.0) 1.0))"
TAIT_EXPECTED = 2.2e9 * ((1.0 / 0.98) ** 7.0 - 1.0)


def resolve_eshkol_vm_dir() -> Path:
    candidates: list[Path] = []
    env_dir = os.environ.get("ESHKOL_VM_STATIC_DIR")
    if env_dir:
        candidates.append(Path(env_dir))
    candidates.extend([
        WT.parent.parent.parent / "eshkol" / "site" / "static",
        WT.parent.parent / "eshkol" / "site" / "static",
        WT.parent / "eshkol" / "site" / "static",
        WT / "public" / "service-assets" / "eshkol" / "vm",
        Path.home() / "Desktop" / "eshkol" / "site" / "static",
    ])
    for cand in candidates:
        if (cand / "eshkol-vm.js").is_file() and (cand / "eshkol-vm.wasm").is_file():
            return cand
    searched = ", ".join(str(c) for c in candidates)
    raise FileNotFoundError(f"Could not locate eshkol-vm.js + eshkol-vm.wasm in: {searched}")


def find_chrome_executable(is_linux: bool) -> str | None:
    if is_linux:
        for name in ("google-chrome", "google-chrome-stable", "chromium", "chromium-browser"):
            found = shutil.which(name)
            if found:
                return found
        candidates = (
            "/usr/bin/google-chrome",
            "/usr/bin/chromium",
            "/usr/bin/chromium-browser",
            "/snap/bin/chromium",
            "/opt/google/chrome/chrome",
        )
        return next((c for c in candidates if os.path.exists(c)), None)
    candidates = ("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",)
    return next((c for c in candidates if os.path.exists(c)), None)


STUDIO_THREE_STUB_JS = """\
export class Vector3 {}
export class Vector2 {}
export class Matrix4 {}
export class Color {}
export class FogExp2 {}
export class Scene {}
export class PerspectiveCamera {}
export class WebGLRenderer {}
export class Group {}
export class Mesh {}
export class Points {}
export class BufferGeometry {}
export class BufferAttribute {}
export class InstancedMesh {}
export class BoxGeometry {}
export class SphereGeometry {}
export class PlaneGeometry {}
export class MeshStandardMaterial {}
export class MeshPhysicalMaterial {}
export class MeshBasicMaterial {}
export class ShaderMaterial {}
export class PointsMaterial {}
export class AmbientLight {}
export class DirectionalLight {}
export class HemisphereLight {}
export class PointLight {}
export class PMREMGenerator {}
export class DataTexture {}
export class CanvasTexture {}
export class TextureLoader {}
export class EquirectangularReflectionMapping {}
export class SRGBColorSpace {}
export class ACESFilmicToneMapping {}
export class DoubleSide {}
export class BackSide {}
export class FrontSide {}
export class AdditiveBlending {}
export class NormalBlending {}
export class FloatType {}
export class HalfFloatType {}
export class RGBAFormat {}
export class RedFormat {}
export class LinearFilter {}
export class NearestFilter {}
export class ClampToEdgeWrapping {}
export class RepeatWrapping {}
export class Raycaster {}
export class Box3 {}
export class Quaternion {}
export class Euler {}
export class InstancedBufferGeometry {}
export class InstancedBufferAttribute {}
export class RawShaderMaterial {}
export class DynamicDrawUsage {}
export class OrbitControls {}
export class MarchingCubes {}
export class RoomEnvironment {}
export class WebGPURenderer {}
export class MeshPhysicalNodeMaterial {}
export class MeshStandardNodeMaterial {}
export class PointsNodeMaterial {}
export class SpriteNodeMaterial {}
export class StorageBufferAttribute {}
export class StorageInstancedBufferAttribute {}
export function createBufferVolumeDescriptor() { return null; }
export function createMarchingCubesSurfaceAdapter() { return null; }
export default {};
"""

STUDIO_PEERCOMPUTE_FALLBACK_JS = """\
export const CAPABILITIES_SCHEMA = 'peercompute.capabilities.v1';
export const CAPABILITY_BENCHMARK_SCHEMA = 'peercompute.capability-benchmark.v1';
export const MANAGED_GPU_DEVICE_SCHEMA = 'peercompute.managed-gpu-device.v1';
export const WORKLOAD_SIZING_SCHEMA = 'peercompute.workload-sizing.v1';
export const REMOTE_COMPUTE_REQUEST_SCHEMA = 'peercompute.remote-compute-request.v1';
export const REMOTE_COMPUTE_RESULT_SCHEMA = 'peercompute.remote-compute-result.v1';
export const REMOTE_TASK_GRAPH_REQUEST_SCHEMA = 'peercompute.remote-task-graph-request.v1';
export const REMOTE_TASK_GRAPH_RESULT_SCHEMA = 'peercompute.remote-task-graph-result.v1';
export const RESERVATION_LEDGER_SCHEMA = 'peercompute.reservation-ledger.v1';
export const SPATIAL_TILE_LEASE_SCHEMA = 'peercompute.spatial-tile-lease.v1';
export const SPATIAL_TILE_BOUNDARY_SCHEMA = 'peercompute.spatial-tile-boundary.v1';
export const SPATIAL_TILE_EVENT_SCHEMA = 'peercompute.spatial-tile-event.v1';
export const SPATIAL_TILE_STATES = Object.freeze({});
export const LOCAL_ARTIFACT_CACHE_SCHEMA = 'peercompute.local-artifact-cache.v1';
export const CONNECTION_PATHS = Object.freeze({});
export const DIRECT_UNICAST_PROTOCOL = 'direct-unicast';
export const ICE_TRANSPORT_POLICIES = Object.freeze({});
export class NodeKernel {}
export class ComputeManager {}
export class StateManager {}
export class ReservationLedger {}
export class SpatialTileLeaseBroker {}
export class DataState {}
export class LocalArtifactCache {}
export class NetworkManager {}
export class GPUHubManager {}
export class ResidentStageWorkerBackend {}
export class GpuResidentLaneManager {}
export class RuntimeBudgetGovernor {}
export function classifyConnectionPath() { return 'direct'; }
export function normalizeIceTransportPolicy(v) { return v || 'all'; }
export function createResidentStageWorkerBackend() { return null; }
export function createRemoteResultQuorumValidator() { return () => true; }
export function evaluateRemoteResultQuorum() { return { ok: true }; }
export function createPlacementAdmissionPolicy() { return () => true; }
export function evaluatePlacementAdmission() { return { admitted: true }; }
export function registerDefaultWorkerBootstrapURL() {}
export function getDefaultWorkerBootstrapURL() { return null; }
export function detectBrowserEnvironment() { return { os: 'desktop', isMobile: false }; }
export async function probeCapabilities() {
  return {
    schema: CAPABILITIES_SCHEMA,
    tier: 'desktop',
    environment: { os: 'desktop' },
    cpu: { cores: navigator?.hardwareConcurrency || 4, wasmSimd: true },
    webgpu: { available: Boolean(navigator?.gpu), limits: { maxStorageBuffersPerShaderStage: 16 } }
  };
}
export function readCapabilityOverrides() { return {}; }
export function inferHardwareTier() { return 'desktop'; }
export function defaultTierBudgets() { return {}; }
export function computeHardwareFingerprint() { return 'harness'; }
export function buildPromotedRequiredLimits() { return {}; }
export async function requestManagedGpuDevice() { return null; }
export function createCapabilityBenchmarkCache() { return { get: () => null, set: () => {} }; }
export function classifyPerformance() { return 'high'; }
export async function benchmarkCapabilities() { return null; }
export function recommendPixelRatio() { return 1; }
export function sizeCountWorkload(cfg) { return { count: cfg?.baseCount || 64 }; }
export function sizeGrid3dWorkload(cfg) { return { dims: [32, 32, 32] }; }
export function sizeGrid2dWorkload(cfg) { return { dims: [32, 32] }; }
export function selectQualityPreset() { return 'high'; }
export function sizeWorkload(cfg) { return { count: cfg?.baseCount || 64 }; }
export function createRuntimeBudgetGovernor() { return {}; }
"""

STUDIO_LAW_HARNESS_HTML = """<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>ULG Phase 9B Studio Eshkol Law Harness</title>
  <script type="importmap">
  {
    "imports": {
      "three": "/__studio_stub__/three.js",
      "three/webgpu": "/__studio_stub__/three.js",
      "three/examples/jsm/controls/OrbitControls.js": "/__studio_stub__/three.js",
      "three/examples/jsm/objects/MarchingCubes.js": "/__studio_stub__/three.js",
      "three/examples/jsm/environments/RoomEnvironment.js": "/__studio_stub__/three.js",
      "three-webgpu-marching-cubes": "/__studio_stub__/three.js"
    }
  }
  </script>
</head>
<body>
  <div id="overlay-host" style="position:relative;width:640px;height:360px;"></div>
  <script type="module">
    try {
      const {
        normalizeOverlayEshkolLaw,
        stripNonScalarLaunchParams,
        bindOverlayEshkolLaw,
        mountSphPhaseDemoOverlay
      } = await import('/src/visualization/sphPhaseDemoMount.js');
      const { createEshkolBrowserCompiler } = await import('/ulg-core/runtime/eshkolBrowserVmBridge.js');
      const emitterNs = await import('/ulg-core/generated/ulg_mpm_emitter.mjs');
      const emitterFactory = emitterNs.default || emitterNs.Module;
      const compiler = createEshkolBrowserCompiler({ emitterFactory });

      const host = document.getElementById('overlay-host');

      // 1. Default-OFF: no eshkolLaw in launchParams -> globalThis untouched, 0 extra DOM
      const defaultBinding = bindOverlayEshkolLaw(host, {
        scenario: 'iron-ice-quench',
        adaptiveSync: '1',
        residentStepsPerSchedule: 4
      });
      const defaultOffGlobalUntouched = typeof globalThis.__ULG_ACTIVE_ESHKOL_LAW__ === 'undefined';
      const defaultOffBadgeCount = host.querySelectorAll('#sph-eshkol-law-badge').length;
      const defaultOffNullProto = Object.getPrototypeOf(defaultBinding.scalarParams) === null;
      const defaultOffQs = new URLSearchParams(Object.entries(defaultBinding.scalarParams)).toString();
      defaultBinding.release();

      // 2. Compile real .esk -> WGSL via WASM emitter and bind via launchParams.eshkolLaw
      const sampleEsk = [
        '(define (neohookean-iso-pressure J k_vol) (* (* 1.45 k_vol) (- J 1.0) J))',
        '(define (tait-eos-pressure j_val stiffnessPa gamma) (* stiffnessPa (- (expt (/ 1.0 j_val) gamma) 1.0)))',
        '(define (stefan-melt-fraction h_spec h_sol dh_fus) (min 1.0 (max 0.0 (/ (- h_spec h_sol) dh_fus))))',
        '(define (fourier-cond-alpha k_th rho0 cp_mat dt dx_min) (min 0.20 (max 0.0 (* 2.4 (/ (* (/ k_th (* rho0 cp_mat)) dt) (* dx_min dx_min))))))',
        '(define (representative-mass-scale mass_phys rep_count) (* mass_phys (max 1.0 rep_count)))'
      ].join('\\n');
      const compiled = await compiler.compileLawToWgsl(sampleEsk, { precision: 'f32', sse1: true });

      const validLaunchParams = {
        scenario: 'iron-ice-quench',
        engine: 'eshkol-sse1',
        eshkolSse1Engine: '1',
        eshkolLawHash: compiled.lawHashSha256,
        eshkolLaw: {
          lawHashSha256: compiled.lawHashSha256,
          wgslHashSha256: compiled.wgslHashSha256,
          wgsl: compiled.wgsl,
          coupling: { bulkModulusFactor: 1.45, thermalAlphaFactor: 1.2 },
          schemaVersion: 'ulg2.view.eshkol-live-law-panel.v1'
        },
        nestedObjShouldStrip: { leak: 'never' },
        nanShouldStrip: Number.NaN
      };

      const stripped = stripNonScalarLaunchParams(validLaunchParams);
      const validQs = new URLSearchParams(Object.entries(stripped.scalarParams)).toString();
      const noObjectObjectLeak = !validQs.includes('[object') && !validQs.includes('%5Bobject') && !validQs.includes('eshkolLaw=');

      const activeBinding = bindOverlayEshkolLaw(host, validLaunchParams);
      const activeGlobal = globalThis.__ULG_ACTIVE_ESHKOL_LAW__;
      const activeBadge = host.querySelector('#sph-eshkol-law-badge');
      const activeBadgeText = activeBadge?.textContent || '';
      const activeSnapshot = {
        boundGlobalMatches: Boolean(
          activeGlobal &&
          Object.isFrozen(activeGlobal) &&
          Object.isFrozen(activeGlobal.coupling) &&
          activeGlobal.lawHashSha256 === compiled.lawHashSha256 &&
          activeGlobal.wgslChars === compiled.wgsl.length &&
          Math.abs(activeGlobal.coupling.bulkModulusFactor - 1.45) < 1e-6 &&
          Math.abs(activeGlobal.coupling.thermalAlphaFactor - 1.2) < 1e-6
        ),
        badgeText: activeBadgeText,
        badgeMatchesExpected: activeBadgeText === `Eshkol Law: ${compiled.lawHashSha256.slice(0, 10)} (k=1.45x, a=1.20x)`
      };

      activeBinding.release();
      const clearedAfterRelease = globalThis.__ULG_ACTIVE_ESHKOL_LAW__ === null;
      const badgeRemovedAfterRelease = host.querySelectorAll('#sph-eshkol-law-badge').length === 0;

      // 3. Fail-closed invalid payload checks (including dynamic comment/hex/comma/alias workgroup & wgslHash guards)
      const wgsAttr = '@' + 'workgroup_' + 'size';
      const spacedWgsAttr = '@ ' + 'workgroup_' + 'size';
      const oversizedWgsl = 'fn main() {}\\n' + ' '.repeat(260 * 1024);
      const invalidCases = {
        badHash: normalizeOverlayEshkolLaw({
          lawHashSha256: '<scr' + 'ipt>alert(1)</scr' + 'ipt>',
          wgsl: compiled.wgsl,
          coupling: { bulkModulusFactor: 1.0, thermalAlphaFactor: 1.0 }
        }),
        invalidWgslHash: normalizeOverlayEshkolLaw({
          lawHashSha256: compiled.lawHashSha256,
          wgslHashSha256: 'not-a-valid-sha256',
          wgsl: compiled.wgsl,
          coupling: { bulkModulusFactor: 1.0, thermalAlphaFactor: 1.0 }
        }),
        emptyWgslHash: normalizeOverlayEshkolLaw({
          lawHashSha256: compiled.lawHashSha256,
          wgslHashSha256: '',
          wgsl: compiled.wgsl,
          coupling: { bulkModulusFactor: 1.0, thermalAlphaFactor: 1.0 }
        }),
        nonStringWgslHash: normalizeOverlayEshkolLaw({
          lawHashSha256: compiled.lawHashSha256,
          wgslHashSha256: 42,
          wgsl: compiled.wgsl,
          coupling: { bulkModulusFactor: 1.0, thermalAlphaFactor: 1.0 }
        }),
        oversized: normalizeOverlayEshkolLaw({
          lawHashSha256: compiled.lawHashSha256,
          wgsl: oversizedWgsl,
          coupling: { bulkModulusFactor: 1.0, thermalAlphaFactor: 1.0 }
        }),
        scalarWorkgroup: normalizeOverlayEshkolLaw({
          lawHashSha256: compiled.lawHashSha256,
          wgsl: `@compute ${wgsAttr}(1) fn main() {}`,
          coupling: { bulkModulusFactor: 1.0, thermalAlphaFactor: 1.0 }
        }),
        commentWorkgroupBypass: normalizeOverlayEshkolLaw({
          lawHashSha256: compiled.lawHashSha256,
          wgsl: `@compute ${wgsAttr}(/*x*/ 1) fn main() {}`,
          coupling: { bulkModulusFactor: 1.0, thermalAlphaFactor: 1.0 }
        }),
        nestedCommentWorkgroupBypass: normalizeOverlayEshkolLaw({
          lawHashSha256: compiled.lawHashSha256,
          wgsl: `@compute ${wgsAttr}(/* outer /* inner */ outer */ 1) fn main() {}`,
          coupling: { bulkModulusFactor: 1.0, thermalAlphaFactor: 1.0 }
        }),
        hexWorkgroupBypass: normalizeOverlayEshkolLaw({
          lawHashSha256: compiled.lawHashSha256,
          wgsl: `@compute ${wgsAttr}(0x1) fn main() {}`,
          coupling: { bulkModulusFactor: 1.0, thermalAlphaFactor: 1.0 }
        }),
        trailingCommaWorkgroupBypass: normalizeOverlayEshkolLaw({
          lawHashSha256: compiled.lawHashSha256,
          wgsl: `@compute ${wgsAttr}(1,) fn main() {}`,
          coupling: { bulkModulusFactor: 1.0, thermalAlphaFactor: 1.0 }
        }),
        trailingComma3dWorkgroupBypass: normalizeOverlayEshkolLaw({
          lawHashSha256: compiled.lawHashSha256,
          wgsl: `@compute ${wgsAttr}(1, 1, 1,) fn main() {}`,
          coupling: { bulkModulusFactor: 1.0, thermalAlphaFactor: 1.0 }
        }),
        spaceAfterAtWorkgroupBypass: normalizeOverlayEshkolLaw({
          lawHashSha256: compiled.lawHashSha256,
          wgsl: `@compute ${spacedWgsAttr}(1) fn main() {}`,
          coupling: { bulkModulusFactor: 1.0, thermalAlphaFactor: 1.0 }
        }),
        constAliasWorkgroupBypass: normalizeOverlayEshkolLaw({
          lawHashSha256: compiled.lawHashSha256,
          wgsl: `const W = 1u; @compute ${wgsAttr}(W) fn main() {}`,
          coupling: { bulkModulusFactor: 1.0, thermalAlphaFactor: 1.0 }
        }),
        nanCoupling: normalizeOverlayEshkolLaw({
          lawHashSha256: compiled.lawHashSha256,
          wgsl: compiled.wgsl,
          coupling: { bulkModulusFactor: Number.NaN, thermalAlphaFactor: 1.0 }
        }),
        negCoupling: normalizeOverlayEshkolLaw({
          lawHashSha256: compiled.lawHashSha256,
          wgsl: compiled.wgsl,
          coupling: { bulkModulusFactor: -2.0, thermalAlphaFactor: 1.0 }
        })
      };
      const allInvalidFailClosed = Object.values(invalidCases).every((v) => v === null);

      const clampedLaw = normalizeOverlayEshkolLaw({
        lawHashSha256: compiled.lawHashSha256,
        wgsl: compiled.wgsl,
        coupling: { bulkModulusFactor: 99.0, thermalAlphaFactor: 0.01 }
      });
      const clampPass = Boolean(
        clampedLaw &&
        clampedLaw.coupling.bulkModulusFactor === 10.0 &&
        clampedLaw.coupling.thermalAlphaFactor === 0.1
      );

      // Invalid eshkolLaw inside launchParams still must NOT leak [object Object] into URLSearchParams
      const invalidLaunchStrip = stripNonScalarLaunchParams({
        scenario: 'iron-ice-quench',
        eshkolLaw: { bad: true }
      });
      const invalidQs = new URLSearchParams(Object.entries(invalidLaunchStrip.scalarParams)).toString();
      const invalidStillStripped = (
        invalidLaunchStrip.eshkolLaw === null &&
        invalidQs === 'scenario=iron-ice-quench' &&
        !invalidQs.includes('[object')
      );

      // 4. Out-of-order concurrent bindOverlayEshkolLaw save/restore stack
      const hostA = document.createElement('div');
      const hostB = document.createElement('div');
      const hashB = 'b'.repeat(64);
      const bindA = bindOverlayEshkolLaw(hostA, validLaunchParams);
      const bindB = bindOverlayEshkolLaw(hostB, {
        scenario: 'iron-ice-quench',
        eshkolLaw: {
          lawHashSha256: hashB,
          wgslHashSha256: compiled.wgslHashSha256,
          wgsl: compiled.wgsl,
          coupling: { bulkModulusFactor: 2.0, thermalAlphaFactor: 0.9 }
        }
      });
      const topIsBAfterSecondBind = globalThis.__ULG_ACTIVE_ESHKOL_LAW__ === bindB.eshkolLaw;
      bindA.release();
      const topStaysBAfterOutOfOrderARelease = globalThis.__ULG_ACTIVE_ESHKOL_LAW__ === bindB.eshkolLaw;
      bindB.release();
      const clearedAfterFinalBRelease = globalThis.__ULG_ACTIVE_ESHKOL_LAW__ === null;

      // LIFO restore order check: bind A -> bind B -> release B (restores A!) -> release A (null)
      const lifoA = bindOverlayEshkolLaw(hostA, validLaunchParams);
      const lifoB = bindOverlayEshkolLaw(hostB, {
        scenario: 'iron-ice-quench',
        eshkolLaw: {
          lawHashSha256: hashB,
          wgsl: compiled.wgsl,
          coupling: { bulkModulusFactor: 2.0, thermalAlphaFactor: 0.9 }
        }
      });
      lifoB.release();
      const lifoRestoredA = globalThis.__ULG_ACTIVE_ESHKOL_LAW__ === lifoA.eshkolLaw;
      lifoA.release();
      const lifoClearedNull = globalThis.__ULG_ACTIVE_ESHKOL_LAW__ === null;
      const concurrentStackOk = Boolean(
        topIsBAfterSecondBind &&
        topStaysBAfterOutOfOrderARelease &&
        clearedAfterFinalBRelease &&
        lifoRestoredA &&
        lifoClearedNull
      );

      // 5. Real mountSphPhaseDemoOverlay blocked-preflight close() cleanup test
      const blockedHandle = await mountSphPhaseDemoOverlay({
        studioManaged: true,
        launchParams: {
          ...validLaunchParams,
          residentWorkers: '0'
        }
      });
      const blockedPreflightReady = blockedHandle?.simulationRuntimePrerequisite?.ready;
      const blockedPreflightStatus = blockedHandle?.simulationRuntimePrerequisite?.status ?? null;
      const blockedActiveLawHash = blockedHandle?.getActiveEshkolLaw?.()?.lawHashSha256 ?? null;
      const blockedGlobalBeforeClose = globalThis.__ULG_ACTIVE_ESHKOL_LAW__?.lawHashSha256 ?? null;
      const blockedBadgeBeforeClose = blockedHandle?.overlay?.querySelectorAll?.('#sph-eshkol-law-badge')?.length ?? 0;
      blockedHandle.close();
      const blockedGlobalAfterClose = globalThis.__ULG_ACTIVE_ESHKOL_LAW__;
      const blockedOverlayRemoved = blockedHandle?.overlay?.isConnected === false;
      const blockedBadgeAfterClose = blockedHandle?.overlay?.querySelectorAll?.('#sph-eshkol-law-badge')?.length ?? -1;
      const blockedPreflightCleanup = {
        ok: Boolean(
          blockedPreflightReady === false &&
          blockedPreflightStatus === 'blocked-sph-simulation-workers-disabled' &&
          blockedActiveLawHash === compiled.lawHashSha256 &&
          blockedGlobalBeforeClose === compiled.lawHashSha256 &&
          blockedBadgeBeforeClose === 1 &&
          blockedGlobalAfterClose === null &&
          blockedOverlayRemoved &&
          blockedBadgeAfterClose === 0
        ),
        status: blockedPreflightStatus,
        blockedActiveLawHash,
        blockedGlobalAfterClose,
        blockedOverlayRemoved
      };

      window.__PHASE9_STUDIO_LAW_RESULT__ = {
        ok: Boolean(
          defaultOffGlobalUntouched &&
          defaultOffBadgeCount === 0 &&
          defaultOffNullProto &&
          defaultOffQs.includes('scenario=iron-ice-quench') &&
          noObjectObjectLeak &&
          validQs.includes('engine=eshkol-sse1') &&
          validQs.includes('eshkolLawHash=' + compiled.lawHashSha256) &&
          activeSnapshot.boundGlobalMatches &&
          activeSnapshot.badgeMatchesExpected &&
          clearedAfterRelease &&
          badgeRemovedAfterRelease &&
          allInvalidFailClosed &&
          clampPass &&
          invalidStillStripped &&
          concurrentStackOk &&
          blockedPreflightCleanup.ok
        ),
        defaultOffGlobalUntouched,
        defaultOffBadgeCount,
        defaultOffNullProto,
        noObjectObjectLeak,
        validQs,
        activeSnapshot,
        clearedAfterRelease,
        badgeRemovedAfterRelease,
        allInvalidFailClosed,
        invalidCasesCount: Object.keys(invalidCases).length,
        clampPass,
        invalidStillStripped,
        concurrentStackOk,
        blockedPreflightCleanup,
        compiledWgslChars: compiled.wgsl.length,
        compiledLawHash: compiled.lawHashSha256
      };
    } catch (err) {
      window.__PHASE9_STUDIO_LAW_RESULT__ = { ok: false, error: String(err?.stack || err) };
    }
  </script>
</body>
</html>
"""


WORKSHOP_GPU_INSTRUMENT_INIT_JS = """
(() => {
  window.__PHASE9_GPU_DEVICE_COUNT__ = 0;
  window.__PHASE9_GPU_ERRORS__ = [];
  if (typeof GPUAdapter !== 'undefined' && GPUAdapter.prototype && typeof GPUAdapter.prototype.requestDevice === 'function') {
    const origRequestDevice = GPUAdapter.prototype.requestDevice;
    GPUAdapter.prototype.requestDevice = async function (...args) {
      const dev = await origRequestDevice.apply(this, args);
      window.__PHASE9_GPU_DEVICE_COUNT__ += 1;
      dev?.addEventListener?.('uncapturederror', (ev) => {
        window.__PHASE9_GPU_ERRORS__.push(String(ev?.error?.message || ev?.error || 'unknown WebGPU error'));
      });
      return dev;
    };
  }
})();
"""


def make_handler(wt_dir: Path, eshkol_vm_dir: Path):
    wt_resolved = wt_dir.resolve()
    eshkol_vm_resolved = eshkol_vm_dir.resolve()

    class SafeLoopbackHandler(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            route = urllib.parse.unquote(self.path.split("?", 1)[0])
            if "\x00" in route:
                self.send_response(400)
                self.end_headers()
                return
            if route == "/favicon.ico":
                self.send_response(204)
                self.end_headers()
                return
            if route == "/__studio_eshkol_law_harness__.html":
                self._send_bytes(STUDIO_LAW_HARNESS_HTML.encode("utf-8"), "text/html; charset=utf-8")
                return
            if route == "/__studio_stub__/three.js":
                self._send_bytes(STUDIO_THREE_STUB_JS.encode("utf-8"), "application/javascript; charset=utf-8")
                return
            if route == "/peercompute/peercompute/src/peercompute/core.js":
                self._send_bytes(STUDIO_PEERCOMPUTE_FALLBACK_JS.encode("utf-8"), "application/javascript; charset=utf-8")
                return
            if route.startswith("/eshkol-vm/"):
                rel = route[len("/eshkol-vm/"):].lstrip("/")
                fp = (eshkol_vm_resolved / rel).resolve()
                if not fp.is_relative_to(eshkol_vm_resolved) or not fp.is_file():
                    self.send_response(404)
                    self.end_headers()
                    return
                self._send_file(fp)
                return

            rel = route.lstrip("/")
            fp = (wt_resolved / rel).resolve()
            if not fp.is_relative_to(wt_resolved) or not fp.is_file():
                self.send_response(404)
                self.end_headers()
                return
            if fp.suffix.lower() == ".css" and self.headers.get("Sec-Fetch-Dest") == "script":
                self._send_bytes(b"export {};\n", "application/javascript; charset=utf-8")
                return
            self._send_file(fp)

        def _send_file(self, fp: Path):
            ctype = {
                ".js": "application/javascript; charset=utf-8",
                ".mjs": "application/javascript; charset=utf-8",
                ".wasm": "application/wasm",
                ".wgsl": "text/plain; charset=utf-8",
                ".esk": "text/plain; charset=utf-8",
                ".json": "application/json; charset=utf-8",
                ".html": "text/html; charset=utf-8",
                ".css": "text/css; charset=utf-8",
            }.get(fp.suffix.lower(), "application/octet-stream")
            self._send_bytes(fp.read_bytes(), ctype)

        def _send_bytes(self, data: bytes, ctype: str):
            self.send_response(200)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(data)

        def log_message(self, format, *args):
            pass

    return SafeLoopbackHandler


def run_with_python_playwright(port: int, chrome_args: list[str], chrome_bin: str | None, is_linux: bool) -> dict:
    with sync_playwright() as p:
        launch_kwargs: dict = {"headless": True, "args": chrome_args}
        if chrome_bin:
            launch_kwargs["executable_path"] = chrome_bin
        elif not is_linux:
            launch_kwargs["channel"] = "chrome"

        browser = p.chromium.launch(**launch_kwargs)
        context = None
        try:
            context = browser.new_context(viewport={"width": 1280, "height": 800})
            page = context.new_page()
            page.add_init_script(WORKSHOP_GPU_INSTRUMENT_INIT_JS)

            page_errors: list[str] = []
            console_errors: list[str] = []
            external_reqs: list[str] = []
            wasm_reqs_before_open: list[str] = []
            drawer_opened = False

            def on_request(req):
                u = req.url
                if not u.startswith(f"http://127.0.0.1:{port}/") and not u.startswith("data:"):
                    external_reqs.append(u)
                if not drawer_opened and (".wasm" in u or "eshkol-vm" in u):
                    wasm_reqs_before_open.append(u)

            page.on("pageerror", lambda exc: page_errors.append(str(exc)))
            page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
            page.on("request", on_request)

            # =================================================================
            # PART A — Full workshop.html Real DOM UI, Theme Sync & Mobile 390x844
            # =================================================================
            page.goto(f"http://127.0.0.1:{port}/workshop.html", wait_until="networkidle")
            page.wait_for_function("() => Boolean(window.__ulgWorkshop)", timeout=25000)

            boot_check = page.evaluate("""() => {
                const details = document.getElementById('card-eshkol-live-law');
                const mount = document.getElementById('workshop-eshkol-live-law-mount');
                const readout = document.getElementById('workshop-eshkol-law-readout');
                return {
                    hasWorkshopApi: Boolean(window.__ulgWorkshop),
                    drawerPresent: Boolean(details),
                    drawerCollapsedByDefault: Boolean(details && details.open === false),
                    mountEmptyWhileCollapsed: Boolean(mount && mount.children.length === 0),
                    readoutText: readout?.textContent || '',
                    gpuDeviceCount: window.__PHASE9_GPU_DEVICE_COUNT__ ?? -1,
                };
            }""")

            # 2. Select electric-motor-cart and click #btn-load-preset
            page.locator("#left-nav-library").click()
            page.locator("#pick-preset").click()
            page.locator('#find-results [data-value="electric-motor-cart"]').click()
            page.locator("#btn-load-preset").click()
            page.locator("#left-nav-parts").click()
            page.wait_for_selector('#parts-list .list-item[data-part-idx="1"]', timeout=10000)

            # 3. Blur-safe Inspector test: rename part 0, click row 1 -> row 1 selected on FIRST click & row 0 renamed
            page.locator('#parts-list .list-item[data-part-idx="0"]').click()
            page.locator("#inp-part-name").fill("Renamed Part 0")
            page.locator('#parts-list .list-item[data-part-idx="1"]').click()
            blur_inspector_res = page.evaluate("""() => {
                const row0 = document.querySelector('#parts-list .list-item[data-part-idx="0"]');
                const row1 = document.querySelector('#parts-list .list-item[data-part-idx="1"]');
                return {
                    row1SelectedFirstClick: Boolean(row1 && row1.classList.contains('selected') && row1.getAttribute('aria-selected') === 'true'),
                    row0Text: row0?.textContent || '',
                    row0Renamed: Boolean(row0 && (row0.textContent || '').includes('Renamed Part 0')),
                };
            }""")

            # 4. Click #btn-mode-sim, click #ws-canvas, press Space -> isPlaying() === false
            page.locator("#btn-mode-sim").click()
            page.wait_for_function("() => window.__ulgWorkshop?.getMode?.() === 'simulate'", timeout=15000)
            page.locator("#ws-canvas").click()
            page.keyboard.press("Space")
            space_pause_ok = page.evaluate("() => window.__ulgWorkshop.isPlaying() === false")

            # 5. Click #btn-sim-step -> simTimeS strictly advances
            sim_time_before = page.evaluate("() => window.__ulgWorkshop.getTelemetry()?.simTimeS ?? 0")
            page.locator("#btn-sim-step").click()
            page.wait_for_function(
                "(t0) => (window.__ulgWorkshop.getTelemetry()?.simTimeS ?? 0) > t0",
                arg=sim_time_before,
                timeout=15000,
            )
            sim_time_after = page.evaluate("() => window.__ulgWorkshop.getTelemetry()?.simTimeS ?? 0")

            # 6. Visible canvas animation: stepOnce(4) -> capturePng() vs stepOnce(18) -> capturePng()
            anim_res = page.evaluate("""async () => {
                await window.__ulgWorkshop.stepOnce(4);
                const png1 = window.__ulgWorkshop.capturePng();
                await window.__ulgWorkshop.stepOnce(18);
                const png2 = window.__ulgWorkshop.capturePng();
                return {
                    png1Len: typeof png1 === 'string' ? png1.length : 0,
                    png2Len: typeof png2 === 'string' ? png2.length : 0,
                    pngsDiffer: typeof png1 === 'string' && typeof png2 === 'string' && png1 !== png2,
                };
            }""")

            # 7. Theme sync: programmatic setTheme('paper-light') -> light, postMessage section9 -> dark
            page.evaluate("() => window.__ulgWorkshop.setTheme('paper-light')")
            theme_light = page.evaluate("""() => ({
                attrMode: document.documentElement.getAttribute('data-ulg-theme-mode'),
                isLightTheme: window.__ulgWorkshop.isLightTheme(),
            })""")
            page.evaluate("""() => {
                window.postMessage({
                    type: 'ulg-exowebtui-theme',
                    theme: {
                        id: 'section9',
                        label: 'Section 9',
                        isLight: false,
                        background: [7, 13, 20],
                        surface: [10, 17, 28],
                        surfaceStrong: [16, 26, 42],
                        border: [54, 118, 102],
                        text: [230, 244, 240],
                        muted: [143, 178, 170],
                        accent: [86, 240, 184],
                        onAccent: [4, 16, 13]
                    }
                }, '*');
            }""")
            page.wait_for_function(
                "() => document.documentElement.getAttribute('data-ulg-theme-mode') === 'dark' && window.__ulgWorkshop.isLightTheme() === false",
                timeout=10000,
            )
            theme_dark = page.evaluate("""() => ({
                attrMode: document.documentElement.getAttribute('data-ulg-theme-mode'),
                isLightTheme: window.__ulgWorkshop.isLightTheme(),
            })""")

            # 8. Mobile 390x844 Simulate-mode layout check
            page.set_viewport_size({"width": 390, "height": 844})
            page.wait_for_timeout(150)
            mobile_res = page.evaluate("""() => {
                const mode = window.__ulgWorkshop.getMode();
                const innerW = window.innerWidth;
                const docScrollW = document.documentElement.scrollWidth;
                const bodyScrollW = document.body.scrollWidth;
                const hdrEls = Array.from(document.querySelectorAll('header button, header a'));
                let maxBtnRight = 0;
                let minBtnLeft = 9999;
                let visibleCount = 0;
                for (const el of hdrEls) {
                    const st = getComputedStyle(el);
                    if (st.display === 'none' || st.visibility === 'hidden') continue;
                    const r = el.getBoundingClientRect();
                    if (r.width <= 0 || r.height <= 0) continue;
                    visibleCount += 1;
                    if (r.right > maxBtnRight) maxBtnRight = r.right;
                    if (r.left < minBtnLeft) minBtnLeft = r.left;
                }
                return {
                    mode,
                    innerWidth: innerW,
                    docScrollWidth: docScrollW,
                    bodyScrollWidth: bodyScrollW,
                    noHorizontalOverflow: docScrollW <= innerW + 1 && bodyScrollW <= innerW + 1,
                    visibleHeaderBtnCount: visibleCount,
                    minBtnLeft: Number(minBtnLeft.toFixed(2)),
                    maxBtnRight: Number(maxBtnRight.toFixed(2)),
                    noClippedHeaderButtons: visibleCount > 0 && minBtnLeft >= -0.5 && maxBtnRight <= 390.5,
                };
            }""")

            part_a_pass = bool(
                boot_check["hasWorkshopApi"]
                and boot_check["drawerPresent"]
                and boot_check["drawerCollapsedByDefault"]
                and boot_check["mountEmptyWhileCollapsed"]
                and len(wasm_reqs_before_open) == 0
                and blur_inspector_res["row1SelectedFirstClick"]
                and blur_inspector_res["row0Renamed"]
                and space_pause_ok
                and sim_time_after > sim_time_before
                and anim_res["png1Len"] > 2000
                and anim_res["png2Len"] > 2000
                and anim_res["pngsDiffer"]
                and theme_light["attrMode"] == "light"
                and theme_light["isLightTheme"] is True
                and theme_dark["attrMode"] == "dark"
                and theme_dark["isLightTheme"] is False
                and mobile_res["mode"] == "simulate"
                and mobile_res["noHorizontalOverflow"]
                and mobile_res["noClippedHeaderButtons"]
            )

            # =================================================================
            # PART B — Live `.esk` Law Lab Inside `workshop.html`
            # =================================================================
            page.set_viewport_size({"width": 1280, "height": 800})
            page.wait_for_timeout(100)
            drawer_opened = True
            page.locator("#tab-btn-law-graph").click()
            page.locator("#card-eshkol-live-law > summary").click()
            page.wait_for_selector('#card-eshkol-live-law[open] [data-ulg-esk-panel="1"]', timeout=10000)

            # 2. Base .esk compile on Workshop's shared single GPUDevice
            page.locator("#workshop-eshkol-live-law-mount [data-ulg-esk-compile]").click()
            page.wait_for_selector('#workshop-eshkol-live-law-mount [data-ulg-esk-status="compiled"]', timeout=20000)
            ws_base_compile = page.evaluate("""() => {
                const panel = window.__ulgWorkshop.getEshkolLawPanel();
                const r = panel?.getLastReceipt?.();
                const law = window.__ulgWorkshop.getCompiledEshkolLaw?.();
                return {
                    ok: Boolean(r?.ok),
                    status: r?.status ?? null,
                    wgslErrors: r?.wgslErrors ?? -1,
                    gpuValidated: Boolean(r?.gpuValidated),
                    gpuErrorCount: r?.gpuErrorCount ?? -1,
                    lawHashSha256: r?.lawHashSha256 ?? null,
                    wgslHashSha256: r?.wgslHashSha256 ?? null,
                    apiLawHash: law?.lawHashSha256 ?? null,
                    apiWgslHash: law?.wgslHashSha256 ?? null,
                    apiWgslChars: law?.wgslChars ?? 0,
                    apiFrozen: Boolean(law && Object.isFrozen(law) && Object.isFrozen(law.coupling)),
                    readoutText: document.getElementById('workshop-eshkol-law-readout')?.textContent || '',
                    gpuDeviceCount: window.__PHASE9_GPU_DEVICE_COUNT__ ?? -1,
                };
            }""")

            # 3. Edit .esk bulk modulus factor to 1.45 and recompile
            default_esk = page.locator("#workshop-eshkol-live-law-mount [data-ulg-esk-source]").input_value()
            mod_esk = default_esk.replace("(* k_vol (- J 1.0) J)", "(* (* 1.45 k_vol) (- J 1.0) J)")
            page.locator("#workshop-eshkol-live-law-mount [data-ulg-esk-source]").fill(mod_esk)
            page.locator("#workshop-eshkol-live-law-mount [data-ulg-esk-compile]").click()
            page.wait_for_function(
                """(prevHash) => {
                    const law = window.__ulgWorkshop.getCompiledEshkolLaw?.();
                    return Boolean(law && law.lawHashSha256 !== prevHash);
                }""",
                arg=ws_base_compile["lawHashSha256"],
                timeout=20000,
            )
            ws_mod_compile = page.evaluate("""() => {
                const panel = window.__ulgWorkshop.getEshkolLawPanel();
                const r = panel?.getLastReceipt?.();
                const law = window.__ulgWorkshop.getCompiledEshkolLaw?.();
                return {
                    ok: Boolean(r?.ok),
                    status: r?.status ?? null,
                    wgslErrors: r?.wgslErrors ?? -1,
                    gpuValidated: Boolean(r?.gpuValidated),
                    gpuErrorCount: r?.gpuErrorCount ?? -1,
                    lawHashSha256: r?.lawHashSha256 ?? null,
                    wgslHashSha256: r?.wgslHashSha256 ?? null,
                    apiLawHash: law?.lawHashSha256 ?? null,
                    apiCoupling: law?.coupling ?? null,
                    readoutText: document.getElementById('workshop-eshkol-law-readout')?.textContent || '',
                    gpuDeviceCount: window.__PHASE9_GPU_DEVICE_COUNT__ ?? -1,
                };
            }""")

            # 4. Adversarial `;` parser-differential payload -> SANDBOX_REJECTED + prior law preserved
            page.locator("#workshop-eshkol-live-law-mount [data-ulg-esk-source]").fill(ADVERSARIAL_PAYLOAD)
            page.locator("#workshop-eshkol-live-law-mount [data-ulg-esk-compile]").click()
            page.wait_for_selector(
                '#workshop-eshkol-live-law-mount [data-ulg-esk-status="sandbox_rejected"]',
                timeout=10000,
            )
            ws_adv = page.evaluate("""() => {
                const panel = window.__ulgWorkshop.getEshkolLawPanel();
                const r = panel?.getLastReceipt?.();
                const law = window.__ulgWorkshop.getCompiledEshkolLaw?.();
                return {
                    ok: r?.ok ?? null,
                    status: r?.status ?? null,
                    reason: r?.reason ?? null,
                    badgeText: document.querySelector('#workshop-eshkol-live-law-mount [data-ulg-esk-status]')?.textContent || '',
                    preservedLawHash: law?.lawHashSha256 ?? null,
                    preservedBulkFactor: law?.coupling?.bulkModulusFactor ?? null,
                    readoutText: document.getElementById('workshop-eshkol-law-readout')?.textContent || '',
                };
            }""")

            # 5. Evaluate Tait EOS expression on live Eshkol v1.4.0 VM inside Workshop
            page.locator("#workshop-eshkol-live-law-mount [data-ulg-esk-vm-input]").fill(TAIT_VM_EXPR)
            page.locator("#workshop-eshkol-live-law-mount [data-ulg-esk-vm-eval]").click()
            page.wait_for_selector('#workshop-eshkol-live-law-mount [data-ulg-esk-vm-status="ok"]', timeout=30000)
            ws_vm = page.evaluate("""() => {
                const panel = window.__ulgWorkshop.getEshkolLawPanel();
                const r = panel?.getLastVmResult?.();
                return {
                    ok: Boolean(r?.ok),
                    evalMs: r?.evalMs ?? null,
                    numericValue: r?.numericValue ?? null,
                    rawOutput: r?.rawOutput ?? '',
                    resultHashSha256: r?.resultHashSha256 ?? null,
                    domResultText: document.querySelector('#workshop-eshkol-live-law-mount [data-ulg-esk-vm-result]')?.textContent || '',
                };
            }""")
            vm_rel_err = (
                abs(ws_vm["numericValue"] - TAIT_EXPECTED) / abs(TAIT_EXPECTED)
                if isinstance(ws_vm.get("numericValue"), (int, float)) and math.isfinite(ws_vm["numericValue"])
                else float("inf")
            )
            ws_vm["expected"] = TAIT_EXPECTED
            ws_vm["relErr"] = vm_rel_err

            # Verify Paper Light mode renders cleanly with open Law Lab drawer (zero errors/overflow)
            page.evaluate("() => window.__ulgWorkshop.setTheme('paper-light')")
            light_drawer_ok = page.evaluate("""() => ({
                isLight: window.__ulgWorkshop.isLightTheme(),
                noOverflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
                gpuErrors: [...(window.__PHASE9_GPU_ERRORS__ || [])],
                gpuDeviceCount: window.__PHASE9_GPU_DEVICE_COUNT__ ?? -1,
            })""")
            page.evaluate("() => window.__ulgWorkshop.dispose()")
            dispose_readout_text = page.evaluate(
                "() => document.getElementById('workshop-eshkol-law-readout')?.textContent || ''"
            )
            light_drawer_ok["disposeReadoutReset"] = (
                dispose_readout_text == "Default canonical laws active"
            )

            part_b_pass = bool(
                ws_base_compile["ok"]
                and ws_base_compile["status"] == "COMPILED"
                and ws_base_compile["wgslErrors"] == 0
                and ws_base_compile["gpuValidated"] is True
                and ws_base_compile["gpuErrorCount"] == 0
                and ws_base_compile["apiLawHash"] == ws_base_compile["lawHashSha256"]
                and ws_base_compile["apiWgslHash"] == ws_base_compile["wgslHashSha256"]
                and ws_base_compile["apiWgslChars"] > 1000
                and ws_base_compile["apiFrozen"] is True
                and ws_base_compile["gpuDeviceCount"] == 1
                and ws_mod_compile["ok"]
                and ws_mod_compile["status"] == "COMPILED"
                and ws_mod_compile["wgslErrors"] == 0
                and ws_mod_compile["gpuErrorCount"] == 0
                and ws_mod_compile["lawHashSha256"] != ws_base_compile["lawHashSha256"]
                and ws_mod_compile["wgslHashSha256"] != ws_base_compile["wgslHashSha256"]
                and ws_mod_compile["apiLawHash"] == ws_mod_compile["lawHashSha256"]
                and "k_eff=1.45x" in ws_mod_compile["readoutText"]
                and abs((ws_mod_compile.get("apiCoupling") or {}).get("bulkModulusFactor", 0.0) - 1.45) < 1e-6
                and ws_mod_compile["gpuDeviceCount"] == 1
                and ws_adv["ok"] is False
                and ws_adv["status"] == "SANDBOX_REJECTED"
                and ws_adv["reason"] == "parser_differential"
                and "SANDBOX_REJECTED: parser_differential" in ws_adv["badgeText"]
                and ws_adv["preservedLawHash"] == ws_mod_compile["lawHashSha256"]
                and abs((ws_adv.get("preservedBulkFactor") or 0.0) - 1.45) < 1e-6
                and "k_eff=1.45x" in ws_adv["readoutText"]
                and ws_vm["ok"]
                and math.isfinite(vm_rel_err)
                and vm_rel_err == 0.0
                and light_drawer_ok["isLight"] is True
                and light_drawer_ok["noOverflow"] is True
                and len(light_drawer_ok["gpuErrors"]) == 0
                and light_drawer_ok["gpuDeviceCount"] == 1
                and light_drawer_ok.get("disposeReadoutReset") is True
            )

            # =================================================================
            # PART C — Studio `launchParams.eshkolLaw` URLSearchParams-Safe Check
            # =================================================================
            studio_page = context.new_page()
            studio_page.on("pageerror", lambda exc: page_errors.append(f"[studio-law] {exc}"))
            studio_page.on(
                "console",
                lambda msg: console_errors.append(f"[studio-law] {msg.text}") if msg.type == "error" else None,
            )
            studio_page.on(
                "request",
                lambda req: external_reqs.append(req.url)
                if not req.url.startswith(f"http://127.0.0.1:{port}/") and not req.url.startswith("data:")
                else None,
            )
            studio_page.goto(f"http://127.0.0.1:{port}/__studio_eshkol_law_harness__.html", wait_until="networkidle")
            studio_page.wait_for_function("() => Boolean(window.__PHASE9_STUDIO_LAW_RESULT__)", timeout=20000)
            part_c = studio_page.evaluate("() => window.__PHASE9_STUDIO_LAW_RESULT__")
            studio_page.close()

            part_c_pass = bool(part_c and part_c.get("ok") is True)
            gpu_errors = light_drawer_ok["gpuErrors"]
            ok = bool(
                part_a_pass
                and part_b_pass
                and part_c_pass
                and len(page_errors) == 0
                and len(console_errors) == 0
                and len(gpu_errors) == 0
                and len(external_reqs) == 0
            )
            return {
                "ok": ok,
                "partAWorkshopDomThemeMobile": {
                    "ok": part_a_pass,
                    "boot": boot_check,
                    "wasmRequestsBeforeOpen": wasm_reqs_before_open,
                    "blurSafeInspector": blur_inspector_res,
                    "spacePauseOk": space_pause_ok,
                    "simStep": {"before": sim_time_before, "after": sim_time_after},
                    "canvasAnimation": anim_res,
                    "themeLight": theme_light,
                    "themeDarkPostMessage": theme_dark,
                    "mobile390x844": mobile_res,
                },
                "partBWorkshopLiveEshkolLawLab": {
                    "ok": part_b_pass,
                    "baseCompile": ws_base_compile,
                    "modifiedCompile": ws_mod_compile,
                    "adversarialReject": ws_adv,
                    "vmTaitEval": ws_vm,
                    "lightThemeDrawer": light_drawer_ok,
                },
                "partCStudioEshkolLawBinding": part_c,
                "gpuErrors": gpu_errors,
                "pageErrors": page_errors,
                "consoleErrors": console_errors,
                "externalRequests": external_reqs,
            }
        finally:
            if context is not None:
                context.close()
            browser.close()


def run_with_node_playwright(port: int, chrome_args: list[str], chrome_bin: str | None) -> dict:
    node_driver = r"""
import { createRequire } from 'node:module';
import fs from 'node:fs';
const [wt, portStr, argsJson, resolvedChrome, advPayload, taitExpr, taitExpectedStr, initScript] = process.argv.slice(1);
const port = Number(portStr);
const chromeArgs = JSON.parse(argsJson);
const taitExpected = Number(taitExpectedStr);
const req = createRequire(wt + '/package.json');
const pw = req('playwright');
const isLinux = process.platform === 'linux';
const chromeCandidates = isLinux
  ? ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium', '/opt/google/chrome/chrome']
  : ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
const chromePath = (resolvedChrome && fs.existsSync(resolvedChrome))
  ? resolvedChrome
  : chromeCandidates.find((p) => fs.existsSync(p));
const launchOpts = {
  headless: true,
  args: chromeArgs,
  ...(chromePath ? { executablePath: chromePath } : (!isLinux ? { channel: 'chrome' } : {}))
};
const browser = await pw.chromium.launch(launchOpts);
let context = null;
try {
  context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  await page.addInitScript(initScript);
  const pageErrors = [], consoleErrors = [], externalReqs = [], wasmReqsBeforeOpen = [];
  let drawerOpened = false;
  page.on('pageerror', (e) => pageErrors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('request', (r) => {
    const u = r.url();
    if (!u.startsWith(`http://127.0.0.1:${port}/`) && !u.startsWith('data:')) externalReqs.push(u);
    if (!drawerOpened && (u.includes('.wasm') || u.includes('eshkol-vm'))) wasmReqsBeforeOpen.push(u);
  });

  await page.goto(`http://127.0.0.1:${port}/workshop.html`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.__ulgWorkshop), null, { timeout: 25000 });
  const boot = await page.evaluate(() => {
    const details = document.getElementById('card-eshkol-live-law');
    const mount = document.getElementById('workshop-eshkol-live-law-mount');
    const readout = document.getElementById('workshop-eshkol-law-readout');
    return {
      hasWorkshopApi: Boolean(window.__ulgWorkshop),
      drawerPresent: Boolean(details),
      drawerCollapsedByDefault: Boolean(details && details.open === false),
      mountEmptyWhileCollapsed: Boolean(mount && mount.children.length === 0),
      readoutText: readout?.textContent || '',
      gpuDeviceCount: window.__PHASE9_GPU_DEVICE_COUNT__ ?? -1,
    };
  });

  await page.locator('#left-nav-library').click();
  await page.locator('#pick-preset').click();
  await page.locator('#find-results [data-value="electric-motor-cart"]').click();
  await page.locator('#btn-load-preset').click();
  await page.locator('#left-nav-parts').click();
  await page.waitForSelector('#parts-list .list-item[data-part-idx="1"]', { timeout: 10000 });

  await page.locator('#parts-list .list-item[data-part-idx="0"]').click();
  await page.locator('#inp-part-name').fill('Renamed Part 0');
  await page.locator('#parts-list .list-item[data-part-idx="1"]').click();
  const blurSafeInspector = await page.evaluate(() => {
    const row0 = document.querySelector('#parts-list .list-item[data-part-idx="0"]');
    const row1 = document.querySelector('#parts-list .list-item[data-part-idx="1"]');
    return {
      row1SelectedFirstClick: Boolean(row1 && row1.classList.contains('selected') && row1.getAttribute('aria-selected') === 'true'),
      row0Text: row0?.textContent || '',
      row0Renamed: Boolean(row0 && (row0.textContent || '').includes('Renamed Part 0')),
    };
  });

  await page.locator('#btn-mode-sim').click();
  await page.waitForFunction(() => window.__ulgWorkshop?.getMode?.() === 'simulate', null, { timeout: 15000 });
  await page.locator('#ws-canvas').click();
  await page.keyboard.press('Space');
  const spacePauseOk = await page.evaluate(() => window.__ulgWorkshop.isPlaying() === false);

  const simBefore = await page.evaluate(() => window.__ulgWorkshop.getTelemetry()?.simTimeS ?? 0);
  await page.locator('#btn-sim-step').click();
  await page.waitForFunction((t0) => (window.__ulgWorkshop.getTelemetry()?.simTimeS ?? 0) > t0, simBefore, { timeout: 15000 });
  const simAfter = await page.evaluate(() => window.__ulgWorkshop.getTelemetry()?.simTimeS ?? 0);

  const canvasAnimation = await page.evaluate(async () => {
    await window.__ulgWorkshop.stepOnce(4);
    const png1 = window.__ulgWorkshop.capturePng();
    await window.__ulgWorkshop.stepOnce(18);
    const png2 = window.__ulgWorkshop.capturePng();
    return {
      png1Len: typeof png1 === 'string' ? png1.length : 0,
      png2Len: typeof png2 === 'string' ? png2.length : 0,
      pngsDiffer: typeof png1 === 'string' && typeof png2 === 'string' && png1 !== png2,
    };
  });

  await page.evaluate(() => window.__ulgWorkshop.setTheme('paper-light'));
  const themeLight = await page.evaluate(() => ({
    attrMode: document.documentElement.getAttribute('data-ulg-theme-mode'),
    isLightTheme: window.__ulgWorkshop.isLightTheme(),
  }));
  await page.evaluate(() => {
    window.postMessage({
      type: 'ulg-exowebtui-theme',
      theme: {
        id: 'section9', label: 'Section 9', isLight: false,
        background: [7, 13, 20], surface: [10, 17, 28], surfaceStrong: [16, 26, 42],
        border: [54, 118, 102], text: [230, 244, 240], muted: [143, 178, 170],
        accent: [86, 240, 184], onAccent: [4, 16, 13]
      }
    }, '*');
  });
  await page.waitForFunction(
    () => document.documentElement.getAttribute('data-ulg-theme-mode') === 'dark' && window.__ulgWorkshop.isLightTheme() === false,
    null,
    { timeout: 10000 }
  );
  const themeDarkPostMessage = await page.evaluate(() => ({
    attrMode: document.documentElement.getAttribute('data-ulg-theme-mode'),
    isLightTheme: window.__ulgWorkshop.isLightTheme(),
  }));

  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(150);
  const mobile390x844 = await page.evaluate(() => {
    const mode = window.__ulgWorkshop.getMode();
    const innerW = window.innerWidth;
    const docScrollW = document.documentElement.scrollWidth;
    const bodyScrollW = document.body.scrollWidth;
    const hdrEls = Array.from(document.querySelectorAll('header button, header a'));
    let maxBtnRight = 0, minBtnLeft = 9999, visibleCount = 0;
    for (const el of hdrEls) {
      const st = getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden') continue;
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) continue;
      visibleCount += 1;
      if (r.right > maxBtnRight) maxBtnRight = r.right;
      if (r.left < minBtnLeft) minBtnLeft = r.left;
    }
    return {
      mode, innerWidth: innerW, docScrollWidth: docScrollW, bodyScrollWidth: bodyScrollW,
      noHorizontalOverflow: docScrollW <= innerW + 1 && bodyScrollW <= innerW + 1,
      visibleHeaderBtnCount: visibleCount,
      minBtnLeft: Number(minBtnLeft.toFixed(2)),
      maxBtnRight: Number(maxBtnRight.toFixed(2)),
      noClippedHeaderButtons: visibleCount > 0 && minBtnLeft >= -0.5 && maxBtnRight <= 390.5,
    };
  });

  const partAPass = Boolean(
    boot.hasWorkshopApi && boot.drawerPresent && boot.drawerCollapsedByDefault &&
    boot.mountEmptyWhileCollapsed && wasmReqsBeforeOpen.length === 0 &&
    blurSafeInspector.row1SelectedFirstClick && blurSafeInspector.row0Renamed &&
    spacePauseOk && simAfter > simBefore &&
    canvasAnimation.png1Len > 2000 && canvasAnimation.png2Len > 2000 && canvasAnimation.pngsDiffer &&
    themeLight.attrMode === 'light' && themeLight.isLightTheme === true &&
    themeDarkPostMessage.attrMode === 'dark' && themeDarkPostMessage.isLightTheme === false &&
    mobile390x844.mode === 'simulate' && mobile390x844.noHorizontalOverflow && mobile390x844.noClippedHeaderButtons
  );

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.waitForTimeout(100);
  drawerOpened = true;
  await page.locator('#tab-btn-law-graph').click();
  await page.locator('#card-eshkol-live-law > summary').click();
  await page.waitForSelector('#card-eshkol-live-law[open] [data-ulg-esk-panel="1"]', { timeout: 10000 });
  await page.locator('#workshop-eshkol-live-law-mount [data-ulg-esk-compile]').click();
  await page.waitForSelector('#workshop-eshkol-live-law-mount [data-ulg-esk-status="compiled"]', { timeout: 20000 });
  const baseCompile = await page.evaluate(() => {
    const r = window.__ulgWorkshop.getEshkolLawPanel()?.getLastReceipt?.();
    const law = window.__ulgWorkshop.getCompiledEshkolLaw?.();
    return {
      ok: Boolean(r?.ok), status: r?.status ?? null, wgslErrors: r?.wgslErrors ?? -1,
      gpuValidated: Boolean(r?.gpuValidated), gpuErrorCount: r?.gpuErrorCount ?? -1,
      lawHashSha256: r?.lawHashSha256 ?? null, wgslHashSha256: r?.wgslHashSha256 ?? null,
      apiLawHash: law?.lawHashSha256 ?? null, apiWgslHash: law?.wgslHashSha256 ?? null,
      apiWgslChars: law?.wgslChars ?? 0,
      apiFrozen: Boolean(law && Object.isFrozen(law) && Object.isFrozen(law.coupling)),
      readoutText: document.getElementById('workshop-eshkol-law-readout')?.textContent || '',
      gpuDeviceCount: window.__PHASE9_GPU_DEVICE_COUNT__ ?? -1,
    };
  });

  const defaultEsk = await page.locator('#workshop-eshkol-live-law-mount [data-ulg-esk-source]').inputValue();
  const modEsk = defaultEsk.replace('(* k_vol (- J 1.0) J)', '(* (* 1.45 k_vol) (- J 1.0) J)');
  await page.locator('#workshop-eshkol-live-law-mount [data-ulg-esk-source]').fill(modEsk);
  await page.locator('#workshop-eshkol-live-law-mount [data-ulg-esk-compile]').click();
  await page.waitForFunction(
    (prevHash) => { const law = window.__ulgWorkshop.getCompiledEshkolLaw?.(); return Boolean(law && law.lawHashSha256 !== prevHash); },
    baseCompile.lawHashSha256,
    { timeout: 20000 }
  );
  const modifiedCompile = await page.evaluate(() => {
    const r = window.__ulgWorkshop.getEshkolLawPanel()?.getLastReceipt?.();
    const law = window.__ulgWorkshop.getCompiledEshkolLaw?.();
    return {
      ok: Boolean(r?.ok), status: r?.status ?? null, wgslErrors: r?.wgslErrors ?? -1,
      gpuValidated: Boolean(r?.gpuValidated), gpuErrorCount: r?.gpuErrorCount ?? -1,
      lawHashSha256: r?.lawHashSha256 ?? null, wgslHashSha256: r?.wgslHashSha256 ?? null,
      apiLawHash: law?.lawHashSha256 ?? null, apiCoupling: law?.coupling ?? null,
      readoutText: document.getElementById('workshop-eshkol-law-readout')?.textContent || '',
      gpuDeviceCount: window.__PHASE9_GPU_DEVICE_COUNT__ ?? -1,
    };
  });

  await page.locator('#workshop-eshkol-live-law-mount [data-ulg-esk-source]').fill(advPayload);
  await page.locator('#workshop-eshkol-live-law-mount [data-ulg-esk-compile]').click();
  await page.waitForSelector('#workshop-eshkol-live-law-mount [data-ulg-esk-status="sandbox_rejected"]', { timeout: 10000 });
  const adversarialReject = await page.evaluate(() => {
    const r = window.__ulgWorkshop.getEshkolLawPanel()?.getLastReceipt?.();
    const law = window.__ulgWorkshop.getCompiledEshkolLaw?.();
    return {
      ok: r?.ok ?? null, status: r?.status ?? null, reason: r?.reason ?? null,
      badgeText: document.querySelector('#workshop-eshkol-live-law-mount [data-ulg-esk-status]')?.textContent || '',
      preservedLawHash: law?.lawHashSha256 ?? null,
      preservedBulkFactor: law?.coupling?.bulkModulusFactor ?? null,
      readoutText: document.getElementById('workshop-eshkol-law-readout')?.textContent || '',
    };
  });

  await page.locator('#workshop-eshkol-live-law-mount [data-ulg-esk-vm-input]').fill(taitExpr);
  await page.locator('#workshop-eshkol-live-law-mount [data-ulg-esk-vm-eval]').click();
  await page.waitForSelector('#workshop-eshkol-live-law-mount [data-ulg-esk-vm-status="ok"]', { timeout: 30000 });
  const vmTaitEval = await page.evaluate(() => {
    const r = window.__ulgWorkshop.getEshkolLawPanel()?.getLastVmResult?.();
    return {
      ok: Boolean(r?.ok), evalMs: r?.evalMs ?? null,
      numericValue: r?.numericValue ?? null, rawOutput: r?.rawOutput ?? '',
      resultHashSha256: r?.resultHashSha256 ?? null,
      domResultText: document.querySelector('#workshop-eshkol-live-law-mount [data-ulg-esk-vm-result]')?.textContent || '',
    };
  });
  const vmRelErr = Number.isFinite(vmTaitEval.numericValue)
    ? Math.abs(vmTaitEval.numericValue - taitExpected) / Math.abs(taitExpected)
    : Infinity;
  vmTaitEval.expected = taitExpected;
  vmTaitEval.relErr = vmRelErr;

  await page.evaluate(() => window.__ulgWorkshop.setTheme('paper-light'));
  const lightThemeDrawer = await page.evaluate(() => ({
    isLight: window.__ulgWorkshop.isLightTheme(),
    noOverflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
    gpuErrors: [...(window.__PHASE9_GPU_ERRORS__ || [])],
    gpuDeviceCount: window.__PHASE9_GPU_DEVICE_COUNT__ ?? -1,
  }));
  await page.evaluate(() => window.__ulgWorkshop.dispose());
  lightThemeDrawer.disposeReadoutReset = await page.evaluate(
    () => (document.getElementById('workshop-eshkol-law-readout')?.textContent || '') === 'Default canonical laws active'
  );

  const partBPass = Boolean(
    baseCompile.ok && baseCompile.status === 'COMPILED' && baseCompile.wgslErrors === 0 &&
    baseCompile.gpuValidated && baseCompile.gpuErrorCount === 0 &&
    baseCompile.apiLawHash === baseCompile.lawHashSha256 && baseCompile.apiWgslHash === baseCompile.wgslHashSha256 &&
    baseCompile.apiWgslChars > 1000 && baseCompile.apiFrozen && baseCompile.gpuDeviceCount === 1 &&
    modifiedCompile.ok && modifiedCompile.status === 'COMPILED' && modifiedCompile.wgslErrors === 0 &&
    modifiedCompile.gpuErrorCount === 0 && modifiedCompile.lawHashSha256 !== baseCompile.lawHashSha256 &&
    modifiedCompile.wgslHashSha256 !== baseCompile.wgslHashSha256 &&
    modifiedCompile.apiLawHash === modifiedCompile.lawHashSha256 &&
    modifiedCompile.readoutText.includes('k_eff=1.45x') &&
    Math.abs((modifiedCompile.apiCoupling?.bulkModulusFactor ?? 0) - 1.45) < 1e-6 &&
    modifiedCompile.gpuDeviceCount === 1 &&
    adversarialReject.ok === false && adversarialReject.status === 'SANDBOX_REJECTED' &&
    adversarialReject.reason === 'parser_differential' &&
    adversarialReject.badgeText.includes('SANDBOX_REJECTED: parser_differential') &&
    adversarialReject.preservedLawHash === modifiedCompile.lawHashSha256 &&
    Math.abs((adversarialReject.preservedBulkFactor ?? 0) - 1.45) < 1e-6 &&
    adversarialReject.readoutText.includes('k_eff=1.45x') &&
    vmTaitEval.ok && vmRelErr === 0.0 &&
    lightThemeDrawer.isLight && lightThemeDrawer.noOverflow &&
    lightThemeDrawer.gpuErrors.length === 0 && lightThemeDrawer.gpuDeviceCount === 1 &&
    lightThemeDrawer.disposeReadoutReset === true
  );

  const studioPage = await context.newPage();
  studioPage.on('pageerror', (e) => pageErrors.push(`[studio-law] ${e}`));
  studioPage.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(`[studio-law] ${m.text()}`); });
  studioPage.on('request', (r) => {
    const u = r.url();
    if (!u.startsWith(`http://127.0.0.1:${port}/`) && !u.startsWith('data:')) externalReqs.push(u);
  });
  await studioPage.goto(`http://127.0.0.1:${port}/__studio_eshkol_law_harness__.html`, { waitUntil: 'networkidle' });
  await studioPage.waitForFunction(() => Boolean(window.__PHASE9_STUDIO_LAW_RESULT__), null, { timeout: 20000 });
  const partC = await studioPage.evaluate(() => window.__PHASE9_STUDIO_LAW_RESULT__);
  await studioPage.close();

  const ok = Boolean(
    partAPass && partBPass && partC?.ok === true &&
    pageErrors.length === 0 && consoleErrors.length === 0 &&
    lightThemeDrawer.gpuErrors.length === 0 && externalReqs.length === 0
  );
  console.log(JSON.stringify({
    ok,
    partAWorkshopDomThemeMobile: {
      ok: partAPass, boot, wasmRequestsBeforeOpen: wasmReqsBeforeOpen,
      blurSafeInspector, spacePauseOk, simStep: { before: simBefore, after: simAfter },
      canvasAnimation, themeLight, themeDarkPostMessage, mobile390x844
    },
    partBWorkshopLiveEshkolLawLab: {
      ok: partBPass, baseCompile, modifiedCompile, adversarialReject, vmTaitEval, lightThemeDrawer
    },
    partCStudioEshkolLawBinding: partC,
    gpuErrors: lightThemeDrawer.gpuErrors,
    pageErrors,
    consoleErrors,
    externalRequests: externalReqs
  }));
} finally {
  if (context) await context.close();
  await browser.close();
}
"""
    proc = subprocess.run(
        [
            "node",
            "--input-type=module",
            "-e",
            node_driver,
            str(WT),
            str(port),
            json.dumps(chrome_args),
            chrome_bin or "",
            ADVERSARIAL_PAYLOAD,
            TAIT_VM_EXPR,
            repr(TAIT_EXPECTED),
            WORKSHOP_GPU_INSTRUMENT_INIT_JS,
        ],
        check=True,
        capture_output=True,
        text=True,
    )
    return json.loads(proc.stdout.strip().splitlines()[-1])


class _ThreadedLoopbackServer(http.server.ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True
    request_queue_size = 256


def main() -> int:
    eshkol_vm_dir = resolve_eshkol_vm_dir()
    handler_cls = make_handler(WT, eshkol_vm_dir)
    httpd = _ThreadedLoopbackServer(("127.0.0.1", 0), handler_cls)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()

    try:
        is_linux = sys.platform.startswith("linux")
        chrome_args = (
            [
                "--headless=new",
                "--use-angle=vulkan",
                "--enable-features=Vulkan,UseSkiaRenderer",
                "--enable-unsafe-webgpu",
                "--ignore-gpu-blocklist",
                "--disable-gpu-sandbox",
                "--no-sandbox",
            ]
            if is_linux
            else ["--headless=new", "--enable-unsafe-webgpu", "--enable-features=WebGPU"]
        )
        chrome_bin = find_chrome_executable(is_linux)

        if sync_playwright is not None:
            summary = run_with_python_playwright(port, chrome_args, chrome_bin, is_linux)
        else:
            summary = run_with_node_playwright(port, chrome_args, chrome_bin)

        summary["eshkolVmAssetDir"] = str(eshkol_vm_dir)
        print(json.dumps(summary, indent=2))
        return 0 if summary["ok"] else 1
    finally:
        httpd.shutdown()
        httpd.server_close()


if __name__ == "__main__":
    raise SystemExit(main())
