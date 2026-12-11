#!/usr/bin/env python3
"""
bench_10k_sodium_water_reacting.py — Live Chrome WebGPU 10k-262k Head-to-Head
Benchmark, 4-Checkpoint Scientific Verification & Bitwise Determinism Harness
for ULG 2.0 Phase 10 Multi-Material Reacting Sodium-Water Solver.

Verifies live on headless Chrome WebGPU (macOS Metal & Linux Vulkan):
  1. In-browser `.esk` -> `ulg_sodium_water_emitter.wasm` -> WGSL compile timing
     for both `f32` and 53-bit IEEE-754 `sf64`.
  2. All 4 scientific checkpoints at N = 10,000 reacting particles (`f32`):
     - CP1 (t = 0.040 s): exact 0.0 pre-contact reaction (zero action at a distance)
     - CP2 (t = 0.400 s): post-contact ignition (+100 K, NaOH & H2 formed)
     - CP3 (t = 0.700 s): buoyant H2/steam plume rise (> +0.15 m above 1.00 m surface)
     - CP4: exact total & elemental Na/H/O conservation (|dM|/M0 < 1e-6,
       |dNa|/|dH|/|dO| < 1e-5), 0 NaNs, 100% bitwise SHA-256 determinism across 2 runs.
  3. Active reacting-regime throughput sweep (20 substeps/step, dt = 0.001 s ->
     50 Hz = 1.00x wall-clock realtime) across:
     - 10,000, 16,384, 65,536, and 262,144 reacting particles (`f32`)
     - 10,000 reacting particles (`sf64` 53-bit exact)
  4. Hard pass gate: 10,000 reacting `f32` >= 50.0 Hz (>= 1.00x RT), every GPU
     buffer < 64 MiB, 0 GPU errors, 0 NaNs, 0 inner-loop fences, 0 per-frame allocs.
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

ROOT = Path(__file__).resolve().parents[2]

BENCH_HTML = """<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <link rel="icon" href="data:," />
  <title>ULG 2.0 Phase 10B Reacting Sodium-Water WebGPU Benchmark</title>
</head>
<body>
<script type="module">
import createSwEmitterModule from '/ulg-core/generated/ulg_sodium_water_emitter.mjs';
import {
  createSodiumWaterGpuEngine,
  compileEskWithWasm,
} from '/ulg-core/runtime/sodiumWaterGpuEngine.js';

function median(arr) {
  const s = [...arr].sort((a, b) => a - b);
  return s[s.length >> 1];
}

async function runCheckpoints10k(device, wgslF32) {
  const cap = 10000;
  const engine = await createSodiumWaterGpuEngine(device, {
    cap,
    precision: 'f32',
    wgslSource: wgslF32,
    substeps: 20,
  });

  // CP1: Pre-contact (t = 0.040 s = 40 substeps)
  await engine.stepBurst(1, 40, { waitCompletion: true, includeTelemetry: true });
  const cp1 = await engine.readbackConservationAndHash({ computeSha256: false });

  // CP2: Post-contact ignition (t = 0.400 s = +360 substeps)
  await engine.stepBurst(18, 20, { waitCompletion: true, includeTelemetry: true });
  const cp2 = await engine.readbackConservationAndHash({ computeSha256: false });

  // CP3 & CP4a: Buoyant plume rise & conservation (t = 0.700 s = +300 substeps)
  await engine.stepBurst(15, 20, { waitCompletion: true, includeTelemetry: true });
  const cp3Run1 = await engine.readbackConservationAndHash({ computeSha256: true });

  // CP4b: Independent second full 700-substep run -> 100% bitwise identical SHA-256
  engine.reset();
  await engine.stepBurst(35, 20, { waitCompletion: true, includeTelemetry: true });
  const cp3Run2 = await engine.readbackConservationAndHash({ computeSha256: true });

  const stats = engine.getStats();
  engine.dispose();

  return {
    cap,
    maxBufferMiB: stats.maxBufferMiB,
    cp1PreContact: {
      simTimeS: +cp1.simTimeS.toFixed(3),
      xiTot: cp1.host.xiTot,
      gpuXiTot: cp1.gpu.xiTot,
      mNaoh: cp1.host.mNaoh,
      mH2: cp1.host.mH2,
      tMaxK: +cp1.host.tMax.toFixed(3),
      gpuTMaxK: +cp1.gpu.tMax.toFixed(3),
      nanCount: cp1.host.nanCount,
      gpuNanCount: cp1.gpu.nanCount,
      pass: Boolean(
        cp1.host.xiTot === 0.0 &&
        cp1.gpu.xiTot === 0.0 &&
        cp1.host.mNaoh === 0.0 &&
        cp1.host.mH2 === 0.0 &&
        cp1.host.tMax <= 300.01 &&
        cp1.host.nanCount === 0 &&
        cp1.gpu.nanCount === 0
      ),
    },
    cp2Ignition: {
      simTimeS: +cp2.simTimeS.toFixed(3),
      xiTot: +cp2.host.xiTot.toFixed(4),
      mNaohKg: +cp2.host.mNaoh.toFixed(4),
      mH2Kg: +cp2.host.mH2.toFixed(6),
      gpuMH2Kg: +cp2.gpu.mH2.toFixed(6),
      tMaxK: +cp2.host.tMax.toFixed(2),
      deltaTK: +(cp2.host.tMax - 300.0).toFixed(2),
      gpuTMaxK: +cp2.gpu.tMax.toFixed(2),
      nanCount: cp2.host.nanCount,
      gpuNanCount: cp2.gpu.nanCount,
      pass: Boolean(
        cp2.host.tMax - 300.0 > 100.0 &&
        cp2.host.mNaoh > 0.0 &&
        cp2.host.mH2 > 0.0 &&
        cp2.host.xiTot > 0.0 &&
        cp2.host.nanCount === 0 &&
        cp2.gpu.nanCount === 0
      ),
    },
    cp3PlumeRise: {
      simTimeS: +cp3Run1.simTimeS.toFixed(3),
      yH2MaxM: +cp3Run1.host.yH2Max.toFixed(4),
      gpuYH2MaxM: +cp3Run1.gpu.yH2Max.toFixed(4),
      plumeRiseM: +(cp3Run1.host.yH2Max - 1.0).toFixed(4),
      mSteamKg: +cp3Run1.host.mSteam.toFixed(4),
      eKinJ: +cp3Run1.host.eKin.toFixed(2),
      tMaxK: +cp3Run1.host.tMax.toFixed(2),
      pass: Boolean(
        cp3Run1.host.yH2Max - 1.0 > 0.15 &&
        cp3Run1.host.eKin > 10.0 &&
        cp3Run1.host.nanCount === 0 &&
        cp3Run1.gpu.nanCount === 0
      ),
    },
    cp4ConservationAndDeterminism: {
      relMassErr: cp3Run1.host.relMassErr,
      relElemNaErr: cp3Run1.host.relElemNaErr,
      relElemHErr: cp3Run1.host.relElemHErr,
      relElemOErr: cp3Run1.host.relElemOErr,
      nanCount: cp3Run1.host.nanCount + cp3Run2.host.nanCount,
      sha256Run1: cp3Run1.sha256,
      sha256Run2: cp3Run2.sha256,
      gpuHashRun1: cp3Run1.gpu.gpuHashHex,
      gpuHashRun2: cp3Run2.gpu.gpuHashHex,
      bitwiseDeterministic: Boolean(
        cp3Run1.sha256 === cp3Run2.sha256 &&
        cp3Run1.gpu.gpuHashHex === cp3Run2.gpu.gpuHashHex
      ),
      pass: Boolean(
        cp3Run1.host.relMassErr < 1e-6 &&
        cp3Run1.host.relElemNaErr < 1e-5 &&
        cp3Run1.host.relElemHErr < 1e-5 &&
        cp3Run1.host.relElemOErr < 1e-5 &&
        cp3Run1.host.nanCount === 0 &&
        cp3Run2.host.nanCount === 0 &&
        cp3Run1.sha256 === cp3Run2.sha256 &&
        cp3Run1.gpu.gpuHashHex === cp3Run2.gpu.gpuHashHex
      ),
    },
  };
}

async function benchTier(device, { label, cap, precision, wgsl, substeps = 20, batchSteps = 1, pipelinedFrames = 4, samples = 5 }) {
  const engine = await createSodiumWaterGpuEngine(device, {
    cap,
    precision,
    wgslSource: wgsl,
    substeps,
  });

  // Advance 20 steps (= 400 ms sim time) into LIVE violent reacting + rising plume regime!
  await engine.stepBurst(20, substeps, { waitCompletion: true, includeTelemetry: false });

  const sampleMs = [];
  for (let s = 0; s < samples; s += 1) {
    const t0 = performance.now();
    if (batchSteps > 1) {
      await engine.stepBurst(batchSteps, substeps, { waitCompletion: true, includeTelemetry: false });
      sampleMs.push((performance.now() - t0) / batchSteps);
    } else {
      for (let f = 0; f < pipelinedFrames; f += 1) {
        await engine.stepBurst(1, substeps, { waitCompletion: false, includeTelemetry: false });
      }
      await engine.drain();
      sampleMs.push((performance.now() - t0) / pipelinedFrames);
    }
  }

  const medMs = median(sampleMs);
  const minMs = Math.min(...sampleMs);
  const hz = 1000.0 / medMs;
  const rtTargetHz = 1.0 / (substeps * 0.001); // 50 Hz at 20 substeps * 0.001 s
  const rtX = hz / rtTargetHz;

  const statsAfter = engine.getStats();
  const cons = await engine.readbackConservationAndHash({ computeSha256: false });

  // Bitwise determinism across 2 independent 3-step runs from identical initial state
  const hashes = [];
  const gpuHashes = [];
  for (let r = 0; r < 2; r += 1) {
    engine.reset();
    await engine.stepBurst(3, substeps, { waitCompletion: true, includeTelemetry: true });
    const det = await engine.readbackConservationAndHash({ computeSha256: true });
    hashes.push(det.sha256);
    gpuHashes.push(det.gpu.gpuHashHex);
  }

  engine.dispose();

  return {
    label,
    cap,
    precision,
    substeps,
    batchSteps,
    maxBufferBytes: statsAfter.maxBufferBytes,
    maxBufferMiB: statsAfter.maxBufferMiB,
    activeCells: cons.activeCells,
    msPerStep: +medMs.toFixed(3),
    minMsPerStep: +minMs.toFixed(3),
    hz: +hz.toFixed(1),
    rtX: +rtX.toFixed(2),
    msPerSubstep: +(medMs / substeps).toFixed(4),
    tMaxK: +cons.host.tMax.toFixed(1),
    xiTot: +cons.host.xiTot.toFixed(2),
    yH2MaxM: +cons.host.yH2Max.toFixed(3),
    relMassErr: cons.host.relMassErr,
    relElemNaErr: cons.host.relElemNaErr,
    relElemHErr: cons.host.relElemHErr,
    relElemOErr: cons.host.relElemOErr,
    nanCount: cons.host.nanCount,
    gpuNanCount: cons.gpu.nanCount,
    bitwiseDeterministic: Boolean(hashes[0] === hashes[1] && gpuHashes[0] === gpuHashes[1]),
    sha256Prefix: hashes[0].slice(0, 16),
    gpuHashHex: gpuHashes[0],
    innerLoopFences: statsAfter.innerLoopFences,
    perFrameAllocations: statsAfter.perFrameAllocations,
    paramUploads: statsAfter.paramUploads,
  };
}

window.__RUN_SW_BENCH__ = async function runSwBench() {
  if (!navigator.gpu) {
    throw new Error('navigator.gpu unavailable in headless Chrome');
  }
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
  if (!adapter) {
    throw new Error('navigator.gpu.requestAdapter() returned null');
  }
  const adapterInfo = adapter.info || {};
  const device = await adapter.requestDevice();
  const gpuErrors = [];
  device.addEventListener('uncapturederror', (ev) => {
    gpuErrors.push(String(ev?.error?.message || ev?.error || 'unknown WebGPU error'));
  });

  // 1. Live in-browser `.esk -> ulg_sodium_water_emitter.wasm -> WGSL` compilation
  const eskResp = await fetch('/ulg-core/operators/sodium_water_multimat.esk', { credentials: 'same-origin' });
  if (!eskResp.ok) throw new Error(`Failed to fetch sodium_water_multimat.esk: ${eskResp.status}`);
  const eskSource = await eskResp.text();

  const tMod0 = performance.now();
  const emitterMod = await createSwEmitterModule();
  const wasmInitMs = +(performance.now() - tMod0).toFixed(2);

  const compF32 = compileEskWithWasm(emitterMod, eskSource, 'f32');
  const compSf64 = compileEskWithWasm(emitterMod, eskSource, 'sf64');

  // 2. Scientific checkpoints at 10,000 reacting particles (f32)
  const checkpoints10k = await runCheckpoints10k(device, compF32.wgsl);

  // 3. Throughput sweep across 10k, 16k, 65k, 262k (f32) + 10k (sf64)
  const tiers = [];
  tiers.push(await benchTier(device, {
    label: 'sw_f32_10k_pipelined',
    cap: 10000,
    precision: 'f32',
    wgsl: compF32.wgsl,
    substeps: 20,
    batchSteps: 1,
    pipelinedFrames: 6,
    samples: 7,
  }));
  tiers.push(await benchTier(device, {
    label: 'sw_f32_10k_batch4',
    cap: 10000,
    precision: 'f32',
    wgsl: compF32.wgsl,
    substeps: 20,
    batchSteps: 4,
    samples: 7,
  }));
  tiers.push(await benchTier(device, {
    label: 'sw_f32_16k_batch4',
    cap: 16384,
    precision: 'f32',
    wgsl: compF32.wgsl,
    substeps: 20,
    batchSteps: 4,
    samples: 7,
  }));
  tiers.push(await benchTier(device, {
    label: 'sw_f32_65k_batch4',
    cap: 65536,
    precision: 'f32',
    wgsl: compF32.wgsl,
    substeps: 20,
    batchSteps: 4,
    samples: 5,
  }));
  tiers.push(await benchTier(device, {
    label: 'sw_f32_262k_batch2',
    cap: 262144,
    precision: 'f32',
    wgsl: compF32.wgsl,
    substeps: 20,
    batchSteps: 2,
    samples: 5,
  }));
  tiers.push(await benchTier(device, {
    label: 'sw_sf64_10k_batch2',
    cap: 10000,
    precision: 'sf64',
    wgsl: compSf64.wgsl,
    substeps: 20,
    batchSteps: 2,
    samples: 5,
  }));

  return {
    adapter: {
      vendor: adapterInfo.vendor || '',
      architecture: adapterInfo.architecture || '',
      device: adapterInfo.device || '',
      description: adapterInfo.description || '',
    },
    wasmCompile: {
      wasmInitMs,
      abiVersion: '0x' + compF32.abiVersion.toString(16).padStart(8, '0'),
      f32CompileMs: +compF32.compileMs.toFixed(2),
      f32WgslBytes: compF32.wgslBytes,
      f32WgslHash: compF32.wgslHash,
      sf64CompileMs: +compSf64.compileMs.toFixed(2),
      sf64WgslBytes: compSf64.wgslBytes,
      sf64WgslHash: compSf64.wgslHash,
    },
    checkpoints10k,
    tiers,
    gpuErrorCount: gpuErrors.length,
    gpuErrors,
  };
};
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


def make_handler(root: Path):
    root_resolved = root.resolve()

    class SafeBenchHandler(http.server.BaseHTTPRequestHandler):
        def log_message(self, fmt, *args):
            return

        def do_GET(self):
            if "\x00" in self.path or "%00" in self.path.lower():
                self.send_error(400)
                return
            parsed = urllib.parse.urlsplit(self.path)
            req_path = urllib.parse.unquote(parsed.path)
            if "\x00" in req_path:
                self.send_error(400)
                return
            if req_path == "/favicon.ico":
                self.send_response(204)
                self.end_headers()
                return
            if req_path in ("/", "/bench.html"):
                body = BENCH_HTML.encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
                return

            rel = req_path.lstrip("/")
            try:
                fp = (root_resolved / rel).resolve()
            except (ValueError, OSError):
                self.send_error(400)
                return
            if not fp.is_relative_to(root_resolved):
                self.send_error(403)
                return
            if not fp.is_file():
                self.send_error(404)
                return

            data = fp.read_bytes()
            ct = {
                ".html": "text/html; charset=utf-8",
                ".js": "application/javascript; charset=utf-8",
                ".mjs": "application/javascript; charset=utf-8",
                ".wasm": "application/wasm",
                ".json": "application/json",
                ".esk": "text/plain; charset=utf-8",
                ".wgsl": "text/plain; charset=utf-8",
            }.get(fp.suffix.lower(), "application/octet-stream")
            self.send_response(200)
            self.send_header("Content-Type", ct)
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

    return SafeBenchHandler


class _ThreadedLoopbackServer(http.server.ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True
    request_queue_size = 128


def run_with_python_playwright(port: int, chrome_args: list[str], chrome_bin: str | None) -> dict:
    page_errors: list[str] = []
    console_errors: list[str] = []
    external_reqs: list[str] = []
    launch_kwargs: dict = {"headless": True, "args": chrome_args}
    if chrome_bin:
        launch_kwargs["executable_path"] = chrome_bin

    with sync_playwright() as p:
        browser = p.chromium.launch(**launch_kwargs)
        try:
            page = browser.new_page()
            page.on("pageerror", lambda e: page_errors.append(str(e)))
            page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
            page.on(
                "request",
                lambda r: external_reqs.append(r.url)
                if not r.url.startswith(f"http://127.0.0.1:{port}/") and not r.url.startswith("data:")
                else None,
            )
            page.goto(f"http://127.0.0.1:{port}/bench.html", wait_until="load", timeout=30000)
            res = page.evaluate("() => window.__RUN_SW_BENCH__()")
        finally:
            browser.close()

    res["pageErrors"] = page_errors
    res["consoleErrors"] = console_errors
    res["externalRequests"] = external_reqs
    return res


def run_with_node_playwright(port: int, chrome_args: list[str], chrome_bin: str | None) -> dict:
    node_driver = r"""
import { createRequire } from 'node:module';
const [wt, portStr, argsJson, chromeBin] = process.argv.slice(1);
const req = createRequire(wt + '/package.json');
const { chromium } = req('playwright');
const launchOpts = { headless: true, args: JSON.parse(argsJson) };
if (chromeBin) launchOpts.executablePath = chromeBin;
const browser = await chromium.launch(launchOpts);
const pageErrors = [];
const consoleErrors = [];
const externalRequests = [];
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => pageErrors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('request', (r) => {
    const u = r.url();
    if (!u.startsWith(`http://127.0.0.1:${portStr}/`) && !u.startsWith('data:')) externalRequests.push(u);
  });
  await page.goto(`http://127.0.0.1:${portStr}/bench.html`, { waitUntil: 'load', timeout: 30000 });
  const res = await page.evaluate(() => window.__RUN_SW_BENCH__());
  res.pageErrors = pageErrors;
  res.consoleErrors = consoleErrors;
  res.externalRequests = externalRequests;
  console.log(JSON.stringify(res));
} finally {
  await browser.close();
}
"""
    proc = subprocess.run(
        ["node", "--input-type=module", "-e", node_driver, str(ROOT), str(port), json.dumps(chrome_args), chrome_bin or ""],
        check=True,
        capture_output=True,
        text=True,
    )
    return json.loads(proc.stdout.strip().splitlines()[-1])


def validate_bench_result(res: dict) -> list[str]:
    failures: list[str] = []
    if res.get("pageErrors"):
        failures.append(f"pageErrors={res['pageErrors']}")
    if res.get("consoleErrors"):
        failures.append(f"consoleErrors={res['consoleErrors']}")
    if res.get("externalRequests"):
        failures.append(f"externalRequests={res['externalRequests']}")
    if res.get("gpuErrorCount", 0) != 0:
        failures.append(f"gpuErrorCount={res['gpuErrorCount']}: {res.get('gpuErrors')}")

    cp = res.get("checkpoints10k", {})
    for key in ("cp1PreContact", "cp2Ignition", "cp3PlumeRise", "cp4ConservationAndDeterminism"):
        if not cp.get(key, {}).get("pass"):
            failures.append(f"checkpoint {key} failed: {cp.get(key)}")

    limit_64_mib = 64 * 1024 * 1024
    best_10k_f32_hz = 0.0
    for t in res.get("tiers", []):
        lbl = t["label"]
        if t["maxBufferBytes"] >= limit_64_mib:
            failures.append(f"{lbl}: maxBufferBytes={t['maxBufferBytes']} >= 64 MiB")
        if t["nanCount"] != 0 or t["gpuNanCount"] != 0:
            failures.append(f"{lbl}: nanCount={t['nanCount']}, gpuNanCount={t['gpuNanCount']}")
        if not math.isfinite(t["relMassErr"]) or t["relMassErr"] >= 1e-6:
            failures.append(f"{lbl}: relMassErr={t['relMassErr']}")
        if not math.isfinite(t["relElemNaErr"]) or t["relElemNaErr"] >= 1e-5:
            failures.append(f"{lbl}: relElemNaErr={t['relElemNaErr']}")
        if not math.isfinite(t["relElemHErr"]) or t["relElemHErr"] >= 1e-5:
            failures.append(f"{lbl}: relElemHErr={t['relElemHErr']}")
        if not math.isfinite(t["relElemOErr"]) or t["relElemOErr"] >= 1e-5:
            failures.append(f"{lbl}: relElemOErr={t['relElemOErr']}")
        if not t["bitwiseDeterministic"]:
            failures.append(f"{lbl}: nondeterministic")
        if t["innerLoopFences"] != 0:
            failures.append(f"{lbl}: innerLoopFences={t['innerLoopFences']}")
        if t["perFrameAllocations"] != 0:
            failures.append(f"{lbl}: perFrameAllocations={t['perFrameAllocations']}")
        if t["cap"] == 10000 and t["precision"] == "f32":
            best_10k_f32_hz = max(best_10k_f32_hz, float(t["hz"]))

    if best_10k_f32_hz < 50.0:
        failures.append(f"10k reacting f32 realtime gate failed: best={best_10k_f32_hz:.1f} Hz < 50.0 Hz (1.00x RT)")

    return failures


def main() -> int:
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

    httpd = _ThreadedLoopbackServer(("127.0.0.1", 0), make_handler(ROOT))
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()

    try:
        if sync_playwright is not None:
            res = run_with_python_playwright(port, chrome_args, chrome_bin)
        else:
            res = run_with_node_playwright(port, chrome_args, chrome_bin)
    finally:
        httpd.shutdown()
        httpd.server_close()

    failures = validate_bench_result(res)
    out = {
        "schema": "ulg2.bench-10k-sodium-water-reacting.v1",
        "ok": len(failures) == 0,
        "failures": failures,
        "result": res,
    }
    print(json.dumps(out, indent=2))
    return 0 if out["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
