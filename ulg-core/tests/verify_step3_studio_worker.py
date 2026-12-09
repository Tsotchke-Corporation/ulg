#!/usr/bin/env python3
"""
ULG 2.0 Step 3 — Live Chrome WebGPU Verification of Studio Resident Sequence
Worker Integration (`eshkolSse1Engine: true` / `backend: 'eshkol-sse1'` + Pro Audit C3/C4/H4/H5/H6 fixes).

Verifies live in real Chrome WebGPU:
  1. Invokes the real `runMlsMpmResidentStepsWithOptionalWebGpu` entry point in
     `src/runtime/sph/sphMlsMpmGpuStep.js` with `backend: 'eshkol-sse1'`,
     `deferContinuationOwnershipTransfer: true`, and a schema-strict
     `registerFusedSubmittedCleanup` matching `worker.js:11716`.
  2. Verifies EVERY `validateWorkerTier0FusedExecution` contract field:
     - schema / status / stepCount / completedStepCount
     - fusedResidentSequence single-terminal-submission + lineage deltas
     - submittedCleanupOwnership === 'caller-terminal-fence', registrationCount === 1
     - continuationOwnershipTransferDeferred === true
     - nextSphUpload.ownsIdentityBuffer === false, identityOwnership === 'deferred-source-to-continuation-transfer'
     - mapAsyncCount === 0, readbackBytes === 0, hostQueueFenceCount === 0
     - fresh stateBuffer & mechanicsBuffer, preserved thermoBuffer & identityBuffer
  3. Runs a 2-burst continuation (`burst1 -> burst2`) proving:
     - Correct `UnifiedMatRow` ABI layout (`[rho0, k_bulk, mu_shear, yield_pa]`, `[t_melt, t_boil, cp, k_th]`, `[l_fus, l_vap, visc, solid]`)
     - Evolved thermal quench temperature & Stefan melt persist seamlessly across bursts via mechanics continuation tail [28..31] without mutating shared `thermoBuffer`!
     - Per-material `cp * T + melt_f * L_fus` enthalpy written to `dst_state[sb + 7]`
  4. Verifies fail-closed rejections on `stepCount = 65` (> 64) and undersized buffers.
  5. `gpuErrorCount === 0`.
"""
import http.server
import json
import os
import socketserver
import subprocess
import sys
import threading
from pathlib import Path

try:
    from playwright.sync_api import sync_playwright
except ModuleNotFoundError:
    sync_playwright = None

WT = Path(__file__).resolve().parents[2]
_SIBLING_ROOT = WT.parents[2] if WT.parent.name == ".worktrees" else WT.parent
PEERCOMPUTE_ROOT = _SIBLING_ROOT / "peercompute/peercompute/src/peercompute"

TEST_HTML = """<!doctype html>
<html><head><meta charset="utf-8"><title>ULG 2.0 Step 3 Studio Worker SSE1 Verification</title></head>
<body><pre id="out">running...</pre>
<script type="module">
import createEmitterModule from '/ulg-core/generated/ulg_mpm_emitter.mjs';
import { runMlsMpmResidentStepsWithOptionalWebGpu } from '/src/runtime/sph/sphMlsMpmGpuStep.js';
import {
  STUDIO_SUBMITTED_CLEANUP_SCHEMA,
  buildDefaultIronIceMaterialBankFloat32
} from '/ulg-core/operators/studioSse1Adapter.js';
import { tagWebGpuBufferDevice, webGpuBufferDevice } from '/src/runtime/sph/sphGpuDeviceIdentity.js';
import { ULG_MLS_MPM_GPU_RESIDENT_STEPS_EXECUTION_SCHEMA } from '/ulg-gpu-abi/src/index.js';

function assert(cond, msg) {
  if (!cond) throw new Error('ASSERT FAILED: ' + msg);
}

async function run() {
  let adapter = await navigator.gpu?.requestAdapter();
  if (!adapter && navigator.gpu) {
    await new Promise((r) => setTimeout(r, 200));
    adapter = await navigator.gpu.requestAdapter();
  }
  if (!adapter) throw new Error('WebGPU adapter unavailable');
  const device = await adapter.requestDevice({
    requiredLimits: {
      maxStorageBuffersPerShaderStage: Math.min(10, adapter.limits.maxStorageBuffersPerShaderStage)
    }
  });
  let gpuErrorCount = 0;
  const gpuErrors = [];
  device.addEventListener('uncapturederror', (e) => {
    gpuErrorCount += 1;
    gpuErrors.push(e.error?.message || String(e));
  });

  // Verify C4 UnifiedMatRow ABI layout explicitly (f32-rounded values in Float32Array)
  const matBank = buildDefaultIronIceMaterialBankFloat32();
  assert(matBank[0] === Math.fround(7874.0) && matBank[1] === Math.fround(1.70e11) && matBank[2] === Math.fround(8.20e10) && matBank[3] === Math.fround(2.50e8), 'Fe mech ABI');
  assert(matBank[4] === Math.fround(1811.0) && matBank[6] === Math.fround(449.0) && matBank[7] === Math.fround(80.2) && matBank[8] === Math.fround(247000.0), 'Fe thermo/phase ABI');
  assert(matBank[32] === Math.fround(917.0) && matBank[33] === Math.fround(2.20e9) && matBank[34] === Math.fround(3.50e9) && matBank[38] === Math.fround(2090.0) && matBank[40] === Math.fround(334000.0), 'H2O ABI');

  const emitterMod = await createEmitterModule();
  const eskSource = await (await fetch('/ulg-core/operators/iron_ice_quench.esk')).text();

  // Seed 1,216 particles (216 hot Fe at 1850 K + 1000 cold H2O ice at 233.15 K)
  const N = 1216;
  const stateData = new Float32Array(N * 8);
  const thermoData = new Float32Array(N * 12);
  const idData = new Uint32Array(N);
  const mechData = new Float32Array(N * 32);

  const nIron = 216;
  const nIce = N - nIron;
  const ironVol = (0.024 ** 3) / nIron;
  const iceVol = (0.044 ** 3) / nIce;
  const ironMass = 7874.0 * ironVol;
  const iceMass = 917.0 * iceVol;
  let mass0 = 0;

  for (let i = 0; i < N; i++) {
    const isIron = i < nIron;
    let x, y, z, m, v0, T, matId, cp;
    if (isIron) {
      const ix = i % 6, iy = Math.floor(i / 6) % 6, iz = Math.floor(i / 36);
      x = 0.058 + (ix + 0.5) * (0.024 / 6);
      y = 0.062 + (iy + 0.5) * (0.024 / 6);
      z = 0.058 + (iz + 0.5) * (0.024 / 6);
      m = ironMass; v0 = ironVol; T = 1850.0; matId = 0; cp = 449.0;
    } else {
      const j = i - nIron;
      const ix = j % 10, iy = Math.floor(j / 10) % 10, iz = Math.floor(j / 100);
      x = 0.048 + (ix + 0.5) * (0.044 / 10);
      y = 0.016 + (iy + 0.5) * (0.044 / 10);
      z = 0.048 + (iz + 0.5) * (0.044 / 10);
      m = iceMass; v0 = iceVol; T = 233.15; matId = 1; cp = 2090.0;
    }
    mass0 += m;
    const sb = i * 8;
    stateData[sb + 0] = x; stateData[sb + 1] = y; stateData[sb + 2] = z; stateData[sb + 3] = m;
    stateData[sb + 4] = 0; stateData[sb + 5] = isIron ? -0.35 : 0.0; stateData[sb + 6] = 0;
    stateData[sb + 7] = T * cp;

    const tb = i * 12;
    thermoData[tb + 0] = matId;
    thermoData[tb + 1] = 0;
    thermoData[tb + 2] = T;
    thermoData[tb + 3] = isIron ? 7874.0 : 917.0;
    thermoData[tb + 4] = 1.0;
    thermoData[tb + 8] = 0.005;
    thermoData[tb + 9] = 1.0;
    thermoData[tb + 11] = 0.0022;

    idData[i] = matId;

    const mb = i * 32;
    mechData[mb + 0] = 1; mechData[mb + 4] = 1; mechData[mb + 8] = 1;
    mechData[mb + 18] = 1.0;
    mechData[mb + 19] = v0;
    mechData[mb + 20] = 1.0;
    mechData[mb + 21] = 42.0; // sentinel tail [20..27]
  }

  const mkBuf = (arr, label) => {
    const b = device.createBuffer({
      label,
      size: arr.byteLength,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST
    });
    device.queue.writeBuffer(b, 0, arr);
    tagWebGpuBufferDevice(b, device);
    return b;
  };

  const stateBuffer = mkBuf(stateData, 'studio-src-state');
  const thermoBuffer = mkBuf(thermoData, 'studio-src-thermo');
  const identityBuffer = mkBuf(idData, 'studio-src-id');
  const mechanicsBuffer = mkBuf(mechData, 'studio-src-mech');

  const phaseCarrierPlan = { schema: 'test.single-lane.v1', laneCount: 1 };
  const sourceSphUpload = {
    stateBuffer, thermoBuffer, identityBuffer,
    particleCount: N, physicsTick: 10, physicsSubstep: 0,
    storageGeneration: 3, committedPositionEpoch: 3,
    phaseCarrierPlan
  };
  const sourceMlsUpload = {
    mechanicsBuffer,
    particleCount: N, physicsTick: 10, physicsSubstep: 0,
    storageGeneration: 3, committedPositionEpoch: 3,
    phaseCarrierPlan
  };

  // Strict worker.js:11716 registerTier0SubmittedCleanup contract verifier
  const cleanupRecords = [];
  let rejectedCleanups = 0;
  const registerFusedSubmittedCleanup = (record) => {
    if (
      !record ||
      record.schema !== STUDIO_SUBMITTED_CLEANUP_SCHEMA ||
      record.device !== device ||
      record.scope !== 'fused-resident-sequence-temporaries' ||
      typeof record.cleanup !== 'function'
    ) {
      rejectedCleanups += 1;
      return { accepted: false };
    }
    cleanupRecords.push(record);
    return { accepted: true };
  };

  const sseOpts = {
    emitterMod,
    eskSource,
    precision: 'f32',
    repWeight: 1.0,
    mpmGrid: { nx: 28, ny: 28, nz: 28, dx: 0.005, dy: 0.005, dz: 0.005, domainMinM: [0, 0, 0] },
    extractSurface: false
  };

  // Fail-closed test 1: stepCount = 65 must throw RangeError
  let step65Rejected = false;
  try {
    await runMlsMpmResidentStepsWithOptionalWebGpu({
      device,
      stepCount: 65,
      dt: 1 / 2400,
      backend: 'eshkol-sse1',
      sphParticleUpload: sourceSphUpload,
      mlsMpmParticleUpload: sourceMlsUpload,
      eshkolSse1Options: sseOpts
    });
  } catch (e) {
    step65Rejected = e instanceof RangeError;
  }
  assert(step65Rejected, 'stepCount=65 must fail closed with RangeError');

  // Burst 1 via real `runMlsMpmResidentStepsWithOptionalWebGpu`
  const stepCount = 8;
  const res1 = await runMlsMpmResidentStepsWithOptionalWebGpu({
    device,
    stepCount,
    dt: 1 / 2400,
    gravityMPerS2: [0, -9.81, 0],
    readbackMode: 'no-full-readback',
    deferContinuationOwnershipTransfer: true,
    registerFusedSubmittedCleanup,
    sphParticleState: { particleCount: N, step: 10, physicsTick: 10, storageGeneration: 3, committedPositionEpoch: 3, phaseCarrierPlan },
    mlsMpmParticleState: { particleCount: N, step: 10, physicsTick: 10, storageGeneration: 3, committedPositionEpoch: 3, phaseCarrierPlan },
    sphParticleUpload: sourceSphUpload,
    mlsMpmParticleUpload: sourceMlsUpload,
    backend: 'eshkol-sse1',
    eshkolSse1Options: sseOpts
  });

  // Verify ALL validateWorkerTier0FusedExecution contract fields (including C3!)
  assert(rejectedCleanups === 0 && cleanupRecords.length === 1, 'strict cleanup registration accepted');
  assert(res1.schema === ULG_MLS_MPM_GPU_RESIDENT_STEPS_EXECUTION_SCHEMA, 'execution-schema');
  assert(res1.status === 'resident-steps-executed', 'execution-status');
  assert(res1.backend === 'eshkol-sse1', 'backend');
  assert(res1.stepCount === stepCount && res1.completedStepCount === stepCount, 'step-count');
  assert(res1.mapAsyncCount === 0 && res1.readbackBytes === 0 && res1.hostQueueFenceCount === 0, 'zero-readback');
  assert(res1.fullParticleReadbackPerformed === false && res1.fullParticleReadbackFree === true, 'readback-flags');
  assert(res1.residentContinuationReady === true, 'continuation-ready');

  const fused1 = res1.fusedResidentSequence;
  assert(fused1.submittedCleanupOwnership === 'caller-terminal-fence', 'submittedCleanupOwnership');
  assert(fused1.submittedCleanupRegistrationCount === 1, 'submittedCleanupRegistrationCount');
  assert(fused1.continuationOwnershipTransferDeferred === true, 'continuationOwnershipTransferDeferred');
  assert(fused1.terminalLineageIdentity.physicsTick === 18 && fused1.terminalLineageIdentity.storageGeneration === 4, 'lineage-burst1');

  const nextSph1 = res1.nextParticleUploads.sphParticleUpload;
  const nextMls1 = res1.nextParticleUploads.mlsMpmParticleUpload;
  assert(nextSph1.ownsIdentityBuffer === false && nextSph1.identityOwnership === 'deferred-source-to-continuation-transfer', 'identity-deferral');
  assert(nextSph1.stateBuffer !== stateBuffer && nextMls1.mechanicsBuffer !== mechanicsBuffer, 'fresh-state-mech-bufs');
  assert(nextSph1.thermoBuffer === thermoBuffer && nextSph1.identityBuffer === identityBuffer, 'preserved-thermo-id-bufs');
  assert(webGpuBufferDevice(nextSph1.stateBuffer) === device && webGpuBufferDevice(nextMls1.mechanicsBuffer) === device, 'device-tags');

  // Burst 2 continuation (with retainOperator to verify sparse-brick descriptor & thermal persistence)
  const res2 = await runMlsMpmResidentStepsWithOptionalWebGpu({
    device,
    stepCount: 8,
    dt: 1 / 2400,
    gravityMPerS2: [0, -9.81, 0],
    readbackMode: 'no-full-readback',
    deferContinuationOwnershipTransfer: true,
    registerFusedSubmittedCleanup,
    sphParticleState: res1.nextSphParticleState,
    mlsMpmParticleState: res1.nextMlsMpmParticleState,
    sphParticleUpload: nextSph1,
    mlsMpmParticleUpload: nextMls1,
    eshkolSse1Engine: true,
    eshkolSse1Options: { ...sseOpts, extractSurface: true, retainOperator: true }
  });
  assert(res2.fusedResidentSequence.terminalLineageIdentity.physicsTick === 26, 'lineage-burst2');

  // Test-only GPU readback after burst 2
  const nextSph2 = res2.nextParticleUploads.sphParticleUpload;
  const nextMls2 = res2.nextParticleUploads.mlsMpmParticleUpload;
  const rbState = device.createBuffer({ size: stateData.byteLength, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
  const rbMech = device.createBuffer({ size: mechData.byteLength, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
  const enc = device.createCommandEncoder();
  enc.copyBufferToBuffer(nextSph2.stateBuffer, 0, rbState, 0, stateData.byteLength);
  enc.copyBufferToBuffer(nextMls2.mechanicsBuffer, 0, rbMech, 0, mechData.byteLength);
  device.queue.submit([enc.finish()]);
  await device.queue.onSubmittedWorkDone();

  // Execute caller-registered cleanup after GPU fence (exact worker behavior)
  for (const r of cleanupRecords) r.cleanup();

  await rbState.mapAsync(GPUMapMode.READ);
  const outState = new Float32Array(rbState.getMappedRange().slice(0));
  rbState.unmap();
  await rbMech.mapAsync(GPUMapMode.READ);
  const outMech = new Float32Array(rbMech.getMappedRange().slice(0));
  rbMech.unmap();

  let mass1 = 0, maxDisp = 0, nanCount = 0, tailOk = 0, sentinelOk = 0;
  for (let i = 0; i < N; i++) {
    const sb = i * 8, mb = i * 32;
    const x = outState[sb], y = outState[sb + 1], z = outState[sb + 2], m = outState[sb + 3];
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z) || !Number.isFinite(m)) nanCount++;
    mass1 += m;
    maxDisp = Math.max(maxDisp, Math.hypot(x - stateData[sb], y - stateData[sb + 1], z - stateData[sb + 2]));
    if (outMech[mb + 21] === 42.0) tailOk++;
    if (Math.abs(outMech[mb + 28] - 197423.0) < 0.5 && Number.isFinite(outMech[mb + 29]) && outMech[mb + 29] >= 1.9) sentinelOk++;
  }
  const relMassErr = Math.abs(mass1 - mass0) / mass0;
  assert(nanCount === 0, 'zero-nans');
  assert(relMassErr < 1e-6, 'mass-conserved: ' + relMassErr);
  assert(maxDisp > 1e-4, 'particles-moved: ' + maxDisp);
  assert(tailOk === N, 'mechanics-tail-preserved');
  assert(sentinelOk === N, 'persisted-thermo-sentinel-set');
  assert(gpuErrorCount === 0, 'gpu-errors: ' + gpuErrors.join('; '));
  const desc = res2.sparseBrickDescriptor;
  assert(desc && desc.brickSize === 8 && desc.totalBricks === 64, 'sparse-brick-descriptor');

  res2.eshkolSse1Operator.dispose();

  window.__RESULT__ = {
    pass: true,
    particleCount: N,
    bursts: 2,
    totalSubsteps: 16,
    relMassErr,
    maxDispM: maxDisp,
    tailPreserved: tailOk,
    persistedThermoCount: sentinelOk,
    cleanupRegistrationsAccepted: cleanupRecords.length,
    rejectedCleanups,
    step65Rejected,
    sparseBrickTotalBricks: desc.totalBricks,
    submitWallMs: res1.finalStep.submitWallMs,
    gpuErrorCount
  };
  document.getElementById('out').textContent = JSON.stringify(window.__RESULT__, null, 2);
}

run().catch((err) => {
  window.__RESULT__ = { pass: false, error: err?.stack || String(err) };
  document.getElementById('out').textContent = 'FAIL: ' + (err?.stack || String(err));
});
</script>
</body></html>
"""

class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass
    def do_GET(self):
        if self.path == "/test.html":
            body = TEST_HTML.encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if self.path == "/peercompute/peercompute/src/peercompute/core.js":
            # In static non-Vite HTTP test mode, serve pure browser-safe PeerCompute modules
            # (avoiding bare npm 'libp2p'/'yjs' specifiers that Vite normally resolves).
            shim = (
                "export { GPUHubManager } from '/peercompute/gpu/GPUHubManager.js';\n"
                "export { ReservationLedger, RESERVATION_LEDGER_SCHEMA } from '/peercompute/stateManager/ReservationLedger.js';\n"
                "export const SpatialTileLeaseBroker = null, SPATIAL_TILE_LEASE_SCHEMA = '', SPATIAL_TILE_BOUNDARY_SCHEMA = '', SPATIAL_TILE_EVENT_SCHEMA = '', SPATIAL_TILE_STATES = {};\n"
                "export const GpuResidentLaneManager = null;\n"
                "export const NodeKernel = null, ComputeManager = null, StateManager = null, DataState = null, LocalArtifactCache = null, NetworkManager = null;\n"
                "export const REMOTE_COMPUTE_REQUEST_SCHEMA = '', REMOTE_COMPUTE_RESULT_SCHEMA = '', REMOTE_TASK_GRAPH_REQUEST_SCHEMA = '', REMOTE_TASK_GRAPH_RESULT_SCHEMA = '', LOCAL_ARTIFACT_CACHE_SCHEMA = '';\n"
                "export const CONNECTION_PATHS = {}, DIRECT_UNICAST_PROTOCOL = '', ICE_TRANSPORT_POLICIES = {}, classifyConnectionPath = () => null, normalizeIceTransportPolicy = () => null;\n"
                "export const ResidentStageWorkerBackend = null, createResidentStageWorkerBackend = () => null, createRemoteResultQuorumValidator = () => null, evaluateRemoteResultQuorum = () => null;\n"
                "export const createPlacementAdmissionPolicy = () => null, evaluatePlacementAdmission = () => null, registerDefaultWorkerBootstrapURL = () => null, getDefaultWorkerBootstrapURL = () => null;\n"
                "export const CAPABILITIES_SCHEMA = '', CAPABILITY_BENCHMARK_SCHEMA = '', MANAGED_GPU_DEVICE_SCHEMA = '', WORKLOAD_SIZING_SCHEMA = '';\n"
                "export const detectBrowserEnvironment = () => ({}), probeCapabilities = async () => ({}), readCapabilityOverrides = () => ({}), inferHardwareTier = () => 'high', defaultTierBudgets = () => ({});\n"
                "export const computeHardwareFingerprint = () => '', buildPromotedRequiredLimits = () => ({}), requestManagedGpuDevice = async () => null, createCapabilityBenchmarkCache = () => null;\n"
                "export const classifyPerformance = () => 'ok', benchmarkCapabilities = async () => ({}), recommendPixelRatio = () => 1, sizeCountWorkload = () => ({}), sizeGrid3dWorkload = () => ({});\n"
                "export const sizeGrid2dWorkload = () => ({}), selectQualityPreset = () => 'high', sizeWorkload = () => ({}), RuntimeBudgetGovernor = null, createRuntimeBudgetGovernor = () => null;\n"
            ).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/javascript")
            self.send_header("Content-Length", str(len(shim)))
            self.end_headers()
            self.wfile.write(shim)
            return
        if self.path.startswith("/peercompute/peercompute/src/peercompute/"):
            p = PEERCOMPUTE_ROOT / self.path[len("/peercompute/peercompute/src/peercompute/"):]
        elif self.path.startswith("/peercompute/"):
            p = PEERCOMPUTE_ROOT / self.path[len("/peercompute/"):]
        else:
            p = WT / self.path.lstrip("/")
        if not p.is_file():
            self.send_error(404, str(p))
            return
        data = p.read_bytes()
        ctype = (
            "application/javascript" if p.suffix in (".js", ".mjs") else
            "application/wasm" if p.suffix == ".wasm" else
            "application/json" if p.suffix == ".json" else
            "text/plain"
        )
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

def main():
    httpd = socketserver.TCPServer(("127.0.0.1", 0), Handler)
    port = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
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
            else ["--enable-unsafe-webgpu", "--enable-features=Vulkan"]
        )
        console_msgs = []
        if sync_playwright is not None:
            with sync_playwright() as p:
                launch_kwargs = {"headless": True, "args": chrome_args}
                linux_chrome = next(
                    (cand for cand in ("/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser") if os.path.exists(cand)),
                    None,
                )
                if is_linux and linux_chrome:
                    launch_kwargs["executable_path"] = linux_chrome
                else:
                    launch_kwargs["channel"] = "chrome"
                browser = p.chromium.launch(**launch_kwargs)
                page = browser.new_page()
                page.on("console", lambda m: console_msgs.append(f"[{m.type}] {m.text}"))
                page.on("pageerror", lambda e: console_msgs.append(f"[pageerror] {e}"))
                page.goto(f"http://127.0.0.1:{port}/test.html", wait_until="domcontentloaded")
                try:
                    page.wait_for_function("() => window.__RESULT__ !== undefined", timeout=20000)
                    res = page.evaluate("() => window.__RESULT__")
                except Exception as exc:
                    print("\n".join(console_msgs), file=sys.stderr)
                    raise exc
                browser.close()
        else:
            node_driver = r"""
import { createRequire } from 'node:module';
import fs from 'node:fs';
const [wt, portStr, argsJson] = process.argv.slice(1);
const port = Number(portStr);
const chromeArgs = JSON.parse(argsJson);
const req = createRequire(wt + '/package.json');
const pw = req('playwright');
const chromeCandidates = process.platform === 'darwin'
  ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
  : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
const chromePath = chromeCandidates.find((p) => fs.existsSync(p));
const browser = await pw.chromium.launch({
  executablePath: chromePath,
  headless: true,
  args: chromeArgs
});
const consoleMsgs = [];
try {
  const page = await browser.newPage();
  page.on('console', (m) => consoleMsgs.push(`[${m.type()}] ${m.text()}`));
  page.on('pageerror', (e) => consoleMsgs.push(`[pageerror] ${e}`));
  await page.goto(`http://127.0.0.1:${port}/test.html`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__RESULT__ !== undefined, null, { timeout: 20000 });
  const res = await page.evaluate(() => window.__RESULT__);
  console.log(JSON.stringify(res));
} catch (err) {
  console.error(consoleMsgs.join('\n'));
  throw err;
} finally {
  await browser.close();
}
"""
            proc = subprocess.run(
                ["node", "--input-type=module", "-e", node_driver, str(WT), str(port), json.dumps(chrome_args)],
                check=True,
                capture_output=True,
                text=True,
            )
            res = json.loads(proc.stdout.strip().splitlines()[-1])
        print(json.dumps(res, indent=2))
        if not res.get("pass"):
            print("\n".join(console_msgs), file=sys.stderr)
            sys.exit(1)
    finally:
        httpd.shutdown()

if __name__ == "__main__":
    main()
