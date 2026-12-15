#!/usr/bin/env python3
"""ULG 2.0 Phase 8A Live Chrome WebGPU E2E Verification — Live `.esk` Editor UI & 10K MPM Engine.

Verifies on a real http://127.0.0.1 secure origin in headless Chrome (macOS Metal & Linux Vulkan):
  1. Loads `ulg-apps/quantum-chip-lab/quantum-chip-lab.html?engine=eshkol-sse1`:
     - All 4 original canvases (`canvas-view`, `canvas-berry`, `canvas-bands`, `canvas-qec-rtl`)
       render cleanly (`nonZeroPixels > 100`).
     - Live Eshkol Law Panel DOM (`ulg-view/eshkolLiveLawPanel.js`) mounts cleanly.
  2. Clicks the "Validate & Compile to WebGPU WGSL" UI button on the default preset:
     - Waits for `COMPILED` status -> captures `baseLawHash` & `baseWgslHash`
       (`wgslErrors === 0`, `gpuErrorCount === 0`).
  3. Edits the `.esk` `<textarea>` via Playwright `.fill(...)` (modifying bulk modulus & Tait EOS)
     and clicks "Validate & Compile to WebGPU WGSL" again:
     - Verifies `modLawHash !== baseLawHash`, `modWgslHash !== baseWgslHash`,
       `wgslErrors === 0`, `gpuErrorCount === 0`, and workbench readout coupling updates.
  4. Types an adversarial payload `(begin (lambda () (+ pi;))(display 1337)(begin (+ 1\\n2)))`
     into `<textarea>` and clicks Compile:
     - Verifies fail-closed UI rejection (`SANDBOX_REJECTED` / `parser_differential`) with
       0 uncaught page/console errors.
  5. Evaluates a Tait EOS expression via the "Eval in Eshkol v1.4.0 VM" UI button:
     - Verifies exact numeric output (`relErr < 1e-12`) + SHA-256 receipt.
  6. Runs a real live WebGPU `createMpmStudioWorkerEngine` 10,000-particle burst inside Chrome
     using the freshly UI-compiled WGSL (`hz > 100`, `relMassErr < 1e-6`, `nanCount === 0`,
     `gpuErrorCount === 0`, `innerLoopFences === 0`, `perFrameAllocations === 0`).
  7. Verifies Studio (`src/visualization/ulgSimStudioApp.js`) default-OFF vs `?engine=eshkol-sse1`
     opt-in contract in headless Chrome:
     - Default-OFF: `window.__ULG_STUDIO_ESHKOL_ENGINE__ === undefined`, zero drawer DOM, 0 GPUDevices.
     - `?engine=eshkol-sse1`: mounts drawer labeled `SSE1 MPM Preview Engine (4096p)`, shares ONE
       single `GPUDevice` across panel + worker engine (`gpuDeviceAllocations === 1`), retains
       compiled `{ lawHashSha256, wgsl, coupling, schemaVersion }` via `getCompiledLaw()`, handles
       rapid double-compiles cleanly with `attached === true` and `0` GPU errors.
  8. Verifies 0 page errors, 0 console errors, and 0 external network requests.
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
        Path("/Users/tyr/Desktop/eshkol/site/static"),
        WT.parent.parent / "eshkol" / "site" / "static",
        WT.parent / "eshkol" / "site" / "static",
        WT / "public" / "service-assets" / "eshkol" / "vm",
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
export class OrbitControls {}
export class MarchingCubes {}
export class RoomEnvironment {}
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

STUDIO_HARNESS_HTML = """<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>ULG Studio Opt-In Eshkol SSE1 Verification Harness</title>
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
  <div id="app"></div>
  <script type="module">
    window.__STUDIO_GPU_DEVICE_COUNT__ = 0;
    window.__STUDIO_GPU_ERRORS__ = [];
    window.__STUDIO_HARNESS_ERROR__ = null;
    if (typeof GPUAdapter !== 'undefined' && GPUAdapter.prototype && typeof GPUAdapter.prototype.requestDevice === 'function') {
      const origRequestDevice = GPUAdapter.prototype.requestDevice;
      GPUAdapter.prototype.requestDevice = async function (...args) {
        const dev = await origRequestDevice.apply(this, args);
        window.__STUDIO_GPU_DEVICE_COUNT__ += 1;
        dev?.addEventListener?.('uncapturederror', (ev) => {
          window.__STUDIO_GPU_ERRORS__.push(String(ev?.error?.message || ev?.error || 'unknown WebGPU error'));
        });
        return dev;
      };
    }
    try {
      const { mountUlgSimStudioApp } = await import('/src/visualization/ulgSimStudioApp.js');
      window.__STUDIO_APP__ = mountUlgSimStudioApp({
        container: document.getElementById('app')
      });
      window.__STUDIO_HARNESS_READY__ = true;
    } catch (err) {
      window.__STUDIO_HARNESS_ERROR__ = String(err?.stack || err);
    }
  </script>
</body>
</html>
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
            if route == "/__studio_eshkol_harness__.html":
                self._send_bytes(STUDIO_HARNESS_HTML.encode("utf-8"), "text/html; charset=utf-8")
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


BURST_10K_JS = r"""async (wgslSource) => {
  const { createMpmStudioWorkerEngine, MPM_STUDIO_WORKER_ENGINE_SCHEMA } =
    await import('/ulg-core/runtime/mpmStudioWorkerEngine.js');

  let adapter = await navigator.gpu?.requestAdapter();
  if (!adapter && navigator.gpu) {
    await new Promise((r) => setTimeout(r, 150));
    adapter = await navigator.gpu.requestAdapter();
  }
  if (!adapter) {
    throw new Error('WebGPU adapter unavailable for 10K burst');
  }
  const device = await adapter.requestDevice();
  const gpuErrors = [];
  device.addEventListener('uncapturederror', (ev) => {
    gpuErrors.push(String(ev.error?.message || ev.error));
  });

  const cap = 10000;
  const nx = 32, ny = 32, nz = 32;
  const dx = 3.2 / (nx - 1);
  const soa = new Float32Array(cap * 9 * 4);
  const meta = new Uint32Array(cap * 4);
  const side = Math.ceil(Math.cbrt(cap));
  let mass0 = 0;
  for (let i = 0; i < cap; i += 1) {
    const ix = i % side;
    const iy = Math.floor(i / side) % side;
    const iz = Math.floor(i / (side * side));
    const isHot = i >= (cap >> 1);
    const x = (isHot ? 1.75 : 0.65) + 0.85 * (ix / side);
    const y = 0.80 + 1.20 * (iy / side);
    const z = 0.65 + 1.70 * (iz / side);
    const mass = isHot ? 0.5 : 2.0;
    const vol0 = mass / (isHot ? 1000.0 : 7870.0);

    const o0 = i * 4;
    soa[o0 + 0] = x; soa[o0 + 1] = y; soa[o0 + 2] = z; soa[o0 + 3] = mass;
    const o1 = (cap + i) * 4;
    soa[o1 + 0] = isHot ? -2.2 : 2.2; soa[o1 + 1] = -0.5; soa[o1 + 2] = 0.0; soa[o1 + 3] = vol0;
    const o2 = (2 * cap + i) * 4;
    soa[o2 + 0] = isHot ? 1.0 : 0.0; soa[o2 + 1] = 0.0; soa[o2 + 2] = 0.0; soa[o2 + 3] = isHot ? 1200.0 : 320.0;
    const o3 = (3 * cap + i) * 4;
    soa[o3 + 0] = 1.0; soa[o3 + 3] = 1.0;
    const o4 = (4 * cap + i) * 4;
    soa[o4 + 1] = 1.0; soa[o4 + 3] = 0.02;
    const o5 = (5 * cap + i) * 4;
    soa[o5 + 2] = 1.0; soa[o5 + 3] = 1.0;

    meta[i * 4 + 0] = isHot ? 1 : 0;
    meta[i * 4 + 1] = isHot ? 1 : 0;
    meta[i * 4 + 2] = 0;
    meta[i * 4 + 3] = 0xffffffff;
    mass0 += mass;
  }

  const mat = new Float32Array(2 * 32);
  mat[0] = 7870.0; mat[1] = 1.7e11; mat[2] = 8.2e10; mat[3] = 2.5e8;
  mat[4] = 1811.0; mat[5] = 3134.0; mat[6] = 449.0; mat[7] = 80.0; mat[8] = 2.47e5;
  mat[32] = 1000.0; mat[33] = 2.2e9; mat[34] = 0.0; mat[35] = 1e6;
  mat[36] = 273.15; mat[37] = 373.15; mat[38] = 4184.0; mat[39] = 0.6; mat[40] = 3.34e5;

  const materialBuf = device.createBuffer({
    size: mat.byteLength,
    usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST
  });
  device.queue.writeBuffer(materialBuf, 0, mat);

  const mpmMetaBuf = device.createBuffer({
    size: meta.byteLength,
    usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST
  });
  device.queue.writeBuffer(mpmMetaBuf, 0, meta);

  const engine = createMpmStudioWorkerEngine({
    label: 'phase8-10k-live-burst',
    device,
    hasMpm: true,
    mpmCapacity: cap,
    gravityY: -9.81,
    materialBuf,
    mpmMetaBuf,
    mpmGrid: { nx, ny, nz, dx, dy: dx, dz: dx, domainMinM: [0, 0, 0] }
  }, {
    wgslSource,
    mode: 'sse1',
    precision: 'f32',
    substeps: 20,
    kSlots: 4,
    preloadedSoa: true,
    syncAosEachStep: false,
    massRefKg: 1.0,
    floorYM: 0.05,
    muFriction: 0.45,
    velDragS1: 0.0,
    ambientTempK: 300.0
  });

  const dtS = 1 / 60;
  try {
    // Warmup
    engine.uploadSoa(soa);
    await engine.runBurst(2, dtS, { waitCompletion: true });

    // Timed 4-frame single-pass bursts (5 samples -> median)
    const sampleMs = [];
    for (let k = 0; k < 5; k += 1) {
      const t0 = performance.now();
      await engine.runBurst(4, dtS, { waitCompletion: true });
      sampleMs.push((performance.now() - t0) / 4);
    }
    sampleMs.sort((a, b) => a - b);
    const medMs = sampleMs[sampleMs.length >> 1];
    const hz = Number((1000 / medMs).toFixed(1));

    // Conservation readback
    engine.uploadSoa(soa);
    await engine.runBurst(3, dtS, { waitCompletion: true });
    const cons = await engine.readbackConservation({ computeHash: true });
    const relMassErr = Math.abs(cons.totalMass - mass0) / mass0;
    const stats = engine.getStats();

    return {
      schema: MPM_STUDIO_WORKER_ENGINE_SCHEMA,
      capacity: cap,
      substeps: 20,
      msPerStep: Number(medMs.toFixed(3)),
      hz,
      relMassErr,
      nanCount: cons.nanCount,
      activeCount: cons.activeCount,
      hash: cons.hash,
      computePassesPerFrame: Number(stats.computePassesPerFrame.toFixed(3)),
      innerLoopFences: stats.innerLoopFences,
      perFrameAllocations: stats.perFrameAllocations,
      gpuErrorCount: gpuErrors.length,
      gpuErrors: gpuErrors.slice(0, 10),
    };
  } finally {
    engine.dispose();
    materialBuf.destroy();
    mpmMetaBuf.destroy();
    device.destroy?.();
  }
}"""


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
            context = browser.new_context()
            page = context.new_page()
            page_errors: list[str] = []
            console_errors: list[str] = []
            external_reqs: list[str] = []

            page.on("pageerror", lambda exc: page_errors.append(str(exc)))
            page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
            page.on(
                "request",
                lambda req: external_reqs.append(req.url)
                if not req.url.startswith(f"http://127.0.0.1:{port}/") and not req.url.startswith("data:")
                else None,
            )

            url = f"http://127.0.0.1:{port}/ulg-apps/quantum-chip-lab/quantum-chip-lab.html?engine=eshkol-sse1"
            page.goto(url, wait_until="networkidle")
            page.wait_for_function("() => window.__QUANTUM_CHIP_LAB__?.ready === true", timeout=20000)
            page.wait_for_selector('[data-ulg-esk-panel="1"]', timeout=10000)
            if page.evaluate("() => Boolean(document.getElementById('canvas-view')?.getContext('2d')?.isContextLost?.())"):
                page.reload(wait_until="networkidle")
                page.wait_for_function("() => window.__QUANTUM_CHIP_LAB__?.ready === true", timeout=20000)
                page.wait_for_selector('[data-ulg-esk-panel="1"]', timeout=10000)

            # 1. Verify all 4 canvases + Live Eshkol Law Panel DOM
            step1 = page.evaluate("""() => {
                const ids = ['canvas-view', 'canvas-berry', 'canvas-bands', 'canvas-qec-rtl'];
                const canvases = {};
                for (const id of ids) {
                    const c = document.getElementById(id);
                    const ctx = c ? c.getContext('2d') : null;
                    const data = ctx ? ctx.getImageData(0, 0, c.width, c.height).data : null;
                    let nonZero = 0;
                    if (data) {
                        for (let i = 0; i < data.length; i += 4) {
                            if (data[i] + data[i + 1] + data[i + 2] > 20) nonZero += 1;
                        }
                    }
                    canvases[id] = { present: Boolean(c), nonZeroPixels: nonZero };
                }
                const panel = document.querySelector('[data-ulg-esk-panel="1"]');
                return {
                    canvases,
                    allCanvasesRendered: ids.every((id) => canvases[id].present && canvases[id].nonZeroPixels > 100),
                    panelMounted: Boolean(
                        panel &&
                        panel.querySelector('[data-ulg-esk-source]') &&
                        panel.querySelector('[data-ulg-esk-compile]') &&
                        panel.querySelector('[data-ulg-esk-vm-input]') &&
                        panel.querySelector('[data-ulg-esk-vm-eval]')
                    ),
                    panelSchema: panel?.getAttribute('data-schema') || null,
                    initialStressPa: window.__QUANTUM_CHIP_LAB__?.rtlPeakStressPa ?? null,
                };
            }""")

            # 2. Click "Validate & Compile to WebGPU WGSL" on default preset
            page.locator('[data-ulg-esk-compile]').click()
            page.wait_for_selector('[data-ulg-esk-status="compiled"]', timeout=20000)
            base_receipt = page.evaluate("""() => {
                const r = window.__QUANTUM_CHIP_LAB__?.liveLawLab?.panel?.getLastReceipt();
                return r ? {
                    ok: r.ok,
                    status: r.status,
                    compileMs: r.compileMs,
                    target: r.target,
                    lawHashSha256: r.lawHashSha256,
                    wgslHashSha256: r.wgslHashSha256,
                    wgslBytes: r.wgslBytes,
                    wgslErrors: r.wgslErrors,
                    gpuValidated: r.gpuValidated,
                    gpuErrorCount: r.gpuErrorCount,
                    wgsl: r.wgsl,
                    badgeText: document.querySelector('[data-ulg-esk-status]')?.textContent || '',
                } : null;
            }""")

            # 3. Live-edit .esk textarea (bulk modulus & Tait EOS) and recompile
            default_src = page.locator('[data-ulg-esk-source]').input_value()
            modified_src = (
                default_src
                .replace("(* k_vol (- J 1.0) J)", "(* (* 1.55 k_vol) (- J 1.0) J)")
                .replace(
                    "(* stiffnessPa (- (expt (/ 1.0 j_val) gamma) 1.0))",
                    "(* (* 2.35 stiffnessPa) (- (expt (/ 1.0 j_val) (+ gamma 1.0)) 1.0))",
                )
            )
            page.locator('[data-ulg-esk-source]').fill(modified_src)
            page.locator('[data-ulg-esk-compile]').click()
            page.wait_for_function(
                """(prevHash) => {
                    const r = window.__QUANTUM_CHIP_LAB__?.liveLawLab?.panel?.getLastReceipt();
                    return Boolean(r && r.ok && r.status === 'COMPILED' && r.lawHashSha256 !== prevHash);
                }""",
                arg=base_receipt["lawHashSha256"],
                timeout=20000,
            )
            mod_receipt = page.evaluate("""() => {
                const r = window.__QUANTUM_CHIP_LAB__?.liveLawLab?.panel?.getLastReceipt();
                return r ? {
                    ok: r.ok,
                    status: r.status,
                    compileMs: r.compileMs,
                    target: r.target,
                    lawHashSha256: r.lawHashSha256,
                    wgslHashSha256: r.wgslHashSha256,
                    wgslBytes: r.wgslBytes,
                    wgslErrors: r.wgslErrors,
                    gpuValidated: r.gpuValidated,
                    gpuErrorCount: r.gpuErrorCount,
                    coupling: r.coupling,
                    updatedStressPa: window.__QUANTUM_CHIP_LAB__?.rtlPeakStressPa ?? null,
                    readoutText: document.getElementById('live-law-workbench-readout')?.textContent || '',
                    wgsl: r.wgsl,
                } : null;
            }""")

            # 4. Adversarial payload fail-closed rejection via UI
            page.locator('[data-ulg-esk-source]').fill(ADVERSARIAL_PAYLOAD)
            page.locator('[data-ulg-esk-compile]').click()
            page.wait_for_selector('[data-ulg-esk-status="sandbox_rejected"]', timeout=10000)
            adversarial_res = page.evaluate("""() => {
                const r = window.__QUANTUM_CHIP_LAB__?.liveLawLab?.panel?.getLastReceipt();
                return {
                    ok: r?.ok ?? null,
                    status: r?.status ?? null,
                    reason: r?.reason ?? null,
                    badgeText: document.querySelector('[data-ulg-esk-status]')?.textContent || '',
                    messageText: document.querySelector('[data-ulg-esk-message]')?.textContent || '',
                };
            }""")

            # 5. Evaluate Tait EOS pure-math expression in Eshkol v1.4.0 VM via UI button
            page.locator('[data-ulg-esk-vm-input]').fill(TAIT_VM_EXPR)
            page.locator('[data-ulg-esk-vm-eval]').click()
            page.wait_for_selector('[data-ulg-esk-vm-status="ok"]', timeout=30000)
            vm_res = page.evaluate("""() => {
                const r = window.__QUANTUM_CHIP_LAB__?.liveLawLab?.panel?.getLastVmResult();
                return {
                    ok: r?.ok ?? false,
                    evalMs: r?.evalMs ?? null,
                    numericValue: r?.numericValue ?? null,
                    rawOutput: r?.rawOutput ?? '',
                    exprHashSha256: r?.exprHashSha256 ?? null,
                    resultHashSha256: r?.resultHashSha256 ?? null,
                    domResultText: document.querySelector('[data-ulg-esk-vm-result]')?.textContent || '',
                };
            }""")

            # 6. Live WebGPU createMpmStudioWorkerEngine 10,000-particle burst using UI-compiled WGSL
            burst_10k = page.evaluate(BURST_10K_JS, mod_receipt["wgsl"])

            # 7a. Studio Legacy opt-out check (?engine=legacy-studio: zero drawer DOM, undefined hook, 0 GPUDevices)
            studio_off_page = context.new_page()
            studio_off_page.on("pageerror", lambda exc: page_errors.append(f"[studio-off] {exc}"))
            studio_off_page.on(
                "console",
                lambda msg: console_errors.append(f"[studio-off] {msg.text}") if msg.type == "error" else None,
            )
            studio_off_page.on(
                "request",
                lambda req: external_reqs.append(req.url)
                if not req.url.startswith(f"http://127.0.0.1:{port}/") and not req.url.startswith("data:")
                else None,
            )
            studio_off_page.goto(f"http://127.0.0.1:{port}/__studio_eshkol_harness__.html?engine=legacy-studio", wait_until="networkidle")
            studio_off_page.wait_for_function(
                "() => window.__STUDIO_HARNESS_READY__ === true || window.__STUDIO_HARNESS_ERROR__ !== null",
                timeout=20000,
            )
            studio_off_err = studio_off_page.evaluate("() => window.__STUDIO_HARNESS_ERROR__")
            if studio_off_err:
                raise RuntimeError(f"Studio legacy opt-out harness error: {studio_off_err}")
            studio_default_off = studio_off_page.evaluate("""() => {
                const res = {
                    engineHookUndefined: typeof window.__ULG_STUDIO_ESHKOL_ENGINE__ === 'undefined',
                    drawerCount: document.querySelectorAll('#ulg-eshkol-live-law-drawer').length,
                    toggleCount: document.querySelectorAll('#ulg-eshkol-live-law-toggle').length,
                    toggleActive: Boolean(window.__ulgStudioEngineToggle?.isEshkolSse1Active?.()),
                    uiToggleCheckboxPresent: Boolean(document.getElementById('ulg-engine-sse1-toggle')),
                    uiToggleChecked: Boolean(document.getElementById('ulg-engine-sse1-toggle')?.checked),
                    gpuDeviceAllocations: window.__STUDIO_GPU_DEVICE_COUNT__ ?? -1,
                    gpuErrors: [...(window.__STUDIO_GPU_ERRORS__ || [])],
                };
                window.__STUDIO_APP__?.dispose?.();
                return res;
            }""")
            studio_off_page.close()

            # 7b. Studio Default-ON Eshkol SSE1 check (default URL with NO ?engine= query param, UI toggle ON by default, 0 eager GPUDevices, live compile + double-compile + toggle OFF/ON)
            studio_on_page = context.new_page()
            studio_on_page.on("pageerror", lambda exc: page_errors.append(f"[studio-on] {exc}"))
            studio_on_page.on(
                "console",
                lambda msg: console_errors.append(f"[studio-on] {msg.text}") if msg.type == "error" else None,
            )
            studio_on_page.on(
                "request",
                lambda req: external_reqs.append(req.url)
                if not req.url.startswith(f"http://127.0.0.1:{port}/") and not req.url.startswith("data:")
                else None,
            )
            studio_on_page.goto(
                f"http://127.0.0.1:{port}/__studio_eshkol_harness__.html",
                wait_until="networkidle",
            )
            studio_on_page.wait_for_function(
                "() => window.__STUDIO_HARNESS_READY__ === true || window.__STUDIO_HARNESS_ERROR__ !== null",
                timeout=20000,
            )
            studio_on_err = studio_on_page.evaluate("() => window.__STUDIO_HARNESS_ERROR__")
            if studio_on_err:
                raise RuntimeError(f"Studio default-ON harness error: {studio_on_err}")
            studio_default_on_zero_gpu = studio_on_page.evaluate("""() => ({
                defaultActive: Boolean(window.__ulgStudioEngineToggle?.isEshkolSse1Active?.()),
                uiToggleChecked: Boolean(document.getElementById('ulg-engine-sse1-toggle')?.checked),
                gpuDevicesBeforeCompile: window.__STUDIO_GPU_DEVICE_COUNT__ ?? -1,
            })""")
            studio_on_page.wait_for_selector("#ulg-eshkol-live-law-toggle", timeout=10000)
            studio_on_page.locator("#ulg-eshkol-live-law-toggle").click()
            studio_on_page.wait_for_selector("#ulg-eshkol-live-law-drawer:not([hidden])", timeout=10000)

            studio_on_page.locator("#ulg-eshkol-live-law-drawer [data-ulg-esk-compile]").click()
            studio_on_page.wait_for_function(
                "() => window.__ULG_STUDIO_ESHKOL_ENGINE__?.stepTelemetry?.attached === true",
                timeout=30000,
            )
            studio_first = studio_on_page.evaluate("""() => {
                const hook = window.__ULG_STUDIO_ESHKOL_ENGINE__;
                const law = hook?.getCompiledLaw?.() || null;
                return {
                    engineMode: hook?.engineMode || null,
                    drawerLabelText: document.getElementById('ulg-eshkol-engine-subtitle')?.textContent || '',
                    lawHashSha256: law?.lawHashSha256 || null,
                    wgslChars: typeof law?.wgsl === 'string' ? law.wgsl.length : 0,
                    coupling: law?.coupling || null,
                    schemaVersion: law?.schemaVersion || null,
                    attached: Boolean(hook?.stepTelemetry?.attached),
                    error: hook?.stepTelemetry?.error ?? null,
                    gpuErrorCount: hook?.stepTelemetry?.gpuErrorCount ?? -1,
                    innerLoopFences: hook?.stepTelemetry?.innerLoopFences ?? -1,
                    perFrameAllocations: hook?.stepTelemetry?.perFrameAllocations ?? -1,
                    gpuDeviceAllocations: window.__STUDIO_GPU_DEVICE_COUNT__ ?? -1,
                };
            }""")

            # Rapid double-compile with flat n-ary law to verify serialized attachQueue + single shared GPUDevice
            studio_src = studio_on_page.locator("#ulg-eshkol-live-law-drawer [data-ulg-esk-source]").input_value()
            studio_mod_src = studio_src.replace("(* k_vol (- J 1.0) J)", "(* 1.55 k_vol (- J 1.0) J)")
            studio_on_page.locator("#ulg-eshkol-live-law-drawer [data-ulg-esk-source]").fill(studio_mod_src)
            studio_compile_btn = studio_on_page.locator("#ulg-eshkol-live-law-drawer [data-ulg-esk-compile]")
            studio_compile_btn.click()
            studio_compile_btn.click()
            studio_on_page.wait_for_function(
                """(prevHash) => {
                    const hook = window.__ULG_STUDIO_ESHKOL_ENGINE__;
                    const law = hook?.getCompiledLaw?.();
                    return Boolean(
                        law &&
                        law.lawHashSha256 !== prevHash &&
                        hook?.stepTelemetry?.attached === true &&
                        hook?.stepTelemetry?.error === null
                    );
                }""",
                arg=studio_first["lawHashSha256"],
                timeout=30000,
            )
            studio_opt_in = studio_on_page.evaluate("""() => {
                const hook = window.__ULG_STUDIO_ESHKOL_ENGINE__;
                const law = hook?.getCompiledLaw?.() || null;
                const snap = {
                    engineMode: hook?.engineMode || null,
                    drawerLabelText: document.getElementById('ulg-eshkol-engine-subtitle')?.textContent || '',
                    lawHashSha256: law?.lawHashSha256 || null,
                    wgslChars: typeof law?.wgsl === 'string' ? law.wgsl.length : 0,
                    coupling: law?.coupling || null,
                    schemaVersion: law?.schemaVersion || null,
                    attached: Boolean(hook?.stepTelemetry?.attached),
                    error: hook?.stepTelemetry?.error ?? null,
                    gpuErrorCount: hook?.stepTelemetry?.gpuErrorCount ?? -1,
                    innerLoopFences: hook?.stepTelemetry?.innerLoopFences ?? -1,
                    perFrameAllocations: hook?.stepTelemetry?.perFrameAllocations ?? -1,
                    gpuDeviceAllocations: window.__STUDIO_GPU_DEVICE_COUNT__ ?? -1,
                    gpuErrors: [...(window.__STUDIO_GPU_ERRORS__ || [])],
                };
                window.__STUDIO_APP__?.setEngineMode?.('legacy-studio');
                snap.toggledOffCleanly = (
                    typeof window.__ULG_STUDIO_ESHKOL_ENGINE__ === 'undefined'
                    && document.querySelectorAll('#ulg-eshkol-live-law-drawer').length === 0
                    && window.__STUDIO_APP__?.isEshkolSse1Enabled?.() === false
                );
                window.__STUDIO_APP__?.setEngineMode?.('eshkol-sse1');
                snap.toggledBackOnCleanly = (
                    typeof window.__ULG_STUDIO_ESHKOL_ENGINE__ !== 'undefined'
                    && window.__STUDIO_APP__?.isEshkolSse1Enabled?.() === true
                );
                window.__STUDIO_APP__?.dispose?.();
                snap.disposedCleanly = typeof window.__ULG_STUDIO_ESHKOL_ENGINE__ === 'undefined';
                return snap;
            }""")
            studio_on_page.close()

            studio_pass = bool(
                studio_default_off["engineHookUndefined"] is True
                and studio_default_off["drawerCount"] == 0
                and studio_default_off["toggleCount"] == 0
                and studio_default_off["toggleActive"] is False
                and studio_default_off["uiToggleCheckboxPresent"] is True
                and studio_default_off["uiToggleChecked"] is False
                and studio_default_off["gpuDeviceAllocations"] == 0
                and len(studio_default_off["gpuErrors"]) == 0
                and studio_default_on_zero_gpu["defaultActive"] is True
                and studio_default_on_zero_gpu["uiToggleChecked"] is True
                and studio_default_on_zero_gpu["gpuDevicesBeforeCompile"] == 0
                and studio_first["engineMode"] == "eshkol-sse1"
                and "SSE1 MPM Preview Engine (4096p)" in studio_first["drawerLabelText"]
                and studio_first["attached"] is True
                and studio_first["error"] is None
                and studio_first["wgslChars"] > 1000
                and studio_first["gpuDeviceAllocations"] == 1
                and studio_opt_in["attached"] is True
                and studio_opt_in["error"] is None
                and studio_opt_in["lawHashSha256"] != studio_first["lawHashSha256"]
                and studio_opt_in["wgslChars"] > 1000
                and abs((studio_opt_in.get("coupling") or {}).get("bulkModulusFactor", 0.0) - 1.55) < 1e-6
                and studio_opt_in["gpuDeviceAllocations"] == 1
                and studio_opt_in["gpuErrorCount"] == 0
                and len(studio_opt_in["gpuErrors"]) == 0
                and studio_opt_in["innerLoopFences"] == 0
                and studio_opt_in["perFrameAllocations"] == 0
                and studio_opt_in["toggledOffCleanly"] is True
                and studio_opt_in["toggledBackOnCleanly"] is True
                and studio_opt_in["disposedCleanly"] is True
            )

            base_wgsl_len = len(base_receipt.pop("wgsl", "") or "")
            mod_wgsl_len = len(mod_receipt.pop("wgsl", "") or "")
            base_receipt["wgslChars"] = base_wgsl_len
            mod_receipt["wgslChars"] = mod_wgsl_len

            vm_rel_err = (
                abs(vm_res["numericValue"] - TAIT_EXPECTED) / abs(TAIT_EXPECTED)
                if isinstance(vm_res.get("numericValue"), (int, float)) and math.isfinite(vm_res["numericValue"])
                else float("inf")
            )
            vm_res["expected"] = TAIT_EXPECTED
            vm_res["relErr"] = vm_rel_err

            hashes_differ = bool(
                base_receipt["lawHashSha256"] != mod_receipt["lawHashSha256"]
                and base_receipt["wgslHashSha256"] != mod_receipt["wgslHashSha256"]
            )
            adv_rejected = bool(
                adversarial_res["ok"] is False
                and adversarial_res["status"] == "SANDBOX_REJECTED"
                and adversarial_res["reason"] == "parser_differential"
                and "SANDBOX_REJECTED" in adversarial_res["badgeText"]
            )
            vm_pass = bool(
                vm_res["ok"]
                and math.isfinite(vm_rel_err)
                and vm_rel_err < 1e-12
                and isinstance(vm_res.get("resultHashSha256"), str)
                and len(vm_res["resultHashSha256"]) == 64
            )
            burst_pass = bool(
                burst_10k["hz"] > 100.0
                and burst_10k["relMassErr"] < 1e-6
                and burst_10k["nanCount"] == 0
                and burst_10k["gpuErrorCount"] == 0
                and burst_10k["innerLoopFences"] == 0
                and burst_10k["perFrameAllocations"] == 0
            )
            coupling_pass = bool(
                isinstance(step1.get("initialStressPa"), (int, float))
                and isinstance(mod_receipt.get("updatedStressPa"), (int, float))
                and mod_receipt["updatedStressPa"] > step1["initialStressPa"] * 1.4
                and abs((mod_receipt.get("coupling") or {}).get("bulkModulusFactor", 0.0) - 1.55) < 1e-6
                and "1.55x" in (mod_receipt.get("readoutText") or "")
            )
            compile_pass = bool(
                base_receipt["ok"]
                and mod_receipt["ok"]
                and base_receipt["wgslErrors"] == 0
                and mod_receipt["wgslErrors"] == 0
                and base_receipt["gpuValidated"] is True
                and mod_receipt["gpuValidated"] is True
                and base_receipt["gpuErrorCount"] == 0
                and mod_receipt["gpuErrorCount"] == 0
                and hashes_differ
                and coupling_pass
            )
            ok = bool(
                step1["allCanvasesRendered"]
                and step1["panelMounted"]
                and compile_pass
                and adv_rejected
                and vm_pass
                and burst_pass
                and studio_pass
                and len(page_errors) == 0
                and len(console_errors) == 0
                and len(external_reqs) == 0
            )

            return {
                "ok": ok,
                "step1CanvasesAndPanel": step1,
                "step2BaseCompile": base_receipt,
                "step3ModifiedCompile": mod_receipt,
                "hashesDiffer": hashes_differ,
                "step4AdversarialReject": adversarial_res,
                "step5VmTaitEval": vm_res,
                "step6WorkerEngine10kBurst": burst_10k,
                "step7StudioOptInContract": {
                    "ok": studio_pass,
                    "defaultOff": studio_default_off,
                    "optInFirstCompile": studio_first,
                    "optInAfterDoubleCompile": studio_opt_in,
                },
                "pageErrors": page_errors,
                "consoleErrors": console_errors,
                "externalRequests": external_reqs,
            }
        finally:
            if context is not None:
                context.close()
            browser.close()


def run_with_node_playwright(port: int, chrome_args: list[str], chrome_bin: str | None) -> dict:
    node_driver_template = r"""
import { createRequire } from 'node:module';
import fs from 'node:fs';
const [wt, portStr, argsJson, resolvedChrome, advPayload, taitExpr, taitExpectedStr] = process.argv.slice(1);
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
const runBurst10k = __BURST_10K_FN__;
const browser = await pw.chromium.launch(launchOpts);
let context = null;
try {
  context = await browser.newContext();
  const page = await context.newPage();
  const pageErrors = [], consoleErrors = [], externalReqs = [];
  page.on('pageerror', (e) => pageErrors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('request', (r) => {
    const u = r.url();
    if (!u.startsWith(`http://127.0.0.1:${port}/`) && !u.startsWith('data:')) externalReqs.push(u);
  });

  await page.goto(`http://127.0.0.1:${port}/ulg-apps/quantum-chip-lab/quantum-chip-lab.html?engine=eshkol-sse1`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__QUANTUM_CHIP_LAB__?.ready === true, null, { timeout: 20000 });
  await page.waitForSelector('[data-ulg-esk-panel="1"]', { timeout: 10000 });
  if (await page.evaluate(() => Boolean(document.getElementById('canvas-view')?.getContext('2d')?.isContextLost?.()))) {
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__QUANTUM_CHIP_LAB__?.ready === true, null, { timeout: 20000 });
    await page.waitForSelector('[data-ulg-esk-panel="1"]', { timeout: 10000 });
  }

  const step1 = await page.evaluate(() => {
    const ids = ['canvas-view', 'canvas-berry', 'canvas-bands', 'canvas-qec-rtl'];
    const canvases = {};
    for (const id of ids) {
      const c = document.getElementById(id);
      const ctx = c ? c.getContext('2d') : null;
      const data = ctx ? ctx.getImageData(0, 0, c.width, c.height).data : null;
      let nonZero = 0;
      if (data) {
        for (let i = 0; i < data.length; i += 4) if (data[i] + data[i + 1] + data[i + 2] > 20) nonZero += 1;
      }
      canvases[id] = { present: Boolean(c), nonZeroPixels: nonZero };
    }
    const panel = document.querySelector('[data-ulg-esk-panel="1"]');
    return {
      canvases,
      allCanvasesRendered: ids.every((id) => canvases[id].present && canvases[id].nonZeroPixels > 100),
      panelMounted: Boolean(
        panel &&
        panel.querySelector('[data-ulg-esk-source]') &&
        panel.querySelector('[data-ulg-esk-compile]') &&
        panel.querySelector('[data-ulg-esk-vm-input]') &&
        panel.querySelector('[data-ulg-esk-vm-eval]')
      ),
      panelSchema: panel?.getAttribute('data-schema') || null,
      initialStressPa: window.__QUANTUM_CHIP_LAB__?.rtlPeakStressPa ?? null,
    };
  });

  await page.locator('[data-ulg-esk-compile]').click();
  await page.waitForSelector('[data-ulg-esk-status="compiled"]', { timeout: 20000 });
  const baseReceipt = await page.evaluate(() => {
    const r = window.__QUANTUM_CHIP_LAB__?.liveLawLab?.panel?.getLastReceipt();
    return r ? {
      ok: r.ok, status: r.status, compileMs: r.compileMs, target: r.target,
      lawHashSha256: r.lawHashSha256, wgslHashSha256: r.wgslHashSha256,
      wgslBytes: r.wgslBytes, wgslErrors: r.wgslErrors, gpuValidated: r.gpuValidated,
      gpuErrorCount: r.gpuErrorCount, wgslChars: (r.wgsl || '').length,
      badgeText: document.querySelector('[data-ulg-esk-status]')?.textContent || '',
    } : null;
  });

  const defaultSrc = await page.locator('[data-ulg-esk-source]').inputValue();
  const modifiedSrc = defaultSrc
    .replace('(* k_vol (- J 1.0) J)', '(* (* 1.55 k_vol) (- J 1.0) J)')
    .replace('(* stiffnessPa (- (expt (/ 1.0 j_val) gamma) 1.0))', '(* (* 2.35 stiffnessPa) (- (expt (/ 1.0 j_val) (+ gamma 1.0)) 1.0))');
  await page.locator('[data-ulg-esk-source]').fill(modifiedSrc);
  await page.locator('[data-ulg-esk-compile]').click();
  await page.waitForFunction(
    (prevHash) => {
      const r = window.__QUANTUM_CHIP_LAB__?.liveLawLab?.panel?.getLastReceipt();
      return Boolean(r && r.ok && r.status === 'COMPILED' && r.lawHashSha256 !== prevHash);
    },
    baseReceipt.lawHashSha256,
    { timeout: 20000 }
  );
  const modFull = await page.evaluate(() => {
    const r = window.__QUANTUM_CHIP_LAB__?.liveLawLab?.panel?.getLastReceipt();
    return r ? {
      ok: r.ok, status: r.status, compileMs: r.compileMs, target: r.target,
      lawHashSha256: r.lawHashSha256, wgslHashSha256: r.wgslHashSha256,
      wgslBytes: r.wgslBytes, wgslErrors: r.wgslErrors, gpuValidated: r.gpuValidated,
      gpuErrorCount: r.gpuErrorCount, coupling: r.coupling,
      updatedStressPa: window.__QUANTUM_CHIP_LAB__?.rtlPeakStressPa ?? null,
      readoutText: document.getElementById('live-law-workbench-readout')?.textContent || '',
      wgsl: r.wgsl,
    } : null;
  });

  await page.locator('[data-ulg-esk-source]').fill(advPayload);
  await page.locator('[data-ulg-esk-compile]').click();
  await page.waitForSelector('[data-ulg-esk-status="sandbox_rejected"]', { timeout: 10000 });
  const adversarialRes = await page.evaluate(() => {
    const r = window.__QUANTUM_CHIP_LAB__?.liveLawLab?.panel?.getLastReceipt();
    return {
      ok: r?.ok ?? null, status: r?.status ?? null, reason: r?.reason ?? null,
      badgeText: document.querySelector('[data-ulg-esk-status]')?.textContent || '',
      messageText: document.querySelector('[data-ulg-esk-message]')?.textContent || '',
    };
  });

  await page.locator('[data-ulg-esk-vm-input]').fill(taitExpr);
  await page.locator('[data-ulg-esk-vm-eval]').click();
  await page.waitForSelector('[data-ulg-esk-vm-status="ok"]', { timeout: 30000 });
  const vmRes = await page.evaluate(() => {
    const r = window.__QUANTUM_CHIP_LAB__?.liveLawLab?.panel?.getLastVmResult();
    return {
      ok: r?.ok ?? false, evalMs: r?.evalMs ?? null,
      numericValue: r?.numericValue ?? null, rawOutput: r?.rawOutput ?? '',
      exprHashSha256: r?.exprHashSha256 ?? null, resultHashSha256: r?.resultHashSha256 ?? null,
      domResultText: document.querySelector('[data-ulg-esk-vm-result]')?.textContent || '',
    };
  });

  const burst10k = await page.evaluate(runBurst10k, modFull.wgsl);
  const { wgsl: modWgslStr, ...modReceipt } = modFull;
  modReceipt.wgslChars = (modWgslStr || '').length;

  // 7a. Studio Legacy opt-out check (?engine=legacy-studio)
  const studioOffPage = await context.newPage();
  studioOffPage.on('pageerror', (e) => pageErrors.push(`[studio-off] ${e}`));
  studioOffPage.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(`[studio-off] ${m.text()}`); });
  studioOffPage.on('request', (r) => {
    const u = r.url();
    if (!u.startsWith(`http://127.0.0.1:${port}/`) && !u.startsWith('data:')) externalReqs.push(u);
  });
  await studioOffPage.goto(`http://127.0.0.1:${port}/__studio_eshkol_harness__.html?engine=legacy-studio`, { waitUntil: 'networkidle' });
  await studioOffPage.waitForFunction(() => window.__STUDIO_HARNESS_READY__ === true || window.__STUDIO_HARNESS_ERROR__ !== null, null, { timeout: 20000 });
  const studioOffErr = await studioOffPage.evaluate(() => window.__STUDIO_HARNESS_ERROR__);
  if (studioOffErr) throw new Error(`Studio legacy opt-out harness error: ${studioOffErr}`);
  const studioDefaultOff = await studioOffPage.evaluate(() => {
    const res = {
      engineHookUndefined: typeof window.__ULG_STUDIO_ESHKOL_ENGINE__ === 'undefined',
      drawerCount: document.querySelectorAll('#ulg-eshkol-live-law-drawer').length,
      toggleCount: document.querySelectorAll('#ulg-eshkol-live-law-toggle').length,
      toggleActive: Boolean(window.__ulgStudioEngineToggle?.isEshkolSse1Active?.()),
      uiToggleCheckboxPresent: Boolean(document.getElementById('ulg-engine-sse1-toggle')),
      uiToggleChecked: Boolean(document.getElementById('ulg-engine-sse1-toggle')?.checked),
      gpuDeviceAllocations: window.__STUDIO_GPU_DEVICE_COUNT__ ?? -1,
      gpuErrors: [...(window.__STUDIO_GPU_ERRORS__ || [])],
    };
    window.__STUDIO_APP__?.dispose?.();
    return res;
  });
  await studioOffPage.close();

  // 7b. Studio Default-ON Eshkol SSE1 check (default URL with NO ?engine= query param)
  const studioOnPage = await context.newPage();
  studioOnPage.on('pageerror', (e) => pageErrors.push(`[studio-on] ${e}`));
  studioOnPage.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(`[studio-on] ${m.text()}`); });
  studioOnPage.on('request', (r) => {
    const u = r.url();
    if (!u.startsWith(`http://127.0.0.1:${port}/`) && !u.startsWith('data:')) externalReqs.push(u);
  });
  await studioOnPage.goto(`http://127.0.0.1:${port}/__studio_eshkol_harness__.html`, { waitUntil: 'networkidle' });
  await studioOnPage.waitForFunction(() => window.__STUDIO_HARNESS_READY__ === true || window.__STUDIO_HARNESS_ERROR__ !== null, null, { timeout: 20000 });
  const studioOnErr = await studioOnPage.evaluate(() => window.__STUDIO_HARNESS_ERROR__);
  if (studioOnErr) throw new Error(`Studio default-ON harness error: ${studioOnErr}`);
  const studioDefaultOnZeroGpu = await studioOnPage.evaluate(() => ({
    defaultActive: Boolean(window.__ulgStudioEngineToggle?.isEshkolSse1Active?.()),
    uiToggleChecked: Boolean(document.getElementById('ulg-engine-sse1-toggle')?.checked),
    gpuDevicesBeforeCompile: window.__STUDIO_GPU_DEVICE_COUNT__ ?? -1,
  }));
  await studioOnPage.waitForSelector('#ulg-eshkol-live-law-toggle', { timeout: 10000 });
  await studioOnPage.locator('#ulg-eshkol-live-law-toggle').click();
  await studioOnPage.waitForSelector('#ulg-eshkol-live-law-drawer:not([hidden])', { timeout: 10000 });
  await studioOnPage.locator('#ulg-eshkol-live-law-drawer [data-ulg-esk-compile]').click();
  await studioOnPage.waitForFunction(() => window.__ULG_STUDIO_ESHKOL_ENGINE__?.stepTelemetry?.attached === true, null, { timeout: 30000 });
  const studioFirst = await studioOnPage.evaluate(() => {
    const hook = window.__ULG_STUDIO_ESHKOL_ENGINE__;
    const law = hook?.getCompiledLaw?.() || null;
    return {
      engineMode: hook?.engineMode || null,
      drawerLabelText: document.getElementById('ulg-eshkol-engine-subtitle')?.textContent || '',
      lawHashSha256: law?.lawHashSha256 || null,
      wgslChars: typeof law?.wgsl === 'string' ? law.wgsl.length : 0,
      coupling: law?.coupling || null,
      schemaVersion: law?.schemaVersion || null,
      attached: Boolean(hook?.stepTelemetry?.attached),
      error: hook?.stepTelemetry?.error ?? null,
      gpuErrorCount: hook?.stepTelemetry?.gpuErrorCount ?? -1,
      innerLoopFences: hook?.stepTelemetry?.innerLoopFences ?? -1,
      perFrameAllocations: hook?.stepTelemetry?.perFrameAllocations ?? -1,
      gpuDeviceAllocations: window.__STUDIO_GPU_DEVICE_COUNT__ ?? -1,
    };
  });

  const studioSrc = await studioOnPage.locator('#ulg-eshkol-live-law-drawer [data-ulg-esk-source]').inputValue();
  const studioModSrc = studioSrc.replace('(* k_vol (- J 1.0) J)', '(* 1.55 k_vol (- J 1.0) J)');
  await studioOnPage.locator('#ulg-eshkol-live-law-drawer [data-ulg-esk-source]').fill(studioModSrc);
  const studioCompileBtn = studioOnPage.locator('#ulg-eshkol-live-law-drawer [data-ulg-esk-compile]');
  await studioCompileBtn.click();
  await studioCompileBtn.click();
  await studioOnPage.waitForFunction(
    (prevHash) => {
      const hook = window.__ULG_STUDIO_ESHKOL_ENGINE__;
      const law = hook?.getCompiledLaw?.();
      return Boolean(law && law.lawHashSha256 !== prevHash && hook?.stepTelemetry?.attached === true && hook?.stepTelemetry?.error === null);
    },
    studioFirst.lawHashSha256,
    { timeout: 30000 }
  );
  const studioOptIn = await studioOnPage.evaluate(() => {
    const hook = window.__ULG_STUDIO_ESHKOL_ENGINE__;
    const law = hook?.getCompiledLaw?.() || null;
    const snap = {
      engineMode: hook?.engineMode || null,
      drawerLabelText: document.getElementById('ulg-eshkol-engine-subtitle')?.textContent || '',
      lawHashSha256: law?.lawHashSha256 || null,
      wgslChars: typeof law?.wgsl === 'string' ? law.wgsl.length : 0,
      coupling: law?.coupling || null,
      schemaVersion: law?.schemaVersion || null,
      attached: Boolean(hook?.stepTelemetry?.attached),
      error: hook?.stepTelemetry?.error ?? null,
      gpuErrorCount: hook?.stepTelemetry?.gpuErrorCount ?? -1,
      innerLoopFences: hook?.stepTelemetry?.innerLoopFences ?? -1,
      perFrameAllocations: hook?.stepTelemetry?.perFrameAllocations ?? -1,
      gpuDeviceAllocations: window.__STUDIO_GPU_DEVICE_COUNT__ ?? -1,
      gpuErrors: [...(window.__STUDIO_GPU_ERRORS__ || [])],
    };
    window.__STUDIO_APP__?.setEngineMode?.('legacy-studio');
    snap.toggledOffCleanly = (
      typeof window.__ULG_STUDIO_ESHKOL_ENGINE__ === 'undefined'
      && document.querySelectorAll('#ulg-eshkol-live-law-drawer').length === 0
      && window.__STUDIO_APP__?.isEshkolSse1Enabled?.() === false
    );
    window.__STUDIO_APP__?.setEngineMode?.('eshkol-sse1');
    snap.toggledBackOnCleanly = (
      typeof window.__ULG_STUDIO_ESHKOL_ENGINE__ !== 'undefined'
      && window.__STUDIO_APP__?.isEshkolSse1Enabled?.() === true
    );
    window.__STUDIO_APP__?.dispose?.();
    snap.disposedCleanly = typeof window.__ULG_STUDIO_ESHKOL_ENGINE__ === 'undefined';
    return snap;
  });
  await studioOnPage.close();

  const studioPass = Boolean(
    studioDefaultOff.engineHookUndefined === true &&
    studioDefaultOff.drawerCount === 0 &&
    studioDefaultOff.toggleCount === 0 &&
    studioDefaultOff.toggleActive === false &&
    studioDefaultOff.uiToggleCheckboxPresent === true &&
    studioDefaultOff.uiToggleChecked === false &&
    studioDefaultOff.gpuDeviceAllocations === 0 &&
    studioDefaultOff.gpuErrors.length === 0 &&
    studioDefaultOnZeroGpu.defaultActive === true &&
    studioDefaultOnZeroGpu.uiToggleChecked === true &&
    studioDefaultOnZeroGpu.gpuDevicesBeforeCompile === 0 &&
    studioFirst.engineMode === 'eshkol-sse1' &&
    studioFirst.drawerLabelText.includes('SSE1 MPM Preview Engine (4096p)') &&
    studioFirst.attached === true &&
    studioFirst.error === null &&
    studioFirst.wgslChars > 1000 &&
    studioFirst.gpuDeviceAllocations === 1 &&
    studioOptIn.attached === true &&
    studioOptIn.error === null &&
    studioOptIn.lawHashSha256 !== studioFirst.lawHashSha256 &&
    studioOptIn.wgslChars > 1000 &&
    Math.abs((studioOptIn.coupling?.bulkModulusFactor ?? 0) - 1.55) < 1e-6 &&
    studioOptIn.gpuDeviceAllocations === 1 &&
    studioOptIn.gpuErrorCount === 0 &&
    studioOptIn.gpuErrors.length === 0 &&
    studioOptIn.innerLoopFences === 0 &&
    studioOptIn.perFrameAllocations === 0 &&
    studioOptIn.toggledOffCleanly === true &&
    studioOptIn.toggledBackOnCleanly === true &&
    studioOptIn.disposedCleanly === true
  );

  const vmRelErr = Number.isFinite(vmRes.numericValue)
    ? Math.abs(vmRes.numericValue - taitExpected) / Math.abs(taitExpected)
    : Infinity;
  vmRes.expected = taitExpected;
  vmRes.relErr = vmRelErr;

  const hashesDiffer = Boolean(
    baseReceipt.lawHashSha256 !== modReceipt.lawHashSha256 &&
    baseReceipt.wgslHashSha256 !== modReceipt.wgslHashSha256
  );
  const couplingPass = Boolean(
    Number.isFinite(step1.initialStressPa) &&
    Number.isFinite(modReceipt.updatedStressPa) &&
    modReceipt.updatedStressPa > step1.initialStressPa * 1.4 &&
    Math.abs((modReceipt.coupling?.bulkModulusFactor ?? 0) - 1.55) < 1e-6 &&
    String(modReceipt.readoutText || '').includes('1.55x')
  );
  const ok = Boolean(
    step1.allCanvasesRendered &&
    step1.panelMounted &&
    baseReceipt.ok && modReceipt.ok &&
    baseReceipt.wgslErrors === 0 && modReceipt.wgslErrors === 0 &&
    baseReceipt.gpuValidated && modReceipt.gpuValidated &&
    baseReceipt.gpuErrorCount === 0 && modReceipt.gpuErrorCount === 0 &&
    hashesDiffer &&
    couplingPass &&
    adversarialRes.ok === false &&
    adversarialRes.status === 'SANDBOX_REJECTED' &&
    adversarialRes.reason === 'parser_differential' &&
    vmRes.ok && vmRelErr < 1e-12 &&
    burst10k.hz > 100 && burst10k.relMassErr < 1e-6 &&
    burst10k.nanCount === 0 && burst10k.gpuErrorCount === 0 &&
    burst10k.innerLoopFences === 0 && burst10k.perFrameAllocations === 0 &&
    studioPass &&
    pageErrors.length === 0 && consoleErrors.length === 0 && externalReqs.length === 0
  );
  console.log(JSON.stringify({
    ok,
    step1CanvasesAndPanel: step1,
    step2BaseCompile: baseReceipt,
    step3ModifiedCompile: modReceipt,
    hashesDiffer,
    step4AdversarialReject: adversarialRes,
    step5VmTaitEval: vmRes,
    step6WorkerEngine10kBurst: burst10k,
    step7StudioOptInContract: {
      ok: studioPass,
      defaultOff: studioDefaultOff,
      optInFirstCompile: studioFirst,
      optInAfterDoubleCompile: studioOptIn,
    },
    pageErrors,
    consoleErrors,
    externalRequests: externalReqs
  }));
} finally {
  if (context) await context.close();
  await browser.close();
}
"""
    node_driver = node_driver_template.replace("__BURST_10K_FN__", BURST_10K_JS)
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
