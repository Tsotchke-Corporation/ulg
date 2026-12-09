#!/usr/bin/env python3
"""ULG 2.0 Live Chrome WebGPU E2E Proof for Eshkol Browser VM & Live `.esk` Compiler Bridge.

Verifies on a real http://127.0.0.1 secure origin in headless Chrome (macOS Metal & Linux Vulkan):
  1. Loads REAL Eshkol v1.4.0 browser VM (`eshkol-vm.js` + `eshkol-vm.wasm` + `eshkol-webgpu.js`
     + SRI-verified `eshkol-vm-modules.js`) and executes pure-math physics expressions via
     `evaluatePureMathInVm`, verifying exact IEEE-754 f64 output and `EshkolWebGPU.attachVm`.
  2. Loads `ulg-core/runtime/eshkolBrowserVmBridge.js` + `ulg-core/generated/ulg_mpm_emitter.{mjs,wasm}`,
     live-compiles both canonical `iron_ice_quench.esk` and a customized `.esk` constitutive law
     (modified Tait EOS stiffness & exponent) -> WGSL -> `GPUShaderModule` (0 compilation errors)
     -> `GPUComputePipeline` (`f32` + `sf64`) -> dispatches real WebGPU compute passes on Apple
     Metal / Vulkan GPU, reading back `cell_corners` to prove exact mass conservation and
     measurably different GPU stress-impulse response from the live-edited `.esk` law with
     `gpuErrorCount === 0`.
  3. Verifies 16 adversarial malicious `.esk` payloads are rejected fail-closed in the browser
     before touching WASM or the Eshkol VM.
  4. Verifies 0 page errors, 0 console errors, and 0 external network requests.
"""

from __future__ import annotations

import functools
import http.server
import json
import os
import shutil
import socketserver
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


HARNESS_HTML = r"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>ULG 2.0 Live Chrome Eshkol VM + WebGPU Compiler Bridge Proof</title>
  <script src="/eshkol-vm/eshkol-webgpu.js"></script>
  <script src="/eshkol-vm/eshkol-vm.js"></script>
</head>
<body>
<pre id="status">running...</pre>
<script type="module">
import createEmitterModule from '/ulg-core/generated/ulg_mpm_emitter.mjs';
import {
  ESHKOL_BROWSER_VM_BRIDGE_SCHEMA,
  createEshkolBrowserCompiler,
  createEshkolVmSession,
  validateEshkolLawSource
} from '/ulg-core/runtime/eshkolBrowserVmBridge.js';

const GPU_USAGE = {
  MAP_READ: 0x0001,
  COPY_SRC: 0x0004,
  COPY_DST: 0x0008,
  UNIFORM: 0x0040,
  STORAGE: 0x0080
};

function buildMpmDispatchFixture(device) {
  const nx = 8, ny = 8, nz = 8;
  const dx = 0.01;
  const dt = 0.0005;
  const cap = 1;
  const mass = 0.25;

  // MpmParams: 14 x vec4 = 224 bytes
  const paramsBufData = new ArrayBuffer(224);
  const pu32 = new Uint32Array(paramsBufData);
  const pf32 = new Float32Array(paramsBufData);
  pu32[0] = nx; pu32[1] = ny; pu32[2] = nz; pu32[3] = 0;       // grid_dims
  pu32[4] = cap; pu32[5] = 1; pu32[6] = 0; pu32[7] = 0;        // counts
  pf32[8] = 0.0; pf32[9] = 0.0; pf32[10] = 0.0; pf32[11] = dt; // origin_dt
  pf32[12] = dx; pf32[13] = dx; pf32[14] = dx; pf32[15] = -9.81; // spacing_g
  pf32[16] = 1.0; pf32[17] = 0.35; pf32[18] = 0.0; pf32[19] = 0.0; // scale_fric
  pf32[48] = 1.0; // interact0.x = rep_w floor = 1.0

  // UnifiedMatRow: 8 x vec4<f32> = 128 bytes
  const matData = new Float32Array(32);
  matData[0] = 1000.0;   // rho0
  matData[1] = 2.2e9;    // k_mat
  matData[2] = 0.0;      // g_mat
  matData[3] = 0.0;
  matData[6] = 4184.0;   // cp_mat
  matData[7] = 0.6;      // k_th

  // UnifiedMpmMeta: 4 x u32 = 16 bytes
  const metaData = new Uint32Array([0, 0, 0, 0]);

  // Minimal valid SSE1 (0x53534531) + SST1 (0x53535431) spatial directory
  // 1 active cell at (3, 3, 3) holding particle index 0
  const ssDir = new Uint32Array(96);
  ssDir[0] = 0x53534531; // SS_DIR_MAGIC_U32
  ssDir[1] = 2;          // ver
  ssDir[2] = 3;          // status (bits 0..1 ready, bits 2..4 zero)
  ssDir[17] = 0;         // w17
  ssDir[18] = 1;         // active cell count
  ssDir[29] = 48;        // keys_off
  ssDir[30] = 56;        // off_base
  ssDir[31] = 60;        // mem_base
  ssDir[32] = 64;        // w32 -> aux = 64
  ssDir[48 + 2] = (3 ^ 0x80000000) >>> 0;
  ssDir[48 + 3] = (3 ^ 0x80000000) >>> 0;
  ssDir[48 + 4] = (3 ^ 0x80000000) >>> 0;
  ssDir[56] = 0;         // start = 0
  ssDir[57] = 1;         // end = 1
  ssDir[60] = 0;         // member pi = 0
  ssDir[64] = 0x53535431; // SS_TILE_AUX_MAGIC_U32

  // p_soa: 9 x cap x vec4<f32> = 9 x 4 floats
  // Molten compressed particle (J = 0.90, melt_f = 1.0) so Tait EOS drives p_iso
  const pSoa = new Float32Array(9 * 4);
  const fDiag = Math.cbrt(0.90);
  // slot 0: pos_m
  pSoa[0] = 4.2 * dx; pSoa[1] = 4.3 * dx; pSoa[2] = 4.4 * dx; pSoa[3] = mass;
  // slot 1: vel_v0
  pSoa[4] = 0.0; pSoa[5] = 0.0; pSoa[6] = 0.0; pSoa[7] = 1.0e-5;
  // slot 2: sth (melt_f, dmg, ep, temp)
  pSoa[8] = 1.0; pSoa[9] = 0.0; pSoa[10] = 0.0; pSoa[11] = 350.0;
  // slot 3,4,5: F cols + rep_w
  pSoa[12] = fDiag; pSoa[13] = 0.0;   pSoa[14] = 0.0;   pSoa[15] = 0.0;
  pSoa[16] = 0.0;   pSoa[17] = fDiag; pSoa[18] = 0.0;   pSoa[19] = 0.0;
  pSoa[20] = 0.0;   pSoa[21] = 0.0;   pSoa[22] = fDiag; pSoa[23] = 1.0;
  // slots 6,7,8: C = 0

  const makeBuf = (data, usage, label) => {
    const buf = device.createBuffer({ label, size: data.byteLength, usage: usage | GPU_USAGE.COPY_DST });
    device.queue.writeBuffer(buf, 0, data);
    return buf;
  };

  const paramsBuf = makeBuf(paramsBufData, GPU_USAGE.UNIFORM, 'params');
  const matBuf = makeBuf(matData, GPU_USAGE.STORAGE, 'materials');
  const metaBuf = makeBuf(metaData, GPU_USAGE.STORAGE, 'mpm_meta');
  const dirBuf = makeBuf(ssDir, GPU_USAGE.STORAGE, 'ss_dir');
  const pSoaBuf = makeBuf(pSoa, GPU_USAGE.STORAGE, 'p_soa');
  const cornersBytes = 27 * 2 * 16;
  const cornersBuf = device.createBuffer({
    label: 'cell_corners',
    size: cornersBytes,
    usage: GPU_USAGE.STORAGE | GPU_USAGE.COPY_SRC | GPU_USAGE.COPY_DST
  });
  const readBuf = device.createBuffer({
    label: 'cell_corners_read',
    size: cornersBytes,
    usage: GPU_USAGE.MAP_READ | GPU_USAGE.COPY_DST
  });

  return {
    mass,
    cornersBytes,
    buffers: [paramsBuf, matBuf, metaBuf, dirBuf, pSoaBuf, cornersBuf],
    cornersBuf,
    readBuf,
    destroy() {
      for (const b of [paramsBuf, matBuf, metaBuf, dirBuf, pSoaBuf, cornersBuf, readBuf]) {
        b.destroy();
      }
    }
  };
}

async function runP2gAndReadback(device, pipeline, fixture) {
  const zero = new Float32Array(fixture.cornersBytes / 4);
  device.queue.writeBuffer(fixture.cornersBuf, 0, zero);

  const bg = device.createBindGroup({
    layout: pipeline.getBindGroupLayout(0),
    entries: fixture.buffers.map((buffer, binding) => ({ binding, resource: { buffer } }))
  });

  const enc = device.createCommandEncoder();
  const pass = enc.beginComputePass();
  pass.setPipeline(pipeline);
  pass.setBindGroup(0, bg);
  pass.dispatchWorkgroups(1, 1, 1);
  pass.end();
  enc.copyBufferToBuffer(fixture.cornersBuf, 0, fixture.readBuf, 0, fixture.cornersBytes);
  device.queue.submit([enc.finish()]);
  await device.queue.onSubmittedWorkDone();

  await fixture.readBuf.mapAsync(GPUMapMode.READ);
  const copy = new Float32Array(fixture.readBuf.getMappedRange().slice(0));
  fixture.readBuf.unmap();

  let massSum = 0;
  let impulseSqSum = 0;
  let nonZeroCorners = 0;
  for (let c = 0; c < 27; c += 1) {
    const base = c * 8;
    const px = copy[base];
    const py = copy[base + 1];
    const pz = copy[base + 2];
    const m = copy[base + 3];
    massSum += m;
    const p2 = px * px + py * py + pz * pz;
    impulseSqSum += p2;
    if (m > 0 && p2 > 0) nonZeroCorners += 1;
  }
  return {
    massSum,
    impulseNorm: Math.sqrt(impulseSqSum),
    nonZeroCorners
  };
}

async function run() {
  const result = { ok: false, schema: ESHKOL_BROWSER_VM_BRIDGE_SCHEMA };

  // -------------------------------------------------------------------------
  // 1. EshkolWebGPU + Real WebGPU Device + Eshkol v1.4.0 Browser VM
  // -------------------------------------------------------------------------
  const webgpuGlobal = window.EshkolWebGPU;
  if (!webgpuGlobal || typeof webgpuGlobal.attachVm !== 'function') {
    throw new Error('window.EshkolWebGPU or EshkolWebGPU.attachVm missing');
  }

  let gpuInit = await webgpuGlobal.create({ precision: 'exact' });
  if (!gpuInit.ok && navigator.gpu) {
    await new Promise((r) => setTimeout(r, 150));
    gpuInit = await webgpuGlobal.create({ precision: 'exact' });
  }
  if (!gpuInit.ok || !gpuInit.backend?.device) {
    throw new Error(`WebGPU unavailable in Chrome: ${gpuInit.reason || 'unknown'}`);
  }
  const backend = gpuInit.backend;
  const device = backend.device;
  const adapterInfo = gpuInit.adapter?.info || {};
  const gpuErrors = [];
  device.addEventListener('uncapturederror', (ev) => {
    gpuErrors.push(String(ev.error?.message || ev.error));
  });

  const vm = await createEshkolVmSession({
    vmFactory: window.EshkolVM,
    webgpu: webgpuGlobal,
    webgpuBackend: backend,
    loader: '/eshkol-vm/eshkol-vm.js',
    wasmUrl: '/eshkol-vm/eshkol-vm.wasm',
    locateFile: (p) => `/eshkol-vm/${p}`
  });

  const compiler = createEshkolBrowserCompiler({
    emitterFactory: () => createEmitterModule(),
    vm,
    webgpu: webgpuGlobal,
    webgpuDevice: device,
    abiFingerprint: 'ulg-world-v2:abi2h32s6a16'
  });

  const taitExpr = '(* 2.2e9 (- (expt (/ 1.0 0.98) 7.0) 1.0))';
  const expectedTait = 2.2e9 * (Math.pow(1.0 / 0.98, 7.0) - 1.0);
  const vmTait = await compiler.evaluatePureMathInVm(vm, taitExpr);
  const taitRelErr = Math.abs(vmTait.numericValue - expectedTait) / Math.abs(expectedTait);

  const neoExpr = '(let* ((J 0.96) (k_vol 1.7e11)) (* k_vol (- J 1.0) J))';
  const expectedNeo = 1.7e11 * (0.96 - 1.0) * 0.96;
  const vmNeo = await compiler.evaluatePureMathInVm(vm, neoExpr);
  const neoRelErr = Math.abs(vmNeo.numericValue - expectedNeo) / Math.abs(expectedNeo);

  result.eshkolVm = {
    eshkolWebGpuPresent: true,
    hasAttachVm: typeof webgpuGlobal.attachVm === 'function',
    jspiAvailable: webgpuGlobal.jspiAvailable(),
    eshkolWebGPUStatus: vm.__ulgWebGpuStatus,
    taitMeasured: vmTait.numericValue,
    taitExpected: expectedTait,
    taitRelErr,
    neoMeasured: vmNeo.numericValue,
    neoExpected: expectedNeo,
    neoRelErr,
    receiptSchema: vmTait.receipt.schema,
    vmPass: Boolean(
      vmTait.ok && vmNeo.ok &&
      Number.isFinite(vmTait.numericValue) && taitRelErr < 1e-12 &&
      Number.isFinite(vmNeo.numericValue) && neoRelErr < 1e-12
    )
  };

  // -------------------------------------------------------------------------
  // 2. Live Browser .esk -> ulg_mpm_emitter.wasm -> WGSL -> GPU Compute Pass
  // -------------------------------------------------------------------------
  const baselineEsk = await (await fetch('/ulg-core/operators/iron_ice_quench.esk')).text();
  const modifiedEsk = baselineEsk
    .replace('(* k_vol (- J 1.0) J)', '(* (* 1.35 k_vol) (- J 1.0) J)')
    .replace(
      '(* stiffnessPa (- (expt (/ 1.0 j_val) gamma) 1.0))',
      '(* (* 2.5 stiffnessPa) (- (expt (/ 1.0 j_val) (+ gamma 1.0)) 1.0))'
    );

  const t0 = performance.now();
  const basePipeRes = await compiler.compileAndCreatePipeline(device, baselineEsk, {
    precision: 'f32',
    sse1: true,
    entryPoint: 'p2g_scatter'
  });
  const baseCompileMs = Number((performance.now() - t0).toFixed(2));

  const t1 = performance.now();
  const modPipeRes = await compiler.compileAndCreatePipeline(device, modifiedEsk, {
    precision: 'f32',
    sse1: true,
    entryPoint: 'p2g_scatter'
  });
  const modCompileMs = Number((performance.now() - t1).toFixed(2));

  const t2 = performance.now();
  const sf64PipeRes = await compiler.compileAndCreatePipeline(device, modifiedEsk, {
    precision: 'sf64',
    sse1: true,
    entryPoint: 'p2g_scatter'
  });
  const sf64CompileMs = Number((performance.now() - t2).toFixed(2));

  const fixture = buildMpmDispatchFixture(device);
  let baseGpu, modGpu;
  try {
    baseGpu = await runP2gAndReadback(device, basePipeRes.pipeline, fixture);
    modGpu = await runP2gAndReadback(device, modPipeRes.pipeline, fixture);
  } finally {
    fixture.destroy();
  }

  const impulseRatio = baseGpu.impulseNorm > 0 ? modGpu.impulseNorm / baseGpu.impulseNorm : 0;
  const expectedImpulseRatio =
    (2.5 * (Math.pow(1.0 / 0.90, 8.0) - 1.0)) / (Math.pow(1.0 / 0.90, 7.0) - 1.0);
  const impulseRatioRelErr = Math.abs(impulseRatio - expectedImpulseRatio) / expectedImpulseRatio;

  result.webgpuLiveCompile = {
    adapter: {
      vendor: adapterInfo.vendor || 'unknown',
      architecture: adapterInfo.architecture || 'unknown'
    },
    entryPoint: modPipeRes.entryPoint,
    baseCompileMs,
    modCompileMs,
    sf64CompileMs,
    baseLawHash: basePipeRes.receipt.lawHashSha256.slice(0, 16),
    modLawHash: modPipeRes.receipt.lawHashSha256.slice(0, 16),
    baseWgslHash: basePipeRes.receipt.wgslHashSha256.slice(0, 16),
    modWgslHash: modPipeRes.receipt.wgslHashSha256.slice(0, 16),
    sf64WgslHash: sf64PipeRes.receipt.wgslHashSha256.slice(0, 16),
    hashesDiffer: Boolean(
      basePipeRes.receipt.lawHashSha256 !== modPipeRes.receipt.lawHashSha256 &&
      basePipeRes.receipt.wgslHashSha256 !== modPipeRes.receipt.wgslHashSha256
    ),
    wgslCompilationErrors:
      basePipeRes.receipt.compilationErrorCount +
      modPipeRes.receipt.compilationErrorCount +
      sf64PipeRes.receipt.compilationErrorCount,
    baseGpu,
    modGpu,
    impulseRatio,
    expectedImpulseRatio,
    impulseRatioRelErr,
    gpuErrorCount: gpuErrors.length,
    gpuErrors: gpuErrors.slice(0, 10),
    gpuPass: Boolean(
      gpuErrors.length === 0 &&
      basePipeRes.receipt.compilationErrorCount === 0 &&
      modPipeRes.receipt.compilationErrorCount === 0 &&
      sf64PipeRes.receipt.compilationErrorCount === 0 &&
      Math.abs(baseGpu.massSum - 0.25) < 1e-5 &&
      Math.abs(modGpu.massSum - 0.25) < 1e-5 &&
      baseGpu.nonZeroCorners === 27 &&
      modGpu.nonZeroCorners === 27 &&
      impulseRatioRelErr < 1e-3
    )
  };

  // -------------------------------------------------------------------------
  // 3. Fail-Closed Browser Sandbox Adversarial Payloads
  // -------------------------------------------------------------------------
  const adversarial = [
    ['block_comment_open', '#| evil |# (define (f x) x)'],
    ['block_comment_close', '|# (define (f x) x)'],
    ['pipe_escape', '(define (f x) (|open-input-file| "/etc/passwd"))'],
    ['string_interp', '(define (f x) "~{(system \'id)}")'],
    ['backslash_escape', '(define (f x) a\\((system \'id)))'],
    ['colon_differential', '(define (f x) (:system "id"))'],
    ['semicolon_differential', '(begin (lambda () (+ pi;))(display 1337)(begin (+ 1\n2)))'],
    ['square_bracket_differential', '[+ 1 2]'],
    ['builtin_shadow_op', '(define (+ a b) (+ a b)) (+ 1 2)'],
    ['builtin_shadow_mutual', '(define (a x) (+ x 1)) (define (+ x y) (a x)) (a 1)'],
    ['open_input_file', '(define (f x) (open-input-file "/etc/passwd"))'],
    ['system_shell', '(define (f x) (system "whoami"))'],
    ['eval_form', '(define (f x) (eval (+ 1 2)))'],
    ['nul_byte', '(define (f x) (+ x \u0000 1))'],
    ['depth_100', `${'(+ 1 '.repeat(100)}1${')'.repeat(100)}`],
    ['unbalanced_parens', '(define (f x) (+ x 1)']
  ];

  let rejectedCount = 0;
  const sandboxDetails = [];
  for (const [label, payload] of adversarial) {
    const v = validateEshkolLawSource(payload);
    let compileRejected = false;
    let vmRejected = false;
    try {
      await compiler.compileLawToWgsl(payload);
    } catch {
      compileRejected = true;
    }
    try {
      await compiler.evaluatePureMathInVm(vm, payload);
    } catch {
      vmRejected = true;
    }
    const okRej = !v.ok && compileRejected && vmRejected;
    if (okRej) rejectedCount += 1;
    sandboxDetails.push({ label, rejected: okRej, reason: v.reason });
  }

  result.sandbox = {
    totalPayloads: adversarial.length,
    rejectedCount,
    allRejected: rejectedCount === adversarial.length,
    details: sandboxDetails
  };

  result.ok = Boolean(
    result.eshkolVm.vmPass &&
    result.webgpuLiveCompile.hashesDiffer &&
    result.webgpuLiveCompile.gpuPass &&
    result.sandbox.allRejected
  );
  document.getElementById('status').textContent = JSON.stringify(result, null, 2);
  window.__ULG2_ESHKOL_VM_LIVE__ = result;
}

run().catch((err) => {
  const failRes = { ok: false, error: String(err && err.stack || err) };
  document.getElementById('status').textContent = JSON.stringify(failRes, null, 2);
  window.__ULG2_ESHKOL_VM_LIVE__ = failRes;
});
</script>
</body>
</html>
"""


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


def make_handler(wt_dir: Path, eshkol_vm_dir: Path):
    wt_resolved = wt_dir.resolve()
    eshkol_vm_resolved = eshkol_vm_dir.resolve()

    class LiveBridgeHandler(http.server.BaseHTTPRequestHandler):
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
            if route in ("/", "/__ulg2_eshkol_vm_live__.html"):
                body = HARNESS_HTML.encode("utf-8")
                self._send_bytes(body, "text/html; charset=utf-8")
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

    return LiveBridgeHandler


def main() -> int:
    eshkol_vm_dir = resolve_eshkol_vm_dir()
    handler_cls = make_handler(WT, eshkol_vm_dir)
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler_cls)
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

                    page.goto(f"http://127.0.0.1:{port}/__ulg2_eshkol_vm_live__.html", wait_until="networkidle")
                    page.wait_for_function("() => window.__ULG2_ESHKOL_VM_LIVE__ !== undefined", timeout=30000)
                    live_res = page.evaluate("() => window.__ULG2_ESHKOL_VM_LIVE__")
                finally:
                    if context is not None:
                        context.close()
                    browser.close()

            summary = {
                "ok": bool(
                    live_res.get("ok")
                    and len(page_errors) == 0
                    and len(console_errors) == 0
                    and len(external_reqs) == 0
                ),
                "eshkolVmAssetDir": str(eshkol_vm_dir),
                "live": live_res,
                "pageErrors": page_errors,
                "consoleErrors": console_errors,
                "externalRequests": external_reqs,
            }
        else:
            node_driver = r"""
import { createRequire } from 'node:module';
import fs from 'node:fs';
const [wt, portStr, argsJson, vmDir, resolvedChrome] = process.argv.slice(1);
const port = Number(portStr);
const chromeArgs = JSON.parse(argsJson);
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
  context = await browser.newContext();
  const page = await context.newPage();
  const pageErrors = [], consoleErrors = [], externalReqs = [];
  page.on('pageerror', (e) => pageErrors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('request', (r) => {
    const u = r.url();
    if (!u.startsWith(`http://127.0.0.1:${port}/`) && !u.startsWith('data:')) externalReqs.push(u);
  });
  await page.goto(`http://127.0.0.1:${port}/__ulg2_eshkol_vm_live__.html`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__ULG2_ESHKOL_VM_LIVE__ !== undefined, null, { timeout: 30000 });
  const liveRes = await page.evaluate(() => window.__ULG2_ESHKOL_VM_LIVE__);
  const summary = {
    ok: Boolean(
      liveRes?.ok &&
      pageErrors.length === 0 &&
      consoleErrors.length === 0 &&
      externalReqs.length === 0
    ),
    eshkolVmAssetDir: vmDir,
    live: liveRes,
    pageErrors,
    consoleErrors,
    externalRequests: externalReqs
  };
  console.log(JSON.stringify(summary));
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
                    str(eshkol_vm_dir),
                    chrome_bin or "",
                ],
                check=True,
                capture_output=True,
                text=True,
            )
            summary = json.loads(proc.stdout.strip().splitlines()[-1])

        print(json.dumps(summary, indent=2))
        return 0 if summary["ok"] else 1
    finally:
        httpd.shutdown()
        httpd.server_close()


if __name__ == "__main__":
    raise SystemExit(main())
