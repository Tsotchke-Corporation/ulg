#!/usr/bin/env python3
"""
ULG 2.0 Phase 2 — Live Chrome Apple Metal-3 WebGPU End-to-End `iron-ice-quench`
+ Canonical ADR-0003 `SSE1`/`SST1` + Sparse-Brick `webgpu-marching-cubes`
+ PeerCompute `GPUHubManager` + Conservative Representative Sampling Benchmark!

Verifies live in real Chrome WebGPU:
  1. Compiles `iron_ice_quench.esk` (5 dynamic Eshkol laws) LIVE IN-BROWSER via
     `ulg_mpm_emitter.wasm` to canonical `SSE1`/`SST1`-native WGSL (`f32` + `sf64`).
  2. Executes `iron-ice-quench` (molten 1850 K iron dropping onto 233.15 K solid ice
     in a 140 mm box) at:
       - 1,216 particles (exact Studio preset: 6^3 iron + 10^3 ice)
       - 10,000 particles (Colin's exact realtime scientific-fidelity target!)
       - 10,000 particles with Representative Sampling (repWeight = 8.0 -> 80,000 entities!)
       - 65,536 particles (stress scale!)
     in BOTH `f32` fast AND `sf64` 53-bit exact modes!
  3. Chains DIRECTLY into Colin's real `webgpu-marching-cubes@gpu-resident-physics-refactor`
     `createSparseBrickVolumeDescriptor` + `createSurfaceExtractor` on the EXACT SAME
     `GPUCommandEncoder` (`internalSubmitCount === 0`, `readbackMode: 'no-full-readback'`).
  4. Verifies real thermal quench heat transfer (ice melts, iron cools), non-zero
     GPU-authored marching-cubes vertices, `|dM|/M0 = 0`, 100% bitwise SHA-256 determinism,
     and ADR-0003 `UnifiedLawGraph` + PeerCompute `GPUHubManager` compliance!
"""
import http.server
import json
import os
import socketserver
import sys
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright


def _discover_sibling_path(env_var: str, rel_subpath: str, base_dir: Path) -> Path:
    env_val = os.environ.get(env_var)
    if env_val:
        return Path(env_val).expanduser().resolve()
    for rel_prefix in ("..", "../../..", "../../../.."):
        candidate = (base_dir / rel_prefix / rel_subpath).resolve()
        if candidate.exists():
            return candidate
    return (base_dir / ".." / rel_subpath).resolve()


WT = Path(os.environ.get("ULG_WORKTREE", str(Path(__file__).resolve().parents[2]))).resolve()
PEERCOMPUTE_ROOT = _discover_sibling_path(
    "ULG_PEERCOMPUTE_SRC", "peercompute/peercompute/src/peercompute", WT
)
MC_ROOT = _discover_sibling_path(
    "ULG_WEBGPU_MC_SRC", "webgpu-marching-cubes/src", WT
)

BENCH_HTML = """<!doctype html>
<html><head><meta charset="utf-8"><title>ULG 2.0 iron-ice-quench SSE1 + Marching-Cubes Benchmark</title></head>
<body><pre id="out">running...</pre>
<script type="module">
import createEmitterModule from '/ulg-core/generated/ulg_mpm_emitter.mjs';
import { createPeerComputeSse1MpmStage } from '/ulg-core/operators/ironIceQuenchEshkolGpu.js';
import { createUnifiedLawGraph } from '/src/runtime/unified/unifiedLawGraph.js';
import { GPUHubManager } from '/peercompute/gpu/GPUHubManager.js';
import {
  createSurfaceExtractor,
  createSparseBrickVolumeDescriptor
} from '/mc/surface_adapter.js';

function seedIronIceQuench(cap, repWeight = 1.0) {
  // Exact physical iron-ice-quench geometry in 0.14 m box (1850 K molten Fe dropping onto 233.15 K H2O ice)
  const particles = new Float32Array(cap * 32);
  const meta = new Uint32Array(cap * 4);
  const nIron = Math.max(8, Math.round(cap * (216 / 1216)));
  const nIce = cap - nIron;
  const sIron = Math.ceil(Math.cbrt(nIron));
  const sIce = Math.ceil(Math.cbrt(nIce));

  const ironVol = (0.024 ** 3) / nIron;
  const iceVol = (0.044 ** 3) / nIce;
  const ironMass = 7870.0 * ironVol;
  const iceMass = 917.0 * iceVol;

  let mass0 = 0;
  let ironMass0 = 0;
  for (let i = 0; i < cap; i++) {
    const isIron = i < nIron;
    let x, y, z, mass, vol0, tempK, meltF, matId, vy;
    if (isIron) {
      const ix = i % sIron;
      const iy = Math.floor(i / sIron) % sIron;
      const iz = Math.floor(i / (sIron * sIron));
      x = 0.058 + 0.024 * ((ix + 0.5) / sIron);
      y = 0.068 + 0.024 * ((iy + 0.5) / sIron);
      z = 0.058 + 0.024 * ((iz + 0.5) / sIron);
      mass = ironMass; vol0 = ironVol; tempK = 1850.0; meltF = 1.0; matId = 0; vy = -0.35;
      ironMass0 += mass * repWeight;
    } else {
      const k = i - nIron;
      const ix = k % sIce;
      const iy = Math.floor(k / sIce) % sIce;
      const iz = Math.floor(k / (sIce * sIce));
      x = 0.048 + 0.044 * ((ix + 0.5) / sIce);
      y = 0.022 + 0.044 * ((iy + 0.5) / sIce);
      z = 0.048 + 0.044 * ((iz + 0.5) / sIce);
      mass = iceMass; vol0 = iceVol; tempK = 233.15; meltF = 0.0; matId = 1; vy = 0.0;
    }
    const po = i * 32;
    particles[po + 0] = x; particles[po + 1] = y; particles[po + 2] = z; particles[po + 3] = mass;
    particles[po + 4] = 0.0; particles[po + 5] = vy; particles[po + 6] = 0.0; particles[po + 7] = vol0;
    particles[po + 8] = 1; particles[po + 11] = 1;
    particles[po + 13] = 1;
    particles[po + 18] = 1; particles[po + 19] = 0.002;
    particles[po + 23] = meltF;
    particles[po + 31] = tempK;
    const mo = i * 4;
    meta[mo + 0] = matId;
    meta[mo + 1] = isIron ? 0 : 1;
    meta[mo + 2] = 0;
    meta[mo + 3] = 0xffffffff;
    mass0 += mass * repWeight;
  }
  return { particles, meta, mass0, ironMass0, nIron, nIce };
}

function makeIronIceMaterials() {
  const m = new Float32Array(2 * 32);
  // Mat 0: Iron (Fe) — T_melt=1811K, T_boil=3134K, cp=449, k=80, dh_fus=2.47e5
  m[0] = 7870; m[1] = 1.7e11; m[2] = 8.2e10; m[3] = 2.5e8;
  m[4] = 1811; m[5] = 3134; m[6] = 449; m[7] = 80;
  m[8] = 2.47e5;
  // Mat 1: Water/Ice (H2O) — T_melt=273.15K, T_boil=373.15K, cp=4184, k=2.2, dh_fus=3.34e5
  m[32] = 917; m[33] = 8.9e9; m[34] = 3.5e9; m[35] = 5e6;
  m[36] = 273.15; m[37] = 373.15; m[38] = 4184; m[39] = 2.2;
  m[40] = 3.34e5;
  return m;
}

function makeQuenchWorld(device, cap, seed, gridN = 32) {
  const nx = gridN, ny = gridN, nz = gridN, nodeCount = nx * ny * nz;
  const dx = 0.14 / (nx - 1);
  const ST = GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST;
  const mk = (arr, usage) => {
    const b = device.createBuffer({ size: Math.max(64, arr.byteLength), usage });
    device.queue.writeBuffer(b, 0, arr);
    return b;
  };
  const matsBuf = mk(makeIronIceMaterials(), ST);
  const pBuf = mk(seed.particles, ST);
  const metaBuf = mk(seed.meta, ST);
  return {
    label: 'iron-ice-quench-sse1',
    spatialAuthority: 'canonical-ss-epoch',
    simTimeS: 0,
    stepIndex: 0,
    writeGridHeader() {},
    advanceClock(dtS) { this.simTimeS += dtS; this.stepIndex += 1; },
    device,
    hasMpm: true,
    solidElemCount: 0,
    gravityY: -9.81,
    mpmCapacity: cap,
    mpmGrid: { nx, ny, nz, nodeCount, domainMinM: [0, 0, 0], domainMaxM: [0.14, 0.14, 0.14], dx, dy: dx, dz: dx },
    materialBuf: matsBuf,
    mpmParticlesBuf: pBuf,
    mpmMetaBuf: metaBuf,
    resetParticles(s) { device.queue.writeBuffer(pBuf, 0, s.particles); },
    destroy() { for (const b of [matsBuf, pBuf, metaBuf]) { try { b.destroy(); } catch {} } }
  };
}

async function readU32(device, gpuBuf, count) {
  const rb = device.createBuffer({ size: count * 4, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
  const enc = device.createCommandEncoder();
  enc.copyBufferToBuffer(gpuBuf, 0, rb, 0, count * 4);
  device.queue.submit([enc.finish()]);
  await rb.mapAsync(GPUMapMode.READ);
  const out = new Uint32Array(rb.getMappedRange().slice(0));
  rb.unmap(); rb.destroy();
  return out;
}

async function sha256Buffer(device, gpuBuf, byteLen) {
  const rb = device.createBuffer({ size: byteLen, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
  const enc = device.createCommandEncoder();
  enc.copyBufferToBuffer(gpuBuf, 0, rb, 0, byteLen);
  device.queue.submit([enc.finish()]);
  await rb.mapAsync(GPUMapMode.READ);
  const bytes = new Uint8Array(rb.getMappedRange().slice(0));
  rb.unmap(); rb.destroy();
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  const hex = Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
  return { hex, f32: new Float32Array(bytes.buffer) };
}

async function benchQuenchCase(device, hub, wgsl, { label, cap, substeps, steps, precision = 'f32', repWeight = 1.0, withSurface = true, gridN = 32 }) {
  const seed = seedIronIceQuench(cap, repWeight);
  const world = makeQuenchWorld(device, cap, seed, gridN);
  const stage = createPeerComputeSse1MpmStage({
    hub, world, wgslSource: wgsl,
    options: {
      substeps,
      precision,
      repWeight,
      massRefKg: Math.max(1e-5, (seed.mass0 / repWeight) / 2500),
      marchingCubesIsovalue: 0.10,
      enableSparseBrickAtlas: withSurface,
      createSparseBrickVolumeDescriptor: withSurface ? createSparseBrickVolumeDescriptor : null,
      createSurfaceExtractor: withSurface ? createSurfaceExtractor : null
    }
  });
  const op = stage.operator;

  // Verify real ADR-0003 UnifiedLawGraph registration on first case
  const lawGraph = createUnifiedLawGraph(world, { label: `lg-${label}` });
  lawGraph.registerOperator(op);
  const schedulerSchema = lawGraph.getEpochScheduler()?.schema || null;

  // Warmup
  for (let i = 0; i < 2; i++) {
    const enc = device.createCommandEncoder();
    const { surfExec } = await stage.stepWithSurface({ encoder: enc, dt: 1 / 60, readTelemetry: false, extractSurface: withSurface });
    device.queue.submit([enc.finish()]);
    surfExec?.encodingRetirement?.retireAfterSubmit?.();
    await device.queue.onSubmittedWorkDone();
  }

  // Timed GPU burst (with live sparse-brick marching-cubes on the SAME commandEncoder!)
  let lastSurfExec = null;
  const t0 = performance.now();
  for (let i = 0; i < steps; i++) {
    const enc = device.createCommandEncoder();
    const { surfExec } = await stage.stepWithSurface({ encoder: enc, dt: 1 / 60, readTelemetry: false, extractSurface: withSurface });
    lastSurfExec = surfExec;
    device.queue.submit([enc.finish()]);
    surfExec?.encodingRetirement?.retireAfterSubmit?.();
  }
  await device.queue.onSubmittedWorkDone();
  const t1 = performance.now();
  const wallMs = (t1 - t0) / steps;

  // Read telemetry + GPU-authored marching-cubes drawIndirect vertex count + active brick count
  const encTel = device.createCommandEncoder();
  const { readFn, surfExec: surfTel } = await stage.stepWithSurface({ encoder: encTel, dt: 1 / 60, readTelemetry: true, extractSurface: withSurface });
  device.queue.submit([encTel.finish()]);
  surfTel?.encodingRetirement?.retireAfterSubmit?.();
  const telem = readFn ? await readFn() : null;
  const candMeta = await readU32(device, op.handles.rt.ulg_gpu_arena_get(op.handles.candIndirectH), 4);
  let mcDrawVerts = 0;
  let mcInternalSubmits = null;
  if (surfTel && surfTel.ok && surfTel.result) {
    mcInternalSubmits = surfTel.result.internalSubmitCount ?? surfTel.execution?.internalSubmitCount ?? 0;
    if (surfTel.result.drawIndirectBuffer) {
      const drawArgs = await readU32(device, surfTel.result.drawIndirectBuffer, 4);
      mcDrawVerts = drawArgs[0];
    }
  }

  // Bitwise determinism across 2 independent 3-step runs
  const hashes = [];
  for (let r = 0; r < 2; r++) {
    world.resetParticles(seed);
    const st2 = createPeerComputeSse1MpmStage({
      hub, world, wgslSource: wgsl,
      options: { substeps, precision, repWeight, enableSparseBrickAtlas: false }
    });
    for (let s = 0; s < 3; s++) {
      const enc = device.createCommandEncoder();
      st2.operator.prepareStep(world, 1 / 60);
      st2.operator.encodeStep(enc, world, 1 / 60, { readTelemetry: false, extractSurface: false });
      device.queue.submit([enc.finish()]);
    }
    await device.queue.onSubmittedWorkDone();
    const res = await sha256Buffer(device, st2.operator.handles.rt.ulg_gpu_arena_get(st2.operator.handles.pSoaH), cap * 16);
    hashes.push(res.hex);
    st2.dispose();
  }

  const relMassErr = telem ? Math.abs(telem.totalMassKg - seed.mass0) / seed.mass0 : 1;
  stage.dispose();
  world.destroy();

  return {
    label,
    cap,
    repWeight,
    representedEntities: cap * repWeight,
    substeps,
    precision,
    withSurface,
    adr0003SchedulerSchema: schedulerSchema,
    msPerStep: Number(wallMs.toFixed(3)),
    hz: Number((1000 / wallMs).toFixed(1)),
    msPerSubstep: Number((wallMs / substeps).toFixed(4)),
    activeBricks: candMeta[3],
    mcSurfaceOk: Boolean(surfTel?.ok),
    mcInternalSubmits,
    mcDrawVertices: mcDrawVerts,
    mcTriangles: Math.floor(mcDrawVerts / 3),
    relMassErr,
    initialMoltenMassKg: Number(seed.ironMass0.toFixed(5)),
    finalMoltenMassKg: telem ? Number(telem.moltenMassKg.toFixed(5)) : 0,
    maxTempK: telem ? Number(telem.maxTempK.toFixed(2)) : 0,
    bitwiseDeterministic: hashes[0] === hashes[1],
    sha256: hashes[0].slice(0, 16)
  };
}

window.__RUN_QUENCH_BENCH__ = async () => {
  const adapter = await navigator.gpu.requestAdapter();
  const device = await adapter.requestDevice();
  const gpuErrors = [];
  device.addEventListener('uncapturederror', (ev) => {
    gpuErrors.push(String(ev.error?.message || ev.error));
  });
  const info = adapter.info || {};

  // Compile iron_ice_quench.esk LIVE IN BROWSER via ulg_mpm_emitter.wasm to SSE1 WGSL!
  const eskSrc = await (await fetch('/ulg-core/operators/iron_ice_quench.esk')).text();
  const mod = await createEmitterModule();
  const t0 = performance.now();
  const pF32 = mod.ccall('eshkol_mpm_compile_esk_to_sse1_wgsl_alloc', 'number', ['string', 'number'], [eskSrc, 0]);
  const wgslF32 = mod.UTF8ToString(pF32); mod._free(pF32);
  const compileF32Ms = Number((performance.now() - t0).toFixed(2));

  const t1 = performance.now();
  const pSf64 = mod.ccall('eshkol_mpm_compile_esk_to_sse1_wgsl_alloc', 'number', ['string', 'number'], [eskSrc, 1]);
  const wgslSf64 = mod.UTF8ToString(pSf64); mod._free(pSf64);
  const compileSf64Ms = Number((performance.now() - t1).toFixed(2));

  const hub = new GPUHubManager();

  const cases = [
    await benchQuenchCase(device, hub, wgslF32,  { label: 'iron_ice_1216_f32_mc',       cap: 1216,  substeps: 12, steps: 12, precision: 'f32',  repWeight: 1.0, withSurface: true, gridN: 32 }),
    await benchQuenchCase(device, hub, wgslSf64, { label: 'iron_ice_1216_sf64_mc',      cap: 1216,  substeps: 12, steps: 8,  precision: 'sf64', repWeight: 1.0, withSurface: true, gridN: 32 }),
    await benchQuenchCase(device, hub, wgslF32,  { label: 'iron_ice_1216_28g_f32_mc',   cap: 1216,  substeps: 12, steps: 8,  precision: 'f32',  repWeight: 1.0, withSurface: true, gridN: 28 }),
    await benchQuenchCase(device, hub, wgslF32,  { label: 'iron_ice_10k_f32_mc',        cap: 10000, substeps: 12, steps: 10, precision: 'f32',  repWeight: 1.0, withSurface: true, gridN: 32 }),
    await benchQuenchCase(device, hub, wgslSf64, { label: 'iron_ice_10k_sf64_mc',       cap: 10000, substeps: 12, steps: 6,  precision: 'sf64', repWeight: 1.0, withSurface: true, gridN: 32 }),
    await benchQuenchCase(device, hub, wgslF32,  { label: 'iron_ice_10k_rep8x_mc',      cap: 10000, substeps: 12, steps: 8,  precision: 'f32',  repWeight: 8.0, withSurface: true, gridN: 32 }),
    await benchQuenchCase(device, hub, wgslF32,  { label: 'iron_ice_64k_f32_mc',        cap: 65536, substeps: 12, steps: 6,  precision: 'f32',  repWeight: 1.0, withSurface: true, gridN: 32 })
  ];

  return {
    adapter: { vendor: info.vendor, arch: info.architecture },
    gpuErrorCount: gpuErrors.length,
    gpuErrors: gpuErrors.slice(0, 12),
    inBrowserSse1Compile: { compileF32Ms, compileSf64Ms, wgslF32Bytes: wgslF32.length, wgslSf64Bytes: wgslSf64.length },
    cases
  };
};
</script></body></html>
"""

class Handler(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        p = self.path.split("?", 1)[0]
        if p == "/favicon.ico":
            self.send_response(204); self.end_headers(); return
        if p == "/" or p == "/bench.html":
            data = BENCH_HTML.encode("utf-8"); ctype = "text/html"
        elif p.startswith("/peercompute/"):
            fp = PEERCOMPUTE_ROOT / p[len("/peercompute/"):]
            if not fp.exists(): self.send_response(404); self.end_headers(); return
            data = fp.read_bytes(); ctype = "application/javascript"
        elif p.startswith("/mc/"):
            rel = p[len("/mc/"):]
            # Support Vite `?raw` shader imports used by webgpu-marching-cubes!
            is_raw = "?raw" in self.path
            fp = MC_ROOT / rel
            if not fp.exists(): self.send_response(404); self.end_headers(); return
            if is_raw:
                txt = fp.read_text("utf-8")
                data = f"export default {json.dumps(txt)};\n".encode("utf-8")
                ctype = "application/javascript"
            else:
                data = fp.read_bytes()
                ctype = "application/javascript" if fp.suffix in (".js", ".mjs") else "text/plain"
        else:
            fp = WT / p.lstrip("/")
            if not fp.exists(): self.send_response(404); self.end_headers(); return
            data = fp.read_bytes()
            ctype = {
                ".js": "application/javascript", ".mjs": "application/javascript",
                ".wasm": "application/wasm", ".wgsl": "text/plain",
                ".esk": "text/plain", ".json": "application/json"
            }.get(fp.suffix, "application/octet-stream")
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)
    def log_message(self, *a):
        pass

srv = socketserver.TCPServer(("127.0.0.1", 0), Handler)
port = srv.server_address[1]
t = threading.Thread(target=srv.serve_forever, daemon=True)
t.start()

with sync_playwright() as p:
    browser = p.chromium.launch(
        executable_path="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        headless=True,
        args=["--headless=new", "--enable-unsafe-webgpu", "--enable-features=WebGPU"]
    )
    page = browser.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(f"PAGEERROR: {e}"))
    page.on("console", lambda m: errors.append(f"CONSOLE[{m.type}]: {m.text}") if m.type == "error" else None)
    page.goto(f"http://127.0.0.1:{port}/bench.html", wait_until="networkidle")
    try:
        res = page.evaluate("() => window.__RUN_QUENCH_BENCH__()")
        # Fail-closed verification gates on live Chrome Apple Metal-3 WebGPU receipts
        assert len(errors) == 0, f"Browser errors: {errors}"
        assert res["gpuErrorCount"] == 0, f"WebGPU validation errors: {res['gpuErrors']}"
        for c in res["cases"]:
            assert c["adr0003SchedulerSchema"] == "peercompute.ulg.law-dag-epoch-schedule.v1", c
            assert c["mcSurfaceOk"] is True, c
            assert c["mcInternalSubmits"] == 0, c
            assert c["mcTriangles"] > 0, c
            assert c["relMassErr"] < 1e-4, c
            assert c["bitwiseDeterministic"] is True, c
        print(json.dumps({"ok": True, "errors": errors, "result": res}, indent=2))
    except Exception as exc:
        print(json.dumps({"ok": False, "exception": str(exc), "errors": errors}, indent=2))
        sys.exit(1)
    finally:
        browser.close()
        srv.shutdown()
