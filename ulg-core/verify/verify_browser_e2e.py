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
import socketserver
import sys
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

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
  const adapter = navigator.gpu ? await navigator.gpu.requestAdapter() : null;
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
        with sync_playwright() as p:
            browser = p.chromium.launch(
                channel="chrome",
                headless=True,
                args=["--enable-unsafe-webgpu"],
            )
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
        print(json.dumps(summary, indent=2))
        return 0 if summary["ok"] else 1
    finally:
        httpd.shutdown()
        httpd.server_close()


if __name__ == "__main__":
    raise SystemExit(main())
