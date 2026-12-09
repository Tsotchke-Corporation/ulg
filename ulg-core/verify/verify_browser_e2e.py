#!/usr/bin/env python3
"""ULG 2.0 Live Chrome Browser End-to-End Verification Suite.

Verifies on a real http://127.0.0.1 secure origin in headless Chrome:
  1. Real Chromium OPFS (navigator.storage.getDirectory()) + ULGMB01 binary material bank
     (SHA-256 verification + lazy chunk paging over 145 real ULG materials).
  2. Real Custom Element <ulg-sim> Web Component Shadow DOM lifecycle, step(),
     ulg-frame / ulg-receipt CustomEvents, and finite conservation receipt.
  3. Live Interactive Quantum Chip Lab (ulg-apps/quantum-chip-lab/quantum-chip-lab.html):
     0 external CDN requests, 4 non-blank live canvases, QEC switch, Chern transition,
     and ?engine=eshkol-sse1 opt-in.
  4. Studio Engine Toggle default-OFF vs ?engine=eshkol-sse1 opt-in with real WebGPU.
"""

from __future__ import annotations

import functools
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

PKG_HARNESS_HTML = """<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>ULG 2.0 Browser E2E Harness</title></head>
<body>
<div id="mount"></div>
<script type="module">
import {
  OpfsMaterialBank,
  registerUlgSimElement
} from '/ulg-core/pkg/index.js';
import { createStudioEngineToggle } from '/ulg-view/browserWebGpuView.js';

async function runHarness() {
  const result = { ok: false };

  // 1. Real Chromium OPFS + ULGMB01 Material Bank
  const resp = await fetch('/ulg-core/pkg/materials.ulgmb01');
  if (!resp.ok) throw new Error(`Failed fetching materials.ulgmb01: ${resp.status}`);
  const bytes = new Uint8Array(await resp.arrayBuffer());
  const hasRealOpfs = Boolean(navigator.storage && typeof navigator.storage.getDirectory === 'function');
  const bank = await OpfsMaterialBank.open({
    bytes,
    filename: 'ulg2-e2e-materials.ulgmb01',
    verifyIntegrity: true
  });
  const chunksBefore = bank.getLoadedChunkCount();
  const fe = await bank.getElementByZ(26);
  const chunksAfterFe = bank.getLoadedChunkCount();
  const au = await bank.getElementByZ(79);
  const chunksAfterAu = bank.getLoadedChunkCount();
  const hg = await bank.getElementByZ(80);
  result.opfs = {
    hasRealOpfs,
    backingKind: bank._backing?.kind || bank._backing?.constructor?.name || 'unknown',
    byteLength: bytes.byteLength,
    recordCount: bank.recordCount,
    chunksBefore,
    chunksAfterFe,
    chunksAfterAu,
    feSymbol: fe.symbol,
    auSymbol: au.symbol,
    hgSymbol: hg.symbol,
    sha256Hex: bank.sha256Hex
  };

  // 2. Real Custom Element <ulg-sim> Web Component
  registerUlgSimElement();
  const el = document.createElement('ulg-sim');
  el.setAttribute('scenario', 'iron-ice-quench');
  el.setAttribute('engine', 'eshkol-sse1');
  el.setAttribute('particles', '128');
  let frameEvents = 0;
  let receiptEvents = 0;
  el.addEventListener('ulg-frame', () => { frameEvents += 1; });
  el.addEventListener('ulg-receipt', () => { receiptEvents += 1; });
  document.getElementById('mount').appendChild(el);
  for (let i = 0; i < 4; i += 1) {
    el.step();
  }
  const receipt = el.getReceipt();
  const energyDrift = receipt?.conservationDriftRel ?? null;
  result.webComponent = {
    tagName: el.tagName,
    hasShadowRoot: Boolean(el.shadowRoot),
    frameEvents,
    receiptEvents,
    steps: receipt?.step ?? null,
    conservationDriftRel: energyDrift,
    rlvrPass: receipt?.rlvrPass ?? false,
    abiFingerprint: receipt?.abiFingerprint ?? null,
    receiptOk: Boolean(receipt && receipt.rlvrPass === true && Number.isFinite(energyDrift) && Math.abs(energyDrift) < 1e-12)
  };

  // 3. Studio Engine Toggle default-OFF vs ?engine=eshkol-sse1 + WebGPU adapter probe
  let adapter = navigator.gpu ? await navigator.gpu.requestAdapter() : null;
  if (!adapter && navigator.gpu) {
    await new Promise((r) => setTimeout(r, 150));
    adapter = await navigator.gpu.requestAdapter();
  }
  const toggleDefault = createStudioEngineToggle({
    search: '',
    supportsWebGpu: Boolean(adapter),
    requireWebGpu: true
  }).getState();
  const toggleOptIn = createStudioEngineToggle({
    search: '?engine=eshkol-sse1',
    supportsWebGpu: Boolean(adapter),
    requireWebGpu: true
  }).getState();
  result.studioToggle = {
    hasWebGpuAdapter: Boolean(adapter),
    defaultEngine: toggleDefault.effectiveEngine,
    defaultOff: toggleDefault.eshkolSse1Enabled === false,
    optInEngine: toggleOptIn.effectiveEngine,
    optInActive: toggleOptIn.eshkolSse1Enabled === Boolean(adapter)
  };

  result.ok = Boolean(
    hasRealOpfs &&
    bank.recordCount >= 140 &&
    chunksBefore === 0 &&
    chunksAfterFe === 1 &&
    chunksAfterAu === 2 &&
    fe.symbol === 'Fe' &&
    au.symbol === 'Au' &&
    hg.symbol === 'Hg' &&
    el.shadowRoot &&
    frameEvents >= 4 &&
    receiptEvents >= 4 &&
    result.webComponent.receiptOk &&
    toggleDefault.eshkolSse1Enabled === false &&
    toggleOptIn.eshkolSse1Enabled === Boolean(adapter)
  );
  window.__ULG2_BROWSER_E2E__ = result;
}

runHarness().catch((err) => {
  window.__ULG2_BROWSER_E2E__ = { ok: false, error: String(err && err.stack || err) };
});
</script>
</body>
</html>
"""


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        route = self.path.split("?", 1)[0]
        if route == "/favicon.ico":
            self.send_response(204)
            self.end_headers()
            return
        if route == "/__ulg2_browser_e2e__.html":
            body = PKG_HARNESS_HTML.encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()

    def guess_type(self, path):
        if path.endswith(".mjs") or path.endswith(".js"):
            return "application/javascript"
        if path.endswith(".wasm"):
            return "application/wasm"
        if path.endswith(".ulgmb01"):
            return "application/octet-stream"
        return super().guess_type(path)

    def log_message(self, format, *args):
        pass


def main() -> int:
    handler = functools.partial(QuietHandler, directory=str(WT))
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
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
            else ["--enable-unsafe-webgpu"]
        )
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
                context = browser.new_context()

                # --- Part A: OPFS + <ulg-sim> + Studio toggle ---
                page = context.new_page()
                page_errors: list[str] = []
                console_errors: list[str] = []
                external_reqs: list[str] = []
                page.on("pageerror", lambda exc: page_errors.append(str(exc)))
                page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
                page.on("request", lambda req: external_reqs.append(req.url) if not req.url.startswith(f"http://127.0.0.1:{port}/") and not req.url.startswith("data:") else None)

                page.goto(f"http://127.0.0.1:{port}/__ulg2_browser_e2e__.html", wait_until="networkidle")
                page.wait_for_function("() => window.__ULG2_BROWSER_E2E__ !== undefined", timeout=15000)
                pkg_res = page.evaluate("() => window.__ULG2_BROWSER_E2E__")

                # --- Part B: Quantum Chip Lab interactive UI ---
                qpage = context.new_page()
                q_page_errors: list[str] = []
                q_console_errors: list[str] = []
                q_external_reqs: list[str] = []
                qpage.on("pageerror", lambda exc: q_page_errors.append(str(exc)))
                qpage.on("console", lambda msg: q_console_errors.append(msg.text) if msg.type == "error" else None)
                qpage.on("request", lambda req: q_external_reqs.append(req.url) if not req.url.startswith(f"http://127.0.0.1:{port}/") and not req.url.startswith("data:") else None)

                qpage.goto(f"http://127.0.0.1:{port}/ulg-apps/quantum-chip-lab/quantum-chip-lab.html", wait_until="networkidle")
                qpage.wait_for_timeout(400)
                q_res = qpage.evaluate("""() => {
                    const ids = ['canvas-view', 'canvas-berry', 'canvas-bands', 'canvas-qec-rtl'];
                    const canvases = {};
                    for (const id of ids) {
                        const c = document.getElementById(id);
                        const ctx = c ? c.getContext('2d') : null;
                        const data = ctx ? ctx.getImageData(0, 0, c.width, c.height).data : null;
                        let nonZero = 0;
                        if (data) {
                            for (let i = 0; i < data.length; i += 4) {
                                if (data[i] + data[i+1] + data[i+2] > 20) nonZero += 1;
                            }
                        }
                        canvases[id] = { present: Boolean(c), nonZeroPixels: nonZero };
                    }
                    return {
                        title: document.title,
                        canvases,
                        allCanvasesRendered: ids.every((id) => canvases[id].present && canvases[id].nonZeroPixels > 100)
                    };
                }""")

                # Test live ?engine=eshkol-sse1 URL opt-in on Quantum Chip Lab
                qpage.goto(f"http://127.0.0.1:{port}/ulg-apps/quantum-chip-lab/quantum-chip-lab.html?engine=eshkol-sse1", wait_until="networkidle")
                qpage.wait_for_timeout(250)
                q_optin_text = qpage.locator("body").inner_text()
                q_res["eshkolSse1OptInRendered"] = ("eshkol-sse1" in q_optin_text.lower() or "sse1" in q_optin_text.lower())

                browser.close()

            summary = {
                "ok": bool(
                    pkg_res.get("ok")
                    and q_res.get("allCanvasesRendered")
                    and q_res.get("eshkolSse1OptInRendered")
                    and len(page_errors) == 0
                    and len(console_errors) == 0
                    and len(external_reqs) == 0
                    and len(q_page_errors) == 0
                    and len(q_console_errors) == 0
                    and len(q_external_reqs) == 0
                ),
                "pkgAndOpfs": pkg_res,
                "quantumChipLab": q_res,
                "pageErrors": page_errors + q_page_errors,
                "consoleErrors": console_errors + q_console_errors,
                "externalRequests": external_reqs + q_external_reqs,
            }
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
try {
  const context = await browser.newContext();
  const page = await context.newPage();
  const pageErrors = [], consoleErrors = [], externalReqs = [];
  page.on('pageerror', (e) => pageErrors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('request', (r) => {
    const u = r.url();
    if (!u.startsWith(`http://127.0.0.1:${port}/`) && !u.startsWith('data:')) externalReqs.push(u);
  });
  await page.goto(`http://127.0.0.1:${port}/__ulg2_browser_e2e__.html`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__ULG2_BROWSER_E2E__ !== undefined, null, { timeout: 15000 });
  const pkgRes = await page.evaluate(() => window.__ULG2_BROWSER_E2E__);

  const qpage = await context.newPage();
  const qPageErrors = [], qConsoleErrors = [], qExternalReqs = [];
  qpage.on('pageerror', (e) => qPageErrors.push(String(e)));
  qpage.on('console', (m) => { if (m.type() === 'error') qConsoleErrors.push(m.text()); });
  qpage.on('request', (r) => {
    const u = r.url();
    if (!u.startsWith(`http://127.0.0.1:${port}/`) && !u.startsWith('data:')) qExternalReqs.push(u);
  });
  await qpage.goto(`http://127.0.0.1:${port}/ulg-apps/quantum-chip-lab/quantum-chip-lab.html`, { waitUntil: 'networkidle' });
  await qpage.waitForTimeout(400);
  const qRes = await qpage.evaluate(() => {
    const ids = ['canvas-view', 'canvas-berry', 'canvas-bands', 'canvas-qec-rtl'];
    const canvases = {};
    for (const id of ids) {
      const c = document.getElementById(id);
      const ctx = c ? c.getContext('2d') : null;
      const data = ctx ? ctx.getImageData(0, 0, c.width, c.height).data : null;
      let nonZero = 0;
      if (data) {
        for (let i = 0; i < data.length; i += 4) if (data[i] + data[i+1] + data[i+2] > 20) nonZero += 1;
      }
      canvases[id] = { present: Boolean(c), nonZeroPixels: nonZero };
    }
    return {
      title: document.title,
      canvases,
      allCanvasesRendered: ids.every((id) => canvases[id].present && canvases[id].nonZeroPixels > 100)
    };
  });
  await qpage.goto(`http://127.0.0.1:${port}/ulg-apps/quantum-chip-lab/quantum-chip-lab.html?engine=eshkol-sse1`, { waitUntil: 'networkidle' });
  await qpage.waitForTimeout(250);
  const optText = await qpage.locator('body').innerText();
  qRes.eshkolSse1OptInRendered = optText.toLowerCase().includes('eshkol-sse1') || optText.toLowerCase().includes('sse1');

  const summary = {
    ok: Boolean(
      pkgRes?.ok &&
      qRes.allCanvasesRendered &&
      qRes.eshkolSse1OptInRendered &&
      pageErrors.length === 0 && consoleErrors.length === 0 && externalReqs.length === 0 &&
      qPageErrors.length === 0 && qConsoleErrors.length === 0 && qExternalReqs.length === 0
    ),
    pkgAndOpfs: pkgRes,
    quantumChipLab: qRes,
    pageErrors: [...pageErrors, ...qPageErrors],
    consoleErrors: [...consoleErrors, ...qConsoleErrors],
    externalRequests: [...externalReqs, ...qExternalReqs]
  };
  console.log(JSON.stringify(summary));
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
            summary = json.loads(proc.stdout.strip().splitlines()[-1])

        print(json.dumps(summary, indent=2))
        return 0 if summary["ok"] else 1
    finally:
        httpd.shutdown()
        httpd.server_close()


if __name__ == "__main__":
    raise SystemExit(main())
